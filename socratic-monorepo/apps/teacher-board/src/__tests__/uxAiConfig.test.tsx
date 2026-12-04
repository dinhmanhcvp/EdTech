// D2 — hộp "Khóa AI cho bảng": lớp giáo viên đơn giản, phần kỹ thuật thu gọn
import React from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, act} from '@testing-library/react';
import {AiBackendConfigModal, keyHint} from '../components/common/AiBackendConfigModal';

const KEY = 'AIzaSyD' + 'x'.repeat(32);

describe('Hộp khóa AI — lớp giáo viên', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(async () => ({ok: true, json: async () => ({})})));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('mở ra là lời giải thích + 3 bước + một ô khóa; chẩn đoán kỹ thuật thu gọn', () => {
    render(<AiBackendConfigModal isOpen onClose={() => {}} />);
    const modal = screen.getByTestId('ai-backend-config-modal');
    expect(modal.textContent).toContain('Khóa AI cho bảng');
    expect(screen.getByTestId('ai-config-why').textContent).toMatch(/Không có khóa.*vẫn viết/);
    const steps = screen.getByTestId('ai-config-steps');
    expect(steps.querySelectorAll('li')).toHaveLength(3);
    expect(steps.querySelector('a')!.getAttribute('href')).toBe('https://aistudio.google.com/apikey');
    expect(steps.querySelector('a')!.getAttribute('rel')).toContain('noopener');
    const adv = screen.getByTestId('ai-config-advanced') as HTMLDetailsElement;
    expect(adv.open).toBe(false);
    // các thuật ngữ kỹ thuật chỉ nằm trong phần nâng cao
    for (const w of ['Tầng 1', 'Rate Limit', 'OpenRouter', 'Render']) {
      const outside = modal.textContent!.replace(adv.textContent!, '');
      expect(outside).not.toContain(w);
    }
    expect(screen.getByText('Để sau')).toBeTruthy();
  });

  it('ô khóa ẩn ký tự (bảng đang chiếu), bấm Hiện để xem', () => {
    render(<AiBackendConfigModal isOpen onClose={() => {}} />);
    const input = screen.getByTestId('ai-key-input') as HTMLInputElement;
    expect(input.type).toBe('password');
    fireEvent.click(screen.getByTestId('ai-key-show'));
    expect(input.type).toBe('text');
  });

  it('lưu khóa: ghi vào máy, báo cho bảng, đóng hộp', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const seen = vi.fn();
    window.addEventListener('backend_config_updated', seen);
    render(<AiBackendConfigModal isOpen onClose={onClose} />);
    fireEvent.change(screen.getByTestId('ai-key-input'), {target: {value: ` "${KEY}" `}});
    expect(screen.getByTestId('ai-key-state').textContent).toMatch(/hợp lệ/);
    await act(async () => { fireEvent.click(screen.getByTestId('ai-key-save')); });
    expect(localStorage.getItem('gemini_api_key')).toBe(KEY);
    expect(seen).toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(800); });
    expect(onClose).toHaveBeenCalled();
    window.removeEventListener('backend_config_updated', seen);
  });

  it('đã có khóa thì nút phụ là "Đóng"', () => {
    localStorage.setItem('gemini_api_key', KEY);
    render(<AiBackendConfigModal isOpen onClose={() => {}} />);
    expect(screen.getByText('Đóng')).toBeTruthy();
  });

  it('keyHint nói lời thường', () => {
    expect(keyHint('', false)).toBe('Máy này chưa có khóa AI.');
    expect(keyHint('', true)).toMatch(/gỡ khóa/);
    expect(keyHint('AIza123', false)).toMatch(/chưa đủ dài/);
    expect(keyHint('sk-or-v1-' + 'a'.repeat(30), false)).toMatch(/AIza/);
    expect(keyHint(`${KEY}, ${KEY}2`, false)).toMatch(/Có 2 khóa/);
  });
});
