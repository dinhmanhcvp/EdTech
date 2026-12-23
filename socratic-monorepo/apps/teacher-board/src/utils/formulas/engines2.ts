import {ft, nf, t, V} from './dsl';
import {cGuide, cLine, cRing, cTag} from './canvasHl';
import type {CanvasMark, FCtx, Theory} from './types';

/**
 * Công thức chung cho engine đồ thị GraphEngine (hàm do giáo viên gõ, nên là công thức theo CHẾ ĐỘ, không theo hàm cụ thể):
 * nghiệm, giao điểm, cực trị, tiếp tuyến, diện tích giữa hai đồ thị.
 * Engine đưa vào `ctx.p`: `n` điểm đặc biệt, `x{i}`, `y{i}`, `k{i}` (1 giao điểm, 2 nghiệm, 3 cực đại, 4 cực tiểu), hover `has/hx/hy/hk`,
 * diện tích `sh/a/b/area`; và vào `L` (mark): `ox, oy, kx, ky` với px = ox + kx·x, py = oy + ky·y.
 */
export const ENGINE_GRAPH_THEORIES: Record<string, Theory<CanvasMark[]>> = {};
export const ENGINE_GRAPH_CTX: FCtx[] = [
  {p: {n: 3, x0: 1, y0: 0, k0: 2, x1: -1, y1: 1, k1: 1, x2: 2, y2: 4, k2: 3, has: 1, hx: 1, hy: 2, hk: 3, sh: 1, a: -1, b: 2, area: 4.5}, s: {}, t: 0},
  {p: {n: 0, has: 0, sh: 0}, s: {}, t: 0},
];

const pts = (c: FCtx, kinds: number[]) => {
  const out: {x: number; y: number}[] = [];
  for (let i = 0; i < (c.p.n ?? 0); i++) if (kinds.includes(c.p[`k${i}`])) out.push({x: c.p[`x${i}`], y: c.p[`y${i}`]});
  return out;
};
const sx = (L: Record<string, number>, x: number) => L.ox + L.kx * x;
const sy = (L: Record<string, number>, y: number) => L.oy + L.ky * y;
const ringsOf = (kinds: number[]) => (c: FCtx): CanvasMark[] => {
  const ps = pts(c, kinds);
  return [(g, L) => { ps.forEach((q) => cRing(g, sx(L, q.x), sy(L, q.y), 12)); }];
};
const none = (c: FCtx, kinds: number[]) => pts(c, kinds).length === 0;

ENGINE_GRAPH_THEORIES.ENGINE_GRAPH = {
  intro: 'Bật các nút Nghiệm, Giao điểm, Cực trị, Tiếp tuyến hoặc Diện tích rồi rê vào đường cong; chạm một đại lượng để thấy nó trên đồ thị.',
  lines: [
    {title: 'Nghiệm', tex: `${t('zero', 'f(x_0) = 0')}`, when: (c) => !none(c, [2])},
    {title: 'Giao điểm hai đồ thị', tex: `${t('inter', 'f(x_0) = g(x_0)')}`, when: (c) => !none(c, [1])},
    {title: 'Cực trị', tex: `${t('ext', "f'(x_0) = 0")}`, when: (c) => !none(c, [3, 4])},
    {title: 'Tiếp tuyến tại điểm đang rê', tex: `y - ${t('y0', 'y_0')} = ${t('k', "f'(x_0)")}\\,(x - ${t('x0', 'x_0')})`, when: (c) => c.p.has === 1},
    {title: 'Diện tích giữa hai đồ thị', tex: `${t('S', 'S')} = \\displaystyle\\int_{${t('a', 'a')}}^{${t('b', 'b')}} |f(x) - g(x)|\\,dx`, when: (c) => c.p.sh === 1},
  ],
  terms: {
    zero: ft('Nghiệm của phương trình f(x) = 0', 'Hoành độ giao điểm của đồ thị với trục hoành; tại đó y = 0. Số nghiệm là số lần đường cong cắt hoặc chạm trục Ox.', ['zeros'], (c) => V(pts(c, [2]).length, 'nghiệm trong khung')),
    inter: ft('Giao điểm f(x) = g(x)', 'Điểm mà hai đồ thị có cùng hoành độ và cùng tung độ; hoành độ là nghiệm của phương trình f(x) = g(x).', ['inters'], (c) => V(pts(c, [1]).length, 'giao điểm trong khung')),
    ext: ft("Cực trị: f'(x) = 0", "Tại cực đại hoặc cực tiểu tiếp tuyến nằm ngang (f'(x) = 0) và f' đổi dấu: cực đại khi đổi từ + sang −, cực tiểu khi đổi từ − sang +.", ['exts'], (c) => V(pts(c, [3, 4]).length, 'cực trị trong khung')),
    x0: ft('Hoành độ x₀', 'Hoành độ của điểm đang rê chuột hoặc ngón tay trên đường cong.', ['pt'], (c) => V(c.p.hx)),
    y0: ft('Tung độ y₀', 'Giá trị f(x₀) của hàm tại điểm đang chọn.', ['pt'], (c) => V(c.p.hy)),
    k: ft("Hệ số góc k = f'(x₀)", "Đạo hàm tại x₀ bằng hệ số góc của tiếp tuyến: k > 0 thì hàm đang tăng, k < 0 thì giảm, k = 0 thì tiếp tuyến nằm ngang.", ['tan'], (c) => V(c.p.hk)),
    S: ft('Diện tích S', 'Diện tích phần mặt phẳng giới hạn bởi hai đồ thị và hai đường thẳng x = a, x = b; lấy trị tuyệt đối để diện tích luôn dương.', ['band'], (c) => V(c.p.area)),
    a: ft('Cận a', 'Cận dưới của đoạn tính diện tích (giao điểm đầu tiên của hai đồ thị).', ['band'], (c) => V(c.p.a)),
    b: ft('Cận b', 'Cận trên của đoạn tính diện tích (giao điểm cuối cùng của hai đồ thị).', ['band'], (c) => V(c.p.b)),
  },
  marks: {
    zeros: ringsOf([2]),
    inters: ringsOf([1]),
    exts: ringsOf([3, 4]),
    pt: (c) => !c.p.has ? [] : [(g, L) => { cRing(g, sx(L, c.p.hx), sy(L, c.p.hy), 12); cTag(g, sx(L, c.p.hx) + 16, sy(L, c.p.hy) - 14, `(${nf(c.p.hx, 3)} ; ${nf(c.p.hy, 3)})`, 'left'); }],
    tan: (c) => !c.p.has ? [] : [(g, L) => {
      const x1 = c.p.hx - 3, x2 = c.p.hx + 3;
      cLine(g, sx(L, x1), sy(L, c.p.hy - 3 * c.p.hk), sx(L, x2), sy(L, c.p.hy + 3 * c.p.hk), {w: 4});
      cRing(g, sx(L, c.p.hx), sy(L, c.p.hy), 9);
    }],
    band: (c) => !c.p.sh ? [] : [(g, L) => {
      cGuide(g, sx(L, c.p.a), 0, sx(L, c.p.a), L.h);
      cGuide(g, sx(L, c.p.b), 0, sx(L, c.p.b), L.h);
      cTag(g, (sx(L, c.p.a) + sx(L, c.p.b)) / 2, L.h - 24, `S = ${nf(c.p.area, 3)}`, 'center');
    }],
  },
};

// ================================================================== Tổng Riemann (MathPlotEngine, chế độ tích phân)
// p: n (số hình chữ nhật), A, B (cận), dx, S (tổng Riemann), I (tích phân đúng), err, y{i} (f tại điểm giữa); L: ox, oy, sc (px/đơn vị), w, h
export const ENGINE_RIEMANN_CTX: FCtx[] = [
  {p: {n: 4, A: -1.8, B: 1.8, dx: 0.9, S: 2.1, I: 2.5, err: 0.4, y0: 1, y1: 2, y2: 2, y3: 1}, s: {}, t: 0},
];
const rm = (c: FCtx) => {
  const n = c.p.n ?? 0;
  const xs = Array.from({length: n}, (_, i) => ({x: c.p.A + (i + 0.5) * c.p.dx, xl: c.p.A + i * c.p.dx, y: c.p[`y${i}`]}));
  return {n, xs};
};
const rmx = (L: Record<string, number>, x: number) => L.ox + L.sx * x;
const rmy = (L: Record<string, number>, y: number) => L.oy - L.sy * y;
ENGINE_GRAPH_THEORIES.ENGINE_RIEMANN = {
  intro: 'Chia [A; B] thành N phần bằng nhau, lấy chiều cao tại điểm giữa mỗi phần: tổng diện tích các hình chữ nhật xấp xỉ tích phân. Tăng N thì sai số giảm.',
  lines: [
    {title: 'Bề rộng mỗi hình chữ nhật', tex: `${t('dx', '\\Delta x')} = \\dfrac{${t('B', 'B')} - ${t('A', 'A')}}{${t('n', 'N')}}`},
    {title: 'Tổng Riemann (điểm giữa)', tex: `${t('S', 'S_N')} = \\sum_{i=1}^{N} ${t('fx', 'f(x_i^*)')}\\,\\Delta x`},
    {title: 'Tích phân xác định', tex: `${t('I', 'I')} = \\displaystyle\\int_{A}^{B} f(x)\\,dx = F(B) - F(A)`},
    {title: 'Sai số', tex: `${t('err', '\\Delta')} = |S_N - I|`},
  ],
  terms: {
    n: ft('Số phần N', 'Số hình chữ nhật chia đoạn [A; B]. N càng lớn thì các hình chữ nhật càng mảnh và càng ôm sát đồ thị.', ['rects'], (c) => V(c.p.n)),
    A: ft('Cận dưới A', 'Đầu trái của đoạn lấy tích phân.', ['span'], (c) => V(c.p.A)),
    B: ft('Cận trên B', 'Đầu phải của đoạn lấy tích phân.', ['span'], (c) => V(c.p.B)),
    dx: ft('Bề rộng Δx', 'Chiều rộng của mỗi hình chữ nhật, bằng độ dài đoạn chia cho N.', ['w1'], (c) => V(c.p.dx)),
    fx: ft('Chiều cao f(xᵢ*)', 'Giá trị của hàm tại điểm giữa mỗi phần (chấm xanh), chính là chiều cao hình chữ nhật; hình dưới trục hoành cho giá trị âm.', ['samples']),
    S: ft('Tổng Riemann S_N', 'Tổng diện tích đại số của các hình chữ nhật (phần dưới trục hoành tính âm), là xấp xỉ của tích phân.', ['rects'], (c) => V(c.p.S)),
    I: ft('Tích phân I', 'Diện tích đại số giữa đồ thị và trục hoành trên [A; B], tính chính xác bằng nguyên hàm F(B) − F(A).', ['span'], (c) => V(c.p.I)),
    err: ft('Sai số Δ', 'Độ lệch giữa tổng Riemann và tích phân đúng; giảm dần khi N tăng (với quy tắc điểm giữa, sai số giảm theo 1/N²).', ['rects', 'span'], (c) => V(c.p.err)),
  },
  marks: {
    rects: (c) => [(g, L) => {
      g.save(); g.strokeStyle = '#F59E0B'; g.lineWidth = 3; g.fillStyle = 'rgba(245,158,11,0.25)';
      rm(c).xs.forEach((q) => { const x = rmx(L, q.xl), w = L.sx * c.p.dx, y = rmy(L, q.y), y0 = rmy(L, 0); g.fillRect(x, Math.min(y, y0), w, Math.abs(y0 - y)); g.strokeRect(x, Math.min(y, y0), w, Math.abs(y0 - y)); });
      g.restore();
    }],
    samples: (c) => [(g, L) => rm(c).xs.forEach((q) => { cGuide(g, rmx(L, q.x), rmy(L, 0), rmx(L, q.x), rmy(L, q.y)); cRing(g, rmx(L, q.x), rmy(L, q.y), 7); })],
    w1: (c) => [(g, L) => { const q = rm(c).xs[0]; const y = rmy(L, 0) + 14; cLine(g, rmx(L, q.xl), y, rmx(L, q.xl + c.p.dx), y, {w: 4}); cTag(g, rmx(L, q.x), y + 16, `Δx = ${nf(c.p.dx, 3)}`); }],
    span: (c) => [(g, L) => { cGuide(g, rmx(L, c.p.A), 0, rmx(L, c.p.A), L.h); cGuide(g, rmx(L, c.p.B), 0, rmx(L, c.p.B), L.h); cTag(g, rmx(L, (c.p.A + c.p.B) / 2), L.h - 20, `I = ${nf(c.p.I, 3)}`); }],
  },
};

// ================================================================== Hình học không gian (GeometryEngine): mọi khối
// p: nV, nE, nF, S (diện tích toàn phần), V (thể tích), sec (1 nếu có thiết diện), secS, secP, secN
// L (hình chiếu của khung hình): nF, f{i}n, f{i}x{k}, f{i}y{k}, f{i}fr (mặt hướng về người xem), ns, sx{k}, sy{k}
export const ENGINE_GEOMETRY_CTX: FCtx[] = [
  {p: {nV: 8, nE: 12, nF: 6, S: 24, V: 8, sec: 1, secS: 3.5, secP: 7, secN: 4}, s: {}, t: 0},
  {p: {nV: 5, nE: 8, nF: 5, S: 20, V: 5, sec: 0}, s: {}, t: 0},
];
const gFaces = (L: Record<string, number>) => Array.from({length: L.nF ?? 0}, (_, i) => ({fr: L[`f${i}fr`] === 1, pts: Array.from({length: L[`f${i}n`]}, (_, k) => ({x: L[`f${i}x${k}`], y: L[`f${i}y${k}`]}))}));
const poly = (g: CanvasRenderingContext2D, pts: {x: number; y: number}[]) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath(); };
const facesFill: CanvasMark = (g, L) => {
  g.save(); g.fillStyle = 'rgba(245,158,11,0.32)'; g.strokeStyle = '#F59E0B'; g.lineWidth = 3;
  gFaces(L).filter((f) => f.fr).forEach((f) => { poly(g, f.pts); g.fill(); g.stroke(); });
  g.restore();
};
ENGINE_GRAPH_THEORIES.ENGINE_GEOMETRY = {
  intro: 'Chạm một đại lượng để thấy các mặt, cạnh, đỉnh của khối hoặc thiết diện đang được tính. Xoay khối để xem các phía khác.',
  lines: [
    {title: 'Công thức Euler cho khối đa diện lồi', tex: `${t('nV', 'V')} - ${t('nE', 'E')} + ${t('nF', 'F')} = 2`},
    {title: 'Diện tích toàn phần', tex: `${t('S', 'S_{tp}')} = \\sum S_{\\text{mặt}}`},
    {title: 'Thể tích', tex: `${t('Vol', 'V')} = ${t('Sd', 'S_{đáy}')}\\cdot h\\ \\text{(lăng trụ, hộp)};\\quad V = \\tfrac13\\,S_{đáy}\\cdot h\\ \\text{(chóp)}`},
    {title: 'Thiết diện', tex: `${t('secS', 'S_{td}')},\\ ${t('secP', 'P_{td}')}`, when: (c) => c.p.sec === 1},
  ],
  terms: {
    nV: ft('Số đỉnh V', 'Mỗi đỉnh là điểm gặp nhau của ít nhất ba cạnh. Đếm các điểm góc của khối.', ['verts'], (c) => V(c.p.nV)),
    nE: ft('Số cạnh E', 'Cạnh là đoạn giao của hai mặt kề nhau; mỗi cạnh chung cho đúng hai mặt.', ['edges'], (c) => V(c.p.nE)),
    nF: ft('Số mặt F', 'Số mặt đa giác phẳng bao quanh khối. Hệ thức V − E + F = 2 đúng với mọi khối đa diện lồi.', ['faces'], (c) => V(c.p.nF)),
    S: ft('Diện tích toàn phần', 'Tổng diện tích mọi mặt của khối (không tính trong lòng). Với khối có mặt bên và mặt đáy thì bằng diện tích xung quanh cộng diện tích các đáy.', ['faces'], (c) => V(c.p.S)),
    Vol: ft('Thể tích V', 'Lượng không gian khối chiếm chỗ, tính theo đơn vị độ dài khối. Số hiển thị lấy từ kích thước hiện tại.', ['faces'], (c) => V(c.p.V)),
    Sd: ft('Diện tích đáy S_đáy', 'Diện tích mặt đáy (mặt đầu tiên của khối); nhân với chiều cao h (vuông góc với đáy) cho thể tích lăng trụ, chia 3 cho chóp.', ['faces']),
    secS: ft('Diện tích thiết diện', 'Diện tích đa giác tạo bởi mặt phẳng cắt và khối; hiện ở hình phẳng bên trái và nổi trên khối.', ['sec'], (c) => V(c.p.secS)),
    secP: ft('Chu vi thiết diện', 'Tổng độ dài các cạnh của thiết diện; mỗi cạnh là giao tuyến của mặt phẳng cắt với một mặt của khối.', ['sec'], (c) => V(c.p.secP)),
  },
  marks: {
    faces: () => [facesFill],
    edges: () => [(g, L) => { g.save(); g.strokeStyle = '#F59E0B'; g.lineWidth = 4.5; g.lineCap = 'round'; gFaces(L).forEach((f) => { poly(g, f.pts); g.stroke(); }); g.restore(); }],
    verts: () => [(g, L) => gFaces(L).forEach((f) => f.fr && f.pts.forEach((q) => cRing(g, q.x, q.y, 7)))],
    sec: (c) => (c.p.sec === 1 ? [(g, L) => {
      const pts = Array.from({length: L.ns ?? 0}, (_, k) => ({x: L[`sx${k}`], y: L[`sy${k}`]}));
      if (pts.length < 3) return;
      g.save(); g.fillStyle = 'rgba(245,158,11,0.45)'; g.strokeStyle = '#F59E0B'; g.lineWidth = 4; poly(g, pts); g.fill(); g.stroke(); g.restore();
    }] : []),
  },
};

// ================================================================== MathPlotEngine: hàm số / dao động / nguyên hàm
// p: kind (1 dao động x(t), 2 y = A·sin/cos(ωx+φ)+D, 3 đa thức, 4 nguyên hàm), A, w, phi, D, C, x0, y0, k, cos (1 nếu cos); L: ox, oy, sc, w, h
export const ENGINE_MATHPLOT_CTX: FCtx[] = [
  {p: {kind: 1, A: 5, w: 6.28, phi: 1.57, cos: 1, x0: 1, y0: 1, k: 1}, s: {}, t: 0},
  {p: {kind: 2, A: 2, w: 3, phi: 0.5, D: 1, cos: 0, x0: 1, y0: 1, k: 1}, s: {}, t: 0},
  {p: {kind: 3, x0: 1, y0: 2, k: 3}, s: {}, t: 0},
  {p: {kind: 4, C: 1, F0: 1, x0: 1, y0: 2, k: 3}, s: {}, t: 0},
];
const mpX = (L: Record<string, number>, x: number) => L.ox + L.sx * x;
const mpY = (L: Record<string, number>, y: number) => L.oy - L.sy * y;
const mk = (c: FCtx) => c.p.kind;
const T = (c: FCtx) => (c.p.w ? (2 * Math.PI) / Math.abs(c.p.w) : 0);
ENGINE_GRAPH_THEORIES.ENGINE_MATHPLOT = {
  intro: 'Chạm một đại lượng trong công thức để thấy nó trên đồ thị; thanh trượt tham số đổi thì số và hình đổi theo.',
  lines: [
    {title: 'Dao động điều hòa', tex: `x(t) = ${t('A', 'A')}\\cos(${t('w', '\\omega')}t + ${t('phi', '\\varphi')})`, when: (c) => mk(c) === 1 && c.p.cos === 1},
    {title: 'Dao động điều hòa', tex: `x(t) = ${t('A', 'A')}\\sin(${t('w', '\\omega')}t + ${t('phi', '\\varphi')})`, when: (c) => mk(c) === 1 && c.p.cos !== 1},
    {title: 'Hàm lượng giác', tex: `y = ${t('A', 'A')}\\sin(${t('w', '\\omega')}x + ${t('phi', '\\varphi')}) + ${t('D', 'D')}`, when: (c) => mk(c) === 2 && c.p.cos !== 1},
    {title: 'Hàm lượng giác', tex: `y = ${t('A', 'A')}\\cos(${t('w', '\\omega')}x + ${t('phi', '\\varphi')}) + ${t('D', 'D')}`, when: (c) => mk(c) === 2 && c.p.cos === 1},
    {title: 'Chu kì và tần số', tex: `${t('T', 'T')} = \\dfrac{2\\pi}{\\omega}`, when: (c) => mk(c) === 1 || mk(c) === 2},
    {title: 'Vận tốc cực đại', tex: `${t('vmax', 'v_{max}')} = A\\omega`, when: (c) => mk(c) === 1},
    {title: 'Tiếp tuyến tại x₀', tex: `y - ${t('y0', 'y_0')} = ${t('k', "f'(x_0)")}\\,(x - ${t('x0', 'x_0')})`, when: (c) => (mk(c) === 3 || mk(c) === 4) && c.p.x0 !== undefined},
    {title: 'Nguyên hàm', tex: `F(x) = \\int f(x)\\,dx + ${t('C', 'C')},\\quad F'(x) = f(x)`, when: (c) => mk(c) === 4},
  ],
  terms: {
    A: ft('Biên độ A', 'Giá trị lớn nhất của |x| (độ lệch cực đại khỏi vị trí cân bằng); đồ thị chạm hai đường nằm ngang y = ±A (cộng thêm D nếu có).', ['amp'], (c) => V(c.p.A)),
    w: ft('Tần số góc ω', 'Cho biết hàm lặp nhanh thế nào: trong 2π giây (hoặc 2π đơn vị x) pha tăng thêm một vòng, nên ω càng lớn thì các sóng càng dày.', ['period'], (c) => V(c.p.w, 'rad/đơn vị')),
    phi: ft('Pha ban đầu φ', 'Pha tại t = 0 hoặc x = 0; dời đồ thị sang trái khi φ > 0 một đoạn φ/ω. Chấm trên trục tung là giá trị khởi đầu.', ['start'], (c) => V(c.p.phi, 'rad')),
    D: ft('Hằng số dịch D', 'Dời cả đồ thị lên (D > 0) hoặc xuống (D < 0); đường giữa của sóng là y = D.', ['mid'], (c) => V(c.p.D ?? 0)),
    T: ft('Chu kì T', 'Khoảng t (hoặc x) ngắn nhất để đồ thị lặp lại: T = 2π/ω; đoạn sáng là đúng một chu kì tính từ 0. Tần số f = 1/T.', ['period'], (c) => V(T(c))),
    vmax: ft('Vận tốc cực đại', 'Đạo hàm của x(t) có biên độ Aω; đạt khi vật qua vị trí cân bằng (x = 0) và bằng 0 ở biên.', ['amp'], (c) => V(Math.abs(c.p.A * c.p.w), 'cm/s')),
    x0: ft('Hoành độ x₀', 'Điểm chọn trên đồ thị để dựng tiếp tuyến (thanh trượt x₀).', ['tan'], (c) => V(c.p.x0)),
    y0: ft('Tung độ y₀', 'Giá trị f(x₀) của hàm tại điểm tiếp xúc.', ['tan'], (c) => V(c.p.y0)),
    k: ft("Hệ số góc f'(x₀)", "Đạo hàm tại x₀: tiếp tuyến đi lên khi dương, đi xuống khi âm, nằm ngang khi bằng 0 (nghi ngờ có cực trị).", ['tan'], (c) => V(c.p.k)),
    C: ft('Hằng số C', 'Các nguyên hàm của cùng một hàm chỉ khác nhau hằng số C: đồ thị chỉ tịnh tiến lên xuống, độ dốc tại mỗi x không đổi. Chấm là F(0) = C.', ['c0'], (c) => V(c.p.C)),
  },
  marks: {
    amp: (c) => c.p.A === undefined ? [] : [(g, L) => { const D = c.p.D ?? 0; cGuide(g, 0, mpY(L, D + c.p.A), L.w, mpY(L, D + c.p.A)); cGuide(g, 0, mpY(L, D - c.p.A), L.w, mpY(L, D - c.p.A)); }],
    mid: (c) => [(g, L) => cLine(g, 0, mpY(L, c.p.D ?? 0), L.w, mpY(L, c.p.D ?? 0), {w: 3})],
    period: (c) => !c.p.w ? [] : [(g, L) => { const Tp = T(c); const y = mpY(L, 0) + 18; cLine(g, mpX(L, 0), y, mpX(L, Tp), y, {w: 5}); cTag(g, mpX(L, Tp / 2), y + 16, `T = ${nf(Tp, 3)}`); }],
    start: (c) => c.p.phi === undefined ? [] : [(g, L) => { const y = c.p.A * (c.p.cos === 1 ? Math.cos(c.p.phi) : Math.sin(c.p.phi)) + (c.p.D ?? 0); cRing(g, mpX(L, 0), mpY(L, y), 9); }],
    tan: (c) => c.p.x0 === undefined ? [] : [(g, L) => { const sp = 3; cLine(g, mpX(L, c.p.x0 - sp), mpY(L, c.p.y0 - sp * c.p.k), mpX(L, c.p.x0 + sp), mpY(L, c.p.y0 + sp * c.p.k), {w: 4}); cRing(g, mpX(L, c.p.x0), mpY(L, c.p.y0), 9); }],
    c0: (c) => !Number.isFinite(c.p.F0) ? [] : [(g, L) => { cRing(g, mpX(L, 0), mpY(L, c.p.F0), 10); cTag(g, mpX(L, 0) + 16, mpY(L, c.p.F0) - 12, `F(0) = ${nf(c.p.F0, 3)}`, 'left'); }],
  },
};
