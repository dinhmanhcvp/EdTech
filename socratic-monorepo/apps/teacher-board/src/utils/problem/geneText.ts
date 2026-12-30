/** Đề di truyền ngoài lai một, hai cặp gene độc lập: tương tác gene, allele gây chết, gene trên Z, trên Y, biểu hiện theo giới, ngoài nhân. */
import type {Fig} from '../drawn/mech';
import {RULES} from '../drawn/sceneCross';
import {drawn, preset, type Reading} from './index';
import {saidPair, traitsOf} from './traits';
import type {Num, Problem} from './text';

const has = (p: Problem, re: RegExp) => re.test(p.t);
const fig = (f: Record<string, unknown>, used = new Set<Num>(), sure = 2): Reading => drawn({num: {}, calc: true, ...f} as unknown as Fig, used, sure);
const asked = (r: Reading, question: string, tell: string): Reading => ({...r, bp: {...r.bp, socraticQuestion: question}, tell});

// ------------------------------------------------------------------ chữ của kiểu hình
const NOUN = 'hoa|hạt|quả|trái|thân|cây|lá|lông|mắt|cánh|da';
const VALUE = 'đỏ|hồng|trắng|vàng|xanh|lục|tím|đen|nâu|xám|cam|hung|cao|thấp|lùn|tròn|dẹt|dài|bầu dục|bầu|trơn|nhăn';
const ANIMAL = /(?<!\p{L})(gà|vịt|chim|bồ câu|chuột|thỏ|ngựa|bò|chó|mèo|cừu|dê|lợn|cá(?! thể))(?!\p{L})/u;
export const animalOf = (p: Problem): string | undefined => ANIMAL.exec(p.s)?.[1];
const first = (s: string) => new RegExp(`(?<!\\p{L})(${VALUE})(?!\\p{L})`, 'u').exec(s)?.[1];
const nounOf = (p: Problem) => {
  const n = new RegExp(`(?<!\\p{L})(${NOUN}) (?:màu |có màu |hình )?(?:${VALUE})(?!\\p{L})`, 'u').exec(p.s)?.[1] ?? /màu (hoa|hạt|quả|lông|mắt|da)|hình dạng (quả|hạt)/.exec(p.s)?.slice(1).find(Boolean);
  return n === 'trái' ? 'quả' : n;
};
/** số cá thể (hoặc phần) đề kể cho từng kiểu hình: "181 cây hoa đỏ", "9 quả dẹt", "56,25% hoa đỏ" */
export function countsOf(p: Problem, vals: string[][]): {v: string[]; n: number}[] {
  // chỉ kể đời con: phần chữ sau câu lai
  const from = Math.max(0, p.s.search(/đời con|f2|f₂|f1|f₁|thu được|sinh ra|tỉ lệ|tỷ lệ/));
  const text = p.s.slice(from);
  const nums = [...text.matchAll(/(?<![\p{L}\d.,/])(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)(?![\d/])/gu)].map((m) => ({n: Number(m[1].replace(/\.(?=\d{3})/g, '').replace(',', '.')), at: m.index!, end: m.index! + m[0].length}));
  const out: {v: string[]; n: number}[] = [];
  nums.forEach((q, i) => {
    const seg = text.slice(q.end, Math.min(nums[i + 1]?.at ?? text.length, q.end + 60)).split(/[.;?]/)[0];
    const hit = vals.filter((v) => v.every((w) => new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, 'u').test(seg)));
    if (hit.length === 1 && !out.some((o) => o.v === hit[0])) out.push({v: hit[0], n: q.n});
  });
  return out.length > 1 ? out : [];
}
/** số của đề đã dùng làm mốc đối chiếu */
const usedOf = (p: Problem, seen: {n: number}[]) => new Set(p.nums.filter((q) => seen.some((o) => o.n === q.value)));

// ------------------------------------------------------------------ hai gene cùng quy định một tính trạng
/** đề viết gene bằng chữ khác A, B ("DdEe") thì quy về A, B; trả cả chữ gốc */
function letters2(raw: string): {t: string; letters: string[]} {
  const m = /(?<![\p{L}\d])([A-Z])(?:\1|([a-z]))([A-Z])(?:\3|([a-z]))(?![\p{L}\d])/u.exec(raw);
  const own = m && m[1] !== m[3] && (!m[2] || m[2].toUpperCase() === m[1]) && (!m[4] || m[4].toUpperCase() === m[3]) ? [m[1], m[3]] : ['A', 'B'];
  if (own[0] === 'A' && own[1] === 'B') return {t: raw, letters: own};
  const map: Record<string, string> = {[own[0]]: 'A', [own[0].toLowerCase()]: 'a', [own[1]]: 'B', [own[1].toLowerCase()]: 'b'};
  return {t: raw.replace(new RegExp(`(?<![\\p{L}\\d])[${own.join('')}${own.join('').toLowerCase()}_–-]{1,4}(?![\\p{L}\\d])`, 'gu'), (w) => [...w].map((c) => map[c] ?? c).join('')), letters: own};
}
const G = '(?:(?:loại )?(?:gene|gen|allele|alen) )?(?:trội )?';
/** [lời tả kiểu gene, các lớp A-B- (0), A-bb (1), aaB- (2), aabb (3)]; 'rest' là phần còn lại */
const CLASS: [RegExp, number[] | 'rest'][] = [
  [new RegExp(`thiếu (?:đi )?(?:một|1)(?: trong (?:hai|2))?(?: hoặc (?:thiếu )?(?:cả )?(?:hai|2))?(?: ${G}(?:trội)?)?`, 'gu'), 'rest'],
  [new RegExp(`ít nhất (?:một|1) ${G}trội|(?:một|1) ${G}(?:trội )?trở lên|chỉ cần (?:một|1) ${G}`, 'gu'), [0, 1, 2]],
  [new RegExp(`chỉ có (?:một|1) (?:trong (?:hai|2) )?${G}(?:A hoặc B)?|chỉ (?:có )?${G}A hoặc (?:chỉ )?(?:có )?${G}B`, 'gu'), [1, 2]],
  [new RegExp(`A[-_–] ?B[-_–]|(?:có |đủ |gồm |mang )?(?:mặt )?(?:đồng thời |đủ |cả )+(?:hai |2 )?(?:loại )?${G}(?:A(?: và|,) ?${G}B|trội)|cả (?:hai|2) ${G}|A và B (?:cùng|đồng thời)`, 'gu'), [0]],
  [new RegExp(`A[-_–] ?bb|chỉ có ${G}A`, 'gu'), [1]],
  [new RegExp(`aa ?B[-_–]|chỉ có ${G}B`, 'gu'), [2]],
  [/aabb|không có (?:gene|gen|allele|alen) trội/gu, [3]],
  [/còn lại|kiểu gen[e]? khác|thiếu một trong hai|vắng mặt/gu, 'rest'],
];
function classesOf(t: string): (string | undefined)[] {
  const got: (string | undefined)[] = [undefined, undefined, undefined, undefined];
  let rest: string | undefined;
  let left = t;
  const hits: {at: number; end: number; k: number[] | 'rest'}[] = [];
  for (const [re, k] of CLASS) for (const m of left.matchAll(re)) {
    hits.push({at: m.index!, end: m.index! + m[0].length, k});
    left = left.slice(0, m.index!) + '#'.repeat(m[0].length) + left.slice(m.index! + m[0].length);
  }
  hits.sort((a, b) => a.at - b.at);
  // "A-bb và aaB- cho quả tròn": lớp đứng trước lấy chung lời tả với lớp đứng sau
  const said = (i: number): string | undefined => {
    const seg = t.slice(hits[i].end, hits[i + 1]?.at ?? t.length);
    return hits[i + 1] && /^\s*(?:và|hoặc|,)?\s*$/.test(seg) ? said(i + 1) : first(seg.split(/[;.?]/)[0].toLowerCase());
  };
  hits.forEach((h, i) => {
    const v = said(i);
    if (!v) return;
    if (h.k === 'rest') rest ??= v;
    else h.k.forEach((c) => (got[c] ??= v));
  });
  // át chế: gene át che cả hai allele của gene kia; gene bị át chỉ hiện khi không có gene át
  const lone = (re: string) => { const m = new RegExp(`(?<![\\p{L}])${re}(?![\\p{L}-])([^;.,]{0,40})`, 'u').exec(t); return m ? first(m[1].toLowerCase()) : undefined; };
  const over = /(?<!\p{L})(A|aa|a) (?:có khả năng |có tác dụng |trội |lặn |đồng hợp lặn )*(?:át|kìm hãm|ức chế)([^.;]*?)(?=,? (?:gene |gen |allele |alen |kiểu gene |kiểu gen )?(?:B|b|aa[Bb]?[Bb-]?) ?(?:quy|cho|:|là)|[.;]|$)/u.exec(t);
  if (over || /át chế/.test(t)) {
    const who = over?.[1] === 'A' || !over ? [0, 1] : [2, 3];
    const v = over && first((/(?:cho|biểu hiện|quy định|nên|làm)(.*)/.exec(over[2])?.[1] ?? '').toLowerCase());
    if (v) who.forEach((c) => (got[c] ??= v));
    const [hB, hb] = [lone('B (?:quy định|cho|:|là)'), lone('b (?:quy định|cho|:|là)')];
    [hB, hb].forEach((w, b) => { if (w) for (const c of [0, 1, 2, 3]) if (c % 2 === b && !who.includes(c)) got[c] ??= w; });
    if (!v && hb && who.some((c) => !got[c])) who.forEach((c) => (got[c] ??= rest ?? hb));
  }
  return got.map((v) => v ?? rest);
}
/** kiểu hình bốn lớp → quy luật và tên kiểu hình theo thứ tự của quy luật */
function ruleOf(cls: (string | undefined)[]): {rule: string; vals: string[]} | null {
  if (cls.some((v) => !v)) return null;
  for (const [rule, {map}] of Object.entries(RULES)) {
    const same = [0, 1, 2, 3].every((a) => [0, 1, 2, 3].every((b) => (map[a] === map[b]) === (cls[a] === cls[b])));
    if (same) return {rule, vals: [...new Set(map)].sort().map((k) => cls[map.indexOf(k)]!)};
  }
  return null;
}
const PARTS: Record<string, number[]> = Object.fromEntries(Object.entries(RULES).map(([k, {map}]) => {
  const n = [9, 3, 3, 1];
  return [k, [...new Set(map)].sort().map((c) => map.reduce((s: number, q, i) => s + (q === c ? n[i] : 0), 0))];
}));
const gap = (counts: number[], parts: number[]) => {
  const [a, b] = [counts, parts].map((v) => v.reduce((x, y) => x + y, 0));
  return Math.max(...counts.map((c, i) => Math.abs(c / a - parts[i] / b)));
};
/** tỉ lệ đời F2 của đề hợp với quy luật nào; hợp với một gene (3 : 1, 1 : 2 : 1) thì không phải tương tác */
function guess(seen: {v: string[]; n: number}[]): {rule: string; vals: string[]} | null {
  const c = [...seen].sort((a, b) => b.n - a.n);
  const n = c.map((q) => q.n);
  const plain = n.length === 2 ? gap(n, [3, 1]) : n.length === 3 ? gap(n, [2, 1, 1]) : 1;
  let best: {rule: string; vals: string[]; d: number} | null = null;
  for (const [rule, parts] of Object.entries(PARTS)) {
    if (parts.length !== n.length) continue;
    const order = parts.map((q, i) => [q, i]).sort((a, b) => b[0] - a[0]).map((q) => q[1]);
    const d = gap(n, order.map((i) => parts[i]));
    const vals: string[] = [];
    order.forEach((slot, i) => (vals[slot] = c[i].v[0]));
    if (d < 0.05 && (!best || d < best.d)) best = {rule, vals, d};
  }
  return best && best.d < plain ? best : null;
}
/** quy luật khác cùng số lớp, để đặt sẵn khi đề hỏi quy luật */
const OTHER: Record<string, string> = {'9:7': '15:1', '13:3': '9:7', '15:1': '9:7', '9:6:1': '9:3:4', '12:3:1': '9:6:1', '9:3:4': '12:3:1', '9:3:3:1': '9:3:3:1'};
const GENO = /(?<![\p{L}\d])(AA|Aa|aa)(BB|Bb|bb)(?![\p{L}\d-])/gu;

export function interaction(p: Problem): Reading | null {
  if (!has(p, /\blai\b|giao phoi|giao phan|thu phan|phep lai|\bf1\b|\bf2\b|doi con/) || has(p, /hoan vi|lien ket/) || (has(p, /cong gop/) && !has(p, /it nhat (?:mot|1)|chi can (?:mot|1)/))) return null;
  const said = has(p, /tuong tac|at che|\bbo sung\b(?! dinh duong)|khong allele|khong alen/) || /A[-_–] ?bb|aa ?B[-_–]/.test(letters2(p.raw).t);
  const {t, letters} = letters2(p.raw);
  const noun = nounOf(p);
  if (!noun) return null;
  const animal = animalOf(p);
  const rule = said || /(?:cả|đồng thời)[^.;]{0,24}A[^.;]{0,12}B|chỉ có[^.;]{0,16}A/.test(t) ? ruleOf(classesOf(t)) : null;
  const vals = [...new Set([...p.s.matchAll(new RegExp(`(?<!\\p{L})(${VALUE})(?!\\p{L})`, 'gu'))].map((m) => m[1]))];
  const seen = countsOf(p, vals.map((v) => [v]));
  const law = rule ?? guess(seen);
  if (!law) return null;
  // câu lai: bỏ các câu tả kiểu gene của từng kiểu hình
  const cross = t.split(/[.;?]/).filter((s) => /lai|giao ph|thụ phấn|phép lai|F1/i.test(s)).join('. ');
  const own = [...cross.matchAll(GENO)].map((m) => m[1] + m[2]);
  const test = has(p, /lai phan tich|dong hop lan/);
  const p1 = own[0] ?? 'AaBb';
  // F1 lai với cây mang kiểu hình của aabb
  const low = rule && rule.vals[RULES[rule.rule].map[3]];
  const back = low && RULES[rule.rule].map.filter((c) => c === RULES[rule.rule].map[3]).length === 1 && new RegExp(`f1 (?:lai|giao phấn|giao phối) với[^.;]{0,20}(?<!\\p{L})${low}(?!\\p{L})`, 'u').test(p.s);
  const p2 = own[1] ?? (test || back ? 'aabb' : p1);
  const base = {kind: 'cross', genes: 2, letters: [...letters, 'D'], pick: {p1, p2}, ...(animal ? {animal} : {}), ...(seen.length ? {seen} : {})};
  // đề không nói quy luật (hoặc hỏi quy luật): thẻ đặt sẵn là một cách thử
  if (!rule) return asked(fig({...base, pact: {rule: OTHER[law.rule], noun, vals: law.vals}}, usedOf(p, seen)), 'Với thẻ quy luật đang đặt, thanh của mô hình có trùng dấu xanh của đề không? Lệch ở loại nào, và phải gộp thêm hay bớt những ô nào?',
    'Đề chỉ cho số liệu đời con nên thẻ quy luật mới là một cách thử: đổi thẻ rồi so thanh của mô hình với dấu xanh lấy từ đề.');
  return fig({...base, pact: {rule: rule.rule, noun, vals: rule.vals}}, usedOf(p, seen));
}

// ------------------------------------------------------------------ allele gây chết
export function lethal(p: Problem): Reading | null {
  if (!has(p, /chet (?:o |tu |ngay |trong )?(?:giai doan |thoi ki )?(?:phoi|hop tu)|gay chet|khong song|khong no\b|\bchet\b/) || !has(p, /\blai\b|giao phoi|giao phan|thu phan|phep lai/)) return null;
  const m = /(?<![\p{L}\d])([A-Z])\1(?![\p{L}\d])[^.;]{0,30}(?:chết|không sống|không nở)|(?:chết|đồng hợp trội)[^.;]{0,30}(?<![\p{L}\d])([A-Z])\2(?![\p{L}\d])|đồng hợp (?:tử )?trội[^.;]{0,30}chết/u.exec(p.raw);
  if (!m || has(p, /(?:hai|2) cap gen/)) return null;
  const L = m[1] ?? m[2] ?? /(?<![\p{L}\d])([A-Z])(?![\p{L}\d]) (?:quy định|là|cho)/u.exec(p.raw)?.[1] ?? 'A';
  const traits = traitsOf(p).slice(0, 1);
  const rec = traits[0]?.r;
  // vế lai với con mang tính trạng lặn thì là lai phân tích
  const line = p.s.split(/[.;?]/).find((s) => /lai với|giao phối với (?!nhau)|giao phấn với (?!nhau)/.test(s)) ?? '';
  const side = rec && new RegExp(`(?<!\\p{L})${rec}(?!\\p{L})`, 'u').test(line) ? 'aa' : 'Aa';
  const animal = animalOf(p);
  return fig({kind: 'cross', genes: 1, letters: [L, 'B', 'D'], dead: true, pick: {p1: 'Aa', p2: side}, ...(traits.length ? {traits} : {}), ...(animal ? {animal} : {})});
}

// ------------------------------------------------------------------ gene trên Z, trên Y, biểu hiện theo giới, ngoài nhân
const SECT = (p: Problem, re: RegExp, stop: RegExp) => {
  const m = [...p.s.matchAll(new RegExp(re.source, 'gu'))].map((q) => p.s.slice(q.index!).slice(0, 70).split(stop)[0]);
  return m;
};
export function onZ(p: Problem): Reading | null {
  const birds = has(p, /\bga\b|\bchim\b|\bvit\b|bo cau|\bbuom\b|\btam\b/);
  if (!has(p, /(?:nst|nhiem sac the|gioi tinh|\btren) z\b/) && !(birds && has(p, /lien ket (?:voi )?gioi tinh|(?:nst|nhiem sac the) gioi tinh|(?:nst|nhiem sac the) x\b/))) return null;
  if (!has(p, /\blai\b|giao phoi|phep lai|doi con|\bcon\b|bo me|trong,? mai/)) return null;
  const traits = traitsOf(p).slice(0, 1);
  // không đọc được tính trạng, hoặc hai gene cùng trên Z: không bịa màu lông
  if (!traits.length || has(p, /(?:hai|2) (?:cap |tinh trang|gene?\b|allele|alen)/)) return null;
  const q = traits[0];
  const word = (s: string, v: string) => new RegExp(`(?<!\\p{L})${v}(?!\\p{L})`, 'u').test(s);
  const stop = /[.;?,]|lai với|giao phối|(?<=\s\S.*)(?:trống|mái)(?!\p{L})/u;
  const bout = p.s.split(/[.;?]/).find((s) => /lai|giao phối/.test(s)) ?? p.s;
  const pick = (re: RegExp) => SECT({...p, s: bout}, re, stop).find((s) => word(s, q.d) || word(s, q.r) || /dị hợp/.test(s)) ?? '';
  const [cock, girl] = [pick(/(?:trống|đực)(?!\p{L})/u), pick(/(?:mái|cái)(?!\p{L})/u)];
  let p2 = /dị hợp/.test(cock) ? 'Mm' : word(cock, q.r) ? 'mm' : 'MM';
  let p1 = word(girl, q.r) ? 'mY' : 'MY';
  const again = has(p, /\bf1\b[^.?]{0,40}(?:giao phoi|voi nhau)|\bf2\b/);
  // F1 × F1: con mái F1 nhận Z của bố, con trống F1 nhận một Z của bố, một Z của mẹ
  if (again && p2[0] === p2[1]) [p1, p2] = [`${p2[0]}Y`, p1[0] === p2[0] ? p2 : 'Mm'];
  const letter = /(?<![\p{L}\d])([A-Z])(?![\p{L}\d]) (?:quy định |là |cho )?(?:lông|màu|mắt|cánh)/u.exec(p.raw)?.[1] ?? 'A';
  const animal = animalOf(p) ?? 'gà';
  const r = fig({kind: 'cross', genes: 1, mode: 'z', letters: [letter, 'B', 'D'], pick: {p1, p2}, traits: [q], animal, ...(/bướm|tằm/.test(p.s) ? {sexes: ['cái', 'đực']} : {})});
  return again ? {...r, tell: 'Mô hình đang dựng phép lai F1 × F1 để xem đời F2.'} : r;
}
export function onY(p: Problem): Reading | null {
  if (!has(p, /(?:nst|nhiem sac the)(?: gioi tinh)? y\b(?! va x)|\btren y\b/) || has(p, /tuong dong|\blai hai\b|\bx va y\b/) && !has(p, /khong tuong dong/)) return null;
  if (!has(p, /\bbo\b|\bcha\b|nguoi (?:dan ong|chong)|\bchong\b/)) return null;
  const sick = /dính ngón/.test(p.s) ? 'dính ngón tay' : /túm lông/.test(p.s) ? 'có túm lông tai' : 'có tật';
  const dad = p.s.split(/[.;?]|(?:lấy|kết hôn|và) (?:người )?(?:vợ|mẹ)/).find((s) => /bố|cha|đàn ông|chồng/.test(s)) ?? '';
  return fig({kind: 'cross', genes: 1, mode: 'y', pick: {p1: 'XX', p2: /(?:bố|cha|chồng|đàn ông)[^,.;]{0,20}(?:bình thường|không bị)/.test(dad) ? 'XY' : 'XT'}, sick}, new Set(p.nums.filter((n) => /ngon tay|ngon chan|\d va $/.test(n.before))));
}
export function bySex(p: Problem): Reading | null {
  if (!has(p, /troi o (?:gioi )?(?:nam|duc|con duc)[^.]{0,30}lan o (?:gioi )?(?:nu|cai|con cai)|hoi dau/) || !has(p, /\bbo\b|\bme\b|\blai\b|\bcuu\b|\bde\b|vo chong|\bcon\b/)) return null;
  const human = has(p, /hoi/);
  if (!human && !has(p, /sung|rau/)) return null;
  const L = /(?<![\p{L}\d])([A-Z])\1(?![\p{L}\d])|(?<![\p{L}\d])([A-Z])[a-z](?![\p{L}\d])/u.exec(p.raw);
  const letter = L?.[1] ?? L?.[2] ?? 'H';
  const g = (who: RegExp, y: string, fall: string) => {
    const m = who.exec(p.raw)?.[0];
    const q = m && new RegExp(`${letter}${letter}|${letter}${letter.toLowerCase()}|${letter.toLowerCase()}{2}`).exec(m)?.[0];
    return (q ? (q === letter + letter ? 'AA' : q[0] === letter ? 'Aa' : 'aa') : fall) + y;
  };
  const p1 = g(/(?:[Mm]ẹ|[Vv]ợ|cái|nữ)[^.;]{0,40}/u, 'XX', 'Aa');
  const p2 = g(/(?:[Bb]ố|[Cc]ha|[Cc]hồng|đực|nam)[^.;]{0,40}/u, 'XY', 'Aa');
  const kind = animalOf(p);
  return fig({kind: 'cross', genes: 1, mode: 'sex', letters: [letter, 'B', 'D'], pick: {p1, p2}, traits: [human ? {noun: 'đầu', d: 'hói đầu', r: 'không hói'} : has(p, /sung/) ? {noun: 'sừng', d: 'có sừng', r: 'không sừng'} : {noun: 'râu', d: 'có râu', r: 'không râu'}], ...(kind && !human ? {animal: kind, sexes: ['cái', 'đực']} : {})});
}
/** lá do gene ở lục lạp: đời con theo cây cho noãn */
export function cytoplasm(p: Problem): Reading | null {
  if (!has(p, /ngoai nhan|te bao chat|luc lap|ti the|theo dong me|\bla dom\b/) || !has(p, /\blai\b|thu phan|giao phan|cay me/)) return null;
  const s = p.s.replace(/[\s\S]*?(?=lấy|cho cây|cây mẹ|lai)/, '');
  const leaf = (x?: string) => (!x ? undefined : /đốm/.test(x) ? 'variegated' : /trắng/.test(x) ? 'white' : /xanh/.test(x) ? 'green' : undefined);
  const mom = leaf(/thụ phấn cho (?:noãn )?(?:của )?([^,.;]{0,24})/.exec(s)?.[1]) ?? leaf(/(?:cây mẹ|♀|cây cái)([^,.;]{0,20})/.exec(s)?.[1]) ?? leaf(/([^,.;]{0,20})(?:làm mẹ|♀)/.exec(p.s)?.[1]);
  const dad = leaf(/([^,.;]{0,20})(?:làm bố|♂)/.exec(p.s)?.[1]);
  return preset('BIO_CYTOPLASMIC_INHERITANCE', {mother: mom, father: dad}, new Set());
}

/** gắn số liệu đời con của đề vào sơ đồ lai để đối chiếu, khi sơ đồ chưa có */
export function withSeen(p: Problem, r: Reading | null): Reading | null {
  const f = r?.bp.meta?.drawn as (Fig & {traits?: {d: string; r: string; h?: string}[]; genes?: number; mode?: string; seen?: unknown}) | undefined;
  if (!r || f?.kind !== 'cross' || f.mode || f.seen || !f.traits || f.traits.length !== f.genes) return r;
  const each = f.traits.map((q) => [q.d, ...(f.half && q.h ? [q.h] : []), q.r]);
  const seen = countsOf(p, each.reduce<string[][]>((a, v) => a.flatMap((x) => v.map((w) => [...x, w])), [[]]));
  if (!seen.length) return r;
  const n = [...seen].sort((a, b) => b.n - a.n).map((q) => q.n);
  // 2 trội : 1 lặn từ hai bố mẹ cùng kiểu hình: thêm công tắc "đồng hợp trội chết" để thử
  const doubt = f.genes === 1 && n.length === 2 && gap(n, [2, 1]) < gap(n, [3, 1]) && seen.find((q) => q.n === n[0])!.v[0] === f.traits[0].d;
  const next = fig({...f, seen, ...(doubt ? {maybe: true} : {})}, new Set([...r.used, ...usedOf(p, seen)]), r.sure);
  return {...next, tell: r.tell, bp: {...next.bp, socraticQuestion: r.bp.socraticQuestion}};
}
export const crossMore = (p: Problem): Reading | null => cytoplasm(p) ?? onZ(p) ?? onY(p) ?? bySex(p) ?? lethal(p) ?? interaction(p);

// ------------------------------------------------------------------ các dạng có cảnh riêng: cộng gộp, nhiều cặp gene, giao tử, quần thể, đa bội, phân tử
const NUMW: Record<string, number> = {mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10};
const WORDS = '\\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi';
/** số (chữ số hoặc chữ) đứng ở nhóm 1 của mẫu */
const numAt = (p: Problem, re: string): number | undefined => {
  const m = new RegExp(re.replace('#', `(${WORDS})`)).exec(p.t)?.[1];
  return m === undefined ? undefined : NUMW[m] ?? Number(m);
};
const used = (p: Problem, ...vals: (number | undefined)[]) => new Set(p.nums.filter((q) => vals.some((v) => v !== undefined && Math.abs(q.value - v) < 1e-9)));
/** số viết kiểu Việt: "3.000", "0,25", "5100" */
const vn = (s: string) => Number(s.replace(/\.(?=\d{3}(?!\d))/g, '').replace(',', '.'));
const N = '(\\d{1,3}(?:\\.\\d{3})+|\\d+(?:,\\d+)?)';

/** kiểu gene nhiều cặp: từng cặp quy về A, a; chữ gốc giữ riêng */
interface Geno {g: string[]; letters: string[]; at: number}
const GENE = /(?<![\p{L}\d/])((?:([A-Z])(?:\2|[a-z])|([a-z])\3){1,6})(?![\p{L}\d/])/gu;
export function genosOf(raw: string): Geno[] {
  return [...raw.matchAll(GENE)].flatMap((m) => {
    const two = m[1].match(/../g)!;
    if (two.some((q) => q[0].toLowerCase() !== q[1].toLowerCase()) || new Set(two.map((q) => q[0].toLowerCase())).size !== two.length) return [];
    return [{g: two.map((q) => (q[0] === q[0].toLowerCase() ? 'aa' : q[1] === q[1].toLowerCase() ? 'Aa' : 'AA')), letters: two.map((q) => q[0].toUpperCase()), at: m.index!}];
  });
}
const CROSS_WORDS = /\blai\b|giao phan|giao phoi|tu thu|phep lai|\bp ?:/;

function polygene(p: Problem): Reading | null {
  if (!has(p, /cong gop|(?:moi|mot|1) (?:allele|alen|gene|gen) troi[^.;]{0,30}(?:them|tang|cao hon|nang hon)|cu (?:them |co )?(?:mot|1) (?:allele|alen|gene|gen) troi/)) return null;
  const list = genosOf(p.raw).filter((q) => q.g.length > 1);
  const n = Math.min(5, numAt(p, '# cap (?:gene|gen|allele|alen)') ?? list[0]?.g.length ?? 3);
  const unit = /\d\s*(cm|dm|kg|g|gam|m)(?![\p{L}])/u.exec(p.s)?.[1];
  const step = new RegExp(`(?:thêm|tăng|cao hơn|nặng hơn|làm (?:giảm|thấp))[^.;\\d]{0,24}${N}`).exec(p.s)?.[1] ?? new RegExp(`${N}\\s*(?:cm|kg|g|gam)[^.;]{0,20}(?:mỗi|cho một) (?:allele|alen|gene|gen)`).exec(p.s)?.[1];
  const low = new RegExp(`(?:thấp nhất|lùn nhất|nhẹ nhất|đồng hợp lặn)[^.;\\d]{0,24}${N}`).exec(p.s)?.[1];
  const high = new RegExp(`(?:cao nhất|nặng nhất|đồng hợp trội)[^.;\\d]{0,24}${N}`).exec(p.s)?.[1];
  const [st, lo, hi] = [step, low, high].map((v) => (v ? vn(v) : undefined));
  const base = lo ?? (hi !== undefined && st !== undefined ? hi - 2 * n * st : undefined);
  const size = unit !== undefined && (st !== undefined || base !== undefined);
  // chiều cao đề hỏi: số cùng đơn vị không phải mức thấp nhất, cao nhất hay mức thêm
  const want = size && st !== undefined && base !== undefined ? p.nums.find((q) => new RegExp(`^${String(q.value).replace('.', ',')}\\s*${unit}`).test(q.text.trim()) && ![st, lo, hi].includes(q.value) && q.value > base && q.value <= base + 2 * n * st)?.value : undefined;
  const dose = (g: string[]) => ({h: g.filter((q) => q === 'Aa').length, d: g.filter((q) => q === 'AA').length});
  const kind = (q?: Geno) => (!q || q.g.length !== n ? undefined : q.g.every((v) => v === 'Aa') ? 'het' : q.g.every((v) => v === 'AA') ? 'top' : q.g.every((v) => v === 'aa') ? 'low' : 'own');
  const pair = list.filter((q) => q.g.length === n);
  const ends = has(p, /cao nhat[^.;]{0,30}(?:lai|giao phan|giao phoi|voi)[^.;]{0,20}thap nhat|thap nhat[^.;]{0,30}(?:lai|giao phan|giao phoi|voi)[^.;]{0,20}cao nhat/) && !has(p, /\bf2\b|tu thu|voi nhau/);
  const [k1, k2] = [kind(pair[0]), kind(pair[1] ?? (has(p, /lai phan tich/) ? undefined : pair[0]))];
  const color = !size && has(p, /mau/);
  const noun = color && has(p, /mau da|\bda\b/) && has(p, /nguoi|\bbo\b/) ? 'người' : has(p, /\bhat\b/) && color ? 'hạt' : /(?<!\p{L})(?:cây|thân|ngô|lúa|đậu)/u.test(p.s) || !has(p, /\bqua\b/) ? 'cây' : 'quả';
  return fig({kind: 'polygene', num: {n, ...(st !== undefined ? {step: st} : {}), ...(base !== undefined ? {base} : {}), ...(want !== undefined ? {want} : {})}, unit: unit === 'gam' ? 'g' : unit ?? 'cm', noun,
    look: size ? (/^(?:kg|g|gam)$/.test(unit!) ? 'weight' : 'height') : 'color', ...(has(p, /\bhoa\b/) ? {part: 'hoa'} : {}),
    pick: {p1: ends ? 'top' : k1 ?? 'het', p2: ends ? 'low' : k2 ?? (has(p, /lai phan tich/) ? 'low' : 'het')}, ...(k1 === 'own' ? {g1: dose(pair[0].g)} : {}), ...(k2 === 'own' ? {g2: dose((pair[1] ?? pair[0]).g)} : {})}, used(p, n, st, lo, hi, want));
}

/** nhiều cặp gene: từ bốn cặp trở lên, hoặc hỏi một kiểu cụ thể, số loại kiểu gene, kiểu hình từ ba cặp */
function manyPairs(p: Problem): Reading | null {
  if (!has(p, CROSS_WORDS)) return null;
  const list = genosOf(p.raw);
  const P1 = list.find((q) => q.g.length >= 3);
  if (!P1) return null;
  const k = P1.g.length;
  const P2 = list.find((q) => q !== P1 && q.g.length === k && /[x×]|\blai\b|với/i.test(p.raw.slice(P1.at + 2 * k, q.at)) && q.at - P1.at < 2 * k + 40);
  const more3 = list.filter((q) => q.g.length === k && q !== P1 && q !== P2).length > 0;
  if (k === 3 && !more3 && !/[A-Z][-_–]|loại kiểu|bao nhiêu (?:loại )?kiểu|số (?:loại )?kiểu/u.test(p.raw)) return null;
  const b = P2?.g ?? (has(p, /lai phan tich/) ? P1.g.map(() => 'aa') : P1.g);
  // kiểu đang tìm viết trong đề: "A-bbD-ee", "aaBbDDEe"
  const L = P1.letters;
  const one = L.map((c) => `(?:${c}[-_–]|${c}${c}|${c}${c.toLowerCase()}|${c.toLowerCase()}{2})`).join(' ?');
  const tail = p.raw.slice((P2 ?? P1).at + 2 * k);
  const m = new RegExp(`(?<![\\p{L}])${one}`, 'u').exec(tail)?.[0].replace(/ /g, '').match(/../g);
  const want = m?.map((q) => (/[-_–]/.test(q[1]) ? 'D' : q[0] === q[0].toLowerCase() ? 'r' : q[1] === q[0] ? 'AA' : 'Aa'))
    ?? (has(p, /di hop (?:ve )?(?:tat ca|ca|moi)|di hop tu ve/) ? L.map(() => 'Aa') : has(p, /troi (?:ve )?(?:tat ca|ca|moi)/) ? L.map(() => 'D') : has(p, /lan (?:ve )?(?:tat ca|ca|moi)/) ? L.map(() => 'r') : L.map(() => 'any'));
  return fig({kind: 'pairs', letters: L, a: P1.g, b, want});
}

function gametes(p: Problem): Reading | null {
  if (!has(p, /giao tu|tinh trung|\btrung\b/) || !has(p, /giam phan|giao tu/) || has(p, /hoan vi|trao doi cheo (?:voi|xay ra o)|lien ket|khong phan li|\blai\b|tu thu|\bx ?a\b/)) return null;
  const q = genosOf(p.raw).find((v) => v.g.length <= 5);
  if (!q || (q.g.length === 1 && !has(p, /loai giao tu|ti le giao tu|nhung loai/))) return null;
  const cell = has(p, /(?:mot|1) (?:te bao|tb)\b/);
  const tail = p.raw.slice(q.at + 2 * q.g.length);
  const m = q.g.length > 1 ? new RegExp(`(?<![\\p{L}])${q.letters.map((c) => `[${c}${c.toLowerCase()}]`).join('')}(?![\\p{L}])`, 'u').exec(tail)?.[0] : undefined;
  return fig({kind: 'gamete', g: q.g, letters: q.letters, who: !cell ? 'body' : has(p, /sinh trung|sinh noan|\bnoan\b/) ? 'egg' : 'sperm', ...(m && !cell ? {want: [...m].map((c) => (c === c.toUpperCase() ? 'A' : 'a')).join('')} : {})});
}

/** cấu trúc quần thể đề cho: "0,2AA : 0,8Aa", "20% AA, 80% Aa", hoặc cả quần thể là Aa */
function structure(p: Problem): {v: [number, number, number]; letter: string} | null {
  const out: Record<string, number> = {};
  let letter = '';
  for (const m of p.raw.matchAll(/(\d+(?:[.,]\d+)?)\s*(%)?\s*(?:cá thể |cây |kiểu gene |kiểu gen )?([A-Z])(?:(\3)|([a-z]))(?!\p{L})|(\d+(?:[.,]\d+)?)\s*(%)?\s*(?:cá thể |cây |kiểu gene |kiểu gen )?([a-z])\8(?!\p{L})/gu)) {
    const [v, pc, key, c] = m[1] ? [m[1], m[2], m[4] ? 'AA' : 'Aa', m[3]] : [m[6], m[7], 'aa', m[8].toUpperCase()];
    if (m[5] && m[5].toUpperCase() !== m[3]) continue;
    letter ||= c;
    if (c === letter && !(key in out)) out[key] = Number(v.replace(',', '.')) / (pc ? 100 : 1);
  }
  const sum = Object.values(out).reduce((a, q) => a + q, 0);
  if (!letter || !sum || Object.keys(out).length < 2 && Math.abs(sum - 1) > 1e-6) return null;
  // số cá thể ("200AA : 300Aa : 500aa") quy về phần
  const k = sum > 1.02 ? sum : 1;
  if (k === 1 && sum < 0.98) return null;
  return {v: [(out.AA ?? 0) / k, (out.Aa ?? 0) / k, (out.aa ?? 0) / k], letter};
}
function pool(p: Problem): Reading | null {
  if (!has(p, /quan the|the he/)) return null;
  const ab = [/I\s?\^?[AᴬÂ]\s*(?:là|=|bằng|:|chiếm)?\s*(0[.,]\d+)/u, /I\s?\^?[Bᴮ]\s*(?:là|=|bằng|:|chiếm)?\s*(0[.,]\d+)/u, /(?:I\s?\^?[OᴼoO0]|(?<!\p{L})i)\s*(?:là|=|bằng|:|chiếm)?\s*(0[.,]\d+)/u].map((re) => re.exec(p.raw)?.[1]).map((v) => (v ? Number(v.replace(',', '.')) : undefined));
  if (ab.filter((v) => v !== undefined).length >= 2) {
    const [a, b, r] = ab;
    return fig({kind: 'pool', abo: true, num: {a: a ?? Number((1 - b! - r!).toFixed(4)), b: b ?? Number((1 - a! - r!).toFixed(4))}, ...(r !== undefined ? {r: true} : {})}, used(p, a, b, r));
  }
  if (has(p, /nhom mau/) && p.nums.some((q) => q.fam === 'percent')) {
    const said = p.nums.filter((q) => q.fam === 'percent');
    return asked(fig({kind: 'pool', abo: true, seek: true, num: {a: 0.3, b: 0.2}}, new Set(said)), 'Kéo hai thanh tần số tới khi tỉ lệ các nhóm máu trùng với đề. Nên khớp nhóm nào trước, vì sao?', 'Tần số allele là điều đề hỏi nên hai thanh chỉ đang đặt thử: kéo tới khi tỉ lệ nhóm máu khớp đề.');
  }
  const self = has(p, /tu thu|giao phoi gan|giao phoi can huyet/);
  const cull = has(p, /(?:khong (?:co )?(?:kha nang )?(?:sinh san|sinh con|ket hat|nay mam|ra hoa)|bi (?:loai|chet|dao thai)|chet (?:truoc|o|khi)|khong song|loai bo)/) && has(p, /\baa\b|dong hop (?:tu )?lan|lan/);
  const one = genosOf(p.raw).find((q) => q.g.length === 1);
  const s = structure(p) ?? (self && one?.g[0] === 'Aa' ? {v: [0, 1, 0] as [number, number, number], letter: one.letters[0]} : self && has(p, /(?:100 ?%|toan) (?:cay )?di hop/) ? {v: [0, 1, 0] as [number, number, number], letter: 'A'} : null);
  const g = numAt(p, '# (?:the he|lan tu thu|doi tu thu)') ?? numAt(p, 'the he (?:thu )?#') ?? (Math.max(0, ...[...p.t.matchAll(/\bf([1-6])\b/g)].map((m) => Number(m[1]))) || undefined);
  const random = has(p, /ngau phoi|giao phoi ngau nhien|giao phan ngau nhien/);
  if (!s || !(self || cull || (random && (g !== undefined || has(p, /the he/))) || has(p, /can bang (?:di truyen )?(?:chua|hay|khong)|(?:da|co|dang) can bang/))) return null;
  // Aa × Aa một lần tự thụ là phép lai thường, không phải quần thể
  if (!structure(p) && !(g && g > 1) && !has(p, /quan the/)) return null;
  const traits = traitsOf(p).slice(0, 1);
  const [x, y] = [s.v[0], s.v[1]];
  // "40% cây AA, 40% cây Aa": kiểu gene đứng SAU số, đừng đọc thành kí hiệu của số liền sau
  for (const q of p.nums) if (/^[A-Za-z]{2}$/.test(q.sym)) q.sym = '';
  return fig({kind: 'pool', num: {x: Number(x.toFixed(4)), y: Number(y.toFixed(4)), g: Math.min(6, g ?? (cull && !self ? 1 : 3))}, letter: s.letter, way: self ? (cull ? 'selfcull' : 'self') : cull ? 'cull' : 'random', ...(traits.length ? {traits} : {})}, used(p, g, ...s.v, ...s.v.map((v) => Math.round(v * 1e4) / 100)));
}

/** AAaa, Aaaa, AAa: ba hoặc bốn chữ cùng một gene */
function poly(p: Problem): Reading | null {
  const list = [...p.raw.matchAll(/(?<![\p{L}\d])([A-Za-z])\1?[A-Za-z]{2,3}(?![\p{L}\d])/gu)].map((m) => m[0]).filter((w) => /^[A-Z]*[a-z]*$/.test(w) && new Set(w.toLowerCase()).size === 1 && (w.length === 3 || w.length === 4));
  if (!list.length || !has(p, /\blai\b|tu thu|giao tu|giam phan|giao phan|tu boi|the ba|da boi/)) return null;
  const std = (w: string) => [...w].map((c) => (c === c.toUpperCase() ? 'A' : 'a')).join('');
  const L = list[0][0].toUpperCase();
  const cross = has(p, /\blai\b|tu thu|giao phan|phep lai/);
  const traits = traitsOf(p).slice(0, 1);
  const dip = genosOf(p.raw).find((q) => q.g.length === 1 && q.letters[0] === L);
  const p2 = !cross ? undefined : list[1] ? std(list[1]) : dip ? dip.g[0] : has(p, /lai phan tich/) ? 'a'.repeat(list[0].length) : std(list[0]);
  return fig({kind: 'poly', letter: L, p1: std(list[0]), ...(p2 ? {p2} : {}), ...(traits.length ? {traits} : {})});
}

function kids(p: Problem): Reading | null {
  if (!has(p, /xac suat|kha nang/)) return null;
  const n = numAt(p, '# (?:nguoi con|dua con|dua tre|nguoi|con|dua)\\b(?! (?:trai|gai) (?:dau|bi))[^.;]{0,30}(?:dung|co|trong)') ?? numAt(p, '(?:trong|sinh|co)(?: so)?(?: duoc)? # (?:nguoi con|dua con|dua tre|dua|con|nguoi)\\b');
  if (!n || n < 2 || n > 5) return null;
  const k = numAt(p, '(?:dung|co|chi co|it nhat) # (?:nguoi|dua|con|chau)(?: con)?(?: (?:trai|gai|bi|mac|binh|khong|mang))') ?? numAt(p, '# (?:nguoi|dua|con)(?: con)? (?:bi|mac|trai|gai|binh thuong|khong)');
  const all = k === undefined && has(p, new RegExp(`(?:ca|tat ca)(?: (?:${WORDS}))? (?:nguoi|dua|con|chau)(?: con)?(?: deu)? (?:bi|mac|binh thuong|khong|la con|trai|gai)`));
  if ((k === undefined && !all) || (k ?? 0) > n) return null;
  const boys = has(p, /con (?:trai|gai)|(?:trai|gai) va/) && !has(p, /benh|\bbi\b|\bmac\b|bach tang|mu mau/);
  const g = genosOf(p.raw).filter((q) => q.g.length === 1).map((q) => q.g[0]);
  if (!boys && !g.length && !has(p, /di hop|mang (?:gene|gen|allele|alen)/)) return null;
  const two = [g[0] ?? 'Aa', g[1] ?? g[0] ?? 'Aa'];
  const hets = two.filter((q) => q === 'Aa').length;
  const dominant = has(p, /(?:gene|gen|allele|alen|benh)[^.;]{0,20}\btroi\b/) && !has(p, /\blan\b/);
  if (!boys && (hets === 0 || (hets === 1 && !two.includes('aa')))) return null;
  const ill = /(bạch tạng|mù màu|máu khó đông|câm điếc|phenylketo niệu|galactose huyết)/.exec(p.s)?.[1];
  const well = !boys && has(p, new RegExp(`(?:${WORDS}) (?:nguoi|dua|con)(?: con)?(?: deu)? (?:binh thuong|khong (?:bi|mac))|(?:ca|tat ca)(?: (?:${WORDS}))? (?:nguoi|dua|con)(?: con)?(?: deu)? (?:binh thuong|khong)`));
  const least = has(p, /it nhat/);
  if (least && well) return null;
  // hỏi số con bình thường thì k là số còn lại
  return fig({kind: 'kids', num: {n, k: all ? (well ? 0 : n) : well ? n - k! : k!}, ...(least ? {least: true} : {}), mate: boys ? 'sex' : hets === 1 ? 'hr' : dominant ? 'dom' : 'hh', sick: ill ? `bị ${ill}` : 'mắc bệnh'}, used(p, n, k));
}

function dna(p: Problem): Reading | null {
  if (!has(p, /\bgene?\b|\bdna\b|\badn\b/) || !has(p, /nucleotit|nucleotide|\bnu\b|hydrogen|hidro|hydro|chieu dai|angstrom|\bcap a|dot bien/) || has(p, /mrna|marn|phien ma|dich ma|nhan doi|tai ban|amino|axit amin/)) return null;
  const s = p.s;
  const get = (re: string) => {
    const m = new RegExp(re, 'u').exec(s)?.slice(1).find((v) => v !== undefined);
    return m === undefined ? undefined : vn(m);
  };
  const long = new RegExp(`${N}\\s*(?:å|a0|a°|angstrom|ăngstrôm|nm|[uµμ]m|micromet)`, 'u').exec(s);
  const unit = long && /nm/.test(long[0]) ? 10 : long && /[uµμ]m|micromet/.test(long[0]) ? 1e4 : 1;
  const L = long ? vn(long[1]) * unit : undefined;
  const pairs = get(`${N}\\s*cặp (?:nucleotide|nuclêôtit|nucleotit|nu(?!\\p{L}))`);
  const turns = get(`${N}\\s*(?:chu kì|chu kỳ|vòng) xoắn`);
  const total = turns !== undefined ? 20 * turns : L !== undefined ? Math.round((L / 3.4) * 2) : pairs !== undefined && pairs > 10 ? pairs * 2 : get(`${N}\\s*(?:nucleotide|nuclêôtit|nucleotit|nu(?!\\p{L}))(?! loại)`) ?? get(`(?:tổng số (?:nucleotide|nuclêôtit|nucleotit|nu)|n)\\s*(?:là|=|bằng)\\s*${N}`);
  const H = get(`${N}\\s*(?:liên kết )?(?:hydrogen|hiđrô|hidro|hydro|liên kết h)`) ?? get(`liên kết (?:hydrogen|hiđrô|hidro|hydro)[^.;,\\d]{0,12}${N}`);
  // "loại A và T chiếm 40%": mỗi loại một nửa
  const both = (b: string) => { const v = get(`(?<!\\p{L})(?:${b})(?!\\p{L})[^.;,\\d]{0,16}${N}\\s*%`); return v === undefined ? undefined : v / 2; };
  const pct = (b: string) => get(`(?:loại |nucleotide |số )?(?<!\\p{L})(?:${b})(?!\\p{L})(?: loại)?[^.;,\\d]{0,16}${N}\\s*%`) ?? get(`${N}\\s*%[^.;,\\d]{0,24}(?:loại )(?:${b})(?!\\p{L})`);
  const cnt = (b: string) => get(`(?<!\\p{L}|(?:gene|gen|allele|alen) )(?:${b})(?!\\p{L})\\s*(?:là|=|bằng|có)\\s*${N}(?!\\s*%|\\d|\\s*liên)`) ?? get(`${N}\\s*(?:nucleotide |nuclêôtit |nucleotit |nu )?loại (?:${b})(?!\\p{L})`);
  const [pa, pg, ca, cg] = [both('a và t|a \\+ t|a và loại t') ?? pct('a|t|adenine|timin|thymine'), both('g và c|g \\+ c|g và loại c') ?? pct('g|c|guanine|cytosine'), cnt('a|t|adenine|timin|thymine'), cnt('g|c|guanine|cytosine')];
  // hai thanh trượt mang đúng hai điều đề cho; điều đề bắt tính (tổng số, phần của A) không được nằm sẵn trên thanh
  const size = turns !== undefined ? 'C' : L !== undefined ? 'L' : total !== undefined ? 'N' : undefined;
  const part = pa !== undefined ? 'pa' : pg !== undefined ? 'pg' : ca !== undefined ? 'A' : cg !== undefined ? 'G' : undefined;
  const by = size ? [size, part ?? 'pa'] : ca !== undefined && cg !== undefined ? ['A', 'G'] : ['N', part ?? 'pa'];
  const NN = total ?? (ca !== undefined && cg !== undefined ? 2 * (ca + cg) : 3000);
  // đề cho đủ để suy ra mà không có thanh tương ứng: đặt thử, kéo tới khi ô số đo khớp số đề cho
  const goal = H !== undefined && (!size || !part) ? `số liên kết hydrogen bằng ${H}` : !size && by[0] === 'N' && pa !== undefined && ca !== undefined ? `số A bằng ${ca}` : !size && by[0] === 'N' && pg !== undefined && cg !== undefined ? `số G bằng ${cg}` : '';
  const mut = has(p, /dot bien|thay the|\bmat (?:mot|1) cap|\bthem (?:mot|1) cap/) ? mutation(s) : 'none';
  if (NN < 100 || !Number.isFinite(NN) || (!size && !(ca !== undefined && cg !== undefined) && !goal)) return null;
  if (!part && !goal && mut === 'none' && L === undefined && !has(p, /chieu dai|chu ki xoan/)) return null;
  if ([ca, cg].some((v) => v !== undefined && size && v > NN / 2) || [pa, pg].some((v) => v !== undefined && v > 50)) return null;
  const known = [...(turns !== undefined ? ['C'] : []), ...(L !== undefined ? ['L'] : []), ...(ca !== undefined ? ['A'] : []), ...(cg !== undefined ? ['G'] : []), ...(H !== undefined ? ['H'] : [])];
  const r = fig({kind: 'dna', num: {N: Math.round(NN), ...(turns !== undefined ? {C: turns} : {}), ...(L !== undefined ? {L} : {}), ...(pa !== undefined ? {pa} : {}), ...(pg !== undefined ? {pg} : {}), ...(ca !== undefined ? {A: ca} : {}), ...(cg !== undefined ? {G: cg} : {})}, by, known, mut}, used(p, L !== undefined ? L / unit : undefined, pairs, turns, total, H, pa, pg, ...[pa, pg].map((v) => v && 2 * v), ca, cg, 1));
  return goal ? asked(r, `Kéo thanh tới khi ${goal} như đề. Lúc ấy các loại nucleotide liên hệ với nhau thế nào?`, `Đề cho gián tiếp nên thanh đang đặt thử: kéo tới khi ${goal}.`)
    : !part ? {...r, tell: 'Đề chưa cho số nucleotide từng loại nên phần của A đang đặt thử.'} : r;
}
/** loại đột biến một cặp trong lời đề */
function mutation(s: string): string {
  const pair = (x?: string) => (!x ? undefined : /[at]/.test(x[0]) ? 'A' : 'G');
  const PAIR = '(?:cặp )?(?:nucleotide |nuclêôtit |nucleotit |nu )?(?:loại )?([atgcx])\\s*[-–=/]\\s*([atgcx])(?!\\p{L})';
  const sub = new RegExp(`thay (?:thế )?(?:một |1 )?${PAIR}[^.;]{0,20}?(?:bằng|thành|bởi)[^.;]{0,12}?${PAIR}`, 'u').exec(s);
  if (sub) return pair(sub[1]) === pair(sub[3]) ? 'AT' : pair(sub[1]) === 'A' ? 'AG' : 'GA';
  const one = new RegExp(`(mất|thêm) (?:đi )?(?:một |1 )?${PAIR}`, 'u').exec(s);
  return one ? `${one[1] === 'mất' ? '-' : '+'}${pair(one[2])}` : 'none';
}

function doubling2(p: Problem): Reading | null {
  const cell = has(p, /nguyen phan/);
  if (!cell && !(has(p, /\bdna\b|\badn\b|\bgene?\b/) && has(p, /nhan doi|tai ban|tu sao/))) return null;
  const k = numAt(p, '(?:nguyen phan|nhan doi|tai ban|tu sao)(?: lien tiep)?[^.;\\d]{0,20}# lan') ?? numAt(p, '# lan (?:lien tiep )?(?:nguyen phan|nhan doi|tai ban|tu sao)') ?? numAt(p, '(?:sau|qua) # (?:lan|the he)');
  // số lần là điều đề hỏi thì để thanh ở mức thử
  const seek = /(?:tao ra|tao thanh|thu duoc|duoc|co|ra)(?: tong so| tat ca)? #? ?(\d+) (?:te bao|phan tu|gene?)/.exec(p.t)?.[1];
  const asks = k === undefined && has(p, /(?:may|bao nhieu|tinh|tim|xac dinh)[^.;?]{0,16}(?:so )?lan (?:nguyen phan|nhan doi|tai ban)|(?:nguyen phan|nhan doi|tai ban)[^.;?]{0,12}(?:may|bao nhieu) lan/);
  if (k === undefined && !asks) return null;
  const c = /2n\s*=\s*(\d+)/.exec(p.s)?.[1];
  const m0 = numAt(p, '# (?:te bao|phan tu (?:dna|adn)|gene?\\b)(?! con)');
  const m = asks && m0 === Number(seek) ? undefined : m0;
  const iso = /n\s?1?5|¹⁵n|15n/.test(p.s) && !cell ? 'N15' : undefined;
  if (k !== undefined && (k < 1 || k > 12)) return null;
  const r = fig({kind: 'double', num: {k: k ?? 2, ...(c ? {c: Number(c)} : {}), ...(m && m > 1 ? {m} : {})}, ...(cell ? {what: 'cell'} : {}), ...(iso ? {iso} : {}), ...(asks ? {seek: true} : {})}, used(p, k, c ? Number(c) : undefined, m, 14, 15, asks && seek ? Number(seek) : undefined));
  return asks ? asked(r, 'Kéo số lần tới khi số lượng của mô hình khớp đề. Mỗi lần thêm thì số lượng đổi thế nào?', 'Số lần là điều đề hỏi nên thanh số lần chỉ đang đặt thử.') : r;
}

function nondis(p: Problem): Reading | null {
  // đề chỉ nêu người con mang hội chứng rồi hỏi cơ chế: bày cặp ấy ra, sai ở đâu thì học sinh thử
  const ill = /klinefelter|\bxxy\b|turner|\bdown\b|\bxyy\b|ba nhiem sac the 21/.exec(p.t)?.[0];
  if (ill && !has(p, /khong phan li/) && has(p, /co che|giai thich|vi sao|tai sao|giam phan|giao tu|\bdo dau\b/)) {
    const [pair, who] = ill === 'xyy' ? ['XY', 'bố'] : ill === 'down' || /21/.test(ill) ? ['21', 'mẹ'] : ['XX', 'mẹ'];
    return asked(fig({kind: 'nondis', pair, who, fail: ill === 'xyy' ? 'I' : 'none'}), 'Đổi thẻ chỗ sai sót tới khi có hợp tử giống người con trong đề. Còn cách nào khác cũng cho người con ấy không?', 'Đề hỏi cơ chế nên thẻ mới chỉ là một cách thử: đổi thẻ tới khi có hợp tử giống đề.');
  }
  if (!has(p, /khong phan li/) || !has(p, /giam phan|giao tu/) || has(p, /nguyen phan/)) return null;
  const pair = has(p, /\bxxy\b|gioi tinh|\bxy\b/) ? (has(p, /\bbo\b|\bnam\b|sinh tinh|\bcha\b|\bxy\b/) && !has(p, /(?:me|nguoi nu|sinh trung)[^.;]{0,50}khong phan li/) ? 'XY' : 'XX') : /cap (?:nst |nhiem sac the )?(?:tuong dong )?(?:so )?(\d+)/.exec(p.t)?.[1] ?? '21';
  const who = pair === 'XY' ? 'bố' : /(?:bo|cha|sinh tinh|\bnam\b)[^.;,]{0,60}khong phan li/.test(p.t) ? 'bố' : 'mẹ';
  const said = /khong phan li[^.;]{0,30}?giam phan (ii|i|1|2)\b|giam phan (ii|i|1|2)\b[^.;,]{0,30}?khong phan li/.exec(p.t);
  const phase = said?.[1] ?? said?.[2];
  const n2 = /2n\s*=\s*(\d+)/.exec(p.s)?.[1];
  const r = fig({kind: 'nondis', num: {...(n2 ? {n2: Number(n2)} : {})}, pair, who, fail: !phase || /^(?:i|1)$/.test(phase) ? 'I' : 'II'}, used(p, Number(pair), n2 ? Number(n2) : undefined));
  return phase ? r : {...r, tell: 'Đề không nói sai sót ở lần giảm phân nào nên thẻ đang đặt thử ở giảm phân I.'};
}
/** 2n = 24, hỏi số nhiễm sắc thể của thể một, thể ba, đa bội */
function aneuploid(p: Problem): Reading | null {
  if (!has(p, /the mot|the ba|the khong|tam boi|tu boi|lech boi|da boi|the (?:mot|ba) nhiem/) || !has(p, /2n ?= ?\d+|so (?:luong )?(?:nst|nhiem sac the)|bo (?:nst|nhiem sac the)/)) return null;
  const k = has(p, /the ba\b/) ? 'tri' : has(p, /the mot\b/) ? 'mono' : has(p, /tam boi/) ? 'tri3' : 'tetra';
  const n2 = /2n\s*=\s*(\d+)/.exec(p.s)?.[1];
  const r = preset('BIO_CHROMOSOME', {k}, used(p, n2 ? Number(n2) : undefined), 2);
  return r && {...r, tell: `Mô hình vẽ bộ nhiễm sắc thể nhỏ cho dễ đếm${n2 ? `, đề cho 2n = ${n2}` : ''}. Đổi thẻ để so thể một, thể ba, tam bội, tứ bội.`};
}

/** bố mẹ cùng kiểu hình sinh con khác: "bố mắt nâu, mẹ mắt nâu sinh con mắt xanh" */
function hiddenKid(p: Problem): Reading | null {
  const m = new RegExp(`(?:bố|cha)(?: và|,)?(?: mẹ)? (?:đều )?(?:có |bị )?(mắt|tóc|da) (${VALUE}|thẳng|xoăn|quăn)[^.;]{0,30}?(?:mẹ (?:cũng )?(?:có )?\\1 \\2)?[^.;]{0,20}?sinh[^.;]{0,24}\\1 (${VALUE}|thẳng|xoăn|quăn)`, 'u').exec(p.s);
  const q = saidPair(p);
  const like = q && new RegExp(`(?:bố mẹ|vợ chồng|bố và mẹ)(?: đều| cùng)? ${q.d}[^.;]{0,20} sinh[^.;]{0,24}${q.r}`, 'u').test(p.s) ? {...q, noun: 'người'} : null;
  const trait = m && m[2] !== m[3] ? {noun: m[1], d: m[2], r: m[3]} : like;
  if (!trait) return null;
  // hỏi vì sao, hỏi kiểu gene: bố mẹ dị hợp chính là câu trả lời, nên đặt thử hai thẻ đồng hợp
  const why = has(p, /vi sao|tai sao|giai thich|kieu (?:gene|gen)/);
  const r = fig({kind: 'cross', genes: 1, letters: ['A', 'B', 'D'], pick: why ? {p1: 'AA', p2: 'AA'} : {p1: 'Aa', p2: 'Aa'}, traits: [trait]});
  return why ? asked(r, 'Với hai thẻ đang đặt, đời con có đứa nào giống trong đề không? Nếu không, bố mẹ phải mang thêm allele nào?', 'Hai thẻ kiểu gene mới chỉ là một cách thử: đổi thẻ tới khi có người con như đề.') : r;
}
/** một cặp vợ chồng cùng dị hợp, hỏi một lần sinh: "bố mẹ đều dị hợp, xác suất sinh con bị bạch tạng" */
function couple(p: Problem): Reading | null {
  if (!has(p, /bo me|vo chong|bo va me/) || !has(p, /sinh/) || has(p, /ong ba|\bong\b|chi gai|em trai|anh trai|em gai|nhiem sac the|\bnst\b|nhom mau/)) return null;
  const both = has(p, /(?:deu|cung) (?:co kieu (?:gene|gen) )?(?:la )?(?:di hop|mang (?:gene|gen|allele|alen)(?! troi))/) || genosOf(p.raw).filter((q) => q.g.length === 1 && q.g[0] === 'Aa').length > 0 && has(p, /\bdeu\b|\bcung\b/);
  const ill = /(bạch tạng|câm điếc|phenylketo niệu|galactose huyết|xơ nang|máu khó đông|điếc bẩm sinh|hồng cầu hình liềm)/.exec(p.s)?.[1] ?? (has(p, /benh/) ? 'bệnh' : '');
  if (!both || !ill) return null;
  const top = has(p, /(?:benh|(?:gene|gen|allele|alen))[^.;,]{0,20}\btroi\b/) && !has(p, /binh thuong (?:la )?troi|\blan\b/);
  const sick = ill === 'bệnh' ? 'mắc bệnh' : `bị ${ill}`;
  return fig({kind: 'cross', genes: 1, letters: ['A', 'B', 'D'], pick: {p1: 'Aa', p2: 'Aa'}, traits: [{noun: 'người', d: top ? sick : 'bình thường', r: top ? 'bình thường' : sick}]});
}
/** hai tính trạng luôn đi đôi: tự thụ hoặc lai phân tích chỉ cho hai lớp trội trội, lặn lặn */
function always2(p: Problem): Reading | null {
  const traits = traitsOf(p);
  if (traits.length < 2 || !has(p, CROSS_WORDS)) return null;
  const vals = [[traits[0].d, traits[1].d], [traits[0].r, traits[1].r], [traits[0].d, traits[1].r], [traits[0].r, traits[1].d]];
  const seen = countsOf(p, vals);
  if (seen.length !== 2 || !seen.every((q) => q.v === vals[0] || q.v === vals[1])) return null;
  const test = has(p, /lai phan tich|dong hop (?:tu )?lan/);
  const r = fig({kind: 'linkage', num: {f: 30}, p1: 'AB/ab', p2: test ? 'ab/ab' : 'AB/ab', letters: ['A', 'B'], sex: ['cái', 'đực'], side: 'both', never: '', fly: false, counts: seen.map((q) => `${String(q.n).replace('.', ',')} ${q.v.join(' ')}`), traits: traits.slice(0, 2)}, usedOf(p, seen));
  return asked(r, 'Kéo tần số hoán vị tới khi đời con của mô hình chỉ còn đúng những lớp như đề. Lúc ấy hai gene đi với nhau thế nào?', 'Thanh tần số hoán vị chỉ đang đặt thử: kéo tới khi đời con của mô hình khớp đề.');
}

export const geneMore = (p: Problem): Reading | null => poly(p) ?? nondis(p) ?? aneuploid(p) ?? polygene(p) ?? pool(p) ?? kids(p) ?? couple(p) ?? gametes(p) ?? manyPairs(p) ?? always2(p) ?? hiddenKid(p) ?? doubling2(p) ?? dna(p);
