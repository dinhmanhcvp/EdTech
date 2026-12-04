import React from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, render, screen} from '@testing-library/react';
import ViewSimPage from '../app/xem/page';

afterEach(() => {
  cleanup();
  window.history.pushState({}, '', '/');
});

describe('C4 /xem chế độ học sinh', () => {
  it('?hoc=1: không có công cụ giáo viên (đổi/sửa công thức OCR, chữ to chiếu lớp, đồ họa AI, Smart Notes); vẫn có Đặt lại, mức kiến thức', async () => {
    window.history.pushState({}, '', '/xem?id=PHYS_SHM&hoc=1');
    render(<ViewSimPage />);
    await screen.findByTestId('simulation-widget');
    expect(screen.queryByTestId('ocr-token')).toBeNull();
    expect(screen.queryByTestId('classroom-toggle')).toBeNull();
    expect(screen.queryByTestId('render-mode-toggle')).toBeNull();
    expect(screen.queryByText('Smart Notes')).toBeNull();
    expect(screen.getByTestId('reset-btn')).toBeTruthy();
    expect(screen.getByTestId('curriculum-mode-toggle')).toBeTruthy();
  });

  it('không có ?hoc: giáo viên vẫn đủ công cụ', async () => {
    window.history.pushState({}, '', '/xem?id=PHYS_SHM');
    render(<ViewSimPage />);
    await screen.findByTestId('simulation-widget');
    expect(screen.getByTestId('ocr-token')).toBeTruthy();
    expect(screen.getByTestId('classroom-toggle')).toBeTruthy();
    expect(screen.getByTestId('render-mode-toggle')).toBeTruthy();
  });
});
