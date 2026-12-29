/** Hệ trục và đường vẽ tay → đồ thị có nghĩa: chuyển động (x, v, a theo t), năng lượng phản ứng, tăng trưởng quần thể. */
import type {InkGrip} from '../chalkHold';
import {around, slide} from './grips';
import {angle, boxOf, dist, lenOf, minus, project, type Pt} from './ink';
import {P, type Fig, type Found} from './mech';
import {turnsOf} from './sceneMany';
import {bends, clamp, headsAt, leftover, round, topDown, type Look, type Note, type Seg} from './shapes';

/** điểm trên đồ thị theo tỉ lệ của trục: u = 1 ở đầu trục hoành, v = 1 ở đầu trục tung */
export type UV = [number, number];
interface Axes {
  O: Pt;
  w: number;
  h: number;
  used: Set<number>;
  arrows: number;
  h0: Seg;
  v0: Seg;
}

function axesOf(L: Look): Axes | null {
  const {segs, span, tol} = L;
  const flat = segs.filter((s) => s.tilt < 9 && s.len > 0.45 * span);
  const up = segs.filter((s) => s.tilt > 81 && s.len > 0.28 * span);
  let best: Axes | null = null;
  for (const h0 of flat)
    for (const v0 of up) {
      const [l, r] = h0.a.x < h0.b.x ? [h0.a, h0.b] : [h0.b, h0.a];
      const [t, d] = topDown(v0);
      const x = (t.x + d.x) / 2;
      const y = l.y + ((r.y - l.y) * (x - l.x)) / (r.x - l.x || 1);
      const f = (x - l.x) / h0.len;
      if (f < -0.08 || f > 0.4 || d.y < y - 1.3 * tol || y - t.y < 0.25 * span || d.y - y > 0.55 * v0.len) continue;
      const used = new Set([h0.i, v0.i]);
      // hai trục vẽ một nét liền chữ L: nét ấy không được chứa gì khác
      if (h0.i === v0.i && segs.filter((s) => s.i === h0.i).length > 2) continue;
      if (h0.i !== v0.i && [h0, v0].some((q) => segs.some((s) => s.i === q.i && s !== q && s.len > 0.2 * q.len))) continue;
      let arrows = 0;
      for (const [p, q] of [[r, l], [t, d]] as const) {
        const k = headsAt(L, p, q, used);
        const own = segs.some((s) => (s.i === h0.i || s.i === v0.i) && s !== h0 && s !== v0 && Math.min(dist(s.a, p), dist(s.b, p)) < tol);
        if ((k.strokes.length && k.out > 0) || own) arrows++;
        k.strokes.forEach((i) => used.add(i));
      }
      const a: Axes = {O: P(x, y), w: r.x - x, h: y - t.y, used, arrows, h0, v0};
      if (!best || a.arrows > best.arrows || (a.arrows === best.arrows && a.w * a.h > best.w * best.h)) best = a;
    }
  return best;
}

/** đường vẽ trong hệ trục, đơn trị theo hoành độ; null nếu không có hoặc rối */
function curveOf(L: Look, A: Axes): {pts: UV[]; poly: boolean} | null {
  const {segs, span, tol} = L;
  const rest = leftover(L, A.used).big.filter((i) => {
    const b = boxOf(L.D[i]);
    return b.c.x > A.O.x - tol && b.c.y < A.O.y + 1.1 * A.h;
  });
  // nét dóng xuống trục, dóng sang trục
  const isPlumb = (i: number) => segs.some((s) => s.i === i && s.whole && s.tilt > 80);
  const draw = rest.filter((i) => !isPlumb(i));
  const xs = (i: number) => boxOf(L.D[i]);
  const main = draw.filter((i) => {
    const s = segs.find((q) => q.i === i && q.whole && q.tilt < 7);
    if (!s || Math.min(s.a.x, s.b.x) > A.O.x + 1.5 * tol) return true;
    const own = xs(i);
    return !draw.some((j) => j !== i && Math.min(own.x1, xs(j).x1) - Math.max(own.x0, xs(j).x0) > 0.5 * (own.x1 - own.x0) && xs(j).x1 - xs(j).x0 >= 0.9 * (own.x1 - own.x0));
  });
  if (!main.length || main.length > 6) return null;
  const parts = main.map((i) => (L.D[i][0].x <= L.D[i][L.D[i].length - 1].x ? L.D[i] : [...L.D[i]].reverse())).sort((p, q) => p[0].x - q[0].x);
  // các đoạn phải nối đuôi nhau, không chồng lên nhau, không quay lại
  for (let k = 1; k < parts.length; k++) if (dist(parts[k - 1][parts[k - 1].length - 1], parts[k][0]) > 2.2 * tol) return null;
  const back = parts.reduce((s, ps) => s + ps.reduce((m, p, i) => (i ? m + Math.max(0, ps[i - 1].x - p.x) : 0), 0), 0);
  const all = parts.flat();
  const b = boxOf(all);
  if (b.x1 - b.x0 < 0.3 * A.w || back > 0.06 * (b.x1 - b.x0) + 6 || b.x1 > A.O.x + A.w + 2 * tol || b.y0 < A.O.y - A.h - 2 * tol) return null;
  if (b.x0 > A.O.x + 0.35 * A.w || b.x0 < A.O.x - 2 * tol) return null;
  rest.forEach((i) => A.used.add(i));
  // nét dóng đứt đoạn: các gạch nhỏ xếp thẳng hàng trên lưới ngang / dọc
  L.D.forEach((ps, i) => {
    const q = boxOf(ps);
    const thin = Math.min(q.x1 - q.x0, q.y1 - q.y0) < 0.012 * span && q.size > 0.015 * span && q.size < 0.17 * span;
    if (!A.used.has(i) && thin && q.c.x > A.O.x + 0.4 * tol && q.c.y < A.O.y - 0.4 * tol && dist(ps[0], ps[ps.length - 1]) > 0.9 * lenOf(ps)) A.used.add(i);
  });
  const uv = (p: Pt): UV => [clamp((p.x - A.O.x) / A.w, 0, 1), clamp((A.O.y - p.y) / A.h, -1, 1)];
  const v = parts.flatMap((ps) => bends(ps, Math.max(4, 0.028 * span)));
  const joined: Pt[] = [];
  for (const p of v) if (!joined.length || dist(p, joined[joined.length - 1]) > 1.6 * tol) joined.push(p);
  // đường gấp khúc: ít đỉnh và mọi điểm bám sát các cạnh
  const off = all.map((p) => Math.min(...joined.slice(1).map((q, i) => project(p, joined[i], q).d)));
  // ở góc thật, hướng đổi gần trọn ngay tại đỉnh; trên đường cong trơn nó đổi dần dọc cả đoạn
  const turn = (a: Pt, b: Pt, c: Pt) => angle(minus(b, a), minus(c, b));
  const sharp = joined.slice(1, -1).map((q, i) => {
    const k = all.reduce((m, p, j) => (dist(p, q) < dist(all[m], q) ? j : m), 0);
    const r = 0.05 * span;
    const [a, b] = [all.slice(0, k).reverse().find((p) => dist(p, q) > r) ?? joined[i], all.slice(k).find((p) => dist(p, q) > r) ?? joined[i + 2]];
    return turn(a, q, b) / (turn(joined[i], q, joined[i + 2]) || 1);
  });
  const poly = joined.length > 1 && joined.length <= 7 && off.reduce((s, d) => s + d, 0) / off.length < 0.0095 * span && sharp.every((k) => k > 0.55);
  if (poly) {
    const q = joined.map(uv);
    // cạnh gần ngang nắn thành ngang; điểm sát trục nằm đúng trên trục
    for (let i = 1; i < q.length; i++) if (Math.abs(q[i][1] - q[i - 1][1]) < 0.05 + 0.07 * (q[i][0] - q[i - 1][0])) q[i][1] = q[i - 1][1];
    return {poly, pts: q.map(([a, c], i): UV => [i === 0 && a < 0.06 ? 0 : round(a, 0.01), Math.abs(c) < 0.05 ? 0 : round(c, 0.01)])};
  }
  const N = 40;
  const [u0, u1] = [uv(P(b.x0, 0))[0], uv(P(b.x1, 0))[0]];
  const pts = Array.from({length: N + 1}, (_, k): UV => {
    const x = b.x0 + ((b.x1 - b.x0) * k) / N;
    const near = all.filter((p) => Math.abs(p.x - x) < (b.x1 - b.x0) / N);
    const ys = near.length ? near : [all.reduce((m, p) => (Math.abs(p.x - x) < Math.abs(m.x - x) ? p : m))];
    return [round(u0 + ((u1 - u0) * k) / N, 0.001), round(uv(P(x, ys.reduce((s, p) => s + p.y, 0) / ys.length))[1], 0.001)];
  });
  // làm trơn rung tay
  return {poly: false, pts: pts.map(([u, c], i): UV => [u, i && i < N ? round((pts[i - 1][1] + 2 * c + pts[i + 1][1]) / 4, 0.001) : c])};
}

export const GRAPH_KINDS = {steps: 'Giản đồ năng lượng nhiều bước', motion: 'Đồ thị chuyển động', energy: 'Giản đồ năng lượng phản ứng', growth: 'Đường cong tăng trưởng'} as const;

/** hợp với hình dạng nào: có đỉnh giữa hai mức phẳng → năng lượng phản ứng; tăng dần → tăng trưởng */
export function shapeOf(pts: UV[]): {hump: boolean; rise: boolean} {
  const v = pts.map((p) => p[1]);
  const [a, b, top] = [v[0], v[v.length - 1], Math.max(...v)];
  const at = pts[v.indexOf(top)][0];
  const [u0, u1] = [pts[0][0], pts[pts.length - 1][0]];
  const inside = (at - u0) / (u1 - u0 || 1);
  const falls = v.reduce((s, y, i) => (i ? s + Math.max(0, v[i - 1] - y) : 0), 0);
  return {hump: top - Math.max(a, b) > 0.1 && inside > 0.2 && inside < 0.8 && Math.min(...v) > -0.05 && a > 0.06, rise: b - a > 0.25 && falls < 0.12 * (top - Math.min(...v)) && Math.min(...v) > -0.05};
}

/** chữ ở đầu trục và vạch số trên trục; trục ghi x, v, a thì là đồ thị chuyển động nên đường tăng trưởng không nhận chữ ấy */
const readAxes = (A: Axes, moves = true) => (fig: Fig, notes: Note[]): Fig => {
  const num = {...fig.num};
  let q = fig.q as string | undefined;
  const best = {x: 0, y: 0};
  for (const n of notes) {
    const s = n.text.replace(/\\(?:text|mathrm|mathbf)|[{}\s$\\]/g, '');
    const [u, v] = [(n.c.x - A.O.x) / A.w, (A.O.y - n.c.y) / A.h];
    const m = /^\(?(-?\d+(?:[.,]\d+)?)/.exec(s);
    const atTop = v > 0.75 && u < 0.3;
    if (m && !atTop) {
      const val = Number(m[1].replace(',', '.'));
      if (val > 0 && v < 0.02 && u > 0.12 && u > best.x) {
        best.x = u;
        num.X = Number((val / snap(u, fig.pts as UV[], 0)).toPrecision(3));
      } else if (val > 0 && u < 0.02 && v > 0.12 && v > best.y) {
        best.y = v;
        num.Y = Number((val / snap(v, fig.pts as UV[], 1)).toPrecision(3));
      }
    } else if (atTop && /^([xvas](?!\p{L})|vận)/iu.test(s)) q = s[0].toLowerCase() === 's' ? 'x' : s[0].toLowerCase();
  }
  return {...fig, num, ...(q && moves ? {q} : {})};
};
/** vạch số ghi lệch vài px so với điểm gãy của đồ thị: lấy đúng điểm gãy */
const snap = (w: number, pts: UV[], k: 0 | 1) => {
  const near = pts.map((p) => p[k]).filter((a) => a > 0.05).sort((a, b) => Math.abs(a - w) - Math.abs(b - w))[0];
  return near !== undefined && Math.abs(near - w) < 0.06 ? near : w;
};

/** các cách hiểu của cùng một đồ thị, khả dĩ nhất đứng đầu */
export function graphs(L: Look): Found[] {
  const A = axesOf(L);
  if (!A) return [];
  const c = curveOf(L, A);
  if (!c || (!A.arrows && c.poly && c.pts.length < 3) || leftover(L, A.used).big.length) return [];
  // đường nối thẳng đúng hai đầu trục là cạnh của hình học (cạnh huyền; chữ "A" ở đỉnh trông như mũi tên), không phải đồ thị
  const [p0, p1] = [c.pts[0], c.pts[c.pts.length - 1]];
  if (c.poly && c.pts.length === 2 && p0[0] < 0.05 && p0[1] > 0.95 && p1[0] > 0.95 && (p1[1] < 0.05 || p1[1] > 0.95)) return [];
  const {hump, rise} = shapeOf(c.pts);
  const at = (p: UV) => P(A.O.x + p[0] * A.w, A.O.y - p[1] * A.h);
  const end = (p: Pt, u: Pt): Pt[] => [P(p.x - u.x * 12 - u.y * 7, p.y - u.y * 12 + u.x * 7), p, P(p.x - u.x * 12 + u.y * 7, p.y - u.y * 12 - u.x * 7)];
  const left = P(Math.min(A.h0.a.x, A.h0.b.x), A.O.y);
  const low = P(A.O.x, Math.max(A.v0.a.y, A.v0.b.y, A.O.y));
  const [R, T] = [P(A.O.x + A.w, A.O.y), P(A.O.x, A.O.y - A.h)];
  const tidy = [[left, R], end(R, P(1, 0)), [low, T], end(T, P(0, -1)), c.pts.map(at)];
  const [u0, u1] = [c.pts[0][0], c.pts[c.pts.length - 1][0]];
  /** đỉnh, hố, mức cuối của giản đồ: kéo lên xuống, đúng thang lúc đọc hình (cả chiều cao trục = 200 kJ/mol) */
  const level = (name: string, spots: UV[], key: string): InkGrip => slide(name, around(spots.map(at), 20), key, P(0, -1), 200 / A.h);
  const gripsFor = (kind: keyof typeof GRAPH_KINDS, turns?: number[]) => (num: Fig['num']): InkGrip[] => {
    if (kind === 'steps') return turns!.slice(1).map((i, k) => {
      const last = k + 2 === turns!.length;
      return level(last ? 'mức sản phẩm' : k % 2 ? `hố trung gian ${(k + 1) / 2}` : `đỉnh đồi ${k / 2 + 1}`, [c.pts[i]], last ? 'dH' : k % 2 ? `I${(k + 1) / 2}` : `T${k / 2 + 1}`);
    });
    if (kind === 'energy') return [level('đỉnh đồi', [c.pts[c.pts.map((p) => p[1]).indexOf(Math.max(...c.pts.map((p) => p[1])))]], 'Ea'), level('mức sản phẩm', [[u1 - 0.15 * (u1 - u0), c.pts[c.pts.length - 1][1]], c.pts[c.pts.length - 1]], 'dH')];
    const curve = around(c.pts.map(at));
    if (kind === 'growth') {
      const per = num.Y / A.h;
      const top = c.pts.filter((p) => p[0] >= u1 - 0.25 * (u1 - u0));
      return [
        slide('vạch sức chứa', around(top.map(at), 16), 'K', P(0, -1), per),
        slide('đầu đường cong', around([at(c.pts[0])], 24), 'N0', P(0, -1), per),
        {name: 'đường cong (kéo lên: tăng nhanh hơn)', box: curve, move: (to, from, was) => ({r: Number(was.r) * (1 + (from.y - to.y) / 150)})},
      ];
    }
    return [
      slide('chấm trên đồ thị', curve, 'c', P(1, 0), 100 / (A.w * (u1 - u0 || 1))),
      slide('đầu trục thời gian', around([R], 24), 'X', P(1, 0), 0.3),
      slide('đầu trục tung', around([T], 24), 'Y', P(0, -1), 0.5),
    ];
  };
  const make = (kind: keyof typeof GRAPH_KINDS, num: Fig['num'], extra: Record<string, unknown> = {}): Found => ({
    label: GRAPH_KINDS[kind], sure: A.arrows > 0, used: A.used, tidy, slots: kind === 'energy' ? [{key: 'Ea', dim: 'energy', sym: 'Ea', at: at(c.pts[Math.floor(c.pts.length / 2)])}, {key: 'dH', dim: 'energy', sym: 'ΔH', at: at(c.pts[c.pts.length - 1])}] : [],
    fig: {kind, num, pts: c.pts, poly: c.poly, ...extra}, grips: gripsFor(kind, extra.turns as number[] | undefined), refine: kind === 'energy' ? undefined : readAxes(A, kind !== 'growth'),
  });
  const v = c.pts.map((p) => p[1]);
  const [a, b, top] = [v[0], v[v.length - 1], Math.max(...v)];
  const motion = make('motion', {X: 10, Y: 10});
  const energy = hump ? make('energy', {Ea: Math.max(5, round((top - a) * 200, 5)), dH: round((b - a) * 200, 5)}) : null;
  // từ hai đỉnh trở lên: phản ứng nhiều bước, mỗi hố là một chất trung gian
  const turns = hump ? turnsOf(c.pts) : [];
  if (turns.length > 4 && turns.length % 2 && turns.length < 12) {
    const num = Object.fromEntries(turns.slice(1).map((i, k) => [k + 2 === turns.length ? 'dH' : k % 2 ? `I${(k + 1) / 2}` : `T${k / 2 + 1}`, round((v[i] - a) * 200, 5)]));
    return [{...make('steps', num, {turns}), slots: turns.slice(1).map((i, k) => ({key: k + 2 === turns.length ? 'dH' : k % 2 ? `I${(k + 1) / 2}` : `T${k / 2 + 1}`, dim: 'energy' as const, sym: k + 2 === turns.length ? 'ΔH' : k % 2 ? `I${(k + 1) / 2}` : `T${k / 2 + 1}`, at: at(c.pts[i])})), refine: undefined}];
  }
  const growth = rise ? make('growth', {X: 20, Y: 1000}) : null;
  return [...(c.poly && !hump ? [motion] : []), ...(energy ? [energy] : []), ...(growth && !c.poly ? [growth] : []), ...(c.poly && !hump ? [] : [motion]), ...(growth && c.poly ? [growth] : [])];
}
