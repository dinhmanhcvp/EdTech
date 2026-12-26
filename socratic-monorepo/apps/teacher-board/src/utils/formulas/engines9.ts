import type {Shape} from '../presets/types';
import {ft, t, V} from './dsl';
import {hAll, hRect, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho engine sinh học SVG có trạng thái riêng, đợt 9: operon Lac. */
export const ENGINE9_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE9_CTX: Record<string, FCtx[]> = {};

// p: glu, lac, mut (0 dại, 1 lacI-, 2 lacOc, 3 cap-), bound, allo, cap, expr (0..1)
const yn = (b: number) => V(b ? 'CÓ' : 'KHÔNG');
ENGINE9_THEORIES.ENGINE_LAC = {
  intro: 'Operon Lac bật khi VỪA gỡ được chất ức chế (có lactose) VỪA hoạt hóa được promoter (hết glucose). Chạm một thành phần để thấy vị trí của nó.',
  lines: [
    {title: 'Chất cảm ứng', tex: `${t('lac', 'lactose')} \\rightarrow ${t('allo', 'allolactose')}`},
    {title: 'Gỡ chất ức chế', tex: `${t('rep', 'chất\\ ức\\ chế\\ R')} + allolactose \\rightarrow R\\ \\text{rời toán tử}\\ ${t('op', 'O')}`},
    {title: 'Hoạt hóa promoter', tex: `${t('glu', 'glucose\\ thấp')} \\Rightarrow cAMP\\uparrow \\Rightarrow ${t('cap', 'CAP\\text{–}cAMP')}\\ \\text{gắn vùng CAP}`},
    {title: 'Biểu hiện (mô hình)', tex: `${t('expr', 'mức\\ phiên\\ mã')}:\\ \\text{R bám} \\to 1\\%;\\ \\text{R rời, thiếu CAP} \\to 10\\%;\\ \\text{R rời, có CAP} \\to 100\\%`},
    {title: 'Sản phẩm', tex: `${t('genes', 'lacZ,\\ lacY,\\ lacA')} \\rightarrow \\beta\\text{-galactosidase, permease, transacetylase}`},
  ],
  terms: {
    lac: ft('Lactose', 'Đường sữa, là chất cảm ứng của operon; chỉ khi có lactose, tế bào mới cần sản xuất enzyme phân giải nó.', ['lacI'], (c) => yn(c.p.lac)),
    allo: ft('Allolactose', 'Dạng đồng phân của lactose, gắn vào chất ức chế làm nó đổi hình và không bám được toán tử nữa.', ['rep'], (c) => yn(c.p.allo)),
    rep: ft('Chất ức chế R (gen lacI)', 'Protein do gen điều hòa lacI tạo ra; bám vào toán tử O thì chặn RNA polymerase. Đột biến lacI⁻ làm R hỏng nên operon luôn mở.', ['rep'], (c) => V(c.p.bound ? 'đang BÁM toán tử' : 'không bám')),
    op: ft('Toán tử O', 'Đoạn ADN nằm giữa promoter và các gen cấu trúc, là chỗ R bám vào. Đột biến lacOᶜ làm R không nhận ra O.', ['op']),
    glu: ft('Glucose', 'Có glucose thì cAMP thấp, CAP không hoạt động: tế bào ưu tiên dùng glucose nên không cần phân giải lactose.', ['cap'], (c) => yn(c.p.glu)),
    cap: ft('Phức CAP–cAMP', 'Khi hết glucose, cAMP tăng và gắn với CAP; phức này bám vùng CAP giúp RNA polymerase bám promoter tốt hơn (điều hòa dương).', ['cap'], (c) => V(c.p.cap ? 'hoạt động' : 'không hoạt động')),
    expr: ft('Mức phiên mã lacZYA', 'Trong mô hình: R bám toán tử → chỉ rò rỉ khoảng 1 %; R rời nhưng thiếu CAP–cAMP → khoảng 10 %; cả hai điều kiện đủ → tối đa.', ['mrna'], (c) => V(Math.round(c.p.expr * 100), '%')),
    genes: ft('Ba gen cấu trúc lacZ, lacY, lacA', 'Được phiên mã chung thành một mARN: lacZ mã hóa β-galactosidase (cắt lactose), lacY mã hóa permease (đưa lactose vào), lacA mã hóa transacetylase.', ['genes']),
  },
  marks: {
    lacI: () => hAll(hRect(20, 40, 165, 52), hTag(102, 30, 'gen lacI')),
    rep: (c) => (c.p.bound ? hRing(214, 120, 22) : hRing(270, 78, 22)),
    op: () => hAll(hRect(186, 138, 56, 38), hTag(214, 192, 'toán tử O')),
    cap: () => hAll(hRect(40, 138, 56, 38), hTag(68, 192, 'vùng CAP')),
    mrna: (c) => hAll(hRect(322, 180, 260, 40), hTag(450, 238, `mARN ${Math.round(c.p.expr * 100)} %`)),
    genes: () => hAll(hRect(330, 138, 92, 38), hRect(424, 138, 70, 38), hRect(496, 138, 70, 38)),
  },
};
ENGINE9_CTX.ENGINE_LAC = [
  {p: {glu: 0, lac: 1, mut: 0, bound: 0, allo: 1, cap: 1, expr: 1}, s: {}, t: 0},
  {p: {glu: 1, lac: 0, mut: 0, bound: 1, allo: 0, cap: 0, expr: 0.01}, s: {}, t: 0},
];
