import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hArrow, hRect, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho engine sinh học SVG đợt 11: chuỗi truyền electron ti thể và ATP synthase. */
export const ENGINE11_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE11_CTX: Record<string, FCtx[]> = {};

// p: pmf (mV), atp (%), ims, mat (pH), cn, dnp (0/1), o2 (%)
ENGINE11_THEORIES.ENGINE_ETC = {
  intro: 'Electron đi qua chuỗi truyền làm bơm H⁺ ra khoang gian màng; H⁺ chảy ngược qua ATP synthase để tổng hợp ATP. Chạm một đại lượng để thấy vị trí của nó.',
  lines: [
    {title: 'Phản ứng ở phức hệ IV', tex: `${t('o2', '\\tfrac12 O_2')} + 2H^+ + 2e^- \\rightarrow H_2O`},
    {title: 'Lực proton–động (PMF)', tex: `${t('pmf', '\\Delta p')} = \\Delta\\psi - 59\\,${t('dph', '\\Delta pH')}\\ (\\text{mV, }25\\,^\\circ C)`},
    {title: 'Chênh lệch pH', tex: `\\Delta pH = pH_{chất\\ nền} - pH_{khoang\\ gian\\ màng}`},
    {title: 'Tổng hợp ATP', tex: `ADP + P_i \\xrightarrow{\\ ${t('atp', 'ATP\\ synthase')}\\ \\text{(nhờ H}^+\\text{ chảy về)}} ATP`},
    {title: 'Chất ức chế', tex: `${t('cn', 'CN^-')}:\\ \\text{chặn phức hệ IV};\\quad ${t('dnp', 'DNP')}:\\ \\text{làm màng rò H}^+`},
  ],
  terms: {
    o2: ft('Oxy – chất nhận e cuối', 'Phức hệ IV chuyển electron cho O₂ tạo nước. Thiếu O₂ thì chuỗi tắc, không bơm được H⁺ và tạo ít ATP.', ['c4'], (c) => V(c.p.o2, '%')),
    pmf: ft('Lực proton–động Δp', 'Năng lượng dự trữ trong chênh lệch điện thế và nồng độ H⁺ hai bên màng trong; là "pin" cấp điện cho ATP synthase.', ['ims'], (c) => V(c.p.pmf, 'mV')),
    dph: ft('Chênh lệch pH', 'Khoang gian màng nhiều H⁺ nên pH thấp hơn chất nền; hiệu số này là một phần của PMF (phần còn lại là điện thế Δψ).', ['ims'], (c) => V(nf(c.p.mat - c.p.ims, 2))),
    atp: ft('ATP synthase', 'H⁺ chảy qua kênh F₀ làm rotor quay, F₁ gắn ADP với Pᵢ thành ATP. PMF càng lớn, rotor quay càng nhanh.', ['f0'], (c) => V(c.p.atp, '% tốc độ tối đa')),
    cn: ft('Xyanua CN⁻', 'Gắn vào phức hệ IV nên electron không đến được O₂: chuỗi đứng lại, PMF sụp và ATP gần như không tạo ra.', ['c4'], (c) => V(c.p.cn ? 'đang ức chế' : 'không dùng')),
    dnp: ft('Chất dỡ cặp DNP', 'Cho H⁺ rò thẳng qua màng mà không qua ATP synthase: chuỗi vẫn chạy nhưng năng lượng thành nhiệt, ATP rất ít.', ['leak'], (c) => V(c.p.dnp ? 'đang dùng' : 'không dùng')),
  },
  marks: {
    c4: () => hAll(hRect(215, 75, 48, 70), hTag(239, 160, 'Phức hệ IV')),
    ims: () => hAll(hRect(0, 0, 520, 90), hTag(260, 105, 'khoang gian màng')),
    f0: () => hAll(hRect(404, 85, 32, 45), hTag(420, 70, 'ATP synthase')),
    leak: (c) => (c.p.dnp ? hArrow(325, 80, 325, 150, {w: 5}) : hTag(325, 110, 'chưa dùng DNP')),
  },
};
ENGINE11_CTX.ENGINE_ETC = [
  {p: {pmf: 220, atp: 100, ims: 6.6, mat: 7.4, cn: 0, dnp: 0, o2: 100}, s: {}, t: 0},
  {p: {pmf: 45, atp: 8, ims: 7.2, mat: 7.3, cn: 0, dnp: 1, o2: 100}, s: {}, t: 0},
];
