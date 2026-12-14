import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hArrow, hCurve, hLine, hPoly, hRect, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho các engine STEM SVG/DOM có trạng thái riêng, đợt 5: cân bằng Le Chatelier. */
export const ENGINE5_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE5_CTX: Record<string, FCtx[]> = {};

// ================================================================== Le Chatelier: 2NO₂ ⇌ N₂O₄
// p: Kp, Q (∞ → 1e9), cNO2, cN2O4, press (atm), V (L), Tc (°C), shift (1 thuận, −1 nghịch, 0 cân bằng), py (mép trên khí), gh (cao khí)
const lc = (c: FCtx) => ({gas: [96, c.p.py, 208, c.p.gh] as const});
ENGINE5_THEORIES.ENGINE_LE_CHATELIER = {
  intro: 'Nén, giãn hoặc đổi nhiệt độ là "tác động"; cân bằng chuyển dịch để chống lại tác động đó. Chạm đại lượng để thấy nó trong xi lanh.',
  lines: [
    {title: 'Hằng số cân bằng Kp', tex: `${t('Kp', 'K_p')} = \\dfrac{p_{N_2O_4}}{p_{NO_2}^{\\,2}}`},
    {title: 'Thương số phản ứng', tex: `${t('Q', 'Q_p')} = \\dfrac{p_{N_2O_4}}{p_{NO_2}^{\\,2}}\\ \\text{(tại thời điểm đang xét)}`},
    {title: 'So sánh Q và K', tex: `${t('dir', 'Q_p < K_p \\Rightarrow \\text{thuận};\\ Q_p > K_p \\Rightarrow \\text{nghịch}')}`},
    {title: 'Áp suất khí', tex: `${t('p', 'p')} = \\dfrac{n_{tổng}\\,R\\,T}{${t('Vv', 'V')}}`},
    {title: 'Nhiệt độ', tex: `2NO_2 \\rightleftharpoons N_2O_4,\\ \\Delta H = -57{,}2\\text{ kJ}:\\ ${t('T', 'T')}\\uparrow \\Rightarrow \\text{chiều nghịch (thu nhiệt)}`},
  ],
  terms: {
    Kp: ft('Hằng số cân bằng Kp', 'Chỉ phụ thuộc nhiệt độ. Phản ứng thuận tỏa nhiệt nên đun nóng làm Kp giảm, cân bằng lệch về NO₂ (nâu) nhiều hơn.', ['gas'], (c) => V(c.p.Kp)),
    Q: ft('Thương số phản ứng Qp', 'Tính từ áp suất riêng phần tại thời điểm đang xét. Ngay sau khi nén, Qp ≠ Kp nên hệ chưa cân bằng và mới bắt đầu chuyển dịch.', ['gas'], (c) => V(c.p.Q > 1e8 ? 'rất lớn' : c.p.Q)),
    dir: ft('Chiều chuyển dịch', 'Qp < Kp: sản phẩm còn ít, phản ứng đi thuận (màu nâu nhạt dần). Qp > Kp: đi nghịch (nâu đậm lên). Qp = Kp: cân bằng.', ['gas'], (c) => V(c.p.shift > 0 ? 'chiều thuận' : c.p.shift < 0 ? 'chiều nghịch' : 'cân bằng')),
    p: ft('Áp suất p', 'Nén piston làm áp suất tăng; hệ chống lại bằng cách chuyển về phía ít mol khí hơn (N₂O₄, 1 mol thay cho 2 mol NO₂), nên màu nhạt bớt sau lúc đầu đậm lên.', ['piston'], (c) => V(c.p.press, 'atm')),
    Vv: ft('Thể tích V', 'Piston đi xuống làm V giảm. Nồng độ mọi khí tăng ngay lập tức (cùng số mol, thể tích nhỏ hơn) nên màu đậm lên trước khi cân bằng kịp chuyển dịch.', ['piston'], (c) => V(c.p.V, 'L')),
    T: ft('Nhiệt độ T', 'Đun nóng thì cân bằng chuyển theo chiều thu nhiệt (nghịch, về NO₂); làm lạnh thì chuyển theo chiều tỏa nhiệt (thuận, về N₂O₄ không màu).', ['gas'], (c) => V(c.p.Tc, '°C')),
  },
  marks: {
    gas: (c) => hRect(lc(c).gas[0], lc(c).gas[1], lc(c).gas[2], lc(c).gas[3], {rx: 2}),
    piston: (c) => hAll(hRect(90, c.p.py - 14, 220, 14), hArrow(350, c.p.py - 40, 350, c.p.py - 4, {w: 4}), hTag(350, c.p.py - 48, `V = ${nf(c.p.V, 3)} L`)),
  },
};
ENGINE5_CTX.ENGINE_LE_CHATELIER = [{p: {Kp: 0.05, Q: 0.04, cNO2: 0.01, cN2O4: 0.005, press: 1, V: 1.5, Tc: 25, shift: 1, py: 100, gh: 175}, s: {}, t: 0}];

const pts = (c: FCtx, k: string, n = `${k}n`): [number, number][] => Array.from({length: c.p[n] ?? 0}, (_, i) => [c.p[`${k}x${i}`], c.p[`${k}y${i}`]] as [number, number]);

// ================================================================== Quy hoạch tuyến tính
// p: rn, rx{i}, ry{i} (đa giác miền nghiệm, toạ độ SVG); vn, vx{i}, vy{i}, vv{i} (đỉnh + giá trị F); has (có hàm mục tiêu), a, b, c0, F0 (mức đang chọn), lv (1 nếu có đường mức), l1x,l1y,l2x,l2y; best (1), bx, by, bF, max (1 = lớn nhất)
ENGINE5_THEORIES.ENGINE_LP = {
  intro: 'Miền nghiệm là giao của các nửa mặt phẳng; giá trị lớn nhất hoặc nhỏ nhất của F đạt tại một đỉnh của miền. Kéo đường mức để kiểm tra.',
  lines: [
    {title: 'Mỗi ràng buộc là một nửa mặt phẳng', tex: `${t('k', 'ax + by \\le c')}`},
    {title: 'Miền nghiệm', tex: `${t('reg', '\\mathcal{D}')} = \\bigcap_i \\{(x;y)\\mid a_ix + b_iy \\le c_i\\}`},
    {title: 'Hàm mục tiêu', tex: `${t('F', 'F(x;y) = ax + by + c_0')}`, when: (c) => c.p.has === 1},
    {title: 'Đường mức', tex: `${t('lvl', 'ax + by = F_0')}`, when: (c) => c.p.lv === 1},
    {title: 'Tối ưu tại đỉnh', tex: `${t('opt', 'F_{opt}')} = \\max\\ (\\text{hoặc }\\min)\\ F(\\text{đỉnh})`, when: (c) => c.p.best === 1},
  ],
  terms: {
    k: ft('Một ràng buộc', 'Đường thẳng ax + by = c chia mặt phẳng làm hai nửa; bất đẳng thức chọn một nửa. Mỗi ràng buộc có màu riêng trong danh sách bên dưới và trên hình.', ['reg']),
    reg: ft('Miền nghiệm', 'Tập mọi điểm thỏa đồng thời các ràng buộc: là một đa giác lồi (có thể không bị chặn). Các điểm ngoài miền không được chọn.', ['reg']),
    F: ft('Hàm mục tiêu F', 'Biểu thức cần tìm giá trị lớn nhất hoặc nhỏ nhất; mỗi đỉnh của miền có một giá trị F ghi cạnh đỉnh.', ['verts']),
    lvl: ft('Đường mức F = F₀', 'Tập các điểm cho F cùng giá trị F₀: là các đường thẳng song song. Tịnh tiến đường mức theo hướng làm F tăng; vị trí cuối còn chạm miền chính là đỉnh tối ưu.', ['level'], (c) => V(c.p.F0)),
    opt: ft('Giá trị tối ưu', 'Vì F là hàm bậc nhất nên cực trị trên miền đa giác lồi đạt tại đỉnh. Ta tính F tại mọi đỉnh rồi chọn lớn nhất hoặc nhỏ nhất.', ['best'], (c) => V(c.p.bF)),
  },
  marks: {
    reg: (c) => (c.p.rn >= 3 ? hPoly(pts(c, 'r', 'rn')) : []),
    verts: (c) => hAll(...Array.from({length: c.p.vn ?? 0}, (_, i) => hRing(c.p[`vx${i}`], c.p[`vy${i}`], 11))),
    level: (c) => (c.p.lv === 1 ? hLine(c.p.l1x, c.p.l1y, c.p.l2x, c.p.l2y, {w: 5}) : []),
    best: (c) => (c.p.best === 1 ? hAll(hRing(c.p.bx, c.p.by, 14), hTag(c.p.bx, c.p.by - 20, `F = ${nf(c.p.bF, 3)}`)) : []),
  },
};
ENGINE5_CTX.ENGINE_LP = [
  {p: {rn: 3, rx0: 10, ry0: 10, rx1: 200, ry1: 10, rx2: 10, ry2: 200, vn: 3, vx0: 10, vy0: 10, vx1: 200, vy1: 10, vx2: 10, vy2: 200, has: 1, F0: 5, lv: 1, l1x: 0, l1y: 0, l2x: 100, l2y: 100, best: 1, bx: 200, by: 10, bF: 8}, s: {}, t: 0},
  {p: {rn: 0, vn: 0, has: 0, lv: 0, best: 0}, s: {}, t: 0},
];

// ================================================================== Mạng nhện (dãy truy hồi xₙ₊₁ = f(xₙ))
// p: dx1, dy1, dx2, dy2 (đường y = x, SVG); fn, fx{i}, fy{i}, fs{i} (điểm bất động, độ dốc f′); pn, px{i}, py{i} (đường mạng nhện); x0x, x0y; behav (1 hội tụ, 2 chu kì, 3 hỗn loạn, 4 phân kì), period, limit
ENGINE5_THEORIES.ENGINE_COBWEB = {
  intro: 'Từ xₙ dựng lên đồ thị tới f(xₙ), rồi sang đường y = x để lấy xₙ₊₁. Điểm bất động nằm ở chỗ đồ thị cắt đường y = x.',
  lines: [
    {title: 'Dãy truy hồi', tex: `x_{n+1} = ${t('f', 'f(x_n)')}`},
    {title: 'Điểm bất động', tex: `${t('fix', 'x^* = f(x^*)')}`, when: (c) => (c.p.fn ?? 0) > 0},
    {title: 'Điều kiện ổn định', tex: `${t('stab', "|f'(x^*)| < 1")}\\ \\Rightarrow\\ \\text{dãy hội tụ về }x^*`, when: (c) => (c.p.fn ?? 0) > 0},
    {title: 'Số hạng đầu', tex: `${t('x0', 'x_0')}`},
    {title: 'Hành vi của dãy', tex: `${t('beh', '\\text{hội tụ / chu kì / hỗn loạn / phân kì}')}`},
  ],
  terms: {
    f: ft('Hàm f', 'Quy tắc đưa mỗi số hạng sang số hạng kế tiếp; đường cong xanh trên hình là đồ thị y = f(x).', ['path']),
    fix: ft('Điểm bất động x*', 'Giá trị mà f giữ nguyên: nếu bắt đầu đúng tại x* thì dãy đứng yên. Nằm ở giao điểm của đồ thị với đường y = x.', ['fixed'], (c) => V(c.p.fn, 'điểm bất động')),
    stab: ft("Ổn định: |f′(x*)| < 1", "Độ dốc của đồ thị tại x* có giá trị tuyệt đối nhỏ hơn 1 thì các bước mạng nhện thu nhỏ dần về x* (điểm xanh); lớn hơn 1 thì bị đẩy ra xa (điểm trắng).", ['fixed']),
    x0: ft('Số hạng đầu x₀', 'Điểm xuất phát trên trục hoành (chấm đen). Với hàm ổn định, dãy hội tụ cùng một giới hạn dù x₀ khác nhau trong vùng hút.', ['start']),
    beh: ft('Hành vi của dãy', 'Hội tụ khi mạng nhện xoắn vào một điểm; chu kì k khi lặp qua k điểm; hỗn loạn khi không hội tụ cũng không lặp; phân kì khi ra vô cực.', ['path'], (c) => V(['', 'hội tụ', 'chu kì', 'hỗn loạn', 'phân kì'][c.p.behav] ?? '—')),
  },
  marks: {
    path: (c) => (c.p.pn >= 2 ? hCurve(pts(c, 'p', 'pn'), 3.5) : []),
    fixed: (c) => hAll(hLine(c.p.dx1, c.p.dy1, c.p.dx2, c.p.dy2, {w: 2.5, dash: '6 5'}), ...Array.from({length: c.p.fn ?? 0}, (_, i) => hRing(c.p[`fx${i}`], c.p[`fy${i}`], 11))),
    start: (c) => hRing(c.p.x0x, c.p.x0y, 10),
  },
};
ENGINE5_CTX.ENGINE_COBWEB = [
  {p: {dx1: 36, dy1: 370, dx2: 448, dy2: 14, fn: 2, fx0: 36, fy0: 370, fx1: 300, fy1: 100, pn: 3, px0: 100, py0: 370, px1: 100, py1: 200, px2: 150, py2: 200, x0x: 100, x0y: 370, behav: 1}, s: {}, t: 0},
  {p: {fn: 0, pn: 0, dx1: 0, dy1: 0, dx2: 0, dy2: 0, x0x: 0, x0y: 0, behav: 0}, s: {}, t: 0},
];
