/**
 * Mô hình họ SCENE/CURVE/FEEDBACK/TRIAL không có công thức, mỗi mô hình kèm LÍ DO (kiểm thử ép phải có lí do).
 * Hiện chưa có mô hình nào "thật sự không có công thức"; những mô hình chưa viết nằm ở PENDING_THEORY bên dưới.
 */
export const EXEMPT_THEORY: Record<string, string> = {};

/**
 * CHƯA VIẾT công thức (việc còn dở, KHÔNG phải miễn). Viết xong một mô hình thì xóa mã khỏi danh sách này
 * (kiểm thử báo lỗi nếu mô hình vừa nằm ở đây vừa đã có công thức). Danh sách phải về rỗng khi hoàn tất.
 */
export const PENDING_THEORY: string[] = [
];
