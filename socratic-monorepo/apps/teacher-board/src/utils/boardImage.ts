/**
 * Đưa một trang tài nguyên (slide/đề) lên bảng: đối tượng ảnh (Stroke.image, kích thước ở typeset.w/h như công thức nên
 * chọn/di chuyển/tẩy được) + nét viết đè của giáo viên đổi sang tọa độ bảng 1200×675 thành nét thường.
 */
import type {Stroke} from './lassoGeometry';

export const BOARD_W = 1200;
export const BOARD_H = 675;
const FILL = 0.94;

export interface PageRef {
  assignmentId: string;
  page: number;
  width: number;
  height: number;
}
export interface PageInk {
  p: [number, number][] | number[][];
  c: string;
  w: number;
}

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export function imageStroke(ref: PageRef): Stroke {
  const k = Math.min((BOARD_W * FILL) / ref.width, (BOARD_H * FILL) / ref.height);
  const w = ref.width * k;
  const h = ref.height * k;
  return {
    id: nextId('img'),
    points: [{x: (BOARD_W - w) / 2, y: (BOARD_H - h) / 2}],
    color: '#000000',
    width: 1,
    typeset: {latex: '', text: '', size: 20, w, h},
    image: {assignmentId: ref.assignmentId, page: ref.page},
  };
}

/** Nét 0–1 theo trang → nét bảng trong khung của đối tượng ảnh. */
export function annotationsToBoard(ink: PageInk[], image: Stroke): Stroke[] {
  const o = image.points[0];
  const t = image.typeset!;
  return ink.map((s) => ({
    id: nextId('ink'),
    points: s.p.map(([x, y]) => ({x: o.x + x * t.w, y: o.y + y * t.h})),
    color: s.c,
    width: s.w,
  }));
}

export function insertPageStrokes(ref: PageRef, ink: PageInk[]): Stroke[] {
  const img = imageStroke(ref);
  return [img, ...annotationsToBoard(ink, img)];
}

/** Tẩy điểm chạm vào khối công thức thì xóa cả khối; trang ảnh phủ gần hết bảng nên tẩy không bao giờ xóa nó (xóa bằng nút × hoặc chọn). */
export function eraserHitsBlock(stroke: Stroke, pt: {x: number; y: number}, r: number): boolean {
  const t = stroke.typeset;
  if (!t || stroke.image) return false;
  const a = stroke.points[0];
  return pt.x >= a.x - r && pt.x <= a.x + t.w + r && pt.y >= a.y - r && pt.y <= a.y + t.h + r;
}

/** Ảnh từ ngoài (dán/tải lên): đặt giữa phía trên bảng, chừa chỗ bên dưới để giải. `w`, `h` đã tính theo khung bảng. */
export function pastedImageStroke(src: string, w: number, h: number, at?: {x: number; y: number}): Stroke {
  return {
    id: nextId('img'),
    points: [at ?? {x: Math.round((BOARD_W - w) / 2), y: 24}],
    color: '#000000',
    width: 1,
    typeset: {latex: '', text: '', size: 20, w, h},
    image: {assignmentId: 'local', page: 0, src},
  };
}

export interface Box {x0: number; y0: number; x1: number; y1: number}

/**
 * Chỗ đặt ảnh mới trong phần bảng ĐANG NHÌN THẤY (đơn vị bảng): giữa theo bề ngang, từ trên xuống tìm dải trống không đè lên
 * nét/chữ/ảnh đã có; ảnh cao hơn khung nhìn thì thu lại cho vừa. Không còn chỗ trống thì đặt ở đầu khung nhìn (vẫn thấy ngay,
 * kéo ⠿ để dời).
 */
export function placeInView(w: number, h: number, view: {y0: number; y1: number}, occupied: Box[], pad = 24): {x: number; y: number; w: number; h: number} {
  const room = Math.max(80, view.y1 - view.y0 - 2 * pad);
  if (h > room) {
    w = (w * room) / h;
    h = room;
  }
  const x = Math.round((BOARD_W - w) / 2);
  const near = occupied
    .filter((b) => b.x1 > x - pad && b.x0 < x + w + pad && b.y1 > view.y0 && b.y0 < view.y1)
    .sort((a, b) => a.y0 - b.y0);
  let y = view.y0 + pad;
  for (const b of near) if (b.y0 < y + h + pad && b.y1 + pad > y) y = b.y1 + pad;
  if (y + h > view.y1 - pad / 2) y = view.y0 + pad;
  return {x, y: Math.round(y), w: Math.round(w), h: Math.round(h)};
}

/** Khung bao các nét (kể cả công thức/ảnh, có bề rộng–cao ở typeset). */
export function strokeBoxes(strokes: Stroke[]): Box[] {
  const out: Box[] = [];
  for (const q of strokes) {
    if (!q.points.length) continue;
    if (q.typeset) {
      const a = q.points[0];
      out.push({x0: a.x, y0: a.y, x1: a.x + (q.typeset.w || 0), y1: a.y + (q.typeset.h || 0)});
      continue;
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of q.points) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    const r = (q.width || 2) / 2;
    out.push({x0: x0 - r, y0: y0 - r, x1: x1 + r, y1: y1 + r});
  }
  return out;
}

/** Tên tệp ảnh bảng dễ đọc: bang-2026-12-03-1430.png */
export function exportName(d = new Date()): string {
  const z = (n: number) => String(n).padStart(2, '0');
  return `bang-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.png`;
}
