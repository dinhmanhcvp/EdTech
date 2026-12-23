/**
 * Sơ đồ mạch điện VẼ TAY → `Circuit` (linh kiện + dây), giữ bố cục đã vẽ. Chạy trong trình duyệt, không gọi AI.
 *  1. tìm linh kiện: hộp (điện trở), vòng tròn có ⊗ / A / V, cặp vạch song song (nguồn, tụ), đoạn zigzag
 *  2. nét còn lại là dây: cắt chỗ dây chui vào linh kiện, nối đầu dây vào linh kiện, vào nhau, vào thân dây khác (chữ T)
 *  3. cần gạt nghiêng bên một đầu dây hở là khóa K; mạch không nguồn có đúng hai đầu hở là hai đầu đặt hiệu điện thế
 *  4. nắn thẳng dây gần ngang / gần dọc, đặt tên theo chữ ghi cạnh linh kiện hoặc theo thứ tự đọc
 * Linh kiện phải chạm dây mới tính: chữ số "0", dấu "=" trong đề bài không thành linh kiện.
 */
import {simplify} from '../sketchSolid';
import {subscript, type Circuit, type Part, type PartKind, type Pt} from './netlist';

export interface CircuitSketch {
  circuit: Circuit;
  /** false: giống mạch điện nhưng cũng có thể là hình khác → hỏi người vẽ */
  sure: boolean;
  /** tâm từng cụm chữ ghi trên hình, và nhãn đã đọc được */
  notes: Pt[];
  known: Label[];
  /** chỉ số các nét là chữ ghi thêm (giữ nguyên trên bảng khi thay nét vẽ bằng kí hiệu gọn) */
  labels: number[];
}
interface StrokeLike {
  points: Pt[];
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Pt, b: Pt): Pt => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
const boxOf = (ps: Pt[]) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of ps) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return {x0, y0, x1, y1, size: Math.max(x1 - x0, y1 - y0), c: {x: (x0 + x1) / 2, y: (y0 + y1) / 2}};
};
const lenOf = (ps: Pt[]) => ps.reduce((s, q, i) => (i ? s + dist(ps[i - 1], q) : 0), 0);
/** chiếu p lên đoạn ab */
const project = (p: Pt, a: Pt, b: Pt) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  const q = {x: a.x + t * dx, y: a.y + t * dy};
  return {t, q, d: dist(p, q)};
};
const toPath = (p: Pt, ps: Pt[]) => {
  let d = ps.length === 1 ? dist(p, ps[0]) : Infinity;
  for (let i = 1; i < ps.length; i++) d = Math.min(d, project(p, ps[i - 1], ps[i]).d);
  return d;
};
const insidePoly = (p: Pt, ps: Pt[]) => {
  let on = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    const [a, b] = [ps[i], ps[j]];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) on = !on;
  }
  return on;
};
/** góc nhọn (độ) giữa hai hướng, 0…180 */
const angle = (u: Pt, v: Pt) => (Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1)))) * 180) / Math.PI;
const minus = (a: Pt, b: Pt): Pt => ({x: a.x - b.x, y: a.y - b.y});
/** thêm điểm để hai điểm liền nhau cách nhau không quá `step` (nét công cụ Hình chỉ có các đỉnh) */
function densify(ps: Pt[], step: number): Pt[] {
  const out: Pt[] = [ps[0]];
  for (let i = 1; i < ps.length; i++) {
    const n = Math.max(1, Math.ceil(dist(ps[i - 1], ps[i]) / step));
    for (let k = 1; k <= n; k++) out.push({x: ps[i - 1].x + ((ps[i].x - ps[i - 1].x) * k) / n, y: ps[i - 1].y + ((ps[i].y - ps[i - 1].y) * k) / n});
  }
  return out;
}

/** hộp bao xoay nhỏ nhất của một đường kín */
function orientedBox(ps: Pt[]) {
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

/** linh kiện tìm được, trước khi biết hai đầu nối nằm ở đâu */
interface Comp {
  kind: PartKind;
  strokes: number[];
  c: Pt;
  inside: (p: Pt) => boolean;
  /** khoảng cách tới đường bao */
  gap: (p: Pt) => number;
  /** hai đầu đã biết (nguồn, tụ, zigzag) */
  ends?: [Pt, Pt];
  /** hộp / vòng tròn: hai trục và nửa kích thước, dùng để chọn đầu nối theo chỗ dây chạm vào */
  axes?: {u: Pt; hw: number; v: Pt; hh: number; round: boolean};
  cells?: number;
  /** kí hiệu chỉ có ở mạch điện (không phải một hộp hay vòng tròn trơn) */
  strong: boolean;
}

interface Loop {
  strokes: number[];
  pts: Pt[];
  size: number;
}

/** đường kín nhỏ: một nét tự khép, hoặc 2–4 nét nối đuôi nhau (hộp vẽ từng cạnh) */
function findLoops(D: Pt[][], span: number): Loop[] {
  const out: Loop[] = [];
  const open: number[] = [];
  D.forEach((ps, i) => {
    const b = boxOf(ps);
    if (b.size < 0.03 * span) return;
    if (dist(ps[0], ps[ps.length - 1]) < 0.28 * b.size && lenOf(ps) > 2.1 * b.size) out.push({strokes: [i], pts: ps, size: b.size});
    else if (b.size < 0.4 * span) open.push(i);
  });
  const used = new Set<number>();
  for (const first of open) {
    if (used.has(first)) continue;
    const walk = (chain: number[], pts: Pt[]): Loop | null => {
      const size = boxOf(pts).size;
      const near = Math.max(5, 0.22 * size);
      if (chain.length > 1 && dist(pts[0], pts[pts.length - 1]) < near && lenOf(pts) > 2.1 * size) return {strokes: chain, pts, size};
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
    if (r && r.size < 0.4 * span && Math.abs(orientedBox(r.pts).fill) > 0.6) {
      out.push(r);
      r.strokes.forEach((k) => used.add(k));
    }
  }
  return out;
}

/** kí hiệu trong vòng tròn: ⊗ đèn, A, V; '~' (nguồn xoay chiều) chưa hỗ trợ */
function glyphKind(pts: Pt[], c: Pt, r: number): 'lamp' | 'ammeter' | 'voltmeter' | 'ac' {
  const rel = pts.map((p) => ({x: (p.x - c.x) / r, y: (p.y - c.y) / r}));
  const spread = (ps: Pt[]) => (ps.length ? Math.max(...ps.map((p) => p.x)) - Math.min(...ps.map((p) => p.x)) : 0);
  const b = boxOf(rel);
  const [hi, lo] = [b.y0, b.y1];
  if (hi > -0.35 && lo < 0.35) return 'ac';
  const top = spread(rel.filter((p) => p.y < hi + 0.25 * (lo - hi)));
  const bot = spread(rel.filter((p) => p.y > lo - 0.25 * (lo - hi)));
  // ⊗ rộng cả trên lẫn dưới; V chụm ở dưới, A chụm ở trên
  if (Math.min(top, bot) > 0.55 * Math.max(top, bot)) return 'lamp';
  return top > bot ? 'voltmeter' : 'ammeter';
}

function loopComps(D: Pt[][], loops: Loop[], span: number): Comp[] | 'ac' {
  const comps: (Comp & {pts: Pt[]; size: number})[] = [];
  for (const L of [...loops].sort((a, b) => a.size - b.size)) {
    if (L.size > 0.42 * span || L.size < 0.045 * span) continue;
    // khung dây của một nhánh con: có linh kiện khác nằm TRÊN đường bao của nó
    if (comps.some((q) => toPath(q.c, L.pts) < 0.45 * q.size)) continue;
    const b = orientedBox(L.pts);
    const aspect = b.w / (b.h || 1);
    const round = b.fill < 0.84 && aspect < 1.5;
    if (b.fill < 0.66 || (round && b.fill < 0.7)) continue;
    const inner = D.map((ps, i) => ({ps, i})).filter(({ps, i}) => !L.strokes.includes(i) && boxOf(ps).size < 1.8 * L.size && dist(boxOf(ps).c, b.c) < 0.35 * L.size);
    let kind: PartKind = 'resistor';
    let strong = false;
    const own = [...L.strokes];
    if (round) {
      const glyph = inner.filter(({ps}) => boxOf(ps).size < 1.35 * L.size);
      const g = glyph.length ? glyphKind(glyph.flatMap((q) => q.ps), b.c, L.size / 2) : 'lamp';
      if (g === 'ac') return 'ac';
      kind = g;
      strong = glyph.length > 0;
      own.push(...glyph.map((q) => q.i));
    } else {
      // mũi tên chéo xuyên hộp: biến trở; nét khác trong hộp là chữ ghi thêm
      for (const {ps, i} of inner) {
        let far: [Pt, Pt] = [ps[0], ps[ps.length - 1]];
        for (const p of ps) if (dist(ps[0], p) > dist(...far)) far = [ps[0], p];
        const tilt = angle(minus(far[1], far[0]), b.u);
        if (!insidePoly(far[0], L.pts) && !insidePoly(far[1], L.pts) && Math.min(tilt, 180 - tilt) > 18 && Math.min(tilt, 180 - tilt) < 82 && ps.some((p) => insidePoly(p, L.pts))) {
          kind = 'rheostat';
          strong = true;
          own.push(i);
        } else if (insidePoly(boxOf(ps).c, L.pts)) own.push(i);
      }
    }
    comps.push({kind, strokes: own, c: b.c, inside: (p) => insidePoly(p, L.pts), gap: (p) => toPath(p, L.pts), axes: {u: b.u, hw: b.w / 2, v: b.v, hh: b.h / 2, round}, strong, pts: L.pts, size: L.size});
  }
  // vòng trơn nhỏ hơn hẳn các linh kiện khác: số 0, chữ O trong "10 Ω"
  const top = Math.max(0, ...comps.map((q) => q.size));
  return comps.filter((q) => q.strong || !q.axes!.round || q.size > 0.45 * top);
}

/** cặp (hay dãy) vạch song song vuông góc với dây: nguồn (dài, ngắn) hoặc tụ (bằng nhau) */
function plateComps(D: Pt[][], taken: Set<number>, span: number, tol: number): Comp[] {
  const bars = D.map((ps, i) => ({i, a: ps[0], b: ps[ps.length - 1], ps}))
    .filter((q) => !taken.has(q.i))
    .map((q) => ({...q, len: dist(q.a, q.b), c: mid(q.a, q.b)}))
    .filter((q) => q.len > 0.025 * span && q.len < 0.28 * span && q.len > 0.9 * lenOf(q.ps));
  const out: Comp[] = [];
  const used = new Set<number>();
  for (const first of [...bars].sort((a, b) => b.len - a.len)) {
    if (used.has(first.i)) continue;
    const along = minus(first.b, first.a);
    const n = {x: -along.y / first.len, y: along.x / first.len};
    const at = (p: Pt) => (p.x - first.c.x) * n.x + (p.y - first.c.y) * n.y;
    const side = (p: Pt) => ((p.x - first.c.x) * along.x + (p.y - first.c.y) * along.y) / first.len;
    const cand = bars
      .filter((q) => !used.has(q.i) && (q === first || (Math.min(angle(minus(q.b, q.a), along), 180 - angle(minus(q.b, q.a), along)) < 24 && Math.abs(side(q.c)) < 0.35 * first.len)))
      .sort((p, q) => at(p.c) - at(q.c));
    // dãy liền nhau quanh vạch đầu, khe không rộng hơn vạch dài
    const k0 = cand.indexOf(first);
    const lim = Math.min(0.95 * first.len, 0.12 * span);
    let [lo, hi] = [k0, k0];
    while (lo > 0 && at(cand[lo].c) - at(cand[lo - 1].c) < lim) lo--;
    while (hi < cand.length - 1 && at(cand[hi + 1].c) - at(cand[hi].c) < lim) hi++;
    const row = cand.slice(lo, hi + 1);
    if (row.length < 2 || row.length % 2) continue;
    const [p, q] = [row[0], row[row.length - 1]];
    if (at(q.c) - at(p.c) < 2) continue;
    const ids = new Set(row.map((r) => r.i));
    // phải có dây tới từ PHÍA NGOÀI của cả hai vạch ngoài cùng, đủ dài để là dây (dấu "=", thân chữ R và số 1 trong chữ không có)
    const fed = (bar: (typeof bars)[number], dir: 1 | -1) =>
      D.some((ps, i) => !ids.has(i) && !taken.has(i) && ps.some((w) => (at(w) - at(bar.c)) * dir > 0.6 * first.len) && ps.some((w) => {
        const d = (at(w) - at(bar.c)) * dir;
        return d > -0.3 * tol && d < 1.3 * tol && Math.abs(side(w) - side(bar.c)) < 0.4 * Math.max(bar.len, 0.6 * first.len);
      }));
    if (!fed(p, -1) || !fed(q, 1)) continue;
    const lens = row.map((r) => r.len);
    const uneven = Math.min(...lens) / Math.max(...lens) < 0.8;
    const kind: PartKind = uneven || row.length > 2 ? 'battery' : 'capacitor';
    const plus = kind === 'battery' && q.len > p.len ? q : p;
    const [z0, z1] = [at(p.c), at(q.c)];
    row.forEach((r) => used.add(r.i));
    out.push({
      kind, strokes: [...ids], c: mid(p.c, q.c), cells: row.length / 2, strong: true,
      ends: [plus.c, plus === p ? q.c : p.c],
      inside: (w) => at(w) > z0 && at(w) < z1 && Math.abs(side(w)) < 0.5 * first.len,
      gap: (w) => Math.min(project(w, p.a, p.b).d, project(w, q.a, q.b).d),
    });
  }
  return out;
}

/** các đoạn zigzag trong một nét: [chỉ số điểm đầu, cuối] */
function zigzags(ps: Pt[], span: number): [number, number][] {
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
    let j = i;
    while (j + 1 < v.length && turn[j + 1] === -turn[j]) j++;
    // răng đầu và răng cuối (nửa răng) rẽ vào dây: tính từ đỉnh trước / sau chỗ rẽ khi răng đó ngắn
    if (j - i >= 3) {
      const teeth = [];
      for (let k = i + 1; k <= j; k++) teeth.push(dist(v[k - 1], v[k]));
      const m = [...teeth].sort((a, b) => a - b)[teeth.length >> 1];
      const from = dist(v[i - 1], v[i]) <= 1.2 * m ? i - 1 : i;
      const to = j + 1 < v.length && dist(v[j], v[j + 1]) <= 1.2 * m ? j + 1 : j;
      out.push([at[from], at[to]]);
    }
    i = j + 1;
  }
  return out;
}

interface End {
  run: number;
  tail: boolean;
}

/** `read`: đọc chữ của một cụm nét (bộ đọc chữ trên máy); không có thì tên và giá trị lấy mặc định. `typed`: nhãn gõ sẵn trên bảng */
export function recognizeCircuit(strokes: StrokeLike[], read?: (idx: number[]) => string, typed: Label[] = []): CircuitSketch | null {
  if (strokes.length < 2 || strokes.length > 160) return null;
  const raw = strokes.map((s) => s.points.filter((p, i, a) => !i || p.x !== a[i - 1].x || p.y !== a[i - 1].y));
  const all = raw.flat();
  if (!all.length) return null;
  const span = boxOf(all).size;
  if (span < 90) return null;
  const tol = Math.max(9, Math.min(36, 0.05 * span));
  const D = raw.map((ps) => (ps.length > 1 ? densify(ps, Math.max(2, span / 220)) : ps));

  // ---------- 1. linh kiện
  const loops = findLoops(D, span);
  const lc = loopComps(D, loops, span);
  if (lc === 'ac') return null;
  const comps: Comp[] = [...lc];
  const taken = new Set(comps.flatMap((q) => q.strokes));
  comps.push(...plateComps(D, taken, span, tol));
  comps.slice(lc.length).forEach((q) => q.strokes.forEach((i) => taken.add(i)));
  const cuts = new Map<number, [number, number][]>();
  D.forEach((ps, i) => {
    if (taken.has(i) || ps.length < 6) return;
    const z = zigzags(ps, span).filter(([a, b]) => dist(ps[a], ps[b]) > 0.05 * span);
    if (!z.length) return;
    cuts.set(i, z);
    for (const [a, b] of z) comps.push({kind: 'resistor', strokes: [], c: mid(ps[a], ps[b]), ends: [ps[a], ps[b]], inside: () => false, gap: (p) => Math.min(dist(p, ps[a]), dist(p, ps[b])), strong: true});
  });
  if (!comps.length) return null;

  // ---------- 2. dây: nét lớn, và nét nhỏ thẳng có đầu chạm mạch; còn lại là chữ
  const big = (i: number) => boxOf(D[i]).size >= 0.16 * span || cuts.has(i);
  const rest = D.map((_, i) => i).filter((i) => !taken.has(i));
  const wires = new Set(rest.filter(big));
  const dots = rest.filter((i) => boxOf(D[i]).size < 0.04 * span).map((i) => boxOf(D[i]).c);
  loops.filter((L) => L.size <= 0.06 * span && L.strokes.every((i) => !taken.has(i))).forEach((L) => dots.push(boxOf(L.pts).c));
  // chữ ghi sát linh kiện (R₁ = 20 Ω, K, E…): nét nhỏ cong / gấp xiên, cùng các nét thẳng kề nó (thân chữ R) — không được lẫn vào dây
  const text = new Set<number>();
  {
    // nét rất nhỏ chỉ tính khi thẳng (một nét của chữ K, dấu =); chấm tròn là chỗ nối dây
    const small = rest.filter((i) => !big(i) && (boxOf(D[i]).size >= 0.04 * span || (boxOf(D[i]).size > 0.015 * span && dist(D[i][0], D[i][D[i].length - 1]) > 0.9 * lenOf(D[i]))));
    const solid = [...comps.map((q) => q.gap), ...[...wires].map((i) => (p: Pt) => toPath(p, D[i]))];
    const near = (p: Pt) => solid.reduce((m, f, k) => (f(p) < m.d ? {d: f(p), k} : m), {d: tol, k: -1});
    const info = new Map(
      small.map((i) => {
        const ps = D[i];
        const v = simplify(ps, Math.max(2, 0.12 * boxOf(ps).size));
        const tilt = v.slice(1).map((p, j) => (Math.atan2(Math.abs(p.y - v[j].y), Math.abs(p.x - v[j].x)) * 180) / Math.PI);
        const slanted = tilt.filter((a) => a > 22 && a < 68).length;
        const [n0, n1] = [near(ps[0]), near(ps[ps.length - 1])];
        return [i, {
          b: boxOf(ps),
          straight: v.length === 2,
          /** hai đầu ở hai vật khác nhau: đang nối mạch */
          links: n0.k >= 0 && n1.k >= 0 && n0.k !== n1.k && n0.d + n1.d < tol,
          /** cần gạt khóa hoặc đoạn dây ngang bắt đầu ngay từ mạch */
          rooted: v.length === 2 && tilt[0] < 78 && Math.min(n0.d, n1.d) < 0.5 * tol,
          letter: v.length > 3 || (v.length === 3 && slanted > 1) || dist(ps[0], ps[ps.length - 1]) < 0.4 * lenOf(ps),
        }] as const;
      }),
    );
    const apart = (i: number, j: number) => {
      const [p, q] = [info.get(i)!.b, info.get(j)!.b];
      return Math.max(p.x0 - q.x1, q.x0 - p.x1, p.y0 - q.y1, q.y0 - p.y1);
    };
    small.filter((i) => info.get(i)!.letter && !info.get(i)!.links).forEach((i) => text.add(i));
    // chữ chỉ có nét thẳng (K, A, E, N): từ ba nét chụm lại, không nét nào nối mạch
    const loose = small.filter((i) => !text.has(i) && !info.get(i)!.links && !info.get(i)!.rooted);
    for (const i of loose) {
      const mates = loose.filter((j) => apart(i, j) < 0.015 * span);
      if (mates.length > 2) mates.forEach((j) => text.add(j));
    }
    for (let grew = true; grew; ) {
      grew = false;
      for (const i of loose) {
        if (text.has(i) || ![...text].some((j) => apart(i, j) < Math.max(0.03 * span, 0.6 * info.get(j)!.b.size))) continue;
        text.add(i);
        grew = true;
      }
    }
  }
  const touches = (p: Pt) => comps.some((q) => q.gap(p) < tol) || [...wires].some((i) => toPath(p, D[i]) < tol);
  for (let grew = true; grew; ) {
    grew = false;
    for (const i of rest) {
      const ps = D[i];
      if (wires.has(i) || text.has(i) || boxOf(ps).size < 0.04 * span) continue;
      const v = simplify(ps, Math.max(2.5, 0.015 * span));
      if (v.length > 4 || lenOf(v) < 0.88 * lenOf(ps) || (dist(ps[0], ps[ps.length - 1]) < 0.4 * lenOf(ps))) continue;
      if (touches(ps[0]) || touches(ps[ps.length - 1])) {
        wires.add(i);
        grew = true;
      }
    }
  }
  /** đoạn dây sau khi cắt bỏ phần chui vào linh kiện */
  const runs: {v: Pt[]; small: boolean; ink: number}[] = [];
  for (const i of wires) {
    const ps = D[i];
    let cur: Pt[] = [];
    const flush = () => {
      if (cur.length > 1 && lenOf(cur) > 0.35 * tol) runs.push({v: simplify(cur, Math.max(2.5, 0.017 * span)), small: !big(i), ink: i});
      cur = [];
    };
    ps.forEach((p, k) => {
      const z = cuts.get(i)?.find(([a, b]) => k > a && k < b);
      if (z || comps.some((q) => q.inside(p))) flush();
      else cur.push(p);
    });
    flush();
  }
  for (const r of runs) {
    // móc nhỏ ở đầu nét (đặt, nhấc bút)
    while (r.v.length > 2 && dist(r.v[0], r.v[1]) < 0.4 * tol) r.v.splice(1, 1);
    while (r.v.length > 2 && dist(r.v[r.v.length - 1], r.v[r.v.length - 2]) < 0.4 * tol) r.v.splice(r.v.length - 2, 1);
  }

  // ---------- 3. hai đầu của từng linh kiện
  const ends: End[] = runs.flatMap((_, k) => [{run: k, tail: false}, {run: k, tail: true}]);
  const pos = (e: End) => runs[e.run].v[e.tail ? runs[e.run].v.length - 1 : 0];
  const bodyGap = (e: End) => Math.min(Infinity, ...runs.map((r, k) => (k === e.run ? Infinity : toPath(pos(e), r.v))));
  const at = new Map<End, {comp: number; side: 0 | 1}>();
  const contact = comps.map(() => [] as End[]);
  for (const e of ends) {
    let best = -1;
    comps.forEach((q, k) => {
      if (q.gap(pos(e)) < tol && (best < 0 || q.gap(pos(e)) < comps[best].gap(pos(e)))) best = k;
    });
    // đầu dây nằm ngay trên thân dây khác thì là chỗ rẽ nhánh, không phải chạm linh kiện ở gần
    if (best >= 0 && !(bodyGap(e) < 0.35 * tol && comps[best].gap(pos(e)) > 0.6 * tol)) contact[best].push(e);
  }
  const terms: ([Pt, Pt] | null)[] = comps.map((q, k) => {
    if (q.ends) return q.ends;
    const cs = contact[k].map(pos);
    if (!cs.length) return null;
    const {u, v, hw, hh, round} = q.axes!;
    let far: [Pt, Pt] = [cs[0], cs[0]];
    for (const a of cs) for (const b of cs) if (dist(a, b) > dist(...far)) far = [a, b];
    let dir = u;
    let half = hw;
    if (dist(...far) > 0.6 * Math.min(hw, hh)) {
      const d = minus(far[1], far[0]);
      const [du, dv] = [Math.abs(d.x * u.x + d.y * u.y) / (2 * hw), Math.abs(d.x * v.x + d.y * v.y) / (2 * hh)];
      if (round) dir = {x: d.x / Math.hypot(d.x, d.y), y: d.y / Math.hypot(d.x, d.y)};
      else if (dv > du * 1.15) [dir, half] = [v, hh];
    } else if (round) {
      const d = minus(q.c, cs[0]);
      dir = {x: d.x / Math.hypot(d.x, d.y), y: d.y / Math.hypot(d.x, d.y)};
    }
    if (round) {
      half = (hw + hh) / 2;
      if (Math.abs(dir.y) < 0.35) dir = {x: Math.sign(dir.x) || 1, y: 0};
      else if (Math.abs(dir.x) < 0.35) dir = {x: 0, y: Math.sign(dir.y)};
    }
    return [{x: q.c.x - dir.x * half, y: q.c.y - dir.y * half}, {x: q.c.x + dir.x * half, y: q.c.y + dir.y * half}];
  });
  contact.forEach((es, k) => es.forEach((e) => at.set(e, {comp: k, side: dist(pos(e), terms[k]![0]) <= dist(pos(e), terms[k]![1]) ? 0 : 1})));

  // ---------- 4. khóa K: cần gạt nghiêng, gốc ở một đầu dây, đầu dây bên kia hướng về gốc
  const free = () => ends.filter((e) => !at.has(e) && runs[e.run].v.length > 1);
  const heading = (e: End) => {
    const v = runs[e.run].v;
    return e.tail ? minus(v[v.length - 1], v[v.length - 2]) : minus(v[0], v[1]);
  };
  const switches: {base: Pt; far: End; lever: End; whole: boolean}[] = [];
  for (const tip of free()) {
    const v = runs[tip.run].v;
    if (switches.some((s) => s.lever.run === tip.run || s.far === tip)) continue;
    const Q = pos(tip);
    const B = tip.tail ? v[v.length - 2] : v[1];
    const L = dist(B, Q);
    if (L < 0.05 * span || L > 0.32 * span) continue;
    const other: End = ends.find((e) => e.run === tip.run && e.tail !== tip.tail)!;
    const whole = v.length === 2;
    // gốc cần gạt phải là đầu một dây khác hoặc chỗ gãy của chính nét dây đó
    const root = whole ? ends.find((e) => e.run !== tip.run && dist(pos(e), pos(other)) < tol) : undefined;
    const baseComp = whole ? at.get(other) : undefined;
    if (whole && !root && !baseComp) continue;
    let best: End | null = null;
    for (const R of free()) {
      if (R.run === tip.run && whole) continue;
      if (R === tip || (root && R === root) || R.run === root?.run && dist(pos(R), pos(root!)) < tol) continue;
      const d = dist(B, pos(R));
      const a = angle(minus(Q, B), minus(pos(R), B));
      if (d < 0.6 * L || d > 1.8 * L || a < 13 || a > 78 || dist(Q, pos(R)) < 0.5 * tol) continue;
      if (angle(heading(R), minus(B, pos(R))) > 26) continue;
      if (!best || d < dist(B, pos(best))) best = R;
    }
    if (best) switches.push({base: root ? pos(root) : B, far: best, lever: tip, whole});
  }

  // ---------- 5. nút: gộp đầu dây với nhau, với linh kiện, với thân dây khác
  const V: Pt[] = [];
  const up: number[] = [];
  const find = (i: number): number => (up[i] === i ? i : (up[i] = find(up[i])));
  const add = (p: Pt) => {
    V.push({...p});
    up.push(V.length - 1);
    return V.length - 1;
  };
  /** nút của linh kiện không dời theo đầu dây */
  const join = (i: number, j: number) => {
    up[find(i)] = find(j);
  };
  const T = terms.map((t) => (t ? ([add(t[0]), add(t[1])] as [number, number]) : null));
  const sw: {a: number; b: number}[] = [];
  const dead = new Set<number>();
  for (const s of switches) {
    const r = runs[s.lever.run];
    if (s.whole) dead.add(s.lever.run);
    else if (s.lever.tail) r.v.pop();
    else r.v.shift();
  }
  const W = runs.map((r) => r.v.map(add));
  const vid = (e: End) => W[e.run][e.tail ? W[e.run].length - 1 : 0];
  const nearestVertex = (p: Pt, except: number) => {
    let best = -1;
    W.forEach((w, k) => {
      if (dead.has(k)) return;
      for (const i of [w[0], w[w.length - 1]]) if (i !== except && dist(V[i], p) < tol && (best < 0 || dist(V[i], p) < dist(V[best], p))) best = i;
    });
    return best;
  };
  for (const s of switches) {
    const b = add(pos(s.far));
    join(b, vid(s.far));
    const a = add(s.base);
    const j = nearestVertex(s.base, b);
    const onComp = s.whole ? at.get(ends.find((e) => e.run === s.lever.run && e.tail !== s.lever.tail)!) : undefined;
    if (onComp) join(a, T[onComp.comp]![onComp.side]);
    else if (j >= 0) join(a, j);
    sw.push({a, b});
  }
  const live = ends.filter((e) => !dead.has(e.run) && W[e.run].length > 1);
  const atSwitch = (e: End) => switches.some((s) => s.far === e || dist(pos(e), s.base) < 2);
  for (const e of live) {
    const c = at.get(e);
    if (c) join(vid(e), T[c.comp]![c.side]);
  }
  // đầu – đầu, gần nhất trước
  const loose = live.filter((e) => !at.has(e));
  const pairs: {d: number; a: End; b: End}[] = [];
  loose.forEach((a, i) => loose.slice(i + 1).forEach((b) => {
    if (a.run === b.run && lenOf(runs[a.run].v) < 4 * tol) return;
    const d = dist(V[vid(a)], V[vid(b)]);
    if (d < tol && !(atSwitch(a) && atSwitch(b))) pairs.push({d, a, b});
  }));
  const joined = new Set<End>(live.filter((e) => at.has(e) || atSwitch(e)));
  for (const {a, b} of pairs.sort((p, q) => p.d - q.d)) {
    if (joined.has(a) && joined.has(b)) continue;
    join(vid(a), vid(b));
    joined.add(a).add(b);
  }
  // đầu – thân dây khác (chữ T): chèn một đỉnh vào thân dây đó
  const splice = (p: Pt, own: number | null, lim: number, id: number): boolean => {
    let best: {k: number; j: number; q: Pt; d: number} | null = null;
    W.forEach((w, k) => {
      if (dead.has(k)) return;
      for (let j = 1; j < w.length; j++) {
        if (find(w[j]) === find(id) || find(w[j - 1]) === find(id)) {
          if (k === own || lim <= tol) continue;
        }
        const r = project(p, V[w[j - 1]], V[w[j]]);
        if (r.d < lim && (!best || r.d < best.d)) best = {k, j, q: r.q, d: r.d};
      }
    });
    const hit = best as {k: number; j: number; q: Pt; d: number} | null;
    if (!hit) return false;
    const w = W[hit.k];
    const near = [w[hit.j - 1], w[hit.j]].find((i) => dist(V[i], hit.q) < 0.5 * tol);
    if (near !== undefined) join(id, near);
    else {
      const m = add(hit.q);
      w.splice(hit.j, 0, m);
      join(id, m);
    }
    return true;
  };
  for (const e of loose) if (!atSwitch(e)) if (splice(V[vid(e)], e.run, tol, vid(e))) joined.add(e);
  // chấm tròn đậm tại chỗ hai dây cắt nhau: có nối
  for (const d of dots) {
    const hits = W.flatMap((w, k) => (dead.has(k) ? [] : w.slice(1).map((_, j) => ({k, j: j + 1, r: project(d, V[w[j]], V[w[j + 1]])})))).filter((h) => h.r.d < 0.5 * tol && h.r.t > 0.02 && h.r.t < 0.98);
    if (new Set(hits.map((h) => h.k)).size < 2) continue;
    const m = add(d);
    for (const k of new Set(hits.map((h) => h.k))) W[k].splice(hits.find((h) => h.k === k)!.j, 0, m);
  }
  // linh kiện vẽ sát nhau, hoặc sát thân dây, không có đoạn dây nối
  T.forEach((t, k) => t?.forEach((id, s) => {
    if (contact[k].some((e) => at.get(e)?.side === s)) return;
    let best = -1;
    T.forEach((u, m) => u?.forEach((j) => {
      if (m !== k && dist(V[j], V[id]) < tol && (best < 0 || dist(V[j], V[id]) < dist(V[best], V[id]))) best = j;
    }));
    if (best >= 0) join(id, best);
    else splice(V[id], null, 0.8 * tol, id);
  }));

  // ---------- 6. bỏ mẩu thừa: nét nhỏ một đầu không nối vào đâu là chữ / vệt bút
  const degree = () => {
    const m = new Map<number, number>();
    const inc = (i: number) => m.set(find(i), (m.get(find(i)) ?? 0) + 1);
    W.forEach((w, k) => {
      if (dead.has(k) || w.length < 2) return;
      w.forEach((i, j) => {
        inc(i);
        if (j && j < w.length - 1) inc(i);
      });
    });
    T.forEach((t) => t?.forEach(inc));
    sw.forEach((s) => {
      inc(s.a);
      inc(s.b);
    });
    return m;
  };
  // khe hở lớn hơn một chút giữa hai đầu còn hở và hướng thẳng vào nhau: vẽ hụt, không phải hở mạch
  {
    const deg = degree();
    const hang: {id: number; dir?: Pt}[] = [];
    W.forEach((w, k) => {
      if (dead.has(k) || w.length < 2) return;
      hang.push({id: w[0], dir: minus(V[w[0]], V[w[1]])}, {id: w[w.length - 1], dir: minus(V[w[w.length - 1]], V[w[w.length - 2]])});
    });
    T.forEach((t) => t?.forEach((id, s) => hang.push({id, dir: minus(V[id], V[t[1 - s]])})));
    const open = hang.filter((h) => deg.get(find(h.id)) === 1);
    const faces = (p: (typeof open)[number], q: (typeof open)[number]) => !p.dir || angle(p.dir, minus(V[q.id], V[p.id])) < 40;
    open
      .flatMap((p, i) => open.slice(i + 1).map((q) => ({p, q, d: dist(V[p.id], V[q.id])})))
      .filter(({p, q, d}) => d < 2 * tol && faces(p, q) && faces(q, p))
      .sort((a, b) => a.d - b.d)
      .forEach(({p, q}) => {
        if (degree().get(find(p.id)) === 1 && degree().get(find(q.id)) === 1) join(p.id, q.id);
      });
  }
  for (let again = true; again; ) {
    again = false;
    const deg = degree();
    W.forEach((w, k) => {
      if (dead.has(k)) return;
      const loose1 = [w[0], w[w.length - 1]].filter((i) => (deg.get(find(i)) ?? 0) < 2).length;
      const len = lenOf(w.map((i) => V[i]));
      if (w.length < 2 || loose1 === 2 || (loose1 === 1 && (runs[k].small || len < 1.2 * tol))) {
        dead.add(k);
        again = true;
      }
    });
  }

  // ---------- 7. nắn: cạnh gần ngang chung tung độ, gần dọc chung hoành độ
  const flat = (axis: 'x' | 'y', pairsOf: [number, number][]) => {
    const g = V.map((_, i) => i);
    const f = (i: number): number => (g[i] === i ? i : (g[i] = f(g[i])));
    V.forEach((_, i) => (g[f(i)] = f(find(i))));
    const o = axis === 'x' ? 'y' : 'x';
    for (const [i, j] of pairsOf) {
      const [da, db] = [Math.abs(V[i][axis] - V[j][axis]), Math.abs(V[i][o] - V[j][o])];
      if (da < Math.max(0.27 * db, db > 0.6 * tol ? 0.3 * tol : 0)) g[f(i)] = f(j);
    }
    const sum = new Map<number, [number, number]>();
    V.forEach((p, i) => {
      const [s, n] = sum.get(f(i)) ?? [0, 0];
      sum.set(f(i), [s + p[axis], n + 1]);
    });
    return V.map((_, i) => {
      const [s, n] = sum.get(f(i))!;
      return s / n;
    });
  };
  const segs: [number, number][] = [
    ...W.flatMap((w, k) => (dead.has(k) ? [] : w.slice(1).map((i, j): [number, number] => [w[j], i]))),
    ...T.filter((t): t is [number, number] => !!t),
    ...sw.map((s): [number, number] => [s.a, s.b]),
  ];
  const [X, Y] = [flat('x', segs), flat('y', segs)];
  const P = (i: number): Pt => ({x: Math.round(X[find(i)] * 10) / 10, y: Math.round(Y[find(i)] * 10) / 10});

  // ---------- 8. kết quả
  const deg = degree();
  const parts: Part[] = [];
  let strong = 0;
  const seen: Partial<Record<PartKind, number>> = {};
  const push = (kind: PartKind, a: number, b: number, extra: Partial<Part> = {}) => {
    if (find(a) === find(b)) return false;
    seen[kind] = (seen[kind] ?? 0) + 1;
    parts.push({id: `${kind}${seen[kind]}`, kind, name: '', a: P(a), b: P(b), ...extra});
    return true;
  };
  comps.forEach((q, k) => {
    const t = T[k];
    if (!t || !t.some((i) => (deg.get(find(i)) ?? 0) > 1)) return;
    if (push(q.kind, t[0], t[1], q.cells && q.cells > 1 ? {cells: q.cells} : {}) && q.strong) strong++;
  });
  for (const s of sw) if (push('switch', s.a, s.b)) strong++;
  const real = parts.length;
  if (!parts.some((q) => q.kind === 'battery')) {
    const hang = [...new Set([...W.flatMap((w, k) => (dead.has(k) ? [] : [w[0], w[w.length - 1]])), ...T.flatMap((t) => t ?? [])].map(find))].filter((i) => (deg.get(i) ?? 0) === 1);
    if (hang.length === 2) {
      const [a, b] = hang.sort((i, j) => (Math.abs(X[i] - X[j]) > Math.abs(Y[i] - Y[j]) ? X[i] - X[j] : Y[i] - Y[j]));
      push('terminals', a, b);
    }
  }
  const source = parts.some((q) => q.kind === 'battery');
  const closed = source || parts.length > real;
  // một linh kiện đơn độc, hay hộp / vòng tròn trơn không nguồn không kí hiệu điện: chưa đủ để nói là mạch
  if (real < 2 && !(real === 1 && strong && closed && !source)) return null;
  if (!strong && !closed) return null;

  // nét to mà cuối cùng không thành dây nào (thân chữ R, chữ E viết cạnh linh kiện): là chữ, phải giữ lại trên bảng
  const levers = new Set(switches.map((s) => s.lever.run));
  const stray = [...wires].filter((i) => runs.some((r) => r.ink === i) && runs.every((r, k) => r.ink !== i || (dead.has(k) && !levers.has(k))));
  const usedInk = new Set([...comps.flatMap((q, k) => (T[k] ? q.strokes : [])), ...wires]);
  stray.forEach((i) => usedInk.delete(i));
  const labels = D.map((_, i) => i).filter((i) => !usedInk.has(i));
  const circuit: Circuit = {parts, wires: W.flatMap((w, k) => (dead.has(k) ? [] : [w.map(P).filter((p, i, a) => !i || p.x !== a[i - 1].x || p.y !== a[i - 1].y)])).filter((w) => w.length > 1)};
  const groups = wordsOf(D, labels, span);
  const notes = groups.map((g) => boxOf(g.flatMap((k) => D[k])).c);
  const known = [...typed];
  groups.forEach((g, k) => {
    const hit = read && parseLabel(read(g));
    if (hit) known.push({...hit, c: notes[k]});
  });
  nameParts(circuit, known);
  return {circuit, sure: strong >= 1 && real >= 2 && closed, labels, notes, known};
}

// ================================================================== tên và giá trị
export interface Label {
  c: Pt;
  base: string;
  index?: string;
  value?: number;
}
const plain = (text: string) =>
  text
    .replace(/\\(?:Omega|ohm)/gi, 'Ω')
    .replace(/\\(?:xi|varepsilon|epsilon|mathcal\{E\})/g, 'E')
    .replace(/\\mu/g, 'µ')
    .replace(/\\(?:text|mathrm|mathbf|operatorname|q?quad)|\\[,;! \\]|[{}\s$_]/g, '')
    .replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
    .replace(/[đĐ]/g, 'D')
    .replace(/(\d),(\d)/g, '$1.$2');

/** từ trên xuống, trái sang phải (lệch ít theo chiều dọc coi như cùng hàng) */
function readingOrder<T>(xs: T[], at: (x: T) => Pt): T[] {
  const ys = xs.map((x) => at(x).y);
  const row = Math.max(24, (Math.max(...ys) - Math.min(...ys)) * 0.12);
  return [...xs].sort((p, q) => (Math.abs(at(p).y - at(q).y) > row ? at(p).y - at(q).y : at(p).x - at(q).x));
}

/**
 * Chữ AI đọc được cả vùng khoanh ("K, R₁ = 10 Ω, R₂ = 20 Ω") không kèm vị trí: ghép với các cụm chữ trên bảng theo loại linh kiện
 * nằm cạnh và thứ tự đọc. Số chữ và số cụm của một loại không khớp thì bỏ loại đó (thà để mặc định còn hơn gán nhầm linh kiện).
 * Trả mạch đặt lại tên, giá trị; null nếu không có gì đổi.
 */
export function relabel(sk: CircuitSketch, text: string): Circuit | null {
  const {circuit: c, notes, known} = sk;
  const words = [...plain(text).matchAll(/([REUrDKCAV])(\d)?(?:[=:](\d+(?:\.\d+)?))?(?:Ω|V|µF|uF|A|W)?|(\d+(?:\.\d+)?)(Ω|V|µF|uF)/g)].map((m) => (m[4] ? {base: UNIT_BASE[m[5]], value: Number(m[4])} : {base: m[1], index: m[2], value: m[3] ? Number(m[3]) : undefined}));
  const beside = (p: Pt) => FITS[c.parts.reduce((a, q) => (project(p, q.a, q.b).d < project(p, a.a, a.b).d ? q : a)).kind];
  const fresh: Label[] = [];
  for (const base of new Set(words.map((w) => w.base).filter((b) => b !== 'r'))) {
    const own = words.filter((w) => w.base === base);
    const spots = readingOrder(notes.filter((p) => beside(p) === base), (p) => p);
    if (spots.length === own.length) own.forEach((w, k) => fresh.push({...w, c: spots[k]}));
  }
  const cell = fresh.find((L) => L.base === 'E');
  const r = words.filter((w) => w.base === 'r' && w.value !== undefined);
  if (cell && r.length === 1) fresh.push({...r[0], c: cell.c});
  const next: Circuit = {...c, parts: c.parts.map(({value: _v, r: _r, ...q}) => q)};
  nameParts(next, [...known.filter((L) => !fresh.some((f) => dist(f.c, L.c) < 1 && f.base === L.base)), ...fresh]);
  return next.parts.some((q, k) => q.name !== c.parts[k].name || q.value !== c.parts[k].value || q.r !== c.parts[k].r) ? next : null;
}

/** "R_{1}=10\Omega" → {base R, index 1, value 10}; "12V" → {base E, value 12}; không hiểu → null */
export function parseLabel(text: string): Omit<Label, 'c'> | null {
  const s = plain(text);
  const named = /^([REUrDKCAVξ])(\d)?(?:[=:](\d+(?:\.\d+)?)(Ω|V|µF|uF|A|W)?)?$/.exec(s);
  if (named && !(named[1] === 'r' && !named[3])) return {base: named[1] === 'ξ' ? 'E' : named[1], index: named[2], value: named[3] ? Number(named[3]) : undefined};
  const bare = /^(\d+(?:\.\d+)?)(Ω|V|µF|uF)$/.exec(s);
  if (bare) return {base: UNIT_BASE[bare[2]], value: Number(bare[1])};
  return null;
}

const UNIT_BASE: Record<string, string> = {Ω: 'R', V: 'E', µF: 'C', uF: 'C'};

/** các nét chữ đứng gần nhau thành một cụm ("R₁ = 20 Ω") */
function wordsOf(D: Pt[][], labels: number[], span: number): number[][] {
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

const FITS: Record<PartKind, string> = {battery: 'E', terminals: 'U', resistor: 'R', rheostat: 'R', lamp: 'D', switch: 'K', ammeter: 'A', voltmeter: 'V', capacitor: 'C'};
const LETTER: Record<PartKind, string> = {battery: 'E', terminals: 'U', resistor: 'R', rheostat: 'R', lamp: 'Đ', switch: 'K', ammeter: 'A', voltmeter: 'V', capacitor: 'C'};

/** Đặt tên: chữ ghi cạnh linh kiện trước, phần còn lại đánh số theo thứ tự đọc (trên xuống, trái sang phải). */
export function nameParts(c: Circuit, labels: Label[]): void {
  const center = (q: Part) => mid(q.a, q.b);
  const index = new Map<Part, string>();
  for (const L of labels) {
    const fit = c.parts.filter((q) => FITS[q.kind] === (L.base === 'r' || (L.base === 'U' && !c.parts.some((p) => p.kind === 'terminals')) ? 'E' : L.base)).sort((p, q) => dist(center(p), L.c) - dist(center(q), L.c));
    const q = fit.find((p) => !L.index || !index.has(p));
    if (!q) continue;
    if (L.base === 'r') q.r = L.value;
    else {
      if (L.index && ![...index].some(([p, n]) => FITS[p.kind] === FITS[q.kind] && n === L.index)) index.set(q, L.index);
      if (L.value !== undefined) q.value = L.value;
    }
  }
  const order = readingOrder(c.parts, center);
  for (const letter of new Set(order.map((q) => LETTER[q.kind]))) {
    const group = order.filter((q) => LETTER[q.kind] === letter);
    const taken = new Set(group.map((q) => index.get(q)).filter(Boolean));
    let n = 1;
    for (const q of group) {
      let k = index.get(q);
      if (!k && group.length > 1) {
        while (taken.has(String(n))) n++;
        k = String(n);
        taken.add(k);
      }
      q.name = letter + (k ? subscript(k) : '');
    }
  }
}

// ================================================================== nét gọn thay nét tay
/** Kí hiệu chuẩn của cả mạch thành các nét thẳng (đỉnh nối đỉnh), đặt đúng chỗ đã vẽ; đọc lại được bằng `recognizeCircuit`. */
export function tidyStrokes(c: Circuit): Pt[][] {
  const out: Pt[][] = c.wires.map((w) => w.map((p) => ({...p})));
  for (const q of c.parts) {
    const L = dist(q.a, q.b) || 1;
    const [ux, uy] = [(q.b.x - q.a.x) / L, (q.b.y - q.a.y) / L];
    const at = (s: number, t: number): Pt => ({x: q.a.x + ux * s - uy * t, y: q.a.y + uy * s + ux * t});
    const line = (...v: [number, number][]) => out.push(v.map(([s, t]) => at(s, t)));
    const ring = () => {
      const m = mid(q.a, q.b);
      out.push(Array.from({length: 49}, (_, i) => ({x: m.x + (L / 2) * Math.cos((i * Math.PI) / 24), y: m.y + (L / 2) * Math.sin((i * Math.PI) / 24)})));
      return m;
    };
    const h = Math.max(8, Math.min(0.24 * L, 16));
    switch (q.kind) {
      case 'resistor':
      case 'rheostat':
        line([0, -h], [L, -h], [L, h], [0, h], [0, -h]);
        if (q.kind === 'rheostat') line([0.2 * L, 2.1 * h], [0.8 * L, -2.1 * h], [0.62 * L, -1.75 * h], [0.8 * L, -2.1 * h], [0.79 * L, -1.1 * h]);
        break;
      case 'battery': {
        const n = q.cells ?? 1;
        const w = Math.max(15, Math.min(1.5 * L, 26));
        for (let k = 0; k < 2 * n; k++) line([(L * k) / (2 * n - 1), k % 2 ? -w / 2 : -w], [(L * k) / (2 * n - 1), k % 2 ? w / 2 : w]);
        break;
      }
      case 'capacitor': {
        const w = Math.max(15, Math.min(1.5 * L, 26));
        line([0, -w], [0, w]);
        line([L, -w], [L, w]);
        break;
      }
      case 'lamp': {
        const k = (L / 2) * Math.SQRT1_2;
        ring();
        line([L / 2 - k, -k], [L / 2 + k, k]);
        line([L / 2 - k, k], [L / 2 + k, -k]);
        break;
      }
      case 'ammeter':
      case 'voltmeter': {
        const m = ring();
        const k = 0.24 * L;
        const s = q.kind === 'ammeter' ? 1 : -1;
        out.push([{x: m.x - k, y: m.y + s * k}, {x: m.x, y: m.y - s * k}, {x: m.x + k, y: m.y + s * k}]);
        if (s > 0) out.push([{x: m.x - 0.55 * k, y: m.y + 0.25 * k}, {x: m.x + 0.55 * k, y: m.y + 0.25 * k}]);
        break;
      }
      case 'switch': {
        // cần gạt luôn hếch lên phía trên (hoặc sang trái khi khóa nằm dọc)
        const up = ux >= Math.abs(uy) || uy > Math.abs(ux) ? -1 : 1;
        line([0, 0], [0.86 * L, up * 0.5 * L]);
        break;
      }
      case 'terminals':
        break;
    }
  }
  return out;
}
