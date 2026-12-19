import {PRESETS} from '../presets';
import {simulateGlucose} from '../presets/feedback';
import {simulateOsmolality, simulatePressure} from '../presets/sinhFeedback';
import {MENDEL_THEORY} from '../presets/sinh2Misc';
import {bayes, sumProb} from '../presets/toanTrial';
import type {FeedbackData} from '../presets/types';
import {ft, nf, t, V} from './dsl';
import type {ChartMark, FCtx, Theory, TrialMark} from './types';

/** Công thức Sinh 1: hệ điều hòa ngược (FEEDBACK_SYSTEM) và các thí nghiệm lặp (TRIAL_LAB). */
export const SINH1_THEORIES: Record<string, Theory<ChartMark[]> | Theory<TrialMark[]>> = {};

// ================================================================== Điều hòa ngược: dùng chung cho 3 mô hình
const SIM: Record<string, (p: Record<string, number>, on: Record<string, boolean>) => number[]> = {
  BIO_FEEDBACK_LOOP: simulateGlucose,
  BIO_OSMOREGULATION_ADH: simulateOsmolality,
  BIO_BLOOD_PRESSURE_REFLEX: simulatePressure,
};
const fb = (id: string, c: FCtx) => {
  const d = PRESETS[id].data as FeedbackData;
  const on = Object.fromEntries(d.toggles.map((q) => [q.key, c.s[q.key] === '1']));
  const series = SIM[id](c.p, on);
  const x0 = d.variable.setpoint;
  let imax = 0;
  series.forEach((v, i) => {
    if (i * d.dt >= d.eventAt && Math.abs(v - x0) > Math.abs(series[imax] - x0)) imax = i;
  });
  if (series.every((_, i) => i * d.dt < d.eventAt)) imax = 0;
  const [lo, hi] = d.variable.band;
  let irec = -1;
  for (let i = imax; i < series.length; i++) if (series[i] >= lo && series[i] <= hi) { irec = i; break; }
  const tp = imax * d.dt;
  const tr = irec < 0 ? Infinity : irec * d.dt;
  return {d, series, x0, tp, xp: series[imax], dev: Math.abs(series[imax] - x0), tr, lo, hi, u: d.variable.unit, tu: d.timeUnit};
};
const feedbackTheory = (id: string, name: string): Theory<ChartMark[]> => ({
  intro: `Đồ thị ${name} theo thời gian. Vùng xanh là khoảng bình thường, đường nét đứt là điểm đặt; con trỏ là thời điểm đang xét.`,
  lines: [
    {title: 'Điểm đặt và sai lệch', tex: `${t('dev', `\\Delta X_{max} = |${t('Xp', 'X_{max}')} - ${t('X0', 'X_0')}|`)}`},
    {title: 'Thời gian phục hồi', tex: `${t('trec', `t_{ph} = ${t('tr', 't_{về}')} - ${t('tp', 't_{đỉnh}')}`)}`},
    {title: 'Điều hòa ngược âm', tex: `${t('neg', `X > X_0 \\Rightarrow X\\text{ giảm}\;;\\qquad X < X_0 \\Rightarrow X\\text{ tăng}`)}`},
  ],
  terms: {
    X0: ft('Điểm đặt X₀', 'Giá trị mà cơ thể "muốn giữ" (đường nét đứt); vùng xanh quanh nó là khoảng bình thường. Cân bằng nội môi là cân bằng động quanh giá trị này, không phải đứng yên.', ['setpoint'], (c) => V(fb(id, c).x0, fb(id, c).u)),
    Xp: ft('Giá trị lệch xa nhất X_max', 'Giá trị xa điểm đặt nhất sau khi có tác động ở thời điểm sự kiện. Điều hòa ngược mạnh làm đỉnh thấp và hẹp; tắt điều hòa ngược thì đỉnh cao và kéo dài.', ['peak'], (c) => V(fb(id, c).xp, fb(id, c).u)),
    dev: ft('Độ lệch lớn nhất ΔX_max', 'Khoảng cách từ đỉnh tới điểm đặt (đoạn thẳng đứng trên hình); đo mức "chấn động" mà hệ phải chịu.', ['span'], (c) => V(fb(id, c).dev, fb(id, c).u)),
    tp: ft('Thời điểm đạt đỉnh', 'Thời điểm giá trị lệch xa nhất; sau đó cơ chế điều hòa kéo giá trị quay về.', ['peakline'], (c) => V(fb(id, c).tp, fb(id, c).tu)),
    tr: ft('Thời điểm trở về bình thường', 'Lần đầu tiên sau đỉnh giá trị vào lại vùng xanh. Nếu đồ thị chưa vào lại vùng xanh trong thời gian mô phỏng thì hệ chưa phục hồi.', ['recline'], (c) => V(Number.isFinite(fb(id, c).tr) ? fb(id, c).tr : 'chưa về', Number.isFinite(fb(id, c).tr) ? fb(id, c).tu : undefined)),
    trec: ft('Thời gian phục hồi t_ph', 'Khoảng thời gian từ lúc đạt đỉnh tới lúc trở về vùng bình thường; ngắn khi điều hòa ngược hoạt động tốt.', ['rec'], (c) => V(Number.isFinite(fb(id, c).tr) ? fb(id, c).tr - fb(id, c).tp : 'chưa về', Number.isFinite(fb(id, c).tr) ? fb(id, c).tu : undefined)),
    neg: ft('Điều hòa ngược âm', 'Kết quả của phản ứng đi ngược chiều với biến đổi ban đầu nên đưa giá trị về điểm đặt (nhánh đi xuống sau đỉnh khi X > X₀, đi lên khi X < X₀). Điều hòa ngược dương thì ngược lại, làm sai lệch lớn thêm.', ['rec', 'curve']),
  },
  marks: {
    curve: () => [{k: 'curve', id: 's'}],
    setpoint: (c) => [{k: 'hline', y: fb(id, c).x0, label: `X₀ = ${nf(fb(id, c).x0)}`}, {k: 'band', y0: fb(id, c).lo, y1: fb(id, c).hi}],
    peak: (c) => [{k: 'pt', x: fb(id, c).tp, y: fb(id, c).xp, label: `${nf(fb(id, c).xp)} ${fb(id, c).u}`}],
    span: (c) => [{k: 'seg', x0: fb(id, c).tp, y0: fb(id, c).x0, x1: fb(id, c).tp, y1: fb(id, c).xp, label: `ΔX = ${nf(fb(id, c).dev)}`, arrow: true}],
    peakline: (c) => [{k: 'vline', x: fb(id, c).tp, label: `t = ${nf(fb(id, c).tp)}`}],
    recline: (c) => [{k: 'vline', x: Number.isFinite(fb(id, c).tr) ? fb(id, c).tr : fb(id, c).d.tMax, label: Number.isFinite(fb(id, c).tr) ? `t = ${nf(fb(id, c).tr)}` : 'chưa về'}],
    rec: (c) => {
      const q = fb(id, c);
      return Number.isFinite(q.tr) ? [{k: 'seg', x0: q.tp, y0: q.x0, x1: q.tr, y1: q.x0, label: `${nf(q.tr - q.tp)} ${q.tu}`, arrow: true}] : [{k: 'seg', x0: q.tp, y0: q.x0, x1: q.d.tMax, y1: q.x0, label: 'chưa về', dash: true}];
    },
  },
});
SINH1_THEORIES.BIO_FEEDBACK_LOOP = feedbackTheory('BIO_FEEDBACK_LOOP', 'glucose máu');
SINH1_THEORIES.BIO_OSMOREGULATION_ADH = feedbackTheory('BIO_OSMOREGULATION_ADH', 'áp suất thẩm thấu của máu');
SINH1_THEORIES.BIO_BLOOD_PRESSURE_REFLEX = feedbackTheory('BIO_BLOOD_PRESSURE_REFLEX', 'huyết áp tâm thu');

// ================================================================== Thí nghiệm lặp (TRIAL_LAB)
const bars = (n: number, k: 'bar' | 'theory' | 'freq'): TrialMark[] => Array.from({length: n}, (_, i) => ({k, i}) as TrialMark);
const nOut = (c: FCtx) => {
  switch (c.s.exp) {
    case 'die': return 6;
    case 'sum': return 11;
    default: return 2;
  }
};
const pr = (c: FCtx): number => {
  switch (c.s.exp) {
    case 'die': return 1 / 6;
    case 'sum': return sumProb(7);
    case 'monty': return c.s.strategy === 'switch' ? 2 / 3 : 1 / 3;
    case 'bayes': return bayes(c.p.prev, c.p.sens, c.p.spec);
    default: return c.p.p;
  }
};
const se = (c: FCtx) => Math.sqrt((pr(c) * (1 - pr(c))) / Math.max(1, c.t));
SINH1_THEORIES.MATH_PROBABILITY_LAB = {
  intro: 'Mỗi thanh là tần suất đã đếm được của một kết quả, vạch đen là xác suất lí thuyết. Bấm thêm lần thử để thấy tần suất tiến lại gần xác suất.',
  lines: [
    {title: 'Tần suất', tex: `${t('f', `f_i = \\dfrac{${t('k', 'k_i')}}{${t('N', 'N')}}`)}`},
    {title: 'Xác suất lí thuyết (các kết quả đồng khả năng)', tex: `${t('P', `P(A) = \\dfrac{n(A)}{n(\\Omega)}`)}`, when: (c) => ['coin', 'die', 'sum', 'urn'].includes(c.s.exp)},
    {title: 'Luật số lớn: độ lệch cỡ', tex: `${t('lln', `|f - P| \\approx \\sqrt{\\dfrac{P(1-P)}{N}}`)}`},
    {title: 'Tổng hai xúc xắc', tex: `${t('s7', `P(S = s) = \\dfrac{6 - |s - 7|}{36}`)}`, when: (c) => c.s.exp === 'sum'},
    {title: 'Monty Hall', tex: `${t('mh', `P(\\text{thắng khi đổi cửa}) = \\tfrac23\;;\\quad P(\\text{giữ nguyên}) = \\tfrac13`)}`, when: (c) => c.s.exp === 'monty'},
    {title: 'Công thức Bayes', tex: `${t('by', `P(B\\,|\\,+) = \\dfrac{p\\,s_e}{p\\,s_e + (1-p)(1-s_p)}`)}`, when: (c) => c.s.exp === 'bayes'},
  ],
  terms: {
    k: ft('Số lần xuất hiện kᵢ', 'Số lần kết quả đang xét thực sự xảy ra trong N lần thử; độ dài thanh màu tỉ lệ với k/N.', ['bars']),
    N: ft('Số lần thử N', 'Tổng số lần thử đã thực hiện (nút "thử"). N càng lớn thì tần suất càng gần xác suất.', ['bars'], (c) => V(c.t)),
    f: ft('Tần suất fᵢ', 'Tỉ số giữa số lần xảy ra và tổng số lần thử, đo được từ thí nghiệm: thanh màu. Ít lần thử thì f dao động nhiều; lệch khỏi xác suất là bình thường, không phải sai.', ['bars']),
    P: ft('Xác suất P(A)', 'Tỉ số giữa số kết quả thuận lợi và tổng số kết quả đồng khả năng. Vạch đen trên mỗi thanh.', ['theory'], (c) => V(100 * pr(c), '%')),
    lln: ft('Luật số lớn', 'Khi N tăng, tần suất tiến dần tới xác suất; độ lệch điển hình giảm cỡ 1/√N: muốn độ lệch nhỏ đi 10 lần cần nhiều hơn 100 lần số lần thử.', ['bars', 'theory'], (c) => V(100 * se(c), '%', 'cỡ độ lệch')),
    s7: ft('Phân phối tổng hai xúc xắc', 'Có 36 cặp, trong đó tổng 7 có 6 cặp nên khả năng cao nhất 6/36; tổng 2 và 12 chỉ 1/36. Do đó thanh giữa luôn cao nhất.', ['theory'], (c) => V(100 * sumProb(7), '%', 'tổng 7')),
    mh: ft('Monty Hall', 'Lúc đầu chọn đúng cửa xe với xác suất 1/3. Chủ trò mở một cửa dê (có thông tin), nên giữ nguyên vẫn chỉ 1/3, còn đổi cửa thắng khi lúc đầu chọn sai: 2/3.', ['theory'], (c) => V(100 * pr(c), '%')),
    by: ft('Xác suất bị bệnh khi dương tính', 'Bệnh hiếm (p nhỏ) nên số người khỏe nhưng dương tính giả có thể nhiều hơn số người bệnh thật: P(bệnh | dương tính) có thể rất nhỏ dù xét nghiệm "chính xác".', ['theory'], (c) => V(100 * bayes(c.p.prev, c.p.sens, c.p.spec), '%')),
  },
  marks: {
    bars: (c) => [...bars(nOut(c), 'bar'), ...bars(nOut(c), 'freq')],
    theory: (c) => bars(nOut(c), 'theory'),
  },
};

const mend = (c: FCtx) => MENDEL_THEORY[c.s.cross] ?? MENDEL_THEORY.dihybrid;
const nM = (c: FCtx) => mend(c).labels.length;
SINH1_THEORIES.BIO_MENDEL_EXTENDED = {
  intro: 'Chọn phép lai ở ô "Phép lai". Mỗi thanh là một kiểu hình của đời con; vạch đen là tỉ lệ lí thuyết do quy luật di truyền cho.',
  lines: [
    {title: 'Tần suất và xác suất', tex: `${t('f', 'f_i = \\dfrac{k_i}{N}')}\;\\to\; ${t('P', 'P_i')}\;\\text{ khi } N \\text{ lớn}`},
    {title: 'Trội không hoàn toàn', tex: `${t('inc', `Aa \\times Aa \\to 1\\,AA : 2\\,Aa : 1\\,aa`)}`, when: (c) => c.s.cross === 'incomplete'},
    {title: 'Đồng trội', tex: `${t('cod', `I^{A}I^{B} \\times ii \\to \\tfrac12\\,I^{A}i : \\tfrac12\\,I^{B}i`)}`, when: (c) => c.s.cross === 'codominance'},
    {title: 'Nhóm máu AB × AB', tex: `${t('abo', `I^{A}I^{B} \\times I^{A}I^{B} \\to \\tfrac14\\,I^{A}I^{A} : \\tfrac12\\,I^{A}I^{B} : \\tfrac14\\,I^{B}I^{B}`)}`, when: (c) => c.s.cross === 'abo'},
    {title: 'Phân li độc lập', tex: `${t('dih', `AaBb \\times AaBb \\to \\tfrac{9}{16} : \\tfrac{3}{16} : \\tfrac{3}{16} : \\tfrac{1}{16}`)}`, when: (c) => c.s.cross === 'dihybrid'},
    {title: 'Hoán vị gene (lai phân tích)', tex: `${t('par', `P_{bố\\ mẹ} = \\dfrac{1 - ${t('ff', 'f')}}{2}`)}\\qquad ${t('rec', `P_{tái\\ tổ\\ hợp} = \\dfrac{${t('ff', 'f')}}{2}`)}`, when: (c) => c.s.cross === 'linked'},
    {title: 'Di truyền liên kết giới tính', tex: `${t('xl', `X^{A}X^{a} \\times X^{A}Y \\to \\tfrac12 \\text{ gái bình thường}: \\tfrac14 \\text{ trai bình thường}: \\tfrac14 \\text{ trai bệnh}`)}`, when: (c) => c.s.cross === 'xlinked'},
  ],
  terms: {
    f: ft('Tần suất fᵢ', 'Tỉ lệ cá thể đời con mang kiểu hình i trong số N cá thể đã đếm (thanh màu). Số mẫu nhỏ thì lệch khỏi tỉ lệ lí thuyết là hoàn toàn bình thường: chỉ khi N đủ lớn mới thấy đúng 3 : 1, 9 : 3 : 3 : 1, ...', ['bars']),
    P: ft('Xác suất lí thuyết Pᵢ', 'Tỉ lệ kiểu hình suy ra từ quy luật di truyền, dựa trên tổ hợp ngẫu nhiên của giao tử (vạch đen).', ['theory']),
    inc: ft('Trội không hoàn toàn: 1 : 2 : 1', 'Kiểu hình của cơ thể dị hợp Aa nằm trung gian (hoa hồng) nên tỉ lệ kiểu hình giống tỉ lệ kiểu gene 1 : 2 : 1, khác với 3 : 1 của trội hoàn toàn.', ['theory']),
    cod: ft('Đồng trội', 'Hai alen cùng biểu hiện ở thể dị hợp (nhóm máu AB). Con của IᴬIᴮ × ii nhận Iᴬ hoặc Iᴮ từ bố/mẹ nên mỗi loại ½.', ['theory']),
    abo: ft('Nhóm máu AB × AB', 'Mỗi bên cho Iᴬ hoặc Iᴮ với xác suất ½, tổ hợp ngẫu nhiên: ¼ nhóm A, ½ nhóm AB, ¼ nhóm B.', ['theory']),
    dih: ft('Phân li độc lập 9 : 3 : 3 : 1', 'Hai cặp gene phân li độc lập nên xác suất là tích: (¾ trội : ¼ lặn) × (¾ : ¼) = 9/16 hai tính trội; 3/16 trội–lặn; 3/16 lặn–trội; 1/16 hai tính lặn.', ['theory']),
    ff: ft('Tần số hoán vị f', 'Tỉ lệ giao tử tái tổ hợp (do trao đổi chéo ở kì đầu giảm phân I); 0 ≤ f ≤ 0,5, f = 0,5 giống phân li độc lập, f = 0 là liên kết hoàn toàn.', ['recomb'], (c) => V(c.p.f)),
    par: ft('Kiểu hình giống bố mẹ (liên kết)', 'Mỗi loại giao tử liên kết (AB và ab) chiếm (1 − f)/2, nên hai kiểu hình giống bố mẹ chiếm nhiều hơn.', ['parental'], (c) => V(100 * (1 - c.p.f) / 2, '%', 'mỗi loại')),
    rec: ft('Kiểu hình tái tổ hợp', 'Mỗi loại giao tử tái tổ hợp (Ab và aB) chiếm f/2.', ['recomb'], (c) => V(100 * c.p.f / 2, '%', 'mỗi loại')),
    xl: ft('Liên kết giới tính', 'Gene nằm trên NST X, con trai chỉ nhận một NST X từ mẹ nên chỉ cần một alen lặn đã biểu hiện bệnh. Mẹ dị hợp XᴬXᵃ cho Xᴬ hoặc Xᵃ với xác suất ½.', ['theory']),
  },
  marks: {
    bars: (c) => [...bars(nM(c), 'bar'), ...bars(nM(c), 'freq')],
    theory: (c) => bars(nM(c), 'theory'),
    parental: () => [{k: 'theory', i: 0}, {k: 'theory', i: 1}],
    recomb: () => [{k: 'theory', i: 2}, {k: 'theory', i: 3}],
  },
};

SINH1_THEORIES.BIO_CYTOPLASMIC_INHERITANCE = {
  intro: 'Chọn cây làm mẹ ở ô "Cây làm mẹ". Mọi hạt đời con mang kiểu hình lá của cây mẹ, bất kể cây bố.',
  lines: [
    {title: 'Quy luật di truyền theo mẹ', tex: `${t('rule', `\\text{kiểu hình con} = \\text{kiểu hình mẹ}`)}`},
    {title: 'Lai thuận ≠ lai nghịch', tex: `${t('rev', `\\text{♀A} \\times \\text{♂B} \\neq \\text{♀B} \\times \\text{♂A}`)}`},
  ],
  terms: {
    rule: ft('Con luôn giống mẹ', 'Gene ở ti thể và lục lạp nằm trong tế bào chất; hợp tử nhận gần như toàn bộ tế bào chất từ trứng, còn tinh trùng (hạt phấn) hầu như không đóng góp. Vì thế thanh của kiểu hình mẹ đạt 100 %, các thanh khác 0 %.', ['theory']),
    rev: ft('Lai thuận và lai nghịch cho kết quả khác nhau', 'Đây là dấu hiệu nhận biết di truyền tế bào chất; với gene trong nhân thì lai thuận và lai nghịch cho kết quả giống nhau. Đổi cây mẹ ở ô chọn để thấy kết quả đổi theo mẹ.', ['bars']),
  },
  marks: {
    bars: () => [...bars(3, 'bar'), ...bars(3, 'freq')],
    theory: () => bars(3, 'theory'),
  },
};
