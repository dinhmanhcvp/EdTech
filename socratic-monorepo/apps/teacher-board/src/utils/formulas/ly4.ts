import type {Shape} from '../presets/types';
import {C} from '../presets/sceneKit';
import {K_COULOMB, circuit, coulomb} from '../presets/lyScene2';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, hAll, hGuide, hRect, hRing, hSpan, hTag, linesOf, litAll, polysOf} from './hl';

/** Công thức Vật lí 4: điện trường, mạch điện một chiều, dao động kí. */
export const LY4_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Điện trường và định luật Coulomb
const ef = (c: FCtx) => {
  const half = 25 + c.p.d * 220;
  return {half, xa: 280 - half, xb: 280 + half};
};
LY4_THEORIES.PHYS_ELECTRIC_FIELD = {
  intro: 'Hai điện tích điểm đặt cách nhau r. Chạm vào từng đại lượng để thấy điện tích, khoảng cách hoặc các đường sức tương ứng.',
  lines: [
    {title: 'Định luật Coulomb', tex: `${t('F', 'F')} = ${t('k', 'k')}\\,\\dfrac{${t('q', `|${t('q1', 'q_1')}\\,${t('q2', 'q_2')}|`)}}{${t('r2', `${t('r', 'r')}^{2}`)}}`},
    {title: 'Chiều của lực', tex: `${t('sign', 'q_1q_2 > 0 \\Rightarrow \\text{đẩy}\\;;\\quad q_1q_2 < 0 \\Rightarrow \\text{hút}')}`},
  ],
  terms: {
    F: ft('Lực tương tác tĩnh điện F', 'Lực mỗi điện tích tác dụng lên điện tích kia: hai lực cùng độ lớn, ngược hướng (định luật III Newton). Đường nối hai điện tích là phương của lực.', ['pair', 'dist'], (c) => V(Math.abs(coulomb(c.p.q1, c.p.q2, c.p.d)), 'N')),
    k: ft('Hằng số Coulomb k', 'k ≈ 9·10⁹ N·m²/C² trong chân không (không khí gần giống). Nó lớn vì đơn vị coulomb rất lớn: hai điện tích 1 C cách nhau 1 m đẩy nhau với lực 9·10⁹ N.', [], () => V(K_COULOMB, 'N·m²/C²')),
    q: ft('Tích độ lớn |q₁q₂|', 'Lực tỉ lệ với tích độ lớn hai điện tích: tăng gấp đôi một điện tích thì lực tăng gấp đôi. Dấu của điện tích chỉ quyết định hút hay đẩy.', ['q1', 'q2'], (c) => V(Math.abs(c.p.q1 * c.p.q2), 'µC²')),
    q1: ft('Điện tích q₁', 'Điện tích bên trái (đỏ là dương, xanh là âm), tính bằng micro-coulomb (1 µC = 10⁻⁶ C).', ['q1'], (c) => V(c.p.q1, 'µC')),
    q2: ft('Điện tích q₂', 'Điện tích bên phải (đỏ là dương, xanh là âm), tính bằng micro-coulomb.', ['q2'], (c) => V(c.p.q2, 'µC')),
    r2: ft('r²: bình phương khoảng cách', 'Lực tỉ lệ NGHỊCH với bình phương khoảng cách: gấp đôi khoảng cách thì lực còn một phần tư (định luật bình phương nghịch đảo).', ['dist'], (c) => V(c.p.d * c.p.d, 'm²')),
    r: ft('Khoảng cách r', 'Khoảng cách giữa hai điện tích, đo từ tâm tới tâm (thanh trượt "Khoảng cách").', ['dist'], (c) => V(c.p.d, 'm')),
    sign: ft('Hai điện tích cùng dấu thì đẩy nhau, trái dấu thì hút', 'Đường sức đi ra từ điện tích dương và đi vào điện tích âm. Cùng dấu: các đường sức "ép" nhau, hai điện tích đẩy ra. Trái dấu: đường sức nối từ cực này sang cực kia và hai điện tích hút nhau.', ['pair', 'lines'], (c) => V(c.p.q1 * c.p.q2 > 0 ? 'đẩy nhau' : c.p.q1 * c.p.q2 < 0 ? 'hút nhau' : 'không tương tác')),
  },
  marks: {
    q1: (c) => (c.p.q1 !== 0 ? hAll(hRing(ef(c).xa, 160, 22), hTag(ef(c).xa, 128, `q₁ = ${nf(c.p.q1)} µC`)) : hRing(ef(c).xa, 160, 22)),
    q2: (c) => (c.p.q2 !== 0 ? hAll(hRing(ef(c).xb, 160, 22), hTag(ef(c).xb, 128, `q₂ = ${nf(c.p.q2)} µC`)) : hRing(ef(c).xb, 160, 22)),
    dist: (c) => hAll(hSpan(ef(c).xa, 196, ef(c).xb, 196, `r = ${nf(c.p.d)} m`), hGuide(ef(c).xa, 176, ef(c).xa, 196), hGuide(ef(c).xb, 176, ef(c).xb, 196)),
    pair: (c) => hAll(hRing(ef(c).xa, 160, 22), hRing(ef(c).xb, 160, 22)),
    lines: (c) => litAll(polysOf(c, '#7C93C9').slice(0, 24)),
  },
};

// ================================================================== Mạch điện một chiều
const dc = (c: FCtx) => {
  const q = circuit(c.s.mode, c.p.E, c.p.r, c.p.R1, c.p.R2);
  const gx = 340;
  const gy = 250;
  const Imax = c.p.r > 0 ? c.p.E / c.p.r : c.p.E / 0.5;
  const X = (i: number) => gx + (i / Imax) * 190;
  const Y = (u: number) => gy - (u / c.p.E) * 170;
  return {...q, gx, gy, X, Y};
};
const resBox = (c: FCtx, n: 1 | 2) => {
  const pos = c.s.mode === 'series' ? (n === 1 ? [135, 80] : [230, 80]) : n === 1 ? [185, 60] : [185, 148];
  return hRect(pos[0] - 31, pos[1] - 15, 62, 30);
};
LY4_THEORIES.PHYS_DC_CIRCUIT = {
  intro: 'Nguồn (E, r) nối với hai điện trở; đồ thị bên phải là đặc tuyến U = E − I·r, chấm tròn là điểm làm việc hiện tại.',
  lines: [
    {title: 'Điện trở mạch ngoài', tex: `${t('Rn', 'R_N')} = ${t('R1', 'R_1')} + ${t('R2', 'R_2')}`, when: (c) => c.s.mode === 'series'},
    {title: 'Điện trở mạch ngoài', tex: `${t('Rn', 'R_N')} = \\dfrac{${t('R1', 'R_1')}\\,${t('R2', 'R_2')}}{R_1 + R_2}`, when: (c) => c.s.mode === 'parallel'},
    {title: 'Định luật Ohm cho toàn mạch', tex: `${t('I', 'I')} = \\dfrac{${t('E', '\\mathcal{E}')}}{${t('Rn', 'R_N')} + ${t('r', 'r')}}`},
    {title: 'Hiệu điện thế hai cực của nguồn', tex: `${t('U', 'U')} = ${t('E', '\\mathcal{E}')} - ${t('Ir', `${t('I', 'I')}\\,${t('r', 'r')}`)}`},
    {title: 'Công suất và hiệu suất', tex: `${t('P', `P = ${t('U', 'U')}\\,${t('I', 'I')}`)}\\qquad ${t('H', 'H = \\dfrac{U}{\\mathcal{E}}')}`},
  ],
  terms: {
    R1: ft('Điện trở R₁', 'Điện trở thứ nhất. Điện trở cản trở dòng điện: cùng hiệu điện thế, R càng lớn dòng càng nhỏ.', ['R1'], (c) => V(c.p.R1, 'Ω')),
    R2: ft('Điện trở R₂', 'Điện trở thứ hai. Nối tiếp: dòng qua hai điện trở như nhau; song song: hiệu điện thế như nhau và dòng chia theo tỉ lệ nghịch với R.', ['R2'], (c) => V(c.p.R2, 'Ω')),
    Rn: ft('Điện trở mạch ngoài R_N', 'Điện trở tương đương của các điện trở nối với nguồn. Nối tiếp: R₁ + R₂ (lớn hơn mỗi điện trở). Song song: R₁R₂/(R₁ + R₂) (nhỏ hơn mỗi điện trở).', ['R1', 'R2'], (c) => V(dc(c).Rn, 'Ω')),
    E: ft('Suất điện động E', 'Điện áp lớn nhất nguồn có thể cung cấp, đo khi không có dòng điện (mạch hở); là điểm cắt trục U của đồ thị.', ['battery', 'Eaxis'], (c) => V(c.p.E, 'V')),
    r: ft('Điện trở trong r', 'Điện trở của chính nguồn điện. Khi có dòng điện, một phần suất điện động bị "mất" trên r, làm hiệu điện thế hai cực nhỏ hơn E. Nó cũng là độ dốc (âm) của đường U–I.', ['battery', 'line']),
    I: ft('Cường độ dòng điện I', 'Điện lượng chuyển qua mạch mỗi giây. Dòng quy ước đi từ cực dương, qua mạch ngoài, về cực âm; các chấm đỏ chạy nhanh hơn khi I lớn.', ['Iarrow', 'op', 'Iaxis'], (c) => V(dc(c).I, 'A')),
    Ir: ft('Ir: độ sụt thế trên điện trở trong', 'Phần hiệu điện thế mất đi bên trong nguồn khi có dòng I. Bằng khoảng cách thẳng đứng giữa E và U trên đồ thị.', ['drop'], (c) => V(dc(c).I * c.p.r, 'V')),
    U: ft('Hiệu điện thế hai cực U', 'Điện áp thực sự đặt vào mạch ngoài: U = I·R_N. Nhỏ hơn E khi có dòng điện và có r; bằng E khi r = 0.', ['Uaxis', 'op'], (c) => V(dc(c).U, 'V')),
    P: ft('Công suất mạch ngoài P = UI', 'Điện năng tiêu thụ trên mạch ngoài mỗi giây. Trên đồ thị là diện tích hình chữ nhật có hai cạnh U và I. Cực đại khi R_N = r.', ['area'], (c) => V(dc(c).P, 'W')),
    H: ft('Hiệu suất H = U/E', 'Tỉ lệ công suất có ích (ở mạch ngoài) so với công suất toàn phần của nguồn. Bằng 100 % khi r = 0; bằng 50 % khi R_N = r (lúc công suất ngoài lớn nhất).', ['Uaxis', 'Eaxis'], (c) => V(dc(c).H * 100, '%')),
  },
  marks: {
    R1: (c) => resBox(c, 1),
    R2: (c) => resBox(c, 2),
    battery: () => hAll(hRing(60, 172, 26), hTag(60, 140, 'E, r')),
    Iarrow: (c) => litAll(arrowsOf(c, C.red)),
    line: (c) => litAll(linesOf(c, C.blue).filter((l) => (l.w ?? 0) >= 2)),
    op: (c) => hRing(dc(c).X(dc(c).I), dc(c).Y(dc(c).U), 9),
    Uaxis: (c) => {
      const q = dc(c);
      return hAll(hSpan(q.gx - 14, q.gy, q.gx - 14, q.Y(q.U), `U = ${nf(q.U)} V`), hGuide(q.gx, q.Y(q.U), q.X(q.I), q.Y(q.U)));
    },
    Eaxis: (c) => {
      const q = dc(c);
      return hAll(hSpan(q.gx - 30, q.gy, q.gx - 30, q.Y(c.p.E), `E = ${nf(c.p.E)} V`), hRing(q.gx, q.Y(c.p.E), 7));
    },
    Iaxis: (c) => {
      const q = dc(c);
      return hAll(hSpan(q.gx, q.gy + 16, q.X(q.I), q.gy + 16, `I = ${nf(q.I)} A`), hGuide(q.X(q.I), q.Y(q.U), q.X(q.I), q.gy));
    },
    drop: (c) => {
      const q = dc(c);
      return hAll(hSpan(q.X(q.I) + 14, q.Y(c.p.E), q.X(q.I) + 14, q.Y(q.U), `Ir = ${nf(q.I * c.p.r)} V`), hGuide(q.gx, q.Y(c.p.E), q.X(q.I) + 14, q.Y(c.p.E)));
    },
    area: (c) => {
      const q = dc(c);
      return hAll(hRect(q.gx, q.Y(q.U), Math.max(1, q.X(q.I) - q.gx), Math.max(1, q.gy - q.Y(q.U)), {fill: true}), hTag(q.gx + (q.X(q.I) - q.gx) / 2, q.Y(q.U) + (q.gy - q.Y(q.U)) / 2, `P = ${nf(q.P)} W`));
    },
  },
};

// ================================================================== Mạch điện đọc từ nét vẽ tay (linh kiện tùy hình vẽ nên chỉ có lời giải thích, số xem ngay trên hình)
LY4_THEORIES.PHYS_CIRCUIT_SKETCH = {
  intro: 'Mạch thầy cô vừa vẽ được tách dần thành các đoạn nối tiếp và song song. Số đo của từng linh kiện hiện ngay trên hình và ở phần số đo.',
  lines: [
    {title: 'Định luật Ohm cho đoạn mạch', tex: `${t('I', 'I')} = \\dfrac{${t('U', 'U')}}{${t('R', 'R')}}`},
    {title: 'Đoạn mạch nối tiếp', tex: `${t('ntI', 'I = I_1 = I_2')}\\;;\\quad ${t('ntU', 'U = U_1 + U_2')}\\;;\\quad ${t('ntR', 'R = R_1 + R_2')}`},
    {title: 'Đoạn mạch song song', tex: `${t('ssU', 'U = U_1 = U_2')}\\;;\\quad ${t('ssI', 'I = I_1 + I_2')}\\;;\\quad ${t('ssR', '\\dfrac{1}{R} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2}')}`},
    {title: 'Định luật Ohm cho toàn mạch', tex: `I = \\dfrac{${t('E', '\\mathcal{E}')}}{${t('Rn', 'R_N')} + ${t('r', 'r')}}`},
    {title: 'Công suất tiêu thụ', tex: `${t('P', 'P = U\\,I = I^{2}R')}`},
  ],
  terms: {
    I: ft('Cường độ dòng điện I', 'Điện lượng chuyển qua tiết diện dây dẫn trong mỗi giây, đơn vị ampe (A). Hạt đỏ trên hình chạy nhanh hơn khi I lớn hơn.', []),
    U: ft('Hiệu điện thế U', 'Hiệu điện thế giữa hai đầu đoạn mạch, đơn vị vôn (V). Vôn kế mắc song song với đoạn mạch cần đo.', []),
    R: ft('Điện trở R', 'Đại lượng cho biết mức cản trở dòng điện của đoạn mạch, đơn vị ôm (Ω). Cùng U, R lớn gấp đôi thì I còn một nửa.', []),
    ntI: ft('Nối tiếp: dòng như nhau', 'Chỉ có một đường đi nên mọi linh kiện nối tiếp có cùng cường độ dòng điện. Mở khóa ở một chỗ thì cả đoạn mất dòng.', []),
    ntU: ft('Nối tiếp: hiệu điện thế cộng lại', 'Hiệu điện thế cả đoạn bằng tổng hiệu điện thế trên từng linh kiện. Linh kiện có điện trở lớn hơn nhận hiệu điện thế lớn hơn.', []),
    ntR: ft('Điện trở tương đương nối tiếp', 'Bằng tổng các điện trở, nên lớn hơn từng điện trở thành phần.', []),
    ssU: ft('Song song: hiệu điện thế như nhau', 'Các nhánh cùng nối vào hai điểm chung nên có cùng hiệu điện thế.', []),
    ssI: ft('Song song: dòng cộng lại', 'Tới chỗ rẽ, dòng chia vào các nhánh rồi nhập lại. Nhánh có điện trở nhỏ hơn nhận dòng lớn hơn.', []),
    ssR: ft('Điện trở tương đương song song', 'Nghịch đảo bằng tổng các nghịch đảo, nên nhỏ hơn từng điện trở thành phần.', []),
    E: ft('Suất điện động của nguồn', 'Đặc trưng cho khả năng sinh công của nguồn, bằng hiệu điện thế hai cực khi mạch hở. Nhiều pin ghép nối tiếp thì cộng lại.', []),
    Rn: ft('Điện trở mạch ngoài', 'Điện trở tương đương của toàn bộ phần mạch nối với hai cực nguồn.', []),
    r: ft('Điện trở trong của nguồn', 'Khi có dòng điện, một phần suất điện động sụt trên r nên hiệu điện thế hai cực nhỏ hơn suất điện động. Đoản mạch thì dòng chỉ còn bị r cản lại.', []),
    P: ft('Công suất P', 'Điện năng linh kiện tiêu thụ trong mỗi giây, đơn vị oát (W). Đèn sáng hơn khi công suất lớn hơn.', []),
  },
  marks: {},
};

// ================================================================== Dao động kí điện tử
const osc = (c: FCtx) => {
  const D = 30;
  const x0 = 36;
  const y0 = 44;
  const W = 300;
  const H = 240;
  const T = 1000 / c.p.f;
  const nx = T / c.p.td;
  const peak = Math.max(y0 + 1, Math.min(y0 + H - 1, y0 + H / 2 - (c.p.A / c.p.vd) * D));
  const trough = Math.max(y0 + 1, Math.min(y0 + H - 1, y0 + H / 2 + (c.p.A / c.p.vd) * D));
  return {D, x0, y0, W, H, T, nx, peak, trough, ny: (2 * c.p.A) / c.p.vd, xT: Math.min(x0 + W, x0 + nx * D)};
};
LY4_THEORIES.PHYS_OSCILLOSCOPE = {
  intro: 'Đọc màn hình: đếm số ô theo chiều ngang để biết chu kì, theo chiều đứng để biết điện áp, nhân với thang đo ở hai núm vặn.',
  lines: [
    {title: 'Đọc chu kì', tex: `${t('T', 'T')} = ${t('Nx', 'N_x')}\\times ${t('td', '\\text{thang thời gian}')}`},
    {title: 'Tần số', tex: `${t('f', 'f')} = \\dfrac{1}{${t('T', 'T')}}`},
    {title: 'Đọc điện áp', tex: `${t('Upp', `U_{pp} = ${t('Ny', 'N_y')}\\times ${t('vd', '\\text{thang điện áp}')}`)}\\qquad ${t('U0', 'U_0 = \\dfrac{U_{pp}}{2}')}`},
  ],
  terms: {
    Nx: ft('Số ô ngang N_x', 'Số ô (vạch lớn) theo chiều ngang mà MỘT chu kì chiếm trên màn hình, đo giữa hai đỉnh liên tiếp. Có thể là số lẻ, ước lượng bằng vạch chia nhỏ trên trục giữa.', ['period'], (c) => V(osc(c).nx, 'ô')),
    td: ft('Thang thời gian (ms/ô)', 'Mỗi ô ngang ứng với bao nhiêu mili-giây; chỉnh bằng núm TIME/DIV. Núm quay thang này làm đồ thị dãn ra hoặc co lại.', ['tdKnob'], (c) => V(c.p.td, 'ms/ô')),
    T: ft('Chu kì T', 'Thời gian của một dao động toàn phần của tín hiệu. T = (số ô ngang) × (ms/ô).', ['period'], (c) => V(osc(c).T, 'ms')),
    f: ft('Tần số f', 'f = 1/T. Đổi T ra giây trước khi tính: T = 2 ms ứng với f = 500 Hz.', ['period'], (c) => V(c.p.f, 'Hz')),
    Ny: ft('Số ô đứng N_y', 'Số ô theo chiều đứng từ đỉnh dưới tới đỉnh trên của vết sáng (đỉnh–đỉnh).', ['pp'], (c) => V(osc(c).ny, 'ô')),
    vd: ft('Thang điện áp (V/ô)', 'Mỗi ô đứng ứng với bao nhiêu vôn; chỉnh bằng núm VOLTS/DIV. Chọn thang quá nhỏ thì vết sáng bị xén ở mép màn hình.', ['vdKnob'], (c) => V(c.p.vd, 'V/ô')),
    Upp: ft('Điện áp đỉnh–đỉnh U_pp', 'Hiệu giữa điện áp cực đại và cực tiểu của tín hiệu, bằng 2·U₀ với tín hiệu hình sin.', ['pp'], (c) => V(2 * c.p.A, 'V')),
    U0: ft('Biên độ U₀', 'Điện áp cực đại so với trục 0 (vạch giữa màn hình), bằng nửa điện áp đỉnh–đỉnh.', ['amp'], (c) => V(c.p.A, 'V')),
  },
  marks: {
    period: (c) => {
      const q = osc(c);
      return hSpan(q.x0, q.y0 + q.H / 2 + 44, q.xT, q.y0 + q.H / 2 + 44, `T = ${nf(q.T)} ms`);
    },
    pp: (c) => {
      const q = osc(c);
      return hAll(hSpan(q.x0 + 22, q.trough, q.x0 + 22, q.peak, `U = ${nf(2 * c.p.A)} V`), hGuide(q.x0, q.peak, q.x0 + q.W, q.peak), hGuide(q.x0, q.trough, q.x0 + q.W, q.trough));
    },
    amp: (c) => {
      const q = osc(c);
      return hAll(hSpan(q.x0 + 22, q.y0 + q.H / 2, q.x0 + 22, q.peak, `U₀ = ${nf(c.p.A)} V`), hGuide(q.x0, q.peak, q.x0 + q.W, q.peak));
    },
    tdKnob: () => hAll(hRing(490, 78, 30), hTag(490, 128, 'TIME/DIV')),
    vdKnob: () => hAll(hRing(410, 78, 30), hTag(410, 128, 'VOLTS/DIV')),
  },
};
void polysOf;
