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

import {layoutTypeset} from '../utils/inkConvert';
describe('B10: các dòng chuyển cùng lúc cùng cỡ chữ', () => {
  it('dòng có chữ đuôi dài không to hơn dòng khác', () => {
    const src = [{id: 'a', color: '#000', width: 3, points: [{x: 0, y: 0}, {x: 300, y: 260}]}];
    const P = layoutTypeset([
      {latex: 'y=x+1', text: 'y=x+1', bbox: {x0: 0, y0: 0, x1: 300, y1: 110}} as any,
      {latex: 'x+2=1', text: 'x+2=1', bbox: {x0: 0, y0: 200, x1: 300, y1: 260}} as any,
    ], src as any, 'replace');
    expect(P[0].meta.size).toBe(P[1].meta.size);
  });
});
