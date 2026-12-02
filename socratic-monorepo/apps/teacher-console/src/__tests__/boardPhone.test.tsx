import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';

const hub = vi.hoisted(() => ({resources: vi.fn(), plan: vi.fn()}));
const api = vi.hoisted(() => ({simCatalog: vi.fn(), claimBoard: vi.fn(), updatePeriod: vi.fn()}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hub}));
vi.mock('../lib/api', async () => ({...(await vi.importActual<typeof import('../lib/api')>('../lib/api')), api}));

import {BoardRemote} from '../components/BoardRemote';
import {AttachToPeriod} from '../components/AttachToPeriod';
import {initialLive, liveReducer} from '../lib/live';
import {readiness, teachable} from '../lib/periods';
import type {Period} from '../lib/types';

const P = (over: Partial<Period> = {}): Period => ({
  id: 'p1', class_id: 'c1', lesson_id: null, title: 'Ném ngang', goals: '', notes: '', prompts: [], status: 'live', room_id: 'R', created_at: 1,
  resource_ids: ['asg-1'], sims: ['PHYS_SHM'], plan_id: 'plan-1', scheduled_at: null, ...over,
} as Period);
const plan = {title: 'Ném ngang', subject: 'PHYSICS', boardContext: '', sections: [{id: 's1', title: 'Khởi động', objective: '', kcs: [], minutes: 5, items: [{id: 'i1', type: 'problem', text: 'Tính tầm xa'}]}]};

beforeEach(() => {
  vi.clearAllMocks();
  hub.resources.mockResolvedValue([{id: 'asg-1', title: 'Slide ném ngang', kind: 'slides', subject: 'PHYSICS', source: 'ai', currentVersion: 1, pageCount: 9, updatedAt: 1}]);
  hub.plan.mockResolvedValue({id: 'plan-1', version: 1, body: plan});
  api.simCatalog.mockResolvedValue([{id: 'PHYS_SHM', engine: 'PHYSICS', title: 'Dao động điều hòa'}]);
});

describe('lib', () => {
  it('BOARD_STATE vào trạng thái phòng; bảng rời thì quên', () => {
    const s = liveReducer(initialLive, {type: 'BOARD_STATE', page: 1, pages: 4, viewer: {id: 'asg-1', page: 2, pages: 9}});
    expect(s.board).toEqual({page: 1, pages: 4, viewer: {id: 'asg-1', page: 2, pages: 9}});
    expect(liveReducer(s, {type: 'TEACHER_STATUS', online: false}).board).toBeNull();
  });

  it('sẵn sàng lên lớp và thứ tự tiết nên dạy', () => {
    expect(readiness(P({class_id: null, plan_id: null, resource_ids: [], sims: []})).filter((c) => !c.ok).map((c) => c.key)).toEqual(['class', 'plan', 'content', 'time']);
    expect(readiness(P({scheduled_at: 2_000_000_000})).every((c) => c.ok)).toBe(true);
    const list = teachable([P({id: 'a', status: 'planned', scheduled_at: 200}), P({id: 'b', status: 'ended'}), P({id: 'c', status: 'live'}), P({id: 'd', status: 'planned', scheduled_at: 100})]);
    expect(list.map((p) => p.id)).toEqual(['c', 'd', 'a']);
  });
});

describe('BoardRemote', () => {
  it('bảng đã ghép: lật trang, mở tài liệu / mô phỏng, dựng giáo án, đưa mục lên bảng; hiện bảng đang chiếu gì', async () => {
    const send = vi.fn().mockReturnValue(true);
    const live = {...initialLive, status: 'open' as const, boardOnline: true, board: {page: 0, pages: 3, viewer: {id: 'asg-1', page: 1, pages: 9}}};
    render(<BoardRemote period={P()} live={live} send={send} />);
    await waitFor(() => expect(screen.getByTestId('remote-status')).toHaveTextContent('Đang chiếu: Slide ném ngang · trang 2/9'));
    fireEvent.click(screen.getByTestId('remote-next'));
    fireEvent.click(screen.getByTestId('remote-prev'));
    fireEvent.click(screen.getByTestId('remote-open-resource'));
    fireEvent.click(screen.getByTestId('remote-close-resource'));
    fireEvent.click(await screen.findByText('Dao động điều hòa'));
    fireEvent.click(await screen.findByTestId('remote-build-plan'));
    fireEvent.click(screen.getByText(/Khởi động/));
    fireEvent.click(screen.getByTestId('remote-place'));
    expect(send.mock.calls.map((c) => c[0])).toEqual([
      {type: 'REMOTE', cmd: 'page_next'}, {type: 'REMOTE', cmd: 'page_prev'}, {type: 'REMOTE', cmd: 'open_resource', id: 'asg-1'}, {type: 'REMOTE', cmd: 'close_resource'},
      {type: 'REMOTE', cmd: 'open_sim', id: 'PHYS_SHM'}, {type: 'REMOTE', cmd: 'build_plan'}, {type: 'REMOTE', cmd: 'place_item', sectionId: 's1', itemId: 'i1'},
    ]);
  });

  it('bảng chưa ghép: nhập mã chờ trên bảng để nhận bảng cho tiết', async () => {
    api.claimBoard.mockResolvedValue({ok: true, roomId: 'R', period: P()});
    const onClaimed = vi.fn();
    render(<BoardRemote period={P()} live={{...initialLive, status: 'open'}} send={vi.fn()} onClaimed={onClaimed} />);
    expect(screen.getByTestId('remote-next')).toBeDisabled();
    fireEvent.change(screen.getByTestId('remote-claim-code'), {target: {value: 'qwe-234'}});
    fireEvent.click(screen.getByTestId('remote-claim'));
    await waitFor(() => expect(api.claimBoard).toHaveBeenCalledWith('QWE234', 'p1'));
    expect(onClaimed).toHaveBeenCalled();
  });
});

describe('AttachToPeriod', () => {
  it('gắn tài nguyên vừa tạo vào tiết sắp dạy, giữ nguyên chuẩn bị cũ', async () => {
    const planned = P({id: 'p2', status: 'planned', resource_ids: ['old'], scheduled_at: 100});
    api.updatePeriod.mockResolvedValue({...planned, resource_ids: ['old', 'asg-9']});
    const onAttached = vi.fn();
    render(<AttachToPeriod resourceId="asg-9" periods={[planned, P({id: 'p3', status: 'ended'})]} classes={[]} onAttached={onAttached} />);
    expect(screen.getAllByRole('option')).toHaveLength(1); // tiết đã dạy không có trong danh sách
    fireEvent.click(screen.getByTestId('attach-btn'));
    await waitFor(() => expect(api.updatePeriod).toHaveBeenCalled());
    const [id, input] = api.updatePeriod.mock.calls[0];
    expect(id).toBe('p2');
    expect(input.resource_ids).toEqual(['old', 'asg-9']);
    expect(input.plan_id).toBe('plan-1');
    expect(onAttached).toHaveBeenCalled();
  });
});
