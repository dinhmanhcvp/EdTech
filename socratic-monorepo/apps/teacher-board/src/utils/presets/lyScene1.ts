import {forceLayer} from '../drawn/labels';
import {CALC, HIDE} from '../problem/veil';
import type {P, PresetSpec, Shape} from './types';
import {speedKnob, BRASS, C, STEEL, WOOD, arrow, beam, block, boatTop, box, cart, coil, deg, dot, f1, f2, f3, gauss, gripMark, ground, groundShadow, ln, mass, miniGraph, poly, pulley, rad, ring, ruler, seeded, shadeHex, tick, txt, vec, sig4, kg} from './sceneKit';
import {collisionRun, dampedShm, frictionForce, longitudinal, standingMode, standingU} from './physKit';
const cylH_ = () => ['#4A4F58', '#C9CED6', '#8E96A1', '#3D424A'];

export const G = 9.8;

// ------------------------------------------------------------------ công thức cơ học (xuất để kiểm thử)
/** Độ lớn hợp lực của hai lực F1, F2 hợp góc a (độ). */
export const resultant = (f1_: number, f2_: number, aDeg: number) => Math.sqrt(f1_ * f1_ + f2_ * f2_ + 2 * f1_ * f2_ * Math.cos(rad(aDeg)));
/** Lực căng hai dây treo vật nặng P, dây hợp phương thẳng đứng góc a (trái) và b (phải). */
export function tensions(P: number, aDeg: number, bDeg: number): [number, number] {
  const s = Math.sin(rad(aDeg + bDeg));
  return [(P * Math.sin(rad(bDeg))) / s, (P * Math.sin(rad(aDeg))) / s];
}
/** Vận tốc sau va chạm một chiều với hệ số phục hồi e. */
export function collide(m1: number, v1: number, m2: number, v2: number, e: number): [number, number] {
  const p = m1 * v1 + m2 * v2;
  return [(p + m2 * e * (v2 - v1)) / (m1 + m2), (p + m1 * e * (v1 - v2)) / (m1 + m2)];
}
export const atwood = (m1: number, m2: number): {a: number; T: number} => ({a: ((m1 - m2) * G) / (m1 + m2), T: (2 * m1 * m2 * G) / (m1 + m2)});
export const cartAccel = (F: number, m: number, mu: number) => (F > mu * m * G ? (F - mu * m * G) / m : 0);
export const springEq = (mode: string, k1: number, k2: number) => (mode === 'series' ? (k1 * k2) / (k1 + k2) : mode === 'parallel' ? k1 + k2 : k1);
export const slideAccel = (alphaDeg: number, mu: number) => Math.max(0, G * (Math.sin(rad(alphaDeg)) - mu * Math.cos(rad(alphaDeg))));
export const orbitSpeed = (hKm: number) => Math.sqrt(3.986e14 / (6.371e6 + hKm * 1000));
export const orbitPeriodH = (hKm: number) => (2 * Math.PI * (6.371e6 + hKm * 1000)) / orbitSpeed(hKm) / 3600;
export const shmX = (A: number, T: number, phiDeg: number, t: number, b = 0) => A * Math.exp(-b * t) * Math.cos((2 * Math.PI * t) / T + rad(phiDeg));
export const shmV = (A: number, T: number, phiDeg: number, t: number) => -A * ((2 * Math.PI) / T) * Math.sin((2 * Math.PI * t) / T + rad(phiDeg));
export const boatDynamics = (vb: number, vr: number, thetaDeg: number, W: number) => {
  const vx = vr + vb * Math.sin(rad(thetaDeg));
  const vy = vb * Math.cos(rad(thetaDeg));
  const T = W / vy;
  return {vx, vy, T, drift: vx * T, speed: Math.hypot(vx, vy)};
};
/** Sai số phép đo theo SGK: ΔA trung bình + sai số dụng cụ = nửa độ chia nhỏ nhất. */
export function measureStats(values: number[], res: number) {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const dA = values.reduce((a, b) => a + Math.abs(b - mean), 0) / values.length;
  return {mean, dA, total: dA + res / 2, rel: (dA + res / 2) / mean};
}
export function measurements(trueV: number, res: number, n: number, sd: number): number[] {
  return measurementsRaw(trueV, n, sd).map((v) => Math.round(v / res) * res);
}
/** Vị trí thật của mép vật ở từng lần đo (trước khi đọc làm tròn theo độ chia): cùng dãy ngẫu nhiên với `measurements`. */
export function measurementsRaw(trueV: number, n: number, sd: number): number[] {
  const rng = seeded(7);
  return Array.from({length: n}, () => trueV + sd * gauss(rng));
}
/**
 * Đọc thước kẹp du xích N vạch (N vạch du xích dài N − 1 mm, độ chính xác 1/N mm): phần nguyên mm đọc trên thước chính ở vạch 0 du xích,
 * phần lẻ = k/N mm với k là vạch du xích TRÙNG một vạch thước chính. `cm` là chiều dài thật (cm). Trả k và số đọc (cm).
 */
export function vernierRead(cm: number, N: number): {mm: number; k: number; value: number} {
  const L = cm * 10;
  let mm = Math.floor(L + 1e-9);
  let k = Math.round((L - mm) * N);
  if (k >= N) {
    mm += 1;
    k = 0;
  }
  return {mm, k, value: (mm + k / N) / 10};
}

/** Thước đo thật cho bài sai số: thước kẻ (độ chia >= 1 mm) hoặc thước kẹp du xích (độ chia < 1 mm), vật đặt sát vạch 0, khung kính lúp ở mép vật. */
function measureInstrument(raw: number, res: number): Shape[] {
  const S = 40; // px / cm
  const x0 = 30;
  const X = (cm: number) => x0 + cm * S;
  const out: Shape[] = [];
  const caliper = res < 0.1 - 1e-9;
  const N = Math.max(2, Math.round(0.1 / res));
  const steel = ['#E4E8EC', '#B9C1CA', '#8D96A1'];
  const brass = ['#F4DC8A', '#C9A227', '#8C6E12'];
  // khung kính lúp (phóng to quanh mép vật), góc phải dưới
  const Z = {x: 352, y: 150, w: 196, h: 150};
  const zoom: Shape[] = [{t: 'rect', x: Z.x, y: Z.y, w: Z.w, h: Z.h, rx: 10, fill: '#FBFAF6', stroke: '#6F6A60', sw: 1.4}];
  const inZ = (u: number) => u > Z.x + 4 && u < Z.x + Z.w - 4;
  if (!caliper) {
    // thước kẻ nhựa vàng: vạch theo độ chia nhỏ nhất, số ở mỗi cm
    out.push({t: 'rect', x: x0 - 10, y: 62, w: 12 * S, h: 40, rx: 3, fill: '#F3E3A8', grad: ['#FAF0C8', '#EBD58A'], stroke: '#A98F3E', sw: 1});
    const n = Math.floor(11.7 / res + 1e-9);
    for (let i = 0; i <= n; i++) {
      const v = i * res;
      const whole = Math.abs(v - Math.round(v)) < 1e-6;
      const half = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
      out.push(ln(X(v), 62, X(v), 62 + (whole ? 15 : half ? 10 : 6), {stroke: '#2B2823', w: whole ? 1.1 : 0.7}));
      if (whole) out.push(txt(X(v), 90, String(Math.round(v)), {size: 9, fill: '#2B2823'}));
    }
    out.push(txt(X(11.6), 98, 'cm', {size: 8, fill: '#6F6A60'}));
    // vật: thanh gỗ đặt trên mép thước, đầu trái sát vạch 0
    out.push({t: 'rect', x: X(0), y: 36, w: raw * S, h: 24, rx: 2, fill: '#B98952', grad: ['#D9AE78', '#B98952', '#8A6236']});
    out.push(ln(X(raw), 30, X(raw), 106, {stroke: C.red, w: 0.8, dash: '2 2'}));
    // kính lúp: 400 px/cm (1 mm = 40 px) quanh mép phải của vật
    // phóng 400 px/cm (1 mm = 40 px); độ chia thô thì phóng ít hơn để khung luôn thấy ít nhất hai vạch
    const zs = Math.min(400, 90 / res);
    const U = (v: number) => Z.x + Z.w / 2 + (v - raw) * zs;
    zoom.push({t: 'rect', x: Z.x + 2, y: Z.y + 62, w: Z.w - 4, h: 56, fill: '#F3E3A8', grad: ['#FAF0C8', '#EBD58A']});
    zoom.push({t: 'rect', x: Z.x + 2, y: Z.y + 22, w: Math.max(0, U(raw) - Z.x - 2), h: 38, fill: '#B98952', grad: ['#D9AE78', '#B98952', '#8A6236']});
    const half0 = Z.w / 2 / zs;
    const lo = Math.ceil((raw - half0) / res);
    for (let i = lo; i * res <= raw + half0; i++) {
      const v = i * res;
      const u = U(v);
      if (!inZ(u)) continue;
      const whole = Math.abs(v - Math.round(v)) < 1e-6;
      const half = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
      zoom.push(ln(u, Z.y + 62, u, Z.y + 62 + (whole ? 30 : half ? 22 : 14), {stroke: '#2B2823', w: whole ? 1.6 : 1}));
      if (whole) zoom.push(txt(u + 3, Z.y + 112, String(Math.round(v)), {size: 12, fill: '#2B2823', anchor: 'start'}));
    }
    const read = Math.round(raw / res) * res;
    if (inZ(U(read))) zoom.push(ln(U(read), Z.y + 18, U(read), Z.y + 124, {stroke: C.red, w: 1.4}));
    zoom.push(txt(Z.x + Z.w / 2, Z.y + Z.h - 10, `đọc vạch gần nhất: ${f2(read)} cm`, {size: 11, fill: C.red, bold: true}));
  } else {
    // thước kẹp: thân thép có thang mm, mỏ cố định ở vạch 0, mỏ động mang du xích N vạch
    out.push({t: 'rect', x: x0 - 14, y: 44, w: 12 * S, h: 26, rx: 2, fill: '#B9C1CA', grad: steel, stroke: '#6B737D', sw: 1});
    for (let mm = 0; mm <= 116; mm++) {
      const v = mm / 10;
      out.push(ln(X(v), 70, X(v), 70 - (mm % 10 === 0 ? 10 : mm % 5 === 0 ? 7 : 4), {stroke: '#2B2823', w: 0.6}));
      if (mm % 10 === 0) out.push(txt(X(v), 56, String(mm / 10), {size: 9, fill: '#2B2823'}));
    }
    out.push({t: 'poly', pts: [[x0 - 14, 44], [x0, 44], [x0, 134], [x0 - 6, 140], [x0 - 14, 134]], fill: '#B9C1CA', grad: steel, stroke: '#6B737D', w: 1});
    const xs = X(raw);
    out.push({t: 'rect', x: xs - 4, y: 40, w: 70, h: 52, rx: 3, fill: '#C9D0D8', grad: steel, stroke: '#6B737D', sw: 1, o: 0.95});
    out.push({t: 'poly', pts: [[xs, 70], [xs + 12, 70], [xs + 12, 134], [xs + 6, 140], [xs, 134]], fill: '#B9C1CA', grad: steel, stroke: '#6B737D', w: 1});
    const pitch = ((N - 1) / N) * 0.1 * S; // px giữa hai vạch du xích
    for (let i = 0; i <= N; i++) out.push(ln(xs + i * pitch, 70, xs + i * pitch, 70 + (i === 0 || i === N ? 8 : 5), {stroke: '#2B2823', w: 0.6}));
    out.push({t: 'rect', x: X(0), y: 98, w: raw * S, h: 34, rx: 6, fill: '#C9A227', grad: brass, gdir: 'v'});
    // kính lúp 160 px/cm (1 mm = 16 px): cả du xích trong khung, vạch trùng tô đỏ
    const vr = vernierRead(raw, N);
    const zs = 160;
    const span = (N - 1) * 0.1; // N vạch du xích dài N − 1 mm
    const mid = raw + span / 2;
    const U = (v: number) => Z.x + Z.w / 2 + (v - mid) * zs;
    zoom.push({t: 'rect', x: Z.x + 2, y: Z.y + 24, w: Z.w - 4, h: 40, fill: '#C9D0D8', grad: steel});
    const vx = Math.max(Z.x + 2, U(raw) - 6);
    zoom.push({t: 'rect', x: vx, y: Z.y + 64, w: Math.max(0, Z.x + Z.w - 2 - vx), h: 36, fill: '#DDE2E8', grad: ['#EEF1F4', '#C3CAD2']});
    for (let m = Math.floor((mid - 0.7) * 10); m <= (mid + 0.7) * 10; m++) {
      const u = U(m / 10);
      if (!inZ(u)) continue;
      zoom.push(ln(u, Z.y + 64, u, Z.y + 64 - (m % 10 === 0 ? 22 : m % 5 === 0 ? 16 : 11), {stroke: '#2B2823', w: 1}));
      if (m % 10 === 0) zoom.push(txt(u, Z.y + 36, String(m / 10), {size: 11, fill: '#2B2823'}));
    }
    for (let i = 0; i <= N; i++) {
      const u = U(raw + i * (span / N));
      if (!inZ(u)) continue;
      const hit = i === vr.k;
      zoom.push(ln(u, Z.y + 64, u, Z.y + 64 + (i === 0 || i === N ? 18 : 12), {stroke: hit ? C.red : '#2B2823', w: hit ? 2 : 1}));
      if (i === 0) zoom.push(txt(u, Z.y + 96, '0', {size: 10, fill: '#2B2823'}));
    }
    zoom.push(txt(Z.x + Z.w / 2, Z.y + 118, `${vr.mm} mm + ${vr.k} × 1/${N} mm`, {size: 11, fill: C.red, bold: true}));
    zoom.push(txt(Z.x + Z.w / 2, Z.y + 136, `= ${f3(vr.value)} cm (vạch đỏ trùng)`, {size: 10, fill: C.red}));
  }
  zoom.push(txt(Z.x + 8, Z.y + 14, caliper ? `kính lúp: thước kẹp 1/${N} mm` : `kính lúp: thước chia ${f2(res * 10)} mm`, {size: 10, fill: '#6F6A60', anchor: 'start'}));
  return [...out, ...zoom];
}

/** góc dây treo so với phương thẳng đứng mà dây còn căng được (thanh trượt góc dùng chung với bài tổng hợp lực nên chạy tới 180°) */
/** Khung chuyển động của xe kéo (px): chừa bên trái cho mũi tên ma sát, bên phải cho mũi tên lực kéo. */
export const cartPx = (a: number, t: number) => 150 + 180 * (a > 0 ? Math.min(1, (t * t) / 16) : 0);
/**
 * Hình học lò xo treo: 400 px cho 1 m; giãn quá dài thì vẽ thu nhỏ (`clipped`). Dùng chung cho hình và lớp làm nổi của công thức.
 */
export function springPose(mode: string, k1: number, k2: number, m: number) {
  const PX = 400;
  const top = 36;
  const real = (m * G) / springEq(mode, k1, k2);
  if (mode === 'series') {
    const e1 = ((m * G) / k1) * PX;
    const e2 = ((m * G) / k2) * PX;
    const mid = top + 50 + Math.min(60, e1);
    return {top, real, mid, bottom: mid + 50 + Math.min(60, e2), rest: top + 100, clipped: e1 > 60 || e2 > 60};
  }
  return {top, real, mid: 0, bottom: top + 70 + Math.min(140, real * PX), rest: top + 70, clipped: real * PX > 140};
}
/** Sóng trên dây 10 m: v do dây quyết định; sóng truyền có λ = v/f, sóng dừng n bụng có λ = 2L/n nên f = n·v/(2L). */
export const waveReal = (p: P, mode: string) => (mode === 'standing' ? {lam: (2 * (p.L ?? 10)) / p.n, f: (p.n * p.v) / (2 * (p.L ?? 10))} : {lam: p.v / p.f, f: p.f});
/** sóng trên khung vẽ: đoạn dây L luôn trải đủ 10 phần, rung nhanh hơn 1,5 Hz thì chiếu chậm lại cho mắt kịp nhìn */
export const waveOf = (p: P, mode: string) => {
  const {lam, f} = waveReal(p, mode);
  return {lam: (lam * 10) / (p.L ?? 10), f: Math.min(f, 1.5)};
};


// ---------------------------------------------------------------- đòn bẩy: bố cục theo đúng hai cánh tay đòn
const LEVER_STRING = 20;
const lenLabel = (d: number) => (d < 1 ? `${f1(d * 100)} cm` : `${f2(d)} m`);
/** cỡ vẽ quả cân theo căn bậc ba khối lượng (thể tích ∝ m): 50 kg trông to hơn rõ 10 kg nhưng 100 kg vẫn vừa khung */
export const leverMassSize = (m: number) => {
  const c = Math.cbrt(Math.max(0, m));
  return {w: 16 + 12 * c, h: 12 + 12 * c};
};
/**
 * Hình học đòn bẩy: thanh dài đúng d₁ + d₂ (thêm chút đầu thừa), điểm tựa lệch theo hai cánh tay đòn, tỉ lệ px/m tự chọn để thanh
 * chiếm bề ngang khung. Thanh nghiêng theo moment thực nhưng dừng khi đầu nặng làm quả cân chạm sàn (không xuyên đất).
 */
export function leverGeometry(p: Record<string, number>) {
  const M = p.m1 * G * p.d1 - p.m2 * G * p.d2;
  const extra = Math.max(0.05 * (p.d1 + p.d2), 0.01);
  const left = p.d1 + extra;
  const right = p.d2 + extra;
  const size1 = leverMassSize(p.m1);
  const size2 = leverMassSize(p.m2);
  // chừa nửa bề rộng quả cân ở hai mép để vật không tràn khung
  const margin = 24 + Math.max(size1.w, size2.w) / 2;
  const k = (560 - 2 * margin) / (left + right);
  const cx = margin + left * k;
  const cy = 112;
  const groundY = 262;
  let ang = -Math.max(-18, Math.min(18, M / 8)); // y màn hình hướng xuống: bên nặng hơn (M > 0, trái) hạ xuống
  const bottom = (a: number) => {
    const s = Math.sin(rad(a));
    const yl = cy - p.d1 * k * s + LEVER_STRING + size1.h + 8;
    const yr = cy + p.d2 * k * s + LEVER_STRING + size2.h + 8;
    return Math.max(p.m1 > 0 ? yl : 0, p.m2 > 0 ? yr : 0);
  };
  let resting = false;
  while (Math.abs(ang) > 0.05 && bottom(ang) > groundY - 2) {
    ang *= 0.95;
    resting = true;
  }
  const steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];
  const tick = steps.find((st) => st * k >= 9) ?? 1;
  return {M, left, right, k, cx, cy, ang, groundY, tick, size1, size2, resting};
}

/** bề dài xe trên đệm (px, 40 px là 1 m) */
const cartW = (m: number) => 34 + m * 4;
/** hai xe trên đệm ở thời điểm t; một xe tới đầu đệm thì cả hình dừng ở đúng lúc ấy, vận tốc vẫn là vận tốc thật chứ không về 0 */
const trackRun = (p: P, t: number) => {
  const [u1, u2] = collide(p.m1, p.v1, p.m2, p.v2, p.e);
  const [lo, hi] = [cartW(p.m1) / 40, 11 - cartW(p.m2) / 40];
  const at = (q: number) => collisionRun(p.v1, p.v2, u1, u2, q, lo, hi);
  const {tc} = at(0);
  const hit = Number.isFinite(tc);
  const [q, v1, v2] = hit ? [at(tc), u1, u2] : [at(0), p.v1, p.v2];
  const room = (x: number, v: number) => (v > 1e-9 ? (hi - x) / v : v < -1e-9 ? (x - lo) / -v : Infinity);
  const end = (hit ? tc : 0) + Math.min(room(q.a, v1), room(q.b, v2));
  return {...at(Math.min(t, Math.max(0, end - 1e-6))), ended: t >= end};
};

export const LY_SCENE1_PRESETS: Record<string, PresetSpec> = {
  PHYS_KINEMATICS_1D: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Chuyển động thẳng: đồ thị độ dịch chuyển–thời gian và vận tốc–thời gian',
    question: 'Trước khi chạy: em đoán đồ thị độ dịch chuyển–thời gian của chuyển động biến đổi đều có dạng gì? Sau khi chạy: ghi vận tốc tức thời em đọc được ở hai thời điểm và độ dốc tương ứng trên đồ thị. Bạn em nói "vận tốc âm nghĩa là vật chậm dần" — trường hợp nào của em bác bỏ?',
    keywords: /do thi do dich chuyen|do thi van toc (?:thoi gian|theo thoi gian)|chuyen dong thang (?:deu|bien doi deu|nhanh dan deu|cham dan deu)|do dich chuyen va quang duong|chuyen dong (?:nhanh|cham) dan deu/,
    examples: ['đồ thị độ dịch chuyển thời gian', 'chuyển động thẳng biến đổi đều', 'chuyển động thẳng đều', 'chuyển động nhanh dần đều'],
    data: {
      viewBox: [560, 340],
      flat: true,
      choices: [{key: 'm', label: 'Chuyển động', value: 'accel', options: [['uniform', 'Thẳng đều'], ['accel', 'Biến đổi đều'], ['fall', 'Rơi tự do']]}],
      grip: {key: 'v0'},
      sliders: [
        {key: 'v0', label: 'Vận tốc ban đầu', unit: 'm/s', min: -10, max: 10, step: 0.5, value: 2, when: ['m', ['uniform', 'accel']]},
        {key: 'a', label: 'Gia tốc', unit: 'm/s²', min: -5, max: 5, step: 0.5, value: 1, when: ['m', ['accel']]},
        {key: 'h', label: 'Độ cao rơi', unit: 'm', min: 1, max: 80, step: 1, value: 20, when: ['m', ['fall']]},
      ],
      time: {max: 8, label: 'Thời gian t', unit: 's'},
      draw: (p, t, s) => {
        const out: Shape[] = [];
        const a = s.m === 'uniform' ? 0 : s.m === 'fall' ? G : p.a;
        const v0 = s.m === 'fall' ? 0 : p.v0;
        const tEnd = s.m === 'fall' ? Math.sqrt((2 * p.h) / G) : 8;
        const tc = Math.min(t, tEnd);
        const xf = (u: number) => v0 * u + 0.5 * a * u * u;
        const vf = (u: number) => v0 + a * u;
        if (s.m === 'fall') {
          // ống Newton đã hút chân không: bi thép và lông chim rơi cạnh nhau; thước bên trái chia theo độ cao rơi
          const k = 160 / p.h;
          const y = Math.min(40 + xf(tc) * k, 200);
          out.push({t: 'rect', x: 40, y: 34, w: 12, h: 172, rx: 2, fill: '#F2E3B3', grad: ['#F8EDC8', '#E3CF91'], gdir: 'h', stroke: '#B79E55', sw: 0.8});
          for (let i = 0; i <= 8; i++) out.push(ln(40, 40 + i * 20, i % 2 ? 45 : 48, 40 + i * 20, {stroke: '#5A4A1E', w: i % 2 ? 0.7 : 1.1}));
          for (let i = 0; i <= 4; i++) out.push(txt(34, 44 + i * 40, f1((p.h * i) / 4, p.h < 8 ? 1 : 0), {size: 10, fill: '#78716C', anchor: 'end'}));
          out.push({t: 'rect', x: 62, y: 26, w: 92, h: 190, rx: 14, fill: '#EAF3FB', grad: ['#D3E4F3', '#F7FBFE', '#E3EEF8', '#C4D8EA'], gdir: 'h', stroke: '#6E8FB0', sw: 2, o: 0.92});
          out.push({t: 'rect', x: 58, y: 20, w: 100, h: 10, rx: 3, fill: '#5B616B', grad: ['#8E96A1', '#4A4F58']}, {t: 'rect', x: 58, y: 212, w: 100, h: 10, rx: 3, fill: '#5B616B', grad: ['#8E96A1', '#4A4F58']}, {t: 'path', d: 'M70 40 V200', stroke: '#FFFFFF', w: 3, o: 0.8});
          out.push(dot(88, y - 10, 10, STEEL), {t: 'path', d: `M128 ${y - 24} q9 6 2 22 q-3 -1 -2 -6 q-6 2 -8 -2 q4 -6 8 -14 Z`, fill: '#F5F1E6', stroke: '#8A8478', w: 1}, ln(129, y - 22, 130, y - 3, {stroke: '#8A8478', w: 0.8}));
          out.push(txt(100, 16, 'bi thép', {size: 10, anchor: 'end'}), txt(112, 16, 'lông chim', {size: 10, anchor: 'start'}));
          const vLen = Math.min(46, vf(tc) * 1.6);
          if (vLen > 1.5) out.push(vec(176, y - 10, 176, y - 10 + vLen, C.red, 2.4), txt(184, y, 'v', {size: 12, fill: C.red, bold: true, anchor: 'start'}));
          out.push(txt(250, 190, `đã rơi ${f2(xf(tc))} m`, {size: 12, anchor: 'start'}), txt(250, 172, 'ống đã hút chân không', {size: 11, fill: C.grey, anchor: 'start'}));
        } else {
          const xs = Array.from({length: 41}, (_, i) => xf((8 * i) / 40));
          const lo = Math.min(...xs, 0);
          const hi = Math.max(...xs, 1);
          const X = (x: number) => 70 + ((x - lo) / (hi - lo)) * 400;
          const cx = X(xf(tc));
          // đường ray có thước chia theo mét; xe lăn thật (bánh quay theo quãng đường); mũi tên vận tốc và gia tốc đặt trên nóc xe
          out.push(...ground(40, 520, 150, false, 7), ...ruler(70, 470, 157, 20, (i) => (i % 5 === 0 ? f1(lo + ((hi - lo) * i) / 20, hi - lo < 20 ? 1 : 0) : null)));
          out.push(ln(X(0), 96, X(0), 150, {stroke: C.grey, dash: '3 3', w: 1}), txt(X(0), 90, 'gốc O', {size: 10, fill: C.grey}));
          out.push(...cart(cx - 24, 150, 48, 20, C.blue, cx));
          const vLen = Math.max(-56, Math.min(56, vf(tc) * 5.6));
          if (Math.abs(vLen) > 1.5) out.push(vec(cx, 108, cx + vLen, 108, C.red, 2.6), txt(cx + vLen + (vLen > 0 ? 8 : -8), 104, 'v', {size: 12, fill: C.red, bold: true}));
          out.push(...speedKnob(70, 24, 12, [-10, -5, 0, 5, 10], p.v0, 'v₀', C.red)); // bảng phấn: kéo nút trên thước vận tốc
          const aLen = Math.max(-50, Math.min(50, a * 9));
          if (Math.abs(aLen) > 1.5) out.push(vec(cx, 84, cx + aLen, 84, C.green, 2), txt(cx + aLen + (aLen > 0 ? 8 : -8), 80, 'a', {size: 12, fill: C.green, bold: true}));
        }
        out.push(...miniGraph(40, 230, 220, 90, (u) => xf(Math.min(u, tEnd)), 0, tEnd, C.blue, 'd(t)', tc), ...miniGraph(300, 230, 220, 90, (u) => vf(Math.min(u, tEnd)), 0, tEnd, C.red, 'v(t)', tc));
        return out;
      },
      readouts: [
        {label: 'Vận tốc tức thời v(t)', value: (p, t, s) => `${f2((s.m === 'fall' ? 0 : p.v0) + (s.m === 'uniform' ? 0 : s.m === 'fall' ? G : p.a) * Math.min(t, s.m === 'fall' ? Math.sqrt((2 * p.h) / G) : 8))} m/s`},
        {label: 'Độ dịch chuyển d(t)', value: (p, t, s) => {
          const a = s.m === 'uniform' ? 0 : s.m === 'fall' ? G : p.a;
          const v0 = s.m === 'fall' ? 0 : p.v0;
          const u = Math.min(t, s.m === 'fall' ? Math.sqrt((2 * p.h) / G) : 8);
          return `${f2(v0 * u + 0.5 * a * u * u)} m`;
        }},
        {label: 'Thời gian rơi · vận tốc chạm đất', when: ['m', ['fall']], value: (p) => `${f2(Math.sqrt((2 * p.h) / G))} s · ${f2(Math.sqrt(2 * G * p.h))} m/s`},
      ],
      note: 'Độ dốc đồ thị d–t là vận tốc; độ dốc đồ thị v–t là gia tốc; diện tích dưới đồ thị v–t là độ dịch chuyển. Rơi tự do: g ≈ 9,8 m/s² với mọi vật khi bỏ qua sức cản.',
    },
  },

  PHYS_RELATIVE_VELOCITY: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Tổng hợp vận tốc: thuyền qua sông',
    question: 'Trước khi lái: em đoán muốn qua sông nhanh nhất thì mũi thuyền hướng thế nào? Sau khi thử: ghi thời gian qua sông và quãng trôi em đọc được ở ba góc lái. Một bạn nói "muốn tới đúng bến đối diện thì cứ lái thẳng vuông góc bờ" — số liệu nào của em bác bỏ?',
    keywords: /thuyen qua song|tong hop van toc|van toc tuong doi|cong thuc cong van toc|van toc keo theo/,
    examples: ['tổng hợp vận tốc', 'công thức cộng vận tốc', 'vận tốc kéo theo'],
    data: {
      viewBox: [560, 320],
      flat: true,
      grip: {key: 'th', name: 'mũi thuyền', release: 'play', at: (p) => [90 + 60 * Math.sin(rad(p.th)), 270 - 60 * Math.cos(rad(p.th))], show: (p) => [90 + 26 * Math.sin(rad(p.th)), 270 - 26 * Math.cos(rad(p.th))]},
      sliders: [
        {key: 'vb', label: 'Vận tốc thuyền so với nước', unit: 'm/s', min: 1, max: 10, step: 0.5, value: 5},
        {key: 'vr', label: 'Vận tốc dòng nước', unit: 'm/s', min: 0, max: 8, step: 0.5, value: 3},
        {key: 'th', label: 'Góc lái so với phương vuông góc bờ (+ xuôi dòng)', unit: '°', min: -70, max: 70, step: 1, value: 0},
        {key: 'W', label: 'Chiều rộng sông', unit: 'm', min: 50, max: 200, step: 10, value: 100},
      ],
      time: {max: 10, label: 'Tiến trình qua sông (rút gọn)', unit: 's'},
      draw: (p, t) => {
        const d = boatDynamics(p.vb, p.vr, p.th, p.W);
        // tỉ lệ chung cho cả hai chiều, chọn để sông (chiều dọc, 230 px) và quãng trôi (chiều ngang, 420 px) đều nằm trong khung;
        // trước đây chỉ xét chiều ngang nên sông rộng 200 m tràn khỏi khung, không thấy bờ bên kia
        // chừa chỗ cho mũi tên vận tốc dòng nước ở mép phải
        const sv = Math.min(9, 60 / Math.max(p.vb, p.vr, 1));
        const k = Math.min(1.5, 230 / p.W, (400 - p.vr * sv) / Math.max(Math.abs(d.drift), 1));
        const y0 = 270;
        const y1 = y0 - p.W * k;
        const x0 = 90;
        const f = Math.min(1, t / 10);
        const bx = Math.max(40, Math.min(520, x0 + d.drift * k * f));
        const by = y0 - p.W * k * f;
        // sông nhìn từ trên: nước có vệt bọt trôi theo dòng (nhanh chậm theo vận tốc dòng), hai bờ cỏ, bến xuất phát và bến đối diện
        const out: Shape[] = [
          {t: 'rect', x: 40, y: y1 - 16, w: 480, h: 16, fill: '#7FB069', grad: ['#9CC98A', '#6FA35A']},
          {t: 'rect', x: 40, y: y0, w: 480, h: 16, fill: '#7FB069', grad: ['#8FBE7B', '#6FA35A']},
          {t: 'rect', x: 40, y: y1, w: 480, h: y0 - y1, fill: '#BFDDF5', grad: ['#A9D0F0', '#CFE6F8', '#A9D0F0']},
          ln(40, y1, 520, y1, {stroke: '#4E7F3C', w: 2}),
          ln(40, y0, 520, y0, {stroke: '#4E7F3C', w: 2}),
        ];
        for (let i = 0; i < 14; i++) {
          const yy = y1 + 10 + ((y0 - y1 - 20) * ((i * 37) % 14)) / 13;
          const xx = 40 + ((((i * 71) % 460) + t * p.vr * 6) % 460);
          if (p.vr > 0) out.push(ln(xx, yy, xx + 10 + p.vr * 2, yy, {stroke: '#FFFFFF', w: 1.4, o: 0.75}));
        }
        out.push(ln(x0, y0, Math.max(40, Math.min(520, x0 + d.drift * k)), y1, {stroke: C.grey, dash: '5 4', w: 1.4}), ln(x0, y0, x0, y1, {stroke: C.grey, dash: '2 4', w: 1}));
        out.push(box(x0 - 9, y0 - 2, 18, 8, WOOD), box(x0 - 9, y1 - 6, 18, 8, WOOD), txt(x0 - 14, y0 + 13, 'bến A', {size: 10, anchor: 'end'}), txt(x0 - 26, y1 - 6, 'bến đối diện', {size: 10, anchor: 'end'}));
        out.push(...boatTop(bx, by, Math.atan2(-p.vb * Math.cos(rad(p.th)), p.vb * Math.sin(rad(p.th))), 30));
        const s = sv;
        const vbx = p.vb * Math.sin(rad(p.th)) * s;
        const vby = -p.vb * Math.cos(rad(p.th)) * s;
        out.push(vec(bx, by, bx + vbx, by + vby, C.blue, 2.4), vec(bx, by, bx + p.vr * s, by, C.purple, 2.4), vec(bx, by, bx + vbx + p.vr * s, by + vby, C.red, 3));
        out.push(txt(Math.max(14, bx + vbx / 2 - 12), by + vby / 2, 'v⃗₁₂', {fill: C.blue, size: 11}), txt(bx + p.vr * s / 2, by + 14, 'v⃗₂₃', {fill: C.purple, size: 11}), txt(bx + (vbx + p.vr * s) / 2 + 12, by + vby / 2 - 6, 'v⃗₁₃', {fill: C.red, size: 11}));
        return out;
      },
      readouts: [
        {label: 'Vận tốc so với bờ |v₁₃|', value: (p) => `${f2(boatDynamics(p.vb, p.vr, p.th, p.W).speed)} m/s`},
        {label: 'Thời gian qua sông', value: (p) => `${f1(boatDynamics(p.vb, p.vr, p.th, p.W).T)} s`},
        {label: 'Bị trôi xuôi dòng', value: (p) => `${f1(boatDynamics(p.vb, p.vr, p.th, p.W).drift)} m`},
        {label: 'Góc để sang đúng điểm đối diện', value: (p) => (p.vr === 0 ? `0° ${HIDE}(nước lặng: lái thẳng)` : p.vr < p.vb ? `${f1(-deg(Math.asin(p.vr / p.vb)))}° ${HIDE}(ngược dòng)` : 'không thể: thuyền phải nhanh hơn dòng nước')},
      ],
      note: 'v⃗₁₃ = v⃗₁₂ + v⃗₂₃ (thuyền–bờ = thuyền–nước + nước–bờ). Thành phần vuông góc bờ quyết định thời gian qua sông.',
    },
  },

  PHYS_MEASUREMENT_ERROR: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Sai số phép đo',
    question: 'Trước khi đo: em đoán tăng số lần đo thì sai số ngẫu nhiên và sai số dụng cụ đổi thế nào? Sau khi thử: ghi ΔA của em với 3 lần và 10 lần đo. Bạn em nói "đo thật nhiều lần thì sai số về 0" — thành phần nào trong ΔA của em không giảm, vì sao?',
    keywords: /sai so phep do|sai so dung cu|sai so ngau nhien|sai so he thong|do nhieu lan (?:lay )?gia tri trung binh|do chia nho nhat/,
    examples: ['sai số phép đo', 'sai số dụng cụ và sai số ngẫu nhiên', 'đo nhiều lần lấy giá trị trung bình'],
    data: {
      viewBox: [560, 310],
      flat: true,
      grip: {key: 'n', name: 'thanh gỗ', at: (p) => [40 + 14 * p.n, 48], show: () => [160, 48]},
      sliders: [
        {key: 'n', label: 'Số lần đo', min: 3, max: 30, step: 1, value: 8},
        {key: 'res', label: 'Độ chia nhỏ nhất', unit: 'cm', min: 0.01, max: 0.5, step: 0.01, value: 0.1},
        {key: 'sd', label: 'Dao động ngẫu nhiên khi đo', unit: 'cm', min: 0, max: 0.4, step: 0.01, value: 0.15},
      ],
      draw: (p) => {
        const n = Math.round(p.n);
        const vals = measurements(10, p.res, n, p.sd);
        const raw = measurementsRaw(10, n, p.sd)[n - 1];
        const st = measureStats(vals, p.res);
        // trên: dụng cụ thật đang đo lần thứ n (thước kẻ / thước kẹp + kính lúp); dưới trái: các lần đo xếp chồng trên trục số
        const out: Shape[] = [...measureInstrument(raw, p.res), txt(30, 22, `Lần đo thứ ${n}: vật dài thật 10 cm, mép vật lệch ngẫu nhiên khi đặt / nhìn`, {size: 11, fill: C.grey, anchor: 'start'})];
        const X = (v: number) => 180 + (v - 10) * 250;
        const ay = 262;
        out.push(ln(30, ay, 330, ay, {stroke: C.ink, w: 1.4}), ln(X(10), ay - 20, X(10), ay + 8, {stroke: C.green, w: 2.5}));
        // chú giải ở góc trên trục (không đè lên dải ΔA)
        out.push(ln(250, ay - 104, 264, ay - 104, {stroke: C.green, w: 2.5}), txt(268, ay - 100, 'giá trị đúng', {size: 10, fill: C.green, anchor: 'start'}), ln(250, ay - 88, 264, ay - 88, {stroke: C.red, w: 2}), txt(268, ay - 84, 'trung bình Ā', {size: 10, fill: C.red, anchor: 'start'}));
        for (let v = 9.4; v <= 10.61; v += 0.2) out.push(ln(X(v), ay - 4, X(v), ay + 4, {stroke: C.ink}), tick(X(v), ay + 16, f1(v)));
        const counts = new Map<number, number>();
        vals.forEach((v) => {
          const key = Math.round(v * 1000);
          const c = counts.get(key) ?? 0;
          counts.set(key, c + 1);
          out.push(dot(Math.max(30, Math.min(330, X(v))), ay - 9 - Math.min(c, 8) * 9, 3.8, C.blue));
        });
        out.push(ln(X(st.mean), ay - 96, X(st.mean), ay + 6, {stroke: C.red, w: 2}), txt(X(st.mean), ay - 101, 'Ā', {fill: C.red, bold: true}));
        const b0 = Math.max(30, X(st.mean - st.total));
        out.push(box(b0, ay + 22, Math.min(330, X(st.mean + st.total)) - b0, 9, 'rgba(234,88,12,0.3)', C.orange), txt(Math.min(330, X(st.mean + st.total)) + 6, ay + 30, 'A = Ā ± ΔA', {size: 10, fill: C.orange, anchor: 'start'}));
        return out;
      },
      readouts: [
        {label: 'Trung bình Ā', value: (p) => `${f3(measureStats(measurements(10, p.res, Math.round(p.n), p.sd), p.res).mean)} cm`},
        {label: 'ΔA (trung bình |Aᵢ − Ā|) · sai số dụng cụ', value: (p) => `${f3(measureStats(measurements(10, p.res, Math.round(p.n), p.sd), p.res).dA)} · ${f3(p.res / 2)} cm`},
        {label: 'Sai số tuyệt đối toàn phần ΔA', value: (p) => `${f3(measureStats(measurements(10, p.res, Math.round(p.n), p.sd), p.res).total)} cm`},
        {label: 'Sai số tỉ đối δ', value: (p) => `${f2(100 * measureStats(measurements(10, p.res, Math.round(p.n), p.sd), p.res).rel)} %`},
      ],
      note: 'Kết quả viết A = Ā ± ΔA. Tăng số lần đo giảm sai số ngẫu nhiên; muốn giảm sai số dụng cụ phải dùng dụng cụ có độ chia nhỏ hơn.',
    },
  },

  PHYS_FORCE_COMPOSITION: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Tổng hợp, phân tích lực và cân bằng của ba lực',
    question: 'Trước khi đổi góc: em đoán hợp lực của F₁, F₂ lớn nhất và nhỏ nhất ở góc nào? Sau khi thử: ghi hợp lực em đọc được ở 0°, 90°, 180°. Một bạn treo vật bằng hai dây và nói "dây càng xòe rộng càng đỡ căng" — lực căng em đọc được khi tăng góc dây ủng hộ hay bác bỏ?',
    keywords: /tong hop luc|phan tich luc|quy tac hinh binh hanh luc|can bang cua (?:vat|chat diem) (?:chiu tac dung cua )?ba luc|luc can day treo|hop luc cua hai luc/,
    examples: ['tổng hợp lực', 'phân tích lực', 'cân bằng của vật chịu tác dụng của ba lực', 'hợp lực của hai lực'],
    data: {
      viewBox: [560, 320],
      flat: true,
      grip: {
        // gốc lực dời theo góc tù nên tay tính theo gốc cố định, vòng cam bám ngọn F₂ đang vẽ
        key: 'a', key2: 'F2', name: 'ngọn F₂', when: ['mode', ['sum']], at: (p) => [200 + 9 * p.F2 * Math.cos(rad(p.a)), 190 - 9 * p.F2 * Math.sin(rad(p.a))],
        show: (p) => {
          const x = 9 * p.F2 * Math.cos(rad(p.a));
          return [Math.max(150, 40 - x) + x, 190 - 9 * p.F2 * Math.sin(rad(p.a))];
        },
        alt: [
          {key: 'al', name: 'đầu dây trái', when: ['mode', ['balance']], at: (p) => [280 - 2.6 * p.al, 40], show: (p) => [Math.max(46, 280 - 156 * Math.tan(rad(p.al))), 190 - (280 - Math.max(46, 280 - 156 * Math.tan(rad(p.al)))) / Math.tan(rad(p.al))]},
          {key: 'b', name: 'đầu dây phải', when: ['mode', ['balance']], at: (p) => [280 + 2.6 * p.b, 40], show: (p) => [Math.min(514, 280 + 156 * Math.tan(rad(p.b))), 190 - (Math.min(514, 280 + 156 * Math.tan(rad(p.b))) - 280) / Math.tan(rad(p.b))]},
        ],
      },
      choices: [{key: 'mode', label: 'Bài toán', value: 'sum', options: [['sum', 'Tổng hợp hai lực'], ['balance', 'Vật treo bằng hai dây']]}],
      sliders: [
        {key: 'F1', label: 'F₁ hoặc trọng lượng P', unit: 'N', min: 1, max: 20, step: 0.5, value: 10},
        {key: 'F2', label: 'F₂ (khi tổng hợp)', unit: 'N', min: 1, max: 20, step: 0.5, value: 8, when: ['mode', ['sum']]},
        {key: 'a', label: 'Góc giữa F₁ và F₂', unit: '°', min: 0, max: 180, step: 1, value: 60, when: ['mode', ['sum']]},
        {key: 'al', label: 'Góc dây trái so với phương thẳng đứng', unit: '°', min: 5, max: 85, step: 1, value: 60, when: ['mode', ['balance']]},
        {key: 'b', label: 'Góc dây phải so với phương thẳng đứng', unit: '°', min: 5, max: 85, step: 1, value: 40, when: ['mode', ['balance']]},
      ],
      draw: (p, _t, s) => {
        const out: Shape[] = [];
        if (s.mode === 'sum') {
          const k = 9;
          const ox = Math.max(150, 40 - p.F2 * k * Math.cos(rad(p.a))); // góc tù, F₂ dài: dời gốc sang phải cho F₂ khỏi ra ngoài khung
          const oy = 190;
          const e1: [number, number] = [ox + p.F1 * k, oy];
          const e2: [number, number] = [ox + p.F2 * k * Math.cos(rad(p.a)), oy - p.F2 * k * Math.sin(rad(p.a))];
          const r: [number, number] = [e1[0] + e2[0] - ox, e1[1] + e2[1] - oy];
          // bảng lực: tấm gỗ có lưới 2 N một ô, thước đo góc quanh chốt, vòng nhẫn bị hai dây kéo
          out.push({t: 'rect', x: 14, y: 12, w: 532, h: 296, fill: '#E9DBBE', grad: ['#F3E9D2', '#DCC9A2'], stroke: '#A98B5B', sw: 3, rx: 10});
          for (let x = ox % 18; x < 540; x += 18) if (x > 20) out.push(ln(x, 18, x, 302, {stroke: '#C9B58C', w: 0.6}));
          for (let y = oy % 18; y < 300; y += 18) if (y > 20) out.push(ln(20, y, 540, y, {stroke: '#C9B58C', w: 0.6}));
          const ray = (deg_: number, q: number): [number, number] => [ox + q * Math.cos(rad(deg_)), oy - q * Math.sin(rad(deg_))];
          for (let d = 0; d <= 180; d += 10) out.push(ln(...ray(d, d % 30 ? 47 : 43), ...ray(d, 52), {stroke: '#8A6F45', w: d % 30 ? 0.8 : 1.3}));
          out.push(poly(Array.from({length: 37}, (_, i) => ray(i * 5, 52)), {stroke: '#8A6F45', w: 1, close: false}));
          if (p.a > 0) out.push(poly([[ox, oy], ...Array.from({length: 19}, (_, i) => ray((p.a * i) / 18, 30))], {fill: C.gold, o: 0.35, close: true}));
          out.push(poly([e1, r, e2], {fill: C.green, o: 0.08, close: true, aid: true}), poly([e1, r, e2], {aid: true, stroke: '#6E6248', dash: '5 4', w: 1.4, close: false}));
          const F = resultant(p.F1, p.F2, p.a);
          const L = forceLayer(out, 560, 320);
          const way = (e: [number, number]): [number, number] => { const z = Math.hypot(e[0] - ox, e[1] - oy) || 1; return [(e[0] - ox) / z, (e[1] - oy) / z]; };
          L.force([ox, oy], way(r), F * k, `F = ${f1(F)} N`, C.green);
          L.force([ox, oy], way(e1), p.F1 * k, `F₁ = ${f1(p.F1)} N`, C.blue);
          L.force([ox, oy], way(e2), p.F2 * k, `F₂ = ${f1(p.F2)} N`, C.red);
          if (p.a > 0) L.note(`${f1(p.a, 0)}°`, [ray(p.a / 2, 41), ray(p.a / 2, 66), ray(p.a * 0.75, 66), ray(p.a * 0.25, 66), [ox + 34, oy + 14], [ox - 34, oy + 14]], '#5C4A1C', 12);
          out.push(ring(ox, oy, 9, '#6F7783', 3.4), dot(ox, oy, 3.5, '#3D424A'));
          L.done();
        } else {
          const aL = p.al;
          const [T1, T2] = tensions(p.F1, aL, p.b);
          const px = 280;
          const py = 190;
          const top = 34;
          // hai dây đi từ nút buộc tới trần theo ĐÚNG góc so với phương thẳng đứng (dây dài quá khung thì cắt ở mép, góc vẫn giữ)
          const ax = Math.max(46, px - (py - top) * Math.tan(rad(aL)));
          const bx = Math.min(514, px + (py - top) * Math.tan(rad(p.b)));
          const ay = py - (px - ax) / Math.tan(rad(aL));
          const by = py - (bx - px) / Math.tan(rad(p.b));
          // dây xòe quá trần thì buộc vào cột hai bên, không để đầu dây lơ lửng
          for (const [x, y] of [[ax - 9, ay], [bx, by]]) if (y > top + 8) out.push({t: 'rect', x, y: top, w: 9, h: y - top + 14, rx: 2, fill: '#6B5136', grad: ['#8A6B49', '#5A4430'], gdir: 'h', stroke: '#3E2F20', sw: 1});
          out.push(...beam(40, 520, top, 12), ln(ax, ay, px, py, {stroke: '#7A5C3A', w: 2.4}), ln(bx, by, px, py, {stroke: '#7A5C3A', w: 2.4}), ln(px, py, px, py + 14, {stroke: '#7A5C3A', w: 2.4}));
          out.push(ln(px, py - 62, px, py, {stroke: C.grey, dash: '3 3', w: 1}), txt(px - 50, py + 18, `dây trái ${f1(aL, 0)}°`, {size: 10, fill: C.blue, anchor: 'end'}), txt(px + 72, py + 18, `dây phải ${f1(p.b, 0)}°`, {size: 10, fill: C.red, anchor: 'start'}));
          const mw = 30 + p.F1 * 1.2;
          const mh = 22 + p.F1 * 1.1;
          out.push(...mass(px, py + 8, mw, mh, BRASS), dot(px, py, 3.5, '#4A4F58'));
          const s2 = Math.min(5, 150 / Math.max(T1, T2), 62 / p.F1); // ba lực cùng một tỉ lệ
          const d1x = -Math.sin(rad(aL));
          const d1y = -Math.cos(rad(aL));
          const L = forceLayer(out, 560, 320);
          L.force([px, py], [d1x, d1y], T1 * s2, 'T₁', C.blue, undefined, 34);
          L.force([px, py], [Math.sin(rad(p.b)), -Math.cos(rad(p.b))], T2 * s2, 'T₂', C.red, undefined, 34);
          L.force([px, py + 20 + mh], [0, 1], p.F1 * s2, 'P', C.green);
          L.done();
        }
        return out;
      },
      readouts: [
        {label: 'Hợp lực |F| = √(F₁² + F₂² + 2F₁F₂cos α)', when: ['mode', ['sum']], value: (p) => `${f2(resultant(p.F1, p.F2, p.a))} N`},
        {label: 'Lực căng T₁ · T₂', when: ['mode', ['balance']], value: (p) => {
          const [t1, t2] = tensions(p.F1, p.al, p.b);
          return `${f2(t1)} · ${f2(t2)} N`;
        }},
      ],
      tell: (p, _t, s) => {
        if (s.mode === 'sum') {
          const [F, big] = [resultant(p.F1, p.F2, p.a), Math.max(p.F1, p.F2)];
          if (p.a < 3) return 'Hai lực cùng kéo vòng nhẫn về một phía nên cộng dồn vào nhau. Kéo như thế chẳng khác một lực duy nhất mạnh bằng cả hai gộp lại.';
          if (p.a > 177) return F < 0.05 ? 'Hai lực mạnh bằng nhau kéo về hai phía ngược nhau, như kéo co bất phân thắng bại. Chúng khử hết nhau, vòng nhẫn đứng yên.' : 'Hai lực kéo về hai phía ngược nhau nên khử bớt nhau. Phần còn dư kéo vòng nhẫn về phía lực mạnh hơn.';
          return `Hai lực kéo vòng nhẫn về hai hướng khác nhau, vòng nhẫn bị kéo theo hướng nằm giữa${Math.abs(p.F1 - p.F2) < 0.1 ? ', chia đôi góc' : ', ngả về phía lực mạnh hơn'}. ${F > big + 0.05 ? 'Hợp lực mạnh hơn từng lực, nhưng yếu hơn hai lực gộp lại.' : 'Hợp lực không mạnh hơn nổi lực lớn, vì hai lực đã khử nhau khá nhiều.'}`;
        }
        const [t1, t2] = tensions(p.F1, p.al, p.b);
        const over = Math.max(t1, t2) > 1.02 * p.F1 ? 'đã hơn cả trọng lượng của vật' : 'vẫn kém trọng lượng của vật';
        return Math.abs(p.al - p.b) < 0.5 ? `Vật treo đứng yên, hai dây xòe đều hai bên nên căng như nhau. Sức căng mỗi dây ${over}.` : `Vật treo đứng yên nhưng hai dây căng khác nhau. Dây bên ${p.al < p.b ? 'trái' : 'phải'} dốc đứng hơn nên gánh nhiều hơn, sức căng của nó ${over}.`;
      },
      note: 'Hai lực cùng hướng cho hợp lực lớn nhất F₁ + F₂, ngược hướng cho nhỏ nhất |F₁ − F₂|. Vật treo cân bằng khi T⃗₁ + T⃗₂ + P⃗ = 0.',
    },
  },

  PHYS_MOMENT_LEVER: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Moment lực, đòn bẩy và điều kiện cân bằng',
    question: 'Trước khi đặt vật: em đoán vật nặng gấp đôi phải đặt ở đâu để đòn bẩy cân bằng? Sau khi thử: ghi m₁, d₁, m₂, d₂ của em lúc cân bằng và moment hai bên. Bạn em nói "hai bên cân bằng khi khối lượng bằng nhau" — bộ số nào của em bác bỏ?',
    keywords: /moment luc|don bay|dieu kien can bang cua vat (?:co )?truc quay|ngau luc|quy tac moment|trong tam cua vat/,
    examples: ['moment lực', 'đòn bẩy', 'điều kiện cân bằng của vật có trục quay', 'ngẫu lực'],
    data: {
      viewBox: [560, 300],
      grip: {key: 'd2'},
      sliders: [
        {key: 'm1', label: 'Vật trái m₁', unit: 'kg', min: 0, max: 100, step: 0.5, value: 4},
        {key: 'd1', label: 'Cách điểm tựa d₁', unit: 'm', min: 0.1, max: 4, step: 0.1, value: 2},
        {key: 'm2', label: 'Vật phải m₂', unit: 'kg', min: 0, max: 100, step: 0.5, value: 2},
        {key: 'd2', label: 'Cách điểm tựa d₂', unit: 'm', min: 0.1, max: 4, step: 0.1, value: 4},
      ],
      draw: (p) => {
        // thanh vẽ ĐÚNG theo hai cánh tay đòn đã cho: hai vật treo ở hai đầu (cách điểm tựa d₁, d₂), tỉ lệ tự co giãn theo độ dài;
        // trước đây thanh luôn dài 8,8 m nên "50 cm, 80 cm" thành hai vật treo sát giữa thanh
        const g = leverGeometry(p);
        const {cx, cy, k, ang, groundY} = g;
        const ux = Math.cos(rad(ang));
        const uy = Math.sin(rad(ang));
        const r = (d: number) => [cx + d * k * ux, cy + d * k * uy];
        const L = r(-g.left);
        const R = r(g.right);
        const out: Shape[] = [...groundShadow(cx, groundY + 6, 40, 5)];
        // giá đỡ: cột đứng PHÍA SAU thanh, chốt quay ở điểm tựa (vật treo gần điểm tựa không đâm vào giá)
        out.push({t: 'rect', x: cx - 4, y: cy, w: 8, h: groundY - cy, rx: 2, fill: '#8E96A1', grad: ['#7D8591', '#C9CED6', '#7D8591'], gdir: 'h'});
        out.push({t: 'rect', x: cx - 38, y: groundY - 8, w: 76, h: 9, rx: 2, fill: '#4A4F58', grad: ['#6F7783', '#3D424A']});
        out.push(ln(40, groundY + 1, 520, groundY + 1, {stroke: '#CFC9BC', w: 1.5}));
        out.push(poly([[L[0] + uy * 6, L[1] - ux * 6], [R[0] + uy * 6, R[1] - ux * 6], [R[0] - uy * 6, R[1] + ux * 6], [L[0] - uy * 6, L[1] + ux * 6]], {fill: WOOD, grad: [shadeHex(WOOD, 0.35), WOOD, shadeHex(WOOD, -0.3)], stroke: shadeHex(WOOD, -0.5), w: 1}));
        // vạch chia theo bước dễ đọc (1 cm … 1 m) tùy độ dài thanh
        for (let d = -Math.floor(g.left / g.tick) * g.tick; d <= g.right + 1e-9; d += g.tick) {
          const q = r(d);
          const major = Math.abs(Math.round(d / g.tick) % 5) === 0;
          out.push(ln(q[0] + uy * 6, q[1] - ux * 6, q[0] + uy * (major ? 0 : 3), q[1] - ux * (major ? 0 : 3), {stroke: '#5A3F1E', w: major ? 1.2 : 0.7}));
        }
        out.push(dot(cx, cy, 5, '#4A4F58'), dot(cx, cy, 2, '#E6E2D8'));
        // kích thước d₁, d₂ ghi phía trên thanh
        const dimLine = (a: number, b: number, lab: string, col: string) => {
          const pa = r(a);
          const pb = r(b);
          const off = 22;
          const A = [pa[0] + uy * off, pa[1] - ux * off];
          const B = [pb[0] + uy * off, pb[1] - ux * off];
          out.push(ln(A[0], A[1], B[0], B[1], {stroke: col, w: 1.2}), ln(A[0], A[1] - 4, A[0], A[1] + 4, {stroke: col, w: 1.2}), ln(B[0], B[1] - 4, B[0], B[1] + 4, {stroke: col, w: 1.2}));
          out.push(txt((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 6, lab, {size: 11, bold: true, fill: col}));
        };
        dimLine(-p.d1, 0, `d₁ = ${lenLabel(p.d1)}`, '#2459C9');
        dimLine(0, p.d2, `d₂ = ${lenLabel(p.d2)}`, '#8A5A12');
        const hang = (q: number[], m: number, sz: {w: number; h: number}, col: string, lab: string) => {
          if (m <= 0) return;
          // số kg ghi trên thân quả cân (quả cân chạm sàn thì chữ đặt dưới sẽ đè vạch sàn)
          out.push(ln(q[0], q[1] + 5, q[0], q[1] + LEVER_STRING, {stroke: '#4A4F58', w: 1.6}), ...mass(q[0], q[1] + LEVER_STRING - 2, sz.w, sz.h, col), txt(q[0], q[1] + LEVER_STRING + sz.h * 0.62 + 4, lab, {size: sz.w < 40 ? 9.5 : 11, bold: true}));
        };
        hang(r(-p.d1), p.m1, g.size1, '#4F7BD9', kg(p.m1, 1));
        hang(r(p.d2), p.m2, g.size2, BRASS, kg(p.m2, 1));
        const q2 = r(p.d2);
        out.push(gripMark(q2[0], q2[1] + LEVER_STRING + g.size2.h / 2)); // bảng phấn: cầm quả cân phải dời dọc thanh
        const M = g.M;
        out.push(txt(280, 24, Math.abs(M) < 0.05 ? 'CÂN BẰNG' : M > 0 ? 'quay ngược chiều kim đồng hồ' : 'quay cùng chiều kim đồng hồ', {size: 13, bold: true, fill: Math.abs(M) < 0.05 ? C.green : C.red}));
        if (g.resting) out.push(txt(280, 42, 'đầu nặng hơn đã chạm sàn', {size: 10.5, fill: '#78716C'}));
        return out;
      },
      readouts: [
        {label: 'Moment bên trái M₁ = m₁g·d₁', value: (p) => `${f1(p.m1 * G * p.d1)} N·m`},
        {label: 'Moment bên phải M₂ = m₂g·d₂', value: (p) => `${f1(p.m2 * G * p.d2)} N·m`},
        {label: 'Moment tổng', value: (p) => `${f1(p.m1 * G * p.d1 - p.m2 * G * p.d2)} N·m`},
        {label: 'd₂ để cân bằng', value: (p) => (p.m2 > 0 ? `${f2((p.m1 * p.d1) / p.m2)} m` : '—')},
      ],
      note: 'Cân bằng khi tổng moment theo chiều kim đồng hồ bằng tổng moment ngược chiều: M = F·d. Đòn bẩy cho lợi về lực khi cánh tay đòn của lực tác dụng dài hơn.',
    },
  },

  PHYS_NEWTON_LAWS: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Định luật II Newton: xe có ma sát và máy Atwood',
    question: 'Trước khi chạy máy Atwood: em đoán hai khối gần bằng nhau thì gia tốc lớn hay nhỏ? Sau khi thử: ghi gia tốc em đọc được với ba cặp m₁, m₂. Một bạn nói "vật nặng hơn rơi nhanh như rơi tự do vì nó nặng" — số liệu nào của em bác bỏ, và hợp lực thật sự là gì?',
    keywords: /dinh luat (?:2|ii|hai) (?:cua )?newton|dinh luat (?:ii|2) niu-?ton|may atwood|\batwood\b|luc ma sat truot/,
    examples: ['định luật II Newton', 'máy Atwood', 'lực ma sát trượt và gia tốc'],
    data: {
      viewBox: [560, 320],
      choices: [{key: 'mode', label: 'Hệ', value: 'cart', options: [['cart', 'Xe kéo trên mặt phẳng ngang'], ['atwood', 'Máy Atwood']]}],
      grip: {key: 'F'},
      sliders: [
        {key: 'F', label: 'Lực kéo F (xe)', unit: 'N', min: 0, max: 60, step: 1, value: 30, when: ['mode', ['cart']]},
        {key: 'm', label: 'Khối lượng xe m (hoặc m₁ ở máy Atwood)', unit: 'kg', min: 1, max: 20, step: 0.5, value: 5},
        {key: 'mu', label: 'Hệ số ma sát μ', min: 0, max: 0.8, step: 0.05, value: 0.2, when: ['mode', ['cart']]},
        {key: 'm2', label: 'm₂ (máy Atwood)', unit: 'kg', min: 1, max: 20, step: 0.5, value: 3, when: ['mode', ['atwood']]},
      ],
      time: {max: 4, label: 'Thời gian', unit: 's'},
      draw: (p, t, s) => {
        const out: Shape[] = [];
        if (s.mode === 'cart') {
          const a = cartAccel(p.F, p.m, p.mu);
          const x = 0.5 * a * t * t;
          const px = cartPx(a, t);
          // xe lăn trên mặt bàn; ma sát vẽ ĐÚNG độ lớn thật: ma sát nghỉ = F khi xe chưa chạy, ma sát trượt = μmg khi xe chạy
          const fms = frictionForce(p.F, p.m, p.mu);
          const k = 1.8; // 60 N (lớn nhất) dài 108 px: hai mũi tên cùng tỉ lệ, luôn nằm trong khung
          out.push(gripMark(px + 96 + p.F * k, 168)); // bảng phấn: cầm đầu dây kéo, kéo xa = lực lớn
          out.push(...ground(40, 520, 200, true), ...cart(px, 200, 90, 34, C.blue, px, kg(p.m, 1)));
          if (p.F > 0) out.push(ln(px + 90, 168, px + 96, 168, {stroke: '#7A5C3A', w: 2}), vec(px + 96, 168, px + 96 + p.F * k, 168, C.green, 3), txt(px + 104 + p.F * k, 164, 'F', {fill: C.green, bold: true}));
          if (fms > 0) out.push(vec(px + 8, 206, px + 8 - fms * k, 206, C.red, 3), txt(px + 8 - (fms * k) / 2, 226, a > 0 ? 'Fms (trượt)' : 'Fms (nghỉ) = F', {fill: C.red, bold: true, size: 11}));
          out.push(txt(280, 270, `v = ${f2(a * t)} m/s    x = ${f2(x)} m`, {size: 12}));
        } else {
          const {a} = atwood(p.m, p.m2);
          const dy = Math.max(-70, Math.min(70, 0.5 * a * t * t * 12));
          const h1 = 16 + p.m * 1.8;
          const h2 = 16 + p.m2 * 1.8;
          out.push(...beam(200, 360, 34, 10), ...pulley(280, 62, 22, 34, dy / 22));
          out.push(ln(258, 62, 258, 150 + dy, {stroke: '#7A5C3A', w: 1.8}), ln(302, 62, 302, 150 - dy, {stroke: '#7A5C3A', w: 1.8}));
          out.push(...mass(258, 148 + dy, 26 + p.m * 1.2, h1, '#4F7BD9'), ...mass(302, 148 - dy, 26 + p.m2 * 1.2, h2, BRASS));
          out.push(txt(222, 170 + dy, `m₁ = ${f1(p.m)} kg`, {size: 11, anchor: 'end'}), txt(338, 170 - dy, `m₂ = ${f1(p.m2)} kg`, {size: 11, anchor: 'start'}));
        }
        return out;
      },
      readouts: [
        {label: 'Gia tốc a', value: (p, _t, s) => `${f2(s.mode === 'cart' ? cartAccel(p.F, p.m, p.mu) : atwood(p.m, p.m2).a)} m/s²`},
        {label: 'Lực ma sát trượt μmg', when: ['mode', ['cart']], value: (p) => `${f1(p.mu * p.m * G)} N`},
        {label: 'Ma sát đang tác dụng', when: ['mode', ['cart']], value: (p) => `${f1(frictionForce(p.F, p.m, p.mu))} N (${cartAccel(p.F, p.m, p.mu) > 0 ? 'ma sát trượt' : 'ma sát nghỉ, bằng lực kéo'})`},
        {label: 'Lực căng dây T', when: ['mode', ['atwood']], value: (p) => `${f2(atwood(p.m, p.m2).T)} N`},
      ],
      note: 'F ≤ μmg thì xe đứng yên (ma sát nghỉ cân bằng). Máy Atwood: a = (m₁ − m₂)g / (m₁ + m₂), T = 2m₁m₂g / (m₁ + m₂).',
    },
  },

  PHYS_SPRING_HOOKE: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Lò xo, định luật Hooke và ghép lò xo',
    question: 'Trước khi ghép: em đoán hai lò xo nối tiếp cứng hơn hay mềm hơn một lò xo? Sau khi thử: ghi k tương đương và độ giãn em đọc được ở ba cách ghép. Bạn em nói "ghép song song thì k giảm một nửa" — số liệu của em bác bỏ thế nào?',
    keywords: /dinh luat hooke|dinh luat huc|\bhooke\b|do cung cua lo xo|ghep lo xo|bien dang cua lo xo|luc dan hoi cua lo xo/,
    examples: ['định luật Hooke', 'độ cứng của lò xo', 'ghép lò xo nối tiếp song song'],
    data: {
      viewBox: [560, 320],
      choices: [{key: 'mode', label: 'Cách ghép', value: 'single', options: [['single', 'Một lò xo'], ['series', 'Hai lò xo nối tiếp'], ['parallel', 'Hai lò xo song song']]}],
      grip: {key: 'm'},
      sliders: [
        {key: 'k1', label: 'k₁', unit: 'N/m', min: 20, max: 300, step: 10, value: 100},
        {key: 'k2', label: 'k₂', unit: 'N/m', min: 20, max: 300, step: 10, value: 200, when: ['mode', ['series', 'parallel']]},
        {key: 'm', label: 'Khối lượng treo', unit: 'kg', min: 0.1, max: 5, step: 0.1, value: 1},
      ],
      draw: (p, _t, s) => {
        const {top, real, mid, bottom, rest, clipped} = springPose(s.mode, p.k1, p.k2, p.m);
        // giá treo, lò xo cuộn bằng thép, quả cân có móc; thước bên phải đo độ giãn từ vạch "chưa treo vật"
        const out: Shape[] = [...beam(160, 400, top, 10)];
        if (s.mode === 'single') {
          out.push(...coil(280, top, 280, bottom, 9, 11));
        } else if (s.mode === 'parallel') {
          out.push(...coil(240, top, 240, bottom, 9, 10), ...coil(320, top, 320, bottom, 9, 10), {t: 'rect', x: 226, y: bottom - 3, w: 108, h: 6, rx: 2, fill: STEEL, grad: ['#C9CED6', '#6F7783']});
        } else {
          out.push(...coil(280, top, 280, mid, 6, 11), ...coil(280, mid, 280, bottom, 6, 11, '#B08D57'), dot(280, mid, 3.5, '#4A4F58'));
        }
        // cỡ quả cân theo căn bậc ba khối lượng (như đòn bẩy): 5 kg không còn tràn khung
        const {w: mw, h: mh} = leverMassSize(p.m * 2);
        out.push(...mass(280, bottom - 2, mw, mh, BRASS, kg(p.m, 1)), gripMark(280, bottom + mh / 2)); // bảng phấn: kéo quả cân xuống
        out.push(vec(280 + mw / 2 + 14, bottom + 14, 280 + mw / 2 + 14, bottom + 14 + Math.min(40, p.m * G * 1.2), C.red, 2.4), txt(280 + mw / 2 + 26, bottom + 30, 'P', {size: 12, fill: C.red, bold: true}));
        out.push(ln(380, rest, 440, rest, {stroke: C.grey, dash: '3 3', w: 1}), txt(444, rest - 4, 'chưa treo', {size: 10, fill: C.grey, anchor: 'start'}));
        const dlText = `Δl = ${real < 1 ? `${f1(real * 100)} cm` : `${f2(real)} m`}`;
        if (bottom - rest > 6) out.push(ln(410, rest, 410, bottom, {stroke: C.orange, w: 1.6}), ln(403, bottom, 417, bottom, {stroke: C.orange, w: 1.6}), txt(418, Math.max((rest + bottom) / 2 + 4, rest + 14), dlText, {size: 12, fill: C.orange, bold: true, anchor: 'start'}));
        else out.push(txt(418, rest + 16, dlText, {size: 12, fill: C.orange, bold: true, anchor: 'start'}));
        if (clipped) out.push(txt(418, (rest + bottom) / 2 + 20, '(hình thu nhỏ)', {size: 10, fill: C.grey, anchor: 'start'}));
        return out;
      },
      readouts: [
        {label: 'Độ cứng tương đương k', value: (p, _t, s) => `${f1(springEq(s.mode, p.k1, p.k2))} N/m`},
        {label: 'Độ giãn Δl = mg/k', value: (p, _t, s) => `${f2((p.m * G) / springEq(s.mode, p.k1, p.k2))} m`},
        {label: 'Thế năng đàn hồi ½kΔl²', value: (p, _t, s) => `${f2(0.5 * springEq(s.mode, p.k1, p.k2) * ((p.m * G) / springEq(s.mode, p.k1, p.k2)) ** 2)} J`},
      ],
      note: 'Fđh = k·|Δl|. Nối tiếp: 1/k = 1/k₁ + 1/k₂ (mềm hơn). Song song: k = k₁ + k₂ (cứng hơn).',
    },
  },

  PHYS_FLUID_PRESSURE: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Áp suất chất lỏng và lực đẩy Archimedes',
    question: 'Trước khi đổi khối lượng riêng: em đoán vật nổi, lơ lửng hay chìm khi so ρ vật với ρ chất lỏng? Sau khi thử: ghi trạng thái và lực đẩy Archimedes em đọc được với ba cặp số. Một bạn nói "vật chìm sâu hơn thì lực đẩy Archimedes lớn hơn" — kết quả khi em đổi độ sâu nói gì?',
    keywords: /ap suat chat long|luc day archimedes|archimedes|ac[ -]?si[ -]?met|ap suat thuy tinh|vat noi vat chim|khoi luong rieng cua chat long/,
    examples: ['áp suất chất lỏng', 'lực đẩy Archimedes', 'vật nổi vật chìm'],
    data: {
      viewBox: [560, 320],
      grip: {key: 'h'},
      sliders: [
        {key: 'rho', label: 'Khối lượng riêng chất lỏng', unit: 'kg/m³', min: 700, max: 13600, step: 100, value: 1000},
        {key: 'rhoO', label: 'Khối lượng riêng vật', unit: 'kg/m³', min: 200, max: 8000, step: 100, value: 600},
        {key: 'h', label: 'Độ sâu điểm xét', unit: 'm', min: 0, max: 10, step: 0.5, value: 4},
      ],
      draw: (p) => {
        // bể kính; màu chất lỏng theo khối lượng riêng (dầu vàng nhạt → nước xanh → thủy ngân ánh bạc)
        const liq = p.rho < 950 ? '#E9D78A' : p.rho < 2000 ? '#8FC1EA' : p.rho < 9000 ? '#9DB7C9' : '#B9BEC6';
        const out: Shape[] = [
          {t: 'rect', x: 62, y: 90, w: 296, h: 188, fill: liq, grad: [shadeHex(liq, 0.35), liq, shadeHex(liq, -0.25)], o: 0.8},
          {t: 'path', d: 'M62 90 Q210 96 358 90', stroke: '#FFFFFF', w: 1.6, o: 0.9},
          {t: 'path', d: 'M60 60 V280 H360 V60', stroke: '#6E8FB0', w: 3},
          {t: 'path', d: 'M68 70 V268', stroke: '#FFFFFF', w: 3, o: 0.7},
        ];
        const cube = 70;
        const floats = p.rhoO < p.rho;
        const hover = p.rhoO === p.rho; // cân bằng ở mọi độ sâu: vẽ lơ lửng giữa bể, không nằm đáy
        const sub = floats ? p.rhoO / p.rho : 1;
        const top = floats ? 90 - cube * (1 - sub) : hover ? 150 : 280 - cube;
        const body = p.rhoO < 1000 ? WOOD : p.rhoO < 3000 ? '#A8A29E' : '#8E96A1';
        out.push(...block(120, top, cube, cube, body, floats ? 'nổi' : hover ? 'lơ lửng' : 'chìm'));
        // lực đẩy Archimedes hướng LÊN, trọng lực hướng xuống, vẽ cùng tỉ lệ: nổi thì hai mũi tên dài bằng nhau, chìm thì P dài hơn Fₐ
        const W = p.rhoO;
        const FA = p.rho * sub;
        const sc = 56 / Math.max(W, FA);
        const mx = 120 + cube / 2;
        const my = top + cube / 2;
        out.push(vec(mx - 12, my, mx - 12, my - FA * sc, C.green, 3), txt(mx - 26, my - FA * sc + 6, 'Fₐ', {size: 12, fill: C.green, bold: true, anchor: 'end'}), vec(mx + 12, my, mx + 12, my + W * sc, C.red, 3), txt(mx + 26, my + W * sc, 'P', {size: 12, fill: C.red, bold: true, anchor: 'start'}));
        const py = 90 + (p.h / 10) * 188;
        out.push(gripMark(300, py)); // bảng phấn: cầm đầu dò áp suất
        out.push(dot(300, py, 5, C.red), ln(300, 90, 300, py, {stroke: C.red, dash: '3 3'}), txt(310, py + 4, `h = ${f1(p.h)} m`, {size: 11, anchor: 'start', fill: C.red}));
        for (let i = 0; i <= 10; i += 2) out.push(ln(352, 90 + i * 18.8, 360, 90 + i * 18.8, {stroke: '#6E8FB0', w: 1}), txt(366, 94 + i * 18.8, `${i} m`, {size: 10, fill: '#78716C', anchor: 'start'}));
        const bar = Math.min(150, ((p.rho * G * p.h) / (13600 * G * 10)) * 150);
        out.push(box(450, 130, 40, 150, '#FFFFFF', C.light), {t: 'rect', x: 450, y: 280 - bar, w: 40, h: bar, fill: C.red, grad: [shadeHex(C.red, 0.3), C.red], o: 0.75}, txt(470, 298, 'ρgh', {size: 12}), txt(470, 122, `${f1((p.rho * G * p.h) / 1000)} kPa`, {size: 11, bold: true}));
        return out;
      },
      readouts: [
        {label: 'Áp suất tại độ sâu h: p = p₀ + ρgh', value: (p) => `${f1((101325 + p.rho * G * p.h) / 1000)} kPa (ρgh = ${f1((p.rho * G * p.h) / 1000)} kPa)`},
        {label: 'Trạng thái của vật', value: (p) => (p.rhoO < p.rho ? `nổi, ngập ${f1((100 * p.rhoO) / p.rho)} % thể tích` : p.rhoO === p.rho ? 'lơ lửng' : 'chìm')},
        {label: 'Lực đẩy Archimedes lên khối 1 L ngập hoàn toàn', value: (p) => `${f2(p.rho * G * 0.001)} N (trọng lượng ${f2(p.rhoO * G * 0.001)} N)`},
      ],
      note: 'Fₐ = ρ·g·V (V là thể tích phần chìm). Vật nổi khi ρ vật < ρ chất lỏng; khi nổi cân bằng thì Fₐ = P.',
    },
  },

  PHYS_WORK_ENERGY: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Công, năng lượng và bảo toàn cơ năng khi trượt xuống dốc',
    question: 'Trước khi thả: em đoán có ma sát thì động năng ở chân dốc giảm bao nhiêu so với không ma sát? Sau khi thử: ghi thế năng, động năng, nhiệt em đọc được với μ = 0 và μ khác 0. Bạn em nói "có ma sát là mất năng lượng, không bảo toàn nữa" — dòng "Tổng" em đọc được phản biện thế nào?',
    keywords: /bao toan co nang|dinh luat bao toan nang luong|cong va cong suat|dong nang va the nang|cong cua luc ma sat|hieu suat cua may/,
    examples: ['bảo toàn cơ năng', 'động năng và thế năng', 'công của lực ma sát', 'hiệu suất của máy'],
    data: {
      viewBox: [560, 320],
      grip: {key: 'h'},
      sliders: [
        {key: 'h', label: 'Độ cao ban đầu', unit: 'm', min: 1, max: 10, step: 0.5, value: 5},
        {key: 'al', label: 'Góc nghiêng', unit: '°', min: 10, max: 60, step: 1, value: 30},
        {key: 'mu', label: 'Hệ số ma sát μ', min: 0, max: 0.6, step: 0.05, value: 0.1},
        {key: 'm', label: 'Khối lượng', unit: 'kg', min: 1, max: 10, step: 0.5, value: 2},
      ],
      time: {max: 6, label: 'Thời gian', unit: 's'},
      draw: (p, t) => {
        const a = slideAccel(p.al, p.mu);
        const L = p.h / Math.sin(rad(p.al));
        const sdist = Math.min(L, 0.5 * a * t * t);
        const k = Math.min(36, (230 * (0.45 + 0.055 * p.h)) / Math.max(L * Math.cos(rad(p.al)), p.h)); // dốc cao hơn thì vẽ cao hơn, tay kéo đỉnh dốc mới ra đúng một độ cao
        const shown = Math.min(sdist, L - 13 / k); // khối dừng ở chân dốc, không cắm xuống mặt bàn
        const X0 = 60;
        const Y0 = 260;
        const topX = X0;
        const topY = Y0 - p.h * k;
        const bx = X0 + L * Math.cos(rad(p.al)) * k;
        const along = (u: number): [number, number] => [topX + u * Math.cos(rad(p.al)) * k, topY + u * Math.sin(rad(p.al)) * k];
        const [px, py] = along(shown);
        const grip = gripMark(topX + 10, topY); // bảng phấn: cầm đỉnh dốc nâng hạ độ cao
        // nêm gỗ trên mặt bàn, khối trượt xoay theo mặt dốc; ghi độ cao h và góc α
        const al = rad(p.al);
        const out: Shape[] = [grip, ...ground(40, 320, Y0, true), poly([[topX, topY], [bx, Y0], [topX, Y0]], {fill: WOOD, grad: [shadeHex(WOOD, 0.45), shadeHex(WOOD, 0.1)], stroke: shadeHex(WOOD, -0.5), w: 1.4})];
        const bw = 26;
        const bh = 18;
        const ex: [number, number] = [Math.cos(al), Math.sin(al)];
        const ny: [number, number] = [Math.sin(al), -Math.cos(al)];
        const cnr = (a: number, b: number): [number, number] => [px + ex[0] * a + ny[0] * b, py + ex[1] * a + ny[1] * b];
        out.push(poly([cnr(-bw / 2, 0), cnr(bw / 2, 0), cnr(bw / 2, bh), cnr(-bw / 2, bh)], {fill: C.blue, grad: [shadeHex(C.blue, 0.4), C.blue, shadeHex(C.blue, -0.3)], stroke: shadeHex(C.blue, -0.5), w: 1.1}));
        out.push(ln(topX - 14, topY, topX - 14, Y0, {stroke: C.grey, w: 1}), ln(topX - 18, topY, topX - 10, topY, {stroke: C.grey, w: 1}), txt(topX - 20, (topY + Y0) / 2 + 4, `h = ${f1(p.h)} m`, {size: 10, fill: C.grey, anchor: 'end', rot: -90}));
        out.push({t: 'path', d: `M${bx - 34} ${Y0} A34 34 0 0 1 ${bx - 34 * Math.cos(al)} ${Y0 - 34 * Math.sin(al)}`, stroke: C.orange, w: 1.6}, txt(bx - 46 * Math.cos(al / 2) - 4, Y0 - 46 * Math.sin(al / 2) + 4, `${f1(p.al, 0)}°`, {size: 11, fill: C.orange, bold: true}));
        const E = p.m * G * p.h;
        const v = a * Math.min(t, Math.sqrt((2 * L) / Math.max(a, 1e-9)));
        const Ek = a > 0 ? 0.5 * p.m * v * v : 0;
        const Q = p.mu * p.m * G * Math.cos(rad(p.al)) * sdist;
        const Ep = p.m * G * (p.h - sdist * Math.sin(rad(p.al)));
        const barW = 36;
        const sc = 150 / E;
        [[Ep, C.blue, 'Wt'], [Ek, C.red, 'Wđ'], [Q, C.orange, 'Q']].forEach(([val, col, lab], i) => {
          const hh = Math.max(0, (val as number) * sc);
          out.push({t: 'rect', x: 350 + i * 56, y: 260 - hh, w: barW, h: hh, rx: 2, fill: col as string, grad: [shadeHex(col as string, 0.35), col as string]}, txt(350 + i * 56 + barW / 2, 278, lab as string, {size: 11}));
        });
        out.push(ln(340, 260, 520, 260, {stroke: C.ink, w: 1.2}), ln(340, 260 - E * sc, 512, 260 - E * sc, {stroke: C.ink, dash: '4 3'}), txt(516, 260 - E * sc + 4, 'E₀', {size: 10, anchor: 'start'}));
        return out;
      },
      readouts: [
        {label: 'Thế năng · động năng · nhiệt do ma sát', value: (p, t) => {
          const a = slideAccel(p.al, p.mu);
          const L = p.h / Math.sin(rad(p.al));
          const sd = Math.min(L, 0.5 * a * t * t);
          const v = a * Math.min(t, Math.sqrt((2 * L) / Math.max(a, 1e-9)));
          return `${f1(p.m * G * (p.h - sd * Math.sin(rad(p.al))))} · ${f1(a > 0 ? 0.5 * p.m * v * v : 0)} · ${f1(p.mu * p.m * G * Math.cos(rad(p.al)) * sd)} J`;
        }},
        {label: 'Tổng (luôn bằng mgh)', value: (p) => `${f1(p.m * G * p.h)} J`},
        {label: 'Gia tốc trượt a = g(sin α − μcos α)', value: (p) => (slideAccel(p.al, p.mu) > 0 ? `${f2(slideAccel(p.al, p.mu))} m/s²` : '0: ma sát giữ vật đứng yên')},
      ],
      note: 'Không ma sát: Wt + Wđ = const. Có ma sát: phần cơ năng giảm đúng bằng công của lực ma sát và tỏa thành nhiệt.',
    },
  },

  PHYS_COLLISION_1D: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Va chạm một chiều: bảo toàn động lượng',
    question: 'Trước khi cho va chạm: em đoán va chạm mềm thì động năng và động lượng cái nào giữ nguyên? Sau khi thử: ghi động lượng và động năng trước, sau với e = 0 và e = 1. Một bạn nói "va chạm mềm vi phạm bảo toàn năng lượng" — số liệu của em và năng lượng đã đi đâu?',
    keywords: /va cham (?:dan hoi|mem|mot chieu)|dinh luat bao toan dong luong|dong luong cua vat|con lac newton/,
    examples: ['va chạm một chiều', 'định luật bảo toàn động lượng', 'va chạm đàn hồi và va chạm mềm', 'con lắc Newton'],
    data: {
      viewBox: [560, 280],
      grip: {key: 'v1', release: 'play'},
      sliders: [
        {key: 'm1', label: 'm₁', unit: 'kg', min: 1, max: 10, step: 0.5, value: 4},
        {key: 'm2', label: 'm₂', unit: 'kg', min: 1, max: 10, step: 0.5, value: 2},
        {key: 'v1', label: 'v₁', unit: 'm/s', min: -4, max: 8, step: 0.5, value: 5},
        {key: 'v2', label: 'v₂', unit: 'm/s', min: -4, max: 8, step: 0.5, value: -1},
        {key: 'e', label: 'Hệ số phục hồi e (0 mềm, 1 đàn hồi)', min: 0, max: 1, step: 0.05, value: 1},
      ],
      time: {max: 6, label: 'Thời gian', unit: 's'},
      draw: (p, t) => {
        const w = cartW;
        // đệm dài 11 m (40 px/m); hai xe xuất phát cách nhau đúng (v₁ − v₂)·tc nên chạm nhau THẬT rồi mới đổi vận tốc
        const run = trackRun(p, t);
        const a = 40 + run.a * 40;
        const b = 40 + run.b * 40;
        const h = (m: number) => 18 + m * 1.6;
        const out: Shape[] = [...ground(40, 480, 200, false, 7), ...ruler(40, 480, 207, 22, (i) => (i % 4 === 0 ? String(i / 2) : null)), txt(500, 230, 'm', {size: 10, fill: '#78716C'})];
        out.push(...cart(a - w(p.m1), 200, w(p.m1), h(p.m1), C.blue, a, kg(p.m1, 1)), ...cart(b, 200, w(p.m2), h(p.m2), C.orange, b, kg(p.m2, 1)));
        const top1 = 200 - h(p.m1) - 26;
        const top2 = 200 - h(p.m2) - 26;
        const [ca, cb] = [a - w(p.m1) / 2, b + w(p.m2) / 2];
        const tip = (c: number, v: number) => Math.min(552, Math.max(8, c + v * 10));
        if (Math.abs(run.va) > 0.05) out.push(vec(ca, top1, tip(ca, run.va), top1, C.blue, 2.6));
        out.push(...speedKnob(70, 24, 16, [-4, 0, 4, 8], p.v1, 'v₁', C.blue)); // bảng phấn: kéo nút trên thước vận tốc
        if (Math.abs(run.vb) > 0.05) out.push(vec(cb, top2, tip(cb, run.vb), top2, C.orange, 2.6));
        const L = forceLayer(out, 560, 280);
        const after = run.hit ? CALC : ''; // sau va chạm là số phải tính
        L.note(`${after}${f1(run.va)} m/s`, [[ca, top1 - 13], [ca - 16, top1 - 13], [ca, top1 - 30]], C.blue, 12);
        L.note(`${after}${f1(run.vb)} m/s`, [[cb, top2 - 13], [cb + 16, top2 - 13], [cb, top2 - 30], [cb, top2 - 46]], '#B4540A', 12);
        if (run.hit && t - run.tc < 0.25) for (let i = 0; i < 6; i++) out.push(ln(a + 6 * Math.cos(i), 170 + 6 * Math.sin(i * 2.1), a + 16 * Math.cos(i), 170 + 16 * Math.sin(i * 2.1), {stroke: C.gold, w: 2}));
        out.push(txt(280, 262, !Number.isFinite(run.tc) ? 'hai vật không tiến lại gần nhau: không va chạm' : run.ended ? 'một xe đã tới đầu đệm, hình dừng ở đây' : run.hit ? 'sau va chạm' : `trước va chạm (chạm lúc t = ${f2(run.tc)} s)`, {size: 12, bold: true, fill: '#5B5F66'}));
        return L.done();
      },
      readouts: [
        {label: 'Vận tốc sau va chạm v₁′ · v₂′', value: (p) => {
          if (p.v1 <= p.v2) return 'không va chạm (xe 1 không đuổi kịp xe 2)';
          const [u1, u2] = collide(p.m1, p.v1, p.m2, p.v2, p.e);
          return `${f2(u1)} · ${f2(u2)} m/s`;
        }},
        {label: 'Động lượng trước · sau', value: (p) => {
          if (p.v1 <= p.v2) return `${f2(p.m1 * p.v1 + p.m2 * p.v2)} kg·m/s (không đổi)`;
          const [u1, u2] = collide(p.m1, p.v1, p.m2, p.v2, p.e);
          return `${f2(p.m1 * p.v1 + p.m2 * p.v2)} · ${f2(p.m1 * u1 + p.m2 * u2)} kg·m/s`;
        }},
        {label: 'Động năng trước · sau', value: (p) => {
          if (p.v1 <= p.v2) return `${f2(0.5 * p.m1 * p.v1 ** 2 + 0.5 * p.m2 * p.v2 ** 2)} J (không đổi)`;
          const [u1, u2] = collide(p.m1, p.v1, p.m2, p.v2, p.e);
          return `${f2(0.5 * p.m1 * p.v1 ** 2 + 0.5 * p.m2 * p.v2 ** 2)} · ${f2(0.5 * p.m1 * u1 ** 2 + 0.5 * p.m2 * u2 ** 2)} J`;
        }},
      ],
      tell: (p, t) => {
        const run = trackRun(p, t);
        const side = (v: number) => (v > 0 ? 'sang phải' : 'sang trái');
        const heavy = p.m1 === p.m2 ? 'Hai xe nặng như nhau.' : `Xe bên ${p.m1 > p.m2 ? 'trái' : 'phải'} nặng hơn.`;
        if (!Number.isFinite(run.tc)) return 'Hai xe không tiến lại gần nhau nên không có va chạm. Mỗi xe cứ giữ nguyên vận tốc của mình.';
        if (!run.hit) return `${p.v1 > 0 && p.v2 < 0 ? 'Hai xe đang lao vào nhau.' : p.v2 === 0 ? 'Xe bên phải đứng yên, xe bên trái đang chạy tới nó.' : p.v1 === 0 ? 'Xe bên trái đứng yên, xe bên phải đang chạy tới nó.' : `Hai xe cùng chạy ${side(p.v1)}, xe phía sau nhanh hơn nên đang đuổi kịp xe trước.`} ${heavy}`;
        const [u1, u2] = collide(p.m1, p.v1, p.m2, p.v2, p.e);
        const after = (name: string, v: number, u: number) => `${name} ${Math.abs(u) < 0.05 ? 'gần như đứng lại' : v * u < 0 ? `bật ngược ${side(u)}` : `đi ${side(u)}${v ? (Math.abs(u) > Math.abs(v) + 0.02 ? ' nhanh hơn trước' : Math.abs(u) < Math.abs(v) - 0.02 ? ' chậm hơn trước' : '') : ''}`}`;
        const first = p.e < 0.01 ? `Hai xe dính vào nhau, ${Math.abs(u1) < 0.05 ? 'cùng đứng lại' : `cùng trôi ${side(u1)}`}.` : `Hai xe vừa chạm nhau rồi tách ra: ${after('xe trái', p.v1, u1)}, ${after('xe phải', p.v2, u2)}.`;
        return `${first} ${p.m1 === p.m2 ? 'Hai xe nặng như nhau nên vận tốc đổi nhiều như nhau.' : 'Hai xe đẩy nhau mạnh như nhau, nên xe nhẹ đổi vận tốc nhiều hơn.'}`;
      },
      note: 'Động lượng p = mv của hệ kín luôn bảo toàn. Chỉ va chạm đàn hồi (e = 1) bảo toàn động năng; va chạm mềm (e = 0) hai vật dính nhau và mất nhiều động năng nhất.',
    },
  },

  PHYS_CIRCULAR_MOTION: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Chuyển động tròn đều, lực hướng tâm và vệ tinh',
    question: 'Trước khi đổi bán kính quỹ đạo: em đoán vệ tinh ở cao hơn quay nhanh hay chậm hơn? Sau khi thử: ghi chu kì và tốc độ em đọc được ở hai độ cao. Bạn em nói "vật quay tròn đều không có gia tốc vì tốc độ không đổi" — số liệu gia tốc hướng tâm của em bác bỏ thế nào?',
    keywords: /chuyen dong tron(?: deu)?|luc huong tam|gia toc huong tam|toc do goc|ve tinh nhan tao|toc do vu tru/,
    examples: ['chuyển động tròn đều', 'lực hướng tâm', 'gia tốc hướng tâm', 'vệ tinh nhân tạo'],
    data: {
      viewBox: [560, 320],
      choices: [{key: 'mode', label: 'Mô hình', value: 'circle', options: [['circle', 'Vật buộc dây quay tròn'], ['sat', 'Vệ tinh quanh Trái Đất']]}],
      grip: {key: 'r'},
      sliders: [
        {key: 'r', label: 'Bán kính quỹ đạo', unit: 'm', min: 0.2, max: 2, step: 0.1, value: 1, when: ['mode', ['circle']]},
        {key: 'T', label: 'Chu kì quay', unit: 's', min: 0.5, max: 8, step: 0.1, value: 2, when: ['mode', ['circle']]},
        {key: 'm', label: 'Khối lượng vật', unit: 'kg', min: 0.1, max: 5, step: 0.1, value: 0.5, when: ['mode', ['circle']]},
        {key: 'hk', label: 'Độ cao vệ tinh', unit: 'km', min: 300, max: 36000, step: 100, value: 400, when: ['mode', ['sat']]},
      ],
      time: {max: 16, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t, s) => {
        const out: Shape[] = [];
        if (s.mode === 'circle') {
          // tỉ lệ cố định theo bán kính lớn nhất của thanh trượt (2 m vừa khung): r lớn vẫn nằm trong khung, r khác nhau vẫn so được
          const PXM = 65;
          const R = PXM * p.r;
          const w = (2 * Math.PI) / p.T;
          const ang = w * t;
          const cx = 280;
          const cy = 160;
          const x = cx + R * Math.cos(ang);
          const y = cy - R * Math.sin(ang);
          const v = w * p.r;
          // nhìn từ trên xuống: mặt bàn tròn nhẵn, chốt giữa, dây buộc quả cầu, bóng mờ các vị trí vừa qua
          out.push({t: 'circle', cx, cy: cy + 4, r: 146, fill: '#1D1B16', o: 0.1}, {t: 'circle', cx, cy, r: 146, fill: '#E4D3B0', grad: ['#F4E9D0', '#E4D3B0', '#C7AF82'], gdir: 'r', stroke: '#A98B5B', w: 2});
          for (let i = 1; i <= 4; i++) out.push(ring(cx, cy, 32.5 * i, '#CDB88F', 0.8));
          out.push(poly(Array.from({length: 60}, (_, i) => [cx + R * Math.cos((i * Math.PI) / 30), cy + R * Math.sin((i * Math.PI) / 30)]), {stroke: '#7C93C9', w: 1.6, dash: '6 5', close: true}));
          for (let i = 6; i >= 1; i--) out.push({t: 'circle', cx: cx + R * Math.cos(ang - i * 0.2), cy: cy - R * Math.sin(ang - i * 0.2), r: 8 - i * 0.7, fill: C.blue, o: 0.3 - i * 0.04});
          out.push(ln(cx, cy, x, y, {stroke: '#7A5C3A', w: 2.4}), {t: 'circle', cx, cy, r: 6, fill: STEEL, grad: ['#E6EAEF', '#8E96A1', '#4A4F58'], gdir: 'r', stroke: '#3D424A', w: 1});
          const rb = Math.min(13, 8 + 2.2 * Math.sqrt(p.m));
          out.push({t: 'circle', cx: x + 2, cy: y + 3, r: rb, fill: '#1D1B16', o: 0.18}, {t: 'circle', cx: x, cy: y, r: rb, fill: C.blue, grad: ['#A9C1F5', C.blue, '#173A8C'], gdir: 'r', stroke: '#173A8C', w: 1}, gripMark(x, y)); // bảng phấn: kéo vật ra xa tâm = bán kính lớn
          // thước tỉ lệ 1 m
          out.push(ln(40, 300, 40 + PXM, 300, {stroke: C.grey, w: 1.6}), ln(40, 295, 40, 305, {stroke: C.grey, w: 1.2}), ln(40 + PXM, 295, 40 + PXM, 305, {stroke: C.grey, w: 1.2}), txt(40 + PXM / 2, 293, '1 m', {size: 10, fill: C.grey}));
          const L = forceLayer(out, 560, 320);
          const a = Math.min(0.6 * R, R * ((v * v) / p.r) * 0.05);
          L.force([x, y], [-Math.sin(ang), -Math.cos(ang)], Math.min(80, v * 14), 'v⃗', C.green, undefined, rb + 4);
          L.force([x, y], [-Math.cos(ang), Math.sin(ang)], a, 'a⃗ht', C.red, undefined, rb + 4);
          L.done();
        } else {
          const Rr = (6371 + p.hk) / 6371;
          const k = 22;
          const T = orbitPeriodH(p.hk);
          const ang = ((2 * Math.PI) / 12) * t * (1.5 / T);
          const star = seeded(7);
          out.push({t: 'rect', x: 0, y: 0, w: 560, h: 320, fill: '#0B1026', grad: ['#0B1026', '#1A2350']});
          for (let i = 0; i < 60; i++) out.push({t: 'circle', cx: star() * 560, cy: star() * 320, r: 0.5 + star() * 0.9, fill: '#FFFFFF', o: 0.35 + star() * 0.5});
          out.push({t: 'circle', cx: 280, cy: 160, r: k + 5, fill: '#7FB4FF', o: 0.18}, {t: 'circle', cx: 280, cy: 160, r: k, fill: '#2F6FC4', grad: ['#8CC4FF', '#2F6FC4', '#123A73'], gdir: 'r', stroke: '#123A73', w: 1});
          out.push(poly([[268, 150], [276, 146], [283, 150], [280, 157], [272, 159]], {fill: '#5E9E54', close: true}), poly([[282, 163], [292, 159], [295, 167], [288, 174]], {fill: '#5E9E54', close: true}));
          out.push(poly(Array.from({length: 60}, (_, i) => [280 + Rr * k * Math.cos((i * Math.PI) / 30), 160 + Rr * k * Math.sin((i * Math.PI) / 30)]), {stroke: '#8FA3DD', w: 1.2, dash: '5 5', close: true}));
          const [sx, sy] = [280 + Rr * k * Math.cos(ang), 160 - Rr * k * Math.sin(ang)];
          out.push({t: 'rect', x: sx - 15, y: sy - 3, w: 10, h: 6, fill: '#3E63B8', stroke: '#C9D4F5', sw: 0.8}, {t: 'rect', x: sx + 5, y: sy - 3, w: 10, h: 6, fill: '#3E63B8', stroke: '#C9D4F5', sw: 0.8}, {t: 'rect', x: sx - 5, y: sy - 5, w: 10, h: 10, fill: '#D9B24C', stroke: '#7E6A33', sw: 0.8, rx: 1.5});
          out.push(txt(280, 160 + k + 16, 'Trái Đất', {size: 10, fill: '#DCE6FF'}));
        }
        return out;
      },
      readouts: [
        {label: 'Tốc độ v = 2πr/T · tốc độ góc ω', when: ['mode', ['circle']], value: (p) => `${f2((2 * Math.PI * p.r) / p.T)} m/s · ${f2((2 * Math.PI) / p.T)} rad/s`},
        {label: 'Gia tốc hướng tâm · lực hướng tâm', when: ['mode', ['circle']], value: (p) => `${f2((4 * Math.PI ** 2 * p.r) / p.T ** 2)} m/s² · ${f2((p.m * 4 * Math.PI ** 2 * p.r) / p.T ** 2)} N`},
        {label: 'Vệ tinh: tốc độ · chu kì', when: ['mode', ['sat']], value: (p) => `${f2(orbitSpeed(p.hk) / 1000)} km/s · ${f2(orbitPeriodH(p.hk))} giờ`},
      ],
      tell: (p, _t, s) => {
        if (s.mode === 'sat') {
          const T = orbitPeriodH(p.hk);
          return `Vệ tinh bay vòng quanh Trái Đất, ${T < 3 ? `chỉ hơn ${f1(Math.floor(T * 60), 0)} phút là hết một vòng` : `mỗi vòng khoảng ${f1(T, 0)} giờ`}. Trọng lực luôn kéo nó về phía Trái Đất, nhưng nó lao ngang đủ nhanh nên cứ rơi vòng mãi mà không chạm đất.`;
        }
        const pull = (4 * Math.PI ** 2 * p.r) / p.T ** 2 / G;
        return `Vật quay tròn quanh chốt, ${p.T < 1 ? 'vù vù, chưa đầy một giây một vòng' : `mỗi vòng ${f1(p.T, 1)} giây`}, nhanh đều nhưng luôn đổi hướng. Dây lúc nào cũng kéo nó vào tâm, sức kéo ${pull > 1.1 ? 'mạnh hơn trọng lượng của vật' : pull > 0.9 ? 'cỡ trọng lượng của vật' : 'nhẹ hơn trọng lượng của vật'}; dây đứt là nó văng thẳng đi.`;
      },
      note: 'Hướng của a⃗ luôn hướng vào tâm, v⃗ tiếp tuyến: tốc độ không đổi nhưng hướng thay đổi nên có gia tốc. Vệ tinh địa tĩnh ở độ cao ≈ 35 800 km có chu kì 24 giờ.',
    },
  },

  PHYS_SHM: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Dao động điều hòa của con lắc lò xo',
    question: 'Trước khi đổi biên độ: em đoán chu kì thay đổi không? Sau khi thử: ghi vmax, amax em đọc được với hai biên độ cùng chu kì. Một bạn nói "ở vị trí biên vật đứng yên nên gia tốc bằng 0" — giá trị x, v, a em đọc được tại biên nói gì?',
    keywords: /con lac lo xo|(?<!con lac (?:don|kep).*)(?:li do va van toc|chu ki dao dong|dao dong tat dan|co nang cua dao dong|cong huong co hoc)(?!.*con lac (?:don|kep))/,
    examples: ['con lắc lò xo', 'dao động tắt dần', 'cơ năng của dao động', 'li độ và vận tốc'],
    data: {
      viewBox: [560, 340],
      grip: {key: 'A'},
      sliders: [
        {key: 'A', label: 'Biên độ A', unit: 'cm', min: 1, max: 10, step: 0.5, value: 6},
        {key: 'T', label: 'Chu kì T', unit: 's', min: 0.1, max: 4, step: 0.05, value: 2},
        {key: 'phi', label: 'Pha ban đầu φ', unit: '°', min: -180, max: 180, step: 15, value: 0},
        {key: 'b', label: 'Hệ số tắt dần', min: 0, max: 0.5, step: 0.05, value: 0},
      ],
      time: {max: 8, label: 'Thời gian', unit: 's', autoplay: false},
      draw: (p, t) => {
        const k = 9;
        const q = dampedShm(p.A, p.T, p.phi, t, p.b);
        const x = q.x;
        const cx = 280;
        // tường, lò xo cuộn, xe trên đường ray có thước cm; vạch VTCB và hai biên ±A
        const out: Shape[] = [{t: 'rect', x: 46, y: 58, w: 14, h: 66, fill: '#8A8478', grad: ['#A39E93', '#6B665C'], gdir: 'h'}, ...ground(46, 420, 124, false, 7), ...ruler(cx - 108, cx + 108, 131, 24, (i) => (i % 6 === 0 ? String(i - 12) : null))];
        for (let i = 0; i < 6; i++) out.push(ln(46, 64 + i * 11, 38, 72 + i * 11, {stroke: '#A39E93', w: 1}));
        out.push(...coil(60, 104, cx + x * k - 24, 104, 11, 9), ...cart(cx + x * k - 24, 124, 48, 24, C.blue, x * k), gripMark(cx + p.A * k, 95)); // bảng phấn: kéo vạch biên +A
        out.push(ln(cx, 56, cx, 124, {stroke: C.grey, dash: '3 3'}), txt(cx, 50, 'VTCB', {size: 10}), ln(cx - p.A * k, 66, cx - p.A * k, 124, {stroke: C.orange, dash: '2 3', w: 1}), ln(cx + p.A * k, 66, cx + p.A * k, 124, {stroke: C.orange, dash: '2 3', w: 1}), txt(cx - p.A * k, 62, '−A', {size: 10, fill: C.orange}), txt(cx + p.A * k, 62, '+A', {size: 10, fill: C.orange}));
        out.push(...miniGraph(40, 150, 300, 110, (u) => shmX(p.A, p.T, p.phi, u, p.b), 0, 8, C.blue, 'x(t)', t, [-10, 10]));
        // cột năng lượng tính từ li độ và vận tốc thật: khi tắt dần cả hai cột cùng thấp dần (trước đây Wđ = 1 − Wt nên xe gần dừng mà động năng lại đầy)
        const bx = 400;
        out.push(box(bx, 150, 120, 110, '#FFFFFF', C.light), {t: 'rect', x: bx + 20, y: 260 - 100 * Math.min(1, q.wt), w: 30, h: 100 * Math.min(1, q.wt), fill: C.orange, grad: [shadeHex(C.orange, 0.35), C.orange]}, {t: 'rect', x: bx + 70, y: 260 - 100 * Math.min(1, q.wd), w: 30, h: 100 * Math.min(1, q.wd), fill: C.red, grad: [shadeHex(C.red, 0.35), C.red]}, txt(bx + 35, 276, 'Wt', {size: 10}), txt(bx + 85, 276, 'Wđ', {size: 10}));
        // vòng pha
        out.push(ring(110, 305, 24, C.light, 1.2), ln(110, 305, 110 + 24 * Math.cos((2 * Math.PI * t) / p.T + rad(p.phi)), 305 - 24 * Math.sin((2 * Math.PI * t) / p.T + rad(p.phi)), {stroke: C.green, w: 2}), txt(190, 308, 'vectơ quay biểu diễn dao động', {size: 10, anchor: 'start', fill: C.grey}));
        return out;
      },
      readouts: [
        {label: 'x · v · a tại thời điểm t', value: (p, t) => {
          const q = dampedShm(p.A, p.T, p.phi, t, p.b);
          return `${f2(q.x)} cm · ${f2(q.v)} cm/s · ${f2(q.a)} cm/s²`;
        }},
        {label: 'Tần số f · tần số góc ω', value: (p) => `${f2(1 / p.T)} Hz · ${f2((2 * Math.PI) / p.T)} rad/s`},
        {label: 'vmax · amax', value: (p) => `${f2(p.A * ((2 * Math.PI) / p.T))} cm/s · ${f2(p.A * ((2 * Math.PI) / p.T) ** 2)} cm/s²`},
      ],
      note: 'x = A·cos(ωt + φ); v sớm pha π/2 so với x; a ngược pha với x. Khi b > 0, biên độ giảm dần theo hàm mũ (dao động tắt dần).',
    },
  },

  PHYS_WAVE_MECH: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Sóng cơ: sóng ngang, sóng dọc và sóng dừng',
    question: 'Trước khi tăng tần số: em đoán bước sóng thay đổi thế nào khi tốc độ truyền giữ nguyên? Sau khi thử: ghi λ, f, v em đọc được ở hai tần số. Bạn em nói "sóng truyền đi thì các phần tử môi trường cũng đi theo sóng" — khi em theo dõi một điểm trên dây, em thấy gì?',
    keywords: /song co\b(?!.*giao thoa)|song ngang|song doc|song dung|buoc song(?!.*(?:cong thoat|quang dien|photon|quang pho))|toc do truyen song|phuong trinh song|song am\b/,
    examples: ['sóng cơ', 'sóng ngang và sóng dọc', 'sóng dừng', 'bước sóng'],
    data: {
      viewBox: [560, 300],
      flat: true,
      grip: {key: 'A', name: 'cần rung', at: (p) => [33, 150 - 60 * p.A]},
      choices: [{key: 'mode', label: 'Loại sóng', value: 'travel', options: [['travel', 'Sóng ngang truyền'], ['standing', 'Sóng dừng'], ['long', 'Sóng dọc']]}],
      sliders: [
        {key: 'v', label: 'Tốc độ truyền sóng v', unit: 'm/s', min: 1, max: 3, step: 0.25, value: 1.5},
        {key: 'f', label: 'Tần số f', unit: 'Hz', min: 0.5, max: 1.5, step: 0.25, value: 0.75, when: ['mode', ['travel', 'long']]},
        {key: 'L', label: 'Đoạn dây trên hình L', unit: 'm', min: 1, max: 10, step: 0.5, value: 10},
        {key: 'n', label: 'Số bụng sóng n', min: 1, max: 10, step: 1, value: 4, when: ['mode', ['standing']]},
        {key: 'A', label: 'Biên độ', unit: 'm', min: 0.2, max: 1, step: 0.1, value: 0.6},
      ],
      time: {max: 8, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t, s) => {
        const k = 46;
        const x0 = 40;
        const cy = 150;
        const out: Shape[] = [ln(x0, cy, x0 + 10 * k, cy, {stroke: C.light})];
        const {lam, f} = waveOf(p, s.mode);
        const real = waveReal(p, s.mode);
        const slow = real.f > 1.5 ? txt(x0 + 5 * k, 284, `Dây rung ${sig4(real.f)} lần mỗi giây, hình đang chiếu chậm ${sig4(Number((real.f / 1.5).toPrecision(2)))} lần`, {size: 11, fill: C.grey}) : null;
        const kk = (2 * Math.PI) / lam;
        const w = 2 * Math.PI * f;
        const pts: [number, number][] = [];
        if (s.mode === 'long') {
          // lò xo dài (slinky): mỗi vòng là một nét đứng dao động DỌC theo phương truyền; chỗ nén (đỏ) là nơi các vòng dồn lại, chỗ dãn (xanh nhạt) là nơi thưa ra
          const amp = Math.min(p.A * 0.5, 0.9 / kk);
          out.length = 0;
          out.push(ln(x0, cy, x0 + 10 * k, cy, {stroke: C.light}));
          for (let i = 0; i <= 90; i++) {
            const x = (i / 90) * 10;
            const q = longitudinal(amp, kk, w, x, t);
            const X = x0 + (x + q.s) * k;
            out.push({t: 'path', d: `M${X - 3} ${cy - 34} Q${X + 4} ${cy} ${X - 3} ${cy + 34}`, stroke: q.squeeze > 0.5 ? C.red : q.squeeze < -0.5 ? '#9DB4E8' : C.blue, w: 2});
          }
          const pist = x0 + longitudinal(amp, kk, w, 0, t).s * k;
          out.push({t: 'rect', x: pist - 12, y: cy - 42, w: 9, h: 84, rx: 2, fill: '#6F7783', grad: cylH_(), gdir: 'h'}, txt(x0 + 5 * k, cy + 62, 'đỏ: chỗ nén · xanh nhạt: chỗ dãn · mỗi vòng chỉ dao động quanh chỗ của nó', {size: 11, fill: C.grey}));
          return out;
        }
        // sóng dừng: dây 10 m hai đầu cố định → chỉ có mode L = n·λ/2 (hai đầu luôn là nút)
        const sm = standingMode(10, lam);
        const yAt = (x: number) => (s.mode === 'travel' ? p.A * Math.sin(kk * x - w * t) : standingU(p.A, 10, sm.n, w, x, t));
        for (let i = 0; i <= 200; i++) {
          const x = (i / 200) * 10;
          pts.push([x0 + x * k, cy - yAt(x) * 60]);
        }
        // sợi dây: nét dày màu dây thừng, các phần tử (hạt) trên dây chỉ đi lên xuống
        out.push(poly(pts, {stroke: '#B08D57', w: 4.2, close: false}), poly(pts, {stroke: '#E9D3A6', w: 1.2, close: false, o: 0.9}));
        for (let i = 1; i < 40; i++) out.push({t: 'circle', cx: x0 + i * 0.25 * k, cy: cy - yAt(i * 0.25) * 60, r: 2.6, fill: C.blue, o: 0.9});
        if (s.mode === 'travel') {
          // cần rung ở đầu dây và thước đo bước sóng giữa hai đỉnh liên tiếp
          out.push({t: 'rect', x: x0 - 14, y: cy - yAt(0) * 60 - 9, w: 14, h: 18, rx: 3, fill: '#6F7783', grad: ['#A9B0BA', '#4A4F58']}, ln(x0 - 7, cy - yAt(0) * 60 + 9, x0 - 7, 250, {stroke: '#6F7783', w: 3}));
          out.push(dot(x0 + 2.5 * k, cy - yAt(2.5) * 60, 6, C.red), ln(x0 + 2.5 * k, 60, x0 + 2.5 * k, 240, {stroke: C.red, dash: '3 3', w: 1}));
          const ph = (w * t) / (2 * Math.PI) + 0.25;
          const c0 = (ph - Math.floor(ph) + 1) * lam;
          const c1 = c0 + lam <= 10 ? c0 : c0 - lam;
          if (c1 + lam <= 10) out.push(ln(x0 + c1 * k, 52, x0 + (c1 + lam) * k, 52, {stroke: C.orange, w: 1.6}), ln(x0 + c1 * k, 46, x0 + c1 * k, 58, {stroke: C.orange, w: 1.6}), ln(x0 + (c1 + lam) * k, 46, x0 + (c1 + lam) * k, 58, {stroke: C.orange, w: 1.6}), txt(x0 + (c1 + lam / 2) * k, 44, 'λ', {size: 13, fill: C.orange, bold: true}));
          out.push(arrow(430, 262, 490, 262, C.green, 2), txt(424, 266, 'chiều truyền', {size: 10, fill: C.green, anchor: 'end'}));
        } else {
          const env = (sg: number) => poly(Array.from({length: 201}, (_, i) => [x0 + (i / 20) * k, cy - sg * standingU(p.A, 10, sm.n, 0, i / 20, 0) * 60] as [number, number]), {stroke: C.grey, w: 1, dash: '4 3', close: false});
          out.push(env(1), env(-1));
          // hai đầu dây kẹp chặt vào giá (cần rung biên độ rất nhỏ coi như nút)
          for (const xe of [x0, x0 + 10 * k]) out.push({t: 'rect', x: xe + (xe === x0 ? -12 : 0), y: cy - 40, w: 12, h: 80, rx: 2, fill: '#6F7783', grad: ['#A9B0BA', '#4A4F58'], gdir: 'h'});
          for (let n = 0; n <= sm.n; n++) out.push(dot(x0 + n * (sm.lam / 2) * k, cy, 4.5, C.red));
          out.push(txt(x0 + 5 * k, 262, `chấm đỏ: nút (đứng yên) · ${sm.n} bụng · L = ${sm.n}·λ/2, λ = ${sig4(real.lam)} m`, {size: 11, fill: C.grey}));
        }
        if (slow) out.push(slow);
        return out;
      },
      readouts: [
        {label: 'Bước sóng λ = v/f', when: ['mode', ['travel', 'long']], value: (p, _t, s) => `${sig4(waveReal(p, s.mode).lam)} m`},
        {label: 'Bước sóng λ = 2L/n', when: ['mode', ['standing']], value: (p, _t, s) => `${sig4(waveReal(p, s.mode).lam)} m`},
        {label: 'Tần số phải rung f = n·v/(2L)', when: ['mode', ['standing']], value: (p, _t, s) => `${sig4(waveReal(p, s.mode).f)} Hz`},
        {label: 'Chu kì T = 1/f', value: (p, _t, s) => `${sig4(1 / waveReal(p, s.mode).f)} s`},
        {label: 'Khoảng cách hai nút liên tiếp λ/2', when: ['mode', ['standing']], value: (p, _t, s) => `${sig4(waveReal(p, s.mode).lam / 2)} m`},
      ],
      note: 'Sóng truyền năng lượng và pha dao động, các phần tử chỉ dao động quanh vị trí cân bằng. Sóng dừng: hai nút (chấm đỏ) cách nhau λ/2.',
    },
  },
};
