import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const hub = vi.hoisted(() => ({
  privacyNotice: vi.fn(), privacyAck: vi.fn(), auditLog: vi.fn(), linkClass: vi.fn(), classPrivacy: vi.fn(), setClassPrivacy: vi.fn(), students: vi.fn(),
  exportStudent: vi.fn(), deleteStudent: vi.fn(), purgePhotos: vi.fn(),
}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hub}));
vi.mock('../components/Shell', () => ({
  Shell: ({children}: {children: React.ReactNode}) => <>{children}</>,
  SectionTabs: () => null,
  ErrorNote: ({error}: {error: string | null}) => (error ? <p role="alert">{error}</p> : null),
  useConsole: () => ({classes: [{id: 'c1', name: '10A1'}], classId: 'c1', setClassId: () => {}}),
}));

import Page from '../app/privacy/page';

beforeEach(() => {
  vi.clearAllMocks();
  hub.privacyNotice.mockResolvedValue({version: 'v1', title: 'Thông báo', items: ['Không gửi họ tên'], retentionDays: 180, acked: false});
  hub.privacyAck.mockResolvedValue({acked: true});
  hub.auditLog.mockResolvedValue([]);
  hub.linkClass.mockResolvedValue({hubClassId: 'h1'});
  hub.classPrivacy.mockResolvedValue({classId: 'h1', aiAllowed: false, consentNote: '', updatedAt: null, isDefault: true});
  hub.students.mockResolvedValue([{id: 's1', name: 'An', loginCode: 'X', parentToken: null}]);
});

describe('Trang quyền riêng tư', () => {
  it('phải xác nhận thông báo trước khi bật AI; bật kèm căn cứ đồng ý', async () => {
    hub.setClassPrivacy.mockResolvedValue({classId: 'h1', aiAllowed: true, consentNote: 'Phiếu PH', updatedAt: 1, isDefault: false});
    render(<Page />);
    expect(await screen.findByTestId('privacy-state')).toHaveTextContent('KHÔNG được đọc');
    expect(screen.getByTestId('privacy-on')).toBeDisabled();
    fireEvent.click(screen.getByTestId('privacy-ack'));
    await waitFor(() => expect(screen.getByTestId('privacy-on')).not.toBeDisabled());
    fireEvent.change(screen.getByTestId('privacy-note'), {target: {value: 'Phiếu PH'}});
    fireEvent.click(screen.getByTestId('privacy-on'));
    await waitFor(() => expect(hub.setClassPrivacy).toHaveBeenCalledWith('h1', true, 'Phiếu PH'));
    expect(await screen.findByTestId('privacy-state')).toHaveTextContent('AI đang được phép');
  });

  it('xóa học sinh cần xác nhận lần hai', async () => {
    hub.deleteStudent.mockResolvedValue({ok: true, deleted: {students: 1}});
    render(<Page />);
    fireEvent.click(await screen.findByTestId('privacy-delete'));
    expect(hub.deleteStudent).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('privacy-delete-confirm'));
    await waitFor(() => expect(hub.deleteStudent).toHaveBeenCalledWith('s1'));
    await waitFor(() => expect(screen.queryByTestId('privacy-student')).not.toBeInTheDocument());
  });
});
