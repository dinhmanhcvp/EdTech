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
  const n = people.length;
  const g = new Array<number>(n).fill(0);
  const geno = people.map(() => [0, 0, 0]);
  const next = pairs.map(() => ({any: 0, son: 0, daughter: 0}));
  let total = 0;
  const prior = (male: boolean, k: number) => (mode === 'y' && !male ? 1 : mode !== 'ar' && mode !== 'ad' && male ? [1 - q, q][k] : [(1 - q) ** 2, 2 * q * (1 - q), q * q][k]);
  const child = (d: number, m: number, male: boolean) => copies(mode, male).reduce((s, k) => s + (ill(mode, male, k) ? pass(mode, d, m, male, k) : 0), 0);
  // người trong danh sách xếp theo thế hệ nên bố mẹ luôn đứng trước con
  const go = (i: number, w: number) => {
    if (w === 0) return;
    if (i === n) {
      total += w;
      g.forEach((k, j) => (geno[j][k] += w));
      pairs.forEach(([a, b], j) => {
        const [d, m] = people[a].male ? [g[a], g[b]] : [g[b], g[a]];
        const [s, t] = [child(d, m, true), child(d, m, false)];
        next[j].son += w * s;
        next[j].daughter += w * t;
        next[j].any += (w * (s + t)) / 2;
      });
      return;
    }
    const p = people[i];
    for (const k of copies(mode, p.male)) {
      if (ill(mode, p.male, k) !== p.sick) continue;
      g[i] = k;
      go(i + 1, w * (p.dad === undefined ? prior(p.male, k) : pass(mode, g[p.dad], g[p.mom!], p.male, k)));
    }
  };
  go(0, 1);
  if (!total) return {ok: false, geno, next};
  return {ok: true, geno: geno.map((r) => r.map((v) => v / total)), next: next.map((r) => ({any: r.any / total, son: r.son / total, daughter: r.daughter / total}))};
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
