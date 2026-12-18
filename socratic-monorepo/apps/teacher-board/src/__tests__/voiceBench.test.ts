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

import {benchTokens, editDistance, GENERAL_SENTENCES, wordScore} from '../utils/voice/benchScore';
import {benchReport, benchSummary, type BenchRow} from '../utils/voice/benchReport';

describe('tỉ lệ lỗi từ của trang đo (đo nhận giọng trên điện thoại)', () => {
  it('cùng nghĩa khác cách viết là đúng: số đọc/số viết, đơn vị đọc dài/viết tắt, dấu câu, hoa thường, gạch nối', () => {
    expect(wordScore('Đòn bẩy có cánh tay đòn 50 cm và 80 cm', 'đòn bẩy có cánh tay đòn năm mươi xăng ti mét và tám mươi cm').wer).toBe(0);
    expect(wordScore('Con lắc lò xo có độ cứng một trăm niu tơn trên mét', 'con lắc lò xo có độ cứng 100 N/m').wer).toBe(0);
    expect(wordScore('Vật 2,5 kg', 'vật hai phẩy năm ki-lô-gam').wer).toBe(0);
    expect(wordScore('Tính đạo hàm của hàm số y bằng sin hai x', 'Tính đạo hàm của hàm số y bằng sin 2x.').wer).toBe(0);
  });

  it('từ thường không bị đọc nhầm thành số khi so (tam giác ≠ tám, đòn bẩy ≠ bảy, hội tụ ≠ tư)', () => {
    expect(benchTokens('Cho tam giác ABC')).toEqual(['cho', 'tam', 'giác', 'abc']);
    expect(benchTokens('đòn bẩy, thấu kính hội tụ')).toEqual(['đòn', 'bẩy', 'thấu', 'kính', 'hội', 'tụ']);
    expect(wordScore('cho tam giác ABC', 'cho tám giác ABC').wer).toBeGreaterThan(0);
  });

  it('lỗi dấu thanh tách riêng: nghe đúng từ nhưng mất dấu thì "bỏ dấu" = 0', () => {
    const s = wordScore('Tính đạo hàm của hàm số', 'tinh dao ham cua ham so');
    expect(s.werNoTone).toBe(0);
    expect(s.wer).toBe(1);
  });

  it('nghe thiếu / sai / thừa từ được đếm đúng', () => {
    expect(editDistance(['a', 'b', 'c'], ['a', 'x', 'c', 'd'])).toBe(2);
    const s = wordScore('Tính độ dài cạnh BC', 'tính độ dài');
    expect(s.refWords).toBe(5);
    expect(s.wer).toBeCloseTo(2 / 5, 9);
  });

  it('bộ câu trên lớp: câu nào cũng chấm được và đọc đúng thì lỗi 0', () => {
    for (const s of GENERAL_SENTENCES) {
      expect(benchTokens(s.text).length).toBeGreaterThan(5);
      expect(wordScore(s.text, s.text).wer).toBe(0);
    }
  });

  it('tổng hợp theo số từ và bản chữ để gửi', () => {
    const rows: BenchRow[] = [
      {which: 'chrome', set: 'general', i: 0, heard: 'vẽ đồ thị', wer: 0.5, werNoTone: 0.25, words: 10, numbersOk: null, detail: '', firstMs: 700, totalMs: 4000},
      {which: 'chrome', set: 'lever', i: 0, heard: 'đòn bẩy', wer: 0, werNoTone: 0, words: 30, numbersOk: true, detail: '', firstMs: 900, totalMs: 5000},
    ];
    const s = benchSummary(rows, 'chrome');
    expect(s.wer).toBeCloseTo(5 / 40, 9);
    expect(s.numbers).toEqual({ok: 1, n: 1});
    expect(benchSummary(rows, 'server').n).toBe(0);
    const t = benchReport(rows, {ua: 'Android · Chrome', server: 'chưa bật'});
    expect(t).toContain('Thiết bị: Android · Chrome');
    expect(t).toContain('[Trình duyệt] 2 câu · lỗi từ 13% (bỏ dấu 6%) · đúng số 1/1');
    expect(t).toContain('nghe: vẽ đồ thị');
  });
});
