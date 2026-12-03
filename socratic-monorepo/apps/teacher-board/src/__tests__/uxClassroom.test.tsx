import React from 'react';
import {describe, it, expect, vi} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {ClassroomPanel} from '../components/canvas/ClassroomPanel';
import {initialClassroom, type ClassroomState} from '../utils/classroomState';
import type {ClassroomApi} from '../hooks/useClassroom';

const api = (patch: Partial<ClassroomState>, send = vi.fn(() => true)): ClassroomApi => ({
  state: {...initialClassroom, role: 'teacher', status: 'open', roomId: 'ABCDEF', studentCount: 2, roster: [{id: 's1', name: 'An'}, {id: 's2', name: 'Bình'}], ...patch},
  teacherToken: 't', createRoom: async () => 'ABCDEF', joinRoom: () => {}, attachTeacher: () => {}, send, leave: () => {},
});

describe('B19 lớp học trên bảng', () => {
  it('đang bình chọn: kết quả ẩn trên màn chiếu, chỉ hiện số đã trả lời; giáo viên có thể xem', () => {
    render(<ClassroomPanel onClose={() => {}} room={api({poll: {question: 'Q?', options: ['Tăng', 'Giảm'], open: true}, result: {counts: {Tăng: 1, Giảm: 1}, percents: {Tăng: 50, Giảm: 50}, total: 2, students: 2, final: false}})} />);
    expect(screen.getByTestId('classroom-results-hidden')).toBeTruthy();
    expect(screen.queryByTestId('classroom-results')).toBeNull();
    expect(screen.getByTestId('classroom-answered').textContent).toBe('2/2 đã trả lời');
    fireEvent.click(screen.getByTestId('classroom-results-peek'));
    expect(screen.getByTestId('classroom-results').textContent).toContain('50%');
  });
  it('đã công bố: hiện kết quả ngay', () => {
    render(<ClassroomPanel onClose={() => {}} room={api({poll: {question: 'Q?', options: ['Tăng', 'Giảm'], open: false}, result: {counts: {Tăng: 2, Giảm: 0}, percents: {Tăng: 100, Giảm: 0}, total: 2, students: 2, final: true}})} />);
    expect(screen.getByTestId('classroom-results').textContent).toContain('100%');
  });
  it('mẫu lựa chọn nhanh: Đúng / Sai gửi đúng hai lựa chọn', () => {
    const send = vi.fn(() => true);
    render(<ClassroomPanel onClose={() => {}} room={api({}, send)} />);
    fireEvent.click(screen.getByText('Đúng / Sai'));
    fireEvent.click(screen.getByTestId('classroom-poll-start'));
    expect(send).toHaveBeenCalledWith(expect.objectContaining({type: 'POLL_START', options: ['Đúng', 'Sai']}));
  });
});
