/**
 * Thao tác THẬT trong bước chuẩn bị của bài thực hành SGK: học sinh cầm đúng vật cần dùng
 * (lọ thuốc thử, lam kính, giá ống nghiệm, chày, bóng bơm…) và làm đúng việc đó. Chỉ dùng cử chỉ 2D của webcam thường (chụm, kéo, giữ yên, vẽ vòng, chụm–nhả).
 *  - `place`: kéo vật tới chỗ đặt rồi buông (đặt lam kính lên bàn kính, giá ống vào bể ổn nhiệt, bình vào cốc nước…).
 *  - `pour`: kéo lọ / cốc tới miệng dụng cụ và GIỮ YÊN: vật tự nghiêng và rót, giữ càng lâu càng được nhiều; nhấc ra thì ngừng, không mất phần đã rót.
 *  - `stir`: đưa chày / đũa vào dụng cụ rồi di qua di lại hoặc xoay tròn, kiểu nào cũng được: tính theo quãng đường đã nghiền / khuấy.
 *  - `squeeze`: chụm vào bóng giữ để bóp, nhả ra cho phồng lại: mỗi lần chụm–nhả là một nhịp bơm.
 * Mọi đích đều rộng ≥ tầm với của tay (0,16) để tay run vẫn trúng.
 */
export type ActKind = 'place' | 'pour' | 'stir' | 'squeeze' | 'connect' | 'press' | 'turn';
export interface BenchAct {
  kind: ActKind;
  /** tên vật trong `bench-props.glb` (nút `Prop_<tên>`) */
  prop: string;
  /** chỗ vật nằm lúc đầu (hệ của bộ dụng cụ), gốc vật ở giữa đáy */
  from: [number, number, number];
  /** pour: màu tia và chất lỏng dâng lên trong dụng cụ đích */
  color?: string;
  /** pour: tên vật liệu của phần chất lỏng / hạt dựng sẵn trong bộ dụng cụ, chỉ dâng lên dần theo lượng đã rót (chưa rót thì chưa có) */
  fills?: string[];
  /** pour: số giây giữ yên để rót đủ; stir: số vòng; squeeze: số nhịp bơm */
  n?: number;
  /** place: góc quay quanh trục đứng khi đặt (rad) */
  rot?: number;
  /** place: chỗ vật nằm sau khi đặt (gốc ở giữa đáy), khi khác `at` (điểm nhắm ở miệng cốc / bể, vật thì nằm trong lòng) */
  rest?: [number, number, number];
  /** place: dùng chính phần động `Mov_<MÃ BÀI>_<part>` của bộ dụng cụ làm vật để cầm (xe, cổng quang, quả cân…) thay vì vật trong `bench-props.glb` */
  part?: number;
  /** tên vật hiện khi trỏ vào (bỏ trống = tên chung của `prop`) */
  name?: string;
  /** động từ dùng trong tab Hướng dẫn: "Rót", "Khuấy", "Bóp bóng", "Đặt" */
  verb: string;
  /** connect: đầu CỐ ĐỊNH của dây / ống (cực của thiết bị nguồn); dây võng từ đây tới đuôi phích / đầu ống học sinh cầm */
  src?: [number, number, number];
  /** connect: kiểu dây — màu, bán kính (đơn vị cảnh), độ trong (ống silicone) */
  cable?: {color: string; r: number; opacity?: number};
  /** turn: phần động bị chỉnh theo số vòng vặn (thanh đòn nghiêng `angle` rad lúc đầu, về 0 khi vặn đủ) */
  tilt?: {part: number; angle: number};
}
const act = (kind: ActKind, verb: string) => (label: string, prop: string, from: [number, number, number], at: [number, number, number], o: Partial<BenchAct> = {}) => ({label, at, act: {kind, verb, prop, from, ...o} as BenchAct});
export const place = act('place', 'Đặt');
export const pour = act('pour', 'Rót');
export const stir = act('stir', 'Khuấy');
export const squeeze = act('squeeze', 'Bóp');
/** nối dây: kéo đầu phích (dây còn nối với nguồn ở mép bàn) tới đúng chốt cần nối rồi buông */
export const connect = act('connect', 'Nối');
/** bật máy / đèn: nhấn phím của công tắc đặt trên bàn (dây đi tới `src`, chân thiết bị); `prop: 'self'` = nút nằm trên chính thiết bị ở `at` */
export const press = act('press', 'Bật');
/** vặn ốc / núm: cầm vào ốc rồi xoay hoặc miết ngang, đủ chừng `n` vòng là chỉnh xong */
export const turn = act('turn', 'Vặn');
/** dây nối: các điểm (x, y, z) của dây đi từ nguồn `a` tới đuôi phích `b`, võng xuống theo trọng lực và không chui xuống mặt bàn */
export function wirePath(a: [number, number, number], b: [number, number, number], n = 20): [number, number, number][] {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  return Array.from({length: n + 1}, (_, i) => {
    const t = i / n;
    const sag = Math.sin(Math.PI * t) * Math.min(0.35, 0.08 + len * 0.08);
    return [a[0] + (b[0] - a[0]) * t, Math.max(0.03, a[1] + (b[1] - a[1]) * t - sag), a[2] + (b[2] - a[2]) * t];
  });
}

/** vòng tròn / dải rót: bán kính nhận "đang ở trên miệng dụng cụ" (đơn vị cảnh, hệ bộ dụng cụ) */
export const OVER_R = 0.5;
/** rót: tiến độ 0–1 sau một khung hình; `over` = miệng lọ đang ở trên dụng cụ đích, `held` = đang chụm giữ */
export function pourStep(progress: number, dt: number, over: boolean, held: boolean, seconds = 2.2): number {
  return over && held ? Math.min(1, progress + dt / seconds) : progress;
}
/** góc nghiêng của lọ (rad): nghiêng dần theo tiến độ khi ở trên miệng đích, dựng thẳng khi đang mang đi */
export function pourTilt(current: number, over: boolean, held: boolean, dt: number): number {
  const goal = over && held ? 1.3 : 0.12;
  return current + (goal - current) * (1 - Math.exp(-dt * 7));
}

export interface StirState {
  /** vị trí tay lần đo trước, null = tay chưa ở trong dụng cụ */
  at: [number, number] | null;
  /** quãng đường đã nghiền / khuấy / vặn trong dụng cụ */
  total: number;
}
export const newStir = (): StirState => ({at: null, total: 0});
/** quãng tay tương ứng một "vòng" */
export const STROKE = 0.7;
/** Khuấy / nghiền / vặn: cộng quãng tay di trong dụng cụ, theo hướng nào cũng tính; rung tay dưới 4 mm cảnh thì bỏ qua, ra ngoài thì ngừng tính. */
export function stirStep(s: StirState, x: number, z: number, inside: boolean): StirState {
  if (!inside) return {at: null, total: s.total};
  if (!s.at) return {at: [x, z], total: s.total};
  const d = Math.hypot(x - s.at[0], z - s.at[1]);
  return d < 0.004 ? s : {at: [x, z], total: s.total + Math.min(d, 0.3)};
}
export const stirProgress = (s: StirState, turns: number) => Math.min(1, s.total / (STROKE * turns));

/** tầm hút: vật đang cầm lại gần chỗ của nó thì tự trượt vào khớp (đơn vị cảnh) */
export const MAGNET = 0.55;
/** mức hút 0–1 theo khoảng cách tới chỗ đặt: 0 khi còn xa, 1 khi trùng */
export const pullIn = (d: number): number => {
  const u = Math.max(0, 1 - d / MAGNET);
  return u * u * (3 - 2 * u);
};

export interface SqueezeState {
  down: boolean;
  pumps: number;
}
export const newSqueeze = (): SqueezeState => ({down: false, pumps: 0});
/** Bóp bóng: chụm trúng bóng thì bóp, nhả ra mới tính một nhịp (giữ chụm mãi không bơm thêm). */
export function squeezeStep(s: SqueezeState, pinching: boolean, onBulb: boolean): SqueezeState {
  if (pinching && onBulb) return s.down ? s : {...s, down: true};
  return s.down ? {down: false, pumps: s.pumps + 1} : s;
}
/** mức bóp của bóng 0–1 để vẽ: giảm dần khi nhả */
export const squash = (down: boolean, current: number, dt: number) => current + ((down ? 1 : 0) - current) * (1 - Math.exp(-dt * 16));

/** đặt vật: thả trong bán kính `snap` (tính trên màn hình, đơn vị chiều cao) quanh chỗ đặt thì nhận */
export const dropped = (screenDist: number, snap: number) => screenDist <= snap;
