import {describe, expect, it} from 'vitest';
import {foldVi, searchLessons, suggestTitle, type LessonMeta} from '../utils/lessonLibrary';
import {buildMicroLesson} from '../utils/microLesson';
import type {Stroke} from '../utils/lassoGeometry';

const meta = (title: string, folder: string): LessonMeta => ({id: title, title, folder, pageCount: 1, strokeCount: 1, createdAt: 0, updatedAt: 0}) as LessonMeta;
const text = (t: string, y: number, latex = `\\text{${t}}`): Stroke => ({id: `text-${y}`, points: [{x: 10, y}], color: '#000', width: 0, typeset: {latex, text: t, size: 24, w: 300, h: 30}});

describe('B23 thư viện bài + vi bài giảng', () => {
  it('tìm không dấu, nhiều từ', () => {
    const list = [meta('Hàm số bậc nhất – tiết 1', 'Toán 10'), meta('Định luật Ôm', 'Vật lí 11')];
    expect(searchLessons(list, 'ham so').map((m) => m.title)).toEqual(['Hàm số bậc nhất – tiết 1']);
    expect(searchLessons(list, 'toan 10')).toHaveLength(1);
    expect(searchLessons(list, 'dinh luat')).toHaveLength(1);
    expect(searchLessons(list, 'TIẾT 1')).toHaveLength(1);
    expect(foldVi('Đường tròn')).toBe('duong tron');
  });

  it('tên gợi ý: dòng chữ đầu trang, không có thì theo ngày', () => {
    expect(suggestTitle([[text('y = 2x', 300, 'y = 2x'), text('Hàm số bậc nhất', 100)]])).toBe('Hàm số bậc nhất');
    expect(suggestTitle([[{id: 's', points: [{x: 0, y: 0}], color: '#000', width: 2}]], new Date(2026, 11, 3))).toBe('Bài giảng 03/12/2026');
  });

  it('vi bài giảng: chữ gõ là dòng chữ, không phải công thức', () => {
    const ev = (t: number, s: Stroke) => ({type: 'ADD_OBJECT', t, strokeId: s.id, typeset: s.typeset}) as any;
    const l = buildMicroLesson({header: {subject: 'MATH'}, events: [ev(1000, text('Hàm số bậc nhất', 100)), ev(2000, text('y=2x+1', 200, 'y=2x+1'))]} as any)!;
    expect(l.stats.formulas).toBe(1);
    expect(l.stats.texts).toBe(1);
    const [a, b] = l.sections[0].moments;
    expect(a.plain).toBe(true);
    expect(a.detail).toBeUndefined();
    expect(b.detail).toBe('y=2x+1');
  });
});
