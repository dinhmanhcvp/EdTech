/** Nói trên bảng thật: hình học vào thẳng phần vẽ hình, không mở mô hình trực quan. */
import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';

let rec: any;
beforeEach(() => {
  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame']});
  (window as any).webkitSpeechRecognition = class {
    start = vi.fn();
    abort = vi.fn();
    stop = vi.fn();
    constructor() {
      rec = this;
    }
  };
});
afterEach(() => {
  delete (window as any).webkitSpeechRecognition;
  vi.useRealTimers();
});

const wait = async (ms: number) => {
  for (let t = 0; t < ms; t += 50) await act(async () => void vi.advanceTimersByTime(50));
};
let said: string[] = [];
/** nói một câu: chữ tạm rồi chữ chốt, như trình duyệt gửi */
const say = async (t: string, ms = 1200) => {
  const send = (final: boolean) => act(() => rec.onresult({resultIndex: said.length, results: [...said, t].map((x, i) => Object.assign([{transcript: x}], {isFinal: i < said.length || final}))}));
  send(false);
  await wait(300);
  send(true);
  said.push(t);
  await wait(ms);
};
const mic = () => {
  said = [];
  fireEvent.click(screen.getByTestId('ai-fab-voice'));
};
const figures = () => document.querySelectorAll('[data-testid^="inline-shape"]');
const names = () => Array.from(figures()).map((f) => Array.from(f.querySelectorAll('svg text')).map((t) => t.textContent!.trim()).filter((t) => /^[A-Z]'?$/.test(t)).sort().join(''));

describe('giọng nói vẽ hình trên bảng', () => {
  it('dựng chóp, thêm điểm, nối, thiết diện, xoay trong một lần chạm mic', async () => {
    render(<SmartboardCanvas />);
    mic();
    await say('cho hình chóp S.ABCD đáy là hình vuông');
    expect(figures()).toHaveLength(1);
    expect(screen.queryByTestId('simulation-widget')).toBeNull();
    await say('thêm điểm M là trung điểm SB');
    await say('thêm điểm N là trung điểm SD');
    await say('nối M với N');
    await say('vẽ thiết diện AMN');
    expect(names()).toHaveLength(1);
    expect(names()[0]).toContain('M');
    expect(names()[0]).toContain('N');
    const before = figures()[0].innerHTML;
    await say('xoay sang trái', 2000);
    expect(figures()[0].innerHTML).not.toBe(before);
    expect(names()[0]).toContain('M');
    await wait(6000);
    expect(screen.queryByTestId('simulation-widget')).toBeNull();
  }, 60000);

  it('chạm mic lần hai: vẽ tiếp vào hình đang có, hoàn tác bằng lời', async () => {
    render(<SmartboardCanvas />);
    mic();
    await say('vẽ tam giác ABC vuông tại A', 32000); // hết giờ nghe để sửa, micro tự tắt
    mic();
    await say('kẻ đường cao AH');
    expect(figures()).toHaveLength(1);
    expect(names()[0]).toContain('H');
    await say('hoàn tác');
    expect(names()[0]).toBe('ABC');
  }, 60000);
});
