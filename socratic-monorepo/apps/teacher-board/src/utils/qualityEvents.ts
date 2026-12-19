/**
 * Sự kiện chất lượng của bảng (đợt Q1 của "càng dùng càng tốt", docs/ideas/VONG_QUAY_SU_DUNG.md).
 * Mỗi lần một việc thành công / thất bại (vẽ hình từ đề, thêm yêu cầu vào hình, đọc chữ viết tay, chọn mô phỏng), bảng xếp một
 * sự kiện nhỏ vào hàng đợi rồi gửi theo lô lên hub (`POST /api/v1/hub/quality/events`).
 *
 * Mức góp dữ liệu (giáo viên chọn ở hộp Cài đặt AI; lưu trên máy):
 *  - 'off'   : không gửi gì;
 *  - 'basic' : (mặc định) chỉ loại việc, thành công hay không, phiên bản, môn, vài số đếm — KHÔNG có chữ;
 *  - 'full'  : thêm chữ của đề / câu đã đọc sai và chữ đã sửa (lọc email, số điện thoại, đường dẫn trước khi gửi).
 * Không bao giờ gửi tên học sinh, ảnh hay nét bút.
 */
import {apiBase} from './apiBase';
import {loadSession} from './boardSession';
import {accessHeader} from './teacherAccess';

export type QualityKind = 'geo_draw' | 'geo_req' | 'ink_read' | 'route';
export type QualityLevel = 'off' | 'basic' | 'full';
export interface QualityEvent {
  kind: QualityKind;
  ok: boolean;
  /** chữ liên quan (đề, câu đã đọc); chỉ gửi ở mức 'full' */
  text?: string;
  /** chữ đã sửa (cặp với `text` của ink_read); chỉ gửi ở mức 'full' */
  alt?: string;
  subj?: string;
  /** số đếm / cờ / mã ngắn (templateId, engine…) */
  meta?: Record<string, number | boolean | string>;
}

const LEVEL_KEY = 'quality_level';
const DEVICE_KEY = 'quality_device';
const MAX_QUEUE = 200;
const BATCH = 50;
const FLUSH_MS = 20_000;

const store = (): Storage | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

export function getQualityLevel(): QualityLevel {
  const v = store()?.getItem(LEVEL_KEY);
  return v === 'off' || v === 'full' ? v : 'basic';
}
export function setQualityLevel(level: QualityLevel): void {
  try {
    store()?.setItem(LEVEL_KEY, level);
  } catch {
    /* bị chặn */
  }
  if (level === 'off') queue.length = 0;
}

function deviceId(): string {
  const s = store();
  let id = s?.getItem(DEVICE_KEY) || '';
  if (id.length < 16) {
    const rnd = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
    id = rnd.replace(/-/g, '').slice(0, 32);
    try {
      s?.setItem(DEVICE_KEY, id);
    } catch {
      /* không lưu được: mỗi lần mở là một máy mới, vẫn không định danh được ai */
    }
  }
  return id;
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
const PHONE = /(?<!\d)(?:\+?\d[\s.-]?){8,}(?!\d)/g;
/** Lọc chữ trước khi gửi (máy chủ lọc lại lần nữa). */
export function scrubText(t: string | undefined): string {
  if (!t) return '';
  return t.replace(EMAIL, '[email]').replace(URL_RE, '[link]').replace(PHONE, '[số]').replace(/[ \t]+/g, ' ').trim().slice(0, 300);
}

const queue: QualityEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let sender: ((body: string, headers: Record<string, string>) => Promise<unknown>) | null = null;

const version = () => (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_BOARD_VERSION) || 'dev';
const testing = () => typeof process !== 'undefined' && !!process.env.VITEST;

/** Ghi một sự kiện (không chặn, không ném lỗi). */
export function logQuality(ev: QualityEvent): void {
  const level = getQualityLevel();
  if (level === 'off') return;
  const full = level === 'full';
  queue.push({kind: ev.kind, ok: ev.ok, subj: ev.subj, meta: ev.meta, ...(full ? {text: scrubText(ev.text), alt: scrubText(ev.alt)} : {})});
  if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE);
  if (!timer && (!testing() || sender)) timer = setTimeout(() => void flushQuality(), FLUSH_MS);
}

/** Gửi hàng đợi ngay (gọi khi đóng trang hoặc trong kiểm thử). Lỗi mạng: giữ lại để lần sau gửi. */
export async function flushQuality(): Promise<number> {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!queue.length) return 0;
  const level = getQualityLevel();
  if (level === 'off') {
    queue.length = 0;
    return 0;
  }
  const batch = queue.splice(0, BATCH);
  const tok = loadSession()?.boardToken || '';
  const headers: Record<string, string> = {'Content-Type': 'application/json', ...accessHeader(), ...(tok ? {'X-Board-Token': tok} : {})};
  const body = JSON.stringify({level, device: deviceId(), events: batch.map((e) => ({...e, ver: version()}))});
  try {
    if (sender) await sender(body, headers);
    else if (!testing()) {
      const res = await fetch(`${apiBase()}/api/v1/hub/quality/events`, {method: 'POST', headers, body, keepalive: true});
      if (!res.ok && res.status >= 500) throw new Error(String(res.status));
    }
  } catch {
    queue.unshift(...batch.slice(0, Math.max(0, MAX_QUEUE - queue.length)));
    return 0;
  }
  if (queue.length) timer = setTimeout(() => void flushQuality(), FLUSH_MS);
  return batch.length;
}

/** Kiểm thử: thay cách gửi, xem / xóa hàng đợi. */
export const __quality = {
  setSender: (fn: typeof sender) => {
    sender = fn;
  },
  queue: () => queue.slice(),
  reset: () => {
    queue.length = 0;
    if (timer) clearTimeout(timer);
    timer = null;
    sender = null;
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => void flushQuality());
}
