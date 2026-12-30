/** Tính trạng kể trong đề ("thân cao trội hoàn toàn so với thân thấp", "gene B hoa đỏ, b hoa trắng") → cặp trội, lặn cho sơ đồ lai. */
import type {Trait} from '../drawn/sceneCross';
import type {Problem} from './text';

const NOUN = 'hoa|hạt|vỏ hạt|vỏ|thân|cây|quả|trái|lông|mắt|cánh|tóc|lá|mào|sừng|da|chân|tai|đuôi|râu';
const COLOR = 'đỏ|hồng|trắng|vàng|xanh|lục|tím|đen|nâu|xám|cam|hung|vằn';
const SIZE = 'cao|thấp|lùn';
const FORM = 'trơn|nhăn|tròn|bầu dục|dẹt|dài|ngắn|cụt|xoăn|thẳng|quăn|cong|ngọt|chua|chín sớm|chín muộn|nguyên|xẻ';
const SAID = new RegExp(`(?<!\\p{L})(${NOUN}) (?:màu |có màu |hình )?(${COLOR}|${SIZE}|${FORM})(?!\\p{L})`, 'gu');
const LONE = new RegExp(`(?<!\\p{L})(?:so với|a quy định|b quy định|d quy định|và|là|a|b|d) (?:màu )?(${COLOR}|${SIZE}|${FORM})(?!\\p{L})`, 'gu');
const RECESSIVE = /trắng|thấp|lùn|xanh|nhăn|cụt|thẳng|quăn|bầu dục|xẻ/;
const kindOf = (v: string) => (new RegExp(`^(?:${COLOR})$`).test(v) ? 'màu' : new RegExp(`^(?:${SIZE})$`).test(v) ? 'cỡ' : 'dạng');
const noun = (n: string, kind: string) => (n === 'trái' ? 'quả' : n === 'vỏ' || n === 'vỏ hạt' ? 'hạt' : n === 'cây' && kind === 'cỡ' ? 'thân' : n);

/** hai vế cùng một mẫu câu, bộ phận hay tính trạng lạ cũng đọc được: "thuận tay phải trội so với thuận tay trái", "Aa cho cá không vảy, aa cho cá có vảy" */
export function saidPair(p: Problem): Trait | undefined {
  const END = '(?=[.,;?()]|$| và | do | thì | cho | nằm)';
  const BIT = '[\\p{L} ]{2,26}?';
  const LEAD = '(?:(?:allele|alen|gene|gen) )?';
  const said = new RegExp(`(?:^|[.,;:] ?|quy định |cho |là )(${BIT}) (?:là )?trội (?:(?:không )?hoàn toàn )?(?:so )?với ${LEAD}(?:[a-z] )?(?:quy định |cho |là )?(${BIT})${END}`, 'u').exec(p.s);
  const pair = said ?? new RegExp(`(?<![\\p{L}\\d])([A-Z])[a-z](?![\\p{L}\\d]) (?:quy định|cho|là) (${BIT})${END}[^.]*?(?<![\\p{L}\\d])([a-z])\\3(?![\\p{L}\\d]) (?:quy định|cho|là) (${BIT})${END}`, 'u').exec(p.raw);
  if (!pair) return undefined;
  const tidy = (s: string) => s.toLowerCase().trim().replace(/^.*(?:quy định|tính trạng|(?:allele|alen|gene|gen) \p{L}) /u, '').split(' ');
  const [a, b] = said ? [tidy(said[1]), tidy(said[2])] : [tidy(pair[2]), tidy(pair[4])];
  if (a.join() === b.join() || a.length > 6 || b.length > 6) return undefined;
  let k = 0;
  while (k < Math.min(a.length, b.length) - 1 && a[k] === b[k]) k++;
  const plant = /cây|loài (?:hoa|thực vật)|lúa|ngô|đậu|cà chua|bí/.test(p.s);
  const human = !plant && /người|vợ|chồng|(?<!\p{L})bố(?!\p{L})/u.test(p.s) && !/(?<!\p{L})(?:gà|vịt|chim|bồ câu|chuột|thỏ|ngựa|bò|chó|mèo|cừu|dê|lợn|cá|ruồi|bướm|tằm)(?!\p{L})/u.test(p.s);
  if (human || !k) return {noun: human ? 'người' : plant ? 'cây' : 'con', d: a.join(' '), r: b.join(' ')};
  return {noun: a[0], d: a.slice(1).join(' '), r: b.slice(1).join(' ')};
}

export function traitsOf(p: Problem): Trait[] {
  const list = listed(p);
  if (list.length || /(?:hai|ba|2|3) cặp/.test(p.s)) return list;
  const one = saidPair(p);
  return one ? [one] : [];
}
function listed(p: Problem): Trait[] {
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
