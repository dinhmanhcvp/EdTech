import {describe, expect, it} from 'vitest';
import {colorize, nearestBlob, patchMedian} from '../utils/depthCam';

describe('depthCam', () => {
  // nền 1 m, một "bàn tay" 4×4 ở 400 mm, vài lỗ 0
  const w = 20;
  const h = 10;
  const d = new Uint16Array(w * h).fill(1000);
  for (let y = 2; y < 6; y++) for (let x = 10; x < 14; x++) d[y * w + x] = 400 + (x % 2);
  d[0] = 0;
  d[1] = 0;

  it('vật gần nhất là bàn tay, trọng tâm ở giữa khối', () => {
    const b = nearestBlob(d, w, h)!;
    expect(b.mm).toBe(400);
    expect(b.count).toBe(16);
    expect([b.x, b.y]).toEqual([12, 4]);
    expect(b.valid).toBeCloseTo(198 / 200);
  });

  it('trung vị ô bỏ điểm 0; cả ô 0 thì 0', () => {
    expect(patchMedian(d, w, h, 12, 3, 1)).toBe(401);
    expect(patchMedian(new Uint16Array(9), 3, 3, 1, 1)).toBe(0);
  });

  it('tô màu: 0 → đen, gần → đỏ', () => {
    const px = new Uint8ClampedArray(8);
    colorize(new Uint16Array([0, 200]), px, 200, 1500);
    expect([...px]).toEqual([0, 0, 0, 255, 255, 0, 0, 255]);
  });
});
