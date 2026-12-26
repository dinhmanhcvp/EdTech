import type {Shape} from '../presets/types';
import {ft, t, V} from './dsl';
import {hAll, hRect, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho engine sinh học SVG đợt 13: truyền tin GPCR và apoptosis. */
export const ENGINE13_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE13_CTX: Record<string, FCtx[]> = {};

// p: lig, apo (kích hoạt đường Fas), gpcr, ga (Gα-GTP), camp (% mức tối đa), pka, casp (chuỗi caspase)
const on = (b: number) => V(b ? 'hoạt hóa' : 'nghỉ');
ENGINE13_THEORIES.ENGINE_SIGNAL = {
  intro: 'Một tín hiệu ngoài tế bào được chuyển vào trong qua chuỗi các chất truyền tin; mỗi bước khuếch đại tín hiệu. Chạm một đại lượng để thấy vị trí của nó.',
  lines: [
    {title: 'Đường GPCR – cAMP', tex: `${t('lig', 'ligand')} + ${t('gpcr', 'GPCR')} \\rightarrow ${t('ga', 'G_\\alpha\\text{-GTP}')} \\rightarrow ${t('ac', 'adenylate\\ cyclase')}`},
    {title: 'Chất truyền tin thứ hai', tex: `ATP \\xrightarrow{\\ AC\\ } ${t('camp', 'cAMP')} + PP_i`},
    {title: 'Đáp ứng', tex: `cAMP \\rightarrow ${t('pka', 'PKA')} \\rightarrow \\text{phân giải glycogen}`},
    {title: 'Đường chết theo chương trình', tex: `FasL + ${t('fas', 'Fas')} \\rightarrow ${t('c8', 'caspase\\text{-}8')} \\rightarrow ${t('c3', 'caspase\\text{-}3')} \\rightarrow \\text{phân mảnh ADN}`, when: (c) => c.p.apo === 1},
  ],
  terms: {
    lig: ft('Phối tử (ligand)', 'Phân tử tín hiệu ngoài tế bào (ví dụ epinephrine) gắn vào thụ thể ở mặt ngoài màng mà không cần vào tế bào.', ['lig'], (c) => V(c.p.lig ? 'đang gắn' : 'chưa có')),
    gpcr: ft('Thụ thể GPCR', 'Protein xuyên màng 7 lần; khi phối tử gắn vào, nó đổi hình và kích hoạt G-protein ở mặt trong màng.', ['gpcr'], (c) => on(c.p.gpcr)),
    ga: ft('Gα-GTP', 'Được kích hoạt khi đổi GDP lấy GTP, tách khỏi phức βγ rồi di chuyển sang bật enzyme đích. Tự thủy phân GTP thành GDP để tắt tín hiệu.', ['galpha'], (c) => V(c.p.ga ? 'Gα-GTP (tách rời)' : 'Gα-GDP (bất hoạt)')),
    ac: ft('Adenylate cyclase', 'Enzyme gắn màng, được Gα-GTP kích hoạt, biến ATP thành cAMP.', ['ac']),
    camp: ft('cAMP', 'Chất truyền tin thứ hai: một enzyme hoạt động tạo ra rất nhiều cAMP, nên tín hiệu được khuếch đại mạnh.', ['camp'], (c) => V(c.p.camp, '% mức tối đa')),
    pka: ft('Protein kinase A', 'cAMP gắn vào PKA làm nó hoạt động, phosphoryl hóa các enzyme và dẫn đến phân giải glycogen thành glucose.', ['pka'], (c) => on(c.p.pka)),
    fas: ft('Thụ thể chết Fas', 'Khi FasL gắn vào, Fas kích hoạt đường apoptosis bên ngoài; đây là con đường khác hẳn GPCR.', ['fas'], (c) => V(c.p.apo ? 'có FasL' : 'chưa kích hoạt')),
    c8: ft('Caspase-8', 'Caspase khởi đầu, được kích hoạt ngay sau thụ thể Fas.', ['casp'], (c) => on(c.p.casp)),
    c3: ft('Caspase-3', 'Caspase thực thi: cắt nhiều protein của tế bào và hoạt hóa enzyme cắt ADN, dẫn tới chết tế bào theo chương trình.', ['casp'], (c) => on(c.p.casp)),
  },
  marks: {
    lig: () => hRing(68, 48, 16),
    gpcr: () => hAll(hRect(48, 56, 56, 56), hTag(76, 128, 'GPCR')),
    galpha: (c) => hRing(c.p.ga ? 182 : 122, 127, 24),
    ac: () => hRect(208, 63, 42, 50),
    camp: () => hAll(hRing(235, 160, 22), hTag(300, 150, 'cAMP')),
    pka: () => hRect(268, 178, 89, 39),
    fas: () => hRect(408, 62, 30, 50),
    casp: () => hRect(396, 124, 62, 108),
  },
};
ENGINE13_CTX.ENGINE_SIGNAL = [
  {p: {lig: 1, apo: 0, gpcr: 1, ga: 1, camp: 80, pka: 1, casp: 0}, s: {}, t: 0},
  {p: {lig: 0, apo: 1, gpcr: 0, ga: 0, camp: 0, pka: 0, casp: 1}, s: {}, t: 0},
];
