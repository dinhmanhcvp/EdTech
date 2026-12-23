/**
 * PHIẾU THỰC HÀNH: ghép dự đoán của học sinh với số liệu đo được trong bài đang mở thành một văn bản thuần.
 * Bảng điều khiển của từng bài đăng ký phần số liệu (`setReportSource`); tab Hướng dẫn giữ dự đoán (`notesOf`).
 * App học sinh nhúng /lab nhận phiếu qua `postMessage` rồi lưu vào vở ghi, giáo viên của lớp đọc được.
 */
import {getProgress} from './progress';

/** dự đoán theo từng bước của một bài; khoá -1 = dự đoán cho cả bài */
export interface Notes {
  at: number;
  guess: Record<number, string>;
  open: Record<number, boolean>;
}
/** giới hạn của ô `report` trong vở ghi (services/ai-engine/routers/hub_notebook.py) */
export const REPORT_MAX = 4000;
const KEY = 'hands-lab-notes';

// nhớ theo TAB trình duyệt: tải lại trang còn nguyên, đóng tab là hết (máy chung của lớp không để lại dự đoán của nhóm trước)
let kept: Record<string, Notes> | null = null;
const load = (): Record<string, Notes> => {
  if (kept) return kept;
  try {
    kept = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Record<string, Notes>;
  } catch {
    kept = {};
  }
  return kept;
};
export const notesOf = (id: string): Notes => load()[id] ?? {at: 0, guess: {}, open: {}};
export function keepNotes(id: string, n: Notes): void {
  load()[id] = n;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    /* bị chặn: chỉ nhớ tới khi tải lại trang */
  }
}

let source: {title: string; lines: () => string[]} | null = null;
/** bài đang mở đưa các dòng số liệu của mình; trả về hàm gỡ */
export function setReportSource(title: string, lines: () => string[]): () => void {
  const mine = {title, lines};
  source = mine;
  return () => {
    if (source === mine) source = null;
  };
}

/** `steps` = việc của từng bước trong tab Hướng dẫn, để biết dự đoán thuộc bước nào */
export function reportText(id: string, title: string, steps: string[]): string {
  const {guess, open} = notesOf(id);
  const said = Object.entries(guess).filter(([, g]) => g.trim());
  const p = getProgress();
  const tasks = p?.id === id ? p.tasks ?? [] : [];
  const out = [
    `Bài: ${source?.title ?? title}`,
    ...(said.length ? ['', 'DỰ ĐOÁN', ...said.map(([i, g]) => `- ${steps[+i] ? `Bước ${+i + 1}. ${steps[+i]} ` : ''}Em đoán: ${g.trim()}${open[+i] ? ' (đã đối chiếu)' : ''}`)] : []),
    ...(tasks.length ? ['', 'VIỆC ĐÃ LÀM', ...tasks.map((t, i) => `${p!.done[i] ? '[x]' : '[ ]'} ${t.t}`)] : []),
    ...(source?.lines() ?? []),
  ].join('\n');
  return out.length > REPORT_MAX ? `${out.slice(0, REPORT_MAX - 16)}\n(còn nữa, cắt)` : out;
}

/** Khung nhúng: gửi phiếu cho trang chứa. Đích là đúng trang đã nhúng (referrer); trình duyệt giấu referrer thì phiếu không có thông tin riêng tư nào ngoài bài làm. */
export function submitReport(id: string, text: string): void {
  let to = '*';
  try {
    if (document.referrer) to = new URL(document.referrer).origin;
  } catch {
    /* referrer lạ: giữ '*' */
  }
  window.parent.postMessage({type: 'lab-report', id, text}, to);
}
