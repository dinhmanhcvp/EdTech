import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';

vi.mock('next/navigation', () => ({useRouter: () => ({replace: vi.fn(), push: vi.fn()}), usePathname: () => '/plans'}));
vi.mock('next/link', () => ({default: ({href, children, ...rest}: any) => <a href={href} {...rest}>{children}</a>}));

const hub = vi.hoisted(() => ({linkClass: vi.fn(), plan: vi.fn(), createPlan: vi.fn(), savePlan: vi.fn(), deletePlan: vi.fn(), planTemplates: vi.fn(), planTemplate: vi.fn(), draftPlan: vi.fn(), assistSection: vi.fn(), sectionMetrics: vi.fn(), suggest: vi.fn(), applySuggestion: vi.fn()}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hub}));

import {setToken} from '../lib/api';
import type {PlanBody} from '../lib/hub';
import {initialLive, type LiveState} from '../lib/live';
import {byTeachingOrder, fromLocalInput, nextPlanned, periodInput, scheduleLabel, toLocalInput} from '../lib/periods';
import type {Period} from '../lib/types';
import {LiveControl} from '../components/LiveControl';
import {PeriodPrep} from '../components/PeriodPrep';
import {PlanEditor, blankPlan, copyPlan, planTouched} from '../components/PlanEditor';
import {PlanStart} from '../components/PlanStart';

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

describe('bắt đầu giáo án: AI soạn nháp, thư viện mẫu, trang trắng', () => {
  const TEMPLATES = [{id: 't1', title: 'Chuyển động ném ngang', subject: 'PHYSICS' as const, grade: '10', minutes: 45, sections: 4}, {id: 't2', title: 'Cấp số cộng', subject: 'MATH' as const, grade: '11', minutes: 45, sections: 4}];

  it('AI soạn nháp: gửi tên bài, môn, lớp, thời lượng, yêu cầu; có bản nháp thì mở trình soạn', async () => {
    hub.planTemplates.mockResolvedValue(TEMPLATES);
    hub.draftPlan.mockResolvedValue({body: PLAN, source: 'gemini'});
    const onStart = vi.fn();
    render(<PlanStart onStart={onStart} />);
    expect(screen.getByTestId('draft-submit')).toBeDisabled();
    fireEvent.change(screen.getByTestId('draft-title'), {target: {value: '  Chuyển động ném  '}});
    fireEvent.change(screen.getByTestId('draft-subject'), {target: {value: 'PHYSICS'}});
    fireEvent.change(screen.getByTestId('draft-request'), {target: {value: 'lớp yếu vectơ'}});
    fireEvent.submit(screen.getByTestId('draft-form'));
    await waitFor(() => expect(onStart).toHaveBeenCalledWith(PLAN, 'ai'));
    expect(hub.draftPlan).toHaveBeenCalledWith({title: 'Chuyển động ném', subject: 'PHYSICS', grade: '10', minutes: 45, request: 'lớp yếu vectơ'});
  });

  it('AI chưa sẵn sàng: nói rõ, không mở bản nháp rỗng; vẫn dùng được mẫu và trang trắng', async () => {
    hub.planTemplates.mockResolvedValue(TEMPLATES);
    hub.draftPlan.mockResolvedValue({body: null, source: 'offline', note: 'AI chưa sẵn sàng.'});
    hub.planTemplate.mockResolvedValue(PLAN);
    const onStart = vi.fn();
    render(<PlanStart onStart={onStart} />);
    fireEvent.change(screen.getByTestId('draft-title'), {target: {value: 'Bài 1'}});
    fireEvent.submit(screen.getByTestId('draft-form'));
    expect(await screen.findByTestId('draft-note')).toHaveTextContent('AI chưa sẵn sàng.');
    expect(onStart).not.toHaveBeenCalled();

    expect(await screen.findAllByTestId('template-item')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', {name: 'Toán'}));
    expect(screen.getAllByTestId('template-item')).toHaveLength(1);
    expect(screen.getByTestId('template-item')).toHaveTextContent('Cấp số cộng');
    expect(screen.getByTestId('template-item')).toHaveTextContent('Toán 11 · 4 phần · 45 phút');
    fireEvent.click(screen.getByTestId('template-use'));
    await waitFor(() => expect(onStart).toHaveBeenCalledWith(PLAN, 'template'));
    expect(hub.planTemplate).toHaveBeenCalledWith('t2');
    fireEvent.click(screen.getByTestId('start-blank'));
    expect(onStart).toHaveBeenLastCalledWith(null, null);
  });

  it('bản nháp AI mở trong trình soạn chưa lưu, có lời nhắc kiểm tra; lưu tạo giáo án mới', async () => {
    hub.createPlan.mockImplementation(async (body: PlanBody) => ({id: 'pl9', version: 1, body}));
    const onSaved = vi.fn();
    render(<PlanEditor planId={null} initial={PLAN} origin="ai" catalog={[]} classes={[]} onSaved={onSaved} />);
    expect(screen.getByTestId('plan-origin')).toHaveTextContent('Bản nháp do AI soạn, chưa lưu');
    expect(screen.getByTestId('plan-title')).toHaveValue('Bài 12');
    expect(screen.getAllByTestId('plan-section')).toHaveLength(2);
    fireEvent.click(screen.getByTestId('plan-save'));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('pl9'));
    expect((hub.createPlan.mock.calls[0][0] as PlanBody).sections[1].items).toHaveLength(2);
    expect(screen.queryByTestId('plan-origin')).toBeNull();
  });
});

describe('AI soạn giúp từng phần (không cần lưu trước)', () => {
  it('xin bài tập: đề xuất hiện ra, bấm Thêm mới vào phần; xin mục tiêu: bấm Dùng mới ghi', async () => {
    hub.assistSection.mockResolvedValueOnce({items: [{id: 'n1', type: 'problem', text: 'Tính thời gian rơi', answer: 't = 2'}, {id: 'n2', type: 'problem', text: 'Tính tầm xa'}], source: 'gemini'});
    render(<PlanEditor planId={null} initial={PLAN} origin="template" catalog={[]} classes={[]} onSaved={() => {}} />);
    const second = screen.getAllByTestId('plan-section')[1];
    fireEvent.click(within(second).getByTestId('ai-help-problem'));
    const offers = await within(second).findAllByTestId('ai-help-item');
    expect(offers).toHaveLength(2);
    expect(offers[0]).toHaveTextContent('Tính thời gian rơi (đáp số: t = 2)');
    expect(hub.assistSection).toHaveBeenCalledWith({want: 'problem', title: 'Bài 12', subject: 'PHYSICS', section: PLAN.sections[1]});
    expect(within(second).getAllByTestId('plan-item')).toHaveLength(2);
    fireEvent.click(within(offers[0]).getByTestId('ai-help-add'));
    expect(within(second).getAllByTestId('plan-item')).toHaveLength(3);
    expect(within(second).getAllByTestId('ai-help-item')).toHaveLength(1);

    hub.assistSection.mockResolvedValueOnce({items: [], objective: 'Tính được tầm xa của vật ném ngang.', source: 'gemini'});
    fireEvent.click(within(second).getByTestId('ai-help-objective'));
    expect(await within(second).findByTestId('ai-help-objective-offer')).toHaveTextContent('Tính được tầm xa');
    expect(within(second).getByPlaceholderText(/Mục tiêu của phần này/)).toHaveValue('');
    fireEvent.click(within(second).getByTestId('ai-help-use-objective'));
    expect(within(second).getByPlaceholderText(/Mục tiêu của phần này/)).toHaveValue('Tính được tầm xa của vật ném ngang.');
  });

  it('AI chưa sẵn sàng hoặc lỗi mạng: báo ngay tại phần đó, không thêm gì', async () => {
    hub.assistSection.mockResolvedValueOnce({items: [], source: 'offline', note: 'AI chưa sẵn sàng.'});
    render(<PlanEditor planId={null} initial={PLAN} catalog={[]} classes={[]} onSaved={() => {}} />);
    const first = screen.getAllByTestId('plan-section')[0];
    fireEvent.click(within(first).getByTestId('ai-help-poll'));
    expect(await within(first).findByTestId('ai-help-note')).toHaveTextContent('AI chưa sẵn sàng.');
    expect(within(first).queryByTestId('ai-help-item')).toBeNull();
    expect(within(first).getAllByTestId('plan-item')).toHaveLength(1);
  });
});
