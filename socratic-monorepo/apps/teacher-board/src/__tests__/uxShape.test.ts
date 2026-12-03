import {describe, expect, it} from 'vitest';
import {circleStrokePoints} from '../utils/sketchSolid';
import {recognizeShape} from '../utils/shapeRecognizer';

const maxChord = (pts: {x: number; y: number}[]) => Math.max(...pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y)));

describe('B06: đường tròn mịn trên bảng lớn', () => {
  it('công cụ Hình: mỗi đoạn ≤ 3 px, kể cả bán kính lớn', () => {
    for (const r of [20, 100, 300]) expect(maxChord(circleStrokePoints(0, 0, r))).toBeLessThanOrEqual(3);
  });
  it('nắn nét tròn vẽ tay: khép kín, không lộ cạnh', () => {
    const pts = Array.from({length: 40}, (_, i) => ({x: 200 + 120 * Math.cos((i / 39) * 2 * Math.PI), y: 200 + 120 * Math.sin((i / 39) * 2 * Math.PI)}));
    const r = recognizeShape({id: 'c', color: '#000', width: 3, points: pts} as any);
    expect(r.type).toBe('CIRCLE');
    const s = r.snappedPoints;
    expect(Math.hypot(s[0].x - s[s.length - 1].x, s[0].y - s[s.length - 1].y)).toBeLessThan(1e-9);
    expect(maxChord(s)).toBeLessThanOrEqual(3);
  });
});
