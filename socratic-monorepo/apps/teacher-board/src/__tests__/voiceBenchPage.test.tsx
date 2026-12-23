import React from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import VoiceBenchPage from '../app/voice-bench/page';
import {GENERAL_SENTENCES} from '../utils/voice/benchScore';
import {resetSttStatusCache} from '../utils/voice/stt/serverProvider';

/** Trang đo trên điện thoại: đọc câu → ngừng nói / bấm Xong → chấm, KHÔNG vứt chữ vừa nói, tự sang câu sau, lưu trên máy, chép được. */
const res = (t: string, isFinal: boolean) => Object.assign([{transcript: t}], {isFinal});
let inst: any[] = [];
beforeEach(() => {
  inst = [];
  localStorage.clear();
  resetSttStatusCache();
  (window as any).webkitSpeechRecognition = class {
    abort = vi.fn();
    start = vi.fn();
    stop = vi.fn(() => queueMicrotask(() => this.onend?.()));
    onend: any;
    onresult: any;
    constructor() {
      inst.push(this);
    }
  };
});
afterEach(() => {
  cleanup();
  delete (window as any).webkitSpeechRecognition;
  vi.useRealTimers();
});

describe('/voice-bench', () => {
  it('đọc câu 1, ngừng nói 2,5 giây: chốt bằng stop() (không abort), chấm lỗi từ, sang câu 2, lưu trên máy', async () => {
    vi.useFakeTimers();
    render(<VoiceBenchPage />);
    expect(screen.getByTestId('bench-sentence').textContent).toBe(GENERAL_SENTENCES[0].text);
    fireEvent.click(screen.getByTestId('bench-start'));
    act(() => inst[0].onresult({resultIndex: 0, results: [res('vẽ đồ thị hàm số y bằng x bình phương trừ 4x cộng 3', false)]}));
    expect(screen.getByTestId('bench-live').textContent).toContain('vẽ đồ thị');
    await act(async () => void (await vi.advanceTimersByTimeAsync(2600)));
    expect(inst[0].stop).toHaveBeenCalled();
    expect(inst[0].abort).not.toHaveBeenCalled();
    expect(screen.getByTestId('bench-rows').textContent).toContain('Câu 1: lỗi từ 0%');
    expect(screen.getByTestId('bench-sentence').textContent).toBe(GENERAL_SENTENCES[1].text);
    expect(screen.getByTestId('bench-live').textContent).toBe('');
    expect(JSON.parse(localStorage.getItem('voice_bench_rows')!)).toHaveLength(1);
    expect(screen.getByTestId('bench-report').textContent).toContain('[Trình duyệt] 1 câu · lỗi từ 0%');
  });

  it('bấm Xong giữa chừng: dùng chữ đã nghe (chữ tạm), chấm thiếu từ', async () => {
    render(<VoiceBenchPage />);
    fireEvent.click(screen.getByTestId('bench-start'));
    act(() => inst[0].onresult({resultIndex: 0, results: [res('vẽ đồ thị hàm số', false)]}));
    await act(async () => {
      fireEvent.click(screen.getByTestId('bench-finish'));
      await Promise.resolve();
    });
    const txt = screen.getByTestId('bench-rows').textContent!;
    expect(txt).toContain('nghe được: vẽ đồ thị hàm số');
    expect(txt).toMatch(/Câu 1: lỗi từ (6[0-9]|7[0-9])%/);
  });

  it('kết quả cũ còn sau khi tải lại trang; máy chủ chưa bật thì nút AI Engine bị khóa', async () => {
    localStorage.setItem('voice_bench_rows', JSON.stringify([{which: 'chrome', set: 'general', i: 0, heard: 'x', wer: 1, werNoTone: 1, words: 15, numbersOk: null, detail: '', firstMs: 1, totalMs: 2}]));
    render(<VoiceBenchPage />);
    await act(async () => void (await Promise.resolve()));
    expect(screen.getByTestId('bench-rows').textContent).toContain('Câu 1: lỗi từ 100%');
    expect((screen.getByTestId('bench-provider-server') as HTMLButtonElement).disabled).toBe(true);
  });
});
