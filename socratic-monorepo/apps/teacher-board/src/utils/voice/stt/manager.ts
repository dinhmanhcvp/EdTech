import type {SttErrorCode, SttHandlers, SttProvider, SttSession} from './types';

/** lỗi của nhà cung cấp đứng trước mà đáng thử nhà kế tiếp (không phải lỗi người dùng phải tự xử lý như quyền micro) */
const FALLBACK_CODES = new Set<SttErrorCode>(['server-unavailable', 'network', 'not-supported', 'silent']);

/**
 * Thử lần lượt các nhà cung cấp: lỗi "nhà cung cấp hỏng" thì chuyển sang nhà kế tiếp (một dòng báo `onFallback`);
 * hết nhà hoặc lỗi của người dùng (quyền micro, không có micro) thì báo thẳng. Sau `stop()` mọi lời gọi ngược bị bỏ.
 */
export function startStt(providers: SttProvider[], h: SttHandlers): SttSession {
  let i = 0;
  let stopped = false;
  let current: SttSession | null = null;
  let gen = 0;

  const run = (reason?: SttErrorCode) => {
    const p = providers[i++];
    if (!p) return;
    if (reason) h.onFallback?.(p.id, reason);
    const mine = ++gen;
    const live = () => !stopped && mine === gen;
    const session = p.start({
      onPartial: (t, alts) => live() && h.onPartial(t, alts),
      onFinal: (t, alts) => live() && h.onFinal(t, alts),
      onEnd: () => live() && h.onEnd(),
      onTrace: (e) => !stopped && h.onTrace?.(`${p.id}:${e}`),
      onError: (code) => {
        if (!live()) return;
        if (FALLBACK_CODES.has(code) && i < providers.length) {
          gen++; // lời gọi muộn của nhà cung cấp vừa hỏng bị bỏ
          const old = current;
          current = null;
          try {
            old?.stop();
          } catch {
            /* đã dừng */
          }
          run(code);
        } else h.onError(code);
      },
    });
    // nhà cung cấp báo lỗi ngay trong start() thì nhà kế tiếp đã chạy xong (gen đã đổi): không ghi đè phiên mới bằng phiên cũ
    if (mine === gen) current = session;
    else if (!stopped) return;
    else session.stop();
  };
  run();
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        current?.stop();
      } catch {
        /* đã dừng */
      }
    },
    // chốt nốt chữ rồi kết thúc (onEnd); nhà cung cấp không hỗ trợ thì kết thúc ngay với chữ đang có
    finish() {
      if (stopped) return;
      if (current?.finish) current.finish();
      else {
        const s = current;
        gen++;
        stopped = true;
        try {
          s?.stop();
        } catch {
          /* đã dừng */
        }
        h.onEnd();
      }
    },
  };
}
