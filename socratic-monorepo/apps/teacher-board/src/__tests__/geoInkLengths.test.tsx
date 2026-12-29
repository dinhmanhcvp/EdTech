import React from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, describe, expect, it} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import type {Stroke} from '../utils/lassoGeometry';
import {inkLengths} from '../utils/geoInkLengths';
import {placeOnInk, sketchFigure} from '../utils/sketchFigure';
import {frameStrokes} from '../utils/sketchSolid';

/** Trên bảng thật (jsdom): hình phẳng vẽ tay có số ghi cạnh các cạnh → hình đúng tỉ lệ, nhãn số đo; đọc không chắc / không lập được hình thì giữ nguyên nét số. */
type XY = [number, number];
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
const line = (pts: XY[], j: number) => pts.slice(1).flatMap(([x, y], k) => Array.from({length: 14}, (_, i) => ({x: pts[k][0] + ((x - pts[k][0]) * i) / 13 + rnd() * j, y: pts[k][1] + ((y - pts[k][1]) * i) / 13 + rnd() * j})));
const oval = (cx: number, cy: number, rx: number, ry: number, a = -1.6, b = 4.7): XY[] => Array.from({length: 17}, (_, i) => [cx + rx * Math.cos(a + ((b - a) * i) / 16), cy + ry * Math.sin(a + ((b - a) * i) / 16)]);
/** chữ số / chữ viết tay trên ô cao 1 (mỗi mảng con là một nét) */
const GLYPH: Record<string, XY[][]> = {
  '1': [[[0.1, 0.25], [0.35, 0], [0.35, 1]]],
  '2': [[[0.05, 0.25], [0.15, 0.05], [0.35, 0], [0.52, 0.1], [0.56, 0.28], [0.45, 0.5], [0.2, 0.75], [0.02, 1], [0.6, 1]]],
  '3': [[[0.05, 0.1], [0.3, 0], [0.52, 0.1], [0.55, 0.28], [0.4, 0.44], [0.2, 0.48], [0.42, 0.52], [0.58, 0.68], [0.55, 0.9], [0.32, 1], [0.04, 0.9]]],
  '4': [[[0.45, 0], [0, 0.68], [0.65, 0.68]], [[0.46, 0.3], [0.46, 1]]],
  '5': [[[0.55, 0], [0.1, 0], [0.06, 0.45], [0.3, 0.38], [0.52, 0.48], [0.6, 0.7], [0.5, 0.92], [0.28, 1], [0.03, 0.9]]],
  '8': [[[0.5, 0.12], [0.3, 0], [0.08, 0.12], [0.1, 0.32], [0.3, 0.48], [0.52, 0.66], [0.56, 0.87], [0.3, 1], [0.05, 0.87], [0.08, 0.66], [0.3, 0.48], [0.5, 0.32], [0.5, 0.12]]],
  '9': [oval(0.3, 0.28, 0.27, 0.28, 0, 6.3), [[0.57, 0.28], [0.57, 1]]],
  '0': [oval(0.3, 0.5, 0.27, 0.5, -1.6, 4.7)],
  ',': [[[0.12, 0.9], [0.1, 1.02], [0.03, 1.14]]],
  a: [oval(0.24, 0.72, 0.22, 0.28, -0.5, -6.3), [[0.46, 0.45], [0.46, 1]]],
  d: [oval(0.24, 0.72, 0.22, 0.28, -0.5, -6.3), [[0.46, 0], [0.46, 1]]],
  c: [oval(0.3, 0.72, 0.27, 0.28, -0.8, -5.5)],
  m: [[[0, 0.45], [0, 1], [0, 0.6], [0.15, 0.45], [0.28, 0.55], [0.3, 1], [0.3, 0.6], [0.45, 0.45], [0.58, 0.55], [0.6, 1]]],
  A: [[[0, 1], [0.32, 0], [0.64, 1]], [[0.12, 0.62], [0.52, 0.62]]],
  B: [[[0, 0], [0, 1]], [[0, 0], [0.45, 0.06], [0.5, 0.28], [0.35, 0.46], [0, 0.5], [0.45, 0.55], [0.58, 0.75], [0.45, 0.95], [0, 1]]],
  C: [oval(0.36, 0.5, 0.34, 0.5, -0.8, -5.5)],
};
/** viết `text` cao h, TÂM tại (cx, cy) */
function write(text: string, cx: number, cy: number, h = 28): XY[][] {
  const chars = [...text.replace(/ /g, '_')];
  let x = cx - chars.reduce((s, c) => s + (c === '_' ? 0.3 : 0.8), 0) * h * 0.5;
  return chars.flatMap((c) => {
    const out = (GLYPH[c] ?? []).map((st) => st.map(([a, b]): XY => [x + a * h, cy - h / 2 + b * h]));
    x += h * (c === '_' ? 0.3 : 0.8);
    return out;
  });
}
const board = (shape: XY[][], labels: XY[][]): Stroke[] => [
  ...shape.map((v, i) => ({id: `f${i}`, points: line(v, 1.5), color: '#18181B', width: 3})),
  ...labels.map((v, i) => ({id: `d${i}`, points: line(v, 0.5), color: '#18181B', width: 3})),
];
const sides = (v: XY[]): XY[][] => v.map((p, i) => [p, v[(i + 1) % v.length]]);
// tam giác vuông 3-4-5 vẽ tay: C góc vuông (dưới trái), AB cạnh huyền
const A: XY = [300, 180], C: XY = [300, 420], B: XY = [620, 420];
const tri = sides([A, C, B]);

async function draw(ink: Stroke[]) {
  const r = render(<SmartboardCanvas initialStrokes={ink} initialSelectedStrokes={ink} />);
  await act(async () => {
    fireEvent.click(await screen.findByTestId('ai-fab-draw'));
  });
  await screen.findByTestId('inline-shape');
  return r;
}
const labels = () => screen.queryAllByTestId('geo-given-length').map((e) => e.textContent).sort();
afterEach(cleanup);

describe('số đo ghi tay cạnh hình vẽ tay', () => {
  it('tam giác 3-4-5, đơn vị ghi ở một cạnh: nhãn đủ ba cạnh, nét số được thay', async () => {
    await draw(board(tri, [...write('3', 272, 300), ...write('4 cm', 460, 448), ...write('5', 482, 278)]));
    expect(labels()).toEqual(['3 cm', '4 cm', '5 cm']);
  });

  it('hình chữ nhật 8 cm × 5 cm, chỉ ghi hai cạnh', async () => {
    await draw(board(sides([[300, 200], [620, 200], [620, 400], [300, 400]]), [...write('8 cm', 460, 176), ...write('5 cm', 665, 300)]));
    expect(screen.getByTestId('inline-shape').getAttribute('data-title')).toMatch(/chữ nhật/);
    expect(labels()).toEqual(['5 cm', '8 cm']);
  });

  it('tam giác không số: không nhãn', async () => {
    await draw(board(tri, []));
    expect(labels()).toEqual([]);
  });

  it('bộ số 1-2-9 không lập được tam giác: không nhãn', async () => {
    await draw(board(tri, [...write('1', 272, 300), ...write('2', 460, 448), ...write('9', 482, 278)]));
    expect(labels()).toEqual([]);
  });

  it('một lần hoàn tác là về lại nét tay', async () => {
    await draw(board(tri, [...write('3', 272, 300), ...write('4', 460, 448), ...write('5', 482, 278)]));
    expect(labels()).toEqual(['3', '4', '5']);
    await act(async () => {
      fireEvent.keyDown(window, {key: 'z', ctrlKey: true});
    });
    expect(screen.queryByTestId('inline-shape')).toBeNull();
  });

  it('có tên đỉnh A B C: vẫn là tam giác, không thành đồ thị chuyển động', async () => {
    await draw(board(tri, [...write('A', 290, 150), ...write('C', 275, 445), ...write('B', 650, 440), ...write('3 cm', 245, 300), ...write('4 cm', 460, 452)]));
    expect(screen.getByTestId('inline-shape').getAttribute('data-title')).toMatch(/tam giác/i);
    expect(labels()).toEqual(['3 cm', '4 cm']);
  });

  it('hình chữ nhật ghi "2,5 cm": không thành ống dây', async () => {
    await draw(board(sides([[300, 200], [620, 200], [620, 400], [300, 400]]), [...write('4 cm', 460, 176), ...write('2,5 cm', 690, 300)]));
    expect(screen.getByTestId('inline-shape').getAttribute('data-title')).toMatch(/chữ nhật/);
    expect(labels()).toEqual(['2,5 cm', '4 cm']);
  });

  const convert = (ink: Stroke[]) => {
    const fig = sketchFigure(frameStrokes(ink))!;
    const {scene, origin} = placeOnInk(fig.scene, fig.anchors);
    return inkLengths(scene, origin, ink);
  };

  it('số thập phân "2,5 cm": dấu phẩy không bị đọc thành chữ số', () => {
    const out = convert(board(sides([[300, 200], [620, 200], [620, 400], [300, 400]]), [...write('4 cm', 460, 176), ...write('2,5 cm', 690, 300)]));
    expect(out.scene.lengths!.map((g) => g.label).sort()).toEqual(['2,5 cm', '4 cm']);
  });

  it('tên đỉnh A B C kèm số: tên không thành số đo, vẫn được thay như cũ', () => {
    const ink = board(tri, [...write('A', 290, 150), ...write('C', 275, 445), ...write('B', 650, 440), ...write('3 cm', 255, 300), ...write('4 cm', 460, 448)]);
    const out = convert(ink);
    expect(out.scene.lengths!.map((g) => g.label).sort()).toEqual(['3 cm', '4 cm']);
    expect(out.replace.size).toBe(ink.length);
  });

  it('cụm chữ cạnh cạnh đọc không ra: cả bộ số giữ nguyên nét, không nhãn', () => {
    const ink = board(tri, [...write('3', 272, 300), [[470, 262], [496, 294], [470, 294], [496, 262], [483, 256], [483, 300]] as XY[]]);
    const out = convert(ink);
    expect(out.scene.lengths).toBeUndefined();
    expect(ink.filter((q) => !out.replace.has(q.id)).map((q) => q.id)).toEqual(ink.slice(3).map((q) => q.id));
  });
});
