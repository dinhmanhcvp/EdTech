/** Nét vẽ tay → các hình cơ bản (vòng kín, đoạn thẳng, lò xo) và số liệu ghi cạnh hình; các bộ đọc hình dựa vào đây. */
import {simplify} from '../sketchSolid';
import {boxOf, densify, dist, findLoops, lenOf, minus, orientedBox, project, readingOrder, toPath, wordsOf, type Pt, type StrokeLike} from './ink';

export interface Blob {
  strokes: number[];
  pts: Pt[];
  c: Pt;
  size: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  kind: 'circle' | 'oval' | 'box' | 'triangle' | 'blob';
  corners: Pt[];
  /** hộp bao xoay: trục dài u, hai cạnh w ≥ h, độ lấp đầy */
  ob: ReturnType<typeof orientedBox>;
}
export interface Seg {
  /** nét chứa đoạn này */
  i: number;
  a: Pt;
  b: Pt;
  len: number;
  /** góc với phương ngang, 0–90° */
  tilt: number;
  /** cả nét chỉ là đoạn này */
  whole: boolean;
}
export interface Look {
  D: Pt[][];
  span: number;
  tol: number;
  loops: Blob[];
  segs: Seg[];
}

/** đường gấp khúc gọn: bỏ cả đỉnh thừa nằm giữa một cạnh thẳng mà phép rút gọn để sót */
export function bends(ps: Pt[], eps: number): Pt[] {
  const v = simplify(ps, eps);
  for (let i = 1; i < v.length - 1; ) {
    const q = project(v[i], v[i - 1], v[i + 1]);
    if (q.d < eps && q.t > 0 && q.t < 1) v.splice(i, 1);
    else i++;
  }
  return v;
}

/** các góc của một đường kín */
function cornersOf(pts: Pt[], size: number): Pt[] {
  const c = {x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length};
  let k = 0;
  pts.forEach((p, i) => {
    if (dist(p, c) > dist(pts[k], c)) k = i;
  });
  const v = bends([...pts.slice(k), ...pts.slice(0, k), pts[k]], 0.1 * size);
  v.pop();
  const out: Pt[] = [];
  for (const p of v) if (!out.some((q) => dist(p, q) < 0.18 * size)) out.push(p);
  return out;
}

/** tam giác lớn nhất nằm trong hình và phần diện tích nó chiếm: gần 1 với tam giác, khoảng 0,5 với hộp, 0,41 với hình tròn */
function widest(pts: Pt[], area: number): {v: Pt[]; share: number} {
  const step = Math.max(1, Math.floor(pts.length / 60));
  const q = pts.filter((_, i) => i % step === 0);
  const c = boxOf(pts).c;
  const far = (d: (p: Pt) => number) => q.reduce((m, p) => (d(p) > d(m) ? p : m));
  const turn = (a: Pt, b: Pt, p: Pt) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / 2;
  let [a, b] = [far((p) => dist(p, c)), q[0]];
  b = far((p) => dist(p, a));
  let r = far((p) => turn(a, b, p));
  a = far((p) => turn(b, r, p));
  b = far((p) => turn(a, r, p));
  r = far((p) => turn(a, b, p));
  return {v: [a, b, r], share: turn(a, b, r) / (area || 1)};
}

const blobOf = (strokes: number[], pts: Pt[]): Blob => {
  const {x0, y0, x1, y1, size, c} = boxOf(pts);
  const ob = orientedBox(pts);
  const tri = widest(pts, ob.fill * ob.w * ob.h);
  const three = ob.fill < 0.66 && tri.share > 0.78;
  const corners = three ? tri.v : cornersOf(pts, size);
  const r = pts.map((p) => dist(p, ob.c));
  const m = r.reduce((a, b) => a + b, 0) / r.length;
  const sd = Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / r.length) / m;
  const aspect = ob.w / (ob.h || 1);
  const kind = ob.fill > 0.86 ? 'box' : three ? 'triangle' : ob.fill > 0.68 && sd < 0.12 && aspect < 1.4 ? 'circle' : corners.length === 4 && ob.fill > 0.78 && sd >= 0.075 && aspect < 3 ? 'box' : ob.fill > 0.66 && aspect >= 1.4 ? 'oval' : 'blob';
  return {strokes, pts, c, size, x0, y0, x1, y1, kind, corners, ob};
};

export const tiltOf = (a: Pt, b: Pt) => (Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * 180) / Math.PI;

const cross = (s: Seg, t: Seg): Pt | null => {
  const [d, e] = [minus(s.b, s.a), minus(t.b, t.a)];
  const det = d.x * e.y - d.y * e.x;
  if (Math.abs(det) < 0.2 * s.len * t.len) return null;
  const k = ((t.a.x - s.a.x) * e.y - (t.a.y - s.a.y) * e.x) / det;
  return {x: s.a.x + d.x * k, y: s.a.y + d.y * k};
};
/** ba nét thẳng rời khép thành tam giác: đỉnh là giao điểm các cạnh nên nét hụt hay quá tay không làm méo hình */
function strokeTriangles(segs: Seg[], span: number): Blob[] {
  const S = segs.filter((s) => s.whole && s.len > 0.03 * span);
  const used = new Set<number>();
  const out: Blob[] = [];
  const meet = (s: Seg, t: Seg) => {
    const p = cross(s, t);
    const lim = Math.max(0.24 * Math.min(s.len, t.len, 0.4 * span), 0.032 * span);
    return p && Math.min(dist(p, s.a), dist(p, s.b)) < lim && Math.min(dist(p, t.a), dist(p, t.b)) < lim ? p : null;
  };
  for (let i = 0; i < S.length; i++)
    for (let j = i + 1; j < S.length; j++) {
      if (used.has(i) || used.has(j)) continue;
      const p = meet(S[i], S[j]);
      if (!p) continue;
      for (let k = j + 1; k < S.length; k++) {
        if (used.has(k)) continue;
        const [q, r] = [meet(S[j], S[k]), meet(S[i], S[k])];
        if (!q || !r || Math.min(dist(p, q), dist(q, r), dist(p, r)) < 0.5 * Math.min(S[i].len, S[j].len, S[k].len)) continue;
        out.push({...blobOf([S[i].i, S[j].i, S[k].i], densify([p, q, r, p], Math.max(2, span / 220))), kind: 'triangle', corners: [p, q, r]});
        [i, j, k].forEach((n) => used.add(n));
        break;
      }
    }
  return out;
}

export function look(strokes: StrokeLike[]): Look | null {
  if (!strokes.length || strokes.length > 120) return null;
  const raw = strokes.map((s) => s.points.filter((p, i, a) => !i || p.x !== a[i - 1].x || p.y !== a[i - 1].y));
  if (raw.some((ps) => !ps.length)) return null;
  const span = boxOf(raw.flat()).size;
  if (span < 90) return null;
  const D = raw.map((ps) => (ps.length > 1 ? densify(ps, Math.max(2, span / 220)) : ps));
  const segs = D.flatMap((ps, i): Seg[] => {
    if (ps.length < 2) return [];
    const v = bends(ps, Math.max(3, 0.055 * boxOf(ps).size));
    if (v.length > 9) return [];
    return v.slice(1).map((b, k) => ({i, a: v[k], b, len: dist(v[k], b), tilt: tiltOf(v[k], b), whole: v.length === 2}));
  });
  const tri = strokeTriangles(segs, span);
  const own = new Set(tri.flatMap((b) => b.strokes));
  const loops = [...tri, ...findLoops(D.map((ps, i) => (own.has(i) ? [] : ps)), span, 1.01, 0.34, 2.03).map((L) => blobOf(L.strokes, L.pts)).filter((b) => b.ob.fill > 0.34)];
  return {D, span, tol: Math.max(9, Math.min(34, 0.05 * span)), loops, segs};
}

/** khoảng cách từ p tới đoạn */
export const toSeg = (p: Pt, s: Seg) => project(p, s.a, s.b).d;
export const endsOf = (s: Seg): [Pt, Pt] => [s.a, s.b];
/** đầu trên (y nhỏ), đầu dưới */
export const topDown = (s: Seg): [Pt, Pt] => (s.a.y <= s.b.y ? [s.a, s.b] : [s.b, s.a]);
export const gapTo = (p: Pt, b: Blob) => toPath(p, b.pts);

/** các nét nhỏ bám vào một đoạn (gạch chéo của trần, tường, mặt đất) */
export const hatchOf = (L: Look, s: Seg, used: Set<number>) =>
  L.D.map((_, i) => i).filter((i) => {
    if (used.has(i) || i === s.i) return false;
    const ps = L.D[i];
    const b = boxOf(ps);
    return b.size < 0.14 * L.span && b.size > 0.012 * L.span && dist(ps[0], ps[ps.length - 1]) > 0.88 * lenOf(ps) && Math.min(toSeg(ps[0], s), toSeg(ps[ps.length - 1], s)) < 0.8 * L.tol && Math.abs(tiltOf(ps[0], ps[ps.length - 1]) - s.tilt) > 15;
  });

/** đầu mũi tên vẽ rời ở một đầu đoạn: các nét nhỏ chụm tại p; `out` = mũi chĩa ra ngoài đoạn (chụm tại p, xòe về phía trong) */
export function headsAt(L: Look, p: Pt, inner: Pt, used: Set<number>): {strokes: number[]; out: number} {
  const strokes: number[] = [];
  let sum = 0;
  const dir = minus(inner, p);
  const len = Math.hypot(dir.x, dir.y) || 1;
  L.D.forEach((ps, i) => {
    if (used.has(i)) return;
    const b = boxOf(ps);
    if (b.size > 0.13 * L.span || b.size < 0.012 * L.span || toPath(p, ps) > 0.9 * L.tol || lenOf(ps) > 3.2 * b.size) return;
    strokes.push(i);
    sum += ps.reduce((s, q) => s + ((q.x - p.x) * dir.x + (q.y - p.y) * dir.y) / len, 0) / ps.length;
  });
  return {strokes, out: sum};
}

/** lò xo: nét dài gấp nếp hay cuộn vòng dọc theo một trục; trả hai đầu */
export function coilOf(ps: Pt[]): {a: Pt; b: Pt; turns: number} | null {
  const [a, b] = [ps[0], ps[ps.length - 1]];
  const L = dist(a, b);
  if (L < 30 || lenOf(ps) < 1.35 * L) return null;
  const n = {x: -(b.y - a.y) / L, y: (b.x - a.x) / L};
  const d = ps.map((p) => (p.x - a.x) * n.x + (p.y - a.y) * n.y);
  const amp = (Math.max(...d) - Math.min(...d)) / 2;
  if (amp < 0.025 * L || amp > 0.32 * L) return null;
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

// ================================================================== số liệu ghi trên hình
export type Dim = 'mass' | 'length' | 'force' | 'angle' | 'stiff' | 'time' | 'speed' | 'density' | 'volume' | 'energy' | 'none';
export interface Quantity {
  /** kí hiệu viết trước dấu bằng, kèm chỉ số ("m1", "α") */
  sym?: string;
  value: number;
  dim: Dim;
}
const UNITS: [RegExp, Dim, number][] = [
  [/^kg\/m(?:3|³)/, 'density', 1], [/^g\/cm(?:3|³)/, 'density', 1000], [/^kg/i, 'mass', 1], [/^N\/m/i, 'stiff', 1], [/^N\/cm/i, 'stiff', 100], [/^(?:cm3|cm³|ml)/i, 'volume', 1], [/^(?:dm3|dm³|l(?![a-z]))/i, 'volume', 1000],
  [/^m\/s(?!2|²)/, 'speed', 1], [/^kJ(?:\/mol)?/i, 'energy', 1], [/^cm/, 'length', 0.01], [/^mm/, 'length', 0.001], [/^dm/, 'length', 0.1], [/^m(?![a-z])/, 'length', 1], [/^g(?![a-z])/, 'mass', 0.001], [/^N(?![a-z])/, 'force', 1],
  [/^(?:°|độ|do(?![a-z])|\^?o(?![a-z]))/, 'angle', 1], [/^s(?![a-z])/, 'time', 1],
];
const clean = (t: string) =>
  t
    .replace(/\\(?:alpha)/g, 'α').replace(/\\(?:mu)/g, 'μ').replace(/\\(?:rho)/g, 'ρ').replace(/\\theta/g, 'θ')
    .replace(/\^\{?\\circ\}?|\\degree|\\circ/g, '°')
    .replace(/\\(?:text|mathrm|mathbf|operatorname|q?quad)|\\[,;:! ]|[{}$_\\]/g, ' ')
    .replace(/\^\s*3/g, '3')
    .replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
    .replace(/µ/g, 'μ')
    .replace(/(\d)\s*,\s*(\d)/g, '$1.$2');

/** "m₁ = 2 kg, α = 30°, 40 cm" → các đại lượng (đổi về kg, m, N, độ, s, kg/m³, cm³, kJ) */
export function quantitiesIn(text: string): Quantity[] {
  const s = clean(text);
  const out: Quantity[] = [];
  const re = /(?:([A-Za-zαμρθΔ]\s?[A-Za-z]?\s?\d?)\s*[=:]\s*)?(?<![\d.A-Za-z])(\d+(?:\.\d+)?)\s*/g;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const rest = s.slice(re.lastIndex);
    const u = UNITS.find(([r]) => r.test(rest));
    const sym = m[1]?.replace(/\s/g, '');
    if (!u && !sym) out.push({value: Number(m[2]), dim: 'none'});
    else out.push({sym, value: Number((Number(m[2]) * (u?.[2] ?? 1)).toPrecision(12)), dim: u?.[1] ?? 'none'});
  }
  return out;
}

export interface Note {
  c: Pt;
  /** chữ đọc được (chữ gõ sẵn hoặc bộ đọc trên máy); rỗng khi chưa đọc ra */
  text: string;
}
/** ô số của hình: chữ ghi gần `at` (hoặc đúng kí hiệu `sym`) điền vào `num[key]` */
export interface Slot {
  key: string;
  dim: Dim;
  sym: string;
  at: Pt;
  /** giá trị trong `num` = giá trị SI × k (vd. cm: 100) */
  k?: number;
}

/** Ghép số liệu vào ô theo kí hiệu, rồi theo loại đơn vị và khoảng cách. Trả các ô đã điền. */
export function fillSlots(slots: Slot[], notes: Note[], reach: number): Record<string, number> {
  const got: Record<string, number> = {};
  const put = (s: Slot, q: Quantity) => (got[s.key] = Number((q.value * (s.k ?? 1)).toPrecision(9)));
  const loose: {q: Quantity; c: Pt}[] = [];
  for (const n of notes)
    for (const q of quantitiesIn(n.text)) {
      const named = q.sym && slots.filter((s) => s.sym.toLowerCase() === q.sym!.toLowerCase() && (q.dim === 'none' || q.dim === s.dim) && !(s.key in got));
      if (named && named.length === 1) put(named[0], q);
      else loose.push({q, c: n.c});
    }
  for (const {q, c} of loose) {
    const base = q.sym?.replace(/\d/g, '').toLowerCase();
    const fit = slots
      .filter((s) => !(s.key in got) && (q.dim === 'none' ? !!base && s.sym.replace(/\d/g, '').toLowerCase() === base : s.dim === q.dim))
      .sort((s, t) => dist(s.at, c) - dist(t.at, c))[0];
    if (fit && dist(fit.at, c) < reach) put(fit, q);
  }
  return got;
}

/** Chữ AI đọc cả vùng khoanh không kèm vị trí: chia cho các cụm chữ trên bảng theo thứ tự đọc khi số lượng khớp, không khớp thì ghép theo loại. */
export function notesFromText(text: string, spots: Pt[], slots: Slot[]): Note[] {
  const words = text.split(/\n|\\\\|;|(?<!\d),|,(?!\d)|\s{2,}|\\q?quad/).map((w) => w.trim()).filter((w) => quantitiesIn(w).length);
  const order = readingOrder(spots, (p) => p);
  if (words.length && words.length === order.length) return words.map((w, i) => ({c: order[i], text: w}));
  const qs = quantitiesIn(text);
  return [...new Set(qs.map((q) => q.dim))].flatMap((dim) => {
    const own = qs.filter((q) => q.dim === dim);
    const to = readingOrder(slots.filter((s) => s.dim === dim), (s) => s.at);
    const say = (q: Quantity) => `${q.sym ? `${q.sym} = ` : ''}${q.value} ${{mass: 'kg', length: 'm', force: 'N', angle: '°', stiff: 'N/m', time: 's', speed: 'm/s', density: 'kg/m3', volume: 'cm3', energy: 'kJ', none: ''}[q.dim]}`;
    return own.length === to.length || own.every((q) => q.sym) ? own.map((q, i) => ({c: to[i]?.at ?? spots[0] ?? {x: 0, y: 0}, text: say(q)})) : [];
  });
}

/** cụm chữ: tâm và chữ đọc được */
export function notesOf(L: Look, labels: number[], read?: (idx: number[]) => string): Note[] {
  return wordsOf(L.D, labels, L.span).map((g) => ({c: boxOf(g.flatMap((k) => L.D[k])).c, text: read ? read(g) : ''}));
}

/** nét chưa được giải thích: `big` là nét lớn (hình còn thứ khác), `labels` là chữ */
export function leftover(L: Look, used: Set<number>): {big: number[]; labels: number[]} {
  const rest = L.D.map((_, i) => i).filter((i) => !used.has(i));
  const big = rest.filter((i) => boxOf(L.D[i]).size >= 0.17 * L.span);
  return {big, labels: rest};
}
export const round = (v: number, step: number) => Number((Math.round(v / step) * step).toFixed(6));
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
