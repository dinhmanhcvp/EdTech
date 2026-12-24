/**
 * Mô hình mở trong lúc học sinh làm bài kiểm tra (`/xem?…&thu=1`): chỉ còn hình 2D, thanh kéo và số đo để em tự rút ra quy luật.
 * Mọi chỗ nói sẵn lời giải (lý thuyết, gợi ý Socratic, lời mô tả hiện tượng) hỏi hàm này để tự ẩn.
 */
export const quizTrial = (): boolean => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('thu') === '1';
