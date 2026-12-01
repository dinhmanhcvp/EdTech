import React from 'react';
import {describe, it, expect, afterEach} from 'vitest';
import {render, cleanup} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';

afterEach(cleanup);

/**
 * Công thức của các mô phỏng Vật lí lõi có chữ sin/cos (a = g(sin α − μ cos α), θ̈ + (g/L) sin θ = 0, u = U₀cos(ωt + φ))
 * từng bị coi là "hàm lượng giác" nên thanh trượt bị thay bằng Biên độ / Tần số góc / Pha — kéo không làm hình đổi.
 * Thanh trượt phải là đúng các đại lượng của hiện tượng.
 */
const CASES: [string, string, string[]][] = [
  ['mặt phẳng nghiêng có ma sát', 'PHYS_INCLINED', ['Góc nghiêng', 'Hệ số ma sát']],
  ['con lắc đơn', 'PHYS_PENDULUM', ['Chiều dài dây', 'Trọng trường']],
  ['mạch RLC cộng hưởng', 'PHYS_RLC_PHASOR', ['Điện trở', 'Độ tự cảm', 'Điện dung']],
  ['giao thoa sóng hai nguồn', 'PHYS_RIPPLE_TANK', ['Bước sóng', 'Khoảng cách 2 nguồn']],
];

describe('thanh trượt của mô phỏng Vật lí lõi là đại lượng của chính hiện tượng', () => {
  for (const [input, id, labels] of CASES) {
    it(`${id}: ${labels.join(', ')}`, () => {
      const bp = matchInstantStemBlueprint(input)!;
      expect(bp.templateId).toBe(id);
      const {container} = render(<SimulationWidget blueprint={bp} />);
      const text = container.textContent ?? '';
      for (const l of labels) expect(text, `thiếu thanh trượt "${l}"`).toContain(l);
      expect(text, 'không còn thanh "Biên độ (A)" lạc chỗ').not.toContain('Biên độ (A)');
      expect(container.querySelectorAll('input[type=range]').length).toBeGreaterThanOrEqual(bp.parameters.length);
    });
  }

  it('hàm lượng giác của môn Toán vẫn có Biên độ / Tần số góc', () => {
    const bp = matchInstantStemBlueprint('y = 2sin(3x)')!;
    expect(bp.engine).toBe('MATH');
    const {container} = render(<SimulationWidget blueprint={bp} />);
    expect(container.textContent).toContain('Biên độ');
  });
});
