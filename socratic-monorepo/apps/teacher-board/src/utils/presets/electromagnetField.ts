/**
 * Từ trường của nam châm điện (mặt cắt dọc trục ống, đơn vị cm) để vẽ đường sức cho bản 2D và 3D.
 * Ống dây dài 10 cm bán kính 2,5 cm = các vòng dây; mỗi vòng trong mặt cắt là hai dây thẳng mang dòng ngược chiều.
 * Lõi sắt (dài 10 cm, bán kính 1,2 cm, tâm lệch x) bị từ hóa = dòng mặt trên vỏ lõi, mạnh ở phần nằm trong ống.
 * Đây là hình ảnh định tính đúng (đường sức khép kín, dồn vào lõi, đổi chiều theo I); số B in ra lấy từ `electromagnet()`.
 */
/** Nam châm điện: ống dây dài 10 cm, lõi sắt dài 10 cm lệch tâm x cm. B ở tâm (T): B₀ = μ₀NI/ℓ, lõi trong ống nhân μ (≈100, mô hình lớp học), bão hòa 1,6 T. */
export function electromagnet(N: number, I: number, x: number) {
  const B0 = (4e-7 * Math.PI * N * Math.abs(I)) / 0.1;
  const f = Math.min(1, Math.max(0, (10 - Math.abs(x)) / 10));
  const B = Math.min(1.6, B0 * (1 + 99 * f));
  // lực hút lõi vào trong: có khi lõi lệch một phần, yếu dần khi lõi ra xa ngoài miệng ống
  const pull = x === 0 ? 0 : Math.abs(x) < 10 ? 1 : Math.max(0, 1 - (Math.abs(x) - 10) / 5) * 0.4;
  return {B0, f, B, pull};
}

export const COIL_L = 10;
export const COIL_R = 2.5;
export const CORE_L = 10;
export const CORE_R = 1.2;
type Sheet = [number, number, number, number]; // x đầu, x cuối, y, dòng trên mỗi cm (tấm dòng điện liền: ống quấn sít, vỏ lõi từ hóa)

/** các tấm dòng điện (mặt cắt) của ống và lõi cho N, I, x; I = 0 thì rỗng */
export function wiresOf(N: number, I: number, x: number): Sheet[] {
  const {B, B0, f} = electromagnet(N, I, x);
  const sg = Math.sign(I);
  if (!sg || !B0) return [];
  const c = sg / COIL_L;
  const w: Sheet[] = [
    [-COIL_L / 2, COIL_L / 2, COIL_R, c],
    [-COIL_L / 2, COIL_L / 2, -COIL_R, -c],
  ];
  // lõi: phần nằm trong ống từ hóa mạnh (B/B₀), phần thò ra ngoài yếu dần theo khoảng cách tới miệng ống
  const gain = f > 0 ? (B / B0 - 1) * (COIL_R / CORE_R) * 0.12 : Math.max(0, 1 - (Math.abs(x) - 10) / 6) * 0.4;
  const a = x - CORE_L / 2;
  const b = x + CORE_L / 2;
  const cut = [a, Math.max(a, Math.min(b, -COIL_L / 2)), Math.max(a, Math.min(b, COIL_L / 2)), b];
  for (let i = 0; i < 3; i++) {
    const [u, v] = [cut[i], cut[i + 1]];
    if (v - u < 1e-6) continue;
    const mid = (u + v) / 2;
    const k = gain * (i === 1 ? 1 : Math.exp(-Math.max(0, Math.abs(mid) - COIL_L / 2) / 2.5) * 0.35) * c;
    w.push([u, v, CORE_R, k], [u, v, -CORE_R, -k]);
  }
  return w;
}

/** từ trường (Bx, By) tại (x, y): tổng các tấm dòng điện vuông góc mặt cắt (dạng đóng của ∫ dòng/r) */
export function fieldAt(w: Sheet[], x: number, y: number): [number, number] {
  let bx = 0;
  let by = 0;
  for (const [a1, a2, yb, c] of w) {
    let d = y - yb;
    if (Math.abs(d) < 1e-4) d = d < 0 ? -1e-4 : 1e-4;
    bx -= c * (Math.atan((a2 - x) / d) - Math.atan((a1 - x) / d));
    by += (c / 2) * Math.log(((x - a1) ** 2 + d * d) / ((x - a2) ** 2 + d * d));
  }
  return [bx, by];
}

export const BOX = {x: 34, y: 18};

/** một đường sức đi qua điểm gieo (lần theo hai chiều), dừng khi khép kín hoặc ra khỏi khung */
function trace(w: Sheet[], sx: number, sy: number, h = 0.22, max = 900): [number, number][] {
  const half = (dir: number): [number, number][] => {
    const pts: [number, number][] = [];
    let x = sx;
    let y = sy;
    for (let i = 0; i < max; i++) {
      const [ax, ay] = fieldAt(w, x, y);
      const n1 = Math.hypot(ax, ay) || 1;
      const mx = x + (dir * h * ax) / n1 / 2;
      const my = y + (dir * h * ay) / n1 / 2;
      const [bx, by] = fieldAt(w, mx, my);
      const n2 = Math.hypot(bx, by) || 1;
      x += (dir * h * bx) / n2;
      y += (dir * h * by) / n2;
      pts.push([x, y]);
      if (Math.abs(x) > BOX.x || Math.abs(y) > BOX.y) break;
      if (i > 20 && Math.hypot(x - sx, y - sy) < h * 0.9) break; // khép kín
    }
    return pts;
  };
  const fwd = half(1);
  const closed = fwd.length > 20 && Math.hypot(fwd[fwd.length - 1][0] - sx, fwd[fwd.length - 1][1] - sy) < 0.3;
  if (closed) return [[sx, sy], ...fwd];
  return [...half(-1).reverse(), [sx, sy], ...fwd];
}

/** mức "mạnh" theo thang log của B (T): 0 lúc rất yếu → 1 lúc bão hòa; dùng cho số đường, độ sáng, tốc độ mũi tên */
export const fieldLevel = (B: number) => (B > 0 ? Math.max(0, Math.min(1, (Math.log10(B) + 3.5) / 3.7)) : 0);

let memoKey = '';
let memo: [number, number][][] = [];
/** các đường sức (cm) — số đường tăng theo B; ghi nhớ theo (N, I, x) vì bản vẽ chạy mỗi khung hình */
export function fieldLines(N: number, I: number, x: number): [number, number][][] {
  const key = `${N}|${I}|${x}`;
  if (key === memoKey) return memo;
  const w = wiresOf(N, I, x);
  const lv = fieldLevel(electromagnet(N, I, x).B);
  const n = w.length ? Math.round(3 + lv * 7) : 0;
  // gieo trên mặt cắt ngang (một nửa trên, lấy đối xứng xuống dưới): lõi đã vào ống thì gieo trong lõi
  // (từ thông dồn qua lõi; khe lõi–ống gần như không có đường sức), lõi ở ngoài thì gieo khắp lòng ống
  const lo = Math.max(-COIL_L / 2, x - CORE_L / 2);
  const hi = Math.min(COIL_L / 2, x + CORE_L / 2);
  const inCore = hi - lo > 0.5;
  const sx = inCore ? (lo + hi) / 2 : 0;
  const R = inCore ? CORE_R * 0.92 : COIL_R * 0.94;
  const lines: [number, number][][] = [];
  for (let i = 0; i < n; i++) {
    const y = (R * (i + 0.5)) / n;
    const l = trace(w, sx, y);
    lines.push(l, l.map(([a, b]) => [a, -b] as [number, number]));
  }
  memoKey = key;
  memo = lines;
  return lines;
}

/** điểm trên đường gấp khúc theo tỉ lệ độ dài s ∈ [0, 1) và hướng đi tại đó */
export function along(l: [number, number][], s: number): {x: number; y: number; a: number} | null {
  if (l.length < 2) return null;
  const seg: number[] = [];
  let tot = 0;
  for (let i = 1; i < l.length; i++) {
    const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    seg.push(d);
    tot += d;
  }
  let want = (((s % 1) + 1) % 1) * tot;
  for (let i = 0; i < seg.length; i++) {
    if (want <= seg[i]) {
      const u = seg[i] ? want / seg[i] : 0;
      const [x0, y0] = l[i];
      const [x1, y1] = l[i + 1];
      return {x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, a: Math.atan2(y1 - y0, x1 - x0)};
    }
    want -= seg[i];
  }
  return null;
}
