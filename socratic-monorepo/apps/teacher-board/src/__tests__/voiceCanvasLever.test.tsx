import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {voiceParamBus} from '../utils/voice/voiceParamBus';

afterEach(() => {
  cleanup();
  delete (window as any).webkitSpeechRecognition;
  vi.useRealTimers();
  voiceParamBus.reset();
});

const res = (t: string, isFinal: boolean) => Object.assign([{transcript: t}], {isFinal});
const val = (k: string) => Number((screen.getByTestId(`scene-param-${k}`) as HTMLInputElement).value);

function mountWithFakeSpeech() {
  const inst: any[] = [];
  (window as any).webkitSpeechRecognition = class {
    abort = vi.fn();
    start = vi.fn();
    constructor() {
      inst.push(this);
    }
  };
  render(<SmartboardCanvas />);
  fireEvent.click(screen.getByTestId('ai-fab-voice'));
  return inst;
}

describe('nói đề đòn bẩy trên bảng → mô hình dựng ngay lúc nói', () => {
  it('chữ tạm từng nhịp: mở đòn bẩy rồi đặt từng số; không gọi đường Hỏi đáp / Trực quan cũ', () => {
    const inst = mountWithFakeSpeech();
    const r = inst[0];
    act(() => r.onresult({resultIndex: 0, results: [res('đòn bẩy có cánh tay đòn', false)]}));
    expect(screen.getByTestId('scene-lab').getAttribute('data-preset')).toBe('PHYS_MOMENT_LEVER');
    act(() => r.onresult({resultIndex: 0, results: [res('đòn bẩy có cánh tay đòn là 50 cm và 80cm', false)]}));
    expect(val('d1')).toBe(0.5);
    expect(val('d2')).toBe(0.8);
    act(() => r.onresult({resultIndex: 0, results: [res('đòn bẩy có cánh tay đòn là 50 cm và 80cm với hai vật lần lượt là 10kg', false)]}));
    expect(val('m1')).toBe(10);
    act(() => r.onresult({resultIndex: 0, results: [res('đòn bẩy có cánh tay đòn là 50 cm và 80cm với hai vật lần lượt là 10kg và 50kg', true)]}));
    expect(val('m2')).toBe(50);
    expect(screen.getByTestId('voice-notice-banner').textContent).toContain('m₂ = 50 kg');
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
  });

  it('im lặng sau khi dựng: tự dừng và báo đã dựng gì; micro được dừng thật', () => {
    vi.useFakeTimers();
    const inst = mountWithFakeSpeech();
    act(() => inst[0].onresult({resultIndex: 0, results: [res('đòn bẩy 50 cm 80 cm 10 kg 50 kg', true)]}));
    act(() => void vi.advanceTimersByTime(6100));
    expect(inst[0].abort).toHaveBeenCalled();
    expect(screen.getByTestId('voice-notice-banner').textContent).toContain('Đã dựng');
  });

  it('câu hỏi thường vẫn đi đường Hỏi đáp như trước', () => {
    vi.useFakeTimers();
    const inst = mountWithFakeSpeech();
    act(() => inst[0].onresult({resultIndex: 0, results: [res('tính cạnh BC', true)]}));
    expect(inst[0].abort).not.toHaveBeenCalled(); // còn chờ xem thầy cô nói tiếp không
    act(() => void vi.advanceTimersByTime(1300));
    expect(inst[0].abort).toHaveBeenCalled();
    expect(screen.getByTestId('voice-notice-banner').textContent).toContain('Đã nghe: "tính cạnh BC"');
  });

  it('chạm mic lần nữa dừng thật, chữ về sau không dựng gì', () => {
    const inst = mountWithFakeSpeech();
    fireEvent.click(screen.getByTestId('board-ask-mic'));
    expect(inst[0].abort).toHaveBeenCalled();
    act(() => inst[0].onresult({resultIndex: 0, results: [res('đòn bẩy 10 kg', true)]}));
    expect(screen.queryByTestId('scene-lab')).toBeNull();
  });
});
