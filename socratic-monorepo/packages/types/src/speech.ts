/** Chữ trên màn hình → câu cho giọng tiếng Việt đọc: đơn vị, kí hiệu, số mũ, kiểu gene thành lời. Bảng và app học sinh dùng chung. */
// đơn vị sau con số → chữ, để giọng tiếng Việt đọc đúng (dài trước ngắn: mT trước T)
const UNITS: [string, string][] = [
  ['kg/m³', 'ki-lô-gam trên mét khối'], ['g/cm³', 'gam trên xăng-ti-mét khối'], ['rad/s', 'ra-đi-an trên giây'], ['kJ/g', 'ki-lô-jun trên gam'], ['J/g', 'jun trên gam'], ['g/mol', 'gam trên mol'], ['L/phút', 'lít trên phút'], ['L/ngày', 'lít trên ngày'], ['mL', 'mi-li-lít'],
  ['kJ/mol', 'ki-lô-jun trên mol'], ['kV/m', 'ki-lô-vôn trên mét'], ['V/m', 'vôn trên mét'], ['N/m', 'niu-tơn trên mét'], ['kV', 'ki-lô-vôn'], ['kcal', 'ki-lô-ca-lo'],
  ['m/s²', 'mét trên giây bình phương'], ['m/s', 'mét trên giây'], ['km/h', 'ki-lô-mét trên giờ'], ['mol/L', 'mol trên lít'],
  ['µm', 'mi-crô-mét'], ['nm', 'na-nô-mét'], ['mm', 'mi-li-mét'], ['cm', 'xăng-ti-mét'], ['km', 'ki-lô-mét'],
  ['mT', 'mi-li-tét-la'], ['µT', 'mi-crô-tét-la'], ['mA', 'mi-li-am-pe'], ['kJ', 'ki-lô-jun'], ['kg', 'ki-lô-gam'], ['Hz', 'héc'], ['kPa', 'ki-lô-pát-xcan'],
  ['µF', 'mi-crô-fa-ra'], ['µC', 'mi-crô-cu-lông'], ['mC', 'mi-li-cu-lông'], ['kΩ', 'ki-lô-ôm'], ['mH', 'mi-li-hen-ri'], ['mV', 'mi-li-vôn'], ['mW', 'mi-li-oát'], ['mJ', 'mi-li-jun'], ['ms', 'mi-li-giây'], ['µs', 'mi-crô-giây'], ['rad', 'ra-đi-an'],
  ['°C', 'độ C'], ['°', 'độ'], ['%', 'phần trăm'], ['Ω', 'ôm'], ['T', 'tét-la'], ['A', 'am-pe'], ['V', 'vôn'], ['W', 'oát'], ['J', 'jun'], ['N', 'niu-tơn'],
  ['K', 'ken-vin'], ['Pa', 'pát-xcan'], ['s', 'giây'], ['m', 'mét'], ['g', 'gam'], ['L', 'lít'],
];
const esc = (u: string) => u.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const UNIT_RE = new RegExp(`(\\d|(?<=^|[\\s=≈(:])\\?)\\s*(${UNITS.map(([u]) => esc(u)).join('|')})(?![\\p{L}\\d₀-₉⁺⁻])`, 'gu');
const UNIT_OF = new Map(UNITS);

const SIGNS: Record<string, string> = {
  '≈': 'xấp xỉ', '×': 'nhân', '→': 'thành', '⇌': 'cân bằng với', '⇔': 'tương đương', '=': 'bằng', '+': 'cộng', '<': 'nhỏ hơn', '>': 'lớn hơn', '≤': 'nhỏ hơn hoặc bằng', '≥': 'lớn hơn hoặc bằng',
  '≫': 'lớn hơn nhiều', '∝': 'tỉ lệ với', '√': 'căn', '½': 'một phần hai', '∪': 'hợp', '∩': 'giao', '⊥': 'vuông góc', '′': 'phẩy', '|': ',', '▶': '', '\u20d7': '',
};
const SIGN_RE = /[≈×→⇌⇔=+<>≤≥≫∝√∪∩⊥′½|▶\u20d7]/g;

const ROMAN: Record<string, string> = {I: 'một', II: 'hai', III: 'ba', IV: 'bốn', V: 'năm', VI: 'sáu', VII: 'bảy'};

/** Chữ hiện trên bảng → câu đọc: đơn vị thành chữ, kí hiệu thành lời. */
/** kiểu gene, giao tử: nghe mà không nhìn thì phải phân biệt được chữ hoa, chữ thường */
const spell = (g: string) => [...g].map((c) => `${c} ${c === c.toUpperCase() ? 'hoa' : 'thường'}`).join(' ');
const geneWords = (s: string) =>
  s.replace(/([A-Za-z])ᴬ/g, '$1 mang A hoa ').replace(/([A-Za-z])ᴮ/g, '$1 mang B hoa ').replace(/([A-Za-z])ᵃ/g, '$1 mang a thường ')
    // từng cặp chữ cùng tên: Aa, AaBb, ddEe
    .replace(/(?<![\p{L}\d])(?:([A-Za-z])(?=[A-Za-z]))(?:[A-Za-z])(?:[A-Za-z]{2}){0,2}(?![\p{L}\d₀-₉⁺⁻])/gu, (g) => ([...g].every((c, i) => i % 2 || (c.toLowerCase() === g[i + 1].toLowerCase() && !(c > g[i + 1]))) && !/^(ii|II)/.test(g) ? spell(g) : g))
    .replace(/^Chuỗi .*/, (g) => g.replace(/\s*→\s*/g, ', rồi đến '))
    .replace(/^(Giao tử[^:]*: )(.+)$/i, (_, a: string, b: string) => a + b.replace(/(?<!\p{L})[A-DEa-de]{1,3}(?!\p{L})(?! (?:hoa|thường))/gu, spell));

export function speechText(s: string): string {
  // đơn vị trước, kiểu gene sau: "1 Aa" không được thành "1 am-pe"
  return geneWords(s
    // dấu vô hình đánh dấu số tính ra (mô hình dựng từ đề)
    .replace(/\u2060/g, '')
    // H là hen-ri khi nói về cuộn cảm, còn lại là nguyên tố hydro
    .replace(/(\d)\s*H(?![\p{L}\d₀-₉⁺⁻])/gu, (m, d: string) => (/cuộn|cảm/i.test(s) ? `${d} hen-ri` : m))
    // T sau số là chu kì khi câu nói về phân rã; "? mm" là số đang che
    .replace(UNIT_RE, (m, d: string, u: string) => (u === 'T' && /bán rã|phân rã|phóng xạ|\dT,/.test(s) ? m : `${d === '?' ? 'bao nhiêu' : d} ${UNIT_OF.get(u)}`)))
    .replace(/(\d)\s*·\s*(?=10[⁻⁰¹²³⁴-⁹])/g, '$1 nhân ')
    // điện tích ion (Cu²⁺, OH⁻) trước, số mũ (10⁻⁵, m²) sau
    .replace(/([²³⁴-⁹]?)([⁺⁻])(?![⁰¹²³⁴-⁹])/g, (_, n: string, sign: string) => ` ${n ? `${'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(n)} ` : ''}${sign === '⁺' ? 'cộng' : 'trừ'} `)
    // hóa trị trong tên chất: "copper(II) sulfate" → "copper hai sulfate"
    .replace(/(?<=\p{L})\((I{1,3}|IV|VI{0,2})\)/gu, (_, r: string) => ` ${ROMAN[r]}`)
    .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080))
    .replace(/\s−\s/g, ' trừ ')
    .replace(SIGN_RE, (c) => ` ${SIGNS[c]} `)
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (x) => ` mũ ${[...x].map((c) => (c === '⁻' ? 'âm ' : String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)))).join('')} `)
    .replace(/(\d)\s*[−–-]\s*(?=\d)/g, '$1 đến ')
    .replace(/[−–-](?=\d)/g, 'âm ')
    .replace(/[$\\{}]/g, ' ')
    .replace(/mét\s+mũ 2(?!\d)/g, 'mét vuông')
    .replace(/mét\s+mũ 3(?!\d)/g, 'mét khối')
    .replace(/·/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/\s+(?=[,.;:?!)])/g, '')
    .trim();
}
