/**
 * GỌI TÊN MỘT PHẦN CỦA HÌNH VẼ THẲNG TRÊN BẢNG (hình phẳng, khối vẽ tay, hình dựng từ đề): "AC'" là đoạn, "ABCD" là mặt, "ABC'D'" là thiết diện,
 * "MNP" là thiết diện đi qua ba điểm phụ, "góc BAC" là góc. Trả về các điểm cần tô trên hình, để câu trả lời của AI và lời nói tự làm nổi đúng chỗ.
 */
import type {ShapeMeta} from './lassoGeometry';
import type {SolidKind} from './localRouter';
import {VERTEX_LABELS, solidWire, type P2} from './inlineShape';
import {evalConstructs} from './planeConstruct';
import {computeCrossSection, len, makeSolid, namedFigure, sub, vertexSections, type Solid, type V3} from './solids';

export interface FigureMark {
  /** tên đã chuẩn hóa, dùng làm mã */
  id: string;
  label: string;
  say: string;
  /** các đỉnh cần tô, tọa độ của khung hình; 1 điểm = chấm, 2 điểm = đoạn, từ 3 điểm = miền */
  pts: P2[];
  /** góc: đường gấp khúc hở, không tô miền */
  open?: boolean;
}
interface Figure {
  labels: string[];
  at: P2[];
  /** chỉ khối không gian */
  solid?: Solid;
}

const tidy = (s: string) => s.replace(/[₁1’′]/g, "'").replace(/[()\s]/g, '');

/** Tên và vị trí mọi điểm có tên trên hình; khối thì kèm tọa độ không gian để tính thiết diện thật. */
export function figureOf(sh: ShapeMeta, w: number, h: number): Figure | null {
  const scene = sh.geo?.scene;
  const sk = sh.sketch;
  if (scene && sk?.names) {
    const hidden = new Set([...(scene.hiddenPts ?? []), ...(scene.hiddenLabels ?? [])]);
    const names = scene.order.filter((n) => scene.pts[n] && !hidden.has(n) && sk.verts[sk.names!.indexOf(n)]);
    const labels = names.map(tidy);
    const at = names.map((n) => sk.verts[sk.names!.indexOf(n)]);
    const faces = scene.faces.map((f) => f.map((n) => names.indexOf(n)));
    if (scene.dim !== 3 || faces.length < 4 || faces.some((f) => f.includes(-1))) return {labels, at};
    return {labels, at, solid: {kind: 'cube', title: sh.title, verts: names.map((n) => scene.pts[n] as V3), faces, labels, dimKeys: [], formulas: []}};
  }
  if (sh.kind === 'solid' && sh.solid && !sk) {
    const wire = solidWire(sh.solid.kind as SolidKind, sh.solid.dims, sh.solid.yaw, sh.solid.pitch, w, h);
    return {labels: wire.labels.map(tidy), at: wire.pts, solid: makeSolid(sh.solid.kind as SolidKind, sh.solid.dims)};
  }
  if (sk?.labels.length) return {labels: sk.labels.map(tidy), at: sk.verts};
  if (sh.plane) {
    const extra = evalConstructs(sh.plane.verts, sh.plane.constructs).points.filter((p) => p.label);
    return {labels: [...VERTEX_LABELS.slice(0, sh.plane.verts.length), ...extra.map((p) => tidy(p.label!))], at: [...sh.plane.verts, ...extra.map((p) => ({x: p.x, y: p.y}))]};
  }
  return null;
}

/** Điểm của mặt cắt nằm trên cạnh ab: chia cạnh đã chiếu theo đúng tỉ số trong không gian (phép chiếu song song giữ tỉ số). */
const cutPoints = (f: Figure, normal: V3, d: number): P2[] =>
  computeCrossSection(f.solid!, normal, d).vertices.map(({pos3D, edge: [a, b]}) => {
    const L = len(sub(f.solid!.verts[b], f.solid!.verts[a]));
    const t = L < 1e-9 ? 0 : len(sub(pos3D, f.solid!.verts[a])) / L;
    return {x: f.at[a].x + (f.at[b].x - f.at[a].x) * t, y: f.at[a].y + (f.at[b].y - f.at[a].y) * t};
  });

export function markOf(f: Figure, raw: string): FigureMark | null {
  const angle = /^\s*(?:góc|∠|\\angle)/i.test(raw);
  const id = tidy(raw.replace(/^\s*(?:góc|∠|\\angle|điểm|đoạn|cạnh|đường|tam giác|tứ giác|mặt phẳng|mặt|thiết diện|mp)\s*/i, ''));
  const names = id.match(/[A-Z]'?/g) ?? [];
  if (!names.length || names.join('') !== id || new Set(names).size < names.length) return null;
  const ids = names.map((n) => f.labels.indexOf(n));
  if (ids.includes(-1)) return null;
  const pts = ids.map((i) => f.at[i]);
  if (names.length === 1) return {id, label: `điểm ${id}`, say: '', pts};
  if (names.length === 2) return {id, label: `đoạn ${id}`, say: '', pts};
  if (angle && names.length === 3) return {id: `góc ${id}`, label: `góc ${id}`, say: `Đỉnh ${names[1]}, hai cạnh ${names[1]}${names[0]} và ${names[1]}${names[2]}.`, pts, open: true};
  if (!f.solid) return {id, label: `${names.length === 3 ? 'tam giác' : 'hình'} ${id}`, say: '', pts};
  const n = namedFigure(f.solid, id);
  if (!n || n.kind === 'segment') return null;
  if (n.kind === 'face') return {id, label: `mặt ${id}`, say: '', pts: f.solid.faces[n.face].map((i) => f.at[i])};
  return {id, label: `thiết diện ${id}`, say: `Mặt cắt là ${n.shape.toLowerCase()}.`, pts: cutPoints(f, n.normal, n.d)};
}

/** Các thiết diện đi qua các đỉnh, lớn nhất đứng đầu; so sánh bằng tỉ lệ vì hình trên bảng không phải lúc nào cũng có số đo thật. */
export function figureSections(f: Figure, max = 12): {id: string; say: string}[] {
  if (!f.solid || f.labels.length > 14) return []; // shortcut: quá 14 điểm thì bỏ liệt kê, vẫn gọi tên từng thiết diện được
  const all = vertexSections(f.solid);
  return all.slice(0, max).map((s) => ({
    id: s.name,
    say: `${s.shape.toLowerCase()}, ${s.area > all[0].area * 0.999 ? 'diện tích lớn nhất trong các thiết diện đi qua các đỉnh' : `bằng ${Math.round((100 * s.area) / all[0].area)}% thiết diện lớn nhất`} (theo tỉ lệ hình đang vẽ)`,
  }));
}
