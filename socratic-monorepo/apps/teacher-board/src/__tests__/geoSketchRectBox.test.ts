import {describe, expect, it} from 'vitest';
import {addRequirement, dragTarget3, fitSceneToBox, freePoints, moveFreePoint, planeTextWithCoords, problemTextForSolid, sketchPlaneTitle, sketchSolidTitle, solidFigureFromSketch} from '../utils/geoTools';
import {makeProjector} from '../utils/geometryProblem';
import {detectPlaneShapeFromStrokes} from '../utils/sketchSolid';
import {buildScene, renderScene, type GeoScene} from '../utils/geometryProblem';
import {detectSolidSketch, frameStrokes} from '../utils/sketchSolid';

/**
 * Lỗi: nét vẽ tay được nhận đúng là "hình hộp chữ nhật" nhưng hình dựng ra chỉ là nét tay nắn thẳng — "Hình hộp ABCD.A'B'C'D'" lấy nguyên
 * tọa độ nét (đáy hình bình hành, ba cạnh tại một đỉnh KHÔNG vuông góc) mỗi khi hình vẽ không theo đúng góc SGK (vẽ đẳng cự, nhìn chếch,
 * cả hình hơi nghiêng). Nay luôn dựng hình hộp chữ nhật / lập phương thật, giữ dáng và tỉ lệ người vẽ (góc nhìn xoay tự do khớp hình vẽ).
 */
type Pt = {x: number; y: number};
type V3 = [number, number, number];
const P = (x: number, y: number) => ({x, y});
const line = (...ps: Pt[]) => {
  const pts: Pt[] = [];
  for (let k = 1; k < ps.length; k++) for (let i = k === 1 ? 0 : 1; i <= 16; i++) pts.push(P(ps[k - 1].x + ((ps[k].x - ps[k - 1].x) * i) / 16, ps[k - 1].y + ((ps[k].y - ps[k - 1].y) * i) / 16));
  return {points: pts};
};
const add = (p: Pt, ...v: Pt[]) => v.reduce((s, q) => P(s.x + q.x, s.y + q.y), p);
/** cạnh dài L theo góc `deg` (trên bảng y hướng xuống, góc đo ngược chiều kim đồng hồ như trên giấy) */
const dir = (deg: number, L: number) => P(L * Math.cos((deg * Math.PI) / 180), -L * Math.sin((deg * Math.PI) / 180));
const turn = (v: Pt, deg: number) => {
  const a = (-deg * Math.PI) / 180;
  return P(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));
};
/**
 * Hình hộp vẽ tay: đỉnh O (dưới-trước), cạnh u, d (mặt đáy), h (lên). Mỗi cạnh một nét như giáo viên vẽ.
 * `hidden`: vẽ cả đỉnh khuất O + d (và ba cạnh của nó); không vẽ thì đỉnh đó bị bỏ trống.
 */
function box(O: Pt, u: Pt, d: Pt, h: Pt, hidden = true, jit: number[][] = []) {
  const j = (p: Pt, i: number) => (jit[i] ? P(p.x + jit[i][0], p.y + jit[i][1]) : p);
  const [A, B, C, D] = [O, add(O, u), add(O, u, d), add(O, d)].map(j);
  const [A1, B1, C1, D1] = [add(O, h), add(O, u, h), add(O, u, d, h), add(O, d, h)].map((p, i) => j(p, i + 4));
  const s = [line(A, B), line(B, B1), line(B1, A1), line(A1, A), line(B, C), line(C, C1), line(C1, B1), line(A1, D1), line(D1, C1)];
  if (hidden) s.push(line(A, D), line(D, C), line(D, D1));
  return {ink: s, drawn: hidden ? [A, B, C, D, A1, B1, C1, D1] : [A, B, C, A1, B1, C1, D1], hiddenPt: D};
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.sqrt(dot(a, a));

const build = (ink: {points: Pt[]}[]) => {
  const sk = detectSolidSketch(frameStrokes(ink))!;
  expect(sk, 'nhận ra khối').toBeTruthy();
  const fig = solidFigureFromSketch(sk.kind, sk.dims, sk.wire)!;
  const sc0 = buildScene(fig.text).scene!;
  const sc: GeoScene = {...sc0, ...(fig.rot ? {rot: fig.rot} : {}), ...(fig.roll ? {roll: fig.roll} : {})};
  return {sk, fig, sc};
};
/** ba cạnh tại A đôi một vuông góc; cạnh đối của mọi mặt song song, bằng nhau (hình hộp chữ nhật thật) */
const isRectBox = (sc: GeoScene) => {
  const p = sc.pts as Record<string, V3>;
  const e = (b: string) => sub(p[b], p.A);
  const [ab, ad, aa] = [e('B'), e('D'), e("A'")];
  const perp = Math.abs(dot(ab, ad)) + Math.abs(dot(ab, aa)) + Math.abs(dot(ad, aa));
  const trans = ['B', 'C', 'D'].every((n) => len(sub(sub(p[`${n}'`], p[n]), aa)) < 1e-9) && len(sub(sub(p.C, p.D), ab)) < 1e-9;
  return perp < 1e-9 * len(ab) ** 2 && trans;
};
/** chuẩn hóa tập điểm (bỏ tịnh tiến, tỉ lệ) */
const normed = (ps: Pt[]) => {
  const c = P(ps.reduce((s, p) => s + p.x, 0) / ps.length, ps.reduce((s, p) => s + p.y, 0) / ps.length);
  const r = Math.sqrt(ps.reduce((s, p) => s + (p.x - c.x) ** 2 + (p.y - c.y) ** 2, 0) / ps.length);
  return ps.map((p) => P((p.x - c.x) / r, (p.y - c.y) / r));
};
/** mỗi đỉnh đã vẽ có một đỉnh hình dựng trùng chỗ (sai lệch ≤ tol theo bán kính trung bình) và ngược lại */
const sameShape = (drawn: Pt[], got: Pt[], tol = 0.06) => {
  const [a, b] = [normed(drawn), normed(got)];
  const near = (xs: Pt[], ys: Pt[]) => xs.every((q) => Math.min(...ys.map((p) => Math.hypot(p.x - q.x, p.y - q.y))) <= tol);
  return near(a, b) && near(b, a);
};
/** đỉnh thấy được (còn ít nhất một cạnh nét liền) và đỉnh khuất của hình đã dựng, theo tọa độ trên bảng */
const seenHidden = (sc: GeoScene) => {
  const f = renderScene(sc);
  const vis = (i: number) => f.edges.some((e) => (e.a === i || e.b === i) && !e.hidden);
  return {seen: f.verts.filter((_, i) => vis(i)), hidden: f.verts.filter((_, i) => !vis(i)), all: f.verts, labels: f.labels};
};

describe('hình hộp chữ nhật vẽ tay KHÔNG theo góc SGK: dựng hình hộp chữ nhật thật, giữ dáng người vẽ', () => {
  const ISO = box(P(400, 450), dir(30, 200), dir(150, 120), P(0, -150));

  it('vẽ đẳng cự (cạnh đáy xiên 30°, cạnh bên đứng): trước đây ra "Hình hộp" đáy hình bình hành, nay ra hình hộp chữ nhật đúng tỉ lệ', () => {
    const {fig, sc} = build(ISO.ink);
    expect(fig.text).toMatch(/^hình hộp chữ nhật ABCD\.A'B'C'D' có /);
    expect(sc.title).toBe("Hình hộp chữ nhật ABCD.A'B'C'D'");
    expect(isRectBox(sc)).toBe(true);
    // góc nhìn đẳng cự (xoay 45°, nghiêng ≈ 35,26°) và nhìn từ trên xuống
    expect(fig.rot).toBeTruthy();
    expect(fig.rot!.pitch).toBeCloseTo(Math.atan(Math.SQRT1_2), 2);
    // ba kích thước thật theo hình vẽ 200 : 120 : 150
    const p = sc.pts as Record<string, V3>;
    const L = [len(sub(p.B, p.A)), len(sub(p.D, p.A)), len(sub(p["A'"], p.A))].sort((a, b) => a - b);
    expect(L[0] / L[2]).toBeCloseTo(120 / 200, 1);
    expect(L[1] / L[2]).toBeCloseTo(150 / 200, 1);
    // hình trên bảng trùng dáng nét vẽ
    expect(sameShape(ISO.drawn, seenHidden(sc).all)).toBe(true);
  });

  it('kéo đỉnh của hình hộp dựng từ nét đẳng cự: vẫn là hình hộp chữ nhật, góc nhìn giữ nguyên', () => {
    const {sc} = build(ISO.ink);
    expect(freePoints(sc)).toEqual(expect.arrayContaining(['A', 'B', 'D']));
    for (const [n, d] of [['B', [0.5, 0, 0.4]], ['D', [-0.3, 0, -0.6]], ['A', [0.2, 0, 0.3]]] as [string, V3][]) {
      const moved = moveFreePoint(sc, n, [sc.pts[n][0] + d[0], sc.pts[n][1] + d[1], sc.pts[n][2] + d[2]]);
      expect(moved.pts[n], n).not.toEqual(sc.pts[n]);
      expect(isRectBox(moved), n).toBe(true);
      expect(moved.rot).toEqual(sc.rot);
    }
  });

  it('vẽ đẳng cự chỉ ba mặt thấy được: đỉnh khuất đúng đỉnh người vẽ bỏ trống, đủ ba nét đứt', () => {
    // A ở góc trái, B góc trước (thấp nhất), D góc sau (khuất, bỏ trống)
    const b = box(P(250, 400), dir(-30, 200), dir(30, 120), P(0, -150), false);
    const {sc} = build(b.ink);
    expect(isRectBox(sc)).toBe(true);
    const {seen, hidden, all} = seenHidden(sc);
    expect(seen).toHaveLength(7);
    expect(hidden).toHaveLength(1);
    expect(sameShape(b.drawn, seen)).toBe(true);
    // đỉnh khuất ở đúng chỗ đỉnh bỏ trống (so trong cùng phép chuẩn hóa với cả hình)
    const nAll = normed([...b.drawn, b.hiddenPt]);
    const nGot = normed(all);
    const hi = all.indexOf(hidden[0]);
    expect(Math.hypot(nGot[hi].x - nAll[7].x, nGot[hi].y - nAll[7].y)).toBeLessThan(0.08);
  });

  it('vẽ kiểu hai điểm tụ (cạnh trước đứng, hai cạnh đáy xiên 20° và 160°): hình hộp chữ nhật, dáng như vẽ', () => {
    const b = box(P(400, 450), dir(20, 220), dir(160, 110), P(0, -170));
    const {fig, sc} = build(b.ink);
    expect(fig.text).toMatch(/^hình hộp chữ nhật /);
    expect(isRectBox(sc)).toBe(true);
    expect(sameShape(b.drawn, seenHidden(sc).all)).toBe(true);
  });

  it('hình lập phương vẽ đẳng cự (ba cạnh vẽ bằng nhau): hình lập phương thật', () => {
    const b = box(P(400, 450), dir(30, 150), dir(150, 150), P(0, -150));
    const {fig, sc} = build(b.ink);
    expect(fig.text).toMatch(/^hình lập phương ABCD\.A'B'C'D'/);
    expect(sc.title).toBe("Hình lập phương ABCD.A'B'C'D'");
    expect(isRectBox(sc)).toBe(true);
    const p = sc.pts as Record<string, V3>;
    expect(len(sub(p.B, p.A))).toBeCloseTo(len(sub(p["A'"], p.A)), 6);
    expect(len(sub(p.D, p.A))).toBeCloseTo(len(sub(p["A'"], p.A)), 6);
  });

  it('hình hộp kiểu SGK nhưng cả hình vẽ nghiêng 20°: hình hộp chữ nhật góc SGK NGHIÊNG đúng 20° như vẽ, giữ tỉ lệ', () => {
    const b = box(P(300, 450), turn(P(240, 0), 20), turn(dir(40, 90), 20), turn(P(0, -150), 20));
    const {fig, sc} = build(b.ink);
    expect(fig.text).toMatch(/^hình hộp chữ nhật ABCD\.A'B'C'D' có /);
    expect(fig.rot).toBeUndefined();
    expect(fig.roll! * (180 / Math.PI)).toBeCloseTo(20, 0);
    expect(isRectBox(sc)).toBe(true);
    // trên bảng: dáng trùng nét vẽ, kể cả độ nghiêng (trước đây dựng thẳng lại)
    expect(sameShape(b.drawn, seenHidden(sc).all, 0.08)).toBe(true);
    // AB : AD : AA' = 240 : 180 : 150 (cạnh lùi vẽ rút ngắn một nửa)
    const p = sc.pts as Record<string, V3>;
    const [ab, ad, aa] = [len(sub(p.B, p.A)), len(sub(p.D, p.A)), len(sub(p["A'"], p.A))];
    expect(ad / ab).toBeCloseTo(180 / 240, 1);
    expect(aa / ab).toBeCloseTo(150 / 240, 1);
  });

  it('hình hộp vẽ ẩu (đỉnh lệch tay 10–14 px, cạnh lùi dài ngắn khác nhau, mặt trước méo): vẫn hình hộp chữ nhật, không thành "Hình hộp" hay "Lăng trụ"', () => {
    const jit = [[0, 0], [10, 4], [-12, 9], [6, -11], [-9, 6], [12, -8], [-10, -12], [8, 13]];
    for (const [name, b] of [
      ['SGK', box(P(200, 420), P(240, 0), dir(42, 100), P(0, -150), false, jit)],
      ['đẳng cự', box(P(400, 450), dir(30, 200), dir(150, 120), P(0, -150), true, jit)],
    ] as const) {
      const {fig, sc} = build(b.ink);
      expect(fig.text, name).toMatch(/^hình hộp chữ nhật |^hình lập phương /);
      expect(isRectBox(sc), name).toBe(true);
      // dáng gần nét vẽ (nét lệch tay ~10% bán kính hình nên cho rộng hơn)
      const {all, seen} = seenHidden(sc);
      expect(sameShape(b.drawn, all.length === b.drawn.length ? all : seen, 0.2), name).toBe(true);
    }
  });

  it('hình hộp vẽ đúng góc SGK: như cũ (góc SGK, không xoay)', () => {
    const b = box(P(200, 400), P(240, 0), dir(40, 90), P(0, -150));
    const {fig, sc} = build(b.ink);
    expect(fig.rot).toBeUndefined();
    expect(fig.text).toBe(problemTextForSolid('box', {}, detectSolidSketch(frameStrokes(b.ink))!.wire));
    expect(isRectBox(sc)).toBe(true);
  });
});

describe('nhãn nhận dạng luôn khớp hình dựng ra', () => {
  it('hình hộp đẳng cự: nhãn "Hình hộp chữ nhật …" (trước đây bộ nhận dạng gọi "Hình lập phương" theo tỉ lệ nét còn hình thì là "Hình hộp")', () => {
    const b = box(P(400, 450), dir(30, 200), dir(150, 120), P(0, -150));
    const sk = detectSolidSketch(frameStrokes(b.ink))!;
    expect(sketchSolidTitle(sk)).toBe("Hình hộp chữ nhật ABCD.A'B'C'D'");
  });

  it('lăng trụ đáy tứ giác bất kì (vẽ cố ý): bộ nhận dạng khối gọi "box" nhưng nhãn và hình đều là lăng trụ', () => {
    const [A, B, C, D] = [P(580, 90), P(490, 320), P(520, 497), P(622, 402)];
    const ink = [line(A, B, C, D, A), line(A, P(140, 96)), line(P(185, 96), P(100, 283)), line(B, P(115, 340)), line(P(115, 340), P(126, 482)), line(C, P(170, 522))];
    const sk = detectSolidSketch(frameStrokes(ink))!;
    expect(sk.kind).toBe('box');
    const title = sketchSolidTitle(sk);
    expect(title).toBe("Lăng trụ ABCD.A'B'C'D'");
    expect(buildScene(solidFigureFromSketch(sk.kind, sk.dims, sk.wire)!.text).scene!.title).toBe(title);
  });
});

describe('hình có góc xoay tự do đặt đúng chỗ, đúng cỡ nét vẽ', () => {
  it('fitSceneToBox: hình xoay tự do vừa khít khung nét, góc trên-trái ở gốc', () => {
    const {sc} = build(box(P(400, 450), dir(30, 200), dir(150, 120), P(0, -150)).ink);
    const fitted = fitSceneToBox(sc, 360, 320);
    const f = renderScene(fitted);
    const xs = f.verts.map((v) => v.x);
    const ys = f.verts.map((v) => v.y);
    expect(Math.min(...xs)).toBeCloseTo(0, 0);
    expect(Math.min(...ys)).toBeCloseTo(0, 0);
    const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    expect(Math.max(w / 360, h / 320)).toBeCloseTo(1, 1);
    expect(fitted.rot).toEqual(sc.rot);
  });
});

describe('hình phẳng: tên đã nhận ra nói tính chất gì thì hình có đúng tính chất đó', () => {
  const pts = (t: string) => buildScene(t).scene!.pts as Record<string, V3>;
  const d = (p: Record<string, V3>, a: string, b: string) => len(sub(p[a], p[b]));

  it('"Tam giác vuông cân": hai cạnh góc vuông bằng nhau (trước đây chỉ vuông)', () => {
    const t = planeTextWithCoords('triangle_right', [[0, 0.05], [4, 0], [0.1, 3.3]], 'Tam giác vuông cân ABC')!;
    expect(t).toMatch(/^tam giác ABC vuông cân tại A, /);
    const p = pts(t);
    expect(Math.abs(dot(sub(p.B, p.A), sub(p.C, p.A)))).toBeLessThan(1e-3);
    expect(d(p, 'A', 'B')).toBeCloseTo(d(p, 'A', 'C'), 2);
    // tên không nói "cân" thì giữ tỉ lệ người vẽ
    const q = pts(planeTextWithCoords('triangle_right', [[0, 0.05], [4, 0], [0.1, 3.3]], 'Tam giác vuông ABC')!);
    expect(Math.abs(d(q, 'A', 'B') - d(q, 'A', 'C'))).toBeGreaterThan(0.3);
  });

  it('"Ngũ giác đều": dựng ngũ giác đều thật theo chỗ và hướng nét vẽ (trước đây ngũ giác méo như nét tay, tên mất chữ "đều")', () => {
    const hand: [number, number][] = [[0, 0], [2.1, 0.1], [2.5, 2], [1.1, 3.0], [-0.7, 1.8]];
    const t = planeTextWithCoords('pentagon', hand, 'Ngũ giác đều ABCDE')!;
    expect(t).toMatch(/^ngũ giác đều ABCDE, /);
    const sc = buildScene(t).scene!;
    expect(sc.title).toBe('Ngũ giác đều ABCDE');
    const p = sc.pts as Record<string, V3>;
    const sides = ['AB', 'BC', 'CD', 'DE', 'EA'].map((s) => d(p, s[0], s[1]));
    for (const s of sides) expect(s).toBeCloseTo(sides[0], 2);
    const diag = ['AC', 'BD', 'CE', 'DA', 'EB'].map((s) => d(p, s[0], s[1]));
    for (const s of diag) expect(s).toBeCloseTo(diag[0], 2);
    // không có chữ "đều" thì giữ đúng nét người vẽ
    expect(planeTextWithCoords('pentagon', hand, 'Ngũ giác ABCDE')).toMatch(/^ngũ giác ABCDE, /);
  });

  it('"Hình thang": hai đáy song song THẬT dù nét tay chỉ gần song song', () => {
    const t = planeTextWithCoords('trapezoid', [[0, 0], [4, 0], [3, 2.2], [1, 2]], 'Hình thang ABCD')!;
    const p = pts(t);
    const ab = sub(p.B, p.A);
    const dc = sub(p.C, p.D);
    expect(Math.abs(ab[0] * dc[1] - ab[1] * dc[0])).toBeLessThan(1e-3);
  });
});

describe('hình vẽ nghiêng giữ độ nghiêng; thêm yêu cầu không mất góc nhìn; hình hộp vẽ ít nét; tên tam giác', () => {
  const ISO = box(P(400, 450), dir(30, 200), dir(150, 120), P(0, -150));
  const tilt = (deg: number, b: ReturnType<typeof box>) => {
    // xoay cả hình vẽ quanh tâm (ngược chiều kim đồng hồ)
    const c = P(400, 380);
    const t = (p: Pt) => add(c, turn(P(p.x - c.x, p.y - c.y), deg));
    return {ink: b.ink.map((st) => ({points: st.points.map(t)})), drawn: b.drawn.map(t)};
  };

  it('hình hộp đẳng cự vẽ nghiêng 15°: hình hộp chữ nhật nhìn đẳng cự và nghiêng 15° như vẽ', () => {
    const b = tilt(15, ISO);
    const {fig, sc} = build(b.ink);
    expect(fig.text).toMatch(/^hình hộp chữ nhật /);
    expect(fig.rot).toBeTruthy();
    expect(fig.roll! * (180 / Math.PI)).toBeCloseTo(15, 0);
    expect(isRectBox(sc)).toBe(true);
    expect(sameShape(b.drawn, seenHidden(sc).all)).toBe(true);
  });

  it('nghiêng dưới 3° (run tay): dựng thẳng, không có độ nghiêng', () => {
    expect(build(tilt(2, ISO).ink).fig.roll).toBeUndefined();
  });

  it('hình nghiêng: kéo đỉnh đáy đi đúng theo tay (đổi độ dời trên bảng ra không gian tính cả độ nghiêng), vẫn là hình hộp chữ nhật', () => {
    const {sc} = build(box(P(300, 450), turn(P(240, 0), 20), turn(dir(40, 90), 20), turn(P(0, -150), 20)).ink);
    expect(sc.roll).toBeTruthy();
    const {pv} = makeProjector(sc);
    const to = dragTarget3(sc, 'B', 12, -7);
    const [p0, p1] = [pv(sc.pts.B as V3), pv(to)];
    expect(p1.x - p0.x).toBeCloseTo(12, 0);
    expect(p1.y - p0.y).toBeCloseTo(-7, 0);
    expect(isRectBox(moveFreePoint(sc, 'B', to))).toBe(true);
  });

  it('hình nghiêng khi mở lưới khai triển: dựng thẳng dần, không lỗi số', () => {
    const {sc} = build(tilt(15, ISO).ink);
    for (const net of [0.5, 1]) expect(renderScene({...sc, net}).verts.every((v) => Number.isFinite(v.x) && Number.isFinite(v.y))).toBe(true);
  });

  it('thêm yêu cầu bằng chữ lên hình xoay tự do + nghiêng: giữ góc nhìn và độ nghiêng (trước đây nhảy về góc SGK)', () => {
    const {sc} = build(tilt(15, ISO).ink);
    const next = addRequirement({...sc, colors: true}, 'M là trung điểm AB');
    expect(next.pts.M).toBeTruthy();
    expect(next.rot).toEqual(sc.rot);
    expect(next.roll).toBe(sc.roll);
    expect(next.colors).toBe(true);
  });

  it('hình hộp vẽ bằng 3 nét liền (mặt trước một nét, mặt bên một nét, mặt trên một nét): vẫn nhận ra và dựng hình hộp chữ nhật', () => {
    const add2 = add;
    for (const [O, u, d, h] of [
      [P(200, 400), P(240, 0), dir(40, 90), P(0, -150)],
      [P(250, 420), dir(-30, 200), dir(30, 120), P(0, -150)],
    ] as Pt[][]) {
      const [A, B, C] = [O, add2(O, u), add2(O, u, d)];
      const [A1, B1, C1, D1] = [add2(O, h), add2(O, u, h), add2(O, u, d, h), add2(O, d, h)];
      const ink = [line(A, B, B1, A1, A), line(B, C, C1, B1), line(A1, D1, C1)];
      const sk = detectSolidSketch(frameStrokes(ink));
      expect(sk?.kind).toMatch(/box|cube/);
      const {sc} = build(ink);
      expect(isRectBox(sc)).toBe(true);
    }
    // chữ viết liền ít nét không bị coi là khối: một nét chữ "M", hai nét chữ "A"
    expect(detectSolidSketch([line(P(0, 100), P(20, 0), P(50, 60), P(80, 0), P(100, 100))])).toBeNull();
    expect(detectSolidSketch([line(P(0, 100), P(50, 0), P(100, 100)), line(P(25, 50), P(75, 50))])).toBeNull();
  });

  it('tam giác vẽ tay: tên nói đúng loại (vuông / cân / đều), nhãn nhận dạng trùng tên hình dựng', () => {
    const tri = (a: Pt, b: Pt, c: Pt) => detectPlaneShapeFromStrokes([line(a, b, c, a)])!;
    for (const [pl, want] of [
      [tri(P(100, 100), P(100, 300), P(380, 300)), /^Tam giác ABC vuông tại [ABC]$/],
      [tri(P(100, 100), P(100, 300), P(300, 300)), /^Tam giác ABC vuông cân tại [ABC]$/],
      [tri(P(200, 80), P(100, 300), P(300, 300)), /^Tam giác ABC cân tại [ABC]$/],
      [tri(P(200, 127), P(100, 300), P(300, 300)), /^Tam giác đều ABC$/],
      // cạnh 4 : 5 : 6 — tam giác thường
      [tri(P(212.5, 134.6), P(100, 300), P(400, 300)), /^Tam giác ABC$/],
    ] as const) {
      const title = sketchPlaneTitle(pl);
      expect(title, pl.title).toMatch(want);
      expect(buildScene(planeTextWithCoords(pl.kind, pl.vertices2D, pl.title)!).scene!.title).toBe(title);
    }
  });
});
