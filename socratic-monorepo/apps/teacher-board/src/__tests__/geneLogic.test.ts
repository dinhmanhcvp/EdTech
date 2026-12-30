/** Số liệu của các cảnh di truyền, đối chiếu với cách đếm hết từng trường hợp. */
import {describe, expect, it} from 'vitest';
import {mutate, splitOf} from '../utils/drawn/sceneDna';
import {gametes, RULES} from '../utils/drawn/sceneCross';
import {binom, bloodShare, doses, nextGen, partOf, polyGametes, treeOf, type Pool} from '../utils/drawn/sceneGene';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import type {SceneData} from '../utils/presets/types';

const count = (v: string[]) => v.reduce<Record<string, number>>((m, k) => ({...m, [k]: (m[k] ?? 0) + 1}), {});
const read = (fig: object, label: RegExp, t = 99) => {
  const d = drawnScene({num: {}, ...fig} as unknown as Fig) as SceneData;
  const [p, s] = [Object.fromEntries((d.sliders ?? []).map((q) => [q.key, q.value])), Object.fromEntries((d.choices ?? []).map((q) => [q.key, q.value]))];
  return d.readouts!.find((r) => label.test(r.label))!.value(p, t, s);
};

describe('di truyền: số liệu đúng', () => {
  it('cộng gộp: phân bố số allele trội khớp với đếm mọi cặp giao tử', () => {
    for (const [a, b, n] of [['AaBbDd', 'AaBbDd', 3], ['AABbdd', 'aaBbDd', 3], ['AaBb', 'aabb', 2]] as const) {
      const dose = (g: string) => ({h: g.match(/../g)!.filter((q) => q[0] !== q[1]).length, d: g.match(/../g)!.filter((q) => q[0] === q[1] && q[0] === q[0].toUpperCase()).length});
      const all = gametes(a).flatMap((x) => gametes(b).map((y) => [...(x + y)].filter((c) => c === c.toUpperCase()).length));
      doses(dose(a), dose(b), n).forEach((v, k) => expect(v, `${a} × ${b}, ${k} allele trội`).toBeCloseTo(all.filter((q) => q === k).length / all.length, 9));
    }
  });
  it('tương tác hai gene: gộp bốn lớp 9 : 3 : 3 : 1 đúng tên quy luật', () => {
    for (const [rule, {map}] of Object.entries(RULES)) {
      const sum: Record<number, number> = {};
      map.forEach((k, i) => (sum[k] = (sum[k] ?? 0) + [9, 3, 3, 1][i]));
      expect(Object.values(sum).sort().join(), rule).toBe(rule.split(':').map(Number).sort().join());
    }
  });
  it('nhiều cặp gene, giao tử, tứ bội', () => {
    expect([['D', 'Aa', 'Aa'], ['r', 'Aa', 'Aa'], ['Aa', 'Aa', 'aa'], ['AA', 'Aa', 'aa']].map(([w, a, b]) => partOf(a, b, w))).toEqual([0.75, 0.25, 0.5, 0]);
    expect(treeOf(['Aa', 'AA', 'Aa'])).toHaveLength(4);
    expect(count(polyGametes('AAaa').map((g) => [...g].sort().join('')))).toEqual({AA: 1, Aa: 4, aa: 1});
    expect(read({kind: 'poly', p1: 'AAaa', p2: 'AAaa', traits: [{noun: 'quả', d: 'đỏ', r: 'vàng'}]}, /kiểu hình/)).toBe('35 quả đỏ : 1 quả vàng');
    expect(read({kind: 'gamete', g: ['Aa', 'Aa', 'Aa'], letters: ['A', 'B', 'D'], who: 'sperm'}, /Số loại giao tử/)).toBe('2');
  });
  it('quần thể: tự thụ giữ tần số allele, ngẫu phối cân bằng sau một thế hệ, đào thải khớp công thức', () => {
    const p = ([x, y]: Pool) => x + y / 2;
    let v: Pool = [0.2, 0.8, 0];
    for (let i = 0; i < 3; i++) v = nextGen(v, 'self');
    expect(v[1]).toBeCloseTo(0.1, 9);
    expect(p(v)).toBeCloseTo(0.6, 9);
    const one = nextGen([0.3, 0.4, 0.3], 'random');
    nextGen(one, 'random').forEach((q, i) => expect(q).toBeCloseTo(one[i], 9));
    let c: Pool = [0.25, 0.5, 0.25];
    for (let i = 1; i <= 4; i++) {
      c = nextGen(c, 'cull');
      expect(1 - p(c)).toBeCloseTo(0.5 / (1 + i * 0.5), 9);
    }
    expect(bloodShare(0.3, 0.2).reduce((a, q) => a + q, 0)).toBeCloseTo(1, 9);
    expect(bloodShare(0.3, 0.2)[0]).toBeCloseTo(0.39, 9);
  });
  it('nhiều con, gene đột biến, nhân đôi, không phân li', () => {
    expect(binom(3, 1, 0.25)).toBeCloseTo(27 / 64, 9);
    expect(read({kind: 'kids', num: {n: 2, k: 1}, least: true}, /Xác suất đúng số con/)).toBe('0,4375');
    expect(mutate(3000, 600, 'AG')).toEqual([3000, 599, 901]);
    expect(mutate(3000, 600, '-G')).toEqual([2998, 600, 899]);
    expect(read({kind: 'dna', num: {L: 5100, pa: 20}, by: ['L', 'pa']}, /hydrogen/)).toBe('3.900');
    expect(read({kind: 'dna', num: {A: 600, G: 900}, by: ['A', 'G'], mut: '+A'}, /Chiều dài/)).toBe('5.100 Å → 5.103,4 Å');
    expect(read({kind: 'double', num: {k: 5}}, /toàn mạch mới/)).toBe('30');
    expect([splitOf('XY', 'I'), splitOf('XY', 'II'), splitOf('21', 'none')]).toEqual([['XY', 'XY', '', ''], ['XX', '', 'Y', 'Y'], ['1', '1', '1', '1']]);
  });
});
