import {bindingPeak, bindingPerNucleon, capEnergy, capSeries, fringeSpacing, heatCurve, heatStages, toF, toK, transmissionLoss} from '../presets/lyCurve';
import {ft, nf, t, V} from './dsl';
import type {ChartMark, FCtx, Theory} from './types';

/** Công thức Vật lí 7: các mô hình dạng đồ thị (CURVE_LAB). `ctx.t` = vị trí con trỏ trên trục hoành (theo đơn vị của trục). */
export const LY7_THEORIES: Record<string, Theory<ChartMark[]>> = {};

// ================================================================== Giao thoa Young
const yg = (c: FCtx) => {
  const i = fringeSpacing(c.p.lam, c.p.a, c.p.D);
  const ks = Array.from({length: 11}, (_, n) => n - 5).filter((k) => Math.abs(k * i) <= 6);
  return {i, ks, dark: Array.from({length: 12}, (_, n) => n - 6).filter((k) => Math.abs((k + 0.5) * i) <= 6)};
};
LY7_THEORIES.PHYS_YOUNG_INTERFERENCE = {
  intro: 'Đồ thị là cường độ sáng dọc theo màn. Các đỉnh là vân sáng, các đáy là vân tối.',
  lines: [
    {title: 'Khoảng vân', tex: `${t('i', 'i')} = \\dfrac{${t('lam', '\\lambda')}\\,${t('D', 'D')}}{${t('a', 'a')}}`},
    {title: 'Vị trí vân sáng và vân tối', tex: `${t('xs', `x_s = k\\,${t('i', 'i')}`)}\\qquad ${t('xt', `x_t = \\big(k+\\tfrac12\\big)\\,${t('i', 'i')}`)}`},
    {title: 'Hiệu đường đi', tex: `${t('dd', `d_2 - d_1 = \\dfrac{${t('a', 'a')}\\,x}{${t('D', 'D')}}`)} = k\\,${t('lam', '\\lambda')}\\;\\text{(vân sáng)}`},
  ],
  terms: {
    i: ft('Khoảng vân i', 'Khoảng cách giữa hai vân sáng (hoặc hai vân tối) liên tiếp trên màn. Đoạn nét ở đỉnh đồ thị giữa vân trung tâm và vân sáng bậc 1.', ['spacing'], (c) => V(yg(c).i, 'mm')),
    lam: ft('Bước sóng λ', 'Bước sóng ánh sáng đơn sắc. Ánh sáng đỏ có λ lớn hơn nên khoảng vân rộng hơn ánh sáng tím (khi cùng a, D).', ['curve'], (c) => V(c.p.lam, 'nm')),
    D: ft('Khoảng cách tới màn D', 'Khoảng cách từ mặt phẳng hai khe tới màn. Màn xa hơn thì các vân dãn ra theo tỉ lệ thuận.', ['spacing'], (c) => V(c.p.D, 'm')),
    a: ft('Khoảng cách hai khe a', 'Khoảng cách giữa hai khe hẹp. Hai khe càng gần nhau thì các vân càng thưa (i tỉ lệ nghịch với a).', ['spacing'], (c) => V(c.p.a, 'mm')),
    xs: ft('Vị trí vân sáng x_s', 'Tại các điểm này hai sóng từ hai khe cùng pha và cộng hưởng: cường độ cực đại. k = 0 là vân sáng trung tâm.', ['bright'], (c) => V(3 * yg(c).i, 'mm', 'vân sáng bậc 3')),
    xt: ft('Vị trí vân tối x_t', 'Hai sóng ngược pha và triệt tiêu nhau: cường độ cực tiểu (bằng 0 trong mô hình lí tưởng); nằm giữa hai vân sáng.', ['dark'], (c) => V(0.5 * yg(c).i, 'mm', 'vân tối thứ nhất')),
    dd: ft('Hiệu đường đi d₂ − d₁', 'Hiệu quãng đường từ hai khe tới điểm x trên màn; xấp xỉ a·x/D khi D rất lớn so với a. Bằng số nguyên lần λ thì sáng, bằng số bán nguyên lần λ thì tối.', ['bright', 'dark']),
  },
  marks: {
    curve: () => [{k: 'curve', id: 'I'}],
    spacing: (c) => [{k: 'seg', x0: 0, y0: 1.02, x1: Math.min(6, yg(c).i), y1: 1.02, label: `i = ${nf(yg(c).i)} mm`}, {k: 'vline', x: 0}],
    bright: (c) => yg(c).ks.map((k) => ({k: 'pt', x: k * yg(c).i, y: 1, label: k === 0 ? 'k = 0' : undefined}) as ChartMark),
    dark: (c) => yg(c).dark.map((k) => ({k: 'pt', x: (k + 0.5) * yg(c).i, y: 0}) as ChartMark),
  },
};

// ================================================================== Tụ điện
LY7_THEORIES.PHYS_CAPACITOR = {
  intro: 'Con trỏ (trục hoành) là hiệu điện thế U. Hai đường: điện tích Q = CU và năng lượng W = ½CU² của tụ C₁.',
  lines: [
    {title: 'Điện dung', tex: `${t('C', 'C')} = \\dfrac{${t('Q', 'Q')}}{${t('U', 'U')}}\\;\\Rightarrow\\; ${t('Q', 'Q')} = ${t('C', 'C')}\\,${t('U', 'U')}`},
    {title: 'Năng lượng của tụ', tex: `${t('W', `W = \\tfrac12\\,${t('C', 'C')}\\,${t('U', 'U')}^{2}`)} = \\tfrac12\\,${t('Q', 'Q')}\\,${t('U', 'U')}`},
    {title: 'Ghép tụ', tex: `${t('Cp', 'C_{//} = C_1 + C_2')}\\qquad ${t('Cs', `\\dfrac{1}{C_{nt}} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2}`)}`},
  ],
  terms: {
    C: ft('Điện dung C', 'Khả năng tích điện của tụ ở mỗi vôn: C = Q/U (farad; trên hình dùng micro-farad). Là độ dốc của đồ thị Q(U).', ['Qline'], (c) => V(c.p.C, 'µF')),
    Q: ft('Điện tích Q', 'Điện tích trên mỗi bản tụ, tỉ lệ thuận với hiệu điện thế (đường xanh). Đơn vị trên hình: micro-coulomb.', ['Qpt'], (c) => V(c.p.C * c.t, 'µC')),
    U: ft('Hiệu điện thế U', 'Hiệu điện thế giữa hai bản tụ, ứng với vị trí con trỏ trên trục hoành.', ['Uline'], (c) => V(c.t, 'V')),
    W: ft('Năng lượng W', 'Năng lượng tụ tích trữ; bằng diện tích tam giác dưới đồ thị Q(U) (vùng tô), tỉ lệ với U² nên gấp đôi U thì năng lượng gấp bốn (đường đỏ).', ['Warea', 'Wpt'], (c) => V(capEnergy(c.p.C, c.t), 'µJ')),
    Cp: ft('Ghép song song', 'Hai tụ cùng hiệu điện thế, điện tích cộng lại nên điện dung cộng lại: C = C₁ + C₂ (lớn hơn mỗi tụ).', [], (c) => V(c.p.C + c.p.C2, 'µF')),
    Cs: ft('Ghép nối tiếp', 'Hai tụ cùng điện tích, hiệu điện thế cộng lại nên điện dung tương đương nhỏ hơn mỗi tụ: C = C₁C₂/(C₁ + C₂).', [], (c) => V(capSeries(c.p.C, c.p.C2), 'µF')),
  },
  marks: {
    Qline: () => [{k: 'curve', id: 'Q'}],
    Qpt: (c) => [{k: 'pt', x: c.t, y: c.p.C * c.t, label: `Q = ${nf(c.p.C * c.t)} µC`}, {k: 'seg', x0: c.t, y0: 0, x1: c.t, y1: c.p.C * c.t, dash: true}],
    Uline: (c) => [{k: 'vline', x: c.t, label: `U = ${nf(c.t)} V`}],
    Warea: (c) => [{k: 'area', id: 'Q', x0: 0, x1: Math.max(c.t, 0.01)}],
    Wpt: (c) => [{k: 'curve', id: 'W'}, {k: 'pt', x: c.t, y: capEnergy(c.p.C, c.t), label: `W = ${nf(capEnergy(c.p.C, c.t))} µJ`}],
  },
};

// ================================================================== Nhiệt lượng và chuyển thể
const hs = (c: FCtx) => {
  const q = heatStages(c.p.m).q;
  const x = [0, q[0], q[0] + q[1], q[0] + q[1] + q[2], q[0] + q[1] + q[2] + q[3], heatStages(c.p.m).total];
  return {q, x};
};
LY7_THEORIES.PHYS_HEAT_CALORIMETRY = {
  intro: 'Đồ thị nhiệt độ theo nhiệt lượng cung cấp cho nước đá: ba đoạn dốc (đổi nhiệt độ) và hai đoạn nằm ngang (chuyển thể, nhiệt độ giữ nguyên).',
  lines: [
    {title: 'Làm nóng (nhiệt độ thay đổi)', tex: `${t('Qc', `Q = m\\,${t('c', 'c')}\\,${t('dT', '\\Delta t')}`)}`},
    {title: 'Nóng chảy (0 °C) và hóa hơi (100 °C)', tex: `${t('Qf', `Q = m\\,${t('lam', '\\lambda')}`)}\\qquad ${t('Qv', `Q = m\\,${t('L', 'L')}`)}`},
    {title: 'Năm giai đoạn từ −20 °C đến 120 °C', tex: `${t('Q1', 'Q_1')} + ${t('Q2', 'Q_2')} + ${t('Q3', 'Q_3')} + ${t('Q4', 'Q_4')} + ${t('Q5', 'Q_5')} = ${t('Qt', 'Q_{tổng}')}`},
  ],
  terms: {
    Qc: ft('Nhiệt lượng làm nóng Q = mcΔt', 'Nhiệt cần để đổi nhiệt độ một khối m, tỉ lệ với m, độ tăng nhiệt độ và nhiệt dung riêng c. Ba đoạn dốc của đồ thị; đoạn càng thoải thì c càng lớn.', ['ice', 'water', 'steam']),
    c: ft('Nhiệt dung riêng c', 'Nhiệt lượng để làm 1 kg chất tăng thêm 1 °C: đá 2100, nước 4180, hơi nước 2010 J/(kg·K). Nước có c lớn nên đoạn thứ ba thoải nhất.', ['water']),
    dT: ft('Độ biến thiên nhiệt độ Δt', 'Hiệu giữa nhiệt độ sau và trước (đá −20 → 0 °C, nước 0 → 100 °C, hơi 100 → 120 °C).', ['ice', 'water', 'steam']),
    lam: ft('Nhiệt nóng chảy riêng λ', 'Nhiệt lượng để làm 1 kg chất rắn chảy hoàn toàn ở nhiệt độ nóng chảy: băng 3,34·10⁵ J/kg. Dùng để phá cấu trúc tinh thể nên nhiệt độ giữ nguyên (đoạn nằm ngang ở 0 °C).', ['melt']),
    Qf: ft('Nhiệt nóng chảy Q = mλ', 'Nhiệt cần để làm khối m nóng chảy hết ở 0 °C.', ['melt'], (c) => V(hs(c).q[1], 'kJ')),
    L: ft('Nhiệt hóa hơi riêng L', 'Nhiệt lượng để 1 kg chất lỏng hóa hơi hoàn toàn ở điểm sôi: nước 2,26·10⁶ J/kg, lớn gấp ≈ 7 lần λ của băng (đoạn nằm ngang ở 100 °C).', ['boil']),
    Qv: ft('Nhiệt hóa hơi Q = mL', 'Nhiệt cần để khối m hóa hơi hết ở 100 °C.', ['boil'], (c) => V(hs(c).q[3], 'kJ')),
    Q1: ft('Q₁: làm nóng đá −20 → 0 °C', 'Giai đoạn đầu, dốc nhất vì nhiệt dung riêng của đá nhỏ.', ['ice'], (c) => V(hs(c).q[0], 'kJ')),
    Q2: ft('Q₂: nóng chảy', 'Nhiệt dùng để làm băng nóng chảy: đoạn nằm ngang ở 0 °C.', ['melt'], (c) => V(hs(c).q[1], 'kJ')),
    Q3: ft('Q₃: làm nóng nước 0 → 100 °C', 'Đoạn dốc thứ hai, thoải nhất vì nước có c lớn nhất.', ['water'], (c) => V(hs(c).q[2], 'kJ')),
    Q4: ft('Q₄: hóa hơi', 'Nhiệt dùng để hóa hơi: đoạn nằm ngang ở 100 °C, dài nhất vì L rất lớn.', ['boil'], (c) => V(hs(c).q[3], 'kJ')),
    Q5: ft('Q₅: làm nóng hơi 100 → 120 °C', 'Nhiệt làm nóng hơi nước: đoạn dốc cuối cùng của đồ thị.', ['steam'], (c) => V(hs(c).q[4], 'kJ')),
    Qt: ft('Tổng nhiệt lượng', 'Tổng năm giai đoạn: nhiệt cần để đưa m kg nước đá từ −20 °C thành hơi 120 °C.', ['now'], (c) => V(heatStages(c.p.m).total, 'kJ')),
  },
  marks: {
    ice: (c) => [{k: 'seg', x0: hs(c).x[0], y0: -20, x1: hs(c).x[1], y1: 0, label: 'đá'}],
    melt: (c) => [{k: 'seg', x0: hs(c).x[1], y0: 0, x1: hs(c).x[2], y1: 0, label: 'nóng chảy'}],
    water: (c) => [{k: 'seg', x0: hs(c).x[2], y0: 0, x1: hs(c).x[3], y1: 100, label: 'nước'}],
    boil: (c) => [{k: 'seg', x0: hs(c).x[3], y0: 100, x1: hs(c).x[4], y1: 100, label: 'hóa hơi'}],
    steam: (c) => [{k: 'seg', x0: hs(c).x[4], y0: 100, x1: hs(c).x[5], y1: 120, label: 'hơi'}],
    now: (c) => [{k: 'curve', id: 'T'}, {k: 'pt', x: c.t, y: heatCurve(c.t, c.p.m), label: `${nf(heatCurve(c.t, c.p.m))} °C`}],
  },
};

// ================================================================== Các thang nhiệt độ
LY7_THEORIES.PHYS_THERMOMETER = {
  lines: [
    {title: 'Celsius → Kelvin', tex: `${t('K', 'T')}\\,(\\text{K}) = ${t('C', 't')}\\,(^{\\circ}\\text{C}) + 273{,}15`},
    {title: 'Celsius → Fahrenheit', tex: `${t('F', 't_F')} = 1{,}8\\,${t('C', 't')} + 32`},
    {title: 'Điểm mốc của nước', tex: `${t('ice', '0\\,^{\\circ}\\text{C} = 273{,}15\\,\\text{K} = 32\\,^{\\circ}\\text{F}')}\\qquad ${t('boil', '100\\,^{\\circ}\\text{C} = 373{,}15\\,\\text{K} = 212\\,^{\\circ}\\text{F}')}`},
  ],
  terms: {
    C: ft('Nhiệt độ Celsius t', 'Thang đo chọn 0 °C là nhiệt độ nước đóng băng và 100 °C là nhiệt độ nước sôi ở áp suất khí quyển chuẩn. Nhiệt độ đã chọn là đường dọc trên đồ thị.', ['tline'], (c) => V(c.p.T, '°C')),
    K: ft('Nhiệt độ Kelvin T', 'Thang tuyệt đối: 0 K là độ không tuyệt đối, không thể thấp hơn. Một độ chia Kelvin bằng một độ chia Celsius nên đồ thị là đường thẳng song song với đường y = x.', ['kpt', 'kcurve'], (c) => V(toK(c.p.T), 'K')),
    F: ft('Nhiệt độ Fahrenheit', 'Thang dùng ở Hoa Kỳ: mỗi độ F nhỏ hơn độ C (1 °C = 1,8 °F) và gốc 0 °C ứng với 32 °F, vì vậy đường đỏ dốc hơn.', ['fpt', 'fcurve'], (c) => V(toF(c.p.T), '°F')),
    ice: ft('Điểm đóng băng của nước', 'Nước đóng băng ở 0 °C, tức 273,15 K hay 32 °F.', ['v0']),
    boil: ft('Điểm sôi của nước', 'Nước sôi ở 100 °C, tức 373,15 K hay 212 °F (áp suất khí quyển chuẩn).', ['v100']),
  },
  marks: {
    tline: (c) => [{k: 'vline', x: c.p.T, label: `${nf(c.p.T)} °C`}],
    kcurve: () => [{k: 'curve', id: 'K'}],
    fcurve: () => [{k: 'curve', id: 'F'}],
    kpt: (c) => [{k: 'pt', x: c.p.T, y: toK(c.p.T), label: `${nf(toK(c.p.T))} K`}],
    fpt: (c) => [{k: 'pt', x: c.p.T, y: toF(c.p.T), label: `${nf(toF(c.p.T))} °F`}],
    v0: () => [{k: 'vline', x: 0, label: '0 °C'}],
    v100: () => [{k: 'vline', x: 100, label: '100 °C'}],
  },
};

// ================================================================== Máy biến áp và truyền tải điện
LY7_THEORIES.PHYS_TRANSFORMER_GRID = {
  intro: 'Đường cong: tỉ lệ hao phí theo điện áp truyền tải. Con trỏ chọn điện áp U để đọc.',
  lines: [
    {title: 'Công suất hao phí trên đường dây', tex: `${t('dP', `\\Delta P = ${t('I', 'I')}^{2}\\,${t('R', 'R')} = \\dfrac{${t('P', 'P')}^{2}\\,${t('R', 'R')}}{${t('U', 'U')}^{2}}`)}`},
    {title: 'Tỉ lệ hao phí', tex: `${t('loss', `\\dfrac{\\Delta P}{P} = \\dfrac{${t('P', 'P')}\\,${t('R', 'R')}}{${t('U', 'U')}^{2}}`)}`},
    {title: 'Máy biến áp lí tưởng', tex: `${t('U2', `\\dfrac{U_2}{U_1} = \\dfrac{N_2}{N_1}`)}\\qquad ${t('I2', `\\dfrac{I_2}{I_1} = \\dfrac{N_1}{N_2}`)}`},
  ],
  terms: {
    dP: ft('Công suất hao phí ΔP', 'Phần công suất biến thành nhiệt trên dây dẫn. Tỉ lệ nghịch với bình phương điện áp truyền tải, nên tăng U lên k lần thì hao phí giảm k² lần.', ['curve']),
    I: ft('Cường độ dòng điện I', 'Dòng chạy trên đường dây, I = P/U. Cùng công suất, điện áp cao thì dòng nhỏ nên nhiệt tỏa ra ít.', ['curve']),
    R: ft('Điện trở đường dây R', 'Điện trở của dây dẫn; dây dài hoặc mảnh thì R lớn, hao phí lớn.', ['curve'], (c) => V(c.p.R, 'Ω')),
    P: ft('Công suất truyền tải P', 'Công suất điện cần truyền đi; truyền công suất lớn hơn thì hao phí tương đối lớn hơn.', ['curve'], (c) => V(c.p.P, 'MW')),
    U: ft('Điện áp truyền tải U', 'Điện áp ở đầu đường dây, đọc ở con trỏ trên trục hoành; đường truyền tải cao thế dùng 110–500 kV.', ['cursor'], (c) => V(c.t, 'kV')),
    loss: ft('Tỉ lệ hao phí ΔP/P', 'Phần trăm công suất mất đi trên đường dây tại điện áp con trỏ (đồ thị cắt ở 100 %).', ['point'], (c) => V(Math.min(100, 100 * transmissionLoss(c.p.P, c.p.R, c.t)), '%')),
    U2: ft('Điện áp cuộn thứ cấp U₂', 'Máy biến áp tăng áp (N₂ > N₁) nâng điện áp lên trước khi truyền đi; điện áp đầu ra U₂ = U₁·N₂/N₁. Vạch trên đồ thị đặt ở U₂ (hoặc mép phải nếu vượt thang).', ['u2'], (c) => V(c.p.u1 * c.p.n, 'kV')),
    I2: ft('Cường độ dòng thứ cấp', 'Máy biến áp tăng áp làm giảm dòng I₂ cùng tỉ lệ (công suất gần như giữ nguyên): I₂ = I₁N₁/N₂.', ['u2'], (c) => V(1 / c.p.n, undefined, 'I₂/I₁')),
  },
  marks: {
    curve: () => [{k: 'curve', id: 'loss'}],
    cursor: (c) => [{k: 'vline', x: c.t, label: `U = ${nf(c.t)} kV`}],
    point: (c) => [{k: 'pt', x: c.t, y: Math.min(100, 100 * transmissionLoss(c.p.P, c.p.R, c.t)), label: `${nf(Math.min(100, 100 * transmissionLoss(c.p.P, c.p.R, c.t)))} %`}],
    u2: (c) => [{k: 'vline', x: Math.min(500, Math.max(10, c.p.u1 * c.p.n)), label: `U₂ = ${nf(c.p.u1 * c.p.n)} kV`}],
  },
};

// ================================================================== Năng lượng liên kết riêng
LY7_THEORIES.PHYS_NUCLEAR_BINDING = {
  lines: [
    {title: 'Độ hụt khối', tex: `${t('dm', `\\Delta m = Z\\,m_p + (A - Z)\\,m_n - m_{hn}`)}`},
    {title: 'Năng lượng liên kết', tex: `${t('Elk', `W_{lk} = \\Delta m\\,c^{2}`)}`},
    {title: 'Năng lượng liên kết riêng', tex: `${t('eps', `\\varepsilon = \\dfrac{W_{lk}}{${t('A', 'A')}}`)}`},
  ],
  terms: {
    dm: ft('Độ hụt khối Δm', 'Khối lượng các nuclon riêng lẻ trừ khối lượng hạt nhân. Phần khối lượng "mất" này đã chuyển thành năng lượng liên kết khi tạo hạt nhân.', ['curve']),
    Elk: ft('Năng lượng liên kết W_lk', 'Năng lượng tối thiểu cần để tách hạt nhân thành các nuclon riêng lẻ: W_lk = Δm·c². Số trong ô là W_lk của hạt nhân có số khối đang chỉ.', ['point'], (c) => V(bindingPerNucleon(c.t) * c.t, 'MeV')),
    eps: ft('Năng lượng liên kết riêng ε', 'Năng lượng liên kết tính trên mỗi nuclon; càng lớn hạt nhân càng bền. Đường cong tăng nhanh ở các hạt nhân nhẹ, đạt cực đại gần Fe-56 (≈ 8,8 MeV) rồi giảm chậm.', ['curve', 'peak']),
    A: ft('Số khối A', 'Tổng số proton và neutron; đọc ở con trỏ trên trục hoành. Phản ứng nhiệt hạch (nhẹ → nặng hơn) và phân hạch (rất nặng → trung bình) đều tăng ε, nên tỏa năng lượng.', ['cursor', 'point'], (c) => V(Math.round(c.t))),
  },
  marks: {
    curve: () => [{k: 'curve', id: 'be'}],
    peak: () => [{k: 'pt', x: bindingPeak().A, y: bindingPeak().value, label: `A ≈ ${bindingPeak().A}`}, {k: 'curve', id: 'fe'}],
    cursor: (c) => [{k: 'vline', x: Math.round(c.t), label: `A = ${Math.round(c.t)}`}],
    point: (c) => [{k: 'pt', x: Math.round(c.t), y: bindingPerNucleon(Math.round(c.t)), label: `ε = ${nf(bindingPerNucleon(Math.round(c.t)))} MeV`}, {k: 'vline', x: Math.round(c.t)}],
  },
};
