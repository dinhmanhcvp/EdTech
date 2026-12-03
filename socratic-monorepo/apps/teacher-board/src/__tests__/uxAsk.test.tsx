import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { buildBoardContext, suggestQuestions, summarizeContext } from '../utils/boardContext';
import { MathText } from '../components/ui/MathText';
import type { Stroke } from '../utils/lassoGeometry';

const text = (id: string, t: string): Stroke => ({ id, color: '#111', width: 3, points: [{ x: 100, y: 100 }], typeset: { latex: `\\text{${t}}`, text: t, size: 24, w: 400, h: 30 } });
const formula = (id: string, latex: string): Stroke => ({ id, color: '#111', width: 3, points: [{ x: 100, y: 300 }], typeset: { latex, text: latex, size: 24, w: 100, h: 30 } });

describe('B12 hỏi đáp: ngữ cảnh và gợi ý bám đề', () => {
  it('chữ gõ là đề (plain), gợi ý lấy đúng yêu cầu "Tính…" của đề, không hỏi thiết diện cho hình phẳng', () => {
    const ctx = buildBoardContext({ strokes: [text('text-1', 'Cho tam giác ABC vuông tại A, AB = 6 cm, AC = 8 cm. Tính BC và diện tích tam giác ABC.')] });
    expect(ctx.items[0]).toMatchObject({ kind: 'formula', plain: true });
    expect(summarizeContext(ctx)[0].startsWith('¶ ')).toBe(true);
    const qs = suggestQuestions(ctx);
    expect(qs[0]).toBe('Tính BC và diện tích tam giác ABC?');
    expect(qs.join(' ')).not.toMatch(/thiết diện|ý nghĩa của Cho/);
  });

  it('công thức y = … gợi ý giao điểm với trục; phương trình gợi ý giải', () => {
    expect(suggestQuestions(buildBoardContext({ strokes: [formula('f', 'y=2x+1')] }))[0]).toMatch(/cắt hai trục/);
    expect(suggestQuestions(buildBoardContext({ strokes: [formula('g', 'x^2-5x+6=0')] }))[0]).toMatch(/^Giải phương trình/);
  });

  it('MathText không cắt chữ Việt thành công thức ("diện tích = 24", "½·6·8 = 24")', () => {
    const { container } = render(<MathText text="diện tích = 24 cm². Diện tích = ½·6·8 = 24 cm²." />);
    expect(container.textContent).toContain('diện tích = 24');
    expect(container.textContent).toContain('½·6·8 = 24');
  });
});
