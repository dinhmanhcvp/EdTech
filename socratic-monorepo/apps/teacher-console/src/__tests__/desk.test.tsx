import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';

const hub = vi.hoisted(() => ({
  reviewQueue: vi.fn(), reviewBatch: vi.fn(), review: vi.fn(), streamTeacher: vi.fn(), submissionBlobUrl: vi.fn(),
  assignMany: vi.fn(), practice: vi.fn(), compose: vi.fn(), aiStatus: vi.fn(),
}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hub}));

import {aiAcceptable, fileName, gradebookCsv, gradebookTT22Csv, todos} from '../lib/desk';
import {ReviewInbox} from '../components/ReviewInbox';
import {AssignDialog, defaultDue} from '../components/AssignDialog';
import {PracticePanel} from '../components/PracticePanel';
import type {DeskOverview, Gradebook, QueueItem} from '../lib/hub';
import type {ClassInfo} from '../lib/types';

const classes: ClassInfo[] = [
  {id: 'c1', name: '10A1', grade: '10', subject: 'Vật lý', size: 40, notes: ''},
  {id: 'c2', name: '10A2', grade: '10', subject: 'Vật lý', size: 40, notes: ''},
];
const steps = [{index: 0, latex: 'L = 30', status: 'ok' as const}];
const item = (id: string, over: Partial<QueueItem> = {}): QueueItem => ({
  submissionId: id, runId: 'r1', hubClassId: 'h1', className: '10A1', title: 'Phiếu ném ngang', questionId: 'q3', label: 'Câu 3', questionText: 'Tính tầm xa $L$',
  type: 'essay', key: 'L = 30', studentId: `s-${id}`, studentName: `HS ${id}`, mode: 'photo', answer: 'L = 30', confirmed: ['L = 30'],
  grade: {status: 'GRADED', first_error: null, final_correct: true, steps}, hasPhoto: false, byTeacher: true, createdAt: 1, ...over,
});

describe('bàn làm việc: logic thuần', () => {
  it('sổ điểm → CSV cho Excel tiếng Việt (BOM, dấu ;, phẩy thập phân, ô trống khi chưa có điểm)', () => {
    const gb: Gradebook = {consoleClassId: 'c1', className: '10A1', runs: [{runId: 'r1', title: 'Phiếu 1; ném ngang', kind: 'exercise', openedAt: 1, phase: 'closed', pending: 0, assessment: 'tx'}], tt22: {txRuns: ['r1'], gkRun: null, ckRun: null, minTx: 2, periodsPerYear: 35},
      students: [{studentId: 's1', name: 'An', code: 'HS01', scores: {r1: 7.5}, average: 7.5, missing: 0, tt22: {tx: [7.5, 8], gk: 6.5, ck: 7, tbm: 7.1, notes: []}},
      {studentId: 's2', name: 'Bình', code: '', scores: {r1: null}, average: null, missing: 1, tt22: {tx: [], gk: null, ck: null, tbm: null, notes: ['Thiếu ĐĐGgk']}}]};
    const csv = gradebookCsv(gb);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain('STT;Họ và tên;"Phiếu 1; ném ngang";Điểm trung bình;Số bài chưa có điểm');
    expect(csv).toContain('1;An;7,5;7,5;0');
    expect(csv).toContain('2;Bình;;;1');
    expect(fileName('So-diem', 'Lớp 10A1', new Date(2026, 11, 2))).toBe('So-diem-Lop-10A1-2026-12-02.csv');
    const tt = gradebookTT22Csv(gb);
    expect(tt).toContain('STT;Mã học sinh;Họ và tên;ĐĐGtx1;ĐĐGtx2;ĐĐGgk;ĐĐGck;ĐTBmhk;Ghi chú');
    expect(tt).toContain('1;HS01;An;7,5;8;6,5;7;7,1;');
    expect(tt).toContain('2;;Bình;;;;;;Thiếu ĐĐGgk');
  });

  it('chỉ bài AI đã chấm mới duyệt hàng loạt được', () => {
    const offline = item('b', {grade: {status: 'OFFLINE', steps, first_error: null}});
    const none = item('c', {grade: null});
    expect(aiAcceptable([item('a'), offline, none])).toEqual([{submissionId: 'a', score: 1}]);
  });

  it('việc nên làm xếp theo mức gấp', () => {
    const ov: DeskOverview = {totals: {classes: 3, students: 50, pending: 4, needsSupport: 2}, classes: [
      {consoleClassId: 'c1', hubClassId: 'h1', name: '10A1', grade: '10', subject: '', studentCount: 30, pending: 4, openRuns: 1, runs: 2, progress: 0.5, lastRun: null,
        needsSupport: [{studentId: 's', name: 'An', reasons: []}, {studentId: 't', name: 'Bình', reasons: []}], weakKcs: [{id: 'k', label: 'Ném ngang', mastery: 0.3, students: 20}]},
      {consoleClassId: 'c2', hubClassId: 'h2', name: '10A2', grade: '10', subject: '', studentCount: 20, pending: 0, openRuns: 0, runs: 0, progress: 0, lastRun: null, needsSupport: [], weakKcs: []},
      {consoleClassId: 'c3', hubClassId: 'h3', name: '10A3', grade: '10', subject: '', studentCount: 0, pending: 0, openRuns: 0, runs: 0, progress: 0, lastRun: null, needsSupport: [], weakKcs: []},
    ]};
    expect(todos(ov).map((t) => t.key)).toEqual(['grade', 'practice', 'support', 'assign', 'roster']);
    expect(todos(ov)[0].text).toBe('Chấm 4 bài ở 10A1');
  });

  it('hạn mặc định 21:00 sau 3 ngày', () => {
    const d = new Date(defaultDue(3, new Date(2026, 11, 2, 9, 0)) * 1000);
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([5, 21, 0]);
  });
});

describe('ReviewInbox', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hub.streamTeacher.mockReturnValue(() => {});
    hub.review.mockResolvedValue({status: 'teacher_confirmed'});
    hub.aiStatus.mockResolvedValue({batchApprove: true, thresholds: {n: 200, exact: 0.7, within_quarter: 0.9, qwk: 0.75}, evaluation: null});
  });

  it('chưa đo chất lượng AI: không có nút duyệt hàng loạt, nói rõ lý do', async () => {
    hub.aiStatus.mockResolvedValue({batchApprove: false, thresholds: {n: 200, exact: 0.7, within_quarter: 0.9, qwk: 0.75}, evaluation: null});
    hub.reviewQueue.mockResolvedValue([item('a')]);
    render(<ReviewInbox classes={classes} />);
    expect(await screen.findByTestId('inbox-batch-locked')).toHaveTextContent('200 bài');
    expect(screen.queryByTestId('inbox-accept-all')).not.toBeInTheDocument();
  });

  it('phím tắt: 3 = nửa điểm, tự sang bài kế; A nhận gợi ý AI', async () => {
    hub.reviewQueue.mockResolvedValue([item('a'), item('b', {className: '10A2', grade: {status: 'GRADED', first_error: 0, steps: [...steps, {index: 1, latex: 'x', status: 'error'}]}})]);
    render(<ReviewInbox classes={classes} />);
    expect(await screen.findAllByTestId('inbox-item')).toHaveLength(2);
    expect(screen.getByTestId('inbox-count')).toHaveTextContent('2 bài chờ duyệt');
    fireEvent.keyDown(window, {key: '3'});
    await waitFor(() => expect(hub.review).toHaveBeenCalledWith('a', 0.5));
    await waitFor(() => expect(screen.getAllByTestId('inbox-item')).toHaveLength(1));
    fireEvent.keyDown(window, {key: 'a'});
    await waitFor(() => expect(hub.review).toHaveBeenLastCalledWith('b', 0)); // bước sai đầu tiên là bước 1 → gợi ý 0
    expect(await screen.findByTestId('inbox-empty')).toBeInTheDocument();
  });

  it('duyệt theo gợi ý AI: xem danh sách rồi xác nhận, bài chỉ máy kiểm giữ lại', async () => {
    hub.reviewQueue.mockResolvedValueOnce([item('a'), item('b', {grade: {status: 'OFFLINE', steps, first_error: null}})]).mockResolvedValue([item('b', {grade: {status: 'OFFLINE', steps, first_error: null}})]);
    hub.reviewBatch.mockResolvedValue({done: ['a'], failed: []});
    render(<ReviewInbox classes={classes} />);
    fireEvent.click(await screen.findByTestId('inbox-accept-all'));
    expect(within(screen.getByTestId('inbox-confirm')).getByText(/HS a/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('inbox-confirm-yes'));
    await waitFor(() => expect(hub.reviewBatch).toHaveBeenCalledWith([{submissionId: 'a', score: 1}], 'ai'));
    expect(await screen.findByText(/Đã duyệt 1 bài theo gợi ý AI/)).toBeInTheDocument();
    expect(screen.queryByTestId('inbox-accept-all')).not.toBeInTheDocument();
  });

  it('lọc theo lớp', async () => {
    hub.reviewQueue.mockResolvedValue([]);
    render(<ReviewInbox classes={classes} />);
    await screen.findByTestId('inbox-empty');
    fireEvent.change(screen.getByTestId('inbox-class'), {target: {value: 'c2'}});
    await waitFor(() => expect(hub.reviewQueue).toHaveBeenLastCalledWith('c2'));
  });
});

describe('AssignDialog', () => {
  it('giao cho nhiều lớp, bài về nhà có hạn, hiện mã từng lớp', async () => {
    hub.assignMany.mockResolvedValue({runs: [
      {consoleClassId: 'c1', className: '10A1', runId: 'r1', code: 'AAA111', url: '', phase: 'homework', dueAt: 1, classHasStudents: true},
      {consoleClassId: 'c2', className: '10A2', runId: 'r2', code: 'BBB222', url: '', phase: 'homework', dueAt: 1, classHasStudents: false},
    ]});
    render(<AssignDialog assignmentId="a1" title="Phiếu" classes={classes} onClose={() => {}} />);
    expect(screen.getByTestId('assign-submit')).toBeDisabled();
    fireEvent.click(screen.getByText('Chọn mọi lớp'));
    fireEvent.click(screen.getByTestId('assign-submit'));
    await waitFor(() => expect(hub.assignMany).toHaveBeenCalled());
    const [aid, ids, due, assessment, reveal] = hub.assignMany.mock.calls[0];
    expect(assessment).toBe('tx');
    expect(reveal).toBe('auto');
    expect(aid).toBe('a1');
    expect(ids).toEqual(['c1', 'c2']);
    expect(due).toBeGreaterThan(Date.now() / 1000);
    expect(await screen.findByTestId('assign-done')).toHaveTextContent('AAA111');
    expect(screen.getByTestId('assign-done')).toHaveTextContent('lớp chưa có học sinh');
  });
});

describe('PracticePanel', () => {
  it('kiến thức yếu → bỏ bớt câu → tạo phiếu và giao về nhà một chạm', async () => {
    hub.practice.mockResolvedValue({className: '10A1', subject: 'PHYSICS', weakKcs: [{id: 'k', label: 'Ném ngang', mastery: 0.32, students: 30}], chosen: [{id: 'k', label: 'Ném ngang'}], unmatched: [],
      questions: [{id: 'q1', type: 'short', text: 'Tầm xa?', answer: '30', level: 'vd', kcLabel: 'Ném ngang'}, {id: 'q2', type: 'choice', text: 'Chọn', options: ['a', 'b'], answer: '0', level: 'th', kcLabel: 'Ném ngang'}]});
    hub.compose.mockResolvedValue({id: 'asg-1', pages: 1, questions: 1});
    hub.assignMany.mockResolvedValue({runs: [{consoleClassId: 'c1', className: '10A1', runId: 'r1', code: 'XYZ789', url: '', phase: 'homework', dueAt: 1, classHasStudents: true}]});
    render(<PracticePanel consoleClassId="c1" className="10A1" onClose={() => {}} />);
    expect(await screen.findByText(/Ném ngang \(32%\)/)).toBeInTheDocument();
    fireEvent.click(within(screen.getAllByTestId('practice-q')[1]).getByText('Bỏ'));
    fireEvent.click(screen.getByTestId('practice-make'));
    await waitFor(() => expect(hub.compose).toHaveBeenCalled());
    expect(hub.compose.mock.calls[0][0].questions.map((q: {id: string}) => q.id)).toEqual(['q1']);
    expect(hub.assignMany.mock.calls[0][1]).toEqual(['c1']);
    expect(await screen.findByTestId('practice-done')).toHaveTextContent('XYZ789');
  });
});


describe('AssignDialog: đáp án cho học sinh', () => {
  it('chọn "chờ thầy cô công bố" thì gửi reveal = no', async () => {
    hub.assignMany.mockResolvedValue({runs: [{consoleClassId: 'c1', className: '10A1', runId: 'r1', code: 'AAA111', url: '', phase: 'in_class', dueAt: null, classHasStudents: true}]});
    render(<AssignDialog assignmentId="a1" title="Đề" classes={classes} onClose={() => {}} />);
    fireEvent.click(screen.getByText('Chọn mọi lớp'));
    fireEvent.change(screen.getByTestId('assign-reveal'), {target: {value: 'no'}});
    fireEvent.click(screen.getByTestId('assign-submit'));
    await waitFor(() => expect(hub.assignMany).toHaveBeenCalled());
    expect(hub.assignMany.mock.calls[0][4]).toBe('no');
  });
});

describe('phản hồi sau khi đóng vai giáo viên', () => {
  it('giao xong chép được lời nhắn gửi nhóm lớp (tên bài, link, mã)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {clipboard: {writeText}});
    hub.assignMany.mockResolvedValue({runs: [{consoleClassId: 'c1', className: '10A1', runId: 'r1', code: 'AB74SVV5', url: 'https://hs.example/a/AB74SVV5', phase: 'homework', dueAt: null, classHasStudents: true}]});
    render(<AssignDialog assignmentId="a1" title="Phiếu ném ngang" classes={classes} onClose={() => {}} />);
    fireEvent.click(screen.getByText('Chọn mọi lớp'));
    fireEvent.click(screen.getByTestId('assign-submit'));
    fireEvent.click(await screen.findByTestId('assign-copy'));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).toContain('Lớp 10A1: bài "Phiếu ném ngang"');
    expect(writeText.mock.calls[0][0]).toContain('https://hs.example/a/AB74SVV5');
    expect(await screen.findByText('Đã chép')).toBeInTheDocument();
  });
});
