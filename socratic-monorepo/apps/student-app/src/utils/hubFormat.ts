/** Định dạng hiển thị cho học sinh: điểm (dấu phẩy thập phân), hạn nộp, đếm ngược, nhãn loại đánh giá. */

export const fmtScore = (n: number): string => String(Math.round(n * 100) / 100).replace('.', ',');

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "11:05 Thứ Bảy 5/12" (thêm năm khi khác năm hiện tại). `dueAt` tính bằng giây. */
export function dueLabel(dueAt: number, now = Date.now()): string {
  const d = new Date(dueAt * 1000);
  const year = d.getFullYear() !== new Date(now).getFullYear() ? `/${d.getFullYear()}` : '';
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${WEEKDAY[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}${year}`;
}

/** Thời gian còn lại tới hạn: "còn 2 ngày 3 giờ", "còn 5 giờ 10 phút", "còn 12 phút"; `urgent` khi dưới 24 giờ. */
export function countdown(dueAt: number, now = Date.now()): {text: string; urgent: boolean; overdue: boolean} {
  const ms = dueAt * 1000 - now;
  if (ms <= 0) return {text: 'đã hết hạn', urgent: true, overdue: true};
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  const mins = Math.max(1, Math.floor((ms % 3_600_000) / 60_000));
  const text = days >= 1 ? `còn ${days} ngày${hours ? ` ${hours} giờ` : ''}` : hours >= 1 ? `còn ${hours} giờ ${mins} phút` : `còn ${mins} phút`;
  return {text, urgent: ms < 86_400_000, overdue: false};
}

export const ASSESSMENT_LABEL: Record<string, string> = {gk: 'Kiểm tra giữa kỳ', ck: 'Kiểm tra cuối kỳ', tx: '', none: 'Luyện tập, không tính điểm'};
