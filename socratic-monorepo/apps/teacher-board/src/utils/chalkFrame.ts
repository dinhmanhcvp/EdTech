/**
 * Khung cảm ứng hồng ngoại gắn trên bảng phấn, màn chiếu đặt riêng cạnh bảng.
 *
 * Windows nhận khung như màn cảm ứng HID (Chrome báo `pointerType: 'touch'`, có `width/height` là cỡ vết chạm, px CSS).
 * - Vết nhỏ (đầu phấn, đầu ngón) đi thẳng vào bảng như nét viết → nhận dạng / Trực quan như cũ.
 * - Vết to (bàn tay, cục sắt, vật đang cầm) bị chặn ở pha capture, không thành nét, và phát vị trí qua `handBus`
 *   để mô hình đang mở cho một đại lượng chạy theo tay.
 * Ngưỡng cỡ vết đo trên chính khung đó ở trang `/khung` (mỗi khung báo cỡ khác nhau), lưu trong localStorage.
 */

export interface ChalkFrameConfig {
  on: boolean;
  /** cạnh vết chạm (px CSS) lớn hơn mức này là tay / vật */
  handPx: number;
  /** cạnh vết lớn nhất (px) của đầu phấn đã đo ở /khung; chưa đo thì dùng CHALK_TIP_PX */
  tipPx?: number;
  /** bề rộng cả bàn tay (px), đo ở /khung: tới `fistPx` là nắm tay, từ `openPx` là xòe tay; chưa đo thì dùng FIST_R, OPEN_R */
  fistPx?: number;
  openPx?: number;
  /**
   * Biến đổi 4 góc (ma trận 3×3, theo hàng): toạ độ khung báo (u, v chia cửa sổ) → vị trí trên màn chiếu.
   * Khung lắp xoay / lật / vùng viết khác tỉ lệ màn chiếu thì nét ra xoay, lệch; hiệu chỉnh 4 góc ở /khung sửa cả ba.
   */
  map?: number[];
  /** dải nút dán trên bảng phấn (giấy in / nam châm): tâm từng ô theo u, v màn chiếu; chạm nhanh vào ô = lệnh của ô */
  buttons?: Partial<Record<ChalkCmd, [number, number]>>;
}

/** lệnh của dải nút trên bảng phấn, theo thứ tự in trên dải */
export const CHALK_CMDS = ['visualize', 'undo', 'erase', 'ask', 'page', 'hand'] as const;
export type ChalkCmd = (typeof CHALK_CMDS)[number];
export const CHALK_CMD_LABEL: Record<ChalkCmd, string> = {visualize: 'Trực quan', undo: 'Hoàn tác', erase: 'Xóa phần vừa viết', ask: 'Hỏi AI', page: 'Trang mới', hand: 'Tay điều khiển'};

export const CHALK_FRAME_KEY = 'socratic.chalkFrame';
/** sự kiện cửa sổ khi chạm một ô của dải nút: CustomEvent, detail = ChalkCmd; bảng nghe trong SmartboardCanvas */
export const CHALK_CMD = 'chalk:cmd';
/** mô phỏng đang nhận tay (bảng có thể mở nhiều mô phỏng): khung mô phỏng chạm / dùng gần nhất; null = chưa ai */
export const handFocus: {el: Element | null} = {el: null};
/** Đặt thanh trượt gốc theo vị trí tay u (0 mép trái → 1 mép phải), kẹp theo bước, báo cho React như khi kéo. */
export function driveRange(input: HTMLInputElement, u: number): void {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const step = Number(input.step) > 0 ? Number(input.step) : 1;
  const v = Math.min(max, Math.max(min, Math.round((min + Math.min(1, Math.max(0, u)) * (max - min) - min) / step) * step + min));
  const next = String(Number(v.toFixed(6)));
  if (input.value === next) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, next);
  input.dispatchEvent(new Event('input', {bubbles: true}));
  input.dispatchEvent(new Event('change', {bubbles: true}));
}
/** cùng mức chống lòng bàn tay của bảng (`PALM_CONTACT_PX`) khi chưa hiệu chỉnh */
export const DEFAULT_HAND_PX = 44;
/** trang đang bật chế độ bảng phấn (installChalkFrame đã gắn) */
export const chalkActive = (): boolean => typeof document !== 'undefined' && document.documentElement.hasAttribute('data-chalk');

export function loadChalkFrame(): ChalkFrameConfig {
  try {
    const raw = JSON.parse(localStorage.getItem(CHALK_FRAME_KEY) || '{}');
    const map = Array.isArray(raw.map) && raw.map.length === 9 && raw.map.every(Number.isFinite) ? (raw.map as number[]) : undefined;
    const pt = (q: unknown) => (Array.isArray(q) && q.length === 2 && q.every(Number.isFinite) ? (q as [number, number]) : undefined);
    const buttons: Partial<Record<ChalkCmd, [number, number]>> = {};
    for (const c of CHALK_CMDS) {
      const q = pt((raw.buttons as Record<string, unknown> | undefined)?.[c]);
      if (q) buttons[c] = q;
    }
    // bản cũ chỉ có một nút Trực quan
    if (!buttons.visualize && pt(raw.button)) buttons.visualize = pt(raw.button);
    const button = Object.keys(buttons).length ? buttons : undefined;
    return {on: raw.on === true, handPx: Number(raw.handPx) > 0 ? Number(raw.handPx) : DEFAULT_HAND_PX, ...(Number(raw.tipPx) > 0 ? {tipPx: Number(raw.tipPx)} : {}), ...(Number(raw.fistPx) > 0 && Number(raw.openPx) > Number(raw.fistPx) ? {fistPx: Number(raw.fistPx), openPx: Number(raw.openPx)} : {}), ...(map ? {map} : {}), ...(button ? {buttons: button} : {})};
  } catch {
    return {on: false, handPx: DEFAULT_HAND_PX};
  }
}

type P2 = [number, number];
/** Phép chiếu phối cảnh đưa 4 điểm `src` về 4 điểm `dst` (thứ tự tương ứng); null khi suy biến (3 điểm thẳng hàng, chạm trùng). */
export function homography(src: P2[], dst: P2[]): number[] | null {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y, X]);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-9) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  const h = [...A.map((r, i) => r[8] / r[i]), 1];
  // góc chạm sai thứ tự: đường "vô cực" cắt ngang vùng viết, nét văng khỏi màn
  return src.every(([x, y]) => h[6] * x + h[7] * y + 1 > 0) || src.every(([x, y]) => h[6] * x + h[7] * y + 1 < 0) ? h : null;
}

/** giữ một góc tối thiểu chừng này (ms): khung báo các chạm chớp nhoáng khi vừa đặt tay, không được lấy làm góc */
export const CORNER_HOLD_MS = 450;
/** điểm mới chờ chừng này (ms) xem có điểm khác chạm xuống cùng lúc không: có → bàn tay / vật, không → nét phấn */
export const GROUP_MS = 120;
/** "gần nhau" khi gom điểm thành một bàn tay: tỉ lệ bề ngang màn */
export const GROUP_R = 0.25;
/** hai chỗ chạm cách nhau từ mức này (tỉ lệ bề ngang màn, chừng một gang tay) và ở trên hai vật khác nhau là hai bàn tay */
export const HAND_APART = 0.1;
/** bán kính mỗi ô của dải nút (tỉ lệ bề ngang màn): cỡ lòng bàn tay trên bảng; chạm rơi vào ô gần nhất trong bán kính này */
export const BUTTON_R = 0.035;
/** cùng một ô chạm lại trong chừng này (ms) chỉ tính một lệnh */
export const CMD_REPEAT_MS = 500;
/** điểm tay không cập nhật quá chừng này (ms) coi là điểm kẹt của khung */
export const HAND_STALE_MS = 3000;
/** phần bù cú nhảy còn lại sau mỗi lần rê (0..1, nhỏ = về đúng vị trí nhanh) */
export const HAND_SMOOTH = 0.5;
/** bàn tay mới đặt xuống chờ chừng này (ms) mới điều khiển mô hình: trong lúc đó có phấn chạm gần là tay tì để viết */
export const HAND_WAIT_MS = 500;
/**
 * Người viết phấn chỉ thấy nét phấn, không thấy mô hình, nên phân biệt ba việc theo cách tay thật sự làm:
 * - viết: đầu phấn đi, các điểm bàn tay quanh nó gần như đứng yên;
 * - tì tay: bàn tay nằm yên → không đổi gì trên mô hình, dù để bao lâu;
 * - cầm vật: cả bàn tay cùng rời chỗ đặt.
 */
/** bàn tay phải rời chỗ đặt chừng này (px) mới tính là đang kéo */
export const HAND_MOVE_PX = 14;
/** đặt trúng vật rồi kéo đi xa chừng này (px) thì cầm luôn, không chờ hết HAND_WAIT_MS (tay tì không đi xa vậy trước khi phấn chạm) */
export const HAND_GO_PX = 60;
/** vừa viết gần đó trong chừng này (ms): tay đặt xuống nhiều khả năng là để viết tiếp → chờ gấp đôi, không cầm nhanh */
export const WRITE_RECENT_MS = 1500;
/** điểm nhỏ chạm muộn cạnh bàn tay, tự đi chừng này (px) trong khi bàn tay đứng yên = đầu phấn (phấn mòn, khung báo to hơn đầu phấn đã đo) */
export const PEN_ALONE_PX = 24;
/** chưa đo cỡ phấn ở /khung: vết từ mức này (px) đặt lên vật đã vẽ là ngón tay (khung đo 21/12: phấn 1 px, ngón 4–8 px) */
const FINGER_PX = 4;
/** sự kiện cửa sổ: tay đặt lên bảng (không trúng vật, không trên mô hình) rồi kéo đi hoặc để yên REST_MS: CustomEvent, detail = [x, y] (px) chỗ đặt, rồi các chỗ đi qua; bảng mở mô hình của hình vẽ ở đó */
export const CHALK_TOUCH = 'chalk:touch';
/** tay đặt tới chừng này (ms) mà chưa đảo chiều mới phát CHALK_TOUCH: giẻ lau thì đã đưa đi đưa lại rồi */
export const TOUCH_MS = 700;
/** tay đặt yên trên hình chừng này (ms) mà không có phấn chạm gần: cũng phát CHALK_TOUCH (tay tì để viết thì phấn đã chạm trong vòng nửa giây) */
export const REST_MS = 1200;
/** sự kiện cửa sổ: đang lau bảng bằng khăn / tay, CustomEvent<ChalkWipe>; bảng xóa đúng phần nét đó để màn chiếu khớp với bảng đen */
export const CHALK_WIPE = 'chalk:wipe';
/** vùng khăn vừa quét (px cửa sổ); first = bắt đầu một lượt lau */
export type ChalkWipe = {x0: number; y0: number; x1: number; y1: number; first: boolean};
/** Bảng cho biết vùng này (px màn hình) có nét phấn không; chưa gắn thì coi như có (không biết thì vẫn cho lau). */
export const chalkInk: {under: ((z: Omit<ChalkWipe, 'first'>) => boolean) | null} = {under: null};
/** đi chừng này (px) mới xét chiều đi của tay; đảo chiều đủ WIPE_TURNS lần ở chỗ không có vật cầm = đang lau */
const WIPE_STEP_PX = 40;
const WIPE_TURNS = 2;
/**
 * Dáng tay (người dùng chốt): NẮM TAY = tương tác với mô hình, XÒE TAY rồi xoa = xóa bảng. Khung chỉ báo các điểm chạm nên phân biệt bằng
 * bề rộng cả bàn tay. Khoảng giữa hai mức là chưa rõ → theo luật cũ (kéo là cầm, đưa đi đưa lại là lau). Tỉ lệ bề ngang màn, tính cho bảng 2,4–3,6 m.
 */
export type Pose = 'fist' | 'open' | null;
const FIST_R = 0.035;
const OPEN_R = 0.055;
/** các ngón của bàn tay xòe chạm không cùng lúc: trong chừng này (ms) dáng tay còn được xét lại, sau đó đang cầm vật thì giữ nguyên là cầm */
const POSE_MS = 250;
/** bề rộng (px) của các điểm chạm cùng lúc, kể cả cỡ từng vết */
export const handSpan = (ps: {x: number; y: number; r: number}[]): number =>
  ps.length ? Math.max(Math.max(...ps.map((q) => q.x + q.r)) - Math.min(...ps.map((q) => q.x - q.r)), Math.max(...ps.map((q) => q.y + q.r)) - Math.min(...ps.map((q) => q.y - q.r))) : 0;
export const poseOf = (span: number, cfg: Pick<ChalkFrameConfig, 'fistPx' | 'openPx'>, W: number): Pose =>
  span >= (cfg.openPx ?? OPEN_R * W) ? 'open' : span <= (cfg.fistPx ?? FIST_R * W) ? 'fist' : null;
/** Hai mức từ số đo thật ở /khung; null khi hai dáng tay báo rộng gần như nhau (khung không phân biệt được). */
export function poseLimits(fist: number[], open: number[]): {fistPx: number; openPx: number} | null {
  if (!fist.length || !open.length) return null;
  const q = (xs: number[], k: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(k * xs.length))];
  const [lo, hi] = [q(fist, 0.9), q(open, 0.1)];
  return hi > lo * 1.2 ? {fistPx: Math.round(lo + (hi - lo) / 3), openPx: Math.round(lo + (2 * (hi - lo)) / 3)} : null;
}
/** nét phấn không báo gì quá chừng này (ms) mà đã có đầu phấn khác chạm xuống: khung quên báo nhấc, kết thúc nét cũ */
export const INK_STALE_MS = 400;
/** chế độ "Tay điều khiển" (ô Tay trên dải nút) tự tắt sau chừng này (ms) không có chạm nào */
export const HAND_MODE_IDLE_MS = 30000;
/** cạnh vết (px) tới mức này là đầu phấn: không bao giờ bị gộp vào bàn tay chỉ vì nằm gần (khung đo 21/12: phấn 1 px, ngón 4–8 px) */
export const CHALK_TIP_PX = 2;
/** số đo để chỉnh HAND_WAIT_MS trên khung thật: phấn chạm sau tay tì bao lâu (ms), cỡ vết tay tì (px); 20 lần gần nhất, /khung hiện ra */
export const CHALK_STATS_KEY = 'socratic.chalkStats';
export type ChalkStats = {restDelayMs: number[]; restPx: number[]};
export function loadChalkStats(): ChalkStats {
  try {
    const r = JSON.parse(localStorage.getItem(CHALK_STATS_KEY) || '{}');
    const nums = (x: unknown) => (Array.isArray(x) ? x.filter(Number.isFinite).slice(-20) : []) as number[];
    return {restDelayMs: nums(r.restDelayMs), restPx: nums(r.restPx)};
  } catch {
    return {restDelayMs: [], restPx: []};
  }
}
/** chạm nút: nhấc trong chừng này (ms) và không rê quá BUTTON_R mới tính là bấm */
export const BUTTON_TAP_MS = 900;
/**
 * Chốt một góc hiệu chỉnh từ các vị trí khung báo khi giữ tay (u, v chia cửa sổ): lấy trung bình.
 * Từ chối khi giữ quá ngắn hoặc trùng chỗ một góc đã chốt (khung đo ngày 21/12 báo 3 góc liền vào cùng một chỗ).
 */
export function cornerFromHold(prev: P2[], pts: P2[], ms: number): {ok: P2} | {err: string} {
  if (!pts.length || ms < CORNER_HOLD_MS) return {err: 'Giữ phấn / ngón tay yên ở góc khoảng nửa giây rồi mới nhấc.'};
  const p: P2 = [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length];
  if (prev.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.25)) return {err: 'Điểm này trùng góc vừa chạm — chạm đúng góc đang hiện trên màn.'};
  return {ok: p};
}

export function applyMap(h: number[], u: number, v: number): P2 {
  const w = h[6] * u + h[7] * v + h[8];
  return [(h[0] * u + h[1] * v + h[2]) / w, (h[3] * u + h[4] * v + h[5]) / w];
}

export function saveChalkFrame(c: ChalkFrameConfig): void {
  localStorage.setItem(CHALK_FRAME_KEY, JSON.stringify(c));
}

/** gom điểm tay thành từng bàn tay: cách nhau quá `R` là hai tay / hai người riêng */
const clusters = <T extends {p: P2}>(hs: T[], R: number): T[][] =>
  hs.reduce<T[][]>((cs, h) => {
    const near = cs.filter((c) => c.some((q) => Math.hypot(q.p[0] - h.p[0], q.p[1] - h.p[1]) < R));
    return [...cs.filter((c) => !near.includes(c)), [...near.flat(), h]];
  }, []);

type Contact = {pointerType: string; width?: number; height?: number};
export const contactPx = (e: Contact): number => Math.max(e.width ?? 0, e.height ?? 0);
export const isHandContact = (e: Contact, handPx: number): boolean => e.pointerType === 'touch' && contactPx(e) > handPx;

/**
 * Ngưỡng giữa cỡ vết phấn và cỡ vết tay đã đo: giữa phân vị 90 của phấn và phân vị 10 của tay.
 * null khi hai nhóm chồng nhau (khung không báo cỡ vết, hoặc báo cùng một cỡ) — khi đó không phân biệt được theo cỡ.
 */
export function thresholdBetween(chalk: number[], hand: number[]): number | null {
  if (!chalk.length || !hand.length) return null;
  const q = (xs: number[], k: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(k * xs.length))];
  const lo = q(chalk, 0.9);
  const hi = q(hand, 0.1);
  return hi > lo * 1.3 ? Math.round((lo + hi) / 2) : null;
}

/** vị trí tay trên khung: u, v ∈ [0, 1] theo bề ngang / bề dọc cửa sổ (khung ánh xạ cả màn chiếu, bảng chạy toàn màn hình) */
export interface HandPos {
  u: number;
  v: number;
  down: boolean;
  /** bàn tay vừa rồi hóa ra là tay tì để viết: trả đại lượng về giá trị trước khi tay đặt xuống */
  cancel?: boolean;
  /** false: tay mới đặt, chưa rời chỗ → vật cầm được thì cầm sẵn, thanh trượt thì chưa đổi */
  moved?: boolean;
}
type HandListener = (h: HandPos) => void;
const handListeners = new Set<HandListener>();

/**
 * Vật cầm được trên mô hình (vòng cam trên hình 2D, vật kéo được trong 3D): tay đặt xuống TRÚNG vật thì cầm vật, vật đi theo tay
 * (toạ độ màn hình px); trượt khỏi vật lúc đặt thì tay về cách cũ (đại lượng đang chọn theo bề ngang khung).
 */
export interface GrabTarget {
  /** khoảng cách (px) từ điểm tay tới vật, null = không trúng */
  hit(x: number, y: number): number | null;
  start(x: number, y: number): void;
  move(x: number, y: number): void;
  end(): void;
  /** tay tì để viết: trả mọi thứ về như trước khi cầm */
  cancel(): void;
  /** vùng cầm là hình phấn trên bảng (chalkHold), không phải mô hình trên màn chiếu */
  onChalk?: boolean;
  /**
   * Tay đặt ở (x, y) không trúng vật nào (thầy đứng ở bảng đen không biết vật nằm đâu): vật của mô hình này đang ở đâu trên màn (px)
   * để đi theo tay từ xa, dời bao nhiêu thì vật dời bấy nhiêu. null = mô hình không nhận tay ở chỗ đó.
   */
  reach?(x: number, y: number): [number, number] | null;
  /** vật đang ở đâu trên màn (px), để dấu tay hiện ngay tại vật khi cầm từ xa */
  spot?(): [number, number] | null;
  /** bản riêng cho tay khác khi bản này đang có tay cầm: chỉ nhận những vật còn trống của cùng mô hình; không khai = mô hình một vật */
  fork?(): GrabTarget;
}
const grabTargets = new Set<GrabTarget>();
/** bản đang được một tay cầm → mô hình gốc của nó */
const inUse = new Map<GrabTarget, GrabTarget>();
/** [chỗ nhận tay, mô hình gốc] cho một tay mới */
const open = (): [GrabTarget, GrabTarget][] => {
  const busy = new Set(inUse.values());
  return [...grabTargets].flatMap((t): [GrabTarget, GrabTarget][] => {
    const g = busy.has(t) ? t.fork?.() : t;
    return g ? [[g, t]] : [];
  });
};
const nearest = (x: number, y: number): [GrabTarget, GrabTarget] | null => {
  let best: [GrabTarget, GrabTarget] | null = null;
  let bd = Infinity;
  for (const q of open()) {
    const d = q[0].hit(x, y);
    if (d !== null && d < bd) [bd, best] = [d, q];
  }
  return best;
};
let grabbing: GrabTarget | null = null;
let passing = false;
/** đang cầm từ xa: độ lệch vật − tay (px) */
let far: [number, number] | null = null;
const drop = () => {
  if (grabbing) inUse.delete(grabbing);
  grabbing = far = null;
};
export const handGrab = {
  add(t: GrabTarget): () => void {
    grabTargets.add(t);
    if (t.onChalk) {
      // tay đang đặt sẵn trên hình phấn khi mô hình vừa mở ra: cầm luôn, buông vật của mô hình trước (nếu đang cầm từ xa)
      passing = false;
      if (far) {
        grabbing?.cancel();
        drop();
      }
    }
    return () => {
      grabTargets.delete(t);
      if (grabbing && inUse.get(grabbing) === t) drop();
      for (const [g, root] of inUse) if (root === t) inUse.delete(g);
    };
  },
  /** đang cầm trúng vật (cầm từ xa không tính: tay vẫn có thể đang đưa vào một hình vẽ khác) */
  get active(): boolean {
    return !!grabbing && !far;
  },
  get holding(): boolean {
    return !!grabbing;
  },
  /** vật đang cầm từ xa ở đâu trên màn; null = tay cầm trúng vật, hoặc không cầm gì */
  spot(): [number, number] | null {
    return (far && grabbing?.spot?.()) || null;
  },
  /** điểm (px) có trúng vật cầm nào không; `chalkOnly`: chỉ tính vật vẽ bằng phấn */
  over(x: number, y: number, chalkOnly = false): boolean {
    return [...grabTargets, ...inUse.keys()].some((t) => (!chalkOnly || t.onChalk) && t.hit(x, y) !== null);
  },
  /** tay thứ hai trở đi đặt ở (x, y): cầm vật còn trống gần nhất, đi riêng với tay đang cầm; null = không có vật trống ở đó */
  take(x: number, y: number): Pick<GrabTarget, 'move' | 'end' | 'cancel' | 'spot'> | null {
    const q = nearest(x, y);
    if (!q) return null;
    const [g, root] = q;
    inUse.set(g, root);
    g.start(x, y);
    // mô hình đóng lại giữa chừng thì `inUse` không còn g: tay này thành tay không
    const live = (f: () => void) => inUse.has(g) && f();
    return {
      move: (u, v) => void live(() => g.move(u, v)),
      end: () => void live(() => (inUse.delete(g), g.end())),
      cancel: () => void live(() => (inUse.delete(g), g.cancel())),
      spot: () => (inUse.has(g) ? g.spot?.() ?? null : null),
    };
  },
  /** true = lượt tay này thuộc một vật cầm (không phát tiếp cho cách điều khiển cũ) */
  route(h: HandPos): boolean {
    const x = h.u * window.innerWidth;
    const y = h.v * window.innerHeight;
    if (h.cancel) {
      const g = grabbing;
      drop();
      passing = false;
      g?.cancel();
      return !!g;
    }
    if (grabbing) {
      if (h.down) grabbing.move(x + (far?.[0] ?? 0), y + (far?.[1] ?? 0));
      else {
        const g = grabbing;
        drop();
        g.end();
      }
      return true;
    }
    if (!h.down) {
      passing = false;
      return false;
    }
    if (passing) return false;
    const best = nearest(x, y);
    if (!best) {
      if (h.moved === false) return false; // tay còn nằm yên: chưa biết là cầm hay tì
      for (const [t, root] of open()) {
        const p = t.reach?.(x, y);
        if (!p) continue;
        grabbing = t;
        inUse.set(t, root);
        far = [p[0] - x, p[1] - y];
        t.start(p[0], p[1]);
        return true;
      }
      passing = true; // không mô hình nào nhận: để nguyên cho cách cũ tới khi nhấc tay
      return false;
    }
    grabbing = best[0];
    inUse.set(...best);
    grabbing.start(x, y);
    grabbing.move(x, y);
    return true;
  },
};

/** lượt tay đang phát cho cách điều khiển cũ (thanh trượt) */
let busDown = false;
export const handBus = {
  publish(h: HandPos) {
    if (handGrab.route(h)) return;
    if (h.down && h.moved === false) return; // tay tì đặt yên trong khung mô hình không được làm đại lượng nhảy
    if (h.moved !== undefined && !h.down && !busDown) return;
    busDown = h.down;
    handListeners.forEach((fn) => fn(h));
  },
  subscribe(fn: HandListener): () => void {
    handListeners.add(fn);
    return () => {
      handListeners.delete(fn);
    };
  },
  get listening(): boolean {
    return handListeners.size > 0;
  },
};

/**
 * Bật chế độ bảng phấn cho cả trang. Trả hàm gỡ.
 * - Tay / vật: vết to, hoặc vài điểm chạm xuống gần nhau trong GROUP_MS (khung thật báo bàn tay thành nhiều điểm 4–8 px).
 *   Không thành nét; vị trí (trung bình các điểm) phát qua `handBus`. Một điểm đã là tay thì cả lần chạm đó là tay.
 * - Mọi chạm của khung bị chặn và phát lại sau GROUP_MS (đủ, đúng thứ tự) ở vị trí đã sửa theo `cfg.map` (cùng mã điểm, cỡ vết),
 *   tới phần tử dưới điểm chạm lúc đặt xuống (như cảm ứng thật: cả lần chạm thuộc phần tử đó); chạm nhanh tại chỗ thành `click`
 *   ở vị trí đã sửa, còn `click` gốc của trình duyệt (rơi vào chỗ chưa sửa) bị bỏ.
 */
/** ô lựa chọn do AI đưa ra (mô hình, hình giống, chữ đọc được): trên bảng phấn phóng to và phải chạm giữ mới chọn, tay lướt qua không chọn nhầm */
export const PICK_SEL = '[data-testid^="route-pick-"],[data-testid^="sketch-alt-"],[data-testid^="ocr-alt-"],[data-testid^="hand-pick-"]';
export const PICK_ZONES = '[data-testid="route-pick-chip"],[data-testid="route-pick-panel"],[data-testid="sketch-alts"],[data-testid="ocr-bubble-menu"]';
export const PICK_HOLD_MS = 500;
/**
 * Hình và khung chữ của mô hình trên bảng (khung 3D, SVG, lý thuyết — không phải nút, ô, thanh trượt): phấn đi thành nét ở đây là VIẾT,
 * không xoay / kéo mô hình (thầy nhìn bảng đen, không thấy mô hình nằm dưới chỗ viết). Chạm nhanh tại chỗ vẫn giao cho mô hình.
 */
export const isModelSurface = (el: Element | null): boolean =>
  !!el?.closest?.('[data-testid="simulation-widget"]') && !!el.closest('canvas, svg, [data-preset]') && !el.closest('button, a, input, select, textarea, label, [role="button"], [role="slider"]');
export const INK_SEL = '[data-testid="chalkboard-canvas"]';
/** chỗ phấn đi qua mà không phải là viết: mô hình (có luật riêng), ô lựa chọn, ô nhập, thanh trượt. Thanh công cụ nằm đè lên bảng thì thầy không thấy → vẫn là chỗ viết */
const NOT_INK = `[data-testid="simulation-widget"],[data-chalk-tab],${PICK_SEL},input,select,textarea,[role="slider"]`;
/** thanh công cụ nổi trên bảng: để mờ, vì nét phấn viết được ở cả phía dưới chúng */
const CHROME = '[data-board-chrome],[data-testid="smartboard-toolbar"],[data-testid="ai-fab-root"],button[class*="left-3 bottom-"]';
export const PICK_SCALE = 1.8;
/** Tab Khung: phần tử mang thuộc tính này là mô hình nổi trên bảng. Chạm rồi rê ở đó là cầm vật ngay (phấn, bút, ngón hay cả bàn tay),
 * không thành nét, không phải chờ như khi tay tì; chạm nhanh vẫn là bấm. */
export const GRAB_ATTR = 'data-chalk-grab';
const CONTROL = 'button,a,input,select,textarea,label,[role="button"],[role="slider"]';

export function installChalkFrame(cfg: ChalkFrameConfig, target: Window = window): () => void {
  const doc = target.document;
  const hands = new Set<number>();
  const owners = new Map<number, {el: Element | null; x: number; y: number; t: number; far: boolean; hold: Snap[] | null; last: Snap; zone: boolean}>();
  const ours = new WeakSet<Event>();
  let lastUp = -1e9;
  /** chỗ nhấc phấn gần nhất */
  let lastInk: P2 | null = null;
  const at = (e: PointerEvent): P2 => {
    if (!cfg.map) return [e.clientX, e.clientY];
    const W = target.innerWidth || 1;
    const H = target.innerHeight || 1;
    const [u, v] = applyMap(cfg.map, e.clientX / W, e.clientY / H);
    return [u * W, v * H];
  };
  const pos = ([x, y]: P2, down: boolean): HandPos => ({
    u: Math.min(1, Math.max(0, x / (target.innerWidth || 1))),
    v: Math.min(1, Math.max(0, y / (target.innerHeight || 1))),
    down,
  });
  const onGrab = (el: Element | null | undefined) => !!el?.closest?.(`[${GRAB_ATTR}]`);
  const isTip = (e: Contact) => contactPx(e) > 0 && contactPx(e) <= Math.max(CHALK_TIP_PX, cfg.tipPx ?? 0);
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  type Snap = {type: string; pointerId: number; pointerType: string; isPrimary: boolean; width: number; height: number; pressure: number; buttons: number; button: number; timeStamp: number; p: P2};
  const snap = (e: PointerEvent, p: P2): Snap => ({type: e.type, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, width: e.width, height: e.height, pressure: e.pressure, buttons: e.buttons, button: e.button, timeStamp: e.timeStamp, p});
  const replay = (s: Snap) => {
    const o = owners.get(s.pointerId);
    if (!o?.el) return;
    const [x, y] = s.p;
    const ev = new PointerEvent(s.type, {
      bubbles: true, cancelable: true, composed: true,
      pointerId: s.pointerId, pointerType: s.pointerType, isPrimary: s.isPrimary,
      width: s.width, height: s.height, pressure: s.pressure, buttons: s.buttons, button: s.button,
      clientX: x, clientY: y, screenX: x + (target.screenX ?? 0), screenY: y + (target.screenY ?? 0),
    });
    ours.add(ev);
    o.el.dispatchEvent(ev);
  };
  /** một sự kiện của nét phấn (đã qua thời gian chờ): giao cho phần tử dưới điểm đặt xuống */
  const chalk = (s: Snap) => {
    const id = s.pointerId;
    if (s.type === 'pointerdown') {
      for (const [k, q] of [...owners]) if (k !== id && s.timeStamp - q.last.timeStamp > INK_STALE_MS) chalk({...q.last, type: 'pointerup', buttons: 0, timeStamp: s.timeStamp});
      const ink = doc.querySelector(INK_SEL);
      const el = doc.elementFromPoint(s.p[0], s.p[1]);
      const free = !!ink && !!el && el !== ink && !el.closest(NOT_INK);
      // đầu phấn luôn là viết; vết to hơn (ngón tay, phấn mòn) và trên hình mô hình: giữ lại tới khi biết là nét viết (đi xa) hay chạm nhanh
      const zone = onGrab(el) && !el?.closest(CONTROL);
      const write = free && isTip(s) && !zone;
      owners.set(id, {el: write ? ink : el, x: s.p[0], y: s.p[1], t: s.timeStamp, far: false, hold: zone || (!write && ink && (free || isModelSurface(el))) ? [] : null, last: s, zone});
    }
    const o = owners.get(id);
    if (!o) return;
    o.last = s;
    if (Math.hypot(s.p[0] - o.x, s.p[1] - o.y) > 12) o.far = true;
    if (o.hold) {
      o.hold.push(s);
      const end = s.type === 'pointerup' || s.type === 'pointercancel';
      if (!o.far && !end) return;
      if (o.far && o.zone) {
        owners.delete(id);
        if (end) return;
        if (another(id, [o.x, o.y], s.timeStamp, contactPx(s), true)) return moveExtra(id, s.p, s.timeStamp);
        toHand(id, [o.x, o.y], s.timeStamp, contactPx(s));
        const h = handAt.get(id);
        if (h) h.p = s.p;
        publishHand(s.timeStamp, true);
        return;
      }
      if (o.far) o.el = doc.querySelector(INK_SEL) ?? o.el; // thành nét: viết lên bảng
      const q = o.hold;
      o.hold = null;
      q.slice(0, -1).forEach(replay);
    }
    replay(s);
    if (s.type === 'pointerup' || s.type === 'pointercancel') {
      owners.delete(id);
      lastUp = s.timeStamp;
      if (o.far) lastInk = s.p;
      const pick = o.el?.closest?.(PICK_SEL);
      pick?.removeAttribute('data-chalk-holding');
      const held = s.timeStamp - o.t;
      // chạm nhanh tại chỗ trên nút / ô chọn: bấm ở vị trí đã sửa; ô lựa chọn thì phải giữ đủ PICK_HOLD_MS
      if (s.type === 'pointerup' && !o.far && (pick ? held >= PICK_HOLD_MS : held < 600) && o.el) {
        const under = doc.elementFromPoint(s.p[0], s.p[1]);
        const svg = o.el.closest?.('svg');
        if (under === o.el && 'click' in o.el) (o.el as HTMLElement).click();
        // hình SVG của mô hình không có click(), và hình đang chạy thì phần tử dưới tay đổi liên tục: gửi cú bấm kèm toạ độ cho cả khung
        else if (svg && under?.closest?.('svg') === svg) o.el.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, clientX: s.p[0], clientY: s.p[1]}));
      }
    } else if (s.type === 'pointerdown') {
      o.el?.closest?.(PICK_SEL)?.setAttribute('data-chalk-holding', '');
    }
  };
  // điểm mới chờ GROUP_MS: bàn tay đặt xuống thành vài điểm gần như cùng lúc, đầu phấn chỉ một điểm
  const pending = new Map<number, {t0: number; p0: P2; tip: boolean; evs: Snap[]; timer: ReturnType<typeof setTimeout>}>();
  const flush = (id: number) => {
    const q = pending.get(id);
    if (!q) return;
    clearTimeout(q.timer);
    pending.delete(id);
    q.evs.forEach(chalk);
  };
  /** p: chỗ hiện tại, p0: chỗ đặt xuống */
  const handAt = new Map<number, {p: P2; p0: P2; t: number; r: number}>();
  /** điểm nhỏ chạm muộn cạnh bàn tay: giữ sự kiện để phát lại nếu hóa ra là đầu phấn */
  const late = new Map<number, {evs: Snap[]; others: Map<number, P2>}>();
  /** điểm tay bị bỏ vì lâu không cập nhật: rê tiếp thì nhận lại (tay cầm vật giữ yên để giảng rồi mới kéo) */
  const lost = new Set<number>();
  /** tay chạm xuống khi đang có nét phấn = tì tay lúc viết: không điều khiển mô hình */
  const rest = new Set<number>();
  /** vị trí tay đã phát (null = chưa có tay). Bàn tay báo nhiều điểm: ngón nhấc / chạm làm tâm nhảy → bù cú nhảy đó (bias), bù nhỏ dần khi rê */
  let smooth: P2 | null = null;
  const mean = (ps: P2[]): P2 => [ps.reduce((a, q) => a + q[0], 0) / ps.length, ps.reduce((a, q) => a + q[1], 0) / ps.length];
  let bias: P2 = [0, 0];
  let ids = '';
  const live = (now: number) => {
    // điểm kẹt (khung không báo nhấc): quá HAND_STALE_MS không cập nhật thì bỏ
    for (const [id, q] of handAt) if (now - q.t > HAND_STALE_MS) {
      handAt.delete(id);
      hands.delete(id);
      rest.delete(id);
      late.delete(id);
      lost.add(id);
    }
    return [...handAt].filter(([id]) => !rest.has(id)).map(([, q]) => q.p);
  };
  const publishHand = (now: number, down: boolean) => {
    if (!live(now).length) return;
    let mine = [...handAt].filter(([id]) => !rest.has(id)).map(([id, q]) => ({...q, id}));
    // đang cầm vật mà có thêm bàn tay khác đặt lên bảng: vật chỉ theo bàn tay đã cầm nó, không nhảy vào giữa hai tay
    if (sess?.driving && smooth) {
      const at0 = smooth;
      const had = ids.split(',');
      const far = (h: typeof mine) => Math.min(...h.map((q) => Math.hypot(q.p[0] - at0[0], q.p[1] - at0[1])));
      const each = clusters(mine, GROUP_R * (target.innerWidth || 1));
      const own = each.find((h) => h.some((q) => had.includes(String(q.id)))) ?? each.reduce((a, b) => (far(b) < far(a) ? b : a));
      if (!own.some((q) => had.includes(String(q.id))) && far(own) > GROUP_R * (target.innerWidth || 1)) {
        // tay cầm đã nhấc, chỉ còn tay người khác: buông vật ở chỗ nó đang đứng
        handBus.publish({...pos(smooth, false), moved: sess.moved});
        clear();
      } else mine = own;
    }
    const c = mean(mine.map((q) => q.p));
    // bàn tay đã dời bao xa: trung bình độ dời của từng điểm (ngón thêm / bớt không tính là dời)
    const from = mean(mine.map((q) => q.p0));
    const gone = Math.hypot(c[0] - from[0], c[1] - from[1]);
    if (sess && gone >= HAND_MOVE_PX) sess.moved = true;
    if (sess?.driving && now - sess.t0 >= POSE_MS) sess.fixed = true;
    if (sess && !sess.fixed) {
      // hai nắm tay ở xa nhau không phải một bàn tay xòe: đo từng bàn tay
      const each = clusters([...handAt].filter(([id]) => !rest.has(id)).map(([, q]) => q), GROUP_R * (target.innerWidth || 1));
      sess.span = Math.max(sess.span, ...each.map((h) => handSpan(h.map((q) => ({x: q.p[0], y: q.p[1], r: q.r})))));
      sess.pose = poseOf(sess.span, cfg, target.innerWidth || 1);
      if (sess.pose === 'open' && sess.driving && !handMode) {
        // ngón đầu chạm trước nên lỡ cầm vật: bàn tay xòe thì trả vật về
        handBus.publish({...pos(smooth ?? c, false), cancel: true});
        sess.driving = false;
        clear();
      }
    }
    if (!direct() && sess && wiping(sess, c, gone)) return;
    if (!direct() && sess && !sess.driving) {
      const quick = sess.wait === HAND_WAIT_MS && gone >= HAND_GO_PX && handGrab.over(from[0], from[1]);
      if (now - sess.t0 < sess.wait && !quick) return;
    }
    if (sess && !sess.driving) {
      sess.driving = true;
      // vật được cầm ở chỗ ĐẶT tay: đặt đúng lõi rồi kéo ngay thì lúc hết chờ tay đã rời lõi
      if (gone > 0) handBus.publish({...pos(from, true), moved: handMode || sess.moved});
    }
    const key = mine.map((q) => q.id).join(',');
    if (smooth && key !== ids) bias = [smooth[0] - c[0], smooth[1] - c[1]];
    else bias = [bias[0] * HAND_SMOOTH, bias[1] * HAND_SMOOTH];
    ids = key;
    smooth = [c[0] + bias[0], c[1] + bias[1]];
    handBus.publish({...pos(smooth, down), moved: handMode || !!sess?.moved});
    if (!direct() && sess?.moved && !sess.turns && now - sess.t0 >= TOUCH_MS && !handGrab.active && !onModel(from) && (!sess.touched || Math.hypot(c[0] - sess.touched[0], c[1] - sess.touched[1]) >= WIPE_STEP_PX)) {
      // đặt tay cạnh hình rồi đưa vào hình cũng được: báo chỗ đặt, rồi báo tiếp dọc đường đi
      target.dispatchEvent(new CustomEvent(CHALK_TOUCH, {detail: sess.touched ? c : from}));
      sess.touched = c;
    }
  };
  const onModel = ([x, y]: P2) => !!doc.elementFromPoint(x, y)?.closest?.('[data-testid="simulation-widget"]') || handGrab.over(x, y);
  /** Đưa đi đưa lại ở chỗ không có vật cầm = đang lau bảng: trả vật (nếu lỡ cầm), xóa nét dưới khăn kể từ chỗ đặt. */
  const wiping = (q: NonNullable<typeof sess>, c: P2, gone: number): boolean => {
    const hs = [...handAt].filter(([id]) => !rest.has(id)).map(([, h]) => h);
    const pad = (h: (typeof hs)[number]) => Math.max(h.r, 20);
    // mỗi bàn tay một vùng (gộp lại là xóa oan cả khoảng giữa); có nhiều tay thì tay để yên (người khác, điểm kẹt) không lau
    const each = clusters(hs, GROUP_R * (target.innerWidth || 1));
    const box = (k: typeof hs) => ({x0: Math.min(...k.map((h) => h.p[0] - pad(h))), y0: Math.min(...k.map((h) => h.p[1] - pad(h))), x1: Math.max(...k.map((h) => h.p[0] + pad(h))), y1: Math.max(...k.map((h) => h.p[1] + pad(h)))});
    const stays = (k: typeof hs) => each.length > 1 && k.every((h) => Math.hypot(h.p[0] - h.p0[0], h.p[1] - h.p0[1]) < HAND_MOVE_PX);
    const zones = each.filter((k) => !stays(k)).map(box);
    const send = (z: Omit<ChalkWipe, 'first'>, first: boolean) => target.dispatchEvent(new CustomEvent(CHALK_WIPE, {detail: {...z, first}}));
    if (q.wipe) {
      zones.forEach((z) => send(z, false));
      return true;
    }
    q.trail.push(...zones);
    q.pivot ??= c;
    const go: P2 = [c[0] - q.pivot[0], c[1] - q.pivot[1]];
    const len = Math.hypot(...go);
    const open = q.pose === 'open';
    // tay xòe đưa đi là xóa ngay; vừa viết xong gần đó thì có thể là tay tì đang dời theo dòng: phải đưa đi đưa lại
    const palm = open && q.wait === HAND_WAIT_MS && gone >= WIPE_STEP_PX;
    if (len < WIPE_STEP_PX && !palm) return open; // tay xòe không bao giờ cầm vật
    const dir: P2 = [go[0] / len, go[1] / len];
    if (q.dir && dir[0] * q.dir[0] + dir[1] * q.dir[1] < -0.5) {
      q.turns++;
      if (!onModel(c)) q.rubs++;
    }
    q.dir = dir;
    q.pivot = c;
    if (q.rubs < WIPE_TURNS && !palm) return open;
    // nắm tay khi đang có mô hình: lắc, đưa zíc zắc vẫn là cầm
    if (q.pose === 'fist' && (handGrab.holding || handBus.listening)) {
      q.rubs = -Infinity;
      return false;
    }
    // đang cầm vật từ xa mà cả đường tay đi không có nét phấn nào: không có gì để lau, là đang lắc / đưa vật zíc zắc
    if (!open && handGrab.holding && chalkInk.under && !q.trail.some(chalkInk.under)) {
      q.rubs = -Infinity;
      return false;
    }
    q.wipe = true;
    if (q.driving) handBus.publish({...pos(smooth ?? c, false), cancel: true});
    q.driving = false;
    clear();
    // vùng đã ghi của tay để yên (ghi lúc nó còn là tay duy nhất) cũng bỏ
    const idle = each.filter(stays).map(box);
    const m = HAND_MOVE_PX;
    q.trail.filter((z) => !idle.some((i) => z.x0 >= i.x0 - m && z.y0 >= i.y0 - m && z.x1 <= i.x1 + m && z.y1 <= i.y1 + m)).forEach((z, i) => send(z, i === 0));
    return true;
  };
  // chỉ nét phấn đã xác nhận (điểm còn chờ gom có thể là chính bàn tay này)
  // chỉ tính nét đang viết GẦN tay (người khác viết ở đầu kia bảng không liên quan); nét khung quên báo nhấc thì thôi sau HAND_STALE_MS
  const writing = (p: P2, now: number) => [...owners.values()].some((o) => now - o.last.timeStamp <= HAND_STALE_MS && Math.hypot(o.last.p[0] - p[0], o.last.p[1] - p[1]) < GROUP_R * (target.innerWidth || 1));
  /** một lượt tay: từ điểm tay đầu tiên tới khi nhấc hết. rest = cả lượt là tay tì; driving = đã giao cho mô hình; moved = đã rời chỗ đặt */
  let sess: {
    t0: number; px: number; wait: number; rest: boolean; driving: boolean; moved: boolean; timer: ReturnType<typeof setTimeout> | null;
    /** chỗ phát CHALK_TOUCH gần nhất; số lần đảo chiều, và số lần đảo chiều ở ngoài mọi vật cầm / mô hình; đang lau; các vùng đã quét từ lúc đặt tay */
    touched: P2 | null; turns: number; rubs: number; wipe: boolean; pivot: P2 | null; dir: P2 | null; trail: Omit<ChalkWipe, 'first'>[];
    /** tay đặt xuống trên mô hình nổi của tab Khung */
    zone: boolean;
    /** bề rộng lớn nhất của bàn tay từ lúc đặt, dáng tay suy ra, và đã chốt dáng tay chưa */
    span: number; pose: Pose; fixed: boolean;
  } | null = null;
  /** chế độ Tay điều khiển: mọi chạm (trừ dải nút) là tương tác, không chờ, không tay tì */
  let handMode = false;
  let modeTimer: ReturnType<typeof setTimeout> | null = null;
  /** lượt tay này chắc chắn là điều khiển, không phải tì tay hay lau */
  const direct = () => handMode || (!!sess?.zone && sess.pose !== 'open');
  const toHand = (id: number, p: P2, now: number, px = 0) => {
    live(now); // bỏ điểm kẹt trước: điểm kẹt không được giữ lượt tay cũ mãi
    if (!handAt.size) {
      if (sess?.timer) clearTimeout(sess.timer);
      const wrote = lastInk && now - lastUp < WRITE_RECENT_MS && Math.hypot(lastInk[0] - p[0], lastInk[1] - p[1]) < GROUP_R * (target.innerWidth || 1);
      const wait = wrote ? 2 * HAND_WAIT_MS : HAND_WAIT_MS;
      sess = {t0: now, px, wait, rest: false, driving: false, moved: false, timer: null, touched: null, turns: 0, rubs: 0, wipe: false, pivot: null, dir: null, trail: [], zone: onGrab(doc.elementFromPoint(p[0], p[1])), span: 0, pose: null, fixed: false};
      // tay đứng yên qua hết thời gian chờ vẫn phải bắt đầu điều khiển
      if (!direct()) sess.timer = setTimeout(() => {
        if (sess && !sess.rest) publishHand(now + wait, true);
        drawDot(now + wait);
        const me = sess;
        if (sess) sess.timer = setTimeout(() => {
          if (!me || sess !== me || me.rest || me.touched || me.wipe || me.turns || handGrab.active || !handAt.size) return;
          const c = mean([...handAt.values()].map((q) => q.p));
          if (onModel(c)) return;
          me.touched = c;
          target.dispatchEvent(new CustomEvent(CHALK_TOUCH, {detail: c}));
        }, Math.max(0, REST_MS - wait) + (wait > HAND_WAIT_MS ? HAND_WAIT_MS : 0));
      }, wait);
    }
    if (sess) sess.px = Math.max(sess.px, px);
    hands.add(id);
    lost.delete(id);
    handAt.set(id, {p, p0: p, t: now, r: px / 2});
    if (!direct() && (writing(p, now) || sess?.rest)) {
      rest.add(id);
      if (sess) sess.rest = true;
    }
  };
  /** phấn chạm xuống gần một lượt tay chưa tì: lượt đó là tay tì; nếu đã kịp điều khiển thì trả đại lượng về như cũ */
  const restNear = (p: P2, now: number) => {
    if (direct() || !sess || sess.rest) return;
    live(now);
    const R = GROUP_R * (target.innerWidth || 1);
    if ([...handAt.values()].some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < R)) asRest(now);
  };
  /** cả lượt tay hiện tại là tay tì để viết */
  const asRest = (now: number) => {
    if (!sess || sess.rest) return;
    sess.rest = true;
    handAt.forEach((_, id) => rest.add(id));
    const st = loadChalkStats();
    try {
      localStorage.setItem(CHALK_STATS_KEY, JSON.stringify({restDelayMs: [...st.restDelayMs, Math.round(now - sess.t0)].slice(-20), restPx: [...st.restPx, sess.px].slice(-20)}));
    } catch {
      // không lưu được số đo thì thôi, không ảnh hưởng viết
    }
    if (sess.driving && smooth) handBus.publish({...pos(smooth, false), cancel: true});
    clear();
  };
  /**
   * Tay thứ hai trở đi (bạn khác, hay tay kia của thầy) đặt lên một vật còn trống trong khi đã có tay ở vật khác: có lượt cầm riêng,
   * không cộng vào tâm bàn tay đang cầm. Lượt này chỉ cầm và buông; lau, mở mô hình vẫn là việc của lượt chính.
   */
  interface Extra {
    pts: Map<number, {p: P2; p0: P2; t: number; r: number}>;
    t0: number;
    /** trên mô hình nổi của tab Khung: cầm ngay, không có chuyện tì tay */
    zone: boolean;
    hold: ReturnType<typeof handGrab.take>;
    /** tay xòe, tay tì, hay không còn vật trống: để yên tới khi nhấc */
    idle: boolean;
    smooth: P2 | null;
    bias: P2;
    ids: string;
    dot: HTMLElement | null;
  }
  const extras: Extra[] = [];
  const gapTo = (ps: Iterable<{p: P2}>, p: P2) => Math.min(Infinity, ...[...ps].map((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1])));
  const extraOf = (id: number) => extras.find((e) => e.pts.has(id));
  const endExtra = (e: Extra, how: 'end' | 'cancel') => {
    e.hold?.[how]();
    e.hold = null;
    e.dot?.remove();
    extras.splice(extras.indexOf(e), 1);
  };
  const idleExtra = (e: Extra) => {
    e.hold?.cancel();
    e.hold = null;
    e.idle = true;
    e.dot?.removeAttribute('data-state');
  };
  /** điểm vừa đặt ở p thuộc một bàn tay khác tay chính: ghi vào lượt riêng của tay đó */
  const another = (id: number, p: P2, now: number, px: number, zone: boolean): boolean => {
    // khung quên báo nhấc. Lâu hơn hẳn mức của tay chính: thầy có thể giữ yên vật để giảng, khung không báo gì khi điểm đứng yên
    for (const e of [...extras]) if ([...e.pts.values()].every((q) => now - q.t > 10 * HAND_STALE_MS)) endExtra(e, 'end');
    const W = target.innerWidth || 1;
    const main = gapTo(handAt.values(), p);
    const e = extras.map((x) => ({x, d: gapTo(x.pts.values(), p)})).sort((a, b) => a.d - b.d)[0];
    const pt = {p, p0: p, t: now, r: px / 2};
    const apart = Math.min(main, e?.d ?? Infinity) >= HAND_APART * W && handGrab.over(p[0], p[1]);
    if (apart && !sess) return false; // tay chính đã nhấc: tay mới đặt lên vật khác thành tay chính
    const busy = !!sess && handAt.size > 0 && !sess.rest && !sess.wipe && sess.pose !== 'open' && (zone || now - sess.t0 >= GROUP_MS || main >= GROUP_R * W)
      && (handGrab.holding || [...handAt.values()].some((q) => handGrab.over(q.p0[0], q.p0[1])));
    if (apart && busy) {
      const mark = doc?.createElement('div') ?? null;
      mark?.setAttribute('data-chalk-dot', '');
      if (mark) doc.body?.appendChild(mark);
      extras.push({pts: new Map([[id, pt]]), t0: now, zone, hold: null, idle: !zone && writing(p, now), smooth: null, bias: [0, 0], ids: '', dot: mark});
      return true;
    }
    if (!e || e.d >= main || e.d >= GROUP_R * W) return false;
    e.x.pts.set(id, pt);
    return true;
  };
  const moveExtra = (id: number, p: P2, now: number) => {
    const e = extraOf(id)!;
    const q = e.pts.get(id)!;
    q.p = p;
    q.t = now;
    if (e.idle) return;
    const ps = [...e.pts.values()].filter((h) => now - h.t <= HAND_STALE_MS);
    if ((!e.hold || now - e.t0 < POSE_MS) && poseOf(handSpan(ps.map((h) => ({x: h.p[0], y: h.p[1], r: h.r}))), cfg, target.innerWidth || 1) === 'open') return idleExtra(e);
    const c = mean(ps.map((h) => h.p));
    const from = mean(ps.map((h) => h.p0));
    const gone = Math.hypot(c[0] - from[0], c[1] - from[1]);
    if (!e.hold) {
      if (gone < (e.zone || now - e.t0 >= HAND_WAIT_MS ? HAND_MOVE_PX : HAND_GO_PX)) return;
      e.hold = handGrab.take(from[0], from[1]);
      if (!e.hold) return idleExtra(e);
    }
    const key = [...e.pts].filter(([, h]) => ps.includes(h)).map(([k]) => k).join(',');
    e.bias = e.smooth && key !== e.ids ? [e.smooth[0] - c[0], e.smooth[1] - c[1]] : [e.bias[0] * HAND_SMOOTH, e.bias[1] * HAND_SMOOTH];
    e.ids = key;
    e.smooth = [c[0] + e.bias[0], c[1] + e.bias[1]];
    e.hold.move(e.smooth[0], e.smooth[1]);
    e.dot?.setAttribute('data-state', 'on');
    if (e.dot) e.dot.style.transform = `translate(${e.smooth[0]}px, ${e.smooth[1]}px)`;
  };
  const clear = () => {
    smooth = null;
    bias = [0, 0];
    ids = '';
  };
  /** nhấc hết tay: buông vật, xong lượt */
  const finish = () => {
    if (smooth && sess?.driving) handBus.publish({...pos(smooth, false), moved: sess.moved});
    clear();
    if (sess?.timer) clearTimeout(sess.timer);
    sess = null;
  };
  /** điểm nhỏ chạm muộn này có tự đi trong khi bàn tay đứng yên không (null = chưa đủ xa để biết) */
  const penAlone = (id: number, p: P2): boolean | null => {
    const q = late.get(id);
    if (!q) return false;
    const go = Math.hypot(p[0] - q.evs[0].p[0], p[1] - q.evs[0].p[1]);
    if (go < PEN_ALONE_PX) return null;
    return [...q.others].every(([k, was]) => {
      const now = handAt.get(k)?.p;
      return !now || Math.hypot(now[0] - was[0], now[1] - was[1]) < go / 4;
    });
  };
  const setHandMode = (on: boolean) => {
    handMode = on;
    if (modeTimer) clearTimeout(modeTimer);
    modeTimer = on ? setTimeout(() => setHandMode(false), HAND_MODE_IDLE_MS) : null;
    if (on) doc?.documentElement.setAttribute('data-chalk-hand', '');
    else doc?.documentElement.removeAttribute('data-chalk-hand');
  };
  const presses = new Map<number, {t0: number; p0: P2; moved: boolean; cmd: ChalkCmd}>();
  let lastCmd: {cmd: ChalkCmd | null; t: number} = {cmd: null, t: -1e9};
  /** ô gần nhất trong BUTTON_R, hoặc null */
  const onButton = ([x, y]: P2): ChalkCmd | null => {
    const W = target.innerWidth || 1;
    const H = target.innerHeight || 1;
    let best: ChalkCmd | null = null;
    let bd = BUTTON_R * W;
    for (const c of CHALK_CMDS) {
      const b = cfg.buttons?.[c];
      const d = b ? Math.hypot(x - b[0] * W, y - b[1] * H) : Infinity;
      if (d < bd) [best, bd] = [c, d];
    }
    return best;
  };
  /** dấu tay trên màn chiếu: vòng xám = đang chờ (có thể là tay tì), chấm cam = đang điều khiển; tay tì để viết thì ẩn */
  const dot = doc?.createElement('div');
  const drawDot = (now: number) => {
    if (!dot) return;
    const ps = live(now);
    if (!ps.length || !sess) return dot.removeAttribute('data-state');
    const c = sess.wipe ? mean(ps) : handGrab.spot() ?? smooth ?? [ps.reduce((a, q) => a + q[0], 0) / ps.length, ps.reduce((a, q) => a + q[1], 0) / ps.length];
    dot.setAttribute('data-state', sess.wipe ? 'wipe' : handMode || handGrab.holding || (sess.driving && sess.moved) ? 'on' : 'wait');
    dot.style.transform = `translate(${c[0]}px, ${c[1]}px)`;
  };
  const onPointer = (e: PointerEvent) => {
    handle(e);
    if (e.pointerType !== 'touch' || ours.has(e)) return;
    drawDot(e.timeStamp);
    // mô hình vẽ lại sau sự kiện này một nhịp: chấm đặt lại vào chỗ mới của vật
    if (handGrab.holding) target.requestAnimationFrame?.(() => handGrab.holding && drawDot(e.timeStamp));
  };
  const handle = (e: PointerEvent) => {
    if (ours.has(e) || e.pointerType !== 'touch') return;
    swallow(e);
    const p = at(e);
    const id = e.pointerId;
    const end = e.type === 'pointerup' || e.type === 'pointercancel';
    // dải nút: chạm trong một ô không thành nét; nhấc nhanh tại chỗ = lệnh của ô
    // trượt từ nút đi (đẩy nam châm / giấy sang chỗ khác) = dời nút theo, lưu khi nhấc
    const hit = e.type === 'pointerdown' ? onButton(p) : null;
    if (hit) {
      presses.set(id, {t0: e.timeStamp, p0: p, moved: false, cmd: hit});
      return;
    }
    const pr = presses.get(id);
    if (pr) {
      const W = target.innerWidth || 1;
      if (!pr.moved && Math.hypot(p[0] - pr.p0[0], p[1] - pr.p0[1]) > BUTTON_R * W) pr.moved = true;
      if (pr.moved) cfg.buttons = {...cfg.buttons, [pr.cmd]: [Math.min(1, Math.max(0, p[0] / W)), Math.min(1, Math.max(0, p[1] / (target.innerHeight || 1)))]};
      if (!end) return;
      presses.delete(id);
      if (pr.moved) saveChalkFrame(cfg);
      else if (e.type === 'pointerup' && e.timeStamp - pr.t0 < BUTTON_TAP_MS && onButton(p) === pr.cmd && !(lastCmd.cmd === pr.cmd && e.timeStamp - lastCmd.t < CMD_REPEAT_MS)) {
        // một ngón khung báo thành 2 điểm: chỉ một lệnh (Hoàn tác hai lần là mất việc)
        lastCmd = {cmd: pr.cmd, t: e.timeStamp};
        if (pr.cmd === 'hand') setHandMode(!handMode);
        target.dispatchEvent(new CustomEvent(CHALK_CMD, {detail: pr.cmd}));
      }
      return;
    }
    if (handMode && modeTimer) {
      clearTimeout(modeTimer);
      modeTimer = setTimeout(() => setHandMode(false), HAND_MODE_IDLE_MS);
    }
    const px = contactPx(e);
    const tip = isTip(e);
    if (e.type === 'pointerdown' && tip && !handMode) {
      restNear(p, e.timeStamp);
      extras.filter((x) => !x.zone && gapTo(x.pts.values(), p) < GROUP_R * (target.innerWidth || 1)).forEach(idleExtra); // phấn chạm cạnh tay: tay ấy tì để viết
    }
    if (e.type === 'pointerdown' && (handMode || !tip)) {
      const near = [...pending].filter(([, q]) => !q.tip && e.timeStamp - q.t0 < GROUP_MS && Math.hypot(q.p0[0] - p[0], q.p0[1] - p[1]) < GROUP_R * (target.innerWidth || 1));
      // gần một điểm tay đang có (thêm ngón, vật lăn) cũng là tay; không xét "đang có tay ở đâu đó" vì khung có lúc báo điểm kẹt không nhấc
      const nearHand = live(e.timeStamp).concat([...rest].map((r) => handAt.get(r)?.p).filter((q): q is P2 => !!q)).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < GROUP_R * (target.innerWidth || 1));
      // một ngón hay một vật nhỏ đặt lên vật đã vẽ bằng phấn: là cầm vật, không phải nét
      const holds = !tip && px >= (cfg.tipPx ? 0 : FINGER_PX) && handGrab.over(p[0], p[1], true) && !doc.elementFromPoint(p[0], p[1])?.closest?.('button');
      if (handMode || isHandContact(e, cfg.handPx) || near.length || nearHand || holds || gapTo(extras.flatMap((x) => [...x.pts.values()]), p) < HAND_APART * (target.innerWidth || 1)) {
        // ngón chạm trước còn đang chờ cũng thuộc bàn tay này
        const first = near[0];
        if (first ? another(first[0], first[1].p0, first[1].t0, 0, handMode) : another(id, p, e.timeStamp, px, handMode)) {
          near.forEach(([qid, q], i) => {
            clearTimeout(q.timer);
            pending.delete(qid);
            if (i) extraOf(first[0])!.pts.set(qid, {p: q.p0, p0: q.p0, t: e.timeStamp, r: 0});
          });
          if (first) extraOf(first[0])!.pts.set(id, {p, p0: p, t: e.timeStamp, r: px / 2});
          return;
        }
        // điểm đang chờ gần đó là cùng bàn tay: bỏ, không thành nét
        // bàn tay mới (không còn điểm tay nào đang sống): bắt đầu lại, không bù theo vị trí cũ
        if (!live(e.timeStamp).length) finish();
        // chạm sau bàn tay, nhỏ, không thuộc nhóm cùng đặt xuống: có thể là đầu phấn
        const others = new Map([...handAt].map(([k, q]) => [k, q.p]));
        if (!direct() && !near.length && others.size && !isHandContact(e, cfg.handPx) && sess && e.timeStamp - sess.t0 >= GROUP_MS) late.set(id, {evs: [snap(e, p)], others});
        near.forEach(([qid, q]) => {
          clearTimeout(q.timer);
          pending.delete(qid);
          toHand(qid, q.p0, e.timeStamp);
        });
        toHand(id, p, e.timeStamp, px);
        publishHand(e.timeStamp, true);
        return;
      }
    }
    const other = extraOf(id);
    if (other) {
      if (!end) return moveExtra(id, p, e.timeStamp);
      other.pts.delete(id);
      if (!other.pts.size) endExtra(other, 'end');
      return;
    }
    if (lost.has(id) && sess) {
      lost.delete(id);
      if (end) {
        if (!handAt.size) finish();
        return;
      }
      hands.add(id);
      handAt.set(id, {p, p0: p, t: e.timeStamp, r: px / 2});
      if (sess.rest) rest.add(id);
    }
    if (hands.has(id)) {
      late.get(id)?.evs.push(snap(e, p));
      const pen = end ? false : penAlone(id, p);
      if (pen !== null) {
        const q = late.get(id);
        late.delete(id);
        if (pen && q) {
          // bàn tay đứng yên, chỉ điểm này đi: đang viết. Bàn tay thành tay tì, nét được phát lại từ đầu
          hands.delete(id);
          handAt.delete(id);
          rest.delete(id);
          asRest(e.timeStamp);
          q.evs.forEach(chalk);
          return;
        }
      }
      if (end) {
        hands.delete(id);
        handAt.delete(id);
        rest.delete(id);
        if (live(e.timeStamp).length) publishHand(e.timeStamp, true);
        if (!handAt.size) finish();
      } else {
        const was = handAt.get(id);
        handAt.set(id, {p, p0: was?.p0 ?? p, t: e.timeStamp, r: Math.max(was?.r ?? 0, px / 2)});
        publishHand(e.timeStamp, true);
      }
      return;
    }
    const s = snap(e, p);
    // đầu phấn không bao giờ gộp thành tay: ra nét ngay, không chờ
    if (e.type === 'pointerdown' && !tip) {
      pending.set(id, {t0: e.timeStamp, p0: p, tip, evs: [s], timer: setTimeout(() => flush(id), GROUP_MS)});
      return;
    }
    const q = pending.get(id);
    if (q) {
      q.evs.push(s);
      if (end) flush(id);
      return;
    }
    chalk(s);
  };
  // click gốc của trình duyệt sau một chạm khung nằm ở vị trí chưa sửa: bỏ (click do ta gọi là untrusted nên đi qua)
  const onClick = (e: MouseEvent) => {
    if (e.isTrusted && e.timeStamp - lastUp < 700) swallow(e);
  };
  const opts = {capture: true, passive: false} as const;
  const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;
  types.forEach((t) => target.addEventListener(t, onPointer, opts));
  target.addEventListener('click', onClick, opts);
  // tay rê trên bảng phấn không được cuộn / phóng trang ở màn chiếu
  const body = doc?.body;
  const prevTouch = body?.style.touchAction ?? '';
  if (body) body.style.touchAction = 'none';
  const root = doc?.documentElement;
  const style = doc?.createElement('style');
  if (root && style) {
    root.setAttribute('data-chalk', '');
    // gốc phóng ở mép trái: khung căn giữa bằng -translate-x-1/2 vẫn ở giữa (phần dịch cũng được phóng); không rộng quá màn
    style.textContent = `html[data-chalk] :is(${PICK_ZONES}){scale:${PICK_SCALE};transform-origin:top left;max-width:calc(92vw / ${PICK_SCALE})}` +
      // mô hình dạng gọn: người đứng viết không biết chạm đâu trên thanh trượt → ẩn hàng thanh trượt, tay chọn đại lượng bằng nhãn to
      `html[data-chalk] [data-testid="simulation-widget"] :is(label,div):has(> input[type=range]){display:none}` +
      // khung chữ cạnh mô hình chỉ để HS đọc: không nút, không nhận chạm (phấn đi qua là viết lên bảng); nút cần dùng nằm ngay dưới hình (ChalkBar)
      `html[data-chalk] [data-chalk-read]{pointer-events:none}` +
      `html[data-chalk] [data-chalk-read] :is(button,select,input){display:none}` +
      `html[data-chalk] :is(${CHROME}):not(:hover):not(:has([data-chalk-tab])){opacity:.35;transition:opacity .2s}` +
      `html[data-chalk] [data-chalk-holding]{outline:3px solid #F59E0B;outline-offset:2px;transition:outline-color ${PICK_HOLD_MS}ms}` +
      `html[data-chalk-hand] body::after{content:'✋ Tay điều khiển: mọi chạm trên bảng là tương tác — chạm lại ô Tay để viết';position:fixed;left:50%;bottom:12px;translate:-50% 0;z-index:90;` +
      `padding:8px 16px;border-radius:999px;background:#F59E0B;color:#1D1B16;font:600 15px system-ui;pointer-events:none}`;
    style.textContent +=
      `[data-chalk-dot]{position:fixed;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;pointer-events:none;z-index:95;display:none;box-sizing:border-box}` +
      `[data-chalk-dot][data-state=wait]{display:block;border:4px dashed #9CA3AF}` +
      `[data-chalk-dot][data-state=wipe]{display:grid;place-items:center;border:4px solid #6B7280;border-radius:16px;background:rgba(255,255,255,.75)}[data-chalk-dot][data-state=wipe]::after{content:'Xóa';color:#1D1B16;font:600 16px system-ui}` +
      `[data-chalk-dot][data-state=on]{display:block;border:4px solid #F59E0B;background:rgba(245,158,11,.28);box-shadow:0 0 0 6px rgba(245,158,11,.18)}`;
    doc.head.appendChild(style);
    if (dot) {
      dot.setAttribute('data-chalk-dot', '');
      dot.setAttribute('data-testid', 'chalk-hand-dot');
      doc.body?.appendChild(dot);
    }
  }
  return () => {
    [...extras].forEach((e) => endExtra(e, 'end'));
    finish(); // tắt chế độ lúc đang cầm: buông vật, không để mô hình kẹt ở trạng thái đang cầm
    style?.remove();
    dot?.remove();
    root?.removeAttribute('data-chalk');
    types.forEach((t) => target.removeEventListener(t, onPointer, opts));
    target.removeEventListener('click', onClick, opts);
    pending.forEach((q) => clearTimeout(q.timer));
    setHandMode(false);
    if (modeTimer) clearTimeout(modeTimer);
    if (body) body.style.touchAction = prevTouch;
  };
}
