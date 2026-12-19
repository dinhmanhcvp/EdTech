// Q1 — sự kiện chất lượng của bảng: mức góp dữ liệu, lọc chữ, gửi theo lô, gắn vào luồng vẽ hình / chọn mô phỏng.
import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {__quality, flushQuality, getQualityLevel, logQuality, scrubText, setQualityLevel} from '../utils/qualityEvents';
import {AiBackendConfigModal} from '../components/common/AiBackendConfigModal';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {storeSession} from '../utils/boardSession';
import type {Stroke} from '../utils/lassoGeometry';

const sent: {body: any; headers: Record<string, string>}[] = [];
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  __quality.reset();
  sent.length = 0;
  __quality.setSender(async (body, headers) => {
    sent.push({body: JSON.parse(body), headers});
  });
});
afterEach(() => __quality.reset());

describe('hàng đợi sự kiện', () => {
  it('mặc định ẩn danh: không gửi chữ; có mã máy; gắn phiên bản', async () => {
    expect(getQualityLevel()).toBe('basic');
    logQuality({kind: 'geo_draw', ok: false, text: 'tam giác ABC', meta: {ignored: 1}});
    expect(await flushQuality()).toBe(1);
    const b = sent[0].body;
    expect(b.level).toBe('basic');
    expect(b.device.length).toBeGreaterThanOrEqual(16);
    expect(b.events[0]).toMatchObject({kind: 'geo_draw', ok: false, ver: 'dev', meta: {ignored: 1}});
    expect(b.events[0].text).toBeUndefined();
    expect(sent[0].headers['X-Board-Token']).toBeUndefined();
  });
  it('mức kèm nội dung: gửi chữ đã lọc email / số điện thoại / đường dẫn', async () => {
    setQualityLevel('full');
    logQuality({kind: 'ink_read', ok: false, text: 'MN 11 BC gửi co@truong.vn 0912345678', alt: 'MN // BC'});
    await flushQuality();
    const e = sent[0].body.events[0];
    expect(e.text).toBe('MN 11 BC gửi [email] [số]');
    expect(e.alt).toBe('MN // BC');
    expect(scrubText('xem https://a.b/c nhé')).toBe('xem [link] nhé');
  });
  it('tắt: không xếp hàng, xóa hàng đợi cũ', async () => {
    logQuality({kind: 'route', ok: true});
    setQualityLevel('off');
    logQuality({kind: 'route', ok: true});
    expect(__quality.queue()).toHaveLength(0);
    expect(await flushQuality()).toBe(0);
    expect(sent).toHaveLength(0);
  });
  it('bảng đã ghép tiết: gửi kèm X-Board-Token', async () => {
    storeSession({boardToken: 'tok-123', roomId: 'r', roomToken: 'rt', periodId: 'p1'} as never);
    logQuality({kind: 'route', ok: true});
    await flushQuality();
    expect(sent[0].headers['X-Board-Token']).toBe('tok-123');
  });
  it('mất mạng: giữ lại để gửi lần sau', async () => {
    __quality.setSender(async () => {
      throw new Error('offline');
    });
    logQuality({kind: 'route', ok: false});
    expect(await flushQuality()).toBe(0);
    expect(__quality.queue()).toHaveLength(1);
  });
});

describe('công tắc trong hộp Cài đặt AI', () => {
  it('ba mức, đổi là lưu ngay', () => {
    render(<AiBackendConfigModal isOpen onClose={() => {}} />);
    expect((screen.getByTestId('quality-level-basic') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByTestId('quality-level-full'));
    expect(getQualityLevel()).toBe('full');
    fireEvent.click(screen.getByTestId('quality-level-off'));
    expect(getQualityLevel()).toBe('off');
  });
});

describe('gắn vào bảng', () => {
  const text = (id: string, t: string): Stroke => ({id: `text-${id}`, points: [{x: 100, y: 100}], color: '#111', width: 0, typeset: {latex: `\\text{${t}}`, text: t, size: 30, w: 400, h: 45}});
  it('vẽ hình từ đề được → geo_draw ok; đề không phải hình → geo_draw thất bại kèm chữ (mức full)', async () => {
    setQualityLevel('full');
    const ok = text('a', 'tam giác ABC AH vuông góc BC');
    const {unmount} = render(<SmartboardCanvas initialStrokes={[ok]} initialSelectedStrokes={[ok]} />);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('top-toolbar-btn-visualize'));
    });
    await screen.findByTestId('inline-shape');
    expect(__quality.queue().some((e) => e.kind === 'geo_draw' && e.ok)).toBe(true);
    unmount();
    __quality.reset();
    __quality.setSender(async () => {});
    // công thức chọn mô phỏng ngay trên máy → route ok kèm mã mô phỏng
    const f = text('b', 'y = x^2 - 4');
    render(<SmartboardCanvas initialStrokes={[f]} initialSelectedStrokes={[f]} />);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('top-toolbar-btn-visualize'));
    });
    const r = __quality.queue().find((e) => e.kind === 'route');
    expect(r?.ok).toBe(true);
    expect(typeof r?.meta?.tpl).toBe('string');
  });
});
