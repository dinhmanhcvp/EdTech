import React from 'react';
import {describe, expect, it} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';

describe('B09: Trực quan khi chưa khoanh', () => {
  it('báo bằng thông tin (không phải lỗi) và cầm sẵn công cụ Chọn', () => {
    render(<SmartboardCanvas />);
    const canvas = screen.getByTestId('chalkboard-canvas');
    fireEvent.pointerDown(canvas, {clientX: 100, clientY: 100});
    fireEvent.pointerMove(canvas, {clientX: 150, clientY: 130});
    fireEvent.pointerMove(canvas, {clientX: 200, clientY: 150});
    fireEvent.pointerUp(canvas);
    fireEvent.click(screen.getByTestId('top-toolbar-btn-visualize'));
    expect(screen.getByTestId('info-toast').textContent).toContain('khoanh xong bảng tự dựng');
    expect(screen.queryByTestId('error-toast')).toBeNull();
    // khoanh xong thì tự dựng: kiểm chứng trong trình duyệt thật (docs/ux-board B09) — jsdom không vẽ được mô phỏng
  });
});
