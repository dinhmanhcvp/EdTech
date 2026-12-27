import {describe, expect, it} from 'vitest';
import {drawnScene, recognizeDrawn} from '../utils/drawn';
import {initialP, initialS} from '../engines/families/Controls';
import {BIO, CHEM, MORE} from './drawnInk.fixture';
import {WEBS} from './lifeInk.fixture';
import {sketchPad} from './drawnInk.fixture';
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
    ['m-xylene', ring([[1], [3]]), 'C₈H₁₀', '1,3-dimethylbenzene (m-xylene)', 'arene (hydrocarbon thơm)'],
    ['4-bromophenol', ring([[2, 'Br'], [5, 'OH']]), 'C₆H₅BrO', '4-bromophenol (vị trí para)', 'phenol, dẫn xuất halogen'],
    ['TNT', ring([[0], [1, 'NO2'], [3, 'NO2'], [5, 'NO2']]), 'C₇H₅N₃O₆', '2,4,6-trinitrotoluene', 'hợp chất nitro'],
    ['cyclohexane', ring([], false), 'C₆H₁₂', 'cyclohexane', 'cycloalkane'],
    ['butane', zig(4), 'C₄H₁₀', 'butane', 'alkane'],
    ['but-2-ene', zig(4, {}, {1: 2}), 'C₄H₈', 'trans-but-2-ene', 'alkene'],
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
    ['ethyl acetate', zig(5, {2: 'O'}, {}, [[1, 'O', 2]]), 'C₄H₈O₂', 'ethyl ethanoate (ethyl acetate)', 'ester'],
    ['3-methylbutanoic acid', zig(4, {0: 'COOH'}, {}, [[2]]), 'C₅H₁₀O₂', '3-methylbutanoic acid', 'carboxylic acid'],
    ['2-chlorobutane', zig(4, {}, {}, [[2, 'Cl']]), 'C₄H₉Cl', '2-chlorobutane', 'dẫn xuất halogen'],
    ['ethylamine', zig(3, {2: 'NH2'}), 'C₂H₇N', 'ethanamine', 'amine'],
    // vòng benzene nhiều nhóm
    ['p-xylene', ring([[0], [3]]), 'C₈H₁₀', '1,4-dimethylbenzene (p-xylene)', 'arene (hydrocarbon thơm)'],
    ['ethyl và methyl', ring([[0], [3, 'C2H5']]), 'C₉H₁₂', '1-ethyl-4-methylbenzene (vị trí para)', 'arene (hydrocarbon thơm)'],
    ['hydroquinone', ring([[1, 'OH'], [4, 'OH']]), 'C₆H₆O₂', 'benzene-1,4-diol (hydroquinone)', 'phenol'],
    ['terephthalic acid', ring([[1, 'COOH'], [4, 'COOH']]), 'C₈H₆O₄', 'benzene-1,4-dicarboxylic acid (terephthalic acid)', 'carboxylic acid'],
    ['salicylic acid', ring([[2, 'OH'], [1, 'COOH']]), 'C₇H₆O₃', '2-hydroxybenzoic acid (salicylic acid)', 'phenol, carboxylic acid'],
    ['picric acid', ring([[0, 'OH'], [1, 'NO2'], [3, 'NO2'], [5, 'NO2']]), 'C₆H₃N₃O₇', '2,4,6-trinitrophenol (picric acid)', 'phenol, hợp chất nitro'],
    ['benzonitrile', ring([[0, 'CN']]), 'C₇H₅N', 'benzonitrile', 'nitrile'],
    ['benzenesulfonic acid', ring([[0, 'SO3H']]), 'C₆H₆O₃S', 'benzenesulfonic acid', 'sulfonic acid'],
    // vòng no
    ['methylcyclohexane', ring([[0]], false), 'C₇H₁₄', 'methylcyclohexane', 'cycloalkane'],
    ['1,3-dimethylcyclohexane', ring([[1], [5]], false), 'C₈H₁₆', '1,3-dimethylcyclohexane', 'cycloalkane'],
    ['cyclohexanol', ring([[2, 'OH']], false), 'C₆H₁₂O', 'cyclohexanol', 'alcohol'],
    // hai nhóm chức, amino acid
    ['ethylene glycol', zig(4, {0: 'OH', 3: 'OH'}), 'C₂H₆O₂', 'ethane-1,2-diol (ethylene glycol)', 'alcohol'],
    ['glycerol', zig(5, {0: 'OH', 4: 'OH'}, {}, [[2, 'OH']]), 'C₃H₈O₃', 'propane-1,2,3-triol (glycerol)', 'alcohol'],
    ['oxalic acid', zig(2, {0: 'COOH', 1: 'COOH'}), 'C₂H₂O₄', 'ethanedioic acid (oxalic acid)', 'carboxylic acid'],
    ['glycine', zig(3, {0: 'NH2', 2: 'COOH'}), 'C₂H₅NO₂', '2-aminoethanoic acid (glycine)', 'amino acid'],
    ['alanine', zig(3, {2: 'COOH'}, {}, [[1, 'NH2']]), 'C₃H₇NO₂', '2-aminopropanoic acid (alanine)', 'amino acid'],
    // ether, ester, amine bậc cao
    ['dimethyl ether', zig(3, {1: 'O'}), 'C₂H₆O', 'methoxymethane (dimethyl ether)', 'ether'],
    ['ethyl methyl ether', zig(4, {1: 'O'}), 'C₃H₈O', 'methoxyethane (ethyl methyl ether)', 'ether'],
    ['methyl formate', zig(3, {1: 'O'}, {}, [[2, 'O', 2]]), 'C₂H₄O₂', 'methyl methanoate (methyl formate)', 'ester'],
    ['ethylmethylamine', zig(4, {2: 'NH'}), 'C₃H₉N', 'N-methylethanamine (ethylmethylamine)', 'amine'],
    ['trimethylamine', zig(3, {1: 'N'}, {}, [[1]]), 'C₃H₉N', 'N,N-dimethylmethanamine (trimethylamine)', 'amine'],
    ['acetamide', zig(3, {2: 'NH2'}, {}, [[1, 'O', 2]]), 'C₂H₅NO', null, 'amide'],
    // số chỉ vị trí
    ['chloroethene', zig(3, {2: 'Cl'}, {0: 2}), 'C₂H₃Cl', 'chloroethene', 'dẫn xuất halogen'],
    ['brom đứng trước chlor', zig(4, {}, {}, [[1, 'Cl'], [2, 'Br']]), 'C₄H₈BrCl', '2-bromo-3-chlorobutane', 'dẫn xuất halogen'],
    ['prop-2-en-1-ol', zig(4, {0: 'OH'}, {2: 2}), 'C₃H₆O', 'prop-2-en-1-ol', 'alcohol'],
  ])('%s', (_n, m, f, name, fam) => {
    expect(say(m)).toEqual([f, name, fam]);
  });

  it('dạng cis hay trans theo đúng hình đã vẽ', () => {
    const but = (y: number): Skeleton => ({atoms: [{x: 0, y: 50}, {x: 50, y: 0}, {x: 120, y: 0}, {x: 170, y}], bonds: [[0, 1, 1], [1, 2, 2], [2, 3, 1]], arom: [], unread: []});
    expect([50, -50, 0].map((y) => moleculeName(but(y)))).toEqual(['cis-but-2-ene', 'trans-but-2-ene', 'but-2-ene']);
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

describe('vật vẽ bằng phấn: kéo đúng chiều', () => {
  const grab = (ink: Parameters<typeof recognizeDrawn>[0], subject: 'CHEMISTRY' | 'BIOLOGY', typed?: Parameters<typeof recognizeDrawn>[1]) => {
    const hit = recognizeDrawn(ink, {subject, ...typed})[0];
    const scene = drawnScene(hit.fig);
    const was = {...initialP(scene), ...initialS(scene)};
    return {was, grips: hit.grips!(hit.fig.num), at: (name: string) => hit.grips!(hit.fig.num).find((g) => g.name === name)!};
  };
  const mid = (b: {x0: number; x1: number; y0: number; y1: number}) => ({x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2});
  const by = (p: {x: number; y: number}, x: number, y: number) => ({x: p.x + x, y: p.y + y});

  it('vỏ nguyên tử: electron kéo ra thì bớt, kéo vào thì thêm; hạt nhân kéo lên thì thêm proton', () => {
    const {was, grips, at} = grab(CHEM.bohrNa(1), 'CHEMISTRY');
    const nucleus = mid(at('hạt nhân').box);
    const e = grips[0];
    const from = mid(e.box);
    const out = {x: from.x + (from.x - nucleus.x) * 0.5, y: from.y + (from.y - nucleus.y) * 0.5};
    const back = {x: from.x - (from.x - nucleus.x) * 0.5, y: from.y - (from.y - nucleus.y) * 0.5};
    expect(e.move(out, from, was).e).toBeLessThan(Number(was.e));
    expect(e.move(back, from, was).e).toBeGreaterThan(Number(was.e));
    expect(at('hạt nhân').move(by(nucleus, 0, -60), nucleus, was).z).toBeGreaterThan(Number(was.z));
  });
  it('phenol: đưa tay ở đầu mạch thì đổi nhóm, đặt yên thì giữ OH đã viết', () => {
    const {was, at} = grab(CHEM.phenol(1), 'CHEMISTRY');
    const g = at('nhóm ở đầu 1');
    expect(g.move(mid(g.box), mid(g.box), was).g0).toBe(was.g0);
    expect(g.move(by(mid(g.box), 0, -30), mid(g.box), was).g0).not.toBe(was.g0);
  });
  it('khung lai: đưa tay sang ở hàng bố đổi thẻ bố, ở cột mẹ đổi thẻ mẹ', () => {
    const {was, at} = grab(MORE.cross(1), 'BIOLOGY');
    for (const [name, key] of [['kiểu gene bố', 'p2'], ['kiểu gene mẹ', 'p1']]) {
      const g = at(name);
      expect(Object.keys(g.move(by(mid(g.box), 70, 0), mid(g.box), was))).toEqual([key]);
      expect(g.move(by(mid(g.box), 70, 0), mid(g.box), was)[key]).not.toBe(was[key]);
    }
  });
  it('phả hệ: tay ở người nào thì xem người đó', () => {
    const {was, grips} = grab(BIO.pedigree(1), 'BIOLOGY');
    grips.forEach((g, i) => expect(g.move(mid(g.box), mid(g.box), was).who).toBe(String(i)));
  });
  it('lưới thức ăn: nhấc loài nào ra thì bớt loài đó, nhấc lần nữa thì trả lại', () => {
    const c = Object.values(WEBS)[0];
    const {was, grips} = grab(c.draw(sketchPad(3)), 'BIOLOGY', {typed: c.typed});
    const g = grips[1];
    const from = mid(g.box);
    expect(g.move(from, from, was).cut).toBe('-1');
    expect(g.move(by(from, 80, 0), from, was).cut).toBe('1');
    expect(g.move(by(from, 80, 0), from, {...was, cut: '1'}).cut).toBe('-1');
  });
});

describe('mạch hai carbon không ghi số chỉ vị trí', () => {
  it.each([['OH', 'ethenol'], ['NH2', 'ethenamine']])('CH₂=CH–%s', (g, name) => expect(moleculeName(zig(3, {2: g}, {0: 2}))).toBe(name));
});
