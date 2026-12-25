/** Biên dịch mô hình khai báo bằng dữ liệu thành PresetSpec của họ tương ứng, và các cổng kiểm máy chạy trước khi người duyệt xem. */
import {compileNode, parseExpr, type EvalFn} from '../mathExpr';
import {PRESETS, fold, matchPresetId} from '../presets';
import type {PresetSpec} from '../presets';
import type {P, ProcessItem, Shape} from '../presets/types';
import {artErrors, artMoves, expandArt} from './art';
import type {AnyUserModel, Expr, UserCurveSpec, UserModelSpec, UserProcessSpec, V3} from './types';

const NUMERIC = new Set(['x', 'y', 'w', 'h', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'o', 'rx', 'sw', 'size', 'rot']);
const SHAPE_TYPES = new Set(['line', 'circle', 'rect', 'poly', 'path', 'text']);
const strange = (raws: {t?: unknown}[]) => {
  const bad = [...new Set(raws.map((q) => String(q.t)).filter((t) => t !== 'art' && !SHAPE_TYPES.has(t)))];
  return bad.length ? ` lạ "${bad.join('", "')}"; chỉ có: ${[...SHAPE_TYPES, 'art'].join(', ')} (hình trong kho: t "art" kèm tên ở art)` : '';
};
type Raw = Record<string, unknown>;
const fmt = (v: number) => v.toLocaleString('vi-VN', {maximumFractionDigits: 2});

export interface Evaluator {
  /** tham số + mọi biến tính toán; `t` = giây mô phỏng */
  env(p: P, t?: number): P;
  num(e: Expr, env: P): number;
  vec(v: V3, env: P): [number, number, number];
  /** thay `{tên}` trong chữ bằng giá trị */
  text(s: string, env: P): string;
}

/** AI hay ghi đơn vị cả trong nhãn: bỏ ở nhãn vì bảng tự ghi đơn vị, khỏi hiện "(%) (%)" */
const named = (spec: Pick<UserModelSpec, 'params'>) => spec.params.map((q) => (q.unit && q.label.endsWith(`(${q.unit})`) ? {...q, label: q.label.slice(0, -q.unit.length - 2).trim()} : q));

/** min(a, b), max(a, b) viết lại bằng abs vì bộ đọc biểu thức chỉ có hàm một đối số */
function oneArg(e: string): string {
  const m = /\b(min|max)\s*\(/.exec(e);
  if (!m) return e;
  const from = m.index + m[0].length;
  let [depth, cut, i] = [0, -1, from];
  for (; i < e.length && (depth || e[i] !== ')'); i++) {
    if (e[i] === '(') depth++;
    else if (e[i] === ')') depth--;
    else if (e[i] === ',' && !depth && cut < 0) cut = i;
  }
  if (cut < 0 || i >= e.length) return e;
  const [a, b] = [e.slice(from, cut), e.slice(cut + 1, i)];
  return oneArg(`${e.slice(0, m.index)}(((${a})+(${b})${m[1] === 'min' ? '-' : '+'}abs((${a})-(${b})))/2)${e.slice(i + 1)}`);
}

export function evaluator(spec: Pick<UserModelSpec, 'params' | 'vars'>): Evaluator {
  const names = [...spec.params.map((q) => q.key), ...Object.keys(spec.vars), 't', 'x'].sort((a, b) => b.length - a.length);
  const cache = new Map<string, EvalFn>();
  const num = (e: Expr, env: P): number => {
    if (typeof e === 'number') return e;
    let fn = cache.get(e);
    if (!fn) {
      try {
        cache.set(e, (fn = compileNode(parseExpr(oneArg(e), names))));
      } catch (why) {
        throw new Error(`"${e}": ${why instanceof Error ? why.message : why}. Không có so sánh, ?:, mod; có min(a, b), max(a, b); bật/tắt khi x > 0: (1+sign(x))/2; số dư: t/T - floor(t/T)`); // nêu rõ biểu thức nào cho người (hay AI) sửa
      }
    }
    return fn(env);
  };
  return {
    num,
    env: (p, t = 0) => {
      const env: P = {t, ...p};
      for (const [k, src] of Object.entries(spec.vars)) env[k] = num(src, env);
      return env;
    },
    vec: (v, env) => [num(v[0], env), num(v[1], env), num(v[2], env)],
    text: (s, env) => s.replace(/\{([^{}]+)\}/g, (m, k) => {
      try {
        const v = k in env ? env[k] : num(k, env);
        return Number.isFinite(v) ? fmt(v) : m;
      } catch {
        return m; // để nguyên ngoặc nhọn: cổng máy báo
      }
    }),
  };
}

/** một hình của kho với mọi biểu thức đã tính thành số */
const artAt = (raw: Raw, ev: Evaluator, env: P): Raw =>
  Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, k === 'label' ? ev.text(String(v), env) : typeof v === 'string' && !['t', 'art', 'color'].includes(k) ? ev.num(v, env) : v]));
export function drawModel(spec: UserModelSpec, ev: Evaluator, p: P, t = 0): Shape[] {
  const env = ev.env(p, t);
  const shapes = expandArt(spec.view2d.shapes.map((raw) => {
    if (raw.t === 'art') return artAt(raw, ev, env);
    const out: Record<string, unknown> = {...raw};
    for (const [k, v] of Object.entries(raw)) if (NUMERIC.has(k) && typeof v === 'string') out[k] = ev.num(v, env);
    if (raw.t === 'text') out.s = ev.text(String(raw.s), env);
    if (raw.t === 'poly') out.pts = (raw.pts as [Expr, Expr][]).map(([x, y]) => [ev.num(x, env), ev.num(y, env)]);
    return out;
  }), t);
  const seen = spec.phenomena.filter((f) => ev.num(f.when, env) > 0);
  return [...shapes, ...seen.map((f, i): Shape => ({t: 'text', x: spec.view2d.viewBox[0] / 2, y: 18 + i * 17, s: f.text, size: 12, fill: '#A8481C', bold: true}))];
}

const isCurve = (spec: AnyUserModel): spec is UserCurveSpec => spec.family === 'CURVE_LAB';
const isProcess = (spec: AnyUserModel): spec is UserProcessSpec => spec.family === 'PROCESS_STEPS';

/** hình của kho trong một vật (hay một khung) của quy trình đổi thành nét vẽ; hình tự chuyển động thì kèm hàm theo giây */
function dress<T extends {shapes?: Shape[]}>(q: T): T {
  const raw = q.shapes as unknown as Raw[] | undefined;
  return raw?.some((s) => s.t === 'art') ? {...q, shapes: expandArt(raw), ...(artMoves(raw) && {live: (t: number) => expandArt(raw, t)})} : q;
}

export function compileModel(spec: AnyUserModel): PresetSpec {
  // máy chủ bỏ mọi dấu câu trong từ khóa, nên "pít-tông", "a, b" phải khớp với "pit tong", "a b"
  const escaped = spec.keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ +/g, '[^a-z0-9]+'));
  const head = {engine: spec.engine, title: spec.title, question: spec.predict, keywords: new RegExp(`\\b(?:${escaped.join('|')})\\b`), examples: spec.examples};
  if (isProcess(spec)) return {...head, family: 'PROCESS_STEPS', data: {...spec.process, items: spec.process.items.map((it) => ({...dress(it), frames: it.frames.map(dress)})), note: spec.note}};
  const ev = evaluator(spec);
  const readouts = spec.readouts.map((r) => ({label: r.label, value: (p: P, t = 0) => `${fmt(ev.num(r.expr, ev.env(p, t)))}${r.unit ? ` ${r.unit}` : ''}`}));
  if (isCurve(spec)) {
    const c = spec.curve;
    const range = (q: [Expr, Expr]) => (p: P): [number, number] => {
      const env = ev.env(p);
      return [ev.num(q[0], env), ev.num(q[1], env)];
    };
    return {
      ...head,
      family: 'CURVE_LAB',
      data: {
        xLabel: c.xLabel,
        yLabel: c.yLabel,
        xRange: range(c.xRange),
        yRange: range(c.yRange),
        params: named(spec),
        curves: c.curves.map(({expr, ...q}) => ({...q, fn: (x: number, p: P) => ev.num(expr, ev.env({...p, x}))})),
        readouts: readouts.map((r) => ({label: r.label, value: (p: P) => r.value(p)})),
        note: spec.note,
      },
    };
  }
  const [first, ...alt] = (spec.grips ?? []).map((g) => ({
    key: g.key,
    name: g.name,
    at: (p: P, _s: unknown, t: number): [number, number] => {
      const env = ev.env(p, t);
      return [ev.num(g.at[0], env), ev.num(g.at[1], env)];
    },
  }));
  return {
    ...head,
    family: 'SCENE_LAB',
    data: {
      viewBox: spec.view2d.viewBox,
      sliders: named(spec),
      time: spec.time,
      grip: first && {...first, alt},
      see: spec.see,
      note: spec.note,
      draw: (p, t) => drawModel(spec, ev, p, t),
      readouts,
      view3d: spec,
    },
  };
}

/** mọi con số mà cảnh 3D nhận (để kiểm hữu hạn và kiểm thanh trượt có tác dụng) */
function values3d(spec: UserModelSpec, ev: Evaluator, p: P, t = 0): {scales: number[]; places: number[]; all: number[]} {
  const env = ev.env(p, t);
  if (spec.only2d) return {scales: [], places: [], all: []};
  const v = spec.view3d;
  const scales = v.bind.flatMap((b) => (b.scale ? ev.vec(b.scale, env) : []));
  const places = [
    ...(spec.grips ?? []).flatMap((g) => ev.vec(g.at3, env)),
    ...v.bind.flatMap((b) => (b.position ? ev.vec(b.position, env) : [])),
    ...(v.arrows ?? []).flatMap((a) => [...ev.vec(a.from, env), ...ev.vec(a.to, env)]),
    ...(v.labels ?? []).flatMap((l) => ev.vec(l.at, env)),
  ];
  // góc quay để riêng: vật quay đều thì góc lớn mãi, không phải bay xa
  return {scales, places, all: [...scales, ...places, ...v.bind.flatMap((b) => turnOf(b).map((e) => ev.num(e, env)))]};
}

/** toạ độ 2D phải nằm trong khung nhìn (hình lố mép tới 16 đơn vị thì không đáng một lượt sửa). `raws` = bản gốc cùng thứ tự, để lỗi chỉ đúng hình nào */
function outside(shapes: Shape[], [W, H]: [number, number], raws: unknown[] = []): string | null {
  for (const [i, sh] of shapes.entries()) {
    const which = raws[i] ? `: ${JSON.stringify(raws[i]).slice(0, 180)}` : '';
    const slack = sh.t === 'text' || !raws[i] ? 0 : 16;
    const pts: [number, number][] =
      sh.t === 'line' ? [[sh.x1, sh.y1], [sh.x2, sh.y2]]
      : sh.t === 'rect' ? [[sh.x, sh.y], [sh.x + sh.w, sh.y + sh.h]]
      : sh.t === 'circle' ? [[sh.cx - sh.r, sh.cy - sh.r], [sh.cx + sh.r, sh.cy + sh.r]]
      : sh.t === 'text' ? [[sh.x, sh.y]]
      : sh.t === 'poly' ? sh.pts : [];
    for (const [x, y] of pts) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return `số không hợp lệ ở hình ${sh.t}`;
      if (x < -slack || y < -slack || x > W + slack || y > H + slack) return `hình ${sh.t} ra ngoài khung ${W} × ${H} (tới ${Math.round(x)}, ${Math.round(y)})${which}`;
    }
    if (sh.t === 'rect' && (sh.w < 0 || sh.h < 0)) return `hình chữ nhật có cạnh âm${which}`;
  }
  return null;
}

/** hình nền được phép tràn mép khung */
const WIDE = new Set(['sky', 'cloud', 'hill', 'sea', 'soil', 'mountain', 'shore', 'ground', 'base']);
type Dot = [number, number];
/** các điểm của nét vẽ dùng để đo chỗ chiếm (đường cong, quầng sáng, bóng đổ không tính) */
const dots = (shapes: Shape[]): Dot[] => shapes.flatMap((s): Dot[] => (s.t === 'poly' ? s.pts : s.t === 'line' ? [[s.x1, s.y1], [s.x2, s.y2]] : s.t === 'rect' ? [[s.x, s.y], [s.x + s.w, s.y + s.h]] : s.t === 'circle' && !(s.o! < 1) ? [[s.cx - s.r, s.cy - s.r], [s.cx + s.r, s.cy + s.r]] : []));
/** hình (số đã tính) phải nằm gọn trong khung, trừ hình nền; đường cong, quầng sáng, bóng đổ tràn ra ngoài thì không sao */
function cutOff(raws: Raw[], [W, H]: [number, number], place = (q: Dot): Dot => q): string | null {
  for (const raw of raws) {
    if (raw.t === 'art' && WIDE.has(String(raw.art))) continue;
    const lost = dots(expandArt([raw])).map(place).find(([x, y]) => !(x >= -16 && y >= -16 && x <= W + 16 && y <= H + 16));
    if (lost) return `hình "${raw.art ?? raw.t}" bị cắt ở mép khung (tới ${Math.round(lost[0])}, ${Math.round(lost[1])}; khung ${W} × ${H})`;
  }
  return null;
}

/** phần khung mà hình (không kể nền) chiếm, 0–1: vật chính nhỏ xíu giữa khung trống thì học sinh cuối lớp không nhìn thấy */
export function filled(spec: UserModelSpec | UserProcessSpec): number {
  const [raws, [W, H]] = isProcess(spec)
    ? [spec.process.items.flatMap((it) => it.frames.filter((f) => f.o !== 0).map((f) => [((f.shapes ?? it.shapes ?? []) as unknown as Raw[]), f.x, f.y] as const)), spec.process.viewBox]
    : (() => {
        const ev = evaluator(spec);
        const env = ev.env(startOf(spec));
        const own = {...spec, phenomena: [], view2d: {...spec.view2d, shapes: spec.view2d.shapes.filter((s) => s.t !== 'art')}};
        return [[[[...(drawModel(own, ev, startOf(spec)) as unknown as Raw[]), ...spec.view2d.shapes.filter((s) => s.t === 'art').map((s) => artAt(s, ev, env))], 0, 0] as const], spec.view2d.viewBox] as const;
      })();
  const d = raws.flatMap(([list, x, y]) => dots(expandArt(list.filter((s) => !(s.t === 'art' && WIDE.has(String(s.art)))))).map((q): Dot => [Math.min(W, Math.max(0, q[0] + x)), Math.min(H, Math.max(0, q[1] + y))]));
  if (!d.length) return 0;
  const [w, h] = [0, 1].map((k) => Math.max(...d.map((q) => q[k])) - Math.min(...d.map((q) => q[k])));
  return (w * h) / (W * H);
}

/** hai chữ đè lên nhau trên hình 2D (bề rộng ước theo cỡ chữ) */
function textClash(shapes: Shape[]): string | null {
  const boxes = shapes.flatMap((sh) => {
    if (sh.t !== 'text' || sh.rot || !sh.s.trim()) return [];
    const size = sh.size ?? 12;
    const w = sh.s.length * size * 0.5;
    const x = sh.anchor === 'start' ? sh.x : sh.anchor === 'end' ? sh.x - w : sh.x - w / 2;
    return [{s: sh.s, x, y: sh.y - size * 0.75, w, h: size * 0.8}];
  });
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1)) if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) return `chữ "${a.s}" đè lên chữ "${b.s}"`;
  return null;
}

/** các màu viết sai, kèm tên trường để người và AI sửa đúng chỗ */
function badColors(v: unknown): string[] {
  if (Array.isArray(v)) return v.flatMap(badColors);
  if (!v || typeof v !== 'object') return [];
  return Object.entries(v).flatMap(([k, q]) => {
    const bad = ['fill', 'stroke', 'color'].includes(k) ? q != null && !/^(#[0-9A-Fa-f]{3,8}|[a-z]+)$/.test(String(q))
      : k === 'grad' && (!Array.isArray(q) || q.some((c) => !/^#[0-9A-Fa-f]{6}$/.test(String(c))));
    return bad ? [`${k}: ${JSON.stringify(q)}`] : badColors(q);
  });
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const spread = (pts: number[][]) => Math.max(...pts.map((a) => Math.max(...pts.map((b) => Math.hypot(...a.map((v, i) => v - b[i]))))));

function checkNumbers(spec: Pick<UserModelSpec, 'params' | 'vars' | 'checks'>): string[] {
  const errors: string[] = [];
  if (!spec.params.length || spec.params.length > 6) errors.push('cần 1–6 thanh trượt');
  if (spec.params.some((q) => !(q.min < q.max && q.value >= q.min && q.value <= q.max && q.step > 0))) errors.push('thang thanh trượt sai');
  const names = [...spec.params.map((q) => q.key), ...Object.keys(spec.vars)];
  // bộ đọc biểu thức coi "_" là chỉ số dưới kiểu LaTeX: tên có gạch dưới sẽ ra NaN
  const badNames = names.filter((n) => !/^[A-Za-z][A-Za-z0-9]*$/.test(n));
  if (badNames.length) errors.push(`tên tham số / biến chỉ gồm chữ và số, không gạch dưới: ${badNames.join(', ')}`);
  const taken = names.filter((n) => ['t', 'x', 'e', 'pi'].includes(n));
  if (taken.length) errors.push(`tên dành riêng, đổi tên khác: ${taken.join(', ')}`);
  return errors;
}

/** góc quay quanh x, y (trục đứng), z của một cụm, rad */
export const turnOf = (b: {rotationX?: Expr; rotationY?: Expr; rotationZ?: Expr}): [Expr, Expr, Expr] => [b.rotationX ?? '0', b.rotationY ?? '0', b.rotationZ ?? '0'];

function runChecks(spec: Pick<UserModelSpec, 'params' | 'vars' | 'checks'>, ev: Evaluator): string[] {
  return spec.checks.flatMap((c) => {
    const got = ev.num(c.expect, ev.env({...startOf(spec), ...c.set}));
    const want = ev.num(c.equals, {...startOf(spec), ...c.set});
    return Math.abs(got - want) <= Math.max(1e-6, 0.005 * Math.abs(want)) ? // người và AI ghi số đã làm tròn
      [] : [`phép thử "${c.expect}" ra ${got}, cần ${Number.isFinite(want) ? want : "một phép tính chỉ gồm số hoặc khóa thanh trượt"}${typeof c.equals === 'string' ? ` (= ${c.equals})` : ''}`];
  });
}
const startOf = (spec: Pick<UserModelSpec, 'params'>): P => Object.fromEntries(spec.params.map((q) => [q.key, q.value]));
/** mỗi thanh trượt ở đầu, giữa, cuối */
const gridOf = (spec: Pick<UserModelSpec, 'params'>): P[] => spec.params.reduce<P[]>((grid, q) => grid.flatMap((g) => [q.min, q.value, q.max].map((v) => ({...g, [q.key]: v}))), [{}]);

/** hoành độ nơi đường nhảy bậc hơn 30% khung (chia đôi mãi mà vẫn còn bước nhảy, nên đường chỉ dốc thì không tính), hoặc null */
function jumpAt(f: (x: number) => number, [x0, x1]: [number, number], [y0, y1]: [number, number]): number | null {
  const v = (x: number) => (f(x) - y0) / (y1 - y0);
  for (let i = 0; i < 200; i++) {
    let [a, b] = [x0 + ((x1 - x0) * i) / 200, x0 + ((x1 - x0) * (i + 1)) / 200];
    if (!(Math.abs(v(b) - v(a)) > 0.3)) continue;
    for (let k = 0; k < 24; k++) {
      const m = (a + b) / 2;
      if (Math.abs(v(m) - v(a)) > Math.abs(v(b) - v(m))) b = m;
      else a = m;
    }
    if (Math.abs(v(b) - v(a)) > 0.3 && [v(a), v(b)].every((q) => q > -0.1 && q < 1.1)) return a;
  }
  return null;
}

function checkCurve(spec: UserCurveSpec): string[] {
  const errors = checkNumbers(spec);
  if (errors.length) return errors;
  const made = compileModel(spec);
  if (made.family !== 'CURVE_LAB') return ['sai họ'];
  const d = made.data;
  if (d.curves.length < 1 || d.curves.length > 5) return ['cần 1–5 đường'];
  const range = (q: typeof d.xRange, p: P) => (typeof q === 'function' ? q(p) : q);
  /** tung độ theo tỉ lệ khung (0 = đáy, 1 = đỉnh) tại 41 cột */
  const cols = (c: (typeof d.curves)[number], p: P) => {
    const [x0, x1] = range(d.xRange, p);
    const [y0, y1] = range(d.yRange, p);
    return Array.from({length: 41}, (_, i) => (c.fn(x0 + ((x1 - x0) * i) / 40, p) - y0) / (y1 - y0));
  };
  errors.push(...runChecks(spec, evaluator(spec)));
  for (const p of gridOf(spec)) {
    const [x0, x1] = range(d.xRange, p);
    const [y0, y1] = range(d.yRange, p);
    if (!(x0 < x1 && y0 < y1)) return [...errors, `khoảng trục sai tại ${JSON.stringify(p)}`];
    const lost = d.curves.find((c) => cols(c, p).filter((v) => v >= -0.02 && v <= 1.02).length < 8);
    if (lost) return [...errors, `đường "${lost.label}" gần như nằm ngoài khung tại ${JSON.stringify(p)}`];
    for (const c of d.curves) {
      const x = jumpAt((q) => c.fn(q, p), [x0, x1], [y0, y1]);
      if (x !== null) return [...errors, `đường "${c.label}" nhảy dựng đứng tại x = ${x.toFixed(2)} khi ${JSON.stringify(p)}: đại lượng thật biến đổi liên tục, các đoạn ghép phải bằng nhau ở chỗ nối (tăng dần rồi mới chạm trần: dùng min(đường tăng, trần) hoặc hàm logistic)`];
    }
    const bad = d.readouts!.find((r) => /NaN|∞/.test(r.value(p)));
    if (bad) return [...errors, `số đo "${bad.label}" không hữu hạn tại ${JSON.stringify(p)}`];
  }
  const start = startOf(spec);
  for (const q of spec.params) {
    const moved = d.curves.some((c) => {
      const [a, b] = [q.min, q.max].map((v) => cols(c, {...start, [q.key]: v}));
      return a.some((v, i) => Math.abs(v - b[i]) > 0.04);
    });
    if (!moved) errors.push(`thanh ${q.key} không làm đường nào đổi thấy được`);
  }
  return errors;
}

function checkProcess(spec: UserProcessSpec): string[] {
  const errors: string[] = [];
  const {steps, items, hold, viewBox: [W, H]} = spec.process;
  if (steps.length < 3 || steps.length > 12) errors.push('cần 3–12 bước');
  if (items.length < 4 || items.length > 80) errors.push('cần 4–80 vật vẽ');
  if (steps.some((q) => !q.title.trim() || q.body.length < 40)) errors.push('mỗi bước cần tên và lời giải thích đủ ý (từ 40 kí tự)');
  if (!hold?.name || (hold.path ? hold.path.length !== steps.length : !items.some((q) => q.id === hold.item))) errors.push('hold cần tên vật, và path đủ số bước hoặc item có thật');
  if (new Set(items.map((q) => q.id)).size !== items.length) errors.push('id vật bị trùng');
  for (const it of items) {
    if (!['rect', 'circle', 'pill', 'text', 'shapes'].includes(it.kind)) errors.push(`vật ${it.id}: loại lạ "${it.kind}"`);
    if (!it.frames.length || it.frames.some((f, i) => f.at < 0 || f.at >= steps.length || (i > 0 && f.at <= it.frames[i - 1].at))) errors.push(`vật ${it.id}: frames phải tăng dần trong các bước`);
    const shapes = [it, ...it.frames].flatMap((q) => (q as ProcessItem).shapes ?? []);
    if (it.kind === 'shapes' && !shapes.length) errors.push(`vật ${it.id}: thiếu shapes`);
    const raws = shapes as unknown as Raw[];
    if (strange(raws)) errors.push(`vật ${it.id}: loại hình${strange(raws)}`);
    const wrong = raws.filter((q) => q.t === 'art').flatMap(artErrors);
    errors.push(...wrong.map((e) => `vật ${it.id}: ${e}`));
    if (!wrong.length) for (const f of it.frames) {
      const [c, n, k] = [Math.cos(((f.rot ?? 0) * Math.PI) / 180), Math.sin(((f.rot ?? 0) * Math.PI) / 180), f.scale ?? 1];
      const cut = f.o === 0 ? null : cutOff((f.shapes ?? it.shapes ?? []) as unknown as Raw[], [W, H], ([x, y]) => [f.x + k * (x * c - y * n), f.y + k * (x * n + y * c)]);
      if (cut) errors.push(`vật ${it.id}, bước ${f.at + 1}: ${cut}`);
    }
    // vòng cam để cầm hiện ở (x, y) của khung, nên hình của vật cầm phải vẽ quanh (0, 0)
    if (it.kind === 'shapes' && it.id === hold?.item && !wrong.length) {
      const d = dots(expandArt((it.shapes ?? it.frames[0]?.shapes ?? []) as unknown as Raw[]));
      // shortcut: hình chỉ có đường cong thì không đo được nên cho qua; cần chặt hơn thì cho dots đọc cả path
      const off = d.length > 0 && [0, 1].some((k) => Math.min(...d.map((q) => q[k])) > 14 || Math.max(...d.map((q) => q[k])) < -14);
      if (off) errors.push(`vật cầm ${it.id}: hình phải vẽ quanh (0, 0), còn chỗ đứng đặt ở x, y của frames`);
    }
    // rect / pill: (x, y) là góc trên trái; vật khác: tâm; vật ghép nhiều hình đã xét ở trên
    const [w, h] = it.kind === 'rect' || it.kind === 'pill' ? [it.w ?? 0, it.h ?? 0] : [0, 0];
    if (it.kind !== 'shapes' && it.frames.some((f) => f.o !== 0 && !(f.x >= 0 && f.y >= 0 && f.x + w <= W && f.y + h <= H))) errors.push(`vật ${it.id} ra ngoài khung ${W} × ${H} (rect và pill: x, y là góc trên trái)`);
  }
  if (errors.length) return errors;
  const at = (step: number) => items.map((it) => it.frames.filter((f) => f.at <= step).pop() ?? null);
  steps.forEach((q, i) => {
    if (i && same(at(i), at(i - 1))) errors.push(`bước ${i + 1} "${q.title}" không đổi gì trên hình`);
  });
  return errors;
}

/** Cổng chỉ cho quy trình mới: vật cầm không bị nền che, bước nào cũng có chữ gọi tên điều đang xảy ra. */
export function unclear(spec: UserProcessSpec): string[] {
  const {items, steps, hold} = spec.process;
  const has = (it: ProcessItem, ok: (s: Raw) => boolean) => [it, ...it.frames].some((q) => ((q.shapes ?? []) as unknown as Raw[]).some(ok));
  const back = items.map((it) => has(it, (s) => s.t === 'art' && WIDE.has(String(s.art)))).lastIndexOf(true);
  const held = items.findIndex((it) => it.id === hold?.item);
  const mute = steps.findIndex((_, i) => !items.some((it) => {
    const f = it.frames.filter((q) => q.at <= i).pop();
    return it.id !== hold?.item && f && f.o !== 0 && (f.label ?? it.label ?? ((f.shapes ?? it.shapes ?? []) as unknown as Raw[]).some((s) => s.t === 'text'));
  }));
  return [
    ...(held >= 0 && held < back ? [`vật cầm ${hold!.item} bị nền "${items[back].id}" che: đưa nó xuống sau mọi vật nền trong items`] : []),
    ...(mute >= 0 ? [`bước ${mute + 1} "${steps[mute].title}" không có chữ nào trên hình: thêm nhãn ngắn (kind text hoặc pill) gọi tên hiện tượng, đặt cạnh chỗ nó xảy ra`] : []),
  ];
}

/** Mô hình có tên và câu mẫu này đã trình bày đúng thứ được hỏi chưa (khác với bộ định tuyến ghép tạm một mô hình gần nghĩa). */
export function covers(query: string, title: string, examples: string[] = []): boolean {
  const words = (s: string) => ` ${fold(s).replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const q = words(query);
  return words(title).includes(q) || examples.some((e) => words(e) === q);
}

/** Cổng kiểm máy. Danh sách rỗng = đạt; máy chỉ kiểm được tính nhất quán, người duyệt vẫn phải xem. */
export function checkModel(spec: AnyUserModel): string[] {
  const errors: string[] = [];
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(spec.id)) errors.push('id không hợp lệ');
  if (!spec.predict.trim()) errors.push('thiếu câu dự đoán');
  if (!spec.keywords.length || spec.keywords.some((k) => !/^[a-z0-9 ]{3,40}$/.test(k) || k !== fold(k))) errors.push('từ khóa phải là chữ thường không dấu');
  // màu chỉ là mã hex hoặc tên: chặn url(...) tải từ ngoài
  const colors = badColors(spec);
  if (colors.length) errors.push(`màu không hợp lệ (cần #RRGGBB): ${colors.slice(0, 5).join('; ')}`);
  if (errors.length) return errors;
  try {
    errors.push(...(isCurve(spec) ? checkCurve(spec) : isProcess(spec) ? checkProcess(spec) : checkScene(spec)));
  } catch (e) {
    errors.push(`biểu thức lỗi: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (errors.length) return errors;
  for (const text of spec.examples) {
    if (!compileModel(spec).keywords.test(fold(text))) errors.push(`câu mẫu "${text}" không khớp từ khóa`);
    const other = matchPresetId(text);
    if (other && other !== presetIdOf(spec) && covers(text, PRESETS[other].title, PRESETS[other].examples)) errors.push(`câu mẫu "${text}" đã thuộc mô phỏng ${other}`);
  }
  return errors;
}

function checkScene(spec: UserModelSpec): string[] {
  const errors = checkNumbers(spec);
  if (strange(spec.view2d.shapes)) errors.push(`loại hình 2D${strange(spec.view2d.shapes)}`);
  const arts = spec.view2d.shapes.filter((s) => s.t === 'art');
  errors.push(...arts.flatMap(artErrors));
  const own = {...spec, view2d: {...spec.view2d, shapes: spec.view2d.shapes.filter((s) => s.t !== 'art')}};
  const nodes = new Set(spec.build.assemblies.map((a) => a.name));
  const in3d = !spec.only2d;
  if (in3d) for (const x of [...spec.view3d.bind, ...spec.parts, ...spec.phenomena]) if (x.node && !nodes.has(x.node)) errors.push(`không có nút 3D "${x.node}"`);
  const grips = spec.grips ?? [];
  for (const g of grips) if (!spec.params.some((q) => q.key === g.key)) errors.push(`vật cầm "${g.name}": không có thanh trượt "${g.key}"`);
  if (spec.time && !(spec.time.max > 0 && spec.time.max <= 120)) errors.push('time.max phải từ 0 đến 120 giây');
  if (errors.length) return errors;
  const ev = evaluator(spec);
  const start = startOf(spec);
  errors.push(...runChecks(spec, ev));
  // lúc nhìn: đứng yên thì chỉ t = 0; có thời gian thì rải trong một vòng, cảnh lặp thì cả các vòng sau (biểu thức không tuần hoàn sẽ trôi khỏi khung)
  const times = spec.time ? [0, 0.13, 0.37, 0.5, 0.77, 1, ...(spec.time.loop ? [2.3, 9.6] : [])].map((k) => k * spec.time!.max) : [0];
  const grid = gridOf(spec);
  scan: for (const p of grid)
    for (const t of times) {
      const env = ev.env(p, t);
      const bad = Object.entries(env).find(([, v]) => !Number.isFinite(v));
      const three = values3d(spec, ev, p, t);
      const held = grips.map((g): Shape => ({t: 'circle', cx: ev.num(g.at[0], env), cy: ev.num(g.at[1], env), r: 0}));
      const why = bad ? `"${bad[0]}" không hữu hạn` : outside([...drawModel(own, ev, p, t), ...held], spec.view2d.viewBox, own.view2d.shapes) ?? cutOff(arts.map((a) => artAt(a, ev, env)), spec.view2d.viewBox) ?? (three.all.some((v) => !Number.isFinite(v)) ? 'cảnh 3D có số không hợp lệ' : three.scales.some((v) => v <= 0) ? 'cảnh 3D co về 0 (scale phải luôn > 0; muốn ẩn thì dùng 0.001)' : three.places.some((v) => Math.abs(v) > 40) ? 'cảnh 3D có position, at3 hoặc mũi tên ra quá 40 đơn vị' : null);
      if (spec.readouts.some((r) => !Number.isFinite(ev.num(r.expr, env)))) errors.push(`số đo không hữu hạn tại ${JSON.stringify(p)}`);
      if (why) errors.push(`${why} tại ${JSON.stringify(spec.time ? {...p, t} : p)}`);
      if (why || errors.length > 8) break scan;
    }
  // chữ trong cảnh 3D (nhãn, mũi tên có chữ) không được chồng nhau ở giá trị ban đầu
  const env0 = ev.env(start);
  const texts = !in3d ? [] : [...(spec.view3d.labels ?? []).map((l) => ev.vec(l.at, env0)), ...(spec.view3d.arrows ?? []).filter((a) => a.label).map((a) => ev.vec(a.from, env0))];
  if (texts.some((a, i) => texts.slice(i + 1).some((b) => Math.abs(a[0] - b[0]) < 1.3 && Math.abs(a[1] - b[1]) < 0.5))) errors.push('chữ trong cảnh 3D chồng nhau (cách nhau ít nhất 1.4 theo x hoặc 0.6 theo y)');
  const pic2 = (p: P) => times.map((t) => drawModel(spec, ev, p, t));
  const pic3 = (p: P) => times.map((t) => [values3d(spec, ev, p, t).all, labels3d(spec, ev, p, t)]);
  for (const q of spec.params) {
    const [lo, hi] = [q.min, q.max].map((v) => ({...start, [q.key]: v}));
    if (same(pic2(lo), pic2(hi))) errors.push(`thanh ${q.key} không đổi gì ở hình 2D`);
    if (in3d && same(pic3(lo), pic3(hi))) errors.push(`thanh ${q.key} không đổi gì ở cảnh 3D: dùng ${q.key} trong bind của một nút hoặc trong chữ của nhãn, mũi tên 3D (vd. nhịp nhanh chậm theo ${q.key}), hoặc bỏ thanh này`);
    for (const p of [lo, hi]) {
      const clash = textClash(drawModel(spec, ev, p));
      // cùng hai dòng chữ đó, chỉ khác số đo: báo một lần
      const kind = clash?.replace(/[\d,.]+/g, '');
      if (clash && spec.phenomena.some((f) => clash.includes(f.text))) {
        const m = 'hình 2D: có chữ nằm trong 40 đơn vị trên cùng, đè lên dòng hiện tượng tự hiện ở đó: bỏ chữ ấy (tên mô hình đã có sẵn ở khung) hoặc dời xuống dưới';
        if (!errors.includes(m)) errors.push(m);
      } else if (clash && !errors.some((m) => m.replace(/[\d,.]+/g, '').includes(kind!))) errors.push(`hình 2D: ${clash} khi ${q.key} = ${p[q.key]}`);
    }
  }
  if (spec.time) {
    if (pic2(start).every((d, _i, all) => same(d, all[0]))) errors.push('có time nhưng hình 2D đứng yên: dùng biến t trong biểu thức');
    if (in3d && times.every((t) => same(values3d(spec, ev, start, t).all, values3d(spec, ev, start, 0).all))) errors.push('có time nhưng cảnh 3D đứng yên: dùng biến t trong bind');
  }
  const raw = [...drawModel(spec, ev, start).flatMap((s) => (s.t === 'text' ? [s.s] : [])), ...(in3d ? labels3d(spec, ev, start) : [])].find((s) => /[{}]/.test(s));
  if (raw) errors.push(`chữ "${raw}" còn nguyên ngoặc nhọn: trong {…} chỉ đặt tên biến hoặc biểu thức tính được`);
  for (const g of grips) {
    const q = spec.params.find((k) => k.key === g.key)!;
    const envs = Array.from({length: 9}, (_, i) => ev.env({...start, [q.key]: q.min + ((q.max - q.min) * i) / 8}));
    if (spread(envs.map((env) => g.at.map((v) => ev.num(v, env)))) < 40) errors.push(`vật cầm "${g.name}" gần như đứng yên trên hình 2D khi đổi ${g.key} (cần đi ít nhất 40 đơn vị)`);
    if (in3d && spread(envs.map((env) => ev.vec(g.at3, env))) < 0.4) errors.push(`vật cầm "${g.name}" gần như đứng yên trong cảnh 3D khi đổi ${g.key} (cần đi ít nhất 0.4)`);
  }
  for (const f of spec.phenomena) {
    const seen = grid.flatMap((p) => times.map((t) => ev.num(f.when, ev.env(p, t)) > 0));
    if (seen.every((v) => v === seen[0])) errors.push(`hiện tượng "${f.text}" ${seen[0] ? 'lúc nào cũng xảy ra' : 'không bao giờ xảy ra'}`);
  }
  return errors;
}

function labels3d(spec: UserModelSpec, ev: Evaluator, p: P, t = 0): string[] {
  const env = ev.env(p, t);
  return [...(spec.view3d.arrows ?? []).map((a) => ev.text(a.label ?? '', env)), ...(spec.view3d.labels ?? []).map((l) => ev.text(l.text, env))];
}

/** Tư thế 3D ở giá trị ban đầu, cho Blender chụp ảnh đúng như lúc mở mô hình. */
export function startPose(spec: UserModelSpec) {
  const ev = evaluator(spec);
  const env = ev.env(startOf(spec));
  return {
    nodes: Object.fromEntries(spec.view3d.bind.map((b) => [b.node, {
      position: b.position && ev.vec(b.position, env),
      scale: b.scale && ev.vec(b.scale, env),
      rotation: turnOf(b).map((e) => ev.num(e, env)),
    }])),
    grips: (spec.grips ?? []).map((g) => ev.vec(g.at3, env)),
  };
}

export const presetIdOf = (spec: Pick<AnyUserModel, 'id'>): string => `USER_${spec.id.replace(/-/g, '_').toUpperCase()}`;
