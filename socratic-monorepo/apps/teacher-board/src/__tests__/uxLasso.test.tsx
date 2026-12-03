import React from 'react';
import {describe, expect, it} from 'vitest';
import {render, screen, fireEvent, act} from '@testing-library/react';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';

describe('B08: khoanh vùng', () => {
  it('đổi sang vùng khác thì bỏ chữ đã sửa của vùng cũ', async () => {
    render(<SmartboardCanvas />);
    const canvas = screen.getByTestId('chalkboard-canvas');
    for (const [x, y] of [[100, 100], [600, 400]]) {
      fireEvent.pointerDown(canvas, {clientX: x, clientY: y});
      fireEvent.pointerMove(canvas, {clientX: x + 40, clientY: y + 20});
      fireEvent.pointerMove(canvas, {clientX: x + 80, clientY: y + 30});
      fireEvent.pointerUp(canvas);
    }
    fireEvent.click(screen.getByTestId('tool-lasso'));
    const box = (x0: number, y0: number, x1: number, y1: number) => {
      fireEvent.pointerDown(canvas, {clientX: x0, clientY: y0});
      fireEvent.pointerMove(canvas, {clientX: (x0 + x1) / 2, clientY: (y0 + y1) / 2});
      fireEvent.pointerMove(canvas, {clientX: x1, clientY: y1});
      fireEvent.pointerUp(canvas);
    };
    box(60, 60, 220, 150);
    fireEvent.click(screen.getByTestId('btn-edit-text'));
    fireEvent.change(screen.getByTestId('lasso-formula-input'), {target: {value: 'y=x+1'}});
    expect(screen.getByTestId('live-teacher-formula-preview')).toBeTruthy();
    // chạm ra ngoài rồi khoanh nét khác
    fireEvent.pointerDown(canvas, {clientX: 1000, clientY: 600});
    fireEvent.pointerUp(canvas);
    await act(async () => box(560, 360, 720, 450));
    expect(screen.getByTestId('lasso-action-bar')).toBeTruthy();
    expect(screen.queryByText('y=x+1')).toBeNull();
    expect(screen.queryByTestId('live-teacher-formula-preview')?.textContent ?? '').not.toContain('x+1');
  });
});
