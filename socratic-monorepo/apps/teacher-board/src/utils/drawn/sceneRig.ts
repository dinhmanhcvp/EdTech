/** Hệ cơ học vừa vẽ → mô hình chạy được: giữ đúng bố cục đã vẽ, mọi số lấy từ `rig.ts`. */
import {C, WOOD, coil, f1, f2, gripMark, groundShadow, ln, poly, pulley, sig4, txt} from '../presets/sceneKit';
import type {P, PresetParam, SceneData, Shape} from '../presets/types';
import type {Pt} from './ink';
import {forceLayer} from './labels';
import {BLUE, RUST, ball, box3, support, wedge, type XY} from './look';
import type {Fig} from './mech';
import type {Node, RigFig} from './readRig';
import {slider} from './sceneMech';
import {G, freedom, massOf, periodOf, rigSim, slopeOf, type RigState} from './rig';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const COLORS = [WOOD, BLUE, RUST, '#6E9B7B', '#8B79B5'];
const perp = (u: XY): XY => [u[1], -u[0]];

/** tiếp tuyến chung đi từ vòng 1 sang vòng 2 (bán kính 0 = một điểm); s = phía dây chạm so với hướng đi */
function tangent(c1: XY, r1: number, s1: number, c2: XY, r2: number, s2: number): {p: XY; q: XY; u: XY} {
  const D: XY = [c2[0] - c1[0], c2[1] - c1[1]];
  const d = Math.hypot(...D) || 1;
  const e: XY = [D[0] / d, D[1] / d];
  const sin = Math.max(-1, Math.min(1, -(s1 * r1 - s2 * r2) / d));
  const cos = Math.sqrt(1 - sin * sin);
  const n = perp(e);
  const u: XY = [cos * e[0] + sin * n[0], cos * e[1] + sin * n[1]];
  const w = perp(u);
  return {p: [c1[0] + s1 * r1 * w[0], c1[1] + s1 * r1 * w[1]], q: [c2[0] + s2 * r2 * w[0], c2[1] + s2 * r2 * w[1]], u};
}

export function rigScene(raw: Fig): SceneData {
  const fig = raw as unknown as RigFig & Fig;
  const {rig, bodies, wheels, surfaces, walls, ropes, springs, pushes, grab} = fig;
  const num = fig.num;
  const nb = bodies.length;
  const name = (i: number) => (nb > 1 ? `m${SUB[i + 1]}` : 'm');
  const idx = (i: number, n: number) => (n > 1 ? SUB[i + 1] : '');
  const slopes = surfaces.map((q, i) => ({q, i})).filter(({q}) => !q.flat);
  const spr = springs.length > 0;
  const df = freedom(rig);
  const slow = rig.ropes.some((q, i) => q.hand && !(`H${i + 1}` in num));
  /** mọi thứ bị dây giữ chặt: chỉ còn bài lực căng khi cân bằng */
  const still = !slow && df.n === 0;
  const live = !slow && !still;
  const canGrab = live && !rig.ropes.some((q) => q.hand);
  const low = Math.max(...bodies.map((b) => b.y + b.h / 2), ...surfaces.map((q) => Math.max(q.a.y, q.b.y, q.toe?.y ?? 0, q.table ?? 0)), ...wheels.map((w) => w.y + w.r));
  // chỗ cho vật treo đi xuống
  const floor = surfaces.some((q) => q.flat && q.a.y > low - 3);
  const drop = Math.max(0, ...rig.movers.map((m, i) => (m.t === 'body' && m.on === -1 && (live || slow) ? bodies[i].y + bodies[i].h / 2 + Math.min(m.hi, spr ? 60 : 150) - low : 0)));
  const H = Math.round(Math.min(560, low + (floor ? 0 : drop) + 92));
  const W = 640;
  // vật treo dừng ở "mặt đất" tưởng tượng ngay trên dòng chữ cuối khung
  const lim = {...rig, movers: rig.movers.map((m, i) => (m.t === 'body' && m.on === -1 ? {...m, hi: Math.min(m.hi, Math.max(2, H - 78 - bodies[i].y - bodies[i].h / 2))} : m))};

  /** góc đổi thì đỉnh dốc và mặt đất giữ nguyên, chân dốc dời ra hay vào */
  const steep = (i: number, p: P) => {
    const {top, toe} = surfaces[i] as {top: Pt; toe: Pt};
    const h = toe.y - top.y;
    const dir = Math.sign(toe.x - top.x) || 1;
    const a = (p[`al${i}`] * Math.PI) / 180;
    return {top: [top.x, top.y] as XY, toe: [top.x + (dir * h) / Math.tan(a), toe.y] as XY, len: h / Math.sin(a), u: [dir * Math.cos(a), Math.sin(a)] as XY, a, dir};
  };
  const minAl = (i: number) => {
    const {top, toe} = surfaces[i] as {top: Pt; toe: Pt};
    const room = toe.x > top.x ? W - 14 - top.x : top.x - 14;
    return Math.min(Math.ceil((Math.atan2(toe.y - top.y, room) * 180) / Math.PI), num[`al${i}`]);
  };
  const wayOf = (i: number, p: P): XY => {
    const m = rig.movers[i];
    if (m.on === -1) return [0, 1];
    return m.on >= 0 && !surfaces[m.on].flat ? steep(m.on, p).u : [1, 0];
  };
  /** chỗ ban đầu của tâm vật i trên dốc: cách đỉnh bao xa, cách mặt dốc bao xa */
  const onSlope = (i: number, p: P) => {
    const b = bodies[i];
    const m = rig.movers[i];
    const s = steep(m.on, p);
    const t0 = surfaces[m.on].top!;
    const e0 = surfaces[m.on].toe!;
    const L0 = Math.hypot(e0.x - t0.x, e0.y - t0.y);
    const u0: XY = [(e0.x - t0.x) / L0, (e0.y - t0.y) / L0];
    const far = (b.x - t0.x) * u0[0] + (b.y - t0.y) * u0[1];
    const up = perp(u0[0] < 0 ? [-u0[0], -u0[1]] : u0);
    const off = (b.x - t0.x) * up[0] + (b.y - t0.y) * up[1];
    const at = Math.min(far, s.len - b.w * 0.6);
    return {s, off, at, cut: far - at};
  };
  const homeOf = (i: number, p: P): XY => {
    const m = rig.movers[i];
    if (m.on < 0 || surfaces[m.on].flat) return [bodies[i].x, bodies[i].y];
    const {s, off, at} = onSlope(i, p);
    const n = perp(s.u[0] < 0 ? [-s.u[0], -s.u[1]] : s.u);
    return [s.top[0] + s.u[0] * at + n[0] * off, s.top[1] + s.u[1] * at + n[1] * off];
  };

  // ---------------------------------------------------------------- chuyển động
  /** tay chỉ dời vật được tới chỗ mọi vật cùng dây còn đường đi */
  const reachable = (by: number, movers: typeof lim.movers) => movers.reduce((z, m, i) => {
    const c = i === grab ? 1 : df.mode ? df.mode[i] / (df.mode[grab] || 1) : 0;
    if (Math.abs(c) < 1e-6) return z;
    const [up, down] = [(c > 0 ? m.hi : m.lo) / rig.unit / Math.abs(c), (c > 0 ? m.lo : m.hi) / rig.unit / Math.abs(c)];
    return Math.max(-down, Math.min(up, z));
  }, by);
  let memo: {key: string; sim: ReturnType<typeof rigSim>; from: number[]; seen: number; end?: number} | null = null;
  const made = (p: P) => {
    const key = JSON.stringify(p);
    if (memo?.key !== key) {
      // góc dốc đổi thì đường đi trên dốc dài ngắn khác lúc vẽ
      const movers = lim.movers.map((m, i) => {
        if (m.t !== 'body' || m.on < 0 || surfaces[m.on].flat) return m;
        const {s, at, cut} = onSlope(i, p);
        return {...m, lo: Math.max(0, m.lo - cut), hi: Math.max(0, Math.min(m.hi, s.len - bodies[i].w * 0.6 - at))};
      });
      const w = {...lim, movers};
      const by = canGrab ? reachable((p.x0 ?? 0) / (spr ? 100 : 1), movers) : 0;
      const sim = rigSim(w, p, by ? {i: grab, by} : undefined, slow ? p.s : 0);
      // tay kéo dây: độ dời tính từ lúc chưa kéo, không phải từ chỗ cân bằng mới
      memo = {key, sim, from: slow && p.s ? rigSim(w, p).rest : spr || slow ? sim.rest : sim.rest.map(() => 0), seen: 0.05};
    }
    return memo;
  };
  const simOf = (p: P) => made(p).sim;
  /** tới lúc t đã có vật nào đi hết đường chưa: từ đó các vật còn lại chỉ nhích nốt theo đà */
  const ended = (p: P, t: number) => {
    const m = made(p);
    for (; !spr && m.end === undefined && m.seen <= t; m.seen += 0.05) if (bodies.some((_, i) => m.sim.at(m.seen).stop[i])) m.end = m.seen;
    return m.end !== undefined && m.end <= t;
  };
  const MAX = spr ? 20 : 6;
  const stateOf = (p: P, t: number): RigState => simOf(p).at(live ? (spr ? t % MAX : Math.min(t, MAX)) : 0);
  const shift = (p: P, q: RigState) => q.s.map((s, i) => (s - made(p).from[i]) * rig.unit);
  const posOf = (i: number, p: P, d: number[]): XY => {
    const [h, u] = [homeOf(i, p), wayOf(i, p)];
    return [h[0] + u[0] * d[i], h[1] + u[1] * d[i]];
  };
  const wheelAt = (i: number, d: number[]): XY => [wheels[i].x, wheels[i].y + (wheels[i].by >= 0 ? d[wheels[i].by] : 0)];
  const nodeAt = (n: Node, p: P, d: number[]): XY => {
    if (n.t === 'wheel') return wheelAt(n.i, d);
    if (n.t === 'axle') {
      const [x, y] = wheelAt(n.i, d);
      return [x + n.x - wheels[n.i].x, y + n.y - wheels[n.i].y];
    }
    if (n.t === 'body') {
      const [h, now] = [homeOf(n.i, p), posOf(n.i, p, d)];
      const b = bodies[n.i];
      const m = rig.movers[n.i];
      if (m.on >= 0 && !surfaces[m.on].flat) {
        // dây, lò xo trên dốc buộc vào giữa cạnh bên của vật
        const u = wayOf(n.i, p);
        const u0 = surfaces[m.on];
        const side = Math.sign((n.x - b.x) * (u0.toe!.x - u0.top!.x) + (n.y - b.y) * (u0.toe!.y - u0.top!.y)) || -1;
        return [now[0] + (u[0] * side * b.w) / 2, now[1] + (u[1] * side * b.w) / 2];
      }
      return [now[0] + n.x - h[0], now[1] + n.y - h[1]];
    }
    if (n.t === 'knot') {
      const u = wayOf(n.i, p);
      return [n.x + u[0] * d[n.i], n.y + u[1] * d[n.i]];
    }
    return [n.x, n.y];
  };
  const loose = (q: RigState, i: number) => q.T[i] < 1e-3;

  const draw = (p: P, t: number): Shape[] => {
    const q = stateOf(p, t);
    const d = shift(p, q);
    const out: Shape[] = [];
    const L = forceLayer(out, W, H);
    const arrows: {o: XY; d: XY; F: number; name: string; col: string; clear?: number; push?: boolean}[] = [];
    const act = (o: XY, d: XY, F: number, name: string, col: string, clear?: number, push?: boolean) => void (F > 0 && arrows.push({o, d, F, name, col, clear, push}));
    walls.forEach((w) => out.push(...support(w.a.x, w.a.y, w.b.x, w.b.y, w.side)));
    // ------------------------------------------------ mặt đỡ
    const twin = new Set<number>();
    surfaces.forEach((s, i) => {
      if (s.table) {
        out.push({t: 'rect', x: s.a.x, y: s.a.y, w: s.b.x - s.a.x, h: 13, rx: 3, fill: '#C99A62', grad: ['#E3BD8B', '#B07F47'], stroke: '#6E4B22', sw: 1.2}, ...[s.a.x + 14, s.b.x - 30].map((x): Shape => ({t: 'rect', x, y: s.a.y + 13, w: 16, h: Math.max(10, s.table! - s.a.y - 13), fill: '#B9854B', grad: ['#D3A26A', '#A87339', '#8C5D2B'], gdir: 'h', stroke: '#6E4B22', sw: 1})));
      } else if (s.flat) {
        const high = s.a.y < low - 60 && !walls.some((w) => Math.abs(w.a.y - s.a.y) < 4 && Math.abs(w.a.x - s.a.x) < 4) && surfaces.length === 1 && nb > 1 && rig.movers.some((m) => m.on === -1);
        if (high) out.push({t: 'rect', x: s.a.x, y: s.a.y, w: s.b.x - s.a.x, h: 13, rx: 3, fill: '#C99A62', grad: ['#E3BD8B', '#B07F47'], stroke: '#6E4B22', sw: 1.2}, ...[s.a.x + 14, s.b.x - 28].map((x): Shape => ({t: 'rect', x, y: s.a.y + 13, w: 14, h: Math.max(10, low - s.a.y - 13), fill: '#B9854B', grad: ['#D3A26A', '#A87339', '#8C5D2B'], gdir: 'h', stroke: '#6E4B22', sw: 1})));
        else out.push(...support(s.a.x, s.a.y, s.b.x, s.b.y, -1));
      } else if (!twin.has(i)) {
        const k = steep(i, p);
        const j = surfaces.findIndex((z, m) => m > i && !z.flat && Math.abs(z.top!.x - s.top!.x) + Math.abs(z.top!.y - s.top!.y) < 24);
        const foot: XY = j >= 0 ? steep(j, p).toe : [k.top[0], k.toe[1]];
        if (j >= 0) twin.add(j);
        out.push(ln(Math.max(8, Math.min(k.toe[0], foot[0]) - 30), k.toe[1], Math.min(W - 8, Math.max(k.toe[0], foot[0]) + 30), k.toe[1], {stroke: C.ink, w: 2}), ...wedge(k.toe, k.top, foot));
      }
    });
    slopes.forEach(({i}) => {
      const k = steep(i, p);
      const r = 34;
      const arc = Array.from({length: 13}, (_, z): XY => [k.toe[0] - k.dir * r * Math.cos((k.a * z) / 12), k.toe[1] - r * Math.sin((k.a * z) / 12)]);
      out.push(poly(arc, {stroke: C.orange, w: 2, close: false}));
      L.note(`${f1(p[`al${i}`], 1)}°`, [[k.toe[0] - k.dir * (r + 22) * Math.cos(k.a / 2), k.toe[1] - (r + 22) * Math.sin(k.a / 2)], [k.toe[0] - k.dir * 34, k.toe[1] + 14], [k.toe[0] - k.dir * 90, k.toe[1] + 14]], '#8A4B0E', 13);
    });
    // ------------------------------------------------ giá ròng rọc
    wheels.forEach((w, i) => {
      const [x, y] = wheelAt(i, d);
      if (!w.mount) return;
      const m: XY = w.by >= 0 ? [w.mount.x, w.mount.y + d[w.by]] : [w.mount.x, w.mount.y];
      if (Math.hypot(m[0] - x, m[1] - y) > 3) out.push(ln(x, y, m[0], m[1], {stroke: '#4A4F58', w: 8}), ln(x, y, m[0], m[1], {stroke: '#9AA3AF', w: 4}));
    });
    // ------------------------------------------------ lò xo
    springs.forEach((s, i) => {
      const [a, b] = [nodeAt(s.a, p, d), nodeAt(s.b, p, d)];
      out.push(...coil(a[0], a[1], b[0], b[1], s.turns, 13));
      const v: XY = perp([(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)]);
      const o = Math.abs(v[1]) > 0.5 ? (v[1] < 0 ? 1 : -1) : v[0] > 0 ? 1 : -1;
      L.note(`k${idx(i, springs.length)}`, [o, -o].map((z): XY => [(a[0] + b[0]) / 2 + v[0] * z * 26, (a[1] + b[1]) / 2 + v[1] * z * 24]), C.green);
    });
    // ------------------------------------------------ dây và ròng rọc
    const turn = wheels.map(() => 0);
    const paths = ropes.map((nodes, k) => {
      const legs: {p: XY; q: XY; u: XY}[] = [];
      nodes.slice(1).forEach((b, j) => {
        const a = nodes[j];
        const [ca, cb] = [nodeAt(a, p, d), nodeAt(b, p, d)];
        legs.push(tangent(ca, a.t === 'wheel' ? wheels[a.i].r : 0, a.t === 'wheel' ? a.side : 0, cb, b.t === 'wheel' ? wheels[b.i].r : 0, b.t === 'wheel' ? b.side : 0));
      });
      const first = nodes[0];
      const run = 'i' in first && first.t !== 'wheel' && first.t !== 'axle' ? d[first.i] * (legs[0].u[0] * wayOf(first.i, p)[0] + legs[0].u[1] * wayOf(first.i, p)[1]) : 0;
      nodes.forEach((n) => n.t === 'wheel' && (turn[n.i] = (-n.side * run) / wheels[n.i].r + (wheels[n.i].by >= 0 ? (n.side * d[wheels[n.i].by]) / wheels[n.i].r : 0)));
      return {nodes, legs, slack: rig.ropes[k] && !slow && loose(q, k)};
    });
    wheels.forEach((w, i) => {
      const [x, y] = wheelAt(i, d);
      out.push(...pulley(x, y, w.r, undefined, turn[i]));
    });
    paths.forEach(({nodes, legs, slack}, k) => {
      const pts: XY[] = [];
      legs.forEach((g, j) => {
        const n = nodes[j];
        if (n.t === 'wheel') {
          const c = wheelAt(n.i, d);
          const [a0, a1] = [legs[j - 1].q, g.p].map((z) => Math.atan2(z[1] - c[1], z[0] - c[0]));
          // quay theo chiều dây chạy
          const cw = n.side > 0 ? 1 : -1;
          let sweep = (a1 - a0) * cw;
          while (sweep < 0) sweep += 2 * Math.PI;
          if (sweep > 1.9 * Math.PI) sweep = 0;
          for (let z = 0; z <= 14; z++) pts.push([c[0] + wheels[n.i].r * Math.cos(a0 + (cw * sweep * z) / 14), c[1] + wheels[n.i].r * Math.sin(a0 + (cw * sweep * z) / 14)]);
        }
        const L = Math.hypot(g.q[0] - g.p[0], g.q[1] - g.p[1]);
        // dây chùng: lượn sóng nhẹ
        const m = slack ? 12 : 1;
        for (let z = 0; z <= m; z++) {
          const w = slack ? 5 * Math.sin((z / m) * Math.PI * 3) * Math.min(1, L / 60) : 0;
          pts.push([g.p[0] + ((g.q[0] - g.p[0]) * z) / m + perp(g.u)[0] * w, g.p[1] + ((g.q[1] - g.p[1]) * z) / m + perp(g.u)[1] * w]);
        }
      });
      out.push(poly(pts, {stroke: '#5E4322', w: 4.2, close: false}), poly(pts, {stroke: '#D9B382', w: 1.7, close: false}));
      // số lực căng đặt ở đoạn dây dài nhất
      const g = [...legs].sort((a, b) => Math.hypot(b.q[0] - b.p[0], b.q[1] - b.p[1]) - Math.hypot(a.q[0] - a.p[0], a.q[1] - a.p[1]))[0];
      const n = perp(g.u);
      const side = Math.abs(n[1]) > 0.5 ? (n[1] < 0 ? 1 : -1) : n[0] * (g.p[0] - 320) > 0 ? 1 : -1;
      if (p.f) {
        const say = slack ? 'dây chùng' : `T${idx(k, ropes.length)} = ${f2(q.T[k])} N`;
        const reach = (Math.abs(n[0]) * say.length * 7 + Math.abs(n[1]) * 14) / 2 + 6;
        L.note(say, [0, 26].flatMap((far) => [0.5, 0.3, 0.7, 0.15, 0.85].flatMap((z) => [side, -side].map((w): XY => [g.p[0] + (g.q[0] - g.p[0]) * z + n[0] * w * (reach + far), g.p[1] + (g.q[1] - g.p[1]) * z + n[1] * w * (reach + far)]))), slack ? '#5B5F66' : C.purple, 13);
        // dây kéo vật ở chỗ buộc
        const end = legs[legs.length - 1];
        if (!slack && nodes[0].t === 'body') act(legs[0].p, legs[0].u, q.T[k], '', C.purple);
        if (!slack && nodes[nodes.length - 1].t === 'body') act(end.q, [-end.u[0], -end.u[1]], q.T[k], '', C.purple);
      }
      const hand = nodes.findIndex((z) => z.t === 'hand');
      if (hand >= 0) {
        const end = hand ? legs[legs.length - 1] : legs[0];
        const u: XY = hand ? end.u : [-end.u[0], -end.u[1]];
        const tip: XY = hand ? end.q : end.p;
        const far = slow ? p.s * rig.unit : 0;
        const h: XY = [tip[0] + u[0] * far, tip[1] + u[1] * far];
        out.push(ln(tip[0], tip[1], h[0], h[1], {stroke: '#5E4322', w: 4.2}), ln(tip[0], tip[1], h[0], h[1], {stroke: '#D9B382', w: 1.7}), {t: 'circle', cx: h[0], cy: h[1], r: 8, stroke: '#5E4322', w: 4}, gripMark(h[0], h[1]));
        act([h[0] + u[0] * 10, h[1] + u[1] * 10], u, q.T[k], `F = ${f1(q.T[k], 1)} N`, C.red);
      }
    });
    // ------------------------------------------------ vật và lực
    bodies.forEach((b, i) => {
      const c = posOf(i, p, d);
      const m = rig.movers[i];
      const w = wayOf(i, p);
      const u: XY = m.on >= 0 && w[0] < 0 ? [-w[0], -w[1]] : m.on >= 0 ? w : [1, 0];
      if (m.on >= 0 && surfaces[m.on].flat && m.over === undefined) out.push(...groundShadow(c[0], c[1] + b.h / 2, b.w * 0.55, 3));
      // hiện lực thì tên vật lùi về góc trên, chừa đường cho các mũi tên đi từ tâm
      const inner = p.f ? undefined : name(i);
      out.push(...(b.round ? ball(c[0], c[1], Math.min(b.w, b.h) / 2, COLORS[i], inner) : box3(c, u, b.w / 2, b.h / 2, COLORS[i], {label: inner, grain: true, size: Math.min(15, b.h * 0.55)})));
      if (p.f) out.push(txt(c[0] - u[0] * b.w * 0.25 + u[1] * b.h * 0.2, c[1] - u[1] * b.w * 0.25 - u[0] * b.h * 0.2 + 4, name(i), {size: 13, bold: true, fill: '#FFFFFF'}));
      if (i === grab && canGrab) out.push(gripMark(c[0], c[1]));
    });
    if (p.f) {
      bodies.forEach((b, i) => {
        const c = posOf(i, p, d);
        const m = rig.movers[i];
        const w = wayOf(i, p);
        act(c, [0, 1], massOf(rig, p, i) * G, `P${idx(i, nb)}`, C.blue, b.w / 2 + 8);
        if (m.on >= 0) {
          const n = perp(w[0] < 0 ? [-w[0], -w[1]] : w);
          const on = rig.movers.findIndex((z) => z.over === i);
          const aside = on < 0 ? 0 : (posOf(on, p, d)[0] > c[0] ? -0.4 : 0.4) * b.w; // vật khác nằm trên lưng thì N dời sang bên cho khỏi lẫn
          act([c[0] + (n[0] * b.h) / 2 + aside, c[1] + (n[1] * b.h) / 2], n, q.N[i], `N${idx(i, nb)}`, C.green, 14);
          const g = Math.sign(q.fr[i]);
          // ma sát ở mặt tiếp xúc, vẽ từ mép vật ra ngoài cho khỏi khuất
          act([c[0] - (n[0] * b.h) / 2 + n[0] * 4 + (w[0] * g * b.w) / 2, c[1] - (n[1] * b.h) / 2 + n[1] * 4 + (w[1] * g * b.w) / 2], [w[0] * g, w[1] * g], Math.abs(q.fr[i]), 'Fms', '#B4540A', 26);
        }
      });
      springs.forEach((s, i) => {
        const F = q.spring[i];
        for (const [me, to] of [[s.a, s.b], [s.b, s.a]] as const) {
          if (me.t !== 'body') continue;
          const [a, b] = [nodeAt(me, p, d), nodeAt(to, p, d)];
          const z = (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * (Math.sign(F) || 1);
          act(a, [(b[0] - a[0]) / z, (b[1] - a[1]) / z], Math.abs(F), `Fđh${idx(i, springs.length)}`, C.red, 20, F < 0);
        }
      });
    }
    pushes.forEach((z, i) => {
      const [c, b] = [posOf(z.i, p, d), bodies[z.i]];
      act([c[0] + (z.dx * b.w) / 2, c[1] + (z.dy * b.h) / 2], [z.dx, z.dy], p[`F${i + 1}`], `F${idx(i, pushes.length)}`, C.red);
    });
    out.push(txt(W / 2, H - 14, say(p, q, t), {size: 15, bold: true, fill: moving(q) || (live && !!p.x0 && spr) ? C.green : '#B45309'}));
    // mọi lực cùng một tỉ lệ, dài hơn là lớn hơn; lò xo thì lấy lực lớn nhất trong cả chu kì để tỉ lệ không đổi khi vật dao động
    const swing = springs.flatMap((_, i) => {
      const mid = p[`k${i + 1}`] * rig.springs[i].c.reduce((z, [j, c]) => z + c * simOf(p).rest[j], 0);
      const top = stateOf(p, 0).spring[i];
      return [Math.abs(top), Math.abs(2 * mid - top)];
    });
    const big = Math.max(1e-6, ...arrows.map((z) => z.F), ...swing);
    const room = Math.min(...arrows.map(({o, d: [x, y], F}) => (Math.min(x > 0 ? (W - 6 - o[0]) / x : x < 0 ? (6 - o[0]) / x : 1e4, y > 0 ? (H - 6 - o[1]) / y : y < 0 ? (6 - o[1]) / y : 1e4)) / F));
    const k = Math.min(62 / big, Math.max(room, 24 / big));
    // lực đẩy (lò xo bị nén): mũi tên chạm vào vật từ phía lò xo, không đâm vào trong vật
    arrows.forEach((z) => L.force(z.push ? [z.o[0] - z.d[0] * z.F * k, z.o[1] - z.d[1] * z.F * k] : z.o, z.d, z.F * k, z.name, z.col, undefined, z.clear, z.push ? 'e' : 'o'));
    return L.done();
  };

  // ---------------------------------------------------------------- lời
  const moving = (q: RigState) => q.v.some((v, i) => i < nb && Math.abs(v) > 0.004);
  const wayName = (i: number, v: number): string => {
    const m = rig.movers[i];
    if (m.on === -1) return v > 0 ? 'đi xuống' : 'đi lên';
    if (m.on >= 0 && !surfaces[m.on].flat) return v > 0 ? 'trượt xuống dốc' : 'được kéo lên dốc';
    return v > 0 ? 'sang phải' : 'sang trái';
  };
  const say = (p: P, q: RigState, t: number): string => {
    if (slow) return p.s > 0 ? `Tay kéo ${f2(p.s)} m dây, ${name(grab)} lên ${f2(Math.abs(shift(p, q)[grab] / rig.unit))} m` : 'Cầm đầu dây rồi kéo chậm';
    if (still) return 'Hệ đứng yên: các lực trên mỗi vật cân bằng nhau';
    if (spr && p.x0) return t < 1e-3 ? `Đang giữ ${name(grab)} lệch, buông ra là dao động` : `${name(grab)} dao động quanh vị trí cân bằng`;
    if (t < 1e-3 && q.a.some((a, i) => i < nb && Math.abs(a) > 5e-3)) return 'Đang được giữ yên, buông ra là chuyển động';
    if (live && ended(p, t) && moving(q)) return 'Một vật đã hết đường, vật còn lại đi nốt theo đà';
    const gone = q.v.map((v, i) => ({v, i})).filter(({v, i}) => i < nb && Math.abs(v) > 0.004);
    if (!gone.length) return bodies.some((_, i) => q.stop[i]) ? 'Vật đã đi hết đường, hệ dừng lại' : spr ? 'Hệ ở vị trí cân bằng: kéo vật lệch rồi buông' : rig.movers.some((m, i) => m.on >= 0 && Math.abs(q.fr[i]) > 0.01) ? 'Ma sát nghỉ giữ được: hệ đứng yên' : 'Các lực cân bằng: hệ đứng yên';
    return gone.slice(0, 3).map(({v, i}) => `${name(i)} ${wayName(i, v)}`).join(', ');
  };
  const eq = (p: P) => stateOf(p, 0);
  /** gọi vật bằng chỗ của nó, nghe là biết vật nào; trùng nhau thì thêm tên */
  const kindOf = (i: number) => { const m = rig.movers[i]; return m.on < 0 ? 'vật treo' : m.over !== undefined ? 'vật nằm trên' : surfaces[m.on].flat ? 'vật trên mặt ngang' : 'vật trên dốc'; };
  const who = (i: number) => (nb < 2 ? 'vật' : bodies.some((_, j) => j !== i && kindOf(j) === kindOf(i)) ? `${kindOf(i)} ${name(i)}` : kindOf(i));
  const cap = (z: string) => z[0].toUpperCase() + z.slice(1);
  const gain = (p: P) => { const q = eq(p); const k = rig.ropes.findIndex((z) => z.hand); return q.T[k] > 1e-3 ? bodies.reduce((s, _, i) => s + massOf(rig, p, i) * G * (rig.movers[i].on === -1 ? 1 : Math.sin(slopeOf(rig, p, i))), 0) / q.T[k] : 0; };
  const tell = (p: P, t: number): string => {
    const q = stateOf(p, t);
    if (slow) {
      const g = gain(p);
      return `${p.s > 0 ? 'Tay kéo dây thật chậm, vật lên theo từng chút.' : 'Vật đang treo yên, tay giữ đầu dây.'} ${g > 1.05 ? `Nhờ nhiều nhánh dây cùng đỡ, tay chỉ phải kéo nhẹ đi chừng ${f1(g, 1)} lần, bù lại phải kéo dây dài hơn bấy nhiêu lần.` : g > 0.95 ? 'Ròng rọc chỉ đổi hướng kéo, tay phải dùng lực bằng cả trọng lượng của vật.' : 'Cách mắc này lại bắt tay kéo mạnh hơn trọng lượng của vật, bù lại vật đi nhanh hơn đầu dây.'}`;
    }
    if (still) {
      const k = q.T.indexOf(Math.max(...q.T));
      const least = Math.min(...q.T);
      return `Mọi vật đứng yên vì bị dây giữ lại, lực kéo của dây vừa đủ chống trọng lực. ${ropes.length > 1 && q.T[k] > 1.05 * least ? `Dây T${idx(k, ropes.length)} căng nhất vì phải giữ nhiều nhất.` : 'Vật càng nặng dây càng căng.'}`;
    }
    if (spr) {
      if (!p.x0) return 'Hệ đứng yên ở vị trí cân bằng, lò xo vừa đủ giữ vật. Kéo vật lệch đi rồi buông, nó sẽ dao động.';
      if (t < 1e-3) return `Tay đang giữ ${who(grab)} lệch khỏi chỗ cân bằng. Buông ra, lò xo kéo nó về rồi nó theo đà vượt sang phía kia.`;
      const z = T(p);
      return `${cap(who(grab))} dao động qua lại${z ? (z < 0.5 ? ' rất nhanh, như rung' : `, mỗi lượt khoảng ${f1(z, 1)} giây`) : ', lúc mạnh lúc yếu vì nhiều vật cùng dao động'}. Càng xa chỗ cân bằng lò xo kéo về càng mạnh; qua chỗ cân bằng thì nó nhanh nhất.`;
    }
    if (ended(p, t)) return nb > 1 ? 'Một vật đã đi hết đường của nó nên cả hệ không chạy tiếp được nữa. Vật còn lại chỉ nhích nốt theo đà rồi dừng.' : 'Vật đã đi hết đường của nó nên dừng lại, không còn chuyển động nữa.';
    const held = t < 1e-3;
    // vật treo đang xuống kể trước: chính nó kéo các vật khác
    const go = q.v.map((v, i) => ({i, v: held ? q.a[i] : v})).filter(({i, v}) => i < nb && Math.abs(v) > (held ? 5e-3 : 0.004)).sort((a, b) => +(rig.movers[b.i].on < 0 && b.v > 0) - +(rig.movers[a.i].on < 0 && a.v > 0));
    if (!go.length) return rig.movers.some((m, i) => m.on >= 0 && Math.abs(q.fr[i]) > 0.01) ? 'Cả hệ đứng yên. Vẫn có lực muốn kéo hệ đi, nhưng ma sát nghỉ ghì lại mạnh đúng bằng thế nên không vật nào nhúc nhích.' : 'Cả hệ đứng yên, lực kéo về hai phía vừa bằng nhau.';
    const does = ({i, v}: {i: number; v: number}) => wayName(i, v).replace(/^sang/, 'đi sang');
    const ways = [...new Set(go.map((z) => {
      const same = go.filter((y) => kindOf(y.i) === kindOf(z.i) && does(y) === does(z));
      return `${same.length > 1 ? `${['', '', 'hai', 'ba', 'bốn', 'năm'][same.length] ?? 'các'} ${kindOf(z.i)}` : who(z.i)} ${does(z)}`;
    }))].slice(0, 3).join(', ');
    if (held) return `Hệ đang được giữ yên. Buông ra thì ${ways}.`;
    // hết lực kéo (vật kia chạm chỗ chặn, dây chùng) thì vật còn lại đi theo đà
    if (q.a[go[0].i] * go[0].v < -0.02) return `${cap(ways)} theo đà và chậm dần. ${q.T.some((_, i) => loose(q, i)) ? 'Dây đã chùng nên không còn gì kéo nó đi nữa.' : 'Lực cản lại đang lớn hơn lực kéo đi.'}`;
    const a = Math.abs(q.a[go[0].i]);
    const rate = a > 6 ? 'nhanh gần như rơi' : a > 1.5 ? 'mỗi lúc một nhanh' : a > 0.02 ? 'nhanh lên từ từ' : 'đều đều';
    const down = go.find(({i, v}) => rig.movers[i].on === -1 && v > 0 && q.a[i] > 0.02);
    return `${cap(ways)}, ${rate}.${down ? ` Dây níu ${who(down.i)} yếu hơn trọng lượng của nó, nên nó xuống được và kéo cả hệ theo.` : pushes.length ? ' Lực kéo thắng ma sát nên hệ nhanh dần.' : ''}`;
  };
  const T = (p: P) => periodOf(rig, p);
  const acc = (q: RigState, i: number) => (Math.abs(q.a[i]) < 5e-4 ? 'a = 0' : `a = ${f2(Math.abs(q.a[i]))} m/s²`);
  const readouts: SceneData['readouts'] = [
    ...(live && !spr ? bodies.map((_, i) => ({label: `Vật ${name(i)}`, value: (p: P, t: number) => {
      const q = stateOf(p, t);
      const way = Math.abs(q.v[i]) > 0.004 ? `, ${wayName(i, q.v[i])} với v = ${f2(Math.abs(q.v[i]))} m/s` : Math.abs(q.a[i]) < 5e-4 ? ', đang đứng yên' : ', vừa buông tay';
      return acc(q, i) + way;
    }})) : []),
    ...(spr ? [{label: 'Chu kì dao động', value: (p: P) => { const z = T(p); return z ? `${sig4(z)} s` : 'hệ dao động phức hợp, không có một chu kì chung'; }}] : []),
    ...(live && spr ? [{label: `Li độ của ${name(grab)}`, value: (p: P, t: number) => `${f1((shift(p, stateOf(p, t))[grab] / rig.unit) * 100, 1)} cm`}, {label: `Tốc độ của ${name(grab)}`, value: (p: P, t: number) => `${f1(Math.abs(stateOf(p, t).v[grab]) * 100, 1)} cm/s`}] : []),
    ...springs.map((_, i) => ({label: `Lò xo k${idx(i, springs.length)}`, value: (p: P, t: number) => {
      const F = stateOf(p, t).spring[i];
      return Math.abs(F) < 0.005 ? 'không biến dạng, lực đàn hồi 0 N' : `${F > 0 ? 'dãn' : 'nén'} ${f1((Math.abs(F) / p[`k${i + 1}`]) * 100, 1)} cm, lực đàn hồi ${f2(Math.abs(F))} N`;
    }})),
    ...ropes.map((_, i) => ({label: rig.ropes[i].hand ? 'Lực tay kéo dây' : `Lực căng dây T${idx(i, ropes.length)}`, value: (p: P, t: number) => { const z = stateOf(p, t).T[i]; return z < 1e-3 ? '0 N, dây chùng' : `${f2(z)} N`; }})),
    ...rig.movers.flatMap((m, i) => (m.t === 'body' && m.on >= 0 && !spr ? [{label: m.over !== undefined ? `Ma sát giữa ${name(i)} và ${name(m.over)}` : `Ma sát của mặt đỡ lên ${name(i)}`, value: (p: P, t: number) => {
      const q = stateOf(p, t);
      const mu = m.over !== undefined ? p.mu2 : p.mu;
      if (Math.abs(q.fr[i]) < 1e-3) return '0 N';
      const top = mu * q.N[i];
      const by = (z: number[]) => Math.abs(z[i] - (m.over !== undefined ? z[m.over] : 0));
      return `${f2(Math.abs(q.fr[i]))} N, ${by(q.v) > 0.004 || by(q.a) > 5e-3 ? 'ma sát trượt' : `ma sát nghỉ (tối đa ${f2(top)} N)`}`;
    }}] : [])),
    ...rig.pairs.map(([a, b], i) => ({label: `Lực ép giữa ${name(a)} và ${name(b)}`, value: (p: P, t: number) => `${f2(stateOf(p, t).touch[i])} N`})).filter((_, i) => rig.pairs[i][2] === 0),
    ...(slow ? [{label: 'Lợi về lực', value: (p: P) => { const g = gain(p); return g ? `${f1(g, 2)} lần, thiệt ${f1(g, 2)} lần về đường đi` : '–'; }}, {label: 'Công của tay', value: (p: P) => `${f1(eq(p).T[rig.ropes.findIndex((z) => z.hand)] * p.s, 1)} J`}] : []),
  ];

  const mTop = spr ? 2 : 10;
  const sliders: PresetParam[] = [
    ...(slow ? [slider('s', 'Đoạn dây đã kéo', 'm', 0, 1.2, 0.01, 0)] : []),
    ...bodies.map((_, i) => slider(`m${i + 1}`, `Khối lượng ${name(i)}`, 'kg', spr ? 0.05 : 0.5, mTop, spr ? 0.05 : 0.5, num[`m${i + 1}`])),
    ...springs.map((_, i) => slider(`k${i + 1}`, `Độ cứng k${idx(i, springs.length)}`, 'N/m', 10, 200, 5, num[`k${i + 1}`])),
    ...pushes.map((_, i) => slider(`F${i + 1}`, `Lực kéo F${idx(i, pushes.length)}`, 'N', 0, 60, 1, num[`F${i + 1}`])),
    ...rig.ropes.flatMap((q, i) => (q.hand && `H${i + 1}` in num ? [slider(`H${i + 1}`, 'Lực tay kéo dây', 'N', 0, 100, 1, num[`H${i + 1}`])] : [])),
    ...slopes.map(({i}) => slider(`al${i}`, `Góc nghiêng${slopes.length > 1 ? (surfaces[i].toe!.x < surfaces[i].top!.x ? ' bên trái' : ' bên phải') : ''}`, '°', minAl(i), 75, 1, num[`al${i}`])),
    ...('mu' in num && !spr ? [slider('mu', 'Hệ số ma sát với mặt đỡ', '', 0, 1, 0.05, num.mu)] : []),
    ...('mu2' in num ? [slider('mu2', 'Hệ số ma sát giữa hai vật', '', 0, 1, 0.05, num.mu2)] : []),
    ...(canGrab ? [spr ? slider('x0', `Tay kéo ${name(grab)} lệch`, 'cm', -6, 6, 0.5, 4) : slider('x0', `Tay giữ ${name(grab)} lệch`, 'm', -0.5, 0.5, 0.05, 0)] : []),
  ];
  return {
    viewBox: [W, H],
    sliders,
    toggles: [{key: 'f', label: 'Hiện các lực', value: !spr}],
    ...(live ? {time: {max: MAX, loop: spr, autoplay: spr, label: 'Thời gian', unit: 's'}} : {}),
    draw,
    readouts,
    tell,
    ...(slow ? {grip: {key: 's', name: 'đầu dây'}} : canGrab ? {grip: {key: 'x0', name: `vật ${name(grab)}`, release: 'play' as const}} : {}),
    tryIt: spr ? 'Kéo vật lệch rồi buông tay. Sau đó đổi độ cứng của một lò xo và so chu kì.' : slow ? 'Cầm đầu dây kéo chậm, so đoạn dây đã kéo với độ cao vật lên.' : still ? 'Tăng khối lượng của vật dưới cùng và xem dây nào căng thêm.' : 'Đoán vật nào đi về đâu rồi bấm chạy. Sau đó đổi khối lượng để hệ đi theo chiều ngược lại.',
    see: spr ? 'Lò xo ghép song song thì cứng hơn, ghép nối tiếp thì mềm hơn. Biên độ không đổi chu kì.' : slow ? 'Lợi bao nhiêu lần về lực thì thiệt bấy nhiêu lần về đường đi. Công không đổi.' : still ? 'Mỗi dây chịu tổng trọng lượng của mọi vật treo dưới nó.' : 'Khi hệ có gia tốc, lực căng dây khác trọng lượng của vật treo.',
    note: `Lấy g = 10 m/s². Dây không dãn; bỏ qua khối lượng dây, ròng rọc${spr ? ', lò xo và ma sát' : ''}.${live && !spr ? ' Vật đi hết đường thì dừng, không nảy.' : ''}`,
  };
}
