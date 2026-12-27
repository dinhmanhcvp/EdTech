/**
 * Mô hình dựng từ đề chỉ để hiểu hiện tượng, không giải hộ: số nào đề KHÔNG cho mà mô hình tính ra thì hiện "?"
 * (ở hình, ô số đo, lí thuyết, lời kể). Mũi tên đúng gốc, phương, chiều nhưng dài bằng nhau; đồ thị giữ dáng, trục chỉ còn số đề cho.
 * Thầy cô kéo một thanh trượt sang số khác thì số trên thanh đó hiện (thầy vừa đặt), số tính ra vẫn che.
 */
import {createContext, useContext} from 'react';
import type {CurveData, Grip, P, PresetParam, S, SceneData, Shape} from '../presets/types';
import {shown} from '../presets/types';
import {parseLiteral} from '../voice/viNumber';
import {mapped, unitAt} from './text';
import {evenVectors, VEC_NOTE, veilAxes, type Even} from './veilShapes';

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
/** đặt ngay trước một lời kết luận rút ra từ số tính ra (kí tự không hiện): "0° (cùng pha)", "đang cộng hưởng" → che tới hết ngoặc, hết vế */
export const HIDE = CALC + CALC;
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
const hush = (s: string) => s.replace(/ ?\u2060\u2060\([^)]*\)/g, '').replace(/\u2060\u2060[^.;]*/g, '?');
const loose = (s: string) => LOOSE.reduce((a, [re, b]) => a.replace(re, b), s);
/**
 * Che số trong một câu. `strict`: ô giá trị (số đo), số không đơn vị cũng che; câu và chữ trên hình thì số trần (vạch chia trục, số đếm) để nguyên.
 * `alien(kí hiệu, họ, trị)`: "T = 20 N" trùng một số đề cho, nhưng đề cho số ấy cho đại lượng khác → vẫn che.
 */
export function veilText(text: string, given: Given[], strict = false, alien?: (sym: string, fam: string, si: number) => boolean): string {
  // thước tỉ lệ của hình
  if (text === '1 m') return text;
  const ratio = loose(hush(text)).replace(/(?<![\p{N},.:]|Lớp |[TV]ới )\d+(?:,\d+)?(?:\s*:\s*\d+(?:,\d+)?)+(?![\p{N}])/gu, (m) => m.replace(/\d+(?:,\d+)?/g, '?')).replace(/(?<![\p{L}\p{N},.])\d+\/\d+(?!\p{N})/gu, '?');
  const t = mapped(ratio);
  return ratio.replace(NUM, (w, at: number) => {
    const left = ratio.slice(0, at);
    const right = ratio.slice(at + w.length);
    // số 0 lúc bắt đầu thì nhìn hình đã thấy
    if (left.endsWith(CALC)) return toNum(w) === 0 && given.some(([f]) => f === START[0]) ? w : '?';
    // "ΔH < 0": dấu của một đại lượng, không phải trị số của nó
    if (/[<>] ?$/.test(left) && Number(w) === 0) return w;
    // hệ số của công thức, của phương trình ("2π√", "2L/n", "1/f", "2e⁻"), tên lớp: lí thuyết, không phải đáp số
    if (/^(?:[π√(]|\/\p{L}|L[/)]|\p{Lu}[⁺⁻₀-₉]|(\p{Lu})\s*\+\s*\d*(?!\1)\p{Lu}(?!\p{L}))/u.test(right) || /(?:Lớp|(?<!\p{L})(?:xe|vật|bi)) $/u.test(left) && !/^(?:[,.]\d| ?[\p{L}%°])/u.test(right.replace(/^ \p{Ll}{2,}.*/u, ''))) return w;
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
    const [fam, si] = [u?.fam ?? '', v * (u?.k ?? 1)];
    // ô số đo: 0, 90° hay 10 m/s² cũng có thể là đáp số
    if (strict && plain(fam, si) && !given.some(([f, x]) => (f === fam || f === START[0]) && near(Math.abs(x), Math.abs(si)))) return '?';
    const sym = alien && /(?<![\p{L}\p{N}])(\p{L}[\p{L}\p{M}₀-₉ₐ-ₜ′]*)\s*[=≈]\s*$/u.exec(left)?.[1];
    if (sym && !/^\s*·/.test(right) && alien!(sym, fam, si)) return '?';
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
  veilText(text.replace(/\u2060\u2060[^.;]*[.;]?\s*/g, '') // lời kể bỏ hẳn câu kết luận
    .replace(/\d+ [^\d:,.;]+(?: ?: \d+ [^\d:,.;]+)+/g, 'tỉ lệ lí thuyết').replace(/(?<![\p{L}\p{N},.])\d+(?: : \d+)+/gu, 'tỉ lệ lí thuyết').replace(/tỉ lệ (?:tỉ lệ|lí thuyết tỉ lệ)/g, 'tỉ lệ')
    .replace(' và cũng cách kính hai lần tiêu cự', '') // vật ở 2f: câu này là đáp số nói bằng chữ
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

/** số 0 của trạng thái ban đầu (vật còn đứng yên, chưa đi được mét nào): nhìn hình đã thấy nên ô số đo được hiện */
const START: Given = ['bắt đầu', 0];
// ------------------------------------------------------------------ số tính ra trùng giá trị với số đề cho
const SYM = '(?:Δ?[A-Za-zΑ-ωĐ]|[A-Z]{2,3})[₀-₉ₐ-ₜ′]*';
/** lời chú trong ngoặc ("(từ A)", "(298 K)"), trừ ngoặc chỉ gồm một kí hiệu "(v₀)"; và chỗ, vật mà đại lượng nói tới ("của E", "từ vật tới L₁") */
const ASIDE = new RegExp(`\\((?!${SYM}\\))[^()]*\\)| (?:của|từ|tới|đến|giữa|ở|qua|quanh) .*`, 'gu');
const symsIn = (s: string): string[] => s.match(new RegExp(`(?<![\\p{L}\\p{N}])${SYM}(?![\\p{L}\\p{N}])`, 'gu')) ?? [];
/** kí hiệu đại lượng trong một cái tên: "Tiêu cự f" → f, "Góc ném (α)" → α, "Vận tốc xe 1 (từ A)" → không có */
export const symOf = (s: string): string | undefined => symsIn(s.normalize('NFC').replace(ASIDE, ''))[0];
const bare = (s: string) => s.normalize('NFC').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
/** ô `name` nói đúng về đại lượng của thanh trượt: cùng kí hiệu, một bên không có kí hiệu thì cùng tên; tên là một công thức thì là số tính ra */
const isSame = (name: string, q: PresetParam) => {
  if (name.includes('=')) return false;
  const [a, b] = [symOf(name), symOf(q.label)];
  if (a && b) return a === b;
  const [x, y] = [bare(name.replace(a ?? '', '')), bare(q.label.replace(b ?? '', ''))];
  return x !== '' && `${y} `.startsWith(`${x} `);
};
/** những số được phép hiện ở ô tên `name`: số của thanh trượt cùng tên, khi số đó do đề cho hay thầy cô vừa đặt */
export const echoOf = (name: string, v: Veil, q: PresetParam[] | undefined, p: P): Given[] => (q ?? []).filter((x) => isSame(name, x) && !veiledKey(v, x, p)).map((x) => unitSi(x, p[x.key]));
/** Ô số đo là số TÍNH RA: che cả khi trùng một số đề cho, trừ phần nhắc lại đúng đại lượng đề cho ("U₁ = 220 V; U₂ = ? V") */
const veilReading = (label: string, value: string, v: Veil, q: PresetParam[] | undefined, p: P, start = false) =>
  hush(value).split(/(?<=[;,·] )/).map((part) => {
    const own = /^[^\d?]*/.exec(part)![0].replace(/[=≈(:−-]\s*$/, '');
    return veilText(part, [...echoOf(/\p{L}/u.test(own) ? own : label, v, q, p), ...(start ? [START] : [])], true);
  }).join('');
/** chữ trên hình: số này chỉ có ở những thanh trượt mang kí hiệu khác, nhãn không hề nhắc kí hiệu này; "R₁: … U = 24 V" là hiệu điện thế của R₁, không phải số đề cho trừ khi đề cho chính R₁ */
const alienIn = (q: PresetParam[] | undefined, p: P, text: string) => (sym: string, fam: string, si: number) => {
  const head = /^(\S+):/.exec(text)?.[1];
  const twins = (q ?? []).filter((x) => { const [f, v] = unitSi(x, p[x.key]); return f === fam && near(Math.abs(v), Math.abs(si)); });
  // số 0 (φ = 0°, I = 0 A) không cần trùng thanh nào cũng là số tính ra
  return (si === 0 || twins.length > 0) && twins.every((x) => { const a = symOf(x.label); return !!a && !symsIn(x.label.normalize('NFC')).includes(head ?? sym); });
};
/** số đề cho nằm trên một trục có đơn vị `unit` (tính theo đơn vị ấy), kèm số 0; trục không đơn vị thì chỉ có số 0 */
export function axisMarks(unit: string, lo: number, hi: number, g: Given[]): number[] {
  const [fam, k] = unitSi({unit} as PresetParam, 1);
  const own = fam ? g.filter(([f]) => f === fam).map(([, v]) => Number((v / k).toPrecision(6))) : [];
  return [...new Set([0, ...own])].filter((v) => v >= lo && v <= hi);
}

/** chỗ thêm dưới hình cho câu ghi chú, để không đè lên chữ nào */
const NOTE_H = 20;
/** cảnh đã che: chữ trên hình, số đo, lời kể đi qua `veilText`; tên ô số đo, lời dặn và lí thuyết là chữ cố định nên để nguyên */
export function veilScene(d: SceneData, v: Veil): SceneData {
  const [W, H] = d.viewBox;
  const veiled = (p: P, t: number, s: S): Shape[] => {
    const g = allow(v, d.sliders, p);
    const all = d.draw(p, t, s);
    // thước mét chạy dọc cảnh: chỉ giữ vạch của số đề cho, vạch khác đọc ra ngay đáp số
    const ruler = all.some((h) => h.t === 'text' && h.s === 'm');
    const word = (x: string) => x.startsWith(HIDE) ? '' : (!ruler || !/^[−-]?[\d,]+$/.test(x) ? veilText(x, g, false, alienIn(d.sliders, p, x)) : known(g, 'length', toNum(x)) ? x : '');
    return veilAxes(all.map((h) => (h.t === 'text' && !h.tick ? {...h, s: word(h.s)} : h)), (unit, lo, hi) => axisMarks(unit, lo, hi, g));
  };
  /** lần vẽ gần nhất: vật cầm bám ngọn mũi tên hỏi lại đúng lần ấy */
  let last: {p: P; t: number; s: S; even: Even | null; shapes: Shape[]} | null = null;
  const at = (p: P, t: number, s: S) => {
    if (last && last.p === p && last.t === t && last.s === s) return last;
    const flat = veiled(p, t, s);
    const even = evenVectors(flat, W, H);
    return (last = {p, t, s, even, shapes: even ? [...even.shapes, {t: 'text', x: W / 2, y: H + 12, s: VEC_NOTE, size: 11.5, fill: '#78716C'}] : flat});
  };
  // xét mọi nội dung chọn được, lúc đầu và giữa chừng: có mũi tên thì chừa sẵn dòng ghi chú để khung không đổi cỡ
  const s0: S = Object.fromEntries([...(d.choices ?? []), ...(d.texts ?? [])].map((c) => [c.key, c.value]));
  const p0: P = Object.fromEntries([...(d.sliders ?? []).map((q) => [q.key, q.value]), ...(d.toggles ?? []).map((q) => [q.key, q.value ? 1 : 0])]);
  const arrows = [s0, ...(d.choices ?? []).flatMap((c) => c.options.map(([o]) => ({...s0, [c.key]: o})))].some((s) => [0, 0.4 * (d.time?.max ?? 0)].some((t) => d.draw(p0, t, s).some((h) => h.t === 'line' && h.vec)));
  const follow = (g: Grip): Grip => {
    const spot = g.show ?? g.at;
    return spot ? {...g, show: (p, s, t) => {
      const q = spot(p, s, t);
      return (q && at(p, t, s).even?.tips.find(([old]) => Math.hypot(old[0] - q[0], old[1] - q[1]) < 10)?.[1]) || q;
    }} : g;
  };
  return {
    ...d,
    ...(arrows && {viewBox: [W, H + NOTE_H] as [number, number], flat: 'only' as const, ...(d.grip && {grip: {...follow(d.grip), ...(d.grip.alt && {alt: d.grip.alt.map(follow)})}})}),
    draw: (p: P, t: number, s: S): Shape[] => at(p, t, s).shapes,
    readouts: d.readouts?.map((r) => ({...r, value: (p: P, t: number, s: S) => veilReading(r.label, r.value(p, t, s), v, d.sliders?.filter((q) => shown(q.when, s)), p, t === 0 && !!d.time && r.value(p, 0.4 * d.time.max, s) !== r.value(p, 0, s))})),
    tell: d.tell && ((p: P, t: number, s: S) => veilSpoken(d.tell!(p, t, s), allow(v, d.sliders, p))),
  };
}
export const veilCurve = (d: CurveData, v: Veil): CurveData => ({
  ...d,
  readouts: d.readouts?.map((r) => ({...r, value: (p: P) => veilReading(r.label, r.value(p), v, d.params, p)})),
});
