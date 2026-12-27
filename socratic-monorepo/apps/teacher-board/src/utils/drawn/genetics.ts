/** Suy luận trên phả hệ một gene hai allele: liệt kê mọi cách gán kiểu gene hợp lệ, tính xác suất từng người và của người con tiếp theo. */
import type {Person} from './chembio';

export type Mode = 'ar' | 'ad' | 'xr' | 'xd' | 'y';
export const MODES: Record<Mode, string> = {
  ar: 'Lặn, NST thường', ad: 'Trội, NST thường', xr: 'Lặn, NST X', xd: 'Trội, NST X', y: 'Nằm trên NST Y',
};
/** số allele gây bệnh: người thường 0–2; nam trên X chỉ 0–1; gene trên Y thì nữ không có */
const copies = (mode: Mode, male: boolean) => (mode === 'y' ? (male ? [0, 1] : [0]) : mode[0] === 'x' && male ? [0, 1] : [0, 1, 2]);
export const ill = (mode: Mode, male: boolean, g: number) => (mode === 'y' ? male && g === 1 : mode === 'ar' ? g === 2 : mode === 'ad' || mode === 'xd' ? g > 0 : male ? g === 1 : g === 2);
/** xác suất con mang g allele bệnh khi biết bố, mẹ */
export function pass(mode: Mode, dad: number, mom: number, male: boolean, g: number): number {
  if (mode === 'y') return g === (male ? dad : 0) ? 1 : 0;
  const m1 = mom / 2;
  if (mode[0] === 'x') {
    if (male) return g === 1 ? m1 : 1 - m1;
    const f1 = dad; // bố chỉ có một X, luôn truyền cho con gái
    return g === 2 ? f1 * m1 : g === 0 ? (1 - f1) * (1 - m1) : f1 * (1 - m1) + (1 - f1) * m1;
  }
  const f1 = dad / 2;
  return g === 2 ? f1 * m1 : g === 0 ? (1 - f1) * (1 - m1) : f1 * (1 - m1) + (1 - f1) * m1;
}
export interface Reading {
  ok: boolean;
  /** xác suất mỗi kiểu gene của từng người (theo số allele bệnh) */
  geno: number[][];
  /** với từng cặp vợ chồng: xác suất con tiếp theo mắc bệnh, riêng con trai, con gái */
  next: {any: number; son: number; daughter: number}[];
}
/** q: tần số allele gây bệnh ở người ngoài gia đình (chỉ dùng cho người không có bố mẹ trong sơ đồ) */
export function solvePedigree(people: Person[], pairs: [number, number][], mode: Mode, q: number): Reading {
  const prior = (male: boolean, k: number) => (mode === 'y' && !male ? 1 : mode !== 'ar' && mode !== 'ad' && male ? [1 - q, q][k] : [(1 - q) ** 2, 2 * q * (1 - q), q * q][k]);
  const child = (d: number, m: number, male: boolean) => copies(mode, male).reduce((s, k) => s + (ill(mode, male, k) ? pass(mode, d, m, male, k) : 0), 0);
  // mỗi người một thừa số: tần số trong quần thể hoặc phép truyền từ bố mẹ, bỏ kiểu gene trái kiểu hình
  const facts = people.map((p, i) => factor(p.dad === undefined ? [i] : [p.dad, p.mom!, i], (g) => {
    const k = g[g.length - 1];
    if (!copies(mode, p.male).includes(k) || ill(mode, p.male, k) !== p.sick) return 0;
    return p.dad === undefined ? prior(p.male, k) : pass(mode, g[0], g[1], p.male, k);
  }));
  const geno = people.map((_, i) => marginal(facts, [i]));
  const total = people.length ? geno[0].reduce((a, v) => a + v, 0) : 1;
  const next = pairs.map(() => ({any: 0, son: 0, daughter: 0}));
  if (!total) return {ok: false, geno, next};
  pairs.forEach(([a, b], j) => {
    const [d, m] = people[a].male ? [a, b] : [b, a];
    marginal(facts, [d, m]).forEach((w, k) => {
      if (!w) return;
      const [s, t] = [child(k % 3, Math.floor(k / 3), true), child(k % 3, Math.floor(k / 3), false)];
      next[j].son += (w * s) / total;
      next[j].daughter += (w * t) / total;
      next[j].any += (w * (s + t)) / 2 / total;
    });
  });
  return {ok: true, geno: geno.map((r) => r.map((v) => v / total)), next};
}
/** bảng trọng số trên một nhóm người, mỗi người 3 mức (0, 1, 2 allele bệnh); người đầu là chữ số thấp nhất */
interface Factor {v: number[]; t: number[]}
function factor(v: number[], f: (g: number[]) => number): Factor {
  return {v, t: Array.from({length: 3 ** v.length}, (_, n) => f(v.map((_, j) => Math.floor(n / 3 ** j) % 3)))};
}
/** nhân các bảng rồi cộng bỏ mọi người không nằm trong `keep` */
function join(fs: Factor[], keep: number[]): Factor {
  const all = [...new Set([...keep, ...fs.flatMap((q) => q.v)])];
  const out: Factor = {v: keep, t: new Array<number>(3 ** keep.length).fill(0)};
  const g: number[] = [];
  for (let n = 0; n < 3 ** all.length; n++) {
    all.forEach((v, j) => (g[v] = Math.floor(n / 3 ** j) % 3));
    out.t[n % out.t.length] += fs.reduce((w, q) => w && w * q.t[q.v.reduce((s, v, j) => s + g[v] * 3 ** j, 0)], 1);
  }
  return out;
}
/** khử dần từng người (người dính ít người khác nhất trước): phả hệ 20 người vẫn tức thì, kết quả như liệt kê hết */
function marginal(facts: Factor[], keep: number[]): number[] {
  let fs = facts;
  const rest = new Set(fs.flatMap((q) => q.v).filter((v) => !keep.includes(v)));
  while (rest.size) {
    let best: {v: number; near: number[]} | undefined;
    for (const v of rest) {
      const near = [...new Set(fs.filter((q) => q.v.includes(v)).flatMap((q) => q.v))].filter((u) => u !== v);
      if (!best || near.length < best.near.length) best = {v, near};
    }
    const {v, near} = best!;
    fs = [...fs.filter((q) => !q.v.includes(v)), join(fs.filter((q) => q.v.includes(v)), near)];
    rest.delete(v);
  }
  return join(fs, keep).t;
}
/** allele gây bệnh là A (trội) hay a (lặn) */
export const genoName = (mode: Mode, male: boolean, k: number) => {
  if (mode === 'y') return male ? `XY${k ? 'ᵃ' : 'ᴬ'}` : 'XX';
  const [bad, good] = mode[1] === 'd' ? ['A', 'a'] : ['a', 'A'];
  if (mode[0] === 'x') {
    const X = (c: string) => `X${c === 'A' ? 'ᴬ' : 'ᵃ'}`;
    if (male) return `${X(k ? bad : good)}Y`;
    return k === 2 ? X(bad) + X(bad) : k === 0 ? X(good) + X(good) : 'XᴬXᵃ';
  }
  return k === 2 ? bad + bad : k === 0 ? good + good : 'Aa';
};
/** 0,6667 → "2/3" khi khớp phân số mẫu nhỏ */
export const asFraction = (v: number): string => {
  if (v < 1e-9) return '0';
  if (v > 1 - 1e-9) return '1';
  for (let d = 2; d <= 64; d++) {
    const n = Math.round(v * d);
    if (n && Math.abs(n / d - v) < 1e-7) return `${n}/${d}`;
  }
  return v.toLocaleString('vi-VN', {maximumFractionDigits: 3});
};
