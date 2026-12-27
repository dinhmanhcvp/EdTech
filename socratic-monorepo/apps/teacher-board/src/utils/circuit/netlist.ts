/**
 * Mạch điện BẤT KÌ: linh kiện (hai, ba hoặc bốn đầu) + dây dẫn (đường gấp khúc). Hai điểm trùng tọa độ là cùng một nút.
 * Không có mạch mẫu nào cả: mọi cách mắc đều giải bằng phương pháp điện thế nút.
 *  - `solve`   dòng không đổi đã ổn định (tụ hở, cuộn cảm thành dây)
 *  - `phasor`  xoay chiều hình sin (số phức)
 *  - `advance` từng bước thời gian: tụ nạp / phóng, dòng qua cuộn cảm, diode, chỉnh lưu, mạch dao động
 * Mỗi bước, tụ và cuộn cảm được thay bằng một điện trở nối tiếp một nguồn phụ (mô hình đồng hành), diode là khóa tự đóng mở theo chiều dòng.
 * Thuần tính toán (không React/DOM).
 */
export interface Pt {
  x: number;
  y: number;
}
export type PartKind =
  | 'battery' | 'terminals' | 'ac'
  | 'resistor' | 'rheostat' | 'pot' | 'thermistor' | 'ldr' | 'lamp' | 'motor' | 'fuse'
  | 'switch' | 'spdt'
  | 'ammeter' | 'voltmeter' | 'galvanometer'
  | 'capacitor' | 'inductor' | 'transformer'
  | 'diode' | 'led';
export interface Part {
  id: string;
  kind: PartKind;
  /** tên hiện trên hình: R₁, Đ₁, K, A, V… */
  name: string;
  /** hai đầu nối; nguồn: a là cực dương; diode: a là anode; khóa hai vị trí: a là chốt chung; máy biến áp: a, b là cuộn sơ cấp */
  a: Pt;
  b: Pt;
  /** đầu thứ ba: con chạy của biến trở (`pot`), chốt thứ hai của khóa hai vị trí; máy biến áp: c, d là cuộn thứ cấp */
  c?: Pt;
  d?: Pt;
  /** giá trị ghi trên bảng (V, Ω, µF, H), không có thì dùng mặc định */
  value?: number;
  /** nguồn: điện trở trong ghi trên bảng; cuộn cảm: điện trở thuần của cuộn */
  r?: number;
  /** nguồn xoay chiều: tần số ghi trên bảng (Hz) */
  f?: number;
  /** đèn: số ghi định mức "6 V – 3 W" */
  rated?: {u: number; p: number};
  /** đề chưa cho: nhãn trên hình ghi "?" khi còn đúng số hình đang đặt */
  hide?: boolean;
  /** nhánh giữa mạch cầu mà đề đang hỏi: số 0 tính ra cũng là đáp số */
  ask?: boolean;
  /** nguồn: số pin vẽ ghép nối tiếp */
  cells?: number;
  /** nguồn ghép: đề gọi mỗi phần tử là gì ("pin" nếu không ghi) */
  each?: string;
  /** nguồn ghép: số dãy pin mắc song song, mỗi dãy `cells` pin; `value`, `r` vẫn là của cả bộ */
  rows?: number;
}
export interface Circuit {
  parts: Part[];
  wires: Pt[][];
  /** tên điểm của đề (A, B, M, N…) và phía đặt chữ */
  marks?: {at: Pt; name: string; n: [number, number]}[];
  /** tên hai điểm nối nguồn (cực dương, cực âm) khi đề đặt tên khác */
  ends?: [string, string];
}

/** trạng thái một linh kiện khi giải; đơn vị SI */
export interface PartState {
  /** suất điện động (nguồn xoay chiều: giá trị hiệu dụng) */
  e?: number;
  r?: number;
  closed?: boolean;
  /** điện dung (F), độ tự cảm (H), tần số (Hz) */
  c?: number;
  l?: number;
  f?: number;
  /** con chạy: phần điện trở nằm giữa đầu a và con chạy (0…1) */
  x?: number;
  /** máy biến áp: N₂ / N₁ */
  n?: number;
}
export type States = Record<string, PartState>;
export interface Solution {
  /** dòng qua linh kiện, dương khi đi trong linh kiện từ a sang b (nguồn đang phát: từ b sang a, nên âm) */
  i: Record<string, number>;
  /** hiệu điện thế V(a) − V(b) */
  u: Record<string, number>;
  /** dòng từng đoạn dây wires[k] từ điểm j sang j + 1 */
  wire: number[][];
  /** linh kiện nhiều đầu: dòng [a→c, c→b] của biến trở con chạy, [a→b, a→c] của khóa hai vị trí, [sơ cấp, thứ cấp] của máy biến áp */
  i2: Record<string, [number, number]>;
  u2: Record<string, [number, number]>;
}

/** điện trở nhỏ nhất của nguồn. Khóa đóng, ampe kế phải nhỏ hơn hẳn: chập mạch thì sụt áp nằm trong nguồn, linh kiện mắc song song không còn điện áp */
const R_SOURCE = 1e-4;
/** điện trở quy ước của ampe kế / khóa đóng, và của vôn kế / diode phân cực ngược (khóa mở, cầu chì đứt: hở hẳn, điện trở vô cùng) */
const R_CLOSED = 1e-8;
const R_OPEN = 1e10;
/** một chiều đã ổn định: tụ coi như điện trở rất lớn tỉ lệ 1/C, nên các tụ nối tiếp chia hiệu điện thế đúng như khi cùng điện tích */
const R_FULL = 1e7;
/** điện áp mở và điện trở khi dẫn của diode */
export const FORWARD = {diode: 0.7, led: 2};
const R_ON = 0.05;
/** cuộn sơ cấp của máy biến áp và độ ghép giữa hai cuộn */
const L_PRIMARY = 20;
const COUPLING = 0.99999;

export const keyOf = (p: Pt) => `${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;
export const isSource = (q: Part) => q.kind === 'battery' || q.kind === 'terminals' || q.kind === 'ac';
/** linh kiện tiêu thụ điện, đọc U, I, P */
export const isLoad = (q: Part) => ['resistor', 'rheostat', 'pot', 'thermistor', 'ldr', 'lamp', 'motor'].includes(q.kind);
export const isDiode = (q: Part) => q.kind === 'diode' || q.kind === 'led';
const isStore = (q: Part) => q.kind === 'capacitor' || q.kind === 'inductor' || q.kind === 'transformer';

const ohms = (k: PartKind, s: PartState): number => {
  switch (k) {
    case 'switch':
      return s.closed ? R_CLOSED : Infinity;
    case 'fuse':
      return s.closed === false ? Infinity : R_CLOSED;
    case 'ammeter':
    case 'galvanometer':
      return R_CLOSED;
    case 'voltmeter':
      return R_OPEN;
    case 'battery':
    case 'terminals':
    case 'ac':
      return s.closed === false ? Infinity : Math.max(s.r ?? 0, R_SOURCE);
    default:
      return s.closed === false ? Infinity : Math.max(s.r ?? 0, R_CLOSED); // đèn, LED đã cháy: hở mạch
  }
};

/** Khử Gauss có chọn trụ. Mỗi mảnh còn dẫn điện có một nút nối đất nên luôn giải được. */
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

/** hợp – tìm trên chuỗi khóa */
function joiner() {
  const up = new Map<string, string>();
  const find = (k: string): string => {
    const p = up.get(k) ?? k;
    if (p === k) return k;
    const r = find(p);
    up.set(k, r);
    return r;
  };
  return {find, join: (a: string, b: string) => void up.set(find(a), find(b))};
}

/** nhánh hai đầu của một linh kiện: thứ tự `slot` 0 hoặc 1 */
interface Branch {
  part: Part;
  slot: 0 | 1;
  a: number;
  b: number;
}
interface Net {
  n: number;
  branches: Branch[];
  /** hai nhánh của cùng máy biến áp */
  pairs: [number, number][];
}
const NETS = new WeakMap<Circuit, Net>();
/** dây dẫn gộp hẳn thành nút: mạng giải chỉ còn linh kiện */
function netOf(c: Circuit): Net {
  const hit = NETS.get(c);
  if (hit) return hit;
  const {find, join} = joiner();
  for (const w of c.wires) for (let j = 1; j < w.length; j++) join(keyOf(w[j - 1]), keyOf(w[j]));
  const idx = new Map<string, number>();
  const node = (p: Pt) => {
    const k = find(keyOf(p));
    if (!idx.has(k)) idx.set(k, idx.size);
    return idx.get(k)!;
  };
  const branches: Branch[] = [];
  const pairs: [number, number][] = [];
  for (const q of c.parts) {
    const put = (slot: 0 | 1, a: Pt, b: Pt) => branches.push({part: q, slot, a: node(a), b: node(b)}) - 1;
    if (q.kind === 'pot' && q.c) {
      put(0, q.a, q.c);
      put(1, q.c, q.b);
    } else if (q.kind === 'spdt' && q.c) {
      put(0, q.a, q.b);
      put(1, q.a, q.c);
    } else if (q.kind === 'transformer' && q.c && q.d) pairs.push([put(0, q.a, q.b), put(1, q.c, q.d)]);
    else put(0, q.a, q.b);
  }
  const net = {n: idx.size, branches, pairs};
  NETS.set(c, net);
  return net;
}
/** mốc điện thế: một nút của mỗi mảnh còn nối với nhau; nhánh hở hẳn (khóa mở) tách mạch thành các mảnh rời */
function groundsOf({n, branches}: Net, open: (k: number) => boolean): number[] {
  const root = Array.from({length: n}, (_, i) => i);
  const top = (i: number): number => (root[i] === i ? i : (root[i] = top(root[i])));
  branches.forEach((b, k) => !open(k) && (root[top(b.a)] = top(b.b)));
  return root.map((_, i) => i).filter((i) => top(i) === i);
}

/** i[k] = y[k]·(v − e[k]) + (nhánh ghép) y12·(v' − e') */
interface Stamp {
  y: number[];
  e: number[];
  mutual: number[];
}
function nodal(net: Net, s: Stamp): {i: number[]; u: number[]} {
  const {n, branches, pairs} = net;
  const A = Array.from({length: n}, () => new Array<number>(n).fill(0));
  const rhs = new Array<number>(n).fill(0);
  const add = (p: Branch, q: Branch, g: number, e: number) => {
    // dòng chạy trong nhánh p do hiệu điện thế của nhánh q
    A[p.a][q.a] += g;
    A[p.a][q.b] -= g;
    A[p.b][q.a] -= g;
    A[p.b][q.b] += g;
    rhs[p.a] += g * e;
    rhs[p.b] -= g * e;
  };
  branches.forEach((q, k) => q.a !== q.b && add(q, q, s.y[k], s.e[k]));
  pairs.forEach(([p, q], k) => {
    add(branches[p], branches[q], s.mutual[k], s.e[q]);
    add(branches[q], branches[p], s.mutual[k], s.e[p]);
  });
  for (const g of groundsOf(net, (k) => s.y[k] === 0)) {
    A[g].fill(0);
    for (const row of A) row[g] = 0;
    A[g][g] = 1;
    rhs[g] = 0;
  }
  const v = gauss(A, rhs);
  const u = branches.map((q) => v[q.a] - v[q.b]);
  const i = branches.map((_, k) => s.y[k] * (u[k] - s.e[k]));
  pairs.forEach(([p, q], k) => {
    i[p] += s.mutual[k] * (u[q] - s.e[q]);
    i[q] += s.mutual[k] * (u[p] - s.e[p]);
  });
  return {i, u};
}

/** trạng thái đang chạy của mạch: dòng và hiệu điện thế từng nhánh ở bước vừa rồi, diode nào đang dẫn */
export interface Mem {
  t: number;
  i: number[];
  u: number[];
  on: boolean[];
  /** còn mấy bước phải dùng cách tính dập dao động (vừa đóng mở, vừa đổi số) */
  soft: number;
}
export const rest = (c: Circuit): Mem => {
  const n = netOf(c).branches.length;
  return {t: 0, i: Array(n).fill(0), u: Array(n).fill(0), on: Array(n).fill(false), soft: 4};
};

/** một bước thời gian dt; dt = null: trạng thái ổn định của dòng không đổi (nguồn xoay chiều coi như không có điện) */
function step(c: Circuit, st: States, mem: Mem, dt: number | null): Mem {
  const net = netOf(c);
  const t = mem.t + (dt ?? 0);
  const th = mem.soft > 0 ? 1 : 0.52;
  const back = (1 - th) / th;
  const y: number[] = [];
  const e: number[] = [];
  const mutual = net.pairs.map(() => 0);
  const most = Math.max(...net.branches.map(({part: q}) => (q.kind === 'capacitor' ? st[q.id]?.c ?? 1e-4 : 0)));
  net.branches.forEach(({part: q, slot}, k) => {
    const s = st[q.id] ?? {};
    let [r, emf] = [ohms(q.kind, s), 0];
    if (q.kind === 'battery' || q.kind === 'terminals') emf = s.e ?? 0;
    else if (q.kind === 'ac') emf = dt === null ? 0 : (s.e ?? 0) * Math.SQRT2 * Math.sin(2 * Math.PI * (s.f ?? 50) * t);
    else if (q.kind === 'pot' && q.c) r = Math.max((s.r ?? 0) * (slot ? 1 - (s.x ?? 0.5) : s.x ?? 0.5), R_CLOSED);
    else if (q.kind === 'spdt') r = !!s.closed === !!slot ? R_CLOSED : Infinity;
    else if (q.kind === 'capacitor' && dt === null) r = (R_FULL * most) / (s.c ?? 1e-4);
    else if (q.kind === 'capacitor' && dt !== null) {
      const C = s.c ?? 1e-4;
      r = (th * dt) / C;
      emf = mem.u[k] + (((1 - th) * dt) / C) * mem.i[k];
      if (th === 1) emf = mem.u[k];
    } else if (q.kind === 'inductor' && dt !== null) {
      const a = (s.l ?? 0.5) / (th * dt);
      const r0 = s.r ?? 0;
      r = r0 + a;
      emf = -a * mem.i[k] - back * (mem.u[k] - r0 * mem.i[k]);
    }
    y.push(1 / r);
    e.push(emf);
  });
  net.pairs.forEach(([p, q], k) => {
    const n = st[net.branches[p].part.id]?.n ?? 0.5;
    if (dt === null) {
      y[p] = y[q] = 1; // dòng không đổi: hai cuộn chỉ là hai cuộn dây có điện trở, không truyền điện sang nhau
      return;
    }
    // hai cuộn ghép: u = r·i + L·di/dt với L = [L₁, M; M, L₂]
    const [L1, L2, M] = [L_PRIMARY, L_PRIMARY * n * n, COUPLING * L_PRIMARY * n];
    const h = 1 / (th * dt);
    const r0 = 0.01;
    const [z11, z22, z12] = [r0 + L1 * h, r0 * n * n + L2 * h, M * h];
    const D = z11 * z22 - z12 * z12;
    y[p] = z22 / D;
    y[q] = z11 / D;
    mutual[k] = -z12 / D;
    const [ip, iq] = [mem.i[p], mem.i[q]];
    e[p] = -h * (L1 * ip + M * iq) - back * (mem.u[p] - r0 * ip);
    e[q] = -h * (M * ip + L2 * iq) - back * (mem.u[q] - r0 * n * n * iq);
  });
  const on = [...mem.on];
  const D = net.branches.map((q, k) => (isDiode(q.part) ? k : -1)).filter((k) => k >= 0);
  let sol = {i: [] as number[], u: [] as number[]};
  for (let round = 0; round < 50; round++) {
    for (const k of D) {
      y[k] = st[net.branches[k].part.id]?.closed === false ? 0 : on[k] ? 1 / R_ON : 1 / R_OPEN;
      e[k] = on[k] ? FORWARD[net.branches[k].part.kind as 'diode' | 'led'] : 0;
    }
    sol = nodal(net, {y, e, mutual});
    const wrong = D.map((k) => ({k, d: on[k] ? -sol.i[k] * 1e3 : sol.u[k] - FORWARD[net.branches[k].part.kind as 'diode' | 'led']})).filter((q) => q.d > 1e-7).sort((a, b) => b.d - a.d);
    if (!wrong.length) break;
    // vài lượt đầu lật hết các diode sai, sau đó lật từng cái để khỏi lật qua lật lại
    (round < 6 ? wrong : [wrong[round % wrong.length]]).forEach(({k}) => (on[k] = !on[k]));
  }
  const flipped = on.some((v, k) => v !== mem.on[k]);
  return {t, i: sol.i, u: sol.u, on, soft: flipped ? 2 : Math.max(0, mem.soft - 1)};
}

/** đi tiếp một khoảng thời gian thật, chia bước không quá `h` */
export function advance(c: Circuit, st: States, mem: Mem, span: number, h: number): Mem {
  const n = Math.max(1, Math.ceil(span / h - 1e-9));
  let m = mem;
  for (let k = 0; k < n; k++) m = step(c, st, m, span / n);
  return m;
}

const tiny = (v: number, eps: number) => (Math.abs(v) < eps ? 0 : v);
/** dòng, hiệu điện thế từng linh kiện và dòng từng đoạn dây từ kết quả của mạng; `wires` = false: bỏ phần dây cho nhanh */
export function read(c: Circuit, m: Pick<Mem, 'i' | 'u'>, wires = true): Solution {
  const net = netOf(c);
  const out: Solution = {i: {}, u: {}, wire: [], i2: {}, u2: {}};
  const at = new Map<string, number[]>();
  net.branches.forEach((b, k) => at.set(b.part.id, [...(at.get(b.part.id) ?? []), k]));
  /** dòng từ ngoài đi vào linh kiện tại từng đầu */
  const into: {p: Pt; i: number}[] = [];
  for (const q of c.parts) {
    const ks = at.get(q.id)!;
    const [i, u] = [ks.map((k) => tiny(m.i[k], 1e-5)), ks.map((k) => tiny(m.u[k], 1e-4))];
    if (ks.length === 1) {
      [out.i[q.id], out.u[q.id]] = [i[0], u[0]];
      into.push({p: q.a, i: i[0]}, {p: q.b, i: -i[0]});
      continue;
    }
    out.i2[q.id] = [i[0], i[1]];
    out.u2[q.id] = [u[0], u[1]];
    if (q.kind === 'pot') {
      [out.i[q.id], out.u[q.id]] = [i[0], u[0] + u[1]];
      into.push({p: q.a, i: i[0]}, {p: q.c!, i: i[1] - i[0]}, {p: q.b, i: -i[1]});
    } else if (q.kind === 'spdt') {
      [out.i[q.id], out.u[q.id]] = [i[0] + i[1], Math.abs(u[0]) < Math.abs(u[1]) ? u[0] : u[1]];
      into.push({p: q.a, i: i[0] + i[1]}, {p: q.b, i: -i[0]}, {p: q.c!, i: -i[1]});
    } else {
      [out.i[q.id], out.u[q.id]] = [i[0], u[0]];
      into.push({p: q.a, i: i[0]}, {p: q.b, i: -i[0]}, {p: q.c!, i: i[1]}, {p: q.d!, i: -i[1]});
    }
  }
  if (wires) out.wire = wireFlow(c, into);
  return out;
}

/** dòng trong từng đoạn dây khi biết dòng rút ra ở đầu các linh kiện: coi mỗi đoạn dây có điện trở bằng nhau */
function wireFlow(c: Circuit, into: {p: Pt; i: number}[]): number[][] {
  const idx = new Map<string, number>();
  const node = (p: Pt) => {
    const k = keyOf(p);
    if (!idx.has(k)) idx.set(k, idx.size);
    return idx.get(k)!;
  };
  const segs = c.wires.map((w) => w.slice(1).map((q, j) => [node(w[j]), node(q)] as const));
  const n = idx.size;
  const root = Array.from({length: n}, (_, i) => i);
  const top = (i: number): number => (root[i] === i ? i : (root[i] = top(root[i])));
  const A = Array.from({length: n}, () => new Array<number>(n).fill(0));
  const rhs = new Array<number>(n).fill(0);
  for (const [a, b] of segs.flat()) {
    if (a === b) continue;
    root[top(a)] = top(b);
    A[a][a]++;
    A[b][b]++;
    A[a][b]--;
    A[b][a]--;
  }
  for (const {p, i} of into) {
    const k = idx.get(keyOf(p));
    if (k !== undefined) rhs[k] -= i;
  }
  for (let i = 0; i < n; i++)
    if (top(i) === i) {
      A[i].fill(0);
      for (const row of A) row[i] = 0;
      A[i][i] = 1;
      rhs[i] = 0;
    }
  const v = gauss(A, rhs);
  return segs.map((w) => w.map(([a, b]) => tiny(v[a] - v[b], 2e-6)));
}

/** dòng không đổi khi mọi thứ đã ổn định */
export const solve = (c: Circuit, st: States): Solution => read(c, step(c, st, {...rest(c), soft: 0}, null));

export interface Phasor {
  /** giá trị hiệu dụng */
  i: Record<string, number>;
  u: Record<string, number>;
  /** pha của u và i từng linh kiện (rad), so với suất điện động nguồn */
  pu: Record<string, number>;
  pi: Record<string, number>;
  /** công suất trung bình tiêu thụ */
  p: Record<string, number>;
  i2: Record<string, [number, number]>;
  u2: Record<string, [number, number]>;
  /** giá trị tức thời của từng nhánh tại thời điểm t (s), đưa vào `read` */
  at: (t: number) => Pick<Mem, 'i' | 'u'>;
}
/** xoay chiều một tần số, mạch không có diode: giải bằng số phức, viết thành hệ thực gấp đôi [G −B; B G] */
export function phasor(c: Circuit, st: States, f: number): Phasor {
  const net = netOf(c);
  const w = 2 * Math.PI * f;
  const {n, branches, pairs} = net;
  const A = Array.from({length: 2 * n}, () => new Array<number>(2 * n).fill(0));
  const rhs = new Array<number>(2 * n).fill(0);
  type Z = [number, number];
  const inv = ([r, x]: Z): Z => (r === Infinity ? [0, 0] : [r / (r * r + x * x), -x / (r * r + x * x)]);
  const mul = (p: Z, q: Z): Z => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  const y: Z[] = [];
  const e: number[] = [];
  branches.forEach(({part: q, slot}) => {
    const s = st[q.id] ?? {};
    let z: Z = [ohms(q.kind, s), 0];
    if (q.kind === 'capacitor') z = [1e-9, -1 / (w * (s.c ?? 1e-4))];
    if (q.kind === 'inductor') z = [s.r ?? 0, w * (s.l ?? 0.5)];
    if (q.kind === 'pot' && q.c) z = [Math.max((s.r ?? 0) * (slot ? 1 - (s.x ?? 0.5) : s.x ?? 0.5), R_CLOSED), 0];
    if (q.kind === 'spdt') z = [!!s.closed === !!slot ? R_CLOSED : Infinity, 0];
    y.push(inv(z));
    e.push(q.kind === 'ac' ? s.e ?? 0 : 0);
  });
  const mutual = pairs.map(([p, q]): Z => {
    const k = st[branches[p].part.id]?.n ?? 0.5;
    // giải bằng số phức không sợ hệ cứng nên cho máy gần như lí tưởng: U₂ : U₁ = N₂ : N₁ cả khi tải nặng
    const [z1, z2, m]: Z[] = [[1e-4, w * L_PRIMARY], [1e-4 * k * k, w * L_PRIMARY * k * k], [0, w * (1 - 1e-7) * L_PRIMARY * k]];
    const mm = mul(m, m);
    const zz = mul(z1, z2);
    const D = inv([zz[0] - mm[0], zz[1] - mm[1]]);
    y[p] = mul(z2, D);
    y[q] = mul(z1, D);
    return mul([-m[0], -m[1]], D);
  });
  const add = (p: Branch, q: Branch, [g, b]: Z, em: number) => {
    for (const [r, s1] of [[p.a, 1], [p.b, -1]] as const) {
      for (const [k, s2] of [[q.a, 1], [q.b, -1]] as const) {
        A[r][k] += s1 * s2 * g;
        A[r + n][k + n] += s1 * s2 * g;
        A[r][k + n] -= s1 * s2 * b;
        A[r + n][k] += s1 * s2 * b;
      }
      rhs[r] += s1 * g * em;
      rhs[r + n] += s1 * b * em;
    }
  };
  branches.forEach((q, k) => q.a !== q.b && add(q, q, y[k], e[k]));
  pairs.forEach(([p, q], k) => {
    add(branches[p], branches[q], mutual[k], 0);
    add(branches[q], branches[p], mutual[k], 0);
  });
  for (const g0 of groundsOf(net, (k) => y[k][0] === 0 && y[k][1] === 0))
    for (const g of [g0, g0 + n]) {
      A[g].fill(0);
      for (const row of A) row[g] = 0;
      A[g][g] = 1;
      rhs[g] = 0;
    }
  const v = gauss(A, rhs);
  const U = branches.map((q): Z => [v[q.a] - v[q.b], v[q.a + n] - v[q.b + n]]);
  const I = branches.map((_, k): Z => mul(y[k], [U[k][0] - e[k], U[k][1]]));
  pairs.forEach(([p, q], k) => {
    const [x, z] = [mul(mutual[k], U[q]), mul(mutual[k], U[p])];
    I[p] = [I[p][0] + x[0], I[p][1] + x[1]];
    I[q] = [I[q][0] + z[0], I[q][1] + z[1]];
  });
  const now = (z: Z[], t: number) => z.map(([re, im]) => Math.SQRT2 * (re * Math.sin(w * t) + im * Math.cos(w * t)));
  const out: Phasor = {i: {}, u: {}, pu: {}, pi: {}, p: {}, i2: {}, u2: {}, at: (t) => ({i: now(I, t), u: now(U, t)})};
  const size = (z: Z, eps: number) => tiny(Math.hypot(...z), eps);
  branches.forEach(({part: q, slot}, k) => {
    const whole = q.kind === 'pot' && q.c && !slot ? ([U[k][0] + U[k + 1][0], U[k][1] + U[k + 1][1]] as Z) : U[k];
    if (slot || q.c) {
      const [i2, u2] = [out.i2[q.id] ?? [0, 0], out.u2[q.id] ?? [0, 0]];
      i2[slot] = size(I[k], 1e-6);
      u2[slot] = size(U[k], 1e-4);
      [out.i2[q.id], out.u2[q.id]] = [i2, u2];
    }
    out.p[q.id] = (out.p[q.id] ?? 0) + U[k][0] * I[k][0] + U[k][1] * I[k][1];
    // khóa hai vị trí: nhánh nào đang đóng thì đọc nhánh đó
    if (slot && !(q.kind === 'spdt' && size(I[k], 1e-6) > out.i[q.id])) return;
    out.i[q.id] = size(I[k], 1e-6);
    out.u[q.id] = size(whole, 1e-4);
    out.pi[q.id] = Math.atan2(I[k][1], I[k][0]);
    out.pu[q.id] = Math.atan2(whole[1], whole[0]);
  });
  return out;
}

export interface Averages {
  /** hiệu dụng và trung bình (có dấu) trong một chu kì khi đã ổn định */
  i: Record<string, number>;
  u: Record<string, number>;
  mi: Record<string, number>;
  mu: Record<string, number>;
  p: Record<string, number>;
  /** cực đại, cực tiểu của u */
  hi: Record<string, number>;
  lo: Record<string, number>;
  /** giá trị tức thời của từng nhánh tại thời điểm t (s) khi đã ổn định */
  at: (t: number) => Pick<Mem, 'i' | 'u'>;
}
/** xoay chiều có diode: chạy tới khi lặp lại đều rồi lấy trung bình một chu kì */
export function cycle(c: Circuit, st: States, f: number, steps = 160): Averages {
  const T = 1 / f;
  let m = rest(c);
  let before: number[] = [];
  for (let k = 0; k < 160; k++) {
    m = advance(c, st, m, T, T / steps);
    const now = [...m.u, ...m.i];
    const top = Math.max(...now.map(Math.abs), 1e-9);
    if (k > 1 && now.every((v, j) => Math.abs(v - before[j]) < 1e-3 * top)) break;
    before = now;
  }
  const net = netOf(c);
  const snap: Mem[] = [];
  const t0 = m.t;
  const out: Averages = {
    i: {}, u: {}, mi: {}, mu: {}, p: {}, hi: {}, lo: {},
    at: (t) => snap[(((Math.round(((t - t0) / T) * steps) - 1) % steps) + steps) % steps],
  };
  const main = net.branches.map((q, k) => ({q, k})).filter(({q}) => !q.slot);
  const sum = main.map(() => ({ii: 0, uu: 0, i: 0, u: 0, p: 0, hi: -Infinity, lo: Infinity}));
  for (let s = 0; s < steps; s++) {
    m = step(c, st, m, T / steps);
    snap.push(m);
    main.forEach(({q, k}, j) => {
      const u = m.u[k] + (q.part.kind === 'pot' && q.part.c ? m.u[k + 1] : 0);
      const [z, i] = [sum[j], m.i[k]];
      z.ii += i * i;
      z.uu += u * u;
      z.i += i;
      z.u += u;
      z.p += u * i;
      z.hi = Math.max(z.hi, u);
      z.lo = Math.min(z.lo, u);
    });
  }
  main.forEach(({q}, j) => {
    const [id, z] = [q.part.id, sum[j]];
    out.i[id] = tiny(Math.sqrt(z.ii / steps), 1e-6);
    out.u[id] = tiny(Math.sqrt(z.uu / steps), 1e-4);
    out.mi[id] = tiny(z.i / steps, 1e-6);
    out.mu[id] = tiny(z.u / steps, 1e-4);
    out.p[id] = z.p / steps;
    out.hi[id] = z.hi;
    out.lo[id] = z.lo;
  });
  return out;
}

/** điện trở nhìn từ hai đầu một linh kiện khi tắt mọi nguồn, tụ hở, cuộn cảm khác thành dây, diode như đang dẫn */
export function seenFrom(c: Circuit, st: States, id: string): number {
  const off = Object.fromEntries(Object.entries(st).map(([k, s]) => [k, {...s, e: 0}]));
  const q = c.parts.find((p) => p.id === id)!;
  const probe: Circuit = {parts: c.parts.map((p) => (p === q ? {...p, kind: 'battery' as const} : isDiode(p) && st[p.id]?.closed !== false ? {...p, kind: 'resistor' as const} : p)), wires: c.wires};
  const r = q.kind === 'inductor' ? st[id]?.r ?? 0 : 0;
  for (const p of c.parts) if (isDiode(p)) off[p.id] = {...off[p.id], r: R_ON};
  const s = solve(probe, {...off, [id]: {e: 1, r: 0}});
  return Math.abs(s.i[id]) > 0 ? 1 / Math.abs(s.i[id]) + r : Infinity;
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const subscript = (n: number | string) => String(n).replace(/\d/g, (d) => SUB[Number(d)]);

/** cách mắc dạng cây: một linh kiện (`t`: tên hiện ra) hoặc một nhóm; nhóm nối tiếp liệt kê theo chiều dòng điện, từ cực dương */
export type Tree = {q: Part; t: string} | {op: 'nt' | '∥'; kids: Tree[]};
type Role = 'edge' | 'wire' | 'open';

/**
 * Gộp dần nối tiếp và song song giữa hai cực của nguồn duy nhất. `role`: linh kiện là một nhánh, là dây nối, hay là chỗ hở.
 * Phần cụt, phần bị nối tắt, phần không nối với nguồn thì bỏ. null: không gộp hết được (mạch cầu, mạng nhiều nút) hay không có đường nào.
 */
export function treeOf(c: Circuit, state: States, role: (q: Part) => Role): Tree | null {
  const src = c.parts.filter(isSource);
  if (src.length !== 1) return null;
  const j = joiner();
  const find = j.find;
  const join = (a: Pt, b: Pt) => j.join(keyOf(a), keyOf(b));
  for (const w of c.wires) for (let k = 1; k < w.length; k++) join(w[k - 1], w[k]);
  for (const q of c.parts) if (!isSource(q) && role(q) === 'wire') join(q.a, q.kind === 'spdt' && state[q.id]?.closed ? q.c! : q.b);
  type E = {a: string; b: string; t: Tree};
  const flip = (t: Tree): Tree => ('q' in t ? t : {op: t.op, kids: (t.op === 'nt' ? [...t.kids].reverse() : t.kids).map(flip)});
  const list = (t: Tree, op: 'nt' | '∥'): Tree[] => (!('q' in t) && t.op === op ? t.kids : [t]);
  // xếp trên xuống, trái sang phải: các nhánh song song đọc theo thứ tự nhìn thấy
  let es: E[] = [...c.parts]
    .sort((p, q) => p.a.y + p.b.y - q.a.y - q.b.y || p.a.x + p.b.x - q.a.x - q.b.x)
    .filter((q) => !isSource(q) && role(q) === 'edge')
    .flatMap((q) => {
      const e = (a: Pt, b: Pt, t = q.name) => ({a: find(keyOf(a)), b: find(keyOf(b)), t: {q, t}});
      // biến trở có con chạy C: hai phần MC và CN là hai điện trở
      if (q.kind === 'pot' && q.c) return [e(q.a, q.c, `${q.name}(MC)`), e(q.c, q.b, `${q.name}(CN)`)];
      return [e(q.a, q.kind === 'spdt' && state[q.id]?.closed ? q.c! : q.b)];
    });
  const [P, N] = [find(keyOf(src[0].a)), find(keyOf(src[0].b))];
  // phần không nối với nguồn (cuộn thứ cấp, mảnh rời) không thuộc mạch này
  const near = new Set([P, N]);
  for (let n = 0; n < near.size; ) {
    n = near.size;
    for (const e of es) if (near.has(e.a) || near.has(e.b)) near.add(e.a).add(e.b);
  }
  es = es.filter((e) => near.has(e.a));
  for (let again = true; again; ) {
    again = false;
    // nhánh cụt, nhánh bị nối tắt hai đầu: không có dòng, bỏ
    const deg = (k: string) => es.filter((e) => e.a === k || e.b === k).length;
    const live = es.filter((e) => e.a !== e.b && [e.a, e.b].every((k) => k === P || k === N || deg(k) > 1));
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
  return es[0].a === P ? es[0].t : flip(es[0].t);
}

/** "R₁ nt [R₂ ∥ (R₃ nt R₄)]": ngoặc tròn trong cùng, rồi ngoặc vuông, ngoặc nhọn */
function showTree(t: Tree): string {
  const tall = (k: Tree): number => ('q' in k ? 0 : 1 + Math.max(...k.kids.map(tall)));
  if ('q' in t) return t.t;
  return t.kids.map((k) => ('q' in k ? k.t : ((x, [l, r]) => l + x + r)(showTree(k), ['()', '[]', '{}'][(tall(k) - 1) % 3]))).join(` ${t.op} `);
}

/**
 * Cách mắc, đi từ cực dương của nguồn: "R₁ nt (R₂ ∥ R₃)". Dây, ampe kế, khóa đóng coi như nối tắt; vôn kế, khóa mở coi như hở.
 * Dòng không đổi: tụ hở, cuộn cảm là điện trở của dây quấn (0 Ω thì là dây), diode có mặt hay chặn theo `on`. Xoay chiều: tụ và cuộn cảm có mặt trong cách mắc.
 * null: không có hoặc có nhiều nguồn, mạch hở, hay mạch cầu (không gộp hết được bằng nối tiếp và song song).
 */
export function arrangement(c: Circuit, state: States, on: (q: Part) => boolean = () => true): string | null {
  const ac = c.parts.some((q) => q.kind === 'ac');
  if (ac && c.parts.some((q) => isDiode(q) || q.kind === 'transformer')) return null;
  const t = treeOf(c, state, (q) => {
    if (q.kind === 'voltmeter' || (q.kind === 'switch' && !state[q.id]?.closed) || (q.kind === 'capacitor' && !ac) || (isDiode(q) && !on(q)) || (q.kind !== 'switch' && q.kind !== 'spdt' && state[q.id]?.closed === false)) return 'open';
    return isLoad(q) || isDiode(q) || (q.kind === 'inductor' && (ac || state[q.id]?.r !== 0)) || (ac && q.kind === 'capacitor') ? 'edge' : 'wire';
  });
  return t && showTree(t);
}

/** các tải nối thẳng (qua dây dẫn) vào đầu a hay đầu b của linh kiện q */
export const touching = (c: Circuit, q: Part, end: 'a' | 'b'): Part[] => {
  const {branches} = netOf(c);
  const node = branches.find((b) => b.part === q)![end];
  return [...new Set(branches.filter((b) => b.part !== q && (b.a === node || b.b === node)).map((b) => b.part))].filter(isLoad);
};
/** mạch có chỗ rẽ: từ hai vòng kín độc lập trở lên, không kể vôn kế; khóa hai vị trí chỉ tính một đường */
export const forked = (c: Circuit): boolean => {
  const j = joiner();
  return netOf(c).branches.filter((b) => b.part.kind !== 'voltmeter' && !(b.part.kind === 'spdt' && b.slot) && (j.find(String(b.a)) === j.find(String(b.b)) || (j.join(String(b.a), String(b.b)), false))).length > 1;
};
/** hai đầu linh kiện nằm trên cùng một nút: bị dây dẫn nối tắt */
export const bypassed = (c: Circuit, q: Part): boolean => netOf(c).branches.some((b) => b.part === q && b.a === b.b);
