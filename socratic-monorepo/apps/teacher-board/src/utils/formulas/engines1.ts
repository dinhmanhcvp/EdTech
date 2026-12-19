import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {HL, hLine, hPoly, hRing, hTag} from './hl';

/** gộp mảng hình lồng nhau */
const hAll = (...parts: unknown[]): Shape[] => (parts.flat(Infinity) as (Shape | false | null | undefined)[]).filter((x): x is Shape => !!x);
import type {FCtx, Theory} from './types';

/**
 * Công thức cho các engine React (SVG/DOM) có trạng thái riêng, không phải preset: khí p–V, Hardy–Weinberg, phép lai Punnett.
 * Engine tự đưa số đo của khung hình hiện tại vào `ctx.p` (hình học SVG) và `ctx.s` (chuỗi) rồi gọi `marksOf` như các họ khác.
 * `ENGINE_CTX` là vài trạng thái mẫu cho kiểm thử (engine thật chỉ chạy trong trình duyệt).
 */
export const ENGINE_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE_CTX: Record<string, FCtx[]> = {};

const pathArea = (d: string): Shape[] => [{t: 'path', d, fill: HL, o: 0.22, stroke: HL, w: 3} as unknown as Shape];

// ================================================================== Khí lí tưởng: chu trình p–V
// p: n (mol), V (L), p (atm), T (K), Th, Tc (K), gam, Wnet, Qin, Qout, dU (J, cả chu trình = 0), eta, etaC, sxV0, sxV1 = hệ số ánh xạ V→x (x = a + b·V), ...
// SVG biểu đồ viewBox 370×232: x = 44 + V/Vmax·300, y = 200 − p/pmax·180 → engine đưa vào gx0=44, gxk=300/Vmax, gy0=200, gyk=180/pmax
const gs = (c: FCtx) => {
  const x = (V: number) => c.p.gx0 + c.p.gxk * V;
  const y = (p: number) => c.p.gy0 - c.p.gyk * p;
  return {x, y, n: c.p.n, V: c.p.V, p: c.p.p, T: c.p.T, Th: c.p.Th, Tc: c.p.Tc, gam: c.p.gam, W: c.p.Wnet, Qin: c.p.Qin, Qout: c.p.Qout, eta: c.p.eta, etaC: c.p.etaC};
};
ENGINE_THEORIES.ENGINE_GAS = {
  intro: 'Điểm đỏ là trạng thái hiện tại của khí trong chu trình; vùng xanh là công khí sinh ra trong một chu trình. Chạm vào đại lượng để thấy nó trên đồ thị p–V.',
  lines: [
    {title: 'Phương trình trạng thái', tex: `${t('p', 'p')}\\,${t('V', 'V')} = ${t('n', 'n')}\\,R\\,${t('T', 'T')}`},
    {title: 'Công của khí trong chu trình', tex: `${t('W', 'W')} = \\oint p\\,dV`},
    {title: 'Nguyên lí I', tex: `${t('Q', 'Q')} = \\Delta U + ${t('Wg', 'W')}`},
    {title: 'Hiệu suất động cơ nhiệt', tex: `${t('eta', '\\eta')} = \\dfrac{W}{Q_{vào}} = 1 - \\dfrac{|Q_{ra}|}{Q_{vào}}`},
    {title: 'Hiệu suất lớn nhất (Carnot)', tex: `${t('etaC', '\\eta_{C}')} = 1 - \\dfrac{${t('Tc', 'T_{lạnh}')}}{${t('Th', 'T_{nóng}')}}`},
  ],
  terms: {
    p: ft('Áp suất p', 'Lực khí tác dụng lên mỗi đơn vị diện tích pittông, đọc trên trục tung. Trong chu trình p thay đổi theo từng quá trình (đẳng nhiệt, đẳng áp, đẳng tích, đoạn nhiệt).', ['pt'], (c) => V(gs(c).p, 'atm')),
    V: ft('Thể tích V', 'Thể tích khối khí trong xilanh (độ cao cột khí), đọc trên trục hoành. Khí giãn nở (V tăng) thì sinh công, bị nén (V giảm) thì nhận công.', ['pt'], (c) => V(gs(c).V, 'L')),
    n: ft('Số mol n', 'Lượng khí trong xilanh. Với cùng p, V thì n lớn hơn cho T nhỏ hơn; chu trình giữ nguyên n.', [], (c) => V(gs(c).n, 'mol')),
    T: ft('Nhiệt độ tuyệt đối T', 'Đo mức chuyển động hỗn loạn của phân tử khí; pV/(nR) cho T tại điểm đang xét (khí càng nóng thì các chấm càng đỏ và chạy nhanh).', ['pt'], (c) => V(gs(c).T, 'K')),
    W: ft('Công của chu trình', 'Công khí sinh ra bằng diện tích phần giới hạn bởi đường cong kín trên đồ thị p–V (vùng tô). Chiều kim đồng hồ: khí sinh công (động cơ); ngược chiều: nhận công (máy lạnh).', ['area'], (c) => V(gs(c).W, 'J')),
    Wg: ft('Công W trong nguyên lí I', 'Công khí thực hiện lên môi trường: dương khi giãn nở. Trong một chu trình, nội năng trở về giá trị cũ (ΔU = 0) nên Q tổng cộng bằng đúng công W.', ['area']),
    Q: ft('Nhiệt lượng khí nhận Q', 'Trong cả chu trình Q = Q_vào + Q_ra (Q_ra âm vì khí tỏa nhiệt). Vì ΔU = 0 nên tổng này bằng công W.', ['cycle'], (c) => V(gs(c).Qin + gs(c).Qout, 'J')),
    eta: ft('Hiệu suất η', 'Tỉ lệ nhiệt nhận được biến thành công có ích. Luôn nhỏ hơn 1 vì khí phải nhả bớt nhiệt cho nguồn lạnh; số hiển thị ở dưới đồ thị.', ['area'], (c) => V(gs(c).W > 0 ? gs(c).eta : 'không phải động cơ')),
    etaC: ft('Hiệu suất Carnot η_C', 'Hiệu suất lớn nhất có thể có giữa nguồn nóng T_nóng và lạnh T_lạnh (Tính bằng nhiệt độ tuyệt đối). Mọi chu trình thực giữa hai nhiệt độ này đều có η ≤ η_C; tăng T_nóng hay giảm T_lạnh thì η_C tăng.', ['cycle'], (c) => V(gs(c).etaC)),
    Th: ft('Nhiệt độ nguồn nóng', 'Nhiệt độ cao nhất mà khí đạt trong chu trình (điểm cao nhất của các đường đẳng nhiệt).', ['cycle'], (c) => V(gs(c).Th, 'K')),
    Tc: ft('Nhiệt độ nguồn lạnh', 'Nhiệt độ thấp nhất trong chu trình; khí nhả nhiệt cho nguồn lạnh ở đây.', ['cycle'], (c) => V(gs(c).Tc, 'K')),
  },
  marks: {
    pt: (c) => hRing(gs(c).x(c.p.V), gs(c).y(c.p.p), 11),
    area: (c) => (c.s.d ? pathArea(`${c.s.d} Z`) : hTag(185, 110, 'chưa có chu trình')),
    cycle: (c) => (c.s.d ? [{t: 'path', d: c.s.d, fill: 'none', stroke: HL, w: 5} as unknown as Shape] : hTag(185, 110, 'chưa có chu trình')),
  },
};
ENGINE_CTX.ENGINE_GAS = [
  {p: {n: 1, V: 8, p: 3, T: 400, Th: 600, Tc: 300, gam: 5 / 3, Wnet: 500, Qin: 1500, Qout: -1000, eta: 0.33, etaC: 0.5, gx0: 44, gxk: 20, gy0: 200, gyk: 30}, s: {d: 'M44,200 L100,100 L200,50 L44,200'}, t: 0},
  {p: {n: 3, V: 15, p: 1, T: 200, Th: 900, Tc: 200, gam: 1.4, Wnet: -50, Qin: 100, Qout: -50, eta: 0, etaC: 0.7, gx0: 44, gxk: 10, gy0: 200, gyk: 20}, s: {d: 'M44,200 L120,110'}, t: 0},
];

// ================================================================== Hardy–Weinberg
// SVG 560×300: x = 44 + u·500 (u = tần số p), y = 266 − f·252 (f = tần số kiểu gen)
const hw = (c: FCtx) => {
  const p = c.p.p;
  const q = 1 - p;
  const X = (u: number) => 44 + u * 500;
  const Y = (f: number) => 266 - f * 252;
  const curve = (fn: (u: number) => number): [number, number][] => Array.from({length: 51}, (_, i) => [X(i / 50), Y(fn(i / 50))] as [number, number]);
  return {p, q, X, Y, curve, obs: [c.p.oAA, c.p.oAa, c.p.oaa], op: c.p.op, eq: c.p.eq === 1};
};
ENGINE_THEORIES.ENGINE_HARDY_WEINBERG = {
  intro: 'Ba đường cong là tần số kiểu gen khi quần thể ngẫu phối với tần số alen p; điểm tròn chạy theo thanh trượt, hình thoi là số liệu quan sát.',
  lines: [
    {title: 'Hai alen', tex: `${t('p', 'p')} + ${t('q', 'q')} = 1`},
    {title: 'Cân bằng Hardy–Weinberg', tex: `${t('AA', 'p^2')} + ${t('Aa', '2pq')} + ${t('aa', 'q^2')} = 1`},
    {title: 'Tần số alen từ kiểu gen', tex: `${t('pobs', `p = f_{AA} + \\tfrac12 f_{Aa}`)}`},
    {title: 'Kiểm tra cân bằng', tex: `${t('eq', `f_{AA} \\approx p^2,\\; f_{Aa} \\approx 2pq,\\; f_{aa} \\approx q^2`)}`},
  ],
  terms: {
    p: ft('Tần số alen A', 'Tỉ lệ alen A trong vốn gene của quần thể (0 đến 1), là hoành độ đường nét đứt đứng. Thanh trượt đổi p để xem tần số kiểu gen kì vọng.', ['pline'], (c) => V(hw(c).p)),
    q: ft('Tần số alen a', 'Tỉ lệ alen còn lại: q = 1 − p. Hai alen chiếm trọn vốn gene.', ['pline'], (c) => V(hw(c).q)),
    AA: ft('Tần số kiểu gen AA = p²', 'Xác suất một cá thể nhận hai alen A từ giao tử ngẫu phối: p·p. Là đường parabol đi lên (xanh).', ['cAA'], (c) => V(hw(c).p ** 2)),
    Aa: ft('Tần số kiểu gen Aa = 2pq', 'Hai cách lấy alen khác nhau (A từ bố, a từ mẹ hoặc ngược lại) nên có hệ số 2. Cực đại 0,5 khi p = q = 0,5; tần số dị hợp tối đa luôn là 50 %.', ['cAa'], (c) => V(2 * hw(c).p * hw(c).q)),
    aa: ft('Tần số kiểu gen aa = q²', 'Xác suất nhận hai alen a, đường parabol đi xuống (đỏ). Bệnh di truyền lặn hiếm vẫn có nhiều người mang gene: nếu q² = 0,0001 thì q = 0,01 và dị hợp 2pq ≈ 2 %.', ['caa'], (c) => V(hw(c).q ** 2)),
    pobs: ft('Tần số alen quan sát', 'Từ số liệu kiểu gen đo được (hình thoi), p = tần số AA cộng nửa tần số Aa; dùng để so sánh với dự đoán Hardy–Weinberg.', ['obs'], (c) => V(hw(c).op)),
    eq: ft('Điều kiện cân bằng', 'Quần thể cân bằng nếu hình thoi (quan sát) nằm trên các đường cong tương ứng. Cần ngẫu phối, quần thể lớn, không đột biến, không di nhập và không chọn lọc; sau một thế hệ ngẫu phối quần thể về đúng p², 2pq, q².', ['obs', 'cAA', 'cAa', 'caa'], (c) => V(hw(c).eq ? 'đang cân bằng' : 'chưa cân bằng')),
  },
  marks: {
    pline: (c) => hAll(hLine(hw(c).X(hw(c).p), hw(c).Y(0), hw(c).X(hw(c).p), hw(c).Y(1), {w: 4, dash: '5 4'}), hTag(hw(c).X(hw(c).p), 12, `p = ${nf(hw(c).p, 3)}`)),
    cAA: (c) => hAll(hPoly(hw(c).curve((u) => u * u), {close: false, w: 5}), hRing(hw(c).X(hw(c).p), hw(c).Y(hw(c).p ** 2), 9)),
    cAa: (c) => hAll(hPoly(hw(c).curve((u) => 2 * u * (1 - u)), {close: false, w: 5}), hRing(hw(c).X(hw(c).p), hw(c).Y(2 * hw(c).p * hw(c).q), 9)),
    caa: (c) => hAll(hPoly(hw(c).curve((u) => (1 - u) ** 2), {close: false, w: 5}), hRing(hw(c).X(hw(c).p), hw(c).Y(hw(c).q ** 2), 9)),
    obs: (c) => hAll(hw(c).obs.map((f) => hRing(hw(c).X(hw(c).op), hw(c).Y(f), 11))),
  },
};
ENGINE_CTX.ENGINE_HARDY_WEINBERG = [
  {p: {p: 0.2, oAA: 0.04, oAa: 0.32, oaa: 0.64, op: 0.2, eq: 1}, s: {}, t: 0},
  {p: {p: 0.9, oAA: 0.5, oAa: 0.1, oaa: 0.4, op: 0.55, eq: 0}, s: {}, t: 0},
];

// ================================================================== Phép lai Punnett (bảng DOM, không có lớp làm nổi trên hình)
const pn = (c: FCtx) => ({n1: c.p.n1, n2: c.p.n2, cells: c.p.cells, f: c.p.f, het: Math.round(Math.log2(Math.max(1, c.p.n1)))});
ENGINE_THEORIES.ENGINE_PUNNETT = {
  intro: 'Bảng Punnett liệt kê mọi tổ hợp giao tử của bố mẹ; chạm một kiểu hình trong bảng để gộp các ô cùng kiểu hình.',
  lines: [
    {title: 'Số loại giao tử', tex: `${t('gam', `2^{h}`)}\\quad (h:\\ \\text{số cặp gene dị hợp độc lập})`},
    {title: 'Số ô của bảng', tex: `${t('cells', `N = n_1 \\times n_2`)}`},
    {title: 'Xác suất kiểu hình', tex: `${t('prob', `P = \\dfrac{\\text{số ô cùng kiểu hình}}{\\text{tổng số ô}}`)}`},
    {title: 'Hoán vị gene', tex: `${t('f', `f`)}:\\quad \\text{giao tử hoán vị} = \\dfrac f2,\\; \\text{giao tử liên kết} = \\dfrac{1 - f}{2}`},
  ],
  terms: {
    gam: ft('Số loại giao tử', 'Mỗi cặp gene dị hợp phân li độc lập cho 2 loại giao tử, nên cơ thể dị hợp h cặp cho 2^h loại với tỉ lệ bằng nhau (nếu không có liên kết hay hoán vị).', [], (c) => V(pn(c).n1, undefined, `2^{${pn(c).het}}`)),
    cells: ft('Số ô của bảng', 'Mỗi ô là một hợp tử có thể tạo thành, bằng số loại giao tử bố nhân số loại giao tử mẹ. Ô nhiều hơn khi cơ thể dị hợp nhiều cặp gene.', [], (c) => V(pn(c).cells)),
    prob: ft('Xác suất kiểu hình', 'Các tổ hợp giao tử ngang xác suất nên tỉ lệ kiểu hình bằng tỉ lệ số ô: ví dụ AaBb × AaBb cho 9 : 3 : 3 : 1 trên 16 ô.', [], (c) => V(pn(c).cells, undefined, 'tổng số ô')),
    f: ft('Tần số hoán vị f', 'Chỉ có khi hai gene cùng nằm trên một nhiễm sắc thể: f = 50 % tương đương phân li độc lập (9:3:3:1), f = 0 là liên kết hoàn toàn; trong khoảng đó là hoán vị gene (f càng lớn thì hai gene càng xa nhau).', [], (c) => V(pn(c).f, undefined, 'f')),
  },
  marks: {},
};
ENGINE_CTX.ENGINE_PUNNETT = [{p: {n1: 4, n2: 4, cells: 16, f: 0.5}, s: {}, t: 0}, {p: {n1: 2, n2: 1, cells: 2, f: 0}, s: {}, t: 0}];
