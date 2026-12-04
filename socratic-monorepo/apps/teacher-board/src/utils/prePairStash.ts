/**
 * Bảng đang có nội dung (chưa thuộc tiết nào) mà được ghép với một tiết → ghép thay toàn bộ bảng. Cất bản cũ trên CHÍNH máy này để
 * ngắt ghép / hết tiết xong còn khôi phục được (trước đây mất hẳn, kể cả khi giáo viên ghép bằng điện thoại và không thấy cảnh báo).
 * Chỉ giữ một bản, tối đa 12 giờ; khôi phục xong thì xóa.
 */
import type {Stroke} from './lassoGeometry';

const KEY = 'socratic_board_before_pair';
export const STASH_MAX_AGE_MS = 12 * 3600 * 1000;

const store = (): Storage | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

export function stashBoard(pages: Stroke[][], now = Date.now()): boolean {
  if (!pages.some((p) => p.length > 0)) return false;
  try {
    store()?.setItem(KEY, JSON.stringify({at: now, pages}));
    return true;
  } catch {
    return false; // đầy bộ nhớ (ảnh lớn): bỏ qua, không chặn việc ghép
  }
}

export function readStash(now = Date.now()): {at: number; pages: Stroke[][]} | null {
  try {
    const raw = store()?.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as {at?: number; pages?: Stroke[][]};
    if (!d || typeof d.at !== 'number' || !Array.isArray(d.pages) || now - d.at > STASH_MAX_AGE_MS) {
      store()?.removeItem(KEY);
      return null;
    }
    return {at: d.at, pages: d.pages};
  } catch {
    return null;
  }
}

export function clearStash(): void {
  try {
    store()?.removeItem(KEY);
  } catch {
    /* bỏ qua */
  }
}
