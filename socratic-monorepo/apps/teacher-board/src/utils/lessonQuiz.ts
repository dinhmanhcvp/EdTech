/**
 * BÀI KIỂM TRA CUỐI TIẾT 5–10 phút theo lối Socratic, tự dựng từ đúng những gì đã dạy (phần khoanh trọng tâm trước, mô hình đã mở sau).
 * Mỗi câu: em dự đoán → thử trên mô hình 2D đi kèm → sai thì nhận các câu hỏi dẫn dắt từng bước, rồi lý thuyết và công thức → thử lại.
 * Kết quả không bao giờ được đưa cho học sinh; chỉ em nào tự làm đúng mới thấy lời xác nhận.
 * Không gọi AI: câu lấy từ ngân hàng soạn sẵn theo chương trình GDPT 2018 (utils/quizBank), câu hỏi gợi mở của mô hình (utils/story)
 * và câu dự đoán "tăng … thì …" có đáp án do chính mô hình tính ra.
 * Phần trọng tâm: câu sâu trước, rồi câu đúng/sai bốn ý, rồi câu phản biện. Mô hình chỉ mở qua: câu phản biện trước.
 */
import type {ClassQuiz, ClassQuizQuestion, LessonFocus} from '@socratic/types';
import {PRESETS} from './presets';
import {bankOf, type BankChoice, type BankEntry} from './quizBank';
import {theoryOf} from './formulas';
import {trialOf} from './trialModel';
import {seeded} from './presets/sceneKit';
import {effectRows, stillReads, storyOf, type EffectRow} from './story';
import {initialP, initialS, liveControls} from '../engines/families/Controls';
import {fullLesson, lessonModels, modelName, readLesson} from './lessonRecap';
import type {FocusItem} from './lessonFocus';
import type {BoardJournalData} from './vectorJournal';
import type {MicroLesson} from './microLesson';

type Q = Omit<ClassQuizQuestion, 'id'>;
/** câu ba phương án một phút; câu sâu (bốn phương án, thường phải tính), câu đúng/sai và câu tự nói một phút rưỡi */
export const quizSeconds = (q: Pick<ClassQuizQuestion, 'options'>[]) => q.reduce((n, x) => n + (x.options.length === 3 ? 60 : 90), 0);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const WAYS = ['tăng', 'giảm', 'không đổi'];
function rowsOf(sim: string): EffectRow[] {
  const x = Object.prototype.hasOwnProperty.call(PRESETS, sim) ? PRESETS[sim] : null;
  if (x?.family === 'SCENE_LAB') {
    const [p, s] = [initialP(x.data), initialS(x.data)];
    return effectRows(liveControls(x.data, p, s), p, stillReads(x.data, p, s));
  }
  if (x?.family === 'CURVE_LAB') {
    const p = Object.fromEntries(x.data.params.map((q) => [q.key, q.value]));
    return effectRows(liveControls({sliders: x.data.params}, p, {}), p, (q) => (x.data.readouts ?? []).map((r) => [r.label, r.value(q)]));
  }
  return [];
}
/**
 * Cặp "tăng cái này thì cái kia thế nào" được phép ra đề: đã rà từng câu, luôn đúng chứ không chỉ đúng ở số liệu mặc định, và nghe là hiểu.
 * Đáp án KHÔNG ghi ở đây mà do mô hình tính (test kiểm cặp nào cũng tính ra được). `đầu nhãn thanh trượt > số đo`.
 */
export const PREDICT: Record<string, string[]> = Object.fromEntries(`
BIO_POPULATION_GROWTH: tốc độ tăng trưởng r > tốc độ tăng cực đại (tại K/2)
BIO_FOOD_WEB_ENERGY: năng lượng của sinh vật sản xuất > năng lượng ở sinh vật tiêu thụ bậc 1
PHYS_EM_WAVE_3D: biên độ điện trường > biên độ B₀
PHYS_NEWTON_CRADLE: số quả nâng lên > động lượng p
PHYS_FREE_FALL: độ cao thả h > thời gian rơi của bi thép
PHYS_RELATIVE_VELOCITY: vận tốc dòng nước > thời gian qua sông
PHYS_MEASUREMENT_ERROR: độ chia nhỏ nhất > sai số dụng cụ
PHYS_MOMENT_LEVER: vật trái m₁ > moment bên trái M₁; cách điểm tựa d₁ > moment bên phải M₂
PHYS_NEWTON_LAWS: lực kéo F > gia tốc a; khối lượng xe m > lực ma sát trượt μmg
PHYS_SPRING_HOOKE: k₁ > độ cứng tương đương k; khối lượng treo > độ giãn Δl
PHYS_WORK_ENERGY: góc nghiêng > gia tốc trượt a
PHYS_CIRCULAR_MOTION: bán kính quỹ đạo > tốc độ v; chu kì quay > tốc độ góc ω; khối lượng vật > lực hướng tâm
PHYS_SHM: biên độ A > vmax; chu kì T > tần số f
PHYS_WAVE_MECH: tốc độ truyền sóng v > bước sóng λ; tần số f > chu kì T
PHYS_ELECTRIC_FIELD: khoảng cách > lực Coulomb F
PHYS_DC_CIRCUIT: điện trở trong r > điện trở ngoài; R₁ > hiệu điện thế hai cực U; R₂ > hiệu suất
PHYS_OSCILLOSCOPE: tần số tín hiệu > chu kì thực T
PHYS_KINETIC_GAS_PARTICLES: chiều rộng bình > tốc độ căn quân phương của N₂; số hạt > động năng tịnh tiến trung bình (3/2)kT
PHYS_MAGNETIC_FIELD: tốc độ electron > bán kính quỹ đạo r; cảm ứng từ B > chu kì quay T
PHYS_TWO_MOVERS: vận tốc xe 1 > thời điểm gặp
PHYS_RAIL_ROD: tốc độ kéo thanh v > suất điện động cảm ứng ε; cảm ứng từ B > lực từ lên thanh F
PHYS_PHOTOELECTRIC: bước sóng ánh sáng λ > năng lượng photon ε
PHYS_HEAT_MIX: khối lượng nước > nhiệt độ cân bằng
PHYS_KETTLE: công suất > thời gian đun tới khi đạt; khối lượng nước > nhiệt lượng nước và vỏ ấm cần nhận
CHEM_SOLUTION_MIX: khối lượng nước > nồng độ phần trăm C%; khối lượng chất đem cân > số mol chất tan
PHYS_EM_INDUCTION: cảm ứng từ B > suất điện động cực đại E₀; số vòng dây N > giá trị hiệu dụng E; diện tích khung S > từ thông cực đại Φ₀
PHYS_ELECTROMAGNET: số vòng dây N > cảm ứng từ ở tâm ống B
PHYS_ALPHA_SCATTERING: số proton của bia > khoảng cách tiếp cận gần nhất khi đâm thẳng d₀; động năng hạt α > bán kính hạt nhân
PHYS_YOUNG_INTERFERENCE: bước sóng λ > khoảng vân i; khoảng cách hai khe a > số vân sáng trên đoạn −6…6 mm; khoảng cách tới màn D > vân sáng bậc 3 cách vân trung tâm
PHYS_CAPACITOR: điện dung C₁ > ghép song song C₁ + C₂
CHEM_ELECTROLYSIS: cường độ dòng điện I > số mol electron n
CHEM_ACID_BASE: pKa của acid yếu > pH acid yếu 0,1 M
CHEM_AMINO_PROTEIN: pKa₁ > điểm đẳng điện pI
MATH_ANALYTIC_LINE_CIRCLE: bán kính R > độ dài dây cung`.trim().split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).split(';').map((x) => x.trim())]));
/** Câu dự đoán tính thẳng từ mô hình: tăng một đại lượng, giữ nguyên các đại lượng khác. */
export function predictions(sim: string): Q[] {
  const pairs = Object.prototype.hasOwnProperty.call(PREDICT, sim) ? PREDICT[sim] : [];
  if (!pairs.length) return [];
  const rows = rowsOf(sim);
  return pairs.flatMap((pair, i): Q[] => {
    const [a, what] = pair.split(' > ');
    const row = rows.find((r) => r.label.toLowerCase().startsWith(a.toLowerCase()));
    const how = WAYS.findIndex((w) => row?.say.get(w)?.includes(what));
    // xen kẽ hỏi "tăng" với hỏi "giảm", để đoán mò "Tăng" không ăn điểm
    const down = (i + sim.length) % 2 === 1;
    const answer = down && how < 2 ? 1 - how : how;
    const way = down ? 'giảm' : 'tăng';
    return how < 0 ? [] : [{
      q: `Trong mô hình “${modelName(sim)}”, nếu ${way} ${a} và giữ nguyên mọi thứ khác thì ${what} thay đổi thế nào?`,
      options: WAYS.map(cap),
      answer,
      hint: 'Hệ thức nào nối hai đại lượng ấy với nhau?',
      steps: [
        `Viết hệ thức có mặt cả hai: ${a} và ${what}.`,
        `Trong hệ thức ấy, ${a} đứng ở tử, ở mẫu, trong căn, hay không có mặt?`,
        `Giữ nguyên mọi thứ khác, thay hai giá trị khác nhau của ${a} rồi so hai kết quả.`,
      ],
      key: `Khi ${way} ${a}, ${what} ${WAYS[answer]}.`,
    }];
  });
}
const asksOf = (sim: string): Q[] => (storyOf(sim)?.asks ?? []).map((a) => ({q: a.q, options: [], answer: -1, hint: a.hint, key: a.key}));

/** Xáo theo mã của tiết: cả lớp và mọi lần mở lại đều cùng một đề, tiết khác thì thứ tự khác. */
type Shuffle = <T>(a: T[], salt: string) => T[];
const shuffler = (seed: number): Shuffle => (a, salt) => {
  const rng = seeded([...salt].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, seed >>> 0));
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const choice = (c: BankChoice, mix: Shuffle): Q => {
  const options = mix(c.options, c.q);
  return {q: c.q, options, answer: options.indexOf(c.options[0]), hint: c.hint, steps: c.steps, key: c.key};
};
const TF_STEPS = [
  'Đọc từng ý như một lời khẳng định riêng. Chữ nào trong ý ấy quyết định đúng hay sai: luôn, chỉ, mọi, gấp đôi, không phụ thuộc…?',
  'Ý có con số thì tính lại bằng công thức rồi so. Ý không có con số thì thử nghĩ ra một trường hợp làm nó sai.',
  'Ý nào em chắc nhất, vì sao? Ý nào em đang đoán thì xem lại ý ấy trước.',
];
/** số có ý nghĩa trong một câu: 0,5; 16; a/6; bỏ số một chữ số vì gặp ở mọi công thức */
const numbers = (s: string): string[] => s.match(/[\p{L}\d]+\/\d+|\d+(?:[,. ]\d+)+|\d{2,}/gu) ?? [];
const same = (s: string) => s.toLowerCase().replace(/\s+/g, ' ');
/** "áp suất p: áp suất toàn phần tại điểm…", lấy từ bảng công thức của mô hình; bỏ câu nói về nét vẽ trên bảng, câu chứa đáp án hay con số của đáp án */
function termsOf(sim: string, b: BankEntry | null): string[] {
  const right = b ? [b.critical.options[0], b.deep.options[0]] : [];
  const answers = b ? [...right.filter((x) => x.length > 4), ...b.tf.items.map((x) => x.text)].map(same) : [];
  const nums = new Set(right.flatMap(numbers));
  const words = (x: string) => new Set(same(x).match(/[\p{L}\d]{2,}/gu) ?? []);
  // câu nói gần trọn phương án đúng bằng lời khác cũng là lộ đáp án
  const tells = (x: string) => right.some((r) => { const w = [...words(r)]; const has = words(x); return w.length > 3 && w.filter((k) => has.has(k)).length >= 0.7 * w.length; });
  return Object.values(theoryOf(sim)?.terms ?? {}).flatMap((t) => {
    const say = t.say.split(/(?<=[.!?]) (?=\p{Lu})/u).filter((x) => !/mũi tên|màu|vùng |thanh |chấm |trong ô|trên hình|đường nét|kéo |mô hình|vẽ|tô |bấm|chạm|(?<!\p{L})(?:xanh|đỏ|cam|tím|vạch|cột|nét đứt|số trong)(?!\p{L})/iu.test(x) && !numbers(x).some((n) => nums.has(n)) && !tells(x) && !answers.some((a) => same(x).includes(a))).join(' ');
    return say ? [clip(`${t.name}: ${say}`, 400)] : [];
  }).slice(0, 6);
}
/** Câu của một mô hình, câu nên hỏi trước đứng trước. */
export function modelQuestions(sim: string, focus: boolean, shuffle: Shuffle): Q[] {
  const b = bankOf(sim);
  const trial = trialOf(sim);
  const terms = termsOf(sim, b);
  const kit = (q: Q): Q => ({...q, ...(b ? {topic: b.topic, theory: b.theory} : {}), ...(terms.length ? {terms} : {}), ...(trial ? {sim: trial} : {})});
  const rest = mix(shuffle(predictions(sim), sim), shuffle(asksOf(sim), sim));
  if (!b) return rest.map(kit);
  const items = shuffle(b.tf.items, b.tf.q);
  const tf: Q = {
    kind: 'tf', q: `${b.tf.q} Mỗi ý sau đúng hay sai?`, options: items.map((x) => x.text), whys: items.map((x) => x.why),
    answer: items.reduce((m, x, i) => m | (x.right ? 1 << i : 0), 0), hint: b.tf.hint, steps: TF_STEPS, key: '',
  };
  const critical = choice(b.critical, shuffle);
  return (focus ? [choice(b.deep, shuffle), tf, critical, ...rest] : [critical, tf, ...rest]).map(kit);
}

/** phần trọng tâm không ứng với mô hình nào: hỏi cho em nói lại bằng lời và tự tìm giới hạn của nó */
const plainAsk = (f: LessonFocus): Q => ({
  q: `Thầy cô đã khoanh trọng tâm “${clip(f.title, 160)}”. Điều này nói gì, và dùng tới nó khi nào? Em nói bằng lời của mình.`,
  options: [], answer: -1,
  hint: 'Mỗi chữ, mỗi kí hiệu ở đó chỉ cái gì? Thầy cô đã dùng nó để làm bước nào trong tiết?',
  steps: [
    'Kể tên từng đại lượng hay từng ý có mặt trong phần khoanh, kèm đơn vị nếu có.',
    'Khi một đại lượng tăng lên thì những đại lượng còn lại đổi thế nào? Lấy một ví dụ trong đời sống.',
    'Phần này chỉ đúng khi có điều kiện gì? Thử nghĩ một trường hợp không dùng được nó.',
  ],
  ...(f.latex || f.text ? {theory: [clip(`Phần thầy cô khoanh: ${f.latex ? `$${f.latex}$` : f.text}`, 400)]} : {}),
  key: `Em xem lại bản viết tay ở mục Trọng tâm: lời của em đã nêu đủ ý nghĩa từng đại lượng và lúc nào dùng tới chưa?`,
});

/** Ghép câu từ nhiều nguồn, xoay vòng để phần nào cũng có mặt, tổng thời gian 5–10 phút. */
export function buildQuiz(sources: {focusId?: string; questions: Q[]}[]): ClassQuiz | null {
  const picked: ClassQuizQuestion[] = [];
  const seen = new Set<string>();
  const longest = Math.max(0, ...sources.map((s) => s.questions.length));
  for (let round = 0; round < longest; round++) {
    // đủ 5 phút và phần nào cũng có ít nhất một câu thì dừng sau vòng hai
    if (round >= 2 && quizSeconds(picked) >= 300) break;
    for (const s of sources) {
      const q = s.questions[round];
      if (!q || seen.has(q.q) || picked.length >= 10 || quizSeconds([...picked, q]) > 600) continue;
      seen.add(q.q);
      picked.push({...q, q: clip(q.q, 500), hint: clip(q.hint, 400), key: clip(q.key, 600), id: `q${picked.length + 1}`, ...(s.focusId ? {focusId: s.focusId} : {})});
    }
  }
  return picked.length ? {minutes: Math.min(10, Math.max(5, Math.ceil(quizSeconds(picked) / 60))), questions: picked} : null;
}
const mix = (a: Q[], b: Q[]): Q[] => Array.from({length: Math.max(a.length, b.length)}, (_, i) => [a[i], b[i]]).flat().filter(Boolean);

/** Đề của tiết. null khi tiết không có mô hình nào và cũng không khoanh trọng tâm. */
export function lessonQuiz(focus: LessonFocus[], models: {sim: string; focusId?: string}[], seed = 0): ClassQuiz | null {
  const covered = new Set(models.map((m) => m.focusId));
  const shuffle = shuffler(seed);
  return buildQuiz([
    ...models.filter((m) => m.focusId).map((m) => ({focusId: m.focusId, questions: modelQuestions(m.sim, true, shuffle)})),
    ...focus.filter((f) => !covered.has(f.id)).map((f) => ({focusId: f.id, questions: [plainAsk(f)]})),
    ...models.filter((m) => !m.focusId).map((m) => ({questions: modelQuestions(m.sim, false, shuffle)})),
  ]);
}

const within = <T,>(p: Promise<T>, ms: number, late: () => T): Promise<T> => Promise.race([p, new Promise<T>((ok) => setTimeout(() => ok(late()), ms))]);
export interface RecapDeps {
  read?: Parameters<typeof readLesson>[2];
}
/** Kết thúc tiết, một lần chạm: đọc cả bảng, gom trọng tâm, dựng bài kiểm tra. Đọc chữ viết tay chậm hay hỏng thì vẫn ra bản dựng tại chỗ. */
export async function prepareRecap(data: BoardJournalData, focus: FocusItem[], deps: RecapDeps = {}): Promise<MicroLesson | null> {
  const lesson = await within(readLesson(data, focus, deps.read), 25_000, () => null).then((l) => l ?? fullLesson(data, focus, []));
  if (!lesson) return null;
  return {...lesson, quiz: lessonQuiz(lesson.focus ?? [], lessonModels(data, focus, lesson), data.header.createdAt)};
}
