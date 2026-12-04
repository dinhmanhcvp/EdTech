import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, render, screen, waitFor} from '@testing-library/react';
import {EngineHealthRail} from '../components/common/EngineHealthRail';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});
const health = (runtime: Record<string, unknown>) => vi.fn(async () => ({ok: true, json: async () => ({status: 'ok', runtime, engines_active: ['a', 'b']})}));

describe('C1 Thanh trạng thái AI nói ngôn ngữ giáo viên', () => {
  it('máy chủ thông, chưa có khóa: "Chưa có khóa AI · chạm để thêm", không còn tên máy chủ/mô hình/engines', async () => {
    vi.stubGlobal('fetch', health({gemini_configured: false}));
    const {container} = render(<EngineHealthRail />);
    await waitFor(() => expect(screen.getByTestId('engine-rail-status').textContent).toBe('Chưa có khóa AI · chạm để thêm'));
    const t = container.textContent!;
    for (const jargon of ['Backend', 'Gemini', 'engines', 'Render', 'ONNX', 'keys']) expect(t).not.toContain(jargon);
  });

  it('chỉ có bộ đọc chữ cục bộ: nói rõ AI chưa có khóa', async () => {
    vi.stubGlobal('fetch', health({gemini_configured: false, latex_onnx: true}));
    render(<EngineHealthRail />);
    await waitFor(() => expect(screen.getByTestId('engine-rail-status').textContent).toBe('Đọc chữ viết tay sẵn sàng · AI chưa có khóa'));
  });

  it('có khóa: "AI sẵn sàng"; mất mạng: bảng vẫn viết được', async () => {
    vi.stubGlobal('fetch', health({gemini_configured: true}));
    render(<EngineHealthRail />);
    await waitFor(() => expect(screen.getByTestId('engine-rail-status').textContent).toBe('AI sẵn sàng'));
    cleanup();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('net'); }));
    render(<EngineHealthRail />);
    await waitFor(() => expect(screen.getByTestId('engine-rail-status').textContent).toBe('Mất kết nối AI · bảng vẫn viết được'));
  });
});
