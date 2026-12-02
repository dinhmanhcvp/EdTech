import React from 'react';
import {describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen} from '@testing-library/react';

import {RubricCheck, rubricScore} from '../components/RubricCheck';
import {parseRubric} from '../components/ResourceEditor';
import {suggestScore} from '../lib/bank';

const RUB = [{step: 'Viết t = √(2h/g)', points: 0.25}, {step: 'Tính t = 2 s', points: 0.25}, {step: 'Tính L = 30 m', points: 0.5}];

describe('Biểu điểm', () => {
  it('nhập biểu điểm dạng "ý | điểm", dấu phẩy thập phân, bỏ dòng hỏng', () => {
    expect(parseRubric('Viết công thức | 0,25\nTính đúng | 0.75\nthiếu điểm\nâm | -1')).toEqual([{step: 'Viết công thức', points: 0.25}, {step: 'Tính đúng', points: 0.75}]);
  });

  it('AI đánh dấu sẵn, giáo viên sửa; duyệt đúng tổng ý đạt trên thang của câu', () => {
    const onReview = vi.fn();
    const grade = {status: 'GRADED' as const, steps: [{index: 0, latex: 'x', status: 'ok' as const}], rubric: RUB.map((r, i) => ({...r, met: i < 2, note: i === 2 ? 'nhân sai' : ''})), rubric_score: 0.5};
    render(<RubricCheck rubric={RUB} grade={grade} onReview={onReview} />);
    expect(screen.getByTestId('rubric-review')).toHaveTextContent('0,5/1 đ');
    expect(screen.getByText('AI: nhân sai')).toBeInTheDocument();
    fireEvent.click(screen.getAllByTestId('rubric-item')[1]); // giáo viên bỏ ý 2
    fireEvent.click(screen.getByTestId('rubric-review'));
    expect(onReview).toHaveBeenCalledWith(0.25);
    expect(rubricScore(RUB, [true, true, true])).toBe(1);
    expect(suggestScore(grade)).toBe(0.5);
  });
});
