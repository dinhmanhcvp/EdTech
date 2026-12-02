/**
 * Làm bài khi mạng lớp chập chờn:
 * - Nháp (`loadDraft`/`saveDraft`): đáp số đang gõ, lựa chọn Đúng/Sai chưa gửi — tải lại trang không mất.
 * - Hàng chờ (`addPending`…): câu trả lời chưa gửi được vì mất mạng / máy chủ đang thức dậy được giữ trên máy và gửi lại với
 *   ĐÚNG `requestId` cũ, nên máy chủ không ghi trùng và không tính thêm lượt thử. Mỗi câu chỉ giữ ý định mới nhất.
 * Mọi truy cập localStorage đều bọc try/catch (chế độ riêng tư, bộ nhớ đầy): khi đó chỉ mất tiện ích, bài vẫn làm được.
 */
import {HubApiError} from './hubApi';

export interface PendingAnswer {
  runId: string;
  questionId: string;
  version: number;
  requestId: string;
  choice?: number;
  text?: string;
  at: number;
}

const OUTBOX = 'hub_outbox';
const DRAFT = (runId: string, questionId: string) => `hub_draft:${runId}:${questionId}`;

function read(): PendingAnswer[] {
  try {
    const v = JSON.parse(localStorage.getItem(OUTBOX) || '[]');
    return Array.isArray(v) ? v.filter((p) => p && typeof p.requestId === 'string' && typeof p.runId === 'string') : [];
  } catch {
    return [];
  }
}

function write(list: PendingAnswer[]): void {
  try {
    if (list.length) localStorage.setItem(OUTBOX, JSON.stringify(list));
    else localStorage.removeItem(OUTBOX);
  } catch {
    /* không lưu được: câu trả lời chỉ còn trong bộ nhớ của trang */
  }
}

export const pendingAnswers = (runId?: string): PendingAnswer[] => read().filter((p) => !runId || p.runId === runId);

/** Thêm vào hàng chờ; câu này đã có ý định cũ chưa gửi thì thay bằng ý định mới (không gửi đáp án em đã đổi). */
export function addPending(p: PendingAnswer): void {
  write([...read().filter((x) => !(x.runId === p.runId && x.questionId === p.questionId)), p]);
}

export function removePending(requestId: string): void {
  write(read().filter((p) => p.requestId !== requestId));
}

/** Lỗi đáng thử lại: mất mạng (fetch ném lỗi), máy chủ lỗi tạm thời / đang thức dậy (5xx). Lỗi 4xx là máy chủ đã trả lời: không thử lại. */
export const isRetryable = (e: unknown): boolean => !(e instanceof HubApiError) || e.status >= 500;

export function loadDraft(runId: string, questionId: string): string | null {
  try {
    return localStorage.getItem(DRAFT(runId, questionId));
  } catch {
    return null;
  }
}

export function saveDraft(runId: string, questionId: string, value: string): void {
  try {
    if (value) localStorage.setItem(DRAFT(runId, questionId), value);
    else localStorage.removeItem(DRAFT(runId, questionId));
  } catch {
    /* bỏ qua */
  }
}

export const clearDraft = (runId: string, questionId: string): void => saveDraft(runId, questionId, '');
