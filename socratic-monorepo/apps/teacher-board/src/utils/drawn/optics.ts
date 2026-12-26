/** Hình quang học vẽ tay → số liệu: thấu kính với vật sáng AB, tia phản xạ trên gương phẳng, tia khúc xạ qua mặt phân cách. */
import type {InkGrip} from '../chalkHold';
import {boxOf, dist, mid, minus, project, type Pt} from './ink';
import {arm, around, slide} from './grips';
import {P, hatchPts, type Found} from './mech';
import {clamp, endsOf, hatchOf, headsAt, leftover, round, toSeg, topDown, type Look, type Seg} from './shapes';

/** mũi tên ở đầu p của đoạn s (nét rời hay vẽ liền): >0 mũi chĩa ra ngoài, <0 mũi chĩa vào trong, 0 không có */
export function tipAt(L: Look, s: Seg, p: Pt, used: Set<number>): {strokes: number[]; dir: number} {
  const inner = dist(p, s.a) < dist(p, s.b) ? s.b : s.a;
  const h = headsAt(L, p, inner, new Set([...used, s.i]));
  if (h.strokes.length) return {strokes: h.strokes, dir: Math.sign(h.out)};
  const d = minus(inner, p);
  const len = Math.hypot(d.x, d.y) || 1;
  const own = L.segs.filter((q) => q.i === s.i && q !== s && q.len < 0.4 * s.len && Math.min(dist(q.a, p), dist(q.b, p)) < 0.8 * L.tol);
  if (!own.length) return {strokes: [], dir: 0};
  const out = own.reduce((k, q) => k + ((mid(q.a, q.b).x - p.x) * d.x + (mid(q.a, q.b).y - p.y) * d.y) / len, 0);
  return {strokes: [], dir: Math.sign(out)};
}
/** đầu mũi tên hai cánh gọn */
export const headPts = (p: Pt, u: Pt, s = 12): Pt[] => [P(p.x - u.x * s - u.y * s * 0.6, p.y - u.y * s + u.x * s * 0.6), p, P(p.x - u.x * s + u.y * s * 0.6, p.y - u.y * s - u.x * s * 0.6)];
/** trục: đoạn ngang dài; vẽ một nét gần thẳng */
export const longFlat = (L: Look, min: number, tilt = 9) => L.segs.filter((s) => s.tilt < tilt && s.len > min * L.span).sort((p, q) => q.len - p.len);

/** một kính trên trục: chỗ cắt trục, chiều cao, loại, các nét đã dùng */
export interface OnAxis {x: number; h: number; sign: 1 | -1; strokes: number[]}
/** mọi thấu kính cắt trục: nét đứng có mũi tên hai đầu, hoặc vòng dẹt */
export function glassesOn(L: Look, axis: Seg): OnAxis[] {
  const {span, loops, segs} = L;
  const yAt = (x: number) => axis.a.y + ((axis.b.y - axis.a.y) * (x - axis.a.x)) / (axis.b.x - axis.a.x || 1);
  const [ax0, ax1] = [Math.min(axis.a.x, axis.b.x), Math.max(axis.a.x, axis.b.x)];
  const glasses: OnAxis[] = [];
  for (const s of segs) {
    if (s.tilt < 77 || s.len < 0.16 * span) continue;
    const [t, d] = topDown(s);
    const x = mid(t, d).x;
    const y = yAt(x);
    if (x < ax0 || x > ax1 || Math.min(y - t.y, d.y - y) < 0.24 * s.len) continue;
    const own = new Set([axis.i]);
    const [a, b] = [tipAt(L, s, t, own), tipAt(L, s, d, own)];
    if (!a.dir || !b.dir || a.dir !== b.dir) continue;
    glasses.push({x, h: s.len, sign: a.dir > 0 ? 1 : -1, strokes: [s.i, ...a.strokes, ...b.strokes]});
  }
  for (const b of loops) {
    const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
    const y = yAt(b.c.x);
    if (b.strokes.includes(axis.i) || h < 0.16 * span || h < 1.7 * w || Math.min(y - b.y0, b.y1 - y) < 0.24 * h || b.c.x < ax0 || b.c.x > ax1) continue;
    // rìa mỏng, giữa dày: hội tụ; rìa dày, giữa mỏng: phân kì
    const wide = (f0: number, f1: number) => {
      // đo từng lát mỏng: vòng vẽ nghiêng không làm phần rìa trông dày thêm
      const cuts = Array.from({length: 4}, (_, k) => b.pts.filter((p) => p.y > b.y0 + (f0 + ((f1 - f0) * k) / 4) * h && p.y < b.y0 + (f0 + ((f1 - f0) * (k + 1)) / 4) * h).map((p) => p.x)).filter((xs) => xs.length > 1).map((xs) => Math.max(...xs) - Math.min(...xs));
      return cuts.length ? cuts.reduce((q, v) => q + v, 0) / cuts.length : 0;
    };
    const [m, e] = [wide(0.4, 0.6), Math.max(wide(0.04, 0.2), wide(0.8, 0.96))];
    if (m > 1.15 * e || e > 1.15 * m) glasses.push({x: b.c.x, h, sign: m > e ? 1 : -1, strokes: b.strokes});
  }
  return glasses;
}

export function lens(L: Look): Found | null {
  const {span, tol, segs} = L;
  for (const axis of longFlat(L, 0.5).slice(0, 3)) {
    const yAt = (x: number) => axis.a.y + ((axis.b.y - axis.a.y) * (x - axis.a.x)) / (axis.b.x - axis.a.x || 1);
    const [ax0, ax1] = [Math.min(axis.a.x, axis.b.x), Math.max(axis.a.x, axis.b.x)];
    const glasses = glassesOn(L, axis);
    for (const g of glasses.sort((p, q) => q.h - p.h)) {
      const used = new Set([axis.i, ...g.strokes]);
      [axis.a, axis.b].forEach((p) => tipAt(L, axis, p, used).strokes.forEach((i) => used.add(i)));
      const things = segs.flatMap((s) => {
        if (used.has(s.i) || s.tilt < 74 || s.len < 0.05 * span || s.len > 0.6 * span) return [];
        const ends = endsOf(s);
        const foot = ends.find((p) => Math.abs(p.y - yAt(p.x)) < 1.1 * tol);
        const tip = ends.find((p) => p !== foot);
        if (!foot || !tip || Math.abs(foot.x - g.x) < 1.5 * tol || Math.abs(tip.y - yAt(tip.x)) < 0.7 * s.len) return [];
        const h = tipAt(L, s, tip, used);
        return h.dir > 0 ? [{s, foot, tip, h}] : [];
      });
      const left = things.filter((q) => q.foot.x < g.x);
      // ảnh thường đã vẽ sẵn: vật đứng bên trái; cả hai cùng bên trái (ảnh ảo) thì ảnh của kính hội tụ lớn hơn, của kính phân kì nhỏ hơn
      const pool = left.length ? left : things;
      const obj = pool.sort((p, q) => (q.s.len - p.s.len) * g.sign * -1)[0];
      if (!obj) continue;
      things.forEach((q) => [q.s.i, ...q.h.strokes].forEach((i) => used.add(i)));
      const side = Math.sign(g.x - obj.foot.x) || 1;
      const dpx = Math.abs(g.x - obj.foot.x);
      const marks = L.D.map((ps, i) => ({i, b: boxOf(ps)})).filter(({i, b}) => !used.has(i) && b.size < 0.06 * span && Math.abs(b.c.y - yAt(b.c.x)) < 0.45 * tol && Math.abs(b.c.x - g.x) > 0.1 * dpx).map((q) => ({...q, r: Math.abs(q.b.c.x - g.x)}));
      const pair = marks.filter((q) => marks.some((k) => k !== q && Math.sign(k.b.c.x - g.x) !== Math.sign(q.b.c.x - g.x) && Math.abs(k.r - q.r) < 0.14 * q.r + 4)).sort((p, q) => p.r - q.r)[0];
      const fpx = pair?.r ?? marks.sort((p, q) => p.r - q.r)[0]?.r;
      marks.forEach((q) => used.add(q.i));
      // các tia sáng đã vẽ: mô hình dựng lại cho đúng
      const rest = leftover(L, used).big;
      const rays = rest.filter((i) => {
        const own = segs.filter((s) => s.i === i);
        return own.length > 0 && own.length <= 4 && own.some((s) => Math.min(dist(s.a, obj.tip), dist(s.b, obj.tip)) < 2 * tol || Math.min(Math.abs(s.a.x - g.x), Math.abs(s.b.x - g.x)) < 1.6 * tol || (Math.min(s.a.x, s.b.x) < g.x && Math.max(s.a.x, s.b.x) > g.x));
      });
      if (rays.length < rest.length) continue;
      rays.forEach((i) => {
        used.add(i);
        segs.filter((s) => s.i === i).forEach((s) => endsOf(s).forEach((p) => headsAt(L, p, mid(s.a, s.b), used).strokes.forEach((k) => used.add(k))));
      });
      const cm = 30 / dpx;
      const d = 30;
      const f = fpx ? clamp(round(fpx * cm, 1), 4, 60) : 20;
      const up = obj.tip.y < obj.foot.y ? 1 : -1;
      const h = clamp(round(obj.s.len * cm, 0.5), 1, 15);
      const y = yAt(g.x);
      const q = 1 / (g.sign / f - 1 / d);
      const X = (s: number) => g.x + (side * s) / cm;
      const Y = (v: number) => y - (up * v) / cm;
      const hi = (-q * h) / d;
      const tidy: Pt[][] = [[P(ax0, y), P(ax1, y)], [P(g.x, y - g.h / 2), P(g.x, y + g.h / 2)], headPts(P(g.x, y - g.h / 2), P(0, -g.sign)), headPts(P(g.x, y + g.h / 2), P(0, g.sign)), [P(X(-d), y), P(X(-d), Y(h))], headPts(P(X(-d), Y(h)), P(0, -up)), ...[-f, f].map((s) => [P(X(s), y - 6), P(X(s), y + 6)])];
      if (rays.length && Math.abs(q) < 200) {
        tidy.push([P(X(-d), Y(h)), P(g.x, Y(h)), P(X(q > 0 ? q : 0.9 * d), Y(q > 0 ? hi : h + ((hi - h) * 0.9 * d) / q))], [P(X(-d), Y(h)), P(X(q > 0 ? q : 0.9 * d), Y(q > 0 ? hi : (-h * 0.9 * d) / d))], [P(X(q), y), P(X(q), Y(hi))], headPts(P(X(q), Y(hi)), P(0, -up * Math.sign(hi))));
      }
      return {
        label: g.sign > 0 ? 'Thấu kính hội tụ' : 'Thấu kính phân kì', sure: true, used, tidy,
        hold: (p, v) => ((side * (g.x - p.x)) / dpx) * v.d,
        grips: () => [
          slide('vật sáng AB', around([obj.foot, obj.tip]), 'd', P(-side, 0), cm),
          // ngọn vật đi theo tay cả hai chiều: ngang đổi d, dọc đổi chiều cao
          {name: 'ngọn vật B', box: around([obj.tip], 14), move: (to, from, was) => ({d: Number(was.d) - side * (to.x - from.x) * cm, h: Number(was.h) - up * (to.y - from.y) * cm})},
          slide('thấu kính (kéo lên: tăng tiêu cự)', around([P(g.x, y - g.h / 2), P(g.x, y + g.h / 2)]), 'f', P(0, -1), 0.2),
          // dấu ở 2F cũng đi đúng theo tay: f đổi theo tỉ lệ khoảng cách của dấu tới quang tâm
          ...marks.map((m) => slide('tiêu điểm', around([m.b.c]), 'f', P(Math.sign(m.b.c.x - g.x), 0), (cm * (fpx ?? m.r)) / m.r)),
        ],
        fig: {kind: 'lens', num: {d, f, h}, sign: g.sign, side, up},
        slots: [
          {key: 'd', dim: 'length', sym: 'd', at: P(X(-d / 2), y + 30), k: 100}, {key: 'f', dim: 'length', sym: 'f', at: P(X(f / 2), y + 30), k: 100}, {key: 'f', dim: 'length', sym: 'OF', at: P(X(f / 2), y + 30), k: 100}, {key: 'h', dim: 'length', sym: 'h', at: mid(obj.foot, obj.tip), k: 100}, {key: 'h', dim: 'length', sym: 'AB', at: mid(obj.foot, obj.tip), k: 100},
        ],
      };
    }
  }
  return null;
}

/** hiệu hai góc đưa về (−180°, 180°] */
export const wrap = (a: number) => a - 360 * Math.round(a / 360);
/** góc giữa tia OP và pháp tuyến n (độ) */
const fromNormal = (O: Pt, p: Pt, n: Pt) => {
  const v = minus(p, O);
  return (Math.acos(clamp((v.x * n.x + v.y * n.y) / (Math.hypot(v.x, v.y) || 1), -1, 1)) * 180) / Math.PI;
};
/** gạch ngắn của pháp tuyến đứt nét */
const dashesOn = (L: Look, O: Pt, n: Pt, used: Set<number>) =>
  L.D.map((_, i) => i).filter((i) => {
    if (used.has(i)) return false;
    const b = boxOf(L.D[i]);
    const v = minus(b.c, O);
    return b.size < 0.16 * L.span && Math.abs(v.x * n.y - v.y * n.x) < 0.5 * L.tol && Math.abs(v.x * n.x + v.y * n.y) < 0.6 * L.span;
  });

/** đoạn lệch ngang / dọc dưới 4° là do tay: nắn thẳng */
const level = (s: Seg): Seg => {
  const c = mid(s.a, s.b);
  if (s.tilt < 4) return {...s, a: P(s.a.x, c.y), b: P(s.b.x, c.y)};
  return s.tilt > 86 ? {...s, a: P(c.x, s.a.y), b: P(c.x, s.b.y)} : s;
};
export function mirror(L: Look): Found | null {
  const {span, tol, loops, segs} = L;
  if (loops.some((b) => b.size > 0.07 * span)) return null;
  for (const raw of segs.filter((s) => s.len > 0.35 * span)) {
    const m = level(raw);
    const hatch = hatchOf(L, m, new Set());
    if (hatch.length < 4) continue;
    const u = {x: (m.b.x - m.a.x) / m.len, y: (m.b.y - m.a.y) / m.len};
    let n = {x: -u.y, y: u.x};
    const lean = hatch.reduce((s, i) => s + (boxOf(L.D[i]).c.x - m.a.x) * n.x + (boxOf(L.D[i]).c.y - m.a.y) * n.y, 0);
    if (lean > 0) n = {x: -n.x, y: -n.y}; // n hướng về phía trước gương
    const used = new Set([m.i, ...hatch]);
    const rays = segs.filter((s) => s !== raw && !used.has(s.i) && s.len > 0.16 * span).flatMap((s) => {
      const [O, far] = endsOf(s).sort((p, q) => toSeg(p, m) - toSeg(q, m));
      const v = minus(far, O);
      return toSeg(O, m) < 1.4 * tol && v.x * n.x + v.y * n.y > 0.1 * span ? [{s, O, far, a: fromNormal(O, far, n), t: v.x * u.x + v.y * u.y}] : [];
    });
    const real = rays.filter((r) => r.a > 6);
    if (!real.length || real.length > 2 || (real.length === 2 && dist(real[0].O, real[1].O) > 2.4 * tol)) continue;
    // tia tới: tia có mũi tên hướng về gương hoặc tia vẽ bên trái
    const inc = real.sort((p, q) => p.far.x - q.far.x || p.far.y - q.far.y)[0];
    rays.forEach((r) => {
      used.add(r.s.i);
      L.D.forEach((ps, i) => {
        if (!used.has(i) && boxOf(ps).size < 0.09 * span && toSeg(boxOf(ps).c, r.s) < 0.6 * tol) used.add(i);
      });
    });
    dashesOn(L, inc.O, n, used).forEach((i) => used.add(i));
    if (leftover(L, used).big.length) continue;
    const i0 = clamp(Math.round(inc.a), 5, 85);
    const O = project(inc.O, m.a, m.b).q;
    const dir = Math.sign(inc.t) || -1;
    // chiều của tia tới theo trục (nᵧ, −nₓ), không phụ thuộc nét gương vẽ từ đầu nào
    const flip = Math.sign(u.x * n.y - u.y * n.x) || 1;
    const R = Math.max(...real.map((r) => r.s.len));
    const at = (a: number, r: number) => P(O.x + (u.x * Math.sin(a) + n.x * Math.cos(a)) * r, O.y + (u.y * Math.sin(a) + n.y * Math.cos(a)) * r);
    const [A, B] = [at((dir * i0 * Math.PI) / 180, R), at((-dir * i0 * Math.PI) / 180, R)];
    const lampAngle = (p: Pt) => (dir * Math.atan2((p.x - O.x) * u.x + (p.y - O.y) * u.y, (p.x - O.x) * n.x + (p.y - O.y) * n.y) * 180) / Math.PI;
    const turnBy = (name: string, box: InkGrip['box'], key: string, sign: 1 | -1): InkGrip => ({
      name, box, move: (to, from, was) => {
        // cầm sát trục quay (giữa gương) thì góc nhảy lung tung: coi như cầm vào một cán dài 120 px, đưa tay dọc gương là quay
        const s = 120 * (1 - arm(from, O)) * (Math.sign((from.x - O.x) * n.x + (from.y - O.y) * n.y) || 1);
        const at0 = (p: {x: number; y: number}) => lampAngle(P(p.x + n.x * s, p.y + n.y * s));
        return {[key]: Number(was[key]) + sign * wrap(at0(to) - at0(from))};
      },
    });
    return {
      label: 'Tia sáng trên gương phẳng', sure: true, used,
      hold: lampAngle,
      grips: () => [
        turnBy('tia tới', around([inc.O, inc.far]), 'i', 1),
        ...real.filter((r) => r !== inc).map((r) => turnBy('tia phản xạ', around([r.O, r.far]), 'i', -1)),
        // gương quay thêm m thì mép gương đi ngược chiều góc đo từ pháp tuyến về phía đèn
        turnBy('gương', around([m.a, m.b]), 'm', -1),
      ],
      fig: {kind: 'mirror', num: {i: i0}, phi: Math.round((Math.atan2(n.y, n.x) * 180) / Math.PI), dir: dir * flip, both: real.length === 2},
      slots: [{key: 'i', dim: 'angle', sym: 'i', at: O}],
      tidy: [[m.a, m.b], ...hatchPts(m.a, m.b, u.x * n.y - u.y * n.x > 0 ? 1 : -1), [A, O, B], [O, at(0, 0.75 * R)]],
    };
  }
  return null;
}

export function refraction(L: Look): Found | null {
  const {span, tol, loops, segs} = L;
  if (loops.some((b) => b.size > 0.12 * span)) return null;
  for (const m of longFlat(L, 0.4)) {
    if (hatchOf(L, m, new Set()).length > 3) continue;
    const rays = segs.filter((s) => s.i !== m.i && s.len > 0.16 * span).flatMap((s) => {
      const [O, far] = endsOf(s).sort((p, q) => toSeg(p, m) - toSeg(q, m));
      const v = minus(far, O);
      const a = (Math.atan2(Math.abs(v.x), Math.abs(v.y)) * 180) / Math.PI;
      return toSeg(O, m) < 1.4 * tol && Math.abs(v.y) > 0.08 * span ? [{s, O, far, a, up: v.y < 0, side: Math.sign(v.x)}] : [];
    });
    const tops = rays.filter((r) => r.up && r.a > 7);
    const lows = rays.filter((r) => !r.up && r.a > 3);
    for (const inc of tops)
      for (const ref of lows) {
        if (dist(inc.O, ref.O) > 2.4 * tol || inc.side === ref.side) continue;
        const O = project(mid(inc.O, ref.O), m.a, m.b).q;
        const used = new Set([m.i, inc.s.i, ref.s.i]);
        // pháp tuyến liền nét hoặc đứt nét, tia phản xạ (nếu có), mũi tên giữa tia
        const normal = segs.filter((s) => !used.has(s.i) && s.tilt > 82 && Math.abs(mid(s.a, s.b).x - O.x) < 1.2 * tol && s.len > 0.16 * span);
        normal.forEach((s) => used.add(s.i));
        const dash = dashesOn(L, O, {x: 0, y: 1}, used);
        dash.forEach((i) => used.add(i));
        tops.filter((r) => r !== inc && dist(r.O, O) < 2.4 * tol && Math.abs(r.a - inc.a) < 12).forEach((r) => used.add(r.s.i));
        let heads = 0;
        for (const r of [inc, ref])
          L.D.forEach((ps, i) => {
            if (used.has(i) || boxOf(ps).size > 0.09 * span || toSeg(boxOf(ps).c, r.s) > 0.6 * tol) return;
            used.add(i);
            heads++;
          });
        // hệ trục tọa độ có mũi tên ở đầu trục, không phải mặt phân cách
        const right = m.a.x > m.b.x ? m.a : m.b;
        if (tipAt(L, m, right, used).dir > 0) continue;
        const marked = normal.length > 0 || dash.length > 2;
        if ((!marked && !heads) || leftover(L, used).big.length) continue;
        const [i0, r0] = [clamp(Math.round(inc.a), 5, 85), clamp(ref.a, 3, 85)];
        const k = Math.sin((i0 * Math.PI) / 180) / Math.sin((r0 * Math.PI) / 180);
        const straight = Math.abs(inc.a - ref.a) < 3;
        const n1 = straight || k >= 1 ? 1 : clamp(round(1 / k, 0.05), 1, 2.5);
        const n2 = straight ? 1.5 : k >= 1 ? clamp(round(k, 0.05), 1, 2.5) : 1;
        const sr = (n1 * Math.sin((i0 * Math.PI) / 180)) / n2;
        const r = sr < 1 ? Math.asin(sr) : Math.PI / 2;
        const a = (i0 * Math.PI) / 180;
        const fromUp = (p: Pt) => (inc.side * Math.atan2(p.x - O.x, O.y - p.y) * 180) / Math.PI;
        const fromDown = (p: Pt) => (-inc.side * Math.atan2(p.x - O.x, p.y - O.y) * 180) / Math.PI;
        const [left, edge] = [Math.min(m.a.x, m.b.x), Math.max(m.a.x, m.b.x)];
        return {
          label: 'Khúc xạ ánh sáng', sure: marked && !straight, used,
          hold: fromUp,
          grips: () => [
            {name: 'tia tới', box: around([inc.O, inc.far]), move: (to, from, was) => ({i: Number(was.i) + wrap(fromUp(to) - fromUp(from))})},
            // cầm tia khúc xạ: tia theo tay, chiết suất môi trường dưới đổi đúng theo định luật khúc xạ
            {name: 'tia khúc xạ', box: around([ref.O, ref.far]), move: (to, from, was) => {
              const top = Number(was.n1) * Math.sin((Number(was.i) * Math.PI) / 180);
              const s = top / Number(was.n2);
              // phản xạ toàn phần, hoặc tia tới vuông góc: không có tia để bẻ, tay đang ở trong môi trường dưới
              if (top < 0.02 || s >= 1) return {n2: clamp(Number(was.n2) + (from.y - to.y) * 0.0075, 1, 2.5)};
              const next = clamp((Math.asin(s) * 180) / Math.PI + wrap(fromDown(to) - fromDown(from)), 3, 89);
              return {n2: top / Math.sin((next * Math.PI) / 180)};
            }},
            slide('môi trường trên', around([P(left, O.y - inc.s.len), P(edge, O.y)], 0), 'n1', P(0, -1), 0.0075),
            slide('môi trường dưới', around([P(left, O.y), P(edge, O.y + ref.s.len)], 0), 'n2', P(0, -1), 0.0075),
          ],
          fig: {kind: 'refraction', num: {i: i0, n1, n2}, side: inc.side},
          slots: [{key: 'i', dim: 'angle', sym: 'i', at: P(O.x + inc.side * 20, O.y - 40)}, {key: 'n1', dim: 'none', sym: 'n1', at: P(m.b.x, m.b.y - 40)}, {key: 'n2', dim: 'none', sym: 'n2', at: P(m.b.x, m.b.y + 40)}, {key: 'n2', dim: 'none', sym: 'n', at: P(m.b.x, m.b.y + 40)}],
          tidy: [[P(m.a.x, O.y), P(m.b.x, O.y)], [P(O.x + inc.side * Math.sin(a) * inc.s.len, O.y - Math.cos(a) * inc.s.len), O], [O, P(O.x - inc.side * Math.sin(r) * ref.s.len, O.y + Math.cos(r) * ref.s.len)], [P(O.x, O.y - 0.7 * inc.s.len), P(O.x, O.y + 0.7 * ref.s.len)]],
        };
      }
  }
  return null;
}
