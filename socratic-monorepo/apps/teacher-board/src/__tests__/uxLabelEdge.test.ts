import {describe, expect, it} from 'vitest';
import {layoutLabels} from '../engines/families/Stage3D';

const B = {left: 0, top: 0, right: 320, bottom: 240};
const r = (left: number, top: number, w: number, h = 24) => ({left, top, right: left + w, bottom: top + h});

describe('C3 nhãn 3D ở mép cảnh', () => {
  it('nhãn chiếu ra ngoài mép trái/phải/trên được kéo vào trong, cách mép 4 px', () => {
    const [a, b, c] = layoutLabels(B, [], [{r: r(-60, 100, 120)}, {r: r(280, 150, 100)}, {r: r(100, -20, 80)}]);
    expect(-60 + a.dx).toBe(4);
    expect(280 + 100 + b.dx).toBe(316);
    expect(-20 + c.dy).toBe(4);
  });

  it('nhãn vừa khung (bề rộng đã bị giới hạn bằng max-w) thì nằm trọn trong khung', () => {
    const w = 320 - 8; // max-w-[calc(100%-8px)]
    const [a] = layoutLabels(B, [], [{r: r(-150, 100, w)}]);
    expect(-150 + a.dx).toBeGreaterThanOrEqual(0);
    expect(-150 + a.dx + w).toBeLessThanOrEqual(320);
  });
});
