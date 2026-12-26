/** Công thức Lewis bất kì → cặp electron riêng, điện tích hình thức, hình dạng không gian theo thuyết đẩy các cặp electron. */
import {GROUPS, moleculeName, type Skeleton} from './molecule';

export type V3 = [number, number, number];
/** nguyên tử kèm chỗ đã vẽ; liên kết [nguyên tử, nguyên tử, bậc] */
export interface Mole {
  atoms: {el: string; x: number; y: number}[];
  bonds: [number, number, number][];
}
/** số electron hóa trị, độ âm điện */
export const EL: Record<string, [number, number]> = {
  H: [1, 2.2], Be: [2, 1.57], B: [3, 2.04], C: [4, 2.55], N: [5, 3.04], O: [6, 3.44], F: [7, 3.98], Al: [3, 1.61], Si: [4, 1.9], P: [5, 2.19], S: [6, 2.58], Cl: [7, 3.16], Br: [7, 2.96], I: [7, 2.66], Xe: [8, 2.6],
};
export const EL_NAME: Record<string, string> = {H: 'hydrogen', Be: 'beryllium', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Al: 'aluminium', Si: 'silicon', P: 'phosphorus', S: 'sulfur', Cl: 'chlorine', Br: 'bromine', I: 'iodine', Xe: 'xenon'};
const SHORT = new Set(['C', 'N', 'O', 'F']);
const rad = (d: number) => (d * Math.PI) / 180;
export const around = (m: Mole, i: number) => m.bonds.flatMap(([a, b, n]) => (a === i ? [{to: b, n}] : b === i ? [{to: a, n}] : []));
const orders = (m: Mole, i: number) => around(m, i).reduce((s, q) => s + q.n, 0);
/** số cặp electron riêng của nguyên tử i: chu kì 2 giữ đủ octet, chu kì sau được mở rộng */
export function loneOf(m: Mole, i: number): number {
  const {el} = m.atoms[i];
  const n = orders(m, i);
  if (el === 'H' || el === 'B' || el === 'Be' || el === 'Al') return 0;
  if (SHORT.has(el) || around(m, i).length === 1) return Math.max(0, 4 - n);
  return Math.max(0, Math.floor((EL[el][0] - n) / 2));
}
export const formalCharge = (m: Mole, i: number) => EL[m.atoms[i].el][0] - 2 * loneOf(m, i) - orders(m, i);
export const chargeOf = (m: Mole) => m.atoms.reduce((s, _, i) => s + formalCharge(m, i), 0);

export interface Centre {
  shape: string;
  /** góc liên kết nhỏ nhất và những góc khác, để ghi lên hình */
  angles: number[];
  bonds: V3[];
  lone: V3[];
}
/** hình dạng quanh một nguyên tử có `n` nguyên tử gắn vào và `e` cặp electron riêng; `h`: các nguyên tử gắn vào đều là H (PH₃ 94° nhưng PCl₃ 100°, H₂S 92° nhưng SCl₂ 103°) */
export function centre(el: string, n: number, e: number, h = true): Centre {
  const big = !SHORT.has(el) && el !== 'B';
  const total = n + e;
  if (n === 1) return {shape: 'thẳng', angles: [], bonds: [[1, 0, 0]], lone: e === 1 ? [[-1, 0, 0]] : Array.from({length: e}, (_, i): V3 => [-0.4, 0.92 * Math.cos((2 * Math.PI * i) / e), 0.92 * Math.sin((2 * Math.PI * i) / e)])};
  if (total <= 2) return {shape: 'thẳng', angles: [180], bonds: [[1, 0, 0], [-1, 0, 0]], lone: []};
  const bent = (a: number): V3[] => [[Math.sin(rad(a / 2)), -Math.cos(rad(a / 2)), 0], [-Math.sin(rad(a / 2)), -Math.cos(rad(a / 2)), 0]];
  if (total === 3) return n === 3 ? {shape: 'tam giác phẳng', angles: [120], bonds: [[0, 1, 0], ...bent(120)], lone: []} : {shape: 'gấp khúc', angles: [118], bonds: bent(118), lone: [[0, 1, 0]]};
  if (total === 4) {
    const ring = (y: number, r: number): V3[] => [0, 1, 2].map((i) => [r * Math.cos((i * 2 * Math.PI) / 3 + 0.5), y, r * Math.sin((i * 2 * Math.PI) / 3 + 0.5)]);
    if (n === 4) return {shape: 'tứ diện', angles: [109.5], bonds: [[0, 1, 0], ...ring(-1 / 3, 0.943)], lone: []};
    const a = n === 3 ? (big ? (h ? 94 : 100) : 107) : big ? (h ? 92 : 103) : 104.5;
    if (n === 2) return {shape: 'gấp khúc', angles: [a], bonds: bent(a), lone: [[0, 0.58, 0.82], [0, 0.58, -0.82]]};
    const r = (2 / Math.sqrt(3)) * Math.sin(rad(a / 2));
    return {shape: 'chóp tam giác', angles: [a], bonds: ring(-Math.sqrt(1 - r * r), r), lone: [[0, 1, 0]]};
  }
  if (total === 5) {
    // cặp electron riêng chiếm chỗ ở mặt phẳng xích đạo
    const flat: V3[] = [0, 1, 2].map((i) => [Math.cos((i * 2 * Math.PI) / 3), 0, Math.sin((i * 2 * Math.PI) / 3)]);
    return {shape: ['lưỡng chóp tam giác', 'bập bênh', 'chữ T', 'thẳng'][e], angles: e === 3 ? [180] : e === 2 ? [90, 180] : [90, 120], bonds: [[0, 1, 0], [0, -1, 0], ...flat.slice(e)], lone: flat.slice(0, e)};
  }
  const axis: V3[] = [[0, 1, 0], [0, -1, 0]];
  const square: V3[] = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];
  return {shape: ['bát diện', 'chóp vuông', 'vuông phẳng'][e] ?? 'bát diện', angles: [90], bonds: [...axis.slice(e), ...square].slice(0, n), lone: axis.slice(0, e)};
}

const sub = (a: V3, k: number, b: V3): V3 => [a[0] - k * b[0], a[1] - k * b[1], a[2] - k * b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.sqrt(dot(a, a));
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** véctơ vuông góc với a, gần r nhất */
const beside = (a: V3, r?: V3): V3 => {
  for (const q of [r, [0, 1, 0], [0, 0, 1], [1, 0, 0]] as (V3 | undefined)[]) {
    const v = q && sub(q, dot(q, a), a);
    if (v && len(v) > 0.12) return norm(v);
  }
  return [0, 0, 1];
};
export const centreOf = (m: Mole, i: number) => centre(m.atoms[i].el, around(m, i).length, loneOf(m, i), around(m, i).every((q) => m.atoms[q.to].el === 'H'));
export interface Space {
  at: V3[];
  /** hướng các cặp electron riêng của từng nguyên tử có từ hai liên kết trở lên */
  lone: {i: number; v: V3}[];
}
/** toạ độ không gian, liên kết dài 1 (với H: 0,8); hình phải là cây (không vòng) */
export function spaceOf(m: Mole, root: number): Space {
  const at: V3[] = m.atoms.map(() => [0, 0, 0]);
  const lone: Space['lone'] = [];
  /** hai nguyên tử vẽ ở cùng một bên của liên kết i–j */
  const sameSide = (i: number, j: number, p: number, q: number) => {
    const s = (k: number) => (m.atoms[j].x - m.atoms[i].x) * (m.atoms[k].y - m.atoms[i].y) - (m.atoms[j].y - m.atoms[i].y) * (m.atoms[k].x - m.atoms[i].x);
    return s(p) * s(q) > 0;
  };
  const go = (i: number, from: number, back?: V3, ref?: V3, refAt = -1) => {
    const links = around(m, i);
    const c = centreOf(m, i);
    const next = links.filter((q) => q.to !== from);
    let turn = (v: V3): V3 => v;
    if (back) {
      // xoay cả cụm: liên kết đầu trỏ về nguyên tử trước, liên kết thứ hai so le với nhánh của nó
      const a0 = c.bonds[0];
      const b0 = beside(a0, c.bonds[1] ?? c.lone[0]);
      // hai nguyên tử cạnh nhau cùng có cặp electron riêng (H–O–O–H, N₂H₄) thì xoắn gần vuông góc, còn lại so le đối nhau
      const twist = ref && c.lone.length > 0 && loneOf(m, from) > 0 && links.find((q) => q.to === from)?.n === 1;
      // liên kết đôi không xoay được: giữ đúng cùng phía hay khác phía (cis, trans) như đã vẽ
      const cis = refAt >= 0 && next.length > 0 && links.find((q) => q.to === from)?.n === 2 && sameSide(from, i, refAt, next[0].to);
      const [a1, b1] = [back, beside(back, ref && (twist ? cross(back, ref) : cis ? ref : ([-ref[0], -ref[1], -ref[2]] as V3)))];
      const [c0, c1] = [cross(a0, b0), cross(a1, b1)];
      turn = (v) => {
        const [p, q, r] = [dot(v, a0), dot(v, b0), dot(v, c0)];
        return [p * a1[0] + q * b1[0] + r * c1[0], p * a1[1] + q * b1[1] + r * c1[1], p * a1[2] + q * b1[2] + r * c1[2]];
      };
    }
    const dirs = c.bonds.map(turn);
    if (links.length > 1) c.lone.map(turn).forEach((v) => lone.push({i, v}));
    next.forEach((q, k) => {
      const d = dirs[k + (back ? 1 : 0)];
      const l = m.atoms[q.to].el === 'H' || m.atoms[i].el === 'H' ? 0.8 : 1;
      at[q.to] = [at[i][0] + d[0] * l, at[i][1] + d[1] * l, at[i][2] + d[2] * l];
      const j = dirs.findIndex((v) => v !== d);
      go(q.to, i, [-d[0], -d[1], -d[2]], dirs[j], j < 0 ? -1 : back ? (j ? next[j - 1].to : from) : next[j].to);
    });
  };
  go(root, -1);
  const c = at.reduce((s, v): V3 => [s[0] + v[0] / at.length, s[1] + v[1] / at.length, s[2] + v[2] / at.length], [0, 0, 0] as V3);
  return {at: at.map((v) => sub(v, 1, c)), lone};
}
/** nguyên tử trung tâm: nhiều nguyên tử gắn vào nhất, rồi độ âm điện nhỏ nhất */
export const heart = (m: Mole) => m.atoms.map((_, i) => i).sort((a, b) => around(m, b).length - around(m, a).length || EL[m.atoms[a].el][1] - EL[m.atoms[b].el][1])[0];

/** tổng các lưỡng cực liên kết và cặp electron riêng có khác 0 không */
export function polar(m: Mole): boolean {
  const s = spaceOf(m, heart(m));
  let d: V3 = [0, 0, 0];
  for (const [a, b] of m.bonds) d = sub(d, -(EL[m.atoms[b].el][1] - EL[m.atoms[a].el][1]), norm(sub(s.at[b], 1, s.at[a])));
  for (const q of s.lone) d = sub(d, -0.5, q.v);
  return len(d) > 0.15;
}
const low = (n: number) => (n > 1 ? String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]) : '');
/** công thức phân tử theo cách viết quen: hữu cơ C rồi H; còn lại H (trừ hợp chất với hydrogen của nhóm 13–15) rồi độ âm điện tăng dần; kèm điện tích ion */
export function formulaOf(m: Mole): string {
  const n = new Map<string, number>();
  m.atoms.forEach((a) => n.set(a.el, (n.get(a.el) ?? 0) + 1));
  const els = [...n.keys()].sort((a, b) => EL[a][1] - EL[b][1]);
  const rest = els.filter((e) => e !== 'H');
  const order = !n.has('H') ? els : n.has('C') && !(m.atoms.length > 3 && n.get('H')! < 3 && n.get('O') === 3) ? ['C', 'H', ...rest.filter((e) => e !== 'C')] : rest.length === 1 && EL[rest[0]][0] < 6 ? [...rest, 'H'] : ['H', ...rest];
  const q = chargeOf(m);
  const up = (k: number) => String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
  const text = order.map((e) => e + low(n.get(e)!)).join('') + (q ? `${Math.abs(q) > 1 ? up(Math.abs(q)) : ''}${q > 0 ? '⁺' : '⁻'}` : '');
  return text === 'HO⁻' ? 'OH⁻' : text;
}
const NAMES: Record<string, string> = {
  'H₂O₂': 'hydrogen peroxide', 'N₂H₄': 'hydrazine', 'HCN': 'hydrogen cyanide', 'CHCl₃': 'trichloromethane (chloroform)',
  'H₂SO₄': 'sulfuric acid', 'HNO₃': 'nitric acid', 'H₂CO₃': 'carbonic acid', 'H₃PO₄': 'phosphoric acid', 'HClO': 'hypochlorous acid', 'SO₃': 'sulfur trioxide', 'PCl₃': 'phosphorus trichloride', 'PCl₅': 'phosphorus pentachloride', 'SF₄': 'sulfur tetrafluoride', 'SF₆': 'sulfur hexafluoride', 'NF₃': 'nitrogen trifluoride', 'NCl₃': 'nitrogen trichloride', 'ClF₃': 'chlorine trifluoride', 'XeF₂': 'xenon difluoride', 'XeF₄': 'xenon tetrafluoride', 'SiH₄': 'silane', 'BeCl₂': 'beryllium chloride', 'BCl₃': 'boron trichloride', 'AlCl₃': 'aluminium chloride', 'CS₂': 'carbon disulfide', 'CO': 'carbon monoxide', 'O₃': 'ozone', 'BrF₅': 'bromine pentafluoride',
  'NH₄⁺': 'ion ammonium', 'H₃O⁺': 'ion hydronium', 'OH⁻': 'ion hydroxide', 'HCO₃⁻': 'ion hydrogencarbonate', 'HSO₄⁻': 'ion hydrogensulfate', 'SO₃²⁻': 'ion sulfite', 'CN⁻': 'ion cyanide', 'ClO⁻': 'ion hypochlorite', 'ClO₃⁻': 'ion chlorate', 'ClO₄⁻': 'ion perchlorate', 'NO₃⁻': 'ion nitrate', 'SO₄²⁻': 'ion sulfate', 'CO₃²⁻': 'ion carbonate', 'PO₄³⁻': 'ion phosphate', 'NO₂⁻': 'ion nitrite',
};
/** khung carbon của phân tử vẽ đủ H, để gọi tên theo danh pháp hữu cơ; null khi không phải hợp chất hữu cơ quen */
function skeletonOf(m: Mole): Skeleton | null {
  const heavy = m.atoms.map((_, i) => i).filter((i) => m.atoms[i].el !== 'H');
  if (chargeOf(m) || !heavy.some((i) => m.atoms[i].el === 'C') || !m.atoms.some((a) => a.el === 'H')) return null;
  const atoms = heavy.map((i) => {
    const {el, x, y} = m.atoms[i];
    const h = around(m, i).filter((q) => m.atoms[q.to].el === 'H').length;
    return {x, y, ...(el === 'C' ? {} : {g: el + (h ? 'H' + (h > 1 ? h : '') : '')})};
  });
  if (atoms.some((a) => 'g' in a && !GROUPS[a.g!])) return null;
  return {atoms, bonds: m.bonds.filter(([a, b]) => heavy.includes(a) && heavy.includes(b)).map(([a, b, n]) => [heavy.indexOf(a), heavy.indexOf(b), n]), arom: [], unread: []};
}
export const nameOf = (m: Mole): string => {
  const k = skeletonOf(m);
  return NAMES[formulaOf(m)] ?? (k && moleculeName(k)) ?? '';
};

const NUM = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu'];
const OPEN: Record<number, string> = {
  2: 'hai phía ngược nhau trên một đường thẳng', 3: 'ba đỉnh một tam giác phẳng, góc 120 độ', 4: 'bốn đỉnh hình tứ diện, góc 109,5 độ',
  5: 'ba ở vòng giữa, một phía trên, một phía dưới', 6: 'sáu đỉnh bát diện, kề nhau thì vuông góc',
};
/** lời kể hình dạng quanh một nguyên tử (`who`) cho người không nhìn thấy hình */
export function shapeTell(who: string, ends: string[], order: number[], lone: number, c: {shape: string; angles: number[]}): string {
  if (ends.length === 1) return `${EL_NAME[ends[0]] === who ? `Hai nguyên tử ${who}` : `Nguyên tử ${who} và nguyên tử ${EL_NAME[ends[0]]}`} nối nhau bằng ${NUM[order[0]]} cặp electron dùng chung.`;
  const kinds = [...new Set(ends)].map((e) => `${NUM[ends.filter((q) => q === e).length]} ${EL_NAME[e]}`).join(lone ? ', ' : ' và ');
  return `Quanh ${who} có ${kinds}${lone ? ` và ${NUM[lone]} cặp electron riêng` : ''}, đẩy nhau ra xa nhất${!lone ? `: ${OPEN[ends.length]}` : c.shape === 'thẳng' || c.shape === 'vuông phẳng' ? ` thành dạng ${c.shape}` : ` thành dạng ${c.shape}, góc khoảng ${String(c.angles[0]).replace('.', ',')} độ`}.`;
}
/** câu thứ hai: vì sao phân cực hay không */
export const polarTell = (yes: boolean, two: boolean) => (yes ? 'Electron lệch về một phía nên phân tử phân cực.' : two ? 'Hai nguyên tử giống nhau nên phân tử không phân cực.' : 'Các phía cân xứng nên phân tử không phân cực.');
/** chữ luôn nằm trên mọi hình nên nguyên tử bị vật gần mắt hơn che thì không ghi kí hiệu */
export const inSight = (i: number, q: {x: number; y: number; z: number; r: number}[]) => q.every((o, j) => j === i || o.z <= q[i].z || Math.hypot(o.x - q[i].x, o.y - q[i].y) > o.r + 4);
