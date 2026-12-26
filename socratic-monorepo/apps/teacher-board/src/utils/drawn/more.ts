/**
 * Các hình Lí, Hóa, Sinh đọc thêm, đứng SAU các bộ đọc cũ nên không đổi kết quả của chúng:
 * rơi tự do, ném vật, kéo vật, va chạm, hợp lực, vật treo hai dây, hai điện tích, chuyển động tròn,
 * điện phân, pin điện hóa, công thức Lewis, khung lai, sơ đồ tuần hoàn, chuỗi thức ăn.
 */
import {angle, boxOf, dist, headAxis, insidePoly, lenOf, mid, minus, project, toPath, type Pt, spread} from './ink';
import {P, boxPts, hatchPts, ringPts, type Fig, type Found} from './mech';
import {MOLS, METALS} from './sceneMore';
import type {Mole} from './vsepr';
import {artOf, CHAINS, uOfPlace} from './sceneLife';
import {CELLS} from '../presets/hoaScene2';
import type {InkGrip} from '../chalkHold';
import {around, slide, swing} from './grips';
import {clamp, endsOf, gapTo, hatchOf, headsAt, leftover, round, tiltOf, topDown, toSeg, type Blob, type Look, type Note, type Seg} from './shapes';

export type Subj = 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY' | 'MATH' | undefined;
type Read = (L: Look, subject: Subj) => Found | null;
const sgn = (v: number): 1 | -1 => (v < 0 ? -1 : 1);
/** đại lượng không có vị trí trên hình (khối lượng, cường độ dòng điện…): kéo LÊN là tăng */
const UP: Pt = {x: 0, y: -1};
/** bỏ qua `zone` đơn vị đầu: vật vừa đi ngang (đại lượng chính) vừa đi dọc (đại lượng phụ) không bị run tay làm đổi cái phụ */
const past = (d: number, zone: number) => Math.sign(d) * Math.max(0, Math.abs(d) - zone);
/** chọn mục cách mục đang chọn `by` bậc, không vượt hai đầu danh sách */
const nth = (list: string[], was: number | string, by: number) => list[clamp(list.indexOf(String(was)) + Math.round(by), 0, list.length - 1)];
const isBody = (b: Blob) => b.kind !== 'triangle' && b.ob.w < 2.6 * b.ob.h && b.ob.fill > 0.55;
const bodyAt = (b: Blob, c: Pt): Pt[] => (b.kind === 'circle' ? ringPts(c, (b.ob.w + b.ob.h) / 4) : boxPts(c.x - (b.x1 - b.x0) / 2, c.y - (b.y1 - b.y0) / 2, c.x + (b.x1 - b.x0) / 2, c.y + (b.y1 - b.y0) / 2));
const headPts = (a: Pt, b: Pt, s = 12): Pt[] => {
  const d = dist(a, b) || 1;
  const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
  return [P(b.x - ux * s - uy * s * 0.6, b.y - uy * s + ux * s * 0.6), b, P(b.x - ux * s + uy * s * 0.6, b.y - uy * s - ux * s * 0.6)];
};

export interface Arrow {
  strokes: number[];
  /** gốc, ngọn */
  a: Pt;
  b: Pt;
  len: number;
}
/** mũi tên: thân thẳng, đầu vẽ rời hoặc gập liền nét */
export function arrowsOf(L: Look, used: Set<number>, min = 0.07): Arrow[] {
  const out: Arrow[] = [];
  const taken = new Set(used);
  L.D.forEach((ps, i) => {
    if (taken.has(i) || ps.length < 4) return;
    for (const q of [ps, [...ps].reverse()]) {
      const k = q.reduce((m, p, j) => (dist(p, q[0]) > dist(q[m], q[0]) ? j : m), 0);
      const d = dist(q[0], q[k]);
      const tail = q.slice(k);
      const back = Math.max(...tail.map((p) => dist(p, q[k])));
      if (d < min * L.span || back < Math.max(5, 0.055 * d) || back > 0.45 * d || lenOf(tail) < 1.3 * back) continue;
      if (Math.max(...q.slice(0, k + 1).map((p) => project(p, q[0], q[k]).d)) > 0.09 * d) continue;
      out.push({strokes: [i], a: q[0], b: q[k], len: d});
      taken.add(i);
      return;
    }
  });
  // mỗi đầu mũi tên thuộc về thân nào hợp hướng nhất
  // đường có nhiều gạch chéo bám vào là mặt đất, trần nhà: không phải thân mũi tên
  const shafts = L.segs.filter((s) => s.whole && !taken.has(s.i) && s.len >= min * L.span && hatchOf(L, s, taken).length < 5);
  const fits = shafts.flatMap((s) => ([[s.b, s.a], [s.a, s.b]] as const).flatMap(([p, q]) => {
    const near = headsAt(L, p, q, new Set([...taken, s.i])).strokes.filter((i) => boxOf(L.D[i]).size < 0.6 * s.len).slice(0, 5);
    // một nét gập chữ V hoặc hai nét rời; đầu mũi tên khác hay chữ đứng gần không được gộp vào
    return [...near.map((i) => [i]), ...near.flatMap((i, k) => near.slice(k + 1).map((j) => [i, j]))].flatMap((own) => {
      const ps = own.flatMap((i) => L.D[i]);
      const lean = spread(ps, p, q) - (0.6 * boxOf(ps).size > 0.13 * L.span ? 1 : 0) - (0.3 * Math.min(...ps.map((r) => dist(r, p)))) / L.tol;
      // đầu mũi tên thuộc về thân nằm đúng trục của nó, đỉnh gần đầu thân nhất
      const {apex, axis} = headAxis(own.map((i) => L.D[i]));
      return lean > 0.22 ? [{s, p, q, own, rank: -angle(axis, minus(q, p)) / 60 - dist(apex, p) / (3 * L.tol) + (own.length > 1 ? 0.05 : 0)}] : [];
    });
  }));
  for (const {s, p, q, own} of fits.sort((v, w) => w.rank - v.rank)) {
    if ([s.i, ...own].some((i) => taken.has(i))) continue;
    [s.i, ...own].forEach((i) => taken.add(i));
    out.push({strokes: [s.i, ...own], a: q, b: p, len: s.len});
  }
  return out;
}
const eat = (used: Set<number>, ...strokes: number[]) => strokes.forEach((i) => used.add(i));
/** mặt sàn ngang ngay dưới một mức y, kèm gạch chéo */
const floorAt = (L: Look, used: Set<number>, y: number, x: number, gap = 1.3): Seg | undefined =>
  L.segs.filter((s) => !used.has(s.i) && s.tilt < 10 && s.len > 0.22 * L.span && Math.min(s.a.x, s.b.x) < x + L.tol && Math.max(s.a.x, s.b.x) > x - L.tol && Math.abs(mid(s.a, s.b).y - y) < gap * L.tol).sort((p, q) => q.len - p.len)[0];
const ground = (y: number, x0: number, x1: number): Pt[][] => [[P(x0, y), P(x1, y)], ...hatchPts(P(x0, y), P(x1, y), -1)];

// ------------------------------------------------------------------ rơi tự do
export const fall: Read = (L, subject) => {
  if (subject && subject !== 'PHYSICS') return null;
  const {span, tol, loops, segs} = L;
  const bodies = loops.filter((b) => isBody(b) && b.size < 0.34 * span && b.size > 0.025 * span);
  for (const b of bodies.sort((p, q) => p.c.y - q.c.y)) {
    const used = new Set(b.strokes);
    const floors = segs.filter((s) => !used.has(s.i) && s.tilt < 9 && s.whole && s.len > 1.6 * b.size && mid(s.a, s.b).y > b.y1 + 1.1 * b.size && Math.min(s.a.x, s.b.x) < b.c.x + b.size && Math.max(s.a.x, s.b.x) > b.c.x - b.size);
    const f = floors.sort((p, q) => q.len - p.len)[0];
    if (!f) continue;
    const gy = mid(f.a, f.b).y;
    if (gy - b.c.y < 0.28 * span) continue;
    const hatch = hatchOf(L, f, new Set([...used, f.i]));
    eat(used, f.i, ...hatch);
    // vật lúc sau vẽ mờ thêm bên dưới, mũi tên P hay v, đường đo độ cao h
    loops.filter((o) => !o.strokes.some((i) => used.has(i)) && Math.abs(o.c.x - b.c.x) < 0.7 * b.size && o.c.y > b.c.y && o.size < 1.5 * b.size).forEach((o) => eat(used, ...o.strokes));
    const down = arrowsOf(L, used).filter((q) => tiltOf(q.a, q.b) > 72 && Math.abs(q.a.x - b.c.x) < 0.45 * span);
    down.forEach((q) => eat(used, ...q.strokes));
    segs.filter((s) => s.whole && !used.has(s.i) && (s.tilt > 76 || (s.tilt < 10 && s.len < 0.4 * span && Math.min(...endsOf(s).map((p) => gapTo(p, b))) < 2.5 * tol))).forEach((s) => eat(used, s.i));
    if (leftover(L, used).big.length) continue;
    const c = P(b.c.x, b.c.y);
    return {
      label: 'Vật rơi tự do', sure: subject === 'PHYSICS' || hatch.length > 1 || down.some((q) => q.b.y > q.a.y), used,
      fig: {kind: 'fall', num: {h: 20}},
      slots: [{key: 'h', dim: 'length', sym: 'h', at: P(c.x, (c.y + gy) / 2)}, {key: 'h', dim: 'length', sym: 's', at: P(c.x, (c.y + gy) / 2)}],
      hold: (p, v) => clamp(((gy - p.y) / (gy - b.y1 || 1)) * v.h, 1, 100),
      grips: (num) => [slide('vật rơi', around(b.pts), 'h', UP, num.h / Math.max(1, gy - b.y1))],
      tidy: [bodyAt(b, c), ...ground(gy, Math.min(f.a.x, f.b.x), Math.max(f.a.x, f.b.x)), [P(c.x, b.y1 + 8), P(c.x, b.y1 + 8 + 0.35 * (gy - b.y1))], headPts(P(c.x, b.y1), P(c.x, b.y1 + 8 + 0.35 * (gy - b.y1)))],
    };
  }
  return null;
};

// ------------------------------------------------------------------ ném vật
/** y = A x² + B x + C khớp nhất; `off` là độ lệch trung bình */
function parabola(ps: Pt[]) {
  const x0 = ps.reduce((s, p) => s + p.x, 0) / ps.length;
  const k = Math.max(...ps.map((p) => Math.abs(p.x - x0))) || 1;
  const S = [0, 0, 0, 0, 0];
  const T = [0, 0, 0];
  for (const p of ps) {
    const u = (p.x - x0) / k;
    for (let i = 0; i < 5; i++) S[i] += u ** i;
    for (let i = 0; i < 3; i++) T[i] += p.y * u ** i;
  }
  const M = [[S[0], S[1], S[2], T[0]], [S[1], S[2], S[3], T[1]], [S[2], S[3], S[4], T[2]]];
  for (let i = 0; i < 3; i++)
    for (let r = 0; r < 3; r++) {
      if (r === i || !M[i][i]) continue;
      const w = M[r][i] / M[i][i];
      for (let c = i; c < 4; c++) M[r][c] -= w * M[i][c];
    }
  const [c, b, a] = M.map((r, i) => r[3] / (r[i] || 1));
  const at = (x: number) => a * ((x - x0) / k) ** 2 + (b * (x - x0)) / k + c;
  return {A: a / (k * k), at, slope: (x: number) => (2 * a * (x - x0)) / (k * k) + b / k, off: ps.reduce((s, p) => s + Math.abs(p.y - at(p.x)), 0) / ps.length, worst: Math.max(...ps.map((p) => Math.abs(p.y - at(p.x))))};
}
export const thrownArc: Read = (L, subject) => {
  if (subject && subject !== 'PHYSICS') return null;
  const {span, tol, loops, segs, D} = L;
  const ofLoop = new Set(loops.filter((b) => b.strokes.length === 1 || b.size < 0.35 * span).flatMap((b) => b.strokes));
  const cand: {ids: number[]; pts: Pt[]}[] = D.flatMap((ps, i) => (!ofLoop.has(i) && boxOf(ps).x1 - boxOf(ps).x0 > 0.35 * span ? [{ids: [i], pts: ps}] : []));
  // quỹ đạo vẽ đứt nét: nhiều gạch ngắn nối đuôi nhau
  const dash = D.map((ps, i) => ({i, ps, b: boxOf(ps)})).filter(({i, ps, b}) => !ofLoop.has(i) && b.size < 0.2 * span && b.size > 0.015 * span && dist(ps[0], ps[ps.length - 1]) > 0.85 * lenOf(ps));
  if (dash.length >= 4) {
    const chain = (from: (typeof dash)[number]) => {
      const got = [from];
      for (let grew = true; grew; ) {
        grew = false;
        const last = got[got.length - 1];
        const end = last.ps.reduce((m, p) => (p.x > m.x ? p : m));
        const next = dash.filter((q) => !got.includes(q) && q.b.c.x > last.b.c.x).map((q) => ({q, d: Math.min(...q.ps.map((p) => dist(p, end)))})).sort((p, q) => p.d - q.d)[0];
        if (next && next.d < 0.09 * span) (got.push(next.q), (grew = true));
      }
      return got;
    };
    // gạch chéo của mặt đất cũng nối vào đuôi dãy: thử cả các dãy ngắn hơn, dãy nào cong đều mới là quỹ đạo
    dash.map(chain).forEach((g) => {
      for (let n = g.length; n >= 4; n--) cand.push({ids: g.slice(0, n).map((q) => q.i), pts: g.slice(0, n).flatMap((q) => q.ps)});
    });
  }
  for (const c of cand.sort((p, q) => boxOf(q.pts).size - boxOf(p.pts).size)) {
    // nét gập ở đầu mũi tên cuối quỹ đạo không tính vào đường cong
    const b = boxOf(c.pts);
    const w = b.x1 - b.x0;
    if (w < 0.3 * span) continue;
    const q = parabola(c.pts);
    const back = c.ids.length > 1 ? 0 : c.pts.reduce((s, p, i) => (i ? s + Math.max(0, (c.pts[i - 1].x - p.x) * sgn(c.pts[c.pts.length - 1].x - c.pts[0].x)) : 0), 0);
    if (back > 0.08 * w || q.off > 0.028 * b.size + 1.5 || q.worst > 0.075 * b.size + 3) continue;
    // đường gấp khúc (đồ thị v – t hình thang) khớp các đoạn thẳng hơn là khớp parabol
    const legs = c.ids.length === 1 ? segs.filter((s) => s.i === c.ids[0]) : [];
    if (legs.length > 1 && legs.length < 5 && c.pts.reduce((s, p) => s + Math.min(...legs.map((g) => project(p, g.a, g.b).d)), 0) / c.pts.length < 0.7 * q.off) continue;
    const sag = (q.A * w * w) / 4; // độ võng so với dây cung
    const [l, r] = [P(b.x0, q.at(b.x0)), P(b.x1, q.at(b.x1))];
    // ném chúc xuống: đường bay dốc ngay từ chỗ ném nên võng ít hơn hẳn
    const dive = l.y < r.y ? q.slope(l.x) : -q.slope(r.x);
    // bi nằm giữa đầu nét là vật ném; bi đặt trên nét là vật trên dốc, mà dốc vẽ tay cũng hơi cong
    const start = l.y < r.y ? l : r;
    const onLine = loops.some((o) => isBody(o) && o.size < 0.16 * span && dist(o.c, start) < 0.3 * o.size);
    if (sag < (dive < 0.5 ? 0.09 : onLine ? 0.03 : 0.055) * w) continue;
    const used = new Set(c.ids);
    const balls = loops.filter((o) => isBody(o) && o.size < 0.16 * span && !o.strokes.some((i) => used.has(i)) && Math.min(toPath(o.c, c.pts), dist(o.c, l), dist(o.c, r)) < 0.6 * o.size + 1.2 * tol);
    const pointed = arrowsOf(L, new Set([...used, ...balls.flatMap((o) => o.strokes)]));
    /** mũi tên v₀ đi sát theo đường bay; trục toạ độ thì không */
    const along = (a: Arrow, e: Pt) => dist(a.a, e) < 2.4 * tol && angle(minus(a.b, a.a), e === l ? P(1, q.slope(e.x)) : P(-1, -q.slope(e.x))) < 24;
    const at = (e: Pt) => balls.filter((o) => dist(o.c, e) < 0.9 * o.size + 1.5 * tol).length * 2 + pointed.filter((a) => along(a, e)).length * 3 + (e.y < Math.max(l.y, r.y) - 0.12 * span ? 4 : 0);
    const left = at(l) >= at(r);
    const [from, to] = left ? [l, r] : [r, l];
    const dir = left ? 1 : -1;
    const floor = segs.filter((s) => !used.has(s.i) && s.tilt < 8 && s.len > 0.3 * span && Math.abs(mid(s.a, s.b).y - to.y) < 2.2 * tol).sort((p, s) => s.len - p.len)[0];
    if (!floor || (!balls.length && !pointed.some((a) => along(a, from)))) continue;
    const gy = mid(floor.a, floor.b).y;
    balls.forEach((o) => eat(used, ...o.strokes));
    eat(used, floor.i, ...hatchOf(L, floor, used));
    pointed.forEach((a) => eat(used, ...a.strokes));
    // bờ cao, tháp, bàn: nét thẳng đứng hay ngang quanh chỗ ném
    segs.filter((s) => !used.has(s.i) && (s.tilt < 12 || s.tilt > 74) && endsOf(s).every((p) => (p.x - from.x) * dir < 0.12 * span && p.y > from.y - 1.5 * tol && p.y < gy + 1.5 * tol)).forEach((s) => eat(used, s.i));
    loops.filter((o) => !o.strokes.some((i) => used.has(i)) && (o.c.x - from.x) * dir < 0.05 * span && Math.abs(o.y1 - gy) < 1.6 * tol).forEach((o) => eat(used, ...o.strokes));
    if (leftover(L, used).big.length) continue;
    // tỉ lệ: chọn v₀ = 10 m/s rồi suy độ cao theo đúng dáng đường cong
    const raw = (Math.atan(-q.slope(from.x) * dir) * 180) / Math.PI;
    const hpx = Math.max(0, gy - from.y);
    const flat = hpx > 0.1 * span && raw < 11;
    // dốc xuống rõ ngay từ đầu: ném chúc xuống từ trên cao
    const a = hpx > 0.1 * span && raw < -20 ? clamp(Math.round(raw / 5) * 5, -60, 0) : flat ? 0 : clamp(Math.round(raw / 5) * 5, 0, 80);
    const s = 10 / (2 * 100 * Math.cos((a * Math.PI) / 180) ** 2 * q.A); // px mỗi mét
    const h = hpx < 0.07 * span ? 0 : clamp(Math.round(hpx / s), 1, 50);
    if (a < 5 && !h) continue;
    const pts = Array.from({length: 41}, (_, i) => P(b.x0 + (w * i) / 40, q.at(b.x0 + (w * i) / 40)));
    const R = clamp((balls[0]?.size ?? 24) / 2, 8, 22);
    return {
      label: a > 0 ? 'Ném xiên' : a ? 'Ném chúc xuống' : 'Ném ngang', sure: true, used,
      fig: {kind: 'throw', num: {v: 10, a, h}, dir},
      slots: [{key: 'v', dim: 'speed', sym: 'v0', at: from}, {key: 'v', dim: 'speed', sym: 'v', at: from}, {key: 'a', dim: 'angle', sym: 'α', at: from}, {key: 'h', dim: 'length', sym: 'h', at: P(from.x, (from.y + gy) / 2)}],
      hold: (p) => clamp((Math.atan2(from.y - p.y, (p.x - from.x) * dir) * 180) / Math.PI, h ? -60 : 0, 85),
      grips: (num) => {
        const arrow = pointed.find((q) => along(q, from));
        const px = arrow ? arrow.len / (num.v || 10) : 10; // đơn vị bảng cho mỗi m/s
        // ngọn vận tốc đi theo tay: đổi góc và tốc độ cùng lúc
        const aim = (name: string, box: InkGrip['box']): InkGrip => ({
          name, box, move: (to, at, was) => {
            const w = (Number(was.a) * Math.PI) / 180;
            const x = Number(was.v) * Math.cos(w) + ((to.x - at.x) * dir) / px;
            const y = Number(was.v) * Math.sin(w) - (to.y - at.y) / px;
            return {v: Math.hypot(x, y), a: (Math.atan2(y, x) * 180) / Math.PI};
          },
        });
        const ball = balls[0] ? around(balls[0].pts) : around([from], 18);
        // bi: có mũi tên riêng thì bi là độ cao chỗ ném
        const lift = (name: string, box: InkGrip['box']) => slide(name, box, 'h', UP, num.h / Math.max(1, gy - from.y));
        return [
          // thân mũi tên vẽ từ tâm bi hay bị nối liền vào đường bay: khi đó lấy đoạn đầu đường bay làm chỗ cầm
          aim('mũi tên vận tốc', around(arrow ? [arrow.a, arrow.b] : [from, P(from.x + dir * 0.2 * span * Math.cos((num.a * Math.PI) / 180), from.y - 0.2 * span * Math.sin((num.a * Math.PI) / 180))], 12)),
          num.h ? lift('vật ném', ball) : aim('vật ném', ball),
          ...(num.h ? [lift('bờ cao', around([P(from.x, from.y + R), P(from.x, gy)], 14))] : []),
        ];
      },
      tidy: [pts, ringPts(P(from.x, from.y), R), ...ground(gy, Math.min(b.x0 - 30, floor.a.x, floor.b.x), Math.max(b.x1 + 30, floor.a.x, floor.b.x)), ...(h ? [[P(from.x, from.y + R), P(from.x, gy)]] : [])],
    };
  }
  return null;
};

// ------------------------------------------------------------------ kéo vật trên sàn, hai vật va chạm
export const pushOrHit: Read = (L, subject): Found | null => {
  if (subject && subject !== 'PHYSICS') return null;
  const {span, tol, loops, segs} = L;
  const all = loops.filter((b) => isBody(b) && b.size > 0.07 * span && b.size < 0.45 * span);
  // vật nằm trong vật khác hay bánh xe không tính là một vật
  const bodies = all.filter((b) => !all.some((o) => o !== b && o.size > 1.4 * b.size && (insidePoly(b.c, o.pts) || (Math.abs(b.c.y - o.y1) < 0.6 * b.size && b.c.x > o.x0 - b.size && b.c.x < o.x1 + b.size))));
  if (!bodies.length || bodies.length > 2) return null;
  const used = new Set(bodies.flatMap((b) => b.strokes));
  const wheels = loops.filter((o) => !o.strokes.some((i) => used.has(i)) && o.kind !== 'box' && bodies.some((b) => o.size < 0.6 * b.size && Math.abs(o.c.y - b.y1) < 0.8 * o.size && o.c.x > b.x0 - 0.4 * o.size && o.c.x < b.x1 + 0.4 * o.size));
  wheels.forEach((o) => eat(used, ...o.strokes));
  const low = (b: Blob) => Math.max(b.y1, ...wheels.filter((o) => o.c.x > b.x0 - o.size && o.c.x < b.x1 + o.size).map((o) => o.y1));
  const f = floorAt(L, used, Math.max(...bodies.map(low)), bodies[0].c.x);
  if (!f || bodies.some((b) => Math.abs(low(b) - mid(f.a, f.b).y) > 1.5 * tol)) return null;
  eat(used, f.i, ...hatchOf(L, f, used));
  const arrows = arrowsOf(L, used, 0.05);
  const flat = arrows.filter((q) => tiltOf(q.a, q.b) < 16);
  const upright = arrows.filter((q) => tiltOf(q.a, q.b) > 72);
  const near = (q: Arrow, b: Blob) => q.a.y > b.y0 - 1.6 * tol - 0.3 * b.size && q.a.y < b.y1 + 0.5 * tol && Math.min(gapTo(q.a, b), gapTo(q.b, b), insidePoly(q.a, b.pts) ? 0 : Infinity) < 2 * tol + 0.35 * b.size;
  const own = bodies.map((b) => flat.filter((q) => near(q, b)).sort((p, q) => q.len - p.len));
  const gy = mid(f.a, f.b).y;
  if (bodies.length === 2) {
    const [i, j] = bodies[0].c.x < bodies[1].c.x ? [0, 1] : [1, 0];
    const [A, B] = [bodies[i], bodies[j]];
    // một mũi tên nằm giữa hai vật thuộc về vật có gốc mũi tên gần hơn
    const mine = (b: Blob, o: Blob) => flat.filter((q) => near(q, b) && gapTo(q.a, b) <= gapTo(q.a, o)).sort((p, q) => q.len - p.len)[0];
    const [va, vb] = [mine(A, B), mine(B, A)];
    if ((!va && !vb) || B.x0 - A.x1 < 0.06 * span || Math.max(A.size, B.size) > 3 * Math.min(A.size, B.size)) return null;
    arrows.forEach((q) => eat(used, ...q.strokes));
    if (leftover(L, used).big.length) return null;
    const v1 = va ? sgn(va.b.x - va.a.x) * 5 : 0;
    const v2 = vb ? sgn(vb.b.x - vb.a.x) * (va && v1 > 0 && vb.b.x > vb.a.x ? 2 : v1 ? 3 : 5) : 0;
    // hai vật rời xa nhau thì không có va chạm
    if (v1 - v2 <= 0) return null;
    const big = A.ob.w * A.ob.h;
    const k = (B.ob.w * B.ob.h) / big;
    const [m1, m2] = k > 0.72 && k < 1.39 ? [2, 2] : k < 1 ? [4, clamp(round(4 * k, 0.5), 1, 4)] : [clamp(round(4 / k, 0.5), 1, 4), 4];
    const cy = (b: Blob) => P(b.c.x, gy - (b.y1 - b.y0) / 2);
    const pull = (b: Blob, v: number): Pt[][] => {
      if (!v) return [];
      const s = P(b.c.x + sgn(v) * (b.x1 - b.x0) * 0.5, b.y0 - 16);
      const e = P(s.x + sgn(v) * 0.13 * span, s.y);
      return [[s, e], headPts(s, e)];
    };
    return {
      label: 'Hai vật va chạm', sure: true, used, fig: {kind: 'collide', num: {m1, m2, v1, v2}},
      slots: [{key: 'm1', dim: 'mass', sym: 'm1', at: A.c}, {key: 'm2', dim: 'mass', sym: 'm2', at: B.c}, {key: 'v1', dim: 'speed', sym: 'v1', at: P(A.c.x, A.y0)}, {key: 'v2', dim: 'speed', sym: 'v2', at: P(B.c.x, B.y0)}],
      grips: (num) => ([[A, va, 'm1', 'v1', 'trái'], [B, vb, 'm2', 'v2', 'phải']] as const).flatMap(([b, q, m, v, side]) => [
        slide(`xe bên ${side}`, around([...b.pts, ...wheels.filter((o) => o.c.x > b.x0 - o.size && o.c.x < b.x1 + o.size).flatMap((o) => o.pts)], 4), m, UP, 9 / 200),
        ...(q ? [slide(`vận tốc xe bên ${side}`, around([q.a, q.b], 12), v, P(1, 0), (Math.abs(num[v]) || 5) / q.len)] : []),
      ]),
      tidy: [bodyAt(A, cy(A)), bodyAt(B, cy(B)), ...ground(gy, Math.min(f.a.x, f.b.x), Math.max(f.a.x, f.b.x)), ...pull(A, v1), ...pull(B, v2)],
    };
  }
  const b = bodies[0];
  const right = own[0].filter((q) => q.b.x > q.a.x).reduce((s, q) => Math.max(s, q.len), 0);
  const leftA = own[0].filter((q) => q.b.x < q.a.x).reduce((s, q) => Math.max(s, q.len), 0);
  if (!right && !leftA) return null;
  arrows.filter((q) => own[0].includes(q) || (upright.includes(q) && Math.abs(q.a.x - b.c.x) < b.size)).forEach((q) => eat(used, ...q.strokes));
  if (leftover(L, used).big.length) return null;
  // hai mũi tên ngược chiều: mũi tên dài hơn là lực kéo
  const dir: 1 | -1 = right >= leftA ? 1 : -1;
  const what = wheels.length ? 'cart' : b.kind === 'circle' ? 'ball' : 'box';
  // thùng xe nằm trên bánh, không chạm sàn
  const c = P(b.c.x, gy - (wheels.length ? Math.max(0, gy - b.y1) : 0) - (b.y1 - b.y0) / 2);
  const s = P(c.x + (dir * (b.x1 - b.x0)) / 2, c.y);
  const e = P(s.x + dir * Math.max(right, leftA, 0.12 * span), s.y);
  return {
    label: wheels.length ? 'Kéo xe trên mặt ngang' : 'Kéo vật trên mặt ngang', sure: true, used, fig: {kind: 'push', num: {F: 10, m: 2, mu: wheels.length ? 0.05 : 0.3}, dir, body: what},
    slots: [{key: 'F', dim: 'force', sym: 'F', at: e}, {key: 'm', dim: 'mass', sym: 'm', at: c}, {key: 'mu', dim: 'none', sym: 'μ', at: P(c.x, gy)}, {key: 'm', dim: 'force', sym: 'P', at: c, k: 0.1}],
    hold: (p, v) => clamp((((p.x - s.x) * dir) / dist(s, e)) * v.F, 0, 60),
    grips: (num) => {
      const pull = own[0].find((q) => sgn(q.b.x - q.a.x) === dir)!;
      return [
        slide('lực kéo', around([pull.a, pull.b], 12), 'F', P(dir, 0), num.F / dist(s, e)),
        slide(what === 'cart' ? 'xe' : what === 'ball' ? 'bi' : 'vật', around([...b.pts, ...wheels.flatMap((o) => o.pts)], 4), 'm', UP, 19.5 / 200),
        slide('mặt sàn', around([f.a, f.b], 14), 'mu', UP, (what === 'cart' ? 0.2 : 0.8) / 200),
      ];
    },
    tidy: [bodyAt(b, c), ...wheels.map((o) => ringPts(P(o.c.x, gy - o.size / 2), o.size / 2)), ...ground(gy, Math.min(f.a.x, f.b.x, e.x), Math.max(f.a.x, f.b.x, e.x)), [s, e], headPts(s, e)],
  };
};

// ------------------------------------------------------------------ hợp lực hai lực đồng quy
export const forces: Read = (L, subject) => {
  if (subject && subject !== 'PHYSICS') return null;
  const {span, tol, loops, segs} = L;
  // chấm gốc lực, hoặc cả vật với mũi tên vẽ từ mép vật
  const dot = loops.filter((b) => b.size < (b.kind === 'triangle' ? 0.24 : 0.42) * span);
  const arrows = arrowsOf(L, new Set(dot.flatMap((b) => b.strokes)), 0.2).sort((p, q) => q.len - p.len);
  let best: {p: Arrow; q: Arrow; O: Pt} | null = null;
  for (const [i, p] of arrows.entries())
    for (const q of arrows.slice(i + 1)) {
      const gap = dist(p.a, q.a);
      const at = dot.find((b) => Math.max(gapTo(p.a, b), gapTo(q.a, b)) < 1.4 * tol || (insidePoly(p.a, b.pts) && insidePoly(q.a, b.pts)));
      const w = angle(minus(p.b, p.a), minus(q.b, q.a));
      if (w < 12 || w > 168 || (gap > 2 * tol && !at)) continue;
      // hai mũi tên lên trên và sang phải từ một gốc là hệ trục, trừ khi có vật ở gốc
      const axes = [p, q].some((r) => tiltOf(r.a, r.b) < 9 && r.b.x > r.a.x) && [p, q].some((r) => tiltOf(r.a, r.b) > 81 && r.b.y < r.a.y);
      if (axes && !at) continue;
      if (!best || p.len + q.len > best.p.len + best.q.len) best = {p, q, O: at ? at.c : mid(p.a, q.a)};
    }
  if (!best) return null;
  let {p, q} = best;
  const {O} = best;
  // hợp lực đã vẽ sẵn nằm giữa hai lực thành phần
  const extra = arrows.filter((r) => r !== p && r !== q && dist(r.a, O) < 2.5 * tol);
  if (extra.length > 1) return null;
  if (extra.length) {
    const three = [p, q, extra[0]];
    const dir = (r: Arrow) => minus(r.b, r.a);
    const inner = three.find((r) => {
      const [s, t] = three.filter((v) => v !== r);
      return Math.abs(angle(dir(s), dir(r)) + angle(dir(r), dir(t)) - angle(dir(s), dir(t))) < 3;
    });
    if (!inner) return null;
    [p, q] = three.filter((r) => r !== inner);
  }
  const used = new Set([best.p, best.q, ...extra].flatMap((r) => r.strokes));
  dot.filter((b) => dist(b.c, O) < 1.6 * tol + b.size / 2).forEach((b) => eat(used, ...b.strokes));
  // hai cạnh còn lại của hình bình hành
  segs.filter((s) => !used.has(s.i) && s.whole && [p, q].some((r) => Math.min(dist(s.a, r.b), dist(s.b, r.b)) < 2.2 * tol)).forEach((s) => eat(used, s.i));
  // cạnh, đường chéo của hình bình hành mà đầu mũi tên hợp lực bị đọc nhầm sang nét bên cạnh
  const R = P(p.b.x + q.b.x - O.x, p.b.y + q.b.y - O.y);
  const lim = Math.max(2.6 * tol, 0.1 * Math.max(p.len, q.len));
  const corner = (v: Pt) => [O, p.b, q.b, R].findIndex((k) => dist(k, v) < lim);
  segs.filter((s) => !used.has(s.i) && s.whole && s.len > 0.4 * Math.min(p.len, q.len) && corner(s.a) >= 0 && corner(s.b) >= 0 && corner(s.a) !== corner(s.b)).forEach((s) => eat(used, s.i));
  L.D.forEach((ps, i) => !used.has(i) && boxOf(ps).size < 0.13 * span && toPath(R, ps) < lim && eat(used, i));
  if (leftover(L, used).big.length) return null;
  // F₁ là lực gần phương ngang bên phải hơn
  const deg = (r: Arrow) => (Math.atan2(r.a.y - r.b.y, r.b.x - r.a.x) * 180) / Math.PI;
  const [f1, f2] = Math.abs(deg(p)) <= Math.abs(deg(q)) ? [p, q] : [q, p];
  const top = Math.max(f1.len, f2.len);
  const w = Math.round(angle(minus(f1.b, f1.a), minus(f2.b, f2.a)) / 5) * 5;
  const same = Math.min(f1.len, f2.len) / top > 0.88;
  const F = (r: Arrow) => (same ? 10 : clamp(round((10 * r.len) / top, 0.5), 1, 20));
  const to = (r: Arrow) => P(O.x + (r.b.x - r.a.x), O.y + (r.b.y - r.a.y));
  // F₂ quay theo chiều nào thì góc giữa hai lực tăng
  const turns = sgn((f1.b.x - f1.a.x) * (f2.b.y - f2.a.y) - (f1.b.y - f1.a.y) * (f2.b.x - f2.a.x));
  /** đầu mũi tên lực đi theo tay: xa gốc là lực mạnh hơn, quay quanh gốc là đổi góc */
  const tip = (name: string, r: Arrow, key: 'F1' | 'F2', sense: number, size: number): InkGrip => ({
    name,
    box: around([r.b, P(r.b.x + 0.35 * (O.x - r.b.x), r.b.y + 0.35 * (O.y - r.b.y))], 16),
    move: (to, from, was) => {
      const turn = Math.atan2(to.y - O.y, to.x - O.x) - Math.atan2(from.y - O.y, from.x - O.x);
      return {[key]: Number(was[key]) + ((dist(to, O) - dist(from, O)) * size) / r.len, a: Number(was.a) + (sense * Math.atan2(Math.sin(turn), Math.cos(turn)) * 180) / Math.PI};
    },
  });
  return {
    label: 'Hợp hai lực', sure: true, used, fig: {kind: 'forces', num: {F1: F(f1), F2: F(f2), a: w}},
    grips: (num) => [tip('lực F₁', f1, 'F1', -turns, num.F1), tip('lực F₂', f2, 'F2', turns, num.F2)],
    slots: [{key: 'F1', dim: 'force', sym: 'F1', at: f1.b}, {key: 'F2', dim: 'force', sym: 'F2', at: f2.b}, {key: 'a', dim: 'angle', sym: 'α', at: O}],
    tidy: [f1, f2].flatMap((r) => [[O, to(r)], headPts(O, to(r))]).concat(dot.some((b) => dist(b.c, O) < 1.6 * tol + b.size / 2) ? [ringPts(O, 7)] : []),
  };
};

// ------------------------------------------------------------------ vật treo bằng hai dây
export const strings: Read = (L, subject) => {
  if (subject && subject !== 'PHYSICS') return null;
  const {span, tol, loops, segs} = L;
  for (const b of loops.filter((q) => isBody(q) && q.size > 0.05 * span && q.size < 0.4 * span)) {
    const drop = segs.find((s) => s.tilt > 76 && !b.strokes.includes(s.i) && gapTo(topDown(s)[1], b) < 1.5 * tol && topDown(s)[0].y < b.y0 - 0.5 * tol && Math.abs(topDown(s)[1].x - b.c.x) < 0.5 * b.size + tol);
    const knot = drop ? topDown(drop)[0] : P(b.c.x, b.y0);
    const sides = segs.filter((s) => s !== drop && !b.strokes.includes(s.i) && s.tilt > 12 && s.tilt < 82 && s.len > 0.16 * span && dist(topDown(s)[1], knot) < 2 * tol + (drop ? 0 : 0.35 * b.size));
    const pick = (d: 1 | -1) => sides.filter((s) => (topDown(s)[0].x - topDown(s)[1].x) * d > 0).sort((p, q) => q.len - p.len)[0];
    const [l, r] = [pick(-1), pick(1)];
    if (!l || !r) continue;
    const used = new Set([...b.strokes, l.i, r.i, ...(drop ? [drop.i] : [])]);
    const [tl, tr] = [topDown(l)[0], topDown(r)[0]];
    const bars = segs.filter((s) => !used.has(s.i) && (s.tilt < 18 || s.tilt > 72) && (toSeg(tl, s) < 1.7 * tol || toSeg(tr, s) < 1.7 * tol));
    bars.forEach((s) => eat(used, s.i, ...hatchOf(L, s, used)));
    if (!bars.length && subject !== 'PHYSICS') continue;
    arrowsOf(L, used).filter((q) => Math.min(dist(q.a, knot), gapTo(q.a, b)) < 2.2 * tol).forEach((q) => eat(used, ...q.strokes));
    if (leftover(L, used).big.length) continue;
    const lean = (t: Pt) => clamp(Math.round((Math.atan2(Math.abs(t.x - knot.x), knot.y - t.y) * 180) / Math.PI), 5, 85);
    const flat = Math.abs(tl.y - tr.y) < 1.6 * tol;
    const y = (tl.y + tr.y) / 2;
    const top = flat ? [P(tl.x, y), P(tr.x, y)] : [tl, tr];
    const bar = (t: Pt): Pt[][] => [[P(t.x - 34, t.y), P(t.x + 34, t.y)], ...hatchPts(P(t.x - 34, t.y), P(t.x + 34, t.y), 1)];
    const c = P(knot.x, Math.max(b.c.y, knot.y + (b.y1 - b.y0) / 2 + (drop ? 14 : 0)));
    return {
      label: 'Vật treo bằng hai dây', sure: true, used, fig: {kind: 'strings', num: {F1: 10, al: lean(tl), b: lean(tr)}},
      slots: [{key: 'F1', dim: 'force', sym: 'P', at: b.c}, {key: 'F1', dim: 'mass', sym: 'm', at: b.c, k: 10}, {key: 'al', dim: 'angle', sym: 'α', at: mid(tl, knot)}, {key: 'b', dim: 'angle', sym: 'β', at: mid(tr, knot)}],
      grips: () => [
        slide('vật treo', around(b.pts), 'F1', UP, 19 / 200),
        swing('đầu dây trái', around([tl, P(tl.x + 0.35 * (knot.x - tl.x), tl.y + 0.35 * (knot.y - tl.y))], 16), 'al', knot, -1),
        swing('đầu dây phải', around([tr, P(tr.x + 0.35 * (knot.x - tr.x), tr.y + 0.35 * (knot.y - tr.y))], 16), 'b', knot, 1),
      ],
      tidy: [[top[0], knot], [top[1], knot], ...(drop ? [[knot, P(c.x, c.y - (b.y1 - b.y0) / 2)]] : []), bodyAt(b, c), ...(flat ? [[P(tl.x - 34, y), P(tr.x + 34, y)], ...hatchPts(P(tl.x - 34, y), P(tr.x + 34, y), 1)] : [...bar(tl), ...bar(tr)])],
    };
  }
  return null;
};

// ------------------------------------------------------------------ hai điện tích
/** các vòng tròn có dấu + hay − bên trong */
export function signed(L: Look): {b: Blob; s: number; ids: number[]}[] {
  const {span, loops, segs, D} = L;
  const round_ = loops.filter((b) => (b.kind === 'circle' || b.kind === 'oval' || b.kind === 'blob') && b.ob.w < 1.5 * b.ob.h && b.size > 0.06 * span && b.size < 0.42 * span);
  /** dấu trong vòng: +1, −1, 0 khi không có */
  const sign = (b: Blob): {s: number; ids: number[]} => {
    const ids = D.map((_, i) => i).filter((i) => !b.strokes.includes(i) && boxOf(D[i]).size < 0.95 * b.size && dist(boxOf(D[i]).c, b.c) < 0.42 * b.size);
    const flat = segs.filter((s) => ids.includes(s.i) && s.whole && s.tilt < 32);
    const up = segs.filter((s) => ids.includes(s.i) && s.whole && s.tilt > 58);
    if (ids.length === 1 && flat.length === 1) return {s: -1, ids};
    return {s: ids.length === 2 && flat.length === 1 && up.length === 1 && dist(mid(flat[0].a, flat[0].b), mid(up[0].a, up[0].b)) < 0.35 * b.size ? 1 : 0, ids};
  };
  return round_.map((b) => ({b, ...sign(b)})).filter((v) => v.s);
}
export const charges: Read = (L, subject) => {
  if (subject === 'MATH' || subject === 'BIOLOGY') return null;
  const {tol, D} = L;
  const q = signed(L).sort((p, r) => p.b.c.x - r.b.c.x);
  if (q.length !== 2 || Math.max(q[0].b.size, q[1].b.size) > 2 * Math.min(q[0].b.size, q[1].b.size)) return null;
  const [l, r] = q;
  const gap = dist(l.b.c, r.b.c);
  if (gap < 1.4 * Math.max(l.b.size, r.b.size)) return null;
  const used = new Set(q.flatMap((v) => [...v.b.strokes, ...v.ids]));
  // đường nối hai điện tích, mũi tên lực, vài đường sức vẽ tay
  arrowsOf(L, used, 0.05).filter((a) => Math.min(...q.map((v) => gapTo(a.a, v.b))) < 2.5 * tol).forEach((a) => eat(used, ...a.strokes));
  D.forEach((ps, i) => {
    const ends = [ps[0], ps[ps.length - 1]];
    if (!used.has(i) && ends.every((p) => Math.min(...q.map((v) => gapTo(p, v.b))) < 2 * tol)) used.add(i);
  });
  if (leftover(L, used).big.length) return null;
  const mark = (b: Blob, s: number): Pt[][] => {
    const k = 0.24 * b.size;
    return [[P(b.c.x - k, b.c.y), P(b.c.x + k, b.c.y)], ...(s > 0 ? [[P(b.c.x, b.c.y - k), P(b.c.x, b.c.y + k)]] : [])];
  };
  return {
    label: 'Hai điện tích', sure: true, used, fig: {kind: 'charges', num: {q1: 3 * l.s, q2: 3 * r.s, d: 0.5}},
    slots: [{key: 'q1', dim: 'none', sym: 'q1', at: l.b.c}, {key: 'q2', dim: 'none', sym: 'q2', at: r.b.c}, {key: 'd', dim: 'length', sym: 'r', at: mid(l.b.c, r.b.c)}, {key: 'd', dim: 'length', sym: 'd', at: mid(l.b.c, r.b.c)}],
    hold: (p, v) => clamp((dist(p, l.b.c) / gap) * v.d, 0.2, 1),
    // đi ngang: ra xa hay lại gần điện tích kia; đưa hẳn lên, xuống: đổi trị số điện tích
    grips: (num) => ([[l, r, 'q1', 'trái'], [r, l, 'q2', 'phải']] as const).map(([me, other, key, side]): InkGrip => ({
      name: `điện tích bên ${side}`,
      box: around(me.b.pts, 4),
      move: (to, from, was) => ({
        d: Number(was.d) + (((to.x - from.x) * (me.b.c.x - other.b.c.x) + (to.y - from.y) * (me.b.c.y - other.b.c.y)) / gap) * (num.d / gap),
        [key]: Number(was[key]) + (past(from.y - to.y, 40) * 10) / 200,
      }),
    })),
    tidy: q.flatMap((v) => [ringPts(v.b.c, (v.b.ob.w + v.b.ob.h) / 4), ...mark(v.b, v.s)]),
  };
};

// ------------------------------------------------------------------ chuyển động tròn đều
export const orbit: Read = (L, subject) => {
  if (subject && subject !== 'PHYSICS') return null;
  const {span, tol, loops, segs} = L;
  const ring = loops.filter((b) => (b.kind === 'circle' || b.kind === 'oval' || b.kind === 'blob') && b.ob.w < 1.4 * b.ob.h && b.size > 0.42 * span).sort((p, q) => q.size - p.size)[0];
  if (!ring) return null;
  const r = (ring.ob.w + ring.ob.h) / 4;
  const c = ring.ob.c;
  const inner = loops.filter((b) => b !== ring && b.size > 0.5 * r && dist(b.c, c) < 0.3 * r);
  if (inner.length) return null;
  const on = loops.filter((b) => b !== ring && isBody(b) && b.size < 0.55 * r && b.size > 0.06 * r && Math.abs(dist(b.c, c) - r) < 0.3 * b.size + 0.7 * tol);
  if (on.length !== 1) return null;
  const m = on[0];
  const used = new Set([...ring.strokes, ...m.strokes]);
  const arrows = arrowsOf(L, used, 0.06).filter((a) => Math.min(gapTo(a.a, m), insidePoly(a.a, m.pts) ? 0 : Infinity) < 2 * tol);
  arrows.forEach((a) => eat(used, ...a.strokes));
  const spoke = segs.filter((s) => s.whole && !used.has(s.i) && endsOf(s).some((p) => dist(p, c) < 0.22 * r + tol) && endsOf(s).some((p) => gapTo(p, m) < 1.6 * tol || Math.abs(dist(p, c) - r) < 1.4 * tol));
  spoke.forEach((s) => eat(used, s.i));
  // vận tốc vẽ thiếu đầu mũi tên: nét xuất phát từ vật
  L.D.forEach((ps, i) => !used.has(i) && dist(ps[0], ps[ps.length - 1]) < 1.4 * r && Math.min(gapTo(ps[0], m), gapTo(ps[ps.length - 1], m)) < 1.6 * tol && eat(used, i));
  loops.filter((b) => !b.strokes.some((i) => used.has(i)) && b.size < 0.35 * r && dist(b.c, c) < 0.25 * r).forEach((b) => eat(used, ...b.strokes));
  if ((!arrows.length && !spoke.length) || leftover(L, used).big.length) return null;
  const w = Math.atan2(m.c.y - c.y, m.c.x - c.x);
  const at = P(c.x + r * Math.cos(w), c.y + r * Math.sin(w));
  const R = clamp(m.size / 2, 7, 0.2 * r);
  const edge = P(c.x + (r - R) * Math.cos(w), c.y + (r - R) * Math.sin(w));
  const tip = P(at.x + 0.6 * r * Math.sin(w), at.y - 0.6 * r * Math.cos(w));
  return {
    label: 'Chuyển động tròn đều', sure: subject === 'PHYSICS' || arrows.length > 0, used, fig: {kind: 'orbit', num: {r: 1, T: 2, m: 0.5}},
    slots: [{key: 'r', dim: 'length', sym: 'r', at: mid(c, at)}, {key: 'r', dim: 'length', sym: 'R', at: mid(c, at)}, {key: 'T', dim: 'time', sym: 'T', at: c}, {key: 'm', dim: 'mass', sym: 'm', at}],
    hold: (p, v) => clamp((dist(p, c) / r) * v.r, 0.2, 2),
    grips: (num) => {
      const speed = arrows.find((a) => Math.abs(angle(minus(a.b, a.a), minus(m.c, c)) - 90) < 35);
      return [
        {name: 'vật quay', box: around(m.pts, 8), move: (to, from, was) => ({r: Number(was.r) + ((dist(to, c) - dist(from, c)) * num.r) / r})},
        // kéo dài mũi tên vận tốc = quay nhanh hơn: chu kì ngắn lại đúng tỉ lệ
        ...(speed ? [{name: 'mũi tên vận tốc', box: around([speed.a, speed.b], 12), move: (to, from, was) => ({T: (Number(was.T) * speed.len) / Math.max(0.25 * speed.len, speed.len + ((to.x - from.x) * (speed.b.x - speed.a.x) + (to.y - from.y) * (speed.b.y - speed.a.y)) / speed.len)})} satisfies InkGrip] : []),
      ];
    },
    tidy: [ringPts(c, r), ringPts(at, R), [c, edge], [at, tip], headPts(at, tip)],
  };
};

// ------------------------------------------------------------------ điện phân, pin điện hóa
interface Tank {strokes: number[]; x0: number; x1: number; y0: number; y1: number}
function tanksOf(L: Look): Tank[] {
  const {span, tol, loops, segs} = L;
  const out: Tank[] = [];
  const steep = segs.filter((s) => s.tilt > 68 && s.len > 0.16 * span);
  for (const l of steep)
    for (const r of steep) {
      const w = mid(r.a, r.b).x - mid(l.a, l.b).x;
      if (l === r || w < 0.12 * span) continue;
      const [lb, rb] = [topDown(l)[1], topDown(r)[1]];
      if (Math.abs(lb.y - rb.y) > 0.13 * span) continue;
      const floor = segs.find((s) => s !== l && s !== r && s.tilt < 16 && s.len < 1.5 * w && Math.min(dist(s.a, lb), dist(s.b, lb)) < 1.9 * tol && Math.min(dist(s.a, rb), dist(s.b, rb)) < 1.9 * tol);
      if (floor) out.push({strokes: [...new Set([l.i, r.i, floor.i])], x0: mid(l.a, l.b).x, x1: mid(r.a, r.b).x, y0: Math.min(topDown(l)[0].y, topDown(r)[0].y), y1: (lb.y + rb.y) / 2});
    }
  loops.filter((b) => b.kind === 'box' && b.size > 0.2 * span && b.ob.w < 3 * b.ob.h).forEach((b) => out.push({strokes: b.strokes, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1}));
  // cốc không chồng lên nhau, giữ cái lớn hơn
  return out.sort((p, q) => (q.x1 - q.x0) * (q.y1 - q.y0) - (p.x1 - p.x0) * (p.y1 - p.y0)).reduce<Tank[]>((keep, t) => (keep.some((k) => t.x0 < k.x1 - 0.5 * tol && t.x1 > k.x0 + 0.5 * tol && t.y0 < k.y1 && t.y1 > k.y0) || (t.y1 - t.y0) < 0.45 * (t.x1 - t.x0) ? keep : [...keep, t]), []);
}
/** điện cực: thanh, bản mỏng hay đầu dây dẫn cắm từ trên xuống lòng cốc */
function rodsIn(L: Look, t: Tank, skip: number[] = []): {x: number; top: number; bottom: number; strokes: number[]}[] {
  const {tol, loops, segs} = L;
  const [w, h] = [t.x1 - t.x0, t.y1 - t.y0];
  const got: {x: number; top: number; bottom: number; strokes: number[]}[] = [];
  const put = (x: number, top: number, bottom: number, strokes: number[]) => {
    if (x < t.x0 + 0.05 * w || x > t.x1 - 0.05 * w || top > t.y0 + 0.38 * h || bottom < t.y0 + 0.36 * h || bottom > t.y1 + 0.4 * tol || strokes.some((i) => t.strokes.includes(i) || skip.includes(i))) return;
    const same = got.find((g) => Math.abs(g.x - x) < 0.13 * w);
    if (same) (eatList(same.strokes, strokes), (same.top = Math.min(same.top, top)), (same.bottom = Math.max(same.bottom, bottom)));
    else got.push({x, top, bottom, strokes: [...strokes]});
  };
  loops.filter((b) => b.ob.w > 1.9 * b.ob.h && b.y1 - b.y0 > 1.7 * (b.x1 - b.x0) && b.x1 - b.x0 < 0.4 * w).forEach((b) => put(b.c.x, b.y0, b.y1, b.strokes));
  segs.filter((s) => s.tilt > 72 && s.len > 0.25 * h).forEach((s) => put(mid(s.a, s.b).x, topDown(s)[0].y, topDown(s)[1].y, [s.i]));
  return got.sort((p, q) => p.x - q.x);
}
const eatList = (to: number[], from: number[]) => from.forEach((i) => to.includes(i) || to.push(i));
/** phần còn lại của sơ đồ: dây, nguồn, vôn kế ở trên; mực nước, bọt khí ở trong cốc */
const absorb = (L: Look, used: Set<number>, ts: Tank[]) => {
  const [x0, x1, y1] = [Math.min(...ts.map((t) => t.x0)), Math.max(...ts.map((t) => t.x1)), Math.max(...ts.map((t) => t.y1))];
  L.D.forEach((ps, i) => {
    const b = boxOf(ps);
    if (!used.has(i) && b.size >= 0.17 * L.span && b.x0 > x0 - 0.35 * L.span && b.x1 < x1 + 0.35 * L.span && b.y1 < y1 + 0.5 * L.tol) used.add(i);
  });
};
const tankPts = (t: Tank): Pt[] => [P(t.x0, t.y0), P(t.x0, t.y1), P(t.x1, t.y1), P(t.x1, t.y0)];
const plain = (t: string) => t.replace(/\\(?:text|mathrm|mathbf|ce|operatorname)|[{}_^$\\\s]/g, '').replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)));
export const cells: Read = (L, subject): Found | null => {
  if (subject && subject !== 'CHEMISTRY') return null;
  const tanks = tanksOf(L).sort((p, q) => p.x0 - q.x0);
  // nét có hai đầu cắm vào hai cốc: cầu muối, và dây dẫn khi điện cực chỉ vẽ bằng chính đầu dây
  const isIn = (p: Pt, t: Tank) => p.x > t.x0 && p.x < t.x1 && p.y > t.y0 - 0.5 * L.tol && p.y < t.y1;
  const over = tanks.length < 2 ? [] : L.D.map((_, i) => i).filter((i) => {
    const [p, q] = [L.D[i][0], L.D[i][L.D[i].length - 1]];
    return (isIn(p, tanks[0]) && isIn(q, tanks[1])) || (isIn(p, tanks[1]) && isIn(q, tanks[0]));
  }).sort((p, q) => boxOf(L.D[p]).x1 - boxOf(L.D[p]).x0 - boxOf(L.D[q]).x1 + boxOf(L.D[q]).x0);
  const bars = tanks.map((t) => rodsIn(L, t).filter((q) => !q.strokes.some((i) => over.includes(i))));
  const bridge = bars.length === 2 && bars.every((q) => q.length) ? over : over.slice(0, -1);
  const ts = tanks.map((t) => ({t, rods: rodsIn(L, t, bridge)}));
  const two = ts.filter((q) => q.rods.length >= 1).sort((p, q) => p.t.x0 - q.t.x0);
  if (two.length === 2 && two.every((q) => q.rods.length <= 2)) {
    const [A, B] = two;
    if (Math.abs(A.t.y1 - B.t.y1) > 0.12 * L.span) return null;
    const lip = Math.min(A.t.y0, B.t.y0);
    const rods = [A.rods[0], B.rods[B.rods.length - 1]];
    const tube = L.loops.find((b) => b.x0 > A.t.x0 && b.x1 < B.t.x1 && b.x0 < A.t.x1 && b.x1 > B.t.x0 && b.y0 < lip + L.tol);
    if (!bridge.length && !tube) return null;
    const used = new Set([...A.t.strokes, ...B.t.strokes, ...rods.flatMap((q) => q.strokes), ...bridge, ...(tube?.strokes ?? [])]);
    [A, B].forEach((q) => q.rods.forEach((v) => eat(used, ...v.strokes)));
    absorb(L, used, [A.t, B.t]);
    if (leftover(L, used).big.length) return null;
    const [bx0, bx1] = [A.t.x1 - 0.22 * (A.t.x1 - A.t.x0), B.t.x0 + 0.22 * (B.t.x1 - B.t.x0)];
    const deep = (A.t.y0 + A.t.y1) / 2;
    return {
      label: 'Pin điện hóa', sure: true, used, slots: [], fig: {kind: 'galvanic', num: {}},
      tidy: [tankPts(A.t), tankPts(B.t), ...rods.map((q) => [P(q.x, q.top), P(q.x, q.bottom)]), [P(bx0, deep), P(bx0, lip - 24), P(bx1, lip - 24), P(bx1, deep)]],
      refine: (f, notes) => {
        const metal = (x: number, tk: Tank) => notes.filter((n) => n.c.x > tk.x0 - 0.2 * L.span && n.c.x < tk.x1 + 0.2 * L.span).sort((p, q) => Math.abs(p.c.x - x) - Math.abs(q.c.x - x)).map((n) => /(Mg|Al|Zn|Fe|Ni|Sn|Pb|Cu|Ag)/.exec(plain(n.text))?.[1]).find((m) => m && METALS[m]);
        const [l, r] = [metal(rods[0].x, A.t), metal(rods[1].x, B.t)];
        const pick = {L: l ?? (r === 'Zn' ? 'Cu' : 'Zn'), R: r ?? (l === 'Cu' ? 'Ag' : 'Cu')};
        return {...f, pick};
      },
      grips: () => {
        const tubePts = [...bridge.flatMap((i) => L.D[i]), ...(tube?.pts ?? [])];
        const metals = Object.keys(METALS); // xếp theo thế điện cực tăng dần
        return [
          slide('cầu muối', around(tubePts), 'br', UP, 100 / Math.max(60, deep - lip)),
          ...([[A.t, rods[0], 'L', 'cl', 'trái'], [B.t, rods[1], 'R', 'cr', 'phải']] as const).flatMap(([t, rod, metal, conc, side]): InkGrip[] => [
            {name: `điện cực ${side}`, box: around([P(rod.x, Math.max(rod.top, lip - 10)), P(rod.x, rod.bottom)], 14), move: (to, from, was) => ({[metal]: nth(metals, was[metal], (from.y - to.y) / 30)})},
            slide(`cốc ${side}`, around(tankPts(t), 4), conc, UP, 2 / 200),
          ]),
        ];
      },
    };
  }
  const one = ts.find((q) => q.rods.length === 2);
  if (!one || two.length > 1) return null;
  const {t, rods} = one;
  const used = new Set([...t.strokes, ...rods.flatMap((q) => q.strokes)]);
  // phải có dây nối lên trên miệng cốc; hai thanh cắm trong cốc nước chưa phải điện phân
  const above = L.D.map((ps, i) => ({i, b: boxOf(ps)})).filter(({i, b}) => b.y0 < t.y0 - 0.06 * L.span && (!used.has(i) || rods.some((q) => q.strokes.includes(i))) && b.size > 0.05 * L.span);
  if (above.length < 1 || Math.min(...above.map((q) => q.b.y0)) > t.y0 - 0.1 * L.span) return null;
  absorb(L, used, [t]);
  if (leftover(L, used).big.length) return null;
  const top = t.y0 - 0.22 * L.span;
  const cx = (rods[0].x + rods[1].x) / 2;
  return {
    label: 'Bình điện phân', sure: true, used, fig: {kind: 'electrolysis', num: {I: 2, tm: 30}},
    slots: [{key: 'I', dim: 'none', sym: 'I', at: P(cx, top)}, {key: 'tm', dim: 'none', sym: 't', at: P(cx, top)}],
    grips: () => [
      // nguồn: khoảng giữa hai dây, phía trên miệng bình
      slide('nguồn điện', {x0: rods[0].x + 14, y0: Math.min(...above.map((q) => q.b.y0)) - 10, x1: rods[1].x - 14, y1: t.y0 - 10}, 'I', UP, 9.5 / 200),
      // chất bám ở điện cực nhiều dần theo thời gian điện phân
      ...rods.map((q, i) => slide(`điện cực ${i ? 'phải' : 'trái'}`, around([P(q.x, Math.max(q.top, t.y0)), P(q.x, q.bottom)], 14), 'tm', UP, 119 / 200)),
      {name: 'bình điện phân', box: around(tankPts(t), 4), move: (to, from, was) => ({cell: nth(Object.keys(CELLS), was.cell, (to.x - from.x) / 100)})},
    ],
    tidy: [tankPts(t), [P(t.x0, t.y0 + 0.25 * (t.y1 - t.y0)), P(t.x1, t.y0 + 0.25 * (t.y1 - t.y0))], [P(rods[0].x, rods[0].bottom), P(rods[0].x, top), P(cx - 7, top)], [P(rods[1].x, rods[1].bottom), P(rods[1].x, top), P(cx + 7, top)], [P(cx - 7, top - 20), P(cx - 7, top + 20)], [P(cx + 7, top - 11), P(cx + 7, top + 11)]],
    refine: (f, notes) => {
      const s = notes.map((n) => plain(n.text)).join(' ');
      const cell = /Al2?O|criolit|cryolit/i.test(s) ? 'al2o3' : /NaCl|muối ăn/i.test(s) ? 'nacl' : /CuSO|CuCl|Cu/i.test(s) ? 'cuso4' : null;
      return cell ? {...f, pick: {cell}} : f;
    },
  };
};

// ------------------------------------------------------------------ công thức Lewis
export const lewis: Read = (L, subject) => {
  if (subject && subject !== 'CHEMISTRY') return null;
  const {D, span, loops, segs} = L;
  if (D.length < 4 || D.length > 80) return null;
  // các nét chạm nhau là một chữ; vạch liên kết đứng riêng, không chạm chữ nào
  const box = D.map((ps) => boxOf(ps));
  let tall = span;
  const touch = (i: number, j: number) => {
    const lim = Math.min(0.012 * span + 2, 0.2 * tall);
    const [p, q] = [box[i], box[j]];
    return p.x0 < q.x1 + lim && p.x1 > q.x0 - lim && p.y0 < q.y1 + lim && p.y1 > q.y0 - lim && D[i].some((a) => toPath(a, D[j]) < lim);
  };
  // vạch liên kết vẽ hơi cong hay có móc nhỏ ở đầu vẫn là vạch thẳng
  const straight = (i: number): Seg | undefined => {
    // hai điểm xa nhau nhất, để nét đồ lại hai lượt cũng tính
    const far = (p: Pt) => D[i].reduce((m, q) => (dist(p, q) > dist(p, m) ? q : m), p);
    const a = far(D[i][0]);
    const b = far(a);
    const len = dist(a, b);
    return len > 2 && D[i].every((p) => project(p, a, b).d < 0.1 * len) ? {i, a, b, len, tilt: tiltOf(a, b), whole: true} : undefined;
  };
  const groups: number[][] = [];
  const left = new Set(D.map((_, i) => i));
  // chữ H ba nét rời: hai vạch đứng song song và một vạch ngang nối giữa thân hai vạch
  const bars = D.map((_, i) => straight(i)).filter((s): s is Seg => !!s && s.len < 0.3 * span);
  for (const r of bars.filter((s) => s.tilt < 32)) {
    const [p, q] = r.a.x < r.b.x ? [r.a, r.b] : [r.b, r.a];
    const post = (at: Pt) => bars.filter((s) => {
      if (s === r || !left.has(s.i) || s.tilt < 58) return false;
      const [t, d] = topDown(s);
      const f = (at.y - t.y) / (d.y - t.y || 1);
      return f > 0.18 && f < 0.82 && r.len < 1.15 * s.len && Math.abs(t.x + (d.x - t.x) * f - at.x) < 0.3 * s.len;
    }).sort((v, w) => project(at, v.a, v.b).d - project(at, w.a, w.b).d)[0];
    const [v, w] = [post(p), post(q)];
    if (!left.has(r.i) || !v || !w || v === w || Math.max(v.len, w.len) > 1.7 * Math.min(v.len, w.len)) continue;
    groups.push([v.i, w.i, r.i]);
    [v, w, r].forEach((s) => left.delete(s.i));
  }
  // cỡ chữ: các nét cong và thân chữ H; vạch thẳng dài hơn hẳn một chữ luôn là liên kết, kể cả khi chạm chữ
  const tops = [...D.flatMap((_, i) => (left.has(i) && !straight(i) && box[i].size > 0.035 * span ? [box[i].size] : [])), ...groups.map((g) => box[g[0]].size)].sort((p, q) => p - q);
  if (tops.length > 2) tall = tops[tops.length >> 1];
  for (const i of [...left]) {
    const s = tops.length > 2 && straight(i);
    if (s && s.len > 1.25 * tall) (groups.push([i]), left.delete(i));
  }
  for (const i of left) {
    const g = [i];
    left.delete(i);
    for (let k = 0; k < g.length; k++) for (const j of [...left]) if (touch(g[k], j)) (g.push(j), left.delete(j));
    groups.push(g);
  }
  const lone = groups.filter((g) => g.length === 1 && straight(g[0]) && box[g[0]].size > 0.05 * span && box[g[0]].size < 0.5 * span).map((g) => straight(g[0])!);
  const dots = groups.filter((g) => g.length === 1 && box[g[0]].size < 0.035 * span).map((g) => g[0]);
  let atoms = groups.filter((g) => !lone.some((s) => s.i === g[0]) && !dots.includes(g[0])).map((g) => ({g: [...g], b: boxOf(g.flatMap((i) => D[i]))}));
  if (atoms.length < 2 || atoms.length > 14 || !lone.length) return null;
  const h = atoms.map((a) => a.b.y1 - a.b.y0).sort((p, q) => p - q)[atoms.length >> 1];
  const nearest = (p: Pt, d: Pt, reach: number) => {
    let best = {k: -1, u: Infinity};
    atoms.forEach((a, k) => {
      for (let u = 0; u <= reach; u += Math.max(1, 0.06 * h)) {
        const q = P(p.x + d.x * u, p.y + d.y * u);
        const m = 0.16 * h + 0.3 * u; // càng xa càng cho lệch hướng
        if (q.x > a.b.x0 - m && q.x < a.b.x1 + m && q.y > a.b.y0 - m && q.y < a.b.y1 + m) {
          if (u < best.u) best = {k, u};
          break;
        }
      }
    });
    return best.k;
  };
  const bonds: {a: number; b: number; s: Seg}[] = [];
  const stray: Seg[] = [];
  for (const s of lone) {
    // hướng lấy ở phần thân vạch: hai đầu nét hay có móc
    const ps = D[s.i];
    const spot = (t: number) => {
      const p = P(s.a.x + (s.b.x - s.a.x) * t, s.a.y + (s.b.y - s.a.y) * t);
      return ps.reduce((m, q) => (dist(q, p) < dist(m, p) ? q : m));
    };
    const [m0, m1] = [spot(0.2), spot(0.8)];
    const m = dist(m0, m1) || 1;
    const u = P((m1.x - m0.x) / m, (m1.y - m0.y) / m);
    const [a, b] = [nearest(s.a, P(-u.x, -u.y), 1.1 * h), nearest(s.b, u, 1.1 * h)];
    if (a >= 0 && b >= 0 && a !== b) bonds.push({a, b, s});
    else stray.push(s);
  }
  // vạch không nối hai chữ là một nét của chữ bên cạnh ("l" trong Cl)
  for (const s of stray) {
    const m = mid(s.a, s.b);
    const k = atoms.map((a, i) => ({i, d: Math.hypot(Math.max(a.b.x0 - m.x, 0, m.x - a.b.x1), Math.max(a.b.y0 - m.y, 0, m.y - a.b.y1))})).sort((p, q) => p.d - q.d)[0];
    if (k.d > 0.9 * h) return null;
    atoms[k.i].g.push(s.i);
  }
  if (!bonds.length) return null;
  const pairs = new Map<string, {a: number; b: number; n: number}>();
  bonds.forEach(({a, b}) => {
    const key = [Math.min(a, b), Math.max(a, b)].join();
    pairs.set(key, {a: Math.min(a, b), b: Math.max(a, b), n: (pairs.get(key)?.n ?? 0) + 1});
  });
  const links = [...pairs.values()];
  if (links.some((q) => q.n > 3)) return null;
  const degree = atoms.map((_, k) => links.filter((q) => q.a === k || q.b === k).length);
  atoms = atoms.map((a) => ({...a, b: boxOf(a.g.flatMap((i) => D[i]))}));
  const c = degree.indexOf(Math.max(...degree));
  // một nguyên tử trung tâm, mọi nguyên tử khác nối thẳng vào nó; còn lại là phân tử nhiều trung tâm
  const single = links.every((q) => q.a === c || q.b === c) && degree[c] <= 4;
  // cụm chữ không có liên kết: số thứ tự, chữ ghi thêm
  const stars = links.map((q) => ({k: q.a === c ? q.b : q.a, n: q.n}));
  const mean = atoms.filter((_, k) => degree[k]).map((a) => a.b.size);
  if (Math.max(...mean) > 3.6 * Math.min(...mean) || Math.max(...mean) > 0.62 * span) return null;
  // chữ không tính là nét của hình: để lại trên bảng và đem đọc
  const used = new Set([...bonds.map((q) => q.s.i), ...dots]);
  const C0 = atoms[c].b.c;
  const dirs = stars.map((q) => minus(atoms[q.k].b.c, C0));
  const bent = stars.length === 2 && angle(dirs[0], dirs[1]) < 158;
  const order = stars.map((q) => q.n).sort().join('');
  // chữ tròn kín một nét là O; H có ba nét thẳng
  const guessEl = (k: number): string => {
    const g = atoms[k].g;
    if (g.length === 1 && loops.some((b) => b.strokes.includes(g[0]) && b.kind !== 'triangle')) return 'O';
    const own = segs.filter((s) => g.includes(s.i));
    if (g.length === 3 && own.filter((s) => s.tilt > 62).length === 2 && own.filter((s) => s.tilt < 28).length === 1) return 'H';
    if (g.length === 1 && own.length === 3 && own.filter((s) => s.tilt > 62).length === 2) return 'N';
    return '';
  };
  // phân tử bất kì: chữ chưa đọc ra thì đoán theo số liên kết (4 → C, 3 → N, 2 → O, 1 → H)
  const linked = atoms.map((_, k) => k).filter((k) => degree[k]);
  const sum = (k: number) => links.reduce((s, q) => s + (q.a === k || q.b === k ? q.n : 0), 0);
  const whole = (el: (k: number) => string): {g: Mole; known: boolean} => {
    const els = linked.map((k) => ({read: el(k), own: el(k) || ['H', 'H', 'O', 'N', 'C', 'P', 'S'][Math.min(6, sum(k))]}));
    return {
      known: els.every((q) => q.read),
      g: fillH({atoms: linked.map((k, i) => ({el: els[i].own, x: Math.round(atoms[k].b.c.x), y: Math.round(atoms[k].b.c.y)})), bonds: links.map((q) => [linked.indexOf(q.a), linked.indexOf(q.b), q.n])}),
    };
  };
  const elAt = (k: number, notes: Note[]) => {
    const off = (n: Note, i: number) => Math.hypot(Math.max(atoms[i].b.x0 - n.c.x, 0, n.c.x - atoms[i].b.x1), Math.max(atoms[i].b.y0 - n.c.y, 0, n.c.y - atoms[i].b.y1));
    const t = notes.filter((n) => off(n, k) < 0.6 * h && atoms.every((_, i) => off(n, i) >= off(n, k))).map((n) => plain(n.text)).join('');
    return /^(Cl|Br|Be|Al|Si|Xe|H|O|N|C|S|P|F|B|I)$/.exec(t)?.[1] ?? (/^[0o]$/.test(t) ? 'O' : '');
  };
  /** chữ ở nguyên tử k: bộ đọc chữ hay đọc O thành C, nên nét khép kín là O, trừ khi có đủ bốn liên kết của carbon */
  const elOf = (k: number, notes: Note[]) => {
    const [got, seen] = [elAt(k, notes), guessEl(k)];
    return got === 'C' && seen === 'O' && sum(k) < 4 ? 'O' : got || seen;
  };
  if (!single) {
    // cây liền một khối, không vòng; các chữ phải là kí hiệu nguyên tử chứ không phải nhóm CH₃, OH
    if (degree[c] > 6 || links.length !== linked.length - 1 || linked.some((k) => !linked.includes(c) || atoms[k].b.x1 - atoms[k].b.x0 > 1.7 * h)) return null;
    const seen = new Set([c]);
    for (const k of seen) links.forEach((q) => (q.a === k ? seen.add(q.b) : q.b === k && seen.add(q.a)));
    if (seen.size !== linked.length) return null;
    const first = whole(guessEl);
    const ends = linked.filter((k) => degree[k] === 1);
    if (!subject && ends.filter((k) => guessEl(k)).length < 0.6 * ends.length) return null;
    if (degree[c] < 5 && ends.filter((k) => guessEl(k)).length < 0.4 * ends.length) return null;
    return {
      label: 'Cấu trúc phân tử', sure: subject === 'CHEMISTRY' && !atoms.some((a, k) => !degree[k] && a.b.size > 0.6 * h), used: new Set([...bonds.map((q) => q.s.i), ...dots]), slots: [],
      fig: {kind: 'mole', num: {}, g: first.g, guess: !first.known},
      tidy: [...bonds.map(({s}) => [s.a, s.b]), ...dots.map((i) => D[i])],
      grips: () => [
        turner('phân tử', linked.map((k) => atoms[k].b)),
        // đặt tay lên nguyên tử trung tâm nào thì xem quanh nguyên tử đó, đưa ngang để xoay
        ...linked.flatMap((k, i) => (degree[k] > 1 ? [turner(`nguyên tử trung tâm ${i + 1}`, [atoms[k].b], (_to, _from, was): Record<string, string> => ('at' in was ? {at: String(i)} : {}))] : [])),
      ],
      refine: (f, notes) => {
        const q = whole((k) => elOf(k, notes));
        return {...f, g: q.g, guess: !q.known};
      },
    };
  }
  const choose = (mid_: string, outer: string[]) => {
    const score = (id: string) => {
      const m = MOLS[id];
      if (m.e.length !== stars.length) return -9;
      const o = m.o.slice().sort().join('');
      const want = [...m.e];
      const hit = outer.filter((e) => {
        const i = want.indexOf(e);
        if (i >= 0) want.splice(i, 1);
        return i >= 0;
      }).length;
      const wrong = outer.filter((e) => e).length - hit;
      return (o === order ? 4 : 0) + (mid_ === m.c ? 4 : mid_ ? -4 : 0) + 2 * hit - 3 * wrong + (stars.length === 2 && bent === m.ang < 170 ? 1 : 0);
    };
    // nguyên tố đứng ở hai đầu một liên kết: thử cả hai chiều
    const ids = Object.keys(MOLS).map((id) => ({id, s: stars.length === 1 ? Math.max(score(id), scoreFlip(id, mid_, outer, order)) : score(id)}));
    return ids.sort((p, q) => q.s - p.s)[0];
  };
  const hint = {c: guessEl(c), e: stars.map((q) => guessEl(q.k))};
  const first = choose(hint.c, hint.e);
  if (first.s < 0) return null;
  const known = (q: typeof hint) => !!q.c && q.e.every(Boolean);
  // còn chữ không nối vạch nào: dòng chữ, công thức ("F = ma", "AH ⊥ BC"); chưa chọn môn Hóa thì không coi là phân tử
  const loose = atoms.some((a, k) => !degree[k] && a.b.size > 0.6 * h);
  if (loose && !subject) return null;
  const fig: Fig = {kind: 'lewis', num: {}, mol: first.id, guess: !known(hint)};
  return {
    label: 'Cấu trúc phân tử', sure: !loose && (subject === 'CHEMISTRY' || (known(hint) && first.s >= 8)), used, slots: [], fig,
    grips: () => [
      turner('phân tử', atoms.filter((_, k) => degree[k]).map((a) => a.b)),
      // nguyên tử trung tâm: đưa hẳn lên, xuống để đổi sang chất cùng số liên kết
      turner('nguyên tử trung tâm', [atoms[c].b], (to, from, was): Record<string, string> => {
        if (!('m' in was)) return {};
        const same = Object.keys(MOLS).filter((id) => MOLS[id].e.length === MOLS[String(was.m)].e.length);
        return {m: nth(same, was.m, past(from.y - to.y, 30) / 40)};
      }),
    ],
    tidy: [...bonds.map(({s}) => [s.a, s.b]), ...dots.map((i) => D[i])],
    refine: (f, notes) => {
      const own = {c: elOf(c, notes), e: stars.map((q) => elOf(q.k, notes))};
      // hai nét H nối vào một chữ hở miệng: nước vẽ chưa khép vòng, không phải carbon thiếu hai liên kết
      if (own.c === 'C' && sum(c) === 2 && own.e.every((e) => e === 'H')) own.c = 'O';
      const got = choose(own.c, own.e);
      // đọc đủ chữ mà không trùng chất nào trong bảng: dựng đúng phân tử đã vẽ
      const m = MOLS[got.id];
      const sort = (e: string[], o: number[]) => e.map((x, i) => x + o[i]).sort().join();
      const exact = got.s >= 0 && [[own.c, own.e], [own.e[0], [own.c]]].some(([x, e], i) => (!i || stars.length === 1) && x === m.c && sort(e as string[], stars.map((q) => q.n)) === sort(m.e, m.o));
      if (known(own) && !exact) return {kind: 'mole', num: {}, g: whole((k) => elOf(k, notes)).g, guess: false};
      return got.s < 0 ? f : {...f, mol: got.id, guess: !known(own)};
    },
  };
};
/** Công thức vẽ thiếu H (khung C–C–C, C–C–O): thêm H cho đủ hóa trị vào phía còn trống. Có carbon thiếu liên kết mới thêm; CO, CN⁻ giữ nguyên */
const FULL: Record<string, number> = {C: 4, N: 3, O: 2, S: 2};
export function fillH(m: Mole): Mole {
  const at = (i: number) => m.bonds.filter(([a, b]) => a === i || b === i);
  const lack = (i: number) => (FULL[m.atoms[i].el] ?? 0) - at(i).reduce((s, q) => s + q[2], 0);
  const short = (i: number) => m.atoms[i].el === 'C' && lack(i) > 0 && !at(i).some(([a, b, n]) => n === 3 && m.atoms[a === i ? b : a].el !== 'C');
  if (!m.atoms.some((_, i) => short(i))) return m;
  const bare = !m.atoms.some((a) => a.el === 'H');
  const long = m.bonds.reduce((s, [a, b]) => s + dist(m.atoms[a] as Pt, m.atoms[b] as Pt), 0) / m.bonds.length;
  const g: Mole = {atoms: [...m.atoms], bonds: [...m.bonds]};
  m.atoms.forEach((o, i) => {
    if (!short(i) && !(bare && o.el !== 'C')) return;
    const busy = at(i).map(([a, b]) => Math.atan2(m.atoms[a === i ? b : a].y - o.y, m.atoms[a === i ? b : a].x - o.x));
    for (let k = lack(i); k > 0; k--) {
      const room = (w: number) => Math.min(...busy.map((v) => Math.abs(Math.atan2(Math.sin(w - v), Math.cos(w - v)))));
      const w = Array.from({length: 24}, (_, z) => (z * Math.PI) / 12).reduce((p, v) => (room(v) > room(p) + 1e-6 ? v : p));
      busy.push(w);
      g.atoms.push({el: 'H', x: Math.round(o.x + 0.7 * long * Math.cos(w)), y: Math.round(o.y + 0.7 * long * Math.sin(w))});
      g.bonds.push([i, g.atoms.length - 1, 1]);
    }
  });
  return g;
}
/** vùng các chữ nguyên tử: đưa tay ngang là xoay phân tử (cùng thang với vật cầm của cảnh) */
const turner = (name: string, boxes: {x0: number; y0: number; x1: number; y1: number}[], also?: InkGrip['move']): InkGrip => ({
  name,
  box: around(boxes.flatMap((b) => [P(b.x0, b.y0), P(b.x1, b.y1)]), 6),
  move: (to, from, was) => ({rot: Number(was.rot) + (to.x - from.x) / 0.9, ...also?.(to, from, was)}),
});
const scoreFlip = (id: string, a: string, b: string[], order: string) => {
  const m = MOLS[id];
  if (m.e.length !== 1) return -9;
  return (String(m.o[0]) === order ? 4 : 0) + (a === m.e[0] ? 4 : a ? -4 : 0) + (b[0] === m.c ? 2 : b[0] ? -3 : 0);
};

// ------------------------------------------------------------------ sơ đồ tuần hoàn
export const circulation: Read = (L, subject) => {
  if (subject && subject !== 'BIOLOGY') return null;
  const {span, tol, loops, D} = L;
  const nodes = loops.filter((b) => b.size > 0.1 * span && b.size < 0.75 * span && b.ob.fill > 0.5);
  const outer = nodes.filter((b) => !nodes.some((o) => o !== b && o.size > 1.15 * b.size && insidePoly(b.c, o.pts)));
  const rows = outer.sort((p, q) => p.c.y - q.c.y);
  if (rows.length < 3 || rows.length > 4) return null;
  // ba tầng: phổi trên, tim giữa, cơ thể dưới; phổi có thể vẽ hai lá cạnh nhau
  const [lungs, heart, body] = rows.length === 4 ? (Math.abs(rows[0].c.y - rows[1].c.y) < 0.6 * rows[0].size ? [[rows[0], rows[1]], rows[2], rows[3]] : [[], null, null]) : [[rows[0]], rows[1], rows[2]];
  if (!heart || !body || !lungs.length) return null;
  const lx = lungs.reduce((s, b) => s + b.c.x, 0) / lungs.length;
  if (Math.max(...lungs.map((b) => b.y1)) > heart.c.y - 0.1 * span || heart.y1 > body.c.y || Math.abs(lx - heart.c.x) > 0.22 * span || Math.abs(body.c.x - heart.c.x) > 0.22 * span) return null;
  const all = [...lungs, heart, body];
  const used = new Set(all.flatMap((b) => b.strokes));
  D.forEach((ps, i) => {
    const b = boxOf(ps);
    if (!used.has(i) && all.some((o) => insidePoly(b.c, o.pts) && b.size < 1.2 * o.size)) used.add(i);
  });
  // mạch máu: nét mở có hai đầu ở hai khối khác nhau, chia theo bên trái, bên phải
  const at = (p: Pt) => all.map((o, k) => ({k, d: insidePoly(p, o.pts) ? 0 : gapTo(p, o)})).sort((p1, p2) => p1.d - p2.d)[0];
  const seen = {up: new Set<number>(), down: new Set<number>()};
  const links: number[] = [];
  D.forEach((ps, i) => {
    if (used.has(i) || boxOf(ps).size < 0.06 * span) return;
    const [a, b] = [at(ps[0]), at(ps[ps.length - 1])];
    if (Math.max(a.d, b.d) > 2 * tol || a.k === b.k) return;
    const h = lungs.length;
    const side = sgn(ps[ps.length >> 1].x - heart.c.x);
    if (![a.k, b.k].includes(h)) return;
    (Math.min(a.k, b.k) < h ? seen.up : seen.down).add(side);
    links.push(i);
  });
  if (seen.up.size < 2 || seen.down.size < 2) return null;
  // mỗi mạch là động mạch hay tĩnh mạch, của vòng nào: theo khối nó nối tới và bên trái hay phải của tim
  const vessel = (upper: boolean, side: 1 | -1, fallback: Pt): Pt => {
    const i = links.find((k) => (D[k][D[k].length >> 1].y < heart.c.y) === upper && sgn(D[k][D[k].length >> 1].x - heart.c.x) === side);
    return i === undefined ? fallback : D[i][D[i].length >> 1];
  };
  eat(used, ...links);
  arrowsOf(L, used, 0.02).forEach((a) => a.len < 0.17 * span && eat(used, ...a.strokes));
  if (leftover(L, used).big.length) return null;
  return {
    label: 'Sơ đồ tuần hoàn', sure: subject === 'BIOLOGY', used, slots: [], fig: {kind: 'circulation', num: {}},
    grips: () => {
      // nhìn từ phía trước: nửa trái của hình tim là tim phải
      const room = (dx: 1 | -1, dy: 1 | -1) => P(heart.c.x + (dx * (heart.x1 - heart.x0)) / 4, heart.c.y + (dy * (heart.y1 - heart.y0)) / 4);
      const lung = lungs.reduce((a, b) => (a.c.x < b.c.x ? a : b));
      // đường máu đi vẽ trên hình của thầy, khép kín
      const way: [Pt, string][] = [
        [room(1, 1), 'tâm thất trái'], [vessel(false, 1, P(body.c.x + span / 8, (heart.y1 + body.y0) / 2)), 'động mạch chủ'], [body.c, 'mao mạch các cơ quan'], [vessel(false, -1, P(body.c.x - span / 8, (heart.y1 + body.y0) / 2)), 'tĩnh mạch'],
        [room(-1, -1), 'tâm nhĩ phải'], [room(-1, 1), 'tâm thất phải'], [vessel(true, -1, P(heart.c.x - span / 8, (heart.y0 + lung.y1) / 2)), 'động mạch phổi'], [lung.c, 'mao mạch phổi'], [vessel(true, 1, P(heart.c.x + span / 8, (heart.y0 + lung.y1) / 2)), 'tĩnh mạch phổi'], [room(1, -1), 'tâm nhĩ trái'],
      ];
      /** tay ở điểm này của sơ đồ thì hồng cầu ở % mấy của vòng */
      const lap = (p: Pt) => {
        const got = way.map(([a, at], i) => {
          const [b, next] = way[(i + 1) % way.length];
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const f = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          const u = uOfPlace(at);
          return {d: Math.hypot(p.x - a.x - dx * f, p.y - a.y - dy * f), u: u + f * ((uOfPlace(next) - u + 1) % 1)};
        }).sort((v, w) => v.d - w.d)[0];
        return got.u * 100;
      };
      // hồng cầu đuổi theo tay: vừa đặt chưa nhảy, đưa một đoạn là tới đúng chỗ tay
      const move: InkGrip['move'] = (to, from, was) => {
        const c = Number(was.c);
        const d = ((((lap(to) - c + 50) % 100) + 100) % 100) - 50;
        return {c: (c + d * Math.min(1, dist(to, from) / 40) + 100) % 100};
      };
      const rooms = ([[-1, -1, 'tâm nhĩ phải'], [-1, 1, 'tâm thất phải'], [1, -1, 'tâm nhĩ trái'], [1, 1, 'tâm thất trái']] as const).map(([dx, dy, name]): InkGrip => ({name, box: around([P(heart.c.x, heart.c.y), P(dx < 0 ? heart.x0 : heart.x1, dy < 0 ? heart.y0 : heart.y1)], 0), move}));
      return [...rooms, ...lungs.map((b): InkGrip => ({name: 'phổi', box: around(b.pts, 0), move})), {name: 'các cơ quan', box: around(body.pts, 0), move}];
    },
    tidy: [...all.map((b) => (b.kind === 'box' ? boxPts(b.x0, b.y0, b.x1, b.y1) : ringPts(b.c, (b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2))), ...links.map((i) => D[i])],
  };
};

// ------------------------------------------------------------------ chuỗi thức ăn
export const chain: Read = (L, subject) => {
  if (subject && subject !== 'BIOLOGY') return null;
  const {span, tol, D, loops} = L;
  const arrows = arrowsOf(L, new Set(loops.filter((b) => b.size > 0.06 * span).flatMap((b) => b.strokes)), 0.045).filter((q) => tiltOf(q.a, q.b) < 24 && q.len < 0.4 * span).sort((p, q) => p.a.x - q.a.x);
  if (arrows.length < 2 || arrows.length > 5) return null;
  const y = arrows.reduce((s, q) => s + q.a.y, 0) / arrows.length;
  if (arrows.some((q) => Math.abs(q.a.y - y) > 0.09 * span + tol) || new Set(arrows.map((q) => sgn(q.b.x - q.a.x))).size > 1) return null;
  const dir = sgn(arrows[0].b.x - arrows[0].a.x);
  const used = new Set(arrows.flatMap((q) => q.strokes));
  // giữa hai mũi tên liên tiếp phải có chữ hay hình
  const lo = (q: Arrow) => Math.min(q.a.x, q.b.x);
  const hi = (q: Arrow) => Math.max(q.a.x, q.b.x);
  const cuts = [[-Infinity, lo(arrows[0])], ...arrows.slice(1).map((q, i) => [hi(arrows[i]), lo(q)]), [hi(arrows[arrows.length - 1]), Infinity]];
  const cell = cuts.map(([a, b]) => D.map((_, i) => i).filter((i) => !used.has(i) && boxOf(D[i]).c.x > a && boxOf(D[i]).c.x < b && Math.abs(boxOf(D[i]).c.y - y) < 0.24 * span));
  if (cell.some((g) => !g.length)) return null;
  const inCell = new Set(cell.flat());
  if (leftover(L, used).big.some((i) => !inCell.has(i))) return null;
  const n = cell.length;
  const spots = cell.map((g) => boxOf(g.flatMap((i) => D[i])));
  const order = dir > 0 ? spots : [...spots].reverse();
  const refine = (f: Fig, notes: Note[]): Fig => {
    const names = order.map((b) => notes.filter((q) => q.c.x > b.x0 - tol && q.c.x < b.x1 + tol && Math.abs(q.c.y - b.c.y) < 0.2 * span).sort((p, q) => p.c.x - q.c.x).map((q) => q.text.replace(/\\(?:text|mathrm)|[{}\\$]/g, '').trim()).join(' ').trim());
    const good = names.filter((q) => artOf(q)).length;
    return good >= 2 && names.every((q) => q.length > 1) ? {...f, names: names.map((q) => q[0].toUpperCase() + q.slice(1)), guess: false} : f;
  };
  return {
    // chữ chưa đọc ra thì có thể là sơ đồ khác (ADN → ARN → protein): chờ đọc được tên loài mới tự mở
    label: 'Chuỗi thức ăn', sure: false, used, slots: [], fig: {kind: 'chain', num: {}, names: CHAINS[n], guess: true}, refine,
    // nhấc loài nào ra khỏi chỗ là bỏ loài đó (đang bỏ rồi thì trả lại); đưa về chỗ cũ là thôi
    grips: () => order.map((b, i): InkGrip => {
      const box = around([P(b.x0, b.y0), P(b.x1, b.y1)]);
      return {name: `loài thứ ${i + 1}`, box, move: (to, _from, was) => ({cut: to.x > box.x0 && to.x < box.x1 && to.y > box.y0 && to.y < box.y1 ? was.cut : was.cut === String(i) ? '-1' : String(i)})};
    }),
    tidy: arrows.flatMap((q) => [[q.a, q.b], headPts(q.a, q.b)]),
  };
};
