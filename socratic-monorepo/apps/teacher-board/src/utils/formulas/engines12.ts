import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {sci} from '../presets/sceneKit';
import {hAll, hArrow, hPoly, hRect, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho engine hóa học SVG đợt 12: cấu dạng cyclohexane. */
export const ENGINE12_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE12_CTX: Record<string, FCtx[]> = {};

// p: E (kJ/mol), nc (6), cx{i}, cy{i}; na, ax{i}1..y2 (SVG), ne, ex{i}1..y2
const bond = (c: FCtx, k: string, n: number) => Array.from({length: n}, (_, i) => hArrow(c.p[`${k}${i}x1`], c.p[`${k}${i}y1`], c.p[`${k}${i}x2`], c.p[`${k}${i}y2`], {w: 5}));
ENGINE12_THEORIES.ENGINE_CYCLOHEXANE = {
  intro: 'Vòng cyclohexane không phẳng mà gập lại để các góc C–C–C gần 109,5°. Chạm một đại lượng để thấy phần tương ứng của phân tử.',
  lines: [
    {title: 'Góc liên kết của C sp³', tex: `\\angle C\\text{–}C\\text{–}C \\approx ${t('ang', '109{,}5^\\circ')}`},
    {title: 'Hai loại liên kết C–H', tex: `${t('ax', '6\\ H\\ \\text{trục (a)}')} + ${t('eq', '6\\ H\\ \\text{xích đạo (e)}')} = 12\\ H`},
    {title: 'Chênh lệch năng lượng so với dạng ghế', tex: `${t('dE', '\\Delta E')} = E(\\text{dạng đang xét}) - E(\\text{ghế})`},
    {title: 'Tỉ lệ số phân tử ở 298 K (Boltzmann)', tex: `\\dfrac{N}{N_{ghế}} = ${t('bz', 'e^{-\\Delta E / RT}')},\\quad RT \\approx 2{,}48\\ \\text{kJ/mol}`},
  ],
  terms: {
    ang: ft('Góc 109,5°', 'Góc tứ diện của nguyên tử C lai hóa sp³. Dạng ghế giữ gần đúng góc này nên không bị sức căng góc; vòng phẳng 120° thì bị căng.', ['ring']),
    ax: ft('Liên kết trục (a)', 'Sáu liên kết C–H song song với trục vòng, ba hướng lên và ba hướng xuống xen kẽ. Nhóm thế cồng kềnh ở vị trí trục bị đẩy bởi hai H trục cùng phía (tương tác 1,3-diaxial).', ['axial'], (c) => V(c.p.na, 'liên kết')),
    eq: ft('Liên kết xích đạo (e)', 'Sáu liên kết C–H nằm gần mặt phẳng vòng, hướng ra ngoài. Nhóm thế lớn thích ở vị trí này vì ít bị chen chúc.', ['equat'], (c) => V(c.p.ne, 'liên kết')),
    dE: ft('Chênh lệch năng lượng ΔE', 'Dạng ghế là bền nhất (ΔE = 0). Dạng thuyền kém bền hơn vì có sức căng che khuất và hai H "cột cờ" chạm nhau.', ['bar'], (c) => V(c.p.E, 'kJ/mol')),
    bz: ft('Tỉ lệ Boltzmann', 'Dạng năng lượng cao hơn ΔE thì chỉ chiếm phần rất nhỏ ở nhiệt độ thường; ΔE càng lớn, tỉ lệ càng bé theo hàm mũ.', ['bar'], (c) => V(sci(Math.exp(-c.p.E / 2.479), 1))),
  },
  marks: {
    ring: (c) => hPoly(Array.from({length: c.p.nc}, (_, i) => [c.p[`cx${i}`], c.p[`cy${i}`]] as [number, number]), {close: true, fill: false, w: 5}),
    axial: (c) => hAll(...bond(c, 'ax', c.p.na)),
    equat: (c) => hAll(...bond(c, 'ex', c.p.ne)),
    bar: (c) => hAll(hRect(18, 18, 16, 184), hRing(26, 200 - (c.p.E / 32) * 180, 10), hTag(60, 200 - (c.p.E / 32) * 180, `${nf(c.p.E, 3)} kJ/mol`)),
  },
};
const sq = (n: number) => Object.fromEntries(Array.from({length: n}, (_, i) => [[`cx${i}`, 260 + 40 * Math.cos(i)], [`cy${i}`, 140 + 40 * Math.sin(i)]]).flat());
const bs = (k: string, n: number) => Object.fromEntries(Array.from({length: n}, (_, i) => [[`${k}${i}x1`, 250 + i * 5], [`${k}${i}y1`, 140], [`${k}${i}x2`, 250 + i * 5], [`${k}${i}y2`, 190]]).flat());
ENGINE12_CTX.ENGINE_CYCLOHEXANE = [
  {p: {E: 0, nc: 6, ...sq(6), na: 6, ...bs('ax', 6), ne: 6, ...bs('ex', 6)}, s: {}, t: 0},
  {p: {E: 29.5, nc: 6, ...sq(6), na: 0, ne: 0}, s: {}, t: 0},
];
