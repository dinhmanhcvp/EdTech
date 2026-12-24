/** Hình Hóa, Sinh ghép tự do: phân tử bất kì, lưới thức ăn, khung lai mọi cỡ, giản đồ năng lượng nhiều bước. */
import type {Ink} from './circuitInk.fixture';
import {sketchPad, write} from './drawnInk.fixture';
import {asHand} from './handInk.fixture';
import {around, centre, formulaOf, heart, loneOf} from '../utils/drawn/vsepr';

type Pad = ReturnType<typeof sketchPad>;
type XY = [number, number];
export type Typed = {text: string; c: {x: number; y: number}};
export interface Case {
  draw: (q: Pad) => Ink[];
  typed: Typed[];
  want: string;
}
/** vẽ lại bằng tay người; chữ gõ sẵn đi theo hình (tay viết to nhỏ, nghiêng khác nhau) */
export function byHand(c: Case, s: number): {ink: Ink[]; typed: Typed[]} {
  const all = asHand(s, () => [...c.draw(sketchPad(s)), ...c.typed.map((t) => ({points: [t.c], text: t.text}))]) as (Ink & {text?: string})[];
  return {ink: all.filter((q) => q.text === undefined), typed: all.flatMap((q) => (q.text === undefined ? [] : [{text: q.text, c: q.points[0]}]))};
}
/** phân tử: nguyên tử [kí hiệu, x, y], liên kết [i, j, bậc] */
const molecule = (want: string, atoms: [string, number, number][], bonds: [number, number, number][], h = 40): Case => ({
  want,
  typed: atoms.map(([text, x, y]) => ({text, c: {x, y}})),
  draw: (q) => [
    ...atoms.flatMap(([el, x, y]) => write(q, x - (el.length > 1 ? 0.5 : 0.33) * h, y - h / 2, h, el)),
    ...bonds.flatMap(([a, b, n]) => {
      const [[ea, x0, y0], [eb, x1, y1]] = [atoms[a], atoms[b]];
      const L = Math.hypot(x1 - x0, y1 - y0);
      const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
      const gap = (el: string) => h * (0.62 + 0.12 * Math.abs(uy) + (el.length > 1 ? 0.35 * Math.abs(ux) : 0));
      return Array.from({length: n}, (_, i) => {
        const w = (i - (n - 1) / 2) * 0.24 * h;
        return q.tiny.line([x0 + ux * gap(ea) - uy * w, y0 + uy * gap(ea) + ux * w], [x1 - ux * gap(eb) - uy * w, y1 - uy * gap(eb) + ux * w]);
      });
    }),
  ],
});
const ring = (n: number, r: number, turn = -90): XY[] => Array.from({length: n}, (_, i): XY => [300 + r * Math.cos(((turn + (360 * i) / n) * Math.PI) / 180), 300 + r * Math.sin(((turn + (360 * i) / n) * Math.PI) / 180)]);
const star = (want: string, c: string, e: string, n: number, r = 125): Case => molecule(want, [[c, 300, 300], ...ring(n, r).map(([x, y]): [string, number, number] => [e, x, y])], ring(n, r).map((_, i): [number, number, number] => [0, i + 1, 1]));
export const MOLECULES: Record<string, Case> = {
  'PCl₅': star('PCl₅ lưỡng chóp tam giác', 'P', 'Cl', 5, 140),
  'SF₆': star('SF₆ bát diện', 'S', 'F', 6, 140),
  'ion ammonium': star('NH₄⁺ tứ diện', 'N', 'H', 4),
  'hydrogen peroxide': molecule('H₂O₂ gấp khúc', [['H', 120, 220], ['O', 230, 300], ['O', 370, 300], ['H', 480, 220]], [[0, 1, 1], [1, 2, 1], [2, 3, 1]]),
  'ethylene': molecule('C₂H₄ tam giác phẳng', [['C', 230, 300], ['C', 370, 300], ['H', 140, 210], ['H', 140, 390], ['H', 460, 210], ['H', 460, 390]], [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]]),
  'acetylene': molecule('C₂H₂ thẳng', [['H', 90, 300], ['C', 215, 300], ['C', 355, 300], ['H', 480, 300]], [[0, 1, 1], [1, 2, 3], [2, 3, 1]]),
  'ethanol': molecule('C₂H₆O tứ diện', [['H', 80, 300], ['C', 190, 300], ['C', 310, 300], ['O', 430, 300], ['H', 540, 300], ['H', 190, 190], ['H', 190, 410], ['H', 310, 190], ['H', 310, 410]], [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [1, 5, 1], [1, 6, 1], [2, 7, 1], [2, 8, 1]], 36),
  'sulfuric acid': molecule('H₂SO₄ tứ diện', [['S', 300, 300], ['O', 300, 180], ['O', 300, 420], ['O', 180, 300], ['O', 420, 300], ['H', 70, 300], ['H', 530, 300]], [[0, 1, 2], [0, 2, 2], [0, 3, 1], [0, 4, 1], [3, 5, 1], [4, 6, 1]]),
  'nitric acid': molecule('HNO₃ tam giác phẳng', [['H', 100, 300], ['O', 210, 300], ['N', 330, 300], ['O', 420, 210], ['O', 420, 390]], [[0, 1, 1], [1, 2, 1], [2, 3, 2], [2, 4, 1]]),
  'chloroform': molecule('CHCl₃ tứ diện', [['C', 300, 300], ['H', 300, 180], ['Cl', 160, 300], ['Cl', 440, 300], ['Cl', 300, 420]], [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]]),
};

/** tên loài viết tay giả: mỗi chữ cái là một nét ngoằn ngoèo nhỏ */
const scrawl = (q: Pad, x: number, y: number, letters: number, h = 26): Ink[] => Array.from({length: letters}, (_, i) => {
  const x0 = x - (letters * h * 0.62) / 2 + i * h * 0.62;
  return i % 3 === 0 ? q.tiny.curve([x0 + 0.42 * h, y - 0.3 * h], [x0 + 0.1 * h, y - 0.42 * h], [x0, y], [x0 + 0.12 * h, y + 0.42 * h], [x0 + 0.45 * h, y + 0.3 * h])
    : i % 3 === 1 ? q.tiny.curve([x0 + 0.05 * h, y + 0.4 * h], [x0 + 0.05 * h, y - 0.2 * h], [x0 + 0.3 * h, y - 0.15 * h], [x0 + 0.42 * h, y + 0.4 * h])
      : q.tiny.ring(x0 + 0.22 * h, y + 0.12 * h, 0.2 * h);
});
const food = (names: [string, number, number][], links: [number, number][], want: string, ringed = false): Case => ({
  want,
  typed: names.map(([text, x, y]) => ({text, c: {x, y}})),
  draw: (q) => {
    const half = names.map(([n]) => [Math.max(2, n.replace(/ /g, '').length) * 26 * 0.31 + (ringed ? 26 : 14), ringed ? 38 : 26]);
    return [
      ...names.flatMap(([n, x, y], i) => [...scrawl(q, x, y, Math.max(2, n.replace(/ /g, '').length)), ...(ringed ? [q.curve(...Array.from({length: 25}, (_, k): XY => [x + (half[i][0] - 6) * Math.cos((k * Math.PI) / 12), y + (half[i][1] - 6) * Math.sin((k * Math.PI) / 12)]))] : [])]),
      ...links.flatMap(([a, b]) => {
        const [[, x0, y0], [, x1, y1]] = [names[a], names[b]];
        const L = Math.hypot(x1 - x0, y1 - y0);
        const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
        const out = ([hw, hh]: number[]) => Math.min(hw / Math.max(1e-6, Math.abs(ux)), hh / Math.max(1e-6, Math.abs(uy))) + 4;
        return q.arrow(x0 + ux * out(half[a]), y0 + uy * out(half[a]), x1 - ux * out(half[b]), y1 - uy * out(half[b]));
      }),
    ];
  },
});
export const WEBS: Record<string, Case> = {
  'lưới ba nhánh': food([['Cỏ', 90, 320], ['Thỏ', 260, 180], ['Chuột', 260, 320], ['Châu chấu', 260, 460], ['Cáo', 460, 180], ['Rắn', 460, 320], ['Ếch', 460, 460], ['Đại bàng', 660, 320]], [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [2, 5], [3, 6], [6, 5], [4, 7], [5, 7]], 'web 8/10'),
  'chuỗi dọc': food([['Lúa', 300, 500], ['Chuột', 300, 380], ['Rắn', 300, 260], ['Đại bàng', 300, 140]], [[0, 1], [1, 2], [2, 3]], 'web 4/3'),
  'hai con mồi': food([['Cỏ', 300, 460], ['Thỏ', 170, 300], ['Dê', 430, 300], ['Hổ', 300, 140]], [[0, 1], [0, 2], [1, 3], [2, 3]], 'web 4/4'),
  'có khoanh tên': food([['Tảo', 110, 300], ['Tôm', 320, 170], ['Cá nhỏ', 320, 430], ['Cá lớn', 560, 300]], [[0, 1], [0, 2], [1, 3], [2, 3]], 'web 4/4', true),
};
const grid = (want: string, rows: number, cols: number, top: string[], side: string[], head = false): Case => {
  const [cw, ch] = [Math.min(110, 460 / cols), Math.min(100, 420 / rows)];
  const [x0, y0] = [160, 140];
  const [ox, oy] = head ? [x0 + cw, y0 + ch] : [x0, y0];
  const put = [...top.map((t, i): [string, number, number] => [t, ox + cw * (i + 0.5), head ? y0 + ch / 2 : y0 - 26]), ...side.map((t, i): [string, number, number] => [t, head ? x0 + cw / 2 : x0 - 34, oy + ch * (i + 0.5)])];
  return {
    want, typed: put.map(([text, x, y]) => ({text, c: {x, y}})),
    draw: (q) => [
      ...q.box(x0 + (cw * cols) / 2, y0 + (ch * rows) / 2, cw * cols, ch * rows),
      ...Array.from({length: rows - 1}, (_, i) => q.line([x0, y0 + ch * (i + 1)], [x0 + cw * cols, y0 + ch * (i + 1)])),
      ...Array.from({length: cols - 1}, (_, i) => q.line([x0 + cw * (i + 1), y0], [x0 + cw * (i + 1), y0 + ch * rows])),
      ...put.flatMap(([t, x, y]) => scrawl(q, x, y, Math.min(3, t.length), Math.min(20, cw * 0.4))),
    ],
  };
};
export const GRIDS: Record<string, Case> = {
  'Aabb × AaBb': grid('cross Aabb×AaBb', 2, 4, ['AB', 'Ab', 'aB', 'ab'], ['Ab', 'ab']),
  'lai phân tích hai gene': grid('cross AaBb×aabb', 4, 1, ['ab'], ['AB', 'Ab', 'aB', 'ab']),
  'ba gene 8 × 8': grid('cross AaBbDd×AaBbDd', 8, 8, ['ABD', 'ABd', 'AbD', 'Abd', 'aBD', 'aBd', 'abD', 'abd'], ['ABD', 'ABd', 'AbD', 'Abd', 'aBD', 'aBd', 'abD', 'abd']),
  'gene trên X': grid('cross x Mm×MY', 2, 2, ['X^A', 'Y'], ['X^A', 'X^a']),
  'nhóm máu': grid('cross abo Pi×Qi', 3, 3, ['I^B', 'i'], ['I^A', 'i'], true),
  'chữ D, E': grid('cross AaBb×AaBb', 4, 4, ['DE', 'De', 'dE', 'de'], ['DE', 'De', 'dE', 'de']),
};
const sign3 = (q: Pad, x: number, y: number, plus: boolean): Ink[] => [q.ring(x, y, 30), q.tiny.line([x - 13, y], [x + 13, y]), ...(plus ? [q.tiny.line([x, y - 13], [x, y + 13])] : [])];
const plain = (want: string, draw: (q: Pad) => Ink[], typed: Typed[] = []): Case => ({want, draw, typed});
export const MANY: Record<string, Case> = {
  'ba điện tích tam giác': plain('field ++-', (q) => [...sign3(q, 160, 420, true), ...sign3(q, 440, 420, false), ...sign3(q, 300, 180, true), q.line([192, 420], [408, 420]), q.line([176, 393], [284, 208]), q.line([424, 393], [316, 208])]),
  'bốn điện tích hình vuông': plain('field ++--', (q) => [...sign3(q, 160, 160, true), ...sign3(q, 440, 160, false), ...sign3(q, 160, 440, true), ...sign3(q, 440, 440, false)]),
  'ba điện tích thẳng hàng': plain('field +-+', (q) => [...sign3(q, 120, 300, true), ...sign3(q, 320, 300, false), ...sign3(q, 520, 300, true)]),
  'ba lực một điểm': plain('sum 3', (q) => [...q.arrow(300, 300, 300, 470), ...q.arrow(300, 300, 160, 210), ...q.arrow(300, 300, 430, 200)]),
  'bốn lực lên vật': plain('sum 4', (q) => [...q.box(300, 300, 110, 90), ...q.arrow(300, 300, 300, 490), ...q.arrow(300, 255, 300, 110), ...q.arrow(355, 300, 530, 300), ...q.arrow(245, 300, 150, 300)]),
  'năm lực': plain('sum 5', (q) => [0, 72, 144, 216, 288].flatMap((a) => q.arrow(300, 300, 300 + 170 * Math.cos((a + 20) * Math.PI / 180), 300 - 170 * Math.sin((a + 20) * Math.PI / 180)))),
};
const hill = (q: Pad, v: number[]): Ink[] => {
  const at = (u: number, y: number): XY => [120 + 460 * u, 470 - 320 * y];
  const n = v.length - 1;
  const pts: XY[] = [];
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    const f = Math.min(n - 1e-6, Math.max(0, (u - 0.06) / 0.88) * n);
    const k = Math.floor(f);
    pts.push(at(u * 0.96 + 0.02, v[k] + (v[k + 1] - v[k]) * (0.5 - 0.5 * Math.cos((f - k) * Math.PI))));
  }
  return [...q.arrow(110, 470, 610, 470), ...q.arrow(120, 485, 120, 110), q.curve(...pts)];
};
export const HILLS: Record<string, Case> = {
  'hai bước': plain('steps 2', (q) => hill(q, [0.35, 0.95, 0.55, 0.75, 0.15])),
  'ba bước': plain('steps 3', (q) => hill(q, [0.3, 0.62, 0.42, 0.95, 0.5, 0.7, 0.2])),
  'hai bước, bước sau chậm': plain('steps 2', (q) => hill(q, [0.2, 0.55, 0.4, 0.95, 0.3])),
};
/** chữ kí của một hình đã nhận, để so với `want` */
export function lifeSign(f?: Record<string, any>): string {
  if (!f) return 'không nhận';
  const pick = f.pick as Record<string, string>;
  if (f.kind === 'web') return `web ${f.names.length}/${f.links.length}`;
  if (f.kind === 'cross') return `cross ${f.mode ? `${f.mode} ` : ''}${pick?.p1}×${pick?.p2}`;
  if (f.kind === 'field') return `field ${f.at.map((_: XY, i: number) => (f.num[`q${i + 1}`] > 0 ? '+' : '-')).join('')}`;
  if (f.kind === 'sum') return `sum ${f.n}`;
  if (f.kind === 'steps') return `steps ${(f.turns.length - 1) / 2}`;
  if (f.kind === 'lewis') return `bảng ${f.mol}`;
  if (f.kind !== 'mole') return f.kind;
  const h = heart(f.g);
  return `${formulaOf(f.g)} ${centre(f.g.atoms[h].el, around(f.g, h).length, loneOf(f.g, h)).shape}`;
}
export const SUBJECT_OF = {MOLECULES: 'CHEMISTRY', HILLS: 'CHEMISTRY', WEBS: 'BIOLOGY', GRIDS: 'BIOLOGY', MANY: 'PHYSICS'} as const;
