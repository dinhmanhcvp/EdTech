/**
 * Lời đọc đề (hoặc đề gõ) → các số kèm đơn vị, kí hiệu và lời đứng quanh nó. Phần chung của mọi bộ đọc đề Lí, Hóa, Sinh.
 * Ba bản chữ cùng độ dài, cùng chỉ số: `raw` (nguyên hoa, thường: phân biệt H henry / h giờ, M mol/L / m mét), `s` chữ thường có dấu, `t` chữ thường bỏ dấu.
 */
import {parseLiteral, parseNumberAt} from '../voice/viNumber';

export interface Num {
  value: number;
  /** họ đại lượng: mass, length, time, speed…; '' = số trần */
  fam: string;
  /** giá trị theo đơn vị gốc của họ (xem `UNITS`) */
  si: number;
  /** chữ của số và đơn vị, để báo lại cho người đọc */
  text: string;
  /** kí hiệu đứng ngay trước ("m1", "v0", "alpha", "goc toi" không tính) */
  sym: string;
  /** chữ bỏ dấu đứng trước, tính từ số liền trước (tối đa 60 kí tự) và chữ đứng ngay sau (30 kí tự) */
  before: string;
  after: string;
  at: number;
  end: number;
  /** số nằm trong một dãy "lần lượt / tương ứng …": lời dẫn của dãy (bỏ dấu), các số cùng dãy chung một đối tượng */
  list?: {head: string};
  /** chỗ đứng của kí hiệu khi `sym` được nối từ danh sách kí hiệu */
  symAt?: number;
}
export interface Problem {
  raw: string;
  s: string;
  t: string;
  nums: Num[];
  /** đề đang đọc dở: hiện được gì thì hiện, chưa cần đủ dữ kiện */
  live?: boolean;
}

/** cùng độ dài với chữ vào (chữ vào đã NFC) */
const flat = (s: string) => [...s].map((c) => { const d = c.normalize('NFD')[0]; return (d === 'đ' ? 'd' : d === 'Đ' ? 'D' : d).slice(0, c.length); }).join('');

/** [cách viết/đọc (bỏ dấu, chữ thường), họ, hệ số về đơn vị gốc, chữ hoa/dấu bắt buộc]. Cụm dài đứng trước. */
const PER = '\\s*(?:\\/|tren|moi|mot)\\s*';
const METRE = '(?:m|met)';
const SEC = '(?:s|giay)';
const UNITS: [string, string, number, RegExp?][] = [
  [`${METRE}${PER}${SEC}\\s*(?:\\^?2|binh(?: phuong)?)`, 'accel', 1],
  [`${METRE}${PER}${SEC}`, 'speed', 1],
  [`(?:km|ki ?lo ?met|cay so)${PER}(?:h|gio)`, 'speed', 1 / 3.6],
  [`(?:cm|(?:x[ea]n|cen) ?ti ?met)${PER}${SEC}`, 'speed', 0.01],
  [`rad(?:ian)?${PER}${SEC}`, 'angspeed', 1],
  [`vong${PER}phut`, 'freq', 1 / 60],
  [`vong${PER}${SEC}`, 'freq', 1],
  [`(?:n|niu ?ton)${PER}${METRE}\\s*(?:\\^?3|khoi)`, 'density', 0.1],
  [`(?:n|niu ?ton)${PER}(?:cm|(?:x[ea]n|cen) ?ti ?met)`, 'springk', 100],
  [`(?:n|niu ?ton)${PER}${METRE}`, 'springk', 1],
  [`(?:v|von)${PER}${METRE}`, 'field', 1],
  [`(?:kg|ki ?lo ?gam)${PER}${METRE}\\s*(?:\\^?3|khoi)`, 'density', 1],
  [`(?:g|gam)${PER}(?:cm|(?:x[ea]n|cen) ?ti ?met)\\s*(?:\\^?3|khoi)`, 'density', 1000],
  [`(?:g|gam)${PER}(?:ml|mi ?li ?lit)`, 'density', 1000],
  [`(?:kj|ki ?lo ?jun)${PER}mol`, 'molenergy', 1],
  // nhiệt dung riêng "J/(kg·K)", "J/kg.độ"; nhiệt nóng chảy, hóa hơi riêng "J/kg": phải đứng trước J trần
  [`(?:kj|ki ?lo ?jun)${PER}\\(?\\s*(?:kg|ki ?lo ?gam)\\s*(?:\\.|·|⋅|\\*|nhan )?\\s*(?:k|ken ?vin|°c|do(?: c)?)(?:\\s*\\))?`, 'heatcap', 1000],
  [`(?:j|jun)${PER}\\(?\\s*(?:kg|ki ?lo ?gam)\\s*(?:\\.|·|⋅|\\*|nhan )?\\s*(?:k|ken ?vin|°c|do(?: c)?)(?:\\s*\\))?`, 'heatcap', 1],
  [`(?:kj|ki ?lo ?jun)${PER}(?:kg|ki ?lo ?gam)`, 'latent', 1000],
  [`(?:j|jun)${PER}(?:kg|ki ?lo ?gam)`, 'latent', 1],
  [`mol${PER}(?:l|lit)`, 'conc', 1],
  ['(?:cm|(?:x[ea]n|cen) ?ti ?met)\\s*(?:\\^?3|khoi(?! luong))|ml|mi ?li ?lit', 'volume', 0.001],
  ['(?:dm|de ?xi ?met)\\s*(?:\\^?3|khoi(?! luong))', 'volume', 1],
  [`${METRE}\\s*(?:\\^?3|khoi(?! luong))`, 'volume', 1000],
  ['(?:cm|(?:x[ea]n|cen) ?ti ?met)\\s*(?:\\^?2|vuong(?! goc))', 'area', 1e-4],
  [`${METRE}\\s*(?:\\^?2|vuong(?! goc))`, 'area', 1],
  ['mmhg|mi ?li ?met thuy ngan', 'pressure', 133.3],
  ['kpa', 'pressure', 1000], ['pa|pascal|paxcan', 'pressure', 1], ['atm|at ?mot ?phe', 'pressure', 101325], ['bar', 'pressure', 1e5],
  ['km|ki ?lo ?met', 'length', 1000], ['dm|de ?xi ?met', 'length', 0.1], ['cm|(?:x[ea]n|cen) ?ti ?met|x[ea]n ?ti|xang ?ti ?met', 'length', 0.01], ['phan(?! (?:tram|tu|lop|li|ly)\\b)', 'length', 0.01, /^phân$/],
  ['mm|mi ?li ?met', 'length', 0.001], ['um|micro ?met|mi ?cro ?met', 'length', 1e-6], ['nm|na ?no ?met', 'length', 1e-9],
  ['kg|ki ?lo ?gam|ki ?lo(?!\\w)|ky|can(?! bang)', 'mass', 1], ['mg|mi ?li ?gam', 'mass', 1e-6], ['g|gam|gram', 'mass', 0.001, /^(?!G$)/], ['tan', 'mass', 1000, /^tấn$/i],
  ['ms|mi ?li ?giay', 'time', 0.001], ['phut', 'time', 60], ['gio|h', 'time', 3600, /^(?:giờ|gio|h)$/], ['ngay', 'time', 86400], ['nam', 'time', 31557600, /^năm$/], ['s|giay', 'time', 1],
  ['khz|ki ?lo ?hec', 'freq', 1000], ['mhz|me ?ga ?hec', 'freq', 1e6], ['hz|hec', 'freq', 1],
  ['kn|ki ?lo ?niu ?ton', 'force', 1000], ['n(?! ?(?:=|bang \\d))|niu ?ton', 'force', 1],
  ['kwh|ki ?lo ?oat gio', 'energy', 3.6e6], ['kw|ki ?lo ?oat', 'power', 1000], ['mw|me ?ga ?oat', 'power', 1e6], ['w|oat|watt?', 'power', 1],
  ['mev|me ?ga ?e ?lec ?tron ?von', 'ev', 1e6], ['ev|e ?lec ?tron ?von', 'ev', 1], ['kj|ki ?lo ?jun', 'energy', 1000], ['j|jun', 'energy', 1], ['kcal|ki ?lo ?calo', 'energy', 4186],
  ['kv|ki ?lo ?von', 'volt', 1000], ['mv|mi ?li ?von', 'volt', 0.001], ['v|von(?! ?ke)', 'volt', 1],
  ['ma|mi ?li ?ampe', 'amp', 0.001, /^(?:mA|mi.*)$/], ['a|am ?pe(?! ?ke)', 'amp', 1, /^(?:A|am ?pe)$/i],
  ['kω|kohm|ki ?lo ?om', 'ohm', 1000], ['ω|ohm|om', 'ohm', 1],
  ['uf|micro ?fara', 'cap', 1], ['nf|na ?no ?fara', 'cap', 0.001], ['pf|pi ?co ?fara', 'cap', 1e-6], ['f|fara', 'cap', 1e6, /^(?:F|fara)$/],
  ['mh|mi ?li ?hen ?r[iy]', 'ind', 0.001], ['h|hen ?r[iy]', 'ind', 1, /^(?:H|hen.*)$/i],
  ['uc|micro ?(?:cu ?long|coulomb)', 'charge', 1], ['nc|na ?no ?(?:cu ?long|coulomb)', 'charge', 0.001], ['(?:°|do) ?(?:c|xe|celsius)', 'temp', 1], ['c|cu ?long|coulomb', 'charge', 1e6, /^(?:C|cu.*|co.*)$/i],
  ['mt|mi ?li ?tesla', 'tesla', 0.001], ['t|tesla', 'tesla', 1, /^(?:T|tesla)$/i],
  ['k|ken ?vin', 'kelvin', 1, /^(?:K|ken.*)$/i],
  ['mol', 'mol', 1], ['m', 'conc', 1, /^M$/], ['l|lit', 'volume', 1],
  ['°|do(?! (?:gene?|allele|alen|dot bien|mot|hai|cap|nst|nhiem))', 'angle', 1, /^(?:°|độ|do)$/i], ['rad(?:ian)?', 'angle', 180 / Math.PI],
  ['%|phan tram', 'percent', 1], ['dp|di ?op|dio?p', 'diop', 1],
  [METRE, 'length', 1],
];
const COMPILED = UNITS.map(([re, fam, k, need]) => ({re: new RegExp(`^\\s*(${re})(?![a-z0-9ω])`), fam, k, need}));

/** chữ thường bỏ dấu, chỉ số và số mũ thành chữ số, cùng độ dài với chữ vào: dạng `unitAt` đọc được */
export const mapped = (s: string) => flat([...s].map((c) => { const d = SUBS[c] ?? c; return d.length === c.length ? d : c; }).join('').toLowerCase());
export function unitAt(raw: string, t: string, i: number): {fam: string; k: number; end: number} | null {
  const rest = t.slice(i, i + 40);
  for (const u of COMPILED) {
    const m = u.re.exec(rest);
    if (!m) continue;
    const end = i + m[0].length;
    if (u.need && !u.need.test(raw.slice(end - m[1].length, end))) continue;
    // "370 A-B-D-": lớp kiểu hình trong đề di truyền, không phải 370 ampe
    if (m[1].length === 1 && /^[-_‐–][A-Za-z]/.test(raw.slice(end))) continue;
    return {fam: u.fam, k: u.k, end};
  }
  return null;
}

const DIGIT_WORD = /^(?:không|một|mốt|hai|ba|bốn|tư|năm|lăm|nhăm|sáu|bảy|bẩy|tám|chín|mười|mươi|trăm|nghìn|ngàn|linh|lẻ|phẩy|chấm)$/;
const FOLD_WORD: Record<string, string> = {'mốt': 'mot', 'nhăm': 'lam', 'bẩy': 'bay', 'lẻ': 'le'};
/** số đọc bằng chữ (đủ dấu) → chữ số. Một từ đơn ("hai vật", "một") chỉ đổi khi đứng ngay trước đơn vị hoặc ngay sau "bằng". */
function spellOut(raw: string): string {
  const parts = raw.split(/(\s+|[,;:.()=]+(?=\s|$))/);
  const out: string[] = [];
  for (let i = 0; i < parts.length; ) {
    const run: string[] = [];
    let j = i;
    while (j < parts.length && DIGIT_WORD.test(parts[j].toLowerCase())) {
      run.push(parts[j].toLowerCase());
      j += parts[j + 1] !== undefined && /^\s+$/.test(parts[j + 1]) && DIGIT_WORD.test((parts[j + 2] ?? '').toLowerCase()) ? 2 : 1;
      if (/^(?:\s+|[,;:.()=]+)$/.test(parts[j] ?? '')) break;
    }
    const n = run.length ? parseNumberAt(run.map((w) => FOLD_WORD[w] ?? flat(w)), 0) : null;
    if (!n || n.end < run.length) {
      out.push(parts[i++]);
      continue;
    }
    const next = parts.slice(j).join('');
    const nextT = flat(next).toLowerCase();
    const lone = run.length === 1;
    const said = /(?:bằng|là|=)\s*$/i.test(out.join('').slice(-12));
    if (lone && (/^(?:linh|lẻ|phẩy|chấm|mươi|trăm|nghìn|ngàn)$/.test(run[0]) || !(unitAt(next, nextT, 0) || (said && run[0] !== 'một')))) {
      out.push(parts[i++]);
      continue;
    }
    out.push(String(n.value).replace('.', ','));
    i = j;
  }
  return out.join('');
}

/** "L = 2/π H", "10⁻⁴/(2π) F", "1 phần pi": số viết theo π → số thường, để còn đọc được đơn vị đứng sau */
const overPi = (s: string) => s.replace(/(?<![\d.,\p{L}])(\d+(?:[.,]\d+)?(?:e-?\d+)?)\s*(?:\/|trên|phần)\s*(?:\(\s*(\d+(?:[.,]\d+)?)?\s*\.?\s*(?:π|pi)\s*\)|(\d+(?:[.,]\d+)?)?\s*\.?\s*(?:π|pi)(?!\p{L}))/giu, (_, a: string, b?: string, c?: string) =>
  String(Number((Number(a.replace(',', '.')) / (Number((b ?? c ?? '1').replace(',', '.')) * Math.PI)).toPrecision(4))).replace('.', ','));
/** chiết suất viết bằng căn, bằng phân số ("√2", "căn 3", "4/3") */
const rootIndex = (s: string) => s.replace(/(chiết suất[^.,;\d√]{0,30}?|(?<!\p{L})n\d?\s*(?:=|bằng)\s*)(?:(?:căn(?: bậc hai| bậc 2)?(?: của)?|√)\s*\(?(\d+)\)?|(\d+)\s*\/\s*(\d+))(?![\d.,]*\d)/giu, (_, lead: string, r?: string, a?: string, b?: string) =>
  `${lead}${String(Number((r ? Math.sqrt(+r) : +a! / +b!).toFixed(3))).replace('.', ',')}`);
/** đề gõ không dấu: trả dấu cho những từ mà bộ đọc dựa vào (cùng độ dài, chỉ số không đổi) */
const ACCENTS = ['mặt phẳng nghiêng', 'mặt nghiêng', 'dốc nghiêng', 'ròng rọc', 'lò xo', 'con lắc đơn', 'con lắc', 'ném xiên', 'ném ngang', 'ném', 'thả rơi', 'rơi tự do', 'rơi', 'thẳng đứng', 'dao động', 'biên độ', 'chu kì', 'tần số', 'ma sát', 'kéo', 'đẩy', 'lực', 'nằm ngang', 'sàn', 'va chạm', 'đòn bẩy', 'gia tốc', 'nhanh dần', 'chậm dần', 'thẳng đều', 'chuyển động', 'khởi hành', 'điện tích', 'điện trường', 'treo', 'vật', 'xe', 'ô tô', 'chạy', 'đi', 'rồi', 'sau đó', 'đẳng nhiệt', 'đẳng áp', 'đẳng tích', 'khối khí', 'lượng khí', 'xi lanh', 'chu kì bán rã', 'phóng xạ', 'giao thoa ánh sáng', 'khoảng vân', 'vân sáng', 'sóng', 'sợi dây', 'tròn đều', 'thuyền', 'sông', 'nhúng', 'chất lỏng'].sort((a, b) => b.length - a.length).map((w): [RegExp, string] => [new RegExp(`(?<![a-z])${flat(w)}(?![a-z])`, 'g'), w]);
const accented = (s: string) => (s.length > 24 && s === flat(s) ? ACCENTS.reduce((a, [re, w]) => a.replace(re, w), s.replace(/(?<![a-z])roi(?= (?:quay|tro|ve (?:a|b|nha)(?![a-z])|nghi|dap|chay))/g, 'rồi')) : s);

const SUBS: Record<string, string> = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '²': '2', '³': '3', 'µ': 'u', 'μ': 'u', 'Ω': 'ω', '−': '-', '–': '-', '⁻': '-', '⁰': '0', '¹': '1', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9'};
/** chuẩn hóa một lần: LaTeX, chỉ số, số mũ mười, số bằng chữ, "một mét hai", "nửa mét", "R 1 bằng" */
export function tidyText(text: string): string {
  let s = (text || '').normalize('NFC').replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/($2)').replace(/\\pi(?![a-z])/g, 'π').replace(/\\sqrt\{([^{}]+)\}/g, '√$1');
  s = s.replace(/\\(?:text|mathrm|operatorname)\{([^}]*)\}/g, ' $1 ').replace(/\\(?:alpha)/g, 'alpha').replace(/\\circ/g, '°').replace(/\\(?:Omega|omega)/g, 'Ω').replace(/\\(?:mu)\s*/g, 'µ').replace(/\\times|\\cdot/g, '×').replace(/\\[,;! ]/g, ' ').replace(/[\\${}]/g, '').replace(/\^°/g, '°');
  // μ = 0,2 là hệ số ma sát, không phải tiền tố micro
  s = s.replace(/[µμ](?=\s*(?:=|bằng|là))/g, 'mu ');
  s = s.replace(/10\s*(?:\^\s*)?([⁻−–-]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, e: string) => `10^${[...e].map((c) => SUBS[c] ?? c).join('')}`);
  s = [...s].map((c) => SUBS[c] ?? c).join('').replace(/_/g, '').replace(/α/g, 'alpha').replace(/λ/g, 'lamda').replace(/ρ/g, 'rho').replace(/φ/g, 'phi').replace(/Δ/g, 'delta ');
  s = spellOut(s);
  s = s.replace(/(\d(?:[.,]\d+)?)\s*(?:×|x|\.|·|⋅|\*|nhân(?: với)?)\s*(?:10|mười)\s*(?:\^|mũ)\s*(-|trừ|âm)?\s*(\d+)/gi, (_, a: string, neg: string, e: string) => `${a}e${neg ? '-' : ''}${e}`);
  s = s.replace(/(?<![\d.,e])(?:10|mười)\s*(?:\^|mũ)\s*(-|trừ|âm)?\s*(\d+)/gi, (_, neg: string, e: string) => `1e${neg ? '-' : ''}${e}`);
  s = rootIndex(overPi(s));
  s = s.replace(/nửa\s+(?=(?:mét|m|ki|kg|giây|lít)(?!\p{L}))/giu, '0,5 ').replace(/(\d+)\s*(mét|m|kg|ki lô gam|ki lô|giây|lít|phút)\s+rưỡi/giu, '$1,5 $2');
  // "một mét hai" = 1,2 m; "1 m 2 vật" thì không
  s = s.replace(/(?<![\d.,])(\d+)\s*(?:mét|m)\s+(\d{1,2})(?=\s*(?:[,.;]|$|và|so|thì|treo|trên|xuống|dao động|được|đặt|gắn|nối|rơi|ở|tại|với|kéo|khi|quay))/giu, '$1,$2 m');
  // kí hiệu đọc rời: "R 1 bằng 10", "m 2 bằng"
  s = s.replace(/(?<![\p{L}\d])([RrmMqQFfvVUuCcLlEeDdSsTtIiNnKkĐđAa])\s+([0-9])(?![\d.,]|\s*(?:°|[a-zà-ỹ%WVAΩNJ]))/gu, '$1$2').replace(/(?<![\p{L}\d])([RrmMqQFfvVUuCcLlEeDdSsTtIiNnKkĐđAa])\s+([0-9])(?=\s*(?:bằng|là|=|nối|mắc|song|và\s+[RrmMqQFfVvĐđC]\s*\d))/gu, '$1$2');
  s = s.replace(/(?<![\p{L}\d])([RrmMqQFfvVCcĐđ])\s+(một|hai|ba)(?=\s*(?:bằng|là|=|nối|mắc|song|và\s+[RrmMqQFfVvĐđC]))/giu, (_, a: string, d: string) => a + {'một': 1, 'hai': 2, 'ba': 3}[d.toLowerCase()]);
  return s.replace(/\s+/g, ' ').trim();
}

/** đơn vị đọc bằng chữ → kí hiệu, để câu báo lại viết đúng như vở */
const SPOKEN: [RegExp, string][] = [
  [/ki ?l[ôo] ?gam|ki ?l[ôo](?! ?[a-zà-ỹ])|kí l[ôo]/giu, 'kg'], [/mi ?li ?gam/giu, 'mg'], [/gam|gram/giu, 'g'], [/ki ?l[ôo] ?m[ée]t|cây số/giu, 'km'], [/(?:x[eă]n|cen) ?ti ?m[ée]t|xăng ?ti ?m[ée]t/giu, 'cm'], [/đề ?xi ?m[ée]t/giu, 'dm'], [/mi ?li ?m[ée]t(?! thủy)/giu, 'mm'], [/mi ?cr[oô] ?m[ée]t/giu, 'µm'], [/na ?n[ôo] ?m[ée]t/giu, 'nm'], [/m[ée]t/giu, 'm'],
  [/ki ?l[ôo] ?niu ?t[ơo]n/giu, 'kN'], [/niu ?t[ơo]n|newton/giu, 'N'], [/ki ?l[ôo] ?[ôo]m/giu, 'kΩ'], [/[ôo]m|ohm|ω/giu, 'Ω'], [/ki ?l[ôo] ?v[ôo]n/giu, 'kV'], [/mi ?li ?v[ôo]n/giu, 'mV'], [/v[ôo]n/giu, 'V'], [/mi ?li ?am ?pe/giu, 'mA'], [/am ?pe/giu, 'A'], [/ki ?l[ôo] ?oát/giu, 'kW'], [/oát|watt?/giu, 'W'],
  [/mi ?cr[oô] ?(?:cu ?l[ôo]ng|coulomb)|uc$/giu, 'µC'], [/na ?n[ôo] ?(?:cu ?l[ôo]ng|coulomb)/giu, 'nC'], [/cu ?l[ôo]ng|coulomb/giu, 'C'], [/mi ?cr[oô] ?fara|uf$/giu, 'µF'], [/fara/giu, 'F'], [/mi ?li ?henry|mi ?li ?hen ?r[iy]/giu, 'mH'], [/henry|hen ?r[iy]/giu, 'H'], [/tesla/giu, 'T'], [/ki ?l[ôo] ?hec|ki ?l[ôo] ?h[ée]c/giu, 'kHz'], [/hec|h[ée]c/giu, 'Hz'], [/ki ?l[ôo] ?jun/giu, 'kJ'], [/jun/giu, 'J'], [/pascal|paxcan/giu, 'Pa'], [/phần trăm/giu, '%'], [/mi ?li ?lít/giu, 'ml'], [/lít/giu, 'l'], [/ken ?vin/giu, 'K'], [/(?:độ (?:c|xê|celsius)|(?<![a-zà-ỹ])do c)$/giu, '°C'], [/độ/giu, '°'], [/mi ?li ?giây/giu, 'ms'], [/giây/giu, 's'], [/giờ/giu, 'h'],
];
const shown = (s: string) => SPOKEN.reduce((a, [re, u]) => a.replace(re, u), s)
  .replace(/\s*(?:trên|mỗi|\/)\s*(?:một )?(?=[a-zA-Z])/gu, '/').replace(/\s*(?:bình phương|\^2|(?<=[ms])2$)/gu, '²').replace(/(?<=m)\s*vuông(?! góc)/gu, '²').replace(/(?<=m)\s*(?:khối(?! lượng)|\^3|3$)/gu, '³')
  .replace(/^(?:âm|trừ)\s+/iu, '−')
  .replace(/^(-?)([\d.,]+)e(-?\d+)/, (_, m: string, a: string, e: string) => `${m}${a === '1' ? '' : `${a}·`}10${[...e].map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')}`)
  .replace(/(\d)\s*°/, '$1°').replace(/([\d⁰¹²³⁴⁵⁶⁷⁸⁹])(?=[a-zA-ZµΩ%])/u, '$1 ');
const GREEK: Record<string, string> = {alpha: 'α', beta: 'β', phi: 'φ', rho: 'ρ', mu: 'μ', muy: 'μ', lamda: 'λ', lambda: 'λ', delta: 'Δ', omega: 'ω'};
/** kí hiệu có thật trong đề ("m1", "R₂", "v0", "μ"), bỏ mẩu cuối của một từ tiếng Việt ("là", "của", "cự") */
export function symbolOf(raw: string, n: Pick<Num, 'sym' | 'at'> & Partial<Pick<Num, 'symAt' | 'fam'>>): string {
  if (!n.sym) return '';
  // "hai đầu AB là 12 V": AB là đoạn mạch, số ấy là hiệu điện thế
  if (n.sym === 'ab' && n.fam === 'volt') return 'U';
  const upTo = n.symAt === undefined ? n.at : n.symAt + 3;
  const g = /^([a-z]+?)(\d?)$/.exec(n.sym);
  const [name, i] = [g?.[1] ?? n.sym, g?.[2] ?? ''];
  const sub = i && '₀₁₂₃₄₅₆₇₈₉'[+i];
  if (GREEK[name]) return GREEK[name] + sub;
  const seen = [...raw.slice(Math.max(0, upTo - 30), upTo).matchAll(new RegExp(`(?<![\\p{L}])(${name})\\s?${i}(?![\\p{L}\\d])`, 'giu'))].pop()?.[1];
  // "A-B là 10 cM": khoảng cách của một cặp gene, giữ cả hai tên
  if (seen && /^[A-Z]$/.test(seen) && /^[\d.,]+\s*cM/.test(raw.slice(n.at))) {
    const two = [...raw.slice(Math.max(0, n.at - 30), n.at).matchAll(/(?<![\p{L}\d])([A-Z])\s?(?:-|–|—|và|cách|với)\s?(?:(?:gene|gen) )?([A-Z])(?![\p{L}\d])/gu)].pop();
    if (two?.[2] === seen) return `${two[1]}-${seen}`;
  }
  return !seen || (seen.length > 1 && seen === seen.toLowerCase()) ? '' : (name === 'r' && i ? 'R' : seen) + sub;
}

const SYMBOL = /(?:^|[^a-z0-9])((?:alpha|beta|phi|rho|muy?|lamda|lambda|delta|omega|[a-z]{1,2})\s?[0-9]?)\s*(?:=|:|bang|la|co gia tri|khoang|,)*\s*$/;
export function parseProblem(text: string, live = false): Problem {
  const raw = tidyText(text);
  const s = accented(raw.toLowerCase());
  const t = flat(s);
  const nums: Num[] = [];
  const re = /(?<![a-z0-9.,])(?:(-|am |tru )\s*)?(\d+(?:[.,]\d+)*(?:e-?\d+)?)/g;
  let last = 0;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    const [mant, exp] = m[2].split('e');
    const v0 = parseLiteral(mant);
    if (v0 === null) continue;
    // "6 V - 3 W": gạch nối hai số ghi, không phải dấu âm
    const pre = t.slice(0, m.index);
    const minus = !!m[1] && (m[1] !== '-' || (!/\d\s?(?!va )[a-zω°%/]{0,6}\s*$/.test(pre) && (/-\d/.test(m[0]) || /(?:^|[=(:,]|\bla|\bbang)\s*$/.test(pre))));
    const from = minus ? m.index : m.index + m[0].length - m[2].length;
    const value = (minus ? -1 : 1) * Number((exp ? v0 * 10 ** Number(exp) : v0).toPrecision(12));
    let end = m.index + m[0].length;
    const u = unitAt(raw, t, end);
    if (!u && /^[a-z]/.test(t.slice(end))) continue; // "2x", "3d", "14c"
    if (u) end = u.end;
    const before = t.slice(Math.max(last, from - 60), from);
    // "lúc 7 giờ (30 phút)" là giờ trên đồng hồ, không phải khoảng thời gian
    const prev = nums[nums.length - 1];
    const clock = u?.fam === 'time' && ((u.k === 3600 && /\bluc\s*$/.test(before)) || (u.k === 60 && prev?.fam === 'clock' && !before.trim()));
    nums.push({
      value, fam: clock ? 'clock' : u?.fam ?? '', si: Number((value * (u?.k ?? 1)).toPrecision(12)), text: shown(raw.slice(from, end).trim()),
      // "tại B 30 phút": chữ chỉ nơi chốn
      // "o 100 do C" là chữ "ở" gõ không dấu
      sym: SYMBOL.exec(before)?.[1].trim() === 'o' || /(?<![a-z])(?:tai|o|den|tu|toi|ve) [a-e] *$/.test(before) ? '' : (SYMBOL.exec(before)?.[1] ?? '').replace(/\s/g, ''), before, after: t.slice(end, end + 30), at: from, end,
    });
    last = end;
    re.lastIndex = Math.max(re.lastIndex, end);
  }
  lists(t, nums);
  return {raw, s, t, nums, ...(live ? {live} : {})};
}

const SEP = /^\s*(?:,|;|va(?![a-z]))\s*$/;
const NAMES = /(?<![a-z0-9])(?:[a-z] ?[0-9]|[rlc](?![a-z0-9]))(?:\s*(?:,|va(?![a-z]))\s*(?:[a-z] ?[0-9]|[rlc](?![a-z0-9])))+/g;
/** "2, 4 và 6 ôm": số trần mượn đơn vị của số sau; "R1, R2 lần lượt là …": kí hiệu nối với số theo thứ tự */
function lists(t: string, nums: Num[]): void {
  const joined = (i: number) => SEP.test(t.slice(nums[i].end, nums[i + 1].at));
  for (let i = nums.length - 2; i >= 0; i--) {
    const [a, b] = [nums[i], nums[i + 1]];
    if (a.fam || !b.fam || b.fam === 'clock' || !joined(i)) continue;
    let j = i;
    while (j > 0 && !nums[j - 1].fam && joined(j - 1)) j--;
    // "vật 1 và 2 kg" là nhãn; dãy không có "và", không có "lần lượt" thì không đoán
    const lead = t.slice(0, nums[j].at).split(/[.;?]/).pop()!;
    if (/(?:vat|xe|diem|cau|bai|hinh|thu|lop) $/.test(lead) || !(/va/.test(t.slice(a.end, b.at)) || /lan luot|tuong ung/.test(lead) || (i + 2 < nums.length && joined(i + 1) && nums[i + 2].fam === b.fam))) continue;
    Object.assign(a, {fam: b.fam, si: Number((a.value * (b.value ? b.si / b.value : 1)).toPrecision(12)), text: `${a.text} ${b.text.replace(/^[^ ]* ?/, '')}`.trim()});
  }
  let prev = 0;
  for (const m of t.matchAll(/(?<![a-z])(?:lan luot|tuong ung)(?![a-z])/g)) {
    let i = nums.findIndex((n) => n.at >= m.index && n.at >= prev);
    if (i < 0 || nums[i].at - m.index > 60 || /[.;?]/.test(t.slice(m.index, nums[i].at))) continue;
    const run = [nums[i]];
    while (i + 1 < nums.length && joined(i)) run.push(nums[++i]);
    const head = t.slice(prev, run[0].at).split(/[.;?](?!\d)/).pop()!;
    const from = run[0].at - head.length;
    prev = run[run.length - 1].end;
    const list = {head};
    run.forEach((n) => (n.list = list));
    const said = [...head.matchAll(NAMES)].pop();
    if (!said || /\d/.test(head.slice(said.index + said[0].length))) continue;
    const names = [...said[0].matchAll(/[a-z] ?[0-9]|[rlc](?![a-z0-9])/g)].filter((x) => x[0] !== 'va');
    const same = run.filter((n) => n.fam === run[0].fam);
    const to = run.length === names.length ? run : same.length === names.length ? same : [];
    to.forEach((n, k) => Object.assign(n, {sym: names[k][0].replace(' ', ''), symAt: from + said.index + names[k].index}));
  }
}

export interface Want {
  fam: string;
  /** kí hiệu của đại lượng trong đề ("m1", "v0") */
  sym?: RegExp;
  /** lời gọi tên nó, xét trên chữ bỏ dấu đứng trước số */
  near?: RegExp;
  /** lời cấm: số này là của đại lượng khác */
  not?: RegExp;
}
/**
 * Lấy số cho một đại lượng: khớp kí hiệu trước, rồi khớp lời gọi tên, sau cùng là số DUY NHẤT còn lại của họ đó.
 * Số đã lấy ghi vào `used` nên không ai lấy lại; không có thì trả undefined, không đoán.
 */
export function take(p: Problem, used: Set<Num>, w: Want): number | undefined {
  const free = p.nums.filter((n) => n.fam === w.fam && !used.has(n) && !(w.not && w.not.test(n.before.slice(-40))));
  const bySym = w.sym && free.find((n) => w.sym!.test(n.sym));
  // lời gọi tên gần số nhất thắng
  const byName = w.near && free.map((n) => ({n, i: Math.max(-1, ...[...n.before.matchAll(new RegExp(w.near!.source, 'g'))].map((m) => m.index! + m[0].length - n.before.length + 1000))})).filter((q) => q.i >= 0).sort((a, b) => b.i - a.i)[0]?.n;
  const hit = bySym || byName || (free.length === 1 && (w.fam !== '' ) ? free[0] : undefined);
  if (hit) used.add(hit);
  return hit?.si;
}
