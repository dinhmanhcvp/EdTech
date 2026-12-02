import {buildScene, parseRichestGeometry, renderScene, type GeoScene} from '../utils/geometryProblem';
import {dragTarget3, freePoints, moveFreePoint, setPointT} from '../utils/geoTools';

/**
 * Bộ kiểm dùng chung cho các bộ đề viết bằng KÍ HIỆU (geoSymbolCorpus, geoSymbolSolids).
 * Mỗi quan hệ của đề viết thành một dòng ngắn ("perp AH BC", "mid M BC", "onc O A B C"…) và được đo BẰNG SỐ trên hình dựng ra.
 */
type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.sqrt(dot(a, a));
const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

/** Tên điểm trong một cụm: "AA'" → A, A'; "A'BC" → A', B, C; "#d1#d2" (điểm ẩn tên) giữ nguyên. */
export const names = (s: string): string[] => s.match(/#[a-z]'?\d|[A-Z]'?/g) ?? [];

/** Đúng hàm mà bảng gọi khi bấm "Vẽ hình" / gõ đề: parseRichestGeometry (→ parseGeometryProblem → buildScene). */
export const draw = (text: string): GeoScene | null => parseRichestGeometry([text])?.scene ?? null;
/** Nét viết tay: bảng đưa cả chữ đọc được lẫn LaTeX, lấy nguồn dựng được hình giàu nhất. */
export const drawSources = (sources: string[]): GeoScene | null => parseRichestGeometry(sources)?.scene ?? null;
export {buildScene};

/** Tên điểm nhìn thấy trên hình (bỏ điểm ẩn "#…"), kể cả tên trùng điểm khác. */
export const shownNames = (s: GeoScene): string[] => [...s.order.filter((n) => !n.startsWith('#')), ...Object.entries(s.merged).filter(([k]) => !k.startsWith('#')).flatMap(([, v]) => v)].filter((n) => /^[A-Z]'?$/.test(n)).sort();

const EPS = 1e-6;

/** Trả lời nhắn lỗi (rỗng = đúng). */
export function check(s: GeoScene, spec: string): string {
  const [kind, ...args] = spec.trim().replace(/^~\s*/, '').split(/\s+/);
  const miss = args.flatMap((a) => (/^[-\d.√/a*]+$/.test(a) ? [] : names(a))).filter((n) => !s.pts[n]);
  if (miss.length) return `${spec}: thiếu điểm ${[...new Set(miss)].join(', ')}`;
  const P = (n: string): V => s.pts[n] as V;
  const seg = (a: string): [V, V] => {
    const ns = names(a);
    return [P(ns[0]), P(ns[1])];
  };
  const dir = (a: string): V => {
    const [p, q] = seg(a);
    return sub(q, p);
  };
  const L = (a: string) => len(dir(a));
  const scale = Math.max(...Object.values(s.pts).map((p) => len(sub(p as V, Object.values(s.pts)[0] as V))), 1e-9);
  const cosOf = (u: V, v: V) => dot(u, v) / (len(u) * len(v));
  const sinOf = (u: V, v: V) => len(cross(u, v)) / (len(u) * len(v));
  const distToLine = (X: V, a: string) => {
    const [p, q] = seg(a);
    return len(cross(sub(q, p), sub(X, p))) / len(sub(q, p));
  };
  const normal = (pl: string): V => {
    const [a, b, c] = names(pl).map(P);
    const n = cross(sub(b, a), sub(c, a));
    return n;
  };
  const distToPlane = (X: V, pl: string) => {
    const n = normal(pl);
    return Math.abs(dot(n, sub(X, P(names(pl)[0])))) / len(n);
  };
  const angle = (a: string) => {
    const [x, v, y] = names(a).map(P);
    return (Math.acos(Math.max(-1, Math.min(1, cosOf(sub(x, v), sub(y, v))))) * 180) / Math.PI;
  };
  const num = (x: string) => {
    const k = /^(\d+(?:\.\d+)?)?(?:√(\d+))?(?:\/(\d+))?$/.exec(x);
    return k ? (k[1] ? parseFloat(k[1]) : 1) * (k[2] ? Math.sqrt(parseFloat(k[2])) : 1) / (k[3] ? parseFloat(k[3]) : 1) : NaN;
  };
  const bad = (v: number, why = '') => (Math.abs(v) < EPS ? '' : `${spec}: lệch ${v.toExponential(2)} ${why}`);
  const degen = (a: string) => (L(a) < 1e-4 * scale ? `${spec}: ${a} suy biến (hai điểm trùng nhau)` : '');
  switch (kind) {
    case 'perp':
      return degen(args[0]) || degen(args[1]) || bad(cosOf(dir(args[0]), dir(args[1])));
    case 'par':
      return degen(args[0]) || degen(args[1]) || bad(sinOf(dir(args[0]), dir(args[1])));
    case 'mid':
      return degen(args[1]) || bad(len(sub(P(args[0]), mid(...seg(args[1])))) / scale);
    case 'on': // điểm trên ĐƯỜNG THẲNG
      return degen(args[1]) || bad(distToLine(P(args[0]), args[1]) / scale);
    case 'in': {
      // điểm nằm TRONG đoạn (khác hai đầu mút)
      const [p, q] = seg(args[1]);
      const t = dot(sub(P(args[0]), p), sub(q, p)) / dot(sub(q, p), sub(q, p));
      return bad(distToLine(P(args[0]), args[1]) / scale) || (t > 1e-3 && t < 1 - 1e-3 ? '' : `${spec}: nằm ngoài đoạn (t = ${t.toFixed(3)})`);
    }
    case 'col': {
      const ns = args.flatMap(names);
      return degen(ns[0] + ns[1]) || ns.slice(2).map((n) => bad(distToLine(P(n), ns[0] + ns[1]) / scale)).find(Boolean) || '';
    }
    case 'x': // giao điểm của hai đường thẳng
      return degen(args[1]) || degen(args[2]) || bad(distToLine(P(args[0]), args[1]) / scale) || bad(distToLine(P(args[0]), args[2]) / scale) || (sinOf(dir(args[1]), dir(args[2])) < 1e-6 ? `${spec}: hai đường song song` : '');
    case 'eq': {
      const ls = args.map(L);
      return ls.map((l) => (l < 1e-4 * scale ? 1 : (l - ls[0]) / ls[0])).map((v) => bad(v)).find(Boolean) || '';
    }
    case 'len':
      return bad((L(args[0]) - num(args[1])) / num(args[1]));
    case 'ratio': // AB / CD = k
      return degen(args[1]) || bad(L(args[0]) / L(args[1]) / num(args[2]) - 1);
    case 'lt':
      return L(args[0]) < L(args[1]) * 0.98 ? '' : `${spec}: ${L(args[0]).toFixed(3)} ≥ ${L(args[1]).toFixed(3)}`;
    case 'ang':
      return bad((angle(args[0]) - num(args[1])) / 90);
    case 'eqang':
      return bad((angle(args[0]) - angle(args[1])) / 90);
    case 'acute':
      return [0, 1, 2].every((i) => angle([0, 1, 2].map((k) => names(args[0])[(i + k) % 3]).join('')) < 89.5) ? '' : `${spec}: không nhọn`;
    case 'onc': {
      // các điểm cùng cách tâm (điểm đầu) VÀ hình có vẽ một đường tròn tâm đó, bán kính đó
      const [o, ...rest] = args.flatMap(names);
      const r = len(sub(P(rest[0]), P(o)));
      const drawn = (s.circles ?? []).some((c) => len(sub(c.center as V, P(o))) < 1e-6 * scale && Math.abs(c.r - r) < 1e-6 * scale);
      return (r < 1e-4 * scale ? `${spec}: bán kính 0` : '') || rest.map((n) => bad((len(sub(P(n), P(o))) - r) / r)).find(Boolean) || (drawn ? '' : `${spec}: không vẽ đường tròn tâm ${o}`);
    }
    case 'cyc': {
      // đồng viên (không cần tên tâm): mọi điểm nằm trên MỘT đường tròn đã vẽ
      const ns = args.flatMap(names);
      const c = (s.circles ?? []).find((q) => ns.every((n) => Math.abs(len(sub(P(n), q.center as V)) - q.r) < 1e-6 * scale));
      return c ? '' : `${spec}: không có đường tròn đã vẽ đi qua ${ns.join(', ')}`;
    }
    case 'tan': {
      // "tan MA O": MA là tiếp tuyến tại A của đường tròn tâm O (A trên đường tròn đã vẽ, MA ⊥ OA)
      const [m0, a0] = names(args[0]);
      const r = len(sub(P(a0), P(args[1])));
      const drawn = (s.circles ?? []).some((c) => len(sub(c.center as V, P(args[1]))) < 1e-6 * scale && Math.abs(c.r - r) < 1e-6 * scale);
      return degen(args[0]) || (drawn ? '' : `${spec}: ${a0} không nằm trên đường tròn tâm ${args[1]}`) || bad(cosOf(sub(P(m0), P(a0)), sub(P(args[1]), P(a0))));
    }
    case 'out': {
      const c = (s.circles ?? []).find((q) => len(sub(q.center as V, P(args[1]))) < 1e-6 * scale);
      return c ? (len(sub(P(args[0]), P(args[1]))) > c.r * 1.02 ? '' : `${spec}: không nằm ngoài`) : `${spec}: không có đường tròn tâm ${args[1]}`;
    }
    case 'foot': // "foot H A BC": H trên BC, AH ⊥ BC
      return bad(distToLine(P(args[0]), args[2]) / scale) || degen(args[1] + args[0]) || bad(cosOf(sub(P(args[0]), P(args[1])), dir(args[2])));
    case 'cen': {
      const [a, b, c] = names(args[1]).map(P);
      return bad(len(sub(P(args[0]), [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3])) / scale);
    }
    case 'orth': {
      const [a, b, c] = names(args[1]);
      const h = args[0];
      return bad(dot(sub(P(h), P(a)), sub(P(b), P(c))) / scale ** 2) || bad(dot(sub(P(h), P(b)), sub(P(a), P(c))) / scale ** 2);
    }
    case 'inc': {
      // tâm nội tiếp: cách đều ba cạnh
      const [a, b, c] = names(args[1]);
      const ds = [a + b, b + c, c + a].map((e) => distToLine(P(args[0]), e));
      return (ds[0] < 1e-4 * scale ? `${spec}: bán kính 0` : '') || bad((ds[0] - ds[1]) / scale) || bad((ds[1] - ds[2]) / scale);
    }
    case 'exbis': {
      // "exbis D A BC": D trên đường thẳng BC và AD là phân giác NGOÀI góc A (AD tạo với AB và với tia đối của AC hai góc bằng nhau)
      const [b, c] = names(args[2]);
      const ad = sub(P(args[0]), P(args[1]));
      // thêm "dir" ở cuối: chỉ kiểm hướng (D không nằm trên BC, vd. giao với đường tròn)
      return degen(args[1] + args[0]) || (args[3] === 'dir' ? '' : bad(distToLine(P(args[0]), args[2]) / scale)) || bad(cosOf(ad, sub(P(b), P(args[1]))) + cosOf(ad, sub(P(c), P(args[1])))) || (Math.abs(cosOf(ad, sub(P(b), P(args[1])))) > 1 - 1e-9 ? `${spec}: suy biến` : '');
    }
    case 'bis': {
      // "bis D A BC": AD là phân giác TRONG góc BAC (D bất kì trên tia phân giác)
      const [b, c] = names(args[2]);
      const ad = sub(P(args[0]), P(args[1]));
      return degen(args[1] + args[0]) || bad(cosOf(ad, sub(P(b), P(args[1]))) - cosOf(ad, sub(P(c), P(args[1])))) || (cosOf(ad, sub(P(b), P(args[1]))) > 0 ? '' : `${spec}: phân giác ngoài`);
    }
    case 'refl': {
      // "refl K H BC": K đối xứng H qua đường thẳng BC
      const m0 = mid(P(args[0]), P(args[1]));
      return degen(args[0] + args[1]) || bad(distToLine(m0, args[2]) / scale) || bad(cosOf(sub(P(args[0]), P(args[1])), dir(args[2])));
    }
    case 'para': {
      const [a, b, c, d] = names(args[0]).map(P);
      return degen(names(args[0]).slice(0, 2).join('')) || bad(len(sub(sub(b, a), sub(c, d))) / scale);
    }
    case 'rect': {
      const [a, b, c, d] = names(args[0]);
      return check(s, `para ${args[0]}`) || check(s, `perp ${a}${b} ${a}${d}`) || (void c, '');
    }
    case 'rhom': {
      const [a, b, , d] = names(args[0]);
      return check(s, `para ${args[0]}`) || check(s, `eq ${a}${b} ${a}${d}`);
    }
    case 'sq':
      return check(s, `rect ${args[0]}`) || check(s, `rhom ${args[0]}`);
    // ---- không gian
    case 'pperp': {
      // đường thẳng ⊥ mặt phẳng
      const n = normal(args[1]);
      return degen(args[0]) || (len(n) < 1e-9 ? `${spec}: mặt phẳng suy biến` : '') || bad(sinOf(dir(args[0]), n));
    }
    case 'ppar': {
      // đường thẳng ∥ mặt phẳng (không nằm trong mặt phẳng)
      const n = normal(args[1]);
      return degen(args[0]) || bad(cosOf(dir(args[0]), n)) || (distToPlane(seg(args[0])[0], args[1]) > 1e-4 * scale ? '' : `${spec}: nằm trong mặt phẳng`);
    }
    case 'inpl':
      return bad(distToPlane(P(args[0]), args[1]) / scale);
    case 'fpl': // "fpl H A SBC": H là hình chiếu của A lên (SBC)
      return bad(distToPlane(P(args[0]), args[2]) / scale) || degen(args[1] + args[0]) || bad(sinOf(sub(P(args[0]), P(args[1])), normal(args[2])));
    case 'plperp': // hai mặt phẳng vuông góc
      return bad(cosOf(normal(args[0]), normal(args[1])));
    case 'angLP': {
      // góc giữa đường thẳng và mặt phẳng
      const n = normal(args[1]);
      return bad(((Math.asin(Math.min(1, Math.abs(cosOf(dir(args[0]), n)))) * 180) / Math.PI - num(args[2])) / 90);
    }
    case 'angPP': {
      const a = (Math.acos(Math.min(1, Math.abs(cosOf(normal(args[0]), normal(args[1]))))) * 180) / Math.PI;
      return bad((a - num(args[2])) / 90);
    }
    case 'dist': // "dist A SBC √3/2": khoảng cách từ điểm tới mặt phẳng
      return bad(distToPlane(P(args[0]), args[1]) / num(args[2]) - 1);
    case 'at': // tọa độ đúng: "at A 1 2" / "at A 1 2 3"
      return bad(len(sub(P(args[0]), [parseFloat(args[1]), parseFloat(args[2]), args[3] !== undefined ? parseFloat(args[3]) : P(args[0])[2]])));
    default:
      return `${spec}: không biết loại kiểm "${kind}"`;
  }
}

/** Quan hệ của hình phải GIỮ khi kéo điểm (số đo cụ thể — độ dài, góc, thứ tự cạnh — không bắt giữ). */
const SURVIVES = new Set(['exbis', 'bis', 'perp', 'par', 'mid', 'on', 'col', 'x', 'onc', 'cyc', 'tan', 'foot', 'cen', 'orth', 'inc', 'refl', 'para', 'pperp', 'ppar', 'inpl', 'fpl']);
/** "~" đứng đầu: quan hệ suy ra từ SỐ ĐO của đề (vd. AD = 2BC) nên chỉ kiểm trên hình vừa dựng, không kiểm khi kéo. */
export const survives = (spec: string) => !spec.trim().startsWith('~') && SURVIVES.has(spec.trim().split(/\s+/)[0]);

/** Mọi trạng thái kéo được: từng điểm gốc kéo hai hướng (~6% cỡ hình), điểm trượt trên cạnh trượt một đoạn; hình không gian kéo theo con trỏ. */
export function dragged(s: GeoScene): {who: string; t: GeoScene}[] {
  const out: {who: string; t: GeoScene}[] = [];
  if (s.dim === 3) {
    for (const n of freePoints(s)) for (const [dx, dy] of [[26, -14], [-20, 17]] as const) out.push({who: `${n} (${dx}, ${dy})`, t: moveFreePoint(s, n, dragTarget3(s, n, dx, dy))});
    return out;
  }
  const ps = Object.values(s.pts);
  const k = 0.06 * Math.hypot(Math.max(...ps.map((p) => p[0])) - Math.min(...ps.map((p) => p[0])), Math.max(...ps.map((p) => p[1])) - Math.min(...ps.map((p) => p[1])));
  for (const n of freePoints(s)) {
    const p = s.pts[n];
    out.push({who: `${n} ↗`, t: moveFreePoint(s, n, [p[0] + k, p[1] + 0.6 * k, 0])}, {who: `${n} ↖`, t: moveFreePoint(s, n, [p[0] - 0.7 * k, p[1] + k, 0])});
  }
  for (const [n, d] of Object.entries(s.defs ?? {})) if (d.k === 'seg' && !d.fix && s.order.includes(n)) out.push({who: `${n} trượt`, t: setPointT(s, n, d.t + 0.13)});
  return out;
}

export interface SymbolCase {
  id: string;
  /** nguồn (kì thi / dạng bài) để người đọc biết đề lấy từ đâu */
  from: string;
  /** cùng MỘT đề, viết theo nhiều kiểu kí hiệu */
  forms: string[];
  /** các điểm phải có, viết liền: "ABCDEFHO", "ABCA'B'C'" */
  pts: string;
  checks: string[];
  /** không kiểm kéo (hình đặt theo tọa độ, khối tròn xoay…) */
  noDrag?: boolean;
  /** tên có chỉ số → chữ cái dùng trong `pts`/`checks` của ca kiểm ({"A₁": "P"}): hình phải HIỆN đúng tên "A₁" */
  alias?: Record<string, string>;
}

/** Đổi tên điểm bên trong (chữ thay của tên có chỉ số) sang chữ của ca kiểm; trả lỗi nếu hình không hiện tên có chỉ số. */
function renameAliases(s: GeoScene, want: Record<string, string>): {s: GeoScene; errs: string[]} {
  const inner = Object.entries(s.alias ?? {}); // chữ thay → tên hiển thị
  const map: Record<string, string> = {};
  const errs: string[] = [];
  for (const [shown, test] of Object.entries(want)) {
    const hit = inner.find(([, v]) => v === shown);
    if (!hit) errs.push(`không có tên ${shown} (alias: ${JSON.stringify(s.alias ?? {})})`);
    else map[hit[0]] = test;
  }
  const labels = renderScene(s).labels.join(' ');
  for (const shown of Object.keys(want)) if (!labels.includes(shown)) errs.push(`hình không hiện tên ${shown}: ${labels}`);
  const json = JSON.stringify(s).replace(/"([A-Z])('?)"/g, (w, c: string, pr: string) => (map[c] ? `"${map[c]}${pr}"` : w));
  const t = JSON.parse(json) as GeoScene;
  delete t.alias;
  return {s: t, errs};
}

/** Kiểm một cách viết của một đề; trả danh sách lỗi (rỗng = đạt). */
export function judge(c: SymbolCase, form: string, withDrag = true): string[] {
  const errs: string[] = [];
  const s0 = draw(form);
  if (!s0) return ['không dựng được hình'];
  let s = s0;
  if (c.alias) {
    const r = renameAliases(s0, c.alias);
    s = r.s;
    errs.push(...r.errs);
  }
  const want = names(c.pts).sort();
  const got = shownNames(s);
  const missing = want.filter((n) => !got.includes(n));
  const extra = got.filter((n) => !want.includes(n));
  if (missing.length) errs.push(`thiếu điểm ${missing.join(', ')}`);
  if (extra.length) errs.push(`thừa điểm ${extra.join(', ')}`);
  const mergedVisible = Object.entries(s.merged).filter(([k, v]) => !k.startsWith('#') && v.some((n) => /^[A-Z]'?$/.test(n)));
  if (mergedVisible.length) errs.push(`điểm bị nhập vào điểm khác: ${JSON.stringify(Object.fromEntries(mergedVisible))}`);
  if (Object.values(s.pts).some((p) => !p.every(Number.isFinite))) errs.push('tọa độ không hữu hạn');
  if (s.ignored.length) errs.push(`báo bỏ qua: ${s.ignored.join(' | ')}`);
  for (const spec of c.checks) {
    const e = check(s, spec);
    if (e) errs.push(e);
  }
  if (errs.length || !withDrag || c.noDrag) return errs;
  const keep = c.checks.filter(survives);
  for (const {who, t} of dragged(s)) {
    if (Object.values(t.pts).some((p) => !p.every(Number.isFinite))) {
      errs.push(`kéo ${who}: tọa độ không hữu hạn`);
      continue;
    }
    for (const spec of keep) {
      const e = check(t, spec);
      if (e) errs.push(`kéo ${who}: ${e}`);
    }
  }
  return errs;
}
