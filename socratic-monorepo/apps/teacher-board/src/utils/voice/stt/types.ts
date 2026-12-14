/**
 * Khuôn nhận giọng nói: mọi nhà cung cấp (Chrome Web Speech, cầu nối máy chủ…) nói cùng một ngôn ngữ.
 * - `onPartial(text)`: chữ TẠM của đoạn đang nói (thay thế hoàn toàn lần gọi trước, có thể đổi);
 * - `onFinal(text)`: một đoạn đã CHỐT, mỗi đoạn đúng một lần;
 * - `onError(code)`: lỗi dừng phiên; `onEnd()`: phiên đã kết thúc (do người dùng dừng hoặc do nhà cung cấp).
 * Sau `stop()` mọi lời gọi ngược bị bỏ: màn hình không nhận chữ muộn của phiên đã dừng.
 */
export type SttErrorCode = 'not-supported' | 'not-allowed' | 'no-speech' | 'network' | 'audio-capture' | 'server-unavailable' | 'other';

export interface SttHandlers {
  onPartial(text: string): void;
  onFinal(text: string): void;
  onError(code: SttErrorCode): void;
  onEnd(): void;
  /** chuyển sang nhà cung cấp dự phòng (để báo người dùng một dòng) */
  onFallback?(to: SttProviderId, reason: SttErrorCode): void;
}

export interface SttSession {
  stop(): void;
}

export type SttProviderId = 'server' | 'chrome';

export interface SttProvider {
  id: SttProviderId;
  start(h: SttHandlers): SttSession;
}
