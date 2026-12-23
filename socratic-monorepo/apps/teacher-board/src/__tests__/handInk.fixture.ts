/**
 * Giả nét phấn của người thật. Khác nét máy ở chỗ: mỗi "người" (một seed) có thói quen riêng giữ suốt hình vẽ
 * (nghiêng tay, bo góc, vẽ hộp mấy nét, vẽ mũi tên kiểu nào), còn từng nét thì cong lệch, run chậm, hụt hoặc quá đầu, móc ở lúc chạm và nhấc phấn.
 * Bật bằng `asHand(seed, () => hình(seed))`: mọi hình mẫu sẵn có đều vẽ lại được bằng tay người.
 */
type P = {x: number; y: number};
type V = [number, number];
type S = {points: P[]};
const PI = Math.PI;
const rng = (seed: number) => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
interface Hand {
  u: () => number;
  /** phân bố chuông, độ lệch chuẩn 1, cắt ở ±2,5 */
  g: () => number;
  tilt: number; drift: number; bow: number; shake: number; round: number; boxStrokes: 1 | 2 | 4; head: 'rời' | 'liền' | 'hai nét'; headK: number; lap: number; hook: number; skip: number; retrace: number; oval: number; step: number;
}
export function person(seed: number): Hand {
  const u = rng(seed * 97 + 5);
  const g = () => Math.max(-2.5, Math.min(2.5, Math.sqrt(-2 * Math.log(1 - u() * 0.9999)) * Math.cos(2 * PI * u())));
  const pick = <T,>(...o: [T, number][]): T => {
    let r = u();
    for (const [v, w] of o) if ((r -= w) < 0) return v;
    return o[0][0];
  };
  return {
    u, g,
    tilt: g() * 1.6 * (PI / 180), drift: (0.5 + u()) * 1.2 * (PI / 180), bow: 0.004 + 0.012 * u(), shake: 0.6 + 1.2 * u(), round: u() * 12,
    boxStrokes: pick([1, 0.55], [2, 0.2], [4, 0.25]), head: pick(['rời', 0.5], ['liền', 0.25], ['hai nét', 0.25]), headK: 0.8 + 0.7 * u(),
    lap: g() * 0.16 + 0.04, hook: u() < 0.35 ? 2 + 3 * u() : 0, skip: u() < 0.3 ? 0.06 : 0.012, retrace: u() < 0.15 ? 0.1 : 0, oval: 0.05 + 0.08 * u(), step: 6 + 9 * u(),
  };
}
/** bút đang bật: các hình mẫu gọi qua đây */
export const HAND: {now: Hand | null} = {now: null};

const len = (v: V[]) => v.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - v[i][0], p[1] - v[i][1]), 0);
/** đi dọc đường gấp khúc, cách đều `d` */
function walk(v: V[], d: number): V[] {
  const out: V[] = [v[0]];
  let left = d;
  for (let i = 1; i < v.length; i++) {
    let [ax, ay] = v[i - 1];
    const [bx, by] = v[i];
    let L = Math.hypot(bx - ax, by - ay);
    while (L > left) {
      ax += ((bx - ax) * left) / L;
      ay += ((by - ay) * left) / L;
      out.push([ax, ay]);
      L -= left;
      left = d;
    }
    left -= L;
  }
  out.push(v[v.length - 1]);
  return out;
}
/** đường lí tưởng → nét tay: lấy mẫu thưa ở giữa, dày ở hai đầu; run chậm; móc nhỏ khi chạm và nhấc */
function ink(h: Hand, v: V[], shake: number): S {
  const L = len(v);
  const dense = walk(v, Math.max(1.2, Math.min(3, L / 40)));
  const [fx, fy, px, py] = [0.5 + h.u(), 0.5 + h.u(), h.u() * 6, h.u() * 6];
  const w = Math.min(1, L / 60) * h.shake * shake;
  const pts = dense.map(([x, y], i): P => {
    const s = (i * L) / (dense.length - 1 || 1);
    return {
      x: x + w * (Math.sin((s / 46) * fx + px) + 0.45 * Math.sin((s / 13) * fy + py)) + h.g() * 0.18,
      y: y + w * (Math.sin((s / 41) * fy + py) + 0.45 * Math.sin((s / 14) * fx + px)) + h.g() * 0.18,
    };
  });
  const out: P[] = [];
  let next = 0;
  pts.forEach((p, i) => {
    const s = (i * L) / (pts.length - 1 || 1);
    if (s < next && i < pts.length - 1) return;
    out.push(p);
    const slow = Math.min(1, 0.3 + Math.min(s, L - s) / 60);
    next = s + Math.min(h.step, Math.max(1.5, L / 24)) * slow;
  });
  if (h.hook && L > 50) {
    const [a, b] = [out[0], out[out.length - 1]];
    if (h.u() < 0.5) out.unshift({x: a.x + h.g() * h.hook * 0.6, y: a.y - h.hook * h.u()});
    if (h.u() < 0.5) out.push({x: b.x + h.g() * h.hook * 0.6, y: b.y + h.hook * h.u()});
  }
  return {points: out};
}
/** gấp khúc nhiều đoạn: mỗi đoạn hơi cong và hơi lệch hướng, góc bo theo thói quen */
function bent(h: Hand, v: V[], slop: number): V[] {
  const n = v.length;
  const q = v.map(([x, y], i): V => {
    const k = slop * (i === 0 || i === n - 1 ? 0.55 : 0.4) * (h.u() < 0.08 ? 1.6 : 1);
    return [x + h.g() * k, y + h.g() * k];
  });
  if (n === 2) {
    // nét ngang dài thường nhích lên hoặc xuống về phía cuối
    const L = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
    const d = h.g() * h.drift * L * (L > 120 ? 1 : 0.6);
    const [ux, uy] = [(q[1][0] - q[0][0]) / (L || 1), (q[1][1] - q[0][1]) / (L || 1)];
    q[0] = [q[0][0] + (uy * d) / 2, q[0][1] - (ux * d) / 2];
    q[1] = [q[1][0] - (uy * d) / 2, q[1][1] + (ux * d) / 2];
  }
  const out: V[] = [q[0]];
  for (let i = 1; i < n; i++) {
    const [a, b] = [q[i - 1], q[i]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const amp = h.g() * h.bow * L;
    const [nx, ny] = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    const r0 = i > 1 ? Math.min(h.round, L * 0.16) / L : 0;
    const r1 = i < n - 1 ? Math.min(h.round, L * 0.16) / L : 0;
    const m = 12;
    for (let k = 0; k <= m; k++) {
      const t = r0 + ((1 - r0 - r1) * k) / m;
      const s = Math.sin(PI * t) * amp;
      out.push([a[0] + (b[0] - a[0]) * t + nx * s, a[1] + (b[1] - a[1]) * t + ny * s]);
    }
    if (i < n - 1 && r1 > 0) out.push([b[0] * 0.55 + out[out.length - 1][0] * 0.45, b[1] * 0.55 + out[out.length - 1][1] * 0.45]);
  }
  return out;
}
export const handLine = (h: Hand, v: V[], slop: number, wobble: number): S => ink(h, bent(h, v, slop), wobble / 1.6);
export const handCurve = (h: Hand, v: V[], slop: number, wobble: number): S => {
  const [ax, ay, bx, by] = [h.g(), h.g(), h.g(), h.g()].map((x) => x * slop * 0.35);
  return ink(h, v.map(([x, y], i): V => {
    const t = i / (v.length - 1);
    return [x + ax * (1 - t) + bx * t, y + ay * (1 - t) + by * t];
  }), wobble / 1.6);
};
/** vòng tròn: bắt đầu quanh đỉnh, méo bầu dục xiên, cuối nét hụt hoặc đè qua đầu nét và lệch bán kính */
export const handRing = (h: Hand, x: number, y: number, r: number): S => {
  const a0 = -PI / 2 + h.g() * 0.6;
  const dir = h.u() < 0.8 ? -1 : 1;
  const sweep = 2 * PI * (1 + Math.max(-0.07, Math.min(0.2, h.lap * 0.5 + h.g() * 0.03)));
  const e = h.g() * h.oval;
  const ax = h.u() * PI;
  const spiral = h.g() * 0.05;
  const v = Array.from({length: 73}, (_, i): V => {
    const t = a0 + (dir * sweep * i) / 72;
    const q = r * (1 + e * Math.cos(2 * (t - ax)) + spiral * (i / 72 - 0.5));
    return [x + q * Math.cos(t), y + q * Math.sin(t)];
  });
  return ink(h, v, Math.min(1, r / 40));
};
export const handBox = (h: Hand, x: number, y: number, w: number, hh: number): S[] => {
  const k = Math.min(w, hh) * 0.045;
  const c = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as V[]).map(([i, j]): V => [x + (i * w) / 2 + h.g() * k, y + (j * hh) / 2 + h.g() * k]);
  const s = Math.min(4, Math.min(w, hh) * 0.07);
  if (h.boxStrokes === 4) return [[0, 1], [3, 2], [0, 3], [1, 2]].map(([i, j]) => handLine(h, [c[i], c[j]], s, 1.2));
  if (h.boxStrokes === 2) return [handLine(h, [c[0], c[3], c[2]], s, 1.2), handLine(h, [c[0], c[1], c[2]], s, 1.2)];
  return [handLine(h, [c[0], c[3], c[2], c[1], c[0]], s, 1.2)];
};
/** đầu mũi tên: hai cánh dài ngắn lệch nhau, ngọn hụt hoặc chòi qua vài px */
const wings = (h: Hand, x: number, y: number, dx: number, dy: number, s: number): [V, V, V] => {
  const at = (a: number, q: number): V => [x - q * (dx * Math.cos(a) - dy * Math.sin(a)), y - q * (dy * Math.cos(a) + dx * Math.sin(a))];
  const o = h.g() * 1.6;
  return [at(0.55 + h.g() * 0.09, s * h.headK * (1.15 + h.g() * 0.12)), [x + dx * o + h.g() * 1.2, y + dy * o + h.g() * 1.2], at(-0.55 + h.g() * 0.09, s * h.headK * (1.15 + h.g() * 0.12))];
};
export const handHead = (h: Hand, x: number, y: number, dx: number, dy: number, s: number): S => ink(h, bent(h, wings(h, x, y, dx, dy, s), 1), 0.5);
export const handArrow = (h: Hand, x0: number, y0: number, x1: number, y1: number, slop: number): S[] => {
  const L = Math.hypot(x1 - x0, y1 - y0);
  const shaft = bent(h, [[x0, y0], [x1, y1]], slop * 0.7);
  const e = shaft[shaft.length - 1];
  const w = wings(h, e[0], e[1], (x1 - x0) / L, (y1 - y0) / L, 13);
  if (h.head === 'liền') return [ink(h, [...shaft, w[0], w[1], w[2]], 1)];
  if (h.head === 'hai nét') return [ink(h, shaft, 1), ink(h, [w[1], w[0]], 0.5), ink(h, [w[1], w[2]], 0.5)];
  return [ink(h, shaft, 1), ink(h, w, 0.5)];
};

/** vẽ một hình bằng tay của người `seed`: thêm nghiêng cả hình, cỡ to nhỏ, phấn trượt đứt nét, đồ lại nét, vẽ ngược chiều, đảo thứ tự */
export function asHand<T extends S>(seed: number, draw: () => T[]): T[] {
  const h = person(seed);
  HAND.now = h;
  let q: T[];
  try {
    q = draw();
  } finally {
    HAND.now = null;
  }
  const k = 0.8 + 0.9 * h.u();
  const [c, s] = [Math.cos(h.tilt) * k, Math.sin(h.tilt) * k];
  const out: T[] = [];
  for (const o of q) {
    let ps = o.points.map((p) => ({x: 90 + (p.x - 300) * c - (p.y - 300) * s + 300, y: 40 + (p.x - 300) * s + (p.y - 300) * c + 300}));
    const L = ps.slice(1).reduce((m, p, i) => m + Math.hypot(p.x - ps[i].x, p.y - ps[i].y), 0);
    if (ps.length < 16 && h.u() < 0.2) ps.reverse();
    if (L > 60 && h.u() < h.retrace) ps = [...ps, ...ps.slice(Math.floor(ps.length * 0.35), -1).reverse().map((p) => ({x: p.x + h.g() * 1.3, y: p.y + h.g() * 1.3}))];
    if (L > 90 && ps.length > 14 && h.u() < h.skip * (L / 90)) {
      // phấn trượt: mất một quãng 8–22 px ở giữa, phần sau thành nét mới
      const i = Math.floor(ps.length * (0.25 + 0.5 * h.u()));
      const gap = Math.min(8 + 14 * h.u(), 0.07 * L);
      let j = i;
      while (j < ps.length - 3 && Math.hypot(ps[j].x - ps[i - 1].x, ps[j].y - ps[i - 1].y) < gap) j++;
      out.push({...o, points: ps.slice(0, i)}, {...o, points: ps.slice(j)});
    } else out.push({...o, points: ps});
  }
  // người viết hay thêm nét nhỏ sau cùng; ở đây chỉ đảo các nét gần nhau
  for (let i = 1; i < out.length; i++) if (h.u() < 0.15) [out[i - 1], out[i]] = [out[i], out[i - 1]];
  return out;
}
