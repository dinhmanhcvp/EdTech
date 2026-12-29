/**
 * Đơn vị vật lí/toán nói thành lời → mã chuẩn, và đổi giữa các đơn vị cùng họ.
 * Mã chuẩn: ascii, đúng một mã cho một đơn vị ("mps" = m/s, "deg" = độ, "ohm" = Ω…).
 * Chỉ đổi trong cùng một họ (cm → m, g → kg, km/h → m/s…); khác họ thì KHÔNG đổi (trả null) chứ không đoán.
 */

/** mã chuẩn → [họ, hệ số về đơn vị gốc của họ] */
const FAMILY: Record<string, [string, number]> = {
  mm: ['length', 0.001], cm: ['length', 0.01], m: ['length', 1], km: ['length', 1000], um: ['length', 1e-6], nm: ['length', 1e-9],
  g: ['mass', 0.001], kg: ['mass', 1], lang: ['mass', 0.1],
  W: ['power', 1], kW: ['power', 1000], MW: ['power', 1e6], kWh: ['energy', 1],
  ms: ['time', 0.001], s: ['time', 1], min: ['time', 60], hour: ['time', 3600], day: ['time', 86400],
  mps: ['speed', 1], kmh: ['speed', 1 / 3.6],
  mps2: ['accel', 1],
  N: ['force', 1], npm: ['springk', 1], Hz: ['freq', 1], V: ['volt', 1], A: ['amp', 1], ohm: ['ohm', 1],
  deg: ['angle', 1], rad: ['angle', 180 / Math.PI], radps: ['angspeed', 1], C: ['celsius', 1], uF: ['capacity', 1], H: ['inductance', 1], mL: ['volume', 1], bpm: ['bpm', 1], K: ['kelvin', 1], uC: ['charge', 1], mT: ['mT', 1], T: ['tesla', 1], MeV: ['MeV', 1], kcal: ['kcal', 1],
  pct: ['percent', 1], kgm3: ['density', 1],
};

/** chuỗi đơn vị ghi trên thanh trượt → mã chuẩn (null: không nhận ra, ví dụ "đvtđ", "V/div") */
const SLIDER_UNITS: Record<string, string> = {
  mm: 'mm', cm: 'cm', m: 'm', km: 'km', 'µm': 'um', 'μm': 'um', nm: 'nm', g: 'g', kg: 'kg', s: 's', ms: 'ms', 'phút': 'min', 'giờ': 'hour', 'ngày': 'day',
  'm/s': 'mps', 'km/h': 'kmh', 'm/s²': 'mps2', N: 'N', 'N/m': 'npm', Hz: 'Hz', V: 'V', A: 'A', 'Ω': 'ohm', '°': 'deg', K: 'K',
  'độ': 'deg', rad: 'rad', 'rad/s': 'radps', '°C': 'C', 'μF': 'uF', 'µF': 'uF', H: 'H', mL: 'mL', 'nhịp/phút': 'bpm',
  'µC': 'uC', 'μC': 'uC', mT: 'mT', T: 'T', MeV: 'MeV', kcal: 'kcal', W: 'W', kW: 'kW', MW: 'MW', kWh: 'kWh', '%': 'pct', 'kg/m³': 'kgm3',
};
export const canonSliderUnit = (u: string | undefined): string | null => (u ? SLIDER_UNITS[u.trim()] ?? null : null);

/** cách đọc → mã chuẩn. Khóa là dãy từ đã bỏ dấu, cách nhau một dấu cách. Dãy dài khớp trước. */
const SPOKEN: [string, string][] = [
  ['met tren giay binh phuong', 'mps2'], ['m tren s 2', 'mps2'], ['met tren giay', 'mps'], ['m tren s', 'mps'], ['km tren gio', 'kmh'], ['km tren h', 'kmh'],
  ['niu ton tren met', 'npm'], ['n tren m', 'npm'], ['ki lo gam tren met khoi', 'kgm3'], ['kg tren m 3', 'kgm3'], ['kg tren m3', 'kgm3'],
  ['xen ti met', 'cm'], ['phan', 'cm'], ['xang ti met', 'cm'], ['centimet', 'cm'], ['cm', 'cm'], ['mi li met', 'mm'], ['milimet', 'mm'], ['mm', 'mm'],
  ['ki lo met', 'km'], ['kilomet', 'km'], ['km', 'km'], ['micro met', 'um'], ['na no met', 'nm'], ['nanomet', 'nm'], ['nm', 'nm'], ['met', 'm'], ['m', 'm'],
  ['ki lo gam', 'kg'], ['kilogam', 'kg'], ['ki lo', 'kg'], ['kg', 'kg'], ['ky', 'kg'], ['ki', 'kg'], ['can', 'kg'], ['gam', 'g'], ['g', 'g'],
  ['mili giay', 'ms'], ['ms', 'ms'], ['giay', 's'], ['s', 's'], ['phut', 'min'], ['gio', 'hour'], ['tieng', 'hour'], ['ngay', 'day'], ['lang', 'lang'],
  ['ki lo oat gio', 'kWh'], ['kwh', 'kWh'], ['kg oat gio', 'kWh'], ['kg oat', 'kW'], ['ki lo oat', 'kW'], /* `tokenize` gộp "ki lô" thành "kg" */ ['kilo oat', 'kW'], ['kw', 'kW'], ['mega oat', 'MW'], ['mw', 'MW'], ['oat', 'W'], ['w', 'W'],
  ['niu ton', 'N'], ['niuton', 'N'], ['n', 'N'],
  ['hec', 'Hz'], ['hz', 'Hz'], ['von', 'V'], ['v', 'V'], ['am pe', 'A'], ['ampe', 'A'], ['a', 'A'],
  ['rad tren s', 'radps'], ['rad tren giay', 'radps'], ['radian tren giay', 'radps'], ['rad', 'rad'], ['radian', 'rad'], ['do c', 'C'], ['do xe', 'C'],
  ['micro fara', 'uF'], ['uf', 'uF'], ['hen ri', 'H'], ['henry', 'H'], ['h', 'H'], ['mi li lit', 'mL'], ['ml', 'mL'], ['nhip tren phut', 'bpm'], ['nhip', 'bpm'],
  ['om', 'ohm'], ['ohm', 'ohm'], ['do', 'deg'], ['ken vin', 'K'], ['kenvin', 'K'], ['k', 'K'],
  ['micro cu long', 'uC'], ['cu long', 'uC'], ['uc', 'uC'], ['mili tesla', 'mT'], ['mt', 'mT'], ['tesla', 'T'], ['t', 'T'],
  ['mev', 'MeV'], ['mega electron von', 'MeV'], ['ki lo calo', 'kcal'], ['kcal', 'kcal'], ['phan tram', 'pct'], ['percent', 'pct'],
].sort((a, b) => b[0].split(' ').length - a[0].split(' ').length) as [string, string][];

/** khớp một đơn vị bắt đầu tại tokens[i]; trả mã chuẩn và số từ đã dùng */
export function matchUnitAt(tokens: string[], i: number): {canon: string; len: number} | null {
  for (const [phrase, canon] of SPOKEN) {
    const w = phrase.split(' ');
    if (!w.every((t, k) => tokens[i + k] === t)) continue;
    // chữ đơn ("a", "m", "n"…) dễ là khóa thanh trượt: "a 4 a 5" — chữ đứng trước một số thì không phải đơn vị
    if (phrase.length === 1 && canon !== 'm' && /^\d/.test(tokens[i + 1] ?? '')) continue; // "1 m 5" = 1,5 m
    return {canon, len: w.length};
  }
  return null;
}

export const unitFamily = (canon: string): string | null => FAMILY[canon]?.[0] ?? null;

/** đổi số đo từ đơn vị `from` sang `to` (mã chuẩn); khác họ → null */
export function convert(value: number, from: string, to: string): number | null {
  // kelvin và độ C lệch nhau một hằng số, không phải hệ số
  if ((from === 'K' && to === 'C') || (from === 'C' && to === 'K')) return Number((value + (to === 'C' ? -273.15 : 273.15)).toPrecision(12));
  const a = FAMILY[from];
  const b = FAMILY[to];
  if (!a || !b || a[0] !== b[0]) return null;
  return Number(((value * a[1]) / b[1]).toPrecision(12));
}
