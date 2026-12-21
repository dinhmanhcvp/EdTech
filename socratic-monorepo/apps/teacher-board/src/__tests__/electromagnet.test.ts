// Nam châm điện + lõi sắt (bàn tay trên bảng phấn kéo lõi)
import {describe, expect, it} from 'vitest';
import {electromagnet} from '../utils/presets/lyScene2';
import {matchPresetId} from '../utils/presets';

describe('Nam châm điện', () => {
  it('B₀ = μ₀NI/ℓ; lõi vào hết thì tăng mạnh; tắt dòng thì 0', () => {
    const out = electromagnet(500, 2, -18);
    expect(out.B0 * 1000).toBeCloseTo(12.57, 1);
    expect(out.B).toBeCloseTo(out.B0, 6);
    const half = electromagnet(500, 2, 5).B;
    const full = electromagnet(500, 2, 0).B;
    expect(half).toBeGreaterThan(out.B * 10);
    expect(full).toBeGreaterThan(half);
    expect(full).toBeLessThanOrEqual(1.6);
    expect(electromagnet(500, 0, 0).B).toBe(0);
  });
  it('lực hút: có khi lõi lệch, mất khi lõi ở tâm hay ở xa', () => {
    expect(electromagnet(500, 2, 5).pull).toBe(1);
    expect(electromagnet(500, 2, 0).pull).toBe(0);
    expect(electromagnet(500, 2, -18).pull).toBe(0);
  });
  it('gõ "nam châm điện" ra đúng mô hình', () => {
    expect(matchPresetId('nam châm điện')).toBe('PHYS_ELECTROMAGNET');
  });
});

describe('Nam châm điện: đổi chiều dòng', () => {
  it('I âm cho cùng độ lớn B và vẫn hút lõi', () => {
    expect(electromagnet(500, -2, 5).B).toBeCloseTo(electromagnet(500, 2, 5).B, 9);
    expect(electromagnet(500, -2, 5).pull).toBe(1);
  });
});
