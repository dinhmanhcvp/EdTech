/** Gửi "nhờ dựng mô hình" lên hub và theo dõi việc đã gửi. Chỉ gửi đúng đoạn chữ giáo viên thấy, khi họ bấm nút. */
import {apiBase} from '../apiBase';
import {loadSession} from '../boardSession';
import {accessHeader} from '../teacherAccess';

/** các việc bảng này đã gửi, giữ qua lần mở sau cho tới khi thầy cô bỏ thẻ */
const JOBS = 'svb_model_jobs';
export const JOBS_CHANGED = 'svb-model-jobs';
export interface SentJob {
  id: string;
  keyword: string;
}
export interface JobStatus extends SentJob {
  state: 'queued' | 'building' | 'submitted' | 'failed';
  model: {id: string; version: number; state: string; key: string} | null;
}

export function sentJobs(): SentJob[] {
  try {
    const list = JSON.parse(localStorage.getItem(JOBS) ?? '[]') as SentJob[];
    return Array.isArray(list) ? list.filter((j) => typeof j?.id === 'string' && typeof j.keyword === 'string') : [];
  } catch {
    return [];
  }
}
function keep(list: SentJob[]) {
  try {
    localStorage.setItem(JOBS, JSON.stringify(list.slice(-5)));
  } catch {
    /* localStorage bị chặn: chỉ mất phần theo dõi */
  }
  window.dispatchEvent(new Event(JOBS_CHANGED));
}
export const forgetJob = (id: string) => keep(sentJobs().filter((j) => j.id !== id));

function auth(): Record<string, string> {
  const session = loadSession();
  return {'Content-Type': 'application/json', ...accessHeader(), ...(session ? {'X-Board-Token': session.boardToken} : {})};
}

/** null = chưa hỏi được (mất mạng, chưa mở bằng mã giáo viên): lần sau hỏi lại. */
export async function jobStatus(id: string, fetchImpl: typeof fetch = fetch): Promise<JobStatus | null> {
  try {
    const res = await fetchImpl(`${apiBase()}/api/v1/hub/models/requests/${encodeURIComponent(id)}`, {headers: auth()});
    return res.ok ? ((await res.json()) as JobStatus) : null;
  } catch {
    return null;
  }
}

export async function requestModel(keyword: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  let res: Response;
  try {
    res = await fetchImpl(`${apiBase()}/api/v1/hub/models/requests`, {method: 'POST', headers: auth(), body: JSON.stringify({keyword})});
  } catch {
    return 'Không kết nối được máy chủ. Thử lại sau.';
  }
  if (res.ok) {
    const job = (await res.json()) as {id: string; state: string};
    keep([...sentJobs().filter((j) => j.id !== job.id), {id: job.id, keyword}]);
    return job.state === 'submitted' ? 'Mô hình này đã dựng xong, mở thử ở thẻ góc dưới.' : 'Đã gửi. Dựng xong bảng sẽ báo để thầy cô mở thử.';
  }
  if (res.status === 401) return 'Cần mở bảng bằng mã giáo viên hoặc ghép tiết mới gửi được.';
  if (res.status === 429) return 'Đã hết lượt gửi hôm nay.';
  return 'Chưa gửi được: viết tên ngắn gọn (3–40 kí tự), không kèm số điện thoại hay đường dẫn.';
}
