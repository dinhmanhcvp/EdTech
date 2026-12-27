/**
 * Đọc công thức viết trên bảng thành hàm một biến có thanh trượt ĐÚNG với công thức đó (dùng cho MATH_TRIG_WAVE và MATH_FUNC_2D):
 * sóng A sin(ωx + φ) + D, dao động theo t, đa thức bậc ≤ 3, nguyên hàm, tích phân xác định (tổng Riemann), biểu thức bất kì.
 * Thanh trượt lấy giá trị đầu từ công thức; `at(p)` cho hàm ứng với giá trị hiện tại của thanh trượt.
 */
import type {SimParamConfig} from '@socratic/types';
import {niceStep} from './graphModel';
import {compileNode, derivative, fmtNum, freeVars, integrate, parseExpr, toLatex, type Node, type Vars} from './mathExpr';

export interface PlaneCurve {
  f: (x: number) => number;
  df: (x: number) => number;
  title: string;
  /** hàm dưới dấu tích phân (khi vẽ nguyên hàm) */
  g?: (x: number) => number;
  /** công thức với giá trị hiện tại, viết cho máy chủ vẽ (chỉ sóng và đa thức) */
  src?: string;
  /** số đo cho "Lý thuyết": kind 1 dao động theo t, 2 hàm lượng giác, 3 đa thức và hàm khác, 4 nguyên hàm */
  info: Record<string, number>;
}
export interface PlaneFn {
  kind: 'wave' | 'poly' | 'expr' | 'integral' | 'riemann';
  v: 't' | 'x';
  configs: SimParamConfig[];
  at: (p: Record<string, number>) => PlaneCurve;
  /** đoạn lấy tích phân (kind = riemann) */
  range?: [number, number];
  /** phần mặt phẳng cần nhìn thấy với giá trị đầu */
  view: {x0: number; x1: number; y: number};
  xLabel: string;
  yLabel: string;
}

const {PI} = Math;
const cfg = (key: string, label: string, unit: string, defaultValue: number, min: number, max: number, step: number): SimParamConfig => ({key, label, unit, defaultValue, min, max, step});
const round = (v: number) => +v.toPrecision(12);

/** Bội đẹp của π: "2π", "−π/3", "5π/6"; không phải thì trả null. */
export function piText(v: number): string | null {
  const k = Math.round((v / PI) * 12);
  if (k === 0 || Math.abs(v - (k * PI) / 12) > 2e-3) return null;
  let den = 12;
  let num = Math.abs(k);
  for (const d of [12, 6, 4, 3, 2]) if (num % d === 0 && den % d === 0) { num /= d; den /= d; break; }
  return `${k < 0 ? '−' : ''}${num === 1 ? '' : num}π${den === 1 ? '' : `/${den}`}`;
}
const num = (v: number) => piText(v) ?? fmtNum(v).replace('-', '−');
/** Số trên thanh trượt: góc tính bằng rad viết theo π khi được. */
export const paramText = (v: number, unit?: string) => (unit === 'rad' && piText(v)) || fmtNum(v).replace('-', '−');
const signed = (v: number, text = num(Math.abs(v))) => (Math.abs(v) < 5e-4 ? '' : ` ${v < 0 ? '−' : '+'} ${text}`);
/** hệ số đứng trước chữ: 1 → "", −1 → "−" */
const coef = (v: number) => (Math.abs(v - 1) < 1e-9 ? '' : Math.abs(v + 1) < 1e-9 ? '−' : num(v));

const UNIT = '(cm|mm|m|V|mA|A|µC|μC|C|N)';
const DEFAULT_UNIT: Record<string, string> = {x: 'cm', u: 'V', e: 'V', i: 'A', q: 'C'};
/** Tách vế trái, đơn vị ghi sau công thức và biểu thức vế phải. */
function split(raw: string): {lhs: string; rhs: string; unit: string} {
  let s = raw.replace(/\$/g, '').split(/\\q?quad|;/)[0].trim();
  const u = new RegExp(`(?:\\(\\s*${UNIT}\\s*\\)|\\\\(?:text|mathrm)\\s*\\{\\s*\\(?${UNIT}\\)?\\s*\\}|(?<=\\))\\s*${UNIT})\\s*$`).exec(s);
  const unit = u ? u[1] ?? u[2] ?? u[3] : '';
  if (u) s = s.slice(0, u.index).trim();
  const i = s.indexOf('=');
  return {lhs: i > 0 ? s.slice(0, i).trim() : '', rhs: (i >= 0 ? s.slice(i + 1) : s).trim(), unit};
}

const isTrig = (n: Node): n is Node & {t: 'fn'} => n.t === 'fn' && (n.n === 'sin' || n.n === 'cos');
function trigNodes(n: Node, out: (Node & {t: 'fn'})[] = []): (Node & {t: 'fn'})[] {
  if (isTrig(n)) out.push(n);
  if (n.t !== 'num' && n.t !== 'var') trigNodes(n.a, out);
  if (n.t === 'bin') trigNodes(n.b, out);
  return out;
}
const swap = (n: Node, from: Node, to: Node): Node =>
  n === from ? to : n.t === 'num' || n.t === 'var' ? n : n.t === 'bin' ? {...n, a: swap(n.a, from, to), b: swap(n.b, from, to)} : {...n, a: swap(n.a, from, to)};
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

/** Chữ thay số trong công thức mẫu (y = A sin(ωx + φ)) nhận giá trị mẫu, để hình có gì mà xem và thanh trượt chỉnh được. */
const letters = (n: Node, v: string, amp: number, omega: number): Vars =>
  Object.fromEntries([...freeVars(n)].filter((k) => k !== v && k !== 'e').map((k) => [k, /^(omega|w)$/.test(k) ? omega : /phi/.test(k) ? PI / 3 : /^[AUIQEVXa]$/.test(k) ? amp : k === 'm' ? 0 : 1]));

interface Wave {A: number; w: number; phi: number; D: number; cos: boolean}
/** f = A·sin(ωv + φ) + D (hoặc cos) → các hằng số; không đúng dạng thì null. */
function readWave(n: Node, v: 't' | 'x'): Wave | null {
  const trig = trigNodes(n);
  if (trig.length !== 1) return null;
  const env = letters(n, v, v === 't' ? 5 : 2, v === 't' ? 2 * PI : 1);
  const arg = (x: number) => compileNode(trig[0].a)({...env, [v]: x});
  const outer = compileNode(swap(n, trig[0], {t: 'var', n: '#'}));
  const out = (u: number, x = 0.37) => outer({...env, [v]: x, '#': u});
  let w = arg(1) - arg(0);
  let phi = arg(0);
  const D = out(0);
  let A = out(1) - D;
  const linear = close(arg(2), phi + 2 * w) && close(arg(-3.7), phi - 3.7 * w) && close(out(-2), D - 2 * A) && close(out(1, 1.9), D + A);
  if (!linear || !(Math.abs(w) > 1e-9) || !(Math.abs(A) > 1e-12) || ![w, phi, D, A].every(Number.isFinite)) return null;
  const cos = trig[0].n === 'cos';
  if (w < 0) {
    w = -w;
    phi = -phi;
    if (!cos) A = -A;
  }
  if (v === 't' && A < 0) {
    A = -A;
    phi += PI;
  }
  phi -= 2 * PI * Math.round(phi / (2 * PI));
  if (phi <= -PI + 1e-9) phi = PI;
  return {A: round(A), w: round(w), phi: round(phi), D: round(D), cos};
}

function wave(W: Wave, v: 't' | 'x', lhs: string, unit: string): PlaneFn {
  const time = v === 't';
  const a = Math.abs(W.A);
  const aStep = a <= 5 ? 0.5 : niceStep(a, 20);
  const aMax = a <= 5 ? (time ? 10 : 5) : round(Math.ceil((2 * a) / aStep) * aStep);
  const wStep = W.w <= 5 ? 0.5 : niceStep(W.w, 20);
  const wMax = W.w <= 5 ? 10 : round(Math.ceil((2 * W.w) / wStep) * wStep);
  const name = (lhs.replace(/\\left|\\right|\\text|[{}\s]/g, '') || (time ? 'x(t)' : 'y')).slice(0, 8);
  const u = unit || (time ? DEFAULT_UNIT[name[0]] ?? '' : '');
  const dMax = Math.max(time ? a : 3, 2 * Math.abs(W.D));
  const T = (2 * PI) / W.w;
  return {
    kind: 'wave',
    v,
    configs: [
      cfg('A', time || W.A > 0 ? 'Biên độ (A)' : 'Hệ số (A)', u, W.A, time || W.A > 0 ? Math.min(aStep, a) : -aMax, aMax, aStep),
      cfg('omega', time ? 'Tần số góc (ω)' : 'Hệ số của x (ω)', time ? 'rad/s' : '', W.w, Math.min(wStep, W.w), wMax, wStep),
      cfg('phi', time ? 'Pha ban đầu (φ)' : 'Góc lệch (φ)', 'rad', W.phi, -PI, PI, PI / 12),
      ...(time && !W.D ? [] : [cfg('D', 'Dịch lên xuống (D)', u, W.D, -dMax, dMax, niceStep(dMax, 6))]),
    ],
    at: (p) => {
      const A = p.A ?? W.A;
      const w = p.omega ?? W.w;
      const phi = p.phi ?? W.phi;
      const D = p.D ?? W.D;
      const g = W.cos ? Math.cos : Math.sin;
      const dg = W.cos ? (z: number) => -Math.sin(z) : Math.cos;
      const inside = `${coef(w)}${v}${signed(phi)}`;
      return {
        f: (x) => A * g(w * x + phi) + D,
        df: (x) => A * w * dg(w * x + phi),
        title: `${name} = ${coef(A)}${W.cos ? 'cos' : 'sin'}(${inside})${signed(D, fmtNum(Math.abs(D)))}`,
        src: `${A}*${W.cos ? 'cos' : 'sin'}(${w}*x + (${phi})) + (${D})`,
        info: {kind: time ? 1 : 2, A, w, phi, D, cos: W.cos ? 1 : 0},
      };
    },
    // hàm lượng giác "vừa mắt" giữ tỉ lệ 1 : 1 của giấy kẻ; dao động dày hoặc biên độ lớn thì chọn khung theo chu kì và biên độ
    view: time ? {x0: 0, x1: 3 * T, y: 1.6 * a + Math.abs(W.D)} : {x0: -Math.min(8, Math.max(2 * T, 0)), x1: Math.min(8, 2 * T), y: Math.max(4.4, 1.3 * (a + Math.abs(W.D)))},
    xLabel: time ? 't (s)' : 'x',
    yLabel: u ? `${name.replace(/\(.*/, '')} (${u})` : name.replace(/\(.*/, ''),
  };
}

/** Đa thức Taylor bậc n quanh 0 của A sin(ωx + φ) + D (hoặc cos). */
export function taylor(info: Record<string, number>, n: number): (x: number) => number {
  const {A, w, phi, D} = info;
  const q = phi + (info.cos ? PI / 2 : 0); // cos z = sin(z + π/2)
  const cs: number[] = [];
  let k = A;
  for (let i = 0; i <= n; i++) {
    cs.push(k * Math.sin(q + (i * PI) / 2) + (i ? 0 : D));
    k *= w / (i + 1);
  }
  return (x) => cs.reduceRight((s, c) => s * x + c, 0);
}

const X0 = cfg('x0', 'Điểm trên đồ thị (x₀)', '', 1, -5, 5, 0.1);

/** Đa thức bậc ≤ 3: dựng hệ số từ bốn điểm rồi thử lại ở các điểm khác. */
function readCubic(f: (x: number) => number): [number, number, number, number] | null {
  const d = f(0);
  const s = f(1) + f(-1) - 2 * d;
  const q = f(1) - f(-1);
  const b = s / 2;
  const a = (f(2) - f(-2) - 2 * q) / 12;
  const c = q / 2 - a;
  const ok = [0.5, -1.7, 3.3].every((x) => close(f(x), ((a * x + b) * x + c) * x + d));
  return ok && [a, b, c, d].every(Number.isFinite) ? [a, b, c, d].map((v) => (Math.abs(v) < 1e-9 ? 0 : round(v))) as [number, number, number, number] : null;
}
const NAMES: Record<number, [string, string][]> = {
  3: [['a', 'Hệ số a (x³)'], ['b', 'Hệ số b (x²)'], ['c', 'Hệ số c (x)'], ['d', 'Hệ số tự do d']],
  2: [['b', 'Hệ số a (x²)'], ['c', 'Hệ số b (x)'], ['d', 'Hệ số tự do c']],
  1: [['c', 'Hệ số góc (k)'], ['d', 'Tung độ gốc (m)']],
};
const polyTitle = (cs: number[], name = 'y') => {
  const parts = cs.map((v, i) => ({v, x: ['x³', 'x²', 'x', ''][i]})).filter((t) => Math.abs(t.v) > 1e-9);
  return `${name} = ${parts.map((t, i) => { const m = Math.abs(t.v); const body = t.x && Math.abs(m - 1) < 1e-9 ? t.x : `${fmtNum(m)}${t.x}`; return i ? `${t.v < 0 ? ' − ' : ' + '}${body}` : `${t.v < 0 ? '−' : ''}${body}`; }).join('') || '0'}`;
};
export function polyFn(cs: [number, number, number, number]): PlaneFn {
  const deg = cs[0] ? 3 : cs[1] ? 2 : 1;
  return {
    kind: 'poly',
    v: 'x',
    configs: [
      ...NAMES[deg].map(([key, label], i) => {
        const v = cs[3 - deg + i];
        const m = Math.max(i < deg - 1 || deg === 1 ? 5 : 10, Math.ceil(2 * Math.abs(v)));
        return cfg(key, label, '', v, -m, m, m > 20 ? 1 : 0.5);
      }),
      X0,
    ],
    at: (p) => {
      const [a, b, c, d] = [p.a ?? cs[0], p.b ?? cs[1], p.c ?? cs[2], p.d ?? cs[3]];
      return {f: (x) => ((a * x + b) * x + c) * x + d, df: (x) => (3 * a * x + 2 * b) * x + c, title: polyTitle([a, b, c, d]), src: `(${a})*x**3 + (${b})*x**2 + (${c})*x + (${d})`, info: {kind: 3}};
    },
    view: {x0: -8, x1: 8, y: 4.4},
    xLabel: 'x',
    yLabel: 'y',
  };
}

/** Viết liền cho gọn trên hình: "2 x" → "2x", ln(|x|) → ln|x|. */
const tidy = (tex: string) => tex.replace(/(\d) (?=[a-zA-Z(\\])/g, '$1').replace(/\\left\(\\left\|((?:(?!\\right).)*)\\right\|\\right\)/g, '|$1|').replace(/(?<=^|\s|\{)-/g, '−');

// ------------------------------------------------------------------ Nguyên hàm
const N = (v: number): Node => ({t: 'num', v});
const bin = (op: '+' | '-' | '*' | '/' | '^', a: Node, b: Node): Node => ({t: 'bin', op, a, b});
const fn = (n: string, a: Node): Node => ({t: 'fn', n, a});
const mul = (k: number, a: Node): Node => (k === 1 ? a : k === -1 ? {t: 'neg', a} : bin('*', N(k), a));
/** c·F với c viết thành phân số khi được: x³/3, 2x²/3 … */
const over = (a: Node, k: number): Node => (k === 1 ? a : k === -1 ? {t: 'neg', a} : bin('/', a, N(k)));

/** Nguyên hàm của các hàm sơ cấp thường gặp (tổng, bội, xⁿ, 1/x, sin, cos, eˣ, aˣ, với đối số bậc nhất); ngoài bảng thì null. */
export function antiderivative(n: Node, v = 'x'): Node | null {
  const x: Node = {t: 'var', n: v};
  const has = (m: Node) => freeVars(m).has(v);
  const val = (m: Node) => compileNode(m)({});
  if (!has(n)) return n.t === 'num' && n.v === 1 ? x : bin('*', n, x);
  /** m = kx + c → k */
  const slope = (m: Node): number | null => {
    const g = (z: number) => compileNode(m)({[v]: z});
    const k = g(1) - g(0);
    return Number.isFinite(k) && k !== 0 && close(g(3.3), g(0) + 3.3 * k) ? round(k) : null;
  };
  const power = (base: Node, r: number): Node | null => {
    const k = slope(base);
    if (k === null || !Number.isFinite(r)) return null;
    if (r === 0.5) return over(bin('*', mul(2, base), fn('sqrt', base)), round(3 * k));
    if (r === -0.5) return over(mul(2, fn('sqrt', base)), k);
    return r === -1 ? over(fn('ln', fn('abs', base)), k) : over(bin('^', base, N(round(r + 1))), round(k * (r + 1)));
  };
  const both = (op: '+' | '-', a: Node, b: Node) => {
    const p = antiderivative(a, v);
    const q = antiderivative(b, v);
    return p && q ? bin(op, p, q) : null;
  };
  if (n.t === 'var') return power(n, 1);
  if (n.t === 'neg') {
    const a = antiderivative(n.a, v);
    return a && (a.t === 'neg' ? a.a : {t: 'neg', a});
  }
  if (n.t === 'fn') {
    const k = slope(n.a);
    if (n.n === 'sqrt') return power(n.a, 0.5);
    if (k === null) return null;
    if (n.n === 'sin') return over({t: 'neg', a: fn('cos', n.a)}, k);
    if (n.n === 'cos') return over(fn('sin', n.a), k);
    if (n.n === 'exp') return over(n, k);
    return null;
  }
  if (n.t !== 'bin') return null;
  if (n.op === '+' || n.op === '-') return both(n.op, n.a, n.b);
  if (n.op === '*') {
    const [k, g] = !has(n.a) ? [n.a, n.b] : !has(n.b) ? [n.b, n.a] : [null, null];
    if (!k) return null;
    const G = antiderivative(g, v);
    if (!G) return null;
    // 3x² → x³ chứ không viết 3·x³/3
    if (k.t === 'num' && G.t === 'bin' && G.op === '/' && G.b.t === 'num') {
      const q = round(k.v / G.b.v);
      if (Number.isInteger(q)) return mul(q, G.a);
    }
    return k.t === 'num' ? mul(k.v, G) : bin('*', k, G);
  }
  if (n.op === '/') {
    if (!has(n.b)) {
      const G = antiderivative(n.a, v);
      return G && bin('/', G, n.b);
    }
    if (has(n.a)) return null;
    let G: Node | null = null;
    if (n.b.t === 'bin' && n.b.op === '^' && !has(n.b.b)) {
      const b = n.b.a;
      if (isTrig(b) && val(n.b.b) === 2) {
        const k = slope(b.a);
        G = k === null ? null : b.n === 'cos' ? over(fn('tan', b.a), k) : {t: 'neg', a: over(fn('cot', b.a), k)};
      } else G = power(b, -val(n.b.b));
    } else G = n.b.t === 'fn' && n.b.n === 'sqrt' ? power(n.b.a, -0.5) : power(n.b, -1);
    return G && (n.a.t === 'num' ? mul(n.a.v, G) : bin('*', n.a, G));
  }
  if (!has(n.b)) return power(n.a, val(n.b));
  const k = slope(n.b);
  if (k === null || has(n.a)) return null;
  return n.a.t === 'var' && n.a.n === 'e' ? over(n, k) : bin('/', n, mul(k, fn('ln', n.a)));
}

/** Không có nguyên hàm sơ cấp trong bảng: cộng dồn từ một điểm nằm trong miền xác định; gặp chỗ hàm không xác định thì dừng. */
function numericAnti(g: (x: number) => number): (x: number) => number {
  const base = Number.isFinite(g(0)) ? 0 : Number.isFinite(g(1)) ? 1 : -1;
  const h = 0.02;
  const memo: Record<string, number[]> = {'1': [0], '-1': [0]};
  const cell = (i: number, s: number) => integrate(g, base + s * i * h, base + s * (i + 1) * h, 4);
  return (x) => {
    const s = x >= base ? 1 : -1;
    const n = Math.floor(Math.abs(x - base) / h);
    if (n > 5000) return NaN;
    const T = memo[String(s)];
    while (T.length <= n) {
      const c = cell(T.length - 1, s);
      T.push(Math.abs(c) < 50 ? T[T.length - 1] + c : NaN);
    }
    return T[n] + integrate(g, base + s * n * h, x, 4);
  };
}

function integral(body: Node, v: string): PlaneFn {
  const env = letters(body, v, 1, 1);
  const cg = compileNode(body);
  const g = (x: number) => cg({...env, [v]: x});
  const F = antiderivative(body, v);
  const cF = F && compileNode(F);
  const G = cF ? (x: number) => cF({...env, [v]: x}) : numericAnti(g);
  const tex = tidy(F ? toLatex(F) : `\\int ${toLatex(body)} d${v}`);
  return {
    kind: 'integral',
    v: 'x',
    configs: [cfg('d', 'Hằng số tích phân (C)', '', 0, -10, 10, 0.5), X0],
    at: (p) => {
      const C = p.d ?? p.C ?? 0;
      return {f: (x) => G(x) + C, df: g, g, title: `F(${v}) = ${tex}${C ? signed(C) : ' + C'}`, info: {kind: 4, C}};
    },
    view: {x0: -8, x1: 8, y: 4.4},
    xLabel: v,
    yLabel: 'y',
  };
}

function riemann(body: Node | null, v: string, lo: number, hi: number, own: SimParamConfig[]): PlaneFn {
  const node = body ?? parseExpr('x^3 - 3x + 1');
  const c = compileNode(node);
  const env = letters(node, v, 1, 1);
  const g = (x: number) => c({...env, [v]: x});
  const coefs = readCubic(g);
  // thanh trượt riêng (a, b, c, d, m, N) của bài soạn sẵn thì giữ nguyên
  const keep = own.some((q) => q.key === 'n');
  let top = 1;
  for (let i = 0; i <= 80; i++) top = Math.max(top, Math.abs(g(lo + ((hi - lo) * i) / 80)) || 0);
  return {
    kind: 'riemann',
    v: 'x',
    range: [lo, hi],
    configs: keep ? own : [cfg('n', 'Số hình chữ nhật (N)', '', 8, 1, 80, 1)],
    at: (p) => {
      if (coefs && ['a', 'b', 'c', 'd'].some((k) => p[k] !== undefined)) {
        const q = polyFn(coefs).at(p);
        return {...q, src: undefined, title: q.title.replace('y', 'f(x)')};
      }
      return {f: g, df: (x) => derivative(g, x), title: coefs ? polyTitle(coefs, `f(${v})`) : `f(${v}) = ${tidy(toLatex(node))}`, info: {kind: 3}};
    },
    view: {x0: Math.min(-1, lo - 1), x1: Math.max(1, hi + 1), y: Math.max(4.4, 1.25 * Math.min(top, 1e4))},
    xLabel: v,
    yLabel: 'y',
  };
}

const tryParse = (s: string): Node | null => {
  try {
    return parseExpr(s);
  } catch {
    return null;
  }
};

/** Hàm đọc được từ công thức; null khi không đọc ra hàm nào (nơi gọi dùng thanh trượt có sẵn của bài). */
export function readPlane(raw: string, own: SimParamConfig[] = []): PlaneFn | null {
  const src = (raw || '').replace(/\\limits|\\displaystyle/g, '').replace(/∫/g, '\\int ').trim();
  const word = /(?:nguyên hàm|tích phân)(?:\s+(?:của|hàm số|hàm))*\s*:?\s*(.*)$/i.exec(src);
  if (/\\?int(?![a-z])/i.test(src) || word || /riemann/i.test(src)) {
    const num1 = '(\\{[^{}]*\\}|\\\\?[-\\w.]+)';
    const m = new RegExp(`\\\\?int\\s*(?:_\\s*${num1}\\s*\\^\\s*${num1})?\\s*(.*)$`, 'i').exec(src);
    let body = (m ? m[3] : word ? word[1] : '').split(/\\q?quad|;/)[0].split(/=/)[0].replace(/[\s,.]+$/, '');
    const v = /d\s*t\b/.test(body) ? 't' : 'x';
    const tail = new RegExp(`(?:\\\\[,;! ]|\\s|\\\\(?:mathrm|text)\\{)*d\\}?\\s*${v}\\s*(?:\\+\\s*C)?\\s*$`);
    body = tail.test(body) ? body.replace(tail, '') || '1' : body.replace(new RegExp(`d\\s*${v}`), '1');
    const node = tryParse(body);
    const usable = node && [...freeVars(node)].every((k) => k === v || k === 'e' || k.length === 1 || /^[a-z]+$/.test(k)) && Number.isFinite(compileNode(node)({...letters(node, v, 1, 1), [v]: 1.234})) && !/f\s*\(/.test(body) ? node : null;
    if ((m && m[1]) || /riemann/i.test(src)) {
      const lim = (s?: string) => { const q = s ? tryParse(s.replace(/^\{|\}$/g, '')) : null; return q ? compileNode(q)({}) : NaN; };
      const [lo, hi] = [lim(m?.[1]), lim(m?.[2])];
      return Number.isFinite(lo) && Number.isFinite(hi) && lo !== hi && Math.abs(hi - lo) < 1e3 ? riemann(usable, v, lo, hi, own) : riemann(usable, v, -2, 2, own);
    }
    return integral(usable ?? parseExpr('x^3'), usable ? v : 'x');
  }
  // bất phương trình, y² = … không phải hàm số y theo x
  if (/\\(?:le|ge|leq|geq|lt|gt)(?![a-z])|[<>≤≥]/.test(src) || /^\s*y\s*(?:\^|²)/.test(src)) return null;
  const {lhs, rhs, unit} = split(src);
  const node = tryParse(rhs);
  const vars = node ? freeVars(node) : new Set<string>();
  const v = vars.has('t') && !vars.has('x') ? 't' : 'x';
  if (node && vars.has(v)) {
    const w = readWave(node, v);
    if (w) return wave(w, v, lhs, unit);
    const env = letters(node, v, 2, 1);
    const c = compileNode(node);
    const f = (x: number) => c({...env, [v]: x});
    const cubic = v === 'x' ? readCubic(f) : null;
    if (cubic && cubic.slice(0, 3).some(Boolean)) return polyFn(cubic);
    if (![-3, -1.1, -0.3, 0.7, 1.9, 4].some((x) => Number.isFinite(f(x)))) return null;
    return {kind: 'expr', v, configs: [X0], at: () => ({f, df: (x) => derivative(f, x), title: `${lhs || 'y'} = ${tidy(toLatex(node))}`, info: {kind: 3}}), view: v === 't' ? {x0: 0, x1: 8, y: 4.4} : {x0: -8, x1: 8, y: 4.4}, xLabel: v, yLabel: 'y'};
  }
  if (node && !vars.size && /^(?:y|f\s*\(\s*x\s*\))$/.test(lhs)) return polyFn([0, 0, 0, compileNode(node)({})]);
  // chỉ có chữ "sin", "cos", "dao động": mở sóng mẫu
  const time = /dao động|omega\s*t|ω\s*t/i.test(src);
  if (time) return wave({A: 5, w: 2 * PI, phi: PI / 3, D: 0, cos: true}, 't', '', '');
  if (/sin|cos/i.test(src)) return wave({A: 1, w: 1, phi: 0, D: 0, cos: !/sin/i.test(src)}, 'x', '', '');
  return null;
}
