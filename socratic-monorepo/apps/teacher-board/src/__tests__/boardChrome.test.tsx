import React from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {clearOfChrome, type ScreenRect} from '../utils/boardChrome';
import type {Stroke} from '../utils/lassoGeometry';

/**
 * Nhãn "AI đã nhận ra" và thanh tiêu đề của hình đặt sát mép trên bảng bị thanh nổi (trang / thu phóng góc trái, tên bảng góc phải) che:
 * đo chỗ thật trên màn hình rồi dời ra.
 */
// như ảnh lỗi: thanh trang 12–243, thanh thu phóng 250–450 (cao 12–52), tên bảng góc phải
const PAGE: ScreenRect = {left: 12, top: 12, right: 243, bottom: 52};
const ZOOM: ScreenRect = {left: 250, top: 12, right: 450, bottom: 52};
const BRAND: ScreenRect = {left: 1265, top: 10, right: 1585, bottom: 42};
const CHROME = [PAGE, ZOOM, BRAND];
const R = (left: number, top: number, w: number, h: number): ScreenRect => ({left, top, right: left + w, bottom: top + h});
const over = (r: ScreenRect, cs = CHROME) => cs.some((c) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top);
const moved = (r: ScreenRect, m: {dx: number; dy: number}) => ({left: r.left + m.dx, right: r.right + m.dx, top: r.top + m.dy, bottom: r.bottom + m.dy});

describe('dời khỏi thanh nổi', () => {
  it('không bị che: giữ nguyên', () => {
    expect(clearOfChrome(R(500, 100, 200, 24), CHROME, 1600)).toEqual({dx: 0, dy: 0});
  });
  it('thanh tiêu đề dưới thanh trang: dời ngang qua cả thanh thu phóng kề bên (ưu tiên ngang)', () => {
    const r = R(95, 40, 265, 22);
    const m = clearOfChrome(r, CHROME, 1600, 'x');
    expect(m.dy).toBe(0);
    expect(m.dx).toBeGreaterThan(0);
    expect(over(moved(r, m))).toBe(false);
    expect(moved(r, m).left).toBeLessThan(470);
  });
  it('nhãn: cách dời ít nhất (che một chút ở mép dưới thanh → dời xuống vài px)', () => {
    const r = R(120, 46, 220, 24);
    const m = clearOfChrome(r, CHROME, 1600);
    expect(m.dx).toBe(0);
    expect(m.dy).toBeGreaterThan(0);
    expect(m.dy).toBeLessThan(20);
    expect(over(moved(r, m))).toBe(false);
  });
  it('dưới tên bảng góc phải: dời sang trái', () => {
    const r = R(1300, 20, 200, 22);
    const m = clearOfChrome(r, CHROME, 1600, 'x');
    expect(m.dx).toBeLessThan(0);
    expect(over(moved(r, m))).toBe(false);
  });
  it('không có chỗ ngang (màn hẹp): dời xuống', () => {
    const r = R(20, 20, 300, 22);
    const m = clearOfChrome(r, [{left: 0, top: 0, right: 500, bottom: 52}], 520, 'x');
    expect(m.dx).toBe(0);
    expect(m.dy).toBeGreaterThan(0);
  });
});

const {SmartboardCanvas} = await import('../components/canvas/SmartboardCanvas');

describe('trên bảng: hình vẽ sát góc trái trên', () => {
  // tam giác vẽ sát mép trên-trái (nhãn và thanh tiêu đề sẽ rơi vào vùng thanh trang / thu phóng)
  const tri: Stroke[] = [
    {id: 't1', points: [{x: 90, y: 40}, {x: 90, y: 260}], color: '#000', width: 3},
    {id: 't2', points: [{x: 90, y: 260}, {x: 330, y: 260}], color: '#000', width: 3},
    {id: 't3', points: [{x: 330, y: 260}, {x: 90, y: 40}], color: '#000', width: 3},
  ];
  // jsdom không dàn trang: giả lập khung màn hình — nhãn và thanh tiêu đề ở chỗ gốc nằm dưới thanh trang, cộng thêm độ dời đang áp (px)
  const px = (v: string, re: RegExp) => +(re.exec(v)?.[1] ?? 0);
  const rectOf = (el: Element): ScreenRect & {width: number; height: number; x: number; y: number; toJSON: () => void} => {
    const h = el as HTMLElement;
    let r: ScreenRect = {left: 0, top: 0, right: 0, bottom: 0};
    if (h.hasAttribute?.('data-board-chrome')) r = PAGE;
    else if (h.dataset?.testid === 'recognition-chip') {
      const dx = px(h.style.left, /\+\s*(-?[\d.]+)px/);
      const dy = px(h.style.top, /\+\s*(-?[\d.]+)px/);
      r = R(120 + dx, 20 + dy, 220, 24);
    } else if (h.dataset?.testid === 'shape-header') r = R(95 + (parseFloat(h.style.left) || 0), 30 + (parseFloat(h.style.top) + 26 || 0), 180, 22);
    return {...r, width: r.right - r.left, height: r.bottom - r.top, x: r.left, y: r.top, toJSON: () => undefined};
  };
  let chrome: HTMLDivElement;
  beforeEach(() => {
    chrome = document.createElement('div');
    chrome.setAttribute('data-board-chrome', '');
    document.body.appendChild(chrome);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return rectOf(this) as DOMRect;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.dataset?.testid === 'recognition-chip' ? 220 : this.dataset?.testid === 'shape-header' ? 180 : 0;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    chrome.remove();
  });

  it('nhãn "AI đã nhận ra" và thanh tiêu đề của hình dời ra khỏi thanh trang, vẫn thấy được', async () => {
    render(<SmartboardCanvas initialStrokes={tri} initialSelectedStrokes={tri} />);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('top-toolbar-btn-visualize'));
    });
    const chip = await screen.findByTestId('recognition-chip');
    expect(over(rectOf(chip), [PAGE])).toBe(false);
    // dời ngang, giữ độ cao: dời xuống sẽ đè lên thanh tiêu đề của hình ngay bên dưới
    expect(px(chip.style.top, /\+\s*(-?[\d.]+)px/)).toBe(0);
    expect(px(chip.style.left, /\+\s*(-?[\d.]+)px/)).toBeGreaterThan(0);
    const head = screen.getByTestId('shape-header');
    expect(parseFloat(head.style.left)).toBeGreaterThan(0);
    expect(over(rectOf(head), [PAGE])).toBe(false);
  });
});
