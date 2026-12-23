/** Hình cơ học đọc từ nét vẽ → mô hình chạy được, giữ bố cục đã vẽ. Lấy g = 10 m/s² (con lắc đơn: g chỉnh được). */
import {C, arrow, dot, f1, f2, gripMark, ln, poly, rad, sig4, spring, txt} from '../presets/sceneKit';
import type {P, PresetParam, SceneData, Shape} from '../presets/types';
import type {Fig} from './mech';

export const G = 10;
export const W = 640;
/** thanh trượt luôn chứa được giá trị ghi trên bảng: nới thang và bước cho vừa nó */
export const slider = (key: string, label: string, unit: string, min: number, max: number, step: number, value: number): PresetParam => {
  const fits = Math.abs(value / step - Math.round(value / step)) < 1e-6;
  const fine = [step, step / 10, step / 100].find((s) => Math.abs(value / s - Math.round(value / s)) < 1e-6) ?? step / 100;
  return {key, label, unit, min: Math.min(min, value), max: Math.max(max, value > max ? value * 1.5 : max), step: fits ? step : fine, value};
};
const wood = {fill: '#D9B382', stroke: '#8A6236'};
const steel = {fill: '#9DB2C6', stroke: '#4B6076'};
const block = (x: number, y: number, w: number, h: number, round: boolean, look = steel): Shape[] =>
  round ? [{t: 'circle', cx: x, cy: y, r: Math.min(w, h) / 2, fill: look.fill, stroke: look.stroke, w: 2}] : [{t: 'rect', x: x - w / 2, y: y - h / 2, w, h, rx: 3, fill: look.fill, stroke: look.stroke, sw: 2}];
/** trần, tường, nền có gạch chéo; side = phía đặt gạch */
export const support = (x0: number, y0: number, x1: number, y1: number, side: 1 | -1): Shape[] => {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const n = Math.max(2, Math.round(L / 14));
  return [ln(x0, y0, x1, y1, {stroke: C.ink, w: 2.6}), ...Array.from({length: n}, (_, i) => {
    const s = ((i + 0.7) * L) / n;
    const [x, y] = [x0 + ux * s, y0 + uy * s];
    return ln(x, y, x + side * uy * 9 - ux * 6, y - side * ux * 9 - uy * 6, {stroke: C.grey, w: 1.3});
  })];
};
const size = (m: number, top: number) => 26 + 30 * Math.cbrt(Math.max(0, m) / (top || 1));

// ------------------------------------------------------------------ đòn bẩy
interface Load {side: 1 | -1; hang: boolean; force: boolean; round: boolean}
export const torque = (loads: Load[], p: P) => loads.reduce((s, q, i) => s + q.side * p[`m${i}`] * G * p[`d${i}`], 0);
export function leverScene(fig: Fig): SceneData {
  const loads = fig.loads as Load[];
  const [bl, br] = fig.bar as [number, number];
  const n = loads.length;
  const k = 500 / (bl + br);
  const H = 360;
  const [ox, oy] = [70 + bl * k, 190];
  const word = (i: number) => (n === 2 ? (loads[i].side < 0 ? 'bên trái' : 'bên phải') : `số ${i + 1}`);
  const twoSides = n === 2 && loads[0].side !== loads[1].side;
  const angleOf = (p: P) => {
    const M = torque(loads, p);
    const ref = loads.reduce((s, q, i) => s + p[`m${i}`] * G * p[`d${i}`], 0) || 1;
    return Math.abs(M) < 1e-6 * ref ? 0 : Math.sign(M) * (3 + 10 * Math.min(1, Math.abs(M) / ref));
  };
  const at = (i: number, p: P): [number, number] => {
    const a = rad(angleOf(p));
    const s = loads[i].side * p[`d${i}`] * k;
    return [ox + s * Math.cos(a), oy + s * Math.sin(a)];
  };
  const last = n - 1;
  const M = (p: P, side: number) => loads.reduce((s, q, i) => s + (q.side === side ? p[`m${i}`] * G * p[`d${i}`] : 0), 0);
  return {
    viewBox: [W, H],
    sliders: loads.flatMap((q, i) => [
      slider(`m${i}`, q.force ? `Lực kéo ${word(i)} (quy ra khối lượng)` : `Vật ${word(i)}`, 'kg', 0.5, 10, 0.5, fig.num[`m${i}`]),
      {...slider(`d${i}`, `Cánh tay đòn ${word(i)}`, 'm', 0.05, 1, 0.05, fig.num[`d${i}`]), max: Math.max(q.side < 0 ? bl : br, fig.num[`d${i}`])},
    ]),
    toggles: [{key: 'show', label: 'Hiện trọng lực và cánh tay đòn', value: true}],
    draw: (p) => {
      const a = rad(angleOf(p));
      const top = Math.max(...loads.map((_, i) => p[`m${i}`]));
      const end = (s: number): [number, number] => [ox + s * k * Math.cos(a), oy + s * k * Math.sin(a)];
      const [A, B] = [end(-bl), end(br)];
      const out: Shape[] = [...support(ox - 70, oy + 66, ox + 70, oy + 66, -1), poly([[ox, oy + 4], [ox - 30, oy + 64], [ox + 30, oy + 64]], {fill: '#C9BFA9', stroke: '#6E6248', w: 2, close: true}), ln(A[0], A[1], B[0], B[1], {stroke: wood.stroke, w: 11}), ln(A[0], A[1], B[0], B[1], {stroke: wood.fill, w: 7.5}), dot(ox, oy, 5, C.ink)];
      loads.forEach((q, i) => {
        const [x, y] = at(i, p);
        const F = p[`m${i}`] * G;
        const s = size(p[`m${i}`], top);
        const col = q.side < 0 ? C.blue : C.red;
        if (q.force) out.push(arrow(x, y, x, y + 34 + 40 * (p[`m${i}`] / top), col, 3.4), txt(x, y + 52 + 40 * (p[`m${i}`] / top), `F = ${f1(F)} N`, {size: 13, bold: true, fill: col}));
        else {
          const cy = q.hang ? y + 40 + s / 2 : y - 5 - s / 2;
          if (q.hang) out.push(ln(x, y, x, y + 40, {stroke: C.ink, w: 1.8}));
          out.push(...block(x, cy, s, s, q.round), txt(x, cy + 4.5, `${f1(p[`m${i}`], 2)} kg`, {size: 12, bold: true, halo: true}));
          if (p.show === 1) out.push(arrow(x, cy + s / 2, x, cy + s / 2 + 12 + 26 * (p[`m${i}`] / top), col, 3), txt(x + (q.side < 0 ? -8 : 8), cy + s / 2 + 24, `${f1(F)} N`, {size: 12, bold: true, fill: col, anchor: q.side < 0 ? 'end' : 'start'}));
        }
        if (p.show === 1) {
          const y0 = 34 + (i % 2) * 0 + loads.slice(0, i).filter((r) => r.side === q.side).length * 24;
          out.push(ln(ox, y0, x, y0, {stroke: col, w: 1.8}), ln(ox, y0 - 5, ox, y0 + 5, {stroke: col, w: 1.8}), ln(x, y0 - 5, x, y0 + 5, {stroke: col, w: 1.8}), ln(x, y0, x, y - 8, {stroke: col, w: 1, dash: '3 4', o: 0.6}), txt((ox + x) / 2, y0 - 7, `d = ${f2(p[`d${i}`])} m`, {size: 12, bold: true, fill: col, halo: true}));
        }
      });
      const t = torque(loads, p);
      out.push(txt(W / 2, H - 12, Math.abs(t) < 1e-6 ? 'Đòn bẩy cân bằng' : `Chưa cân bằng: đòn nghiêng về bên ${t > 0 ? 'phải' : 'trái'}`, {size: 15, bold: true, fill: Math.abs(t) < 1e-6 ? C.green : '#B45309'}));
      const g = at(last, p);
      out.push(gripMark(g[0], g[1]));
      return out;
    },
    readouts: [
      {label: 'Moment làm quay sang trái', value: (p) => `${f2(M(p, -1))} N·m`},
      {label: 'Moment làm quay sang phải', value: (p) => `${f2(M(p, 1))} N·m`},
      ...(twoSides ? [{label: 'Để cân bằng, vật bên phải cần', value: (p: P) => {
        const [l, r] = loads[0].side < 0 ? [0, 1] : [1, 0];
        return `${sig4((p[`m${l}`] * p[`d${l}`]) / p[`d${r}`])} kg (giữ nguyên cánh tay đòn)`;
      }}] : []),
      {label: 'Lực giá đỡ đỡ thanh (bỏ qua khối lượng thanh)', value: (p) => `${f1(loads.reduce((s, _, i) => s + p[`m${i}`] * G, 0))} N`},
    ],
    grip: {key: `d${last}`},
    tryIt: 'Dời một vật lại gần hoặc ra xa điểm tựa cho tới khi thanh nằm ngang.',
    see: 'Thanh nằm ngang đúng lúc hai moment bằng nhau. Vật nhẹ vẫn giữ được vật nặng nếu cánh tay đòn dài hơn.',
    note: 'Lấy g = 10 m/s², bỏ qua khối lượng của thanh. Góc nghiêng chỉ cho biết thanh quay về phía nào.',
  };
}

// ------------------------------------------------------------------ mặt phẳng nghiêng
export const slide = (p: P) => {
  const a = rad(p.al);
  const [px, n] = [p.m * G * Math.sin(a), p.m * G * Math.cos(a)];
  const moves = Math.tan(a) > p.mu + 1e-9;
  return {px, n, moves, fms: moves ? p.mu * n : px, a: moves ? G * (Math.sin(a) - p.mu * Math.cos(a)) : 0};
};
export function inclineScene(fig: Fig): SceneData {
  const dir = fig.dir as 1 | -1;
  const at0 = fig.at as number;
  const num = fig.num;
  const H = 390;
  const place = (p: P, t: number) => {
    const s = slide(p);
    const room = p.len * (1 - Math.min(0.9, at0));
    const tEnd = s.a > 0 ? Math.sqrt((2 * room) / s.a) : Infinity;
    const tt = Math.min(t, tEnd);
    return {...s, tEnd, x: 0.5 * s.a * tt * tt, v: t < tEnd ? s.a * tt : s.a * tEnd, done: t >= tEnd, room};
  };
  return {
    viewBox: [W, H],
    sliders: [slider('al', 'Góc nghiêng α', '°', 5, 60, 1, num.al), slider('m', 'Khối lượng m', 'kg', 0.5, 10, 0.5, num.m), slider('mu', 'Hệ số ma sát trượt μ', '', 0, 1, 0.05, num.mu), slider('len', 'Chiều dài mặt nghiêng', 'm', 0.5, 10, 0.5, num.len)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}, {key: 'split', label: 'Tách trọng lực theo hai phương', value: false}],
    time: {max: 4, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const a = rad(p.al);
      const L = Math.min(500 / Math.cos(a), 250 / Math.sin(a));
      const [w, h] = [L * Math.cos(a), L * Math.sin(a)];
      const y1 = 330;
      const x0 = (W - w) / 2;
      const [top, toe]: [number, number][] = dir > 0 ? [[x0, y1 - h], [x0 + w, y1]] : [[x0 + w, y1 - h], [x0, y1]];
      const u: [number, number] = [(toe[0] - top[0]) / L, (toe[1] - top[1]) / L];
      const n: [number, number] = [dir * u[1], -Math.abs(u[0])];
      const q = place(p, t);
      const s = Math.min(0.96, at0 + q.x / p.len) * L;
      const b = 24;
      const c: [number, number] = [top[0] + u[0] * s + n[0] * b, top[1] + u[1] * s + n[1] * b];
      const rot = (du: number, dn: number): [number, number] => [c[0] + u[0] * du + n[0] * dn, c[1] + u[1] * du + n[1] * dn];
      const foot: [number, number] = [top[0], y1];
      const out: Shape[] = [...support(30, y1, W - 30, y1, -1), poly([top, toe, foot], {fill: '#E9DFC8', stroke: '#6E6248', w: 2.4, close: true})];
      const arc = 46;
      out.push({t: 'path', d: `M${toe[0] - dir * arc} ${y1} A${arc} ${arc} 0 0 ${dir > 0 ? 1 : 0} ${toe[0] - u[0] * arc} ${y1 - u[1] * arc}`, stroke: C.orange, w: 2});
      out.push(txt(toe[0] - dir * 82, y1 - 12, `α = ${f1(p.al)}°`, {size: 14, bold: true, fill: C.orange, halo: true}));
      out.push(fig.round ? {t: 'circle', cx: c[0], cy: c[1], r: b, fill: steel.fill, stroke: steel.stroke, w: 2} : poly([rot(-30, -b), rot(-30, b), rot(30, b), rot(30, -b)], {fill: steel.fill, stroke: steel.stroke, w: 2, close: true}));
      if (p.show === 1) {
        const k = 95 / (p.m * G);
        const put = (o: [number, number], d: [number, number], F: number, name: string, col: string) => {
          if (F * k < 3) return;
          const e: [number, number] = [o[0] + d[0] * F * k, o[1] + d[1] * F * k];
          out.push(arrow(o[0], o[1], e[0], e[1], col, 3.2), txt(e[0] + d[0] * 13 + (Math.abs(d[0]) < 0.3 ? 12 : 0), e[1] + d[1] * 13 + 4, name, {size: 14, bold: true, fill: col, halo: true}));
        };
        put(c, [0, 1], p.m * G, 'P', C.red);
        put(rot(0, -b), n, q.n, 'N', C.blue);
        if (p.mu > 0) put(rot(0, -b), [-u[0], -u[1]], q.done && q.moves ? 0 : q.fms, 'Fms', C.purple);
        if (p.split === 1) {
          put(c, u, q.px, 'P sin α', '#DB6A5C');
          put(c, [-n[0], -n[1]], q.n, 'P cos α', '#DB6A5C');
        }
      }
      out.push(txt(W / 2, 24, !q.moves ? 'Vật đứng yên: ma sát nghỉ đủ giữ vật' : q.done ? 'Vật đã tới chân mặt nghiêng' : 'Vật trượt nhanh dần đều xuống', {size: 15, bold: true, fill: !q.moves ? '#B45309' : C.green}));
      return out;
    },
    readouts: [
      {label: 'Thành phần trọng lực kéo xuống P sin α', value: (p) => `${f2(slide(p).px)} N`},
      {label: 'Phản lực N = P cos α', value: (p) => `${f2(slide(p).n)} N`},
      {label: 'Lực ma sát', value: (p) => `${f2(slide(p).fms)} N (${slide(p).moves ? 'ma sát trượt' : 'ma sát nghỉ'})`},
      {label: 'Gia tốc', value: (p) => `${f2(slide(p).a)} m/s²`},
      {label: 'Vận tốc lúc này', value: (p, t) => `${f2(place(p, t).v)} m/s`},
      {label: 'Trượt hết quãng còn lại', value: (p) => {
        const q = place(p, 0);
        return q.moves ? `${f2(q.room)} m trong ${f2(q.tEnd)} s` : 'không trượt';
      }},
    ],
    tryIt: 'Tăng dần góc nghiêng từ 5° và tìm góc mà vật bắt đầu trượt.',
    see: 'Vật bắt đầu trượt khi tan α lớn hơn hệ số ma sát, dù khối lượng là bao nhiêu.',
    note: `Lấy g = 10 m/s², coi ma sát nghỉ cực đại bằng ma sát trượt.${fig.round ? ' Vật tròn được coi như trượt, không tính phần lăn.' : ''}`,
  };
}

// ------------------------------------------------------------------ con lắc đơn
const agm = (a: number, b: number): number => {
  for (let i = 0; i < 12; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return a;
};
/** chu kì đúng với mọi biên độ (hội tụ về 2π√(l/g) khi biên độ nhỏ) */
export const pendulumT = (l: number, g: number, a0: number) => (2 * Math.PI * Math.sqrt(l / g)) / agm(1, Math.cos(rad(a0) / 2));
let swing: {id: string; th: number[]} = {id: '', th: []};
/** li độ góc (rad) ở phần f ∈ [0,1) của chu kì, giải số phương trình không gần đúng */
export const theta = (a0: number, f: number) => {
  const N = 400;
  if (swing.id !== String(a0)) {
    const h = pendulumT(1, 1, a0) / N;
    let [x, v] = [rad(a0), 0];
    const th = [x];
    const acc = (y: number) => -Math.sin(y);
    for (let i = 0; i < N; i++) {
      const [k1x, k1v] = [v, acc(x)];
      const [k2x, k2v] = [v + (h / 2) * k1v, acc(x + (h / 2) * k1x)];
      const [k3x, k3v] = [v + (h / 2) * k2v, acc(x + (h / 2) * k2x)];
      const [k4x, k4v] = [v + h * k3v, acc(x + h * k3x)];
      x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      th.push(x);
    }
    swing = {id: String(a0), th};
  }
  const u = (((f % 1) + 1) % 1) * N;
  const i = Math.min(N - 1, Math.floor(u));
  return swing.th[i] + (swing.th[i + 1] - swing.th[i]) * (u - i);
};
export function pendulumScene(fig: Fig): SceneData {
  const side = fig.side as 1 | -1;
  const H = 400;
  const at = (p: P, t: number) => {
    const T = pendulumT(p.l, p.g, p.a0);
    const th = theta(p.a0, t / T);
    const v = Math.sqrt(Math.max(0, 2 * p.g * p.l * (Math.cos(th) - Math.cos(rad(p.a0)))));
    return {T, th: side * th, v, F: p.m * (p.g * Math.cos(th) + (v * v) / p.l)};
  };
  const R = (p: P) => 130 + 160 * Math.min(1, p.l / 2.5);
  return {
    viewBox: [W, H],
    sliders: [slider('l', 'Chiều dài dây l', 'm', 0.1, 2.5, 0.05, fig.num.l), slider('a0', 'Góc lệch ban đầu α₀', '°', 1, 80, 1, fig.num.a0), slider('m', 'Khối lượng m', 'kg', 0.05, 1, 0.05, fig.num.m), slider('g', 'Gia tốc rơi tự do g', 'm/s²', 1.6, 25, 0.1, fig.num.g)],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const q = at(p, t);
      const [ox, oy] = [W / 2, 42];
      const r = R(p);
      const x = ox + r * Math.sin(q.th);
      const y = oy + r * Math.cos(q.th);
      const A = rad(p.a0);
      const b = 15 + 9 * Math.cbrt(p.m);
      return [
        ...support(ox - 110, oy, ox + 110, oy, 1),
        ln(ox, oy, ox, oy + r + 26, {stroke: C.grey, w: 1.2, dash: '5 5'}),
        {t: 'path', d: `M${ox - r * Math.sin(A)} ${oy + r * Math.cos(A)} A${r} ${r} 0 0 0 ${ox + r * Math.sin(A)} ${oy + r * Math.cos(A)}`, stroke: C.orange, w: 1.4, dash: '4 5'},
        ln(ox, oy, x, y, {stroke: C.ink, w: 2}), dot(ox, oy, 4),
        {t: 'circle', cx: x, cy: y, r: b, fill: '#D98B4A', stroke: '#8A4B1C', w: 2},
        txt(ox + side * 26, oy + 62, `α₀ = ${f1(p.a0)}°`, {size: 13, bold: true, fill: C.orange, anchor: side > 0 ? 'start' : 'end', halo: true}),
        txt(ox - side * (r / 2) * Math.sin(A) - side * 16, oy + (r / 2) * Math.cos(A), `l = ${f2(p.l)} m`, {size: 13, bold: true, anchor: side > 0 ? 'end' : 'start', halo: true}),
        gripMark(x, y),
      ];
    },
    readouts: [
      {label: 'Chu kì dao động', value: (p) => `${f3s(pendulumT(p.l, p.g, p.a0))} s`},
      {label: 'Theo công thức góc nhỏ T = 2π√(l/g)', value: (p) => {
        const t0 = 2 * Math.PI * Math.sqrt(p.l / p.g);
        return `${f3s(t0)} s (lệch ${f1((1 - t0 / pendulumT(p.l, p.g, p.a0)) * 100, 2)}%)`;
      }},
      {label: 'Tốc độ khi qua vị trí thấp nhất', value: (p) => `${f2(Math.sqrt(2 * p.g * p.l * (1 - Math.cos(rad(p.a0)))))} m/s`},
      {label: 'Tốc độ lúc này', value: (p, t) => `${f2(at(p, t).v)} m/s`},
      {label: 'Lực căng dây lúc này', value: (p, t) => `${f2(at(p, t).F)} N`},
    ],
    grip: {key: 'a0'},
    tryIt: 'Đổi khối lượng rồi đổi chiều dài dây, mỗi lần chỉ đổi một thứ và đọc chu kì.',
    see: 'Khối lượng không làm đổi chu kì. Dây dài gấp 4 thì chu kì gấp đôi.',
    note: 'Bỏ qua lực cản không khí. Góc lệch dưới khoảng 10° thì công thức góc nhỏ gần đúng; góc lớn thì chu kì thật dài hơn.',
  };
}
const f3s = (v: number) => f1(v, 3);

// ------------------------------------------------------------------ con lắc lò xo
export function springScene(fig: Fig): SceneData {
  const {flat, dir, n, round} = fig as unknown as {flat: boolean; dir: 1 | -1; n: number; round: boolean};
  const H = flat ? 280 : 420;
  const om = (p: P) => Math.sqrt(p.k / p.m);
  /** độ biến dạng khi cân bằng (cm) */
  const d0 = (p: P) => (flat ? 0 : ((p.m * G) / p.k) * 100);
  const x = (p: P, t: number) => p.A * Math.cos(om(p) * t);
  return {
    viewBox: [W, H],
    sliders: [slider('k', 'Độ cứng k', 'N/m', 10, 200, 5, fig.num.k), slider('m', 'Khối lượng m', 'kg', 0.1, 2, 0.05, fig.num.m), slider('A', 'Biên độ A', 'cm', 1, 10, 0.5, fig.num.A)],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const s = Math.min(8, 120 / (p.A + d0(p)));
      const b = 40 + 18 * Math.cbrt(p.m);
      const out: Shape[] = [];
      if (flat) {
        const [wx, y] = [dir > 0 ? 70 : W - 70, 190];
        const eq = wx + dir * 240;
        const m = eq + dir * x(p, t) * s;
        out.push(...support(wx, y - 90, wx, y, dir > 0 ? -1 : 1), ...support(Math.min(wx, wx + dir * 500), y, Math.max(wx, wx + dir * 500), y, -1), spring(wx, y - b / 2, m, y - b / 2, n, 13, '#5B6B7A'), ...block(m + (dir * b) / 2, y - b / 2, b, b, round, wood), txt(m + (dir * b) / 2, y - b / 2 + 5, `${f2(p.m)} kg`, {size: 12, bold: true}));
        const o = eq + (dir * b) / 2;
        out.push(ln(o, y + 14, o, y - 105, {stroke: C.grey, w: 1.2, dash: '4 4'}), txt(o, y + 32, 'O', {size: 14, bold: true}), ln(o - p.A * s, y + 48, o + p.A * s, y + 48, {stroke: C.orange, w: 2}), ...[-1, 1].map((k) => ln(o + k * p.A * s, y + 42, o + k * p.A * s, y + 54, {stroke: C.orange, w: 2})), txt(o - p.A * s, y + 72, '−A', {size: 13, bold: true, fill: C.orange}), txt(o + p.A * s, y + 72, 'A', {size: 13, bold: true, fill: C.orange}), gripMark(m + (dir * b) / 2, y - b / 2));
        return out;
      }
      const cx = 250;
      const wy = dir > 0 ? 34 : H - 34;
      const nat = wy + dir * 150;
      const eq = nat + d0(p) * s;
      const m = eq + x(p, t) * s;
      out.push(...support(cx - 90, wy, cx + 90, wy, dir > 0 ? 1 : -1), spring(cx, wy, cx, m, n, 14, '#5B6B7A'), ...block(cx, m + (dir * b) / 2, b, b, round, wood), txt(cx, m + (dir * b) / 2 + 5, `${f2(p.m)} kg`, {size: 12, bold: true}));
      const line = (yy: number, label: string, col: string) => out.push(ln(cx - 96, yy, cx + 130, yy, {stroke: col, w: 1.4, dash: '5 4'}), txt(cx + 138, yy + 5, label, {size: 12.5, bold: true, fill: col, anchor: 'start'}));
      if (d0(p) * s > 14) line(nat, 'lò xo không biến dạng', C.grey);
      line(eq, `cân bằng: ${dir > 0 ? 'dãn' : 'nén'} ${f2(d0(p))} cm`, C.orange);
      out.push(gripMark(cx, m + (dir * b) / 2));
      return out;
    },
    readouts: [
      {label: 'Chu kì T = 2π√(m/k)', value: (p) => `${f3s((2 * Math.PI) / om(p))} s`},
      {label: 'Tần số', value: (p) => `${f2(om(p) / (2 * Math.PI))} Hz`},
      ...(flat ? [] : [{label: `Độ ${dir > 0 ? 'dãn' : 'nén'} của lò xo ở vị trí cân bằng`, value: (p: P) => `${f2(d0(p))} cm`}]),
      {label: 'Li độ lúc này', value: (p, t) => `${f2(x(p, t))} cm`},
      {label: 'Tốc độ lúc này', value: (p, t) => `${f1(Math.abs(p.A * om(p) * Math.sin(om(p) * t)), 1)} cm/s`},
      {label: 'Lực đàn hồi lúc này', value: (p, t) => `${f2((Math.abs(x(p, t) + dir * d0(p)) / 100) * p.k)} N`},
      {label: 'Cơ năng', value: (p) => `${f1(0.5 * p.k * (p.A / 100) ** 2 * 1000, 1)} mJ`},
    ],
    grip: {key: 'A'},
    tryIt: 'Tăng khối lượng gấp 4 rồi đọc chu kì. Sau đó chỉ đổi biên độ.',
    see: 'Khối lượng gấp 4 thì chu kì gấp đôi. Biên độ không làm đổi chu kì.',
    note: flat ? 'Bỏ qua ma sát và khối lượng lò xo.' : 'Lấy g = 10 m/s², bỏ qua lực cản và khối lượng lò xo. Li độ tính từ vị trí cân bằng, chiều dương hướng xuống.',
  };
}

// ------------------------------------------------------------------ vật trong chất lỏng
export const floatState = (p: P, hung: boolean) => {
  const P0 = p.rho * p.V * 1e-6 * G;
  const full = p.rhoL * p.V * 1e-6 * G;
  if (p.rho < p.rhoL) return {P: P0, F: P0, sub: p.rho / p.rhoL, T: 0, N: 0, state: 'nổi'};
  return {P: P0, F: full, sub: 1, T: hung ? P0 - full : 0, N: hung ? 0 : P0 - full, state: p.rho === p.rhoL ? 'lơ lửng' : hung ? 'treo' : 'chìm'};
};
/** phần chiều cao chìm ứng với phần thể tích chìm (quả cầu: giải phương trình chỏm cầu) */
export const depthOf = (sub: number, round: boolean) => {
  if (!round || sub >= 1) return sub;
  let [a, b] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (m * m * (3 - 2 * m) < sub) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
export function buoyScene(fig: Fig): SceneData {
  const {hung, round, size: rel, level} = fig as unknown as {hung: boolean; round: boolean; size: number; level: number};
  const H = 430; // chừa chỗ cho mũi tên P khi vật nằm đáy
  const [x0, x1, y0, y1] = [150, 450, 80, 372];
  const wy = y1 - level * (y1 - y0) * 0.92;
  const s0 = Math.max(52, Math.min(112, rel * (x1 - x0)));
  const V0 = fig.num.V;
  return {
    viewBox: [W, H],
    sliders: [slider('rho', 'Khối lượng riêng của vật', 'kg/m³', 100, 8000, 50, fig.num.rho), slider('rhoL', 'Khối lượng riêng của chất lỏng', 'kg/m³', 600, 1400, 50, fig.num.rhoL), slider('V', 'Thể tích vật', 'cm³', 50, 500, 10, V0)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}],
    draw: (p) => {
      const q = floatState(p, hung);
      const s = Math.min(130, s0 * Math.cbrt(p.V / V0));
      const cx = (x0 + x1) / 2;
      const d = depthOf(q.sub, round) * s;
      const cy = q.state === 'nổi' ? wy + d - s / 2 : q.state === 'chìm' ? y1 - 3 - s / 2 : Math.min(y1 - s / 2 - 34, wy + s / 2 + 34);
      const out: Shape[] = [{t: 'rect', x: x0, y: wy, w: x1 - x0, h: y1 - wy, fill: '#8CC4E8', o: 0.55}, ...block(cx, cy, s, s, round, p.rho >= 2000 ? steel : wood), {t: 'rect', x: x0, y: wy, w: x1 - x0, h: y1 - wy, fill: '#8CC4E8', o: 0.28}, ln(x0, wy, x1, wy, {stroke: '#3C86B8', w: 2}), poly([[x0, y0], [x0, y1], [x1, y1], [x1, y0]], {stroke: C.ink, w: 3, close: false})];
      if (hung) {
        const slack = q.state === 'nổi';
        out.push({t: 'rect', x: cx - 13, y: 8, w: 26, h: 46, rx: 5, fill: '#F4EBD4', stroke: '#8A6A2C', sw: 2}, slack ? {t: 'path', d: `M${cx} 54 Q${cx + 44} ${(54 + cy - s / 2) / 2} ${cx} ${cy - s / 2}`, stroke: C.ink, w: 1.8} : ln(cx, 54, cx, cy - s / 2, {stroke: C.ink, w: 1.8}), txt(cx + 20, 34, `lực kế: ${f2(q.T)} N`, {size: 13, bold: true, anchor: 'start', fill: C.purple}));
      }
      if (p.show === 1) {
        const k = 70 / Math.max(q.P, q.F, 1e-9);
        const put = (dx: number, F: number, sg: number, name: string, col: string) => {
          if (F * k < 3) return;
          out.push(arrow(cx + dx, cy, cx + dx, cy + sg * F * k, col, 3.4), txt(cx + dx + (dx < 0 ? -8 : 8), cy + sg * F * k * 0.8 + 4, name, {size: 13, bold: true, fill: col, anchor: dx < 0 ? 'end' : 'start', halo: true}));
        };
        put(-9, q.P, 1, `P = ${f2(q.P)} N`, C.red);
        put(9, q.F, -1, `Fₐ = ${f2(q.F)} N`, C.blue);
        out.push(dot(cx, cy, 4));
      }
      out.push(txt(545, 200, {nổi: 'Vật nổi', chìm: 'Vật chìm', 'lơ lửng': 'Vật lơ lửng', treo: 'Vật được treo'}[q.state as 'nổi'] ?? '', {size: 17, bold: true, fill: C.green}));
      return out;
    },
    readouts: [
      {label: 'Trọng lượng của vật', value: (p) => `${f2(floatState(p, hung).P)} N`},
      {label: 'Lực đẩy Archimedes', value: (p) => `${f2(floatState(p, hung).F)} N`},
      {label: 'Phần thể tích chìm', value: (p) => `${f1(floatState(p, hung).sub * 100, 1)}% (${f1(floatState(p, hung).sub * p.V, 1)} cm³)`},
      {label: hung ? 'Số chỉ lực kế' : 'Đáy bình đỡ vật', value: (p) => `${f2(hung ? floatState(p, hung).T : floatState(p, hung).N)} N`},
    ],
    tryIt: hung ? 'Đổi khối lượng riêng của chất lỏng rồi đọc số chỉ lực kế.' : 'Đổi khối lượng riêng của vật quanh giá trị của chất lỏng và xem vật nổi hay chìm.',
    see: hung ? 'Chất lỏng càng nặng thì lực kế chỉ càng nhỏ. Phần giảm đi đúng bằng lực đẩy Archimedes.' : 'Vật nổi khi khối lượng riêng nhỏ hơn chất lỏng. Phần chìm bằng tỉ số hai khối lượng riêng.',
    note: 'Lấy g = 10 m/s². Lực đẩy Archimedes bằng trọng lượng phần chất lỏng bị vật chiếm chỗ.',
  };
}

// ------------------------------------------------------------------ ròng rọc
export function pulleyScene(fig: Fig): SceneData {
  const {type, two, load, hang} = fig as unknown as {type: 'fixed' | 'movable'; two: boolean; load: 1 | -1; hang?: [number, number]};
  const H = two ? 460 : 410;
  const r = 44;
  const wheel = (x: number, y: number, a: number): Shape[] => [{t: 'circle', cx: x, cy: y, r, fill: '#E3D8BE', stroke: '#6E6248', w: 3}, {t: 'circle', cx: x, cy: y, r: r - 9, stroke: '#A8987A', w: 1.6}, ...[0, 1, 2].map((k) => ln(x + (r - 10) * Math.cos(a + (k * Math.PI) / 3), y + (r - 10) * Math.sin(a + (k * Math.PI) / 3), x - (r - 10) * Math.cos(a + (k * Math.PI) / 3), y - (r - 10) * Math.sin(a + (k * Math.PI) / 3), {stroke: '#A8987A', w: 1.6})), dot(x, y, 5)];
  const over = (x: number, y: number): Shape => ({t: 'path', d: `M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r} ${y}`, stroke: C.ink, w: 3});
  const body = (x: number, y: number, m: number, top: number, name: string): Shape[] => {
    const s = size(m, top);
    return [...block(x, y + s / 2, s, s, false), txt(x, y + s / 2 + 5, `${f1(m, 2)} kg`, {size: 12, bold: true, halo: true}), txt(x, y + s + 16, name, {size: 12, bold: true, fill: C.grey})];
  };
  const cx = W / 2;
  if (two) {
    const q = (p: P) => ({a: ((p.m2 - p.m1) / (p.m1 + p.m2)) * G, T: ((2 * p.m1 * p.m2) / (p.m1 + p.m2)) * G});
    const room = 1; // mỗi vật đi được 1 m
    const at = (p: P, t: number) => {
      const {a} = q(p);
      const s = Math.min(room, 0.5 * Math.abs(a) * t * t);
      return {s: Math.sign(a) * s, v: s < room ? Math.abs(a) * t : Math.sqrt(2 * Math.abs(a) * room), done: s >= room};
    };
    return {
      viewBox: [W, H],
      sliders: [slider('m1', 'Vật bên trái m₁', 'kg', 0.5, 10, 0.5, fig.num.m1), slider('m2', 'Vật bên phải m₂', 'kg', 0.5, 10, 0.5, fig.num.m2)],
      time: {max: 4, label: 'Thời gian', unit: 's'},
      draw: (p, t) => {
        const {s, done} = at(p, t);
        const top = Math.max(p.m1, p.m2);
        const y = 90;
        // độ dài hai nhánh dây lúc đầu theo đúng hình vẽ
        const [h1, h2] = (hang ?? [3, 3]).map((v) => Math.min(275, Math.max(210, y + v * r)));
        const [yl, yr] = [h1 - s * 65, h2 + s * 65];
        const {a, T} = q(p);
        const out: Shape[] = [...support(cx - 100, 18, cx + 100, 18, 1), ln(cx, 18, cx, y, {stroke: C.ink, w: 4}), ...wheel(cx, y, (s * 65) / r), over(cx, y), ln(cx - r, y, cx - r, yl, {stroke: C.ink, w: 2.4}), ln(cx + r, y, cx + r, yr, {stroke: C.ink, w: 2.4}), ...body(cx - r, yl, p.m1, top, 'm₁'), ...body(cx + r, yr, p.m2, top, 'm₂')];
        out.push(txt(cx - r - 12, 150, `T = ${f2(T)} N`, {size: 14, bold: true, fill: C.purple, anchor: 'end'}));
        out.push(txt(cx, H - 10, Math.abs(a) < 1e-9 ? 'Hai vật nặng bằng nhau: hệ đứng yên' : done ? 'Vật nặng đã đi hết 1 m' : `${a > 0 ? 'm₂' : 'm₁'} đi xuống nhanh dần đều`, {size: 15, bold: true, fill: Math.abs(a) < 1e-9 ? '#B45309' : C.green}));
        return out;
      },
      readouts: [{label: 'Gia tốc của hệ', value: (p) => `${f2(Math.abs(q(p).a))} m/s²`}, {label: 'Lực căng dây', value: (p) => `${f2(q(p).T)} N`}, {label: 'Tốc độ lúc này', value: (p, t) => `${f2(at(p, t).v)} m/s`}],
      tryIt: 'Đặt hai vật bằng nhau rồi tăng dần một bên.',
      see: 'Chênh lệch càng lớn, hệ chạy càng nhanh. Lực căng luôn nằm giữa hai trọng lượng.',
      note: 'Lấy g = 10 m/s². Dây không dãn, bỏ qua khối lượng dây, ròng rọc và ma sát.',
    };
  }
  const half = type === 'movable';
  /** vật lên 0,1 m mỗi giây, tối đa 0,5 m */
  const h = (t: number) => Math.min(0.5, 0.1 * t);
  return {
    viewBox: [W, H],
    sliders: [slider('m1', 'Khối lượng vật', 'kg', 0.5, 20, 0.5, fig.num.m1)],
    time: {max: 5, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const F = (p.m1 * G) / (half ? 2 : 1);
      const s = h(t);
      const k = 160;
      const col = C.red;
      if (!half) {
        const y = 90;
        const [xl, xf] = [cx + load * r, cx - load * r];
        const yb = 270 - s * k;
        const yf = 190 + s * k;
        return [...support(cx - 100, 18, cx + 100, 18, 1), ln(cx, 18, cx, y, {stroke: C.ink, w: 4}), ...wheel(cx, y, (load * -s * k) / r), over(cx, y), ln(xl, y, xl, yb, {stroke: C.ink, w: 2.4}), ln(xf, y, xf, yf, {stroke: C.ink, w: 2.4}), ...body(xl, yb, p.m1, p.m1, ''), arrow(xf, yf, xf, yf + 62, col, 4), txt(xf - load * 12, yf + 44, `F = ${f1(F)} N`, {size: 14, bold: true, fill: col, anchor: load > 0 ? 'end' : 'start'}), txt(xl + load * 40, yb + 34, `P = ${f1(p.m1 * G)} N`, {size: 14, bold: true, fill: C.blue, anchor: load > 0 ? 'start' : 'end'})];
      }
      // đầu dây lên gấp đôi ròng rọc, vẽ đúng tỉ lệ ấy
      const y = 240 - s * 70;
      const [xp, xw] = [cx + load * r, cx - load * r];
      const yf = 130 - 2 * s * 70;
      return [...support(xw - 60, 24, xw + 60, 24, 1), ln(xw, 24, xw, y, {stroke: C.ink, w: 2.4}), ln(xp, y, xp, yf, {stroke: C.ink, w: 2.4}), ...wheel(cx, y, (load * -s * 70) / r), {t: 'path', d: `M${cx - r} ${y} A${r} ${r} 0 0 0 ${cx + r} ${y}`, stroke: C.ink, w: 3}, ln(cx, y, cx, y + r + 24, {stroke: C.ink, w: 4}), ...body(cx, y + r + 24, p.m1, p.m1, ''), arrow(xp, yf, xp, yf - 34, col, 4), txt(xp + load * 14, yf - 10, `F = ${f1(F)} N`, {size: 14, bold: true, fill: col, anchor: load > 0 ? 'start' : 'end'}), txt(cx - load * 52, y + r + 56, `P = ${f1(p.m1 * G)} N`, {size: 14, bold: true, fill: C.blue, anchor: load > 0 ? 'end' : 'start'})];
    },
    readouts: [
      {label: 'Trọng lượng của vật', value: (p) => `${f1(p.m1 * G)} N`},
      {label: 'Lực kéo cần dùng', value: (p) => `${f1((p.m1 * G) / (half ? 2 : 1))} N`},
      {label: 'Vật lên cao', value: (_p, t) => `${f2(h(t))} m`},
      {label: 'Đầu dây phải kéo', value: (_p, t) => `${f2(h(t) * (half ? 2 : 1))} m`},
      {label: 'Công đã kéo', value: (p, t) => `${f1(p.m1 * G * h(t))} J`},
    ],
    tryIt: 'Bấm chạy, so quãng đường đầu dây với độ cao vật lên.',
    see: half ? 'Lực kéo chỉ bằng nửa trọng lượng, nhưng phải kéo dây dài gấp đôi. Công không đổi.' : 'Lực kéo bằng trọng lượng của vật. Ròng rọc cố định chỉ đổi hướng kéo, không lợi về lực.',
    note: `Lấy g = 10 m/s², kéo đều, bỏ qua ma sát và khối lượng ${half ? 'ròng rọc, dây' : 'dây'}.`,
  };
}
