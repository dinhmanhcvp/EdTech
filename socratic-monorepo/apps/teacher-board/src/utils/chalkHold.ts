/**
 * Hình vẽ phấn là chỗ cầm của mô hình. Thầy đứng ở bảng đen chỉ thấy nét phấn; mô hình hiện ở màn chiếu, chỗ khác hẳn.
 * Nên khi mô hình mở ra từ hình vẽ, vùng hình phấn (và tỉ lệ của nó) được giữ lại: tay đặt lên lõi đã vẽ, đưa qua cuộn dây đã vẽ
 * thì lõi trong mô hình đi qua cuộn dây đúng lúc đó.
 */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Spot {
  x: number;
  y: number;
}
export interface ChalkHold {
  /** mã mô hình trong SceneLab, vd. PHYS_ELECTROMAGNET */
  id: string;
  /** vùng đặt tay, theo toạ độ nét vẽ */
  box: Box;
  /** giá trị của đại lượng đang cầm khi tay ở điểm này của hình vẽ; không có thì tay chạy thanh trượt theo bề ngang hình */
  value?: (at: Spot) => number;
  /** nửa bề dài vật cầm (đơn vị của `value`): đặt tay ở đầu lõi thì lõi không nhảy tâm về dưới tay; không có = vật ở ngay dưới tay */
  half?: number;
  /** điểm trên cửa sổ (px) → toạ độ nét vẽ */
  toInk: (x: number, y: number) => Spot;
}
let cur: ChalkHold | null = null;
export const setChalkHold = (h: ChalkHold | null): void => {
  cur = h;
};
/** hình phấn của mô hình `id` (bỏ `id`: của mô hình đang mở) */
export const chalkHold = (id?: string): ChalkHold | null => (cur && (!id || cur.id === id) ? cur : null);
/** vùng hình phấn rộng thêm chừng này (đơn vị bảng, bảng rộng 1200): bàn tay to hơn nét vẽ */
const PAD = 30;
export const inHold = (h: ChalkHold, x: number, y: number): boolean => {
  const p = h.toInk(x, y);
  return p.x > h.box.x0 - PAD && p.x < h.box.x1 + PAD && p.y > h.box.y0 - PAD && p.y < h.box.y1 + PAD;
};
