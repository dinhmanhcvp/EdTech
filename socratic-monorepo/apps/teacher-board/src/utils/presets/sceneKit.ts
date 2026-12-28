import {viNumber} from '../viNumber';
import type {Shape} from './types';

/** Bộ dựng hình nhỏ cho SCENE_LAB: mọi hàm trả Shape[] hoặc Shape để draw() nối lại. */
/**
 * Bảng màu của cảnh (học từ sắc độ của kho bai-giang): mực ấm thay cho đen xám, màu đã trầm bớt để nền sáng không chói và nhiều màu đứng cạnh nhau vẫn dễ nhìn.
 * red = cam đỏ dành cho tia sáng, lực, trường (nét chính của hình); các màu còn lại là màu môn: blue (Lí), green (Địa), teal (Hóa), purple (Toán), gold (Sử), rose (Sinh).
 */
export const C = {ink: '#2B2823', grey: '#A39E93', light: '#E6E2D8', blue: '#2459C9', red: '#D9481C', green: '#2E7D32', orange: '#C2751A', purple: '#6B4BC8', teal: '#0E7C66', gold: '#B26A1A', rose: '#C2184A'};
/** Bóng tiếp xúc mềm dưới một vật đặt trên sàn: hai lớp elip chồng nhau cho mép mờ dần (không cần bộ lọc làm mờ). */
export const groundShadow = (cx: number, cy: number, rx: number, ry = rx * 0.22): Shape[] => [
  {t: 'path', d: `M${cx - rx * 1.25} ${cy} a${rx * 1.25} ${ry * 1.35} 0 1 0 ${rx * 2.5} 0 a${rx * 1.25} ${ry * 1.35} 0 1 0 ${-rx * 2.5} 0`, fill: '#1D1B16', o: 0.05},
  {t: 'path', d: `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0`, fill: '#1D1B16', o: 0.1},
];
export const rad = (deg: number) => (deg * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
/** số kiểu Việt Nam, tối đa d chữ số lẻ; số làm tròn thành 0 không mang dấu âm ("-0") */
export const f1 = (v: number, d = 1) => viNumber(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, {maximumFractionDigits: d});
/** 4 chữ số có nghĩa, bỏ sai số máy tính (1e-16 → 0) */
export const sig4 = (v: number) => viNumber(Math.abs(v) < 1e-9 ? 0 : v, {maximumSignificantDigits: 4});
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** luỹ thừa của 10 viết như SGK: 0,00159 → "1,59·10⁻³" */
export function sci(v: number, d = 2): string {
  if (!v || !Number.isFinite(v)) return f1(v || 0);
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = +(v / 10 ** e).toFixed(d);
  if (Math.abs(m) >= 10) {
    m /= 10;
    e += 1;
  }
  return `${f1(m, d)}${e ? `·10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((c) => SUP[+c]).join('')}` : ''}`;
}
/** khối lượng: dưới 100 g thì viết gam, để viên đạn 10 g không thành "0 kg" */
export const kg = (m: number, d = 2) => (m && Math.abs(m) < 0.1 ? `${sig4(m * 1000)} g` : `${f1(m, d)} kg`);
/** điện dung tính theo µF, đổi sang nF, pF khi quá nhỏ */
export const farad = (c: number) => (c >= 0.01 || !c ? `${f1(c, 2)} µF` : c >= 1e-5 ? `${sig4(c * 1e3)} nF` : `${sig4(c * 1e6)} pF`);
/** điện tích tính theo µC, đổi sang nC khi quá nhỏ */
export const coulomb = (q: number) => (q && Math.abs(q) < 0.05 ? `${sig4(q * 1e3)} nC` : `${f1(q, 2)} µC`);
export const f2 = (v: number) => f1(v, 2);
export const f3 = (v: number) => f1(v, 3);

export const txt = (x: number, y: number, s: string, o: Partial<Extract<Shape, {t: 'text'}>> = {}): Shape => ({t: 'text', x, y, s, ...o});
export const ln = (x1: number, y1: number, x2: number, y2: number, o: Partial<Extract<Shape, {t: 'line'}>> = {}): Shape => ({t: 'line', x1, y1, x2, y2, ...o});
export const arrow = (x1: number, y1: number, x2: number, y2: number, stroke = C.blue, w = 2.4): Shape => ({t: 'line', x1, y1, x2, y2, stroke, w, arrow: true});
/** mũi tên của một đại lượng vectơ (lực, vận tốc): dài theo độ lớn nên phần che đáp số sẽ đưa về độ dài chung */
export const vec = (x1: number, y1: number, x2: number, y2: number, stroke: string = C.blue, w = 2.4): Shape => ({t: 'line', x1, y1, x2, y2, stroke, w, arrow: true, vec: 'o'});
export const dot = (cx: number, cy: number, r = 4, fill: string = C.ink): Shape => ({t: 'circle', cx, cy, r, fill});
/** dấu ẩn đánh dấu vật cầm của mô hình trên bảng phấn (đặt tại tâm vật); không vẽ gì */
export const gripMark = (x: number, y: number): Shape => ({t: 'circle', cx: x, cy: y, r: 0, o: 0, grip: true});
/** nút kéo vận tốc trên thước đứng yên: dùng khi chỗ vật đứng đổi theo chính vận tốc, cầm đầu mũi tên trên vật thì số nhảy lung tung */
export function speedKnob(x: number, y: number, k: number, marks: number[], v: number, label: string, col: string): Shape[] {
  const at = (u: number) => x + (u - marks[0]) * k;
  const end = at(marks[marks.length - 1]);
  return [
    ln(x, y, end, y, {stroke: C.grey, w: 3, o: 0.5}),
    ...marks.flatMap((m) => [ln(at(m), y - 5, at(m), y + 5, {stroke: C.grey, w: 1.2}), txt(at(m), y + 18, String(m).replace('-', '−'), {size: 10, fill: '#78716C'})]),
    txt(x - 12, y + 4, label, {size: 12, bold: true, fill: col, anchor: 'end'}),
    txt(end + 12, y + 4, 'm/s', {size: 10, fill: '#78716C', anchor: 'start'}),
    dot(at(v), y, 7, col),
    gripMark(at(v), y),
  ];
}
export const ring = (cx: number, cy: number, r: number, stroke: string = C.ink, w = 1.8): Shape => ({t: 'circle', cx, cy, r, stroke, w});
export const box = (x: number, y: number, w: number, h: number, fill?: string, stroke?: string): Shape => ({t: 'rect', x, y, w, h, fill, stroke});
export const poly = (pts: [number, number][], o: Partial<Extract<Shape, {t: 'poly'}>> = {}): Shape => ({t: 'poly', pts, ...o});

/** Vẽ đồ thị y = f(x) trong khung (ox, oy là gốc trên màn hình, kx, ky là px trên đơn vị; y hướng lên). */
export function plot(f: (x: number) => number, x0: number, x1: number, ox: number, oy: number, kx: number, ky: number, stroke: string = C.blue, w = 2.2, dash?: string, clip = 1e4): Shape {
  const pts: [number, number][] = [];
  const n = 160;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = f(x);
    if (Number.isFinite(y) && Math.abs(y) < clip) pts.push([ox + x * kx, oy - y * ky]);
  }
  return {t: 'poly', pts, stroke, w, close: false, dash};
}

/** Hệ trục tọa độ có lưới đơn vị. */
export function axes(ox: number, oy: number, x0: number, x1: number, y0: number, y1: number, kx: number, ky: number, grid = true): Shape[] {
  const out: Shape[] = [];
  if (grid) {
    for (let x = Math.ceil(x0); x <= x1; x++) out.push(ln(ox + x * kx, oy - y0 * ky, ox + x * kx, oy - y1 * ky, {stroke: C.light, w: 1}));
    for (let y = Math.ceil(y0); y <= y1; y++) out.push(ln(ox + x0 * kx, oy - y * ky, ox + x1 * kx, oy - y * ky, {stroke: C.light, w: 1}));
  }
  out.push(arrow(ox + x0 * kx, oy, ox + x1 * kx + 6, oy, C.ink, 1.4), arrow(ox, oy - y0 * ky, ox, oy - y1 * ky - 6, C.ink, 1.4));
  out.push(txt(ox + x1 * kx + 8, oy + 14, 'x', {size: 11, anchor: 'start'}), txt(ox + 10, oy - y1 * ky - 6, 'y', {size: 11, anchor: 'start'}));
  return out;
}

/** Ống nghiệm: thân chữ U, chất lỏng theo mức (0–1), kết tủa đáy và bọt khí tùy chọn. */
export function tube(cx: number, top: number, h: number, liquid: string, level = 0.6, precip?: string, bubbles = 0, t = 0): Shape[] {
  const w = 34;
  const x0 = cx - w / 2;
  const bottom = top + h;
  const ly = bottom - h * level;
  const out: Shape[] = [];
  out.push({t: 'path', d: `M${x0} ${ly} V${bottom - w / 2} A${w / 2} ${w / 2} 0 0 0 ${x0 + w} ${bottom - w / 2} V${ly} Z`, fill: liquid, o: 0.85});
  if (precip) out.push({t: 'path', d: `M${x0 + 3} ${bottom - 14} Q${cx} ${bottom - 30} ${x0 + w - 3} ${bottom - 14} A${w / 2 - 3} ${w / 2 - 3} 0 0 1 ${x0 + 3} ${bottom - 14} Z`, fill: precip});
  for (let i = 0; i < bubbles; i++) out.push({t: 'circle', cx: cx - 8 + ((i * 7) % 16), cy: bottom - 20 - (((t * 30 + i * 23) % (h * level - 22)) | 0), r: 2.2 + (i % 2), stroke: '#FFFFFF', w: 1.4});
  out.push({t: 'path', d: `M${x0} ${top} V${bottom - w / 2} A${w / 2} ${w / 2} 0 0 0 ${x0 + w} ${bottom - w / 2} V${top}`, stroke: C.ink, w: 2});
  return out;
}

/** Lưới nhãn tọa độ số trên trục (rút gọn). */
export const tick = (x: number, y: number, s: string, anchor: 'start' | 'middle' | 'end' = 'middle'): Shape => txt(x, y, s, {size: 10, fill: '#78716C', anchor});

/** Bộ sinh số giả ngẫu nhiên có hạt giống (cùng hạt giống cho cùng dãy). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Số ngẫu nhiên theo phân bố chuẩn chuẩn tắc (Box–Muller). */
export function gauss(rng: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
}

/** Lò xo dạng zigzag giữa hai điểm. */
export function spring(x1: number, y1: number, x2: number, y2: number, coils = 8, amp = 9, stroke: string = C.ink): Shape {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const pts: [number, number][] = [[x1, y1]];
  const lead = Math.min(10, L * 0.12);
  for (let i = 0; i < coils * 2; i++) {
    const s = lead + ((L - 2 * lead) * (i + 0.5)) / (coils * 2);
    const sg = i % 2 === 0 ? 1 : -1;
    pts.push([x1 + ux * s - uy * amp * sg, y1 + uy * s + ux * amp * sg]);
  }
  pts.push([x2, y2]);
  return {t: 'poly', pts, stroke, w: 1.8, close: false};
}

/** Đồ thị nhỏ y(t) tự co giãn trục, có con trỏ thời gian. Trả về hình và hàm đổi tọa độ. */
export function miniGraph(ox: number, oy: number, w: number, h: number, fn: (t: number) => number, t0: number, t1: number, color: string, label: string, cursor?: number, yFixed?: [number, number]): Shape[] {
  const ys = Array.from({length: 81}, (_, i) => fn(t0 + ((t1 - t0) * i) / 80));
  let lo = yFixed ? yFixed[0] : Math.min(...ys, 0);
  let hi = yFixed ? yFixed[1] : Math.max(...ys, 0);
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const X = (t: number) => ox + ((t - t0) / (t1 - t0)) * w;
  const Y = (y: number) => oy + h - ((y - lo) / (hi - lo)) * h;
  const out: Shape[] = [box(ox, oy, w, h, '#FFFFFF', C.light), ln(ox, Y(0), ox + w, Y(0), {stroke: C.grey, w: 1}), txt(ox + 4, oy + 12, label, {size: 10, anchor: 'start', fill: color, bold: true})];
  out.push(poly(ys.map((y, i) => [X(t0 + ((t1 - t0) * i) / 80), Y(y)] as [number, number]), {stroke: color, w: 2, close: false}));
  if (cursor !== undefined) out.push(ln(X(cursor), oy, X(cursor), oy + h, {stroke: C.ink, dash: '3 3', w: 1}), dot(X(cursor), Y(fn(cursor)), 4, color));
  return out;
}

/**
 * Nhãn chú thích kiểu viên thuốc (học từ bài giảng của bai-giang): chấm màu + chữ trên nền giấy, nối bằng đường đứt nét tới chi tiết cần chỉ (vòng nhỏ ở đầu).
 * (tx, ty) = chi tiết cần chỉ; (px, py) = góc trái trên của nhãn.
 */
export function callout(tx: number, ty: number, px: number, py: number, label: string, color: string = C.blue): Shape[] {
  const w = Math.round(label.length * 6.6 + 30);
  const h = 22;
  const ex = Math.min(Math.max(tx, px), px + w);
  const ey = ty < py ? py : ty > py + h ? py + h : py + h / 2;
  return [
    {t: 'line', x1: tx, y1: ty, x2: ex, y2: ey, stroke: C.grey, w: 1, dash: '3 3'},
    {t: 'circle', cx: tx, cy: ty, r: 3.5, stroke: color, w: 1.5, fill: '#FBF9F4'},
    {t: 'rect', x: px, y: py, w, h, rx: 11, fill: '#FBF9F4', stroke: C.light, sw: 1, o: 0.96},
    {t: 'circle', cx: px + 11, cy: py + h / 2, r: 3.6, fill: color},
    {t: 'text', x: px + 21, y: py + h / 2 + 4, s: label, size: 12, anchor: 'start', fill: '#2A2824', halo: false},
  ];
}

/** Vòng phóng to ("phóng to minh họa"): hình bên trong do người gọi vẽ trong bán kính r quanh (cx, cy); hàm thêm viền kính, vệt sáng và nhãn. */
export function lensFrame(cx: number, cy: number, r: number, label: string): {back: Shape[]; front: Shape[]} {
  return {
    back: [{t: 'circle', cx, cy, r, fill: '#FFFFFF', o: 0.78}],
    front: [
      {t: 'circle', cx, cy, r, stroke: C.ink, w: 2.2},
      {t: 'circle', cx, cy, r: r + 4, stroke: C.light, w: 3, o: 0.9},
      {t: 'path', d: `M${cx - r * 0.7} ${cy - r * 0.45} A${r * 0.85} ${r * 0.85} 0 0 1 ${cx - r * 0.15} ${cy - r * 0.82}`, stroke: '#FFFFFF', w: 3, o: 0.8},
      {t: 'text', x: cx, y: cy + r + 18, s: label, size: 12, fill: C.ink, bold: true},
    ],
  };
}

/** Bệ kính trong suốt đặt dưới vật (nét chung của các bài trong thư viện): mặt trên sáng, cạnh trước xanh nhạt, bóng mờ phía dưới. */
export const glassPlinth = (cx: number, y: number, w: number, d = 26, h = 11): Shape[] => [
  ...groundShadow(cx, y + h + d * 0.35, w * 0.42, d * 0.5),
  {t: 'poly', pts: [[cx - w / 2, y], [cx + w / 2, y], [cx + w / 2 + 16, y + d], [cx - w / 2 + 16 - 32, y + d]], fill: '#DDEBFA', stroke: '#B7CDE6', w: 1.2, close: true, o: 0.92},
  {t: 'poly', pts: [[cx - w / 2 - 16, y + d], [cx + w / 2 + 16, y + d], [cx + w / 2 + 16, y + d + h], [cx - w / 2 - 16, y + d + h]], fill: '#A9C8E8', stroke: '#8BB1D8', w: 1, close: true, o: 0.9},
  {t: 'line', x1: cx - w / 2 - 12, y1: y + d + 2.5, x2: cx + w / 2 + 12, y2: y + d + 2.5, stroke: '#FFFFFF', w: 1.4},
];

// ================================================================== vật thể "giống thật" dùng chung cho các cảnh 2D
// Mỗi hàm trả Shape[] vẽ bằng chuyển sắc (`grad`), vệt sáng và bóng tiếp xúc: xe ra xe, lò xo ra lò xo cuộn, cốc ra thủy tinh có mặt khum.

/** Trộn màu #RRGGBB về trắng (k > 0) hoặc đen (k < 0), |k| ≤ 1. */
export function shadeHex(hex: string, k: number): string {
  const to = k >= 0 ? 255 : 0;
  const a = Math.min(1, Math.abs(k));
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a) + to * a).toString(16).padStart(2, '0')).join('');
}
/** Bảng chuyển sắc của một khối sơn màu `c`: sáng ở trên, sẫm ở dưới. */
const paintV = (c: string): string[] => [shadeHex(c, 0.42), c, shadeHex(c, -0.3)];
/** Chuyển sắc ngang của vật hình trụ (thép, đồng thau): mép tối, dải sáng lệch trái. */
export const cylH = (c: string): string[] => [shadeHex(c, -0.38), shadeHex(c, 0.55), c, shadeHex(c, -0.45)];
export const STEEL = '#9AA3AE';
export const BRASS = '#C9A227';
export const WOOD = '#B98952';

/**
 * Lò xo cuộn bằng thép giữa hai điểm, nhìn hơi chếch: nửa vòng phía sau nét mảnh sẫm, nửa vòng phía trước nét dày sáng có vệt bóng.
 * `r` = bán kính vòng (px), `coils` = số vòng. Hai đầu có đoạn dây thẳng nối vào móc.
 */
export function coil(x1: number, y1: number, x2: number, y2: number, coils = 9, r = 10, color: string = STEEL): Shape[] {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const lead = Math.min(12, L * 0.1);
  const body = L - 2 * lead;
  const tilt = Math.min(r * 0.45, (body / coils) * 0.5); // độ chếch: vòng trước và sau lệch nhau dọc trục
  const at = (u: number): [number, number] => {
    const th = 2 * Math.PI * coils * u;
    const s = lead + body * u + tilt * Math.cos(th);
    const o = r * Math.sin(th);
    return [x1 + ux * s - uy * o, y1 + uy * s + ux * o];
  };
  const back: Shape[] = [];
  const front: Shape[] = [];
  const per = 14;
  for (let c = 0; c < coils; c++) {
    // nửa vòng sau: sin đi từ + sang − qua phía xa (cos giảm); nửa vòng trước ngược lại
    const a: [number, number][] = [];
    const b: [number, number][] = [];
    for (let i = 0; i <= per; i++) {
      a.push(at((c + (0.25 + (0.5 * i) / per)) / coils));
      b.push(at((c + (0.75 + (0.5 * i) / per)) / coils));
    }
    back.push({t: 'poly', pts: a, stroke: shadeHex(color, -0.45), w: 2, close: false});
    front.push({t: 'poly', pts: b, stroke: shadeHex(color, -0.12), w: 3.4, close: false}, {t: 'poly', pts: b.slice(3, per - 2), stroke: '#FFFFFF', w: 1.1, close: false, o: 0.75});
  }
  const p0 = at(0.25 / coils);
  const p1 = at((coils - 1 + 1.25) / coils);
  return [
    {t: 'line', x1, y1, x2: p0[0], y2: p0[1], stroke: shadeHex(color, -0.3), w: 2.4},
    ...back,
    ...front,
    {t: 'line', x1: p1[0], y1: p1[1], x2, y2, stroke: shadeHex(color, -0.3), w: 2.4},
  ];
}

/** Bánh xe: lốp sẫm, vành sáng, moay-ơ; `spin` (rad) xoay ba nan hoa để thấy bánh đang lăn. */
export function wheel(cx: number, cy: number, r: number, spin = 0): Shape[] {
  const out: Shape[] = [
    {t: 'circle', cx, cy, r, fill: '#2B2823', stroke: '#14120F', w: 1},
    {t: 'circle', cx, cy, r: r * 0.62, fill: '#C9CED6', stroke: '#8E96A1', w: 1, o: 1},
  ];
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * 2 * Math.PI) / 3;
    out.push({t: 'line', x1: cx, y1: cy, x2: cx + r * 0.58 * Math.cos(a), y2: cy + r * 0.58 * Math.sin(a), stroke: '#6F7783', w: 1.6});
  }
  out.push({t: 'circle', cx, cy, r: Math.max(1.6, r * 0.2), fill: '#4A4F58', o: 1});
  return out;
}

/**
 * Xe lăn thí nghiệm đứng trên mặt đường `baseY`: thân sơn màu có chuyển sắc, gầm thép, hai bánh có nan hoa quay theo quãng đường `roll` (px).
 * (x, baseY) = mép trái của thân, đáy bánh chạm đường. Trả cả bóng tiếp xúc.
 */
export function cart(x: number, baseY: number, w: number, h: number, color: string, roll = 0, label?: string): Shape[] {
  const wr = Math.max(6, Math.min(11, h * 0.26));
  const bodyY = baseY - wr * 1.25 - h;
  const spin = roll / wr;
  return [
    ...groundShadow(x + w / 2, baseY + 1, w * 0.5, 3.2),
    {t: 'rect', x: x + 4, y: baseY - wr * 1.5, w: w - 8, h: wr * 0.7, fill: '#5B616B', rx: 2},
    {t: 'rect', x, y: bodyY, w, h, rx: 5, fill: color, grad: paintV(color), stroke: shadeHex(color, -0.45), sw: 1.1},
    {t: 'rect', x: x + 4, y: bodyY + 3, w: w - 8, h: Math.max(2, h * 0.16), rx: 2, fill: '#FFFFFF', o: 0.28},
    ...wheel(x + w * 0.22, baseY - wr, wr, spin),
    ...wheel(x + w * 0.78, baseY - wr, wr, spin),
    ...(label ? [{t: 'text', x: x + w / 2, y: bodyY + h / 2 + 4, s: label, size: 11, fill: '#FFFFFF', bold: true} as Shape] : []),
  ];
}

/** Khối hộp đặc (gỗ, kim loại sơn): mặt trước chuyển sắc, mặt trên và mặt bên vát cho có khối. (x, y) = góc trái trên của mặt trước. */
export function block(x: number, y: number, w: number, h: number, color: string, label?: string, depth = 7): Shape[] {
  const d = Math.min(depth, w * 0.3, h * 0.5);
  return [
    {t: 'poly', pts: [[x, y], [x + d, y - d], [x + w + d, y - d], [x + w, y]], fill: shadeHex(color, 0.35), stroke: shadeHex(color, -0.4), w: 1, close: true},
    {t: 'poly', pts: [[x + w, y], [x + w + d, y - d], [x + w + d, y + h - d], [x + w, y + h]], fill: shadeHex(color, -0.28), stroke: shadeHex(color, -0.45), w: 1, close: true},
    {t: 'rect', x, y, w, h, fill: color, grad: paintV(color), stroke: shadeHex(color, -0.45), sw: 1.1},
    ...(label ? [{t: 'text', x: x + w / 2, y: y + h / 2 + 4, s: label, size: 11, fill: '#FFFFFF', bold: true} as Shape] : []),
  ];
}

/** Quả cân có móc (trụ kim loại): thân chuyển sắc ngang như hình trụ, nắp trên elip, móc thép. (cx, top) = đỉnh móc. Trả chiều cao tổng qua `massHeight`. */
export function mass(cx: number, top: number, w: number, h: number, color: string = BRASS, label?: string): Shape[] {
  const hook = 10;
  const y = top + hook;
  const ry = Math.max(2.5, w * 0.13);
  return [
    {t: 'path', d: `M${cx} ${top} v${hook * 0.35} a${hook * 0.3} ${hook * 0.3} 0 1 0 ${hook * 0.3} ${hook * 0.3}`, stroke: '#4A4F58', w: 2},
    {t: 'line', x1: cx, y1: top + hook * 0.9, x2: cx, y2: y, stroke: '#4A4F58', w: 2},
    {t: 'path', d: `M${cx - w / 2} ${y} v${h} a${w / 2} ${ry} 0 0 0 ${w} 0 v${-h} Z`, fill: color, grad: cylH(color), gdir: 'h', stroke: shadeHex(color, -0.5), w: 1},
    {t: 'path', d: `M${cx - w / 2} ${y} a${w / 2} ${ry} 0 1 0 ${w} 0 a${w / 2} ${ry} 0 1 0 ${-w} 0`, fill: shadeHex(color, 0.4), stroke: shadeHex(color, -0.5), w: 1},
    ...(label ? [{t: 'text', x: cx, y: y + h / 2 + ry + 3, s: label, size: 10.5, fill: '#1D1B16', bold: true} as Shape] : []),
  ];
}
export const massHeight = (h: number) => h + 10;

/** Mặt bàn / mặt đường nằm ngang từ x1 tới x2: mép trên sáng, thân chuyển sắc xuống, có vạch gạch chéo kiểu "mặt cố định" của SGK khi `hatch`. */
export function ground(x1: number, x2: number, y: number, hatch = false, thick = 9, color = '#8A8478'): Shape[] {
  const out: Shape[] = [
    {t: 'rect', x: x1, y, w: x2 - x1, h: thick, fill: color, grad: [shadeHex(color, 0.45), shadeHex(color, -0.1)], rx: 1.5},
    {t: 'line', x1, y1: y, x2, y2: y, stroke: '#2B2823', w: 1.6},
  ];
  if (hatch) for (let x = x1 + 6; x < x2; x += 12) out.push({t: 'line', x1: x, y1: y + thick, x2: x - 7, y2: y + thick + 8, stroke: '#A39E93', w: 1});
  return out;
}

/** Thước thẳng có vạch chia từ x1 tới x2 (n khoảng), nhãn ở các vạch chính do `label(i)` trả về (bỏ trống thì không ghi). */
export function ruler(x1: number, x2: number, y: number, n: number, label?: (i: number) => string | null, h = 12): Shape[] {
  const out: Shape[] = [{t: 'rect', x: x1 - 4, y, w: x2 - x1 + 8, h, rx: 2, fill: '#F2E3B3', grad: ['#F8EDC8', '#E3CF91'], stroke: '#B79E55', sw: 0.8}];
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    const major = i % 5 === 0 || n <= 12;
    out.push({t: 'line', x1: x, y1: y, x2: x, y2: y + (major ? h * 0.55 : h * 0.3), stroke: '#5A4A1E', w: major ? 1.1 : 0.7});
    const s = label ? label(i) : null;
    if (s) out.push({t: 'text', x, y: y + h + 11, s, size: 10, fill: '#78716C'});
  }
  return out;
}

/** Ròng rọc: bánh có rãnh (vành ngoài sẫm, lòng sáng), trục và giá treo từ (cx, top) xuống tâm (cx, cy). */
export function pulley(cx: number, cy: number, r: number, top?: number, spin = 0): Shape[] {
  const out: Shape[] = [];
  if (top !== undefined) out.push({t: 'rect', x: cx - 3, y: top, w: 6, h: cy - top, fill: '#6F7783', grad: cylH('#8E96A1'), gdir: 'h'});
  out.push(
    {t: 'circle', cx, cy, r, fill: '#7D8591', stroke: '#3D424A', w: 1.4, o: 1},
    {t: 'circle', cx, cy, r: r * 0.8, fill: '#D5D9DF', stroke: '#8E96A1', w: 1, o: 1},
  );
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    out.push({t: 'circle', cx: cx + r * 0.48 * Math.cos(a), cy: cy + r * 0.48 * Math.sin(a), r: r * 0.16, fill: '#F4F1EA', stroke: '#8E96A1', w: 0.8, o: 1});
  }
  out.push({t: 'circle', cx, cy, r: Math.max(2.2, r * 0.14), fill: '#3D424A', o: 1});
  return out;
}

/** Giá treo: thanh ngang bằng gỗ/thép có bóng dưới, dùng làm trần treo lò xo, con lắc, ròng rọc. */
export const beam = (x1: number, x2: number, y: number, thick = 10, color = '#6B5B45'): Shape[] => [
  {t: 'rect', x: x1, y: y - thick, w: x2 - x1, h: thick, rx: 2, fill: color, grad: [shadeHex(color, 0.35), color, shadeHex(color, -0.35)], stroke: shadeHex(color, -0.5), sw: 1},
  {t: 'rect', x: x1 + 6, y, w: x2 - x1 - 12, h: 3, fill: '#1D1B16', o: 0.08},
];

/**
 * Cốc thủy tinh có mỏ: thành kính hai nét, vạch chia, chất lỏng có mặt khum (mép dâng lên thành), vệt phản sáng dọc thân.
 * (cx, top) = tâm miệng cốc; `level` 0–1 mức chất lỏng.
 */
export function beaker(cx: number, top: number, w: number, h: number, liquid?: string, level = 0.6, liquidOpacity = 0.72): Shape[] {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const bot = top + h;
  const r = Math.min(8, w * 0.12);
  const out: Shape[] = [];
  if (liquid && level > 0) {
    const ly = bot - (h - 6) * Math.min(1, level);
    const m = 2.6; // mặt khum lõm: mép cao hơn giữa
    out.push({t: 'path', d: `M${x0 + 2} ${ly - m} Q${cx} ${ly + m} ${x1 - 2} ${ly - m} V${bot - r} Q${x1 - 2} ${bot - 2} ${x1 - r} ${bot - 2} H${x0 + r} Q${x0 + 2} ${bot - 2} ${x0 + 2} ${bot - r} Z`, fill: liquid, o: liquidOpacity});
    out.push({t: 'path', d: `M${x0 + 2} ${ly - m} Q${cx} ${ly + m} ${x1 - 2} ${ly - m}`, stroke: '#FFFFFF', w: 1.3, o: 0.85});
  }
  for (let i = 1; i <= 4; i++) out.push({t: 'line', x1: x1 - 12, y1: bot - (h * i) / 5.5, x2: x1 - 4, y2: bot - (h * i) / 5.5, stroke: '#7FA6C9', w: 0.9});
  out.push(
    {t: 'path', d: `M${x0 - 5} ${top - 1} Q${x0} ${top} ${x0} ${top + 5} V${bot - r} Q${x0} ${bot} ${x0 + r} ${bot} H${x1 - r} Q${x1} ${bot} ${x1} ${bot - r} V${top + 5} Q${x1} ${top} ${x1 + 3} ${top - 1}`, stroke: '#6E8FB0', w: 2.2},
    {t: 'path', d: `M${x0 + 5} ${top + 12} V${bot - r - 6}`, stroke: '#FFFFFF', w: 2.6, o: 0.75},
    {t: 'path', d: `M${x1 - 4} ${top + 18} V${bot - r - 14}`, stroke: '#FFFFFF', w: 1.2, o: 0.5},
  );
  return out;
}

/** Ống nghiệm thủy tinh: miệng loe, đáy tròn, chất lỏng có mặt khum, kết tủa lắng đáy, bọt khí nổi lên, vệt phản sáng. (cx, top) = tâm miệng ống. */
export function testTube(cx: number, top: number, h: number, liquid?: string, level = 0.6, o: {precip?: string; bubbles?: number; t?: number; w?: number} = {}): Shape[] {
  const w = o.w ?? 30;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const bot = top + h;
  const out: Shape[] = [];
  const ly = bot - (h - 4) * Math.min(1, level);
  if (liquid && level > 0) {
    out.push({t: 'path', d: `M${x0 + 1.5} ${ly - 2} Q${cx} ${ly + 2.4} ${x1 - 1.5} ${ly - 2} V${bot - w / 2} A${w / 2 - 1.5} ${w / 2 - 1.5} 0 0 1 ${x0 + 1.5} ${bot - w / 2} Z`, fill: liquid, o: 0.78});
    out.push({t: 'path', d: `M${x0 + 1.5} ${ly - 2} Q${cx} ${ly + 2.4} ${x1 - 1.5} ${ly - 2}`, stroke: '#FFFFFF', w: 1.2, o: 0.85});
  }
  if (o.precip) out.push({t: 'path', d: `M${x0 + 2.5} ${bot - w * 0.42} Q${cx} ${bot - w * 0.75} ${x1 - 2.5} ${bot - w * 0.42} A${w / 2 - 2.5} ${w / 2 - 2.5} 0 0 1 ${x0 + 2.5} ${bot - w * 0.42} Z`, fill: o.precip, stroke: '#A39E93', w: 0.6});
  const span = Math.max(8, bot - w * 0.5 - ly - 6);
  for (let i = 0; i < (o.bubbles ?? 0); i++) {
    const ph = ((((o.t ?? 0) * 26 + i * 23) % span) + span) % span;
    out.push({t: 'circle', cx: cx - w * 0.25 + ((i * 7) % (w * 0.5)), cy: bot - w * 0.5 - ph, r: 1.8 + (i % 2) * 0.9, stroke: '#FFFFFF', w: 1.2, fill: '#FFFFFF', o: 0.55});
  }
  out.push(
    {t: 'path', d: `M${x0 - 3} ${top} H${x0} V${bot - w / 2} A${w / 2} ${w / 2} 0 0 0 ${x1} ${bot - w / 2} V${top} H${x1 + 3}`, stroke: '#6E8FB0', w: 2},
    {t: 'path', d: `M${x0 + 4.5} ${top + 8} V${bot - w / 2 - 4}`, stroke: '#FFFFFF', w: 2.2, o: 0.75},
  );
  return out;
}

/** Ngọn lửa đèn khí: lõi trong xanh nhạt, áo ngoài màu `color`, lay nhẹ theo t. (cx, base) = chân ngọn lửa. */
export function flame(cx: number, base: number, h: number, color: string, inner = '#BFE3FF', t = 0): Shape[] {
  const sw = Math.sin(t * 7) * h * 0.035;
  const w = h * 0.32;
  const tongue = (k: number, dx: number) => `M${cx - w * k} ${base} C${cx - w * 1.5 * k} ${base - h * 0.45 * k} ${cx - w * 0.3 * k + dx} ${base - h * 0.7 * k} ${cx + dx} ${base - h * k} C${cx + w * 0.3 * k + dx} ${base - h * 0.7 * k} ${cx + w * 1.5 * k} ${base - h * 0.45 * k} ${cx + w * k} ${base} Z`;
  return [
    {t: 'path', d: tongue(1.12, sw * 1.4), fill: color, o: 0.28},
    {t: 'path', d: tongue(1, sw), fill: color, grad: [shadeHex(color, 0.55), color, shadeHex(color, -0.15)], o: 0.92},
    {t: 'path', d: tongue(0.5, sw * 0.5), fill: inner, o: 0.9},
  ];
}

/** Thuyền nhìn từ trên xuống, mũi hướng theo góc `ang` (rad, 0 = sang phải, trục y màn hình hướng xuống). */
export function boatTop(cx: number, cy: number, ang: number, len = 30, color = '#C2751A'): Shape[] {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const P = (a: number, b: number): [number, number] => [cx + a * c - b * s, cy + a * s + b * c];
  const w = len * 0.34;
  const hull: [number, number][] = [P(len * 0.6, 0), P(len * 0.2, w), P(-len * 0.45, w * 0.9), P(-len * 0.5, 0), P(-len * 0.45, -w * 0.9), P(len * 0.2, -w)];
  const deck: [number, number][] = [P(len * 0.38, 0), P(len * 0.12, w * 0.6), P(-len * 0.34, w * 0.55), P(-len * 0.34, -w * 0.55), P(len * 0.12, -w * 0.6)];
  return [
    {t: 'poly', pts: hull, fill: color, stroke: shadeHex(color, -0.5), w: 1.2, close: true},
    {t: 'poly', pts: deck, fill: shadeHex(color, 0.5), stroke: shadeHex(color, -0.3), w: 0.8, close: true},
    {t: 'line', x1: P(-len * 0.2, -w * 0.5)[0], y1: P(-len * 0.2, -w * 0.5)[1], x2: P(-len * 0.2, w * 0.5)[0], y2: P(-len * 0.2, w * 0.5)[1], stroke: shadeHex(color, -0.45), w: 1.6},
  ];
}

/** Nguồn điện một chiều (kí hiệu pin SGK: vạch dài là cực dương) đặt dọc trên dây đứng tại (x, cy); cực dương ở trên khi `plusUp`. */
export function batteryV(x: number, cy: number, plusUp = true, label?: string): Shape[] {
  const d = plusUp ? -1 : 1;
  return [
    {t: 'rect', x: x - 16, y: cy - 9, w: 32, h: 18, fill: '#FBF9F4', o: 1},
    {t: 'line', x1: x - 13, y1: cy + d * 5, x2: x + 13, y2: cy + d * 5, stroke: '#2B2823', w: 2},
    {t: 'line', x1: x - 6, y1: cy - d * 5, x2: x + 6, y2: cy - d * 5, stroke: '#2B2823', w: 4.5},
    {t: 'text', x: x + 20, y: cy + d * 5 + 4, s: '+', size: 14, bold: true, fill: '#D9481C', anchor: 'start'},
    {t: 'text', x: x + 20, y: cy - d * 5 + 5, s: '−', size: 14, bold: true, fill: '#2459C9', anchor: 'start'},
    ...(label ? [{t: 'text', x: x - 20, y: cy + 4, s: label, size: 12, bold: true, anchor: 'end'} as Shape] : []),
  ];
}

/** Điện trở than có vòng màu trên đoạn dây ngang (hoặc dọc khi `vertical`): thân gốm chuyển sắc trụ, hai chụp kim loại, nhãn bên trên. */
export function resistor(cx: number, cy: number, len: number, color: string, label?: string, vertical = false): Shape[] {
  const th = 16;
  const x = vertical ? cx - th / 2 : cx - len / 2;
  const y = vertical ? cy - len / 2 : cy - th / 2;
  const w = vertical ? th : len;
  const h = vertical ? len : th;
  const out: Shape[] = [{t: 'rect', x, y, w, h, rx: 6, fill: color, grad: [shadeHex(color, -0.3), shadeHex(color, 0.5), color, shadeHex(color, -0.4)], gdir: vertical ? 'h' : 'v', stroke: shadeHex(color, -0.5), sw: 1}];
  for (const k of [0.28, 0.44, 0.6]) {
    out.push(vertical ? {t: 'rect', x, y: y + h * k, w, h: 3.2, fill: '#1D1B16', o: 0.55} : {t: 'rect', x: x + w * k, y, w: 3.2, h, fill: '#1D1B16', o: 0.55});
  }
  if (label) out.push(vertical ? {t: 'text', x: cx + th / 2 + 6, y: cy + 4, s: label, size: 12, bold: true, anchor: 'start'} : {t: 'text', x: cx, y: cy - th / 2 - 6, s: label, size: 12, bold: true});
  return out;
}

// ================================================================== dụng cụ thí nghiệm Hóa dùng chung (2D)
/** Thân thủy tinh trong mờ của ống nghiệm (tô trước chất lỏng cho kính có sắc xanh nhạt). */
export function tubeGlass(cx: number, top: number, h: number, w = 30): Shape {
  const x0 = cx - w / 2;
  return {t: 'path', d: `M${x0} ${top} V${top + h - w / 2} A${w / 2} ${w / 2} 0 0 0 ${x0 + w} ${top + h - w / 2} V${top} Z`, fill: '#EAF3FB', o: 0.45};
}
/**
 * Ống nghiệm đầy đủ: kính trong mờ + chất lỏng + kết tủa dạng hạt (không phải mảng phẳng) + bọt khí + vành miệng dày.
 * `precipKind`: 'floc' (keo bông hydroxide), 'curd' (vón cục bạc halide), 'fine' (hạt mịn BaSO₄).
 */
export function tubeFull(cx: number, top: number, h: number, liquid?: string, level = 0.6, o: {precip?: string; precipKind?: 'floc' | 'curd' | 'fine'; bubbles?: number; t?: number; w?: number; cloudy?: number} = {}): Shape[] {
  const w = o.w ?? 30;
  const out: Shape[] = [tubeGlass(cx, top, h, w)];
  // chất lỏng, mặt khum và bọt khí của testTube (bỏ thành ống mảnh, vẽ lại bên dưới)
  out.push(...testTube(cx, top, h, liquid, level, {bubbles: o.bubbles, t: o.t, w}).slice(0, -2));
  const bot = top + h;
  if (o.precip) {
    const ly = bot - (h - 4) * Math.min(1, level);
    if ((o.cloudy ?? 0.3) > 0) out.push({t: 'path', d: `M${cx - w / 2 + 1.5} ${ly} V${bot - w / 2} A${w / 2 - 1.5} ${w / 2 - 1.5} 0 0 0 ${cx + w / 2 - 1.5} ${bot - w / 2} V${ly} Z`, fill: o.precip, o: o.cloudy ?? 0.3});
    const kind = o.precipKind ?? 'floc';
    const depth = kind === 'fine' ? w * 0.42 : w * 0.66;
    const top2 = bot - depth;
    const bumps = Array.from({length: 7}, (_, i) => {
      const x = cx - w / 2 + 3 + ((w - 6) * i) / 6;
      const y = top2 + (kind === 'fine' ? 0.5 : 2.5) * Math.sin(i * 2.3) - (kind === 'floc' ? 2 : 0);
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
    out.push({t: 'path', d: `${bumps} L${cx + w / 2 - 3} ${bot - w / 2} A${w / 2 - 3} ${w / 2 - 3} 0 0 1 ${cx - w / 2 + 3} ${bot - w / 2} Z`, fill: o.precip, grad: [shadeHex(o.precip, 0.25), o.precip, shadeHex(o.precip, -0.18)], gdir: 'v', stroke: shadeHex(o.precip, -0.3), w: 0.6});
    const n = kind === 'fine' ? 0 : 14;
    for (let i = 0; i < n; i++) {
      const x = cx - w / 2 + 5 + ((i * 7.3) % (w - 10));
      const y = top2 - 3 - ((i * 13.7) % (kind === 'floc' ? 22 : 10));
      out.push({t: 'circle', cx: x, cy: y, r: kind === 'curd' ? 1.8 : 1.3, fill: o.precip, stroke: shadeHex(o.precip, -0.3), w: 0.4, o: 0.9});
    }
  }
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  out.push(
    {t: 'path', d: `M${x0} ${top} V${bot - w / 2} A${w / 2} ${w / 2} 0 0 0 ${x1} ${bot - w / 2} V${top}`, stroke: '#6E8FB0', w: 2},
    {t: 'rect', x: x0 - 3.5, y: top - 2, w: w + 7, h: 4, rx: 2, fill: '#DCE8F3', stroke: '#6E8FB0', sw: 1.2},
    {t: 'path', d: `M${x0 + 4.5} ${top + 8} V${bot - w / 2 - 4}`, stroke: '#FFFFFF', w: 2.2, o: 0.75},
  );
  return out;
}
/** Giá ống nghiệm bằng gỗ từ x1 tới x2: thanh trên có lỗ, hai cột, đế; mặt trên ở `y` (ống cắm qua lỗ tại các hoành độ `holes`). */
export function tubeRack(x1: number, x2: number, y: number, holes: number[] = []): Shape[] {
  const out: Shape[] = [
    ...groundShadow((x1 + x2) / 2, y + 74, (x2 - x1) / 2, 5),
    {t: 'rect', x: x1, y: y + 64, w: x2 - x1, h: 10, rx: 2, fill: WOOD, grad: [shadeHex(WOOD, 0.3), shadeHex(WOOD, -0.25)]},
    {t: 'rect', x: x1 + 4, y, w: 8, h: 66, fill: shadeHex(WOOD, -0.1)},
    {t: 'rect', x: x2 - 12, y, w: 8, h: 66, fill: shadeHex(WOOD, -0.1)},
    {t: 'rect', x: x1, y, w: x2 - x1, h: 11, rx: 2, fill: WOOD, grad: [shadeHex(WOOD, 0.35), WOOD, shadeHex(WOOD, -0.3)], stroke: shadeHex(WOOD, -0.45), sw: 0.8},
  ];
  for (const hx of holes) out.push({t: 'path', d: `M${hx - 19} ${y + 3} a19 3.2 0 1 0 38 0 a19 3.2 0 1 0 -38 0`, fill: shadeHex(WOOD, -0.5), o: 0.55});
  return out;
}
/** Ống nhỏ giọt: bầu cao su đỏ, thân thủy tinh chứa `liquid`; `drop` (0–1) = vị trí giọt đang rơi dưới đầu ống. Đầu ống tại (cx, tip). */
export function dropper(cx: number, tip: number, liquid = '#E0F2FE', drop?: number): Shape[] {
  const out: Shape[] = [
    {t: 'path', d: `M${cx - 4} ${tip - 64} V${tip - 6} L${cx - 1.5} ${tip} H${cx + 1.5} L${cx + 4} ${tip - 6} V${tip - 64} Z`, fill: '#EAF3FB', stroke: '#6E8FB0', w: 1.2},
    {t: 'rect', x: cx - 3, y: tip - 40, w: 6, h: 32, fill: liquid, o: 0.85},
    {t: 'path', d: `M${cx - 7} ${tip - 64} C${cx - 9} ${tip - 84} ${cx - 6} ${tip - 96} ${cx} ${tip - 96} C${cx + 6} ${tip - 96} ${cx + 9} ${tip - 84} ${cx + 7} ${tip - 64} Z`, fill: '#B91C1C', grad: ['#E14B4B', '#9F1A1A'], gdir: 'h'},
  ];
  if (drop !== undefined) out.push({t: 'path', d: `M${cx} ${tip + 4 + drop * 40} q3 5 0 7 q-3 -2 0 -7 Z`, fill: liquid, stroke: '#6E8FB0', w: 0.6});
  return out;
}
/**
 * Đèn Bunsen: đế gang, ống đốt thép có vòng điều chỉnh không khí bằng đồng thau, ống dẫn khí cao su.
 * Ngọn lửa không sáng (nón trong xanh lam, áo ngoài tím nhạt gần trong suốt) hoặc áo ngoài màu `tint` (thử màu ngọn lửa).
 * (cx, base) = đáy đế; miệng ống đốt ở `bunsenTop(base)`.
 */
export function bunsen(cx: number, base: number, t = 0, tint?: string, flameH = 120): Shape[] {
  const mouth = bunsenTop(base);
  const out: Shape[] = [
    ...groundShadow(cx, base + 2, 44, 5),
    {t: 'path', d: `M${cx + 22} ${base - 8} C${cx + 60} ${base - 8} ${cx + 70} ${base + 4} ${cx + 110} ${base + 2}`, stroke: '#C2410C', w: 7},
    {t: 'path', d: `M${cx - 40} ${base} Q${cx - 38} ${base - 12} ${cx - 22} ${base - 14} H${cx + 22} Q${cx + 38} ${base - 12} ${cx + 40} ${base} Z`, fill: '#3F3F46', grad: ['#71717A', '#27272A']},
    {t: 'rect', x: cx - 8, y: mouth, w: 16, h: 84, fill: STEEL, grad: cylH(STEEL), gdir: 'h', stroke: '#4B5563', sw: 0.8},
    {t: 'rect', x: cx - 10, y: base - 34, w: 20, h: 12, rx: 2, fill: BRASS, grad: cylH(BRASS), gdir: 'h', stroke: '#7A5A10', sw: 0.8},
    {t: 'rect', x: cx - 4, y: base - 31, w: 8, h: 6, rx: 1, fill: '#1F1A17'},
  ];
  const sw = Math.sin(t * 7) * 2;
  const H = flameH;
  const tongue = (k: number, w: number, dx: number) => `M${cx - 7 * k} ${mouth} C${cx - w} ${mouth - H * 0.35 * k} ${cx - w * 0.35 + dx} ${mouth - H * 0.75 * k} ${cx + dx} ${mouth - H * k} C${cx + w * 0.35 + dx} ${mouth - H * 0.75 * k} ${cx + w} ${mouth - H * 0.35 * k} ${cx + 7 * k} ${mouth} Z`;
  if (tint) out.push({t: 'path', d: tongue(1.06, 30, sw * 1.6), fill: tint, o: 0.35}, {t: 'path', d: tongue(1, 24, sw), fill: tint, grad: [shadeHex(tint, 0.6), tint, shadeHex(tint, -0.1)], gdir: 'v', o: 0.92});
  else out.push({t: 'path', d: tongue(1, 22, sw), fill: '#A5B4FC', o: 0.35});
  out.push({t: 'path', d: tongue(0.32, 9, sw * 0.3), fill: '#3B5BDB', o: 0.85}, {t: 'path', d: tongue(0.22, 6, 0), fill: '#BFD3FF', o: 0.8});
  return out;
}
export const bunsenTop = (base: number) => base - 96;
