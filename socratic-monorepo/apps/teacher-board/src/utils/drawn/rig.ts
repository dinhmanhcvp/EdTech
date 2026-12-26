/**
 * Hệ cơ học ghép bất kì: vật, mặt đỡ, dây vắt qua ròng rọc cố định hay động, lò xo, lực kéo.
 * Mỗi thứ chuyển động (vật, ròng rọc động, chỗ nối hai lò xo) có một toạ độ s dọc theo hướng đi của nó.
 * Dây chỉ kéo, mặt đỡ chỉ đẩy, ma sát nghỉ giữ được tới μN: giải các lực ấy cùng lúc ở từng bước thời gian, không dùng công thức riêng cho từng kiểu hình.
 */
import type {P} from '../presets/types';

export const G = 10;
export interface Mover {
  t: 'body' | 'wheel' | 'knot';
  /** vật đặt trên mặt đỡ số mấy; −1: treo, đi thẳng đứng; −2: lò xo giữ theo phương ngang, không có mặt đỡ */
  on: number;
  /** nằm trên lưng vật số mấy */
  over?: number;
  /** hướng đi dương so với phương ngang trên mặt đỡ: 1 sang phải, −1 sang trái (mặt nghiêng: chiều xuống dốc) */
  dir: 1 | -1;
  /** đi được bao xa về hai phía kể từ chỗ đã vẽ (đơn vị hình vẽ) */
  lo: number;
  hi: number;
}
/** dây hay lò xo: chiều dài thay đổi bao nhiêu khi vật i đi một đơn vị; `lift`: dây nhấc vật khỏi mặt đỡ (sin góc) */
export interface Link {
  c: [number, number][];
  lift?: [number, number][];
}
export interface Rope extends Link {
  /** đầu dây do tay cầm */
  hand?: boolean;
}
export interface Push {
  i: number;
  along: number;
  lift: number;
}
export interface Rig {
  movers: Mover[];
  /** góc nghiêng của từng mặt đỡ lấy ở `al{i}`; mặt ngang thì flat */
  surfaces: {flat: boolean}[];
  ropes: Rope[];
  springs: Link[];
  pushes: Push[];
  /** hai vật cạnh nhau trên cùng mặt đỡ: [vật có s nhỏ, vật có s lớn, khe hở] */
  pairs: [number, number, number][];
  /** bao nhiêu đơn vị hình vẽ ứng với 1 m */
  unit: number;
}
export interface RigState {
  s: number[];
  v: number[];
  a: number[];
  /** lực căng từng dây, lực đàn hồi từng lò xo (dương: đang dãn), ma sát lên từng vật (dọc hướng đi dương), lực ép giữa hai vật cạnh nhau */
  T: number[];
  spring: number[];
  fr: number[];
  N: number[];
  touch: number[];
  /** vật nào đang bị chặn lại */
  stop: boolean[];
}
export const slopeOf = (r: Rig, p: P, i: number) => (r.movers[i].on >= 0 && !r.surfaces[r.movers[i].on].flat ? (p[`al${r.movers[i].on}`] * Math.PI) / 180 : 0);
export const massOf = (r: Rig, p: P, i: number) => (r.movers[i].t === 'body' ? p[`m${i + 1}`] : 0.03);
const DT = 1 / 480;

const inverse = (A: number[][]): number[][] => {
  const n = A.length;
  const M = A.map((r, i) => [...r, ...A.map((_, j) => (i === j ? 1 : 0))]);
  for (let i = 0; i < n; i++) {
    let k = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j;
    [M[i], M[k]] = [M[k], M[i]];
    const d = M[i][i];
    for (let c = 0; c < 2 * n; c++) M[i][c] /= d;
    for (let j = 0; j < n; j++) {
      const f = M[j][i];
      if (j !== i && f) for (let c = 0; c < 2 * n; c++) M[j][c] -= f * M[i][c];
    }
  }
  return M.map((r) => r.slice(n));
};

interface Con {
  j: [number, number][];
  /** J·s được phép tăng thêm bao nhiêu */
  room: (s: number[]) => number;
  kind: 'rope' | 'stop' | 'pair' | 'hold' | 'rub';
  id: number;
}
export interface Grab {
  i: number;
  /** tay giữ vật i lệch khỏi chỗ cân bằng (hoặc chỗ đã vẽ) bao nhiêu mét */
  by: number;
}

export function rigSim(r: Rig, p: P, grab?: Grab, pull = 0) {
  const n = r.movers.length;
  const m = r.movers.map((_, i) => massOf(r, p, i));
  const al = r.movers.map((_, i) => slopeOf(r, p, i));
  const F = r.pushes.map((_, i) => p[`F${i + 1}`] ?? 0);
  const K = r.springs.map((_, i) => p[`k${i + 1}`]);
  /** đầu dây tay cầm có ghi lực kéo: lực cho sẵn; không ghi: tay kéo chậm, lực vừa đủ */
  const given = r.ropes.map((q, i) => (q.hand && `H${i + 1}` in p ? p[`H${i + 1}`] : null));
  const pushN = r.movers.map((_, i) => r.pushes.reduce((s, q, k) => s + (q.i === i ? F[k] * q.lift : 0), 0));
  const base = r.movers.map((q, i) => {
    const w = q.on >= 0 ? m[i] * G * Math.sin(al[i]) : q.on === -1 && q.over === undefined ? m[i] * G : 0;
    return w + r.pushes.reduce((s, z, k) => s + (z.i === i ? F[k] * z.along : 0), 0) - r.ropes.reduce((s, z, k) => s + (given[k] === null ? 0 : given[k]! * (z.c.find(([j]) => j === i)?.[1] ?? 0)), 0);
  });
  const rests = r.movers.map((q) => q.on >= 0 || q.over !== undefined);
  const cons: Con[] = [];
  /** hình đã vẽ là chỗ cân bằng: đường đi còn lại tính từ đó, không phải từ lúc lò xo chưa biến dạng */
  let ref: number[] | null = null;
  const far = 1e6;
  r.ropes.forEach((q, id) => given[id] === null && cons.push({j: q.c, kind: 'rope', id, room: (s) => -q.c.reduce((z, [i, c]) => z + c * s[i], 0) - (q.hand ? pull : 0)}));
  r.movers.forEach((q, i) => {
    cons.push({j: [[i, 1]], kind: 'stop', id: i, room: (s) => (ref ? q.hi / r.unit + ref[i] - s[i] : far)}, {j: [[i, -1]], kind: 'stop', id: i, room: (s) => (ref ? s[i] - ref[i] + q.lo / r.unit : far)});
  });
  r.pairs.forEach(([a, b, gap], id) => cons.push({j: [[a, 1], [b, -1]], kind: 'pair', id, room: (s) => gap / r.unit + s[b] - s[a]}));
  const rubs: Con[] = r.movers.flatMap((q, i): Con[] => (rests[i] ? [{j: q.over !== undefined ? [[i, 1], [q.over, -1]] : [[i, 1]], kind: 'rub', id: i, room: () => 0}] : []));
  /** áp lực lên mặt đỡ khi các dây đang căng T */
  const press = (T: number[]) => {
    const N = r.movers.map((_, i) => m[i] * G * Math.cos(al[i]) - pushN[i] - r.ropes.reduce((s, q, k) => s + T[k] * (q.lift?.find(([j]) => j === i)?.[1] ?? 0), 0));
    r.movers.forEach((q, i) => q.over !== undefined && (N[q.over] += Math.max(0, N[i])));
    return N.map((v, i) => (rests[i] ? Math.max(0, v) : 0));
  };
  const muOf = (i: number, mu: number) => (r.movers[i].over !== undefined ? p.mu2 ?? mu : mu);

  /** một bước: `still` = bước tìm cân bằng (không quán tính, bước dài) */
  const step = (s: number[], v: number[], dt: number, still: boolean, mu: number, warm: number[], held?: Con) => {
    const A = m.map((mi, i) => m.map((_, j) => (i === j ? mi : 0) + (still ? dt * dt * r.springs.reduce((z, q, k) => z + K[k] * (q.c.find(([a]) => a === i)?.[1] ?? 0) * (q.c.find(([a]) => a === j)?.[1] ?? 0), 0) : 0)));
    const inv = still ? inverse(A) : null;
    const mul = (f: number[]) => (inv ? inv.map((row) => row.reduce((z, c, j) => z + c * f[j], 0)) : f.map((q, i) => q / m[i]));
    const stretch = r.springs.map((q) => q.c.reduce((z, [i, c]) => z + c * s[i], 0));
    const f = base.map((b, i) => (still ? 0 : m[i] * v[i]) + dt * (b - r.springs.reduce((z, q, k) => z + K[k] * stretch[k] * (q.c.find(([a]) => a === i)?.[1] ?? 0), 0)));
    const w = mul(f);
    const all = [...cons, ...(held ? [held] : []), ...(mu > 0 || p.mu2 ? rubs : [])];
    const col = all.map((q) => mul(m.map((_, i) => q.j.find(([a]) => a === i)?.[1] ?? 0)));
    const self = all.map((q, k) => q.j.reduce((z, [i, c]) => z + c * col[k][i], 0));
    const b = all.map((q) => q.room(s) / dt);
    const lam = all.map((_, k) => warm[k] ?? 0);
    lam.forEach((l, k) => l && col[k].forEach((c, i) => (w[i] -= c * l)));
    const T = r.ropes.map((_, k) => given[k] ?? 0);
    all.forEach((q, k) => q.kind === 'rope' && (T[q.id] = lam[k] / dt));
    // bước đầu chưa có lời giải trước để dựa vào: vật nhẹ kẹp giữa hai vật nặng cần lặp lâu hơn mới đúng
    for (let it = 0; it < (warm.length ? 800 : 12000); it++) {
      let most = 0;
      all.forEach((q, k) => {
        let next = lam[k] + (q.j.reduce((z, [i, c]) => z + c * w[i], 0) - b[k]) / self[k];
        if (q.kind === 'rub') {
          const lim = muOf(q.id, mu) * press(T)[q.id] * dt;
          next = Math.max(-lim, Math.min(lim, next));
        } else if (q.kind !== 'hold') next = Math.max(0, next);
        const d = next - lam[k];
        if (!d) return;
        lam[k] = next;
        if (q.kind === 'rope') T[q.id] = next / dt;
        col[k].forEach((c, i) => (w[i] -= c * d));
        most = Math.max(most, Math.abs(d));
      });
      if (most < 1e-9 * dt * 480) break;
    }
    return {w, lam, all, stretch, T};
  };
  const settle = (from: number[], held?: Con) => {
    let s = from;
    let lam: number[] = [];
    let out: ReturnType<typeof step>;
    let k = 0;
    do {
      out = step(s, s.map(() => 0), 1, true, 0, lam, held);
      lam = out.lam;
      s = s.map((q, i) => q + out.w[i]);
    } while (Math.max(...out.w.map(Math.abs)) > 1e-9 && ++k < 60);
    return {s, out};
  };
  const zero = r.movers.map(() => 0);
  const slow = r.ropes.some((_, k) => r.ropes[k].hand && given[k] === null);
  /** chỗ cân bằng của hệ có lò xo: đúng là hình đã vẽ */
  if (!r.springs.length) ref = zero;
  const rest = r.springs.length || slow ? settle(zero).s : zero;
  ref = rest;
  const start = grab?.by ? settle(rest, {j: [[grab.i, 1]], kind: 'hold', id: grab.i, room: (s) => rest[grab.i] + grab.by - s[grab.i]}).s : rest;
  const S: number[][] = [start];
  const V: number[][] = [zero];
  const out: ReturnType<typeof step>[] = [];
  const grow = (k: number) => {
    while (out.length <= k) {
      const i = out.length;
      const o = step(S[i], V[i], DT, false, p.mu ?? 0, out[i - 1]?.lam ?? []);
      out.push(o);
      // chỗ nối hai lò xo coi như không có khối lượng: tắt rung riêng của nó
      const w = o.w.map((q, j) => (r.movers[j].t === 'knot' ? q * 0.96 : q));
      V.push(w);
      S.push(S[i].map((q, j) => q + w[j] * DT));
    }
  };
  const read = (s: number[], v: number[], v2: number[], o: ReturnType<typeof step>, dt: number): RigState => {
    const of = (kind: Con['kind'], len: number) => {
      const z = Array.from({length: len}, () => 0);
      o.all.forEach((q, k) => q.kind === kind && (z[q.id] += o.lam[k] / dt));
      return z;
    };
    const touching = of('stop', n);
    return {s, v, a: v2.map((q, i) => (q - v[i]) / dt), T: o.T, spring: o.stretch.map((q, k) => q * K[k]), fr: of('rub', n).map((q) => -q), N: press(o.T), touch: of('pair', r.pairs.length), stop: touching.map((q) => q > 1e-6)};
  };
  return {
    rest,
    /** tay kéo dây thật chậm: mọi lúc đều cân bằng */
    slow,
    at(t: number): RigState {
      if (slow) {
        const {s, out: o} = settle(rest);
        return read(s, zero, zero, o, 1);
      }
      const k = Math.max(0, Math.round(t / DT));
      grow(k);
      return read(S[k], V[k], V[k + 1], out[k], DT);
    },
  };
}

/** số cách chuyển động độc lập khi mọi dây đều căng, và cách chuyển động ấy khi chỉ có một */
export function freedom(r: Rig): {n: number; mode: number[] | null} {
  const n = r.movers.length;
  const rows = r.ropes.filter((q) => !q.hand).map((q) => Array.from({length: n}, (_, i) => q.c.find(([a]) => a === i)?.[1] ?? 0));
  const lead: number[] = [];
  let row = 0;
  for (let c = 0; c < n && row < rows.length; c++) {
    const k = rows.findIndex((q, i) => i >= row && Math.abs(q[c]) > 1e-6);
    if (k < 0) continue;
    [rows[row], rows[k]] = [rows[k], rows[row]];
    const d = rows[row][c];
    rows[row] = rows[row].map((q) => q / d);
    rows.forEach((q, i) => i !== row && Math.abs(q[c]) > 1e-9 && (rows[i] = q.map((z, j) => z - q[c] * rows[row][j])));
    lead.push(c);
    row++;
  }
  const free = Array.from({length: n}, (_, i) => i).filter((i) => !lead.includes(i));
  if (free.length !== 1) return {n: free.length, mode: null};
  return {n: 1, mode: Array.from({length: n}, (_, i) => (i === free[0] ? 1 : -rows[lead.indexOf(i)][free[0]]))};
}
/** chu kì khi hệ chỉ dao động theo một cách; chỗ nối hai lò xo không khối lượng nên khử đi trước */
export function periodOf(r: Rig, p: P): number | null {
  if (!r.springs.length) return null;
  const bodies = r.movers.map((q, i) => (q.t === 'body' ? i : -1)).filter((i) => i >= 0);
  const f = freedom(r);
  const knots = r.movers.filter((q) => q.t === 'knot').length;
  if (f.n - knots !== 1) return null;
  // kéo vật lệch 1 cm rồi đo thế năng tăng thêm: k tương đương, dùng được cho mọi cách ghép
  const zero = {...p, mu: 0};
  const g = bodies.find((i) => (f.mode ? Math.abs(f.mode[i]) > 1e-6 : r.springs.some((q) => q.c.some(([a]) => a === i)))) ?? bodies[0];
  const e = (s: number[], rest: number[]) => r.springs.reduce((z, q, k) => z + 0.5 * p[`k${k + 1}`] * q.c.reduce((y, [i, c]) => y + c * (s[i] - rest[i]), 0) ** 2, 0);
  const sim = rigSim(r, zero, {i: g, by: 0.01});
  const s = sim.at(0).s;
  const moved = r.movers.map((_, i) => (s[i] - sim.rest[i]) / 0.01);
  const k = (2 * e(s, sim.rest)) / 0.01 ** 2;
  const m = bodies.reduce((z, i) => z + massOf(r, p, i) * moved[i] ** 2, 0);
  return k > 1e-6 && Math.abs(moved[g] - 1) < 0.01 ? 2 * Math.PI * Math.sqrt(m / k) : null;
}
