import type {Shape} from '../presets/types';
import {deg, rad} from '../presets/sceneKit';
import {cross3, distPointLine, dot3, intersectAB, len3} from '../presets/toanScene1';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {hAll, hArrow, hDisc, hGuide, hLine, hPoly, hRect, hRing, hSpan, hTag} from './hl';

/** Công thức Toán 3: vectơ 2D/3D, đường thẳng–đường tròn, conic, tập hợp. */
export const TOAN3_THEORIES: Record<string, Theory<Shape[]>> = {};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ================================================================== Vectơ 2D
const v2 = (c: FCtx) => {
  const {ax, ay, bx, by} = c.p;
  const ext = Math.max(5.5, ...[ax, ay, bx, by, ax + bx, ay + by, ax - bx, ay - by].map((v) => Math.abs(v) + 0.6));
  const k = Math.min(32, 172 / ext);
  const la = Math.hypot(ax, ay);
  const lb = Math.hypot(bx, by);
  const dot = ax * bx + ay * by;
  const s = la > 0 ? dot / (la * la) : 0;
  return {ax, ay, bx, by, k, X: (x: number) => 270 + x * k, Y: (y: number) => 195 - y * k, la, lb, dot, cos: la * lb > 0 ? clamp(dot / (la * lb), -1, 1) : NaN, s};
};
TOAN3_THEORIES.MATH_VECTOR_2D = {
  intro: 'Hai vectơ a (xanh) và b (đỏ) xuất phát từ gốc O. Bật các ô ở trên để thêm tổng, hiệu và hình chiếu.',
  lines: [
    {title: 'Tọa độ và độ dài', tex: `\\vec a = (${t('a1', 'a_1')};\\,${t('a2', 'a_2')}),\\quad ${t('la', `|\\vec a| = \\sqrt{a_1^{2} + a_2^{2}}`)}\\qquad \\vec b = (${t('b1', 'b_1')};\\,${t('b2', 'b_2')})`},
    {title: 'Tổng và hiệu', tex: `${t('sum', `\\vec a + \\vec b = (a_1 + b_1;\\, a_2 + b_2)`)}\\qquad ${t('diff', `\\vec a - \\vec b = (a_1 - b_1;\\, a_2 - b_2)`)}`},
    {title: 'Tích vô hướng', tex: `${t('dot', `\\vec a\\cdot\\vec b = a_1 b_1 + a_2 b_2`)} = ${t('cos', `|\\vec a|\\,|\\vec b|\\cos\\varphi`)}`},
    {title: 'Hình chiếu của b lên a', tex: `${t('proj', `\\text{hc}_{\\vec a}\\vec b = \\dfrac{\\vec a\\cdot\\vec b}{|\\vec a|^{2}}\\,\\vec a`)}`},
  ],
  terms: {
    a1: ft('Hoành độ của a', 'Thành phần của a theo trục Ox: hình chiếu vuông góc của mũi tên a lên trục hoành (đoạn đứt nằm ngang).', ['ax'], (c) => V(c.p.ax)),
    a2: ft('Tung độ của a', 'Thành phần của a theo trục Oy: hình chiếu vuông góc của mũi tên a lên trục tung (đoạn đứt thẳng đứng).', ['ay'], (c) => V(c.p.ay)),
    b1: ft('Hoành độ của b', 'Thành phần của b theo trục Ox, đọc trên trục hoành tại chân đường vuông góc hạ từ mũi tên b.', ['bx'], (c) => V(c.p.bx)),
    b2: ft('Tung độ của b', 'Thành phần của b theo trục Oy, đọc trên trục tung tại chân đường vuông góc hạ từ mũi tên b.', ['by'], (c) => V(c.p.by)),
    la: ft('Độ dài |a|', 'Độ dài mũi tên a, tính bằng định lí Pythagore từ hai thành phần: |a| = √(a₁² + a₂²).', ['alen'], (c) => V(v2(c).la)),
    sum: ft('Vectơ tổng a + b', 'Cộng từng thành phần; hình học là đường chéo của hình bình hành dựng trên a và b (quy tắc hình bình hành), hoặc nối đuôi b vào đầu a.', ['sumv'], (c) => V(`(${nf(c.p.ax + c.p.bx)}; ${nf(c.p.ay + c.p.by)})`)),
    diff: ft('Vectơ hiệu a − b', 'Trừ từng thành phần; hình học là vectơ đi từ đầu mút b đến đầu mút a (nối hai mũi tên).', ['diffv'], (c) => V(`(${nf(c.p.ax - c.p.bx)}; ${nf(c.p.ay - c.p.by)})`)),
    dot: ft('Tích vô hướng a·b', 'Số (không phải vectơ) bằng a₁b₁ + a₂b₂. Bằng 0 khi a ⊥ b, dương khi góc nhọn, âm khi góc tù. Chính là độ dài hình chiếu của b lên a nhân với |a| (có dấu).', ['angle'], (c) => V(v2(c).dot)),
    cos: ft('Công thức với góc φ', 'a·b = |a||b|cos φ, nên cos φ = a·b/(|a||b|). Cho biết góc giữa hai vectơ (cung nhỏ ở gốc O) khi cả hai khác vectơ không.', ['angle'], (c) => V(Number.isFinite(v2(c).cos) ? deg(Math.acos(v2(c).cos)) : 'không xác định', '°', 'góc φ')),
    proj: ft('Hình chiếu của b lên a', 'Vectơ nằm trên giá của a, có đầu mút là chân đường vuông góc hạ từ đầu b xuống đường thẳng chứa a (mũi tên cam). Hệ số k = a·b/|a|² cho biết nó bằng k lần a.', ['projv'], (c) => V(v2(c).s, undefined, 'hệ số k')),
  },
  marks: {
    ax: (c) => hAll(hGuide(v2(c).X(c.p.ax), v2(c).Y(c.p.ay), v2(c).X(c.p.ax), v2(c).Y(0)), hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(c.p.ax), v2(c).Y(0)), hTag(v2(c).X(c.p.ax), v2(c).Y(0) + 24, `a₁ = ${nf(c.p.ax)}`)),
    ay: (c) => hAll(hGuide(v2(c).X(c.p.ax), v2(c).Y(c.p.ay), v2(c).X(0), v2(c).Y(c.p.ay)), hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(0), v2(c).Y(c.p.ay)), hTag(v2(c).X(0) - 40, v2(c).Y(c.p.ay), `a₂ = ${nf(c.p.ay)}`)),
    bx: (c) => hAll(hGuide(v2(c).X(c.p.bx), v2(c).Y(c.p.by), v2(c).X(c.p.bx), v2(c).Y(0)), hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(c.p.bx), v2(c).Y(0)), hTag(v2(c).X(c.p.bx), v2(c).Y(0) + 24, `b₁ = ${nf(c.p.bx)}`)),
    by: (c) => hAll(hGuide(v2(c).X(c.p.bx), v2(c).Y(c.p.by), v2(c).X(0), v2(c).Y(c.p.by)), hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(0), v2(c).Y(c.p.by)), hTag(v2(c).X(0) - 40, v2(c).Y(c.p.by), `b₂ = ${nf(c.p.by)}`)),
    alen: (c) => hAll(hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(c.p.ax), v2(c).Y(c.p.ay), {w: 5}), hTag(v2(c).X(c.p.ax / 2), v2(c).Y(c.p.ay / 2) - 14, `|a| = ${nf(v2(c).la)}`)),
    sumv: (c) => hAll(hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(c.p.ax + c.p.bx), v2(c).Y(c.p.ay + c.p.by), {w: 5}), hGuide(v2(c).X(c.p.ax), v2(c).Y(c.p.ay), v2(c).X(c.p.ax + c.p.bx), v2(c).Y(c.p.ay + c.p.by)), hGuide(v2(c).X(c.p.bx), v2(c).Y(c.p.by), v2(c).X(c.p.ax + c.p.bx), v2(c).Y(c.p.ay + c.p.by))),
    diffv: (c) => hArrow(v2(c).X(c.p.bx), v2(c).Y(c.p.by), v2(c).X(c.p.ax), v2(c).Y(c.p.ay), {w: 5}),
    angle: (c) => (Number.isFinite(v2(c).cos) ? hAll(hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(c.p.ax), v2(c).Y(c.p.ay)), hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(c.p.bx), v2(c).Y(c.p.by)), hTag(v2(c).X((c.p.ax + c.p.bx) / 4), v2(c).Y((c.p.ay + c.p.by) / 4), `φ = ${nf(deg(Math.acos(v2(c).cos)))}°`)) : hTag(v2(c).X(0), v2(c).Y(0) - 20, 'có vectơ không')),
    projv: (c) => (v2(c).la > 0 ? hAll(hArrow(v2(c).X(0), v2(c).Y(0), v2(c).X(v2(c).s * c.p.ax), v2(c).Y(v2(c).s * c.p.ay), {w: 5}), hGuide(v2(c).X(c.p.bx), v2(c).Y(c.p.by), v2(c).X(v2(c).s * c.p.ax), v2(c).Y(v2(c).s * c.p.ay))) : hTag(v2(c).X(0), v2(c).Y(0) - 20, 'a = 0')),
  },
};

// ================================================================== Vectơ 3D
const v3 = (c: FCtx) => {
  const a = [c.p.ax, c.p.ay, c.p.az];
  const b = [c.p.bx, c.p.by, c.p.bz];
  const cr = cross3(a, b);
  const sum = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const reach = (v: number[]) => Math.max(Math.abs(v[1] - 0.5 * v[0]) / 240, Math.abs(v[2] - 0.5 * v[0]) / 170);
  const vs = [a, b, sum, [5, 5, 5], [-5, -5, -5], ...(c.p.cross === 1 ? [cr] : [])];
  const k = Math.min(30, 1 / Math.max(...vs.map(reach)));
  const P3 = (v: number[]): [number, number] => [270 + k * (v[1] - 0.5 * v[0]), 200 - k * (v[2] - 0.5 * v[0])];
  const la = len3(a);
  const lb = len3(b);
  return {a, b, cr, sum, P3, la, lb, dot: dot3(a, b), area: len3(cr), cos: la * lb > 0 ? clamp(dot3(a, b) / (la * lb), -1, 1) : NaN};
};
TOAN3_THEORIES.MATH_VECTOR_3D = {
  intro: 'Hình vẽ theo phép chiếu xiên: a xanh, b đỏ, hình bình hành tím do a và b tạo nên, [a, b] xanh lục (bật ở ô phía trên).',
  lines: [
    {title: 'Tích vô hướng', tex: `${t('dot', `\\vec a\\cdot\\vec b = a_x b_x + a_y b_y + a_z b_z`)} = |\\vec a||\\vec b|\\cos\\varphi`},
    {title: 'Tích có hướng', tex: `${t('cross', `[\\vec a,\\vec b] = (a_y b_z - a_z b_y;\\; a_z b_x - a_x b_z;\\; a_x b_y - a_y b_x)`)}`},
    {title: 'Độ dài và diện tích', tex: `${t('area', `|[\\vec a,\\vec b]| = |\\vec a|\\,|\\vec b|\\,\\sin\\varphi = S_{\\text{hbh}}`)}`},
    {title: 'Điều kiện vuông góc, cùng phương', tex: `${t('perp', `\\vec a\\perp\\vec b \\Leftrightarrow \\vec a\\cdot\\vec b = 0`)}\\qquad ${t('par', `\\vec a \\parallel \\vec b \\Leftrightarrow [\\vec a,\\vec b] = \\vec 0`)}`},
  ],
  terms: {
    dot: ft('Tích vô hướng', 'Số thực bằng tổng tích các thành phần cùng trục; bằng |a||b|cos φ, cho biết hai vectơ "cùng chiều" đến mức nào (dương: góc nhọn, âm: góc tù).', ['va', 'vb'], (c) => V(v3(c).dot)),
    cross: ft('Tích có hướng [a, b]', 'Vectơ vuông góc với cả a và b (mũi tên xanh lục), chiều theo quy tắc bàn tay phải khi xoay từ a sang b. Đổi thứ tự thì đổi chiều: [b, a] = −[a, b].', ['vc'], (c) => V(`(${v3(c).cr.map((x) => nf(x)).join('; ')})`)),
    area: ft('Diện tích hình bình hành', 'Độ dài của [a, b] bằng diện tích hình bình hành dựng trên a và b (miền tím): |a||b|sin φ = đáy nhân chiều cao.', ['para'], (c) => V(v3(c).area, undefined, 'đơn vị diện tích')),
    perp: ft('Điều kiện vuông góc', 'Hai vectơ khác 0 vuông góc khi tích vô hướng bằng 0 vì cos 90° = 0.', ['va', 'vb'], (c) => V(Math.abs(v3(c).dot) < 1e-9 ? 'đang vuông góc' : 'chưa vuông góc')),
    par: ft('Điều kiện cùng phương', 'Hai vectơ cùng phương khi hình bình hành bị "dẹt" thành đoạn thẳng, tức diện tích bằng 0 và tích có hướng bằng vectơ không.', ['para'], (c) => V(v3(c).area < 1e-9 ? 'đang cùng phương' : 'không cùng phương')),
  },
  marks: {
    va: (c) => hArrow(270, 200, v3(c).P3(v3(c).a)[0], v3(c).P3(v3(c).a)[1], {w: 5}),
    vb: (c) => hArrow(270, 200, v3(c).P3(v3(c).b)[0], v3(c).P3(v3(c).b)[1], {w: 5}),
    vc: (c) => (len3(v3(c).cr) > 0 ? hAll(hArrow(270, 200, v3(c).P3(v3(c).cr)[0], v3(c).P3(v3(c).cr)[1], {w: 6}), hTag(v3(c).P3(v3(c).cr)[0], v3(c).P3(v3(c).cr)[1] - 14, '[a, b]')) : hTag(270, 180, '[a, b] = 0')),
    para: (c) => hPoly([[270, 200], v3(c).P3(v3(c).a), v3(c).P3(v3(c).sum), v3(c).P3(v3(c).b)], {fill: true, w: 4}),
  },
};

// ================================================================== Đường thẳng và đường tròn
const lc = (c: FCtx) => {
  const {A, B, Cc, a, b, R} = c.p;
  const k = Math.min(28, 165 / (Math.abs(b) + R + 0.4), 262 / (Math.abs(a) + R + 0.4));
  const n = Math.hypot(A, B);
  const ok = n > 0;
  const d = ok ? distPointLine(A, B, Cc, a, b) : NaN;
  const sg = ok ? (A * a + B * b + Cc) / (n * n) : 0;
  const hx = a - A * sg;
  const hy = b - B * sg;
  const ex = 266 / k;
  const ey = 168 / k;
  return {k, n, ok, d, hx, hy, ex, ey, X: (x: number) => 280 + x * k, Y: (y: number) => 180 - y * k, half: ok && d <= R ? Math.sqrt(Math.max(0, R * R - d * d)) : 0, ux: ok ? -B / n : 0, uy: ok ? A / n : 0};
};
const lineEnds = (c: FCtx): [number, number, number, number] => {
  const q = lc(c);
  const {A, B, Cc} = c.p;
  if (Math.abs(B) > 1e-9) return [q.X(-q.ex), q.Y((-Cc + A * q.ex) / B), q.X(q.ex), q.Y((-Cc - A * q.ex) / B)];
  return [q.X(-Cc / A), q.Y(-q.ey), q.X(-Cc / A), q.Y(q.ey)];
};
TOAN3_THEORIES.MATH_ANALYTIC_LINE_CIRCLE = {
  intro: 'Đường thẳng Δ màu đỏ, đường tròn tâm I màu xanh. Chân đường vuông góc H từ I xuống Δ là chấm xanh lục; giao điểm là các chấm cam.',
  lines: [
    {title: 'Đường thẳng', tex: `${t('line', `\\Delta:\\; ${t('A', 'A')}x + ${t('B', 'B')}y + ${t('C', 'C')} = 0`)}`},
    {title: 'Đường tròn', tex: `${t('circ', `(x - ${t('a', 'a')})^{2} + (y - ${t('b', 'b')})^{2} = ${t('R', 'R')}^{2}`)}`},
    {title: 'Khoảng cách từ tâm đến đường thẳng', tex: `${t('d', `d(I,\\Delta) = \\dfrac{|Aa + Bb + C|}{\\sqrt{A^{2} + B^{2}}}`)}`},
    {title: 'Vị trí tương đối', tex: `${t('pos', `d < R:\\text{ cắt};\\quad d = R:\\text{ tiếp xúc};\\quad d > R:\\text{ không giao}`)}`},
    {title: 'Độ dài dây cung', tex: `${t('chord', `MN = 2\\sqrt{R^{2} - d^{2}}`)}`},
  ],
  terms: {
    A: ft('Hệ số A', 'Cùng với B tạo vectơ pháp tuyến (A; B) của đường thẳng, vuông góc với đường thẳng. Đổi A, B làm đường thẳng xoay.', ['line'], (c) => V(c.p.A)),
    B: ft('Hệ số B', 'Cùng với A tạo vectơ pháp tuyến (A; B). B = 0 thì đường thẳng thẳng đứng.', ['line'], (c) => V(c.p.B)),
    C: ft('Hệ số C', 'Quyết định đường thẳng nằm cách gốc bao xa: đổi C tịnh tiến đường thẳng song song với chính nó.', ['line'], (c) => V(c.p.Cc)),
    line: ft('Phương trình đường thẳng', 'Mọi điểm (x; y) trên đường thẳng đỏ đều thỏa Ax + By + C = 0 (A, B không đồng thời bằng 0).', ['line']),
    a: ft('Hoành độ tâm a', 'Tọa độ x của tâm I; đổi a làm đường tròn dịch ngang.', ['center'], (c) => V(c.p.a)),
    b: ft('Tung độ tâm b', 'Tọa độ y của tâm I; đổi b làm đường tròn dịch dọc.', ['center'], (c) => V(c.p.b)),
    R: ft('Bán kính R', 'Khoảng cách từ tâm đến mọi điểm của đường tròn; R² ở vế phải của phương trình.', ['circle'], (c) => V(c.p.R)),
    circ: ft('Phương trình đường tròn', 'Tập các điểm cách tâm I(a; b) đúng R: (x − a)² + (y − b)² = R² (định lí Pythagore giữa hiệu tọa độ).', ['circle']),
    d: ft('Khoảng cách d(I, Δ)', 'Độ dài đoạn vuông góc IH từ tâm đến đường thẳng (nét đứt xanh lục) — khoảng cách ngắn nhất từ I tới Δ; công thức dùng tọa độ tâm và hệ số đường thẳng.', ['dist'], (c) => V(lc(c).ok ? lc(c).d : 'A, B không đồng thời 0')),
    pos: ft('Vị trí tương đối', 'So sánh d với R: d < R đường thẳng cắt đường tròn tại hai điểm, d = R tiếp xúc tại đúng H, d > R không có điểm chung.', ['dist', 'inter'], (c) => V(!lc(c).ok ? '—' : Math.abs(lc(c).d - c.p.R) < 1e-9 ? 'tiếp xúc' : lc(c).d < c.p.R ? 'cắt tại hai điểm' : 'không có điểm chung')),
    chord: ft('Dây cung MN', 'Hai giao điểm M, N đối xứng nhau qua H; IH ⊥ MN nên HM = √(R² − d²) (Pythagore trong tam giác IHM) và MN = 2·HM.', ['inter'], (c) => V(lc(c).ok && lc(c).d <= c.p.R ? 2 * lc(c).half : 0)),
  },
  marks: {
    line: (c) => (lc(c).ok ? hLine(...lineEnds(c), {w: 6}) : hTag(280, 180, 'A = B = 0')),
    center: (c) => hAll(hRing(lc(c).X(c.p.a), lc(c).Y(c.p.b), 10), hTag(lc(c).X(c.p.a), lc(c).Y(c.p.b) - 18, `I(${nf(c.p.a)}; ${nf(c.p.b)})`)),
    circle: (c) => hRing(lc(c).X(c.p.a), lc(c).Y(c.p.b), c.p.R * lc(c).k, 5),
    dist: (c) => (lc(c).ok ? hAll(hLine(lc(c).X(c.p.a), lc(c).Y(c.p.b), lc(c).X(lc(c).hx), lc(c).Y(lc(c).hy), {w: 5}), hRing(lc(c).X(lc(c).hx), lc(c).Y(lc(c).hy), 8), hTag((lc(c).X(c.p.a) + lc(c).X(lc(c).hx)) / 2 + 22, (lc(c).Y(c.p.b) + lc(c).Y(lc(c).hy)) / 2, `d = ${nf(lc(c).d)}`)) : hTag(280, 180, 'A = B = 0')),
    inter: (c) => (lc(c).ok && lc(c).d < c.p.R - 1e-9
      ? hAll([1, -1].flatMap((g) => hRing(lc(c).X(lc(c).hx + g * lc(c).half * lc(c).ux), lc(c).Y(lc(c).hy + g * lc(c).half * lc(c).uy), 10)), hLine(lc(c).X(lc(c).hx - lc(c).half * lc(c).ux), lc(c).Y(lc(c).hy - lc(c).half * lc(c).uy), lc(c).X(lc(c).hx + lc(c).half * lc(c).ux), lc(c).Y(lc(c).hy + lc(c).half * lc(c).uy), {w: 5}))
      : lc(c).ok && Math.abs(lc(c).d - c.p.R) < 1e-9 ? hRing(lc(c).X(lc(c).hx), lc(c).Y(lc(c).hy), 10) : lc(c).ok ? hTag(280, 40, 'không có giao điểm') : []),
  },
};

// ================================================================== Conic
const cn = (c: FCtx) => {
  const k = 22;
  const X = (x: number) => 280 + x * k;
  const Y = (y: number) => 180 - y * k;
  const kind = c.s.kind;
  const {a: pa, b: pb, pp, t: tt} = c.p;
  if (kind === 'ellipse') {
    const a = pa;
    const b = Math.min(pa, pb);
    const cc = Math.sqrt(a * a - b * b);
    const M: [number, number] = [a * Math.cos(tt * 1.2), b * Math.sin(tt * 1.2)];
    const curve: [number, number][] = Array.from({length: 121}, (_, i) => [X(a * Math.cos((i / 120) * 2 * Math.PI)), Y(b * Math.sin((i / 120) * 2 * Math.PI))]);
    return {X, Y, kind, a, b, c: cc, M, F1: [-cc, 0] as [number, number], F2: [cc, 0] as [number, number], e: cc / a, curves: [curve], sumd: Math.hypot(M[0] + cc, M[1]) + Math.hypot(M[0] - cc, M[1])};
  }
  if (kind === 'hyperbola') {
    const cc = Math.sqrt(pa * pa + pb * pb);
    const tM = Math.sign(tt) * Math.min(Math.abs(tt), Math.acosh(Math.max(1, 10.5 / pa)), Math.asinh(7 / pb));
    const M: [number, number] = [pa * Math.cosh(tM), pb * Math.sinh(tM)];
    const curves = [1, -1].map((sg) => Array.from({length: 81}, (_, j) => [X(sg * pa * Math.cosh((j - 40) / 16)), Y(pb * Math.sinh((j - 40) / 16))] as [number, number]));
    return {X, Y, kind, a: pa, b: pb, c: cc, M, F1: [-cc, 0] as [number, number], F2: [cc, 0] as [number, number], e: cc / pa, curves, sumd: Math.abs(Math.hypot(M[0] + cc, M[1]) - Math.hypot(M[0] - cc, M[1]))};
  }
  const y = Math.sign(tt) * Math.min(Math.abs(tt * 2.4), 7, Math.sqrt(21 * pp));
  const x = (y * y) / (2 * pp);
  const curve: [number, number][] = Array.from({length: 101}, (_, i) => [X(((i - 50) / 8) ** 2 / (2 * pp)), Y((i - 50) / 8)]);
  return {X, Y, kind, a: 0, b: 0, c: pp / 2, M: [x, y] as [number, number], F1: [pp / 2, 0] as [number, number], F2: [pp / 2, 0] as [number, number], e: 1, curves: [curve], sumd: Math.hypot(x - pp / 2, y)};
};
TOAN3_THEORIES.MATH_CONIC_LAB = {
  intro: 'Chọn đường conic ở ô phía trên. F là tiêu điểm, M là điểm di động: đoạn đỏ và đoạn xanh lục là hai khoảng cách MF₁, MF₂ (parabol: MF và khoảng cách tới đường chuẩn).',
  lines: [
    {title: 'Elip', tex: `${t('ell', `MF_1 + MF_2 = 2a`)}\\;,\\quad c^{2} = a^{2} - b^{2}\\;,\\quad ${t('ee', `e = \\dfrac{c}{a} < 1`)}`, when: (c) => c.s.kind === 'ellipse'},
    {title: 'Hypebol', tex: `${t('hyp', `|MF_1 - MF_2| = 2a`)}\\;,\\quad c^{2} = a^{2} + b^{2}\\;,\\quad ${t('eh', `e = \\dfrac{c}{a} > 1`)}`, when: (c) => c.s.kind === 'hyperbola'},
    {title: 'Parabol y² = 2px', tex: `${t('par', `MF = d(M, \\Delta)`)}\\;,\\quad F\\!\\left(\\tfrac p2; 0\\right)\\;,\\quad \\Delta: x = -\\tfrac p2\\;,\\quad e = 1`, when: (c) => c.s.kind === 'parabola'},
    {title: 'Tiêu cự', tex: `${t('foc', `F_1F_2 = 2c`)}`, when: (c) => c.s.kind !== 'parabola'},
  ],
  terms: {
    ell: ft('Định nghĩa elip', 'Tập các điểm M có tổng khoảng cách tới hai tiêu điểm cố định bằng hằng số 2a (lớn hơn F₁F₂): đoạn đỏ cộng đoạn xanh lục luôn bằng 2a dù M ở đâu.', ['dist'], (c) => V(cn(c).sumd, undefined, `= 2a = ${nf(2 * cn(c).a)}`)),
    ee: ft('Tâm sai của elip', 'e = c/a nằm giữa 0 và 1 cho biết elip dẹt đến mức nào: e càng gần 0 càng giống đường tròn, càng gần 1 càng dẹt.', ['foci'], (c) => V(cn(c).e)),
    hyp: ft('Định nghĩa hypebol', 'Tập các điểm M có hiệu hai khoảng cách tới hai tiêu điểm, lấy giá trị tuyệt đối, bằng hằng số 2a (nhỏ hơn F₁F₂). M chạy trên hai nhánh.', ['dist'], (c) => V(cn(c).sumd, undefined, `= 2a = ${nf(2 * cn(c).a)}`)),
    eh: ft('Tâm sai của hypebol', 'e = c/a lớn hơn 1: e càng lớn thì hai nhánh càng "mở" rộng; hai đường tiệm cận nét đứt là giới hạn của nhánh khi ra xa.', ['foci'], (c) => V(cn(c).e)),
    par: ft('Định nghĩa parabol', 'Tập các điểm cách đều tiêu điểm F và đường chuẩn Δ: đoạn đỏ (từ F đến M) có độ dài bằng đoạn xanh lục (từ M vuông góc tới Δ).', ['dist', 'directrix'], (c) => V(cn(c).sumd)),
    foc: ft('Tiêu cự 2c', 'Khoảng cách giữa hai tiêu điểm F₁, F₂ (hai chấm đen trên trục hoành); c² = a² − b² với elip và c² = a² + b² với hypebol.', ['foci'], (c) => V(2 * cn(c).c)),
  },
  marks: {
    dist: (c) => hAll(hLine(cn(c).X(cn(c).F1[0]), cn(c).Y(cn(c).F1[1]), cn(c).X(cn(c).M[0]), cn(c).Y(cn(c).M[1]), {w: 4.5}), cn(c).kind !== 'parabola' ? hLine(cn(c).X(cn(c).F2[0]), cn(c).Y(cn(c).F2[1]), cn(c).X(cn(c).M[0]), cn(c).Y(cn(c).M[1]), {w: 4.5}) : hLine(cn(c).X(cn(c).M[0]), cn(c).Y(cn(c).M[1]), cn(c).X(-c.p.pp / 2), cn(c).Y(cn(c).M[1]), {w: 4.5}), hRing(cn(c).X(cn(c).M[0]), cn(c).Y(cn(c).M[1]), 9), cn(c).curves.flatMap((pts) => hPoly(pts, {close: false, w: 3.5}))),
    foci: (c) => hAll(hRing(cn(c).X(cn(c).F1[0]), cn(c).Y(cn(c).F1[1]), 9), cn(c).kind !== 'parabola' && hRing(cn(c).X(cn(c).F2[0]), cn(c).Y(cn(c).F2[1]), 9)),
    directrix: (c) => (c.s.kind === 'parabola' ? hLine(cn(c).X(-c.p.pp / 2), cn(c).Y(-7.5), cn(c).X(-c.p.pp / 2), cn(c).Y(7.5), {w: 5}) : []),
  },
};
// ================================================================== Tập hợp, logic
const sl = (c: FCtx) => {
  const r = 78;
  const ya = 110;
  const xa = 120;
  const xb = 210;
  const lo = Math.min(c.p.a1, c.p.a2);
  const hi = Math.max(c.p.a1, c.p.a2);
  const blo = Math.min(c.p.b1, c.p.b2);
  const bhi = Math.max(c.p.b1, c.p.b2);
  const ix = intersectAB(c.p);
  const k = 360 / 14;
  const hy = Math.sqrt(r * r - 45 * 45);
  // thấu kính giao: hai cung tròn
  const lens: [number, number][] = [];
  const th0 = Math.acos(45 / r);
  for (let i = 0; i <= 24; i++) lens.push([xb + r * Math.cos(Math.PI - th0 + (i / 24) * 2 * th0), ya + r * Math.sin(Math.PI - th0 + (i / 24) * 2 * th0)]);
  for (let i = 0; i <= 24; i++) lens.push([xa + r * Math.cos(-th0 + (i / 24) * 2 * th0), ya + r * Math.sin(-th0 + (i / 24) * 2 * th0)]);
  void hy;
  return {r, ya, xa, xb, X: (x: number) => 280 + (x - 0.5) * k, lo, hi, blo, bhi, ix, lens, ny: 270, nUnion: c.p.nA + c.p.nB - c.p.nAB, only: Math.max(0, c.p.nA - c.p.nAB)};
};
TOAN3_THEORIES.MATH_SET_LOGIC = {
  intro: 'Ba phần: biểu đồ Venn (số phần tử mỗi miền), bảng chân trị của P, Q và trục số với A = [a₁; a₂], B = (b₁; b₂).',
  lines: [
    {title: 'Số phần tử của hợp', tex: `${t('uni', `n(A \\cup B) = ${t('nA', 'n(A)')} + ${t('nB', 'n(B)')} - ${t('nAB', 'n(A \\cap B)')}`)}`},
    {title: 'Giao của hai khoảng', tex: `${t('ivl', `A \\cap B = [\\max(a_1;b_1);\\, \\min(a_2;b_2))`)}`},
    {title: 'Mệnh đề kéo theo', tex: `${t('imp', `P \\Rightarrow Q \\equiv \\neg P \\lor Q`)}`},
    {title: 'Miền đang tô', tex: `${t('reg', `\\text{vùng được chọn trên biểu đồ Venn}`)}`},
  ],
  terms: {
    nA: ft('n(A)', 'Số phần tử của tập A: tổng hai số trong hình tròn xanh (phần chỉ A cộng phần giao).', ['cA'], (c) => V(c.p.nA)),
    nB: ft('n(B)', 'Số phần tử của tập B: tổng số trong hình tròn đỏ (phần chỉ B cộng phần giao).', ['cB'], (c) => V(c.p.nB)),
    nAB: ft('n(A ∩ B)', 'Số phần tử thuộc cả A và B: số ở phần giao của hai hình tròn. Giao không thể có nhiều phần tử hơn A hay B.', ['lens'], (c) => V(c.p.nAB)),
    uni: ft('Công thức n(A ∪ B)', 'Cộng n(A) và n(B) thì phần giao bị đếm hai lần nên phải trừ đi một lần n(A ∩ B) (nguyên lí bù trừ).', ['cA', 'cB'], (c) => V(c.p.nAB > Math.min(c.p.nA, c.p.nB) ? 'không hợp lệ' : sl(c).nUnion)),
    ivl: ft('Giao của hai khoảng trên trục số', 'Phần chung của đoạn xanh A và khoảng đỏ B (đoạn xanh lục phía trên). Đầu mút là số lớn hơn trong hai đầu trái và số nhỏ hơn trong hai đầu phải; dấu ngoặc phụ thuộc đầu mút có thuộc cả hai tập hay không.', ['axis'], (c) => V(sl(c).ix.empty ? '∅' : sl(c).ix.lo === sl(c).ix.hi ? `{${nf(sl(c).ix.lo)}}` : `${sl(c).ix.lc ? '[' : '('}${nf(sl(c).ix.lo)}; ${nf(sl(c).ix.hi)}${sl(c).ix.uc ? ']' : ')'}`)),
    imp: ft('P ⇒ Q', 'Mệnh đề "nếu P thì Q" chỉ sai khi P đúng mà Q sai (hàng thứ hai). Với P sai thì mệnh đề luôn đúng; cột P ⇒ Q trong bảng là cột được làm nổi.', ['impcol']),
    reg: ft('Miền Venn đang tô', 'Miền xanh trên biểu đồ ứng với phép toán chọn ở ô "Tô miền": hợp, giao, hiệu, phần bù hay hiệu đối xứng của A và B.', ['region'], (c) => V(({union: 'A ∪ B', inter: 'A ∩ B', aminus: 'A \\ B', bminus: 'B \\ A', comp: 'phần bù của A ∪ B', sym: 'hiệu đối xứng'} as Record<string, string>)[c.s.region] ?? '')),
  },
  marks: {
    cA: (c) => hRing(sl(c).xa, sl(c).ya, sl(c).r, 5),
    cB: (c) => hRing(sl(c).xb, sl(c).ya, sl(c).r, 5),
    lens: (c) => hPoly(sl(c).lens, {fill: true, w: 4}),
    axis: (c) => (sl(c).ix.empty ? hTag(280, 220, 'A ∩ B = ∅') : hAll(hLine(sl(c).X(sl(c).ix.lo), sl(c).ny - 50, sl(c).X(sl(c).ix.hi), sl(c).ny - 50, {w: 8}), hRing(sl(c).X(sl(c).ix.lo), sl(c).ny - 50, 7), hRing(sl(c).X(sl(c).ix.hi), sl(c).ny - 50, 7))),
    impcol: () => hRect(340 + 14 + 4 * 36 - 18, 38, 36, 108, {rx: 8}),
    region: (c) => {
      const q = sl(c);
      const reg = c.s.region;
      const a = hRing(q.xa, q.ya, q.r, 5);
      const b = hRing(q.xb, q.ya, q.r, 5);
      if (reg === 'inter') return hPoly(q.lens, {fill: true, w: 4});
      if (reg === 'aminus') return a;
      if (reg === 'bminus') return b;
      if (reg === 'comp') return hRect(20, 15, 290, 190, {rx: 6});
      return hAll(a, b);
    },
  },
};
void hDisc;
void hSpan;
void rad;
