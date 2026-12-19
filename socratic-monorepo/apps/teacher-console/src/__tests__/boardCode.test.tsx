import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const api = vi.hoisted(() => ({boardCode: vi.fn(), newBoardCode: vi.fn()}));
vi.mock('../lib/api', async () => ({...(await vi.importActual<typeof import('../lib/api')>('../lib/api')), api}));

import {BoardCodeCard} from '../components/BoardCodeCard';

beforeEach(() => vi.clearAllMocks());

describe('Mã vào bảng (trang quản lý)', () => {
  it('chưa có mã: tạo mã, hiện mã đầy đủ một lần', async () => {
    api.boardCode.mockResolvedValue({hasCode: false, hint: null, createdAt: null});
    api.newBoardCode.mockResolvedValue({code: 'AB3K-29QM', hasCode: true, hint: 'QM', createdAt: 1});
    render(<BoardCodeCard />);
    fireEvent.click(await screen.findByTestId('board-code-make'));
    expect(await screen.findByTestId('board-code-fresh')).toHaveTextContent('AB3K-29QM');
  });
  it('đã có mã: chỉ thấy 2 ký tự cuối; tạo mã mới phải xác nhận', async () => {
    api.boardCode.mockResolvedValue({hasCode: true, hint: 'QM', createdAt: 1});
    api.newBoardCode.mockResolvedValue({code: 'ZX9P-44RT', hasCode: true, hint: 'RT', createdAt: 2});
    render(<BoardCodeCard />);
    expect(await screen.findByTestId('board-code-hint')).toHaveTextContent('…QM');
    expect(screen.queryByTestId('board-code-make')).toBeNull();
    fireEvent.click(screen.getByTestId('board-code-renew'));
    expect(screen.getByText(/Mã cũ sẽ hết hiệu lực/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('board-code-make'));
    await waitFor(() => expect(api.newBoardCode).toHaveBeenCalledTimes(1));
    expect(await screen.findByTestId('board-code-fresh')).toHaveTextContent('ZX9P-44RT');
  });
});
