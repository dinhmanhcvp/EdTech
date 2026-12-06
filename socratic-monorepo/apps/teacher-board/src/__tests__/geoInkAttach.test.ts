import {describe, expect, it} from 'vitest';
import {attachInkToScene} from '../utils/geoInkAttach';
import {buildScene, renderScene, type GeoScene} from '../utils/geometryProblem';
import {freePoints, moveFreePoint} from '../utils/geoTools';

/**
 * Chế độ Trực quan hình học: hình đã chuyển từ nét vẽ phải VẼ THÊM được bằng bút — nét vẽ thêm (đường cao, trung tuyến, đoạn nối,
 * đường tròn) trở thành một phần của chính hình đó, giữ tính chất khi kéo đỉnh (không phải mực rời, không thành hình riêng đè lên).
 */
type Pt = {x: number; y: number};
const P = (x: number, y: number) => ({x, y});
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
/** nét thẳng tay: rung ±1,5 px, hai đầu lệch ±j px */
const seg = (a: Pt, b: Pt, j = 5, n = 16) => {
  const [a1, b1] = [P(a.x + rnd() * j, a.y + rnd() * j), P(b.x + rnd() * j, b.y + rnd() * j)];
  return {points: Array.from({length: n + 1}, (_, i) => P(a1.x + ((b1.x - a1.x) * i) / n + rnd() * 1.5, a1.y + ((b1.y - a1.y) * i) / n + rnd() * 1.5))};
};
const circle = (c: Pt, r: number) => ({points: Array.from({length: 91}, (_, i) => {
  const a = 0.4 + (2.05 * Math.PI * i) / 90;
  return P(c.x + r * Math.cos(a) + rnd() * 2, c.y + r * Math.sin(a) + rnd() * 2);
})});
const foot = (p: Pt, a: Pt, b: Pt) => {
  const d = {x: b.x - a.x, y: b.y - a.y};
  const t = ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / (d.x * d.x + d.y * d.y);
  return P(a.x + d.x * t, a.y + d.y * t);
};
const mid = (a: Pt, b: Pt) => P((a.x + b.x) / 2, (a.y + b.y) / 2);

const origin = P(300, 120);
const tri = (): GeoScene => buildScene('Cho tam giác ABC').scene!;
/** vị trí trên bảng của các điểm có tên (như InlineShape vẽ: góc gốc + đỉnh của hình đã vẽ) */
const board = (sc: GeoScene) => {
  const f = renderScene(sc);
  return Object.fromEntries(f.labels.map((n, i) => [n, P(origin.x + f.verts[i].x, origin.y + f.verts[i].y)])) as Record<string, Pt>;
};
type V = [number, number, number];
const perp = (s: GeoScene, p: string, q: string, a: string, b: string) => {
  const [u, v] = [[s.pts[q][0] - s.pts[p][0], s.pts[q][1] - s.pts[p][1]], [s.pts[b][0] - s.pts[a][0], s.pts[b][1] - s.pts[a][1]]];
  return Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
};
const d2 = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const segs = (s: GeoScene) => new Set([...s.edges, ...s.aux].map(([a, b]) => [a, b].sort().join('')));
const dragAll = (s: GeoScene) => {
  const out: GeoScene[] = [];
  for (const n of freePoints(s)) out.push((s = moveFreePoint(s, n, [s.pts[n][0] + 0.4, s.pts[n][1] - 0.3, 0])));
  return out;
};

describe('vẽ thêm bằng bút lên hình phẳng đã dựng (chế độ Trực quan)', () => {
  it('đường cao kẻ từ A vuông góc BC: thêm chân đường cao H vào chính hình, giữ vuông góc khi kéo đỉnh, tam giác không đổi', () => {
    const s0 = tri();
    const v = board(s0);
    const r = attachInkToScene(s0, Infinity, origin, [seg(v.A, foot(v.A, v.B, v.C))])!;
    expect(r).not.toBeNull();
    expect(r.used).toEqual([0]);
    const s = r.scene;
    expect(s.defs?.H).toEqual({k: 'foot', p: 'A', a: 'B', b: 'C'});
    expect(segs(s).has('AH')).toBe(true);
    for (const n of ['A', 'B', 'C']) expect(s.pts[n]).toEqual(s0.pts[n]); // đỉnh cũ đứng yên
    expect(r.notes.join(' ')).toMatch(/đường cao AH/);
    for (const sc of [s, ...dragAll(s)]) expect(perp(sc, 'A', 'H', 'B', 'C')).toBeLessThan(1e-6);
  });

  it('nét từ đỉnh tới giữa cạnh đối: trung tuyến BM, M luôn là trung điểm khi kéo', () => {
    const s0 = tri();
    const v = board(s0);
    const r = attachInkToScene(s0, Infinity, origin, [seg(v.B, mid(v.A, v.C))])!;
    const s = r.scene;
    expect(s.defs?.M).toMatchObject({k: 'seg', t: 0.5});
    expect(segs(s).has('BM')).toBe(true);
    expect(r.notes.join(' ')).toMatch(/trung tuyến BM/);
    for (const sc of [s, ...dragAll(s)]) expect(Math.abs(d2(sc.pts.A, sc.pts.M) - d2(sc.pts.C, sc.pts.M))).toBeLessThan(1e-6);
  });

  it('hai trung tuyến vẽ lần lượt: giao điểm của chúng thành điểm của hình (trọng tâm)', () => {
    const s0 = tri();
    const v = board(s0);
    const r = attachInkToScene(s0, Infinity, origin, [seg(v.B, mid(v.A, v.C)), seg(v.C, mid(v.A, v.B))])!;
    expect(r.used).toEqual([0, 1]);
    const s = r.scene;
    const inter = Object.entries(s.defs ?? {}).filter(([, d]) => d.k === 'inter');
    expect(inter).toHaveLength(1);
    const [g] = inter[0];
    // trọng tâm: chia trung tuyến theo tỉ lệ 2 : 1
    const G = s.pts[g];
    const cx = (s.pts.A[0] + s.pts.B[0] + s.pts.C[0]) / 3;
    const cy = (s.pts.A[1] + s.pts.B[1] + s.pts.C[1]) / 3;
    expect(Math.hypot(G[0] - cx, G[1] - cy)).toBeLessThan(1e-6);
  });

  it('đoạn nối hai đỉnh có sẵn hay chạm một cạnh ở chỗ bất kỳ: điểm trượt trên cạnh, không thêm điểm thừa', () => {
    const s0 = buildScene('Cho hình vuông ABCD').scene!;
    const v = board(s0);
    const r = attachInkToScene(s0, Infinity, origin, [seg(v.A, v.C)])!;
    expect(segs(r.scene).has('AC')).toBe(true);
    expect(Object.keys(r.scene.pts).sort()).toEqual(Object.keys(s0.pts).sort());
    const q = P(v.B.x + (v.C.x - v.B.x) * 0.3, v.B.y + (v.C.y - v.B.y) * 0.3);
    const r2 = attachInkToScene(s0, Infinity, origin, [seg(v.A, q)])!;
    const added = Object.keys(r2.scene.pts).filter((n) => !s0.pts[n]);
    expect(added).toHaveLength(1);
    expect(r2.scene.defs?.[added[0]]).toMatchObject({k: 'seg', a: 'B', b: 'C'});
  });

  it('đường tròn qua ba đỉnh: đường tròn ngoại tiếp (đi theo khi kéo đỉnh)', () => {
    const s0 = tri();
    const v = board(s0);
    // tâm ngoại tiếp trên bảng
    const [a, b, c] = [v.A, v.B, v.C];
    const D = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    const ux = ((a.x ** 2 + a.y ** 2) * (b.y - c.y) + (b.x ** 2 + b.y ** 2) * (c.y - a.y) + (c.x ** 2 + c.y ** 2) * (a.y - b.y)) / D;
    const uy = ((a.x ** 2 + a.y ** 2) * (c.x - b.x) + (b.x ** 2 + b.y ** 2) * (a.x - c.x) + (c.x ** 2 + c.y ** 2) * (b.x - a.x)) / D;
    const r = attachInkToScene(s0, Infinity, origin, [circle(P(ux, uy), Math.hypot(a.x - ux, a.y - uy))])!;
    expect(r).not.toBeNull();
    const cs = r.scene.circles ?? [];
    expect(cs).toHaveLength(1);
    expect(cs[0].of).toEqual({f: 'circum', n: ['A', 'B', 'C']});
  });

  it('nét không chạm hình, hay chỉ là chữ nhỏ viết cạnh hình: không dùng (để nguyên làm mực)', () => {
    const s0 = tri();
    const v = board(s0);
    expect(attachInkToScene(s0, Infinity, origin, [seg(P(1000, 600), P(1150, 640))])).toBeNull();
    // chữ "x" nhỏ cạnh đỉnh A
    expect(attachInkToScene(s0, Infinity, origin, [seg(P(v.A.x + 10, v.A.y - 30), P(v.A.x + 24, v.A.y - 16), 0, 6)])).toBeNull();
    // hình không gian: không gắn
    const cube = buildScene('Cho hình lập phương ABCD.EFGH').scene!;
    expect(attachInkToScene(cube, Infinity, origin, [seg(P(300, 300), P(500, 300))])).toBeNull();
  });
});
