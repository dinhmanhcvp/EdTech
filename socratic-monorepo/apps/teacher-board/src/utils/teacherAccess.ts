/**
 * Mã giáo viên vào bảng: bảng web chỉ mở khi nhập đúng mã của một giáo viên (mã xem / đổi ở trang quản lý → Mã vào bảng).
 * Máy chủ trả một phiên bảng (30 ngày) lưu trong localStorage của máy; mất mạng thì vẫn mở được bằng phiên đã lưu còn hạn
 * (lớp học hay chập chờn mạng), máy chủ báo phiên không còn hiệu lực (đổi mã, khóa bảng) thì phải nhập lại.
 */
import {apiBase} from './apiBase';

export interface BoardAccess {
  token: string;
  expiresAt: number;
  teacher: {id: string; display_name: string};
}
export type CheckResult = 'ok' | 'offline' | 'invalid';

const KEY = 'board_access';

const store = (): Storage | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

/** Cổng mã có bật không: mặc định bật; `NEXT_PUBLIC_REQUIRE_TEACHER_CODE=0` tắt (chạy thử tại chỗ / bản trình diễn ngoại tuyến). */
export function teacherCodeRequired(): boolean {
  const v = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_REQUIRE_TEACHER_CODE : undefined;
  return v !== '0' && v !== 'false' && v !== 'off';
}

export function loadAccess(now = Date.now() / 1000): BoardAccess | null {
  try {
    const v = JSON.parse(store()?.getItem(KEY) || 'null');
    if (!v || typeof v.token !== 'string' || typeof v.expiresAt !== 'number' || !v.teacher) return null;
    return v.expiresAt > now ? (v as BoardAccess) : null;
  } catch {
    return null;
  }
}

function saveAccess(a: BoardAccess | null): void {
  try {
    if (a) store()?.setItem(KEY, JSON.stringify(a));
    else store()?.removeItem(KEY);
  } catch {
    /* bị chặn */
  }
}

export class UnlockError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function unlockBoard(code: string, fetchImpl: typeof fetch = fetch): Promise<BoardAccess> {
  let res: Response;
  try {
    res = await fetchImpl(`${apiBase()}/api/v1/board/unlock`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({code})});
  } catch {
    throw new UnlockError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0);
  }
  if (!res.ok) {
    let detail = '';
    try {
      const d = (await res.json())?.detail;
      detail = typeof d === 'string' ? d : '';
    } catch {
      /* không phải JSON */
    }
    throw new UnlockError(detail || (res.status === 401 ? 'Mã không đúng.' : `Máy chủ trả lỗi ${res.status}.`), res.status);
  }
  const a = (await res.json()) as BoardAccess;
  saveAccess(a);
  return a;
}

/** Hỏi máy chủ phiên đã lưu còn dùng được không. Mất mạng / máy chủ lỗi → 'offline' (giữ phiên). */
export async function checkAccess(fetchImpl: typeof fetch = fetch): Promise<CheckResult> {
  const a = loadAccess();
  if (!a) return 'invalid';
  try {
    const res = await fetchImpl(`${apiBase()}/api/v1/board/access`, {headers: {'X-Board-Access': a.token}});
    if (res.status === 401) {
      saveAccess(null);
      return 'invalid';
    }
    return res.ok ? 'ok' : 'offline';
  } catch {
    return 'offline';
  }
}

export async function lockBoard(fetchImpl: typeof fetch = fetch): Promise<void> {
  const a = loadAccess();
  saveAccess(null);
  if (!a) return;
  try {
    await fetchImpl(`${apiBase()}/api/v1/board/lock`, {method: 'POST', headers: {'X-Board-Access': a.token}});
  } catch {
    /* mất mạng: phiên trên máy đã xóa, máy chủ tự hết hạn */
  }
}

/** Header gắn vào lời gọi máy chủ của bảng (sự kiện chất lượng…) để tính cho đúng giáo viên. */
export function accessHeader(): Record<string, string> {
  const a = loadAccess();
  return a ? {'X-Board-Access': a.token} : {};
}
