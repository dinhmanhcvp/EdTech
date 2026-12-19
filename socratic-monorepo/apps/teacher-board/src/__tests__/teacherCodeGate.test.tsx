// Vào bảng phải nhập mã giáo viên: mở bằng mã đúng, báo lỗi mã sai, mở lại bằng phiên đã lưu, mất mạng vẫn dùng phiên còn hạn,
// phiên hết hiệu lực thì khóa lại, nút khóa bảng, mã demo, tắt cổng bằng biến môi trường.
import React from 'react';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {TeacherCodeGate} from '../components/common/TeacherCodeGate';
import {loadAccess, teacherCodeRequired} from '../utils/teacherAccess';

const ok = (body: unknown) => new Response(JSON.stringify(body), {status: 200, headers: {'Content-Type': 'application/json'}});
const err = (status: number, detail: string) => new Response(JSON.stringify({detail}), {status, headers: {'Content-Type': 'application/json'}});
const ACCESS = {token: 't1', expiresAt: Date.now() / 1000 + 3600, teacher: {id: 'x', display_name: 'Cô Hạnh'}};

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  process.env.GATE_TEST = '1';
  localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  delete process.env.GATE_TEST;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const Board = () => <div data-testid="the-board">bảng</div>;

describe('cổng mã giáo viên', () => {
  it('chưa có phiên: hiện ô nhập; mã sai báo lỗi; mã đúng mở bảng và lưu phiên', async () => {
    render(<TeacherCodeGate><Board /></TeacherCodeGate>);
    expect(await screen.findByTestId('teacher-code-gate')).toBeTruthy();
    expect(screen.queryByTestId('the-board')).toBeNull();
    fetchMock.mockResolvedValueOnce(err(401, 'Mã không đúng. Xem mã ở trang quản lý → Mã vào bảng.'));
    fireEvent.change(screen.getByTestId('teacher-code-input'), {target: {value: 'zzzz-zzzz'}});
    expect((screen.getByTestId('teacher-code-input') as HTMLInputElement).value).toBe('ZZZZ-ZZZZ');
    await act(async () => {
      fireEvent.click(screen.getByTestId('teacher-code-submit'));
    });
    expect(screen.getByTestId('teacher-code-error').textContent).toContain('Mã không đúng');
    fetchMock.mockResolvedValueOnce(ok(ACCESS));
    fireEvent.change(screen.getByTestId('teacher-code-input'), {target: {value: 'AB3K-29QM'}});
    await act(async () => {
      fireEvent.click(screen.getByTestId('teacher-code-submit'));
    });
    expect(await screen.findByTestId('the-board')).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({code: 'AB3K-29QM'});
    expect(loadAccess()?.teacher.display_name).toBe('Cô Hạnh');
    expect(screen.getByTestId('board-lock').textContent).toContain('Cô Hạnh');
  });

  it('có phiên đã lưu: mở ngay; mất mạng vẫn dùng được; máy chủ báo hết hiệu lực thì khóa lại', async () => {
    localStorage.setItem('board_access', JSON.stringify(ACCESS));
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const {unmount} = render(<TeacherCodeGate><Board /></TeacherCodeGate>);
    expect(await screen.findByTestId('the-board')).toBeTruthy();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0][1].headers['X-Board-Access']).toBe('t1');
    expect(screen.queryByTestId('teacher-code-gate')).toBeNull();
    unmount();
    fetchMock.mockResolvedValueOnce(err(401, 'Cần nhập mã giáo viên.'));
    render(<TeacherCodeGate><Board /></TeacherCodeGate>);
    expect(await screen.findByTestId('teacher-code-gate')).toBeTruthy();
    expect(screen.getByTestId('teacher-code-error').textContent).toContain('hết hiệu lực');
    expect(loadAccess()).toBeNull();
  });

  it('phiên hết hạn trên máy: phải nhập lại', async () => {
    localStorage.setItem('board_access', JSON.stringify({...ACCESS, expiresAt: Date.now() / 1000 - 5}));
    render(<TeacherCodeGate><Board /></TeacherCodeGate>);
    expect(await screen.findByTestId('teacher-code-gate')).toBeTruthy();
  });

  it('nút khóa bảng: xóa phiên, báo máy chủ, về ô nhập mã', async () => {
    localStorage.setItem('board_access', JSON.stringify(ACCESS));
    fetchMock.mockResolvedValue(ok({teacher: ACCESS.teacher}));
    render(<TeacherCodeGate><Board /></TeacherCodeGate>);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('board-lock'));
    });
    expect(await screen.findByTestId('teacher-code-gate')).toBeTruthy();
    expect(loadAccess()).toBeNull();
    expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith('/api/v1/board/lock'))).toBe(true);
  });

  it('mã demo (NEXT_PUBLIC_DEMO_BOARD_CODE): một chạm để dùng thử', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_BOARD_CODE', 'DEMO-2026');
    fetchMock.mockResolvedValueOnce(ok({...ACCESS, teacher: {id: 'd', display_name: 'Giáo viên demo'}}));
    render(<TeacherCodeGate><Board /></TeacherCodeGate>);
    await act(async () => {
      fireEvent.click(await screen.findByTestId('teacher-code-demo'));
    });
    expect(await screen.findByTestId('the-board')).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({code: 'DEMO-2026'});
  });

  it('NEXT_PUBLIC_REQUIRE_TEACHER_CODE=0 tắt cổng', () => {
    expect(teacherCodeRequired()).toBe(true);
    vi.stubEnv('NEXT_PUBLIC_REQUIRE_TEACHER_CODE', '0');
    expect(teacherCodeRequired()).toBe(false);
    render(<TeacherCodeGate><Board /></TeacherCodeGate>);
    expect(screen.getByTestId('the-board')).toBeTruthy();
  });
});
