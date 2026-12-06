/**
 * Nét bút VẼ THÊM lên hình phẳng đã dựng (chế độ Trực quan hình học): hiểu từng nét như thầy cô vẽ tiếp trên hình và thêm vào chính hình đó,
 * giữ nguyên tên điểm cũ — trước đây hình đã chuyển thành "hình tĩnh": nét vẽ thêm chỉ là mực rời (hoặc thành một hình riêng đè lên).
 *
 * Đoạn thẳng: mỗi đầu nét bắt vào điểm có sẵn → đầu đó là điểm ấy; chạm cạnh → điểm trên cạnh (vuông góc với cạnh và đầu kia là một điểm:
 * chân đường cao H; gần giữa cạnh: trung điểm M; chỗ khác: điểm trượt trên cạnh); chạm đường tròn → điểm trên đường tròn; không chạm gì → điểm
 * tự do. Nét cắt đường đã vẽ thêm ở khoảng giữa → giao điểm. Nét không chạm hình (hai đầu đều tự do) hoặc ngắn cỡ một chữ: không dùng.
 * Đường tròn: qua mọi đỉnh của đa giác → ngoại tiếp; tiếp xúc ba cạnh tam giác → nội tiếp; tâm ở một điểm → đường tròn tâm đó (qua điểm có sẵn
 * nếu có); còn lại → đường tròn tâm mới O.
 */
import {addCircleOf, addFoot, addFreePoint, addIntersection, addPointOnSegment, addSegment, applyDefs} from './geoTools';
import {renderScene, type GeoCircle, type GeoScene} from './geometryProblem';
import {fitCircle} from './sketchSolid';
import type {V3} from './solids';

type Pt = {x: number; y: number};
export interface InkAttach {
  scene: GeoScene;
  /** chỉ số các nét đã thành một phần của hình (bỏ nét mực đó đi) */
  used: number[];
  /** mô tả ngắn những gì đã thêm ("đường cao AH", "trung tuyến BM", "giao điểm I") */
  notes: string[];
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const pathLen = (ps: Pt[]) => ps.reduce((s, p, i) => (i ? s + dist(p, ps[i - 1]) : 0), 0);
const onSeg = (p: Pt, a: Pt, b: Pt) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1);
  return {t, d: dist(p, {x: a.x + dx * t, y: a.y + dy * t})};
};
/** giao hai đoạn pq, rs: tham số trên mỗi đoạn (null khi song song) */
const cross2 = (p: Pt, q: Pt, r: Pt, s: Pt) => {
  const [ux, uy, vx, vy] = [q.x - p.x, q.y - p.y, s.x - r.x, s.y - r.y];
  const den = ux * vy - uy * vx;
  if (Math.abs(den) < 1e-9) return null;
  const [wx, wy] = [r.x - p.x, r.y - p.y];
  return {t: (wx * vy - wy * vx) / den, u: (wx * uy - wy * ux) / den};
};

/** Đổi tên điểm VỪA thêm sang tên quen dùng trong sách (H chân đường cao, M trung điểm, I giao điểm, O tâm) nếu tên đó còn trống. */
function rename(sc: GeoScene, from: string, prefs: string[]): {scene: GeoScene; name: string} {
  const to = prefs.find((n) => n === from || (!sc.pts[n] && !Object.values(sc.merged ?? {}).some((ns) => ns.includes(n))));
  if (!to || to === from) return {scene: sc, name: from};
  const r = (x: string) => (x === from ? to : x);
  const pts = {...sc.pts, [to]: sc.pts[from]};
  delete pts[from];
  const ptPart = {...sc.ptPart, [to]: sc.ptPart[from]};
  delete ptPart[from];
  const defs = {...(sc.defs ?? {})};
  if (defs[from]) {
    defs[to] = defs[from];
    delete defs[from];
  }
  const scene: GeoScene = {
    ...sc,
    pts,
    ptPart,
    defs,
    order: sc.order.map(r),
    marks: sc.marks.map(r),
    aux: sc.aux.map(([a, b, p]) => [r(a), r(b), p] as [string, string, number]),
    ...(sc.loose ? {loose: sc.loose.map(r)} : {}),
    ...(sc.hiddenLabels ? {hiddenLabels: sc.hiddenLabels.map(r)} : {}),
  };
  return {scene, name: to};
}

/** Hình trên bảng: vị trí (tọa độ bảng) của các điểm có tên, các đoạn, đường tròn; đổi qua lại tọa độ bảng ↔ tọa độ hình (phép đồng dạng). */
function boardView(sc: GeoScene, upTo: number, origin: Pt) {
  const fig = renderScene(sc, upTo);
  const pos = new Map<string, Pt>();
  fig.labels.forEach((n, i) => {
    if (n && !n.startsWith('#') && sc.pts[n]) pos.set(n, {x: origin.x + fig.verts[i].x, y: origin.y + fig.verts[i].y});
  });
  const segs: [string, string][] = fig.edges.map((e) => [fig.labels[e.a], fig.labels[e.b]] as [string, string]).filter(([a, b]) => pos.has(a) && pos.has(b) && a !== b);
  const auxKeys = new Set(sc.aux.map(([a, b]) => [a, b].sort().join('|')));
  // phép đồng dạng z = α·w + β, w = x − i·y (hình: y lên; bảng: y xuống), bình phương nhỏ nhất trên các điểm có tên
  const names = [...pos.keys()];
  const W = names.map((n) => ({x: sc.pts[n][0], y: -sc.pts[n][1]}));
  const Z = names.map((n) => pos.get(n)!);
  const mw = {x: W.reduce((s, p) => s + p.x, 0) / W.length, y: W.reduce((s, p) => s + p.y, 0) / W.length};
  const mz = {x: Z.reduce((s, p) => s + p.x, 0) / Z.length, y: Z.reduce((s, p) => s + p.y, 0) / Z.length};
  let [nr, ni, dd] = [0, 0, 0];
  W.forEach((w, i) => {
    const [a, b] = [w.x - mw.x, w.y - mw.y];
    const [c, d] = [Z[i].x - mz.x, Z[i].y - mz.y];
    nr += c * a + d * b;
    ni += d * a - c * b;
    dd += a * a + b * b;
  });
  const al = dd > 1e-12 ? {x: nr / dd, y: ni / dd} : {x: 1, y: 0};
  const k = Math.hypot(al.x, al.y) || 1;
  const toBoard = (p: V3): Pt => {
    const w = {x: p[0] - mw.x, y: -p[1] - mw.y};
    return {x: mz.x + al.x * w.x - al.y * w.y, y: mz.y + al.y * w.x + al.x * w.y};
  };
  const toScene = (z: Pt): V3 => {
    const [c, d] = [z.x - mz.x, z.y - mz.y];
    const w = {x: (c * al.x + d * al.y) / (k * k), y: (d * al.x - c * al.y) / (k * k)};
    return [w.x + mw.x, -(w.y + mw.y), 0];
  };
  const xs = Z.map((p) => p.x);
  const ys = Z.map((p) => p.y);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
  const circles = (sc.circles ?? []).map((c) => ({c, at: toBoard(c.center), r: c.r * k}));
  return {pos, segs, auxKeys, toBoard, toScene, size, k, circles};
}

type Snap = {k: 'pt'; name: string} | {k: 'seg'; a: string; b: string; t: number} | {k: 'circ'; c: GeoCircle; at: Pt} | {k: 'free'; at: Pt};

/**
 * Thêm các nét `strokes` (tọa độ bảng) vào hình `sc` (đang hiện tới phần `upTo`, góc gốc `origin` trên bảng). null khi hình không phải hình
 * phẳng hoặc không nét nào dùng được.
 */
export function attachInkToScene(sc0: GeoScene, upTo: number, origin: Pt, strokes: {points: Pt[]}[]): InkAttach | null {
  if (sc0.dim !== 2 || Object.keys(sc0.pts).length < 2) return null;
  let sc = sc0;
  const used: number[] = [];
  const notes: string[] = [];
  const part = 0; // nét tự vẽ thêm thuộc phần 0: không mất khi bật/tắt từng phần của đề
  strokes.forEach((st, si) => {
    const pts = st.points;
    if (pts.length < 2) return;
    const v = boardView(sc, upTo, origin);
    const tol = Math.min(40, Math.max(14, 0.07 * v.size));
    const [e1, e2] = [pts[0], pts[pts.length - 1]];
    const chord = dist(e1, e2);
    const L = pathLen(pts);

    // ---- đường tròn vẽ thêm
    const fc = pts.length >= 8 ? fitCircle(pts) : null;
    if (fc && fc.cover >= 300 && fc.rms <= 0.1 * fc.r && fc.r >= Math.max(20, 0.1 * v.size)) {
      const C = {x: fc.cx, y: fc.cy};
      const onC = (p: Pt) => Math.abs(dist(p, C) - fc.r) <= tol;
      const poly = sc.polys?.[0]?.names ?? [];
      const ring = poly.length >= 3 ? poly : [...v.pos.keys()].filter((n) => sc.edges.some((e) => e.includes(n)));
      let next: GeoScene | null = null;
      let note = '';
      if (ring.length >= 3 && ring.every((n) => v.pos.has(n) && onC(v.pos.get(n)!))) {
        next = addCircleOf(sc, 'circum', ring.slice(0, 3), part);
        note = `đường tròn ngoại tiếp ${ring.join('')}`;
        if (next) next.circles![next.circles!.length - 1].label = note;
      } else if (ring.length === 3 && ring.every((n, i) => v.pos.has(n) && Math.abs(onSeg(C, v.pos.get(n)!, v.pos.get(ring[(i + 1) % 3])!).d - fc.r) <= tol)) {
        const n = JSON.parse(JSON.stringify(sc)) as GeoScene;
        const probe = applyDefs({...n, circles: [{center: [0, 0, 0], normal: [0, 0, 1], r: 0, part, label: '', of: {f: 'in', n: ring}}]}).circles![0];
        if (probe.r > 1e-9) {
          note = `đường tròn nội tiếp ${ring.join('')}`;
          n.circles = [...(n.circles ?? []), {...probe, label: note}];
          next = n;
        }
      } else {
        // tâm: điểm có sẵn ở tâm, hoặc điểm mới O
        let cen = [...v.pos].find(([, p]) => dist(p, C) <= tol)?.[0];
        let base = sc;
        if (!cen) {
          const f = addFreePoint(sc, v.toScene(C), part);
          if (!f) return;
          const rn = rename(f.scene, f.name, ['O', 'I', 'K']);
          [base, cen] = [rn.scene, rn.name];
        }
        const through = [...v.pos].find(([n, p]) => n !== cen && onC(p))?.[0];
        next = through ? addCircleOf(base, 'cp', [cen, through], part) : addCircleOf(base, 'cr', [cen], part, +(fc.r / v.k).toFixed(3));
        note = through ? `đường tròn tâm ${cen} qua ${through}` : `đường tròn tâm ${cen}`;
      }
      if (next) {
        sc = next;
        used.push(si);
        notes.push(note);
      }
      return;
    }

    // ---- đoạn thẳng vẽ thêm (nét gần thẳng, dài hơn cỡ một chữ)
    if (L > 1.15 * chord || chord < Math.max(36, 0.15 * v.size)) return;
    const snap = (e: Pt): Snap => {
      let best: Snap | null = null;
      let bd = tol;
      for (const [n, p] of v.pos) {
        const d = dist(e, p);
        if (d <= bd) [best, bd] = [{k: 'pt', name: n}, d];
      }
      if (best) return best;
      bd = tol;
      for (const [a, b] of v.segs) {
        const o = onSeg(e, v.pos.get(a)!, v.pos.get(b)!);
        if (o.t > 0.04 && o.t < 0.96 && o.d <= bd) [best, bd] = [{k: 'seg', a, b, t: o.t}, o.d];
      }
      if (best) return best;
      for (const c of v.circles) if (Math.abs(dist(e, c.at) - c.r) <= tol) return {k: 'circ', c: c.c, at: e};
      return {k: 'free', at: e};
    };
    const ends = [snap(e1), snap(e2)];
    if (ends.every((x) => x.k === 'free')) return; // không chạm hình: để nguyên nét (thành hình riêng nếu là hình)
    const dir = {x: e2.x - e1.x, y: e2.y - e1.y};
    // đầu là điểm có sẵn xử lý trước (để hạ được đường vuông góc từ điểm đó)
    const order = ends[0].k === 'pt' || ends[1].k !== 'pt' ? [0, 1] : [1, 0];
    const got: string[] = [];
    const what: string[] = [];
    let s = sc;
    for (const i of order) {
      const x = ends[i];
      if (x.k === 'pt') {
        got[i] = x.name;
        continue;
      }
      if (x.k === 'seg') {
        const other = got[1 - i];
        const [A, B] = [v.pos.get(x.a)!, v.pos.get(x.b)!];
        const sin = Math.abs(dir.x * (B.y - A.y) - dir.y * (B.x - A.x)) / ((Math.hypot(dir.x, dir.y) * dist(A, B)) || 1);
        // chân đường vuông góc từ `other` trên cạnh (tham số t): trung tuyến của tam giác gần cân cũng gần vuông góc — chọn cách hiểu gần đầu nét hơn
        const O = other ? v.pos.get(other) : undefined;
        const tFoot = O ? onSeg(O, A, B).t : NaN;
        const perpOk = !!other && other !== x.a && other !== x.b && sin >= Math.sin((78 * Math.PI) / 180) && tFoot > 0.02 && tFoot < 0.98;
        const midOk = Math.abs(x.t - 0.5) <= 0.08;
        // hòa (tam giác cân: chân đường cao ≡ trung điểm) → đường cao, như "kẻ đường cao AH" quen dùng
        if (perpOk && (!midOk || Math.abs(x.t - tFoot) <= Math.abs(x.t - 0.5) + 0.02)) {
          // đường vuông góc hạ từ điểm `other` xuống cạnh: chân đường cao (đoạn nối đã có sẵn trong addFoot)
          const f = addFoot(s, other, x.a, x.b, part);
          const rn = rename(f.scene, f.name, ['H', 'K', 'E', 'F']);
          [s, got[i]] = [rn.scene, rn.name];
          what.push(`đường cao ${other}${rn.name}`);
        } else if (midOk) {
          const f = addPointOnSegment(s, x.a, x.b, 0.5, part, undefined, true);
          const rn = rename(f.scene, f.name, ['M', 'N', 'P', 'Q']);
          [s, got[i]] = [rn.scene, rn.name];
          what.push(`trung điểm ${rn.name} của ${x.a}${x.b}`);
        } else {
          const f = addPointOnSegment(s, x.a, x.b, x.t, part);
          [s, got[i]] = [f.scene, f.name];
          what.push(`${f.name} trên ${x.a}${x.b}`);
        }
        continue;
      }
      // trên đường tròn / tự do: điểm kéo được tự do đặt đúng chỗ đầu nét
      const f = addFreePoint(s, v.toScene(x.at), part);
      if (!f) return;
      [s, got[i]] = [f.scene, f.name];
    }
    const [a, b] = got;
    if (!a || !b || a === b) return;
    const had = s.aux.length + s.edges.length;
    s = addSegment(s, a, b, part);
    const isFoot = what.some((w) => w.startsWith('đường cao'));
    if (s.aux.length + s.edges.length === had && !isFoot && what.length === 0) return; // trùng đoạn đã có: không có gì mới
    // nối đỉnh với trung điểm cạnh đối: trung tuyến
    const mid = what.find((w) => w.startsWith('trung điểm'));
    notes.push(isFoot ? what.find((w) => w.startsWith('đường cao'))! : mid && what.length === 1 ? `trung tuyến ${got.join('')}` : `đoạn ${a}${b}${what.length ? ` (${what.join(', ')})` : ''}`);
    // cắt các đường đã vẽ thêm ở khoảng giữa: giao điểm (hai trung tuyến → trọng tâm, hai đường cao → trực tâm…)
    const vb = boardView(s, upTo, origin);
    const [pa, pb] = [vb.pos.get(a), vb.pos.get(b)];
    if (pa && pb) {
      for (const [c, d] of s.aux.map(([p, q]) => [p, q])) {
        if ([c, d].some((n) => n === a || n === b) || !vb.pos.has(c) || !vb.pos.has(d)) continue;
        const x = cross2(pa, pb, vb.pos.get(c)!, vb.pos.get(d)!);
        if (!x || x.t < 0.06 || x.t > 0.94 || x.u < 0.06 || x.u > 0.94) continue;
        const at = {x: pa.x + (pb.x - pa.x) * x.t, y: pa.y + (pb.y - pa.y) * x.t};
        if ([...vb.pos.values()].some((p) => dist(p, at) < 4)) continue;
        const nx = addIntersection(s, a, b, c, d, part);
        if (!nx) continue;
        const nm = nx.order[nx.order.length - 1];
        const rn = rename(nx, nm, ['I', 'G', 'K', 'J']);
        s = rn.scene;
        notes.push(`giao điểm ${rn.name} của ${a}${b} và ${c}${d}`);
      }
    }
    sc = s;
    used.push(si);
  });
  return used.length ? {scene: sc, used, notes} : null;
}
