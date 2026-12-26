/** Nhiều điện tích, nhiều lực đồng quy: bao nhiêu cũng được, đặt đúng chỗ đã vẽ. */
import type {InkGrip} from '../chalkHold';
import {around, slide} from './grips';
import {boxOf, dist, insidePoly, mid, minus, type Pt} from './ink';
import {P, boxPts, ringPts, type Found} from './mech';
import {arrowsOf, signed, type Subj} from './more';
import {wrap} from './optics';
import {clamp, gapTo, leftover, round, type Look} from './shapes';

/** từ ba điện tích trở lên, kèm điểm M nếu có chấm */
/** nắn hình vẽ tay về hình đều: khoảng cách gần bằng 1; √2; √3; 2; 3 lần cạnh ngắn nhất thì lấy đúng bằng */
export function regular(ps: Pt[]): Pt[] {
  const all = ps.flatMap((p, i) => ps.slice(i + 1).map((q) => dist(p, q)));
  const small = all.filter((d) => d < 1.1 * Math.min(...all));
  const unit = small.reduce((s, d) => s + d, 0) / small.length;
  const want = (d: number) => [1, Math.SQRT2, 1.5, Math.sqrt(3), 2, Math.sqrt(5), 3].map((k) => k * unit).find((v) => Math.abs(v - d) < 0.05 * v) ?? d;
  const goal = ps.map((p) => ps.map((q) => want(dist(p, q))));
  const out = ps.map((p) => ({...p}));
  for (let k = 0; k < 400; k++)
    out.forEach((p, i) => out.forEach((q, j) => {
      if (i >= j) return;
      const d = dist(p, q);
      const m = (0.25 * (d - goal[i][j])) / d;
      const [dx, dy] = [(q.x - p.x) * m, (q.y - p.y) * m];
      Object.assign(p, {x: p.x + dx, y: p.y + dy});
      Object.assign(q, {x: q.x - dx, y: q.y - dy});
    }));
  return out;
}
export function field(L: Look, subject: Subj): Found | null {
  if (subject === 'MATH' || subject === 'BIOLOGY' || subject === 'CHEMISTRY') return null;
  const {span, tol, D, loops} = L;
  const q = signed(L).sort((p, r) => p.b.c.x - r.b.c.x || p.b.c.y - r.b.c.y);
  if (q.length < 3 || q.length > 8) return null;
  const sizes = q.map((v) => v.b.size);
  if (Math.max(...sizes) > 2 * Math.min(...sizes)) return null;
  const pair = q.flatMap((v, i) => q.slice(i + 1).map((w) => dist(v.b.c, w.b.c)));
  const near = Math.min(...pair);
  if (near < 1.3 * Math.max(...sizes)) return null;
  const used = new Set(q.flatMap((v) => [...v.b.strokes, ...v.ids]));
  const edge = (p: Pt) => Math.min(...q.map((v) => (insidePoly(p, v.b.pts) ? 0 : gapTo(p, v.b))));
  arrowsOf(L, used, 0.05).filter((a) => edge(a.a) < 2.5 * tol).forEach((a) => a.strokes.forEach((i) => used.add(i)));
  D.forEach((ps, i) => {
    if (!used.has(i) && edge(ps[0]) < 2 * tol && edge(ps[ps.length - 1]) < 2 * tol && boxOf(ps).size > 0.1 * span) used.add(i);
  });
  // hình tam giác, hình vuông nối các điện tích vẽ một nét khép kín
  loops.filter((b) => b.size > near * 0.7 && b.corners && b.corners.every((c) => edge(c) < 2.5 * tol)).forEach((b) => b.strokes.forEach((i) => used.add(i)));
  if (leftover(L, used).big.length) return null;
  const num: Record<string, number> = {d: 10};
  q.forEach((v, i) => (num[`q${i + 1}`] = 3 * v.s));
  const dot = D.map((ps, i) => ({i, b: boxOf(ps)})).filter((v) => !used.has(v.i) && v.b.size < 0.03 * span).sort((a, b) => b.b.size - a.b.size)[0];
  const at = regular(q.map((v) => v.b.c)).map((p) => [Number(p.x.toFixed(4)), Number(p.y.toFixed(4))]);
  // cùng phép phóng hình như fieldScene (khung 420×232, mỗi ô 20) để điểm M đi đúng theo tay
  const wide = (k: 0 | 1) => Math.max(1, Math.max(...at.map((p) => p[k])) - Math.min(...at.map((p) => p[k])));
  const cells = Math.min(420 / wide(0), 232 / wide(1), 2.6) / 20;
  return {
    label: `${q.length} điện tích`, sure: true, used,
    grips: () => [
      // kéo lên xuống đổi điện tích (cả thang −10…10 µC trong 200 đơn vị); chạm vào thì xem lực lên chính nó
      ...q.map((v, i): InkGrip => ({name: `điện tích q${i + 1}`, box: around([v.b.c], v.b.size / 2), move: (to, from, was) => ({[`q${i + 1}`]: Number(was[`q${i + 1}`]) + (from.y - to.y) * 0.1, on: String(i)})})),
      ...(dot ? [{name: 'điểm M', box: around([dot.b.c], 16), move: (to, from, was) => ({mx: Number(was.mx) + (to.x - from.x) * cells, my: Number(was.my) + (to.y - from.y) * cells})} as InkGrip] : []),
    ],
    fig: {kind: 'field', num, at, ...(dot ? {probe: [Math.round(dot.b.c.x), Math.round(dot.b.c.y)]} : {})},
    slots: [...q.map((v, i) => ({key: `q${i + 1}`, dim: 'none' as const, sym: `q${i + 1}`, at: v.b.c})), ...['a', 'd', 'r'].map((sym) => ({key: 'd', dim: 'length' as const, sym, at: mid(q[0].b.c, q[1].b.c)}))],
    tidy: q.flatMap((v) => {
      const k = 0.24 * v.b.size;
      const {c} = v.b;
      return [ringPts(c, (v.b.ob.w + v.b.ob.h) / 4), [P(c.x - k, c.y), P(c.x + k, c.y)], ...(v.s > 0 ? [[P(c.x, c.y - k), P(c.x, c.y + k)]] : [])];
    }),
  };
}

/** từ ba lực trở lên cùng đặt vào một điểm hay một vật */
export function manyForces(L: Look, subject: Subj): Found | null {
  if (subject && subject !== 'PHYSICS') return null;
  const {span, tol, loops} = L;
  const bodies = loops.filter((b) => b.size < 0.45 * span && b.kind !== 'triangle' && b.ob.fill > 0.5).sort((p, q) => q.size - p.size);
  const arrows = arrowsOf(L, new Set(bodies.flatMap((b) => b.strokes)), 0.12);
  if (arrows.length < 3 || arrows.length > 8) return null;
  const own = bodies.find((b) => arrows.every((a) => insidePoly(a.a, b.pts) || gapTo(a.a, b) < 1.8 * tol));
  const mean = P(arrows.reduce((s, a) => s + a.a.x, 0) / arrows.length, arrows.reduce((s, a) => s + a.a.y, 0) / arrows.length);
  const O = own ? own.c : mean;
  if (!own && arrows.some((a) => dist(a.a, O) > 2.2 * tol)) return null;
  // mọi lực phải hướng ra khỏi vật, giá đi qua (gần) tâm: không thì vật còn quay, không cộng như chất điểm được
  const dir = arrows.map((a) => minus(a.b, a.a));
  const arm = (i: number) => Math.abs((O.x - arrows[i].a.x) * dir[i].y - (O.y - arrows[i].a.y) * dir[i].x) / arrows[i].len;
  if (own && arrows.some((_, i) => arm(i) > 0.4 * own.size)) return null;
  const deg = (v: Pt) => round((Math.atan2(-v.y, v.x) * 180) / Math.PI, 5);
  const an = dir.map(deg);
  // hai trục toạ độ và một véctơ: chưa có vật thì không coi là ba lực
  if (!own && an.some((a) => Math.abs(a) < 6) && an.some((a) => Math.abs(a - 90) < 6)) return null;
  const used = new Set([...arrows.flatMap((a) => a.strokes), ...(own?.strokes ?? [])]);
  bodies.filter((b) => b !== own && dist(b.c, O) < 1.5 * tol + b.size).forEach((b) => b.strokes.forEach((i) => used.add(i)));
  if (leftover(L, used).big.length) return null;
  const order = arrows.map((_, i) => i).sort((i, j) => an[i] - an[j]);
  const top = Math.max(...arrows.map((a) => a.len));
  const num: Record<string, number> = {};
  order.forEach((i, k) => {
    num[`F${k + 1}`] = clamp(round((10 * arrows[i].len) / top, 0.5), 0.5, 20);
    num[`a${k + 1}`] = an[i];
  });
  const from = own ? own.c : O;
  return {
    label: `${arrows.length} lực đồng quy`, sure: arrows.length > 3 || !!own || subject === 'PHYSICS', used, fig: {kind: 'sum', num, n: arrows.length, box: own?.kind === 'box'},
    slots: order.map((i, k) => ({key: `F${k + 1}`, dim: 'force' as const, sym: `F${k + 1}`, at: arrows[i].b})),
    grips: () => order.map((i, k): InkGrip => {
      const [a, unit] = [arrows[i], top / 10]; // cùng thang lúc đọc: mũi dài nhất là 10 N
      const [F, dirKey] = [`F${k + 1}`, `a${k + 1}`];
      return {
        name: `lực ${F}`, box: around([mid(a.a, a.b), a.b], 12),
        move: (to, from, was) => {
          const t = (Number(was[dirKey]) * Math.PI) / 180;
          const r = Number(was[F]) * unit;
          const [x, y] = [r * Math.cos(t) + to.x - from.x, -r * Math.sin(t) + to.y - from.y];
          let angle = Number(was[dirKey]) + wrap((Math.atan2(-y, x) * 180) / Math.PI - Number(was[dirKey]));
          if (Math.abs(angle) > 180) angle -= 360 * Math.sign(angle);
          return {[F]: Math.hypot(x, y) / unit, [dirKey]: angle};
        },
      };
    }),
    // lực ghi P, N, Fms…: lấy đúng tên đứng cạnh ngọn
    refine: (f, notes) => {
      const names = order.map((i, k) => {
        const t = notes.map((n) => ({n, d: dist(n.c, arrows[i].b)})).filter((q) => q.d < 0.2 * span).sort((p, q) => p.d - q.d)[0]?.n.text.replace(/\\(?:vec|overrightarrow|text|mathrm)|[{}\\$\s_]/g, '').split('=')[0] ?? '';
        return /^(P|N|T\d?|Q|Fms|Fk|Fđh|Fc|F[A-Z]?\d?)$/.test(t) ? t : `F${k + 1}`;
      });
      return new Set(names).size === names.length ? {...f, names} : f;
    },
    tidy: [
      ...(own ? [own.kind === 'box' ? boxPts(own.x0, own.y0, own.x1, own.y1) : ringPts(own.c, (own.ob.w + own.ob.h) / 4)] : [ringPts(from, 6)]),
      ...arrows.flatMap((a) => {
        const [ux, uy] = [(a.b.x - a.a.x) / a.len, (a.b.y - a.a.y) / a.len];
        const [s, w] = [Math.max(12, 0.13 * a.len), Math.max(7, 0.08 * a.len)];
        return [[a.a, a.b], [P(a.b.x - ux * s - uy * w, a.b.y - uy * s + ux * w), a.b, P(a.b.x - ux * s + uy * w, a.b.y - uy * s - ux * w)]];
      }),
    ],
  };
}
