/**
 * Lớp độ sâu THÊM VÀO cho tay thật ở /lab: camera chiều sâu USB (luồng Z16, mm) cùng khối với camera màu đang dùng nhận tay.
 * Không có camera chiều sâu thì không ai gọi tới file này: /lab chạy bằng webcam thường như cũ.
 * Thay `z` tương đối (nhiễu) của bộ nhận tay bằng độ sâu đo thật, cùng thang với x, để nhón (`pinchRatio3`) và nghiêng cổ tay (`palmRoll`) dùng.
 */
import {makeDepthReader, median, nearestBlob} from '../../depthCam';
import {palmRoll, pinchRatio, type Pt} from './handTracker';

/** Camera màu và camera độ sâu của cùng một khối có cùng tên, chỉ khác chữ cuối "RGB" / "Depth". */
const unitOf = (label: string) => label.replace(/\s(RGB|Depth)(\s\([0-9a-f:]+\))?$/i, '').trim();
export const isDepthLabel = (label: string) => /\sDepth(\s\([0-9a-f:]+\))?$/i.test(label);
export const depthPartner = <T extends {label: string}>(rgbLabel: string, cams: T[]): T | undefined =>
  rgbLabel && !isDepthLabel(rgbLabel) ? cams.find((c) => isDepthLabel(c.label) && unitOf(c.label) === unitOf(rgbLabel)) : undefined;

/** Khoảng cách nhỏ nhất còn đo được (đo thật D435i ở 848×480: ~20 cm; gần hơn là số giả). */
export const MIN_MM = 195;
// tiêu cự (điểm ảnh) chia chiều cao ảnh màu: cảm biến màu luôn dùng đủ chiều cao, trường nhìn dọc ~42,5° ở mọi cỡ ảnh
const RGB_F_PER_H = 1.287;
// tiêu cự ảnh độ sâu chia chiều rộng: ~424 điểm ảnh ở 848×480 (trường nhìn ngang thực ~90°); lệch vài % do hiệu chỉnh `s` bù
const DEPTH_F_PER_W = 0.5;
// khoảng lệch giữa ống kính màu và mắt trái (gốc ảnh độ sâu), mm; dấu do hiệu chỉnh chọn
const BASE_MM = 15;

/** Hiệu chỉnh ánh xạ điểm ảnh màu → điểm ảnh độ sâu: hệ số co, chiều lệch hai ống kính, độ dời (điểm ảnh độ sâu). */
export type DepthCal = {s: number; sign: number; ox: number; oy: number};
export type Dims = {rw: number; rh: number; dw: number; dh: number};

/** Điểm (u, v) 0–1 trên ảnh màu, vật cách `zMm` → toạ độ điểm ảnh trên ảnh độ sâu. */
export function toDepthPx(u: number, v: number, zMm: number, c: DepthCal, m: Dims): [number, number] {
  const fr = RGB_F_PER_H * m.rh;
  const fd = DEPTH_F_PER_W * m.dw * c.s;
  return [m.dw / 2 + (fd * (u - 0.5) * m.rw) / fr + (c.sign * fd * BASE_MM) / zMm + c.ox, m.dh / 2 + (fd * (v - 0.5) * m.rh) / fr + c.oy];
}

/** Độ sâu tại điểm: phân vị 30 % các điểm đo được trong ô 5×5 (nghiêng về phía trước: đầu ngón nằm sát nền phía sau). 0 = không có. */
export function sampleAt(d: Uint16Array, w: number, h: number, x: number, y: number): number {
  const xs: number[] = [];
  const cx = Math.round(x);
  const cy = Math.round(y);
  for (let yy = cy - 2; yy <= cy + 2; yy++)
    for (let xx = cx - 2; xx <= cx + 2; xx++) if (xx >= 0 && yy >= 0 && xx < w && yy < h && d[yy * w + xx] >= MIN_MM) xs.push(d[yy * w + xx]);
  if (xs.length < 4) return 0;
  xs.sort((a, b) => a - b);
  return xs[Math.floor(xs.length * 0.3)];
}

/** Nhón theo khoảng cách 3D (cùng thang với `pinchRatio`): hai ngón chồng nhau trong ảnh nhưng lệch nhau theo chiều sâu thì không phải nhón. */
export const pinchRatio3 = (p: Pt[]): number =>
  Math.hypot(p[4].x - p[8].x, p[4].y - p[8].y, (p[4].z ?? 0) - (p[8].z ?? 0)) / (Math.hypot(p[0].x - p[9].x, p[0].y - p[9].y, (p[0].z ?? 0) - (p[9].z ?? 0)) || 1);

/**
 * Đặt `z` các khớp theo độ sâu đo (mm → cùng thang với x, so với trung vị bàn tay). Khớp đo hỏng (lỗ, đầu ngón rơi ra nền phía sau)
 * dùng `z` của bộ nhận tay dời về cùng gốc với các khớp đo được, để nhón / nghiêng không bị một khớp lạc gốc làm giật.
 * Trả `null` nếu cả bàn tay không đo được (quá gần, ra ngoài ảnh độ sâu). `n` = số khớp đo được.
 */
export function withDepth(pts: Pt[], d: Uint16Array, c: DepthCal, m: Dims, zGuess: number): {pts: Pt[]; z: number; n: number} | null {
  const mm = pts.map((p) => {
    const [x, y] = toDepthPx(p.x, p.y, zGuess, c, m);
    return sampleAt(d, m.dw, m.dh, x, y);
  });
  const ok = mm.filter(Boolean);
  if (ok.length < 8) return null;
  const z = median(ok);
  const k = (RGB_F_PER_H * m.rh) / (z * m.rw);
  const good = mm.map((v) => !!v && Math.abs(v - z) < 120);
  const off = median(pts.flatMap((p, j) => (good[j] ? [(mm[j] - z) * k - (p.z ?? 0)] : [])));
  return {z, n: good.filter(Boolean).length, pts: pts.map((p, j) => ({...p, z: good[j] ? (mm[j] - z) * k : (p.z ?? 0) + (off || 0)}))};
}

const SCALES = [0.94, 0.97, 1, 1.03, 1.06];
const R = 40;
const STEP = 2;
const SIDE = (2 * R) / STEP + 1;
/** Cộng điểm cho mọi phương án hiệu chỉnh: một khớp tay rơi vào khối vật gần nhất (= bàn tay, camera nhìn xuống) được 1 điểm. */
export function scoreCal(score: Float32Array, pts: Pt[], d: Uint16Array, m: Dims) {
  const blob = nearestBlob(d, m.dw, m.dh);
  if (!blob || blob.mm < MIN_MM) return false;
  const lo = blob.mm - 30;
  const hi = blob.mm + 150;
  let n = 0;
  for (const s of SCALES)
    for (const sign of [-1, 1]) {
      const base = pts.map((p) => toDepthPx(p.x, p.y, blob.mm, {s, sign, ox: 0, oy: 0}, m));
      for (let iy = 0; iy < SIDE; iy++)
        for (let ix = 0; ix < SIDE; ix++, n++) {
          const ox = ix * STEP - R;
          const oy = iy * STEP - R;
          let hit = 0;
          for (const [bx, by] of base) {
            const x = Math.round(bx + ox);
            const y = Math.round(by + oy);
            const v = x >= 0 && y >= 0 && x < m.dw && y < m.dh ? d[y * m.dw + x] : 0;
            if (v >= lo && v <= hi) hit++;
          }
          score[n] += hit;
        }
    }
  return true;
}
export const newScore = () => new Float32Array(SCALES.length * 2 * SIDE * SIDE);
/**
 * Khớp tay nằm trong hình bàn tay nên mọi độ dời nhỏ quanh đáp án đều được điểm tối đa (một "cao nguyên"):
 * chọn hệ số co + chiều lệch có cao nguyên điểm cao nhất, lấy TÂM cao nguyên (không lấy ô đầu tiên, sẽ lệch về một góc).
 */
export function bestCal(score: Float32Array): DepthCal {
  const per = SIDE * SIDE;
  let max = 0;
  for (let i = 0; i < score.length; i++) max = Math.max(max, score[i]);
  let best = {slice: 0, n: -1, sx: 0, sy: 0};
  for (let sl = 0; sl < score.length / per; sl++) {
    let n = 0;
    let sx = 0;
    let sy = 0;
    for (let r = 0; r < per; r++)
      if (score[sl * per + r] >= max * 0.97) {
        n++;
        sx += (r % SIDE) * STEP - R;
        sy += Math.floor(r / SIDE) * STEP - R;
      }
    if (n > best.n) best = {slice: sl, n, sx, sy};
  }
  return {s: SCALES[Math.floor(best.slice / 2)], sign: best.slice % 2 ? 1 : -1, ox: Math.round(best.sx / best.n), oy: Math.round(best.sy / best.n)};
}

const CAL_KEY = 'hands-lab-depthCal';
const CAL_FRAMES = 40;
export type DepthStatus = 'calibrating' | 'on' | 'near';

export interface DepthHands {
  /** gọi với các bàn tay thô (toạ độ 0–1 ảnh màu) mỗi khung; trả tay đã gắn z đo thật */
  annotate(hands: Pt[][], rw: number, rh: number): Pt[][];
  status(): DepthStatus;
  /** khoảng cách tay `i` → camera (mm) đo ở lần `annotate` gần nhất; undefined nếu khung đó đo hỏng */
  handMm(i: number): number | undefined;
  recalibrate(): void;
  stop(): void;
}

/** Mở camera độ sâu `deviceId` ở 848×480 (chế độ đo chuẩn) và giữ khung mới nhất. */
export async function startDepth(deviceId: string): Promise<DepthHands> {
  const stream = await navigator.mediaDevices.getUserMedia({video: {deviceId: {exact: deviceId}, width: {exact: 848}, height: {exact: 480}, frameRate: {ideal: 30}}});
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.srcObject = stream;
  await v.play();
  const dw = v.videoWidth;
  const dh = v.videoHeight;
  const reader = makeDepthReader(dw, dh);
  let frame: Uint16Array | null = null;
  let stopped = false;
  const onFrame = () => {
    if (stopped) return;
    frame = reader.read(v).slice();
    v.requestVideoFrameCallback(onFrame);
  };
  v.requestVideoFrameCallback(onFrame);
  let cal: DepthCal | null = null;
  try {
    cal = JSON.parse(localStorage.getItem(CAL_KEY) ?? 'null');
  } catch {
    /* chưa hiệu chỉnh */
  }
  let score = newScore();
  let fed = 0;
  let near = false;
  const zGuess = [0, 0];
  const seen: (number | undefined)[] = [undefined, undefined];
  // shortcut: chỉ khi phát triển, gửi trạng thái về /api/chieusau-log để kiểm trên camera thật; bỏ khi đã thử xong
  let dbg: Record<string, unknown> = {};
  const dbgTimer = process.env.NODE_ENV !== 'production' ? setInterval(() => void fetch('/api/chieusau-log', {method: 'POST', body: JSON.stringify({lab: true, cal, fed, near, ...dbg})}).catch(() => {}), 2000) : undefined;
  return {
    annotate(hands, rw, rh) {
      const m = {rw, rh, dw, dh};
      if (!frame) return hands;
      if (!cal) {
        // hiệu chỉnh: một bàn tay mở trong khung, cách camera đủ xa
        if (hands.length === 1 && hands[0]?.length === 21 && scoreCal(score, hands[0], frame, m) && ++fed >= CAL_FRAMES) {
          cal = bestCal(score);
          try {
            localStorage.setItem(CAL_KEY, JSON.stringify(cal));
          } catch {
            /* vẫn dùng trong phiên này */
          }
        }
        return hands;
      }
      near = false;
      seen[0] = seen[1] = undefined;
      return hands.map((h, i) => {
        if (h?.length !== 21) return h;
        const r = withDepth(h, frame!, cal!, m, zGuess[i] || 450);
        if (!r) {
          near = true;
          return h;
        }
        zGuess[i] = r.z;
        seen[i] = r.z;
        if (i === 0 && dbgTimer) dbg = {z: r.z, pinch2: pinchRatio(r.pts), pinch3: pinchRatio3(r.pts), rollDeg: Math.round((palmRoll(r.pts) * 180) / Math.PI), withZ: r.n, at: Date.now()};
        return r.pts;
      });
    },
    handMm: (i) => seen[i],
    status: () => (!cal ? 'calibrating' : near ? 'near' : 'on'),
    recalibrate() {
      cal = null;
      score = newScore();
      fed = 0;
      try {
        localStorage.removeItem(CAL_KEY);
      } catch {
        /* bỏ qua */
      }
    },
    stop() {
      stopped = true;
      clearInterval(dbgTimer);
      stream.getTracks().forEach((t) => t.stop());
      reader.dispose();
    },
  };
}
