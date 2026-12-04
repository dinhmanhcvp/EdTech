import {describe, expect, it} from 'vitest';
import {packageFromLesson} from '../utils/periodPackage';
import type {MicroLesson} from '../utils/microLesson';

const LESSON: MicroLesson = {
  title: 'y = x^2', durationMs: 1_234_567.8,
  sections: [{title: 'Đồ thị', start: 0, moments: [{t: 10.4, kind: 'formula', label: 'y = x^2', detail: 'y = x^2'}, {t: 99, kind: 'sim', label: 'Ném ngang'}]}],
  stats: {formulas: 1, figures: 0, sims: 1, strokes: 12},
};

describe('gói tiết gửi lên trang quản lý', () => {
  it('giữ dàn bài thật, tên tiết thay tên tự đặt, kèm giáo án và số trang', () => {
    const p = packageFromLesson(LESSON, {title: 'Tiết 5: Hàm số bậc hai', planId: 'plan-1', pageCount: 3});
    expect(p.title).toBe('Tiết 5: Hàm số bậc hai');
    expect(p.outline[0].moments).toEqual([{kind: 'formula', label: 'y = x^2', detail: 'y = x^2', t: 10}, {kind: 'sim', label: 'Ném ngang', t: 99}]);
    expect(p.stats).toEqual({formulas: 1, figures: 0, sims: 1, strokes: 12, durationMs: 1_234_568, pages: 3});
    expect(p.plan_id).toBe('plan-1');
  });
  it('không có tên tiết / giáo án: dùng tên của dàn bài, không gửi plan_id', () => {
    const p = packageFromLesson(LESSON, {title: '  '});
    expect(p.title).toBe('y = x^2');
    expect('plan_id' in p).toBe(false);
  });
});
