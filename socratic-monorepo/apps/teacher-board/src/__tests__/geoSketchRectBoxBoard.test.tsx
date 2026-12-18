import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import type {Stroke} from '../utils/lassoGeometry';

/**
 * Trên bảng thật (jsdom): hình hộp chữ nhật vẽ tay KHÔNG theo góc SGK (vẽ đẳng cự) được nhận ra là hình hộp chữ nhật và hình dựng ra là hình hộp
 * chữ nhật thật — qua cả "Vẽ hình" (AI hub) lẫn nút "Dựng khối 3D" của bảng chuyển chữ. Trước đây: Vẽ hình ra "Hình hộp ABCD.A'B'C'D'" (nét tay
 * nắn thẳng, đáy hình bình hành); "Dựng khối 3D" ra hình tại chỗ giữ nguyên đỉnh nét tay dưới tên "Hình hộp chữ nhật".
 */
type XY = {x: number; y: number};
const P = (x: number, y: number): XY => ({x, y});
const dir = (deg: number, L: number) => P(L * Math.cos((deg * Math.PI) / 180), -L * Math.sin((deg * Math.PI) / 180));
const add = (p: XY, ...v: XY[]) => v.reduce((s, q) => P(s.x + q.x, s.y + q.y), p);
/** hình hộp vẽ đẳng cự: A góc trái, B góc trước, D góc sau (khuất, không vẽ); mỗi cạnh một nét */
function isoBox(): Stroke[] {
  const O = P(250, 420);
  const [u, d, h] = [dir(-30, 200), dir(30, 120), P(0, -150)];
  const [A, B, C] = [O, add(O, u), add(O, u, d)];
  const [A1, B1, C1, D1] = [add(O, h), add(O, u, h), add(O, u, d, h), add(O, d, h)];
  const seg = (a: XY, b: XY): XY[] => Array.from({length: 13}, (_, i) => P(a.x + ((b.x - a.x) * i) / 12, a.y + ((b.y - a.y) * i) / 12));
  return [
    [A, B], [B, C], [A, A1], [B, B1], [C, C1], [A1, B1], [B1, C1], [C1, D1], [D1, A1],
  ].map(([a, b], i) => ({id: `iso${i}`, points: seg(a, b), color: '#18181B', width: 3}));
}

describe('hình hộp chữ nhật vẽ đẳng cự trên bảng → hình hộp chữ nhật thật', () => {
  it('Vẽ hình (AI hub): tên "Hình hộp chữ nhật", đủ ba nét khuất, nét tay được thay', async () => {
    const ink = isoBox();
    render(<SmartboardCanvas initialStrokes={ink} initialSelectedStrokes={ink} />);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('ai-fab-draw'));
    });
    const shape = await screen.findByTestId('inline-shape');
    expect(shape.getAttribute('data-title')).toBe("Hình hộp chữ nhật ABCD.A'B'C'D'");
    expect(screen.getAllByTestId('inline-shape')).toHaveLength(1);
    expect(screen.getAllByTestId('edge-hidden')).toHaveLength(3);
  });

  it('bảng chuyển chữ: thẻ nhận dạng gọi đúng tên hình sẽ dựng, "Dựng khối 3D" ra hình hộp chữ nhật dựng (không phải nét tay)', async () => {
    const ink = isoBox();
    render(<SmartboardCanvas initialStrokes={ink} initialSelectedStrokes={ink} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId('tool-convert-ink'));
    });
    const card = await screen.findByTestId('ink-convert-sketch');
    expect(card.textContent).toContain("Hình hộp chữ nhật ABCD.A'B'C'D'");
    await act(async () => {
      fireEvent.click(screen.getByTestId('ink-convert-sketch-build'));
    });
    const shape = await screen.findByTestId('inline-shape');
    expect(shape.getAttribute('data-title')).toBe("Hình hộp chữ nhật ABCD.A'B'C'D'");
    // hình dựng (có dụng cụ tầng 2: đo, dựng…), không phải hình tại chỗ giữ đỉnh nét tay
    for (const id of ['ai-fab-draw-tools', 'ai-fab-draw-measure']) expect(await screen.findByTestId(id)).toBeInTheDocument();
    expect(screen.getAllByTestId('edge-hidden')).toHaveLength(3);
  });
});
