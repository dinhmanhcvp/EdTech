/** Mạch nhiều linh kiện vẽ tay (complexInk.fixture): đủ linh kiện, đúng cách nối; đọc sai thì không được báo chắc chắn */
import {describe, expect, it} from 'vitest';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {pen} from './circuitInk.fixture';
import {COMPLEX, drawComplex, truth, wrongIn} from './complexInk.fixture';
import {asHand} from './handInk.fixture';

describe('mạch phức tạp vẽ tay', () => {
  const human: {name: string; wrong: string | null; sure: boolean}[] = [];
  for (const [name, spec] of Object.entries(COMPLEX))
    it(name, () => {
      const want = truth(spec);
      for (const seed of [1, 2, 3]) {
        const c = recognizeCircuit(drawComplex(spec, pen(seed)));
        expect([seed, wrongIn(c?.circuit, want), c?.sure]).toEqual([seed, null, true]);
      }
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const c = recognizeCircuit(asHand(seed, () => drawComplex(spec, pen(seed))));
        human.push({name: `${name} ${seed}`, wrong: wrongIn(c?.circuit, want), sure: !!c?.sure});
      }
    }, 20000);

  it('nét tay người: trên 96% đúng cả linh kiện lẫn cách nối; chắc chắn mà sai không quá 2%', () => {
    expect(human.length).toBe(6 * Object.keys(COMPLEX).length);
    const bad = human.filter((q) => q.wrong);
    expect(bad.length / human.length, bad.map((q) => `${q.name}: ${q.wrong}`).join('\n')).toBeLessThan(0.04);
    expect(bad.filter((q) => q.sure).length / human.length).toBeLessThanOrEqual(0.02);
  });

  it('vẽ nhỏ còn 55%, 45% (hộp điện trở dài chừng 35 đơn vị), điểm chạm thưa như khung cảm ứng: vẫn đủ linh kiện', () => {
    const bad: string[] = [];
    for (const [name, spec] of Object.entries(COMPLEX)) for (const k of [0.55, 0.45]) {
      const small = drawComplex(spec, pen(3)).map((s) => {
        const out: {x: number; y: number}[] = [];
        s.points.forEach((p, i) => {
          const q = {x: Math.floor(p.x * k), y: Math.floor(p.y * k)}; // khung cảm ứng báo toạ độ nguyên
          if (!out.length || i === s.points.length - 1 || Math.hypot(q.x - out[out.length - 1].x, q.y - out[out.length - 1].y) > 2) out.push(q);
        });
        return {points: out};
      });
      const c = recognizeCircuit(small);
      const wrong = wrongIn(c?.circuit, truth(spec));
      if (wrong) bad.push(`${name}, cỡ ${k}${c?.sure ? ', báo CHẮC' : ''}: ${wrong}`);
    }
    // vài kí hiệu nhỏ quá thì đọc sót được, nhưng không được báo chắc
    expect(bad.length, bad.join('\n')).toBeLessThanOrEqual(1);
    expect(bad.filter((q) => q.includes('CHẮC'))).toEqual([]);
  }, 60000);

  it('sơ đồ dang dở, còn đầu dây hở: đọc được nhưng không báo chắc chắn', () => {
    const p = pen(1);
    // khung thiếu hẳn cạnh dưới: hai đầu dây bỏ lửng
    const c = recognizeCircuit([...p.battery(100, 220, true), p.line([100, 213], [100, 100], [262, 100]), ...p.box(300, 100, 76, 28), p.line([338, 100], [500, 100], [500, 300]), p.line([100, 227], [100, 300])]);
    expect(c?.circuit.parts.map((q) => q.kind).sort()).toEqual(['battery', 'resistor']);
    expect(c?.sure).toBe(false);
  });
});
