/**
 * Chấm một lần nói của trang đo nhận giọng (`/voice-bench`):
 * - `scoreSpeech`: số của mô hình hiểu được (đòn bẩy) đúng/sai từng tham số;
 * - `wordScore`: tỉ lệ lỗi TỪ so với câu mẫu (có dấu và bỏ dấu), coi các cách viết cùng nghĩa là một ("50 cm" = "năm mươi xăng-ti-mét").
 */
import {interpretSpeech} from './speechModels';
import {fold, parseNumberAt} from './viNumber';

export interface BenchSentence {
  text: string;
  /** khóa thanh trượt → giá trị đúng (đơn vị của mô hình); chỉ có ở câu đòn bẩy */
  expect?: Record<string, number>;
}

/** Câu thầy cô hay nói trên lớp (hỏi, yêu cầu vẽ, đọc đề nhiều môn): đo nhận giọng nói chung, không chỉ số. */
export const GENERAL_SENTENCES: BenchSentence[] = [
  {text: 'Vẽ đồ thị hàm số y bằng x bình phương trừ bốn x cộng ba'},
  {text: 'Cho tam giác ABC vuông tại A, đường cao AH, tính độ dài cạnh BC'},
  {text: 'Hình chóp S.ABCD có đáy là hình vuông cạnh a, SA vuông góc với mặt đáy'},
  {text: 'Con lắc lò xo có độ cứng một trăm niu tơn trên mét, khối lượng vật nặng hai trăm gam'},
  {text: 'Thấu kính hội tụ có tiêu cự hai mươi xăng-ti-mét, vật đặt cách thấu kính ba mươi xăng-ti-mét'},
  {text: 'Mạch điện gồm hai điện trở mắc nối tiếp, suất điện động chín vôn, điện trở trong hai ôm'},
  {text: 'Tại sao lá cây có màu xanh, quá trình quang hợp diễn ra ở đâu'},
  {text: 'Viết phương trình phản ứng của axit clohiđric với natri hiđroxit'},
  {text: 'Tính đạo hàm của hàm số y bằng sin hai x'},
  {text: 'Nhiễm sắc thể nhân đôi ở kì trung gian của quá trình nguyên phân'},
  {text: 'Ném một vật theo phương ngang với vận tốc mười mét trên giây từ độ cao hai mươi mét'},
  {text: 'Cho đường tròn tâm O bán kính năm xăng-ti-mét, kẻ tiếp tuyến AB và AC'},
];

/** 20 câu đòn bẩy đủ kiểu đọc: chữ số, số bằng chữ, đơn vị đọc dài, có từ chỉ bên, số lẻ */
export const BENCH_SENTENCES: BenchSentence[] = [
  {text: 'Đòn bẩy có cánh tay đòn là 50 cm và 80 cm với hai vật lần lượt là 10 kg và 50 kg', expect: {d1: 0.5, d2: 0.8, m1: 10, m2: 50}},
  {text: 'Đòn bẩy, vật bên trái nặng 20 kg cách điểm tựa 40 cm, vật bên phải nặng 10 kg cách điểm tựa 80 cm', expect: {m1: 20, d1: 0.4, m2: 10, d2: 0.8}},
  {text: 'Cho đòn bẩy có hai cánh tay đòn năm mươi xăng-ti-mét và một mét, hai vật mười ki-lô-gam và năm ki-lô-gam', expect: {d1: 0.5, d2: 1, m1: 10, m2: 5}},
  {text: 'Đòn bẩy cân bằng với vật thứ nhất ba ki-lô-gam cách điểm tựa hai mét, vật thứ hai sáu ki-lô-gam', expect: {m1: 3, d1: 2, m2: 6}},
  {text: 'Một đòn bẩy có cánh tay đòn 1,5 m và 0,5 m, treo hai vật 4 kg và 12 kg', expect: {d1: 1.5, d2: 0.5, m1: 4, m2: 12}},
  {text: 'Đòn bẩy có cánh tay đòn hai mươi lăm xen-ti-mét và bảy mươi lăm xen-ti-mét, vật hai mươi ki-lô-gam và tám ki-lô-gam', expect: {d1: 0.25, d2: 0.75, m1: 20, m2: 8}},
  {text: 'Đòn bẩy hai mét rưỡi và một mét, vật 6 kg và 15 kg', expect: {d1: 2.5, d2: 1, m1: 6, m2: 15}},
  {text: 'Đòn bẩy có vật 30 kg ở cánh tay đòn 60 cm và vật 90 kg', expect: {m1: 30, d1: 0.6, m2: 90}},
  {text: 'Đòn bẩy cánh tay đòn 100 cm và 200 cm, vật 8 kg và 4 kg', expect: {d1: 1, d2: 2, m1: 8, m2: 4}},
  {text: 'Đòn bẩy có hai vật năm ki-lô-gam và mười lăm ki-lô-gam, cánh tay đòn ba mét và một mét', expect: {m1: 5, m2: 15, d1: 3, d2: 1}},
  {text: 'Đòn bẩy cánh tay đòn bên phải 80 cm vật 50 kg, bên trái 50 cm vật 10 kg', expect: {d2: 0.8, m2: 50, d1: 0.5, m1: 10}},
  {text: 'Đòn bẩy vật 12 kg và 18 kg, cánh tay đòn 90 cm và 60 cm', expect: {m1: 12, m2: 18, d1: 0.9, d2: 0.6}},
  {text: 'Cho đòn bẩy có điểm tựa, hai cánh tay đòn 30 cm và 70 cm, hai vật 7 kg và 3 kg', expect: {d1: 0.3, d2: 0.7, m1: 7, m2: 3}},
  {text: 'Đòn bẩy một trăm xăng-ti-mét và năm mươi xăng-ti-mét với vật hai ki-lô-gam và bốn ki-lô-gam', expect: {d1: 1, d2: 0.5, m1: 2, m2: 4}},
  {text: 'Đòn bẩy có vật 2,5 kg và 5 kg cách điểm tựa 2 m và 1 m', expect: {m1: 2.5, m2: 5, d1: 2, d2: 1}},
  {text: 'Đòn bẩy cánh tay đòn bốn mươi xăng-ti-mét và sáu mươi xăng-ti-mét vật mười lăm ki-lô-gam và mười ki-lô-gam', expect: {d1: 0.4, d2: 0.6, m1: 15, m2: 10}},
  {text: 'Đòn bẩy vật 40 kg và 25 kg, cánh tay đòn 50 cm và 80 cm', expect: {m1: 40, m2: 25, d1: 0.5, d2: 0.8}},
  {text: 'Một đòn bẩy có hai cánh tay đòn 1 m và 3 m, vật 9 kg và 3 kg', expect: {d1: 1, d2: 3, m1: 9, m2: 3}},
  {text: 'Đòn bẩy vật bên trái 6 kg cánh tay đòn 2 m, vật bên phải 4 kg', expect: {m1: 6, d1: 2, m2: 4}},
  {text: 'Đòn bẩy cánh tay đòn 70 cm và 35 cm, vật 5 kg và 10 kg', expect: {d1: 0.7, d2: 0.35, m1: 5, m2: 10}},
];

export interface BenchScore {
  ok: boolean;
  wrong: string[];
  missing: string[];
}

export function scoreSpeech(text: string, expect: Record<string, number> = {}): BenchScore {
  const r = interpretSpeech(text);
  const got = r?.params ?? {};
  const wrong: string[] = [];
  const missing: string[] = [];
  for (const [k, v] of Object.entries(expect)) {
    if (!(k in got)) missing.push(k);
    else if (Math.abs(got[k] - v) > 1e-9) wrong.push(`${k}: nghe ${got[k]} ≠ ${v}`);
  }
  for (const k of Object.keys(got)) if (!(k in expect)) wrong.push(`${k}: thừa`);
  return {ok: !wrong.length && !missing.length, wrong, missing};
}

// ---------------------------------------------------------------- tỉ lệ lỗi từ
/** cụm đơn vị (đã bỏ dấu, tách từ) → mã chung */
const UNIT_SEQ: [string[], string][] = [
  [['xang', 'ti', 'met'], 'cm'], [['xen', 'ti', 'met'], 'cm'], [['xenti', 'met'], 'cm'], [['centimet'], 'cm'], [['cm'], 'cm'],
  [['mi', 'li', 'met'], 'mm'], [['milimet'], 'mm'], [['mm'], 'mm'],
  [['ki', 'lo', 'gam'], 'kg'], [['kilogam'], 'kg'], [['kilogram'], 'kg'], [['kg'], 'kg'],
  [['gam'], 'g'], [['g'], 'g'], [['met'], 'm'], [['m'], 'm'],
  [['niu', 'ton'], 'n'], [['newton'], 'n'], [['niuton'], 'n'], [['von'], 'v'], [['v'], 'v'], [['om'], 'ohm'],
];

const NUM_WORDS = new Set('không một mốt hai ba bốn tư năm lăm sáu bảy tám chín mười mươi trăm nghìn ngàn linh lẻ phẩy chấm'.split(' '));

/**
 * Câu → danh sách từ để so: chữ thường, bỏ dấu câu, gạch nối thành khoảng trắng; số đọc bằng chữ hay viết bằng chữ số đều thành chữ số;
 * đơn vị đọc dài / viết tắt thành một mã. `keepTones`: giữ dấu thanh (đo cả lỗi dấu) hay bỏ dấu (chỉ đo lỗi từ).
 */
export function benchTokens(text: string, keepTones = true): string[] {
  const raw = text
    .toLowerCase()
    .normalize('NFC')
    .replace(/(\d)[.,](\d)/g, '$1§$2') // giữ dấu thập phân trong số
    .replace(/(\d)(\p{L})/gu, '$1 $2') // "2x" = "2 x"
    .replace(/(\p{L})\s*\/\s*(\p{L})/gu, '$1 trên $2') // "N/m" = "niu tơn trên mét"
    .replace(/[^\p{L}\p{N}§]+/gu, ' ')
    .replace(/§/g, ',')
    .split(/\s+/)
    .filter(Boolean);
  const folded = raw.map(fold);
  const out: string[] = [];
  for (let i = 0; i < raw.length; ) {
    const unit = UNIT_SEQ.find(([seq]) => seq.every((w, k) => folded[i + k] === w));
    // một chữ cái "m", "g", "v" chỉ là đơn vị khi đứng sau số
    if (unit && (unit[0].length > 1 || unit[0][0].length > 1 || /^\d/.test(out[out.length - 1] ?? ''))) {
      out.push(unit[1]);
      i += unit[0].length;
      continue;
    }
    // số: chỉ khi từ GỐC (có dấu) là từ chỉ số — bỏ dấu thì "tam" (tam giác), "bay" (bẩy), "tu" (tụ) trùng "tám", "bảy", "tư"
    let j = i;
    while (j < raw.length && (NUM_WORDS.has(raw[j]) || /^\d+(?:,\d+)?$/.test(raw[j]))) j++;
    const num = j > i ? parseNumberAt(folded.slice(i, j), 0) : null;
    if (num && num.end > 0) {
      out.push(String(num.value));
      i += num.end;
      continue;
    }
    out.push(keepTones ? raw[i] : folded[i]);
    i++;
  }
  return out;
}

/** khoảng cách sửa (thay / thêm / bớt) giữa hai dãy từ */
export function editDistance(a: string[], b: string[]): number {
  let prev = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

export interface WordScore {
  /** tỉ lệ lỗi từ, có dấu (0 = đúng hết; có thể > 1 khi nghe thừa nhiều) */
  wer: number;
  /** tỉ lệ lỗi từ khi bỏ dấu: chênh với `wer` là lỗi dấu thanh */
  werNoTone: number;
  refWords: number;
}

export function wordScore(reference: string, heard: string): WordScore {
  const r = benchTokens(reference);
  const h = benchTokens(heard);
  const rf = benchTokens(reference, false);
  const hf = benchTokens(heard, false);
  const n = Math.max(1, r.length);
  return {wer: editDistance(r, h) / n, werNoTone: editDistance(rf, hf) / n, refWords: r.length};
}
