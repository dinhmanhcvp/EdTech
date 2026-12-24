/**
 * KHOANH TRÊN BẢNG PHẤN: thầy cô chỉ khoanh, không bấm nút nào; máy tự biết
 *   (1) nét vừa vẽ có phải vòng khoanh không, hay là một phần của hình (đường tròn ngoại tiếp, lớp vỏ electron, vỏ tế bào, bánh xe, bóng đèn);
 *   (2) khoanh để TRỰC QUAN phần đó, hay để nhấn TRỌNG TÂM.
 * Nguyên tắc chọn: cái gì CỤ THỂ và chưa được dựng (hình vẽ, hàm số, phương trình hóa học, đề có số liệu) thì trực quan; cái gì ĐÚC KẾT
 * (định nghĩa, kết luận, công thức tổng quát, đáp số, hình đã dựng rồi) thì là trọng tâm. Chưa chắc thì chọn trọng tâm vì không che mất gì.
 * Khoanh hai vòng luôn là trọng tâm; đã quyết rồi mà khoanh lại lần nữa thì đổi ý.
 */
import type {Point, Stroke} from './lassoGeometry';
import {bboxOfStrokes} from './inkConvert';

export type CircleTo = 'visualize' | 'focus';
/** chờ ngừng tay bấy lâu mới coi là khoanh: vẽ tiếp ngay cạnh thì đó là đang vẽ hình */
export const CIRCLE_IDLE_MS = 900;

/** nằm trong vòng; đếm số vòng quấn vì khoanh hai lượt thì chẵn lẻ sẽ ra "ngoài" */
const inPoly = (poly: Point[], p: Point) => {
  let wind = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i], poly[j]];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) wind += a.y > p.y ? 1 : -1;
  }
  return wind !== 0;
};
const sizeOf = (s: Stroke[]) => {
  const b = bboxOfStrokes(s);
  return {...b, w: b.x1 - b.x0, h: b.y1 - b.y0, d: Math.hypot(b.x1 - b.x0, b.y1 - b.y0), cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2};
};
/** số vòng nét quay quanh tâm của nó (1 = khép một vòng) */
export function turnsOf(pts: Point[]): number {
  const {cx, cy} = sizeOf([{points: pts} as Stroke]);
  let sum = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx), Math.atan2(pts[i].y - cy, pts[i].x - cx)];
    let d = b - a;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    sum += d;
  }
  return Math.abs(sum) / (2 * Math.PI);
}
const isLoop = (s: Stroke): boolean => {
  if (s.points.length < 8) return false;
  const {d} = sizeOf([s]);
  const [a, b] = [s.points[0], s.points[s.points.length - 1]];
  const t = turnsOf(s.points);
  return t >= 0.82 && (t > 1.1 || Math.hypot(a.x - b.x, a.y - b.y) <= 0.35 * d);
};

/** Nét `loop` là vòng khoanh quanh những nét đã viết trước đó? null = nét viết hoặc một phần của hình vẽ. */
export function circledInk(loop: Stroke, before: Stroke[]): {inside: Stroke[]; turns: number} | null {
  if (!isLoop(loop)) return null;
  const L = sizeOf([loop]);
  if (L.w < 48 || L.h < 34) return null; // chữ o, số 0, dấu chấm tô đậm
  const inside: Stroke[] = [];
  for (const s of before) {
    const p = s.points;
    if (!p.length) continue;
    const part = p.filter((q) => inPoly(loop.points, q)).length / p.length;
    if (part >= 0.8) inside.push(s);
    else if (part > 0.12 && sizeOf([s]).d > 0.5 * L.d) return null; // nét dài chạy xuyên qua vòng: dây dẫn, trục tọa độ, cung của hình
  }
  if (!inside.length) return null;
  const C = sizeOf(inside);
  if (C.d < 0.28 * L.d) return null; // hạt nhân giữa vỏ, chấm tâm giữa đường tròn
  if (inside.length <= 2 && L.d < 95) return null; // số thứ tự khoanh ①, kí hiệu trong vòng
  const turns = turnsOf(loop.points);
  if (turns >= 1.6) return {inside, turns}; // hai vòng liền tay thì chắc chắn là khoanh
  // đường tròn đồng tâm: vỏ electron, bánh xe, quỹ đạo. shortcut: khoanh một vòng tròn trĩnh quanh một hình tròn trông y hệt, thầy khoanh hai vòng là nhận
  const most = inside.reduce((a, s) => (sizeOf([s]).d > sizeOf([a]).d ? s : a));
  const M = sizeOf([most]);
  const around = inside.some((s) => s !== most && s.points.filter((p) => !inPoly(most.points, p)).length > 0.8 * s.points.length && sizeOf([s]).d > 0.15 * L.d); // vòng tròn trong lục giác
  if (!around && isRound(loop) && isLoop(most) && isRound(most) && M.d > 0.35 * L.d && Math.hypot(M.cx - L.cx, M.cy - L.cy) < 0.12 * L.d) return null;
  // hình nội tiếp: các đầu nét của hình nằm đúng trên đường tròn; khoanh tay thì luôn chừa khoảng hở
  const near = (q: Point) => Math.min(...loop.points.map((p) => Math.hypot(p.x - q.x, p.y - q.y))) < Math.max(5, 0.02 * L.d);
  const ends: Point[] = [];
  for (const s of inside) for (const q of corners(s)) if (!ends.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < 0.12 * L.d)) ends.push(q);
  const touch = ends.filter(near).length;
  if (touch >= 3 && touch >= 0.7 * ends.length) return null;
  return {inside, turns};
}
/** tròn thật (compa hay vẽ khéo), không phải bầu dục, tam giác, lục giác */
const isRound = (s: Stroke): boolean => {
  const {w, h, cx, cy} = sizeOf([s]);
  if (Math.max(w, h) > 1.2 * Math.min(w, h)) return false;
  const r = s.points.map((p) => Math.hypot(p.x - cx, p.y - cy));
  const m = r.reduce((a, b) => a + b, 0) / r.length;
  return Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / r.length) < 0.09 * m && corners(s, 0.68, 12).length < 5;
};
/** đầu nét và chỗ gãy góc */
const corners = (s: Stroke, sharp = 0.5, cut = 24): Point[] => {
  const p = s.points;
  const out = [p[0], p[p.length - 1]];
  const k = Math.max(2, Math.round(p.length / cut));
  for (let i = k; i < p.length - k; i++) {
    const [ux, uy, vx, vy] = [p[i].x - p[i - k].x, p[i].y - p[i - k].y, p[i + k].x - p[i].x, p[i + k].y - p[i].y];
    const c = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1);
    if (c < sharp && Math.hypot(p[i].x - out[out.length - 1].x, p[i].y - out[out.length - 1].y) > 8) out.push(p[i]);
  }
  return out;
};

export interface CircleFacts {
  turns: number;
  /** nét trong vòng đọc chắc ra một hình dựng được (mạch điện, cơ hệ, khối…) */
  figure: boolean;
  /** phần này đã được dựng mô hình rồi */
  shown: boolean;
  /** chữ đọc được; rỗng khi không đọc ra */
  text: string;
  latex: string;
  /** bộ định tuyến của bảng dựng được mô hình từ chữ này */
  routable: boolean;
}
const plainOf = (f: CircleFacts) => `${f.text} ${f.latex}`.replace(/\\(?:text|mathrm)\{([^}]*)\}/g, ' $1 ').replace(/\s+/g, ' ').trim();
const SUMMARY = /(?<!\p{L})(?:vậy|kết luận|chú ý|lưu ý|ghi nhớ|cần nhớ|nhớ|định nghĩa|định lí|định lý|định luật|tính chất|quy tắc|hệ quả|nhận xét|bản chất|đặc điểm|vai trò|ý nghĩa|suy ra|gọi là|được gọi|tỉ lệ thuận|tỉ lệ nghịch|không đổi|luôn luôn)(?!\p{L})/iu;
const SO = /\\(?:Rightarrow|therefore)|⇒|=>|∴/;
const TASK = /(?<!\p{L})(?:cho|vẽ|dựng|tính|tìm|khảo sát|đề|bài|xét|hỏi)(?!\p{L})/iu;
const UNIT = /\d\s*(?:\\,|~)?\s*(?:mm|cm|dm|km|m\/s|m|kg|g|s|N|J|W|V|A|Hz|Ω|\\Omega|°|\^\{?\\circ|độ|lít|mol|M|K|atm|Pa)(?![a-zA-Z])/;

/** Cụ thể hay đúc kết? `why` hiện cho giáo viên biết máy dựa vào đâu. */
export function circleIntent(f: CircleFacts): {to: CircleTo; why: string} {
  if (f.turns >= 1.6) return {to: 'focus', why: 'khoanh hai vòng'};
  if (f.shown) return {to: 'focus', why: 'phần này đã dựng mô hình'};
  if (f.figure) return {to: 'visualize', why: 'hình vẽ dựng được mô hình'};
  const t = plainOf(f);
  if (!t) return {to: 'focus', why: 'phần viết tay'};
  if (SUMMARY.test(t) || SO.test(t)) return {to: 'focus', why: 'câu đúc kết'};
  if (!f.routable) return {to: 'focus', why: 'nội dung cần nhớ'};
  const eq = f.latex || f.text;
  if (/(?:^|[^a-zA-Z])(?:y|f\s*\(\s*x\s*\))\s*=.*x/.test(eq)) return {to: 'visualize', why: 'hàm số vẽ được đồ thị'};
  if (/(?:\\(?:long)?rightarrow|\\to(?![a-z])|→|->|\\xrightarrow)/.test(eq)) return {to: 'visualize', why: 'phương trình phản ứng'};
  if (/^\s*(?:[a-zA-ZΑ-ω]|\\[a-z]+)(?:_\{?\w+\}?|'|\d)?\s*(?:=|≈|\\approx)\s*[-−]?\d[\d.,\s]*(?:\\?[a-zA-ZΩ/°^{}\\0-9\s]*)$/.test(eq)) return {to: 'focus', why: 'đáp số'};
  if (TASK.test(t) || UNIT.test(t)) return {to: 'visualize', why: 'đề có số liệu'};
  if (/=/.test(eq) && !/\d*[02-9]\d*(?![}\w])/.test(eq.replace(/\\frac\{1\}\{2\}|[\^_]\{?-?\w+\}?|\d(?=\s*\\?(?:pi|sqrt|[a-zA-Z]))/g, ''))) return {to: 'focus', why: 'công thức tổng quát'};
  return {to: 'visualize', why: 'nội dung dựng được mô hình'};
}

/** Lau bảng: vòng khoanh không bị cắt vụn; hết nội dung bên trong thì vòng mất theo. */
export function keepCircles(circles: Stroke[], rest: Stroke[]): Stroke[] {
  return circles.filter((c) => rest.some((s) => s.points.some((p) => inPoly(c.points, p))));
}
/** Nét mới nối hai vòng với nhau (sơ đồ, lưới thức ăn): các vòng ấy là ô của sơ đồ, không phải khoanh. */
export function joinedCircles(s: Stroke, circles: Stroke[]): string[] {
  const at = (q: Point) => circles.find((c) => c.points.some((p) => Math.hypot(p.x - q.x, p.y - q.y) < 22))?.id;
  const [a, b] = [at(s.points[0]), at(s.points[s.points.length - 1])];
  return a && b && a !== b ? [a, b] : [];
}

export interface CircleDeps {
  /** đọc chắc ra một hình dựng được */
  figure: (ink: Stroke[]) => boolean;
  shown: boolean;
  /** đã khoanh phần này rồi: thầy cô đổi ý */
  again: boolean;
  local: (ink: Stroke[]) => string;
  ai: (ink: Stroke[]) => Promise<{text: string; latex: string} | null>;
  routes: (text: string) => boolean;
}
/** Quyết định trọn vẹn một lần khoanh. Hình vẽ đọc ngay trên máy; chữ thì nhờ AI đọc, không có AI thì chỉ tin công thức đọc được tại chỗ. */
export async function decideCircle(inside: Stroke[], turns: number, d: CircleDeps): Promise<{to: CircleTo; why: string; text: string; latex: string}> {
  const figure = d.figure(inside);
  if (figure) {
    const f = {turns, figure, shown: d.shown, text: '', latex: '', routable: true};
    return {...(d.again && turns < 1.6 ? {to: 'visualize' as const, why: 'khoanh lại lần nữa'} : circleIntent(f)), text: '', latex: ''};
  }
  const read = await d.ai(inside).catch(() => null);
  const [text, latex] = read ? [read.text, read.latex] : ['', d.local(inside)];
  const f = {turns, figure, shown: d.shown, text, latex, routable: d.routes(text) || d.routes(latex)};
  const got = d.again && f.routable && turns < 1.6 ? {to: 'visualize' as const, why: 'khoanh lại lần nữa'} : circleIntent(f);
  return {...got, text, latex};
}
