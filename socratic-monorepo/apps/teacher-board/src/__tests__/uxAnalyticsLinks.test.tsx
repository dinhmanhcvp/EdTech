import React from 'react';
import {describe, expect, it, vi} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import Home from '../app/page';
import {OPEN_RECAP_QR} from '../components/canvas/SmartboardCanvas';

describe('B27 Menu: QR xem lại tiết + Phân tích lớp', () => {
  it('"QR xem lại tiết" mở hộp QR thật của bảng (không còn hộp QR vẽ tay, link bịa)', () => {
    const seen = vi.fn();
    window.addEventListener(OPEN_RECAP_QR, seen);
    render(<Home />);
    fireEvent.click(screen.getByTestId('btn-expand-header'));
    fireEvent.click(screen.getByTestId('btn-export-smart-notes-modal'));
    expect(seen).toHaveBeenCalled();
    expect(screen.queryByTestId('editorial-smart-notes-modal')).toBeNull();
    expect(document.body.textContent).not.toContain('socratic.edu.vn');
    expect(screen.getByTestId('smart-notes-qr-modal')).toBeTruthy();
    window.removeEventListener(OPEN_RECAP_QR, seen);
  });

  it('"Phân tích lớp" mở bàn làm việc ở trang quản lý', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<Home />);
    fireEvent.click(screen.getByTestId('btn-expand-header'));
    fireEvent.click(screen.getByTestId('mode-tab-analytics'));
    expect(open.mock.calls[0][0]).toMatch(/:3003\/desk$/);
    open.mockRestore();
  });
});
