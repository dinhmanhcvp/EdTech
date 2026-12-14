import type {SttErrorCode, SttHandlers, SttProvider, SttSession} from './types';

/** Nhận giọng nói có sẵn của Chrome/Edge. Miễn phí, là đường lui của mọi nhà cung cấp khác. */
export const chromeSupported = (win: any = typeof window !== 'undefined' ? window : undefined): boolean => !!(win && (win.SpeechRecognition || win.webkitSpeechRecognition));

const ERRORS: Record<string, SttErrorCode | null> = {
  'not-allowed': 'not-allowed',
  'service-not-allowed': 'not-allowed',
  'no-speech': 'no-speech',
  network: 'network',
  'audio-capture': 'audio-capture',
  aborted: null,
};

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
      let gotResult = false;
      let startedAt = 0;
      let quick = 0;
      const begin = () => {
        startedAt = Date.now();
        try {
          rec.start();
        } catch {
          /* đã chạy rồi: bỏ qua */
        }
      };
      const stopAll = () => {
        active = false;
        try {
          rec.abort();
        } catch {
          /* phiên đã kết thúc */
        }
      };

      rec.onresult = (e: any) => {
        if (!active) return;
        gotResult = true;
        let interim = '';
        for (let i = e.resultIndex ?? 0; i < (e.results?.length ?? 0); i++) {
          const r = e.results[i];
          const t = String(r?.[0]?.transcript ?? '');
          if (r?.isFinal) h.onFinal(t);
          else interim += t;
        }
        h.onPartial(interim);
      };
      rec.onerror = (e: any) => {
        if (!active) return;
        const raw = String(e?.error ?? '');
        const code = raw in ERRORS ? ERRORS[raw] : 'other';
        if (code === null) return;
        if (code === 'no-speech' && gotResult) return; // nghỉ giữa chừng là bình thường: onend sẽ nghe tiếp
        stopAll();
        h.onError(code);
      };
      rec.onend = () => {
        if (!active) return;
        // Chrome tự ngắt khi im lặng: nghe tiếp, nhưng ngắt dồn dập ngay sau khi mở (lỗi micro ngầm) thì dừng hẳn
        quick = Date.now() - startedAt < 400 ? quick + 1 : 0;
        if (quick >= 3) {
          stopAll();
          h.onError('other');
          return;
        }
        begin();
      };
      begin();
      return {
        stop() {
          if (!active) return;
          stopAll();
        },
      };
    },
  };
}
