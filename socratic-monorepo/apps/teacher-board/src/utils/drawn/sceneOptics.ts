/** Hình quang học và đồ thị đọc từ nét vẽ → mô hình chạy được. */
import {C, arrow, deg, dot, f1, f2, gripMark, ln, poly, rad, sci, sig4, txt} from '../presets/sceneKit';
import type {P, SceneData, Shape} from '../presets/types';
import type {UV} from './graph';
import type {Fig} from './mech';
import {ball, candle, car, laser, protractor, rabbit, support} from './look';
import {W, slider} from './sceneMech';

type XY = [number, number];
/** mũi tên giữa tia, chỉ chiều truyền */
const ray = (a: XY, b: XY, col: string, w = 2.4, o = 1): Shape[] => {
  const m: XY = [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55];
  return [ln(a[0], a[1], b[0], b[1], {stroke: col, w, o}), ln(a[0], a[1], m[0], m[1], {stroke: col, w, arrow: true, o})];
};

// ------------------------------------------------------------------ thấu kính
export const image = (p: P, sign: number) => {
  const f = sign * p.f;
  const far = Math.abs(p.d - f) < 1e-6;
  const q = far ? Infinity : (p.d * f) / (p.d - f);
  return {q, k: far ? Infinity : -q / p.d, far};
};
export function lensScene(fig: Fig): SceneData {
  const {sign, side, up} = fig as unknown as {sign: 1 | -1; side: 1 | -1; up: 1 | -1};
  const H = 380;
  const [ox, oy] = [W / 2, 190];
  const nature = (p: P) => {
    const {q, k, far} = image(p, sign);
    if (far) return 'ảnh ở rất xa (vật đặt tại tiêu điểm)';
    const size = Math.abs(Math.abs(k) - 1) < 1e-3 ? 'bằng vật' : Math.abs(k) > 1 ? 'lớn hơn vật' : 'nhỏ hơn vật';
    return `${q > 0 ? 'ảnh thật, ngược chiều' : 'ảnh ảo, cùng chiều'}, ${size}`;
  };
  const scale = (p: P) => {
    const {q, k, far} = image(p, sign);
    const reach = Math.max(p.d, 2.2 * p.f, far ? 0 : Math.min(Math.abs(q), 2.6 * Math.max(p.d, p.f))) * 1.08;
    const hi = far || Math.abs(q) > reach ? p.h : Math.max(p.h, Math.abs(k) * p.h);
    return {kx: 300 / reach, ky: Math.min(300 / reach * 1.6, 135 / hi)};
  };
  return {
    viewBox: [W, H],
    sliders: [slider('d', 'Khoảng cách từ vật tới kính d', 'cm', 2, 100, 1, fig.num.d), slider('f', 'Tiêu cự f', 'cm', 4, 60, 1, fig.num.f), slider('h', 'Chiều cao vật AB', 'cm', 1, 15, 0.5, fig.num.h)],
    time: {max: 20, loop: true, autoplay: true, label: 'Ngọn nến', unit: 's'},
    draw: (p, t) => {
      const {q, k, far} = image(p, sign);
      const {kx, ky} = scale(p);
      const X = (s: number) => ox + side * s * kx;
      const Y = (v: number) => oy - up * v * ky;
      const A: XY = [X(-p.d), oy];
      const B: XY = [X(-p.d), Y(p.h)];
      const out: Shape[] = [ln(12, oy, W - 12, oy, {stroke: C.grey, w: 1.6})];
      const hh = 150;
      // thân kính thủy tinh: hội tụ dày ở giữa, phân kì dày ở mép
      const g = sign > 0 ? 17 : 5;
      const e = sign > 0 ? 1.5 : 15;
      out.push({t: 'path', d: `M${ox - e} ${oy - hh} Q${ox - (sign > 0 ? 2 * g : 2 * g - e)} ${oy} ${ox - e} ${oy + hh} L${ox + e} ${oy + hh} Q${ox + (sign > 0 ? 2 * g : 2 * g - e)} ${oy} ${ox + e} ${oy - hh} Z`, fill: '#9CCBEA', grad: ['#6FA9D2', '#D8EEFA', '#8FC3E4'], gdir: 'h', stroke: '#3F7CA8', w: 1.8, o: 0.72});
      out.push({t: 'path', d: `M${ox - e - (sign > 0 ? 6 : -5)} ${oy - hh * 0.62} Q${ox - g * 0.75} ${oy} ${ox - e - (sign > 0 ? 6 : -5)} ${oy + hh * 0.5}`, stroke: '#FFFFFF', w: 2.6, o: 0.8}, ln(ox, oy - hh, ox, oy + hh, {stroke: '#3F7CA8', w: 1, dash: '4 5', o: 0.7}));
      for (const [s, name] of [[-1, 'F'], [1, 'F′']] as const) out.push(dot(X(s * p.f), oy, 4, C.orange), txt(X(s * p.f), oy + 20, name, {size: 14, bold: true, fill: C.orange, halo: true}));
      for (const s of [-2, 2]) if (Math.abs(s * p.f * kx) < 300) out.push(ln(X(s * p.f), oy - 5, X(s * p.f), oy + 5, {stroke: C.orange, w: 1.6}), txt(X(s * p.f), oy + 20, '2f', {size: 11.5, fill: C.orange}));
      out.push(txt(ox + side * 12, oy + 18, 'O', {size: 13, bold: true, anchor: side > 0 ? 'start' : 'end'}));
      // ba tia đặc biệt: kéo dài tới mép hình theo đúng hệ số góc
      const edge = side > 0 ? W - 14 : 14;
      const go = (from: XY, slope: number): XY => {
        let x = edge;
        let y = from[1] + slope * (x - from[0]);
        const lim = y < 12 ? 12 : y > H - 12 ? H - 12 : null;
        if (lim !== null) {
          x = from[0] + (lim - from[1]) / slope;
          y = lim;
        }
        return [x, y];
      };
      const F2: XY = [X(sign * p.f), oy];
      const hit: XY = [ox, B[1]];
      const s1 = (F2[1] - hit[1]) / (F2[0] - hit[0]);
      const s2 = (oy - B[1]) / (ox - B[0]);
      const I: XY | null = far ? null : [X(q), Y(k * p.h)];
      out.push(...ray(B, hit, C.red), ...ray(hit, go(hit, s1), C.red), ...ray(B, go(B, s2), C.green));
      if (sign < 0) out.push(ln(hit[0], hit[1], F2[0], F2[1], {stroke: C.red, w: 1.4, dash: '5 5', o: 0.7}));
      if (I && q < 0) out.push(ln(hit[0], hit[1], I[0], I[1], {stroke: C.red, w: 1.4, dash: '5 5', o: 0.7}), ln(B[0], B[1], I[0], I[1], {stroke: C.green, w: 1.4, dash: '5 5', o: 0.7}));
      out.push(...candle(A[0], A[1], B[1], 1, t), txt(A[0], oy + 20, 'A', {size: 14, bold: true}), txt(B[0] - side * 10, B[1] + (up > 0 ? -6 : 14), 'B', {size: 14, bold: true, halo: true}));
      const seen = I && I[0] > 10 && I[0] < W - 10 && I[1] > 8 && I[1] < H - 8;
      if (I && seen) out.push(...candle(I[0], oy, I[1], q > 0 ? 0.78 : 0.42, t), ...(q > 0 ? [{t: 'rect', x: I[0] + side * 13 - 2, y: Math.min(oy, I[1]) - 12, w: 4, h: Math.abs(I[1] - oy) + 24, fill: '#8E99A8', o: 0.55} as Shape] : [{t: 'rect', x: I[0] - 15, y: Math.min(oy, I[1]) - 5, w: 30, h: Math.abs(I[1] - oy) + 10, stroke: C.purple, sw: 1.4, rx: 5, o: 0.6} as Shape]), txt(I[0], oy + (Math.sign(I[1] - oy) > 0 ? -8 : 20), 'A′', {size: 14, bold: true, fill: C.purple, halo: true}), txt(I[0] + side * 14, I[1] + (I[1] > oy ? 14 : -4), 'B′', {size: 14, bold: true, fill: C.purple, halo: true}));
      const s = nature(p);
      out.push(txt(W / 2, H - 12, `${s[0].toUpperCase()}${s.slice(1)}${I && !seen ? ` (cách kính ${f1(Math.abs(q))} cm, ngoài khung)` : ''}`, {size: 14.5, bold: true, fill: C.purple, halo: true}), gripMark(A[0], (oy + B[1]) / 2));
      return out;
    },
    readouts: [
      {label: 'Vị trí ảnh d′', value: (p) => (image(p, sign).far ? 'vô cực' : `${f2(image(p, sign).q)} cm`)},
      {label: 'Số phóng đại k', value: (p) => (image(p, sign).far ? '–' : f2(image(p, sign).k))},
      {label: 'Chiều cao ảnh A′B′', value: (p) => (image(p, sign).far ? '–' : `${f2(Math.abs(image(p, sign).k) * p.h)} cm`)},
      {label: 'Tính chất ảnh', value: nature},
      {label: 'Độ tụ', value: (p) => `${f2((sign * 100) / p.f)} dp`},
    ],
    grip: {key: 'd', name: 'cây nến'},
    tryIt: sign > 0 ? 'Dời vật từ xa lại gần: dừng ở 2f, ở f, rồi vào trong tiêu cự.' : 'Dời vật ra xa rồi lại gần kính và theo dõi ảnh.',
    see: sign > 0 ? 'Ngoài f có ảnh thật ngược chiều; vào trong f ảnh thành ảo và lớn hơn vật.' : 'Ảnh luôn là ảnh ảo, cùng chiều, nhỏ hơn vật và nằm trong khoảng tiêu cự.',
    note: 'Thấu kính mỏng, tia sáng gần trục. d′ dương là ảnh thật, âm là ảnh ảo. Chiều dọc và chiều ngang có thể vẽ theo hai tỉ lệ khác nhau.',
  };
}

// ------------------------------------------------------------------ gương phẳng
export function mirrorScene(fig: Fig): SceneData {
  const {phi, dir} = fig as unknown as {phi: number; dir: 1 | -1};
  const H = 380;
  const n: XY = [Math.cos(rad(phi)), Math.sin(rad(phi))];
  const u: XY = [n[1], -n[0]];
  const o: XY = [W / 2 - n[0] * 95, H / 2 - n[1] * 95];
  const at = (a: number, r: number): XY => [o[0] + (u[0] * Math.sin(a) + n[0] * Math.cos(a)) * r, o[1] + (u[1] * Math.sin(a) + n[1] * Math.cos(a)) * r];
  return {
    viewBox: [W, H],
    sliders: [slider('i', 'Góc tới i', '°', 0, 85, 1, fig.num.i)],
    toggles: [{key: 'img', label: 'Hiện ảnh của nguồn sáng S', value: false}],
    draw: (p) => {
      const R = 215;
      const a = rad(p.i) * dir;
      const [A, B] = [at(a, R), at(-a, R)];
      const half = 200;
      const [m0, m1]: XY[] = [[o[0] - u[0] * half, o[1] - u[1] * half], [o[0] + u[0] * half, o[1] + u[1] * half]];
      const side = u[0] * n[1] - u[1] * n[0] > 0 ? 1 : -1;
      const N = at(0, 200);
      const back = (q: XY, d: number): XY => [q[0] - n[0] * d, q[1] - n[1] * d];
      const out: Shape[] = [...support(...back(m0, 11), ...back(m1, 11), side as 1 | -1),
        // tấm gương: lớp bạc phía sau, mặt kính sáng phía trước
        poly([m0, m1, back(m1, 11), back(m0, 11)], {fill: '#BFD9E8', stroke: '#5C7F9E', w: 1.4, close: true}), poly([back(m0, 7), back(m1, 7), back(m1, 11), back(m0, 11)], {fill: '#7D8896', close: true}), ln(...m0, ...m1, {stroke: '#FFFFFF', w: 2, o: 0.8}),
        ...protractor(o, Math.atan2(n[1], n[0]), 62), ln(o[0], o[1], N[0], N[1], {stroke: C.grey, w: 1.6, dash: '6 5'}), ...ray(A, o, C.red, 3), ...ray(o, B, C.orange, 3), ...laser(A, o), dot(o[0], o[1], 4)];
      const put = (q: XY, text: string, col: string) => out.push(txt(q[0], q[1] + 5, text, {size: 14, bold: true, fill: col, halo: true}));
      put(at(a + 0.13 * dir, R + 8), 'S', C.red);
      put(at(0, 214), 'N', C.grey);
      put([o[0] - n[0] * 24, o[1] - n[1] * 24], 'I', C.ink);
      if (p.i >= 8) {
        const arc = (x: number, r: number, col: string) => out.push(poly(Array.from({length: 13}, (_, k) => at((x * k) / 12, r)), {stroke: col, w: 2, close: false}));
        arc(a, 40, C.red);
        arc(-a, 46, C.orange);
        put(at(a / 2, 84), `i = ${f1(p.i)}°`, C.red);
        put(at(-a / 2, 84), `i′ = ${f1(p.i)}°`, C.orange);
      }
      if (p.img === 1) {
        const h = R * Math.cos(a);
        const S2: XY = [A[0] - 2 * h * n[0], A[1] - 2 * h * n[1]];
        out.push(ln(o[0], o[1], S2[0], S2[1], {stroke: C.orange, w: 1.6, dash: '6 5'}), ln(A[0], A[1], S2[0], S2[1], {stroke: C.purple, w: 1.4, dash: '3 5'}), dot(S2[0], S2[1], 5, C.purple));
        put([S2[0] + 16, S2[1]], 'S′', C.purple);
      }
      out.push(gripMark(A[0], A[1]));
      return out;
    },
    readouts: [{label: 'Góc phản xạ i′', value: (p) => `${f1(p.i)}°`}, {label: 'Góc giữa tia tới và tia phản xạ', value: (p) => `${f1(2 * p.i)}°`}, {label: 'Góc giữa tia tới và mặt gương', value: (p) => `${f1(90 - p.i)}°`}],
    grip: {key: 'i', name: 'đèn laser'},
    tryIt: 'Quay tia tới lại gần rồi ra xa pháp tuyến. Bật ảnh S′ và so khoảng cách tới gương.',
    see: 'Góc phản xạ luôn bằng góc tới. Tia phản xạ như đi ra từ S′, đối xứng với S qua gương.',
    note: 'Góc tới tính từ pháp tuyến IN, không tính từ mặt gương.',
  };
}

// ------------------------------------------------------------------ khúc xạ
export const snell = (p: P) => {
  const s = (p.n1 * Math.sin(rad(p.i))) / p.n2;
  const crit = p.n1 > p.n2 ? deg(Math.asin(p.n2 / p.n1)) : null;
  return {r: s <= 1 ? deg(Math.asin(s)) : null, crit};
};
export function refractionScene(fig: Fig): SceneData {
  const side = fig.side as 1 | -1;
  const H = 390;
  const [ox, oy] = [W / 2, 195];
  /** màu và tên môi trường theo chiết suất */
  const medium = (n: number): [string[], string] => (n < 1.05 ? [['#F4F8FA', '#E6EFF4'], 'không khí'] : n < 1.42 ? [['#B8DDF2', '#6FB2DB'], n > 1.3 && n < 1.36 ? 'nước' : 'chất lỏng'] : n < 1.95 ? [['#C4E6DC', '#86C2B2'], 'thủy tinh'] : [['#D9D3EE', '#A99BD6'], 'kim cương']);
  return {
    viewBox: [W, H],
    sliders: [slider('i', 'Góc tới i', '°', 0, 89, 1, fig.num.i), slider('n1', 'Chiết suất môi trường trên n₁', '', 1, 2.5, 0.01, fig.num.n1), slider('n2', 'Chiết suất môi trường dưới n₂', '', 1, 2.5, 0.01, fig.num.n2)],
    draw: (p) => {
      const {r, crit} = snell(p);
      const a = rad(p.i);
      const R = 175;
      const A: XY = [ox + side * R * Math.sin(a), oy - R * Math.cos(a)];
      const out: Shape[] = [{t: 'rect', x: 0, y: 0, w: W, h: oy, fill: medium(p.n1)[0][0], grad: medium(p.n1)[0], o: 0.9}, {t: 'rect', x: 0, y: oy, w: W, h: H - oy, fill: medium(p.n2)[0][1], grad: medium(p.n2)[0], o: 0.9}, ln(0, oy + 2, W, oy + 2, {stroke: '#FFFFFF', w: 2, o: 0.7}), ln(0, oy, W, oy, {stroke: '#3F6E8E', w: 2}), ...protractor([ox, oy], -Math.PI / 2, 66, true), ln(ox, 14, ox, H - 34, {stroke: C.grey, w: 1.6, dash: '6 5'}), ...ray(A, [ox, oy], C.red, 3), ...laser(A, [ox, oy]), dot(ox, oy, 4)];
      const B: XY = [ox - side * R * Math.sin(a), oy - R * Math.cos(a)];
      if (p.i > 0) out.push(...ray([ox, oy], B, C.orange, r === null ? 3 : 1.6, r === null ? 1 : 0.45));
      const arc = (from: number, to: number, rr: number, col: string) => out.push(poly(Array.from({length: 13}, (_, k): XY => {
        const x = from + ((to - from) * k) / 12;
        return [ox + rr * Math.sin(x), oy - rr * Math.cos(x)];
      }), {stroke: col, w: 2, close: false}));
      if (p.i >= 6) {
        arc(0, side * a, 44, C.red);
        out.push(txt(ox + side * 82 * Math.sin(a / 2), oy - 82 * Math.cos(a / 2) + 5, `i = ${f1(p.i)}°`, {size: 14, bold: true, fill: C.red, halo: true}));
      }
      if (r !== null) {
        const b = rad(r);
        out.push(...ray([ox, oy], [ox - side * R * Math.sin(b), oy + R * Math.cos(b)], C.blue, 3));
        if (r >= 6) {
          arc(Math.PI, Math.PI + side * b, 44, C.blue);
          out.push(txt(ox + side * 12, oy + 88, `r = ${f1(r)}°`, {size: 14, bold: true, fill: C.blue, halo: true, anchor: side > 0 ? 'start' : 'end'}));
        }
      }
      out.push(txt(16, 26, `n₁ = ${f2(p.n1)} (${medium(p.n1)[1]})`, {size: 14.5, bold: true, anchor: 'start'}), txt(16, oy + 26, `n₂ = ${f2(p.n2)} (${medium(p.n2)[1]})`, {size: 14.5, bold: true, anchor: 'start'}));
      const same = Math.abs(p.n1 - p.n2) < 1e-9;
      out.push(txt(W / 2, H - 12, r === null ? 'Phản xạ toàn phần: không còn tia khúc xạ' : same || p.i === 0 ? 'Tia sáng truyền thẳng' : p.n2 > p.n1 ? 'Tia khúc xạ lại gần pháp tuyến' : `Tia khúc xạ ra xa pháp tuyến${crit ? ` (giới hạn ${f1(crit)}°)` : ''}`, {size: 14.5, bold: true, fill: r === null ? C.red : C.green, halo: true}), gripMark(A[0], A[1]));
      return out;
    },
    readouts: [
      {label: 'Góc khúc xạ r', value: (p) => (snell(p).r === null ? 'không có (phản xạ toàn phần)' : `${f2(snell(p).r!)}°`)},
      {label: 'n₁ sin i', value: (p) => f2(p.n1 * Math.sin(rad(p.i)))},
      {label: 'Góc tới hạn', value: (p) => (snell(p).crit === null ? 'không có (n₁ không lớn hơn n₂)' : `${f1(snell(p).crit!)}°`)},
      {label: 'Tốc độ ánh sáng phía trên và phía dưới', value: (p) => `${sci(3e8 / p.n1)} m/s; ${sci(3e8 / p.n2)} m/s`},
    ],
    grip: {key: 'i', name: 'đèn laser'},
    tryIt: 'Đặt n₁ lớn hơn n₂ rồi tăng dần góc tới.',
    see: 'Qua góc tới hạn thì tia khúc xạ biến mất, toàn bộ ánh sáng bị phản xạ.',
    note: 'Chiết suất tham khảo: không khí 1,00; nước 1,33; thủy tinh khoảng 1,5. Tia phản xạ mờ luôn có khi còn khúc xạ.',
  };
}

// ------------------------------------------------------------------ đồ thị chuyển động
export const valueAt = (pts: UV[], u: number) => {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (u - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0] || 1);
  return pts[pts.length - 1][1];
};
/** diện tích có dấu và tổng độ lớn dưới đồ thị từ đầu tới u (từng đoạn thẳng, tách ở chỗ đổi dấu) */
export const areaTo = (pts: UV[], u: number) => {
  let [sum, abs] = [0, 0];
  for (let i = 1; i < pts.length && pts[i - 1][0] < u; i++) {
    const [a, ya] = pts[i - 1];
    const b = Math.min(u, pts[i][0]);
    const yb = valueAt(pts, b);
    sum += ((ya + yb) / 2) * (b - a);
    abs += ya * yb >= 0 ? (Math.abs(ya + yb) / 2) * (b - a) : ((ya * ya + yb * yb) / (2 * Math.abs(ya - yb))) * (b - a);
  }
  return {sum, abs};
};
export const slopeAt = (pts: UV[], u: number, poly: boolean) => {
  const [lo, hi] = [pts[0][0], pts[pts.length - 1][0]];
  if (poly) {
    const i = Math.min(pts.length - 1, Math.max(1, pts.findIndex((p) => p[0] > u + 1e-9) === -1 ? pts.length - 1 : pts.findIndex((p) => p[0] > u + 1e-9)));
    return (pts[i][1] - pts[i - 1][1]) / (pts[i][0] - pts[i - 1][0] || 1);
  }
  const h = (hi - lo) / 24;
  const [a, b] = [Math.max(lo, u - h), Math.min(hi, u + h)];
  return (valueAt(pts, b) - valueAt(pts, a)) / (b - a || 1);
};
const niceStep = (span: number) => {
  const e = 10 ** Math.floor(Math.log10(span / 5));
  return [1, 2, 5, 10].map((k) => k * e).find((s) => span / s <= 6.5) ?? 10 * e;
};
/** hệ trục có vạch số */
const frame = (ox: number, oy: number, w: number, h: number, X: number, Y: number, neg: boolean, xl: string, yl: string): Shape[] => {
  const out: Shape[] = [arrow(ox, oy, ox + w + 22, oy, C.ink, 1.8), arrow(ox, neg ? oy + h : oy, ox, oy - h - 20, C.ink, 1.8), txt(ox + w + 24, oy + 31, xl, {size: 13, bold: true, anchor: 'end'}), txt(ox + 8, oy - h - 12, yl, {size: 13, bold: true, anchor: 'start'}), txt(ox - 8, oy + 15, 'O', {size: 12, anchor: 'end'})];
  const [sx, sy] = [niceStep(X), niceStep(Y)];
  for (let x = sx; x <= X * 1.0001; x += sx) out.push(ln(ox + (x / X) * w, oy, ox + (x / X) * w, oy - h, {stroke: C.light, w: 1}), txt(ox + (x / X) * w, oy + 15, sig4(x), {size: 11}));
  for (let y = neg ? -Math.floor(Y / sy) * sy : sy; y <= Y * 1.0001; y += sy) if (Math.abs(y) > 1e-9) out.push(ln(ox, oy - (y / Y) * h, ox + w, oy - (y / Y) * h, {stroke: C.light, w: 1}), txt(ox - 6, oy - (y / Y) * h + 4, sig4(y), {size: 11, anchor: 'end'}));
  return out;
};
export function motionScene(fig: Fig): SceneData {
  const pts = fig.pts as UV[];
  const poly1 = fig.poly as boolean;
  const [u0, u1] = [pts[0][0], pts[pts.length - 1][0]];
  const neg = pts.some((p) => p[1] < -0.02);
  const H = 420;
  const PLAY = 8;
  const uOf = (p: P, t: number) => u0 + (u1 - u0) * Math.min(1, t / PLAY + p.c / 100);
  const [ox, w] = [64, 520];
  const [h, oy] = neg ? [120, 165] : [240, 282];
  const at = ([u, v]: UV): XY => [ox + u * w, oy - v * h];
  const unitOf: Record<string, string> = {v: 'm/s', x: 'm', a: 'm/s²'};
  const now = (p: P, t: number) => {
    const u = uOf(p, t);
    const A = areaTo(pts, u);
    return {u, time: u * p.X, y: valueAt(pts, u) * p.Y, slope: (slopeAt(pts, u, poly1) * p.Y) / p.X, area: A.sum * p.X * p.Y, path: A.abs * p.X * p.Y};
  };
  // xe chạy trên đường thẳng phía dưới: vị trí tính từ chính đồ thị
  const posAt = (q: string, u: number) => (q === 'x' ? valueAt(pts, u) : q === 'v' ? areaTo(pts, u).sum : twice(pts, u));
  const range = Object.fromEntries(['x', 'v', 'a'].map((q) => {
    const all = Array.from({length: 61}, (_, i) => posAt(q, u0 + ((u1 - u0) * i) / 60));
    return [q, [Math.min(0, ...all), Math.max(0, ...all)]];
  }));
  const q0 = ['v', 'x', 'a'].includes(fig.q as string) ? (fig.q as string) : 'v';
  return {
    viewBox: [W, H],
    choices: [{key: 'q', label: 'Trục tung là', value: q0, options: [['v', 'Vận tốc v'], ['x', 'Toạ độ x'], ['a', 'Gia tốc a']]}],
    sliders: [slider('X', 'Thời gian ở đầu trục hoành', 's', 1, 60, 1, fig.num.X), slider('Y', 'Giá trị ở đầu trục tung', '', 1, 100, 1, fig.num.Y), slider('c', 'Bắt đầu chạy từ', '% đồ thị', 0, 95, 1, 0)],
    grip: {key: 'c', name: 'điểm trên đồ thị', release: 'play', at: (p, _s, t) => [ox + uOf(p, t) * w, oy], show: (p, _s, t) => at([uOf(p, t), valueAt(pts, uOf(p, t))])},
    time: {max: PLAY, autoplay: true, label: 'Chạy theo đồ thị'},
    draw: (p, t, s) => {
      const n = now(p, t);
      const cur = at([n.u, n.y / p.Y]);
      const fill = [...pts.filter((q) => q[0] < n.u), [n.u, n.y / p.Y] as UV];
      const out: Shape[] = [...frame(ox, oy, w, h, p.X, p.Y, neg, 't (s)', `${s.q} (${unitOf[s.q]})`)];
      if (s.q !== 'x' && n.u > u0) out.push(poly([[ox + u0 * w, oy], ...fill.map(at), [cur[0], oy]], {fill: '#3B82F6', grad: ['#7FB0F5', '#DCE9FC'], o: 0.55, close: true}));
      out.push(poly(pts.map(at), {stroke: C.blue, w: 3.4, close: false}));
      // tiếp tuyến: độ dốc là đại lượng cần đọc
      const k = slopeAt(pts, n.u, poly1) * (h / w);
      const L = 46 / Math.hypot(1, k);
      out.push(ln(cur[0] - L, cur[1] + k * L, cur[0] + L, cur[1] - k * L, {stroke: C.orange, w: 2.6}), ln(cur[0], cur[1], cur[0], oy, {stroke: C.grey, w: 1.2, dash: '4 4'}), dot(cur[0], cur[1], 6, C.red));
      const ty = neg ? 372 : 372;
      const [lo, hi] = range[s.q];
      const X = (v: number) => 90 + (440 * (v - lo)) / (hi - lo || 1);
      const c = X(posAt(s.q, n.u));
      const back = (s.q === 'x' ? n.slope : s.q === 'v' ? n.y : areaTo(pts, n.u).sum) < -1e-9 ? -1 : 1;
      const gy = ty + 14;
      // đường nhựa có vạch, cây ven đường, mốc xuất phát
      out.push({t: 'rect', x: 36, y: gy - 3, w: 568, h: 22, rx: 4, fill: '#6B6A68', grad: ['#7F7E7B', '#55534F']}, ln(48, gy + 8, 592, gy + 8, {stroke: '#F5E9C8', w: 1.8, dash: '14 12'}));
      out.push(ln(X(0), gy - 40, X(0), gy - 2, {stroke: '#5B616B', w: 2.4}), {t: 'path', d: `M${X(0)} ${gy - 40} h20 l-5 6 l5 6 h-20 Z`, fill: '#2E7D32'}, txt(X(0), gy + 34, 'mốc', {size: 12, bold: true}));
      const v = s.q === 'x' ? n.slope : s.q === 'v' ? n.y : areaTo(pts, n.u).sum;
      out.push(...car(c, gy + 4, back, c - X(0)), ...(Math.abs(v) > 1e-6 ? [arrow(c + back * 44, gy - 14, c + back * (62 + 26 * Math.min(1, Math.abs(v) / (Math.abs(p.Y) || 1))), gy - 14, C.green, 3.2)] : []), gripMark(cur[0], cur[1]));
      return out;
    },
    readouts: [
      {label: 'Thời điểm', value: (p, t) => `${f2(now(p, t).time)} s`},
      {label: 'Vận tốc lúc này', value: (p, t) => `${f2(now(p, t).y)} m/s`, when: ['q', ['v']]},
      {label: 'Gia tốc (độ dốc đồ thị)', value: (p, t) => `${f2(now(p, t).slope)} m/s²`, when: ['q', ['v']]},
      {label: 'Độ dịch chuyển (diện tích có dấu)', value: (p, t) => `${f2(now(p, t).area)} m`, when: ['q', ['v']]},
      {label: 'Quãng đường đã đi', value: (p, t) => `${f2(now(p, t).path)} m`, when: ['q', ['v']]},
      {label: 'Toạ độ lúc này', value: (p, t) => `${f2(now(p, t).y)} m`, when: ['q', ['x']]},
      {label: 'Vận tốc (độ dốc đồ thị)', value: (p, t) => `${f2(now(p, t).slope)} m/s`, when: ['q', ['x']]},
      {label: 'Gia tốc lúc này', value: (p, t) => `${f2(now(p, t).y)} m/s²`, when: ['q', ['a']]},
      {label: 'Vận tốc tăng thêm (diện tích có dấu)', value: (p, t) => `${f2(now(p, t).area)} m/s`, when: ['q', ['a']]},
    ],
    tryIt: 'Trước khi bấm chạy, đoán xem đoạn nào xe chạy nhanh dần, chạy đều, chậm dần.',
    see: 'Đồ thị v–t: độ dốc là gia tốc, diện tích phía dưới là độ dịch chuyển. Đồ thị x–t: độ dốc là vận tốc.',
    note: 'Đồ thị lấy đúng đường đã vẽ. Xe phía dưới xuất phát từ mốc; với đồ thị a–t coi vận tốc ban đầu bằng 0.',
  };
}
/** độ dịch chuyển khi trục tung là gia tốc, v₀ = 0 (đơn vị theo trục) */
const twice = (pts: UV[], u: number) => {
  const n = 40;
  const a = pts[0][0];
  let s = 0;
  for (let i = 0; i < n; i++) s += (areaTo(pts, a + ((u - a) * (i + 0.5)) / n).sum * (u - a)) / n;
  return s;
};

// ------------------------------------------------------------------ năng lượng phản ứng
/** hệ phản ứng A–B + C → A + B–C: k = 0 chất đầu, 1 trạng thái ở đỉnh, 2 sản phẩm */
const mix3 = (x: number, y: number, k: number): Shape[] => {
  const gap = [[-15, 0, 24], [-17, 0, 17], [-24, 0, 15]][k];
  return [...(k !== 2 ? [ln(x + gap[0], y, x, y, {stroke: '#6F6A60', w: 5, dash: k === 1 ? '4 3' : undefined})] : []), ...(k !== 0 ? [ln(x, y, x + gap[2], y, {stroke: '#6F6A60', w: 5, dash: k === 1 ? '4 3' : undefined})] : []), ...ball(x + gap[0], y, 9, '#3F6FD8'), ...ball(x, y, 9, '#E2A63D'), ...ball(x + gap[2], y, 9, '#C4452E')];
};
export function energyScene(fig: Fig): SceneData {
  const pts = fig.pts as UV[];
  const v = pts.map((p) => p[1]);
  const top = Math.max(...v);
  const kt = v.indexOf(top);
  const [a, b] = [v[0], v[v.length - 1]];
  const H = 400;
  const PLAY = 6;
  const [ox, w, oy, h] = [70, 510, 340, 270];
  const cat = (p: P) => (p.cat === 1 ? Math.max(Math.max(0, p.dH) + 0.35 * (p.Ea - Math.max(0, p.dH)), 0) : p.Ea);
  /** giữ dáng đường đã vẽ, chỉ kéo giãn hai sườn cho khớp Ea và ΔH */
  const E = (p: P, i: number, Ea: number) => (i <= kt ? ((v[i] - a) / (top - a || 1)) * Ea : p.dH + ((v[i] - b) / (top - b || 1)) * (Ea - p.dH));
  const legal = (p: P): P => ({...p, Ea: Math.max(p.Ea, p.dH + 5)});
  return {
    viewBox: [W, H],
    sliders: [slider('Ea', 'Năng lượng hoạt hoá Eₐ', 'kJ/mol', 5, 300, 5, fig.num.Ea), slider('dH', 'Biến thiên enthalpy ΔH', 'kJ/mol', -200, 200, 5, fig.num.dH)],
    toggles: [{key: 'cat', label: 'Thêm chất xúc tác', value: false}],
    time: {max: PLAY, autoplay: true, label: 'Tiến trình phản ứng'},
    draw: (p0, t) => {
      const p = legal(p0);
      const Ea = cat(p);
      const [lo, hi] = [Math.min(0, p.dH) - 25, Math.max(p.Ea * 1.08, 1.35 * fig.num.Ea) + 5];
      const Y = (e: number) => oy - 18 - ((e - lo) / (hi - lo)) * (h - 18);
      const X = (i: number) => ox + 12 + ((pts[i][0] - pts[0][0]) / (pts[pts.length - 1][0] - pts[0][0])) * (w - 24);
      const line = (e: number) => pts.map((_, i): XY => [X(i), Y(E(p, i, e))]);
      const n = pts.length - 1;
      const f = Math.min(1, t / PLAY) * n;
      const i = Math.min(n - 1, Math.floor(f));
      const path = line(Ea);
      const ball0: XY = [path[i][0] + (path[i + 1][0] - path[i][0]) * (f - i), path[i][1] + (path[i + 1][1] - path[i][1]) * (f - i)];
      const out: Shape[] = [arrow(ox, oy, ox + w + 20, oy, C.ink, 1.8), arrow(ox, oy, ox, oy - h - 24, C.ink, 1.8), txt(ox + w + 20, oy + 20, 'tiến trình phản ứng', {size: 13, anchor: 'end'}), txt(ox + 10, oy - h - 14, 'năng lượng (kJ/mol)', {size: 13, anchor: 'start'})];
      if (p.cat === 1) out.push(poly(line(p.Ea), {stroke: C.grey, w: 2, dash: '6 5', close: false}));
      out.push(poly([...path, [path[n][0], oy - 1], [path[0][0], oy - 1]], {fill: '#C9D8B6', grad: ['#E8C9A0', '#D9DDB4', '#A9C08C'], close: true, o: 0.75}), poly(path, {stroke: '#5E7A3C', w: 3.4, close: false}));
      const xt = X(kt);
      out.push(ln(X(0), Y(0), xt + 30, Y(0), {stroke: C.grey, w: 1.2, dash: '4 4'}), ln(xt, Y(0), xt, Y(Ea), {stroke: C.red, w: 2.6, arrow: true}), txt(xt - 10, (Y(0) + Y(Ea)) / 2 + 4, `Eₐ = ${f1(Ea)}`, {size: 14, bold: true, fill: C.red, anchor: 'end', halo: true}));
      const xe = X(n) - 34;
      out.push(ln(xt + 30, Y(0), X(n), Y(0), {stroke: C.grey, w: 1.2, dash: '4 4'}));
      if (Math.abs(p.dH) > 0) out.push(ln(xe, Y(0), xe, Y(p.dH), {stroke: C.green, w: 2.6, arrow: true}), txt(xe - 8, (Y(0) + Y(p.dH)) / 2 + 4, `ΔH = ${f1(p.dH)}`, {size: 14, bold: true, fill: C.green, anchor: 'end', halo: true}));
      out.push(txt(X(0) + 6, Y(0) + 22, 'chất đầu', {size: 13, bold: true, anchor: 'start'}), txt(X(n), Y(p.dH) + 22, 'sản phẩm', {size: 13, bold: true, anchor: 'end'}), ...mix3(ball0[0], ball0[1] - 15, f / n < kt / n * 0.72 ? 0 : f / n > (kt + (n - kt) * 0.3) / n ? 2 : 1), gripMark(xt, Y(Ea)));
      return out;
    },
    readouts: [
      {label: 'Phản ứng', value: (p) => (p.dH < 0 ? 'toả nhiệt (ΔH < 0)' : p.dH > 0 ? 'thu nhiệt (ΔH > 0)' : 'không toả, không thu nhiệt')},
      {label: 'Eₐ chiều thuận', value: (p) => `${f1(cat(legal(p)))} kJ/mol`},
      {label: 'Eₐ chiều nghịch', value: (p) => `${f1(cat(legal(p)) - p.dH)} kJ/mol`},
      {label: 'Tốc độ tăng khi có xúc tác (298 K)', value: (p) => (p.cat === 1 ? `khoảng ${sci(Math.exp(((legal(p).Ea - cat(legal(p))) * 1000) / (8.314 * 298)), 1)} lần` : 'chưa thêm xúc tác')},
    ],
    grip: {key: 'Ea', name: 'đỉnh đồi'},
    tryIt: 'Cầm đỉnh đồi hạ thấp xuống như khi có chất xúc tác, so Eₐ và ΔH trước, sau.',
    see: 'Chất xúc tác hạ đỉnh năng lượng nên phản ứng nhanh hơn. ΔH giữ nguyên.',
    note: 'Dáng đường theo nét đã vẽ, số Eₐ và ΔH chỉnh được. Phần xúc tác hạ Eₐ chỉ là ví dụ minh hoạ. Eₐ luôn lớn hơn ΔH.',
  };
}

// ------------------------------------------------------------------ tăng trưởng quần thể
/** khớp đường đã vẽ với N(t) logistic; không thấy mức chững thì là hàm mũ (chữ J) */
export const fitGrowth = (pts: UV[]) => {
  const q = pts.map(([u, v]) => [u, Math.max(v, 0.004)] as UV);
  const top = Math.max(...q.map((p) => p[1]));
  const line = (y: number[]) => {
    const n = q.length;
    const [mx, my] = [q.reduce((s, p) => s + p[0], 0) / n, y.reduce((s, v) => s + v, 0) / n];
    const k = q.reduce((s, p, i) => s + (p[0] - mx) * (y[i] - my), 0) / (q.reduce((s, p) => s + (p[0] - mx) ** 2, 0) || 1);
    return {k, c: my - k * mx};
  };
  const err = (f: (u: number) => number) => Math.sqrt(q.reduce((s, p) => s + (f(p[0]) - p[1]) ** 2, 0) / q.length);
  let best = {K: 1, N0: 0.05, r: 5, e: Infinity};
  for (let i = 1; i <= 60; i++) {
    const K = top * (1 + 0.004 * i * i * 0.1 + 0.002);
    const {k, c} = line(q.map((p) => Math.log(p[1] / Math.max(K - p[1], 1e-3 * K))));
    const f = (u: number) => K / (1 + Math.exp(-(c + k * u)));
    const e = err(f);
    if (e < best.e) best = {K, N0: f(0), r: k, e};
  }
  const J = line(q.map((p) => Math.log(p[1])));
  const eJ = err((u) => Math.exp(J.c + J.k * u));
  const n = q.length;
  // cuối đường còn dốc hơn giữa: chưa có dấu hiệu chững
  const steep = q[n - 1][1] - q[n - 1 - Math.floor(n / 5)][1] > 1.15 * (q[Math.floor(n * 0.6)][1] - q[Math.floor(n * 0.4)][1]);
  return {...best, J: steep && eJ < 0.12, NJ: Math.exp(J.c), rJ: J.k};
};
export const logistic = (p: P, t: number) => (p.K * p.N0) / (p.N0 + (p.K - p.N0) * Math.exp(-p.r * t));
export function growthScene(fig: Fig): SceneData {
  const pts = fig.pts as UV[];
  const [X, Y] = [fig.num.X, fig.num.Y];
  const fit = fitGrowth(pts);
  const H = 446;
  const PLAY = 8;
  const u1 = pts[pts.length - 1][0];
  const grow = (p: P, t: number, s: Record<string, string>) => (s.kind === 'J' ? p.N0 * Math.exp(p.r * t) : logistic(p, t));
  const tOf = (t: number) => u1 * X * Math.min(1, t / PLAY);
  const round3 = (v: number) => Number(v.toPrecision(2));
  const K = round3((fit.J ? 1.6 : fit.K) * Y);
  const N0 = Math.max(1, round3((fit.J ? fit.NJ : fit.N0) * Y));
  const r = Math.max(0.01, round3((fit.J ? fit.rJ : fit.r) / X));
  const [ox, w, oy, h] = [70, 500, 300, 240];
  const stepOf = (v: number) => 10 ** Math.floor(Math.log10(Math.max(v, 1)) - 1);
  return {
    viewBox: [W, H],
    choices: [{key: 'kind', label: 'Kiểu tăng trưởng', value: fit.J ? 'J' : 'S', options: [['S', 'Chữ S (môi trường có giới hạn)'], ['J', 'Chữ J (môi trường lí tưởng)']]}],
    sliders: [slider('N0', 'Số cá thể ban đầu N₀', 'cá thể', 1, Math.max(50, N0 * 4), Math.max(1, stepOf(N0)), N0), slider('r', 'Tốc độ tăng trưởng r', 'mỗi đơn vị thời gian', 0.01, Math.max(1, r * 3), 0.01, r), {...slider('K', 'Sức chứa môi trường K', 'cá thể', stepOf(K), K * 2.5, stepOf(K), K), when: ['kind', ['S']]}],
    time: {max: PLAY, autoplay: true, label: 'Chạy theo thời gian'},
    draw: (p, t, s) => {
      const at = (u: number, n: number): XY => [ox + u * w, oy - Math.min(1.08, n / Y) * h];
      const now = tOf(t);
      const out: Shape[] = [...frame(ox, oy, w, h, X, Y, false, 'thời gian', 'số cá thể')];
      out.push(poly(pts.map(([u, v]) => at(u, v * Y)), {stroke: C.grey, w: 2.4, dash: '7 5', close: false}));
      const curve: XY[] = [];
      for (let i = 0; i <= 120; i++) {
        const u = (u1 * i) / 120;
        const n = grow(p, u * X, s);
        if (n > 1.08 * Y) break;
        curve.push(at(u, n));
      }
      if (curve.length > 1) out.push(poly(curve, {stroke: C.green, w: 3.4, close: false}));
      if (s.kind === 'S' && p.K <= 1.08 * Y) out.push(ln(ox, at(0, p.K)[1], ox + w, at(0, p.K)[1], {stroke: C.red, w: 1.8, dash: '6 4'}), txt(ox + w, at(0, p.K)[1] - 7, `K = ${f1(p.K, 0)}`, {size: 13, bold: true, fill: C.red, anchor: 'end', halo: true}));
      const n = grow(p, now, s);
      if (n <= 1.08 * Y) out.push(dot(...at(now / X, n), 6, C.red));
      // đàn thỏ trên đồng cỏ: mỗi con là một phần bằng nhau của đầu trục tung
      const k = Math.min(48, Math.round((n / Y) * 40));
      const [gx, gy, gw, gh] = [30, oy + 40, 580, 80];
      out.push({t: 'rect', x: gx, y: gy, w: gw, h: gh, rx: 10, fill: '#A9C98A', grad: ['#D6E6B8', '#9CC07A', '#7FA85E'], stroke: '#6D8F4E', sw: 1});
      for (let i = 0; i < 26; i++) out.push({t: 'path', d: `M${gx + 14 + ((i * 97) % (gw - 28))} ${gy + 16 + ((i * 53) % (gh - 24))} l-3 -7 m3 7 l1 -9 m-1 9 l4 -6`, stroke: '#5E8240', w: 1.1, o: 0.7});
      // cỏ thưa dần khi đàn gần tới sức chứa
      if (s.kind === 'S') out.push({t: 'rect', x: gx, y: gy, w: gw, h: gh, rx: 10, fill: '#C9A56A', o: 0.5 * Math.min(1, n / p.K) ** 3});
      for (let i = 0; i < k; i++) out.push(...rabbit(gx + 24 + ((i * 43) % 24) * 23.4 + (i % 3) * 3, gy + 24 + ((i * 29) % 3) * 23 + 2 * Math.abs(Math.sin(t * 3 + i)), i % 2 ? 1 : -1, 1.05, ['#B08A63', '#8C7A68', '#C9B296'][i % 3]));
      out.push(txt(ox, H - 7, `Mỗi con thỏ ứng với ${sig4(Y / 40)} cá thể. Đường xám là nét đã vẽ.`, {size: 12, anchor: 'start', fill: C.grey}));
      out.push(s.kind === 'S' ? gripMark(ox + w * 0.5, at(0, Math.min(p.K, 1.08 * Y))[1]) : gripMark(at(0, p.N0)[0], at(0, p.N0)[1]));
      return out;
    },
    readouts: [
      {label: 'Số cá thể lúc này', value: (p, t, s) => sig4(Math.round(grow(p, tOf(t), s)))},
      {label: 'Tốc độ tăng lúc này', value: (p, t, s) => {
        const n = grow(p, tOf(t), s);
        return `${sig4(s.kind === 'J' ? p.r * n : p.r * n * (1 - n / p.K))} cá thể mỗi đơn vị thời gian`;
      }},
      {label: 'Tăng nhanh nhất khi', value: (p) => `N = K/2 = ${f1(p.K / 2, 0)} cá thể`, when: ['kind', ['S']]},
      {label: 'Thời gian tăng gấp đôi', value: (p) => f2(Math.LN2 / p.r), when: ['kind', ['J']]},
    ],
    grip: {key: 'K', name: 'vạch sức chứa', when: ['kind', ['S']], alt: [{key: 'N0', name: 'số cá thể ban đầu', when: ['kind', ['J']]}]},
    tryIt: 'Giảm sức chứa K một nửa rồi xem quần thể dừng lại ở đâu.',
    see: 'Ban đầu hai kiểu gần giống nhau. Chữ S chậm dần khi gần tới K, chữ J tăng mãi.',
    note: 'Thông số được khớp từ đường đã vẽ theo hàm logistic hoặc hàm mũ. Ngoài tự nhiên số cá thể còn dao động quanh K.',
  };
}
