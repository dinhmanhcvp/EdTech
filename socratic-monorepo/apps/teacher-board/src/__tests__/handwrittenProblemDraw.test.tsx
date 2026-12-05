import React from 'react';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import type {Stroke} from '../utils/lassoGeometry';
import {looksLikeHandwriting} from '../utils/sketchSolid';

// AI đọc đúng đề viết tay "△ABC, AH ⊥ BC" (như ảnh lỗi): bảng phải dựng hình TỪ ĐỀ, không nắn chính các nét chữ thành "Hình vẽ tay"
const READ = {
  engine: 'gemini' as const,
  confidence: 0.95,
  ms: 10,
  lines: [
    {text: '△ABC,', latex: '\\triangle ABC,', confidence: 0.95, alternatives: []},
    {text: 'AH ⊥ BC', latex: 'AH \\perp BC', confidence: 0.95, alternatives: []},
  ],
};
vi.mock('../utils/inkConvert', async (orig) => ({...(await orig<typeof import('../utils/inkConvert')>()), recognizeWithAi: vi.fn(async () => READ)}));
const {SmartboardCanvas} = await import('../components/canvas/SmartboardCanvas');

/** nét chữ viết tay theo ảnh lỗi (tọa độ ảnh × 0,6): △ A B C , / A H ⊥ B C — 21 nét cỡ một chữ */
const K = 0.6;
const W: [number, number][][] = [
  [[125, 265], [180, 120], [215, 265]], [[118, 308], [170, 310], [245, 290]],
  [[330, 335], [405, 125], [455, 270]], [[320, 250], [410, 255], [478, 232]],
  [[530, 110], [533, 320]], [[517, 130], [625, 120], [630, 230], [548, 348]],
  [[765, 170], [745, 148], [690, 190], [683, 302], [790, 300]],
  [[868, 305], [880, 355], [852, 428]],
  [[125, 428], [82, 655]], [[137, 400], [245, 595]], [[105, 550], [245, 552]],
  [[345, 410], [343, 600]], [[483, 432], [483, 600]], [[312, 550], [480, 548]],
  [[685, 405], [697, 600]], [[600, 640], [790, 640]],
  [[985, 450], [955, 660]], [[930, 488], [950, 432], [1045, 430], [1010, 505], [1075, 540], [1060, 620], [1000, 675], [950, 680]],
  [[1215, 470], [1215, 430], [1140, 425], [1108, 500], [1125, 590], [1150, 605], [1190, 585]],
  [[540, 60], [541, 62]], [[700, 58], [701, 60]],
];
const ink: Stroke[] = W.map((ps, i) => ({
  id: `ink-${i}`,
  color: '#2563EB',
  width: 4,
  points: ps.flatMap(([x, y], k) => {
    if (!k) return [{x: x * K, y: y * K}];
    const [px, py] = ps[k - 1];
    return Array.from({length: 8}, (_, j) => ({x: (px + ((x - px) * (j + 1)) / 8) * K, y: (py + ((y - py) * (j + 1)) / 8) * K}));
  }),
}));

describe('khoanh đề viết tay rồi Vẽ hình', () => {
  it('AI đọc "△ABC, AH ⊥ BC": dựng tam giác ABC có đường cao AH từ đề, giữ nguyên nét chữ (không thành "Hình vẽ tay")', async () => {
    render(<SmartboardCanvas initialStrokes={ink} initialSelectedStrokes={ink} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50)); // AI đọc xong
    });
    await act(async () => {
      fireEvent.click(await screen.findByTestId('ai-fab-draw'));
    });
    const shape = await waitFor(() => screen.getByTestId('inline-shape'));
    expect(shape.getAttribute('data-title')).toBe('Tam giác ABC');
    const labels = Array.from(shape.querySelectorAll('text')).map((t) => t.textContent?.trim()).filter(Boolean);
    expect(labels).toEqual(expect.arrayContaining(['A', 'B', 'C', 'H']));
    expect(labels).not.toContain('P21');
  });
});

describe('nét chữ viết hay nét vẽ hình', () => {
  const seg = (a: [number, number], b: [number, number]) => ({points: Array.from({length: 9}, (_, i) => ({x: a[0] + ((b[0] - a[0]) * i) / 8, y: a[1] + ((b[1] - a[1]) * i) / 8}))});
  const label = (x: number, y: number) => ({points: [{x, y}, {x: x + 8, y: y - 18}, {x: x + 16, y}]});
  it('đề viết tay (21 nét cỡ một chữ) là chữ', () => {
    expect(looksLikeHandwriting(ink)).toBe(true);
  });
  it('tam giác vẽ tay kèm nhãn đỉnh, đường cao: là hình', () => {
    expect(looksLikeHandwriting([seg([300, 100], [120, 420]), seg([120, 420], [560, 420]), seg([560, 420], [300, 100]), seg([300, 100], [300, 420]), label(290, 80), label(100, 440), label(570, 440), label(300, 445)])).toBe(false);
  });
  it('hình hộp vẽ từng cạnh: là hình', () => {
    const [a, b, c, d] = [[100, 200], [400, 200], [400, 450], [100, 450]] as [number, number][];
    const up = (p: [number, number]): [number, number] => [p[0] + 120, p[1] - 100];
    expect(looksLikeHandwriting([seg(a, b), seg(b, c), seg(c, d), seg(d, a), seg(a, up(a)), seg(b, up(b)), seg(c, up(c)), seg(up(a), up(b)), seg(up(b), up(c))])).toBe(false);
  });
});
