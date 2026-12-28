/** Mô hình đang chạy: khung lí thuyết không được quét lại cả mô hình ở từng khung hình (từng làm mỗi khung chậm từ 2 lên 15 ms). */
import React from 'react';
import {render, screen} from '@testing-library/react';
import {expect, it} from 'vitest';
import {TheoryPanel, useTheory} from '../engines/families/TheoryPanel';
import {useLiveModel} from '../utils/liveModel';

let read = 0;
const Model: React.FC<{v: number; mode: string}> = ({v, mode}) => {
  useLiveModel(() => (read++, {id: 'x', title: 'x', why: `Vì ${mode}`}));
  return <TheoryPanel state={useTheory('x')} ctx={{p: {v}, s: {mode}, t: v}} />;
};

it('đổi số thì không đọc lại, đổi chế độ thì lí thuyết đổi theo', () => {
  const r = render(<Model v={0} mode="nén" />);
  const before = read;
  for (let v = 1; v < 30; v++) r.rerender(<Model v={v} mode="nén" />);
  expect(read).toBe(before);
  r.rerender(<Model v={30} mode="giãn" />);
  expect(screen.getByTestId('theory-about').textContent).toContain('Vì giãn');
});
