import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {initialClassroom, type ClassroomState} from '../utils/classroomState';

let state: ClassroomState = initialClassroom;
const send = vi.fn(() => true);
vi.mock('../hooks/useClassroom', () => ({
  useClassroom: () => ({state, send, joinRoom: vi.fn(), createRoom: vi.fn(), leave: vi.fn()}),
}));
import JoinPage from '../app/join/[roomId]/page';

const open = (patch: Partial<ClassroomState>) => {
  state = {...initialClassroom, status: 'open', role: 'student', teacherOnline: true, ...patch};
  render(<JoinPage params={{roomId: 'abc123'}} />);
  fireEvent.change(screen.getByTestId('join-name'), {target: {value: 'Lan'}});
  fireEvent.click(screen.getByTestId('join-submit'));
};
const order = () => Array.from(document.querySelectorAll('[data-testid=join-poll],[data-testid=submit-pad],[data-testid=join-waiting]')).map((e) => e.getAttribute('data-testid'));

afterEach(cleanup);

describe('B28 Học sinh trên điện thoại (/join)', () => {
  it('chưa có việc gì: lời chào theo tên, không nói riêng "mô phỏng"', () => {
    open({});
    const w = screen.getByTestId('join-waiting').textContent!;
    expect(w).toContain('Chào Lan');
    expect(w).toContain('Câu hỏi, bài cần nộp');
  });

  it('câu hỏi đang mở: lên đầu, không còn thẻ chờ; công thức được dựng, không lộ $', () => {
    open({poll: {question: 'Nghiệm của $x^2-5x+6=0$ là?', options: ['$x=2$', 'Vô nghiệm'], open: true} as ClassroomState['poll']});
    expect(screen.queryByTestId('join-waiting')).toBeNull();
    const poll = screen.getByTestId('join-poll');
    expect(poll.querySelector('[data-testid=formula-block]')).toBeTruthy();
    expect(poll.querySelectorAll('[data-testid=formula-block]').length).toBe(2);
    fireEvent.click(screen.getByTestId('join-vote-$x=2$'));
    expect(send).toHaveBeenCalledWith({type: 'VOTE', choice: '$x=2$'});
  });

  it('đã bình chọn: báo đã gửi, không nhắc lại đáp án thô', () => {
    open({poll: {question: 'Q', options: ['$x=2$', 'B'], open: true} as ClassroomState['poll'], myVote: '$x=2$'});
    expect(screen.getByTestId('join-vote-note').textContent).toContain('Đã gửi');
    expect(screen.getByTestId('join-vote-note').textContent).not.toContain('$');
  });

  it('thu bài đang mở đứng trên kết quả bình chọn đã đóng; đề có công thức', () => {
    open({
      poll: {question: 'Q', options: ['A', 'B'], open: false} as ClassroomState['poll'],
      result: {counts: {A: 1, B: 0}, percents: {A: 100, B: 0}, total: 1} as unknown as ClassroomState['result'],
      collect: {open: true, prompt: 'Giải $x^2=4$'} as ClassroomState['collect'],
    });
    expect(order()).toEqual(['submit-pad', 'join-poll']);
    expect(screen.getByTestId('submit-prompt').querySelector('[data-testid=formula-block]')).toBeTruthy();
  });

  it('câu hỏi mở trong lúc thu bài: câu hỏi lên trước', () => {
    open({
      poll: {question: 'Q', options: ['A', 'B'], open: true} as ClassroomState['poll'],
      collect: {open: true, prompt: 'Viết'} as ClassroomState['collect'],
    });
    expect(order()).toEqual(['join-poll', 'submit-pad']);
  });
});
