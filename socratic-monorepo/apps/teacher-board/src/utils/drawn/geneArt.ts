/** Con vật trong sơ đồ lai: gà, chuột, thú bốn chân tô theo màu lông của kiểu hình. Tâm (x, y), nửa cỡ r. */
import {ln, shadeHex} from '../presets/sceneKit';
import type {Shape} from '../presets/types';
import {ball} from './look';

const eye = (x: number, y: number, r: number): Shape[] => [{t: 'circle', cx: x, cy: y, r: Math.max(0.8, r), fill: '#1D1B16'}, {t: 'circle', cx: x + r * 0.3, cy: y - r * 0.3, r: Math.max(0.3, r * 0.35), fill: '#FFFFFF'}];
const edge = (c: string) => shadeHex(c, c === '#3A3532' ? 0.35 : -0.45);
const fur = (c: string): {fill: string; grad: string[]; stroke: string} => ({fill: c, grad: [shadeHex(c, 0.35), c, shadeHex(c, -0.22)], stroke: edge(c)});

/** gà nhìn ngang quay phải; con trống mào và đuôi lớn. `bars`: lông vằn */
export function hen(x: number, y: number, r: number, cock: boolean, color: string, bars = false): Shape[] {
  const q = (dx: number, dy: number) => `${(x + dx * r).toFixed(1)} ${(y + dy * r).toFixed(1)}`;
  const w = Math.max(0.7, r * 0.045);
  const c = bars ? '#6B6F76' : color;
  const tail = cock ? `M${q(-0.42, 0.05)} C${q(-0.95, -0.2)} ${q(-1.1, -0.75)} ${q(-0.72, -0.98)} C${q(-0.8, -0.6)} ${q(-0.62, -0.42)} ${q(-0.28, -0.22)} Z` : `M${q(-0.42, 0.1)} L${q(-0.98, -0.42)} L${q(-0.72, -0.5)} L${q(-0.28, -0.16)} Z`;
  return [
    ...[-0.08, 0.18].flatMap((d) => [ln(x + d * r, y + 0.55 * r, x + d * r, y + 0.95 * r, {stroke: '#D9962B', w: w * 1.6}), ln(x + (d - 0.1) * r, y + 0.95 * r, x + (d + 0.16) * r, y + 0.95 * r, {stroke: '#D9962B', w: w * 1.6})]),
    {t: 'path', d: tail, ...fur(shadeHex(c, -0.15)), w},
    {t: 'path', d: `M${q(-0.55, 0.05)} C${q(-0.62, 0.6)} ${q(0.12, 0.82)} ${q(0.46, 0.35)} C${q(0.62, 0.1)} ${q(0.56, -0.2)} ${q(0.62, -0.52)} C${q(0.6, -0.78)} ${q(0.24, -0.78)} ${q(0.24, -0.48)} C${q(0.24, -0.18)} ${q(-0.1, -0.14)} ${q(-0.55, 0.05)} Z`, ...fur(c), w: w * 1.3},
    ...(bars ? [-0.34, -0.14, 0.06, 0.26].map((d): Shape => ({t: 'path', d: `M${q(d - 0.06, 0.02 - d * 0.35)} Q${q(d + 0.12, 0.3)} ${q(d + 0.02, 0.56 - Math.abs(d) * 0.3)}`, stroke: '#F4F1EA', w: Math.max(1, r * 0.09)})) : []),
    ...(bars ? [-0.3, -0.5].map((d): Shape => ({t: 'path', d: `M${q(0.27, d)} L${q(0.55, d + 0.02)}`, stroke: '#F4F1EA', w: Math.max(0.9, r * 0.07)})) : []),
    {t: 'path', d: `M${q(-0.34, 0.08)} Q${q(-0.02, -0.02)} ${q(0.2, 0.16)} Q${q(0.02, 0.44)} ${q(-0.34, 0.3)} Z`, fill: shadeHex(c, -0.18), stroke: edge(c), w, o: bars ? 0.55 : 0.9},
    {t: 'path', d: cock ? `M${q(0.28, -0.7)} L${q(0.24, -0.98)} L${q(0.36, -0.84)} L${q(0.42, -1.06)} L${q(0.5, -0.85)} L${q(0.62, -0.96)} L${q(0.58, -0.66)} Z` : `M${q(0.32, -0.72)} L${q(0.34, -0.86)} L${q(0.42, -0.78)} L${q(0.5, -0.88)} L${q(0.55, -0.68)} Z`, fill: '#D0312D', stroke: '#8C1C1C', w: w * 0.7},
    {t: 'path', d: `M${q(0.6, -0.56)} L${q(0.84, -0.47)} L${q(0.6, -0.4)} Z`, fill: '#E9A93A', stroke: '#A8701A', w: w * 0.7},
    {t: 'path', d: `M${q(0.56, -0.38)} q${0.1 * r} ${0.1 * r} 0 ${(cock ? 0.28 : 0.17) * r} q${-0.1 * r} ${-0.12 * r} 0 ${(cock ? -0.28 : -0.17) * r} Z`, fill: '#D0312D'},
    ...eye(x + 0.46 * r, y - 0.55 * r, r * 0.055),
  ];
}

/** chuột nhìn ngang quay phải; đuôi theo tính trạng "cong", "thẳng", "ngắn" */
export function mouse(x: number, y: number, r: number, color: string, tail = ''): Shape[] {
  const q = (dx: number, dy: number) => `${(x + dx * r).toFixed(1)} ${(y + dy * r).toFixed(1)}`;
  const w = Math.max(0.7, r * 0.045);
  const far = /ngắn|cụt/.test(tail) ? `Q${q(-0.8, 0.5)} ${q(-0.86, 0.44)}` : /thẳng/.test(tail) ? `L${q(-1.28, 0.36)}` : `C${q(-0.98, 0.62)} ${q(-1.02, -0.1)} ${q(-1.28, -0.02)} S${q(-1.3, -0.46)} ${q(-1.02, -0.42)}`;
  return [
    {t: 'path', d: `M${q(-0.6, 0.48)} ${far}`, stroke: '#D79A94', w: Math.max(1.4, r * 0.1)},
    {t: 'path', d: `M${q(-0.7, 0.36)} C${q(-0.78, -0.3)} ${q(-0.12, -0.5)} ${q(0.26, -0.22)} C${q(0.56, -0.3)} ${q(0.84, 0)} ${q(1.02, 0.3)} C${q(0.92, 0.48)} ${q(0.6, 0.56)} ${q(0.3, 0.58)} L${q(-0.46, 0.6)} C${q(-0.62, 0.6)} ${q(-0.7, 0.5)} ${q(-0.7, 0.36)} Z`, ...fur(color), w: w * 1.3},
    {t: 'path', d: `M${q(-0.3, 0.56)} C${q(-0.62, 0.3)} ${q(-0.3, 0.02)} ${q(-0.02, 0.26)}`, stroke: edge(color), w, o: 0.7},
    ...[[0.16, -0.26, 0.24], [0.42, -0.2, 0.2]].flatMap(([dx, dy, k]): Shape[] => [{t: 'circle', cx: x + dx * r, cy: y + dy * r, r: k * r, fill: color, stroke: edge(color), w}, {t: 'circle', cx: x + (dx + 0.02) * r, cy: y + (dy + 0.02) * r, r: k * 0.6 * r, fill: '#EDB4AE'}]),
    ...[-0.36, 0.34].map((d): Shape => ({t: 'path', d: `M${q(d - 0.1, 0.62)} h${0.26 * r}`, stroke: '#D79A94', w: Math.max(1.3, r * 0.1)})),
    ...eye(x + 0.68 * r, y + 0.1 * r, r * 0.075), {t: 'circle', cx: x + 1.0 * r, cy: y + 0.3 * r, r: Math.max(0.9, r * 0.07), fill: '#D77A74'},
    ...(r < 14 ? [] : [0.24, 0.36, 0.46].map((d) => ln(x + 0.86 * r, y + 0.32 * r, x + 1.2 * r, y + d * r, {stroke: '#8E867A', w: 0.7}))),
  ];
}

/** thú bốn chân nhìn ngang quay phải: ngựa có bờm, thỏ tai dài, cừu lông xù, có hoặc không có sừng */
export function quad(x: number, y: number, r: number, color: string, kind = 'chó', horn = false): Shape[] {
  if (kind === 'thỏ') return bunny(x, y, r, color);
  const q = (dx: number, dy: number) => `${(x + dx * r).toFixed(1)} ${(y + dy * r).toFixed(1)}`;
  const w = Math.max(0.7, r * 0.045);
  const dark = shadeHex(color, color === '#3A3532' ? 0.25 : -0.35);
  const tall = kind === 'ngựa';
  const [hx, hy] = tall ? [0.72, -0.6] : [0.7, -0.34];
  const leg = (d: number, back: boolean): Shape => ({t: 'path', d: `M${q(d - 0.08, 0.2)} L${q(d - 0.06, 0.92)} h${0.15 * r} L${q(d + 0.11, 0.2)} Z`, fill: back ? dark : color, stroke: edge(color), w});
  const wool = kind === 'cừu';
  return [
    leg(-0.3, true), leg(0.24, true),
    {t: 'path', d: tall ? `M${q(-0.6, -0.12)} C${q(-0.98, -0.02)} ${q(-0.84, 0.42)} ${q(-0.94, 0.66)} C${q(-0.72, 0.5)} ${q(-0.64, 0.2)} ${q(-0.56, 0.04)} Z` : `M${q(-0.58, -0.08)} Q${q(-0.92, -0.2)} ${q(-0.9, -0.5)} Q${q(-0.74, -0.26)} ${q(-0.52, -0.2)} Z`, fill: dark, stroke: edge(color), w},
    {t: 'path', d: `M${q(-0.62, 0.02)} C${q(-0.62, -0.3)} ${q(-0.2, -0.24)} ${q(0.14, -0.24)} C${q(0.34, -0.26)} ${q(hx - 0.28, hy)} ${q(hx - 0.14, hy - 0.14)} L${q(hx + 0.08, hy - 0.12)} L${q(hx + 0.32, hy + 0.2)} Q${q(hx + 0.3, hy + 0.34)} ${q(hx + 0.12, hy + 0.32)} L${q(hx - 0.08, hy + 0.22)} C${q(0.52, 0.12)} ${q(0.5, 0.34)} ${q(0.3, 0.38)} L${q(-0.4, 0.38)} C${q(-0.6, 0.36)} ${q(-0.64, 0.2)} ${q(-0.62, 0.02)} Z`, ...fur(color), w: w * 1.3},
    ...(wool ? [-0.48, -0.26, -0.04, 0.18].flatMap((d) => [-0.12, 0.14].map((e): Shape => ({t: 'circle', cx: x + d * r, cy: y + e * r, r: 0.19 * r, fill: shadeHex(color, 0.15), stroke: edge(color), w: w * 0.6}))) : []),
    leg(-0.46, false), leg(0.1, false),
    ...(tall ? [{t: 'path', d: `M${q(hx - 0.06, hy - 0.2)} C${q(hx - 0.36, hy)} ${q(hx - 0.4, 0)} ${q(0.12, -0.12)} L${q(0.02, -0.24)} C${q(0.3, -0.34)} ${q(hx - 0.34, hy - 0.12)} ${q(hx - 0.06, hy - 0.2)} Z`, fill: dark} as Shape] : []),
    {t: 'path', d: `M${q(hx - 0.12, hy - 0.1)} L${q(hx - 0.1, hy - 0.34)} L${q(hx + 0.04, hy - 0.12)} Z`, fill: color, stroke: edge(color), w},
    ...(horn ? [{t: 'path', d: `M${q(hx - 0.02, hy - 0.14)} C${q(hx - 0.04, hy - 0.62)} ${q(hx - 0.56, hy - 0.56)} ${q(hx - 0.44, hy - 0.16)}`, stroke: '#8A7350', w: Math.max(2, r * 0.13)} as Shape, {t: 'path', d: `M${q(hx - 0.02, hy - 0.14)} C${q(hx - 0.04, hy - 0.62)} ${q(hx - 0.56, hy - 0.56)} ${q(hx - 0.44, hy - 0.16)}`, stroke: '#E3CFA2', w: Math.max(1, r * 0.06)} as Shape] : []),
    ...eye(x + (hx + 0.07) * r, y + (hy + 0.02) * r, r * 0.05),
  ];
}
const bunny = (x: number, y: number, r: number, color: string): Shape[] => {
  const w = Math.max(0.7, r * 0.045);
  const oval = (dx: number, dy: number, a: number, b: number, c = color): Shape => ({t: 'path', d: `M${x + (dx - a) * r} ${y + dy * r} a${a * r} ${b * r} 0 1 0 ${2 * a * r} 0 a${a * r} ${b * r} 0 1 0 ${-2 * a * r} 0 Z`, ...fur(c), w});
  return [...ball(x - 0.72 * r, y + 0.4 * r, 0.17 * r, '#F4F1EA'), oval(0.34, -0.66, 0.1, 0.36, shadeHex(color, -0.12)), oval(-0.1, 0.32, 0.62, 0.48), oval(-0.34, 0.5, 0.3, 0.32), oval(0.52, -0.66, 0.1, 0.36), oval(0.52, -0.1, 0.32, 0.28), oval(0.3, 0.74, 0.22, 0.09), oval(-0.24, 0.76, 0.3, 0.1), ...eye(x + 0.62 * r, y - 0.14 * r, r * 0.06), {t: 'circle', cx: x + 0.83 * r, cy: y - 0.06 * r, r: Math.max(0.8, 0.05 * r), fill: '#D77A74'}];
};
/** cá nhìn ngang quay phải; `scales`: thân phủ vảy */
function fish(x: number, y: number, r: number, color: string, scales: boolean): Shape[] {
  const q = (dx: number, dy: number) => `${(x + dx * r).toFixed(1)} ${(y + dy * r).toFixed(1)}`;
  const w = Math.max(0.7, r * 0.045);
  const fin = fur(shadeHex(color, -0.18));
  const rows: [number, number][] = [[-0.42, 0], [-0.2, -0.17], [-0.2, 0.17], [0.02, 0], [0.02, -0.3], [0.02, 0.3], [0.24, -0.17], [0.24, 0.17]];
  return [
    {t: 'path', d: `M${q(-0.62, 0)} L${q(-1.12, -0.46)} Q${q(-0.92, 0)} ${q(-1.12, 0.46)} Z`, ...fin, w},
    {t: 'path', d: `M${q(-0.36, -0.36)} Q${q(-0.02, -0.86)} ${q(0.34, -0.42)} Z`, ...fin, w},
    {t: 'path', d: `M${q(-0.3, 0.36)} Q${q(-0.3, 0.72)} ${q(0.06, 0.44)} Z`, ...fin, w},
    {t: 'path', d: `M${q(-0.74, 0)} C${q(-0.42, -0.6)} ${q(0.5, -0.72)} ${q(1.02, 0.02)} C${q(0.5, 0.68)} ${q(-0.42, 0.58)} ${q(-0.74, 0)} Z`, ...fur(color), w},
    ...(scales ? rows.map(([a, b]): Shape => ({t: 'path', d: `M${q(a, b - 0.15)} Q${q(a - 0.2, b)} ${q(a, b + 0.15)}`, stroke: edge(color), w: Math.max(0.8, r * 0.05)})) : []),
    {t: 'path', d: `M${q(0.5, -0.38)} Q${q(0.34, 0.02)} ${q(0.5, 0.38)}`, stroke: edge(color), w},
    ...eye(x + 0.72 * r, y - 0.1 * r, r * 0.07),
  ];
}
/** con vật của đề, tô màu lông; null: chưa có hình con này */
export const animal = (kind: string | undefined, x: number, y: number, r: number, color: string, more: {scales?: boolean; bars?: boolean; male?: boolean; tail?: string; horn?: boolean} = {}): Shape[] | null =>
  !kind ? null : kind === 'cá' ? fish(x, y, r, color, more.scales ?? true) : /^(?:gà|vịt|chim|bồ câu)$/.test(kind) ? hen(x, y, r, !!more.male, color, more.bars) : /^chuột/.test(kind) ? mouse(x, y, r, color, more.tail) : quad(x, y, r, color, kind, more.horn);
