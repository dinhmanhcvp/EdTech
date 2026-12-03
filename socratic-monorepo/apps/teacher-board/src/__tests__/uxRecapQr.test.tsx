import React from 'react';
import {describe, it, expect, vi} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {RecapQrModal} from '../components/canvas/RecapQrModal';
import type {BoardJournalData, BoardJournalEvent} from '../utils/vectorJournal';

const data = (events: BoardJournalEvent[]): BoardJournalData => ({header: {version: '1', createdAt: 0, durationMs: 1000, eventCount: events.length, subject: 'MATH'}, events});
const formula: BoardJournalEvent = {t: 1000, type: 'ADD_OBJECT', strokeId: 'f1', x: 10, y: 10, color: '#111', typeset: {latex: 'y = x + 1', text: 'y = x + 1', size: 20, w: 100, h: 30}};

describe('B18 QR cuối tiết', () => {
  it('bảng trống: nói thẳng, không gọi máy chủ, không hiện mã', async () => {
    const recapFn = vi.fn();
    render(<RecapQrModal getJournal={() => data([])} onClose={() => {}} recapFn={recapFn} qrFn={async () => 'data:'} />);
    expect(await screen.findByTestId('recap-qr-empty')).toBeTruthy();
    expect(recapFn).not.toHaveBeenCalled();
    expect(screen.queryByTestId('recap-qr-img')).toBeNull();
  });
  it('có nội dung: gửi đúng nội dung bảng, lớp của tiết (không tự điền lớp mẫu), mã QR thật trỏ tới /r/<mã>', async () => {
    const recapFn = vi.fn(async (_s: import('@socratic/types').ClassroomSnapshot) => ({code: 'abc123', sections: 1}));
    const qrFn = vi.fn(async (t: string) => `qr:${t}`);
    render(<RecapQrModal getJournal={() => data([formula])} lessonTitle="Hàm số bậc nhất" onClose={() => {}} recapFn={recapFn} qrFn={qrFn} />);
    const img = await screen.findByTestId('recap-qr-img');
    const snap = recapFn.mock.calls[0][0];
    expect(snap.lessonTitle).toBe('Hàm số bậc nhất');
    expect(snap.className).toBe('');
    expect(snap.boardSnapshots[0].latex).toBe('y = x + 1');
    expect(screen.getByTestId('recap-qr-link').textContent).toMatch(/\/r\/abc123$/);
    expect(img.getAttribute('src')).toMatch(/^qr:.*\/r\/abc123$/);
  });
  it('máy chủ lỗi: báo lỗi, có Thử lại; Esc đóng', async () => {
    let n = 0;
    const recapFn = vi.fn(async () => { if (n++ === 0) throw new Error('Không kết nối được máy chủ.'); return {code: 'x', sections: 1}; });
    const onClose = vi.fn();
    render(<RecapQrModal getJournal={() => data([formula])} onClose={onClose} recapFn={recapFn} qrFn={async () => 'data:'} />);
    expect((await screen.findByTestId('recap-qr-error')).textContent).toContain('Không kết nối');
    fireEvent.click(screen.getByText('Thử lại'));
    expect(await screen.findByTestId('recap-qr-img')).toBeTruthy();
    fireEvent.keyDown(window, {key: 'Escape'});
    expect(onClose).toHaveBeenCalled();
  });
});
