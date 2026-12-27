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
/**
 * Một vật trên hình phấn cầm được: lõi, vật nặng, điện trở, điện tích, đỉnh đồ thị…
 * Tay đặt lên nét của vật nào rồi đưa đi là cầm đúng vật đó, không phải chọn trên màn chiếu.
 */
export interface InkGrip {
  /** tên vật, vd. "điện trở R₂" */
  name: string;
  /** vùng nét của riêng vật này, theo toạ độ nét vẽ */
  box: Box;
  /**
   * Tay đi từ `from` tới `to`; `was` = mọi đại lượng, lựa chọn lúc bắt đầu cầm. Trả các đại lượng (số) hay lựa chọn (chuỗi) mới, thang và bước do mô hình kẹp.
   * Phải liên tục tại `to = from` (đại lượng số không được nhảy khi vừa chạm vào vật).
   */
  move: (to: Spot, from: Spot, was: Record<string, number | string>) => Record<string, number | string>;
}
export interface ChalkHold {
  /** mã mô hình trong SceneLab, vd. PHYS_ELECTROMAGNET */
  id: string;
  /** vùng đặt tay, theo toạ độ nét vẽ */
  box: Box;
  /** giá trị của đại lượng đang cầm khi tay ở điểm này của hình vẽ; không có thì tay chạy thanh trượt theo bề ngang hình */
  value?: (at: Spot) => number;
  /** các vật cầm được trên hình; tay đặt ngoài mọi vật thì theo `value` */
  grips?: InkGrip[];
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
/** vật dưới tay: vùng hẹp nhất chứa tay, không có thì vật gần nhất trong tầm bàn tay */
export const gripUnder = (h: ChalkHold, x: number, y: number, free: (g: InkGrip) => boolean = () => true): InkGrip | null => {
  const p = h.toInk(x, y);
  const gap = (b: Box) => Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1));
  const size = (b: Box) => (b.x1 - b.x0) * (b.y1 - b.y0);
  const near = (h.grips ?? []).filter((g) => gap(g.box) < PAD && free(g));
  return near.sort((a, b) => gap(a.box) - gap(b.box) || size(a.box) - size(b.box))[0] ?? null;
};
