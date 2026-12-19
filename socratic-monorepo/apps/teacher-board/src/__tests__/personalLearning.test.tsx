// Q2 — bảng học theo từng giáo viên trên máy: mẫu nét riêng khi "Sửa chữ" (V2), nhớ lựa chọn mô hình (V4).
import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it} from 'vitest';
import {classify, recognizeInk, setPersonalGlyphs, type Pt} from '../utils/inkRecognizer';
import {forgetPersonal, learnFromCorrection, personalStats, preferredRoute, rememberRoute, routeKey, syncPersonalGlyphs} from '../utils/personalLearning';
import {rankModels} from '../components/canvas/RoutePickChip';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {__quality} from '../utils/qualityEvents';
import type {Stroke} from '../utils/lassoGeometry';

// một "chữ" lạ: hình xoắn ốc vuông, bộ đọc phông chuẩn không đọc ra 'z'
const spiral = (ox = 0, oy = 0, s = 60): Pt[] => [[0, 0], [1, 0], [1, 1], [0.2, 1], [0.2, 0.3], [0.7, 0.3], [0.7, 0.7], [0.45, 0.7]].flatMap(([x, y], i, a) => {
  if (!i) return [{x: ox + x * s, y: oy + y * s}];
  const [px, py] = a[i - 1];
  return Array.from({length: 6}, (_, k) => ({x: ox + (px + ((x - px) * (k + 1)) / 6) * s, y: oy + (py + ((y - py) * (k + 1)) / 6) * s}));
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  setPersonalGlyphs([]);
});

describe('V2 mẫu nét riêng', () => {
  it('sửa chữ một lần → lần sau bộ đọc ưu tiên mẫu của chính giáo viên', () => {
    const before = classify([spiral()])[0].ch;
    expect(before).not.toBe('z');
    const n = learnFromCorrection([{ch: before, strokes: [spiral()]}], 'z');
    expect(n).toBe(1);
    expect(classify([spiral(5, 3, 64)])[0].ch).toBe('z'); // nét viết lại hơi khác vẫn nhận ra
    expect(personalStats().glyphs).toBe(1);
  });
  it('chỉ học khi khớp từng vị trí; ký hiệu đọc đúng không học; mẫu lưu theo từng giáo viên', () => {
    const syms = [{ch: 'M', strokes: [spiral()]}, {ch: '1', strokes: [spiral()]}];
    expect(learnFromCorrection(syms, 'M')).toBe(0); // thiếu ký tự: không đoán
    expect(learnFromCorrection(syms, 'M /')).toBe(1); // khoảng trắng bỏ qua; 'M' đúng nên chỉ học '/'
    expect(learnFromCorrection(syms, 'M1')).toBe(0);
    localStorage.setItem('board_access', JSON.stringify({token: 't', expiresAt: Date.now() / 1000 + 99, teacher: {id: 'gv2', display_name: 'B'}}));
    expect(syncPersonalGlyphs()).toBe(0); // giáo viên khác mở bảng: không dùng mẫu của người trước
  });
  it('dòng phẳng trả nét của từng ký hiệu để học', () => {
    const r = recognizeInk([{points: spiral()}, {points: spiral(90)}]);
    expect(r.lines[0].symbols?.length).toBe(2);
    expect(r.lines[0].symbols?.[0].strokes.length).toBe(1);
  });
  it('quên hết', () => {
    learnFromCorrection([{ch: 'x', strokes: [spiral()]}], 'z');
    rememberRoute('con lắc', 'X');
    forgetPersonal();
    expect(personalStats()).toEqual({glyphs: 0, routes: 0});
  });
});

describe('V4 nhớ lựa chọn mô hình', () => {
  it('khóa câu bỏ dấu, bỏ LaTeX; nhớ và đọc lại', () => {
    expect(routeKey('Con lắc  \\text{đơn}')).toBe('con lac don');
    rememberRoute('con lắc đơn', 'PHYS_X');
    expect(preferredRoute('Con Lắc Đơn')).toBe('PHYS_X');
    expect(preferredRoute('con lắc lò xo')).toBeNull();
  });
  it('gợi ý mô hình gần với câu đã viết', () => {
    const r = rankModels('giới hạn sinh thái');
    expect(r[0]?.id).toBe('BIO_ECOLOGICAL_LIMITS');
  });
  it('trên bảng: chọn lại mô hình → mở mô hình đó; lần sau cùng câu mở thẳng', async () => {
    __quality.reset();
    __quality.setSender(async () => {});
    const t = (id: string, text: string): Stroke => ({id: `text-${id}`, points: [{x: 100, y: 100}], color: '#111', width: 0, typeset: {latex: `\\text{${text}}`, text, size: 30, w: 400, h: 45}});
    const s1 = t('a', 'giới hạn sinh thái');
    const {unmount} = render(<SmartboardCanvas initialStrokes={[s1]} initialSelectedStrokes={[s1]} />);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('top-toolbar-btn-visualize'));
    });
    fireEvent.click(await screen.findByTestId('route-pick-open'));
    fireEvent.change(screen.getByTestId('route-pick-search'), {target: {value: 'quang hợp'}});
    const item = (await screen.findAllByTestId('route-pick-item'))[0];
    const chosen = item.getAttribute('data-id')!;
    await act(async () => {
      fireEvent.click(item);
    });
    expect(preferredRoute('giới hạn sinh thái')).toBe(chosen);
    const ev = __quality.queue().find((e) => e.kind === 'route' && e.meta?.via === 'repick');
    expect(ev?.ok).toBe(false);
    unmount();
    __quality.reset();
    __quality.setSender(async () => {});
    const s2 = t('b', 'giới hạn sinh thái');
    render(<SmartboardCanvas initialStrokes={[s2]} initialSelectedStrokes={[s2]} />);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('top-toolbar-btn-visualize'));
    });
    const r = __quality.queue().find((e) => e.kind === 'route');
    expect(r?.meta).toMatchObject({via: 'personal', tpl: chosen});
    __quality.reset();
  });
});
