/** Ba kiểu cầm vật trên hình phấn, dùng chung cho mọi bộ đọc hình (`Found.grips`) và mạch điện. */
import type {Box, InkGrip, Spot} from '../chalkHold';

/** vùng của một vật: bao các điểm, nới thêm `pad` */
export const around = (pts: Spot[], pad = 10): Box => ({
  x0: Math.min(...pts.map((p) => p.x)) - pad, y0: Math.min(...pts.map((p) => p.y)) - pad,
  x1: Math.max(...pts.map((p) => p.x)) + pad, y1: Math.max(...pts.map((p) => p.y)) + pad,
});
/** đưa tay dọc hướng `dir` (vectơ đơn vị): đại lượng đổi `per` cho mỗi đơn vị bảng, tính từ giá trị lúc cầm */
export const slide = (name: string, box: Box, key: string, dir: Spot, per: number): InkGrip => ({
  name, box, move: (to, from, was) => ({[key]: Number(was[key]) + ((to.x - from.x) * dir.x + (to.y - from.y) * dir.y) * per}),
});
/** đặt tay sát trục quay thì góc nhảy lung tung: bớt độ nhạy theo khoảng cách tới trục (60 px trở ra là đủ) */
export const arm = (from: Spot, pivot: Spot) => Math.min(1, Math.hypot(from.x - pivot.x, from.y - pivot.y) / 60);
/** tay quay quanh `pivot`: góc (độ) đổi đúng bằng góc tay đã quay; `sign` = 1 khi quay thuận chiều kim đồng hồ trên bảng thì góc tăng */
export const swing = (name: string, box: Box, key: string, pivot: Spot, sign: 1 | -1 = 1): InkGrip => ({
  name, box, move: (to, from, was) => {
    const turn = Math.atan2(to.y - pivot.y, to.x - pivot.x) - Math.atan2(from.y - pivot.y, from.x - pivot.x);
    return {[key]: Number(was[key]) + (sign * arm(from, pivot) * Math.atan2(Math.sin(turn), Math.cos(turn)) * 180) / Math.PI};
  },
});
/** đưa tay tới vật nào thì chọn vật đó */
export const choose = (name: string, box: Box, key: string, spots: {id: string; at: Spot}[]): InkGrip => ({
  name, box, move: (to) => ({[key]: spots.reduce((a, b) => (Math.hypot(b.at.x - to.x, b.at.y - to.y) < Math.hypot(a.at.x - to.x, a.at.y - to.y) ? b : a)).id}),
});
