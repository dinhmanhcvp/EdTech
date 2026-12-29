/**
 * Sơ đồ mạch điện VẼ TAY → `Circuit` (linh kiện + dây), giữ bố cục đã vẽ. Chạy trong trình duyệt, không gọi AI.
 *  1. tìm linh kiện: hộp (điện trở và các biến thể), vòng tròn có ⊗ / A / V / G / M / ~, cặp vạch song song (nguồn, tụ), đoạn zigzag;
 *     cuộn cảm, máy biến áp, điốt, LED ở `symbols.ts`
 *  2. nét còn lại là dây: cắt chỗ dây chui vào linh kiện, nối đầu dây vào linh kiện, vào nhau, vào thân dây khác (chữ T)
 *  3. cần gạt nghiêng bên một đầu dây hở là khóa K; mạch không nguồn có đúng hai đầu hở là hai đầu đặt hiệu điện thế
 *  4. nắn thẳng dây gần ngang / gần dọc, đặt tên theo chữ ghi cạnh linh kiện hoặc theo thứ tự đọc
 * Linh kiện phải chạm dây mới tính: chữ số "0", dấu "=" trong đề bài không thành linh kiện.
 */
import {angle, boxOf, densify, dist, findLoops, insidePoly, lenOf, mid, minus, orientedBox, project, readingOrder, roundOf, toPath, wordsOf, zigzags, type Loop, type StrokeLike} from '../drawn/ink';
import {calm, mend, unhook} from '../drawn/mend';
import {hasSupport, look} from '../drawn/shapes';
import {detectPlaneShapeFromStrokes, frameStrokes, simplify} from '../sketchSolid';
import {keyOf, subscript, type Circuit, type Part, type PartKind, type Pt} from './netlist';
import {boxMark, coilsIn, coreLines, diodesIn, farthest, isTilde, raysBy, splitPlate, type Coil} from './symbols';

export interface CircuitSketch {
  circuit: Circuit;
  /** false: giống mạch điện nhưng cũng có thể là hình khác → hỏi người vẽ */
  sure: boolean;
  /** tâm từng cụm chữ ghi trên hình, và nhãn đã đọc được */
  notes: Pt[];
  known: Label[];
  /** chỉ số các nét là chữ ghi thêm (giữ nguyên trên bảng khi thay nét vẽ bằng kí hiệu gọn) */
  labels: number[];
  /** hai đầu cuộn dây đúng như đã vẽ, trước khi thu về cỡ kí hiệu chuẩn */
  wide: Map<Part, [Pt, Pt]>;
  /** số chỗ còn hở: đầu dây cụt, linh kiện chưa nối. Mạch vẽ đủ thì bằng 0; khác 0 thường là đọc sót một linh kiện ở đó */
  open: number;
}
/** linh kiện tìm được, trước khi biết hai đầu nối nằm ở đâu */
interface Comp {
  kind: PartKind;
  strokes: number[];
  c: Pt;
  inside: (p: Pt) => boolean;
  /** khoảng cách tới đường bao */
  gap: (p: Pt) => number;
  /** các đầu đã biết (nguồn, tụ, zigzag, cuộn dây; máy biến áp có bốn đầu) */
  ends?: Pt[];
  /** hộp / vòng tròn: hai trục và nửa kích thước, dùng để chọn đầu nối theo chỗ dây chạm vào */
  axes?: {u: Pt; hw: number; v: Pt; hh: number; round: boolean};
  cells?: number;
  /** máy biến áp: tỉ số vòng dây đếm trên hình */
  ratio?: number;
  /** kí hiệu chỉ có ở mạch điện (không phải một hộp hay vòng tròn trơn) */
  strong: boolean;
}

/** chữ M: hai chân đứng suốt chiều cao ở hai mép, dù chân dài chân ngắn; ⊗ chỉ có mực ở bốn góc, G hở bên phải */
function isM(pts: Pt[]): boolean {
  const b = boxOf(pts);
  const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
  const leg = (side: (x: number) => boolean) => [0.16, 0.3, 0.44, 0.58].every((y) => pts.some((p) => side((p.x - b.x0) / w) && Math.abs((p.y - b.y0) / h - y - 0.07) < 0.07));
  // V cũng có mực ở hai mép nhưng chụm xuống đáy; bụng chữ M không chạm đáy
  return h > 0.6 * w && leg((x) => x < 0.28) && leg((x) => x > 0.72) && !pts.some((p) => Math.abs((p.x - b.x0) / w - 0.5) < 0.2 && p.y > b.y0 + 0.85 * h);
}

const cross2 = (a: Pt, b: Pt, p: Pt) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
/** hai nét thẳng cắt nhau ngay giữa: dấu ⊗ của đèn */
const isX = (ps: Pt[][]): boolean => {
  if (ps.length !== 2 || ps.some((q) => q.length < 2 || dist(q[0], q[q.length - 1]) < 0.9 * lenOf(simplify(q, 2)))) return false;
  const [a, b, c, d] = ps.flatMap((q) => [q[0], q[q.length - 1]]);
  const [L, M] = [dist(a, b), dist(c, d)];
  const lean = angle(minus(b, a), minus(d, c));
  return Math.min(L, M) > 0.6 * Math.max(L, M) && Math.min(lean, 180 - lean) > 40 && dist(mid(a, b), mid(c, d)) < 0.2 * Math.max(L, M);
};

/** kí hiệu trong vòng tròn: ⊗ đèn, A, V, ~ nguồn xoay chiều, G điện kế, M động cơ */
function glyphKind(pts: Pt[], c: Pt, r: number): 'lamp' | 'ammeter' | 'voltmeter' | 'ac' | 'galvanometer' | 'motor' {
  const rel = pts.map((p) => ({x: (p.x - c.x) / r, y: (p.y - c.y) / r}));
  const spread = (ps: Pt[]) => (ps.length ? Math.max(...ps.map((p) => p.x)) - Math.min(...ps.map((p) => p.x)) : 0);
  const b = boxOf(rel);
  const [hi, lo] = [b.y0, b.y1];
  if (isM(rel)) return 'motor';
  if (hi > -0.35 && lo < 0.35 && lo - hi < 0.8 * (b.x1 - b.x0)) return 'ac'; // chữ V, A viết nhỏ thì cao gần bằng rộng
  const top = spread(rel.filter((p) => p.y < hi + 0.25 * (lo - hi)));
  const bot = spread(rel.filter((p) => p.y > lo - 0.25 * (lo - hi)));
  // ⊗ rộng cả trên lẫn dưới; V chụm ở dưới, A chụm ở trên
  if (Math.min(top, bot) > 0.55 * Math.max(top, bot)) {
    // ngang tâm: ⊗ chỉ có mực ở giữa; M có hai chân hai bên; G có lưng bên trái, hở bên phải
    const [cx, cy, w, h] = [(b.x0 + b.x1) / 2, (hi + lo) / 2, b.x1 - b.x0, lo - hi];
    const ink = (x0: number, x1: number, y0: number, y1: number) => rel.some((p) => p.x > cx + x0 * w && p.x < cx + x1 * w && p.y > cy + y0 * h && p.y < cy + y1 * h);
    const left = ink(-0.6, -0.3, -0.12, 0.12);
    if (left && ink(0.3, 0.6, -0.3, -0.1) && ink(0.3, 0.6, 0.02, 0.24)) return 'motor';
    if (left && !ink(0.3, 0.6, -0.22, -0.1)) return 'galvanometer';
    return 'lamp';
  }
  // xét chỗ cả hai chân còn đủ: chữ viết nhỏ hay có chân dài chân ngắn
  const [up, down] = [[0.1, 0.4], [0.6, 0.9]].map(([y0, y1]) => spread(rel.filter((p) => p.y > hi + y0 * (lo - hi) && p.y < hi + y1 * (lo - hi))));
  return up > down ? 'voltmeter' : 'ammeter';
}

function loopComps(D: Pt[][], loops: Loop[], span: number): Comp[] {
  const comps: (Comp & {pts: Pt[]; size: number})[] = [];
  for (const L of [...loops].sort((a, b) => a.size - b.size)) {
    if (L.size > 0.42 * span || L.size < 0.045 * span) continue;
    // hai nét thẳng song song đứng sát nhau là hai bản tụ, không phải hộp
    if (L.strokes.length === 2 && L.strokes.every((i) => dist(D[i][0], D[i][D[i].length - 1]) > 0.9 * lenOf(simplify(D[i], 2)))) continue;
    // khung dây của một nhánh con: có linh kiện khác nằm TRÊN đường bao của nó
    if (comps.some((q) => toPath(q.c, L.pts) < 0.45 * q.size)) continue;
    const b = orientedBox(L.pts);
    const aspect = b.w / (b.h || 1);
    // vòng méo: xét thêm độ lệch khỏi đường tròn (hình vuông lệch khoảng 0,1)
    const oval = (aspect < 1.5 && (b.fill < 0.84 || roundOf(L.pts).off < 0.075)) || (aspect < 1.75 && roundOf(L.pts.map((p) => ({x: ((p.x - b.c.x) * b.u.x + (p.y - b.c.y) * b.u.y) / b.w, y: ((p.x - b.c.x) * b.v.x + (p.y - b.c.y) * b.v.y) / b.h}))).off < 0.06);
    if (b.fill < 0.66 || (oval && b.fill < 0.7)) continue;
    const inner = D.map((ps, i) => ({ps, i})).filter(({ps, i}) => !L.strokes.includes(i) && boxOf(ps).size < 1.8 * L.size && dist(boxOf(ps).c, b.c) < 0.35 * L.size);
    // chữ trong vòng nhỏ chỉ có vài điểm chạm: làm dày rồi mới xét, không thì A thành V, M thành ⊗
    const fine = (ps: Pt[]) => (ps.length > 1 ? densify(ps, L.size / 40) : ps);
    // vòng bẹt có chữ bên trong vẫn là đồng hồ đo, động cơ
    const round = oval || (aspect < 1.9 && inner.some(({ps}) => b.fill < 0.86 && isM(fine(ps)) || b.fill < 0.8 && boxOf(ps).size > 0.3 * L.size)) || (aspect < 2.1 && isX(inner.map((q) => q.ps)));
    let kind: PartKind = 'resistor';
    let strong = false;
    const own = [...L.strokes];
    if (round) {
      const glyph = inner.filter(({ps}) => boxOf(ps).size < 1.35 * L.size);
      const g = glyph.length ? glyphKind(glyph.flatMap((q) => fine(q.ps)), b.c, L.size / 2) : 'lamp';
      kind = g;
      strong = glyph.length > 0;
      own.push(...glyph.map((q) => q.i));
    } else {
      // mũi tên chéo xuyên hộp: biến trở; vạch chéo có chân: nhiệt điện trở; vạch dọc trục: cầu chì; nét khác trong hộp là chữ ghi thêm
      // vạch chéo hay đứt khúc: hai mẩu nối đuôi nhau thì xét như một nét
      const tails = D.map((ps, i) => ({ps, i})).filter(({ps, i}) => !L.strokes.includes(i) && ps.length > 1 && boxOf(ps).size < 0.6 * L.size && dist(boxOf(ps).c, b.c) < 0.8 * L.size);
      const two = inner.flatMap((p) => tails.flatMap((q) => (p.i === q.i ? [] : [p.ps, [...p.ps].reverse()].flatMap((a) => [q.ps, [...q.ps].reverse()].flatMap((r) => (dist(a[a.length - 1], r[0]) < 0.3 * b.h && Math.min(lenOf(a), lenOf(r)) > 0.3 * b.h ? [{ps: [...a, ...r], i: p.i, j: q.i}] : []))))));
      const long = two.find((q) => boxMark(q.ps, L.pts));
      for (const {ps, i} of long ? [long, {ps: long.ps, i: long.j}] : inner) {
        const mark = boxMark(ps, L.pts);
        if (mark) {
          kind = mark;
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

const boxPts = ({c, axes}: Comp): Pt[] => {
  const {u, v, hw, hh} = axes!;
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => ({x: c.x + u.x * hw * i + v.x * hh * j, y: c.y + u.y * hw * i + v.y * hh * j}));
};

/** thân vạch sau khi bỏ móc nhỏ lúc đặt và nhấc bút: đoạn giữa hai điểm xa nhau nhất. Phần thừa dài thì không phải móc, giữ cả nét */
function shank(ps: Pt[]): {a: Pt; b: Pt; ps: Pt[]} {
  let [i, j] = [0, ps.length - 1];
  ps.forEach((p, m) => ps.forEach((q, n) => n > m && dist(p, q) > dist(ps[i], ps[j]) && ([i, j] = [m, n])));
  const body = ps.slice(i, j + 1);
  const whole = Math.max(lenOf(ps.slice(0, i + 1)), lenOf(ps.slice(j))) > 0.5 * lenOf(body);
  return whole ? {a: ps[0], b: ps[ps.length - 1], ps} : {a: ps[i], b: ps[j], ps: body};
}

/** cặp (hay dãy) vạch song song vuông góc với dây: nguồn (dài, ngắn) hoặc tụ (bằng nhau). `wired`: nét dây có cuộn hay zigzag liền trên nó, không phải vạch nhưng vẫn dẫn tới vạch */
function plateComps(D: Pt[][], taken: Set<number>, wired: Set<number>, span: number, tol: number): Comp[] {
  const bars = D.flatMap((ps, i) => (taken.has(i) || wired.has(i) || boxOf(ps).size > 0.28 * span ? [] : [{i, ...shank(ps)}]))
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
      .filter((q) => !used.has(q.i) && (q === first || (Math.min(angle(minus(q.b, q.a), along), 180 - angle(minus(q.b, q.a), along)) < 30 && Math.abs(side(q.c)) < 0.35 * first.len)))
      .sort((p, q) => at(p.c) - at(q.c));
    // dãy liền nhau quanh vạch đầu, khe không rộng hơn vạch dài
    const k0 = cand.indexOf(first);
    const lim = Math.min(0.95 * first.len, 0.12 * span);
    let [lo, hi] = [k0, k0];
    while (lo > 0 && at(cand[lo].c) - at(cand[lo - 1].c) < lim) lo--;
    while (hi < cand.length - 1 && at(cand[hi + 1].c) - at(cand[hi].c) < lim) hi++;
    // vẽ tay hay để khe rộng: một cặp vạch đứng riêng, giữa hai vạch hoàn toàn trống thì vẫn là một nguồn hay một tụ
    if (lo === hi) {
      const wide = Math.min(0.95 * first.len, 0.2 * span);
      const empty = (p: (typeof bars)[number], q: (typeof bars)[number]) => {
        const [z0, z1] = [at(p.c), at(q.c)];
        const m = 0.25 * (z1 - z0);
        return z1 - z0 < wide && !D.some((ps, i) => i !== p.i && i !== q.i && ps.some((w) => at(w) > z0 + m && at(w) < z1 - m && Math.abs(side(w)) < 0.6 * first.len));
      };
      if (k0 > 0 && empty(cand[k0 - 1], first)) lo--;
      else if (k0 < cand.length - 1 && empty(first, cand[k0 + 1])) hi++;
    }
    const row = cand.slice(lo, hi + 1);
    if (row.length < 2 || row.length % 2) continue;
    const [p, q] = [row[0], row[row.length - 1]];
    if (at(q.c) - at(p.c) < 2) continue;
    const ids = new Set(row.map((r) => r.i));
    // phải có dây tới từ PHÍA NGOÀI của cả hai vạch ngoài cùng, đủ dài để là dây (dấu "=", thân chữ R và số 1 trong chữ không có)
    const fed = (bar: (typeof bars)[number], dir: 1 | -1) =>
      // dây phải đi thẳng ra khỏi vạch: cần gạt khóa đứng cạnh chân chữ K thì dây tới chạy chéo so với vạch
      D.some((ps, i) => !ids.has(i) && !taken.has(i) && ps.some((w) => (at(w) - at(bar.c)) * dir > Math.max(0.6 * first.len, Math.abs(side(w) - side(bar.c)))) && ps.some((w) => {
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

interface End {
  run: number;
  tail: boolean;
}

/** `read`: đọc chữ của một cụm nét (bộ đọc chữ trên máy); không có thì tên và giá trị lấy mặc định. `typed`: nhãn gõ sẵn trên bảng */
export function recognizeCircuit(strokes: StrokeLike[], read?: (idx: number[]) => string, typed: Label[] = []): CircuitSketch | null {
  // nét thật trên khung có vạch pin dính liền dây, móc ở đầu nét và rung li ti: nét gốc đọc chưa chắc thì tách vạch, cắt móc, rồi làm mượt
  const size = partScale(strokes);
  let c = readBoth(strokes, size, read, typed);
  if (!c?.sure || !hasSource(c)) c = readSplit(strokes, size, read, typed) ?? c;
  // còn chỗ hở: đọc lại với khe rộng hơn, rồi bản cắt móc, làm mượt; lấy bản ít chỗ hở nhất
  const whole = () => !!c?.sure && !c.open;
  for (const [fix, slack] of [[null, true], [(q: StrokeLike[]) => unhook(q, true), false], [calm, false], [(q: StrokeLike[]) => unhook(calm(q), true), false]] as const) {
    if (whole()) break;
    const ink = fix ? fix(strokes) : strokes;
    if (fix && ink.every((s, i) => s === strokes[i])) continue;
    const got = readBoth(ink, size, read, typed, slack);
    if (got && (!c || (got.sure && (!c.sure || (got.open < c.open && covers(got, c)))))) c = got;
  }
  // có nguồn và từ bốn linh kiện trở lên thì chắc chắn là mạch: chữ, cần gạt nằm sát dây không phải vạch giá đỡ
  // khung kín không đứt chỗ nào mà chỉ "thấy" điện trở bên cạnh: hình học ghi số đo ("cm" viết tay gấp khúc như điện trở)
  if (c?.circuit.parts.every((p) => p.kind === 'resistor' || p.kind === 'terminals') && detectPlaneShapeFromStrokes(frameStrokes(strokes))) return null;
  if (c?.open) c = {...c, sure: false}; // còn chỗ hở, còn nét chưa hiểu: để người dạy xem lại, không tự mở mô hình
  const L = c?.sure && !(hasSource(c) && c.circuit.parts.length > 3) && look(strokes);
  return c && L && hasSupport(L) ? {...c, sure: false} : c;
}
/** cuộn xoắn liền nét với dây: dây vào ở mép vòng, trục cuộn lại ở giữa vòng nên dây bị gãy bậc. Đưa cuộn về ngang dây, bỏ bậc */
function levelCoils(c: Circuit) {
  const same = (p: Pt, q: Pt) => dist(p, q) < 0.5;
  for (const q of c.parts) {
    if (q.kind !== 'inductor') continue;
    const L = dist(q.a, q.b);
    const [u, v]: ['x' | 'y', 'x' | 'y'] = Math.abs(q.b.x - q.a.x) > Math.abs(q.b.y - q.a.y) ? ['x', 'y'] : ['y', 'x'];
    if (Math.abs(q.a[v] - q.b[v]) > 0.05 * L) continue;
    // `out`: chiều đi ra khỏi cuộn; đoạn quay vào phía trong là dây dưới của khung, không phải bậc
    const along = (a: Pt, b: Pt, min: number, out: number) => out * (b[u] - a[u]) > min && Math.abs(b[v] - a[v]) < 0.1 * Math.abs(b[u] - a[u]);
    // mỗi đầu cuộn: dây đi ra từ đầu ấy, và đoạn đầu tiên chạy dọc trục cuộn
    const sides = [q.a, q.b].map((e, side) => {
      const out = Math.sign(side ? q.b[u] - q.a[u] : q.a[u] - q.b[u]);
      const i = c.wires.findIndex((w) => same(w[0], e) || same(w[w.length - 1], e));
      if (i < 0 || c.wires.filter((w) => same(w[0], e) || same(w[w.length - 1], e)).length > 1) return null;
      const w = same(c.wires[i][0], e) ? c.wires[i] : [...c.wires[i]].reverse();
      const k = w.findIndex((p, j) => j < w.length - 1 && along(p, w[j + 1], j ? 0.04 * L : 1, out));
      if (k >= 0 && dist(w[k], e) < 0.4 * L) return {i, w, k};
      return Math.abs(w[1][u] - w[0][u]) < 0.1 * Math.abs(w[1][v] - w[0][v]) ? {i, w, k: -1} : null; // dây thả thẳng xuống từ đầu cuộn
    });
    const steps = sides.filter((s) => s && s.k > 0);
    if (!sides[0] || !sides[1] || sides[0].i === sides[1].i || !steps.length) continue;
    // đầu dây ở xa là chỗ nối với linh kiện khác hay chỗ rẽ nhánh thì không được dời: lấy theo chính chỗ đó
    const held = sides.filter((s) => s!.k >= 0 && (s!.k + 2 >= s!.w.length || c.wires.some((o, i) => i !== s!.i && o.some((p) => same(p, s!.w[s!.k + 1]))))).map((s) => s!.w[s!.k + 1][v]);
    const level = held[0] ?? steps.reduce((sum, s) => sum + s!.w[s!.k][v], 0) / steps.length;
    if (Math.abs(level - q.a[v]) > 0.3 * L || held.some((h) => Math.abs(h - level) > 0.5)) continue;
    [q.a, q.b] = [{...q.a, [v]: level}, {...q.b, [v]: level}];
    sides.forEach((s, j) => (c.wires[s!.i] = [{...(j ? q.b : q.a)}, {...s!.w[s!.k + 1], ...(s!.k < 0 ? {} : {[v]: level})}, ...s!.w.slice(s!.k + 2)]));
  }
}
/** cuộn vẽ rộng gần bằng cả khung dây: kí hiệu chuẩn chỉ dài chừng này, đặt giữa, hai bên là dây */
const COIL_MAX = 150;
function trimCoils(c: Circuit): Map<Part, [Pt, Pt]> {
  const wide = new Map<Part, [Pt, Pt]>();
  for (const q of c.parts) {
    const L = dist(q.a, q.b);
    if (q.kind !== 'inductor') continue;
    wide.set(q, [q.a, q.b]);
    if (L < COIL_MAX + 12) continue;
    const at = (s: number): Pt => ({x: Math.round((q.a.x + ((q.b.x - q.a.x) * s) / L) * 10) / 10, y: Math.round((q.a.y + ((q.b.y - q.a.y) * s) / L) * 10) / 10});
    const [a, b] = [at((L - COIL_MAX) / 2), at((L + COIL_MAX) / 2)];
    c.wires.push([q.a, a], [b, q.b]);
    [q.a, q.b] = [a, b];
  }
  return wide;
}
/** bản đọc p có đủ mọi linh kiện của bản q */
const covers = (p: CircuitSketch, q: CircuitSketch) => q.circuit.parts.every(({kind}) => [p, q].map((c) => c.circuit.parts.filter((k) => k.kind === kind).length).reduce((m, n) => m - n) >= 0);
const hasSource = (c: CircuitSketch) => c.circuit.parts.some((p) => p.kind === 'battery' || p.kind === 'ac');
/** mạch chưa thấy nguồn: vạch pin có thể đang liền một nét với dây, tách ra rồi đọc lại; chỉ nhận khi ra mạch chắc và có nguồn hay tụ */
function readSplit(strokes: StrokeLike[], span: number, read?: (idx: number[]) => string, typed: Label[] = []): CircuitSketch | null {
  const from: number[] = [];
  const ink = strokes.flatMap((s, i) => {
    let ps: Pt[] = densify(s.points, Math.max(2, span / 220));
    const plates: Pt[][] = [];
    for (let end = 0; end < 2; end++) {
      const cut = splitPlate(ps, span);
      if (cut) plates.push(cut[1]);
      ps = [...(cut ? cut[0] : ps)].reverse();
    }
    const out = plates.length ? [{points: ps}, ...plates.map((points) => ({points}))] : [s];
    from.push(...out.map(() => i));
    return out;
  });
  if (ink.length === strokes.length) return null;
  const back = read && ((idx: number[]) => read([...new Set(idx.map((i) => from[i]))]));
  for (const q of [ink, unhook(ink, true), calm(ink)]) {
    const c = readBoth(q, span, back, typed);
    if (!c?.sure || !(hasSource(c) || c.circuit.parts.some((p) => p.kind === 'capacitor'))) continue;
    const used = new Set(from.filter((_, i) => !c.labels.includes(i)));
    return {...c, labels: [...new Set(c.labels.map((i) => from[i]))].filter((i) => !used.has(i))};
  }
  return null;
}
function readBoth(strokes: StrokeLike[], size: number, read?: (idx: number[]) => string, typed: Label[] = [], slack = false): CircuitSketch | null {
  const {ink, from} = mend(strokes, false, size);
  if (ink.some((q, k) => q !== strokes[from[k][0]])) {
    const c = readCircuit(ink, size, read && ((idx) => read(idx.flatMap((i) => from[i]))), typed, strokes, slack);
    if (c?.sure) {
      // nối nhầm hai nét của hai kí hiệu đứng sát nhau thì mất một linh kiện: bản nét gốc đọc được nhiều hơn mà không hở thêm chỗ nào thì lấy bản gốc
      const count = (q: CircuitSketch) => q.circuit.parts.reduce((n, p) => n + (p.kind === 'switch' || p.kind === 'spdt' || p.kind === 'terminals' ? 0 : p.kind === 'transformer' ? 2 : 1), 0);
      const loose = (q: CircuitSketch) => q.circuit.parts.filter((p) => p.kind === 'switch' || p.kind === 'spdt' || p.kind === 'terminals').length;
      const plain0 = readCircuit(strokes, size, read, typed, strokes, slack);
      // cần gạt khóa hai vị trí chạm chốt thì hay bị nối liền vào dây của chốt đó
      const kinds = (q: CircuitSketch, k: PartKind) => q.circuit.parts.filter((p) => p.kind === k).length;
      if (plain0?.sure && count(plain0) === count(c) && kinds(plain0, 'spdt') > kinds(c, 'spdt') && !kinds(plain0, 'switch') && !kinds(c, 'switch')) return plain0;
      if (plain0?.sure && count(plain0) > count(c) && loose(plain0) <= loose(c)) return plain0;
      return {...c, labels: [...new Set(c.labels.flatMap((i) => from[i]))]};
    }
  }
  return readCircuit(strokes, size, read, typed, strokes, slack);
}
/**
 * Cỡ dùng cho mọi ngưỡng: mạch ít linh kiện thì theo cả hình; mạch nhiều linh kiện thì hình to ra mà linh kiện vẫn cỡ cũ,
 * nên lấy theo linh kiện (không thì dung sai rộng hơn cả khe khóa, còn khóa, cuộn dây, vạch pin bị coi là quá nhỏ)
 */
function partScale(strokes: StrokeLike[]): number {
  const all = strokes.flatMap((s) => s.points);
  const full = all.length ? boxOf(all).size : 0;
  if (full < 160) return full; // từng là 400: mạch 8 linh kiện vẽ rộng 340 px mất cả khóa mà vẫn báo chắc
  const D = strokes.map((s) => (s.points.length > 1 ? densify(s.points, Math.max(2, Math.min(4, full / 220))) : s.points));
  // linh kiện nhỏ so với cả hình thì lần tìm theo cả hình không thấy: tìm lại ở cỡ nhỏ hơn, lấy lần thấy nhiều nhất
  let sizes: number[] = [];
  for (const s of [full, 0.6 * full, 0.36 * full]) {
    const got = loopComps(D, findLoops(D, s), s).map((q) => (q.axes!.round ? 1.6 : 1) * q.axes!.hw * 2);
    if (got.length > sizes.length) sizes = got;
  }
  sizes.sort((a, b) => a - b);
  return sizes.length < 2 ? full : Math.min(full, sizes.length < 3 ? 8 * sizes[1] : 6.5 * sizes[sizes.length >> 1]);
}
/** `first`: các nét trước khi nối đuôi (vạch trong cầu chì hay bị nối liền với dây hai bên). `slack`: hộp, vòng tròn đứt nét khép kín với khe rộng hơn */
function readCircuit(strokes: StrokeLike[], size: number, read: ((idx: number[]) => string) | undefined, typed: Label[], first: StrokeLike[], slack: boolean): CircuitSketch | null {
  if (strokes.length < 2 || strokes.length > 160) return null;
  const raw = strokes.map((s) => s.points.filter((p, i, a) => !i || p.x !== a[i - 1].x || p.y !== a[i - 1].y));
  const all = raw.flat();
  if (!all.length) return null;
  const full = boxOf(all).size;
  if (full < 90) return null;
  const D = raw.map((ps) => (ps.length > 1 ? densify(ps, Math.max(2, Math.min(4, full / 220))) : ps));
  const span = Math.min(full, size);
  const tol = Math.max(9, Math.min(36, 0.05 * span));

  // ---------- 1. linh kiện
  const coils = coilsIn(D, span);
  const coiled = new Set(coils.flatMap((q) => q.cut.map((z) => z.i)));
  const comps: Comp[] = [];
  const taken = new Set<number>();
  /** phần của một nét dây đã thành linh kiện (zigzag, cuộn dây): không còn là dây */
  const cuts = new Map<number, [number, number][]>();
  const cores = coreLines(D, coils, coiled, span);
  // máy biến áp: hai cuộn nằm song song, vạch lõi ở giữa
  const spare = new Set(coils);
  const byEnds = (ends: Pt[]) => (p: Pt) => Math.min(...ends.map((e) => dist(p, e)));
  for (const p of coils)
    for (const q of coils) {
      if (p === q || !spare.has(p) || !spare.has(q)) continue;
      const [mp, mq] = [mid(p.a, p.b), mid(q.a, q.b)];
      const u = minus(p.b, p.a);
      const gap = dist(mp, mq);
      const lean = angle(u, minus(q.b, q.a));
      const core = cores.filter((k) => coils[k.coil] === p || coils[k.coil] === q).filter((k) => {
        const m = mid(D[k.i][0], D[k.i][D[k.i].length - 1]);
        return dist(m, mp) < gap && dist(m, mq) < gap;
      });
      if (!core.length || Math.min(lean, 180 - lean) > 22 || Math.abs(90 - angle(u, minus(mq, mp))) > 28 || gap > 1.6 * Math.max(dist(p.a, p.b), dist(q.a, q.b))) continue;
      const flip = lean > 90;
      const ends = [p.a, p.b, flip ? q.b : q.a, flip ? q.a : q.b];
      spare.delete(p);
      spare.delete(q);
      core.forEach((k) => taken.add(k.i));
      comps.push({kind: 'transformer', strokes: core.map((k) => k.i), c: mid(mp, mq), ends, ratio: q.turns / p.turns, inside: () => false, gap: byEnds(ends), strong: true});
    }
  for (const q of spare) {
    const core = cores.filter((k) => coils[k.coil] === q && !taken.has(k.i)).map((k) => k.i);
    core.forEach((i) => taken.add(i));
    comps.push({kind: 'inductor', strokes: core, c: mid(q.a, q.b), ends: [q.a, q.b], inside: () => false, gap: (p) => Math.min(byEnds([q.a, q.b])(p), ...(q.tips ?? []).map((t) => toPath(p, t))), strong: true});
  }
  for (const q of coils)
    for (const z of q.cut) {
      // cuộn vẽ rời không kèm dây: cả nét là linh kiện
      if (z.from < 3 && z.to > D[z.i].length - 4) taken.add(z.i);
      else cuts.set(z.i, [...(cuts.get(z.i) ?? []), [z.from, z.to]]);
      comps.find((k) => k.ends?.includes(q.a))!.strokes.push(z.i);
    }
  const busy = new Set([...taken, ...cuts.keys()]);
  for (const t of diodesIn(D, span, busy)) {
    t.strokes.forEach((i) => (taken.add(i), busy.add(i)));
    comps.push({kind: t.led ? 'led' : 'diode', strokes: t.strokes, c: mid(t.a, t.b), ends: [t.a, t.b], inside: (p) => insidePoly(p, t.pts), gap: (p) => Math.min(dist(p, t.a), dist(p, t.b), toPath(p, t.pts)), strong: true});
  }
  const loops = findLoops(D.map((ps, i) => (busy.has(i) ? [] : ps)), span, undefined, undefined, undefined, slack, 5);
  const lc = loopComps(D.map((ps, i) => (taken.has(i) || coiled.has(i) ? [] : ps)), loops, span);
  lc.forEach((q) => q.strokes.forEach((i) => taken.add(i)));
  // hai tia sáng chiếu vào hộp: quang điện trở
  for (const q of lc) {
    if (q.axes!.round || q.kind !== 'resistor') continue;
    const {u, hw, hh} = q.axes!;
    const rays = raysBy(D, taken, boxPts(q), u, Math.max(2.2 * hh, 0.9 * hw), new Set(q.strokes));
    if (!rays) continue;
    rays.forEach((i) => taken.add(i));
    q.strokes.push(...rays);
    [q.kind, q.strong] = ['ldr', true];
  }
  for (const q of lc) {
    if (q.axes!.round || q.kind !== 'resistor') continue;
    if (first.some((s) => s.points.length > 1 && dist(boxOf(s.points).c, q.c) < 0.3 * q.axes!.hw && boxMark(s.points, boxPts(q)) === 'fuse')) [q.kind, q.strong] = ['fuse', true];
  }
  comps.push(...lc);
  const before = comps.length;
  comps.push(...plateComps(D, taken, new Set(cuts.keys()), span, tol));
  comps.slice(before).forEach((q) => q.strokes.forEach((i) => taken.add(i)));
  D.forEach((ps, i) => {
    if (taken.has(i) || ps.length < 6) return;
    const own = cuts.get(i) ?? [];
    const z = zigzags(ps, span).filter(([a, b]) => dist(ps[a], ps[b]) > 0.05 * span && own.every(([c, d]) => b <= c || a >= d));
    if (!z.length) return;
    cuts.set(i, [...own, ...z]);
    for (const [a, b] of z) comps.push({kind: 'resistor', strokes: [], c: mid(ps[a], ps[b]), ends: [ps[a], ps[b]], inside: () => false, gap: (p) => Math.min(dist(p, ps[a]), dist(p, ps[b])), strong: true});
  });
  if (!comps.length) return null;

  // ---------- 2. dây: nét lớn, và nét nhỏ thẳng có đầu chạm mạch; còn lại là chữ
  const big = (i: number) => boxOf(D[i]).size >= 0.16 * span || cuts.has(i);
  const rest = D.map((_, i) => i).filter((i) => !taken.has(i));
  const wires = new Set(rest.filter(big));
  const dots = rest.filter((i) => boxOf(D[i]).size < 0.04 * span).map((i) => boxOf(D[i]).c);
  loops.filter((L) => L.size <= 0.06 * span && L.strokes.every((i) => !taken.has(i))).forEach((L) => dots.push(boxOf(L.pts).c));
  // nhánh ngắn: nét thẳng dọc hoặc ngang, dài hơn chữ viết và có đầu nằm ngay trên mạch là dây, xét trước để chữ ghi bên cạnh không kéo nó theo
  for (let grew = true; grew; ) {
    grew = false;
    for (const i of rest) {
      const [p, q] = [D[i][0], D[i][D[i].length - 1]];
      if (wires.has(i) || dist(p, q) < 0.085 * span || dist(p, q) < 0.93 * lenOf(simplify(D[i], Math.max(1.5, 0.006 * span)))) continue;
      if (Math.min(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) > 0.4 * Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y))) continue;
      const reach = (dist(p, q) < 0.1 * span ? 0.5 : dist(p, q) < 0.14 * span ? 0.7 : 0.9) * tol;
      if (![p, q].some((e) => comps.some((k) => k.gap(e) < reach) || [...wires].some((k) => toPath(e, D[k]) < reach))) continue;
      wires.add(i);
      grew = true;
    }
  }
  // chữ ghi sát linh kiện (R₁ = 20 Ω, K, E…): nét nhỏ cong / gấp xiên, cùng các nét thẳng kề nó (thân chữ R) — không được lẫn vào dây
  const text = new Set<number>();
  {
    // nét rất nhỏ chỉ tính khi thẳng (một nét của chữ K, dấu =); chấm tròn là chỗ nối dây
    const small = rest.filter((i) => !wires.has(i) && (boxOf(D[i]).size >= 0.04 * span || (boxOf(D[i]).size > 0.015 * span && dist(D[i][0], D[i][D[i].length - 1]) > 0.9 * lenOf(D[i]))));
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
          tips: [{p: ps[0], ...n0}, {p: ps[ps.length - 1], ...n1}].filter((q) => q.k >= 0 && q.d < 0.6 * tol),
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
      // cả nhóm bắc từ vật này sang vật khác: nhánh dây ngắn có cần gạt ở giữa, không phải chữ
      const tips = mates.flatMap((j) => info.get(j)!.tips);
      const group = boxOf(mates.flatMap((j) => D[j])).size;
      if (mates.length > 2 && !tips.some((p) => tips.some((q) => p.k !== q.k && dist(p.p, q.p) > 0.75 * group))) mates.forEach((j) => text.add(j));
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
  /** mẩu dây ngắn (cán mũi tên con chạy): chỉ tính khi thẳng và nối hai vật khác nhau */
  const bridges = (ps: Pt[]) => {
    const at = (p: Pt) => [...comps.map((q) => q.gap(p)), ...[...wires].map((i) => toPath(p, D[i]))].reduce((m, d, k) => (d < m.d ? {d, k} : m), {d: 0.5 * tol, k: -1}).k;
    const [a, b] = [at(ps[0]), at(ps[ps.length - 1])];
    return boxOf(ps).size > 0.015 * span && dist(ps[0], ps[ps.length - 1]) > 0.9 * lenOf(ps) && a >= 0 && b >= 0 && a !== b;
  };
  for (let grew = true; grew; ) {
    grew = false;
    for (const i of rest) {
      const ps = D[i];
      if (wires.has(i) || text.has(i) || (boxOf(ps).size < 0.04 * span && !bridges(ps))) continue;
      const v = simplify(ps, Math.max(2.5, 0.015 * span));
      // nét ngắn mà tay run thì chiều dài đo theo từng điểm bị dôi ra: đo trên nét đã bỏ rung
      const L = lenOf(simplify(ps, Math.max(1.5, 0.004 * span)));
      if (v.length > 4 || lenOf(v) < 0.88 * L || dist(ps[0], ps[ps.length - 1]) < 0.4 * L) continue;
      if (touches(ps[0]) || touches(ps[ps.length - 1])) {
        wires.add(i);
        grew = true;
      }
    }
  }
  /** đoạn dây sau khi cắt bỏ phần chui vào linh kiện */
  const runs: {v: Pt[]; fine: Pt[]; small: boolean; ink: number}[] = [];
  for (const i of wires) {
    const ps = D[i];
    let cur: Pt[] = [];
    const flush = () => {
      // mẩu còn sót cạnh cuộn dây vẽ rời là đuôi của chính cuộn đó
      if (cur.length > 1 && lenOf(cur) > (coiled.has(i) ? 1.1 : 0.35) * tol) runs.push({v: simplify(cur, Math.max(2.5, 0.017 * span)), fine: simplify(cur, Math.max(1.5, 0.007 * span)), small: !big(i), ink: i});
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
  const at = new Map<End, {comp: number; side: number}>();
  const contact = comps.map(() => [] as End[]);
  for (const e of ends) {
    let best = -1;
    comps.forEach((q, k) => {
      if (q.gap(pos(e)) < tol && (best < 0 || q.gap(pos(e)) < comps[best].gap(pos(e)))) best = k;
    });
    // đầu dây nằm ngay trên thân dây khác thì là chỗ rẽ nhánh, không phải chạm linh kiện ở gần
    if (best >= 0 && !(bodyGap(e) < 0.35 * tol && comps[best].gap(pos(e)) > 0.6 * tol)) contact[best].push(e);
  }
  /** dây chạm giữa cạnh dài của hộp: con chạy của biến trở */
  const slider = (q: Comp, p: Pt) => {
    const {u, v, hw, hh, round} = q.axes!;
    const d = minus(p, q.c);
    return !round && hw > 1.5 * hh && Math.abs(d.x * u.x + d.y * u.y) < 0.66 * hw && Math.abs(d.x * v.x + d.y * v.y) > 0.55 * hh;
  };
  /** nét chạm con chạy phải dẫn đi đâu đó: dây dài, hoặc cán mũi tên nối tiếp với dây khác (chữ ghi cạnh hộp thì không) */
  const leads = (e: End) => {
    if (!runs[e.run].small) return true;
    const o = pos(ends[2 * e.run + (e.tail ? 0 : 1)]);
    return runs.some((r, j) => j !== e.run && !r.small && toPath(o, r.v) < tol) || comps.some((q) => q.gap(pos(e)) >= tol && q.gap(o) < tol);
  };
  const terms: (Pt[] | null)[] = comps.map((q, k) => {
    if (q.ends) return q.ends;
    const every = contact[k].map(pos);
    if (!every.length) return null;
    const {u, v, hw, hh, round} = q.axes!;
    if (!round && (q.kind === 'resistor' || q.kind === 'rheostat')) {
      const [on, off] = [every.filter((p) => slider(q, p)), every.filter((p) => !slider(q, p))];
      const along = (p: Pt) => (p.x - q.c.x) * u.x + (p.y - q.c.y) * u.y;
      const across = (p: Pt) => (p.x - q.c.x) * v.x + (p.y - q.c.y) * v.y;
      // hai cánh mũi tên chụm vào cùng một chỗ với con chạy
      if (on.length && on.every((p) => dist(p, on[0]) < 1.7 * tol) && contact[k].some((e) => slider(q, pos(e)) && leads(e)) && off.length && off.some((p) => Math.abs(along(p)) > 0.75 * hw)) {
        [q.kind, q.strong] = ['pot', true];
        const s = Math.sign(across(on[0]));
        // đầu mũi tên của con chạy là nét của linh kiện, không phải dây
        D.forEach((ps, i) => {
          if (!taken.has(i) && !wires.has(i) && boxOf(ps).size < 1.1 * hw && toPath(on[0], ps) < 0.7 * tol) (taken.add(i), q.strokes.push(i));
        });
        return [{x: q.c.x - u.x * hw, y: q.c.y - u.y * hw}, {x: q.c.x + u.x * hw, y: q.c.y + u.y * hw}, {x: q.c.x + u.x * along(on[0]) + v.x * hh * s, y: q.c.y + u.y * along(on[0]) + v.y * hh * s}];
      }
    }
    const cs = every;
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
  contact.forEach((es, k) => es.forEach((e) => at.set(e, {comp: k, side: terms[k]!.reduce((m, t, j, all) => (dist(pos(e), t) < dist(pos(e), all[m]) ? j : m), 0)})));

  // ---------- 4. khóa K: cần gạt nghiêng, gốc ở một đầu dây, đầu dây bên kia hướng về gốc
  const free = () => ends.filter((e) => !at.has(e) && runs[e.run].v.length > 1);
  const heading = (e: End) => {
    const v = runs[e.run].v;
    return e.tail ? minus(v[v.length - 1], v[v.length - 2]) : minus(v[0], v[1]);
  };
  const switches: {base: Pt; far: End; lever: End; whole: boolean; other?: End}[] = [];
  /** đầu dây trơ trọi: không chạm đầu dây hay thân dây nào khác (trừ cần gạt đang xét) */
  const lonely = (e: End, lever: number) => runs.every((r, k) => k === e.run || k === lever || jot[k] || toPath(pos(e), r.v) > 0.8 * tol);
  /** nét chữ ghi sát khóa (K) còn sót: ngắn, hai đầu không chạm gì */
  const jot = runs.map((r, k) => r.small && r.v.length === 2 && [2 * k, 2 * k + 1].every((i) => !at.has(ends[i]) && runs.every((q, j) => q.small || toPath(pos(ends[i]), q.v) > 0.3 * tol)) && lenOf(r.v) < 0.07 * span);
  /** hướng dây đi tới gốc cần gạt khi cần gạt là đoạn cuối của nét dây, hoặc gốc nằm ngay trên linh kiện */
  const baseHeading = (e: End, B: Pt): Pt => {
    const v = runs[e.run].v;
    if (v.length > 2) return minus(B, e.tail ? v[v.length - 3] : v[2]);
    const k = at.get(e);
    return k ? minus(B, comps[k.comp].c) : {x: 1, y: 0};
  };
  /** dây dẫn đi tiếp chứ không phải một cần gạt khác đứng một mình */
  const goesOn = (e: End) => {
    const o = ends[2 * e.run + (e.tail ? 0 : 1)];
    return !runs[e.run].small || at.has(o) || !lonely(o, -1);
  };
  // khóa hai vị trí: từ một gốc, cần gạt chỉ vào chốt này hoặc nằm giữa, còn chốt kia để hở
  const twoWay: {s: (typeof switches)[number]; cost: number}[] = [];
  for (const tip of free()) {
    const v = runs[tip.run].v;
    if (switches.some((s) => s.lever.run === tip.run)) continue;
    const Q = pos(tip);
    const B = tip.tail ? v[v.length - 2] : v[1];
    const L = dist(B, Q);
    if (L < 0.05 * span || L > 0.32 * span) continue;
    const other: End = ends.find((e) => e.run === tip.run && e.tail !== tip.tail)!;
    const whole = v.length === 2;
    const root = whole ? ends.find((e) => e.run !== tip.run && dist(pos(e), pos(other)) < tol) : undefined;
    if (whole && !root && !at.get(other)) continue;
    const cand = free()
      .filter((R) => R.run !== tip.run && R !== root && goesOn(R) && dist(pos(R), B) > 0.5 * L && dist(pos(R), B) < 1.75 * L && angle(heading(R), minus(B, pos(R))) < 76)
      .map((R) => ({R, a: angle(minus(Q, B), minus(pos(R), B)) * Math.sign((Q.x - B.x) * (pos(R).y - B.y) - (Q.y - B.y) * (pos(R).x - B.x)), on: dist(Q, pos(R)) < 0.9 * tol}))
      .filter((q) => q.on || (Math.abs(q.a) > 9 && Math.abs(q.a) < 100 && lonely(q.R, tip.run)));
    const near = cand.filter((q) => q.on).sort((p, q) => dist(Q, pos(p.R)) - dist(Q, pos(q.R)))[0];
    const free1 = cand.filter((q) => !q.on).sort((p, q) => Math.abs(p.a) - Math.abs(q.a));
    const pair = near && lonely(near.R, tip.run) ? [near, free1.find((q) => dist(pos(q.R), pos(near.R)) > tol)] : [free1.find((q) => q.a > 0), free1.find((q) => q.a < 0)].sort((p, q) => Math.abs(p?.a ?? 99) - Math.abs(q?.a ?? 99));
    if (!pair[0] || !pair[1]) continue;
    const [d0, d1] = pair.map((q) => dist(pos(q!.R), B));
    if (Math.max(d0, d1) > 1.9 * Math.min(d0, d1)) continue;
    // cần gạt vẽ rời thì hai đầu như nhau: gốc đúng là đầu mà dây tới nó chĩa vào giữa hai chốt, hai chốt cách gốc bằng nhau
    const into = root ? heading(root) : baseHeading(other, B);
    const turn = (p: Pt) => angle(into, minus(p, B)) * Math.sign(into.x * (p.y - B.y) - into.y * (p.x - B.x));
    const [t0, t1] = pair.map((q) => turn(pos(q!.R)));
    twoWay.push({s: {base: root ? pos(root) : B, far: pair[0].R, lever: tip, whole, other: pair[1].R}, cost: Math.abs(Math.log(d0 / d1)) + (t0 * t1 < 0 && Math.min(Math.abs(t0), Math.abs(t1)) > 10 ? 0 : 0.6)});
  }
  for (const {s} of twoWay.sort((p, q) => p.cost - q.cost)) {
    const used = [s.lever.run, s.far.run, s.other!.run];
    if (!switches.some((k) => used.includes(k.lever.run) || k.lever.run === s.lever.run)) switches.push(s);
  }
  for (const tip of free()) {
    const v = runs[tip.run].v;
    if (switches.some((s) => s.other && (s.other === tip || s.far === tip))) continue;
    if (switches.some((s) => s.lever.run === tip.run || s.far === tip)) continue;
    const Q = pos(tip);
    let B = tip.tail ? v[v.length - 2] : v[1];
    // cần gạt nghiêng ít, vẽ liền với dây: chỗ gãy chỉ thấy khi giản lược nhẹ tay
    const {fine} = runs[tip.run];
    const knee = (tip.tail ? [...fine].reverse() : fine).find((p, k) => k > 0 && dist(p, Q) > 0.06 * span);
    const bent = !!knee && dist(B, Q) > dist(knee, Q) + 0.05 * span && dist(B, knee) + dist(knee, Q) < 1.1 * dist(B, Q);
    if (bent) B = knee;
    const L = dist(B, Q);
    if (L < 0.05 * span || L > 0.32 * span) continue;
    const other: End = ends.find((e) => e.run === tip.run && e.tail !== tip.tail)!;
    const whole = v.length === 2 && !bent;
    // gốc cần gạt phải là đầu một dây khác hoặc chỗ gãy của chính nét dây đó
    const root = whole ? ends.find((e) => e.run !== tip.run && dist(pos(e), pos(other)) < tol) : undefined;
    const baseComp = whole ? at.get(other) : undefined;
    if (whole && !root && !baseComp) continue;
    let best: End | null = null;
    /** đầu dây R đúng tầm và chĩa vào gốc S */
    const fits = (R: End, S: Pt) => {
      const [d, a] = [dist(S, pos(R)), angle(minus(Q, B), minus(pos(R), S))];
      return d >= 0.6 * L && d <= 1.8 * L && a >= 13 && a <= 78 && angle(heading(R), minus(S, pos(R))) <= 26;
    };
    for (const R of free()) {
      if ((R.run === tip.run && whole) || switches.some((s) => s.lever.run === R.run)) continue;
      if (R === tip || (root && R === root) || R.run === root?.run && dist(pos(R), pos(root!)) < tol) continue;
      // cần gạt vẽ rời có thể đặt lệch sang bên: gốc tính theo chính nó hoặc theo đầu dây
      if (!goesOn(R) || dist(Q, pos(R)) < 0.5 * tol || !(fits(R, B) || (root && fits(R, pos(root))))) continue;
      // khóa mở: đầu cần gạt không chạm vào đâu; riêng đầu dây đối diện thì được ở gần hơn
      if (runs.some((r, k) => k !== tip.run && toPath(Q, r.v) < (k === R.run ? 0.5 : 0.8) * tol)) continue;
      if ((!best || dist(B, pos(R)) < dist(B, pos(best))) && lonely(R, tip.run)) best = R;
    }
    if (best && bent) v.splice(tip.tail ? v.length - 1 : 1, 0, B);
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
  const T = terms.map((t) => (t ? t.map(add) : null));
  const sw: {a: number; b: number; c?: number}[] = [];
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
    const c = s.other && add(pos(s.other));
    if (c !== undefined) join(c, vid(s.other!));
    sw.push({a, b, c});
  }
  // nét nhỏ có cả hai đầu chạm cùng một chốt: cánh mũi tên của con chạy
  runs.forEach((r, k) => {
    const [p, q] = [at.get(ends[2 * k]), at.get(ends[2 * k + 1])];
    if (r.small && p && q && p.comp === q.comp && p.side === q.side) dead.add(k);
  });
  const live = ends.filter((e) => !dead.has(e.run) && W[e.run].length > 1);
  const atSwitch = (e: End) => switches.some((s) => s.far === e || s.other === e || dist(pos(e), s.base) < 2);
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
  let kinks = 0;
  for (const {a, b, d} of pairs.sort((p, q) => p.d - q.d)) {
    if (joined.has(a) && joined.has(b)) continue;
    // hai đầu dây gần nhau nhưng một bên chĩa chéo đi: có thể là cần gạt của khóa mở chứ không phải chỗ đứt phấn
    if (d > 0.3 * tol && [[a, b], [b, a]].some(([p, q]) => {
      const [u, v] = [heading(p), heading(q)];
      // đoạn xiên đi thẳng ra từ linh kiện là dây của cầu hình thoi
      if (runs[p.run].v.length === 2 && at.has(ends[2 * p.run + (p.tail ? 0 : 1)])) return false;
      const lean = angle(u, {x: -v.x, y: -v.y});
      return Math.hypot(u.x, u.y) < 0.2 * span && lean > 16 && lean < 65 && Math.min(Math.abs(u.x), Math.abs(u.y)) > 0.2 * Math.hypot(u.x, u.y);
    })) kinks++;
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
  for (const e of loose) {
    if (atSwitch(e)) continue;
    const id = vid(e);
    const w = W[e.run];
    // vẽ quá tay: dây nhánh chạy xuyên qua dây chính một quãng ngắn rồi mới dừng
    const from = V[w[e.tail ? w.length - 2 : 1]];
    const over = joined.has(e) ? undefined : W.flatMap((o, k) => (k === e.run || dead.has(k) ? [] : o.slice(1).flatMap((_, j) => {
      const [a, b] = [V[o[j]], V[o[j + 1]]];
      const [s, t] = [cross2(from, V[id], a), cross2(from, V[id], b)];
      if (s * t >= 0 || cross2(a, b, from) * cross2(a, b, V[id]) >= 0 || Math.abs(90 - angle(minus(V[id], from), minus(b, a))) > 40) return [];
      return [{x: a.x + ((b.x - a.x) * s) / (s - t), y: a.y + ((b.y - a.y) * s) / (s - t)}];
    }))).filter((p) => dist(p, V[id]) < 1.8 * tol).sort((p, q) => dist(q, V[id]) - dist(p, V[id]))[0];
    if (over && dist(over, from) > tol) V[id] = over;
    if (splice(V[id], e.run, tol, id)) joined.add(e);
  }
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
      if (s.c !== undefined) inc(s.c);
    });
    return m;
  };
  // khe hở lớn hơn một chút: hai đầu còn hở hướng thẳng vào nhau, hai đầu vuông góc chưa tới góc khung, hoặc một đầu chĩa thẳng vào thân dây khác. Vẽ hụt, không phải hở mạch
  {
    const deg = degree();
    const hang: {id: number; dir?: Pt}[] = [];
    W.forEach((w, k) => {
      if (dead.has(k) || w.length < 2) return;
      hang.push({id: w[0], dir: minus(V[w[0]], V[w[1]])}, {id: w[w.length - 1], dir: minus(V[w[w.length - 1]], V[w[w.length - 2]])});
    });
    T.forEach((t) => t?.forEach((id, s) => hang.push({id, dir: s < 2 || t.length > 3 ? minus(V[id], V[t[s ^ 1]]) : undefined})));
    const open = hang.filter((h) => deg.get(find(h.id)) === 1);
    type Hang = (typeof open)[number];
    const faces = (p: Hang, q: Hang) => !p.dir || angle(p.dir, minus(V[q.id], V[p.id])) < 40;
    /** còn phải kéo dài bao nhiêu thì đầu p tới được đường thẳng ab; âm: đã quá tay */
    const ahead = (p: Hang, a: Pt, b: Pt) => {
      const [u, w] = [p.dir!, minus(b, a)];
      const k = (w.x * u.y - w.y * u.x) / (Math.hypot(u.x, u.y) * Math.hypot(w.x, w.y) || 1);
      return Math.abs(k) < 0.7 ? Infinity : (w.x * (a.y - V[p.id].y) - w.y * (a.x - V[p.id].x)) / (k * Math.hypot(w.x, w.y));
    };
    const corner = (p: Hang, q: Hang) => {
      if (!p.dir || !q.dir) return false;
      const far = (o: Hang) => ({x: V[o.id].x - o.dir!.x, y: V[o.id].y - o.dir!.y});
      return [ahead(p, far(q), V[q.id]), ahead(q, far(p), V[p.id])].every((s) => s > -0.6 * tol && s < 1.7 * tol);
    };
    const still = (h: Hang) => degree().get(find(h.id)) === 1;
    open
      .flatMap((p, i) => open.slice(i + 1).map((q) => ({p, q, d: dist(V[p.id], V[q.id])})))
      .filter(({p, q, d}) => d < 2 * tol && ((faces(p, q) && faces(q, p)) || corner(p, q)))
      .sort((a, b) => a.d - b.d)
      .forEach(({p, q}) => {
        if (still(p) && still(q)) join(p.id, q.id);
      });
    for (const h of open) {
      if (!h.dir || !still(h)) continue;
      let best: {k: number; j: number; s: number} | null = null;
      W.forEach((w, k) => {
        if (dead.has(k)) return;
        for (let j = 1; j < w.length; j++) {
          if (find(w[j]) === find(h.id) || find(w[j - 1]) === find(h.id)) continue;
          const s = ahead(h, V[w[j - 1]], V[w[j]]);
          const n = Math.hypot(h.dir!.x, h.dir!.y);
          const hit = {x: V[h.id].x + (h.dir!.x / n) * s, y: V[h.id].y + (h.dir!.y / n) * s};
          if (s > 0 && s < 2.2 * tol && (!best || s < best.s) && project(hit, V[w[j - 1]], V[w[j]]).d < 0.4 * tol) best = {k, j, s};
        }
      });
      const hit = best as {k: number; j: number; s: number} | null;
      if (hit) splice({x: V[h.id].x + (h.dir.x / Math.hypot(h.dir.x, h.dir.y)) * hit.s, y: V[h.id].y + (h.dir.y / Math.hypot(h.dir.x, h.dir.y)) * hit.s}, null, 0.5 * tol, h.id);
    }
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
    ...T.flatMap((t): [number, number][] => (!t ? [] : t.length > 3 ? [[t[0], t[1]], [t[2], t[3]], [t[0], t[2]], [t[1], t[3]]] : [[t[0], t[1]]])),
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
    if (push(q.kind, t[0], t[1], {...(q.cells && q.cells > 1 ? {cells: q.cells} : {}), ...(t.length > 2 ? {c: P(t[2])} : {}), ...(t.length > 3 ? {d: P(t[3]), value: Number(q.ratio!.toFixed(2))} : {})}) && q.strong) strong++;
  });
  for (const s of sw) if (s.c === undefined ? push('switch', s.a, s.b) : push('spdt', s.a, s.b, {c: P(s.c)})) strong++;
  const real = parts.length;
  const hang = [...new Set([...W.flatMap((w, k) => (dead.has(k) ? [] : [w[0], w[w.length - 1]])), ...T.flatMap((t) => t ?? [])].map(find))].filter((i) => (deg.get(i) ?? 0) === 1);
  if (!parts.some((q) => q.kind === 'battery' || q.kind === 'ac')) {
    if (hang.length === 2) {
      const [a, b] = hang.sort((i, j) => (Math.abs(X[i] - X[j]) > Math.abs(Y[i] - Y[j]) ? X[i] - X[j] : Y[i] - Y[j]));
      // "~" ghi giữa hai đầu: nguồn xoay chiều
      const m = mid(P(a), P(b));
      const reach = Math.max(0.6 * dist(P(a), P(b)), 0.1 * span);
      const wave = D.findIndex((ps, i) => !taken.has(i) && !wires.has(i) && boxOf(ps).size > 0.02 * span && boxOf(ps).size < 0.2 * span && dist(boxOf(ps).c, m) < reach && isTilde(ps));
      if (push(wave < 0 ? 'terminals' : 'ac', a, b) && wave >= 0) (taken.add(wave), strong++);
    }
  }
  const source = parts.some((q) => q.kind === 'battery' || q.kind === 'ac');
  const closed = source || parts.length > real;
  // một linh kiện đơn độc, hay hộp / vòng tròn trơn không nguồn không kí hiệu điện: chưa đủ để nói là mạch
  if (real < 2 && !(real === 1 && strong && closed && !source)) return null;
  if (!strong && !closed) return null;

  // nét to mà cuối cùng không thành dây nào (thân chữ R, chữ E viết cạnh linh kiện): là chữ, phải giữ lại trên bảng
  const levers = new Set(switches.map((s) => s.lever.run));
  const stray = [...wires].filter((i) => runs.some((r) => r.ink === i) && runs.every((r, k) => r.ink !== i || (dead.has(k) && !levers.has(k))));
  const usedInk = new Set([...comps.flatMap((q, k) => (T[k] ? q.strokes : [])), ...wires, ...taken]);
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
  levelCoils(circuit);
  const wide = trimCoils(circuit);
  sourceFirst(circuit);
  nameParts(circuit, known);
  // hai nét ngắn bắt chéo nhau mà chưa thuộc linh kiện nào: dấu ⊗ của đèn có vòng bị đứt
  const crossed = [...wires, ...text].filter((i) => !big(i) && [...wires, ...text].some((j) => j > i && !big(j) && isX([D[i], D[j]])));
  // nét nằm chồng ngay giữa dây hay giữa khóa mà không thuộc gì cả: vạch pin, vòng đèn bị đứt chưa đọc được (chữ thì ghi bên cạnh dây)
  const lines: [Pt, Pt][] = [...W.flatMap((w, k) => (dead.has(k) ? [] : w.slice(1).map((v, j): [Pt, Pt] => [V[w[j]], V[v]]))), ...sw.flatMap((s): [Pt, Pt][] => [[V[s.a], V[s.b]]])];
  const across = labels.filter((i) => {
    const b = boxOf(D[i]);
    return b.size > 0.03 * span && lines.some(([p, q]) => project(b.c, p, q).d < 0.25 * b.size && !(dist(D[i][0], D[i][D[i].length - 1]) > 0.9 * b.size && Math.abs(90 - angle(minus(D[i][D[i].length - 1], D[i][0]), minus(q, p))) > 65));
  });
  // biến trở chỉ dùng con chạy và một đầu: đầu kia để không là đúng
  const spare2 = T.flatMap((t, k) => (t && comps[k].kind === 'pot' ? [t.slice(0, 2).map(find).filter((i) => deg.get(i) === 1)] : [])).filter((h) => h.length === 1).length;
  const open = kinks + (parts.length > real ? 0 : hang.length - spare2) + stray.filter((i) => boxOf(D[i]).size > 0.16 * span).length + crossed.length + across.length;
  // không nguồn thì vòng tròn trơn, khóa hai vị trí chưa đủ tin: còn có thể là chuỗi thức ăn, quỹ đạo, bình điện phân
  const vague = !source && (comps.some((q) => q.axes?.round && !q.strong) || parts.some((q) => q.kind === 'spdt'));
  return {circuit, sure: strong >= 1 && real >= 2 && closed && !vague, labels, notes, known, wide, open};
}

// ================================================================== tên và giá trị
export interface Label {
  c: Pt;
  base: string;
  index?: string;
  value?: number;
  /** số định mức của đèn */
  rated?: {u: number; p: number};
  /** tần số ghi cùng điện áp */
  hz?: number;
}
const plain = (text: string) =>
  text
    .replace(/[~∼]/g, '')
    .replace(/\\(?:Omega|ohm)/gi, 'Ω')
    .replace(/\\(?:xi|varepsilon|epsilon|mathcal\{E\})/g, 'E')
    .replace(/\\mu|μ/g, 'µ')
    .replace(/\u2126/g, 'Ω')
    // "Đ 12V-6W": giữ ranh giới tên với số, kẻo chữ số đầu của điện áp thành chỉ số
    .replace(/([đĐDU]_?\{?\d?\}?)\$?\s+(?=\(?\d)/g, '$1:')
    .replace(/\\(?:text|mathrm|mathbf|operatorname|q?quad)|\\[,;! \\]|[{}\s$_]/g, '')
    .replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
    .replace(/[đĐ]/g, 'D')
    .replace(/(\d),(\d)/g, '$1.$2');

/**
 * Chữ AI đọc được cả vùng khoanh ("K, R₁ = 10 Ω, R₂ = 20 Ω") không kèm vị trí: ghép với các cụm chữ trên bảng theo loại linh kiện
 * nằm cạnh và thứ tự đọc. Số chữ và số cụm của một loại không khớp thì bỏ loại đó (thà để mặc định còn hơn gán nhầm linh kiện).
 * Trả mạch đặt lại tên, giá trị; null nếu không có gì đổi.
 */
export function relabel(sk: CircuitSketch, text: string): Circuit | null {
  const {circuit: c, notes, known} = sk;
  const has = (k: string) => c.parts.some((q) => FITS[q.kind] === k);
  const words = [...plain(text).matchAll(TOKEN)].flatMap((m) => {
    const w = parseLabel(m[0]) ?? (m[0] === 'r' ? {base: 'r'} : null);
    return w ? [{...w, base: w.base === 'U' && !has('U') ? 'E' : w.base === 'E' && !has('E') ? 'U' : w.base}] : [];
  });
  const beside = (p: Pt) => FITS[c.parts.reduce((a, q) => (project(p, q.a, q.b).d < project(p, a.a, a.b).d ? q : a)).kind];
  const fresh: Label[] = [];
  for (const base of new Set(words.map((w) => w.base).filter((b) => b !== 'r' && b !== 'f'))) {
    const own = words.filter((w) => w.base === base);
    const spots = readingOrder(notes.filter((p) => beside(p) === base), (p) => p);
    if (spots.length === own.length) own.forEach((w, k) => fresh.push({...w, c: spots[k]}));
  }
  const src = c.parts.find((q) => q.kind === 'ac');
  const hz = words.filter((w) => w.base === 'f' && w.value !== undefined);
  if (src && hz.length === 1) fresh.push({...hz[0], c: mid(src.a, src.b)});
  const cell = fresh.find((L) => L.base === 'E');
  const r = words.filter((w) => w.base === 'r' && w.value !== undefined);
  if (cell && r.length === 1) fresh.push({...r[0], c: cell.c});
  const next: Circuit = {...c, parts: c.parts.map(({value: _v, r: _r, f: _f, rated: _w, ...q}) => (q.kind === 'transformer' ? {...q, value: _v} : q))};
  nameParts(next, [...known.filter((L) => !fresh.some((f) => dist(f.c, L.c) < 1 && f.base === L.base)), ...fresh]);
  return next.parts.some((q, k) => q.name !== c.parts[k].name || q.value !== c.parts[k].value || q.r !== c.parts[k].r || q.f !== c.parts[k].f) ? next : null;
}

/** "R_{1}=10\Omega" → {base R, index 1, value 10}; "12V" → {base E, value 12}; không hiểu → null */
export function parseLabel(text: string): Omit<Label, 'c'> | null {
  const s = plain(text);
  const named = /^([REUurDKCAVξLGMFf])(\d)?(?:[=:](\d+(?:\.\d+)?)(MΩ|kΩ|Ω|kV|mV|V|µF|uF|nF|pF|mF|mH|H|Hz|mA|A|W)?)?$/.exec(s);
  if (named && !(named[1] === 'r' && !named[3])) return {base: named[1] === 'ξ' ? 'E' : named[1] === 'u' ? 'U' : named[1], index: named[2], value: named[3] ? scaled(named[3], named[4]) : undefined};
  // đèn ghi số định mức: Đ(6V – 3W); nguồn xoay chiều: 220V – 50Hz
  const pair = /^(?:([DU])(\d)?[:=]?)?\(?(\d+(?:\.\d+)?)V[-–—,;]?(\d+(?:\.\d+)?)(W|Hz)\)?$/.exec(s);
  if (pair) return pair[5] === 'W' ? {base: 'D', index: pair[2], rated: {u: Number(pair[3]), p: Number(pair[4])}} : {base: 'U', index: pair[2], value: Number(pair[3]), hz: Number(pair[4])};
  const bare = /^(\d+(?:\.\d+)?)(MΩ|kΩ|Ω|kV|mV|V|µF|uF|nF|pF|mF|mH|H|Hz)$/.exec(s);
  if (bare) return {base: UNIT_BASE[bare[2]], value: scaled(bare[1], bare[2])};
  return null;
}

/** một nhãn trong chuỗi AI đọc cả vùng */
const TOKEN = /(?:[DU]\d?[:=]?)?\(?\d+(?:\.\d+)?V[-–—,;]?\d+(?:\.\d+)?(?:W|Hz)\)?|[REUurDKCAVLGMf]\d?(?:[=:]\d+(?:\.\d+)?(?:MΩ|kΩ|Ω|kV|mV|V|µF|uF|nF|pF|mF|mH|Hz|H|mA|A|W)?)?|\d+(?:\.\d+)?(?:MΩ|kΩ|Ω|kV|mV|V|µF|uF|nF|pF|mF|mH|Hz|H)/g;
const UNIT_BASE: Record<string, string> = {Ω: 'R', kΩ: 'R', MΩ: 'R', V: 'E', kV: 'E', mV: 'E', µF: 'C', uF: 'C', nF: 'C', pF: 'C', mF: 'C', H: 'L', mH: 'L', Hz: 'f'};
const FACTOR: Record<string, number> = {kΩ: 1e3, MΩ: 1e6, kV: 1e3, mV: 1e-3, mA: 1e-3, nF: 1e-3, pF: 1e-6, mF: 1e3, mH: 1e-3};
/** về đơn vị dùng trong mô hình: Ω, µF, H */
const scaled = (v: string, unit = '') => Number((Number(v) * (FACTOR[unit] ?? 1)).toPrecision(9));

const FITS: Record<PartKind, string> = {
  battery: 'E', terminals: 'U', ac: 'U', resistor: 'R', rheostat: 'R', pot: 'R', thermistor: 'R', ldr: 'R', lamp: 'D', motor: 'M', fuse: 'F', switch: 'K', spdt: 'K',
  ammeter: 'A', voltmeter: 'V', galvanometer: 'G', capacitor: 'C', inductor: 'L', transformer: 'T', diode: 'D', led: 'D',
};
const LETTER: Record<PartKind, string> = {
  battery: 'E', terminals: 'U', ac: 'U', resistor: 'R', rheostat: 'R', pot: 'R', thermistor: 'Rt', ldr: 'Rq', lamp: 'Đ', motor: 'M', fuse: 'CC', switch: 'K', spdt: 'K',
  ammeter: 'A', voltmeter: 'V', galvanometer: 'G', capacitor: 'C', inductor: 'L', transformer: 'BA', diode: 'D', led: 'LED',
};

/** cuộn sơ cấp của máy biến áp là cuộn nối với nguồn */
function sourceFirst(c: Circuit): void {
  const up = new Map<string, string>();
  const find = (k: string): string => (up.has(k) ? find(up.get(k)!) : k);
  const join = (a: string, b: string) => find(a) !== find(b) && up.set(find(a), find(b));
  for (const w of c.wires) for (let j = 1; j < w.length; j++) join(keyOf(w[j - 1]), keyOf(w[j]));
  for (const q of c.parts) for (const [a, b] of [[q.a, q.b], [q.c, q.d]]) if (a && b) join(keyOf(a), keyOf(b));
  const fed = c.parts.filter((q) => q.kind === 'ac' || q.kind === 'battery' || q.kind === 'terminals').map((q) => find(keyOf(q.a)));
  for (const q of c.parts)
    if (q.kind === 'transformer' && !fed.includes(find(keyOf(q.a))) && fed.includes(find(keyOf(q.c!)))) {
      [q.a, q.b, q.c, q.d] = [q.c!, q.d!, q.a, q.b];
      q.value = Number((1 / (q.value || 1)).toFixed(2));
    }
}

/** Đặt tên: chữ ghi cạnh linh kiện trước, phần còn lại đánh số theo thứ tự đọc (trên xuống, trái sang phải). */
export function nameParts(c: Circuit, labels: Label[]): void {
  const center = (q: Part) => mid(q.a, q.b);
  const index = new Map<Part, string>();
  const has = (k: string) => c.parts.some((p) => FITS[p.kind] === k);
  for (const L of labels) {
    // "12 V" không tên, "U = 12 V" khi hình vẽ pin; "f = 50 Hz" thuộc nguồn xoay chiều
    const want = L.base === 'r' ? (has('E') ? 'E' : 'L') : L.base === 'U' && !has('U') ? 'E' : L.base === 'E' && !has('E') ? 'U' : L.base === 'f' ? 'U' : L.base;
    const fit = c.parts.filter((q) => FITS[q.kind] === want && (!L.rated || q.kind === 'lamp')).sort((p, q) => dist(center(p), L.c) - dist(center(q), L.c));
    const q = fit.find((p) => !L.index || !index.has(p));
    if (!q) continue;
    if (L.base === 'r') q.r = L.value;
    else if (L.base === 'f') q.f = L.value;
    else {
      if (L.index && ![...index].some(([p, n]) => FITS[p.kind] === FITS[q.kind] && n === L.index)) index.set(q, L.index);
      if (L.value !== undefined) q.value = L.value;
      if (L.hz) q.f = L.hz;
      if (L.rated) [q.rated, q.value] = [L.rated, Number(((L.rated.u * L.rated.u) / L.rated.p).toFixed(2))];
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
    /** vẽ tay để khe rộng: kí hiệu chuẩn chỉ rộng `max`, đặt giữa, phần còn lại là dây kéo tới vạch */
    const lead = (max: number): [number, number] => {
      const s0 = Math.max(0, (L - max) / 2);
      if (s0 < 3) return [0, L];
      line([0, 0], [s0, 0]);
      line([L - s0, 0], [L, 0]);
      return [s0, max];
    };
    const h = Math.max(8, Math.min(0.24 * L, 16));
    switch (q.kind) {
      case 'resistor':
      case 'rheostat':
      case 'pot':
      case 'thermistor':
      case 'ldr':
      case 'fuse':
        line([0, -h], [L, -h], [L, h], [0, h], [0, -h]);
        if (q.kind === 'fuse') line([0, 0], [L, 0]);
        if (q.kind === 'thermistor') line([0.02 * L, 1.9 * h], [0.26 * L, 1.9 * h], [0.8 * L, -1.9 * h]);
        if (q.kind === 'ldr') for (const s of [0.3, 0.62]) line([(s - 0.24) * L, -h - 0.42 * L], [s * L, -h - 0.12 * L], [(s - 0.13) * L, -h - 0.14 * L], [s * L, -h - 0.12 * L], [(s - 0.03) * L, -h - 0.24 * L]);
        if (q.kind === 'pot') {
          const s = (q.c!.x - q.a.x) * ux + (q.c!.y - q.a.y) * uy;
          const side = Math.sign(-(q.c!.x - q.a.x) * uy + (q.c!.y - q.a.y) * ux) || -1;
          line([s - 6, side * (h + 11)], [s, side * (h + 1)], [s + 6, side * (h + 11)]);
        }
        if (q.kind === 'rheostat') line([0.2 * L, 2.1 * h], [0.8 * L, -2.1 * h], [0.62 * L, -1.75 * h], [0.8 * L, -2.1 * h], [0.79 * L, -1.1 * h]);
        break;
      case 'battery': {
        const n = q.cells ?? 1;
        const w = Math.max(15, Math.min(1.5 * L, 26));
        const [s0, G] = lead(24 * (2 * n - 1));
        for (let k = 0; k < 2 * n; k++) line([s0 + (G * k) / (2 * n - 1), k % 2 ? -w / 2 : -w], [s0 + (G * k) / (2 * n - 1), k % 2 ? w / 2 : w]);
        break;
      }
      case 'capacitor': {
        const w = Math.max(15, Math.min(1.5 * L, 26));
        const [s0, G] = lead(24);
        line([s0, -w], [s0, w]);
        line([s0 + G, -w], [s0 + G, w]);
        break;
      }
      case 'lamp': {
        const k = (L / 2) * Math.SQRT1_2;
        ring();
        line([L / 2 - k, -k], [L / 2 + k, k]);
        line([L / 2 - k, k], [L / 2 + k, -k]);
        break;
      }
      case 'inductor':
        out.push(coilLine(q.a, q.b, 4));
        break;
      case 'transformer': {
        const n = q.value ?? 1;
        const [n1, n2] = n > 1 ? [Math.max(3, Math.round(8 / n)), 8] : [8, Math.max(3, Math.round(8 * n))];
        const away = (p: Pt, r: Pt, o: Pt) => ((r.x - p.x) * (o.y - p.y) - (r.y - p.y) * (o.x - p.x) > 0 ? 1 : -1);
        // cung phình về phía lõi
        out.push(coilLine(q.a, q.b, n1, -away(q.a, q.b, q.c!) as 1 | -1), coilLine(q.c!, q.d!, n2, -away(q.c!, q.d!, q.a) as 1 | -1));
        const [m1, m2] = [mid(q.a, q.c!), mid(q.b, q.d!)];
        const [dx, dy] = [(q.c!.x - q.a.x) / (dist(q.a, q.c!) || 1), (q.c!.y - q.a.y) / (dist(q.a, q.c!) || 1)];
        for (const s of [-3, 3]) out.push([{x: m1.x + dx * s, y: m1.y + dy * s}, {x: m2.x + dx * s, y: m2.y + dy * s}]);
        break;
      }
      case 'diode':
      case 'led': {
        const w = Math.max(10, Math.min(0.6 * L, 16));
        line([0, -w], [L, 0], [0, w], [0, -w]);
        line([L, -w], [L, w]);
        if (q.kind === 'led') for (const s of [0.35, 0.8]) line([s * L, -w - 4], [(s + 0.45) * L, -w - 4 - 0.55 * L], [(s + 0.2) * L, -w - 4 - 0.45 * L], [(s + 0.45) * L, -w - 4 - 0.55 * L], [(s + 0.4) * L, -w - 4 - 0.28 * L]);
        break;
      }
      case 'ac': {
        // vẽ hai đầu hở: chỉ thêm dấu ~ ở giữa
        const m = mid(q.a, q.b);
        const k = Math.min(0.28 * L, 16);
        if (L < 90) ring();
        out.push(Array.from({length: 17}, (_, i) => ({x: m.x - k + (2 * k * i) / 16, y: m.y - 0.45 * k * Math.sin((i * Math.PI) / 8)})));
        break;
      }
      case 'galvanometer': {
        const m = ring();
        const k = 0.26 * L;
        out.push([...Array.from({length: 15}, (_, i) => ({x: m.x + k * Math.cos(-0.9 - (i * 4.9) / 14), y: m.y + k * Math.sin(-0.9 - (i * 4.9) / 14)})), {x: m.x + k, y: m.y + 0.1 * k}, {x: m.x + 0.2 * k, y: m.y + 0.1 * k}]);
        break;
      }
      case 'motor': {
        const m = ring();
        const k = 0.24 * L;
        out.push([{x: m.x - k, y: m.y + k}, {x: m.x - k, y: m.y - k}, {x: m.x, y: m.y + 0.5 * k}, {x: m.x + k, y: m.y - k}, {x: m.x + k, y: m.y + k}]);
        break;
      }
      case 'spdt':
        out.push([{...q.a}, {...q.b}]);
        break;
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

/** cuộn dây: các nửa vòng liền nhau từ a tới b */
export function coilLine(a: Pt, b: Pt, n: number, side: 1 | -1 = -1): Pt[] {
  const L = dist(a, b) || 1;
  const [ux, uy] = [(b.x - a.x) / L, (b.y - a.y) / L];
  const r = L / (2 * n);
  return Array.from({length: n * 14 + 1}, (_, k) => {
    const i = Math.min(n - 1, Math.floor(k / 14));
    const t = ((k - i * 14) * Math.PI) / 14;
    const [s, q] = [r * (2 * i + 1) - r * Math.cos(t), side * 1.15 * r * Math.sin(t)];
    return {x: a.x + ux * s - uy * q, y: a.y + uy * s + ux * q};
  });
}
