/** Tính trạng kể trong đề ("thân cao trội hoàn toàn so với thân thấp", "gene B hoa đỏ, b hoa trắng") → cặp trội, lặn cho sơ đồ lai. */
import type {Trait} from '../drawn/sceneCross';
import type {Problem} from './text';

const NOUN = 'hoa|hạt|vỏ hạt|vỏ|thân|cây|quả|trái|lông|mắt|cánh|tóc|lá|mào|sừng|da|chân|tai|đuôi|râu';
const COLOR = 'đỏ|hồng|trắng|vàng|xanh|lục|tím|đen|nâu|xám|cam';
const SIZE = 'cao|thấp|lùn';
const FORM = 'trơn|nhăn|tròn|bầu dục|dẹt|dài|ngắn|cụt|xoăn|thẳng|quăn|cong|ngọt|chua|chín sớm|chín muộn|nguyên|xẻ';
const SAID = new RegExp(`(?<!\\p{L})(${NOUN}) (?:màu |có màu |hình )?(${COLOR}|${SIZE}|${FORM})(?!\\p{L})`, 'gu');
const LONE = new RegExp(`(?<!\\p{L})(?:so với|a quy định|b quy định|d quy định|và|là|a|b|d) (?:màu )?(${COLOR}|${SIZE}|${FORM})(?!\\p{L})`, 'gu');
const RECESSIVE = /trắng|thấp|lùn|xanh|nhăn|cụt|thẳng|quăn|bầu dục|xẻ/;
const kindOf = (v: string) => (new RegExp(`^(?:${COLOR})$`).test(v) ? 'màu' : new RegExp(`^(?:${SIZE})$`).test(v) ? 'cỡ' : 'dạng');
const noun = (n: string, kind: string) => (n === 'trái' ? 'quả' : n === 'vỏ' || n === 'vỏ hạt' ? 'hạt' : n === 'cây' && kind === 'cỡ' ? 'thân' : n);

export function traitsOf(p: Problem): Trait[] {
  const found: {noun: string; kind: string; at: number; vals: {v: string; at: number}[]}[] = [];
  const put = (n: string, v: string, at: number) => {
    const kind = kindOf(v);
    const g = found.find((q) => q.kind === kind && q.noun === noun(n, kind)) ?? found[found.push({noun: noun(n, kind), kind, at, vals: []}) - 1];
    if (!g.vals.some((q) => q.v === v)) g.vals.push({v, at});
  };
  for (const m of p.s.matchAll(SAID)) put(m[1], m[2], m.index!);
  // "gene B quy định hoa đỏ, b quy định trắng": giá trị thứ hai không nhắc lại tên bộ phận
  for (const m of p.s.matchAll(LONE)) {
    const near = found.filter((q) => q.at < m.index! && q.kind === kindOf(m[1])).pop();
    if (near && near.vals.length < 2) put(near.noun, m[1], m.index!);
  }
  // chỉ nhắc một bên ("cây thân cao tự thụ phấn"): bên kia là tính trạng đối lập quen thuộc
  const PAIR: Record<string, string> = {'cao': 'thấp', 'thấp': 'cao', 'trơn': 'nhăn', 'nhăn': 'trơn'};
  if (!found.some((q) => q.vals.length > 1)) found.forEach((q) => PAIR[q.vals[0].v] && q.vals.push({v: PAIR[q.vals[0].v], at: 1e9}));
  return found.filter((q) => q.vals.length >= 2).sort((a, b) => a.at - b.at).map((q) => {
    let vals = q.vals.map((x) => x.v);
    let h: string | undefined;
    if (q.kind === 'màu' && vals.length >= 3 && vals.includes('hồng')) {
      h = 'hồng';
      vals = vals.filter((v) => v !== 'hồng');
    }
    const letter = (v: string) => new RegExp(`(?<!\\p{L})([A-Za-z]) (?:là |quy định |cho )?(?:tính trạng )?(?:${NOUN})? ?(?:màu )?${v}`, 'u').exec(p.raw)?.[1];
    const all = (v: string) => new RegExp(`(?:toàn|đồng loạt|100 ?%|đều)[^,.;]{0,18}${v}|${v}[^,.;]{0,16}trội`, 'u').test(p.s);
    const [a, b] = vals;
    const [la, lb] = [letter(a), letter(b)];
    const up = (l?: string) => (l ? l === l.toUpperCase() : undefined);
    const swap = up(la) !== undefined && up(la) !== up(lb) ? !up(la) : all(b) !== all(a) ? all(b) : RECESSIVE.test(a) && !RECESSIVE.test(b) && !/trội/.test(p.s);
    const [d, r] = swap ? [b, a] : [a, b];
    return {noun: q.noun, d, r, ...(h ? {h} : {})};
  }).slice(0, 3);
}
