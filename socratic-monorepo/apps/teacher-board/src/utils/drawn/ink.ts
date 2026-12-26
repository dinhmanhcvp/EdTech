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

/** đầu mũi tên xòe dần về phía trong thân; vạch ngang (đầu đường kích thước) hay gạch chéo song song thì không xòe */
export function spread(ps: Pt[], tip: Pt, inner: Pt): number {
  const d = dist(tip, inner) || 1;
  const n = ps.length;
  const u = ps.map((r) => ((r.x - tip.x) * (inner.x - tip.x) + (r.y - tip.y) * (inner.y - tip.y)) / d);
  const v = ps.map((r) => ((r.x - tip.x) * (inner.y - tip.y) - (r.y - tip.y) * (inner.x - tip.x)) / d);
  const near = Math.min(...u) + 0.25 * (Math.max(...u) - Math.min(...u));
  const apex = v.filter((_, i) => u[i] <= near);
  const v0 = apex.reduce((s, x) => s + x, 0) / apex.length;
  const w = v.map((x) => Math.abs(x - v0));
  const [mu, mw] = [u.reduce((s, x) => s + x, 0) / n, w.reduce((s, x) => s + x, 0) / n];
  if (Math.max(...u) - Math.min(...u) < 0.3 * (Math.max(...v) - Math.min(...v))) return 0;
  return u.reduce((s, x, i) => s + (x - mu) * (w[i] - mw), 0) / (u.reduce((s, x) => s + (x - mu) ** 2, 0) || 1);
}
/** hai cánh mở về phía nào: 1 = mở vào phía trong thân (mũi tên chĩa ra), −1 = mở ra ngoài (đầu thấu kính phân kì), gần 0 = không rõ */
export function flare(ps: Pt[], tip: Pt, inner: Pt): number {
  const d = dist(tip, inner) || 1;
  const q = ps.map((r) => ({u: ((r.x - tip.x) * (inner.x - tip.x) + (r.y - tip.y) * (inner.y - tip.y)) / d, v: ((r.x - tip.x) * (inner.y - tip.y) - (r.y - tip.y) * (inner.x - tip.x)) / d}));
  const [u0, u1] = [Math.min(...q.map((r) => r.u)), Math.max(...q.map((r) => r.u))];
  const wide = (s: typeof q) => (s.length ? Math.max(...s.map((r) => r.v)) - Math.min(...s.map((r) => r.v)) : 0);
  const all = wide(q);
  if (all < 0.4 * (u1 - u0)) return 0;
  return (wide(q.filter((r) => r.u > u1 - 0.35 * (u1 - u0))) - wide(q.filter((r) => r.u < u0 + 0.35 * (u1 - u0)))) / all;
}
/** đỉnh và trục của đầu mũi tên (một nét gập, hoặc hai nét chụm): trục đi từ đỉnh vào giữa hai cánh */
export function headAxis(own: Pt[][]): {apex: Pt; axis: Pt} {
  const ends = own.map((ps) => [ps[0], ps[ps.length - 1]]);
  if (own.length === 1) {
    const [a, b] = ends[0];
    const apex = own[0].reduce((m, p) => (dist(p, a) + dist(p, b) > dist(m, a) + dist(m, b) ? p : m));
    return {apex, axis: minus(mid(a, b), apex)};
  }
  const [[a, a1], [b, b1]] = [0, 1].flatMap((i) => [0, 1].map((j) => [[ends[0][i], ends[0][1 - i]], [ends[1][j], ends[1][1 - j]]])).reduce((m, q) => (dist(q[0][0], q[1][0]) < dist(m[0][0], m[1][0]) ? q : m));
  return {apex: mid(a, b), axis: minus(mid(a1, b1), mid(a, b))};
}
/** lò xo: nét dài gấp nếp hay cuộn vòng dọc theo một trục; trả hai đầu */
export function coilOf(ps: Pt[], fat = 0.32): {a: Pt; b: Pt; turns: number} | null {
  const [a, b] = [ps[0], ps[ps.length - 1]];
  const L = dist(a, b);
  if (L < 30 || lenOf(ps) < 1.35 * L) return null;
  const n = {x: -(b.y - a.y) / L, y: (b.x - a.x) / L};
  const d = ps.map((p) => (p.x - a.x) * n.x + (p.y - a.y) * n.y);
  const amp = (Math.max(...d) - Math.min(...d)) / 2;
  if (amp < 0.025 * L || amp > fat * L) return null;
  const m = (Math.max(...d) + Math.min(...d)) / 2;
  let [cross, side] = [0, 0];
  for (const v of d) {
    const s = v > m + 0.35 * amp ? 1 : v < m - 0.35 * amp ? -1 : 0;
    if (s && s !== side) {
      if (side) cross++;
      side = s;
    }
  }
  return cross >= 5 ? {a, b, turns: Math.round((cross + 1) / 2)} : null;
}

/** đường tròn khớp nhất với các điểm (bình phương tối thiểu): tâm, bán kính, độ lệch tương đối, góc đã phủ (độ) */
export function roundOf(ps: Pt[]): {c: Pt; r: number; off: number; cover: number} {
  const n = ps.length;
  const m = {x: ps.reduce((s, p) => s + p.x, 0) / n, y: ps.reduce((s, p) => s + p.y, 0) / n};
  let [suu, svv, suv, su, sv] = [0, 0, 0, 0, 0];
  for (const p of ps) {
    const [u, v] = [p.x - m.x, p.y - m.y];
    const q = u * u + v * v;
    suu += u * u; svv += v * v; suv += u * v; su += (u * q) / 2; sv += (v * q) / 2;
  }
  const det = suu * svv - suv * suv || 1e-9;
  const c = {x: m.x + (su * svv - sv * suv) / det, y: m.y + (sv * suu - su * suv) / det};
  const d = ps.map((p) => dist(p, c));
  const r = d.reduce((a, b) => a + b, 0) / n;
  const bins = new Set(ps.map((p) => Math.floor(((Math.atan2(p.y - c.y, p.x - c.x) + Math.PI) * 180) / Math.PI / 10)));
  return {c, r, off: Math.sqrt(d.reduce((a, b) => a + (b - r) ** 2, 0) / n) / r, cover: bins.size * 10};
}

/** vòng vẽ quá tay: cuối nét đè qua đầu nét một đoạn thì cắt bỏ phần thừa ở hai đầu; null khi nét không khép */
function lap(ps: Pt[], size: number, turn: number): Pt[] | null {
  const at = [0];
  for (let i = 1; i < ps.length; i++) at.push(at[i - 1] + dist(ps[i - 1], ps[i]));
  const L = at[at.length - 1];
  if (L < turn * size) return null;
  const step = Math.max(1, Math.floor(ps.length / 90));
  let best: {i: number; j: number; cost: number} | null = null;
  for (let i = 0; at[i] < 0.24 * L; i += step)
    for (let j = ps.length - 1; j > i && L - at[j] + at[i] < 0.24 * L; j -= step) {
      const d = dist(ps[i], ps[j]);
      const cost = L - at[j] + at[i] + 3 * d;
      if (d < 0.1 * size && (!best || cost < best.cost)) best = {i, j, cost};
    }
  if (!best) return null;
  const out = ps.slice(best.i, best.j + 1);
  // phần thừa phải nằm ngay trên vòng: đuôi chìa ra ngoài là chữ hoặc hình khác
  const over = [ps.slice(0, best.i + 1), ps.slice(best.j)].filter((q) => lenOf(q) > 0.3 * size).flat();
  return lenOf(out) > turn * size && boxOf(out).size > 0.86 * size && over.every((p) => toPath(p, out) < 0.12 * size) ? out : null;
}

/** đường kín nhỏ: một nét tự khép, hoặc 2–4 nét nối đuôi nhau (hộp vẽ từng cạnh). `loose`: phấn trượt làm đứt một quãng rộng. `most`: số nét nhiều nhất của một hình */
export function findLoops(D: Pt[][], span: number, max = 0.4, minFill = 0.6, turn = 2.1, loose = false, most = 4): Loop[] {
  const out: Loop[] = [];
  const open: number[] = [];
  D.forEach((ps, i) => {
    const b = boxOf(ps);
    if (b.size < 0.03 * span) return;
    if (dist(ps[0], ps[ps.length - 1]) < (loose ? 0.4 : 0.28) * b.size && lenOf(ps) > turn * b.size) out.push({strokes: [i], pts: ps, size: b.size});
    else {
      const own = lap(ps, b.size, turn);
      if (own) out.push({strokes: [i], pts: own, size: b.size});
      else if (b.size < max * span) open.push(i);
    }
  });
  const used = new Set<number>();
  // vòng tròn vẽ hụt nhiều, hoặc đứt làm hai cung: cùng nằm trên một đường tròn
  const ring = (idx: number[]) => {
    const pts = idx.flatMap((i) => D[i]);
    const size = boxOf(pts).size;
    const o = roundOf(pts);
    if (o.off > (loose ? 0.14 : 0.11) || o.cover < (idx.length > 1 || loose ? 270 : 300) || o.r * 2 > 1.35 * size || size > max * span) return;
    const at = (p: Pt) => Math.atan2(p.y - o.c.y, p.x - o.c.x);
    out.push({strokes: idx, pts: [...pts].sort((p, q) => at(p) - at(q)), size});
    idx.forEach((i) => used.add(i));
  };
  const curved = D.map((ps, i) => i).filter((i) => !out.some((o) => o.strokes.includes(i)) && boxOf(D[i]).size > 0.03 * span && D[i].length > 7 && dist(D[i][0], D[i][D[i].length - 1]) < 0.96 * lenOf(D[i]));
  curved.forEach((i) => ring([i]));
  curved.forEach((i, k) => curved.slice(k + 1).forEach((j) => used.has(i) || used.has(j) || (Math.min(...[D[i][0], D[i][D[i].length - 1]].map((p) => Math.min(dist(p, D[j][0]), dist(p, D[j][D[j].length - 1])))) < 0.35 * boxOf([...D[i], ...D[j]]).size && ring([i, j]))));
  // nhiều cách nối đuôi cùng khép kín được (dây chạm hộp, hai hộp sát nhau): cách nào khe hở ít nhất là hình thật
  const ways: {loop: Loop; cost: number}[] = [];
  for (const first of open) {
    if (used.has(first)) continue;
    let budget = 400;
    const walk = (chain: number[], pts: Pt[], gaps: number): void => {
      const size = boxOf(pts).size;
      const shut = dist(pts[0], pts[pts.length - 1]);
      if (chain.length > 1 && shut < Math.max(5, 0.28 * size) && lenOf(pts) > turn * size) {
        if (size < max * span && Math.abs(orientedBox(pts).fill) > minFill) ways.push({loop: {strokes: chain, pts, size}, cost: (gaps + shut) / size});
        return;
      }
      if (chain.length === most) return;
      for (const j of open) {
        if (used.has(j) || chain.includes(j) || budget-- < 0) continue;
        const q = D[j];
        const lim = Math.max(5, (loose ? 0.36 : 0.27) * Math.min(Math.max(size, boxOf(q).size), 0.25 * span));
        for (const qs of [q, [...q].reverse()]) {
          const d = dist(pts[pts.length - 1], qs[0]);
          if (d <= lim) walk([...chain, j], [...pts, ...qs], gaps + d);
        }
      }
    };
    walk([first], D[first], 0);
  }
  for (const {loop} of ways.sort((p, q) => p.cost - q.cost)) {
    if (loop.strokes.some((k) => used.has(k))) continue;
    out.push(loop);
    loop.strokes.forEach((k) => used.add(k));
  }
  return out;
}

/** các đoạn zigzag trong một nét: [chỉ số điểm đầu, cuối] */
export function zigzags(ps: Pt[], span: number): [number, number][] {
  const all = simplify(ps, Math.max(2, 0.009 * span));
  // đỉnh răng vẽ tròn thành hai chỗ gãy sát nhau: coi là một đỉnh
  const v = all.filter((p, i) => !i || i === all.length - 1 || dist(all[i - 1], p) > 0.02 * span);
  const at = v.map((p) => ps.indexOf(p));
  const turn = v.map((p, i) => {
    if (!i || i === v.length - 1) return 0;
    const [a, b] = [minus(p, v[i - 1]), minus(v[i + 1], p)];
    const s = Math.sign(a.x * b.y - a.y * b.x);
    return angle(a, b) > 36 && dist(v[i - 1], p) < 0.2 * span && dist(p, v[i + 1]) < 0.2 * span ? s : 0;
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
