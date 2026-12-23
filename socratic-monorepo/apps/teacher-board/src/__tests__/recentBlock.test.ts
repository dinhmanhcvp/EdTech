// Nút nam châm: Trực quan "phần vừa viết" thay cho khoanh vùng
import {describe, expect, it} from 'vitest';
import {placeBeside, placeClear, readableBlock, recentBlock} from '../utils/recentBlock';
import type {Stroke} from '../utils/lassoGeometry';

const st = (id: string, x: number, y: number, w = 40, extra: Partial<Stroke> = {}): Stroke => ({id, color: '#fff', width: 3, points: [{x, y}, {x: x + w, y: y + 20}], ...extra});

describe('Phần vừa viết', () => {
  it('lấy khối sát nét cuối, bỏ bài cũ ở xa', () => {
    const strokes = [st('old1', 50, 50), st('old2', 100, 50), st('a', 600, 400), st('b', 660, 405), st('c', 610, 450)];
    expect(recentBlock(strokes, new Set()).map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });
  it('phần của hình đứng xa nhau: gom rộng dần tới khi đọc ra; hình khác đứng cạnh không bị gộp', () => {
    const strokes = [st('bi', 600, 100), st('đất', 600, 480)];
    const read = (q: Stroke[]) => (q.length === 2 ? {used: 2} : null);
    expect(readableBlock(strokes, read)?.block.map((s) => s.id)).toEqual(['bi', 'đất']);
    // hai hình cách nhau 120: gom rộng thì có nét không giải thích được, giữ hình của nét cuối
    const two = [st('a', 300, 300), st('b', 460, 300)];
    expect(readableBlock(two, () => ({used: 1}))?.block.map((s) => s.id)).toEqual(['b']);
    expect(readableBlock(two, () => null)).toBeNull();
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

describe('Chỗ đặt mô hình cạnh phần vừa viết (bảng phấn)', () => {
  it('ưu tiên bên phải, không đè lên chữ; hết chỗ thì xuống dưới, sang trái, lên trên', () => {
    expect(placeBeside({x0: 100, y0: 100, x1: 400, y1: 200}, 560, 380)).toEqual({x: 424, y: 100, side: 'right'});
    expect(placeBeside({x0: 100, y0: 100, x1: 800, y1: 200}, 560, 380)).toEqual({x: 100, y: 224, side: 'below'});
    expect(placeBeside({x0: 700, y0: 500, x1: 1150, y1: 600}, 560, 380)).toEqual({x: 116, y: 410, side: 'left'});
    expect(placeBeside({x0: 100, y0: 500, x1: 1150, y1: 600}, 560, 380)).toEqual({x: 100, y: 96, side: 'above'});
  });
  it('không bên nào đủ chỗ: bên rộng nhất, vẫn nằm trong bảng', () => {
    const p = placeBeside({x0: 300, y0: 200, x1: 900, y1: 600}, 900, 500);
    expect(p.x).toBeGreaterThanOrEqual(10);
    expect(p.x + 900).toBeLessThanOrEqual(1190);
    expect(p.y + 500).toBeLessThanOrEqual(790);
  });
});

describe('placeClear: mô hình không đè lên chữ đang có', () => {
  const area = {x0: 8, y0: 90, x1: 1192, y1: 595};
  const hit = (r: {x: number; y: number; scale: number}, w: number, h: number, b: {x0: number; y0: number; x1: number; y1: number}) =>
    r.x < b.x1 && b.x0 < r.x + w * r.scale && r.y < b.y1 && b.y0 < r.y + h * r.scale;
  it('chỗ cũ trống thì giữ nguyên', () => {
    expect(placeClear({x: 300, y: 100}, 560, 400, 1, [{x0: 20, y0: 100, x1: 200, y1: 150}], area)).toEqual({x: 300, y: 100, scale: 1});
  });
  it('chỗ cũ có chữ gõ: dời sang chỗ trống gần nhất, giữ cỡ', () => {
    const b = {x0: 350, y0: 120, x1: 600, y1: 160};
    const r = placeClear({x: 300, y: 100}, 560, 400, 1, [b], area);
    expect(r).toEqual({x: 300, y: 172, scale: 1});
    expect(hit(r, 560, 400, b)).toBe(false);
  });
  it('chật: thu nhỏ cho vừa khoảng trống', () => {
    const b = {x0: 20, y0: 95, x1: 500, y1: 580};
    const r = placeClear({x: 300, y: 100}, 900, 480, 1, [b], area);
    expect(r.scale).toBeLessThan(0.8);
    expect(hit(r, 900, 480, b)).toBe(false);
  });
  it('bảng kín chữ: giữ cỡ, vẫn nằm trong bảng', () => {
    const r = placeClear({x: 300, y: 100}, 900, 480, 1, [{x0: 0, y0: 0, x1: 1200, y1: 675}], area);
    expect(r.scale).toBe(1);
    expect(r.x + 900).toBeLessThanOrEqual(area.x1);
    expect(r.y + 480).toBeLessThanOrEqual(area.y1);
  });
});
