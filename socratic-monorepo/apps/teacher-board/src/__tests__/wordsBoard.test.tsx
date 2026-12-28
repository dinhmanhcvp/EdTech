/** Khoanh chữ viết tay rồi bấm Trực quan: không được mở một mô hình không liên quan. */
import React from 'react';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import type {Stroke} from '../utils/lassoGeometry';
import {COILS} from './drawnInk.fixture';
import {USER_COIL} from './userCircuitInk.fixture';
import {WORDS, inkOf} from './wordInk.fixture';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
type Ink = {points: {x: number; y: number}[]};
const strokes = (ink: Ink[]): Stroke[] => ink.map((s, i) => ({id: `w${i}-${Math.random()}`, points: s.points, color: '#18181B', width: 3}));
/** `read`: AI đọc ra gì; null = AI không chạy. `match`: máy chủ có tìm ra mô hình không */
const visualize = async (ink: Ink[], read: {drawing?: boolean; text?: string} | null) => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    asked.push(String(url));
    if (/recognize-ink/.test(url)) return read ? new Response(JSON.stringify({drawing: read.drawing, lines: read.text ? [{text: read.text, latex: `\\text{${read.text}}`, confidence: 0.95}] : []})) : new Response('{"detail":"no_key"}', {status: 503});
    if (/compile-lasso/.test(url)) return new Response(JSON.stringify({ocr_result: {recognized_latex: 'y = 2x + 1', confidence: 0.95}, simulation_blueprint: {engine: 'MATH', templateId: 'MATH_FUNC_2D', recognizedLatex: 'y = 2x + 1', parameters: [], socraticQuestion: '?', meta: {engine: 'GEOMETRIC_STROKES', matched: false}}}));
    return new Response('{}', {status: 404});
  }));
  const st = strokes(ink);
  render(<SmartboardCanvas initialStrokes={st} initialSelectedStrokes={st} />);
  await act(async () => void fireEvent.click(screen.getByTestId('top-toolbar-btn-visualize')));
  return asked;
};
const none = () => ['scene-lab', 'simulation-widget', 'inline-shape', 'sketch-alts'].filter((id) => screen.queryByTestId(id));

describe('chữ viết tay không mở nhầm mô hình', () => {
  const pick = WORDS.filter(([w], i) => WORDS.findIndex(([x]) => x === w) === i || /Đẳng|Chời/.test(w));
  it.each(pick)('"%s": nói đọc được gì, không mở mô hình nào', async (word, q) => {
    await visualize(inkOf(q), {drawing: false, text: word});
    await screen.findByText(new RegExp(`cơ sở dữ liệu chưa có mô hình trực quan “${word}”`), undefined, {timeout: 12000});
    expect(none()).toEqual([]);
    expect(screen.getByTestId('route-pick-chip').textContent).toContain('Chọn mô hình khác');
  }, 30000);

  it('AI không chạy: vẫn không đoán ra cuộn dây hay mạch điện', async () => {
    const [, q] = WORDS.find(([w]) => w === 'Chời ơi')!;
    await visualize(inkOf(q), null);
    await screen.findByText(/chưa có mô hình trực quan|không mở mô hình nào/, undefined, {timeout: 12000});
    expect(none()).toEqual([]);
  }, 30000);

  it('công thức đọc đúng nhưng kho chưa có: báo chưa có, không nhờ máy chủ chọn hộ', async () => {
    const asked = await visualize(inkOf(WORDS[WORDS.length - 2][1]), {drawing: false, text: 'A ∩ B'});
    await screen.findByText(/chưa có mô hình trực quan “A ∩ B”/, undefined, {timeout: 12000});
    expect(none()).toEqual([]);
    expect(asked.filter((u) => /compile-lasso/.test(u))).toEqual([]);
  }, 30000);

  it('hình vẽ kho chưa có (người que): báo chưa có mô hình cho hình vẽ này', async () => {
    const ring = Array.from({length: 40}, (_, i) => ({x: 400 + 45 * Math.cos(i / 6), y: 200 + 45 * Math.sin(i / 6)}));
    const line = (x: number, y: number, x2: number, y2: number) => ({points: Array.from({length: 12}, (_, i) => ({x: x + ((x2 - x) * i) / 11, y: y + ((y2 - y) * i) / 11}))});
    await visualize([{points: ring}, line(400, 245, 400, 420), line(320, 300, 480, 300), line(400, 420, 340, 540), line(400, 420, 460, 540)], {drawing: true});
    await screen.findByText(/chưa có mô hình trực quan cho hình vẽ này/, undefined, {timeout: 12000});
    expect(none()).toEqual([]);
  }, 30000);

  it('chữ gọi đúng tên mô hình thì vẫn mở', async () => {
    const [, q] = WORDS[WORDS.length - 1]; // nét chưa dùng ở trên: kết quả đọc được nhớ theo nét
    await visualize(inkOf(q), {drawing: false, text: 'Con lắc đơn'});
    await waitFor(() => expect(screen.getByTestId('route-pick-chip').textContent).toContain('Không phải mô hình này?'), {timeout: 12000});
    expect(screen.getAllByText(/Con lắc đơn/).length).toBeGreaterThan(0);
  }, 30000);

  it.each([['cuộn dây', COILS.coilCore(2)], ['hình thầy cô đã vẽ', USER_COIL['một mạch']]] as [string, Ink[]][])('%s vẫn mở, kể cả khi dáng nét giống chữ', async (_, ink) => {
    await visualize(ink, {drawing: true});
    expect((await screen.findByTestId('scene-lab', undefined, {timeout: 12000})).getAttribute('data-preset')).toBeTruthy();
  }, 30000);
});
