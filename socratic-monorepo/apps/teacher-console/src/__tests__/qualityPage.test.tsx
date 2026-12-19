import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const hubFetch = vi.hoisted(() => vi.fn());
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hubFetch}));
vi.mock('next/link', () => ({default: ({href, children, ...rest}: any) => <a href={href} {...rest}>{children}</a>}));
vi.mock('../components/Shell', () => ({
  Shell: ({children}: {children: React.ReactNode}) => <>{children}</>,
  ErrorNote: ({error}: {error: string | null}) => (error ? <p role="alert">{error}</p> : null),
}));

import Page from '../app/chat-luong/page';

beforeEach(() => {
  vi.clearAllMocks();
  hubFetch.mockResolvedValue({
    days: 30, events: 12,
    kinds: [{kind: 'geo_draw', label: 'Vẽ hình từ đề / nét vẽ', total: 10, ok: 6, okRate: 0.6, actors: 3, byVersion: [{ver: 'abc1234', total: 10, okRate: 0.6}]}],
  });
});

describe('Trang chất lượng bảng (Q1)', () => {
  it('hiện tỉ lệ thành công theo việc và phiên bản; đổi khoảng thời gian thì tải lại', async () => {
    render(<Page />);
    const table = await screen.findByTestId('quality-table');
    expect(table).toHaveTextContent('Vẽ hình từ đề');
    expect(table).toHaveTextContent('60%');
    expect(table).toHaveTextContent('abc1234: 60% (10)');
    expect(hubFetch).toHaveBeenCalledWith('GET', '/quality/report?days=30');
    fireEvent.change(screen.getByTestId('quality-days'), {target: {value: '7'}});
    await waitFor(() => expect(hubFetch).toHaveBeenCalledWith('GET', '/quality/report?days=7'));
  });
});
