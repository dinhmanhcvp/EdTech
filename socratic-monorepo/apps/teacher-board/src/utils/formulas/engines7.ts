import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hLine, hPoly, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho các engine STEM SVG/DOM có trạng thái riêng, đợt 7: bảng biến thiên → đồ thị. */
export const ENGINE7_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE7_CTX: Record<string, FCtx[]> = {};

// ================================================================== Bảng biến thiên → đồ thị
// p: n (số cực trị), px{i}, py{i} (SVG), kd{i} (1 cực đại, 2 cực tiểu, 0 khác), xv{i}, yv{i} (giá trị); sn, sx{j}, sy{j}, su{j} (mẫu đường cong: 1 nếu đang đi lên);
//    x0, y0, k (tiếp tuyến), tx1, ty1, tx2, ty2, cx, cy (điểm tiếp xúc, SVG), hasTan
const segs = (c: FCtx, up: boolean): Shape[] => {
  const out: Shape[] = [];
  let cur: [number, number][] = [];
  for (let j = 0; j < (c.p.sn ?? 0); j++) {
    if ((c.p[`su${j}`] === 1) === up) cur.push([c.p[`sx${j}`], c.p[`sy${j}`]]);
    else { if (cur.length > 1) out.push(...hPoly(cur, {close: false, w: 5})); cur = []; }
  }
  if (cur.length > 1) out.push(...hPoly(cur, {close: false, w: 5}));
  return out;
};
const ext = (c: FCtx, kinds: number[]) => Array.from({length: c.p.n ?? 0}, (_, i) => i).filter((i) => kinds.includes(c.p[`kd${i}`]));
ENGINE7_THEORIES.ENGINE_VARIATION = {
  intro: 'Dấu của y′ cho biết chiều biến thiên của y; đổi dấu tại điểm y′ = 0 thì đó là cực trị. Chạm một đại lượng để thấy nó trên đồ thị.',
  lines: [
    {title: 'Đồng biến', tex: `${t('up', "f'(x) > 0")} \\Rightarrow f\\ \\text{tăng}`},
    {title: 'Nghịch biến', tex: `${t('down', "f'(x) < 0")} \\Rightarrow f\\ \\text{giảm}`},
    {title: 'Cực đại', tex: `${t('max', "f'(x_0)=0,\\ f'\\ \\text{đổi dấu}\\ + \\to -")}`, when: (c) => ext(c, [1]).length > 0},
    {title: 'Cực tiểu', tex: `${t('min', "f'(x_0)=0,\\ f'\\ \\text{đổi dấu}\\ - \\to +")}`, when: (c) => ext(c, [2]).length > 0},
    {title: 'Tiếp tuyến tại x₀', tex: `y - ${t('y0', 'f(x_0)')} = ${t('k', "f'(x_0)")}\\,(x - ${t('x0', 'x_0')})`},
  ],
  terms: {
    up: ft("Dấu y′ dương", "Trên khoảng mà f′(x) > 0 hàm số đồng biến: đồ thị đi lên khi x tăng, mũi tên ↗ trong bảng. Đoạn đi lên được tô sáng.", ['seg_up']),
    down: ft("Dấu y′ âm", "Trên khoảng mà f′(x) < 0 hàm số nghịch biến: đồ thị đi xuống, mũi tên ↘ trong bảng. Đoạn đi xuống được tô sáng.", ['seg_down']),
    max: ft('Điểm cực đại', "Tại x₀ có f′(x₀) = 0 và y′ đổi dấu từ + sang −: f(x₀) lớn hơn các giá trị lân cận (đỉnh đồi).", ['p_max'], (c) => V(ext(c, [1]).length, 'điểm')),
    min: ft('Điểm cực tiểu', "Tại x₀ có f′(x₀) = 0 và y′ đổi dấu từ − sang +: f(x₀) nhỏ hơn các giá trị lân cận (đáy thung).", ['p_min'], (c) => V(ext(c, [2]).length, 'điểm')),
    x0: ft('Điểm x₀ đang chọn', 'Hoành độ điểm tiếp xúc, điều chỉnh bằng thanh trượt "Tiếp tuyến tại x₀".', ['tan'], (c) => V(c.p.x0)),
    y0: ft('Giá trị f(x₀)', 'Tung độ của điểm tiếp xúc trên đồ thị dựng từ bảng.', ['tan'], (c) => V(c.p.y0)),
    k: ft("Hệ số góc f′(x₀)", "Bằng hệ số góc của tiếp tuyến: dương thì đồ thị đi lên, âm thì đi xuống, bằng 0 tại cực trị (tiếp tuyến nằm ngang).", ['tan'], (c) => V(Math.abs(c.p.k) < 1e-3 ? 0 : c.p.k)),
  },
  marks: {
    seg_up: (c) => segs(c, true),
    seg_down: (c) => segs(c, false),
    p_max: (c) => hAll(...ext(c, [1]).map((i) => hAll(hRing(c.p[`px${i}`], c.p[`py${i}`], 12), hTag(c.p[`px${i}`], c.p[`py${i}`] - 20, `cực đại ${nf(c.p[`yv${i}`], 3)}`)))),
    p_min: (c) => hAll(...ext(c, [2]).map((i) => hAll(hRing(c.p[`px${i}`], c.p[`py${i}`], 12), hTag(c.p[`px${i}`], c.p[`py${i}`] + 28, `cực tiểu ${nf(c.p[`yv${i}`], 3)}`)))),
    tan: (c) => hAll(c.p.hasTan === 1 && hLine(c.p.tx1, c.p.ty1, c.p.tx2, c.p.ty2, {w: 5}), hRing(c.p.cx, c.p.cy, 10)),
  },
};
ENGINE7_CTX.ENGINE_VARIATION = [
  {p: {n: 2, px0: 100, py0: 50, kd0: 1, xv0: -1, yv0: 3, px1: 300, py1: 250, kd1: 2, xv1: 1, yv1: -1, sn: 4, sx0: 10, sy0: 100, su0: 1, sx1: 50, sy1: 60, su1: 1, sx2: 150, sy2: 120, su2: 0, sx3: 250, sy3: 240, su3: 0, x0: 0, y0: 1, k: 0, hasTan: 1, tx1: 50, ty1: 100, tx2: 150, ty2: 100, cx: 100, cy: 100}, s: {}, t: 0},
  {p: {n: 0, sn: 0, x0: 0, y0: 0, k: 1, hasTan: 0, cx: 0, cy: 0}, s: {}, t: 0},
];
