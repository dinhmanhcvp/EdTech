/** Hình vẽ chi tiết dùng chung cho các cảnh 2D môn Lí: xe cộ, người, nhà, cây, bóng đèn, pin, đồng hồ kim. */
import type {Shape} from './types';
import {C, STEEL, cylH, groundShadow, ln, shadeHex, txt, wheel} from './sceneKit';

/** đổi đường vẽ viết trong hệ riêng của vật (x sang phải, y lên trên, gốc ở mặt đất) sang tọa độ hình; `dir` = −1 thì lật gương. Chỉ dùng lệnh M L C Q Z */
const place = (cx: number, by: number, dir: number, k: number) => (d: string): string => {
  let odd = false;
  return d.replace(/-?\d+(?:\.\d+)?/g, (n) => {
    odd = !odd;
    return (odd ? cx + dir * Number(n) * k : by - Number(n) * k).toFixed(1);
  });
};
const GLASS = ['#F2FAFF', '#A9CBE3', '#6D93B3'];
const paint = (c: string) => [shadeHex(c, 0.5), shadeHex(c, 0.12), c, shadeHex(c, -0.35)];

export type Mover = 'car' | 'moto' | 'bike' | 'walk';

/** Ô tô con nhìn ngang, dài khoảng 66 px; `roll` là quãng đường lăn tính bằng px */
function car(cx: number, by: number, dir: number, color: string, roll: number, k: number): Shape[] {
  const q = place(cx, by, dir, k);
  const x = (v: number) => cx + dir * v * k;
  const y = (v: number) => by - v * k;
  const arch = (u: number): Shape => ({t: 'circle', cx: x(u), cy: y(7), r: 9 * k, fill: '#1D1B16', o: 1});
  return [
    ...groundShadow(cx, by + 1, 34 * k, 3.4 * k),
    {t: 'path', d: q('M-33 8 C-34.5 14 -33 18 -28 18.6 L-22 19.4 C-18 26 -13 29.8 -6 30.2 L4 30.2 C11 29.8 16 25 20.5 19.6 C27 18.6 32 17 33.4 12 L33.8 8 C33.8 6 32 5.2 30 5.2 L-30 5.2 C-32 5.2 -33 6 -33 8 Z'), fill: color, grad: paint(color), stroke: shadeHex(color, -0.55), w: 1},
    {t: 'path', d: q('M-18.6 19.4 C-15.5 25 -11 27.8 -6 28 L-2.2 28 L-2.2 19.4 Z'), fill: '#A9CBE3', grad: GLASS, stroke: '#33424F', w: 0.8},
    {t: 'path', d: q('M0 19.4 L0 28 L4 28 C9 27.6 13 24.2 16.8 19.4 Z'), fill: '#A9CBE3', grad: GLASS, stroke: '#33424F', w: 0.8},
    {t: 'path', d: q('M3 27 L7 26.4 L3.6 20.4 L1.4 20.4 Z'), fill: '#FFFFFF', o: 0.5},
    // sườn: vệt sáng, khe cửa, tay nắm, viền gầm
    {t: 'path', d: q('M-31 16.4 C-15 17.6 10 17.6 30 15.6'), stroke: '#FFFFFF', w: 1, o: 0.55},
    {t: 'path', d: q('M-1 19 L-1 8 M-13 9 C-13 14 -16 16 -18.4 19 M11 9 L12.5 15 L16 19'), stroke: shadeHex(color, -0.5), w: 0.8},
    {t: 'path', d: q('M-6.4 15.4 L-3 15.4 M7 15.2 L10.4 15.2'), stroke: '#F4F1EA', w: 1.2},
    {t: 'path', d: q('M-30 6 L30.6 6'), stroke: '#2B2823', w: 1.8},
    {t: 'path', d: q('M33.4 12 C32 13.6 29.4 14.6 27.4 14.8 L28.6 11.4 Z'), fill: '#FFF3B0', stroke: '#B79E55', w: 0.6},
    {t: 'path', d: q('M-33.6 12 L-33 16 L-29.6 16.4 L-30.4 12 Z'), fill: '#DC2626', stroke: '#7F1D1D', w: 0.6},
    arch(-20), arch(20),
    ...wheel(x(-20), y(7), 7 * k, (dir * roll) / 7),
    ...wheel(x(20), y(7), 7 * k, (dir * roll) / 7),
  ];
}

/** chân người quay theo bàn đạp hoặc bước đi */
const limb = (d: string, color: string, w: number): Shape[] => [{t: 'path', d, stroke: shadeHex(color, -0.4), w: w + 1.2}, {t: 'path', d, stroke: color, w}];

function rider(q: (d: string) => string, x: (v: number) => number, y: (v: number) => number, k: number, color: string, helmet: boolean, lean: number, hip: [number, number], hand: [number, number], foot: [number, number]): Shape[] {
  const [hx, hy] = hip;
  const sx = hx + 5 + lean;
  const sy = hy + 14;
  const knee: [number, number] = [(hx + foot[0]) / 2 + 5, (hy + foot[1]) / 2 + 2.4];
  return [
    ...limb(q(`M${hx} ${hy} L${knee[0]} ${knee[1]} L${foot[0]} ${foot[1]}`), '#33424F', 3.6 * k),
    {t: 'path', d: q(`M${foot[0] - 2} ${foot[1]} L${foot[0] + 3.4} ${foot[1] - 0.4}`), stroke: '#1D1B16', w: 2.8 * k},
    {t: 'path', d: q(`M${hx - 3} ${hy - 1} C${hx - 3} ${hy + 7} ${sx - 5} ${sy - 1} ${sx - 1} ${sy + 1.6} C${sx + 3} ${sy + 1} ${sx + 3} ${sy - 4} ${hx + 4} ${hy} Z`), fill: color, grad: paint(color), stroke: shadeHex(color, -0.5), w: 0.9},
    ...limb(q(`M${sx} ${sy - 1} L${(sx + hand[0]) / 2 - 0.6} ${(sy + hand[1]) / 2 - 2.6} L${hand[0]} ${hand[1]}`), '#E8B48E', 2.4 * k),
    {t: 'circle', cx: x(sx + 1.6), cy: y(sy + 6), r: 4.2 * k, fill: '#F0C09A', stroke: '#8A5A33', w: 0.7, o: 1},
    helmet
      ? {t: 'path', d: q(`M${sx - 3.4} ${sy + 5} C${sx - 4} ${sy + 12.4} ${sx + 6} ${sy + 12.6} ${sx + 6.6} ${sy + 7} L${sx + 2} ${sy + 7.4} Z`), fill: color, grad: paint(color), stroke: shadeHex(color, -0.55), w: 0.9}
      : {t: 'path', d: q(`M${sx - 2.8} ${sy + 4.6} C${sx - 4} ${sy + 11.4} ${sx + 4} ${sy + 12} ${sx + 5.4} ${sy + 8} L${sx + 0.6} ${sy + 8.4} Z`), fill: '#3B2A1E'},
  ];
}

function moto(cx: number, by: number, dir: number, color: string, roll: number, k: number): Shape[] {
  const q = place(cx, by, dir, k);
  const x = (v: number) => cx + dir * v * k;
  const y = (v: number) => by - v * k;
  return [
    ...groundShadow(cx, by + 1, 26 * k, 3 * k),
    ...wheel(x(-15), y(7.5), 7.5 * k, (dir * roll) / 7.5),
    ...wheel(x(16), y(7.5), 7.5 * k, (dir * roll) / 7.5),
    {t: 'path', d: q('M16 7.5 L11 22 L8.6 24.4'), stroke: '#8E96A1', w: 2.4 * k},
    {t: 'path', d: q('M-15 7.5 L-4 9 L6 9'), stroke: '#6F7783', w: 2.6 * k},
    {t: 'path', d: q('M-17 6 L-3 5.4'), stroke: '#C9CED6', w: 2.2 * k},
    {t: 'path', d: q('M-6 6 L-6 13 L4 13 L6 6 Z'), fill: '#5B616B', grad: ['#A9B0BA', '#5B616B', '#33373D'], stroke: '#2B2823', w: 0.8},
    {t: 'path', d: q('M-22 15.6 C-18 18 -10 17 -5 16.6 L2 12.4 C6 13 8 16 10.4 21 L6.4 20.4 C3 17 0 18.6 -4 18.6 L-20 18.4 Z'), fill: color, grad: paint(color), stroke: shadeHex(color, -0.55), w: 0.9},
    {t: 'path', d: q('M-19 19.6 C-13 21.4 -6 21 -2 19 L-19 18.2 Z'), fill: '#1D1B16'},
    {t: 'path', d: q('M12.6 21.6 L16 20 L14.4 17.4 L11.6 18.6 Z'), fill: '#FFF3B0', stroke: '#B79E55', w: 0.6},
    ...rider(q, x, y, k, color, true, 2, [-8, 20], [9, 24], [1, 7.6]),
  ];
}

function bike(cx: number, by: number, dir: number, color: string, roll: number, k: number): Shape[] {
  const q = place(cx, by, dir, k);
  const x = (v: number) => cx + dir * v * k;
  const y = (v: number) => by - v * k;
  const thin = (u: number): Shape[] => {
    const out: Shape[] = [{t: 'circle', cx: x(u), cy: y(9), r: 8.6 * k, stroke: '#1D1B16', w: 1.8 * k}, {t: 'circle', cx: x(u), cy: y(9), r: 7.4 * k, stroke: '#A9B0BA', w: 0.8}];
    for (let i = 0; i < 4; i++) {
      const a = roll / 9 + (i * Math.PI) / 4;
      out.push(ln(x(u) - 7.4 * k * Math.cos(a), y(9) - 7.4 * k * Math.sin(a), x(u) + 7.4 * k * Math.cos(a), y(9) + 7.4 * k * Math.sin(a), {stroke: '#A9B0BA', w: 0.6}));
    }
    return out;
  };
  const a = roll / 9;
  return [
    ...groundShadow(cx, by + 1, 24 * k, 2.6 * k),
    ...thin(-13), ...thin(14),
    {t: 'path', d: q('M-13 9 L-1 8 L-5 20 Z M-1 8 L9.6 20 L-4.4 19 M14 9 L9.4 23.4 M7.4 24.6 L11.6 23.6'), stroke: shadeHex(color, -0.15), w: 2 * k},
    {t: 'path', d: q('M-8.6 21.4 L-2 21.4'), stroke: '#1D1B16', w: 2.8 * k},
    {t: 'circle', cx: x(-1), cy: y(8), r: 2.8 * k, stroke: '#5B616B', w: 1.4},
    ...rider(q, x, y, k, color, false, 3, [-5, 22], [9.4, 24.4], [-1 + 3.4 * Math.cos(a), 6.6 + 3.4 * Math.sin(a)]),
  ];
}

function walk(cx: number, by: number, dir: number, color: string, roll: number, k: number): Shape[] {
  const q = place(cx, by, dir, k);
  const s = Math.sin(roll / 7) * 6;
  const leg = (u: number) => q(`M0 17 L${(u * 0.6 + 1.4).toFixed(2)} 8.6 L${u.toFixed(2)} 1.2`);
  const arm = (u: number) => q(`M0.4 29 L${(-u * 0.5 - 0.6).toFixed(2)} 23 L${(-u * 0.8 + 1.6).toFixed(2)} 18.4`);
  return [
    ...groundShadow(cx, by + 1, 11 * k, 2.4 * k),
    ...limb(arm(-s), '#D9A27A', 2.2 * k), ...limb(leg(-s), '#26313B', 3.4 * k), ...limb(leg(s), '#33424F', 3.6 * k),
    {t: 'path', d: q(`M${s} 1 L${s + 3.6} 0.8 M${-s} 1 L${-s + 3.6} 0.8`), stroke: '#1D1B16', w: 2.4 * k},
    {t: 'path', d: q('M-4 17 C-4.8 24 -4.4 29 -2.6 31 L3 31 C5 28 4.6 22 3.8 17 Z'), fill: color, grad: paint(color), stroke: shadeHex(color, -0.5), w: 0.9},
    ...limb(arm(s), '#E8B48E', 2.4 * k),
    {t: 'circle', cx: cx + dir * 0.8 * k, cy: by - 36 * k, r: 4.4 * k, fill: '#F0C09A', stroke: '#8A5A33', w: 0.7, o: 1},
    {t: 'path', d: q('M-3.6 35 C-4.6 41 2 42.4 5 38.6 L1 38.2 L-1.4 34.6 Z'), fill: '#3B2A1E'},
  ];
}

/** một phương tiện nhìn ngang đứng trên mặt đường `by`, quay đầu theo `dir`; `roll` là quãng đường đã lăn tính bằng px */
export const vehicle = (kind: Mover, cx: number, by: number, dir: number, color: string, roll: number, k = 1): Shape[] => ({car, moto, bike, walk})[kind](cx, by, dir, color, roll, k);

/** cây tán tròn: thân có chuyển sắc, ba khối lá sáng tối */
export function tree(cx: number, by: number, h: number, color = '#4F8A3C'): Shape[] {
  const r = h * 0.3;
  return [
    ...groundShadow(cx, by, r * 0.9, 2),
    {t: 'path', d: `M${cx - h * 0.05} ${by} L${cx - h * 0.03} ${by - h * 0.5} L${cx + h * 0.03} ${by - h * 0.5} L${cx + h * 0.05} ${by} Z`, fill: '#7A5230', grad: ['#4E331C', '#9A6B40', '#5B3C22'], gdir: 'h'},
    {t: 'circle', cx: cx - r * 0.55, cy: by - h * 0.52, r: r * 0.72, fill: shadeHex(color, -0.22), o: 1},
    {t: 'circle', cx: cx + r * 0.6, cy: by - h * 0.55, r: r * 0.7, fill: shadeHex(color, -0.12), o: 1},
    {t: 'circle', cx, cy: by - h * 0.7, r, fill: color, grad: [shadeHex(color, 0.35), color, shadeHex(color, -0.22)], o: 1},
    {t: 'circle', cx: cx - r * 0.3, cy: by - h * 0.8, r: r * 0.36, fill: shadeHex(color, 0.45), o: 0.55},
  ];
}

/** ngôi nhà mái ngói có cửa sổ sáng */
export function house(x: number, by: number, w: number, h: number, wall = '#F3E3C8', roof = '#B4472E'): Shape[] {
  const win = (a: number): Shape[] => [{t: 'rect', x: x + w * a, y: by - h * 0.7, w: w * 0.2, h: h * 0.26, fill: '#BFE0F5', grad: ['#EAF6FF', '#8FB8D6'], stroke: '#6B5B45', sw: 0.7}, ln(x + w * (a + 0.1), by - h * 0.7, x + w * (a + 0.1), by - h * 0.44, {stroke: '#6B5B45', w: 0.6})];
  return [
    {t: 'rect', x, y: by - h, w, h, fill: wall, grad: [shadeHex(wall, 0.3), shadeHex(wall, -0.14)], stroke: '#9C8560', sw: 0.8},
    {t: 'poly', pts: [[x - 4, by - h], [x + w * 0.2, by - h * 1.62], [x + w * 0.8, by - h * 1.62], [x + w + 4, by - h]], fill: roof, grad: [shadeHex(roof, 0.3), shadeHex(roof, -0.25)], stroke: shadeHex(roof, -0.5), w: 0.9, close: true},
    ...win(0.12), ...win(0.68),
    {t: 'rect', x: x + w * 0.41, y: by - h * 0.6, w: w * 0.18, h: h * 0.6, fill: '#7A5230', grad: ['#9A6B40', '#5B3C22'], stroke: '#3B2A1E', sw: 0.7},
  ];
}

/** biển tên địa điểm trên cột, chân cột ở `by` */
export const signpost = (cx: number, by: number, label: string, color = '#1D5FBF'): Shape[] => [
  {t: 'rect', x: cx - 1.6, y: by - 34, w: 3.2, h: 34, fill: STEEL, grad: cylH(STEEL), gdir: 'h'},
  // tên dài ("trường") thì biển rộng ra theo chữ
  {t: 'rect', x: cx - Math.max(12, label.length * 4.5 + 5), y: by - 52, w: Math.max(24, label.length * 9 + 10), h: 20, rx: 4, fill: color, grad: [shadeHex(color, 0.25), shadeHex(color, -0.15)], stroke: '#FFFFFF', sw: 1.6},
  txt(cx, by - 37, label, {size: 14, bold: true, fill: '#FFFFFF', halo: false}),
];

/** bóng đèn sợi đốt đứng: bầu thủy tinh, dây tóc, đui ren; `glow` 0…1 là độ sáng. (cx, by) = đáy đui */
export function bulb(cx: number, by: number, glow: number, k = 1): Shape[] {
  const g = Math.max(0, Math.min(1, glow));
  const q = place(cx, by, 1, k);
  const hot = g > 0.05;
  return [
    ...(hot ? [{t: 'circle', cx, cy: by - 32 * k, r: (24 + 30 * g) * k, fill: '#FFD54A', o: 0.1 + g * 0.22} as Shape, {t: 'circle', cx, cy: by - 32 * k, r: (19 + 14 * g) * k, fill: '#FFE68A', o: 0.16 + g * 0.34} as Shape] : []),
    {t: 'path', d: q('M-6 13 C-6 19 -15 22 -15 32 C-15 42 -8 48 0 48 C8 48 15 42 15 32 C15 22 6 19 6 13 Z'), fill: hot ? '#FFF2B8' : '#E6F0F7', grad: hot ? ['#FFFDF0', g > 0.5 ? '#FFE27A' : '#FFF0B5', '#F7E3A1'] : ['#FFFFFF', '#DCE8F0', '#C3D3DF'], stroke: '#7C8B98', w: 1.2, o: 0.94},
    {t: 'path', d: q('M-3 13 L-5 30 M3 13 L5 30'), stroke: '#6F7783', w: 1.2},
    {t: 'path', d: q('M-5 30 L-3 35 L-1.4 30 L0 35 L1.4 30 L3 35 L5 30'), stroke: hot ? (g > 0.4 ? '#F97316' : '#C2410C') : '#4A4F58', w: 1.8},
    {t: 'path', d: q('M-10 36 C-9 41 -6 44 -2 45'), stroke: '#FFFFFF', w: 2.2, o: 0.85},
    {t: 'path', d: q('M-7 13 L7 13 L6.4 2 L4 0 L-4 0 L-6.4 2 Z'), fill: '#B9A26B', grad: ['#7A6432', '#F0DFA8', '#B9973F', '#6B5320'], gdir: 'h', stroke: '#5A4A1E', w: 0.9},
    {t: 'path', d: q('M-7 10.4 L7 9 M-6.8 7.2 L6.8 5.8 M-6.4 4 L6.4 2.8'), stroke: '#5A4A1E', w: 1, o: 0.7},
  ];
}

/** pin trụ đứng, cực dương ở trên; (cx, cy) = tâm thân */
export const cell = (cx: number, cy: number, h = 54, w = 24): Shape[] => [
  {t: 'rect', x: cx - w * 0.18, y: cy - h / 2 - 5, w: w * 0.36, h: 6, rx: 1.5, fill: STEEL, grad: cylH('#C9CED6'), gdir: 'h', stroke: '#5B616B', sw: 0.8},
  {t: 'rect', x: cx - w / 2, y: cy - h / 2, w, h, rx: 3.5, fill: '#2B2823', grad: ['#0F0E0C', '#57524A', '#2B2823', '#0F0E0C'], gdir: 'h', stroke: '#0F0E0C', sw: 0.8},
  {t: 'rect', x: cx - w / 2, y: cy - h / 2, w, h: h * 0.34, rx: 3.5, fill: '#D97706', grad: ['#8A4B08', '#FCD34D', '#D97706', '#7C3A06'], gdir: 'h', stroke: '#5B2E05', sw: 0.8},
  txt(cx, cy - h / 2 + h * 0.24, '+', {size: 14, bold: true, fill: '#FFFFFF', halo: false}),
  txt(cx, cy + h / 2 - 6, '−', {size: 14, bold: true, fill: '#FFFFFF', halo: false}),
];

/** đồng hồ kim mặt tròn; `v` −1…1 là độ lệch kim (0 = giữa thang), `unit` ghi trên mặt */
export function dial(cx: number, cy: number, r: number, v: number, unit: string): Shape[] {
  const at = (u: number, k: number): [number, number] => [cx + r * k * Math.sin(u), cy + r * 0.34 - r * k * Math.cos(u)];
  const out: Shape[] = [
    {t: 'circle', cx, cy, r: r + 4, fill: '#33373D', grad: ['#7D8591', '#33373D', '#1D1B16'], stroke: '#14120F', w: 1, o: 1},
    {t: 'circle', cx, cy, r, fill: '#FFFDF7', grad: ['#FFFFFF', '#F1ECDF'], stroke: '#8E96A1', w: 0.8, o: 1},
  ];
  for (let i = -5; i <= 5; i++) {
    const [x1, y1] = at(i * 0.19, 1.02);
    const [x2, y2] = at(i * 0.19, i % 5 ? 0.92 : 0.84);
    out.push(ln(x1, y1, x2, y2, {stroke: C.ink, w: i % 5 ? 0.8 : 1.4}));
  }
  const [nx, ny] = at(Math.max(-1, Math.min(1, v)) * 0.95, 0.98);
  out.push(ln(cx, cy + r * 0.34, nx, ny, {stroke: C.red, w: 1.8}), {t: 'circle', cx, cy: cy + r * 0.34, r: r * 0.13, fill: '#33373D', o: 1}, txt(cx, cy + r * 0.8, unit, {size: 11, bold: true, halo: false}));
  return out;
}
