/**
 * Mạch điện một chiều bất kỳ: linh kiện hai đầu + dây dẫn (đường gấp khúc). Hai điểm trùng tọa độ là cùng một nút.
 * Giải bằng phương pháp điện thế nút. Mỗi đoạn dây là một điện trở rất nhỏ để biết dòng chạy qua TỪNG đoạn (vẽ hạt chạy đúng ở chỗ rẽ nhánh).
 * Thuần tính toán (không React/DOM).
 */
export interface Pt {
  x: number;
  y: number;
}
export type PartKind = 'battery' | 'terminals' | 'resistor' | 'rheostat' | 'lamp' | 'switch' | 'ammeter' | 'voltmeter' | 'capacitor';
export interface Part {
  id: string;
  kind: PartKind;
  /** tên hiện trên hình: R₁, Đ₁, K, A, V… */
  name: string;
  /** hai đầu nối; nguồn: a là cực dương */
  a: Pt;
  b: Pt;
  /** giá trị ghi trên bảng (V, Ω, µF), không có thì dùng mặc định */
  value?: number;
  /** nguồn: điện trở trong ghi trên bảng */
  r?: number;
  /** nguồn: số pin vẽ ghép nối tiếp */
  cells?: number;
}
export interface Circuit {
  parts: Part[];
  wires: Pt[][];
}

/** trạng thái một linh kiện khi giải: nguồn (e, r), các loại khác (r), khóa (closed) */
export interface PartState {
  e?: number;
  r?: number;
  closed?: boolean;
}
export interface Solution {
  /** dòng qua linh kiện, dương khi đi trong linh kiện từ a sang b (nguồn đang phát: từ b sang a, nên âm) */
  i: Record<string, number>;
  /** hiệu điện thế V(a) − V(b) */
  u: Record<string, number>;
  /** dòng từng đoạn dây wires[k] từ điểm j sang j + 1 */
  wire: number[][];
}

/** điện trở quy ước của dây / ampe kế / khóa đóng, và của vôn kế / khóa mở / tụ đã nạp đầy */
export const R_WIRE = 1e-5;
const R_CLOSED = 1e-4;
const R_OPEN = 1e8;

export const keyOf = (p: Pt) => `${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;

const resistanceOf = (k: PartKind, s: PartState): number => {
  if (k === 'battery' || k === 'terminals') return Math.max(s.r ?? 0, R_CLOSED);
  if (k === 'switch') return s.closed ? R_CLOSED : R_OPEN;
  if (k === 'ammeter') return R_CLOSED;
  if (k === 'voltmeter' || k === 'capacitor') return R_OPEN;
  return Math.max(s.r ?? 0, R_CLOSED);
};

/** Khử Gauss có chọn trụ; ma trận đối xứng xác định dương nên luôn giải được khi mỗi thành phần liên thông có một nút nối đất. */
function gauss(A: number[][], b: number[]): number[] {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    [b[c], b[p]] = [b[p], b[c]];
    if (Math.abs(A[c][c]) < 1e-30) continue;
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (!f) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    if (Math.abs(A[r][r]) < 1e-30) continue;
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return x;
}

export function solve(c: Circuit, state: Record<string, PartState>): Solution {
  const idx = new Map<string, number>();
  const node = (p: Pt) => {
    const k = keyOf(p);
    if (!idx.has(k)) idx.set(k, idx.size);
    return idx.get(k)!;
  };
  /** nhánh a→b: điện trở r nối tiếp suất điện động e đẩy dòng về phía a */
  const branches: {a: number; b: number; r: number; e: number}[] = [];
  const partAt = c.parts.map((q) => {
    const s = state[q.id] ?? {};
    const src = q.kind === 'battery' || q.kind === 'terminals';
    return branches.push({a: node(q.a), b: node(q.b), r: resistanceOf(q.kind, s), e: src ? s.e ?? 0 : 0}) - 1;
  });
  const wireAt = c.wires.map((w) => w.slice(1).map((q, j) => branches.push({a: node(w[j]), b: node(q), r: R_WIRE, e: 0}) - 1));
  const n = idx.size;
  // nối đất một nút của mỗi mảnh liên thông (mảnh rời không có mốc điện thế)
  const root = Array.from({length: n}, (_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  for (const b of branches) root[find(b.a)] = find(b.b);
  const A = Array.from({length: n}, () => new Array<number>(n).fill(0));
  const rhs = new Array<number>(n).fill(0);
  for (const q of branches) {
    if (q.a === q.b) continue;
    const g = 1 / q.r;
    A[q.a][q.a] += g;
    A[q.b][q.b] += g;
    A[q.a][q.b] -= g;
    A[q.b][q.a] -= g;
    rhs[q.a] += g * q.e;
    rhs[q.b] -= g * q.e;
  }
  for (let i = 0; i < n; i++)
    if (find(i) === i) {
      A[i].fill(0);
      for (const row of A) row[i] = 0;
      A[i][i] = 1;
      rhs[i] = 0;
    }
  const v = gauss(A, rhs);
  const amps = (k: number) => {
    const q = branches[k];
    const i = q.a === q.b ? 0 : (v[q.a] - v[q.b] - q.e) / q.r;
    return Math.abs(i) < 1e-6 ? 0 : i;
  };
  const out: Solution = {i: {}, u: {}, wire: wireAt.map((w) => w.map(amps))};
  c.parts.forEach((q, k) => {
    const b = branches[partAt[k]];
    out.i[q.id] = amps(partAt[k]);
    const u = v[b.a] - v[b.b];
    out.u[q.id] = Math.abs(u) < 1e-4 ? 0 : u;
  });
  return out;
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const subscript = (n: number | string) => String(n).replace(/\d/g, (d) => SUB[Number(d)]);

/**
 * Cách mắc, đi từ cực dương của nguồn: "R₁ nt (R₂ ∥ R₃)". Dây, ampe kế, khóa đóng coi như nối tắt; vôn kế, khóa mở, tụ coi như hở.
 * null: không có hoặc có nhiều nguồn, mạch hở, hay mạch cầu (không gộp hết được bằng nối tiếp và song song).
 */
export function arrangement(c: Circuit, state: Record<string, PartState>): string | null {
  const src = c.parts.filter((q) => q.kind === 'battery' || q.kind === 'terminals');
  if (src.length !== 1) return null;
  const up = new Map<string, string>();
  const find = (k: string): string => {
    const p = up.get(k) ?? k;
    if (p === k) return k;
    const r = find(p);
    up.set(k, r);
    return r;
  };
  const join = (a: Pt, b: Pt) => up.set(find(keyOf(a)), find(keyOf(b)));
  for (const w of c.wires) for (let j = 1; j < w.length; j++) join(w[j - 1], w[j]);
  for (const q of c.parts) if (q.kind === 'ammeter' || (q.kind === 'switch' && state[q.id]?.closed)) join(q.a, q.b);
  /** một linh kiện (chuỗi) hoặc một nhóm; nhóm nối tiếp liệt kê theo chiều a → b */
  type Tree = string | {op: 'nt' | '∥'; kids: Tree[]};
  type E = {a: string; b: string; t: Tree};
  const flip = (t: Tree): Tree => (typeof t === 'string' ? t : {op: t.op, kids: (t.op === 'nt' ? [...t.kids].reverse() : t.kids).map(flip)});
  const list = (t: Tree, op: 'nt' | '∥'): Tree[] => (typeof t !== 'string' && t.op === op ? t.kids : [t]);
  const show = (t: Tree, op = ''): string => (typeof t === 'string' ? t : ((x) => (op ? `(${x})` : x))(t.kids.map((k) => show(k, t.op)).join(` ${t.op} `)));
  // xếp trên xuống, trái sang phải: các nhánh song song đọc theo thứ tự nhìn thấy
  let es: E[] = [...c.parts]
    .sort((p, q) => p.a.y + p.b.y - q.a.y - q.b.y || p.a.x + p.b.x - q.a.x - q.b.x)
    .filter((q) => q.kind === 'resistor' || q.kind === 'rheostat' || q.kind === 'lamp')
    .map((q) => ({a: find(keyOf(q.a)), b: find(keyOf(q.b)), t: q.name}))
    .filter((e) => e.a !== e.b);
  const [P, N] = [find(keyOf(src[0].a)), find(keyOf(src[0].b))];
  for (let again = true; again; ) {
    again = false;
    // nhánh cụt: không có dòng, bỏ
    const deg = (k: string) => es.filter((e) => e.a === k || e.b === k).length;
    const live = es.filter((e) => [e.a, e.b].every((k) => k === P || k === N || deg(k) > 1));
    if (live.length !== es.length) {
      es = live;
      again = true;
      continue;
    }
    outer: for (let i = 0; i < es.length; i++)
      for (let j = i + 1; j < es.length; j++) {
        const [x, y] = [es[i], es[j]];
        const same = (x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a);
        const m = same ? undefined : [x.a, x.b].find((k) => (k === y.a || k === y.b) && k !== P && k !== N && deg(k) === 2);
        if (!same && !m) continue;
        const op = same ? '∥' : 'nt';
        // cùng chiều với x: song song thì y đi x.a → x.b; nối tiếp thì x kết thúc ở m, y bắt đầu ở m
        const X = !same && x.a === m ? {a: x.b, b: x.a, t: flip(x.t)} : x;
        const Y = (same ? y.a !== x.a : y.a !== m) ? {a: y.b, b: y.a, t: flip(y.t)} : y;
        const merged: E = {a: X.a, b: same ? X.b : Y.b, t: {op, kids: [...list(X.t, op), ...list(Y.t, op)]}};
        es = es.filter((_, k) => k !== j).map((e, k) => (k === i ? merged : e));
        again = true;
        break outer;
      }
  }
  if (es.length !== 1 || ![es[0].a, es[0].b].includes(P) || ![es[0].a, es[0].b].includes(N)) return null;
  return show(es[0].a === P ? es[0].t : flip(es[0].t));
}
