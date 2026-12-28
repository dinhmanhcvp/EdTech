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

export function chromeProvider(win: any = typeof window !== 'undefined' ? window : undefined): SttProvider {
  return {
    id: 'chrome',
    start(h: SttHandlers): SttSession {
      const Rec = win && (win.SpeechRecognition || win.webkitSpeechRecognition);
      if (!Rec) {
        h.onError('not-supported');
        return {stop() {}};
      }
      let rec: any;
      try {
        rec = new Rec();
      } catch {
        h.onError('other');
        return {stop() {}};
      }
      rec.lang = 'vi-VN';
      rec.continuous = true; // nghe liền nhiều câu: thầy cô nói cả đề bài
      rec.interimResults = true; // chữ tạm từng nhịp → mô hình dựng ngay khi đang nói
      rec.maxAlternatives = MAX_ALTS; // chữ đầu sai thì nơi gọi còn phương án khác để chọn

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
        startedAt = Date.now();
        emitted = new Set();
        try {
          rec.start();
          startFails = 0;
        } catch {
          // nuốt lỗi ở đây thì không còn onend nào để mở lại: micro câm mà vẫn hiện "Đang nghe"
          if (++startFails <= START_RETRIES) return later(START_RETRY_MS);
          stopAll();
          h.onError('other');
        }
      };
      const stopAll = (abort = true) => {
        active = false;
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

      rec.onresult = (e: any) => {
        if (!active) return;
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
      rec.onerror = (e: any) => {
        if (!active) return;
        const raw = String(e?.error ?? '');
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
      rec.onend = () => {
        if (!active) return;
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
