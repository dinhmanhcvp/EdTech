import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {findAmbiguousTokens, swapTokenInFormula} from '../utils/ocrConfusions';
import ViewSimPage from '../app/xem/page';
import DemoPage from '../app/demo/page';
vi.mock('next/font/google', () => ({Inter: () => ({className: '', style: {}}), JetBrains_Mono: () => ({className: '', style: {}})}));
import Deck from '../components/pitch/Deck';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('B30 /xem, /demo, /pitch', () => {
  it('/xem mã sai hoặc trống: nói rõ và chỉ đường quay lại', async () => {
    window.history.pushState({}, '', '/xem?id=KHONG_CO');
    render(<ViewSimPage />);
    expect((await screen.findByTestId('xem-missing')).textContent).toContain('không còn hoặc đã đổi tên');
    cleanup();
    window.history.pushState({}, '', '/xem');
    render(<ViewSimPage />);
    expect((await screen.findByTestId('xem-missing')).textContent).toContain('Chưa chọn mô phỏng');
  });

  it('chip nhầm ký hiệu OCR: bỏ qua chữ trong \\text{…}, không lặp nút', () => {
    expect(findAmbiguousTokens('\\text{Dao động điều hòa của con lắc lò xo}')).toEqual([]);
    const c = findAmbiguousTokens('a = a + \\text{a}');
    expect(c.filter((x) => x.token === 'a')).toHaveLength(1);
    expect(swapTokenInFormula('\\text{ma} + a', 'a', '\\alpha')).toBe('\\text{ma} + \\alpha');
  });

  it('/demo ?scene= gõ sai: liệt kê cảnh có sẵn, không nói "chưa có cảnh nào"', async () => {
    window.history.pushState({}, '', '/demo?scene=zz');
    vi.stubGlobal('fetch', vi.fn(async () => ({json: async () => ({scenes: [{id: '08', file: '/demo/08.mp4', title: 'A'}, {id: '11', file: '/demo/11.mp4', title: 'B'}]})})));
    render(<DemoPage />);
    const p = await screen.findByTestId('demo-empty');
    expect(p.textContent).toContain('08, 11');
    expect(p.textContent).not.toContain('Chưa có cảnh nào');
  });

  it('/pitch giữ số slide trên đường dẫn (#n) và mở lại đúng slide', async () => {
    window.history.pushState({}, '', '/pitch#3');
    const {container} = render(<Deck />);
    await waitFor(() => expect(window.location.hash).toBe('#3'));
    expect(container.querySelector('.pitch-screen')!.textContent).toContain('03 / ');
    act(() => {
      fireEvent.keyDown(window, {key: 'ArrowRight'});
    });
    await waitFor(() => expect(window.location.hash).toBe('#4'));
  });
});
