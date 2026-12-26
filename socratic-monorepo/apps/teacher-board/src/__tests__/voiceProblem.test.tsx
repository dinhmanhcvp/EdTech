/** Giáo viên đọc nguyên một đề: mô hình mở ngay lúc đang đọc, số cập nhật theo lời, câu hỏi "Tính…" không đẩy sang Hỏi đáp. */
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
function mic() {
  const inst: any[] = [];
  (window as any).webkitSpeechRecognition = class {
    abort = vi.fn();
    start = vi.fn();
    stop = vi.fn();
    constructor() {
      inst.push(this);
    }
  };
  render(<SmartboardCanvas />);
  fireEvent.click(screen.getByTestId('ai-fab-voice'));
  return inst[0];
}
/** đọc từng cụm ba từ như trình nhận giọng trả chữ tạm, cụm cuối là chữ chốt */
function read(r: any, text: string) {
  const words = text.split(' ');
  for (let i = 3; i < words.length + 3; i += 3) {
    act(() => r.onresult({resultIndex: 0, results: [res(words.slice(0, i).join(' '), i >= words.length)]}));
    act(() => void vi.advanceTimersByTime(700));
  }
}
const widget = () => document.querySelector('[data-testid="scene-lab"], [data-testid="drawn-engine"], [data-testid="circuit-engine"], [data-testid="simulation-widget"]');

describe('đọc đề bằng giọng nói', () => {
  it.each([
    ['một xe có khối lượng hai kilogam được kéo bằng lực mười niu tơn trên mặt phẳng nằm ngang hệ số ma sát là 0,1 tính gia tốc của xe', /2 kg.*10 N/],
    ['hai điện trở R một bằng 10 ôm và R hai bằng 15 ôm mắc song song vào nguồn 12 vôn tính cường độ dòng điện mạch chính', /R₁ = 10 Ω.*R₂ = 15 Ω.*12 V/],
    ['ở đậu Hà Lan hoa đỏ trội hoàn toàn so với hoa trắng cho cây hoa đỏ dị hợp tự thụ phấn xác định tỉ lệ kiểu hình ở đời con', /Đã dựng theo đề/],
  ])('%s', (say, told) => {
    vi.useFakeTimers();
    const r = mic();
    read(r, say);
    expect(widget()).not.toBeNull();
    act(() => void vi.advanceTimersByTime(9000));
    expect(screen.getByTestId('voice-notice-banner').textContent).toMatch(told);
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
  });
  it('lời dặn lớp không mở mô hình nào', () => {
    vi.useFakeTimers();
    const r = mic();
    read(r, 'các em chia thành bốn nhóm mỗi nhóm thảo luận trong năm phút rồi cử đại diện lên trình bày');
    expect(widget()).toBeNull();
  });
});
