/**
 * Mô hình dựng từ đề chỉ để hiểu hiện tượng, không giải hộ: số nào đề KHÔNG cho mà mô hình tính ra thì hiện "?"
 * (ở hình, ô số đo, lí thuyết, lời kể). Mũi tên, chuyển động, đồ thị giữ nguyên.
 * Thầy cô kéo một thanh trượt sang số khác thì số trên thanh đó hiện (thầy vừa đặt), số tính ra vẫn che.
 */
import {createContext, useContext} from 'react';
import type {CurveData, P, PresetParam, S, SceneData, Shape} from '../presets/types';
import {parseLiteral} from '../voice/viNumber';
import {mapped, unitAt} from './text';

/** [họ đại lượng, giá trị theo đơn vị gốc của họ] */
export type Given = [string, number];
export interface Veil {
  given: Given[];
  /** bài có sẵn trong kho: các thanh trượt bộ đọc đề đã đặt; không khai = mọi thanh đều do bộ đọc đề đặt */
  set?: string[];
}
export const VeilContext = createContext<Veil | null>(null);
export const useVeil = (): Veil | null => useContext(VeilContext);

const near = (a: number, b: number) => Math.abs(a - b) <= 0.006 * Math.max(Math.abs(a), Math.abs(b));
/** số 0, góc bẹt / vuông / tròn, g: ai cũng biết, không phải đáp số */
const plain = (fam: string, si: number) => si === 0 || (fam === 'angle' && [90, 180, 360].includes(Math.abs(si))) || (fam === 'accel' && (si === 10 || near(si, 9.81)));
/** `tol`: nửa đơn vị của chữ số cuối đang hiện, để 99,9 không bị coi là 100 của đề */
const known = (g: Given[], fam: string, si: number, tol?: number) => plain(fam, si) || g.some(([f, v]) => f === fam && (tol === undefined ? near(Math.abs(v), Math.abs(si)) : Math.abs(Math.abs(v) - Math.abs(si)) <= Math.min(tol * 1.001, 0.03 * Math.abs(v)) + 1e-9 * Math.abs(si)));

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const NUM = /(?<![\p{L}\p{N}_,.])[−-]?\d+(?:[.,]\d+)*(?:\s*[·×.]\s*10[⁻−-]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/gu;
const toNum = (w: string): number => {
  const [m, e] = w.split(/\s*[·×.]\s*10(?=[⁻−-]?[⁰¹²³⁴⁵⁶⁷⁸⁹])/);
  // "38.095,24": chấm ngăn hàng nghìn, phẩy thập phân
  const v = parseLiteral(m.replace(/^[−-]/, '').replace(/\.(?=\d{3}(?:\.\d{3})*,)/g, '')) ?? NaN;
  return e ? v * 10 ** power(e) : v;
};
/** đặt ngay trước một số TÍNH RA (kí tự không hiện): luôn che, kể cả khi trùng giá trị với số của đề (f = 20%, aabb cũng 20%) */
export const CALC = '\u2060';
const power = (e: string) => Number([...e].map((c) => (SUP.includes(c) ? SUP.indexOf(c) : '-')).join(''));
const lastDigit = (w: string): number => {
  const [m, e] = w.split(/\s*[·×.]\s*10(?=[⁻−-]?[⁰¹²³⁴⁵⁶⁷⁸⁹])/);
  const dec = /,(\d+)$/.exec(m)?.[1].length ?? (/^[−-]?(?:0|\d+)\.(\d+)$/.test(m) && parseLiteral(m.replace(/^[−-]/, ''))! % 1 ? m.split('.')[1].length : 0);
  return 0.5 * 10 ** (-dec + (e ? power(e) : 0));
};
/** "gấp khoảng 1,3 lần", "chừng 6 phần 10 vật": lời kể mà cho luôn tỉ số thì cũng là giải hộ */
const LOOSE: [RegExp, string][] = [
  [/gấp (?:hơn |khoảng |chừng )?(?:[\d.,]*\d|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười(?: \p{L}+)?) lần/gu, 'gấp mấy lần'],
  [/bằng (?:khoảng |chừng )?[\d.,]*\d lần/g, 'bằng mấy lần'],
  [/(?:chừng|khoảng) \d+ phần \d+/g, 'một phần'],
  [/N = K\/2/g, 'N = ?'],
];
const loose = (s: string) => LOOSE.reduce((a, [re, b]) => a.replace(re, b), s);
/** Che số trong một câu. `strict`: ô giá trị (số đo), số không đơn vị cũng che; câu và chữ trên hình thì số trần (vạch chia trục, số đếm) để nguyên. */
export function veilText(text: string, given: Given[], strict = false): string {
  // thước tỉ lệ của hình
  if (text === '1 m') return text;
  const ratio = loose(text).replace(/(?<![\p{N},.:]|Lớp |[TV]ới )\d+(?:,\d+)?(?:\s*:\s*\d+(?:,\d+)?)+(?![\p{N}])/gu, (m) => m.replace(/\d+(?:,\d+)?/g, '?')).replace(/(?<![\p{L}\p{N},.])\d+\/\d+(?!\p{N})/gu, '?');
  const t = mapped(ratio);
  return ratio.replace(NUM, (w, at: number) => {
    const left = ratio.slice(0, at);
    const right = ratio.slice(at + w.length);
    if (left.endsWith(CALC)) return '?';
    // hệ số của công thức, của phương trình ("2π√", "2L/n", "1/f", "2e⁻"), tên lớp: lí thuyết, không phải đáp số
    if (/^(?:[π√(]|\/\p{L}|L[/)]|\p{Lu}[⁺⁻₀-₉]|(\p{Lu})\s*\+\s*\d*(?!\1)\p{Lu}(?!\p{L}))/u.test(right) || /Lớp $/.test(left)) return w;
    const to = /^\s?[–-]\s?[\d.,]*\d/.exec(right);
    const u = unitAt(ratio, t, at + w.length + (to?.[0].length ?? 0));
    if (!u && /^\p{L}/u.test(right)) return w;
    // thang của trục, của thanh trượt: "0 đến 300 N"
    if (/ đến\s*$/.test(left) || /^[^\d.;]{0,8} đến /.test(right)) return w;
    const v = toNum(w);
    if (!Number.isFinite(v)) return u || strict ? '?' : w;
    // N·m không phải là N
    const joint = !!u && !to && ratio[u.end] === '·';
    const tol = lastDigit(w);
    if (/^ lần mỗi giây/.test(right)) return known(given, 'freq', v, tol) ? w : '?';
    if (joint ? v === 0 : u ? known(given, u.fam, v * u.k, tol * u.k) : known(given, '', v, tol)) return w;
    if (u || strict || /^ (?:cặp )?electron/.test(right)) return '?';
    if (/=\s*$/.test(left) && (known(given, '=', v, tol) || /^ \(không khí\)/.test(right))) return w;
    // "p² + 2pq + q² = 1": tổng các phần bằng một, là công thức
    if (v === 1 && /\p{L}[^=;,]*\+[^=;,]*\p{L}[^=;,]*=\s*$/u.test(left)) return w;
    // bậc vân "k = 1, 2, 3" là nhãn, không phải đáp số
    return /(?:[=≈]|(?:đáp số|kết quả)\s*:)\s*$/iu.test(left) && !(/(?<!\p{L})[kn]\s*=\s*$/u.test(left) && Number.isInteger(v) && v < 10) ? '?' : w;
  });
}
/** bản để đọc thành tiếng: "bằng ? N" → "bằng bao nhiêu N"; "tăng từ ? N lên ? N" → "tăng" */
export const veilSpoken = (text: string, given: Given[], strict = false): string =>
  veilText(text
    .replace(/\d+ [^\d:,.;]+(?: ?: \d+ [^\d:,.;]+)+/g, 'tỉ lệ lí thuyết').replace(/(?<![\p{L}\p{N},.])\d+(?: : \d+)+/gu, 'tỉ lệ lí thuyết').replace(/tỉ lệ (?:tỉ lệ|lí thuyết tỉ lệ)/g, 'tỉ lệ')
    .replace(/(xếp thành \d+ lớp): \d+(?:, \d+)*/g, '$1')
    .replace(/(?<![\p{L}\p{N},.])(\d+) (?=(?:lớp|electron|carbon|hydrogen|oxygen|nitrogen|loại|chuỗi|bậc)(?!\p{L}))/gu, (m, n: string) => (known(given, '', Number(n), 0) ? m : 'mấy ')), given, strict).replace(/ từ \? ?[^\s,.;?]* (?:lên|xuống|tới|thành) \? ?[^\s,.;?]*/g, '').replace(/\?(?= |[.,;:)]|$)/g, (_, at: number, all: string) => (/[\p{L}”"]$/u.test(all.slice(0, at)) ? '?' : 'bao nhiêu'));

const unitSi = (q: PresetParam, v: number): Given => {
  // "10⁶ m/s": phần mười mũ nằm trong tên đơn vị
  const e = /^10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)\s*/.exec(q.unit ?? '');
  const name = ` ${(q.unit ?? '').slice(e?.[0].length ?? 0)}`;
  const u = q.unit ? unitAt(name, mapped(name), 0) : null;
  return [u?.fam ?? '', v * (u?.k ?? 1) * (e ? 10 ** power(e[1]) : 1)];
};
/** thanh trượt đang giữ một số do bộ đọc đề TÍNH ra (λ từ v và f…): cũng là đáp số, thầy chưa kéo thì che */
export function veiledKey(v: Veil | null, q: PresetParam, p: P): boolean {
  if (!v || p[q.key] !== q.value || (v.set && !v.set.includes(q.key))) return false;
  const [fam, si] = unitSi(q, p[q.key]);
  // thanh không đơn vị nhận ra được (vòng, số hạt): so với mọi số của đề
  return !known(v.given, fam, si) && !(fam === '' && v.given.some(([, x]) => near(x, p[q.key])));
}
/** thanh thầy cô vừa kéo: số trên đó là do thầy đặt nên hiện */
export const allow = (v: Veil, q: PresetParam[] | undefined, p: P): Given[] => [...v.given, ...(q ?? []).filter((x) => p[x.key] !== x.value).map((x) => unitSi(x, p[x.key]))];

/** cảnh đã che: chữ trên hình, số đo, lời kể đi qua `veilText`; tên ô số đo, lời dặn và lí thuyết là chữ cố định nên để nguyên */
export function veilScene(d: SceneData, v: Veil): SceneData {
  return {
    ...d,
    draw: (p: P, t: number, s: S): Shape[] => {
      const g = allow(v, d.sliders, p);
      const all = d.draw(p, t, s);
      // đề không cho độ dài nào mà cảnh có thước mét: vạch thước đọc ra ngay đáp số
      const ruler = !g.some(([f]) => f === 'length') && all.some((h) => h.t === 'text' && h.s === 'm');
      return all.map((h) => (h.t === 'text' ? {...h, s: ruler && /^\d+$/.test(h.s) ? '' : veilText(h.s, g)} : h));
    },
    readouts: d.readouts?.map((r) => ({...r, value: (p: P, t: number, s: S) => veilText(r.value(p, t, s), allow(v, d.sliders, p), true)})),
    tell: d.tell && ((p: P, t: number, s: S) => veilSpoken(d.tell!(p, t, s), allow(v, d.sliders, p))),
  };
}
export const veilCurve = (d: CurveData, v: Veil): CurveData => ({
  ...d,
  readouts: d.readouts?.map((r) => ({...r, value: (p: P) => veilText(r.value(p), allow(v, d.params, p), true)})),
});
