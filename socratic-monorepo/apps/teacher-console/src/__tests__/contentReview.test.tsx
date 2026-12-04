import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const reviewItem = vi.fn();
const libraryReviews = vi.fn();
vi.mock('../lib/hub', async (orig) => {
  const real = await orig<typeof import('../lib/hub')>();
  return {...real, hub: {...real.hub, reviewItem: (...a: unknown[]) => reviewItem(...a), libraryReviews: (...a: unknown[]) => libraryReviews(...a)}};
});

import {ReviewControl, ReviewReports} from '../components/ContentReview';
import {pickMatrix} from '../lib/bank';
import type {BankQuestion} from '../lib/hub';

beforeEach(() => {
  reviewItem.mockReset();
  libraryReviews.mockReset();
});

describe('Giáo viên duyệt nội dung kho', () => {
  it('xác nhận đúng, bấm lại để rút; báo sai bắt buộc ghi chú', async () => {
    reviewItem.mockResolvedValueOnce({ok: 1, error: 0, mine: 'ok', flagged: false}).mockResolvedValueOnce({ok: 0, error: 0, mine: null, flagged: false})
      .mockResolvedValueOnce({ok: 0, error: 1, mine: 'error', flagged: false});
    const onChange = vi.fn();
    render(<ReviewControl itemId="phys10-nem-ngang-q1" review={{ok: 0, error: 0, mine: null, flagged: false}} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('review-ok'));
    await waitFor(() => expect(screen.getByTestId('review-ok')).toHaveAttribute('aria-pressed', 'true'));
    expect(reviewItem).toHaveBeenLastCalledWith('phys10-nem-ngang-q1', 'ok', '');
    expect(screen.getByTestId('review-ok-count')).toHaveTextContent('1 GV đã kiểm');
    fireEvent.click(screen.getByTestId('review-ok'));
    await waitFor(() => expect(reviewItem).toHaveBeenLastCalledWith('phys10-nem-ngang-q1', null, ''));
    fireEvent.click(screen.getByTestId('review-report'));
    expect(screen.getByTestId('review-send')).toBeDisabled();
    fireEvent.change(screen.getByTestId('review-note'), {target: {value: 'Ý c phải là Sai'}});
    fireEvent.click(screen.getByTestId('review-send'));
    await waitFor(() => expect(reviewItem).toHaveBeenLastCalledWith('phys10-nem-ngang-q1', 'error', 'Ý c phải là Sai'));
    expect(onChange).toHaveBeenLastCalledWith({ok: 0, error: 1, mine: 'error', flagged: false});
  });

  it('câu bị nhiều giáo viên báo sai hiện cảnh báo và không được bốc đề tự động', () => {
    render(<ReviewControl itemId="x" review={{ok: 0, error: 2, mine: null, flagged: true}} />);
    expect(screen.getByTestId('review-flagged')).toHaveTextContent('2 GV báo sai');
    const q = (id: string, flagged: boolean): BankQuestion => ({id, type: 'short', text: id, level: 'th', review: {ok: 0, error: flagged ? 2 : 0, mine: null, flagged}});
    const {picked, short} = pickMatrix([q('a', true), q('b', false)], {nb: 0, th: 2, vd: 0}, 1);
    expect(picked.map((x) => x.id)).toEqual(['b']);
    expect(short).toEqual({th: 1});
  });

  it('danh sách báo sai cho tổ bộ môn: tiến độ duyệt và ghi chú', async () => {
    libraryReviews.mockResolvedValue({flagAfter: 2, coverage: {questions: 184, checked: 10, flagged: 1, mine: 3},
      reports: [{id: 'q1', kind: 'question', lessonId: 'l', lessonTitle: 'Ném ngang', bookId: 'phys10', text: 'Câu ném ngang', ok: 0, error: 2, notes: ['Sai đơn vị'], lastAt: 1, flagged: true, fixed: false}]});
    const onOpen = vi.fn();
    render(<ReviewReports onOpen={onOpen} />);
    await waitFor(() => expect(screen.getByTestId('review-reports')).toHaveTextContent('10/184 câu'));
    expect(screen.getByTestId('review-report-item')).toHaveTextContent('Sai đơn vị');
    fireEvent.click(screen.getByText('Mở bài'));
    expect(onOpen).toHaveBeenCalledWith('phys10', 'l');
  });
});
