import {describe, expect, it} from 'vitest';
import {chainsOf, crowd, levelsOf, sharedOf, type Link} from '../utils/drawn/foodWeb';
import {offspring} from '../utils/drawn/sceneCross';
import {parentOf} from '../utils/drawn/readLife';

// cỏ → thỏ → cáo → hổ ; cỏ → chuột → rắn → đại bàng ; chuột → cáo
const names = ['Cỏ', 'Thỏ', 'Chuột', 'Cáo', 'Rắn', 'Đại bàng', 'Vi sinh vật'];
const links: Link[] = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [4, 5], [3, 6]];
describe('lưới thức ăn', () => {
  it('bậc, số chuỗi, mắt xích chung; vòng kín thì không nhận', () => {
    expect(levelsOf(7, links)!.map((q) => q[1])).toEqual([1, 2, 2, 3, 3, 4, 4]);
    expect(chainsOf(names, links)).toEqual([[0, 1, 3], [0, 2, 3], [0, 2, 4, 5]]);
    expect(sharedOf(names, links).map((i) => names[i])).toEqual(['Cỏ', 'Chuột', 'Cáo']);
    expect(levelsOf(3, [[0, 1], [1, 2], [2, 0]])).toBeNull();
  });
  it('đủ loài thì đứng yên; mất một loài thì con mồi của nó tăng, kẻ chỉ ăn nó chết đói', () => {
    expect(crowd(names, links, -1, 14)).toEqual(names.map(() => 1));
    const v = crowd(names, links, 4, 14);
    expect(v[2]).toBeGreaterThan(1.02);
    expect(v[5]).toBeLessThan(0.1);
    expect(crowd(names, links, 0, 14).slice(0, 6).every((x) => x < 0.1)).toBe(true);
    expect(crowd(names, links, 6, 14)[0]).toBeLessThan(0.9);
  });
});
describe('lai: đọc giao tử và tỉ lệ', () => {
  it('chữ cái nào cũng được; gene trên X; nhóm máu', () => {
    expect(parentOf(['DE', 'De', 'dE', 'de'])).toMatchObject({geno: 'AaBb', letters: ['D', 'E'], genes: 2});
    expect(parentOf(['Ab', 'ab'])).toMatchObject({geno: 'Aabb'});
    expect(parentOf(['XA', 'Y'])).toMatchObject({mode: 'x', geno: 'MY'});
    expect(parentOf(['IA', 'i'])).toMatchObject({mode: 'abo', geno: 'Pi'});
    expect(parentOf(['A', 'b'])).toBeNull();
  });
  it('tỉ lệ kiểu hình', () => {
    const r = (a: string, b: string, m: '' | 'x' | 'abo' = '', half = false) => offspring(a, b, m, half).pheno.map((q) => q[1]).join(':');
    expect(r('AaBbDd', 'AaBbDd')).toBe('27:9:9:9:3:3:3:1');
    expect(r('AaBb', 'aabb')).toBe('1:1:1:1');
    expect(r('Aa', 'Aa', '', true)).toBe('2:1:1');
    expect(offspring('Mm', 'MY', 'x').pheno).toEqual([['cái mắt đỏ', 2], ['đực mắt trắng', 1], ['đực mắt đỏ', 1]]);
    expect(r('Pi', 'Qi', 'abo')).toBe('1:1:1:1');
  });
});
