/** Gửi "nhờ dựng mô hình" lên hub. Chỉ gửi đúng đoạn chữ giáo viên thấy trong ô, khi họ bấm nút. */
import {apiBase} from '../apiBase';
import {loadSession} from '../boardSession';
import {accessHeader} from '../teacherAccess';

export async function requestModel(keyword: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const session = loadSession();
  const headers: Record<string, string> = {'Content-Type': 'application/json', ...accessHeader()};
  if (session) headers['X-Board-Token'] = session.boardToken;
  let res: Response;
  try {
    res = await fetchImpl(`${apiBase()}/api/v1/hub/models/requests`, {method: 'POST', headers, body: JSON.stringify({keyword})});
  } catch {
    return 'Không kết nối được máy chủ. Thử lại sau.';
  }
  if (res.ok) return ((await res.json()) as {state: string}).state === 'submitted'
    ? 'Mô hình này đã được dựng, đang chờ duyệt.'
    : 'Đã gửi. Mô hình được duyệt xong thì viết lại là mở được.';
  if (res.status === 401) return 'Cần mở bảng bằng mã giáo viên hoặc ghép tiết mới gửi được.';
  if (res.status === 429) return 'Đã hết lượt gửi hôm nay.';
  return 'Chưa gửi được: viết tên ngắn gọn (3–40 kí tự), không kèm số điện thoại hay đường dẫn.';
}
