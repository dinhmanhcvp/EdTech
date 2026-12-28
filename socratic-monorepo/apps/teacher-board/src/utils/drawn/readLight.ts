/** Hình quang học ghép tự do: nhiều kính, gương trên một trục; tia sáng qua khối trong suốt và gương đặt bất kì. */
import type {InkGrip} from '../chalkHold';
import {around, slide, swing} from './grips';
import {boxOf, dist, lenOf, mid, minus, roundOf, type Pt} from './ink';
import {trace, type Glass, type Piece, type Plate, type XY} from './light';
import {P, hatchPts, type Found} from './mech';
import {glassesOn, headPts, longFlat, tipAt, wrap} from './optics';
import {clamp, endsOf, hatchOf, leftover, round, toSeg, topDown, type Blob, type Look, type Seg, type Slot} from './shapes';

const unit = (v: Pt): XY => {
  const l = Math.hypot(v.x, v.y) || 1;
  return [v.x / l, v.y / l];
};

// ------------------------------------------------------------------ quang hệ trên trục
interface Item {x: number; h: number; piece: Piece; strokes: number[]; arc?: {c: Pt; r: number}; back?: 1 | -1}

/** gương cắt trục: nét đứng thẳng hoặc cong đều, có gạch chéo ở lưng */
function mirrorsOn(L: Look, axis: Seg, used: Set<number>): Item[] {
  const yAt = (x: number) => axis.a.y + ((axis.b.y - axis.a.y) * (x - axis.a.x)) / (axis.b.x - axis.a.x || 1);
  return L.D.flatMap((ps, i): Item[] => {
    if (used.has(i) || i === axis.i || ps.length < 8) return [];
    const b = boxOf(ps);
    const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
    if (h < 0.2 * L.span || w > 0.55 * h || Math.min(yAt(b.c.x) - b.y0, b.y1 - yAt(b.c.x)) < 0.22 * h || dist(ps[0], ps[ps.length - 1]) < 0.8 * h) return [];
    const fit = roundOf(ps);
    const bent = w > 0.09 * h && fit.off < 0.035 && fit.r < 3 * h;
    if (!bent && L.segs.filter((s) => s.i === i && s.len > 0.85 * h && s.tilt > 78).length !== 1) return [];
    // gạch chéo bám vào nét
    const marks = L.D.map((_, k) => k).filter((k) => {
      if (k === i || used.has(k)) return false;
      const q = boxOf(L.D[k]);
      return q.size < 0.12 * L.span && q.size > 0.01 * L.span && Math.min(...[L.D[k][0], L.D[k][L.D[k].length - 1]].map((e) => Math.min(...ps.map((p) => dist(p, e))))) < 0.8 * L.tol;
    });
    // đầu mũi tên của thấu kính chỉ nằm ở hai đầu nét; gạch lưng gương rải cả đoạn giữa
    if (marks.length < 4 || marks.filter((k) => Math.abs(boxOf(L.D[k]).c.y - b.c.y) < 0.3 * h).length < 2) return [];
    const near = (y: number) => ps.reduce((m, p) => (Math.abs(p.y - y) < Math.abs(m.y - y) ? p : m)).x;
    const lean = marks.reduce((s, k) => s + boxOf(L.D[k]).c.x - near(boxOf(L.D[k]).c.y), 0);
    const back = lean > 0 ? 1 : -1;
    const y = yAt(b.c.x);
    const sign = !bent ? 0 : Math.sign(fit.c.x - near(y)) === -back ? 1 : -1;
    return [{x: near(y), h, piece: {t: 'mirror', sign}, strokes: [i, ...marks], back}];
  });
}

export function bench(L: Look): Found | null {
  const {span, tol, segs} = L;
  for (const axis of longFlat(L, 0.5).slice(0, 3)) {
    const yAt = (x: number) => axis.a.y + ((axis.b.y - axis.a.y) * (x - axis.a.x)) / (axis.b.x - axis.a.x || 1);
    const [ax0, ax1] = [Math.min(axis.a.x, axis.b.x), Math.max(axis.a.x, axis.b.x)];
    const mirrors = mirrorsOn(L, axis, new Set([axis.i]));
    const items: Item[] = [];
    for (const g of glassesOn(L, axis).sort((p, q) => q.strokes.length - p.strokes.length)) if (![...items, ...mirrors].some((q) => Math.abs(q.x - g.x) < 0.8 * tol || q.strokes.some((i) => g.strokes.includes(i)))) items.push({x: g.x, h: g.h, piece: {t: 'lens', sign: g.sign}, strokes: g.strokes});
    const used = new Set([axis.i, ...items.flatMap((q) => q.strokes)]);
    if (mirrors.length > 1 || (!mirrors.length && items.length < 2)) continue;
    items.push(...mirrors);
    if (items.length < 2 && !(items[0].piece.t === 'mirror' && items[0].piece.sign)) continue;
    if (items.length > 4) continue;
    items.flatMap((q) => q.strokes).forEach((i) => used.add(i));
    [axis.a, axis.b].forEach((p) => tipAt(L, axis, p, used).strokes.forEach((i) => used.add(i)));
    const things = segs.flatMap((s) => {
      if (used.has(s.i) || s.tilt < 74 || s.len < 0.035 * span || s.len > 0.6 * span) return [];
      const foot = endsOf(s).find((p) => Math.abs(p.y - yAt(p.x)) < 1.1 * tol);
      const tip = endsOf(s).find((p) => p !== foot);
      if (!foot || !tip || items.some((q) => Math.abs(foot.x - q.x) < 0.8 * tol) || Math.abs(tip.y - yAt(tip.x)) < 0.6 * s.len) return [];
      const h = tipAt(L, s, tip, used);
      return h.dir > 0 ? [{s, foot, tip, h}] : [];
    });
    const mirror = items.find((q) => q.piece.t === 'mirror');
    // ánh sáng đi về phía mặt gương; không có gương thì từ vật ở ngoài cùng, ưu tiên bên trái
    const [x0, x1] = [Math.min(...items.map((q) => q.x)), Math.max(...items.map((q) => q.x))];
    const side: 1 | -1 = mirror ? mirror.back! : things.some((q) => q.foot.x < x0) ? 1 : -1;
    if (mirror && mirror.x !== (side > 0 ? x1 : x0)) continue;
    const first = side > 0 ? x0 : x1;
    const outside = things.filter((q) => side * (first - q.foot.x) > 0).sort((p, q) => side * (p.foot.x - q.foot.x));
    if (!outside.length) continue;
    // vật là mũi tên có tia sáng rời khỏi ngọn; không vẽ tia thì là mũi tên xa kính nhất ở phía tia tới
    const lit = outside.find((q) => segs.some((s) => !used.has(s.i) && s.i !== q.s.i && s.len > 0.12 * span && Math.min(dist(s.a, q.tip), dist(s.b, q.tip)) < 1.5 * tol));
    const obj = lit ?? outside[0];
    things.forEach((q) => [q.s.i, ...q.h.strokes].forEach((i) => used.add(i)));
    const row = items.sort((p, q) => side * (p.x - q.x));
    const dpx = Math.abs(row[0].x - obj.foot.x);
    const cm = 30 / dpx;
    // tiêu điểm: cặp dấu nhỏ trên trục đối xứng qua kính; gương chỉ cần một dấu phía trước
    const marks = L.D.map((ps, i) => ({i, b: boxOf(ps)})).filter(({i, b}) => !used.has(i) && b.size < 0.06 * span && Math.abs(b.c.y - yAt(b.c.x)) < 0.45 * tol);
    const num: Record<string, number> = {d: 30, h: clamp(round(obj.s.len * cm, 0.5), 1, 15)};
    const foci: {i: number; m: (typeof marks)[number]}[] = [];
    row.forEach((q, i) => {
      if (i) num[`a${i}`] = Math.max(1, round(Math.abs(q.x - row[i - 1].x) * cm, 1));
      if (!q.piece.sign) return;
      const r = marks.map((m) => ({m, s: Math.sign(m.b.c.x - q.x), r: Math.abs(m.b.c.x - q.x)})).filter((m) => m.r > 0.1 * dpx).sort((a, b) => a.r - b.r);
      const pair = q.piece.t === 'mirror' ? r.find((m) => m.s === -side * q.piece.sign) : r.find((m) => r.some((k) => k.s !== m.s && Math.abs(k.r - m.r) < 0.12 * m.r + 4));
      num[`f${i + 1}`] = clamp(round((pair?.r ?? 20 / cm) * cm, 1), 2, 80);
      if (pair) r.filter((m) => Math.abs(m.r - pair.r) < 0.12 * pair.r + 4).forEach((m) => foci.push({i, m: m.m}));
    });
    marks.forEach((m) => used.add(m.i));
    const rest = leftover(L, used).big;
    const rays = rest.filter((i) => {
      const own = segs.filter((s) => s.i === i);
      return own.length > 0 && own.length <= 8 && own.some((s) => Math.min(dist(s.a, obj.tip), dist(s.b, obj.tip)) < 2 * tol || row.some((q) => Math.min(Math.abs(s.a.x - q.x), Math.abs(s.b.x - q.x)) < 1.8 * tol || (Math.min(s.a.x, s.b.x) < q.x && Math.max(s.a.x, s.b.x) > q.x)));
    });
    if (rays.length < rest.length) continue;
    rays.forEach((i) => used.add(i));
    L.D.forEach((ps, i) => !used.has(i) && boxOf(ps).size < 0.08 * span && segs.some((s) => rays.includes(s.i) && toSeg(boxOf(ps).c, s) < 0.5 * tol) && used.add(i));
    const up = obj.tip.y < obj.foot.y ? 1 : -1;
    const y = mid(axis.a, axis.b).y;
    const X = (z: number) => row[0].x + (side * z) / cm;
    const xs = row.map((_, i) => X(row.slice(0, i).reduce((s, _q, k) => s + num[`a${k + 1}`], 0)));
    const tidy: Pt[][] = [[P(ax0, y), P(ax1, y)], [P(X(-30), y), P(X(-30), y - (up * num.h) / cm)], headPts(P(X(-30), y - (up * num.h) / cm), P(0, -up))];
    row.forEach((q, i) => {
      const x = xs[i];
      if (q.piece.t === 'lens') tidy.push([P(x, y - q.h / 2), P(x, y + q.h / 2)], headPts(P(x, y - q.h / 2), P(0, -q.piece.sign)), headPts(P(x, y + q.h / 2), P(0, q.piece.sign)), ...[-1, 1].map((s) => [P(x + (s * num[`f${i + 1}`]) / cm, y - 6), P(x + (s * num[`f${i + 1}`]) / cm, y + 6)]));
      else {
        const arc = mirrorPts(P(x, y), q.h, side, q.piece.sign);
        tidy.push(arc, ...Array.from({length: 7}, (_, k) => arc[Math.round(((k + 0.5) * (arc.length - 1)) / 7)]).map((p) => [p, P(p.x + side * 12, p.y - 9)]));
        if (q.piece.sign) tidy.push([P(x - (side * q.piece.sign * num[`f${i + 1}`]) / cm, y - 6), P(x - (side * q.piece.sign * num[`f${i + 1}`]) / cm, y + 6)]);
      }
    });
    const slots: Slot[] = [{key: 'd', dim: 'length', sym: 'd', at: P(X(-15), y + 30), k: 100}, {key: 'd', dim: 'length', sym: 'd1', at: P(X(-15), y + 30), k: 100}, {key: 'h', dim: 'length', sym: 'AB', at: mid(obj.foot, obj.tip), k: 100}, {key: 'h', dim: 'length', sym: 'h', at: mid(obj.foot, obj.tip), k: 100}];
    row.forEach((q, i) => {
      if (q.piece.sign) slots.push({key: `f${i + 1}`, dim: 'length', sym: `f${i + 1}`, at: P(xs[i], y - q.h / 2 - 16), k: 100}, ...(row.filter((z) => z.piece.sign).length === 1 ? [{key: `f${i + 1}`, dim: 'length', sym: 'f', at: P(xs[i], y - q.h / 2 - 16), k: 100} as Slot] : []));
      if (i) for (const sym of row.length === 2 ? ['a', 'l', `a${i}`] : [`a${i}`]) slots.push({key: `a${i}`, dim: 'length', sym, at: P((xs[i] + xs[i - 1]) / 2, y + 30), k: 100});
    });
    return {
      label: row.length === 1 ? (row[0].piece.sign > 0 ? 'Gương cầu lõm' : 'Gương cầu lồi') : 'Quang hệ', sure: true, used, tidy, slots,
      hold: (p, v) => ((side * (row[0].x - p.x)) / dpx) * v.d,
      grips: () => [
        slide('vật sáng AB', around([obj.foot, obj.tip]), 'd', P(-side, 0), cm),
        {name: 'ngọn vật B', box: around([obj.tip], 14), move: (to, from, was) => ({d: Number(was.d) - side * (to.x - from.x) * cm, h: Number(was.h) - up * (to.y - from.y) * cm})},
        ...row.flatMap((q, i): InkGrip[] => {
          const name = q.piece.t === 'lens' ? `thấu kính ${i + 1}` : 'gương';
          const [before, after] = [i ? `a${i}` : 'd', i + 1 < row.length ? `a${i + 1}` : ''];
          const top = P(q.x, y - q.h / 2);
          return [
            // dời một kính: khoảng cách phía trước dài ra bao nhiêu thì phía sau ngắn lại bấy nhiêu, các phần tử khác đứng yên
            {name, box: around([top, P(q.x, y + q.h / 2)]), move: (to, from, was) => {
              const dz = Math.min(side * (to.x - from.x) * cm, after ? Number(was[after]) - Math.ceil(num[after] / 8) : Infinity);
              return {[before]: Number(was[before]) + dz, ...(after ? {[after]: Number(was[after]) - dz} : {})};
            }},
            ...(q.piece.sign ? [slide(`đầu trên ${name} (kéo lên: tăng tiêu cự)`, around([top], 14), `f${i + 1}`, P(0, -1), 0.2)] : []),
          ];
        }),
        ...foci.map(({i, m}) => slide('tiêu điểm', around([m.b.c]), `f${i + 1}`, P(Math.sign(m.b.c.x - row[i].x), 0), cm)),
      ],
      fig: {kind: 'bench', num, pieces: row.map((q) => q.piece), side, up},
    };
  }
  return null;
}
/** mặt gương cao h, tâm mặt tại p; gương lõm cong ôm về phía tia tới */
export const mirrorPts = (p: Pt, h: number, side: 1 | -1, sign: number): Pt[] => {
  const s = sign * 0.16 * h;
  return Array.from({length: 25}, (_, i) => {
    const v = (i / 24) * 2 - 1;
    return P(p.x - side * s * v * v, p.y + (v * h) / 2);
  });
};

// ------------------------------------------------------------------ tia qua khối trong suốt và gương
/** hướng lệch ngang, dọc dưới 6° là do tay */
const straight = (u: XY): XY => (Math.abs(u[1]) < 0.105 ? [Math.sign(u[0]), 0] : Math.abs(u[0]) < 0.105 ? [0, Math.sign(u[1])] : u);
/** khối vẽ lệch tay → hình chữ nhật thật, tam giác 60–60–60, 45–45–90, 30–60–90 nếu gần đúng */
function neat(v: Pt[]): Pt[] {
  const n = v.length;
  const angle = (i: number) => {
    const [a, b] = [unit(minus(v[(i + 1) % n], v[i])), unit(minus(v[(i + n - 1) % n], v[i]))];
    return (Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)) * 180) / Math.PI;
  };
  if (n === 4) {
    if (v.some((_, i) => Math.abs(angle(i) - 90) > 14)) return v;
    const c = mid(mid(v[0], v[2]), mid(v[1], v[3]));
    const u = straight(unit(P(v[1].x - v[0].x + v[2].x - v[3].x, v[1].y - v[0].y + v[2].y - v[3].y)));
    const [w, h] = [(dist(v[0], v[1]) + dist(v[2], v[3])) / 4, (dist(v[1], v[2]) + dist(v[3], v[0])) / 4];
    const s = Math.sign((v[2].x - v[1].x) * -u[1] + (v[2].y - v[1].y) * u[0]) || 1;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => P(c.x + u[0] * w * p - u[1] * h * q * s, c.y + u[1] * w * p + u[0] * h * q * s));
  }
  // cạnh đáy: cạnh nằm ngang nhất
  const lean = (i: number) => Math.abs(unit(minus(v[(i + 1) % 3], v[i]))[1]);
  const k = [0, 1, 2].reduce((m, i) => (lean(i) < lean(m) ? i : m));
  const [a, b] = [v[k], v[(k + 1) % 3]];
  const own = [angle(k), angle((k + 1) % 3)];
  const known = [[60, 60], [45, 45], [45, 90], [90, 45], [30, 60], [60, 30], [30, 90], [90, 30], [60, 90], [90, 60]].find(([p, q]) => Math.abs(p - own[0]) < 5 && Math.abs(q - own[1]) < 5 && Math.abs(p + q - own[0] - own[1]) < 6) ?? own;
  const u = straight(unit(minus(b, a)));
  const [L, m] = [dist(a, b), mid(a, b)];
  const [A, B] = [P(m.x - (u[0] * L) / 2, m.y - (u[1] * L) / 2), P(m.x + (u[0] * L) / 2, m.y + (u[1] * L) / 2)];
  const top = v[(k + 2) % 3];
  const s = Math.sign((top.x - a.x) * -u[1] + (top.y - a.y) * u[0]) || 1;
  const [p, q] = known.map((d) => (d * Math.PI) / 180);
  const l = (L * Math.sin(q)) / Math.sin(p + q);
  const out = [...v];
  out[k] = A;
  out[(k + 1) % 3] = B;
  out[(k + 2) % 3] = P(A.x + l * (u[0] * Math.cos(p) - u[1] * Math.sin(p) * s), A.y + l * (u[1] * Math.cos(p) + u[0] * Math.sin(p) * s));
  return out;
}
const near = (p: Pt, g: Pt[]) => Math.min(...g.map((a, i) => toSeg(p, {a, b: g[(i + 1) % g.length]} as Seg)));
const inPoly = (p: Pt, g: Pt[]) => g.reduce((c, a, i) => {
  const b = g[(i + 1) % g.length];
  return a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x ? !c : c;
}, false);

/** nửa hình tròn: một dây cung thẳng dài và phần còn lại cách đều trung điểm dây */
function halfDisc(b: Blob): {pts: Pt[]; c: Pt; r: number} | null {
  let [a, e, best] = [b.pts[0], b.pts[0], 0];
  const q = b.pts.filter((_, i) => i % 3 === 0);
  for (const p of q) for (const t of q) if (dist(p, t) > best) [a, e, best] = [p, t, dist(p, t)];
  const [c, r] = [mid(a, e), best / 2];
  const n = {x: -(e.y - a.y) / best, y: (e.x - a.x) / best};
  const v = b.pts.map((p) => ({d: (p.x - c.x) * n.x + (p.y - c.y) * n.y, r: dist(p, c)}));
  const s = Math.sign(v.reduce((k, z) => k + z.d, 0));
  const round = v.filter((z) => s * z.d > 0.18 * r);
  if (v.some((z) => s * z.d < -0.14 * r) || round.length < 0.35 * v.length || round.some((z) => Math.abs(z.r - r) > 0.16 * r) || Math.max(...v.map((z) => s * z.d)) < 0.82 * r) return null;
  const u = straight(unit(minus(e, c)));
  const a0 = Math.atan2(u[1], u[0]);
  return {c, r, pts: Array.from({length: 41}, (_, i) => P(c.x + r * Math.cos(a0 + (s * i * Math.PI) / 40), c.y + r * Math.sin(a0 + (s * i * Math.PI) / 40)))};
}

/** chiều mũi tên trên một đoạn: +1 từ a tới b, −1 ngược lại, 0 không có; kèm các nét mũi */
function headOn(L: Look, s: Seg, used: Set<number>): {dir: number; strokes: number[]} {
  const u = unit(minus(s.b, s.a));
  const at = (p: Pt) => ({t: (p.x - s.a.x) * u[0] + (p.y - s.a.y) * u[1], v: Math.abs((p.x - s.a.x) * u[1] - (p.y - s.a.y) * u[0])});
  const small = L.D.map((_, i) => i).filter((i) => {
    if (i === s.i || used.has(i)) return false;
    const b = boxOf(L.D[i]);
    const c = at(b.c);
    return b.size < 0.1 * L.span && b.size > 0.012 * L.span && c.v < 0.8 * L.tol && c.t > -0.4 * L.tol && c.t < s.len + 0.6 * L.tol && L.D[i].some((p) => at(p).v < 0.35 * L.tol) && Math.max(...L.D[i].map((p) => at(p).v)) > 3;
  });
  const own = L.segs.filter((q) => q.i === s.i && q !== s && q.len < 0.12 * L.span).flatMap((q) => [q.a, mid(q.a, q.b), q.b]).map(at).filter((q) => q.v < 1.2 * L.tol && q.t > -L.tol && q.t < s.len + L.tol);
  const pts = [...small.flatMap((i) => L.D[i].map(at)), ...own];
  if (pts.length < 3) return {dir: 0, strokes: small};
  // gần ngọn thì sát thân, về phía đuôi thì xòe ra
  const m = (k: 't' | 'v') => pts.reduce((a, q) => a + q[k], 0) / pts.length;
  const [mt, mv] = [m('t'), m('v')];
  const cov = pts.reduce((a, q) => a + (q.t - mt) * (q.v - mv), 0);
  const dev = Math.sqrt(pts.reduce((a, q) => a + (q.t - mt) ** 2, 0) * pts.reduce((a, q) => a + (q.v - mv) ** 2, 0)) || 1;
  return {dir: Math.abs(cov / dev) < 0.2 ? 0 : -Math.sign(cov), strokes: small};
}

export function path(L: Look): Found | null {
  const {span, tol, loops, segs} = L;
  const used = new Set<number>();
  const glass: Glass[] = [];
  const shape: string[] = [];
  let loose = false;
  for (const b of [...loops].sort((p, q) => q.size - p.size)) {
    if (b.size < 0.16 * span) {
      if (b.size > 0.09 * span) return null; // còn một vòng cỡ vừa: đây là hình khác
      continue;
    }
    if (b.strokes.some((i) => used.has(i))) continue;
    // vòng do các tia, trục cắt nhau tạo ra: nét còn chòi dài ra ngoài vòng
    if (b.strokes.reduce((q, i) => q + lenOf(L.D[i]), 0) > 1.3 * lenOf([...b.pts, b.pts[0]])) return null;
    // cạnh khối phải bắt đầu và kết thúc ở góc; nét dừng giữa chừng thì hỏi lại chứ không tự mở
    if (b.strokes.length > 1 && b.corners.length && b.strokes.some((i) => [L.D[i][0], L.D[i][L.D[i].length - 1]].some((p) => Math.min(...b.corners.map((c) => dist(p, c))) > 0.13 * b.size))) loose = true;
    const half = halfDisc(b);
    if (half) (glass.push({pts: half.pts.map((p): XY => [p.x, p.y]), arc: {c: [half.c.x, half.c.y], r: half.r}}), shape.push('half'));
    else if (b.kind === 'triangle' || b.corners.length === 3) (glass.push({pts: neat(b.corners).map((p): XY => [p.x, p.y])}), shape.push('tri'));
    else if (b.corners.length === 4 && b.ob.fill > 0.5) (glass.push({pts: neat(b.corners).map((p): XY => [p.x, p.y])}), shape.push('box'));
    else return null;
    b.strokes.forEach((i) => used.add(i));
  }
  const plates: Plate[] = [];
  for (const s of [...segs].filter((q) => q.len > 0.2 * span && !used.has(q.i)).sort((p, q) => q.len - p.len)) {
    if (used.has(s.i)) continue;
    const marks = hatchOf(L, s, used).filter((i) => boxOf(L.D[i]).size < 0.08 * span);
    if (marks.length < 5) continue;
    const u = straight(unit(minus(s.b, s.a)));
    const m = mid(s.a, s.b);
    // gạch vẽ chòi qua mặt gương một chút: đầu xa hơn mới cho biết lưng ở phía nào
    const lean = marks.map((i) => {
      const [p, q] = [L.D[i][0], L.D[i][L.D[i].length - 1]].map((e) => (e.x - s.a.x) * u[1] - (e.y - s.a.y) * u[0]);
      return Math.sign(p + q);
    });
    const sum = lean.reduce((a, b) => a + b, 0);
    // gạch vẽ không rõ phía: các tia sáng nằm trước mặt gương
    const rays = segs.filter((q) => q.i !== s.i && q.len > 0.2 * span && !marks.includes(q.i)).map((q) => mid(q.a, q.b)).reduce((a, c) => a + Math.sign((c.x - s.a.x) * u[1] - (c.y - s.a.y) * u[0]), 0);
    const k = Math.abs(sum) > 0.4 * marks.length ? -Math.sign(sum) : Math.sign(rays);
    if (!k) continue;
    plates.push({a: [m.x - (u[0] * s.len) / 2, m.y - (u[1] * s.len) / 2], b: [m.x + (u[0] * s.len) / 2, m.y + (u[1] * s.len) / 2], n: [u[1] * k, -u[0] * k]});
    [s.i, ...marks].forEach((i) => used.add(i));
  }
  // bản mặt song song hay vẽ bằng hai đường thẳng song song, không khép hai đầu
  if (!glass.length && !plates.length) {
    const long = segs.filter((s) => s.len > 0.4 * span && s.whole).sort((p, q) => q.len - p.len);
    const [s, t] = long;
    if (!t || Math.abs(s.tilt - t.tilt) > 5 || t.len < 0.7 * s.len) return null;
    const flip = dist(s.a, t.a) > dist(s.a, t.b);
    const [c, e] = flip ? [t.b, t.a] : [t.a, t.b];
    const gap = toSeg(mid(t.a, t.b), s);
    if (gap < 0.12 * span || gap > 0.7 * s.len) return null;
    glass.push({pts: neat([s.a, s.b, e, c]).map((p): XY => [p.x, p.y])});
    shape.push('box');
    [s.i, t.i].forEach((i) => used.add(i));
  }
  if (!glass.length && plates.length < 2) return null;
  // hai khối kính không chồng lên nhau được: cây thông, hình trang trí
  if (glass.some((g, i) => glass.some((h, j) => i !== j && g.pts.some((q) => inPoly(P(...q), h.pts.map((r) => P(...r))))))) return null;
  const outline = [...glass.map((g) => g.pts.map((p) => P(...p))), ...plates.map((m) => [P(...m.a), P(...m.b)])];
  const gap = (p: Pt) => Math.min(...outline.map((g) => near(p, g)));
  const inside = (p: Pt) => glass.some((g) => inPoly(p, g.pts.map((q) => P(...q))));
  const free = segs.filter((s) => !used.has(s.i) && s.len > 0.1 * span);
  let best: {s: Seg; from: Pt; to: Pt; strokes: number[]; score: number} | null = null;
  for (const s of free) {
    const h = headOn(L, s, used);
    // mũi vẽ lệch, không rõ chiều: tia ngoài chạm mặt là tia tới
    const [from, to] = (h.dir || gap(s.a) - gap(s.b)) > 0 ? [s.a, s.b] : [s.b, s.a];
    if ((!h.dir && !h.strokes.length) || gap(to) > 2.2 * tol || gap(from) < 0.07 * span || inside(from)) continue;
    // rõ mũi tên hơn, rồi tới tia vẽ bên trái
    const score = (h.dir ? 0 : 0.4 * span) + from.x;
    if (best && best.score <= score) continue;
    best = {s, from, to, strokes: h.strokes, score};
  }
  if (!best) return null;
  const inc = best;
  used.add(inc.s.i);
  inc.strokes.forEach((i) => used.add(i));
  const across = free.filter((s) => s !== inc.s && inside(mid(s.a, s.b)) && gap(s.a) < tol && gap(s.b) < tol);
  // hai vạch vuông góc chia hộp thành ô: bảng, không phải khối thủy tinh
  if (across.some((s) => s.tilt < 10) && across.some((s) => s.tilt > 80) && shape[0] === 'box') return null;
  // đường xuyên suốt khối mà không gãy ở mặt nào: trục hoặc hình khác
  if (free.some((s) => s !== inc.s && s.len > 0.5 * span && gap(s.a) > 2.2 * tol && gap(s.b) > 2.2 * tol && !inside(s.a) && !inside(s.b) && inside(mid(s.a, s.b)))) return null;
  const drawnInside = free.some((s) => s !== inc.s && inside(mid(s.a, s.b)) && Math.min(dist(s.a, inc.to), dist(s.b, inc.to)) < 1.5 * tol && Math.abs(s.tilt - 45) < 43);
  // các nét còn lại phải là phần sau của tia, pháp tuyến, đường kéo dài
  for (const s of free) {
    if (used.has(s.i)) continue;
    if (Math.min(gap(s.a), gap(s.b)) < 1.6 * tol || inside(mid(s.a, s.b)) || toSeg(s.a, inc.s) < tol || toSeg(s.b, inc.s) < tol) {
      headOn(L, s, used).strokes.forEach((i) => used.add(i));
      used.add(s.i);
    }
  }
  if (leftover(L, used).big.length) return null;
  L.D.forEach((ps, i) => {
    // pháp tuyến, đường kéo dài vẽ đứt nét
    if (!used.has(i) && boxOf(ps).size < 0.07 * span && boxOf(ps).size > 0.02 * span && dist(ps[0], ps[ps.length - 1]) > 0.93 * boxOf(ps).size && gap(boxOf(ps).c) < 0.25 * span && ps.length > 2 && segs.some((s) => s.i === i && s.whole) && L.D.some((qs, k) => k !== i && !used.has(k) && Math.abs(boxOf(qs).size - boxOf(ps).size) < 0.03 * span && dist(boxOf(qs).c, boxOf(ps).c) < 0.12 * span)) used.add(i);
  });
  const u = unit(minus(inc.to, inc.from));
  const S: XY = [inc.from.x, inc.from.y];
  const n0 = 1.5;
  const t = trace(glass, plates, S, u, n0);
  if (!t.hits.length) return null;
  const h = t.hits[0];
  // bán trụ: tia nhắm vào tâm thì góc đáng xét là ở mặt phẳng
  const arc = h.kind === 'refract' ? glass[h.item].arc : undefined;
  const aim = arc && Math.abs((arc.c[0] - S[0]) * u[1] - (arc.c[1] - S[1]) * u[0]) < 0.22 * arc.r && Math.abs(Math.hypot(h.at[0] - arc.c[0], h.at[1] - arc.c[1]) - arc.r) < 0.05 * arc.r ? arc.c : null;
  const at: XY = aim ?? h.at;
  let n: XY = h.n;
  if (aim) {
    const g = glass[h.item].pts;
    const e = unit(P(g[g.length - 1][0] - g[0][0], g[g.length - 1][1] - g[0][1]));
    n = [e[1], -e[0]];
    if (n[0] * (S[0] - at[0]) + n[1] * (S[1] - at[1]) < 0) n = [-n[0], -n[1]];
  }
  const v: XY = aim ? unit(P(S[0] - at[0], S[1] - at[1])) : [-u[0], -u[1]];
  const seen = clamp(Math.round((Math.acos(clamp(v[0] * n[0] + v[1] * n[1], -1, 1)) * 180) / Math.PI), 0, 85);
  const i0 = seen < 3 ? 0 : seen; // vẽ gần vuông góc với mặt là muốn vuông góc
  const side = v[0] * -n[1] + v[1] * n[0] < 0 ? -1 : 1;
  const R = Math.hypot(S[0] - at[0], S[1] - at[1]);
  const num: Record<string, number> = {i: i0};
  if (glass.length) num.n = n0;
  const slots: Slot[] = [{key: 'i', dim: 'angle', sym: 'i', at: P(...at)}, {key: 'i', dim: 'angle', sym: 'i1', at: P(...at)}];
  if (glass.length) slots.push({key: 'n', dim: 'none', sym: 'n', at: P(...at)});
  const fig: Found['fig'] = {kind: 'path', num, glass, plates, shape, at, n, side, R};
  if (glass.length === 1 && !plates.length && !aim) {
    const g = glass[0].pts;
    if (shape[0] === 'tri') {
      // đỉnh chiết quang: đỉnh chung của mặt vào và mặt tia tới tiếp theo
      const e2 = t.hits[1]?.edge ?? (h.edge + 1) % 3;
      const top = (h.edge + 1) % 3 === e2 ? e2 : h.edge;
      const [p, q, r] = [g[top], g[(top + 1) % 3], g[(top + 2) % 3]];
      const ang = (a: XY, b: XY) => (Math.acos(clamp(((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (Math.hypot(a[0] - p[0], a[1] - p[1]) * Math.hypot(b[0] - p[0], b[1] - p[1])), -1, 1)) * 180) / Math.PI;
      num.A = Math.round(ang(q, r));
      // đỉnh thứ ba quay quanh đỉnh chiết quang khi đổi A; mặt tia tới đứng yên
      Object.assign(fig, {top, move: e2 === top ? (top + 1) % 3 : (top + 2) % 3});
      slots.push({key: 'A', dim: 'angle', sym: 'A', at: P(...p)});
    } else if (shape[0] === 'box') {
      const o = (h.edge + 2) % 4;
      const px = Math.abs((mid(P(...g[o]), P(...g[(o + 1) % 4])).x - h.at[0]) * h.n[0] + (mid(P(...g[o]), P(...g[(o + 1) % 4])).y - h.at[1]) * h.n[1]);
      num.e = 4;
      Object.assign(fig, {far: o, px});
      slots.push({key: 'e', dim: 'length', sym: 'e', at: mid(P(...g[o]), P(...g[(o + 1) % 4])), k: 100}, {key: 'e', dim: 'length', sym: 'd', at: mid(P(...g[o]), P(...g[(o + 1) % 4])), k: 100});
    }
  }
  if (!glass.length && plates.length === 2) {
    // hai gương chung mép: góc giữa hai mặt sáng
    const [m, k] = h.item === 0 ? [plates[0], plates[1]] : [plates[1], plates[0]];
    const c = [m.a, m.b].flatMap((a) => [k.a, k.b].map((b) => ({a, b, d: Math.hypot(a[0] - b[0], a[1] - b[1])}))).sort((p, q) => p.d - q.d)[0];
    if (c.d < 0.12 * span) {
      const e1 = unit(P((c.a === m.a ? m.b : m.a)[0] - c.a[0], (c.a === m.a ? m.b : m.a)[1] - c.a[1]));
      const e2 = unit(P((c.b === k.a ? k.b : k.a)[0] - c.b[0], (c.b === k.a ? k.b : k.a)[1] - c.b[1]));
      num.al = clamp(Math.round((Math.acos(clamp(e1[0] * e2[0] + e1[1] * e2[1], -1, 1)) * 180) / Math.PI), 10, 170);
      Object.assign(fig, {hinge: c.a, turn: plates.indexOf(k)});
      slots.push({key: 'al', dim: 'angle', sym: 'α', at: P(...c.a)}, {key: 'al', dim: 'angle', sym: 'a', at: P(...c.a)});
    }
  }
  const tidy: Pt[][] = [];
  glass.forEach((g) => tidy.push([...g.pts, g.pts[0]].map((p) => P(...p))));
  plates.forEach((m) => {
    const d = (m.b[0] - m.a[0]) * m.n[1] - (m.b[1] - m.a[1]) * m.n[0];
    tidy.push([P(...m.a), P(...m.b)], ...hatchPts(P(...m.a), P(...m.b), d > 0 ? 1 : -1));
  });
  const legs: [XY, XY][] = t.hits.map((q, i): [XY, XY] => [i ? t.hits[i - 1].at : S, q.at]);
  if (!t.blocked) legs.push([t.end, [t.end[0] + t.dir[0] * Math.min(R, 0.4 * span), t.end[1] + t.dir[1] * Math.min(R, 0.4 * span)]]);
  legs.forEach(([a, b], i) => {
    const w = unit(P(b[0] - a[0], b[1] - a[1]));
    tidy.push([P(...a), P(...b)]);
    if (!i || i === legs.length - 1) tidy.push(headPts(P(a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55), P(...w)));
  });
  const label = !glass.length ? 'Tia sáng giữa các gương' : glass.length > 1 || plates.length ? 'Đường đi của tia sáng' : shape[0] === 'tri' ? 'Tia sáng qua lăng kính' : shape[0] === 'half' ? 'Tia sáng qua khối bán trụ' : 'Tia sáng qua bản mặt song song';
  // một mũi tên chạm hộp vuông cũng có thể là lực đẩy vật
  // tam giác quá nhọn thường do các đường khác cắt nhau tạo ra
  const thin = shape[0] === 'tri' && num.A !== undefined && glass[0].pts.some((p, i) => {
    const [a, b] = [1, 2].map((k) => glass[0].pts[(i + k) % 3]).map((e) => unit(P(e[0] - p[0], e[1] - p[1])));
    return a[0] * b[0] + a[1] * b[1] > 0.883;
  });
  const sure = !loose && !thin && (shape[0] !== 'box' || drawnInside || glass.length > 1);
  const lampAngle = (p: Pt) => (side * Math.atan2((p.x - at[0]) * -n[1] + (p.y - at[1]) * n[0], (p.x - at[0]) * n[0] + (p.y - at[1]) * n[1]) * 180) / Math.PI;
  return {
    label, sure, used, slots, tidy, fig,
    hold: (p) => clamp(lampAngle(p), 0, 85),
    grips: () => {
      const out: InkGrip[] = [{name: 'tia tới', box: around([inc.from, inc.to]), move: (to, from, was) => ({i: Number(was.i) + wrap(lampAngle(to) - lampAngle(from))})}];
      if (num.n !== undefined) glass.forEach((g) => out.push(slide('khối trong suốt (kéo lên: tăng chiết suất)', around(g.pts.map((p) => P(...p))), 'n', P(0, -1), 0.0075)));
      if (num.A !== undefined) {
        const [o, m, other] = [fig.top, fig.move, 3 - (fig.top as number) - (fig.move as number)].map((k) => P(...glass[0].pts[k as number]));
        out.push(swing('đỉnh lăng kính', around([m], 20), 'A', o, Math.sign((other.x - o.x) * (m.y - o.y) - (other.y - o.y) * (m.x - o.x)) < 0 ? -1 : 1));
      }
      if (num.e !== undefined) {
        const [a, b] = [0, 1].map((k) => P(...glass[0].pts[((fig.far as number) + k) % 4]));
        out.push(slide('mặt ra của bản', around([a, b]), 'e', P(-h.n[0], -h.n[1]), num.e / (fig.px as number)));
      }
      if (num.al !== undefined) {
        const hinge = P(...(fig.hinge as XY));
        const far = (m: Plate) => (dist(P(...m.a), hinge) > dist(P(...m.b), hinge) ? m.a : m.b);
        const [turning, still] = [plates[fig.turn as number], plates[1 - (fig.turn as number)]];
        const end = far(still);
        const sign = Math.sign((end[0] - hinge.x) * still.n[1] - (end[1] - hinge.y) * still.n[0]) < 0 ? -1 : 1;
        out.push(swing('gương quay được', around([P(...turning.a), P(...turning.b)]), 'al', hinge, sign));
      }
      return out;
    },
  };
}
