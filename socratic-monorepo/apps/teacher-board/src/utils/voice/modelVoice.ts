/**
 * ĐIỀU KHIỂN MÔ HÌNH ĐANG MỞ BẰNG LỜI NÓI, không cần AI: "tăng góc nghiêng lên 30 độ", "giảm bớt khối lượng", "chọn thấu kính phân kì",
 * "bật vectơ lực", "làm nổi thiết diện lớn nhất", "chạy", "dừng", "đặt lại", "mô tả hình", "đọc số đo", "đọc câu hỏi", "gợi ý".
 * Đọc nhãn điều khiển của chính mô hình nên mô hình nào cũng dùng được, không có danh sách riêng từng bài. Câu hỏi thì trả null để đi đường Hỏi đáp AI.
 */
import {coded, controlText, fitControl, lastChange, readoutsText, type LiveControl, type LivePart, type LiveState, type ModelAct, livePace} from '../liveModel';
import {storyOf} from '../story';
import {PRESETS} from '../presets';
import {soundKey} from './pickHeard';
import {detectPreset, interpretControls, type Control} from './speechGeneric';
import {voiceParamBus} from './voiceParamBus';
import {canonSliderUnit, convert, matchUnitAt, unitFamily} from './units';
import {fold, metreFraction, parseNumberAt, tokenize} from './viNumber';

export type StoryCmd = 'ask' | 'next' | 'hint' | 'show' | 'key';
export type VoiceOrder = {acts: ModelAct[]} | {say: string} | {story: StoryCmd};

const POLITE = /^(?:(?:bay gio|nao|hay|em|cac em|co|thay|giup|may|minh|ta|chung ta|xin|vui long|cho (?:co|thay|em|minh)(?: xem)?|roi|thi|sau do|tiep theo)[\s,]+)+/;
const ASKING = /\?|bao nhieu|tai sao|vi sao|la gi|the nao(?! nao)|(?<!\w)neu (?!nhu)|thi sao|giai thich|chung minh|co phai|dung khong/;
const NOISE = new Set('cai phan chiec con hinh mo phong thi nghiem len xuong di nao lai them bot cho mot chut it ti nua gium giup voi nhe a day kia nay cua va the hien gia tri muc do'.split(' '));
const digits = (s: string) => s.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
const content = (s: string) => fold(digits(s)).replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9']+/).filter((w) => w && !NOISE.has(w));

/** mức giống giữa lời nói và một nhãn: phần chữ của nhãn được nhắc tới, cộng thêm khi cả cụm nói liền */
function like(said: string[], label: string): number {
  const w = [...new Set(content(label))];
  if (!w.length || !said.length) return 0;
  const hit = w.filter((x) => said.includes(x)).length;
  // chữ đơn ("a", "b") chỉ tính khi nhãn chỉ có chữ đơn
  if (!w.some((x) => said.includes(x) && (x.length > 1 || w.length === 1))) return 0;
  const joined = said.join(' ');
  return Math.max(hit / w.length, hit / said.length >= 1 ? 0.75 : 0) + (joined.includes(w.join(' ')) ? 0.5 : 0) + hit * 0.01;
}
function best<T>(list: T[], score: (x: T) => number, floor = 0.5): T | null {
  const q = list.map((x) => [score(x), x] as const).filter(([s]) => s >= floor).sort((a, b) => b[0] - a[0]);
  return q.length && (q.length === 1 || q[0][0] > q[1][0] + 1e-9) ? q[0][1] : null; // hai nhãn giống ngang nhau: không đoán bừa
}
const asControl = (c: LiveControl): Control => ({key: c.key, label: c.label, unit: c.unit, min: c.min ?? -Infinity, max: c.max ?? Infinity, step: c.step || 0.01});

// ------------------------------------------------------------------ tên đỉnh đọc thành lời: "a bê xê phẩy đê phẩy" → ABC'D'
const LETTER: Record<string, string> = {be: 'B', bo: 'B', xe: 'C', ce: 'C', co: 'C', de: 'D', do: 'D', e: 'E', ep: 'F', ge: 'G', gie: 'G', go: 'G', hat: 'H', ho: 'H', i: 'I', ca: 'K', ka: 'K', lo: 'L', mo: 'M', em: 'M', no: 'N', en: 'N', o: 'O', pe: 'P', po: 'P', quy: 'Q', cu: 'Q', ro: 'R', et: 'S', so: 'S', te: 'T', to: 'T', u: 'U', ve: 'V', a: 'A'};
export function spokenVertices(s: string): string | null {
  const t = s.replace(/[₁’′]/g, "'").trim();
  const written = t.replace(/\s*(?:phẩy|phảy)/giu, "'").replace(/\s+/g, '');
  if (/^(?:[A-Z]'?)+$/.test(written)) return written;
  const out = fold(t).split(/\s+/).map((w): string | null => (w === 'phay' ? "'" : /^[a-z]'?$/.test(w) ? w.toUpperCase() : /^[a-z]{2,4}'?$/.test(w) && /^[A-Z]/.test(t) && t === t.toUpperCase() ? w.toUpperCase() : LETTER[w] ?? null));
  if (out.includes(null)) return null;
  const name = out.join('');
  return /^(?:[A-Z]'?)+$/.test(name) ? name : null;
}

// ------------------------------------------------------------------ tên đọc thành lời: nhãn và lời nói đưa về cùng một dãy từ
/** kí hiệu và cách đọc của nó → một từ chung */
const SIGNS: [RegExp, string][] = [
  [/α|\ban pha\b/g, 'alpha'], [/β|\bbe ta\b/g, 'beta'], [/γ|\bgam ma\b/g, 'gamma'], [/λ|\blam ?da\b/g, 'lambda'], [/[μµ](?![a-z])|\bmuy\b/g, 'mu'], [/ω|\bo me ga\b/g, 'omega'],
  [/φ/g, 'phi'], [/θ|\bth?e ta\b/g, 'theta'], [/ρ|\bro\b/g, 'rho'], [/Δ|δ|\bden ta\b/g, 'delta'], [/ε|\bep ?si ?lon\b/g, 'epsilon'],
  [/π/g, 'pi'], [/∪/g, ' hop '], [/∩/g, ' giao '], [/\\/g, ' hieu '],
];
const SMALL: Record<string, string> = {'⁰': '0', '¹': '1', '²': '2', '³': '3', 'ˣ': 'x', 'ₐ': 'a', 'ᴬ': 'a', 'ᴮ': 'b', 'ᵃ': 'a', 'ₙ': 'n'};
const toks = (text: string): string[] => {
  let t = text.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)).replace(/[⁰¹²³ˣₐᴬᴮᵃₙ]/g, (c) => SMALL[c]).replace(/(^|[\s(=])[-−](?=\d)/g, '$1 âm ');
  t = fold(t);
  for (const [re, to] of SIGNS) t = t.replace(re, ` ${to} `);
  return tokenize(t);
};
const NUMBER_WORD: Record<string, string> = {khong: '0', mot: '1', hai: '2', ba: '3', bon: '4', nam: '5'};
/** tên chữ cái thường đọc: "ca một" = k1 */
const LETTER_NAME: Record<string, string> = {ca: 'k', ka: 'k', em: 'm', en: 'n', xe: 'c', de: 'd', be: 'b', pe: 'p', ve: 'v', quy: 'q'};
/** gộp "k một" → k1, "e a" → ea, "cốc hai" → cốc 2; chỉ khi đúng là kí hiệu hay cặp từ có trong nhãn của mô hình này */
function joinSigns(said: string[], labels: string[][]): string[] {
  const vocab = new Set(labels.flat());
  const pairs = new Set(labels.flatMap((l) => l.slice(1).map((w, i) => `${l[i]} ${w}`)));
  const out: string[] = [];
  for (let i = 0; i < said.length; i++) {
    let took = 0;
    for (let n = 4; n > 1 && !took; n--) {
      const piece = said.slice(i, i + n).map((w, k) => (NUMBER_WORD[w] && k ? NUMBER_WORD[w] : LETTER_NAME[w] ?? w));
      if (piece.length === n && !(n === 2 && pairs.has(piece.join(' '))) && (piece.every((w) => w.length === 1) || (n === 2 && /^[a-z]{1,3}$/.test(piece[0]) && /^\d$/.test(piece[1]))) && vocab.has(piece.join(''))) (out.push(piece.join('')), (took = n));
    }
    if (took) i += took - 1;
    else out.push(NUMBER_WORD[said[i]] && pairs.has(`${out[out.length - 1]} ${NUMBER_WORD[said[i]]}`) ? NUMBER_WORD[said[i]] : said[i]);
  }
  return out;
}
const GREEK_WORD = /^(?:alpha|beta|gamma|lambda|mu|omega|phi|theta|rho|delta|epsilon)\d?$/;
/** các cách đọc một nhãn: nguyên văn, bỏ ngoặc, riêng phần trong ngoặc, từng vế, bỏ kí hiệu đứng lẻ, riêng kí hiệu */
function variants(label: string): string[][] {
  const bare = label.replace(/\([^()]*(?:\([^()]*\))?[^()]*\)/g, ' ');
  const texts = [label, bare, ...[...label.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]), ...bare.split(/[·:,=]/)];
  const out = texts.map(toks);
  const main = toks(bare);
  const words = main.filter((w) => !(w.length === 1 && /[a-np-z]/.test(w)) && !GREEK_WORD.test(w));
  if (words.some((w) => w.length > 1)) out.push(words, ...(/^(?:hien|bat)$/.test(words[0]) ? [words.slice(1)] : []));
  // kí hiệu đứng thành một chữ riêng trong nhãn ("Vật trái m₁" → m1), không cắt giữa công thức (H₂O)
  out.push(...bare.split(/\s+/).map(toks).filter((w) => w.length === 1 && (GREEK_WORD.test(w[0]) || /^[a-z]{1,3}\d$/.test(w[0]))));
  return out.filter((v) => v.length);
}
const spanOf = (said: string[], v: string[]) => said.findIndex((_, i) => v.every((w, k) => said[i + k] === w));
type Hit<T> = {item: T; at: number; len: number; score: number};
/** nhãn được đọc trọn trong lời: dài nhất thắng; hai nhãn ngang nhau thì 'tie' (mơ hồ) */
function named<T>(said: string[], list: {item: T; label: string}[]): Hit<T> | 'tie' | null {
  const hits: Hit<T>[] = [];
  for (const {item, label} of list) {
    let top: Hit<T> | null = null;
    for (const [k, v] of variants(label).entries()) {
      const at = spanOf(said, v);
      const score = v.length + (k < 2 ? 0.5 : 0);
      if (at >= 0 && (!top || score > top.score)) top = {item, at, len: v.length, score};
    }
    if (top) hits.push(top);
  }
  hits.sort((a, b) => b.score - a.score);
  if (!hits.length) return null;
  return hits[1] && hits[1].score === hits[0].score ? 'tie' : hits[0];
}
/** nói trọn đúng một nhãn, không thừa chữ nào */
const whole = <T,>(said: string[], list: {item: T; label: string}[]): T[] => {
  const t = said.join(' ');
  return [...new Set(list.filter((x) => variants(x.label).some((v) => v.join(' ') === t)).map((x) => x.item))];
};

const UP = /(?<!\w)(?:tang|nang|them|keo dai|phong to|mo rong|day len|cao len|lon len|manh len|nhanh len|dai ra|to len)(?!\w)/;
const DOWN = /(?<!\w)(?:giam|ha|bot|rut ngan|thu nho|ngan lai|nho lai|nho di|yeu di|cham lai|thap xuong)(?!\w)/;
const SET = /^(?:dat|de|chinh|doi|dieu chinh|cho|keo|dua|thay)(?!\w)/;

// ------------------------------------------------------------------ số và lời đệm
/** chữ được phép đứng cạnh tên và số; còn chữ nào ngoài đây thì là câu kể, không phải lệnh */
const FILLER = new Set('cai len xuong di them bot nua mot chut it ti xiu nhe nha cho cua thay em cac xem nao giup gium voi hon a den toi con bang la ve muc lai nay bay gio hay minh chung ta muon roi vat ra vao ngay luon khoang am tru ruoi phan lan'.split(' '));
/** cụm động từ, cụm chỉ mức: chỉ là lời đệm khi đi trọn cụm ("kéo dài", "cao nhất"), không phải chữ "dài", "cao" trong tên đại lượng */
const VERBAL = /(?<!\w)(?:tang|giam|nang|ha|keo dai|phong to|mo rong|day len|cao len|lon len|manh len|nhanh len|dai ra|to len|rut ngan|thu nho|ngan lai|nho lai|nho di|yeu di|cham lai|thap xuong|(?<=^)(?:dat|de|chinh|doi|dieu chinh|keo|dua)|(?:bang|thanh)(?= \\d)|toi da|het co|lon nhat|cao nhat|toi thieu|nho nhat|thap nhat|gap doi|gap hai|gap ba|gia tri|(?:cho|giup|thay) co|(?:nhanh|cham|nang|nhe|cao|thap|dai|ngan|to|nho|lon)(?= hon| len| di| ra| lai| them))(?!\w)/g;
/** chữ của đơn vị đọc thành lời, chỉ được bỏ qua khi đứng ngay sau số */
const UNIT_WORDS = 'mm cm m km um nm g kg s ms phut gio ngay nam niu ton hec von ki lo mi li micro cro na no met giay ga me oat tren binh phuong khoi do c k lang tieng kw kwh mw w om am pe ampe tesla electron mol lit phan tram jun calo kcal oat mega cu long fara ken vin h v n a t'.split(' ');
/** đưa cách đọc đơn vị về dạng bảng đơn vị nhận ra ("mét trên giây" → m tren s) */
const unitText = (t: string[]) => t.join(' ')
  .replace(/\btren giay binh phuong\b/g, 'tren s 2').replace(/\btren giay\b/g, 'tren s').replace(/\bm khoi\b/g, 'm 3')
  .replace(/\bniu ton tren m\b/g, 'n tren m').replace(/\bkg calo\b/g, 'kcal').replace(/\bkg m\b/g, 'km').split(' ').filter(Boolean);
/** "ngắn", "từ trên", "sau đó" bỏ dấu trùng với từ số */
const notNumber = (t: string[], i: number) => /^(?:ngan|nghin)$/.test(t[i]) || (t[i] === 'tu' && /^(?:tren|duoi|trai|phai)$/.test(t[i + 1] ?? '')) || (t[i] === 'sau' && t[i + 1] === 'do');
function numberIn(t: string[], unit?: string): number | null | 'sai-don-vi' {
  for (let i = 0; i < t.length; i++) {
    if (t[i] === 'mot' && /^(?:chut|it|ti|nua|xiu)$/.test(t[i + 1] ?? '')) continue; // "một chút" không phải số 1
    if (notNumber(t, i)) continue;
    const n = parseNumberAt(t, i);
    if (!n) continue;
    let value = t[i - 1] === 'am' || t[i - 1] === 'tru' ? -n.value : n.value;
    const u = matchUnitAt(t, n.end);
    const to = canonSliderUnit(unit);
    if (t[n.end + (u?.len ?? 0)] === 'ruoi') value += 0.5;
    else if (u?.canon === 'm') value += metreFraction(t, n.end + u.len, (j) => !!matchUnitAt(t, j))?.add ?? 0;
    if (!u || !to) return value;
    return convert(value, u.canon, to) ?? (unitFamily(u.canon) === unitFamily(to) ? value : 'sai-don-vi');
  }
  return null;
}
/** bỏ các từ là số và đơn vị, còn lại phải toàn lời đệm */
const extra = (t: string[], unit = '') => {
  const units = new Set([...UNIT_WORDS, ...toks(unit)]);
  const skip = new Set<number>();
  t.forEach((_, i) => {
    const n = notNumber(t, i) ? null : parseNumberAt(t, i);
    if (!n) return;
    const u = matchUnitAt(t, n.end);
    let end = n.end + (u?.len ?? 0);
    while (units.has(t[end])) end++;
    for (let k = i; k < end; k++) skip.add(k);
  });
  return t.filter((_, i) => !skip.has(i)).join(' ').replace(VERBAL, ' ').split(' ').filter((w) => w && !FILLER.has(w));
};
/** "… lên / còn / bằng 20" là đặt thẳng, "thêm / bớt 20" là cộng trừ */
const ABSOLUTE = /(?<!\w)(?:len|den|toi|bang|thanh|xuong|con|ve)(?: den| toi| con| muc)?\s+(?:am |tru )?(?:\d|khong|mot (?!chut|it|ti|nua|xiu)|hai|ba|bon|nam|sau|bay|tam|chin|muoi)/;
/**
 * Việc đổi một đại lượng; `by` = đã đổi bao nhiêu, để "nữa" lặp lại được. Người nói đã đọc số thì `by` để ẩn
 * (việc trả ra vẫn so được như một việc đặt số thường).
 */
function setNumber(c: LiveControl, value: number, relative: boolean, spoken = false): VoiceOrder {
  const v = Number(value.toFixed(6));
  const act: ModelAct = {do: 'set', key: c.key, value: v};
  Object.defineProperty(act, 'prev', {value: c.value});
  if (relative) Object.defineProperty(act, 'by', {value: Number(((fitControl(c, v) as number) - Number(c.value)).toFixed(6)), enumerable: !spoken});
  return {acts: [act]};
}

// ------------------------------------------------------------------ lời chung chung: "nâng lên", "dốc hơn", "nhanh lên", "xoay sang trái"
const word = (re: string) => new RegExp(`(?<!\\p{L})(?:${re})(?!\\p{L})`, 'u');
/** tính từ chỉ là lệnh khi có ý so sánh, sai khiến đi theo: "cao hơn" chứ không phải "độ cao" */
const more = (re: string) => word(`(?:${re})(?= (?:hơn|lên|đi|ra|lại|xuống|thêm|bớt|nữa|vào|một|chút|tí|hẳn|gấp|nhiều))`);
interface Meaning {
  up?: RegExp;
  down?: RegExp;
  /** nhãn hợp nghĩa (đã bỏ dấu); hàng trước thắng hàng sau */
  labels: RegExp[];
  /** không điều khiển nào hợp thì làm gì với cả mô hình */
  frame?: 'turn' | 'move' | 'zoom';
}
const MEANINGS: Meaning[] = [
  {up: word('xoay|quay(?! lại| về)'), labels: [/xoay/], frame: 'turn'},
  {up: word('(?:nghiêng|dốc|lệch)(?= (?:hơn|lên|thêm|nhiều|nữa|đi|một))'), down: word('lệch ít (?:hơn|lại|đi)|thoải(?= (?:hơn|ra|đi|thêm))|(?:nghiêng|dốc) (?:ít|lại)|bớt (?:nghiêng|dốc)'), labels: [/nghieng|\bdoc\b|goc lech/, /goc/]},
  {up: word('(?:sang|qua|về(?: bên| phía)) phải|sang bên phải'), down: word('(?:sang|qua|về(?: bên| phía)) trái|sang bên trái'), labels: [/vi tri|hoanh do/], frame: 'move'},
  {up: word('(?:ra )?xa (?:ra|hơn|thêm)|ra xa'), down: word('(?:lại |vào )?gần (?:lại|hơn|thêm)|(?:lại|vào) gần'), labels: [/khoang cach/, /vi tri|\bcach\b|\bd\d?\b/, /chieu dai|do dai|doan duong/]},
  {
    up: word('nâng|lên (?:trên|cao)|cao (?:hơn|lên|thêm)|(?:đẩy|kéo|dời|dịch|đưa|chuyển)(?: \\p{L}+){0,3} lên'),
    down: word('hạ(?! sốt)|xuống (?:dưới|thấp)|thấp (?:hơn|đi|xuống|lại)|(?:đẩy|kéo|dời|dịch|đưa|chuyển)(?: \\p{L}+){0,3} xuống'),
    labels: [/do cao|chieu cao|muc nuoc|\bh\b/, /goc (?:nghieng|nang|nem|ban)/], frame: 'move',
  },
  {up: more('nặng'), down: word('nhẹ (?:hơn|đi|bớt|lại)'), labels: [/khoi luong(?! rieng)/]},
  {up: more('mạnh'), down: word('yếu(?= (?:hơn|đi|bớt|lại|xuống|thêm))|nhẹ tay|(?:ném|bắn|đá|đẩy|kéo|phóng) nhẹ'), labels: [/\bluc\b|dien ap|hieu dien the|suat dien dong|cuong do|bien do|cong suat/, /van toc (?:ban )?dau|toc do (?:ban|dau)/]},
  {up: more('nhanh'), down: more('chậm'), labels: [/van toc|toc do|tan so|gia toc/]},
  {up: more('nóng'), down: more('lạnh|nguội'), labels: [/nhiet do/]},
  {up: more('đặc'), down: more('loãng'), labels: [/nong do/]},
  {up: more('sáng'), down: more('tối'), labels: [/cuong do (?:chum )?(?:anh )?sang|cong suat/]},
  {up: more('dày'), down: more('mỏng'), labels: [/do day/]},
  {up: word('dài (?:\\p{L}+ )?(?:ra|hơn|thêm|lên)|kéo dài'), down: word('ngắn (?:\\p{L}+ )?(?:lại|hơn|đi|bớt)|rút ngắn'), labels: [/chieu dai|do dai|doan day/]},
  {up: word('(?:to|lớn|rộng) (?:ra|hơn|lên|thêm)|phóng (?:to|lớn)|mở rộng'), down: word('(?:nhỏ|bé|hẹp) (?:lại|hơn|đi)|thu (?:nhỏ|hẹp)'), labels: [/ban kinh|dien tich|the tich|chieu rong|do rong/], frame: 'zoom'},
  {up: word('nhiều (?:\\p{L}+ )?(?:hơn|lên|thêm)'), down: word('ít (?:\\p{L}+ )?(?:hơn|đi|lại)'), labels: [/^so (?!hieu)|so luong/]},
];
const OBJECTS = new Set('nem hat lech vat qua nang hinh mo khung no mat phang thau kinh lo xo day bong xe con lac nguon den binh nhin phia ben tren duoi trai phai sang qua cao thap xa gan xoay quay nghieng doc thoai sang toi dac loang nong lanh nguoi mong ngan hep be manh yeu nhanh cham nhieu dich day keo doi chuyen dua phong to thu lon rong vong nhin dung dun lam pha treo buong tay nuoc dung dich acid chat ngon lua thoi'.split(' ').concat(/axit/.source));

const NOUNS = new Set('vat mat phang thau kinh lo xo day hinh bong xe con lac qua nang'.split(' '));

/** nghĩa đầu tiên có trong câu: hướng tăng (1) hay giảm (-1) */
function meaningOf(low: string): {m: Meaning; dir: 1 | -1} | null {
  for (const m of MEANINGS) {
    const d = m.down?.exec(low);
    const u = m.up?.exec(low);
    if (!d && !u) continue;
    let dir: 1 | -1 = d ? -1 : 1;
    if (m.frame === 'turn') dir = /trái|ngược|xuống/.test(low) ? -1 : 1;
    else if (/(?<!\p{L})(?:bớt|giảm|đỡ)(?!\p{L})/u.test(low) && !/bớt (?:nghiêng|dốc)/.test(low)) dir = -1;
    return {m, dir};
  }
  return null;
}

function looseOrder(text: string, s: string, st: LiveState): VoiceOrder | null {
  const low = text.normalize('NFC').toLowerCase().replace(/[.!“”"]/g, ' ').replace(/\s+/g, ' ').trim();
  const hit = meaningOf(low);
  if (!hit || /(?<!\w)(?:thi|khi|neu|se|vi|nen|cang|dang|khong|dung|chua)(?!\w)/.test(s)) return null;
  const {m, dir} = hit;
  const t = toks(s);
  const known = new Set([...st.controls.flatMap((c) => toks(c.label)), ...toks(st.title)]);
  const unknown = extra(t.join(' ').replace(/\bgoc nhin\b/, 'nhin').split(' ')).filter((w) => !OBJECTS.has(w));
  if (unknown.some((w) => !known.has(w))) return null;
  const small = /một (?:chút|tí|ít|xíu)|chút xíu|nhè nhẹ|nhẹ(?! (?:hơn|đi|bớt|lại))/.test(low);
  const large = /hẳn|thật nhiều|rất nhiều|nhiều(?! (?:hơn|lên|thêm))|(?<!^)mạnh(?! (?:hơn|lên|thêm|đi))/.test(low) && !small;
  const level = small ? 0 : large ? 2 : 1;
  const n = numberIn(unitText(t).filter((w, i, a) => !(w === 'mot' && a[i + 1] === 'vong')));
  const spoken = typeof n === 'number' && !/gấp|lần/.test(low) ? n : null;
  const units = t.flatMap((_, i) => {
    const q = parseNumberAt(t, i);
    const u = q && matchUnitAt(t, q.end);
    return u ? [unitFamily(u.canon)] : [];
  });
  const frame = /(?<!\p{L})(?:khung|mô hình|góc nhìn|cả hình)(?!\p{L})/u.test(low);
  const nums = st.controls.filter((c) => c.kind === 'number' && (!units.length || unitFamily(canonSliderUnit(c.unit) ?? '') === units[0]));
  let fit: LiveControl[] = [];
  // hình không xoay được thì "xoay" là đổi góc
  const tiers = m.frame === 'turn' && !st.canTurn && !t.includes('hinh') ? [...m.labels, /goc/] : m.labels;
  if (!frame) for (const re of tiers) if ((fit = nums.filter((c) => re.test(fold(c.label)))).length) break;
  if (fit.length > 1) {
    // nêu vật thì thu hẹp theo chữ của nhãn: "nâng vật trái lên"
    const own = (c: LiveControl) => new Set(toks(c.label).filter((w) => t.includes(w) && !FILLER.has(w))).size;
    const top = Math.max(...fit.map(own));
    if (top > 0) fit = fit.filter((c) => own(c) === top);
  }
  if (fit.length > 1) return ask(st, fit, {value: spoken !== null && ABSOLUTE.test(s) ? spoken : null, dir, by: spoken});
  if (fit.length === 1) {
    const c = fit[0];
    const mine = new Set([...toks(c.label), ...toks(st.title)]);
    if (unknown.some((w) => !mine.has(w))) return null; // nêu tên một đại lượng khác: không đổi nhầm
    const [lo, hi, v] = [c.min ?? 0, c.max ?? 1, Number(c.value)];
    if (/gấp đôi|(?:gấp|lên) (?:hai|2) lần/.test(low)) return setNumber(c, dir > 0 ? v * 2 : v / 2, true);
    if (spoken !== null && (m.frame !== 'turn' || /(?<!\w)bang (?:am )?\d/.test(s)) && ABSOLUTE.test(s)) return setNumber(c, spoken, false);
    const d = spoken !== null ? Math.abs(spoken) : Math.max(c.step ?? 0, (hi - lo) * [0.05, 0.15, 0.35][level]);
    return setNumber(c, v + dir * d, true, spoken !== null);
  }
  if (m.frame === 'turn' && st.canTurn) {
    const vertical = /(?:lên|xuống)/.test(low);
    const turns = /nửa vòng/.test(low) ? 180 : /(?:một|1) vòng/.test(low) ? 360 : spoken ?? [10, 30, 60][level];
    const a = (dir * Math.abs(turns) * Math.PI) / 180;
    return {acts: [{do: 'turn', yaw: vertical ? 0 : a, pitch: vertical ? -a : 0}]};
  }
  if (m.frame === 'move') {
    const d = dir * (spoken !== null ? Math.abs(spoken) : [40, 100, 200][level]);
    const side = m.labels[0].source.startsWith('vi tri');
    return {acts: [{do: 'move', dx: side ? d : 0, dy: side ? 0 : -d}]}; // trục y của bảng hướng xuống
  }
  if (m.frame === 'zoom') {
    const k = /gấp đôi/.test(low) ? 2 : [1.1, 1.25, 1.6][level];
    return {acts: [{do: 'zoom', k: dir > 0 ? k : Number((1 / k).toFixed(4))}]};
  }
  return null;
}

/** "nữa", "tiếp đi", "thêm chút nữa": làm lại việc vừa làm */
function repeatOrder(s: string, st: LiveState, last?: ModelAct[]): VoiceOrder | null {
  if (!last?.length) return null;
  // "tăng thêm chút nữa", "giảm bớt": không nêu tên thì vẫn là đại lượng vừa chỉnh
  const way = s.match(/^(tang|giam)(?: them| bot| tiep)?(?: mot)?(?: chut| ti| it| xiu)?(?: nua| tiep| len| xuong| di| nao| nhe)*$/)?.[1];
  if (!way && !/^(?:(?:them|lam|cu) )?(?:(?:mot )?(?:chut|ti|it|xiu) )?(?:nua|tiep(?: tuc)?(?: nua)?)(?: di| nao| nhe)*$|^(?:tiep|tiep tuc) (?:di|nao)$|^them (?:di|nua|chut)(?: di| nao| nhe)*$/.test(s)) return null;
  const acts = last.flatMap((a): ModelAct[] => {
    if (a.do === 'turn' || a.do === 'move' || a.do === 'zoom' || a.do === 'undo') return way ? [] : [a];
    if (a.do !== 'set' || !a.by) return [];
    const c = st.controls.find((q) => q.key === a.key && q.kind === 'number');
    const o = c && setNumber(c, Number(c.value) + (way ? Math.abs(a.by) * (way === 'tang' ? 1 : -1) : a.by), true);
    return o && 'acts' in o ? o.acts : [];
  });
  return acts.length ? {acts} : null;
}

/** "tăng / giảm / đặt <tên> <số>", "<tên> bằng <số>", "bớt đi 5 độ" */
function numberOrder(text: string, s: string, st: LiveState): VoiceOrder | null {
  const nums = st.controls.filter((c) => c.kind === 'number');
  if (!nums.length || /^(?:khong|dung|chua) /.test(s)) return null;
  const labels = st.controls.flatMap((c) => [toks(c.label), ...(c.options ?? []).map(([, l]) => toks(l))]);
  let said = joinSigns(toks(s), labels);
  const meant = meaningOf(text.normalize('NFC').toLowerCase());
  let c: LiveControl | null = null;
  const exact = named(said, nums.map((q) => ({item: q, label: q.label})));
  if (exact === 'tie') return null;
  if (exact) {
    c = exact.item;
    said = [...said.slice(0, exact.at), ...said.slice(exact.at + exact.len)];
  } else if (meant) return null; // "nâng vật lên", "dốc hơn": hiểu theo nghĩa, không theo chữ trùng trong nhãn
  else {
    // gọi tên gần đủ: theo các từ của nhãn được nhắc tới
    const words = [...new Set([...content(said.join(' ').replace(UP, ' ').replace(DOWN, ' ').replace(SET, ' ')), ...said])];
    c = best(nums, (q) => like(words, q.label));
    if (c) {
      const label = toks(c.label);
      const own = new Set([...label, ...content(c.label)]);
      let at = -1;
      for (const w of said.filter((x) => own.has(x) && !FILLER.has(x))) if ((at = label.indexOf(w, at + 1)) < 0) return null;
      // "tăng điện trở" khi còn R₁, R₂ cùng đơn vị mà nhãn chỉ là kí hiệu: chưa rõ điện trở nào
      const sign = nums.some((q) => q !== c && q.unit && q.unit === c!.unit && toks(q.label).length === 1);
      if (sign && content(c.label).some((w) => w.length > 1 && !said.includes(w))) return null;
      said = said.filter((w) => !own.has(w));
    } else if ((UP.test(s) || DOWN.test(s)) && !content(said.join(' ').replace(UP, ' ').replace(DOWN, ' ').replace(/\d.*$/, '')).filter((w) => !FILLER.has(w)).length) {
      // không gọi tên: theo đơn vị ("thêm 2 kg"), hoặc mô hình chỉ có một đại lượng
      const unit = said.flatMap((_, i) => {
        const q = parseNumberAt(said, i);
        const u = q && matchUnitAt(said, q.end);
        return u ? [unitFamily(u.canon)] : [];
      })[0];
      const fit = unit ? nums.filter((q) => unitFamily(canonSliderUnit(q.unit) ?? '') === unit) : nums.length === 1 ? nums : [];
      if (fit.length === 1) c = fit[0];
    }
  }
  said = unitText(said);
  // gọi đúng tên rồi thì còn được kèm từ chỉ vật ("hạ góc nghiêng mặt phẳng xuống"); gọi gần đúng thì không thừa chữ nào
  if (!c || extra(said, c.unit).some((w) => !(exact && meant && NOUNS.has(w)))) return null;
  const rest = said.join(' ');
  let [up, down] = [UP.test(rest), DOWN.test(rest)];
  if (meant && !up && !down) [up, down] = [meant.dir > 0, meant.dir < 0];
  const [lo, hi, v] = [c.min ?? 0, c.max ?? 1, Number(c.value)];
  if (/toi da|het co|lon nhat|cao nhat/.test(rest)) return setNumber(c, hi, false);
  if (/toi thieu|nho nhat|thap nhat/.test(rest)) return setNumber(c, lo, false);
  if (/mot nua|con nua|(?:di|xuong) (?:hai|2) lan/.test(rest)) return setNumber(c, v / 2, true, true);
  if (/gap doi|gap hai|(?:len )?(?<!\d )(?:hai|2) lan/.test(rest)) return setNumber(c, v * 2, true, true);
  if (/gap ba|len (?:ba|3) lan/.test(rest)) return setNumber(c, v * 3, true, true);
  const n = numberIn(said, c.unit);
  if (n === 'sai-don-vi') return null;
  if (n !== null && (!(up || down) || ABSOLUTE.test(rest))) return setNumber(c, n, false); // ngoài thang: để mô hình báo thang từ đâu tới đâu
  if (!(up || down)) return null;
  const small = /mot chut|mot ti|mot it|chut xiu/.test(rest) || /nhẹ(?! (?:hơn|đi))/i.test(text);
  const large = /hẳn|thật nhiều|rất nhiều/i.test(text);
  const d = n ?? Math.max(c.step ?? 0, (hi - lo) * (small ? 0.05 : large ? 0.35 : 0.15));
  return setNumber(c, v + (down ? -d : d), true, n !== null);
}

/** "chọn <nhãn>", "chuyển sang <nhãn>", "<tên điều khiển> <nhãn>", hay chỉ nói nhãn khi đủ rõ */
function choiceOrder(f: string, st: LiveState): VoiceOrder | null {
  const s = f.replace(POLITE, '');
  const ctls = st.controls.filter((q) => q.kind === 'choice');
  if (!ctls.length) return null;
  const pick = s.match(/^(?:chon|chuyen(?: sang)?|doi(?: sang| thanh)?|xem|sang(?! hon| len)|che do|dung|lay|mo|cho)\s+(.+)$/);
  const labels = ctls.flatMap((q) => [toks(q.label), ...(q.options ?? []).map(([, l]) => toks(l))]);
  let body = joinSigns(toks(pick ? pick[1] : s), labels);
  while (body.length > 1 && /^(?:di|nao|nhe|len|xem)$/.test(body[body.length - 1])) body = body.slice(0, -1);
  const opts = ctls.flatMap((q) => (q.options ?? []).map(([k, l]) => ({item: `${q.key}\n${k}`, label: l})));
  const set = (item: string): VoiceOrder => ({acts: [{do: 'set', key: item.split('\n')[0], value: item.split('\n')[1]}]});
  // đọc trọn một nhãn nhiều chữ (kể cả nhãn mở đầu bằng "đổi", "máy", "rơi"), hoặc "chọn <nhãn>"
  const said0 = joinSigns(toks(f), labels);
  const bare = said0.length > 1 ? whole(said0, opts) : [];
  const all = bare.length ? bare : pick ? whole(body, opts) : [];
  if (all.length) return all.length === 1 ? set(all[0]) : null;
  // "xe hai là xe máy": tên điều khiển rồi mới tới lựa chọn
  for (const q of ctls)
    for (const v of variants(q.label))
      if (spanOf(body, v) === 0 && body.length > v.length) {
        const rest = body.slice(v.length).filter((w, i) => i || !/^(?:la|thanh|sang)$/.test(w));
        const got = whole(rest, opts.filter((o) => o.item.startsWith(`${q.key}\n`)));
        if (got.length === 1) return set(got[0]);
      }
  if (!pick) return null;
  const said = content(body.join(' ').replace(/^(?:sang|thanh|truong hop|che do|loai)\s+/, ''));
  const o = best(opts, (x) => like(said, x.label), 0.6);
  return o ? set(o.item) : null;
}

/** quy trình từng bước: "bước tiếp theo", "bước trước", "sang bước 3" */
function stepOrder(f: string, st: LiveState): VoiceOrder | null {
  const c = st.controls.find((q) => q.key === 'step' && q.options);
  if (!c) return null;
  const s = f.replace(/(?: di| nao| nhe| nua)+$/, '');
  const n = c.options!.length;
  const to = (k: number): VoiceOrder => ({acts: [{do: 'set', key: 'step', value: String(Math.max(1, Math.min(n, k)))}]});
  if (/^(?:(?:sang|chuyen|qua|xem|den) )?(?:tiep theo|ke tiep)$|^(?:(?:sang|chuyen|qua|xem|den) )?buoc (?:sau|tiep theo|ke tiep|tiep)$/.test(s)) return to(Number(c.value) + 1);
  if (/^(?:(?:quay lai|tro lai|lui ve|lui lai|xem|sang|ve) )?buoc (?:truoc(?: do)?|vua roi)$|^lui(?: lai)?(?: mot buoc)?$/.test(s)) return to(Number(c.value) - 1);
  const m = s.match(/^(?:(?:sang|chuyen(?: sang| den)?|xem|den|toi|quay lai|tro lai|quay ve|chon|chieu|cho xem) )?buoc (?:thu |so )?(\S+(?: \S+)?)$/);
  if (!m) return null;
  if (/^(?:dau|dau tien)$/.test(m[1])) return to(1);
  if (/^(?:cuoi|cuoi cung)$/.test(m[1])) return to(n);
  const t = tokenize(m[1].replace(/^tu$/, 'bon').replace(/^nhat$/, 'mot'));
  const k = parseNumberAt(t, 0);
  return k && k.end === t.length && k.value >= 1 && k.value <= n ? to(k.value) : null;
}

export function voiceOrder(text: string, st: LiveState | null, find: (name: string) => LivePart | null, last?: ModelAct[]): VoiceOrder | null {
  const f = fold(text).replace(/[“”".!]/g, ' ').replace(/\s+/g, ' ').trim();
  const s = f.replace(POLITE, '');
  const bare = content(s.replace(/^(?:chay|bat dau|phat|tiep tuc|dung|tam dung|ngung|dat lai|lam lai|tu dau|ve ban dau|ve luc dau|tra ve)+/g, '').replace(/(?<!\w)tiep(?: tuc)?(?!\w)/g, ' '));
  const story = st?.stories.map(storyOf).find(Boolean) ?? null;

  if (story && /^(?:doc|dat|cho|hoi|ra)?\s*(?:mot )?cau hoi(?: goi mo)?(?: di| nao)?$/.test(s)) return {story: 'ask'};
  if (story && /^(?:doc |cho |sang )?cau (?:hoi )?(?:khac|tiep|tiep theo|ke tiep)$/.test(s)) return {story: 'next'};
  if (story && /^(?:cho |xin |doc )?(?:mot )?goi y(?: di| nua| nao)?$/.test(s)) return {story: 'hint'};
  if (story && /^(?:xem|chi|hien|minh hoa)(?: dap an| ket qua| cau tra loi)? tren (?:hinh|mo hinh)$/.test(s)) return {story: 'show'};
  if (story && /^(?:doc |xem |cho )?(?:y chinh|dap an|ket luan)$/.test(s)) return {story: 'key'};
  if (st && /^(?:doc|cho biet|bao)? ?(?:cac |lai )?(?:so do|so lieu|ket qua|gia tri)(?: hien tai| luc nay| tren hinh)?$/.test(s)) return {say: readoutsText(st) || 'Mô hình này chưa có số đo để đọc.'};
  if (st && /^(?:doc |hay )?(?:mo ta|ta|dien ta)(?: lai| hinh| mo hinh| hien tuong| thi nghiem| nay| tren bang| dang mo| di| cho (?:cac )?(?:em|ban|lop))*$/.test(s))
    return {say: [st.title, story?.see, st.tell && `Đang diễn ra: ${st.tell}`, st.why ?? story?.happen, `Lúc này: ${st.controls.map((c) => `${c.label} ${controlText(c)}`).join(', ')}`, readoutsText(st)].filter(Boolean).join('. ')};
  if (ASKING.test(f)) return null;

  if (/^(?:bo|tat|thoi|xoa)(?: phan)? ?(?:lam noi|danh dau|to mau|to sang|highlight)/.test(s)) return {acts: [{do: 'clear'}]};
  const stepped = st && stepOrder(f, st);
  if (stepped) return stepped;
  if (st && /^(?:cho )?(?:mo hinh |thi nghiem )?(?:chay|phat|bat dau) lai(?: tu dau| mo hinh| thi nghiem| di| nao)*$/.test(s)) return {acts: [{do: 'reset'}, ...(st.canRun ? [{do: 'run', on: true} as ModelAct] : [])]};
  if (st?.canRun && /^(?:cho )?(?:mo hinh |thi nghiem )?(?:chay|bat dau|phat|tiep tuc)(?!\w)/.test(s) && !bare.length) return {acts: [{do: 'run', on: true}]};
  if (st?.canRun && /^(?:cho )?(?:mo hinh |thi nghiem )?(?:dung|tam dung|ngung)(?!\w)/.test(s) && !bare.length) return {acts: [{do: 'run', on: false}]};
  if (st && /^(?:dat lai|lam lai|tra ve|dua ve|quay ve|quay lai|tro ve|ve|reset)(?: mo hinh| tu dau| ban dau| luc dau| nhu cu| nhu ban dau| nhu luc dau| di)*$/.test(s) && !/^(?:ve|quay lai|quay ve|tro ve)(?: di)?$/.test(s)) return {acts: [{do: 'reset'}]};

  // ---- làm nổi một phần
  const mk = s.match(/^(?:lam noi(?: bat)?|to (?:dam|sang|mau|do)|chi (?:ra|vao|cho)|danh dau|highlight|nhan manh|cho (?:thay|xem))\s+(.+)$/);
  if (mk) {
    const raw = text.trim().split(/\s+/).slice(-mk[1].split(' ').length).join(' ').replace(/[.!]+$/, '');
    const noun = /^(?:(?:cho (?:cô|thầy|em) )?(?:điểm|đoạn(?: thẳng)?|cạnh|đường(?: thẳng| chéo)?|tam giác|tứ giác|mặt phẳng|mặt|thiết diện|góc)\s+)/iu;
    const angle = /^góc\s/iu.test(raw) ? 'góc ' : '';
    const name = spokenVertices(raw.replace(noun, ''));
    const got = name ? find(angle + name) : /lon nhat/.test(mk[1]) ? find(raw) : null;
    if (got) return {acts: [{do: 'mark', part: got.id}]};
    const said = content(mk[1]);
    const part = st && (partNamed(mk[1], st) ?? best(st.parts, (x) => like(said, x.label)));
    if (part) return {acts: [{do: 'mark', part: part.id}]};
  }
  if (!st) return null;

  // ---- bật tắt
  const sw = s.match(/^(bat|hien|mo|dong|tat|an|giau)\s+(.+)$/);
  if (sw) {
    const toggles = st.controls.filter((q) => q.kind === 'toggle');
    const exact = named(joinSigns(toks(sw[2]), toggles.map((q) => toks(q.label))), toggles.map((q) => ({item: q, label: q.label})));
    const c = exact && exact !== 'tie' ? exact.item : best(toggles, (q) => like(content(sw[2]), q.label));
    if (c) return {acts: [{do: 'set', key: c.key, value: (/(?<!\w)(?:khoa|cong tac|mach)(?!\w)/.test(sw[2]) ? /^(?:bat|hien|dong)$/ : /^(?:bat|hien|mo)$/).test(sw[1]) ? 1 : 0}]};
  }

  const number = repeatOrder(s, st, last) ?? numberOrder(text, s, st);
  if (number) return number;
  const chosen = choiceOrder(f, st);
  if (chosen) return chosen;

  // ---- "chọn / xem / chỉ <bộ phận>"
  const see = s.match(/^(?:chon|xem|chi|bam(?: vao)?|cham(?: vao)?)\s+(.+)$/);
  const part = see && partNamed(see[1], st);
  if (part) return {acts: [{do: 'mark', part: part.id}]};
  return looseOrder(text, s, st);
}

/** bộ phận được gọi đúng tên (bỏ lời đệm hai đầu) */
function partNamed(said: string, st: LiveState): LivePart | null {
  const parts = st.parts.map((x) => ({item: x, label: x.label}));
  // thử nguyên văn trước: "não", "các" bỏ dấu trùng lời đệm ("nào", "các")
  for (const t of [said, said.replace(/^(?:vao |ra )?(?:bo phan |phan |o |cac )?/, '').replace(/(?: di| nao| nhe| len)+$/, '')]) {
    const got = whole(toks(t), parts);
    if (got.length === 1) return got[0];
  }
  return null;
}

/**
 * Lời đang nói có phải lệnh cho mô hình đang mở không (hỏi ngay trong lúc nghe). Đặt số tuyệt đối thì để đường cũ, nó chỉnh theo từng chữ đang nói;
 * gọi tên một mô hình khác ("mở con lắc đơn") cũng để đường cũ.
 */
export function isOrder(text: string, st: LiveState | null, find: (name: string) => LivePart | null, last?: ModelAct[]): boolean {
  const o = voiceOrders(text, st, find, last);
  if (!o) return false;
  if (!('acts' in o) || (st && exactOrder(text, st))) return true;
  // mô hình không nhận số đẩy thẳng theo từng chữ: mọi việc đều phải làm như một lệnh
  if (st && !voiceParamBus.listens(st.id)) return true;
  const s = fold(text);
  // "chuyển sang sóng dừng cho cô" khi đang mở bài sóng: chọn trong mô hình này
  if (st && o.acts.some((a) => a.do === 'set' && typeof a.value === 'string') && detectPreset(text) === st.id) return true;
  if (/(?<!\w)(?:mo|xem|hien|dung|ve|cho)(?!\w)/.test(s) && o.acts.some((a) => a.do === 'set') && detectPreset(text) && !UP.test(s) && !DOWN.test(s)) return false;
  if (o.acts.some((a) => a.do !== 'set' || typeof a.value === 'string') || UP.test(s) || DOWN.test(s) || /(?<!\w)(?:bat|tat|an|hien)(?!\w)/.test(s)) return true;
  // "bước sóng 500 nm" khi đang mở giao thoa: đại lượng của mô hình này, không phải tên mô hình khác
  const other = detectPreset(text);
  if (other && st && other !== st.id && !st.id.startsWith('DRAWN_')) return true;
  // đặt số tuyệt đối mà đường đọc từng chữ không ra đúng như vậy (nhãn có chữ số, kí hiệu đọc thành lời, nói bằng tính từ…) thì cũng là lệnh
  const read = interpretControls(text, (st?.controls ?? []).filter((c) => c.kind === 'number').map(asControl), st?.id ?? '')?.params ?? {};
  return Object.keys(read).length !== o.acts.length || !o.acts.every((a) => a.do === 'set' && read[a.key] === a.value);
}

/** lệnh mà bảng phải hỏi lại "đổi cái nào?" */
export function isUnsure(text: string, st: LiveState | null, find: (name: string) => LivePart | null, last?: ModelAct[]): boolean {
  const open = pending;
  const o = st ? voiceOrders(text, st, find, last) : null;
  pending = open;
  return !!o && 'say' in o && o.say.startsWith('Thầy cô muốn đổi ');
}

/** động từ mở đầu một việc; đứng sau "tốc độ, góc, cho…" thì là một phần của việc trước ("tăng tốc độ quay") */
const NEXT_VERB = /(?<=\s)(?<!(?:đừng|cho|nó|hãy|để|bắt đầu|tiếp|không|chưa|được|làm|phóng|thêm|lại)\s)(?=(?:tăng|giảm|(?<!(?:độ|góc|tốc|vận|trục|chiều|đang)\s)(?:xoay|quay|chạy|nâng|hạ)|phóng to|thu nhỏ|dừng|bật|tắt|chọn|chuyển sang|đưa|đẩy|kéo|đặt|nặng (?:hơn|thêm)|nhẹ hơn|to (?:hơn|lên)|nhỏ (?:hơn|lại)|nhanh (?:hơn|lên)|chậm lại)(?!\p{L}))/giu;

/** Nói liền một hơi, máy nghe không chấm câu ("tăng biên độ tăng thêm chút nữa dừng lại"): cắt ở động từ, việc sau tính từ kết quả việc trước. */
function chained(text: string, st: LiveState, find: (name: string) => LivePart | null, last?: ModelAct[]): ModelAct[] | null {
  const found = [...text.matchAll(NEXT_VERB)].map((m) => m.index!).filter((i) => i > 0);
  if (!found.length) return null;
  const labels = [...st.controls.flatMap((c) => [c.label, ...(c.options ?? []).map(([, l]) => l)]), ...st.parts.map((x) => x.label)].map((l) => ` ${fold(l)} `);
  const cuts = found.filter((i) => {
    const [a, b] = [text.slice(0, i).trim().split(/\s+/).pop()!, text.slice(i).split(/\s+/)[0]];
    return !labels.some((l) => l.includes(` ${fold(a)} ${fold(b)} `));
  });
  if (!cuts.length) return null;
  const at = [0, ...cuts, text.length];
  const acts: ModelAct[] = [];
  let now = st;
  let prev = last;
  for (let i = 1; i < at.length; i++) {
    const o = voiceOrder(text.slice(at[i - 1], at[i]).trim(), now, find, prev);
    if (!o || !('acts' in o)) return null;
    prev = o.acts;
    acts.push(...o.acts);
    now = {...now, controls: now.controls.map((c) => o.acts.reduce((q, a) => (a.do === 'set' && a.key === q.key ? {...q, value: a.value} : q), c))};
  }
  return acts;
}

/** Cách gọi đời thường → tên trên mô hình: "ngắt công tắc" → "mở khóa", "vật hai nặng 3 kg" ↔ "m2 bằng 3 kg". */
function everyday(text: string, st: LiveState): string {
  const NTH: Record<string, string> = {một: '1', hai: '2', ba: '3', '1': '1', '2': '2', '3': '3'};
  const labels = st.controls.map((c) => fold(c.label).replace(/[₁₂₃]/g, (d) => '123'['₁₂₃'.indexOf(d)]));
  const mass = labels.some((l) => /(?<!\w)m ?[12](?!\w)/.test(l));
  const thing = labels.some((l) => /vat [12](?!\w)/.test(l));
  let t = text
    .replace(/(?<!\p{L})(?:ngắt|tắt|mở|nhả)\s+(?:cái\s+)?(?:khóa|khoá|công tắc|cầu dao)(?!\p{L})/giu, 'mở khóa')
    .replace(/(?<!\p{L})(?:bật|đóng|gạt)\s+(?:cái\s+)?(?:khóa|khoá|công tắc|cầu dao)(?!\p{L})/giu, 'đóng khóa');
  if (mass && !thing) t = t.replace(/(?<!\p{L})(?:khối lượng (?:của )?)?vật (một|hai|ba|[123])(?!\p{L})(?:\s+(?:nặng|có khối lượng))?(?:\s+(?:là|bằng))?(?=\s+\d)/giu, (_, n: string) => `m${NTH[n.toLowerCase()]} bằng`);
  if (thing && !mass) t = t.replace(/(?<!\p{L})m\s?(một|hai|ba|[123])(?!\p{L})(?:\s+(?:là|bằng))?(?=\s+\d)/giu, (_, n: string) => `vật ${NTH[n.toLowerCase()]} bằng`);
  return t.replace(/(?<=(?<!\p{L})vật [123]\s+)nặng(?=\s+\d)/giu, 'bằng');
}

/** Nhiều việc trong một câu: "chọn thấu kính phân kì rồi tăng tiêu cự"; thiếu một việc hiểu được thì coi như chưa hiểu cả câu. */
function strictOrders(text: string, st: LiveState | null, find: (name: string) => LivePart | null, last?: ModelAct[]): VoiceOrder | null {
  if (st) text = everyday(text, st);
  const run = st && chained(text.replace(/\s*(?:[;,.](?!\d)|(?<!\p{L})(?:rồi|sau đó|đồng thời|và)(?!\p{L}))\s*/giu, ' ').trim(), st, find, last);
  if (run) return {acts: run};
  const one = voiceOrder(text, st, find, last);
  const parts = text.split(/\s*(?:;|,(?!\d)|(?<!\p{L})(?:rồi|sau đó|đồng thời|và)(?!\p{L}))\s*/iu).filter((x) => x.trim());
  if (parts.length < 2) return one;
  const each = parts.map((x) => voiceOrder(x, st, find, last));
  if (each.every((x): x is {acts: ModelAct[]} => !!x && 'acts' in x)) return {acts: each.flatMap((x) => x.acts)};
  return one;
}

// ------------------------------------------------------------------ nói lại cho đúng: hoàn tác, tự sửa, câu có lời đệm, nghe lệch âm
const UNDO = /^(?:(?:sai|nham)(?: roi)? )?(?:(?:cho (?:co|thay|em) )?(?:hoan tac|undo)(?: lai)?(?: (?:di|nhe|nao|cai vua roi|buoc vua roi|lan nua|them lan nua|nua))*|(?:thoi |a |oi )*(?:quay|tra|tro|dua|doi)(?: lai| ve)? (?:lai |ve )?(?:nhu (?:cu|truoc(?: do| day)?|luc nay|vua nay|the cu)|so cu|gia tri cu|cai cu|luc truoc|luc nay)(?: di| nhe)?|(?:ve|lay lai|de lai)(?: lai)? (?:nhu (?:cu|truoc|luc nay|vua nay)|so cu|gia tri cu|cai cu)(?: di| nhe)?|(?:bo|huy)(?: cai| buoc| lan| thay doi| lenh| so)? vua (?:roi|xong|nay|doi|chinh|lam)(?: di| nhe)?)$|^(?:sai|nham)(?: roi)? (?:quay|tro|tra)(?: lai| ve)?(?: di)?$/;
const plainText = (s: string) => fold(s).replace(/[“”".!?]|[,;](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();

const word2 = (re: string) => new RegExp(`(?<![\\p{L}\\d])(?:${re})(?![\\p{L}\\d])`, 'gu');
/** lời ngập ngừng, lời xưng hô, lời xin phép: bỏ đi không đổi ý câu */
const HEDGE = word2('ờ+m?|ừ+m?|ơ|ạ|à|ôi|ấy|nhé|nha|nhá|nhỉ|đấy|hen|hỉ|hè|nghen|chừ|(?<=(?:nhé|nha) )cả lớp|là (?:được|xong|đẹp|vừa)(?=\\s*$)|(?:cô|thầy|em) ơi|xem nào|xem sao|xem (?:thế|ra) nào|cho (?:cô|thầy) xem|thử xem|thử|được không(?: nào| các em)?|được chưa|(?:cho|giúp|giùm) (?:cô|thầy|em|mình|tôi|tui|các em)(?: xem| thấy| nhìn)?|(?:cô|thầy|tôi|tui|mình) muốn|mấy em|luôn|với(?=\\s*$)|giùm|giúp|hộ|cái|bây giờ(?: thì)?|cho các em (?:xem|thấy|nhìn)|một cái');
/** có các chữ này thì là lời giảng, lời hỏi, không phải lệnh */
const TALK = word2('thì|khi|nếu|vì|nên|càng|đang|sẽ|đã|vừa|chưa|không|đừng|thấy|rất|cũng|mà|sao|gì|đâu|mấy|hơn (?=\\d|âm|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)');
const TALK_ONE = new RegExp(TALK.source, 'u');
const tidy = (text: string) =>
  text.normalize('NFC').toLowerCase().replace(/[“”"!?]|\.(?!\d)|[,;](?!\d)/g, ' ').replace(HEDGE, ' ')
    .replace(/(?<![\p{L}])thì\s+(?=(?:cho|để|đặt|chỉnh|tăng|giảm|kéo|đưa|nâng|hạ|là|bằng)(?![\p{L}]))/gu, ' ')
    .replace(/\s+/g, ' ').trim();

/** chữ của lệnh (đã bỏ dấu), không phải tên đại lượng */
const SOFT = new Set('thanh lay thoi dat de chinh doi keo dua thay la cung cho no them'.split(' '));
const VERB = /(?<!\w)(?:lay(?= bang)|tang|giam|dat|de|chinh|doi|keo|dua|nang|ha|cho|thay|them|bot|dieu chinh)(?!\w)/;
let vocabAll: Set<string> | null = null;
/** chữ của mọi đại lượng trong mọi mô hình: chữ lạ trùng vào đây là đang nói về đại lượng khác */
const quantityWords = () => (vocabAll ??= new Set(Object.values(PRESETS).flatMap((p) => {
  const d = p.data as {sliders?: {label: string}[]; params?: {label: string}[]};
  return [...(d.sliders ?? d.params ?? []).flatMap((c) => toks(c.label)), ...toks(p.title)];
}).concat(toks('riêng âm kết quả trung bình câu bài trang tiết phút học sinh bạn tổ nhóm điểm lớp'))));

/** "độ dốc" → tên đang có trên mô hình */
const SAME: [string, string][] = [['độ nghiêng', 'góc nghiêng'], ['độ dốc', 'góc nghiêng'], ['cân nặng', 'khối lượng'], ['sức nặng', 'khối lượng'], ['tốc độ', 'vận tốc'], ['vận tốc', 'tốc độ'], ['độ dài', 'chiều dài'], ['chiều dài', 'độ dài'], ['chiều cao', 'độ cao'], ['độ cao', 'chiều cao'], ['điện áp', 'hiệu điện thế'], ['chiều rộng', 'độ rộng'], ['bề dày', 'độ dày']];
/** nghe lệch âm (x/s, ch/tr, d/gi/r, l/n, n/ng) và gọi bằng từ cùng nghĩa → chữ trên nhãn của mô hình này */
function repair(t: string, st: LiveState): string {
  const labels = st.controls.flatMap((c) => [c.label, ...(c.options ?? []).map(([, l]) => l)]).map((l) => l.normalize('NFC').toLowerCase());
  for (const [said, label] of SAME) if (t.includes(said) && !labels.some((l) => l.includes(said)) && labels.some((l) => l.includes(label))) t = t.replace(said, label);
  const vocab = labels.flatMap((l) => l.split(/[^\p{L}]+/u)).filter((w) => w.length > 1);
  const known = new Set(vocab.map(fold));
  const key = (w: string) => soundKey(w).replace(/^l/, 'n');
  const hasNumber = tokenize(t).some((_, i, a) => !!parseNumberAt(a, i));
  return t.split(' ').map((w) => {
    const f = fold(w);
    // chữ đúng là chữ của một đại lượng khác ("cạnh", "gia tốc") thì không sửa thành chữ gần âm
    if (!/^\p{L}+$/u.test(w) || known.has(f) || (!hasNumber && quantityWords().has(f)) || SOFT.has(f) || FILLER.has(f) || VERB.test(f) || parseNumberAt([f], 0)) return w;
    const hits = [...new Set(vocab.filter((v) => key(v) === key(w)).map(fold))];
    return hits.length === 1 ? vocab.find((v) => fold(v) === hits[0])! : w;
  }).join(' ');
}

// ---- hỏi lại: nhớ việc đang dở để câu trả lời ngắn kế tiếp làm nốt
type Intent = {value: number | null; dir: 1 | -1 | 0; by?: number | null};
let pending: {id: string; keys: string[]; intent: Intent; at: number; answer?: string} | null = null;
export const clearVoicePending = (): void => void (pending = null);
function ask(st: LiveState, list: LiveControl[], intent: Intent): VoiceOrder {
  pending = {id: st.id, keys: list.map((c) => c.key), intent, at: Date.now()};
  return {say: `Thầy cô muốn đổi ${list.slice(0, -1).map((c) => c.label).join(', ')} hay ${list[list.length - 1].label}?`};
}
const bareName = (c: LiveControl) => c.label.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().normalize('NFC').toLowerCase();
/** chỉ nêu tên đại lượng ("chiều dài", "hệ số ma sát"): hỏi số, câu sau chỉ cần nói số */
function nameOnly(text: string, st: LiveState): VoiceOrder | null {
  const s = tidy(text).replace(/^(?:(?:còn|giờ|thế|chỉnh|đổi|cho|đặt|về) )+/, '').replace(/ (?:bằng|là|thành)$/, '');
  const hits = st.controls.filter((c) => {
    if (c.kind !== 'number') return false;
    const w = bareName(c).split(' ');
    return bareName(c) === s || (s === 'góc' && w[0] === 'góc') || w.some((_, i) => i > 0 && w.slice(0, i + 1).join(' ') === s);
  });
  // "đổi khối lượng thành…" mà có khối lượng nước, khối lượng vỏ
  if (hits.length > 1 && hits.length < 4 && / (?:bằng|là|thành)$/.test(tidy(text))) return {say: `Thầy cô muốn đổi ${hits.map((c) => c.label.replace(/ *\([^)]*\)/g, '')).join(' hay ')} bằng bao nhiêu?`};
  if (hits.length !== 1) return null;
  pending = {id: st.id, keys: [hits[0].key], intent: {value: null, dir: 0}, at: Date.now()};
  const picks = coded(hits[0]).map(([, w]) => w);
  return {say: picks.length ? `Thầy cô muốn đổi ${bareName(hits[0])} sang ${picks.join(' hay ')}?` : `Thầy cô muốn đổi ${hits[0].label} bằng bao nhiêu?`}; // cùng lời mở đầu với câu hỏi "đổi cái nào": `isUnsure` nhận ra
}
function apply(c: LiveControl, {value, dir, by}: Intent): VoiceOrder | null {
  if (value !== null) return setNumber(c, value, false);
  if (!dir) return null;
  const [lo, hi] = [c.min ?? 0, c.max ?? 1];
  const d = by ? Math.abs(by) : Math.max(c.step ?? 0, (hi - lo) * 0.15);
  return setNumber(c, Number(c.value) + dir * d, true, !!by);
}
/** "cái đầu", "cái sau", "điện trở hai", "khối lượng" */
function answer(t: string, st: LiveState): VoiceOrder | null {
  if (!pending || pending.id !== st.id || Date.now() - pending.at > 60000 || (pending.answer && pending.answer !== t)) return null;
  const list = pending.keys.map((k) => st.controls.find((c) => c.key === k)).filter((c): c is LiveControl => !!c);
  const s = plainText(t).replace(/(?: di| nhe| a| co| nao| thoi)+$/, '').replace(/^(?:la |chon |doi |cai |dai luong )+/, '');
  if (!s || s.split(' ').length > 6) return null;
  if (pending.intent.value === null && !pending.intent.dir) {
    const body = unitText(tokenize(s.replace(/^(?:(?:bang|la|thanh|len|xuong|con|ve|cho|de|dat)(?: |$))+/, '')));
    const at = /^(?:am|tru)$/.test(body[0] ?? '') ? 1 : 0;
    const num = parseNumberAt(body, at);
    const end = num ? num.end + (matchUnitAt(body, num.end)?.len ?? 0) : 0;
    const value = num && end + (body[end] === 'ruoi' ? 1 : 0) === body.length && list[0] ? numberIn(body, list[0].unit) : null;
    if (typeof value !== 'number') return null;
    pending.answer = t;
    return setNumber(list[0], value, false);
  }
  let c: LiveControl | undefined = /^(?:dau(?: tien)?|thu nhat|truoc|mot|so mot|1)$/.test(s) ? list[0] : /^(?:sau|thu hai|hai|so hai|2|cuoi)$/.test(s) ? list[1] ?? undefined : /^(?:thu ba|ba|so ba|3)$/.test(s) ? list[2] : undefined;
  if (!c) {
    const said = toks(s).map((w) => NUMBER_WORD[w] ?? w);
    const score = list.map((q) => {
      const own = new Set(toks(q.label).flatMap((w) => [w, ...(w.match(/\d+/g) ?? [])]));
      return said.every((w) => own.has(w)) ? said.length : 0;
    });
    const top = Math.max(0, ...score);
    if (top && score.filter((x) => x === top).length === 1) c = list[score.indexOf(top)];
  }
  const o = c ? apply(c, pending.intent) : null;
  if (o) pending.answer = t;
  return o;
}

// ---- nói về việc vừa làm: "à không, 40", "nhiều quá", "tăng nó lên", "không phải góc, khối lượng cơ"
/** đại lượng vừa đổi và giá trị trước đó: theo lịch sử của mô hình, không có thì theo `last` */
function recent(st: LiveState, last?: ModelAct[]): {c: LiveControl; prev: number | null} | null {
  const find = (key: string) => st.controls.find((q) => q.key === key && q.kind === 'number');
  const h = lastChange(st.id);
  if (h && find(h.key)) return {c: find(h.key)!, prev: Number(h.prev)};
  for (const a of [...(last ?? [])].reverse()) {
    if (a.do !== 'set') continue;
    const c = find(a.key);
    if (c) return {c, prev: (a as {prev?: number}).prev ?? (a.by ? Number(c.value) - a.by : null)};
  }
  return null;
}
const FIX = /^(?:(?:a )?(?:khong|nham|lon)(?: roi)?|sai roi|y (?:toi|co|thay|minh|la)(?: la)?|a|thoi) /;
const TOO_MUCH = /^(?:(?:hoi|bi) )?(?:nhieu|qua)(?: (?:qua|tay))(?: roi)?(?: bot(?: lai)?(?: (?:mot )?(?:chut|ti|it))?)?$|^(?:hoi )?qua(?: roi| tay)+$|^hoi qua$|^it thoi$|^bot lai(?: (?:mot )?(?:chut|ti|it))?(?: di)?$/;
const TOO_HIGH = /^(?:(?:hoi|bi) )?(?:cao|to|lon|nang|manh|dai|nhanh|rong|day|doc) qua(?: roi)?$/;
const TOO_LOW = /^(?:(?:hoi|bi) )?(?:thap|nho|nhe|yeu|ngan|cham|hep|mong) qua(?: roi)?$/;
const NOT_ENOUGH = /^(?:van )?(?:chua du|chua toi|chua den|(?:hoi )?it qua)(?: dau)?(?: roi)?$|^(?:them|nua) chua du$/;

// ---- cách nói thường ngày: nói thẳng con số, chê rồi sửa, "cho vật chạy đi"
/** tên thầy cô hay gọi → đại lượng trên nhãn (đã bỏ dấu) */
const CALLED: [RegExp, RegExp][] = [
  [word('hiệu điện thế|điện áp|điện thế|suất điện động|nguồn(?: điện)?|pin|ắc quy|vôn'), /dien ap|hieu dien the|suat dien dong|nguon/],
  [word('nghiêng|dốc'), /nghieng|\bdoc\b/], [word('nặng|cân nặng|treo|khối lượng'), /khoi luong|\bvat\b|qua nang/],
  [word('ném|bắn|phóng|đá|chạy|đi|tốc độ|vận tốc'), /van toc|toc do/], [word('thả|rơi|cao|độ cao|chiều cao'), /do cao|chieu cao/],
  [word('nhiệt độ|nóng|đun|nung|nguội|lạnh'), /nhiet do/], [word('cách|cách nhau|khoảng cách|xa'), /khoang cach|\bcach\b/],
  [word('dài|dây|chiều dài'), /chieu dai|do dai/], [word('nồng độ|đặc|loãng|pha'), /nong do/], [word('rộng|bán kính'), /ban kinh|do rong/],
  [word('điện trở|trở'), /dien tro|^r\d?\b/], [word('dòng|dòng điện|cường độ'), /cuong do|dong dien/],
];
const ASIDE = new Set('hẳn mức cỡ tầm chừng độ đúng khoảng mới phải cứ chỉ có là bằng lấy cho nó này kia đó đang ở từ với một mình thôi đi cái con chiếc quả viên vật tay sang giá trị bật hai'.split(' '));
/** Câu ngắn chỉ có một con số ("nguồn 9 vôn", "thả từ 80 mét", "điện trở thứ hai là 40 ôm"): đại lượng cùng đơn vị và đúng tên gọi. Chữ nào không thuộc về nó thì coi như không phải lệnh. */
function stated(text: string, st: LiveState): VoiceOrder | null {
  let t = tidy(text).replace(/(\d)(?=\p{L})/gu, '$1 ').replace(word2('gam ma'), 'gamma');
  // "góc nghiêng ở đây là 30 độ các em nhé": đang chỉ cho lớp xem
  if (/(?<!\p{L})(?:ở đây|đây là|(?:các|mấy) em|cả lớp|lớp mình)(?!\p{L})/iu.test(text) && !/(?<!\p{L})(?:cho|đặt|để|chỉnh|đổi|tăng|giảm|lấy|thả|ném|kéo)(?!\p{L})/iu.test(text)) return null;
  // "người lớn nặng khoảng 60 kg": điều nói chung, không phải vật trong cảnh
  if (/(?<!\p{L})(?:người (?:lớn|ta|thường)|con người|trẻ em|trung bình|thông thường|thường thì)(?!\p{L})/iu.test(text)) return null;
  if (t.split(' ').length > 13 || TALK_ONE.test(t.replace(/(?<!\p{L})(?:đang|cũng|vừa)(?!\p{L})/gu, ' '))) return null;
  const NTH: Record<string, number> = {nhất: 1, một: 1, hai: 2, ba: 3, '1': 1, '2': 2, '3': 3};
  let nth = 0;
  t = t.replace(/(?<!\p{L})(điện trở|trở|vật|khe|xe|lò xo|nguồn|tụ|r|m|k|q|l)(?: (thứ|số))? ?(nhất|một|hai|ba|[123])(?= (?:là|bằng|nặng|cách|dài|thành|có|xuống|lên|còn|\d|(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)(?!\p{L})))/u, (_m, noun: string, _w, n: string) => ((nth = NTH[n]), noun));
  const w = t.split(' ');
  const f = w.map(fold);
  let at = -1;
  let end = 0;
  for (let i = 0; i < w.length; i++) {
    if (!/^\d/.test(w[i]) && !REAL_NUMBER.test(w[i])) continue;
    const n = parseNumberAt(f, i);
    if (!n) continue;
    if (at >= 0) return null; // hai con số: không phải câu đặt một giá trị
    at = i;
    end = n.end;
    const u = matchUnitAt(unitText(f.slice(end)), 0);
    if (u) while (end < f.length && (UNIT_WORDS.includes(f[end]) || /^(?:met|gam|ruoi|binh|phuong)$/.test(f[end]))) end++;
    i = end - 1;
  }
  if (at < 0) return null;
  const said = unitText(tokenize(f.slice(at, end).join(' ')));
  const u = matchUnitAt(said, parseNumberAt(said, 0)?.end ?? 0);
  const family = u && unitFamily(u.canon);
  // "tăng vận tốc xe 1": số cuối là số thứ tự, không phải giá trị
  if (!u && /^(?:tăng|giảm)$/.test(w[0]) && !/^(?:lên|xuống|đến|tới|thành|bằng|còn|là|thêm|bớt)$/.test(w[at - 1])) return null;
  const rest = [...w.slice(0, at), ...w.slice(end)];
  const name = rest.join(' ');
  const called = CALLED.filter(([re]) => re.test(name)).map(([, re]) => re);
  const spare = rest.filter((x) => !FILLER.has(fold(x)) && !SOFT.has(fold(x)) && !ASIDE.has(x) && !COMMAND_WORD.test(x));
  const label = (c: LiveControl) => fold(digits(c.label));
  const rank = (c: LiveControl) => {
    if (family && unitFamily(canonSliderUnit(c.unit) ?? '') !== family) return 0;
    const own = new Set(label(c).split(/[^a-z0-9]+/));
    const hits = spare.filter((x) => own.has(fold(x))).length;
    const by = called.filter((re) => re.test(label(c))).length;
    // chữ không thuộc nhãn, không phải tên gọi khác của nó, cũng không phải vật trong cảnh
    if (spare.some((x) => !own.has(fold(x)) && !(by && OBJECTS.has(fold(x))) && !CALLED.some(([re, to]) => to.test(label(c)) && re.test(x)) && !(by && CALLED.some(([re, to]) => to.test(label(c)) && re.exec(name)?.[0].split(' ').includes(x))))) return 0;
    if (!family && !hits && !by) return 0;
    return 1 + hits + 2 * by;
  };
  let list = st.controls.filter((c) => c.kind === 'number').map((c) => [rank(c), c] as const).filter(([x]) => x > 0);
  if (nth) list = list.filter(([, c]) => new RegExp(`(?:^|[a-z ])${nth}(?!\\d)`).test(label(c)));
  const top = Math.max(0, ...list.map(([x]) => x));
  const fit = list.filter(([x]) => x === top).map(([, c]) => c);
  if (!fit.length || (!spare.length && !called.length && !family)) return null;
  const v = numberIn(said, fit[0].unit);
  if (typeof v !== 'number') return null;
  const [up, down] = [/(?<!\p{L})(?:thêm|tăng thêm)(?!\p{L})/u.test(name), /(?<!\p{L})(?:bớt|giảm bớt)(?!\p{L})/u.test(name)];
  const intent: Intent = up || down ? {value: null, dir: down ? -1 : 1, by: v} : {value: v, dir: 0};
  return fit.length === 1 ? apply(fit[0], intent) : top > 1 && fit.length < 4 ? ask(st, fit, intent) : null;
}

const HIGH = 'cao|to|lớn|nặng|mạnh|dài|nhanh|rộng|dày|dốc|nghiêng|nóng|nhiều|đặc|sáng|xa';
const LOW = 'thấp|nhỏ|bé|nhẹ|yếu|ngắn|chậm|hẹp|mỏng|ít|thoải|lạnh|nguội|loãng|tối|gần';
const GRUMBLE = new RegExp(`^((?:(?:vẫn|còn|hơi|thế|bị|cũng|nó|trông|chưa|đủ|lại|như thế|quá) )*)(${HIGH}|${LOW}|tay)((?: (?:quá|rồi|lắm|thật|nhỉ|mất|thì phải|vậy))*)((?: \\p{L}+)*)$`, 'u');
const EASE = new RegExp(`^(?: (?:cho|nó|một|chút|tí|ít|xíu|đi|nào|thôi|lại|xuống|lên|ra|vào|bớt|giảm|tăng|thêm|hạ|nâng|kéo|nữa|hơn|được|là|vừa|đẹp|${HIGH}|${LOW}))*$`, 'u');
/** "vẫn hơi to nhỏ lại chút", "hơi dốc rồi", "chưa đủ mạnh": lời chê về đại lượng vừa chỉnh */
function grumble(text: string, st: LiveState, last?: ModelAct[]): VoiceOrder | null {
  const m = GRUMBLE.exec(tidy(text).replace(/ (?:nhỉ|nhé)$/u, ''));
  const was = recent(st, last);
  if (!m || !was || !EASE.test(m[4])) return null;
  const [, before, adj, much] = m;
  if (!/quá|rồi|lắm|mất/.test(much) && !/hơi|vẫn|còn|chưa|quá/.test(before)) return null;
  // "nhiều quá" là chê bước đổi vừa rồi, không phải chê giá trị: để `followUp`
  if (/^(?:nhiều|ít)$/.test(adj) && !m[4]) return null;
  const fix = m[4].replace(/ (?:là )?(?:được|vừa|đẹp)$/u, '');
  const high = adj === 'tay' ? Math.sign(Number(was.c.value) - (was.prev ?? 0)) > 0 : new RegExp(`^(?:${HIGH})$`, 'u').test(adj);
  const lacking = /chưa/.test(before);
  const dir = /(?<!\p{L})(?:bớt|giảm|hạ)(?!\p{L})/u.test(fix) ? -1 : /(?<!\p{L})(?:tăng|thêm|nâng)(?!\p{L})/u.test(fix) ? 1 : high !== lacking ? -1 : 1;
  // "nặng quá" khi vừa chỉnh góc: khối lượng mới là thứ bị chê
  const meant = meaningOf(`${adj} hơn`)?.m;
  const own = !meant || meant.frame || !/^(?:dốc|nghiêng|nặng|nhẹ|nóng|lạnh|nguội|đặc|loãng|nhanh|chậm|dài|ngắn|dày|mỏng)$/.test(adj) ? [] : st.controls.filter((c) => c.kind === 'number' && meant.labels.some((re) => re.test(fold(c.label))));
  const c = own.length === 1 ? own[0] : was.c;
  const step = c === was.c && was.prev !== null && was.prev !== Number(c.value) ? Math.abs(Number(c.value) - was.prev) / 2 : ((c.max ?? 1) - (c.min ?? 0)) * 0.1;
  return setNumber(c, Number(c.value) + dir * Math.max(c.step ?? 0, step), true);
}

const NOT_THING = /(?<!\p{L})(?:các|em|bạn|lớp|tổ|nhóm|cô|thầy|mình|xem|thấy|biết|không|chưa|đừng|thì|mà|nếu|khi|sẽ|đang|đã|trái|phải|lên|xuống)(?!\p{L})/u;
const GO = /^(?:(?:bây giờ|giờ|rồi|nào|bắt đầu|tiếp tục|thử) )*(?:(?:cho|để|làm cho) (?:bắt đầu )?((?:\p{L}+ ){0,3}?)(?:bắt đầu )?(?:chạy|rơi|quay|dao động|chuyển động|lăn|trượt|bay|hoạt động|đu đưa|lắc|sáng|vận hành|xuất phát)|(?:thả|buông|ném|bắn|phóng)(?: (?:rơi|tay|ra|nó|vật|quả \p{L}+|bóng|viên \p{L}+|con lắc|tên lửa))*|(?:xuất phát|khởi động|vận hành))(?: (?:đi|nào|xem|thử|luôn|tiếp|ngay|đã|thôi|coi))*$/u;
const HALT = /^(?:(?:rồi|khoan|từ từ|thôi|nào|cho|nó|vật|hãy|tạm) )*(?:dừng|ngừng|ngưng|đứng(?= (?:im|yên|lại))|giữ(?= nguyên)|khoan|đợi(?= (?:chút|tí|đã))|stop)(?: (?:nó|vật|im|yên|nguyên|lại|ở|đây|đó|chỗ|này|đấy|chút|tí|một|hình|đã|đi|nào|thôi|ngay))*$/u;
/** "cho vật rơi đi", "thả vật", "đứng im" */
const PACE_TAIL = '(?: (?:lại|lên|xuống|hơn|thôi|đi|một|chút|tí|xíu|ít|nữa|gấp|đôi|để|xem|thấy|theo dõi|quan sát|kịp|cho|cả|lớp|các em|các bạn|mọi người|dễ|nhìn|quá|lắm|rồi|thật|mô hình|mô phỏng|thí nghiệm|hình))*';
/** "chạy chậm lại", "chiếu nhanh lên", "tua chậm cho các em xem" */
const PACE = new RegExp(`^(?:(?:thôi|giờ|bây giờ|rồi|nào|hãy|thử|vẫn|còn|hơi|mô hình|mô phỏng|thí nghiệm|hình) )*(?:(?:cho|để|làm cho) (?:\\p{L}+ ){0,3}?)?(?:nó )?(chạy|phát|chiếu|tua|diễn ra|quay)(?: (?:thật|hơi|vẫn|còn))* (chậm|nhanh|từ từ)(${PACE_TAIL})$`, 'u');
/** "chậm lại", "nhanh lên chút nữa": chỉ là nhịp chiếu khi vừa chỉnh nhịp, hoặc mô hình không có đại lượng nào hợp */
const BARE_PACE = new RegExp(`^(?:(?:thôi|giờ|vẫn|còn|hơi|cho|để|làm) )*(chậm|nhanh|từ từ)(${PACE_TAIL})$`, 'u');
const EVEN_PACE = /^(?:(?:thôi|giờ|bây giờ|cho|để|chạy|chiếu|phát|về|trở lại|trở về|quay lại|quay về|trả) )*(?:với )?(?:(?:tốc độ|nhịp) (?:chạy |chiếu |phát )?(?:bình thường|thường|như cũ|cũ|ban đầu|thật)|(?:chạy|chiếu|phát) (?:lại )?bình thường)(?: (?:lại|đi|như cũ|thôi))*$/u;
function paceOrder(text: string, st: LiveState, last: ModelAct[] | undefined, bare: boolean): VoiceOrder | null {
  if (!st.canRun) return null;
  const t = tidy(text).replace(/ (?:nhé|nha|ạ|nhỉ)(?= |$)/gu, '').trim();
  if (EVEN_PACE.test(t)) return {acts: [{do: 'pace', k: 1}]};
  // "cho xe chạy chậm lại": vận tốc của xe trước, mô hình không có mới là nhịp chiếu
  const shown = bare || !/^(?:cho|để|làm cho) (?!(?:nó|vật|mô hình|mô phỏng|thí nghiệm|hình|cả|chạy|phát|chiếu|tua|quay)(?!\p{L}))/u.test(t);
  const m = (shown ? PACE.exec(t)?.slice(2) : undefined) ?? (bare || last?.some((a) => a.do === 'pace') ? BARE_PACE.exec(t)?.slice(1) : undefined);
  if (!m) return null;
  // "chạy nhanh quá": chê, nên làm ngược lại
  const slow = (m[0] !== 'nhanh') !== /quá|lắm|rồi/u.test(m[1]);
  const by = /chút|tí|xíu|ít/u.test(m[1]) ? 1.5 : 2;
  return {acts: [{do: 'pace', k: livePace() * (slow ? 1 / by : by)}]};
}
function runOrder(text: string, st: LiveState): VoiceOrder | null {
  if (!st.canRun) return null;
  const t = text.normalize('NFC').toLowerCase().replace(/[“”"!.,;]/g, ' ').replace(/(?<!\p{L})(?:nhé|nha|ạ|cô|các em)(?!\p{L})/gu, ' ').replace(/\s+/g, ' ').trim();
  if (HALT.test(t)) return {acts: [{do: 'run', on: false}]};
  const m = GO.exec(t);
  return m && !NOT_THING.test(m[1] ?? '') ? {acts: [{do: 'run', on: true}]} : null;
}

const SWITCH = new Set('chọn đổi chuyển thay sang thành bằng dùng lấy xem cho để là loại kiểu lại về quay trở giờ mắc nối đấu ghép cách hai cả các cái đi nào thôi cơ nhé kính thấu qua thử vẽ đặt với nhau chúng này kia'.split(' '));
/** "thay bằng kính phân kì", "mắc song song hai điện trở": nêu trọn một lựa chọn, chữ còn lại chỉ là lời chuyển */
function switched(text: string, st: LiveState): VoiceOrder | null {
  const t = ` ${tidy(text).replace(/kỳ(?!\p{L})/gu, 'kì')} `;
  if (/\d/.test(t) || TALK_ONE.test(t)) return null;
  const hits = st.controls.flatMap((c) => {
    const opts: [string | number, string][] = c.kind === 'choice' ? (c.options ?? []).map(([k, l]) => [k, l.replace(/\([^)]*\)/g, ' ').normalize('NFC').toLowerCase().trim()]) : coded(c);
    const own = new Set([...c.label.normalize('NFC').toLowerCase().split(/[^\p{L}]+/u)]);
    return opts.filter(([, l]) => l.length > 3 && t.includes(` ${l} `) && t.replace(` ${l} `, ' ').trim().split(' ').every((w) => !w || SWITCH.has(w) || own.has(w))).map(([v]) => ({c, v}));
  });
  return hits.length === 1 ? {acts: [{do: 'set', key: hits[0].c.key, value: hits[0].v}]} : null;
}

function followUp(text: string, st: LiveState, last?: ModelAct[]): VoiceOrder | null {
  const t = tidy(text);
  let s = plainText(t);
  const whole = plainText(text);
  const was = recent(st, last);
  if (was) {
    const {c, prev} = was;
    const v = Number(c.value);
    const delta = prev !== null && prev !== v ? v - prev : Math.max(c.step ?? 0, ((c.max ?? 1) - (c.min ?? 0)) * 0.15);
    const half = Math.max(c.step ?? 0, Math.abs(delta) / 2);
    if (/^(?:(?:them|lam) )?(?:(?:mot )?(?:chut|ti|it|xiu) )?nua(?: di| nao| nhe)*$|^them (?:mot )?(?:chut|ti|it)(?: di| nao)*$/.test(s)) return setNumber(c, v + delta, true);
    const q = whole.replace(/^(?:a |o |u |oi |thoi |ay )+/, '').replace(/(?: a| nhe| roi do)+$/, '');
    const way = TOO_MUCH.test(q) ? -Math.sign(delta) : NOT_ENOUGH.test(q) ? Math.sign(delta) : TOO_HIGH.test(q) ? -1 : TOO_LOW.test(q) ? 1 : 0;
    if (way) return setNumber(c, v + way * half, true);
    // "sai rồi, giảm chứ không phải tăng": làm ngược lại đúng bấy nhiêu từ số cũ
    const turned = /^(?:(?:sai|nham)(?: roi)? )?(giam|tang)(?: di)? (?:chu )?khong phai(?: la)? (giam|tang)$/.exec(whole);
    if (turned && turned[1] !== turned[2]) return setNumber(c, (prev ?? v) + (turned[1] === 'tang' ? 1 : -1) * Math.abs(delta), false);
    // "không phải góc, khối lượng cơ": trả đại lượng cũ, làm với đại lượng được gọi
    if (/(?<!\w)(?:khong phai|y (?:toi|co|thay|minh) la|nham)(?!\w)|(?<!\w)co(?: ma)?$/.test(whole)) {
      const named_ = named(toks(whole.replace(/^.*?khong phai \S+(?: \S+){0,3}? (?=(?:ma |la )\S)/, '')), st.controls.filter((q) => q.kind === 'number').map((q) => ({item: q, label: q.label})));
      const others = st.controls.filter((q) => q.kind === 'number' && q.key !== c.key);
      const said = content(t.replace(/(?:không phải|mà là|ý (?:tôi|cô|thầy|mình) là|nhầm|cơ|chứ)/g, ' '));
      const d = named_ && named_ !== 'tie' && named_.item.key !== c.key ? named_.item : best(others, (q) => like(said, q.label));
      const spare = d ? said.filter((w) => !FILLER.has(w) && !SOFT.has(w) && !content(`${d.label} ${c.label}`).includes(w)) : [];
      if (d && !spare.length && !/\d/.test(s)) {
        const same = d.unit === c.unit && v >= (d.min ?? 0) && v <= (d.max ?? 1);
        const o = same ? setNumber(d, v, false) : apply(d, {value: null, dir: delta < 0 ? -1 : 1});
        const back = prev !== null && prev !== v ? setNumber(c, prev, false) : null;
        return o && 'acts' in o ? {acts: [...(back && 'acts' in back ? back.acts : []), ...o.acts]} : null;
      }
    }
  }
  // "không phải 40, 30 cơ": lấy vế sau
  const denied = text.normalize('NFC').toLowerCase().match(/^\s*(?:à\s+)?không phải(?:\s+là)?\s+[^,]+?(?:\s*,|\s+mà(?:\s+là)?)\s+(?=\S)/);
  if (denied) s = `nham ${plainText(tidy(text.normalize('NFC').toLowerCase().slice(denied[0].length)))}`;
  else s = s.replace(/^(?:a )?khong phai /, 'nham ');
  const fixed = FIX.test(s) || /(?: co| chu| moi dung| co ma)$/.test(s);
  while (FIX.test(s)) s = s.replace(FIX, '');
  s = s.replace(/(?: co(?: ma)?| chu| moi dung| thoi| di| nao)+$/, '');
  const pronoun = /(?<!\w)(?:no|cai (?:do|nay|ay)|dai luong (?:do|nay)|nhu (?:the|vay)|the nua|vay nua)(?!\w)/.test(plainText(text));
  s = s.replace(/(?<!\w)(?:no|cai (?:do|nay|ay)|do(?= (?:them|bot))|dai luong (?:do|nay)|nhu (?:the|vay)|the(?= nua)|vay(?= nua))(?= (?:len|xuong|them|bot|nua|con|ve|la|bang|\d)|$)/g, ' ').replace(/\s+/g, ' ').trim();
  if (pronoun && was) {
    const m = s.match(/^(?:(tang|giam|them|bot)(?: (?:them|bot))?)?(?: ?(?:len|xuong|nua|di|nao|mot chut|mot ti|chut nua))*$/);
    if (m) {
      const dir = /giam|bot|xuong/.test(s) ? -1 : 1;
      const prevDelta = was.prev !== null ? Number(was.c.value) - was.prev : 0;
      const by = prevDelta && !m[1] && !/len|xuong/.test(s) ? prevDelta : null;
      return apply(was.c, {value: null, dir: by ? (by < 0 ? -1 : 1) : dir, by: by ?? undefined});
    }
  }
  // chỉ có số: "40", "bốn mươi độ", "cho nó 40 thôi"
  const connectors = /^(?:(?:cho|de|dat|chinh|doi|thanh|la|len|xuong|con|ve|bang|lay|gia tri)(?: |$))+/;
  const verbed = connectors.test(s);
  const body = unitText(tokenize(s.replace(connectors, '')));
  // "không" đứng một mình là lời đáp hay chữ đầu của "không phải…", chưa phải số 0
  if (!body.length || (!verbed && body.join(' ') === 'khong')) return null;
  const at = /^(?:am|tru)$/.test(body[0]) ? 1 : 0;
  const num = parseNumberAt(body, at);
  if (!num) return null;
  const u = matchUnitAt(body, num.end);
  let end = num.end + (u?.len ?? 0);
  if (body[end] === 'ruoi') end++;
  if (end !== body.length && !(u?.canon === 'm' && metreFraction(body, end, (j) => !!matchUnitAt(body, j)))) return null;
  const family = u ? unitFamily(u.canon) : null;
  const fits = (c: LiveControl) => !family || unitFamily(canonSliderUnit(c.unit) ?? '') === family;
  const nums = st.controls.filter((c) => c.kind === 'number' && fits(c));
  const value = (c: LiveControl) => numberIn(body, c.unit);
  const to = (c: LiveControl) => {
    const x = value(c);
    return typeof x === 'number' ? setNumber(c, x, false) : null;
  };
  if (was && fits(was.c) && (family || !verbed || fixed || pronoun || /^(?:cho|de|dat|chinh|len|xuong|con)/.test(s))) return to(was.c);
  if (nums.length === 1 && (family || st.controls.filter((c) => c.kind === 'number').length === 1)) return to(nums[0]);
  if (family && nums.length > 1 && nums.length < 4) {
    const x = value(nums[0]);
    return typeof x === 'number' ? ask(st, nums, {value: x, dir: 0}) : null;
  }
  return null;
}

// ---- câu rõ động từ và tên đại lượng nhưng thừa lời, đảo trật tự, gọi tắt
const REAL_NUMBER = /^(?:không|một|mốt|hai|ba|bốn|tư|năm|lăm|nhăm|sáu|bảy|tám|chín|mười|mươi|trăm|nghìn|ngàn|linh|lẻ)$/;
const COMMAND_WORD = /^(?:tăng|giảm|cho|đặt|để|chỉnh|đổi|thêm|bớt|nâng|hạ|kéo|đưa|lên|xuống|đi|một|chút|tí|ít|nó|thôi|nữa|ra|vào|lại)$/;
const talking = (t: string, st: LiveState) =>
  new RegExp(TALK.source, 'u').test(st.controls.reduce((q, c) => q.replace(c.label.normalize('NFC').toLowerCase().replace(/\([^)]*\)/g, '').trim(), ' '), t));
function loosened(text: string, st: LiveState): VoiceOrder | null {
  // "đó" không phải "độ"
  const t = repair(tidy(text), st).replace(word2('đó|đây|kia'), ' ').replace(/\s+/g, ' ').trim();
  // "tâm", "sau" bỏ dấu trùng từ số: không đọc thành số
  const own_ = new Set(st.controls.flatMap((c) => c.label.normalize('NFC').toLowerCase().split(/[^\p{L}]+/u)));
  if (t.split(' ').some((w) => !REAL_NUMBER.test(w) && !own_.has(w) && /^\p{L}+$/u.test(w) && parseNumberAt([fold(w)], 0))) return null;
  if (!t || talking(t, st)) return null;
  const nums = st.controls.filter((c) => c.kind === 'number');
  if (!nums.length) return null;
  const labels = st.controls.flatMap((c) => [toks(c.label), ...(c.options ?? []).map(([, l]) => toks(l))]);
  let said = joinSigns(toks(t), labels);
  const s = said.join(' ');
  const verb = VERB.test(s);
  let list: LiveControl[] = [];
  let exact = false;
  const all = nums.map((q) => ({item: q, label: q.label}));
  const hit = named(said, all);
  if (hit && hit !== 'tie') {
    list = [hit.item];
    exact = true;
    said = [...said.slice(0, hit.at), ...said.slice(hit.at + hit.len)];
  } else {
    const words = content(said.join(' ').replace(UP, ' ').replace(DOWN, ' ').replace(SET, ' '));
    // gọi tắt: từ nửa số chữ của tên trở lên (kể cả chữ "dây", bị `content` coi là lời đệm)
    const part = (label: string) => {
      const w = [...new Set(toks(label.replace(/\([^)]*\)/g, ' ')).filter((x) => x.length > 1))];
      const hits = w.filter((x) => said.includes(x)).length;
      return w.some((x) => x !== 'do' && said.includes(x)) && hits * 2 >= w.length ? hits / w.length + hits * 0.01 : 0;
    };
    const scored = nums.map((q) => [Math.max(like(words, q.label), part(q.label)), q] as const).filter(([x]) => x >= 0.5);
    const top = Math.max(0, ...scored.map(([x]) => x));
    list = scored.filter(([x]) => x > top - 0.3).map(([, q]) => q);
    // "điện trở" khi còn R₁ chỉ là kí hiệu: cùng đơn vị thì cũng phải hỏi
    if (list.length === 1) list.push(...nums.filter((q) => q !== list[0] && q.unit && q.unit === list[0].unit && toks(q.label).length === 1 && content(list[0].label).some((w) => w.length > 1 && !words.includes(w))));
    const own = new Set(list.flatMap((q) => [...toks(q.label), ...content(q.label)]));
    said = said.filter((w) => !own.has(w) || FILLER.has(w) || SOFT.has(w));
  }
  if (!list.length) return null;
  // gọi gần đúng mà không có số: mọi chữ đã nói phải nằm trong tên
  // so cả dấu: "biên độ" không phải "biến tính", "dòng điện" không phải "điện động"
  const words_ = t.split(' ').filter((w) => !COMMAND_WORD.test(w));
  const numbered = t.split(' ').some((w) => /\d/.test(w) || REAL_NUMBER.test(w));
  // "kéo dài lò xo": nói theo nghĩa thì không đoán theo chữ trùng trong tên
  if (!exact && !numbered && (meaningOf(t) || !list.some((q) => words_.every((w) => q.label.normalize('NFC').toLowerCase().split(/[^\p{L}]+/u).includes(w))))) return null;
  const c = list[0];
  const rest = unitText(said);
  const unknown = extra(rest, c.unit).filter((w) => !SOFT.has(w));
  const n = numberIn(rest, c.unit);
  if (n === 'sai-don-vi') return null;
  // chữ lạ chỉ bỏ qua khi lệnh đã đủ: động từ, đúng tên, có số
  if (unknown.length && !(exact && verb && n !== null && unknown.length <= 2 && !unknown.some((w) => quantityWords().has(w)))) return null;
  if (!exact && !verb && n === null) return null;
  const joined = rest.join(' ');
  const up = UP.test(joined);
  const down = DOWN.test(joined);
  let intent: Intent | null = null;
  if (n !== null) intent = (up || down) && !ABSOLUTE.test(joined) && !/(?<!\w)(?:len|xuong|con|ve)(?!\w)/.test(joined) ? {value: null, dir: down ? -1 : 1, by: n} : {value: n, dir: 0};
  else if (/toi da|het co|lon nhat|cao nhat/.test(joined) && list.length === 1) return setNumber(c, c.max ?? 1, false);
  else if (/toi thieu|nho nhat|thap nhat/.test(joined) && list.length === 1) return setNumber(c, c.min ?? 0, false);
  else if ((up || down) && !/gap|lan|nua/.test(joined)) intent = {value: null, dir: down ? -1 : 1};
  if (!intent) return null;
  return list.length > 1 ? (list.length < 4 ? ask(st, list, intent) : null) : apply(c, intent);
}

/** đơn vị máy chép bằng kí hiệu → chữ đọc, đường đọc lệnh chỉ quen chữ */
const SPELL: [RegExp, string][] = [
  [/(?<=\d) ?m\/s(?:²|\^?2)/giu, ' mét trên giây bình phương'], [/(?<=\d) ?m\/s(?![\p{L}\d])/giu, ' mét trên giây'], [/(?<=\d) ?km\/h(?!\p{L})/giu, ' ki lô mét trên giờ'], [/(?<=\d) ?N\/m(?!\p{L})/gu, ' niu tơn trên mét'],
  // bỏ dấu thì "muối" thành "mười"
  [/(?<!\p{L})muối(?=[^\d]+\d)/giu, 'NaCl'], [/(?<!\p{L})(hạ|tăng|giảm|nâng) nhiệt(?= (?:xuống|lên|đi|nữa|thêm|bớt|chút|xíu|tí|một|cho)|$)/giu, '$1 nhiệt độ'],
];
/** gọi đại lượng theo tên thường khi nhãn chỉ là kí hiệu ("độ cứng" ↔ k₁) */
const BY_UNIT: [string, string][] = [['độ cứng( của)?( lò xo)?', 'N/m']];
function byName(text: string, st: LiveState): string {
  for (const [name, unit] of BY_UNIT) {
    const c = st.controls.find((q) => q.kind === 'number' && !q.hidden && q.unit === unit);
    const re = new RegExp(name, 'iu');
    if (c && re.test(text) && !st.controls.some((q) => re.test(q.label))) return text.replace(re, c.label);
  }
  return text;
}
/** "bỏ ma sát", "gấp đôi chiều dài", "giảm một nửa độ cứng" */
function scaled(text: string, st: LiveState, find: (name: string) => LivePart | null): VoiceOrder | null {
  const t = tidy(text).replace(/(?: đi| nào)+$/u, '');
  if (/^(?:bỏ|loại bỏ|không có)(?: lực)? ma sát(?: trượt)?$/u.test(t)) {
    const c = st.controls.find((q) => q.kind === 'number' && /ma sát/iu.test(q.label));
    return c ? setNumber(c, c.min ?? 0, false) : null;
  }
  const times = /^(?:(?:tăng|cho) )?(.*?)(?:lên )?gấp (đôi|hai|ba|bốn|[234])(?: lần)?(.*)$/u.exec(t);
  const half = /^(?:giảm|bớt|cho) (?:đi )?(.*?)(?:đi |còn |xuống )?(?:còn )?(?:một )?nửa(.*)$/u.exec(t);
  const m = times ?? half;
  if (!m) return null;
  const k = times ? ({đôi: 2, hai: 2, ba: 3, bốn: 4}[times[2]] ?? Number(times[2])) : 0.5;
  const name = `${m[1]} ${times ? m[3] : m[2]}`.trim();
  if (!name || TALK_ONE.test(name)) return null;
  const probe = strictOrders(`tăng ${name}`, st, find);
  const a = probe && 'acts' in probe && probe.acts.length === 1 ? probe.acts[0] : null;
  const c = a?.do === 'set' ? st.controls.find((q) => q.key === a.key && q.kind === 'number') : undefined;
  return c ? setNumber(c, Number(c.value) * k, false) : null;
}

const exactName = (s: string) => fold(digits(s.replace(/\\(?:text|mathrm)\{([^{}]*)\}|[$\\]/g, '$1'))).replace(/[^\p{L}\p{N}⁺⁻%+-]+/gu, ' ').trim();
/** Cách thầy cô hay nói mà nhãn viết khác; hai số liệu nói liền thì tách bằng "và". */
function teacherSays(text: string, st: LiveState): string {
  const nums = st.controls.filter((c) => c.kind === 'number');
  const mass = nums.filter((c) => bareName(c).startsWith('khối lượng'));
  // "vật nặng 5 kg", "vật có khối lượng 3 cân" là đặt số: bỏ dấu thì "nặng" trùng "nâng"
  if (mass.length === 1) text = text.replace(/(?<!\p{L})(?:(?:quả|vật) )?(?:có )?(?:nặng|khối lượng)( (?:là|bằng|khoảng|lên|xuống|thành|còn))? (?=(?:\d[\d.,]*|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười) ?(?:kg|ki|kí|cân|gam|g|lạng)(?!\p{L}))/giu, (_, to?: string) => `${bareName(mass[0])}${to ?? ''} `);
  const angles = nums.filter((c) => unitFamily(canonSliderUnit(c.unit) ?? '') === 'angle');
  if (angles.length === 1 && bareName(angles[0]).startsWith('góc')) text = text.replace(/(?<!\p{L})góc(?= (?:(?:là|bằng|thành|còn|lên|xuống|về|đến) )?(?:âm )?\d)/giu, bareName(angles[0]));
  const labels = st.controls.flatMap((c) => [c.label, ...(c.options ?? []).map(([, l]) => l)]);
  if (labels.some((l) => l.includes('CuSO'))) text = text.replace(/(?<!\p{L})đồng(?: \(?(?:II|2|hai)\)?)? (?:sun ?ph?[aá]t|sun ?fat|sul ?fate?)(?!\p{L})/giu, 'CuSO4');
  if (nums.some((c) => bareName(c).startsWith('góc lệch'))) text = text.replace(/(?<!\p{L})biên độ góc(?!\p{L})/giu, 'góc lệch');
  const names = nums.map((c) => bareName(c).split(' ').slice(0, 2).join(' ')).filter((n) => /^[\p{L} ]+$/u.test(n));
  return names.length < 2 ? text : text.replace(new RegExp(`(?<=\\d ?(?:độ|kg|cân|gam|lạng|cm|mét|m|ôm|vôn)) (?=(?:${names.join('|')})(?!\\p{L}))`, 'giu'), ' và ');
}

/** Câu gọi đúng nguyên nhãn ("đặt Nồng độ acid (C_M) bằng 2,5 M", "chọn Trong không khí", "tắt Giao điểm"): làm thẳng, không đoán. */
function exactOrder(text: string, st: LiveState): VoiceOrder | null {
  const m = /^(đặt|chọn|bật|tắt) (.+?)(?: bằng (-?\d+(?:[.,]\d+)?) ?(\D*))?$/iu.exec(text.normalize('NFC').trim().replace(/\.$/, ''));
  if (!m) return null;
  const [verb, name] = [m[1].toLowerCase(), exactName(m[2])];
  const mine = (kind: LiveControl['kind']) => st.controls.filter((c) => c.kind === kind && [c.label, c.label.replace(/\([^)]*\)/g, ' ')].some((l) => exactName(l) === name));
  if (verb === 'chọn') {
    const hits = st.controls.flatMap((c) => (c.options ?? []).filter(([, l]) => exactName(l) === name).map(([k]): ModelAct => ({do: 'set', key: c.key, value: k})));
    return !m[3] && hits.length === 1 ? {acts: hits} : null;
  }
  const own = mine(verb === 'đặt' ? 'number' : 'toggle');
  if (own.length !== 1 || (verb === 'đặt') !== !!m[3]) return null;
  if (verb !== 'đặt') return {acts: [{do: 'set', key: own[0].key, value: verb === 'bật' ? 1 : 0}]};
  const value = numberIn(toks(SPELL.reduce((t, [re, to]) => t.replace(re, to), `${m[3]} ${m[4]}`)), own[0].unit);
  return typeof value === 'number' ? setNumber(own[0], value, false) : null;
}

export function voiceOrders(text: string, st: LiveState | null, find: (name: string) => LivePart | null, last?: ModelAct[]): VoiceOrder | null {
  if (!st) return strictOrders(text, st, find, last);
  // lời dài giới thiệu vật là một đề mới, không phải lệnh chỉnh mô hình đang mở
  if (INTRO.test(text) && text.trim().split(/\s+/).length > 10) return null;
  const exact = exactOrder(text, st);
  if (exact) return exact;
  for (const [re, to] of SPELL) text = text.replace(re, to);
  text = teacherSays(byName(text, st), st);
  // "tám mươi độ" của nhiệt độ: mô hình không có góc, hoặc câu nói chuyện nóng lạnh
  const warm = st.controls.some((c) => c.unit === '°C');
  if (warm && (/nhiệt|nóng|đun|nung|nguội|lạnh/iu.test(text) || !st.controls.some((c) => unitFamily(canonSliderUnit(c.unit) ?? '') === 'angle'))) text = text.replace(/(?<=(?:\d|mươi|mười|trăm|một|hai|ba|bốn|năm|lăm|sáu|bảy|tám|chín) ?)độ(?! ?C(?!\p{L})| xê)(?!\p{L})/giu, 'độ C');
  // "thả từ 80 mét": "từ" bỏ dấu trùng số 4
  if (!/(?<!\p{L})từ [^,]*(?:lên|xuống|đến|tới|sang)/iu.test(text)) text = text.replace(/(?<!\p{L})từ (?=(?:độ cao )?\d)/giu, 'ở ');
  // mô hình không có khối lượng: "500 gam" không được rơi vào đại lượng kí hiệu g
  if (NEW_MASS.test(tidy(text)) && !st.controls.some((c) => unitFamily(canonSliderUnit(c.unit) ?? '') === 'mass' || /khối lượng/iu.test(c.label))) return {say: 'Mô hình này không có khối lượng để đổi.'};
  const paced = paceOrder(text, st, last, false);
  if (paced) return paced;
  const f = plainText(tidy(text));
  if (UNDO.test(f) || UNDO.test(plainText(text))) return {acts: [{do: 'undo'}]};
  const back = /^(?:(?:hoan tac|undo)(?: lai)?|(lui)(?: lai)?) (mot|hai|ba|bon|nam|\d) (?:lan|buoc)(?: di| nhe| nua| lai)*$/.exec(f);
  if (back) {
    const n = Number(NUMBER_WORD[back[2]] ?? back[2]);
    const step = back[1] && st.controls.find((c) => c.key === 'step' && c.options); // quy trình từng bước: "lùi" là lùi bước
    return {acts: step ? [{do: 'set', key: 'step', value: String(Math.max(1, Number(step.value) - n))}] : Array.from({length: n}, (): ModelAct => ({do: 'undo'}))};
  }
  const asked = ASKING.test(plainText(tidy(text)));
  let o = (pending && answer(text, st)) || (asked ? null : grumble(text, st, last) ?? runOrder(text, st) ?? scaled(text, st, find) ?? (/thứ|(?<!\p{L})(?:điện )?trở (?:một|hai|ba)/iu.test(text) ? stated(text, st) : null)) || strictOrders(text, st, find, last) || (asked ? null : followUp(text, st, last) ?? loosened(text, st));
  // "nóng quá hạ nhiệt độ xuống đi": gọi đúng tên đại lượng thì chỉnh nó, không phải dời khung nhìn
  if (o && 'acts' in o && o.acts.every((a) => a.do === 'move')) {
    const said = ` ${fold(text)} `;
    const hit = st.controls.filter((c) => c.kind === 'number' && !c.hidden && exactName(c.label.replace(/\([^)]*\)/g, ' ')).includes(' ') && said.includes(` ${exactName(c.label.replace(/\([^)]*\)/g, ' '))} `));
    if (hit.length === 1) o = strictOrders(`${DOWN.test(said) ? 'giảm' : 'tăng'} ${hit[0].label.replace(/\([^)]*\)/g, ' ')}`, st, find, last) ?? o;
  }
  // có số mà đường cũ hiểu thành dời khung hay đổi lựa chọn: nếu đọc ra đúng đại lượng và số thì lấy đại lượng
  if (o && !asked && /\d/.test(text) && 'acts' in o && o.acts.every((a) => a.do !== 'set' || typeof a.value === 'string')) {
    const q = loosened(text, st);
    if (q && 'acts' in q && q.acts.every((a) => a.do === 'set' && typeof a.value === 'number')) o = q;
  }
  if (!asked && (!o || 'say' in o)) {
    const open = pending;
    const q = switched(text, st) ?? stated(text, st);
    if (q && 'acts' in q) o = q;
    else if (o) pending = open;
    else o = q;
  }
  if (o && 'acts' in o && pending && pending.answer !== text) pending = null;
  if (!asked && (!o || 'say' in o)) o = both(text, st, find, last) ?? o;
  if (!o && !asked) o = paceOrder(text, st, last, true) ?? nameOnly(text, st);
  if (o) return o;
  // bỏ lời đệm rồi nghe lại như câu gọn
  const t = repair(tidy(text), st);
  return !asked && t !== text.toLowerCase() && !talking(t, st) ? strictOrders(t, st, find, last) : null;
}

/** cả câu chỉ để đặt khối lượng: "vật nặng 500 gam" */
const NEW_MASS = /^(?:cho )?(?:(?:quả|vật)(?: nặng)? )?(?:có )?(?:nặng|khối lượng)(?: (?:là|bằng|lên|xuống|thành|còn))? (?:\d[\d.,]*|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|trăm)(?: trăm)? ?(?:kg|ki lô(?: gam)?|cân|gam|g|lạng)$/u;
/** lời giới thiệu vật của một đề mới */
const INTRO = /(?<!\p{L})(?:gồm|cho (?:mạch|một|hai|ba)|một (?:vật|mạch|con lắc|đoạn))(?!\p{L})/iu;
/** Hai việc nối bằng "và", "rồi" mà mỗi vế phải đọc như một câu riêng; vế sau thiếu động từ thì mượn của vế đầu. */
function both(text: string, st: LiveState, find: (name: string) => LivePart | null, last?: ModelAct[]): VoiceOrder | null {
  const parts = text.split(/\s+(?:và|rồi)\s+/iu);
  if (parts.length < 2 || TALK_ONE.test(tidy(text)) || INTRO.test(text)) return null;
  const verb = /^(?:tăng|giảm|đổi|cho|đặt|chỉnh)(?!\p{L})/iu.exec(parts[0])?.[0];
  if (!verb && !parts.every((x) => /\d/.test(x))) return null;
  const open = pending;
  const acts = parts.map((x, i) => {
    let o = voiceOrders(x, st, find, last);
    if (i && verb && !(o && 'acts' in o)) o = voiceOrders(`${verb} ${x}`, st, find, last);
    return o && 'acts' in o && o.acts.every((a) => a.do === 'set') ? o.acts : null;
  });
  pending = open;
  const all = acts.flatMap((a) => a ?? []);
  return !acts.includes(null) && new Set(all.map((a) => a.do === 'set' && a.key)).size === all.length ? {acts: all} : null;
}

/** Tối đa 3 câu lệnh mẫu gần lời vừa nói nhất; câu nào cũng đã tự kiểm là `voiceOrders` hiểu được. */
export function suggestOrders(text: string, st: LiveState): string[] {
  const said = soundKey(tidy(text)).split(' ');
  const near = (label: string) => {
    const w = soundKey(label.replace(/\([^)]*\)/g, ' ')).split(' ').filter(Boolean);
    return w.filter((x) => said.includes(x)).length / Math.max(1, w.length);
  };
  const low = fold(text);
  const n = text.match(/-?\d+(?:,\d+)?/)?.[0];
  const down = DOWN.test(low);
  const heard = unitText(joinSigns(toks(low), []));
  const name = (label: string) => label.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase());
  const lines = st.controls.flatMap((c): [number, string][] => {
    if (c.hidden) return [];
    if (c.kind === 'toggle') return [[near(c.label), `${Number(c.value) || /tat|an/.test(low) ? 'tắt' : 'bật'} ${name(c.label)}`]];
    if (c.kind === 'choice') return (c.options ?? []).filter(([k]) => k !== c.value).map(([, l]): [number, string] => [near(l), `chọn ${name(l)}`]);
    // nghe "70 kg" mà đại lượng này đo bằng µC: nhắc đơn vị, đừng gợi con số vừa nghe
    if (n && numberIn(heard, c.unit) === 'sai-don-vi') return [[near(c.label) + 0.01, `cho ${name(c.label)} bằng … ${c.unit}`]];
    return [[near(c.label) + 0.01, n ? `cho ${name(c.label)} bằng ${n}` : `${down ? 'giảm' : 'tăng'} ${name(c.label)}`]];
  });
  const keep = pending;
  const out: string[] = [];
  const rest: [number, string][] = st.controls.length ? [[0, 'hoàn tác'], [0, 'đặt lại từ đầu']] : st.parts.map((x) => [near(x.label), `chỉ vào ${name(x.label)}`]);
  for (const [, line] of [...lines, ...rest].sort((a, b) => b[0] - a[0])) {
    const o = line.includes('…') ? {} : voiceOrders(line, st, () => null);
    if (o && !('say' in o) && !out.includes(line)) out.push(line);
    if (out.length === 3) break;
  }
  pending = keep;
  return out;
}
