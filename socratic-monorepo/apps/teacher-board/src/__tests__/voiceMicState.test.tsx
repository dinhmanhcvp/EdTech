/** Micro trên bảng thật: lúc nào thầy cô cũng biết mic mở hay tắt, và mic không mở ngầm. */
import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {readAloud} from '../utils/narrate';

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
  render(<SmartboardCanvas />);
});
afterEach(() => {
  delete (window as any).webkitSpeechRecognition;
  vi.useRealTimers();
});

const wait = async (ms: number) => {
  for (let t = 0; t < ms; t += 50) await act(async () => void vi.advanceTimersByTime(50));
};
let said: string[] = [];
const hear = (t: string, final: boolean) => act(() => rec.onresult({resultIndex: said.length, results: [...said, t].map((x, i) => Object.assign([{transcript: x}], {isFinal: i < said.length || final}))}));
const say = async (t: string, ms = 1200) => {
  hear(t, false);
  await wait(300);
  hear(t, true);
  said.push(t);
  await wait(ms);
};
const mic = () => {
  said = [];
  fireEvent.click(screen.getByTestId('ai-fab-voice'));
};
const banner = () => screen.queryByTestId('voice-notice-banner')?.textContent ?? '';

describe('trạng thái micro', () => {
  it('vẽ xong mic còn nghe: nút tròn báo và chạm một lần là tắt', async () => {
    mic();
    await say('vẽ tam giác ABC', 6000);
    expect(banner()).toContain('Mic còn nghe');
    const hub = screen.getByRole('button', {name: 'Mic đang nghe, chạm để tắt'});
    fireEvent.click(hub);
    expect(rec.stop).toHaveBeenCalled();
    act(() => rec.onend());
    await wait(500);
    expect(banner()).toContain('Đã tắt mic');
    expect(screen.queryByRole('button', {name: 'Mic đang nghe, chạm để tắt'})).toBeNull();
  });

  it('hết giờ chờ thì báo đã tắt mic', async () => {
    mic();
    await say('vẽ tam giác ABC', 6000);
    await wait(26000);
    expect(banner()).toContain('Đã tắt mic');
  });

  it('đổi tab, sang trang khác, chạm nút đọc to: mic tắt và nói rõ vì sao', async () => {
    mic();
    hear('các em chú ý', false);
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    hidden.mockRestore();
    expect(rec.abort).toHaveBeenCalled();
    expect(banner()).toContain('rời bảng');

    mic();
    act(() => readAloud('Câu hỏi của mô hình là gì'));
    expect(rec.abort).toHaveBeenCalled();
    expect(banner()).toContain('để máy đọc');
  });

  it('chạm mic để tắt thì không bật lại thẻ hỏi đáp', async () => {
    mic();
    await say('vẽ tam giác ABC', 6000);
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
    fireEvent.click(screen.getByTestId('ai-fab-voice'));
    await wait(300);
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
  });

  it('mất mạng giữa câu: phần đã nghe vẫn được dùng', async () => {
    mic();
    hear('vẽ tam giác ABC', false);
    for (let i = 0; i < 4; i++) {
      act(() => rec.onerror?.({error: 'network'}));
      act(() => rec.onend?.());
      await wait(1500);
    }
    await wait(3000);
    expect(document.querySelectorAll('[data-testid^="inline-shape"]')).toHaveLength(1);
    expect(screen.queryByRole('button', {name: 'Mic đang nghe, chạm để tắt'})).toBeNull();
  });
});
