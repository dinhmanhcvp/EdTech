/** Chữ Google nghe được từ lời đọc đề → sửa chỗ nghe nhầm → đúng mô hình, đúng số. */
import {describe, expect, it} from 'vitest';
import {liveProblem, problemModel} from '../utils/problem';
import {fixHeard} from '../utils/voice/heardFix';
import {HEARD_GOOGLE} from './heardGoogle.fixture';
import {CHEM_LIFE, ELECTRIC, MECHANICS, type Case} from './problems.fixture';
import {NOT_MINE, REAL} from './problemsReal.fixture';

const facts = (meta: Record<string, unknown>): Record<string, number> => {
  const {drawn, circuit, set} = meta as {drawn?: {num: Record<string, number>}; circuit?: {parts: {name: string; value?: number}[]}; set?: Record<string, number>};
  return {...set, ...drawn?.num, ...Object.fromEntries((circuit?.parts ?? []).map((q) => [q.name.replace(/[₀-₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))), q.value ?? NaN]))};
};
const check = (heard: string, c: Case) => {
  const said = fixHeard(heard);
  const r = problemModel(said) ?? liveProblem(said);
  expect(r, said).not.toBeNull();
  if (c.id !== '*') expect(c.id.split('|'), said).toContain(r!.bp.templateId);
  const got = facts(r!.bp.meta as Record<string, unknown>);
  for (const [k, v] of Object.entries(c.num ?? {})) expect(got[k], `${k}: ${said}`).toBeCloseTo(v, 1);
  for (const w of c.has ?? []) expect(JSON.stringify([r!.bp.recognizedLatex, r!.bp.meta])).toContain(w);
};
it.each(HEARD_GOOGLE.map((c) => [c.say, c] as const))('Google nghe: %s', (say, c) => check(say, c));

/** như Google viết: không dấu câu, dấu bằng khi có khi không */
const asGoogle = (s: string, eq: string) => s.replace(/(?<!\d)[.,;:?!]|[.,;:?!](?!\d)/g, ' ').replace(/\s*=\s*/g, eq).replace(/\s+/g, ' ').trim();
const ALL = [...MECHANICS, ...ELECTRIC, ...CHEM_LIFE, ...Object.values(REAL).flat()];
it.each(ALL.map((c) => [c.say, c] as const))('không dấu câu: %s', (say, c) => [' = ', ' bằng '].forEach((eq) => check(asGoogle(say, eq), c)));

describe('fixHeard', () => {
  it.each([
    ['lấy dê 10m sờ', 'lấy g = 10 m/s²'],
    ['lấy d = 10 cm', 'lấy d = 10 cm'],
    ['lấy dây 9,8 m/s²', 'lấy g = 9,8 m/s²'],
    ['độ cứng 40 n/m, lực 40 newton', 'độ cứng 40 N/m, lực 40 N'],
    ['f16n f28n', 'F1 = 6 N F2 = 8 N'],
    ['biết r14 r26 r312', 'biết R1 = 4 ôm R2 = 6 ôm R3 = 12 ôm'],
    ['điện trở r110 ôm', 'điện trở r110 ôm'], // một mình thì không rõ là R₁ = 10 hay R = 110
    ['quả bóng được đá siêng lên', 'quả bóng được đá xiên lên'],
    ['gia tốc trọng trường 9,8m s', 'gia tốc trọng trường 9,8 m/s²'],
    ['tăng chiều dài dây lên 2 mét', 'tăng chiều dài dây lên 2 mét'],
    ['vẽ đồ thị y bằng x bình phương trừ 3x', 'vẽ đồ thị y bằng x bình phương trừ 3x'],
    ['nêu tính chất của ảnh', 'nêu tính chất của ảnh'],
  ])('%s → %s', (heard, want) => expect(fixHeard(heard)).toBe(want));
  it.each([
    ['tận gốc nghiêng lên 40 độ', 'tăng góc nghiêng lên 40 độ'],
    ['bỏ đường tao đi', 'bỏ đường cao đi'],
    ['cho góc A 60 độ', 'cho góc A bằng 60 độ'],
    ['cho góc nghiêng 60 độ', 'cho góc nghiêng 60 độ'],
    ['tận gốc cây', 'tận gốc cây'],
  ])('lệnh ngắn %s', (heard, want) => expect(fixHeard(heard)).toBe(want));
  it('sửa hai lần cũng như một lần, đề gõ đúng thì giữ nguyên các số', () => {
    for (const {say} of ALL) {
      const once = fixHeard(say);
      expect(fixHeard(once)).toBe(once);
      // số đọc bằng chữ thành chữ số là đúng ý, nên chỉ so khi đề không có số đọc bằng chữ
      if (!/(?<!\p{L})(?:mười|mươi|phẩy)(?!\p{L})/iu.test(say)) expect(once.match(/\d+(?:[.,]\d+)?/g)).toEqual(say.normalize('NFC').match(/\d+(?:[.,]\d+)?/g));
    }
  });
  it.each(NOT_MINE)('không nhận nhầm thành đề: %s', (say) => expect(problemModel(fixHeard(say))?.bp.templateId).toBeUndefined());
});

it.each([
  ['cho nó bốn chục độ', 'cho nó 40 độ'],
  ['nóng tới một trăm hai chục độ', 'nóng tới 120 độ'],
  ['rộng trăm rưỡi mét', 'rộng 150 mét'],
  ['mấy chục em', 'mấy chục em'],
  ['nén tới 5 át mốt phe', 'nén tới 5 atm'],
])('số nói theo chục: %s', (a, b) => expect(fixHeard(a)).toBe(b));

it.each([
  ['góc nghiêng để hai lăm độ xem sao', 'góc nghiêng để 25 độ xem sao'],
  ['nặng ba mốt cân', 'nặng 31 cân'],
  ['nguồn một trăm hai lăm vôn', 'nguồn 125 vôn'],
  ['ba phẩy hai lăm', '3,25'],
  ['chỗ góc A này phải là sáu mươi độ', 'chỗ góc A này phải là 60 độ'],
  ['ma sát còn không phẩy một thôi nhé', 'ma sát còn 0,1 thôi nhé'],
  ['cho mười lăm độ', 'cho 15 độ'],
  ['năm nay có hai vật', 'năm nay có hai vật'],
  ['một phần mười', 'một phần mười'],
  ['một nghìn hai mươi lăm mét', 'một nghìn hai mươi lăm mét'],
  ['dây giày Gia thành 2,5 m nhé', 'dây dài ra thành 2,5 m nhé'],
  ['em quên dây giày ở nhà', 'em quên dây giày ở nhà'],
  ['nồi ép với tâm O của đáy dùm', 'nối S với tâm O của đáy dùm'],
  ['nồi cơm với bếp ga', 'nồi cơm với bếp ga'],
  ['cái cạnh AB nhìn ngắn quá cho nên mới đi', 'cái cạnh AB nhìn ngắn quá cho lên 10 đi'],
  ['trời mưa cho nên mới đi', 'trời mưa cho nên mới đi'],
  ['thả từ trên tao 20 m xuống xem', 'thả từ trên cao 20 m xuống xem'],
  ['tần số năm 50 hết', 'tần số năm 50 héc'],
  ['con tàu dài 20 m', 'con tàu dài 20 m'],
  ['nói 3 câu là hết', 'nói 3 câu là hết'],
])('chữ Chrome chép lệch: %s', (a, b) => expect(fixHeard(a)).toBe(b));
