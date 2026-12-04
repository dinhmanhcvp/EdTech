import React from 'react';
import {describe, expect, it, vi} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import {PrepPanel} from '../components/canvas/PrepPanel';
import {currentSection, planSectionPages, planToPages} from '../utils/planPages';
import type {BoardPrep} from '../utils/boardSession';

const plan: NonNullable<BoardPrep['plan']>['body'] = {
  title: 'Hàm số',
  boardContext: '',
  sections: [
    {id: 's1', title: 'Khởi động', objective: '', minutes: 5, items: [{id: 'p', type: 'poll', question: 'Lên hay xuống?', options: ['Lên', 'Xuống']}]},
    {id: 's2', title: 'Luyện tập', objective: '', items: Array.from({length: 9}, (_, i) => ({id: `b${i}`, type: 'problem' as const, text: `Bài số ${i} khá dài để tràn trang`}))},
  ],
};
const prep: BoardPrep = {resources: [], sims: [], plan: {id: 'x', version: 1, body: plan}, simTitles: {}};

describe('B22 chuẩn bị của tiết', () => {
  it('tìm trang đầu của từng phần (bỏ trang "tiếp") và phần đang dạy', () => {
    const pages = [[], ...planToPages(plan)];
    const starts = planSectionPages(pages, plan);
    expect(starts).toEqual([1, 2]);
    expect(pages.length).toBeGreaterThan(3); // phần 2 có trang "(tiếp)"
    expect(currentSection(starts, 0)).toBe(-1);
    expect(currentSection(starts, 1)).toBe(0);
    expect(currentSection(starts, pages.length - 1)).toBe(1);
    expect(planSectionPages([[]], plan)).toEqual([null, null]);
  });

  it('giáo án đã trên bảng: chạm tên phần để tới trang, dựng thêm phải bấm hai lần', () => {
    const go = vi.fn();
    const build = vi.fn();
    render(<PrepPanel prep={prep} onOpenResource={() => {}} onOpenSim={() => {}} onBuildPages={build} sectionPages={[0, 1]} current={1} onGoPage={go} />);
    fireEvent.click(screen.getByTestId('prep-toggle'));
    expect(screen.getByTestId('prep-built-note').textContent).toContain('trang 1–2');
    expect(screen.getAllByTestId('prep-section')[1].dataset.current).toBe('true');
    fireEvent.click(screen.getAllByTestId('prep-goto')[1]);
    expect(go).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByTestId('prep-toggle'));
    fireEvent.click(screen.getByTestId('prep-build-pages'));
    expect(build).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('prep-build-pages'));
    expect(build).toHaveBeenCalledTimes(1);
  });

  it('chưa dựng: nút dựng chính, bấm một lần', () => {
    const build = vi.fn();
    render(<PrepPanel prep={prep} onOpenResource={() => {}} onOpenSim={() => {}} onBuildPages={build} sectionPages={[null, null]} />);
    fireEvent.click(screen.getByTestId('prep-toggle'));
    expect(screen.queryByTestId('prep-built-note')).toBeNull();
    fireEvent.click(screen.getByTestId('prep-build-pages'));
    expect(build).toHaveBeenCalledTimes(1);
  });
});
