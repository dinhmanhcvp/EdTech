import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hLine, hPoly, hRect, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho engine toán SVG đợt 15: khối tròn xoay (đĩa Riemann) và hình học động (tam giác, đường Euler). */
export const ENGINE15_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE15_CTX: Record<string, FCtx[]> = {};

// ============================================================ Khối tròn xoay
// p: n, a, b, dx, V (tổng đĩa), I (tích phân số), err, angle, rmax; hình 2D: x0=35,y0=125,W=450,H=90; r{i} bán kính đĩa; pn, px{i}, py{i} (đường |f| theo SVG)
ENGINE15_THEORIES.ENGINE_REVOLUTION = {
  intro: 'Cắt khối tròn xoay thành n đĩa mỏng; mỗi đĩa là hình trụ bán kính |f(x)| và dày Δx. Chạm một đại lượng để thấy nó trên hình các đĩa.',
  lines: [
    {title: 'Thể tích khối tròn xoay quanh Ox', tex: `${t('Vt', 'V')} = \\pi \\displaystyle\\int_{${t('a', 'a')}}^{${t('b', 'b')}} ${t('f', 'f(x)')}^2\\,dx`},
    {title: 'Xấp xỉ bằng n đĩa (điểm giữa)', tex: `V \\approx ${t('S', '\\pi \\textstyle\\sum_{i=1}^{n} f(x_i)^2\\,\\Delta x')},\\quad ${t('dx', '\\Delta x')} = \\dfrac{b-a}{${t('n', 'n')}}`},
    {title: 'Sai lệch', tex: `${t('err', '|S - V|')}`},
    {title: 'Phần quét góc θ', tex: `V_\\theta = V\\cdot\\dfrac{${t('th', '\\theta')}}{360^\\circ}`},
  ],
  terms: {
    Vt: ft('Thể tích V', 'Tích phân π∫f² là giới hạn của tổng thể tích các đĩa khi n tăng dần; đây là giá trị chính xác mà tổng đĩa tiến tới.', ['all'], (c) => V(c.p.I)),
    a: ft('Cận a', 'Điểm đầu của đoạn được quay; cạnh trái của các đĩa.', ['ends'], (c) => V(c.p.a)),
    b: ft('Cận b', 'Điểm cuối của đoạn được quay; cạnh phải của các đĩa.', ['ends'], (c) => V(c.p.b)),
    f: ft('Bán kính |f(x)|', 'Mỗi đĩa có bán kính bằng giá trị |f| tại giữa đoạn của nó, nên đường cam là biên của khối; diện tích đĩa là πf².', ['curve']),
    S: ft('Tổng các đĩa', 'Cộng thể tích mọi đĩa trụ π f(xᵢ)² Δx. Là xấp xỉ, sát hơn khi n lớn.', ['all'], (c) => V(c.p.V)),
    dx: ft('Độ dày đĩa Δx', 'Chia đều đoạn [a; b] thành n phần; Δx là bề rộng mỗi hình chữ nhật Riemann.', ['one'], (c) => V(c.p.dx)),
    n: ft('Số lát cắt n', 'Càng nhiều đĩa mỏng thì phần "bậc thang" thừa thiếu càng nhỏ và tổng đĩa càng gần thể tích thật.', ['all'], (c) => V(c.p.n)),
    err: ft('Sai lệch |S − V|', 'Chênh lệch giữa tổng đĩa và tích phân số tham chiếu; giảm khi tăng n.', ['all'], (c) => V(c.p.err)),
    th: ft('Góc quay θ', 'Chỉ làm thay đổi phần khối hiển thị: θ = 360° là khối đầy đủ, nửa vòng thì thể tích bằng một nửa.', ['curve'], (c) => V(c.p.angle, '°')),
  },
  marks: {
    all: (c) => hAll(...Array.from({length: c.p.n}, (_, i) => hRect(35 + (i * 450) / c.p.n, 125 - (c.p[`r${i}`] / c.p.rmax) * 90, 450 / c.p.n, (c.p[`r${i}`] / c.p.rmax) * 90))),
    one: (c) => hAll(hRect(35, 125 - (c.p.r0 / c.p.rmax) * 90, 450 / c.p.n, (c.p.r0 / c.p.rmax) * 90), hTag(35 + 225 / c.p.n, 142, `Δx = ${nf(c.p.dx, 3)}`)),
    ends: (c) => hAll(hLine(35, 20, 35, 125, {w: 4}), hLine(485, 20, 485, 125, {w: 4})),
    curve: (c) => hPoly(Array.from({length: c.p.pn}, (_, i) => [c.p[`px${i}`], c.p[`py${i}`]] as [number, number]), {close: false, w: 5}),
  },
};
ENGINE15_CTX.ENGINE_REVOLUTION = [
  {p: {n: 3, a: 0, b: 2, dx: 0.67, V: 8, I: 8.4, err: 0.4, angle: 360, rmax: 2, r0: 0.33, r1: 1, r2: 1.67, pn: 3, px0: 35, py0: 125, px1: 260, py1: 80, px2: 485, py2: 35}, s: {}, t: 0},
  {p: {n: 2, a: 0, b: 1, dx: 0.5, V: 1, I: 1, err: 0, angle: 180, rmax: 1, r0: 0.5, r1: 1, pn: 2, px0: 35, py0: 125, px1: 485, py1: 35}, s: {}, t: 0},
];

// ============================================================ Hình học động: tam giác ABC
// p: ok (tâm xác định), hasPolar, hasInv, k; toạ độ SVG: Ax.., Ox,Gx,Hx,Ix, Px, Qx (P'), Nx (tâm 9 điểm), Rpx, rpx, Nrpx; fx{i}, mx{i}; ax1.. (đầu mút đường đối cực); số đo: a,b,c, angA.., S, R, r
const pt = (c: FCtx, k: string): [number, number] => [c.p[`${k}x`], c.p[`${k}y`]];
const tri = (c: FCtx) => [pt(c, 'A'), pt(c, 'B'), pt(c, 'C')];
ENGINE15_THEORIES.ENGINE_DYNGEO = {
  intro: 'Kéo ba đỉnh A, B, C để thấy các tâm của tam giác luôn thỏa cùng một quan hệ. Chạm một đại lượng để thấy nó trên hình.',
  lines: [
    {title: 'Trọng tâm (giao ba trung tuyến)', tex: `${t('G', 'G')} = \\dfrac{A + B + C}{3},\\quad GA = 2\\,G${t('med', 'M')}`},
    {title: 'Trực tâm (giao ba đường cao)', tex: `${t('H', 'H')}:\\ ${t('alt', 'AH \\perp BC')}`},
    {title: 'Đường Euler', tex: `${t('O', 'O')},\\ G,\\ H\\ \\text{thẳng hàng},\\quad ${t('eul', '\\overrightarrow{OH} = 3\\,\\overrightarrow{OG}')}`},
    {title: 'Bán kính đường tròn ngoại tiếp', tex: `${t('R', 'R')} = \\dfrac{a}{2\\sin A}`},
    {title: 'Bán kính đường tròn nội tiếp', tex: `${t('r', 'r')} = \\dfrac{${t('S', 'S')}}{p},\\quad I\\ \\text{là giao các phân giác}`},
    {title: 'Đường tròn chín điểm', tex: `${t('nine', 'tâm\\ N = \\text{trung điểm}\\ OH,\\quad R_N = R/2')}`},
    {title: 'Đối cực của P (đường tròn tâm O, R = 2)', tex: `${t('polar', 'x_P\\,x + y_P\\,y = 4')}`},
    {title: 'Nghịch đảo của P', tex: `${t('inv', 'OP \\cdot OP\' = k')},\\quad P' = \\dfrac{k}{|OP|^2}\\,P`},
  ],
  terms: {
    G: ft('Trọng tâm G', 'Trung bình cộng ba đỉnh, luôn nằm trong tam giác; chia mỗi trung tuyến theo tỉ lệ 2 : 1 kể từ đỉnh.', ['G'], (c) => V(c.p.ok ? `${nf(c.p.gXv, 3)}; ${nf(c.p.gYv, 3)}` : '—')),
    med: ft('Trung điểm M', 'Trung điểm một cạnh; đoạn nối đỉnh với trung điểm cạnh đối là trung tuyến (đường tím nét đứt khi bật).', ['meds']),
    H: ft('Trực tâm H', 'Giao của ba đường cao; nằm ngoài tam giác nếu tam giác tù, trùng đỉnh góc vuông nếu tam giác vuông.', ['H']),
    alt: ft('Đường cao', 'Đoạn vuông góc hạ từ một đỉnh xuống cạnh đối (đường đỏ nét đứt, chân là chấm đỏ); ba đường cao đồng quy ở H.', ['alts']),
    O: ft('Ngoại tâm O', 'Cách đều ba đỉnh, là giao ba đường trung trực; tâm của đường tròn ngoại tiếp.', ['O']),
    eul: ft('Đường Euler', 'Ba điểm O, G, H luôn thẳng hàng và G chia OH theo tỉ lệ OG : GH = 1 : 2. Tam giác đều thì ba điểm trùng nhau.', ['euler']),
    R: ft('Bán kính ngoại tiếp R', 'Bán kính đường tròn đi qua cả ba đỉnh (đường tròn xanh nét đứt).', ['circ'], (c) => V(c.p.Rv)),
    S: ft('Diện tích S', 'Diện tích tam giác ABC, tính từ toạ độ ba đỉnh.', ['tri'], (c) => V(c.p.S)),
    r: ft('Bán kính nội tiếp r', 'Bán kính đường tròn tiếp xúc ba cạnh (đường tròn xanh lục), tâm là nội tâm I.', ['incirc'], (c) => V(c.p.rv)),
    nine: ft('Đường tròn chín điểm', 'Đi qua ba trung điểm các cạnh, ba chân đường cao và ba trung điểm HA, HB, HC; tâm là trung điểm OH, bán kính bằng R/2.', ['ninec']),
    polar: ft('Đường đối cực của P', 'Với đường tròn tâm O bán kính 2, đối cực của P là đường thẳng vuông góc OP; P nằm ngoài đường tròn thì đối cực đi qua hai tiếp điểm của hai tiếp tuyến kẻ từ P.', ['pol']),
    inv: ft('Nghịch đảo của P', 'P′ nằm trên tia OP sao cho OP·OP′ = k; P càng gần O thì P′ càng xa, và ngược lại.', ['invp'], (c) => V(c.p.k)),
  },
  marks: {
    G: (c) => (c.p.ok ? hRing(...pt(c, 'G'), 12) : []),
    H: (c) => (c.p.ok ? hRing(...pt(c, 'H'), 12) : []),
    O: (c) => (c.p.ok ? hRing(...pt(c, 'O'), 12) : []),
    euler: (c) => (c.p.ok ? hAll(hLine(...pt(c, 'O'), ...pt(c, 'H'), {w: 5}), hRing(...pt(c, 'G'), 10)) : []),
    circ: (c) => (c.p.ok ? hRing(...pt(c, 'O'), c.p.Rpx, 4) : []),
    incirc: (c) => (c.p.ok ? hRing(...pt(c, 'I'), c.p.rpx, 4) : []),
    ninec: (c) => (c.p.ok ? hRing(...pt(c, 'N'), c.p.Nrpx, 4) : []),
    tri: (c) => hPoly(tri(c) as [number, number][]),
    meds: (c) => hAll(...[0, 1, 2].map((i) => hLine(c.p[`${'ABC'[i]}x`], c.p[`${'ABC'[i]}y`], c.p[`mx${i}`], c.p[`my${i}`], {w: 4}))),
    alts: (c) => hAll(...[0, 1, 2].map((i) => hLine(c.p[`${'ABC'[i]}x`], c.p[`${'ABC'[i]}y`], c.p[`fx${i}`], c.p[`fy${i}`], {w: 4}))),
    pol: (c) => (c.p.hasPolar ? hLine(c.p.ax1, c.p.ay1, c.p.ax2, c.p.ay2, {w: 5}) : []),
    invp: (c) => (c.p.hasInv ? hAll(hRing(...pt(c, 'Q'), 11), hLine(260, 160, ...pt(c, 'Q'), {w: 3, dash: '5 4'})) : []),
  },
};
ENGINE15_CTX.ENGINE_DYNGEO = [
  {p: {ok: 1, hasPolar: 1, hasInv: 1, k: 4, Ax: 176, Ay: 202, Bx: 344, By: 202, Cx: 260, Cy: 76, Ox: 260, Oy: 160, Gx: 260, Gy: 160, Hx: 260, Hy: 160, Ix: 260, Iy: 160, Nx: 260, Ny: 160, Px: 365, Py: 118, Qx: 300, Qy: 140, Rpx: 80, rpx: 40, Nrpx: 40, mx0: 300, my0: 140, mx1: 218, my1: 140, mx2: 260, my2: 202, fx0: 300, fy0: 140, fx1: 218, fy1: 140, fx2: 260, fy2: 202, ax1: 300, ay1: 40, ax2: 320, ay2: 260, gXv: 0, gYv: 0, Rv: 2, rv: 1, S: 6}, s: {}, t: 0},
  {p: {ok: 0, hasPolar: 0, hasInv: 0, k: 4, Ax: 176, Ay: 160, Bx: 260, By: 160, Cx: 344, Cy: 160, Px: 365, Py: 118, mx0: 0, my0: 0, mx1: 0, my1: 0, mx2: 0, my2: 0, fx0: 0, fy0: 0, fx1: 0, fy1: 0, fx2: 0, fy2: 0, S: 0}, s: {}, t: 0},
];
