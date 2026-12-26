import type {Shape} from '../presets/types';
import {C} from '../presets/sceneKit';
import {closestApproach, effectiveK, electromagnet, emfPeak, lorentzPeriod, lorentzRadius, scatterAngle, vRmsN2, wireField, wireForcePerLength} from '../presets/lyScene2';
import {lorentzAngle} from '../presets/physKit';
import {emGripAt} from '../presets/electromagnetDraw';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, circlesOf, hAll, hArrow, hDisc, hGuide, hRect, hRing, hSpan, hTag, linesOf, lit, litAll, polysOf, textsOf} from './hl';

/** Công thức Vật lí 5: chất khí, chuyển thể, từ trường, cảm ứng điện từ, tán xạ α, phân hạch. */
export const LY5_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Mô hình động học phân tử của chất khí
const dots = (c: FCtx, color?: string) => circlesOf(c, color).filter((q) => q.r === 4.2);
LY5_THEORIES.PHYS_KINETIC_GAS_PARTICLES = {
  intro: 'Các chấm là phân tử khí đang va chạm với thành bình; thành bên phải (xám) có thể dời để đổi thể tích.',
  lines: [
    {title: 'Phương trình trạng thái (khí lí tưởng)', tex: `${t('p', 'p')}\\,${t('V', 'V')} = ${t('N', 'N')}\\,${t('k', 'k')}\\,${t('T', 'T')}`},
    {title: 'Động năng tịnh tiến trung bình và tốc độ căn quân phương', tex: `${t('Wd', `\\overline{W_{\\text{đ}}} = \\tfrac32\\,k\\,${t('T', 'T')}`)}\\qquad ${t('vrms', `v_{rms} = \\sqrt{\\dfrac{3RT}{M}}`)}`},
  ],
  terms: {
    p: ft('Áp suất p', 'Lực trung bình mà các phân tử va chạm vào thành bình tác dụng lên mỗi đơn vị diện tích. Nhiều va chạm hơn hoặc va chạm mạnh hơn thì áp suất lớn hơn. Số trong ô là áp suất so với trạng thái đầu (N = 40, T = 300 K, V = 320).', ['wall'], (c) => V((c.p.N * c.p.T) / c.p.V / ((40 * 300) / 320), undefined, 'so với trạng thái đầu')),
    V: ft('Thể tích V', 'Thể tích bình chứa khí (ở đây thể hiện bằng chiều rộng bình). Cùng số hạt và nhiệt độ, thể tích nhỏ hơn thì hạt va vào thành thường xuyên hơn nên áp suất lớn hơn.', ['width'], (c) => V(c.p.V, 'đvtđ')),
    N: ft('Số hạt N', 'Số phân tử khí trong bình. Gấp đôi số hạt (cùng V, T) thì áp suất gấp đôi.', ['particles'], (c) => V(c.p.N)),
    k: ft('Hằng số Boltzmann k', 'k ≈ 1,38·10⁻²³ J/K: cầu nối giữa nhiệt độ và năng lượng của từng phân tử.', [], () => V(1.38e-23, 'J/K')),
    T: ft('Nhiệt độ tuyệt đối T', 'Số đo động năng tịnh tiến trung bình của phân tử (đo bằng kelvin). Nhiệt độ cao thì các chấm chạy nhanh hơn (chuyển sang màu đỏ khi T > 400 K).', ['particles'], (c) => V(c.p.T, 'K')),
    Wd: ft('Động năng tịnh tiến trung bình', 'Bằng (3/2)kT, chỉ phụ thuộc nhiệt độ, không phụ thuộc loại khí. Giá trị ở 300 K khoảng 6,2·10⁻²¹ J.', ['particles'], (c) => V(1.5 * 1.38e-23 * c.p.T * 1e21, '·10⁻²¹ J')),
    vrms: ft('Tốc độ căn quân phương v_rms', 'Căn bậc hai của trung bình bình phương tốc độ các phân tử; ở 300 K, phân tử N₂ chuyển động cỡ 500 m/s dù chuyển động hỗn loạn nên không đi được xa. Giá trị trong ô tính cho khí N₂ (M = 0,028 kg/mol).', ['particles'], (c) => V(vRmsN2(c.p.T), 'm/s')),
  },
  marks: {
    wall: (c) => hAll(hRect(60 + c.p.V, 50, 12, 220, {fill: true}), hTag(66 + c.p.V, 42, 'thành bình')),
    width: (c) => hAll(hSpan(60, 36, 60 + c.p.V, 36, `V ∝ ${nf(c.p.V)}`), hRect(60, 50, c.p.V, 220)),
    particles: (c) => litAll([...dots(c, C.blue), ...dots(c, C.red)]),
  },
};

// ================================================================== Chất rắn, lỏng, khí và chuyển thể
LY5_THEORIES.PHYS_STATES_OF_MATTER = {
  intro: 'Nước ở áp suất thường: dưới 273 K là rắn (băng), từ 273 K đến 373 K là lỏng, trên 373 K là khí (hơi).',
  lines: [
    {title: 'Đổi thang nhiệt độ', tex: `${t('T', 'T')}\\,(\\text{K}) = t\\,(^{\\circ}\\text{C}) + 273`},
    {title: 'Ngưỡng chuyển thể của nước (áp suất khí quyển)', tex: `${t('melt', 'T_{nc} = 273\\,\\text{K}\\;(0^{\\circ}\\text{C})')}\\qquad ${t('boil', 'T_s = 373\\,\\text{K}\\;(100^{\\circ}\\text{C})')}`},
    {title: 'Nhiệt cần để chuyển thể', tex: `${t('Q', 'Q = m\\lambda\\;\\text{ hoặc }\\; Q = mL')}`},
  ],
  terms: {
    T: ft('Nhiệt độ T', 'Nhiệt độ càng cao thì phân tử dao động hoặc chuyển động càng mạnh. Mỗi kelvin bằng một độ C; 0 °C ứng với 273 K.', ['molecules'], (c) => V(c.p.T, 'K', `${nf(c.p.T - 273)} °C`)),
    melt: ft('Nóng chảy ở 273 K', 'Ở nhiệt độ này băng tan thành nước. Trong lúc đang nóng chảy, nhiệt cung cấp dùng để phá liên kết giữa các phân tử (tăng thế năng) nên nhiệt độ giữ nguyên.', ['state'], (c) => V(c.p.T < 273 ? 'đang rắn' : 'đã quá điểm nóng chảy')),
    boil: ft('Sôi ở 373 K', 'Ở áp suất khí quyển chuẩn nước sôi ở 100 °C. Trên ngưỡng này các phân tử thoát hẳn khỏi liên kết và chuyển động hỗn loạn tự do.', ['state'], (c) => V(c.p.T < 373 ? 'chưa sôi' : 'đã thành hơi')),
    Q: ft('Nhiệt chuyển thể Q', 'Nhiệt lượng cần để một khối lượng m chuyển thể mà không đổi nhiệt độ: nóng chảy dùng nhiệt nóng chảy riêng λ, hóa hơi dùng nhiệt hóa hơi riêng L.', ['molecules']),
  },
  marks: {
    molecules: (c) => litAll(circlesOf(c).filter((q) => q.r >= 7 && q.r <= 8)),
    state: (c) => litAll(textsOf(c, /RẮN|LỎNG|KHÍ/)),
  },
};

// ================================================================== Từ trường: lực Lorentz và dây dẫn thẳng
const mg = (c: FCtx) => {
  const r = lorentzRadius(c.p.v * 1e6, c.p.B * 1e-3);
  const rpx = Math.min(130, 60 * (r / 5.7e-3));
  const dir = c.p.pos === 1 ? 1 : -1;
  const cx = 220;
  const cy = 165;
  const ang = (dir * Math.PI) / 2 - dir * lorentzAngle(c.p.B, c.t);
  const x = cx + rpx * Math.cos(ang);
  const y = cy + rpx * Math.sin(ang);
  const d = c.p.d * 18;
  return {r, rpx, dir, cx, cy, ang, x, y, x1: 280 - d / 2, x2: 280 + d / 2, d};
};
LY5_THEORIES.PHYS_MAGNETIC_FIELD = {
  intro: 'Chọn "e⁻ trong từ trường đều" hoặc "Hai dây thẳng song song"; công thức đổi theo hiện tượng.',
  lines: [
    {title: 'Lực Lorentz', tex: `${t('F', 'F')} = ${t('q', '|q|')}\\,${t('v', 'v')}\\,${t('B', 'B')}\\sin\\alpha\\;,\\quad \\alpha = 90^{\\circ}`, when: (c) => c.s.mode === 'lorentz'},
    {title: 'Bán kính và chu kì quỹ đạo tròn', tex: `${t('R', `R = \\dfrac{m\\,${t('v', 'v')}}{${t('q', '|q|')}\\,${t('B', 'B')}}`)}\\qquad ${t('Tper', `T = \\dfrac{2\\pi m}{${t('q', '|q|')}\\,${t('B', 'B')}}`)}`, when: (c) => c.s.mode === 'lorentz'},
    {title: 'Cảm ứng từ của dòng điện thẳng dài', tex: `${t('Bw', `B = 2\\cdot 10^{-7}\\,\\dfrac{${t('I1', 'I_1')}}{${t('d', 'd')}}`)}`, when: (c) => c.s.mode === 'wire'},
    {title: 'Lực giữa hai dòng điện (trên mỗi mét dây)', tex: `${t('Fl', `\\dfrac{F}{\\ell} = 2\\cdot 10^{-7}\\,\\dfrac{${t('I1', 'I_1')}\\,${t('I2', 'I_2')}}{${t('d', 'd')}}`)}`, when: (c) => c.s.mode === 'wire'},
  ],
  terms: {
    F: ft('Lực Lorentz F', 'Lực từ trường tác dụng lên hạt mang điện chuyển động. Luôn vuông góc với vận tốc nên chỉ đổi hướng, không đổi tốc độ và không sinh công; nó đóng vai trò lực hướng tâm của quỹ đạo tròn (mũi tên đỏ).', ['Farrow'], (c) => V(1.602e-19 * c.p.v * 1e6 * c.p.B * 1e-3 * 1e15, 'fN', '10⁻¹⁵ N')),
    q: ft('Độ lớn điện tích |q|', 'Electron hoặc hạt dương có |q| = e = 1,602·10⁻¹⁹ C. Dấu điện tích chỉ quyết định hạt vòng theo chiều nào.', ['particle'], () => V(1.602e-19, 'C')),
    v: ft('Tốc độ v', 'Tốc độ hạt (thanh trượt tính bằng 10⁶ m/s). Không đổi trong từ trường; vận tốc luôn tiếp tuyến với quỹ đạo.', ['varrow'], (c) => V(c.p.v * 1e6, 'm/s')),
    B: ft('Cảm ứng từ B', 'Độ mạnh của từ trường đều. Ở đây B hướng vào trang (các dấu ×). B càng lớn vòng càng nhỏ và hạt quay càng nhanh.', ['field'], (c) => V(c.p.B, 'mT')),
    R: ft('Bán kính quỹ đạo R', 'Từ lực = lực hướng tâm nên q·v·B = m·v²/R. Hạt nhanh hơn thì vòng to hơn; từ trường mạnh hơn thì vòng nhỏ hơn.', ['radius'], (c) => V(mg(c).r * 1000, 'mm')),
    Tper: ft('Chu kì quay T', 'Thời gian hạt quay một vòng. Điều đáng chú ý: T không phụ thuộc tốc độ v (hạt nhanh đi vòng to hơn nhưng vừa đủ để thời gian một vòng như nhau), chỉ phụ thuộc B.', ['particle'], (c) => V(lorentzPeriod(c.p.B * 1e-3) * 1e9, 'ns')),
    I1: ft('Dòng điện I₁', 'Dòng thứ nhất (dây xanh): chấm là dòng đi ra khỏi trang, dấu × là đi vào. Dòng này tạo ra từ trường có đường sức tròn quanh nó.', ['wire1'], (c) => V(c.p.I1, 'A')),
    I2: ft('Dòng điện I₂', 'Dòng thứ hai (dây đỏ). Hai dòng cùng chiều hút nhau, ngược chiều đẩy nhau.', ['wire2'], (c) => V(c.p.I2, 'A')),
    d: ft('Khoảng cách d', 'Khoảng cách hai dây, tính bằng mét trong công thức (thanh trượt tính bằng cm). B và lực đều tỉ lệ nghịch với d.', ['dist'], (c) => V(c.p.d / 100, 'm')),
    Bw: ft('Cảm ứng từ tại dây kia', 'Từ trường do dòng I₁ tạo ra tại vị trí dây thứ hai, cách d. Đường tròn vàng là đường sức đi qua dây 2.', ['circle1'], (c) => V(Math.abs(wireField(c.p.I1, c.p.d / 100)) * 1000, 'mT')),
    Fl: ft('Lực trên mỗi mét dây', 'Dây 2 mang dòng I₂ nằm trong từ trường của dây 1 nên chịu lực từ; theo định luật III Newton dây 1 chịu lực bằng và ngược. Mũi tên xanh lá: hướng vào nhau là hút.', ['Fwire'], (c) => V(Math.abs(wireForcePerLength(c.p.I1, c.p.I2, c.p.d / 100)) * 1000, 'mN/m')),
  },
  marks: {
    particle: (c) => hAll(hDisc(mg(c).x, mg(c).y, 11)),
    field: () => hRect(70, 50, 8 * 55 + 22, 4 * 55 + 22),
    varrow: (c) => {
      const q = mg(c);
      return hArrow(q.x, q.y, q.x + q.dir * Math.sin(q.ang) * 46, q.y - q.dir * Math.cos(q.ang) * 46);
    },
    Farrow: (c) => {
      const q = mg(c);
      const L = Math.hypot(q.cx - q.x, q.cy - q.y) || 1;
      return hArrow(q.x, q.y, q.x + ((q.cx - q.x) / L) * 42, q.y + ((q.cy - q.y) / L) * 42);
    },
    radius: (c) => hAll(hSpan(mg(c).cx, mg(c).cy, mg(c).x, mg(c).y, `R = ${nf(mg(c).r * 1000)} mm`), hRing(mg(c).cx, mg(c).cy, 5)),
    wire1: (c) => hRing(mg(c).x1, 160, 20),
    wire2: (c) => hRing(mg(c).x2, 160, 20),
    dist: (c) => hAll(hSpan(mg(c).x1, 200, mg(c).x2, 200, `d = ${nf(c.p.d)} cm`), hGuide(mg(c).x1, 168, mg(c).x1, 200), hGuide(mg(c).x2, 168, mg(c).x2, 200)),
    circle1: (c) => hAll(hRing(mg(c).x1, 160, Math.max(16, mg(c).d), 3), hRing(mg(c).x2, 160, 8)),
    Fwire: (c) => litAll(arrowsOf(c, C.green)),
  },
};

// ================================================================== Cảm ứng điện từ
const ei = (c: FCtx) => {
  const w = 2 * Math.PI * c.p.f;
  const E0 = emfPeak(c.p.N, c.p.B, c.p.S, c.p.f);
  const Phi0 = c.p.N * c.p.B * c.p.S * 1e-4;
  const gx = 180 + (c.t / 2) * 360;
  return {w, E0, Phi0, th: w * c.t, gx, Phi: Phi0 * Math.cos(w * c.t), e: E0 * Math.sin(w * c.t)};
};
LY5_THEORIES.PHYS_EM_INDUCTION = {
  intro: 'Khung dây quay đều trong từ trường đều: từ thông Φ(t) (xanh) biến thiên, sinh ra suất điện động e(t) (đỏ).',
  lines: [
    {title: 'Từ thông qua khung', tex: `${t('Phi', `\\Phi = ${t('Phi0', `${t('N', 'N')}\\,${t('B', 'B')}\\,${t('S', 'S')}`)}\\cos(${t('w', '\\omega')}t)`)}`},
    {title: 'Suất điện động cảm ứng', tex: `${t('e', `e = -\\dfrac{d\\Phi}{dt}`)} = ${t('E0', `${t('Phi0', 'NBS')}\\,${t('w', '\\omega')}`)}\\sin(\\omega t)\\qquad ${t('w', '\\omega')} = 2\\pi ${t('f', 'f')}`},
    {title: 'Giá trị hiệu dụng', tex: `${t('Eh', `E = \\dfrac{E_0}{\\sqrt 2}`)}`},
  ],
  terms: {
    Phi: ft('Từ thông Φ', 'Số đo "lượng đường sức xuyên qua khung": lớn nhất khi khung vuông góc với đường sức, bằng 0 khi khung song song với đường sức. Đồ thị xanh.', ['gPhi', 'coil'], (c) => V(ei(c).Phi * 1000, 'mWb')),
    Phi0: ft('Từ thông cực đại NBS', 'Từ thông cực đại qua cả N vòng dây: N·B·S (S đổi ra m²: 1 cm² = 10⁻⁴ m²).', ['barrows', 'coil'], (c) => V(ei(c).Phi0 * 1000, 'mWb')),
    N: ft('Số vòng dây N', 'Mỗi vòng cùng chịu biến thiên từ thông nên suất điện động tổng tỉ lệ thuận với N.', ['coil'], (c) => V(c.p.N)),
    B: ft('Cảm ứng từ B', 'Độ mạnh từ trường đều (các mũi tên xanh bên trái).', ['barrows'], (c) => V(c.p.B, 'T')),
    S: ft('Diện tích khung S', 'Diện tích mặt phẳng bao bởi một vòng dây; khung càng rộng càng hứng nhiều đường sức.', ['coil'], (c) => V(c.p.S, 'cm²')),
    w: ft('Tốc độ góc ω', 'Tốc độ quay của khung (rad/s), ω = 2πf. Quay nhanh hơn thì từ thông biến thiên nhanh hơn nên suất điện động lớn hơn.', ['coil'], (c) => V(ei(c).w, 'rad/s')),
    f: ft('Tần số quay f', 'Số vòng khung quay mỗi giây (Hz); cũng là tần số của dòng điện xoay chiều phát ra.', ['gE'], (c) => V(c.p.f, 'Hz')),
    e: ft('Suất điện động cảm ứng e', 'Khi từ thông biến thiên trong khung kín, trong khung xuất hiện suất điện động tốc độ biến thiên của từ thông (dấu trừ theo định luật Lenz: dòng cảm ứng chống lại sự biến thiên). Đồ thị đỏ.', ['gE'], (c) => V(ei(c).e, 'V')),
    E0: ft('Suất điện động cực đại E₀', 'Giá trị lớn nhất của e, đạt khi khung song song đường sức (Φ = 0, nhưng biến thiên nhanh nhất). E₀ = NBSω.', ['gE'], (c) => V(ei(c).E0, 'V')),
    Eh: ft('Giá trị hiệu dụng E', 'Giá trị của suất điện động không đổi tỏa nhiệt bằng suất điện động xoay chiều trên cùng điện trở: E = E₀/√2 ≈ 0,707E₀. Các dụng cụ đo thường hiển thị giá trị này.', ['gE'], (c) => V(ei(c).E0 / Math.SQRT2, 'V')),
  },
  marks: {
    gPhi: (c) => hAll(hRect(180, 20, 360, 130), hGuide(ei(c).gx, 20, ei(c).gx, 150)),
    gE: (c) => hAll(hRect(180, 175, 360, 130), hGuide(ei(c).gx, 175, ei(c).gx, 305)),
    coil: (c) => litAll(linesOf(c, C.orange)),
    barrows: (c) => litAll(arrowsOf(c).filter((a) => a.x1 === 40)),
  },
};

// ================================================================== Nam châm điện + lõi sắt
const em = (c: FCtx) => electromagnet(c.p.N, c.p.I, c.p.x);
LY5_THEORIES.PHYS_ELECTROMAGNET = {
  intro: 'Ống dây (cam) có dòng điện sinh từ trường; đưa lõi sắt (xám) vào thì sắt bị từ hóa, đường sức (xanh) dày lên và B tăng mạnh.',
  lines: [
    {title: 'Từ trường trong ống dây không lõi', tex: `${t('B0', `B_0 = ${t('mu0', '\\mu_0')}\\dfrac{${t('N', 'N')}\\,${t('I', 'I')}}{${t('l', '\\ell')}}`)}`},
    {title: 'Có lõi sắt (một phần f nằm trong ống)', tex: `${t('B', 'B')} \\approx ${t('B0', 'B_0')}\\,\\big(1 + (${t('mu', '\\mu')}-1)\\,${t('f', 'f')}\\big)\\le 1{,}6\\;\\text{T}`},
  ],
  terms: {
    B0: ft('Cảm ứng từ khi không có lõi B₀', 'Từ trường trong lòng ống dây dài chỉ do dòng điện: tỉ lệ với số vòng trên mỗi mét và cường độ dòng điện.', ['coil'], (c) => V(em(c).B0 * 1000, 'mT')),
    mu0: ft('Hằng số từ μ₀', 'Hằng số cho biết chân không "dẫn" từ trường tốt đến đâu: μ₀ = 4π·10⁻⁷ T·m/A.', ['coil'], () => V(4e-7 * Math.PI, 'T·m/A')),
    N: ft('Số vòng dây N', 'Nhiều vòng hơn trên cùng chiều dài thì từ trường mạnh hơn.', ['coil'], (c) => V(c.p.N)),
    I: ft('Dòng điện I', 'Đổi chiều dòng điện thì đổi cực N/S của nam châm điện; độ lớn B giữ nguyên.', ['coil'], (c) => V(c.p.I, 'A')),
    l: ft('Chiều dài ống ℓ', 'Chiều dài cuộn dây; ống trong hình dài 10 cm. Cùng số vòng mà ống ngắn hơn thì vòng dây sít hơn, B lớn hơn.', ['coil'], () => V(0.1, 'm')),
    B: ft('Cảm ứng từ ở tâm ống B', 'Sắt non bị từ hóa theo từ trường ngoài nên cộng thêm từ trường của chính nó; khi gần như mọi miền từ đã xoay theo thì sắt bão hòa, B không tăng thêm.', ['core', 'field'], (c) => V(em(c).B * 1000, 'mT')),
    mu: ft('Độ từ thẩm của lõi μ', 'Lõi sắt non thẳng, hở hai đầu: lấy μ ≈ 100 (mô hình lớp học; sắt khép kín có thể tới hàng nghìn).', ['core'], () => V(100)),
    f: ft('Phần lõi trong ống f', 'Tỉ lệ chiều dài lõi nằm trong ống; lõi lệch một phần thì bị hút vào cho tới khi nằm giữa ống.', ['core'], (c) => V(em(c).f * 100, '%')),
  },
  marks: {
    coil: (c) => litAll(linesOf(c, C.orange)),
    core: (c) => hAll(hRect(emGripAt(c.p as {x: number})[0] - 57, 145, 114, 30), hTag(emGripAt(c.p as {x: number})[0], 136, 'lõi sắt')),
    field: () => hAll(hRect(16, 6, 530, 296, {rx: 60})),
  },
};

// ================================================================== Tán xạ hạt α Rutherford
LY5_THEORIES.PHYS_ALPHA_SCATTERING = {
  intro: 'Các hạt α bay tới bia vàng. Đa số đi thẳng, rất ít hạt bị lệch mạnh: điện tích dương tập trung trong hạt nhân rất nhỏ.',
  lines: [
    {title: 'Khoảng cách tiếp cận gần nhất (đâm thẳng)', tex: `${t('d0', `d_0 = \\dfrac{2\\,k\\,Z e^{2}}{${t('E', 'E_{\\alpha}')}}`)} \\approx \\dfrac{2\\cdot 1{,}44\\,${t('Z', 'Z')}}{${t('E', 'E_{\\alpha}')}}\\;\\text{fm}`},
    {title: 'Góc lệch theo tham số va chạm', tex: `\\tan\\dfrac{${t('th', '\\theta')}}{2} = \\dfrac{${t('d0', 'd_0')}}{2\\,${t('b', 'b')}}`},
    {title: 'Bán kính hạt nhân', tex: `${t('Rn', 'R \\approx 1{,}2\\,A^{1/3}\\;\\text{fm}')}`},
  ],
  terms: {
    d0: ft('Khoảng cách tiếp cận gần nhất d₀', 'Hạt α bay thẳng vào hạt nhân sẽ bị lực đẩy Coulomb làm chậm dần và dừng lại ở khoảng cách d₀ rồi bật ngược lại. Với vàng và α 5 MeV, d₀ ≈ 45 fm, vẫn lớn hơn bán kính hạt nhân (~7 fm).', ['d0ring'], (c) => V(c.p.thomson === 1 ? 0.04 : closestApproach(c.p.Z, c.p.E), 'fm')),
    Z: ft('Số proton Z của bia', 'Điện tích hạt nhân bằng +Ze: Z càng lớn lực đẩy càng mạnh và d₀ càng lớn (vàng Z = 79).', ['nucleus'], (c) => V(c.p.Z)),
    E: ft('Động năng hạt α', 'Hạt α càng nhanh (E lớn) thì tiến vào càng gần hạt nhân (d₀ nhỏ) và bị lệch ít hơn.', ['tracks'], (c) => V(c.p.E, 'MeV')),
    b: ft('Tham số va chạm b', 'Khoảng cách từ hạt nhân tới đường thẳng ban đầu của hạt α: b nhỏ nghĩa là bay gần hạt nhân. Hình lấy b = 6 fm làm ví dụ (một đường quỹ đạo được tô vàng).', ['track6'], () => V(6, 'fm')),
    th: ft('Góc lệch θ', 'Góc giữa hướng bay sau và trước khi tán xạ. b càng nhỏ θ càng lớn; b → 0 cho θ → 180° (bật ngược). Giá trị trong ô tính ở b = 6 fm.', ['track6'], (c) => V(scatterAngle(c.p.thomson === 1 ? 0.04 : closestApproach(c.p.Z, c.p.E), 6), '°')),
    Rn: ft('Bán kính hạt nhân', 'Hạt nhân có bán kính cỡ femtomet (10⁻¹⁵ m), nhỏ hơn nguyên tử cỡ 10⁵ lần; A là số khối (lấy gần đúng A ≈ 2,4Z).', ['nucleus'], (c) => V(1.2 * Math.cbrt(2.4 * c.p.Z), 'fm')),
  },
  marks: {
    nucleus: () => hAll(hRing(280, 160, 12), hTag(280, 210, 'hạt nhân')),
    d0ring: (c) => hAll(hRing(280, 160, Math.max(8, (c.p.thomson === 1 ? 0.04 : closestApproach(c.p.Z, c.p.E)) * 1.8)), hTag(280 + Math.max(8, (c.p.thomson === 1 ? 0.04 : closestApproach(c.p.Z, c.p.E)) * 1.8) + 6, 160, 'd₀', {anchor: 'start'})),
    tracks: (c) => litAll(polysOf(c).filter((q) => q.close === false && q.w === 1.6)),
    track6: (c) => lit(polysOf(c).filter((q) => q.close === false && q.w === 1.6)[8]),
  },
};

// ================================================================== Phân hạch dây chuyền
LY5_THEORIES.PHYS_FISSION_REACTOR = {
  intro: 'Mỗi cột bên phải là số phân hạch ở một thế hệ (thang loga). Thanh điều khiển đen hấp thụ neutron nên làm k giảm.',
  lines: [
    {title: 'Hệ số nhân neutron hiệu dụng', tex: `${t('k', 'k')} = ${t('k0', 'k_0')}\\Big(1 - \\tfrac12\\cdot\\dfrac{${t('rod', '\\text{độ cắm thanh}')}}{100}\\Big)`},
    {title: 'Số phân hạch sau n thế hệ (xuất phát 1)', tex: `${t('Nn', `N_n = ${t('k', 'k')}^{\\,${t('n', 'n')}}`)}`},
    {title: 'Điều kiện', tex: `${t('crit', 'k<1:\\text{ tắt dần};\\quad k=1:\\text{ ổn định};\\quad k>1:\\text{ tăng cấp số nhân}')}`},
  ],
  terms: {
    k: ft('Hệ số nhân k', 'Số neutron của thế hệ sau gây được phân hạch, trung bình cho mỗi neutron của thế hệ trước. k = 1 là lò làm việc ổn định, k > 1 phản ứng tăng theo cấp số nhân, k < 1 tắt dần.', ['verdict'], (c) => V(effectiveK(c.p.k0, c.p.rod))),
    k0: ft('Hệ số nhân khi chưa có thanh điều khiển k₀', 'Giá trị k khi rút hết thanh điều khiển, phụ thuộc loại nhiên liệu và độ giàu hạt nhân.', ['fuel'], (c) => V(c.p.k0)),
    rod: ft('Độ cắm của thanh điều khiển', 'Phần trăm thanh điều khiển (đen) cắm vào vùng hoạt: cắm càng sâu thì hấp thụ càng nhiều neutron và k càng nhỏ. Mô hình giả sử cắm hết làm k giảm một nửa.', ['rods'], (c) => V(c.p.rod, '%')),
    Nn: ft('Số phân hạch ở thế hệ n', 'Nếu mỗi phân hạch gây ra k phân hạch ở thế hệ sau thì sau n thế hệ có kⁿ phân hạch (xuất phát từ 1). Ví dụ k = 1,3 sau 5 thế hệ gấp khoảng 3,7 lần.', ['chart'], (c) => V(Math.pow(effectiveK(c.p.k0, c.p.rod), Math.round(c.p.g)))),
    n: ft('Số thế hệ n', 'Số lần "nhân" neutron đã xảy ra; mỗi cột trên biểu đồ ứng với một thế hệ, từ 0.', ['chart'], (c) => V(Math.round(c.p.g))),
    crit: ft('Điều kiện tới hạn', 'k = 1 là tới hạn: số neutron giữ nguyên, lò ổn định. Nhà máy điện hạt nhân giữ k ≈ 1 bằng thanh điều khiển; chữ trên cùng của hình báo trạng thái hiện tại.', ['verdict']),
  },
  marks: {
    fuel: () => hRect(46, 66, 4 * 36 + 22, 180),
    rods: (c) => hRect(66, 36, 4 * 36 + 8, 44 + (c.p.rod / 100) * 150),
    chart: (c) => hRect(264, 56, (Math.round(c.p.g) + 1) * 28 + 4, 206),
    verdict: (c) => litAll(textsOf(c, /^k =/)),
  },
};
