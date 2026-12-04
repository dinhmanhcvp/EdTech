import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {PROB_PREFIX, problemStrokes, widthOf, wrapStatement} from '../utils/boardProblem';
import {itemBlocks} from '../utils/planPages';

const src = readFileSync(join(__dirname, '../components/canvas/SmartboardCanvas.tsx'), 'utf8');

describe('E2 đề bài chữ lẫn công thức dùng phông chữ của bảng', () => {
  it('dòng đề bài có id riêng, lớp hiển thị đổi phần chữ của KaTeX sang phông bảng và cỡ 1em', () => {
    const {strokes} = problemStrokes('Cho $h = 20$ m.', '$\\textbf{Bài 2.}$', 60, 90, 24);
    expect(strokes.every((s) => s.id.startsWith(PROB_PREFIX))).toBe(true);
    expect(src).toContain('s.id.startsWith(PROB_PREFIX) ? PROB_FONT');
    expect(src).toMatch(/PROB_FONT = .*\.katex_\.text\].*Plus_Jakarta_Sans/);
    expect(src).toMatch(/PROB_FONT = .*!text-\[1em\]/);
  });

  it('ước lượng bề rộng theo đo thật: câu đề bài vừa một dòng 1080 ở cỡ 24 (không xuống dòng thừa)', () => {
    const line = 'Cho $v_0 = 10$ m/s, $h = 20$ m, $g = 10$ m/s². Tính thời gian rơi $t$ và tầm xa $L$.';
    expect(wrapStatement(`$\\textbf{Bài 2.}$ ${line}`, 24, 1080)).toHaveLength(1);
    expect(widthOf({s: 'abcdefghij', math: false})).toBeCloseTo(5.2);
    expect(widthOf({s: 'v_0 = 10', math: true})).toBeCloseTo(3.5);
  });

  it('câu hỏi nhanh có $…$ không lộ dấu $ trên bảng', () => {
    const blocks = itemBlocks({type: 'poll', question: 'Nếu tăng $h$ lên 4 lần thì $L$…', options: ['tăng 2 lần', '$L$ không đổi']} as any, 100);
    const all = blocks.map((b) => b.stroke.typeset!);
    expect(all.some((t) => t.latex.includes('\\text{Câu hỏi:}'))).toBe(true);
    expect(blocks.filter((b) => b.stroke.id.startsWith(PROB_PREFIX))).toHaveLength(2);
    for (const b of blocks) if (b.stroke.id.startsWith(PROB_PREFIX)) expect(b.stroke.typeset!.latex).not.toContain('$');
    expect(blocks[1].stroke.typeset!.text).toBe('A. tăng 2 lần');
    expect(blocks[2].stroke.points[0].y).toBeGreaterThan(blocks[1].stroke.points[0].y);
  });
});
