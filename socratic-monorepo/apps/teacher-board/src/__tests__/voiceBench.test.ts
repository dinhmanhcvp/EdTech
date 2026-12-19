import {describe, expect, it} from 'vitest';
import {BENCH_SENTENCES, scoreSpeech} from '../utils/voice/benchScore';

describe('bộ câu so sánh nhận giọng nói', () => {
  it('đọc đúng chữ → hiểu đủ mọi số của cả 20 câu (chặn lỗi của phần hiểu câu, tách khỏi lỗi của nhà cung cấp STT)', () => {
    const bad = BENCH_SENTENCES.map((s, i) => [i + 1, scoreSpeech(s.text, s.expect)] as const).filter(([, r]) => !r.ok);
    expect(bad.map(([i, r]) => `câu ${i}: ${[...r.wrong, ...r.missing.map((k) => k + ' thiếu')].join('; ')}`)).toEqual([]);
  });
  it('chấm sai khi nghe sai số', () => {
    const r = scoreSpeech('đòn bẩy 15 cm và 80 cm vật 10 kg và 50 kg', {d1: 0.5, d2: 0.8, m1: 10, m2: 50});
    expect(r.ok).toBe(false);
    expect(r.wrong[0]).toContain('d1');
  });
});
