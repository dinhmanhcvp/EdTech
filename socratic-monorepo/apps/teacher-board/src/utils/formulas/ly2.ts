import type {Shape} from '../presets/types';
import {C, rad} from '../presets/sceneKit';
import {G, collide, slideAccel} from '../presets/lyScene1';
import {collisionRun} from '../presets/physKit';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, hAll, hArc, hDisc, hGuide, hPoly, hRect, hRing, hSpan, hTag, litAll, textsOf} from './hl';

/** Công thức Vật lí 2: áp suất chất lỏng, công–năng lượng, va chạm. */
export const LY2_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Áp suất chất lỏng và lực đẩy Archimedes
const fl = (c: FCtx) => {
  const floats = c.p.rhoO < c.p.rho;
  const sub = floats ? c.p.rhoO / c.p.rho : 1;
  const top = floats ? 90 - 70 * (1 - sub) : 280 - 70;
  return {floats, sub, top, py: 90 + (c.p.h / 10) * 188};
};
LY2_THEORIES.PHYS_FLUID_PRESSURE = {
  intro: 'Bể chất lỏng bên trái, khối lập phương thả vào, cột đo áp suất bên phải. Chạm vào từng đại lượng để thấy nó trên hình.',
  lines: [
    {title: 'Áp suất tại độ sâu h', tex: `${t('p', 'p')} = ${t('p0', 'p_0')} + ${t('rgh', `${t('rho', '\\rho')}\\,${t('g', 'g')}\\,${t('h', 'h')}`)}`},
    {title: 'Lực đẩy Archimedes', tex: `${t('Fa', 'F_A')} = ${t('rho', '\\rho')}\\,${t('g', 'g')}\\,${t('Vc', 'V_{chìm}')}`},
    {title: 'Trọng lượng và điều kiện nổi', tex: `${t('P', 'P')} = ${t('rhoO', '\\rho_{v}')}\\,g\\,V \\qquad ${t('Fa', 'F_A')} = ${t('P', 'P')} \\;\\Rightarrow\\; \\dfrac{${t('Vc', 'V_{chìm}')}}{V} = \\dfrac{${t('rhoO', '\\rho_{v}')}}{${t('rho', '\\rho')}}`},
  ],
  terms: {
    p: ft('Áp suất p tại điểm xét', 'Áp suất toàn phần tại điểm ở độ sâu h: gồm áp suất khí quyển tác dụng lên mặt thoáng cộng áp suất do cột chất lỏng phía trên. Đơn vị pascal (Pa): 1 Pa = 1 N/m².', ['dot', 'bar'], (c) => V((101325 + c.p.rho * G * c.p.h) / 1000, 'kPa')),
    p0: ft('Áp suất khí quyển p₀', 'Áp suất của không khí lên mặt thoáng chất lỏng, khoảng 101 325 Pa ở mặt biển. Nó cộng vào áp suất tại mọi độ sâu như nhau.', ['surface'], (c) => V(101.325, 'kPa')),
    rgh: ft('ρgh: áp suất do cột chất lỏng', 'Trọng lượng của cột chất lỏng cao h trên mỗi mét vuông. Tăng tuyến tính theo độ sâu và theo khối lượng riêng; thanh đỏ bên phải dài theo giá trị này.', ['dot', 'bar'], (c) => V((c.p.rho * G * c.p.h) / 1000, 'kPa')),
    rho: ft('Khối lượng riêng ρ của chất lỏng', 'Khối lượng của một mét khối chất lỏng: dầu ≈ 800, nước 1000, thủy ngân 13 600 kg/m³. Màu của bể đổi theo ρ.', ['liquid'], (c) => V(c.p.rho, 'kg/m³')),
    g: ft('Gia tốc trọng trường g', 'g ≈ 9,8 m/s²: hệ số đổi khối lượng thành trọng lượng; áp suất chất lỏng do chính trọng lượng của cột chất lỏng gây ra.', [], (c) => V(G, 'm/s²')),
    h: ft('Độ sâu h', 'Khoảng cách THẲNG ĐỨNG từ mặt thoáng tới điểm xét (chấm đỏ), không phải khoảng cách dọc theo thành bể.', ['depth'], (c) => V(c.p.h, 'm')),
    Fa: ft('Lực đẩy Archimedes F_A', 'Lực của chất lỏng đẩy vật hướng lên, bằng trọng lượng phần chất lỏng bị vật chiếm chỗ. Mũi tên xanh lá; vẽ cùng tỉ lệ với P. Số trong ô là cho khối 1 lít.', ['arrowFa', 'sub'], (c) => V(c.p.rho * G * 0.001 * fl(c).sub, 'N', 'khối 1 L')),
    Vc: ft('Thể tích phần chìm V_chìm', 'Thể tích chất lỏng bị vật chiếm chỗ. Vật chìm hẳn thì bằng cả thể tích V; vật nổi thì chỉ phần nằm dưới mặt thoáng (vùng vàng).', ['sub'], (c) => V(fl(c).sub * 100, '% thể tích')),
    P: ft('Trọng lượng P của vật', 'Lực hút của Trái Đất lên khối, hướng xuống (mũi tên đỏ). Nổi cân bằng thì P = F_A; chìm thì P lớn hơn F_A.', ['arrowP'], (c) => V(c.p.rhoO * G * 0.001, 'N', 'khối 1 L')),
    rhoO: ft('Khối lượng riêng ρ_v của vật', 'Khối lượng riêng trung bình của vật. So với ρ chất lỏng: nhỏ hơn thì nổi, lớn hơn thì chìm, bằng nhau thì lơ lửng.', ['cube'], (c) => V(c.p.rhoO, 'kg/m³')),
  },
  marks: {
    surface: () => hAll(hGuide(62, 90, 358, 90), hTag(210, 82, 'mặt thoáng: p₀')),
    liquid: () => hRect(62, 90, 296, 188, {fill: true}),
    depth: (c) => hAll(hGuide(300, 90, 300, fl(c).py), hSpan(284, 90, 284, fl(c).py, `h = ${nf(c.p.h)} m`)),
    dot: (c) => hAll(hRing(300, fl(c).py, 10), hGuide(300, 90, 300, fl(c).py), hTag(300, fl(c).py - 16, `p = ${nf((101325 + c.p.rho * G * c.p.h) / 1000)} kPa`)),
    bar: () => hRect(450, 130, 40, 150),
    cube: (c) => hRect(120, fl(c).top, 70, 70),
    sub: (c) => {
      const y = Math.max(fl(c).top, 90);
      return hRect(120, y, 70, fl(c).top + 70 - y, {fill: true});
    },
    arrowFa: (c) => litAll(arrowsOf(c, C.green)),
    arrowP: (c) => litAll(arrowsOf(c, C.red).filter((a) => a.x1 > 100 && a.x1 < 200)),
  },
};

// ================================================================== Công, năng lượng, trượt xuống dốc
const we = (c: FCtx) => {
  const {h, al, mu, m} = c.p;
  const a = slideAccel(al, mu);
  const L = h / Math.sin(rad(al));
  const sdist = Math.min(L, 0.5 * a * c.t * c.t);
  const k = Math.min(36, 230 / Math.max(L * Math.cos(rad(al)), h));
  const shown = Math.min(sdist, L - 13 / k);
  const X0 = 60;
  const Y0 = 260;
  const topY = Y0 - h * k;
  const bx = X0 + L * Math.cos(rad(al)) * k;
  const px = X0 + shown * Math.cos(rad(al)) * k;
  const py = topY + shown * Math.sin(rad(al)) * k;
  const E = m * G * h;
  const v = a * Math.min(c.t, Math.sqrt((2 * L) / Math.max(a, 1e-9)));
  const Ek = a > 0 ? 0.5 * m * v * v : 0;
  const Q = mu * m * G * Math.cos(rad(al)) * sdist;
  const Ep = m * G * (h - sdist * Math.sin(rad(al)));
  return {a, L, sdist, k, X0, Y0, topY, bx, px, py, E, v, Ek, Q, Ep, sc: 150 / E, hNow: h - sdist * Math.sin(rad(al))};
};
const bar = (c: FCtx, val: number, i: number) => {
  const w = we(c);
  const hh = Math.max(0.6, val * w.sc);
  return hRect(350 + i * 56, 260 - hh, 36, hh, {fill: true});
};
LY2_THEORIES.PHYS_WORK_ENERGY = {
  intro: 'Khối trượt xuống dốc; ba cột bên phải là thế năng, động năng và nhiệt do ma sát. Kéo thanh thời gian để xem năng lượng chuyển hóa.',
  lines: [
    {title: 'Bảo toàn năng lượng', tex: `${t('E0', `${t('m', 'm')}\\,${t('g', 'g')}\\,${t('h', 'h')}`)} = ${t('Wt', 'W_t')} + ${t('Wd', 'W_{\\text{đ}}')} + ${t('Q', 'Q')}`},
    {title: 'Thế năng, động năng, nhiệt', tex: `W_t = ${t('Wt', `${t('m', 'm')}\\,g\\,${t('hn', "h'")}`)}\\qquad W_{\\text{đ}} = ${t('Wd', `\\tfrac12\\,${t('m', 'm')}\\,${t('v', 'v')}^{2}`)}\\qquad Q = ${t('Q', `${t('Fms', `${t('mu', '\\mu')}\\,${t('m', 'm')}\\,g\\cos ${t('al', '\\alpha')}`)}\\,${t('s', 's')}`)}`},
    {title: 'Gia tốc trên dốc', tex: `${t('a', 'a')} = g\\,(\\sin ${t('al', '\\alpha')} - ${t('mu', '\\mu')}\\cos ${t('al', '\\alpha')})`},
  ],
  terms: {
    E0: ft('Cơ năng ban đầu mgh', 'Năng lượng của khối khi còn đứng yên ở đỉnh dốc: toàn bộ là thế năng. Đường nét đứt "E₀" ngang các cột thể hiện giá trị này; tổng ba cột luôn bằng nó.', ['e0line', 'start'], (c) => V(we(c).E, 'J')),
    m: ft('Khối lượng m', 'Khối lượng của khối trượt; m xuất hiện trong cả ba dạng năng lượng nên không ảnh hưởng đến gia tốc (a không phụ thuộc m).', ['block'], (c) => V(c.p.m, 'kg')),
    g: ft('Gia tốc trọng trường g', 'g ≈ 9,8 m/s². Thế năng bằng mgh chính là công của trọng lực khi vật hạ xuống độ cao h.', [], (c) => V(G, 'm/s²')),
    h: ft('Độ cao ban đầu h', 'Độ cao của đỉnh dốc so với mặt bàn (thước bên trái). Độ cao càng lớn thì cơ năng ban đầu càng lớn.', ['hspan'], (c) => V(c.p.h, 'm')),
    hn: ft("Độ cao hiện tại h'", 'Độ cao của khối so với mặt bàn lúc đang xét: h trừ đi s·sinα (khối đi dọc dốc quãng đường s thì hạ xuống s·sinα).', ['block', 'barWt'], (c) => V(we(c).hNow, 'm')),
    Wt: ft('Thế năng trọng trường W_t', 'Năng lượng nhờ độ cao, W_t = mgh′. Giảm dần khi khối trượt xuống (cột xanh thấp dần).', ['barWt', 'block'], (c) => V(we(c).Ep, 'J')),
    Wd: ft('Động năng W_đ', 'Năng lượng nhờ chuyển động, ½mv². Tăng khi khối nhanh dần (cột đỏ cao lên); khối dừng thì bằng 0.', ['barWd', 'block'], (c) => V(we(c).Ek, 'J')),
    v: ft('Vận tốc v', 'Vận tốc của khối dọc mặt dốc, v = a·t cho tới khi tới chân dốc (khối bắt đầu từ nghỉ).', ['block'], (c) => V(we(c).v, 'm/s')),
    Q: ft('Nhiệt tỏa ra do ma sát Q', 'Phần cơ năng biến thành nhiệt vì ma sát, bằng công của lực ma sát: Q = F_ms·s. Không bao giờ âm; bằng 0 khi μ = 0 (cột cam).', ['barQ', 'path'], (c) => V(we(c).Q, 'J')),
    Fms: ft('Lực ma sát trượt F_ms', 'Độ lớn μ·N, với phản lực N = mg·cosα vuông góc với mặt dốc (không phải mg). Dốc càng thoải thì N càng gần mg.', ['block'], (c) => V(c.p.mu * c.p.m * G * Math.cos(rad(c.p.al)), 'N')),
    mu: ft('Hệ số ma sát μ', 'Số không đơn vị cho biết mặt dốc nhám cỡ nào. Nếu tanα ≤ μ thì ma sát nghỉ giữ khối đứng yên (a = 0).', ['block'], (c) => V(c.p.mu)),
    al: ft('Góc nghiêng α', 'Góc giữa mặt dốc và mặt phẳng ngang (cung cam ở chân dốc). Thành phần trọng lực dọc dốc là mg·sinα, vuông góc dốc là mg·cosα.', ['alpha'], (c) => V(c.p.al, '°')),
    s: ft('Quãng đường s đi được dọc dốc', 'Quãng đường khối đã trượt kể từ đỉnh dốc, s = ½at². Công của ma sát tỉ lệ thuận với quãng đường này.', ['path'], (c) => V(we(c).sdist, 'm')),
    a: ft('Gia tốc trượt a', 'Gia tốc dọc dốc: thành phần trọng lực kéo xuống (g·sinα) trừ phần ma sát cản (μg·cosα). Không đổi theo thời gian, nên chuyển động nhanh dần đều.', ['block'], (c) => V(we(c).a, 'm/s²')),
  },
  marks: {
    e0line: (c) => hAll(hGuide(340, 260 - we(c).E * we(c).sc, 512, 260 - we(c).E * we(c).sc), hTag(516, 260 - we(c).E * we(c).sc, 'E₀', {anchor: 'start'})),
    start: (c) => hAll(hRing(60, we(c).topY, 8), hSpan(46, we(c).topY, 46, 260, `h = ${nf(c.p.h)} m`)),
    hspan: (c) => hAll(hGuide(46, we(c).topY, 46, 260), hGuide(60, we(c).topY, 100, we(c).topY), hTag(40, (we(c).topY + 260) / 2, `h = ${nf(c.p.h)} m`, {anchor: 'end'})),
    block: (c) => {
      const w = we(c);
      return hAll(hDisc(w.px, w.py, 20), hTag(w.px, w.py - 28, `v = ${nf(w.v)} m/s`));
    },
    barWt: (c) => bar(c, we(c).Ep, 0),
    barWd: (c) => bar(c, we(c).Ek, 1),
    barQ: (c) => bar(c, we(c).Q, 2),
    alpha: (c) => {
      const w = we(c);
      return hAll(hArc(w.bx, w.Y0, 38, 180 - c.p.al, 180, {fill: true}), hTag(w.bx - 62, w.Y0 - 14, `α = ${nf(c.p.al)}°`));
    },
    path: (c) => {
      const w = we(c);
      return w.sdist > 0.02 ? hSpan(w.X0, w.topY, w.px, w.py, `s = ${nf(w.sdist)} m`, 22) : hRing(w.X0, w.topY, 8);
    },
  },
};

// ================================================================== Va chạm một chiều
const colw = (m: number) => 34 + m * 4;
const colh = (m: number) => 18 + m * 1.6;
const col = (c: FCtx) => {
  const [u1, u2] = collide(c.p.m1, c.p.v1, c.p.m2, c.p.v2, c.p.e);
  const run = collisionRun(c.p.v1, c.p.v2, u1, u2, c.t, colw(c.p.m1) / 40, 11 - colw(c.p.m2) / 40);
  const a = 40 + run.a * 40;
  const b = 40 + run.b * 40;
  return {u1, u2, run, a, b, ra: [a - colw(c.p.m1), 200 - colh(c.p.m1), colw(c.p.m1), colh(c.p.m1)] as const, rb: [b, 200 - colh(c.p.m2), colw(c.p.m2), colh(c.p.m2)] as const};
};
LY2_THEORIES.PHYS_COLLISION_1D = {
  intro: 'Hai xe trên đệm khí: xe 1 màu xanh, xe 2 màu cam. Công thức so sánh trước và sau va chạm; chạm vào đại lượng để thấy xe tương ứng.',
  lines: [
    {title: 'Động lượng của một vật', tex: `${t('p', 'p')} = ${t('m', 'm')}\\,${t('v', 'v')}`},
    {title: 'Bảo toàn động lượng của hệ kín', tex: `${t('pt', `${t('m1', 'm_1')}${t('v1', 'v_1')} + ${t('m2', 'm_2')}${t('v2', 'v_2')}`)} = ${t('ps', `${t('m1', 'm_1')}${t('u1', "v_1'")} + ${t('m2', 'm_2')}${t('u2', "v_2'")}`)}`},
    {title: 'Hệ số phục hồi', tex: `${t('e', 'e')} = \\dfrac{${t('u2', "v_2'")} - ${t('u1', "v_1'")}}{${t('v1', 'v_1')} - ${t('v2', 'v_2')}}`},
    {title: 'Động năng của hệ', tex: `${t('Ek', `\\tfrac12 m_1 v_1^{2} + \\tfrac12 m_2 v_2^{2}`)} \\;\\ge\\; ${t('Ek2', `\\tfrac12 m_1 v_1'^{2} + \\tfrac12 m_2 v_2'^{2}`)}`},
  ],
  terms: {
    p: ft('Động lượng p', 'Tích của khối lượng và vận tốc, là đại lượng vectơ cùng hướng với vận tốc. Xe nặng hoặc nhanh có động lượng lớn; dấu của nó cho biết chiều chuyển động.', ['car1', 'car2']),
    m: ft('Khối lượng m', 'Đặc trưng cho quán tính của xe; xe nặng được vẽ to hơn.', ['car1', 'car2']),
    v: ft('Vận tốc v', 'Vận tốc của xe trước va chạm, có dấu theo chiều dương hướng sang phải.', ['arrow1', 'arrow2']),
    m1: ft('Khối lượng m₁ (xe xanh)', 'Khối lượng xe bên trái, ghi ngay trên xe.', ['car1'], (c) => V(c.p.m1, 'kg')),
    m2: ft('Khối lượng m₂ (xe cam)', 'Khối lượng xe bên phải (xe cam), ghi ngay trên xe.', ['car2'], (c) => V(c.p.m2, 'kg')),
    v1: ft('Vận tốc v₁ trước va chạm', 'Vận tốc của xe 1 ngay trước khi chạm; mũi tên xanh trên xe cho vận tốc hiện tại.', ['car1', 'arrow1'], (c) => V(c.p.v1, 'm/s')),
    v2: ft('Vận tốc v₂ trước va chạm', 'Vận tốc của xe 2 ngay trước khi chạm; âm nghĩa là xe đi ngược chiều, về phía xe 1.', ['car2', 'arrow2'], (c) => V(c.p.v2, 'm/s')),
    u1: ft("Vận tốc v₁′ sau va chạm", 'Vận tốc xe 1 ngay sau va chạm, tính từ định luật bảo toàn động lượng và hệ số phục hồi.', ['car1', 'arrow1'], (c) => V(col(c).u1, 'm/s')),
    u2: ft("Vận tốc v₂′ sau va chạm", 'Vận tốc xe 2 ngay sau va chạm. Va chạm mềm (e = 0) thì v₁′ = v₂′: hai xe dính nhau.', ['car2', 'arrow2'], (c) => V(col(c).u2, 'm/s')),
    pt: ft('Tổng động lượng trước va chạm', 'Tổng vectơ động lượng của hai xe ngay trước khi chạm. Với hệ kín (không ngoại lực), đại lượng này không đổi trong mọi loại va chạm.', ['car1', 'car2'], (c) => V(c.p.m1 * c.p.v1 + c.p.m2 * c.p.v2, 'kg·m/s')),
    ps: ft('Tổng động lượng sau va chạm', 'Bằng đúng tổng động lượng trước va chạm (định luật bảo toàn động lượng), dù va chạm đàn hồi hay mềm.', ['car1', 'car2'], (c) => V(c.p.m1 * col(c).u1 + c.p.m2 * col(c).u2, 'kg·m/s')),
    e: ft('Hệ số phục hồi e', 'Tỉ số giữa tốc độ rời nhau sau va chạm và tốc độ lại gần nhau trước va chạm. e = 1: đàn hồi (bảo toàn động năng); e = 0: hoàn toàn mềm (dính nhau); 0 < e < 1: mất một phần động năng.', ['verdict'], (c) => V(c.p.e)),
    Ek: ft('Động năng trước va chạm', 'Tổng động năng ½mv² của hai xe trước va chạm.', ['car1', 'car2'], (c) => V(0.5 * c.p.m1 * c.p.v1 ** 2 + 0.5 * c.p.m2 * c.p.v2 ** 2, 'J')),
    Ek2: ft('Động năng sau va chạm', 'Không lớn hơn động năng trước va chạm: bằng khi e = 1, nhỏ hơn khi e < 1 (phần mất đi thành nhiệt và biến dạng).', ['car1', 'car2'], (c) => V(0.5 * c.p.m1 * col(c).u1 ** 2 + 0.5 * c.p.m2 * col(c).u2 ** 2, 'J')),
  },
  marks: {
    car1: (c) => hAll(hRect(...col(c).ra), hTag(col(c).ra[0] + col(c).ra[2] / 2, col(c).ra[1] - 38, 'xe 1')),
    car2: (c) => hAll(hRect(...col(c).rb), hTag(col(c).rb[0] + col(c).rb[2] / 2, col(c).rb[1] - 38, 'xe 2')),
    arrow1: (c) => litAll(arrowsOf(c, C.blue)),
    arrow2: (c) => litAll(arrowsOf(c, C.orange)),
    verdict: (c) => litAll(textsOf(c, /va chạm/)),
  },
};
void hPoly;
