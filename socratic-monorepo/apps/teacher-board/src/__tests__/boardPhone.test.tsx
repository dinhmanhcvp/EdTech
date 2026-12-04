import React from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {PairPanel} from '../components/canvas/PairPanel';
import {claimUrl} from '../utils/boardSession';
import {classroomReducer, initialClassroom} from '../utils/classroomState';

class FakeWS {
  static OPEN = 1;
  static instances: FakeWS[] = [];
  readyState = 1;
  onopen: (() => void) | null = null;
  onmessage: ((e: {data: string}) => void) | null = null;
  onclose: ((e: {code: number}) => void) | null = null;
  sent: string[] = [];
  constructor(public url: string) {
    FakeWS.instances.push(this);
  }
  send(t: string) {
    this.sent.push(t);
  }
  close() {
    this.readyState = 3;
  }
  emit(m: Record<string, unknown>) {
    this.onmessage?.({data: JSON.stringify(m)});
  }
}

const STROKE = {id: 'lesson-1', points: [{x: 100, y: 100}, {x: 200, y: 150}], color: '#111', width: 3};
const PAYLOAD = (over: Record<string, unknown> = {}) => ({
  boardToken: 'BT1',
  roomId: 'ROOM77',
  roomToken: 'RT1',
  period: {id: 'p1', title: 'Hàm số bậc hai', goals: 'Hiểu parabol', prompts: ['Giải x²-4=0']},
  class: {name: '10A1', grade: '10', subject: 'Toán', size: 40, notes: 'Lớp khá'},
  teacher: {display_name: 'Cô Lan'},
  pages: [[STROKE]],
  resumed: false,
  ...over,
});
const res = (body: unknown, status = 200) => ({ok: status < 400, status, json: async () => body}) as Response;

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  FakeWS.instances = [];
  vi.stubGlobal('WebSocket', FakeWS);
  fetchMock = vi.fn().mockResolvedValue(res(PAYLOAD()));
  vi.stubGlobal('fetch', fetchMock);
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  sessionStorage.clear();
  localStorage.clear();
});

const pairVia = async (code = 'ABC234') => {
  fireEvent.click(screen.getByTestId('pair-open'));
  fireEvent.click(screen.getByTestId('pair-type-code'));
  fireEvent.change(screen.getByTestId('pair-code-input'), {target: {value: code}});
  await act(async () => {
    fireEvent.click(screen.getByTestId('pair-submit'));
  });
};
const lastWs = () => FakeWS.instances[FakeWS.instances.length - 1];
const sentOf = (type: string) => lastWs().sent.map((t) => JSON.parse(t)).filter((m) => m.type === type);

describe('Lên lớp chỉ với điện thoại', () => {
  it('bảng chưa ghép hiện mã chờ + QR mở trang nhận bảng; điện thoại nhận bảng thì bảng tự nạp tiết', async () => {
    let polls = 0;
    fetchMock.mockImplementation(async (url: string) => {
      if (String(url).endsWith('/api/v1/board/hello')) return res({helloId: 'H1', secret: 'S1', code: 'QWE234', expiresIn: 600});
      if (String(url).includes('/api/v1/board/hello/H1')) return res(++polls < 2 ? {status: 'waiting'} : {status: 'paired', ...PAYLOAD()});
      return res({});
    });
    const onPaired = vi.fn();
    render(<PairPanel session={null} boardHasContent={false} onPair={vi.fn()} onPaired={onPaired} onSaveLesson={vi.fn()} onUnpair={vi.fn()} kiosk />);
    expect(screen.getByTestId('board-wait-qr')).toBeInTheDocument(); // chế độ chờ ghép: mở sẵn, không cần chạm bảng
    await waitFor(() => expect(screen.getByTestId('board-wait-code').textContent).toBe('QWE234'));
    await waitFor(() => expect(onPaired).toHaveBeenCalled(), {timeout: 6000});
    expect(onPaired.mock.calls[0][0].session.title).toBe('Hàm số bậc hai');
    const pollCall = fetchMock.mock.calls.find((c) => String(c[0]).includes('/board/hello/H1'));
    expect(pollCall![1].headers['X-Hello-Secret']).toBe('S1');
    expect(claimUrl('QWE234', 'https://console.truong.vn')).toBe('https://console.truong.vn/pair?b=QWE234');
  }, 10000);

  it('lệnh từ điện thoại: lật trang, sang trang mới ở cuối, về trang trước, tới trang; bảng báo trạng thái', async () => {
    render(<SmartboardCanvas />);
    await pairVia();
    await waitFor(() => expect(lastWs()).toBeDefined());
    await act(async () => {
      lastWs().emit({type: 'STATE', role: 'teacher', roomId: 'ROOM77'});
    });
    expect(screen.getByTestId('page-indicator').textContent).toContain('1 / 1');
    await waitFor(() => expect(sentOf('BOARD_STATE').at(-1)).toMatchObject({page: 0, pages: 1}));
    await act(async () => lastWs().emit({type: 'REMOTE', cmd: 'page_next'}));
    expect(screen.getByTestId('page-indicator').textContent).toContain('2 / 2');
    await act(async () => lastWs().emit({type: 'REMOTE', cmd: 'page_prev'}));
    expect(screen.getByTestId('page-indicator').textContent).toContain('1 / 2');
    await act(async () => lastWs().emit({type: 'REMOTE', cmd: 'page_go', page: 1}));
    expect(screen.getByTestId('page-indicator').textContent).toContain('2 / 2');
    await waitFor(() => expect(sentOf('BOARD_STATE').at(-1)).toMatchObject({page: 1, pages: 2}));
  });

  it('lệnh mở tài liệu: bảng mở trình xem tài nguyên', async () => {
    render(<SmartboardCanvas />);
    await pairVia();
    await act(async () => {
      lastWs().emit({type: 'STATE', role: 'teacher', roomId: 'ROOM77'});
    });
    await act(async () => lastWs().emit({type: 'REMOTE', cmd: 'open_resource', id: 'asg-1'}));
    await waitFor(() => expect(fetchMock.mock.calls.some((c) => String(c[0]).includes('/board/assignments/asg-1'))).toBe(true));
    await waitFor(() => expect(sentOf('BOARD_STATE').at(-1)?.viewer?.id).toBe('asg-1'));
    await act(async () => lastWs().emit({type: 'REMOTE', cmd: 'close_resource'}));
    await waitFor(() => expect(sentOf('BOARD_STATE').at(-1)?.viewer).toBeUndefined());
  });

  it('bộ rút gọn: mỗi lệnh REMOTE có nonce mới', () => {
    const a = classroomReducer(initialClassroom, {type: 'REMOTE', cmd: 'page_next'});
    const b = classroomReducer(a, {type: 'REMOTE', cmd: 'open_sim', id: 'PHYS_SHM'});
    expect(a.remote).toEqual({cmd: 'page_next', nonce: 1});
    expect(b.remote).toEqual({cmd: 'open_sim', id: 'PHYS_SHM', nonce: 2});
  });
});
