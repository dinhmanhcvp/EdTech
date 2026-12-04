import React from 'react';
import {describe, it, expect, vi, afterEach} from 'vitest';
import {render, cleanup, fireEvent, screen, waitFor} from '@testing-library/react';
import {ConsoleLibraryPanel} from '../components/canvas/ConsoleLibraryPanel';
import {PrepPanel} from '../components/canvas/PrepPanel';
import {EMPTY_PREP} from '../utils/boardSession';
import type {Stroke} from '../utils/lassoGeometry';

afterEach(cleanup);

const stroke = (id: string): Stroke => ({id, points: [{x: 1, y: 2}, {x: 5, y: 6}], color: '#111', width: 3} as unknown as Stroke);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}});

/** máy chủ giả: kho bài soạn + giáo án của giáo viên dạy tiết */
function server() {
  const lessons = [{id: 'L1', title: 'Hàm số bậc hai', folder: '10A1', page_count: 1, stroke_count: 1, created_at: 1, updated_at: 1_700_000_000, pages: [[stroke('s1')]]}];
  const calls: {method: string; url: string; body?: any; token: string}[] = [];
  const fetchImpl = vi.fn(async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({method, url, body, token: (init.headers as Record<string, string>)['X-Board-Token']});
    const path = url.replace(/^.*\/api\/v1\/board/, '');
    if (path === '/lessons' && method === 'GET') return json({lessons: lessons.map(({pages: _p, ...m}) => m)});
    if (path === '/lessons' && method === 'POST') {
      lessons.push({id: 'L2', title: body.title, folder: body.folder, page_count: body.pages.length, stroke_count: 1, created_at: 2, updated_at: 2, pages: body.pages});
      return json({id: 'L2', title: body.title, page_count: body.pages.length});
    }
    const m = /^\/lessons\/(\w+)$/.exec(path);
    if (m && method === 'GET') {
      const l = lessons.find((x) => x.id === m[1]);
      return l ? json(l) : json({detail: 'Không tìm thấy bài.'}, 404);
    }
    if (m && method === 'PUT') return json({id: m[1], title: body.title, page_count: body.pages.length});
    if (path === '/packages') return json({packages: [{period_id: 'T1', class_id: 'c1', class_name: '10A1', title: 'Tiết 11: Ném ngang', topics: [{id: 'nem-ngang', label: 'Ném ngang', source: 'plan'}], stats: {durationMs: 2_700_000}, sections: 3, started_at: 1_764_800_000, ended_at: 1_764_802_700, status: 'ended', has_pages: true, source: 'board', updated_at: 1}], classId: 'c1'});
    if (path === '/packages/T1') return json({title: 'Tiết 11: Ném ngang', outline: [], topics: [], pages: [[stroke('old')]]});
    if (path === '/plans') return json({plans: [{id: 'P1', title: 'Giáo án ném ngang', subject: 'PHYS', currentVersion: 1}], current: null});
    if (path === '/plans/P1') return json({plan: {id: 'P1', version: 1, body: {title: 'Giáo án ném ngang', boardContext: '', sections: [{id: 's', title: 'Khởi động', objective: '', items: [{id: 'a', type: 'formula', latex: 'x=v_0t'}]}]}}, simTitles: {}});
    return json({detail: 'gone'}, 410);
  });
  return {fetchImpl: fetchImpl as unknown as typeof fetch, calls, lessons};
}

describe('Thư viện bài khi bảng đã ghép tiết: kho Bài soạn trên trang quản lý', () => {
  it('liệt kê bài soạn của giáo viên dạy tiết, mở lên bảng bằng mã bảng', async () => {
    const s = server();
    const loadPages = vi.fn();
    render(<ConsoleLibraryPanel token="BT1" getPages={() => [[]]} loadPages={loadPages} fetchImpl={s.fetchImpl} />);
    fireEvent.click(screen.getByTestId('console-library-open'));
    await screen.findByText('Hàm số bậc hai');
    fireEvent.click(screen.getByTestId('clib-open'));
    await waitFor(() => expect(loadPages).toHaveBeenCalledTimes(1));
    expect(loadPages.mock.calls[0][0][0][0].id).toBe('s1');
    expect(s.calls.every((c) => c.token === 'BT1')).toBe(true);
    expect(screen.queryByTestId('console-library')).toBeNull();
  });

  it('bảng có phần chưa lưu: hỏi trước khi mở bài khác', async () => {
    const s = server();
    const loadPages = vi.fn();
    render(<ConsoleLibraryPanel token="BT1" getPages={() => [[stroke('x')]]} loadPages={loadPages} fetchImpl={s.fetchImpl} />);
    fireEvent.click(screen.getByTestId('console-library-open'));
    await screen.findByText('Hàm số bậc hai');
    fireEvent.click(screen.getByTestId('clib-open'));
    expect(loadPages).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('clib-confirm'));
    await waitFor(() => expect(loadPages).toHaveBeenCalled());
  });

  it('lưu bảng thành bài mới (thư mục = lớp của tiết), rồi cập nhật đúng bài đó', async () => {
    const s = server();
    render(<ConsoleLibraryPanel token="BT1" defaultFolder="10A1" getPages={() => [[stroke('x')]]} loadPages={vi.fn()} fetchImpl={s.fetchImpl} />);
    fireEvent.click(screen.getByTestId('console-library-open'));
    await screen.findByText('Hàm số bậc hai');
    fireEvent.change(screen.getByTestId('clib-title'), {target: {value: 'Ôn tập chương 2'}});
    fireEvent.click(screen.getByTestId('clib-save'));
    await screen.findByText(/Đã lưu “Ôn tập chương 2”/);
    expect(s.calls.find((c) => c.method === 'POST')?.body).toMatchObject({title: 'Ôn tập chương 2', folder: '10A1'});
    fireEvent.click(screen.getByTestId('clib-save'));
    await screen.findByText(/Đã cập nhật “Ôn tập chương 2”/);
    expect(s.calls.find((c) => c.method === 'PUT')?.url).toMatch(/\/board\/lessons\/L2$/);
  });

  it('tiết đã kết thúc: báo lỗi rõ, không vỡ', async () => {
    const fetchImpl = vi.fn(async () => json({detail: 'x'}, 410)) as unknown as typeof fetch;
    render(<ConsoleLibraryPanel token="BT1" getPages={() => [[]]} loadPages={vi.fn()} fetchImpl={fetchImpl} />);
    fireEvent.click(screen.getByTestId('console-library-open'));
    expect((await screen.findByTestId('clib-msg')).textContent).toContain('Tiết đã kết thúc');
  });
});

describe('Thư viện bài: các tiết đã dạy (gói tiết của chính giáo viên)', () => {
  it('liệt kê gói tiết (lớp, thời lượng, chủ đề) và mở lại trang bảng của buổi trước', async () => {
    const s = server();
    const loadPages = vi.fn();
    render(<ConsoleLibraryPanel token="BT1" getPages={() => [[]]} loadPages={loadPages} fetchImpl={s.fetchImpl} />);
    fireEvent.click(screen.getByTestId('console-library-open'));
    fireEvent.click(screen.getByTestId('clib-tab-periods'));
    const row = await screen.findByTestId('clib-period');
    expect(row.textContent).toContain('10A1');
    expect(row.textContent).toContain('45 phút');
    expect(row.textContent).toContain('Ném ngang');
    fireEvent.click(screen.getByTestId('clib-period-open'));
    await waitFor(() => expect(loadPages).toHaveBeenCalled());
    expect(loadPages.mock.calls[0][0][0][0].id).toBe('old');
  });
});

describe('Chuẩn bị bài giảng: chọn giáo án trên trang quản lý', () => {
  it('tiết không soạn trước vẫn mở được ngăn; chọn giáo án → nhận giáo án đã bỏ đáp án', async () => {
    const s = server();
    const onChoosePlan = vi.fn();
    render(<PrepPanel prep={EMPTY_PREP} token="BT1" onChoosePlan={onChoosePlan} onOpenResource={vi.fn()} onOpenSim={vi.fn()} fetchImpl={s.fetchImpl} />);
    fireEvent.click(screen.getByTestId('prep-toggle'));
    expect(screen.getByTestId('prep-toggle').textContent).toContain('Chuẩn bị bài giảng');
    fireEvent.click(await screen.findByText('Giáo án ném ngang'));
    await waitFor(() => expect(onChoosePlan).toHaveBeenCalledTimes(1));
    expect(onChoosePlan.mock.calls[0][0].plan.body.sections[0].items[0]).toEqual({id: 'a', type: 'formula', latex: 'x=v_0t'});
  });

  it('không có mã bảng: không hiện mục chọn giáo án', () => {
    render(<PrepPanel prep={EMPTY_PREP} onOpenResource={vi.fn()} onOpenSim={vi.fn()} />);
    fireEvent.click(screen.getByTestId('prep-toggle'));
    expect(screen.queryByTestId('prep-plans')).toBeNull();
  });
});
