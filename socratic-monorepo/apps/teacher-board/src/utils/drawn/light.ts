/** Quang hình tính theo đúng hình vẽ: tạo ảnh lần lượt qua các kính, gương trên một trục; dò đường một tia qua các khối trong suốt và gương đặt bất kì. */
export type XY = [number, number];
type P = Record<string, number>;

// ------------------------------------------------------------------ quang hệ trên trục
export interface Piece {
  t: 'lens' | 'mirror';
  /** hội tụ / gương lõm +1, phân kì / gương lồi −1, gương phẳng 0 */
  sign: 1 | -1 | 0;
}
export interface Image {
  /** phần tử vừa tạo ra ảnh này, tính từ vật */
  by: number;
  /** vị trí trên trục (cm, gốc ở phần tử đầu), chiều cao có dấu (cm) */
  z: number;
  y: number;
  /** khoảng cách vật, ảnh đối với phần tử ấy */
  d: number;
  q: number;
  far: boolean;
  /** chiều truyền của ánh sáng sau phần tử: +1 đi tiếp, −1 đã quay lại */
  s: number;
}
const FAR = 1e7;
export const focal = (g: Piece, i: number, p: P) => (g.sign ? g.sign * p[`f${i + 1}`] : Infinity);
export const placesOf = (n: number, p: P) => Array.from({length: n}, (_, i) => Array.from({length: i}, (_, k) => p[`a${k + 1}`]).reduce((a, b) => a + b, 0));
/** thứ tự gặp các phần tử: tới gương thì quay lại qua các kính phía trước */
export const passes = (g: Piece[]) => {
  const go = g.map((_, i) => i);
  return g[g.length - 1].t === 'mirror' ? [...go, ...go.slice(0, -1).reverse()] : go;
};
/** ảnh lần lượt: ảnh qua phần tử trước là vật của phần tử sau (kể cả vật ảo) */
export function images(g: Piece[], p: P): Image[] {
  const x = placesOf(g.length, p);
  let [z, y, s] = [-p.d, p.h, 1];
  return passes(g).map((i) => {
    const f = focal(g[i], i, p);
    const d = s * (x[i] - z);
    const v = 1 / f - 1 / (Math.abs(d) < 1e-9 ? 1e-9 : d);
    const q = Math.abs(v) < 1 / FAR ? FAR * (v < 0 ? -1 : 1) : 1 / v;
    y = Math.abs(d) < 1e-9 ? y : (-y * q) / d;
    if (g[i].t === 'mirror') s = -s;
    z = x[i] + s * q;
    return {by: i, z, y, d, q, far: Math.abs(q) > FAR / 100, s};
  });
}
/** một tia gần trục: các điểm (z, y) tại từng phần tử, rồi độ dốc và chiều đi khi ra khỏi hệ */
export function benchRay(g: Piece[], p: P, slope: number): {pts: XY[]; slope: number; dir: 1 | -1} {
  const x = placesOf(g.length, p);
  let [z, y, k, s] = [-p.d, p.h, slope, 1 as 1 | -1];
  const pts: XY[] = [[z, y]];
  for (const i of passes(g)) {
    y += k * Math.abs(x[i] - z);
    z = x[i];
    pts.push([z, y]);
    k -= y / focal(g[i], i, p);
    if (g[i].t === 'mirror') s = -s as 1 | -1;
  }
  return {pts, slope: k, dir: s};
}

// ------------------------------------------------------------------ đường đi của một tia
export interface Glass {
  pts: XY[];
  /** khối bán trụ: các cạnh nằm trên cung có pháp tuyến đi qua tâm */
  arc?: {c: XY; r: number};
}
/** gương: mặt sáng ở phía pháp tuyến n */
export interface Plate {
  a: XY;
  b: XY;
  n: XY;
}
export interface Hit {
  at: XY;
  /** pháp tuyến, hướng về phía tia tới */
  n: XY;
  i: number;
  /** góc khúc xạ; null khi phản xạ */
  r: number | null;
  kind: 'refract' | 'total' | 'mirror';
  /** khối (cạnh) hoặc gương bị chạm */
  item: number;
  edge: number;
  /** tia đang ở trong khối trước khi chạm */
  inside: boolean;
}
const dot = (a: XY, b: XY) => a[0] * b[0] + a[1] * b[1];
const DEG = 180 / Math.PI;

export function trace(glass: Glass[], plates: Plate[], from: XY, dir: XY, n: number, max = 14): {hits: Hit[]; end: XY; dir: XY; blocked: boolean} {
  const hits: Hit[] = [];
  let [o, u] = [from, dir];
  let within = false;
  for (let step = 0; step < max; step++) {
    let best: {t: number; n: XY; item: number; edge: number; mirror: boolean} | null = null;
    const meet = (a: XY, b: XY, item: number, edge: number, mirror: boolean) => {
      const e: XY = [b[0] - a[0], b[1] - a[1]];
      const det = u[0] * e[1] - u[1] * e[0];
      if (Math.abs(det) < 1e-9) return;
      const w: XY = [a[0] - o[0], a[1] - o[1]];
      const t = (w[0] * e[1] - w[1] * e[0]) / det;
      const k = (w[0] * u[1] - w[1] * u[0]) / det;
      if (t < 1e-4 || k < -1e-9 || k > 1 + 1e-9 || (best && t >= best.t)) return;
      const L = Math.hypot(...e);
      let nn: XY = mirror ? plates[item].n : [e[1] / L, -e[0] / L];
      const arc = mirror ? undefined : glass[item].arc;
      if (arc && [a, b].every((q) => Math.abs(Math.hypot(q[0] - arc.c[0], q[1] - arc.c[1]) - arc.r) < 0.02 * arc.r) && L < 0.5 * arc.r) {
        const v: XY = [o[0] + u[0] * t - arc.c[0], o[1] + u[1] * t - arc.c[1]];
        nn = [v[0] / Math.hypot(...v), v[1] / Math.hypot(...v)];
      }
      best = {t, n: nn, item, edge, mirror};
    };
    glass.forEach((g, i) => g.pts.forEach((a, k) => meet(a, g.pts[(k + 1) % g.pts.length], i, k, false)));
    plates.forEach((m, i) => meet(m.a, m.b, i, 0, true));
    if (!best) return {hits, end: o, dir: u, blocked: false};
    const b = best as {t: number; n: XY; item: number; edge: number; mirror: boolean};
    const at: XY = [o[0] + u[0] * b.t, o[1] + u[1] * b.t];
    // tia đập vào lưng gương thì dừng
    if (b.mirror && dot(u, b.n) > 0) return {hits, end: at, dir: u, blocked: true};
    const nn: XY = dot(u, b.n) > 0 ? [-b.n[0], -b.n[1]] : b.n;
    const c = Math.min(1, -dot(u, nn));
    const i = Math.acos(c) * DEG;
    const back: XY = [u[0] + 2 * c * nn[0], u[1] + 2 * c * nn[1]];
    const base = {at, n: nn, i, item: b.item, edge: b.edge, inside: within};
    if (b.mirror) {
      hits.push({...base, r: null, kind: 'mirror'});
      u = back;
    } else {
      const m = within ? n : 1 / n;
      const s2 = m * m * (1 - c * c);
      if (s2 >= 1) {
        hits.push({...base, r: null, kind: 'total'});
        u = back;
      } else {
        const k = Math.sqrt(1 - s2);
        hits.push({...base, r: Math.asin(Math.sqrt(s2)) * DEG, kind: 'refract'});
        u = [m * u[0] + (m * c - k) * nn[0], m * u[1] + (m * c - k) * nn[1]];
        within = !within;
      }
    }
    o = at;
  }
  return {hits, end: o, dir: u, blocked: false};
}
/** chiết suất của thủy tinh nặng theo bước sóng (µm), n cho ánh sáng vàng 0,589 µm */
export const nOf = (n: number, um: number) => n + 0.0134 * (n - 1) * 1.6 * (1 / um ** 2 - 1 / 0.589 ** 2);
