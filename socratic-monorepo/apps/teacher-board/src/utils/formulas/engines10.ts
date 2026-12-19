import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hRect, hSpan, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho engine hóa học SVG đợt 10: trường tinh thể (CFT). */
export const ENGINE10_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE10_CTX: Record<string, FCtx[]> = {};

// p: d, delta, P, tg (số e ở t2g), eg, unp, cfse, mu, yEg, yT (tọa độ SVG của hai mức), spin (0 cố định, 1 cao, 2 thấp, 3 giao)
const spinName = (n: number) => ['không có lựa chọn spin', 'spin cao', 'spin thấp', 'Δ = P (đồng năng lượng)'][n] ?? '';
ENGINE10_THEORIES.ENGINE_CFT = {
  intro: 'Phối tử làm năm obitan d tách thành hai nhóm; electron điền vào mức thấp trước, trừ khi Δ nhỏ hơn năng lượng ghép đôi P. Chạm đại lượng để thấy trên giản đồ.',
  lines: [
    {title: 'Tách mức bát diện', tex: `E(${t('eg', 'e_g')}) = +0{,}6\\,${t('delta', '\\Delta')},\\quad E(${t('tg', 't_{2g}')}) = -0{,}4\\,\\Delta`},
    {title: 'Chọn cấu hình spin (d⁴–d⁷)', tex: `${t('spin', '\\Delta < P \\Rightarrow \\text{spin cao};\\quad \\Delta > P \\Rightarrow \\text{spin thấp}')}`},
    {title: 'Năng lượng bền hóa', tex: `${t('cfse', 'CFSE')} = (-0{,}4\\,n_{t_{2g}} + 0{,}6\\,n_{e_g})\\,\\Delta`},
    {title: 'Momen từ (chỉ spin)', tex: `${t('mu', '\\mu')} = \\sqrt{${t('n', 'n')}(n+2)}\\ \\mu_B`},
  ],
  terms: {
    eg: ft('Nhóm e_g', 'Hai obitan d hướng thẳng vào phối tử nên bị đẩy mạnh, năng lượng cao hơn (+0,6Δ).', ['egl'], (c) => V(c.p.eg, 'e⁻')),
    tg: ft('Nhóm t₂g', 'Ba obitan d nằm giữa các trục phối tử nên ít bị đẩy, năng lượng thấp hơn (−0,4Δ).', ['tgl'], (c) => V(c.p.tg, 'e⁻')),
    delta: ft('Độ tách mức Δ', 'Khoảng cách năng lượng giữa t₂g và e_g; phối tử trường mạnh (CN⁻) cho Δ lớn, trường yếu (H₂O) cho Δ nhỏ.', ['gap'], (c) => V(c.p.delta)),
    spin: ft('Spin cao hay thấp', 'Electron muốn độc thân (tốn năng lượng ghép đôi P) nhưng cũng muốn ở mức thấp. Δ < P: lên e_g (spin cao); Δ > P: ghép đôi ở t₂g (spin thấp).', ['gap'], (c) => V(spinName(c.p.spin), undefined, `Δ = ${nf(c.p.delta, 3)},\\ P = ${nf(c.p.P, 3)}`)),
    cfse: ft('CFSE', 'Năng lượng hạ thấp so với khi các obitan d chưa tách: mỗi e ở t₂g hạ 0,4Δ, mỗi e ở e_g nâng 0,6Δ (chưa tính năng lượng ghép đôi).', ['gap'], (c) => V(c.p.cfse, 'Δ-đv')),
    mu: ft('Momen từ μ', 'Chỉ tính phần do spin: μ = √(n(n+2)) μB, với n là số electron độc thân. n = 0 thì nghịch từ.', ['occ'], (c) => V(c.p.mu, 'μB')),
    n: ft('Số electron độc thân n', 'Đếm các mũi tên lẻ trong giản đồ; n > 0 thì phức thuận từ.', ['occ'], (c) => V(c.p.unp)),
  },
  marks: {
    egl: (c) => hRect(95, c.p.yEg - 30, 190, 36),
    tgl: (c) => hRect(65, c.p.yT - 30, 190, 36),
    gap: (c) => hAll(hSpan(275, c.p.yEg, 275, c.p.yT, 'Δ', 14), hTag(160, 130, `P = ${nf(c.p.P, 3)}`)),
    occ: (c) => hRect(55, Math.min(c.p.yEg, c.p.yT) - 32, 235, Math.abs(c.p.yEg - c.p.yT) + 44),
  },
};
ENGINE10_CTX.ENGINE_CFT = [
  {p: {d: 6, delta: 0.7, P: 1, tg: 4, eg: 2, unp: 4, cfse: -0.4, mu: 4.9, yEg: 108, yT: 169, spin: 1}, s: {}, t: 0},
  {p: {d: 0, delta: 1.8, P: 1, tg: 0, eg: 0, unp: 0, cfse: 0, mu: 0, yEg: 64, yT: 190, spin: 0}, s: {}, t: 0},
];
