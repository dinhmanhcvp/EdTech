/**
 * Đọc luồng độ sâu (Z16, mỗi điểm 16 bit = mm) của camera chiều sâu USB qua trình duyệt.
 * Chrome đưa Z16 thành video Y16; vẽ lên canvas 2D chỉ còn 8 bit, nên phải tải vào kết cấu số thực của WebGL2 (giữ đủ 16 bit)
 * rồi mã hóa lại thành hai byte để đọc ra.
 */

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float; uniform sampler2D t; in vec2 uv; out vec4 o;
void main(){ float v = floor(texture(t, uv).r * 65535.0 + 0.5); o = vec4(floor(v / 256.0) / 255.0, mod(v, 256.0) / 255.0, 0.0, 1.0); }`;

export interface DepthReader {
  /** đọc khung hình hiện tại của `video` (đã cỡ w×h) thành mảng mm, hàng 0 = trên cùng */
  read(video: HTMLVideoElement): Uint16Array;
  dispose(): void;
}

export function makeDepthReader(w: number, h: number): DepthReader {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const gl = cv.getContext('webgl2', {antialias: false, preserveDrawingBuffer: true});
  if (!gl) throw new Error('webgl2');
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.viewport(0, 0, w, h);
  const px = new Uint8Array(w * h * 4);
  const out = new Uint16Array(w * h);
  return {
    read(video) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, gl.RED, gl.FLOAT, video);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      // không lật Y khi tải: hàng 0 của readPixels là hàng 0 (trên cùng) của ảnh
      for (let i = 0; i < out.length; i++) out[i] = (px[i * 4] << 8) | px[i * 4 + 1];
      return out;
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** Bảng màu cầu vồng gần (đỏ) → xa (tím); 0 = không đo được → đen. */
export function colorize(d: Uint16Array, rgba: Uint8ClampedArray, near: number, far: number) {
  for (let i = 0; i < d.length; i++) {
    const v = d[i];
    const j = i * 4;
    if (!v) {
      rgba[j] = rgba[j + 1] = rgba[j + 2] = 0;
    } else {
      const t = Math.min(Math.max((v - near) / (far - near), 0), 1);
      const hue = t * 270;
      const x = 1 - Math.abs(((hue / 60) % 2) - 1);
      const [r, g, b] = hue < 60 ? [1, x, 0] : hue < 120 ? [x, 1, 0] : hue < 180 ? [0, 1, x] : hue < 240 ? [0, x, 1] : [x, 0, 1];
      rgba[j] = r * 255;
      rgba[j + 1] = g * 255;
      rgba[j + 2] = b * 255;
    }
    rgba[j + 3] = 255;
  }
}

export const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
};
export const std = (xs: number[]) => {
  if (xs.length < 2) return NaN;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};

/** Trung vị các điểm đo được trong ô (2r+1)², 0 nếu cả ô không đo được. */
export function patchMedian(d: Uint16Array, w: number, h: number, x: number, y: number, r = 2): number {
  const xs: number[] = [];
  for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++)
    for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) if (d[yy * w + xx]) xs.push(d[yy * w + xx]);
  return xs.length ? median(xs) : 0;
}

/**
 * Vật gần nhất (thường là bàn tay giơ trước camera): lấy phân vị 0,5 % của các điểm đo được làm mặt gần
 * (bỏ vài điểm nhiễu lẻ), gom các điểm cách mặt gần ≤ `band` mm, trả trọng tâm và số điểm.
 * Bỏ `margin` điểm ở mép trái vì ảnh độ sâu của camera hai mắt có dải mù ở đó.
 */
export function nearestBlob(d: Uint16Array, w: number, h: number, band = 40, margin = 0) {
  const hist = new Uint32Array(8192);
  let n = 0;
  for (let y = 0; y < h; y++)
    for (let x = margin; x < w; x++) {
      const v = d[y * w + x];
      if (v && v < 8192) {
        hist[v]++;
        n++;
      }
    }
  if (!n) return null;
  const want = Math.max(1, Math.floor(n * 0.005));
  let near = 0;
  for (let acc = 0; near < 8192; near++) if ((acc += hist[near]) >= want) break;
  let sx = 0;
  let sy = 0;
  let c = 0;
  for (let y = 0; y < h; y++)
    for (let x = margin; x < w; x++) {
      const v = d[y * w + x];
      if (v && v <= near + band) {
        sx += x;
        sy += y;
        c++;
      }
    }
  return {mm: near, x: Math.round(sx / c), y: Math.round(sy / c), count: c, valid: n / (w * h)};
}
