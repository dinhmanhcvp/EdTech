/**
 * Dây điện / ống mềm KHÔNG xuyên dụng cụ: dây võng theo trọng lực, gặp vật thấp thì vắt qua (nằm trên mặt vật, thõng xuống hai bên),
 * gặp vật cao (đồng hồ, giá, máy) thì vòng sang bên — như dây thật nằm trên bàn thí nghiệm.
 *
 * Vật cản là một LƯỚI ĐỘ CAO trên mặt bàn (hệ bộ dụng cụ): mỗi ô (x, z) giữ các khoảng [dưới, trên] có vật. Lưới dựng một lần từ tam giác của bộ dụng cụ
 * (hộp bao của từng tam giác: mặt lớn của hộp phủ đủ ô, dây tĩnh / ống chéo chỉ phủ đúng dải ô nó đi qua), thêm hộp của vật đặt sau (khóa dao, sổ ghi).
 * Hàm thuần, không phụ thuộc three.js.
 */
export type P3 = [number, number, number];
export interface WireGrid {
  x0: number;
  z0: number;
  cell: number;
  nx: number;
  nz: number;
  /** khoảng có vật của từng ô: [dưới, trên, dưới, trên, …] đã gộp, tăng dần */
  iv: (number[] | undefined)[];
}

export function newGrid(x0: number, z0: number, x1: number, z1: number, cell = 0.06): WireGrid {
  const nx = Math.max(1, Math.ceil((x1 - x0) / cell));
  const nz = Math.max(1, Math.ceil((z1 - z0) / cell));
  return {x0, z0, cell, nx, nz, iv: new Array(nx * nz)};
}

/** thêm một hộp [xmin, ymin, zmin, xmax, ymax, zmax] vào lưới (chưa gộp: gọi `sealGrid` sau khi thêm xong) */
export function addBox(g: WireGrid, b: readonly number[]): void {
  const i0 = Math.max(0, Math.floor((b[0] - g.x0) / g.cell));
  const i1 = Math.min(g.nx - 1, Math.floor((b[3] - g.x0) / g.cell));
  const k0 = Math.max(0, Math.floor((b[2] - g.z0) / g.cell));
  const k1 = Math.min(g.nz - 1, Math.floor((b[5] - g.z0) / g.cell));
  for (let k = k0; k <= k1; k++)
    for (let i = i0; i <= i1; i++) {
      const c = k * g.nx + i;
      (g.iv[c] ??= []).push(b[1], b[4]);
    }
}

/** thêm mọi tam giác (mảng đỉnh phẳng x, y, z đã đổi sang hệ bộ dụng cụ; `index` null = ba đỉnh liên tiếp một tam giác) */
export function addTriangles(g: WireGrid, pos: ArrayLike<number>, index: ArrayLike<number> | null): void {
  const n = index ? index.length : pos.length / 3;
  const box = [0, 0, 0, 0, 0, 0];
  for (let t = 0; t + 2 < n; t += 3) {
    box[0] = box[1] = box[2] = Infinity;
    box[3] = box[4] = box[5] = -Infinity;
    for (let v = 0; v < 3; v++) {
      const j = (index ? index[t + v] : t + v) * 3;
      for (let d = 0; d < 3; d++) {
        const q = pos[j + d];
        if (q < box[d]) box[d] = q;
        if (q > box[d + 3]) box[d + 3] = q;
      }
    }
    addBox(g, box);
  }
}

/** gộp các khoảng chồng / sát nhau của từng ô (khe < `gap` coi như liền: dây không luồn được qua khe hẹp) */
export function sealGrid(g: WireGrid, gap = 0.03): WireGrid {
  for (let c = 0; c < g.iv.length; c++) {
    const a = g.iv[c];
    if (!a || a.length <= 2) continue;
    const pairs: [number, number][] = [];
    for (let i = 0; i < a.length; i += 2) pairs.push([a[i], a[i + 1]]);
    pairs.sort((p, q) => p[0] - q[0]);
    const out: number[] = [];
    for (const [lo, hi] of pairs) {
      const L = out.length;
      if (L && lo <= out[L - 1] + gap) out[L - 1] = Math.max(out[L - 1], hi);
      else out.push(lo, hi);
    }
    g.iv[c] = out;
  }
  return g;
}

/** độ cao thấp nhất ≥ y mà quả cầu bán kính `rr` tâm (x, y, z) không chạm vật nào (vắt lên trên mặt vật) */
export function liftAt(g: WireGrid, x: number, y: number, z: number, rr: number, extra: readonly number[][] = []): number {
  const i0 = Math.max(0, Math.floor((x - rr - g.x0) / g.cell));
  const i1 = Math.min(g.nx - 1, Math.floor((x + rr - g.x0) / g.cell));
  const k0 = Math.max(0, Math.floor((z - rr - g.z0) / g.cell));
  const k1 = Math.min(g.nz - 1, Math.floor((z + rr - g.z0) / g.cell));
  for (let pass = 0; pass < 12; pass++) {
    let moved = false;
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const a = g.iv[k * g.nx + i];
        if (!a) continue;
        for (let j = 0; j < a.length; j += 2)
          if (y > a[j] - rr && y < a[j + 1] + rr) {
            y = a[j + 1] + rr;
            moved = true;
          }
      }
    for (const b of extra)
      if (x > b[0] - rr && x < b[3] + rr && z > b[2] - rr && z < b[5] + rr && y > b[1] - rr && y < b[4] + rr) {
        y = b[4] + rr;
        moved = true;
      }
    if (!moved) break;
  }
  return y;
}

export interface RouteOpts {
  /** bán kính dây */
  r?: number;
  /** số đoạn */
  n?: number;
  /** hộp vật cản thêm (khóa dao, sổ…) [xmin, ymin, zmin, xmax, ymax, zmax] */
  extra?: readonly number[][];
  /** quanh hai đầu dây trong bán kính này không nâng (đầu dây cắm vào chốt nằm trong vật) */
  skip?: number;
  /** giới hạn mặt bàn [xmin, zmin, xmax, zmax] cho đường vòng */
  bounds?: readonly number[];
  /** mặt bàn (y thấp nhất của dây, kể cả bán kính) */
  floor?: number;
}

/** dây võng tự do (chưa xét vật cản) từ a tới b: đường cong võng theo trọng lực, không chui xuống mặt bàn */
function sagY(a: P3, b: P3, t: number, len: number, floor: number): number {
  const sag = Math.sin(Math.PI * t) * Math.min(0.35, 0.08 + len * 0.08);
  return Math.max(floor, a[1] + (b[1] - a[1]) * t - sag);
}

/** một đường thử: xz dời ngang theo `off(t)`, y võng rồi vắt qua vật; trả về điểm và giá (độ nâng + chiều dài thêm) */
function tryPath(g: WireGrid | null, a: P3, b: P3, off: (t: number) => number, o: Required<Omit<RouteOpts, 'bounds'>> & {bounds?: readonly number[]}): {pts: P3[]; cost: number; lift: number} {
  const {n, r, extra, skip, floor} = o;
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const L = Math.hypot(dx, dz) || 1e-6;
  const px = -dz / L;
  const pz = dx / L;
  const pts: P3[] = [];
  const lift: number[] = [];
  let cost = 0;
  let len = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const d = off(t);
    let x = a[0] + dx * t + px * d;
    let z = a[2] + dz * t + pz * d;
    if (o.bounds) {
      x = Math.min(o.bounds[2], Math.max(o.bounds[0], x));
      z = Math.min(o.bounds[3], Math.max(o.bounds[1], z));
    }
    const y0 = sagY(a, b, t, L, floor);
    const nearEnd = Math.min(Math.hypot(x - a[0], y0 - a[1], z - a[2]), Math.hypot(x - b[0], y0 - b[1], z - b[2])) < skip;
    const y = !g || i === 0 || i === n || nearEnd ? y0 : liftAt(g, x, y0, z, r + 0.012, extra);
    lift.push(y - y0);
    pts.push(i === 0 ? [a[0], a[1], a[2]] : i === n ? [b[0], b[1], b[2]] : [x, y, z]);
  }
  // dây không gập thẳng góc ở mép vật: thõng xuống hai bên theo độ dốc tối đa (bao trên của các điểm đã nâng)
  const ds = L / n;
  const K = 1.6;
  const ys = pts.map((p) => p[1]);
  for (let i = 1; i < n; i++) {
    let m = ys[i];
    for (let j = 1; j < n; j++) if (lift[j] > 0) m = Math.max(m, ys[j] - K * ds * Math.abs(i - j));
    pts[i][1] = m;
  }
  for (let i = 0; i <= n; i++) {
    cost += 3 * Math.max(0, pts[i][1] - sagY(a, b, i / n, L, floor)) * ds;
    if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
  }
  return {pts, lift: cost, cost: cost + 1.5 * len};
}

/**
 * Đường dây từ đầu cố định `a` tới đầu `b`: thử đường thẳng võng và các đường vòng sang hai bên (cung cả dây, hoặc chỉ vòng quanh chỗ vướng),
 * mỗi đường vắt qua vật thấp; chọn đường ít phải nâng + ngắn nhất. `grid` null = dây võng tự do.
 */
export function routeWire(a: P3, b: P3, grid: WireGrid | null, opts: RouteOpts = {}): P3[] {
  const o = {r: opts.r ?? 0.014, n: opts.n ?? 28, extra: opts.extra ?? [], skip: opts.skip ?? 0.09, floor: opts.floor ?? 0.03, bounds: opts.bounds};
  const base = tryPath(grid, a, b, () => 0, o);
  if (!grid || base.lift < 0.004) return base.pts;
  // chỗ vướng nhiều nhất trên đường thẳng: tâm của đường vòng cục bộ
  let worst = 0;
  let wi = Math.floor(o.n / 2);
  for (let i = 1; i < o.n; i++) {
    const v = base.pts[i][1] - sagY(a, b, i / o.n, Math.hypot(b[0] - a[0], b[2] - a[2]), o.floor);
    if (v > worst) {
      worst = v;
      wi = i;
    }
  }
  const tc = wi / o.n;
  let best = base;
  for (const A of [0.15, 0.3, 0.5, 0.75, 1.05, 1.4])
    for (const s of [1, -1]) {
      const arc = tryPath(grid, a, b, (t) => s * A * Math.sin(Math.PI * t), o);
      if (arc.cost < best.cost) best = arc;
      const w = 0.22;
      const bump = tryPath(grid, a, b, (t) => s * A * Math.exp(-(((t - tc) / w) ** 2)) * Math.sin(Math.PI * t) ** 0.5, o);
      if (bump.cost < best.cost) best = bump;
    }
  return best.pts;
}

/** dây có chạm vật không (kiểm cho test / máy dò): điểm nào nằm trong khoảng có vật (trừ quanh hai đầu) */
export function wireHits(g: WireGrid, pts: readonly P3[], r = 0.014, skip = 0.09, extra: readonly number[][] = []): number {
  const a = pts[0];
  const b = pts[pts.length - 1];
  let hits = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y, z] = pts[i];
    if (Math.min(Math.hypot(x - a[0], y - a[1], z - a[2]), Math.hypot(x - b[0], y - b[1], z - b[2])) < skip) continue;
    if (liftAt(g, x, y, z, r * 0.5, extra) > y + 1e-6) hits++;
  }
  return hits;
}
