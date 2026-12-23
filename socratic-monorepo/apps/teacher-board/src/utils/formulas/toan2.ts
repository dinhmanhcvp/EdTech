import {boxVolume, compound, quadRoots} from '../presets/toanCurve';
import {sci} from '../presets/sceneKit';
import {ft, nf, t, V} from './dsl';
import type {ChartMark, FCtx, Theory} from './types';

/** Công thức Toán + phóng xạ: các mô hình dạng đồ thị (CURVE_LAB). `ctx.t` = vị trí con trỏ trên trục hoành. */
export const TOAN2_THEORIES: Record<string, Theory<ChartMark[]>> = {};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const inX = (x: number, a: number, b: number) => x >= a && x <= b;

// ================================================================== Hàm bậc hai
const qd = (c: FCtx) => {
  const {a, b, c: cc} = c.p;
  const d = b * b - 4 * a * cc;
  return {d, roots: quadRoots(a, b, cc), xv: Math.abs(a) < 1e-9 ? NaN : -b / (2 * a), yv: Math.abs(a) < 1e-9 ? NaN : cc - (b * b) / (4 * a), y: (x: number) => a * x * x + b * x + cc};
};
TOAN2_THEORIES.MATH_QUADRATIC = {
  intro: 'Đường xanh là y = ax² + bx + c. Con trỏ chọn một giá trị x để tính y tại đó.',
  lines: [
    {title: 'Hàm số', tex: `y = ${t('a', 'a')}x^{2} + ${t('b', 'b')}x + ${t('c', 'c')}`},
    {title: 'Biệt thức và nghiệm', tex: `${t('D', `\\Delta = b^{2} - 4ac`)}\\qquad ${t('x12', `x_{1,2} = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}`)}`},
    {title: 'Đỉnh parabol', tex: `${t('I', `I\\left(-\\dfrac{b}{2a};\; -\\dfrac{\\Delta}{4a}\\right)`)}`},
    {title: 'Dấu của tam thức', tex: `${t('sign', `af(x) > 0 \\text{ ngoài hai nghiệm};\; af(x) < 0 \\text{ trong khoảng hai nghiệm}`)}`},
  ],
  terms: {
    a: ft('Hệ số a', 'Quyết định bề lõm: a > 0 parabol mở lên (đỉnh là điểm thấp nhất), a < 0 mở xuống; |a| càng lớn parabol càng hẹp. Nếu a = 0 hàm trở thành bậc nhất.', ['curve'], (c) => V(c.p.a)),
    b: ft('Hệ số b', 'Cùng với a quyết định vị trí trục đối xứng x = −b/(2a); đổi b làm parabol trượt ngang và dọc nhưng vẫn luôn đi qua điểm (0; c).', ['axis'], (c) => V(c.p.b)),
    c: ft('Hệ số c', 'Tung độ giao điểm của parabol với trục tung: f(0) = c (điểm trên trục y).', ['yint'], (c) => V(c.p.c)),
    D: ft('Biệt thức Δ', 'Δ > 0: parabol cắt trục hoành tại hai điểm; Δ = 0: tiếp xúc trục hoành (nghiệm kép); Δ < 0: không cắt (vô nghiệm thực).', ['roots'], (c) => V(qd(c).d)),
    x12: ft('Nghiệm x₁, x₂', 'Hoành độ giao điểm của parabol với trục hoành (các điểm trên hình), tức là các x thỏa f(x) = 0.', ['roots'], (c) => V(qd(c).roots.length ? qd(c).roots.map((r) => nf(r)).join(' ; ') : 'vô nghiệm')),
    I: ft('Đỉnh I', 'Điểm cao nhất (a < 0) hoặc thấp nhất (a > 0) của parabol, nằm trên trục đối xứng x = −b/(2a); tung độ −Δ/(4a) là giá trị lớn nhất hoặc nhỏ nhất của hàm.', ['vertex', 'axis'], (c) => V(Number.isFinite(qd(c).xv) ? `(${nf(qd(c).xv)}; ${nf(qd(c).yv)})` : 'không có')),
    sign: ft('Dấu tam thức', 'Trong hai nghiệm tam thức trái dấu với a, ngoài hai nghiệm cùng dấu với a. Phần đồ thị nằm trên trục hoành là f > 0, dưới là f < 0.', ['roots', 'curve'], (c) => V(qd(c).roots.length === 2 ? `f cùng dấu a ngoài [${nf(qd(c).roots[0])}; ${nf(qd(c).roots[1])}]` : c.p.a > 0 ? 'f > 0 (trừ nghiệm kép)' : 'f < 0 (trừ nghiệm kép)')),
  },
  marks: {
    curve: (c) => [{k: 'curve', id: 'y'}, {k: 'vline', x: c.t}, {k: 'pt', x: c.t, y: clamp(qd(c).y(c.t), -10, 10)}],
    axis: (c) => (Number.isFinite(qd(c).xv) && inX(qd(c).xv, -6, 6) ? [{k: 'vline', x: qd(c).xv, label: `x = ${nf(qd(c).xv)}`}] : [{k: 'curve', id: 'y'}]),
    yint: (c) => [{k: 'pt', x: 0, y: clamp(c.p.c, -10, 10), label: `(0; ${nf(c.p.c)})`}],
    roots: (c) => [{k: 'curve', id: 'axis'}, ...qd(c).roots.filter((r) => inX(r, -6, 6)).map((r) => ({k: 'pt', x: r, y: 0, label: nf(r)}) as ChartMark)],
    vertex: (c) => (Number.isFinite(qd(c).xv) && inX(qd(c).xv, -6, 6) ? [{k: 'pt', x: qd(c).xv, y: clamp(qd(c).yv, -10, 10), label: `I(${nf(qd(c).xv)}; ${nf(qd(c).yv)})`}] : [{k: 'curve', id: 'y'}]),
  },
};

// ================================================================== Mũ và lôgarit
const el = (c: FCtx) => {
  const a = c.p.a;
  const ok = Math.abs(a - 1) > 1e-9;
  const xs = ok ? Math.log(c.p.b) / Math.log(a) : NaN;
  return {ok, xs, ex: Math.pow(a, c.t), lg: c.t > 0 && ok ? Math.log(c.t) / Math.log(a) : NaN};
};
TOAN2_THEORIES.MATH_EXP_LOG = {
  intro: 'Đường xanh là y = aˣ, đường đỏ là y = logₐx, đường xám đứt là y = x. Con trỏ chọn giá trị x để tính.',
  lines: [
    {title: 'Hàm số mũ', tex: `${t('exp', `y = ${t('a', 'a')}^{x}`)}\\quad(a > 0,\; a \\ne 1)`},
    {title: 'Hàm số lôgarit (hàm ngược)', tex: `${t('log', `y = \\log_{${t('a', 'a')}} x`)}\\quad(x > 0)`},
    {title: 'Phương trình mũ', tex: `${t('sol', `${t('a', 'a')}^{x} = ${t('b', 'b')} \;\\Leftrightarrow\; x = \\log_{a} b`)}`},
    {title: 'Điểm đặc biệt', tex: `${t('fix', `a^{0} = 1 \;;\\quad \\log_{a} 1 = 0`)}`},
  ],
  terms: {
    a: ft('Cơ số a', 'a > 1: cả hai hàm đồng biến; 0 < a < 1: cả hai nghịch biến; a = 1 thì aˣ là hằng số nên không xét lôgarit. Cơ số càng xa 1 đồ thị càng dốc.', ['expc'], (c) => V(c.p.a)),
    exp: ft('Hàm số mũ y = aˣ', 'Luôn dương và luôn đi qua (0; 1); trục hoành là tiệm cận ngang. Giá trị tại con trỏ x chính là tung độ của điểm trên đường xanh.', ['expc'], (c) => V(el(c).ex)),
    log: ft('Hàm số lôgarit y = logₐx', 'Là hàm ngược của aˣ nên đồ thị đối xứng với đồ thị aˣ qua đường y = x; chỉ xác định với x > 0, trục tung là tiệm cận đứng.', ['logc'], (c) => V(Number.isFinite(el(c).lg) ? el(c).lg : 'không xác định')),
    sol: ft('Nghiệm của aˣ = b', 'Hoành độ giao điểm của đường xanh với đường ngang y = b. Có đúng một nghiệm với mọi b > 0 (khi a ≠ 1): x = logₐ b = ln b / ln a.', ['solpt'], (c) => V(el(c).ok ? el(c).xs : 'không xác định')),
    b: ft('Giá trị b', 'Mức tung độ cần đạt; b phải dương vì aˣ luôn dương.', ['solpt'], (c) => V(c.p.b)),
    fix: ft('Điểm cố định', 'Mọi hàm mũ aˣ đi qua (0; 1) vì a⁰ = 1, và mọi hàm lôgarit đi qua (1; 0) vì logₐ1 = 0 — hai điểm này đối xứng nhau qua y = x.', ['fixed']),
  },
  marks: {
    expc: (c) => [{k: 'curve', id: 'exp'}, {k: 'vline', x: c.t}, {k: 'pt', x: c.t, y: clamp(el(c).ex, -4, 8)}],
    logc: (c) => [{k: 'curve', id: 'log'}, {k: 'curve', id: 'diag'}, ...(Number.isFinite(el(c).lg) ? [{k: 'pt', x: c.t, y: clamp(el(c).lg, -4, 8)} as ChartMark] : [])],
    solpt: (c) => (el(c).ok ? [{k: 'hline', y: clamp(c.p.b, -4, 8), label: `y = ${nf(c.p.b)}`}, {k: 'pt', x: clamp(el(c).xs, -4, 8), y: clamp(c.p.b, -4, 8), label: `x = ${nf(el(c).xs)}`}] : [{k: 'curve', id: 'exp'}]),
    fixed: () => [{k: 'pt', x: 0, y: 1, label: '(0; 1)'}, {k: 'pt', x: 1, y: 0, label: '(1; 0)'}],
  },
};

// ================================================================== Tối ưu hộp
TOAN2_THEORIES.MATH_OPTIMIZATION = {
  intro: 'Từ tấm vuông cạnh a cắt bốn góc vuông cạnh x rồi gấp thành hộp không nắp. Đường xanh là thể tích V(x), đường đỏ đứt là đạo hàm V′(x).',
  lines: [
    {title: 'Thể tích hộp', tex: `${t('V', `V(x) = ${t('x', 'x')}\\,(${t('a', 'a')} - 2x)^{2}`)}\\quad(0 < x < \\tfrac{a}{2})`},
    {title: 'Đạo hàm', tex: `${t('dV', `V'(x) = (a - 2x)(a - 6x)`)}`},
    {title: 'Điểm tối ưu', tex: `${t('xo', `V'(x) = 0 \\Rightarrow x = \\dfrac{a}{6}`)}\\qquad ${t('Vmax', `V_{max} = \\dfrac{2a^{3}}{27}`)}`},
  ],
  terms: {
    a: ft('Cạnh tấm vuông a', 'Kích thước tấm vật liệu ban đầu; V lớn nhất tỉ lệ với a³ nên tấm lớn hơn thì hộp lớn hơn rất nhanh.', ['v'], (c) => V(c.p.a, 'cm')),
    x: ft('Cạnh góc cắt x', 'Chiều cao của hộp sau khi gấp, đồng thời là phần cắt ở bốn góc; đáy hộp là hình vuông cạnh a − 2x. x quá nhỏ hộp thấp, x quá lớn đáy hẹp: có một x làm V lớn nhất.', ['cur'], (c) => V(clamp(c.t, 0, c.p.a / 2), 'cm')),
    V: ft('Thể tích V(x)', 'V = diện tích đáy (a − 2x)² nhân chiều cao x. Đồ thị tăng đến một cực đại rồi giảm về 0 khi x = a/2.', ['vc'], (c) => V(boxVolume(clamp(c.t, 0, c.p.a / 2), c.p.a), 'cm³')),
    dV: ft('Đạo hàm V′(x)', 'V′ > 0 thì V đang tăng, V′ < 0 thì V đang giảm; V′ đổi dấu từ + sang − tại x = a/6 nên V đạt cực đại ở đó (đường đỏ cắt trục hoành).', ['dvc'], (c) => V((c.p.a - 2 * clamp(c.t, 0, c.p.a / 2)) * (c.p.a - 6 * clamp(c.t, 0, c.p.a / 2)))),
    xo: ft('Điểm cực đại x = a/6', 'Nghiệm của V′ = 0 trong khoảng (0; a/2); nghiệm x = a/2 bị loại vì khi đó V = 0 (cực tiểu).', ['opt'], (c) => V(c.p.a / 6, 'cm')),
    Vmax: ft('Thể tích lớn nhất', 'Thay x = a/6: V = (a/6)(2a/3)² = 2a³/27, đỉnh của đường xanh.', ['opt'], (c) => V((2 * c.p.a ** 3) / 27, 'cm³')),
  },
  marks: {
    v: () => [{k: 'curve', id: 'v'}],
    cur: (c) => [{k: 'vline', x: clamp(c.t, 0, c.p.a / 2), label: `x = ${nf(clamp(c.t, 0, c.p.a / 2))}`}],
    vc: (c) => [{k: 'curve', id: 'v'}, {k: 'pt', x: clamp(c.t, 0, c.p.a / 2), y: boxVolume(clamp(c.t, 0, c.p.a / 2), c.p.a)}],
    dvc: (c) => [{k: 'curve', id: 'dv'}, {k: 'curve', id: 'zero'}],
    opt: (c) => [{k: 'pt', x: c.p.a / 6, y: (2 * c.p.a ** 3) / 27, label: `x = ${nf(c.p.a / 6)}`}, {k: 'vline', x: c.p.a / 6}],
  },
};

// ================================================================== Lãi đơn, lãi kép
const fin = (c: FCtx) => {
  const r = c.p.r / 100;
  const tt = clamp(c.t, 0, 30);
  return {tt, simple: c.p.P0 * (1 + r * tt), comp: compound(c.p.P0, c.p.r, tt), double: Math.log(2) / Math.log(1 + r)};
};
TOAN2_THEORIES.MATH_FINANCE_GROWTH = {
  intro: 'Đường xám là lãi đơn (đường thẳng), đường xanh là lãi kép (đường cong đi lên). Con trỏ chọn số năm t.',
  lines: [
    {title: 'Lãi đơn', tex: `${t('S', `S_t = ${t('P', 'P_0')}\\,(1 + ${t('r', 'r')}\\,t)`)}`},
    {title: 'Lãi kép', tex: `${t('C', `S_t = ${t('P', 'P_0')}\\,(1 + ${t('r', 'r')})^{t}`)}`},
    {title: 'Thời gian gấp đôi', tex: `${t('dbl', `t_2 = \\dfrac{\\ln 2}{\\ln(1 + r)} \\approx \\dfrac{72}{r\\,(\\%)}`)}`},
  ],
  terms: {
    P: ft('Vốn ban đầu P₀', 'Số tiền gửi lúc t = 0 (điểm bắt đầu chung của hai đường). Cả hai cách tính đều tỉ lệ với P₀.', ['start'], (c) => V(c.p.P0, 'triệu')),
    r: ft('Lãi suất r', 'Tỉ lệ lãi mỗi năm. Lãi đơn chỉ tính trên vốn gốc, nên đường thẳng có độ dốc P₀·r; lãi kép tính cả lãi đã nhập vốn nên độ dốc tăng dần.', ['simple', 'comp'], (c) => V(c.p.r, '%')),
    S: ft('Số tiền theo lãi đơn', 'Mỗi năm cộng thêm cùng một lượng P₀·r: tăng đều, là hàm bậc nhất của t.', ['simplec'], (c) => V(fin(c).simple, 'triệu', 'tại t của con trỏ')),
    C: ft('Số tiền theo lãi kép', 'Mỗi năm nhân thêm (1 + r): hàm mũ của t, càng về sau càng vượt xa lãi đơn nhờ "lãi sinh lãi".', ['compc'], (c) => V(fin(c).comp, 'triệu', 'tại t của con trỏ')),
    dbl: ft('Thời gian gấp đôi', 'Số năm để vốn lãi kép tăng gấp đôi. Quy tắc 72: t ≈ 72/r khi r tính bằng phần trăm (ví dụ 8 %/năm gấp đôi sau khoảng 9 năm).', ['double'], (c) => V(fin(c).double, 'năm')),
  },
  marks: {
    start: (c) => [{k: 'pt', x: 0, y: c.p.P0, label: `${nf(c.p.P0)}`}],
    simple: () => [{k: 'curve', id: 'simple'}],
    comp: () => [{k: 'curve', id: 'compound'}],
    simplec: (c) => [{k: 'curve', id: 'simple'}, {k: 'vline', x: fin(c).tt}, {k: 'pt', x: fin(c).tt, y: fin(c).simple}],
    compc: (c) => [{k: 'curve', id: 'compound'}, {k: 'vline', x: fin(c).tt}, {k: 'pt', x: fin(c).tt, y: fin(c).comp}],
    double: (c) => (fin(c).double <= 30 ? [{k: 'pt', x: fin(c).double, y: 2 * c.p.P0, label: `${nf(fin(c).double)} năm`}, {k: 'hline', y: 2 * c.p.P0}] : [{k: 'hline', y: 2 * c.p.P0, label: 'gấp đôi: quá 30 năm'}]),
  },
};

// ================================================================== Phân rã phóng xạ
const rd = (c: FCtx) => {
  const T = c.p.T;
  const tt = clamp(c.t, 0, 6 * T);
  return {T, tt, left: 100 * Math.pow(2, -tt / T), lam: Math.LN2 / T, age: T * Math.log2(100 / c.p.r)};
};
TOAN2_THEORIES.PHYS_RADIOACTIVE_DECAY = {
  intro: 'Đường xanh là phần chất phóng xạ còn lại, đường đỏ đứt là phần đã phân rã. Trục hoành chia theo năm; con trỏ chọn thời điểm t.',
  lines: [
    {title: 'Định luật phân rã', tex: `${t('N', `N(t) = N_0\\,2^{-t/${t('T', 'T')}}`)} = N_0\\,e^{-${t('lam', '\\lambda')}\\,t}`},
    {title: 'Hằng số phân rã', tex: `${t('lam', '\\lambda')} = \\dfrac{\\ln 2}{${t('T', 'T')}}`},
    {title: 'Số hạt đã phân rã', tex: `${t('gone', `\\Delta N = N_0\\,\\big(1 - 2^{-t/T}\\big)`)}`},
    {title: 'Định tuổi mẫu', tex: `${t('age', `t = T\\,\\log_2 \\dfrac{N_0}{N}`)}`},
  ],
  terms: {
    T: ft('Chu kì bán rã T', 'Thời gian để một nửa số hạt nhân phóng xạ phân rã (điểm đánh dấu ở 50 %). Mỗi chu kì còn lại một nửa của lượng trước đó: 50 %, 25 %, 12,5 %… T là đặc trưng của từng đồng vị, không đổi theo nhiệt độ hay áp suất.', ['half'], (c) => V(rd(c).T, 'năm')),
    N: ft('Số hạt còn lại N(t)', 'Phần trăm hạt nhân chưa phân rã ở thời điểm t: giảm theo hàm mũ, không bao giờ về đúng 0 trong thời gian hữu hạn.', ['left'], (c) => V(rd(c).left, '%', 'so với ban đầu')),
    lam: ft('Hằng số phân rã λ', 'Xác suất phân rã của một hạt nhân trong một đơn vị thời gian; λ càng lớn thì chất phân rã càng nhanh và T = ln2/λ càng ngắn.', ['left'], (c) => V(sci(rd(c).lam, 3), 'năm⁻¹')),
    gone: ft('Phần đã phân rã', 'Phần còn lại cộng phần đã phân rã luôn bằng 100 % (hai đường xanh và đỏ đối xứng nhau qua mức 50 %).', ['goneline'], (c) => V(100 - rd(c).left, '%')),
    age: ft('Tuổi mẫu', 'Đo tỉ lệ còn lại r rồi giải ngược N = N₀2^(−t/T): ví dụ còn 25 % thì đã trải qua 2 chu kì. Dùng carbon-14 (T ≈ 5730 năm) để định tuổi mẫu hữu cơ.', ['agept'], (c) => V(rd(c).age, 'năm')),
  },
  marks: {
    left: (c) => [{k: 'curve', id: 'left'}, {k: 'vline', x: rd(c).tt}, {k: 'pt', x: rd(c).tt, y: rd(c).left}],
    goneline: (c) => [{k: 'curve', id: 'gone'}, {k: 'pt', x: rd(c).tt, y: 100 - rd(c).left}],
    half: (c) => [1, 2, 3].map((n) => ({k: 'pt', x: n * rd(c).T, y: 100 * Math.pow(2, -n), label: `${nf(100 * Math.pow(2, -n))} %`}) as ChartMark),
    agept: (c) => [{k: 'hline', y: c.p.r, label: `${nf(c.p.r)} %`}, {k: 'pt', x: Math.min(rd(c).age, 6 * rd(c).T), y: c.p.r, label: `${Math.round(rd(c).age)} năm`}],
  },
};
