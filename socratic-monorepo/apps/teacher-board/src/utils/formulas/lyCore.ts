import {computeProjectile} from '../physics';
import {ft, t, nfT, V} from './dsl';
import {cArc, cArrow, cGuide, cLine, cPath, cRing, cSpan, cTag} from './canvasHl';
import type {CanvasMark, FCtx, Theory} from './types';

/** Công thức các mô hình lõi vẽ bằng canvas (PhysicsSandboxEngine…). Engine công bố số đo hình học qua `L`. */
export const LY_CORE_THEORIES: Record<string, Theory<CanvasMark[]>> = {};

const rad = (d: number) => (d * Math.PI) / 180;

// ------------------------------------------------------------------ Ném xiên
// L: sx, gy (gốc ném), k (px/m), a (độ), v0, g, vx, vy0, tApex, tFl, hMax, lMax, tl (thời gian bay đã qua), bx, by (quả bóng), bvy, kv (px trên m/s của vectơ vận tốc), k0 (của v0)
const pj = (c: FCtx) => {
  const v0 = c.p.v0 ?? 22;
  const a = c.p.alpha ?? 45;
  const g = c.p.g ?? 9.8;
  const m = computeProjectile(v0, a, g);
  const tt = Math.min(Math.max(0, c.t), m.tFlight);
  return {...m, v0, a, g, tt, vyNow: v0 * Math.sin(rad(a)) - g * tt, v0y: v0 * Math.sin(rad(a)), v0x: v0 * Math.cos(rad(a))};
};
const v0Tip = (L: Record<string, number>): [number, number] => [L.sx + L.k0 * L.v0 * Math.cos(rad(L.a)), L.gy - L.k0 * L.v0 * Math.sin(rad(L.a))];
const alphaArc: CanvasMark = (g, L) => {
  cArc(g, L.sx, L.gy, 34, 0, L.a);
  cGuide(g, L.sx, L.gy, L.sx + 70, L.gy);
  cTag(g, L.sx + 46, L.gy - 8 - 14 * Math.sin(rad(L.a / 2)), 'α');
};
const v0Vec: CanvasMark = (g, L) => {
  const [tx, ty] = v0Tip(L);
  cArrow(g, L.sx, L.gy, tx, ty);
  cTag(g, (L.sx + tx) / 2 - 16, (L.gy + ty) / 2 - 10, 'v₀');
};
const v0yProj: CanvasMark = (g, L) => {
  const [tx, ty] = v0Tip(L);
  cGuide(g, tx, ty, tx, L.gy);
  cArrow(g, L.sx - 6, L.gy, L.sx - 6, ty);
  cTag(g, L.sx - 28, (L.gy + ty) / 2, 'v₀y', 'right');
};
const v0xProj: CanvasMark = (g, L) => {
  const [tx, ty] = v0Tip(L);
  cGuide(g, tx, ty, L.sx, ty);
  cArrow(g, L.sx, L.gy + 8, tx, L.gy + 8);
  cTag(g, (L.sx + tx) / 2, L.gy + 28, 'v₀x');
};
const traj = (L: Record<string, number>, to: number): [number, number][] => {
  const pts: [number, number][] = [];
  const n = 50;
  for (let i = 0; i <= n; i++) {
    const tm = (to * i) / n;
    pts.push([L.sx + L.vx * tm * L.k, L.gy - (L.v0 * Math.sin(rad(L.a)) * tm - 0.5 * L.g * tm * tm) * L.k]);
  }
  return pts;
};

const projectile: Theory<CanvasMark[]> = {
  intro: 'Bóng chuyển động đồng thời theo hai phương: ngang (đều) và thẳng đứng (biến đổi đều vì trọng lực). Chạm vào từng đại lượng để thấy nó trên quỹ đạo.',
  lines: [
    {title: 'Vận tốc theo phương thẳng đứng sau thời gian t', tex: `${t('vy', 'v_y')} = ${t('vsin', `${t('v0', 'v_0')}\\,${t('sin', '\\sin\\alpha')}`)} - ${t('gt', `${t('g', 'g')}\\,${t('t', 't')}`)}`},
    {title: 'Vận tốc theo phương ngang', tex: `${t('vx', 'v_x')} = ${t('vcos', `${t('v0', 'v_0')}\\,${t('cos', '\\cos\\alpha')}`)}`},
    {title: 'Tọa độ của bóng', tex: `${t('x', 'x')} = ${t('vcos', `${t('v0', 'v_0')}\\cos\\alpha`)}\\,t\\qquad ${t('y', 'y')} = ${t('vsin', `${t('v0', 'v_0')}\\sin\\alpha`)}\\,t - ${t('half', '\\tfrac12')}\\,g\\,t^{2}`},
    {title: 'Thời gian bay, độ cao cực đại, tầm xa', tex: `${t('tfl', 't_{bay}')} = \\dfrac{2v_0\\sin\\alpha}{g}\\qquad ${t('H', 'H')} = \\dfrac{v_0^2\\sin^2\\alpha}{2g}\\qquad ${t('Lr', 'L')} = \\dfrac{v_0^2\\sin 2\\alpha}{g}`},
  ],
  terms: {
    vy: ft('Vận tốc thẳng đứng của bóng lúc t', 'Thành phần vận tốc hướng lên (dương) hoặc xuống (âm) của bóng ở thời điểm t. Nó giảm đều theo thời gian vì trọng lực kéo xuống: lên tới đỉnh thì bằng 0, rồi âm khi bóng rơi xuống.', ['vy-now'], (c) => {
      const q = pj(c);
      return V(q.vyNow, 'm/s', `${nfT(q.v0)}\\sin ${nfT(q.a)}^\\circ - ${nfT(q.g)}\\cdot ${nfT(q.tt, 3)}`);
    }),
    vsin: ft('v₀·sinα: thành phần thẳng đứng của v₀', 'Vận tốc ném v₀ hợp với mặt đất góc α. Chiếu v₀ lên trục thẳng đứng: cạnh đối của góc α trong tam giác vuông tạo bởi v₀, nên bằng v₀·sinα. Đây là vận tốc thẳng đứng LÚC BẮT ĐẦU ném (t = 0).', ['v0', 'alpha', 'v0y'], (c) => {
      const q = pj(c);
      return V(q.v0y, 'm/s', `${nfT(q.v0)}\\cdot\\sin ${nfT(q.a)}^\\circ`);
    }),
    v0: ft('Vận tốc ban đầu v₀', 'Độ lớn vận tốc lúc bóng rời tay; hướng của nó là hướng ném, hợp với phương ngang góc α.', ['v0'], (c) => V(pj(c).v0, 'm/s')),
    sin: ft('sinα, hệ số chiếu lên phương thẳng đứng', 'Trong tam giác vuông có cạnh huyền v₀, góc α ở gốc ném: cạnh đối chia cạnh huyền bằng sinα, nên phần thẳng đứng của v₀ bằng v₀·sinα. Ném thẳng đứng (α = 90°) thì sinα = 1, ném ngang (α = 0°) thì sinα = 0.', ['alpha', 'v0y'], (c) => V(Math.sin(rad(pj(c).a)), undefined, `\\sin ${nfT(pj(c).a)}^\\circ`)),
    gt: ft('g·t: độ giảm vận tốc do trọng lực', 'Gia tốc trọng trường g làm vận tốc thẳng đứng giảm g mỗi giây. Sau thời gian t, vận tốc đã giảm g·t so với lúc đầu; vì vậy vy = v₀sinα − g·t.', ['g', 'dv'], (c) => {
      const q = pj(c);
      return V(q.g * q.tt, 'm/s', `${nfT(q.g)}\\cdot ${nfT(q.tt, 3)}`);
    }),
    g: ft('Gia tốc trọng trường g', 'Gia tốc do trọng lực gây ra, hướng thẳng đứng xuống. Trên Trái Đất g ≈ 9,8 m/s²; chọn hành tinh khác ở thanh Trọng lực để thấy quỹ đạo đổi.', ['g'], (c) => V(pj(c).g, 'm/s²')),
    t: ft('Thời gian t kể từ lúc ném', 'Thời gian đã trôi qua từ khi bóng rời tay (đang chạy theo mô phỏng). Quỹ đạo vàng là đoạn đường bóng đã đi trong thời gian đó.', ['t-path'], (c) => V(pj(c).tt, 's')),
    vx: ft('Vận tốc theo phương ngang', 'Theo phương ngang không có lực nào tác dụng (bỏ qua sức cản không khí) nên vận tốc ngang không đổi suốt chuyển động, bằng v₀cosα.', ['vx-now'], (c) => V(pj(c).vx, 'm/s')),
    vcos: ft('v₀·cosα: thành phần nằm ngang của v₀', 'Chiếu v₀ lên phương ngang: cạnh kề của góc α trong tam giác vuông của v₀, nên bằng v₀·cosα. Thành phần này giữ nguyên trong cả chuyển động.', ['v0', 'alpha', 'v0x'], (c) => {
      const q = pj(c);
      return V(q.v0x, 'm/s', `${nfT(q.v0)}\\cdot\\cos ${nfT(q.a)}^\\circ`);
    }),
    cos: ft('cosα, hệ số chiếu lên phương ngang', 'Cạnh kề chia cạnh huyền của tam giác vuông: phần ngang của v₀ bằng v₀·cosα. Ném thẳng đứng thì cosα = 0 nên bóng không đi ngang.', ['alpha', 'v0x'], (c) => V(Math.cos(rad(pj(c).a)), undefined, `\\cos ${nfT(pj(c).a)}^\\circ`)),
    x: ft('Hoành độ x của bóng', 'Khoảng cách theo phương ngang từ chỗ ném: chuyển động đều với vận tốc v₀cosα nên x = v₀cosα·t.', ['x-pos'], (c) => {
      const q = pj(c);
      return V(q.v0x * q.tt, 'm');
    }),
    y: ft('Độ cao y của bóng', 'Độ cao so với chỗ ném: chuyển động biến đổi đều theo phương thẳng đứng, y = v₀sinα·t − ½gt² (số hạng thứ nhất là đi lên với vận tốc ban đầu, số hạng thứ hai là phần tụt xuống do trọng lực).', ['y-pos'], (c) => {
      const q = pj(c);
      return V(Math.max(0, q.v0y * q.tt - 0.5 * q.g * q.tt * q.tt), 'm');
    }),
    half: ft('Hệ số ½ trong ½gt²', 'Quãng đường rơi tự do từ nghỉ là ½gt²: do vận tốc tăng đều từ 0 đến gt nên vận tốc trung bình chỉ bằng một nửa giá trị cuối (½·gt). Đây là hệ số số học, không có vật riêng trên hình.', [], undefined),
    tfl: ft('Thời gian bay', 'Từ lúc ném đến lúc chạm đất (y = 0): t = 2v₀sinα/g. Bóng lên tới đỉnh sau nửa thời gian đó, rồi rơi xuống trong nửa còn lại.', ['path-all'], (c) => V(pj(c).tFlight, 's')),
    H: ft('Độ cao cực đại', 'Tại đỉnh vận tốc thẳng đứng bằng 0 (t = v₀sinα/g); thay vào y được H = v₀²sin²α/(2g).', ['apex'], (c) => V(pj(c).hMax, 'm')),
    Lr: ft('Tầm xa', 'Khoảng cách ngang từ chỗ ném đến chỗ chạm đất: L = vx·t_bay = v₀²sin2α/g. Với v₀ cho trước, tầm xa lớn nhất khi α = 45°.', ['range'], (c) => V(pj(c).lMax, 'm')),
  },
  marks: {
    v0: (c) => [v0Vec],
    alpha: (c) => [alphaArc],
    v0y: (c) => [v0yProj],
    v0x: (c) => [v0xProj],
    g: (c) => [
      (g, L) => {
        cArrow(g, L.bx + 22, L.by - 6, L.bx + 22, L.by + 6 + Math.min(70, L.g * 4));
        cTag(g, L.bx + 28, L.by + 10 + Math.min(70, L.g * 4) / 2, `g = ${nfT(L.g)}`, 'left');
      },
    ],
    dv: (c) => [
      // thanh vận tốc đứng bên trái bóng: vy ban đầu (xám đứt), phần giảm g·t (vàng), vy hiện tại (mũi tên vàng)
      (g, L) => {
        const x = L.bx - 26;
        const yTop = L.by - L.vy0 * L.kv;
        cGuide(g, x, L.by, x, yTop);
        cLine(g, x - 6, yTop, x + 6, yTop, {w: 3});
        const yNow = L.by - L.bvy * L.kv;
        cArrow(g, x, yTop, x, yNow);
        cTag(g, x - 8, (yTop + yNow) / 2, `g·t = ${nfT(L.g * L.tl, 3)}`, 'right');
      },
    ],
    'vy-now': (c) => [
      (g, L) => {
        cArrow(g, L.bx, L.by, L.bx, L.by - L.bvy * L.kv);
        cTag(g, L.bx + 8, L.by - (L.bvy * L.kv) / 2, `vy = ${nfT(L.bvy, 3)}`, 'left');
      },
    ],
    'vx-now': (c) => [
      (g, L) => {
        cArrow(g, L.bx, L.by, L.bx + L.vx * L.kv, L.by);
        cTag(g, L.bx + (L.vx * L.kv) / 2, L.by + 22, `vx = ${nfT(L.vx, 3)}`);
      },
    ],
    't-path': (c) => [
      (g, L) => {
        cPath(g, traj(L, L.tl));
        cTag(g, L.bx, L.by - 18, `t = ${nfT(L.tl, 3)} s`);
      },
    ],
    'x-pos': (c) => [
      (g, L) => {
        cSpan(g, L.sx, L.gy + 12, L.bx, L.gy + 12, `x = ${nfT(L.vx * L.tl, 3)} m`);
        cGuide(g, L.bx, L.by, L.bx, L.gy + 12);
      },
    ],
    'y-pos': (c) => [
      (g, L) => {
        cGuide(g, L.sx, L.by, L.bx, L.by);
        cSpan(g, L.bx + 14, L.gy, L.bx + 14, L.by, `y = ${nfT(Math.max(0, (L.gy - L.by) / L.k), 3)} m`);
      },
    ],
    'path-all': (c) => [
      (g, L) => {
        cPath(g, traj(L, L.tFl));
        cTag(g, L.sx + (L.vx * L.tFl * L.k) / 2, L.gy - (L.hMax * L.k) / 2, `t bay = ${nfT(L.tFl, 3)} s`);
      },
    ],
    apex: (c) => [
      (g, L) => {
        const ax = L.sx + L.vx * L.tApex * L.k;
        const ay = L.gy - L.hMax * L.k;
        cRing(g, ax, ay, 8);
        cSpan(g, ax + 16, L.gy, ax + 16, ay, `H = ${nfT(L.hMax, 3)} m`);
      },
    ],
    range: (c) => [
      (g, L) => {
        const ex = L.sx + L.lMax * L.k;
        cSpan(g, L.sx, L.gy + 14, ex, L.gy + 14, `L = ${nfT(L.lMax, 3)} m`);
        cRing(g, ex, L.gy, 6);
      },
    ],
  },
};
LY_CORE_THEORIES.PHYS_PROJECTILE = projectile;
