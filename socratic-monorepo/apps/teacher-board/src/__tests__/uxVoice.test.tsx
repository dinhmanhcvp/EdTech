import React from 'react';
import {describe, expect, it, vi, afterEach} from 'vitest';
import {render, screen, fireEvent, act} from '@testing-library/react';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';

afterEach(() => {
  delete (window as any).webkitSpeechRecognition;
  vi.useRealTimers();
});

describe('B13: giọng nói + khóa môn', () => {
  it('trình duyệt không nhận giọng nói: nói thẳng, mở ô hỏi đáp, KHÔNG giả lập kết quả', () => {
    vi.useFakeTimers();
    render(<SmartboardCanvas />);
    fireEvent.click(screen.getByTestId('ai-fab-voice'));
    expect(screen.getByTestId('voice-notice-banner').textContent).toContain('chưa nhận được giọng nói');
    expect(screen.getByTestId('board-ask-card')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(2000));
    expect(screen.queryByTestId('simulation-widget')).toBeNull();
  });

  it('chạm mic lần nữa dừng thật phiên nghe; lỗi quyền micro có hướng dẫn', () => {
    const inst: any[] = [];
    (window as any).webkitSpeechRecognition = class {
      abort = vi.fn();
      start = vi.fn();
      constructor() { inst.push(this); }
    };
    render(<SmartboardCanvas />);
    fireEvent.click(screen.getByTestId('ai-fab-voice'));
    expect(inst[0].start).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('board-ask-mic'));
    expect(inst[0].abort).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('board-ask-mic'));
    act(() => inst[1].onerror({error: 'not-allowed'}));
    expect(screen.getByTestId('voice-notice-banner').textContent).toContain('cho phép Micro');
  });

  it('khóa môn hiện trên nút AI và báo tác dụng', () => {
    render(<SmartboardCanvas />);
    fireEvent.click(screen.getByTestId('ai-fab-subject'));
    expect(screen.getByTestId('ai-fab-sublabel').textContent).toBe('Toán');
    expect(screen.getByTestId('info-toast').textContent).toContain('Đã khóa môn Toán');
  });
});
