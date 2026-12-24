/**
 * Giữ lại TOÀN BỘ nội dung viết tay của một tiết từ nhật ký bảng, kể cả phần đã lau: mỗi lượt bảng (viết đầy rồi lau, viết tiếp) thành một ảnh nét.
 * Nét viết sai xóa ngay không tính; lau một góc rồi viết đè lên đó thì sang lượt mới.
 */
import type {InkPic} from '@socratic/types';
import type {Stroke} from './lassoGeometry';
import type {BoardJournalData} from './vectorJournal';
import {HIGHLIGHT_COLOR, bboxOfStrokes} from './inkConvert';

/** viết rồi xóa trong khoảng này thì là viết nhầm */
export const DRAFT_MS = 15_000;
export const MAX_BOARDS = 6;

export interface BoardScene {
  t: number;
  strokes: Stroke[];
}
interface Life {
  s: Stroke;
  start: number;
  end: number;
}

/** @param skip nét không phải nội dung (vòng khoanh trọng tâm) */
export function boardScenes(data: BoardJournalData, skip: Set<string> = new Set()): BoardScene[] {
  const lives = new Map<string, Life>();
  const drawing = new Map<number, Life>();
  const converted = new Set(data.events.flatMap((e) => (e.type === 'ADD_OBJECT' ? [e.t] : [])));
  for (const e of data.events) {
    if (e.type === 'STROKE_START') {
      const id = e.strokeId;
      // mảnh do khăn lau cắt ra (`id~…`): nét gốc đã được giữ nguyên vẹn
      if (!id || id.includes('~') || skip.has(id) || e.color === HIGHLIGHT_COLOR) {
        drawing.delete(e.pointerId);
        continue;
      }
      const old = lives.get(id);
      const l: Life = {s: {id, points: [{x: e.x, y: e.y}], color: e.color, width: e.width ?? 3}, start: old?.start ?? e.t, end: Infinity};
      lives.set(id, l);
      drawing.set(e.pointerId, l);
    } else if (e.type === 'STROKE_MOVE') drawing.get(e.pointerId)?.s.points.push(...e.pts.map(([x, y]) => ({x, y})));
    else if (e.type === 'STROKE_END') drawing.delete(e.pointerId);
    else if (e.type === 'ERASE_STROKE') {
      const l = lives.get(e.strokeId);
      if (!l) continue;
      // nét đã đổi thành công thức chuẩn: dàn bài có sẵn bản đẹp, không giữ hai lần
      if (converted.has(e.t)) lives.delete(e.strokeId);
      else l.end = e.t;
    } else if (e.type === 'CLEAR_CANVAS') for (const l of lives.values()) l.end = Math.min(l.end, e.t);
  }
  const scenes: Life[][] = [];
  for (const l of [...lives.values()].filter((q) => q.end - q.start >= DRAFT_MS && q.s.points.length > 1).sort((a, b) => a.start - b.start)) {
    const cur = scenes[scenes.length - 1];
    if (!cur) {
      scenes.push([l]);
      continue;
    }
    const b = bboxOfStrokes([l.s]);
    const dead = cur.filter((o) => o.end <= l.start);
    const over = dead.filter((o) => { const a = bboxOfStrokes([o.s]); return a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0; });
    if (dead.length === cur.length || (over.length && dead.length >= Math.max(4, 0.25 * cur.length))) scenes.push([l]);
    else scenes[scenes.length - 1] = [...cur.filter((o) => !over.includes(o)), l];
  }
  const all = scenes.map((q) => ({t: q[0].start, strokes: q.map((l) => l.s)}));
  const keep = new Set([...all].sort((a, b) => b.strokes.length - a.strokes.length).slice(0, MAX_BOARDS));
  return all.filter((q) => keep.has(q));
}

/** Thu gọn nét để gửi đi: bỏ điểm sát nhau, tọa độ nguyên; mỗi ảnh tối đa 2500 điểm. */
export function inkPic(strokes: Stroke[]): InkPic {
  const pad = 10;
  const {x0, y0, x1, y1} = bboxOfStrokes(strokes);
  const total = strokes.reduce((n, s) => n + s.points.length, 0);
  const gap = total > 2500 ? 5 : 2.5;
  const p = strokes.slice(0, 400).map((s) => {
    const out: number[] = [];
    let last = {x: Infinity, y: Infinity};
    s.points.forEach((q, i) => {
      if (i && i < s.points.length - 1 && Math.hypot(q.x - last.x, q.y - last.y) < gap) return;
      last = q;
      out.push(Math.round(q.x - x0 + pad), Math.round(q.y - y0 + pad));
    });
    return out;
  });
  return {w: Math.max(1, Math.round(x1 - x0 + 2 * pad)), h: Math.max(1, Math.round(y1 - y0 + 2 * pad)), p};
}

export interface BoardRead {
  t: number;
  ink: InkPic;
  lines: {text: string; latex: string}[];
}
/** Nhờ AI đọc chữ từng lượt bảng (hai lượt một lúc). AI không dùng được thì vẫn trả ảnh nét, không có chữ. */
export async function readBoards(scenes: BoardScene[], read: (s: Stroke[]) => Promise<{lines: {text: string; latex: string}[]} | null>): Promise<BoardRead[]> {
  const out: BoardRead[] = scenes.map((q) => ({t: q.t, ink: inkPic(q.strokes), lines: []}));
  let next = 0;
  let down = false;
  const work = async () => {
    while (next < scenes.length && !down) {
      const i = next++;
      const r = await read(scenes[i].strokes).catch(() => null);
      if (r?.lines.length) out[i].lines = r.lines.map(({text, latex}) => ({text, latex}));
      else if (!r) down = true;
    }
  };
  await Promise.all([work(), work()]);
  return out;
}
