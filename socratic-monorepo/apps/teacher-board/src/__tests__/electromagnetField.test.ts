// Đường sức nam châm điện: chiều theo I, khép kín, dồn vào lõi, nhiều đường hơn khi B lớn
import {describe, expect, it} from 'vitest';
import {along, BOX, fieldAt, fieldLines, wiresOf} from '../utils/presets/electromagnetField';

describe('Từ trường nam châm điện (mặt cắt)', () => {
  it('trong ống B dọc trục, đổi chiều khi đổi chiều dòng điện; I = 0 thì không có', () => {
    const [bx, by] = fieldAt(wiresOf(500, 2, -14), 0, 0);
    expect(bx).toBeGreaterThan(0);
    expect(Math.abs(by)).toBeLessThan(1e-9);
    expect(fieldAt(wiresOf(500, -2, -14), 0, 0)[0]).toBeLessThan(0);
    expect(wiresOf(500, 0, 0)).toEqual([]);
    expect(fieldLines(500, 0, 0)).toEqual([]);
  });
  it('lõi sắt trong ống làm từ trường ở tâm mạnh lên nhiều lần', () => {
    const out = fieldAt(wiresOf(500, 2, -18), 0, 0)[0];
    const inside = fieldAt(wiresOf(500, 2, 0), 0, 0)[0];
    expect(inside / out).toBeGreaterThan(5);
  });
  it('đường sức khép kín quanh ống (không đứt giữa chừng) khi lõi trong ống', () => {
    const lines = fieldLines(500, 2, 0);
    for (const l of lines) {
      const [x0, y0] = l[0];
      const [x1, y1] = l[l.length - 1];
      // khép kín, hoặc hai đầu đều ở mép khung (đường rất rộng ra khỏi khung vẽ)
      const edge = ([x, y]: [number, number]) => Math.abs(x) > BOX.x - 0.5 || Math.abs(y) > BOX.y - 0.5;
      expect(Math.hypot(x1 - x0, y1 - y0) < 0.5 || (edge(l[0]) && edge(l[l.length - 1]))).toBe(true);
    }
  });
  it('B lớn thì nhiều đường sức hơn (thấy rõ khi đẩy lõi vào, tăng I, tăng N)', () => {
    const weak = fieldLines(100, 0.5, -18).length;
    const strong = fieldLines(1000, 5, 0).length;
    expect(strong).toBeGreaterThan(weak);
  });
  it('along: điểm và hướng theo độ dài đường', () => {
    const l: [number, number][] = [[0, 0], [1, 0], [1, 1]];
    expect(along(l, 0.25)).toMatchObject({x: 0.5, y: 0});
    expect(along(l, 0.75)?.a).toBeCloseTo(Math.PI / 2, 5);
  });
});
