import React from 'react';
import {afterEach, expect, it} from 'vitest';
import {cleanup, render, screen} from '@testing-library/react';
import {MathText} from '../components/ui/MathText';

afterEach(cleanup);
const math = (text: string) => {
  render(<MathText text={text} />);
  const got = screen.queryAllByTestId('formula-block').map((e) => e.textContent);
  cleanup();
  return got;
};

it('công thức trong câu chữ: dựng trọn hoặc để nguyên, không cắt nửa chừng', () => {
  expect(math('Lấy g = 10 mét trên giây')).toEqual(['g = 10']);
  expect(math('Parabol $y = ax^2$ mở lên')).toEqual(['$y = ax^2$']);
  for (const s of ['Parabol y = ax² + bx + c với a khác 0', 'p = mật độ', 'diện tích = 24', 'F = 2 × 3 niutơn', 'x² = 5x', 'E = 5 − 2']) expect(math(s), s).toEqual([]);
});
