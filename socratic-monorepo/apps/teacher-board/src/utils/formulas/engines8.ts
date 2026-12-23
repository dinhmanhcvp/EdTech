import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hGuide, hPoly, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho các engine sinh học/toán nâng cao có trạng thái riêng, đợt 8: Lotka–Volterra. */
export const ENGINE8_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE8_CTX: Record<string, FCtx[]> = {};

// ================================================================== Lotka–Volterra
// p: al, be, ga, de, x0, y0, T (chu kì); ex, ey (cân bằng, SVG), ix, iy (điểm đầu, SVG), eqx, eqy (giá trị); showT, showP; sn, tx{i}, tp{i} (con mồi), tq{i} (thú săn); pn, ox{i}, oy{i}; px0, py0, pw, ph (khung pha SVG)
const curve = (c: FCtx, key: string): [number, number][] => Array.from({length: c.p.sn ?? 0}, (_, i) => [c.p[`tx${i}`], c.p[`${key}${i}`]] as [number, number]);
ENGINE8_THEORIES.ENGINE_LOTKA = {
  intro: 'Con mồi sinh sản nhưng bị ăn; thú săn chết dần nếu thiếu mồi. Hai số lượng dao động lệch pha quanh điểm cân bằng; chạm một đại lượng để thấy nó trên hình.',
  lines: [
    {title: 'Con mồi', tex: `\\dfrac{dx}{dt} = ${t('al', '\\alpha')}\\,x - ${t('be', '\\beta')}\\,x\\,y`},
    {title: 'Thú săn', tex: `\\dfrac{dy}{dt} = -${t('ga', '\\gamma')}\\,y + ${t('de', '\\delta')}\\,x\\,y`},
    {title: 'Điểm cân bằng (dx/dt = dy/dt = 0)', tex: `\\left(${t('xs', 'x^* = \\dfrac{\\gamma}{\\delta}')};\\ ${t('ys', 'y^* = \\dfrac{\\alpha}{\\beta}')}\\right)`},
    {title: 'Chu kì dao động (gần đúng khi biên độ nhỏ)', tex: `${t('T', 'T')} \\approx \\dfrac{2\\pi}{\\sqrt{\\alpha\\gamma}}`},
    {title: 'Điều kiện đầu', tex: `${t('xy0', '(x_0;\\ y_0)')}`},
  ],
  terms: {
    al: ft('Tốc độ sinh mồi α', 'Nếu không có thú săn, con mồi tăng theo hàm mũ với tốc độ α (thức ăn không hạn chế). Đường xanh lục là con mồi theo thời gian.', ['prey'], (c) => V(c.p.al, '1/đơn vị t')),
    be: ft('Hiệu suất săn mồi β', 'Mỗi lần gặp nhau (tỉ lệ với x·y) có một phần con mồi bị ăn; β lớn thì mồi hao nhanh. Quyết định mức thú săn y* = α/β ở cân bằng.', ['ystar'], (c) => V(c.p.be)),
    ga: ft('Tử vong thú săn γ', 'Thiếu mồi thì thú săn giảm theo hàm mũ với tốc độ γ. Đường đỏ là thú săn; γ cũng quyết định x* = γ/δ.', ['pred'], (c) => V(c.p.ga, '1/đơn vị t')),
    de: ft('Hiệu suất chuyển hóa δ', 'Mỗi con mồi ăn được chuyển thành một phần thú săn mới; δ lớn thì thú săn tăng nhanh khi có mồi.', ['xstar'], (c) => V(c.p.de)),
    xs: ft('Con mồi ở cân bằng x*', 'Số con mồi đủ nuôi một lượng thú săn không đổi (x* = γ/δ). Đường thẳng đứng nét đứt trong mặt phẳng pha.', ['xstar'], (c) => V(c.p.eqx)),
    ys: ft('Thú săn ở cân bằng y*', 'Số thú săn làm con mồi vừa đủ sinh sản bù phần bị ăn (y* = α/β). Đường ngang nét đứt trong mặt phẳng pha.', ['ystar'], (c) => V(c.p.eqy)),
    T: ft('Chu kì T', 'Thời gian một vòng dao động: dân số thú săn đạt đỉnh chậm hơn con mồi một phần tư chu kì. Công thức chỉ gần đúng khi dao động nhỏ; vòng lớn có chu kì dài hơn (số bên cạnh đo trên chính đồ thị).', ['time'], (c) => V(c.p.T, 'đơn vị t')),
    xy0: ft('Điều kiện đầu (x₀; y₀)', 'Điểm xuất phát của quỹ đạo trên mặt phẳng pha; mỗi điểm đầu cho một vòng kín riêng quanh cân bằng, không bao giờ cắt nhau.', ['init'], (c) => V(c.p.x0, undefined, `y_0 = ${nf(c.p.y0, 3)}`)),
  },
  marks: {
    prey: (c) => (c.p.showT === 1 ? hPoly(curve(c, 'tp'), {close: false, w: 5}) : hTag(c.p.ex, c.p.ey - 16, 'xem chế độ thời gian')),
    pred: (c) => (c.p.showT === 1 ? hPoly(curve(c, 'tq'), {close: false, w: 5}) : hTag(c.p.ex, c.p.ey - 16, 'xem chế độ thời gian')),
    time: (c) => (c.p.showT === 1 ? hAll(hTag(c.p.tx0 + 120, 60, `T ≈ ${nf(c.p.T, 3)}`), hPoly(curve(c, 'tp'), {close: false, w: 3})) : hRing(c.p.ex, c.p.ey, 14)),
    xstar: (c) => (c.p.showP === 1 ? hAll(hGuide(c.p.ex, c.p.py0 - c.p.ph, c.p.ex, c.p.py0), hRing(c.p.ex, c.p.ey, 12)) : []),
    ystar: (c) => (c.p.showP === 1 ? hAll(hGuide(c.p.px0, c.p.ey, c.p.px0 + c.p.pw, c.p.ey), hRing(c.p.ex, c.p.ey, 12)) : []),
    init: (c) => (c.p.showP === 1 ? hAll(hRing(c.p.ix, c.p.iy, 11), c.p.pn >= 3 ? hPoly(Array.from({length: c.p.pn}, (_, i) => [c.p[`ox${i}`], c.p[`oy${i}`]] as [number, number]), {close: true, fill: false, w: 3}) : []) : []),
  },
};
ENGINE8_CTX.ENGINE_LOTKA = [
  {p: {al: 1, be: 0.1, ga: 1, de: 0.05, x0: 15, y0: 8, T: 6.28, eqx: 20, eqy: 10, ex: 200, ey: 100, ix: 150, iy: 150, showT: 1, showP: 1, px0: 290, py0: 235, pw: 190, ph: 200, sn: 3, tx0: 40, tx1: 80, tx2: 120, tp0: 100, tp1: 60, tp2: 120, tq0: 200, tq1: 150, tq2: 100, pn: 3, ox0: 250, oy0: 100, ox1: 300, oy1: 140, ox2: 280, oy2: 200}, s: {}, t: 0},
  {p: {al: 1, be: 0.1, ga: 1, de: 0.05, x0: 15, y0: 8, T: 6, eqx: 20, eqy: 10, ex: 200, ey: 100, ix: 150, iy: 150, showT: 0, showP: 0, sn: 0, pn: 0, px0: 0, py0: 0, pw: 0, ph: 0}, s: {}, t: 0},
];
