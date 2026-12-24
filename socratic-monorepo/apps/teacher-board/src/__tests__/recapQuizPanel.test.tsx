import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {MicroLessonPanel} from '../components/canvas/MicroLessonPanel';
import {QuizLive} from '../components/canvas/RecapQuiz';
import {RecapQrModal} from '../components/canvas/RecapQrModal';
import type {ClassroomSnapshot} from '@socratic/types';
import type {MicroLesson} from '../utils/microLesson';
import {fullLesson} from '../utils/lessonRecap';
import type {FocusItem} from '../utils/lessonFocus';
import type {BoardJournalData} from '../utils/vectorJournal';

const ink = {w: 100, h: 40, p: [[0, 0, 10, 10]]};
const DATA: BoardJournalData = {header: {version: '1', createdAt: 0, durationMs: 60_000, eventCount: 1}, events: [{t: 1000, type: 'ADD_OBJECT', strokeId: 'f1', x: 10, y: 10, color: '#111', typeset: {latex: 'y = x + 1', text: 'y = x + 1', size: 20, w: 100, h: 30}}]};
const FOCUS: FocusItem[] = [{id: 'loop', t: 5000, text: 'Chu kì con lắc', latex: '', ink: [{id: 'a', color: '#111', width: 3, points: [{x: 0, y: 0}, {x: 50, y: 20}]}]}];
const quiz = {minutes: 5, questions: [
  {id: 'q1', q: 'Dây dài gấp bốn thì sao?', options: ['Gấp hai', 'Gấp bốn'], answer: 0, hint: 'Trong hay ngoài căn?', key: 'Căn của bốn là hai.', focusId: 'loop'},
  {id: 'q2', q: 'Nói lại bằng lời.', options: [], answer: -1, hint: 'Điều kiện nào?', key: 'Biên độ nhỏ.'},
]};
const FULL: MicroLesson = {...fullLesson(DATA, [], [])!, title: 'Con lắc đơn', focus: [{id: 'loop', t: 5000, title: 'Chu kì con lắc', text: 'Chu kì con lắc', latex: '', ink, points: ['Dây dài thì chậm.']}], boards: [{t: 0, ink}], quiz};
afterEach(cleanup);

describe('cuối tiết trên bảng', () => {
  it('mở ra là tự soạn; trọng tâm đứng trước; đáp án che sẵn; bỏ câu thì đề gửi đi cũng bỏ', async () => {
    const recapFn = vi.fn(async (_s: ClassroomSnapshot) => ({code: 'abc', sections: 1}));
    const prepareFn = vi.fn(async () => FULL);
    const getFocus = () => FOCUS;
    const getJournal = () => DATA;
    render(<MicroLessonPanel getJournal={getJournal} getFocus={getFocus} prepareFn={prepareFn} recapFn={recapFn} />);
    fireEvent.click(screen.getByTestId('micro-lesson-open'));
    expect(prepareFn).toHaveBeenCalledWith(DATA, FOCUS);
    const tab = await screen.findByRole('tab', {name: 'Kiểm tra 5 phút'});
    expect(screen.getByTestId('micro-lesson-focus').textContent).toContain('Dây dài thì chậm.');
    fireEvent.click(tab);
    expect(screen.getAllByTestId('quiz-question')).toHaveLength(2);
    expect(screen.queryByTestId('quiz-key')).toBeNull();
    expect(document.body.textContent).not.toContain('Căn của bốn là hai');
    fireEvent.click(screen.getByTestId('quiz-keys'));
    expect(screen.getAllByTestId('quiz-key')[0].textContent).toContain('Căn của bốn là hai');
    fireEvent.click(screen.getByLabelText('Bỏ câu 2'));
    fireEvent.click(screen.getByTestId('micro-lesson-recap'));
    await vi.waitFor(() => expect(recapFn).toHaveBeenCalled());
    expect(recapFn.mock.calls[0][0].quiz!.questions.map((q) => q.id)).toEqual(['q1']);
    expect(recapFn.mock.calls[0][0].focus).toHaveLength(1);
  });

  it('một lần chạm nút QR: có trọng tâm và bài kiểm tra trong mã', async () => {
    const recapFn = vi.fn(async (_s: ClassroomSnapshot) => ({code: 'abc', sections: 1}));
    render(<RecapQrModal getJournal={() => DATA} getFocus={() => FOCUS} prepareFn={async () => FULL} onClose={() => {}} recapFn={recapFn} qrFn={async () => 'data:'} />);
    expect((await screen.findByTestId('recap-quiz-info')).textContent).toContain('2 câu, khoảng 5 phút');
    expect(recapFn.mock.calls[0][0].quiz!.questions).toHaveLength(2);
  });

  it('kết quả cả lớp: chỉ số đếm, câu yếu thì nhắc chữa lại; mất mạng nói rõ', async () => {
    const load = vi.fn(async () => ({students: 10, questions: [{id: 'q1', answered: 10, first: 3, after_hint: 4, choices: [7, 3]}, {id: 'q2', answered: 8, self: [1, 2, 5]}]}));
    render(<QuizLive code="abc" quiz={quiz} load={load} everyMs={1e6} />);
    const box = await screen.findByTestId('quiz-live');
    expect(box.textContent).toContain('10 em đã làm');
    expect(box.textContent).toContain('30% đúng ngay, thêm 4 em đúng sau câu gợi mở. Nên chữa lại câu này.');
    expect(box.textContent).toContain('8 em đã tự nói, 5 em thấy đủ ý');
    cleanup();
    render(<QuizLive code="abc" quiz={quiz} load={async () => { throw new Error('x'); }} everyMs={1e6} />);
    expect(await screen.findByTestId('quiz-live-lost')).toBeTruthy();
  });

  it('câu đúng/sai: đáp án từng ý che sẵn; kết quả lớp chỉ ra ý cần chữa', async () => {
    const tf = {id: 't1', kind: 'tf' as const, topic: 'Vật lí 10 · Rơi tự do', q: 'Mỗi ý sau đúng hay sai?', options: ['Ý một', 'Ý hai', 'Ý ba', 'Ý bốn'], answer: 0b1010, hint: 'Thử nghĩ lại', key: '', whys: ['Vì một', 'Vì hai', 'Vì ba', 'Vì bốn']};
    const own = {minutes: 5, questions: [tf]};
    render(<MicroLessonPanel getJournal={() => DATA} getFocus={() => FOCUS} prepareFn={async () => ({...FULL, quiz: own})} recapFn={vi.fn()} />);
    fireEvent.click(screen.getByTestId('micro-lesson-open'));
    fireEvent.click(await screen.findByRole('tab', {name: 'Kiểm tra 5 phút'}));
    const text = () => screen.getByTestId('quiz-question').textContent;
    expect(screen.getByTestId('quiz-topic').textContent).toBe('Vật lí 10 · Rơi tự do');
    expect(text()).toContain('d) Ý bốn');
    expect(text()).not.toMatch(/Vì|Sai\./);
    fireEvent.click(screen.getByTestId('quiz-keys'));
    expect(text()).toContain('a) Ý một Sai. Vì một');
    expect(text()).toContain('b) Ý hai Đúng. Vì hai');
    cleanup();
    render(<QuizLive code="abc" quiz={own} load={async () => ({students: 10, questions: [{id: 't1', answered: 10, first: 1, after_hint: 3, items: [9, 8, 3, 8]}]})} everyMs={1e6} />);
    expect((await screen.findByTestId('quiz-live')).textContent).toContain('70% số ý đúng ngay, thêm 3 em đúng cả bốn ý sau câu gợi mở. Nên chữa lại ý c.');
  });
});
