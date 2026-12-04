import {describe, expect, it} from 'vitest';
import {addBox, addTriangles, liftAt, newGrid, routeWire, sealGrid, wireHits, type P3} from '../utils/lab/hands/wireRoute';

const grid = (...boxes: number[][]) => {
  const g = newGrid(-3, -2, 3, 2, 0.05);
  for (const b of boxes) addBox(g, b);
  return sealGrid(g);
};
const maxY = (p: P3[]) => Math.max(...p.map((q) => q[1]));
const maxSide = (p: P3[]) => Math.max(...p.map((q) => Math.abs(q[2])));

describe('dây nối không xuyên dụng cụ', () => {
  it('vật thấp (đế khóa K) nằm giữa đường: dây vắt qua mặt trên hoặc vòng sát bên, không xuyên', () => {
    const base = [-0.3, 0, -0.2, 0.3, 0.08, 0.2];
    const g = grid(base);
    const a: P3 = [-1.5, 0.3, 0];
    const b: P3 = [1.5, 0.3, 0];
    const p = routeWire(a, b, g);
    expect(wireHits(g, p)).toBe(0);
    // dây thẳng võng cũ chui qua đế
    const straight = routeWire(a, b, null);
    expect(wireHits(g, straight)).toBeGreaterThan(0);
    // vắt qua mặt đế hoặc vòng sát bên đế, không nhấc dây lên cao vô lí
    expect(maxY(p)).toBeLessThan(0.35);
    const over = p.filter((q) => Math.abs(q[0]) < 0.25 && Math.abs(q[2]) < 0.15);
    for (const q of over) expect(q[1]).toBeGreaterThanOrEqual(0.08);
  });

  it('vật cao (đồng hồ, giá) chắn ngang: dây vòng sang bên thay vì vắt lên đỉnh', () => {
    const g = grid([-0.3, 0, -0.25, 0.3, 0.9, 0.25]);
    const p = routeWire([-1.6, 0.2, 0], [1.6, 0.2, 0], g);
    expect(wireHits(g, p)).toBe(0);
    expect(maxY(p)).toBeLessThan(0.6);
    expect(maxSide(p)).toBeGreaterThan(0.25);
  });

  it('đầu dây cắm vào chốt nằm trên thân đồng hồ: không bị đẩy ra khỏi chốt, đoạn ngay cạnh vẫn nằm trên thân', () => {
    const g = grid([0.8, 0, -0.3, 1.4, 0.5, 0.3]);
    const b: P3 = [1.1, 0.56, 0];
    const p = routeWire([-1.5, 0.1, 0.4], b, g);
    expect(p[p.length - 1]).toEqual(b);
    expect(wireHits(g, p)).toBe(0);
  });

  it('không có vật: giống dây võng cũ (không chui xuống mặt bàn)', () => {
    const p = routeWire([0, 0.05, 2], [1, 0.4, 0], grid());
    expect(Math.min(...p.map((q) => q[1]))).toBeGreaterThanOrEqual(0.03);
    expect(p[0]).toEqual([0, 0.05, 2]);
  });

  it('lưới dựng từ tam giác: ống chéo chỉ chắn dải nó đi qua; khe hẹp được gộp; hộp thêm (khóa dao) cũng chắn', () => {
    const g = newGrid(-2, -2, 2, 2, 0.05);
    // tam giác chéo mảnh từ (-1, -1) tới (1, 1) cao 0.1
    addTriangles(g, [-1, 0, -1, 1, 0.1, 1, -0.98, 0.1, -1.02], null);
    sealGrid(g);
    expect(liftAt(g, 0, 0.02, 0, 0.01)).toBeGreaterThan(0.02);
    expect(liftAt(g, 0.9, 0.02, -0.9, 0.01)).toBeGreaterThan(0.02); // hộp bao của một tam giác chéo phủ cả ô vuông
    const g2 = grid([0, 0, 0, 0.2, 0.1, 0.2], [0, 0.11, 0, 0.2, 0.3, 0.2]);
    expect(liftAt(g2, 0.1, 0.105, 0.1, 0.005)).toBeCloseTo(0.305, 5);
    const lev = [[-0.2, 0, -0.2, 0.2, 0.15, 0.2]];
    const p = routeWire([-1, 0.05, 0], [1, 0.05, 0], grid(), {extra: lev});
    expect(wireHits(grid(), p, 0.014, 0.09, lev)).toBe(0);
  });
});
