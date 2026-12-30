/** Di truyền theo tế bào chất ở cây lá đốm: trứng to mang lục lạp, hạt phấn chỉ góp nhân, khay cây con mang lá theo lục lạp của cây mẹ. */
import {C, ln, seeded, shadeHex, txt} from './sceneKit';
import type {SceneData, Shape} from './types';

export type Leaf = 'green' | 'variegated' | 'white';
/** phần [xanh, đốm, trắng] của đời con; mẹ lá đốm không có tỉ lệ cố định, mô phỏng lấy ví dụ 1 : 2 : 1 */
export const cytoplasmicTheory = (mother: string): [number, number, number] => (mother === 'green' ? [1, 0, 0] : mother === 'white' ? [0, 0, 1] : [0.25, 0.5, 0.25]);
export const cytoplasmic = (mother: string, r: () => number): Leaf => {
  const [g, v] = cytoplasmicTheory(mother);
  const u = r();
  return u < g ? 'green' : u < g + v ? 'variegated' : 'white';
};

const [GREEN, PALE] = ['#4F9A3E', '#F4F0DC'];
const LEAVES: [Leaf, string][] = [['green', 'lá xanh'], ['variegated', 'lá đốm'], ['white', 'lá trắng']];
const nameOf = (k: string) => LEAVES.find(([q]) => q === k)?.[1] ?? 'lá đốm';
const ALL = 48;
const EVERY = 0.2;
const START = 2.4;

/** một chiếc lá từ cuống (x, y), dài r, nghiêng `turn` độ so với phương ngang */
function leaf(x: number, y: number, r: number, turn: number, kind: string): Shape[] {
  const a = (turn * Math.PI) / 180;
  const q = (u: number, v: number) => `${(x + r * (u * Math.cos(a) - v * Math.sin(a))).toFixed(1)} ${(y + r * (u * Math.sin(a) + v * Math.cos(a))).toFixed(1)}`;
  const base = kind === 'white' ? PALE : GREEN;
  const w = Math.max(0.6, r * 0.035);
  const spot = (u: number, v: number, s: number): Shape => ({t: 'path', d: `M${q(u - s, v)} Q${q(u - s * 0.4, v - s)} ${q(u + s * 0.7, v - s * 0.5)} Q${q(u + s * 1.2, v + s * 0.4)} ${q(u, v + s * 0.7)} Z`, fill: PALE});
  return [
    {t: 'path', d: `M${q(0, 0)} C${q(0.25, -0.42)} ${q(0.75, -0.34)} ${q(1, 0)} C${q(0.75, 0.34)} ${q(0.25, 0.42)} ${q(0, 0)} Z`, fill: base, grad: [shadeHex(base, 0.25), base, shadeHex(base, -0.18)], stroke: shadeHex(base, -0.45), w},
    ...(kind === 'variegated' ? [spot(0.3, -0.13, 0.13), spot(0.56, 0.12, 0.14), spot(0.74, -0.09, 0.09), spot(0.28, 0.14, 0.07)] : []),
    {t: 'path', d: `M${q(0.04, 0)} L${q(0.92, 0)}`, stroke: shadeHex(base, -0.3), w},
  ];
}
/** cây đứng trên gốc (x, y), cao h; `pairs` đôi lá */
function plant(x: number, y: number, h: number, kind: string, pairs: number): Shape[] {
  const stem = kind === 'white' ? '#B9C08A' : '#5E8F45';
  return [
    {t: 'path', d: `M${x - h * 0.26} ${y} q${h * 0.26} ${-h * 0.1} ${h * 0.52} 0 Z`, fill: '#8E6A45'},
    ln(x, y, x, y - h * 0.86, {stroke: stem, w: Math.max(1.2, h * 0.035)}),
    ...Array.from({length: pairs}, (_, i) => i).flatMap((i) => {
      const ly = y - h * (0.26 + (0.6 * i) / Math.max(1, pairs));
      const r = h * (pairs > 1 ? 0.44 - 0.07 * i : 0.5);
      return [...leaf(x, ly, r, -28, kind), ...leaf(x, ly, r, 208, kind)];
    }),
    ...leaf(x, y - h * 0.82, h * 0.3, -90, kind),
  ];
}
const disc = (x: number, y: number, rx: number, ry: number): Shape[] => {
  const e = (a: number, b: number) => `M${x - a} ${y} a${a} ${b} 0 1 0 ${2 * a} 0 a${a} ${b} 0 1 0 ${-2 * a} 0 Z`;
  return [{t: 'path', d: e(rx, ry), fill: '#FFF6E2', grad: ['#FFFDF7', '#FBEBCB', '#F0D5A4'], gdir: 'r', stroke: '#B98A4B', w: 2}];
};
const nucleus = (x: number, y: number, r: number, col: string): Shape => ({t: 'circle', cx: x, cy: y, r, fill: col, grad: [shadeHex(col, 0.4), col], stroke: shadeHex(col, -0.35), w: 1.2});
/** lục lạp: bầu dục có vài vạch; lạp thể trắng thì nhạt màu */
const plastid = (x: number, y: number, turn: number, green: boolean): Shape[] => {
  const col = green ? GREEN : PALE;
  const a = (turn * Math.PI) / 180;
  const at = (u: number, v: number) => `${(x + u * Math.cos(a) - v * Math.sin(a)).toFixed(1)} ${(y + u * Math.sin(a) + v * Math.cos(a)).toFixed(1)}`;
  return [
    {t: 'path', d: `M${at(-10, 0)} C${at(-9, -7.5)} ${at(9, -7.5)} ${at(10, 0)} C${at(9, 7.5)} ${at(-9, 7.5)} ${at(-10, 0)} Z`, fill: col, grad: [shadeHex(col, 0.3), col], stroke: shadeHex(col, -0.42), w: 1.1},
    ...[-4, 0, 4].map((u): Shape => ({t: 'path', d: `M${at(u, -3)} L${at(u, 3)}`, stroke: shadeHex(col, -0.42), w: 1.1})),
  ];
};
const SPOTS: [number, number, number][] = [[-40, -14, 20], [-18, -32, -30], [14, -33, 15], [39, -15, 60], [42, 14, -20], [18, 32, 25], [-14, 33, -10], [-41, 13, 70]];

export const cytoplasmScene: SceneData = {
  viewBox: [640, 470],
  sliders: [],
  choices: [
    {key: 'mother', label: 'Cây làm mẹ (cho trứng)', value: 'variegated', options: LEAVES.map(([k, w]) => [k, w[0].toUpperCase() + w.slice(1)])},
    {key: 'father', label: 'Cây làm bố (cho hạt phấn)', value: 'green', options: LEAVES.map(([k, w]) => [k, w[0].toUpperCase() + w.slice(1)])},
  ],
  time: {max: START + ALL * EVERY, autoplay: true, label: 'Thụ phấn rồi gieo hạt'},
  draw: (_p, t, s) => {
    const {mother, father} = s;
    const out: Shape[] = [
      {t: 'rect', x: 10, y: 10, w: 620, h: 190, rx: 11, fill: '#FBF7EC', stroke: '#D8CDB2', sw: 1.1},
      ...plant(80, 166, 108, mother, 3), ...plant(560, 166, 108, father, 3),
      txt(28, 46, '♀', {size: 26, fill: C.rose}), txt(612, 46, '♂', {size: 26, fill: C.blue}),
      txt(80, 188, `mẹ ${nameOf(mother)}`, {size: 13.5, bold: true}), txt(560, 188, `bố ${nameOf(father)}`, {size: 13.5, bold: true}),
      ln(134, 104, 178, 104, {stroke: C.rose, w: 2.4, arrow: true}),
      ...disc(250, 104, 64, 52), nucleus(250, 104, 13, '#C2476A'),
      ...SPOTS.flatMap(([dx, dy, turn], i) => plastid(250 + dx, 104 + dy, turn, mother === 'green' || (mother === 'variegated' && i % 2 === 0))),
      txt(250, 34, 'trứng: có cả lục lạp', {size: 13.5, bold: true}),
      txt(424, 58, 'hạt phấn: chỉ góp nhân', {size: 13.5, bold: true}),
    ];
    // nhân của hạt phấn đi vào trứng
    const go = Math.min(1, Math.max(0, (t - 0.5) / 1.6));
    const x = 424 + (274 - 424) * go;
    out.push(ln(506, 104, 456, 104, {stroke: C.blue, w: 2.4, arrow: true}), ...disc(424, 104, 20, 18), nucleus(x, 104, 9, '#3566B8'));
    out.push({t: 'rect', x: 10, y: 212, w: 620, h: 196, rx: 11, fill: '#EEF3DF', stroke: '#CBD6B0', sw: 1.1});
    const r = seeded(7);
    const born = Math.min(ALL, Math.max(0, Math.floor((t - START) / EVERY + 1e-6)));
    const got: Record<string, number> = {green: 0, variegated: 0, white: 0};
    for (let i = 0; i < ALL; i++) {
      const [cx, cy] = [42 + (i % 16) * 37, 268 + Math.floor(i / 16) * 62];
      if (i % 16 === 0) out.push({t: 'rect', x: 20, y: cy, w: 600, h: 7, rx: 3, fill: '#A58157'});
      const kind = cytoplasmic(mother, r);
      if (i < born) {
        got[kind]++;
        out.push(...plant(cx, cy, 44, kind, 1));
      }
    }
    LEAVES.forEach(([k, w], i) => {
      const x0 = 60 + i * 200;
      out.push(...leaf(x0, 436, 34, 0, k), txt(x0 + 42, 441, `${w}: ${got[k]} cây`, {size: 15, bold: true, anchor: 'start'}));
    });
    return out;
  },
  readouts: [{label: 'Lục lạp của cây con đến từ', value: () => 'trứng của cây mẹ'}],
  tell: (_p, t, s) => {
    const first = t < START ? 'Hạt phấn đưa nhân của mình vào trứng, còn lục lạp trong hợp tử là của trứng.' : 'Hạt đã nảy mầm thành từng hàng cây con.';
    const next = s.mother === 'variegated' ? 'Trứng của cây lá đốm có thể mang lục lạp xanh, lạp thể trắng hoặc cả hai, nên cây con có đủ kiểu lá, không theo tỉ lệ cố định.' : s.mother === 'white' ? 'Trứng chỉ mang lạp thể trắng nên cây con nào cũng thiếu diệp lục, lá trắng và khó sống lâu.' : 'Trứng chỉ mang lục lạp xanh nên cây con nào cũng lá xanh.';
    return `${first} ${next} Đổi cây bố thì đời con không đổi.`;
  },
  grip: {key: 'mother', name: 'thẻ cây mẹ', tray: true},
  tryIt: 'Đổi vai cây mẹ và cây bố cho nhau, đoán khay cây con trước khi chạy.',
  see: 'Đời con đổi theo cây mẹ. Đổi riêng cây bố thì khay cây con vẫn như cũ.',
  note: 'Cây mẹ lá đốm cho đời con không theo tỉ lệ cố định, mô hình chỉ gieo một ví dụ. Cây lá trắng ngoài đời chết sớm vì không quang hợp được.',
};
