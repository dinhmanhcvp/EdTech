/**
 * Đọc hệ cơ học ghép bất kì từ nét vẽ: vật, mặt đỡ (bàn, dốc, sàn), trần, tường, ròng rọc, dây, lò xo, mũi tên lực.
 * Không so với mẫu có sẵn: nhận từng thứ, xem đầu dây nào nối vào đâu, rồi viết ra ràng buộc cho `rig.ts` giải.
 */
import type {InkGrip} from '../chalkHold';
import {around, slide, swing} from './grips';
import {boxOf, coilOf, dist, lenOf, mid, minus, project, type Pt} from './ink';
import {P, boxPts, hatchPts, ringPts, type Found} from './mech';
import {freedom, type Link, type Mover, type Push, type Rig, type Rope} from './rig';
import {bends, clamp, gapTo, headsAt, hatchOf, leftover, round, tiltOf, topDown, toSeg, type Blob, type Look, type Seg, type Slot} from './shapes';

/** một đầu dây, lò xo hay một chỗ dây vòng qua ròng rọc */
export type Node = {t: 'fix' | 'hand'; x: number; y: number} | {t: 'body' | 'knot'; i: number; x: number; y: number} | {t: 'wheel'; i: number; side: 1 | -1} | {t: 'axle'; i: number; x: number; y: number};
export interface RigFig {
  rig: Rig;
  bodies: {x: number; y: number; w: number; h: number; round: boolean}[];
  wheels: {x: number; y: number; r: number; /** ròng rọc động: đi theo mover này */ by: number; /** trục nối vào giá đỡ */ mount?: Pt}[];
  /** mặt đỡ từ trái sang phải; dốc: đỉnh, chân dốc và mặt đất */
  surfaces: {a: Pt; b: Pt; flat: boolean; top?: Pt; toe?: Pt; table?: number}[];
  walls: {a: Pt; b: Pt; side: 1 | -1}[];
  ropes: Node[][];
  springs: {a: Node; b: Node; turns: number}[];
  pushes: {i: number; x: number; y: number; dx: number; dy: number}[];
  /** vật cầm trên bảng */
  grab: number;
}

const perp = (u: Pt): Pt => P(u.y, -u.x);
const unit = (a: Pt, b: Pt): Pt => {
  const L = dist(a, b) || 1;
  return P((b.x - a.x) / L, (b.y - a.y) / L);
};
const dotp = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;

interface Strand {
  a: Pt;
  b: Pt;
  ink: number;
}

export function rigOf(L: Look): Found | null {
  const {span, tol, loops, D} = L;
  if (loops.length > 14) return null;
  const used = new Set<number>();
  const take = (ids: Iterable<number>) => [...ids].forEach((i) => used.add(i));

  // ---------------------------------------------------------------- vòng kín, lò xo
  const coils = D.flatMap((ps, i) => {
    const c = coilOf(ps);
    return c && dist(c.a, c.b) > 0.09 * span && !loops.some((b) => b.strokes.includes(i) && b.size < 0.12 * span) ? [{i, ...c}] : [];
  });
  if (coils.length > 4) return null;
  /** đầu lò xo có đoạn dây thẳng dẫn ra */
  const led = (c: {i: number; a: Pt; b: Pt}, e: Pt) => {
    const L = dist(c.a, c.b);
    const off = (p: Pt) => Math.abs((p.x - c.a.x) * (c.b.y - c.a.y) - (p.y - c.a.y) * (c.b.x - c.a.x)) / L;
    const near = D[c.i].filter((p) => dist(p, e) < 0.055 * L);
    return near.length > 0 && Math.max(...near.map(off)) < 0.45 * Math.max(...D[c.i].map(off));
  };
  const own = new Set(coils.map((q) => q.i));
  let shapes = loops.filter((b) => !b.strokes.some((i) => own.has(i)) && b.size > 0.035 * span);
  // trục ròng rọc, vành trong: vòng nhỏ nằm giữa vòng lớn
  const hubs = shapes.filter((b) => shapes.some((o) => o !== b && o.kind === 'circle' && b.size < 0.7 * o.size && dist(b.c, o.c) < 0.3 * o.size));
  shapes = shapes.filter((b) => !hubs.includes(b));
  const inLoop = new Set([...shapes, ...hubs].flatMap((b) => b.strokes));
  // vòng vẽ vội hay méo thành bầu dục: có đủ hai dây tiếp tuyến thì vẫn là ròng rọc
  const circles = shapes.filter((b) => (b.kind === 'circle' || ((b.kind === 'oval' || b.kind === 'blob') && b.ob.w < 1.55 * b.ob.h)) && b.size < 0.42 * span);
  const rOf = (b: Blob) => (b.ob.w + b.ob.h) / 4;

  // ---------------------------------------------------------------- trần, tường, sàn có gạch chéo
  const walls: {s: Seg; hatch: number[]}[] = [];
  const hatched = new Set<number>();
  for (const s of [...L.segs].sort((p, q) => q.len - p.len)) {
    if (own.has(s.i) || hatched.has(s.i) || walls.some((w) => w.s.i === s.i) || s.len < 0.07 * span) continue;
    const h = hatchOf(L, s, new Set([...own, ...inLoop, ...hatched])).filter((i) => boxOf(D[i]).size < 0.6 * s.len || boxOf(D[i]).size > 0.14 * span);
    const lean = h.filter((i) => boxOf(D[i]).size < 0.14 * span).map((i) => tiltOf(D[i][0], D[i][D[i].length - 1])).sort((p, q) => p - q);
    const m = lean[lean.length >> 1];
    if (lean.filter((v) => Math.abs(v - m) < 24).length < 3) continue;
    walls.push({s, hatch: h});
    h.forEach((i) => hatched.add(i));
  }

  // ---------------------------------------------------------------- các đoạn thẳng, cắt rời ở chỗ dây ôm ròng rọc
  const strands: Strand[] = [];
  D.forEach((ps, i) => {
    if (own.has(i) || inLoop.has(i) || hatched.has(i) || walls.some((w) => w.s.i === i && w.s.whole) || ps.length < 2) return;
    let run: Pt[] = [];
    const flush = () => {
      if (run.length > 1 && lenOf(run) > 0.035 * span) {
        const v = bends(run, Math.max(3, 0.05 * boxOf(run).size));
        if (v.length < 9) v.slice(1).forEach((b, k) => dist(v[k], b) > 0.03 * span && strands.push({a: v[k], b, ink: i}));
      }
      run = [];
    };
    for (const p of ps) {
      if (circles.some((c) => dist(p, c.c) < 1.1 * rOf(c))) flush();
      else run.push(p);
    }
    flush();
  });

  // ---------------------------------------------------------------- ròng rọc: ít nhất hai dây tiếp tuyến với vành
  /** đầu e của đoạn (đầu kia o) chạm vòng tròn: 1/−1 = tiếp tuyến (phía nào), 0 = chĩa vào tâm, null = không chạm */
  const touch = (e: Pt, o: Pt, b: Blob): 1 | -1 | 0 | null => {
    const r = rOf(b);
    if (dist(e, b.c) > 1.1 * r + 1.3 * tol) return null;
    const u = unit(o, e);
    const off = dotp(minus(e, b.c), perp(u)) / r;
    if (Math.abs(off) > 0.52 && Math.abs(off) < 1.5) return off > 0 ? 1 : -1;
    return Math.abs(off) <= 0.52 && dotp(minus(b.c, e), u) > -0.3 * r ? 0 : null;
  };
  const restsOn = (b: Blob, p: Pt, q: Pt) => {
    const [l, r] = p.x < q.x ? [p, q] : [q, p];
    const [u, n] = [unit(l, r), perp(unit(l, r))];
    const t = dotp(minus(b.c, l), u) / (dist(l, r) || 1);
    const lift = dotp(minus(b.c, l), n);
    // đo từ chỗ thấp nhất của vật theo phương vuông góc mặt đỡ
    const low = Math.min(...b.pts.map((z) => dotp(minus(z, l), n)));
    return lift > 0.25 * b.ob.h && t > -0.02 && t < 1.02 && low < 1.1 * tol && low > -1.3 * tol && lift < 0.45 * span;
  };
  /** đường có vật đặt lên (mặt bàn, sàn, dốc) và chân bàn nối vào nó: đi sát ròng rọc nhưng không phải dây */
  const seats = strands.filter((s) => tiltOf(s.a, s.b) < 78 && shapes.some((b) => restsOn(b, s.a, s.b) && dist(s.a, s.b) > 1.3 * b.ob.w && Math.min(gapTo(s.a, b), gapTo(s.b, b)) > 0.05 * b.size));
  const legs = strands.filter((s) => !seats.includes(s) && seats.some((q) => [q.a, q.b].some((e) => dist(e, topDown(s as unknown as Seg)[0]) < 1.1 * tol) && tiltOf(s.a, s.b) > 76));
  const tangents = (b: Blob) => strands.filter((s) => !seats.includes(s) && !legs.includes(s)).flatMap((s) => [{s, e: s.a, o: s.b}, {s, e: s.b, o: s.a}].filter((q) => !!touch(q.e, q.o, b)));
  const wheels = circles.filter((b) => {
    const t = tangents(b);
    return t.length === 2 && t[0].s !== t[1].s && dist(t[0].e, t[1].e) > 0.9 * rOf(b);
  });

  // ---------------------------------------------------------------- mặt đỡ và vật
  let bodies = shapes.filter((b) => !wheels.includes(b) && b.kind !== 'triangle' && b.size > 0.045 * span);
  const wedges = shapes.filter((b) => b.kind === 'triangle' && b.size > 0.22 * span);
  if (shapes.some((b) => b.kind === 'triangle' && !wedges.includes(b))) return null;
  const surfaces: (RigFig['surfaces'][number] & {ink: number[]})[] = [];
  for (const w of wedges) {
    const v = [...w.corners].sort((p, q) => p.y - q.y);
    const [top, ...base] = v;
    if (Math.abs(base[0].y - base[1].y) > 0.26 * Math.abs(base[0].x - base[1].x)) return null;
    for (const toe of base) if (tiltOf(top, toe) < 80 && bodies.some((b) => restsOn(b, top, toe) && !w.strokes.some((i) => b.strokes.includes(i)))) surfaces.push({a: top.x < toe.x ? top : toe, b: top.x < toe.x ? toe : top, flat: false, top, toe, ink: w.strokes});
    take(w.strokes);
  }
  // bàn vẽ thành hộp lớn: hộp có vật khác đặt lên, rộng hơn hẳn vật ấy
  const tables = bodies.filter((t) => t.kind === 'box' && bodies.some((b) => b !== t && b.size < 0.6 * t.size && t.x1 - t.x0 > 2.2 * (b.x1 - b.x0) && restsOn(b, P(t.x0, t.y0), P(t.x1, t.y0))) && !strands.some((s) => [[s.a, s.b], [s.b, s.a]].some(([e, o]) => gapTo(e, t) < tol && bodies.every((b) => b === t || gapTo(e, b) > gapTo(e, t)) && wheels.some((w) => !!touch(o, e, w)))));
  bodies = bodies.filter((b) => !tables.includes(b));
  tables.forEach((t) => {
    surfaces.push({a: P(t.x0, t.y0), b: P(t.x1, t.y0), flat: true, table: t.y1, ink: t.strokes});
    take(t.strokes);
  });
  if (!bodies.length || bodies.length > 5 || bodies.some((b) => b.size > 0.8 * span || b.ob.h > 0.45 * span)) return null;
  const lines: Strand[] = [...strands, ...walls.map((w) => ({a: w.s.a, b: w.s.b, ink: w.s.i}))];
  const isFloor = new Set<Strand>();
  for (const s of lines) {
    const tilt = tiltOf(s.a, s.b);
    if (tilt > 78 || dist(s.a, s.b) < 0.14 * span) continue;
    // dây nối với vật thì không phải mặt đỡ: mặt đỡ chạy dưới vật
    if (!bodies.some((b) => restsOn(b, s.a, s.b) && dist(s.a, s.b) > 1.3 * b.ob.w && Math.min(...[s.a, s.b].map((e) => gapTo(e, b))) > 0.05 * b.size)) continue;
    const [l, r] = s.a.x < s.b.x ? [s.a, s.b] : [s.b, s.a];
    const flat = tilt < 9;
    const [top, toe] = l.y < r.y ? [l, r] : [r, l];
    if (surfaces.some((q) => Math.abs(tiltOf(q.a, q.b) - tilt) < 8 && Math.min(project(l, q.a, q.b).d, project(r, q.a, q.b).d) < tol)) {
      isFloor.add(s);
      take([s.ink]);
      continue;
    }
    surfaces.push({a: l, b: r, flat, ...(flat ? {} : {top, toe}), ink: [s.ink]});
    isFloor.add(s);
    take([s.ink]);
  }
  // phần còn lại của bàn, của dốc: đoạn nối đuôi mặt đỡ, hoặc cùng nét với nó
  const frame = lines.filter((s) => !isFloor.has(s) && (legs.includes(s) || surfaces.some((q) => {
    if (q.ink.includes(s.ink) && !walls.some((w) => w.s.i === s.ink)) return true;
    const ends = q.flat ? [q.a, q.b] : [q.top!, q.toe!];
    const near = (e: Pt) => Math.min(...ends.map((z) => dist(e, z))) < 1.1 * tol;
    const tilt = tiltOf(s.a, s.b);
    return (near(s.a) || near(s.b)) && (tilt > 76 ? topDown(s as unknown as Seg)[1].y > q.a.y + tol : (tilt < 9 || Math.abs(dotp(unit(s.a, s.b), unit(q.a, q.b))) < 0.35) && !q.flat) && !wheels.some((w) => !!touch(s.a, s.b, w) || !!touch(s.b, s.a, w));
  })));
  frame.forEach((s) => take([s.ink]));
  wheels.forEach((w) => take(w.strokes));
  hubs.forEach((w) => take(w.strokes));
  bodies.forEach((b) => take(b.strokes));
  coils.forEach((q) => take([q.i]));

  // ---------------------------------------------------------------- mỗi vật tựa vào đâu
  const onOf = bodies.map((b) => surfaces.findIndex((q) => restsOn(b, q.a, q.b)));
  const overOf = bodies.map((b, i) => (onOf[i] >= 0 ? -1 : bodies.findIndex((o, j) => j !== i && b.c.y < o.y0 && Math.abs(b.y1 - o.y0) < 1.1 * tol && b.c.x > o.x0 && b.c.x < o.x1)));
  overOf.forEach((o, i) => o >= 0 && (onOf[i] = onOf[o]));

  // ---------------------------------------------------------------- đầu dây nối vào đâu
  type End = {t: 'body' | 'coil' | 'axle' | 'free' | 'fix' | 'wheel'; i: number; side?: 1 | -1};
  /** cánh mũi tên vẽ rời: nét ngắn gập ngược lại từ đầu một nét dài */
  const barb = (s: Strand) => dist(s.a, s.b) < 0.13 * span && strands.some((q) => q !== s && dist(q.a, q.b) > 1.6 * dist(s.a, s.b) && [[s.a, s.b], [s.b, s.a]].some(([e, o]) => [[q.a, q.b], [q.b, q.a]].some(([z, w]) => dist(e, z) < 0.8 * tol && dotp(unit(e, o), unit(z, w)) > 0.4 && dotp(unit(e, o), unit(z, w)) < 0.985)));
  let ropes = strands.filter((s) => !isFloor.has(s) && !frame.includes(s) && !barb(s));
  const segOf = (s: {a: Pt; b: Pt}) => ({a: s.a, b: s.b}) as Seg;
  const endOf = (s: Strand, e: Pt, o: Pt): End => {
    for (const [i, w] of wheels.entries()) {
      const k = touch(e, o, w);
      if (k) return {t: 'wheel', i, side: k};
      if (k === 0) return {t: 'axle', i};
    }
    const b = bodies.map((q, i) => ({i, d: gapTo(e, q)})).sort((p, q) => p.d - q.d)[0];
    if (b && b.d < 1.35 * tol) return {t: 'body', i: b.i};
    const c = coils.map((q, i) => ({i, d: Math.min(dist(e, q.a), dist(e, q.b))})).sort((p, q) => p.d - q.d)[0];
    if (c && c.d < 1.5 * tol) return {t: 'coil', i: c.i};
    // mũi tên chạy song song gần mặt sàn không phải là buộc vào sàn
    const into = (q: {a: Pt; b: Pt}, k: number) => toSeg(e, segOf(q)) < k * tol && (Math.abs(dotp(unit(o, e), unit(q.a, q.b))) < 0.9 || toSeg(e, segOf(q)) < 0.3 * tol);
    if (walls.some((w) => into(w.s, 1.3)) || surfaces.some((q) => into(q, 1.3)) || frame.some((f) => into(f, 1.1))) return {t: 'fix', i: -1};
    return {t: 'free', i: -1};
  };
  // trần, tường không gạch chéo: đoạn thẳng có dây, lò xo hay trục ròng rọc cắm vuông góc vào giữa thân
  const plain = ropes.filter((s) => {
    const u = unit(s.a, s.b);
    const [ea, eb] = [endOf(s, s.a, s.b), endOf(s, s.b, s.a)];
    if (ea.t !== 'free' || eb.t !== 'free' || dist(s.a, s.b) < 0.1 * span) return false;
    const tee = (e: Pt, o: Pt) => {
      const q = project(e, s.a, s.b);
      return q.d < 1.3 * tol && q.t > 0.08 && q.t < 0.92 && Math.abs(dotp(unit(o, e), u)) < 0.75;
    };
    return ropes.some((q) => q !== s && (tee(q.a, q.b) || tee(q.b, q.a))) || coils.some((q) => tee(q.a, q.b) || tee(q.b, q.a));
  });
  ropes = ropes.filter((s) => !plain.includes(s));
  plain.forEach((s) => (walls.push({s: {i: s.ink, a: s.a, b: s.b, len: dist(s.a, s.b), tilt: tiltOf(s.a, s.b), whole: true}, hatch: []}), take([s.ink])));
  walls.forEach((w) => take([w.s.i, ...w.hatch]));
  if (surfaces.length > 3) return null;

  const E = ropes.map((s) => ({s, a: endOf(s, s.a, s.b), b: endOf(s, s.b, s.a)}));
  // vạch rất ngắn không nối gì: chữ, dấu
  const live = E.filter((q) => !(q.a.t === 'free' && q.b.t === 'free'));
  if (E.some((q) => !live.includes(q) && dist(q.s.a, q.s.b) > 0.17 * span)) return null;

  // ---------------------------------------------------------------- ròng rọc gắn vào đâu
  const mounts = wheels.map((w, i) => {
    const r = rOf(w);
    let by: {t: 'fix' | 'body' | 'free'; i: number; at?: Pt} | null = null;
    live.forEach((q) => {
      if (q.a.t !== 'axle' && q.b.t !== 'axle') return;
      const [me, other, far] = q.a.t === 'axle' && q.a.i === i ? [q.a, q.b, q.s.b] : q.b.t === 'axle' && q.b.i === i ? [q.b, q.a, q.s.a] : [null, null, null];
      if (!me || !other || !far) return;
      if (other.t === 'fix' || (other.t === 'free' && far.y < w.c.y)) by = {t: 'fix', i: -1, at: far};
      else if (other.t === 'body') by ??= {t: 'body', i: other.i, at: far};
      else if (other.t === 'axle' && other.i !== i) by ??= {t: 'free', i: other.i, at: far};
      else return;
      // dây buộc vào trục ròng rọc động (nhánh của ròng rọc khác) xét ở phần dây
      take([q.s.ink]);
      q.a.i = q.b.i = -9;
    });
    if (by) return by as {t: 'fix' | 'body' | 'free'; i: number; at?: Pt};
    const near = [...surfaces.flatMap((q) => [q.a, q.b])].sort((p, q) => dist(p, w.c) - dist(q, w.c))[0];
    if (near && dist(near, w.c) < 2.1 * r + tol) return {t: 'fix' as const, i: -1, at: near};
    const wall = walls.find((q) => toSeg(w.c, q.s) < 1.5 * r + tol);
    if (wall) return {t: 'fix' as const, i: -1, at: project(w.c, wall.s.a, wall.s.b).q};
    const load = bodies.findIndex((b) => b.y0 > w.c.y && b.y0 - w.y1 < 1.4 * tol && Math.abs(b.c.x - w.c.x) < r);
    if (load >= 0) return {t: 'body' as const, i: load, at: P(w.c.x, bodies[load].y0)};
    return {t: 'free' as const, i: -1};
  });
  const links = live.filter((q) => q.a.i !== -9);

  // ---------------------------------------------------------------- mover: vật, ròng rọc động, chỗ nối lò xo
  const movers: Mover[] = bodies.map((_, i) => ({t: 'body', on: onOf[i], ...(overOf[i] >= 0 ? {over: overOf[i]} : {}), dir: 1, lo: 1e4, hi: 1e4}));
  /** ròng rọc động chưa thấy vật treo trực tiếp: tự nó là một mover (treo thêm ròng rọc, dây khác) */
  const wheelBy = mounts.map((q, i) => {
    if (q.t === 'body') return q.i;
    if (q.t === 'fix') return -1;
    // hai dây đều đi xuống mà không có giá: người vẽ quên giá, coi như cố định
    const up = tangents(wheels[i]).filter((z) => z.o.y < wheels[i].c.y).length;
    if (!up && !links.some((z) => [z.a, z.b].some((e) => e.t === 'axle' && e.i === i))) return -1;
    movers.push({t: 'wheel', on: -1, dir: 1, lo: 1e4, hi: 1e4});
    return movers.length - 1;
  });
  movers.forEach((m, i) => {
    if (i < bodies.length && m.on >= 0 && !surfaces[m.on].flat) m.dir = surfaces[m.on].toe!.x > surfaces[m.on].top!.x ? 1 : -1;
  });

  // ---------------------------------------------------------------- dây: đi từ đầu không phải vành ròng rọc, qua từng ròng rọc
  const nodeAt = (e: End, p: Pt): Node | null => {
    if (e.t === 'wheel') return {t: 'wheel', i: e.i, side: e.side!};
    if (e.t === 'axle') return {t: 'axle', i: e.i, x: wheels[e.i].c.x, y: wheels[e.i].c.y};
    if (e.t === 'body') return {t: 'body', i: e.i, x: p.x, y: p.y};
    if (e.t === 'fix') return {t: 'fix', x: p.x, y: p.y};
    return e.t === 'free' ? {t: 'hand', x: p.x, y: p.y} : null;
  };
  const chains: {nodes: Node[]; dirs: Pt[]}[] = [];
  const pushes: RigFig['pushes'] = [];
  const done = new Set<(typeof links)[number]>();
  const joints: {coil: number; end: Pt; to: Node; dir: Pt}[] = [];
  for (const start of links)
    for (const flip of [false, true]) {
      if (done.has(start)) continue;
      const first = flip ? start.b : start.a;
      if (first.t === 'wheel') continue;
      const [p0, p1] = flip ? [start.s.b, start.s.a] : [start.s.a, start.s.b];
      const last = flip ? start.a : start.b;
      // mũi tên: một đầu ở vật, đầu kia trống
      if (last.t !== 'wheel' && (first.t === 'free' || last.t === 'free')) {
        const [root, tip, own2] = first.t === 'free' ? [p1, p0, last] : [p0, p1, first];
        if (own2.t !== 'body') return null;
        done.add(start);
        const {strokes} = headsAt(L, tip, root, used);
        take([start.s.ink, ...strokes]);
        const u = unit(root, tip);
        const m = movers[own2.i];
        // mũi tên thẳng xuống dưới vật treo hay từ vật trên mặt ngang: kí hiệu trọng lực, áp lực, không phải lực kéo thêm
        if (Math.abs(u.x) < 0.35 && (u.y > 0 || m.on >= 0)) continue;
        if (!strokes.length && dist(root, tip) > 0.3 * span) return null;
        pushes.push({i: own2.i, x: tip.x, y: tip.y, dx: u.x, dy: u.y});
        continue;
      }
      const nodes: Node[] = [];
      const dirs: Pt[] = [];
      let [at, from, to, pa, pb] = [start, first, last, p0, p1];
      const begin = nodeAt(from, pa);
      if (begin) nodes.push(begin);
      for (let guard = 0; guard < 12; guard++) {
        done.add(at);
        take([at.s.ink]);
        dirs.push(unit(pa, pb));
        const n = nodeAt(to, pb);
        if (n) nodes.push(n);
        if (to.t !== 'wheel') break;
        const w = to.i;
        const next = links.find((q) => !done.has(q) && ((q.a.t === 'wheel' && q.a.i === w) || (q.b.t === 'wheel' && q.b.i === w)));
        if (!next) return null;
        const rev = !(next.a.t === 'wheel' && next.a.i === w);
        [at, from, to, pa, pb] = [next, rev ? next.b : next.a, rev ? next.a : next.b, rev ? next.s.b : next.s.a, rev ? next.s.a : next.s.b];
      }
      if (nodes[nodes.length - 1]?.t === 'hand') take(headsAt(L, pb, pa, used).strokes);
      if (nodes[0]?.t === 'hand') take(headsAt(L, p0, p1, used).strokes);
      const joined = [first, to].map((e) => e.t === 'coil');
      if (joined[0] && joined[1]) return null;
      if (joined.some(Boolean)) {
        // dây nối thẳng vào lò xo: chỗ nối thành một điểm chuyển động
        const e = (joined[0] ? first : to) as {i: number};
        const p = joined[0] ? p0 : pb;
        const c = coils[e.i];
        const ax = unit(c.a, c.b);
        movers.push({t: 'knot', on: Math.abs(ax.x) > 0.7 ? -2 : -1, dir: 1, lo: 1e4, hi: 1e4});
        const k: Node = {t: 'knot', i: movers.length - 1, x: p.x, y: p.y};
        if (joined[0]) nodes.unshift(k);
        else nodes.push(k);
        joints.push({coil: e.i, end: dist(p, c.a) < dist(p, c.b) ? c.a : c.b, to: k, dir: ax});
      }
      chains.push({nodes, dirs});
    }
  if (links.some((q) => !done.has(q))) return null;

  // ---------------------------------------------------------------- lò xo
  const springs: RigFig['springs'] = [];
  const pairKnot = new Map<string, Node>();
  for (const [i, c] of coils.entries()) {
    const at = (e: Pt): Node | null => {
      const j = joints.find((q) => q.coil === i && q.end === e);
      if (j) return j.to;
      const b = bodies.map((q, k) => ({k, d: gapTo(e, q)})).sort((p, q) => p.d - q.d)[0];
      if (b && b.d < 1.8 * tol) return {t: 'body', i: b.k, x: e.x, y: e.y};
      for (const [k, o] of coils.entries()) {
        if (k === i) continue;
        const z = [o.a, o.b].find((q) => dist(q, e) < 1.8 * tol);
        if (!z) continue;
        const key = [i, k].sort().join();
        if (!pairKnot.has(key)) {
          movers.push({t: 'knot', on: Math.abs(unit(c.a, c.b).x) > 0.7 ? -2 : -1, dir: 1, lo: 1e4, hi: 1e4});
          pairKnot.set(key, {t: 'knot', i: movers.length - 1, x: mid(z, e).x, y: mid(z, e).y});
        }
        return pairKnot.get(key)!;
      }
      const w = wheels.findIndex((q) => dist(q.c, e) < rOf(q) + 1.3 * tol);
      if (w >= 0) return {t: 'axle', i: w, x: e.x, y: e.y};
      if (walls.some((q) => toSeg(e, q.s) < 1.8 * tol) || frame.some((f) => toSeg(e, segOf(f)) < 1.5 * tol) || surfaces.some((q) => toSeg(e, segOf(q)) < 1.5 * tol)) return {t: 'fix', x: e.x, y: e.y};
      return null;
    };
    const [a, b] = [at(c.a), at(c.b)];
    if (!a || !b || (a.t === 'fix' && b.t === 'fix')) return null;
    springs.push({a, b, turns: clamp(c.turns, 4, 14)});
  }

  // ---------------------------------------------------------------- vật chỉ nối với lò xo nằm ngang, không có mặt đỡ: trượt ngang
  const pulls = bodies.map((_, i) => [...chains.flatMap((q) => q.nodes.flatMap((n, k) => (n.t === 'body' && n.i === i ? [k ? q.dirs[k - 1] : q.dirs[0]] : []))), ...springs.flatMap((q, k) => ([q.a, q.b].some((n) => n.t === 'body' && n.i === i) ? [unit(coils[k].a, coils[k].b)] : []))]);
  for (const [i, m] of movers.entries()) {
    if (m.t !== 'body' || m.on >= 0) continue;
    const carried = wheelBy.includes(i);
    if (!pulls[i].length && !carried) return null; // vật lơ lửng
    if (!carried && pulls[i].every((u) => Math.abs(u.y) < 0.35)) m.on = -2;
    else if (!carried && pulls[i].some((u) => Math.abs(u.y) < 0.8)) return null; // dây treo xiên: bài cân bằng lực, đã có bộ đọc riêng
  }
  // phải là một hệ thật: có giá đỡ, và có ròng rọc, lò xo, dây nối vật với vật, hoặc vật chồng lên vật. Hình đơn (con lắc, xe kéo, va chạm) đã có bộ đọc riêng
  if (!walls.length && !surfaces.length) return null;
  // dây có hai đầu cùng buộc vào một vật: vòng bánh xe vẽ hở, không phải dây
  if (chains.some(({nodes: [p, ...r]}) => r.length && p.t === 'body' && r[r.length - 1].t === 'body' && (r[r.length - 1] as {i: number}).i === p.i)) return null;
  const tied = chains.some((q) => q.nodes.filter((n) => n.t === 'body').length > 1);
  if (!wheels.length && !springs.length && !(tied && bodies.length > 1) && !overOf.some((o) => o >= 0)) return null;
  if (movers.some((m, i) => m.t === 'body' && m.on === -2 && !springs.some((q) => [q.a, q.b].some((n) => n.t === 'body' && n.i === i)))) return null;

  // ---------------------------------------------------------------- hướng đi của từng mover và hệ số của dây
  const headOf = (i: number): Pt => {
    const m = movers[i];
    if (m.on === -1) return P(0, 1);
    if (m.on === -2) return P(1, 0);
    const q = surfaces[m.on];
    return q.flat ? P(1, 0) : unit(q.top!, q.toe!);
  };
  const moverOf = (n: Node): number => (n.t === 'body' || n.t === 'knot' ? n.i : n.t === 'wheel' || n.t === 'axle' ? wheelBy[n.i] : -1);
  const link = (nodes: Node[], dirs: Pt[]): Link => {
    const c = new Map<number, number>();
    const lift = new Map<number, number>();
    dirs.forEach((u, k) => {
      for (const [n, sg] of [[nodes[k], -1], [nodes[k + 1], 1]] as const) {
        const i = moverOf(n);
        if (i < 0) continue;
        const d = headOf(i);
        const raw = sg * dotp(u, d);
        // nét tay lệch vài độ so với hướng đi: coi là song song
        const v = Math.abs(raw) > 0.94 ? Math.sign(raw) : raw;
        c.set(i, (c.get(i) ?? 0) + v);
        if (movers[i].on >= 0 && Math.abs(v) < 1) lift.set(i, (lift.get(i) ?? 0) - sg * dotp(u, perp(d.x < 0 ? P(-d.x, -d.y) : d)));
      }
    });
    return {c: [...c], ...(lift.size ? {lift: [...lift]} : {})};
  };
  if (chains.some((q) => q.nodes.some((n, k) => n.t === 'wheel' && wheelBy[n.i] >= 0 && k && Math.abs(q.dirs[k - 1].y) < 0.9))) return null;
  const ropeLinks: Rope[] = chains.map((q) => ({...link(q.nodes, q.dirs), ...(q.nodes.some((n) => n.t === 'hand') ? {hand: true} : {})}));
  if (ropeLinks.some((q) => !q.c.length)) return null;
  const springLinks = springs.map((q, i) => {
    const flip = dist(coils[i].a, P((q.a as Pt).x, (q.a as Pt).y)) > dist(coils[i].b, P((q.a as Pt).x, (q.a as Pt).y));
    return link([q.a, q.b], [flip ? unit(coils[i].b, coils[i].a) : unit(coils[i].a, coils[i].b)]);
  });
  const pushLinks: Push[] = pushes.map((q) => {
    const d = headOf(q.i);
    const u = P(q.dx, q.dy);
    const raw = dotp(u, d);
    return Math.abs(raw) > 0.94 ? {i: q.i, along: Math.sign(raw), lift: 0} : {i: q.i, along: round(raw, 0.001), lift: round(dotp(u, perp(d.x < 0 ? P(-d.x, -d.y) : d)), 0.001)};
  });
  pushes.forEach((q, i) => {
    if (Math.abs(pushLinks[i].along) !== 1) return;
    const d = headOf(q.i);
    [q.dx, q.dy] = [d.x * pushLinks[i].along, d.y * pushLinks[i].along];
  });

  // ---------------------------------------------------------------- đi được bao xa
  const halfOf = (i: number) => (movers[i].on === -1 ? (bodies[i].y1 - bodies[i].y0) / 2 : bodies[i].ob.w / 2);
  movers.forEach((m, i) => {
    if (m.t !== 'body') return;
    const [b, d, h] = [bodies[i], headOf(i), halfOf(i)];
    const along = (p: Pt) => dotp(minus(p, b.c), d);
    const cap = (v: number) => (v > 0 ? (m.hi = Math.min(m.hi, Math.max(0, v - h))) : (m.lo = Math.min(m.lo, Math.max(0, -v - h))));
    if (m.on >= 0 && m.over === undefined) {
      const q = surfaces[m.on];
      // trên dốc: xuống tới chân; trên bàn: tới mép
      [q.a, q.b].forEach((e) => cap(along(e)));
    }
    if (m.over !== undefined) [m.lo, m.hi] = [bodies[m.over].ob.w / 2, bodies[m.over].ob.w / 2];
    if (m.on === -1) surfaces.forEach((q) => q.flat && q.a.y > b.y1 && q.a.x < b.c.x && q.b.x > b.c.x && cap(q.a.y - b.c.y));
    walls.forEach((w) => {
      if (m.on === -1 ? w.s.tilt < 20 && Math.min(w.s.a.x, w.s.b.x) < b.c.x && Math.max(w.s.a.x, w.s.b.x) > b.c.x : w.s.tilt > 70 && Math.min(w.s.a.y, w.s.b.y) < b.c.y && Math.max(w.s.a.y, w.s.b.y) > b.c.y) cap(along(mid(w.s.a, w.s.b)));
    });
    // dây kéo tới ròng rọc: vật dừng trước vành
    chains.forEach((q) => q.nodes.forEach((n, k) => {
      if (n.t !== 'body' || n.i !== i) return;
      const o = q.nodes[k ? k - 1 : 1];
      if (o?.t === 'wheel') cap(Math.sign(along(wheels[o.i].c)) * Math.max(h, Math.abs(along(wheels[o.i].c)) - rOf(wheels[o.i])));
    }));
  });
  wheelBy.forEach((by, k) => {
    if (by < 0) return;
    // ròng rọc động không lên quá chỗ buộc dây
    chains.forEach((q) => q.nodes.forEach((n, j) => {
      if (n.t !== 'wheel' || n.i !== k) return;
      for (const o of [q.nodes[j - 1], q.nodes[j + 1]]) {
        const y = o?.t === 'wheel' ? wheels[o.i].c.y + rOf(wheels[o.i]) : o && 'y' in o ? o.y : null;
        if (y !== null && y < wheels[k].c.y) movers[by].lo = Math.min(movers[by].lo, Math.max(4, wheels[k].y0 - y - 4));
      }
    }));
  });
  /** vật treo mà bên dưới không vẽ đất: cho đi hết một đoạn vừa khung rồi dừng */
  movers.forEach((m) => {
    m.lo = Math.min(m.lo, 0.6 * span);
    m.hi = Math.min(m.hi, 0.42 * span);
  });
  const pairs: Rig['pairs'] = [];
  bodies.forEach((p, i) => bodies.forEach((q, j) => {
    if (i === j || movers[i].on < 0 || movers[i].on !== movers[j].on || movers[i].over !== undefined || movers[j].over !== undefined) return;
    const gap = dotp(minus(q.c, p.c), headOf(i));
    if (gap <= 0 || bodies.some((z, k) => k !== i && k !== j && movers[k].on === movers[i].on && movers[k].over === undefined && dotp(minus(z.c, p.c), headOf(i)) > 0 && dotp(minus(z.c, p.c), headOf(i)) < gap)) return;
    const free = gap - (p.ob.w + q.ob.w) / 2;
    pairs.push([i, j, free < 0.9 * tol ? 0 : free]);
  }));

  // ---------------------------------------------------------------- còn nét lớn nào chưa hiểu thì không nhận
  const rest = leftover(L, used).big;
  if (rest.length) return null;

  // ---------------------------------------------------------------- đưa về khung mô hình
  const pts = [...bodies.flatMap((b) => [P(b.x0, b.y0), P(b.x1, b.y1)]), ...wheels.flatMap((w) => [P(w.x0, w.y0), P(w.x1, w.y1)]), ...surfaces.flatMap((q) => [q.a, q.b, ...(q.table ? [P(q.a.x, Math.min(q.table, q.a.y + 0.3 * span))] : [])]), ...walls.flatMap((w) => [w.s.a, w.s.b]), ...chains.flatMap((q) => q.nodes.filter((n) => 'x' in n) as Pt[]), ...coils.flatMap((q) => [q.a, q.b])];
  const box = boxOf(pts);
  const k = Math.min(520 / Math.max(box.x1 - box.x0, 1), 330 / Math.max(box.y1 - box.y0, 1), 1.6);
  const X = (p: Pt): Pt => P(Math.round((320 + (p.x - box.c.x) * k) * 10) / 10, Math.round((74 + (p.y - box.y0) * k) * 10) / 10);
  const Z = (v: number) => Math.round(v * k * 10) / 10;
  const N = (n: Node): Node => ('x' in n ? {...n, ...X(n)} : n);
  const stretchy = springs.length > 0;
  const fig: RigFig = {
    rig: {
      movers: movers.map((m) => ({...m, lo: Z(m.lo), hi: Z(m.hi)})),
      surfaces: surfaces.map((q) => ({flat: q.flat})),
      ropes: ropeLinks, springs: springLinks, pushes: pushLinks, pairs: pairs.map(([a, b, g]) => [a, b, Z(g)]), unit: stretchy ? 500 : 130,
    },
    bodies: bodies.map((b, i) => ({...X(b.c), w: Z(movers[i].on >= 0 && !surfaces[movers[i].on].flat ? b.ob.w : b.x1 - b.x0), h: Z(movers[i].on >= 0 && !surfaces[movers[i].on].flat ? b.ob.h : b.y1 - b.y0), round: b.kind === 'circle'})),
    wheels: wheels.map((w, i) => ({...X(w.c), r: Z(rOf(w)), by: wheelBy[i], ...(mounts[i].at ? {mount: X(mounts[i].at!)} : {})})),
    surfaces: surfaces.map((q) => ({a: X(q.a), b: X(q.b), flat: q.flat, ...(q.top ? {top: X(q.top), toe: X(q.toe!)} : {}), ...(q.table ? {table: X(P(0, q.table)).y} : {})})),
    walls: walls.filter((w) => !surfaces.some((q) => q.ink.includes(w.s.i))).map((w) => {
      const [a, b] = w.s.tilt < 45 ? (w.s.a.x < w.s.b.x ? [w.s.a, w.s.b] : [w.s.b, w.s.a]) : topDown(w.s);
      // gạch chéo nằm phía không có hình: trần ở trên, tường ở ngoài
      const c = boxOf(pts.filter((p) => p !== w.s.a && p !== w.s.b)).c;
      const u = unit(a, b);
      return {a: X(a), b: X(b), side: dotp(minus(c, a), P(u.y, -u.x)) < 0 ? 1 : -1};
    }),
    ropes: chains.map((q) => q.nodes.map(N)),
    springs: springs.map((q) => ({...q, a: N(q.a), b: N(q.b)})),
    pushes: pushes.map((q) => ({...q, ...X(q)})),
    grab: 0,
  };
  // ---------------------------------------------------------------- nắn: mặt bàn ngang bằng, tường thẳng đứng, dây treo thẳng đứng
  for (const w of fig.walls) {
    if (Math.abs(w.a.y - w.b.y) < 0.25 * Math.abs(w.a.x - w.b.x)) w.a.y = w.b.y = mid(w.a, w.b).y;
    else if (Math.abs(w.a.x - w.b.x) < 0.25 * Math.abs(w.a.y - w.b.y)) w.a.x = w.b.x = mid(w.a, w.b).x;
  }
  fig.surfaces.forEach((q, i) => {
    if (!q.flat) return;
    q.a.y = q.b.y = mid(q.a, q.b).y;
    fig.bodies.forEach((b, j) => movers[j].on === i && movers[j].over === undefined && settleOn(j, q.a.y - b.h / 2));
  });
  function settleOn(j: number, y: number, x = fig.bodies[j].x) {
    const b = fig.bodies[j];
    const [dx, dy] = [x - b.x, y - b.y];
    [b.x, b.y] = [x, y];
    [...fig.ropes.flat(), ...fig.springs.flatMap((q) => [q.a, q.b])].forEach((n) => n.t === 'body' && n.i === j && ((n.x += dx), (n.y += dy)));
    fig.pushes.forEach((q) => q.i === j && ((q.x += dx), (q.y += dy)));
  }
  movers.forEach((m, i) => m.over !== undefined && settleOn(i, fig.bodies[m.over].y - fig.bodies[m.over].h / 2 - fig.bodies[i].h / 2));
  wheelBy.forEach((by, i) => by >= 0 && by < bodies.length && settleOn(by, fig.bodies[by].y, fig.wheels[i].x));
  for (let pass = 0; pass < 3; pass++)
    fig.ropes.forEach((nodes, c) => chains[c].dirs.forEach((u, j) => {
      for (const [n, o, out] of [[nodes[j], nodes[j + 1], false], [nodes[j + 1], nodes[j], true]] as const) {
        if (n.t !== 'body' && n.t !== 'fix' && n.t !== 'hand') continue;
        const hung = n.t !== 'body' || movers[n.i].on === -1;
        if (o.t === 'wheel') {
          const w = fig.wheels[o.i];
          if (hung && Math.abs(u.y) > 0.9) {
            // out: dây từ ròng rọc đi ra tới vật
            const x = w.x + (out ? 1 : -1) * o.side * w.r * -Math.sign(u.y) * (out ? -1 : 1);
            if (n.t === 'body') settleOn(n.i, fig.bodies[n.i].y, fig.bodies[n.i].x + x - n.x);
            else n.x = x;
          } else if (n.t === 'body' && Math.abs(u.x) > 0.96 && surfaces[movers[n.i].on]?.flat) n.y = clamp(w.y - w.r, fig.bodies[n.i].y - fig.bodies[n.i].h * 0.42, fig.bodies[n.i].y + fig.bodies[n.i].h * 0.42);
        } else if (o.t === 'body' && n.t === 'body' && hung && out && n.i !== o.i && Math.abs(u.y) > 0.9 && movers[o.i].on === -1) {
          // chuỗi vật treo: vật dưới thẳng hàng với vật trên
          if (fig.bodies[n.i].y > fig.bodies[o.i].y) (settleOn(n.i, fig.bodies[n.i].y, fig.bodies[o.i].x), (n.x = o.x = fig.bodies[o.i].x));
          else (settleOn(o.i, fig.bodies[o.i].y, fig.bodies[n.i].x), (n.x = o.x = fig.bodies[n.i].x));
        } else if (o.t === 'body' && n.t === 'fix' && Math.abs(u.y) > 0.9) (n.x = fig.bodies[o.i].x), (o.x = n.x);
        else if (o.t === 'body' && n.t === 'body' && movers[n.i].on >= 0 && movers[n.i].on === movers[o.i].on && surfaces[movers[n.i].on].flat) n.y = o.y = (n.y + o.y) / 2;
      }
    }));
  // vật cầm: gắn lò xo, rồi vật treo, rồi vật bất kì
  const springy = bodies.findIndex((_, i) => springs.some((q) => [q.a, q.b].some((n) => n.t === 'body' && n.i === i)));
  fig.grab = springy >= 0 ? springy : Math.max(0, movers.findIndex((m, i) => m.t === 'body' && m.on === -1 && (chains.some((q) => q.nodes.some((n) => n.t === 'body' && n.i === i)) || wheelBy.includes(i))));

  // ---------------------------------------------------------------- số liệu: gợi ý theo cỡ hình, chữ ghi cạnh thì thay vào
  const top = Math.max(...bodies.map((b) => b.ob.w * b.ob.h));
  const same = Math.min(...bodies.map((b) => b.ob.w * b.ob.h)) > 0.7 * top;
  const heavy = stretchy ? 0.4 : 3;
  const num: Record<string, number> = {};
  const slots: Slot[] = [];
  bodies.forEach((b, i) => {
    // hai vật treo hai bên vẽ bằng nhau: vẫn cho lệch một chút để hệ chuyển động
    const guess = same ? heavy * (movers[i].on === -1 ? 1 + 0.25 * (i % 2) : 1) : clamp(heavy * ((b.ob.w * b.ob.h) / top) * 1.4, heavy / 5, heavy * 1.4);
    num[`m${i + 1}`] = round(guess, stretchy ? 0.05 : 0.5);
    const sym = bodies.length > 1 ? `m${i + 1}` : 'm';
    slots.push({key: `m${i + 1}`, dim: 'mass', sym, at: b.c}, {key: `m${i + 1}`, dim: 'force', sym: `P${bodies.length > 1 ? i + 1 : ''}`, at: b.c, k: 0.1});
  });
  springs.forEach((_, i) => {
    num[`k${i + 1}`] = 40;
    slots.push({key: `k${i + 1}`, dim: 'stiff', sym: springs.length > 1 ? `k${i + 1}` : 'k', at: mid(coils[i].a, coils[i].b)});
  });
  surfaces.forEach((q, i) => {
    if (q.flat) return;
    num[`al${i}`] = clamp(Math.round(tiltOf(q.top!, q.toe!)), 10, 75);
    slots.push({key: `al${i}`, dim: 'angle', sym: surfaces.filter((z) => !z.flat).length > 1 ? `α${i + 1}` : 'α', at: q.toe!});
  });
  pushes.forEach((q, i) => {
    num[`F${i + 1}`] = round(heavy * 4 * bodies.length, 1);
    slots.push({key: `F${i + 1}`, dim: 'force', sym: pushes.length > 1 ? `F${i + 1}` : 'F', at: P(q.x, q.y)});
  });
  ropeLinks.forEach((q, i) => {
    const h = chains[i].nodes.find((n) => n.t === 'hand') as Pt | undefined;
    // lực kéo chỉ có trong `num` khi hình ghi số; không ghi thì tay kéo chậm
    if (q.hand && h) slots.push({key: `H${i + 1}`, dim: 'force', sym: 'F', at: h});
  });
  if (surfaces.length) {
    num.mu = 0;
    slots.push({key: 'mu', dim: 'none', sym: 'μ', at: surfaces[0].a});
  }
  if (overOf.some((o) => o >= 0)) num.mu2 = 0.3;

  // ---------------------------------------------------------------- nét gọn
  const tidy: Pt[][] = [];
  walls.forEach((w) => {
    if (surfaces.some((q) => q.ink.includes(w.s.i))) return;
    const [a, b] = w.s.tilt < 12 ? [P(w.s.a.x, mid(w.s.a, w.s.b).y), P(w.s.b.x, mid(w.s.a, w.s.b).y)] : w.s.tilt > 78 ? [P(mid(w.s.a, w.s.b).x, w.s.a.y), P(mid(w.s.a, w.s.b).x, w.s.b.y)] : [w.s.a, w.s.b];
    const c = boxOf(pts.filter((p) => p !== w.s.a && p !== w.s.b)).c;
    const u = unit(a, b);
    tidy.push([a, b], ...hatchPts(a, b, dotp(minus(c, a), P(u.y, -u.x)) < 0 ? 1 : -1));
  });
  surfaces.forEach((q, i) => {
    if (q.table) tidy.push(boxPts(q.a.x, q.a.y, q.b.x, q.table));
    else if (q.flat) {
      const y = (q.a.y + q.b.y) / 2;
      tidy.push([P(q.a.x, y), P(q.b.x, y)]);
      if (walls.some((w) => q.ink.includes(w.s.i))) tidy.push(...hatchPts(P(q.a.x, y), P(q.b.x, y), -1));
    } else {
      const other = surfaces.find((z, j) => j !== i && !z.flat && dist(z.top!, q.top!) < tol);
      if (!other) tidy.push([q.toe!, q.top!, P(q.top!.x, q.toe!.y), q.toe!]);
      else if (surfaces.indexOf(other) > i) tidy.push([q.toe!, q.top!, other.toe!, q.toe!]);
    }
  });
  frame.forEach((s) => surfaces.some((q) => q.flat && !q.table && [q.a, q.b].some((e) => dist(e, s.a) < 1.2 * tol || dist(e, s.b) < 1.2 * tol)) && tiltOf(s.a, s.b) > 76 && tidy.push([s.a, s.b]));
  wheels.forEach((w, i) => {
    const r = rOf(w);
    tidy.push(ringPts(w.c, r));
    const at = mounts[i].at;
    if (at && dist(at, w.c) > 1.15 * r) tidy.push([w.c, at]);
  });
  const spot = (n: Node, u: Pt): Pt => (n.t === 'wheel' ? P(wheels[n.i].c.x + n.side * rOf(wheels[n.i]) * perp(u).x, wheels[n.i].c.y + n.side * rOf(wheels[n.i]) * perp(u).y) : P(n.x, n.y));
  chains.forEach((q) => q.dirs.forEach((u, j) => {
    const a = q.nodes[j];
    const from = spot(a, u);
    const to = spot(q.nodes[j + 1], u);
    tidy.push([from, to]);
    const n = q.nodes[j + 1].t === 'hand' ? {tip: to, v: u} : a.t === 'hand' ? {tip: from, v: P(-u.x, -u.y)} : null;
    if (n) tidy.push(headPts(n.tip, n.v));
  }));
  springs.forEach((q, i) => tidy.push(zigPts(coils[i].a, coils[i].b, q.turns)));
  bodies.forEach((b, i) => {
    if (b.kind === 'circle') return tidy.push(ringPts(b.c, rOf(b)));
    const d = movers[i].on >= 0 ? headOf(i) : P(1, 0);
    const u = d.x < 0 ? P(-d.x, -d.y) : d;
    const n = perp(u);
    const [hw, hh] = fig.rig.movers[i].on >= 0 && !surfaces[movers[i].on].flat ? [b.ob.w / 2, b.ob.h / 2] : [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2];
    const at = (x: number, y: number) => P(b.c.x + u.x * x + n.x * y, b.c.y + u.y * x + n.y * y);
    return tidy.push([at(-hw, -hh), at(-hw, hh), at(hw, hh), at(hw, -hh), at(-hw, -hh)]);
  });
  pushes.forEach((q) => {
    const b = bodies[q.i];
    const from = P(b.c.x + (q.dx * b.ob.w) / 2, b.c.y + (q.dy * b.ob.h) / 2);
    const len = Math.max(0.12 * span, dist(from, P(q.x, q.y)));
    const tip = P(from.x + q.dx * len, from.y + q.dy * len);
    tidy.push([from, tip], headPts(tip, P(q.dx, q.dy)));
  });

  // lò xo đứt phấn giữa chừng trông như hai lò xo nối tiếp: hai lò xo thật có đoạn dây thẳng ở chỗ nối
  const torn = pairKnot.size > 0 && coils.some((c) => coils.some((o) => o !== c && [c.a, c.b].some((e) => [o.a, o.b].some((z) => dist(e, z) < 1.5 * tol && !led(c, e) && !led(o, z)))));
  // vật tròn bị buộc dây mà không có ròng rọc nào: có thể chính nó là ròng rọc
  const wheelish = !wheels.length && bodies.length > 1 && bodies.some((b, i) => b.kind !== 'box' && chains.some((q) => q.nodes.some((n) => n.t === 'body' && n.i === i)));
  // ---------------------------------------------------------------- vật cầm trên hình phấn
  const grips = (v: Record<string, number>): InkGrip[] => {
    const handOf = chains.map((q) => q.nodes.findIndex((n) => n.t === 'hand'));
    const slow = handOf.some((h, i) => h >= 0 && !(`H${i + 1}` in v));
    // cùng điều kiện với `canGrab` của cảnh: có thanh giữ vật lệch `x0`
    const canGrab = !slow && handOf.every((h) => h < 0) && freedom(fig.rig).n > 0;
    /** đơn vị hình phấn ứng với 1 m */
    const px = fig.rig.unit / k;
    const UP = P(0, -1);
    return [
      ...bodies.map((b, i) => {
        const [name, box] = [bodies.length > 1 ? `vật m${i + 1}` : 'vật', around(b.pts)];
        return canGrab && i === fig.grab ? slide(name, box, 'x0', headOf(i), (stretchy ? 100 : 1) / px) : slide(name, box, `m${i + 1}`, UP, (stretchy ? 1.95 : 9.5) / 200);
      }),
      ...coils.map((c, i) => slide(coils.length > 1 ? `lò xo ${i + 1}` : 'lò xo', around(D[c.i]), `k${i + 1}`, UP, 0.95)),
      ...pushes.map((q, i) => {
        const b = bodies[q.i];
        return slide(pushes.length > 1 ? `lực F${i + 1}` : 'lực F', around([P(b.c.x + (q.dx * b.ob.w) / 2, b.c.y + (q.dy * b.ob.h) / 2), q], 14), `F${i + 1}`, P(q.dx, q.dy), 0.3);
      }),
      ...chains.flatMap((q, i) => {
        const h = handOf[i];
        if (h < 0) return [];
        const end = q.nodes[h] as Pt;
        const out = h ? q.dirs[h - 1] : P(-q.dirs[0].x, -q.dirs[0].y);
        const box = around([end], 26);
        return [`H${i + 1}` in v ? slide('đầu dây', box, `H${i + 1}`, out, 0.5) : slide('đầu dây', box, 's', out, 1 / px)];
      }),
      // góc đổi thì cảnh giữ đỉnh, dời chân dốc: cầm chân dốc
      ...surfaces.flatMap((q, i) => (q.flat ? [] : [swing('chân dốc', around([q.toe!], 28), `al${i}`, q.top!, q.toe!.x > q.top!.x ? 1 : -1)])),
    ];
  };
  return {label: 'Hệ vật, dây, ròng rọc, lò xo', sure: !torn && !wheelish, used, fig: {kind: 'rig', num, ...fig}, slots, tidy, grips};
}

const headPts = (tip: Pt, u: Pt, s = 13): Pt[] => {
  const n = perp(u);
  return [P(tip.x - u.x * s + n.x * s * 0.6, tip.y - u.y * s + n.y * s * 0.6), tip, P(tip.x - u.x * s - n.x * s * 0.6, tip.y - u.y * s - n.y * s * 0.6)];
};
const zigPts = (a: Pt, b: Pt, turns: number, w = 11): Pt[] => {
  const n = perp(unit(a, b));
  return [a, ...Array.from({length: 2 * turns}, (_, k) => {
    const t = 0.08 + (0.84 * (k + 0.5)) / (2 * turns);
    const s = (k % 2 ? 1 : -1) * w;
    return P(a.x + (b.x - a.x) * t + n.x * s, a.y + (b.y - a.y) * t + n.y * s);
  }), b];
};
