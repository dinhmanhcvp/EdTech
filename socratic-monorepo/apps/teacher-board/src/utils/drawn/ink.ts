/** Đo đạc nét vẽ tay dùng chung cho các bộ đọc hình (mạch điện, cơ học, quang học, hóa hữu cơ, phả hệ…). Thuần hàm. */
import {simplify} from '../sketchSolid';

export interface Pt {
  x: number;
  y: number;
}
export interface StrokeLike {
  points: Pt[];
}

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Pt, b: Pt): Pt => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
export const boxOf = (ps: Pt[]) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of ps) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return {x0, y0, x1, y1, size: Math.max(x1 - x0, y1 - y0), c: {x: (x0 + x1) / 2, y: (y0 + y1) / 2}};
};
export const lenOf = (ps: Pt[]) => ps.reduce((s, q, i) => (i ? s + dist(ps[i - 1], q) : 0), 0);
/** chiếu p lên đoạn ab */
export const project = (p: Pt, a: Pt, b: Pt) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  const q = {x: a.x + t * dx, y: a.y + t * dy};
  return {t, q, d: dist(p, q)};
};
export const toPath = (p: Pt, ps: Pt[]) => {
  let d = ps.length === 1 ? dist(p, ps[0]) : Infinity;
  for (let i = 1; i < ps.length; i++) d = Math.min(d, project(p, ps[i - 1], ps[i]).d);
  return d;
};
export const insidePoly = (p: Pt, ps: Pt[]) => {
  let on = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    const [a, b] = [ps[i], ps[j]];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) on = !on;
  }
  return on;
};
/** góc nhọn (độ) giữa hai hướng, 0…180 */
export const angle = (u: Pt, v: Pt) => (Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1)))) * 180) / Math.PI;
export const minus = (a: Pt, b: Pt): Pt => ({x: a.x - b.x, y: a.y - b.y});
/** thêm điểm để hai điểm liền nhau cách nhau không quá `step` (nét công cụ Hình chỉ có các đỉnh) */
export function densify(ps: Pt[], step: number): Pt[] {
  const out: Pt[] = [ps[0]];
  for (let i = 1; i < ps.length; i++) {
    const n = Math.max(1, Math.ceil(dist(ps[i - 1], ps[i]) / step));
    for (let k = 1; k <= n; k++) out.push({x: ps[i - 1].x + ((ps[i].x - ps[i - 1].x) * k) / n, y: ps[i - 1].y + ((ps[i].y - ps[i - 1].y) * k) / n});
  }
  return out;
}

/** hộp bao xoay nhỏ nhất của một đường kín */
export function orientedBox(ps: Pt[]) {
  let area = 0;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) area += (ps[j].x * ps[i].y - ps[i].x * ps[j].y) / 2;
  let best = {s: Infinity, u: {x: 1, y: 0}, v: {x: 0, y: 1}, w: 0, h: 0, c: {x: 0, y: 0}};
  for (let deg = 0; deg < 90; deg += 3) {
    const a = (deg * Math.PI) / 180;
    const [u, v] = [{x: Math.cos(a), y: Math.sin(a)}, {x: -Math.sin(a), y: Math.cos(a)}];
    const pu = ps.map((p) => p.x * u.x + p.y * u.y);
    const pv = ps.map((p) => p.x * v.x + p.y * v.y);
    const [u0, u1, v0, v1] = [Math.min(...pu), Math.max(...pu), Math.min(...pv), Math.max(...pv)];
    const s = (u1 - u0) * (v1 - v0);
    // ưu tiên hộp thẳng đứng khi gần bằng nhau: hộp vẽ tay hơi méo không bị xoay nghiêng
    if (s < best.s * 0.97) best = {s, u, v, w: u1 - u0, h: v1 - v0, c: {x: ((u0 + u1) / 2) * u.x + ((v0 + v1) / 2) * v.x, y: ((u0 + u1) / 2) * u.y + ((v0 + v1) / 2) * v.y}};
  }
  if (best.h > best.w) best = {...best, u: best.v, v: best.u, w: best.h, h: best.w};
  return {...best, fill: Math.abs(area) / (best.s || 1)};
}

export interface Loop {
  strokes: number[];
  pts: Pt[];
  size: number;
}

/** đường kín nhỏ: một nét tự khép, hoặc 2–4 nét nối đuôi nhau (hộp vẽ từng cạnh) */
export function findLoops(D: Pt[][], span: number, max = 0.4, minFill = 0.6, turn = 2.1): Loop[] {
  const out: Loop[] = [];
  const open: number[] = [];
  D.forEach((ps, i) => {
    const b = boxOf(ps);
    if (b.size < 0.03 * span) return;
    if (dist(ps[0], ps[ps.length - 1]) < 0.28 * b.size && lenOf(ps) > turn * b.size) out.push({strokes: [i], pts: ps, size: b.size});
    else if (b.size < max * span) open.push(i);
  });
  const used = new Set<number>();
  for (const first of open) {
    if (used.has(first)) continue;
    const walk = (chain: number[], pts: Pt[]): Loop | null => {
      const size = boxOf(pts).size;
      const near = Math.max(5, 0.22 * size);
      if (chain.length > 1 && dist(pts[0], pts[pts.length - 1]) < near && lenOf(pts) > turn * size) return {strokes: chain, pts, size};
      if (chain.length === 4) return null;
      for (const j of open) {
        if (used.has(j) || chain.includes(j)) continue;
        const q = D[j];
        const tail = pts[pts.length - 1];
        const lim = Math.max(5, 0.22 * Math.min(Math.max(size, boxOf(q).size), 0.3 * span));
        for (const qs of [q, [...q].reverse()]) {
          if (dist(tail, qs[0]) > lim) continue;
          const r = walk([...chain, j], [...pts, ...qs]);
          if (r) return r;
        }
      }
      return null;
    };
    const r = walk([first], D[first]);
    if (r && r.size < max * span && Math.abs(orientedBox(r.pts).fill) > minFill) {
      out.push(r);
      r.strokes.forEach((k) => used.add(k));
    }
  }
  return out;
}

/** các đoạn zigzag trong một nét: [chỉ số điểm đầu, cuối] */
export function zigzags(ps: Pt[], span: number): [number, number][] {
  const v = simplify(ps, Math.max(2, 0.009 * span));
  const at = v.map((p) => ps.indexOf(p));
  const turn = v.map((p, i) => {
    if (!i || i === v.length - 1) return 0;
    const [a, b] = [minus(p, v[i - 1]), minus(v[i + 1], p)];
    const s = Math.sign(a.x * b.y - a.y * b.x);
    return angle(a, b) > 42 && dist(v[i - 1], p) < 0.2 * span && dist(p, v[i + 1]) < 0.2 * span ? s : 0;
  });
  const out: [number, number][] = [];
  for (let i = 1; i < v.length; ) {
    if (!turn[i]) {
      i++;
      continue;
    }
    const i0 = i;
    let j = i;
    while (j + 1 < v.length && turn[j + 1] === -turn[j]) j++;
    // răng đầu và răng cuối (nửa răng) rẽ vào dây: tính từ đỉnh trước / sau chỗ rẽ khi răng đó ngắn
    if (j - i >= 3) {
      const teeth = [];
      for (let k = i + 1; k <= j; k++) teeth.push(dist(v[k - 1], v[k]));
      const m = [...teeth].sort((a, b) => a - b)[teeth.length >> 1];
      i = j + 1;
      // rung tay trên một đường cong trơn cũng tạo răng li ti: răng thật phải thấy rõ so với cả hình
      if (m < Math.max(10, 0.035 * span)) continue;
      const from = dist(v[i0 - 1], v[i0]) <= 1.2 * m ? i0 - 1 : i0;
      const to = j + 1 < v.length && dist(v[j], v[j + 1]) <= 1.2 * m ? j + 1 : j;
      out.push([at[from], at[to]]);
    }
    i = j + 1;
  }
  return out;
}

/** từ trên xuống, trái sang phải (lệch ít theo chiều dọc coi như cùng hàng) */
export function readingOrder<T>(xs: T[], at: (x: T) => Pt): T[] {
  const ys = xs.map((x) => at(x).y);
  const row = Math.max(24, (Math.max(...ys) - Math.min(...ys)) * 0.12);
  return [...xs].sort((p, q) => (Math.abs(at(p).y - at(q).y) > row ? at(p).y - at(q).y : at(p).x - at(q).x));
}

/** các nét chữ đứng gần nhau thành một cụm ("R₁ = 20 Ω") */
export function wordsOf(D: Pt[][], labels: number[], span: number): number[][] {
  const left = new Set(labels);
  const out: number[][] = [];
  for (const i of labels) {
    if (!left.has(i)) continue;
    const group = [i];
    left.delete(i);
    for (let grew = true; grew; ) {
      grew = false;
      const b = boxOf(group.flatMap((k) => D[k]));
      for (const j of left) {
        const q = boxOf(D[j]);
        if (q.x0 < b.x1 + 0.05 * span && q.x1 > b.x0 - 0.05 * span && q.y0 < b.y1 + 0.02 * span && q.y1 > b.y0 - 0.02 * span) {
          group.push(j);
          left.delete(j);
          grew = true;
        }
      }
    }
    out.push(group.sort((a, b) => a - b));
  }
  return out;
}
