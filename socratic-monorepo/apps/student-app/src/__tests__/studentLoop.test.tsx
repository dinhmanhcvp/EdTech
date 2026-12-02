import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom/vitest';
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react';

const api = vi.hoisted(() => ({
  login: vi.fn(), byCode: vi.fn(), answer: vi.fn(), uploadPhoto: vi.fn(), confirm: vi.fn(), myAssignments: vi.fn(), myResources: vi.fn(),
  myPeriods: vi.fn(), pageUrl: vi.fn(), submissionUrl: vi.fn(), mySubmission: vi.fn(), parentReport: vi.fn(), review: vi.fn(), example: vi.fn(),
}));
vi.mock('../utils/hubApi', async () => ({...(await vi.importActual<typeof import('../utils/hubApi')>('../utils/hubApi')), hubApi: api}));
vi.mock('../components/companion/LessonChat', () => ({LessonChat: ({source}: {source?: {runId: string}}) => <div data-testid="lesson-chat">{source?.runId}</div>}));

import {HubApiError, saveStudent} from '../utils/hubApi';
import {pendingAnswers, saveDraft} from '../utils/outbox';
import {countdown, dueLabel, fmtScore} from '../utils/hubFormat';
import {AssignmentPage} from '../components/hub/AssignmentPage';
import {HubHome} from '../components/hub/HubHome';

const STUDENT = {token: 'tok', student: {id: 's-1', name: 'Lan', classId: 'cc', className: '10A3'}};
const Q = {
  choice: {id: 'q1', type: 'choice', label: 'Câu 1', text: 'Nghiệm của $2x=4$ là', options: ['1', '2', '3', '4'], kcs: []},
  short: {id: 'q2', type: 'short', label: 'Câu 2', text: 'Thả rơi vật, g = 9,8 m/s². Vận tốc sau 2 s là bao nhiêu (m/s)?', kcs: []},
  essay: {id: 'q3', type: 'essay', label: 'Câu 3', text: 'Một vật ném ngang từ độ cao 45 m. Tính tầm xa.', kcs: []},
};
const RUN = {
  runId: 'run-1', phase: 'homework', dueAt: Date.now() / 1000 + 5 * 3600, id: 'asg-1', version: 1, title: 'Bài về nhà', subject: 'PHYSICS', kind: 'exercise',
  pages: [], examMode: false, assessment: 'tx', attemptLimits: {choice: 2, truefalse: 2, short: 3},
  body: {title: 'x', subject: 'PHYSICS', kind: 'exercise', questions: [Q.choice, Q.short, Q.essay]}, mine: {},
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  saveStudent(STUDENT);
});

describe('định dạng cho học sinh', () => {
  it('điểm dùng dấu phẩy, hạn nộp có thứ và đếm ngược', () => {
    expect(fmtScore(7.5)).toBe('7,5');
    expect(fmtScore(10)).toBe('10');
    const now = new Date(2026, 11, 2, 9, 0).getTime();
    expect(dueLabel(new Date(2026, 11, 5, 11, 5).getTime() / 1000, now)).toBe('11:05 Thứ Bảy 5/12');
    expect(countdown(now / 1000 + 2 * 86400 + 3 * 3600, now)).toEqual({text: 'còn 2 ngày 3 giờ', urgent: false, overdue: false});
    expect(countdown(now / 1000 + 90 * 60, now)).toEqual({text: 'còn 1 giờ 30 phút', urgent: true, overdue: false});
    expect(countdown(now / 1000 - 1, now).overdue).toBe(true);
  });
});

describe('trang làm bài', () => {
  it('hiện hạn nộp, công thức trong $…$, câu đã chọn và số lần còn lại; hết lượt thì khóa', async () => {
    api.byCode.mockResolvedValue({...RUN, mine: {q1: {status: 'graded', score: 0, attempt: 1, answer: '0', attemptsLeft: 1}}});
    api.answer.mockResolvedValue({submissionId: 's2', status: 'graded', score: 0, attempt: 2, attemptsLeft: 0});
    render(<AssignmentPage code="CODE1234" />);
    const q1 = await screen.findByTestId('q-q1');
    expect(screen.getByTestId('due-line')).toHaveTextContent(/Hạn nộp .* còn [45] giờ/);
    expect(within(q1).getByTestId('qtext-math')).toBeInTheDocument(); // $2x=4$ vẽ bằng KaTeX
    expect(within(q1).getByText('A. 1')).toHaveAttribute('aria-pressed', 'true');
    expect(within(q1).getByText(/Em còn 1 lần thử/)).toBeInTheDocument();
    expect(screen.getByTestId('progress')).toHaveTextContent('Đã làm 1/3 câu');
    fireEvent.click(within(q1).getByText('A. 1')); // bấm lại đáp án đang chọn: không gửi
    expect(api.answer).not.toHaveBeenCalled();
    fireEvent.click(within(q1).getByText('C. 3'));
    await waitFor(() => expect(within(q1).getByText(/Đã hết lượt thử/)).toBeInTheDocument());
    expect(within(q1).getByText('B. 2')).toBeDisabled();
  });

  it('đề kiểm tra: không báo đúng sai, ghi "Đã lưu", được đổi câu trả lời', async () => {
    api.byCode.mockResolvedValue({...RUN, kind: 'exam', examMode: true, attemptLimits: {}, mine: {q1: {status: 'graded', score: null, attempt: 3, answer: '2', attemptsLeft: null, hidden: true}}});
    api.answer.mockResolvedValue({submissionId: 's4', status: 'graded', score: null, attempt: 4, attemptsLeft: null, hidden: true});
    render(<AssignmentPage code="CODE1234" />);
    const q1 = await screen.findByTestId('q-q1');
    expect(screen.getByTestId('mode-note')).toHaveTextContent('kết quả hiện sau khi thầy cô thu bài');
    expect(within(q1).getByText('Đã lưu')).toBeInTheDocument();
    expect(within(q1).queryByText('Sai')).toBeNull();
    fireEvent.click(within(q1).getByText('B. 2'));
    await waitFor(() => expect(api.answer).toHaveBeenCalledWith('run-1', expect.objectContaining({choice: 1})));
    expect(within(q1).getByText('B. 2')).toHaveAttribute('aria-pressed', 'true');
  });

  it('mất mạng: câu trả lời vào hàng chờ, có mạng lại thì tự gửi với đúng mã yêu cầu cũ', async () => {
    api.byCode.mockResolvedValue(RUN);
    api.answer.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(<AssignmentPage code="CODE1234" />);
    const q2 = await screen.findByTestId('q-q2');
    fireEvent.change(within(q2).getByTestId('short-input'), {target: {value: '19,6'}});
    fireEvent.click(within(q2).getByTestId('short-submit'));
    expect(await screen.findByTestId('offline-banner')).toHaveTextContent('1 câu trả lời chưa gửi được');
    expect(within(q2).getByTestId('q-queued')).toBeInTheDocument();
    const [pending] = pendingAnswers('run-1');
    expect(pending).toMatchObject({questionId: 'q2', text: '19,6'});
    api.answer.mockResolvedValueOnce({submissionId: 's1', status: 'graded', score: 1, attempt: 1, attemptsLeft: 0});
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(screen.queryByTestId('offline-banner')).toBeNull());
    expect(api.answer).toHaveBeenLastCalledWith('run-1', expect.objectContaining({requestId: pending.requestId, text: '19,6'}));
    expect(within(q2).getByText('Chính xác!')).toBeInTheDocument();
    expect(pendingAnswers()).toEqual([]);
  });

  it('máy chủ từ chối (hết lượt) thì báo lỗi, không giữ trong hàng chờ', async () => {
    api.byCode.mockResolvedValue(RUN);
    api.answer.mockRejectedValue(new HubApiError('Em đã dùng hết số lần trả lời câu này.', 409));
    render(<AssignmentPage code="CODE1234" />);
    fireEvent.click(within(await screen.findByTestId('q-q1')).getByText('B. 2'));
    expect(await screen.findByText('Em đã dùng hết số lần trả lời câu này.')).toBeInTheDocument();
    expect(pendingAnswers()).toEqual([]);
  });

  it('đáp số đang gõ dở được giữ khi tải lại trang', async () => {
    saveDraft('run-1', 'q2', '19,');
    api.byCode.mockResolvedValue(RUN);
    render(<AssignmentPage code="CODE1234" />);
    expect(within(await screen.findByTestId('q-q2')).getByTestId('short-input')).toHaveValue('19,');
  });

  it('lớp chưa bật AI đọc vở: em gõ lại các bước (không bắt buộc) rồi nộp ảnh', async () => {
    api.byCode.mockResolvedValue(RUN);
    api.uploadPhoto.mockResolvedValue({photoId: 'p1', lines: [], uncertain: [], aiDisabled: true});
    api.confirm.mockResolvedValue({photoId: 'p1', submissionId: 'p1', status: 'pending_teacher', score: null, attempt: 1, attemptsLeft: null});
    render(<AssignmentPage code="CODE1234" />);
    const q3 = await screen.findByTestId('q-q3');
    fireEvent.change(within(q3).getByTestId('photo-pick'), {target: {files: [new File(['jpg'], 'vo.jpg', {type: 'image/jpeg'})]}});
    expect(await within(q3).findByTestId('ocr-empty')).toHaveTextContent('Lớp em chưa bật AI đọc vở');
    expect(within(q3).getByTestId('confirm-submit')).toHaveTextContent('Nộp ảnh');
    fireEvent.change(within(q3).getByTestId('typed-lines'), {target: {value: 't = 3\n\nL = 30'}});
    fireEvent.click(within(q3).getByTestId('confirm-submit'));
    await waitFor(() => expect(api.confirm).toHaveBeenCalledWith('run-1', 'p1', {lines: ['t = 3', 'L = 30'], resolved: [], photoOnly: false}));
    expect(await within(q3).findByText('Chờ thầy cô chấm')).toBeInTheDocument();
  });

  it('bài đã hết hạn: mở trang xem lại có đáp án, lời chấm, biểu điểm và gia sư học lại', async () => {
    api.byCode.mockRejectedValue(new HubApiError('Đã hết hạn nhận bài.', 410));
    api.review.mockResolvedValue({
      runId: 'run-1', code: 'CODE1234', title: 'Phiếu ném ngang', kind: 'exercise', subject: 'PHYSICS', phase: 'closed', dueAt: 1, closedAt: 1,
      assessment: 'tx', examMode: false, hidden: false, closed: true, score10: 7.5, answered: 3, total: 3, pending: 0, lessonAvailable: true,
      questions: [
        {...Q.choice, points: 1, kcs: [], key: '1', classCorrectRate: 0.75,
          mine: {submissionId: 'a', answer: '0', status: 'graded', attempt: 2, score: 0, mode: 'choice', confirmed: null, hasPhoto: false, grade: null, corrected: false}},
        {...Q.short, points: 1, kcs: [], key: '19.6', mine: {submissionId: 'b', answer: '19,6', status: 'graded', attempt: 1, score: 1, mode: 'typed', confirmed: null, hasPhoto: false, grade: null, corrected: false}},
        {...Q.essay, points: 2, kcs: [], key: 'L = 30', rubric: [{step: 'Tính t = 3 s', points: 1}, {step: 'Tính L = 30 m', points: 1}],
          mine: {submissionId: 'c', answer: 'L = 60', status: 'teacher_confirmed', attempt: 1, score: 0.5, mode: 'photo', confirmed: ['t = 3', 'L = 60'], hasPhoto: true, corrected: true,
            grade: {status: 'GRADED', first_error: 1, summary: 'Nhân sai ở bước cuối.', steps: [{index: 1, status: 'error', title: 'Nhân sai', fix: 'L = v₀t = 10 · 3'}],
              rubric: [{step: 'Tính t = 3 s', points: 1, met: true}, {step: 'Tính L = 30 m', points: 1, met: false, note: 'ra 60'}]}}},
      ],
    });
    render(<AssignmentPage code="CODE1234" />);
    expect(await screen.findByTestId('review-view')).toBeInTheDocument();
    expect(screen.getByTestId('review-score')).toHaveTextContent('7,5');
    const q1 = screen.getByTestId('rq-q1');
    expect(within(q1).getByText('Em chọn')).toBeInTheDocument();
    expect(within(q1).getByText('Đáp án')).toBeInTheDocument();
    expect(within(q1).getByText('Cả lớp đúng 75%')).toBeInTheDocument();
    const q3 = screen.getByTestId('rq-q3');
    expect(within(q3).getByText(/bước sai đầu tiên/)).toBeInTheDocument();
    expect(within(q3).getByText('Nhân sai ở bước cuối.')).toBeInTheDocument();
    expect(within(q3).getByLabelText('chưa đạt')).toBeInTheDocument();
    expect(within(q3).getByText(/Xem ảnh bài làm và phần thầy cô chữa/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('review-tutor'));
    expect(screen.getByTestId('lesson-chat')).toHaveTextContent('run-1');
  });
});

describe('Lớp của em: việc hôm nay', () => {
  const base = {kind: 'exercise', code: 'C', corrections: [], classExamples: [], score10: null, hidden: false};
  it('bài cần làm xếp theo hạn, bài đã thu có nhãn Mới tới khi em mở xem', async () => {
    const now = Date.now() / 1000;
    api.myResources.mockResolvedValue([]);
    api.myPeriods.mockResolvedValue([]);
    api.myAssignments.mockResolvedValue([
      {...base, runId: 'late', title: 'Hạn xa', phase: 'homework', dueAt: now + 5 * 86400, questions: [{questionId: 'q1', label: 'Câu 1', status: null, score: null}]},
      {...base, runId: 'soon', title: 'Hạn gần', phase: 'homework', dueAt: now + 3 * 3600, questions: [{questionId: 'q1', label: 'Câu 1', status: null, score: null}]},
      {...base, runId: 'live', title: 'Trên lớp', phase: 'in_class', dueAt: null, questions: [{questionId: 'q1', label: 'Câu 1', status: null, score: null}]},
      {...base, runId: 'done', title: 'Đã nộp hết', phase: 'homework', dueAt: now + 86400 * 2, questions: [{questionId: 'q1', label: 'Câu 1', status: 'graded', score: 1}]},
      {...base, runId: 'old', code: 'OLD12345', title: 'Đã thu', phase: 'closed', dueAt: now - 10, closedAt: now - 100, score10: 8, questions: [{questionId: 'q1', label: 'Câu 1', status: 'graded', score: 1}]},
    ]);
    render(<HubHome />);
    const todo = await screen.findByTestId('today-todo');
    expect(within(todo).getAllByTestId('run-card').map((c) => c.querySelector('span')?.textContent)).toEqual(['Trên lớp', 'Hạn gần', 'Hạn xa']);
    expect(screen.getByTestId('today-summary')).toHaveTextContent('Em có 3 bài cần làm, 1 bài hết hạn trong hôm nay. 1 bài có kết quả mới.');
    expect(within(screen.getByTestId('today-waiting')).getByText('Đã nộp hết')).toBeInTheDocument();
    expect(screen.getByTestId('htab-assignments')).toHaveTextContent('3');
    const results = screen.getByTestId('today-results');
    expect(within(results).getByTestId('run-new')).toBeInTheDocument();
    expect(within(results).getByText('8/10')).toBeInTheDocument();
    const link = within(results).getByTestId('run-review');
    expect(link).toHaveAttribute('href', '/a/OLD12345');
    link.addEventListener('click', (e) => e.preventDefault()); // jsdom không chuyển trang
    fireEvent.click(link);
    expect(JSON.parse(localStorage.getItem('hub_seen') || '{}').old).toBeTruthy();
  });

  it('đề kiểm tra chưa thu bài: không hiện điểm, ghi "Đã lưu"', async () => {
    api.myResources.mockResolvedValue([]);
    api.myPeriods.mockResolvedValue([]);
    api.myAssignments.mockResolvedValue([{...base, runId: 'ex', kind: 'exam', title: 'Kiểm tra 15 phút', phase: 'in_class', dueAt: null, examMode: true, hidden: true, assessment: 'tx',
      questions: [{questionId: 'q1', label: 'Câu 1', status: 'graded', score: null}, {questionId: 'q2', label: 'Câu 2', status: null, score: null}]}]);
    render(<HubHome />);
    const card = await screen.findByTestId('run-card');
    expect(within(card).getByText('Đề kiểm tra')).toBeInTheDocument();
    expect(within(card).getByText('Đã lưu')).toBeInTheDocument();
    expect(within(card).getByText(/điểm hiện sau khi thu bài/)).toBeInTheDocument();
  });

  it('màn đăng nhập có ghi chú dữ liệu của em được dùng thế nào', async () => {
    localStorage.clear();
    render(<HubHome />);
    expect(await screen.findByTestId('privacy-note')).toHaveTextContent('AI chỉ đọc ảnh vở');
  });
});

describe('phản hồi sau khi đóng vai học sinh', () => {
  it('bài về nhà: sai thì gợi ý hỏi gia sư, mở được gia sư ngay trên trang', async () => {
    api.byCode.mockResolvedValue({...RUN, mine: {q1: {status: 'graded', score: 0, attempt: 1, answer: '1', attemptsLeft: 1}}});
    render(<AssignmentPage code="CODE1234" />);
    const q1 = await screen.findByTestId('q-q1');
    expect(within(q1).getByText(/hỏi gia sư ở cuối trang/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('hw-tutor-open'));
    expect(screen.getByTestId('lesson-chat')).toHaveTextContent('run-1');
  });

  it('đề kiểm tra hay bài trên lớp: không có gia sư', async () => {
    api.byCode.mockResolvedValue({...RUN, phase: 'in_class', dueAt: null});
    render(<AssignmentPage code="CODE1234" />);
    await screen.findByTestId('q-q1');
    expect(screen.queryByTestId('hw-tutor-open')).toBeNull();
  });
});
