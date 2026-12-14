import {FrameChunker, resampleTo16k, toPcm16} from './pcm';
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

/** Mở micro, phát khung PCM16 16 kHz mỗi 100 ms (1600 mẫu). Ném MicError khi bị từ chối / không có micro / không hỗ trợ. */
export const captureMic: CaptureFn = async (onFrame) => {
  const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
  const AC: typeof AudioContext | undefined = typeof window !== 'undefined' ? (window as any).AudioContext || (window as any).webkitAudioContext : undefined;
  if (!md?.getUserMedia || !AC || typeof AudioWorkletNode === 'undefined') throw new MicError('not-supported');
  let stream: MediaStream;
  try {
    stream = await md.getUserMedia({audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
  } catch (e: any) {
    throw new MicError(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'not-allowed' : e?.name === 'NotFoundError' ? 'audio-capture' : 'other');
  }
  let ctx: AudioContext | null = null;
  try {
    ctx = new AC({sampleRate: 16000});
    const url = URL.createObjectURL(new Blob([WORKLET], {type: 'application/javascript'}));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const src = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'pcm-tap');
    const rate = ctx.sampleRate;
    const chunker = new FrameChunker(Math.round(rate / 10)); // 100 ms ở tần số gốc rồi mới hạ về 16 kHz: không mất mẫu lẻ mỗi mẩu 128
    node.port.onmessage = (ev: MessageEvent<Float32Array>) => {
      for (const f of chunker.push(ev.data)) onFrame(toPcm16(resampleTo16k(f, rate)));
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
