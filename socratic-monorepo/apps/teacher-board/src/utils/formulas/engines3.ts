import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hArrow, hCurve, hLine, hRing, hSpan, hTag} from './hl';
import type {FCtx, Theory} from './types';

/**
 * Công thức cho các engine vật lí SVG có trạng thái riêng (PhysEngines): con lắc kép, Coriolis, nhiễu xạ N khe.
 * Engine đưa số đo của khung hình (toạ độ SVG) vào `ctx.p`; hình làm nổi là Shape[] vẽ bằng MarkLayer.
 */
export const ENGINE3_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE3_CTX: Record<string, FCtx[]> = {};

// ================================================================== Con lắc kép
// p: ox, oy (trục), ax1, ay1, ax2, ay2 (quả nặng con lắc A, toạ độ SVG), bx2, by2 (quả cuối con lắc B), th1, th2 (độ), L2, m2, damp, drift, sep, E
ENGINE3_THEORIES.ENGINE_DOUBLE_PENDULUM = {
  intro: 'Hai con lắc kép thả lệch nhau 0,001 rad. Chạm đại lượng để thấy thanh, quả nặng hoặc khoảng cách giữa hai quả cuối.',
  lines: [
    {title: 'Góc lệch so với phương thẳng đứng', tex: `${t('th1', '\\theta_1')},\\ ${t('th2', '\\theta_2')}`},
    {title: 'Cơ năng toàn phần', tex: `${t('E', 'E')} = \\tfrac12 (m_1+m_2) L_1^2\\dot\\theta_1^2 + \\tfrac12 m_2 L_2^2\\dot\\theta_2^2 + m_2 L_1 L_2 \\dot\\theta_1\\dot\\theta_2\\cos(\\theta_1-\\theta_2) + U`},
    {title: 'Tỉ số hai thanh và hai khối lượng', tex: `${t('L2', 'L_2/L_1')},\\quad ${t('m2', 'm_2/m_1')}`},
    {title: 'Hỗn loạn: sai lệch nhỏ khuếch đại nhanh', tex: `${t('sep', '\\delta(t)')} \\approx \\delta_0\\, e^{\\lambda t}\\ (\\lambda > 0)`},
  ],
  terms: {
    th1: ft('Góc θ₁', 'Góc của thanh thứ nhất so với phương thẳng đứng hướng xuống; đây là bậc tự do thứ nhất của hệ.', ['rod1'], (c) => V(c.p.th1, '°')),
    th2: ft('Góc θ₂', 'Góc của thanh thứ hai, đo cũng so với phương thẳng đứng chứ không phải so với thanh thứ nhất.', ['rod2'], (c) => V(c.p.th2, '°')),
    E: ft('Cơ năng E', 'Tổng động năng và thế năng của cả hệ. Khi không có cản nhớt, cơ năng bảo toàn; sai số nhỏ hiển thị bên dưới do phương pháp số RK4.', ['bobs'], (c) => V(c.p.drift * 100, '% sai số')),
    L2: ft('Tỉ số chiều dài L₂/L₁', 'Thanh dưới dài hơn thì quả cuối quét vùng rộng hơn; hệ vẫn hỗn loạn với mọi tỉ số này khi thả từ góc lớn.', ['rod2'], (c) => V(c.p.L2)),
    m2: ft('Tỉ số khối lượng m₂/m₁', 'Khối lượng quả dưới so với quả trên; quả dưới nặng thì kéo thanh trên mạnh hơn.', ['bobs'], (c) => V(c.p.m2)),
    sep: ft('Khoảng cách δ giữa hai quả cuối', 'Hai con lắc chỉ khác nhau 0,001 rad ban đầu; nếu hệ hỗn loạn khoảng cách này tăng gần theo hàm mũ rồi vượt mét, đó là "hiệu ứng cánh bướm".', ['gap'], (c) => V(c.p.sep, 'm')),
  },
  marks: {
    rod1: (c) => hAll(hLine(c.p.ox, c.p.oy, c.p.ax1, c.p.ay1, {w: 5}), hLine(c.p.ox, c.p.oy, c.p.ox, c.p.oy + 60, {w: 2.5, dash: '5 4'}), hTag(c.p.ox + 14, c.p.oy + 40, `θ₁ = ${nf(c.p.th1, 3)}°`, {anchor: 'start'})),
    rod2: (c) => hAll(hLine(c.p.ax1, c.p.ay1, c.p.ax2, c.p.ay2, {w: 5}), hLine(c.p.ax1, c.p.ay1, c.p.ax1, c.p.ay1 + 50, {w: 2.5, dash: '5 4'}), hTag(c.p.ax1 + 14, c.p.ay1 + 40, `θ₂ = ${nf(c.p.th2, 3)}°`, {anchor: 'start'})),
    bobs: (c) => hAll(hRing(c.p.ax1, c.p.ay1, 15), hRing(c.p.ax2, c.p.ay2, 15)),
    gap: (c) => hAll(hRing(c.p.ax2, c.p.ay2, 14), hRing(c.p.bx2, c.p.by2, 14), hSpan(c.p.ax2, c.p.ay2, c.p.bx2, c.p.by2, `δ = ${nf(c.p.sep, 3)} m`, 14)),
  },
};
ENGINE3_CTX.ENGINE_DOUBLE_PENDULUM = [
  {p: {ox: 190, oy: 128, ax1: 250, ay1: 170, ax2: 290, ay2: 230, bx2: 300, by2: 220, th1: 30, th2: 20, L2: 1, m2: 1, damp: 0, drift: 0.0001, sep: 0.2}, s: {}, t: 0},
];

// ================================================================== Coriolis
// p: cx, cy, sc, R (px đĩa), omega, v, aCor, tHit, dev (độ), rot (1 = hệ quay), bx, by (bóng), vx, vy (đầu mũi tên vận tốc), fx, fy (đầu mũi tên F_Cor), hasVec
ENGINE3_THEORIES.ENGINE_CORIOLIS = {
  intro: 'Bóng được bắn thẳng từ tâm đĩa. Ở hệ quay quỹ đạo cong vì lực quán tính Coriolis; ở hệ quán tính nó vẫn thẳng.',
  lines: [
    {title: 'Gia tốc Coriolis (v ⟂ ω)', tex: `${t('a', 'a_{Cor}')} = 2\\,${t('w', '\\omega')}\\,${t('v', 'v')}`},
    {title: 'Lực quán tính Coriolis', tex: `\\vec F_{Cor} = -2m\\,${t('F', '\\vec\\omega\\times\\vec v')}`},
    {title: 'Thời gian tới mép đĩa', tex: `${t('tH', 't')} \\approx \\dfrac{${t('R', 'R')}}{v}`},
    {title: 'Góc lệch quỹ đạo quan sát', tex: `${t('dev', '\\varphi')} = \\omega\\, t`},
  ],
  terms: {
    w: ft('Tốc độ góc ω', 'Đĩa quay với ω (rad/s); ω > 0 là quay ngược chiều kim đồng hồ. Đổi dấu ω thì chiều lệch đổi theo.', ['disk'], (c) => V(c.p.omega, 'rad/s')),
    v: ft('Tốc độ bắn v', 'Vận tốc của bóng so với mặt đất (trong hệ quán tính) là không đổi; mũi tên xanh là vận tốc quan sát trên đĩa.', ['vel'], (c) => V(c.p.v, 'm/s')),
    a: ft('Gia tốc Coriolis', 'Gia tốc biểu kiến vuông góc với vận tốc trong hệ quay, độ lớn 2ωv; mũi tên tím là hướng lực Coriolis (lệch phải khi ω > 0).', ['fcor'], (c) => V(c.p.aCor, 'm/s²')),
    F: ft('Tích có hướng ω × v', 'Lực Coriolis vuông góc cả trục quay lẫn vận tốc, nên không sinh công và chỉ làm cong quỹ đạo, không đổi tốc độ.', ['fcor']),
    R: ft('Bán kính đĩa R', 'Khoảng từ tâm đến mép đĩa; bóng đi hết quãng R thì ra khỏi đĩa.', ['radius'], (c) => V(c.p.R / c.p.sc, 'm')),
    tH: ft('Thời gian tới mép', 'Thời gian bóng đi từ tâm tới mép đĩa với tốc độ v không đổi trong hệ quán tính.', ['radius'], (c) => V(c.p.tHit, 's')),
    dev: ft('Góc lệch φ', 'Trong thời gian t đĩa quay thêm góc ωt nên đường thẳng trong hệ quán tính hiện thành đường cong lệch góc ấy trong hệ quay.', ['ballp'], (c) => V(Math.abs(c.p.dev), '°')),
  },
  marks: {
    disk: (c) => hAll(hRing(c.p.cx, c.p.cy, c.p.R, 4), hTag(c.p.cx, c.p.cy - c.p.R - 8, `ω = ${nf(c.p.omega, 3)} rad/s`)),
    vel: (c) => (c.p.hasVec ? hArrow(c.p.bx, c.p.by, c.p.vx, c.p.vy, {w: 5}) : hRing(c.p.bx, c.p.by, 14)),
    fcor: (c) => (c.p.hasVec ? hArrow(c.p.bx, c.p.by, c.p.fx, c.p.fy, {w: 5}) : hRing(c.p.bx, c.p.by, 14)),
    radius: (c) => hAll(hSpan(c.p.cx, c.p.cy, c.p.cx + c.p.R, c.p.cy, 'R', 14)),
    ballp: (c) => hRing(c.p.bx, c.p.by, 14),
  },
};
ENGINE3_CTX.ENGINE_CORIOLIS = [
  {p: {cx: 200, cy: 150, sc: 34, R: 136, omega: 0.6, v: 3, aCor: 3.6, tHit: 1.3, dev: 25, rot: 1, bx: 250, by: 120, vx: 280, vy: 100, fx: 270, fy: 160, hasVec: 1}, s: {}, t: 0},
  {p: {cx: 200, cy: 150, sc: 34, R: 136, omega: 0, v: 3, aCor: 0, tHit: 1.3, dev: 0, rot: 0, bx: 250, by: 120, vx: 0, vy: 0, fx: 0, fy: 0, hasVec: 0}, s: {}, t: 0},
];

// ================================================================== Nhiễu xạ N khe (Fraunhofer)
// p: N, d, b (μm), lam (nm), smax, secondary, hw, nOrd, o{i} (sinθ bậc i), m{i} (bậc), x0, kx (SVG: x = 20 + (s + smax)/(2smax)·520), y0 = 170, ky = 140
const fx = (c: FCtx, s: number) => 20 + ((s + c.p.smax) / (2 * c.p.smax)) * 520;
const fy = (I: number) => 170 - I * 140;
ENGINE3_THEORIES.ENGINE_FRAUNHOFER = {
  intro: 'Cường độ là tích của đường bao nhiễu xạ một khe (cam đứt) và thừa số giao thoa N khe; chạm một đại lượng để thấy phần tương ứng.',
  lines: [
    {title: 'Cường độ', tex: `I(\\theta) = I_0 \\left(\\dfrac{\\sin\\beta}{\\beta}\\right)^2 \\left(\\dfrac{\\sin N\\gamma}{N\\sin\\gamma}\\right)^2`},
    {title: 'Cực đại chính', tex: `${t('d', 'd')}\\sin\\theta = ${t('m', 'm')}\\,${t('lam', '\\lambda')}\\quad (m = 0, \\pm1, \\dots)`},
    {title: 'Số cực đại phụ giữa hai cực đại chính', tex: `${t('N', 'N')} - 2`},
    {title: 'Độ rộng cực đại chính', tex: `\\Delta(\\sin\\theta) \\approx \\dfrac{\\lambda}{${t('Nd', 'N d')}}`},
    {title: 'Bậc bị khuyết', tex: `m = k\\,\\dfrac{d}{${t('b', 'b')}}\\ \\Rightarrow\\ I = 0\\ (\\text{trùng cực tiểu nhiễu xạ})`},
  ],
  terms: {
    d: ft('Chu kì khe d', 'Khoảng cách giữa hai khe liên tiếp; d càng lớn thì các cực đại chính càng sát nhau (sinθ = mλ/d).', ['orders'], (c) => V(c.p.d, 'μm')),
    m: ft('Bậc m', 'Số nguyên đếm các cực đại chính tính từ vân trung tâm m = 0; hai khe sát tạo một vân sáng đúng khi hiệu đường đi là mλ.', ['orders'], (c) => V(c.p.nOrd, 'bậc trong khung')),
    lam: ft('Bước sóng λ', 'Màu ánh sáng quyết định khoảng cách vân: λ lớn (đỏ) cho vân thưa hơn λ nhỏ (tím). Số nm hiện trên thanh trượt.', ['orders'], (c) => V(c.p.lam, 'nm')),
    N: ft('Số khe N', 'Giữa hai cực đại chính liên tiếp có N − 2 cực đại phụ rất yếu; N càng lớn cực đại chính càng sắc và sáng.', ['sec'], (c) => V(c.p.secondary, 'cực đại phụ')),
    Nd: ft('Bề rộng toàn cách tử N·d', 'Cực đại chính hẹp theo 1/(N d): cách tử càng rộng thì vạch càng sắc, là cơ sở để phân biệt hai bước sóng sát nhau.', ['central'], (c) => V(c.p.hw, undefined, 'Δ(sin θ)')),
    b: ft('Độ rộng khe b', 'Mỗi khe nhiễu xạ tạo đường bao (sin β/β)² kéo rộng khi b nhỏ; các bậc rơi vào cực tiểu của đường bao bị khuyết (dấu ✕).', ['env'], (c) => V(c.p.b, 'μm')),
  },
  marks: {
    orders: (c) => hAll(...Array.from({length: c.p.nOrd}, (_, i) => hRing(fx(c, c.p[`o${i}`]), fy(c.p[`oi${i}`]), 7))),
    sec: (c) => hAll(hSpan(fx(c, 0), 186, fx(c, c.p.s1), 186, `${c.p.secondary} cực đại phụ`, 8)),
    central: (c) => hAll(hSpan(fx(c, -c.p.hw), 150, fx(c, c.p.hw), 150, `Δ(sinθ) = ${nf(c.p.hw, 3)}`, 8)),
    env: (c) => {
      const pts: [number, number][] = Array.from({length: 121}, (_, i) => {
        const s = -c.p.smax + (2 * c.p.smax * i) / 120;
        const beta = (Math.PI * c.p.b * s) / (c.p.lam * 1e-3);
        const E = Math.abs(beta) < 1e-9 ? 1 : (Math.sin(beta) / beta) ** 2;
        return [fx(c, s), fy(E)];
      });
      return hCurve(pts, 4);
    },
  },
};
ENGINE3_CTX.ENGINE_FRAUNHOFER = [
  {p: {N: 5, d: 4, b: 1, lam: 600, smax: 0.7, secondary: 3, s1: 0.15, hw: 0.03, nOrd: 3, o0: -0.15, oi0: 0.9, o1: 0, oi1: 1, o2: 0.15, oi2: 0.9}, s: {}, t: 0},
];
