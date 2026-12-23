/** Cảnh cho các hình đọc thêm: kéo vật trên mặt ngang, ném vật, pin điện hóa, công thức Lewis; và các bài sẵn có mượn theo số liệu của hình. */
import {PRESETS} from '../presets';
import {C, WOOD, arrow, beaker, cylH, f1, f2, gripMark, groundShadow, ln, miniGraph, poly, rad, shadeHex, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import {ball, body, force, support, type XY} from './look';
import type {Fig} from './mech';
import {G, W, slider} from './sceneMech';

/** bài sẵn có, mở đúng số liệu (và phương án) của hình vừa vẽ */
export const borrow = (id: string, pick: S = {}) => (fig: Fig): SceneData => {
  const d = PRESETS[id].data as SceneData;
  const own = {...pick, ...(fig.pick as S | undefined)};
  return {
    ...d,
    flat: true,
    sliders: d.sliders?.map((q) => (Number.isFinite(fig.num[q.key]) ? {...q, value: fig.num[q.key], min: Math.min(q.min, fig.num[q.key]), max: Math.max(q.max, fig.num[q.key])} : q)),
    choices: d.choices?.map((c) => (own[c.key] ? {...c, value: own[c.key]} : c)),
  };
};

// ------------------------------------------------------------------ kéo vật trên mặt ngang
export const pushed = (p: P) => {
  const N = p.m * G;
  const top = p.mu * N;
  const moves = p.F > top + 1e-9;
  return {N, top, moves, fms: moves ? top : p.F, a: moves ? (p.F - top) / p.m : 0};
};
export function pushScene(fig: Fig): SceneData {
  const dir = fig.dir as 1 | -1;
  const H = 400;
  const ROOM = 4;
  const [y, x0] = [236, dir > 0 ? 130 : W - 130];
  const run = (p: P, t: number) => {
    const q = pushed(p);
    const end = q.a > 0 ? Math.sqrt((2 * ROOM) / q.a) : Infinity;
    const tt = Math.min(t, end);
    return {...q, x: 0.5 * q.a * tt * tt, v: q.a * tt, done: t >= end};
  };
  const size = (m: number) => 44 + 16 * Math.cbrt(m);
  const hand = (p: P, x: number): XY => [x + dir * (size(p.m) / 2 + 52 + p.F * 1.1), y - size(p.m) / 2];
  return {
    viewBox: [W, H],
    sliders: [slider('F', 'Lực kéo F', 'N', 0, 60, 0.5, fig.num.F), slider('m', 'Khối lượng vật', 'kg', 0.5, 20, 0.5, fig.num.m), slider('mu', 'Hệ số ma sát μ', '', 0, 0.8, 0.05, fig.num.mu)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}],
    time: {max: 4, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const q = run(p, t);
      const s = size(p.m);
      const x = x0 + dir * q.x * 68;
      const cy = y - s / 2;
      const h = hand(p, x);
      const out: Shape[] = [...support(20, y, W - 20, y, -1), ...groundShadow(x, y, s * 0.55, 4)];
      // mặt sàn càng nhám hạt càng dày
      for (let i = 0; i < Math.round(p.mu * 150); i++) out.push({t: 'circle', cx: 26 + ((i * 61) % 588), cy: y + 1.4, r: 1.3, fill: '#5E4322', o: 0.75});
      for (let i = 1; i <= 4; i++) {
        const g = q.x * (i / 5) ** 2;
        if (q.x - g > 0.12) out.push({t: 'rect', x: x0 + dir * g * 68 - s / 2, y: y - s, w: s, h: s, rx: 3, fill: WOOD, o: 0.1});
      }
      out.push(...body([x, cy], s, false, WOOD, `${f1(p.m, 2)} kg`, [1, 0], true));
      // dây, lực kế nằm ngang: lò xo dãn theo lực, tay cầm vòng ở đầu
      const a = x + dir * (s / 2);
      const [m0, m1] = [a + dir * 18, a + dir * 44];
      const zig: XY[] = Array.from({length: 17}, (_, i) => [m0 + ((h[0] - dir * 10 - m0) * i) / 16, cy + (i % 2 ? 5 : -5)]);
      out.push(ln(a, cy, m0, cy, {stroke: '#5E4322', w: 2.4}), poly(zig, {stroke: '#6F7783', w: 1.8, close: false}), {t: 'rect', x: Math.min(m0, m1), y: cy - 13, w: 26, h: 26, rx: 5, fill: '#F6EFD9', grad: ['#FBF7E8', '#D9CBA0'], stroke: '#7E6A33', sw: 1.4}, {t: 'circle', cx: h[0], cy, r: 10, stroke: '#4A4F58', w: 4});
      if (p.show === 1) {
        const k = Math.min(3, 78 / Math.max(q.N, p.F, 1));
        out.push(...force([x, cy], [0, 1], q.N * k, `P = ${f1(q.N)} N`, C.red, -1), ...force([x, y - s], [0, -1], q.N * k, `N = ${f1(q.N)} N`, C.blue, -1));
        if (p.F > 0) out.push(arrow(h[0] + dir * 14, cy, h[0] + dir * (24 + 60 * (p.F / 60)), cy, C.green, 4), txt(h[0] + dir * 20, cy - 22, `F = ${f1(p.F)} N`, {size: 15, bold: true, fill: C.green, halo: true, anchor: dir > 0 ? 'start' : 'end'}));
        if (q.fms > 0) out.push(arrow(x - dir * (s / 2), y - 5, x - dir * (s / 2 + 12 + q.fms * 1.6), y - 5, C.purple, 4), txt(x - dir * (s / 2 + 8), y - 18, `Fms = ${f1(q.fms)} N`, {size: 14, bold: true, fill: C.purple, halo: true, anchor: dir > 0 ? 'end' : 'start'}));
      }
      out.push(txt(W / 2, 30, p.F === 0 ? 'Cầm vòng lực kế kéo từ từ' : !q.moves ? 'Vật đứng yên: ma sát nghỉ lớn đúng bằng lực kéo' : q.a < 1e-9 ? 'Vật chuyển động thẳng đều' : 'Vật trượt nhanh dần đều', {size: 17, bold: true, fill: q.moves ? C.green : '#B45309'}));
      out.push(...miniGraph(150, 296, 340, 76, (F) => Math.min(F, q.top), 0, 60, C.purple, 'Lực ma sát theo lực kéo F (0 đến 60 N)', p.F, [0, Math.max(q.top * 1.3, 10)]), gripMark(h[0], h[1]));
      return out;
    },
    readouts: [
      {label: 'Phản lực N', value: (p) => `${f1(pushed(p).N)} N`},
      {label: 'Lực ma sát', value: (p) => `${f1(pushed(p).fms)} N (${pushed(p).moves ? 'ma sát trượt' : 'ma sát nghỉ'})`},
      {label: 'Phải kéo hơn', value: (p) => `${f1(pushed(p).top)} N vật mới trượt`},
      {label: 'Gia tốc', value: (p) => `${f2(pushed(p).a)} m/s²`},
      {label: 'Tốc độ lúc này', value: (p, t) => `${f2(run(p, t).v)} m/s`},
    ],
    grip: {key: 'F', name: 'vòng lực kế', release: 'play', at: (p) => [dir > 0 ? 240 + p.F * 5 : 400 - p.F * 5, y - 30], show: (p, _s, t) => hand(p, x0 + dir * run(p, t).x * 68)},
    tryIt: 'Cầm vòng lực kế kéo tăng dần từ 0, đọc số lúc vật vừa trượt.',
    see: 'Khi vật chưa trượt, ma sát nghỉ tăng theo lực kéo. Vật đã trượt thì ma sát không đổi dù kéo mạnh hơn.',
    note: 'Lấy g = 10 m/s², coi ma sát nghỉ cực đại bằng ma sát trượt.',
  };
}

// ------------------------------------------------------------------ ném vật
export const thrown = (p: P) => {
  const [vx, vy] = [p.v * Math.cos(rad(p.a)), p.v * Math.sin(rad(p.a))];
  const T = (vy + Math.sqrt(vy * vy + 2 * G * p.h)) / G;
  return {vx, vy, T, R: vx * T, top: p.h + (vy * vy) / (2 * G)};
};
export function throwScene(fig: Fig): SceneData {
  const dir = fig.dir as 1 | -1;
  const H = 420;
  const [gy, ox] = [366, dir > 0 ? 84 : W - 84];
  const at = (p: P, t: number) => {
    const q = thrown(p);
    const tt = Math.min(t, q.T);
    return {...q, tt, x: q.vx * tt, y: Math.max(0, p.h + q.vy * tt - (G * tt * tt) / 2), wy: q.vy - G * tt};
  };
  const scale = (p: P) => Math.min(480 / Math.max(thrown(p).R, 1), 268 / Math.max(thrown(p).top, 1), 40);
  const tip = (p: P): XY => {
    const k = scale(p);
    const L = 34 + p.v * 2;
    return [ox + dir * L * Math.cos(rad(p.a)), gy - 9 - p.h * k - L * Math.sin(rad(p.a))];
  };
  return {
    viewBox: [W, H],
    sliders: [slider('v', 'Tốc độ ném v₀', 'm/s', 1, 40, 1, fig.num.v), slider('a', 'Góc ném α', '°', 0, 85, 1, fig.num.a), slider('h', 'Độ cao chỗ ném', 'm', 0, 50, 1, fig.num.h)],
    toggles: [{key: 'show', label: 'Tách vận tốc theo hai phương', value: true}, {key: 'twin', label: 'So với vật rơi tự do cùng lúc', value: fig.num.a === 0}],
    time: {max: 9, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const q = at(p, t);
      const k = scale(p);
      const X = (m: number) => ox + dir * m * k;
      const Y = (m: number) => gy - 9 - m * k;
      const out: Shape[] = [
        {t: 'rect', x: 0, y: 0, w: W, h: gy, fill: '#DCEBF5', grad: ['#BFDDF2', '#EAF4F8', '#FBF6E8'], o: 0.9},
        {t: 'path', d: `M0 ${gy} Q110 ${gy - 74} 230 ${gy - 26} T450 ${gy - 34} T${W} ${gy - 18} V${gy} Z`, fill: '#C9DDB6', o: 0.75},
        {t: 'rect', x: 0, y: gy, w: W, h: H - gy, fill: '#8DB36A', grad: ['#A9C98A', '#6E9450']},
        ln(0, gy, W, gy, {stroke: '#5E8240', w: 2}),
      ];
      if (p.h > 0) {
        const top = Y(p.h) + 9;
        const lx = dir > 0 ? 34 : W - 100;
        out.push({t: 'rect', x: lx, y: top, w: 66, h: gy - top, fill: '#C9A98A', grad: ['#E3C9AC', '#C9A98A', '#9C7C5E'], gdir: 'h', stroke: '#6E5640', sw: 1.2});
        for (let i = 1; i * 15 < gy - top; i++) out.push(ln(lx, top + i * 15, lx + 66, top + i * 15, {stroke: '#8E7054', w: 0.8, o: 0.6}), ln(lx + (i % 2 ? 22 : 44), top + (i - 1) * 15, lx + (i % 2 ? 22 : 44), top + i * 15, {stroke: '#8E7054', w: 0.8, o: 0.6}));
        out.push({t: 'rect', x: lx - 4, y: top - 1, w: 74, h: 7, rx: 2, fill: '#8E7054'}, txt(lx + 33, Math.min(gy - 10, (top + gy) / 2 + 5), `${f1(p.h)} m`, {size: 14, bold: true, halo: true}));
      }
      // đường bay và các vị trí cách đều nhau 1/8 thời gian bay
      out.push(poly(Array.from({length: 61}, (_, i) => {
        const g = at(p, (q.T * i) / 60);
        return [X(g.x), Y(g.y)] as XY;
      }), {stroke: '#7A6428', w: 1.8, dash: '6 6', close: false}));
      for (let i = 0; i <= 8 && (q.T * i) / 8 < q.tt; i++) {
        const g = at(p, (q.T * i) / 8);
        out.push({t: 'circle', cx: X(g.x), cy: Y(g.y), r: 9, fill: '#D9481C', o: 0.2});
        if (p.twin === 1 && p.a < 1) out.push({t: 'circle', cx: X(0), cy: Y(g.y), r: 9, fill: '#2459C9', o: 0.16}, ln(X(0), Y(g.y), X(g.x), Y(g.y), {stroke: C.grey, w: 1, dash: '3 5'}));
      }
      const c: XY = [X(q.x), Y(q.y)];
      const yTwin = Math.max(0, p.h - (G * q.tt * q.tt) / 2);
      if (p.twin === 1 && p.h > 0) out.push(...ball(X(0), Y(yTwin), 9, '#2459C9'));
      out.push({t: 'path', d: `M${c[0] - 9} ${gy + 2} a9 2.4 0 1 0 18 0 a9 2.4 0 1 0 -18 0`, fill: '#1D1B16', o: 0.22}, ...ball(c[0], c[1], 10, '#D9481C'));
      if (p.show === 1 && q.tt < q.T) {
        const m = 2.4;
        if (q.vx * m > 5) out.push(arrow(c[0], c[1], c[0] + dir * q.vx * m, c[1], C.blue, 3.2), txt(c[0] + dir * (q.vx * m + 14), c[1] + 5, 'vₓ', {size: 14, bold: true, fill: C.blue, halo: true}));
        if (Math.abs(q.wy * m) > 5) out.push(arrow(c[0], c[1], c[0], c[1] - q.wy * m, C.red, 3.2), txt(c[0] + 14, c[1] - q.wy * m + (q.wy > 0 ? 0 : 8), 'vᵧ', {size: 14, bold: true, fill: C.red, halo: true}));
      }
      if (t < 1e-3 || p.show !== 1) {
        const e = tip(p);
        out.push(arrow(X(0), Y(p.h), e[0], e[1], C.green, 4), txt(e[0] + dir * 14, e[1] - 6, 'v₀', {size: 15, bold: true, fill: C.green, halo: true}));
      }
      out.push(ln(X(0), gy + 22, X(q.R), gy + 22, {stroke: C.ink, w: 1.6}), ln(X(0), gy + 16, X(0), gy + 28, {stroke: C.ink, w: 1.6}), ln(X(q.R), gy + 16, X(q.R), gy + 28, {stroke: C.ink, w: 1.6}), txt((X(0) + X(q.R)) / 2, gy + 42, `Tầm xa ${f1(q.R)} m`, {size: 15, bold: true, halo: true}));
      out.push(txt(W / 2, 26, `Bay ${f2(q.T)} s, lên cao nhất ${f1(q.top)} m`, {size: 16, bold: true}), gripMark(...tip(p)));
      return out;
    },
    readouts: [
      {label: 'Thời gian bay', value: (p) => `${f2(thrown(p).T)} s`},
      {label: 'Tầm xa', value: (p) => `${f1(thrown(p).R)} m`},
      {label: 'Độ cao lớn nhất', value: (p) => `${f1(thrown(p).top)} m`},
      {label: 'Vận tốc ngang vₓ', value: (p) => `${f2(thrown(p).vx)} m/s (không đổi)`},
      {label: 'Vận tốc đứng vᵧ lúc này', value: (p, t) => `${f2(at(p, t).wy)} m/s`},
    ],
    grip: {key: 'a', key2: 'v', name: 'mũi tên vận tốc', release: 'play', at: (p) => [ox + dir * (34 + p.v * 5) * Math.cos(rad(p.a)), 330 - (34 + p.v * 5) * Math.sin(rad(p.a))], show: (p) => tip(p)},
    tryIt: 'Cầm mũi tên vận tốc xoay sang góc khác rồi buông tay. Tìm góc cho tầm xa lớn nhất.',
    see: 'Vận tốc ngang không đổi, vận tốc đứng thay đổi đều. Vật ném ngang chạm đất cùng lúc với vật rơi tự do.',
    note: 'Lấy g = 10 m/s², bỏ qua sức cản không khí. Ném từ mặt đất thì góc 45° cho tầm xa lớn nhất.',
  };
}

// ------------------------------------------------------------------ pin điện hóa
interface Metal {e: number; n: number; mass: number; color: string; sol: string; name: string}
export const METALS: Record<string, Metal> = {
  Mg: {e: -2.356, n: 2, mass: 24, color: '#C9CED6', sol: '#DCE8EE', name: 'magnesium'}, Al: {e: -1.676, n: 3, mass: 27, color: '#D5D9DF', sol: '#DCE8EE', name: 'aluminium'},
  Zn: {e: -0.763, n: 2, mass: 65, color: '#A9B4C2', sol: '#DCE8EE', name: 'zinc'}, Fe: {e: -0.44, n: 2, mass: 56, color: '#7F858E', sol: '#CFE3C0', name: 'iron'},
  Ni: {e: -0.257, n: 2, mass: 59, color: '#B7B39E', sol: '#9FD3A4', name: 'nickel'}, Sn: {e: -0.138, n: 2, mass: 119, color: '#C4C8CC', sol: '#DCE8EE', name: 'tin'},
  Pb: {e: -0.126, n: 2, mass: 207, color: '#6B7078', sol: '#DCE8EE', name: 'lead'}, Cu: {e: 0.34, n: 2, mass: 64, color: '#C8743C', sol: '#5FA8E0', name: 'copper'}, Ag: {e: 0.799, n: 1, mass: 108, color: '#E3E6EA', sol: '#E4E8EE', name: 'silver'},
};
const ion = (m: string) => `${m}${['', '⁺', '²⁺', '³⁺'][METALS[m].n]}`;
const eN = (m: string) => `${METALS[m].n > 1 ? METALS[m].n : ''}e`;
export const cell = (p: P, s: S) => {
  const E = (m: string, c: number) => METALS[m].e + (0.0592 / METALS[m].n) * Math.log10(c);
  const [l, r] = [E(s.L, p.cl), E(s.R, p.cr)];
  const emf = Math.abs(l - r);
  const on = p.br < 25 && emf > 5e-4;
  return {l, r, emf, on, anode: l <= r ? 'L' : 'R'} as {l: number; r: number; emf: number; on: boolean; anode: 'L' | 'R'};
};
export function galvanicScene(fig: Fig): SceneData {
  const H = 420;
  const own = (fig.pick ?? {}) as S;
  const options = Object.keys(METALS).map((m): [string, string] => [m, `${m} | ${ion(m)}`]);
  const [cl, cr, top, bh, bw] = [170, 470, 190, 180, 190];
  return {
    viewBox: [W, H],
    choices: [{key: 'L', label: 'Điện cực trái', value: own.L ?? 'Zn', options}, {key: 'R', label: 'Điện cực phải', value: own.R ?? 'Cu', options}],
    sliders: [slider('cl', 'Nồng độ ion bên trái', 'M', 0.01, 2, 0.01, 1), slider('cr', 'Nồng độ ion bên phải', 'M', 0.01, 2, 0.01, 1), slider('br', 'Nhấc cầu muối lên', '%', 0, 100, 1, 0)],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t, s) => {
      const q = cell(p, s);
      const out: Shape[] = [{t: 'rect', x: 20, y: top + bh + 2, w: 600, h: 12, rx: 3, fill: WOOD, grad: [shadeHex(WOOD, 0.35), shadeHex(WOOD, -0.25)]}, ...groundShadow(cl, top + bh + 2, 92, 5), ...groundShadow(cr, top + bh + 2, 92, 5)];
      const wear = q.on ? Math.min(1, t / 60) : 0;
      const [xl, xr] = [cl - 48, cr + 48];
      ([['L', cl, xl], ['R', cr, xr]] as const).forEach(([side, cx, x]) => {
        const m = s[side];
        const M = METALS[m];
        const c = side === 'L' ? p.cl : p.cr;
        const an = q.anode === side;
        const w = 26 + (an ? -10 : 8) * wear;
        const sol = shadeHex(M.sol, m === 'Cu' || m === 'Ni' || m === 'Fe' ? 0.45 * (1 - Math.min(1, c)) : 0);
        out.push({t: 'rect', x: x - w / 2, y: top - 42, w, h: 178, rx: 2, fill: M.color, grad: cylH(M.color), gdir: 'h', stroke: shadeHex(M.color, -0.5), sw: 1.1});
        // cực âm mòn lỗ chỗ, cực dương có lớp kim loại bám
        for (let i = 0; i < 16 * wear; i++) out.push(an ? {t: 'circle', cx: x + (i % 2 ? 1 : -1) * w * 0.5, cy: top + 34 + i * 6.2, r: 3.2, fill: M.sol, o: 0.95} : {t: 'circle', cx: x + (i % 2 ? 1 : -1) * w * 0.52, cy: top + 34 + ((i * 41) % 100), r: 3.4, fill: shadeHex(M.color, 0.15), stroke: shadeHex(M.color, -0.4), w: 0.7, o: 1});
        out.push(...beaker(cx, top, bw, bh, sol, 0.8, 0.62));
        // ion rời điện cực hay tới bám
        for (let i = 0; i < 4; i++) {
          const u = q.on ? (t * 0.22 + i / 4) % 1 : (i + 0.5) / 4;
          const d = (an ? u : 1 - u) * 86 + 24;
          const [ix, iy] = [x + (side === 'L' ? 1 : -1) * d, top + 70 + i * 25 + 5 * Math.sin(t * 2 + i)];
          out.push(...ball(ix, iy, 11, m === 'Cu' ? '#3E86C9' : '#8E99A8'), txt(ix, iy + 4, ion(m), {size: 11, bold: true, fill: '#FFFFFF'}));
        }
        const pos = !an;
        out.push(txt(x, top - 52, `${m} (${q.on || q.emf > 5e-4 ? (pos ? '+' : '−') : ''})`, {size: 17, bold: true, fill: pos ? C.red : C.blue, halo: true}));
        if (q.emf > 5e-4) out.push(txt(cx, H - 14, an ? `${m} → ${ion(m)} + ${eN(m)}` : `${ion(m)} + ${eN(m)} → ${m}`, {size: 16, bold: true, fill: pos ? C.red : C.blue}));
      });
      // cầu muối hình chữ U úp, nhấc lên được
      const lift = p.br * 1.25;
      const [bx0, bx1, by0, by1] = [cl + 52, cr - 52, top - 26 - lift, top + 84 - lift];
      const tube = `M${bx0} ${by1} V${by0 + 22} Q${bx0} ${by0} ${bx0 + 22} ${by0} H${bx1 - 22} Q${bx1} ${by0} ${bx1} ${by0 + 22} V${by1}`;
      out.push({t: 'path', d: tube, stroke: '#6E8FB0', w: 25}, {t: 'path', d: tube, stroke: '#F4EFD8', w: 20}, {t: 'path', d: tube, stroke: '#FFFFFF', w: 3, o: 0.7});
      out.push(...[bx0, bx1].map((x): Shape => ({t: 'rect', x: x - 11, y: by1 - 5, w: 22, h: 7, rx: 3, fill: '#D9CBA0'})), txt((bx0 + bx1) / 2, by0 + 5, 'cầu muối KNO₃', {size: 13, bold: true, fill: '#6E5A1E', halo: false}));
      if (q.on) for (let i = 0; i < 3; i++) {
        const u = (t * 0.16 + i / 3) % 1;
        const toR = q.anode === 'L';
        const x = bx0 + (bx1 - bx0) * u;
        out.push({t: 'circle', cx: toR ? x : bx0 + bx1 - x, cy: by0 - 20, r: 9, fill: '#7A5BC0'}, txt(toR ? x : bx0 + bx1 - x, by0 - 16, 'K⁺', {size: 11, bold: true, fill: '#FFFFFF'}), {t: 'circle', cx: toR ? bx0 + bx1 - x : x, cy: by0 + 26, r: 11, fill: '#C2751A'}, txt(toR ? bx0 + bx1 - x : x, by0 + 30, 'NO₃⁻', {size: 11, bold: true, fill: '#FFFFFF'}));
      }
      // dây dẫn và vôn kế, electron chạy từ cực âm sang cực dương
      const wy = 46;
      const wire: XY[] = [[xl, top - 76], [xl, wy], [xr, wy], [xr, top - 76]];
      out.push(poly(wire, {stroke: '#3A2E1C', w: 4.5, close: false}), poly(wire, {stroke: '#D9763C', w: 1.8, close: false}));
      if (q.on) {
        const legs = wire.slice(1).map((b, i) => Math.hypot(b[0] - wire[i][0], b[1] - wire[i][1]));
        const all = legs.reduce((a, b) => a + b, 0);
        for (let i = 0; i < 9; i++) {
          let d = ((t * 0.12 + i / 9) % 1) * all;
          if (q.anode === 'R') d = all - d;
          let k = 0;
          while (k < 2 && d > legs[k]) d -= legs[k++];
          const u = d / legs[k];
          const [x, y] = [wire[k][0] + (wire[k + 1][0] - wire[k][0]) * u, wire[k][1] + (wire[k + 1][1] - wire[k][1]) * u];
          if (Math.abs(x - W / 2) > 62) out.push(...ball(x, y, 8, '#3F6FD8'), txt(x, y + 4, '−', {size: 13, bold: true, fill: '#FFFFFF', halo: false}));
        }
      }
      const v = q.on ? q.emf : 0;
      const a = rad(-150 + 120 * Math.min(1, v / 3.2));
      out.push({t: 'rect', x: W / 2 - 58, y: 6, w: 116, h: 80, rx: 10, fill: '#3E454F', grad: ['#5B6470', '#2B3037'], stroke: '#1D1B16', sw: 1.2}, {t: 'rect', x: W / 2 - 48, y: 13, w: 96, h: 42, rx: 4, fill: '#FBF7E8'});
      for (let i = 0; i <= 8; i++) {
        const b = rad(-150 + 15 * i);
        out.push(ln(W / 2 + 34 * Math.cos(b), 56 + 38 * Math.sin(b), W / 2 + 30 * Math.cos(b), 56 + 33 * Math.sin(b), {stroke: C.ink, w: 1.1}));
      }
      out.push(ln(W / 2, 54, W / 2 + 32 * Math.cos(a), 54 + 34 * Math.sin(a), {stroke: C.red, w: 2.2}), txt(W / 2, 76, `${f2(v)} V`, {size: 16, bold: true, fill: '#FFFFFF', halo: false}), gripMark((bx0 + bx1) / 2, by0));
      if (!q.on) out.push(txt(W / 2, top + 128, p.br >= 25 ? 'Hở mạch' : 'Hai cực như nhau', {size: 15, bold: true, fill: '#B45309', halo: true}));
      return out;
    },
    readouts: [
      {label: 'Suất điện động của pin', value: (p, _t, s) => `${f2(cell(p, s).emf)} V`},
      {label: 'Thế điện cực trái, phải', value: (p, _t, s) => `${f2(cell(p, s).l)} V; ${f2(cell(p, s).r)} V`},
      {label: 'Cực âm (bị oxi hóa)', value: (p, _t, s) => { const q = cell(p, s); return q.emf < 5e-4 ? 'không có' : `${s[q.anode]} → ${ion(s[q.anode])} + ${eN(s[q.anode])}`; }},
      {label: 'Cực dương (bị khử)', value: (p, _t, s) => { const q = cell(p, s); const m = s[q.anode === 'L' ? 'R' : 'L']; return q.emf < 5e-4 ? 'không có' : `${ion(m)} + ${eN(m)} → ${m}`; }},
      {label: 'Vôn kế chỉ', value: (p, _t, s) => { const q = cell(p, s); return `${f2(q.on ? q.emf : 0)} V`; }},
    ],
    grip: {key: 'br', name: 'cầu muối'},
    tryIt: 'Nhấc cầu muối ra khỏi hai cốc rồi đặt lại, nhìn vôn kế và dòng electron.',
    see: 'Nhấc cầu muối là mất dòng điện ngay. Kim loại có thế điện cực thấp hơn làm cực âm và mòn dần.',
    note: 'Suất điện động tính theo thế điện cực chuẩn ở 25 °C, có hiệu chỉnh theo nồng độ ion.',
  };
}

// ------------------------------------------------------------------ công thức Lewis và hình dạng phân tử
interface Mol {c: string; e: string[]; o: number[]; lone: number; end: number; shape: string; ang: number; name: string; text: string; polar: boolean}
const mol = (text: string, name: string, c: string, e: string[], o: number[], lone: number, end: number, shape: string, ang: number, polar: boolean): Mol => ({text, name, c, e, o, lone, end, shape, ang, polar});
/** `lone`: số cặp electron riêng của nguyên tử trung tâm; `end`: của mỗi nguyên tử xung quanh */
export const MOLS: Record<string, Mol> = {
  H2O: mol('H₂O', 'nước', 'O', ['H', 'H'], [1, 1], 2, 0, 'gấp khúc', 104.5, true),
  NH3: mol('NH₃', 'ammonia', 'N', ['H', 'H', 'H'], [1, 1, 1], 1, 0, 'chóp tam giác', 107, true),
  CH4: mol('CH₄', 'methane', 'C', ['H', 'H', 'H', 'H'], [1, 1, 1, 1], 0, 0, 'tứ diện', 109.5, false),
  CO2: mol('CO₂', 'carbon dioxide', 'C', ['O', 'O'], [2, 2], 0, 2, 'thẳng', 180, false),
  SO2: mol('SO₂', 'sulfur dioxide', 'S', ['O', 'O'], [2, 2], 1, 2, 'gấp khúc', 119.5, true),
  H2S: mol('H₂S', 'hydrogen sulfide', 'S', ['H', 'H'], [1, 1], 2, 0, 'gấp khúc', 92, true),
  PH3: mol('PH₃', 'phosphine', 'P', ['H', 'H', 'H'], [1, 1, 1], 1, 0, 'chóp tam giác', 93.5, true),
  BF3: mol('BF₃', 'boron trifluoride', 'B', ['F', 'F', 'F'], [1, 1, 1], 0, 3, 'tam giác phẳng', 120, false),
  CCl4: mol('CCl₄', 'carbon tetrachloride', 'C', ['Cl', 'Cl', 'Cl', 'Cl'], [1, 1, 1, 1], 0, 3, 'tứ diện', 109.5, false),
  HCN: mol('HCN', 'hydrogen cyanide', 'C', ['H', 'N'], [1, 3], 0, -1, 'thẳng', 180, true),
  HCl: mol('HCl', 'hydrogen chloride', 'Cl', ['H'], [1], 3, 0, 'thẳng', 180, true), HF: mol('HF', 'hydrogen fluoride', 'F', ['H'], [1], 3, 0, 'thẳng', 180, true),
  H2: mol('H₂', 'hydrogen', 'H', ['H'], [1], 0, 0, 'thẳng', 180, false), Cl2: mol('Cl₂', 'chlorine', 'Cl', ['Cl'], [1], 3, 3, 'thẳng', 180, false),
  O2: mol('O₂', 'oxygen', 'O', ['O'], [2], 2, 2, 'thẳng', 180, false), N2: mol('N₂', 'nitrogen', 'N', ['N'], [3], 1, 1, 'thẳng', 180, false),
};
const TONE: Record<string, [string, number]> = {C: ['#4A4F57', 25], H: ['#F1F1EE', 17], O: ['#E2483D', 24], N: ['#3F6FD8', 24], S: ['#E0B92A', 28], P: ['#E08A2A', 28], F: ['#7CCB5A', 22], Cl: ['#3FAE49', 27], B: ['#E3A6A0', 23]};
type V3 = [number, number, number];
/** hướng liên kết (và cặp electron riêng) trong không gian */
export const dirsOf = (m: Mol): {e: V3[]; lone: V3[]} => {
  const n = m.e.length;
  const h = rad(m.ang / 2);
  if (n === 1) return {e: [[1, 0, 0]], lone: m.lone === 0 ? [] : m.lone === 1 ? [[-1, 0, 0]] : Array.from({length: m.lone}, (_, i): V3 => { const a = (2 * Math.PI * i) / m.lone; return [-0.4, 0.92 * Math.cos(a), 0.92 * Math.sin(a)]; })};
  if (n === 2) return {e: [[Math.sin(h), -Math.cos(h), 0], [-Math.sin(h), -Math.cos(h), 0]], lone: m.lone === 2 ? [[0, 0.58, 0.82], [0, 0.58, -0.82]] : m.lone === 1 ? [[0, 1, 0]] : []};
  if (n === 3) {
    // ba liên kết quanh trục đứng: góc giữa hai liên kết đúng bằng `ang`
    const r = Math.min(1, (2 / Math.sqrt(3)) * Math.sin(h));
    const y = -Math.sqrt(1 - r * r);
    return {e: [0, 1, 2].map((i): V3 => [r * Math.cos((i * 2 * Math.PI) / 3 + 0.5), y, r * Math.sin((i * 2 * Math.PI) / 3 + 0.5)]), lone: m.lone ? [[0, 1, 0]] : []};
  }
  return {e: [[0, 1, 0], ...[0, 1, 2].map((i): V3 => [0.943 * Math.cos((i * 2 * Math.PI) / 3 + 0.5), -1 / 3, 0.943 * Math.sin((i * 2 * Math.PI) / 3 + 0.5)])], lone: []};
};
export function lewisScene(fig: Fig): SceneData {
  const H = 410;
  const id = (fig.mol as string) ?? 'H2O';
  const near = Object.entries(MOLS).filter(([, m]) => m.e.length === MOLS[id].e.length).map(([k]) => k);
  const pick = [id, ...near.filter((k) => k !== id), ...Object.keys(MOLS).filter((k) => !near.includes(k))].slice(0, 8);
  return {
    viewBox: [W, H],
    choices: [{key: 'm', label: 'Chất', value: id, options: pick.map((k): [string, string] => [k, MOLS[k].text])}],
    sliders: [slider('rot', 'Xoay phân tử', '°', -180, 180, 5, 0)],
    toggles: [{key: 'lone', label: 'Hiện cặp electron riêng', value: true}],
    time: {max: 12, loop: true, autoplay: true, label: 'Xoay mô hình', unit: 's'},
    draw: (p, t, s) => {
      const m = MOLS[s.m];
      const out: Shape[] = [txt(160, 28, 'Công thức Lewis', {size: 15, bold: true, fill: C.grey}), txt(470, 28, `Hình dạng: ${m.shape}`, {size: 15, bold: true, fill: C.grey}), ln(312, 44, 312, 340, {stroke: C.light, w: 1.4})];
      // công thức Lewis trên giấy: các nhánh theo hướng quen viết
      const n = m.e.length;
      const [lx, ly] = [n === 1 ? 118 : 160, 190];
      const dirs: XY[] = n === 1 ? [[1, 0]] : n === 2 ? (m.ang > 170 ? [[-1, 0], [1, 0]] : [[-0.79, 0.61], [0.79, 0.61]]) : n === 3 ? [[-0.87, 0.35], [0.87, 0.35], [0, 1]] : [[0, -1], [1, 0], [0, 1], [-1, 0]];
      const L = 88;
      const pair = (x: number, y: number, d: XY): Shape[] => [-1, 1].flatMap((k) => ball(x - d[1] * 6 * k, y + d[0] * 6 * k, 4.2, '#2459C9'));
      const letter = (x: number, y: number, el: string): Shape[] => [txt(x, y + 12, el, {size: 34, bold: true, fill: el === 'H' ? '#44403C' : shadeHex(TONE[el][0], -0.25)})];
      dirs.forEach((d, i) => {
        for (let j = 0; j < m.o[i]; j++) {
          const w = (j - (m.o[i] - 1) / 2) * 8;
          out.push(ln(lx + d[0] * 25 - d[1] * w, ly + d[1] * 25 + d[0] * w, lx + d[0] * (L - 25) - d[1] * w, ly + d[1] * (L - 25) + d[0] * w, {stroke: C.ink, w: 3}));
        }
        out.push(...letter(lx + d[0] * L, ly + d[1] * L, m.e[i]));
        const k = m.end < 0 ? (m.e[i] === 'N' ? 1 : 0) : m.end;
        const back = Math.atan2(d[1], d[0]);
        if (p.lone === 1) [0, Math.PI / 2, -Math.PI / 2].slice(k === 2 ? 1 : 0, k === 2 ? 3 : k).forEach((a) => {
          const e: XY = [Math.cos(back + a), Math.sin(back + a)];
          out.push(...pair(lx + d[0] * L + e[0] * 26, ly + d[1] * L + e[1] * 26, e));
        });
      });
      out.push(...letter(lx, ly, m.c));
      const free: XY[] = n === 1 ? (m.lone === 1 ? [[-1, 0]] : m.lone === 2 ? [[0, -1], [0, 1]] : [[-1, 0], [0, -1], [0, 1]]) : n === 2 && m.lone === 2 ? [[-0.62, -0.78], [0.62, -0.78]] : [[0, -1]];
      if (p.lone === 1) free.slice(0, m.lone).forEach((e) => out.push(...pair(lx + e[0] * 27, ly + e[1] * 27, e)));
      // mô hình không gian
      const D = dirsOf(m);
      const ay = rad(p.rot) + t * (Math.PI / 6);
      const tilt = rad(16);
      const [cx, cy, R] = [470, 188, 96];
      const at = (v: V3, r: number) => {
        const [x, z] = [v[0] * Math.cos(ay) + v[2] * Math.sin(ay), -v[0] * Math.sin(ay) + v[2] * Math.cos(ay)];
        const [y, z2] = [v[1] * Math.cos(tilt) - z * Math.sin(tilt), v[1] * Math.sin(tilt) + z * Math.cos(tilt)];
        return {x: cx + x * r - (n === 1 ? (D.e[0][0] * Math.cos(ay) * r) / 2 : 0), y: cy - y * r, z: z2, s: 1 + 0.14 * z2};
      };
      out.push({t: 'path', d: `M${cx - 84} 326 a84 12 0 1 0 168 0 a84 12 0 1 0 -168 0`, fill: '#1D1B16', o: 0.08});
      const items: {z: number; s: Shape[]}[] = [];
      const c0 = at([0, 0, 0], 0);
      items.push({z: 0, s: [...ball(c0.x, c0.y, TONE[m.c][1], TONE[m.c][0]), txt(c0.x, c0.y + 5, m.c, {size: 15, bold: true, fill: m.c === 'H' ? C.ink : '#FFFFFF'})]});
      D.e.forEach((v, i) => {
        const a = at(v, R);
        const len = Math.hypot(a.x - c0.x, a.y - c0.y) || 1;
        const nx: XY = [-(a.y - c0.y) / len, (a.x - c0.x) / len];
        const lanes = m.o[i] === 1 ? [0] : m.o[i] === 2 ? [-5, 5] : [-8, 0, 8];
        const w = m.o[i] === 1 ? 10 : 6;
        items.push({z: a.z / 2 - 0.05, s: lanes.flatMap((d) => [ln(c0.x + nx[0] * d, c0.y + nx[1] * d, a.x + nx[0] * d, a.y + nx[1] * d, {stroke: '#7A746A', w}), ln(c0.x + nx[0] * (d - w * 0.18), c0.y + nx[1] * (d - w * 0.18), a.x + nx[0] * (d - w * 0.18), a.y + nx[1] * (d - w * 0.18), {stroke: '#D6D1C6', w: w * 0.35})])});
        items.push({z: a.z, s: [...ball(a.x, a.y, TONE[m.e[i]][1] * a.s, TONE[m.e[i]][0]), txt(a.x, a.y + 5, m.e[i], {size: 14, bold: true, fill: m.e[i] === 'H' ? C.ink : '#FFFFFF'})]});
      });
      if (p.lone === 1) D.lone.forEach((v) => {
        const a = at(v, 58);
        const g = Math.atan2(a.y - c0.y, a.x - c0.x);
        const l = Math.hypot(a.x - c0.x, a.y - c0.y);
        const side = (k: number): XY => [c0.x + Math.cos(g + k) * l * 0.95, c0.y + Math.sin(g + k) * l * 0.95];
        const far: XY = [c0.x + Math.cos(g) * l * 1.28, c0.y + Math.sin(g) * l * 1.28];
        items.push({z: a.z * 0.6 + (a.z > 0 ? 0.01 : -0.01), s: [{t: 'path', d: `M${c0.x} ${c0.y} C${side(-0.62).join(' ')} ${far.join(' ')} ${far.join(' ')} C${far.join(' ')} ${side(0.62).join(' ')} ${c0.x} ${c0.y} Z`, fill: '#8FB4F0', stroke: '#2459C9', w: 1.2, o: 0.55}, ...[-5, 5].flatMap((d) => ball(a.x - Math.sin(g) * d, a.y + Math.cos(g) * d, 4, '#2459C9'))]});
      });
      items.sort((a, b) => a.z - b.z).forEach((q) => out.push(...q.s));
      if (n > 1) {
        // cung góc liên kết giữa hai nguyên tử đầu, đi theo mặt cầu
        const [a, b] = [D.e[0], D.e[1]];
        const w = rad(m.ang);
        const arc = Array.from({length: 17}, (_, i): XY => {
          const u = i / 16;
          const k = Math.sin(w) < 0.02 ? null : [Math.sin((1 - u) * w) / Math.sin(w), Math.sin(u * w) / Math.sin(w)];
          const v: V3 = k ? [a[0] * k[0] + b[0] * k[1], a[1] * k[0] + b[1] * k[1], a[2] * k[0] + b[2] * k[1]] : [Math.cos(u * Math.PI) * a[0], -Math.sin(u * Math.PI), Math.cos(u * Math.PI) * a[2]];
          const q = at(v, 50);
          return [q.x, q.y];
        });
        out.push(poly(arc, {stroke: C.orange, w: 2.6, close: false}), txt(arc[8][0] + (arc[8][0] - cx) * 0.35, arc[8][1] + (arc[8][1] - cy) * 0.35 + 8, `${f1(m.ang)}°`, {size: 16, bold: true, fill: '#8A4B0E', halo: true}));
      }
      out.push(txt(W / 2, H - 18, `${m.text}: ${m.name}, phân tử ${m.polar ? 'phân cực' : 'không phân cực'}`, {size: 18, bold: true, fill: '#1F7A4D'}));
      if (fig.guess && s.m === id) out.push(txt(160, 336, 'Chưa đọc rõ chữ, đang hiểu theo số liên kết', {size: 12.5, bold: true, fill: '#B45309'}));
      return out;
    },
    readouts: [
      {label: 'Hình dạng phân tử', value: (_p, _t, s) => MOLS[s.m].shape},
      {label: 'Góc liên kết', value: (_p, _t, s) => (MOLS[s.m].e.length > 1 ? `${f1(MOLS[s.m].ang)}°` : 'chỉ có một liên kết')},
      {label: 'Cặp electron riêng của nguyên tử trung tâm', value: (_p, _t, s) => String(MOLS[s.m].lone)},
      {label: 'Số cặp electron dùng chung', value: (_p, _t, s) => String(MOLS[s.m].o.reduce((a, b) => a + b, 0))},
    ],
    grip: {key: 'rot', name: 'phân tử', at: (p) => [470 + p.rot * 0.9, 188], show: () => [470, 188], alt: [{key: 'm', name: 'thẻ chất', tray: true}]},
    tryIt: 'Cầm phân tử xoay để nhìn từ phía khác, tìm chỗ các cặp electron riêng.',
    see: 'Các cặp electron quanh nguyên tử trung tâm đẩy nhau ra xa nhất. Cặp electron riêng ép góc liên kết nhỏ lại.',
    note: 'Góc liên kết lấy theo số đo thực nghiệm. Quả cầu và khoảng cách vẽ gần đúng để dễ nhìn.',
  };
}
