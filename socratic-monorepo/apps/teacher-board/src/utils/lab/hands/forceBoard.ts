/**
 * Bảng từ của bài "Tổng hợp lực" (FORCE_COMPOSITION): ba lực kế móc vào một vòng nhẫn, mỗi lực kế ghim vào bảng bằng chốt ở đầu ngoài.
 * Học sinh KÉO hai lực kế (đỏ F₁, xanh F₂) trên mặt bảng: hướng kéo là phương của lực, kéo càng xa thì lò xo càng dãn (vỏ lực kế trượt ra,
 * kim chỉ đứng yên ở móc) và số chỉ càng lớn. Lực kế thứ ba (lục) tự nằm theo phương ngược hợp lực và chỉ đúng độ lớn hợp lực (vòng nhẫn cân bằng).
 * Thông số của bài vẫn là `F1`, `F2`, `a` (góc giữa F₁ và F₂) như cũ; ở đây chỉ đổi cách chỉnh. Hàm thuần, không phụ thuộc three.js.
 */
export interface PolarArm {
  /** số phần động `Mov_<MÃ>_<n>` (vỏ lực kế) */
  n: number;
  /** thông số lực của lực kế này */
  F: string;
  what: string;
}
export interface PolarBoard {
  /** tâm vòng nhẫn (hệ bộ dụng cụ), mặt bảng là mặt phẳng z = centre[2] */
  centre: [number, number, number];
  /** hai lực kế học sinh kéo */
  arms: [PolarArm, PolarArm];
  /** lực kế thứ ba (đo hợp lực), chạy theo */
  third: number;
  /** thông số góc giữa hai lực (độ) */
  angle: string;
  /** độ dãn lò xo: vỏ lực kế trượt ra `k` đơn vị cho mỗi niutơn */
  k: number;
  /** khoảng cách từ tâm vòng nhẫn tới chốt ghim ở đầu ngoài lực kế khi lực bằng 0 */
  pin: number;
}
export const BENCH_POLAR: Record<string, PolarBoard> = {
  FORCE_COMPOSITION: {centre: [0, 1.2, -0.34], arms: [{n: 3, F: 'F1', what: 'lực kế đỏ (F₁)'}, {n: 4, F: 'F2', what: 'lực kế xanh (F₂)'}], third: 5, angle: 'a', k: 0.03, pin: 0.66},
};
/** thông số này được chỉnh bằng cách kéo lực kế trên bảng (không có núm) */
export const polarOf = (expId: string, key: string): PolarBoard | undefined => {
  const b = BENCH_POLAR[expId];
  return b && (b.angle === key || b.arms.some((a) => a.F === key)) ? b : undefined;
};

const snap = (v: number, step: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v / step) * step));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** góc giữa hai phương (độ, 0–180) */
export const between = (t1: number, t2: number) => (Math.abs(wrap(t1 - t2)) * 180) / Math.PI;

/** hướng hai lực ứng với góc `aDeg`: lúc đầu đối xứng quanh phương thẳng đứng lên trên (như hình SGK) */
export const initAngles = (aDeg: number): [number, number] => {
  const h = (aDeg * Math.PI) / 360;
  return [Math.PI / 2 + h, Math.PI / 2 - h];
};

/**
 * Giữ hai hướng khớp với thông số góc: nếu góc giữa chúng khác `aDeg` (thông số đổi từ bảng điều khiển hoặc vừa làm tròn) thì
 * lực kế còn lại (`keep` = lực kế vừa kéo giữ nguyên) quay về đúng góc, cùng phía như trước.
 */
export function fitAngles(t: [number, number], aDeg: number, keep: 0 | 1 = 0): [number, number] {
  if (Math.abs(between(t[0], t[1]) - aDeg) < 0.5) return t;
  const a = (aDeg * Math.PI) / 180;
  const o = 1 - keep;
  const side = Math.sign(wrap(t[o] - t[keep])) || (keep === 0 ? -1 : 1);
  const out: [number, number] = [t[0], t[1]];
  out[o] = wrap(t[keep] + side * a);
  return out;
}

/**
 * Kéo chốt của một lực kế tới điểm (px, py) trên mặt bảng: phương lực = hướng từ tâm vòng nhẫn tới tay; độ lớn = độ dãn / k,
 * làm tròn theo bước của thanh trượt và kẹp trong [lo, hi].
 */
export function armFromPointer(b: PolarBoard, px: number, py: number, lo: number, hi: number, step: number): {theta: number; F: number} {
  const dx = px - b.centre[0];
  const dy = py - b.centre[1];
  return {theta: Math.atan2(dy, dx), F: snap((Math.hypot(dx, dy) - b.pin) / b.k, step, lo, hi)};
}

/** góc giữa hai lực kế để ghi vào thông số: làm tròn theo bước, trong [lo, hi] */
export const angleParam = (t1: number, t2: number, lo: number, hi: number, step: number) => snap(between(t1, t2), step, lo, hi);

/** lực kế thứ ba: cân bằng hai lực kia → phương ngược hợp lực, độ lớn bằng hợp lực */
export function equilibrant(F1: number, t1: number, F2: number, t2: number): {theta: number; F: number} {
  const x = F1 * Math.cos(t1) + F2 * Math.cos(t2);
  const y = F1 * Math.sin(t1) + F2 * Math.sin(t2);
  return {theta: Math.atan2(-y, -x), F: Math.hypot(x, y)};
}
