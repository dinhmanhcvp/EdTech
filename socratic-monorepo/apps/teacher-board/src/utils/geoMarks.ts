/**
 * KÍ HIỆU TRÊN HÌNH dựng từ đề, như học sinh đánh dấu trong vở (tính lại mỗi lần vẽ nên luôn theo khi kéo điểm):
 *   - ô vuông góc vuông: hai đoạn đã vẽ cắt nhau vuông góc tại một điểm (chân đường cao, tiếp tuyến ⊥ bán kính có kẻ, đường kính chắn nửa
 *     đường tròn, góc vuông của đề…); hình không gian: đường thẳng DUY NHẤT vuông góc một mặt (SA ⊥ đáy, đường cao SH), chân đường vuông góc;
 *   - vạch bằng nhau: hai nửa của trung điểm, đối xứng qua điểm, cạnh bằng nhau của tam giác (cân, đều) / tứ giác (thoi, vuông), đẳng thức
 *     độ dài cho trong đề ("MD = MB");
 *   - cung góc bằng nhau: phân giác trong;
 *   - độ dài đề cho ("3 cm") cạnh đoạn ấy.
 * Mỗi nhóm bằng nhau một số vạch / số cung riêng (1, 2, 3). Không đánh dấu điều phải chứng minh (bỏ phần sau "chứng minh", KL).
 */
import {add, cross, dot, len, mul, norm, sub, type V3} from './solids';
import type {GeoCircle, GeoDef, GeoLength} from './geometryProblem';

export interface FigureDecor {
  rights: {at: {x: number; y: number}; u: {x: number; y: number}; v: {x: number; y: number}; size: number}[];
  ticks: {at: {x: number; y: number}; dir: {x: number; y: number}; n: number}[];
  arcs: {at: {x: number; y: number}; a1: number; a2: number; r: number; n: number}[];
  /** độ dài đề cho, đặt cạnh đúng đoạn ấy */
  lens?: {at: {x: number; y: number}; text: string; a: string; b: string; /** đoạn có điểm chia ở giữa: đường gióng cho rõ số đo là của cả đoạn */ span?: [{x: number; y: number}, {x: number; y: number}]; /** bán kính, đường kính kẻ thêm để ghi số đo */ line?: [{x: number; y: number}, {x: number; y: number}]}[];
}

export interface MarkInput {
  dim: 2 | 3;
  pts: Map<string, V3>;
  /** điểm đang hiện */
  shown: Set<string>;
  /** các đoạn đang vẽ (cạnh hình + đường phụ), theo tên */
  segs: [string, string][];
  /** cạnh của hình gốc (để nhận tam giác / tứ giác gốc và cạnh khối) */
  edges: [string, string][];
  faces: string[][];
  defs: Map<string, GeoDef>;
  /** lời đề phần gốc (đẳng thức độ dài cho trước) */
  text: string;
  lengths?: GeoLength[];
  /** bán kính (`d`: đường kính) đề cho của đường tròn `c`, tâm tên `o` */
  radii?: {o: string; label: string; d?: true; c: GeoCircle}[];
  pv: (p: V3) => {x: number; y: number};
}

const EPS = 1e-6;
type P2 = {x: number; y: number};
const unit2 = (a: P2, b: P2): P2 | null => {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  return l < 1e-9 ? null : {x: (b.x - a.x) / l, y: (b.y - a.y) / l};
};

/** đường gióng kích thước: đoạn thẳng có vạch nhỏ hai đầu */
export const spanPath = ([p, q]: [P2, P2]): string => {
  const u = unit2(p, q) ?? {x: 1, y: 0};
  const cap = (e: P2) => `M ${e.x - u.y * 5} ${e.y + u.x * 5} L ${e.x + u.y * 5} ${e.y - u.x * 5}`;
  return `M ${p.x} ${p.y} L ${q.x} ${q.y} ${cap(p)} ${cap(q)}`;
};

export function figureMarks(I: MarkInput): FigureDecor {
  const out: FigureDecor = {rights: [], ticks: [], arcs: []};
  const P = (n: string) => I.pts.get(n);
  const segs = I.segs.filter(([a, b]) => P(a) && P(b) && len(sub(P(b)!, P(a)!)) > EPS);
  const allPts = [...I.pts.values()];
  const scale = Math.max(EPS, ...allPts.map((p) => len(sub(p, allPts[0]))));
  const onSeg = (X: V3, a: V3, b: V3) => {
    const d = sub(b, a);
    const t = dot(sub(X, a), d) / dot(d, d);
    return len(cross(d, sub(X, a))) < EPS * scale * len(d) && t > -1e-9 && t < 1 + 1e-9 ? t : null;
  };
  /** các TIA đã vẽ xuất phát từ X (hướng 3D đơn vị, kèm tên đầu kia để biết đoạn) */
  const raysAt = (x: string) => {
    const X = P(x)!;
    const rays: {d: V3; line: number}[] = [];
    segs.forEach(([a, b], i) => {
      const [A, B] = [P(a)!, P(b)!];
      const t = onSeg(X, A, B);
      if (t === null) return;
      const d = norm(sub(B, A));
      if (t > 1e-6) rays.push({d: mul(d, -1), line: i});
      if (t < 1 - 1e-6) rays.push({d, line: i});
    });
    // trùng hướng (hai đoạn nối tiếp trên một đường): giữ một
    return rays.filter((r, k) => !rays.slice(0, k).some((q) => dot(q.d, r.d) > 1 - 1e-9));
  };
  const SZ = 9;
  const pushRight = (x: string, d1: V3, d2: V3) => {
    const X = P(x)!;
    const at = I.pv(X);
    // hướng trên bảng: chiếu một bước nhỏ dọc theo mỗi tia
    const k = scale * 0.05;
    const u = unit2(at, I.pv(add(X, mul(d1, k))));
    const v = unit2(at, I.pv(add(X, mul(d2, k))));
    if (!u || !v) return;
    if (out.rights.some((r) => Math.hypot(r.at.x - at.x, r.at.y - at.y) < 1 && Math.abs(r.u.x * u.y - r.u.y * u.x) < 0.05 && Math.abs(r.v.x * v.y - r.v.y * v.x) < 0.05)) return;
    // hình không gian: hai cạnh của ô là ảnh của hai tia (hình bình hành); hình phẳng: ô vuông
    out.rights.push({at, u, v, size: SZ});
  };

  // ---- góc vuông
  if (I.dim === 2) {
    for (const x of I.shown) {
      if (!P(x)) continue;
      const rays = raysAt(x);
      const done = new Set<string>();
      for (let i = 0; i < rays.length; i++)
        for (let j = i + 1; j < rays.length; j++) {
          const [r1, r2] = [rays[i], rays[j]];
          if (r1.line === r2.line || Math.abs(dot(r1.d, r2.d)) > 1e-7) continue;
          // mỗi cặp đường thẳng một ô (hai đường cắt nhau tạo bốn góc vuông)
          const key = [r1.line, r2.line].sort().join('|');
          if (done.has(key)) continue;
          done.add(key);
          pushRight(x, r1.d, r2.d);
        }
    }
  } else {
    // đường thẳng vuông góc với một mặt: chỉ khi nó là đường DUY NHẤT vuông góc mặt ấy (lăng trụ đứng, lập phương: bỏ)
    const planes = I.faces.filter((f) => f.length >= 3 && f.every((n) => P(n))).map((f) => ({f, n: norm(cross(sub(P(f[1])!, P(f[0])!), sub(P(f[2])!, P(f[0])!)))}));
    for (const {f, n} of planes) {
      if (!(len(n) > 0.5)) continue;
      const inPlane = (X: V3) => Math.abs(dot(sub(X, P(f[0])!), n)) < EPS * scale;
      const perp = segs.filter(([a, b]) => Math.abs(Math.abs(dot(norm(sub(P(b)!, P(a)!)), n)) - 1) < 1e-7 && (inPlane(P(a)!) || inPlane(P(b)!)));
      if (perp.length !== 1) continue;
      const [a, b] = perp[0];
      const foot = inPlane(P(a)!) ? a : b;
      const up = norm(sub(P(foot === a ? b : a)!, P(foot)!));
      const along = raysAt(foot).find((r) => Math.abs(dot(r.d, n)) < 1e-7);
      if (along) pushRight(foot, up, along.d);
    }
    // chân đường vuông góc dựng theo đề (hình chiếu lên đường thẳng)
    for (const [x, d] of I.defs) {
      if (d.k !== 'foot' || !I.shown.has(x) || !P(x) || !P(d.p)) continue;
      const toP = sub(P(d.p)!, P(x)!);
      if (len(toP) < EPS * scale || !segs.some(([a, b]) => (a === x && b === d.p) || (a === d.p && b === x))) continue;
      const along = raysAt(x).find((r) => Math.abs(dot(r.d, norm(toP))) < 1e-7);
      if (along) pushRight(x, norm(toP), along.d);
    }
  }

  // ---- đoạn bằng nhau
  const groups: [string, string][][] = [];
  const used = new Set<string>();
  const k2 = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const drawnOn = (a: string, b: string) => {
    const [A, B] = [P(a), P(b)];
    return !!A && !!B && segs.some(([p, q]) => onSeg(A, P(p)!, P(q)!) !== null && onSeg(B, P(p)!, P(q)!) !== null);
  };
  const addGroup = (g: [string, string][]) => {
    const ok = g.filter(([a, b]) => I.shown.has(a) && I.shown.has(b) && drawnOn(a, b) && !used.has(k2(a, b)));
    if (ok.length < 2) return;
    const L0 = len(sub(P(ok[0][1])!, P(ok[0][0])!));
    if (L0 < EPS * scale || ok.some(([a, b]) => Math.abs(len(sub(P(b)!, P(a)!)) - L0) > 1e-6 * scale)) return;
    ok.forEach(([a, b]) => used.add(k2(a, b)));
    groups.push(ok);
  };
  // đẳng thức trong lời đề (phần giả thiết)
  const gt = I.text.split(/chứng minh|CMR|c\/m|(?:^|[\s;.])(?:KL|cm)\s*[:：]|Tính|tính|Tìm|tìm/u)[0];
  for (const m of gt.matchAll(/(?<![A-Za-z'])([A-Z]'?[A-Z]'?)\s*=\s*([A-Z]'?[A-Z]'?)(?:\s*=\s*([A-Z]'?[A-Z]'?))?(?![A-Za-z'(\d])(?!\s*[+\-*/·.]\s*[A-Za-z\d(])/g)) {
    const ss = [m[1], m[2], m[3]].filter(Boolean).map((s) => (s.match(/[A-Z]'?/g) ?? []) as string[]).filter((s) => s.length === 2) as unknown as [string, string][];
    addGroup(ss);
  }
  for (const [x, d] of I.defs) {
    if ((d.k === 'seg' && d.fix && Math.abs(d.t - 0.5) < 1e-9) || (d.k === 'calc' && d.f === 'mid')) {
      const [a, b] = d.k === 'seg' ? [d.a, d.b] : [d.n[0], d.n[1]];
      addGroup([[a, x], [x, b]]);
    } else if (d.k === 'refp') addGroup([[d.p, d.o], [d.o, x]]);
  }
  // hai tiếp tuyến kẻ từ một điểm: MA = MB
  const tanFrom = new Map<string, string[]>();
  for (const [x, d] of I.defs) if (d.k === 'tan') tanFrom.set(d.p, [...(tanFrom.get(d.p) ?? []), x]);
  for (const [p, ts] of tanFrom) if (ts.length === 2) addGroup(ts.map((x) => [p, x] as [string, string]));
  // điểm nằm giữa một đoạn đã vẽ và cách đều hai đầu (chân đường cao của tam giác cân, giao hai đường chéo…): hai nửa bằng nhau
  for (const x of I.shown) {
    if (!P(x) || x.startsWith('#')) continue;
    for (const [a, b] of segs) {
      if (a === x || b === x || !I.shown.has(a) || !I.shown.has(b) || a.startsWith('#') || b.startsWith('#')) continue;
      const t = onSeg(P(x)!, P(a)!, P(b)!);
      if (t !== null && Math.abs(t - 0.5) < 1e-7) addGroup([[a, x], [x, b]]);
    }
  }
  // cạnh hình gốc: tam giác (cân, đều) mọi cặp cạnh bằng nhau; tứ giác chỉ khi hai cạnh KỀ bằng nhau (thoi, vuông, diều)
  if (I.dim === 2 && I.edges.length >= 3 && I.edges.length <= 4) {
    const es = I.edges;
    const L = (e: [string, string]) => len(sub(P(e[1])!, P(e[0])!));
    const eqL = (e: [string, string], f: [string, string]) => Math.abs(L(e) - L(f)) < 1e-6 * scale;
    if (es.length === 3) addGroup(es.filter((e) => es.some((f) => f !== e && eqL(e, f))));
    else if (es.every((e) => eqL(e, es[0]))) addGroup(es);
    else {
      const adj = es.filter((e, i) => eqL(e, es[(i + 1) % 4]) || eqL(e, es[(i + 3) % 4]));
      if (adj.length === 2) addGroup(adj);
      else if (adj.length === 4) {
        addGroup(adj.filter((e) => eqL(e, adj[0])));
        addGroup(adj.filter((e) => !eqL(e, adj[0])));
      }
    }
  }
  // hai nhóm cùng độ dài và chung một điểm (OA = OC, OB = OD trong hình vuông / chữ nhật) là một nhóm: cùng số vạch
  const gLen = (g: [string, string][]) => len(sub(P(g[0][1])!, P(g[0][0])!));
  for (let i = 0; i < groups.length; i++)
    for (let j = groups.length - 1; j > i; j--)
      if (Math.abs(gLen(groups[i]) - gLen(groups[j])) < 1e-6 * scale && groups[i].flat().some((n) => groups[j].flat().includes(n))) groups[i].push(...groups.splice(j, 1)[0]);
  groups.forEach((g, gi) => {
    for (const [a, b] of g) {
      const [pa, pb] = [I.pv(P(a)!), I.pv(P(b)!)];
      const dir = unit2(pa, pb);
      if (dir) out.ticks.push({at: {x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2}, dir, n: (gi % 3) + 1});
    }
  });

  // ---- góc bằng nhau: phân giác trong
  let ai = 0;
  for (const [x, d] of I.defs) {
    const bis = d.k === 'calc' && d.f === 'bis' ? {v: d.n[0], a: d.n[1], c: d.n[2]} : d.k === 'bisx' ? {v: d.v, a: d.a, c: d.c} : null;
    if (!bis || !I.shown.has(x) || ![bis.v, bis.a, bis.c].every((n) => I.shown.has(n) && P(n))) continue;
    if (!drawnOn(bis.v, x)) continue;
    const at = I.pv(P(bis.v)!);
    const ang = (n: string) => {
      const q = I.pv(P(n)!);
      return Math.atan2(q.y - at.y, q.x - at.x);
    };
    const n = (ai++ % 3) + 1;
    out.arcs.push({at, a1: ang(bis.a), a2: ang(x), r: 17, n}, {at, a1: ang(x), a2: ang(bis.c), r: 17, n});
  }

  // ---- độ dài đề cho: đặt phía ngoài hình, tránh nét, tên đỉnh và nhãn khác
  const lens = (I.lengths ?? []).filter((g) => I.shown.has(g.a) && I.shown.has(g.b) && len(sub(P(g.a)!, P(g.b)!)) > EPS);
  // bán kính: đã kẻ tới một điểm trên đường tròn thì ghi ngay trên đoạn ấy, chưa có thì kẻ một bán kính ở chỗ trống
  const spokes: NonNullable<MarkInput['radii']> = [];
  for (const r of I.radii ?? []) {
    const on = [...I.shown].filter((n) => n !== r.o && P(n) && Math.abs(len(sub(P(n)!, r.c.center)) - r.c.r) < 1e-6 * r.c.r);
    const n = r.d ? undefined : on.find((x) => drawnOn(r.o, x));
    const two = r.d ? on.flatMap((x) => on.map((y) => [x, y])).find(([x, y]) => len(add(sub(P(x)!, r.c.center), sub(P(y)!, r.c.center))) < 1e-6 * r.c.r && drawnOn(x, y)) : undefined;
    const [a, b]: (string | undefined)[] = two ?? [r.o, n];
    if (!a || !b) spokes.push(r);
    else if (!lens.some((g) => (g.a === a && g.b === b) || (g.a === b && g.b === a))) lens.push({a, b, label: r.label});
  }
  if (lens.length || spokes.length) {
    const flat = segs.map(([a, b]) => [I.pv(P(a)!), I.pv(P(b)!)]);
    const dots = [...I.shown].filter((n) => P(n) && !n.startsWith('#')).map((n) => I.pv(P(n)!));
    const mid = {x: dots.reduce((s, p) => s + p.x, 0) / dots.length, y: dots.reduce((s, p) => s + p.y, 0) / dots.length};
    out.lens = [];
    const long = (g: GeoLength) => len(sub(P(g.b)!, P(g.a)!));
    for (const g of [...lens].sort((x, y) => long(x) - long(y))) {
      const [A, B] = [I.pv(P(g.a)!), I.pv(P(g.b)!)];
      const u = unit2(A, B);
      if (!u) continue;
      const hw = g.label.length * 4.2 + 2;
      const HH = 9;
      const hits = (c: P2) => {
        const inBox = (p: P2, w: number, h: number) => Math.abs(p.x - c.x) < w && Math.abs(p.y - c.y) < h;
        let bad = 0;
        for (const [p, q] of flat) for (let s = 0; s <= 24; s++) if (inBox({x: p.x + ((q.x - p.x) * s) / 24, y: p.y + ((q.y - p.y) * s) / 24}, hw, HH)) {
          bad += 3;
          break;
        }
        for (const p of dots) if (inBox(p, hw + 16, HH + 14)) bad += 1.5;
        for (const l of out.lens!) if (inBox(l.at, hw + l.text.length * 4.2 + 4, 2 * HH)) bad += 5;
        return bad;
      };
      const split = !drawnOn(g.a, g.b) || [...I.shown].some((n) => {
        const t = n === g.a || n === g.b || n.startsWith('#') || !P(n) ? null : onSeg(P(n)!, P(g.a)!, P(g.b)!);
        return t !== null && t > 1e-6 && t < 1 - 1e-6;
      });
      if (split) {
        const far = (side: number): [P2, P2] => [A, B].map((p) => ({x: p.x - u.y * side * 34, y: p.y + u.x * side * 34})) as [P2, P2];
        const cost = (side: number) => {
          const [p, q] = far(side);
          const at = {x: (p.x + q.x) / 2, y: (p.y + q.y) / 2};
          return hits(at) + ((mid.x - A.x) * -u.y * side + (mid.y - A.y) * u.x * side > 1 ? 4 : 0);
        };
        const span = far(cost(1) <= cost(-1) ? 1 : -1);
        out.lens.push({at: {x: (span[0].x + span[1].x) / 2, y: (span[0].y + span[1].y) / 2}, text: g.label, a: g.a, b: g.b, span});
        continue;
      }
      let best: {at: P2; s: number} | null = null;
      for (const t of [0.5, 0.36, 0.64])
        for (const side of [1, -1]) {
          const n = {x: -u.y * side, y: u.x * side};
          const off = Math.abs(n.x) * hw + Math.abs(n.y) * HH + 5;
          const at = {x: A.x + (B.x - A.x) * t + n.x * off, y: A.y + (B.y - A.y) * t + n.y * off};
          const inner = (mid.x - A.x) * n.x + (mid.y - A.y) * n.y > 1 ? 0.8 : 0;
          const s = hits(at) + inner + (t === 0.5 ? 0 : 0.6);
          if (!best || s < best.s - 1e-9) best = {at, s};
        }
      out.lens.push({at: best!.at, text: g.label, a: g.a, b: g.b});
    }
    for (const {o, label, d, c} of spokes) {
      const w = norm(c.normal);
      const e1 = norm(c.arc ? c.arc.from : cross(w, Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const e2 = cross(w, e1);
      const O = I.pv(c.center);
      const hw = label.length * 4.2 + 2;
      let best: {at: P2; line: [P2, P2]; s: number} | null = null;
      for (let k = 1; k < 24; k++) {
        const t = ((c.arc?.span ?? 2 * Math.PI) * k) / 24;
        const v = add(mul(e1, c.r * Math.cos(t)), mul(e2, c.r * Math.sin(t)));
        const [p, q] = [d ? I.pv(sub(c.center, v)) : O, I.pv(add(c.center, v))];
        const u = unit2(p, q);
        if (!u) continue;
        // bán kính kẻ thêm tránh chạy sát điểm, nét đã có
        let s = 0;
        for (const x of dots) if (Math.hypot(x.x - O.x, x.y - O.y) > 1 && Math.hypot(x.x - q.x, x.y - q.y) < 26) s += 3;
        for (const [m1, m2] of flat) for (const f of [0.35, 0.6, 0.85]) {
          const [x, y] = [O.x + (q.x - O.x) * f, O.y + (q.y - O.y) * f];
          const L2 = (m2.x - m1.x) ** 2 + (m2.y - m1.y) ** 2 || 1;
          const g = Math.min(1, Math.max(0, ((x - m1.x) * (m2.x - m1.x) + (y - m1.y) * (m2.y - m1.y)) / L2));
          if (Math.hypot(x - m1.x - g * (m2.x - m1.x), y - m1.y - g * (m2.y - m1.y)) < 10) s += 1;
        }
        for (const side of [1, -1]) {
          const n = {x: -u.y * side, y: u.x * side};
          const off = Math.abs(n.x) * hw + Math.abs(n.y) * 9 + 5;
          const f = d ? 0.75 : 0.55;
          const at = {x: p.x + (q.x - p.x) * f + n.x * off, y: p.y + (q.y - p.y) * f + n.y * off};
          let z = s + (n.y > 0 ? 0.2 : 0) + Math.abs(u.y) * 0.1;
          for (const [a, b] of flat) for (let j = 0; j <= 24; j++) if (Math.abs(a.x + ((b.x - a.x) * j) / 24 - at.x) < hw && Math.abs(a.y + ((b.y - a.y) * j) / 24 - at.y) < 9) {
            z += 3;
            break;
          }
          for (const x of dots) if (Math.abs(x.x - at.x) < hw + 14 && Math.abs(x.y - at.y) < 21) z += 1.5;
          for (const l of out.lens) if (Math.abs(l.at.x - at.x) < hw + l.text.length * 4.2 + 4 && Math.abs(l.at.y - at.y) < 18) z += 5;
          if (!best || z < best.s - 1e-9) best = {at, line: [p, q], s: z};
        }
      }
      if (best) out.lens.push({at: best.at, text: label, a: o, b: '', line: best.line});
    }
  }
  return out;
}
