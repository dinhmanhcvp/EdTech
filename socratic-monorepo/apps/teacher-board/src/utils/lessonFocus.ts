/**
 * Những phần thầy cô khoanh TRỌNG TÂM trong tiết. Giữ lại cả khi bảng đã lau, để cuối tiết tổng hợp, kèm kiến thức và làm bài kiểm tra.
 * Bỏ khoanh (lau vòng khoanh mà nội dung còn đó, hoặc Hoàn tác) thì bỏ khỏi danh sách; lau cả nội dung để lấy chỗ viết tiếp thì vẫn giữ.
 */
import type {Stroke} from './lassoGeometry';

export interface FocusItem {
  id: string;
  /** ms từ đầu tiết */
  t: number;
  text: string;
  latex: string;
  /** mô hình của phần này: đang mở lúc khoanh, hoặc nhận ra từ chữ */
  sim?: string;
  /** nét viết tay được khoanh, để tổng kết hiện đúng bản viết tay khi máy không đọc được chữ */
  ink: Stroke[];
}
/** khăn lau cắt nét thành mảnh `id~…`: vẫn tính là nét cũ */
const root = (id: string) => id.split('~')[0];

/** Danh sách trọng tâm sau khi bảng đổi từ trạng thái nào đó sang `strokes`. Trả đúng mảng cũ nếu không có gì đổi. */
export function syncFocus(list: FocusItem[], strokes: Stroke[]): FocusItem[] {
  const loops = new Map(strokes.filter((s) => s.circle).map((s) => [s.id, s.circle!]));
  const alive = new Set(strokes.map((s) => root(s.id)));
  const out = list.filter((f) => loops.has(f.id) || f.ink.filter((s) => alive.has(root(s.id))).length < 0.5 * f.ink.length);
  let changed = out.length !== list.length;
  for (const [id, c] of loops) {
    const i = out.findIndex((f) => f.id === id);
    const ids = new Set(c.ids.map(root));
    const next: FocusItem = {id, t: c.t, text: c.text ?? '', latex: c.latex ?? '', ...(c.sim ? {sim: c.sim} : {}), ink: i >= 0 ? out[i].ink : strokes.filter((s) => ids.has(root(s.id)))};
    if (i >= 0 && out[i].text === next.text && out[i].latex === next.latex && out[i].sim === next.sim) continue;
    changed = true;
    if (i >= 0) out[i] = next;
    else out.push(next);
  }
  return changed ? out.sort((a, b) => a.t - b.t) : list;
}
