/**
 * Số và đơn vị tiếng Việt nói thành lời → số thật. Thuần hàm, không trạng thái.
 *
 * Chuẩn hóa chữ về không dấu để khớp "năm mươi" / "nam muoi" như nhau; trả về danh sách từ (tokens) và các đại lượng
 * "số + đơn vị" kèm vị trí từ, để lớp trên (speechModels) gán vai theo thứ tự và từ chỉ bên ("trái", "phải"…).
 * Chỉ nhận con số ĐỨNG NGAY TRƯỚC một đơn vị: "hai vật" (đếm vật) không phải đại lượng, "50 cm" là đại lượng.
 */
import {applyCorrections} from './corrections';

export type Dim = 'length' | 'mass';
export type Unit = 'mm' | 'cm' | 'm' | 'g' | 'kg';

export interface Quantity {
  value: number;
  unit: Unit;
  dim: Dim;
  /** giá trị đổi về đơn vị SI (m hoặc kg) */
  si: number;
  /** chỉ số từ của SỐ trong `tokens` (đại lượng chiếm [at, end)) */
  at: number;
  end: number;
}

const UNITS: Record<Unit, {dim: Dim; k: number}> = {
  mm: {dim: 'length', k: 0.001},
  cm: {dim: 'length', k: 0.01},
  m: {dim: 'length', k: 1},
  g: {dim: 'mass', k: 0.001},
  kg: {dim: 'mass', k: 1},
};

/** chữ thường, bỏ dấu, đ → d */
export const fold = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd');

const DIGIT: Record<string, number> = {
  khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9,
};

/** các cách đọc/viết đơn vị → mã đơn vị chuẩn (đã bỏ dấu). Thứ tự quan trọng: cụm dài trước. */
const UNIT_PHRASES: [RegExp, string][] = [
  [/\b(?:mi ?-?li ?-?met|milimet|millimet)\b/g, ' mm '],
  [/\b(?:x[ea]n?g? ?-?ti ?-?met|centimet|centimeter|xentimet)\b/g, ' cm '],
  [/\b(?:ki ?-?lo ?-?gam|kilogam|kilogram|kilo|ki ?-?lo)\b/g, ' kg '],
  [/\b(?:gam|gram)\b/g, ' g '],
  [/\bmet\b/g, ' m '],
];

/** chuỗi → danh sách từ đã chuẩn hóa; số thập phân giữ nguyên ("0,5" là một từ) */
export function tokenize(text: string): string[] {
  let t = fold(text);
  for (const [re, to] of UNIT_PHRASES) t = t.replace(re, to);
  t = t.replace(/\bnua\s+(mm|cm|m|kg|g)\b/g, ' 0,5 $1 '); // "nửa mét", "nửa ký"
  t = t.replace(/(\d)([a-z])/g, '$1 $2').replace(/[^a-z0-9.,\s]/g, ' ');
  return t
    .split(/\s+/)
    .map((w) => w.replace(/^[.,]+|[.,]+$/g, ''))
    .filter(Boolean);
}

const isLiteral = (w: string) => /^\d+(?:[.,]\d+)*$/.test(w);

/** "1.200" = 1200 (dấu chấm ngăn nghìn), "2.5" / "2,5" = 2,5 */
export function parseLiteral(w: string): number | null {
  if (!isLiteral(w)) return null;
  const n = /^[1-9]\d{0,2}(?:\.\d{3})+$/.test(w) ? Number(w.replace(/\./g, '')) : /^\d+[.,]\d+$/.test(w) ? Number(w.replace(',', '.')) : /^\d+$/.test(w) ? Number(w) : NaN;
  return Number.isFinite(n) ? n : null;
}

/** đọc một cụm số tại vị trí i; trả null nếu không có số. Số chữ: tới hàng nghìn ("một trăm hai mươi lăm", "mười lăm", "không phẩy năm"). */
export function parseNumberAt(tokens: string[], i: number): {value: number; end: number} | null {
  const first = tokens[i];
  if (first === undefined) return null;
  const lit = parseLiteral(first);
  if (lit !== null) return {value: lit, end: i + 1};

  let total = 0; // đã chốt (các nghìn)
  let cur = 0; // dưới 1000 đang gom
  let pending: number | null = null; // chữ số đang chờ (nhân với mươi/trăm hoặc cộng thẳng)
  let any = false;
  let j = i;
  for (; j < tokens.length; j++) {
    const w = tokens[j];
    if (w in DIGIT) {
      if (pending !== null) break; // hai chữ số liền nhau: không gộp
      pending = DIGIT[w];
    } else if (w === 'muoi' || (w === 'chuc' && pending !== null)) {
      // "hai mươi", "hai chục" (= 20; "mấy chục" không phải số)
      cur += (pending ?? 1) * 10;
      pending = null;
    } else if (w === 'tram') {
      cur += (pending ?? 1) * 100;
      pending = null;
    } else if (w === 'nghin' || w === 'ngan') {
      total += ((cur + (pending ?? 0)) || 1) * 1000;
      cur = 0;
      pending = null;
    } else if ((w === 'linh' || w === 'le') && (cur > 0 || pending !== null)) {
      /* "một trăm linh năm": chỉ là chữ đệm */
    } else break;
    any = true;
  }
  if (!any) return null;
  // một chữ số đứng trơ trọi ngay trước một số viết bằng chữ số là chữ đệm: "tầm 1,5 s" ("tầm" = "tám"), "năm 2024";
  // "tầm ba mét" cũng vậy ("tám ba" gần như không ai nói). Số thật nằm ở từ sau.
  const next = tokens[j] ?? '';
  if (j === i + 1 && pending !== null && (isLiteral(next) || (tokens[i] === 'tam' && next in DIGIT))) return null;
  let value = total + cur + (pending ?? 0);
  // phần thập phân: "hai phẩy năm", "không chấm hai lăm" — đọc từng chữ số
  if ((tokens[j] === 'phay' || tokens[j] === 'cham') && tokens[j + 1] in DIGIT) {
    let frac = '';
    let k = j + 1;
    while (k < tokens.length && tokens[k] in DIGIT) frac += String(DIGIT[tokens[k++]]);
    value += Number('0.' + frac);
    j = k;
  }
  return {value, end: j};
}

/** cách nói đời thường ngay sau SỐ: "ký", "kí", "cân" = kg; "phân" = cm (không phải "phân trăm") */
const SYN: Record<string, Unit> = {ky: 'kg', ki: 'kg', can: 'kg', phan: 'cm'};
export const unitWord = (tokens: string[], i: number): Unit | undefined => {
  const w = tokens[i];
  if (w === 'phan' && tokens[i + 1] === 'tram') return undefined;
  return w in UNITS ? (w as Unit) : SYN[w];
};

const NOT_FRACTION_NEXT = new Set(['vat', 'qua', 'thanh', 'cai', 'con', 'bi']);
/**
 * "một mét hai" = 1,2 m, "hai mét năm" = 2,5 m, "một mét hai mươi lăm" = 1,25 m, "một mét không năm" = 1,05 m.
 * Chỉ khi số đứng sau "mét" KHÔNG kèm đơn vị riêng và không phải đếm vật ("hai vật"); `isUnitAt(i)` do bên gọi cho biết token i có phải đơn vị.
 */
export function metreFraction(tokens: string[], end: number, isUnitAt: (i: number) => boolean): {add: number; end: number} | null {
  let k = end;
  let zeros = 0;
  while (tokens[k] === 'khong' && k - end < 2) {
    zeros++;
    k++;
  }
  const num = parseNumberAt(tokens, k);
  if (!num || !Number.isInteger(num.value) || num.value < 1 || num.value > 99) return null;
  if (isUnitAt(num.end) || NOT_FRACTION_NEXT.has(tokens[num.end] ?? '')) return null;
  return {add: num.value / 10 ** (String(num.value).length + zeros), end: num.end};
}

/** số + đơn vị tại i (đơn vị có thể thiếu: `unit` undefined); "hai mét rưỡi" = 2,5 m, "một mét hai" = 1,2 m */
function quantityAt(tokens: string[], i: number): {value: number; unit?: Unit; numEnd: number; end: number} | null {
  const num = parseNumberAt(tokens, i);
  if (!num) return null;
  const unit = unitWord(tokens, num.end);
  if (!unit) return {value: num.value, numEnd: num.end, end: num.end};
  let value = num.value;
  let end = num.end + 1;
  if (tokens[end] === 'ruoi') {
    value += 0.5;
    end++;
  } else if (unit === 'm') {
    const fr = metreFraction(tokens, end, (j) => !!unitWord(tokens, j));
    if (fr) {
      value += fr.add;
      end = fr.end;
    }
  }
  return {value, unit, numEnd: num.end, end};
}

/**
 * Tìm mọi "số + đơn vị". Số nằm ngay sát trước đơn vị; phần thừa phía trước bị bỏ qua.
 * Hai lần quét bắt đầu ở hai vị trí khác nhau của cùng một cụm số ("hai mươi lăm cm") chỉ ra MỘT đại lượng (lần đầu đã ăn hết cụm).
 * Lời tự sửa ("10 kg à nhầm 12 kg") được xử lý trước (corrections.ts): `tokens` trả về là dãy từ ĐÃ sửa.
 */
const LIST_JOIN = new Set(['va', 'voi', 'hoac']);

export function scanQuantities(text: string): {tokens: string[]; quantities: Quantity[]} {
  const tokens = applyCorrections(tokenize(text), (t, i) => {
    const q = quantityAt(t, i);
    return q && {numEnd: q.numEnd, end: q.end, fam: q.unit ? UNITS[q.unit].dim : null};
  });
  const quantities: Quantity[] = [];
  let i = 0;
  while (i < tokens.length) {
    let q = quantityAt(tokens, i);
    // "lần lượt 30 và 60 cm": số trơ đứng ngay trước "và + số có đơn vị" mượn đơn vị đó
    if (q && !q.unit && LIST_JOIN.has(tokens[q.end] ?? '')) {
      const nx = quantityAt(tokens, q.end + 1);
      if (nx?.unit) q = {...q, unit: nx.unit};
    }
    if (q?.unit) {
      const {dim, k} = UNITS[q.unit];
      quantities.push({value: q.value, unit: q.unit, dim, si: Number((q.value * k).toPrecision(12)), at: i, end: q.end});
      i = q.end;
    } else i++;
  }
  return {tokens, quantities};
}
