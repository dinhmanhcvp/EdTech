import React from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import type {Stroke} from '../utils/lassoGeometry';
import {CASES, pen, type Ink} from './circuitInk.fixture';
import {BIO, CHEM, GRAPHS, MECH, OPTICS} from './drawnInk.fixture';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});
const strokes = (ink: Ink[]): Stroke[] => ink.map((s, i) => ({id: `ve${i}`, points: s.points, color: '#18181B', width: 3}));
const visualize = async (ink: Ink[]) => {
  const st = strokes(ink);
  render(<SmartboardCanvas initialStrokes={st} initialSelectedStrokes={st} />);
  await act(async () => {
    fireEvent.click(screen.getByTestId('top-toolbar-btn-visualize'));
  });
};
const opened = async () => (await screen.findByTestId('scene-lab', undefined, {timeout: 4000})).getAttribute('data-preset');

describe('khoanh hình vẽ tay trên bảng rồi bấm Trực quan', () => {
  it.each([
    ['DRAWN_LEVER', MECH.lever], ['DRAWN_LENS', OPTICS.lens], ['DRAWN_ORGANIC', CHEM.toluene], ['DRAWN_PEDIGREE', BIO.pedigree],
    ['PHYS_CIRCUIT_SKETCH', () => CASES['hộp vẽ bốn nét'][0](pen(3))],
  ] as const)('%s mở đúng mô hình của hình đã vẽ', async (id, make) => {
    await visualize(make(3));
    expect(await opened()).toBe(id);
    expect(screen.queryByTestId('sketch-alts')).toBeNull();
  }, 15000);

  it('đường cong trên hai trục chưa rõ môn: hỏi một chạm, chọn cách nào mở cách đó', async () => {
    await visualize(GRAPHS.energy(3));
    expect(screen.queryByTestId('scene-lab')).toBeNull();
    const names = screen.getAllByTestId(/^sketch-alt-/).map((b) => b.textContent);
    expect(names).toHaveLength(3);
    expect(names[2]).toBe('Hình khác');
    await act(async () => {
      fireEvent.click(screen.getByTestId('sketch-alt-0'));
    });
    expect(await opened()).toBe('DRAWN_ENERGY');
    expect(screen.queryByTestId('sketch-alts')).toBeNull();
  }, 15000);
});

describe('nói đề hình học trên bảng', () => {
  it('đọc đề thì dựng hình; "vẽ đường cao AH" là thêm vào hình đang có', async () => {
    const inst: {onresult: (e: unknown) => void}[] = [];
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = class {
      onresult = () => undefined;
      abort = vi.fn();
      start = vi.fn();
      stop = vi.fn();
      constructor() {
        inst.push(this);
      }
    };
    vi.useFakeTimers();
    render(<SmartboardCanvas />);
    const say = async (text: string) => {
      // micro tự tắt sau câu cuối độ 30 giây; hình vừa dựng mở nhánh dụng cụ vẽ: quay lại vòng chính mới thấy nút nói
      while (!screen.queryByTestId('ai-fab-voice')) await act(async () => void fireEvent.click(screen.getByTestId('ai-fab-back')));
      fireEvent.click(screen.getByTestId('ai-fab-voice'));
      act(() => inst[inst.length - 1].onresult({resultIndex: 0, results: [Object.assign([{transcript: text}], {isFinal: true})]}));
      await act(async () => void (await vi.advanceTimersByTimeAsync(32000)));
    };
    await say('cho tam giác ABC vuông tại A, AB bằng 3 cm, AC bằng 4 cm');
    expect(screen.getAllByTestId('inline-shape')).toHaveLength(1);
    const before = screen.getByTestId('inline-shape').innerHTML;
    await say('vẽ đường cao AH');
    expect(screen.getAllByTestId('inline-shape')).toHaveLength(1);
    expect(screen.getByTestId('inline-shape').innerHTML).not.toBe(before);
    expect(screen.getByTestId('inline-shape').textContent).toContain('H');
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
  }, 15000);
});
