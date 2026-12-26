/** Mạch điện tả bằng lời (nối tiếp, song song lồng nhau, đồng hồ, nguồn) → `Circuit` tự xếp chỗ. */
import {solve, subscript, type Circuit, type Part, type PartKind, type Pt} from '../circuit/netlist';
import {makeCircuitBlueprint} from '../circuit/scene';
import type {Reading} from './index';
import type {Num, Problem} from './text';

type Leaf = {t: 'leaf'; part: Omit<Part, 'a' | 'b'>};
type Node = Leaf | {t: 's' | 'p'; kids: Node[]};
type Tok = {k: 'name' | 'nt' | 'ss' | 'and' | 'open' | 'close' | 'group' | 'then'; key?: string; at: number};

const join = (t: 's' | 'p', kids: Node[]): Node => (kids.length === 1 ? kids[0] : {t, kids: kids.flatMap((k) => (k.t === t ? k.kids : [k]))});

// ------------------------------------------------------------------ xếp chỗ
const COL = 110;
const ROW = 70;
const size = (n: Node): [number, number] => {
  if (n.t === 'leaf') return [1, 1];
  const s = n.kids.map(size);
  const sum = (k: 0 | 1) => s.reduce((a, b) => a + b[k], 0);
  const max = (k: 0 | 1) => Math.max(...s.map((b) => b[k]));
  return n.t === 's' ? [sum(0), max(1)] : [max(0) + 0.3, sum(1)];
};
const pt = (x: number, y: number): Pt => ({x: Math.round(x), y: Math.round(y)});
function place(n: Node, x0: number, x1: number, y: number, c: Circuit): void {
  if (n.t === 'leaf') {
    const m = (x0 + x1) / 2;
    const [a, b] = [pt(m - 30, y), pt(m + 30, y)];
    c.parts.push({...n.part, a, b});
    c.wires.push([pt(x0, y), a], [b, pt(x1, y)]);
    return;
  }
  if (n.t === 's') {
    const total = size(n)[0];
    let x = x0;
    n.kids.forEach((k, i) => {
      const next = i === n.kids.length - 1 ? x1 : x + ((x1 - x0) * size(k)[0]) / total;
      place(k, x, next, y, c);
      x = next;
    });
    return;
  }
  // hai thanh dọc lùi vào trong để cụm song song kề nhau không chập nét
  const [l, r] = [x0 + 16, x1 - 16];
  c.wires.push([pt(x0, y), pt(l, y)], [pt(r, y), pt(x1, y)]);
  let row = y;
  let prev = y;
  n.kids.forEach((k) => {
    if (row !== prev) c.wires.push([pt(l, prev), pt(l, row)], [pt(r, prev), pt(r, row)]);
    place(k, l, r, row, c);
    prev = row;
    row += size(k)[1] * ROW;
  });
}
/** cây mạch ngoài ở trên, nguồn (cùng ampe kế, khóa ở mạch chính) ở hàng dưới */
export function layout(tree: Node, main: Leaf[]): Circuit {
  const [w, h] = size(tree);
  const W = Math.max(w, main.length + 0.3) * COL;
  const c: Circuit = {parts: [], wires: []};
  place(tree, 0, W, 0, c);
  const y = h * ROW + 20;
  place(join('s', main), 0, W, y, c);
  c.wires.push([pt(0, 0), pt(0, y)], [pt(W, 0), pt(W, y)]);
  return c;
}

// ------------------------------------------------------------------ đọc cấu trúc
/** danh sách token → cây; `then` ("rồi", "cả cụm này") gói mọi thứ phía trước thành một khối */
export function parseTree(toks: Tok[], leaf: (key: string) => Node, fallback: 'nt' | 'ss' | null): Node | null {
  let i = 0;
  let bad = false;
  const used = new Set<string>();
  const peek = () => toks[i]?.k;
  const atom = (): Node | null => {
    const t = toks[i];
    if (!t || t.k === 'close' || t.k === 'then') return null;
    i++;
    if (t.k === 'name') {
      if (used.has(t.key!)) return atom();
      used.add(t.key!);
      return leaf(t.key!);
    }
    if (t.k === 'open') {
      const e = chain();
      if (peek() === 'close') i++;
      return e ?? atom();
    }
    if (t.k === 'group') return expr() ?? atom();
    return atom();
  };
  const run = (op: 'ss', next: () => Node | null): Node | null => {
    const first = next();
    if (!first) return null;
    const kids = [first];
    while (peek() === op) {
      i++;
      const k = next();
      if (k) kids.push(k);
    }
    return join('p', kids);
  };
  const term = () => run('ss', atom);
  const expr = (): Node | null => {
    const first = term();
    if (!first) return null;
    const kids = [first];
    while (peek() === 'nt' || peek() === 'and' || peek() === 'name' || peek() === 'open' || peek() === 'group') {
      const t = toks[i];
      const implicit = t.k !== 'nt';
      if (t.k === 'nt' || t.k === 'and') i++;
      const k = term();
      if (!k) continue;
      // liệt kê suông không nói cách mắc thì theo cách mắc chung của đề
      if (implicit && !fallback) bad = true;
      if (implicit && fallback === 'ss') kids.push(join('p', [kids.pop()!, k]));
      else kids.push(k);
    }
    return join('s', kids);
  };
  const chain = (): Node | null => {
    let acc = expr();
    while (peek() === 'then') {
      i++;
      let op: 'nt' | 'ss' = fallback ?? 'nt';
      while (peek() === 'nt' || peek() === 'ss' || peek() === 'and') {
        const k = toks[i++].k;
        if (k !== 'and') op = k as 'nt' | 'ss';
      }
      const rhs = expr();
      if (rhs) acc = acc ? join(op === 'nt' ? 's' : 'p', [acc, rhs]) : rhs;
      else if (acc && peek() !== 'then') break;
    }
    return acc;
  };
  let tree = chain();
  while (i < toks.length) {
    i++;
    const rest = chain();
    if (rest) tree = tree ? join('s', [tree, rest]) : rest;
  }
  return bad ? null : tree;
}

/** "R1, R2 và R3 mắc song song" / "mắc nối tiếp R1, R2": danh sách đứng trước hoặc sau từ nối thành một khối */
function groupLists(toks: Tok[]): Tok[] {
  const isOp = (t?: Tok) => t?.k === 'nt' || t?.k === 'ss';
  const starts = (t?: Tok) => t?.k === 'name' || t?.k === 'open' || t?.k === 'group';
  const out: Tok[] = [];
  for (let i = 0; i < toks.length; i++) {
    if (toks[i].k !== 'name') {
      out.push(toks[i]);
      continue;
    }
    let j = i;
    while (toks[j + 1]?.k === 'and' && toks[j + 2]?.k === 'name') j += 2;
    const after = toks[j + 1];
    const lead = out[out.length - 1];
    const trailing = isOp(after) && !starts(toks[j + 2]);
    const leading = !trailing && j > i && isOp(lead) && !['name', 'close'].includes(out[out.length - 2]?.k ?? '') && !isOp(after);
    if (j > i && (trailing || leading)) {
      const op = trailing ? after! : lead!;
      if (leading) out.pop();
      out.push({k: 'open', at: toks[i].at});
      for (let m = i; m <= j; m += 2) {
        if (m > i) out.push({...op, at: toks[m].at});
        out.push(toks[m]);
      }
      out.push({k: 'close', at: toks[j].at});
      i = trailing ? j + 1 : j;
      continue;
    }
    for (let m = i; m <= j; m++) out.push(toks[m]);
    i = j;
  }
  return out;
}

const COUNT: Record<string, number> = {hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6};
const RE_COUNT = /(?<![a-z0-9])(hai|ba|bon|nam|sau|[2-6]) (?:chiec |cai |bong )?(dien tro|den|tu dien|tu)(?![a-z])/;
/** câu hỏi ở cuối không thuộc cách mắc */
const blank = (s: string) => ' '.repeat(s.length);
const noQuestion = (t: string) => t.replace(/(^|[.?!;,] )((?:tinh|hoi|tim|xac dinh|so sanh|cho biet|so chi|cuong do)(?![a-z])(?:[^.?!;]|\.\d)*)/g, (all, lead: string, q: string) => (/noi tiep|song song|mac |gom | nt |\/\//.test(q) ? all : lead + blank(q)));

interface Spec {
  kind: PartKind;
  value?: number;
  rated?: {u: number; p: number};
  r?: number;
  name?: string;
}
const LETTER: Partial<Record<PartKind, string>> = {resistor: 'R', lamp: 'Đ', capacitor: 'C', inductor: 'L', diode: 'D', led: 'LED', rheostat: 'Rb', motor: 'M', fuse: 'F'};
const WORDS: [RegExp, PartKind][] = [
  [/bien tro/, 'rheostat'], [/den led|diode phat quang/, 'led'], [/(?:bong )?den(?![a-z])(?! led)|bong(?= d\d)/, 'lamp'], [/cuon (?:day )?(?:thuan )?cam|cuon day/, 'inductor'],
  [/tu dien|tu(?= c\d?(?![a-z]))/, 'capacitor'], [/di ?ot|diode/, 'diode'], [/dong co/, 'motor'], [/cau chi/, 'fuse'],
];

/** đồ dùng điện: trong mạch là một điện trở có số ghi */
const HEATER = /ban (?:la|ui)(?![a-z])|bep dien|am dien|binh (?:dun|nong lanh)|noi com dien|lo suoi|may say|day dot/;

export function circuitFromText(p: Problem): Reading | null {
  const {t, raw, s} = p;
  if (/dien phan|dien cuc|dung dich|con lac|tu truong deu|dien truong/.test(t)) return null;
  const hasOp = /noi tiep|song song|(?<![a-z])nt(?![a-z])|\/\/|∥/.test(t);
  if (!/mach|mac |nguon|hieu dien the|dien ap|bong den|dien tro|(?<![a-z])r\d/.test(t) && !(HEATER.test(t) && p.nums.some((n) => n.fam === 'volt'))) return null;
  const used = new Set<Num>();
  const specs = new Map<string, Spec>();
  const use = (n: Num) => (used.add(n), n.si);
  const near = (n: Num, re: RegExp) => re.test(n.before.slice(-30));
  const prior = (n: Num) => n.before.split(/[,.;]/).pop() ?? '';

  // ---- nguồn
  const volts = p.nums.filter((n) => n.fam === 'volt');
  const powers = p.nums.filter((n) => n.fam === 'power');
  const ratings: {u: number; p: number; at: number; end: number}[] = [];
  for (const w of powers) {
    const u = volts.find((v) => !used.has(v) && Math.abs(v.at - w.at) < 22);
    if (u) ratings.push({u: use(u), p: use(w), at: Math.min(u.at, w.at), end: Math.max(u.end, w.end)});
  }
  // lõi chữ dính "6 V 3 W" thành "6 V3 W" (tưởng kí hiệu V3): đọc lại số ghi từ chữ gốc
  for (const m of raw.matchAll(/(\d+(?:[.,]\d+)?)\s*V(\d+(?:[.,]\d+)?)\s*W/g)) {
    const u = p.nums.find((v) => v.at === m.index && !used.has(v));
    if (u) ratings.push({u: (used.add(u), u.value), p: Number(m[2].replace(',', '.')), at: m.index, end: m.index + m[0].length});
  }
  ratings.sort((a, b) => a.at - b.at);
  const pins = /(?<![a-z0-9])(hai|ba|bon|nam|sau|\d+) (?:cuc |chiec )?pin(?![a-z])/.exec(t);
  const cells = pins ? COUNT[pins[1]] ?? Number(pins[1]) : 1;
  const acForm = /u\s*=\s*(\d+(?:[.,]\d+)?)\s*(√\s*\(?2\)?|căn(?: bậc)?(?: hai)?(?: của)? (?:2|hai))?\s*[.*×]?\s*(?:cos|cô ?sin|sin)\s*\(?\s*(\d+(?:[.,]\d+)?)\s*(?:π|pi)/.exec(s);
  const ac = !!acForm || /xoay chieu|hieu dung|cam khang|dung khang|tong tro/.test(t) || (volts.length > 0 && p.nums.some((n) => n.fam === 'freq'));
  let emf: number | undefined;
  let freq: number | undefined;
  if (acForm) {
    const n = (x: string) => Number(x.replace(',', '.'));
    emf = Number((n(acForm[1]) / (acForm[2] ? 1 : Math.SQRT2)).toPrecision(4));
    freq = n(acForm[3]) / 2;
    p.nums.filter((q) => q.at >= acForm.index && q.at < acForm.index + acForm[0].length).forEach(use);
  }
  const hz = p.nums.find((n) => n.fam === 'freq');
  if (ac && hz) freq = use(hz);
  const free = () => volts.filter((v) => !used.has(v));
  const eNum = free().find((n) => /^(?:e|xi)\d?$/.test(n.sym) || near(n, /suat dien dong|sdd|moi pin|pin [a-z ]{0,12}$/));
  const uNum = eNum ?? free().find((n) => /^u/.test(n.sym) || near(n, /hieu dien the|dien ap|nguon|acquy|ac quy/)) ?? free()[0];
  if (uNum && emf === undefined) emf = use(uNum);
  const isBattery = !!eNum || /suat dien dong|(?<![a-z])pin(?![a-z])|ac ?quy|dien tro trong/.test(t);

  // ---- điện trở, tụ, cuộn cảm: số nào của ai
  const toks: Tok[] = [];
  let inner: number | undefined;
  const omega = 2 * Math.PI * (freq ?? 50);
  const rawAt = (i: number) => raw[i] ?? '';
  /** kí hiệu linh kiện; "r" thường là điện trở trong */
  const NAME = /(?<![a-z0-9])(r[0-9xb]|rb|r|d[0-9]|c[0-9]?|l)(?![a-z0-9])/g;
  const named: {key: string; at: number; end: number; assign: boolean}[] = [];
  const masked = noQuestion(t);
  const hasLamp = /den(?![a-z])/.test(t);
  for (const m of masked.matchAll(NAME)) {
    let key = m[1];
    let end = m.index + key.length;
    const c = rawAt(m.index);
    if (key.length === 1 && c !== key.toUpperCase()) continue;
    // "R ba" đọc bằng chữ ở chỗ lõi chưa đổi sang R3
    const said = key === 'r' && /^ (mot|hai|ba)(?![a-z])/.exec(masked.slice(end));
    if (said) {
      key += COUNT[said[1]] ?? 1;
      end += said[0].length;
    }
    if (key[0] === 'd' && (!hasLamp || !/[đĐ]/.test(c))) continue;
    const assign = /^\s*(?:=|bang|la(?![a-z])|co gia tri)?\s*\d/.test(masked.slice(end));
    named.push({key, at: m.index, end, assign});
  }
  const kindOf = (key: string): PartKind => (key === 'rb' ? 'rheostat' : key[0] === 'r' ? 'resistor' : key[0] === 'd' ? 'lamp' : key[0] === 'c' ? 'capacitor' : 'inductor');
  named.forEach((n) => specs.has(n.key) || specs.set(n.key, {kind: kindOf(n.key), name: n.key === 'rb' || n.key === 'rx' ? `R${n.key[1]}` : (n.key[0] === 'd' ? 'Đ' : n.key[0].toUpperCase()) + subscript(n.key.slice(1))}));
  let auto = 0;
  const unnamed: {key: string; at: number}[] = [];
  const fresh = (kind: PartKind, at: number, spec: Partial<Spec> = {}) => {
    const key = `#${++auto}`;
    specs.set(key, {kind, ...spec});
    unnamed.push({key, at});
    return key;
  };
  for (const n of p.nums) {
    if (used.has(n) || !['ohm', 'cap', 'ind'].includes(n.fam)) continue;
    const before = prior(n);
    if (n.fam === 'ohm' && (/dien tro trong/.test(n.before.slice(-30)) || (n.sym === 'r' && rawAt(t.lastIndexOf('r', n.at)) === 'r'))) {
      inner = use(n);
      continue;
    }
    const reactance = n.fam === 'ohm' && (/cam khang|zl/.test(before) || n.sym === 'zl' ? 'inductor' : /dung khang|zc/.test(before) || n.sym === 'zc' ? 'capacitor' : null);
    // "mỗi đèn có điện trở 4 ôm" là điện trở của đèn, không thêm điện trở
    const ofLamp = n.fam === 'ohm' && /den(?![a-z])[^,.;]{0,25}dien tro/.test(n.before) && !/noi tiep|song song|va /.test(n.before.slice(n.before.lastIndexOf('den')));
    const kind: PartKind = reactance || (n.fam === 'cap' ? 'capacitor' : n.fam === 'ind' ? 'inductor' : ofLamp ? 'lamp' : 'resistor');
    const value = reactance === 'inductor' ? Number((n.si / omega).toPrecision(3)) : reactance === 'capacitor' ? Number((1e6 / (omega * n.si)).toPrecision(3)) : n.si;
    // kí hiệu đứng gần nhất phía trước số, cùng loại
    const owner = [...named].reverse().find((q) => q.end <= n.at && n.at - q.end <= 16 && /^\s*(?:=|bang|la|co gia tri|co dien tro|co dien dung|,)*\s*$/.test(t.slice(q.end, n.at)));
    if (owner) {
      specs.get(owner.key)!.value = value;
      use(n);
      continue;
    }
    if (/bien tro/.test(before)) {
      const key = named.find((q) => specs.get(q.key)!.kind === 'rheostat')?.key;
      if (key) specs.get(key)!.value = value;
      else fresh('rheostat', n.at, {value});
      use(n);
      continue;
    }
    // "R1, R2 lần lượt là 4 và 6": gán theo thứ tự cho kí hiệu cùng loại còn trống
    const empty = named.find((q) => specs.get(q.key)!.kind === kind && specs.get(q.key)!.value === undefined);
    if (empty) specs.get(empty.key)!.value = value;
    else fresh(kind, n.at, {value});
    use(n);
  }

  // ---- từ gọi linh kiện đứng một mình
  const words: {key: string; at: number}[] = [];
  for (const [re, kind] of WORDS) {
    for (const m of masked.matchAll(new RegExp(`(?<![a-z])(?:${re.source})`, 'g'))) {
      const end = m.index + m[0].length;
      const nx = named.find((q) => q.at >= end && q.at - end <= 6);
      if (nx) {
        if (kind === 'rheostat' || kind === 'lamp') specs.get(nx.key)!.kind = kind;
        continue;
      }
      if (kind === 'lamp' && /den(?![a-z])/.test(m[0]) && /sang|de $/.test(t.slice(Math.max(0, m.index - 4), m.index)) ) continue;
      // đã có linh kiện loại này sinh ra từ số, hoặc đã gọi một lần rồi nhắc lại
      const same = unnamed.find((u) => specs.get(u.key)!.kind === kind && Math.abs(u.at - m.index) < 45);
      if (same) continue;
      if (specs.size && [...specs.values()].some((q) => q.kind === kind) && !/(?:mot|them|va|voi) (?:bong |chiec |cai )?$/.test(t.slice(0, m.index))) continue;
      words.push({key: fresh(kind, m.index), at: m.index});
    }
  }
  const lamps = [...specs.values()].filter((q) => q.kind === 'lamp');
  lamps.forEach((l, i) => {
    const r = ratings[i] ?? ratings[0];
    if (!r) return;
    l.rated = {u: r.u, p: r.p};
    l.value = Number(((r.u * r.u) / r.p).toPrecision(4));
  });

  if (!lamps.length && !specs.size && ratings.length && HEATER.test(t)) fresh('resistor', ratings[0].at, {value: Number((ratings[0].u ** 2 / ratings[0].p).toPrecision(4))});
  if (emf === undefined && ratings.length && HEATER.test(t)) emf = ratings[0].u;

  // ---- "ba điện trở …": nhân bản theo số lượng khi đề không đặt tên từng cái
  const count = RE_COUNT.exec(t);
  const fallback: 'nt' | 'ss' | null = /noi tiep|(?<![a-z])nt(?![a-z])/.test(t) && !/song song|\/\//.test(t) ? 'nt' : /song song|\/\//.test(t) && !/noi tiep/.test(t) ? 'ss'
    // mạch xoay chiều R, L, C không nói cách mắc là nối tiếp; đề đang đọc dở thì tạm nối tiếp, nghe tới "song song" sẽ mắc lại
    : !hasOp && (p.live || (ac && new Set([...specs.values()].map((q) => q.kind)).size > 1)) ? 'nt' : null;
  let tree: Node | null = null;
  const leafOf = (key: string): Node => {
    const q = specs.get(key)!;
    return {t: 'leaf', part: {id: key, kind: q.kind, name: q.name ?? '', ...(q.value !== undefined ? {value: q.value} : {}), ...(q.rated ? {rated: q.rated} : {}), ...(q.kind === 'inductor' && (ac || /thuan cam|cam thuan/.test(t)) ? {r: 0} : {})}};
  };
  const N = count ? COUNT[count[1]] : 0;
  const countKind: PartKind = !count ? 'resistor' : count[2] === 'den' ? 'lamp' : count[2] === 'dien tro' ? 'resistor' : 'capacitor';
  if (count && !named.some((q) => specs.get(q.key)!.kind === countKind) && fallback) {
    const fam = countKind === 'capacitor' ? 'cap' : 'ohm';
    // "hai đèn … nối tiếp với điện trở 6 ôm": số của điện trở không phải của đèn
    const others0 = (n: Num) => countKind === 'lamp' && /(?:voi|va|them)(?: mot)? dien tro[^,.;]*$/.test(n.before);
    const listed = p.nums.filter((n) => (n.fam === fam && !others0(n)) || (n.fam === '' && n.at > count.index && n.at < (p.nums.find((q) => q.fam === fam)?.at ?? 0)));
    listed.forEach(use);
    // số của chính các linh kiện này đã lỡ sinh ra điện trở riêng ở bước trước
    unnamed.filter((u) => listed.some((n) => n.at === u.at)).forEach((u) => specs.delete(u.key));
    const values = listed.map((n) => (n.fam ? n.si : n.value));
    const proto = [...specs.values()].find((q) => q.kind === countKind);
    for (const [k, q] of specs) if (q.kind === countKind) specs.delete(k);
    const kids = Array.from({length: N}, (_, i) => {
      const own = countKind === 'lamp' ? ratings[i] : undefined; // "6 V 3 W và 6 V 6 W": mỗi đèn một số ghi
      specs.set(`n${i}`, {kind: countKind, value: own ? Number(((own.u * own.u) / own.p).toPrecision(4)) : values[i] ?? values[0] ?? proto?.value, rated: own ? {u: own.u, p: own.p} : proto?.rated});
      return leafOf(`n${i}`);
    });
    const others = [...specs.keys()].filter((k) => k[0] !== 'n').map(leafOf);
    tree = join('s', [join(fallback === 'ss' ? 'p' : 's', kids), ...others]);
  }

  // ---- đồng hồ và khóa: tách mệnh đề của chúng ra khỏi phần tả cách mắc
  let body = masked;
  const extras: {kind: 'ammeter' | 'voltmeter' | 'switch'; keys: string[]; par: boolean}[] = [];
  body = body.replace(/(?<![a-z])(ampe ?ke|von ?ke|khoa k|cong tac)(?![a-z])(?:(?!ampe ?ke|von ?ke|khoa k| va (?:dien tro|bong|den|tu |cuon|mot |nguon|bien tro))[^,.;])*/g, (m: string, word: string, at: number) => {
    extras.push({kind: word[0] === 'a' ? 'ammeter' : word[0] === 'v' ? 'voltmeter' : 'switch', keys: named.filter((q) => q.at > at && q.at < at + m.length).map((q) => q.key), par: /song song/.test(m)});
    return blank(m);
  });

  if (!tree) {
    // lần nhắc đã bị xóa cùng mệnh đề đồng hồ thì không tính
    const assignedOnly = (key: string) => named.filter((q) => q.key === key && body[q.at] !== ' ').every((q) => q.assign);
    named.forEach((q) => body[q.at] !== ' ' && (!q.assign || assignedOnly(q.key)) && toks.push({k: 'name', key: q.key, at: q.at}));
    unnamed.forEach((q) => body[q.at] !== ' ' && toks.push({k: 'name', key: q.key, at: q.at}));
    const scan = (re: RegExp, k: Tok['k']) => [...body.matchAll(re)].forEach((m) => toks.push({k, at: m.index}));
    scan(/noi tiep|(?<![a-z])nt(?![a-z])/g, 'nt');
    scan(/song song|\/\/|∥/g, 'ss');
    scan(/(?<![a-z])va(?![a-z])|,(?= )|(?<![a-z])voi(?![a-z])/g, 'and');
    scan(/[([{]/g, 'open');
    scan(/[)\]}]/g, 'close');
    scan(/(?<![a-z])(?:cum|nhom|gom|bo)(?![a-z])/g, 'group');
    scan(/(?<![a-z])(?:roi|sau do|tiep do|ca hai|ca cum|cum (?:nay|do)|doan (?:nay|do)|nhom (?:nay|do)|bo (?:nay|do)|tat ca)(?![a-z])/g, 'then');
    // "cụm này", "bộ đó" là gói lại phía trước, không phải mở cụm mới
    const thens = toks.filter((q) => q.k === 'then').map((q) => q.at);
    const clean = toks.filter((q) => !(q.k === 'group' && thens.some((a) => Math.abs(q.at - a) < 4))).sort((a, b) => a.at - b.at);
    // "mắc nối tiếp với": từ "với" sau từ nối không phải liệt kê
    const list = clean.filter((q, i) => !(q.k === 'and' && (['nt', 'ss', 'and', 'open'].includes(clean[i - 1]?.k) || ['nt', 'ss'].includes(clean[i + 1]?.k))));
    tree = parseTree(groupLists(list), leafOf, fallback);
  }
  if (!tree) return null;
  const leaves = (n: Node): string[] => (n.t === 'leaf' ? [n.part.id] : n.kids.flatMap(leaves));
  const all = leaves(tree);
  const values = [...specs.values()].some((q) => q.value !== undefined);
  if (!values && !(p.live && all.length) && !(hasOp && all.length > 1) && !(emf !== undefined && /mach/.test(t))) return null;
  if (emf === undefined && !values && !/mach/.test(t)) return null;

  // ---- ghép đồng hồ, khóa vào đúng chỗ
  const main: Leaf[] = [];
  let seq = 0;
  const gadget = (kind: PartKind, name: string): Leaf => ({t: 'leaf', part: {id: `g${++seq}`, kind, name}});
  const wrap = (n: Node, keys: string[], f: (x: Node) => Node): Node | null => {
    const have = leaves(n);
    if (keys.every((k) => have.includes(k)) && have.every((k) => keys.includes(k))) return f(n);
    if (n.t === 'leaf') return null;
    for (let i = 0; i < n.kids.length; i++) {
      const w = wrap(n.kids[i], keys, f);
      if (w) return {t: n.t, kids: n.kids.map((k, j) => (j === i ? w : k))};
    }
    // đoạn liền nhau trong chuỗi nối tiếp
    if (n.t === 's') {
      const hit = n.kids.map((k) => leaves(k).every((x) => keys.includes(x)));
      const a = hit.indexOf(true);
      const b = hit.lastIndexOf(true);
      if (a >= 0 && hit.slice(a, b + 1).every(Boolean)) return {t: 's', kids: [...n.kids.slice(0, a), f(join('s', n.kids.slice(a, b + 1))), ...n.kids.slice(b + 1)]};
    }
    return null;
  };
  let amps = 0;
  let switches = 0;
  for (const x of extras) {
    const keys = x.keys.filter((k) => all.includes(k));
    if (x.kind === 'voltmeter') {
      const m = gadget('voltmeter', 'V');
      tree = (keys.length && wrap(tree, keys, (n) => join('p', [n, m]))) || join('p', [tree, m]);
      continue;
    }
    // nhắc lại "số chỉ ampe kế", "đóng khóa K" không thêm cái mới
    if (x.kind === 'ammeter' ? amps && !keys.length : switches) continue;
    const m = x.kind === 'ammeter' ? gadget('ammeter', amps++ ? `A${subscript(String(amps))}` : 'A') : (switches++, gadget('switch', 'K'));
    const at: Node | null = keys.length ? wrap(tree, keys, (n) => join(x.par ? 'p' : 's', [n, m])) : null;
    if (at) tree = at;
    else main.push(m);
  }

  const src: Leaf = {t: 'leaf', part: {
    id: 'src', kind: ac ? 'ac' : isBattery ? 'battery' : 'terminals', name: ac ? 'u' : isBattery ? 'E' : 'U',
    ...(emf !== undefined ? {value: emf * (isBattery && cells > 1 && /moi pin/.test(t) ? cells : 1)} : {}),
    ...(inner !== undefined ? {r: inner * (cells > 1 && /moi pin/.test(t) ? cells : 1)} : {}),
    ...(freq !== undefined ? {f: freq} : {}), ...(cells > 1 ? {cells} : {}),
  }};
  // tên trống đánh số theo loại, từ trái sang
  const taken = new Set([...specs.values()].map((q) => q.name).filter(Boolean));
  const counter: Record<string, number> = {};
  const total: Record<string, number> = {};
  all.forEach((k) => !specs.get(k)!.name && (total[specs.get(k)!.kind] = (total[specs.get(k)!.kind] ?? 0) + 1));
  const rename = (n: Node): void => {
    if (n.t !== 'leaf') return n.kids.forEach(rename);
    if (n.part.name) return;
    const letter = LETTER[n.part.kind] ?? '';
    if (total[n.part.kind] === 1 && n.part.kind !== 'resistor' && !taken.has(letter)) n.part.name = letter;
    else {
      do counter[letter] = (counter[letter] ?? 0) + 1;
      while (taken.has(letter + subscript(String(counter[letter]))));
      n.part.name = letter + subscript(String(counter[letter]));
    }
  };
  rename(tree);
  const c = layout(tree, [src, ...main]);
  // đề cho dòng mạch chính mà không cho hiệu điện thế: chỉnh nguồn để mạch chạy đúng dòng ấy
  const amp = p.nums.filter((n) => n.fam === 'amp');
  if (emf === undefined && !ac && values && amp.length === 1 && !/qua (?:r|d|den|dien tro)/.test(amp[0].before.slice(-30))) {
    const st = Object.fromEntries(c.parts.map((q) => [q.id, {e: 1, r: q.id === 'src' ? inner ?? 0 : q.value ?? 10, closed: true}]));
    const one = Math.abs(solve(c, st).i.src);
    if (one > 1e-6) {
      c.parts.find((q) => q.id === 'src')!.value = Number((use(amp[0]) / one).toPrecision(4));
      emf = 1;
    }
  }
  return {bp: makeCircuitBlueprint(c), used, sure: values && emf !== undefined ? 2 : 1};
}
