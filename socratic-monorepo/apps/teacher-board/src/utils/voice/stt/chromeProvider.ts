import {isIOS} from './platform';
import type {SttErrorCode, SttHandlers, SttProvider, SttSession} from './types';

/** Nhận giọng nói có sẵn của Chrome/Edge/Safari. Miễn phí, là đường lui của mọi nhà cung cấp khác. */
export const chromeSupported = (win: any = typeof window !== 'undefined' ? window : undefined): boolean => !!(win && (win.SpeechRecognition || win.webkitSpeechRecognition));

const ERRORS: Record<string, SttErrorCode | null> = {
  'not-allowed': 'not-allowed',
  'service-not-allowed': 'not-allowed',
  'no-speech': 'no-speech',
  network: 'network',
  'audio-capture': 'audio-capture',
  aborted: null,
};

/** chạm dừng mà trình duyệt không trả nốt chữ trong chừng này thì kết thúc với chữ đang có */
export const FINISH_WAIT_MS = 2000;
/** lỗi mạng thoáng qua: tự nghe lại chừng này lần (chờ tăng dần) rồi mới báo */
export const NETWORK_RETRIES = 2;
export const RETRY_MS = 500;
/** start() ném lỗi vì phiên cũ chưa đóng hẳn: thử lại */
const START_RETRIES = 5;
const START_RETRY_MS = 250;
const MAX_ALTS = 5;

// ---- iPhone/iPad (WebKit): chỉ một phiên nhận giọng được giữ micro. Mở phiên mới khi phiên cũ chưa nhả thì phiên mới "câm":
// start() không lỗi, không có chữ nào (người dùng đo thật 2/1/2027: đoạn đầu đúng, từ đoạn hai không nghe được).
/** chờ phiên cũ báo onend tối đa chừng này rồi mới mở phiên mới */
export const IOS_CLOSE_WAIT_MS = 1500;
/** phiên cũ đã đóng: nghỉ thêm một nhịp cho hệ thống trả micro */
export const IOS_SETTLE_MS = 300;
/** mở phiên mà không có audiostart (micro không chạy) sau chừng này: mở lại */
export const IOS_AUDIO_MS = 2500;
/** micro chạy mà chưa từng có chữ nào sau chừng này: coi là câm, báo `silent` để đổi bộ nhận giọng */
export const IOS_SILENT_MS = 8000;
/** phiên WebKit gần nhất trên trang (mọi nơi dùng nhận giọng chung một micro) */
let iosLast: {ended: boolean; endedAt: number; onEnded?: () => void} | null = null;
export const resetIosSession = () => {
  iosLast = null;
};

/** phương án thứ k của cả cụm = phương án thứ k của từng đoạn (đoạn không có thì giữ phương án đầu) */
function alternatives(results: any[], text: string): string[] {
  const out: string[] = [];
  for (let k = 1; k < MAX_ALTS; k++) {
    if (!results.some((r) => r?.[k])) continue;
    const t = join(results.map((r) => String((r?.[k] ?? r?.[0])?.transcript ?? '')));
    if (t.trim() && t.trim() !== text.trim() && !out.includes(t)) out.push(t);
  }
  return out;
}
const join = (parts: string[]) => parts.reduce((s, t) => s + (s && t && !/^\s/.test(t) ? ' ' : '') + t, '');

export function chromeProvider(win: any = typeof window !== 'undefined' ? window : undefined, ios = isIOS()): SttProvider {
  return {
    id: 'chrome',
    start(h: SttHandlers): SttSession {
      const Rec = win && (win.SpeechRecognition || win.webkitSpeechRecognition);
      if (!Rec) {
        h.onError('not-supported');
        return {stop() {}};
      }
      let rec: any;
      const make = () => {
        rec = new Rec();
        rec.lang = 'vi-VN';
        rec.continuous = true; // nghe liền nhiều câu: thầy cô nói cả đề bài
        rec.interimResults = true; // chữ tạm từng nhịp → mô hình dựng ngay khi đang nói
        rec.maxAlternatives = MAX_ALTS; // chữ đầu sai thì nơi gọi còn phương án khác để chọn
      };
      try {
        make();
      } catch {
        h.onError('other');
        return {stop() {}};
      }

      let active = true;
      let finishing = false;
      let finishTimer: ReturnType<typeof setTimeout> | null = null;
      let startedAt = 0;
      let quick = 0;
      /** kết quả đã CHỐT của lần chạy hiện tại (theo chỉ số), để không báo lại một đoạn chốt hai lần */
      let emitted = new Set<number>();
      /** chữ tạm chưa kịp chốt: phiên kết thúc giữa chừng thì chốt luôn, không để phiên sau ghi đè mất */
      let pending = '';
      let pendingAlts: string[] = [];
      /** đang chờ mở lại phiên */
      let retryTimer: ReturnType<typeof setTimeout> | null = null;
      let startFails = 0;
      let netFails = 0;
      // iPhone: canh phiên câm
      let watch: ReturnType<typeof setTimeout> | null = null;
      let silentTimer: ReturnType<typeof setTimeout> | null = null;
      let deadStarts = 0;
      let heardAny = false;
      const trace = (e: string) => h.onTrace?.(e);
      const unwatch = () => {
        if (watch) clearTimeout(watch);
        watch = null;
      };
      const final = (t: string, alts: string[]) => (alts.length ? h.onFinal(t, alts) : h.onFinal(t));
      const flush = () => {
        const t = pending;
        pending = '';
        if (t.trim()) final(t, pendingAlts);
      };
      // shortcut: lời nói đúng lúc không có phiên nào đang mở thì trình duyệt không nghe được, phía bảng không cứu được
      const later = (ms: number) => {
        retryTimer = setTimeout(() => {
          retryTimer = null;
          begin();
        }, ms);
      };
      const begin = () => {
        if (!active) return; // nơi nhận chữ vừa dừng phiên: không mở lại micro
        if (ios && iosLast) {
          const last = iosLast;
          if (!last.ended) {
            // phiên trước chưa nhả micro: chờ onend của nó (có hạn) rồi mới mở
            trace('chờ phiên cũ');
            last.onEnded = () => {
              if (retryTimer) clearTimeout(retryTimer);
              later(IOS_SETTLE_MS);
            };
            retryTimer = setTimeout(() => {
              retryTimer = null;
              last.onEnded = undefined;
              if (iosLast === last) iosLast = null;
              trace('phiên cũ không đóng');
              begin();
            }, IOS_CLOSE_WAIT_MS);
            return;
          }
          const rest = IOS_SETTLE_MS - (Date.now() - last.endedAt);
          if (rest > 0) return later(rest);
        }
        startedAt = Date.now();
        emitted = new Set();
        try {
          if (ios) {
            // mỗi phiên một bộ mới: WebKit hay câm khi start() lại trên bộ đã dùng
            make();
            wire(rec);
          }
          rec.start();
          startFails = 0;
          trace('start');
          if (ios) {
            unwatch();
            watch = setTimeout(reopen, IOS_AUDIO_MS);
            if (!heardAny && !silentTimer) silentTimer = setTimeout(goSilent, IOS_SILENT_MS);
          }
        } catch {
          // nuốt lỗi ở đây thì không còn onend nào để mở lại: micro câm mà vẫn hiện "Đang nghe"
          if (++startFails <= START_RETRIES) return later(START_RETRY_MS);
          stopAll();
          h.onError('other');
        }
      };
      const goSilent = () => {
        silentTimer = null;
        if (!active || finishing || heardAny) return;
        trace('câm');
        stopAll();
        h.onError('silent');
      };
      /** micro không chạy dù start() êm: bỏ phiên này, mở phiên mới; hai lần liền thì báo câm */
      const reopen = () => {
        watch = null;
        if (!active || finishing) return;
        trace('không có tiếng');
        if (++deadStarts >= 2) {
          stopAll();
          h.onError('silent');
          return;
        }
        const old = rec;
        rec = {abort() {}, stop() {}}; // onend của phiên câm chỉ báo "đã nhả micro"; begin() tự chờ (có hạn) rồi mở phiên mới
        try {
          old.abort();
        } catch {
          /* đã kết thúc */
        }
        begin();
      };
      const stopAll = (abort = true) => {
        active = false;
        unwatch();
        if (silentTimer) clearTimeout(silentTimer);
        silentTimer = null;
        if (finishTimer) clearTimeout(finishTimer);
        finishTimer = null;
        if (retryTimer) clearTimeout(retryTimer);
        retryTimer = null;
        if (!abort) return;
        try {
          rec.abort();
        } catch {
          /* phiên đã kết thúc */
        }
      };
      /** `ended`: trình duyệt đã tự kết thúc (onend) — không cần abort */
      const endNow = (ended = false) => {
        if (!active) return;
        stopAll(!ended);
        flush();
        h.onEnd();
      };

      const wire = (r: any) => {
        const mark = ios ? (iosLast = {ended: false, endedAt: 0} as NonNullable<typeof iosLast>) : null;
        r.onaudiostart = () => {
          trace('audiostart');
          if (r !== rec) return;
          deadStarts = 0;
          unwatch();
        };
        r.onspeechstart = () => trace('speechstart');
        r.onresult = (e: any) => {
          if (!active || r !== rec) return;
          unwatch();
          deadStarts = 0;
          if (!heardAny) trace('result');
          heardAny = true;
          // Đọc TẤT CẢ kết quả (không chỉ từ resultIndex): Chrome Android hay gửi lại kết quả cũ với resultIndex = 0, hoặc nhảy chỉ số.
          // Đoạn đã chốt báo đúng một lần theo chỉ số; đoạn tạm gom từ mọi kết quả chưa chốt.
          const open: any[] = [];
          const n = e.results?.length ?? 0;
          netFails = 0;
          for (let i = 0; i < n && active; i++) {
            const r = e.results[i];
            const t = String(r?.[0]?.transcript ?? '');
            if (r?.isFinal) {
              if (!emitted.has(i)) {
                emitted.add(i);
                final(t, alternatives([r], t));
              }
            } else open.push(r);
          }
          if (!active) return;
          const interim = join(open.map((r) => String(r?.[0]?.transcript ?? '')));
          const alts = alternatives(open, interim);
          pending = interim;
          pendingAlts = alts;
          if (alts.length) h.onPartial(interim, alts);
          else h.onPartial(interim);
        };
        r.onerror = (e: any) => {
          const raw = String(e?.error ?? '');
          trace(`error ${raw}`);
          if (!active || r !== rec) return;
          const code = raw in ERRORS ? ERRORS[raw] : 'other';
          if (code === null) return;
          // im lặng một lúc (kể cả trước câu đầu: điện thoại báo "no-speech" chỉ sau vài giây) là bình thường: onend sẽ nghe tiếp.
          // Bảng tự dừng khi quá lâu không nghe được gì (hẹn giờ ở nơi gọi).
          if (code === 'no-speech') return;
          if (finishing) return endNow();
          if (code === 'network' && ++netFails <= NETWORK_RETRIES) return; // onend theo sau sẽ mở lại
          stopAll();
          h.onError(code);
        };
        r.onend = () => {
          trace('end');
          if (mark && !mark.ended) {
            mark.ended = true;
            mark.endedAt = Date.now();
            mark.onEnded?.();
          }
          if (!active || r !== rec) return;
          unwatch();
          if (finishing) return endNow(true);
          // Chrome tự ngắt khi im lặng: nghe tiếp, nhưng ngắt dồn dập ngay sau khi mở (lỗi micro ngầm) thì dừng hẳn
          // lỗi mạng làm phiên đóng ngay không tính là lỗi micro
          quick = !netFails && Date.now() - startedAt < 400 ? quick + 1 : 0;
          if (quick >= 3) {
            stopAll();
            h.onError('other');
            return;
          }
          flush();
          if (netFails) later(RETRY_MS * netFails);
          else begin();
        };
      };
      if (!ios) wire(rec);
      begin();
      return {
        stop() {
          if (!active) return;
          stopAll();
        },
        finish() {
          if (!active || finishing) return;
          finishing = true;
          if (retryTimer) return endNow(); // không phiên nào đang mở: chẳng còn gì để chờ
          // stop() (không phải abort): trình duyệt chốt nốt chữ đang nghe rồi mới onend
          try {
            rec.stop();
          } catch {
            return endNow();
          }
          finishTimer = setTimeout(() => endNow(), FINISH_WAIT_MS);
        },
      };
    },
  };
}
