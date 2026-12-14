import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hArrow, hLine, hPoly, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho engine 3D xoay được (điểm chiếu lấy từ cảnh): Oxyz mặt cầu–mặt phẳng, ô mạng tinh thể. */
export const ENGINE14_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE14_CTX: Record<string, FCtx[]> = {};

const pt = (c: FCtx, k: string): [number, number] => [c.p[`${k}x`], c.p[`${k}y`]];
const loop = (c: FCtx, k: string): [number, number][] => Array.from({length: c.p[`${k}n`] ?? 0}, (_, i) => [c.p[`${k}x${i}`], c.p[`${k}y${i}`]] as [number, number]);
const rel = ['cắt theo đường tròn', 'tiếp xúc tại một điểm', 'không giao nhau'];

// ============================================================ Oxyz: mặt cầu và mặt phẳng
// p: R, d, r, rel (0 cắt, 1 tiếp xúc, 2 rời), A, B, C, D, nn, cx,cy,cz, hx,hy,hz; điểm I, H, N; vòng sph, sec, pl
const ox = (c: FCtx) => c.p.A * c.p.cx + c.p.B * c.p.cy + c.p.C * c.p.cz + c.p.D;
ENGINE14_THEORIES.ENGINE_OXYZ = {
  intro: 'Khoảng cách từ tâm mặt cầu đến mặt phẳng so với bán kính cho biết mặt phẳng cắt, tiếp xúc hay không chạm mặt cầu. Chạm đại lượng để thấy nó trên cảnh 3D.',
  lines: [
    {title: 'Mặt phẳng (P) và pháp tuyến', tex: `${t('A', 'A')}x + ${t('B', 'B')}y + ${t('C', 'C')}z + ${t('D', 'D')} = 0,\\quad \\vec n = (A;B;C)`},
    {title: 'Khoảng cách từ tâm I đến (P)', tex: `${t('d', 'd(I,P)')} = \\dfrac{|Ax_0 + By_0 + Cz_0 + D|}{\\sqrt{A^2+B^2+C^2}}`},
    {title: 'Vị trí tương đối với mặt cầu bán kính R', tex: `d < ${t('R', 'R')}:\\ \\text{cắt};\\quad d = R:\\ \\text{tiếp xúc};\\quad d > R:\\ \\text{không giao}`},
    {title: 'Hình chiếu của tâm', tex: `${t('H', 'H')} = I - \\dfrac{Ax_0+By_0+Cz_0+D}{A^2+B^2+C^2}\\,\\vec n`},
    {title: 'Đường tròn giao tuyến', tex: `${t('r', 'r')} = \\sqrt{R^2 - d^2}`, when: (c) => c.p.rel === 0},
  ],
  terms: {
    A: ft('Hệ số A', 'Cùng B, C tạo thành pháp tuyến n = (A; B; C) vuông góc với mặt phẳng; mũi tên cam là pháp tuyến đặt tại H.', ['n'], (c) => V(c.p.A)),
    B: ft('Hệ số B', 'Thành phần theo trục y của pháp tuyến n.', ['n'], (c) => V(c.p.B)),
    C: ft('Hệ số C', 'Thành phần theo trục z của pháp tuyến n.', ['n'], (c) => V(c.p.C)),
    D: ft('Hệ số tự do D', 'Dời mặt phẳng song song với chính nó dọc theo pháp tuyến; đổi D thì mặt phẳng tiến lại gần hoặc rời xa tâm.', ['plane'], (c) => V(c.p.D)),
    d: ft('Khoảng cách d(I, P)', 'Độ dài đoạn IH vuông góc với mặt phẳng: đoạn thẳng nét đứt từ tâm I xuống H.', ['ih'], (c) => V(c.p.d)),
    R: ft('Bán kính R', 'So d với R: nếu d < R thì mặt phẳng cắt mặt cầu; vòng xanh là một vòng lớn của mặt cầu.', ['sphere'], (c) => V(c.p.R, undefined, rel[c.p.rel])),
    H: ft('Hình chiếu H', 'Chân đường vuông góc hạ từ tâm I xuống mặt phẳng; cũng là tâm của đường tròn giao tuyến.', ['hring'], (c) => V(`${nf(c.p.hx, 3)}; ${nf(c.p.hy, 3)}; ${nf(c.p.hz, 3)}`)),
    r: ft('Bán kính giao tuyến r', 'Tam giác IHM vuông tại H nên r² = R² − d²; d càng gần R thì đường tròn càng nhỏ, d = R thì còn một điểm.', ['sec'], (c) => V(c.p.r)),
  },
  marks: {
    n: (c) => hArrow(...pt(c, 'H'), ...pt(c, 'N'), {w: 5}),
    plane: (c) => hPoly(loop(c, 'pl')),
    ih: (c) => hAll(hLine(...pt(c, 'I'), ...pt(c, 'H'), {w: 5}), hTag((pt(c, 'I')[0] + pt(c, 'H')[0]) / 2 + 14, (pt(c, 'I')[1] + pt(c, 'H')[1]) / 2, `d = ${nf(c.p.d, 3)}`)),
    sphere: (c) => hAll(hPoly(loop(c, 'sph'), {close: false, w: 4.5}), hRing(...pt(c, 'I'), 9)),
    hring: (c) => hRing(...pt(c, 'H'), 11),
    sec: (c) => (c.p.rel === 0 ? hPoly(loop(c, 'sec'), {close: true, w: 5}) : hRing(...pt(c, 'H'), 11)),
  },
};
const sq = (k: string, n: number, f: (i: number) => [number, number]) => Object.fromEntries([[`${k}n`, n], ...Array.from({length: n}, (_, i) => [[`${k}x${i}`, f(i)[0]], [`${k}y${i}`, f(i)[1]]]).flat()]);
const circ = (k: string, cx: number, cy: number, r: number) => sq(k, 24, (i) => [cx + r * Math.cos((i / 24) * 6.2832), cy + r * Math.sin((i / 24) * 6.2832)]);
ENGINE14_CTX.ENGINE_OXYZ = [
  {p: {R: 2, d: 1, r: 1.73, rel: 0, A: 0, B: 0, C: 1, D: -1, nn: 1, cx: 0, cy: 0, cz: 0, hx: 0, hy: 0, hz: 1, Ix: 260, Iy: 150, Hx: 260, Hy: 110, Nx: 260, Ny: 80, ...circ('sph', 260, 150, 80), ...circ('sec', 260, 110, 60), ...sq('pl', 4, (i) => [200 + 120 * (i % 2), 80 + 60 * (i >> 1)])}, s: {}, t: 0},
  {p: {R: 1, d: 3, r: 0, rel: 2, A: 0, B: 0, C: 1, D: -3, nn: 1, cx: 0, cy: 0, cz: 0, hx: 0, hy: 0, hz: 3, Ix: 260, Iy: 150, Hx: 260, Hy: 60, Nx: 260, Ny: 30, ...circ('sph', 260, 150, 40), secn: 0, ...sq('pl', 4, (i) => [200 + 120 * (i % 2), 50 + 40 * (i >> 1)])}, s: {}, t: 0},
];

// ============================================================ Ô mạng tinh thể
// p: kind (0 SC, 1 BCC, 2 FCC), atoms, a (nm), R (nm), eta, cn, plane (0 ẩn, 1 100, 2 110, 3 111), hole (0/1); điểm s0..s{ns-1} (8 đỉnh trước, rồi tâm khối/tâm mặt), vòng pl
const sites = (c: FCtx, from: number, to: number) => Array.from({length: Math.max(0, to - from)}, (_, i) => hRing(c.p[`s${from + i}x`], c.p[`s${from + i}y`], 12));
const nSites = (c: FCtx) => (c.p.kind === 2 ? 14 : c.p.kind === 1 ? 9 : 8);
ENGINE14_THEORIES.ENGINE_LATTICE = {
  intro: 'Số nguyên tử thật sự trong một ô mạng tính theo phần nguyên tử thuộc về ô đó; từ đó suy ra độ đặc khít. Chạm đại lượng để thấy nó trên ô mạng 3D.',
  lines: [
    {title: 'Số nguyên tử trong ô', tex: `n = ${t('nc', '8 \\cdot \\tfrac18')} + ${t('nf', '6 \\cdot \\tfrac12')} = ${t('n', 'n')}`, when: (c) => c.p.kind === 2},
    {title: 'Số nguyên tử trong ô', tex: `n = ${t('nc', '8 \\cdot \\tfrac18')} + ${t('nb', '1')} = ${t('n', 'n')}`, when: (c) => c.p.kind === 1},
    {title: 'Số nguyên tử trong ô', tex: `n = ${t('nc', '8 \\cdot \\tfrac18')} = ${t('n', 'n')}`, when: (c) => c.p.kind === 0},
    {title: 'Quan hệ cạnh a và bán kính R (sát nhau)', tex: `${t('ar', 'a = 2R')}`, when: (c) => c.p.kind === 0},
    {title: 'Quan hệ cạnh a và bán kính R (sát nhau)', tex: `${t('ar', '\\sqrt3\\,a = 4R')}`, when: (c) => c.p.kind === 1},
    {title: 'Quan hệ cạnh a và bán kính R (sát nhau)', tex: `${t('ar', '\\sqrt2\\,a = 4R')}`, when: (c) => c.p.kind === 2},
    {title: 'Độ đặc khít', tex: `${t('eta', '\\eta')} = \\dfrac{n\\cdot \\tfrac43\\pi R^3}{a^3}`},
    {title: 'Số phối trí', tex: `${t('cn', 'CN')}`},
    {title: 'Mặt Miller', tex: `${t('mil', '(hkl)')}`, when: (c) => c.p.plane > 0},
    {title: 'Hốc bát diện (FCC)', tex: `${t('hole', 'r_{hốc} \\approx 0{,}414\\,R')}`, when: (c) => c.p.kind === 2 && c.p.hole === 1},
  ],
  terms: {
    nc: ft('Nguyên tử ở đỉnh', 'Mỗi đỉnh của khối lập phương dùng chung cho 8 ô, nên mỗi ô chỉ được 1/8 nguyên tử; 8 đỉnh cho tổng 1 nguyên tử.', ['corner']),
    nf: ft('Nguyên tử ở tâm mặt', 'Mỗi tâm mặt dùng chung cho 2 ô, được 1/2 nguyên tử; 6 mặt cho 3 nguyên tử.', ['face']),
    nb: ft('Nguyên tử ở tâm khối', 'Nằm hoàn toàn trong ô nên tính trọn 1 nguyên tử.', ['body']),
    n: ft('Số nguyên tử n trong ô', 'Tổng các phần nguyên tử thuộc về ô: SC có 1, BCC có 2, FCC có 4.', ['corner', 'face', 'body'], (c) => V(c.p.atoms)),
    ar: ft('Cạnh a theo bán kính R', 'Hai quả cầu chạm nhau theo phương nào thì độ dài phương đó bằng 2R hoặc 4R: SC theo cạnh, BCC theo đường chéo khối (√3 a), FCC theo đường chéo mặt (√2 a).', ['edge'], (c) => V(c.p.a, 'nm', `R = ${nf(c.p.R, 3)}\\ \\text{nm}`)),
    eta: ft('Độ đặc khít η', 'Tỉ lệ thể tích ô do các quả cầu chiếm: SC ≈ 52,4 %, BCC ≈ 68 %, FCC ≈ 74 % (xếp chặt nhất).', ['corner', 'face', 'body'], (c) => V(nf(c.p.eta * 100, 3), '%')),
    cn: ft('Số phối trí', 'Số nguyên tử gần nhất bao quanh một nguyên tử: SC là 6, BCC là 8, FCC là 12.', ['corner', 'body', 'face'], (c) => V(c.p.cn)),
    mil: ft('Mặt Miller (hkl)', 'Chỉ số của mặt phẳng mạng cắt các trục ở 1/h, 1/k, 1/l; đây là mặt hình học, không phải mặt cắt bỏ nguyên tử.', ['plane'], (c) => V(['', '(100)', '(110)', '(111)'][c.p.plane])),
    hole: ft('Hốc bát diện', 'Khoảng trống ở tâm khối lập phương FCC, bao quanh bởi 6 nguyên tử; vừa với quả cầu bán kính ≈ 0,414 R.', ['holeAt'], (c) => V(nf(0.414 * c.p.R, 3), 'nm')),
  },
  marks: {
    corner: (c) => hAll(...sites(c, 0, 8)),
    face: (c) => hAll(...sites(c, 8, nSites(c))),
    body: (c) => hAll(...sites(c, 8, c.p.kind === 1 ? 9 : 8)),
    edge: (c) => hLine(c.p.s0x, c.p.s0y, c.p.s1x, c.p.s1y, {w: 5}),
    plane: (c) => hPoly(loop(c, 'pl')),
    holeAt: (c) => hRing(...pt(c, 'hole'), 14),
  },
};
const cube = (s: number) => Object.fromEntries(Array.from({length: 14}, (_, i) => [[`s${i}x`, 200 + s * (i % 4)], [`s${i}y`, 80 + s * (i % 3)]]).flat());
ENGINE14_CTX.ENGINE_LATTICE = [
  {p: {kind: 2, atoms: 4, a: 0.4, R: 0.14, eta: 0.74, cn: 12, plane: 3, hole: 1, ...cube(25), holex: 260, holey: 150, ...sq('pl', 3, (i) => [200 + 40 * i, 100 + 30 * (i % 2)])}, s: {}, t: 0},
  {p: {kind: 1, atoms: 2, a: 0.3, R: 0.13, eta: 0.68, cn: 8, plane: 0, hole: 0, ...cube(25), holex: 260, holey: 150, pln: 0}, s: {}, t: 0},
];
