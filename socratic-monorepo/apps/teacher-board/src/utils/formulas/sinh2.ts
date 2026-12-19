import {favourableRange, toleranceCurve} from '../presets/curve';
import {THRESHOLD_MV, REST_MV, antibody, compensation, membranePotential, photo} from '../presets/sinhCurve';
import {auxinResponse, bacterialLog, bestDose, conditioning, estrogen, fsh, lh, norm, ovulationDay, OPT_AUXIN, phaseOfGrowth, progesterone, respiration, yieldResponse} from '../presets/sinh2Curve';
import {ft, nf, t, V} from './dsl';
import type {ChartMark, FCtx, Theory} from './types';

/** Công thức Sinh: các mô hình dạng đồ thị (CURVE_LAB). `ctx.t` = vị trí con trỏ trên trục hoành. */
export const SINH2_THEORIES: Record<string, Theory<ChartMark[]>> = {};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const cur = (c: FCtx, a: number, b: number): ChartMark[] => [{k: 'vline', x: clamp(c.t, a, b)}];

// ================================================================== Giới hạn sinh thái
const tol = (c: FCtx, x = c.t) => 100 * toleranceCurve(x, c.p.tmin, c.p.topt, c.p.tmax);
const fav = (c: FCtx) => favourableRange((x) => tol(c, x), 0, 50, 50);
SINH2_THEORIES.BIO_ECOLOGICAL_LIMITS = {
  intro: 'Đường xanh là mức hoạt động sinh lí của loài A theo nhiệt độ; con trỏ chọn nhiệt độ để đọc mức hoạt động.',
  lines: [
    {title: 'Giới hạn sinh thái', tex: `${t('lim', `[\\,${t('tmin', 't_{min}')}\\;;\\;${t('tmax', 't_{max}')}\\,]`)}\\quad \\text{rộng } ${t('width', `\\Delta t = t_{max} - t_{min}`)}`},
    {title: 'Điểm cực thuận', tex: `${t('topt', 't_{opt}')}:\\;\\; \\text{hoạt động sinh lí cực đại}`},
    {title: 'Khoảng thuận lợi', tex: `${t('good', `t \\in [t_1;\\,t_2]\\;:\\; \\text{hoạt động} \\ge 50\\,\\%`)}`},
  ],
  terms: {
    lim: ft('Giới hạn sinh thái', 'Khoảng giá trị của nhân tố sinh thái (ở đây là nhiệt độ) mà sinh vật tồn tại và phát triển được. Ngoài khoảng này sinh vật chết; loài có khoảng rộng phân bố rộng hơn.', ['curve', 'ends'], (c) => V(`${nf(c.p.tmin)} – ${nf(c.p.tmax)}`, '°C')),
    tmin: ft('Điểm gây chết dưới', 'Nhiệt độ thấp nhất mà sinh vật còn sống; dưới mức này hoạt động sinh lí bằng 0 (đường xanh chạm trục hoành).', ['pmin'], (c) => V(c.p.tmin, '°C')),
    tmax: ft('Điểm gây chết trên', 'Nhiệt độ cao nhất còn sống; vượt quá, protein và enzyme bị hỏng nên đường cong rơi nhanh về 0.', ['pmax'], (c) => V(c.p.tmax, '°C')),
    width: ft('Bề rộng giới hạn', 'Hiệu giữa hai điểm gây chết, đo độ chịu đựng của loài với nhân tố này: loài A (chỉnh được) so với loài B (đỏ đứt, hẹp 13 °C).', ['ends'], (c) => V(c.p.tmax - c.p.tmin, '°C')),
    topt: ft('Điểm cực thuận', 'Nhiệt độ tại đó sinh vật hoạt động mạnh nhất (đỉnh đường cong); gần hai đầu mút là vùng chống chịu, hoạt động yếu dần.', ['popt'], (c) => V(c.p.topt, '°C', 'mức hoạt động 100 %')),
    good: ft('Khoảng thuận lợi', 'Vùng nhiệt độ gần cực thuận, ở đây lấy là nơi hoạt động ≥ 50 %: sinh vật sinh trưởng, sinh sản tốt; hai bên là vùng ức chế.', ['band'], (c) => V(fav(c) ? `${nf(fav(c)![0])} – ${nf(fav(c)![1])}` : 'không có', '°C')),
  },
  marks: {
    curve: () => [{k: 'curve', id: 'a'}, {k: 'curve', id: 'b'}],
    ends: (c) => [{k: 'band', x0: c.p.tmin, x1: c.p.tmax}],
    pmin: (c) => [{k: 'pt', x: c.p.tmin, y: 0, label: `${nf(c.p.tmin)} °C`}],
    pmax: (c) => [{k: 'pt', x: c.p.tmax, y: 0, label: `${nf(c.p.tmax)} °C`}],
    popt: (c) => [{k: 'pt', x: c.p.topt, y: 100, label: `${nf(c.p.topt)} °C`}, {k: 'vline', x: c.p.topt}],
    band: (c) => (fav(c) ? [{k: 'band', x0: fav(c)![0], x1: fav(c)![1], label: '≥ 50 %'}] : [{k: 'curve', id: 'a'}]),
  },
};

// ================================================================== Enzyme
const enz = (c: FCtx) => {
  const tden = Math.max(c.p.tden, c.p.topt + 3);
  return {tden, a: (x: number) => 100 * toleranceCurve(x, 0, c.p.topt, tden)};
};
SINH2_THEORIES.BIO_ENZYME_ACTIVITY = {
  intro: 'Đường xanh là tốc độ phản ứng của enzyme A theo nhiệt độ, đường đỏ đứt là enzyme B của vi khuẩn chịu nhiệt.',
  lines: [
    {title: 'Tốc độ phản ứng theo nhiệt độ', tex: `${t('rise', `v \\uparrow \\text{ khi } t \\uparrow \\;(t < t_{opt})`)}\\;;\\qquad ${t('drop', `v \\downarrow \\text{ khi } t > t_{opt}`)}`},
    {title: 'Nhiệt độ tối ưu và biến tính', tex: `${t('topt', 't_{opt}')}\\;;\\qquad ${t('tden', 't_{bt}')}\\;\\;(v = 0)`},
  ],
  terms: {
    rise: ft('Nhánh đi lên', 'Dưới nhiệt độ tối ưu, nhiệt độ tăng làm phân tử chuyển động nhanh hơn, va chạm giữa enzyme và cơ chất nhiều hơn nên tốc độ phản ứng tăng.', ['up'], (c) => V(enz(c).a(c.t), '%', 'mức cực đại tại con trỏ')),
    drop: ft('Nhánh đi xuống', 'Vượt nhiệt độ tối ưu, cấu trúc không gian của enzyme (protein) bắt đầu bị phá hủy nên hoạt tính giảm nhanh, đến nhiệt độ biến tính thì mất hẳn.', ['down'], (c) => V(enz(c).a(c.t), '%', 'mức cực đại tại con trỏ')),
    topt: ft('Nhiệt độ tối ưu', 'Nhiệt độ tại đỉnh đường cong: enzyme hoạt động mạnh nhất. Enzyme người khoảng 37 °C, enzyme vi khuẩn suối nước nóng (đường đỏ) tới khoảng 70 °C.', ['peak'], (c) => V(c.p.topt, '°C')),
    tden: ft('Nhiệt độ biến tính', 'Nhiệt độ làm enzyme mất cấu trúc nên mất hoạt tính; sau khi biến tính thường không phục hồi được khi hạ nhiệt độ.', ['den'], (c) => V(enz(c).tden, '°C')),
  },
  marks: {
    up: (c) => [{k: 'curve', id: 'a'}, {k: 'band', x0: 0, x1: c.p.topt}, {k: 'vline', x: clamp(c.t, 0, 90)}],
    down: (c) => [{k: 'curve', id: 'a'}, {k: 'band', x0: c.p.topt, x1: enz(c).tden}, {k: 'vline', x: clamp(c.t, 0, 90)}],
    peak: (c) => [{k: 'pt', x: c.p.topt, y: 100, label: `${nf(c.p.topt)} °C`}, {k: 'curve', id: 'b'}],
    den: (c) => [{k: 'pt', x: enz(c).tden, y: 0, label: `${nf(enz(c).tden)} °C`}],
  },
};

// ================================================================== Điểm bù ánh sáng
const lc = (c: FCtx) => ({c3: compensation(c.p.pmax, 25, c.p.rd), c4: compensation(1.8 * c.p.pmax, 45, c.p.rd), at3: photo(c.t, c.p.pmax, 25, c.p.rd), at4: photo(c.t, 1.8 * c.p.pmax, 45, c.p.rd)});
SINH2_THEORIES.BIO_LIGHT_COMPENSATION = {
  intro: 'Trục đứng là quang hợp thực (đã trừ hô hấp). Chỗ đường cong cắt trục 0 là điểm bù ánh sáng.',
  lines: [
    {title: 'Quang hợp thực', tex: `${t('net', `P_{thực} = ${t('pm', 'P_{max}')}\\,\\big(1 - e^{-I/k}\\big) - ${t('rd', 'R')}`)}`},
    {title: 'Điểm bù ánh sáng', tex: `${t('comp', `I_{bù}: \\; P_{thực} = 0 \\;\\Leftrightarrow\\; P_{quang\\ hợp} = R`)}`},
    {title: 'Điểm bão hòa', tex: `${t('sat', `I > I_{bh}: \\; P_{thực} \\text{ không tăng thêm}`)}`},
  ],
  terms: {
    net: ft('Quang hợp thực', 'Lượng chất hữu cơ tích lũy sau khi trừ phần hô hấp tiêu hao. Âm khi ánh sáng yếu (cây tiêu hao nhiều hơn tạo ra), dương khi ánh sáng đủ mạnh.', ['c3', 'c4'], (c) => V(lc(c).at3, undefined, 'cây C₃ tại con trỏ')),
    pm: ft('Quang hợp tối đa', 'Mức quang hợp khi ánh sáng không còn là yếu tố giới hạn (đường tiệm cận trên). Cây C₄ có mức tối đa cao hơn cây C₃ (mô hình lấy gấp 1,8 lần).', ['c4'], (c) => V(c.p.pmax, undefined, 'C₃')),
    rd: ft('Cường độ hô hấp R', 'Lượng chất hữu cơ cây tiêu hao liên tục kể cả trong tối: là giá trị đường cong ở cường độ sáng 0 (điểm đặt dưới trục 0).', ['dark'], (c) => V(c.p.rd)),
    comp: ft('Điểm bù ánh sáng', 'Cường độ sáng mà quang hợp vừa đủ bù hô hấp (quang hợp thực = 0, đường cắt trục). Dưới điểm bù cây không tích lũy được chất hữu cơ.', ['pc3', 'pc4'], (c) => V(`${nf(lc(c).c3)} ; ${nf(lc(c).c4)}`, '%', 'C₃ ; C₄')),
    sat: ft('Điểm bão hòa ánh sáng', 'Cường độ sáng mà tăng thêm không làm quang hợp tăng nữa vì enzyme, CO₂ hoặc diệp lục trở thành yếu tố giới hạn: đường C₃ đi ngang sớm, đường C₄ còn tăng đến ánh sáng mạnh.', ['c3', 'c4']),
  },
  marks: {
    c3: (c) => [{k: 'curve', id: 'c3'}, {k: 'vline', x: clamp(c.t, 0, 100)}, {k: 'pt', x: clamp(c.t, 0, 100), y: clamp(lc(c).at3, -8, 40)}],
    c4: (c) => [{k: 'curve', id: 'c4'}, {k: 'pt', x: clamp(c.t, 0, 100), y: clamp(lc(c).at4, -8, 40)}],
    dark: (c) => [{k: 'pt', x: 0, y: -c.p.rd, label: `−${nf(c.p.rd)}`}],
    pc3: (c) => [{k: 'pt', x: clamp(lc(c).c3, 0, 100), y: 0, label: `${nf(lc(c).c3)} %`}, {k: 'curve', id: 'zero'}],
    pc4: (c) => [{k: 'pt', x: clamp(lc(c).c4, 0, 100), y: 0, label: `${nf(lc(c).c4)} %`}],
  },
};

// ================================================================== Miễn dịch
const im = (c: FCtx) => {
  let best = 0;
  let bd = c.p.t2;
  for (let d = c.p.t2; d <= 90; d += 0.5) {
    const v = antibody(d, c.p.t2, c.p.boost).total;
    if (v > best) [best, bd] = [v, d];
  }
  return {pk2: best, d2: bd, now: antibody(clamp(c.t, 0, 90), c.p.t2, c.p.boost)};
};
SINH2_THEORIES.BIO_IMMUNE_RESPONSE = {
  intro: 'Đường xanh là lượng kháng thể khi tiếp xúc hai lần, đường đỏ đứt là khi chỉ một lần. Vạch dọc (con trỏ) là ngày đang xét.',
  lines: [
    {title: 'Đáp ứng nguyên phát', tex: `${t('pri', `\\text{lần 1: chậm (7–10 ngày), yếu}`)}`},
    {title: 'Đáp ứng thứ phát', tex: `${t('sec', `\\text{lần 2: nhanh (2–3 ngày), mạnh gấp } ${t('boost', 'k')} \\text{ lần}`)}`},
    {title: 'Tế bào nhớ', tex: `${t('mem', `\\text{tế bào nhớ} \\Rightarrow \\text{đáp ứng thứ phát}`)}`},
  ],
  terms: {
    pri: ft('Đáp ứng nguyên phát', 'Lần đầu gặp kháng nguyên, cơ thể phải nhận diện và nhân lên dòng tế bào lympho đặc hiệu nên kháng thể xuất hiện chậm (khoảng một tuần) và đạt đỉnh thấp.', ['first'], (c) => V(im(c).now.first, undefined, 'tại ngày con trỏ')),
    sec: ft('Đáp ứng thứ phát', 'Khi gặp lại cùng kháng nguyên, tế bào nhớ đã có sẵn nên kháng thể xuất hiện chỉ sau 2–3 ngày, đạt đỉnh cao hơn và tồn tại lâu hơn. Đây là cơ sở của tiêm nhắc lại vaccine.', ['second'], (c) => V(im(c).pk2, undefined, 'đỉnh thứ phát')),
    boost: ft('Độ mạnh k của đáp ứng thứ phát', 'Tỉ số giữa phần kháng thể tăng thêm của lần 2 so với lần 1; càng lớn thì đỉnh thứ phát càng cao trên đồ thị.', ['second'], (c) => V(c.p.boost, 'lần')),
    mem: ft('Tế bào nhớ', 'Một số lympho B và T đặc hiệu được giữ lại sau lần tiếp xúc đầu (có khi nhiều năm). Chính chúng tạo nên khả năng đáp ứng nhanh mạnh ở lần sau, nên tiêm vaccine thường cần mũi nhắc.', ['gap'], (c) => V(c.p.t2, 'ngày', 'ngày tiếp xúc lần 2')),
  },
  marks: {
    first: (c) => [{k: 'curve', id: 'one'}, {k: 'pt', x: 14, y: 1, label: 'đỉnh nguyên phát'}, ...cur(c, 0, 90)],
    second: (c) => [{k: 'curve', id: 'both'}, {k: 'pt', x: im(c).d2, y: im(c).pk2, label: `đỉnh thứ phát ${nf(im(c).pk2)}`}],
    gap: (c) => [{k: 'vline', x: c.p.t2, label: 'tiêm lần 2'}],
  },
};

// ================================================================== Điện thế hoạt động
const ap = (c: FCtx) => {
  let pk = REST_MV;
  let tp = 0;
  for (let x = 0; x <= 8; x += 0.05) {
    const v = membranePotential(x, c.p.stim);
    if (v > pk) [pk, tp] = [v, x];
  }
  return {pk, tp, fire: c.p.stim >= THRESHOLD_MV - REST_MV, v: membranePotential(clamp(c.t, 0, 8), c.p.stim)};
};
SINH2_THEORIES.BIO_ACTION_POTENTIAL = {
  intro: 'Đường xanh là điện thế màng tại một điểm của sợi thần kinh sau một kích thích. Vạch dọc là thời điểm đang xét.',
  lines: [
    {title: 'Điện thế nghỉ', tex: `${t('rest', `V_{nghỉ} \\approx -70\\ \\text{mV}`)}`},
    {title: 'Ngưỡng và quy luật "tất cả hoặc không"', tex: `${t('thr', `V \\ge V_{ngưỡng} \\approx -55\\ \\text{mV}\\;\\Rightarrow\\; \\text{xung}`)}`},
    {title: 'Kích thích', tex: `${t('stim', `\\Delta V_{kt} = ${t('dv', 'V_{kt}')} \\ge 15\\ \\text{mV}`)}`},
    {title: 'Tốc độ lan truyền', tex: `${t('speed', `v_{có\\ myelin} \\gg v_{không\\ myelin}`)}`},
  ],
  terms: {
    rest: ft('Điện thế nghỉ', 'Mặt trong màng tế bào âm hơn mặt ngoài khoảng 70 mV do bơm Na⁺/K⁺ và kênh K⁺ mở: có sẵn khi neuron chưa bị kích thích (đường xám đứt).', ['restl'], () => V(REST_MV, 'mV')),
    thr: ft('Ngưỡng và tất cả hoặc không', 'Kích thích làm màng bớt âm; chỉ khi đạt ngưỡng (−55 mV) kênh Na⁺ mới mở ồ ạt, sinh xung có biên độ luôn như nhau. Dưới ngưỡng không có xung.', ['thrl', 'peak'], (c) => V(ap(c).fire ? 'có xung' : 'không có xung')),
    dv: ft('Cường độ kích thích', 'Mức màng bị đẩy lên so với nghỉ. Cần ≥ 15 mV (từ −70 lên −55) mới vượt ngưỡng; tăng thêm nữa không làm xung to hơn.', ['curve'], (c) => V(c.p.stim, 'mV')),
    stim: ft('Điều kiện phát xung', 'Xung chỉ phát sinh khi kích thích đủ làm màng khử cực tới ngưỡng. Đồ thị cho điện thế màng ở thời điểm con trỏ.', ['curve', 'cursor'], (c) => V(ap(c).v, 'mV')),
    speed: ft('Tốc độ dẫn truyền', 'Sợi có bao myelin dẫn xung "nhảy cóc" từ eo Ranvier này sang eo kia nên nhanh (khoảng 100 m/s) hơn sợi không bao (vài m/s).', [], (c) => V(c.p.myelin >= 1 ? '≈ 120' : '≈ 3–5', 'm/s')),
  },
  marks: {
    restl: () => [{k: 'curve', id: 'rest'}],
    thrl: () => [{k: 'curve', id: 'thr'}],
    peak: (c) => (ap(c).fire ? [{k: 'pt', x: ap(c).tp, y: ap(c).pk, label: `${nf(ap(c).pk)} mV`}] : [{k: 'curve', id: 'v'}]),
    curve: () => [{k: 'curve', id: 'v'}],
    cursor: (c) => [{k: 'vline', x: clamp(c.t, 0, 8)}, {k: 'pt', x: clamp(c.t, 0, 8), y: ap(c).v}],
  },
};

// ================================================================== Tăng trưởng quần thể
const pg = (c: FCtx) => {
  const {r, K, N0} = c.p;
  const x = clamp(c.t, 0, 40);
  return {x, j: N0 * Math.exp(r * x), s: K / (1 + ((K - N0) / N0) * Math.exp(-r * x)), tin: N0 >= K / 2 ? NaN : Math.log((K - N0) / N0) / r, rmax: (r * K) / 4};
};
SINH2_THEORIES.BIO_POPULATION_GROWTH = {
  intro: 'Đường đỏ đứt là tăng trưởng chữ J (không giới hạn), đường xanh là chữ S (có sức chứa K). Con trỏ chọn thế hệ t.',
  lines: [
    {title: 'Tăng trưởng không giới hạn (chữ J)', tex: `${t('J', `N(t) = ${t('N0', 'N_0')}\\,e^{${t('r', 'r')}t}`)}`},
    {title: 'Tăng trưởng logistic (chữ S)', tex: `${t('S', `N(t) = \\dfrac{${t('K', 'K')}}{1 + \\dfrac{K - N_0}{N_0}\\,e^{-rt}}`)}`},
    {title: 'Tốc độ tăng cực đại', tex: `${t('rmax', `\\left(\\dfrac{dN}{dt}\\right)_{max} = \\dfrac{rK}{4}\\;\\text{ tại } N = \\dfrac{K}{2}`)}`},
  ],
  terms: {
    N0: ft('Kích thước ban đầu N₀', 'Số cá thể lúc t = 0 (điểm xuất phát của cả hai đường). N₀ nhỏ thì giai đoạn đầu chậm.', ['start'], (c) => V(c.p.N0, 'cá thể')),
    r: ft('Tốc độ tăng trưởng r', 'Hiệu suất sinh sản trừ tử vong mỗi cá thể mỗi thế hệ; r lớn làm cả hai đường dốc hơn.', ['Jc'], (c) => V(c.p.r, '/thế hệ')),
    K: ft('Sức chứa môi trường K', 'Số cá thể tối đa mà nguồn sống, nơi ở của môi trường nuôi được lâu dài (đường ngang xám). Quần thể chữ S tiệm cận K.', ['Kl'], (c) => V(c.p.K, 'cá thể')),
    J: ft('Tăng trưởng chữ J', 'Khi nguồn sống vô hạn, quần thể tăng theo hàm mũ; ngoài thực tế chỉ xảy ra trong thời gian ngắn (loài du nhập, vi khuẩn mới cấy).', ['Jc'], (c) => V(pg(c).j, 'cá thể')),
    S: ft('Tăng trưởng chữ S', 'Nguồn sống hạn chế làm tỉ lệ sinh giảm, tử vong tăng khi quần thể đông: đường cong tăng nhanh, chậm lại rồi dừng quanh K.', ['Sc'], (c) => V(pg(c).s, 'cá thể')),
    rmax: ft('Tốc độ tăng cực đại', 'Quần thể logistic tăng nhanh nhất tại N = K/2 (điểm uốn của đường chữ S), bằng rK/4 cá thể mỗi thế hệ; sau đó chậm dần.', ['infl'], (c) => V(pg(c).rmax, 'cá thể/thế hệ')),
  },
  marks: {
    start: (c) => [{k: 'pt', x: 0, y: c.p.N0, label: `N₀ = ${nf(c.p.N0)}`}],
    Jc: (c) => [{k: 'curve', id: 'j'}, {k: 'vline', x: pg(c).x}, {k: 'pt', x: pg(c).x, y: Math.min(pg(c).j, 1.25 * c.p.K)}],
    Sc: (c) => [{k: 'curve', id: 's'}, {k: 'vline', x: pg(c).x}, {k: 'pt', x: pg(c).x, y: pg(c).s}],
    Kl: () => [{k: 'curve', id: 'k'}],
    infl: (c) => (Number.isFinite(pg(c).tin) && pg(c).tin <= 40 ? [{k: 'pt', x: pg(c).tin, y: c.p.K / 2, label: 'N = K/2'}] : [{k: 'hline', y: c.p.K / 2, label: 'K/2'}]),
  },
};

// ================================================================== Auxin
const ax = (c: FCtx) => {
  const x = clamp(c.t, -12, -1);
  return {x, root: auxinResponse(x, OPT_AUXIN.root), bud: auxinResponse(x, OPT_AUXIN.bud), stem: auxinResponse(x, OPT_AUXIN.stem)};
};
SINH2_THEORIES.BIO_PLANT_GROWTH = {
  intro: 'Trục ngang là lg nồng độ auxin (−10 nghĩa là 10⁻¹⁰ mol/L). Đường cong minh họa định tính: nồng độ thấp kích thích, quá cao thì ức chế. Con trỏ chọn nồng độ.',
  lines: [
    {title: 'Thang lôgarit', tex: `${t('lg', `x = \\lg\\,[\\text{auxin}]`)}`},
    {title: 'Nồng độ cực thuận của từng cơ quan', tex: `${t('root', `x_{rễ} = -10`)}\\;<\\; ${t('bud', `x_{chồi} = -8`)}\\;<\\; ${t('stem', `x_{thân} = -5`)}`},
    {title: 'Tác dụng hai mặt', tex: `${t('dual', `\\text{thấp: kích thích};\\;\\; \\text{cao: ức chế}`)}`},
  ],
  terms: {
    lg: ft('Nồng độ theo thang lôgarit', 'Nồng độ hormone trải trên nhiều bậc 10, nên đồ thị dùng lg: mỗi đơn vị trên trục ngang là gấp 10 lần nồng độ. Giá trị tại con trỏ đọc ra mức sinh trưởng của ba cơ quan.', ['cursor'], (c) => V(`${nf(ax(c).root)} ; ${nf(ax(c).bud)} ; ${nf(ax(c).stem)}`, '%', 'rễ ; chồi ; thân')),
    root: ft('Cực thuận của rễ', 'Rễ rất nhạy: nồng độ auxin rất thấp (cỡ 10⁻¹⁰ mol/L) đã kích thích tối đa; nồng độ tốt cho thân lại ức chế rễ.', ['proot'], () => V(OPT_AUXIN.root, 'lg mol/L')),
    bud: ft('Cực thuận của chồi', 'Chồi cần nồng độ trung bình (cỡ 10⁻⁸ mol/L), cao hơn rễ nhưng thấp hơn thân.', ['pbud'], () => V(OPT_AUXIN.bud, 'lg mol/L')),
    stem: ft('Cực thuận của thân', 'Thân chịu được nồng độ cao nhất (cỡ 10⁻⁵ mol/L) mới kích thích dãn dài tối đa.', ['pstem'], () => V(OPT_AUXIN.stem, 'lg mol/L')),
    dual: ft('Tác dụng hai mặt', 'Cùng một hormone, cùng một cơ quan: nồng độ thích hợp thì đường cong đi lên (kích thích), vượt quá cực thuận thì đi xuống dưới đường đối chứng (ức chế sinh trưởng).', ['inhib'], (c) => V(ax(c).stem >= 0 ? 'kích thích (thân)' : 'ức chế (thân)')),
  },
  marks: {
    cursor: (c) => [{k: 'vline', x: ax(c).x}, {k: 'pt', x: ax(c).x, y: clamp(ax(c).root, -110, 110)}, {k: 'pt', x: ax(c).x, y: clamp(ax(c).bud, -110, 110)}, {k: 'pt', x: ax(c).x, y: clamp(ax(c).stem, -110, 110)}],
    proot: () => [{k: 'curve', id: 'root'}, {k: 'pt', x: OPT_AUXIN.root, y: auxinResponse(OPT_AUXIN.root, OPT_AUXIN.root), label: '10⁻¹⁰'}],
    pbud: () => [{k: 'curve', id: 'bud'}, {k: 'pt', x: OPT_AUXIN.bud, y: auxinResponse(OPT_AUXIN.bud, OPT_AUXIN.bud), label: '10⁻⁸'}],
    pstem: () => [{k: 'curve', id: 'stem'}, {k: 'pt', x: OPT_AUXIN.stem, y: auxinResponse(OPT_AUXIN.stem, OPT_AUXIN.stem), label: '10⁻⁵'}],
    inhib: () => [{k: 'curve', id: 'zero'}, {k: 'band', y0: -110, y1: 0, label: 'ức chế'}],
  },
};

// ================================================================== Chu kì kinh nguyệt
const mc = (c: FCtx) => {
  const L = c.p.len;
  const ov = ovulationDay(L);
  const d = clamp(c.t, 0, L);
  return {L, ov, d, fsh: fsh(d, L), lh: lh(d, L), est: estrogen(d, L), pro: progesterone(d, L)};
};
SINH2_THEORIES.BIO_HUMAN_REPRODUCTION = {
  intro: 'Bốn đường là nồng độ FSH, LH, estrogen, progesterone trong chu kì; con trỏ chọn ngày để đọc nồng độ từng hormone.',
  lines: [
    {title: 'Ngày rụng trứng', tex: `${t('ov', `n_{rụng} = ${t('L', 'L')} - 14`)}`},
    {title: 'Hai pha của chu kì', tex: `${t('foll', `\\text{pha nang: ngày } 1 \\to n_{rụng}`)}\\;;\\quad ${t('lut', `\\text{pha hoàng thể: } n_{rụng} \\to L \\;(\\approx 14\\text{ ngày})`)}`},
    {title: 'Điều hòa bằng hormone', tex: `${t('lh', `\\text{LH tăng vọt}`)}\\;\\Rightarrow\\; \\text{rụng trứng};\\quad ${t('pro', `\\text{progesterone}`)}\\;\\Rightarrow\\; \\text{giữ niêm mạc tử cung}`},
  ],
  terms: {
    L: ft('Độ dài chu kì L', 'Số ngày từ ngày đầu kì kinh này tới ngày đầu kì kinh sau (thường 24–35 ngày, trung bình 28). Chu kì dài hay ngắn chủ yếu do pha nang thay đổi.', ['ovline'], (c) => V(mc(c).L, 'ngày')),
    ov: ft('Ngày rụng trứng', 'Trứng rụng khoảng 14 ngày trước kì kinh sau, tức ngày L − 14 (14 ngày là độ dài tương đối cố định của pha hoàng thể). Chu kì 28 ngày thì rụng trứng ngày 14.', ['ovline'], (c) => V(mc(c).ov, 'ngày')),
    foll: ft('Pha nang', 'Từ đầu chu kì tới lúc rụng trứng: FSH kích thích nang trứng lớn lên, nang tiết estrogen làm lớp niêm mạc tử cung dày lên.', ['band1'], (c) => V(mc(c).ov, 'ngày')),
    lut: ft('Pha hoàng thể', 'Sau rụng trứng, nang trứng thành thể vàng tiết progesterone (và estrogen) giữ niêm mạc để chuẩn bị làm tổ; không thụ tinh thì thể vàng thoái hóa, hormone giảm và niêm mạc bong ra.', ['band2'], (c) => V(mc(c).L - mc(c).ov, 'ngày')),
    lh: ft('Hormone LH', 'Estrogen đạt ngưỡng cao gây phản hồi dương làm tuyến yên tiết LH tăng vọt; đỉnh LH gây rụng trứng.', ['lhc'], (c) => V(mc(c).lh, undefined, 'nồng độ tương đối tại ngày con trỏ')),
    pro: ft('Progesterone', 'Tiết nhiều từ thể vàng, đạt đỉnh khoảng một tuần sau rụng trứng; ức chế tuyến yên tiết FSH, LH (không rụng trứng thêm) và duy trì niêm mạc.', ['proc'], (c) => V(mc(c).pro, undefined, 'nồng độ tương đối tại ngày con trỏ')),
  },
  marks: {
    ovline: (c) => [{k: 'vline', x: mc(c).ov, label: `ngày ${mc(c).ov}`}],
    band1: (c) => [{k: 'band', x0: 0, x1: mc(c).ov, label: 'pha nang'}],
    band2: (c) => [{k: 'band', x0: mc(c).ov, x1: mc(c).L, label: 'pha hoàng thể'}],
    lhc: (c) => [{k: 'curve', id: 'lh'}, {k: 'pt', x: mc(c).ov, y: lh(mc(c).ov, mc(c).L), label: 'đỉnh LH'}, {k: 'pt', x: mc(c).d, y: mc(c).lh}],
    proc: (c) => [{k: 'curve', id: 'pro'}, {k: 'pt', x: mc(c).ov + 7, y: progesterone(mc(c).ov + 7, mc(c).L), label: 'đỉnh'}, {k: 'pt', x: mc(c).d, y: mc(c).pro}],
  },
};

// ================================================================== Vi khuẩn bốn pha
const mb = (c: FCtx) => {
  const mu = Math.LN2 / c.p.gen / Math.LN10;
  const tK = c.p.lag + (c.p.logK - 4) / mu;
  const endExp = Math.min(tK, c.p.td, 48);
  const x = clamp(c.t, 0, 48);
  return {mu, tK, endExp, x, lg: bacterialLog(x, c.p.lag, c.p.gen, c.p.logK, c.p.td), ph: phaseOfGrowth(x, c.p.lag, c.p.gen, c.p.logK, c.p.td), div: (c.p.logK - 4) / Math.log10(2)};
};
SINH2_THEORIES.BIO_MICROBE_LAB = {
  intro: 'Đường cong là lg số tế bào theo thời gian nuôi cấy, chia bốn pha: tiềm phát, lũy thừa, cân bằng, suy vong. Con trỏ chọn giờ cần xét.',
  lines: [
    {title: 'Tăng trưởng ở pha lũy thừa', tex: `${t('N', `N = N_0\\,2^{\\,t/${t('g', 'g')}}`)}\\;\\Rightarrow\\; \\lg N = \\lg N_0 + \\dfrac{t - t_{tp}}{g}\\,\\lg 2`},
    {title: 'Bốn pha', tex: `${t('lag', `\\text{tiềm phát}`)}\\to ${t('exp', `\\text{lũy thừa}`)}\\to ${t('stat', `\\text{cân bằng}`)}\\to ${t('death', `\\text{suy vong}`)}`},
    {title: 'Số lần phân chia', tex: `${t('div', `n = \\log_2\\dfrac{N_{max}}{N_0}`)}`},
  ],
  terms: {
    g: ft('Thời gian thế hệ g', 'Thời gian để số tế bào tăng gấp đôi; g càng ngắn thì đoạn thẳng dốc của pha lũy thừa càng dốc (E. coli ở điều kiện tốt khoảng 20–30 phút).', ['expc'], (c) => V(c.p.gen, 'giờ')),
    N: ft('Số tế bào ở pha lũy thừa', 'Mỗi thế hệ số tế bào nhân đôi nên lg N tăng đều theo thời gian: đoạn thẳng trên đồ thị; tại con trỏ đọc lg số tế bào trên mL.', ['expc'], (c) => V(mb(c).lg, undefined, 'lg(tế bào/mL)')),
    lag: ft('Pha tiềm phát', 'Vi khuẩn mới cấy làm quen môi trường, tổng hợp enzyme nên chưa tăng số lượng: đoạn nằm ngang đầu tiên.', ['phase1'], (c) => V(c.p.lag, 'giờ')),
    exp: ft('Pha lũy thừa', 'Dinh dưỡng dồi dào, tế bào phân chia với tốc độ cực đại, lg N tăng tuyến tính.', ['phase2'], (c) => V(mb(c).endExp - c.p.lag, 'giờ')),
    stat: ft('Pha cân bằng', 'Chất dinh dưỡng cạn dần, chất thải tích lũy nên số tế bào sinh ra bằng số chết đi: đồ thị đi ngang ở mức sức chứa.', ['phase3'], (c) => V(Math.max(0, c.p.td - mb(c).tK), 'giờ')),
    death: ft('Pha suy vong', 'Số tế bào chết vượt số sinh ra do cạn dinh dưỡng và độc tố, đồ thị đi xuống.', ['phase4'], (c) => V(Math.max(0, 48 - c.p.td), 'giờ', 'tính đến giờ 48')),
    div: ft('Số lần phân chia', 'Từ 10⁴ đến sức chứa, số tế bào phải nhân đôi bấy nhiêu lần; mỗi lần là một thế hệ.', ['expc'], (c) => V(mb(c).div, 'lần')),
  },
  marks: {
    expc: (c) => [{k: 'curve', id: 'n'}, {k: 'vline', x: mb(c).x, label: mb(c).ph}, {k: 'pt', x: mb(c).x, y: mb(c).lg}],
    phase1: (c) => [{k: 'band', x0: 0, x1: Math.min(c.p.lag, 48), label: 'tiềm phát'}],
    phase2: (c) => [{k: 'band', x0: Math.min(c.p.lag, 48), x1: mb(c).endExp, label: 'lũy thừa'}],
    phase3: (c) => [{k: 'band', x0: mb(c).endExp, x1: Math.max(mb(c).endExp, Math.min(c.p.td, 48)), label: 'cân bằng'}],
    phase4: (c) => [{k: 'band', x0: Math.min(c.p.td, 48), x1: 48, label: 'suy vong'}],
  },
};

// ================================================================== Dinh dưỡng khoáng
const mn = (c: FCtx) => {
  const best = bestDose(c.p.km, c.p.kt);
  const x = clamp(c.t, 0, 300);
  return {best, x, y: yieldResponse(x, c.p.km, c.p.kt), y2: yieldResponse(2 * best, c.p.km, c.p.kt)};
};
SINH2_THEORIES.BIO_MINERAL_NUTRITION = {
  intro: 'Đường xanh là năng suất tương đối theo liều phân bón (100 % là năng suất cao nhất của chính cây đó). Mô hình định tính: thiếu thì bón tăng năng suất, thừa thì độc. Con trỏ chọn liều.',
  lines: [
    {title: 'Thiếu khoáng', tex: `${t('def', `d < d_{opt}:\\;\\; \\text{năng suất tăng theo liều}`)}`},
    {title: 'Liều tối ưu', tex: `${t('opt', `d_{opt}:\\;\\; Y = Y_{max}`)}`},
    {title: 'Thừa khoáng (độc)', tex: `${t('tox', `d > d_{opt}:\\;\\; \\text{năng suất giảm, ô nhiễm}`)}`},
    {title: 'Nhu cầu và ngưỡng độc', tex: `${t('km', 'K_m')}\\;(\\text{liều cho nửa năng suất}),\\qquad ${t('kt', 'K_t')}\\;(\\text{ngưỡng độc})`},
  ],
  terms: {
    def: ft('Vùng thiếu khoáng', 'Cây thiếu nguyên tố khoáng nên sinh trưởng kém; bón thêm làm năng suất tăng rất nhanh (đoạn dốc bên trái đỉnh).', ['bdef'], (c) => V(mn(c).y, '%', 'năng suất tại liều con trỏ')),
    opt: ft('Liều tối ưu', 'Liều cho năng suất cao nhất (đỉnh đường cong). Bón đủ và cân đối với nhu cầu của cây, không phải càng nhiều càng tốt.', ['peak'], (c) => V(mn(c).best, 'kg/ha')),
    tox: ft('Vùng thừa khoáng', 'Bón quá liều gây độc cho cây, mất cân bằng dinh dưỡng, hại đất và nguồn nước (phú dưỡng); năng suất giảm trở lại. Số bên cạnh là năng suất khi bón gấp đôi liều tối ưu.', ['btox'], (c) => V(mn(c).y2, '%', 'khi bón gấp đôi liều tối ưu')),
    km: ft('Nhu cầu khoáng Kₘ', 'Liều tại đó đạt nửa mức cực đại của đoạn tăng; Kₘ nhỏ nghĩa là cây có nhu cầu thấp, nhanh chóng đủ khoáng (so với đường xám đứt).', ['curve'], (c) => V(c.p.km, 'kg/ha')),
    kt: ft('Ngưỡng độc Kₜ', 'Liều mà từ đó tác dụng độc làm năng suất giảm rõ rệt; Kₜ lớn thì cây chịu được liều cao hơn.', ['btox'], (c) => V(c.p.kt, 'kg/ha')),
  },
  marks: {
    curve: (c) => [{k: 'curve', id: 'y'}, {k: 'curve', id: 'ref'}, {k: 'vline', x: mn(c).x}, {k: 'pt', x: mn(c).x, y: mn(c).y}],
    bdef: (c) => [{k: 'band', x0: 0, x1: mn(c).best, label: 'thiếu'}],
    btox: (c) => [{k: 'band', x0: mn(c).best, x1: 300, label: 'thừa'}, {k: 'pt', x: Math.min(300, 2 * mn(c).best), y: mn(c).y2}],
    peak: (c) => [{k: 'pt', x: mn(c).best, y: 100, label: `${nf(mn(c).best)} kg/ha`}],
  },
};

// ================================================================== Hô hấp thực vật
const pr = (c: FCtx) => {
  let best = 0;
  let bx = 0;
  for (let x = 0; x <= 50; x += 0.5) {
    const v = respiration(x, c.p.q10, c.p.w);
    if (v > best) [best, bx] = [v, x];
  }
  const x = clamp(c.t, 0, 50);
  return {best, bx, x, v: respiration(x, c.p.q10, c.p.w), ratio: respiration(30, c.p.q10, c.p.w) / respiration(20, c.p.q10, c.p.w)};
};
SINH2_THEORIES.BIO_PLANT_RESPIRATION = {
  intro: 'Đường cam là cường độ hô hấp theo nhiệt độ, đường xám đứt là hạt khô. Con trỏ chọn nhiệt độ cần xét.',
  lines: [
    {title: 'Ảnh hưởng của nhiệt độ (hệ số Q₁₀)', tex: `${t('q10', `R(t + 10) = ${t('Q', 'Q_{10}')}\\,R(t)`)}`},
    {title: 'Ảnh hưởng của nước', tex: `${t('w', `R \\propto \\text{độ ẩm hạt}`)}`},
    {title: 'Phương trình hô hấp hiếu khí', tex: `${t('eq', `C_6H_{12}O_6 + 6O_2 \\to 6CO_2 + 6H_2O + \\text{năng lượng}`)}`},
  ],
  terms: {
    Q: ft('Hệ số nhiệt độ Q₁₀', 'Số lần cường độ hô hấp tăng khi nhiệt độ tăng thêm 10 °C (thường khoảng 2). Do enzyme hô hấp hoạt động mạnh hơn khi ấm hơn, tới khi bị biến tính ở nhiệt độ cao (đường cong gập xuống).', ['rc'], (c) => V(pr(c).ratio, 'lần', 'R(30 °C)/R(20 °C)')),
    q10: ft('Cường độ hô hấp theo nhiệt độ', 'Nhiệt độ tăng thì hô hấp tăng theo hàm mũ cho đến nhiệt độ tối ưu rồi giảm vì enzyme biến tính; giá trị tại con trỏ được ghi bên cạnh.', ['rc', 'peak'], (c) => V(pr(c).v, undefined, 'tương đối')),
    w: ft('Độ ẩm của hạt', 'Nước là môi trường của phản ứng hô hấp; hạt khô (đường xám đứt) hô hấp rất yếu nên bảo quản được lâu, hạt ẩm hô hấp mạnh dễ nóng và mốc.', ['dry'], (c) => V(c.p.w)),
    eq: ft('Phương trình hô hấp', 'Glucose bị oxy hóa hoàn toàn tạo CO₂, H₂O và năng lượng (một phần thành ATP, một phần thành nhiệt). Hô hấp mạnh làm hạt nóng lên và hao chất hữu cơ.', [], () => V('1 glucose → 6 CO₂')),
  },
  marks: {
    rc: (c) => [{k: 'curve', id: 'r'}, {k: 'vline', x: pr(c).x}, {k: 'pt', x: pr(c).x, y: clamp(pr(c).v, 0, 260)}],
    peak: (c) => [{k: 'pt', x: pr(c).bx, y: clamp(pr(c).best, 0, 260), label: `${nf(pr(c).bx)} °C`}],
    dry: () => [{k: 'curve', id: 'dry'}],
  },
};

// ================================================================== Phản xạ có điều kiện
const ab = (c: FCtx) => {
  const x = clamp(c.t, 0, 40);
  return {x, v: conditioning(x, c.p.alpha, c.p.ext), n90: Math.ceil(Math.log(0.1) / -c.p.alpha)};
};
SINH2_THEORIES.BIO_ANIMAL_BEHAVIOR = {
  intro: 'Đường xanh là mức tiết nước bọt khi chỉ có chuông, theo số lần ghép chuông với thức ăn. Con trỏ chọn số lần.',
  lines: [
    {title: 'Hình thành phản xạ', tex: `${t('learn', `R(n) = 100\\,\\big(1 - e^{-${t('alpha', '\\alpha')}n}\\big)\\ \\%`)}`},
    {title: 'Số lần ghép để đạt 90 %', tex: `${t('n90', `n_{90} = \\dfrac{\\ln 10}{\\alpha}`)}`},
    {title: 'Tắt dần khi bỏ củng cố', tex: `${t('ext', `R(n) \\downarrow \\text{ khi } n > n_{bỏ}`)}`},
  ],
  terms: {
    alpha: ft('Tốc độ học α', 'Hệ số cho biết con vật học nhanh hay chậm: α lớn thì đường cong đi lên dốc hơn, cần ít lần ghép hơn.', ['lc'], (c) => V(c.p.alpha)),
    learn: ft('Hình thành phản xạ có điều kiện', 'Ghép nhiều lần kích thích có điều kiện (chuông) với kích thích không điều kiện (thức ăn) tạo liên hệ thần kinh tạm thời, phản ứng tăng nhanh lúc đầu rồi dần bão hòa.', ['lc'], (c) => V(ab(c).v, '%', 'tại số lần con trỏ')),
    n90: ft('Số lần để đạt 90 %', 'Giải 100(1 − e^(−αn)) = 90 nên n = ln10/α; α nhỏ thì phải ghép nhiều lần mới đạt mốc 90 % (đường đứt ngang).', ['p90'], (c) => V(ab(c).n90, 'lần')),
    ext: ft('Phản xạ tắt dần', 'Nếu chỉ rung chuông mà không cho thức ăn (bỏ củng cố) thì liên hệ thần kinh tạm thời bị ức chế nên phản ứng giảm dần; vẫn có thể khôi phục khi ghép lại.', ['extline'], (c) => V(c.p.ext, 'lần', 'bỏ củng cố từ lần')),
  },
  marks: {
    lc: (c) => [{k: 'curve', id: 'resp'}, {k: 'vline', x: ab(c).x}, {k: 'pt', x: ab(c).x, y: ab(c).v}],
    p90: (c) => [{k: 'curve', id: 'reward'}, {k: 'pt', x: Math.min(ab(c).n90, 40), y: 90, label: `${ab(c).n90} lần`}],
    extline: (c) => [{k: 'vline', x: c.p.ext, label: 'bỏ củng cố'}],
  },
};

// ================================================================== Mức phản ứng
const rn = (c: FCtx) => {
  const x = clamp(c.t, 0, 40);
  return {x, him: norm.himalaya(x, c.p.tc), wide: norm.wide(x), narrow: norm.narrow(x)};
};
SINH2_THEORIES.BIO_REACTION_NORM = {
  intro: 'Mỗi đường là mức phản ứng của một kiểu gene: kiểu hình (0–100) theo nhiệt độ môi trường. Con trỏ chọn nhiệt độ.',
  lines: [
    {title: 'Kiểu hình', tex: `${t('kh', `\\text{Kiểu hình} = \\text{kiểu gene} + \\text{môi trường}`)}`},
    {title: 'Mức phản ứng', tex: `${t('norm', `\\text{mức phản ứng} = \\text{khoảng biến thiên của kiểu hình}`)}`},
    {title: 'Thỏ Himalaya', tex: `${t('him', `T < T_c:\\;\\text{lông đen}\\;;\\quad T > T_c:\\;\\text{lông trắng}`)}`},
  ],
  terms: {
    kh: ft('Kiểu hình = kiểu gene + môi trường', 'Kiểu gene chỉ quy định khả năng phản ứng; biểu hiện thực tế còn do điều kiện môi trường. Cùng kiểu gene, ở nhiệt độ khác nhau cho kiểu hình khác nhau (con trỏ đọc ba kiểu gene).', ['cursor'], (c) => V(`${nf(rn(c).him)} ; ${nf(rn(c).wide)} ; ${nf(rn(c).narrow)}`, undefined, 'Himalaya ; rộng ; hẹp')),
    norm: ft('Mức phản ứng', 'Giới hạn thay đổi của kiểu hình của một kiểu gene trước các môi trường khác nhau; do kiểu gene quy định và di truyền được. Đường dốc (rộng) thay đổi nhiều, đường gần nằm ngang (hẹp) thay đổi ít.', ['wide', 'narrow']),
    him: ft('Thỏ Himalaya', 'Gene tạo sắc tố chỉ hoạt động ở nhiệt độ thấp: chóp tai, đuôi, chân (lạnh) lông đen, thân (ấm) lông trắng. Đường đen giảm mạnh quanh nhiệt độ chuyển màu T_c.', ['himc'], (c) => V(c.p.tc, '°C', 'nhiệt độ chuyển màu')),
  },
  marks: {
    cursor: (c) => [{k: 'vline', x: rn(c).x}, {k: 'pt', x: rn(c).x, y: rn(c).him}, {k: 'pt', x: rn(c).x, y: clamp(rn(c).wide, 0, 105)}, {k: 'pt', x: rn(c).x, y: rn(c).narrow}],
    wide: () => [{k: 'curve', id: 'wide'}],
    narrow: () => [{k: 'curve', id: 'narrow'}],
    himc: (c) => [{k: 'curve', id: 'him'}, {k: 'pt', x: c.p.tc, y: 50, label: `${nf(c.p.tc)} °C`}],
  },
};
