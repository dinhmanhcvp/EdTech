import {CALC} from '../problem/veil';
import {CHEM_COLOR, mixHex} from './hoaApparatus';
import {C, beaker, gripMark, groundShadow, lensFrame, ln, seeded, shadeHex, sig4, txt} from './sceneKit';
import type {P, PresetSpec, S, Shape} from './types';

/** Pha dung dịch và nồng độ: hòa tan, định mức, pha loãng, trộn hai dung dịch cùng chất tan. */

interface Solute {
  /** chữ trên chai */
  f: string;
  name: string;
  /** khối lượng mol theo nguyên tử khối SGK; 0 = chưa biết */
  M: number;
  liquid?: boolean;
  /** màu dung dịch đậm; không khai = không màu */
  color?: string;
  solid?: string;
  /** màu chất khan khi khác màu tinh thể ngậm nước */
  dry?: string;
  /** độ tan ở 20 °C, gam chất khan trong 100 g nước; chỉ khai chất có số chắc chắn */
  lim?: number;
}
export const SOLUTES: Record<string, Solute> = {
  NaCl: {f: 'NaCl', name: 'sodium chloride', M: 58.5, lim: 35.9},
  NaOH: {f: 'NaOH', name: 'sodium hydroxide', M: 40, lim: 109},
  KOH: {f: 'KOH', name: 'potassium hydroxide', M: 56},
  HCl: {f: 'HCl', name: 'hydrochloric acid', M: 36.5, liquid: true},
  H2SO4: {f: 'H₂SO₄', name: 'sulfuric acid', M: 98, liquid: true},
  HNO3: {f: 'HNO₃', name: 'nitric acid', M: 63, liquid: true},
  NH3: {f: 'NH₃', name: 'ammonia', M: 17, liquid: true},
  CuSO4: {f: 'CuSO₄', name: 'copper(II) sulfate', M: 160, color: '#1C78D0', solid: '#3D9BE9', dry: '#EDEFEA', lim: 20.5},
  KMnO4: {f: 'KMnO₄', name: 'potassium permanganate', M: 158, color: '#76178F', solid: '#3B1248', lim: 6.4},
  FeSO4: {f: 'FeSO₄', name: 'iron(II) sulfate', M: 152, color: '#7CB342', solid: '#9CCC65', dry: '#EDEFEA'},
  CuCl2: {f: 'CuCl₂', name: 'copper(II) chloride', M: 135, color: '#149C8E', solid: '#2BB3A3', dry: '#8C6B32'},
  C6H12O6: {f: 'C₆H₁₂O₆', name: 'glucose', M: 180},
  C12H22O11: {f: 'C₁₂H₂₂O₁₁', name: 'saccharose', M: 342, lim: 204},
  KCl: {f: 'KCl', name: 'potassium chloride', M: 74.5, lim: 34},
  KNO3: {f: 'KNO₃', name: 'potassium nitrate', M: 101, lim: 31.6},
  Na2CO3: {f: 'Na₂CO₃', name: 'sodium carbonate', M: 106, lim: 21.5},
  NaHCO3: {f: 'NaHCO₃', name: 'sodium hydrogencarbonate', M: 84, lim: 9.6},
  Na2SO4: {f: 'Na₂SO₄', name: 'sodium sulfate', M: 142},
  AgNO3: {f: 'AgNO₃', name: 'silver nitrate', M: 170},
  BaCl2: {f: 'BaCl₂', name: 'barium chloride', M: 208},
  CaCl2: {f: 'CaCl₂', name: 'calcium chloride', M: 111},
  MgSO4: {f: 'MgSO₄', name: 'magnesium sulfate', M: 120},
  ZnSO4: {f: 'ZnSO₄', name: 'zinc sulfate', M: 161},
  X: {f: 'chất tan', name: 'chất tan', M: 0},
};

const MODES: [string, string][] = [
  ['tan', 'Hòa tan vào nước'], ['dm', 'Hòa tan rồi định mức'], ['loang', 'Pha loãng (nồng độ mol)'], ['loangPt', 'Pha loãng (C%)'], ['tron', 'Trộn (nồng độ mol)'], ['tronPt', 'Trộn (C%)'],
];
const DIS = ['tan', 'dm'];
const soluteOf = (s: S) => SOLUTES[s.chat] ?? SOLUTES.X;

export interface Mix {
  /** khối lượng chất tan đã tan (g); null khi chưa biết M */
  mct: number | null;
  n: number | null;
  /** khối lượng dung dịch (g), thể tích dung dịch (mL); null khi thiếu D */
  mdd: number | null;
  V: number | null;
  cp: number | null;
  cm: number | null;
  /** nước thêm vào khi pha loãng (mL hoặc g) */
  water: number;
  /** phần không tan đọng đáy (g, tính theo tinh thể đem cân) */
  du: number;
}
export function solve(p: P, s: S): Mix {
  const q = soluteOf(s);
  const M = q.M || null;
  const D = p.D > 0 ? p.D : null;
  const out = (mct: number | null, n: number | null, mdd: number | null, V: number | null, water = 0, du = 0): Mix => ({mct, n, mdd, V, water, du, cp: mct !== null && mdd ? (mct / mdd) * 100 : null, cm: n !== null && V ? (n * 1000) / V : null});
  if (DIS.includes(s.mode)) {
    const k = Number(s.ngam) || 0;
    const dry = M && k ? M / (M + 18 * k) : 1;
    // shortcut: ở chế độ định mức coi lượng nước ≈ thể tích bình khi xét độ tan; đủ cho dung dịch loãng
    const wet = (s.mode === 'tan' ? p.w : p.V) + p.m * (1 - dry);
    // độ tan đề cho (hoặc suy từ "dung dịch bão hòa") thay số trong bảng
    const lim = p.S > 0 ? p.S : q.lim;
    const mct = lim ? Math.min(p.m * dry, (lim * wet) / 100) : p.m * dry;
    const n = M ? mct / M : null;
    const du = Math.max(0, p.m - mct / dry);
    if (s.mode === 'tan') {
      const mdd = p.m - du + p.w;
      return out(mct, n, mdd, D && mdd / D, p.w, du);
    }
    return out(mct, n, D && D * p.V, p.V, 0, du);
  }
  if (s.mode === 'loang') {
    const n = (p.c1 * p.v1) / 1000;
    const V = Math.max(p.v1, p.v2);
    return out(M && n * M, n, D && D * V, V, V - p.v1);
  }
  if (s.mode === 'tron') {
    const V = p.v1 + p.vb;
    const n = (p.c1 * p.v1 + p.c2 * p.vb) / 1000;
    return out(M && n * M, n, D && D * V, V);
  }
  const mdd = s.mode === 'loangPt' ? Math.max(p.m1, p.m2) : p.m1 + p.mb;
  const mct = (p.a1 * p.m1 + (s.mode === 'tronPt' ? p.a2 * p.mb : 0)) / 100;
  return out(mct, M && mct / M, mdd, D && mdd / D, s.mode === 'loangPt' ? mdd - p.m1 : 0);
}

const near = (a: number, b: number) => Math.abs(a - b) <= 0.006 * Math.abs(b);
/** số tính ra mà trùng một số đang đặt trên thanh trượt khác thì đánh dấu để khi dựng từ đề vẫn che */
const num = (v: number | null, unit: string, inputs: number[] = [], none = '?') => (v === null ? none : `${inputs.some((x) => near(v, x)) ? CALC : ''}${sig4(v)} ${unit}`);
const inputsOf = (p: P, s: S): {m: number[]; V: number[]; cp: number[]; cm: number[]} => ({
  m: DIS.includes(s.mode) ? [p.m, p.w] : s.mode.endsWith('Pt') ? [p.m1, s.mode === 'loangPt' ? p.m2 : p.mb] : [],
  V: s.mode === 'loang' ? [p.v1, p.v2] : s.mode === 'tron' ? [p.v1, p.vb] : [],
  cp: s.mode === 'tronPt' ? [p.a1, p.a2] : [],
  cm: s.mode === 'tron' ? [p.c1, p.c2] : [],
});

// ---------------------------------------------------------------- màu, hạt
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const stage = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** `k` 0–1: độ đậm theo nồng độ; 0 = nước */
const liquidOf = (q: Solute, k: number) => (q.color ? mixHex(CHEM_COLOR.water, q.color, k <= 0 ? 0 : 0.16 + 0.84 * clamp(k)) : mixHex(CHEM_COLOR.water, '#BFD8EE', clamp(k)));
const kCm = (c: number) => Math.sqrt(clamp(c / 2));
const kPt = (c: number) => Math.sqrt(clamp(c / 30));
/** số hạt vẽ cho n mol: cùng n thì cùng số hạt, dù thể tích đổi */
const dotCount = (n: number) => Math.round(clamp(60 * (n / (n + 0.4)), n > 0 ? 0.07 : 0, 1) * 60);
function dots(q: Solute, count: number, seed: number, at: (u: number, v: number) => [number, number], t: number): Shape[] {
  const rng = seeded(seed);
  const col = q.color ? shadeHex(q.color, -0.35) : '#3F6FB0';
  return Array.from({length: count}, (_, i) => {
    const [x, y] = at(rng(), rng());
    return {t: 'circle', cx: x + Math.sin(t * 2 + i) * 1.4, cy: y + Math.cos(t * 1.7 + i * 2) * 1.4, r: 2.1, fill: col, stroke: '#FFFFFF', w: 0.6, o: 0.95} as Shape;
  });
}

// ---------------------------------------------------------------- dụng cụ
const GLASS = '#5F82A6';
/** mặt quầy: nơi mọi dụng cụ đứng */
const BENCH = 340;
const oval = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
/** chuyển sắc ngang của khối chất lỏng: hai mép sẫm vì nhìn xuyên qua lớp dày hơn */
const wet = (c: string) => [shadeHex(c, -0.22), c, shadeHex(c, 0.3), c, shadeHex(c, -0.28)];
const GLASSBODY = ['#8FAECB', '#FFFFFF', '#DCE9F4', '#FFFFFF', '#86A4C2'];
function bench(): Shape[] {
  return [
    {t: 'rect', x: 4, y: BENCH, w: 552, h: 10, rx: 3, fill: '#D9C6A5', grad: ['#EBDDC2', '#CDB48B']},
    {t: 'rect', x: 4, y: BENCH + 10, w: 552, h: 6, rx: 3, fill: '#A98A5E', grad: ['#B8996B', '#8C6E47']},
    ln(8, BENCH + 1, 552, BENCH + 1, {stroke: '#FFFFFF', w: 1.4, o: 0.8}),
  ];
}
/** cốc thủy tinh có mỏ, thành dày, đáy dày; chất lỏng có mặt thoáng và mặt khum, hạt chất tan lơ lửng */
function cup(cx: number, bottom: number, w: number, h: number, level: number, fill: string, q: Solute, n: number, t: number, seed: number): Shape[] {
  const top = bottom - h;
  const [x0, x1, rx] = [cx - w / 2, cx + w / 2, w / 2];
  const ry = w * 0.075;
  const lv = clamp(level);
  const y = bottom - 9 - (h - 20) * lv;
  const body = `M${x0} ${top} V${bottom - 14} Q${x0} ${bottom} ${x0 + 14} ${bottom} H${x1 - 14} Q${x1} ${bottom} ${x1} ${bottom - 14} V${top}`;
  const out: Shape[] = [
    ...groundShadow(cx, bottom + 2, w * 0.56, 7),
    {t: 'path', d: `${body} Z`, fill: '#EAF3FB', grad: GLASSBODY, gdir: 'h', o: 0.42},
    {t: 'path', d: `M${x0} ${top} A${rx} ${ry} 0 0 1 ${x1} ${top}`, stroke: GLASS, w: 1.2, o: 0.6},
  ];
  if (lv > 0.01) {
    out.push({t: 'path', d: `M${x0 + 4} ${y} V${bottom - 15} Q${x0 + 4} ${bottom - 7} ${x0 + 14} ${bottom - 7} H${x1 - 14} Q${x1 - 4} ${bottom - 7} ${x1 - 4} ${bottom - 15} V${y} A${rx - 4} ${ry} 0 0 1 ${x0 + 4} ${y} Z`, fill, grad: wet(fill), gdir: 'h', o: 0.88});
    out.push({t: 'path', d: oval(cx, y, rx - 4, ry), fill: shadeHex(fill, 0.38), stroke: shadeHex(fill, -0.2), w: 1, o: 0.95});
    out.push({t: 'path', d: `M${x0 + 4} ${y - 4} Q${x0 + 7} ${y} ${x0 + 14} ${y + 1} M${x1 - 4} ${y - 4} Q${x1 - 7} ${y} ${x1 - 14} ${y + 1}`, stroke: '#FFFFFF', w: 1.6});
    out.push(...dots(q, n, seed, (u, v) => [x0 + 12 + u * (w - 24), bottom - 12 - v * Math.max(2, bottom - y - 22)], t));
  }
  for (let i = 1; i <= 9; i++) out.push(ln(x1 - (i % 2 ? 16 : 24), bottom - 9 - ((h - 20) * i) / 10, x1 - 7, bottom - 9 - ((h - 20) * i) / 10, {stroke: '#4F6F90', w: i % 2 ? 0.9 : 1.4, o: 0.75}));
  out.push(
    {t: 'path', d: `M${x0 - 9} ${top - 5} Q${x0} ${top - 2} ${x0} ${top + 7} V${bottom - 14} Q${x0} ${bottom} ${x0 + 14} ${bottom} H${x1 - 14} Q${x1} ${bottom} ${x1} ${bottom - 14} V${top}`, stroke: GLASS, w: 2.6},
    {t: 'path', d: `M${x0 + 3.5} ${top + 8} V${bottom - 15} Q${x0 + 4} ${bottom - 7} ${x0 + 14} ${bottom - 7} H${x1 - 14} Q${x1 - 4} ${bottom - 7} ${x1 - 3.5} ${bottom - 15} V${top + 5}`, stroke: '#FFFFFF', w: 1.4, o: 0.9},
    {t: 'path', d: `M${x0} ${top} A${rx} ${ry} 0 0 0 ${x1} ${top}`, stroke: GLASS, w: 2},
    {t: 'path', d: `M${x0 + 3} ${top + 2.5} A${rx - 3} ${ry} 0 0 0 ${x1 - 3} ${top + 2.5}`, stroke: '#FFFFFF', w: 1.4},
    {t: 'rect', x: x0 + 9, y: top + 14, w: w * 0.075, h: h - 34, rx: w * 0.037, fill: '#FFFFFF', o: 0.55},
    {t: 'rect', x: x1 - 36, y: top + 26, w: 3, h: h * 0.5, rx: 1.5, fill: '#FFFFFF', o: 0.6},
  );
  return out;
}
/** cốc đang nghiêng rót: mỏ ở (x, y), quay `a` rad quanh mỏ, mặt chất lỏng vẫn nằm ngang */
function tiltedCup(x: number, y: number, w: number, h: number, a: number, level: number, fill: string): Shape[] {
  const at = (u: number, v: number): [number, number] => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
  const body = [at(-w, 0), at(-w, h), at(0, h), at(0, 0)];
  const inner = [at(-w + 4, 2), at(-w + 4, h - 6), at(-4, h - 6), at(-4, 2)];
  const low = Math.max(...inner.map(([, v]) => v));
  // `level` = phần còn lại: mới nghiêng thì mặt chất lỏng sát mỏ, cạn dần thì tụt xuống góc đáy
  const top = low - (low - y) * 0.88 * clamp(level);
  // phần lòng cốc nằm dưới mặt thoáng
  const liquid = inner.flatMap((p1, i): [number, number][] => {
    const p2 = inner[(i + 1) % 4];
    const cut: [number, number][] = (p1[1] - top) * (p2[1] - top) < 0 ? [[p1[0] + ((p2[0] - p1[0]) * (top - p1[1])) / (p2[1] - p1[1]), top]] : [];
    return p1[1] >= top ? [p1, ...cut] : cut;
  });
  return [
    {t: 'poly', pts: body, fill: '#EAF3FB', grad: GLASSBODY, gdir: 'h', close: true, o: 0.42},
    ...(level > 0.01 && liquid.length > 2 ? [{t: 'poly', pts: liquid, fill, grad: wet(fill), gdir: 'h', close: true, o: 0.88} as Shape] : []),
    {t: 'poly', pts: [at(-w - 9, -5), ...body, at(3, -2)], stroke: GLASS, w: 2.6, close: false},
    {t: 'poly', pts: [at(-w + 4, 8), at(-w + 4, h - 7), at(-4, h - 7), at(-4, 6)], stroke: '#FFFFFF', w: 1.4, close: false, o: 0.9},
    ln(...at(-w + 12, 16), ...at(-w + 12, h - 18), {stroke: '#FFFFFF', w: 6, o: 0.55}),
  ];
}
/** kích thước bình định mức theo thể tích: bình to hơn thì vạch cao hơn */
const flaskK = (V: number) => 0.8 + 0.3 * Math.cbrt(clamp(V / 2000));
/** nửa bề rộng bình ở độ cao h (chưa nhân tỉ lệ): đáy phẳng, bầu quả lê, cổ dài */
const half = (h: number) => (h < 12 ? 42 + h * 1.5 : h < 48 ? 60 + ((h - 12) / 36) * 4 : h < 126 ? 11 + 53 * (0.5 + 0.5 * Math.cos((Math.PI * (h - 48)) / 78)) : 11);
const MARK = 188;
const NECK = 236;
/** độ cao mặt chất lỏng khi đã rót được phần `f` thể tích định mức: cổ hẹp nên lên nhanh */
const fillH = (f: number) => (f <= 0.85 ? (f / 0.85) * 112 : 112 + ((f - 0.85) / 0.15) * (MARK - 112));
function outline(cx: number, bottom: number, k: number, from: number, to: number, inset = 0): [number, number][] {
  const hs = Array.from({length: 41}, (_, i) => from + ((to - from) * i) / 40);
  return [...hs.map((h): [number, number] => [cx - (half(h) - inset) * k, bottom - h * k]), ...hs.reverse().map((h): [number, number] => [cx + (half(h) - inset) * k, bottom - h * k])];
}
/** `open`: đang hút, rót thì nút mài đặt cạnh bình; `left`: nhãn vạch bên trái cổ (nhường chỗ cho bình tia) */
function flask(cx: number, bottom: number, V: number, f: number, fill: string, q: Solute, n: number, t: number, label: string, open: boolean, left = false): Shape[] {
  const k = flaskK(V);
  const Y = (h: number) => bottom - h * k;
  const [px, py] = open ? [Math.min(546, cx + 76 * k), bottom] : [cx, Y(NECK) - 2];
  const out: Shape[] = [...groundShadow(cx, bottom + 2, 66 * k, 8), {t: 'poly', pts: outline(cx, bottom, k, 0, NECK), fill: '#EAF3FB', grad: GLASSBODY, gdir: 'h', close: true, o: 0.42}];
  const h = fillH(clamp(f));
  if (f > 0.005) {
    const w = (half(h) - 3.5) * k;
    out.push({t: 'poly', pts: outline(cx, bottom, k, 4, h, 3.5), fill, grad: wet(fill), gdir: 'h', close: true, o: 0.88});
    out.push({t: 'path', d: oval(cx, Y(h), w, Math.max(2.4, w * 0.13)), fill: shadeHex(fill, 0.38), o: 0.9});
    // mặt khum lõm, đáy mặt khum chạm vạch
    out.push({t: 'path', d: `M${cx - w} ${Y(h) - 4} Q${cx} ${Y(h) + 4} ${cx + w} ${Y(h) - 4}`, stroke: shadeHex(fill, -0.35), w: 1.8});
    out.push(...dots(q, n, 11, (u, v) => { const y = 8 + v * Math.max(4, Math.min(h, 104) - 18); return [cx + (u * 2 - 1) * (half(y) - 10) * k, Y(y)]; }, t));
  }
  out.push(
    {t: 'poly', pts: outline(cx, bottom, k, 0, NECK), stroke: GLASS, w: 2.6, close: false},
    {t: 'poly', pts: outline(cx, bottom, k, 4, NECK, 3.5), stroke: '#FFFFFF', w: 1.3, close: false, o: 0.85},
    {t: 'path', d: `M${cx - 42 * k} ${bottom} Q${cx} ${bottom + 7} ${cx + 42 * k} ${bottom}`, stroke: GLASS, w: 3.2},
    ln(cx - 11 * k, Y(MARK), cx + 11 * k, Y(MARK), {stroke: C.red, w: 2}),
    {t: 'path', d: oval(cx, Y(NECK), 14 * k, 3.5), fill: '#DCE8F3', stroke: GLASS, w: 1.6},
    {t: 'path', d: `M${px - 9 * k} ${py} l${-3 * k} -13 h${24 * k} l${-3 * k} 13 Z`, fill: '#C9DBEC', grad: GLASSBODY, gdir: 'h', stroke: GLASS, w: 1.4},
    {t: 'path', d: oval(px, py - 16, 13 * k, 4.5), fill: '#E6F0F8', stroke: GLASS, w: 1.4},
    {t: 'path', d: `M${cx - 47 * k} ${Y(14)} Q${cx - 62 * k} ${Y(58)} ${cx - 27 * k} ${Y(91)}`, stroke: '#FFFFFF', w: 5, o: 0.7},
    {t: 'path', d: `M${cx + 50 * k} ${Y(26)} Q${cx + 54 * k} ${Y(44)} ${cx + 48 * k} ${Y(60)}`, stroke: '#FFFFFF', w: 2, o: 0.7},
    ln(cx - 6 * k, Y(130), cx - 6 * k, Y(226), {stroke: '#FFFFFF', w: 3, o: 0.65}),
    txt(cx + (left ? -16 : 16) * k, Y(MARK) + 4, label, {size: 13, bold: true, anchor: left ? 'end' : 'start', fill: C.ink}),
  );
  return out;
}
/** chai thuốc thử nút mài, nhãn giấy */
function bottle(cx: number, bottom: number, fill: string, label: string, name: string, open: boolean): Shape[] {
  // đang hút thì nút đặt cạnh chai
  const [px, py] = open ? [cx + 57, bottom] : [cx, bottom - 156];
  const body = `M${cx - 17} ${bottom - 152} V${bottom - 130} Q${cx - 52} ${bottom - 118} ${cx - 52} ${bottom - 96} V${bottom - 12} Q${cx - 52} ${bottom} ${cx - 40} ${bottom} H${cx + 40} Q${cx + 52} ${bottom} ${cx + 52} ${bottom - 12} V${bottom - 96} Q${cx + 52} ${bottom - 118} ${cx + 17} ${bottom - 130} V${bottom - 152}`;
  return [
    ...groundShadow(cx, bottom + 2, 58, 7),
    {t: 'path', d: `${body} Z`, fill: '#EAF3FB', grad: GLASSBODY, gdir: 'h', o: 0.45},
    {t: 'path', d: `M${cx - 48} ${bottom - 100} V${bottom - 13} Q${cx - 48} ${bottom - 5} ${cx - 38} ${bottom - 5} H${cx + 38} Q${cx + 48} ${bottom - 5} ${cx + 48} ${bottom - 13} V${bottom - 100} Z`, fill, grad: wet(fill), gdir: 'h', o: 0.9},
    {t: 'path', d: oval(cx, bottom - 100, 48, 7), fill: shadeHex(fill, 0.38), stroke: shadeHex(fill, -0.2), w: 1},
    {t: 'path', d: body, stroke: GLASS, w: 2.6},
    {t: 'path', d: oval(cx, bottom - 153, 20, 4.5), fill: '#DCE8F3', stroke: GLASS, w: 1.6},
    {t: 'path', d: `M${px - 13} ${py} l-5 -16 h36 l-5 16 Z`, fill: '#C9DBEC', grad: GLASSBODY, gdir: 'h', stroke: GLASS, w: 1.4},
    {t: 'rect', x: cx - 42, y: bottom - 80, w: 84, h: 52, rx: 4, fill: '#FFFDF7', stroke: '#B9B09A', sw: 1},
    {t: 'rect', x: cx - 42, y: bottom - 80, w: 84, h: 7, rx: 3, fill: '#C2751A', o: 0.85},
    txt(cx, bottom - 52, label, {size: label.length > 6 ? 12 : 17, bold: true, halo: false}),
    txt(cx, bottom - 37, name, {size: 10.5, fill: '#5A5548', halo: false}),
    {t: 'rect', x: cx - 45, y: bottom - 94, w: 6, h: 82, rx: 3, fill: '#FFFFFF', o: 0.65},
  ];
}
/** pipette bầu: mũi ở (cx, tip), `f` phần đầy */
function pipette(cx: number, tip: number, f: number, fill: string): Shape[] {
  const d = `M${cx - 2} ${tip} L${cx - 4} ${tip - 20} V${tip - 48} Q${cx - 15} ${tip - 56} ${cx - 15} ${tip - 72} Q${cx - 15} ${tip - 88} ${cx - 4} ${tip - 96} V${tip - 142} H${cx + 4} V${tip - 96} Q${cx + 15} ${tip - 88} ${cx + 15} ${tip - 72} Q${cx + 15} ${tip - 56} ${cx + 4} ${tip - 48} V${tip - 20} L${cx + 2} ${tip} Z`;
  const out: Shape[] = [{t: 'path', d, fill: '#EAF3FB', grad: GLASSBODY, gdir: 'h', o: 0.6}];
  const top = tip - 118 * clamp(f);
  if (f > 0.01) {
    out.push({t: 'rect', x: cx - 2.6, y: top, w: 5.2, h: tip - top - 1, fill});
    if (top < tip - 48) out.push({t: 'path', d: `M${cx - 4} ${tip - 48} Q${cx - 14} ${tip - 56} ${cx - 14} ${tip - 72} Q${cx - 13} ${Math.max(top, tip - 90)} ${cx - 4} ${Math.max(top, tip - 94)} H${cx + 4} Q${cx + 13} ${Math.max(top, tip - 90)} ${cx + 14} ${tip - 72} Q${cx + 14} ${tip - 56} ${cx + 4} ${tip - 48} Z`, fill, grad: wet(fill), gdir: 'h', o: 0.92});
  }
  out.push(
    {t: 'path', d, stroke: GLASS, w: 1.8},
    ln(cx - 6, tip - 118, cx + 6, tip - 118, {stroke: C.red, w: 1.8}),
    ln(cx - 9, tip - 82, cx - 10, tip - 62, {stroke: '#FFFFFF', w: 3, o: 0.85}),
    {t: 'circle', cx, cy: tip - 156, r: 15, fill: '#C2452A', grad: ['#F09A7E', '#C2452A', '#7E2410'], gdir: 'r'},
    {t: 'rect', x: cx - 6, y: tip - 145, w: 12, h: 7, rx: 2, fill: '#8E2C16'},
  );
  return out;
}
/** bình tia nước cất; `dir` = -1: vòi quay sang trái, 1: sang phải */
function washBottle(cx: number, bottom: number, dir = -1): Shape[] {
  const spout = `M${cx} ${bottom - 136} V${bottom - 158} Q${cx} ${bottom - 168} ${cx + dir * 10} ${bottom - 164} L${cx + dir * 58} ${bottom - 144}`;
  return [
    ...(bottom >= BENCH ? groundShadow(cx, bottom + 2, 46, 6) : []),
    {t: 'path', d: `M${cx - 36} ${bottom - 110} Q${cx - 45} ${bottom} ${cx - 30} ${bottom} H${cx + 30} Q${cx + 45} ${bottom} ${cx + 36} ${bottom - 110} Q${cx} ${bottom - 130} ${cx - 36} ${bottom - 110} Z`, fill: '#F1F6FA', grad: ['#C3D3E2', '#FFFFFF', '#EEF4F9', '#B5C8DA'], gdir: 'h', stroke: '#8AA3BC', w: 1.6},
    {t: 'rect', x: cx - 16, y: bottom - 138, w: 32, h: 20, rx: 4, fill: '#2F6FB8', grad: ['#1F4F8A', '#5B9BE0', '#1F4F8A'], gdir: 'h'},
    {t: 'path', d: spout, stroke: '#8AA3BC', w: 6},
    {t: 'path', d: spout, stroke: '#FFFFFF', w: 2},
    {t: 'rect', x: cx - 28, y: bottom - 72, w: 56, h: 26, rx: 4, fill: '#FFFDF7', stroke: '#B9B09A', sw: 1},
    txt(cx, bottom - 55, 'nước cất', {size: 12, bold: true, halo: false}),
    {t: 'rect', x: cx - 29, y: bottom - 104, w: 6, h: 92, rx: 3, fill: '#FFFFFF', o: 0.8},
  ];
}
/** dòng chất lỏng rót: thân thon dần, vệt sáng chạy, giọt bắn và gợn sóng chỗ chạm */
function stream(x1: number, y1: number, x2: number, y2: number, fill: string, t: number): Shape[] {
  const dir = x2 >= x1 ? 1 : -1;
  const out: Shape[] = [
    {t: 'path', d: `M${x1} ${y1 - 5} Q${x2 + dir * 4} ${y1 - 7} ${x2 + 2.6} ${y2} H${x2 - 2.6} Q${x2 - dir * 4} ${y1 + 8} ${x1} ${y1 + 4} Z`, fill, grad: [shadeHex(fill, 0.25), shadeHex(fill, -0.18)], stroke: shadeHex(fill, -0.3), w: 0.8, o: 0.92},
    {t: 'path', d: `M${x1} ${y1 - 1} Q${x2} ${y1} ${x2} ${y2 - 4}`, stroke: '#FFFFFF', w: 1.5, o: 0.85, dash: `7 9 ${4 + ((Math.floor(t * 24) % 5) + 1)} 6`},
    {t: 'path', d: oval(x2, y2, 9 + ((t * 14) % 7), 2.6), stroke: '#FFFFFF', w: 1.2, o: 0.9},
  ];
  for (let i = 0; i < 4; i++) {
    const u = (t * 2.3 + i / 4) % 1;
    out.push({t: 'circle', cx: x2 + (i % 2 ? 1 : -1) * (5 + 9 * u), cy: y2 - 12 * Math.sin(Math.PI * u), r: 1.8, fill: shadeHex(fill, -0.1)});
  }
  return out;
}

// ---------------------------------------------------------------- cân và chất rắn
const PAN = 258;
/** màu chất rắn đem cân; phần nằm trong nước thì đã ngậm nước nên gọi không kèm `s` */
export const solidOf = (q: Solute, s?: S): string => (s && !Number(s.ngam) ? q.dry : undefined) ?? q.solid ?? '#EDEDE8';
const pileH = (m: number) => 12 + 34 * Math.sqrt(clamp(m / 200));
/** đống hạt tinh thể, mỗi hạt ba mặt sáng tối */
function crystals(cx: number, base: number, size: number, color: string, count = 30): Shape[] {
  const rng = seeded(7);
  const at = Array.from({length: count}, () => {
    const u = rng() * 2 - 1;
    return {x: cx + u * size * 1.25, y: base - rng() * size * (1 - u * u), r: 3.4 + rng() * 2.6};
  }).sort((a, b) => a.y - b.y);
  const edge = shadeHex(color, -0.42);
  const face = (pts: [number, number][], fill: string): Shape => ({t: 'poly', pts, fill, stroke: edge, w: 0.6, close: true});
  return at.flatMap(({x, y, r}) => [
    face([[x - r, y + r * 0.5], [x - r * 0.55, y - r * 0.3], [x + r * 0.2, y], [x + r * 0.1, y + r * 0.7]], color),
    face([[x - r * 0.55, y - r * 0.3], [x + r * 0.15, y - r * 0.85], [x + r * 0.8, y - r * 0.35], [x + r * 0.2, y]], shadeHex(color, 0.55)),
    face([[x + r * 0.2, y], [x + r * 0.8, y - r * 0.35], [x + r, y + r * 0.45], [x + r * 0.1, y + r * 0.7]], shadeHex(color, -0.22)),
  ]);
}
/** cân điện tử: đĩa thép, thân nhựa, màn hình số, nút TARE */
function scale(read: string): Shape[] {
  return [
    ...groundShadow(96, BENCH + 2, 94, 8),
    {t: 'rect', x: 22, y: BENCH - 6, w: 22, h: 7, rx: 2, fill: '#4B4740'},
    {t: 'rect', x: 148, y: BENCH - 6, w: 22, h: 7, rx: 2, fill: '#4B4740'},
    {t: 'path', d: `M24 ${PAN + 20} H168 Q178 ${PAN + 20} 180 ${PAN + 32} L186 ${BENCH - 12} Q187 ${BENCH - 4} 176 ${BENCH - 4} H16 Q5 ${BENCH - 4} 6 ${BENCH - 12} L12 ${PAN + 32} Q14 ${PAN + 20} 24 ${PAN + 20} Z`, fill: '#E4E1D9', grad: ['#FBFAF6', '#D9D5CA', '#B4AFA1'], stroke: '#827C6E', w: 1.2},
    ln(16, PAN + 30, 176, PAN + 30, {stroke: '#FFFFFF', w: 1.6, o: 0.9}),
    {t: 'rect', x: 80, y: PAN + 8, w: 32, h: 13, fill: '#9AA3AE', grad: ['#5F6873', '#DDE2E7', '#6B737E'], gdir: 'h'},
    {t: 'path', d: `M32 ${PAN} V${PAN + 6} A64 9 0 0 0 160 ${PAN + 6} V${PAN} Z`, fill: '#AEB5BE', grad: ['#7B848F', '#E9EDF1', '#8E96A0'], gdir: 'h', stroke: '#6B737E', w: 0.8},
    {t: 'path', d: oval(96, PAN, 64, 9), fill: '#E3E7EC', grad: ['#F7F9FB', '#BFC6CE'], stroke: '#7B848F', w: 1},
    {t: 'rect', x: 20, y: PAN + 38, w: 112, h: 34, rx: 5, fill: '#10281C', grad: ['#0B1D14', '#1F3F2D'], stroke: '#6B665A', sw: 1.4},
    txt(125, PAN + 61, read, {size: 19, bold: true, anchor: 'end', fill: '#A9FFC4', halo: false}),
    ln(24, PAN + 42, 128, PAN + 42, {stroke: '#FFFFFF', w: 1, o: 0.18}),
    {t: 'circle', cx: 156, cy: PAN + 47, r: 9, fill: '#D9481C', grad: ['#F59A7C', '#B73A14'], gdir: 'r'},
    {t: 'circle', cx: 156, cy: PAN + 66, r: 7, fill: '#7B848F', grad: ['#C9CED5', '#5F6873'], gdir: 'r'},
  ];
}

// ---------------------------------------------------------------- thẻ số liệu dưới quầy
const TILE_Y = 382;
function tile(x: number, w: number, cap: string, value: string, accent: string): Shape[] {
  return [
    {t: 'rect', x: x + 1.5, y: TILE_Y + 2.5, w, h: 50, rx: 8, fill: '#1D1B16', o: 0.12},
    {t: 'rect', x, y: TILE_Y, w, h: 50, rx: 8, fill: '#FFFDF7', grad: ['#FFFFFF', '#FBF8F0'], stroke: '#CFC7B2', sw: 1},
    {t: 'rect', x: x + 8, y: TILE_Y + 4, w: w - 16, h: 3, rx: 1.5, fill: accent},
    txt(x + w / 2, TILE_Y + 21, cap, {size: 11, fill: '#6B6558', halo: false}),
    txt(x + w / 2, TILE_Y + 41, value, {size: value.length > 16 ? 12.5 : 15, bold: true, halo: false}),
  ];
}
/** ba thẻ nối bằng dấu: hai thứ đem pha → dung dịch thu được */
function tiles(items: [string, string][], signs: string[]): Shape[] {
  return items.flatMap(([cap, value], i) => [...tile(8 + i * 190, 164, cap, value, [C.blue, C.teal, C.red][i]), ...(i < 2 ? [txt(8 + i * 190 + 177, TILE_Y + 33, signs[i], {size: 20, bold: true, fill: '#6B6558'})] : [])]);
}

// ---------------------------------------------------------------- ba loại cảnh
function dissolveScene(p: P, t: number, s: S): Shape[] {
  const q = soluteOf(s);
  const r = solve(p, s);
  const dm = s.mode === 'dm';
  const pour = stage(t, 0.4, 2);
  const melt = stage(t, 1.2, 5);
  const move = dm ? stage(t, 5, 6.4) : 0;
  const top = dm ? stage(t, 6.4, 7.8) : 0;
  const strong = dm ? (r.cm !== null ? kCm(r.cm) : kPt((100 * (r.mct ?? p.m)) / p.V)) : kPt(r.cp ?? 0);
  const fill = liquidOf(q, strong * melt);
  const count = dotCount(r.n ?? p.m / 100);
  const solidCol = solidOf(q, s);
  const name = `${q.f}${Number(s.ngam) ? `·${s.ngam}H₂O` : ''}`;
  const out: Shape[] = [...scale(`${sig4(p.m)} g`)];
  // thuyền cân (chất rắn) hoặc cốc nhỏ (chất lỏng, khí đã hòa vào nước)
  if (q.liquid) out.push(...cup(96, PAN, 70, 68, (0.25 + 0.6 * clamp(p.m / 200)) * (1 - pour * 0.92), liquidOf(q, 1), q, 0, t, 3));
  else {
    out.push({t: 'path', d: `M40 ${PAN - 16} H152 L134 ${PAN + 1} H58 Z`, fill: '#F7F7F4', grad: ['#FFFFFF', '#D9D9D2'], stroke: '#98928A', w: 1.3});
    if (pour < 1) out.push(...crystals(96, PAN - 6, pileH(p.m) * (1 - pour * 0.8), solidCol, Math.max(3, Math.round(30 * (1 - pour)))));
    out.push({t: 'path', d: `M40 ${PAN - 16} L58 ${PAN + 1} H134 L152 ${PAN - 16} L146 ${PAN - 11} H47 Z`, fill: '#FFFFFF', stroke: '#98928A', w: 1, o: 0.9});
  }
  out.push(txt(96, 372, `cân ${name}`, {size: 13, bold: true}));
  const cx = dm ? 270 : 286;
  const [w, h] = dm ? [130, 160] : [156, 196];
  const full = dm ? clamp(0.3 + 0.35 * (p.V / 2000)) : 0.2 + 0.62 * clamp(p.w / 1000);
  // định mức: nhấc cốc lên miệng bình để rót, rót xong đặt lại
  const lift = dm ? stage(t, 4.8, 5.2) - stage(t, 6.2, 6.5) : 0;
  const [fx, k] = [462, flaskK(p.V)];
  // mỏ cốc: từ chỗ cốc đứng tới ngay trên miệng bình
  const lipX = cx + w / 2 + (fx - 5 - cx - w / 2) * lift;
  const lipY = BENCH - h + (BENCH - NECK * k - 8 - BENCH + h) * lift;
  out.push(...(lift > 0
    ? tiltedCup(lipX, lipY, w * (1 - 0.3 * lift), h * (1 - 0.3 * lift), 0.87 * lift, 1 - move * 0.96, fill)
    : cup(cx, BENCH, w, h, full * (1 - move * 0.96), fill, q, Math.round(count * melt * (1 - move)), t, 5)));
  // hạt rơi từ thuyền vào cốc
  if (pour > 0 && pour < 1) for (let i = 0; i < 11; i++) {
    const u = (t * 1.3 + i / 11) % 1;
    const [x, y] = [146 + (cx - 146) * u, PAN - 30 - 190 * u * (1 - u) + (BENCH - PAN - 20) * u * u];
    if (q.liquid) out.push({t: 'circle', cx: x, cy: y, r: 3.4, fill: liquidOf(q, 1)});
    else out.push(...crystals(x, y, 1, solidCol, 1));
  }
  // phần chưa tan nằm đáy, gồm cả phần quá độ tan
  const left = p.m > 0 ? clamp(1 - melt * (1 - r.du / p.m)) * pour * (r.du > 0.005 ? 1 : 1 - move) : 0;
  if (!q.liquid && left > 0.02) out.push(...crystals(cx, BENCH - 14, pileH(p.m) * Math.sqrt(left), solidOf(q), Math.round(8 + 26 * left)));
  if (t > 1.6 && t < 5) {
    const sx = cx + Math.sin(t * 7) * 30;
    out.push(ln(sx + 26, BENCH - h - 40, sx, BENCH - 24, {stroke: '#7E9FC0', w: 8, o: 0.85}), ln(sx + 25, BENCH - h - 38, sx + 1, BENCH - 26, {stroke: '#FFFFFF', w: 2.5}), {t: 'circle', cx: sx, cy: BENCH - 24, r: 5, fill: '#B7CDE2', stroke: GLASS, w: 1});
    out.push({t: 'path', d: oval(cx, BENCH - 9 - (h - 20) * full, 30, 4), stroke: '#FFFFFF', w: 1.6, o: 0.8, dash: `14 8`});
  }
  out.push(txt(cx, 372, s.mode === 'tan' ? `${sig4(p.w)} g nước` : 'hòa tan trong ít nước', {size: 13}));
  if (r.du > 0.005 && melt > 0.9 && !dm) out.push(txt(cx, BENCH - h - 16, 'quá độ tan: phần dư đọng đáy', {size: 13, bold: true, fill: C.red}));
  if (dm) {
    const surface = BENCH - fillH(clamp(move * 0.55 + top * 0.45)) * k;
    out.push(...flask(fx, BENCH, p.V, move * 0.55 + top * 0.45, fill, q, Math.round(count * move), t, `${sig4(p.V)} mL`, t < 7.8));
    if (move > 0 && move < 1) out.push(...stream(lipX, lipY, fx, surface, fill, t));
    if (top > 0 && top < 1) out.push(...washBottle(fx - 86, BENCH - NECK * k + 118, 1), ...stream(fx - 28, BENCH - NECK * k - 26, fx, surface, CHEM_COLOR.water, t));
    out.push(txt(fx, 372, 'bình định mức', {size: 13, bold: true}));
    if (r.du > 0.005 && t > 5) out.push(txt(cx, BENCH - h - 16, 'còn chất rắn chưa tan', {size: 13, bold: true, fill: C.red}));
  }
  const ins = inputsOf(p, s);
  out.push(...tiles([
    [r.du > 0.005 ? 'chất đã tan' : 'chất tan', num(r.mct, 'g', near(r.mct ?? 0, p.m) ? [] : ins.m, 'cần M')],
    dm ? ['thể tích dung dịch', `${sig4(p.V)} mL`] : ['khối lượng dung dịch', num(r.mdd, 'g', ins.m)],
    dm ? ['nồng độ mol', num(r.cm, 'mol/L', [], 'cần M')] : ['nồng độ phần trăm', num(r.cp, '%')],
  ], dm ? ['→', '→'] : ['→', '→']));
  return out;
}

function dilutionScene(p: P, t: number, s: S): Shape[] {
  const q = soluteOf(s);
  const r = solve(p, s);
  const pt = s.mode === 'loangPt';
  // acid (chất lỏng): nước vào bình trước, rồi mới cho acid vào từ từ
  const acid = !!q.liquid && s.chat !== 'NH3';
  const [c1, v1, v2] = pt ? [p.a1, p.m1, Math.max(p.m1, p.m2)] : [p.c1, p.v1, Math.max(p.v1, p.v2)];
  const c2 = (c1 * v1) / v2;
  const k = pt ? kPt : kCm;
  const frac = clamp(v1 / v2, 0.04, 1);
  const [t0, t1, t2, t3, t4] = acid ? [1.8, 2.6, 3.4, 5.2, 5.4] : [0.3, 1.6, 3, 4.4, 4.6];
  const draw = stage(t, t0, t1);
  const go = stage(t, t1, t2);
  const drain = stage(t, t2, t3);
  const water = stage(t, t4, 7.6);
  const before = acid ? Math.min(0.45, Math.max(0, 1 - frac)) * stage(t, 0, t0) : 0;
  const f = before + drain * frac + water * (1 - frac - before);
  const inside = drain > 0 ? (c1 * drain * frac) / Math.max(f, 1e-6) : 0;
  const n = dotCount(r.n ?? (c1 * v1) / 10000);
  const fx = 292;
  const k0 = flaskK(pt ? p.m2 : p.v2);
  const mouth = BENCH - NECK * k0;
  const src = liquidOf(q, k(c1));
  const unit = pt ? 'g' : 'mL';
  const cu = pt ? '%' : 'M';
  const out: Shape[] = [...bottle(70, BENCH, src, q.f, 'dung dịch gốc', t < t2)];
  out.push(...flask(fx, BENCH, v2, f, liquidOf(q, k(inside)), q, Math.round(n * drain), t, `${sig4(v2)} ${unit}`, t < 7.6, true));
  const pouring = (water > 0 && water < 1) || (before > 0 && t < t0);
  out.push(...(pouring ? washBottle(fx + 96, mouth + 118) : washBottle(486, BENCH)));
  const size = 0.35 + 0.65 * Math.sqrt(clamp(v1 / (pt ? 2000 : 500)));
  // vạch lượng hút: vật cầm, đứng yên cạnh chai
  const mark = BENCH - 190 * size;
  out.push(ln(146, BENCH - 190, 146, BENCH, {stroke: '#B9B1A0', w: 4}), ln(146, mark, 146, BENCH, {stroke: C.blue, w: 4}), {t: 'poly', pts: [[138, mark - 6], [150, mark], [138, mark + 6]], fill: C.ink, close: true}, txt(146, mark - 12, `${pt ? 'm₁' : 'V₁'} = ${sig4(v1)} ${unit}`, {size: 13, bold: true}));
  // pipette: hút ở chai, đưa sang cổ bình, xả
  if (water <= 0) {
    const px = 70 + (fx - 70) * go;
    // đầu pipette ngập dưới mặt dung dịch nhưng trên nhãn chai
    const rest = BENCH - 83;
    const tip = Math.max(174, rest + (mouth + 90 - rest) * go - 60 * Math.sin(Math.PI * go));
    const load = draw * (1 - drain);
    out.push(...pipette(px, tip, load * size, src), ...dots(q, Math.round(n * load * 0.6), 3, (u, v) => [px - 9 + u * 18, tip - 56 - v * 30], t));
    if (drain > 0 && drain < 1) out.push(...stream(px, tip + 2, fx, BENCH - fillH(clamp(f)) * k0, src, t));
  }
  if (pouring) out.push(...stream(fx + 38, mouth - 26, fx, BENCH - fillH(clamp(f)) * k0, CHEM_COLOR.water, t));
  out.push(txt(70, 372, `${sig4(c1)}${pt ? '%' : ' M'}`, {size: 13, bold: true}), txt(fx, 372, 'bình định mức', {size: 13, bold: true}));
  if ((pt ? p.m2 : p.v2) < v1) out.push(txt(fx, 40, 'lượng sau pha phải lớn hơn lượng đem hút', {size: 13, bold: true, fill: C.red}));
  if (acid) out.push(txt(280, 447, 'Rót acid đặc vào nước, không làm ngược lại.', {size: 13, bold: true, fill: C.red}));
  out.push(...tiles([
    ['lượng đem hút', `${sig4(c1)} ${cu} · ${sig4(v1)} ${unit}`],
    ['nước thêm vào', num(r.water, unit, [p.v1, v2])],
    ['sau pha loãng', `${num(c2, cu)} · ${sig4(v2)} ${unit}`],
  ], ['+', '→']));
  return out;
}

function mixScene(p: P, t: number, s: S): Shape[] {
  const q = soluteOf(s);
  const pt = s.mode === 'tronPt';
  const [c1, v1, c2, v2] = pt ? [p.a1, p.m1, p.a2, p.mb] : [p.c1, p.v1, p.c2, p.vb];
  const k = pt ? kPt : kCm;
  const max = pt ? 2000 : 1000;
  const unit = pt ? 'g' : 'mL';
  const cu = pt ? '%' : 'M';
  const pour = stage(t, 1, 5);
  const c = (c1 * v1 + c2 * v2) / (v1 + v2);
  const count = (ci: number, vi: number) => dotCount((ci * vi) / (pt ? 4000 : 1000));
  const [n1, n2] = [count(c1, v1), count(c2, v2)];
  const level = (v: number) => 0.14 + 0.72 * clamp(v / max);
  const mx = 280;
  const total = 0.12 + 0.74 * clamp((v1 + v2) / (2 * max));
  const out: Shape[] = [...cup(mx, BENCH, 180, 180, total * pour, liquidOf(q, k(c)), q, Math.round((n1 + n2) * pour), t, 21)];
  for (const [cx, ci, vi, ni, seed, key] of [[82, c1, v1, n1, 31, '1'], [478, c2, v2, n2, 41, '2']] as const) {
    // giá gỗ đỡ cốc cao hơn cốc hứng
    out.push(...groundShadow(cx, BENCH + 2, 52, 6), {t: 'rect', x: cx - 9, y: 196, w: 18, h: BENCH - 196, fill: '#A87B48', grad: ['#7A5530', '#D3A770', '#7A5530'], gdir: 'h'}, {t: 'rect', x: cx - 38, y: BENCH - 10, w: 76, h: 10, rx: 3, fill: '#A87B48', grad: ['#C99A62', '#8A6236']}, {t: 'rect', x: cx - 62, y: 188, w: 124, h: 11, rx: 3, fill: '#B98952', grad: ['#DDB27C', '#8A6236']});
    out.push(...cup(cx, 188, 100, 132, level(vi) * (1 - pour), liquidOf(q, k(ci)), q, Math.round(ni * (1 - pour)), t, seed));
    // vạch lượng đã đong
    const y = 188 - 9 - 112 * level(vi);
    const side = cx < mx ? -1 : 1;
    const ex = cx + side * 56;
    out.push({t: 'poly', pts: [[ex + side * 7, y - 6], [ex - side * 3, y], [ex + side * 7, y + 6]], fill: C.ink, close: true});
    out.push(txt(cx, 28, `${sig4(ci)} ${cu}`, {size: 17, bold: true}), txt(cx, 46, `${sig4(vi)} ${unit}`, {size: 13}), txt(cx, 372, `cốc ${key}: ${q.f}`, {size: 13, bold: true}));
  }
  if (pour > 0 && pour < 1) {
    const surface = BENCH - 9 - 160 * total * pour;
    out.push(...stream(134, 58, mx - 40, surface, liquidOf(q, k(c1)), t), ...stream(426, 58, mx + 40, surface, liquidOf(q, k(c2)), t));
  }
  out.push(txt(mx, 372, 'cốc hứng', {size: 13, bold: true}));
  out.push(...tiles([
    ['cốc 1', `${sig4(c1)} ${cu} · ${sig4(v1)} ${unit}`],
    ['cốc 2', `${sig4(c2)} ${cu} · ${sig4(v2)} ${unit}`],
    ['sau khi trộn', `${num(c, cu, inputsOf(p, s)[pt ? 'cp' : 'cm'])} · ${num(v1 + v2, unit, [v1, v2])}`],
  ], ['+', '→']));
  return out;
}

/** kính lúp: cùng một thể tích nhỏ, nhiều hạt hơn = đặc hơn; hai nét đứt chỉ giọt được lấy từ đâu */
const LENS: Record<string, [number, number, number, number, number]> = {tan: [470, 150, 68, 330, 300], dm: [140, 100, 50, 250, 312], loang: [478, 92, 58, 320, 300], tron: [280, 58, 44, 280, 320]};
function lens(p: P, t: number, s: S): Shape[] {
  const q = soluteOf(s);
  const r = solve(p, s);
  const [cx, cy, rad, sx, sy] = LENS[s.mode.replace('Pt', '')];
  const pt = s.mode.endsWith('Pt');
  const k = pt || r.cm === null ? clamp((r.cp ?? (100 * (r.mct ?? 0)) / Math.max(1, r.V ?? 100)) / 40) : clamp(r.cm / 4);
  const done = stage(t, 4, 7.6);
  // định mức: cốc đã rót hết sang bình, không có chỗ cố định để chỉ
  const linked = done > 0 && s.mode !== 'dm';
  const glass = lensFrame(cx, cy, rad, 'phóng to một giọt');
  const ang = Math.atan2(sy - cy, sx - cx);
  return [
    ...(linked ? [-0.8, 0.8].map((d) => ln(sx, sy, cx + rad * Math.cos(ang + d), cy + rad * Math.sin(ang + d), {stroke: '#8A8478', w: 1, dash: '3 4'})) : []),
    ...(linked ? [{t: 'circle', cx: sx, cy: sy, r: 6, stroke: C.ink, w: 1.4} as Shape] : []),
    ...glass.back,
    {t: 'circle', cx, cy, r: rad - 1, fill: liquidOf(q, (pt ? kPt(r.cp ?? 0) : kCm(r.cm ?? 0)) * done), o: 0.55},
    ...dots(q, Math.round((k > 0 ? 3 + 57 * k : 0) * done), 51, (u, v) => { const a = u * Math.PI * 2; const d = Math.sqrt(v) * (rad - 8); return [cx + d * Math.cos(a), cy + d * Math.sin(a)]; }, t),
    ...glass.front,
  ];
}

function draw(p: P, t: number, s: S): Shape[] {
  const body = DIS.includes(s.mode) ? dissolveScene(p, t, s) : s.mode.startsWith('loang') ? dilutionScene(p, t, s) : mixScene(p, t, s);
  const out: Shape[] = [...bench(), ...body, ...lens(p, t, s)];
  // vật cầm của cảnh đang hiện
  for (const [x, y] of Object.values(gripAt(p, s) as Record<string, [number, number]>)) out.push(gripMark(x, y));
  return out;
}

/** chỗ các vật cầm (đứng yên theo thời gian để đặt tay được) */
function gripAt(p: P, s: S): Partial<Record<string, [number, number]>> {
  if (DIS.includes(s.mode)) {
    const solid: [number, number] = [96, PAN - 8 - pileH(p.m)];
    if (s.mode === 'dm') return {m: solid, V: [462, BENCH - MARK * flaskK(p.V)]};
    return {m: solid, w: [286 + 78, BENCH - 9 - 176 * (0.2 + 0.62 * clamp(p.w / 1000))]};
  }
  if (s.mode.startsWith('loang')) {
    const pt = s.mode === 'loangPt';
    const y = (v: number) => BENCH - 190 * (0.35 + 0.65 * Math.sqrt(clamp(v / (pt ? 2000 : 500))));
    const mark: [number, number] = [292, BENCH - MARK * flaskK(pt ? p.m2 : p.v2)];
    return pt ? {m1: [146, y(p.m1)], m2: mark} : {v1: [146, y(p.v1)], v2: mark};
  }
  const pt = s.mode === 'tronPt';
  const y = (v: number) => 188 - 9 - 112 * (0.14 + 0.72 * clamp(v / (pt ? 2000 : 1000)));
  return pt ? {m1: [26, y(p.m1)], mb: [534, y(p.mb)]} : {v1: [26, y(p.v1)], vb: [534, y(p.vb)]};
}

function tell(p: P, t: number, s: S): string {
  const q = soluteOf(s);
  const r = solve(p, s);
  const hue = q.color ? ' Màu càng đậm thì dung dịch càng đặc.' : ' Dung dịch không màu, phải phóng to mới thấy các hạt chất tan.';
  if (DIS.includes(s.mode)) {
    if (t < 2) return `Chất ${q.name} vừa cân ${sig4(p.m)} g đang được cho vào cốc nước.`;
    if (t < 5) return `Đũa thủy tinh khuấy vòng trong cốc, chất rắn nhỏ dần, các hạt chất tan tỏa đều khắp nước.${hue}`;
    const rest = r.du > 0.005 ? ' Nước đã hòa tan hết mức có thể nên phần dư vẫn nằm ở đáy.' : ' Không còn chất rắn ở đáy.';
    return s.mode === 'dm' ? `Dung dịch được chuyển sang bình định mức rồi thêm nước tới vạch, thể tích cuối là ${sig4(p.V)} mL, đậy nút và lắc đều.${rest}` : `Cốc chứa dung dịch đồng nhất: khối lượng dung dịch gồm chất đã tan cộng nước.${rest}`;
  }
  if (s.mode.startsWith('loang')) {
    const spread = 'Số hạt chất tan giữ nguyên nhưng phải trải ra trong thể tích lớn hơn nên dung dịch loãng đi.';
    if (q.liquid && s.chat !== 'NH3') {
      if (t < 1.8) return 'Trước hết cho một phần nước cất vào bình định mức, chưa cho acid.';
      if (t < 5.4) return 'Pipette hút dung dịch acid rồi cho từ từ vào phần nước đã có trong bình: rót acid vào nước, không làm ngược lại.';
      if (t < 7.6) return `Thêm tiếp nước cất cho tới vạch. ${spread}`;
    } else {
      if (t < 3) return 'Pipette hút một lượng dung dịch gốc rồi đưa sang bình định mức.';
      if (t < 7.6) return `Nước cất được thêm dần vào bình. ${spread}`;
    }
    return `Nước đã tới vạch, đậy nút và lắc đều. Lượng chất tan đúng bằng lượng đã hút, còn thể tích lớn hơn nên nồng độ nhỏ hơn lúc đầu.${hue}`;
  }
  if (t < 1) return `Hai cốc chứa dung dịch ${q.name} có nồng độ khác nhau, chưa trộn.`;
  if (t < 5) return 'Hai cốc đang rót vào cốc lớn, các hạt chất tan của cả hai dồn chung một chỗ.';
  return 'Cốc lớn chứa toàn bộ chất tan của hai cốc trong tổng lượng dung dịch của cả hai, nên nồng độ mới nằm giữa hai nồng độ ban đầu.';
}

const when = (...m: string[]): [string, string[]] => ['mode', m];
export const HOA_SCENE3_PRESETS: Record<string, PresetSpec> = {
  CHEM_SOLUTION_MIX: {
    family: 'SCENE_LAB',
    engine: 'CHEMISTRY',
    title: 'Pha dung dịch và nồng độ',
    question: 'Trước khi thêm nước: em đoán số hạt chất tan và nồng độ thay đổi thế nào? Sau khi thử: ghi nồng độ trước và sau, rồi tính lượng chất tan ở hai lúc. Một bạn nói "pha loãng gấp đôi thì chất tan còn một nửa" — thí nghiệm nào của em bác bỏ?',
    keywords: /pha loang (?:dung dich|acid|axit)|pha che (?:mot )?dung dich|pha (?:mot )?dung dich|pha tron dung dich|nong do (?:phan tram|mol)|nong do (?:cua )?dung dich|dung dich va nong do|tron (?:hai )?dung dich cung chat/,
    examples: ['pha dung dịch và nồng độ', 'nồng độ phần trăm và nồng độ mol', 'pha loãng dung dịch'],
    data: {
      viewBox: [560, 450],
      grip: {
        key: 'm', name: 'lượng chất tan', when: when('tan', 'dm'), at: (p, s) => gripAt(p, s).m ?? null,
        alt: ([['w', 'lượng nước', ['tan']], ['V', 'vạch định mức', ['dm']], ['v1', 'lượng dung dịch đầu', ['loang', 'tron']], ['v2', 'vạch định mức', ['loang']], ['vb', 'cốc 2', ['tron']], ['m1', 'lượng dung dịch đầu', ['loangPt', 'tronPt']], ['m2', 'vạch sau pha', ['loangPt']], ['mb', 'cốc 2', ['tronPt']]] as const)
          .map(([key, name, m]) => ({key, name, when: when(...m), at: (p: P, s: S) => gripAt(p, s)[key] ?? null})),
      },
      choices: [
        {key: 'mode', label: 'Cách làm', value: 'tan', options: MODES},
        {key: 'chat', label: 'Chất tan', value: 'CuSO4', options: Object.entries(SOLUTES).map(([k, q]) => [k, k === 'X' ? 'Chất khác' : `${q.name} (${q.f})`] as [string, string])},
        {key: 'ngam', label: 'Tinh thể ngậm nước', value: '0', options: [['0', 'Chất khan'], ['2', '·2H₂O'], ['5', '·5H₂O'], ['7', '·7H₂O'], ['10', '·10H₂O']], when: when('tan', 'dm')},
      ],
      sliders: [
        {key: 'm', label: 'Khối lượng chất đem cân', unit: 'g', min: 0.5, max: 200, step: 0.5, value: 16, when: when('tan', 'dm')},
        {key: 'w', label: 'Khối lượng nước', unit: 'g', min: 10, max: 1000, step: 5, value: 100, when: when('tan')},
        {key: 'V', label: 'Thể tích định mức', unit: 'mL', min: 25, max: 2000, step: 25, value: 250, when: when('dm')},
        {key: 'c1', label: 'Nồng độ dung dịch đầu C₁', unit: 'mol/L', min: 0.05, max: 18, step: 0.05, value: 2, when: when('loang', 'tron')},
        {key: 'v1', label: 'Thể tích dung dịch đầu V₁', unit: 'mL', min: 5, max: 1000, step: 5, value: 100, when: when('loang', 'tron')},
        {key: 'v2', label: 'Thể tích sau pha V₂', unit: 'mL', min: 25, max: 2000, step: 25, value: 500, when: when('loang')},
        {key: 'c2', label: 'Nồng độ cốc 2', unit: 'mol/L', min: 0.05, max: 18, step: 0.05, value: 0.5, when: when('tron')},
        {key: 'vb', label: 'Thể tích cốc 2', unit: 'mL', min: 5, max: 1000, step: 5, value: 300, when: when('tron')},
        {key: 'a1', label: 'Nồng độ dung dịch đầu C%', unit: '%', min: 0.5, max: 98, step: 0.5, value: 20, when: when('loangPt', 'tronPt')},
        {key: 'm1', label: 'Khối lượng dung dịch đầu', unit: 'g', min: 10, max: 2000, step: 10, value: 200, when: when('loangPt', 'tronPt')},
        {key: 'm2', label: 'Khối lượng sau pha', unit: 'g', min: 20, max: 5000, step: 10, value: 500, when: when('loangPt')},
        {key: 'a2', label: 'Nồng độ cốc 2 C%', unit: '%', min: 0, max: 98, step: 0.5, value: 5, when: when('tronPt')},
        {key: 'mb', label: 'Khối lượng cốc 2', unit: 'g', min: 10, max: 2000, step: 10, value: 300, when: when('tronPt')},
        {key: 'S', label: 'Độ tan (g trong 100 g nước, 0 = theo bảng)', unit: 'g', min: 0, max: 250, step: 0.1, value: 0, when: when('tan', 'dm')},
        {key: 'D', label: 'Khối lượng riêng dung dịch D (0 = chưa biết)', unit: 'g/mL', min: 0, max: 2, step: 0.01, value: 0},
      ],
      time: {max: 8, autoplay: true, label: 'Tiến trình pha', unit: 's'},
      draw,
      tell,
      readouts: [
        {label: 'Khối lượng chất tan', value: (p, _t, s) => num(solve(p, s).mct, 'g', DIS.includes(s.mode) && near(solve(p, s).mct ?? 0, p.m) ? [] : inputsOf(p, s).m, 'cần M')},
        {label: 'Số mol chất tan', value: (p, _t, s) => num(solve(p, s).n, 'mol', [], 'cần M')},
        {label: 'Khối lượng dung dịch', value: (p, _t, s) => num(solve(p, s).mdd, 'g', inputsOf(p, s).m.filter((x) => s.mode !== 'loangPt' || x !== p.m2), 'cần D')},
        {label: 'Thể tích dung dịch', value: (p, _t, s) => num(solve(p, s).V, 'mL', s.mode === 'loang' ? [p.v1] : inputsOf(p, s).V, 'cần D')},
        {label: 'Nồng độ phần trăm C%', value: (p, _t, s) => num(solve(p, s).cp, '%', inputsOf(p, s).cp, 'cần D, M')},
        {label: 'Nồng độ mol', value: (p, _t, s) => num(solve(p, s).cm, 'mol/L', inputsOf(p, s).cm, 'cần D, M')},
        {label: 'Nước thêm vào', value: (p, _t, s) => num(solve(p, s).water, s.mode === 'loang' ? 'mL' : 'g', s.mode === 'loang' ? [p.v1, p.v2] : [p.m1, p.m2]), when: when('loang', 'loangPt')},
        {label: 'Độ tan', value: (p, _t, s) => num(p.S > 0 ? p.S : soluteOf(s).lim ?? null, 'g', [], 'chưa có số'), when: when('tan')},
        {label: 'Không tan, đọng đáy', value: (p, _t, s) => num(solve(p, s).du, 'g', [p.m]), when: when('tan', 'dm')},
      ],
      note: 'C% = m chất tan : m dung dịch · 100%. Nồng độ mol C = n : V (V của dung dịch, tính bằng lít). m dung dịch = D·V: thiếu khối lượng riêng D thì không đổi qua lại được. Pha loãng giữ nguyên lượng chất tan: C₁V₁ = C₂V₂. Trộn mà tính theo nồng độ mol thì coi thể tích cộng được. Độ tan ở 20 °C (bảng độ tan, sách giáo khoa Hóa học), g trong 100 g nước: NaCl 35,9; KCl 34; KNO₃ 31,6; CuSO₄ 20,5; KMnO₄ 6,4; Na₂CO₃ 21,5; NaHCO₃ 9,6; NaOH 109; saccharose 204.',
    },
  },
};
