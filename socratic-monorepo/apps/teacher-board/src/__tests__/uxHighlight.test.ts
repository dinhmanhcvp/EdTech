import {describe, it, expect} from 'vitest';
import {HIGHLIGHT_COLOR, isHighlight, sourceStrokes} from '../utils/inkConvert';

/** UX bút dạ quang (B02): vệt tô không bao giờ bị coi là chữ viết khi nhận dạng / chấm / trực quan. */
describe('bút dạ quang', () => {
  const ink = {id: 'a', points: [{x: 0, y: 0}, {x: 5, y: 5}], color: '#18181B', width: 5};
  const hl = {id: 'h', points: [{x: 0, y: 2}, {x: 50, y: 2}], color: HIGHLIGHT_COLOR, width: 18, highlight: true};
  const legacy = {id: 'old', points: [{x: 0, y: 2}, {x: 50, y: 2}], color: HIGHLIGHT_COLOR, width: 18}; // lưu trước khi có cờ
  it('nhận ra vệt tô (cả bản lưu cũ chỉ có màu)', () => {
    expect(isHighlight(hl)).toBe(true);
    expect(isHighlight(legacy)).toBe(true);
    expect(isHighlight(ink)).toBe(false);
  });
  it('nét đem đi nhận dạng chỉ còn mực', () => {
    expect(sourceStrokes([ink, hl, legacy]).map((s) => s.id)).toEqual(['a']);
  });
});
