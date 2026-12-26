/** Đề Sinh → mô hình: phép lai, phả hệ, chuỗi và lưới thức ăn, quần thể, và các bài có sẵn theo chủ đề. */
import {levelsOf, type Link} from '../drawn/foodWeb';
import type {Fig} from '../drawn/mech';
import type {Person} from '../drawn/chembio';
import {routeLocally} from '../localRouter';
import {logistic} from '../drawn/sceneOptics';
import {drawn, preset, type Reading} from './index';
import {traitsOf} from './traits';
import type {Num, Problem} from './text';

const has = (p: Problem, re: RegExp) => re.test(p.t);

// ------------------------------------------------------------------ phả hệ
const COUNT: Record<string, number> = {mot: 1, hai: 2, ba: 3, bon: 4, '1': 1, '2': 2, '3': 3, '4': 4};
/** true: bệnh; false: lành; undefined: đề không nói */
const state = (seg: string): boolean | undefined => (/binh thuong|khong (?:bi|mac)|khoe manh/.test(seg) ? false : /\b(?:bi|mac) /.test(seg) ? true : undefined);
function pedigree(p: Problem): Reading | null {
  const t = p.t.replace(/(?:nguoi )?con dau (?:long )?/g, 'con ');
  const family = /pha he|gia dinh|\bbo me\b|cap vo chong|\bvo chong\b|ong (?:noi|ngoai)|ba (?:noi|ngoai)|\bbo\b.{0,60}\bme\b/.test(t);
  if (!family || !/\bbenh\b|bach tang|mu mau|mau kho dong|diec|cam|pha he|\btat\b/.test(t)) return null;
  const re = /(?:\b(mot|hai|ba|bon|[1-4]) (?:nguoi |dua )?)?\b(?:(?:nguoi |dua )?con (trai|gai))/g;
  const kids: {male: boolean; sick: boolean}[] = [];
  for (let m = re.exec(t); m; m = re.exec(t)) {
    // "bà nội có con trai": lời hỏi về đứa con sẽ sinh không phải người trong nhà
    if (/(?:sinh|xac suat|kha nang)[^,.;]{0,30}$/.test(t.slice(0, m.index)) && /xac suat|kha nang/.test(t.slice(Math.max(0, m.index - 45), m.index))) continue;
    const seg = t.slice(m.index, m.index + 80).slice(m[0].length).split(/[,.;]|\bva\b|\bcon (?:trai|gai)\b/)[0];
    for (let k = 0; k < (COUNT[m[1]] ?? 1); k++) kids.push({male: m[2] === 'trai', sick: state(seg) ?? false});
  }
  if (!kids.length || (!/pha he|sinh|co /.test(t))) return null;
  const both = /(?:bo me|vo chong|ca hai)[^,.;]{0,30}/.exec(t)?.[0] ?? '';
  const one = (re2: RegExp) => {
    const m = re2.exec(t);
    return m ? state(t.slice(m.index, m.index + 45).split(/[,.;]|\bva\b|\bsinh\b|\blay\b/)[0]) : undefined;
  };
  const sickBoth = state(both);
  const dad = one(/(?<!ong noi |ong ngoai )\b(?:bo|cha|nguoi chong|chong)\b(?! me)/) ?? sickBoth ?? false;
  const mom = one(/(?<!\bbo )\b(?:me|nguoi vo|vo)\b(?! chong)/) ?? sickBoth ?? false;
  const people: Person[] = [];
  const pairs: [number, number][] = [];
  const add = (x: number, y: number, male: boolean, sick: boolean, parents?: [number, number]) => {
    people.push({x, y, male, sick, name: '', ...(parents ? {dad: parents[0], mom: parents[1]} : {})});
    return people.length - 1;
  };
  const grand = (side: 'noi' | 'ngoai', x: number): [number, number] | undefined => {
    if (!new RegExp(`\\b(?:ong|ba) ${side}\\b`).test(t)) return undefined;
    const a = add(x - 45, 0, true, one(new RegExp(`\\bong ${side}\\b`)) ?? false);
    const b = add(x + 45, 0, false, one(new RegExp(`\\bba ${side}\\b`)) ?? false);
    pairs.push([a, b]);
    return [a, b];
  };
  const [gDad, gMom] = [grand('noi', 0), grand('ngoai', 220)];
  const y = gDad || gMom ? 100 : 0;
  const father = add(gDad ? 45 : 60, y, true, dad, gDad);
  const mother = add(gMom ? 175 : 160, y, false, mom, gMom);
  pairs.push([father, mother]);
  const mid = (people[father].x + people[mother].x) / 2;
  kids.forEach((k, i) => add(mid + (i - (kids.length - 1) / 2) * 80, y + 100, k.male, k.sick, [father, mother]));
  const roman = ['I', 'II', 'III'];
  const count: Record<number, number> = {};
  people.forEach((q) => (q.name = `${roman[q.y / 100]}.${(count[q.y] = (count[q.y] ?? 0) + 1)}`));
  return drawn({kind: 'pedigree', num: {}, people, pairs} as unknown as Fig, new Set());
}

// ------------------------------------------------------------------ phép lai
const cross = (fig: Record<string, unknown>, sure = 2): Reading => drawn({kind: 'cross', num: {}, genes: 1, letters: ['A', 'B', 'D'], ...fig} as unknown as Fig, new Set(), sure);

function abo(p: Problem): Reading | null {
  if (!has(p, /nhom mau|\bi ?a ?i\b/)) return null;
  const said = [...p.raw.matchAll(/(?:nhóm máu|máu)\s+(AB|A|B|O)(?![\p{L}])/giu)].map((m) => ({g: m[1].toUpperCase(), at: m.index!, before: p.t.slice(Math.max(0, m.index! - 45), m.index), after: p.t.slice(m.index!, m.index! + 30)}));
  if (!said.length) return null;
  const kids = said.filter((q) => /(?:\bcon|sinh|dua)(?![^,.;]*\b(?:me|bo|cha|vo|chong)\b)[^,.;]*$/.test(q.before));
  const folks = said.filter((q) => !kids.includes(q));
  const mom = folks.find((q) => /(?:\bme|\bvo|phu nu)[^,.;]*$/.test(q.before));
  const dad = folks.find((q) => /(?:\bbo\b|\bcha|chong|dan ong)[^,.;]*$/.test(q.before) && q !== mom);
  const two = [mom ?? folks.find((q) => q !== dad), dad ?? folks.find((q) => q !== mom && q !== folks[0])];
  if (!two[0] || !two[1]) return null;
  const child = kids.map((q) => q.g);
  const geno = (q: {g: string; after: string; before: string}) => {
    if (q.g === 'O') return 'ii';
    if (q.g === 'AB') return 'PQ';
    const x = q.g === 'A' ? 'P' : 'Q';
    const pure = /dong hop|thuan chung/.test(q.after + q.before.slice(-20)) && !child.includes('O');
    // đề không nói thuần chủng thì để dị hợp: đúng cả khi con nhóm O
    return pure ? x + x : `${x}i`;
  };
  return cross({mode: 'abo', pick: {p1: geno(two[0]), p2: geno(two[1])}});
}

function sexLinked(p: Problem): Reading | null {
  if (!has(p, /mu mau|mau kho dong|mat trang|nhiem sac the(?: gioi tinh)? x\b|\bnst(?: gioi tinh)? x\b|lien ket (?:voi )?gioi tinh|gioi tinh x\b|\bx ?a ?x ?a\b/)) return null;
  const raw = /(X\s?[Aa]\s?X\s?[Aa]|X\s?[Aa]\s?Y)\s*(?:x|×|lai với)\s*(X\s?[Aa]\s?X\s?[Aa]|X\s?[Aa]\s?Y)/.exec(p.raw);
  if (raw) {
    const g = (s: string) => [...s.replace(/[X\s]/g, '')].map((c) => (c === 'Y' ? 'Y' : c === 'A' ? 'M' : 'm')).join('');
    const [a, b] = [g(raw[1]), g(raw[2])];
    return cross(a.includes('Y') ? {mode: 'x', pick: {p1: b, p2: a}} : {mode: 'x', pick: {p1: a, p2: b}});
  }
  // "có bố bị bệnh": người ấy mang allele lặn, còn "bố" đó không phải người trong phép lai
  let t = p.t;
  let momCarrier = false;
  t = t.replace(/\b(?:co |nhan )(?:nguoi )?(?:bo|cha)(?: (?:de|ruot))? (?:bi|mac)[^,.;]*?(?= lay| ket hon|[,.;]|$)/g, () => ((momCarrier = true), ''));
  const marks = /\b(me|vo|ruoi cai|phu nu|con cai|bo(?! sung| me)|cha|chong|ruoi duc|dan ong|con duc)\b/g;
  const parts = [...t.matchAll(marks)];
  const segment = (female: boolean) => {
    const i = parts.findIndex((m) => /^(me|vo|ruoi cai|phu nu|con cai)$/.test(m[1]) === female);
    if (i < 0) return '';
    return t.slice(parts[i].index!, parts[i + 1]?.index ?? t.length).split(/\bsinh\b|[.?]|\btinh\b|xac suat|\bdoi con\b/)[0];
  };
  const human = has(p, /ruoi/) ? {} : {sick: /kho dong/.test(p.t) ? 'máu khó đông' : /mu mau/.test(p.t) ? 'mù màu' : 'mắc bệnh'};
  const fem = segment(true);
  const male = segment(false);
  const sickSon = /(?:sinh|co)[^.;]{0,40}con trai[^,.;]{0,20}(?:bi|mac|mu mau|mau kho dong|mat trang)/.test(t) && !/xac suat|kha nang/.test(t);
  const fly = /ruoi/.test(t);
  const bad = fly ? /mat trang/ : /\bbi\b|mac benh|mu mau|mau kho dong/;
  const isBad = (s: string) => !/binh thuong|khong (?:bi|mac)|mat do/.test(s) && bad.test(s);
  const p1 = /dong hop troi|khong mang (?:gene|gen|allele|alen)/.test(fem) ? 'MM' : /di hop|mang (?:gene|gen|allele|alen)/.test(fem) || momCarrier ? 'Mm' : isBad(fem) || /dong hop lan/.test(fem) ? 'mm' : sickSon || !fem || /mat do/.test(fem) && /thuan chung/.test(fem) === false ? 'Mm' : 'MM';
  const p2 = isBad(male) ? 'mY' : 'MY';
  return cross({mode: 'x', pick: {p1, p2}, ...human}, fem || male || momCarrier ? 2 : 1);
}

const TOKEN = /(?<![\p{L}\d])((?:[A-H][a-h]|([A-H])\2|([a-h])\3){1,3})(?![\p{L}\d])/gu;
/** kiểu gene viết trong đề → chữ chuẩn A, B, D và chữ cái người viết */
function genotype(s: string): {g: string; letters: string[]} | null {
  if (s.length % 2 || s.length > 6) return null;
  let g = '';
  const letters: string[] = [];
  for (let i = 0; i < s.length; i += 2) {
    const [a, b] = [s[i], s[i + 1]];
    if (a.toUpperCase() !== b.toUpperCase()) return null;
    const std = 'ABD'[i / 2];
    letters.push(a.toUpperCase());
    g += a !== b ? std + std.toLowerCase() : a === a.toUpperCase() ? std + std : std.toLowerCase().repeat(2);
  }
  return {g, letters};
}
const hom = (n: number, up: boolean) => [...'ABD'.slice(0, n)].map((c) => (up ? c + c : c.toLowerCase().repeat(2))).join('');
const het = (n: number) => [...'ABD'.slice(0, n)].map((c) => c + c.toLowerCase()).join('');

/** "0,2 AA : 0,6 Aa : 0,2 aa" là cấu trúc quần thể, không phải phép lai */
const SHARE = /\d\s*%?\s*AA[^.]{0,12}\d\s*%?\s*Aa/;
function mendel(p: Problem): Reading | null {
  const tokens = [...p.raw.matchAll(TOKEN)].map((m) => genotype(m[1])).filter((q): q is {g: string; letters: string[]} => !!q);
  const lai = has(p, /\blai\b|giao phan|giao phoi|tu thu phan|phep lai|\bp ?:/);
  const half = has(p, /troi khong hoan toan|hoa hong|hoa phan hong/);
  const topic = lai || has(p, /kieu (?:gene|gen|hinh)|doi con|di hop|thuan chung/);
  if (!topic) return null;
  // nhiễm sắc thể liên kết, hoán vị: mô hình Punnett độc lập không đúng
  if (has(p, /lien ket gen|hoan vi gen/) || SHARE.test(p.raw)) return null;
  const again = has(p, /\bf1\b[^.]{0,40}(?:tu thu|giao phan|giao phoi|lai voi nhau)|\bf2\b/);
  const test = has(p, /lai phan tich|dong hop lan/);
  // gene mô tả bằng lời "allele a quy định hoa trắng": bỏ khỏi danh sách kiểu gene (một chữ)
  const pairs = tokens.filter((q) => q.g.length >= 2);
  const traits = traitsOf(p);
  const own = traits.length ? {traits} : {};
  if (pairs.length) {
    const [a, b] = [pairs[0], pairs[1]];
    const n = a.g.length / 2;
    if (b && b.g.length !== a.g.length) return null;
    const p2 = b?.g ?? (has(p, /tu thu|voi nhau/) ? a.g : test ? hom(n, false) : has(p, /thuan chung/) ? hom(n, true) : null);
    if (!p2) return null;
    return cross({genes: n, letters: a.letters.concat(['A', 'B', 'D'].slice(n)), pick: {p1: a.g, p2}, ...own, ...(half ? {half: true} : {})});
  }
  if (!lai && !has(p, /doi con|\bf1\b|\bf2\b/)) return null;
  const three = has(p, /(?:ba|3) cap (?:gene|gen|tinh trang|allele|alen)|(?:ba|3) tinh trang/);
  const twoK = has(p, /(?:hai|2) cap (?:gene|gen|tinh trang|allele|alen)|(?:hai|2) tinh trang/) || (has(p, /(?:vang|xanh)/) && has(p, /(?:tron|nhan)/)) || traits.length === 2;
  const genes = three ? 3 : twoK ? 2 : 1;
  const basic = has(p, /dau ha lan|hoa|hat|qua|than|cay|cap tinh trang|cap (?:gene|gen)|troi|di hop|thuan chung/);
  if (!basic) return null;
  // chữ lặn: theo đề ("allele a quy định hoa trắng"), không có thì theo đậu Hà Lan
  const said = /(?:allele|alen|gene|gen) a (?:quy dinh )?(?:tinh trang )?(?:hoa |hat |than |qua |long |mau |cay |mat )?([a-z]+)/.exec(p.t)?.[1];
  const rec = new RegExp(`\\b(?:${said ? `${said}|` : ''}thap|trang|xanh|nhan|lan)\\b`);
  const clauses = p.t.split(/\b(?:lai voi|giao phan voi|giao phoi voi|thu phan cho)\b/);
  const parent = (s: string, fallback: 'AA' | 'het'): string => (/di hop/.test(s) ? het(genes)
    : /dong hop lan/.test(s) ? hom(genes, false)
      : rec.test(s) && !/di hop/.test(s) && !(genes > 1 && /vang|tron|cao/.test(s)) ? hom(genes, false)
        : /thuan chung|dong hop/.test(s) ? hom(genes, true) : fallback === 'AA' ? hom(genes, true) : het(genes));
  // đề gọi tên tính trạng của từng bên bố mẹ ("cây thân cao, hoa trắng lai với cây thân thấp, hoa đỏ")
  const sides = p.s.replace(/^[\s\S]*[.;](?=[^.;]*(?:lai|giao phấn|giao phối|thụ phấn) (?:với|cho))/, '').split(/(?:lai|giao phấn|giao phối|thụ phấn) (?:với|cho)(?! nhau)/);
  const word = (s: string, v?: string) => !!v && new RegExp(`(?<!\\p{L})${v}(?!\\p{L})`, 'u').test(s);
  const byTrait = (full: string): string | null => {
    const s = full.split(/[.;?]|(?:thu được|đời con|xác định|tính|sinh ra)/)[0];
    let g = '';
    for (const [k, q] of traits.slice(0, genes).entries()) {
      const [A, a] = ['ABD'[k], 'abd'[k]];
      if (word(s, q.h)) g += A + a;
      else if (word(s, q.r)) g += a + a;
      else if (word(s, q.d)) g += A + (/thuần chủng|đồng hợp/.test(full) ? A : a);
      else return null;
    }
    return g;
  };
  const named = traits.length === genes && sides.length === 2 && !again && !test && !has(p, /\b(?:toan (?:cay|hat|hoa|than|qua)|dong loat)\b|100 ?%/) ? [byTrait(sides[0].split('cho ').pop()!), byTrait(sides[1])] : [];
  let p1: string;
  let p2: string;
  if (named[0] && named[1]) [p1, p2] = named as [string, string];
  else if (has(p, /(?:hai|2) cap (?:gene|gen)? ?(?:voi nhau)?|di hop .{0,30}voi nhau|tu thu/) && has(p, /di hop|\bf1\b/) && !test) p1 = p2 = het(genes);
  else if (again && has(p, /thuan chung|\bf1\b/)) p1 = p2 = het(genes);
  else if (has(p, /thuan chung/) && clauses.length > 1 && (has(p, /thuan chung.{0,60}tuong phan|tuong phan/) || rec.test(clauses[1]) || rec.test(clauses[0]))) {
    [p1, p2] = [hom(genes, true), hom(genes, false)];
  } else if (test) [p1, p2] = [clauses.length > 1 ? parent(clauses[0], 'het') : het(genes), hom(genes, false)];
  else if (clauses.length > 1 && !has(p, /\b(?:toan (?:cay|hat|hoa|than|qua)|dong loat)\b|100 ?%/)) [p1, p2] = [parent(clauses[0], 'het'), parent(clauses[1], 'het')];
  else if (has(p, /di hop|voi nhau|tu thu/)) p1 = p2 = het(genes);
  else if (has(p, /thuan chung.{0,60}tuong phan|tuong phan/)) [p1, p2] = [hom(genes, true), hom(genes, false)];
  else if (half && has(p, /hoa do.{0,30}hoa trang|hoa trang.{0,30}hoa do/)) [p1, p2] = ['AA', 'aa'];
  else if (has(p, /\b(?:toan (?:cay|hat|hoa|than|qua)|dong loat)\b|100 ?%/)) [p1, p2] = [hom(genes, true), hom(genes, false)];
  else return null;
  return cross({genes, pick: {p1, p2}, ...own, ...(half && genes === 1 ? {half: true} : {})}, has(p, /\blai\b|giao phan|tu thu/) ? 2 : 1);
}

// ------------------------------------------------------------------ chuỗi, lưới thức ăn
const SPECIES = 'cỏ|gián|thằn lằn|chuột đồng|chuột chũi|muỗi|ruồi|bướm|ong|kiến|mối|ốc|cua|lươn|cò|vịt|ngỗng|chồn|sóc|khỉ|gấu|linh miêu|trâu|cừu|lợn|kì nhông|tắc kè|cá rô|cá trê|cá chép|cá lóc|cá quả|rong|bèo|quả|hạt|ngao|sò|mực|hải cẩu|cá voi|chim cánh cụt|nhím|dơi|chim cắt|chim ưng|bọ ngựa|bọ cánh cứng|sâu đục thân|chim gõ kiến|chim ăn hạt|chim ăn thịt|cây gỗ lớn|cây bụi|cây cỏ|động vật ăn rễ cây|côn trùng|nòng nọc|bọ xít|diều|lúa|ngô|rau|tảo|thực vật phù du|cây xanh|thực vật|lá cây|châu chấu|cào cào|sâu ăn lá|sâu|thỏ|chuột|dê|nai|hươu|bò|ngựa vằn|linh dương|rệp|bọ rùa|động vật phù du|giáp xác|tôm|cá nhỏ|cá lớn|cá mập|cá|chim sâu|chim ăn sâu|chim|ếch|nhái|nhện|gà|cáo|mèo|rắn|chó sói|sói|cú|đại bàng|diều hâu|hổ|báo|sư tử|người|vi khuẩn|vi sinh vật|nấm|giun đất';
export const SP = new RegExp(`(?<![\\p{L}])(?:${SPECIES.split('|').sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`, 'giu');
function food(p: Problem): Reading | null {
  if (!has(p, /thuc an|chuoi|luoi|an thit|\ban\b|->|→/)) return null;
  const text = p.s.replace(/thức ăn/g, 'thức_ăn').replace(/->/g, '→');
  const names: string[] = [];
  const at = (n: string) => {
    const k = names.indexOf(n);
    return k >= 0 ? k : names.push(n) - 1;
  };
  const links: Link[] = [];
  const link = (from: string[], to: string[]) => from.forEach((a) => to.forEach((b) => {
    const [x, y] = [at(a), at(b)];
    if (x !== y && !links.some((l) => l[0] === x && l[1] === y)) links.push([x, y]);
  }));
  const found = (s: string) => [...s.matchAll(SP)].map((m) => m[0].toLowerCase());
  for (const sentence of text.split(/[.?!;]/)) {
    if (sentence.includes('→')) {
      for (const chain of sentence.split(/,(?=[^,]*→)/)) {
        const hops = chain.split('→').map((s, i, a) => (i === 0 ? found(s).slice(-1) : i === a.length - 1 ? found(s).slice(0, 1) : found(s)));
        hops.slice(1).forEach((h, i) => link(hops[i], h));
      }
      continue;
    }
    // "A, B là thức ăn của C, D": sau mỗi quan hệ, phần trước dấu phẩy đầu là vị ngữ, phần sau là chủ ngữ kế
    const re = /(là thức_ăn (?:của|cho)|bị(?= [^,]*? ăn)|(?<![\p{L}_])ăn(?! lá| sâu| thịt))/gu;
    const bits = sentence.split(re);
    let subject = found(bits[0]);
    for (let i = 1; i < bits.length; i += 2) {
      const rel = bits[i];
      let rest = bits[i + 1] ?? '';
      let next: string[] = [];
      if (i + 2 < bits.length) {
        const cut = rest.lastIndexOf(',');
        if (cut >= 0) [rest, next] = [rest.slice(0, cut), found(rest.slice(cut))];
      }
      const object = found(rest);
      if (rel.startsWith('là')) link(subject, object);
      else if (rel === 'ăn') link(object, subject);
      else if (rel === 'bị') {
        // "A bị B ăn": B nằm giữa "bị" và "ăn"
        link(subject, object);
        i += 2;
        next = found((bits[i + 1] ?? '').split(',').slice(1).join(','));
      }
      subject = next;
    }
  }
  let listed = false;
  if (!links.length && has(p, /chuoi thuc an/)) {
    const m = /(?:gồm|như sau|sau|có|:)\s*:?([^.?!]*)/u.exec(text);
    const list = found(m?.[1] ?? '');
    if (list.length >= 3) {
      list.slice(1).forEach((b, i) => link([list[i]], [b]));
      listed = true;
    }
  }
  if (names.length < 3 || names.length > 14 || links.length < names.length - 1) return null;
  const lv = levelsOf(names.length, links);
  if (!lv) return null;
  const single = links.length === names.length - 1 && names.every((_, i) => links.filter((l) => l[0] === i).length <= 1 && links.filter((l) => l[1] === i).length <= 1);
  const sure = listed || has(p, /chuoi|luoi|thuc an/) ? 2 : 1;
  if (single && names.length <= 6) {
    const order = names.map((_, i) => i).sort((a, b) => lv[a][1] - lv[b][1]);
    return drawn({kind: 'chain', num: {}, names: order.map((i) => names[i])} as unknown as Fig, new Set(), sure);
  }
  const rows = names.map((_, i) => lv[i][1]);
  const xy = names.map((_, i): [number, number] => {
    const same = rows.flatMap((r, j) => (r === rows[i] ? [j] : []));
    return [Math.round((same.indexOf(i) - (same.length - 1) / 2) * 160 + rows[i] * 20), (Math.max(...rows) - rows[i]) * 120];
  });
  return drawn({kind: 'web', num: {}, names, xy, links} as unknown as Fig, new Set(), sure);
}

// ------------------------------------------------------------------ quần thể
/** "cứ 20 phút phân chia một lần", ban đầu N₀ tế bào: tăng gấp đôi mỗi thế hệ */
function doubling(p: Problem): Reading | null {
  if (!has(p, /vi khuan|te bao|vi sinh vat|nam men|e ?coli/) || !has(p, /(?:nhan doi|phan chia|phan doi|the he|gap doi)/)) return null;
  const g = p.nums.find((n) => n.fam === 'time' && (/(?:cu|the he|sau moi|moi)[^0-9]{0,20}$/.test(n.before) || /^\s*(?:lai )?(?:phan chia|nhan doi|phan doi|mot lan|\/ ?the he)/.test(n.after)));
  const total = p.nums.find((n) => n.fam === 'time' && n !== g);
  const N0 = p.nums.find((n) => !n.fam && (/ban dau[^0-9]{0,20}$|\bn0\b/.test(n.before) || /^\s*(?:te bao|vi khuan|con)/.test(n.after)));
  if (!g || !N0) return null;
  const X = Math.max(2, Math.ceil(total ? total.si / g.si : 6));
  const Y = (N0.value * 2 ** X) / 0.9;
  const pts = Array.from({length: 41}, (_, i): [number, number] => [i / 40, (N0.value * 2 ** ((i / 40) * X)) / Y]);
  return drawn({kind: 'growth', num: {N0: N0.value, r: Math.LN2, X, Y}, pts, poly: false, cell: g.text} as unknown as Fig, new Set([g, N0, ...(total ? [total] : [])]));
}

function growth(p: Problem): Reading | null {
  if (!has(p, /quan the|vi khuan|ca the/) || !has(p, /tang truong|suc chua|toc do tang|tiem nang sinh hoc/)) return null;
  const used = new Set<Num>();
  const free = () => p.nums.filter((n) => !used.has(n) && (n.fam === '' || n.fam === 'percent'));
  const pick = (re: RegExp, after?: RegExp) => {
    const hit = free().find((n) => re.test(n.before.slice(-45))) ?? (after && free().find((n) => after.test(n.after)));
    if (hit) used.add(hit);
    return hit;
  };
  const rn = pick(/(?:toc do tang truong(?: rieng)?|he so tang truong|\br)\s*(?:=|bang|la|:)?\s*(?:la )?$/);
  const K = pick(/(?:suc chua(?: (?:cua )?moi truong| toi da)?|toi da|\bk)\s*(?:=|bang|la|:)?\s*(?:la )?(?:khoang )?$/)?.value;
  const N0 = pick(/(?:ban dau(?: co| la| gom)?|\bn0\s*=?|quan the(?: [a-z]+){0,3} (?:co|gom))\s*$/, /^\s*(?:ca the|con)\b.{0,10}(?:ban dau)?/)?.value;
  const rn2 = rn ?? pick(/(?:moi (?:nam|ngay|gio|thang)|hang nam)[^.;]{0,20}tang(?: them)?\s*$/);
  const r = rn2 && (rn2.fam === 'percent' ? rn2.value / 100 : rn2.value);
  const J = K === undefined && has(p, /chu j|khong gioi han|tiem nang sinh hoc/);
  if (N0 === undefined && K === undefined && r === undefined) return preset('BIO_POPULATION_GROWTH', {}, used, 1);
  const fits = (v: number | undefined) => v === undefined || Number(v.toPrecision(2)) === v;
  const vals = {N0: N0 ?? 10, K: K ?? 500, r: r ?? 0.4};
  // cảnh vẽ tay làm tròn hai chữ số: số lẻ hơn thì dùng bài có sẵn cho đúng
  if (!J && !(fits(N0) && fits(K) && fits(r)) && (vals.K >= 100 && vals.K <= 1000 && vals.N0 <= 50)) return preset('BIO_POPULATION_GROWTH', {N0, K, r}, used);
  if (!(vals.N0 > 0 && vals.r > 0 && vals.K > vals.N0)) return null;
  const X = J ? Math.ceil(3 / vals.r) : Math.ceil((Math.log(vals.K / vals.N0 - 1 || 1) + 4) / vals.r);
  const Y = J ? vals.N0 * Math.exp(vals.r * X) / 0.9 : vals.K / 0.9;
  const pts = Array.from({length: 41}, (_, i): [number, number] => {
    const u = i / 40;
    return [u, (J ? vals.N0 * Math.exp(vals.r * u * X) : logistic({...vals}, u * X)) / Y];
  });
  return drawn({kind: 'growth', num: {...vals, X, Y}, pts, poly: false} as unknown as Fig, used);
}

function hardy(p: Problem): Reading | null {
  if (!has(p, /tan so|hardy|weinberg|can bang di truyen|ngau phoi|thanh phan kieu (?:gene|gen)/)) return null;
  const used = new Set<Num>();
  const counts = /\d\s*%?\s*(?:AA|Aa|aa)\b/.test(p.raw);
  let line = counts ? p.raw : null;
  if (!line) {
    const val = (re: RegExp) => p.nums.find((n) => re.test(n.before.slice(-30)) && n.value > 0 && (n.fam === 'percent' ? n.value <= 100 : n.value <= 1));
    const v = (n: Num) => (n.fam === 'percent' ? n.value / 100 : n.value);
    const big = val(/(?:allele|alen|tan so) a (?:la|bang|=)?\s*$|\bp\s*(?:=|bang|la)\s*$/);
    const rec = val(/(?:kieu hinh lan|bi (?:benh|bach tang)|kieu (?:gene|gen) aa|\bq ?2)[^0-9]{0,20}$/);
    const small = p.nums.find((n) => n !== big && n.value <= 1 && /(?:allele|alen|va) a (?:la|bang|=)?\s*$|\bq\s*(?:=|bang|la)\s*$/.test(n.before));
    let pA: number | undefined;
    // "A là 0,6 và a là 0,4": chữ hoa, thường đã mất dấu hoa nên lấy theo thứ tự
    if (rec) {
      pA = 1 - Math.sqrt(v(rec));
      used.add(rec);
    } else if (big) {
      pA = v(big);
      used.add(big);
      if (small) used.add(small);
    } else if (small) {
      pA = 1 - v(small);
      used.add(small);
    }
    if (pA === undefined || pA < 0 || pA > 1) return null;
    const q = 1 - pA;
    const f = (x: number) => Number(x.toFixed(4));
    line = `${f(pA * pA)}AA + ${f(2 * pA * q)}Aa + ${f(q * q)}aa`;
  }
  const bp = routeLocally(`quần thể cân bằng Hardy-Weinberg ${line}`);
  return bp?.templateId === 'BIO_HARDY_WEINBERG' ? {bp, used, sure: 2} : null;
}

function limits(p: Problem): Reading | null {
  if (!has(p, /gioi han sinh thai|ca ro phi|diem gay chet|khoang thuan loi|gioi han (?:chiu )?(?:ve )?nhiet/)) return null;
  const used = new Set<Num>();
  const temps = p.nums.filter((n) => n.fam === 'temp' || (n.fam === '' && /(?:tu|den|la)\s*$/.test(n.before)));
  const best = temps.find((n) => /(?:cuc thuan|toi uu|thuan loi nhat|tot nhat)[^0-9]{0,25}$/.test(n.before));
  const ends = temps.filter((n) => n !== best).map((n) => n).sort((a, b) => a.value - b.value);
  const [lo, hi] = ends.length >= 2 ? [ends[0], ends[ends.length - 1]] : [undefined, undefined];
  [best, lo, hi].forEach((n) => n && used.add(n));
  return preset('BIO_ECOLOGICAL_LIMITS', {tmin: lo?.value, topt: best?.value, tmax: hi?.value}, used);
}

/** trình tự nucleotide trong đề → mạch gốc 3′→5′ của bài phiên mã, dịch mã */
function codons(p: Problem): Reading | null {
  const m = /([35])?\s*['’′]?\s*[-–.…]*\s*((?:[ATGCU]\s*[-–]?\s*){9,})/.exec(p.raw);
  if (!m || !has(p, /mach|trinh tu|mrna|arn|codon|phien ma|dich ma|gene|\bgen\b/)) return null;
  const seq = m[2].replace(/[^ATGCU]/g, '');
  const pair: Record<string, string> = {A: 'T', T: 'A', G: 'C', C: 'G', U: 'A'};
  const swap = (s: string) => [...s].map((c) => pair[c]).join('');
  const back = (s: string) => [...s].reverse().join('');
  // mRNA và mạch bổ sung đọc 5′→3′: mạch gốc 3′→5′ là mạch bổ sung của nó; mạch gốc ghi 5′→3′ thì đọc ngược lại
  const sense = /U/.test(seq) || has(p, /mach (?:bo sung|ma hoa|khong lam khuon)|mrna (?:co trinh tu|la)/);
  const dna = sense ? swap(m[1] === '3' ? back(seq) : seq) : m[1] === '5' ? back(seq) : seq;
  return preset('BIO_TRANSCRIPTION_TRANSLATION', {dna}, new Set());
}

/** chủ đề → bài có sẵn (đề không kèm số nào mà thanh trượt nhận) */
const TOPICS: [RegExp, string][] = [
  [/nhan doi (?:cua )?(?:dna|adn|phan tu)|(?:dna|adn|gene|gen).{0,60}(?:nhan doi|tai ban|tu sao|sao chep)|(?:nhan doi|tai ban).{0,40}(?:dna|adn|nucleotide|nuclêôtit)|okazaki/, 'BIO_DNA_FORK'],
  [/phien ma|dich ma|\bcodon\b|bo ba ma hoa/, 'BIO_TRANSCRIPTION_TRANSLATION'],
  [/giam phan/, 'BIO_MEIOSIS'], [/nguyen phan/, 'BIO_MITOSIS'],
  [/enzyme|enzim/, 'BIO_ENZYME_ACTIVITY'],
  [/ho hap (?:o )?(?:thuc vat|hat)|hat nay mam.{0,40}ho hap/, 'BIO_PLANT_RESPIRATION'],
  [/he ho hap|phe nang|ho hap o nguoi/, 'BIO_RESPIRATORY_SYSTEM'],
  [/tuan hoan (?:mau|kin|kep)|vong tuan hoan|mau (?:di|chay) (?:tu|qua) tim|chu ki tim/, 'BIO_HEART_CIRCULATION'],
];
function topic(p: Problem): Reading | null {
  // câu chỉ hỏi định nghĩa thì không phải đề
  if (has(p, /^(?:the nao la|.{0,30}\bla gi\b|trinh bay khai niem|neu khai niem)/)) return null;
  const hit = TOPICS.find(([re]) => re.test(p.t));
  return hit ? preset(hit[1], {}, new Set(), 1) : null;
}

/** đề hỏi chính kiểu gene của bố mẹ: đặt sẵn đáp án là giải hộ. Để thẻ đồng hợp cùng kiểu hình, học sinh đổi thẻ tới khi có đứa con như đề. */
function onTrial(p: Problem, r: Reading | null): Reading | null {
  const fig = r?.bp.meta?.drawn as {kind: string; pick?: Record<string, string>} | undefined;
  if (!r || fig?.kind !== 'cross' || !fig.pick || !has(p, /kieu (?:gene|gen)[^.?;]{0,30}\b(?:bo|me|cha|vo|chong|p|cay dem lai)\b/) || has(p, /di hop|mang (?:gene|gen|allele|alen)/)) return r;
  const pure = (g: string) => g.replace(/([PQ])i/, '$1$1').replace(/Mm/, 'MM').replace(/([A-D])[a-d]/g, '$1$1');
  const pick = Object.fromEntries(Object.entries(fig.pick).map(([k, g]) => [k, pure(g)]));
  if (JSON.stringify(pick) === JSON.stringify(fig.pick)) return r;
  const {bp} = cross({...fig, pick}, r.sure);
  return {...r, bp: {...bp, socraticQuestion: 'Với hai thẻ đang đặt, đời con có đứa nào giống trong đề không? Nếu không, bố mẹ phải mang thêm allele nào?'}, tell: 'Đề hỏi kiểu gene của bố mẹ nên hai thẻ mới chỉ là một cách thử: đổi thẻ tới khi đời con xuất hiện đúng như đề.'};
}

export function life(p: Problem): Reading | null {
  if (has(p, /tam giac|duong tron|ham so|phuong trinh duong|hinh chop|dien tro|mach dien|con lac|thau kinh|tieu cu|van toc|gia toc|lo xo|dao dong/)) return null;
  // đề đã nói gene nằm trên X và chỉ có bố mẹ, con: là bài lai, không phải bài đoán kiểu di truyền từ phả hệ
  const onX = has(p, /(?:tren|thuoc) (?:nst|nhiem sac the)(?: gioi tinh)? x\b/) && !has(p, /pha he|\bong\b|\bba (?:noi|ngoai)\b/);
  const bred = abo(p) ?? (onX ? sexLinked(p) : null);
  if (bred) return onTrial(p, bred);
  return pedigree(p) ?? onTrial(p, sexLinked(p) ?? mendel(p)) ?? food(p) ?? codons(p) ?? doubling(p) ?? growth(p) ?? limits(p) ?? hardy(p) ?? topic(p);
}
