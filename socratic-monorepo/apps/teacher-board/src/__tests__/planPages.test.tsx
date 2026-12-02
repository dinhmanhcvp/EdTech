import React from 'react';
import {describe, it, expect, vi, afterEach} from 'vitest';
import {render, cleanup, fireEvent} from '@testing-library/react';
import {PrepPanel} from '../components/canvas/PrepPanel';
import {parsePrep} from '../utils/boardSession';
import {PLAN_TEXT, contentBottom, itemStrokes, pageHasContent, planToPages} from '../utils/planPages';

afterEach(cleanup);

const section = (id: string, items: unknown[], extra: Record<string, unknown> = {}) => ({id, title: `Phần ${id}`, objective: 'Hiểu được', items, ...extra});
const prepOf = (sections: unknown[]) => parsePrep({plan: {id: 'p', version: 1, body: {title: 'Bài 12', boardContext: '', sections}}, simTitles: {SIM_A: 'Mô phỏng A'}});
const texts = (page: {typeset?: {text: string}}[]) => page.map((s) => s.typeset?.text ?? '');

describe('giáo án thành trang bảng', () => {
  it('mỗi phần một trang: tên phần kèm thời lượng, mục tiêu, công thức giữ LaTeX, bài tập đánh số xuyên suốt, không có mô phỏng', () => {
    const plan = prepOf([
      section('a', [{id: '1', type: 'formula', latex: 'L = v_0\\sqrt{\\frac{2h}{g}}', caption: 'tầm xa'}, {id: '2', type: 'problem', text: 'Tính tầm xa'}, {id: '3', type: 'sim', templateId: 'SIM_A'}], {minutes: 15}),
      section('b', [{id: '4', type: 'problem', text: 'Tính thời gian rơi'}, {id: '5', type: 'poll', question: 'Vật nào rơi trước?', options: ['Nặng', 'Nhẹ']}]),
    ]).plan!.body;
    const pages = planToPages(plan);
    expect(pages).toHaveLength(2);
    expect(texts(pages[0])).toEqual(['1. Phần a · 15 phút', 'Mục tiêu: Hiểu được', 'L = v_0\\sqrt{\\frac{2h}{g}}', 'tầm xa', 'Bài 1. Tính tầm xa']);
    expect(pages[0][2].typeset?.latex).toBe('L = v_0\\sqrt{\\frac{2h}{g}}');
    expect(texts(pages[1])).toEqual(['2. Phần b', 'Mục tiêu: Hiểu được', 'Bài 2. Tính thời gian rơi', 'Câu hỏi: Vật nào rơi trước?', 'A. Nặng', 'B. Nhẹ']);
    // xếp từ trên xuống, không khối nào đè khối trước, id không trùng
    for (const page of pages) {
      const ys = page.map((s) => s.points[0].y);
      expect(ys).toEqual([...ys].sort((x, y) => x - y));
      page.slice(1).forEach((s, i) => expect(s.points[0].y).toBeGreaterThanOrEqual(page[i].points[0].y + page[i].typeset!.h - 0.01));
    }
    const ids = pages.flat().map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('phần dài nối sang trang "tiếp", mọi khối nằm trong vùng chiếu; chữ đặc biệt được thoát cho KaTeX', () => {
    const many = Array.from({length: 12}, (_, i) => ({id: `i${i}`, type: 'problem', text: `Đề bài số ${i + 1} với 50% & {x_1}`}));
    const pages = planToPages(prepOf([section('a', many)]).plan!.body);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[1][0].typeset?.text).toBe('1. Phần a (tiếp)');
    expect(Math.max(...pages.map(contentBottom))).toBeLessThanOrEqual(675);
    expect(pages[0][2].typeset?.latex).toContain('50\\% \\& \\{x\\_1\\}');
    expect(pages[0][2].id.startsWith(PLAN_TEXT)).toBe(true);
  });

  it('đưa một mục lên trang đang mở: đặt dưới nội dung thấp nhất', () => {
    const plan = prepOf([section('a', [{id: '1', type: 'formula', latex: 'x = v t'}])]).plan!.body;
    const page = planToPages(plan)[0];
    const added = itemStrokes(plan.sections[0].items[0], contentBottom(page));
    expect(added[0].points[0].y).toBeGreaterThan(contentBottom(page));
    expect(pageHasContent([[]])).toBe(false);
    expect(pageHasContent([[], page])).toBe(true);
  });

  it('bảng chuẩn bị: dựng trang, đưa từng mục lên bảng; không truyền hàm thì không có nút', () => {
    const prep = prepOf([section('a', [{id: '1', type: 'formula', latex: 'x = v t'}, {id: '2', type: 'poll', question: 'Hỏi?', options: ['Có', 'Không']}, {id: '3', type: 'sim', templateId: 'SIM_A'}], {minutes: 10})]);
    const onPlaceItem = vi.fn();
    const onBuildPages = vi.fn();
    const view = render(<PrepPanel prep={prep} onOpenResource={() => {}} onOpenSim={() => {}} onPlaceItem={onPlaceItem} onBuildPages={onBuildPages} />);
    fireEvent.click(view.getByTestId('prep-toggle'));
    expect(view.getByTestId('prep-minutes').textContent).toBe('10 phút');
    expect(view.getByTestId('math-view').textContent).toBe('x = v t');
    const place = view.getAllByTestId('prep-place');
    expect(place).toHaveLength(2); // mô phỏng không có nút "Lên bảng"
    fireEvent.click(place[0]);
    expect(onPlaceItem).toHaveBeenCalledWith(expect.objectContaining({type: 'formula', latex: 'x = v t'}));
    fireEvent.click(view.getByTestId('prep-build-pages'));
    expect(onBuildPages).toHaveBeenCalledTimes(1);

    cleanup();
    const bare = render(<PrepPanel prep={prep} onOpenResource={() => {}} onOpenSim={() => {}} />);
    fireEvent.click(bare.getByTestId('prep-toggle'));
    expect(bare.queryByTestId('prep-place')).toBeNull();
    expect(bare.queryByTestId('prep-build-pages')).toBeNull();
  });
});
