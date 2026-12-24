import {describe, expect, it} from 'vitest';
import {centre, chargeOf, formulaOf, heart, loneOf, nameOf, polar, spaceOf, type Mole} from '../utils/drawn/vsepr';

const mk = (els: string, ...bonds: [number, number, number][]): Mole => ({atoms: els.split(' ').map((el, i) => ({el, x: i, y: 0})), bonds});
const star = (c: string, out: string, n = 1): Mole => mk(`${c} ${out}`, ...out.split(' ').map((_, i): [number, number, number] => [0, i + 1, n]));
describe('hình dạng phân tử theo thuyết đẩy cặp electron', () => {
  it('cặp riêng, hình dạng, phân cực, công thức của nhiều phân tử', () => {
    const T: [Mole, string, number, string, boolean][] = [
      [star('O', 'H H'), 'H₂O', 2, 'gấp khúc', true], [star('N', 'H H H'), 'NH₃', 1, 'chóp tam giác', true], [star('C', 'H H H H'), 'CH₄', 0, 'tứ diện', false], [star('C', 'O O', 2), 'CO₂', 0, 'thẳng', false],
      [star('P', 'Cl Cl Cl Cl Cl'), 'PCl₅', 0, 'lưỡng chóp tam giác', false], [star('S', 'F F F F F F'), 'SF₆', 0, 'bát diện', false], [star('S', 'F F F F'), 'SF₄', 1, 'bập bênh', true], [star('Cl', 'F F F'), 'ClF₃', 2, 'chữ T', true],
      [star('Xe', 'F F'), 'XeF₂', 3, 'thẳng', false], [star('Xe', 'F F F F'), 'XeF₄', 2, 'vuông phẳng', false], [star('S', 'O O O', 2), 'SO₃', 0, 'tam giác phẳng', false], [star('C', 'H Cl Cl Cl'), 'CHCl₃', 0, 'tứ diện', true], [star('S', 'O O', 2), 'SO₂', 1, 'gấp khúc', true],
    ];
    for (const [m, f, lone, shape, p] of T) {
      const h = heart(m);
      expect([formulaOf(m), loneOf(m, h), centre(m.atoms[h].el, m.atoms.length - 1, loneOf(m, h)).shape, polar(m)]).toEqual([f, lone, shape, p]);
    }
  });
  it('ion: điện tích lấy từ điện tích hình thức', () => {
    expect(formulaOf(star('N', 'H H H H'))).toBe('NH₄⁺');
    const no3 = mk('N O O O', [0, 1, 2], [0, 2, 1], [0, 3, 1]);
    expect([chargeOf(no3), formulaOf(no3), nameOf(no3)]).toEqual([-1, 'NO₃⁻', 'ion nitrate']);
  });
  it('phân tử nhiều nguyên tử trung tâm: ethylene phẳng, mọi góc HCH gần 120°; acid viết đúng thứ tự', () => {
    const e = mk('C C H H H H', [0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]);
    const s = spaceOf(e, heart(e)).at;
    const v = s.slice(1).map((q) => q.map((x, i) => x - s[0][i]));
    const vol = (a: number[], b: number[], c: number[]) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    expect(Math.abs(vol(v[1], v[2], v[3])) + Math.abs(vol(v[1], v[2], v[4]))).toBeLessThan(1e-9);
    expect(polar(e)).toBe(false);
    expect(formulaOf(mk('S O O O O H H', [0, 1, 2], [0, 2, 2], [0, 3, 1], [0, 4, 1], [3, 5, 1], [4, 6, 1]))).toBe('H₂SO₄');
    // H–O–O–H xoắn nên phân cực dù công thức viết đối xứng
    expect(polar(mk('O O H H', [0, 1, 1], [0, 2, 1], [1, 3, 1]))).toBe(true);
    expect(nameOf(mk('C H H H O H', [0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [4, 5, 1]))).toBe('methanol');
  });
});
