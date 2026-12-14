/** Âm thanh → PCM 16 bit, 16 kHz, 1 kênh (định dạng gửi lên máy chủ). Thuần hàm. */

export const TARGET_RATE = 16000;

/** hạ tần số lấy mẫu bằng trung bình theo ô (đủ cho giọng nói); inRate < 16 kHz thì trả nguyên (không nội suy lên) */
export function resampleTo16k(input: Float32Array, inRate: number): Float32Array {
  if (inRate <= TARGET_RATE || input.length === 0) return input;
  const ratio = inRate / TARGET_RATE;
  const n = Math.floor(input.length / ratio);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * ratio);
    const b = Math.min(input.length, Math.max(a + 1, Math.floor((i + 1) * ratio)));
    let s = 0;
    for (let k = a; k < b; k++) s += input[k];
    out[i] = s / (b - a);
  }
  return out;
}

export function toPcm16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const v = Math.max(-1, Math.min(1, input[i]));
    out[i] = v < 0 ? Math.round(v * 0x8000) : Math.round(v * 0x7fff);
  }
  return out;
}

/** gom các mẩu nhỏ (128 mẫu của AudioWorklet) thành khung cố định để gửi đều nhịp */
export class FrameChunker {
  private buf = new Float32Array(0);
  constructor(private readonly size: number) {}
  push(chunk: Float32Array): Float32Array[] {
    const merged = new Float32Array(this.buf.length + chunk.length);
    merged.set(this.buf);
    merged.set(chunk, this.buf.length);
    const out: Float32Array[] = [];
    let at = 0;
    while (merged.length - at >= this.size) {
      out.push(merged.slice(at, at + this.size));
      at += this.size;
    }
    this.buf = merged.slice(at);
    return out;
  }
}
