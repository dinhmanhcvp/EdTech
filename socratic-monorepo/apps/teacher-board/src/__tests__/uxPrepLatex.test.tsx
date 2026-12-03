import React from 'react';
import {describe, expect, it} from 'vitest';
import {parsePrep} from '../utils/boardSession';
import {itemBlocks} from '../utils/planPages';

const raw = {plan: {id: 'p', version: 1, body: {title: 'Ném ngang', boardContext: '', sections: [{id: 's1', title: 'Luyện', objective: '', items: [
  {id: 'a', type: 'problem', text: 'Tính tầm xa.', latex: 'L = v_0\\sqrt{\\frac{2h}{g}}'},
  {id: 'b', type: 'problem', text: 'Cho $v_0 = 10$ m/s, $h = 5$ m. Tính $L$.'},
  {id: 'c', type: 'problem', text: 'Không có công thức', latex: '   '},
]}]}}};

describe('C2 chuẩn bị của tiết giữ công thức của bài', () => {
  it('parsePrep giữ latex của bài (bỏ chuỗi rỗng)', () => {
    const items = parsePrep(raw).plan!.body.sections[0].items;
    expect(items[0]).toEqual({id: 'a', type: 'problem', text: 'Tính tầm xa.', latex: 'L = v_0\\sqrt{\\frac{2h}{g}}'});
    expect(items[2]).not.toHaveProperty('latex');
  });

  it('trang bảng: công thức đi kèm thành khối KaTeX; đề có $…$ dựng thành công thức, không lộ dấu $', () => {
    const [a, b] = parsePrep(raw).plan!.body.sections[0].items;
    const ba = itemBlocks(a, 100, 1).map((x) => x.stroke.typeset!.latex);
    expect(ba).toContain('L = v_0\\sqrt{\\frac{2h}{g}}');
    const bb = itemBlocks(b, 100, 2).map((x) => x.stroke.typeset!.latex).join(' ');
    expect(bb).toContain('v_0 = 10');
    expect(bb).toContain('\\textbf{Bài 2.}');
    expect(bb).not.toContain('$');
  });
});
