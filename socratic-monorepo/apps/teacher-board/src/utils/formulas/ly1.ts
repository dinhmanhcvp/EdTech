import type {Shape} from '../presets/types';
import {BRASS, C, STEEL, rad} from '../presets/sceneKit';
import {G, atwood, cartAccel, resultant, springEq, tensions} from '../presets/lyScene1';
import {frictionForce} from '../presets/physKit';
import {ft, nf, nfT, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, circlesOf, hAll, hArc, hArrow, hDisc, hGuide, hLine, hPoly, hRect, hRing, hSpan, hTag, linesOf, lit, litAll, polysOf, textsOf} from './hl';

/** Công thức Vật lí 1: cơ học (động học, lực, đòn bẩy, Newton, lò xo). */
export const LY1_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Chuyển động thẳng
const kin = (c: FCtx) => {
  const fall = c.s.m === 'fall';
  const a = c.s.m === 'uniform' ? 0 : fall ? G : c.p.a;
  const v0 = fall ? 0 : c.p.v0;
  const tEnd = fall ? Math.sqrt((2 * c.p.h) / G) : 8;
  const tc = Math.min(c.t, tEnd);
  return {fall, a, v0, tEnd, tc, v: v0 + a * tc, d: v0 * tc + 0.5 * a * tc * tc};
};
/** hai đồ thị nhỏ ở đáy cảnh: x(t) màu xanh ở khung (40,230), v(t) màu đỏ ở khung (300,230) */
const graphCurve = (c: FCtx, color: string) => polysOf(c, color).find((q) => q.close === false && q.pts.length > 20 && q.pts[0][1] > 225);
const cursorDot = (c: FCtx, color: string) => circlesOf(c, color).find((q) => q.cy > 225 && q.r === 4);
const vArea = (c: FCtx): Shape[] => {
  const cur = graphCurve(c, C.red);
  const dot = cursorDot(c, C.red);
  const zero = linesOf(c, C.grey).find((l) => l.x1 === 300 && l.y1 === l.y2 && l.y1 > 225);
  if (!cur || !dot || !zero) return [];
  const pts = cur.pts.filter((q) => q[0] <= dot.cx + 0.5);
  if (pts.length < 2) return [];
  return hPoly([[pts[0][0], zero.y1], ...pts, [pts[pts.length - 1][0], zero.y1]], {w: 2.4});
};
LY1_THEORIES.PHYS_KINEMATICS_1D = {
  intro: 'Hai đồ thị nhỏ ở đáy hình: x(t) màu xanh và v(t) màu đỏ. Chạm vào từng đại lượng để thấy nó ở xe (hoặc quả bi) và trên đồ thị.',
  lines: [
    {title: 'Chuyển động thẳng đều', tex: `${t('d', 'd')} = ${t('v0', 'v')}\\,${t('tt', 't')}`, when: (c) => c.s.m === 'uniform'},
    {title: 'Độ dịch chuyển', tex: `${t('d', 'd')} = ${t('v0t', `${t('v0', 'v_0')}\\,${t('tt', 't')}`)} + ${t('halfat2', `${t('half', '\\tfrac12')}\\,${t('a', 'a')}\\,t^{2}`)}`, when: (c) => c.s.m === 'accel'},
    {title: 'Vận tốc', tex: `${t('v', 'v')} = ${t('v0', 'v_0')} + ${t('at', `${t('a', 'a')}\\,${t('tt', 't')}`)}`, when: (c) => c.s.m === 'accel'},
    {title: 'Rơi tự do (bỏ qua sức cản)', tex: `${t('d', 'h')} = ${t('halfat2', `\\tfrac12\\,${t('a', 'g')}\\,t^{2}`)}\\qquad ${t('v', 'v')} = ${t('at', `${t('a', 'g')}\\,${t('tt', 't')}`)}`, when: (c) => c.s.m === 'fall'},
    {title: 'Hai đồ thị', tex: `${t('slope', '\\text{độ dốc của }x(t)')} = ${t('v', 'v')}\\qquad ${t('area', '\\text{diện tích dưới }v(t)')} = ${t('d', 'd')}`, when: (c) => c.s.m !== 'fall' || true},
  ],
  terms: {
    d: ft('Độ dịch chuyển d (độ cao đã rơi h)', 'Độ dời của vật so với vị trí ban đầu, có dấu theo chiều dương đã chọn; khác quãng đường khi vật đổi chiều. Trong chế độ rơi tự do, nó chính là độ cao đã rơi.', ['pos'], (c) => V(kin(c).d, 'm')),
    v0: ft('Vận tốc ban đầu v₀ (hoặc vận tốc không đổi v)', 'Vận tốc tại t = 0. Với chuyển động thẳng đều, vận tốc luôn bằng giá trị này; với chuyển động biến đổi đều nó là điểm xuất phát của đồ thị v(t) trên trục tung.', ['vel', 'vstart'], (c) => V(kin(c).v0, 'm/s')),
    tt: ft('Thời gian t', 'Thời gian kể từ lúc bắt đầu chuyển động; thanh thời gian ở đầu bảng điều khiển, con trỏ trên hai đồ thị cho biết thời điểm đang xét.', ['cursor'], (c) => V(kin(c).tc, 's')),
    v0t: ft('v₀t: phần dịch chuyển nếu vận tốc không đổi', 'Nếu không có gia tốc, vật đi đều với vận tốc v₀ nên dịch chuyển bằng v₀·t. Đây là phần diện tích HÌNH CHỮ NHẬT dưới đồ thị v(t).', ['vel', 'cursor'], (c) => V(kin(c).v0 * kin(c).tc, 'm')),
    a: ft('Gia tốc a', 'Độ biến thiên vận tốc trong mỗi giây (m/s mỗi giây). a cùng dấu với v thì vật nhanh dần, ngược dấu thì chậm dần. Là độ dốc của đồ thị v(t). Khi rơi tự do, a = g ≈ 9,8 m/s².', ['acc'], (c) => V(kin(c).a, 'm/s²')),
    at: ft('a·t: độ tăng vận tốc sau thời gian t', 'Gia tốc nhân thời gian là lượng vận tốc đã tăng thêm (hoặc giảm bớt) so với ban đầu: v = v₀ + a·t.', ['acc', 'cursor', 'vel'], (c) => V(kin(c).a * kin(c).tc, 'm/s')),
    half: ft('Hệ số ½', 'Vận tốc tăng đều từ v₀ lên v₀ + at nên phần tăng thêm của vận tốc chỉ trung bình bằng ½·a·t; vì vậy phần dịch chuyển thêm là ½at². Đây là hệ số số học, không có vật riêng trên hình.', []),
    halfat2: ft('½·a·t²: phần dịch chuyển do gia tốc', 'Dịch chuyển thêm vì vận tốc đang thay đổi: bằng diện tích HÌNH TAM GIÁC dưới đồ thị v(t) (đáy t, cao at). Tăng gấp đôi t thì phần này tăng gấp bốn.', ['varea'], (c) => V(0.5 * kin(c).a * kin(c).tc ** 2, 'm')),
    v: ft('Vận tốc tức thời v', 'Vận tốc của vật tại đúng thời điểm t; mũi tên đỏ trên xe dài theo độ lớn, hướng theo dấu. Trên đồ thị x(t), nó là độ dốc của tiếp tuyến tại t.', ['vel', 'vcurve'], (c) => V(kin(c).v, 'm/s')),
    slope: ft('Độ dốc của đồ thị x(t)', 'Độ dốc (độ cao chia độ rộng) của đường x(t) tại một điểm chính là vận tốc tức thời tại đó: đường càng dốc, vật càng nhanh; đi xuống nghĩa là vận tốc âm.', ['xcurve', 'cursor'], (c) => V(kin(c).v, 'm/s')),
    area: ft('Diện tích dưới đồ thị v(t)', 'Phần diện tích giữa đường v(t) và trục thời gian, tính từ 0 đến t, bằng độ dịch chuyển (phần dưới trục tính âm). Đây là cách đọc d trực tiếp từ đồ thị vận tốc.', ['varea'], (c) => V(kin(c).d, 'm')),
  },
  marks: {
    pos: (c) => {
      const cart = circlesOf(c, STEEL)[0];
      if (cart) return hAll(hDisc(cart.cx, cart.cy, cart.r + 3), hTag(cart.cx + 24, cart.cy, `h = ${nf(kin(c).d)} m`, {anchor: 'start'}));
      const ar = arrowsOf(c, C.red)[0];
      const cx = ar ? ar.x1 : 280;
      return hAll(hRect(cx - 24, 130, 48, 24), hSpan(Math.min(cx, 70), 176, cx, 176, `d = ${nf(kin(c).d)} m`));
    },
    vel: (c) => litAll(arrowsOf(c, C.red)),
    vstart: (c) => {
      const cur = graphCurve(c, C.red);
      return cur ? hAll(hRing(cur.pts[0][0], cur.pts[0][1], 7), hTag(cur.pts[0][0] + 6, cur.pts[0][1] - 14, 'v₀', {anchor: 'start'})) : [];
    },
    acc: (c) => litAll(arrowsOf(c, C.green)),
    cursor: (c) => {
      const d1 = cursorDot(c, C.blue);
      const d2 = cursorDot(c, C.red);
      return hAll(d1 && hRing(d1.cx, d1.cy, 9), d2 && hRing(d2.cx, d2.cy, 9), d1 && hTag(d1.cx, 224, `t = ${nf(kin(c).tc)} s`));
    },
    xcurve: (c) => lit(graphCurve(c, C.blue)),
    vcurve: (c) => lit(graphCurve(c, C.red)),
    varea: (c) => vArea(c),
  },
};

// ================================================================== Tổng hợp lực và cân bằng của ba lực
const hang = (a: number) => Math.max(5, Math.min(85, a));
LY1_THEORIES.PHYS_FORCE_COMPOSITION = {
  intro: 'Chọn "Tổng hợp hai lực" hoặc "Vật treo bằng hai dây" ở ô Bài toán; công thức đổi theo bài.',
  lines: [
    {title: 'Hợp lực của hai lực (quy tắc hình bình hành)', tex: `${t('F', 'F')}^{2} = ${t('F1', 'F_1')}^{2} + ${t('F2', 'F_2')}^{2} + 2\\,${t('cross', `${t('F1', 'F_1')}${t('F2', 'F_2')}${t('cosa', '\\cos\\alpha')}`)}`, when: (c) => c.s.mode === 'sum'},
    {title: 'Vật treo cân bằng: tổng các lực bằng 0', tex: `\\vec T_1 + \\vec T_2 + \\vec P = \\vec 0`, when: (c) => c.s.mode === 'balance'},
    {title: 'Cân bằng theo phương ngang và thẳng đứng', tex: `${t('hz', `${t('T1', 'T_1')}\\sin ${t('aL', '\\alpha')} = ${t('T2', 'T_2')}\\sin ${t('bR', '\\beta')}`)}\\qquad ${t('vt', `${t('T1', 'T_1')}\\cos\\alpha + ${t('T2', 'T_2')}\\cos\\beta = ${t('P', 'P')}`)}`, when: (c) => c.s.mode === 'balance'},
    {title: 'Lực căng của hai dây', tex: `${t('T1', 'T_1')} = \\dfrac{P\\sin\\beta}{\\sin(\\alpha+\\beta)}\\qquad ${t('T2', 'T_2')} = \\dfrac{P\\sin\\alpha}{\\sin(\\alpha+\\beta)}`, when: (c) => c.s.mode === 'balance'},
  ],
  terms: {
    F: ft('Hợp lực F', 'Lực duy nhất thay thế được cả hai lực: nó là đường chéo của hình bình hành dựng trên F₁ và F₂. Nó lớn nhất (F₁ + F₂) khi hai lực cùng hướng, nhỏ nhất (|F₁ − F₂|) khi ngược hướng.', ['Fres', 'para'], (c) => V(resultant(c.p.F1, c.p.F2, c.p.a), 'N')),
    F1: ft('Lực F₁ (hoặc lực căng T₁, P ở bài treo)', 'Lực thứ nhất tác dụng lên vật; vẽ bằng mũi tên xanh, dài tỉ lệ với độ lớn.', ['F1v'], (c) => V(c.s.mode === 'sum' ? c.p.F1 : tensions(c.p.F1, hang(c.p.a), c.p.b)[0], 'N')),
    F2: ft('Lực F₂ (hoặc lực căng T₂)', 'Lực thứ hai tác dụng lên vật; vẽ bằng mũi tên đỏ.', ['F2v'], (c) => V(c.s.mode === 'sum' ? c.p.F2 : tensions(c.p.F1, hang(c.p.a), c.p.b)[1], 'N')),
    cross: ft('2F₁F₂cosα: số hạng "hai lực làm lệch nhau"', 'Khi hai lực không cùng hướng, phần này điều chỉnh độ lớn của hợp lực: dương nếu α < 90° (hai lực "giúp nhau"), bằng 0 khi vuông góc (định lí Pythagore), âm nếu α > 90° (hai lực "cản nhau").', ['proj', 'alpha-sum'], (c) => V(2 * c.p.F1 * c.p.F2 * Math.cos(rad(c.p.a)), 'N²')),
    cosa: ft('cosα', 'Cosin của góc giữa hai lực. Nhân F₂ với cosα cho hình chiếu của F₂ lên phương F₁ (đoạn nét vàng đứt trên hình).', ['alpha-sum', 'proj'], (c) => V(Math.cos(rad(c.p.a)), undefined, `\\cos ${nfT(c.p.a)}^\\circ`)),
    hz: ft('Cân bằng theo phương ngang', 'Hai dây kéo vật sang hai phía; để vật không chạy ngang thì hai thành phần ngang phải bằng nhau: T₁sinα = T₂sinβ.', ['T1v', 'T2v', 'angL', 'angR'], (c) => V(tensions(c.p.F1, hang(c.p.a), c.p.b)[0] * Math.sin(rad(hang(c.p.a))), 'N', `T_1\\sin ${nfT(hang(c.p.a))}^\\circ`)),
    vt: ft('Cân bằng theo phương thẳng đứng', 'Hai thành phần thẳng đứng của lực căng cùng đỡ trọng lượng: T₁cosα + T₂cosβ = P, nên mỗi dây chỉ cần gánh một phần của P.', ['T1v', 'T2v', 'Pv'], (c) => {
      const [a, b] = tensions(c.p.F1, hang(c.p.a), c.p.b);
      return V(a * Math.cos(rad(hang(c.p.a))) + b * Math.cos(rad(c.p.b)), 'N');
    }),
    T1: ft('Lực căng dây trái T₁', 'Lực dây trái kéo nút buộc, hướng dọc theo dây. Dây càng xòe rộng (góc so với phương thẳng đứng càng lớn) thì phải căng càng mạnh mới đỡ được cùng một trọng lượng.', ['T1v'], (c) => V(tensions(c.p.F1, hang(c.p.a), c.p.b)[0], 'N')),
    T2: ft('Lực căng dây phải T₂', 'Lực dây phải kéo nút buộc, hướng dọc theo dây phải.', ['T2v'], (c) => V(tensions(c.p.F1, hang(c.p.a), c.p.b)[1], 'N')),
    P: ft('Trọng lượng P', 'Lực hút của Trái Đất lên vật, hướng thẳng đứng xuống, P = mg. Hợp lực của T₁ và T₂ phải bằng P và ngược hướng với P.', ['Pv'], (c) => V(c.p.F1, 'N')),
    aL: ft('Góc α của dây trái', 'Góc giữa dây trái và phương thẳng đứng. Thanh trượt "Góc" điều chỉnh nó (trong khoảng 5°–85°).', ['angL'], (c) => V(hang(c.p.a), '°')),
    bR: ft('Góc β của dây phải', 'Góc giữa dây phải và phương thẳng đứng.', ['angR'], (c) => V(c.p.b, '°')),
  },
  marks: {
    Fres: (c) => litAll(arrowsOf(c, C.green)),
    F1v: (c) => litAll(arrowsOf(c, C.blue)),
    F2v: (c) => litAll(arrowsOf(c, C.red)),
    T1v: (c) => litAll(arrowsOf(c, C.blue)),
    T2v: (c) => litAll(arrowsOf(c, C.red)),
    Pv: (c) => litAll(arrowsOf(c, C.green)),
    para: (c) => {
      const q = polysOf(c, C.grey).find((s) => s.pts.length === 4);
      return q ? hPoly(q.pts as [number, number][]) : [];
    },
    'alpha-sum': (c) => {
      const a = arrowsOf(c, C.blue)[0];
      return a ? hAll(hArc(a.x1, a.y1, 38, 0, c.p.a, {fill: true}), hTag(a.x1 + 46 * Math.cos(rad(c.p.a / 2)), a.y1 - 46 * Math.sin(rad(c.p.a / 2)) - 4, `α = ${nf(c.p.a)}°`)) : [];
    },
    proj: (c) => {
      const a = arrowsOf(c, C.blue)[0];
      const b = arrowsOf(c, C.red)[0];
      if (!a || !b) return [];
      return hAll(hGuide(b.x2, b.y2, b.x2, a.y1), hArrow(a.x1, a.y1 + 9, b.x2, a.y1 + 9), hTag((a.x1 + b.x2) / 2, a.y1 + 30, 'F₂cosα'));
    },
    angL: (c) => {
      const a = arrowsOf(c, C.blue)[0];
      if (!a) return [];
      const ang = (Math.atan2(-(a.y2 - a.y1), a.x2 - a.x1) * 180) / Math.PI;
      return hAll(hLine(a.x1, a.y1, a.x1, a.y1 - 62, {w: 2.4, dash: '5 4'}), hArc(a.x1, a.y1, 40, 90, ang, {fill: true}), hTag(a.x1 - 52, a.y1 - 40, `α = ${nf(hang(c.p.a))}°`));
    },
    angR: (c) => {
      const a = arrowsOf(c, C.red)[0];
      if (!a) return [];
      const ang = (Math.atan2(-(a.y2 - a.y1), a.x2 - a.x1) * 180) / Math.PI;
      return hAll(hLine(a.x1, a.y1, a.x1, a.y1 - 62, {w: 2.4, dash: '5 4'}), hArc(a.x1, a.y1, 40, ang, 90, {fill: true}), hTag(a.x1 + 52, a.y1 - 40, `β = ${nf(c.p.b)}°`));
    },
  },
};

// ================================================================== Moment lực và đòn bẩy
const lever = (c: FCtx) => {
  const M = c.p.m1 * G * c.p.d1 - c.p.m2 * G * c.p.d2;
  const ang = -Math.max(-18, Math.min(18, M / 8));
  const cx = 280;
  const cy = 110;
  const k = 55;
  const r = (d: number): [number, number] => [cx + d * k * Math.cos(rad(ang)), cy + d * k * Math.sin(rad(ang))];
  return {M, cx, cy, l: r(-c.p.d1), rr: r(c.p.d2), r};
};
const hangBox = (q: [number, number], m: number) => {
  const sz = Math.min(m, 20);
  const w = 22 + sz * 2.2;
  const h = 14 + sz * 2.8;
  return [q[0] - w / 2, q[1] + 18, w, h] as const;
};
LY1_THEORIES.PHYS_MOMENT_LEVER = {
  intro: 'Mỗi vật tạo ra một moment quay quanh điểm tựa; thanh cân bằng khi hai moment bằng nhau.',
  lines: [
    {title: 'Moment của một lực', tex: `${t('M', 'M')} = ${t('F', 'F')}\\,${t('d', 'd')}\\qquad ${t('F', 'F')} = ${t('m', 'm')}\\,${t('g', 'g')}`},
    {title: 'Hai bên của đòn bẩy', tex: `${t('M1', `${t('m1', 'm_1')}\\,g\\,${t('d1', 'd_1')}`)} \\;\\text{và}\\; ${t('M2', `${t('m2', 'm_2')}\\,g\\,${t('d2', 'd_2')}`)}`},
    {title: 'Điều kiện cân bằng', tex: `${t('M1', 'M_1')} = ${t('M2', 'M_2')} \\;\\Longleftrightarrow\\; ${t('bal', 'm_1 d_1 = m_2 d_2')}`},
  ],
  terms: {
    M: ft('Moment lực M', 'Đại lượng đặc trưng cho tác dụng làm quay của lực quanh một điểm: M = F·d. Cùng một lực, đặt càng xa điểm tựa thì quay càng mạnh. Đơn vị N·m.', ['w1', 'w2', 'arm1', 'arm2']),
    F: ft('Lực F (trọng lượng của vật treo)', 'Lực làm quay thanh ở đây là trọng lượng của quả cân, hướng thẳng đứng xuống: F = mg.', ['w1', 'w2']),
    d: ft('Cánh tay đòn d', 'Khoảng cách từ điểm tựa tới ĐƯỜNG TÁC DỤNG của lực (đo vuông góc với lực). Ở đây lực thẳng đứng nên cánh tay đòn là khoảng cách ngang từ điểm tựa tới dây treo.', ['arm1', 'arm2']),
    m: ft('Khối lượng m', 'Khối lượng của quả cân; nhân với g cho trọng lượng.', ['w1', 'w2']),
    g: ft('Gia tốc trọng trường g', 'g ≈ 9,8 m/s². Ở hai bên cùng một g nên khi so hai moment, g bị giản ước.', [], (c) => V(G, 'm/s²')),
    m1: ft('Khối lượng m₁ (bên trái)', 'Quả cân bên trái, cách điểm tựa d₁.', ['w1'], (c) => V(c.p.m1, 'kg')),
    d1: ft('Cánh tay đòn d₁ (bên trái)', 'Khoảng cách từ điểm tựa tới quả cân trái, đọc trên các vạch chia của thanh.', ['arm1'], (c) => V(c.p.d1, 'm')),
    M1: ft('Moment bên trái M₁ = m₁g·d₁', 'Moment làm thanh quay NGƯỢC chiều kim đồng hồ (bên trái hạ xuống).', ['w1', 'arm1'], (c) => V(c.p.m1 * G * c.p.d1, 'N·m', `${nfT(c.p.m1)}\\cdot 9{,}8\\cdot ${nfT(c.p.d1)}`)),
    m2: ft('Khối lượng m₂ (bên phải)', 'Quả cân bên phải, cách điểm tựa d₂.', ['w2'], (c) => V(c.p.m2, 'kg')),
    d2: ft('Cánh tay đòn d₂ (bên phải)', 'Khoảng cách từ điểm tựa tới quả cân phải.', ['arm2'], (c) => V(c.p.d2, 'm')),
    M2: ft('Moment bên phải M₂ = m₂g·d₂', 'Moment làm thanh quay CÙNG chiều kim đồng hồ (bên phải hạ xuống).', ['w2', 'arm2'], (c) => V(c.p.m2 * G * c.p.d2, 'N·m', `${nfT(c.p.m2)}\\cdot 9{,}8\\cdot ${nfT(c.p.d2)}`)),
    bal: ft('Điều kiện cân bằng m₁d₁ = m₂d₂', 'Thanh nằm ngang khi tổng moment làm quay theo chiều kim đồng hồ bằng tổng moment ngược chiều. Vì g giống nhau nên chỉ cần so tích khối lượng × cánh tay đòn. Dòng chữ trên cùng của hình báo "CÂN BẰNG" khi đúng.', ['w1', 'w2', 'arm1', 'arm2', 'state'], (c) => V(`${nf(c.p.m1 * c.p.d1)} và ${nf(c.p.m2 * c.p.d2)}`, 'kg·m')),
  },
  marks: {
    w1: (c) => {
      const L = lever(c);
      return c.p.m1 > 0 ? hAll(hRect(...hangBox(L.l, c.p.m1)), hTag(L.l[0], L.l[1] + 12, `${nf(c.p.m1)} kg`)) : hAll(hRing(L.l[0], L.l[1], 8));
    },
    w2: (c) => {
      const L = lever(c);
      return c.p.m2 > 0 ? hAll(hRect(...hangBox(L.rr, c.p.m2)), hTag(L.rr[0], L.rr[1] + 12, `${nf(c.p.m2)} kg`)) : hAll(hRing(L.rr[0], L.rr[1], 8));
    },
    arm1: (c) => {
      const L = lever(c);
      return hAll(hRing(L.cx, L.cy, 9), hSpan(L.cx, L.cy - 16, L.l[0], L.l[1] - 16, `d₁ = ${nf(c.p.d1)} m`));
    },
    arm2: (c) => {
      const L = lever(c);
      return hAll(hRing(L.cx, L.cy, 9), hSpan(L.cx, L.cy - 16, L.rr[0], L.rr[1] - 16, `d₂ = ${nf(c.p.d2)} m`));
    },
    state: (c) => litAll(textsOf(c, /CÂN BẰNG|quay/)),
  },
};

// ================================================================== Định luật II Newton: xe và máy Atwood
const cartPos = (c: FCtx) => {
  const a = cartAccel(c.p.F, c.p.m, c.p.mu);
  const x = 0.5 * a * c.t * c.t;
  const xmax = Math.max(0.5 * a * 16, 0.1);
  return 70 + 330 * Math.min(1, x / xmax);
};
const atw = (c: FCtx) => {
  const {a} = atwood(c.p.m, c.p.m2);
  return Math.max(-70, Math.min(70, 0.5 * a * c.t * c.t * 12));
};
LY1_THEORIES.PHYS_NEWTON_LAWS = {
  lines: [
    {title: 'Định luật II Newton', tex: `${t('a', 'a')} = \\dfrac{${t('Fnet', 'F_{hl}')}}{${t('m', 'm')}}`},
    {title: 'Xe trên mặt phẳng ngang có ma sát', tex: `${t('Fnet', 'F_{hl}')} = ${t('F', 'F')} - ${t('Fms', `${t('mu', '\\mu')}\\,${t('m', 'm')}\\,g`)}`, when: (c) => c.s.mode === 'cart'},
    {title: 'Máy Atwood', tex: `${t('a', 'a')} = \\dfrac{${t('dm', 'm_1 - m_2')}}{${t('sm', 'm_1 + m_2')}}\\,g\\qquad ${t('Tt', 'T')} = \\dfrac{2m_1m_2}{m_1+m_2}\\,g`, when: (c) => c.s.mode === 'atwood'},
  ],
  terms: {
    a: ft('Gia tốc a', 'Mức thay đổi vận tốc mỗi giây. Cùng hợp lực, vật càng nặng càng khó đổi vận tốc. Cùng khối lượng, hợp lực càng lớn gia tốc càng lớn và cùng hướng với hợp lực.', ['body'], (c) => V(c.s.mode === 'cart' ? cartAccel(c.p.F, c.p.m, c.p.mu) : atwood(c.p.m, c.p.m2).a, 'm/s²')),
    Fnet: ft('Hợp lực F_hl', 'Tổng các lực theo phương chuyển động. Ở xe: lực kéo trừ ma sát; nếu lực kéo chưa vượt ma sát nghỉ cực đại thì xe đứng yên (hợp lực bằng 0).', ['Fkeo', 'Fma'], (c) => V(c.s.mode === 'cart' ? Math.max(0, c.p.F - frictionForce(c.p.F, c.p.m, c.p.mu)) : (c.p.m - c.p.m2) * G, 'N')),
    m: ft('Khối lượng m', 'Số đo "độ ì" của vật: khối lượng càng lớn thì cùng một lực càng ít làm đổi vận tốc.', ['body'], (c) => V(c.p.m, 'kg')),
    F: ft('Lực kéo F', 'Lực kéo xe theo phương ngang (mũi tên xanh lá).', ['Fkeo'], (c) => V(c.p.F, 'N')),
    Fms: ft('Lực ma sát trượt cực đại μmg', 'Lực cản của mặt bàn: μ·N với N = mg trên mặt phẳng ngang. Chỉ khi F lớn hơn giá trị này xe mới chuyển động; trong lúc trượt, ma sát bằng đúng μmg.', ['Fma'], (c) => V(c.p.mu * c.p.m * G, 'N')),
    mu: ft('Hệ số ma sát μ', 'Số không có đơn vị cho biết mặt tiếp xúc "nhám" cỡ nào: μ càng lớn lực ma sát càng mạnh.', ['Fma'], (c) => V(c.p.mu)),
    dm: ft('m₁ − m₂: chênh lệch khối lượng', 'Hệ chỉ chuyển động vì hai khối nặng nhẹ khác nhau: vật nặng hơn đi xuống, kéo vật nhẹ hơn đi lên. Bằng nhau thì a = 0.', ['w1', 'w2'], (c) => V(c.p.m - c.p.m2, 'kg')),
    sm: ft('m₁ + m₂: tổng khối lượng', 'Cả hai khối cùng chuyển động nên cả hai cùng "ì": hợp lực (m₁ − m₂)g phải làm gia tốc cho tổng khối lượng m₁ + m₂.', ['w1', 'w2'], (c) => V(c.p.m + c.p.m2, 'kg')),
    Tt: ft('Lực căng dây T', 'Lực dây kéo mỗi vật. Nó nằm giữa hai trọng lượng: lớn hơn trọng lượng của vật nhẹ (kéo nó lên) và nhỏ hơn trọng lượng của vật nặng (không đỡ nổi nó).', ['rope'], (c) => V(atwood(c.p.m, c.p.m2).T, 'N')),
  },
  marks: {
    body: (c) => {
      if (c.s.mode === 'cart') {
        const px = cartPos(c);
        return hAll(hRect(px, 166, 90, 34), hTag(px + 45, 154, `a = ${nf(cartAccel(c.p.F, c.p.m, c.p.mu))} m/s²`));
      }
      const dy = atw(c);
      return hAll(hRect(258 - (26 + c.p.m * 1.2) / 2, 148 + dy, 26 + c.p.m * 1.2, 16 + c.p.m * 1.8), hRect(302 - (26 + c.p.m2 * 1.2) / 2, 148 - dy, 26 + c.p.m2 * 1.2, 16 + c.p.m2 * 1.8));
    },
    Fkeo: (c) => litAll(arrowsOf(c, C.green)),
    Fma: (c) => litAll(arrowsOf(c, C.red)),
    w1: (c) => {
      const dy = atw(c);
      return hRect(258 - (26 + c.p.m * 1.2) / 2, 148 + dy, 26 + c.p.m * 1.2, 16 + c.p.m * 1.8);
    },
    w2: (c) => {
      const dy = atw(c);
      return hRect(302 - (26 + c.p.m2 * 1.2) / 2, 148 - dy, 26 + c.p.m2 * 1.2, 16 + c.p.m2 * 1.8);
    },
    rope: (c) => litAll(linesOf(c, '#7A5C3A').filter((l) => l.x1 === 258 || l.x1 === 302)),
  },
};

// ================================================================== Lò xo và định luật Hooke
const spr = (c: FCtx) => {
  const keq = springEq(c.s.mode, c.p.k1, c.p.k2);
  const top = 36;
  let bottom = top + 70 + Math.min(170, ((c.p.m * G) / keq) * 160);
  let rest = top + 70;
  let mid = 0;
  if (c.s.mode === 'series') {
    const e1 = ((c.p.m * G) / c.p.k1) * 160;
    const e2 = ((c.p.m * G) / c.p.k2) * 160;
    mid = top + 50 + Math.min(120, e1);
    bottom = mid + 50 + Math.min(120, e2);
    rest = top + 100;
  }
  return {keq, top, bottom, rest, mid, ext: (c.p.m * G) / keq};
};
LY1_THEORIES.PHYS_SPRING_HOOKE = {
  lines: [
    {title: 'Định luật Hooke', tex: `${t('Fdh', 'F_{dh}')} = ${t('k', 'k')}\\,${t('dl', '\\Delta l')}`},
    {title: 'Vật treo đứng yên', tex: `${t('Fdh', 'F_{dh}')} = ${t('P', `${t('m', 'm')}\\,g`)} \\;\\Rightarrow\\; ${t('dl', '\\Delta l')} = \\dfrac{${t('P', 'mg')}}{${t('k', 'k')}}`},
    {title: 'Ghép nối tiếp', tex: `\\dfrac{1}{${t('k', 'k')}} = \\dfrac{1}{${t('k1', 'k_1')}} + \\dfrac{1}{${t('k2', 'k_2')}}`, when: (c) => c.s.mode === 'series'},
    {title: 'Ghép song song', tex: `${t('k', 'k')} = ${t('k1', 'k_1')} + ${t('k2', 'k_2')}`, when: (c) => c.s.mode === 'parallel'},
    {title: 'Thế năng đàn hồi', tex: `${t('Wt', `${t('half', '\\tfrac12')}\\,${t('k', 'k')}\\,${t('dl', '\\Delta l')}^{2}`)}`},
  ],
  terms: {
    Fdh: ft('Lực đàn hồi F_dh', 'Lực lò xo tác dụng lên vật khi bị biến dạng, ngược hướng với biến dạng và tỉ lệ thuận với độ biến dạng (trong giới hạn đàn hồi). Khi vật đứng yên, nó cân bằng với trọng lượng.', ['P']),
    k: ft('Độ cứng k', 'Cho biết lò xo "cứng" cỡ nào: cần bao nhiêu newton để làm lò xo biến dạng 1 m. Đơn vị N/m. Khi ghép hai lò xo, k tương đương là giá trị nhận được từ công thức ghép.', ['spring'], (c) => V(spr(c).keq, 'N/m')),
    dl: ft('Độ giãn Δl', 'Độ dài lò xo dãn thêm so với lúc chưa treo vật (vạch "chưa treo" ở bên phải hình).', ['dl'], (c) => V(spr(c).ext, 'm', `\\dfrac{${nfT(c.p.m)}\\cdot 9{,}8}{${nfT(spr(c).keq)}}`)),
    P: ft('Trọng lượng P = mg', 'Lực hút của Trái Đất lên quả cân, hướng xuống (mũi tên đỏ). Lò xo giãn tới khi lực đàn hồi vừa bằng P.', ['P'], (c) => V(c.p.m * G, 'N')),
    m: ft('Khối lượng treo m', 'Khối lượng quả cân; càng nặng thì lò xo giãn càng nhiều.', ['mass'], (c) => V(c.p.m, 'kg')),
    k1: ft('Độ cứng k₁', 'Lò xo thứ nhất (trong hình hai lò xo: lò xo trên hoặc bên trái).', ['spring'], (c) => V(c.p.k1, 'N/m')),
    k2: ft('Độ cứng k₂', 'Lò xo thứ hai (lò xo dưới hoặc bên phải). Ghép nối tiếp thì k tương đương nhỏ hơn cả hai (hệ mềm đi); ghép song song thì lớn hơn cả hai (hệ cứng lên).', ['spring'], (c) => V(c.p.k2, 'N/m')),
    Wt: ft('Thế năng đàn hồi', 'Năng lượng dự trữ trong lò xo khi bị giãn: bằng diện tích tam giác dưới đồ thị F–Δl, ½·k·Δl². Gấp đôi độ giãn thì năng lượng gấp bốn.', ['dl'], (c) => V(0.5 * spr(c).keq * spr(c).ext ** 2, 'J')),
    half: ft('Hệ số ½', 'Lực đàn hồi tăng đều từ 0 đến kΔl khi lò xo giãn dần, nên lực trung bình chỉ bằng một nửa giá trị cuối. Đây là hệ số số học, không có vật riêng trên hình.', []),
  },
  marks: {
    P: (c) => litAll(arrowsOf(c, C.red)),
    mass: (c) => {
      const q = spr(c);
      const mw = 30 + c.p.m * 5;
      const mh = 20 + c.p.m * 5;
      return hRect(280 - mw / 2, q.bottom - 2, mw, mh);
    },
    dl: (c) => hAll(litAll(linesOf(c, C.orange)), lit(textsOf(c, 'Δl')[0]), litAll(linesOf(c, C.grey).filter((l) => l.dash === '3 3'))),
    spring: (c) => {
      const q = spr(c);
      if (c.s.mode === 'parallel') return hAll(hRect(224, q.top, 32, q.bottom - q.top), hRect(304, q.top, 32, q.bottom - q.top));
      if (c.s.mode === 'series') return hAll(hRect(264, q.top, 32, q.mid - q.top), hRect(264, q.mid, 32, q.bottom - q.mid));
      return hRect(264, q.top, 32, q.bottom - q.top);
    },
  },
};
void BRASS;
