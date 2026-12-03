import React from 'react';
import {describe, expect, it, vi} from 'vitest';
import {fireEvent, render, screen, act} from '@testing-library/react';
import {SimilarProblemsPanel} from '../components/canvas/SimilarProblemsPanel';
import {problemStrokes, wrapStatement} from '../utils/boardProblem';
import {parseClaim, claimError} from '../utils/geoClaims';

describe('B24 sinh đề + giải hình', () => {
  it('đề chữ lẫn công thức → dòng KaTeX giữ khoảng trắng quanh công thức, tự xuống dòng', () => {
    const lines = wrapStatement('Tìm $a, b$ để $y = ax + b$ đi qua $A(1; 4)$ và $B(3; 8)$.', 30, 600);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines[0]).toContain('\\text{Tìm}\\ a, b\\ \\text{để}');
    expect(lines.join(' ')).not.toContain('$');
    const {strokes} = problemStrokes('Giải $x^2 = 4$.', '$\\textbf{Câu 1.}$', 60, 90);
    expect(strokes[0].typeset?.latex.startsWith('\\textbf{Câu 1.}')).toBe(true);
    expect(strokes[0].id.startsWith('tex-')).toBe(true);
  });

  it('nút Lên bảng / Đưa cả đề lên bảng gọi onPlace với số câu đúng', async () => {
    const onPlace = vi.fn();
    const problems = [1, 2].map((i) => ({statement: `Đề ${i}`, steps: [], answer_text: '$x = 2$', status: 'verified' as const, computed: null}));
    const askFn = vi.fn(async () => ({problems, dropped: 0, source: 'gemini' as const})) as any;
    render(<SimilarProblemsPanel getSource={() => 'Giải x^2 = 4'} askFn={askFn} onPlace={onPlace} />);
    fireEvent.click(screen.getByTestId('similar-open'));
    await act(async () => fireEvent.click(screen.getByTestId('similar-generate')));
    fireEvent.click(screen.getAllByTestId('similar-place')[1]);
    expect(onPlace).toHaveBeenCalledWith([problems[1]], 2);
    fireEvent.click(screen.getByTestId('similar-open'));
    await act(async () => fireEvent.click(screen.getByTestId('similar-generate')));
    fireEvent.click(screen.getByTestId('similar-place-all'));
    expect(onPlace).toHaveBeenLastCalledWith(problems, 1);
  });

  it('không có AI: chỉ chỗ dán khóa', async () => {
    const askFn = vi.fn(async () => ({problems: [], dropped: 0, source: 'offline' as const, note: 'Chưa gọi được mô hình AI.'})) as any;
    render(<SimilarProblemsPanel getSource={() => 'Giải x^2 = 4'} askFn={askFn} />);
    fireEvent.click(screen.getByTestId('similar-open'));
    await act(async () => fireEvent.click(screen.getByTestId('similar-generate')));
    expect(screen.getByTestId('similar-error').textContent).toContain('Cần khóa Gemini');
  });

  it('mệnh đề hai tam giác bằng nhau; "CM" trong tên điểm không bị coi là "chứng minh"', () => {
    expect(parseClaim('Tam giác ABM bằng tam giác ACM')).toEqual({k: 'cong', a: ['A', 'B', 'M'], b: ['A', 'C', 'M']});
    expect(parseClaim('ΔABM = ΔACM')?.k).toBe('cong');
    expect(parseClaim('hai tam giác ABM và ACM bằng nhau')?.k).toBe('cong');
    expect(parseClaim('CM ⊥ AB')).toEqual({k: 'perp', a: ['C', 'M'], b: ['A', 'B']});
    expect(parseClaim('CMR: AB = AC')?.k).toBe('eq');
    const p = {A: [0, 3], B: [-2, 0], C: [2, 0], M: [0, 0]};
    expect(claimError(p, parseClaim('ΔABM = ΔACM')!)).toBeLessThan(1e-9);
    expect(claimError(p, parseClaim('ΔABM = ΔAMC')!)).toBeGreaterThan(0.1); // sai thứ tự đỉnh tương ứng
  });
});
