import React from 'react';
import {describe, it, expect} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {fitContent, FIT_VIEW} from '../utils/boardView';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';

describe('B15 thu phóng / nền', () => {
  it('Vừa khung ôm nội dung: nội dung ở cuối trang dài vẫn vào tầm nhìn; nội dung dài thì thu nhỏ', () => {
    const W = 1200, H = 675, CH = 675 * 4;
    expect(fitContent(null, W, H, CH)).toEqual(FIT_VIEW);
    const low = fitContent({y0: 2000, y1: 2200}, W, H, CH);
    expect(low.k).toBe(1);
    expect(-low.ty).toBeGreaterThan(1500); // cuộn xuống tới nội dung
    expect(2000 * low.k + low.ty).toBeGreaterThanOrEqual(0);
    expect(2200 * low.k + low.ty).toBeLessThanOrEqual(H);
    const tall = fitContent({y0: 100, y1: 1200}, W, H, CH);
    expect(tall.k).toBeLessThan(1);
    expect(100 * tall.k + tall.ty).toBeGreaterThanOrEqual(0);
    expect(1200 * tall.k + tall.ty).toBeLessThanOrEqual(H);
    // chừa dải dưới cho thanh công cụ: dòng cuối không bị dock che
    const ins = fitContent({y0: 100, y1: 1200}, W, H, CH, {top: 64, bottom: 96});
    expect(1200 * (W / 1200) * ins.k + ins.ty).toBeLessThanOrEqual(H - 96);
  });

  it('nút Nền cho biết nền đang dùng', () => {
    render(<SmartboardCanvas />);
    const label = () => screen.getByTestId('tool-grid-label').textContent;
    expect(label()).toContain('chấm');
    fireEvent.click(screen.getByTestId('tool-grid'));
    expect(label()).toContain('ô');
    fireEvent.click(screen.getByTestId('tool-grid'));
    expect(label()).toContain('trơn');
  });
});
