/**
 * Cuộn dây vẽ tay → bài nam châm điện: lõi ở đâu so với ống trên bảng thì ở đó trong mô hình, chưa vẽ lõi thì lõi chờ ở ngoài.
 * Phân biệt với cuộn cảm bằng nét vẽ (người dùng chốt): VÒNG XOẮN là cuộn dây; các CUNG liền nhau là kí hiệu cuộn cảm, thuộc mạch điện (`utils/circuit`).
 * Cung quấn trên lõi vẫn là cuộn dây; vòng xoắn nằm trong mạch có đèn, điện trở, tụ… thì vẫn là mạch.
 */
import type {SceneData} from '../presets/types';
import {LY_SCENE2_PRESETS} from '../presets/lyScene2';
import {COIL_L} from '../presets/electromagnetField';
import {boxOf, dist, lenOf, orientedBox, type Pt} from './ink';
import {simplify} from '../sketchSolid';
import {P, type Fig, type Found} from './mech';
import {coilsIn, coilSpans, coreLines} from '../circuit/symbols';
import {recognizeCircuit, tidyStrokes, type CircuitSketch} from '../circuit/sketchCircuit';
import type {Part} from '../circuit/netlist';
import {clamp, coilOf, gapTo, leftover, round, toSeg, type Blob, type Look} from './shapes';

interface Coil {
  a: Pt;
  b: Pt;
  /** nửa bề cao của ống */
  r: number;
  turns: number;
  strokes: number[];
  /** nét cuộn thành vòng tự cắt (lò xo, dây điện trở, mạch carbon vẽ gấp khúc thì không) */
  looped: boolean;
  /** dây nối vẽ liền với ống, từ miệng ống trở ra: khi nắn phải giữ */
  leads?: Pt[][];
  /** các điểm của riêng phần cuộn */
  body: Pt[];
}

/** số lần nét tự cắt chính nó */
function selfCuts(ps: Pt[]): number {
  const step = Math.max(1, Math.floor(ps.length / 240));
  const q = ps.filter((_, i) => i % step === 0);
  const side = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  let n = 0;
  for (let i = 1; i < q.length; i++)
    for (let j = i + 2; j < q.length; j++) if (side(q[i - 1], q[i], q[j - 1]) * side(q[i - 1], q[i], q[j]) < 0 && side(q[j - 1], q[j], q[i - 1]) * side(q[j - 1], q[j], q[i]) < 0) n++;
  return n;
}

/** nét quay ngược một đoạn dài dọc trục: đồ đi đồ lại một đường thẳng, không phải cuộn dần sang một phía */
function goesBack(ps: Pt[], a: Pt, b: Pt): boolean {
  const L = dist(a, b);
  let top = -Infinity;
  return ps.some((p) => {
    const s = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L;
    top = Math.max(top, s);
    return top - s > 0.32 * L;
  });
}
/** ống dây vẽ một nét; hai đầu nét có thể kéo dài thành dây nối: cắt bỏ phần đó */
function oneStroke(ps: Pt[], i: number, span: number): Coil | null {
  const n = ps.length;
  const spans = coilSpans(ps, span);
  const tries: [number, number][] = [[0, n], ...spans.map((z): [number, number] => [z.from, z.to + 1])];
  for (let cut = 0; cut <= 12; cut++) for (let l = 0; l <= cut; l++) tries.push([Math.floor((l * n) / 25), n - Math.floor(((cut - l) * n) / 25)]);
  for (const [from, to] of tries) {
    const q = ps.slice(from, to);
    const c = q.length > 20 ? coilOf(q, 0.42) : null;
    // phần cuộn phải là phần chính của nét: một chỗ đồ đi đồ lại trên đường thẳng không phải ống dây
    if (!c || c.turns < 3 || lenOf(q) < 0.55 * lenOf(ps) || goesBack(q, c.a, c.b)) continue;
    const off = q.map((p) => {
      const L = dist(c.a, c.b);
      return ((p.x - c.a.x) * -(c.b.y - c.a.y) + (p.y - c.a.y) * (c.b.x - c.a.x)) / L;
    });
    const [lo, hi] = [Math.min(...off), Math.max(...off)];
    const L = dist(c.a, c.b);
    const m = (lo + hi) / 2;
    // nét còn kéo dài hẳn ra ngoài các vòng (dây nối, cả khung dây): chỉ phần vòng là ống
    const z = spans.length === 1 && Math.max(lenOf(ps.slice(0, spans[0].from + 1)), lenOf(ps.slice(spans[0].to))) > 0.35 * spans[0].h ? spans[0] : null;
    const [i0, i1] = z ? [z.from, z.to + 1] : [from, to];
    const o = {x: (-(c.b.y - c.a.y) / L) * m, y: ((c.b.x - c.a.x) / L) * m};
    return {a: P(c.a.x + o.x, c.a.y + o.y), b: P(c.b.x + o.x, c.b.y + o.y), r: (hi - lo) / 2, turns: c.turns, strokes: [i], looped: selfCuts(q) >= 3, body: ps.slice(i0, i1), leads: [ps.slice(0, i0 + 1).reverse(), ps.slice(i1 - 1)].filter((w) => lenOf(w) > 0.35 * (hi - lo))};
  }
  return null;
}

/** ống dây vẽ từng vòng: các nét (vạch chéo, cung, bầu dục) cao bằng nhau, xếp đều thành một hàng */
function byTurns(L: Look, flat: boolean): Coil | null {
  const at = (p: Pt) => (flat ? p : P(p.y, p.x));
  const all = L.D.map((ps, i) => ({i, b: boxOf(ps.map(at)), n: lenOf(ps)})).filter(({b, n}) => b.y1 - b.y0 > 0.08 * L.span && n < 4 * b.size && b.x1 - b.x0 < 0.75 * (b.y1 - b.y0));
  let best: typeof all = [];
  for (const s of all) {
    const h = s.b.y1 - s.b.y0;
    const row = all.filter(({b}) => Math.abs(b.y1 - b.y0 - h) < 0.25 * h && Math.abs(b.c.y - s.b.c.y) < 0.18 * h).sort((p, q) => p.b.c.x - q.b.c.x);
    const gaps = row.slice(1).map((q, k) => q.b.c.x - row[k].b.c.x);
    const g = gaps.reduce((x, y) => x + y, 0) / (gaps.length || 1);
    if (row.length > Math.max(3, best.length) && g < 0.8 * h && gaps.every((v) => v > 0.35 * g && v < 1.8 * g)) best = row;
  }
  if (!best.length) return null;
  const [x0, x1] = [Math.min(...best.map((q) => q.b.x0)), Math.max(...best.map((q) => q.b.x1))];
  const y = best.reduce((s, q) => s + q.b.c.y, 0) / best.length;
  return {a: at(P(x0, y)), b: at(P(x1, y)), r: (best[0].b.y1 - best[0].b.y0) / 2, turns: best.length, strokes: best.map((q) => q.i), looped: false, body: best.flatMap((q) => L.D[q.i])};
}

/** tâm vật cách trục ống, và vị trí dọc trục tính từ tâm ống */
const onAxis = (p: Pt, c: Pt, u: Pt) => ({s: (p.x - c.x) * u.x + (p.y - c.y) * u.y, d: Math.abs((p.x - c.x) * -u.y + (p.y - c.y) * u.x)});

/** ống vẽ gần ngang hay gần dọc thì coi là ngang, dọc hẳn; trục đi qua giữa các vòng chứ không qua hai đầu nét (đầu nét hay nằm ở mép vòng) */
function level(q: Coil): Coil {
  const [dx, dy] = [q.b.x - q.a.x, q.b.y - q.a.y];
  const flat = Math.abs(dy) < 0.4 * Math.abs(dx);
  if (!flat && Math.abs(dx) > 0.4 * Math.abs(dy)) return q;
  const {x0, x1, y0, y1} = boxOf(q.body);
  const c = P((x0 + x1) / 2, (y0 + y1) / 2);
  const s = Math.sign(flat ? dx : dy);
  return flat ? {...q, a: P(s > 0 ? x0 : x1, c.y), b: P(s > 0 ? x1 : x0, c.y), r: Math.min(q.r, (y1 - y0) / 2)} : {...q, a: P(c.x, s > 0 ? y0 : y1), b: P(c.x, s > 0 ? y1 : y0), r: Math.min(q.r, (x1 - x0) / 2)};
}
/** lõi vẽ bằng một hay hai vạch xuyên dọc trong lòng ống (vạch nằm ngoài vòng dây là kí hiệu cuộn cảm có lõi, không tính) */
function lineCore({segs}: Look, coil: Coil, mid: Pt, u: Pt): Pick<Blob, 'strokes' | 'ob' | 'pts'> | null {
  const len = dist(coil.a, coil.b);
  const lines = segs.filter((s) => s.whole && !coil.strokes.includes(s.i) && Math.abs((s.b.x - s.a.x) * u.x + (s.b.y - s.a.y) * u.y) > 0.96 * s.len).map((s) => {
    const [p, q] = [onAxis(s.a, mid, u).s, onAxis(s.b, mid, u).s];
    const c = P((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2);
    return {i: s.i, lo: Math.min(p, q), hi: Math.max(p, q), off: (c.x - mid.x) * -u.y + (c.y - mid.y) * u.x};
  }).filter((s) => Math.min(s.hi, len / 2) - Math.max(s.lo, -len / 2) > 0.6 * len && Math.abs(s.off) < 0.9 * coil.r);
  // ống vẽ bằng các vạch chéo thì phải đủ hai vạch lõi; một vạch dễ là nét gạch qua chữ
  if (!lines.length || lines.length > 2 || (!coil.looped && lines.length < 2)) return null;
  const [lo, hi] = [Math.min(...lines.map((s) => s.lo)), Math.max(...lines.map((s) => s.hi))];
  const [top, bot] = lines.length > 1 ? [Math.min(...lines.map((s) => s.off)), Math.max(...lines.map((s) => s.off))] : [lines[0].off - 0.18 * coil.r, lines[0].off + 0.18 * coil.r];
  const at = (s: number, d: number) => P(mid.x + u.x * s - u.y * d, mid.y + u.y * s + u.x * d);
  const pts = [at(lo, top), at(hi, top), at(hi, bot), at(lo, bot), at(lo, top)];
  return {strokes: lines.map((s) => s.i), pts, ob: orientedBox(pts)};
}
/** đoạn dây gần ngang hay gần dọc thì cho ngang, dọc hẳn */
function straighten(ps: Pt[]): Pt[] {
  const v = ps.map((p) => ({...p}));
  for (let i = 1; i < v.length; i++) {
    const [dx, dy] = [Math.abs(v[i].x - v[i - 1].x), Math.abs(v[i].y - v[i - 1].y)];
    if (dy < 0.2 * dx) v[i].y = v[i - 1].y;
    else if (dx < 0.2 * dy) v[i].x = v[i - 1].x;
  }
  return v;
}

/**
 * Dây của mạch nối lại vào ống đã nắn: từ miệng ống đi thẳng ra cạnh khung rồi theo khung tới nguồn, bỏ mọi bậc và đoạn đi lui quanh miệng ống.
 * null: khung không có dạng ấy (ống nằm chéo, có nhánh rẽ ngay miệng ống) → giữ dây như bộ đọc mạch đã nắn.
 */
function rewire({circuit, wide}: CircuitSketch, ind: Part, coil: Coil): Pt[][] | null {
  const [u, v]: ['x' | 'y', 'x' | 'y'] = Math.abs(coil.b.x - coil.a.x) > Math.abs(coil.b.y - coil.a.y) ? ['x', 'y'] : ['y', 'x'];
  const ends = wide.get(ind);
  if (!ends || Math.abs(coil.a[v] - coil.b[v]) > 0.5) return null;
  const same = (p: Pt, q: Pt) => dist(p, q) < 0.5;
  const pins = circuit.parts.filter((q) => q !== ind).flatMap((q) => [q.a, q.b, q.c, q.d]).filter((p): p is Pt => !!p);
  const inner = (w: Pt[]) => w.length === 2 && w.every((p) => ends.some((e) => same(e, p)) || same(ind.a, p) || same(ind.b, p));
  let left = circuit.wires.filter((w) => !inner(w));
  const len = Math.abs(coil.b[u] - coil.a[u]);
  const out: Pt[][] = [];
  for (const e of ends) {
    const mouth = Math.abs(e[u] - coil.a[u]) < Math.abs(e[u] - coil.b[u]) ? coil.a : coil.b;
    const w = [e];
    for (;;) {
      const tip = w[w.length - 1];
      const next = left.filter((q) => same(q[0], tip) || same(q[q.length - 1], tip));
      if (next.length !== 1 || (w.length > 1 && pins.some((p) => same(p, tip)))) break;
      left = left.filter((q) => q !== next[0]);
      w.push(...(same(next[0][0], tip) ? next[0] : [...next[0]].reverse()).slice(1));
    }
    if (w.length < 2) return null;
    let side = -1;
    for (let i = 1; i < w.length; i++) if (Math.abs(w[i][u] - w[i - 1][u]) < 0.1 * Math.abs(w[i][v] - w[i - 1][v]) && (side < 0 || Math.abs(w[i][v] - w[i - 1][v]) > Math.abs(w[side + 1][v] - w[side][v]))) side = i - 1;
    if (side < 0) return null;
    const down = {...w[side + 1]};
    // dây thả thẳng từ miệng ống: cạnh khung trùng luôn với miệng ống
    const below = Math.abs(w[side][u] - mouth[u]) < 0.12 * len && side + 2 < w.length;
    if (below) down[u] = mouth[u];
    out.push([{...mouth}, ...(below ? [] : [{...w[side], [v]: mouth[v]}]), down, ...w.slice(side + 2)]);
  }
  return [...out, ...left];
}

/** mạch còn linh kiện khác ngoài cuộn dây, nguồn và khóa: phải mở mạch điện, bài nam châm điện không có các linh kiện ấy */
export const hasOthers = (c: CircuitSketch) => c.circuit.parts.some((q) => !['inductor', 'battery', 'terminals', 'switch'].includes(q.kind));

export function solenoid(L: Look): Found | null {
  const {tol, loops, segs, D, span} = L;
  const singles = D.flatMap((ps, i) => (boxOf(ps).size > 0.15 * span ? oneStroke(ps, i, span) ?? [] : []));
  const coils = singles.length ? singles : [byTurns(L, true), byTurns(L, false)].filter((q): q is Coil => !!q);
  // vòng xoắn nhấc bút giữa chừng hay vẽ rất lệch: nhờ bộ tìm cuộn dây của mạch điện
  if (!coils.length) for (const q of coilsIn(D, span)) if (q.tips) coils.push({a: q.a, b: q.b, r: q.h / 2, turns: q.turns, strokes: q.cut.map((z) => z.i), looped: true, body: q.cut.flatMap((z) => D[z.i].slice(z.from, z.to + 1))});
  if (coils.length !== 1) return null;
  const coil = level(coils[0]);
  const len = dist(coil.a, coil.b);
  const mid = P((coil.a.x + coil.b.x) / 2, (coil.a.y + coil.b.y) / 2);
  // chiều dương: sang phải; ống đứng thì lên trên
  let u = {x: (coil.b.x - coil.a.x) / len, y: (coil.b.y - coil.a.y) / len};
  if (Math.abs(u.x) > 0.5 ? u.x < 0 : u.y > 0) u = {x: -u.x, y: -u.y};
  // lõi: thanh dài nằm dọc trục ống, không to hơn ống
  const rod = (b: Blob) => {
    const {s, d} = onAxis(b.ob.c, mid, u);
    // lõi xuyên ống mà cuộn chỉ vẽ các cung phía trước: cung thấp hơn lõi và lệch về một bên trục
    const wrap = Math.abs(s) < 0.3 * len && b.ob.w > 0.8 * len;
    return (b.kind === 'box' || b.kind === 'oval') && !b.strokes.some((i) => coil.strokes.includes(i)) && b.ob.w > 1.7 * b.ob.h && Math.abs(b.ob.u.x * u.x + b.ob.u.y * u.y) > 0.94 && d < (wrap ? 1.2 : 0.5) * coil.r + 0.5 * tol && b.ob.h < (wrap ? 4 : 2.3) * coil.r && b.ob.w > 0.3 * len && b.ob.w < 2.5 * len && Math.abs(s) < 2.2 * len;
  };
  const rods = loops.filter(rod);
  if (rods.length > 1) return null;
  const core = rods[0] ?? lineCore(L, coil, mid, u);
  if (!core && !coil.looped) return null;
  // lò xo mảnh, dây điện trở; trừ khi quấn trên một thanh dài hơn nó
  if (coil.r < 0.1 * len && !(core && rods[0] && core.ob.w > 1.1 * len && coil.r > 0.04 * len && Math.abs(onAxis(core.ob.c, mid, u).s) < 0.3 * len)) return null;
  const ends = [coil.a, coil.b];
  // tường, trần ở một đầu: con lắc lò xo; vật nối vào đầu bằng dây nằm trên trục: hai linh kiện nối tiếp trong mạch
  const at = (p: Pt) => ends.some((e) => dist(e, p) < 1.3 * tol);
  if (segs.some((s) => !coil.strokes.includes(s.i) && !core?.strokes.includes(s.i) && ends.some((e) => toSeg(e, s) < tol && Math.min(dist(e, s.a), dist(e, s.b)) > 0.25 * s.len) && Math.abs(((s.b.x - s.a.x) * u.x + (s.b.y - s.a.y) * u.y) / s.len) < 0.4)) return null;
  if (core && segs.some((s) => !core.strokes.includes(s.i) && ((at(s.a) && gapTo(s.b, core) < tol) || (at(s.b) && gapTo(s.a, core) < tol)))) return null;
  if (!core && loops.some((b) => !b.strokes.some((i) => coil.strokes.includes(i)) && b.size > 0.4 * coil.r && Math.min(...ends.map((e) => gapTo(e, b))) < 1.8 * tol)) return null;
  // dây nối, pin, khóa quanh cuộn: bộ đọc mạch điện đọc và nắn
  const rest = D.map((_, i) => i).filter((i) => !core?.strokes.includes(i));
  const net = recognizeCircuit(rest.map((i) => ({points: D[i]})));
  if (!core && net && hasOthers(net)) return null;
  const inds = net?.circuit.parts.filter((q) => q.kind === 'inductor') ?? [];
  const wired = net?.sure && inds.length === 1 && net.circuit.parts.length > 1 ? net : null;
  const used = new Set([...coil.strokes, ...(core?.strokes ?? [])]);
  const {big} = leftover(L, used);
  if (!wired && big.length > 8) return null;
  if (wired) rest.forEach((i, k) => !wired.labels.includes(k) && used.add(i));
  else big.forEach((i) => used.add(i));
  // vạch lõi vẽ phía trên cuộn: không có trong hình đã nắn nên giữ nét gốc trên bảng
  if (!core) coreLines(D, coilsIn(D, span), new Set(coil.strokes), span).forEach((k) => used.delete(k.i));
  const at0 = core ? onAxis(core.ob.c, mid, u).s : 0;
  const x = core ? clamp(round((at0 * COIL_L) / len, 0.5), -18, 18) : -18; // chưa vẽ lõi: thanh sắt ở ngoài khung nhìn, tay đưa tới đâu thì nó hiện ra ở đó
  // ống đã nắn nằm đúng giữa hai đầu dây
  const joined = wired && rewire(wired, inds[0], coil);
  const [A, B] = (!joined && wired?.wide.get(inds[0])) || ends;
  const long = dist(A, B);
  const mid1 = P((A.x + B.x) / 2, (A.y + B.y) / 2);
  const way = Math.sign((B.x - A.x) * u.x + (B.y - A.y) * u.y) || 1;
  const u1 = {x: (way * (B.x - A.x)) / long, y: (way * (B.y - A.y)) / long};
  const cm = long / COIL_L;
  const along = (p: Pt) => onAxis(p, mid1, u1).s;
  const spot = (s: number, d: number) => P(mid1.x + u1.x * s - u1.y * d, mid1.y + u1.y * s + u1.x * d);
  const n = clamp(coil.turns, 5, 12);
  const loop: Pt[] = Array.from({length: 24 * n + 1}, (_, i) => {
    const w = (2 * Math.PI * i) / 24;
    const lead = (long / n) * 0.45;
    return spot(-long / 2 + ((long - lead) * i) / (24 * n) + (lead / 2) * (1 - Math.cos(w)), coil.r * Math.sin(w));
  });
  loop.push(spot(long / 2, 0));
  // dây nối và vạch pin: nắn thẳng, đầu dây ở miệng ống thì nối đúng vào miệng ống đã nắn
  const mouths = [loop[0], loop[loop.length - 1]];
  const onCoil = (p: Pt) => Math.abs(along(p)) < long / 2 + 0.5 && onAxis(p, mid1, u1).d < 0.5;
  const wires = wired ? tidyStrokes({parts: wired.circuit.parts.filter((q) => q !== inds[0]), wires: joined ?? wired.circuit.wires.filter((w) => !w.every(onCoil))}) : [...(coil.leads ?? []), ...big.map((i) => D[i])].map((w) => {
    const v = simplify(w, 0.03 * span);
    const near = (p: Pt) => mouths.reduce((m, q) => (dist(q, p) < dist(m, p) ? q : m));
    const touch = (p: Pt) => v.length > 2 && dist(near(p), p) < Math.max(1.8 * tol, 0.6 * coil.r);
    if (!touch(v[0]) && touch(v[v.length - 1])) v.reverse();
    return straighten(touch(v[0]) ? [near(v[0]), ...v.slice(1)] : v);
  });
  const s1 = (at0 * long) / len;
  const bar = core && [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => spot(s1 + (i * core.ob.w) / 2, (j * core.ob.h) / 2));
  const reach = [spot(-1.9 * long, -coil.r), spot(1.9 * long, coil.r), spot(-1.9 * long, coil.r), spot(1.9 * long, -coil.r)];
  return {
    label: core ? 'Lõi sắt và ống dây' : 'Ống dây có dòng điện',
    sure: !!core || !!wired || big.length > 0 || !!coil.leads?.length, // cuộn trơ trọi có thể là lò xo
    used,
    fig: {kind: 'solenoid', num: {x, I: 2, N: 500}},
    slots: [{key: 'N', dim: 'none', sym: 'N', at: mid1}, {key: 'I', dim: 'none', sym: 'I', at: mid1}],
    tidy: [loop, ...(bar ? [bar] : []), ...wires],
    room: boxOf(reach),
    hold: (p) => along(p) / cm,
    half: core ? core.ob.w / 2 / cm : 0,
  };
}

/** bài nam châm điện sẵn có, bắt đầu từ vị trí lõi và số liệu trên hình vẽ */
export function solenoidScene(fig: Fig): SceneData {
  const d = LY_SCENE2_PRESETS.PHYS_ELECTROMAGNET.data as SceneData;
  return {...d, sliders: d.sliders?.map((q) => (Number.isFinite(fig.num[q.key]) ? {...q, value: fig.num[q.key], min: Math.min(q.min, fig.num[q.key]), max: Math.max(q.max, fig.num[q.key])} : q))};
}
