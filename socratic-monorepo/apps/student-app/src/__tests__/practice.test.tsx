import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom/vitest';
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';

const api = vi.hoisted(() => ({
  myAssignments: vi.fn(), myResources: vi.fn(), myPeriods: vi.fn(), practice: vi.fn(), practiceStart: vi.fn(), practiceReview: vi.fn(), practiceAnswer: vi.fn(),
  review: vi.fn(), byCode: vi.fn(), pageUrl: vi.fn(),
}));
vi.mock('../utils/hubApi', async () => ({...(await vi.importActual<typeof import('../utils/hubApi')>('../utils/hubApi')), hubApi: api}));
vi.mock('../components/companion/LessonChat', () => ({LessonChat: () => <div data-testid="lesson-chat" />}));

import {saveStudent} from '../utils/hubApi';
import {PracticePanel, keyText} from '../components/hub/PracticePanel';
import {HubHome} from '../components/hub/HubHome';
import {ReviewView} from '../components/hub/ReviewView';

const STUDENT = {token: 'tok', student: {id: 's-1', name: 'Lan', classId: 'cc', className: '10A1'}};
const item = (over: Record<string, unknown>) => ({itemId: 'i1', type: 'choice', text: 'Bi nào chạm đất trước?', options: ['Cùng lúc', 'Bi thả rơi'], level: 'nb', kcLabel: 'Ném ngang',
  source: 'bank', attempts: 0, score: null, done: false, round: 0, attemptsLeft: 2, ...over});
const OV = {weak: [{kcId: 'chuyen-dong-nem-ngang', label: 'Ném ngang', mastery: 0.23}], due: 2, dueKcs: ['Rơi tự do'], current: [], recent: [],
  lessons: [{lessonId: 'phys10-roi-tu-do', title: 'Rơi tự do', grade: '10', chapter: 'Động học'}], subject: 'PHYSICS', grade: '10'};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  saveStudent(STUDENT);
  window.history.replaceState(null, '', '/');
});

describe('luyện tập theo điểm yếu', () => {
  it('đáp án viết dễ đọc theo loại câu', () => {
    expect(keyText(item({key: '1', done: true}) as never)).toBe('B. Bi thả rơi');
    expect(keyText(item({type: 'truefalse', options: ['a', 'b'], key: '10', done: true}) as never)).toBe('a) Đúng, b) Sai');
    expect(keyText(item({type: 'short', key: '19.6', done: true}) as never)).toBe('19.6');
  });

  it('luyện phần yếu: sai thì còn lượt, hết lượt hiện đáp án và hẹn ôn; đúng ngay thì khen; cuối lượt tổng kết', async () => {
    api.practice.mockResolvedValue(OV);
    const short = item({itemId: 'i2', type: 'short', text: 'Ném ngang từ 80 m, thời gian rơi (s)?', options: null, attemptsLeft: 3, source: 'ai'});
    api.practiceStart.mockResolvedValue({sessionId: 'ps1', kcId: 'chuyen-dong-nem-ngang', kcLabel: 'Ném ngang', note: null, questions: [item({}), short]});
    api.practiceAnswer
      .mockResolvedValueOnce(item({attempts: 1, score: 0, attemptsLeft: 1, correct: false}))
      .mockResolvedValueOnce(item({attempts: 2, score: 0, attemptsLeft: 0, done: true, key: '0', correct: false, reviewInDays: 1}))
      .mockResolvedValueOnce({...short, attempts: 1, score: 1, attemptsLeft: 0, done: true, key: '4', correct: true, reviewInDays: null});
    const onDue = vi.fn();
    render(<PracticePanel onDue={onDue} />);
    fireEvent.click(await screen.findByText('Luyện 5 câu'));
    await waitFor(() => expect(api.practiceStart).toHaveBeenCalledWith({kcId: 'chuyen-dong-nem-ngang', count: 5}));
    expect(onDue).toHaveBeenCalledWith(2);
    expect(await screen.findByTestId('practice-progress')).toHaveTextContent('Câu 1/2');
    fireEvent.click(screen.getByText('B. Bi thả rơi'));
    expect(await screen.findByText(/Chưa đúng. Em còn 1 lần/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('B. Bi thả rơi'));
    const fb = await screen.findByTestId('practice-feedback');
    await waitFor(() => expect(fb).toHaveTextContent('Đáp án: A. Cùng lúc'));
    expect(fb).toHaveTextContent('nhắc ôn lại sau 1 ngày');
    fireEvent.click(screen.getByTestId('practice-next'));
    expect(screen.getByText('Câu AI soạn')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('pshort-input'), {target: {value: '4'}});
    fireEvent.click(screen.getByTestId('pshort-submit'));
    expect(await screen.findByText('Đúng ngay lần đầu!')).toBeInTheDocument();
    expect(api.practiceAnswer).toHaveBeenLastCalledWith('i2', {text: '4'});
    expect(screen.getByTestId('practice-summary')).toHaveTextContent('đúng ngay lần đầu 1/2 câu');
    fireEvent.click(within(screen.getByTestId('practice-summary')).getByText('Xong'));
    expect(await screen.findByTestId('practice-panel')).toBeInTheDocument();
  });

  it('ôn câu đến hạn, luyện theo bài, báo khi hết câu mới', async () => {
    api.practice.mockResolvedValue(OV);
    api.practiceReview.mockResolvedValue({questions: [item({round: 1, attemptsLeft: 2})]});
    api.practiceStart.mockResolvedValue({sessionId: null, kcId: 'roi-tu-do', kcLabel: 'Rơi tự do', note: 'Chưa có câu luyện mới cho phần này.', questions: []});
    render(<PracticePanel />);
    fireEvent.change(await screen.findByTestId('practice-lesson'), {target: {value: 'phys10-roi-tu-do'}});
    fireEvent.click(screen.getByTestId('practice-lesson-start'));
    expect(await screen.findByTestId('practice-note')).toHaveTextContent('Chưa có câu luyện mới');
    expect(api.practiceStart).toHaveBeenCalledWith({lessonId: 'phys10-roi-tu-do', count: 5});
    fireEvent.click(screen.getByTestId('practice-review'));
    expect(await screen.findByText('Ôn lại câu đã sai')).toBeInTheDocument();
    expect(screen.getByText('Ôn lại')).toBeInTheDocument();
  });

  it('theo tiết vừa học: hiện chủ đề tiết của lớp, luyện đúng mã chủ đề', async () => {
    api.practice.mockResolvedValue({...OV, classFocus: [
      {kcId: 'nem-ngang', label: 'Ném ngang', periodTitle: 'Tiết 12: Ném ngang', at: 1_764_800_000, mastery: null, fromPlan: false},
      {kcId: 'roi-tu-do', label: 'Rơi tự do', periodTitle: 'Tiết 12: Ném ngang', at: 1_764_800_000, mastery: 0.4, fromPlan: true},
    ]});
    api.practiceStart.mockResolvedValue({sessionId: 'ps', kcId: 'roi-tu-do', kcLabel: 'Rơi tự do', note: null, questions: [item({})]});
    render(<PracticePanel />);
    const items = await screen.findAllByTestId('practice-focus-item');
    expect(items).toHaveLength(2);
    expect(items[1].textContent).toContain('em nắm khoảng 40%');
    fireEvent.click(within(items[1]).getByRole('button', {name: 'Luyện 5 câu'}));
    await waitFor(() => expect(api.practiceStart).toHaveBeenCalledWith({kcId: 'roi-tu-do', count: 5}));
  });

  it('không có tiết nào đóng gói: không hiện mục theo tiết', async () => {
    api.practice.mockResolvedValue(OV);
    render(<PracticePanel />);
    await screen.findByTestId('practice-panel');
    expect(screen.queryByTestId('practice-focus')).toBeNull();
  });

  it('mở từ nút "Luyện thêm" (?practice=) thì tự bắt đầu đúng phần', async () => {
    window.history.replaceState(null, '', '/?tab=MY_CLASS&practice=chuyen-dong-nem-ngang');
    api.myAssignments.mockResolvedValue([]);
    api.myResources.mockResolvedValue([]);
    api.myPeriods.mockResolvedValue([]);
    api.practice.mockResolvedValue(OV);
    api.practiceStart.mockResolvedValue({sessionId: 'ps1', kcId: 'chuyen-dong-nem-ngang', kcLabel: 'Ném ngang', note: null, questions: [item({})]});
    render(<HubHome />);
    expect(await screen.findByTestId('practice-runner')).toBeInTheDocument();
    expect(api.practiceStart).toHaveBeenCalledWith({kcId: 'chuyen-dong-nem-ngang', count: 5});
  });

  it('Lớp của em: số câu cần ôn trên tab, lời nhắc ở Bài tập mở tab Luyện tập', async () => {
    api.myAssignments.mockResolvedValue([]);
    api.myResources.mockResolvedValue([]);
    api.myPeriods.mockResolvedValue([]);
    api.practice.mockResolvedValue(OV);
    render(<HubHome />);
    await waitFor(() => expect(screen.getByTestId('htab-practice')).toHaveTextContent('2'));
    fireEvent.click(await screen.findByTestId('today-review'));
    expect(await screen.findByTestId('practice-panel')).toBeInTheDocument();
  });

  it('trang xem lại: "Luyện thêm" cho kiến thức của câu sai', () => {
    const review = {runId: 'r', code: 'C', title: 'Phiếu', kind: 'exercise', subject: 'PHYSICS', phase: 'closed', dueAt: 1, closedAt: 1, assessment: 'tx', examMode: false,
      hidden: false, closed: true, score10: 5, answered: 2, total: 2, pending: 0, lessonAvailable: false,
      questions: [
        {id: 'q1', label: 'Câu 1', type: 'short', text: 'x', points: 1, kcs: ['Ném ngang'], kcIds: ['chuyen-dong-nem-ngang'], key: '30',
          mine: {submissionId: 'a', answer: '20', status: 'graded', attempt: 1, score: 0, mode: 'typed', confirmed: null, hasPhoto: false, grade: null, corrected: false}},
        {id: 'q2', label: 'Câu 2', type: 'short', text: 'y', points: 1, kcs: ['Rơi tự do'], kcIds: ['roi-tu-do'], key: '2',
          mine: {submissionId: 'b', answer: '2', status: 'graded', attempt: 1, score: 1, mode: 'typed', confirmed: null, hasPhoto: false, grade: null, corrected: false}},
      ]};
    render(<ReviewView review={review as never} student={STUDENT} />);
    const links = within(screen.getByTestId('review-practice')).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['Luyện thêm: Ném ngang']);
    expect(links[0]).toHaveAttribute('href', '/?tab=MY_CLASS&practice=chuyen-dong-nem-ngang');
  });
});
