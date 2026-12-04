import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GradeMarks } from '../components/canvas/GradeOverlay';
import { lineBox, type GradeResult } from '../utils/gradeUi';
import type { ConvertResult } from '../utils/inkConvert';

// B11: bộ đọc cục bộ (AI tắt) vẫn phải có dấu đúng/sai trên từng dòng; nhãn lỗi không nằm dưới thẻ khoanh / nút AI bên phải
const local: ConvertResult = {
  engine: 'local',
  confidence: 0.9,
  ms: 0,
  lines: [
    { text: '2x+1=3', latex: '2x+1=3', confidence: 1, alternatives: [], bbox: { x0: 120, y0: 100, x1: 390, y1: 140 } },
    { text: '2x=4', latex: '2x=4', confidence: 1, alternatives: [], bbox: { x0: 120, y0: 190, x1: 300, y1: 230 } },
    { text: 'x=2', latex: 'x=2', confidence: 1, alternatives: [], bbox: { x0: 120, y0: 280, x1: 240, y1: 320 } },
  ],
};
const result: GradeResult = {
  status: 'OFFLINE',
  subject: '',
  final_correct: false,
  summary: '',
  first_error: 1,
  steps: [
    { index: 0, latex: '2x+1=3', status: 'unchecked', kind: 'other', title: '', explain: '', fix: '', corrected: '', source: 'none' },
    { index: 1, latex: '2x=4', status: 'error', kind: 'transform', title: '', explain: '', fix: '', corrected: '', source: 'machine' },
    { index: 2, latex: 'x=2', status: 'carry', kind: 'other', title: '', explain: '', fix: '', corrected: '', source: 'machine' },
  ],
} as GradeResult;

describe('B11 chấm bài: dấu trên bài làm', () => {
  it('dòng của bộ đọc cục bộ dùng đúng vùng nét thật', () => {
    const bb = { x0: 110, y0: 90, x1: 400, y1: 330 };
    expect(lineBox(bb, local, 1)).toEqual({ x0: 110, x1: 400, y0: 186, y1: 234 });
  });

  it('nhãn lỗi đặt bên trái khi còn chỗ, bên phải khi bài sát mép', () => {
    const bb = { x0: 150, y0: 90, x1: 400, y1: 330 };
    const { unmount } = render(<GradeMarks result={result} boxes={local.lines.map((_, i) => lineBox(bb, local, i))} onOpen={() => undefined} />);
    expect(screen.getByTestId('grade-arrow-first').getAttribute('data-side')).toBe('left');
    expect(screen.getByTestId('grade-arrow-first').textContent).toContain('Sai ở bước 2');
    expect(screen.getByTestId('grade-arrow-2').textContent).toContain('Hệ quả');
    unmount();
    const edge = { x0: 20, y0: 90, x1: 400, y1: 330 };
    render(<GradeMarks result={result} boxes={local.lines.map((_, i) => lineBox(edge, local, i))} onOpen={() => undefined} />);
    expect(screen.getByTestId('grade-arrow-first').getAttribute('data-side')).toBe('right');
  });
});
