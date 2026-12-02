import React from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const hubFetch = vi.hoisted(() => vi.fn());
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hubFetch}));
vi.mock('next/navigation', () => ({usePathname: () => '/grading'}));

import {_resetPilot, flush, startTask, track} from '../lib/pilot';
import {FeedbackButton} from '../components/FeedbackButton';

beforeEach(() => {
  vi.clearAllMocks();
  _resetPilot();
  hubFetch.mockResolvedValue({ok: true});
});
afterEach(() => _resetPilot());

describe('đo thời gian việc', () => {
  it('mỗi lần đo chỉ ghi một lần, gửi theo lô, lỗi mạng không làm hỏng việc chính', async () => {
    const end = startTask('grade_one');
    end(true, {lines: 3});
    end(true);
    track('pair_board', 1234.6);
    await flush();
    expect(hubFetch).toHaveBeenCalledTimes(1);
    const body = hubFetch.mock.calls[0][2];
    expect(body.events.map((e: {task: string}) => e.task)).toEqual(['grade_one', 'pair_board']);
    expect(body.events[1].ms).toBe(1235);
    hubFetch.mockRejectedValueOnce(new Error('mạng'));
    track('review_one', 10);
    await expect(flush()).resolves.toBeUndefined();
  });

  it('nút góp ý gửi số sao, nội dung và trang đang mở', async () => {
    render(<FeedbackButton />);
    fireEvent.click(screen.getByTestId('feedback-open'));
    expect(screen.getByTestId('feedback-send')).toBeDisabled();
    fireEvent.click(screen.getByTestId('feedback-star-2'));
    fireEvent.change(screen.getByTestId('feedback-text'), {target: {value: 'Phải chọn câu mỗi lần chụp'}});
    fireEvent.click(screen.getByTestId('feedback-send'));
    await waitFor(() => expect(hubFetch).toHaveBeenCalledWith('POST', '/pilot/feedback', {page: '/grading', rating: 2, text: 'Phải chọn câu mỗi lần chụp'}));
    expect(await screen.findByText(/Cảm ơn/)).toBeInTheDocument();
  });
});
