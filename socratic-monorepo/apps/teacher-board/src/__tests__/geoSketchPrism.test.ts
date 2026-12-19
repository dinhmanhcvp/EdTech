import {describe, expect, it} from 'vitest';
import {applyDefs, problemTextForSolid} from '../utils/geoTools';
import {buildScene, renderScene, type GeoScene} from '../utils/geometryProblem';
import {detectSolidSketch, frameStrokes} from '../utils/sketchSolid';

/**
 * Lăng trụ / hình hộp vẽ tay: trước đây mọi khối 8 đỉnh đều thành "hình hộp chữ nhật" mẫu (đáy ép thành hình chữ nhật, quay về hướng chuẩn),
 * lăng trụ tam giác thành "đáy tam giác đều". Nay dựng lại ĐÚNG hình đã vẽ: đáy giữ dạng người vẽ, cạnh bên song song và bằng nhau,
 * hình chiếu trên bảng trùng nét vẽ, đỉnh khuất đúng đỉnh người vẽ bỏ trống.
 */
type Pt = {x: number; y: number};
type V3 = [number, number, number];
const P = (x: number, y: number) => ({x, y});
const line = (...ps: Pt[]) => {
  const pts: Pt[] = [];
  for (let k = 1; k < ps.length; k++) for (let i = k === 1 ? 0 : 1; i <= 16; i++) pts.push(P(ps[k - 1].x + ((ps[k].x - ps[k - 1].x) * i) / 16, ps[k - 1].y + ((ps[k].y - ps[k - 1].y) * i) / 16));
  return {points: pts};
};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.sqrt(dot(a, a));
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const sceneOf = (ink: {points: Pt[]}[]) => {
  const sk = detectSolidSketch(frameStrokes(ink))!;
  const text = problemTextForSolid(sk.kind, sk.dims, sk.wire)!;
  return {sk, text, sc: buildScene(text).scene!};
};
/** chuẩn hóa tập điểm (bỏ tịnh tiến, tỉ lệ) để so hình chiếu với nét vẽ */
const normed = (ps: Pt[]) => {
  const c = P(ps.reduce((s, p) => s + p.x, 0) / ps.length, ps.reduce((s, p) => s + p.y, 0) / ps.length);
  const r = Math.sqrt(ps.reduce((s, p) => s + (p.x - c.x) ** 2 + (p.y - c.y) ** 2, 0) / ps.length);
  return ps.map((p) => P((p.x - c.x) / r, (p.y - c.y) / r));
};
/** mỗi điểm hình vẽ trùng (sai lệch ≤ tol, theo bán kính trung bình) một điểm của nét vẽ, không lật hình */
const sameShape = (drawn: Pt[], got: Pt[], tol = 0.08) => {
  const [a, b] = [normed(drawn), normed(got)];
  return b.every((q) => Math.min(...a.map((p) => Math.hypot(p.x - q.x, p.y - q.y))) <= tol);
};
const projected = (sc: GeoScene, names: string[]) => {
  const f = renderScene(sc);
  return names.map((n) => f.verts[f.labels.indexOf(n)]);
};
/** cạnh bên song song, cùng chiều, bằng nhau */
const lateralsEqual = (sc: GeoScene, base: string[]) => {
  const v0 = sub(sc.pts[`${base[0]}'`], sc.pts[base[0]]);
  return base.every((n) => len(sub(sub(sc.pts[`${n}'`], sc.pts[n]), v0)) <= 0.03 * len(v0));
};
const moved = (sc: GeoScene) => {
  const after = applyDefs(sc).pts;
  return Math.max(...Object.keys(sc.pts).map((n) => len(sub(after[n], sc.pts[n]))));
};

describe('lăng trụ / hình hộp vẽ tay giữ đúng tính chất và dáng hình đã vẽ', () => {
  // ảnh lỗi thật: mặt trước là tứ giác bất kì, ba cạnh bên sang trái, đỉnh thứ tư mặt sau khuất (không vẽ), góc vẽ hở
  const [A, B, C, D] = [P(580, 90), P(490, 320), P(520, 497), P(622, 402)];
  const prism = [
    line(A, B, C, D, A),
    line(A, P(140, 96)),
    line(P(185, 96), P(100, 283)),
    line(B, P(115, 340)),
    line(P(115, 340), P(126, 482)),
    line(C, P(170, 522)),
  ];

  it('đáy tứ giác bất kì: thành lăng trụ (không phải hình hộp chữ nhật), đáy giữ nguyên dạng, cạnh bên song song bằng nhau', () => {
    const {text, sc} = sceneOf(prism);
    expect(text).not.toMatch(/hộp chữ nhật|lập phương/);
    expect(sc.title).toBe("Lăng trụ ABCD.A'B'C'D'");
    const p = sc.pts;
    expect(lateralsEqual(sc, ['A', 'B', 'C', 'D'])).toBe(true);
    // đáy phẳng, KHÔNG phải hình bình hành (như người vẽ)
    expect(Math.abs(dot(cross(sub(p.B, p.A), sub(p.D, p.A)), sub(p.C, p.A)))).toBeLessThan(1e-6 * len(sub(p.B, p.A)) ** 3 + 1e-9);
    expect(len(sub(sub(p.B, p.A), sub(p.C, p.D)))).toBeGreaterThan(0.3 * len(sub(p.B, p.A)));
    // hình chiếu trên bảng trùng nét vẽ: mặt đáy và hướng cạnh bên (sang trái)
    expect(sameShape([A, B, C, D], projected(sc, ['A', 'B', 'C', 'D']))).toBe(true);
    const [pa, pa2] = projected(sc, ['A', "A'"]);
    expect(Math.abs(Math.atan2(pa2.y - pa.y, pa2.x - pa.x))).toBeGreaterThan((170 * Math.PI) / 180);
  });

  it('đỉnh khuất đúng đỉnh người vẽ bỏ trống; kéo đỉnh không làm hình nhảy về hình mẫu', () => {
    const {sc} = sceneOf(prism);
    const f = renderScene(sc);
    const hidden = f.edges.filter((e) => e.hidden).map((e) => [f.labels[e.a], f.labels[e.b]]);
    expect(hidden).toHaveLength(3);
    const common = hidden[0].filter((n) => hidden.every((e) => e.includes(n)));
    expect(common).toHaveLength(1);
    // đỉnh khuất là ảnh của đỉnh phải D(622, 402) qua phép tịnh tiến cạnh bên: đỉnh mặt sau gần chỗ D + (cạnh bên)
    const [hv, right, rightTop] = projected(sc, [common[0], ...['A', 'B', 'C', 'D'].map((n) => [n, `${n}'`]).find(([n]) => `${n}'` === common[0])!]);
    expect(Math.hypot(hv.x - rightTop.x, hv.y - rightTop.y)).toBeLessThan(1e-6);
    const xs = projected(sc, ['A', 'B', 'C', 'D']).map((q) => q.x);
    expect(right.x).toBeCloseTo(Math.max(...xs), 6);
    expect(moved(sc)).toBeLessThan(0.03);
  });

  it('cạnh bên vẽ chéo tùy ý (không theo trục): lăng trụ xiên, hình chiếu vẫn trùng nét vẽ', () => {
    const q = [P(400, 120), P(330, 330), P(420, 420), P(520, 250)];
    const v = P(-300, 120);
    const sh = (p: Pt) => P(p.x + v.x, p.y + v.y);
    const ink = [line(q[0], q[1], q[2], q[3], q[0]), line(q[0], sh(q[0])), line(q[1], sh(q[1])), line(q[2], sh(q[2])), line(sh(q[0]), sh(q[1]), sh(q[2]))];
    const {text, sc} = sceneOf(ink);
    expect(text).toMatch(/^lăng trụ ABCD\.A'B'C'D', A\(/);
    expect(lateralsEqual(sc, ['A', 'B', 'C', 'D'])).toBe(true);
    // đỉnh thấy được (còn ít nhất một cạnh nét liền) đúng 7 đỉnh người vẽ, trùng chỗ nét vẽ
    const f = renderScene(sc);
    const seen = f.labels.filter((_, i) => f.edges.some((e) => (e.a === i || e.b === i) && !e.hidden));
    expect(seen).toHaveLength(7);
    expect(sameShape([...q, sh(q[0]), sh(q[1]), sh(q[2])], projected(sc, seen))).toBe(true);
    expect(moved(sc)).toBeLessThan(0.03);
  });

  it('lăng trụ tam giác vẽ tay: đáy giữ đúng tam giác người vẽ (không ép thành tam giác đều), cạnh bên đứng vuông góc đáy', () => {
    const tri = [P(100, 450), P(400, 450), P(220, 370)];
    const up = (p: Pt) => P(p.x, p.y - 250);
    const ink = [line(tri[0], tri[1], tri[2], tri[0]), line(up(tri[0]), up(tri[1]), up(tri[2]), up(tri[0])), ...tri.map((p) => line(p, up(p)))];
    const {sk, text, sc} = sceneOf(ink);
    expect(sk.kind).toBe('prism3');
    expect(text).not.toMatch(/tam giác đều/);
    expect(sc.title).toBe("Lăng trụ ABC.A'B'C'");
    const p = sc.pts;
    expect(lateralsEqual(sc, ['A', 'B', 'C'])).toBe(true);
    const h = sub(p["A'"], p.A);
    expect(Math.abs(dot(h, sub(p.B, p.A))) + Math.abs(dot(h, sub(p.C, p.A)))).toBeLessThan(0.02 * len(h) * len(sub(p.B, p.A)));
    expect(sameShape(tri, projected(sc, ['A', 'B', 'C']))).toBe(true);
    expect(sameShape(tri.map(up), projected(sc, ["A'", "B'", "C'"]))).toBe(true);
  });

});

describe('hình hộp chữ nhật vẽ tay kiểu sách giáo khoa: giữ đúng tỉ lệ ba kích thước đã vẽ', () => {
  // mặt trước w×h (cạnh ngang, cạnh đứng), cạnh lùi (dx, dy); 7 đỉnh (đỉnh sau-dưới-trái khuất, không vẽ) hoặc đủ 8 đỉnh
  const boxInk = (w: number, h: number, dx: number, dy: number, full = false) => {
    const f = [P(200, 300), P(200 + w, 300), P(200 + w, 300 + h), P(200, 300 + h)];
    const u = (p: Pt) => P(p.x + dx, p.y + dy);
    const ink = [line(f[0], f[1], f[2], f[3], f[0]), line(f[0], u(f[0])), line(f[1], u(f[1])), line(f[2], u(f[2])), line(u(f[0]), u(f[1]), u(f[2]))];
    if (full) ink.push(line(f[3], u(f[3])), line(u(f[2]), u(f[3]), u(f[0])));
    return ink;
  };
  /** tỉ lệ trên bảng: cao / rộng và dài cạnh lùi / rộng */
  const ratios = (sc: GeoScene) => {
    const [a, b, d, a2] = projected(sc, ['A', 'B', 'D', "A'"]);
    const w = Math.hypot(b.x - a.x, b.y - a.y);
    return {h: Math.hypot(a2.x - a.x, a2.y - a.y) / w, d: Math.hypot(d.x - a.x, d.y - a.y) / w};
  };
  const rightAngles = (sc: GeoScene) => {
    const e = (n: string) => sub(sc.pts[n], sc.pts.A);
    return Math.abs(dot(e('B'), e('D'))) + Math.abs(dot(e('B'), e("A'"))) + Math.abs(dot(e('D'), e("A'")));
  };

  it.each([
    ['mặt trước 3:2, cạnh lùi 45°', 300, 200, 120, -100],
    ['mặt trước gần vuông 6:5 (trước đây thành hình lập phương)', 300, 250, 90, -90],
    ['dẹt 10:3', 400, 120, 100, -80],
    ['cao 1:2', 150, 300, 80, -80],
  ])('%s: tỉ lệ cao / rộng / sâu trên bảng như hình vẽ, ba cạnh tại A vuông góc', (_n, w, h, dx, dy) => {
    for (const full of [false, true]) {
      const {text, sc} = sceneOf(boxInk(w, h, dx, dy, full));
      expect(text).toMatch(/^hình hộp chữ nhật ABCD\.A'B'C'D' có AB = [\d.]+, AD = [\d.]+, AA' = [\d.]+$/);
      expect(rightAngles(sc)).toBeLessThan(1e-9);
      const r = ratios(sc);
      expect(Math.abs(r.h - h / w)).toBeLessThan(0.04 * Math.max(1, h / w));
      expect(Math.abs(r.d - Math.hypot(dx, dy) / w)).toBeLessThan(0.04);
    }
  });

  it('cạnh lùi vẽ thoải (23°, không đúng 45°): vẫn là hình hộp chữ nhật, giữ tỉ lệ (bảng vẽ lại cạnh lùi 45°)', () => {
    const {text, sc} = sceneOf(boxInk(300, 200, 140, -60));
    expect(text).toMatch(/^hình hộp chữ nhật ABCD\.A'B'C'D' có /);
    expect(rightAngles(sc)).toBeLessThan(1e-9);
    const r = ratios(sc);
    expect(Math.abs(r.h - 2 / 3)).toBeLessThan(0.03);
    expect(Math.abs(r.d - Math.hypot(140, -60) / 300)).toBeLessThan(0.04);
  });

  it('mặt trước vuông: hình lập phương (cạnh lùi 45° hay 30° đều được)', () => {
    expect(sceneOf(boxInk(220, 220, 90, -90)).text).toBe("hình lập phương ABCD.A'B'C'D' cạnh a");
    expect(sceneOf(boxInk(220, 220, 130, -75, true)).text).toBe("hình lập phương ABCD.A'B'C'D' cạnh a");
  });

  it('vẽ lùi sang trái cũng giữ tỉ lệ đã vẽ', () => {
    const f = [P(300, 200), P(600, 200), P(600, 400), P(300, 400)];
    const ul = (p: Pt) => P(p.x - 110, p.y - 100);
    const ink = [line(f[0], f[1], f[2], f[3], f[0]), line(f[0], ul(f[0])), line(f[1], ul(f[1])), line(f[3], ul(f[3])), line(ul(f[3]), ul(f[0]), ul(f[1]))];
    const {sc} = sceneOf(ink);
    const r = ratios(sc);
    expect(Math.abs(r.h - 2 / 3)).toBeLessThan(0.03);
    expect(Math.abs(r.d - Math.hypot(110, 100) / 300)).toBeLessThan(0.04);
  });
});

describe('vẽ lùi sang trái: hình biểu diễn lùi sang trái như người vẽ, vẫn đúng tính chất', () => {
  /** đỉnh thấy được (còn ít nhất một cạnh nét liền) và đỉnh khuất của hình đã dựng */
  const seenHidden = (sc: GeoScene) => {
    const f = renderScene(sc);
    const vis = (i: number) => f.edges.some((e) => (e.a === i || e.b === i) && !e.hidden);
    return {seen: f.labels.filter((_, i) => vis(i)), hidden: f.labels.filter((_, i) => !vis(i))};
  };

  it('hình hộp chữ nhật vẽ lùi lên trái (mặt trước 3:2, đỉnh khuất góc sau-dưới-phải) → hình hộp chữ nhật lùi sang trái', () => {
    const f = [P(300, 200), P(600, 200), P(600, 400), P(300, 400)];
    const ul = (p: Pt) => P(p.x - 110, p.y - 100);
    const ink = [line(f[0], f[1], f[2], f[3], f[0]), line(f[0], ul(f[0])), line(f[1], ul(f[1])), line(f[3], ul(f[3])), line(ul(f[3]), ul(f[0]), ul(f[1]))];
    const {text, sc} = sceneOf(ink);
    expect(text).toMatch(/^hình hộp chữ nhật ABCD\.A'B'C'D' có .*, vẽ lùi sang trái$/);
    expect(sc.title).toBe("Hình hộp chữ nhật ABCD.A'B'C'D'");
    expect(sc.view.sx).toBe(-1);
    // ba cạnh tại A đôi một vuông góc
    const e = (b: string) => sub(sc.pts[b], sc.pts.A);
    expect(Math.abs(dot(e('B'), e('D'))) + Math.abs(dot(e('B'), e("A'"))) + Math.abs(dot(e('D'), e("A'")))).toBeLessThan(1e-9);
    // trên bảng: cạnh lùi (AD) đi lên bên trái, đỉnh khuất là đỉnh sau-dưới-phải (C)
    const [pa, pd] = projected(sc, ['A', 'D']);
    expect(pd.x).toBeLessThan(pa.x);
    expect(pd.y).toBeLessThan(pa.y);
    expect(seenHidden(sc).hidden).toEqual(['C']);
  });

  it('lăng trụ cạnh bên vẽ sang phải, đỉnh mặt sau khuất: lăng trụ đứng nhìn lùi sang trái, hình chiếu trùng nét vẽ', () => {
    const mx = (p: Pt) => P(700 - p.x, p.y);
    const [A, B, C, D] = [P(580, 90), P(490, 320), P(520, 497), P(622, 402)].map(mx);
    const v = P(400, 4);
    const sh = (p: Pt) => P(p.x + v.x, p.y + v.y);
    const ink = [line(A, B, C, D, A), line(A, sh(A)), line(B, sh(B)), line(C, sh(C)), line(sh(A), sh(B), sh(C))];
    const {text, sc} = sceneOf(ink);
    expect(text).toMatch(/^lăng trụ đứng ABCD\.A'B'C'D', .*, vẽ lùi sang trái$/);
    expect(sc.view.sx).toBe(-1);
    expect(lateralsEqual(sc, ['A', 'B', 'C', 'D'])).toBe(true);
    const {seen, hidden} = seenHidden(sc);
    expect(hidden).toHaveLength(1);
    expect(sameShape([A, B, C, D, sh(A), sh(B), sh(C)], projected(sc, seen))).toBe(true);
    expect(moved(sc)).toBeLessThan(0.03);
  });

  it('đề gõ thêm "vẽ lùi sang trái" / "nhìn từ bên trái" thì hình lùi sang trái; không ghi thì như cũ', () => {
    const t = "Cho hình hộp chữ nhật ABCD.A'B'C'D' có AB = 3, AD = 2, AA' = 2";
    const std = buildScene(t).scene!;
    const left = buildScene(`${t}, vẽ lùi sang trái`).scene!;
    expect(std.view.sx).toBeUndefined();
    expect(left.view.sx).toBe(-1);
    expect(left.pts).toEqual(std.pts);
    expect(seenHidden(std).hidden).toEqual(['D']);
    expect(seenHidden(left).hidden).toEqual(['C']);
    expect(buildScene('hình chóp S.ABCD có đáy là hình vuông (nhìn từ bên trái)').scene!.view.sx).toBe(-1);
  });
});

describe('đề gõ "lăng trụ ABCD.A\'B\'C\'D\'": dựng lăng trụ theo đáy của đề (trước đây bị bắt nhầm thành hình hộp xiên đáy bình hành)', () => {
  const box = (t: string) => buildScene(t).scene!;
  const v = (sc: GeoScene, a: string, b: string) => sub(sc.pts[b], sc.pts[a]);
  const upright = (sc: GeoScene) => {
    const h = v(sc, 'A', "A'");
    return Math.abs(dot(h, v(sc, 'A', 'B'))) + Math.abs(dot(h, v(sc, 'A', 'D'))) < 1e-9;
  };
  it('lăng trụ đứng, đáy hình thoi', () => {
    const sc = box("Cho lăng trụ đứng ABCD.A'B'C'D' có đáy ABCD là hình thoi");
    expect(sc.title).toBe("Lăng trụ ABCD.A'B'C'D'");
    const s = ['AB', 'BC', 'CD', 'DA'].map((e) => len(v(sc, e[0], e[1])));
    expect(Math.max(...s) - Math.min(...s)).toBeLessThan(1e-9);
    expect(upright(sc)).toBe(true);
  });
  it('lăng trụ tứ giác đều: đáy hình vuông, cạnh bên vuông góc đáy', () => {
    const sc = box("lăng trụ tứ giác đều ABCD.A'B'C'D'");
    expect(Math.abs(dot(v(sc, 'A', 'B'), v(sc, 'A', 'D')))).toBeLessThan(1e-9);
    expect(len(v(sc, 'A', 'B'))).toBeCloseTo(len(v(sc, 'A', 'D')), 9);
    expect(upright(sc)).toBe(true);
  });
  it('lăng trụ đáy hình thang vuông tại A và D', () => {
    const sc = box("Cho lăng trụ ABCD.A'B'C'D' có đáy ABCD là hình thang vuông tại A và D");
    expect(Math.abs(dot(v(sc, 'A', 'B'), v(sc, 'A', 'D')))).toBeLessThan(1e-9);
    expect(len(cross(v(sc, 'A', 'B'), v(sc, 'D', 'C')))).toBeLessThan(1e-9);
    expect(lateralsEqual(sc, ['A', 'B', 'C', 'D'])).toBe(true);
  });
  it('hình hộp đứng đáy hình thoi; hình hộp, hình lập phương giữ như cũ', () => {
    const hd = box("Cho hình hộp đứng ABCD.A'B'C'D' có đáy là hình thoi");
    expect(hd.title).toBe("Hình hộp đứng ABCD.A'B'C'D'");
    expect(len(v(hd, 'A', 'B'))).toBeCloseTo(len(v(hd, 'A', 'D')), 9);
    expect(upright(hd)).toBe(true);
    expect(box("hình hộp ABCD.A'B'C'D'").title).toBe("Hình hộp ABCD.A'B'C'D'");
    expect(upright(box("hình hộp ABCD.A'B'C'D'"))).toBe(false);
    expect(box("ABCD.A'B'C'D' là hình lập phương").title).toBe("Hình lập phương ABCD.A'B'C'D'");
  });
  it('tọa độ cho sẵn: đỉnh mặt trên dựng theo đáy được tính lại theo tọa độ (kéo không nhảy về hình mẫu)', () => {
    const sc = box("lăng trụ ABCD.A'B'C'D', A(0;0;0), B(-1;-2;0), C(-0.5;-3.5;0), D(0.4;-2.7;0), A'(-3;0;-2), B'(-4;-2;-2), C'(-3.5;-3.5;-2), D'(-2.6;-2.7;-2)");
    expect(sc.title).toBe("Lăng trụ ABCD.A'B'C'D'");
    expect(moved(sc)).toBeLessThan(1e-9);
  });
});
