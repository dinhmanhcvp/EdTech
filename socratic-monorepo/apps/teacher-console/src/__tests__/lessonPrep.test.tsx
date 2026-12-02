import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';

vi.mock('next/navigation', () => ({useRouter: () => ({replace: vi.fn(), push: vi.fn()}), usePathname: () => '/plans'}));
vi.mock('next/link', () => ({default: ({href, children, ...rest}: any) => <a href={href} {...rest}>{children}</a>}));

const hub = vi.hoisted(() => ({linkClass: vi.fn(), plan: vi.fn(), createPlan: vi.fn(), savePlan: vi.fn(), deletePlan: vi.fn(), sectionMetrics: vi.fn(), suggest: vi.fn(), applySuggestion: vi.fn()}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hub}));

import {setToken} from '../lib/api';
import type {PlanBody} from '../lib/hub';
import {initialLive, type LiveState} from '../lib/live';
import {byTeachingOrder, fromLocalInput, nextPlanned, periodInput, scheduleLabel, toLocalInput} from '../lib/periods';
import type {Period} from '../lib/types';
import {LiveControl} from '../components/LiveControl';
import {PeriodPrep} from '../components/PeriodPrep';
import {PlanEditor, blankPlan, copyPlan, planTouched} from '../components/PlanEditor';

const period = (over: Partial<Period> = {}): Period => ({id: 'p1', class_id: null, lesson_id: null, title: 'Tiết 1', goals: '', notes: '', prompts: [], status: 'planned', room_id: null, created_at: 1, started_at: null, ended_at: null, has_snapshot: false, submission_count: 0, ...over});
const PLAN: PlanBody = {
  title: 'Bài 12', subject: 'PHYSICS', boardContext: '',
  sections: [
    {id: 's-1', title: 'Khởi động', objective: 'Nhớ lại rơi tự do', minutes: 5, note: 'Gọi 2 em dự đoán', kcs: [{id: 'nem-ngang', label: 'Ném ngang'}], items: [{id: 'it-1', type: 'poll', question: 'Viên nào chạm đất trước?', options: ['Thả rơi', 'Ném ngang', 'Cùng lúc'], correct: 2}]},
    {id: 's-2', title: 'Ném ngang', objective: '', minutes: 45, kcs: [], items: [{id: 'it-2', type: 'formula', latex: 'L = v_0\\sqrt{\\frac{2h}{g}}'}, {id: 'it-3', type: 'problem', text: 'Tính tầm xa', answer: 'L = 20'}]},
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  setToken('tok');
});

describe('giờ dạy của tiết', () => {
  it('tiết có giờ xếp trước theo giờ, tiết chưa hẹn xếp sau theo lúc soạn; tiết kế tiếp lọc theo lớp', () => {
    const list = [period({id: 'a', created_at: 1}), period({id: 'b', created_at: 2, scheduled_at: 2000}), period({id: 'c', created_at: 3, scheduled_at: 1000, class_id: 'c1'}), period({id: 'd', created_at: 0, status: 'ended', scheduled_at: 5})];
    expect([...list].filter((p) => p.status === 'planned').sort(byTeachingOrder).map((p) => p.id)).toEqual(['c', 'b', 'a']);
    expect(nextPlanned(list, '')?.id).toBe('c');
    expect(nextPlanned(list, 'c2')).toBeUndefined();
  });

  it('nhãn giờ dạy nói "Hôm nay / Ngày mai", ngày khác thì ghi thứ và ngày; ô nhập giờ đi về không lệch', () => {
    const now = new Date(2026, 11, 2, 20, 0).getTime();
    const at = (d: number, h: number, m: number) => new Date(2026, 11, d, h, m).getTime() / 1000;
    expect(scheduleLabel(at(2, 21, 5), now)).toBe('Hôm nay 21:05');
    expect(scheduleLabel(at(3, 7, 30), now)).toBe('Ngày mai 07:30');
    expect(scheduleLabel(at(5, 13, 15), now)).toBe('Th 7, 05/12 13:15');
    expect(scheduleLabel(null, now)).toBe('');
    expect(toLocalInput(at(3, 7, 30))).toBe('2026-12-03T07:30');
    expect(fromLocalInput('2026-12-03T07:30')).toBe(at(3, 7, 30));
    expect(fromLocalInput('')).toBeNull();
  });

  it('sửa một trường của tiết không làm rơi giờ dạy và phần chuẩn bị', () => {
    const p = period({scheduled_at: 1234, plan_id: 'pl', sims: ['A'], resource_ids: ['r']});
    expect(periodInput(p, {notes: 'mới'})).toEqual({title: 'Tiết 1', class_id: null, lesson_id: null, goals: '', notes: 'mới', prompts: [], resource_ids: ['r'], sims: ['A'], plan_id: 'pl', scheduled_at: 1234});
  });

  it('trang soạn tiết: đặt giờ dạy, lưu gửi giây epoch; có giáo án thì có lối mở giáo án', async () => {
    const onSave = vi.fn();
    render(<PeriodPrep period={period({plan_id: 'pl1'})} classes={[]} lessons={[]} plans={[{id: 'pl1', title: 'Bài 12', subject: 'PHYSICS', currentVersion: 1}]} onSave={onSave} />);
    expect(screen.getByTestId('prep-plan-open')).toHaveAttribute('href', '/plans?id=pl1');
    fireEvent.change(screen.getByTestId('prep-when'), {target: {value: '2026-12-03T07:30'}});
    fireEvent.submit(screen.getByTestId('period-prep'));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].scheduled_at).toBe(new Date(2026, 11, 3, 7, 30).getTime() / 1000);
  });
});

describe('trình soạn giáo án', () => {
  it('thời lượng và ghi chú riêng của phần: lưu bản sạch, cảnh báo quá 45 phút, xem trước công thức', async () => {
    hub.plan.mockResolvedValue({id: 'pl1', version: 3, body: PLAN});
    hub.savePlan.mockImplementation(async (_id: string, body: PlanBody) => ({id: 'pl1', version: 4, body}));
    render(<PlanEditor planId="pl1" catalog={[]} classes={[]} onSaved={() => {}} />);
    expect(await screen.findByTestId('plan-total')).toHaveTextContent('2 phần → 2 trang bảng dựng sẵn khi ghép · 50 phút (quá một tiết 45 phút)');
    expect(screen.getByTestId('formula-preview').querySelector('.katex')).not.toBeNull();
    const minutes = screen.getAllByTestId('section-minutes');
    fireEvent.change(minutes[1], {target: {value: '25'}});
    fireEvent.change(minutes[0], {target: {value: ''}});
    fireEvent.change(screen.getAllByTestId('section-note')[0], {target: {value: '   '}});
    expect(screen.getByTestId('plan-total')).toHaveTextContent('· 25 phút');
    expect(screen.getByTestId('plan-total')).not.toHaveTextContent('quá một tiết');
    fireEvent.click(screen.getByTestId('plan-save'));
    await waitFor(() => expect(hub.savePlan).toHaveBeenCalledTimes(1));
    const sent = hub.savePlan.mock.calls[0][1] as PlanBody;
    expect(sent.sections[1].minutes).toBe(25);
    expect('minutes' in sent.sections[0]).toBe(false);
    expect('note' in sent.sections[0]).toBe(false);
  });

  it('bản in (kế hoạch bài dạy) có tiến trình, thời lượng, đáp án và ghi chú riêng', async () => {
    hub.plan.mockResolvedValue({id: 'pl1', version: 3, body: PLAN});
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<PlanEditor planId="pl1" catalog={[]} classes={[]} onSaved={() => {}} />);
    const sheet = await screen.findByTestId('plan-print');
    expect(sheet).toHaveTextContent('Kế hoạch bài dạy');
    expect(sheet).toHaveTextContent('Thời lượng: 50 phút');
    expect(sheet).toHaveTextContent('Hoạt động 1: Khởi động (5 phút)');
    expect(sheet).toHaveTextContent('Ghi chú khi dạy: Gọi 2 em dự đoán');
    expect(sheet).toHaveTextContent('Đáp số: L = 20');
    expect(sheet).toHaveTextContent('C. Cùng lúc ✓');
    expect(sheet).toHaveTextContent('Kiến thức trọng tâm: Ném ngang.');
    fireEvent.click(screen.getByTestId('plan-print-btn'));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('nhân bản tạo giáo án mới với mã phần/mục mới, giữ mã kiến thức; xóa phải xác nhận', async () => {
    hub.plan.mockResolvedValue({id: 'pl1', version: 3, body: PLAN});
    hub.createPlan.mockImplementation(async (body: PlanBody) => ({id: 'pl2', version: 1, body}));
    hub.deletePlan.mockResolvedValue({ok: true});
    const onDuplicated = vi.fn();
    const onDeleted = vi.fn();
    render(<PlanEditor planId="pl1" catalog={[]} classes={[]} onSaved={() => {}} onDuplicated={onDuplicated} onDeleted={onDeleted} />);
    fireEvent.click(await screen.findByTestId('plan-duplicate'));
    await waitFor(() => expect(onDuplicated).toHaveBeenCalledWith('pl2'));
    const copy = hub.createPlan.mock.calls[0][0] as PlanBody;
    expect(copy.title).toBe('Bài 12 (bản sao)');
    expect(copy.sections[0].kcs).toEqual(PLAN.sections[0].kcs);
    const ids = (b: PlanBody) => b.sections.flatMap((s) => [s.id, ...s.items.map((i) => i.id)]);
    expect(ids(copy).filter((id) => ids(PLAN).includes(id))).toEqual([]);
    expect(new Set(ids(copyPlan(PLAN))).size).toBe(5);

    fireEvent.click(screen.getByTestId('plan-delete'));
    expect(hub.deletePlan).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('plan-delete-confirm'));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(hub.deletePlan).toHaveBeenCalledWith('pl1');
  });

  it('rời trang khi còn thay đổi chưa lưu thì trình duyệt hỏi lại; giáo án mới còn trống thì không', async () => {
    expect(planTouched(blankPlan())).toBe(false);
    expect(planTouched({...blankPlan(), title: 'Bài 1'})).toBe(true);
    const leave = () => {
      const e = new Event('beforeunload', {cancelable: true});
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    const view = render(<PlanEditor planId={null} catalog={[]} classes={[]} onSaved={() => {}} />);
    expect(leave()).toBe(false);
    fireEvent.change(screen.getByTestId('plan-title'), {target: {value: 'Bài 1'}});
    expect(leave()).toBe(true);
    view.unmount();
    expect(leave()).toBe(false);
  });
});

describe('đang dạy: câu hỏi nhanh soạn sẵn trong giáo án', () => {
  const live = (over: Partial<LiveState> = {}): LiveState => ({...initialLive, status: 'open', boardOnline: true, studentCount: 2, ...over});
  const polls = [{question: 'Viên nào chạm đất trước?', options: ['Thả rơi', 'Ném ngang', 'Cùng lúc']}];

  it('một chạm gửi đúng câu hỏi và phương án; đang có bình chọn mở thì ẩn', () => {
    const send = vi.fn(() => true);
    const view = render(<LiveControl roomId="R1" live={live()} send={send} prompts={[]} pairCode={null} onRepair={() => {}} onEnd={() => {}} planPolls={polls} />);
    const btn = within(screen.getByTestId('plan-polls')).getByTestId('plan-poll');
    expect(btn).toHaveTextContent('Thả rơi · Ném ngang · Cùng lúc');
    fireEvent.click(btn);
    expect(send).toHaveBeenCalledWith({type: 'POLL_START', question: polls[0].question, options: polls[0].options});
    view.rerender(<LiveControl roomId="R1" live={live({poll: {question: 'q', options: ['a', 'b'], open: true}})} send={send} prompts={[]} pairCode={null} onRepair={() => {}} onEnd={() => {}} planPolls={polls} />);
    expect(screen.queryByTestId('plan-polls')).toBeNull();
  });

  it('mất kết nối phòng thì khóa nút; tiết không có giáo án thì không hiện mục này', () => {
    const view = render(<LiveControl roomId="R1" live={live({status: 'reconnecting'})} send={vi.fn()} prompts={[]} pairCode={null} onRepair={() => {}} onEnd={() => {}} planPolls={polls} />);
    expect(screen.getByTestId('plan-poll')).toBeDisabled();
    view.rerender(<LiveControl roomId="R1" live={live()} send={vi.fn()} prompts={[]} pairCode={null} onRepair={() => {}} onEnd={() => {}} />);
    expect(screen.queryByTestId('plan-polls')).toBeNull();
  });
});
