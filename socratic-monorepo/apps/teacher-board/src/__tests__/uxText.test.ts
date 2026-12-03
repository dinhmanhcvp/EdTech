import {describe, it, expect} from 'vitest';
import {typedToLatex} from '../utils/typedMath';

/** UX chèn chữ (B05): câu lẫn công thức hiện như giáo viên viết tay. */
describe('chèn chữ: câu lẫn công thức', () => {
  it('nhãn tiếng Việt + dấu hai chấm, chỉ số dưới v0, đơn vị chữ đứng, không có xuống dòng lạc', () => {
    const t = typedToLatex('Ghi nhớ: v = v0 + at (m/s)');
    expect(t).toContain('\\text{nhớ:}');
    expect(t).toContain('v_{0}');
    expect(t).toContain('\\text{(m/s)}');
    expect(t).not.toContain('\\\\\\\\');
    expect(typedToLatex('thấu kính hội tụ f = 100')).not.toContain('\\\\\\\\');
  });
  it('phương trình hóa học không bị đổi chỉ số kiểu vật lí, mũ vẫn là mũ', () => {
    expect(typedToLatex('Fe + O2 -> Fe2O3')).toContain('O_{2}');
    expect(typedToLatex('x^2 - 5x + 6 = 0')).toContain('x^{2}');
  });
});
