/** Sơ đồ lai: khung Punnett mọi cỡ (1–3 gene), trội hoàn toàn hay không hoàn toàn, gene trên X, Y, Z, nhóm máu ABO, hai gene cùng quy định một tính trạng, allele gây chết. */
import {C, gripMark, ln, poly, shadeHex, txt} from '../presets/sceneKit';
import type {S, SceneData, Shape} from '../presets/types';
import {animal} from './geneArt';
import {ball, type XY} from './look';
import {CALC} from '../problem/veil';
import type {Fig} from './mech';
import {W} from './sceneMech';

/**
 * 'x': gene trên nhiễm sắc thể X (M = X mang allele trội, m = X mang allele lặn, Y); 'z': gene trên Z ở chim, bướm (M, m là Z, Y là W, con mái ZW);
 * 'y': gene trên Y (T = Y mang allele); 'sex': gene trên nhiễm sắc thể thường, trội ở nam, lặn ở nữ (AaXY); 'abo': P = Iᴬ, Q = Iᴮ, i; '' : đậu Hà Lan
 */
export type CrossMode = '' | 'x' | 'z' | 'y' | 'sex' | 'abo';
/** hai gene cùng quy định một tính trạng: lớp kiểu hình của A-B-, A-bb, aaB-, aabb */
export const RULES: Record<string, {name: string; map: [number, number, number, number]}> = {
  '9:7': {name: 'bổ sung, 9 : 7', map: [0, 1, 1, 1]}, '9:6:1': {name: 'bổ sung, 9 : 6 : 1', map: [0, 1, 1, 2]}, '9:3:3:1': {name: 'bổ sung, 9 : 3 : 3 : 1', map: [0, 1, 2, 3]},
  '12:3:1': {name: 'át chế trội, 12 : 3 : 1', map: [0, 0, 1, 2]}, '13:3': {name: 'át chế trội, 13 : 3', map: [0, 0, 1, 0]}, '9:3:4': {name: 'át chế lặn, 9 : 3 : 4', map: [0, 1, 2, 2]},
  '15:1': {name: 'chỉ cần một allele trội, 15 : 1', map: [0, 0, 0, 1]},
};
/** một tính trạng do hai gene: `vals` là các kiểu hình theo thứ tự lớp của quy luật */
export interface Pact {rule: string; noun: string; vals: string[]}
/** lớp chưa có tên trong đề (thầy cô đổi sang quy luật nhiều lớp hơn) */
const pactWord = (q: Pact, g: string) => {
  const k = RULES[q.rule].map[(g.includes('A') ? 0 : 2) + (g.includes('B') ? 0 : 1)];
  return `${q.noun} ${q.vals[k] ?? `kiểu ${k + 1}`}`;
};
/** tính trạng đề bài kể: bộ phận, giá trị trội (d), lặn (r), dạng trung gian (h) */
export interface Trait {noun: string; d: string; r: string; h?: string}
/** bộ tính trạng của phép lai: mỗi gene một cặp; `sick` là tên bệnh do allele lặn trên X ở người */
export interface Look {traits?: Trait[]; sick?: string; pact?: Pact; /** allele trội đồng hợp thì chết từ phôi */ dead?: boolean; /** chữ gọi con cái, con đực */ sexes?: [string, string]; /** con vật của đề, để vẽ đúng loài */ animal?: string; /** vẽ người nam (khi tính trạng không gắn giới tính) */ boy?: boolean}
const male = (g: string, mode: CrossMode) => (mode === 'z' ? !g.includes('Y') : /[YT]/.test(g));
/** mang kiểu hình trội: ở gene trội ở nam, lặn ở nữ thì nữ phải có đủ hai allele */
const dominant = (g: string, mode: CrossMode) => (mode === 'sex' ? (male(g, mode) ? g.includes('A') : g.startsWith('AA')) : mode === 'y' ? g.includes('T') : g.includes('M'));
const HEX = {yellow: '#E8BE3A', green: '#6FAE3F'};
/** hai chữ một gene; giao tử lấy mỗi gene một chữ, giữ cả giao tử trùng để khung đủ ô */
export const gametes = (g: string): string[] => (g.length ? [0, 1].flatMap((i) => gametes(g.slice(2)).map((r) => g[i] + r)) : ['']);
const own = (g: string) => [...new Set(gametes(g))];
const RANK = 'PQiMmABDabdXTY';
const join = (a: string, b: string) => [...a].map((x, i) => (RANK.indexOf(x) <= RANK.indexOf(b[i]) ? x + b[i] : b[i] + x)).join('');
const HALF = {AA: 'hoa đỏ', Aa: 'hoa hồng', aa: 'hoa trắng'} as Record<string, string>;
const has = (g: string, k: number) => g.includes('ABD'[k]);
const isHet = (g: string, k: number) => has(g, k) && g.includes('abd'[k]);
/** kiểu hình bằng lời */
export function word(g: string, mode: CrossMode = '', half = false, look: Look = {}): string {
  if (mode === 'abo') return `nhóm máu ${g.includes('P') ? (g.includes('Q') ? 'AB' : 'A') : g.includes('Q') ? 'B' : 'O'}`;
  if (look.pact) return pactWord(look.pact, g);
  const sex = male(g, mode);
  if (mode === 'sex' && look.traits) return `${(look.sexes ?? ['nữ', 'nam'])[sex ? 1 : 0]} ${dominant(g, mode) ? look.traits[0].d : look.traits[0].r}`;
  if (mode === 'y') return `${sex ? 'nam' : 'nữ'} ${dominant(g, mode) ? look.sick ?? 'có tật' : 'bình thường'}`;
  if (mode === 'x' && look.sick) return `${sex ? 'nam' : 'nữ'} ${g.includes('M') ? 'bình thường' : look.sick}`;
  if (mode && look.traits) return `${(look.sexes ?? (mode === 'z' ? ['mái', 'trống'] : ['cái', 'đực']))[sex ? 1 : 0]} ${look.traits[0].noun} ${dominant(g, mode) ? look.traits[0].d : look.traits[0].r}`;
  if (mode === 'z') return `${sex ? 'trống' : 'mái'} lông ${g.includes('M') ? 'vằn' : 'đen'}`;
  if (mode === 'x') return `${sex ? 'đực' : 'cái'} mắt ${g.includes('M') ? 'đỏ' : 'trắng'}`;
  if (look.traits) return look.traits.slice(0, g.length / 2).map((q, k) => `${q.noun} ${half && isHet(g, k) ? q.h ?? 'trung gian' : has(g, k) ? q.d : q.r}`).join(', ');
  if (half) return HALF[g];
  return [g.includes('A') ? 'vàng' : 'xanh', ...(g.length > 2 ? [g.includes('B') ? 'trơn' : 'nhăn'] : []), ...(g.length > 4 ? [g.includes('D') ? 'cao' : 'thấp'] : [])].join(', ');
}
export const offspring = (a: string, b: string, mode: CrossMode = '', half = false, look: Look = {}) => {
  const all = gametes(a).flatMap((x) => gametes(b).map((y) => join(x, y))).filter((g) => !(look.dead && g === 'AA'));
  const count = (f: (g: string) => string) => {
    const m = new Map<string, number>();
    all.forEach((g) => m.set(f(g), (m.get(f(g)) ?? 0) + 1));
    return [...m.entries()].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1));
  };
  const k = (v: [string, number][]) => {
    const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
    const d = v.reduce((s, q) => gcd(s, q[1]), 0) || 1;
    return v.map(([g, n]): [string, number] => [g, n / d]);
  };
  return {all, geno: k(count((g) => g)), pheno: k(count((g) => word(g, mode, half, look)))};
};

const wrinkled = (x: number, y: number, r: number, col: string): Shape[] => [
  poly(Array.from({length: 25}, (_, i): XY => {
    const a = (i * Math.PI) / 12;
    const k = r * (1 + 0.13 * Math.sin(a * 6));
    return [x + k * Math.cos(a), y + k * Math.sin(a)];
  }), {fill: col, grad: [shadeHex(col, 0.35), col, shadeHex(col, -0.35)], stroke: shadeHex(col, -0.5), w: 1.1, close: true}),
  ...[-0.4, 0.15, 0.5].map((k): Shape => ({t: 'path', d: `M${x - r * 0.55} ${y + r * k} q${r * 0.5} ${-r * 0.35} ${r * 1.05} 0`, stroke: shadeHex(col, -0.4), w: 1})),
];
export const flower = (x: number, y: number, r: number, col: string): Shape[] => [
  ...Array.from({length: 5}, (_, i): Shape => {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    return {t: 'circle', cx: x + 0.55 * r * Math.cos(a), cy: y + 0.55 * r * Math.sin(a), r: 0.5 * r, fill: col, grad: [shadeHex(col, 0.35), col], gdir: 'r', stroke: shadeHex(col, -0.25), w: 1};
  }), {t: 'circle', cx: x, cy: y, r: 0.28 * r, fill: '#F3C63A', stroke: '#B98A17', w: 0.8},
];
/** ruồi giấm nhìn từ trên: con đực bụng nhỏ, chót bụng đen */
const fly = (x: number, y: number, r: number, male: boolean, eye: string): Shape[] => {
  const b = male ? 0.62 : 0.78;
  return [
    ...[-1, 1].flatMap((d) => [-0.25, 0.05, 0.35].map((k) => ln(x + d * 0.2 * r, y + k * r, x + d * 0.85 * r, y + (k * 1.9 - 0.05) * r, {stroke: '#6E5640', w: Math.max(0.8, r * 0.05)}))),
    {t: 'path', d: `M${x - 0.27 * r} ${y - 0.05 * r} Q${x - 0.36 * r} ${y + b * r} ${x} ${y + (b + 0.12) * r} Q${x + 0.36 * r} ${y + b * r} ${x + 0.27 * r} ${y - 0.05 * r} Z`, fill: '#D9A85C', grad: ['#EBC98A', '#B9803A'], stroke: '#7A5324', w: 0.9},
    ...[0.2, 0.4].map((k) => ln(x - 0.25 * r, y + k * r, x + 0.25 * r, y + k * r, {stroke: '#7A5324', w: Math.max(0.8, r * 0.06)})),
    ...(male ? [{t: 'path', d: `M${x - 0.22 * r} ${y + 0.5 * r} Q${x} ${y + 0.44 * r} ${x + 0.22 * r} ${y + 0.5 * r} L${x} ${y + 0.74 * r} Z`, fill: '#3A2A18'} as Shape] : []),
    ...[-1, 1].map((d): Shape => ({t: 'path', d: `M${x + d * 0.1 * r} ${y - 0.2 * r} Q${x + d * 0.85 * r} ${y + 0.15 * r} ${x + d * 0.5 * r} ${y + 0.95 * r} Q${x + d * 0.12 * r} ${y + 0.6 * r} ${x + d * 0.1 * r} ${y - 0.2 * r} Z`, fill: '#DCE6EC', stroke: '#8FA3AE', w: 0.8, o: 0.7})),
    ...ball(x, y - 0.24 * r, 0.27 * r, '#B9803A'), ...ball(x, y - 0.58 * r, 0.2 * r, '#C99A56'),
    ...[-1, 1].map((d): Shape => ({t: 'circle', cx: x + d * 0.17 * r, cy: y - 0.62 * r, r: 0.12 * r, fill: eye, stroke: '#4A3520', w: 0.8})),
  ];
};
export const drop = (x: number, y: number, r: number, s: string): Shape[] => [
  {t: 'path', d: `M${x} ${y - 1.05 * r} C${x + 0.5 * r} ${y - 0.35 * r} ${x + 0.8 * r} ${y} ${x + 0.72 * r} ${y + 0.36 * r} A${0.74 * r} ${0.7 * r} 0 0 1 ${x - 0.72 * r} ${y + 0.36 * r} C${x - 0.8 * r} ${y} ${x - 0.5 * r} ${y - 0.35 * r} ${x} ${y - 1.05 * r} Z`, fill: '#C9302C', grad: ['#EE8A80', '#C9302C', '#8C1C1C'], stroke: '#6E1414', w: 1.1},
  ...(r < 14 ? [] : [txt(x, y + 0.52 * r, s, {size: 0.72 * r, bold: true, fill: '#FFFFFF', halo: false})]),
];
export const TINT: Record<string, string> = {'gạo đục': '#F6F1E4', 'gạo trong': '#C9DEE6', 'đỏ': '#C9302C', 'hồng': '#EE9AAE', 'trắng': '#FBF7EC', 'vàng': '#E8BE3A', 'xanh': '#6FAE3F', 'lục': '#6FAE3F', 'tím': '#7E57B2', 'đen': '#3A3532', 'nâu': '#8A5A33', 'xám': '#9AA0A6', 'cam': '#E98A2E', 'hung': '#B5622E', 'vằn': '#6B6F76'};
/** chữ cái viết lên trên X, Z, Y */
export const SUP: Record<string, string> = {a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', m: 'ᵐ', n: 'ⁿ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', v: 'ᵛ', w: 'ʷ', A: 'ᴬ', B: 'ᴮ', D: 'ᴰ', E: 'ᴱ', G: 'ᴳ', H: 'ᴴ', M: 'ᴹ', N: 'ᴺ', P: 'ᴾ', R: 'ᴿ', T: 'ᵀ', V: 'ⱽ', W: 'ᵂ'};
/** người: nam thân vuông, nữ thân váy như kí hiệu phả hệ; mắc bệnh thì áo sậm */
export const person = (x: number, y: number, r: number, male: boolean, sick: boolean, bald = false): Shape[] => {
  const cloth = sick ? '#B4472E' : '#7FB3A6';
  const k = 0.62 * r;
  return [
    {t: 'path', d: male ? `M${x - k} ${y + r} V${y + 0.1 * r} Q${x - k} ${y - 0.12 * r} ${x - 0.3 * r} ${y - 0.14 * r} H${x + 0.3 * r} Q${x + k} ${y - 0.12 * r} ${x + k} ${y + 0.1 * r} V${y + r} Z` : `M${x - 0.85 * r} ${y + r} L${x - 0.32 * r} ${y - 0.12 * r} H${x + 0.32 * r} L${x + 0.85 * r} ${y + r} Z`, fill: cloth, grad: [shadeHex(cloth, 0.3), cloth, shadeHex(cloth, -0.25)], stroke: shadeHex(cloth, -0.45), w: 1},
    ...(male ? [] : [{t: 'path', d: `M${x - 0.42 * r} ${y - 0.1 * r} Q${x - 0.62 * r} ${y - 1.12 * r} ${x} ${y - 1.08 * r} Q${x + 0.62 * r} ${y - 1.12 * r} ${x + 0.42 * r} ${y - 0.1 * r} Z`, fill: '#3B2A20'} as Shape]),
    ...ball(x, y - 0.52 * r, 0.38 * r, '#E8B98C'),
    ...(bald ? [-1, 1].map((d): Shape => ({t: 'path', d: `M${x + d * 0.38 * r} ${y - 0.34 * r} q${d * 0.08 * r} ${-0.2 * r} ${-d * 0.06 * r} ${-0.36 * r} q${-d * 0.05 * r} ${0.2 * r} ${d * 0.06 * r} ${0.36 * r} Z`, fill: '#3B2A20'}))
      : [{t: 'path', d: `M${x - 0.38 * r} ${y - 0.56 * r} Q${x - 0.34 * r} ${y - 1.02 * r} ${x} ${y - 0.98 * r} Q${x + 0.34 * r} ${y - 1.02 * r} ${x + 0.38 * r} ${y - 0.56 * r} Q${x} ${y - 0.86 * r} ${x - 0.38 * r} ${y - 0.56 * r} Z`, fill: '#3B2A20'} as Shape]),
  ];
};
/** cá thể theo tính trạng của đề: thân cao thấp, hoa, quả, hạt; bộ phận khác của con vật vẽ một mẫu màu, mẫu dạng */
function likeSaid(x: number, y: number, r: number, g: string, half: boolean, traits: Trait[], kind?: string, sex = false): Shape[] {
  const val = (test: (q: Trait) => boolean) => {
    const k = traits.findIndex(test);
    return k < 0 || 2 * k >= g.length ? undefined : half && isHet(g, k) ? traits[k].h ?? 'trung gian' : has(g, k) ? traits[k].d : traits[k].r;
  };
  const tint = (noun: string) => val((q) => q.noun === noun && (q.d in TINT || q.r in TINT));
  const form = (noun: string) => val((q) => q.noun === noun && !(q.d in TINT) && !(q.r in TINT));
  const tall = val((q) => q.noun === 'thân' && /cao|thấp|lùn/.test(q.d + q.r));
  const [bloom, fruit, seed] = ['hoa', 'quả', 'hạt'].map((n) => ({c: tint(n), f: form(n), on: traits.slice(0, g.length / 2).some((q) => q.noun === n)}));
  const part = (px: number, py: number, k: number): Shape[] => {
    if (bloom.on) return flower(px, py, k, TINT[bloom.c ?? ''] ?? '#C9A7DC');
    if (fruit.on) {
      const col = TINT[fruit.c ?? ''] ?? '#D2552F';
      const [w, h] = fruit.f === 'dài' ? [0.55, 1.05] : fruit.f === 'bầu dục' ? [0.68, 0.98] : fruit.f === 'dẹt' ? [1.05, 0.62] : [0.85, 0.85];
      return [{t: 'path', d: `M${px - w * k} ${py} A${w * k} ${h * k} 0 1 1 ${px + w * k} ${py} A${w * k} ${h * k} 0 1 1 ${px - w * k} ${py} Z`, fill: col, grad: [shadeHex(col, 0.4), col, shadeHex(col, -0.35)], gdir: 'r', stroke: shadeHex(col, -0.45), w: 1}, {t: 'path', d: `M${px} ${py - h * k} q${0.1 * k} ${-0.25 * k} ${0.35 * k} ${-0.3 * k}`, stroke: '#4C8230', w: Math.max(1, 0.12 * k)}];
    }
    if (seed.on) {
      const col = TINT[seed.c ?? ''] ?? HEX.yellow;
      if (seed.f === 'nhăn') return wrinkled(px, py, k, col);
      if (seed.f === 'dài') return [{t: 'path', d: `M${px - k} ${py} Q${px} ${py - 0.75 * k} ${px + k} ${py} Q${px} ${py + 0.75 * k} ${px - k} ${py} Z`, fill: col, grad: [shadeHex(col, 0.35), col, shadeHex(col, -0.3)], stroke: shadeHex(col, -0.45), w: 1}];
      return ball(px, py, k, col);
    }
    return [];
  };
  if (tall) {
    const base = y + 1.1 * r;
    const top = base - (tall === 'cao' ? 2.05 : tall === 'trung gian' ? 1.55 : 1.05) * r;
    const leaf = (ly: number, d: number): Shape => ({t: 'path', d: `M${x} ${ly} q${d * 0.3 * r} ${-0.45 * r} ${d * 0.8 * r} ${-0.2 * r} q${-d * 0.25 * r} ${0.45 * r} ${-d * 0.8 * r} ${0.2 * r} Z`, fill: '#6FAE3F', grad: ['#9CCB72', '#4C8230'], stroke: '#3C6A26', w: 0.7});
    return [{t: 'path', d: `M${x - 0.55 * r} ${base} q${0.55 * r} ${-0.22 * r} ${1.1 * r} 0 Z`, fill: '#8E6A45'}, ln(x, base, x, top, {stroke: '#4C8230', w: Math.max(1.4, 0.13 * r)}), leaf(base - 0.35 * r, -1), leaf(base - 0.55 * r, 1), ...(tall === 'cao' ? [leaf(base - 1.1 * r, -1), leaf(base - 1.3 * r, 1)] : []), ...(bloom.on || fruit.on || seed.on ? part(x, top, 0.5 * r) : [leaf(top + 0.1 * r, -1), leaf(top + 0.1 * r, 1)])];
  }
  if (bloom.on || fruit.on || seed.on) return part(x, y, r);
  // lông, cánh, tóc, mắt…: đĩa màu của tính trạng, kèm nét dạng (cong, thẳng, dài, ngắn)
  const vals = traits.slice(0, g.length / 2).map((q, k) => (half && isHet(g, k) ? q.h ?? 'trung gian' : has(g, k) ? q.d : q.r));
  // tính trạng không có màu riêng: hai sắc khác nhau để phân biệt trội, lặn
  const col = TINT[vals.find((v) => v in TINT) ?? ''] ?? (has(g, 0) ? '#D8C3A0' : '#8FB0CC');
  const shape = vals.find((v) => !(v in TINT));
  const beast = animal(kind, x, y, r * 1.1, col, {male: sex, scales: !vals.includes('không vảy'), bars: vals.includes('vằn'), tail: shape, horn: traits.some((q) => q.noun === 'sừng') || vals.includes('có sừng')});
  if (beast) return beast;
  const dark = shadeHex(col, col === TINT['đen'] ? 0.5 : -0.5);
  const len = /ngắn|cụt/.test(shape ?? '') ? 0.35 : 0.75;
  return [...ball(x, y, r, col), ...(shape ? [-0.35, 0, 0.35].map((d): Shape => ({t: 'path', d: /xoăn|quăn|cong/.test(shape) ? `M${x + d * r} ${y - len * r * 0.9} q${0.3 * r} ${0.25 * r} 0 ${0.5 * r} q${-0.3 * r} ${0.25 * r} 0 ${0.5 * r}` : `M${x + d * r} ${y - len * r} V${y + len * r}`, stroke: dark, w: Math.max(1.2, 0.1 * r)})) : [])];
}
/** hình một cá thể con */
export function art(x: number, y: number, r: number, g: string, mode: CrossMode, half: boolean, look: Look = {}): Shape[] {
  if (look.pact) return likeSaid(x, y, r, 'AA', false, [{noun: look.pact.noun, d: pactWord(look.pact, g).slice(look.pact.noun.length + 1), r: '-'}], look.animal);
  if (mode === 'sex') {
    const on = dominant(g, mode);
    if (!look.animal) return person(x, y, r, male(g, mode), false, on && male(g, mode));
    return likeSaid(x, y, r, 'AA', false, [{noun: '', d: on ? look.traits![0].d : look.traits![0].r, r: '-'}], look.animal, male(g, mode));
  }
  if (!mode && look.traits?.[0].noun === 'người') return person(x, y, r, !!look.boy, g.includes('A') === (look.traits[0].r === 'bình thường'));
  if (mode === 'y') return person(x, y, r, male(g, mode), dominant(g, mode));
  if (mode === 'x' && look.sick) return person(x, y, r, g.includes('Y'), !g.includes('M'));
  if (mode && mode !== 'abo' && look.traits && !(mode === 'x' && !look.animal && look.traits[0].noun === 'mắt')) return likeSaid(x, y, r, dominant(g, mode) ? 'AA' : 'aa', false, look.traits, look.animal, male(g, mode));
  if (mode === 'z') return animal('gà', x, y, r * 1.1, dominant(g, mode) ? TINT['vằn'] : TINT['đen'], {male: male(g, mode), bars: dominant(g, mode)})!;
  if (mode === 'x' && look.traits) return fly(x, y, r * 1.15, g.includes('Y'), TINT[dominant(g, mode) ? look.traits[0].d : look.traits[0].r] ?? '#C9302C');
  if (!mode && look.traits) return likeSaid(x, y, r, g, half, look.traits, look.animal);
  if (mode === 'abo') return drop(x, y, r, word(g, mode).slice(9));
  if (mode === 'x') return fly(x, y, r * 1.15, g.includes('Y'), g.includes('M') ? '#C9302C' : '#FBF7EC');
  if (half) return flower(x, y, r, {AA: '#C9302C', Aa: '#EE9AAE', aa: '#FBF7EC'}[g]!);
  const col = g.includes('A') ? HEX.yellow : HEX.green;
  const seed = g.length < 4 || g.includes('B') ? ball(x, y, r, col) : wrinkled(x, y, r, col);
  if (g.length < 6) return seed;
  // gene thứ ba: cây cao hay thấp mọc từ hạt
  const h = g.includes('D') ? 1.9 : 0.9;
  return [{t: 'path', d: `M${x} ${y - 0.8 * r} q${-0.2 * r} ${-0.5 * h * r} 0 ${-h * r}`, stroke: '#4C8230', w: Math.max(1.2, 0.2 * r)}, ...[-1, 1].map((d): Shape => ({t: 'path', d: `M${x} ${y - (0.8 + h) * r} q${d * 0.3 * r} ${-0.6 * r} ${d * 0.9 * r} ${-0.3 * r} q${-d * 0.3 * r} ${0.6 * r} ${-d * 0.9 * r} ${0.3 * r} Z`, fill: '#6FAE3F', stroke: '#3C6A26', w: 0.7})), ...seed];
}
/** cây đậu mang quả mở cho thấy hạt */
const ZONE = ['#FDF3CF', '#DCE8FA', '#E3F0D3', '#F9DCE6'];
const plant = (x: number, y: number, g: string, sway: number): Shape[] => {
  const s = sway * 3;
  const tall = g.length < 6 || g.includes('D') ? 1 : 0.62;
  const leaf = (lx: number, ly: number, d: 1 | -1): Shape => ({t: 'path', d: `M${lx} ${ly} q${d * 12} -15 ${d * 30} -9 q${-d * 8} 17 ${-d * 30} 9 Z`, fill: '#5E9A3C', grad: ['#9CCB72', '#4C8230'], stroke: '#3C6A26', w: 0.9});
  const top = y - 96 * tall;
  const pod = y - 40 * tall;
  return [
    {t: 'path', d: `M${x - 34} ${y} l6 26 h56 l6 -26 Z`, fill: '#B8734F', grad: ['#D9966F', '#8E5236'], stroke: '#6E3E28', w: 1.1},
    {t: 'path', d: `M${x} ${y} Q${x - 6} ${pod} ${x + s} ${top}`, stroke: '#4C8230', w: 4.2},
    leaf(x - 1, y - 18 * tall, -1), leaf(x - 2, y - 58 * tall, -1), leaf(x + s * 0.7, y - 76 * tall, 1),
    {t: 'path', d: `M${x + s} ${top} c-15 -13 -8 -26 0 -21 c8 -5 15 8 0 21`, fill: '#F4EEF8', stroke: '#A58CC0', w: 1.1},
    {t: 'path', d: `M${x - 28} ${pod} q36 -21 74 0 q-36 21 -74 0 Z`, fill: '#8DBB5C', grad: ['#B9D98C', '#7FAE4E'], stroke: '#4C8230', w: 1.3},
    ...[-2, -1, 0, 1, 2].flatMap((i) => art(x + 8 + i * 13, pod, 6.4, g.slice(0, 4), '', false)),
  ];
};
const rng = (seed: number) => {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
const pairs = (big: string): string[] => [big + big, big + big.toLowerCase(), big.toLowerCase() + big.toLowerCase()];

/** các thẻ kiểu gene chọn được của mẹ, bố và thẻ đang đặt sẵn */
export function crossCards(fig: Fig): {p1: string[]; p2: string[]; d1: string; d2: string} {
  const mode = (fig.mode ?? '') as CrossMode;
  const genes = mode ? 1 : ((fig.genes as number) ?? 1);
  const ownPick = (fig.pick ?? {}) as S;
  const every = genes === 1 ? pairs('A') : pairs('A').flatMap((a) => pairs('B').flatMap((b) => (genes === 3 ? pairs('D').map((d) => a + b + d) : [a + b])));
  // ba gene có 27 kiểu: chỉ đưa ra những kiểu hay gặp và kiểu đọc được trên hình
  const pick = (v: string[], ...must: string[]) => [...new Set([...must.filter(Boolean), ...v])];
  const usual = genes === 3 ? ['AABBDD', 'AaBbDd', 'AaBbdd', 'aaBbDd', 'aabbdd'] : genes === 2 ? ['AABB', 'AaBb', 'Aabb', 'aaBb', 'aabb'] : every;
  const [first, second]: [string[], string[]] = mode === 'x' ? [['MM', 'Mm', 'mm'], ['MY', 'mY']] : mode === 'z' ? [['MY', 'mY'], ['MM', 'Mm', 'mm']] : mode === 'y' ? [['XX'], ['XT', 'XY']] : mode === 'sex' ? [['AAXX', 'AaXX', 'aaXX'], ['AAXY', 'AaXY', 'aaXY']] : fig.dead ? [['Aa', 'aa'], ['Aa', 'aa']] : mode === 'abo' ? [['PP', 'Pi', 'QQ', 'Qi', 'PQ', 'ii'], ['PP', 'Pi', 'QQ', 'Qi', 'PQ', 'ii']] : [usual, usual];
  const fall = (v: string[], i: number) => (mode === 'abo' ? ['Pi', 'Qi'][i] : mode || fig.dead ? (v.length > 2 ? v[1] : v[0]) : usual[1]);
  const [d1, d2] = [ownPick.p1 ?? fall(first, 0), ownPick.p2 ?? fall(second, 1)];
  return {p1: pick(first, d1), p2: pick(second, d2), d1, d2};
}

export function crossScene(fig: Fig): SceneData {
  // số đếm, tỉ lệ tính ra: mô hình dựng từ đề che luôn, kể cả khi trùng một số đề cho
  const n = (v: number) => (fig.calc ? CALC + v : `${v}`);
  const mode = (fig.mode ?? '') as CrossMode;
  const genes = mode ? 1 : ((fig.genes as number) ?? 1);
  const letters = (fig.letters as string[]) ?? ['A', 'B', 'D'];
  const cards = crossCards(fig);
  // đề kể đủ tính trạng cho mọi gene thì cảnh theo đề; thiếu thì giữ ví dụ đậu Hà Lan
  const told = (fig.traits as Trait[] | undefined)?.slice(0, genes);
  const pact = fig.pact as Pact | undefined;
  /** đồng hợp trội chết từ phôi: công tắc, để thử khi đời con là 2 : 1 */
  const mayDie = genes === 1 && !mode && !!(fig.dead || fig.maybe);
  const look: Look = {...(mode !== 'abo' && !pact && told?.length === genes ? {traits: told} : {}), ...((mode === 'x' || mode === 'y') && fig.sick ? {sick: fig.sick as string} : {}), ...(pact ? {pact} : {}), ...(fig.sexes ? {sexes: fig.sexes as [string, string]} : {}), ...(fig.animal ? {animal: fig.animal as string} : {})};
  /** thầy cô đổi thẻ quy luật thì kiểu hình đổi theo */
  const now = (s: S, p: Record<string, number>): Look => (pact ? {...look, pact: {...pact, rule: s.rule ?? pact.rule}} : mayDie ? {...look, dead: p.dead === 1} : look);
  /** số con mỗi loại đề cho: đánh dấu cạnh thanh của mô hình để đối chiếu */
  const seen = (fig.seen as {v: string[]; n: number}[] | undefined) ?? [];
  const seenAll = seen.reduce((a, q) => a + q.n, 0);
  const seenOf = (w: string) => seen.find((q) => q.v.every((v) => new RegExp(`(?<!\\p{L})${v}(?!\\p{L})`, 'u').test(w)))?.n;
  /** chữ hiện lên hình: dùng đúng chữ cái đã viết trên bảng */
  const [up, low] = [SUP[letters[0]] ?? 'ᴬ', SUP[letters[0].toLowerCase()] ?? 'ᵃ'];
  const show = (g: string) => [...g].map((c) => ({M: (mode === 'z' ? 'Z' : 'X') + up, m: (mode === 'z' ? 'Z' : 'X') + low, P: 'Iᴬ', Q: 'Iᴮ', T: `Y${low}`, X: 'X', Y: mode === 'z' ? 'W' : 'Y'})[c] ?? (mode && mode !== 'sex' ? c : (() => {
    const k = 'ABD'.indexOf(c.toUpperCase());
    return c === c.toUpperCase() ? letters[k] : letters[k].toLowerCase();
  })())).join('');
  const opt = (v: string[]) => v.map((g): [string, string] => [g, show(g)]);
  const slim = !!fig.slim || mode === 'y' || mode === 'sex';
  const list = (g: string) => (slim || genes === 3 ? own(g) : gametes(g));
  const [gx, gy, side] = genes === 3 ? [276, 58, 348] : [300, 62, 296];
  // tên kiểu hình dài: hai cột
  const wide = (!!look.traits && (genes === 2 || !!mode)) || !!pact || mode === 'y';
  const H = (genes === 3 ? 540 : wide ? 512 : 470) + (seen.length ? 26 : 0);
  const picks = (() => {
    const r = rng(20231);
    return Array.from({length: 200}, () => [r(), r()]);
  })();
  const upto = (t: number) => Math.min(200, Math.floor(t * 8));
  const isHalf = (p: Record<string, number>) => p.half === 1;
  const beasts = !!fig.animal || (!!mode && mode !== 'abo');
  const who = beasts || mode || (fig.traits && !(fig.traits as Trait[]).some((q) => /^(?:hoa|hạt|quả|thân|cây|lá)$/.test(q.noun))) ? ['mẹ', 'bố'] : ['cây mẹ', 'cây bố'];
  const plantish = pact ? /^(?:hoa|hạt|quả|thân|cây|lá)$/.test(pact.noun) : !look.traits || look.traits.some((q) => /^(?:hoa|hạt|quả|thân|cây|lá)$/.test(q.noun));
  const unit = beasts || mode ? 'con' : pact ? (pact.noun === 'hạt' ? 'hạt' : plantish ? 'cây' : 'con') : !look.traits || look.traits.every((q) => q.noun === 'hạt') ? 'hạt' : plantish ? 'cây' : 'con';
  /** số con mỗi kiểu hình sau `got` lần bốc giao tử */
  const count = (s: S, p: Record<string, number>, got: number) => {
    const half = isHalf(p);
    const [m, f] = [list(s.p1), list(s.p2)];
    const lk = now(s, p);
    const O = offspring(s.p1, s.p2, mode, half, lk);
    const tally = new Map(O.pheno.map(([w]) => [w, 0]));
    let born = 0;
    picks.slice(0, got).forEach(([a, b]) => {
      const g = join(m[Math.floor(a * m.length)], f[Math.floor(b * f.length)]);
      if (lk.dead && g === 'AA') return;
      born++;
      const w = word(g, mode, half, lk);
      tally.set(w, (tally.get(w) ?? 0) + 1);
    });
    return {O, tally, born};
  };
  return {
    viewBox: [W, H],
    choices: [{key: 'p1', label: `Kiểu gene ${who[0]}`, value: cards.d1, options: opt(cards.p1)}, {key: 'p2', label: `Kiểu gene ${who[1]}`, value: cards.d2, options: opt(cards.p2)}, ...(pact ? [{key: 'rule', label: 'Hai gene cùng quy định theo kiểu', value: pact.rule, options: Object.entries(RULES).map(([k, q]): [string, string] => [k, q.name])}] : [])],
    ...(mayDie ? {toggles: [{key: 'dead', label: 'Đồng hợp trội chết từ phôi', value: !!fig.dead}]} : genes === 1 && !mode ? {toggles: [{key: 'half', label: 'Trội không hoàn toàn', value: !!fig.half}]} : {}),
    time: {max: 25, autoplay: true, label: unit === 'hạt' ? 'Thu hoạch hạt' : unit === 'cây' ? 'Gieo đời con' : 'Sinh các con'},
    draw: (p, t, s) => {
      const half = isHalf(p);
      const [m, f] = [list(s.p1), list(s.p2)];
      const got = upto(t);
      const {O, tally, born} = count(s, p, got);
      const look = now(s, p);
      const dead = !!look.dead;
      const at = (k: number) => [Math.floor(picks[k][0] * m.length), Math.floor(picks[k][1] * f.length)];
      const last = got > 0 && got < 200 ? at(got - 1) : null;
      const [cx, cy] = [side / f.length, side / m.length];
      const c = Math.min(cx, cy);
      const r = Math.min(34, c * (genes === 3 ? 0.21 : 0.2) + (c > 100 ? 6 : 0));
      const out: Shape[] = [{t: 'rect', x: 12, y: 12, w: 196, h: 350, rx: 12, fill: '#E4EFD6', grad: ['#EAF3F8', '#E4EFD6', '#C9DDB0'], stroke: '#B7CC9A', sw: 1}];
      ([['♀', s.p1, 138, C.rose], ['♂', s.p2, 308, C.blue]] as const).forEach(([sex, g, y, col], i) => {
        const pic = mode || half || look.traits || pact ? art(84, y - 30, look.traits || pact ? 36 : 40, g, mode, half, {...look, boy: i === 1}) : plant(92, y, g, Math.sin(t * 1.4 + i * 2));
        out.push(...pic, txt(178, y - 66, sex, {size: 24, bold: true, fill: col}), txt(172, y - 30, show(g), {size: genes === 1 ? 20 : genes === 2 ? 16 : 13, bold: true}), txt(92, y + 40, word(g, mode, half, look).replace(/, /g, ' '), {size: 12, bold: true, fill: C.grey}));
      });
      const head = genes === 1 ? 17 : genes === 2 ? 14 : 11;
      const tag = (x: number, y: number, g: string, fill: string, col: string): Shape[] => [{t: 'circle', cx: x, cy: y, r: 16, fill, stroke: col, w: 1.5, o: 1}, txt(x, y + 0.36 * head, show(g), {size: head, bold: true, fill: col, halo: false})];
      out.push({t: 'rect', x: gx - 46, y: gy - 38, w: side + 52, h: side + 44, rx: 10, fill: '#FBF7EC', stroke: '#D8CDB2', sw: 1.1});
      f.forEach((g, i) => out.push(...tag(gx + cx * (i + 0.5), gy - 18, g, '#DCE8FA', C.blue)));
      m.forEach((g, j) => out.push(...tag(gx - 23, gy + cy * (j + 0.5), g, '#F9DCE6', C.rose)));
      m.forEach((a, j) => f.forEach((b, i) => {
        const g = join(a, b);
        const hot = last && last[0] === j && last[1] === i;
        const [x, y] = [gx + i * cx, gy + j * cy];
        const tomb = dead && g === 'AA';
        const tone = pact ? ZONE[O.pheno.findIndex(([w]) => w === word(g, mode, half, look)) % 4] : (mode && mode !== 'abo' ? dominant(g, mode) : /[AMPQ]/.test(g)) ? '#FDF3CF' : '#E3F0D3';
        out.push({t: 'rect', x: x + 1.5, y: y + 1.5, w: cx - 3, h: cy - 3, rx: 6, fill: tomb ? '#E3DED2' : hot ? '#FFE7A8' : tone, stroke: hot ? '#E0982A' : '#CFC4A6', sw: hot ? 2.6 : 1});
        // hợp tử chết từ phôi: vẫn có trong khung lai nhưng không sinh ra con
        if (tomb) out.push({t: 'circle', cx: x + cx / 2, cy: y + cy * 0.4, r: r * 0.72, fill: '#EFE7D6', stroke: '#A39A86', w: 1.6, dash: '4 4'} as Shape, ln(x + cx / 2 - r * 0.4, y + cy * 0.4 - r * 0.4, x + cx / 2 + r * 0.4, y + cy * 0.4 + r * 0.4, {stroke: C.red, w: 3}), ln(x + cx / 2 + r * 0.4, y + cy * 0.4 - r * 0.4, x + cx / 2 - r * 0.4, y + cy * 0.4 + r * 0.4, {stroke: C.red, w: 3}), txt(x + cx / 2, y + cy * 0.72, 'chết từ phôi', {size: 12, fill: '#8C1C1C'}));
        out.push(...(tomb ? [] : art(x + cx / 2, y + cy * (genes === 3 ? 0.66 : 0.4), look.traits || pact ? r * 0.86 : r, g, mode, half, look)), ...(genes === 3 && c < 80 ? [] : [txt(x + cx / 2, y + cy * 0.88, show(g), {size: genes > 1 ? Math.min(20, 14 + (c - 74) * 0.05) : 20, bold: true})]));
      }));
      // 64 ô thì chữ trong ô quá nhỏ: ghi riêng hạt vừa thu
      if (genes === 3 && last) out.push(txt(110, 392, `${unit === 'hạt' ? 'Hạt vừa thu' : `${unit === 'cây' ? 'Cây' : 'Con'} vừa có`}: ${show(join(m[last[0]], f[last[1]]))}`, {size: 15, bold: true, fill: '#A8481C'}));
      const total = O.pheno.reduce((a, q) => a + q[1], 0);
      const perRow = wide ? Math.min(2, O.pheno.length) : O.pheno.length > 4 ? 4 : O.pheno.length;
      const bw = Math.min(280, 596 / perRow);
      const y0 = genes === 3 ? 432 : 396;
      O.pheno.forEach(([w, k], i) => {
        const [x, y] = [22 + (i % perRow) * bw, y0 + Math.floor(i / perRow) * 42];
        const share = born ? tally.get(w)! / born : 0;
        const eg = O.all.find((g) => word(g, mode, half, look) === w)!;
        const small = perRow > 2;
        out.push(...art(x + 12, y, small ? 9 : 11, look.traits || pact || mode === 'sex' ? eg : eg.slice(0, 4), mode, half, look), txt(x + 26, y + 5, `${genes === 3 ? w.replace(/, /g, ' ') : w}: ${n(tally.get(w)!)}`, {size: genes === 3 ? 11.5 : small ? 13 : 15, bold: true, anchor: 'start'}), {t: 'rect', x: x + 4, y: y + 14, w: bw - 22, h: 10, rx: 5, fill: '#E6E2D8'}, {t: 'rect', x: x + 4, y: y + 14, w: (bw - 22) * share, h: 10, rx: 5, fill: pact ? shadeHex(ZONE[i % 4], -0.3) : mode || half ? '#D98B2A' : eg.includes('A') ? HEX.yellow : HEX.green}, ln(x + 4 + ((bw - 22) * k) / total, y + 11, x + 4 + ((bw - 22) * k) / total, y + 27, {stroke: C.red, w: 2.2}));
        const have = seenOf(w);
        if (have !== undefined) {
          const mx = x + 4 + ((bw - 22) * have) / seenAll;
          out.push(poly([[mx, y + 25], [mx - 5.5, y + 33], [mx + 5.5, y + 33]], {fill: C.blue, stroke: '#FFFFFF', w: 0.8, close: true}));
        }
      });
      if (seen.length) out.push(poly([[24, H - 47], [18, H - 38], [30, H - 38]], {fill: C.blue, close: true}), txt(36, H - 37, `phần của từng loại trong số liệu đề cho: ${seen.map((q) => `${q.v.join(' ')} ${q.n.toLocaleString('vi-VN')}`).join(', ')}`, {size: 13, bold: true, fill: C.blue, anchor: 'start'}));
      out.push(txt(W / 2, H - 14, `${O.pheno.length > 1 ? `Kiểu hình ${O.pheno.map((q) => n(q[1])).join(' : ')}` : `Tất cả đều ${O.pheno[0][0]}`} (vạch đỏ là tỉ lệ lí thuyết, đã có ${dead ? born : got} ${half ? 'cây' : unit})`, {size: 15, bold: true, fill: C.green}));
      if (fig.guess) out.push(txt(110, 376, 'Chưa đọc rõ giao tử, đang đoán theo số ô', {size: 11.5, bold: true, fill: '#B45309'}));
      return out;
    },
    readouts: [
      {label: `Giao tử của ${who[0]}`, value: (_p, _t, s) => own(s.p1).map(show).join(', ')},
      {label: `Giao tử của ${who[1]}`, value: (_p, _t, s) => own(s.p2).map(show).join(', ')},
      {label: 'Tỉ lệ kiểu gene', value: (p, _t, s) => {
        const g = offspring(s.p1, s.p2, mode, false, {dead: p.dead === 1}).geno;
        return g.length > 9 ? `${g.length} kiểu gene, ${g.map((q) => q[1]).filter((v, i, a) => a.indexOf(v) === i).map((v) => `${g.filter((q) => q[1] === v).length} kiểu chiếm ${v} phần`).join(', ')}` : [...g].sort(([a], [b]) => (g.length > 3 ? 0 : [...a].reduce((v, c, i) => v || RANK.indexOf(c) - RANK.indexOf(b[i]), 0))).map(([a, k]) => `${n(k)} ${show(a)}`).join(' : ');
      }},
      {label: 'Tỉ lệ kiểu hình', value: (p, _t, s) => offspring(s.p1, s.p2, mode, isHalf(p), now(s, p)).pheno.map(([g, k]) => `${n(k)} ${g}`).join(' : ')},
    ],
    tell: (p, t, s) => {
      const half = isHalf(p);
      const got = upto(t);
      const {O, tally} = count(s, p, got);
      const dead = p.dead === 1;
      const u = half ? 'cây' : unit;
      const say = (w: string) => w.replace(/, /g, ' ');
      const ratio = O.pheno.length === 1 ? `tất cả đều ${say(O.pheno[0][0])}` : O.pheno.length > 3 ? O.pheno.map((q) => n(q[1])).join(' : ') : O.pheno.map(([w, k]) => `${n(k)} ${say(w)}`).join(' : ');
      const whole = O.pheno.map((q) => n(q[1])).join(' : ');
      const give = (g: string) => (own(g).length > 2 ? `${own(g).length} loại giao tử` : `giao tử ${own(g).map(show).join(' và ')}`);
      const say2 = O.pheno.length === 1 ? `Đời con ${ratio}.` : got === 0 ? `Theo lí thuyết, đời con chia theo tỉ lệ ${ratio}.` : got < 50 ? `Mới có ít ${u} nên số đếm còn dễ lệch so với tỉ lệ ${whole}.` : got < 200 ? `Càng nhiều ${u}, số đếm càng gần tỉ lệ ${whole}.`
        : `Đủ 200 ${u}${O.pheno.length > 4 ? '' : `: ${[...tally].map(([w, k]) => `${n(k)} ${say(w)}`).join(', ')}`}, gần tỉ lệ ${whole}.`;
      const more = dead ? ` Hợp tử ${show('AA')} chết từ giai đoạn phôi nên không được đếm vào đời con.` : pact ? ' Nhiều ô khác kiểu gene nhưng chung một kiểu hình, vì hai gene cùng quy định một tính trạng.' : '';
      return `${who[0][0].toUpperCase()}${who[0].slice(1)} ${show(s.p1)} cho ${give(s.p1)}, ${who[1]} ${show(s.p2)} cho ${give(s.p2)}, gặp nhau ngẫu nhiên.${more} ${say2}`;
    },
    grip: {key: 'p2', name: `thẻ ${who[1]}`, tray: true, alt: [{key: 'p1', name: `thẻ ${who[0]}`, tray: true}, ...(pact ? [{key: 'rule', name: 'thẻ quy luật', tray: true}] : [])]},
    tryIt: `Đổi thẻ ${who[1]}, đoán tỉ lệ kiểu hình trước khi ${unit === 'hạt' ? 'thu hoạch' : 'xem đời con'}.`,
    see: `Ít ${unit} thì tỉ lệ thật lệch nhiều. Càng nhiều ${unit} càng gần tỉ lệ lí thuyết.`,
    note: pact ? `Hai gene ${letters[0]} và ${letters[1]} phân li độc lập, cùng quy định một tính trạng. Đổi thẻ quy luật: các ô trong khung lai không đổi kiểu gene, chỉ đổi cách gộp thành kiểu hình.`
      : fig.dead ? `${letters[0]} quy định ${look.traits?.[0] ? `${look.traits[0].noun} ${look.traits[0].d}` : 'tính trạng trội'}, nhưng ${letters[0]}${letters[0]} chết từ giai đoạn phôi. Tỉ lệ đời con chỉ tính trên những con được sinh ra.`
      : mode === 'z' ? 'Ở chim, bướm và một số loài bò sát, con trống ZZ, con mái ZW. Gene trên Z không có allele tương ứng trên W nên con mái chỉ cần một allele lặn là biểu hiện.'
      : mode === 'y' ? 'Gene nằm ở vùng Y không tương đồng với X: bố truyền Y cho mọi con trai, con gái không nhận Y của bố.'
      : mode === 'sex' ? `Gene trên nhiễm sắc thể thường, biểu hiện khác nhau theo giới: kiểu gene ${letters[0]}${letters[0].toLowerCase()} biểu hiện ở con đực nhưng không biểu hiện ở con cái.`
      : look.sick ? `Allele lặn trên X gây ${look.sick}, trên Y không có allele tương ứng. Nam chỉ có một X nên chỉ cần một allele lặn là mắc; nữ phải có đủ hai.`
      : look.traits ? `${look.traits.map((q, k) => `${letters[k]} quy định ${q.noun} ${q.d}, ${letters[k].toLowerCase()} quy định ${q.noun} ${q.r}`).join('; ')}.${fig.half ? ' Trội không hoàn toàn: thể dị hợp có kiểu hình trung gian.' : ''}${genes > 1 ? ' Các gene phân li độc lập.' : ''}`
      : mode === 'x' ? 'Ruồi giấm: allele quy định mắt đỏ trội hoàn toàn so với mắt trắng, gene nằm trên X, không có trên Y. Con đực chỉ có một X nên chỉ cần một allele lặn là mắt trắng.'
      : mode === 'abo' ? 'Iᴬ và Iᴮ đồng trội, cùng trội hoàn toàn so với i. Mỗi lần sinh là một lần bốc ngẫu nhiên, tỉ lệ chỉ đúng khi xét rất nhiều gia đình giống nhau.'
        : `Đậu Hà Lan: ${letters[0]} hạt vàng trội hoàn toàn so với hạt xanh${genes > 1 ? `, ${letters[1]} vỏ trơn trội hoàn toàn so với vỏ nhăn` : ''}${genes > 2 ? `, ${letters[2]} cây cao trội hoàn toàn so với cây thấp` : ''}${genes > 1 ? '. Các gene phân li độc lập' : ''}.${genes === 1 ? ' Bật trội không hoàn toàn thì dùng hoa đỏ, hồng, trắng làm ví dụ.' : ''}`,
  };
}
