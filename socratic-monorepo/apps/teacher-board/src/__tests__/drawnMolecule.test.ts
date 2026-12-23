import {describe, expect, it} from 'vitest';
import {expand, family, formula, moleculeName, readGroup, space, type Skeleton} from '../utils/drawn/molecule';

const zig = (n: number, groups: Record<number, string> = {}, orders: Record<number, number> = {}, side: [number, string?, number?][] = []): Skeleton => {
  const atoms: Skeleton['atoms'] = Array.from({length: n}, (_, i) => ({x: i * 87, y: i % 2 ? -50 : 0, ...(groups[i] ? {g: groups[i]} : {})}));
  const bonds: Skeleton['bonds'] = Array.from({length: n - 1}, (_, i) => [i, i + 1, orders[i] ?? 1]);
  side.forEach(([at, g, o]) => {
    const again = bonds.some(([a, b]) => a === at && b >= n); // nhánh thứ hai cùng đỉnh xoè sang bên
    atoms.push({x: atoms[at].x + (again ? 60 : 0), y: atoms[at].y + (at % 2 ? -100 : 100) * (again ? 0.8 : 1), ...(g ? {g} : {})});
    bonds.push([at, atoms.length - 1, o ?? 1]);
  });
  return {atoms, bonds, arom: [], unread: []};
};
const ring = (subs: [number, string?][] = [], arom = true): Skeleton => {
  const at = (k: number, r: number) => ({x: r * Math.cos((k * Math.PI) / 3), y: r * Math.sin((k * Math.PI) / 3)});
  return {
    atoms: [...Array.from({length: 6}, (_, k) => at(k, 100)), ...subs.map(([k, g]) => ({...at(k, 200), ...(g ? {g} : {})}))],
    bonds: [...Array.from({length: 6}, (_, k): [number, number, number] => [k, (k + 1) % 6, 1]), ...subs.map(([k], i): [number, number, number] => [k, 6 + i, 1])],
    arom: arom ? [[0, 1, 2, 3, 4, 5]] : [], unread: [],
  };
};
const say = (m: Skeleton) => [formula(expand(m)).text, moleculeName(m), family(m)];

describe('công thức khung → công thức phân tử, tên, loại chất', () => {
  it.each<[string, Skeleton, string, string | null, string]>([
    ['benzene', ring(), 'C₆H₆', 'benzene', 'arene (hydrocarbon thơm)'],
    ['toluene', ring([[0]]), 'C₇H₈', 'toluene (methylbenzene)', 'arene (hydrocarbon thơm)'],
    ['phenol', ring([[1, 'OH']]), 'C₆H₆O', 'phenol', 'phenol'],
    ['benzoic acid', ring([[1, 'COOH']]), 'C₇H₆O₂', 'benzoic acid', 'carboxylic acid'],
    ['nitrobenzene', ring([[1, 'NO2']]), 'C₆H₅NO₂', 'nitrobenzene', 'hợp chất nitro'],
    ['m-xylene', ring([[1], [3]]), 'C₈H₁₀', '3-methyltoluene (vị trí meta)', 'arene (hydrocarbon thơm)'],
    ['4-bromophenol', ring([[2, 'Br'], [5, 'OH']]), 'C₆H₅BrO', '4-bromophenol (vị trí para)', 'phenol, dẫn xuất halogen'],
    ['TNT', ring([[0], [1, 'NO2'], [3, 'NO2'], [5, 'NO2']]), 'C₇H₅N₃O₆', '2,4,6-trinitrotoluene', 'hợp chất nitro'],
    ['cyclohexane', ring([], false), 'C₆H₁₂', 'cyclohexane', 'cycloalkane'],
    ['butane', zig(4), 'C₄H₁₀', 'butane', 'alkane'],
    ['but-2-ene', zig(4, {}, {1: 2}), 'C₄H₈', 'but-2-ene', 'alkene'],
    ['but-1-yne', zig(4, {}, {2: 3}), 'C₄H₆', 'but-1-yne', 'alkyne'],
    ['buta-1,3-diene', zig(4, {}, {0: 2, 2: 2}), 'C₄H₆', 'buta-1,3-diene', 'alkadiene'],
    ['isobutane', zig(3, {}, {}, [[1]]), 'C₄H₁₀', '2-methylpropane', 'alkane'],
    ['2,2-dimethylpropane', zig(3, {}, {}, [[1], [1]]), 'C₅H₁₂', '2,2-dimethylpropane', 'alkane'],
    ['isoprene', zig(4, {}, {0: 2, 2: 2}, [[1]]), 'C₅H₈', '2-methylbuta-1,3-diene', 'alkadiene'],
    ['ethanol', zig(3, {2: 'OH'}), 'C₂H₆O', 'ethanol', 'alcohol'],
    ['propan-2-ol', zig(3, {}, {}, [[1, 'OH']]), 'C₃H₈O', 'propan-2-ol', 'alcohol'],
    ['acetic acid, nhóm viết gọn', zig(2, {1: 'COOH'}), 'C₂H₄O₂', 'ethanoic acid (acetic acid)', 'carboxylic acid'],
    ['acetic acid, vẽ đủ', zig(3, {2: 'OH'}, {}, [[1, 'O', 2]]), 'C₂H₄O₂', 'ethanoic acid (acetic acid)', 'carboxylic acid'],
    ['acetone', zig(3, {}, {}, [[1, 'O', 2]]), 'C₃H₆O', 'propanone (acetone)', 'ketone'],
    ['ethyl acetate', zig(5, {2: 'O'}, {}, [[1, 'O', 2]]), 'C₄H₈O₂', null, 'ester'],
    ['3-methylbutanoic acid', zig(4, {0: 'COOH'}, {}, [[2]]), 'C₅H₁₀O₂', '3-methylbutanoic acid', 'carboxylic acid'],
    ['2-chlorobutane', zig(4, {}, {}, [[2, 'Cl']]), 'C₄H₉Cl', '2-chlorobutane', 'dẫn xuất halogen'],
    ['ethylamine', zig(3, {2: 'NH2'}), 'C₂H₇N', 'ethanamine', 'amine'],
  ])('%s', (_n, m, f, name, fam) => {
    expect(say(m)).toEqual([f, name, fam]);
  });

  it('carbon vượt hóa trị 4 thì báo', () => {
    const m = zig(3, {}, {0: 2, 1: 2}, [[1]]);
    expect(expand(m).over).toEqual([1]);
    expect(expand(zig(3)).over).toEqual([]);
  });

  it('dựng không gian đủ nguyên tử, không chồng nhau', () => {
    for (const m of [ring(), ring([[0, 'COOH']]), ring([[0, 'NO2'], [3, 'OH']]), zig(4), zig(4, {}, {1: 2}), zig(3, {}, {}, [[1], [1]]), zig(5, {2: 'O'}, {}, [[1, 'O', 2]])]) {
      const s = space(m);
      const n = formula(expand(m)).count;
      expect(s.atoms.length).toBe(Object.values(n).reduce((a, b) => a + b, 0));
      s.atoms.forEach((a, i) => s.atoms.slice(i + 1).forEach((b) => expect(Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])).toBeGreaterThan(0.4)));
    }
  });

  it('đọc nhóm viết ngược, viết LaTeX', () => {
    expect(['HO', 'H_{2}N', '\\mathrm{COOH}', 'O₂N', 'CH_3', 'cl', 'xyz'].map(readGroup)).toEqual(['OH', 'NH2', 'COOH', 'NO2', 'CH3', 'Cl', null]);
  });
});
