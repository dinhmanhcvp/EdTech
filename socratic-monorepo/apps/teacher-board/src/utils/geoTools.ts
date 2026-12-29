/**
 * Dụng cụ vẽ thêm trên hình dựng từ đề (kiểu các nền tảng vẽ hình): đoạn nối, trung điểm, điểm trên cạnh,
 * chân đường vuông góc, thiết diện, và "thêm yêu cầu" bằng lời. Mọi hàm trả CẢNH MỚI (không sửa cảnh cũ) để hoàn tác được.
 * Điểm/đường mới gắn vào `part` đang hiển thị nên bật/tắt từng phần của đề vẫn đúng.
 */
import {add, cross, dot, len, mul, norm, sub, type V3} from './solids';
import {inferCons, solveDragNatural, type Cons, type P2} from './geoConstraints';
import {appendPart, buildScene, lineIntersect, makeProjector, modelFromScene, partShown, renderScene, sceneFromModel, type GeoDef, type GeoScene} from './geometryProblem';
import {clampLabelOffset} from './geoLabels';
import type {ShapeMeta} from './lassoGeometry';
import {snapPlane, snapRegularPolygon, snapTrapezoid, type PlaneConstraintKind} from './planeConstraints';
import {detectCircleSketch, detectPlaneShapeFromStrokes, fitCircle, frameStrokes, type SketchRound, type SketchStrokeLike} from './sketchSolid';

const NAMES = 'MNPQRTUVWXYZHKIJEFGL'.split('');

const clone = (sc: GeoScene): GeoScene => JSON.parse(JSON.stringify(sc));
const key2 = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Tên điểm tiếp theo chưa dùng (M, N, P, Q, …, rồi M1, N1…). */
export function nextName(sc: GeoScene): string {
  const used = new Set(Object.keys(sc.pts));
  for (const n of NAMES) if (!used.has(n)) return n;
  for (let i = 1; i < 100; i++) for (const n of NAMES) if (!used.has(`${n}${i}`)) return `${n}${i}`;
  return 'Z9';
}

const addPoint = (sc: GeoScene, name: string, p: V3, part: number) => {
  sc.pts[name] = p;
  sc.order.push(name);
  sc.marks.push(name);
  sc.ptPart[name] = part;
};

export function addSegment(sc: GeoScene, a: string, b: string, part: number): GeoScene {
  if (a === b || !sc.pts[a] || !sc.pts[b]) return sc;
  const k = key2(a, b);
  if (sc.edges.some(([p, q]) => key2(p, q) === k) || sc.aux.some(([p, q]) => key2(p, q) === k)) return sc;
  const n = clone(sc);
  n.aux.push([a, b, part]);
  return n;
}

export function addPointOnSegment(sc: GeoScene, a: string, b: string, t: number, part: number, name?: string, fix?: true): {scene: GeoScene; name: string} {
  const n = clone(sc);
  const nm = name ?? nextName(n);
  const tt = Math.min(0.95, Math.max(0.05, t));
  addPoint(n, nm, add(n.pts[a], mul(sub(n.pts[b], n.pts[a]), tt)) as V3, part);
  n.defs = {...(n.defs ?? {}), [nm]: fix ? {k: 'seg', a, b, t: tt, fix} : {k: 'seg', a, b, t: tt}};
  return {scene: n, name: nm};
}

export const addMidpoint = (sc: GeoScene, a: string, b: string, part: number) => addPointOnSegment(sc, a, b, 0.5, part, undefined, true);

/** Chân đường vuông góc hạ từ `p` xuống đường thẳng ab, kèm đoạn nối. */
export function addFoot(sc: GeoScene, p: string, a: string, b: string, part: number): {scene: GeoScene; name: string} {
  const n = clone(sc);
  const nm = nextName(n);
  const P = n.pts[p];
  const A = n.pts[a];
  const d = sub(n.pts[b], A);
  const t = dot(sub(P, A), d) / dot(d, d);
  addPoint(n, nm, add(A, mul(d, t)) as V3, part);
  n.aux.push([p, nm, part]);
  n.defs = {...(n.defs ?? {}), [nm]: {k: 'foot', p, a, b}};
  return {scene: n, name: nm};
}

/** Thiết diện qua ba điểm: dùng lại bộ phân tích đề ("thiết diện (MNP)"). */
export function addSection(sc: GeoScene, names: string[], part: number): GeoScene {
  const m = modelFromScene(sc);
  m.cur = part;
  // dùng appendPart rồi gộp về phần hiện tại: đơn giản và nhất quán với câu chữ
  const next = appendPart(sc, `thiết diện của hình cắt bởi mặt phẳng (${names.join('')})`, '·');
  const fixed = clone(next);
  fixed.parts = sc.parts;
  const shift = (x: number) => (x > sc.parts.length - 1 ? part : x);
  for (const k of Object.keys(fixed.ptPart)) fixed.ptPart[k] = shift(fixed.ptPart[k]);
  fixed.aux = fixed.aux.map(([a, b, p]) => [a, b, shift(p)]);
  fixed.polys = fixed.polys.map((p) => ({...p, part: shift(p.part)}));
  fixed.sections = (fixed.sections ?? []).map((x) => ({...x, part: shift(x.part)}));
  void m;
  return fixed;
}

/** Thêm yêu cầu bằng lời thành MỘT PHẦN MỚI của đề. */
export const addRequirement = (sc: GeoScene, text: string) => appendPart(sc, text);

/** Tên đỉnh theo chỉ số hiển thị (phục vụ chọn điểm bằng chạm). */
export function visibleNames(sc: GeoScene, upTo: number): string[] {
  return sc.order.filter((n) => partShown(sc, sc.ptPart[n] ?? 0, upTo) && !sc.hiddenPts?.includes(n));
}

// ------------------------------------------------------------------ bật/tắt từng phần của đề (a, b, c, d…)
/** Phần i có nét vẽ riêng (điểm, đường, thiết diện, đường tròn, điểm trùng)? Phần chỉ là lời đề (không vẽ gì) thì không có nút. */
export function partHasContent(sc: GeoScene, i: number): boolean {
  return (
    Object.entries(sc.ptPart).some(([n, p]) => p === i && sc.order.includes(n)) ||
    sc.aux.some((a) => a[2] === i) ||
    sc.polys.some((p) => p.part === i) ||
    (sc.sections ?? []).some((x) => x.part === i) ||
    Object.values(sc.mergedPart).some((p) => p === i) ||
    (sc.circles ?? []).some((c) => c.part === i)
  );
}

/** Các phần khác mà phần i dùng điểm của chúng (VD thiết diện (MOD) cần M của phần a và O của phần b). */
export function partDeps(sc: GeoScene, i: number): number[] {
  const used = new Set<string>();
  sc.aux.forEach(([a, b, p]) => {
    if (p === i) {
      used.add(a);
      used.add(b);
    }
  });
  sc.polys.forEach((poly) => {
    if (poly.part === i) poly.names.forEach((n) => used.add(n));
  });
  (sc.sections ?? []).forEach((x) => {
    if (x.part === i) x.plane.forEach((n) => used.add(n));
  });
  Object.entries(sc.merged).forEach(([orig, aliases]) => {
    if (aliases.some((al) => sc.mergedPart[al] === i)) used.add(orig);
  });
  // điểm được nhắc trong lời của phần (VD "mặt phẳng (MOD)" cần M ở phần a và O ở phần b dù thiết diện chỉ có các đỉnh gốc)
  for (const tok of sc.parts[i]?.text.match(/(?<![\p{L}'])(?:[A-Z]'?){1,6}(?![\p{L}'])/gu) ?? []) {
    for (const n of tok.match(/[A-Z]'?/g) ?? []) if (sc.pts[n] !== undefined) used.add(n);
  }
  const deps = new Set<number>();
  used.forEach((n) => {
    const p = sc.ptPart[n] ?? 0;
    if (p !== 0 && p !== i) deps.add(p);
  });
  return [...deps];
}

const closureDeps = (sc: GeoScene, i: number, seen = new Set<number>()): Set<number> => {
  for (const d of partDeps(sc, i)) if (!seen.has(d)) closureDeps(sc, d, seen.add(d));
  return seen;
};

export interface PartChip {
  index: number;
  label: string;
  text: string;
  shown: boolean;
}

/** Các nút a, b, c… của hình (bỏ phần 0 và các phần không vẽ gì). */
export function partChips(sc: GeoScene): PartChip[] {
  const hidden = new Set(sc.hiddenParts ?? []);
  return sc.parts
    .map((p, i) => ({index: i, label: p.label, text: p.text, shown: !hidden.has(i)}))
    .filter((c) => c.index > 0 && partHasContent(sc, c.index));
}

/** Bật phần i (kéo theo các phần nó cần) hoặc tắt (kéo theo các phần cần nó). Các nét khác giữ nguyên, không vẽ lại hình. */
export function setPartShown(sc: GeoScene, i: number, show: boolean): GeoScene {
  const hidden = new Set(sc.hiddenParts ?? []);
  if (show) {
    hidden.delete(i);
    closureDeps(sc, i).forEach((d) => hidden.delete(d));
  } else {
    hidden.add(i);
    sc.parts.forEach((_, k) => {
      if (k !== i && k > 0 && closureDeps(sc, k).has(i)) hidden.add(k);
    });
  }
  return {...sc, hiddenParts: [...hidden].sort((a, b) => a - b)};
}

export const togglePart = (sc: GeoScene, i: number) => setPartShown(sc, i, (sc.hiddenParts ?? []).includes(i));

/**
 * Bấm nút phần i = "vẽ hình tới phần đó": hiện mọi phần từ đầu đến i (các phần sau ẩn đi).
 * Bấm lại đúng phần đang là phần cuối đang hiện thì lùi một phần (ẩn nó). Giữ Shift khi bấm để bật/tắt riêng từng phần (xem `togglePart`).
 */
export function selectPartUpTo(sc: GeoScene, i: number): GeoScene {
  const chips = partChips(sc);
  const shown = chips.filter((c) => c.shown);
  if (shown.length > 0 && shown[shown.length - 1].index === i) {
    const before = chips.filter((c) => c.index < i);
    return {...sc, hiddenParts: sc.parts.map((_, k) => k).filter((k) => k > (before.length ? before[before.length - 1].index : 0))};
  }
  return {...sc, hiddenParts: sc.parts.map((_, k) => k).filter((k) => k > i)};
}

/** Đặt chữ tên đỉnh lệch `off` so với đỉnh (null = về chỗ mặc định). Bị chặn trong bán kính MAX_LABEL_DRIFT. */
export function setLabelOffset(sc: GeoScene, name: string, off: {x: number; y: number} | null): GeoScene {
  const rest = Object.fromEntries(Object.entries(sc.labelOff ?? {}).filter(([k]) => k !== name));
  const next = off ? {...rest, [name]: clampLabelOffset(off)} : rest;
  return {...sc, labelOff: Object.keys(next).length ? next : undefined};
}

/** Chỉ hiện các phần 0..k (kiểu cũ: vẽ đến hết phần k). */
export const showUpTo = (sc: GeoScene, k: number): GeoScene => ({...sc, hiddenParts: sc.parts.map((_, i) => i).filter((i) => i > k)});

// ------------------------------------------------------------------ bố trí hình trên bảng
export interface GeoLayout {
  sketch: NonNullable<ShapeMeta['sketch']>;
  ax: number;
  ay: number;
  w: number;
  h: number;
}

const PAD = 30;

/** Dời kí hiệu trên hình (góc vuông, vạch, cung) theo cùng độ dời với các đỉnh. */
const shiftDecor = (d: NonNullable<ReturnType<typeof renderScene>['decor']>, dx: number, dy: number) => ({
  rights: d.rights.map((r) => ({...r, at: {x: r.at.x + dx, y: r.at.y + dy}})),
  ticks: d.ticks.map((t) => ({...t, at: {x: t.at.x + dx, y: t.at.y + dy}})),
  arcs: d.arcs.map((a) => ({...a, at: {x: a.at.x + dx, y: a.at.y + dy}})),
  ...(d.lens ? {lens: d.lens.map((l) => ({...l, at: {x: l.at.x + dx, y: l.at.y + dy}, ...(l.span ? {span: l.span.map((p) => ({x: p.x + dx, y: p.y + dy})) as typeof l.span} : {}), ...(l.line ? {line: l.line.map((p) => ({x: p.x + dx, y: p.y + dy})) as typeof l.line} : {})}))} : {}),
});

/**
 * Chiếu cảnh đến phần `upTo` và đặt lên bảng với góc gốc của hình gốc tại `origin` (tọa độ bảng).
 * Vị trí tuyệt đối của mọi điểm KHÔNG đổi khi thêm/bớt phần; chỉ khung bao (neo, w, h) co giãn.
 */
export function layoutGeo(sc: GeoScene, upTo: number, origin: {x: number; y: number}, keep?: {x: number; y: number; w: number; h: number}): GeoLayout {
  const fig = renderScene(sc, upTo);
  const curvePts = fig.curves.flatMap((c) => c.pts);
  const xs = [...fig.verts, ...curvePts].map((v) => origin.x + v.x);
  const ys = [...fig.verts, ...curvePts].map((v) => origin.y + v.y);
  // `keep`: khung cũ chỉ được nới ra, không co lại (đang kéo xoay: thanh tên hình, nút phần, chú thích đứng yên thay vì nhảy theo từng khung hình)
  const ax = Math.min(Math.min(...xs) - PAD, keep ? keep.x : Infinity);
  const ay = Math.min(Math.min(...ys) - PAD, keep ? keep.y : Infinity);
  const w = Math.max(Math.max(...xs) + PAD, keep ? keep.x + keep.w : -Infinity) - ax;
  const h = Math.max(Math.max(...ys) + PAD, keep ? keep.y + keep.h : -Infinity) - ay;
  const names = visibleNames(sc, upTo);
  return {
    ax,
    ay,
    w,
    h,
    sketch: {
      verts: fig.verts.map((v) => ({x: origin.x + v.x - ax, y: origin.y + v.y - ay})),
      edges: fig.edges,
      labels: fig.labels,
      names: sc.net && sc.net > 0 ? [] : names,
      marks: fig.marks,
      polys: fig.polys,
      faces: fig.faces,
      curves: fig.curves.map((c) => ({label: c.label, dashed: c.dashed, own: c.own, pts: c.pts.map((p) => ({x: origin.x + p.x - ax, y: origin.y + p.y - ay}))})),
      ...(fig.decor ? {decor: shiftDecor(fig.decor, origin.x - ax, origin.y - ay)} : {}),
      fixed: true,
    },
  };
}

/** Cảnh `b` có thêm điểm/đường/thiết diện/đường tròn/trùng so với `a` không (để biết yêu cầu bằng lời có được hiểu). */
export const sceneGrew = (a: GeoScene, b: GeoScene) => {
  const n = (s: GeoScene) => s.order.length + s.aux.length + s.polys.length + Object.keys(s.merged).length + (s.circles?.length ?? 0) + (s.sections?.length ?? 0);
  return n(b) > n(a);
};

// ------------------------------------------------------------------ điểm kéo được trên cạnh (hình động)
/** Công thức một điểm xác định theo các điểm gốc (null nếu thiếu điểm hoặc suy biến). */
function calcDef(d: GeoDef, pts: Record<string, V3>): V3 | null {
  const g = (n: string) => pts[n] as V3 | undefined;
  if (d.k === 'seg') {
    const [A, B] = [g(d.a), g(d.b)];
    return A && B ? (add(A, mul(sub(B, A), d.t)) as V3) : null;
  }
  if (d.k === 'foot') {
    const [P, A, B] = [g(d.p), g(d.a), g(d.b)];
    if (!P || !A || !B) return null;
    const dir = sub(B, A);
    const den = dot(dir, dir);
    return den > 1e-12 ? (add(A, mul(dir, dot(sub(P, A), dir) / den)) as V3) : null;
  }
  if (d.k === 'inter') {
    const [A, B, C, D] = [g(d.a), g(d.b), g(d.c), g(d.d)];
    return A && B && C && D ? lineIntersect(A, B, C, D) : null;
  }
  if (d.k === 'off') {
    const [P, A, B] = [g(d.p), g(d.a), g(d.b)];
    if (!P || !A || !B) return null;
    const v = d.r === 'par' ? sub(B, A) : ([-(B[1] - A[1]), B[0] - A[0], 0] as V3);
    return add(P, mul(v, d.s)) as V3;
  }
  if (d.k === 'refl') {
    const [P, A, B] = [g(d.p), g(d.a), g(d.b)];
    if (!P || !A || !B) return null;
    const dir = sub(B, A);
    const den = dot(dir, dir);
    if (den < 1e-12) return null;
    const F = add(A, mul(dir, dot(sub(P, A), dir) / den));
    return sub(mul(F, 2), P) as V3;
  }
  if (d.k === 'rot') {
    const [P, O] = [g(d.p), g(d.o)];
    if (!P || !O) return null;
    const t = (d.deg * Math.PI) / 180;
    const [x, y] = [P[0] - O[0], P[1] - O[1]];
    return [O[0] + x * Math.cos(t) - y * Math.sin(t), O[1] + x * Math.sin(t) + y * Math.cos(t), P[2]] as V3;
  }
  if (d.k === 'trans') {
    const [P, A, B] = [g(d.p), g(d.a), g(d.b)];
    return P && A && B ? (add(P, sub(B, A)) as V3) : null;
  }
  if (d.k === 'dil') {
    const [P, O] = [g(d.p), g(d.o)];
    return P && O ? (add(O, mul(sub(P, O), d.f)) as V3) : null;
  }
  if (d.k === 'tan') {
    const [P, O, Q] = [g(d.p), g(d.o), d.q ? g(d.q) : undefined];
    if (!P || !O || (d.q && !Q)) return null;
    const r = Q ? len(sub(Q, O)) : d.r ?? 0;
    const dd = len(sub(P, O));
    if (dd <= r + 1e-9 || r < 1e-9) return null;
    const u = mul(sub(P, O), 1 / dd);
    const al = Math.acos(r / dd);
    const v: V3 = [-u[1], u[0], 0];
    return add(O, mul(add(mul(u, Math.cos(al)), mul(v, d.w * Math.sin(al))), r)) as V3;
  }
  if (d.k === 'll') {
    const [P, A, B, Q, C, D] = [g(d.p), g(d.a), g(d.b), g(d.q), g(d.c), g(d.d)];
    if (!P || !A || !B || !Q || !C || !D) return null;
    const dir = (u: V3, v: V3, r: 'par' | 'perp'): V3 => (r === 'par' ? (sub(v, u) as V3) : ([-(v[1] - u[1]), v[0] - u[0], 0] as V3));
    return lineIntersect(P, add(P, dir(A, B, d.r)) as V3, Q, add(Q, dir(C, D, d.s)) as V3);
  }
  if (d.k === 'tanx') {
    const [O, T, C, D] = [g(d.o), g(d.t), g(d.c), g(d.d)];
    if (!O || !T || !C || !D) return null;
    return lineIntersect(T, [T[0] - (T[1] - O[1]), T[1] + (T[0] - O[0]), T[2]], C, D);
  }
  if (d.k === 'rad' || d.k === 'chd' || d.k === 'lcint' || d.k === 'lcx' || d.k === 'tanpt') {
    const O = g(d.o);
    if (!O) return null;
    const Q = d.q ? g(d.q) : undefined;
    const R = d.q ? (Q ? len(sub(Q, O)) : NaN) : d.r ?? NaN;
    if (!(R > 1e-9)) return null;
    const unit = (v: V3): V3 | null => {
      const l = Math.hypot(v[0], v[1]);
      return l < 1e-12 ? null : ([v[0] / l, v[1] / l, 0] as V3);
    };
    if (d.k === 'rad') {
      const [A, B] = [g(d.a), g(d.b)];
      if (!A) return null;
      if (d.mode === 'away') {
        const Pp = d.p ? g(d.p) : undefined;
        const n = B ? unit([-(B[1] - A[1]), B[0] - A[0], 0]) : null;
        if (!Pp || !n) return null;
        // n hướng về phía p thì đảo: điểm cần tìm nằm khác phía p so với dây ab
        const s = (Pp[0] - A[0]) * n[0] + (Pp[1] - A[1]) * n[1] > 0 ? -1 : 1;
        return [O[0] + n[0] * R * s, O[1] + n[1] * R * s, 0] as V3;
      }
      const u = d.mode === 'to' ? unit(sub(A, O) as V3) : d.mode === 'mid' ? (B ? unit(sub(mul(add(A, B), 0.5), O) as V3) : null) : B ? unit([-(B[1] - A[1]), B[0] - A[0], 0]) : null;
      return u ? ([O[0] + u[0] * R * d.f, O[1] + u[1] * R * d.f, 0] as V3) : null;
    }
    if (d.k === 'chd') {
      const u = g(d.a) && g(d.b) ? unit(sub(g(d.b)!, g(d.a)!) as V3) : null;
      if (!u) return null;
      const h = [O[0] + u[0] * d.d * R, O[1] + u[1] * d.d * R];
      const half = Math.sqrt(Math.max(0, R * R * (1 - d.d * d.d)));
      return [h[0] - u[1] * half * d.f, h[1] + u[0] * half * d.f, 0] as V3;
    }
    if (d.k === 'tanpt') {
      const T = g(d.t);
      const u = T ? unit(sub(T, O) as V3) : null;
      return T && u ? ([T[0] - u[1] * R * d.f, T[1] + u[0] * R * d.f, 0] as V3) : null;
    }
    // lcint / lcx: đường thẳng qua a
    const [A, B] = [g(d.a), g(d.b)];
    if (!A || !B) return null;
    let dir = unit(sub(B, A) as V3);
    if (!dir) return null;
    if (d.k === 'lcint') {
      const t = (d.deg * Math.PI) / 180;
      dir = [dir[0] * Math.cos(t) - dir[1] * Math.sin(t), dir[0] * Math.sin(t) + dir[1] * Math.cos(t), 0];
    }
    const f = [A[0] - O[0], A[1] - O[1]];
    const bb = 2 * (f[0] * dir[0] + f[1] * dir[1]);
    const disc = bb * bb - 4 * (f[0] * f[0] + f[1] * f[1] - R * R);
    if (disc < 0) return null;
    const roots = [(-bb - Math.sqrt(disc)) / 2, (-bb + Math.sqrt(disc)) / 2].map((t) => [A[0] + dir![0] * t, A[1] + dir![1] * t, 0] as V3);
    if (d.k === 'lcint') return d.w === 1 ? roots[0] : roots[1];
    const near = d.ex.startsWith('~');
    const E = d.ex ? g(near ? d.ex.slice(1) : d.ex) : undefined;
    return E ? ((len(sub(roots[0], E)) > len(sub(roots[1], E))) !== near ? roots[0] : roots[1]) : roots[0];
  }
  if (d.k === 'bisx') {
    const [V, A, C, P, Q] = [g(d.v), g(d.a), g(d.c), g(d.p), g(d.q)];
    if (!V || !A || !C || !P || !Q) return null;
    const ua = norm(sub(A, V));
    const uc = norm(sub(C, V));
    return lineIntersect(V, add(V, add(ua, uc)) as V3, P, Q);
  }
  if (d.k === 'tt') {
    const [O, T, U] = [g(d.o), g(d.t), g(d.u)];
    if (!O || !T || !U) return null;
    const tx = (X: V3): V3 => [X[0] - (X[1] - O[1]), X[1] + (X[0] - O[0]), X[2]];
    return lineIntersect(T, tx(T), U, tx(U));
  }
  if (d.k === 'pdist') {
    const [A, C, R0, S0] = [g(d.a), g(d.c), g(d.r), g(d.s)];
    if (!A || !C || !R0 || !S0) return null;
    return add(A, mul(norm(sub(C, A)), len(sub(R0, S0)))) as V3;
  }
  if (d.k === 'vec') {
    const P = g(d.p);
    return P ? ([P[0] + d.dx, P[1] + d.dy, P[2]] as V3) : null;
  }
  if (d.k === 'refp') {
    const [P, O] = [g(d.p), g(d.o)];
    return P && O ? (sub(mul(O, 2), P) as V3) : null;
  }
  if (d.k === 'aff') {
    const [O, A, B] = [g(d.o), g(d.a), g(d.b)];
    if (!O || !A || !B) return null;
    const u = sub(A, O);
    const w = sub(B, O);
    const n = cross(u, w);
    if (len(n) < 1e-12) return null;
    return add(add(O, add(mul(u, d.s), mul(w, d.t))), mul(n, (d.h * len(u)) / len(n))) as V3;
  }
  if (d.k === 'onc') {
    const [O, Q] = [g(d.o), g(d.q)];
    if (!O || !Q) return null;
    const r = len(sub(Q, O));
    return [O[0] + r * Math.cos(d.ang), O[1] + r * Math.sin(d.ang), O[2]] as V3;
  }
  if (d.k === 'ctan') {
    // tiếp điểm của tiếp tuyến chung: ngoài (n·(O2 − O1) = r1 − r2) hoặc trong (= r1 + r2); w chọn phía, s: 1 trên (O1), 2 trên (O2)
    const [A, B, Q1, Q2] = [g(d.o1), g(d.o2), g(d.q1), g(d.q2)];
    if (!A || !B || !Q1 || !Q2) return null;
    const [r1, r2] = [len(sub(Q1, A)), len(sub(Q2, B))];
    const dd = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const c = (d.inner ? r1 + r2 : r1 - r2) / dd;
    if (dd < 1e-12 || Math.abs(c) > 1) return null;
    const [ux, uy] = [(B[0] - A[0]) / dd, (B[1] - A[1]) / dd];
    const sn = Math.sqrt(1 - c * c) * d.w;
    const n: V3 = [ux * c - uy * sn, uy * c + ux * sn, 0];
    return d.s === 1 ? (add(A, mul(n, r1)) as V3) : (add(B, mul(n, d.inner ? -r2 : r2)) as V3);
  }
  if (d.k === 'ccx') {
    const [A, B] = [g(d.o1), g(d.o2)];
    if (!A || !B) return null;
    const rad = (o: V3, q: string, r?: number) => (q ? (g(q) ? len(sub(g(q)!, o)) : NaN) : r ?? NaN);
    const [r1, r2] = [rad(A, d.q1, d.r1), rad(B, d.q2, d.r2)];
    const dd = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (!(r1 > 0) || !(r2 > 0) || dd < 1e-12 || dd > r1 + r2 || dd < Math.abs(r1 - r2)) return null;
    const a = (dd * dd + r1 * r1 - r2 * r2) / (2 * dd);
    const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const [ux, uy] = [(B[0] - A[0]) / dd, (B[1] - A[1]) / dd];
    return [A[0] + ux * a - uy * h * d.w, A[1] + uy * a + ux * h * d.w, A[2]] as V3;
  }
  if (d.k === 'pp') {
    const A = d.a.map(g);
    const B = d.b.map(g);
    if (A.some((x) => !x) || B.some((x) => !x)) return null;
    const [a0, a1, a2] = A as V3[];
    const [b0, b1, b2] = B as V3[];
    const n1 = cross(sub(a1, a0), sub(a2, a0));
    const n2 = cross(sub(b1, b0), sub(b2, b0));
    const dir = cross(n1, n2);
    if (len(dir) < 1e-9 * len(n1) * len(n2)) return null;
    const dd = norm(dir);
    const [u1, u2] = [norm(n1), norm(n2)];
    const det = dot(u1, cross(u2, dd));
    if (Math.abs(det) < 1e-12) return null;
    const x0 = mul(add(mul(cross(u2, dd), dot(u1, a0)), mul(cross(dd, u1), dot(u2, b0))), 1 / det);
    const ref = mul((([...A, ...B] as V3[]).reduce((s0, p) => add(s0, p) as V3, [0, 0, 0] as V3)), 1 / (A.length + B.length));
    const c = add(x0, mul(dd, dot(sub(ref, x0), dd)));
    return add(c, mul(dd, d.w * len(sub(a1, a0)))) as V3;
  }
  if (d.k === 'fpl' || d.k === 'lpl') {
    const [A, B, C] = (d.k === 'fpl' ? [d.a, d.b, d.c] : [d.c, d.d, d.e]).map(g);
    if (!A || !B || !C) return null;
    const n = cross(sub(B, A), sub(C, A));
    const nn = dot(n, n);
    if (nn < 1e-12) return null;
    if (d.k === 'fpl') {
      const P = g(d.p);
      return P ? (sub(P, mul(n, dot(sub(P, A), n) / nn)) as V3) : null;
    }
    const [X, Y] = [g(d.a), g(d.b)];
    if (!X || !Y) return null;
    const den = dot(n, sub(Y, X));
    return Math.abs(den) > 1e-12 ? (add(X, mul(sub(Y, X), dot(n, sub(A, X)) / den)) as V3) : null;
  }
  const ps = d.n.map(g);
  if (ps.some((p) => !p)) return null;
  const [A, B, C] = ps as V3[];
  if (d.f === 'mid') return mul(add(A, B), 0.5) as V3;
  if (d.f === 'bis') {
    const ab = len(sub(A, B));
    const ad = len(sub(A, C));
    return ab + ad > 1e-12 ? (add(B, mul(sub(C, B), ab / (ab + ad))) as V3) : null;
  }
  if (d.f === 'centroid') return mul(add(add(A, B), C), 1 / 3) as V3;
  if (d.f === 'in') {
    const [a, b, c] = [len(sub(B, C)), len(sub(A, C)), len(sub(A, B))];
    return mul(add(add(mul(A, a), mul(B, b)), mul(C, c)), 1 / (a + b + c)) as V3;
  }
  const ca = sub(A, C);
  const cb = sub(B, C);
  const n0 = cross(ca, cb);
  const nn = dot(n0, n0);
  if (nn < 1e-12) return null;
  const O = add(C, mul(cross(sub(mul(cb, dot(ca, ca)), mul(ca, dot(cb, cb))), n0), 1 / (2 * nn))) as V3;
  return d.f === 'circum' ? O : (sub(add(add(A, B), C), mul(O, 2)) as V3);
}

/** Các điểm mà công thức `d` dựa vào. */
export const defDeps = (d: GeoDef): string[] =>
  d.k === 'seg' ? [d.a, d.b] : d.k === 'vec' ? [d.p] : d.k === 'foot' || d.k === 'refl' || d.k === 'off' || d.k === 'trans' ? [d.p, d.a, d.b] : d.k === 'inter' ? [d.a, d.b, d.c, d.d] : d.k === 'll' ? [d.p, d.a, d.b, d.q, d.c, d.d] : d.k === 'rad' ? [d.o, ...(d.q ? [d.q] : []), d.a, ...(d.b ? [d.b] : []), ...(d.p ? [d.p] : [])] : d.k === 'chd' ? [d.o, ...(d.q ? [d.q] : []), d.a, d.b] : d.k === 'lcint' ? [d.o, ...(d.q ? [d.q] : []), d.a, d.b] : d.k === 'lcx' ? [d.o, ...(d.q ? [d.q] : []), d.a, d.b, ...(d.ex ? [d.ex.replace('~', '')] : [])] : d.k === 'bisx' ? [d.v, d.a, d.c, d.p, d.q] : d.k === 'tt' ? [d.o, d.t, d.u] : d.k === 'tanpt' ? [d.o, d.t, ...(d.q ? [d.q] : [])] : d.k === 'pdist' ? [d.a, d.c, d.r, d.s] : d.k === 'tanx' ? [d.o, d.t, d.c, d.d] : d.k === 'refp' || d.k === 'rot' || d.k === 'dil' ? [d.p, d.o] : d.k === 'tan' ? [d.p, d.o, ...(d.q ? [d.q] : [])] : d.k === 'aff' ? [d.o, d.a, d.b] : d.k === 'fpl' ? [d.p, d.a, d.b, d.c] : d.k === 'lpl' ? [d.a, d.b, d.c, d.d, d.e] : d.k === 'pp' ? [...d.a, ...d.b] : d.k === 'onc' ? [d.o, d.q] : d.k === 'ccx' ? [d.o1, d.o2, ...(d.q1 ? [d.q1] : []), ...(d.q2 ? [d.q2] : [])] : d.k === 'ctan' ? [d.o1, d.q1, d.o2, d.q2] : d.n;

/** Tính lại mọi điểm xác định theo điểm khác (điểm trên cạnh, chân đường vuông góc, trọng tâm, giao điểm…) và đường tròn gắn với chúng, theo thứ tự tạo ra. */
export function applyDefs(sc: GeoScene): GeoScene {
  const defs = sc.defs ?? {};
  const hasCircleOf = sc.circles?.some((c) => c.of);
  if (Object.keys(defs).length === 0 && !hasCircleOf) return sc;
  const pts = {...sc.pts};
  // công thức có thể tham chiếu điểm định nghĩa SAU nó (vd. chân đường vuông góc hạ xuống cạnh nối tới điểm dựng muộn hơn):
  // tính lặp tới khi ổn định, nếu không điểm đó trễ một nhịp và lệch khỏi tính chất khi kéo
  const entries = Object.entries(defs);
  for (let pass = 0; pass < 6; pass++) {
    let moved = 0;
    for (const [name, d] of entries) {
      const p = calcDef(d, pts);
      if (!p) continue;
      const o = pts[name];
      if (!o || Math.abs(o[0] - p[0]) + Math.abs(o[1] - p[1]) + Math.abs((o[2] ?? 0) - (p[2] ?? 0)) > 1e-12) moved++;
      pts[name] = p;
    }
    if (!moved) break;
  }
  if (!hasCircleOf) return {...sc, pts};
  const circles = sc.circles!.map((c) => {
    if (!c.of) return c;
    const q = c.of.n.map((n) => pts[n] as V3 | undefined);
    if (q.some((x) => !x)) return c;
    const [A, B, C] = q as V3[];
    if (c.of.f === 'diam') return {...c, center: mul(add(A, B), 0.5) as V3, r: len(sub(A, B)) / 2};
    if (c.of.f === 'cr') return {...c, center: A};
    if (c.of.f === 'semi') {
      const M = mul(add(A, B), 0.5) as V3;
      return {...c, center: M, r: len(sub(A, B)) / 2, arc: {from: sub(A, M) as V3, span: Math.PI}};
    }
    if (c.of.f === 'sector') {
      const [u, w] = [sub(B, A), sub(C, A)];
      const span = (Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]) + 2 * Math.PI) % (2 * Math.PI);
      return {...c, center: A, r: len(u), arc: {from: u, span: span || 2 * Math.PI}};
    }
    if (c.of.f === 'comp') return {...c, center: A, r: len(sub(C, B))};
    if (c.of.f === 'cp') return {...c, center: A, r: len(sub(B, A))};
    const center = calcDef({k: 'calc', f: c.of.f, n: c.of.n}, pts);
    if (!center) return c;
    const r = c.of.f === 'circum' ? len(sub(center, A)) : len(cross(sub(B, A), sub(C, A))) / (len(sub(B, C)) + len(sub(A, C)) + len(sub(A, B)));
    return {...c, center, r};
  });
  return {...sc, pts, circles};
}

/** Điểm kéo TỰ DO được (hình phẳng): đỉnh không phụ thuộc điểm nào và nằm trên một cạnh của hình. Kéo đi thì tính chất của hình được giữ. */
export function freePoints(sc: GeoScene): string[] {
  if (sc.dim === 3) return freePoints3(sc);
  if (sc.dim !== 2) return [];
  const onc = sc.order.filter((n) => sc.defs?.[n]?.k === 'onc');
  if (onc.length) return [...freePoints({...sc, defs: Object.fromEntries(Object.entries(sc.defs ?? {}).filter(([, d]) => d.k !== 'onc'))}).filter((n) => !onc.includes(n)), ...onc];
  const onEdge = new Set([...sc.edges.flat(), ...(sc.loose ?? [])]);
  // điểm ngoài đường tròn mà từ đó kẻ tiếp tuyến / cát tuyến: kéo được (tiếp điểm, giao điểm, trung điểm dây… tự theo)
  for (const d of Object.values(sc.defs ?? {})) {
    if (d.k === 'tan') onEdge.add(d.p);
    else if ((d.k === 'lcint' || d.k === 'lcx') && d.a !== d.o) onEdge.add(d.a);
  }
  // điểm gốc nằm trên đường tròn cố định (đề chỉ có đường tròn, dây, đường kính…): kéo được, trượt theo đường tròn
  for (const n of sc.order) if (!n.startsWith('#') && !onEdge.has(n) && fixedCircleThrough(sc, n)) onEdge.add(n);
  // tâm của đường tròn cố định: kéo = dời CẢ hình (mọi tính chất giữ nguyên; tâm đường tròn dựng theo hình: xem cuối hàm)
  for (const n of sc.order) if (!n.startsWith('#') && !onEdge.has(n) && centerOfFixed(sc, n)) onEdge.add(n);
  // tâm có tên của đường tròn dựng theo hình (đường kính AB, ngoại tiếp ABC…): là điểm tính ra, nhưng kéo được = dời cả hình
  const centers = sc.order.filter((n) => !n.startsWith('#') && !!sc.defs?.[n] && centerOfBuilt(sc, n));
  return [...sc.order.filter((n) => !sc.defs?.[n] && onEdge.has(n)), ...centers];
}

/** Các điểm tự do cùng nằm trên một đường tròn của hình (vd. tứ giác nội tiếp, điểm trên cung) → ràng buộc đồng viên, để kéo đỉnh không làm chúng rời đường tròn. */
export function inferCyclic(sc: GeoScene, live: string[]): Cons[] {
  const out: Cons[] = [];
  for (const c of sc.circles ?? []) {
    // đường tròn đường kính AB: mọi điểm P của hình trên đường tròn thì góc APB = 90°
    if (c.of && (c.of.f === 'diam' || c.of.f === 'semi')) {
      const [a, b] = c.of.n;
      if (live.includes(a) && live.includes(b))
        for (const n of live) if (n !== a && n !== b && Math.abs(len(sub(sc.pts[n], c.center)) - c.r) < 1e-4 * Math.max(c.r, 1e-9)) out.push({k: 'perp', a, v: n, c: b});
      continue;
    }
    if (c.kind === 'sphere' || c.arc) continue;
    const on = live.filter((n) => Math.abs(len(sub(sc.pts[n], c.center)) - c.r) < 1e-4 * Math.max(c.r, 1e-9));
    for (let i = 3; i < on.length; i++) out.push({k: 'cyc', a: on[0], b: on[1], c: on[2], d: on[i]});
  }
  return out;
}

/** Kéo điểm tự do `name` tới `to`; các điểm khác của hình tự chỉnh để giữ vuông góc / bằng nhau / song song. Không giữ được tính chất thì trả cảnh cũ. */
/** đường tròn cố định (không có công thức) có tâm là điểm có tên và đi qua điểm `name` (điểm gốc, không công thức) */
function fixedCircleThrough(sc: GeoScene, name: string): {c: NonNullable<GeoScene['circles']>[number]; o: string} | null {
  if (sc.defs?.[name]) return null;
  const P = sc.pts[name];
  for (const c of sc.circles ?? []) {
    if (c.of || c.kind === 'sphere') continue;
    const o = Object.keys(sc.pts).find((n) => !n.startsWith('#') && len(sub(sc.pts[n], c.center)) < 1e-6);
    if (o && o !== name && Math.abs(len(sub(P, c.center)) - c.r) < 1e-6 * Math.max(1, c.r)) return {c, o};
  }
  return null;
}

/**
 * Phép đồng dạng thuận (xoay + phóng quanh `anchor`) đưa điểm `name` tới `to`: áp cho MỌI điểm, đường tròn và tham số tuyệt đối của công thức.
 * Dùng khi đề cho số đo (hình xác định tới đồng dạng): kéo không làm méo hình nên mọi tính chất suy ra từ số đo vẫn đúng.
 */
function similarity2(sc: GeoScene, anchor: V3, name: string, to: V3): GeoScene {
  const P = sc.pts[name];
  const u = [P[0] - anchor[0], P[1] - anchor[1]];
  const w = [to[0] - anchor[0], to[1] - anchor[1]];
  const uu = u[0] * u[0] + u[1] * u[1];
  if (uu < 1e-12) return sc;
  let kr = (w[0] * u[0] + w[1] * u[1]) / uu;
  let ki = (w[1] * u[0] - w[0] * u[1]) / uu;
  const s = Math.hypot(kr, ki);
  if (s < 0.25 || s > 4) {
    const c = Math.min(4, Math.max(0.25, s)) / s;
    kr *= c;
    ki *= c;
  }
  const sc2 = Math.hypot(kr, ki);
  const rot = Math.atan2(ki, kr);
  const T = (p: V3): V3 => {
    const x = p[0] - anchor[0];
    const y = p[1] - anchor[1];
    return [anchor[0] + kr * x - ki * y, anchor[1] + ki * x + kr * y, p[2]];
  };
  const pts = Object.fromEntries(Object.entries(sc.pts).map(([n, p]) => [n, T(p)]));
  const circles = sc.circles?.map((c) => ({...c, center: T(c.center), r: c.r * sc2, ...(c.arc ? {arc: {...c.arc, from: T([c.arc.from[0] + anchor[0], c.arc.from[1] + anchor[1], 0]).map((v, i) => (i < 2 ? v - [anchor[0], anchor[1]][i] : 0)) as V3}} : {})}));
  const defs = Object.fromEntries(
    Object.entries(sc.defs ?? {}).map(([n, d]) => {
      const e = {...d} as GeoDef & {ang?: number; r?: number; q?: string};
      if (e.k === 'onc' && typeof e.ang === 'number') e.ang += rot;
      if ('r' in e && typeof e.r === 'number' && !e.q) e.r *= sc2;
      return [n, e as GeoDef];
    }),
  );
  return {...sc, pts, circles, defs};
}

/** `name` là tâm (điểm gốc, không công thức) của một đường tròn cố định của hình */
function centerOfFixed(sc: GeoScene, name: string): boolean {
  if (sc.defs?.[name] || sc.dim !== 2) return false;
  const P = sc.pts[name];
  return (sc.circles ?? []).some((c) => !c.of && c.kind !== 'sphere' && len(sub(P, c.center)) < 1e-6);
}

/** `name` là tâm (điểm tính ra) của một đường tròn dựng theo hình: đường kính, nửa đường tròn, ngoại tiếp, nội tiếp */
function centerOfBuilt(sc: GeoScene, name: string): boolean {
  if (sc.dim !== 2) return false;
  const P = sc.pts[name];
  return !!P && (sc.circles ?? []).some((c) => !!c.of && ['diam', 'semi', 'circum', 'in'].includes(c.of.f) && !c.of.n.includes(name) && len(sub(P, c.center)) < 1e-6);
}

export function moveFreePoint(sc: GeoScene, name: string, to: V3): GeoScene {
  if (sc.dim === 3) return moveFree3(sc, name, to);
  if (centerOfFixed(sc, name) || (sc.defs?.[name] && centerOfBuilt(sc, name))) {
    const d: V3 = [to[0] - sc.pts[name][0], to[1] - sc.pts[name][1], 0];
    const pts = Object.fromEntries(Object.entries(sc.pts).map(([n, p]) => [n, [p[0] + d[0], p[1] + d[1], p[2]] as V3]));
    const circles = sc.circles?.map((c) => ({...c, center: [c.center[0] + d[0], c.center[1] + d[1], c.center[2]] as V3}));
    return {...sc, pts, circles};
  }
  const fc = fixedCircleThrough(sc, name);
  if (fc) {
    // điểm gốc nằm trên đường tròn cố định: trượt theo đường tròn; đề có số đo (dây dài 8…) thì xoay cả hình quanh tâm
    const O = fc.c.center;
    const d = Math.hypot(to[0] - O[0], to[1] - O[1]);
    if (d < 1e-9) return sc;
    const on: V3 = [O[0] + ((to[0] - O[0]) / d) * fc.c.r, O[1] + ((to[1] - O[1]) / d) * fc.c.r, sc.pts[name][2]];
    if (sc.rigid && (sc.ptPart?.[name] ?? 0) === 0) return similarity2(sc, O, name, on);
    return applyDefs({...sc, pts: {...sc.pts, [name]: on}});
  }
  // chỉ đỉnh của hình gốc (phần 0, nằm trên cạnh); điểm giáo viên đặt thêm sau thì vẫn kéo riêng điểm đó
  if (sc.rigid && (sc.ptPart?.[name] ?? 0) === 0 && sc.edges.some((e) => e.includes(name)) && freePoints(sc).includes(name)) {
    // đề cho số đo: xoay + phóng quanh một đỉnh khác (đỉnh tự do đầu tiên), không làm méo hình
    const other = freePoints(sc).find((n) => n !== name && !sc.defs?.[n]);
    if (other) return similarity2(sc, sc.pts[other], name, to);
  }
  const oc = sc.defs?.[name];
  if (oc?.k === 'onc') {
    // điểm trên đường tròn: trượt theo đường tròn (góc theo hướng con trỏ nhìn từ tâm)
    const O = sc.pts[oc.o];
    return applyDefs({...sc, defs: {...sc.defs, [name]: {...oc, ang: Math.atan2(to[1] - O[1], to[0] - O[0])}}});
  }
  const free = freePoints(sc);
  if (!free.includes(name)) return sc;
  const p2: Record<string, P2> = Object.fromEntries(free.map((n) => [n, [sc.pts[n][0], sc.pts[n][1]] as P2]));
  const live = new Set(free);
  const cons = (sc.cons ?? [...inferCons(p2, sc.edges.filter(([a, b]) => live.has(a) && live.has(b))), ...inferCyclic(sc, [...live])]).filter((c) =>
    (c.k === 'perp' ? [c.a, c.v, c.c] : [c.a, c.b, c.c, c.d]).every((n) => live.has(n)),
  );
  const ring = sc.faces[0] ?? sc.polys[0]?.names ?? [];
  const out = solveDragNatural(p2, cons, name, [to[0], to[1]], ring.filter((n) => live.has(n)));
  if (!out) return sc;
  const pts = {...sc.pts};
  for (const n of free) pts[n] = [out[n][0], out[n][1], sc.pts[n][2]];
  return applyDefs({...sc, pts, cons});
}

/** Xóa một điểm cùng mọi thứ dựa vào nó: đoạn nối, cạnh, mặt, thiết diện, đường tròn và các điểm xác định theo nó. Điểm gốc của hình (không có công thức) thì giữ nguyên. */
export function removePoint(sc: GeoScene, name: string): GeoScene {
  if (!sc.pts[name]) return sc;
  if (!sc.defs?.[name] && sc.ptPart[name] === undefined) return sc;
  if (!sc.defs?.[name] && (sc.ptPart[name] ?? 0) === 0 && sc.edges.some((e) => e.includes(name))) return sc;
  const n = clone(sc);
  const dead = new Set([name]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [k, d] of Object.entries(n.defs ?? {})) {
      if (!dead.has(k) && defDeps(d).some((x) => dead.has(x))) {
        dead.add(k);
        grew = true;
      }
    }
  }
  const alive = (x: string) => !dead.has(x);
  for (const k of dead) {
    delete n.pts[k];
    delete n.ptPart[k];
    delete n.defs?.[k];
  }
  n.order = n.order.filter(alive);
  n.marks = n.marks.filter(alive);
  n.aux = n.aux.filter(([a, b]) => alive(a) && alive(b));
  n.edges = n.edges.filter(([a, b]) => alive(a) && alive(b));
  n.faces = n.faces.filter((f) => f.every(alive));
  n.polys = n.polys.filter((p) => p.names.every(alive));
  n.sections = (n.sections ?? []).filter((x) => x.plane.every(alive));
  n.circles = (n.circles ?? []).filter((c) => !c.of || c.of.n.every(alive));
  n.loose = n.loose?.filter(alive);
  n.hiddenPts = n.hiddenPts?.filter(alive);
  n.cons = n.cons?.filter((c) => (c.k === 'perp' ? [c.a, c.v, c.c] : [c.a, c.b, c.c, c.d]).every(alive));
  for (const [orig, al] of Object.entries(n.merged)) {
    n.merged[orig] = al.filter(alive);
    if (!alive(orig) || n.merged[orig].length === 0) delete n.merged[orig];
  }
  return n;
}

// ------------------------------------------------------------------ dựng hình bằng bộ dụng cụ (hình phẳng; mọi điểm dựng ra đều theo khi kéo đỉnh gốc)
const addDerived = (n: GeoScene, p: V3, def: GeoDef, part: number, mark = true): string => {
  const nm = nextName(n);
  n.pts[nm] = p;
  n.order.push(nm);
  if (mark) n.marks.push(nm);
  n.ptPart[nm] = part;
  n.defs = {...(n.defs ?? {}), [nm]: def};
  if (!mark) n.hiddenLabels = [...(n.hiddenLabels ?? []), nm];
  return nm;
};
const plane = (sc: GeoScene, names: string[]) => sc.dim === 2 && names.length > 0 && names.every((x) => !!sc.pts[x]);

/** Đường thẳng qua P song song / vuông góc với AB (vẽ thành đoạn dài 1,4 lần AB, P ở giữa). Trả cảnh mới + hai đầu đoạn. */
export function addLineThrough(sc: GeoScene, kind: 'par' | 'perp', p: string, a: string, b: string, part: number): {scene: GeoScene; ends: [string, string]} | null {
  if (!plane(sc, [p, a, b]) || a === b) return null;
  const n = clone(sc);
  const mk = (s: number) => {
    const d: GeoDef = {k: 'off', p, a, b, r: kind, s};
    return addDerived(n, calcDef(d, n.pts)!, d, part, false);
  };
  const e1 = mk(0.7);
  const e2 = mk(-0.7);
  n.aux.push([e1, e2, part]);
  return {scene: n, ends: [e1, e2]};
}

/** Đường trung trực của AB: trung điểm M rồi đường vuông góc AB qua M. */
export function addPerpBisector(sc: GeoScene, a: string, b: string, part: number): GeoScene | null {
  if (!plane(sc, [a, b]) || a === b) return null;
  const m = addMidpoint(sc, a, b, part);
  return addLineThrough(m.scene, 'perp', m.name, a, b, part)?.scene ?? null;
}

/** Phân giác góc a-v-c: đoạn từ đỉnh v tới chân phân giác D trên ac. */
export function addBisector(sc: GeoScene, a: string, v: string, c: string, part: number): GeoScene | null {
  if (!plane(sc, [a, v, c]) || new Set([a, v, c]).size < 3) return null;
  const n = clone(sc);
  const d: GeoDef = {k: 'calc', f: 'bis', n: [v, a, c]};
  const nm = addDerived(n, calcDef(d, n.pts)!, d, part);
  n.aux.push([v, nm, part]);
  return n;
}

/** Giao điểm hai đường thẳng AB và CD (không phải đoạn). */
export function addIntersection(sc: GeoScene, a: string, b: string, c: string, d: string, part: number): GeoScene | null {
  if (!plane(sc, [a, b, c, d])) return null;
  const n = clone(sc);
  const def: GeoDef = {k: 'inter', a, b, c, d};
  const p = calcDef(def, n.pts);
  if (!p) return null;
  addDerived(n, p, def, part);
  return n;
}

/** Đối xứng của P qua đường thẳng AB (axis) hoặc qua điểm O (center). */
export function addReflection(sc: GeoScene, p: string, axis: [string, string] | string, part: number): GeoScene | null {
  const names = typeof axis === 'string' ? [p, axis] : [p, ...axis];
  if (!plane(sc, names)) return null;
  const n = clone(sc);
  const def: GeoDef = typeof axis === 'string' ? {k: 'refp', p, o: axis} : {k: 'refl', p, a: axis[0], b: axis[1]};
  const q = calcDef(def, n.pts);
  if (!q) return null;
  const nm = addDerived(n, q, def, part);
  n.aux.push([p, nm, part]);
  return n;
}

/** Đường tròn tâm O đi qua P (cp) hoặc đi qua ba điểm (circum). */
export function addCircleOf(sc: GeoScene, f: 'cp' | 'circum' | 'comp' | 'cr' | 'semi' | 'sector', ns: string[], part: number, radius = 0): GeoScene | null {
  if (!plane(sc, ns) || new Set(ns).size !== ns.length) return null;
  const n = clone(sc);
  const probe = applyDefs({...n, circles: [{center: [0, 0, 0], normal: [0, 0, 1], r: radius, part, label: '', of: {f, n: ns}}]}).circles![0];
  if (!(probe.r > 1e-9)) return null;
  n.circles = [...(n.circles ?? []), {...probe, label: f === 'cp' ? `đường tròn tâm ${ns[0]} qua ${ns[1]}` : f === 'comp' ? `compa: tâm ${ns[0]}, bán kính ${ns[1]}${ns[2]}` : f === 'cr' ? `đường tròn tâm ${ns[0]}, bán kính ${radius}` : f === 'semi' ? `nửa đường tròn đường kính ${ns[0]}${ns[1]}` : f === 'sector' ? `hình quạt tâm ${ns[0]}, từ ${ns[1]} tới ${ns[2]}` : `đường tròn qua ${ns.join('')}`}];
  return n;
}

/** Tiếp tuyến tại P của đường tròn tâm O: đường qua P vuông góc OP. */
export const addTangent = (sc: GeoScene, o: string, p: string, part: number) => addLineThrough(sc, 'perp', p, o, p, part)?.scene ?? null;

/** Đường thẳng qua A, B (kéo dài hai phía) hoặc tia AB (từ A, qua B). */
export function addLineAB(sc: GeoScene, a: string, b: string, kind: 'line' | 'ray', part: number): GeoScene | null {
  if (!plane(sc, [a, b]) || a === b) return null;
  const n = clone(sc);
  const mk = (s: number) => {
    const d: GeoDef = {k: 'off', p: a, a, b, r: 'par', s};
    return addDerived(n, calcDef(d, n.pts)!, d, part, false);
  };
  const far = mk(1.8);
  const near = kind === 'line' ? mk(-0.8) : a;
  n.aux.push([near, far, part]);
  return n;
}

/** Véctơ AB: đoạn AB kèm hai nét mũi tên tại B. */
export function addVector(sc: GeoScene, a: string, b: string, part: number): GeoScene | null {
  if (!plane(sc, [a, b]) || a === b) return null;
  const n = clone(sc);
  const dBack: GeoDef = {k: 'seg', a: b, b: a, t: 0.15};
  const back = addDerived(n, calcDef(dBack, n.pts)!, dBack, part, false);
  n.aux.push([a, b, part]);
  for (const deg of [25, -25]) {
    const d: GeoDef = {k: 'rot', p: back, o: b, deg};
    n.aux.push([b, addDerived(n, calcDef(d, n.pts)!, d, part, false), part]);
  }
  return n;
}

/** Đa giác theo thứ tự điểm chạm. */
export function addPolygon(sc: GeoScene, ns: string[], part: number): GeoScene | null {
  if (!plane(sc, ns) || ns.length < 3 || new Set(ns).size !== ns.length) return null;
  let n = sc;
  ns.forEach((p, i) => (n = addSegment(n, p, ns[(i + 1) % ns.length], part)));
  return n;
}

/** Đa giác đều n cạnh dựng trên cạnh AB (đi ngược chiều kim đồng hồ từ A sang B); các đỉnh sau theo AB khi kéo. */
export function addRegularPolygon(sc: GeoScene, a: string, b: string, sides: number, part: number): GeoScene | null {
  if (!plane(sc, [a, b]) || a === b || sides < 3) return null;
  const n = clone(sc);
  const ring = [a, b];
  const turn = 360 / sides - 180;
  while (ring.length < sides) {
    const d: GeoDef = {k: 'rot', p: ring[ring.length - 2], o: ring[ring.length - 1], deg: turn};
    ring.push(addDerived(n, calcDef(d, n.pts)!, d, part));
  }
  return addPolygon(n, ring, part);
}

/** Phép biến hình của P: tịnh tiến theo vectơ AB, quay quanh O góc deg, hoặc vị tự tâm O tỉ số f. */
export function addTransform(sc: GeoScene, p: string, how: {k: 'trans'; a: string; b: string} | {k: 'rot'; o: string; deg: number} | {k: 'dil'; o: string; f: number}, part: number): GeoScene | null {
  const need = how.k === 'trans' ? [p, how.a, how.b] : [p, how.o];
  if (!plane(sc, need)) return null;
  const n = clone(sc);
  const def: GeoDef = how.k === 'trans' ? {k: 'trans', p, a: how.a, b: how.b} : how.k === 'rot' ? {k: 'rot', p, o: how.o, deg: how.deg} : {k: 'dil', p, o: how.o, f: how.f};
  const q = calcDef(def, n.pts);
  if (!q) return null;
  addDerived(n, q, def, part);
  return n;
}

/** Hai tiếp tuyến kẻ từ P tới đường tròn tâm O đi qua q (P phải ở ngoài đường tròn); vẽ luôn đường tròn. */
export function addTangentsFrom(sc: GeoScene, p: string, o: string, q: string, part: number): GeoScene | null {
  if (!plane(sc, [p, o, q]) || new Set([p, o, q]).size < 3) return null;
  let n = clone(sc);
  const ts = ([1, -1] as const).map((w) => {
    const d: GeoDef = {k: 'tan', p, o, q, w};
    const pos = calcDef(d, n.pts);
    return pos ? addDerived(n, pos, d, part) : null;
  });
  if (ts.some((t) => !t)) return null;
  ts.forEach((t) => n.aux.push([p, t!, part]));
  if (!n.circles?.some((c) => c.of?.f === 'cp' && c.of.n[0] === o && c.of.n[1] === q)) n = addCircleOf(n, 'cp', [o, q], part) ?? n;
  return n;
}

/** Ẩn/hiện tên của một điểm (điểm vẫn còn, chỉ không hiện chữ). */
export function toggleLabel(sc: GeoScene, name: string): GeoScene {
  if (!sc.pts[name]) return sc;
  const hidden = sc.hiddenLabels ?? [];
  return {...sc, hiddenLabels: hidden.includes(name) ? hidden.filter((x) => x !== name) : [...hidden, name]};
}

/** Điểm mới đặt tự do (kéo được ở mọi nơi). */
export function addFreePoint(sc: GeoScene, pos: V3, part: number): {scene: GeoScene; name: string} | null {
  if (sc.dim !== 2) return null;
  const n = clone(sc);
  const nm = nextName(n);
  addPoint(n, nm, [pos[0], pos[1], 0], part);
  n.loose = [...(n.loose ?? []), nm];
  return {scene: n, name: nm};
}

/** Đoạn thẳng từ A dài `len` (đơn vị của hình) hướng sang phải. */
export function addSegmentLen(sc: GeoScene, a: string, length: number, part: number): GeoScene | null {
  if (!plane(sc, [a]) || !(length > 0)) return null;
  const n = clone(sc);
  const d: GeoDef = {k: 'vec', p: a, dx: length, dy: 0};
  const nm = addDerived(n, calcDef(d, n.pts)!, d, part);
  n.aux.push([a, nm, part]);
  return n;
}

/** Nửa đường tròn đường kính AB (từ A quay ngược chiều kim đồng hồ sang B). */
export const addSemicircle = (sc: GeoScene, a: string, b: string, part: number) => addCircleOf(sc, 'semi', [a, b], part);

/** Hình quạt tâm O từ OA tới OB ngược chiều kim đồng hồ; vẽ thêm hai bán kính. */
export function addSector(sc: GeoScene, o: string, a: string, b: string, part: number): GeoScene | null {
  const c = addCircleOf(sc, 'sector', [o, a, b], part);
  return c ? addSegment(addSegment(c, o, a, part), o, b, part) : null;
}

/** Ẩn/hiện một điểm dựng thêm cùng mọi đoạn nối nó (đỉnh của hình gốc không ẩn được). */
export function toggleHidden(sc: GeoScene, name: string): GeoScene {
  if (!sc.pts[name] || sc.edges.some((e) => e.includes(name))) return sc;
  const h = sc.hiddenPts ?? [];
  return {...sc, hiddenPts: h.includes(name) ? h.filter((x) => x !== name) : [...h, name]};
}

/** Đường trung bình: M, N là trung điểm hai cạnh kề nhau của tam giác (a-b và a-c, a là đỉnh chung), nối MN. */
export function addMidline(sc: GeoScene, a: string, b: string, c: string, part: number): {scene: GeoScene; names: [string, string]} {
  const first = addMidpoint(sc, a, b, part);
  const second = addMidpoint(first.scene, a, c, part);
  return {scene: addSegment(second.scene, first.name, second.name, part), names: [first.name, second.name]};
}

/** Các điểm kéo được trên cạnh: tên, hai đầu cạnh. */
export function draggablePoints(sc: GeoScene): {name: string; a: string; b: string}[] {
  return Object.entries(sc.defs ?? {})
    .filter(([n, d]) => d.k === 'seg' && !d.fix && !!sc.pts[n] && sc.order.includes(n))
    .map(([n, d]) => ({name: n, a: (d as Extract<GeoDef, {k: 'seg'}>).a, b: (d as Extract<GeoDef, {k: 'seg'}>).b}));
}

/** Đặt vị trí điểm trên cạnh (t ∈ (0,1)) và tính lại các điểm phụ thuộc (chân đường vuông góc, thiết diện tự theo khi vẽ). */
export function setPointT(sc: GeoScene, name: string, t: number): GeoScene {
  const d = sc.defs?.[name];
  if (!d || d.k !== 'seg' || d.fix) return sc;
  // điểm trên tia đối (t > 1, vd. "trên tia đối của tia BA lấy C") vẫn ở ngoài đoạn khi kéo
  const tt = d.t > 1 ? Math.min(6, Math.max(1.05, t)) : d.t < 0 ? Math.max(-5, Math.min(-0.05, t)) : Math.min(0.98, Math.max(0.02, t));
  return applyDefs({...sc, defs: {...sc.defs, [name]: {...d, t: tt}}});
}

// ------------------------------------------------------------------ đo (đơn vị: cạnh a = 1)
/** Độ dài dạng a√k/m khi gọn được, ngược lại số thập phân. */
export function fmtLen(x: number): string {
  if (x < 1e-9) return '0';
  for (const den of [1, 2, 3, 4]) {
    const k = x * x * den * den;
    const kr = Math.round(k);
    if (kr > 0 && kr <= 200 && Math.abs(k - kr) < 1e-6) {
      const root = Math.round(Math.sqrt(kr));
      if (root * root === kr) {
        const num = root === 1 ? 'a' : `${root}a`;
        return den === 1 ? num : `${num}/${den}`;
      }
      return den === 1 ? `a√${kr}` : `a√${kr}/${den}`;
    }
  }
  return `${+x.toFixed(2)}a`;
}

export function measureDistance(sc: GeoScene, a: string, b: string): string {
  const P = sc.pts[a];
  const Q = sc.pts[b];
  if (!P || !Q) return '';
  const d = Math.hypot(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]);
  return `${a}${b} = ${fmtLen(d)} (≈ ${+d.toFixed(3)}a)`;
}

/** Góc ∠(a v c) tại đỉnh v, tính bằng độ. */
export function measureAngle(sc: GeoScene, a: string, v: string, c: string): string {
  const A = sc.pts[a];
  const V = sc.pts[v];
  const C = sc.pts[c];
  if (!A || !V || !C) return '';
  const u = sub(A, V);
  const w = sub(C, V);
  const lu = Math.hypot(u[0], u[1], u[2]);
  const lw = Math.hypot(w[0], w[1], w[2]);
  if (lu < 1e-9 || lw < 1e-9) return '';
  const deg = (Math.acos(Math.max(-1, Math.min(1, dot(u, w) / (lu * lw)))) * 180) / Math.PI;
  return `∠${a}${v}${c} = ${+deg.toFixed(1)}°`;
}

/** nhãn độ dài sang LaTeX: "2,5 cm" → "$2{,}5$\\,cm", "a√2" → "$a\\sqrt{2}$" */
const texLength = (l: string): string => {
  const [, num, unit] = /^(.*?)(?: (mm|cm|dm|km|m))?$/u.exec(l)!;
  return `$${num.replace(/√(\d+)/g, '\\sqrt{$1}').replace(/,/g, '{,}').replace(/−/g, '-')}$${unit ? `\\,${unit}` : ''}`;
};

// ------------------------------------------------------------------ xuất mã TikZ (nét đứt theo chuẩn SGK)
export function toTikz(sc: GeoScene, upTo: number): string {
  const fig = renderScene(sc, upTo);
  const S = 50; // px → cm
  const xy = (p: {x: number; y: number}) => `(${(p.x / S).toFixed(2)},${(-p.y / S).toFixed(2)})`;
  const pt = (i: number) => xy(fig.verts[i]);
  const lines: string[] = ['\\begin{tikzpicture}[line join=round]'];
  fig.verts.forEach((_, i) => lines.push(`  \\coordinate (P${i}) at ${pt(i)};`));
  for (const e of fig.edges) {
    if (e.tint) lines.push(`  \\definecolor{c${e.tint.slice(1)}}{HTML}{${e.tint.slice(1)}}`);
    const opt = [e.hidden ? 'dashed' : '', e.tint ? `c${e.tint.slice(1)},very thick` : e.aux ? 'blue' : ''].filter(Boolean).join(',');
    lines.push(`  \\draw${opt ? `[${opt}]` : ''} (P${e.a}) -- (P${e.b});`);
  }
  for (const poly of fig.polys) lines.push(`  \\fill[blue,opacity=0.15] ${poly.map((i) => `(P${i})`).join(' -- ')} -- cycle;`);
  // đường tròn, cung: hình phẳng trọn vòng thì \\draw circle, còn lại (nhìn nghiêng, cung) theo điểm mẫu
  for (const c of fig.curves ?? []) {
    const [n, p0, half] = [c.pts.length, c.pts[0], c.pts[Math.floor(c.pts.length / 2)]];
    const mid = {x: (p0.x + half.x) / 2, y: (p0.y + half.y) / 2};
    const R = Math.hypot(p0.x - mid.x, p0.y - mid.y);
    const whole = n > 8 && Math.hypot(p0.x - c.pts[n - 1].x, p0.y - c.pts[n - 1].y) < 1 && c.pts.every((p) => Math.abs(Math.hypot(p.x - mid.x, p.y - mid.y) - R) < 1);
    const opt = c.dashed ? '[dashed]' : '';
    lines.push(whole ? `  \\draw${opt} ${xy(mid)} circle (${(R / S).toFixed(2)});` : `  \\draw${opt} plot[smooth] coordinates {${c.pts.filter((_, i) => i % 4 === 0 || i === n - 1).map(xy).join(' ')}};`);
  }
  for (const l of fig.decor?.lens ?? []) {
    if (l.line) lines.push(`  \\draw[thin] ${xy(l.line[0])} -- ${xy(l.line[1])};`);
    if (l.span) lines.push(`  \\draw[|-|,thin] ${xy(l.span[0])} -- ${xy(l.span[1])};`);
    lines.push(`  \\node at ${xy(l.at)} {${texLength(l.text)}};`);
  }
  fig.labels.forEach((l, i) => {
    if (l) lines.push(`  \\node[above right] at (P${i}) {$${l.replace(/≡/g, '\\equiv ')}$};`);
  });
  lines.push('\\end{tikzpicture}');
  return lines.join('\n');
}

// ------------------------------------------------------------------ nét vẽ tay đã nhận dạng → đề dựng hình (để có đủ dụng cụ của tầng 2)
const fmtDim = (v: number | undefined, d = 2) => `${+(v && v > 0 ? v : d).toFixed(1)}`;

/** Hình dựng của một khối vẽ tay: đề cho bộ dựng hình + góc nhìn xoay tự do (phép chiếu vuông góc) khi hình vẽ không theo góc SGK. */
export interface SolidFigure {
  text: string;
  rot?: {yaw: number; pitch: number};
  /** cả hình người vẽ nghiêng (rad, ngược chiều kim đồng hồ): hình dựng nghiêng đúng như vậy (`GeoScene.roll`) */
  roll?: number;
}

/** nghiêng dưới 3° coi là run tay: dựng thẳng */
const keepRoll = (r: number) => (Math.abs(r) >= 3 * (Math.PI / 180) ? {roll: +r.toFixed(4)} : {});

type SolidWireIn = {verts: {x: number; y: number}[]; edges: [number, number][]};

/** Khối nhận dạng từ nét vẽ tay → câu mô tả mà bộ dựng hình hiểu; null nếu chưa có hình dựng tương ứng (bát diện, lăng trụ lục giác…). */
export function problemTextForSolid(kind: string, dims: {a?: number; b?: number; c?: number; h?: number} = {}, wire?: SolidWireIn): string | null {
  return solidFigureFromSketch(kind, dims, wire)?.text ?? null;
}

/**
 * Khối vẽ tay → hình dựng ĐÚNG loại khối đã nhận ra (hình hộp chữ nhật thì ba cạnh tại một đỉnh vuông góc, cạnh đối song song bằng nhau…),
 * giữ dáng và tỉ lệ người vẽ khi được: góc SGK nếu hình vẽ theo phép chiếu xiên, ngược lại góc nhìn xoay tự do khớp hình vẽ (`rot`).
 */
export function solidFigureFromSketch(kind: string, dims: {a?: number; b?: number; c?: number; h?: number} = {}, wire?: SolidWireIn): SolidFigure | null {
  const drawn = wire ? solidFigureFromWire(kind, wire) : null;
  if (drawn) return drawn;
  const text = templateSolidText(kind, dims);
  return text ? {text} : null;
}

/** Tên hình sẽ dựng ra từ khối vẽ tay (cùng đường với `solidFigureFromSketch`): nhãn nhận dạng luôn khớp hình dựng; null nếu không dựng được cảnh. */
export function sketchSolidTitle(sk: {kind: string; dims?: {a?: number; b?: number; c?: number; h?: number}; wire?: SolidWireIn}): string | null {
  const fig = solidFigureFromSketch(sk.kind, sk.dims ?? {}, sk.wire);
  return fig ? buildScene(fig.text).scene?.title ?? null : null;
}

/** Tên hình sẽ dựng ra từ hình phẳng vẽ tay (cùng đường với Vẽ hình: `planeTextWithCoords`); null nếu không dựng được cảnh. */
export function sketchPlaneTitle(pl: {kind: string; title: string; vertices2D: [number, number][]}): string | null {
  const text = planeTextWithCoords(pl.kind, pl.vertices2D, pl.title);
  return text ? buildScene(text).scene?.title ?? null : null;
}

function templateSolidText(kind: string, dims: {a?: number; b?: number; c?: number; h?: number}): string | null {
  switch (kind) {
    case 'cube':
      return "hình lập phương ABCD.A'B'C'D' cạnh a";
    case 'box':
      return `hình hộp chữ nhật ABCD.A'B'C'D' có AB = ${fmtDim(dims.a)}, AD = ${fmtDim(dims.b)}, AA' = ${fmtDim(dims.c)}`;
    case 'pyramid4':
      return 'hình chóp tứ giác đều S.ABCD cạnh đáy a';
    case 'pyramid3':
      return 'tứ diện đều ABCD cạnh a';
    case 'prism3':
      return "lăng trụ tam giác đều ABC.A'B'C' cạnh đáy a";
    default:
      return null;
  }
}

/**
 * Chóp / lăng trụ vẽ tay → đề GIỮ dáng người vẽ (không thay bằng hình mẫu "đều"): đỉnh chóp vẽ thẳng đứng trên một đỉnh đáy → cạnh bên
 * vuông góc đáy tại đỉnh đó; chiều cao (chóp, lăng trụ) theo tỉ lệ với cạnh đáy trên hình vẽ. Tọa độ màn hình: y hướng xuống.
 */
function solidFigureFromWire(kind: string, w: SolidWireIn): SolidFigure | null {
  if (kind === 'box' || kind === 'cube') return prismFigureFromWire(w, 4, true);
  const text = solidTextFromWire(kind, w);
  return text ? {text} : null;
}

function solidTextFromWire(kind: string, w: SolidWireIn): string | null {
  const V = w.verts;
  const deg = V.map((_, i) => w.edges.filter((e) => e.includes(i)).length);
  const r1 = (x: number) => `${+x.toFixed(1)}`.replace('.', ',');
  if (kind === 'pyramid4' || kind === 'pyramid3') {
    const nb = kind === 'pyramid4' ? 4 : 3;
    if (V.length !== nb + 1) return null;
    // đỉnh chóp: bậc lớn nhất, hòa thì điểm cao nhất
    const apex = V.map((_, i) => i).sort((i, j) => deg[j] - deg[i] || V[i].y - V[j].y)[0];
    const base = V.map((_, i) => i).filter((i) => i !== apex);
    const xs = base.map((i) => V[i].x);
    const width = Math.max(...xs) - Math.min(...xs);
    const baseY = Math.max(...base.map((i) => V[i].y));
    const top = V[apex];
    if (width < 1e-6 || top.y >= Math.min(...base.map((i) => V[i].y))) return null;
    // đỉnh đáy ngay dưới đỉnh chóp (nét gần thẳng đứng) → SA ⊥ đáy
    const under = base.filter((i) => w.edges.some((e) => e.includes(i) && e.includes(apex)) && Math.abs(V[i].x - top.x) < 0.08 * width).sort((i, j) => V[j].y - V[i].y)[0];
    const a = 2;
    if (under !== undefined) {
      const h = ((V[under].y - top.y) / width) * a;
      const bn = kind === 'pyramid4' ? 'ABCD' : 'ABC';
      return `hình chóp S.${bn} có đáy ${bn} là ${kind === 'pyramid4' ? 'hình vuông' : 'tam giác đều'} cạnh ${a}, SA vuông góc với đáy, SA = ${r1(Math.min(6, Math.max(0.6, h)))}`;
    }
    const h = Math.min(6, Math.max(0.6, ((baseY - top.y) / width) * a * 0.9));
    return kind === 'pyramid4' ? `hình chóp tứ giác đều S.ABCD cạnh đáy ${a}, chiều cao ${r1(h)}` : `hình chóp tam giác đều S.ABC cạnh đáy ${a}, chiều cao ${r1(h)}`;
  }
  if (kind === 'box' || kind === 'cube') return prismFigureFromWire(w, 4, true)?.text ?? null;
  const drawn = kind === 'prism3' ? prismFigureFromWire(w, 3, false)?.text ?? null : null;
  if (drawn) return drawn;
  if (kind === 'prism3' && V.length === 6) {
    // cạnh bên: 3 cạnh gần song song cùng hướng (dài nhất theo phương chung); chiều cao theo tỉ lệ với bề ngang đáy
    const ys = V.map((p) => p.y);
    const xs = V.map((p) => p.x);
    const sorted = [...V].sort((p, q) => p.y - q.y);
    const hDraw = (sorted[3].y + sorted[4].y + sorted[5].y) / 3 - (sorted[0].y + sorted[1].y + sorted[2].y) / 3;
    const width = Math.max(...xs) - Math.min(...xs);
    if (width < 1e-6 || Math.max(...ys) - Math.min(...ys) < 1e-6) return null;
    const h = Math.min(6, Math.max(0.6, (hDraw / width) * 2));
    return `lăng trụ đứng ABC.A'B'C' có đáy là tam giác đều cạnh 2, AA' = ${r1(h)}`;
  }
  return null;
}

type WP = {x: number; y: number};
/** phép chiếu xiên của bảng (như geometryProblem): (x, y, z) → (x − KX·z, y − KY·z), z dương hướng về người xem */
const PKX = 0.5 * Math.cos(Math.PI / 4);
const PKY = 0.5 * Math.sin(Math.PI / 4);

/** cấu trúc lăng trụ trong nét vẽ: mặt `base` (đủ n đỉnh) tịnh tiến theo `v` thành mặt `top`; `hidden` = chỉ số đỉnh mặt kia không vẽ (bị khuất) */
interface WirePrism {
  base: WP[];
  top: WP[];
  hidden: number | null;
  v: WP;
  spread: number;
  para: boolean;
}

function wirePrisms(w: {verts: WP[]; edges: [number, number][]}, n: 3 | 4): WirePrism[] {
  const V = w.verts;
  const adj = V.map(() => new Set<number>());
  for (const [a, b] of w.edges) if (a !== b) adj[a].add(b), adj[b].add(a);
  const xs = V.map((p) => p.x);
  const ys = V.map((p) => p.y);
  const size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const sub = (p: WP, q: WP) => ({x: p.x - q.x, y: p.y - q.y});
  const dl = (p: WP) => Math.hypot(p.x, p.y);
  const out: WirePrism[] = [];
  const seen = new Set<string>();
  for (let a = 0; a < V.length; a++)
    for (const b of adj[a])
      for (const c of adj[b])
        for (const d of n === 4 ? adj[c] : [a]) {
          const F = n === 4 ? [a, b, c, d] : [a, b, c];
          if (new Set(F).size < n || !adj[F[n - 1]].has(a)) continue;
          const key = [...F].sort((i, j) => i - j).join(',') + (n === 4 ? '|' + [Math.min(a, c), Math.max(a, c)].join(',') : '');
          if (seen.has(key)) continue;
          seen.add(key);
          const P = F.map((i) => V[i]);
          // mặt là đa giác lồi (không dẹt) trên hình chiếu
          const turns = P.map((p, i) => {
            const [q, r] = [P[(i + 1) % n], P[(i + 2) % n]];
            return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
          });
          const minTurn = 0.02 * size * size;
          if (!(turns.every((t) => t > minTurn) || turns.every((t) => t < -minTurn))) continue;
          const outs = F.map((i) => [...adj[i]].filter((j) => !F.includes(j)));
          if (outs.some((o) => o.length > 1)) continue;
          const tops = outs.map((o) => (o.length ? o[0] : null));
          const drawn = tops.filter((t): t is number => t !== null);
          if (drawn.length < 3 || new Set(drawn).size < drawn.length || n + drawn.length !== V.length) continue;
          const vs = F.map((i, k) => (tops[k] === null ? null : sub(V[tops[k]!], V[i])));
          const vv = vs.filter((x): x is WP => x !== null);
          const v = {x: vv.reduce((s0, q) => s0 + q.x, 0) / vv.length, y: vv.reduce((s0, q) => s0 + q.y, 0) / vv.length};
          if (dl(v) < 0.12 * size) continue;
          const spread = Math.max(...vv.map((q) => dl(sub(q, v)))) / dl(v);
          if (spread > 0.25) continue;
          // cạnh của mặt kia: hai đỉnh kề nhau cùng vẽ thì phải nối nhau
          if (tops.some((t, k) => t !== null && tops[(k + 1) % n] !== null && !adj[t].has(tops[(k + 1) % n]!))) continue;
          const hidden = tops.indexOf(null);
          const top = F.map((i, k) => (tops[k] === null ? {x: V[i].x + v.x, y: V[i].y + v.y} : V[tops[k]!]));
          const e = (i: number, j: number) => sub(P[j], P[i]);
          const same = (p: WP, q: WP) => dl(sub(p, q)) <= 0.25 * Math.max(dl(p), dl(q));
          out.push({base: P, top, hidden: hidden < 0 ? null : hidden, v, spread, para: n === 4 && same(e(0, 1), e(3, 2)) && same(e(1, 2), e(0, 3))});
        }
  return out;
}

// ------------------------------------------------------------------ hình hộp chữ nhật vẽ tay → hình hộp chữ nhật THẬT (không phải nét tay nắn thẳng)
const PERMS3 = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const RAD = Math.PI / 180;
const angLine = (p: WP, u: WP) => Math.acos(Math.min(1, Math.abs(p.x * u.x + p.y * u.y) / (Math.hypot(p.x, p.y) * Math.hypot(u.x, u.y) || 1)));
const rot2 = (d: WP, a: number): WP => ({x: d.x * Math.cos(a) - d.y * Math.sin(a), y: d.x * Math.sin(a) + d.y * Math.cos(a)});

/** Gauss chọn trụ cho hệ n×n; null nếu suy biến. */
function solveN(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-9) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

/**
 * Hình hộp khớp nhất (bình phương tối thiểu) các đỉnh ĐÃ VẼ của cấu trúc lăng trụ tứ giác S: đỉnh (i, j, k) = O + i·u + j·v + k·w
 * (u: đỉnh đáy 0→1, v: 0→3, w: cạnh bên). `rms`: sai lệch trung bình của nét tay so với hình hộp đó.
 */
function fitParallelepiped(S: WirePrism): {u: WP; v: WP; w: WP; rms: number} | null {
  const bits = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const rows: {a: number[]; p: WP}[] = [];
  S.base.forEach((p, i) => rows.push({a: [1, bits[i][0], bits[i][1], 0], p}));
  S.top.forEach((p, i) => {
    if (i !== S.hidden) rows.push({a: [1, bits[i][0], bits[i][1], 1], p});
  });
  const AtA = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => rows.reduce((s0, q) => s0 + q.a[r] * q.a[c], 0)));
  const sx = solveN(AtA, [0, 1, 2, 3].map((r) => rows.reduce((s0, q) => s0 + q.a[r] * q.p.x, 0)));
  const sy = solveN(AtA, [0, 1, 2, 3].map((r) => rows.reduce((s0, q) => s0 + q.a[r] * q.p.y, 0)));
  if (!sx || !sy) return null;
  const se = rows.reduce((s0, q) => {
    const x = q.a.reduce((t, a, k) => t + a * sx[k], 0);
    const y = q.a.reduce((t, a, k) => t + a * sy[k], 0);
    return s0 + (x - q.p.x) ** 2 + (y - q.p.y) ** 2;
  }, 0);
  return {u: {x: sx[1], y: sy[1]}, v: {x: sx[2], y: sy[2]}, w: {x: sx[3], y: sy[3]}, rms: Math.sqrt(se / rows.length)};
}

/** Đề hình hộp chữ nhật / lập phương theo ba độ dài thật (AB, AD, AA'); lập phương khi ba cạnh chênh ≤ `cubeTol`. */
function boxText(ab: number, ad: number, aa: number, left: boolean, cubeTol: number): string {
  const L = [ab, ad, aa];
  const tail = left ? ', vẽ lùi sang trái' : '';
  if (Math.max(...L) / Math.max(1e-9, Math.min(...L)) <= cubeTol) return `hình lập phương ABCD.A'B'C'D' cạnh a${tail}`;
  const k3 = 3 / Math.max(...L);
  const f1 = (x: number) => `${Math.max(0.3, +(x * k3).toFixed(1))}`;
  return `hình hộp chữ nhật ABCD.A'B'C'D' có AB = ${f1(ab)}, AD = ${f1(ad)}, AA' = ${f1(aa)}${tail}`;
}

/**
 * Hình hộp vẽ kiểu sách giáo khoa (chiếu xiên): ba phương ngang, đứng, xiên lùi lên phải 10°–80° (hoặc lên trái 100°–170°) → đề hình hộp chữ nhật
 * theo số đo trên hình vẽ (cạnh lùi vẽ rút ngắn một nửa). `dirs`: ba cạnh tại một đỉnh (y hướng lên); `code[k]`: đỉnh khuất nằm ở đầu kia cạnh k.
 */
function sgkBoxText(dirs: WP[], code: boolean[] | null): string | null {
  const lineDeg = (d: WP) => ((Math.atan2(d.y, d.x) * 180) / Math.PI + 180) % 180;
  const AXH = 15 * RAD;
  for (const sx of [1, -1] as const) {
    const ok = (d: WP, ax: number) => (ax === 0 ? angLine(d, {x: 1, y: 0}) <= AXH : ax === 1 ? angLine(d, {x: 0, y: 1}) <= AXH : sx === 1 ? lineDeg(d) >= 10 && lineDeg(d) <= 80 : lineDeg(d) >= 100 && lineDeg(d) <= 170);
    const fit = PERMS3.find((pm) => pm.every((ax, k) => ok(dirs[k], ax)));
    if (!fit) continue;
    // đỉnh khuất của hình hộp đặt theo trục: ở phía sau (z nhỏ), dưới (y nhỏ), bên trái (x nhỏ) khi lùi lên phải / bên phải khi lùi lên trái;
    // neg[k]: cạnh thứ k (từ đỉnh đầu của đáy) hướng về phía đỉnh khuất
    const neg = dirs.map((d, k) => (fit[k] === 0 ? sx * d.x < 0 : fit[k] === 1 ? d.y < 0 : sx * d.x + d.y > 0));
    if (code && !code.every((c, k) => c === neg[k])) continue;
    // số đo thật: cạnh ngang (AB), cạnh đứng (AA') đúng như vẽ; cạnh lùi (AD) gấp đôi độ dài vẽ (phép chiếu xiên rút ngắn một nửa)
    const [ab, aa, ad] = [0, 1, 2].map((ax) => {
      const k = fit.indexOf(ax);
      return Math.hypot(dirs[k].x, dirs[k].y) / (ax === 2 ? 0.5 : 1);
    });
    // lập phương: mặt trước vuông (lệch ≤ 12%), cạnh lùi xấp xỉ cạnh (người vẽ rút ngắn chiều sâu không đều nên cho rộng)
    const side = (ab + aa) / 2;
    const left = sx === -1;
    if (Math.max(ab, aa) / Math.min(ab, aa) <= 1.12 && ad / side >= 0.65 && ad / side <= 1.5) return `hình lập phương ABCD.A'B'C'D' cạnh a${left ? ', vẽ lùi sang trái' : ''}`;
    return boxText(ab, ad, aa, left, 1);
  }
  return null;
}

/** Hướng trên hình (y lên) và độ sâu (+ về phía người xem) của trục tọa độ `ax` khi xoay tự do (yaw, pitch): cùng phép quay với `makeProjector`. */
function axisView(ax: number, yaw: number, pitch: number): {x: number; y: number; z: number} {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const p = [ax === 0 ? 1 : 0, ax === 1 ? 1 : 0, ax === 2 ? 1 : 0];
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;
  return {x: x1, y: p[1] * cp - z1 * sp, z: p[1] * sp + z1 * cp};
}

interface OrthoBoxFit {
  yaw: number;
  pitch: number;
  roll: number;
  /** trục tọa độ (0 = x: AB, 1 = y: AA', 2 = z: AD) ứng với cạnh vẽ thứ k */
  pm: number[];
  /** độ dài thật của cạnh vẽ thứ k */
  len: number[];
  /** sai lệch hướng lớn nhất (rad) giữa cạnh vẽ và cạnh của hình hộp chữ nhật dựng ra */
  max: number;
  score: number;
}

/**
 * Hình hộp CHỮ NHẬT nào, nhìn theo phép chiếu vuông góc (xoay tự do của bảng: cạnh đứng luôn đứng), cho đúng ba hướng cạnh đã vẽ (đẳng cự, nhìn chếch,
 * "hai điểm tụ"…). Hình vẽ nghiêng cả khối thì dựng thẳng lại (`roll`). Giữ đúng đỉnh khuất người vẽ bỏ trống; không biết thì nhìn từ trên xuống.
 */
function orthoBoxFit(dirs: WP[], code: boolean[] | null): OrthoBoxFit | null {
  const dl = dirs.map((d) => Math.hypot(d.x, d.y));
  // `w`: phạt độ nghiêng (chỉ để chọn cách hiểu khi hòa; tinh chỉnh lần cuối gần như không phạt để độ nghiêng đúng như vẽ)
  const evalAt = (roll: number, yaw: number, pitch: number, pm: number[], w = 0.15): OrthoBoxFit | null => {
    if (Math.abs(pitch) > 85 * RAD || Math.abs(roll) > 40 * RAD) return null;
    let err = 0;
    let max = 0;
    const len: number[] = [];
    for (let k = 0; k < 3; k++) {
      const d = rot2(dirs[k], -roll);
      const u = axisView(pm[k], yaw, pitch);
      const lu = Math.hypot(u.x, u.y);
      // trục gần như chĩa vào mắt người xem: cạnh đó phải dài vô lí mới hiện ra như vẽ
      if (lu < 0.22) return null;
      const c = (d.x * u.x + d.y * u.y) / (lu * dl[k]);
      const ang = Math.acos(Math.min(1, Math.abs(c)));
      err += ang * ang;
      max = Math.max(max, ang);
      len.push(dl[k] / lu);
      // cạnh k đi ra xa người xem → đỉnh khuất ở đầu kia cạnh đó
      if (code && code[k] !== ((c >= 0 ? 1 : -1) * u.z < 0)) return null;
    }
    return {yaw, pitch, roll, pm, len, max, score: err + w * roll * roll + (!code && pitch < 0 ? 1e-3 : 0)};
  };
  const seeds: OrthoBoxFit[] = [];
  for (const pm of PERMS3)
    for (let r = -36; r <= 36; r += 6)
      for (let y = -180; y < 180; y += 6)
        for (let p = -84; p <= 84; p += 6) {
          const f = evalAt(r * RAD, y * RAD, p * RAD, pm);
          if (f) seeds.push(f);
        }
  seeds.sort((a, b) => a.score - b.score);
  const descend = (s0: OrthoBoxFit, w: number, step0: number) => {
    let cur = s0;
    for (let step = step0; step > 0.02 * RAD; ) {
      let moved = false;
      for (const key of ['roll', 'yaw', 'pitch'] as const)
        for (const sg of [1, -1]) {
          const q = {roll: cur.roll, yaw: cur.yaw, pitch: cur.pitch};
          q[key] += sg * step;
          const f = evalAt(q.roll, q.yaw, q.pitch, cur.pm, w);
          if (f && f.score < cur.score - 1e-12) {
            cur = f;
            moved = true;
          }
        }
      if (!moved) step /= 2;
    }
    return cur;
  };
  let best: OrthoBoxFit | null = null;
  for (const s0 of seeds.slice(0, 8)) {
    const cur = descend(s0, 0.15, 3 * RAD);
    if (!best || cur.score < best.score) best = cur;
  }
  if (!best) return null;
  // cách hiểu đã chọn (điểm có phạt nghiêng): tinh chỉnh lại gần như không phạt để độ nghiêng và góc nhìn đúng như hình vẽ
  const start = evalAt(best.roll, best.yaw, best.pitch, best.pm, 1e-4);
  const fine = start ? descend(start, 1e-4, 2 * RAD) : null;
  return fine && fine.max <= best.max + 1e-9 ? {...fine, score: best.score} : best;
}

/**
 * Kết quả khớp → đề "hình hộp chữ nhật ABCD.A'B'C'D' có AB, AD, AA'" (lập phương khi ba cạnh thật chênh ≤ 15%) + góc nhìn `rot`.
 * Hình hộp có bốn cách đặt tên ABCD trên mặt đáy (quay 90° quanh trục đứng, đổi AB ↔ AD) cho cùng một hình: chọn cách để A ở góc trước, bên trái.
 */
function orthoBoxFigure(o: OrthoBoxFit): SolidFigure {
  const L = [0, 1, 2].map((ax) => o.len[o.pm.indexOf(ax)]);
  const cube = Math.max(...L) / Math.min(...L) <= 1.15;
  const outline = (yaw: number, a: number, b: number) => {
    const [X, Y, Z] = [0, 1, 2].map((ax) => axisView(ax, yaw, o.pitch));
    // (i, j, k) = (AB, AD, AA'): thứ tự A B C D A' B' C' D' như bộ dựng hình (AB theo +x, AD theo −z, AA' theo +y)
    const fixed = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]].map(([i, j, k]) => ({
      x: i * a * X.x - j * b * Z.x + k * L[1] * Y.x,
      y: i * a * X.y - j * b * Z.y + k * L[1] * Y.y,
    }));
    const c = {x: fixed.reduce((s0, p) => s0 + p.x, 0) / 8, y: fixed.reduce((s0, p) => s0 + p.y, 0) / 8};
    return {pts: fixed.map((p) => ({x: p.x - c.x, y: p.y - c.y})), X, Z};
  };
  const ref = outline(o.yaw, L[0], L[2]).pts;
  const size = Math.max(...ref.map((p) => Math.hypot(p.x, p.y)), 1e-9);
  let pick = {yaw: o.yaw, a: L[0], b: L[2], score: Infinity};
  for (let q = 0; q < 4; q++) {
    const yaw = o.yaw + (q * Math.PI) / 2;
    const [a, b] = q % 2 ? [L[2], L[0]] : [L[0], L[2]];
    const ol = outline(yaw, a, b);
    // cùng một hình trên bảng (chỉ đổi tên đỉnh)
    if (!ol.pts.every((p) => ref.some((r) => Math.hypot(r.x - p.x, r.y - p.y) <= 1e-6 * size))) continue;
    // A ở góc trước: mặt bên trái (pháp tuyến −x) và mặt trước (+z) đều thấy; rồi A càng ở bên trái càng tốt
    const front = (-ol.X.z > 1e-9 ? 0 : 1) + (ol.Z.z > 1e-9 ? 0 : 1);
    const score = front * 10 + ol.pts[0].x / size;
    if (score < pick.score) pick = {yaw, a, b, score};
  }
  const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
  const text = cube ? "hình lập phương ABCD.A'B'C'D' cạnh a" : boxText(pick.a, pick.b, L[1], false, 1);
  return {text, rot: {yaw: +wrap(pick.yaw).toFixed(4), pitch: +o.pitch.toFixed(4)}, ...keepRoll(o.roll)};
}

/** Hình hộp vẽ tay không khớp góc nhìn nào: vẫn dựng hình hộp chữ nhật (góc SGK), cạnh đứng nhất là AA', ngang nhất là AB, còn lại là cạnh lùi AD. */
function looseBoxText(dirs: WP[]): string {
  const dl = dirs.map((d) => Math.hypot(d.x, d.y));
  const kv = [0, 1, 2].sort((i, j) => angLine(dirs[i], {x: 0, y: 1}) - angLine(dirs[j], {x: 0, y: 1}))[0];
  const kh = [0, 1, 2].filter((k) => k !== kv).sort((i, j) => angLine(dirs[i], {x: 1, y: 0}) - angLine(dirs[j], {x: 1, y: 0}))[0];
  const kd = 3 - kv - kh;
  const left = dirs[kd].x * dirs[kd].y < 0;
  return boxText(dl[kh], 2 * dl[kd], dl[kv], left, 1.12);
}

/**
 * Ba cạnh tại một đỉnh của hình hộp vẽ tay (y hướng lên) → hình hộp chữ nhật / lập phương THẬT, giữ dáng người vẽ:
 * (1) góc SGK như vẽ; (2) phép chiếu vuông góc với góc nhìn xoay tự do (đẳng cự, nhìn chếch); (3) góc SGK cho hình vẽ cả khối nghiêng;
 * (4) không khớp gì: góc SGK, số đo theo độ dài nét. Hình vẽ nghiêng (2, 3) giữ đúng độ nghiêng qua `roll`.
 */
function rectBoxFigure(dirs: WP[], code: boolean[] | null): SolidFigure | null {
  if (dirs.some((d) => !(Math.hypot(d.x, d.y) > 1e-6))) return null;
  const sgk = sgkBoxText(dirs, code);
  if (sgk) return {text: sgk};
  const o = orthoBoxFit(dirs, code);
  const orthoOk = !!o && o.max <= 10 * RAD;
  // hình vẽ kiểu SGK nhưng cả hình nghiêng: góc SGK nghiêng đúng như vẽ (cùng thang điểm với phép chiếu vuông góc: lệch trục² + 0,15·góc nghiêng²)
  let tilted: {text: string; score: number; roll: number; e: number} | null = null;
  for (let r = -30; r <= 30; r += 0.5) {
    const d = dirs.map((x) => rot2(x, -r * RAD));
    const t = sgkBoxText(d, code);
    if (!t) continue;
    const e = Math.max(Math.min(...d.map((x) => angLine(x, {x: 1, y: 0}))), Math.min(...d.map((x) => angLine(x, {x: 0, y: 1}))));
    const score = e * e + 0.15 * (r * RAD) ** 2;
    if (!tilted || score < tilted.score) tilted = {text: t, score, roll: r * RAD, e};
  }
  // độ nghiêng của hình: góc làm hai phương ngang, đứng của mặt trước thẳng nhất (không phạt), trong vùng cách hiểu SGK đã chọn
  if (tilted)
    for (let r = -30; r <= 30; r += 0.25) {
      const d = dirs.map((x) => rot2(x, -r * RAD));
      const e = Math.max(Math.min(...d.map((x) => angLine(x, {x: 1, y: 0}))), Math.min(...d.map((x) => angLine(x, {x: 0, y: 1}))));
      if (e < tilted.e - 1e-9 && sgkBoxText(d, code) === tilted.text) tilted = {...tilted, roll: r * RAD, e};
    }
  // hòa thì ưu tiên góc SGK (hình biểu diễn quen thuộc của sách); hình đẳng cự / nhìn chếch không cần dựng thẳng thì phép chiếu vuông góc thắng rõ
  if (tilted && (!orthoOk || tilted.score <= o!.score + 0.005)) return {text: tilted.text, ...keepRoll(tilted.roll)};
  if (orthoOk) return orthoBoxFigure(o!);
  return {text: looseBoxText(dirs)};
}

/**
 * Hình hộp / lăng trụ (đáy tam giác, tứ giác) vẽ tay → đề kèm TỌA ĐỘ không gian dựng lại ĐÚNG hình đã vẽ (cùng hình chiếu trên bảng): đáy giữ
 * dạng người vẽ (không ép thành hình chữ nhật / tam giác đều), cạnh bên song song và bằng nhau, đỉnh khuất đúng đỉnh người vẽ bỏ trống.
 * - cạnh bên vẽ theo phương ngang / đứng / xiên 45° (khớp phương khuất đúng) → lăng trụ đứng (cạnh bên vuông góc đáy), ngược lại → lăng trụ xiên;
 * - đáy là hình bình hành → hình hộp; hình hộp chữ nhật vẽ kiểu sách giáo khoa (mặt trước cạnh ngang + đứng, cạnh lùi xiên lên phải / trái)
 *   → đề "hình hộp chữ nhật / lập phương" theo số đo trên hình vẽ.
 * - `rectBox` (bộ nhận dạng đã gọi là hình hộp chữ nhật / lập phương): hình vẽ khớp một hình hộp (sai số nét tay ≤ 16% cạnh ngắn nhất, không phải
 *   lăng trụ cố ý) thì LUÔN dựng hình hộp
 *   chữ nhật / lập phương thật (`rectBoxFigure`), không còn "hình hộp" tổng quát lấy nguyên tọa độ nét tay (đáy hình bình hành, không vuông).
 * null: không tách được cấu trúc lăng trụ (dùng đề mẫu như cũ).
 */
function prismFigureFromWire(w: {verts: WP[]; edges: [number, number][]}, n: 3 | 4, rectBox: boolean): SolidFigure | null {
  const all = wirePrisms(w, n);
  if (!all.length) return null;
  const angTo = (p: WP, u: WP) => Math.acos(Math.min(1, Math.abs(p.x * u.x + p.y * u.y) / (Math.hypot(p.x, p.y) * Math.hypot(u.x, u.y) || 1)));
  // tọa độ toán học: y hướng lên
  const M = (p: WP): WP => ({x: p.x, y: -p.y});
  // ba trục trên hình chiếu: ngang, đứng, xiên 45° (lùi lên phải khi sx = 1, lùi lên trái khi sx = −1: bảng vẽ được cả hai hướng)
  const axes = (sx: 1 | -1): WP[] => [{x: 1, y: 0}, {x: 0, y: 1}, {x: sx * Math.SQRT1_2, y: Math.SQRT1_2}];
  const LIM = (20 * Math.PI) / 180;
  if (n === 4 && rectBox) {
    // hình hộp vẽ tay (kể cả nét lệch: cạnh lùi dài ngắn khác nhau, mặt trước hơi méo): khớp bình phương tối thiểu một hình hộp O + i·u + j·v + k·w.
    // Lăng trụ CỐ Ý (đáy tứ giác bất kì, cạnh bên song song bằng nhau): khớp lăng trụ (đáy tự do + một véc-tơ cạnh bên) tốt hơn hẳn khớp hình hộp
    // (tỉ số sai số ≤ 0,4 trên hình vẽ thật; nét ẩu của hình hộp cho ≥ 0,7 vì sai lệch rải đều mọi cạnh) → giữ lăng trụ như người vẽ.
    const fits = all.map((S) => ({S, f: fitParallelepiped(S)})).filter((x): x is {S: WirePrism; f: NonNullable<ReturnType<typeof fitParallelepiped>>} => !!x.f);
    const best = fits.sort((p, q) => p.f.rms - q.f.rms)[0];
    const edge = best ? Math.min(...[best.f.u, best.f.v, best.f.w].map((q) => Math.hypot(q.x, q.y))) : 0;
    const prismRms = (S: WirePrism) => {
      const lat = S.top.flatMap((t, i) => (i === S.hidden ? [] : [{x: t.x - S.base[i].x, y: t.y - S.base[i].y}]));
      const m = {x: lat.reduce((s0, q) => s0 + q.x, 0) / lat.length, y: lat.reduce((s0, q) => s0 + q.y, 0) / lat.length};
      return Math.sqrt(lat.reduce((s0, q) => s0 + (q.x - m.x) ** 2 + (q.y - m.y) ** 2, 0) / (S.base.length + lat.length));
    };
    const rel = best && edge > 1e-6 ? best.f.rms / edge : Infinity;
    const deliberatePrism = !!best && rel > 0.04 && Math.min(...all.map(prismRms)) < 0.55 * best.f.rms;
    if (best && rel <= 0.16 && !deliberatePrism) {
      const S = best.S;
      const code = S.hidden === null ? null : [S.hidden === 1 || S.hidden === 2, S.hidden === 2 || S.hidden === 3, true];
      const fig = rectBoxFigure([M(best.f.u), M(best.f.v), M(best.f.w)], code);
      if (fig) return fig;
    }
  }
  // lăng trụ có đáy không phải hình bình hành: chỉ một cặp mặt tịnh tiến thật (cặp mặt bên cũng có thể lọt ngưỡng khi đáy gần hình bình hành → lấy cặp lệch ít nhất)
  const prisms = all.filter((p) => !p.para && p.spread <= 0.2).sort((p, q) => p.spread - q.spread);
  let S: WirePrism;
  if (prisms.length) S = prisms[0];
  else {
    // hình hộp: mọi cặp mặt đều tịnh tiến → đáy là cặp có cạnh bên gần phương đứng nhất (AA' đứng, quy ước sách giáo khoa)
    const best = Math.min(...all.map((p) => p.spread));
    S = all.filter((p) => p.spread <= best + 0.08).sort((p, q) => angTo(M(p.v), {x: 0, y: 1}) - angTo(M(q.v), {x: 0, y: 1}))[0];
    // hình hộp chữ nhật vẽ kiểu sách giáo khoa → đề "hình hộp chữ nhật" theo số đo trên hình vẽ
    const avg = (p: WP, q: WP): WP => ({x: (p.x + q.x) / 2, y: (p.y + q.y) / 2});
    const d2 = (i: number, j: number) => ({x: S.base[j].x - S.base[i].x, y: S.base[j].y - S.base[i].y});
    const code = S.hidden === null ? null : [S.hidden === 1 || S.hidden === 2, S.hidden === 2 || S.hidden === 3, true];
    const sgk = sgkBoxText([M(avg(d2(0, 1), d2(3, 2))), M(avg(d2(0, 3), d2(1, 2))), M(S.v)], code);
    if (sgk) return {text: sgk};
  }
  const v = M(S.v);
  const lv = Math.hypot(v.x, v.y);
  const B = S.base.map(M);
  // cạnh bên dựng thẳng theo một trục (lăng trụ đứng) khi phương vẽ gần trục đó và mặt chứa đỉnh khuất đúng là mặt ở phía sau
  // (mặt +x thấy được khi lùi lên phải, mặt −x khi lùi lên trái; mặt trên luôn thấy; mặt trước z lớn)
  type Fit = {ax: number; sx: 1 | -1; ang: number; front: boolean};
  const fits: Fit[] = ([1, -1] as const).flatMap((sx) => axes(sx).map((u, ax) => ({ax, sx, ang: angTo(v, u), front: ax === 0 ? sx * v.x > 0 : ax === 1 ? v.y > 0 : sx * v.x + v.y < 0})));
  const fit = fits.filter((f) => f.ang <= LIM && (S.hidden === null || !f.front)).sort((p, q) => p.ang - q.ang || q.sx - p.sx)[0];
  const sx = fit?.sx ?? 1;
  const KXs = sx * PKX;
  let P: [number, number, number][];
  let wv: [number, number, number];
  if (fit?.ax === 0) {
    // đáy trong mặt phẳng x = const, cạnh bên theo trục x
    P = B.map((p) => {
      const t = (B[0].x - p.x) / KXs;
      return [B[0].x, p.y + PKY * t, t];
    });
    wv = [Math.sign(v.x) * lv, 0, 0];
  } else if (fit?.ax === 1) {
    // đáy nằm ngang (y = const), cạnh bên thẳng đứng
    P = B.map((p) => {
      const t = (B[0].y - p.y) / PKY;
      return [p.x + KXs * t, B[0].y, t];
    });
    wv = [0, Math.sign(v.y) * lv, 0];
  } else {
    // đáy trong mặt phẳng hình vẽ (z = 0): cạnh bên theo trục z (xiên 45°), hoặc xiên đúng như vẽ, mặt kia ở phía sau nếu có đỉnh khuất
    P = B.map((p) => [p.x, p.y, 0]);
    const back = sx * v.x + v.y > 0;
    const t = (fit ? (back ? -1 : 1) : S.hidden !== null || back ? -1 : 1) * 2 * lv;
    wv = fit ? [0, 0, t] : [v.x + KXs * t, v.y + PKY * t, t];
  }
  const Q = P.map((p) => [p[0] + wv[0], p[1] + wv[1], p[2] + wv[2]] as [number, number, number]);
  // ABCD: mặt dưới khi cạnh bên gần phương đứng, ngược lại mặt ở phía trước; A ở góc dưới-trái, thứ tự ngược chiều kim đồng hồ
  const depth = (ps: [number, number, number][]) => ps.reduce((s0, p) => s0 + KXs * p[0] + PKY * p[1] + p[2], 0);
  const upright = angTo(v, {x: 0, y: 1}) <= Math.PI / 4;
  const swap = upright ? v.y < 0 : depth(Q) > depth(P);
  let [lo, hi] = swap ? [Q, P] : [P, Q];
  const pr = (p: [number, number, number]) => ({x: p[0] - KXs * p[2], y: p[1] - PKY * p[2]});
  const area = lo.reduce((s0, p, i) => {
    const [a, b] = [pr(p), pr(lo[(i + 1) % n])];
    return s0 + a.x * b.y - b.x * a.y;
  }, 0);
  if (area < 0) [lo, hi] = [[...lo].reverse(), [...hi].reverse()];
  const k0 = lo.map(pr).reduce((bi, p, i, arr) => (p.x + p.y < arr[bi].x + arr[bi].y ? i : bi), 0);
  const rotA = <T,>(a: T[]) => [...a.slice(k0), ...a.slice(0, k0)];
  [lo, hi] = [rotA(lo), rotA(hi)];
  const pts = [...lo, ...hi];
  const ext = Math.max(...[0, 1].map((c) => Math.max(...pts.map((p) => pr(p)[c === 0 ? 'x' : 'y'])) - Math.min(...pts.map((p) => pr(p)[c === 0 ? 'x' : 'y']))));
  if (!(ext > 1e-6)) return null;
  const u = ext / 5;
  const o = lo[0];
  const num = (x: number) => `${+(x / u).toFixed(2) || 0}`;
  const bn = 'ABCD'.slice(0, n).split('');
  const names = [...bn, ...bn.map((x) => `${x}'`)];
  const coords = pts.map((p, i) => `${names[i]}(${num(p[0] - o[0])};${num(p[1] - o[1])};${num(p[2] - o[2])})`).join(', ');
  return {text: `${S.para ? 'hình hộp' : fit ? 'lăng trụ đứng' : 'lăng trụ'} ${bn.join('')}.${bn.map((x) => `${x}'`).join('')}, ${coords}${sx === -1 ? ', vẽ lùi sang trái' : ''}`};
}

/** Hình phẳng nhận dạng từ nét vẽ tay → câu mô tả. */
export function problemTextForPlane(kind: string): string | null {
  switch (kind) {
    case 'triangle_equilateral':
      return 'tam giác đều ABC';
    case 'triangle_right':
      return 'tam giác ABC vuông tại A';
    case 'triangle_isosceles':
      return 'tam giác ABC cân tại A';
    case 'triangle_scalene':
      return 'tam giác ABC';
    case 'square':
      return 'hình vuông ABCD';
    case 'rectangle':
      return 'hình chữ nhật ABCD';
    case 'parallelogram':
      return 'hình bình hành ABCD';
    case 'rhombus':
      return 'hình thoi ABCD';
    case 'trapezoid':
      return 'hình thang ABCD';
    case 'quadrilateral':
      return 'tứ giác ABCD';
    case 'pentagon':
      return 'ngũ giác ABCDE';
    case 'hexagon':
      return 'lục giác ABCDEF';
    case 'heptagon':
      return 'thất giác ABCDEFG';
    case 'octagon':
      return 'bát giác ABCDEFGH';
    default:
      return null;
  }
}

const SNAP_KINDS = new Set(['triangle_equilateral', 'triangle_right', 'triangle_isosceles', 'square', 'rectangle', 'rhombus', 'parallelogram']);

/**
 * Hình phẳng nhận dạng từ nét vẽ tay → đề kèm TỌA ĐỘ các đỉnh đúng như người vẽ (đã khớp ràng buộc: góc vuông, cạnh bằng nhau, song song).
 * Kết quả vẫn là cảnh GeoScene (kéo đỉnh giữ tính chất, có dụng cụ dựng) nhưng giữ tỉ lệ và hướng của hình đã vẽ, không phải hình mẫu mặc định.
 * `v2`: đỉnh theo chu trình, y hướng lên (như `SketchPlaneShape.vertices2D`). Đỉnh góc vuông / đỉnh cân được đặt làm A để khớp lời mô tả.
 * Hình thang chỉ dùng tọa độ khi tìm được cặp cạnh song song (đặt làm AB ∥ CD, nắn cho song song THẬT); không chắc thì trả đề không tọa độ.
 * `title` (tên bộ nhận dạng đã báo, VD "Tam giác vuông cân ABC", "Ngũ giác đều ABCDE"): hình dựng giữ đúng tính chất trong tên đó
 * (hai cạnh góc vuông bằng nhau; đa giác đều) — trước đây chỉ nắn theo `kind` nên tên nói "vuông cân"/"đều" mà hình thì không.
 */
export function planeTextWithCoords(kind: string, v2: [number, number][], title = ''): string | null {
  const legsEqual = kind === 'triangle_right' && /vuông cân/.test(title);
  const regular = /^(pentagon|hexagon|heptagon|octagon)$/.test(kind) && /đều/.test(title);
  const base0 = problemTextForPlane(kind);
  if (!base0) return null;
  const base = legsEqual ? 'tam giác ABC vuông cân tại A' : regular ? base0.replace(/giác /, 'giác đều ') : base0;
  const letters = base.match(/\b[A-Z]{3,8}\b/)?.[0];
  if (!letters || v2.length !== letters.length || v2.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return base;
  let verts = v2.map(([x, y]) => ({x, y}));
  let first = 0;
  if (SNAP_KINDS.has(kind)) {
    const st = snapPlane(kind as PlaneConstraintKind, verts, {legsEqual});
    verts = st.verts;
    first = st.right ?? st.apex ?? 0;
  } else if (regular) {
    verts = snapRegularPolygon(verts);
  } else if (kind === 'trapezoid' && verts.length === 4) {
    // nét tay chỉ gần song song: nắn cạnh đáy kia cho song song THẬT; không tìm được cặp song song thì đề không tọa độ
    const tz = snapTrapezoid(verts);
    if (!tz) return base;
    verts = tz.verts;
    first = tz.first;
  }
  verts = verts.map((_, i) => verts[(first + i) % verts.length]);
  const minX = Math.min(...verts.map((p) => p.x));
  const minY = Math.min(...verts.map((p) => p.y));
  const ext = Math.max(Math.max(...verts.map((p) => p.x)) - minX, Math.max(...verts.map((p) => p.y)) - minY, 1e-6);
  const k = 4 / ext;
  const r = (x: number) => `${+x.toFixed(3)}`;
  return `${base}, ${[...letters].map((nm, i) => `${nm}(${r((verts[i].x - minX) * k)};${r((verts[i].y - minY) * k)})`).join(', ')}`;
}
const sub2 = (a: {x: number; y: number}, b: {x: number; y: number}) => ({x: a.x - b.x, y: a.y - b.y});

// ------------------------------------------------------------------ đo nâng cao: khoảng cách, góc đường–mặt, nhị diện, thể tích, diện tích
const PI = Math.PI;
const cleanNum = (x: number) => `${+x.toFixed(3)}`.replace('.', ',');

/** Số dạng đẹp: p·√k/q (q ≤ 12) nếu khớp, kèm giá trị thập phân. */
export function fmtQuantity(x: number, unit: string, withPi = false): string {
  const u = withPi ? `π${unit ? ' ' + unit : ''}`.trim() : unit;
  const val = withPi ? x / PI : x;
  const tail = `${u ? ' ' + u : ''}`;
  for (let q = 1; q <= 12; q++) {
    for (const k of [1, 2, 3, 5, 6, 7]) {
      const p = (val * q) / Math.sqrt(k);
      const pr = Math.round(p);
      if (pr >= 1 && pr <= 80 && Math.abs(p - pr) < 1e-7) {
        const root = k === 1 ? '' : `√${k}`;
        const num = k === 1 ? `${pr}` : pr === 1 ? root : `${pr}${root}`;
        const form = q === 1 ? num : `${num}/${q}`;
        return `${form}${tail} (≈ ${cleanNum(x)})`;
      }
    }
  }
  return `${cleanNum(val)}${tail}`;
}

const P3 = (sc: GeoScene, n: string): V3 | null => (sc.pts[n] as V3 | undefined) ?? null;
const lenV = (v: V3) => Math.hypot(v[0], v[1], v[2]);
const crossV = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Khoảng cách từ điểm p đến mặt phẳng (a, b, c). */
export function measureDistPointPlane(sc: GeoScene, p: string, a: string, b: string, c: string): string {
  const [P, A, B, C] = [P3(sc, p), P3(sc, a), P3(sc, b), P3(sc, c)];
  if (!P || !A || !B || !C) return '';
  const n = crossV(sub(B, A), sub(C, A));
  const nl = lenV(n);
  if (nl < 1e-9) return `Ba điểm ${a}${b}${c} thẳng hàng, không xác định mặt phẳng`;
  const d = Math.abs(dot(n, sub(P, A))) / nl;
  return `d(${p}, (${a}${b}${c})) = ${fmtQuantity(d, 'a')}`;
}

/** Khoảng cách từ điểm p đến đường thẳng ab. */
export function measureDistPointLine(sc: GeoScene, p: string, a: string, b: string): string {
  const [P, A, B] = [P3(sc, p), P3(sc, a), P3(sc, b)];
  if (!P || !A || !B) return '';
  const d = sub(B, A);
  if (lenV(d) < 1e-9) return '';
  const dist = lenV(crossV(sub(P, A), d)) / lenV(d);
  return `d(${p}, ${a}${b}) = ${fmtQuantity(dist, 'a')}`;
}

/** Góc giữa đường thẳng ab và mặt phẳng (c, d, e), tính bằng độ. */
export function measureAngleLinePlane(sc: GeoScene, a: string, b: string, c: string, d: string, e: string): string {
  const [A, B, C, D, E] = [P3(sc, a), P3(sc, b), P3(sc, c), P3(sc, d), P3(sc, e)];
  if (!A || !B || !C || !D || !E) return '';
  const u = sub(B, A);
  const n = crossV(sub(D, C), sub(E, C));
  if (lenV(u) < 1e-9 || lenV(n) < 1e-9) return '';
  const s = Math.abs(dot(u, n)) / (lenV(u) * lenV(n));
  const deg = (Math.asin(Math.min(1, s)) * 180) / PI;
  return `(${a}${b}, (${c}${d}${e})) = ${+deg.toFixed(1)}°`;
}

/** Góc nhị diện theo cạnh ab, với c ở mặt thứ nhất và d ở mặt thứ hai (góc giữa hai đường vuông góc với cạnh). */
export function measureDihedral(sc: GeoScene, a: string, b: string, c: string, d: string): string {
  const [A, B, C, D] = [P3(sc, a), P3(sc, b), P3(sc, c), P3(sc, d)];
  if (!A || !B || !C || !D) return '';
  const e = sub(B, A);
  const el = lenV(e);
  if (el < 1e-9) return '';
  const k: V3 = [e[0] / el, e[1] / el, e[2] / el];
  const perp = (X: V3): V3 => {
    const w = sub(X, A);
    return sub(w, mul(k, dot(w, k)));
  };
  const v1 = perp(C);
  const v2 = perp(D);
  if (lenV(v1) < 1e-9 || lenV(v2) < 1e-9) return 'Điểm nằm trên đường thẳng của cạnh, không xác định mặt';
  const deg = (Math.acos(Math.max(-1, Math.min(1, dot(v1, v2) / (lenV(v1) * lenV(v2))))) * 180) / PI;
  return `Nhị diện [${c}, ${a}${b}, ${d}] = ${+deg.toFixed(1)}°`;
}

/** Thể tích và diện tích của khối đang vẽ (đơn vị a, a²: a³). Khối tròn xoay tính theo công thức. */
export function solidStats(sc: GeoScene): string {
  const circles = (sc.circles ?? []).filter((c) => c.own);
  if (sc.title === 'Hình cầu' && circles[0]) {
    const r = circles[0].r;
    return `Mặt cầu bán kính ${cleanNum(r)}a: V = ${fmtQuantity((4 / 3) * PI * r ** 3, 'a³', true)}; S = ${fmtQuantity(4 * PI * r * r, 'a²', true)}`;
  }
  if (sc.title === 'Hình nón' && circles[0]) {
    const apex = sc.order.find((n) => (sc.pts[n] as V3)[1] > 1e-9 && Math.abs((sc.pts[n] as V3)[0]) < 1e-9);
    const h = apex ? (sc.pts[apex] as V3)[1] : 0;
    const r = circles[0].r;
    const l = Math.hypot(r, h);
    return `Hình nón r = ${cleanNum(r)}a, h = ${cleanNum(h)}a, l = ${cleanNum(l)}a: V = ${fmtQuantity((PI * r * r * h) / 3, 'a³', true)}; Sxq = ${fmtQuantity(PI * r * l, 'a²', true)}; Stp = ${fmtQuantity(PI * r * l + PI * r * r, 'a²', true)}`;
  }
  if (sc.title === 'Hình trụ' && circles[0]) {
    const top = circles.find((c) => c.center[1] > 1e-9);
    const h = top ? top.center[1] : 0;
    const r = circles[0].r;
    return `Hình trụ r = ${cleanNum(r)}a, h = ${cleanNum(h)}a: V = ${fmtQuantity(PI * r * r * h, 'a³', true)}; Sxq = ${fmtQuantity(2 * PI * r * h, 'a²', true)}; Stp = ${fmtQuantity(2 * PI * r * h + 2 * PI * r * r, 'a²', true)}`;
  }
  if (sc.dim !== 3 || sc.faces.length < 4) return 'Chỉ tính được thể tích với khối đa diện, hình nón, hình trụ, hình cầu';
  const faces = sc.faces.filter((f) => f.every((n) => !!sc.pts[n]));
  const all = [...new Set(faces.flat())].map((n) => sc.pts[n] as V3);
  const center = mul(all.reduce((s, p) => add(s, p), [0, 0, 0] as V3), 1 / all.length);
  const area = (f: string[]) => {
    let s: V3 = [0, 0, 0];
    const ps = f.map((n) => sc.pts[n] as V3);
    for (let i = 0; i < ps.length; i++) s = add(s, crossV(ps[i], ps[(i + 1) % ps.length]));
    return lenV(s) / 2;
  };
  let vol = 0;
  const areas = faces.map(area);
  faces.forEach((f, i) => {
    const ps = f.map((n) => sc.pts[n] as V3);
    const nrm = crossV(sub(ps[1], ps[0]), sub(ps[2], ps[0]));
    const nl = lenV(nrm);
    if (nl > 1e-12) vol += (areas[i] * Math.abs(dot(nrm, sub(center, ps[0])))) / nl / 3;
  });
  const total = areas.reduce((s, x) => s + x, 0);
  const base = areas[0];
  // lăng trụ/hộp: có mặt đối song song, cùng diện tích với đáy
  const n0 = crossV(sub(sc.pts[faces[0][1]] as V3, sc.pts[faces[0][0]] as V3), sub(sc.pts[faces[0][2]] as V3, sc.pts[faces[0][0]] as V3));
  const hasTop = faces.some((f, i) => {
    if (i === 0 || Math.abs(areas[i] - base) > 1e-7) return false;
    const n = crossV(sub(sc.pts[f[1]] as V3, sc.pts[f[0]] as V3), sub(sc.pts[f[2]] as V3, sc.pts[f[0]] as V3));
    return lenV(crossV(n0, n)) < 1e-7 * lenV(n0) * lenV(n);
  });
  const sxq = total - base - (hasTop ? base : 0);
  return `V = ${fmtQuantity(vol, 'a³')}; Sđáy = ${fmtQuantity(base, 'a²')}; Sxq = ${fmtQuantity(sxq, 'a²')}; Stp = ${fmtQuantity(total, 'a²')}`;
}

export const geoTitle = (sc: GeoScene) => sc.title;
export {sceneFromModel};

/** Diện tích / chu vi đa giác theo thứ tự điểm chạm (đơn vị: cạnh a = 1). */
export function measurePolygon(sc: GeoScene, names: string[], what: 'area' | 'perimeter'): string {
  if (names.some((n) => !sc.pts[n]) || names.length < 3) return '';
  const q = names.map((n) => sc.pts[n]);
  // diện tích = nửa độ dài tổng các tích có hướng (quạt tam giác từ đỉnh đầu): đúng cả trong không gian
  const sum = q.slice(1, -1).reduce((acc, p, i) => add(acc, cross(sub(p, q[0]), sub(q[i + 2], q[0]))), [0, 0, 0] as V3);
  const area = len(sum) / 2;
  const per = q.reduce((s2, p, i) => s2 + Math.hypot(p[0] - q[(i + 1) % q.length][0], p[1] - q[(i + 1) % q.length][1]), 0);
  return what === 'area' ? `S(${names.join('')}) = ${+area.toFixed(3)}a²` : `Chu vi ${names.join('')} = ${fmtLen(per)} (≈ ${+per.toFixed(3)}a)`;
}

// ------------------------------------------------------------------ kéo đỉnh hình không gian
/**
 * Hình không gian (chóp, lăng trụ, hộp, lập phương, tứ diện): kéo được các đỉnh của mặt đáy (`faces[0]`, giữ dạng đáy: vuông, chữ nhật,
 * tam giác đều/vuông… nhờ cùng bộ giải ràng buộc của hình phẳng) và đỉnh có công thức `aff` (đỉnh chóp, đỉnh trên: đổi chiều cao, chân
 * đường cao giữ nguyên). Chỉ khi MỌI điểm khác đều có công thức, để không điểm nào đứng yên sai chỗ. Khối tròn xoay không kéo.
 */
function freePoints3(sc: GeoScene): string[] {
  const root = sc.faces[0] ?? [];
  if (root.length < 3 || (sc.circles?.length ?? 0) > 0 || sc.net) return [];
  if (Object.keys(sc.pts).some((n) => !root.includes(n) && !sc.defs?.[n])) return [];
  return [...root.filter((n) => !sc.defs?.[n]), ...sc.order.filter((n) => {
    const d = sc.defs?.[n];
    return d?.k === 'aff' && !d.lock;
  })];
}

/** Khung của mặt đáy: gốc, hai trục trong mặt, pháp tuyến. */
function baseFrame(sc: GeoScene) {
  const root = sc.faces[0];
  const o = sc.pts[root[0]];
  const e1 = norm(sub(sc.pts[root[1]], o)) as V3;
  const n = norm(cross(sub(sc.pts[root[1]], o), sub(sc.pts[root[root.length - 1]], o))) as V3;
  const e2 = cross(n, e1) as V3;
  return {root, o, e1, e2, n};
}

function moveFree3(sc: GeoScene, name: string, to: V3): GeoScene {
  if (!freePoints3(sc).includes(name)) return sc;
  const d = sc.defs?.[name];
  if (sc.rigid) {
    // đề cho số đo: kéo đỉnh trên = phóng to / thu nhỏ CẢ khối (chiều cao theo tỉ lệ đã cho); đỉnh đáy = xoay + phóng trong mặt đáy quanh một đỉnh đáy khác
    const {root, o, e1, e2, n} = baseFrame(sc);
    if (d) {
      const A0 = sc.pts[root[0]];
      const h0 = dot(sub(sc.pts[name], A0), n);
      const h1 = dot(sub(to, A0), n);
      if (Math.abs(h0) < 1e-9 || h1 / h0 <= 0) return sc;
      const k = Math.min(4, Math.max(0.25, h1 / h0));
      const pts = Object.fromEntries(Object.entries(sc.pts).map(([q, p]) => [q, add(A0, mul(sub(p, A0), k)) as V3]));
      return {...sc, pts};
    }
    const anchorName = root.find((x) => x !== name && !sc.defs?.[x]);
    if (!anchorName) return sc;
    const A = sc.pts[anchorName];
    const loc = (p: V3) => [dot(sub(p, A), e1), dot(sub(p, A), e2), dot(sub(p, A), n)];
    const u = loc(sc.pts[name]);
    const w = loc(to);
    const uu = u[0] * u[0] + u[1] * u[1];
    if (uu < 1e-12) return sc;
    let kr = (w[0] * u[0] + w[1] * u[1]) / uu;
    let ki = (w[1] * u[0] - w[0] * u[1]) / uu;
    const s = Math.hypot(kr, ki);
    if (s < 0.25 || s > 4) {
      const c = Math.min(4, Math.max(0.25, s)) / s;
      kr *= c;
      ki *= c;
    }
    const k = Math.hypot(kr, ki);
    const T = (p: V3): V3 => {
      const [x, y, z] = loc(p);
      const X = kr * x - ki * y;
      const Y = ki * x + kr * y;
      return add(A, add(add(mul(e1, X), mul(e2, Y)), mul(n, z * k))) as V3;
    };
    const pts = Object.fromEntries(Object.entries(sc.pts).map(([q, p]) => [q, T(p)]));
    return {...sc, pts};
  }
  if (d?.k === 'aff') {
    // đỉnh chóp / đỉnh trên: chỉ đổi chiều cao (tỉ lệ với cạnh đáy), không đổi phía, không bẹp
    const [O, A, B] = [sc.pts[d.o], sc.pts[d.a], sc.pts[d.b]];
    const u = sub(A, O);
    const w = sub(B, O);
    const n = norm(cross(u, w));
    const foot = add(O, add(mul(u, d.s), mul(w, d.t)));
    const h = dot(sub(to, foot), n) / len(u);
    const sg = Math.sign(d.h || 1);
    const hh = sg * Math.min(6, Math.max(0.15, sg * h));
    return applyDefs({...sc, defs: {...sc.defs, [name]: {...d, h: hh}}});
  }
  // đỉnh đáy: kéo trong mặt đáy, các đỉnh đáy khác tự chỉnh để giữ vuông góc / bằng nhau / song song
  const {root, o, e1, e2} = baseFrame(sc);
  const to2 = (p: number[]): P2 => [dot(sub(p as V3, o), e1), dot(sub(p as V3, o), e2)];
  const p2: Record<string, P2> = Object.fromEntries(root.map((n) => [n, to2(sc.pts[n])]));
  const ring = root.map((n, i) => [n, root[(i + 1) % root.length]] as [string, string]);
  const cons = sc.cons ?? inferCons(p2, ring);
  const out = solveDragNatural(p2, cons, name, to2(to), root);
  if (!out) return sc;
  const pts = {...sc.pts};
  for (const n of root) pts[n] = add(o, add(mul(e1, out[n][0]), mul(e2, out[n][1]))) as V3;
  return applyDefs({...sc, pts, cons});
}

/**
 * Đổi độ dời của chuột (dx, dy theo đơn vị khung vẽ) khi kéo đỉnh `name` của hình không gian thành điểm đích trong không gian:
 * đỉnh đáy dời trong mặt đáy, đỉnh có công thức `aff` dời theo pháp tuyến đáy (phép chiếu là affine nên giải hệ tuyến tính).
 */
export function dragTarget3(sc: GeoScene, name: string, dx: number, dy: number): V3 {
  const P = sc.pts[name];
  const {pv} = makeProjector(sc);
  const {e1, e2, n, o} = baseFrame(sc);
  const step = Math.max(1e-6, len(sub(sc.pts[sc.faces[0][1]], o)));
  const p0 = pv(P);
  const J = (v: V3) => {
    const q = pv(add(P, mul(v, step)) as V3);
    return [(q.x - p0.x) / step, (q.y - p0.y) / step];
  };
  if (sc.defs?.[name]?.k === 'aff') {
    const jn = J(n);
    const nn = jn[0] * jn[0] + jn[1] * jn[1];
    return nn < 1e-9 ? P : (add(P, mul(n, (jn[0] * dx + jn[1] * dy) / nn)) as V3);
  }
  const [a, b] = [J(e1), J(e2)];
  const det = a[0] * b[1] - a[1] * b[0];
  if (Math.abs(det) < 1e-9) return P; // nhìn ngang mặt đáy: không kéo được trong mặt đáy
  const s = (dx * b[1] - dy * b[0]) / det;
  const t = (a[0] * dy - a[1] * dx) / det;
  return add(P, add(mul(e1, s), mul(e2, t))) as V3;
}

// ------------------------------------------------------------------ dựng hình tự do
/** Trang dựng hình trắng: hai điểm tự do A, B (kéo đi đâu cũng được) để bắt đầu dựng bằng các dụng cụ; xóa được khi không cần. */
export function blankConstruction(): GeoScene {
  const sc = buildScene('A(0;0), B(4;0)').scene!;
  return {...sc, title: 'Dựng hình tự do', loose: ['A', 'B']};
}

/** Cung tròn tâm O từ A tới B (ngược chiều kim đồng hồ), không kẻ hai bán kính như hình quạt. */
export function addArc(sc: GeoScene, o: string, a: string, b: string, part: number): GeoScene | null {
  const c = addCircleOf(sc, 'sector', [o, a, b], part);
  if (!c) return null;
  const last = c.circles![c.circles!.length - 1];
  c.circles![c.circles!.length - 1] = {...last, label: `cung ${a}${b} tâm ${o}`};
  return c;
}

/** Giao của đường thẳng AB với đường tròn tâm O đi qua Q: hai giao điểm (theo thứ tự trên tia AB), tính lại khi kéo. */
export function addLineCircle(sc: GeoScene, a: string, b: string, o: string, q: string, part: number): {scene: GeoScene; names: string[]} | null {
  if (!plane(sc, [a, b, o, q]) || a === b || o === q) return null;
  const n = clone(sc);
  const names: string[] = [];
  for (const w of [1, 2] as const) {
    const d: GeoDef = {k: 'lcint', o, q, a, b, deg: 0, w};
    const p = calcDef(d, n.pts);
    if (p) names.push(addDerived(n, p, d, part));
  }
  if (!names.length) return null;
  n.aux.push([a, b, part]);
  return {scene: n, names};
}

/** Điểm trên đường tròn tâm O đi qua Q (đặt ở góc 60° so với OQ), kéo được trượt trên đường tròn. */
export function addPointOnCircle(sc: GeoScene, o: string, q: string, part: number): {scene: GeoScene; name: string} | null {
  if (!plane(sc, [o, q]) || o === q) return null;
  const n = clone(sc);
  const [O, Q] = [n.pts[o], n.pts[q]];
  const d: GeoDef = {k: 'onc', o, q, ang: Math.atan2(Q[1] - O[1], Q[0] - O[0]) + Math.PI / 3};
  return {scene: n, name: addDerived(n, calcDef(d, n.pts)!, d, part)};
}

// ------------------------------------------------------------------ đường tròn vẽ tay → hình dựng
/**
 * Nét vẽ tay có đường tròn → đề kèm tọa độ (y hướng lên), giữ đúng chỗ người vẽ:
 * chỉ đường tròn · tròn + đường kính (nét thẳng qua tâm) · tròn + bán kính · đa giác có đỉnh trên đường tròn (nội tiếp) ·
 * tam giác có đường tròn nằm trong tiếp xúc ba cạnh (đường tròn nội tiếp). Không khớp kiểu nào thì vẫn trả đường tròn.
 */
export function circleFigureText(strokes: SketchStrokeLike[]): string | null {
  const c = detectCircleSketch(strokes);
  if (!c) return semicircleFigureText(strokes);
  // chữ O / số 0 nhỏ viết cạnh hình (tên tâm, nhãn) không phải đường tròn của hình
  const allP = strokes.flatMap((s) => s.points);
  const ext = Math.max(Math.max(...allP.map((p) => p.x)) - Math.min(...allP.map((p) => p.x)), Math.max(...allP.map((p) => p.y)) - Math.min(...allP.map((p) => p.y)));
  if (c.r < 30 || 2 * c.r < 0.3 * ext) return null;
  const rest = c.rest.map((i) => strokes[i]).filter((s) => s.points.length >= 2);
  const k = 2 / c.r; // bán kính quy về 2
  const xy = (p: {x: number; y: number}) => [(p.x - c.cx) * k, -(p.y - c.cy) * k];
  const fmt = (nm: string, p: {x: number; y: number}) => `${nm}(${xy(p).map((v) => +v.toFixed(3)).join(';')})`;
  const circle = 'Cho đường tròn (O; 2)';
  if (rest.length === 0) return circle;
  // một nét thẳng: đường kính (qua tâm, hai đầu trên đường tròn) hoặc bán kính (một đầu ở tâm)
  if (rest.length === 1) {
    const pts = rest[0].points;
    const [a, b] = [pts[0], pts[pts.length - 1]];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const straight = pts.reduce((s, p, i) => (i ? s + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0) <= 1.12 * L;
    const onC = (p: {x: number; y: number}) => Math.abs(Math.hypot(p.x - c.cx, p.y - c.cy) - c.r) < 0.18 * c.r;
    const atO = (p: {x: number; y: number}) => Math.hypot(p.x - c.cx, p.y - c.cy) < 0.18 * c.r;
    if (straight && onC(a) && onC(b) && L > 1.6 * c.r) {
      // hai đầu đối xứng qua tâm (đường kính); lấy hướng nét vẽ
      const u = {x: (b.x - a.x) / L, y: (b.y - a.y) / L};
      const A = {x: c.cx - u.x * c.r, y: c.cy - u.y * c.r};
      const B = {x: c.cx + u.x * c.r, y: c.cy + u.y * c.r};
      return `Cho đường tròn (O) đường kính AB, ${fmt('A', A)}, ${fmt('B', B)}`;
    }
    if (straight && (atO(a) || atO(b)) && onC(atO(a) ? b : a)) {
      const e = atO(a) ? b : a;
      const L2 = Math.hypot(e.x - c.cx, e.y - c.cy);
      return `${circle}. Lấy điểm A thuộc (O), kẻ bán kính OA, ${fmt('A', {x: c.cx + ((e.x - c.cx) / L2) * c.r, y: c.cy + ((e.y - c.cy) / L2) * c.r})}`;
    }
  }
  const pl = detectPlaneShapeFromStrokes(frameStrokes(rest));
  if (pl) {
    const letters = 'ABCDEFGH'.slice(0, pl.vertices2D.length);
    // vertices2D: tọa độ chuẩn hóa quanh trọng tâm, y hướng lên → đổi về tọa độ màn hình theo khung các nét còn lại
    const all = rest.flatMap((s) => s.points);
    const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))];
    const vx = pl.vertices2D.map((v) => v[0]);
    const vy = pl.vertices2D.map((v) => v[1]);
    const sx = (x1 - x0) / Math.max(1e-9, Math.max(...vx) - Math.min(...vx));
    const sy = (y1 - y0) / Math.max(1e-9, Math.max(...vy) - Math.min(...vy));
    const scr = pl.vertices2D.map(([x, y]) => ({x: x0 + (x - Math.min(...vx)) * sx, y: y0 + (Math.max(...vy) - y) * sy}));
    const dR = scr.map((p) => Math.hypot(p.x - c.cx, p.y - c.cy) / c.r);
    const name = ['tam giác', 'tứ giác', 'ngũ giác', 'lục giác', 'thất giác', 'bát giác'][scr.length - 3] ?? 'đa giác';
    if (dR.every((q) => Math.abs(q - 1) < 0.15)) {
      // đỉnh nằm trên đường tròn: kéo đúng lên đường tròn
      const on = scr.map((p, i) => ({x: c.cx + ((p.x - c.cx) / dR[i]) * 1, y: c.cy + ((p.y - c.cy) / dR[i]) * 1}));
      return `${name} ${letters} nội tiếp đường tròn (O), ${on.map((p, i) => fmt(letters[i], p)).join(', ')}`;
    }
    if (scr.length === 3) {
      // đường tròn nằm trong tam giác, gần tiếp xúc ba cạnh → đường tròn nội tiếp
      const dl = (p: {x: number; y: number}, a: {x: number; y: number}, b: {x: number; y: number}) => Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / Math.hypot(b.x - a.x, b.y - a.y);
      const O = {x: c.cx, y: c.cy};
      if ([0, 1, 2].every((i) => Math.abs(dl(O, scr[i], scr[(i + 1) % 3]) / c.r - 1) < 0.2)) return `tam giác ABC, ${scr.map((p, i) => fmt(letters[i], p)).join(', ')}. Đường tròn (I) nội tiếp tam giác ABC`;
    }
  }
  return circle;
}

/** Đổi tỉ lệ khung vẽ của cảnh để hình dựng có cỡ bằng khung `w × h` (px bảng) của nét vẽ tay; giữ nguyên tỉ lệ hình. */
export function fitSceneToBox(sc: GeoScene, w: number, h: number): GeoScene {
  if (!(w > 20 || h > 20)) return sc;
  const extent = (s0: GeoScene) => {
    const f = renderScene(s0);
    const xs = [...f.verts.map((v) => v.x), ...f.curves.flatMap((c) => c.pts.map((p) => p.x))];
    const ys = [...f.verts.map((v) => v.y), ...f.curves.flatMap((c) => c.pts.map((p) => p.y))];
    return {x0: Math.min(...xs), y0: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)};
  };
  const e = extent(sc);
  const s = Math.min(e.w > 1 ? w / e.w : Infinity, e.h > 1 ? h / e.h : Infinity);
  if (!Number.isFinite(s) || s <= 0) return sc;
  const k = Math.min(3, Math.max(0.35, s));
  const out: GeoScene = {...sc, view: {...sc.view, k: (sc.view.k || 1) * k}};
  if (!sc.rot && !sc.roll) return out;
  // xoay tự do / nghiêng (hình hộp vẽ đẳng cự, nhìn chếch, cả hình nghiêng): khung lấy tâm theo hình chiếu xiên → dời gốc để góc trên-trái của hình đúng chỗ nét vẽ
  const e2 = extent(out);
  if (!Number.isFinite(e2.x0) || !Number.isFinite(e2.y0)) return out;
  return {...out, view: {...out.view, bx: out.view.bx + e2.x0 / out.view.k, by: out.view.by + e2.y0 / out.view.k}};
}

/**
 * Nửa đường tròn vẽ tay: một nét CUNG (phủ 140°–230°) và một nét THẲNG nối hai đầu cung (đường kính) → "nửa đường tròn (O) đường kính AB",
 * cung nằm đúng phía người vẽ (trên/dưới, trái/phải).
 */
export function semicircleFigureText(strokes: SketchStrokeLike[]): string | null {
  if (strokes.length !== 2) return null;
  for (const [ai, li] of [[0, 1], [1, 0]]) {
    const arc = strokes[ai].points;
    const ln = strokes[li].points;
    const f = fitCircle(arc);
    if (!f || f.r < 30 || f.rms > 0.09 * f.r || f.cover < 140 || f.cover > 230) continue;
    const [a, b] = [ln[0], ln[ln.length - 1]];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const len = ln.reduce((t, p, i) => (i ? t + Math.hypot(p.x - ln[i - 1].x, p.y - ln[i - 1].y) : 0), 0);
    if (len > 1.12 * L || Math.abs(L / (2 * f.r) - 1) > 0.2) continue;
    // tâm = trung điểm đường kính; cung ở phía nào của AB (theo điểm giữa nét cung)
    const O = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    const mid = arc[Math.floor(arc.length / 2)];
    const r = L / 2;
    const k = 2 / r;
    const xy = (p: {x: number; y: number}) => `(${+((p.x - O.x) * k).toFixed(3)};${+(-(p.y - O.y) * k).toFixed(3)})`;
    // nửa đường tròn đường kính AB vẽ từ A ngược chiều kim đồng hồ (tọa độ y lên) tới B: đặt tên sao cho cung đi qua phía đã vẽ
    const side = (b.x - a.x) * -(mid.y - a.y) - -(b.y - a.y) * (mid.x - a.x); // > 0: cung bên trái AB (y lên)
    const [A, B] = side > 0 ? [a, b] : [b, a];
    return `Cho nửa đường tròn (O) đường kính AB, A${xy(A)}, B${xy(B)}`;
  }
  return null;
}

/** Khối tròn xoay vẽ tay → đề (giữ tỉ lệ chiều cao / bán kính như hình vẽ). Elip đứng riêng không phải hình dựng: trả null. */
export function roundSolidText(rd: SketchRound): string | null {
  const f = (x: number) => `${+x.toFixed(2)}`;
  const R = 1.5;
  const H = Math.min(9, Math.max(0.5, (rd.h / rd.r) * R));
  if (rd.kind === 'cylinder') return `hình trụ có bán kính đáy r = ${f(R)}, chiều cao h = ${f(H)}`;
  if (rd.kind === 'cone') return `hình nón có bán kính đáy r = ${f(R)}, chiều cao h = ${f(H)}`;
  if (rd.kind === 'sphere') return 'hình cầu tâm O bán kính R = 2';
  if (rd.kind === 'hemisphere') return 'nửa hình cầu tâm O bán kính R = 2';
  if (rd.kind === 'frustum') return `hình nón cụt có bán kính đáy lớn R = ${f(R)}, bán kính đáy nhỏ r = ${f(R * ((rd.r2 ?? rd.r / 2) / rd.r))}, chiều cao h = ${f(H)}`;
  return null;
}
