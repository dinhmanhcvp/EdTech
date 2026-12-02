import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const m = vi.hoisted(() => ({hubFetch: vi.fn(), fileBlob: vi.fn()}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hubFetch: m.hubFetch, fileBlob: m.fileBlob}));

import {BatchScan} from '../components/BatchScan';

beforeEach(() => vi.clearAllMocks());

describe('Chấm theo lô', () => {
  it('tải nhiều ảnh một lần, báo ảnh không nhận được và lý do', async () => {
    m.hubFetch.mockResolvedValue({files: 3, skipped: 0, matched: [{file: 'a.jpg', studentName: 'An', page: 0, questions: 2, cropped: true}, {file: 'b.jpg', studentName: 'Bình', page: 0, questions: 2, cropped: false}], unmatched: [{file: 'c.jpg', reason: 'no_qr'}]});
    const onDone = vi.fn();
    render(<BatchScan runId="run-1" onDone={onDone} />);
    const files = [new File(['x'], 'a.jpg', {type: 'image/jpeg'}), new File(['y'], 'b.jpg', {type: 'image/jpeg'})];
    fireEvent.change(screen.getByTestId('batch-files'), {target: {files}});
    await waitFor(() => expect(m.hubFetch).toHaveBeenCalled());
    const [method, path, form] = m.hubFetch.mock.calls[0];
    expect([method, path]).toEqual(['POST', '/runs/run-1/batch-photos']);
    expect((form as FormData).getAll('files')).toHaveLength(2);
    expect(await screen.findByTestId('batch-result')).toHaveTextContent('Đã nhận 2/3 ảnh, tạo 4 bài chờ duyệt');
    expect(screen.getByTestId('batch-result')).toHaveTextContent('không thấy mã QR');
    expect(screen.getByTestId('batch-result')).toHaveTextContent('bốn ô góc');
    expect(onDone).toHaveBeenCalled();
  });
});
