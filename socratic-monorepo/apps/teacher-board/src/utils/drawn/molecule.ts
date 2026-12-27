/** Công thức khung → công thức phân tử, khối lượng, nhóm chức, tên thường gặp trong SGK, toạ độ không gian. Thuần hàm. */

export interface Skeleton {
  /** `g`: nhóm viết ở đỉnh này; không có = carbon */
  atoms: {x: number; y: number; g?: string}[];
  bonds: [number, number, number][];
  /** các vòng thơm (chỉ số sáu đỉnh theo thứ tự) */
  arom: number[][];
  /** liên kết đôi trong vòng thơm khi thầy cô vẽ ba vạch thay cho vòng tròn */
  kekule?: [number, number][];
  /** đỉnh có chữ viết cạnh mà máy chưa đọc ra */
  unread: number[];
}
/** nhóm chọn được ở đầu mạch */
export const SWAP = ['CH3', 'OH', 'NH2', 'COOH', 'CHO', 'NO2', 'Cl', 'Br', 'C2H5', 'OCH3', 'SO3H', 'CN', 'F', 'I'];
/** chỗ gắn nhóm thay được: đầu mạch nối bằng liên kết đơn, chưa viết chữ hoặc viết nhóm có trong `SWAP`; thứ tự = khoá g0, g1… */
export const swapEnds = (m: Skeleton): number[] => m.atoms.map((_, k) => k).filter((k) => {
  const own = m.bonds.filter(([a, b]) => a === k || b === k);
  return own.length === 1 && own[0][2] === 1 && (m.atoms[k].g === undefined || SWAP.includes(m.atoms[k].g!));
}).slice(0, 6);
type El = 'C' | 'H' | 'O' | 'N' | 'S' | 'F' | 'Cl' | 'Br' | 'I';
export const MASS: Record<El, number> = {C: 12, H: 1, O: 16, N: 14, S: 32, F: 19, Cl: 35.5, Br: 80, I: 127};
/** nhóm nguyên tử: các nguyên tử (nguyên tử đầu gắn vào mạch), liên kết trong nhóm, chữ hiện trên hình */
export const GROUPS: Record<string, {label: string; name: string; els: El[]; in: [number, number, number][]; val: number}> = {
  CH3: {label: 'CH₃', name: 'methyl', els: ['C'], in: [], val: 1},
  OH: {label: 'OH', name: 'hydroxy (–OH)', els: ['O'], in: [], val: 1},
  NH2: {label: 'NH₂', name: 'amino (–NH₂)', els: ['N'], in: [], val: 1},
  COOH: {label: 'COOH', name: 'carboxyl (–COOH)', els: ['C', 'O', 'O'], in: [[0, 1, 2], [0, 2, 1]], val: 1},
  CHO: {label: 'CHO', name: 'aldehyde (–CHO)', els: ['C', 'O'], in: [[0, 1, 2]], val: 1},
  NO2: {label: 'NO₂', name: 'nitro (–NO₂)', els: ['N', 'O', 'O'], in: [[0, 1, 2], [0, 2, 1]], val: 1},
  Cl: {label: 'Cl', name: 'chlorine', els: ['Cl'], in: [], val: 1},
  Br: {label: 'Br', name: 'bromine', els: ['Br'], in: [], val: 1},
  F: {label: 'F', name: 'fluorine', els: ['F'], in: [], val: 1},
  I: {label: 'I', name: 'iodine', els: ['I'], in: [], val: 1},
  C2H5: {label: 'C₂H₅', name: 'ethyl', els: ['C', 'C'], in: [[0, 1, 1]], val: 1},
  OCH3: {label: 'OCH₃', name: 'methoxy (–OCH₃)', els: ['O', 'C'], in: [[0, 1, 1]], val: 1},
  CN: {label: 'CN', name: 'cyano (–CN)', els: ['C', 'N'], in: [[0, 1, 3]], val: 1},
  SO3H: {label: 'SO₃H', name: 'sulfo (–SO₃H)', els: ['S', 'O', 'O', 'O'], in: [[0, 1, 2], [0, 2, 2], [0, 3, 1]], val: 1},
  O: {label: 'O', name: 'oxygen', els: ['O'], in: [], val: 2},
  N: {label: 'N', name: 'nitrogen', els: ['N'], in: [], val: 3},
  NH: {label: 'NH', name: 'amine bậc hai (–NH–)', els: ['N'], in: [], val: 3},
  S: {label: 'S', name: 'sulfur', els: ['S'], in: [], val: 2},
};
const ALIAS: Record<string, string> = {HO: 'OH', H2N: 'NH2', HOOC: 'COOH', CO2H: 'COOH', HO2C: 'COOH', OHC: 'CHO', O2N: 'NO2', H3C: 'CH3', H5C2: 'C2H5', CH2CH3: 'C2H5', CH3CH2: 'C2H5', H3CO: 'OCH3', CH3O: 'OCH3', NC: 'CN', HO3S: 'SO3H', CL: 'Cl', C1: 'Cl', BR: 'Br', '0H': 'OH', H0: 'OH', '0': 'O', C00H: 'COOH', COO: 'COOH'};
/** chữ đọc được cạnh đỉnh → nhóm; không hiểu thì null */
export function readGroup(text: string): string | null {
  const s = text.replace(/\\(?:text|mathrm|mathbf|ce|operatorname)|[{}_^$\\\s–—-]/g, '').replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)));
  return GROUPS[s] ? s : ALIAS[s] ?? ALIAS[s.toUpperCase()] ?? (GROUPS[s.toUpperCase()] ? s.toUpperCase() : null);
}

export interface Full {
  els: El[];
  /** bậc 1,5 cho liên kết trong vòng thơm */
  bonds: [number, number, number][];
  /** số H gắn vào từng nguyên tử nặng */
  h: number[];
  /** nguyên tử nặng → đỉnh của khung */
  host: number[];
  /** đỉnh khung → nguyên tử nặng đầu nhóm */
  first: number[];
  /** hoá trị vượt quá mức cho phép tại các nguyên tử này */
  over: number[];
}
const VALENCE: Record<El, number> = {C: 4, H: 1, O: 2, N: 3, S: 2, F: 1, Cl: 1, Br: 1, I: 1};

export function expand(m: Skeleton): Full {
  const els: El[] = [];
  const host: number[] = [];
  const first: number[] = [];
  const bonds: [number, number, number][] = [];
  const special = new Map<number, number>();
  m.atoms.forEach((a, k) => {
    first[k] = els.length;
    const g = a.g ? GROUPS[a.g] : null;
    (g?.els ?? ['C']).forEach((e) => {
      els.push(e);
      host.push(k);
    });
    g?.in.forEach(([p, q, o]) => bonds.push([first[k] + p, first[k] + q, o]));
    // N của nitro, S của sulfo: không gắn H
    if (a.g === 'NO2') special.set(first[k], 4);
    if (a.g === 'SO3H') special.set(first[k], 6);
  });
  const ringBond = (a: number, b: number) => m.arom.some((r) => r.some((p, i) => (p === a && r[(i + 1) % 6] === b) || (p === b && r[(i + 1) % 6] === a)));
  m.bonds.forEach(([a, b, o]) => bonds.push([first[a], first[b], ringBond(a, b) ? 1.5 : o]));
  const over: number[] = [];
  const h = els.map((e, i) => {
    const own = bonds.filter(([a, b]) => a === i || b === i);
    // hai vòng thơm chung cạnh: carbon chung có ba liên kết thơm, vẫn đủ hoá trị 4
    const sum = own.filter((b) => b[2] === 1.5).length === 3 ? 4 : own.reduce((s, b) => s + b[2], 0);
    const v = special.get(i) ?? VALENCE[e];
    // O thứ hai của nitro vẽ liên kết đơn (công thức cộng hưởng): không mang H
    const nitroO = e === 'O' && m.atoms[host[i]].g === 'NO2';
    if (sum > v + 0.01) over.push(i);
    return nitroO || (special.has(i) && special.get(i) === 4) ? 0 : Math.max(0, Math.round(v - sum));
  });
  return {els, bonds, h, host, first, over};
}

const SUB = (n: number) => (n === 1 ? '' : String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]));
export function formula(f: Full): {text: string; mass: number; count: Partial<Record<El, number>>} {
  const count: Partial<Record<El, number>> = {};
  f.els.forEach((e, i) => {
    count[e] = (count[e] ?? 0) + 1;
    if (f.h[i]) count.H = (count.H ?? 0) + f.h[i];
  });
  const order: El[] = ['C', 'H', 'Br', 'Cl', 'F', 'I', 'N', 'O', 'S'];
  return {text: order.filter((e) => count[e]).map((e) => `${e}${SUB(count[e]!)}`).join(''), mass: order.reduce((s, e) => s + (count[e] ?? 0) * MASS[e], 0), count};
}

// ------------------------------------------------------------------ tên
const STEM = ['', 'meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec', 'undec', 'dodec'];
const TIMES = ['', '', 'di', 'tri', 'tetra', 'penta', 'hexa'];
const MONO: Record<string, string> = {CH3: 'toluene (methylbenzene)', OH: 'phenol', NH2: 'aniline', COOH: 'benzoic acid', CHO: 'benzaldehyde', NO2: 'nitrobenzene', Cl: 'chlorobenzene', Br: 'bromobenzene', F: 'fluorobenzene', I: 'iodobenzene', C2H5: 'ethylbenzene', OCH3: 'anisole (methoxybenzene)', SO3H: 'benzenesulfonic acid', CN: 'benzonitrile'};
const PREFIX: Record<string, string> = {CH3: 'methyl', NO2: 'nitro', Cl: 'chloro', Br: 'bromo', F: 'fluoro', I: 'iodo', C2H5: 'ethyl', OCH3: 'methoxy', NH2: 'amino', OH: 'hydroxy', CHO: 'formyl', SO3H: 'sulfo', CN: 'cyano'};
const BASE: [string, string][] = [['COOH', 'benzoic acid'], ['SO3H', 'benzenesulfonic acid'], ['CHO', 'benzaldehyde'], ['OH', 'phenol'], ['NH2', 'aniline'], ['CH3', 'toluene']];
/** vòng cyclohexane, và đuôi tên khi nhóm chính có mặt nhiều lần */
const CYCLO: [string, string][] = [['COOH', 'cyclohexanecarboxylic acid'], ['CHO', 'cyclohexanecarbaldehyde'], ['OH', 'cyclohexanol'], ['NH2', 'cyclohexanamine']];
const TAIL: Record<string, string> = {COOH: 'carboxylic acid', SO3H: 'sulfonic acid', CHO: 'carbaldehyde', OH: 'ol', NH2: 'amine'};
/** tên thường dùng trong SGK, ghi trong ngoặc */
const NICK: Record<string, string> = {
  'ethanoic acid': 'acetic acid', 'methanoic acid': 'formic acid', propanone: 'acetone', methanal: 'formaldehyde', ethanal: 'acetaldehyde', ethene: 'ethylene', ethyne: 'acetylene',
  'ethane-1,2-diol': 'ethylene glycol', 'propane-1,2,3-triol': 'glycerol', 'ethanedioic acid': 'oxalic acid', '2-hydroxypropanoic acid': 'lactic acid', '2-aminoethanoic acid': 'glycine', '2-aminopropanoic acid': 'alanine',
  '1,2-dimethylbenzene': 'o-xylene', '1,3-dimethylbenzene': 'm-xylene', '1,4-dimethylbenzene': 'p-xylene', 'benzene-1,2-diol': 'catechol', 'benzene-1,3-diol': 'resorcinol', 'benzene-1,4-diol': 'hydroquinone',
  'benzene-1,2-dicarboxylic acid': 'phthalic acid', 'benzene-1,4-dicarboxylic acid': 'terephthalic acid', '2-hydroxybenzoic acid': 'salicylic acid', '2,4,6-trinitrophenol': 'picric acid',
};

/** các nhóm gắn trên một vòng sáu cạnh: [vị trí 0–5, nhóm]; null khi có mạch nhánh phức tạp */
function onRing(m: Skeleton, ring: number[]): [number, string][] | null {
  const out: [number, string][] = [];
  const seen = new Set(ring);
  for (const [k, a] of ring.entries())
    for (const [p, q, o] of m.bonds) {
      const n = p === a ? q : q === a ? p : -1;
      if (n < 0 || ring.includes(n)) continue;
      if (o !== 1) return null;
      seen.add(n);
      const next = m.bonds.filter((b) => (b[0] === n || b[1] === n) && b !== undefined && ![b[0], b[1]].includes(a));
      const g = m.atoms[n].g;
      if (!next.length) out.push([k, g ?? 'CH3']);
      else {
        // –CH₂–CH₃ vẽ gấp khúc
        const t = next.length === 1 && next[0][2] === 1 && !g ? (next[0][0] === n ? next[0][1] : next[0][0]) : -1;
        if (t < 0 || (m.atoms[t].g && m.atoms[t].g !== 'CH3') || m.bonds.filter((b) => b[0] === t || b[1] === t).length > 1) return null;
        seen.add(t);
        out.push([k, 'C2H5']);
      }
    }
  return seen.size === m.atoms.length ? out : null;
}

const ringName = (subs: [number, string][], sat = false): string | null => {
  const core = sat ? 'cyclohexane' : 'benzene';
  if (!subs.length) return core;
  if (subs.length === 1 && !sat) return MONO[subs[0][1]] ?? null;
  // toluene chỉ làm gốc khi không còn nhóm alkyl nào khác (hai CH₃ thì gọi là dimethylbenzene)
  const base = (sat ? CYCLO : BASE).find(([g]) => subs.some((s) => s[1] === g) && (g !== 'CH3' || subs.filter((s) => PREFIX[s[1]]?.endsWith('thyl')).length === 1));
  const chief = subs.filter((s) => base && s[1] === base[0]);
  const many = chief.length > 1;
  const at = (k: number, from: number, dir: number) => ((((k - from) * dir) % 6) + 6) % 6 + 1;
  type Side = [number, string][];
  const rest = base ? subs.filter((s) => s[1] !== base[0]) : subs;
  let best: {main: number[]; side: Side} | null = null;
  // số chỉ vị trí nhỏ nhất: nhóm chính, rồi các nhánh, rồi nhánh đứng trước theo bảng chữ cái
  const rank = (q: {main: number[]; side: Side}) => [...q.main, ...q.side.map((r) => r[0]), ...[...q.side].sort((a, b) => ((PREFIX[a[1]] ?? '') < (PREFIX[b[1]] ?? '') ? -1 : 1)).map((r) => r[0])].join();
  for (const [from] of base ? chief : subs)
    for (const dir of [1, -1]) {
      const q = {main: chief.map((s) => at(s[0], from, dir)).sort((a, b) => a - b), side: rest.map(([k, g]): [number, string] => [at(k, from, dir), g]).sort((a, b) => a[0] - b[0])};
      if (!best || rank(q) < rank(best)) best = q;
    }
  const by = new Map<string, number[]>();
  for (const [k, g] of best!.side) {
    if (!PREFIX[g]) return null;
    by.set(PREFIX[g], [...(by.get(PREFIX[g]) ?? []), k]);
  }
  const head = [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([n, ks]) => `${subs.length === 1 ? '' : `${ks.join(',')}-`}${TIMES[ks.length] ?? ''}${n}`).join('-');
  const full = head + (many ? `${core}-${best!.main.join(',')}-${TIMES[chief.length]}${TAIL[base![0]]}` : base ? base[1] : core);
  if (NICK[full]) return `${full} (${NICK[full]})`;
  if (subs.length !== 2 || sat) return full;
  return `${full} (vị trí ${['', 'ortho', 'meta', 'para', 'meta', 'ortho'][Math.abs(subs[0][0] - subs[1][0])]})`;
};

type Links = {to: number; o: number}[][];
/** ester, ether, amine bậc hai và bậc ba mạch hở; gốc alkyl không nhánh hoặc isopropyl */
function linkedName(els: El[], adj: Links): string | null {
  const isC = (i: number) => els[i] === 'C';
  const mid = els.map((_, i) => i).filter((i) => !isC(i) && adj[i].length > 1);
  if (mid.length !== 1 || els[mid[0]] === 'S') return null;
  const x = mid[0];
  /** gốc alkyl bắt đầu từ `to`: số carbon của mạch, có phải isopropyl không */
  const alkyl = (to: number, from: number): {n: number; iso: boolean} | null => {
    for (let [c, back, n] = [to, from, 1]; ; n++) {
      if (!isC(c)) return null;
      const next = adj[c].filter((q) => q.to !== back);
      if (next.some((q) => q.o !== 1)) return null;
      if (!next.length) return {n, iso: false};
      if (n === 1 && next.length === 2 && next.every((q) => isC(q.to) && adj[q.to].length === 1)) return {n: 3, iso: true};
      if (next.length > 1) return null;
      [c, back] = [next[0].to, c];
    }
  };
  const yl = (r: {n: number; iso: boolean}, common = false) => (r.iso ? (common ? 'isopropyl' : 'propan-2-yl') : `${STEM[r.n]}yl`);
  const group = (names: string[]) => [...new Set(names)].sort().map((n) => (TIMES[names.filter((q) => q === n).length] ?? '') + n);
  const acyl = adj[x].filter((q) => adj[q.to].some((r) => els[r.to] === 'O' && r.o === 2));
  if (acyl.length) {
    if (els[x] !== 'O' || acyl.length > 1) return null;
    const c = acyl[0].to;
    const tail = adj[c].filter((q) => q.to !== x && els[q.to] !== 'O');
    const R = tail.length ? alkyl(tail[0].to, c) : {n: 0, iso: false};
    const r = alkyl(adj[x].find((q) => q.to !== c)!.to, x);
    if (!R || !r || els.filter((e) => e !== 'C').length !== 2) return null;
    const acid = R.iso ? '2-methylpropanoate' : `${STEM[R.n + 1]}anoate`;
    const common = ({methanoate: 'formate', ethanoate: 'acetate'} as Record<string, string>)[acid];
    return `${yl(r)} ${acid}${common ? ` (${yl(r, true)} ${common})` : ''}`;
  }
  const own = adj[x].map((q) => alkyl(q.to, x));
  if (own.some((r) => !r) || els.filter((e) => e !== 'C').length !== 1) return null;
  const rs = (own as {n: number; iso: boolean}[]).sort((a, b) => b.n - a.n || Number(a.iso) - Number(b.iso));
  const [top, ...rest] = rs;
  const common = group(rs.map((r) => yl(r, true))).join(els[x] === 'O' ? ' ' : '');
  if (els[x] === 'N') return `${group(rest.map((r) => yl(r))).map((n) => (n.startsWith('di') ? `N,N-${n}` : `N-${n}`)).join('-')}${STEM[top.n]}an${top.n > 2 ? `-${top.iso ? 2 : 1}-` : ''}amine (${common}amine)`;
  if (rest[0].iso) return null;
  return `${top.n > 2 ? `${top.iso ? 2 : 1}-` : ''}${STEM[rest[0].n]}oxy${STEM[top.n]}ane (${common} ether)`;
}
/** hình vẽ liên kết đôi giữa mạch hở là dạng cis hay trans; '' khi không có đồng phân hình học */
export function cisTrans(m: Skeleton): '' | 'cis' | 'trans' {
  const two = m.bonds.filter((b) => b[2] === 2 && !m.atoms[b[0]].g && !m.atoms[b[1]].g);
  if (two.length !== 1 || m.bonds.length >= m.atoms.length) return '';
  const [a, b] = two[0];
  const own = [[a, b], [b, a]].map(([c, d]) => m.bonds.flatMap(([p, q]) => (p === c && q !== d ? [q] : q === c && p !== d ? [p] : [])));
  if (own.some((q) => q.length !== 1)) return '';
  const [A, B] = [m.atoms[a], m.atoms[b]];
  const side = (k: number) => (B.x - A.x) * (m.atoms[k].y - A.y) - (B.y - A.y) * (m.atoms[k].x - A.x);
  const [u, v] = [side(own[0][0]), side(own[1][0])];
  const L2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2;
  return Math.min(Math.abs(u), Math.abs(v)) < 0.2 * L2 ? '' : u * v > 0 ? 'cis' : 'trans';
}

/** nhóm chính theo thứ tự ưu tiên; –OH và –NH₂ không phải nhóm chính thì đọc như nhánh */
const RANK = ['oic', 'al', 'one', 'ol', 'amine'];
const ASIDE: Record<string, string> = {O: 'hydroxy', N: 'amino', Cl: 'chloro', Br: 'bromo', F: 'fluoro', I: 'iodo'};
/** mạch hở: tên thay thế; nhánh là alkyl ngắn, halogen, –OH hoặc –NH₂ */
function chainName(m: Skeleton): string | null {
  const n = m.atoms.length;
  if (m.arom.length || m.bonds.length !== n - 1) return null;
  const f = expand(m);
  // đồ thị nguyên tử nặng
  const N = f.els.length;
  const adj: Links = Array.from({length: N}, () => []);
  f.bonds.forEach(([a, b, o]) => {
    adj[a].push({to: b, o});
    adj[b].push({to: a, o});
  });
  const isC = (i: number) => f.els[i] === 'C';
  const hetero = f.els.map((_, i) => i).filter((i) => !isC(i));
  if (hetero.some((i) => adj[i].length > 1)) return linkedName(f.els, adj);
  if (hetero.some((i) => f.els[i] === 'S' || (f.els[i] === 'N' && adj[i][0].o !== 1))) return null;
  // nhóm chức chính
  const tag = (i: number): string => {
    if (!isC(i)) return '';
    const O = adj[i].filter((q) => f.els[q.to] === 'O');
    const two = O.some((q) => q.o === 2);
    const one = O.some((q) => q.o === 1);
    if (two && one) return 'oic';
    if (two) return adj[i].filter((q) => isC(q.to)).length > 1 ? 'one' : 'al';
    if (one) return 'ol';
    return adj[i].some((q) => f.els[q.to] === 'N') ? 'amine' : '';
  };
  const tags = f.els.map((_, i) => tag(i));
  const kind = RANK.find((r) => tags.includes(r));
  const heads = f.els.map((_, i) => i).filter((i) => kind && tags[i] === kind);
  if (tags.some((t) => t && t !== kind && t !== 'ol' && t !== 'amine')) return null;
  const own = kind === 'amine' ? 'N' : 'O';
  // hai nhóm chính trên cùng một carbon (gem-diol…) không bền: không đặt tên
  if (f.els.some((_, i) => isC(i) && ['O', 'N'].some((e) => adj[i].filter((q) => f.els[q.to] === e).length > (tags[i] === 'oic' && e === 'O' ? 2 : 1)))) return null;
  // amide: –CO–NH₂ chưa đặt tên
  if (f.els.some((_, i) => ['oic', 'al', 'one'].includes(tags[i]) && adj[i].some((q) => f.els[q.to] === 'N'))) return null;
  const C = f.els.map((_, i) => i).filter(isC);
  // mọi mạch carbon giữa hai đỉnh
  const paths: number[][] = [];
  const go = (p: number[]) => {
    paths.push(p);
    adj[p[p.length - 1]].forEach((q) => isC(q.to) && !p.includes(q.to) && go([...p, q.to]));
  };
  C.forEach((c) => go([c]));
  const multi = f.bonds.filter(([a, b, o]) => isC(a) && isC(b) && o > 1);
  const good = paths.filter((p) => heads.every((h) => p.includes(h)) && multi.every(([a, b]) => p.includes(a) && p.includes(b)));
  if (!good.length) return null;
  const long = Math.max(...good.map((p) => p.length));
  const branches = (p: number[]) => p.flatMap((c, k) => adj[c].filter((q) => !p.includes(q.to) && !(heads.includes(c) && f.els[q.to] === own)).map((q) => ({k: k + 1, to: q.to, from: c})));
  const nameOf = (to: number, from: number): string | null => {
    if (!isC(to)) return ASIDE[f.els[to]] ?? null;
    const next = adj[to].filter((q) => q.to !== from);
    if (!next.length) return 'methyl';
    if (next.length === 1 && isC(next[0].to) && next[0].o === 1 && adj[next[0].to].length === 1) return 'ethyl';
    return next.length === 2 && next.every((q) => isC(q.to) && q.o === 1 && adj[q.to].length === 1) ? 'propan-2-yl' : null;
  };
  const up = (a: number, b: number) => a - b;
  const pos = (p: number[], bs: typeof multi) => bs.map(([a, b]) => Math.min(p.indexOf(a), p.indexOf(b)) + 1).sort(up);
  type Cand = {p: number[]; key: number[]; br: {k: number; n: string}[]};
  let best: Cand | null = null;
  for (const p of good.filter((q) => q.length === long)) {
    const br = branches(p).map((b) => ({k: b.k, n: nameOf(b.to, b.from)!})).sort((a, b) => (a.n < b.n ? -1 : 1));
    if (br.some((b) => !b.n)) continue;
    const key = [...heads.map((h) => p.indexOf(h) + 1).sort(up), ...pos(p, multi), -br.length, ...br.map((b) => b.k).sort(up), ...br.map((b) => b.k)];
    const d = best ? key.findIndex((v, i) => v !== (best!.key[i] ?? 99)) : -1;
    if (!best || (d >= 0 && key[d] < (best.key[d] ?? 99))) best = {p, key, br};
  }
  if (!best || !STEM[long]) return null;
  const {p, br} = best;
  const by = new Map<string, number[]>();
  br.forEach((b) => by.set(b.n, [...(by.get(b.n) ?? []), b.k].sort(up)));
  // mạch ngắn chỉ có một vị trí gắn được: SGK không ghi số chỉ vị trí (2-methylpropane vẫn ghi)
  const plain = long === 1 || (long === 2 && !kind && br.length === 1);
  const head = [...by].map(([nm, ks]) => `${plain ? '' : `${ks.join(',')}-`}${TIMES[ks.length] ?? ''}${nm}`).join('-');
  const [two, three] = [multi.filter((b) => b[2] === 2), multi.filter((b) => b[2] === 3)];
  if (two.length > 3 || three.length > 1 || (two.length && three.length)) return null;
  const num = (ks: number[]) => ((long === 2 || (long === 3 && !kind)) && ks.length === 1 ? '' : `-${ks.join(',')}-`);
  const un = two.length ? `${two.length > 1 ? 'a' : ''}${num(pos(p, two))}${TIMES[two.length]}en` : three.length ? `${num(pos(p, three))}yn` : 'an';
  const at = heads.map((h) => p.indexOf(h) + 1).sort(up);
  // "propan-2-ol", "propanone", "ethanol", "ethane-1,2-diol", "ethanedioic acid"
  const tail = !kind ? 'e' : kind === 'oic' || kind === 'al' ? `${at.length > 1 ? 'edi' : ''}${kind === 'oic' ? 'oic acid' : 'al'}`
    : at.length > 1 ? `e-${at.join(',')}-${TIMES[at.length]}${kind}` : `${long <= 2 || (kind === 'one' && long === 3) ? '' : `-${at[0]}-`}${kind}`;
  const full = head + STEM[long] + un + tail;
  const geo = cisTrans(m);
  return `${geo && `${geo}-`}${full}${NICK[full] ? ` (${NICK[full]})` : ''}`;
}

/** sáu đỉnh theo thứ tự của vòng duy nhất trong khung; null khi vòng không phải sáu cạnh */
function cycle6(m: Skeleton): number[] | null {
  const near = (k: number) => m.bonds.flatMap(([a, b]) => (a === k ? [b] : b === k ? [a] : []));
  // tỉa dần các đầu mạch, còn lại đúng vòng
  let left = m.atoms.map((_, k) => k);
  for (let n = 0; n !== left.length; ) {
    n = left.length;
    left = left.filter((k) => near(k).filter((q) => left.includes(q)).length > 1);
  }
  if (left.length !== 6) return null;
  const out = [left[0]];
  while (out.length < 6) out.push(near(out[out.length - 1]).find((q) => left.includes(q) && !out.includes(q))!);
  return out;
}
export function moleculeName(m: Skeleton): string | null {
  if (m.unread.length) return null;
  const rings = m.bonds.length - m.atoms.length + 1;
  if (m.arom.length === 2 && rings === 2 && m.atoms.length === 10 && m.atoms.every((a) => !a.g) && m.arom[0].filter((k) => m.arom[1].includes(k)).length === 2) return 'naphthalene';
  if (m.arom.length === 2 && rings === 2 && m.atoms.length === 12 && m.bonds.length === 13 && m.atoms.every((a) => !a.g) && !m.arom[0].some((k) => m.arom[1].includes(k))) return 'biphenyl';
  if (m.arom.length === 3 && rings === 3 && m.atoms.length === 14 && m.atoms.every((a) => !a.g)) {
    // vòng giữa: hai cạnh chung đối nhau là anthracene, lệch nhau là phenanthrene
    const mid = m.arom.find((r) => m.arom.every((o) => o === r || o.filter((k) => r.includes(k)).length === 2));
    if (mid) return mid.every((k, i) => m.arom.some((o) => o !== mid && o.includes(k)) === m.arom.some((o) => o !== mid && o.includes(mid[(i + 3) % 6]))) ? 'anthracene' : 'phenanthrene';
  }
  if (m.arom.length === 1 && rings === 1) {
    const ring = m.arom[0];
    if (m.atoms.length === 6 && m.atoms.filter((a) => a.g).length === 1 && m.atoms.some((a) => a.g === 'N')) return 'pyridine';
    if (ring.some((k) => m.atoms[k].g)) return null;
    const s = onRing(m, ring);
    if (s) return ringName(s);
    // styrene: nhánh CH=CH₂
    const side = m.atoms.map((_, k) => k).filter((k) => !ring.includes(k));
    return side.length === 2 && side.every((k) => !m.atoms[k].g) && m.bonds.some(([a, b, o]) => side.includes(a) && side.includes(b) && o === 2) ? 'styrene (vinylbenzene)' : null;
  }
  if (rings === 0) return chainName(m);
  const ring = rings === 1 && !m.arom.length ? cycle6(m) : null;
  if (!ring || ring.some((k) => m.atoms[k].g)) return null;
  const out = m.bonds.filter(([a, b]) => ring.includes(a) !== ring.includes(b));
  const many = m.bonds.filter((b) => b[2] > 1);
  if (!many.length) {
    const s = onRing(m, ring);
    return s && ringName(s, true);
  }
  if (many.length > 1 || many[0][2] > 2) return null;
  if (!out.length) return 'cyclohexene';
  return out.length === 1 && out[0] === many[0] && m.atoms.length === 7 && m.atoms.some((a) => a.g === 'O') ? 'cyclohexanone' : null;
}

/** loại hợp chất theo nhóm chức */
export function family(m: Skeleton): string {
  const f = expand(m);
  const near = (i: number, e: El, o?: number) => f.bonds.filter(([a, b, k]) => (a === i || b === i) && f.els[a === i ? b : a] === e && (o === undefined || k === o)).length;
  const inArom = new Set(m.arom.flat().map((k) => f.first[k]));
  /** nguyên tử này gắn vào carbon của nhóm C=O (ester, acid, amide) */
  const acyl = (o: number) => f.bonds.some(([a, b]) => (a === o || b === o) && f.els[a === o ? b : a] === 'C' && near(a === o ? b : a, 'O', 2) > 0);
  const got = new Set<string>();
  f.els.forEach((e, i) => {
    if (e === 'C') {
      const [d, s] = [near(i, 'O', 2), near(i, 'O', 1)];
      if (d && near(i, 'N', 1)) got.add('amide');
      else if (d && s) got.add(f.bonds.some(([a, b, o]) => o === 1 && (a === i || b === i) && f.els[a === i ? b : a] === 'O' && f.h[a === i ? b : a]) ? 'carboxylic acid' : 'ester');
      else if (d) got.add(f.h[i] ? 'aldehyde' : 'ketone');
      else if (s) f.bonds.forEach(([a, b]) => {
        const o = a === i ? b : b === i ? a : -1;
        if (o >= 0 && f.els[o] === 'O' && !acyl(o)) got.add(f.h[o] ? (inArom.has(i) ? 'phenol' : 'alcohol') : 'ether');
      });
    } else if (e === 'N' && near(i, 'O')) got.add('hợp chất nitro');
    else if (e === 'N' && near(i, 'C', 3)) got.add('nitrile');
    else if (e === 'N' && near(i, 'C') && !acyl(i)) got.add('amine');
    else if (e === 'S') got.add(near(i, 'O') ? 'sulfonic acid' : f.h[i] ? 'thiol' : 'sulfide');
    else if (['F', 'Cl', 'Br', 'I'].includes(e)) got.add('dẫn xuất halogen');
  });
  if (got.has('amine') && got.has('carboxylic acid')) return 'amino acid';
  if (got.size) return [...got].join(', ');
  if (m.arom.length) return 'arene (hydrocarbon thơm)';
  const cyc = m.bonds.length >= m.atoms.length;
  const [t, d] = [m.bonds.filter((b) => b[2] === 3).length, m.bonds.filter((b) => b[2] === 2).length];
  return t ? 'alkyne' : d > 1 ? 'alkadiene' : d ? (cyc ? 'cycloalkene' : 'alkene') : cyc ? 'cycloalkane' : 'alkane';
}

// ------------------------------------------------------------------ toạ độ không gian
export interface Atom3D {
  el: El;
  p: [number, number, number];
  /** đỉnh khung */
  host: number;
}
const add = (a: number[], b: number[], k = 1): [number, number, number] => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: number[]): [number, number, number] => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const crossV = (a: number[], b: number[]): [number, number, number] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** khung nằm trong mặt giấy (đơn vị: một liên kết C–C), H và nguyên tử của nhóm xếp theo hướng tứ diện / tam giác phẳng gần đúng */
export function space(m: Skeleton): {atoms: Atom3D[]; bonds: [number, number, number][]} {
  const f = expand(m);
  const len = m.bonds.reduce((s, [a, b]) => s + Math.hypot(m.atoms[a].x - m.atoms[b].x, m.atoms[a].y - m.atoms[b].y), 0) / (m.bonds.length || 1) || 1;
  const [cx, cy] = [m.atoms.reduce((s, a) => s + a.x, 0) / m.atoms.length, m.atoms.reduce((s, a) => s + a.y, 0) / m.atoms.length];
  const pos: ([number, number, number] | null)[] = f.els.map(() => null);
  m.atoms.forEach((a, k) => (pos[f.first[k]] = [(a.x - cx) / len, -(a.y - cy) / len, 0]));
  const atoms: Atom3D[] = [];
  const bonds = f.bonds.map((b) => [...b] as [number, number, number]);
  const around = (i: number) => f.bonds.filter(([a, b]) => a === i || b === i).map(([a, b, o]) => ({n: a === i ? b : a, o}));
  /** các hướng còn trống quanh nguyên tử i */
  const free = (i: number, need: number): [number, number, number][] => {
    const own = around(i);
    const dirs = own.filter((q) => pos[q.n]).map((q) => unit(add(pos[q.n]!, pos[i]!, -1)));
    const flat = own.some((q) => q.o > 1) || (f.els[i] === 'N' && f.h[i] === 0);
    if (!dirs.length) return [[1, 0, 0], [-1 / 3, 0.943, 0], [-1 / 3, -0.471, 0.816], [-1 / 3, -0.471, -0.816]].slice(0, need) as [number, number, number][];
    const back = unit(dirs.reduce((s, d) => add(s, d, -1), [0, 0, 0] as [number, number, number]));
    if (dirs.length === 1) {
      const d = dirs[0];
      if (own.some((q) => q.o === 3) || own.filter((q) => q.o === 2).length === 2) return [unit(add([0, 0, 0], d, -1))];
      const side = unit(crossV(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
      const up = unit(crossV(side, d));
      const ring = flat ? [side, add([0, 0, 0], side, -1)] : [side, add(add([0, 0, 0], side, -0.5), up, 0.866), add(add([0, 0, 0], side, -0.5), up, -0.866)];
      const [c, s] = flat ? [0.5, 0.866] : [1 / 3, 0.943];
      return ring.map((r) => unit(add(add([0, 0, 0], d, -c), r, s))).slice(0, need);
    }
    if (dirs.length === 2 && !flat) {
      const z = unit(crossV(dirs[0], dirs[1]));
      return [unit(add(add([0, 0, 0], back, 0.577), z, 0.816)), unit(add(add([0, 0, 0], back, 0.577), z, -0.816))].slice(0, need);
    }
    // ba liên kết cùng nằm trong mặt giấy: H chĩa ra phía trước
    const s = dirs.reduce((q, d) => add(q, d), [0, 0, 0] as [number, number, number]);
    return Math.hypot(...s) < 0.35 ? [[0, 0, 1]] : [flat ? back : unit(add(back, [0, 0, 1], 0.7))];
  };
  // nguyên tử trong nhóm: lan từ nguyên tử đầu nhóm
  for (let guard = 0; pos.some((p) => !p) && guard < 6; guard++)
    f.els.forEach((_, i) => {
      if (!pos[i]) return;
      const todo = around(i).filter((q) => !pos[q.n]);
      const d = free(i, todo.length);
      todo.forEach((q, k) => d[k] && (pos[q.n] = add(pos[i]!, d[k], 0.92)));
    });
  f.els.forEach((el, i) => atoms.push({el, p: pos[i] ?? [0, 0, 0], host: f.host[i]}));
  f.els.forEach((_, i) => {
    const d = free(i, f.h[i]);
    for (let k = 0; k < f.h[i]; k++) {
      bonds.push([i, atoms.length, 1]);
      atoms.push({el: 'H', p: add(atoms[i].p, d[k] ?? [0, 0, 1], 0.72), host: f.host[i]});
    }
  });
  return {atoms, bonds};
}
