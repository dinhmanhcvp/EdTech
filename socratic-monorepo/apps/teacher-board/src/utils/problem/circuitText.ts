/** Mạch điện tả bằng lời (nối tiếp, song song lồng nhau, đồng hồ, nguồn) → `Circuit` tự xếp chỗ. */
import {solve, subscript, type Circuit, type Part, type PartKind, type Pt} from '../circuit/netlist';
import {NOUN} from '../circuit/model';
import {makeCircuitBlueprint} from '../circuit/scene';
import type {Reading} from './index';
import type {Num, Problem} from './text';

type Leaf = {t: 'leaf'; part: Omit<Part, 'a' | 'b'>};
/** `at`: tên điểm của đề nằm giữa kids[i] và kids[i + 1] của đoạn nối tiếp */
type Node = Leaf | {t: 's' | 'p'; kids: Node[]; at?: (string | undefined)[]};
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
    // bộ pin nhiều dãy cần chỗ dài hơn một linh kiện thường
    // rows = 1: nguồn đặt tên riêng, hai bản cực sát nhau cho khỏi giống mạch hở
    const half = (n.part.rows ?? 1) > 1 ? Math.min(50, 24 + 9 * (n.part.cells ?? 1)) : n.part.rows === 1 ? 10 : 30;
    const [a, b] = [pt(m - half, y), pt(m + half, y)];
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
      if (n.at?.[i]) c.marks!.push({at: pt(next, y), name: n.at[i]!, n: [0, -1]});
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
function layout(tree: Node, main: Node, ends?: [string?, string?]): Circuit {
  const [w, h] = size(tree);
  const W = Math.max(w, size(main)[0] + 0.3) * COL;
  const c: Circuit = {parts: [], wires: [], marks: []};
  place(tree, 0, W, 0, c);
  const y = h * ROW + 20 + rowsDrop(main);
  place(main, 0, W, y, c);
  c.wires.push([pt(0, 0), pt(0, y)], [pt(W, 0), pt(W, y)]);
  if (ends?.[0]) c.marks!.push({at: pt(0, 0), name: ends[0], n: [-1, 0]});
  if (ends?.[1]) c.marks!.push({at: pt(W, 0), name: ends[1], n: [1, 0]});
  return c;
}
const rowsDrop = (n: Node): number => (n.t === 'leaf' ? ((n.part.rows ?? 1) - 1) * 14 : Math.max(...n.kids.map(rowsDrop)));

/** mạch cầu: hai hàng ngang P–M–N' và P–Q–N', nhánh cầu dựng đứng từ M xuống Q, nguồn ở dưới cùng */
function bridgeLayout([pm, mn, pq, qn]: Node[], mid: Leaf[], main: Node, [P, N, M, Q]: (string | undefined)[]): Circuit {
  const arms = [pm, mn, pq, qn].map(size);
  const W = Math.max(2 * Math.max(...arms.map((a) => a[0])), size(main)[0] + 0.3, 2.6) * COL;
  const low = Math.max(Math.max(arms[0][1], arms[1][1]) * ROW + 60, 120 * mid.length);
  const y = low + Math.max(arms[2][1], arms[3][1]) * ROW + 20 + rowsDrop(main);
  const c: Circuit = {parts: [], wires: [], marks: []};
  place(pm, 0, W / 2, 0, c);
  place(mn, W / 2, W, 0, c);
  place(pq, 0, W / 2, low, c);
  place(qn, W / 2, W, low, c);
  let from = pt(W / 2, 0);
  mid.forEach(({part}, i) => {
    const m = (low * (2 * i + 1)) / (2 * mid.length);
    const [a, b] = [pt(W / 2, m - 30), pt(W / 2, m + 30)];
    c.parts.push({...part, a, b});
    c.wires.push([from, a]);
    from = b;
  });
  c.wires.push([from, pt(W / 2, low)]);
  place(main, 0, W, y, c);
  for (const x of [0, W]) c.wires.push([pt(x, 0), pt(x, low)], [pt(x, low), pt(x, y)]);
  const mark = (name: string | undefined, x: number, my: number, n: [number, number]) => name && c.marks!.push({at: pt(x, my), name, n});
  mark(P, 0, low / 2, [-1, 0]);
  mark(N, W, low / 2, [1, 0]);
  mark(M, W / 2, 0, [0, -1]);
  mark(Q, W / 2, low, [0, 1]);
  return c;
}

// ------------------------------------------------------------------ mạch kể theo điểm (đồ thị các nút)
type Edge = {a: string; b: string; n: Node};
const reverse = (n: Node): Node => (n.t === 'leaf' ? n : n.t === 'p' ? {...n, kids: n.kids.map(reverse)} : {t: 's', kids: [...n.kids].reverse().map(reverse), at: n.kids.slice(1).map((_, i) => n.at?.[i]).reverse()});
const flipE = (e: Edge): Edge => ({a: e.b, b: e.a, n: reverse(e.n)});
const chainE = (x: Edge, y: Edge): Edge => {
  const part = (n: Node): [Node[], (string | undefined)[]] => (n.t === 's' ? [n.kids, n.kids.slice(1).map((_, i) => n.at?.[i])] : [[n], []]);
  const [[k1, a1], [k2, a2]] = [part(x.n), part(y.n)];
  return {a: x.a, b: y.b, n: {t: 's', kids: [...k1, ...k2], at: [...a1, x.b, ...a2]}};
};
type Net = {P: string; N: string; before: Edge[]; after: Edge[]; tree?: Node; arms?: Node[]; mids?: string[]};
/** gộp nối tiếp, song song giữa hai cực; còn đúng năm cạnh hình cầu thì trả bốn nhánh và nhánh giữa (`arms[4]`); không thì null */
function reduce(edges: Edge[], P: string, N: string): Net | null {
  let es = [...edges];
  const before: Edge[] = [];
  const after: Edge[] = [];
  const at = (k: string) => es.filter((e) => e.a === k || e.b === k);
  const from = (e: Edge, k: string) => (e.a === k ? e : flipE(e));
  const to = (e: Edge, k: string) => (e.b === k ? e : flipE(e));
  for (;;) {
    const pair = es.flatMap((x, i) => es.slice(i + 1).filter((y) => (x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a)).map((y) => [x, y]))[0];
    if (pair) {
      const [x, y] = pair;
      const list = (n: Node) => (n.t === 'p' ? n.kids : [n]);
      es = es.filter((e) => e !== y).map((e) => (e === x ? {a: x.a, b: x.b, n: {t: 'p', kids: [...list(x.n), ...list(from(y, x.a).n)]} as Node} : e));
      continue;
    }
    const mid = es.flatMap((e) => [e.a, e.b]).find((k) => k !== P && k !== N && at(k).length === 2);
    if (mid) {
      const [x, y] = at(mid);
      es = [...es.filter((e) => e !== x && e !== y), chainE(to(x, mid), from(y, mid))];
      continue;
    }
    // điện trở mắc nối tiếp ở mạch chính: chuyển xuống hàng nguồn
    if (es.length > 1 && at(P).length === 1) {
      const e = from(at(P)[0], P);
      es = es.filter((q) => q !== at(P)[0]);
      before.unshift(e);
      P = e.b;
      continue;
    }
    if (es.length > 1 && at(N).length === 1) {
      const e = to(at(N)[0], N);
      es = es.filter((q) => q !== at(N)[0]);
      after.push(e);
      N = e.a;
      continue;
    }
    break;
  }
  const net = {P, N, before, after};
  if (es.length === 1 && [es[0].a, es[0].b].includes(P) && [es[0].a, es[0].b].includes(N)) return {...net, tree: from(es[0], P).n};
  const inner = [...new Set(edges.flatMap((e) => [e.a, e.b]))].filter((k) => k !== P && k !== N && at(k).length);
  if (es.length !== 5 || inner.length !== 2) return null;
  const [M, Q] = inner;
  const get = (a: string, b: string) => es.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
  const five = [[P, M], [M, N], [P, Q], [Q, N], [M, Q]].map(([a, b]) => ((e) => e && from(e, a).n)(get(a, b)));
  return five.every(Boolean) ? {...net, arms: five as Node[], mids: [M, Q]} : null;
}

/** "giữa hai điểm A và M", "vào hai điểm M, B", "giữa MN" */
const PAIR = /(?<![a-z])(?:giua|vao(?= (?:hai |2 )?(?:diem|nut))) (?:(?:hai|2) )?(?:diem |nut |dau )?([a-z])(?: va | ?[,-] ?| )?([a-z])(?![a-z0-9])/g;
const SOURCE_BEFORE = /(?:hieu dien the|dien ap|nguon(?: dien)?|(?<![a-z])u)(?: [a-z0-9]+){0,4} ?$/;
/** "đặt vào hai điểm A, B hiệu điện thế 12 V" */
const SOURCE_AFTER = /^ ?(?:cua (?:doan )?mach(?: dien)? )?(?:(?:co|dat|duoc dat|mac|noi|la) )?(?:mot |bang )?(?:hieu dien the|dien ap|nguon)/;
/** hai điểm nối nguồn */
function terminalsOf(t: string, raw: string): [string, string] | null {
  const two = '([a-z])(?: va | ?[,-] ?| )?([a-z])(?![a-z0-9])';
  // không vượt qua dấu phẩy hay tên linh kiện: "nguồn 12 V, R1 mắc giữa A và C" không phải nguồn nối A với C
  const hit = new RegExp(`(?:nguon|hieu dien the|dien ap|(?<![a-z])u ?=)(?:(?!(?<![a-z])r ?\\d|den|bien tro)[^.;,]){0,30}?(?:vao|giua) (?:(?:hai|2) )?(?:diem |dau )?${two}`).exec(t)
    ?? new RegExp(`giua (?:(?:hai|2) )?(?:diem |dau )?${two} ?(?:(?:co|dat|duoc dat|mac|noi|la) )?(?:mot )?(?:hieu dien the|dien ap|nguon)`).exec(t)
    ?? new RegExp(`(?:dat|noi) vao (?:(?:hai|2) )?(?:diem |dau )?${two}[^.;]{0,20}?(?:hieu dien the|dien ap|nguon)`).exec(t)
    ?? /(?<![a-z])(?:hai dau|doan mach|mach dien) ([a-z])(?: va |, ?)?([a-z])(?![a-z0-9])/.exec(t);
  const u = /(?<![A-Za-z])U ?([A-Z]) ?([A-Z])(?![A-Za-z])/.exec(raw);
  const pair = hit ? [hit[1], hit[2]] : u ? [u[1], u[2]] : null;
  return pair && pair[0].toUpperCase() !== pair[1].toUpperCase() ? [pair[0].toUpperCase(), pair[1].toUpperCase()] : null;
}
/** các cụm "giữa X và Y" nói về cách mắc linh kiện (không phải về nguồn hay số đo) */
const pairsOf = (t: string) => [...t.matchAll(PAIR)].filter((m) => !SOURCE_BEFORE.test(t.slice(0, m.index)) && !SOURCE_AFTER.test(t.slice(m.index + m[0].length))).map((m) => ({at: m.index, end: m.index + m[0].length, a: m[1].toUpperCase(), b: m[2].toUpperCase()}));
type Mention = {key: string; at: number};
/** linh kiện nào nằm giữa hai điểm nào: tên đứng ngay trước cụm "giữa…" trong cùng câu, không có thì đứng sau */
function assign(t: string, pairs: ReturnType<typeof pairsOf>, mentions: Mention[]): Map<string, [string, string]> | null {
  const got = new Map<string, [string, string]>();
  let prev = 0;
  for (let i = 0; i < pairs.length; i++) {
    const q = pairs[i];
    const next = pairs[i + 1]?.at ?? t.length;
    const free = mentions.filter((m) => !got.has(m.key));
    let take = free.filter((m) => m.at >= prev && m.at < q.at && !/[.;?]/.test(t.slice(m.at, q.at)));
    // "R2 và R3 mắc song song giữa M và B": cả cụm; không thì chỉ cái đứng sát nhất
    if (!/song song/.test(t.slice(prev, q.at))) take = take.slice(-1);
    let end = q.end;
    // "…, giữa M và N có R5": cái đứng trước đã qua dấu phẩy thì cái được gọi ngay sau mới là của hai điểm này
    const said = /^ (?:co|mac|la)(?![a-z])/.test(t.slice(q.end)) && take.some((m) => /, /.test(t.slice(m.at, q.at))) && free.some((m) => m.at >= q.end && m.at - q.end < 20);
    if (!take.length || said) {
      const after = free.filter((m) => m.at >= q.end && m.at < next);
      take = after.slice(0, 1);
      // "giữa M và B mắc R2 song song R3": cả cụm cùng nằm giữa hai điểm
      const seg = t.slice(q.end, next).split(/[.;?]/)[0];
      if (/song song/.test(seg)) take = after.filter((m) => m.at < q.end + seg.length);
      else if (/noi tiep/.test(seg) && after.filter((m) => m.at < q.end + seg.length).length > 1) return null;
    }
    for (const m of take) {
      got.set(m.key, [q.a, q.b]);
      end = Math.max(end, m.at + 1);
    }
    prev = end;
  }
  return got;
}

/** số lượng đọc bằng chữ hay chữ số */
const HOWMANY = '(\\d+|hai|ba|bon|nam|sau|bay|tam|chin|muoi)';
const many = (w: string) => COUNT[w] ?? ({bay: 7, tam: 8, chin: 9, muoi: 10} as Record<string, number>)[w] ?? Number(w);
const CELL = '(?:pin|ac ?quy)';
/** đề nói từ hai nguồn trở lên: khi ấy "nguồn" đếm như pin */
const SEVERAL = /(?<![a-z0-9])(?:hai|ba|bon|nam|sau|bay|tam|chin|muoi|[2-9]|1\d|cac|nhieu|moi) nguon(?![a-z])/;
const cellOf = (t: string) => (SEVERAL.test(t) ? '(?:pin|ac ?quy|(?<!cuc )nguon(?: dien)?)' : CELL);
/**
 * Bộ pin có nhiều dãy song song: `rows` dãy, mỗi dãy `per` pin. Kèm đề đã che các chữ "song song", "nối tiếp" nói về pin để không lẫn vào mạch ngoài.
 * null: không phải bộ pin nhiều dãy; false: đúng là nhiều dãy nhưng không đọc được số hay vẽ không nổi, không dựng.
 */
function cellBank(t: string): {rows: number; per: number; t: string} | null | false {
  const CELL = cellOf(t);
  if (!new RegExp(`(?<![a-z])${CELL}(?![a-z])`).test(t)) return null;
  /** đứng sau "pin / dãy" mà chưa có tên tải nào xen vào là nói về bộ nguồn */
  const ofBank = (at: number) => {
    const lead = t.slice(0, at);
    const last = [...lead.matchAll(new RegExp(`(?<![a-z])(?:${CELL}|day|hang|bo nguon|nguon)(?![a-z])`, 'g'))].pop();
    return !!last && !/(?<![a-z])(?:den|bong|dien tro(?! trong)|r ?\d|bien tro|mach ngoai)/.test(lead.slice(last.index));
  };
  const links = [...t.matchAll(/song song|noi tiep/g)].filter((m) => ofBank(m.index));
  const rowsSaid = [...t.matchAll(new RegExp(`(?<![a-z0-9])${HOWMANY} (?:day|hang|nhanh)(?![a-z])`, 'g'))].find((m) => ofBank(m.index));
  if (!rowsSaid && !links.some((m) => m[0] === 'song song') && !/hon hop doi xung/.test(t)) return null;
  const perSaid = new RegExp(`(?:moi|mot) (?:day|hang|nhanh)[^,.;]{0,20}?(?<![a-z0-9])${HOWMANY} (?:cuc |chiec )?(?:${CELL}|nguon)`).exec(t);
  const all = [...t.matchAll(new RegExp(`(?<![a-z0-9])${HOWMANY} (?:cuc |chiec )?${CELL}`, 'g'))].find((m) => !perSaid || m.index < perSaid.index || m.index > perSaid.index + perSaid[0].length);
  const rows = rowsSaid ? many(rowsSaid[1]) : all ? many(all[1]) : 0;
  const per = perSaid ? many(perSaid[1]) : !rowsSaid ? 1 : all ? many(all[1]) / rows : 0;
  // shortcut: vẽ được tối đa 6 dãy, mỗi dãy 8 pin; đông hơn thì chữ và pin chồng nhau
  if (!(rows > 1 && rows <= 6 && Number.isInteger(per) && per >= 1 && per <= 8)) return false;
  return {rows, per, t: links.reduce((s, m) => s.slice(0, m.index) + blank(m[0]) + s.slice(m.index + m[0].length), t)};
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

/** số ôm trong dãy "… điện trở trong … lần lượt …" là điện trở trong, theo thứ tự */
function innerOf(nums: Num[]): Num[] {
  return nums.filter((n) => {
    const head = n.list?.head ?? '';
    if (n.fam !== 'ohm' || !/dien tro trong/.test(head)) return false;
    if (!/mach ngoai|dien tro(?! trong)/.test(head)) return true;
    // kể cả điện trở ngoài trong cùng dãy: lấy theo thứ tự được gọi tên
    const ohms = nums.filter((q) => q.list === n.list && q.fam === 'ohm');
    return n === ohms[head.search(/dien tro trong/) < head.search(/mach ngoai|dien tro(?! trong)/) ? 0 : ohms.length - 1];
  });
}

/**
 * Hai nguồn trở lên được đặt tên (E1, E2…): suất điện động và điện trở trong của từng cái.
 * null: đề không đặt tên như thế; false: có mà thiếu số, không dựng.
 */
function namedSources(p: Problem): {list: {e: Num; r?: Num; k: string}[]; own: Set<number>} | null | false {
  const {raw, t} = p;
  let names = [...new Set([...t.matchAll(/(?<![a-z0-9])(?:e|xi) ?([1-9])(?![a-z0-9])/g)].map((m) => m[1]))].sort();
  // "hai nguồn có suất điện động lần lượt …": đề không đặt tên thì đánh số theo thứ tự kể
  const listed = names.length ? [] : p.nums.filter((n) => n.fam === 'volt' && /suat dien dong/.test(n.list?.head ?? ''));
  if (listed.length > 1 && SEVERAL.test(t)) names = listed.map((_, i) => String(i + 1));
  if (names.length < 2) return null;
  const E = new Map<string, Num>();
  const R = new Map<string, Num>();
  const own = new Set<number>();
  const sub = (k: string) => (k ? subscript(k) : '');
  /** "E1 = E2 = 6 V": mọi tên đứng liền trước số */
  const chain = (n: Num, name: string) => {
    const run = new RegExp(`(?:(?<![a-z0-9])(?:${name}) ?\\d? ?(?:=|bang|la) ?)+$`).exec(t.slice(0, n.at));
    return run ? [...run[0].matchAll(new RegExp(`(?:${name}) ?(\\d?)`, 'g'))].map((m) => ({k: m[1], at: run.index + m.index})) : [];
  };
  const relabel = (n: Num, letter: string, ks: {k: string}[]) => ([n.sym, n.text] = ['', `${ks.map((x) => letter + sub(x.k)).join(' = ')} = ${n.text}`]);
  let eEnd = -1;
  /** kí hiệu đã nối sẵn từ danh sách "…lần lượt" */
  const tied = (n: Num, re: RegExp) => (n.symAt !== undefined && re.test(n.sym) ? [{k: n.sym.slice(-1), at: n.symAt}] : []);
  const inOrder = innerOf(p.nums);
  for (const n of p.nums) {
    let es = n.fam === 'volt' ? chain(n, 'e|xi') : [];
    if (n.fam === 'volt' && !es.length) es = tied(n, /^e[1-9]$/);
    if (!es.length && listed.includes(n)) es = [{k: names[listed.indexOf(n)], at: -1}];
    if (es.length) {
      es.forEach((x) => E.set(x.k, n));
      relabel(n, 'E', es);
      eEnd = n.end;
      continue;
    }
    // không tên: điện trở trong kể trong dãy đi theo thứ tự nguồn
    const k = inOrder.indexOf(n);
    if (k >= 0 && k < names.length && !chain(n, 'r').length && !tied(n, /^r[1-9]$/).length) {
      R.set(names[k], n);
      relabel(n, 'r', [{k: names[k]}]);
      continue;
    }
    let rs = n.fam === 'ohm' || n.fam === '' ? chain(n, 'r') : [];
    if (n.fam === 'ohm' && !rs.length) rs = tied(n, /^r[1-9]$/);
    // "r" thường là điện trở trong; đề gõ toàn chữ thường thì chỉ nhận khi nó đứng ngay sau E
    const inner = rs.length && rs.every((x) => raw[x.at] === 'r') && (/R/.test(raw) || (eEnd >= 0 && /^[\s,;v]*(?:va |co dien tro trong )?$/.test(t.slice(eEnd, rs[0].at))));
    if (!inner) continue;
    rs.forEach((x) => (R.set(x.k, n), own.add(x.at)));
    n.fam = 'ohm';
    relabel(n, 'r', rs);
    eEnd = n.end;
  }
  if (!names.every((k) => E.has(k))) return false;
  return {list: names.map((k) => ({k, e: E.get(k)!, r: R.get(k) ?? R.get('')})), own};
}

export function circuitFromText(p: Problem): Reading | null {
  const {raw, s} = p;
  const multi = namedSources(p);
  if (multi === false) return null;
  const bank = multi ? null : cellBank(p.t);
  if (bank === false) return null;
  let t = bank?.t ?? p.t;
  const CELL = cellOf(t);
  // nhiều nguồn mà không phải bộ song song, không đặt tên: chỉ dựng khi là các nguồn giống nhau nối tiếp
  const several = SEVERAL.test(t);
  if (several && !multi && !bank && !(/noi tiep/.test(t) && /giong nhau|moi (?:nguon|pin)/.test(t) && !/xung doi|cuc duong[^.;]{0,25}cuc duong/.test(t))) return null;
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
  const pins = new RegExp(`(?<![a-z0-9])${HOWMANY} (?:cuc |chiec )?${CELL}(?![a-z])`).exec(t);
  const cells = pins ? many(pins[1]) : 1;
  let eachCell = new RegExp(`moi ${CELL}`).test(t);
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
  // "hiệu điện thế giữa hai đầu R1 là 8 V" trong mạch từ hai điện trở: số đo trên linh kiện, không phải nguồn
  const two = new Set(t.match(/(?<![a-z0-9])r ?\d/g)?.map((x) => x.replace(' ', ''))).size > 1;
  let across: {n: Num; key: string} | undefined;
  for (const v of volts) {
    const m = two && /(?:hieu dien the|dien ap)[^,.;]{0,12}(?:hai dau|giua|tren)(?: dien tro| bong den| den)? ?(r|d) ?(\d)[^,.;]{0,8}$/.exec(v.before);
    if (m && !used.has(v)) across = {n: v, key: m[1] + m[2]};
  }
  const free = () => volts.filter((v) => !used.has(v) && v !== across?.n);
  const eNum = free().find((n) => /^(?:e|xi)\d?$/.test(n.sym) || near(n, /suat dien dong|sdd|moi pin|pin [a-z ]{0,12}$/));
  const uNum = eNum ?? free().find((n) => /^u/.test(n.sym) || near(n, /hieu dien the|dien ap|nguon|acquy|ac quy/)) ?? free()[0];
  if (uNum && emf === undefined) emf = use(uNum);
  // "ba nguồn giống nhau E = 1,5 V": số ấy là của một nguồn
  if (several && !multi && eNum && /giong nhau/.test(t)) eachCell = true;
  multi?.list.forEach((q) => (use(q.e), q.r && use(q.r)));
  if (multi) emf = multi.list[0].e.si;
  const isBattery = !!multi || several || !!bank || !!eNum || /suat dien dong|(?<![a-z])pin(?![a-z])|ac ?quy|dien tro trong/.test(t);

  // ---- điện trở, tụ, cuộn cảm: số nào của ai
  const toks: Tok[] = [];
  let inner: number | undefined;
  // "mỗi pin 1,5 V – 0,6 Ω": số ôm sau số vôn của pin là điện trở trong
  if ((bank || eachCell) && uNum) {
    const r = p.nums.find((n) => n.fam === 'ohm' && n.at > uNum.at && n.at - uNum.end < 45 && !/(?<![a-z])(?:r ?\d|den|bong|dien tro(?! trong))/.test(t.slice(uNum.end, n.at)));
    if (r) inner = use(r);
  }
  const listedInner = multi ? [] : innerOf(p.nums);
  const omega = 2 * Math.PI * (freq ?? 50);
  const rawAt = (i: number) => raw[i] ?? '';
  /** kí hiệu linh kiện; "r" thường là điện trở trong */
  const NAME = /(?<![a-z0-9])(r[0-9xb]|rb|r|d[0-9]|c[0-9]?|l)(?![a-z0-9])/g;
  const named: {key: string; at: number; end: number; assign: boolean}[] = [];
  const masked = noQuestion(t);
  let body0 = masked;
  const hasLamp = /den(?![a-z])/.test(t);
  for (const m of masked.matchAll(NAME)) {
    let key = m[1];
    let end = m.index + key.length;
    if (multi && multi.own.has(m.index)) continue;
    const c = rawAt(m.index);
    if (key.length === 1 && c !== key.toUpperCase() && !(multi && key === 'r')) continue;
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
  // cách mắc các nguồn: chữ "nối tiếp / song song" đứng trước tải đầu tiên; che đi để không lẫn vào mạch ngoài
  let arrange: 's' | 'p' = 's';
  let back = false;
  if (multi) {
    const load = Math.min(t.length, ...named.map((q) => q.at), t.search(/mach ngoai|bien tro|(?<![a-z])den(?![a-z])|dien tro(?! trong)/) >>> 0);
    const links = [...t.matchAll(/noi tiep|song song|xung doi|(?<![a-z])nt(?![a-z])/g)].filter((m) => m.index < load);
    const ways = new Set(links.map((m) => (m[0] === 'song song' ? 'p' : 's')));
    if (ways.size !== 1) return null;
    arrange = [...ways][0] as 's' | 'p';
    back = arrange === 's' ? /xung doi|xung cuc|cuc duong(?:(?!cuc)[^.;]){0,25}cuc duong|cuc am(?:(?!cuc)[^.;]){0,25}cuc am/.test(t) : /nguoc cuc|xung cuc/.test(t);
    // hai nguồn song song mà thiếu điện trở trong thì không giải được
    if (arrange === 'p' && (/xung doi/.test(t) || multi.list.some((q) => !q.r))) return null;
    t = links.reduce((x, m) => x.slice(0, m.index) + blank(m[0]) + x.slice(m.index + m[0].length), t);
    body0 = noQuestion(t);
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
  // "R1 = 5, R2 = 10 Ω": số trần ngay sau "R =" cũng là ôm (đổi luôn họ của số để hình được ghi nó)
  for (const n of p.nums) if (n.fam === '' && named.some((q) => q.key[0] === 'r' && q.key !== 'r' && /^\s*=\s*$/.test(t.slice(q.end, n.at)))) [n.fam, n.text] = ['ohm', `${n.text} Ω`];
  for (const n of p.nums) {
    if (used.has(n) || !['ohm', 'cap', 'ind'].includes(n.fam)) continue;
    const symbol = n.sym;
    const before = prior(n);
    if (n.fam === 'ohm' && (listedInner.includes(n) || (!n.list && /dien tro trong/.test(n.before.slice(-30))) || (!multi && n.sym === 'r' && rawAt(t.lastIndexOf('r', n.at)) === 'r'))) {
      inner = use(n);
      continue;
    }
    const reactance = n.fam === 'ohm' && (/cam khang|zl/.test(before) || n.sym === 'zl' ? 'inductor' : /dung khang|zc/.test(before) || n.sym === 'zc' ? 'capacitor' : null);
    // "mỗi đèn có điện trở 4 ôm" là điện trở của đèn, không thêm điện trở
    const ofLamp = n.fam === 'ohm' && (/den(?: d ?\d)? $/.test(n.before) || (/den(?![a-z])[^,.;]{0,25}dien tro/.test(n.before) && !/noi tiep|song song|va /.test(n.before.slice(n.before.lastIndexOf('den')))));
    const kind: PartKind = reactance || (n.fam === 'cap' ? 'capacitor' : n.fam === 'ind' ? 'inductor' : ofLamp ? 'lamp' : 'resistor');
    const value = reactance === 'inductor' ? Number((n.si / omega).toPrecision(3)) : reactance === 'capacitor' ? Number((1e6 / (omega * n.si)).toPrecision(3)) : n.si;
    // kí hiệu đứng gần nhất phía trước số, cùng loại
    const owner = named.find((q) => q.at === n.symAt && specs.get(q.key)!.kind === kind) ?? [...named].reverse().find((q) => q.end <= n.at && n.at - q.end <= 16 && /^\s*(?:=|bang|la|co gia tri|co dien tro|co dien dung|,)*\s*$/.test(t.slice(q.end, n.at)));
    if (owner) {
      specs.get(owner.key)!.value = value;
      // "R1 = R2 = R3 = 6 Ω": các tên nối nhau bằng dấu bằng cùng nhận số này
      const run = [owner.key];
      for (let i = named.indexOf(owner); i > 0 && /^\s*=\s*$/.test(t.slice(named[i - 1].end, named[i].at)); i--) (run.unshift(named[i - 1].key), (specs.get(named[i - 1].key)!.value = value));
      // dòng "Đã dựng theo đề" kể đủ các tên
      if (run.length > 1 && symbol) [n.sym, n.text] = ['', `${run.map((k) => specs.get(k)!.name).join(' = ')} = ${n.text}`];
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

  // ---- nguồn vẽ trên hình; bộ pin ghép: E = m·e, r = m·r/n
  const perSeries = cells > 1 && eachCell;
  const eAll = () => (emf === undefined ? {} : {value: bank ? Number((emf * bank.per).toPrecision(6)) : emf * (isBattery && perSeries ? cells : 1)});
  const rAll = () => (inner === undefined ? {} : {r: bank ? Number(((inner * bank.per) / bank.rows).toPrecision(6)) : inner * (perSeries ? cells : 1)});
  const single = (): Leaf => ({t: 'leaf', part: {
    id: 'src', kind: ac ? 'ac' : isBattery ? 'battery' : 'terminals', name: ac ? 'u' : isBattery ? 'E' : 'U',
    ...eAll(), ...rAll(), ...(freq !== undefined ? {f: freq} : {}), ...(bank ? {cells: bank.per, rows: bank.rows, ...(several ? {each: 'nguồn'} : {})} : cells > 1 ? {cells} : {}),
  }});
  const source = (): Node => (multi ? {t: arrange, kids: multi.list.map((q, i): Leaf => ({t: 'leaf', part: {id: i ? `src${i + 1}` : 'src', kind: 'battery', name: `E${subscript(q.k)}`, rows: 1, value: q.e.si, ...(q.r ? {r: q.r.si} : {})}}))} : single());
  // tên trống đánh số theo loại, từ trái sang
  const nameAll = (root: Node, all: string[]) => {
    const taken = new Set([...specs.values()].map((q) => q.name).filter(Boolean));
    const counter: Record<string, number> = {};
    const total: Record<string, number> = {};
    all.forEach((k) => !specs.get(k)!.name && (total[specs.get(k)!.kind] = (total[specs.get(k)!.kind] ?? 0) + 1));
    const rename = (n: Node): void => {
      if (n.t !== 'leaf') return n.kids.forEach(rename);
      if (n.part.name) return;
      const letter = LETTER[n.part.kind] ?? '';
      if (total[n.part.kind] === 1 && n.part.kind !== 'resistor' && !taken.has(letter)) n.part.name = letter; // một mình thì khỏi đánh số
      else {
        do counter[letter] = (counter[letter] ?? 0) + 1;
        while (taken.has(letter + subscript(String(counter[letter]))));
        n.part.name = letter + subscript(String(counter[letter]));
      }
      specs.get(n.part.id)!.name = n.part.name;
    };
    rename(root);
  };

  // ---- mạch cầu, mạch kể theo điểm
  const graph = graphCircuit();
  if (graph !== undefined) return multi ? null : graph;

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
  let body = body0;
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
    // "R1 nt R2, song song với R3": cả phần trước dấu phẩy song song với R3
    scan(/,(?= (?:roi )?(?:mac )?song song voi(?![a-z]))/g, 'then');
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
  let volted = 0;
  for (const x of [...extras].sort((a, b) => b.keys.length - a.keys.length)) {
    const keys = x.keys.filter((k) => all.includes(k));
    if (x.kind === 'voltmeter') {
      // "mắc vôn kế vào R2 thì vôn kế chỉ bao nhiêu": nhắc lại không thêm cái mới
      if (volted++ && !keys.length) continue;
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

  nameAll(tree, all);
  const c = layout(tree, join('s', [source(), ...main]));
  // mắc xung đối (nối tiếp) hay ngược cực (song song): nguồn thứ hai quay đầu
  const second = back ? c.parts.find((q) => q.id === 'src2') : undefined;
  if (second) [second.a, second.b] = [second.b, second.a];
  // đề cho hiệu điện thế trên một linh kiện: suy ngược ra nguồn (số suy ra bị che vì đề không cho)
  if (emf === undefined && !ac && values && across) {
    const part = c.parts.find((q) => q.id === across!.key);
    const st = Object.fromEntries(c.parts.map((q) => [q.id, {e: 1, r: q.id === 'src' ? inner ?? 0 : q.value ?? 10, closed: true}]));
    const one = part ? Math.abs(solve(c, st).u[part.id]) : 0;
    if (one > 1e-6) {
      c.parts.find((q) => q.id === 'src')!.value = Number((use(across.n) / one).toPrecision(4));
      emf = 1;
    }
  }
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

  /** undefined: đề không kể theo điểm hay mạch cầu, đọc theo cây như thường; null: là mạch ấy mà không dựng được */
  function graphCircuit(): Reading | null | undefined {
    const isCau = /mach cau|wheatstone|cau can bang|cau dien tro/.test(t) && !/di ?ot|diode|chinh luu/.test(t);
    const pairs = pairsOf(t);
    if (!isCau && !pairs.length) return undefined;
    // chữ tên điểm (C, D, L…) không phải tụ điện hay cuộn cảm
    const isPoint = (at: number) => pairs.some((q) => at >= q.at && at < q.end);
    const parts = named.filter((q) => !isPoint(q.at));
    const gadgets = new Map<PartKind, number[]>();
    for (const m of t.matchAll(/(?<![a-z])(ampe ?ke|von ?ke|dien ke)(?![a-z])/g)) {
      const kind: PartKind = m[1][0] === 'a' ? 'ammeter' : m[1][0] === 'v' ? 'voltmeter' : 'galvanometer';
      gadgets.set(kind, [...(gadgets.get(kind) ?? []), m.index]);
    }
    const GADGET: Partial<Record<PartKind, string>> = {ammeter: 'A', voltmeter: 'V', galvanometer: 'G'};
    const gadget = (kind: PartKind): Leaf => ({t: 'leaf', part: {id: `g_${kind}`, kind, name: GADGET[kind]!}});
    const mentions: Mention[] = [...parts, ...unnamed, ...[...gadgets].flatMap(([k, ats]) => ats.map((at) => ({key: `g_${k}`, at})))].sort((a, b) => a.at - b.at);
    const spots = assign(t, pairs, mentions);
    // điện trở, đèn… đề có nhắc ("r" trơ trọi thường là điện trở trong)
    const loads = [...specs.keys()].filter((k) => k !== 'r' && ['resistor', 'rheostat', 'lamp', 'motor'].includes(specs.get(k)!.kind) && [...parts, ...unnamed].some((q) => q.key === k));
    const onGraph = loads.filter((k) => spots?.has(k));
    const byNodes = !!spots && onGraph.length >= 2 && new Set(onGraph.map((k) => [...spots.get(k)!].sort().join(''))).size >= 2;
    if (!isCau && !byNodes) {
      // "R1 nt R2, R3 nt R4, hai nhánh song song, giữa M và N có R5"
      const five = loads.length === 5 && onGraph.length === 1 && /song song/.test(t) && (t.match(/noi tiep|(?<![a-z])nt(?![a-z])/g)?.length ?? 0) >= 2;
      if (!five && !(loads.length === 4 && spots && [...spots.keys()].some((k) => k[0] === 'g') && /song song/.test(t) && /noi tiep|(?<![a-z])nt(?![a-z])/.test(t))) return undefined;
    }
    const leaf = (key: string): Leaf => {
      if (key[0] === 'g') return gadget(key.slice(2) as PartKind);
      const q = specs.get(key)!;
      return {t: 'leaf', part: {id: key, kind: q.kind, name: q.name ?? '', ...(q.value !== undefined ? {value: q.value} : {}), ...(q.rated ? {rated: q.rated} : {})}};
    };
    // điện trở chỉ được gọi trong câu hỏi ("Tính R4") vẫn là một nhánh của cầu
    if (isCau)
      for (const m of t.matchAll(/(?<![a-z0-9])r ?([1-5x])(?![a-z0-9])/g)) {
        const key = `r${m[1]}`;
        if (specs.has(key)) continue;
        specs.set(key, {kind: 'resistor', name: `R${subscript(m[1])}`});
        unnamed.push({key, at: m.index});
        loads.push(key);
      }
    // đặt tên trước để lời báo và chỗ "đề chưa cho" không trống
    nameAll({t: 's', kids: loads.map(leaf)}, loads);
    const balanced = /can bang|chi so (?:0|khong)(?!\d|,\d)/.test(t);
    const zeroGiven = /chi so (?:0|khong)(?!\d|,\d)|khong co dong/.test(t);
    // số đề chưa cho: đặt tạm một số khác mọi số của đề để trên hình nó bị che, không tính hộ
    const given = new Set(p.nums.map((n) => n.si));
    const spare = [17, 13, 23, 19, 29, 31, 37, 41].filter((v) => !given.has(v));
    const unknown: string[] = [];
    const hidden = new Set<string>();
    const fill = (keys: string[]) => {
      if (![...specs.values()].some((q) => q.value !== undefined)) return;
      keys.forEach((k) => {
        const q = specs.get(k);
        if (q && q.value === undefined) {
          q.value = spare[unknown.length % spare.length];
          unknown.push(q.name ?? '');
          hidden.add(k);
        }
      });
    };
    const values = [...specs.values()].some((q) => q.value !== undefined);
    const ends = terminalsOf(t, raw);
    const letters = new Set([...(spots?.values() ?? [])].flat());
    const done = (c: Circuit, how: string, cau: boolean): Reading => {
      c.parts.forEach((q) => hidden.has(q.id) && (q.hide = true));
      const bp = makeCircuitBlueprint(c);
      if (cau) Object.assign(bp, {recognizedLatex: '\\text{Mạch cầu}', meta: {...bp.meta, mo_ta: `${bp.meta!.mo_ta}; ${how}`}});
      const missing = unknown.length ? ` Đề chưa cho ${unknown.join(', ')}: ${cau && balanced ? 'hình lấy đúng số để cầu cân bằng như đề nói rồi che đi' : 'hình đặt tạm một số và che đi'}, thầy cô hoặc học sinh kéo thanh trượt để thử.` : '';
      return {bp, used, sure: values && emf !== undefined ? 2 : 1, tell: `${how}. Thầy cô soát lại nếu đề vẽ khác.${missing}`};
    };
    const chainOf = (ks: Node[], at: (string | undefined)[] = []): Node => (ks.length === 1 ? ks[0] : {t: 's', kids: ks, at});
    /** tên linh kiện của một nhánh, để kể cho thầy cô soát */
    const namesOf = (n: Node): string => (n.t === 'leaf' ? [n.part.id.startsWith('g_') ? NOUN[n.part.kind] : '', n.part.name].filter(Boolean).join(' ') : n.kids.map(namesOf).join(n.t === 's' ? ' nt ' : ' ∥ '));
    const bridge = (arms: Node[], mid: Leaf[], main: Node[], at: (string | undefined)[], mainAt: (string | undefined)[] = [], ends?: [string, string]): Reading => {
      nameAll({t: 's', kids: [...arms, ...mid, ...main]}, [...specs.keys()]);
      // đề nói cầu cân bằng mà thiếu đúng một nhánh: R(PM)/R(MN) = R(PQ)/R(QN)
      const gap = arms.map((a) => a.t === 'leaf' && hidden.has(a.part.id));
      if (balanced && arms.every((a) => a.t === 'leaf' && a.part.value) && gap.filter(Boolean).length === 1) {
        const v = (arms as Leaf[]).map((a) => a.part.value!);
        const k = gap.indexOf(true);
        // cặp chéo (0, 3) và (1, 2) có tích bằng nhau
        const other = k === 0 || k === 3 ? v[1] * v[2] : v[0] * v[3];
        (arms[k] as Leaf).part.value = Number((other / v[3 - k]).toPrecision(6));
      }
      if (!zeroGiven) mid.forEach((m) => (m.part.ask = true));
      const [P, N, M, Q] = at;
      const c = bridgeLayout(arms, mid, chainOf(main, mainAt), at);
      c.ends = ends ?? [P!, N!];
      const how = `Hình mắc mạch cầu: nhánh trên ${P} – ${namesOf(arms[0])} – ${M} – ${namesOf(arms[1])} – ${N}, nhánh dưới ${P} – ${namesOf(arms[2])} – ${Q} – ${namesOf(arms[3])} – ${N}, ${mid.map(namesOf).join(' nt ')} bắc ngang hai điểm ${M} và ${Q}`;
      return done(c, how, true);
    };

    if (byNodes) {
      // mọi điện trở, đèn phải có chỗ; thiếu thì thà không dựng còn hơn dựng sai
      if (loads.some((k) => !spots.has(k))) return null;
      const term = ends ?? (letters.has('A') && letters.has('B') ? (['A', 'B'] as [string, string]) : null);
      if (!term || !term.every((k) => letters.has(k))) return null;
      fill(loads);
      const edges = [...spots].map(([k, [a, b]]) => ({a, b, n: leaf(k) as Node}));
      const loose = [...gadgets.keys()].filter((k) => !spots.has(`g_${k}`));
      if (loose.includes('voltmeter')) edges.push({a: term[0], b: term[1], n: gadget('voltmeter')});
      const net = reduce(edges, term[0], term[1]);
      if (!net) return null;
      const extra = loose.filter((k) => k !== 'voltmeter').map(gadget);
      const row = [...net.before.map((e) => e.n), source(), ...extra, ...net.after.map((e) => e.n)];
      // tên điểm giữa hai phần tử liền nhau của hàng dưới
      const rowAt = [...net.before.map((e) => e.a), ...extra.map(() => undefined), ...net.after.map((e) => e.b)];
      if (net.arms) {
        const mid = net.arms[4];
        const stack = mid.t === 'leaf' ? [mid] : mid.t === 's' && mid.kids.every((k) => k.t === 'leaf') ? (mid.kids as Leaf[]) : null;
        if (!stack) return null;
        return bridge(net.arms.slice(0, 4), stack, row, [net.P, net.N, ...net.mids!], rowAt, term);
      }
      nameAll({t: 's', kids: [net.tree!, ...row]}, [...specs.keys()]);
      const c = layout(net.tree!, chainOf(row, rowAt), [net.P, net.N]);
      c.ends = term;
      const list = [...spots].map(([k, [a, b]]) => `${namesOf(leaf(k))} giữa ${a} và ${b}`);
      return done(c, `Hình mắc theo các điểm của đề: ${list.join(', ')}; nguồn nối vào ${term[0]} và ${term[1]}`, false);
    }

    // ---- mạch cầu theo quy ước sách giáo khoa
    const res = loads.filter((k) => k[0] === 'r').sort((a, b) => (a === 'rx' ? 1 : b === 'rx' ? -1 : a.localeCompare(b)));
    // phần tử ở nhánh giữa: cái được kể "giữa M và N", không thì R₅, không thì đồng hồ được nhắc
    let middle = [...(spots?.keys() ?? [])][0];
    const meter = (['galvanometer', 'ammeter', 'voltmeter'] as PartKind[]).find((k) => gadgets.has(k) && !gadgets.get(k)!.every((at) => /mach chinh/.test(t.slice(at, at + 40))));
    middle ??= res.includes('r5') ? 'r5' : `g_${meter ?? 'galvanometer'}`;
    const four = res.filter((k) => k !== middle && k !== 'r0');
    if (four.length !== 4) return null;
    const said = [...t.matchAll(/r ?([0-9x])(?: ?(?:=|bang|la)? ?\d+(?:[.,]\d+)? ?(?:ω|om|ohm)?)? ?(?:(?:noi tiep|(?<![a-z])nt)(?: voi)? ?r ?([0-9x])|(?:va|,) ?r ?([0-9x]) (?:mac )?noi tiep)/g)].map((m) => [`r${m[1]}`, `r${m[2] ?? m[3]}`]).filter((q) => q.every((k) => four.includes(k)) && q[0] !== q[1]);
    const top = said[0] ?? four.slice(0, 2);
    const low = said.find((q) => !q.some((k) => top.includes(k))) ?? four.filter((k) => !top.includes(k));
    const spot = spots?.get(middle);
    const [P, N] = ends && !ends.some((k) => spot?.includes(k)) ? ends : ['A', 'B'];
    const [M, Q] = spot && !spot.includes(P) && !spot.includes(N) ? spot : ['M', 'N'].some((k) => k === P || k === N) ? ['C', 'D'] : ['M', 'N'];
    const r0 = res.includes('r0') && middle !== 'r0' ? ['r0'] : [];
    fill([...four, ...(middle[0] === 'r' ? [middle] : []), ...r0]);
    const inMain = [...gadgets.keys()].filter((k) => `g_${k}` !== middle && k !== 'voltmeter').map(gadget);
    return bridge([...top, ...low].map(leaf), [leaf(middle)], [source(), ...r0.map(leaf), ...inMain], [P, N, M, Q]);
  }
}
