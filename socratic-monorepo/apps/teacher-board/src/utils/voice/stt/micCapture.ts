import {FrameChunker, Resampler, toPcm16} from './pcm';
import type {SttErrorCode} from './types';

export interface MicCapture {
  stop(): void;
}
export type CaptureFn = (onFrame: (pcm: Int16Array) => void) => Promise<MicCapture>;

export class MicError extends Error {
  constructor(public readonly code: SttErrorCode) {
    super(code);
  }
}

/** mã worklet chạy trong luồng âm thanh riêng: chuyển mẫu về luồng chính, không xử lý gì thêm */
const WORKLET = `class T extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('pcm-tap',T);`;

/**
 * Ràng buộc micro cho NHẬN GIỌNG (không phải gọi điện):
 * - khử vọng TẮT: bảng không phát tiếng ra loa; bật thì Android chuyển micro sang chế độ gọi điện (dải hẹp, nén mạnh) → nhận giọng kém hẳn;
 * - khử ồn TẮT: bộ khử ồn của trình duyệt cắt cả phụ âm cuối tiếng Việt (t, c, p, ch) — mô hình nhận giọng tự chịu ồn tốt hơn;
 * - tự chỉnh âm lượng BẬT: điện thoại cầm xa / nói nhỏ vẫn đủ lớn.
 */
export const MIC_CONSTRAINTS: MediaTrackConstraints = {channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true};

/** Mở micro, phát khung PCM16 16 kHz mỗi 100 ms (1600 mẫu). Ném MicError khi bị từ chối / không có micro / không hỗ trợ. */
export const captureMic: CaptureFn = async (onFrame) => {
  const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
  const AC: typeof AudioContext | undefined = typeof window !== 'undefined' ? (window as any).AudioContext || (window as any).webkitAudioContext : undefined;
  if (!md?.getUserMedia || !AC || typeof AudioWorkletNode === 'undefined') throw new MicError('not-supported');
  let stream: MediaStream;
  try {
    stream = await md.getUserMedia({audio: MIC_CONSTRAINTS});
  } catch (e: any) {
    throw new MicError(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'not-allowed' : e?.name === 'NotFoundError' ? 'audio-capture' : 'other');
  }
  let ctx: AudioContext | null = null;
  try {
    // 16 kHz thẳng nếu trình duyệt cho (Chrome tự hạ chuẩn); Safari/Firefox cũ không nhận tham số này → tần số gốc rồi tự hạ
    try {
      ctx = new AC({sampleRate: 16000});
    } catch {
      ctx = new AC();
    }
    // iPhone/Safari (và Chrome khi chưa có thao tác người dùng gần đây) tạo AudioContext ở trạng thái "suspended": không đánh thức thì không có mẫu nào
    // resume() trên iPhone có khi không bao giờ xong: chờ có hạn
    if (ctx.state === 'suspended') await Promise.race([ctx.resume().catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]);
    const url = URL.createObjectURL(new Blob([WORKLET], {type: 'application/javascript'}));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const src = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'pcm-tap');
    const rate = ctx.sampleRate;
    const resampler = new Resampler(rate);
    const chunker = new FrameChunker(1600); // 100 ms ở 16 kHz
    node.port.onmessage = (ev: MessageEvent<Float32Array>) => {
      for (const f of chunker.push(resampler.push(ev.data))) onFrame(toPcm16(f));
    };
    src.connect(node); // không nối ra loa: không có tiếng vọng
    return {
      stop() {
        try {
          node.port.onmessage = null;
          src.disconnect();
        } catch {
          /* đã ngắt */
        }
        stream.getTracks().forEach((t) => t.stop());
        void ctx?.close().catch(() => undefined);
      },
    };
  } catch (e) {
    stream.getTracks().forEach((t) => t.stop());
    void ctx?.close().catch(() => undefined);
    throw new MicError('other');
  }
};
