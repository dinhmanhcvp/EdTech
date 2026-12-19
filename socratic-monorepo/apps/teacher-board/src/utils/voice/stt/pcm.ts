/** Âm thanh → PCM 16 bit, 16 kHz, 1 kênh (định dạng gửi lên máy chủ). Thuần hàm / lớp không phụ thuộc trình duyệt. */

export const TARGET_RATE = 16000;

/**
 * Bộ hạ tần số có NHỚ giữa các khung: lọc thông thấp (sinc cửa sổ Blackman, cắt ~7 kHz) rồi lấy mẫu phân số (nội suy tuyến tính trên tín hiệu
 * đã lọc), mang pha và đuôi lọc sang khung sau. Trước đây mỗi khung 100 ms được hạ riêng bằng trung bình ô: (1) gần như không chống răng cưa —
 * tiếng 8–24 kHz của micro điện thoại gập xuống dải giọng nói; (2) chỗ nối giữa hai khung không liền. Cả hai làm nhận giọng kém đi.
 */
export class Resampler {
  private readonly ratio: number;
  private readonly taps: Float32Array;
  private readonly half: number;
  /** mẫu vào chưa dùng hết (đuôi để lọc + vị trí lấy mẫu kế tiếp) */
  private hist = new Float32Array(0);
  /** vị trí (theo mẫu vào, tính từ đầu `hist`) của mẫu ra kế tiếp */
  private pos = 0;

  constructor(readonly inRate: number, readonly outRate = TARGET_RATE) {
    this.ratio = inRate / outRate;
    const passthrough = inRate <= outRate;
    this.half = passthrough ? 0 : Math.ceil(4 * this.ratio) + 4;
    const n = 2 * this.half + 1;
    this.taps = new Float32Array(n);
    if (passthrough) {
      this.taps[0] = 1;
      return;
    }
    // cắt ở 0,45 × tần số ra (7,2 kHz cho 16 kHz), chuẩn hóa theo tần số vào
    const fc = (0.45 * outRate) / inRate;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const k = i - this.half;
      const sinc = k === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * k) / (Math.PI * k);
      const w = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)) + 0.08 * Math.cos((4 * Math.PI * i) / (n - 1));
      this.taps[i] = sinc * w;
      sum += this.taps[i];
    }
    for (let i = 0; i < n; i++) this.taps[i] /= sum;
  }

  private filtered(buf: Float32Array, c: number): number {
    if (this.half === 0) return buf[c];
    let s = 0;
    const t = this.taps;
    for (let i = 0; i < t.length; i++) s += t[i] * buf[c - this.half + i];
    return s;
  }

  push(input: Float32Array): Float32Array {
    if (this.inRate <= this.outRate) return input; // không nội suy lên
    const buf = new Float32Array(this.hist.length + input.length);
    buf.set(this.hist);
    buf.set(input, this.hist.length);
    // khung đầu: coi như trước đó là im lặng (đệm `half` số 0 ở đầu)
    if (this.hist.length === 0 && this.pos === 0) {
      const padded = new Float32Array(buf.length + this.half);
      padded.set(buf, this.half);
      return this.run(padded, this.half);
    }
    return this.run(buf, this.pos);
  }

  private run(buf: Float32Array, start: number): Float32Array {
    const out: number[] = [];
    let p = start;
    // cần đủ `half` mẫu bên phải điểm lấy (cộng 1 cho nội suy)
    while (Math.floor(p) + 1 + this.half < buf.length) {
      const i = Math.floor(p);
      const f = p - i;
      const a = this.filtered(buf, i);
      out.push(f === 0 ? a : a + (this.filtered(buf, i + 1) - a) * f);
      p += this.ratio;
    }
    // giữ lại từ (vị trí kế − half) để khung sau lọc tiếp liền mạch
    const keep = Math.max(0, Math.floor(p) - this.half);
    this.hist = buf.slice(keep);
    this.pos = p - keep;
    return Float32Array.from(out);
  }
}

/** hạ một đoạn rời về 16 kHz (một lần, không nhớ) — dùng cho khung đơn lẻ / kiểm thử; luồng liên tục dùng `Resampler` */
export function resampleTo16k(input: Float32Array, inRate: number): Float32Array {
  if (inRate <= TARGET_RATE || input.length === 0) return input;
  const r = new Resampler(inRate);
  const head = r.push(input);
  // xả đuôi bằng im lặng để đủ số mẫu tương ứng với đoạn vào
  const want = Math.floor(input.length / (inRate / TARGET_RATE));
  const tail = r.push(new Float32Array(Math.ceil(8 * (inRate / TARGET_RATE)) + 16));
  const out = new Float32Array(want);
  out.set(head.subarray(0, Math.min(want, head.length)));
  if (head.length < want) out.set(tail.subarray(0, want - head.length), head.length);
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
