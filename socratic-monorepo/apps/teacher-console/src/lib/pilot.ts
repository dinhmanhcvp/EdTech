// Đo thời gian giáo viên làm từng việc trong đợt thử nghiệm (không gửi dữ liệu học sinh): gom lại, gửi theo lô.
import {hubFetch} from './hub';

export type PilotTask = 'plan_create' | 'slides_make' | 'compose_sheet' | 'grade_one' | 'review_one' | 'pair_board' | 'assign_many' | 'gradebook_export';
type Ev = {task: PilotTask; ms: number; ok: boolean; meta?: Record<string, number | boolean>};

let queue: Ev[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function flushSoon() {
  if (timer) return;
  timer = setTimeout(() => void flush(), 3000);
}

export async function flush(): Promise<void> {
  timer = null;
  const batch = queue.splice(0, 50);
  if (!batch.length) return;
  try {
    await hubFetch('POST', '/pilot/events', {events: batch});
  } catch {
    /* đo đạc không bao giờ được làm hỏng việc chính: bỏ lô này */
  }
}

/** Ghi một việc đã xong (hoặc bỏ dở). */
export function track(task: PilotTask, ms: number, ok = true, meta?: Ev['meta']): void {
  queue.push({task, ms: Math.max(0, Math.round(ms)), ok, ...(meta ? {meta} : {})});
  flushSoon();
}

/** Bắt đầu đo một việc; gọi hàm trả về khi xong (mỗi lần đo chỉ ghi một lần). */
export function startTask(task: PilotTask): (ok?: boolean, meta?: Ev['meta']) => void {
  const t0 = now();
  let done = false;
  return (ok = true, meta) => {
    if (done) return;
    done = true;
    track(task, now() - t0, ok, meta);
  };
}

export function _resetPilot() {
  queue = [];
  if (timer) clearTimeout(timer);
  timer = null;
}
