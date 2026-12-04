import React from 'react';
import {describe, it, expect, vi} from 'vitest';
import {render, screen} from '@testing-library/react';
import {AiFab} from '../components/canvas/SmartboardDock';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';

describe('B14 vẽ hình từ chữ', () => {
  it('mở đĩa ở tầng Vẽ hình ngay cạnh hình được nhắm (không đè lên đề)', () => {
    const fab = {selectionCount: 0, busy: false, listening: false, onConvert: vi.fn(), onVisualize: vi.fn(), onLasso: vi.fn(), onVoice: vi.fn()};
    const {rerender} = render(<AiFab {...fab} />);
    rerender(<AiFab {...fab} openAtPath={{path: ['draw'], nonce: 1, at: {x: 700, y: 300}}} />);
    const root = screen.getByTestId('ai-fab-root');
    expect(screen.getByTestId('ai-fab-menu').getAttribute('aria-hidden')).toBe('false');
    expect(root.style.left).toBe('700px');
    expect(root.style.top).toBe('300px');
  });

  it('thông báo nổi trên bảng, không chen vào luồng trang (bảng không bị đẩy xuống)', () => {
    render(<SmartboardCanvas />);
    const box = screen.getByTestId('board-notices');
    expect(box.className).toContain('fixed');
    expect(box.className).toContain('pointer-events-none');
  });
});
