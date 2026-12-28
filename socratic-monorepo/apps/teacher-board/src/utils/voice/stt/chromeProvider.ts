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
      rec.maxAlternatives = 1;

      let active = true;
      let finishing = false;
      let finishTimer: ReturnType<typeof setTimeout> | null = null;
      let startedAt = 0;
      let quick = 0;
      /** kết quả đã CHỐT của lần chạy hiện tại (theo chỉ số), để không báo lại một đoạn chốt hai lần */
      let emitted = new Set<number>();
      /** chữ tạm chưa kịp chốt: phiên kết thúc giữa chừng thì chốt luôn, không để phiên sau ghi đè mất */
      let pending = '';
      const flush = () => {
        const t = pending;
        pending = '';
        if (t.trim()) h.onFinal(t);
      };
      const begin = () => {
        startedAt = Date.now();
        emitted = new Set();
        try {
          rec.start();
        } catch {
          /* đã chạy rồi: bỏ qua */
        }
      };
      const stopAll = (abort = true) => {
        active = false;
        if (finishTimer) clearTimeout(finishTimer);
        finishTimer = null;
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
        let interim = '';
        const n = e.results?.length ?? 0;
        for (let i = 0; i < n; i++) {
          const r = e.results[i];
          const t = String(r?.[0]?.transcript ?? '');
          if (r?.isFinal) {
            if (!emitted.has(i)) {
              emitted.add(i);
              h.onFinal(t);
            }
          } else interim += (interim && t && !/^\s/.test(t) ? ' ' : '') + t;
        }
        pending = interim;
        h.onPartial(interim);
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
        stopAll();
        h.onError(code);
      };
      rec.onend = () => {
        if (!active) return;
        if (finishing) return endNow(true);
        // Chrome tự ngắt khi im lặng: nghe tiếp, nhưng ngắt dồn dập ngay sau khi mở (lỗi micro ngầm) thì dừng hẳn
        quick = Date.now() - startedAt < 400 ? quick + 1 : 0;
        if (quick >= 3) {
          stopAll();
          h.onError('other');
          return;
        }
        flush();
        begin();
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
