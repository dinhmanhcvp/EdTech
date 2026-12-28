/**
 * ĐIỀU KHIỂN MÔ HÌNH ĐANG MỞ BẰNG LỜI NÓI, không cần AI: "tăng góc nghiêng lên 30 độ", "giảm bớt khối lượng", "chọn thấu kính phân kì",
 * "bật vectơ lực", "làm nổi thiết diện lớn nhất", "chạy", "dừng", "đặt lại", "mô tả hình", "đọc số đo", "đọc câu hỏi", "gợi ý".
 * Đọc nhãn điều khiển của chính mô hình nên mô hình nào cũng dùng được, không có danh sách riêng từng bài. Câu hỏi thì trả null để đi đường Hỏi đáp AI.
 */
import {controlText, fitControl, readoutsText, type LiveControl, type LivePart, type LiveState, type ModelAct} from '../liveModel';
import {storyOf} from '../story';
import {detectPreset, interpretControls, type Control} from './speechGeneric';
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
const UNIT_WORDS = 'mm cm m km um nm g kg s ms phut gio ngay nam niu ton hec von ki lo mi li micro cro na no met giay ga me oat tren binh phuong khoi do c k om am pe ampe tesla electron mol lit phan tram jun calo kcal oat mega cu long fara ken vin h v n a t'.split(' ');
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
  if (relative) Object.defineProperty(act, 'by', {value: Number(((fitControl(c, v) as number) - Number(c.value)).toFixed(6)), enumerable: !spoken});
  return {acts: [act]};
}

// ------------------------------------------------------------------ lời chung chung: "nâng lên", "dốc hơn", "nhanh lên", "xoay sang trái"
const word = (re: string) => new RegExp(`(?<!\\p{L})(?:${re})(?!\\p{L})`, 'u');
/** tính từ chỉ là lệnh khi có ý so sánh, sai khiến đi theo: "cao hơn" chứ không phải "độ cao" */
const more = (re: string) => word(`(?:${re})(?= (?:hơn|lên|đi|ra|lại|xuống|thêm|nữa|vào|một|chút|tí|hẳn|gấp|nhiều))`);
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
  {up: more('mạnh'), down: more('yếu'), labels: [/\bluc\b|dien ap|hieu dien the|suat dien dong|cuong do|bien do|cong suat/, /van toc ban dau|toc do ban/]},
  {up: more('nhanh'), down: more('chậm'), labels: [/van toc|toc do|tan so|gia toc/]},
  {up: more('nóng'), down: more('lạnh|nguội'), labels: [/nhiet do/]},
  {up: more('đặc'), down: more('loãng'), labels: [/nong do/]},
  {up: more('sáng'), down: more('tối'), labels: [/cuong do (?:chum )?(?:anh )?sang|cong suat/]},
  {up: more('dày'), down: more('mỏng'), labels: [/do day/]},
  {up: word('dài (?:\\p{L}+ )?(?:ra|hơn|thêm|lên)|kéo dài'), down: word('ngắn (?:\\p{L}+ )?(?:lại|hơn|đi|bớt)|rút ngắn'), labels: [/chieu dai|do dai|doan day/]},
  {up: word('(?:to|lớn|rộng) (?:ra|hơn|lên|thêm)|phóng (?:to|lớn)|mở rộng'), down: word('(?:nhỏ|bé|hẹp) (?:lại|hơn|đi)|thu (?:nhỏ|hẹp)'), labels: [/ban kinh|dien tich|the tich|chieu rong|do rong/], frame: 'zoom'},
  {up: word('nhiều (?:\\p{L}+ )?(?:hơn|lên|thêm)'), down: word('ít (?:\\p{L}+ )?(?:hơn|đi|lại)'), labels: [/^so (?!hieu)|so luong/]},
];
const OBJECTS = new Set('nem hat lech vat qua nang hinh mo khung no mat phang thau kinh lo xo day bong xe con lac nguon den binh nhin phia ben tren duoi trai phai sang qua cao thap xa gan xoay quay nghieng doc thoai sang toi dac loang nong lanh nguoi mong ngan hep be manh yeu nhanh cham nhieu dich day keo doi chuyen dua phong to thu lon rong vong nhin'.split(' '));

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
  if (fit.length > 1) return {say: `Thầy cô muốn đổi ${fit.slice(0, -1).map((c) => c.label).join(', ')} hay ${fit[fit.length - 1].label}?`};
  if (fit.length === 1) {
    const c = fit[0];
    const mine = new Set([...toks(c.label), ...toks(st.title)]);
    if (unknown.some((w) => !mine.has(w))) return null; // nêu tên một đại lượng khác: không đổi nhầm
    const [lo, hi, v] = [c.min ?? 0, c.max ?? 1, Number(c.value)];
    if (/gấp đôi|(?:gấp|lên) (?:hai|2) lần/.test(low)) return setNumber(c, dir > 0 ? v * 2 : v / 2, true);
    if (spoken !== null && m.frame !== 'turn' && ABSOLUTE.test(s)) return setNumber(c, spoken, false);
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
    if (a.do === 'turn' || a.do === 'move' || a.do === 'zoom') return way ? [] : [a];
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
  if (!('acts' in o)) return true;
  const s = fold(text);
  if (/(?<!\w)(?:mo|xem|hien|dung|ve|cho)(?!\w)/.test(s) && o.acts.some((a) => a.do === 'set') && detectPreset(text) && !UP.test(s) && !DOWN.test(s)) return false;
  if (o.acts.some((a) => a.do !== 'set' || typeof a.value === 'string') || UP.test(s) || DOWN.test(s) || /(?<!\w)(?:bat|tat|an|hien)(?!\w)/.test(s)) return true;
  // đặt số tuyệt đối mà đường đọc từng chữ không ra đúng như vậy (nhãn có chữ số, kí hiệu đọc thành lời, nói bằng tính từ…) thì cũng là lệnh
  const read = interpretControls(text, (st?.controls ?? []).filter((c) => c.kind === 'number').map(asControl), st?.id ?? '')?.params ?? {};
  return Object.keys(read).length !== o.acts.length || !o.acts.every((a) => a.do === 'set' && read[a.key] === a.value);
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
export function voiceOrders(text: string, st: LiveState | null, find: (name: string) => LivePart | null, last?: ModelAct[]): VoiceOrder | null {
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
