import type {Shape} from '../presets/types';
import {C, rad} from '../presets/sceneKit';
import {orbitPeriodH, orbitSpeed, waveOf, waveReal} from '../presets/lyScene1';
import {dampedShm, longitudinal, standingMode} from '../presets/physKit';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, circlesOf, hAll, hArc, hArrow, hDisc, hGuide, hRect, hRing, hSpan, hTag, litAll} from './hl';

/** Công thức Vật lí 3: chuyển động tròn, dao động điều hòa, sóng cơ. */
export const LY3_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Chuyển động tròn đều, lực hướng tâm, vệ tinh
const cm = (c: FCtx) => {
  const R = 100 * c.p.r;
  const w = (2 * Math.PI) / c.p.T;
  const ang = w * c.t;
  return {R, w, ang, cx: 280, cy: 160, x: 280 + R * Math.cos(ang), y: 160 - R * Math.sin(ang), v: w * c.p.r, a: w * w * c.p.r};
};
const sat = (c: FCtx) => {
  const Rr = (6371 + c.p.hk) / 6371;
  const T = orbitPeriodH(c.p.hk);
  const ang = ((2 * Math.PI) / 12) * c.t * (1.5 / T);
  return {Rr, rOrb: Rr * 22, x: 280 + Rr * 22 * Math.cos(ang), y: 160 - Rr * 22 * Math.sin(ang), T};
};
LY3_THEORIES.PHYS_CIRCULAR_MOTION = {
  intro: 'Chọn "Vật buộc dây quay tròn" hoặc "Vệ tinh quanh Trái Đất"; công thức đổi theo mô hình.',
  lines: [
    {title: 'Tốc độ dài và tốc độ góc', tex: `${t('v', 'v')} = \\dfrac{2\\pi ${t('r', 'r')}}{${t('T', 'T')}} = ${t('w', '\\omega')}\\,${t('r', 'r')}\\qquad ${t('w', '\\omega')} = \\dfrac{2\\pi}{${t('T', 'T')}}`, when: (c) => c.s.mode === 'circle'},
    {title: 'Gia tốc hướng tâm', tex: `${t('a', 'a_{ht}')} = \\dfrac{${t('v', 'v')}^{2}}{${t('r', 'r')}} = ${t('w', '\\omega')}^{2}${t('r', 'r')}`, when: (c) => c.s.mode === 'circle'},
    {title: 'Lực hướng tâm', tex: `${t('F', 'F_{ht}')} = ${t('m', 'm')}\\,${t('a', 'a_{ht}')}`, when: (c) => c.s.mode === 'circle'},
    {title: 'Vệ tinh: lực hấp dẫn đóng vai trò lực hướng tâm', tex: `\\dfrac{GMm}{${t('rs', '(R+h)')}^{2}} = \\dfrac{m\\,${t('vs', 'v')}^{2}}{${t('rs', '(R+h)')}}\\;\\Rightarrow\\; ${t('vs', 'v')} = \\sqrt{\\dfrac{GM}{${t('rs', 'R+h')}}}`, when: (c) => c.s.mode === 'sat'},
    {title: 'Chu kì của vệ tinh', tex: `${t('Ts', 'T')} = \\dfrac{2\\pi\\,${t('rs', '(R+h)')}}{${t('vs', 'v')}}`, when: (c) => c.s.mode === 'sat'},
  ],
  terms: {
    v: ft('Tốc độ dài v', 'Quãng đường vật đi được trên cung tròn mỗi giây. Có độ lớn không đổi nhưng HƯỚNG luôn tiếp tuyến với quỹ đạo (mũi tên xanh lá), nên vận tốc vẫn thay đổi.', ['varrow'], (c) => V(cm(c).v, 'm/s')),
    r: ft('Bán kính quỹ đạo r', 'Khoảng cách từ vật tới tâm quay. Cùng chu kì, bán kính lớn hơn thì vật phải đi nhanh hơn và cần lực hướng tâm lớn hơn.', ['radius'], (c) => V(c.p.r, 'm')),
    T: ft('Chu kì T', 'Thời gian để vật quay hết đúng một vòng. Tần số f = 1/T là số vòng mỗi giây.', ['sweep'], (c) => V(c.p.T, 's')),
    w: ft('Tốc độ góc ω', 'Góc quét được mỗi giây (rad/s): ω = 2π/T. Mọi điểm của vật rắn đang quay có cùng ω, còn v phụ thuộc bán kính.', ['sweep'], (c) => V(cm(c).w, 'rad/s')),
    a: ft('Gia tốc hướng tâm a_ht', 'Gia tốc làm đổi HƯỚNG của vận tốc, luôn hướng vào tâm quỹ đạo (mũi tên đỏ). Không làm tăng tốc độ. a_ht = v²/r.', ['aarrow'], (c) => V(cm(c).a, 'm/s²')),
    F: ft('Lực hướng tâm F_ht', 'Hợp lực hướng vào tâm giữ vật trên quỹ đạo tròn; ở đây là lực căng dây. Đây không phải một loại lực mới mà là vai trò của hợp lực. Nếu dây đứt, vật bay theo phương tiếp tuyến.', ['aarrow', 'ball'], (c) => V(c.p.m * cm(c).a, 'N')),
    m: ft('Khối lượng m', 'Khối lượng của vật quay; cùng gia tốc, vật nặng hơn cần lực căng lớn hơn.', ['ball'], (c) => V(c.p.m, 'kg')),
    rs: ft('Bán kính quỹ đạo R + h', 'Bán kính Trái Đất R = 6371 km cộng độ cao h của vệ tinh, vì tâm quỹ đạo là tâm Trái Đất, không phải mặt đất.', ['orbit', 'height'], (c) => V((6371 + c.p.hk) * 1000, 'm')),
    vs: ft('Tốc độ vệ tinh v', 'Tốc độ giữ vệ tinh trên quỹ đạo tròn ở độ cao h. Không phụ thuộc khối lượng vệ tinh; càng cao càng chậm.', ['sat'], (c) => V(orbitSpeed(c.p.hk) / 1000, 'km/s')),
    Ts: ft('Chu kì vệ tinh T', 'Thời gian vệ tinh bay hết một vòng quanh Trái Đất. Ở độ cao ≈ 35 800 km chu kì bằng 24 giờ: vệ tinh địa tĩnh.', ['sat'], (c) => V(orbitPeriodH(c.p.hk), 'giờ')),
  },
  marks: {
    radius: (c) => {
      const q = cm(c);
      return hAll(hSpan(q.cx, q.cy, q.x, q.y, `r = ${nf(c.p.r)} m`, 14), hRing(q.cx, q.cy, 6));
    },
    sweep: (c) => {
      const q = cm(c);
      const deg = (((q.ang * 180) / Math.PI) % 360) + 0.5;
      return hAll(hArc(q.cx, q.cy, 36, 0, deg, {fill: true}), hTag(q.cx + 52, q.cy - 8, `ωt = ${nf(deg)}°`));
    },
    varrow: (c) => litAll(arrowsOf(c, C.green)),
    aarrow: (c) => litAll(arrowsOf(c, C.red)),
    ball: (c) => hDisc(cm(c).x, cm(c).y, 14),
    orbit: (c) => hRing(280, 160, sat(c).rOrb),
    height: (c) => hAll(hGuide(280 + 22, 160, 280 + sat(c).rOrb, 160), hTag(280 + 22 + (sat(c).rOrb - 22) / 2, 150, `h = ${nf(c.p.hk)} km`)),
    sat: (c) => hAll(hDisc(sat(c).x, sat(c).y, 12), hTag(sat(c).x, sat(c).y - 20, 'vệ tinh')),
  },
};

// ================================================================== Dao động điều hòa của con lắc lò xo
const sh = (c: FCtx) => {
  const q = dampedShm(c.p.A, c.p.T, c.p.phi, c.t, c.p.b);
  const k = 9;
  const cx = 280;
  const w = (2 * Math.PI) / c.p.T;
  return {q, k, cx, w, X: cx + q.x * k, ph: w * c.t + rad(c.p.phi)};
};
LY3_THEORIES.PHYS_SHM = {
  intro: 'Con lắc lò xo nằm ngang. Chạm vào từng đại lượng để thấy xe, vạch biên, đồ thị hoặc cột năng lượng tương ứng.',
  lines: [
    {title: 'Li độ', tex: `${t('x', 'x')} = ${t('A', 'A')}\\cos(${t('w', '\\omega')}\\,${t('tt', 't')} + ${t('phi', '\\varphi')})`},
    {title: 'Vận tốc và gia tốc', tex: `${t('v', 'v')} = -${t('wA', `${t('w', '\\omega')}${t('A', 'A')}`)}\\sin(\\omega t + \\varphi)\\qquad ${t('a', 'a')} = -${t('w', '\\omega')}^{2}${t('x', 'x')}`},
    {title: 'Chu kì, tần số, tần số góc', tex: `${t('w', '\\omega')} = \\dfrac{2\\pi}{${t('T', 'T')}} = 2\\pi f \\qquad ${t('f', 'f')} = \\dfrac{1}{${t('T', 'T')}}`},
    {title: 'Cơ năng', tex: `W = ${t('Wt', `\\tfrac12 k x^{2}`)} + ${t('Wd', `\\tfrac12 m v^{2}`)} = \\tfrac12 k A^{2}`},
  ],
  terms: {
    x: ft('Li độ x', 'Độ lệch của xe so với vị trí cân bằng (VTCB), có dấu: dương ở bên phải. Đơn vị cm trên hình.', ['cart'], (c) => V(sh(c).q.x, 'cm')),
    A: ft('Biên độ A', 'Li độ cực đại, là khoảng cách từ VTCB tới vạch biên (hai vạch cam đứt). Với dao động tắt dần, A giảm theo hàm mũ.', ['edges'], (c) => V(c.p.A, 'cm')),
    w: ft('Tần số góc ω', 'Tốc độ quay của vectơ quay biểu diễn dao động (rad/s): ω = 2π/T. Hàm cos quay thêm ωt sau thời gian t.', ['phasor'], (c) => V(sh(c).w, 'rad/s')),
    tt: ft('Thời gian t', 'Thời điểm đang xét; con trỏ trên đồ thị x(t) đánh dấu nó.', ['cursor'], (c) => V(c.t, 's')),
    phi: ft('Pha ban đầu φ', 'Góc của vectơ quay tại t = 0: cho biết xe xuất phát từ đâu và theo chiều nào. φ = 0 thì xe bắt đầu ở biên dương.', ['phasor'], (c) => V(c.p.phi, '°')),
    wA: ft('ωA: tốc độ cực đại v_max', 'Khi đi qua VTCB xe nhanh nhất, độ lớn v_max = ωA; ở hai biên xe dừng tức thời (v = 0).', ['cart'], (c) => V(sh(c).w * c.p.A, 'cm/s')),
    v: ft('Vận tốc v', 'Đạo hàm của li độ theo thời gian. v sớm pha π/2 so với x: qua VTCB thì độ lớn cực đại, ở biên thì bằng 0.', ['cart'], (c) => V(sh(c).q.v, 'cm/s')),
    a: ft('Gia tốc a', 'a = −ω²x: luôn hướng về VTCB và tỉ lệ với li độ (ngược pha với x). Lớn nhất ở biên, bằng 0 ở VTCB.', ['cart'], (c) => V(sh(c).q.a, 'cm/s²')),
    T: ft('Chu kì T', 'Thời gian một dao động toàn phần: khoảng giữa hai đỉnh liên tiếp của đồ thị x(t).', ['graph'], (c) => V(c.p.T, 's')),
    f: ft('Tần số f', 'Số dao động toàn phần mỗi giây (Hz): f = 1/T.', ['graph'], (c) => V(1 / c.p.T, 'Hz')),
    Wt: ft('Thế năng đàn hồi W_t', 'Năng lượng dự trữ trong lò xo, ½kx²; lớn nhất ở biên, bằng 0 ở VTCB. Cột cam bên phải cho tỉ lệ so với cơ năng ban đầu.', ['barWt'], (c) => V(sh(c).q.wt * 100, '% cơ năng ban đầu')),
    Wd: ft('Động năng W_đ', 'Năng lượng của chuyển động, ½mv²; lớn nhất ở VTCB. Thế năng và động năng đổi chỗ cho nhau, tổng không đổi (khi không tắt dần).', ['barWd'], (c) => V(sh(c).q.wd * 100, '% cơ năng ban đầu')),
  },
  marks: {
    cart: (c) => hAll(hRect(sh(c).X - 24, 100, 48, 24), hSpan(sh(c).cx, 140, sh(c).X, 140, `x = ${nf(sh(c).q.x)} cm`)),
    edges: (c) => hAll(hGuide(sh(c).cx - c.p.A * 9, 66, sh(c).cx - c.p.A * 9, 124), hGuide(sh(c).cx + c.p.A * 9, 66, sh(c).cx + c.p.A * 9, 124), hSpan(sh(c).cx, 60, sh(c).cx + c.p.A * 9, 60, `A = ${nf(c.p.A)} cm`)),
    phasor: (c) => hAll(hRing(110, 305, 24), hArrow(110, 305, 110 + 24 * Math.cos(sh(c).ph), 305 - 24 * Math.sin(sh(c).ph))),
    graph: () => hRect(40, 150, 300, 110),
    cursor: (c) => hAll(hGuide(40 + (c.t / 8) * 300, 150, 40 + (c.t / 8) * 300, 260), hTag(40 + (c.t / 8) * 300, 144, `t = ${nf(c.t)} s`)),
    barWt: (c) => hRect(420, 260 - 100 * Math.min(1, sh(c).q.wt) - 0.6, 30, 100 * Math.min(1, sh(c).q.wt) + 0.6, {fill: true}),
    barWd: (c) => hRect(470, 260 - 100 * Math.min(1, sh(c).q.wd) - 0.6, 30, 100 * Math.min(1, sh(c).q.wd) + 0.6, {fill: true}),
  },
};

// ================================================================== Sóng cơ
const wv = (c: FCtx) => {
  const k = 46;
  const x0 = 40;
  const cy = 150;
  const {lam, f} = waveOf(c.p, c.s.mode);
  const w = 2 * Math.PI * f;
  const sm = standingMode(10, lam);
  const ph = (w * c.t) / (2 * Math.PI) + 0.25;
  const c0 = (ph - Math.floor(ph) + 1) * lam;
  const c1 = Math.max(0, Math.min(10 - lam, c0 + lam <= 10 ? c0 : c0 - lam));
  const yAt = (x: number) => (c.s.mode === 'standing' ? c.p.A * Math.sin((sm.n * Math.PI * x) / 10) * Math.cos(w * c.t) : c.p.A * Math.sin(((2 * Math.PI) / lam) * x - w * c.t));
  const kk = (2 * Math.PI) / lam;
  const amp = Math.min(c.p.A * 0.5, 0.9 / kk);
  const pist = x0 + longitudinal(amp, kk, w, 0, c.t).s * k;
  return {k, x0, cy, w, sm, lam, real: waveReal(c.p, c.s.mode).lam, c1, yAt, pist};
};
LY3_THEORIES.PHYS_WAVE_MECH = {
  intro: 'Chọn loại sóng ở ô "Loại sóng". Ở sóng dừng, dây dài L hai đầu cố định nên chỉ có những bước sóng cho phép λ = 2L/n: chọn số bụng n, tần số phải rung tính theo f = v/λ.',
  lines: [
    {title: 'Tốc độ truyền sóng', tex: `${t('v', 'v')} = ${t('lam', '\\lambda')}\\,${t('f', 'f')} = \\dfrac{${t('lam', '\\lambda')}}{${t('T', 'T')}}\\qquad ${t('T', 'T')} = \\dfrac{1}{${t('f', 'f')}}`},
    {title: 'Phương trình sóng truyền', tex: `u = ${t('A', 'A')}\\sin\\!\\Big(2\\pi\\big(${t('f', 'f')}\\,t - \\dfrac{x}{${t('lam', '\\lambda')}}\\big)\\Big)`, when: (c) => c.s.mode === 'travel'},
    {title: 'Sóng dừng, hai đầu cố định', tex: `L = ${t('n', 'n')}\\,\\dfrac{${t('lam', '\\lambda')}}{2}\\qquad d_{nút} = ${t('half', '\\dfrac{\\lambda}{2}')}`, when: (c) => c.s.mode === 'standing'},
  ],
  terms: {
    v: ft('Tốc độ truyền sóng v', 'Tốc độ lan truyền của dạng sóng (một đỉnh sóng đi được bao xa mỗi giây), không phải tốc độ của từng phần tử dao động. Phụ thuộc môi trường; đổi f thì λ đổi theo để v không đổi.', ['arrow'], (c) => V(c.p.v, 'm/s')),
    lam: ft('Bước sóng λ', 'Quãng đường sóng truyền được trong một chu kì; cũng là khoảng cách giữa hai đỉnh liên tiếp (hai điểm cùng pha gần nhất). Thước cam trên hình dài đúng λ.', ['lam'], (c) => V(waveReal(c.p, c.s.mode).lam, 'm')),
    f: ft('Tần số f', 'Số dao động mỗi giây của một phần tử, bằng tần số của nguồn (cần rung). Không đổi khi sóng đi qua các môi trường khác nhau.', ['probe'], (c) => V(waveReal(c.p, c.s.mode).f, 'Hz')),
    T: ft('Chu kì T', 'Thời gian một phần tử dao động hết một vòng, cũng là thời gian sóng đi được đúng một bước sóng.', ['probe'], (c) => V(1 / waveReal(c.p, c.s.mode).f, 's')),
    A: ft('Biên độ A', 'Li độ cực đại của phần tử dây (hai đường nét đứt nằm ngang). Biên độ càng lớn sóng mang năng lượng càng lớn nhưng không đổi tốc độ truyền.', ['amp'], (c) => V(c.p.A, 'm')),
    n: ft('Số bụng n', 'Dây hai đầu cố định chỉ có sóng dừng khi chiều dài chứa số nguyên nửa bước sóng; n là số bụng (n + 1 nút kể cả hai đầu).', ['nodes'], (c) => V(wv(c).sm.n)),
    half: ft('λ/2: khoảng cách giữa hai nút liên tiếp', 'Hai nút (chấm đỏ) hoặc hai bụng liên tiếp cách nhau nửa bước sóng.', ['nodes'], (c) => V(waveReal(c.p, c.s.mode).lam / 2, 'm')),
  },
  marks: {
    arrow: (c) => (c.s.mode === 'travel' ? litAll(arrowsOf(c, C.green)) : []),
    lam: (c) => {
      const q = wv(c);
      if (c.s.mode === 'travel' && q.lam > 10) return hSpan(q.x0, 52, q.x0 + 10 * q.k, 52, `λ = ${nf(q.real)} m (dài hơn đoạn đang vẽ)`);
      if (c.s.mode === 'travel') return hSpan(q.x0 + q.c1 * q.k, 52, q.x0 + (q.c1 + q.lam) * q.k, 52, `λ = ${nf(q.real)} m`);
      if (q.lam > 10) return hSpan(q.x0, 262 - 14, q.x0 + 10 * q.k, 262 - 14, `λ/2 = ${nf(q.real / 2)} m (λ dài hơn dây)`);
      return hSpan(q.x0, 262 - 14, q.x0 + q.lam * q.k, 262 - 14, `λ = ${nf(q.real)} m`);
    },
    probe: (c) => {
      const q = wv(c);
      if (c.s.mode === 'long') return hRect(q.pist - 14, q.cy - 44, 13, 88);
      const x = 2.5;
      return hAll(hRing(q.x0 + x * q.k, q.cy - q.yAt(x) * 60, 11), hGuide(q.x0 + x * q.k, 60, q.x0 + x * q.k, 240));
    },
    amp: (c) => {
      const q = wv(c);
      if (c.s.mode === 'long') return hAll(hRect(q.pist - 14, q.cy - 44, 13, 88), hTag(q.pist, q.cy - 54, 'biên độ dao động dọc'));
      return hAll(hGuide(q.x0, q.cy - c.p.A * 60, q.x0 + 460, q.cy - c.p.A * 60), hGuide(q.x0, q.cy + c.p.A * 60, q.x0 + 460, q.cy + c.p.A * 60), hTag(q.x0 + 480, q.cy - c.p.A * 60 + 4, `A = ${nf(c.p.A)} m`, {anchor: 'start'}));
    },
    nodes: (c) => {
      const q = wv(c);
      const pts = Array.from({length: q.sm.n + 1}, (_, i) => hRing(q.x0 + i * (q.sm.lam / 2) * q.k, q.cy, 9));
      return hAll(...pts, c.s.mode === 'standing' ? hSpan(q.x0, q.cy + 80, q.x0 + (q.sm.lam / 2) * q.k, q.cy + 80, `λ/2 = ${nf(q.real / 2)} m`) : []);
    },
  },
};
void circlesOf;
