/**
 * Khuôn nhận giọng nói: mọi nhà cung cấp (Chrome Web Speech, cầu nối máy chủ…) nói cùng một ngôn ngữ.
 * - `onPartial(text)`: chữ TẠM của đoạn đang nói (thay thế hoàn toàn lần gọi trước, có thể đổi);
 * - `onFinal(text)`: một đoạn đã CHỐT, mỗi đoạn đúng một lần;
 * - `alts`: các phương án nghe khác của đoạn đó (tốt nhất đứng trước, không gồm `text`); nhà cung cấp không có thì bỏ trống;
 * - `onError(code)`: lỗi dừng phiên; `onEnd()`: phiên đã kết thúc (do người dùng dừng hoặc do nhà cung cấp).
 * - lỗi `silent`: micro mở được mà không có tiếng / không có chữ nào (iPhone từ phiên thứ hai) → thử nhà cung cấp kế tiếp.
 * Sau `stop()` mọi lời gọi ngược bị bỏ: màn hình không nhận chữ muộn của phiên đã dừng.
 */
export type SttErrorCode = 'not-supported' | 'not-allowed' | 'no-speech' | 'network' | 'audio-capture' | 'server-unavailable' | 'silent' | 'other';

export interface SttHandlers {
  onPartial(text: string, alts?: string[]): void;
  onFinal(text: string, alts?: string[]): void;
  onError(code: SttErrorCode): void;
  onEnd(): void;
  /** chuyển sang nhà cung cấp dự phòng (để báo người dùng một dòng) */
  onFallback?(to: SttProviderId, reason: SttErrorCode): void;
  /** nhật ký sự kiện của bộ nhận giọng (trang đo dùng để tìm vì sao không nghe được) */
  onTrace?(event: string): void;
}

export interface SttSession {
  /** dừng NGAY, bỏ mọi chữ chưa tới */
  stop(): void;
  /**
   * thầy cô chạm mic để dừng: ngừng thu, đợi nhà cung cấp trả nốt chữ đã nói (chữ chốt cuối) rồi `onEnd()`. Không có thì nơi gọi dùng chữ đang có.
   * Trước đây chạm dừng = `stop()`: lời vừa nói bị vứt, lời không phải tên mô hình không bao giờ được chuyển đi.
   */
  finish?(): void;
}

export type SttProviderId = 'server' | 'chrome';

export interface SttProvider {
  id: SttProviderId;
  start(h: SttHandlers): SttSession;
}
