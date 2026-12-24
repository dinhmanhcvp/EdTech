import {describe, expect, it} from 'vitest';
import {benchRay, images, nOf, trace, type Piece, type XY} from '../utils/drawn/light';

const L = (sign: 1 | -1): Piece => ({t: 'lens', sign});
describe('quang hình tính tay', () => {
  it('hai thấu kính: ảnh của kính trước là vật của kính sau, kể cả vật ảo', () => {
    // d₁ = 30, f₁ = 20 → d₁′ = 60; a = 40 → d₂ = −20; f₂ = 20 → d₂′ = 10; k = (−2)(0,5) = −1
    const q = images([L(1), L(1)], {d: 30, h: 2, f1: 20, f2: 20, a1: 40});
    expect(q[0].q).toBeCloseTo(60);
    expect(q[1].d).toBeCloseTo(-20);
    expect(q[1].q).toBeCloseTo(10);
    expect(q[1].y).toBeCloseTo(-2);
    // hội tụ 20 rồi phân kì 10 đặt cách 10: vô cực (f₁ + f₂ = a)
    expect(images([L(1), L(-1)], {d: 1e9, h: 1, f1: 20, f2: 10, a1: 10})[1].far).toBe(true);
  });
  it('gương lõm, gương phẳng, kính ghép gương; mọi tia đều qua ảnh cuối', () => {
    const hollow = images([{t: 'mirror', sign: 1}], {d: 30, h: 1, f1: 20})[0];
    expect(hollow.z).toBeCloseTo(-60);
    expect(hollow.y).toBeCloseTo(-2);
    const flat = images([{t: 'mirror', sign: 0}], {d: 30, h: 1})[0];
    expect([flat.z, flat.y]).toEqual([30, 1]);
    for (const g of [[L(1), {t: 'mirror', sign: 0}], [L(-1), {t: 'mirror', sign: 1}], [L(1), L(-1), L(1)]] as Piece[][]) {
      const p = {d: 35, h: 1.5, f1: 12, f2: 9, f3: 14, a1: 17, a2: 6};
      const im = images(g, p).at(-1)!;
      for (const k of [0, -0.04, 0.03]) {
        const r = benchRay(g, p, k);
        const [z, y] = r.pts.at(-1)!;
        expect(y + r.slope * r.dir * (im.z - z)).toBeCloseTo(im.y, 6);
      }
    }
  });
  it('lăng kính 60°, n = 1,5: góc lệch cực tiểu 37,2°; bản mặt song song: tia ló song song tia tới', () => {
    const h = 200 * Math.sin(Math.PI / 3);
    const tri: XY[] = [[0, 0], [200, 0], [100, -h]];
    const at = (deg: number) => {
      // tia tới mặt trái tại trung điểm, góc tới `deg`, từ phía đáy
      const n: XY = [-Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)];
      const t: XY = [-Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)];
      const a = (deg * Math.PI) / 180;
      const s: XY = [50 + 90 * (n[0] * Math.cos(a) + t[0] * Math.sin(a)), -h / 2 + 90 * (n[1] * Math.cos(a) + t[1] * Math.sin(a))];
      const u: XY = [(50 - s[0]) / 90, (-h / 2 - s[1]) / 90];
      const q = trace([{pts: tri}], [], s, u, 1.5);
      return {q, D: (Math.acos(u[0] * q.dir[0] + u[1] * q.dir[1]) * 180) / Math.PI};
    };
    expect(at(48.59).D).toBeCloseTo(37.18, 1);
    expect(at(40).D).toBeGreaterThan(37.18);
    expect(at(60).D).toBeGreaterThan(37.18);
    const slab = trace([{pts: [[0, 0], [300, 0], [300, 80], [0, 80]]}], [], [50, -100], [Math.SQRT1_2, Math.SQRT1_2], 1.5);
    expect(slab.hits.map((x) => x.kind)).toEqual(['refract', 'refract']);
    expect(slab.hits[0].r).toBeCloseTo(28.13, 1);
    expect(slab.dir[0]).toBeCloseTo(Math.SQRT1_2);
  });
  it('phản xạ toàn phần trong lăng kính vuông cân; hai gương vuông góc trả tia về ngược chiều', () => {
    const q = trace([{pts: [[0, 0], [0, -200], [200, 0]]}], [], [-100, -60], [1, 0], 1.5);
    expect(q.hits.map((x) => x.kind)).toEqual(['refract', 'total', 'refract']);
    expect(q.dir[1]).toBeCloseTo(1);
    const m = trace([], [{a: [0, 0], b: [300, 0], n: [0, -1]}, {a: [0, 0], b: [0, -300], n: [1, 0]}], [250, -170], [-0.8, 0.6], 1);
    expect(m.hits.length).toBe(2);
    expect(m.dir[0]).toBeCloseTo(0.8);
    expect(m.dir[1]).toBeCloseTo(-0.6);
    expect(nOf(1.6, 0.41)).toBeGreaterThan(nOf(1.6, 0.68));
  });
});
