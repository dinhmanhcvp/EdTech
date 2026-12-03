import {describe, it, expect} from 'vitest';
import {placeInView, strokeBoxes, exportName, pastedImageStroke} from '../utils/boardImage';

describe('B16 chèn ảnh / tải ảnh bảng', () => {
  it('ảnh mới vào chỗ trống trong phần bảng đang nhìn, không đè chữ đã viết', () => {
    const ink = strokeBoxes([{id: 'a', color: '#000', width: 4, points: [{x: 200, y: 60}, {x: 500, y: 140}]}]);
    const at = placeInView(800, 300, {y0: 0, y1: 640}, ink);
    expect(at.y).toBeGreaterThanOrEqual(140);
    expect(at.y + at.h).toBeLessThanOrEqual(640);
  });
  it('đang cuộn xuống cuối trang thì ảnh nằm ở đó, không nhảy lên đầu trang', () => {
    const at = placeInView(800, 300, {y0: 1500, y1: 2100}, []);
    expect(at.y).toBeGreaterThanOrEqual(1500);
  });
  it('hết chỗ trống thì vẫn đặt trong khung nhìn; ảnh cao quá thì thu lại', () => {
    const full = strokeBoxes([{id: 'b', color: '#000', width: 2, points: [{x: 0, y: 0}, {x: 1200, y: 700}]}]);
    const at = placeInView(800, 300, {y0: 0, y1: 640}, full);
    expect(at.y).toBe(24);
    const tall = placeInView(400, 2000, {y0: 0, y1: 640}, []);
    expect(tall.h).toBeLessThanOrEqual(592);
    expect(tall.w).toBeLessThan(400);
  });
  it('ảnh đã chèn cũng tính là chỗ đã dùng; tên tệp dễ đọc', () => {
    const img = pastedImageStroke('data:', 600, 200, {x: 300, y: 24});
    const at = placeInView(600, 200, {y0: 0, y1: 640}, strokeBoxes([img]));
    expect(at.y).toBeGreaterThanOrEqual(224);
    expect(exportName(new Date(2026, 11, 3, 14, 5))).toBe('bang-2026-12-03-1405.png');
  });
});
