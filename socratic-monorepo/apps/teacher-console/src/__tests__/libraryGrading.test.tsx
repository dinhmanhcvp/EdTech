import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';

const hub = vi.hoisted(() => ({
  resource: vi.fn(), runMetrics: vi.fn(), runSubmissions: vi.fn(), streamTeacher: vi.fn(), submissionBlobUrl: vi.fn(),
  teacherPhoto: vi.fn(), regrade: vi.fn(), reviewLines: vi.fn(), planSlides: vi.fn(), pageBlobUrl: vi.fn(),
}));
vi.mock('../lib/hub', async () => ({...(await vi.importActual<typeof import('../lib/hub')>('../lib/hub')), hub}));

import {addToCart, levelCounts, moveInCart, pickMatrix, suggestScore} from '../lib/bank';
import {shelfBooks} from '../lib/library';
import {StepGradeView} from '../components/StepGradeView';
import {NotebookGrader, cellState} from '../components/NotebookGrader';
import {PlanSlides} from '../components/PlanSlides';
import {MathText, splitMath} from '../components/MathText';
import type {BankQuestion, GridRow, LibraryBookRef} from '../lib/hub';

const q = (id: string, level: 'nb' | 'th' | 'vd'): BankQuestion => ({id, type: 'short', text: id, answer: '1', level});

describe('kho bài tập: logic thuần', () => {
  it('bốc đề theo ma trận: đúng số câu mỗi mức, không trùng giỏ, cùng hạt giống cùng đề, báo mức thiếu', () => {
    const pool = [q('a', 'nb'), q('b', 'nb'), q('c', 'nb'), q('d', 'th'), q('e', 'th'), q('f', 'vd')];
    const one = pickMatrix(pool, {nb: 2, th: 1, vd: 2}, 42, ['a']);
    expect(one.picked.filter((x) => x.level === 'nb')).toHaveLength(2);
    expect(one.picked.map((x) => x.id)).not.toContain('a');
    expect(one.short).toEqual({vd: 1});
    expect(pickMatrix(pool, {nb: 2, th: 1, vd: 2}, 42, ['a']).picked.map((x) => x.id)).toEqual(one.picked.map((x) => x.id));
  });

  it('giỏ: thêm bỏ trùng, đổi chỗ, đếm theo mức', () => {
    const cart = addToCart([q('a', 'nb')], [q('a', 'nb'), q('b', 'vd')]);
    expect(cart.map((x) => x.id)).toEqual(['a', 'b']);
    expect(moveInCart(cart, 'b', -1).map((x) => x.id)).toEqual(['b', 'a']);
    expect(moveInCart(cart, 'a', -1)).toBe(cart);
    expect(levelCounts(cart)).toEqual({nb: 1, th: 0, vd: 1});
  });

  it('gợi ý điểm từ kết quả chấm từng bước', () => {
    const steps = [0, 1, 2, 3].map((i) => ({index: i, latex: '', status: 'ok' as const}));
    expect(suggestScore(null)).toBeNull();
    expect(suggestScore({status: 'OFFLINE', steps, first_error: null})).toBeNull(); // chỉ máy kiểm: giáo viên tự quyết
    expect(suggestScore({status: 'GRADED', steps, first_error: null, final_correct: true})).toBe(1);
    expect(suggestScore({status: 'GRADED', steps, first_error: 2})).toBe(0.5);
    expect(suggestScore({status: 'GRADED', steps, first_error: 0})).toBe(0);
  });

  it('kệ thư viện: đếm bài, câu; tìm theo tên bài', () => {
    const books: LibraryBookRef[] = [{id: 'phys10', subject: 'PHYSICS', grade: '10', title: 'Vật lí 10', series: '', chapters: [
      {title: 'Động học', lessons: [{id: 'l1', title: 'Rơi tự do', questionCount: 3, sims: [], templates: []}, {id: 'l2', title: 'Ném ngang', questionCount: 2, sims: [], templates: []}]}]}];
    const [b] = shelfBooks(books);
    expect(b.meta).toBe('1 chương · 2 bài · 5 câu');
    expect(b.group).toBe('PHYSICS');
    expect(b.search).toContain('ném ngang');
  });
});

describe('StepGradeView', () => {
  it('tô màu từng bước, đánh dấu lỗi gốc, hiện giải thích và bước máy kiểm', () => {
    render(<StepGradeView lines={[]} grade={{status: 'GRADED', summary: 'Sai khi chuyển vế', first_error: 1, steps: [
      {index: 0, latex: 'x + 3 = 5', status: 'ok'},
      {index: 1, latex: 'x = 8', status: 'error', explain: 'Chuyển vế phải đổi dấu', fix: 'x = 5 − 3', source: 'machine'},
      {index: 2, latex: 'Vậy x = 8', status: 'carry'},
    ]}} />);
    const steps = screen.getAllByTestId('step');
    expect(steps.map((s) => s.getAttribute('data-status'))).toEqual(['ok', 'error', 'carry']);
    expect(within(steps[1]).getByText('lỗi gốc')).toBeInTheDocument();
    expect(within(steps[1]).getByText('máy kiểm')).toBeInTheDocument();
    expect(within(steps[1]).getByText('Chuyển vế phải đổi dấu')).toBeInTheDocument();
    expect(screen.getByText(/Sai khi chuyển vế/)).toBeInTheDocument();
  });

  it('chưa có kết quả: hiện dòng bài làm và trạng thái AI đang chấm', () => {
    render(<StepGradeView lines={['x = 2']} grade={null} pending />);
    expect(screen.getByTestId('step-grade-empty')).toHaveTextContent('AI đang chấm');
  });
});

const resource = {id: 'a1', teacherId: 't', version: 1, title: 'PT', subject: 'MATH', kind: 'exercise', source: 'bank', pages: [], body: {title: 'PT', subject: 'MATH', kind: 'exercise', questions: [
  {id: 'q1', type: 'choice', label: 'Câu 1', text: 'Chọn', options: ['a', 'b'], answer: '0', kcs: []},
  {id: 'q2', type: 'essay', label: 'Câu 2', text: 'Giải x + 3 = 5', answer: 'x = 2', kcs: []},
]}};
const metrics = {runId: 'run-1', questions: [], students: [{studentId: 's1', name: 'Lan', score10: null, pending: 0, done: 0}, {studentId: 's2', name: 'Minh', score10: null, pending: 0, done: 0}]};
const row = (over: Partial<GridRow> = {}): GridRow => ({submissionId: 'sub-1', studentId: 's1', name: 'Lan', questionId: 'q2', mode: 'photo', status: 'pending_teacher', score: null, attempt: 1, phase: 'homework',
  answer: 'x = 8', confirmed: ['x + 3 = 5', 'x = 8'], ocr: null, hasPhoto: true, byTeacher: true,
  grade: {status: 'GRADED', first_error: 1, summary: 'Sai bước 2', steps: [{index: 0, latex: 'x + 3 = 5', status: 'ok'}, {index: 1, latex: 'x = 8', status: 'error'}]}, ...over});

describe('NotebookGrader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hub.resource.mockResolvedValue(resource);
    hub.runMetrics.mockResolvedValue(metrics);
    hub.runSubmissions.mockResolvedValue([]);
    hub.streamTeacher.mockReturnValue(() => {});
    hub.submissionBlobUrl.mockResolvedValue('blob:x');
  });

  it('trạng thái ô', () => {
    expect(cellState(undefined)).toBe('none');
    expect(cellState(row({grade: null}))).toBe('grading');
    expect(cellState(row())).toBe('pending');
    expect(cellState(row({status: 'teacher_confirmed', score: 1}))).toBe('done');
  });

  it('bỏ câu trắc nghiệm, chụp vở gửi đúng học sinh và câu', async () => {
    hub.teacherPhoto.mockResolvedValue({submissionId: 'sub-1', status: 'pending_teacher', lines: ['x + 3 = 5'], ocr: true});
    render(<NotebookGrader runId="run-1" assignmentId="a1" />);
    await screen.findByTestId('notebook-grader');
    expect(screen.getAllByTestId('grader-question').map((b) => b.textContent)).toEqual(['Câu 2']);
    const file = new File(['x'], 'vo.jpg', {type: 'image/jpeg'});
    fireEvent.change(screen.getByTestId('grader-file'), {target: {files: [file]}});
    await waitFor(() => expect(hub.teacherPhoto).toHaveBeenCalledWith('run-1', 's1', 'q2', file));
    expect(await screen.findByText(/Đã đọc 1 dòng/)).toBeInTheDocument();
  });

  it('xem từng bước, sửa dòng rồi chấm lại, chọn điểm thì duyệt kèm dòng đã sửa và sang bạn kế tiếp', async () => {
    hub.runSubmissions.mockResolvedValue([row()]);
    hub.regrade.mockResolvedValue({});
    hub.reviewLines.mockResolvedValue({status: 'teacher_confirmed'});
    render(<NotebookGrader runId="run-1" assignmentId="a1" />);
    expect(await screen.findByTestId('step-grade')).toBeInTheDocument();
    expect(screen.getByTestId('grader-score-0.5')).toHaveAttribute('title', 'AI gợi ý mức này'); // lỗi ở bước 2/2 → ½
    const box = screen.getByTestId('grader-lines') as HTMLTextAreaElement;
    expect(box.value).toBe('x + 3 = 5\nx = 8');
    fireEvent.change(box, {target: {value: 'x + 3 = 5\nx = 2'}});
    fireEvent.click(screen.getByTestId('grader-regrade'));
    await waitFor(() => expect(hub.regrade).toHaveBeenCalledWith('sub-1', ['x + 3 = 5', 'x = 2']));
    fireEvent.click(screen.getByTestId('grader-score-1'));
    await waitFor(() => expect(hub.reviewLines).toHaveBeenCalled());
    expect(hub.reviewLines.mock.calls[0][0]).toBe('sub-1');
    expect(hub.reviewLines.mock.calls[0][1]).toBe(1);
    await waitFor(() => expect(screen.getAllByTestId('grader-student')[1]).toHaveAttribute('aria-pressed', 'true'));
  });

  it('bài chỉ có trắc nghiệm: không cần chụp vở', async () => {
    hub.resource.mockResolvedValue({...resource, body: {...resource.body, questions: [resource.body.questions[0]]}});
    render(<NotebookGrader runId="run-1" assignmentId="a1" />);
    expect(await screen.findByTestId('grader-no-essay')).toBeInTheDocument();
  });
});

describe('PlanSlides', () => {
  it('tạo slide từ giáo án đã lưu, có AI, hiện hình thu nhỏ và liên kết tài nguyên', async () => {
    hub.planSlides.mockResolvedValue({id: 'asg-9', pages: 2, source: 'gemini', slides: [{kind: 'title', title: 'Ném ngang'}, {kind: 'end', title: 'Tổng kết'}]});
    hub.pageBlobUrl.mockResolvedValue('blob:s');
    render(<PlanSlides planId="p1" onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText('Khối lớp'), {target: {value: '10'}});
    fireEvent.click(screen.getByTestId('plan-slides-make'));
    expect(await screen.findByTestId('plan-slides-done')).toHaveTextContent('Đã lưu 2 slide');
    expect(hub.planSlides).toHaveBeenCalledWith('p1', true, '10');
    expect(screen.getByRole('link', {name: 'Mở slide'})).toHaveAttribute('href', '/resources/asg-9');
    await waitFor(() => expect(hub.pageBlobUrl).toHaveBeenCalledWith('asg-9', 1));
  });
});

describe('MathText', () => {
  it('tách và vẽ công thức xen giữa câu bằng KaTeX, phần chữ giữ nguyên', () => {
    expect(splitMath('Cho $v = v_0 + at$ và \\(x^2\\).')).toEqual([
      {math: false, s: 'Cho '}, {math: true, s: 'v = v_0 + at'}, {math: false, s: ' và '}, {math: true, s: 'x^2'}, {math: false, s: '.'},
    ]);
    const {container} = render(<p><MathText text="Động năng $\\frac{1}{2}mv^2$ (J)" /></p>);
    expect(screen.getAllByTestId('math-inline')).toHaveLength(1);
    expect(container.textContent).toContain('Động năng');
    expect(container.textContent).not.toContain('$');
  });
});

describe('bảng đặc tả xem trước', () => {
  it('gom giỏ theo bài và mức độ', async () => {
    const {specPreview} = await import('../lib/bank');
    const rows = specPreview([
      {id: 'a', type: 'choice', text: 'a', level: 'nb', lessonTitle: 'Rơi tự do'},
      {id: 'b', type: 'truefalse', text: 'b', level: 'th', lessonTitle: 'Rơi tự do'},
      {id: 'c', type: 'essay', text: 'c', kcLabel: 'Ném ngang'},
    ]);
    expect(rows).toEqual([{topic: 'Rơi tự do', nb: 1, th: 1, vd: 0, total: 2}, {topic: 'Ném ngang', nb: 0, th: 1, vd: 0, total: 1}]);
  });
});
