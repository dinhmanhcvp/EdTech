/** Đề Sinh → mô hình: phép lai, phả hệ, chuỗi và lưới thức ăn, quần thể, và các bài có sẵn theo chủ đề. */
import {levelsOf, type Link} from '../drawn/foodWeb';
import type {Fig} from '../drawn/mech';
import type {Person} from '../drawn/chembio';
import {routeLocally} from '../localRouter';
import {logistic} from '../drawn/sceneOptics';
import {drawn, preset, type Reading} from './index';
import {crossMore, geneMore, withSeen} from './geneText';
import {traitsOf} from './traits';
import {threePoint} from '../drawn/sceneLink3';
import {doubleHet} from '../drawn/sceneLink';
import type {Num, Problem} from './text';

const has = (p: Problem, re: RegExp) => re.test(p.t);

// ------------------------------------------------------------------ phả hệ
const COUNT: Record<string, number> = {mot: 1, hai: 2, ba: 3, bon: 4, '1': 1, '2': 2, '3': 3, '4': 4};
/** true: bệnh; false: lành; undefined: đề không nói */
const state = (seg: string): boolean | undefined => (/binh thuong|khong (?:bi |mac )|khong (?:bi|mac)\b|khoe manh|khong (?:mu mau|bach tang)/.test(seg) ? false
  : /\b(?:bi|mac) |(?<!gene |gen |gay )(?:mu mau|bach tang|mau kho dong)/.test(seg) ? true : undefined);
/** các con kể trong một đoạn: "hai con trai bị bệnh và một con gái bình thường" */
function children(t: string): {male: boolean; sick: boolean}[] {
  const re = /(?:\b(mot|hai|ba|bon|[1-4]) (?:nguoi |dua )?)?\b(?:(?:nguoi |dua )?(?:con|chau|chat) (trai|gai))/g;
  const kids: {male: boolean; sick: boolean}[] = [];
  for (let m = re.exec(t); m; m = re.exec(t)) {
    // "bà nội có con trai": lời hỏi về đứa con sẽ sinh không phải người trong nhà
    if (/(?:sinh|xac suat|kha nang)[^,.;]{0,30}$/.test(t.slice(0, m.index)) && /xac suat|kha nang/.test(t.slice(Math.max(0, m.index - 45), m.index))) continue;
    const seg = t.slice(m.index, m.index + 80).slice(m[0].length).split(/[,.;]|\bva\b|\b(?:con|chau|chat) (?:trai|gai)\b/)[0];
    for (let k = 0; k < (COUNT[m[1]] ?? 1); k++) kids.push({male: m[2] === 'trai', sick: state(seg) ?? false});
  }
  return kids;
}
/** `g`: đời (0 là đời trên cùng) */
type Kin = {g: number; male: boolean; sick: boolean; name: string; dad?: number; mom?: number};

/** xếp chỗ cây nhiều đời: vợ chồng đứng cạnh nhau, con đứng dưới bố mẹ, hai người cùng đời cách nhau ít nhất 80 */
function arrange(kin: Kin[], pairs: [number, number][], fig: (people: Person[], pairs: [number, number][], name: (i: number) => number) => Reading): Reading | null {
  const rows = Math.max(...kin.map((q) => q.g)) + 1;
  if (rows > 5 || kin.length > 24) return null;
  const x = kin.map((_, i) => i * 80);
  const mate = new Map<number, number>();
  pairs.forEach(([a, b]) => (mate.set(a, b), mate.set(b, a)));
  const units = Array.from({length: rows}, (_, g) => kin.flatMap((q, i) => {
    const m = mate.get(i);
    if (q.g !== g || (m !== undefined && m < i)) return [];
    return [m === undefined ? [i] : kin[i].male ? [i, m] : [m, i]];
  }));
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const mid = (i: number) => (x[kin[i].dad!] + x[kin[i].mom!]) / 2;
  const half = (u: number[]) => (u.length - 1) * 50;
  const pack = (row: number[][], want: (u: number[]) => number[]) => {
    const list = row.map((u) => {
      const w = want(u);
      return {u, c: w.length ? mean(w) : mean(u.map((i) => x[i]))};
    }).sort((a, b) => a.c - b.c);
    let right = -Infinity;
    const at = list.map((q) => {
      const c = Math.max(q.c, right + 80 + half(q.u));
      right = c + half(q.u);
      return c;
    });
    const shift = mean(list.map((q, k) => q.c - at[k]));
    list.forEach((q, k) => q.u.forEach((i, j) => (x[i] = at[k] + shift - half(q.u) + j * 100)));
  };
  const down = (u: number[]) => u.flatMap((i, j) => (kin[i].dad === undefined ? [] : [mid(i) + half(u) - j * 100]));
  const up = (u: number[]) => {
    const own = kin.flatMap((q, i) => (q.dad !== undefined && u.includes(q.dad) ? [x[i]] : []));
    return own.length ? [(Math.min(...own) + Math.max(...own)) / 2] : [];
  };
  for (let k = 0; k < 6; k++) {
    units.forEach((row) => pack(row, down));
    [...units].reverse().forEach((row) => pack(row, up));
  }
  units.forEach((row) => pack(row, down));
  // người giải xét bố mẹ trước con: xếp theo đời rồi trái sang phải
  const order = kin.map((_, i) => i).sort((a, b) => kin[a].g - kin[b].g || x[a] - x[b]);
  const to = new Map(order.map((i, k) => [i, k]));
  const roman = ['I', 'II', 'III', 'IV', 'V'];
  const count: number[] = [];
  const people = order.map((i): Person => {
    const q = kin[i];
    const n = (count[q.g] = (count[q.g] ?? 0) + 1);
    return {x: Math.round(x[i]), y: q.g * 100, male: q.male, sick: q.sick, name: q.name || `${roman[q.g]}.${n}`, ...(q.dad === undefined ? {} : {dad: to.get(q.dad), mom: to.get(q.mom!)})};
  });
  return fig(people, pairs.map(([a, b]) => [to.get(a)!, to.get(b)!]), (i) => to.get(i)!);
}
const family = (people: Person[], pairs: [number, number][], more: Record<string, unknown> = {}) => drawn({kind: 'pedigree', num: {}, people, pairs, ...more} as unknown as Fig, new Set());

/** kiểu di truyền đề đã cho biết, và đề có đang hỏi điều mà sơ đồ sẽ trả lời hộ không */
function stated(p: Problem): {want?: string[]; hide?: boolean} {
  const asking = /(?:troi|lan) hay (?:la )?(?:troi|lan)/.test(p.t);
  const dom = asking ? undefined : /(?:gene|gen|allele|alen)(?: [a-z])? (?:gay benh |quy dinh (?:benh )?)?(troi|lan)\b|\bdo (?:mot )?(troi|lan)\b/.exec(p.t);
  const d = dom?.[1] ?? dom?.[2];
  const at = /(?:nst|nhiem sac the) thuong/.test(p.t) ? 'a' : /(?:tren|thuoc) (?:(?:nst|nhiem sac the)(?: gioi tinh)? )?x\b|(?:nst|nhiem sac the) (?:gioi tinh )?x\b|lien ket (?:voi )?gioi tinh/.test(p.t) ? 'x'
    : /(?:tren|thuoc) (?:(?:nst|nhiem sac the)(?: gioi tinh)? )?y\b/.test(p.t) ? 'y' : '';
  const where = /nam (?:o|tren) (?:nst|nhiem sac the|dau)[^.?]{0,20}(?:nao|\?)/.test(p.t);
  const want = ['ar', 'ad', 'xr', 'xd', 'y'].filter((m) => (!d || m[1] === (d === 'lan' ? 'r' : 'd')) && (!at || where || (at === 'y' ? m === 'y' : m[0] === at)));
  const hide = asking || where || /xac dinh[^.?]{0,30}(?:kieu (?:gene|gen)|quy luat)|kieu (?:gene|gen)[^.?]{0,40}(?:nao|la gi)|xac suat|kha nang|(?:gene|gen) (?:nao|gi)|di truyen (?:theo )?(?:kieu|quy luat) nao|cho biet gi/.test(p.t);
  return {...((d || at) && want.length && want.length < 5 ? {want} : {}), ...(hide ? {hide} : {})};
}

/** đề kể theo số thứ tự: "I.1 bị bệnh, I.2 bình thường sinh II.1, II.2. II.3 và II.4 sinh III.1 bị bệnh" */
function numbered(t: string, more: Record<string, unknown>): Reading | null {
  const text = t.replace(/(?<![\p{L}\d])(iv|v|i{1,3}) ?\. ?(\d{1,2})(?!\d)/gu, (_, r: string, n: string) => `#${['i', 'ii', 'iii', 'iv', 'v'].indexOf(r)}_${n}`);
  if (new Set(text.match(/#\d_\d+/g)).size < 3) return null;
  const kin: (Omit<Kin, 'male'> & {male?: boolean})[] = [];
  const ids = new Map<string, number>();
  const at = (id: string) => {
    if (!ids.has(id)) {
      const [g, n] = id.slice(1).split('_');
      ids.set(id, kin.push({g: Number(g), sick: false, name: `${['I', 'II', 'III', 'IV', 'V'][Number(g)]}.${n}`}) - 1);
    }
    return ids.get(id)!;
  };
  const pairs: [number, number][] = [];
  const wed = (a: number, b: number) => {
    if (a === b || kin[a].g !== kin[b].g || pairs.some((q) => q.includes(a) || q.includes(b))) return;
    pairs.push([a, b]);
  };
  const births: {from: number[]; to: number[]}[] = [];
  for (const clause of text.split(/[.;?!]/)) {
    const groups = [...clause.matchAll(/#\d_\d+(?:(?:\s*,\s*|\s+va\s+|\s+voi\s+)#\d_\d+)*/g)];
    let listed: boolean | undefined;
    groups.forEach((g, k) => {
      const before = clause.slice(k ? groups[k - 1].index! + groups[k - 1][0].length : 0, g.index);
      const after = clause.slice(g.index! + g[0].length, groups[k + 1]?.index ?? clause.length).split(/\bsinh\b|ket hon|\blay\b|\bco (?:mot|hai|ba|bon|\d|con)\b/)[0];
      // "những người bị bệnh gồm II.1, III.2"
      if (/(?:bi|mac) benh[^#]{0,12}(?:gom|la|:)\s*$/.test(before)) listed = true;
      const sick = state(after) ?? listed;
      const sex = /(?:\bcon trai|\bnam|dan ong|\bong|\banh|\bchong)\b/.test(before.slice(-22)) || /^\W*(?:la )?(?:nam\b|con trai|nguoi dan ong|chong)/.test(after) ? true
        : /(?:\bcon gai|\bnu|phu nu|\bba|\bchi|\bvo)\b\s*$/.test(before) || /^\W*(?:la )?(?:nu\b|con gai|nguoi phu nu|vo\b)/.test(after) ? false : undefined;
      for (const id of g[0].match(/#\d_\d+/g)!) {
        const i = at(id);
        if (sick !== undefined) kin[i].sick = sick;
        if (sex !== undefined) kin[i].male = sex;
      }
    });
    const all = (s: string) => (s.match(/#\d_\d+/g) ?? []).map(at);
    const couple = /(#\d_\d+)[^#]{0,30}?(?:ket hon|\blay\b|\bcuoi\b)[^#]{0,20}(#\d_\d+)/.exec(clause);
    if (couple) wed(at(couple[1]), at(couple[2]));
    const of = /\bla (?:cac )?(?:con|con trai|con gai) (?:cua )/.exec(clause);
    const verb = /\bsinh\b|\bco (?:(?:mot|hai|ba|bon|\d) )?(?:nguoi )?con\b|\bcac con (?:la|gom)/.exec(clause);
    if (of) births.push({to: all(clause.slice(0, of.index)), from: all(clause.slice(of.index)).slice(0, 2)});
    else if (verb) {
      const from = all(clause.slice(0, verb.index)).slice(-2);
      const rest = clause.slice(verb.index);
      let to = all(rest);
      if (!to.length && from.length === 2) to = children(rest).map((q) => kin.push({g: kin[from[0]].g + 1, male: q.male, sick: q.sick, name: ''}) - 1);
      births.push({from, to});
    }
  }
  for (const {from, to} of births) if (from.length === 2) wed(from[0], from[1]);
  for (const {from, to} of births) {
    if (from.length !== 2 || !pairs.some((q) => q.includes(from[0]) && q.includes(from[1]))) continue;
    for (const c of to) if (kin[c].g === kin[from[0]].g + 1) Object.assign(kin[c], {from});
  }
  const sexed = (i: number) => kin[i].male;
  for (const [a, b] of pairs) {
    kin[a].male ??= sexed(b) === undefined ? true : !sexed(b);
    kin[b].male ??= !kin[a].male;
  }
  const unsaid = kin.filter((q) => q.male === undefined).map((q) => q.name);
  const full = kin.map((q) => {
    const from = (q as {from?: number[]}).from;
    const [dad, mom] = from ? (kin[from[0]].male ? from : [from[1], from[0]]) : [];
    return {g: q.g, sick: q.sick, name: q.name, male: q.male ?? true, ...(from ? {dad, mom} : {})} as Kin;
  });
  if (!full.some((q) => q.dad !== undefined)) return null;
  // "xác suất con của II.1 và II.3": đúng cặp đề hỏi
  const asked = /(?:xac suat|kha nang|sinh con)[^#?.]{0,40}(?:#\d_\d+[^#.?]{0,20})??(#\d_\d+) (?:va|voi) (#\d_\d+)/.exec(text);
  const wanted = asked ? pairs.findIndex((q) => q.includes(ids.get(asked[1])!) && q.includes(ids.get(asked[2])!)) : -1;
  const r = arrange(full, pairs.map(([a, b]) => (full[a].male ? [a, b] : [b, a])), (people, couples) => family(people, couples, {...more, ...(wanted < 0 ? {} : {ask: wanted})}));
  return r && unsaid.length ? {...r, tell: `Đề không nói giới tính của ${unsaid.join(', ')}: mô hình đang vẽ là nam, hãy kiểm lại.`} : r;
}

/** đời sau lấy người ngoài: "người con gái bình thường ấy lấy chồng bị bệnh sinh một cháu trai…" */
const NEXT = /(?:(?:nguoi|dua|anh|chi|co|cau) )?(?:\b(con|chau|chat) (trai|gai)\b([^,.;]{0,30}?)|\b(?:nguoi|anh|chi|co)(?: con)? (?:nay|ay|do)\b)(?:\s|,)*(?:lon len |sau nay |sau do |khi lon )?(?:lay (?:chong|vo|mot)|ket hon|cuoi)/g;

function pedigree(p: Problem): Reading | null {
  const t = p.t.replace(/(?:nguoi )?con dau (?:long )?/g, 'con ');
  const disease = /\bbenh\b|bach tang|mu mau|mau kho dong|diec|cam|pha he|\btat\b/.test(t);
  if (disease && /sinh|ket hon|\bco\b|pha he/.test(t)) {
    const r = numbered(p.t, stated(p));
    if (r) return r;
  }
  const next = [...t.matchAll(NEXT)];
  const related = next.length > 0 || /pha he|gia dinh|\bbo me\b|cap vo chong|\bvo chong\b|ong (?:noi|ngoai|co)|ba (?:noi|ngoai|co)|\bcu (?:ong|ba)\b|the he|\bbo\b.{0,60}\bme\b/.test(t);
  if (!related || !disease) return null;
  const head = next.length ? t.slice(0, next[0].index) : t;
  const kids = children(head);
  if (!kids.length || (!/pha he|sinh|co /.test(t))) return null;
  // "bố mẹ sinh một con trai bị bệnh": chữ "bị" sau "sinh" là của con
  const both = /(?:bo me|vo chong|ca hai)[^,.;]{0,30}/.exec(head)?.[0].split(/\bsinh\b|\bco /)[0] ?? '';
  const one = (re2: RegExp) => {
    const m = re2.exec(head);
    return m ? state(head.slice(m.index, m.index + 45).split(/[,.;]|\bva\b|\bsinh\b|\blay\b/)[0]) : undefined;
  };
  const sickBoth = state(both);
  const dad = one(/(?<!ong noi |ong ngoai )\b(?:bo|cha|nguoi chong|chong)\b(?! me)/) ?? sickBoth ?? one(/\bong (?=bi |mac |binh |khong |khoe )/) ?? false;
  const mom = one(/(?<!\bbo )\b(?:me|nguoi vo|vo)\b(?! chong)/) ?? sickBoth ?? one(/\bba (?=bi |mac |binh |khong |khoe )/) ?? false;
  const people: Kin[] = [];
  const pairs: [number, number][] = [];
  const add = (g: number, male: boolean, sick: boolean, parents?: [number, number]) => people.push({g, male, sick, name: '', ...(parents ? {dad: parents[0], mom: parents[1]} : {})}) - 1;
  const couple = (g: number, a: boolean, b: boolean, parents?: [number, number]): [number, number] => {
    const c: [number, number] = [add(g, true, a, parents), add(g, false, b)];
    pairs.push(c);
    return c;
  };
  // cụ (cố): đời trên ông bà, mặc định bên nội
  const old = /\bcu (?:ong|ba)\b|\b(?:ong|ba) co\b/.test(head);
  const oldSide = /(?:cu (?:ong|ba)|(?:ong|ba) co) ngoai/.test(head) || (/\b(?:ong|ba) ngoai\b/.test(head) && !/\b(?:ong|ba) noi\b/.test(head)) ? 'ngoai' : 'noi';
  // người con của cụ: đề nói "sinh ông ngoại" thì theo đề, không thì ông bên nội, bà bên ngoại
  const born1 = /\bsinh (?:ra |duoc )?(ong|ba) (?:noi|ngoai)\b/.exec(head)?.[1];
  const heirMale = born1 ? born1 === 'ong' : oldSide === 'noi';
  const great = old ? couple(0, one(/\bcu ong\b|\bong co\b/) ?? false, one(/\bcu ba\b|\bba co\b/) ?? false) : undefined;
  const top = old ? 1 : 0;
  const grand = (side: 'noi' | 'ngoai'): [number, number] | undefined => {
    if (!(old && side === oldSide) && !new RegExp(`\\b(?:ong|ba) ${side}\\b`).test(head)) return undefined;
    const sickA = one(new RegExp(`\\bong ${side}\\b`)) ?? false;
    const sickB = one(new RegExp(`\\bba ${side}\\b`)) ?? false;
    // con của cụ là ông bên nội, hoặc bà bên ngoại khi đề nói cụ bên ngoại
    if (great && side === oldSide) {
      const male = heirMale;
      const child = add(top, male, male ? sickA : sickB, great);
      const other = add(top, !male, male ? sickB : sickA);
      const c: [number, number] = male ? [child, other] : [other, child];
      pairs.push(c);
      return c;
    }
    return couple(top, sickA, sickB);
  };
  const [gDad, gMom] = [grand('noi'), grand('ngoai')];
  const g = gDad || gMom ? top + 1 : 0;
  const father = add(g, true, dad, gDad);
  const mother = add(g, false, mom, gMom);
  pairs.push([father, mother]);
  const born = kids.map((k) => add(g + 1, k.male, k.sick, [father, mother]));

  let last = born[born.length - 1];
  for (const [k, m] of next.entries()) {
    const free = (i: number) => people[i].dad !== undefined && !pairs.some((q) => q.includes(i));
    const want = m[1] ? g + 1 + ['con', 'chau', 'chat'].indexOf(m[1]) : -1;
    const said = state(m[3] ?? '');
    const sexed = people.flatMap((q, i) => (free(i) && (!m[2] || q.male === (m[2] === 'trai')) && (said === undefined || q.sick === said) ? [i] : []));
    const here = sexed.filter((i) => people[i].g === want);
    // "con gái" trong lời kể nhiều đời có thể là con của đời sau cùng
    const list = m[1] ? (here.length ? here : sexed.filter((i) => people[i].g > g)) : [last].filter(free);
    const self = /\but\b/.test(m[3] ?? '') ? list[list.length - 1] : list[/thu (?:hai|2)/.test(m[3] ?? '') && list.length > 1 ? 1 : 0];
    if (self === undefined) return null;
    const seg = t.slice(m.index! + m[0].length, next[k + 1]?.index ?? t.length);
    const born2 = /\bsinh\b|\bco (?=(?:mot|hai|ba|bon|\d)? ?(?:nguoi )?(?:con|chau|chat))/.exec(seg);
    const spouseSick = state(seg.slice(0, born2?.index ?? seg.length).split(/[.;]|xac suat|kha nang/)[0]) ?? false;
    const q = people[self];
    const spouse = add(q.g, !q.male, spouseSick);
    const c: [number, number] = q.male ? [self, spouse] : [spouse, self];
    pairs.push(c);
    const young = born2 ? children(seg.slice(born2.index)).map((kid) => add(q.g + 1, kid.male, kid.sick, c)) : [];
    last = young[young.length - 1] ?? last;
  }
  if (old || next.length) return arrange(people, pairs, (all, couples) => family(all, couples, stated(p)));

  const xs: number[] = [];
  if (gDad) [xs[gDad[0]], xs[gDad[1]]] = [-45, 45];
  if (gMom) [xs[gMom[0]], xs[gMom[1]]] = [175, 265];
  [xs[father], xs[mother]] = [gDad ? 45 : 60, gMom ? 175 : 160];
  born.forEach((i, k) => (xs[i] = (xs[father] + xs[mother]) / 2 + (k - (born.length - 1) / 2) * 80));
  const roman = ['I', 'II', 'III'];
  const count: number[] = [];
  return family(people.map((q, i): Person => ({x: xs[i], y: q.g * 100, male: q.male, sick: q.sick, name: `${roman[q.g]}.${(count[q.g] = (count[q.g] ?? 0) + 1)}`, ...(q.dad === undefined ? {} : {dad: q.dad, mom: q.mom})})), pairs, stated(p));
}

// ------------------------------------------------------------------ phép lai
const cross = (fig: Record<string, unknown>, sure = 2): Reading => drawn({kind: 'cross', num: {}, genes: 1, letters: ['A', 'B', 'D'], calc: true, ...fig} as unknown as Fig, new Set(), sure);

function abo(p: Problem): Reading | null {
  if (!has(p, /nhom mau|\bi ?a ?i\b/) && !/(?<!\p{L})máu (?:AB|A|B|O)(?![\p{L}])/u.test(p.raw)) return null;
  const all = [...p.raw.matchAll(/(?:nhóm máu|máu)\s+(AB|A|B|O)(?![\p{L}])/giu)].map((m) => ({g: m[1].toUpperCase(), at: m.index!, before: p.t.slice(Math.max(0, m.index! - 45), m.index), after: p.t.slice(m.index!, m.index! + 30), elders: [] as string[]}));
  // "người vợ máu A có bố máu O": bố ấy không phải người trong phép lai, chỉ cho biết vợ nhận allele gì
  const said: typeof all = [];
  for (const q of all) {
    if (said.length && /\bco (?:nguoi )?(?:bo|me|cha)(?: (?:de|ruot))? (?:(?:co|thuoc|mang) )?(?:nhom )?$/.test(q.before)) said[said.length - 1].elders.push(q.g);
    else said.push(q);
  }
  if (!said.length) return null;
  const kids = said.filter((q) => /(?:\bcon|sinh|dua)(?![^,.;]*\b(?:me|bo|cha|vo|chong)\b)[^,.;]*$/.test(q.before));
  const folks = said.filter((q) => !kids.includes(q));
  const mom = folks.find((q) => /(?:\bme|\bvo|phu nu)[^,.;]*$/.test(q.before));
  const dad = folks.find((q) => /(?:\bbo\b|\bcha|chong|dan ong)[^,.;]*$/.test(q.before) && q !== mom);
  const two = [mom ?? folks.find((q) => q !== dad), dad ?? folks.find((q) => q !== mom && q !== folks[0])];
  if (!two[0] || !two[1]) return null;
  const child = kids.map((q) => q.g);
  const geno = (q: {g: string; after: string; before: string; elders: string[]}) => {
    if (q.g === 'O') return 'ii';
    if (q.g === 'AB') return 'PQ';
    const x = q.g === 'A' ? 'P' : 'Q';
    const pure = /dong hop|thuan chung/.test(q.after + q.before.slice(-20)) && !child.includes('O');
    // đề không nói thuần chủng thì để dị hợp: đúng cả khi con nhóm O
    // bố hoặc mẹ máu O thì chắc chắn dị hợp
    return pure && !q.elders.includes('O') ? x + x : `${x}i`;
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
  // "cho F1 giao phối, xác định F2": con cái F1 nhận một X của mẹ và X của bố, con đực nhận X của mẹ. Mẹ dị hợp thì F1 không duy nhất.
  if (p1[0] === p1[1] && has(p, /\bf1\b[^.?]{0,30}(?:giao phoi|tu |lai voi nhau|voi nhau)|\bf2\b/)) {
    const girl = p1[0] === 'M' || p2[0] === 'M' ? (p1[0] === p2[0] ? 'MM' : 'Mm') : 'mm';
    return {...cross({mode: 'x', pick: {p1: girl, p2: `${p1[0]}Y`}, ...human}), tell: 'Mô hình đang dựng phép lai F1 × F1 để xem đời F2.'};
  }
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

/**
 * Thí nghiệm Morgan: thân (xám, đen) và cánh (dài, cụt) ở ruồi giấm là hai gene liên kết dù đề không nhắc chữ "liên kết".
 * Đề viết kiểu gene kiểu AaBb, nói phân li độc lập hay kể thêm tính trạng thứ ba thì theo đề.
 */
const morgan = (p: Problem) => has(p, /\bruoi\b/) && has(p, /\bthan (?:xam|den)\b/) && has(p, /\bcanh (?:dai|cut)\b/)
  && !has(p, /phan li doc lap|(?:hai|2|khac) (?:cap )?(?:nst|nhiem sac the)|(?:ba|3) (?:cap|tinh trang)|\bmat (?:do|trang)/) && ![...p.raw.matchAll(TOKEN)].some((m) => m[1].length > 2);

/** đề nói hai gene đi cùng nhau hay đổi chỗ cho nhau */
const LINKED = /hoan vi gen|lien ket gen|lien ket hoan toan|gene? (?:di truyen )?lien ket(?! (?:voi )?gioi)|co hoan vi|hoan vi o (?:ca )?(?:hai|2)/;
/** "0,2 AA : 0,6 Aa : 0,2 aa" là cấu trúc quần thể, không phải phép lai */
const SHARE = /\d\s*%?\s*AA[^.]{0,12}\d\s*%?\s*Aa/;
function mendel(p: Problem): Reading | null {
  const tokens = [...p.raw.matchAll(TOKEN)].map((m) => genotype(m[1])).filter((q): q is {g: string; letters: string[]} => !!q);
  const lai = has(p, /\blai\b|giao phan|giao phoi|tu thu phan|phep lai|\bp ?:/);
  const half = has(p, /troi khong hoan toan|hoa hong|hoa phan hong/);
  const topic = lai || has(p, /kieu (?:gene|gen|hinh)|doi con|di hop|thuan chung/);
  if (!topic) return null;
  // nhiễm sắc thể liên kết, hoán vị: mô hình Punnett độc lập không đúng
  if (has(p, LINKED) || SHARE.test(p.raw) || morgan(p)) return null;
  const again = has(p, /\bf1\b[^.]{0,40}(?:tu thu|giao phan|giao phoi|lai voi nhau)|\bf2\b/);
  const test = has(p, /lai phan tich|dong hop lan/);
  // gene mô tả bằng lời "allele a quy định hoa trắng": bỏ khỏi danh sách kiểu gene (một chữ)
  // đề giải nghĩa cả ba kiểu gene ("DD hoa đỏ, Dd hoa hồng, dd hoa trắng") rồi mới gọi tên cây đem lai: ba kiểu gene ấy không phải bố mẹ
  const key = half && traitsOf(p)[0]?.h && ['AA', 'Aa', 'aa'].every((g) => tokens.some((q) => q.g === g)) ? tokens[0].letters : null;
  const pairs = key ? [] : tokens.filter((q) => q.g.length >= 2);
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
  // "lai cây hoa hồng với cây hoa trắng": tên bên thứ nhất chen giữa "lai" và "với"
  const apart = half ? /(?:lai|giao phấn|thụ phấn)(?: giữa)? ((?:cây|hoa) [^.;?,]+?) (?:với|và) ([^.;?,]+)/u.exec(p.s) : null;
  const sides = apart ? [apart[1], apart[2]] : p.s.replace(/^[\s\S]*[.;](?=[^.;]*(?:lai|giao phấn|giao phối|thụ phấn) (?:với|cho))/, '').split(/(?:lai|giao phấn|giao phối|thụ phấn) (?:với|cho)(?! nhau)/);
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
  // đời con có tính trạng khác cả bố lẫn mẹ: tính trạng của bố mẹ là trội, cả hai đều dị hợp
  const [parents, kids] = /^([\s\S]*?(?:lai|giao phấn|giao phối|thụ phấn)[^.;]*?)[.;,]?\s*(?:đời con|f1|f₁|thu được|sinh ra|đời sau|con của chúng)([\s\S]*)$/u.exec(p.s)?.slice(1) ?? [];
  const cross1 = parents?.split(/[.;]/).pop() ?? '';
  const hidden = !test && traits.length === genes && traits.map((q) => {
    const [d, r] = [word(cross1, q.d), word(cross1, q.r)];
    return d !== r && word(kids ?? '', d ? q.r : q.d) ? {...q, d: d ? q.d : q.r, r: d ? q.r : q.d} : null;
  });
  if (hidden && !half && hidden.every((q) => q)) return cross({genes, pick: {p1: het(genes), p2: het(genes)}, traits: hidden});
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
  return cross({genes, pick: {p1, p2}, ...own, ...(key && genes === 1 ? {letters: key.concat(['B', 'D'])} : {}), ...(half && genes === 1 ? {half: true} : {})}, has(p, /\blai\b|giao phan|tu thu/) ? 2 : 1);
}

// ------------------------------------------------------------------ liên kết gene, hoán vị gene
/** "AB/ab", "Bv/bV": bốn chữ, mỗi gene một chữ trên mỗi nhiễm sắc thể */
const ARM = /(?<![\p{L}\d/])([A-Za-z])\s?([A-Za-z])(?:\s?\/{1,2}\s?|\s(?:trên|chia)\s)([A-Za-z])\s?([A-Za-z])(?![\p{L}\d/])/gu;
const COUNTED = /(\d{1,3}(?:\.\d{3})+|\d{2,})\s*(?:con |cây |cá thể |ruồi |hạt )?:?\s*((?:(?:thân |cánh |hoa |quả |hạt |mắt |lông )?(?:màu )?(?:xám|đen|dài|cụt|cao|thấp|đỏ|trắng|vàng|xanh|tròn|bầu dục|trơn|nhăn|ngắn|ngọt|chua|tím|nâu)(?!\p{L})[, -]*){2})/gu;
/** tần số hoán vị đề cho: "f = 20%", "tần số hoán vị 0,4", "18 cM", "liên kết hoàn toàn" */
function freqOf(p: Problem): {f?: number; used: Set<Num>} {
  const nf = p.nums.find((n) => n.fam === 'percent' && n.value <= 50 && /(?:\bf\s*(?:=|la|bang)?\s*$|tan so (?:hoan vi|trao doi cheo)[^.;%]{0,30}$|hoan vi[^.;%]{0,45}tan so[^.;%]{0,14}$|hoan vi (?:gene |gen )?(?:la |bang )?$)/.test(n.before.slice(-60)) && !/giao tu [a-z]{2}[^.;]{0,8}$/.test(n.before));
  const cm = /(\d+(?:[.,]\d+)?)\s*cM(?!\p{L})/u.exec(p.raw);
  const dec = p.nums.find((n) => !n.fam && n.value <= 0.5 && /\bf\s*=\s*$|tan so (?:hoan vi (?:gene |gen )?)?(?:la |bang )?$/.test(n.before));
  const cmv = cm ? Number(cm[1].replace(',', '.')) : NaN;
  let f: number | undefined = nf ? nf.value : cmv <= 50 ? cmv : dec ? dec.value * 100 : undefined;
  if (f === undefined && has(p, /lien ket (?:gene |gen )?hoan toan/)) f = 0;
  return {f, used: new Set<Num>(nf ? [nf] : dec ? [dec] : p.nums.filter((n) => /cM$/i.test(n.text.trim()) && cmv <= 50))};
}

/** đề HỎI kiểu gene, kiểu liên kết hay trật tự gene: mô hình không được mở bằng đáp số. "Tỉ lệ kiểu gene" thì không phải hỏi kiểu gene. */
const asksGene = (p: Problem) => /(?:xac dinh|\btim|\bviet|bien luan|\bhoi|suy ra|\bneu|cho biet)[^.?;]{0,40}?\bkieu (?:gene|gen)\b|\bkieu (?:gene|gen)\b[^.;?]{0,60}(?:la gi\b|the nao|\?)|kieu lien ket|(?:xac dinh|\btim|\bneu|\bhoi)[^.?;]{0,40}trat tu|trat tu[^.;?]{0,40}(?:the nao|\?)/.test(p.t.replace(/(?:ti le|so loai|may loai|bao nhieu loai|bao nhieu|so)\s+(?:cac )?(?:loai )?kieu (?:gene|gen)/g, ''));
const ASKED = 'Đề hỏi kiểu gene nên thẻ mới chỉ là một cách thử: đổi thẻ rồi đối chiếu đời con với đề, chỗ lệch cho biết phải đổi gì.';
const askedBp = (r: Reading, question: string): Reading => ({...r, bp: {...r.bp, socraticQuestion: question}, tell: ASKED});

function linkage(p: Problem): Reading | null {
  const arms = [...p.raw.matchAll(ARM)].filter((m) => m[1].toLowerCase() === m[3].toLowerCase() && m[2].toLowerCase() === m[4].toLowerCase() && m[1].toLowerCase() !== m[2].toLowerCase());
  const phased = has(p, /di hop (?:tu )?(?:deu|cheo)/);
  const said = morgan(p) || has(p, LINKED) || has(p, /cung (?:nam )?(?:tren )?(?:mot|1) (?:cap )?(?:nst|nhiem sac the)/);
  if (!arms.length && !(said && (phased || has(p, /\blai\b|giao phoi|giao phan|tu thu|\bf1\b|di hop|tan so/)))) return null;
  if (has(p, /gioi tinh|\bx ?a\b|tren x\b/) || has(p, /(?:nst|nhiem sac the) x\b/)) return null;
  if (!has(p, /\blai\b|giao tu|giao phoi|giao phan|tu thu|kieu (?:gene|gen|hinh)|\bf1\b|\bp ?:|phep lai|co the|ca the|hoan vi|tan so/)) return null;

  const L = arms.length ? [arms[0][1].toUpperCase(), arms[0][2].toUpperCase()] : ['A', 'B'];
  const std = (c: string, k: number) => (c === c.toUpperCase() ? 'AB'[k] : 'ab'[k]);
  const fly = has(p, /\bruoi\b/);
  const test = has(p, /lai phan tich|dong hop (?:tu )?lan/);
  const raw = p.raw.toLowerCase();
  const sexAt = (at: number) => {
    const hit = [...raw.slice(Math.max(0, at - 28), at).matchAll(/đực|♂|(?<!\p{L})bố|(?<!\p{L})cha|cái|♀|(?<!\p{L})mẹ/gu)].pop()?.[0];
    return hit ? (/đực|♂|bố|cha/.test(hit) ? 'đực' : 'cái') : '';
  };
  let parents = arms.map((m) => ({g: `${std(m[1], 0)}${std(m[2], 1)}/${std(m[3], 0)}${std(m[4], 1)}`, sex: sexAt(m.index!)}));
  const traits = traitsOf(p);
  // dị hợp chéo: đề nói thẳng, hoặc hai bên P thuần chủng mỗi bên mang một trội một lặn
  let cheo = has(p, /di hop (?:tu )?cheo/);
  if (!arms.length && traits.length >= 2 && has(p, /thuan chung/)) {
    const side = /thuần chủng(.{0,60}?)(?:lai|giao phối|giao phấn)(?: với)?(.{0,60}?)(?:[.;]|thu được|được|f1|$)/u.exec(p.s);
    const mix = (s: string) => (s.includes(traits[0].d) && s.includes(traits[1].r)) || (s.includes(traits[0].r) && s.includes(traits[1].d));
    if (side && (mix(side[1]) || mix(side[2]))) cheo = true;
  }
  // đề hỏi kiểu gene mà không nói đều hay chéo: mở ở cách ngược với điều suy ra được từ lớp đông nhất hoặc từ P
  const hide = !arms.length && !phased && asksGene(p);
  if (hide && traits.length >= 2) {
    const top = [...p.s.matchAll(COUNTED)].sort((a, b) => Number(b[1].replace(/\./g, '')) - Number(a[1].replace(/\./g, '')))[0]?.[2];
    if (top) cheo = !((top.includes(traits[0].d) && top.includes(traits[1].d)) || (top.includes(traits[0].r) && top.includes(traits[1].r)));
  }
  const het = cheo !== hide ? 'Ab/aB' : 'AB/ab';
  if (parents.length === 0) parents = [{g: het, sex: ''}];
  // sinh tinh, hạt phấn là giới đực; sinh trứng, noãn là giới cái
  const organ = has(p, /sinh tinh|tinh trung|hat phan/) ? 'đực' : has(p, /sinh trung|sinh noan|\bnoan\b/) ? 'cái' : '';
  if (parents.length === 1 && organ) parents[0].sex = organ;
  const oneCell = parents.length === 1 && has(p, /\b(?:mot|1) (?:te bao|tb)\b/);
  if (parents.length === 1) {
    const one = parents[0];
    const male = /(?:ruoi |con |ca the )?\bduc\b (?:f1|di hop|co kieu)/.test(p.t) || one.sex === 'đực';
    if (male) one.sex = 'đực';
    if (test && !oneCell && one.g !== 'ab/ab') parents.push({g: 'ab/ab', sex: male ? 'cái' : 'đực'});
    else if (oneCell) parents.length = 1;
    else if (has(p, /tu thu|voi nhau|x chinh no|\bf2\b/) || (!arms.length && has(p, /\blai\b|giao phoi|giao phan/) && !has(p, /giao tu/))) parents.push({g: one.g, sex: male ? 'cái' : 'đực'});
  }
  parents = parents.slice(0, 2);
  // bên cái đứng trước (p1), bên đực đứng sau
  if (parents[0].sex === 'đực' && parents.length > 1) parents.reverse();
  else if (parents[1]?.sex === 'cái' && !parents[0].sex) parents.reverse();
  const sex = parents.map((q, i) => q.sex || (parents.length > 1 && i === 1 ? 'đực' : 'cái'));
  if (parents.length > 1 && sex[0] === sex[1]) sex.splice(0, 2, 'cái', 'đực');
  const never = fly ? (sex[0] === 'đực' ? 'p1' : sex[1] === 'đực' ? 'p2' : '') : has(p, /\btam\b.{0,20}(?:cai|dau)|con tam/) ? (sex[0] === 'cái' ? 'p1' : 'p2') : '';

  const counts = [...p.s.matchAll(COUNTED)].map((m) => `${m[1]} ${m[2].replace(/[,\s-]+$/, '')}`);
  const said2 = freqOf(p);
  let f = said2.f;
  // chưa biết f (đề hỏi): đặt một giá trị để thử; chỉ nói liên kết mà không nhắc hoán vị thì là liên kết hoàn toàn
  // ruồi cái dị hợp có hoán vị: đề không cho f thì thanh f chỉ đặt thử (bị che), không coi là liên kết hoàn toàn
  const female = morgan(p) && parents.some((q, i) => sex[i] === 'cái' && doubleHet(q.g));
  const trial = f === undefined && (female || counts.length > 1 || has(p, /hoan vi|trao doi cheo/));
  f ??= trial ? 30 : 0;
  const side = has(p, /(?:hai|2) (?:ben|gioi)/) ? 'both' : has(p, /chi (?:xay ra |co )?(?:o )?(?:ben |co the |ruoi |con )?(?:duc|bo)\b/) ? 'p2' : has(p, /chi (?:xay ra |co )?(?:o )?(?:ben |co the |ruoi |con )?(?:cai|me)\b|(?:mot|1) ben/) ? 'p1' : 'both';
  const used = said2.used;
  p.nums.forEach((n) => counts.some((c) => c.startsWith(`${n.text} `)) && used.add(n));
  const r = drawn({kind: 'linkage', calc: true, num: {f}, p1: parents[0].g, ...(parents[1] ? {p2: parents[1].g} : {}), letters: L, sex, side, never, fly, counts, ...(oneCell ? {cell: true, swapped: has(p, /hoan vi|trao doi cheo/) && !has(p, /khong (?:xay ra |co )?(?:hoan vi|trao doi cheo)/)} : {}), ...(traits.length > 1 ? {traits} : {})} as unknown as Fig, used);
  const tell = [
    trial && !oneCell ? 'Đề chưa cho tần số hoán vị nên thanh trượt f chỉ đang đặt thử: kéo tới khi đời con của mô hình khớp điều đề cho.' : '',
    counts.length > 1 && !arms.length && !phased && !cheo ? 'Đề không nói dị hợp đều hay chéo nên thẻ kiểu gene dị hợp đều cũng chỉ là đặt thử: đổi thẻ rồi đối chiếu hai lớp đông nhất.' : '',
  ].filter(Boolean).join(' ');
  if (hide) return askedBp(r, 'Với thẻ đang đặt, hai lớp đông nhất của đời con có trùng đề không? Hai lớp đó nói gì về cách xếp allele?');
  return tell ? {...r, tell} : r;
}

// ------------------------------------------------------------------ hai gene cùng trên X
const XG = /X\s?([A-Za-z])\s?([A-Za-z])\s?(?:X\s?([A-Za-z])\s?([A-Za-z])|(Y))(?![\p{L}])/gu;
const unsup = (s: string) => [...s].map((c) => ({'ᴬ': 'A', 'ᵃ': 'a', 'ᴮ': 'B', 'ᵇ': 'b', 'ᴰ': 'D', 'ᵈ': 'd', 'ᴹ': 'M', 'ᵐ': 'm', 'ᴴ': 'H', 'ʰ': 'h', 'ⱽ': 'V', 'ᵛ': 'v', 'ᵂ': 'W', 'ʷ': 'w'})[c] ?? c).join('').replace(/[\^{}]/g, '');
const ON_X = /tren (?:(?:nst|nhiem sac the)(?: gioi tinh)? )?x\b|gioi tinh x\b|lien ket (?:voi )?gioi tinh/;
/** đề nói rõ hai gene cùng trên X: bộ đọc một gene (trên X hay trên nhiễm sắc thể thường) không được nhận */
const twoOnX = (p: Problem) => has(p, ON_X) && has(p, /\b(?:hai|2) (?:cap (?:gene|gen|allele|alen|tinh trang)|gene\b|gen\b|tinh trang)/) && !has(p, /nhiem sac the thuong|\bnst thuong/);
/** tính trạng ruồi giấm quen thuộc, cho đề gõ không dấu: [bộ phận, trội, lặn] */
const FLY: [string, string, string, string][] = [['mat', 'mắt', 'đỏ', 'trắng'], ['canh', 'cánh', 'dài', 'ngắn'], ['canh', 'cánh', 'nguyên', 'xẻ'], ['canh', 'cánh', 'dài', 'cụt'], ['than', 'thân', 'xám', 'đen']];
const flat = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
function flyTraits(p: Problem) {
  // đề không nói bên nào trội thì theo ruồi giấm quen thuộc ("cánh dài" trội so với "cánh ngắn", dù đề nhắc "ngắn" trước)
  const said = traitsOf(p).map((q) => (!has(p, /\btroi\b/) && FLY.some(([, noun, d, r]) => noun === q.noun && d === q.r && r === q.d) ? {...q, d: q.r, r: q.d} : q));
  if (said.length > 1) return said;
  const out: typeof said = [];
  for (const [part, noun, d, r] of FLY) if (!out.some((q) => q.noun === noun) && has(p, new RegExp(`\\b${part} (?:mau )?${flat(r)}\\b`))) out.push({noun, d, r});
  return out;
}
function linkX(p: Problem): Reading | null {
  if (has(p, /pha he|\bong\b|\bba (?:noi|ngoai)\b|nhiem sac the thuong|\bnst thuong/) || has(p, /(?<!khong )tuong dong (?:voi |cua )?(?:x va )?y\b|(?<!khong )vung tuong dong/)) return null;
  const written = [...unsup(p.raw).matchAll(XG)].filter((m) => m[1].toLowerCase() !== m[2].toLowerCase() && (m[5] || (m[1].toLowerCase() === m[3].toLowerCase() && m[2].toLowerCase() === m[4].toLowerCase())));
  const human = !has(p, /\bruoi\b/);
  const both = human && has(p, /mu mau/) && has(p, /mau kho dong/);
  const traits = human ? [] : flyTraits(p);
  const said = written.length || both || (traits.length >= 2 && has(p, ON_X));
  if (!said || !has(p, /\blai\b|giao phoi|giao tu|ket hon|\blay\b|\bsinh|\bf1\b|\bf2\b|kieu (?:gene|gen|hinh)/)) return null;

  const L = written.length ? [written[0][1].toUpperCase(), written[0][2].toUpperCase()] : human ? ['M', 'H'] : ['A', 'B'];
  const arm = (a: string, b: string) => `${a === a.toUpperCase() ? 'A' : 'a'}${b === b.toUpperCase() ? 'B' : 'b'}`;
  const xx = written.filter((m) => !m[5]).map((m) => `${arm(m[1], m[2])}/${arm(m[3], m[4])}`);
  const xy = written.filter((m) => m[5]).map((m) => `${arm(m[1], m[2])}/Y`);
  // tính trạng lặn của từng gene nghe được trong một đoạn: một nhiễm sắc thể X
  // "bị mù màu, không bị máu khó đông": bỏ vế phủ định trước khi dò bệnh
  const ill = (s: string, k: number) => {
    const said = s.replace(/khong (?:bi |mac )(?:ca )?(?:hai )?(?:benh )?(?:mu mau|mau kho dong)?/g, '');
    return /hai benh/.test(said) || (k ? /mau kho dong/ : /mu mau/).test(said);
  };
  const lan = (s: string, k: number) => (human ? ill(s, k) : !!traits[k] && new RegExp(`\\b${flat(traits[k].r)}\\b`).test(s));
  const xOf = (s: string) => [0, 1].map((k) => (lan(s, k) ? 'ab'[k] : 'AB'[k])).join('');
  // "có bố bị…": người ấy chỉ cho biết vợ nhận X nào, không phải người trong phép lai
  const text = human ? p.t.replace(/\bco (?:nguoi )?(?:bo|cha)\b[^,.;]*?(?= lay| ket hon|[,.;]|$)/g, '') : p.t;
  const marks = human ? /\b(me|vo|phu nu|con gai|bo|cha|chong|dan ong)\b/g : /\b(cai|me|duc|bo)\b/g;
  const parts = [...text.matchAll(marks)];
  const female = /^(?:me|vo|phu nu|con gai|cai)$/;
  const segment = (girl: boolean) => {
    const i = parts.findIndex((m) => female.test(m[1]) === girl);
    return i < 0 ? '' : text.slice(parts[i].index! + parts[i][0].length, parts[i + 1]?.index ?? text.length).split(human ? /\bsinh\b|[.?]|xac suat/ : /[.?;]|\d|thu duoc|\bduoc\b|doi con|\bf2\b/)[0];
  };
  const fem = segment(true);
  const male = segment(false);
  const test = has(p, /lai phan tich|dong hop (?:tu )?lan/);
  const cheo = has(p, /di hop (?:tu )?cheo/);
  const deu = has(p, /di hop (?:tu )?deu/);

  // bốn lớp ruồi đực: hai lớp ít là giao tử hoán vị, lớp đông nhất cho biết cách xếp allele trên X của mẹ.
  // "đực" có thể chỉ đứng một lần ("trong số ruồi đực … có 45% …"), số đứng trước hoặc sau tính trạng
  let males: {v: number; s: string}[] = [];
  for (const sentence of human ? [] : p.t.split(/\.(?!\d)|\?/)) {
    const nums = [...sentence.matchAll(/(?<![a-z\d,.])(\d+(?:,\d+)?)(?![a-z\d]|\s*cm)\s*%?/g)];
    if (nums.length !== 4 || !/\bduc\b/.test(sentence)) continue;
    const near = (after: boolean) => nums.map((m, i) => ({v: Number(m[1].replace(',', '.')), s: after ? sentence.slice(m.index! + m[0].length, nums[i + 1]?.index) : sentence.slice(i ? nums[i - 1].index! + nums[i - 1][0].length : 0, m.index)}));
    const full = (q: {s: string}[]) => new Set(q.map((g) => `${lan(g.s, 0)}${lan(g.s, 1)}`)).size === 4;
    const hit = [near(true), near(false)].find(full);
    if (hit) males = hit.sort((a, b) => b.v - a.v);
  }
  const fromMales = males.length ? Number((((males[2].v + males[3].v) / males.reduce((a, q) => a + q.v, 0)) * 100).toFixed(1)) : undefined;

  // đời bố mẹ
  const phase = males.length && traits.length > 1 ? (lan(males[0].s, 0) === lan(males[0].s, 1) ? 'AB/ab' : 'Ab/aB') : '';
  const father = /(?:vo|phu nu|me|co gai)[^.]{0,30}\bco (?:nguoi )?(?:bo|cha)\b([^,.;]*?)(?= lay| ket hon|[,.;]|$)/.exec(p.t)?.[1] ?? '';
  const sickDad = [0, 1].filter((k) => lan(father, k)).length;
  const pure = /dong hop|thuan chung/.test(fem);
  let p1 = xx[0] ?? (cheo ? 'Ab/aB' : deu ? 'AB/ab' : phase || (sickDad === 2 ? 'AB/ab' : sickDad === 1 ? 'Ab/aB' : pure ? `${xOf(fem)}/${xOf(fem)}` : test || has(p, /di hop/) ? 'AB/ab' : lan(fem, 0) && lan(fem, 1) && !/binh thuong/.test(fem) ? 'ab/ab' : 'AB/ab'));
  let p2: string | undefined = xy[0] ?? (test ? 'ab/Y' : !has(p, /giao tu/) || has(p, /\blai\b|\blay\b|ket hon|giao phoi/) ? `${xOf(male)}/Y` : undefined);
  // P thuần chủng → F₁ × F₁: cái F₁ nhận một X của mẹ và X của bố, đực F₁ nhận X của mẹ
  let f2 = false;
  if (has(p, /\bf2\b|\bf1\b[^.?]{0,30}(?:giao phoi|voi nhau)/) && (has(p, /thuan chung/) || (xx[0] && xx[0].slice(0, 2) === xx[0].slice(3)))) {
    const [xm, xf] = [(xx[0] ?? `${xOf(fem)}/`).slice(0, 2), (xy[0] ?? `${xOf(male)}/`).slice(0, 2)];
    [p1, p2, f2] = [xm <= xf ? `${xm}/${xf}` : `${xf}/${xm}`, `${xm}/Y`, true];
  }

  const given = freqOf(p);
  const asksF = has(p, /(?:tinh|xac dinh|\btim)[^.?]{0,40}(?:tan so|khoang cach|\bf\b)/);
  let f = given.f ?? (asksF ? undefined : fromMales);
  const trial = f === undefined && (asksF || has(p, /hoan vi|trao doi cheo/));
  f ??= trial ? 30 : 0;
  const hide = !written.length && !cheo && !deu && asksGene(p) && p1[0] + p1[1] !== p1.slice(3);
  if (hide) p1 = p1 === 'AB/ab' ? 'Ab/aB' : 'AB/ab';
  const used = given.used;
  p.nums.forEach((n) => males.some((q) => q.v === n.value) && used.add(n));
  const ills = [['mắt bình thường', 'mù màu'], ['máu đông bình thường', 'máu khó đông']];
  const r = drawn({kind: 'linkage', calc: true, onX: true, num: {f}, p1, ...(p2 ? {p2} : {}), letters: L, sex: ['cái', 'đực'], never: 'p2', fly: !human, ...(both ? {ills} : {}), ...(traits.length > 1 ? {traits} : {})} as unknown as Fig, used);
  if (hide) return askedBp(r, 'Con đực chỉ nhận một X của mẹ: với thẻ đang đặt, lớp con đực nào đông nhất? Có trùng đề không?');
  const tell = [
    trial ? 'Tần số hoán vị là thứ cần tìm hoặc đề chưa cho, thanh f chỉ đang đặt thử: kéo tới khi con đực của mô hình khớp điều đề cho.' : '',
    !trial && given.f === undefined && fromMales === undefined && !f ? 'Đề không nói hoán vị nên mô hình để hai gene đi liền nhau; kéo thanh f để xem khi có hoán vị.' : '',
    f2 ? 'Mô hình đang dựng phép lai F₁ × F₁ để xem đời F₂.' : '',
  ].filter(Boolean).join(' ');
  return tell ? {...r, tell} : r;
}

// ------------------------------------------------------------------ ba gene liên kết
/** số con đi kèm mỗi lớp kiểu hình: mã bit k = tính trạng trội của gene thứ k; thử cả lối "210 A-B-D-" lẫn "A-B-D-: 210" */
function classes(p: Problem): {counts: number[]; letters: string[]; used: Set<Num>; traits?: ReturnType<typeof traitsOf>} | null {
  const nums = [...p.raw.matchAll(/(?<![\p{L}\d,.])(\d{1,3}(?:\.\d{3})+|\d+)(?![\p{L}\d]|[.,]\d)(?!\s*(?:%|lớp|loại|kiểu|cặp|gene|gen|tính|cM))/gu)].map((m) => ({v: Number(m[1].replace(/\./g, '')), at: m.index!, end: m.index! + m[0].length}));
  if (nums.length < 6) return null;
  const traits = traitsOf(p);
  const symbols = (s: string) => [...s.matchAll(/(?<![\p{L}\d])(?:([A-Za-z])(?:[-_–]|\1)?){3}(?![\p{L}\d])/giu)].map((m) => {
    const units = [...m[0].matchAll(/([A-Za-z])(?:[-_–]|\1)?/gi)].map((u) => u[1]).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    return {key: units.join('').toUpperCase(), code: units.reduce((c, u, k) => c + (u === u.toUpperCase() ? 1 << k : 0), 0), distinct: new Set(units.map((u) => u.toLowerCase())).size === 3};
  }).filter((q) => q.distinct);
  const words = (s: string, last: boolean) => {
    let code = 0;
    for (const [k, q] of traits.entries()) {
      const hits = [...s.toLowerCase().matchAll(new RegExp(`(?<!\\p{L})(${q.d}|${q.r})(?!\\p{L})`, 'gu'))];
      const hit = hits[last ? hits.length - 1 : 0]?.[1];
      if (!hit) return null;
      if (hit === q.d) code += 1 << k;
    }
    return code;
  };
  const keys = [...new Set(symbols(p.raw).map((q) => q.key)), ...(traits.length === 3 ? [''] : [])];
  let best: {key: string; got: Map<number, number>} | null = null;
  for (const key of keys)
    for (const after of [true, false]) {
      const got = new Map<number, number>();
      nums.forEach((n, i) => {
        const seg = after ? p.raw.slice(n.end, nums[i + 1]?.at ?? p.raw.length) : p.raw.slice(nums[i - 1]?.end ?? 0, n.at);
        const found = key ? symbols(seg).filter((q) => q.key === key) : [];
        const code = key ? found[after ? 0 : found.length - 1]?.code : words(seg, !after);
        if (code !== undefined && code !== null && !got.has(code)) got.set(code, i);
      });
      if (!best || got.size > best.got.size) best = {key, got};
    }
  if (!best || best.got.size < 6) return null;
  const {got, key} = best;
  const missing = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => !got.has(c));
  if (missing.length && !(missing.length === 2 && missing[0] + missing[1] === 7)) return null;
  const counts = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => (got.has(c) ? nums[got.get(c)!].v : 0));
  const at = new Set([...got.values()].map((i) => nums[i].v));
  return {counts, letters: key ? [...key] : ['A', 'B', 'D'], used: new Set(p.nums.filter((n) => at.has(n.value))), ...(key ? (traits.length === 3 ? {traits} : {}) : {traits})};
}
/** bản đồ đề cho: khoảng cách từng cặp gene, hoặc trật tự kèm hai khoảng cách */
function mapOf(p: Problem): {letters: string[]; mid: number; d1: number; d2: number; used: Set<Num>} | null {
  const num = (s: string) => Number(s.replace(',', '.'));
  const pairs = [
    ...p.raw.matchAll(/(?<![\p{L}])([A-Z])\s*(?:và|-|–|—|cách|với)\s*(?:(?:gene|gen) )?([A-Z])(?![\p{L}])[^\dA-Z.;]{0,20}(\d+(?:,\d+)?)\s*(?:cM|%)/gu),
    ...p.raw.matchAll(/(?<![\p{L}])([A-Z])([A-Z])\s*(?:là|bằng|=|:)\s*(\d+(?:,\d+)?)\s*(?:cM|%)/gu),
  ].filter((m) => m[1] !== m[2]).map((m) => ({a: m[1], b: m[2], d: num(m[3])}));
  const order = /(?:trật tự|thứ tự|sắp xếp)[^.;?]{0,30}?(?<![\p{L}])([A-Z])\s*[-–—→]\s*([A-Z])\s*[-–—→]\s*([A-Z])(?![\p{L}])/u.exec(p.raw)?.slice(1);
  const letters = [...new Set([...(order ?? []), ...pairs.flatMap((q) => [q.a, q.b])])].sort();
  if (letters.length !== 3) return null;
  const dist = (a: string, b: string) => pairs.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a))?.d;
  let middle = order?.[1];
  if (!middle) {
    const far = pairs.length > 2 ? pairs.reduce((a, q) => (q.d > a.d ? q : a)) : null;
    // shortcut: chỉ hai khoảng cách thì coi gene chung là gene giữa (hai đoạn kề nhau); đề cho cách khác phải ghi thêm trật tự
    middle = far ? letters.find((c) => c !== far.a && c !== far.b) : letters.find((c) => pairs.every((q) => q.a === c || q.b === c));
  }
  if (!middle) return null;
  const [e1, e2] = letters.filter((c) => c !== middle);
  const cms = [...p.raw.matchAll(/(\d+(?:,\d+)?)\s*cM/gu)].map((m) => num(m[1]));
  const seq = order && pairs.length < 2 && cms.length === 2 ? (order[0] === e1 ? cms : [cms[1], cms[0]]) : null;
  const d1 = dist(e1, middle!) ?? seq?.[0];
  const d2 = dist(e2, middle!) ?? seq?.[1];
  if (!(d1! > 0 && d1! <= 50 && d2! > 0 && d2! <= 50)) return null;
  return {letters, mid: letters.indexOf(middle), d1: d1!, d2: d2!, used: new Set(p.nums.filter((n) => [...pairs.map((q) => q.d), ...cms].includes(n.value)))};
}
const fig3 = (fig: Record<string, unknown>, num: {d1: number; d2: number; c: number}, used: Set<Num>) => drawn({kind: 'linkage3', calc: true, num, ...fig} as unknown as Fig, used);
function linkage3(p: Problem): Reading | null {
  if (!has(p, /lien ket|cung (?:nam )?(?:tren )?(?:mot|1) (?:cap )?(?:nst|nhiem sac the)|trao doi cheo|hoan vi|ban do|trat tu|\bcm\b|lai phan tich|ba diem/) || has(p, /gioi tinh|(?:nst|nhiem sac the) x\b/)) return null;
  const arms = /(?<![\p{L}/])([A-Za-z]{3})\s?\/{1,2}\s?([A-Za-z]{3})(?![\p{L}/])/u.exec(p.raw);
  const armHap = (letters: string[]) => (arms && arms[1].toLowerCase() === arms[2].toLowerCase() && [...arms[1]].map((c) => c.toUpperCase()).sort().join('') === letters.join('') ? letters.reduce((h, c, k) => h + (arms[1].includes(c) ? 1 << k : 0), 0) : undefined);
  const data = has(p, /lai phan tich|dong hop[^.;]{0,30}\blan\b|giao tu|ba diem/) ? classes(p) : null;
  const found = data && threePoint(data.counts);
  if (data && found) {
    // trật tự, khoảng cách là thứ cần suy ra: luôn mở ở một cách thử khác đáp số
    const mid = found.mid === 1 ? 0 : 1;
    const hap = armHap(data.letters) ?? (found.hap === 7 ? 3 : 7);
    const d = [found.d1, found.d2].includes(20) ? 25 : 20;
    const r = fig3({letters: data.letters, mid, hap, counts: data.counts, ...(data.traits ? {traits: data.traits} : {})}, {d1: d, d2: d, c: 1}, data.used);
    return {...r, bp: {...r.bp, socraticQuestion: 'Trong đề, hai lớp nào đông nhất và hai lớp nào ít nhất? So hai cặp đó, gene nào đã đổi chỗ?'}, tell: 'Trật tự gene, khoảng cách và nhiễu là thứ cần tìm nên mô hình mới chỉ là một cách thử: đổi gene nằm giữa, kéo hai khoảng cách và hệ số trùng hợp tới khi số "thử" khớp số của đề.'};
  }
  const map = mapOf(p);
  if (!map) return null;
  const value = (re: RegExp) => {
    const m = re.exec(p.t);
    const hit = m && p.nums.find((n) => n.value === Number(m[1].replace(',', '.')));
    if (hit) map.used.add(hit);
    return m ? Number(m[1].replace(',', '.')) : undefined;
  };
  const cc = value(/he so trung hop[^0-9]{0,20}(\d+(?:[.,]\d+)?)/);
  const noise = value(/(?<!bao )\bnhieu\b(?: \(?i\)?)?\s*(?:=|la|bang|:)\s*(\d+(?:[.,]\d+)?)/);
  const none = has(p, /nhieu hoan toan|khong (?:xay ra |co )?trao doi cheo kep/);
  const c = none ? 0 : cc ?? (noise !== undefined ? 1 - noise : 1);
  if (!(c >= 0 && c <= 1)) return null;
  const hide = asksGene(p);
  const mid = hide ? (map.mid === 1 ? 0 : 1) : map.mid;
  const r = fig3({letters: map.letters, mid, hap: armHap(map.letters) ?? 7}, {d1: map.d1, d2: map.d2, c}, map.used);
  if (hide) return askedBp(r, 'Khoảng cách nào lớn nhất thì hai gene ấy đứng ở đâu? Đổi thẻ trật tự rồi đọc lại bản đồ.');
  const tell = cc === undefined && noise === undefined && !none && !has(p, /khong co nhieu/) ? 'Đề không cho hệ số trùng hợp nên mô hình coi hai chỗ trao đổi chéo độc lập (C = 1).' : '';
  return tell ? {...r, tell} : r;
}

// ------------------------------------------------------------------ chuỗi, lưới thức ăn
const SPECIES = 'cỏ|gián|thằn lằn|chuột đồng|chuột chũi|muỗi|ruồi|bướm|ong|kiến|mối|ốc|cua|lươn|cò|vịt|ngỗng|chồn|sóc|khỉ|gấu|linh miêu|trâu|cừu|lợn|kì nhông|tắc kè|cá rô|cá trê|cá chép|cá lóc|cá quả|rong|bèo|quả|hạt|ngao|sò|mực|hải cẩu|cá voi|chim cánh cụt|nhím|dơi|chim cắt|chim ưng|bọ ngựa|bọ cánh cứng|sâu đục thân|chim gõ kiến|chim ăn hạt|chim ăn thịt|cây gỗ lớn|cây bụi|cây cỏ|động vật ăn rễ cây|côn trùng|nòng nọc|bọ xít|diều|lúa|ngô|rau|tảo|thực vật phù du|cây xanh|thực vật|lá cây|châu chấu|cào cào|sâu ăn lá|sâu|thỏ|chuột|dê|nai|hươu|bò|ngựa vằn|linh dương|rệp|bọ rùa|động vật phù du|giáp xác|tôm|cá nhỏ|cá lớn|cá mập|cá|chim sâu|chim ăn sâu|chim|ếch|nhái|nhện|gà|cáo|mèo|rắn|chó sói|sói|cú|đại bàng|diều hâu|hổ|báo|sư tử|người|vi khuẩn|vi sinh vật|nấm|giun đất';
export const SP = new RegExp(`(?<![\\p{L}])(?:${SPECIES.split('|').sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`, 'giu');
const NEXT_SP = new RegExp(`^\\s+${SP.source}`, 'iu');
function food(p: Problem): Reading | null {
  if (!has(p, /thuc an|chuoi|luoi|an thit|\ban\b|->|→/)) return null;
  // máy nhận giọng không ghi dấu phẩy: hai loài đứng sát nhau là hai loài của một dãy, hoặc hết quan hệ này sang quan hệ khác
  const text = p.s.replace(/thức ăn/g, 'thức_ăn').replace(/->/g, '→').replace(SP, (m, at: number, all: string) => (NEXT_SP.test(all.slice(at + m.length)) ? `${m},` : m)).replace(/\s+(?=(?:nếu|hỏi|vì sao|tại sao)(?!\p{L}))/gu, '. ');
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
    // "chim sâu ăn sâu", "sâu ăn lá cây": mệnh đề chỉ có một chữ "ăn" thì đó là động từ, không phải phần của tên loài
    const told = /gồm|như sau|chuỗi/u.test(sentence) ? sentence : sentence.split(/(,| và )/).map((c) => ((c.match(/(?<![\p{L}_])ăn(?![\p{L}])/gu)?.length === 1 && !/là thức_ăn|(?<![\p{L}])bị(?![\p{L}])/u.test(c)) ? c.replace(/(?<![\p{L}_])ăn(?![\p{L}])/u, '§') : c)).join('');
    // "A, B là thức ăn của C, D": sau mỗi quan hệ, phần trước dấu phẩy đầu là vị ngữ, phần sau là chủ ngữ kế
    const re = /(là thức_ăn (?:của|cho)|bị(?= [^,]*? ăn)|§|(?<![\p{L}_])ăn(?! lá| sâu| thịt))/gu;
    const bits = told.split(re);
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
      else if (rel === 'ăn' || rel === '§') link(object, subject);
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
    return drawn({kind: 'chain', num: {}, names: order.map((i) => names[i]), ...(/bậc|sinh vật (?:tiêu thụ|sản xuất)/.test(p.s) ? {roles: 'asked'} : {})} as unknown as Fig, new Set(), sure);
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
    // chữ hoa, chữ thường chỉ còn ở đề gốc: "allele a là 0,2" khác "allele A là 0,2"
    const said = /(?:allele|alen|Allele|Alen)\s+([Aa])(?![\p{L}])\s*(?:là|bằng|=|:)?\s*(\d+(?:[.,]\d+)?)(?![\d/])\s*(%)?/u.exec(p.raw);
    // "1/10000" hay "4% số cá thể mang kiểu gene aa": phần kiểu hình lặn
    const frac = /(\d+)\s*\/\s*(\d{1,3}(?:[. ]\d{3})+|\d+)/.exec(p.raw);
    const LAN = /(?:kieu hinh lan|bi (?:benh|bach tang)|(?:kieu (?:gene|gen) |the )aa\b|mac benh)/;
    const after = p.nums.find((n) => n.fam === 'percent' && n.value <= 100 && new RegExp(`^[^.;,]{0,30}${LAN.source}`).test(n.after));
    const big = val(/(?:allele|alen|tan so) a (?:la|bang|=)?\s*$|\bp\s*(?:=|bang|la)\s*$/);
    const rec = val(/(?:kieu hinh lan|bi (?:benh|bach tang)|kieu (?:gene|gen) aa|\bq ?2)[^0-9]{0,20}$/);
    const small = p.nums.find((n) => n !== big && n.value <= 1 && /(?:allele|alen|va) a (?:la|bang|=)?\s*$|\bq\s*(?:=|bang|la)\s*$/.test(n.before));
    let pA: number | undefined;
    if (frac) {
      const share = Number(frac[1]) / Number(frac[2].replace(/[. ]/g, ''));
      if (!LAN.test(p.t) || !(share <= 1)) return null;
      pA = 1 - Math.sqrt(share);
      p.nums.forEach((n) => (n.text.includes(frac[1]) || n.text.includes(frac[2])) && used.add(n));
    } else if (said) {
      const value = Number(said[2].replace(',', '.')) / (said[3] ? 100 : 1);
      pA = said[1] === 'A' ? value : 1 - value;
      p.nums.forEach((n) => Math.abs(v(n) - value) < 1e-9 && used.add(n));
    } else if (after) {
      pA = 1 - Math.sqrt(v(after));
      used.add(after);
    } else     // "A là 0,6 và a là 0,4": chữ hoa, thường đã mất dấu hoa nên lấy theo thứ tự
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
    const f = (x: number) => Number(x.toFixed(6));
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
  const m = /([35])?\s*['’′]?\s*[-–.…]*\s*((?:[ATGCUX]\s*[-–]?\s*){9,})/.exec(p.raw);
  if (!m || !has(p, /mach|trinh tu|mrna|arn|codon|phien ma|dich ma|gene|\bgen\b/)) return null;
  // sách cũ viết C là X: "TAX GGA"
  const seq = m[2].replace(/[^ATGCUX]/g, '').replace(/X/g, 'C');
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
  const r = hit ? preset(hit[1], {}, new Set(), 1) : null;
  const n = /\b2n ?= ?(\d+)/.exec(p.t)?.[1];
  return r && n && n !== '4' && /BIO_(?:MITOSIS|MEIOSIS)/.test(hit![1]) ? {...r, tell: `Mô hình minh họa tế bào 2n = 4, đề cho 2n = ${n}.`} : r;
}

/**
 * Đề hỏi kiểu gene: thẻ suy ra từ lời đề không được đặt sẵn. Trội dị hợp đổi sang đồng hợp cùng kiểu hình, trội đồng hợp đổi sang dị hợp;
 * kiểu gene đề viết sẵn, nói rõ, hoặc buộc phải có theo kiểu hình (lặn, con đực XY, nhóm O, AB) thì giữ. Học sinh đổi thẻ tới khi có đứa con như đề.
 */
function onTrial(p: Problem, r: Reading | null): Reading | null {
  const fig = r?.bp.meta?.drawn as {kind: string; mode?: string; pick?: Record<string, string>} | undefined;
  if (!r || fig?.kind !== 'cross' || !fig.pick || !asksGene(p) || /X\s?[Aa]\s?(?:X\s?[Aa]|Y)\s*(?:x|×)/.test(p.raw)) return r;
  const written = [...p.raw.matchAll(TOKEN)].map((m) => genotype(m[1])?.g);
  const carrier = has(p, /di hop|mang (?:gene|gen|allele|alen)/);
  const given = (g: string) => written.includes(g) || (has(p, /dong hop troi/) && g === g.toUpperCase()) || (carrier && /^(?:Mm|[PQ]i|(?:Aa|Bb|Dd)+)$/.test(g));
  const swap = (g: string) => (fig.mode === 'x' ? {Mm: 'MM', MM: 'Mm'}[g] ?? g
    : fig.mode === 'abo' ? {Pi: 'PP', PP: 'Pi', Qi: 'QQ', QQ: 'Qi'}[g] ?? g
      : g.replace(/([ABD])([abd]|\1)/g, (_, up: string, other: string) => up + (other === up ? up.toLowerCase() : up)));
  const pick = Object.fromEntries(Object.entries(fig.pick).map(([k, g]) => [k, given(g) ? g : swap(g)]));
  if (JSON.stringify(pick) === JSON.stringify(fig.pick)) return r;
  return askedBp(cross({...fig, pick}, r.sure), 'Với hai thẻ đang đặt, đời con có đứa nào giống trong đề không? Nếu không, bố mẹ phải mang thêm allele nào?');
}

export function life(p: Problem): Reading | null {
  if (has(p, /tam giac|duong tron|ham so|phuong trinh duong|hinh chop|dien tro|mach dien|con lac|thau kinh|tieu cu|van toc|gia toc|lo xo|dao dong/)) return null;
  // đề đã nói gene nằm trên X và chỉ có bố mẹ, con: là bài lai, không phải bài đoán kiểu di truyền từ phả hệ
  const onX = has(p, /(?:tren|thuoc) (?:nst|nhiem sac the)(?: gioi tinh)? x\b/) && !has(p, /pha he|\bong\b|\bba (?:noi|ngoai)\b/);
  const two = linkage3(p) ?? linkX(p);
  if (two) return two;
  const more = crossMore(p) ?? geneMore(p);
  if (more) return more;
  if (twoOnX(p)) return pedigree(p);
  const bred = abo(p) ?? (onX ? sexLinked(p) : null);
  if (bred) return onTrial(p, bred);
  return linkage(p) ?? pedigree(p) ?? withSeen(p, onTrial(p, sexLinked(p) ?? mendel(p))) ?? food(p) ?? codons(p) ?? doubling(p) ?? growth(p) ?? limits(p) ?? hardy(p) ?? topic(p);
}
