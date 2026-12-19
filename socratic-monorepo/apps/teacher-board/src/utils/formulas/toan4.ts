import type {Shape} from '../presets/types';
import {rad} from '../presets/sceneKit';
import {APPROX, CUBE, CUBE_EDGES, CUBE_HIGHLIGHT, CUBE_QUESTIONS, DERIV_FNS, INT_FNS, LIM, STUDY_FNS, SURFACES, arrangement, combination, deltaFor, describe, fact, limitN, parseData, riemann, seqTerm} from '../presets/toanScene2';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {hArrow, hDisc, hLine, hPoly, hRect, hRing, hSpan, hTag} from './hl';

/** gộp mọi mảng hình lồng nhau (kể cả false) */
const hAll = (...parts: unknown[]): Shape[] => (parts.flat(Infinity) as (Shape | false | null | undefined)[]).filter((x): x is Shape => !!x);

/** Công thức Toán 4: đếm, thống kê, sai số, dãy số, giới hạn, không gian, đạo hàm, khảo sát hàm, tích phân, mặt bậc hai. */
export const TOAN4_THEORIES: Record<string, Theory<Shape[]>> = {};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ================================================================== Quy tắc đếm
const ct = (c: FCtx) => {
  const n = Math.round(c.p.n);
  const k = Math.min(Math.round(c.p.k), n);
  const cell = (r: number, col: number): [number, number] => [280 + (col - r / 2) * 46, 30 + r * 28 - 4];
  const m = c.p.m;
  const l = c.p.l;
  const total = m * l;
  const y1 = (i: number) => 40 + ((i * l + l / 2) * 270) / total;
  const y2 = (leaf: number) => 40 + ((leaf + 0.5) * 270) / total;
  return {n, k, cell, m, l, total, y1, y2};
};
TOAN4_THEORIES.MATH_COUNTING_TREE = {
  intro: 'Chọn hình ở ô phía trên: tam giác Pascal (hàng n, vị trí k được tô cam) hoặc sơ đồ cây của quy tắc nhân.',
  lines: [
    {title: 'Hoán vị', tex: `${t('P', `P_n = n!`)}`, when: (c) => c.s.mode === 'pascal'},
    {title: 'Chỉnh hợp (có thứ tự)', tex: `${t('A', `A_n^k = \\dfrac{n!}{(n-k)!}`)}`, when: (c) => c.s.mode === 'pascal'},
    {title: 'Tổ hợp (không thứ tự)', tex: `${t('C', `C_n^k = \\dfrac{n!}{k!\\,(n-k)!}`)}`, when: (c) => c.s.mode === 'pascal'},
    {title: 'Hệ thức Pascal', tex: `${t('pas', `C_n^k = C_{n-1}^{k-1} + C_{n-1}^{k}`)}`, when: (c) => c.s.mode === 'pascal'},
    {title: 'Nhị thức Newton', tex: `${t('sum', `\\sum_{k=0}^{n} C_n^k = 2^{n}`)}`, when: (c) => c.s.mode === 'pascal'},
    {title: 'Quy tắc nhân', tex: `${t('mul', `${t('m', 'm')} \\times ${t('l', 'l')}`)}\\;\\text{cách}`, when: (c) => c.s.mode === 'tree'},
  ],
  terms: {
    P: ft('Hoán vị n!', 'Số cách sắp xếp n vật khác nhau vào n vị trí có thứ tự: n·(n − 1)·…·1. Tăng cực nhanh theo n (9! = 362 880).', ['row'], (c) => V(fact(ct(c).n))),
    A: ft('Chỉnh hợp Aₙᵏ', 'Số cách chọn k phần tử trong n phần tử rồi xếp thứ tự (chọn người rồi phân chức vụ). Bằng n!/(n − k)!.', ['hit'], (c) => V(arrangement(ct(c).n, ct(c).k))),
    C: ft('Tổ hợp Cₙᵏ', 'Số cách chọn k phần tử từ n phần tử mà không quan tâm thứ tự; mỗi tổ hợp ứng với k! chỉnh hợp nên Cₙᵏ = Aₙᵏ/k!. Chính là ô cam trong tam giác Pascal.', ['hit'], (c) => V(combination(ct(c).n, ct(c).k))),
    pas: ft('Hệ thức Pascal', 'Mỗi số bằng tổng hai số ngay phía trên nó trong tam giác Pascal: chọn k phần tử từ n, hoặc có phần tử cuối (còn chọn k − 1 từ n − 1) hoặc không có (chọn k từ n − 1).', ['parents', 'hit'], (c) => V(ct(c).k > 0 && ct(c).n > 0 ? combination(ct(c).n - 1, ct(c).k - 1) + combination(ct(c).n - 1, ct(c).k) : '—')),
    sum: ft('Tổng hàng n', 'Cộng cả hàng n của tam giác Pascal được 2ⁿ (số tập con của tập n phần tử), cũng là tổng các hệ số của khai triển (a + b)ⁿ.', ['row'], (c) => V(2 ** ct(c).n)),
    mul: ft('Quy tắc nhân', 'Công việc gồm hai bước liên tiếp độc lập: bước 1 có m cách, mỗi cách bước 1 lại có l cách bước 2 thì tổng cộng m·l cách (số lá của cây).', ['leaves'], (c) => V(ct(c).total)),
    m: ft('Số cách bước 1', 'Số nhánh xuất phát từ gốc của cây (các chấm xanh).', ['lvl1'], (c) => V(c.p.m)),
    l: ft('Số cách bước 2', 'Số nhánh mọc ra từ mỗi chấm xanh (các chấm đỏ); mỗi nhánh cấp một ứng với đúng l kết quả.', ['leaves'], (c) => V(c.p.l)),
  },
  marks: {
    hit: (c) => hRing(ct(c).cell(ct(c).n, ct(c).k)[0], ct(c).cell(ct(c).n, ct(c).k)[1], 18),
    row: (c) => hAll(Array.from({length: ct(c).n + 1}, (_, col) => hRing(ct(c).cell(ct(c).n, col)[0], ct(c).cell(ct(c).n, col)[1], 17))),
    parents: (c) => (ct(c).n >= 1 ? hAll([ct(c).k - 1, ct(c).k].filter((col) => col >= 0 && col <= ct(c).n - 1).map((col) => hRing(ct(c).cell(ct(c).n - 1, col)[0], ct(c).cell(ct(c).n - 1, col)[1], 17))) : hTag(280, 40, 'n = 0')),
    lvl1: (c) => hAll(Array.from({length: c.p.m}, (_, i) => hRing(170, ct(c).y1(i), 11))),
    leaves: (c) => hAll(Array.from({length: ct(c).total}, (_, i) => hRing(350, ct(c).y2(i), 9))),
  },
};

// ================================================================== Thống kê mô tả
const st = (c: FCtx) => {
  const d = describe(parseData(c.s.data));
  if (d.n === 0) return null;
  const x0 = d.min;
  const x1 = d.max === d.min ? d.min + 1 : d.max;
  const bins = Math.round(c.p.bins);
  const bw = (x1 - x0) / bins;
  const counts: number[] = Array(bins).fill(0);
  d.sorted.forEach((v) => counts[Math.min(bins - 1, Math.floor((v - x0) / bw))]++);
  const maxC = Math.max(...counts);
  return {d, px: (v: number) => 50 + ((v - x0) / (x1 - x0)) * 460, bins, counts, maxC, by: 262};
};
const noData = () => hTag(280, 150, 'chưa có số liệu');
TOAN4_THEORIES.MATH_STAT_DESCRIPTIVE = {
  intro: 'Biểu đồ cột (các nhóm) ở trên, biểu đồ hộp ở dưới: hộp cam là Q₁–Q₃, vạch đỏ là trung vị, vạch xanh lục nét đứt là số trung bình.',
  lines: [
    {title: 'Số trung bình', tex: `${t('mean', `\\bar x = \\dfrac{x_1 + x_2 + \\dots + x_n}{n}`)}`},
    {title: 'Trung vị và mốt', tex: `${t('med', `M_e`)}\\;(\\text{số ở giữa}),\\qquad ${t('mode', `M_o`)}\\;(\\text{số xuất hiện nhiều nhất})`},
    {title: 'Tứ phân vị', tex: `${t('q', `Q_1,\\; Q_3`)}\\;,\\qquad ${t('iqr', `\\Delta_Q = Q_3 - Q_1`)}`},
    {title: 'Độ phân tán', tex: `${t('rng', `R = x_{max} - x_{min}`)}\\;,\\quad ${t('var', `s^{2} = \\dfrac{1}{n}\\sum (x_i - \\bar x)^{2}`)}\\;,\\quad ${t('sd', `s = \\sqrt{s^{2}}`)}`},
  ],
  terms: {
    mean: ft('Số trung bình x̄', 'Tổng các giá trị chia cho số giá trị: điểm "cân bằng" của mẫu (vạch xanh lục nét đứt). Nhạy với giá trị ngoại lai: thêm một số rất lớn kéo x̄ lệch hẳn.', ['meanl'], (c) => V(st(c)?.d.mean ?? 'chưa có số liệu')),
    med: ft('Trung vị Mₑ', 'Giá trị chia mẫu đã sắp xếp thành hai nửa bằng nhau (vạch đỏ). Ít bị ảnh hưởng bởi giá trị ngoại lai nên phản ánh "giá trị điển hình" tốt hơn x̄ khi mẫu lệch.', ['medl'], (c) => V(st(c)?.d.median ?? 'chưa có số liệu')),
    mode: ft('Mốt Mₒ', 'Giá trị xuất hiện nhiều lần nhất (cột cao nhất khi mỗi giá trị có cột riêng). Mẫu có thể có nhiều mốt hoặc không có mốt nào nếu mọi giá trị chỉ xuất hiện một lần.', ['tall'], (c) => V(st(c) ? (st(c)!.d.modes.length ? st(c)!.d.modes.join('; ') : 'không có') : 'chưa có số liệu')),
    q: ft('Tứ phân vị Q₁, Q₃', 'Q₁ là trung vị của nửa dưới, Q₃ là trung vị của nửa trên (hai đầu của hộp cam): 25 % số liệu nhỏ hơn Q₁, 25 % lớn hơn Q₃.', ['box'], (c) => V(st(c) ? `${nf(st(c)!.d.q1)} ; ${nf(st(c)!.d.q3)}` : 'chưa có số liệu')),
    iqr: ft('Khoảng tứ phân vị ΔQ', 'Độ rộng của hộp cam: chứa khoảng một nửa số liệu ở giữa, không bị ngoại lai làm sai lệch nên là thước đo độ phân tán bền vững.', ['box'], (c) => V(st(c)?.d.iqr ?? 'chưa có số liệu')),
    rng: ft('Khoảng biến thiên R', 'Hiệu giá trị lớn nhất và nhỏ nhất, từ đầu râu trái đến đầu râu phải của biểu đồ hộp; đơn giản nhưng chỉ dựa trên hai số nên rất nhạy với ngoại lai.', ['whisk'], (c) => V(st(c)?.d.range ?? 'chưa có số liệu')),
    var: ft('Phương sai s²', 'Trung bình của bình phương độ lệch so với x̄. Đo mức "xa trung bình" của số liệu, đơn vị là bình phương đơn vị của số liệu.', ['sdspan'], (c) => V(st(c)?.d.variance ?? 'chưa có số liệu')),
    sd: ft('Độ lệch chuẩn s', 'Căn bậc hai của phương sai, cùng đơn vị với số liệu: đoạn x̄ ± s (dưới biểu đồ hộp) cho biết số liệu thường lệch khỏi trung bình cỡ bao nhiêu.', ['sdspan'], (c) => V(st(c)?.d.sd ?? 'chưa có số liệu')),
  },
  marks: {
    meanl: (c) => (st(c) ? hLine(st(c)!.px(st(c)!.d.mean), st(c)!.by - 26, st(c)!.px(st(c)!.d.mean), st(c)!.by + 26, {w: 5}) : noData()),
    medl: (c) => (st(c) ? hLine(st(c)!.px(st(c)!.d.median), st(c)!.by - 26, st(c)!.px(st(c)!.d.median), st(c)!.by + 26, {w: 5}) : noData()),
    tall: (c) => {
      const q = st(c);
      if (!q) return noData();
      const bw = 460 / q.bins;
      return hAll(q.counts.map((n, i) => (n === q.maxC ? hRect(50 + i * bw + 1, 215 - (n / q.maxC) * 140, bw - 2, (n / q.maxC) * 140, {rx: 2}) : [])));
    },
    box: (c) => (st(c) ? hRect(st(c)!.px(st(c)!.d.q1), st(c)!.by - 17, Math.max(4, st(c)!.px(st(c)!.d.q3) - st(c)!.px(st(c)!.d.q1)), 34, {rx: 3}) : noData()),
    whisk: (c) => (st(c) ? hSpan(st(c)!.px(st(c)!.d.min), st(c)!.by + 40, st(c)!.px(st(c)!.d.max), st(c)!.by + 40, `R = ${nf(st(c)!.d.range)}`) : noData()),
    sdspan: (c) => (st(c) ? hSpan(clamp(st(c)!.px(st(c)!.d.mean - st(c)!.d.sd), 10, 550), st(c)!.by + 40, clamp(st(c)!.px(st(c)!.d.mean + st(c)!.d.sd), 10, 550), st(c)!.by + 40, `s = ${nf(st(c)!.d.sd)}`) : noData()),
  },
};

// ================================================================== Số gần đúng và sai số
const ap = (c: FCtx) => {
  const v = APPROX[c.s.c];
  const d = Math.round(c.p.d);
  const approx = Math.round(v * 10 ** d) / 10 ** d;
  const half = 0.5 * 10 ** -d;
  const lo = v - 1.6 * 10 ** -d;
  const hi = v + 1.6 * 10 ** -d;
  const X = (x: number) => 40 + ((x - lo) / (hi - lo)) * 480;
  return {v, d, approx, half, X, delta: Math.abs(v - approx)};
};
TOAN4_THEORIES.MATH_APPROX_ERROR = {
  intro: 'Vạch xanh là giá trị đúng a, vạch đỏ là số gần đúng ā sau khi quy tròn; vùng xanh lục là ā ± ½ đơn vị hàng quy tròn.',
  lines: [
    {title: 'Sai số tuyệt đối', tex: `${t('abs', `\\Delta = |a - \\bar a|`)}`},
    {title: 'Độ chính xác của phép quy tròn', tex: `${t('bound', `\\Delta \\le d = \\tfrac12\\,10^{-k}`)}\\quad(\\text{quy tròn đến hàng } 10^{-k})`},
    {title: 'Sai số tương đối', tex: `${t('rel', `\\delta = \\dfrac{\\Delta}{|a|}`)}`},
  ],
  terms: {
    abs: ft('Sai số tuyệt đối Δ', 'Khoảng cách giữa giá trị đúng a và số gần đúng ā: độ dài đoạn giữa hai vạch xanh và đỏ. Cho biết mức lệch theo cùng đơn vị với đại lượng.', ['gap'], (c) => V(ap(c).delta.toExponential(2))),
    bound: ft('Độ chính xác d', 'Quy tròn đến chữ số thập phân thứ k thì mọi số có cùng kết quả cách ā không quá ½·10⁻ᵏ: Δ ≤ d. Vùng xanh lục có bề rộng 2d, tăng k thì vùng co lại.', ['zone'], (c) => V(ap(c).half)),
    rel: ft('Sai số tương đối δ', 'Tỉ số Δ/|a|, thường viết theo phần trăm: so độ chính xác của hai phép đo khác đơn vị hay khác cỡ lớn (sai 1 mm trên 1 m so với sai 1 mm trên 1 km).', ['gap'], (c) => V(`${((100 * ap(c).delta) / Math.abs(ap(c).v)).toExponential(2)} %`)),
  },
  marks: {
    gap: (c) => hAll(hLine(ap(c).X(ap(c).v), 90, ap(c).X(ap(c).v), 150, {w: 5}), hLine(ap(c).X(ap(c).approx), 90, ap(c).X(ap(c).approx), 150, {w: 5}), hSpan(ap(c).X(ap(c).v), 120, ap(c).X(ap(c).approx), 120, undefined, 0)),
    zone: (c) => hRect(ap(c).X(ap(c).approx - ap(c).half), 100, Math.max(4, ap(c).X(ap(c).approx + ap(c).half) - ap(c).X(ap(c).approx - ap(c).half)), 40, {rx: 2}),
  },
};

// ================================================================== Dãy số
const sq = (c: FCtx) => {
  const N = Math.round(c.p.N);
  const kind = c.s.kind;
  const vals = Array.from({length: N}, (_, i) => seqTerm(kind, i + 1, c.p.u1, c.p.r));
  const band = kind === 'lim' ? [2 - c.p.eps, 2 + c.p.eps] : [];
  const ymin = Math.min(0, ...vals, ...band);
  const ymax = Math.max(0.5, ...vals, ...band);
  const span = ymax - ymin || 1;
  const X = (n: number) => 50 + (n / (N + 1)) * 470;
  const Y = (v: number) => 270 - ((Math.max(-1e6, Math.min(1e6, v)) - ymin) / span) * 230;
  const sum = kind === 'csc' ? (N * (2 * c.p.u1 + (N - 1) * c.p.r)) / 2 : kind === 'csn' ? (Math.abs(c.p.r - 1) < 1e-9 ? N * c.p.u1 : (c.p.u1 * (1 - c.p.r ** N)) / (1 - c.p.r)) : vals.reduce((a, b) => a + b, 0);
  return {N, vals, X, Y, sum, n0: limitN(c.p.eps)};
};
TOAN4_THEORIES.MATH_SEQUENCE_LAB = {
  intro: 'Mỗi chấm xanh là một số hạng uₙ theo chỉ số n. Chọn loại dãy ở ô phía trên.',
  lines: [
    {title: 'Cấp số cộng', tex: `${t('ucsc', `u_n = ${t('u1', 'u_1')} + (n-1)\\,${t('d', 'd')}`)}\\;,\\quad ${t('scsc', `S_N = \\dfrac{N\\,[2u_1 + (N-1)d]}{2}`)}`, when: (c) => c.s.kind === 'csc'},
    {title: 'Cấp số nhân', tex: `${t('ucsn', `u_n = u_1\\,${t('q', 'q')}^{\\,n-1}`)}\\;,\\quad ${t('scsn', `S_N = u_1\\,\\dfrac{1 - q^{N}}{1 - q}`)}\\;,\\quad ${t('sinf', `S = \\dfrac{u_1}{1 - q}\\;(|q|<1)`)}`, when: (c) => c.s.kind === 'csn'},
    {title: 'Dãy có giới hạn', tex: `${t('ulim', `u_n = \\dfrac{2n+1}{n+1}`)}\\to ${t('L', '2')}\\;,\\quad ${t('eps', `|u_n - 2| = \\dfrac{1}{n+1} < \\varepsilon \\Leftrightarrow n > \\dfrac1\\varepsilon - 1`)}`, when: (c) => c.s.kind === 'lim'},
  ],
  terms: {
    u1: ft('Số hạng đầu u₁', 'Số hạng ứng với n = 1 (chấm đầu tiên bên trái); đổi u₁ làm cả dãy tịnh tiến theo chiều dọc (cấp số cộng) hoặc co dãn (cấp số nhân).', ['first'], (c) => V(c.p.u1)),
    d: ft('Công sai d', 'Hiệu hai số hạng liên tiếp không đổi: các chấm nằm trên một đường thẳng, độ dốc là d (d > 0 tăng, d < 0 giảm).', ['all'], (c) => V(c.p.r)),
    ucsc: ft('Số hạng tổng quát (CSC)', 'uₙ = u₁ + (n − 1)d: đi từ u₁ cộng thêm (n − 1) lần công sai. Là hàm bậc nhất của n.', ['all'], (c) => V(sq(c).vals[sq(c).N - 1], undefined, 'u_N')),
    scsc: ft('Tổng N số hạng đầu', 'Ghép số hạng đầu với số hạng cuối, thứ hai với thứ hai từ cuối… mỗi cặp đều có tổng 2u₁ + (N − 1)d nên tổng là N/2 lần giá trị đó.', ['all'], (c) => V(sq(c).sum)),
    q: ft('Công bội q', 'Tỉ số hai số hạng liên tiếp không đổi: các chấm nằm trên đường mũ. |q| > 1 thì dãy "nổ" ra xa, |q| < 1 thì tiến về 0, q < 0 thì dấu đổi luân phiên.', ['all'], (c) => V(c.p.r)),
    ucsn: ft('Số hạng tổng quát (CSN)', 'uₙ = u₁·qⁿ⁻¹: nhân u₁ với q tổng cộng (n − 1) lần. Là hàm mũ của n.', ['all'], (c) => V(sq(c).vals[sq(c).N - 1], undefined, 'u_N')),
    scsn: ft('Tổng N số hạng đầu', 'Nhân tổng với q rồi trừ tổng ban đầu, hầu hết số hạng triệt tiêu, còn u₁(1 − qᴺ)/(1 − q) khi q ≠ 1.', ['all'], (c) => V(sq(c).sum)),
    sinf: ft('Tổng vô hạn', 'Khi |q| < 1, qᴺ → 0 nên tổng tiến tới u₁/(1 − q): vô số số hạng nhưng tổng hữu hạn. Nếu |q| ≥ 1 thì dãy không "nhỏ dần" và tổng vô hạn không tồn tại.', ['all'], (c) => V(Math.abs(c.p.r) < 1 ? c.p.u1 / (1 - c.p.r) : 'không có')),
    ulim: ft('Dãy uₙ = (2n + 1)/(n + 1)', 'Các chấm tiến dần lên sát đường nét đứt y = 2 mà không bao giờ vượt: uₙ = 2 − 1/(n + 1).', ['all'], (c) => V(sq(c).vals[sq(c).N - 1], undefined, 'u_N')),
    L: ft('Giới hạn L = 2', 'Số mà các số hạng tiến sát khi n lớn dần (đường xanh lục nét đứt). Định nghĩa: với mọi ε > 0, tất cả số hạng từ một chỉ số nào đó trở đi đều nằm trong dải (L − ε; L + ε).', ['Lline'], () => V(2)),
    eps: ft('Điều kiện |uₙ − 2| < ε', 'Dải xanh lục rộng 2ε quanh L. Từ chỉ số n > 1/ε − 1 trở đi mọi chấm đều vào dải (vạch đỏ đứt): ε nhỏ thì vạch đỏ dời sang phải.', ['band', 'n0'], (c) => V(limitN(c.p.eps), undefined, 'n phải lớn hơn')),
  },
  marks: {
    first: (c) => hRing(sq(c).X(1), sq(c).Y(sq(c).vals[0]), 9),
    all: (c) => hAll(sq(c).vals.map((v, i) => hRing(sq(c).X(i + 1), sq(c).Y(v), 8))),
    Lline: (c) => hLine(50, sq(c).Y(2), 520, sq(c).Y(2), {w: 4.5, dash: '6 4'}),
    band: (c) => hRect(50, sq(c).Y(2 + c.p.eps), 470, sq(c).Y(2 - c.p.eps) - sq(c).Y(2 + c.p.eps), {rx: 2}),
    n0: (c) => (sq(c).n0 < sq(c).N ? hAll(hLine(sq(c).X(sq(c).n0 + 0.5), 30, sq(c).X(sq(c).n0 + 0.5), 280, {w: 5}), hTag(sq(c).X(sq(c).n0 + 0.5) + 8, 50, `n > ${sq(c).n0}`, {anchor: 'start'})) : hTag(280, 50, `n > ${sq(c).n0}: ngoài khung`)),
  },
};

// ================================================================== Giới hạn ε–δ
const lm = (c: FCtx) => {
  const L = LIM[c.s.fn];
  const kx = 110;
  const ky = 60;
  const ox = 280;
  const oy = 200;
  const delta = L.limit === null ? 0 : deltaFor(c.s.fn, c.p.eps);
  return {L, kx, ky, ox, oy, delta};
};
TOAN4_THEORIES.MATH_LIMIT_CONTINUITY = {
  intro: 'Dải xanh lục nằm ngang: |f(x) − L| < ε. Dải cam thẳng đứng: |x − x₀| < δ. Hàm có giới hạn khi chọn δ đủ nhỏ để phần đồ thị trong dải cam nằm trọn trong dải xanh.',
  lines: [
    {title: 'Giới hạn của hàm số', tex: `${t('lim', `\\lim_{x \\to x_0} f(x) = L`)}`},
    {title: 'Định nghĩa ε–δ', tex: `${t('def', `\\forall \\varepsilon > 0,\\; \\exists\\, \\delta > 0:\\; 0 < |x - x_0| < \\delta \\Rightarrow |f(x) - L| < \\varepsilon`)}`},
    {title: 'Liên tục tại x₀', tex: `${t('cont', `\\lim_{x \\to x_0} f(x) = f(x_0)`)}`},
  ],
  terms: {
    lim: ft('Giới hạn L', 'Giá trị mà f(x) tiến sát khi x tiến đến x₀ (không cần x bằng x₀). Ở các hàm có lỗ thủng, giới hạn vẫn tồn tại dù f(x₀) không xác định (đường nét đứt xanh lục).', ['Lline'], (c) => V(lm(c).L.limit === null ? 'không tồn tại' : lm(c).L.limit!)),
    def: ft('Định nghĩa ε–δ', 'Với mọi dải ngang rộng 2ε quanh L đều tìm được dải đứng rộng 2δ quanh x₀ sao cho đồ thị trong dải đứng nằm trong dải ngang. Kéo ε nhỏ lại: δ phải nhỏ theo. Hàm nhảy hay có tiệm cận đứng thì không tìm được δ.', ['epsband', 'deltaband'], (c) => V(lm(c).L.limit === null ? 'không tồn tại δ' : lm(c).delta >= 2 ? '≥ 2' : lm(c).delta, undefined, 'δ lớn nhất')),
    cont: ft('Liên tục tại x₀', 'Đồ thị không bị đứt tại x₀: giới hạn tồn tại và bằng giá trị hàm tại đó. Lỗ thủng (vòng rỗng) là gián đoạn có thể khắc phục bằng cách bổ sung f(x₀) = L; bước nhảy và tiệm cận đứng thì không.', ['hole'], (c) => V(lm(c).L.cont)),
  },
  marks: {
    Lline: (c) => (lm(c).L.limit === null ? hTag(280, 40, 'không có giới hạn L') : hLine(40, lm(c).oy - lm(c).L.limit! * lm(c).ky, 520, lm(c).oy - lm(c).L.limit! * lm(c).ky, {w: 5})),
    epsband: (c) => (lm(c).L.limit === null ? hTag(280, 40, 'không có giới hạn L') : hRect(40, lm(c).oy - (lm(c).L.limit! + c.p.eps) * lm(c).ky, 480, 2 * c.p.eps * lm(c).ky, {rx: 2})),
    deltaband: (c) => (lm(c).L.limit === null ? hTag(280, 40, 'không tồn tại δ') : hRect(lm(c).ox - lm(c).delta * lm(c).kx, 30, Math.max(2, 2 * lm(c).delta * lm(c).kx), 250, {rx: 2})),
    hole: (c) => (lm(c).L.limit !== null && lm(c).L.hole ? hRing(lm(c).ox, lm(c).oy - lm(c).L.limit! * lm(c).ky, 11) : lm(c).L.limit === null ? hLine(lm(c).ox, 30, lm(c).ox, 280, {w: 5, dash: '6 4'}) : []),
  },
};

// ================================================================== Quan hệ trong không gian (hình lập phương)
const cb = (c: FCtx) => {
  const k = 130;
  const pr = (v: number[]): [number, number] => [190 + k * (v[0] + 0.5 * v[1]), 280 - k * (v[2] + 0.4 * v[1])];
  const q = (id: string) => CUBE_QUESTIONS[id];
  return {pr, hl: CUBE_HIGHLIGHT[c.s.q], a: c.p.a, q};
};
const edge = (c: FCtx, p1: string, p2: string, w = 5) => {
  const [x1, y1] = cb(c).pr(CUBE[p1]);
  const [x2, y2] = cb(c).pr(CUBE[p2]);
  return hLine(x1, y1, x2, y2, {w});
};
TOAN4_THEORIES.MATH_SPACE_RELATIONS = {
  intro: 'Hình lập phương ABCD.A′B′C′D′ cạnh a. Chọn bài toán ở ô phía trên; các nét màu và mặt tô là đối tượng của bài toán.',
  lines: [
    {title: 'Góc giữa đường thẳng và mặt phẳng', tex: `${t('lp', `\\tan\\varphi = \\dfrac{AA'}{AC} = \\dfrac{1}{\\sqrt2}`)}`, when: (c) => c.s.q === 'lineplane'},
    {title: 'Góc giữa hai mặt phẳng', tex: `${t('pl', `\\tan\\varphi = \\dfrac{AA'}{AC/2} = \\sqrt2`)}`, when: (c) => c.s.q === 'planes'},
    {title: 'Khoảng cách từ điểm đến mặt phẳng', tex: `${t('pp', `d(A, (BDD'B')) = \\dfrac{AC}{2} = \\dfrac{a\\sqrt2}{2}`)}`, when: (c) => c.s.q === 'pointplane'},
    {title: 'Khoảng cách giữa hai đường chéo nhau', tex: `${t('sk', `d(AC, BD') = \\dfrac{|[\\vec{AC},\\vec{BD'}]\\cdot\\vec{AB}|}{|[\\vec{AC},\\vec{BD'}]|} = \\dfrac{a}{\\sqrt6}`)}`, when: (c) => c.s.q === 'skew'},
    {title: 'Độ dài đường chéo hình vuông và khối', tex: `${t('ac', `AC = a\\sqrt2`)}\\;,\\qquad ${t('ac1', `AC' = a\\sqrt3`)}`},
  ],
  terms: {
    lp: ft('Góc đường thẳng – mặt phẳng', 'Là góc giữa đường thẳng AC′ và hình chiếu của nó AC trên mặt đáy: tam giác AA′… vuông tại A cho tan φ = AA′/AC = 1/√2, φ ≈ 35,3°.', ['main'], (c) => V(CUBE_QUESTIONS.lineplane.value(c.p.a), '°')),
    pl: ft('Góc hai mặt phẳng', 'Hai mặt phẳng (A′BD) và (ABCD) cắt nhau theo BD. Lấy O là tâm đáy: AO ⊥ BD và A′O ⊥ BD nên góc phẳng nhị diện là góc A′OA, tan φ = AA′/AO = √2, φ ≈ 54,7°.', ['main'], (c) => V(CUBE_QUESTIONS.planes.value(c.p.a), '°')),
    pp: ft('Khoảng cách điểm – mặt phẳng', 'AC vuông góc với mặt phẳng (BDD′B′) tại tâm đáy, nên khoảng cách từ A tới mặt phẳng là AO = AC/2 = a√2/2.', ['main'], (c) => V(CUBE_QUESTIONS.pointplane.value(c.p.a))),
    sk: ft('Khoảng cách hai đường chéo nhau', 'Bằng độ dài đoạn vuông góc chung, tính bằng tích hỗn tạp: lấy tích có hướng hai vectơ chỉ phương, chiếu vectơ nối hai điểm lên đó. Kết quả a/√6.', ['main'], (c) => V(CUBE_QUESTIONS.skew.value(c.p.a))),
    ac: ft('Đường chéo mặt đáy AC', 'Đường chéo hình vuông cạnh a: theo Pythagore AC = a√2 (đoạn AC màu trên hình).', ['diag'], (c) => V(c.p.a * Math.SQRT2)),
    ac1: ft('Đường chéo khối AC′', 'Đường chéo của hình lập phương: AC′² = AC² + CC′² = 3a² nên AC′ = a√3.', ['diag3'], (c) => V(c.p.a * Math.sqrt(3))),
  },
  marks: {
    main: (c) => hAll(cb(c).hl.planePts.length ? hPoly(cb(c).hl.planePts.map((n) => cb(c).pr(CUBE[n])), {fill: true, w: 3}) : [], cb(c).hl.lines.map(([x, y]) => edge(c, x, y))),
    diag: (c) => edge(c, 'A', 'C', 6),
    diag3: (c) => edge(c, 'A', 'C1', 6),
  },
};
void CUBE_EDGES;

// ================================================================== Đạo hàm
const dv = (c: FCtx) => {
  const F = DERIV_FNS[c.s.fn];
  const k = 56;
  const y0 = F.f(c.p.x0);
  const y1 = F.f(c.p.x0 + c.p.h);
  const ky = Math.min(k * 0.6, 135 / Math.max(3.5, Math.abs(y0) + 0.5, Math.abs(y1) + 0.5));
  return {F, X: (x: number) => 280 + x * k, Y: (y: number) => 175 - y * ky, y0, y1, slope: (y1 - y0) / c.p.h, d: F.df(c.p.x0)};
};
const dline = (c: FCtx, m: number) => hLine(dv(c).X(-4.5), dv(c).Y(dv(c).y0 + m * (-4.5 - c.p.x0)), dv(c).X(4.5), dv(c).Y(dv(c).y0 + m * (4.5 - c.p.x0)), {w: 5});
TOAN4_THEORIES.MATH_DERIVATIVE_LAB = {
  intro: 'Đường xanh là đồ thị f. Hai điểm: M(x₀) (đen) và N(x₀ + h) (đỏ); đường đỏ là cát tuyến MN, đường xanh lục đứt là tiếp tuyến tại M.',
  lines: [
    {title: 'Hệ số góc cát tuyến', tex: `${t('sec', `k_{MN} = \\dfrac{f(x_0 + h) - f(x_0)}{h}`)}`},
    {title: 'Đạo hàm là giới hạn của cát tuyến', tex: `${t('der', `f'(x_0) = \\lim_{h \\to 0} \\dfrac{f(x_0 + h) - f(x_0)}{h}`)}`},
    {title: 'Phương trình tiếp tuyến', tex: `${t('tan', `y = f'(x_0)\\,(x - x_0) + f(x_0)`)}`},
  ],
  terms: {
    sec: ft('Hệ số góc cát tuyến', 'Độ dốc của đường thẳng nối hai điểm M, N trên đồ thị: tỉ số "tăng của y" trên "tăng của x" (hai cạnh góc vuông Δy và h).', ['secl', 'delta'], (c) => V(dv(c).slope)),
    der: ft('Đạo hàm f′(x₀)', 'Khi h → 0 điểm N tiến sát M, cát tuyến quay dần và trùng với tiếp tuyến; hệ số góc của nó tiến tới f′(x₀). Kéo thanh h về 0 để thấy hai đường đỏ và xanh lục chồng lên nhau, chênh lệch trong ô số liệu co về 0.', ['tanl', 'pts'], (c) => V(dv(c).d)),
    tan: ft('Tiếp tuyến tại M', 'Đường thẳng đi qua M(x₀; f(x₀)) có hệ số góc f′(x₀): nó "ôm sát" đồ thị quanh M và là xấp xỉ bậc nhất tốt nhất của f gần x₀.', ['tanl']),
  },
  marks: {
    secl: (c) => hAll(dline(c, dv(c).slope), hRing(dv(c).X(c.p.x0 + c.p.h), dv(c).Y(dv(c).y1), 9)),
    tanl: (c) => dline(c, dv(c).d),
    pts: (c) => hAll(hRing(dv(c).X(c.p.x0), dv(c).Y(dv(c).y0), 9), hTag(dv(c).X(c.p.x0), dv(c).Y(dv(c).y0) - 18, `M(${nf(c.p.x0)}; ${nf(dv(c).y0)})`)),
    delta: (c) => hAll(hLine(dv(c).X(c.p.x0), dv(c).Y(dv(c).y0), dv(c).X(c.p.x0 + c.p.h), dv(c).Y(dv(c).y0), {w: 4, dash: '5 4'}), hLine(dv(c).X(c.p.x0 + c.p.h), dv(c).Y(dv(c).y0), dv(c).X(c.p.x0 + c.p.h), dv(c).Y(dv(c).y1), {w: 4, dash: '5 4'}), hTag((dv(c).X(c.p.x0) + dv(c).X(c.p.x0 + c.p.h)) / 2, dv(c).Y(dv(c).y0) + 22, `h = ${nf(c.p.h)}`)),
  },
};

// ================================================================== Khảo sát hàm số
const fs = (c: FCtx) => {
  const F = STUDY_FNS[c.s.fn];
  const step = Math.round(c.p.step);
  const VIEW: Record<string, {x: number; y: [number, number]}> = {cubic: {x: 2.6, y: [-1.2, 4.8]}, quartic: {x: 1.9, y: [-2.4, 2.4]}, rational: {x: 4.4, y: [-3, 6]}};
  const vw = VIEW[c.s.fn] ?? {x: 3, y: [-2, 4] as [number, number]};
  const ky = (394 - 238) / (vw.y[1] - vw.y[0]);
  const kx = Math.min(ky * 1.6, 220 / vw.x);
  const oy = 238 + vw.y[1] * ky;
  return {F, step, vw, kx, ky, oy, X: (x: number) => 280 + x * kx, Y: (y: number) => oy - y * ky};
};
const needStep = (c: FCtx, n: number, make: () => Shape[]) => (fs(c).step >= n ? make() : hTag(280, 200, `kéo thanh bước tới ${n}`));
TOAN4_THEORIES.MATH_FUNCTION_STUDY = {
  intro: 'Mỗi bước của quy trình khảo sát hiện dần ở trên hình; kéo thanh "Bước" để xem từng giai đoạn. Chọn hàm ở ô phía trên.',
  lines: [
    {title: 'Bước 1: tập xác định', tex: `${t('dom', `D = \\{x : f(x)\\text{ có nghĩa}\\}`)}`},
    {title: 'Bước 2: đạo hàm', tex: `${t('dy', `y'`)}\\;\\text{và nghiệm của}\\; ${t('crit', `y' = 0`)}`},
    {title: 'Bước 3: dấu y′ và biến thiên', tex: `${t('mono', `y' > 0 \\Rightarrow \\text{đồng biến};\\quad y' < 0 \\Rightarrow \\text{nghịch biến}`)}`},
    {title: 'Cực trị', tex: `${t('ext', `y' \\text{ đổi dấu tại } x_0 \\Rightarrow x_0 \\text{ là điểm cực trị}`)}`},
    {title: 'Bước 4: tiệm cận (hàm phân thức)', tex: `${t('asy', `x = x_0\\;(\\text{đứng}),\\qquad y = L\\;(\\text{ngang})`)}`},
  ],
  terms: {
    dom: ft('Tập xác định D', 'Các giá trị x để biểu thức có nghĩa: đa thức xác định trên ℝ; phân thức bị loại giá trị làm mẫu bằng 0 (ở hàm phân thức là x = −1).', ['rowdom'], (c) => V(fs(c).F.domain)),
    dy: ft('Đạo hàm y′', 'Cho biết độ dốc của đồ thị tại từng điểm; dấu của nó quyết định đồ thị đi lên hay đi xuống.', ['rowdy'], (c) => V(fs(c).F.dfText)),
    crit: ft('Nghiệm của y′ = 0', 'Các điểm tại đó tiếp tuyến nằm ngang: ứng viên của cực trị. Trên đồ thị là các chấm cam.', ['crit'], (c) => V(fs(c).F.crit.length ? fs(c).F.crit.map((x) => nf(x)).join('; ') : 'không có')),
    mono: ft('Dấu của y′ và tính đơn điệu', 'Trong khoảng y′ > 0 hàm đồng biến (đồ thị đi lên khi x tăng), y′ < 0 thì nghịch biến. Bảng biến thiên tóm tắt các dấu và mũi tên này.', ['bbt'], (c) => V(fs(c).F.crit.length ? 'đổi chiều tại các điểm tới hạn' : 'đơn điệu trên từng khoảng xác định')),
    ext: ft('Điểm cực trị', 'Điểm tại đó y′ đổi dấu: từ + sang − là cực đại, từ − sang + là cực tiểu. Giá trị y tại đó là giá trị cực trị.', ['crit', 'bbt'], (c) => V(fs(c).F.crit.length ? fs(c).F.crit.map((x) => `(${nf(x)}; ${nf(fs(c).F.f(x))})`).join(' ') : 'không có')),
    asy: ft('Tiệm cận', 'Tiệm cận đứng x = x₀ khi y → ±∞ lúc x → x₀; tiệm cận ngang y = L khi y → L lúc x → ±∞. Đồ thị tiến sát nhưng không cắt tiệm cận đứng (nét đứt).', ['asym'], (c) => V(fs(c).F.vAsym !== undefined ? `x = ${fs(c).F.vAsym}; y = ${fs(c).F.hAsym}` : 'không có (đa thức)')),
  },
  marks: {
    rowdom: (c) => needStep(c, 1, () => hRect(16, 34, 400, 18, {rx: 4})),
    rowdy: (c) => needStep(c, 2, () => hRect(16, 54, 400, 18, {rx: 4})),
    bbt: (c) => needStep(c, 3, () => hRect(18, 90, 524, 108, {rx: 4})),
    crit: (c) => needStep(c, 5, () => (fs(c).F.crit.length ? hAll(fs(c).F.crit.map((x) => hRing(fs(c).X(x), fs(c).Y(fs(c).F.f(x)), 11))) : hTag(280, 300, 'không có điểm tới hạn'))),
    asym: (c) => needStep(c, 4, () => hAll(hRect(16, 210, 420, 18, {rx: 4}), fs(c).step >= 5 && fs(c).F.vAsym !== undefined ? hLine(fs(c).X(fs(c).F.vAsym!), 238, fs(c).X(fs(c).F.vAsym!), 394, {w: 5, dash: '6 4'}) : [])),
  },
};

// ================================================================== Tích phân và diện tích
const ig = (c: FCtx) => {
  const F = INT_FNS[c.s.fn];
  const n = Math.round(c.p.n);
  const w = F.hi - F.lo;
  const ys = Array.from({length: 61}, (_, i) => F.f(F.lo + (w * i) / 60));
  const ymax = Math.max(...ys, 0.5);
  const ymin = Math.min(...ys, 0);
  const kx = 440 / w;
  const ky = 220 / (ymax - ymin);
  const ox = 60 - F.lo * kx;
  const oy = 270 + ymin * ky;
  const exact = F.F(F.hi) - F.F(F.lo);
  const approx = riemann(F, F.lo, F.hi, n, c.s.method);
  return {F, n, w, kx, ky, ox, oy, h: w / n, exact, approx, X: (x: number) => ox + x * kx, Y: (y: number) => oy - y * ky};
};
TOAN4_THEORIES.MATH_INTEGRAL_AREA = {
  intro: 'Đường đỏ là f(x) trên [a; b]; các cột xanh là tổng Riemann với n phần chia. Tăng n để thấy tổng tiến về diện tích thật.',
  lines: [
    {title: 'Tích phân là diện tích', tex: `${t('int', `\\int_{a}^{b} f(x)\\,dx = F(b) - F(a)`)}`},
    {title: 'Tổng Riemann', tex: `${t('S', `S_n = \\sum_{i=1}^{n} f(\\xi_i)\\,${t('h', 'h')}`)}\\;,\\qquad ${t('hdef', `h = \\dfrac{b - a}{n}`)}`},
    {title: 'Hội tụ', tex: `${t('lim', `\\lim_{n\\to\\infty} S_n = \\int_{a}^{b} f(x)\\,dx`)}`},
    {title: 'Sai số của xấp xỉ', tex: `${t('err', `E_n = |S_n - \\int_{a}^{b} f|`)}`},
  ],
  terms: {
    int: ft('Tích phân xác định', 'Diện tích đại số giữa đồ thị f và trục hoành trên [a; b] (phần dưới trục tính âm); tính bằng hiệu giá trị nguyên hàm F tại hai đầu mút.', ['area'], (c) => V(ig(c).exact)),
    S: ft('Tổng Riemann Sₙ', 'Cộng diện tích n hình chữ nhật (hoặc hình thang) dựng trên mỗi đoạn chia, chiều cao lấy tại điểm đại diện ξᵢ (đầu trái, đầu phải, trung điểm...).', ['pieces'], (c) => V(ig(c).approx)),
    h: ft('Bề rộng h', 'Độ rộng mỗi đoạn chia (đáy của mỗi cột): chia đều [a; b] thành n phần.', ['hspan'], (c) => V(ig(c).h)),
    hdef: ft('h = (b − a)/n', 'Tăng n thì h nhỏ lại, các cột mảnh dần và "ôm" sát đường cong hơn.', ['hspan'], (c) => V(ig(c).h)),
    lim: ft('Giới hạn n → ∞', 'Khi n tăng không giới hạn, Sₙ tiến tới tích phân, bất kể chọn điểm đại diện nào (với hàm liên tục). Trung điểm và hình thang hội tụ nhanh hơn đầu mút.', ['pieces', 'area'], (c) => V(ig(c).n, undefined, 'phần chia hiện tại')),
    err: ft('Sai số', 'Hiệu giữa tổng Riemann và giá trị đúng của tích phân; giảm khi n tăng, và rất nhỏ với cách trung điểm hoặc hình thang.', ['pieces'], (c) => V(Math.abs(ig(c).approx - ig(c).exact))),
  },
  marks: {
    area: (c) => hPoly([[ig(c).X(ig(c).F.lo), ig(c).oy], ...Array.from({length: 61}, (_, i) => [ig(c).X(ig(c).F.lo + (ig(c).w * i) / 60), ig(c).Y(ig(c).F.f(ig(c).F.lo + (ig(c).w * i) / 60))] as [number, number]), [ig(c).X(ig(c).F.hi), ig(c).oy]], {fill: true, w: 4}),
    pieces: (c) => hAll(Array.from({length: ig(c).n}, (_, i) => {
      const x0 = ig(c).F.lo + i * ig(c).h;
      const yy = c.s.method === 'left' ? ig(c).F.f(x0) : c.s.method === 'right' ? ig(c).F.f(x0 + ig(c).h) : ig(c).F.f(x0 + ig(c).h / 2);
      return c.s.method === 'trap'
        ? hPoly([[ig(c).X(x0), ig(c).oy], [ig(c).X(x0), ig(c).Y(ig(c).F.f(x0))], [ig(c).X(x0 + ig(c).h), ig(c).Y(ig(c).F.f(x0 + ig(c).h))], [ig(c).X(x0 + ig(c).h), ig(c).oy]], {w: 3})
        : hRect(ig(c).X(x0), ig(c).oy - Math.max(0, yy) * ig(c).ky, ig(c).h * ig(c).kx, Math.abs(yy) * ig(c).ky);
    })),
    hspan: (c) => hSpan(ig(c).X(ig(c).F.lo), ig(c).oy + 26, ig(c).X(ig(c).F.lo + ig(c).h), ig(c).oy + 26, `h = ${nf(ig(c).h)}`),
  },
};

// ================================================================== Mặt bậc hai
const qs = (c: FCtx) => {
  const S = SURFACES[c.s.s];
  const az = rad(c.p.az + c.t * 30);
  const el = rad(c.p.el);
  const proj = (v: number[]): [number, number] => {
    const x = v[0] * Math.cos(az) - v[1] * Math.sin(az);
    const y = v[0] * Math.sin(az) + v[1] * Math.cos(az);
    return [280 + 54 * x, 172 - 54 * (v[2] * Math.cos(el) - y * Math.sin(el))];
  };
  const NU = 14;
  const NV = 28;
  const fam1 = Array.from({length: NU + 1}, (_, i) => {
    const u = S.u[0] + ((S.u[1] - S.u[0]) * i) / NU;
    return Array.from({length: NV + 1}, (_, j) => proj(S.fn(u, S.v[0] + ((S.v[1] - S.v[0]) * j) / NV)));
  });
  const fam2 = Array.from({length: NU + 1}, (_, j) => {
    const v = S.v[0] + ((S.v[1] - S.v[0]) * j) / NU;
    return Array.from({length: NV + 1}, (_, i) => proj(S.fn(S.u[0] + ((S.u[1] - S.u[0]) * i) / NV, v)));
  });
  return {S, proj, fam1, fam2};
};
const only = (id: string) => (c: FCtx) => c.s.s === id;
TOAN4_THEORIES.MATH_QUADRIC_SURFACES = {
  intro: 'Chọn mặt ở ô phía trên. Hai họ đường xanh và đỏ trên hình là hai họ đường tham số hóa mặt; kéo "Xoay" hoặc bấm Chạy để đổi góc nhìn.',
  lines: [
    {title: 'Elipxoit', tex: `${t('eE', `\\dfrac{x^{2}}{a^{2}} + \\dfrac{y^{2}}{b^{2}} + \\dfrac{z^{2}}{c^{2}} = 1`)}`, when: only('ellipsoid')},
    {title: 'Hypeboloit một tầng', tex: `${t('eH', `\\dfrac{x^{2}}{a^{2}} + \\dfrac{y^{2}}{b^{2}} - \\dfrac{z^{2}}{c^{2}} = 1`)}`, when: only('hyper1')},
    {title: 'Mặt nón', tex: `${t('eC', `\\dfrac{x^{2}}{a^{2}} + \\dfrac{y^{2}}{b^{2}} = \\dfrac{z^{2}}{c^{2}}`)}`, when: only('cone')},
    {title: 'Paraboloit elip', tex: `${t('eP', `z = \\dfrac{x^{2}}{a^{2}} + \\dfrac{y^{2}}{b^{2}}`)}`, when: only('paraboloid')},
    {title: 'Paraboloit hypebolic (mặt yên ngựa)', tex: `${t('eS', `z = \\dfrac{x^{2}}{a^{2}} - \\dfrac{y^{2}}{b^{2}}`)}`, when: only('saddle')},
    {title: 'Dải Möbius', tex: `${t('eM', `\\text{một mặt, một biên: } \\; \\vec r(u,v)`)}`, when: only('mobius')},
    {title: 'Mặt cắt bởi mặt phẳng', tex: `${t('sec', `\\text{mặt cắt } z = h \\;\\to\\; \\text{conic}`)}`},
  ],
  terms: {
    eE: ft('Phương trình elipxoit', 'Mặt kín, mọi mặt cắt song song với một mặt phẳng tọa độ là elip (hoặc điểm); a, b, c là độ dài ba nửa trục. Khi a = b = c là mặt cầu.', ['fam1', 'fam2'], () => V('x²/a² + y²/b² + z²/c² = 1')),
    eH: ft('Phương trình hypeboloit một tầng', 'Mặt "thắt eo" ở giữa, mặt cắt ngang là elip; điều đặc biệt: mặt chứa các đường thẳng (mặt kẻ), nên dùng làm tháp làm mát.', ['fam1', 'fam2'], () => V('x²/a² + y²/b² − z²/c² = 1')),
    eC: ft('Phương trình mặt nón', 'Hai mặt nón đối đỉnh tại gốc; mọi đường sinh là đường thẳng đi qua gốc. Mặt cắt bởi mặt phẳng cắt trục z cho elip, parabol hay hypebol.', ['fam1', 'fam2'], () => V('x²/a² + y²/b² = z²/c²')),
    eP: ft('Phương trình paraboloit elip', 'Mặt hình chén (như gương parabol): mặt cắt ngang z = h là elip, mặt cắt chứa trục z là parabol.', ['fam1', 'fam2'], () => V('z = x²/a² + y²/b²')),
    eS: ft('Phương trình mặt yên ngựa', 'Cong lên theo phương x và cong xuống theo phương y: có điểm yên ngựa tại gốc (cực tiểu theo một hướng, cực đại theo hướng khác).', ['fam1', 'fam2'], () => V('z = x²/a² − y²/b²')),
    eM: ft('Dải Möbius', 'Mặt không định hướng được: đi một vòng thì mặt trên trở thành mặt dưới; chỉ có một mặt và một mép. Không phải mặt bậc hai nhưng được vẽ cùng để so sánh.', ['fam1', 'fam2'], () => V('một mặt')),
    sec: ft('Mặt cắt', 'Cắt mặt bậc hai bằng một mặt phẳng ta được đường conic (elip, parabol, hypebol hoặc cặp đường thẳng): cách học các mặt này là xét các mặt cắt song song với mặt phẳng tọa độ.', ['fam1']),
  },
  marks: {
    fam1: (c) => hAll(qs(c).fam1.map((pts) => hPoly(pts, {close: false, w: 2.4}))),
    fam2: (c) => hAll(qs(c).fam2.map((pts) => hPoly(pts, {close: false, w: 2.4}))),
  },
};
void hArrow;
void hDisc;
