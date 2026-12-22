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

/**
 * Bảng phấn: chỗ đặt mô hình trực quan cạnh khối vừa viết (không đè lên chữ), theo thứ tự phải → dưới → trái → trên.
 * Thầy nhìn thấy mô hình nằm đúng phần bảng trống cạnh chữ của mình, đưa tay vào đó để điều khiển.
 * Không bên nào đủ chỗ: bên rộng nhất, kẹp trong bảng (có thể đè một phần).
 */
export function placeBeside(b: {x0: number; y0: number; x1: number; y1: number}, w: number, h: number, W = 1200, H = 800, gap = 24, m = 10, top = m): {x: number; y: number; side: 'right' | 'below' | 'left' | 'above'} {
  const cx = (x: number) => Math.max(m, Math.min(W - w - m, x));
  // top: lề trên riêng (dải thanh công cụ trên cùng đè lên bảng)
  const cy = (y: number) => Math.max(top, Math.min(H - h - m, y));
  const sides = [
    {side: 'right' as const, x: b.x1 + gap, y: cy(b.y0), room: W - m - (b.x1 + gap) - w},
    {side: 'below' as const, x: cx(b.x0), y: b.y1 + gap, room: H - m - (b.y1 + gap) - h},
    {side: 'left' as const, x: b.x0 - gap - w, y: cy(b.y0), room: b.x0 - gap - w - m},
    {side: 'above' as const, x: cx(b.x0), y: b.y0 - gap - h, room: b.y0 - gap - h - top},
  ];
  const fit = sides.find((s) => s.room >= 0) ?? sides.reduce((a, s) => (s.room > a.room ? s : a));
  return {x: Math.round(cx(fit.x)), y: Math.round(cy(fit.y)), side: fit.side};
}
