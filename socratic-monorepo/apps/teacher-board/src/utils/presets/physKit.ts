/**
 * Phần tính thuần dùng chung cho bản 2D (SVG) và bản 3D của các cảnh Vật lí, tách riêng để hai bản luôn cho cùng một chuyển động và để kiểm thử:
 * dao động tắt dần (vận tốc, năng lượng đúng với li độ), va chạm một chiều có thời điểm chạm thật, ma sát nghỉ, quỹ đạo Lorentz, sóng dọc.
 */
const G = 9.8;
const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ------------------------------------------------------------------ dao động điều hòa / tắt dần
export interface ShmState {
  /** li độ, cùng đơn vị với A */
  x: number;
  /** vận tốc = dx/dt (đơn vị A trên giây), có tính cả số hạng tắt dần */
  v: number;
  /** gia tốc = d²x/dt² */
  a: number;
  /** thế năng và động năng so với cơ năng ban đầu ½kA² (không tắt dần: wt + wd = 1 tại mọi t) */
  wt: number;
  wd: number;
}
/**
 * x = A·e^(−bt)·cos(ωt + φ) với ω = 2π/T. Vận tốc và gia tốc là đạo hàm ĐÚNG của x (trước đây v bỏ quên e^(−bt) nên khi tắt dần xe đứng yên mà số đọc vẫn dao động).
 * Năng lượng: k = mω₀², ω₀² = ω² + b²; Wt = ½kx², Wđ = ½mv², chia cho ½kA².
 */
export function dampedShm(A: number, T: number, phiDeg: number, t: number, b = 0): ShmState {
  const w = (2 * Math.PI) / T;
  const ph = w * t + rad(phiDeg);
  const env = A * Math.exp(-b * t);
  const c = Math.cos(ph);
  const s = Math.sin(ph);
  const x = env * c;
  const v = -env * (b * c + w * s);
  const a = env * ((b * b - w * w) * c + 2 * b * w * s);
  const w02 = w * w + b * b;
  const A2 = A * A || 1;
  return {x, v, a, wt: (x * x) / A2, wd: (v * v) / (w02 * A2)};
}

// ------------------------------------------------------------------ va chạm một chiều trên đệm khí
export interface CollisionState {
  /** vị trí mặt trước (mặt sẽ chạm) của xe 1 và xe 2, mét, trong đoạn [lo, hi] */
  a: number;
  b: number;
  /** vận tốc hiện tại của hai xe (đã dừng nếu chạm đầu đệm) */
  va: number;
  vb: number;
  /** thời điểm chạm nhau (s); Infinity nếu hai xe không tiến lại gần nhau */
  tc: number;
  /** đã va chạm chưa */
  hit: boolean;
}
/**
 * Hai xe trên đệm khí dài [lo, hi] (m). Xe 1 ở bên trái. Nếu tiến lại gần nhau, chúng xuất phát cách nhau đúng (v₁ − v₂)·tc nên CHẠM THẬT ở thời điểm tc
 * (tc ≤ tcMax, rút ngắn khi đệm không đủ dài) — không còn cảnh hai xe đổi vận tốc khi còn cách xa nhau. Sau va chạm chạy với (u₁, u₂); tới đầu đệm thì dừng.
 */
export function collisionRun(v1: number, v2: number, u1: number, u2: number, t: number, lo = 0, hi = 11, tcMax = 2.5): CollisionState {
  const span = hi - lo;
  const approach = v1 - v2;
  let a0: number;
  let b0: number;
  let tc = Infinity;
  if (approach > 1e-9) {
    // quãng mà hai xe phải đi trước khi chạm không được dài hơn đệm: (max(0, v₁) − min(0, v₂))·tc ≤ 0,72·(hi − lo)
    tc = Math.min(tcMax, (span * 0.72) / (Math.max(0, v1) - Math.min(0, v2)));
    // điểm chạm: gần giữa đệm nhất mà cả hai xe vẫn xuất phát trong đệm
    const xc = clamp((lo + hi) / 2, lo + Math.max(0, v1) * tc + span * 0.04, hi + Math.min(0, v2) * tc - span * 0.04);
    a0 = xc - v1 * tc;
    b0 = xc - v2 * tc;
  } else {
    a0 = lo + span * 0.16;
    b0 = hi - span * 0.16;
  }
  const hit = t >= tc;
  let a = hit ? a0 + v1 * tc + u1 * (t - tc) : a0 + v1 * t;
  let b = hit ? b0 + v2 * tc + u2 * (t - tc) : b0 + v2 * t;
  let va = hit ? u1 : v1;
  let vb = hit ? u2 : v2;
  if (a <= lo || a >= hi) va = 0;
  if (b <= lo || b >= hi) vb = 0;
  a = clamp(a, lo, hi);
  b = clamp(b, lo, hi);
  if (a > b) {
    // một xe đã dừng ở đầu đệm, xe kia dồn tới: không cho xuyên qua nhau
    if (b >= hi) a = b;
    else b = a;
    va = vb = 0;
  }
  return {a, b, va, vb, tc, hit};
}

// ------------------------------------------------------------------ ma sát
/** Lực ma sát THẬT tác dụng lên xe đang bị kéo bởi F trên mặt ngang: ma sát nghỉ bằng đúng F khi F ≤ μmg (xe đứng yên), ma sát trượt μmg khi xe chạy. */
export const frictionForce = (F: number, m: number, mu: number) => Math.min(Math.abs(F), mu * m * G);

// ------------------------------------------------------------------ hạt mang điện trong từ trường đều
/**
 * Góc quay (rad) của hạt trên quỹ đạo tròn sau t giây mô phỏng. Tần số góc ω = |q|B/m KHÔNG phụ thuộc tốc độ hạt, chỉ tỉ lệ với B
 * (trước đây hình cho hạt nhanh quay chậm hơn). Quy đổi: B = 1 mT ứng một vòng trong 8 s; B lớn thì giữ không quá hai vòng mỗi giây để mắt còn theo được.
 */
export const lorentzAngle = (BmT: number, t: number) => 2 * Math.PI * Math.min(2, BmT / 8) * t;

// ------------------------------------------------------------------ sóng dọc
/**
 * Sóng dọc: phần tử ở vị trí cân bằng x có li độ dọc s = a·sin(kx − ωt). Mật độ ∝ 1 − ∂s/∂x = 1 − a·k·cos(kx − ωt):
 * chỗ NÉN là nơi cos(kx − ωt) ≈ −1 (li độ bằng 0, phần tử hai bên dồn lại), chỗ DÃN là nơi cos ≈ +1. Trả li độ và mức nén trong [−1, 1] (dương = nén).
 */
export function longitudinal(a: number, k: number, w: number, x: number, t: number): {s: number; squeeze: number} {
  const ph = k * x - w * t;
  return {s: a * Math.sin(ph), squeeze: -Math.cos(ph)};
}

// ------------------------------------------------------------------ sóng dừng trên dây hai đầu cố định
/**
 * Dây dài L hai đầu cố định chỉ có sóng dừng khi L = n·λ/2 (n bụng, n + 1 nút, hai đầu luôn là nút).
 * Từ bước sóng người dùng chọn, lấy mode gần nhất n = round(2L/λ) ≥ 1 và bước sóng thật λn = 2L/n.
 */
export function standingMode(L: number, lam: number): {n: number; lam: number} {
  const n = Math.max(1, Math.round((2 * L) / lam));
  return {n, lam: (2 * L) / n};
}

/** Li độ sóng dừng u(x, t) = A·sin(2πx/λn)·cos(ωt) của mode n trên dây [0, L] — bằng 0 tại x = 0 và x = L. */
export const standingU = (A: number, L: number, n: number, w: number, x: number, t: number) => A * Math.sin((n * Math.PI * x) / L) * Math.cos(w * t);

// ------------------------------------------------------------------ pH của dung dịch acid
const KW = 1e-14;
/** [H⁺] của acid mạnh một nấc nồng độ C (mol/L), có tính H⁺ của nước: h = C + Kw/h. */
export const strongAcidH = (C: number) => (C + Math.sqrt(C * C + 4 * KW)) / 2;
/**
 * [H⁺] của acid yếu HA nồng độ C, hằng số Ka, giải ĐÚNG cân bằng điện tích h = Ka·C/(Ka + h) + Kw/h bằng chia đôi.
 * Công thức gần đúng pH ≈ ½(pKa − lg C) chỉ dùng được khi C ≫ Ka; ngoài vùng đó nó cho acid yếu "mạnh hơn" cả acid mạnh cùng nồng độ.
 */
export function weakAcidH(Ka: number, C: number): number {
  let lo = 1e-7;
  let hi = Math.max(strongAcidH(C), 1.0000001e-7);
  const f = (h: number) => h - (Ka * C) / (Ka + h) - KW / h;
  for (let i = 0; i < 80; i++) {
    const mid = Math.sqrt(lo * hi);
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return Math.sqrt(lo * hi);
}

// ------------------------------------------------------------------ trục đồ thị
/** Các vạch chia "đẹp" (1, 2, 2,5, 5 × 10ⁿ) phủ đoạn [lo, hi], khoảng `count` khoảng chia: nhãn trục đọc được thay vì 26,25 · 78,75. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo) || !Number.isFinite(lo) || !Number.isFinite(hi)) return [];
  const mag = Math.pow(10, Math.floor(Math.log10((hi - lo) / Math.max(1, count))));
  let best: number[] = [];
  for (const m of [1, 2, 2.5, 5, 10]) {
    const step = m * mag;
    const eps = step * 1e-6;
    const out: number[] = [];
    for (let i = Math.ceil((lo - eps) / step); i * step <= hi + eps; i++) out.push(i === 0 ? 0 : Number((i * step).toPrecision(12)));
    // gần số vạch mong muốn nhất; bằng nhau thì lấy bước lớn hơn (ít vạch hơn)
    if (!best.length || Math.abs(out.length - (count + 1)) <= Math.abs(best.length - (count + 1))) best = out;
  }
  return best;
}
