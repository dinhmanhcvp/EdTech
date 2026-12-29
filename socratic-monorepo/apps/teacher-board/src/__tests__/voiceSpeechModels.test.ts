import {describe, expect, it} from 'vitest';
import {interpretSpeech} from '../utils/voice/speechModels';
import {toStep} from '../utils/voice/viNumber';

const SAMPLE = 'đòn bẩy có cánh tay đòn là 50 cm và 80cm với hai vật lần lượt là 10kg và 50kg';

describe('giọng nói → đòn bẩy', () => {
  it('câu mẫu: d₁ 0,5 m, d₂ 0,8 m, m₁ 10 kg, m₂ 50 kg', () => {
    const r = interpretSpeech(SAMPLE)!;
    expect(r.templateId).toBe('PHYS_MOMENT_LEVER');
    expect(r.params).toEqual({d1: 0.5, d2: 0.8, m1: 10, m2: 50});
    expect(r.complete).toBe(true);
    expect(r.warnings).toEqual([]);
  });

  it('cùng câu nhưng số đọc bằng chữ và đơn vị đọc dài', () => {
    const r = interpretSpeech('đòn bẩy có cánh tay đòn là năm mươi xen ti mét và tám mươi xen ti mét với hai vật lần lượt là mười ki lô gam và năm mươi ki lô gam')!;
    expect(r.params).toEqual({d1: 0.5, d2: 0.8, m1: 10, m2: 50});
  });

  it('chưa nói tên mô hình thì không dựng (không đoán)', () => {
    expect(interpretSpeech('hai vật 10 kg và 50 kg')).toBeNull();
    expect(interpretSpeech('')).toBeNull();
  });

  it('nói tới đâu hiểu tới đó, mọi điểm cắt đều không lỗi và số đã hiểu không đổi vai về sau', () => {
    const final = interpretSpeech(SAMPLE)!;
    let seen = false;
    for (let i = 1; i <= SAMPLE.length; i++) {
      const r = interpretSpeech(SAMPLE.slice(0, i));
      if (!r) continue;
      seen = true;
      // mỗi số đã gán ở lúc đang nói phải bằng số cuối cùng (không có "gán nhầm rồi sửa")
      for (const [k, v] of Object.entries(r.params)) expect(final.params[k]).toBe(v);
    }
    expect(seen).toBe(true);
  });

  it('từ chỉ bên đổi vai', () => {
    const r = interpretSpeech('đòn bẩy bên phải vật 50 kg cách điểm tựa 80 cm, bên trái vật 10 kg cách điểm tựa 50 cm')!;
    expect(r.params).toEqual({d1: 0.5, d2: 0.8, m1: 10, m2: 50});
  });

  it('vật thứ nhất / thứ hai', () => {
    const r = interpretSpeech('đòn bẩy vật thứ hai nặng 5 kg vật thứ nhất nặng 3 kg')!;
    expect(r.params).toEqual({m1: 3, m2: 5});
    expect(r.complete).toBe(false);
  });

  it('nhiều số hơn chỗ: lấy các số nói sau cùng và báo', () => {
    const r = interpretSpeech('đòn bẩy 1 m 2 m 3 kg 4 kg rồi đổi đề đòn bẩy 30 cm 40 cm 5 kg 6 kg')!;
    expect(r.params).toEqual({d1: 0.3, d2: 0.4, m1: 5, m2: 6});
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it('số vượt thang không bị cắt lặng lẽ', () => {
    const r = interpretSpeech('đòn bẩy cánh tay đòn 50 cm và 9 m, vật 10 kg và 500 kg')!;
    expect(r.params).toEqual({d1: 0.5, m1: 10});
    expect(r.complete).toBe(false);
    expect(r.warnings.join(' ')).toContain('ngoài thang');
  });

  it('số không chia hết bước thanh trượt thì giữ đúng như đã nói, không báo làm tròn', () => {
    const r = interpretSpeech('đòn bẩy vật 10,3 kg và 20 kg')!;
    expect(r.warnings).toEqual([]);
    expect(r.params).toMatchObject({m1: 10.3, m2: 20});
    expect([toStep(2.5, 0.2, 0.2), toStep(128, 10), toStep(3.4, 1), toStep(12.5, 5), toStep(1 / 3, 0.25)]).toEqual([2.5, 128, 3, 15, 0.25]);
  });

  it('gam đổi ra kg, xen kẽ độ dài và khối lượng không lẫn', () => {
    const r = interpretSpeech('đòn bẩy 50 cm 2 kg 80 cm 500 g')!;
    expect(r.params.d1).toBe(0.5);
    expect(r.params.d2).toBe(0.8);
    expect(r.params.m1).toBe(2);
    expect(r.params.m2).toBe(0.5);
  });

  it('thuần hàm: gọi lại cùng chữ ra cùng kết quả', () => {
    expect(interpretSpeech(SAMPLE)).toEqual(interpretSpeech(SAMPLE));
  });
});
