/** Vật liệu cho các hình đọc từ nét vẽ: gỗ có vân, thép, quả cầu, lực kế, nước… đặt được theo hướng bất kì. Dùng chung với sceneKit. */
import {C, STEEL, WOOD, cylH, dot, ln, poly, shadeHex, txt} from '../presets/sceneKit';
import type {Shape} from '../presets/types';

export type XY = [number, number];
export const BLUE = '#5B84B5';
export const RUST = '#C4694A';
const paint = (c: string) => [shadeHex(c, 0.38), c, shadeHex(c, -0.24)];

/** hướng nhìn chếch của mọi khối: mặt trên và mặt phải lộ ra */
const EYE: XY = [8, -6];
/** Khối hộp: c = tâm mặt trước, u = hướng dọc mặt đỡ, hw/hh = nửa rộng, nửa cao. `grain`: vân gỗ chạy dọc theo u. */
export function box3(c: XY, u: XY, hw: number, hh: number, color: string, o: {label?: string; grain?: boolean; depth?: number; size?: number} = {}): Shape[] {
  let n: XY = [u[1], -u[0]];
  if (n[1] > 0) n = [-n[0], -n[1]];
  const at = (a: number, b: number): XY => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b];
  const k = o.depth ?? 1;
  const e: XY = [EYE[0] * k, EYE[1] * k];
  const out: Shape[] = [];
  const face = (p: XY, q: XY, dir: XY, tone: number) => {
    if (dir[0] * e[0] + dir[1] * e[1] > 0.5) out.push(poly([p, q, [q[0] + e[0], q[1] + e[1]], [p[0] + e[0], p[1] + e[1]]], {fill: shadeHex(color, tone), stroke: shadeHex(color, -0.45), w: 1, close: true}));
  };
  face(at(-hw, hh), at(hw, hh), n, 0.42);
  face(at(hw, hh), at(hw, -hh), u, -0.3);
  face(at(-hw, hh), at(-hw, -hh), [-u[0], -u[1]], -0.3);
  out.push(poly([at(-hw, hh), at(hw, hh), at(hw, -hh), at(-hw, -hh)], {fill: color, grad: paint(color), stroke: shadeHex(color, -0.5), w: 1.2, close: true}));
  if (o.grain) {
    const rows = Math.max(1, Math.min(4, Math.round(hh / 5)));
    for (let i = 0; i < rows; i++) {
      const y = hh * (1 - (2 * (i + 0.75)) / (rows + 0.5));
      const w = Math.min(2.2, hh * 0.12);
      out.push(poly(Array.from({length: 13}, (_, j) => at(-hw * 0.96 + (hw * 1.92 * j) / 12, y + w * Math.sin(j * 1.15 + i * 2.3))), {stroke: shadeHex(color, -0.34), w: 0.9, close: false, o: 0.55}));
    }
  }
  out.push(ln(...at(-hw + 3, hh - 2), ...at(hw - 3, hh - 2), {stroke: '#FFFFFF', w: 1.2, o: 0.5}));
  if (o.label) out.push({t: 'text', x: c[0], y: c[1] + 4.5, s: o.label, size: o.size ?? 12.5, bold: true, fill: '#FFFFFF', rot: Math.round((Math.atan2(u[1], u[0]) * 180) / Math.PI)});
  return out;
}
/** thanh gỗ hay tấm ván nối hai điểm (a, b nằm trên trục giữa) */
export const plank = (a: XY, b: XY, thick: number, color = WOOD): Shape[] => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return box3([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [(b[0] - a[0]) / L, (b[1] - a[1]) / L], L / 2, thick / 2, color, {grain: true});
};
/** quả cầu đặc có điểm sáng */
export const ball = (x: number, y: number, r: number, color: string, label?: string): Shape[] => [
  {t: 'circle', cx: x, cy: y, r, fill: color, grad: [shadeHex(color, 0.3), color, shadeHex(color, -0.42)], gdir: 'r', stroke: shadeHex(color, -0.5), w: 1.1},
  {t: 'circle', cx: x - r * 0.33, cy: y - r * 0.38, r: r * 0.26, fill: '#FFFFFF', o: 0.5},
  ...(label ? [{t: 'text', x, y: y + 4.5, s: label, size: 12, bold: true, fill: '#FFFFFF'} as Shape] : []),
];
/** Vật nặng nói chung: hộp hoặc cầu, đứng trên hướng u */
export const body = (c: XY, s: number, isRound: boolean, color: string, label?: string, u: XY = [1, 0], grain = false): Shape[] => (isRound ? ball(c[0], c[1], s / 2, color, label) : box3(c, u, s / 2, s / 2, color, {label, grain}));

/** trần, tường, nền: tấm dày có mặt sáng, phía sau gạch chéo như hình trong sách; side = phía đặt gạch */
export const support = (x0: number, y0: number, x1: number, y1: number, side: 1 | -1): Shape[] => {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const [nx, ny] = [side * uy, -side * ux];
  const n = Math.max(2, Math.round(L / 14));
  const T = 9;
  return [
    poly([[x0, y0], [x1, y1], [x1 + nx * T, y1 + ny * T], [x0 + nx * T, y0 + ny * T]], {fill: '#CBBFA8', grad: Math.abs(uy) > 0.7 ? undefined : ny > 0 ? ['#DDD3BF', '#A99C82'] : ['#A99C82', '#DDD3BF'], stroke: '#7B6F58', w: 1, close: true}),
    ...Array.from({length: n}, (_, i) => {
      const s = ((i + 0.7) * L) / n;
      const [x, y] = [x0 + ux * s + nx * T, y0 + uy * s + ny * T];
      return ln(x, y, x + nx * 8 - ux * 6, y + ny * 8 - uy * 6, {stroke: C.grey, w: 1.2});
    }),
    ln(x0, y0, x1, y1, {stroke: C.ink, w: 1.8}),
  ];
};

/** Lực kế lò xo treo thẳng đứng: thân nhựa trong có vạch chia, kim chỉ đúng tỉ lệ F / top, móc ở (x, y + h). */
export function forceMeter(x: number, y: number, h: number, F: number, top: number): Shape[] {
  const w = 30;
  const [a, b] = [y + 16, y + h - 16];
  const yy = a + (b - a) * Math.min(1, Math.max(0, F / top));
  const zig: XY[] = Array.from({length: 17}, (_, i) => [x - 6 + (i % 2 ? 4 : -4), y + 6 + ((yy - y - 6) * i) / 16]);
  return [
    {t: 'circle', cx: x, cy: y - 5, r: 5, stroke: '#4A4F58', w: 2.2},
    {t: 'rect', x: x - w / 2, y, w, h, rx: 6, fill: '#F6EFD9', grad: ['#D9CBA0', '#FBF7E8', '#E6DAB4'], gdir: 'h', stroke: '#7E6A33', sw: 1.4},
    poly(zig, {stroke: '#6F7783', w: 1.4, close: false}),
    ...Array.from({length: 11}, (_, i) => ln(x + (i % 5 ? 7 : 3), a + ((b - a) * i) / 10, x + 12, a + ((b - a) * i) / 10, {stroke: '#4A4F58', w: i % 5 ? 0.8 : 1.3})),
    ln(x - 11, yy, x + 12, yy, {stroke: C.red, w: 2}),
    {t: 'rect', x: x - 3, y: y + h, w: 6, h: 8, fill: STEEL, grad: cylH(STEEL), gdir: 'h'},
  ];
}

/** Bình nước lớn nhìn thẳng: thành kính, đáy dày, mặt nước gợn nhẹ. Vẽ `back`, rồi vật, rồi `front` (lớp nước phủ lên phần vật chìm). */
export function tank(x0: number, x1: number, y0: number, y1: number, wy: number, color: string, t = 0): {back: Shape[]; front: Shape[]} {
  const wave = Array.from({length: 25}, (_, i): XY => [x0 + 3 + ((x1 - x0 - 6) * i) / 24, wy + 1.2 * Math.sin(i * 0.9 + t * 2)]);
  const water: XY[] = [...wave, [x1 - 3, y1 - 3], [x0 + 3, y1 - 3]];
  return {
    back: [
      {t: 'rect', x: x0 - 12, y: y1 + 5, w: x1 - x0 + 24, h: 7, rx: 3, fill: '#1D1B16', o: 0.08},
      {t: 'rect', x: x0, y: y0, w: x1 - x0, h: y1 - y0, fill: '#EAF3F8', o: 0.5},
      poly(water, {fill: color, grad: [shadeHex(color, 0.35), color, shadeHex(color, -0.3)], close: true, o: 0.75}),
    ],
    front: [
      poly(water, {fill: color, close: true, o: 0.24}),
      poly(wave, {stroke: shadeHex(color, -0.35), w: 1.8, close: false}),
      ...Array.from({length: 7}, (_, i) => ln(x1 - (i % 2 ? 12 : 18), y1 - ((y1 - y0) * (i + 1)) / 8.5, x1 - 5, y1 - ((y1 - y0) * (i + 1)) / 8.5, {stroke: '#5F8CB0', w: 1.1})),
      poly([[x0, y0], [x0, y1], [x1, y1], [x1, y0]], {stroke: '#5C7F9E', w: 4, close: false}),
      ln(x0 + 8, y0 + 12, x0 + 8, y1 - 16, {stroke: '#FFFFFF', w: 3, o: 0.65}),
    ],
  };
}
/** bọt khí nổi quanh (x, từ y1 lên y0) */
export const bubbles = (x: number, spread: number, y0: number, y1: number, t: number, n = 7): Shape[] =>
  Array.from({length: n}, (_, i) => {
    const span = Math.max(10, y1 - y0);
    const y = y1 - ((t * 38 + i * 41) % span);
    return {t: 'circle', cx: x + spread * Math.sin(i * 2.4 + t * 1.3), cy: y, r: 1.8 + (i % 3) * 0.9, fill: '#FFFFFF', stroke: '#FFFFFF', w: 1, o: 0.6} as Shape;
  });
/** Mặt gỗ hình đa giác (nêm, mặt phẳng nghiêng) với vân chạy dọc hướng u, giới hạn trong tam giác */
export const wedge = (a: XY, b: XY, c: XY, color = '#D8BC8A'): Shape[] => {
  const mix = (p: XY, q: XY, k: number): XY => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const out: Shape[] = [poly([a, b, c], {fill: color, grad: [shadeHex(color, 0.35), color, shadeHex(color, -0.18)], stroke: shadeHex(color, -0.5), w: 1.6, close: true})];
  // các vân song song với cạnh ab, lùi dần về phía c
  for (let i = 1; i < 6; i++) {
    const [p, q] = [mix(a, c, i / 6.5), mix(b, c, i / 6.5)];
    out.push(ln(...mix(p, q, 0.03), ...mix(p, q, 0.97), {stroke: shadeHex(color, -0.3), w: 0.9, o: 0.45}));
  }
  return out;
};
/** nhãn lực: mũi tên và chữ ở đầu */
export const force = (o: XY, d: XY, len: number, name: string, col: string, side = 0): Shape[] => {
  if (len < 3) return [];
  const e: XY = [o[0] + d[0] * len, o[1] + d[1] * len];
  return [{t: 'line', x1: o[0], y1: o[1], x2: e[0], y2: e[1], stroke: col, w: 3.6, arrow: true, vec: 'o'}, dot(o[0], o[1], 3, col), txt(e[0] + d[0] * 14 + side * 9, e[1] + d[1] * 14 + 5, name, {size: 14, bold: true, fill: col, halo: true, anchor: side > 0 ? 'start' : side < 0 ? 'end' : 'middle'})];
};
/** Cây nến cháy đứng ở (x, y0), đầu ngọn lửa ở (x, y1); y1 nằm dưới y0 thì nến lộn ngược. `o` < 1: ảnh hứng được hoặc ảnh ảo. */
export function candle(x: number, y0: number, y1: number, o = 1, t = 0): Shape[] {
  const h = y1 - y0;
  const w = Math.min(13, Math.max(4, Math.abs(h) * 0.13));
  const body = y0 + h * 0.62;
  const f = (k: number, sw: number) => `M${x - w * 0.62 * k} ${body + h * 0.1} C${x - w * k} ${body + h * 0.2} ${x - w * 0.2 * k + sw} ${body + h * 0.28} ${x + sw} ${body + h * (0.06 + 0.32 * k)} C${x + w * 0.2 * k + sw} ${body + h * 0.28} ${x + w * k} ${body + h * 0.2} ${x + w * 0.62 * k} ${body + h * 0.1} Z`;
  const sw = Math.sin(t * 7) * w * 0.12;
  return [
    {t: 'rect', x: x - w, y: Math.min(y0, y0 + h * 0.05), w: 2 * w, h: Math.max(2, Math.abs(h) * 0.05), rx: 2, fill: '#8E99A8', o},
    {t: 'rect', x: x - w * 0.62, y: Math.min(y0 + h * 0.05, body), w: 1.24 * w, h: Math.abs(h * 0.57), fill: '#F3E6C8', grad: ['#CDB98A', '#FFF8E6', '#EAD9B0', '#BFA874'], gdir: 'h', stroke: '#A08A55', sw: 0.8, o},
    {t: 'line', x1: x, y1: body, x2: x, y2: body + h * 0.12, stroke: '#3A2E1C', w: 1.6, o},
    {t: 'path', d: f(1, sw), fill: '#F08A24', grad: h < 0 ? ['#FFD75E', '#F59E2B', '#E4631B'] : ['#E4631B', '#F59E2B', '#FFD75E'], o: 0.95 * o},
    {t: 'path', d: f(0.5, sw * 0.5), fill: '#FFF6C8', o: 0.9 * o},
  ];
}
/** Bút laser: đầu sáng ở a, thân lùi ra xa điểm b (tia đi từ a tới b) */
export function laser(a: XY, b: XY, len = 40): Shape[] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u: XY = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const c: XY = [a[0] - (u[0] * len) / 2, a[1] - (u[1] * len) / 2];
  return [...box3(c, u[0] < 0 ? [-u[0], -u[1]] : u, len / 2, 8, '#4A525E', {depth: 0.5}), {t: 'circle', cx: a[0], cy: a[1], r: 5, fill: '#FF5A3C', o: 0.9}, {t: 'circle', cx: a[0], cy: a[1], r: 9, fill: '#FF5A3C', o: 0.25}];
}
/** nửa vòng đo góc, tâm o, trục 0° theo hướng `zero` (rad, đo từ trục x), bán kính r, trải từ −90° tới 90° */
export function protractor(o: XY, zero: number, r: number, full = false): Shape[] {
  const at = (d: number, q: number): XY => [o[0] + q * Math.cos(zero + (d * Math.PI) / 180), o[1] + q * Math.sin(zero + (d * Math.PI) / 180)];
  const end = full ? 180 : 90;
  const edge = Array.from({length: 49}, (_, i) => at(-end + (2 * end * i) / 48, r));
  const out: Shape[] = [poly(edge, {fill: '#F6E7B4', stroke: '#B79E55', w: 1.1, close: true, o: 0.6})];
  for (let d = -end; d <= end; d += 10) out.push(ln(...at(d, r), ...at(d, r - (d % 30 ? 5 : 10)), {stroke: '#7A6428', w: d % 30 ? 0.8 : 1.4}));
  return out;
}
/** ô tô nhìn ngang, bánh chạm đường ở y, mũi về phía dir */
export function car(x: number, y: number, dir: 1 | -1, roll: number, color = '#C8452C'): Shape[] {
  const X = (v: number) => x + dir * v;
  const spin = roll / 8;
  const tyre = (cx: number): Shape[] => [{t: 'circle', cx, cy: y - 8, r: 8, fill: '#25221E', o: 1}, {t: 'circle', cx, cy: y - 8, r: 4.6, fill: '#C9CED6', o: 1}, ...[0, 1, 2].map((k) => ln(cx, y - 8, cx + 4.4 * Math.cos(spin + (k * 2 * Math.PI) / 3), y - 8 + 4.4 * Math.sin(spin + (k * 2 * Math.PI) / 3), {stroke: '#5B616B', w: 1.3}))];
  return [
    {t: 'path', d: `M${x - 40} ${y + 1} a40 3.5 0 1 0 80 0 a40 3.5 0 1 0 -80 0`, fill: '#1D1B16', o: 0.14},
    {t: 'path', d: `M${X(-36)} ${y - 9} L${X(-36)} ${y - 20} Q${X(-34)} ${y - 24} ${X(-26)} ${y - 25} L${X(-17)} ${y - 38} Q${X(-15)} ${y - 40} ${X(-11)} ${y - 40} L${X(6)} ${y - 40} Q${X(10)} ${y - 40} ${X(13)} ${y - 37} L${X(21)} ${y - 26} L${X(33)} ${y - 23} Q${X(38)} ${y - 21} ${X(38)} ${y - 15} L${X(38)} ${y - 9} Z`, fill: color, grad: [shadeHex(color, 0.45), color, shadeHex(color, -0.35)], stroke: shadeHex(color, -0.5), w: 1.2},
    {t: 'path', d: `M${X(-21)} ${y - 26} L${X(-14)} ${y - 36} L${X(-4)} ${y - 36} L${X(-4)} ${y - 26} Z M${X(-1)} ${y - 26} L${X(-1)} ${y - 36} L${X(7)} ${y - 36} L${X(16)} ${y - 26} Z`, fill: '#BFDDEB', grad: ['#E8F5FA', '#8FB9CC'], stroke: shadeHex(color, -0.5), w: 0.8},
    {t: 'circle', cx: X(35), cy: y - 18, r: 2.6, fill: '#FFE9A3', o: 1},
    ...tyre(X(-20)), ...tyre(X(21)),
  ];
}
/** thỏ nhỏ nhìn ngang, cao khoảng 14·k px, chân ở y */
export const rabbit = (x: number, y: number, dir: 1 | -1, k = 1, color = '#B08A63'): Shape[] => {
  const q = (dx: number, dy: number, rx: number, ry: number, fill: string): Shape => ({t: 'path', d: `M${x + dir * dx * k - rx * k} ${y + dy * k} a${rx * k} ${ry * k} 0 1 0 ${2 * rx * k} 0 a${rx * k} ${ry * k} 0 1 0 ${-2 * rx * k} 0`, fill, stroke: shadeHex(color, -0.45), w: 0.5});
  return [q(-7.5, -5, 2, 2, '#FFFFFF'), q(0, -5, 7, 5, color), q(5.2, -14, 1.2, 4.4, shadeHex(color, 0.15)), q(7.4, -13.6, 1.2, 4.4, color), q(7, -8.6, 3.6, 3.2, color), {t: 'circle', cx: x + dir * 8.2 * k, cy: y - 9.2 * k, r: 0.7 * k, fill: '#1D1B16', o: 1}];
};
