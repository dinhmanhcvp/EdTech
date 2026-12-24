/** Hệ cơ học vừa vẽ → mô hình chạy được: giữ đúng bố cục đã vẽ, mọi số lấy từ `rig.ts`. */
import {C, WOOD, coil, f1, f2, gripMark, groundShadow, ln, poly, pulley, sig4, txt} from '../presets/sceneKit';
import type {P, PresetParam, SceneData, Shape} from '../presets/types';
import type {Pt} from './ink';
import {BLUE, RUST, ball, box3, force, support, wedge, type XY} from './look';
import type {Fig} from './mech';
import type {Node, RigFig} from './readRig';
import {G, freedom, massOf, periodOf, rigSim, slopeOf, type RigState} from './rig';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const COLORS = [WOOD, BLUE, RUST, '#6E9B7B', '#8B79B5'];
const perp = (u: XY): XY => [u[1], -u[0]];
const slider = (key: string, label: string, unit: string, min: number, max: number, step: number, value: number): PresetParam => ({key, label, unit, min: Math.min(min, value), max: Math.max(max, value > max ? value * 1.5 : max), step: Math.abs(value / step - Math.round(value / step)) < 1e-6 ? step : step / 100, value});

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
  /** chỗ ban đầu của tâm vật i */
  const homeOf = (i: number, p: P): XY => {
    const b = bodies[i];
    const m = rig.movers[i];
    if (m.on < 0 || surfaces[m.on].flat) return [b.x, b.y];
    const s = steep(m.on, p);
    const t0 = surfaces[m.on].top!;
    const e0 = surfaces[m.on].toe!;
    const L0 = Math.hypot(e0.x - t0.x, e0.y - t0.y);
    const u0: XY = [(e0.x - t0.x) / L0, (e0.y - t0.y) / L0];
    const far = (b.x - t0.x) * u0[0] + (b.y - t0.y) * u0[1];
    const up = perp(u0[0] < 0 ? [-u0[0], -u0[1]] : u0);
    const off = (b.x - t0.x) * up[0] + (b.y - t0.y) * up[1];
    const n = perp(s.u[0] < 0 ? [-s.u[0], -s.u[1]] : s.u);
    const at = Math.min(far, s.len - b.w * 0.6);
    return [s.top[0] + s.u[0] * at + n[0] * off, s.top[1] + s.u[1] * at + n[1] * off];
  };

  // ---------------------------------------------------------------- chuyển động
  let memo: {key: string; sim: ReturnType<typeof rigSim>} | null = null;
  const simOf = (p: P) => {
    const key = JSON.stringify(p);
    if (memo?.key !== key) {
      const by = canGrab ? (p.x0 ?? 0) / (spr ? 100 : 1) : 0;
      const w = {...lim, movers: lim.movers.map((m, i) => (m.t === 'body' && m.on >= 0 && !surfaces[m.on].flat ? {...m, hi: Math.max(0, Math.min(m.hi, steep(m.on, p).len))} : m))};
      memo = {key, sim: rigSim(w, p, by ? {i: grab, by} : undefined, slow ? p.s : 0)};
    }
    return memo.sim;
  };
  const MAX = spr ? 20 : 6;
  const stateOf = (p: P, t: number): RigState => simOf(p).at(live ? (spr ? t % MAX : Math.min(t, MAX)) : 0);
  const shift = (p: P, q: RigState) => q.s.map((s, i) => (s - (spr || slow ? simOf(p).rest[i] : 0)) * rig.unit);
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
      out.push(poly(arc, {stroke: C.orange, w: 2, close: false}), txt(k.toe[0] - k.dir * (r + 22) * Math.cos(k.a / 2), k.toe[1] - (r + 22) * Math.sin(k.a / 2) + 5, `${f1(p[`al${i}`], 1)}°`, {size: 13, bold: true, fill: C.orange, halo: true}));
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
      out.push(txt((a[0] + b[0]) / 2 + v[0] * o * 26, (a[1] + b[1]) / 2 + v[1] * o * 24 + 5, `k${idx(i, springs.length)}`, {size: 14, bold: true, fill: C.green, halo: true}));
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
      const flat = Math.abs(n[1]) > 0.5;
      if (p.f) out.push(txt((g.p[0] + g.q[0]) / 2 + n[0] * side * 12, (g.p[1] + g.q[1]) / 2 + n[1] * side * 12 + (flat ? 0 : 5), slack ? 'dây chùng' : `T${idx(k, ropes.length)} = ${f2(q.T[k])} N`, {size: 12.5, bold: true, fill: slack ? C.grey : C.purple, halo: true, anchor: flat ? 'middle' : n[0] * side > 0 ? 'start' : 'end'}));
      const hand = nodes.findIndex((z) => z.t === 'hand');
      if (hand >= 0) {
        const end = hand ? legs[legs.length - 1] : legs[0];
        const u: XY = hand ? end.u : [-end.u[0], -end.u[1]];
        const tip: XY = hand ? end.q : end.p;
        const far = slow ? p.s * rig.unit : 0;
        const h: XY = [tip[0] + u[0] * far, tip[1] + u[1] * far];
        out.push(ln(tip[0], tip[1], h[0], h[1], {stroke: '#5E4322', w: 4.2}), ln(tip[0], tip[1], h[0], h[1], {stroke: '#D9B382', w: 1.7}), {t: 'circle', cx: h[0], cy: h[1], r: 8, stroke: '#5E4322', w: 4}, ...force(h, u, 40, `F = ${f1(q.T[k], 1)} N`, C.red), gripMark(h[0], h[1]));
      }
    });
    // ------------------------------------------------ vật và lực
    bodies.forEach((b, i) => {
      const c = posOf(i, p, d);
      const m = rig.movers[i];
      const w = wayOf(i, p);
      const u: XY = m.on >= 0 && w[0] < 0 ? [-w[0], -w[1]] : m.on >= 0 ? w : [1, 0];
      if (m.on >= 0 && surfaces[m.on].flat && m.over === undefined) out.push(...groundShadow(c[0], c[1] + b.h / 2, b.w * 0.55, 3));
      out.push(...(b.round ? ball(c[0], c[1], Math.min(b.w, b.h) / 2, COLORS[i], `${name(i)}`) : box3(c, u, b.w / 2, b.h / 2, COLORS[i], {label: name(i), grain: true, size: Math.min(15, b.h * 0.55)})));
      if (i === grab && canGrab) out.push(gripMark(c[0], c[1]));
    });
    if (p.f) {
      const big = Math.max(...bodies.map((_, i) => massOf(rig, p, i) * G), ...q.T, 1);
      const len = (F: number) => (F < 0.01 * big ? 0 : 18 + (46 * Math.min(F, big)) / big);
      bodies.forEach((b, i) => {
        const c = posOf(i, p, d);
        const m = rig.movers[i];
        const w = wayOf(i, p);
        out.push(...force(c, [0, 1], len(massOf(rig, p, i) * G), `P${idx(i, nb)}`, C.blue, m.on >= 0 ? 1 : 0));
        if (m.on >= 0) {
          const n = perp(w[0] < 0 ? [-w[0], -w[1]] : w);
          out.push(...force([c[0] + (n[0] * b.h) / 2, c[1] + (n[1] * b.h) / 2], n, len(q.N[i]) * 0.8, `N${idx(i, nb)}`, C.green));
          if (Math.abs(q.fr[i]) > 0.02 * big) {
            const s = Math.sign(q.fr[i]);
            out.push(...force([c[0] - (n[0] * b.h) / 2, c[1] - (n[1] * b.h) / 2 - 3], [w[0] * s, w[1] * s], len(Math.abs(q.fr[i])), 'Fms', C.orange));
          }
        }
      });
      springs.forEach((s, i) => {
        const F = q.spring[i];
        for (const [me, to] of [[s.a, s.b], [s.b, s.a]] as const) {
          if (me.t !== 'body') continue;
          const [a, b] = [nodeAt(me, p, d), nodeAt(to, p, d)];
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const g = Math.sign(F) || 1;
          out.push(...force(a, [((b[0] - a[0]) / L) * g, ((b[1] - a[1]) / L) * g], len(Math.abs(F)) * 0.8, `Fđh${idx(i, springs.length)}`, C.red, 1));
        }
      });
    }
    pushes.forEach((z, i) => {
      const [c, b] = [posOf(z.i, p, d), bodies[z.i]];
      const F = p[`F${i + 1}`];
      if (F > 0) out.push(...force([c[0] + (z.dx * b.w) / 2, c[1] + (z.dy * b.h) / 2], [z.dx, z.dy], 30 + Math.min(50, F), `F${idx(i, pushes.length)}`, C.red));
    });
    out.push(txt(W / 2, H - 14, say(p, q), {size: 15, bold: true, fill: moving(q) ? C.green : '#B45309'}));
    return out;
  };

  // ---------------------------------------------------------------- lời
  const moving = (q: RigState) => q.v.some((v, i) => i < nb && Math.abs(v) > 0.004);
  const wayName = (i: number, v: number): string => {
    const m = rig.movers[i];
    if (m.on === -1) return v > 0 ? 'đi xuống' : 'đi lên';
    if (m.on >= 0 && !surfaces[m.on].flat) return v > 0 ? 'trượt xuống dốc' : 'được kéo lên dốc';
    return v > 0 ? 'sang phải' : 'sang trái';
  };
  const say = (p: P, q: RigState): string => {
    if (slow) return p.s > 0 ? `Tay kéo ${f2(p.s)} m dây, ${name(grab)} lên ${f2(Math.abs(shift(p, q)[grab] / rig.unit))} m` : 'Cầm đầu dây rồi kéo chậm';
    if (still) return 'Hệ đứng yên: các lực trên mỗi vật cân bằng nhau';
    const gone = q.v.map((v, i) => ({v, i})).filter(({v, i}) => i < nb && Math.abs(v) > 0.004);
    if (!gone.length) return bodies.some((_, i) => q.stop[i]) ? 'Vật đã đi hết đường, hệ dừng lại' : spr ? 'Hệ ở vị trí cân bằng: kéo vật lệch rồi buông' : rig.movers.some((m, i) => m.on >= 0 && Math.abs(q.fr[i]) > 0.01) ? 'Ma sát nghỉ giữ được: hệ đứng yên' : 'Các lực cân bằng: hệ đứng yên';
    return gone.slice(0, 3).map(({v, i}) => `${name(i)} ${wayName(i, v)}`).join(', ');
  };
  const eq = (p: P) => stateOf(p, 0);
  const T = (p: P) => periodOf(rig, p);
  const acc = (q: RigState, i: number) => (Math.abs(q.a[i]) < 5e-4 ? 'a = 0' : `a = ${f2(Math.abs(q.a[i]))} m/s²`);
  const readouts: SceneData['readouts'] = [
    ...(live && !spr ? bodies.map((_, i) => ({label: `Vật ${name(i)}`, value: (p: P, t: number) => {
      const q = stateOf(p, t);
      const way = Math.abs(q.v[i]) > 0.004 ? `, ${wayName(i, q.v[i])} với v = ${f2(Math.abs(q.v[i]))} m/s` : ', đang đứng yên';
      return acc(q, i) + way;
    }})) : []),
    ...(spr ? [{label: 'Chu kì dao động', value: (p: P) => { const z = T(p); return z ? `${sig4(z)} s` : 'hệ dao động phức hợp, không có một chu kì chung'; }}] : []),
    ...(live && spr ? [{label: `Li độ của ${name(grab)}`, value: (p: P, t: number) => `${f1((shift(p, stateOf(p, t))[grab] / rig.unit) * 100, 1)} cm`}, {label: `Tốc độ của ${name(grab)}`, value: (p: P, t: number) => `${f1(Math.abs(stateOf(p, t).v[grab]) * 100, 1)} cm/s`}] : []),
    ...springs.map((_, i) => ({label: `Lò xo k${idx(i, springs.length)}`, value: (p: P, t: number) => {
      const F = stateOf(p, t).spring[i];
      return Math.abs(F) < 0.005 ? 'không biến dạng, lực đàn hồi 0 N' : `${F > 0 ? 'dãn' : 'nén'} ${f1((Math.abs(F) / p[`k${i + 1}`]) * 100, 1)} cm, lực đàn hồi ${f2(Math.abs(F))} N`;
    }})),
    ...ropes.map((_, i) => ({label: rig.ropes[i].hand ? 'Lực tay kéo dây' : `Lực căng dây T${idx(i, ropes.length)}`, value: (p: P, t: number) => { const z = stateOf(p, t).T[i]; return z < 1e-3 ? '0 N, dây chùng' : `${f2(z)} N`; }})),
    ...rig.movers.flatMap((m, i) => (m.t === 'body' && m.on >= 0 && !spr ? [{label: `Ma sát lên ${name(i)}`, value: (p: P, t: number) => {
      const q = stateOf(p, t);
      const mu = m.over !== undefined ? p.mu2 : p.mu;
      if (Math.abs(q.fr[i]) < 1e-3) return '0 N';
      const top = mu * q.N[i];
      return `${f2(Math.abs(q.fr[i]))} N, ${Math.abs(q.fr[i]) > top - 1e-3 ? 'ma sát trượt' : `ma sát nghỉ (tối đa ${f2(top)} N)`}`;
    }}] : [])),
    ...rig.pairs.map(([a, b], i) => ({label: `Lực ép giữa ${name(a)} và ${name(b)}`, value: (p: P, t: number) => `${f2(stateOf(p, t).touch[i])} N`})).filter((_, i) => rig.pairs[i][2] === 0),
    ...(slow ? [{label: 'Lợi về lực', value: (p: P) => { const q = eq(p); const k = rig.ropes.findIndex((z) => z.hand); const w = bodies.reduce((s, _, i) => s + (rig.movers[i].on === -1 ? massOf(rig, p, i) * G : massOf(rig, p, i) * G * Math.sin(slopeOf(rig, p, i))), 0); return q.T[k] > 1e-3 ? `${f1(w / q.T[k], 2)} lần, thiệt ${f1(w / q.T[k], 2)} lần về đường đi` : '–'; }}, {label: 'Công của tay', value: (p: P) => `${f1(eq(p).T[rig.ropes.findIndex((z) => z.hand)] * p.s, 1)} J`}] : []),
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
    ...(slow ? {grip: {key: 's', name: 'đầu dây'}} : canGrab ? {grip: {key: 'x0', name: `vật ${name(grab)}`, release: 'play' as const}} : {}),
    tryIt: spr ? 'Kéo vật lệch rồi buông tay. Sau đó đổi độ cứng của một lò xo và so chu kì.' : slow ? 'Cầm đầu dây kéo chậm, so đoạn dây đã kéo với độ cao vật lên.' : still ? 'Tăng khối lượng của vật dưới cùng và xem dây nào căng thêm.' : 'Đoán vật nào đi về đâu rồi bấm chạy. Sau đó đổi khối lượng để hệ đi theo chiều ngược lại.',
    see: spr ? 'Lò xo ghép song song thì cứng hơn, ghép nối tiếp thì mềm hơn. Biên độ không đổi chu kì.' : slow ? 'Lợi bao nhiêu lần về lực thì thiệt bấy nhiêu lần về đường đi. Công không đổi.' : still ? 'Mỗi dây chịu tổng trọng lượng của mọi vật treo dưới nó.' : 'Khi hệ có gia tốc, lực căng dây khác trọng lượng của vật treo.',
    note: `Lấy g = 10 m/s². Dây không dãn; bỏ qua khối lượng dây, ròng rọc${spr ? ', lò xo và ma sát' : ''}.${live && !spr ? ' Vật đi hết đường thì dừng, không nảy.' : ''}`,
  };
}
