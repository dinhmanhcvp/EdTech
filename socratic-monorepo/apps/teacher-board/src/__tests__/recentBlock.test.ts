// Nút nam châm: Trực quan "phần vừa viết" thay cho khoanh vùng
import {describe, expect, it} from 'vitest';
import {recentBlock} from '../utils/recentBlock';
import type {Stroke} from '../utils/lassoGeometry';

const st = (id: string, x: number, y: number, w = 40, extra: Partial<Stroke> = {}): Stroke => ({id, color: '#fff', width: 3, points: [{x, y}, {x: x + w, y: y + 20}], ...extra});

describe('Phần vừa viết', () => {
  it('lấy khối sát nét cuối, bỏ bài cũ ở xa', () => {
    const strokes = [st('old1', 50, 50), st('old2', 100, 50), st('a', 600, 400), st('b', 660, 405), st('c', 610, 450)];
    expect(recentBlock(strokes, new Set()).map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });
  it('nét đã Trực quan không bị kéo vào lại dù nằm sát', () => {
    const strokes = [st('a', 600, 400), st('b', 660, 405), st('c', 720, 410)];
    expect(recentBlock(strokes, new Set(['a', 'b'])).map((s) => s.id)).toEqual(['c']);
  });
  it('khối nối dài qua nhiều nét liền nhau (cả dòng chữ)', () => {
    const strokes = Array.from({length: 8}, (_, i) => st(`w${i}`, 100 + i * 60, 300));
    expect(recentBlock(strokes, new Set())).toHaveLength(8);
  });
  it('bỏ nét dạ quang và công thức đã chuẩn hóa; không còn gì thì rỗng', () => {
    const strokes = [st('h', 600, 400, 40, {highlight: true}), st('t', 610, 400, 40, {typeset: {latex: 'x', text: 'x', w: 10, h: 10} as never})];
    expect(recentBlock(strokes, new Set())).toEqual([]);
  });
});
