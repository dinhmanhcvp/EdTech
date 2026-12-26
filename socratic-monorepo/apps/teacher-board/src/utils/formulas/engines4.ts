import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hArrow, hCurve, hRect, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/**
 * Công thức cho các engine hóa SVG có trạng thái riêng (ChemEngines): hình học phân tử VSEPR, pin Daniell.
 * Engine đưa số đo của khung hình (toạ độ SVG) vào `ctx.p` và chuỗi (dạng hình học, lai hóa, kim loại) vào `ctx.s`.
 */
export const ENGINE4_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE4_CTX: Record<string, FCtx[]> = {};

// ================================================================== VSEPR
// p: X (số phối tử), E (cặp e riêng), polar (1/0), mu, cx, cy, nL, lx{i}, ly{i}, nP, px{i}, py{i}, dx, dy (đầu mũi tên lưỡng cực); s: shape, hyb, angle
const SP: Record<number, string> = {2: 'sp', 3: 'sp²', 4: 'sp³', 5: 'sp³d', 6: 'sp³d²'};
const ptsOf = (c: FCtx, k: 'l' | 'p') => Array.from({length: c.p[k === 'l' ? 'nL' : 'nP'] ?? 0}, (_, i) => ({x: c.p[`${k}x${i}`], y: c.p[`${k}y${i}`]}));
ENGINE4_THEORIES.ENGINE_VSEPR = {
  intro: 'Các miền electron quanh nguyên tử trung tâm đẩy nhau nên dàn ra xa nhất có thể; chạm một đại lượng để thấy nó trên phân tử, kéo để xoay.',
  lines: [
    {title: 'Số miền electron (số steric)', tex: `${t('SN', 'SN')} = ${t('X', 'X')} + ${t('E', 'E')}`},
    {title: 'Kí hiệu VSEPR', tex: `AX_{${t('X2', 'X')}}E_{${t('E2', 'E')}}`},
    {title: 'Lai hóa của nguyên tử trung tâm', tex: `SN = 2,3,4,5,6 \;\\Rightarrow\; ${t('hyb', 'sp,\\ sp^2,\\ sp^3,\\ sp^3d,\\ sp^3d^2')}`},
    {title: 'Dạng hình học và góc liên kết', tex: `${t('shape', '\\text{dạng hình học}')},\\quad ${t('angle', '\\angle XAX')}`},
    {title: 'Độ phân cực', tex: `${t('mu', '\\vec\\mu')} = \\sum_i \\vec\\mu_i\\ \\Rightarrow\\ \\vec\\mu = 0\\ \\text{(không phân cực)}`},
  ],
  terms: {
    X: ft('Số phối tử X', 'Số nguyên tử liên kết trực tiếp với nguyên tử trung tâm. Liên kết đôi hoặc ba vẫn chỉ tính một miền electron.', ['lig'], (c) => V(c.p.X)),
    X2: ft('Chỉ số X', 'Chỉ số dưới của X trong kí hiệu AXₙEₘ chính là số phối tử.', ['lig'], (c) => V(c.p.X)),
    E: ft('Cặp electron riêng E', 'Cặp electron hóa trị không tham gia liên kết; chiếm chỗ nhiều hơn cặp liên kết nên ép các góc liên kết nhỏ lại.', ['lone'], (c) => V(c.p.E)),
    E2: ft('Chỉ số E', 'Chỉ số dưới của E trong kí hiệu AXₙEₘ là số cặp electron riêng.', ['lone'], (c) => V(c.p.E)),
    SN: ft('Số miền electron SN', 'Tổng miền liên kết và cặp riêng quanh nguyên tử trung tâm; quyết định cách sắp xếp (2 đường thẳng, 3 tam giác phẳng, 4 tứ diện, 5 lưỡng chóp tam giác, 6 bát diện).', ['lig', 'lone'], (c) => V(c.p.X + c.p.E)),
    hyb: ft('Lai hóa', 'Tương ứng số miền electron: 2 → sp, 3 → sp², 4 → sp³, 5 → sp³d, 6 → sp³d².', ['center'], (c) => V(c.s.hyb || SP[c.p.X + c.p.E] || '—')),
    shape: ft('Dạng hình học', 'Dạng của riêng các nguyên tử (không kể cặp electron riêng), ví dụ NH₃ có 4 miền nhưng hình chóp tam giác vì một miền là cặp riêng.', ['lig'], (c) => V(c.s.shape || '—')),
    angle: ft('Góc liên kết', 'Góc giữa hai liên kết từ nguyên tử trung tâm; thực đo thường nhỏ hơn góc lí tưởng khi có cặp riêng (NH₃ ≈ 107°, H₂O ≈ 104,5°).', ['angle'], (c) => V(c.s.angle || '—')),
    mu: ft('Momen lưỡng cực tổng', 'Tổng véc-tơ các lưỡng cực liên kết (hướng về nguyên tử âm điện hơn). Phân tử đối xứng triệt tiêu thành 0 (không phân cực); lệch thì ra véc-tơ khác 0 (phân cực).', ['dip'], (c) => V(c.p.polar ? c.p.mu : 0, undefined, c.p.polar ? 'phân cực' : 'không phân cực')),
  },
  marks: {
    lig: (c) => hAll(...ptsOf(c, 'l').map((q) => hRing(q.x, q.y, 20))),
    lone: (c) => hAll(...ptsOf(c, 'p').map((q) => hRing(q.x, q.y, 20))),
    center: (c) => hRing(c.p.cx, c.p.cy, 28),
    angle: (c) => { const l = ptsOf(c, 'l'); return l.length < 2 ? [] : hAll(hRing(c.p.cx, c.p.cy, 12), l[0] && hArrow(c.p.cx, c.p.cy, l[0].x, l[0].y, {w: 3}), l[1] && hArrow(c.p.cx, c.p.cy, l[1].x, l[1].y, {w: 3})); },
    dip: (c) => (c.p.polar ? hArrow(c.p.cx, c.p.cy, c.p.dx, c.p.dy, {w: 6}) : hAll(hRing(c.p.cx, c.p.cy, 28), hTag(c.p.cx, c.p.cy - 40, 'μ = 0'))),
  },
};
ENGINE4_CTX.ENGINE_VSEPR = [
  {p: {X: 3, E: 1, polar: 1, mu: 1.2, cx: 210, cy: 165, nL: 3, l0x: 160, l0y: 200, l0y_: 0, l1x: 260, l1y: 200, l2x: 210, l2y: 120, nP: 1, p0x: 210, p0y: 140, dx: 200, dy: 230}, s: {shape: 'chóp tam giác', hyb: 'sp³', angle: '107°'}, t: 0},
  {p: {X: 2, E: 0, polar: 0, mu: 0, cx: 210, cy: 165, nL: 2, l0x: 140, l0y: 165, l1x: 280, l1y: 165, nP: 0, dx: 210, dy: 165}, s: {shape: 'đường thẳng', hyb: 'sp', angle: '180°'}, t: 0},
];

// ================================================================== Pin Daniell
// p: E0, E, cA, cC (M), dmA, dmC (mg), aw, cw (bề rộng điện cực), closed (1/0), E0a, E0c; s: an, cat (kí hiệu kim loại)
ENGINE4_THEORIES.ENGINE_DANIELL = {
  intro: 'Anode bị oxi hóa, cathode bị khử; electron đi qua dây, ion qua cầu muối. Chạm một đại lượng để thấy phần tương ứng của pin.',
  lines: [
    {title: 'Suất điện động chuẩn', tex: `${t('E0', 'E^\\circ')} = ${t('E0c', 'E^\\circ_{cathode}')} - ${t('E0a', 'E^\\circ_{anode}')}`},
    {title: 'Phương trình Nernst (ở 25 °C)', tex: `${t('E', 'E')} = E^\\circ - \\dfrac{0{,}0592}{2}\\lg\\dfrac{${t('ca', '[M_a^{2+}]')}}{${t('cc', '[M_c^{2+}]')}}`},
    {title: 'Anode (−): oxi hóa', tex: `${t('an', 'M_a')} \\to M_a^{2+} + 2e^-`},
    {title: 'Cathode (+): khử', tex: `M_c^{2+} + 2e^- \\to ${t('cat', 'M_c')}`},
    {title: 'Khối lượng thay đổi (Faraday)', tex: `${t('dm', 'm')} = \\dfrac{A\\,I\\,t}{n\\,F}`, when: (c) => c.p.closed === 1},
  ],
  terms: {
    E0: ft('Suất điện động chuẩn E°', 'Hiệu thế điện cực chuẩn khi mọi nồng độ ion bằng 1 M (ví dụ pin Zn–Cu: 0,34 − (−0,76) = 1,10 V). Giá trị dương cho biết phản ứng tự xảy ra.', ['both'], (c) => V(c.p.E0, 'V')),
    E0c: ft('Thế điện cực chuẩn cathode', 'Kim loại có thế chuẩn lớn hơn làm cathode (nhận electron).', ['cat'], (c) => V(c.p.E0c, 'V')),
    E0a: ft('Thế điện cực chuẩn anode', 'Kim loại có thế chuẩn nhỏ hơn làm anode (nhường electron).', ['an'], (c) => V(c.p.E0a, 'V')),
    E: ft('Suất điện động thực E', 'Giá trị đo trên vôn kế khi nồng độ khác 1 M. Giảm [ion cathode] hay tăng [ion anode] làm E giảm; khi E = 0 pin hết điện (cân bằng).', ['volt'], (c) => V(c.p.E, 'V')),
    ca: ft('Nồng độ ion ở anode', 'Ion kim loại ở cốc anode; tăng dần khi pin hoạt động vì anode tan ra.', ['beakA'], (c) => V(c.p.cA, 'M')),
    cc: ft('Nồng độ ion ở cathode', 'Ion kim loại ở cốc cathode; giảm dần vì bị khử thành kim loại bám lên điện cực.', ['beakC'], (c) => V(c.p.cC, 'M')),
    an: ft('Anode', 'Điện cực âm: kim loại bị oxi hóa thành ion, điện cực mỏng dần; electron đi ra dây dẫn.', ['an'], (c) => V(c.s.an || '—')),
    cat: ft('Cathode', 'Điện cực dương: ion kim loại nhận electron thành kim loại, điện cực dày dần.', ['cat'], (c) => V(c.s.cat || '—')),
    dm: ft('Δm điện cực', 'Khối lượng kim loại tan ở anode và bám vào cathode, tỉ lệ với điện lượng đã chạy qua (định luật Faraday); số liệu ở khung dưới.', ['both'], (c) => V(c.p.dmC, 'mg')),
  },
  marks: {
    both: () => hAll(hRect(88, 96, 44, 158), hRect(418, 96, 44, 158)),
    an: (c) => hAll(hRect(110 - c.p.aw / 2 - 4, 96, c.p.aw + 8, 158), hAll(hTag(110, 270, '(−) anode'))),
    cat: (c) => hAll(hRect(440 - c.p.cw / 2 - 4, 96, c.p.cw + 8, 158), hAll(hTag(440, 270, '(+) cathode'))),
    volt: () => hRing(280, 40, 26),
    beakA: () => hRect(40, 130, 190, 165, {rx: 10}),
    beakC: () => hRect(330, 130, 190, 165, {rx: 10}),
  },
};
ENGINE4_CTX.ENGINE_DANIELL = [{p: {E0: 1.1, E: 1.08, cA: 1, cC: 1, dmA: -5, dmC: 5, aw: 22, cw: 22, closed: 1, E0a: -0.76, E0c: 0.34}, s: {an: 'Zn', cat: 'Cu'}, t: 0}];
