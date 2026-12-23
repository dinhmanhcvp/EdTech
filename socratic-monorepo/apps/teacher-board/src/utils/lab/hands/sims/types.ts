/** Khung chung cho các bài mô phỏng điều khiển bằng thanh trượt 3D trong phòng thực hành tay. Logic thuần. */
export interface SimParam {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  init: number;
  /** thang lôgarit (áp suất, tần số…) */
  log?: boolean;
  digits?: number;
  /** kí hiệu ngắn cho nhãn núm vặn trong cảnh 3D (vd "d"): núm đặt sát nhau, nhãn dài sẽ đè nhau */
  short?: string;
}
export type Values = Record<string, number>;
export interface Verdict {
  ok: boolean;
  head: string;
  lines: string[];
}
export interface SimSpec {
  id: string;
  name: string;
  task: string;
  params: SimParam[];
  /** đánh giá thuần theo giá trị các thanh trượt */
  evaluate: (v: Values) => Verdict;
  /** bộ giá trị cho kết quả đạt (dùng cho nút "Đặt mẫu" và test) */
  solution: Values;
}
export const fromUnit = (p: SimParam, t: number): number => (p.log ? p.min * (p.max / p.min) ** t : p.min + (p.max - p.min) * t);
export const toUnit = (p: SimParam, x: number): number => Math.min(1, Math.max(0, p.log ? Math.log(x / p.min) / Math.log(p.max / p.min) : (x - p.min) / (p.max - p.min)));
export const initial = (s: SimSpec): Values => Object.fromEntries(s.params.map((p) => [p.id, p.init]));
/** dấu phẩy thập phân; bỏ qua số đã nhóm hàng nghìn bằng dấu chấm (26.055) */
export const viNum = (s: string): string => s.replace(/(?<![\d.,])(\d+)\.(\d+)(?![\d.])/g, (m, a: string, b: string) => (b.length === 3 && a !== '0' && a.length <= 3 ? m : `${a},${b}`));
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const fmt = (p: SimParam, x: number): string => {
  const a = Math.abs(x);
  if (a >= 1e4 && a < 1e7) return `${Math.round(x).toLocaleString('vi-VN')} ${p.unit}`.trim();
  if (x !== 0 && (a < 0.01 || a >= 1e7)) {
    const [m, e] = x.toExponential(1).split('e');
    return `${m.replace('.', ',')}·10${e.replace(/\d/g, (d) => SUP[+d]).replace('-', '⁻').replace('+', '')} ${p.unit}`.trim();
  }
  return `${x.toFixed(p.digits ?? (a >= 100 ? 0 : 1)).replace('.', ',')} ${p.unit}`.trim();
};
