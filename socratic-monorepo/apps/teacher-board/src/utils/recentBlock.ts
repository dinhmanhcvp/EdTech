/**
 * "Phần vừa viết" để Trực quan mà không phải khoanh (nút nam châm trên bảng phấn):
 * khối nét mực sát nhau chứa nét viết cuối cùng, chỉ xét các nét chưa Trực quan lần nào (`done`).
 * Viết hai bài cách xa nhau trên bảng → chỉ lấy bài vừa viết; nét cũ đã dựng mô hình không bị kéo vào lại.
 */
import type {Stroke} from './lassoGeometry';
import {bboxOfStrokes, sourceStrokes} from './inkConvert';

/** khoảng hở tối đa (đơn vị bảng, bảng rộng 1200) giữa hai nét cùng khối: cỡ một dòng chữ phấn */
export const BLOCK_GAP = 70;

export function recentBlock(strokes: Stroke[], done: ReadonlySet<string>, gap = BLOCK_GAP): Stroke[] {
  const cand = sourceStrokes(strokes).filter((s) => !done.has(s.id));
  if (!cand.length) return [];
  const box = (s: Stroke[]) => bboxOfStrokes(s);
  const inBlock = new Set([cand[cand.length - 1]]);
  for (let grew = true; grew; ) {
    grew = false;
    const b = box([...inBlock]);
    for (const s of cand) {
      if (inBlock.has(s)) continue;
      const c = box([s]);
      if (c.x0 <= b.x1 + gap && c.x1 >= b.x0 - gap && c.y0 <= b.y1 + gap && c.y1 >= b.y0 - gap) {
        inBlock.add(s);
        grew = true;
      }
    }
  }
  return cand.filter((s) => inBlock.has(s));
}
