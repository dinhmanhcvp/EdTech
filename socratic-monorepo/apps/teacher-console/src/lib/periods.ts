/** Việc chung quanh một tiết: gói dữ liệu gửi PUT, thứ tự dạy, nhãn giờ dạy. */
import type {PeriodInput} from './api';
import type {Period} from './types';

/** API PUT nhận cả bộ: giữ nguyên mọi trường của tiết khi chỉ sửa một phần. */
export function periodInput(p: Period, over: Partial<PeriodInput> = {}): PeriodInput {
  return {
    title: p.title, class_id: p.class_id, lesson_id: p.lesson_id, goals: p.goals, notes: p.notes, prompts: p.prompts,
    resource_ids: p.resource_ids ?? [], sims: p.sims ?? [], plan_id: p.plan_id ?? null, scheduled_at: p.scheduled_at ?? null,
    ...over,
  };
}

/** Tiết có giờ dạy xếp trước theo giờ; tiết chưa hẹn giờ xếp sau theo lúc soạn. */
export function byTeachingOrder(a: Period, b: Period): number {
  const x = a.scheduled_at ?? null;
  const y = b.scheduled_at ?? null;
  if (x !== null && y !== null) return x - y;
  if (x !== null) return -1;
  if (y !== null) return 1;
  return a.created_at - b.created_at;
}

/** Tiết đã soạn kế tiếp của một lớp (không chọn lớp thì của mọi lớp). */
export function nextPlanned(periods: Period[], classId: string): Period | undefined {
  return periods.filter((p) => p.status === 'planned' && (!classId || p.class_id === classId)).sort(byTeachingOrder)[0];
}

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** "Hôm nay 07:30", "Ngày mai 13:15", "Th 5, 03/12 07:30"; `now` tính bằng mili giây. */
export function scheduleLabel(at: number | null | undefined, now = Date.now()): string {
  if (!at) return '';
  const ms = at * 1000;
  const d = new Date(ms);
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const days = Math.round((startOfDay(ms) - startOfDay(now)) / 86_400_000);
  if (days === 0) return `Hôm nay ${time}`;
  if (days === 1) return `Ngày mai ${time}`;
  if (days === -1) return `Hôm qua ${time}`;
  const dow = ['CN', 'Th 2', 'Th 3', 'Th 4', 'Th 5', 'Th 6', 'Th 7'][d.getDay()];
  return `${dow}, ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${time}`;
}

/** Giây epoch ↔ giá trị của <input type="datetime-local"> (giờ địa phương của máy giáo viên). */
export function toLocalInput(at: number | null | undefined): string {
  if (!at) return '';
  const d = new Date(at * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export function fromLocalInput(v: string): number | null {
  const ms = v ? new Date(v).getTime() : NaN;
  return Number.isFinite(ms) ? Math.round(ms / 1000) : null;
}

/** Kiểm tra "sẵn sàng lên lớp" của một tiết đã soạn: thiếu gì thì giáo viên biết trước khi tới trường (chỉ cần điện thoại). */
export function readiness(p: Period): {key: string; ok: boolean; text: string}[] {
  const content = (p.resource_ids?.length ?? 0) + (p.sims?.length ?? 0) + (p.lesson_id ? 1 : 0) + (p.plan_id ? 1 : 0);
  return [
    {key: 'class', ok: !!p.class_id, text: p.class_id ? 'Đã chọn lớp' : 'Chưa chọn lớp (học sinh không vào được bài tập của lớp)'},
    {key: 'plan', ok: !!p.plan_id, text: p.plan_id ? 'Có giáo án: bảng tự dựng trang khi ghép' : 'Chưa gắn giáo án'},
    {key: 'content', ok: content > 0, text: content > 0 ? `Có ${content} nội dung để mở trên bảng` : 'Chưa có slide, bài tập hay mô phỏng nào để mở trên bảng'},
    {key: 'time', ok: !!p.scheduled_at, text: p.scheduled_at ? `Giờ dạy: ${scheduleLabel(p.scheduled_at)}` : 'Chưa hẹn giờ dạy'},
  ];
}

/** Tiết nên dạy lúc này: đang dạy trước, rồi tiết đã soạn theo giờ (hôm nay trước). */
export function teachable(periods: Period[]): Period[] {
  return periods.filter((p) => p.status === 'live' || p.status === 'planned').sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live') || byTeachingOrder(a, b));
}
