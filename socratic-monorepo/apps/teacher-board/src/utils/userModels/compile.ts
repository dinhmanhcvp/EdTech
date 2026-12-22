/** Biên dịch UserModelSpec thành PresetSpec (họ SCENE_LAB) và các cổng kiểm máy chạy trước khi người duyệt xem. */
import {compileNode, parseExpr, type EvalFn} from '../mathExpr';
import {fold, matchPresetId} from '../presets';
import type {PresetSpec} from '../presets';
import type {P, Shape} from '../presets/types';
import type {Expr, UserModelSpec, V3} from './types';

const NUMERIC = new Set(['x', 'y', 'w', 'h', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'o', 'rx', 'sw', 'size', 'rot']);
const SHAPE_TYPES = new Set(['line', 'circle', 'rect', 'poly', 'path', 'text']);
const fmt = (v: number) => v.toLocaleString('vi-VN', {maximumFractionDigits: 2});

export interface Evaluator {
  /** tham số + mọi biến tính toán */
  env(p: P): P;
  num(e: Expr, env: P): number;
  vec(v: V3, env: P): [number, number, number];
  /** thay `{tên}` trong chữ bằng giá trị */
  text(s: string, env: P): string;
}

export function evaluator(spec: UserModelSpec): Evaluator {
  const names = [...spec.params.map((q) => q.key), ...Object.keys(spec.vars)].sort((a, b) => b.length - a.length);
  const cache = new Map<string, EvalFn>();
  const num = (e: Expr, env: P): number => {
    if (typeof e === 'number') return e;
    let fn = cache.get(e);
    if (!fn) cache.set(e, (fn = compileNode(parseExpr(e, names))));
    return fn(env);
  };
  return {
    num,
    env: (p) => {
      const env: P = {...p};
      for (const [k, src] of Object.entries(spec.vars)) env[k] = num(src, env);
      return env;
    },
    vec: (v, env) => [num(v[0], env), num(v[1], env), num(v[2], env)],
    text: (s, env) => s.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (m, k) => (k in env ? fmt(env[k]) : m)),
  };
}

export function drawModel(spec: UserModelSpec, ev: Evaluator, p: P): Shape[] {
  const env = ev.env(p);
  const shapes = spec.view2d.shapes.map((raw) => {
    const out: Record<string, unknown> = {...raw};
    for (const [k, v] of Object.entries(raw)) if (NUMERIC.has(k) && typeof v === 'string') out[k] = ev.num(v, env);
    if (raw.t === 'text') out.s = ev.text(String(raw.s), env);
    if (raw.t === 'poly') out.pts = (raw.pts as [Expr, Expr][]).map(([x, y]) => [ev.num(x, env), ev.num(y, env)]);
    return out as unknown as Shape;
  });
  const seen = spec.phenomena.filter((f) => ev.num(f.when, env) > 0);
  return [...shapes, ...seen.map((f, i): Shape => ({t: 'text', x: spec.view2d.viewBox[0] / 2, y: 18 + i * 17, s: f.text, size: 12, fill: '#A8481C', bold: true}))];
}

export function compileModel(spec: UserModelSpec): PresetSpec {
  const ev = evaluator(spec);
  const escaped = spec.keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return {
    family: 'SCENE_LAB',
    engine: spec.engine,
    title: spec.title,
    question: spec.predict,
    keywords: new RegExp(`\\b(?:${escaped.join('|')})\\b`),
    examples: spec.examples,
    data: {
      viewBox: spec.view2d.viewBox,
      sliders: spec.params,
      see: spec.see,
      note: spec.note,
      draw: (p) => drawModel(spec, ev, p),
      readouts: spec.readouts.map((r) => ({label: r.label, value: (p: P) => `${fmt(ev.num(r.expr, ev.env(p)))}${r.unit ? ` ${r.unit}` : ''}`})),
      view3d: spec,
    },
  };
}

/** mọi con số mà cảnh 3D nhận (để kiểm hữu hạn và kiểm thanh trượt có tác dụng) */
function values3d(spec: UserModelSpec, ev: Evaluator, p: P): {scales: number[]; all: number[]} {
  const env = ev.env(p);
  const v = spec.view3d;
  const scales = v.bind.flatMap((b) => (b.scale ? ev.vec(b.scale, env) : []));
  const all = [
    ...scales,
    ...v.bind.flatMap((b) => [...(b.position ? ev.vec(b.position, env) : []), ...(b.rotationZ !== undefined ? [ev.num(b.rotationZ, env)] : [])]),
    ...(v.arrows ?? []).flatMap((a) => [...ev.vec(a.from, env), ...ev.vec(a.to, env)]),
    ...(v.labels ?? []).flatMap((l) => ev.vec(l.at, env)),
  ];
  return {scales, all};
}

/** toạ độ 2D phải nằm trong khung nhìn */
function outside(shapes: Shape[], [W, H]: [number, number]): string | null {
  for (const sh of shapes) {
    const pts: [number, number][] =
      sh.t === 'line' ? [[sh.x1, sh.y1], [sh.x2, sh.y2]]
      : sh.t === 'rect' ? [[sh.x, sh.y], [sh.x + sh.w, sh.y + sh.h]]
      : sh.t === 'circle' ? [[sh.cx - sh.r, sh.cy - sh.r], [sh.cx + sh.r, sh.cy + sh.r]]
      : sh.t === 'text' ? [[sh.x, sh.y]]
      : sh.t === 'poly' ? sh.pts : [];
    for (const [x, y] of pts) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return `số không hợp lệ ở hình ${sh.t}`;
      if (x < 0 || y < 0 || x > W || y > H) return `hình ${sh.t} ra ngoài khung (${Math.round(x)}, ${Math.round(y)})`;
    }
    if (sh.t === 'rect' && (sh.w < 0 || sh.h < 0)) return 'hình chữ nhật có cạnh âm';
  }
  return null;
}

/** Cổng kiểm máy. Danh sách rỗng = đạt; máy chỉ kiểm được tính nhất quán, người duyệt vẫn phải xem. */
export function checkModel(spec: UserModelSpec): string[] {
  const errors: string[] = [];
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(spec.id)) errors.push('id không hợp lệ');
  if (!spec.predict.trim()) errors.push('thiếu câu dự đoán');
  if (!spec.keywords.length || spec.keywords.some((k) => !/^[a-z0-9 ]{3,40}$/.test(k) || k !== fold(k))) errors.push('từ khóa phải là chữ thường không dấu');
  if (spec.params.some((q) => !(q.min < q.max && q.value >= q.min && q.value <= q.max && q.step > 0))) errors.push('thang thanh trượt sai');
  if (spec.view2d.shapes.some((s) => !SHAPE_TYPES.has(String(s.t)))) errors.push('loại hình 2D lạ');
  // màu chỉ là mã hex hoặc tên: chặn url(...) tải từ ngoài
  const colors = [...spec.view2d.shapes.flatMap((s) => [s.fill, s.stroke]), ...(spec.view3d.arrows ?? []).map((a) => a.color)];
  if (colors.some((c) => c !== undefined && !/^(#[0-9A-Fa-f]{3,8}|[a-z]+)$/.test(String(c)))) errors.push('màu không hợp lệ');
  const nodes = new Set(spec.build.assemblies.map((a) => a.name));
  for (const x of [...spec.view3d.bind, ...spec.parts, ...spec.phenomena]) if (x.node && !nodes.has(x.node)) errors.push(`không có nút 3D "${x.node}"`);
  // bộ đọc biểu thức coi "_" là chỉ số dưới kiểu LaTeX: tên có gạch dưới sẽ ra NaN
  const badNames = [...spec.params.map((q) => q.key), ...Object.keys(spec.vars)].filter((n) => !/^[A-Za-z][A-Za-z0-9]*$/.test(n));
  if (badNames.length) errors.push(`tên tham số / biến chỉ gồm chữ và số, không gạch dưới: ${badNames.join(', ')}`);
  if (errors.length) return errors;
  try {
    const ev = evaluator(spec);
    const start: P = Object.fromEntries(spec.params.map((q) => [q.key, q.value]));
    for (const c of spec.checks) {
      const got = ev.num(c.expect, ev.env({...start, ...c.set}));
      if (!(Math.abs(got - c.equals) <= 1e-6 * Math.max(1, Math.abs(c.equals)))) errors.push(`phép thử "${c.expect}" ra ${got}, cần ${c.equals}`);
    }
    // quét lưới: mỗi thanh trượt ở đầu, giữa, cuối
    let grid: P[] = [{}];
    for (const q of spec.params) grid = grid.flatMap((g) => [q.min, q.value, q.max].map((v) => ({...g, [q.key]: v})));
    for (const p of grid) {
      const env = ev.env(p);
      const bad = Object.entries(env).find(([, v]) => !Number.isFinite(v));
      const three = values3d(spec, ev, p);
      const why = bad ? `"${bad[0]}" không hữu hạn` : outside(drawModel(spec, ev, p), spec.view2d.viewBox) ?? (three.all.some((v) => !Number.isFinite(v)) ? 'cảnh 3D có số không hợp lệ' : three.scales.some((v) => v <= 0) ? 'cảnh 3D co về 0' : null);
      spec.readouts.forEach((r) => ev.num(r.expr, env));
      if (why) {
        errors.push(`${why} tại ${JSON.stringify(p)}`);
        break;
      }
    }
    // chữ trong cảnh 3D (nhãn, mũi tên có chữ) không được chồng nhau ở giá trị ban đầu
    const env0 = ev.env(start);
    const texts = [...(spec.view3d.labels ?? []).map((l) => ev.vec(l.at, env0)), ...(spec.view3d.arrows ?? []).filter((a) => a.label).map((a) => ev.vec(a.from, env0))];
    if (texts.some((a, i) => texts.slice(i + 1).some((b) => Math.abs(a[0] - b[0]) < 1.3 && Math.abs(a[1] - b[1]) < 0.5))) errors.push('chữ trong cảnh 3D chồng nhau (cách nhau ít nhất 1.4 theo x hoặc 0.6 theo y)');
    for (const q of spec.params) {
      const at = (v: number) => ({...start, [q.key]: v});
      if (JSON.stringify(drawModel(spec, ev, at(q.min))) === JSON.stringify(drawModel(spec, ev, at(q.max)))) errors.push(`thanh ${q.key} không đổi gì ở hình 2D`);
      if (JSON.stringify([values3d(spec, ev, at(q.min)).all, labels3d(spec, ev, at(q.min))]) === JSON.stringify([values3d(spec, ev, at(q.max)).all, labels3d(spec, ev, at(q.max))])) errors.push(`thanh ${q.key} không đổi gì ở cảnh 3D`);
    }
    for (const f of spec.phenomena) {
      const on = grid.filter((p) => ev.num(f.when, ev.env(p)) > 0).length;
      if (!on || on === grid.length) errors.push(`hiện tượng "${f.text}" ${on ? 'lúc nào cũng xảy ra' : 'không bao giờ xảy ra'}`);
    }
  } catch (e) {
    errors.push(`biểu thức lỗi: ${e instanceof Error ? e.message : String(e)}`);
  }
  for (const text of spec.examples) {
    if (!compileModel(spec).keywords.test(fold(text))) errors.push(`câu mẫu "${text}" không khớp từ khóa`);
    const other = matchPresetId(text);
    if (other && other !== presetIdOf(spec)) errors.push(`câu mẫu "${text}" đã thuộc mô phỏng ${other}`);
  }
  return errors;
}

function labels3d(spec: UserModelSpec, ev: Evaluator, p: P): string[] {
  const env = ev.env(p);
  return [...(spec.view3d.arrows ?? []).map((a) => ev.text(a.label ?? '', env)), ...(spec.view3d.labels ?? []).map((l) => ev.text(l.text, env))];
}

export const presetIdOf = (spec: UserModelSpec): string => `USER_${spec.id.replace(/-/g, '_').toUpperCase()}`;
