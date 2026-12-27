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

/** Phiên bản hub đứng sau một mô hình đang mở (chỉ bản do AI dựng): để báo sai, nhờ sửa. `key` = khóa bản chưa duyệt. */
export interface HubSource {
  mid: string;
  version: number;
  key: string;
}
export const hubModels = new Map<string, HubSource>();

export const REPORT_KINDS = {knowledge: 'Sai kiến thức', picture: 'Hình sai hoặc khó nhận ra', text: 'Chữ hoặc số sai', action: 'Thao tác không chạy', other: 'Khác'};

async function send(src: HubSource, what: 'reports' | 'revise', body: object, fetchImpl: typeof fetch): Promise<Response | string> {
  let res: Response;
  try {
    res = await fetchImpl(`${apiBase()}/api/v1/hub/models/${encodeURIComponent(src.mid)}/${src.version}/${what}`, {method: 'POST', headers: auth(), body: JSON.stringify({...body, key: src.key})});
  } catch {
    return 'Không kết nối được máy chủ. Thử lại sau.';
  }
  if (res.ok) return res;
  if (res.status === 401) return 'Cần mở bảng bằng mã giáo viên hoặc ghép tiết mới gửi được.';
  if (res.status === 429) return 'Đã hết lượt gửi hôm nay.';
  if (res.status === 404) return 'Phiên bản này không còn trên máy chủ. Mở lại mô hình rồi thử lại.';
  return 'Chưa gửi được. Viết rõ hơn một chút rồi thử lại.';
}

export async function reportModel(src: HubSource, kind: string, note: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await send(src, 'reports', {kind, note}, fetchImpl);
  return typeof res === 'string' ? res : 'Đã gửi báo cáo cho người phụ trách.';
}

/** Việc sửa vào chung danh sách theo dõi với việc nhờ dựng: thẻ góc dưới báo khi mở thử được. */
export async function reviseModel(src: HubSource, say: string, name: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await send(src, 'revise', {say}, fetchImpl);
  if (typeof res === 'string') return res;
  const job = (await res.json()) as {id: string};
  keep([...sentJobs().filter((j) => j.id !== job.id), {id: job.id, keyword: name}]);
  return 'Đã gửi. Sửa xong bảng sẽ báo để thầy cô mở thử; bản đang dùng giữ nguyên tới khi được duyệt.';
}
