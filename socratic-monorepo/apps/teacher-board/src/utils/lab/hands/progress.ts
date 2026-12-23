/** Tiến độ bài thực hành đang mở: cảnh 3D ghi, tab Hướng dẫn đọc (chỉ dẫn từng bước nằm trong tab, không treo trên cảnh). */
export interface BenchProgress {
  id: string;
  /** từng việc chuẩn bị đã xong chưa */
  done: boolean[];
  /** việc đang làm (= số việc khi đã chuẩn bị xong) */
  at: number;
  /** số lần đã đo */
  rows: number;
  /** việc cần làm do cảnh tự kê (bài mổ, phẫu thuật…); bài SGK trên bàn lấy từ dữ liệu bài nên để trống */
  tasks?: {t: string; how: string}[];
}
let now: BenchProgress | null = null;
const subs = new Set<() => void>();
export const getProgress = () => now;
export const onProgress = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export function setProgress(p: BenchProgress | null): void {
  if (JSON.stringify(p) === JSON.stringify(now)) return;
  now = p;
  subs.forEach((f) => f());
}
