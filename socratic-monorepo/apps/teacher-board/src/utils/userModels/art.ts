/**
 * Kho hình 2D vẽ sẵn cho mô hình khai báo bằng dữ liệu: {t: 'art', art: 'tree', x, y, scale, …}. Agent chỉ chọn hình, đặt chỗ và gắn
 * đại lượng vào tham số; nét vẽ (chuyển sắc, khối, vệt sáng, bóng) nằm ở đây nên mô hình mới đẹp ngang mô hình làm tay.
 * Mỗi hình vẽ quanh gốc (0, 0) của nó: vật đứng → giữa đáy; nền → góc trên trái; dụng cụ tròn → tâm (ghi trong `note`).
 * Xem cả kho bằng mắt: `ART_SHEET=<tệp.html> npx vitest run src/__tests__/userArt.test.ts`.
 */
import {bacterium, cell, chromosome, enzyme, flowArrow, helix, neuron, phage} from '../presets/bioKit';
import {beaker, block, bunsen, cart, coil, cylH, dropper, ground, groundShadow, mass, pulley, resistor, ruler, shadeHex, testTube, wheel} from '../presets/sceneKit';
import type {Shape} from '../presets/types';
import {ball, candle, car, forceMeter, rabbit, tank} from '../drawn/look';

type A = Record<string, number>;
type Pt = [number, number];
interface Piece {
  /** tả ngắn cho agent, kèm chỗ của gốc */
  note: string;
  /** tham số -> [mặc định, nhỏ nhất, lớn nhất]; ngoài khoảng thì kẹp lại */
  args: Record<string, [number, number, number]>;
  color?: string;
  draw(a: A, c: string, label: string): Shape[];
}

const n1 = (v: number) => Math.round(v * 10) / 10;
const rnd = (i: number) => (((Math.sin(i * 91.7 + 3.1) * 43758.5) % 1) + 1) % 1;
const RAD = Math.PI / 180;
const path = (d: string, o: Partial<Extract<Shape, {t: 'path'}>> = {}): Shape => ({t: 'path', d, ...o});
const poly = (pts: Pt[], o: Partial<Extract<Shape, {t: 'poly'}>> = {}): Shape => ({t: 'poly', pts, close: true, ...o});
const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, w: number, o?: number): Shape => ({t: 'line', x1, y1, x2, y2, stroke, w, o});
/** hình tròn phẳng (có `o` thì engine không tự tô thành viên bi) */
const disc = (cx: number, cy: number, r: number, fill: string, o = 1, more: Partial<Extract<Shape, {t: 'circle'}>> = {}): Shape => ({t: 'circle', cx, cy, r, fill, o, ...more});
const ell = (cx: number, cy: number, rx: number, ry: number) => `M${n1(cx - rx)} ${n1(cy)} a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(2 * rx)} 0 a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-2 * rx)} 0`;
const paint = (c: string) => [shadeHex(c, 0.42), c, shadeHex(c, -0.3)];
const STEEL = '#9AA3AE';
const BRASS = '#C9A227';

/** đường bao của nhiều hình tròn chồng nhau (tán lá, mây), nhìn từ tâm chung */
function puff(circles: [number, number, number][], floor = Infinity): Pt[] {
  const ox = circles.reduce((s, c) => s + c[0], 0) / circles.length;
  const oy = circles.reduce((s, c) => s + c[1], 0) / circles.length;
  return Array.from({length: 96}, (_, i): Pt => {
    const a = (i * Math.PI) / 48;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    const far = Math.max(1, ...circles.map(([x, y, r]) => {
      const along = (x - ox) * ux + (y - oy) * uy;
      const off = r * r - ((x - ox) ** 2 + (y - oy) ** 2 - along * along);
      return off > 0 ? along + Math.sqrt(off) : 0;
    }));
    return [ox + far * ux, Math.min(floor, oy + far * uy)];
  });
}
/** thanh trụ bằng kim loại giữa hai điểm: mép tối, thân, vệt sáng */
function bar(x1: number, y1: number, x2: number, y2: number, w: number, c: string): Shape[] {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [nx, ny] = [(y2 - y1) / L, -(x2 - x1) / L];
  const s = nx > 0 || (nx === 0 && ny > 0) ? -1 : 1; // vệt sáng luôn ở phía trái trên
  const at = (k: number): [number, number, number, number] => [x1 + nx * k * s, y1 + ny * k * s, x2 + nx * k * s, y2 + ny * k * s];
  return [line(x1, y1, x2, y2, shadeHex(c, -0.5), w), line(...at(w * 0.04), c, w * 0.78), line(...at(w * 0.2), shadeHex(c, 0.6), w * 0.26)];
}
/** độ dẹt của mặt trụ nhìn hơi chếch: trụ to không được thành cái đĩa lớn */
const discRy = (w: number) => Math.min(10, Math.max(2.5, w * 0.075));
/** hình trụ đứng: đáy cong, mặt trên elip */
function drum(cx: number, top: number, w: number, h: number, c: string, ry = Math.max(2, w * 0.09)): Shape[] {
  return [
    path(`M${n1(cx - w / 2)} ${n1(top)} V${n1(top + h)} A${n1(w / 2)} ${n1(ry)} 0 0 0 ${n1(cx + w / 2)} ${n1(top + h)} V${n1(top)} Z`, {fill: c, grad: cylH(c), gdir: 'h', stroke: shadeHex(c, -0.55), w: 0.9}),
    path(ell(cx, top, w / 2, ry), {fill: shadeHex(c, 0.35), grad: [shadeHex(c, 0.6), shadeHex(c, 0.1)], gdir: 'h', stroke: shadeHex(c, -0.5), w: 0.9}),
  ];
}
const leafAt = (x: number, y: number, len: number, a: number, c = '#5E9A3C'): Shape[] => {
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const P = (u: number, v: number) => `${n1(x + ux * u * len - uy * v * len)} ${n1(y + uy * u * len + ux * v * len)}`;
  return [
    path(`M${P(0, 0)} C${P(0.25, -0.34)} ${P(0.7, -0.3)} ${P(1, 0)} C${P(0.7, 0.24)} ${P(0.3, 0.28)} ${P(0, 0)} Z`, {fill: c, grad: [shadeHex(c, 0.4), c, shadeHex(c, -0.28)], stroke: shadeHex(c, -0.42), w: 0.9}),
    path(`M${P(0.03, 0)} Q${P(0.5, -0.06)} ${P(0.93, 0)}`, {stroke: shadeHex(c, 0.5), w: 0.9, o: 0.85}),
  ];
};
/** mặt đất lượn sóng nhẹ: tung độ theo x */
const ridge = (w: number, h: number, seed: number) => (x: number) => h * (0.34 + 0.2 * Math.sin((x / w) * 5.1 + seed) + 0.1 * Math.sin((x / w) * 11.3 + seed * 2.3));
const across = (w: number, f: (x: number) => number, n = 48): Pt[] => Array.from({length: n + 1}, (_, i) => [(w * i) / n, f((w * i) / n)] as Pt);

export const ART: Record<string, Piece> = {
  // ================================================================ nền và thiên nhiên
  sky: {
    note: 'nền trời có mây mỏng và sương chân trời; gốc góc trên trái, đặt đầu tiên',
    args: {w: [640, 40, 1200], h: [360, 30, 900]},
    color: '#7FBDEB',
    draw: ({w, h}, c) => [
      {t: 'rect', x: 0, y: 0, w, h, fill: c, grad: [shadeHex(c, -0.12), shadeHex(c, 0.25), shadeHex(c, 0.72)]},
      ...[[0.2, 0.2, 0.16], [0.62, 0.12, 0.2], [0.84, 0.3, 0.13]].flatMap(([u, v, k]) => [
        path(ell(w * u, h * v, w * k, h * 0.022), {fill: '#FFFFFF', o: 0.3}),
        path(ell(w * (u + 0.05), h * (v + 0.025), w * k * 0.7, h * 0.014), {fill: '#FFFFFF', o: 0.28}),
      ]),
    ],
  },
  sun: {
    note: 'Mặt Trời có quầng sáng; gốc ở tâm',
    args: {r: [24, 8, 80]},
    draw: ({r}) => [disc(0, 0, r * 2.6, '#FFE7A0', 0.16), disc(0, 0, r * 2, '#FFE08A', 0.2), disc(0, 0, r * 1.45, '#FFD666', 0.32), {t: 'circle', cx: 0, cy: 0, r, fill: '#FFC93C', grad: ['#FFFBE3', '#FFDD5E', '#F9B233'], gdir: 'r', stroke: '#F2A51E', w: 0.8}],
  },
  cloud: {
    note: 'đám mây bông; dark 0 = trắng, 1 = mây mưa đen; gốc giữa đáy',
    args: {w: [120, 30, 320], dark: [0, 0, 1]},
    draw: ({w, dark}) => {
      const lobes = ([[-0.34, -0.13, 0.14], [-0.14, -0.25, 0.19], [0.12, -0.29, 0.22], [0.34, -0.15, 0.15], [0, -0.13, 0.17]] as const).map(([x, y, r]): [number, number, number] => [x * w, y * w, r * w]);
      const top = shadeHex('#FFFFFF', -0.42 * dark);
      const low = shadeHex('#BFD0E2', -0.55 * dark);
      return [
        poly(puff(lobes, 0), {fill: top, grad: [top, shadeHex(top, -0.03), low], stroke: shadeHex(low, -0.12), w: 0.9}),
        poly(puff(lobes.map(([x, y, r]) => [x * 0.96 + w * 0.02, y * 0.62, r * 0.72]), 0), {fill: low, o: 0.45}),
        ...lobes.slice(0, 4).map(([x, y, r]) => path(`M${n1(x - r * 0.72)} ${n1(y - r * 0.2)} A${n1(r * 0.8)} ${n1(r * 0.8)} 0 0 1 ${n1(x + r * 0.3)} ${n1(y - r * 0.72)}`, {stroke: '#FFFFFF', w: Math.max(1.4, w * 0.022), o: 0.85 - 0.5 * dark})),
      ];
    },
  },
  rain: {
    note: 'màn mưa rơi trong ô w × h, rơi theo thời gianhời gian; gốc giữa cạnh trên, đặt ngay dưới mây',
    args: {w: [90, 20, 400], h: [90, 20, 400], n: [18, 4, 60], time: [0, 0, 1e6]},
    color: '#4C97D8',
    draw: ({w, h, n, time: t}, c) => Array.from({length: Math.round(n)}, (_, i) => {
      const u = (rnd(i + 7) + t * 1.1) % 1;
      const x = (rnd(i) - 0.5) * w;
      return [line(x + 3, u * (h - 13), x, u * (h - 13) + 13, c, 1.8, 0.85 - 0.35 * u), disc(x - 0.3, u * (h - 13) + 13, 1.6, shadeHex(c, 0.35), 0.9)];
    }).flat(),
  },
  vapor: {
    note: 'hơi nước hoặc khí bốc lên, uốn lượn theo thời gian; gốc giữa đáy',
    args: {w: [80, 10, 300], h: [80, 20, 260], n: [4, 1, 10], time: [0, 0, 1e6]},
    color: '#5BA7DE',
    draw: ({w, h, n, time: t}, c) => Array.from({length: Math.round(n)}, (_, i) => {
      const x = n > 1 ? (i / (Math.round(n) - 1) - 0.5) * w : 0;
      const at = (u: number): Pt => [x + 5 * Math.sin(u * 7 - t * 2.4 + i), -u * h];
      const pts = Array.from({length: 19}, (_, k) => at(k / 18));
      const [tx, ty] = pts[18];
      return [
        ...[0, 1, 2].map((s): Shape => poly(pts.slice(s * 6, s * 6 + 7), {close: false, stroke: c, w: 2.1, o: 0.35 + 0.25 * s})),
        poly([[tx - 4.6, ty + 3], [tx, ty - 6], [tx + 4.6, ty + 3]], {fill: c, o: 0.9}),
      ];
    }).flat(),
  },
  mountain: {
    note: 'dãy núi ba đỉnh có mặt sáng, mặt khuất, tuyết trên đỉnh (snow 0–1); gốc giữa đáy',
    args: {w: [280, 60, 900], h: [120, 30, 400], snow: [0.35, 0, 0.8]},
    color: '#7D8AA0',
    draw: ({w, h, snow}, c) => ([[-0.27, 0.72, 0.1], [0.3, 0.62, 0.05], [0.02, 1, 0]] as const).flatMap(([u, k, pale], j) => {
      const x = u * w;
      const H = k * h;
      const B = w * 0.25 * (0.6 + k * 0.5);
      const base = shadeHex(c, pale * 3);
      const mid: Pt[] = [[x, -H], [x + B * 0.09, -H * 0.72], [x - B * 0.05, -H * 0.46], [x + B * 0.14, -H * 0.2], [x + B * 0.04, 0]];
      const L = (q: number): Pt => [x - B * q * (1 + 0.05 * Math.sin(q * 13 + j)), -H * (1 - q)];
      const R = (q: number): Pt => [x + B * q * (1 + 0.06 * Math.sin(q * 11 + j)), -H * (1 - q)];
      const qs = [0.2, 0.4, 0.6, 0.8, 1];
      const s = snow * (0.6 + 0.4 * k);
      return [
        poly([mid[0], ...qs.map(L), ...mid.slice(1).reverse()], {fill: shadeHex(base, 0.25), grad: [shadeHex(base, 0.42), shadeHex(base, 0.12)]}),
        poly([mid[0], ...qs.map(R), ...mid.slice(1).reverse()], {fill: shadeHex(base, -0.18), grad: [shadeHex(base, -0.08), shadeHex(base, -0.32)]}),
        ...(s > 0.02 ? [
          poly([mid[0], L(s * 0.6), L(s), [x - B * s * 0.62, -H * (1 - s * 0.82)], [x - B * s * 0.38, -H * (1 - s * 1.12)], [x - B * s * 0.12, -H * (1 - s * 0.8)], [x + B * 0.06 * s, -H * (1 - s * 1.05)]], {fill: '#FFFFFF', grad: ['#FFFFFF', '#E8F0F8']}),
          poly([mid[0], R(s * 0.6), R(s), [x + B * s * 0.6, -H * (1 - s * 0.8)], [x + B * s * 0.34, -H * (1 - s * 1.08)], [x + B * 0.06 * s, -H * (1 - s * 1.05)]], {fill: '#CBD8E6', grad: ['#DDE7F1', '#B7C7D9']}),
        ] : []),
      ];
    }),
  },
  hill: {
    note: 'đồi cỏ lượn sóng có cụm cỏ, kín tới đáy ô w × h; gốc góc trên trái; mặt đất cao khoảng 0,15h–0,6h dưới gốc',
    args: {w: [640, 40, 1200], h: [120, 20, 500], seed: [1, 0, 20]},
    color: '#79AE4C',
    draw: ({w, h, seed}, c) => {
      const f = ridge(w, h, seed);
      const back = (x: number) => f(x) - h * (0.1 + 0.07 * Math.sin((x / w) * 7 + seed + 2));
      return [
        poly([...across(w, back), [w, h], [0, h]], {fill: shadeHex(c, 0.25), grad: [shadeHex(c, 0.45), shadeHex(c, 0.05)]}),
        poly([...across(w, f), [w, h], [0, h]], {fill: c, grad: [shadeHex(c, 0.28), c, shadeHex(c, -0.35)]}),
        poly(across(w, f), {close: false, stroke: shadeHex(c, 0.5), w: 2, o: 0.8}),
        ...Array.from({length: Math.round(w / 26)}, (_, i) => {
          const x = 8 + rnd(i + seed) * (w - 16);
          const y = f(x) + rnd(i + 40) * (h - f(x)) * 0.55 + 3;
          const g = shadeHex(c, rnd(i + 9) > 0.5 ? -0.3 : 0.35);
          return [-1, 0, 1].map((k) => path(`M${n1(x + k * 1.6)} ${n1(y)} q${k * 1.2} -4 ${k * 3.4} -${6 + k * k}`, {stroke: g, w: 1.2, o: 0.8}));
        }).flat(),
      ];
    },
  },
  sea: {
    note: 'mặt nước (biển, hồ) có sóng theo thời gian, sẫm dần xuống đáy; gốc góc trên trái, mặt nước ở y = 0',
    args: {w: [320, 30, 1200], h: [120, 12, 600], time: [0, 0, 1e6]},
    color: '#2F86C8',
    draw: ({w, h, time: t}, c) => {
      const f = (x: number) => 2.4 * Math.sin(x * 0.075 + t * 1.7) + 1.2 * Math.sin(x * 0.16 - t * 1.1);
      return [
        poly([...across(w, f, 60), [w, h], [0, h]], {fill: c, grad: [shadeHex(c, 0.45), c, shadeHex(c, -0.5)]}),
        poly(across(w, f, 60), {close: false, stroke: '#E9F7FF', w: 2.1, o: 0.9}),
        ...Array.from({length: Math.round((w * Math.min(h, 160)) / 1900)}, (_, i) => {
          const v = rnd(i + 3);
          const L = 10 + 16 * (1 - v);
          const x = 4 + ((rnd(i) * w + t * (4 + 3 * v)) % Math.max(1, w - L * 2 - 8));
          return path(`M${n1(x)} ${n1(9 + v * (h - 16))} q${n1(L / 2)} -4 ${n1(L)} 0 q${n1(L / 2)} 3.4 ${n1(L)} 0`, {stroke: '#FFFFFF', w: 1.2, o: 0.42 - 0.3 * v});
        }),
      ];
    },
  },
  shore: {
    note: 'bờ cát thoải từ đất liền (trái) xuống nước (phải), che chỗ đất giáp biển; gốc góc trên trái, đặt x ĐÚNG ở mép phải của đất, y ở mặt đất, khai sau đất và biển',
    args: {w: [120, 30, 500], h: [140, 20, 500]},
    color: '#E3C58C',
    draw: ({w, h}, c) => {
      const f = (x: number) => h * (0.04 + 0.96 * (0.5 - 0.5 * Math.cos((Math.PI * x) / w)) ** 1.25) + 1.6 * Math.sin(x * 0.21);
      return [
        poly([...across(w, f), [0, h]], {fill: c, grad: [shadeHex(c, 0.4), c, shadeHex(c, -0.35)]}),
        poly(across(w, f), {close: false, stroke: '#FFF6DF', w: 2.2, o: 0.9}),
        ...Array.from({length: Math.round((w * h) / 500)}, (_, i) => {
          const x = rnd(i + 21) * w * 0.8;
          const y = f(x) + 5 + rnd(i + 33) * (h - f(x) - 8);
          return disc(x, y, 0.8 + rnd(i) * 1.5, shadeHex(c, rnd(i + 5) > 0.6 ? 0.4 : -0.35), 0.7);
        }),
      ];
    },
  },
  stream: {
    note: 'dòng nước chảy trên mặt đất, xuôi từ trên trái xuống dưới phải, loang rộng dần, sóng chạy theo thời gian; h = độ hạ; gốc ở đầu nguồn',
    args: {w: [160, 40, 600], h: [50, 0, 300], time: [0, -1e6, 1e6]},
    color: '#3E95DE',
    draw: ({w, h, time}, c) => {
      const mid = (u: number) => h * u + 5 * Math.sin(u * 9) * Math.sin(Math.PI * u);
      const half = (u: number) => 2.5 + 5.5 * u;
      const at = (f: (u: number) => number) => across(w, (x) => f(x / w));
      const dash = (i: number) => {
        const u = (((i / 9 + time * 0.12) % 1) + 1) % 1 * 0.92;
        const side = half(u) * (rnd(i + 3) - 0.5);
        return line(u * w, mid(u) + side, (u + 0.06) * w, mid(u + 0.06) + side, '#FFFFFF', 1.6, 0.75);
      };
      return [
        poly([...at((u) => mid(u) - half(u)), ...at((u) => mid(u) + half(u)).reverse()], {fill: c, grad: [shadeHex(c, 0.45), c, shadeHex(c, -0.2)], stroke: shadeHex(c, -0.3), w: 1}),
        ...Array.from({length: 9}, (_, i) => dash(i)),
      ];
    },
  },
  stoma: {
    note: 'khí khổng nhìn từ mặt lá: hai tế bào hạt đậu có lục lạp, nhân, thành trong dày; open 0 = đóng, 1 = mở; gốc ở tâm khe',
    args: {r: [50, 16, 160], open: [1, 0, 1]},
    color: '#7DB85A',
    draw: ({r, open}, c) => {
      const p = r * 0.42 * open;
      const out = r * (0.92 + 0.2 * open);
      const guard = (s: number) => [
        path(`M0 ${n1(-r)} C${n1(s * out * 1.25)} ${n1(-r)} ${n1(s * out * 1.25)} ${n1(r)} 0 ${n1(r)} C${n1(s * p * 1.33)} ${n1(r * 0.55)} ${n1(s * p * 1.33)} ${n1(-r * 0.55)} 0 ${n1(-r)} Z`, {fill: c, grad: [shadeHex(c, 0.45), c, shadeHex(c, -0.28)], stroke: shadeHex(c, -0.5), w: 1.6}),
        path(`M0 ${n1(-r * 0.93)} C${n1(s * p * 1.33)} ${n1(-r * 0.52)} ${n1(s * p * 1.33)} ${n1(r * 0.52)} 0 ${n1(r * 0.93)}`, {stroke: shadeHex(c, -0.58), w: Math.max(2, r * 0.07)}),
        ...[-0.56, -0.3, 0.24, 0.5].flatMap((v, i) => {
          const x = s * (p * (1 - v * v) + (out * 0.94 * (1 - v * v) - p * (1 - v * v)) * (i % 2 ? 0.64 : 0.45));
          return [path(ell(x, v * r, r * 0.1, r * 0.065), {fill: '#3F8B34', stroke: '#23591D', w: 0.8}), disc(x - r * 0.03, v * r - r * 0.02, r * 0.02, '#D7F0BE', 0.9)];
        }),
        disc(s * (p + (out * 0.94 - p) * 0.55), -r * 0.02, r * 0.1, '#D9C2E8', 1, {stroke: '#7D5B98', w: 1}),
      ];
      const lobes = Array.from({length: 73}, (_, i): Pt => {
        const a = (i * 5 * Math.PI) / 180;
        const k = r * (1.62 + 0.09 * Math.sin(a * 7));
        return [k * Math.cos(a), k * Math.sin(a)];
      });
      return [
        poly(lobes, {fill: shadeHex(c, 0.5), grad: [shadeHex(c, 0.68), shadeHex(c, 0.5), shadeHex(c, 0.22)], stroke: shadeHex(c, -0.2), w: 1.4}),
        ...[20, 75, 130, 200, 255, 310].map((a) => path(`M${n1(1.16 * r * Math.cos(a * RAD))} ${n1(1.16 * r * Math.sin(a * RAD))} Q${n1(1.36 * r * Math.cos((a + 9) * RAD))} ${n1(1.36 * r * Math.sin((a + 9) * RAD))} ${n1(1.58 * r * Math.cos(a * RAD))} ${n1(1.58 * r * Math.sin(a * RAD))}`, {stroke: shadeHex(c, -0.2), w: 1.4, o: 0.75})),
        ...(open > 0.02 ? [path(`M0 ${n1(-r)} C${n1(p * 1.33)} ${n1(-r * 0.55)} ${n1(p * 1.33)} ${n1(r * 0.55)} 0 ${n1(r)} C${n1(-p * 1.33)} ${n1(r * 0.55)} ${n1(-p * 1.33)} ${n1(-r * 0.55)} 0 ${n1(-r)} Z`, {fill: '#17301A', grad: ['#0E1F10', '#28492A']})] : []),
        ...guard(-1),
        ...guard(1),
      ];
    },
  },
  drop: {
    note: 'giọt nước có vệt sáng; gốc ở tâm phần tròn',
    args: {r: [11, 3, 60]},
    color: '#3E95DE',
    draw: ({r}, c) => [
      path(`M0 ${n1(-1.75 * r)} C${n1(0.35 * r)} ${n1(-1.05 * r)} ${n1(r)} ${n1(-0.6 * r)} ${n1(r)} ${n1(0.05 * r)} A${n1(r)} ${n1(r)} 0 0 1 ${n1(-r)} ${n1(0.05 * r)} C${n1(-r)} ${n1(-0.6 * r)} ${n1(-0.35 * r)} ${n1(-1.05 * r)} 0 ${n1(-1.75 * r)} Z`, {fill: c, grad: [shadeHex(c, 0.65), c, shadeHex(c, -0.35)], stroke: shadeHex(c, -0.5), w: 1}),
      path(`M${n1(-0.62 * r)} ${n1(0.02 * r)} A${n1(0.66 * r)} ${n1(0.66 * r)} 0 0 0 ${n1(-0.2 * r)} ${n1(0.6 * r)}`, {stroke: '#FFFFFF', w: Math.max(1, r * 0.16), o: 0.85}),
      disc(0.34 * r, -0.3 * r, r * 0.13, '#FFFFFF', 0.8),
    ],
  },
  soil: {
    note: 'mặt cắt đất: lớp mùn, đất, sét, đá gốc, có sỏi; water 0–1 = phần dày đã ngậm nước ngầm từ đáy lên; gốc góc trên trái',
    args: {w: [640, 40, 1200], h: [140, 30, 600], water: [0, 0, 1]},
    draw: ({w, h, water}) => {
      const cut = (k: number, s: number) => (x: number) => (k === 0 ? 0 : h * k + 3.4 * Math.sin((x / w) * 14 + s) + 2 * Math.sin((x / w) * 31 + s));
      const beds: [number, string][] = [[0, '#5E4226'], [0.16, '#96693C'], [0.5, '#BC9061'], [0.8, '#8D8A84']];
      const table = (x: number) => h * (1 - water) + 2.4 * Math.sin((x / w) * 12);
      return [
        ...beds.map(([k, c], i) => poly([...across(w, cut(k, i * 2)), [w, h], [0, h]], {fill: c, grad: [shadeHex(c, 0.18), c, shadeHex(c, -0.22)]})),
        ...Array.from({length: Math.round((w * h) / 1500)}, (_, i) => {
          const v = 0.06 + rnd(i + 11) * 0.88;
          const r = 1.4 + rnd(i + 5) * (v > 0.8 ? 6 : v > 0.45 ? 4 : 2);
          return path(ell(Math.max(8, Math.min(w - 8, rnd(i) * w)), Math.min(h - 6, v * h), r * 1.35, r), {fill: v > 0.8 ? '#B9B6AF' : shadeHex('#C9A57A', rnd(i + 2) * 0.4 - 0.2), stroke: '#4B3820', w: 0.5, o: 0.75});
        }),
        ...(water > 0 ? [poly([...across(w, table), [w, h], [0, h]], {fill: '#2F86C8', o: 0.42}), poly(across(w, table), {close: false, stroke: '#CFEBFF', w: 1.8, dash: '7 5', o: 0.95})] : []),
      ];
    },
  },
  tree: {
    note: 'cây tán rộng; gốc giữa đáy thân',
    args: {h: [120, 30, 320]},
    color: '#4F9140',
    draw: ({h}, c) => {
      const b = h * 0.055;
      const y = -h * 0.66;
      const R = h * 0.2;
      const lobes: [number, number, number][] = [[-1.05, 0.35, 0.75], [1.05, 0.35, 0.75], [-0.75, -0.45, 0.8], [0.75, -0.45, 0.8], [0, -0.85, 0.85], [0, 0.3, 0.95]].map(([u, v, r]) => [u * R, y + v * R, r * R]);
      const layer = (k: number, dx: number, dy: number, sh: number): Shape => poly(puff(lobes.map(([x, q, r]) => [x * k + dx * R, y + (q - y) * k + dy * R, r * k])), {fill: shadeHex(c, sh), grad: [shadeHex(c, sh + 0.18), shadeHex(c, sh - 0.08)]});
      return [
        ...groundShadow(0, 1, h * 0.2, h * 0.025),
        path(`M${n1(-b * 1.9)} 0 Q${n1(-b)} ${n1(-h * 0.05)} ${n1(-b * 0.8)} ${n1(-h * 0.2)} L${n1(-b * 0.6)} ${n1(-h * 0.55)} H${n1(b * 0.6)} L${n1(b * 0.8)} ${n1(-h * 0.2)} Q${n1(b)} ${n1(-h * 0.05)} ${n1(b * 2)} 0 Q0 ${n1(-h * 0.025)} ${n1(-b * 1.9)} 0 Z`, {fill: '#7A5533', grad: ['#A57B4F', '#7A5533', '#4A3019'], gdir: 'h', stroke: '#3E2813', w: 0.8}),
        ...[-1, 1].map((d) => path(`M${n1(d * b * 0.2)} ${n1(-h * 0.36)} Q${n1(d * h * 0.05)} ${n1(-h * 0.44)} ${n1(d * h * 0.12)} ${n1(-h * 0.52)}`, {stroke: '#6A4828', w: Math.max(2, b * 0.6)})),
        ...[-0.3, 0.25].map((k) => path(`M${n1(k * b)} ${n1(-h * 0.06)} Q${n1(k * b * 1.8)} ${n1(-h * 0.2)} ${n1(k * b)} ${n1(-h * 0.34)}`, {stroke: '#3E2813', w: 0.9, o: 0.6})),
        poly(puff(lobes), {fill: shadeHex(c, -0.38), grad: [shadeHex(c, -0.2), shadeHex(c, -0.48)], stroke: shadeHex(c, -0.55), w: 0.8}),
        layer(0.88, -0.07, -0.12, -0.08),
        layer(0.66, -0.2, -0.3, 0.12),
        layer(0.38, -0.36, -0.55, 0.32),
        ...Array.from({length: 26}, (_, i) => {
          const a = rnd(i) * 6.28;
          const q = Math.sqrt(rnd(i + 30)) * R * 1.35;
          return path(`M${n1(Math.cos(a) * q - 2.5)} ${n1(y + Math.sin(a) * q * 0.9)} q2.5 -3.4 5 0`, {stroke: shadeHex(c, rnd(i + 60) > 0.5 ? -0.45 : 0.45), w: 1, o: 0.55});
        }),
      ];
    },
  },
  pine: {
    note: 'cây thông; gốc giữa đáy thân',
    args: {h: [120, 30, 320]},
    color: '#2F7350',
    draw: ({h}, c) => [
      ...groundShadow(0, 1, h * 0.15, h * 0.02),
      {t: 'rect', x: -h * 0.03, y: -h * 0.18, w: h * 0.06, h: h * 0.18, fill: '#6A4828', grad: ['#94683E', '#6A4828', '#3E2813'], gdir: 'h'},
      ...[0, 1, 2, 3].flatMap((i) => {
        const y = -h * (0.12 + i * 0.2);
        const W = h * (0.24 - i * 0.045);
        const H = h * 0.33;
        const hem = Array.from({length: 9}, (_, k): Pt => [-W + (k * W) / 4, y + (k % 2 ? -h * 0.03 : 0) - Math.abs(k - 4) * -0.6]);
        return [
          poly([[0, y - H], ...hem.slice().reverse()], {fill: c, grad: [shadeHex(c, 0.3), c, shadeHex(c, -0.35)], stroke: shadeHex(c, -0.5), w: 0.7}),
          poly([[0, y - H], [-W * 0.3, y - H * 0.45], [-W * 0.62, y - H * 0.12]], {close: false, stroke: shadeHex(c, 0.5), w: 1.4, o: 0.6}),
        ];
      }),
    ],
  },
  plant: {
    note: 'cây con có lá so le; roots 1 = vẽ cả rễ dưới gốc; gốc là chỗ thân chạm đất',
    args: {h: [90, 20, 260], roots: [0, 0, 1], sway: [0, -1, 1]},
    draw: ({h, roots, sway}) => {
      const at = (u: number): Pt => [sway * h * 0.14 * u * u + Math.sin(u * 5) * h * 0.012, -h * u];
      return [
        ...(roots > 0.5 ? [-0.9, -0.45, 0, 0.4, 0.85].flatMap((k, i) => {
          const L = h * (0.42 - Math.abs(k) * 0.1);
          return [
            path(`M0 0 C${n1(k * h * 0.06)} ${n1(L * 0.35)} ${n1(k * h * 0.3)} ${n1(L * 0.45)} ${n1(k * h * 0.34)} ${n1(L)}`, {stroke: '#D9BE94', w: 2.4 - Math.abs(k)}),
            ...[0.45, 0.7].map((q) => path(`M${n1(k * h * 0.26 * q)} ${n1(L * q)} q${i % 2 ? 7 : -7} 3 ${i % 2 ? 11 : -11} 10`, {stroke: '#D9BE94', w: 0.9})),
          ];
        }) : []),
        poly(Array.from({length: 13}, (_, i) => at(i / 12)), {close: false, stroke: '#4C7F2F', w: Math.max(2, h * 0.04)}),
        poly(Array.from({length: 13}, (_, i): Pt => [at(i / 12)[0] - 0.8, at(i / 12)[1]]), {close: false, stroke: '#9CCB72', w: 1.1}),
        ...[0.25, 0.42, 0.58, 0.74, 0.88].flatMap((u, i) => leafAt(...at(u), h * (0.36 - u * 0.17), i % 2 ? -0.5 : Math.PI + 0.5)),
        ...leafAt(...at(1), h * 0.18, -1.2, '#7DB651'), ...leafAt(...at(1), h * 0.16, -2, '#8CC25E'),
      ];
    },
  },
  leaf: {
    note: 'một chiếc lá nằm ngang có gân; gốc ở cuống lá bên trái',
    args: {w: [120, 16, 400]},
    color: '#5E9A3C',
    draw: ({w}, c) => [
      line(-w * 0.12, 0, 0, 0, shadeHex(c, -0.3), Math.max(1.5, w * 0.022)),
      ...leafAt(0, 0, w, 0, c),
      ...[0.2, 0.35, 0.5, 0.65, 0.8].flatMap((u) => [-1, 1].map((d) => path(`M${n1(w * u)} 0 Q${n1(w * (u + 0.06))} ${n1(d * w * 0.09)} ${n1(w * (u + 0.13))} ${n1(d * w * 0.17 * (1.1 - u * 0.8))}`, {stroke: shadeHex(c, 0.45), w: 0.9, o: 0.75}))),
    ],
  },
  grass: {
    note: 'bụi cỏ; gốc giữa đáy',
    args: {w: [60, 10, 300], h: [20, 6, 80], sway: [0, -1, 1]},
    color: '#6FA544',
    draw: ({w, h, sway}, c) => Array.from({length: Math.max(7, Math.round(w / 2.6))}, (_, i) => {
      const n = Math.max(7, Math.round(w / 2.6));
      const x = ((i + rnd(i)) / n - 0.5) * w;
      const k = 0.6 + rnd(i + 9) * 0.4;
      const lean = (rnd(i + 4) - 0.5) * h * 0.7 + sway * h * 0.4;
      return path(`M${n1(x - 1.4)} 0 Q${n1(x + lean * 0.2)} ${n1(-h * k * 0.6)} ${n1(x + lean)} ${n1(-h * k)} Q${n1(x + lean * 0.3 + 1.6)} ${n1(-h * k * 0.5)} ${n1(x + 1.6)} 0 Z`, {fill: shadeHex(c, rnd(i + 2) * 0.6 - 0.3)});
    }),
  },
  fish: {
    note: 'con cá bơi sang trái; gốc ở tâm thân',
    args: {w: [54, 14, 220], tail: [0, -1, 1]},
    color: '#E58A3A',
    draw: ({w, tail}, c) => {
      const h = w * 0.21;
      return [
        path(`M${n1(w * 0.3)} 0 Q${n1(w * 0.42)} ${n1(-h * 0.5 + tail * 3)} ${n1(w * 0.52)} ${n1(-h * 1.1 + tail * 5)} Q${n1(w * 0.44)} ${n1(tail * 4)} ${n1(w * 0.52)} ${n1(h * 1.1 + tail * 5)} Q${n1(w * 0.42)} ${n1(h * 0.5 + tail * 3)} ${n1(w * 0.3)} 0 Z`, {fill: shadeHex(c, -0.12), grad: [shadeHex(c, 0.2), shadeHex(c, -0.3)], stroke: shadeHex(c, -0.5), w: 0.9}),
        path(`M${n1(-w * 0.08)} ${n1(-h * 0.8)} Q${n1(w * 0.02)} ${n1(-h * 1.7)} ${n1(w * 0.18)} ${n1(-h * 0.6)} Z`, {fill: shadeHex(c, -0.15), stroke: shadeHex(c, -0.5), w: 0.8}),
        path(`M${n1(-w * 0.46)} 0 C${n1(-w * 0.3)} ${n1(-h * 1.25)} ${n1(w * 0.1)} ${n1(-h * 1.2)} ${n1(w * 0.34)} 0 C${n1(w * 0.1)} ${n1(h * 1.2)} ${n1(-w * 0.3)} ${n1(h * 1.25)} ${n1(-w * 0.46)} 0 Z`, {fill: c, grad: [shadeHex(c, -0.05), shadeHex(c, 0.25), shadeHex(c, 0.75)], stroke: shadeHex(c, -0.5), w: 1}),
        ...[-0.12, 0, 0.12].flatMap((u) => [-0.35, 0.25].map((v) => path(`M${n1(w * u)} ${n1(h * (v - 0.25))} q${n1(-w * 0.045)} ${n1(h * 0.25)} 0 ${n1(h * 0.5)}`, {stroke: shadeHex(c, -0.35), w: 0.8, o: 0.6}))),
        path(`M${n1(-w * 0.24)} ${n1(-h * 0.7)} Q${n1(-w * 0.17)} 0 ${n1(-w * 0.24)} ${n1(h * 0.7)}`, {stroke: shadeHex(c, -0.45), w: 1}),
        disc(-w * 0.33, -h * 0.22, Math.max(1.6, w * 0.042), '#FFFFFF'), disc(-w * 0.34, -h * 0.22, Math.max(0.9, w * 0.022), '#1D1B16'),
      ];
    },
  },
  // ================================================================ con người, công trình
  person: {
    note: 'người đứng nhìn thẳng; arm (độ) = góc nâng tay phải của hình, 0 là buông, 90 là giơ ngang; color = màu áo; gốc giữa hai chân',
    args: {h: [110, 30, 320], arm: [8, 0, 170]},
    color: '#3E7CC4',
    draw: ({h, arm}, c) => {
      const u = h / 100;
      const skin = '#EFC3A0';
      const limb = (x1: number, y1: number, x2: number, y2: number, w: number, col: string) => [line(x1 * u, y1 * u, x2 * u, y2 * u, shadeHex(col, -0.4), (w + 1.2) * u), line(x1 * u, y1 * u, x2 * u, y2 * u, col, w * u)];
      const hand = (d: number, a: number): Shape[] => {
        const [sx, sy] = [d * 9.5, -76];
        const [ex, ey] = [sx + d * 15 * Math.sin(a * RAD), sy + 15 * Math.cos(a * RAD)];
        const [hx, hy] = [ex + d * 13 * Math.sin((a + 8) * RAD), ey + 13 * Math.cos((a + 8) * RAD)];
        return [...limb(sx, sy, ex, ey, 6, shadeHex(c, -0.08)), ...limb(ex, ey, hx, hy, 4.4, skin), disc(hx * u, hy * u, 3 * u, skin, 1, {stroke: shadeHex(skin, -0.35), w: 0.6})];
      };
      return [
        ...groundShadow(0, 1, 15 * u, 2.4 * u),
        ...[-1, 1].flatMap((d) => [
          path(`M${n1(d * 0.8 * u)} ${n1(-46 * u)} L${n1(d * 9.4 * u)} ${n1(-46 * u)} L${n1(d * 8 * u)} ${n1(-4 * u)} L${n1(d * 2.4 * u)} ${n1(-4 * u)} Z`, {fill: '#3B4A63', grad: ['#536584', '#34425A', '#273246'], stroke: '#1E2838', w: 0.8}),
          path(`M${n1(d * 1.8 * u)} 0 V${n1(-4.6 * u)} H${n1(d * 8.4 * u)} Q${n1(d * 12.5 * u)} ${n1(-3.4 * u)} ${n1(d * 12.5 * u)} 0 Z`, {fill: '#3A2E28', grad: ['#6B564A', '#2B211C']}),
        ]),
        ...hand(-1, 8),
        path(`M${n1(-10.5 * u)} ${n1(-77 * u)} Q${n1(-5 * u)} ${n1(-81 * u)} 0 ${n1(-81 * u)} Q${n1(5 * u)} ${n1(-81 * u)} ${n1(10.5 * u)} ${n1(-77 * u)} L${n1(10 * u)} ${n1(-45 * u)} H${n1(-10 * u)} Z`, {fill: c, grad: [shadeHex(c, 0.35), c, shadeHex(c, -0.25)], stroke: shadeHex(c, -0.5), w: 0.9}),
        path(`M${n1(-3.6 * u)} ${n1(-81 * u)} L0 ${n1(-76.5 * u)} L${n1(3.6 * u)} ${n1(-81 * u)} Z`, {fill: shadeHex(skin, -0.08)}),
        ...hand(1, arm),
        {t: 'rect', x: -2.4 * u, y: -85 * u, w: 4.8 * u, h: 6 * u, fill: shadeHex(skin, -0.14)},
        path(ell(0, -91 * u, 6.4 * u, 7.6 * u), {fill: skin, grad: [shadeHex(skin, 0.3), skin], gdir: 'r', stroke: shadeHex(skin, -0.4), w: 0.7}),
        path(`M${n1(-6.8 * u)} ${n1(-90.5 * u)} Q${n1(-7.6 * u)} ${n1(-100.5 * u)} 0 ${n1(-100.5 * u)} Q${n1(7.6 * u)} ${n1(-100.5 * u)} ${n1(6.8 * u)} ${n1(-90.5 * u)} Q${n1(5.6 * u)} ${n1(-95.5 * u)} ${n1(1 * u)} ${n1(-95.8 * u)} Q${n1(-4.6 * u)} ${n1(-95.6 * u)} ${n1(-6.8 * u)} ${n1(-90.5 * u)} Z`, {fill: '#33261E', grad: ['#5A4436', '#2A1E17']}),
        disc(-2.4 * u, -90.6 * u, 0.85 * u, '#2B211C'), disc(2.4 * u, -90.6 * u, 0.85 * u, '#2B211C'),
        path(`M${n1(-2 * u)} ${n1(-86.8 * u)} q${n1(2 * u)} ${n1(1.7 * u)} ${n1(4 * u)} 0`, {stroke: '#A05A44', w: Math.max(0.8, 0.8 * u)}),
      ];
    },
  },
  eye: {
    note: 'mắt người quan sát nhìn ngang sang trái; gốc ở giữa giác mạc',
    args: {w: [44, 16, 140]},
    draw: ({w}) => [
      path(`M${n1(w)} ${n1(-w * 0.42)} Q${n1(w * 0.35)} ${n1(-w * 0.52)} 0 0 Q${n1(w * 0.35)} ${n1(w * 0.46)} ${n1(w)} ${n1(w * 0.36)}`, {fill: '#FBFAF6', grad: ['#E6E1D6', '#FFFFFF', '#DAD3C4'], stroke: '#5A4336', w: 1.6}),
      path(ell(w * 0.17, 0, w * 0.09, w * 0.23), {fill: '#5B7FA6', grad: ['#8FB3D6', '#365A80'], stroke: '#23405E', w: 0.9}),
      path(ell(w * 0.14, 0, w * 0.045, w * 0.11), {fill: '#14110E'}),
      path(`M${n1(w * 0.02)} ${n1(-w * 0.1)} Q${n1(w * 0.4)} ${n1(-w * 0.66)} ${n1(w * 1.04)} ${n1(-w * 0.5)}`, {stroke: '#4A342A', w: 2.4}),
      ...[0.12, 0.26, 0.4, 0.54].map((u) => path(`M${n1(w * u)} ${n1(-w * (0.26 + u * 0.5))} q${n1(-w * 0.07)} ${n1(-w * 0.05)} ${n1(-w * 0.13)} ${n1(-w * 0.14)}`, {stroke: '#33261E', w: 1.3})),
    ],
  },
  house: {
    note: 'ngôi nhà mái ngói; color = màu mái; gốc giữa đáy',
    args: {w: [100, 30, 320]},
    color: '#C2553A',
    draw: ({w}, c) => {
      const h = w * 0.42;
      const win = (x: number): Shape[] => [
        {t: 'rect', x: x - w * 0.075, y: -h * 0.78, w: w * 0.15, h: h * 0.4, rx: 1.5, fill: '#A9D3EA', grad: ['#E6F6FD', '#7DB4D4'], stroke: '#FFFFFF', sw: 2},
        line(x, -h * 0.78, x, -h * 0.38, '#FFFFFF', 1.3), line(x - w * 0.075, -h * 0.58, x + w * 0.075, -h * 0.58, '#FFFFFF', 1.3),
      ];
      return [
        ...groundShadow(0, 1, w * 0.52, w * 0.035),
        {t: 'rect', x: w * 0.2, y: -h * 1.98, w: w * 0.1, h: h * 0.7, fill: '#A2573F', grad: ['#C77B60', '#7E3D2A'], gdir: 'h', stroke: '#6A3121', sw: 0.8},
        {t: 'rect', x: -w * 0.44, y: -h, w: w * 0.88, h, fill: '#F4E9D3', grad: ['#D9C9A8', '#FBF4E4', '#EBDDBF'], stroke: '#B7A27A', sw: 0.9},
        {t: 'rect', x: -w * 0.44, y: -h * 0.09, w: w * 0.88, h: h * 0.09, fill: '#A89A84'},
        poly([[-w * 0.52, -h * 0.97], [-w * 0.34, -h * 1.75], [w * 0.34, -h * 1.75], [w * 0.52, -h * 0.97]], {fill: c, grad: [shadeHex(c, 0.28), c, shadeHex(c, -0.25)], stroke: shadeHex(c, -0.5), w: 1}),
        ...[0.25, 0.5, 0.75].map((k) => line(-w * (0.34 + 0.18 * k), -h * (1.75 - 0.78 * k), w * (0.34 + 0.18 * k), -h * (1.75 - 0.78 * k), shadeHex(c, -0.35), 0.9, 0.7)),
        ...Array.from({length: 9}, (_, i) => line(w * (-0.3 + i * 0.075), -h * 1.75, w * (-0.45 + i * 0.1125), -h * 0.97, shadeHex(c, -0.3), 0.7, 0.45)),
        {t: 'rect', x: -w * 0.44, y: -h * 0.97, w: w * 0.88, h: h * 0.06, fill: '#1D1B16', o: 0.18},
        ...win(-w * 0.27), ...win(w * 0.27),
        {t: 'rect', x: -w * 0.08, y: -h * 0.74, w: w * 0.16, h: h * 0.74, rx: 1.5, fill: '#7A4E2C', grad: ['#A06E43', '#5F3A1E'], gdir: 'h', stroke: '#45290F', sw: 0.9},
        disc(w * 0.05, -h * 0.35, Math.max(1, w * 0.012), BRASS),
      ];
    },
  },
  factory: {
    note: 'nhà máy hai ống khói nhả khói theo thời gian; smoke 0–1 = lượng khói; gốc giữa đáy',
    args: {w: [140, 40, 400], smoke: [0.6, 0, 1], time: [0, 0, 1e6]},
    color: '#9A6A54',
    draw: ({w, smoke, time: t}, c) => {
      const h = w * 0.3;
      const stack = (x: number, H: number): Shape[] => [
        ...drum(x, -H, w * 0.075, H - h * 0.2, '#B9B2A6', w * 0.012),
        ...[0.08, 0.2].map((k): Shape => ({t: 'rect', x: x - w * 0.0375, y: -H + H * k, w: w * 0.075, h: H * 0.06, fill: '#C2432E', grad: ['#7E2A1C', '#E4705A', '#8E3121'], gdir: 'h'})),
        ...(smoke > 0 ? Array.from({length: 7}, (_, i): Shape => {
          const u = (i / 7 + t * 0.14) % 1;
          return disc(x + w * 0.22 * u * u + Math.sin(u * 9 + i) * w * 0.02, -H - w * 0.42 * u, w * (0.03 + 0.09 * u), shadeHex('#8A8680', u * 0.45), smoke * 0.65 * (1 - u));
        }) : []),
      ];
      return [
        ...groundShadow(0, 1, w * 0.52, w * 0.03),
        ...stack(w * 0.24, h * 2.5), ...stack(w * 0.38, h * 2.1),
        ...[0, 1, 2].map((i) => poly([[-w * 0.48 + i * w * 0.2, -h], [-w * 0.48 + i * w * 0.2, -h * 1.42], [-w * 0.28 + i * w * 0.2, -h]], {fill: '#8E99A8', grad: ['#C9D2DC', '#7B8694'], stroke: '#525C69', w: 0.8})),
        {t: 'rect', x: -w * 0.48, y: -h, w: w * 0.96, h, fill: c, grad: [shadeHex(c, 0.3), c, shadeHex(c, -0.3)], stroke: shadeHex(c, -0.5), sw: 0.9},
        ...[0.3, 0.5, 0.7].map((k) => line(-w * 0.48, -h * k, w * 0.48, -h * k, shadeHex(c, -0.35), 0.7, 0.5)),
        ...[-0.38, -0.22, -0.06, 0.1].map((u): Shape => ({t: 'rect', x: w * u, y: -h * 0.76, w: w * 0.1, h: h * 0.32, fill: '#F6D98A', grad: ['#FFF1BF', '#E3B24C'], stroke: '#5A3E30', sw: 1})),
        {t: 'rect', x: w * 0.27, y: -h * 0.6, w: w * 0.13, h: h * 0.6, fill: '#5B6675', grad: ['#7C8898', '#454F5C'], stroke: '#2F3742', sw: 0.9},
      ];
    },
  },
  windmill: {
    note: 'tua-bin gió ba cánh; angle (độ) = góc quay cánh, cho tăng theo thời gian; gốc giữa đáy cột',
    args: {h: [170, 50, 340], angle: [0, -1e7, 1e7]},
    draw: ({h, angle}) => {
      const L = h * 0.42;
      return [
        ...groundShadow(0, 1, h * 0.09, h * 0.016),
        poly([[-h * 0.028, 0], [-h * 0.013, -h], [h * 0.013, -h], [h * 0.028, 0]], {fill: '#E3E8EE', grad: ['#A9B3BF', '#FFFFFF', '#D3DAE2', '#98A3B0'], gdir: 'h', stroke: '#7D8895', w: 0.8}),
        {t: 'rect', x: -h * 0.03, y: -h * 1.022, w: h * 0.075, h: h * 0.04, rx: 3, fill: '#DCE2E9', grad: ['#FFFFFF', '#AEB8C4'], stroke: '#7D8895', sw: 0.8},
        ...[0, 120, 240].map((k) => {
          const a = (angle + k) * RAD;
          const P = (u: number, v: number): Pt => [Math.cos(a) * u * L - Math.sin(a) * v * L, -h + Math.sin(a) * u * L + Math.cos(a) * v * L];
          return poly([P(0.02, -0.02), P(0.16, -0.055), P(0.34, -0.045), P(0.7, -0.018), P(1, 0), P(0.6, 0.02), P(0.16, 0.022), P(0.02, 0.02)], {fill: '#F2F5F8', grad: ['#FFFFFF', '#C4CDD7'], stroke: '#7D8895', w: 0.8});
        }),
        {t: 'circle', cx: 0, cy: -h, r: h * 0.025, fill: '#C9D1DA', grad: ['#FFFFFF', '#8C97A4'], gdir: 'r', stroke: '#5F6A77', w: 0.8},
      ];
    },
  },
  boat: {
    note: 'thuyền buồm; gốc ở mép nước giữa thân',
    args: {w: [100, 24, 320]},
    color: '#A8562E',
    draw: ({w}, c) => [
      line(0, -w * 0.08, 0, -w * 0.86, '#6B4A2A', Math.max(2, w * 0.024)),
      path(`M${n1(w * 0.03)} ${n1(-w * 0.84)} Q${n1(w * 0.42)} ${n1(-w * 0.44)} ${n1(w * 0.4)} ${n1(-w * 0.16)} L${n1(w * 0.03)} ${n1(-w * 0.16)} Z`, {fill: '#FBF7EC', grad: ['#FFFFFF', '#E4DBC6'], gdir: 'h', stroke: '#B5A888', w: 0.9}),
      path(`M${n1(-w * 0.03)} ${n1(-w * 0.76)} Q${n1(-w * 0.3)} ${n1(-w * 0.4)} ${n1(-w * 0.34)} ${n1(-w * 0.16)} L${n1(-w * 0.03)} ${n1(-w * 0.16)} Z`, {fill: '#F1E8D3', grad: ['#D8CCB0', '#FFFFFF'], gdir: 'h', stroke: '#B5A888', w: 0.9}),
      path(`M${n1(-w * 0.5)} ${n1(-w * 0.11)} Q0 ${n1(-w * 0.05)} ${n1(w * 0.5)} ${n1(-w * 0.13)} Q${n1(w * 0.42)} ${n1(w * 0.1)} ${n1(w * 0.28)} ${n1(w * 0.1)} H${n1(-w * 0.3)} Q${n1(-w * 0.42)} ${n1(w * 0.08)} ${n1(-w * 0.5)} ${n1(-w * 0.11)} Z`, {fill: c, grad: [shadeHex(c, 0.4), c, shadeHex(c, -0.4)], stroke: shadeHex(c, -0.55), w: 1}),
      path(`M${n1(-w * 0.46)} ${n1(-w * 0.055)} Q0 ${n1(w * 0.005)} ${n1(w * 0.46)} ${n1(-w * 0.07)}`, {stroke: '#FBF3E0', w: Math.max(1.2, w * 0.016), o: 0.85}),
    ],
  },
  // ================================================================ chi tiết cơ khí
  base: {
    note: 'đế gỗ viền đen có chân cao su, ốc, mặt trên nhìn hơi chếch; gốc giữa mặt đặt dụng cụ',
    args: {w: [440, 60, 640], h: [16, 8, 40]},
    color: '#A8683A',
    draw: ({w, h}, c) => {
      const W = w / 2;
      return [
        ...groundShadow(0, h + 10, W * 0.98, 6),
        ...[-0.88, 0.88].map((k): Shape => ({t: 'rect', x: k * W - 13, y: h + 4, w: 26, h: 7, rx: 2, fill: '#2B2A2C', grad: ['#55535A', '#17161A']})),
        poly([[-W + 14, -9], [W - 14, -9], [W, 5], [-W, 5]], {fill: c, grad: [shadeHex(c, 0.12), shadeHex(c, 0.34)], stroke: shadeHex(c, -0.5), w: 0.8}),
        ...[-5.4, -1.6, 2].map((y, i) => line(-W + 24 + i * 9, y, W - 30 - i * 14, y, shadeHex(c, -0.28), 0.7, 0.45)),
        {t: 'rect', x: -W, y: 5, w, h, rx: 2, fill: c, grad: [shadeHex(c, 0.16), c, shadeHex(c, -0.34)], stroke: '#1F1B18', sw: 1.4},
        ...Array.from({length: 5}, (_, i) => path(`M${n1(-W + 14 + (i * w) / 5.4)} ${n1(8 + (i % 3) * h * 0.22)} q${n1(w * 0.05)} ${i % 2 ? 2 : -2} ${n1(w * 0.12)} 0`, {stroke: shadeHex(c, -0.45), w: 0.8, o: 0.55})),
        ...[-0.94, 0.94].flatMap((k) => [disc(k * W, 5 + h / 2, 3.4, '#C9CED6', 1, {stroke: '#4A4F58', w: 0.8}), line(k * W - 2, 5 + h / 2 - 1.2, k * W + 2, 5 + h / 2 + 1.2, '#4A4F58', 1.1)]),
      ];
    },
  },
  cylinder: {
    note: 'ống trụ thủy tinh đứng có đai kim loại, vạch chia, chất lỏng tới level 0–1; color = màu chất lỏng; gốc giữa đáy; lòng ống từ y = -6 tới y = -h+6',
    args: {w: [90, 14, 320], h: [150, 30, 340], level: [0.6, 0, 1], ticks: [8, 0, 20]},
    color: '#3E95DE',
    draw: ({w, h, level, ticks}, c) => {
      const W = w / 2;
      const ry = discRy(w);
      const y = -6 - (h - 12) * level;
      const tube = (top: number) => `M${n1(-W)} ${n1(top)} V-6 A${n1(W)} ${n1(ry)} 0 0 0 ${n1(W)} -6 V${n1(top)}`;
      return [
        path(`${tube(-h + 6)} Z`, {fill: '#E3EFF9', grad: ['#C3D9EC', '#F6FBFF', '#E6F1FA', '#B9D1E6'], gdir: 'h', o: 0.6}),
        ...(level > 0 ? [
          path(`${tube(y)} Z`, {fill: c, grad: [shadeHex(c, -0.22), shadeHex(c, 0.32), c, shadeHex(c, -0.32)], gdir: 'h', o: 0.86}),
          path(ell(0, y, W, ry), {fill: shadeHex(c, 0.5), grad: [shadeHex(c, 0.7), shadeHex(c, 0.28)], stroke: shadeHex(c, -0.12), w: 0.9, o: 0.95}),
        ] : []),
        path(tube(-h + 6), {stroke: '#6E8FB0', w: 1.7}),
        ...Array.from({length: Math.round(ticks)}, (_, i) => {
          const q = -6 - ((h - 12) * (i + 1)) / (Math.round(ticks) + 1);
          return line(W * (i % 2 ? 0.62 : 0.42), q, W * 0.9, q, '#33506C', i % 2 ? 0.8 : 1.3, 0.85);
        }),
        line(-W * 0.74, -h + 16, -W * 0.74, -14, '#FFFFFF', Math.max(2, w * 0.05), 0.7),
        line(-W * 0.56, -h + 22, -W * 0.56, -26, '#FFFFFF', Math.max(0.8, w * 0.016), 0.55),
        ...drum(0, -6, w + 12, 7, BRASS, ry), ...drum(0, -h, w + 8, 6, BRASS, ry),
        path(ell(0, -h, W - 1, ry * 0.8), {fill: '#5F6B78', o: 0.45}),
      ];
    },
  },
  piston: {
    note: 'pít-tông kim loại có gioăng, cần đẩy dài rod hướng lên, núm ở đầu cần; w nhỏ hơn lòng ống trụ khoảng 4; gốc giữa mặt dưới pít-tông',
    args: {w: [84, 10, 320], rod: [90, 0, 320]},
    color: '#A7B0BB',
    draw: ({w, rod}, c) => {
      const r = Math.min(9, Math.max(5, w * 0.13));
      return [
        ...(rod > 0 ? [
          {t: 'rect', x: -r / 2, y: -14 - rod, w: r, h: rod + 2, fill: c, grad: cylH(c), gdir: 'h', stroke: shadeHex(c, -0.5), sw: 0.7} as Shape,
          ...drum(0, -20 - rod, Math.max(20, r * 3), 8, '#C2432E', 3),
        ] : []),
        ...drum(0, -14, w, 14, c, discRy(w)),
        path(`M${n1(-w / 2)} -9 V-5 A${n1(w / 2)} ${n1(discRy(w))} 0 0 0 ${n1(w / 2)} -5 V-9 A${n1(w / 2)} ${n1(discRy(w))} 0 0 1 ${n1(-w / 2)} -9 Z`, {fill: '#2C2B2F', grad: ['#17161A', '#5B5962', '#232227'], gdir: 'h'}),
        ...(rod > 0 ? [path(ell(0, -14, r * 0.95, Math.max(1.6, r * 0.3)), {fill: BRASS, stroke: shadeHex(BRASS, -0.5), w: 0.7})] : []),
      ];
    },
  },
  rod: {
    note: 'thanh kim loại tròn từ gốc tới (dx, dy), hai đầu có chốt; dx, dy đổi theo biểu thức thì thanh quay',
    args: {dx: [120, -640, 640], dy: [0, -640, 640], w: [8, 2, 30], pins: [1, 0, 1]},
    color: STEEL,
    draw: ({dx, dy, w, pins}, c) => [...bar(0, 0, dx, dy, w, c), ...(pins > 0.5 ? [[0, 0], [dx, dy]].flatMap(([x, y]) => [disc(x, y, w * 0.85, BRASS, 1, {stroke: shadeHex(BRASS, -0.5), w: 0.9}), disc(x - w * 0.18, y - w * 0.2, w * 0.3, '#FFF3C4', 0.85)]) : [])],
  },
  handle: {
    note: 'tay gạt từ gốc (chốt quay) tới (dx, dy), đầu ngoài bọc nhựa màu để cầm',
    args: {dx: [120, -640, 640], dy: [-20, -640, 640], w: [8, 3, 24]},
    color: '#C8452C',
    draw: ({dx, dy, w}, c) => [
      ...bar(0, 0, dx, dy, w, STEEL), ...bar(dx * 0.7, dy * 0.7, dx, dy, w * 1.75, c),
      disc(dx, dy, w * 0.88, shadeHex(c, -0.1), 1), disc(0, 0, w * 1.05, BRASS, 1, {stroke: shadeHex(BRASS, -0.5), w: 1}), disc(-w * 0.2, -w * 0.25, w * 0.35, '#FFF3C4', 0.85),
    ],
  },
  pipe: {
    note: 'ống kim loại từ gốc tới (dx, dy); bend 1 = đi ngang trước rồi đi đứng, 2 = đi đứng trước rồi đi ngang; flow 1 = thấy dòng nước chạy theo thời gian (âm = chảy ngược)',
    args: {dx: [120, -640, 640], dy: [0, -640, 640], w: [14, 5, 50], bend: [0, 0, 2], flow: [0, -1, 1], time: [0, 0, 1e6]},
    color: '#B08D3C',
    draw: ({dx, dy, w, bend, flow, time: t}, c) => {
      const via: Pt[] = bend >= 1.5 ? [[0, dy]] : bend >= 0.5 ? [[dx, 0]] : [];
      const pts: Pt[] = [[0, 0], ...via, [dx, dy]];
      const d = `M${pts.map((q) => q.map(n1).join(' ')).join(' L')}`;
      const legs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
      const total = legs.reduce((a, b) => a + b, 0) || 1;
      const at = (s: number): Pt => {
        let k = 0;
        while (k < legs.length - 1 && s > legs[k]) s -= legs[k++];
        const u = legs[k] ? s / legs[k] : 0;
        return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u];
      };
      const wet = Math.abs(flow) > 0.02;
      const n = Math.max(2, Math.round(total / 22));
      return [
        path(d, {stroke: shadeHex(c, -0.5), w}), path(d, {stroke: c, w: w * 0.8}), path(d, {stroke: shadeHex(c, 0.45), w: w * 0.36, o: 0.8}),
        ...(wet ? [path(d, {stroke: '#8FCBF2', w: w * 0.46}), ...Array.from({length: n}, (_, i) => {
          const u = (((i / n + (t * flow * 34) / total) % 1) + 1) % 1;
          const [x, y] = at(u * total);
          return disc(x, y, w * 0.15, '#FFFFFF', 0.95);
        })] : []),
        ...[pts[0], pts[pts.length - 1]].map(([x, y]) => disc(x, y, w * 0.62, shadeHex(c, 0.1), 1, {stroke: shadeHex(c, -0.55), w: 1})),
        ...(wet ? [pts[0], pts[pts.length - 1]].map(([x, y]) => disc(x, y, w * 0.3, '#8FCBF2')) : []),
      ];
    },
  },
  flap: {
    note: 'van một chiều dạng lá bản lề; angle (độ) 0 = đóng nằm ngang, dương = bật lên; gốc ở bản lề bên trái',
    args: {w: [28, 8, 120], angle: [0, -90, 90]},
    color: '#C8452C',
    draw: ({w, angle}, c) => {
      const [x, y] = [w * Math.cos(angle * RAD), -w * Math.sin(angle * RAD)];
      return [...bar(0, 0, x, y, Math.max(4, w * 0.16), c), disc(0, 0, Math.max(3, w * 0.12), BRASS, 1, {stroke: shadeHex(BRASS, -0.5), w: 0.8})];
    },
  },
  valve: {
    note: 'khóa nước bằng đồng có tay vặn đỏ, nằm giữa một ống ngang; gốc ở tâm thân van',
    args: {w: [46, 16, 140]},
    draw: ({w}) => [
      ...bar(0, -w * 0.18, 0, -w * 0.62, w * 0.14, STEEL),
      poly([[-w * 0.5, -w * 0.2], [-w * 0.3, -w * 0.2], [-w * 0.2, -w * 0.28], [w * 0.2, -w * 0.28], [w * 0.3, -w * 0.2], [w * 0.5, -w * 0.2], [w * 0.5, w * 0.2], [w * 0.3, w * 0.2], [w * 0.2, w * 0.26], [-w * 0.2, w * 0.26], [-w * 0.3, w * 0.2], [-w * 0.5, w * 0.2]], {fill: BRASS, grad: [shadeHex(BRASS, 0.5), BRASS, shadeHex(BRASS, -0.4)], stroke: shadeHex(BRASS, -0.55), w: 1}),
      ...[-0.4, 0.4].map((k) => line(w * k, -w * 0.18, w * k, w * 0.18, shadeHex(BRASS, -0.4), 1)),
      path(ell(0, -w * 0.64, w * 0.36, w * 0.09), {fill: '#C2432E', grad: ['#EC8571', '#C2432E', '#84291A'], stroke: '#6A1F13', w: 1}),
      disc(0, -w * 0.65, w * 0.055, '#F2E3B3'),
    ],
  },
  gauge: {
    note: 'đồng hồ đo kim; value 0–1 quay kim từ trái sang phải; label = đơn vị ghi trên mặt; gốc ở tâm mặt đồng hồ',
    args: {r: [30, 12, 90], value: [0.3, 0, 1]},
    draw: ({r, value}, _c, label) => {
      const at = (u: number, k: number): Pt => [Math.sin((-135 + 270 * u) * RAD) * r * k, -Math.cos((-135 + 270 * u) * RAD) * r * k];
      const [nx, ny] = at(value, 0.7);
      const [bx, by] = at(value, -0.2);
      return [
        ...drum(0, r * 0.95, r * 0.34, r * 0.42, BRASS, 2),
        {t: 'circle', cx: 0, cy: 0, r: r * 1.12, fill: BRASS, grad: ['#E8CF7A', '#C9A227', '#7E6214'], stroke: '#5E4A10', w: 1},
        {t: 'circle', cx: 0, cy: 0, r: r * 0.97, fill: '#FBF7EA', grad: ['#FFFFFF', '#F1EAD3'], gdir: 'r', stroke: '#8A7328', w: 0.8},
        ...Array.from({length: 21}, (_, i) => line(...at(i / 20, 0.86), ...at(i / 20, i % 5 ? 0.77 : 0.68), i > 15 ? '#C2432E' : '#2B2823', i % 5 ? 0.8 : 1.5)),
        ...(label ? [{t: 'text', x: 0, y: r * 0.52, s: label, size: Math.max(11, r * 0.28), fill: '#4A443A', halo: false} as Shape] : []),
        line(bx, by, nx, ny, '#B3301C', Math.max(1.6, r * 0.065)), disc(0, 0, r * 0.11, '#3D3A36'), disc(-r * 0.03, -r * 0.03, r * 0.04, '#B9B4AA'),
        path(`M${n1(-r * 0.72)} ${n1(-r * 0.4)} A${n1(r * 0.82)} ${n1(r * 0.82)} 0 0 1 ${n1(-r * 0.1)} ${n1(-r * 0.81)}`, {stroke: '#FFFFFF', w: r * 0.07, o: 0.8}),
      ];
    },
  },
  gear: {
    note: 'bánh răng; angle (độ) = góc quay; gốc ở tâm',
    args: {r: [36, 10, 140], teeth: [14, 6, 40], angle: [0, -1e7, 1e7]},
    color: '#8E99A8',
    draw: ({r, teeth, angle}, c) => {
      const n = Math.round(teeth);
      const pts = Array.from({length: n}, (_, i) => [[-0.3, 0.88], [-0.17, 1.06], [0.17, 1.06], [0.3, 0.88]].map(([u, k]): Pt => {
        const a = angle * RAD + ((i + u) * 2 * Math.PI) / n;
        return [Math.cos(a) * r * k, Math.sin(a) * r * k];
      })).flat();
      return [
        poly(pts.map(([x, y]): Pt => [x + 1.5, y + 3]), {fill: '#1D1B16', o: 0.14}),
        poly(pts, {fill: c, grad: [shadeHex(c, 0.5), c, shadeHex(c, -0.35)], stroke: shadeHex(c, -0.55), w: 1}),
        disc(0, 0, r * 0.72, shadeHex(c, 0.22), 1, {stroke: shadeHex(c, -0.3), w: 1}),
        ...Array.from({length: 5}, (_, i) => {
          const a = angle * RAD + (i * 2 * Math.PI) / 5;
          return disc(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46, r * 0.14, '#F4F1EA', 1, {stroke: shadeHex(c, -0.4), w: 0.9});
        }),
        {t: 'circle', cx: 0, cy: 0, r: r * 0.2, fill: BRASS, grad: ['#F4E3A4', BRASS, '#7E6214'], gdir: 'r', stroke: '#5E4A10', w: 0.9}, disc(0, 0, r * 0.08, '#33302B'),
      ];
    },
  },
  stand: {
    note: 'giá thí nghiệm: đế nặng, cột thép, tay ngang dài arm ở đỉnh để treo vật; gốc giữa chân cột; đầu tay ngang ở (arm, -h+14)',
    args: {h: [220, 60, 340], arm: [90, -300, 300]},
    draw: ({h, arm}) => {
      const s = arm < 0 ? -1 : 1;
      return [
        ...groundShadow(s * 22, 6, 62, 6),
        path(`M${s * -34} 6 V-3 Q${s * -34} -9 ${s * -26} -9 H${s * 66} Q${s * 76} -9 ${s * 78} -1 V6 Z`, {fill: '#3E434C', grad: ['#7A828E', '#454B55', '#24282E'], stroke: '#191C21', w: 1}),
        {t: 'rect', x: -4, y: -h, w: 8, h: h - 8, rx: 2, fill: STEEL, grad: cylH(STEEL), gdir: 'h', stroke: '#565E69', sw: 0.7},
        ...bar(-s * 10, -h + 14, arm, -h + 14, 7, STEEL),
        {t: 'rect', x: -9, y: -h + 5, w: 18, h: 18, rx: 3, fill: '#3E434C', grad: ['#7A828E', '#2B2F36'], stroke: '#191C21', sw: 0.9},
        disc(-s * 13, -h + 14, 4.4, BRASS, 1, {stroke: '#5E4A10', w: 0.8}),
      ];
    },
  },
  motor: {
    note: 'động cơ hoặc máy phát điện nằm ngang có gân tản nhiệt, trục ra bên phải; angle (độ) quay puli; gốc giữa đáy',
    args: {w: [90, 30, 260], angle: [0, -1e7, 1e7]},
    color: '#3E7CA8',
    draw: ({w, angle}, c) => {
      const h = w * 0.52;
      return [
        ...groundShadow(0, 2, w * 0.55, w * 0.04),
        {t: 'rect', x: -w * 0.4, y: -h * 0.12, w: w * 0.7, h: h * 0.12, fill: '#3E434C', grad: ['#7A828E', '#24282E']},
        ...bar(w * 0.36, -h * 0.55, w * 0.6, -h * 0.55, w * 0.07, STEEL),
        {t: 'rect', x: -w * 0.44, y: -h, w: w * 0.82, h: h * 0.9, rx: w * 0.05, fill: c, grad: [shadeHex(c, -0.2), shadeHex(c, 0.5), c, shadeHex(c, -0.45)], stroke: shadeHex(c, -0.6), sw: 1},
        ...Array.from({length: 7}, (_, i) => line(-w * 0.3 + i * w * 0.08, -h * 0.97, -w * 0.3 + i * w * 0.08, -h * 0.14, shadeHex(c, -0.42), 1.4, 0.6)),
        {t: 'rect', x: -w * 0.18, y: -h * 1.16, w: w * 0.26, h: h * 0.2, rx: 2, fill: '#4B5563', grad: ['#8892A0', '#3A424E'], stroke: '#22272F', sw: 0.8},
        ...wheel(w * 0.62, -h * 0.55, w * 0.15, angle * RAD),
      ];
    },
  },
  magnet: {
    note: 'nam châm thẳng nửa đỏ chữ N, nửa xanh chữ S; flip 1 = đổi hai cực; gốc ở tâm',
    args: {w: [100, 24, 300], h: [28, 10, 80], flip: [0, 0, 1]},
    draw: ({w, h, flip}) => {
      const cols = flip > 0.5 ? (['#3767B8', '#CC3B2F'] as const) : (['#CC3B2F', '#3767B8'] as const);
      return cols.flatMap((c, i) => [...block(i ? 0 : -w / 2, -h / 2, w / 2, h, c, undefined, i ? 7 : 7), {t: 'text', x: (i ? 1 : -1) * w * 0.25, y: h * 0.17, s: (i === 0) === flip < 0.5 ? 'N' : 'S', size: Math.max(11, h * 0.55), bold: true, fill: '#FFFFFF', halo: false} as Shape]);
    },
  },
  bulb: {
    note: 'bóng đèn sợi đốt; glow 0–1 = độ sáng; gốc ở tâm bầu thủy tinh, đui đèn phía dưới',
    args: {r: [16, 7, 60], glow: [0.6, 0, 1]},
    draw: ({r, glow}) => [
      ...(glow > 0.02 ? [disc(0, 0, r * 3, '#FFE48A', 0.14 * glow), disc(0, 0, r * 2.1, '#FFE07A', 0.22 * glow), disc(0, 0, r * 1.45, '#FFD95E', 0.34 * glow)] : []),
      path(`M${n1(-r * 0.42)} ${n1(r * 1.25)} Q${n1(-r * 0.45)} ${n1(r * 0.95)} ${n1(-r * 0.75)} ${n1(r * 0.66)} A${n1(r)} ${n1(r)} 0 1 1 ${n1(r * 0.75)} ${n1(r * 0.66)} Q${n1(r * 0.45)} ${n1(r * 0.95)} ${n1(r * 0.42)} ${n1(r * 1.25)} Z`, {fill: '#F4F8FB', grad: glow > 0.02 ? ['#FFFDF0', shadeHex('#FFD23E', 0.75 - 0.75 * glow)] : ['#FFFFFF', '#DCE6EE'], gdir: 'r', stroke: '#8797A6', w: 1.2, o: 0.94}),
      path(`M${n1(-r * 0.2)} ${n1(r * 1.2)} L${n1(-r * 0.34)} ${n1(r * 0.05)} L${n1(-r * 0.17)} ${n1(-r * 0.14)} L0 ${n1(r * 0.05)} L${n1(r * 0.17)} ${n1(-r * 0.14)} L${n1(r * 0.34)} ${n1(r * 0.05)} L${n1(r * 0.2)} ${n1(r * 1.2)}`, {stroke: glow > 0.05 ? '#E8871E' : '#6B7280', w: Math.max(1, r * 0.08)}),
      ...drum(0, r * 1.25, r * 0.86, r * 0.62, '#B4BBC4', r * 0.1),
      ...[0.2, 0.38, 0.55].map((k) => path(`M${n1(-r * 0.43)} ${n1(r * (1.25 + k))} Q0 ${n1(r * (1.36 + k))} ${n1(r * 0.43)} ${n1(r * (1.25 + k))}`, {stroke: '#5F6976', w: 0.9})),
      path(ell(0, r * 1.98, r * 0.2, r * 0.09), {fill: '#2B2A2C'}),
      path(`M${n1(-r * 0.62)} ${n1(-r * 0.3)} A${n1(r * 0.7)} ${n1(r * 0.7)} 0 0 1 ${n1(-r * 0.1)} ${n1(-r * 0.7)}`, {stroke: '#FFFFFF', w: r * 0.12, o: 0.9}),
    ],
  },
  battery: {
    note: 'pin khô nằm ngang, cực dương bên phải; gốc ở tâm',
    args: {w: [70, 24, 220]},
    color: '#C9862B',
    draw: ({w}, c) => {
      const h = w * 0.36;
      return [
        {t: 'rect', x: w * 0.48, y: -h * 0.17, w: w * 0.06, h: h * 0.34, rx: 1.5, fill: '#C9CED6', grad: ['#FFFFFF', '#7B8491'], stroke: '#565E69', sw: 0.8},
        {t: 'rect', x: -w * 0.5, y: -h / 2, w: w * 0.66, h, rx: 3, fill: '#33363C', grad: ['#6B707A', '#3A3E45', '#16181B'], stroke: '#111214', sw: 0.9},
        {t: 'rect', x: w * 0.14, y: -h / 2, w: w * 0.35, h, rx: 3, fill: c, grad: [shadeHex(c, 0.5), c, shadeHex(c, -0.42)], stroke: shadeHex(c, -0.55), sw: 0.9},
        {t: 'rect', x: -w * 0.48, y: -h * 0.36, w: w * 0.95, h: h * 0.12, fill: '#FFFFFF', o: 0.3},
        {t: 'text', x: w * 0.32, y: h * 0.17, s: '+', size: Math.max(11, h * 0.6), bold: true, fill: '#FFFFFF', halo: false}, {t: 'text', x: -w * 0.36, y: h * 0.17, s: '–', size: Math.max(11, h * 0.6), bold: true, fill: '#FFFFFF', halo: false},
      ];
    },
  },
  thermometer: {
    note: 'nhiệt kế đứng; value 0–1 = mức cột chất lỏng; gốc ở tâm bầu dưới',
    args: {h: [130, 40, 320], value: [0.4, 0, 1]},
    color: '#CC3B2F',
    draw: ({h, value}, c) => {
      const r = Math.max(6, h * 0.055);
      const y = -r - (h - r * 3) * value;
      return [
        path(`M${n1(-r * 0.62)} ${n1(-r * 0.7)} V${n1(-h + r)} A${n1(r * 0.62)} ${n1(r * 0.62)} 0 0 1 ${n1(r * 0.62)} ${n1(-h + r)} V${n1(-r * 0.7)}`, {fill: '#F3F8FC', grad: ['#CFDEEA', '#FFFFFF', '#C6D7E5'], gdir: 'h', stroke: '#7C93A8', w: 1.1}),
        {t: 'circle', cx: 0, cy: 0, r, fill: c, grad: [shadeHex(c, 0.55), c, shadeHex(c, -0.35)], gdir: 'r', stroke: '#7C93A8', w: 1.1},
        line(0, 0, 0, y, c, r * 0.46),
        ...Array.from({length: 11}, (_, i) => line(r * 0.72, -r - ((h - r * 3) * i) / 10, r * (i % 5 ? 1.1 : 1.5), -r - ((h - r * 3) * i) / 10, '#4A5563', i % 5 ? 0.8 : 1.3)),
        line(-r * 0.32, -r * 1.4, -r * 0.32, -h + r * 1.3, '#FFFFFF', 1.2, 0.8), disc(-r * 0.32, -r * 0.32, r * 0.26, '#FFFFFF', 0.75),
      ];
    },
  },
  mirror: {
    note: 'gương phẳng dài len, mặt sáng hướng theo angle (độ, 0 = hướng sang phải, 90 = hướng lên); gốc ở giữa mặt gương',
    args: {len: [90, 16, 340], angle: [0, -360, 360]},
    draw: ({len, angle}) => {
      const [ux, uy] = [Math.cos(angle * RAD), -Math.sin(angle * RAD)];
      const P = (s: number, q: number): Pt => [-uy * s * len - ux * q, ux * s * len - uy * q];
      return [
        poly([P(-0.5, 0), P(0.5, 0), P(0.5, 9), P(-0.5, 9)], {fill: '#5F6B78', grad: ['#A9B4C0', '#4B5563'], stroke: '#2F3742', w: 0.9}),
        poly([P(-0.5, 0), P(0.5, 0), P(0.5, 3.4), P(-0.5, 3.4)], {fill: '#CFE8F7', grad: ['#FFFFFF', '#9CCBE6']}),
        line(...P(-0.5, 0), ...P(0.5, 0), '#3E95C8', 1.6),
        ...Array.from({length: Math.round(len / 9)}, (_, i) => line(...P(-0.47 + (i * 9) / len, 9), ...P(-0.47 + (i * 9) / len - 5 / len, 14), '#8B95A1', 0.9)),
      ];
    },
  },
  lens: {
    note: 'thấu kính thủy tinh đứng; bulge > 0 hội tụ, < 0 phân kì (0,1 mỏng – 1 dày); gốc ở quang tâm',
    args: {h: [130, 24, 340], bulge: [0.4, -1, 1]},
    draw: ({h, bulge}) => {
      const b = h * 0.16 * bulge;
      const e = bulge < 0 ? h * 0.09 : 2;
      return [
        path(`M${n1(-e)} ${n1(-h / 2)} H${n1(e)} Q${n1(e + 2 * b)} 0 ${n1(e)} ${n1(h / 2)} H${n1(-e)} Q${n1(-e - 2 * b)} 0 ${n1(-e)} ${n1(-h / 2)} Z`, {fill: '#CFE6F7', grad: ['#9CC6E4', '#F2FAFF', '#CFE6F7', '#86B4D6'], gdir: 'h', stroke: '#4F86AE', w: 1.4, o: 0.86}),
        path(`M${n1(-e * 0.4 - b * 0.55)} ${n1(-h * 0.33)} Q${n1(-e * 0.4 - b * 1.05)} ${n1(-h * 0.08)} ${n1(-e * 0.4 - b * 0.95)} ${n1(h * 0.1)}`, {stroke: '#FFFFFF', w: Math.max(1.6, h * 0.02), o: 0.95}),
      ];
    },
  },
  rope: {
    note: 'dây thừng từ gốc tới (dx, dy)',
    args: {dx: [0, -640, 640], dy: [100, -640, 640], w: [3.4, 1.5, 12]},
    color: '#B98A4E',
    draw: ({dx, dy, w}, c) => [line(0, 0, dx, dy, shadeHex(c, -0.45), w), {t: 'line', x1: 0, y1: 0, x2: dx, y2: dy, stroke: shadeHex(c, 0.35), w: w * 0.62, dash: `${n1(w * 1.1)} ${n1(w * 0.8)}`}],
  },
  // ================================================================ hình có sẵn của các mô hình làm tay
  tank: {note: 'bể kính chứa chất lỏng, mặt sóng theo thời gian; gốc giữa đáy', args: {w: [200, 40, 620], h: [100, 24, 320], level: [0.7, 0, 1], time: [0, 0, 1e6]}, color: '#4FA3DD', draw: ({w, h, level, time: t}, c) => { const q = tank(-w / 2, w / 2, -h, 0, -h * level, c, t); return [...q.back, ...q.front]; }},
  beaker: {note: 'cốc thủy tinh có mỏ, chất lỏng tới level; gốc giữa miệng cốc', args: {w: [80, 24, 260], h: [96, 24, 300], level: [0.6, 0, 1]}, color: '#6FB6E8', draw: ({w, h, level}, c) => beaker(0, 0, w, h, c, level)},
  testTube: {note: 'ống nghiệm, có bọt khí theo thời gian; gốc giữa miệng ống', args: {h: [110, 30, 260], level: [0.5, 0, 1], bubbles: [0, 0, 12], time: [0, 0, 1e6]}, color: '#6FB6E8', draw: ({h, level, bubbles, time: t}, c) => testTube(0, 0, h, c, level, {bubbles: Math.round(bubbles), t})},
  dropper: {note: 'ống nhỏ giọt bầu cao su; drop 0–1 = giọt đang rơi; gốc ở đầu ống', args: {drop: [0, 0, 1]}, color: '#BFE3FF', draw: ({drop}, c) => dropper(0, 0, c, drop)},
  burner: {note: 'đèn khí có lửa cháy theo thời gian; gốc giữa đáy đế', args: {flame: [90, 20, 160], time: [0, 0, 1e6]}, draw: ({flame, time: t}) => bunsen(0, 0, t, undefined, flame)},
  candle: {note: 'nến đang cháy; gốc giữa đáy', args: {h: [80, 20, 240], time: [0, 0, 1e6]}, draw: ({h, time: t}) => candle(0, 0, -h, 1, t)},
  spring: {note: 'lò xo thép cuộn từ gốc tới (dx, dy); đổi dx, dy thì lò xo dãn nén', args: {dx: [0, -600, 600], dy: [110, -340, 340], coils: [9, 3, 24], r: [11, 4, 40]}, color: STEEL, draw: ({dx, dy, coils, r}, c) => coil(0, 0, dx, dy, Math.round(coils), r, c)},
  pulley: {note: 'ròng rọc; angle (độ) quay; hang > 0 = giá treo dài hang phía trên; gốc ở tâm', args: {r: [26, 8, 90], angle: [0, -1e7, 1e7], hang: [0, 0, 300]}, draw: ({r, angle, hang}) => pulley(0, 0, r, hang > 0 ? -hang : undefined, angle * RAD)},
  wheel: {note: 'bánh xe có nan; angle (độ) quay; gốc ở tâm', args: {r: [22, 6, 120], angle: [0, -1e7, 1e7]}, draw: ({r, angle}) => wheel(0, 0, r, angle * RAD)},
  cart: {note: 'xe lăn thí nghiệm; roll = quãng đường đã lăn; gốc ở đáy bánh, giữa xe', args: {w: [80, 30, 260], h: [32, 14, 100], roll: [0, -1e6, 1e6]}, color: '#3E7CC4', draw: ({w, h, roll}, c, label) => cart(-w / 2, 0, w, h, c, roll, label || undefined)},
  car: {note: 'ô tô nhìn ngang, mũi sang phải; roll = quãng đường đã lăn; gốc ở đáy bánh, giữa xe', args: {roll: [0, -1e6, 1e6]}, color: '#C8452C', draw: ({roll}, c) => car(0, 0, 1, roll, c)},
  block: {note: 'khối hộp gỗ hoặc kim loại có mặt trên, mặt bên; gốc giữa đáy', args: {w: [60, 10, 400], h: [40, 8, 300]}, color: '#B98952', draw: ({w, h}, c, label) => block(-w / 2, -h, w, h, c, label || undefined)},
  mass: {note: 'quả nặng trụ có móc treo; gốc ở đỉnh móc, vật treo xuống dưới', args: {w: [36, 12, 140], h: [34, 10, 160]}, color: BRASS, draw: ({w, h}, c, label) => mass(0, 0, w, h, c, label || undefined)},
  ball: {note: 'viên bi, quả cầu; gốc ở tâm', args: {r: [14, 3, 120]}, color: '#C8452C', draw: ({r}, c, label) => ball(0, 0, r, c, label || undefined)},
  ground: {note: 'mặt bàn, mặt đường nằm ngang có gạch chéo; gốc ở giữa mép trên', args: {w: [400, 20, 1200]}, draw: ({w}) => ground(-w / 2, w / 2, 0, true)},
  ruler: {note: 'thước ngang n khoảng, vạch ghi số từ 0; gốc ở vạch 0', args: {w: [200, 40, 620], n: [10, 2, 50]}, draw: ({w, n}) => ruler(0, w, 0, Math.round(n), (i) => (i % 5 === 0 ? String(i) : null))},
  forceMeter: {note: 'lực kế lò xo treo đứng; value 0–1; gốc ở đỉnh, móc ở (0, h)', args: {h: [110, 60, 260], value: [0.4, 0, 1]}, draw: ({h, value}) => forceMeter(0, 0, h, value, 1)},
  resistor: {note: 'điện trở có vòng màu nằm ngang; gốc ở tâm', args: {w: [70, 30, 200]}, color: '#D8B98A', draw: ({w}, c, label) => resistor(0, 0, w, c, label || undefined)},
  arrow: {note: 'mũi tên cong thon đầu từ gốc tới (dx, dy); bend = độ cong', args: {dx: [80, -640, 640], dy: [0, -360, 360], bend: [0, -200, 200], w: [2.6, 1, 10]}, color: '#D9481C', draw: ({dx, dy, bend, w}, c) => flowArrow(0, 0, dx, dy, c, bend, w)},
  rabbit: {note: 'con thỏ nhỏ; gốc ở chân', args: {k: [2, 0.6, 8]}, color: '#B08A63', draw: ({k}, c) => rabbit(0, 0, 1, k, c)},
  cell: {note: 'tế bào cắt ngang có màng, nhân, bào quan; pinch 0–1 = thắt đôi; gốc ở tâm', args: {rx: [80, 16, 260], ry: [56, 14, 170], pinch: [0, 0, 1]}, color: '#FBF0C8', draw: ({rx, ry, pinch}, c) => cell({rx, ry, fill: c, pinch, organelles: true, nucleus: {rx: rx * 0.34, ry: ry * 0.38}})},
  bacterium: {note: 'vi khuẩn hình que có roi, vùng nhân, plasmid; gốc ở tâm', args: {w: [90, 24, 320], h: [38, 12, 130]}, color: '#E3EEDC', draw: ({w, h}, c) => bacterium(w, h, {fill: c, nucleoid: true, flagellum: true})},
  chromosome: {note: 'nhiễm sắc thể kép hình chữ X; gốc ở tâm động', args: {p: [22, 6, 90], q: [32, 8, 120], w: [11, 4, 36]}, color: '#7C5CC4', draw: ({p, q, w}, c) => chromosome({p, q, w, color: c, sister: true, spread: 8})},
  dna: {note: 'đoạn xoắn kép DNA nằm ngang; gốc ở đầu trái, giữa hai mạch', args: {w: [180, 40, 600], amp: [16, 6, 50], phase: [0, -1e6, 1e6]}, draw: ({w, amp, phase}) => helix(w, {amp, phase})},
  enzyme: {note: 'enzyme có trung tâm hoạt động khuyết; gốc ở tâm', args: {r: [26, 8, 110]}, color: '#5B9BD5', draw: ({r}, c) => enzyme(r, c)},
  neuron: {note: 'nơ-ron có sợi trục bao myelin dài w sang phải; gốc ở tâm thân', args: {w: [180, 60, 560]}, color: '#E0A75E', draw: ({w}, c) => neuron(w, c)},
  virus: {note: 'thực khuẩn thể; gốc ở đĩa gốc, đầu hướng lên', args: {k: [1, 0.4, 4]}, draw: ({k}) => phage({scale: k})},
};

/** co giãn quanh gốc rồi dời: đường SVG chỉ dùng M L H V Q C S A Z (hoa = tuyệt đối, thường = tương đối) */
function placePath(d: string, x: number, y: number, k: number): string {
  return d.replace(/([MLHVQCSAZmlhvqcsaz])([^MLHVQCSAZmlhvqcsaz]*)/g, (_all, cmd: string, rest: string) => {
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number);
    const up = cmd.toUpperCase();
    const [ox, oy] = cmd === up ? [x, y] : [0, 0];
    const out = v.map((q, i) =>
      up === 'H' ? q * k + ox
      : up === 'V' ? q * k + oy
      : up === 'A' ? (i % 7 < 2 ? q * k : i % 7 === 5 ? q * k + ox : i % 7 === 6 ? q * k + oy : q)
      : q * k + (i % 2 ? oy : ox));
    return `${cmd}${out.map((q) => Math.round(q * 100) / 100).join(' ')}`;
  });
}
export function place(s: Shape, x: number, y: number, k: number, fade: number): Shape {
  const o = fade < 1 && s.t !== 'text' ? {o: (s.o ?? 1) * fade} : {};
  switch (s.t) {
    case 'line': return {...s, ...o, x1: s.x1 * k + x, y1: s.y1 * k + y, x2: s.x2 * k + x, y2: s.y2 * k + y, w: (s.w ?? 1.7) * k};
    case 'circle': return {...s, ...o, cx: s.cx * k + x, cy: s.cy * k + y, r: s.r * k, w: (s.w ?? 1.5) * k};
    case 'rect': return {...s, ...o, x: s.x * k + x, y: s.y * k + y, w: s.w * k, h: s.h * k, rx: (s.rx ?? 0) * k, sw: (s.sw ?? 1.3) * k};
    case 'poly': return {...s, ...o, pts: s.pts.map(([a, b]) => [a * k + x, b * k + y] as Pt), w: (s.w ?? 1.5) * k};
    case 'path': return {...s, ...o, d: placePath(s.d, x, y, k), w: (s.w ?? 1.7) * k};
    case 'text': return {...s, x: s.x * k + x, y: s.y * k + y, size: (s.size ?? 12) * k};
  }
}

const COMMON = new Set(['t', 'art', 'x', 'y', 'scale', 'o', 'color', 'label']);
/** lỗi khai báo của một hình trong kho (tên lạ, tham số lạ); rỗng = dùng được */
export function artErrors(raw: Record<string, unknown>): string[] {
  const name = String(raw.art);
  const piece = Object.prototype.hasOwnProperty.call(ART, name) ? ART[name] : undefined;
  if (!piece) return [`không có hình "${name}" trong kho; có: ${Object.keys(ART).join(', ')}`];
  const odd = Object.keys(raw).filter((k) => !COMMON.has(k) && !(k in piece.args));
  const far = Object.entries(piece.args).filter(([k, [, lo, hi]]) => typeof raw[k] === 'number' && ((raw[k] as number) < lo || (raw[k] as number) > hi));
  return [
    ...(raw.color !== undefined && !/^#[0-9A-Fa-f]{6}$/.test(String(raw.color)) ? [`hình "${name}": color cần dạng #RRGGBB`] : []),
    ...far.map(([k, [, lo, hi]]) => `hình "${name}": ${k} = ${raw[k]} ngoài khoảng ${lo}…${hi} (cần lớn hơn thì dùng scale)`),
    ...(odd.length ? [`hình "${name}" không có tham số ${odd.join(', ')}; có: ${Object.keys(piece.args).join(', ') || 'không tham số riêng'}`] : []),
  ];
}
/** đổi một hình trong kho (số đã tính xong) thành các nét vẽ; tên lạ thì không vẽ gì */
export function drawArt(raw: Record<string, unknown>): Shape[] {
  const piece = Object.prototype.hasOwnProperty.call(ART, String(raw.art)) ? ART[String(raw.art)] : undefined;
  if (!piece) return [];
  const a = Object.fromEntries(Object.entries(piece.args).map(([k, [value, lo, hi]]) => [k, raw[k] === undefined ? value : Math.min(hi, Math.max(lo, Number(raw[k])))]));
  const color = /^#[0-9A-Fa-f]{6}$/.test(String(raw.color)) ? String(raw.color) : piece.color ?? '#9AA3AE';
  const [x, y, k, o] = [Number(raw.x ?? 0), Number(raw.y ?? 0), Number(raw.scale ?? 1), Number(raw.o ?? 1)];
  return o <= 0 ? [] : piece.draw(a, color, String(raw.label ?? '')).map((s) => place(s, x, y, k, o));
}
/** thay mọi hình của kho trong một danh sách bằng nét vẽ thật; `time` (giây) cho mưa rơi, sóng, khói… nếu hình không tự khai */
export const expandArt = (shapes: Record<string, unknown>[], time = 0): Shape[] => shapes.flatMap((s) => (s.t === 'art' ? drawArt({time, ...s}) : [s as unknown as Shape]));
/** có hình tự chuyển động (mưa, sóng, hơi nước, lửa…) */
export const artMoves = (shapes: Record<string, unknown>[]): boolean => shapes.some((s) => s.t === 'art' && s.time === undefined && !!ART[String(s.art)]?.args.time);

/** danh mục cho agent: mỗi dòng một hình */
export const artCatalogue = (): string => Object.entries(ART).map(([name, q]) =>
  `${name}: ${q.note}. ${Object.entries(q.args).filter(([k]) => k !== 'time').map(([k, [v, lo, hi]]) => `${k}=${v}${hi < 1e4 && lo > -1e4 ? ` (${lo}…${hi})` : ''}`).join(', ')}${q.color ? `, color=${q.color}` : ''}`).join('\n');
