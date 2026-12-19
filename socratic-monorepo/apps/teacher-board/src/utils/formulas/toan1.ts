import type {Shape} from '../presets/types';
import {C, rad} from '../presets/sceneKit';
import {sinSolutions, solveSAS, solveSSA} from '../presets/toanScene1';
import type {Tri} from '../presets/toanScene1';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {circlesOf, hAll, hArc, hArrow, hGuide, hLine, hRing, hSpan, hTag, linesOf, litAll, polysOf} from './hl';

/** Công thức Toán 1: đường tròn lượng giác, giải tam giác. */
export const TOAN1_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Đường tròn lượng giác
const R = 105;
const cx = 150;
const cy = 170;
const gx = 330;
const gw = 210;
const gy = 170;
const amp = 80;
const uc = (c: FCtx) => {
  const a = c.p.a;
  return {a, px: cx + R * Math.cos(rad(a)), py: cy - R * Math.sin(rad(a)), s: Math.sin(rad(a)), co: Math.cos(rad(a)), gxA: gx + (a / 360) * gw};
};
const relPts = (c: FCtx) => [180 - c.p.a, c.p.a + 180, -c.p.a].map((d) => ({d, x: cx + R * Math.cos(rad(d)), y: cy - R * Math.sin(rad(d))}));
TOAN1_THEORIES.MATH_UNIT_CIRCLE = {
  intro: 'M là điểm trên đường tròn đơn vị ứng với góc α: hoành độ của M là cos α, tung độ là sin α. Đồ thị bên phải vẽ lại hai giá trị đó theo α.',
  lines: [
    {title: 'Điểm M trên đường tròn lượng giác', tex: `M\\big(${t('cos', '\\cos\\alpha')}\\,;\\,${t('sin', '\\sin\\alpha')}\\big)\\qquad ${t('tan', `\\tan\\alpha = \\dfrac{${t('sin', '\\sin\\alpha')}}{${t('cos', '\\cos\\alpha')}}`)}`},
    {title: 'Đổi đơn vị góc', tex: `${t('rad', `\\alpha_{rad} = \\dfrac{\\pi}{180}\\,${t('a', '\\alpha^{\\circ}')}`)}`},
    {title: 'Hệ thức cơ bản', tex: `${t('pyt', `\\sin^{2}\\alpha + \\cos^{2}\\alpha = 1`)}`},
    {title: 'Các cung liên quan', tex: `${t('r1', `\\sin(\\pi - \\alpha) = \\sin\\alpha`)}\\qquad ${t('r2', `\\sin(\\alpha + \\pi) = -\\sin\\alpha`)}\\qquad ${t('r3', `\\sin(-\\alpha) = -\\sin\\alpha`)}`},
    {title: 'Phương trình sin x = m', tex: `${t('eq', `x = x_0 + k\\,2\\pi\;\\text{ hoặc }\; x = \\pi - x_0 + k\\,2\\pi`)}\;,\; \\sin x_0 = ${t('m', 'm')}`},
  ],
  terms: {
    a: ft('Góc α', 'Số đo của cung từ điểm (1; 0) tới M, ngược chiều kim đồng hồ (cung màu cam). Có thể tính bằng độ hoặc radian.', ['arc'], (c) => V(c.p.a, '°')),
    rad: ft('Số đo radian', 'Một radian là góc ở tâm chắn cung có độ dài bằng bán kính; 180° = π rad. Công thức đổi nhân với π/180.', ['arc'], (c) => V(rad(c.p.a), 'rad', `${nf(c.p.a / 180)}π`)),
    cos: ft('cos α: hoành độ của M', 'Giá trị cos α là khoảng cách đại số từ chân đường vuông góc của M xuống trục hoành tới gốc (đoạn đỏ); và là tung độ chấm đỏ trên đồ thị bên phải.', ['cosSeg'], (c) => V(uc(c).co)),
    sin: ft('sin α: tung độ của M', 'Giá trị sin α là độ dài đại số của đoạn thẳng đứng từ M xuống trục hoành (đoạn xanh); trong khoảng từ −1 đến 1.', ['sinSeg'], (c) => V(uc(c).s)),
    tan: ft('tan α', 'Tỉ số tung độ trên hoành độ của M; không xác định khi cos α = 0 (α = 90°, 270°). Là hệ số góc của đường thẳng OM.', ['om'], (c) => V(Math.abs(uc(c).co) < 1e-9 ? 'không xác định' : uc(c).s / uc(c).co)),
    pyt: ft('sin²α + cos²α = 1', 'M nằm trên đường tròn bán kính 1 nên bình phương hoành độ cộng bình phương tung độ bằng 1 (định lí Pythagore trong tam giác vuông tạo bởi OM, đoạn đỏ và đoạn xanh).', ['tri']),
    r1: ft('Cung bù: π − α', 'Điểm đối xứng với M qua trục tung (nét đứt xanh lục): có cùng tung độ nên cùng sin, đối hoành độ nên cos đổi dấu.', ['rel1'], (c) => V(Math.sin(rad(180 - c.p.a)))),
    r2: ft('Cung hơn kém π: α + π', 'Điểm đối xứng với M qua gốc O (nét đứt tím): sin và cos đều đổi dấu, còn tan không đổi.', ['rel2'], (c) => V(Math.sin(rad(c.p.a + 180)))),
    r3: ft('Cung đối: −α', 'Điểm đối xứng với M qua trục hoành (nét đứt xanh ngọc): cùng cos, sin đổi dấu.', ['rel3'], (c) => V(Math.sin(rad(-c.p.a)))),
    m: ft('Giá trị m', 'Vế phải của phương trình sin x = m; đường nằm ngang màu xanh lục cắt đường tròn và đồ thị tại các nghiệm trong [0°, 360°).', ['eqline']),
    eq: ft('Họ nghiệm của sin x = m', 'Vì sin có chu kì 2π và sin(π − x₀) = sin x₀ nên có hai họ nghiệm. Vô nghiệm khi |m| > 1; m = ±1 thì chỉ có một nghiệm trong một chu kì. Các chấm xanh lục là nghiệm trong [0°, 360°).', ['eqline', 'eqpts'], (c) => V(sinSolutions(c.p.m).map((x) => `${nf(x)}°`).join(' ; '))),
  },
  marks: {
    arc: (c) => hAll(litAll(polysOf(c, C.orange).filter((q) => q.close === false)), hArc(cx, cy, 36, 0, Math.max(1, c.p.a)), hTag(cx + 48, cy - 14, `α = ${nf(c.p.a)}°`)),
    cosSeg: (c) => hAll(litAll(linesOf(c, C.red).filter((l) => l.w === 2.4)), litAll(circlesOf(c, C.red).filter((q) => q.r === 4)), hTag((cx + uc(c).px) / 2, cy + 18, `cos α = ${nf(uc(c).co)}`)),
    sinSeg: (c) => hAll(litAll(linesOf(c, C.blue).filter((l) => l.w === 2.4)), litAll(circlesOf(c, C.blue).filter((q) => q.r === 4)), hTag(uc(c).px + (uc(c).co >= 0 ? 36 : -36), (cy + uc(c).py) / 2, `sin α = ${nf(uc(c).s)}`)),
    om: (c) => hAll(hLine(cx, cy, uc(c).px, uc(c).py), hRing(uc(c).px, uc(c).py, 9)),
    tri: (c) => hAll(hLine(cx, cy, uc(c).px, uc(c).py, {w: 4}), hLine(uc(c).px, uc(c).py, uc(c).px, cy, {w: 4}), hLine(cx, cy, uc(c).px, cy, {w: 4})),
    rel1: (c) => hAll(hLine(cx, cy, relPts(c)[0].x, relPts(c)[0].y), hRing(relPts(c)[0].x, relPts(c)[0].y, 9)),
    rel2: (c) => hAll(hLine(cx, cy, relPts(c)[1].x, relPts(c)[1].y), hRing(relPts(c)[1].x, relPts(c)[1].y, 9)),
    rel3: (c) => hAll(hLine(cx, cy, relPts(c)[2].x, relPts(c)[2].y), hRing(relPts(c)[2].x, relPts(c)[2].y, 9)),
    eqline: (c) => hAll(hGuide(cx - R, cy - R * c.p.m, cx + R, cy - R * c.p.m), hGuide(gx, gy - amp * c.p.m, gx + gw, gy - amp * c.p.m), hTag(cx + R + 8, cy - R * c.p.m, `m = ${nf(c.p.m)}`, {anchor: 'start'})),
    eqpts: (c) => hAll(...sinSolutions(c.p.m).flatMap((x) => [hRing(cx + R * Math.cos(rad(x)), cy - R * Math.sin(rad(x)), 8), hRing(gx + (x / 360) * gw, gy - amp * c.p.m, 8)])),
  },
};
void hArrow;
void hSpan;

// ================================================================== Giải tam giác
const tr = (c: FCtx): Tri[] => (c.s.mode === 'sas' ? [solveSAS(c.p.b, c.p.c, c.p.A)] : solveSSA(c.p.a, c.p.b, c.p.A));
/** cùng phép co tỉ lệ với cách vẽ của mô hình */
const tg = (c: FCtx) => {
  const tris = tr(c);
  if (!tris.length) return null;
  let minX = 0;
  let maxX = 0;
  let maxY = 0;
  for (const q of tris) {
    minX = Math.min(minX, q.b * Math.cos(rad(q.A)));
    maxX = Math.max(maxX, q.c, q.b * Math.cos(rad(q.A)));
    maxY = Math.max(maxY, q.b * Math.sin(rad(q.A)));
  }
  const k = Math.min(34, 320 / Math.max(1e-6, maxX - minX), 225 / Math.max(1e-6, maxY));
  const ox = 50 - minX * k;
  const oy = 270;
  const q = tris[0];
  const A: [number, number] = [ox, oy];
  const B: [number, number] = [ox + q.c * k, oy];
  const Cc: [number, number] = [ox + q.b * Math.cos(rad(q.A)) * k, oy - q.b * Math.sin(rad(q.A)) * k];
  return {tris, q, A, B, C: Cc, k};
};
const heron = (q: Tri) => {
  const s = (q.a + q.b + q.c) / 2;
  return Math.sqrt(Math.max(0, s * (s - q.a) * (s - q.b) * (s - q.c)));
};
TOAN1_THEORIES.MATH_TRIANGLE_SOLVER = {
  intro: 'Chọn dữ kiện ở ô "Cho biết". Ở trường hợp cho a, b và góc A đối diện a có thể có 0, 1 hoặc 2 tam giác (tam giác 2 vẽ nét đứt).',
  lines: [
    {title: 'Định lí cosin', tex: `${t('a2', `a^{2} = b^{2} + c^{2} - 2\\,b\\,c\\,\\cos A`)}`},
    {title: 'Định lí sin', tex: `${t('sinlaw', `\\dfrac{a}{\\sin A} = \\dfrac{b}{\\sin B} = \\dfrac{c}{\\sin C} = 2R`)}`},
    {title: 'Diện tích', tex: `${t('S', `S = \\tfrac12\\,b\\,c\\,\\sin A`)} = \\sqrt{p(p-a)(p-b)(p-c)}\;,\; p = \\dfrac{a+b+c}{2}`},
    {title: 'Tổng ba góc', tex: `${t('sum', `A + B + C = 180^{\\circ}`)}`},
    {title: 'Khi cho a, b, A: số nghiệm', tex: `${t('h', `h = b\\sin A`)}\;:\; a < h \\text{ vô nghiệm};\; a = h \\text{ một};\; h < a < b \\text{ (A nhọn) hai}`, when: (c) => c.s.mode === 'ssa'},
  ],
  terms: {
    a2: ft('Định lí cosin', 'Mở rộng định lí Pythagore cho tam giác bất kì: nếu A = 90° thì cos A = 0 và còn a² = b² + c². Dùng để tính cạnh thứ ba khi biết hai cạnh và góc xen giữa.', ['sideA', 'angleA'], (c) => V(tg(c)?.q.a ?? 0, undefined, 'a')),
    sinlaw: ft('Định lí sin', 'Tỉ số giữa một cạnh và sin của góc đối diện là như nhau cho cả ba cạnh và bằng đường kính 2R của đường tròn ngoại tiếp. Dùng khi biết một cạnh và góc đối diện.', ['sideA', 'angleA'], (c) => V(tg(c) ? tg(c)!.q.a / (2 * Math.sin(rad(tg(c)!.q.A))) : 0, undefined, 'R')),
    S: ft('Diện tích S', 'Một nửa tích hai cạnh nhân sin của góc xen giữa; trùng với kết quả công thức Heron, nhưng dùng được ngay khi biết hai cạnh và góc xen giữa.', ['body'], (c) => V(tg(c) ? heron(tg(c)!.q) : 0, 'đvdt')),
    sum: ft('Tổng ba góc bằng 180°', 'Sau khi biết hai góc thì góc còn lại là phần bù tới 180°.', ['angleA']),
    h: ft('Chiều cao h = b·sin A', 'Khoảng cách từ C tới đường thẳng chứa cạnh c. Cạnh a phải ít nhất bằng h mới "với tới" được đường đó: a < h vô nghiệm; a = h một tam giác vuông; h < a < b với A nhọn thì có hai vị trí của B, tức hai tam giác.', ['height'], (c) => V(c.p.b * Math.sin(rad(c.p.A)), undefined, `số tam giác: ${tr(c).length}`)),
  },
  marks: {
    sideA: (c) => {
      const g = tg(c);
      return g ? hAll(hLine(g.B[0], g.B[1], g.C[0], g.C[1], {w: 5}), hTag((g.B[0] + g.C[0]) / 2 + 20, (g.B[1] + g.C[1]) / 2, `a = ${nf(g.q.a)}`, {anchor: 'start'})) : [];
    },
    angleA: (c) => {
      const g = tg(c);
      return g ? hAll(hArc(g.A[0], g.A[1], 34, 0, c.p.A, {fill: true}), hTag(g.A[0] + 48, g.A[1] - 12, `A = ${nf(c.p.A)}°`)) : [];
    },
    body: (c) => {
      const g = tg(c);
      return g ? hAll(hLine(g.A[0], g.A[1], g.B[0], g.B[1], {w: 5}), hLine(g.B[0], g.B[1], g.C[0], g.C[1], {w: 5}), hLine(g.C[0], g.C[1], g.A[0], g.A[1], {w: 5})) : [];
    },
    height: (c) => {
      const g = tg(c);
      return g ? hAll(hGuide(g.C[0], g.C[1], g.C[0], g.A[1]), hSpan(g.C[0] + 12, g.C[1], g.C[0] + 12, g.A[1], `h = ${nf(c.p.b * Math.sin(rad(c.p.A)))}`)) : [];
    },
  },
};
