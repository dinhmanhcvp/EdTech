/**
 * Đơn vị vật lí/toán nói thành lời → mã chuẩn, và đổi giữa các đơn vị cùng họ.
 * Mã chuẩn: ascii, đúng một mã cho một đơn vị ("mps" = m/s, "deg" = độ, "ohm" = Ω…).
 * Chỉ đổi trong cùng một họ (cm → m, g → kg, km/h → m/s…); khác họ thì KHÔNG đổi (trả null) chứ không đoán.
 */

/** mã chuẩn → [họ, hệ số về đơn vị gốc của họ, độ dời (nhiệt độ: °C = K − 273,15)] */
const FAMILY: Record<string, [string, number, number?]> = {
  nm: ['length', 1e-9], um: ['length', 1e-6], mm: ['length', 0.001], cm: ['length', 0.01], dm: ['length', 0.1], m: ['length', 1], km: ['length', 1000],
  mm2: ['area', 1e-6], cm2: ['area', 1e-4], dm2: ['area', 0.01], m2: ['area', 1],
  g: ['mass', 0.001], kg: ['mass', 1],
  ms: ['time', 0.001], s: ['time', 1], min: ['time', 60], hour: ['time', 3600], day: ['time', 86400],
  year: ['year', 1], // riêng một họ: "năm" cũng là số 5, chỉ nhận ở mô hình có thanh trượt tính bằng năm
  mps: ['speed', 1], kmh: ['speed', 1 / 3.6], kmps: ['speed', 1000], Mmps: ['speed', 1e6],
  mps2: ['accel', 1],
  N: ['force', 1], npm: ['springk', 1], Hz: ['freq', 1],
  mV: ['volt', 0.001], V: ['volt', 1], kV: ['volt', 1000], A: ['amp', 1], ohm: ['ohm', 1],
  W: ['power', 1], kW: ['power', 1000], MW: ['power', 1e6],
  pF: ['cap', 1e-12], nF: ['cap', 1e-9], uF: ['cap', 1e-6], F: ['cap', 1],
  deg: ['angle', 1], K: ['temp', 1], degC: ['temp', 1, 273.15], uC: ['charge', 1], mT: ['mT', 1], T: ['tesla', 1], MeV: ['MeV', 1], kcal: ['kcal', 1],
  pct: ['percent', 1], kgm3: ['density', 1],
  mmHg: ['pressure', 133.322], kPa: ['pressure', 1000], Pa: ['pressure', 1],
  kJmol: ['molarE', 1000], Jmol: ['molarE', 1],
  mmolL: ['mmolL', 1], mOsmL: ['mOsmL', 1], kgha: ['kgha', 1], vpm: ['efield', 1],
  Vdiv: ['vdiv', 1], msdiv: ['tdiv', 0.001], sdiv: ['tdiv', 1],
  times: ['times', 1], ind: ['individuals', 1], rel: ['relative', 1],
  dong: ['money', 1e-6], trieu: ['money', 1], ty: ['money', 1000],
};

/** chuỗi đơn vị ghi trên thanh trượt → mã chuẩn (null: không nhận ra, ví dụ "/thế hệ") */
const SLIDER_UNITS: Record<string, string> = {
  nm: 'nm', mm: 'mm', cm: 'cm', m: 'm', km: 'km', 'µm': 'um', 'μm': 'um', 'cm²': 'cm2', 'm²': 'm2', 'mm²': 'mm2', g: 'g', kg: 'kg',
  s: 's', ms: 'ms', 'phút': 'min', 'giờ': 'hour', 'ngày': 'day', 'năm': 'year',
  'm/s': 'mps', 'km/h': 'kmh', 'km/s': 'kmps', '10⁶ m/s': 'Mmps', 'm/s²': 'mps2', N: 'N', 'N/m': 'npm', Hz: 'Hz',
  mV: 'mV', V: 'V', kV: 'kV', A: 'A', 'Ω': 'ohm', W: 'W', kW: 'kW', MW: 'MW', 'µF': 'uF', 'μF': 'uF', nF: 'nF', pF: 'pF', F: 'F',
  '°': 'deg', K: 'K', '°C': 'degC', 'µC': 'uC', 'μC': 'uC', mT: 'mT', T: 'T', MeV: 'MeV', kcal: 'kcal', '%': 'pct', 'kg/m³': 'kgm3',
  mmHg: 'mmHg', kPa: 'kPa', Pa: 'Pa', 'kJ/mol': 'kJmol', 'J/mol': 'Jmol', 'mmol/L': 'mmolL', 'mOsm/L': 'mOsmL', 'kg/ha': 'kgha', 'V/m': 'vpm',
  'V/div': 'Vdiv', 'ms/div': 'msdiv', 's/div': 'sdiv', 'lần': 'times', 'cá thể': 'ind', 'đvtđ': 'rel', 'triệu': 'trieu', 'triệu đồng': 'trieu',
};
export const canonSliderUnit = (u: string | undefined): string | null => (u ? SLIDER_UNITS[u.trim()] ?? null : null);

/** cách đọc → mã chuẩn. Khóa là dãy từ đã bỏ dấu, cách nhau một dấu cách. Dãy dài khớp trước. */
const SPOKEN: [string, string][] = [
  ['met tren giay binh phuong', 'mps2'], ['m tren s 2', 'mps2'], ['met tren giay', 'mps'], ['m tren s', 'mps'], ['km tren gio', 'kmh'], ['km tren h', 'kmh'],
  ['niu ton tren met', 'npm'], ['n tren m', 'npm'], ['ki lo gam tren met khoi', 'kgm3'], ['kg tren m 3', 'kgm3'], ['kg tren m3', 'kgm3'],
  ['xen ti met', 'cm'], ['phan', 'cm'], ['xang ti met', 'cm'], ['centimet', 'cm'], ['cm', 'cm'], ['mi li met', 'mm'], ['milimet', 'mm'], ['mm', 'mm'],
  ['ki lo met', 'km'], ['kilomet', 'km'], ['km', 'km'], ['micro met', 'um'], ['met', 'm'], ['m', 'm'],
  ['ki lo gam', 'kg'], ['kilogam', 'kg'], ['ki lo', 'kg'], ['kg', 'kg'], ['ky', 'kg'], ['ki', 'kg'], ['can', 'kg'], ['gam', 'g'], ['g', 'g'],
  ['mili giay', 'ms'], ['ms', 'ms'], ['giay', 's'], ['s', 's'], ['phut', 'min'], ['gio', 'hour'], ['ngay', 'day'],
  ['niu ton', 'N'], ['niuton', 'N'], ['n', 'N'],
  ['hec', 'Hz'], ['hz', 'Hz'], ['von', 'V'], ['v', 'V'], ['am pe', 'A'], ['ampe', 'A'], ['a', 'A'],
  ['om', 'ohm'], ['ohm', 'ohm'], ['do', 'deg'], ['ken vin', 'K'], ['kenvin', 'K'], ['k', 'K'],
  ['micro cu long', 'uC'], ['cu long', 'uC'], ['uc', 'uC'], ['mili tesla', 'mT'], ['mt', 'mT'], ['tesla', 'T'], ['t', 'T'],
  ['mev', 'MeV'], ['mega electron von', 'MeV'], ['ki lo calo', 'kcal'], ['kcal', 'kcal'], ['phan tram', 'pct'], ['percent', 'pct'],
  // (dãy từ ở dạng SAU tokenize(): "mét" đã thành "m", "mi li mét" → "mm", "ki lô" → "kg")
  ['nanomet', 'nm'], ['nano m', 'nm'], ['na no m', 'nm'], ['nm', 'nm'], ['micro m', 'um'], ['micromet', 'um'], ['um', 'um'],
  ['cm vuong', 'cm2'], ['cm 2', 'cm2'], ['cm2', 'cm2'], ['mm vuong', 'mm2'], ['mm 2', 'mm2'], ['m vuong', 'm2'], ['m 2', 'm2'], ['m2', 'm2'],
  ['nam', 'year'], ['km tren s', 'kmps'], ['km tren giay', 'kmps'],
  ['do c', 'degC'], ['do xe', 'degC'], ['do xi', 'degC'], ['do celsius', 'degC'], ['do k', 'K'],
  ['mi li von', 'mV'], ['milivon', 'mV'], ['mv', 'mV'], ['kg von', 'kV'], ['kilovon', 'kV'], ['kv', 'kV'],
  ['oat', 'W'], ['w', 'W'], ['kg oat', 'kW'], ['kilooat', 'kW'], ['kw', 'kW'], ['mega oat', 'MW'], ['megaoat', 'MW'], ['mw', 'MW'],
  ['micro fara', 'uF'], ['micro phara', 'uF'], ['microfara', 'uF'], ['uf', 'uF'], ['mu f', 'uF'], ['nano fara', 'nF'], ['nf', 'nF'], ['pico fara', 'pF'], ['pf', 'pF'], ['fara', 'F'], ['phara', 'F'],
  ['mm thuy ngan', 'mmHg'], ['mm hg', 'mmHg'], ['mmhg', 'mmHg'], ['kg pascal', 'kPa'], ['kpa', 'kPa'], ['pascal', 'Pa'], ['pa', 'Pa'],
  ['kg jun tren mol', 'kJmol'], ['kilojun tren mol', 'kJmol'], ['kj tren mol', 'kJmol'], ['kj', 'kJmol'], ['jun tren mol', 'Jmol'], ['j tren mol', 'Jmol'],
  ['mi li mol tren lit', 'mmolL'], ['milimol tren lit', 'mmolL'], ['mmol tren l', 'mmolL'], ['mmol tren lit', 'mmolL'], ['mmol', 'mmolL'],
  ['mi li osmol tren lit', 'mOsmL'], ['miliosmol tren lit', 'mOsmL'], ['mosm tren l', 'mOsmL'], ['mosm tren lit', 'mOsmL'], ['mosm', 'mOsmL'],
  ['kg tren hec ta', 'kgha'], ['kg tren hecta', 'kgha'], ['kg tren ha', 'kgha'], ['v tren m', 'vpm'], ['von tren m', 'vpm'],
  ['v tren div', 'Vdiv'], ['v tren o', 'Vdiv'], ['von tren o', 'Vdiv'], ['von tren do chia', 'Vdiv'], ['von tren vach', 'Vdiv'],
  ['ms tren div', 'msdiv'], ['ms tren o', 'msdiv'], ['mili giay tren o', 'msdiv'], ['mi li giay tren o', 'msdiv'], ['mili giay tren do chia', 'msdiv'], ['mi li giay', 'ms'],
  ['s tren div', 'sdiv'], ['giay tren o', 'sdiv'],
  ['lan', 'times'], ['ca the', 'ind'], ['con', 'ind'], ['don vi tuong doi', 'rel'], ['dvtd', 'rel'],
  ['trieu dong', 'trieu'], ['trieu', 'trieu'], ['ty dong', 'ty'], ['ty', 'ty'], ['ti', 'ty'], ['dong', 'dong'],
].sort((a, b) => b[0].split(' ').length - a[0].split(' ').length) as [string, string][];

/**
 * khớp một đơn vị bắt đầu tại tokens[i]; trả mã chuẩn và số từ đã dùng.
 * `allow(canon)`: chỉ xét các đơn vị bên gọi chấp nhận (đơn vị của mô hình đang nghe) — "1 m 2" ở mô hình độ dài là 1,2 m, không phải m².
 */
export function matchUnitAt(tokens: string[], i: number, allow?: (canon: string) => boolean): {canon: string; len: number} | null {
  for (const [phrase, canon] of SPOKEN) {
    if (allow && !allow(canon)) continue;
    const w = phrase.split(' ');
    if (!w.every((t, k) => tokens[i + k] === t)) continue;
    // chữ đơn ("a", "m", "n"…) dễ là khóa thanh trượt: "a 4 a 5" — chữ đứng trước một số thì không phải đơn vị
    if (phrase.length === 1 && canon !== 'm' && /^\d/.test(tokens[i + 1] ?? '')) continue; // "1 m 5" = 1,5 m
    return {canon, len: w.length};
  }
  return null;
}

export const unitFamily = (canon: string): string | null => FAMILY[canon]?.[0] ?? null;

/** "độ" nói ở mô hình có thanh trượt nhiệt độ (°C) mà không có thanh trượt góc thì là °C */
export function modelUnit(canon: string, families: Set<string>): string {
  if (canon === 'deg' && !families.has('angle') && families.has('temp')) return 'degC';
  return canon;
}

/** đổi số đo từ đơn vị `from` sang `to` (mã chuẩn); khác họ → null */
export function convert(value: number, from: string, to: string): number | null {
  const a = FAMILY[from];
  const b = FAMILY[to];
  if (!a || !b || a[0] !== b[0]) return null;
  return Number(((value * a[1] + (a[2] ?? 0) - (b[2] ?? 0)) / b[1]).toPrecision(12));
}
