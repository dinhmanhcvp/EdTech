import type {Shape} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import {hAll, hArrow, hLine, hRect, hRing, hTag} from './hl';
import type {FCtx, Theory} from './types';

/** Công thức cho các engine sinh học/thống kê SVG có trạng thái riêng, đợt 6: khí khổng, thẩm thấu, biểu đồ hộp. */
export const ENGINE6_THEORIES: Record<string, Theory<Shape[]>> = {};
export const ENGINE6_CTX: Record<string, FCtx[]> = {};

// ================================================================== Khí khổng
// p: ap, turgor, K, co2, water, photo (0..1), gap (px), cx, cy; hai tế bào bảo vệ ở x = cx ± (gap/2 + 30)
const pc = (n: number) => V(Math.round(n * 1000) / 10, '%');
ENGINE6_THEORIES.ENGINE_STOMATA = {
  intro: 'Khí khổng mở hay đóng do tế bào bảo vệ trương hay mất nước. Chạm một đại lượng để thấy nó trên hình.',
  lines: [
    {title: 'Thế nước của tế bào', tex: `${t('psiw', '\\Psi_w')} = ${t('psis', '\\Psi_s')} + ${t('psip', '\\Psi_p')}`},
    {title: 'Nước đi từ nơi thế nước cao đến thấp', tex: `\\Psi_{w,\\,ngoài} > \\Psi_{w,\\,trong} \\Rightarrow \\text{nước vào tế bào}`},
    {title: 'Độ mở khí khổng', tex: `${t('ap', 'độ\\ mở')} \\propto ${t('turg', 'áp\\ suất\\ trương\\ \\Psi_p')}`},
    {title: 'Đánh đổi', tex: `${t('co2', 'CO_2\\ vào')} \\leftrightarrow ${t('h2o', 'H_2O\\ thoát')}`},
  ],
  terms: {
    psiw: ft('Thế nước Ψw', 'Đo xu hướng của nước rời khỏi một hệ; nước luôn đi từ nơi Ψw cao sang nơi Ψw thấp. Là tổng của thế chất tan và thế áp suất.', ['guards']),
    psis: ft('Thế chất tan Ψs', 'Luôn ≤ 0: càng nhiều chất tan (ở đây là ion K⁺, chấm tím) thì Ψs càng âm, hút nước vào tế bào bảo vệ.', ['kdots'], (c) => pc(c.p.K)),
    psip: ft('Thế áp suất Ψp', 'Áp suất trương của tế bào căng nước đè lên thành tế bào; dương khi tế bào trương. Thành dày ở phía lõm làm tế bào cong ra, khe mở rộng.', ['guards'], (c) => pc(c.p.turgor)),
    ap: ft('Độ mở khí khổng', 'Khe giữa hai tế bào bảo vệ. Ánh sáng đủ → K⁺ vào → nước vào → trương → khe mở; hạn hoặc nóng gắt → tế bào mất nước → khe đóng để giữ nước.', ['pore'], (c) => pc(c.p.ap)),
    turg: ft('Áp suất trương', 'Phần trăm so với mức tối đa của mô hình; cao khi tế bào bảo vệ no nước.', ['guards'], (c) => pc(c.p.turgor)),
    co2: ft('CO₂ vào lá', 'Khí khổng mở cho CO₂ khuếch tán vào để quang hợp; mũi tên xanh từ trên xuống.', ['co2'], (c) => pc(c.p.co2)),
    h2o: ft('Hơi nước thoát', 'Cũng qua khe đó, nước thoát ra ngoài (thoát hơi nước); đóng khí khổng giảm mất nước nhưng cũng hạn chế quang hợp.', ['h2o'], (c) => pc(c.p.water)),
  },
  marks: {
    guards: (c) => hAll(...[-1, 1].map((sd) => hRing(c.p.cx + sd * (c.p.gap / 2 + 30), c.p.cy, 58, 4))),
    kdots: (c) => hAll(...[-1, 1].map((sd) => hRect(c.p.cx + sd * (c.p.gap / 2 + 30) - 24, 112, 48, 40))),
    pore: (c) => hAll(hRing(c.p.cx, c.p.cy, Math.max(c.p.gap / 2, 6), 4), hTag(c.p.cx, c.p.cy + 70, `độ mở ${nf(c.p.ap * 100, 3)} %`)),
    co2: (c) => hArrow(c.p.cx, 30, c.p.cx, 100, {w: 5}),
    h2o: (c) => hArrow(c.p.cx, 250, c.p.cx, 190, {w: 5}),
  },
};
ENGINE6_CTX.ENGINE_STOMATA = [{p: {ap: 0.8, turgor: 0.7, K: 0.6, co2: 0.7, water: 0.5, photo: 0.6, gap: 30, cx: 260, cy: 151}, s: {}, t: 0}];

// ================================================================== Thẩm thấu
// p: plant (1/0), cOut, cIn (%), piOut, piIn (atm), vol, turgor, plas, flow (1 vào, −1 ra, 0), burst (1/0)
const flowName = (f: number) => (f > 0 ? 'nước đi VÀO tế bào' : f < 0 ? 'nước đi RA khỏi tế bào' : 'nước ra vào cân bằng');
ENGINE6_THEORIES.ENGINE_OSMOSIS = {
  intro: 'Nước đi qua màng bán thấm từ dung dịch loãng (áp suất thẩm thấu thấp) sang dung dịch đặc. Chạm đại lượng để thấy phần tương ứng của tế bào.',
  lines: [
    {title: 'Áp suất thẩm thấu (van\'t Hoff)', tex: `${t('pi', '\\Pi')} = i\\,C\\,R\\,T`},
    {title: 'Chiều đi của nước', tex: `${t('dir', '\\Pi_{trong} > \\Pi_{ngoài} \\Rightarrow \\text{nước vào}')}`},
    {title: 'Tế bào thực vật', tex: `${t('turg', 'P')} = \\Pi_{trong} - \\Pi_{ngoài}\\ \\text{(khi trương, thành tế bào cân bằng)}`, when: (c) => c.p.plant === 1},
    {title: 'Hồng cầu', tex: `${t('vol', 'V')} \\propto \\dfrac{C_{trong}}{C_{ngoài}}\\ (\\text{phần thể tích hoạt động})`, when: (c) => c.p.plant !== 1},
  ],
  terms: {
    pi: ft('Áp suất thẩm thấu Π', 'Tỉ lệ với nồng độ chất tan (i là hệ số điện li, NaCl phân li thành 2 ion nên i ≈ 2). Dung dịch càng đặc thì Π càng lớn và càng hút nước.', ['cell'], (c) => V(c.p.piIn, 'atm', `\\Pi_{trong}`)),
    dir: ft('Chiều đi của nước', 'So sánh áp suất thẩm thấu trong và ngoài tế bào: nước đi về phía có Π lớn hơn (nồng độ chất tan cao hơn).', ['cell'], (c) => V(flowName(c.p.flow))),
    turg: ft('Áp suất trương P', 'Tế bào thực vật có thành xenlulozơ nên không vỡ; nước vào đến khi thành tế bào đẩy lại cân bằng, tế bào căng chắc (trương).', ['cell'], (c) => V(c.p.turgor, 'atm')),
    vol: ft('Thể tích hồng cầu V', 'Hồng cầu không có thành: nhược trương thì phồng và có thể vỡ (tan huyết), ưu trương thì teo nhăn; đẳng trương (0,9 % NaCl) giữ nguyên.', ['cell'], (c) => V(c.p.vol)),
  },
  marks: {
    cell: (c) => (c.p.plant === 1 ? hAll(hRect(200 - 100, 130 - 68, 200, 136), hTag(200, 130 + 90, flowName(c.p.flow))) : hAll(hRing(200, 130, 66, 4), hTag(200, 130 + 92, flowName(c.p.flow)))),
  },
};
ENGINE6_CTX.ENGINE_OSMOSIS = [{p: {plant: 1, cOut: 0.2, cIn: 0.9, piOut: 1, piIn: 4, vol: 1.05, turgor: 3, plas: 0, flow: 1, burst: 0}, s: {}, t: 0}, {p: {plant: 0, cOut: 3, cIn: 0.9, piOut: 10, piIn: 4, vol: 0.5, turgor: 0, plas: 0, flow: -1, burst: 0}, s: {}, t: 0}];

// ================================================================== Biểu đồ hộp – râu
// p: n, min, q1, q2, q3, max, iqr, lowF, highF, wL, wH (giá trị), sx_* (hoành độ SVG), no, ox{i} (ngoại lai, SVG), ov{i}
const bx = (c: FCtx, k: string) => c.p[`s_${k}`];
ENGINE6_THEORIES.ENGINE_BOXPLOT = {
  intro: 'Hộp là 50 % dữ liệu ở giữa (từ Q₁ đến Q₃), vạch đỏ là trung vị; râu và điểm đỏ cho biết độ trải và giá trị ngoại lai.',
  lines: [
    {title: 'Tứ phân vị', tex: `${t('q1', 'Q_1')},\\ ${t('q2', 'Q_2')}\\ (\\text{trung vị}),\\ ${t('q3', 'Q_3')}`},
    {title: 'Khoảng tứ phân vị', tex: `${t('iqr', '\\Delta_Q')} = Q_3 - Q_1`},
    {title: 'Rào (ngưỡng ngoại lai)', tex: `${t('lf', 'Q_1 - 1{,}5\\,\\Delta_Q')} \\le x \\le ${t('hf', 'Q_3 + 1{,}5\\,\\Delta_Q')}`},
    {title: 'Giá trị ngoại lai', tex: `${t('out', 'x < Q_1 - 1{,}5\\Delta_Q\\ \\text{hoặc}\\ x > Q_3 + 1{,}5\\Delta_Q')}`, when: (c) => c.p.no > 0},
    {title: 'Khoảng biến thiên', tex: `${t('rng', 'R = \\max - \\min')}`},
  ],
  terms: {
    q1: ft('Tứ phân vị thứ nhất Q₁', 'Một phần tư số giá trị nhỏ hơn hoặc bằng Q₁: là cạnh trái của hộp.', ['q1'], (c) => V(c.p.q1)),
    q2: ft('Trung vị Q₂', 'Giá trị chia dữ liệu thành hai nửa bằng nhau (vạch đỏ). Ít chịu ảnh hưởng của giá trị cực đoan hơn số trung bình.', ['q2'], (c) => V(c.p.q2)),
    q3: ft('Tứ phân vị thứ ba Q₃', 'Ba phần tư số giá trị nhỏ hơn hoặc bằng Q₃: là cạnh phải của hộp.', ['q3'], (c) => V(c.p.q3)),
    iqr: ft('Khoảng tứ phân vị ΔQ', 'Độ dài của hộp = độ trải của nửa dữ liệu ở giữa; không bị ngoại lai làm sai lệch.', ['box'], (c) => V(c.p.iqr)),
    lf: ft('Rào dưới', 'Ngưỡng Q₁ − 1,5ΔQ (đường cam đứt bên trái): giá trị nhỏ hơn ngưỡng bị coi là ngoại lai.', ['lowf'], (c) => V(c.p.lowF)),
    hf: ft('Rào trên', 'Ngưỡng Q₃ + 1,5ΔQ (đường cam đứt bên phải): giá trị lớn hơn ngưỡng bị coi là ngoại lai.', ['highf'], (c) => V(c.p.highF)),
    out: ft('Giá trị ngoại lai', 'Điểm nằm ngoài hai rào, vẽ riêng bằng chấm đỏ; râu chỉ kéo đến giá trị xa nhất còn nằm trong rào.', ['outl']),
    rng: ft('Khoảng biến thiên R', 'Hiệu giữa giá trị lớn nhất và nhỏ nhất; nhạy với ngoại lai nên thường dùng ΔQ để mô tả độ trải.', ['span'], (c) => V(c.p.max - c.p.min)),
  },
  marks: {
    q1: (c) => hLine(bx(c, 'q1'), 36, bx(c, 'q1'), 104, {w: 5}),
    q2: (c) => hLine(bx(c, 'q2'), 36, bx(c, 'q2'), 104, {w: 5}),
    q3: (c) => hLine(bx(c, 'q3'), 36, bx(c, 'q3'), 104, {w: 5}),
    box: (c) => hAll(hRect(bx(c, 'q1'), 42, Math.max(bx(c, 'q3') - bx(c, 'q1'), 2), 56), hTag((bx(c, 'q1') + bx(c, 'q3')) / 2, 118, `ΔQ = ${nf(c.p.iqr, 4)}`)),
    lowf: (c) => hLine(bx(c, 'lf'), 24, bx(c, 'lf'), 116, {w: 4}),
    highf: (c) => hLine(bx(c, 'hf'), 24, bx(c, 'hf'), 116, {w: 4}),
    outl: (c) => (c.p.no > 0 ? hAll(...Array.from({length: c.p.no}, (_, i) => hRing(c.p[`ox${i}`], 70, 12))) : hTag(bx(c, 'q2'), 150, 'không có ngoại lai')),
    span: (c) => hAll(hLine(bx(c, 'min'), 150, bx(c, 'max'), 150, {w: 4}), hTag((bx(c, 'min') + bx(c, 'max')) / 2, 144, `R = ${nf(c.p.max - c.p.min, 4)}`)),
  },
};
ENGINE6_CTX.ENGINE_BOXPLOT = [
  {p: {n: 10, min: 3, q1: 7, q2: 13.5, q3: 21, max: 40, iqr: 14, lowF: -14, highF: 42, no: 1, ox0: 570, s_min: 30, s_q1: 120, s_q2: 200, s_q3: 300, s_max: 570, s_lf: 10, s_hf: 560}, s: {}, t: 0},
  {p: {n: 5, min: 1, q1: 2, q2: 3, q3: 4, max: 5, iqr: 2, lowF: -1, highF: 7, no: 0, s_min: 30, s_q1: 120, s_q2: 200, s_q3: 300, s_max: 570, s_lf: 10, s_hf: 560}, s: {}, t: 0},
];
