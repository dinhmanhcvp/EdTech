import type {ProcessFrame, ProcessItem, Shape} from './types';
import {shadeHex} from './sceneKit';

/**
 * Bộ dựng hình "nhận ra được" cho chuỗi bước (PROCESS_STEPS, vật `kind: 'shapes'`) và cảnh 2D Sinh / Hóa:
 * NST có hai chromatid chị em và tâm động, thoi phân bào, màng tế bào – màng nhân, thực khuẩn thể (đầu, đuôi, sợi đuôi),
 * vi khuẩn, chuỗi DNA có 5′ / 3′, nơ-ron và synapse, plasmid, phân tử bi – que, dụng cụ công nghiệp…
 * Mọi hàm trả Shape[] trong tọa độ CỤC BỘ (gốc (0, 0) là điểm neo ghi trong chú thích từng hàm).
 */

type Pt = [number, number];
/** Đường elip kín tâm (cx, cy). */
export const ellD = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;
const r1 = (v: number) => Math.round(v * 10) / 10;
const ptsD = (pts: Pt[], close = true) => pts.map((p, i) => `${i ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`).join(' ') + (close ? ' Z' : '');

/** Vật vẽ của chuỗi bước: gói hình + khung. */
export const shapeItem = (id: string, shapes: Shape[], frames: ProcessFrame[], extra: Partial<ProcessItem> = {}): ProcessItem => ({id, kind: 'shapes', fill: extra.fill ?? '#2B2823', shapes, frames, ...extra});
/** Nhãn chữ của chuỗi bước (căn giữa mặc định). */
export const labelItem = (id: string, label: string, frames: ProcessFrame[], fill = '#2B2823', extra: Partial<ProcessItem> = {}): ProcessItem => ({id, kind: 'text', fill, label, anchor: 'middle', frames, ...extra});

// ================================================================== nhiễm sắc thể
/**
 * Một chromatid dọc, tâm động tại y = 0: vai ngắn p (trên, dài `p`) và vai dài q (dưới, dài `q`), eo thắt ở tâm động.
 * `lean` = độ lệch ngang ở đầu mút (vai xòe ra như NST kép ở kì giữa), `y0`..`y1` cắt một đoạn (dùng tô đoạn trao đổi chéo).
 */
function chromatidPoly(p: number, q: number, w: number, lean: number, y0 = -p, y1 = q): Pt[] {
  const hw = (y: number) => (w / 2) * (1 - 0.42 * Math.exp(-((y / (w * 0.75)) ** 2)));
  const cx = (y: number) => lean * (y < 0 ? -y / p : y / q) ** 1.6;
  const n = 18;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    left.push([cx(y) - hw(y), y]);
    right.push([cx(y) + hw(y), y]);
  }
  // mũ tròn ở đầu mút (chỉ khi đoạn chạm đầu mút)
  const cap = (y: number, dir: 1 | -1): Pt[] => {
    const c = cx(y);
    const r = hw(y);
    return Array.from({length: 7}, (_, k) => {
      const a = Math.PI - (Math.PI * (k + 1)) / 8;
      return [c - Math.cos(a) * r, y + dir * Math.sin(a) * r * 0.9] as Pt;
    });
  };
  const top = y0 <= -p + 0.01 ? cap(-p, -1) : [];
  const bot = y1 >= q - 0.01 ? cap(q, 1).reverse() : [];
  return [...left.slice().reverse(), ...top, ...right, ...bot];
}

export interface ChromOpts {
  /** chiều dài vai p, q (px) */
  p?: number;
  q?: number;
  /** bề ngang một chromatid */
  w?: number;
  color: string;
  /** NST kép: hai chromatid chị em dính ở tâm động */
  sister?: boolean;
  /** độ xòe đầu vai của hai chromatid chị em */
  spread?: number;
  /** đoạn trao đổi chéo trên chromatid phải (vai q từ y = from tới đầu mút) mang màu `color` */
  cross?: {color: string; from: number; side?: 'L' | 'R'};
  /** vẽ thể động (kinetochore) và sợi thoi gắn vào */
  kinetochore?: boolean;
  /** NST đơn: đầu hai vai lệch ngang (px) — vai cong về một phía như chromatid bị kéo về cực ở kì sau */
  lean?: number;
}
/** NST co xoắn: một hoặc hai chromatid có vạch băng, tâm động thắt eo; gốc tại tâm động. */
export function chromosome(o: ChromOpts): Shape[] {
  const p = o.p ?? 20;
  const q = o.q ?? 30;
  const w = o.w ?? 11;
  const out: Shape[] = [];
  const one = (dx: number, lean: number, cross?: ChromOpts['cross']) => {
    const pts = chromatidPoly(p, q, w, lean).map(([x, y]) => [x + dx, y] as Pt);
    out.push({t: 'poly', pts, fill: o.color, grad: [shadeHex(o.color, -0.25), shadeHex(o.color, 0.35), o.color, shadeHex(o.color, -0.35)], gdir: 'h', stroke: shadeHex(o.color, -0.55), w: 1, close: true});
    if (cross) {
      const cp = chromatidPoly(p, q, w, lean, cross.from, q).map(([x, y]) => [x + dx, y] as Pt);
      out.push({t: 'poly', pts: cp, fill: cross.color, grad: [shadeHex(cross.color, -0.25), shadeHex(cross.color, 0.35), cross.color, shadeHex(cross.color, -0.35)], gdir: 'h', stroke: shadeHex(cross.color, -0.55), w: 1, close: true});
    }
    // vạch băng (nhuộm G): dải sẫm ngang ở vị trí cố định theo tỉ lệ vai
    for (const k of [-0.62, -0.3, 0.32, 0.55, 0.8]) {
      const y = k < 0 ? k * p : k * q;
      const cx = dx + lean * (Math.abs(y) / (y < 0 ? p : q)) ** 1.6;
      out.push({t: 'line', x1: cx - w * 0.42, y1: y, x2: cx + w * 0.42, y2: y, stroke: shadeHex(o.color, -0.5), w: 1.6, o: 0.55});
    }
  };
  if (o.sister) {
    const s = o.spread ?? 3;
    const gap = w * 0.45;
    one(-gap, -s, o.cross?.side === 'L' ? o.cross : undefined);
    one(gap, s, o.cross && o.cross.side !== 'L' ? o.cross : undefined);
  } else one(0, o.lean ?? 0, o.cross);
  out.push({t: 'circle', cx: 0, cy: 0, r: o.sister ? 3.4 : 2.6, fill: '#3A3530', o: 0.9});
  if (o.kinetochore) out.push({t: 'circle', cx: 0, cy: 0, r: 1.6, fill: '#F4F1EA', o: 0.95});
  return out;
}

/** Chất nhiễm sắc dãn xoắn (kì trung gian): sợi mảnh lượn sóng dài `len`, gốc ở giữa sợi. */
export function chromatin(len: number, color: string, seed = 1, double = false): Shape[] {
  const pts: Pt[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push([Math.sin(u * 9 + seed) * 6 + Math.sin(u * 23 + seed * 2) * 2.5, (u - 0.5) * len]);
  }
  const out: Shape[] = [{t: 'poly', pts, stroke: color, w: 2.2, close: false}];
  if (double) out.push({t: 'poly', pts: pts.map(([x, y]) => [x + 4, y + 1.5] as Pt), stroke: shadeHex(color, -0.2), w: 2.2, close: false});
  return out;
}

/** Màu NST nguồn mẹ / nguồn bố (dùng chung cho nguyên phân, giảm phân). */
export const MOM = '#D9483B';
export const DAD = '#3B6FD0';
export type Form = 'thin' | 'pair' | 'meta' | 'anaL' | 'anaR' | 'one';
/** Một vị trí của chromatid ở một bước: tâm động (x, y), góc, dạng (dãn xoắn / co xoắn / bị kéo về cực). */
export type Pose = [x: number, y: number, rot: number, form: Form, o?: number, cross?: {color: string; from: number}];
/**
 * Một chromatid là MỘT vật (id `<nst>a` / `<nst>b`): hai chromatid chị em đặt sát nhau, chung tâm động, nên hiện thành NST kép hình chữ X;
 * kì sau mỗi chromatid (nay là NST đơn) cong vai về phía mặt phẳng xích đạo khi bị kéo về cực.
 */
export function chromatidItem(id: string, color: string, [p, q]: [number, number], side: -1 | 1, poses: Pose[]): ProcessItem {
  const shapesOf = (f: Form, cross?: {color: string; from: number}) =>
    f === 'thin'
      ? chromatin(p + q + 6, color, id.charCodeAt(1) + (side > 0 ? 3 : 0))
      : chromosome({color, p, q, w: Math.max(9, (p + q) / 4.6), lean: f === 'anaL' ? 9 : f === 'anaR' ? -9 : f === 'one' ? 0 : side * 2.6, cross});
  return shapeItem(id, [], poses.map(([x, y, rot, form, o, cross], at) => ({at, x, y, rot, o: o ?? 1, shapes: shapesOf(form, cross)})));
}
/** Vị trí chromatid chị em: lệch nửa bề ngang theo hướng vuông góc trục NST (góc `rot`). */
export const sis = (x: number, y: number, rot: number, side: -1 | 1, gap = 4.3): [number, number] => [Math.round(x + side * gap * Math.cos((rot * Math.PI) / 180)), Math.round(y + side * gap * Math.sin((rot * Math.PI) / 180))];

// ================================================================== tế bào, thoi phân bào
export interface CellOpts {
  rx: number;
  ry: number;
  fill?: string;
  edge?: string;
  /** eo thắt ở giữa (0 = không, 1 = gần tách đôi): rãnh phân cắt kì cuối */
  pinch?: number;
  nucleus?: {rx: number; ry: number; dx?: number; dy?: number; broken?: boolean; fill?: string};
  /** hạt bào quan (ti thể, ribosome) rải trong tế bào chất */
  organelles?: boolean;
}
/** Tế bào nhìn cắt ngang: màng sinh chất hai lớp, tế bào chất chuyển sắc, nhân có màng kép và hạch nhân; gốc ở tâm. */
export function cell(o: CellOpts): Shape[] {
  const fill = o.fill ?? '#FBF0C8';
  const edge = o.edge ?? '#B0893A';
  const pinch = o.pinch ?? 0;
  const pts: Pt[] = [];
  const n = 72;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const x = o.rx * Math.cos(a);
    const k = 1 - pinch * 0.92 * Math.exp(-((x / (o.rx * 0.22)) ** 2));
    pts.push([x, o.ry * Math.sin(a) * k]);
  }
  const out: Shape[] = [
    {t: 'poly', pts: pts.map(([x, y]) => [x + 2, y + 4] as Pt), fill: '#1D1B16', o: 0.08, close: true},
    {t: 'poly', pts, fill, grad: [shadeHex(fill, 0.55), fill, shadeHex(fill, -0.06)], gdir: 'r', stroke: edge, w: 2.6, close: true},
    {t: 'poly', pts: pts.map(([x, y]) => [x * 0.965, y * 0.955] as Pt), stroke: shadeHex(edge, 0.35), w: 1, close: true, o: 0.8},
  ];
  if (o.organelles) {
    const rnd = (i: number) => ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1;
    for (let i = 0; i < 26; i++) {
      const a = rnd(i) * 2 * Math.PI;
      const r = 0.55 + rnd(i + 50) * 0.35;
      const x = Math.cos(a) * o.rx * r;
      const y = Math.sin(a) * o.ry * r * (1 - pinch * 0.9 * Math.exp(-((x / (o.rx * 0.22)) ** 2)));
      out.push(i % 5 === 0 ? {t: 'path', d: ellD(x, y, 5, 2.6), fill: '#E9A06B', stroke: '#B4632E', w: 0.7, o: 0.7} : {t: 'circle', cx: x, cy: y, r: 1.1, fill: shadeHex(edge, -0.1), o: 0.45});
    }
  }
  if (o.nucleus) {
    const nu = o.nucleus;
    const cx = nu.dx ?? 0;
    const cy = nu.dy ?? 0;
    const nf = nu.fill ?? '#EFE3F6';
    out.push(
      {t: 'path', d: ellD(cx, cy, nu.rx, nu.ry), fill: nf, grad: [shadeHex(nf, 0.5), nf], gdir: 'r', o: nu.broken ? 0.45 : 0.95},
      {t: 'path', d: ellD(cx, cy, nu.rx, nu.ry), stroke: '#8A6FA8', w: 1.6, dash: nu.broken ? '7 6' : undefined},
      ...(nu.broken ? [] : [{t: 'path', d: ellD(cx, cy, nu.rx - 3, nu.ry - 3), stroke: '#B9A5CF', w: 0.9} as Shape, {t: 'circle', cx: cx + nu.rx * 0.3, cy: cy - nu.ry * 0.25, r: Math.min(nu.rx, nu.ry) * 0.2, fill: '#9B7DB8', o: 0.75} as Shape]),
    );
  }
  return out;
}

/** Trung thể: hai trung tử vuông góc và tia sao; gốc ở tâm. */
export function centrosome(size = 1): Shape[] {
  const out: Shape[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    out.push({t: 'line', x1: Math.cos(a) * 6 * size, y1: Math.sin(a) * 6 * size, x2: Math.cos(a) * 15 * size, y2: Math.sin(a) * 15 * size, stroke: '#7C8A9A', w: 0.9, o: 0.7});
  }
  out.push({t: 'rect', x: -5 * size, y: -2 * size, w: 10 * size, h: 4 * size, rx: 1.5, fill: '#4B5A6B'}, {t: 'rect', x: -2 * size, y: -5 * size, w: 4 * size, h: 10 * size, rx: 1.5, fill: '#64748B'});
  return out;
}
/**
 * Thoi phân bào nằm ngang: hai cực ở (−L, 0) và (L, 0), sợi thoi cong qua mặt phẳng xích đạo; `targets` là các điểm (thường là tâm động)
 * có sợi thể động nối từ cực gần nhất (hoặc từ cả hai cực khi `both`).
 */
export function spindle(L: number, h: number, targets: Pt[] = [], both = true): Shape[] {
  const out: Shape[] = [];
  for (let i = -3; i <= 3; i++) {
    const y = (i / 3) * h;
    out.push({t: 'path', d: `M${-L} 0 Q0 ${y * 1.25} ${L} 0`, stroke: '#94A3B8', w: 1, o: 0.65});
  }
  for (const [tx, ty] of targets) {
    if (both || tx <= 0) out.push({t: 'line', x1: -L, y1: 0, x2: tx, y2: ty, stroke: '#64748B', w: 1.3, o: 0.85});
    if (both || tx > 0) out.push({t: 'line', x1: L, y1: 0, x2: tx, y2: ty, stroke: '#64748B', w: 1.3, o: 0.85});
  }
  out.push(...centrosome().map((s) => shift(s, -L, 0)), ...centrosome().map((s) => shift(s, L, 0)));
  return out;
}

/** Dời một hình (dùng ghép bộ hình cục bộ). */
export function shift(s: Shape, dx: number, dy: number): Shape {
  switch (s.t) {
    case 'line':
      return {...s, x1: s.x1 + dx, y1: s.y1 + dy, x2: s.x2 + dx, y2: s.y2 + dy};
    case 'circle':
      return {...s, cx: s.cx + dx, cy: s.cy + dy};
    case 'rect':
      return {...s, x: s.x + dx, y: s.y + dy};
    case 'poly':
      return {...s, pts: s.pts.map(([x, y]) => [x + dx, y + dy] as Pt)};
    case 'text':
      return {...s, x: s.x + dx, y: s.y + dy};
    case 'path':
      return {...s, d: shiftPath(s.d, dx, dy)};
  }
}
/** Dời đường SVG chỉ gồm lệnh tuyệt đối M L H V Q C Z và lệnh tương đối a (elip của `ellD`). */
function shiftPath(d: string, dx: number, dy: number): string {
  return d.replace(/([MLHVQCAZmlhvqcaz])([^MLHVQCAZmlhvqcaz]*)/g, (_, cmd: string, args: string) => {
    const nums = args.trim().length ? args.trim().split(/[\s,]+/).map(Number) : [];
    if (cmd === 'H') return `H${nums.map((v) => r1(v + dx)).join(' ')}`;
    if (cmd === 'V') return `V${nums.map((v) => r1(v + dy)).join(' ')}`;
    if (cmd === 'A') return `A${nums.map((v, i) => (i % 7 === 5 ? r1(v + dx) : i % 7 === 6 ? r1(v + dy) : v)).join(' ')}`;
    if (/[MLQC]/.test(cmd)) return `${cmd}${nums.map((v, i) => r1(v + (i % 2 ? dy : dx))).join(' ')}`;
    return `${cmd}${args}`;
  });
}
/** Dời cả bộ hình. */
export const shiftAll = (ss: Shape[], dx: number, dy: number) => ss.map((s) => shift(s, dx, dy));

// ================================================================== virus, vi khuẩn
/**
 * Thực khuẩn thể T: đầu hai mươi mặt (lục giác kéo dài) chứa DNA, cổ, bao đuôi có khía, đĩa gốc và 6 sợi đuôi gập.
 * Gốc tại đĩa gốc (đầu đuôi), đầu hướng lên. `empty`: đầu rỗng (đã bơm DNA); `contracted`: bao đuôi co, lõi đuôi xuyên ra.
 */
export function phage(o: {scale?: number; empty?: boolean; contracted?: boolean; color?: string} = {}): Shape[] {
  const k = o.scale ?? 1;
  const c = o.color ?? '#7C6FCF';
  const tail = (o.contracted ? 18 : 30) * k;
  const head: Pt[] = [[0, -tail - 50 * k], [13 * k, -tail - 42 * k], [13 * k, -tail - 16 * k], [0, -tail - 8 * k], [-13 * k, -tail - 16 * k], [-13 * k, -tail - 42 * k]];
  const out: Shape[] = [];
  // sợi đuôi: gập khuỷu, chân chạm bề mặt
  for (const s of [-1, 1]) for (const j of [0, 1, 2]) {
    const kx = s * (10 + j * 5) * k;
    out.push({t: 'poly', pts: [[s * 4 * k, -2 * k], [kx, -10 * k - j * 2 * k], [s * (16 + j * 6) * k, 4 * k]], stroke: shadeHex(c, -0.35), w: 1.4, close: false});
  }
  out.push({t: 'poly', pts: head, fill: o.empty ? shadeHex(c, 0.7) : c, grad: o.empty ? undefined : [shadeHex(c, 0.45), c, shadeHex(c, -0.3)], gdir: 'h', stroke: shadeHex(c, -0.5), w: 1.4, close: true});
  out.push({t: 'line', x1: -13 * k, y1: -tail - 42 * k, x2: 0, y2: -tail - 33 * k, stroke: shadeHex(c, -0.4), w: 0.8, o: 0.7}, {t: 'line', x1: 13 * k, y1: -tail - 42 * k, x2: 0, y2: -tail - 33 * k, stroke: shadeHex(c, -0.4), w: 0.8, o: 0.7}, {t: 'line', x1: 0, y1: -tail - 33 * k, x2: 0, y2: -tail - 8 * k, stroke: shadeHex(c, -0.4), w: 0.8, o: 0.5});
  if (!o.empty) out.push({t: 'path', d: `M${-7 * k} ${-tail - 36 * k} q${5 * k} ${-6 * k} ${8 * k} 0 t${4 * k} ${6 * k} t${-6 * k} ${8 * k} t${-4 * k} ${8 * k}`, stroke: '#F08A2C', w: 1.6, o: 0.95});
  // cổ, bao đuôi có khía, lõi đuôi, đĩa gốc
  out.push({t: 'rect', x: -5 * k, y: -tail - 9 * k, w: 10 * k, h: 4 * k, rx: 1, fill: shadeHex(c, -0.3)});
  out.push({t: 'rect', x: -4.5 * k, y: -tail - 5 * k, w: 9 * k, h: tail - (o.contracted ? 10 : 0) * k, fill: c, grad: [shadeHex(c, -0.3), shadeHex(c, 0.4), shadeHex(c, -0.3)], gdir: 'h', stroke: shadeHex(c, -0.5), sw: 0.8});
  const sheath = tail - (o.contracted ? 10 : 0) * k;
  for (let y = -tail - 2 * k; y < -tail - 5 * k + sheath; y += 3.2 * k) out.push({t: 'line', x1: -4.5 * k, y1: y, x2: 4.5 * k, y2: y, stroke: shadeHex(c, -0.5), w: 0.7, o: 0.7});
  if (o.contracted) out.push({t: 'rect', x: -1.6 * k, y: -15 * k, w: 3.2 * k, h: 22 * k, fill: shadeHex(c, -0.45)});
  out.push({t: 'poly', pts: [[-9 * k, -5 * k], [9 * k, -5 * k], [7 * k, 0], [-7 * k, 0]], fill: shadeHex(c, -0.35), close: true});
  return out;
}

/**
 * Vi khuẩn hình que (E. coli) cắt dọc: thành tế bào hai nét, tế bào chất, vùng nhân (DNA vòng cuộn), ribosome, plasmid tùy chọn, roi.
 * Gốc ở tâm; `w`, `h` là kích thước thân.
 */
export function bacterium(w: number, h: number, o: {plasmids?: Pt[]; plasmidColor?: string; insert?: string; nucleoid?: boolean | 'broken'; flagellum?: boolean; fill?: string; seed?: number} = {}): Shape[] {
  const r = h / 2;
  const body = `M${-w / 2 + r} ${-r} H${w / 2 - r} A${r} ${r} 0 0 1 ${w / 2 - r} ${r} H${-w / 2 + r} A${r} ${r} 0 0 1 ${-w / 2 + r} ${-r} Z`;
  const fill = o.fill ?? '#E3EEDC';
  const out: Shape[] = [];
  if (o.flagellum) out.push({t: 'path', d: `M${w / 2 - 2} 2 c12 -10 18 10 30 0 s18 10 30 0`, stroke: '#7A8B6A', w: 1.4});
  out.push(
    {t: 'path', d: body, fill, grad: [shadeHex(fill, 0.5), fill, shadeHex(fill, -0.12)], gdir: 'v', stroke: '#5E7A4E', w: 3},
    {t: 'path', d: `M${-w / 2 + r} ${-r + 3.5} H${w / 2 - r} A${r - 3.5} ${r - 3.5} 0 0 1 ${w / 2 - r} ${r - 3.5} H${-w / 2 + r} A${r - 3.5} ${r - 3.5} 0 0 1 ${-w / 2 + r} ${-r + 3.5} Z`, stroke: '#9BB48A', w: 1},
  );
  const rnd = (i: number) => ((Math.sin(i * 12.9898 + (o.seed ?? 0) * 7.1) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < 22; i++) out.push({t: 'circle', cx: (rnd(i) - 0.5) * (w - h * 0.9), cy: (rnd(i + 40) - 0.5) * (h - 10), r: 1.2, fill: '#6B7F5C', o: 0.5});
  if (o.nucleoid) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const rr = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.09 * Math.sin(a * 9);
      pts.push([Math.cos(a) * w * 0.17 * rr - w * 0.08, Math.sin(a) * h * 0.24 * rr]);
    }
    out.push(o.nucleoid === 'broken' ? {t: 'poly', pts, stroke: '#64748B', w: 1.6, close: false, dash: '4 7', o: 0.6} : {t: 'poly', pts, stroke: '#475569', w: 1.8, close: true});
  }
  for (const [px, py] of o.plasmids ?? []) out.push(...plasmid(7, {insert: o.insert, color: o.plasmidColor}).map((s) => shift(s, px, py)));
  return out;
}

/** Plasmid: DNA vòng sợi kép; `insert` = màu đoạn gene đã ghép; `open` = bị cắt hở (hai đầu dính). Gốc ở tâm, bán kính r. */
export function plasmid(r: number, o: {insert?: string; open?: boolean; color?: string; marker?: string} = {}): Shape[] {
  const col = o.color ?? '#2F8F5B';
  const out: Shape[] = [];
  const arc = (rr: number, a0: number, a1: number) => {
    const p0 = [rr * Math.cos(a0), rr * Math.sin(a0)];
    const p1 = [rr * Math.cos(a1), rr * Math.sin(a1)];
    return `M${r1(p0[0])} ${r1(p0[1])} A${rr} ${rr} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${r1(p1[0])} ${r1(p1[1])}`;
  };
  const gap = o.open ? 0.32 : 0;
  const top = -Math.PI / 2;
  const thick = Math.max(1.6, r * 0.09);
  for (const rr of [r, r - thick * 1.7]) out.push(o.open ? {t: 'path', d: arc(rr, top + gap / 2, top + 2 * Math.PI - gap / 2), stroke: col, w: thick} : {t: 'circle', cx: 0, cy: 0, r: rr, stroke: col, w: thick});
  if (o.marker) out.push({t: 'path', d: arc(r - thick * 0.85, Math.PI * 0.55, Math.PI * 0.95), stroke: o.marker, w: thick * 2.6, o: 0.85});
  if (o.insert) out.push({t: 'path', d: arc(r - thick * 0.85, top - 0.55, top + 0.55), stroke: o.insert, w: thick * 3});
  if (o.open) {
    // hai đầu dính so le
    const e = (a: number, s: number) => [r1((r - thick * 0.85) * Math.cos(a)), r1((r - thick * 0.85) * Math.sin(a)), s] as const;
    for (const [x, y, s] of [e(top - gap / 2, -1), e(top + gap / 2, 1)]) out.push({t: 'line', x1: x, y1: y - 4, x2: x + s * 3, y2: y - 4, stroke: '#D9481C', w: 2.2});
  }
  return out;
}

// ================================================================== DNA
const BASE_COL: Record<string, string> = {A: '#E5533D', T: '#E8B23A', G: '#3C8D4F', C: '#3B6FD0', U: '#B0569A'};
const SEQ = 'ATGCGTACCTGAAGCTTGCATGGCTA';
/**
 * Mạch đơn DNA nằm ngang dài `len` (gốc ở đầu trái, trên trục y = 0): khung đường – phosphate (nét đậm có hạt phosphate) và
 * các base nhô về phía `side` (+1 xuống, −1 lên) dài `stub`. `ends` ghi 5′ / 3′ ở đầu trái / phải. `arrow` thêm mũi tên ở đầu 3′ (chiều kéo dài).
 */
export function strand(len: number, color: string, o: {side?: 1 | -1; stub?: number; ends?: [string, string]; arrow?: 'L' | 'R'; offset?: number; dense?: number; w?: number; rna?: boolean} = {}): Shape[] {
  const side = o.side ?? 1;
  const stub = o.stub ?? 6;
  const step = o.dense ?? 9;
  const out: Shape[] = [];
  for (let x = step / 2, i = o.offset ?? 0; x < len; x += step, i++) {
    const b = SEQ[i % SEQ.length];
    out.push({t: 'line', x1: x, y1: 0, x2: x, y2: side * stub, stroke: BASE_COL[o.rna && b === 'T' ? 'U' : b], w: 3});
  }
  out.push({t: 'line', x1: 0, y1: 0, x2: len, y2: 0, stroke: color, w: o.w ?? 4});
  for (let x = step / 2; x < len; x += step * 2) out.push({t: 'circle', cx: x, cy: 0, r: 1.3, fill: '#FFFFFF', o: 0.75});
  if (o.arrow) {
    const x = o.arrow === 'R' ? len : 0;
    const d = o.arrow === 'R' ? 1 : -1;
    out.push({t: 'poly', pts: [[x + d * 9, 0], [x - d * 1, -6], [x - d * 1, 6]], fill: color, close: true});
  }
  if (o.ends) {
    const dy = -side * 8;
    const ink = shadeHex(color, -0.35);
    if (o.ends[0]) out.push({t: 'text', x: o.arrow === 'L' ? -12 : -4, y: dy + 4, s: o.ends[0], size: 11, anchor: 'end', fill: ink, bold: true});
    if (o.ends[1]) out.push({t: 'text', x: len + (o.arrow === 'R' ? 12 : 4), y: dy + 4, s: o.ends[1], size: 11, anchor: 'start', fill: ink, bold: true});
  }
  return out;
}

/**
 * Chuỗi xoắn kép DNA nằm ngang (nhìn nghiêng): hai mạch khung lượn sin bắt chéo nhau, các cặp base bổ sung màu (A–T, G–C).
 * Gốc ở đầu trái, trục y = 0; `amp` = nửa bề rộng xoắn; `hi` = đoạn [x0, x1] tô màu gene.
 */
export function helix(len: number, o: {amp?: number; pitch?: number; c1?: string; c2?: string; hi?: [number, number, string]; phase?: number} = {}): Shape[] {
  const amp = o.amp ?? 12;
  const pitch = o.pitch ?? 60;
  const c1 = o.c1 ?? '#3B4A8C';
  const c2 = o.c2 ?? '#6C8AD6';
  const ph = o.phase ?? 0;
  const out: Shape[] = [];
  const y = (x: number, s: number) => s * amp * Math.sin((2 * Math.PI * x) / pitch + ph);
  if (o.hi) out.push({t: 'rect', x: o.hi[0], y: -amp - 5, w: o.hi[1] - o.hi[0], h: amp * 2 + 10, rx: 6, fill: o.hi[2], o: 0.28});
  for (let x = 3, i = 0; x < len; x += 6, i++) {
    const b = SEQ[i % SEQ.length];
    const pair = {A: 'T', T: 'A', G: 'C', C: 'G'}[b as 'A'] as string;
    const ya = y(x, 1);
    const yb = y(x, -1);
    const mid = (ya + yb) / 2;
    if (Math.abs(ya - yb) < 3) continue;
    out.push({t: 'line', x1: x, y1: ya, x2: x, y2: mid, stroke: BASE_COL[b], w: 2.4}, {t: 'line', x1: x, y1: mid, x2: x, y2: yb, stroke: BASE_COL[pair], w: 2.4});
  }
  const back = (s: number): Pt[] => Array.from({length: Math.ceil(len / 3) + 1}, (_, i) => [Math.min(len, i * 3), y(Math.min(len, i * 3), s)] as Pt);
  out.push({t: 'poly', pts: back(-1), stroke: c2, w: 3.4, close: false}, {t: 'poly', pts: back(1), stroke: c1, w: 3.4, close: false});
  if (o.hi) out.push({t: 'poly', pts: back(1).filter(([x]) => x >= o.hi![0] && x <= o.hi![1]), stroke: o.hi[2], w: 3.6, close: false}, {t: 'poly', pts: back(-1).filter(([x]) => x >= o.hi![0] && x <= o.hi![1]), stroke: shadeHex(o.hi[2], 0.2), w: 3.6, close: false});
  return out;
}

/** Enzyme / protein dạng khối cầu lồi lõm (hình giọt có khe hoạt động); gốc ở tâm. */
export function enzyme(r: number, color: string, notch = true): Shape[] {
  const pts: Pt[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (2 * Math.PI * i) / 48;
    let rr = r * (1 + 0.08 * Math.sin(a * 5 + 0.7) + 0.05 * Math.sin(a * 9));
    // khe hoạt động ở phía dưới (góc π/2 trong hệ y hướng xuống)
    if (notch) rr *= 1 - 0.38 * Math.exp(-((a - Math.PI / 2) ** 2) / 0.06);
    pts.push([Math.cos(a) * rr * 1.15, Math.sin(a) * rr * 0.9]);
  }
  return [{t: 'poly', pts, fill: color, grad: [shadeHex(color, 0.55), color, shadeHex(color, -0.25)], gdir: 'r', stroke: shadeHex(color, -0.45), w: 1.3, close: true}];
}

// ================================================================== nơ-ron, synapse
/**
 * Nơ-ron nằm ngang: thân (gốc tại tâm thân) có nhân và sợi nhánh, sợi trục dài `len` sang phải có bao myelin, eo Ranvier và cúc tận cùng.
 * `color` màu thân; `myelin` false cho sợi trục trần (nơ-ron trung gian).
 */
export function neuron(len: number, color: string, o: {myelin?: boolean; dendrites?: boolean; terminals?: number} = {}): Shape[] {
  const out: Shape[] = [];
  const r = 12;
  if (o.dendrites ?? true)
    for (const [a, l] of [[2.2, 26], [2.9, 30], [3.6, 24], [4.3, 22], [1.6, 20]] as [number, number][]) {
      const x1 = Math.cos(a) * r;
      const y1 = Math.sin(a) * r;
      const x2 = Math.cos(a) * (r + l);
      const y2 = Math.sin(a) * (r + l);
      out.push({t: 'path', d: `M${r1(x1)} ${r1(y1)} Q${r1((x1 + x2) / 2 + 4)} ${r1((y1 + y2) / 2 - 3)} ${r1(x2)} ${r1(y2)}`, stroke: shadeHex(color, -0.25), w: 2.6});
      out.push({t: 'line', x1: x2, y1: y2, x2: x2 + Math.cos(a + 0.6) * 9, y2: y2 + Math.sin(a + 0.6) * 9, stroke: shadeHex(color, -0.25), w: 1.4}, {t: 'line', x1: x2, y1: y2, x2: x2 + Math.cos(a - 0.6) * 9, y2: y2 + Math.sin(a - 0.6) * 9, stroke: shadeHex(color, -0.25), w: 1.4});
    }
  out.push({t: 'line', x1: r - 2, y1: 0, x2: len, y2: 0, stroke: shadeHex(color, -0.3), w: 2.6});
  if (o.myelin ?? true) for (let x = r + 12; x + 20 < len - 8; x += 26) out.push({t: 'rect', x, y: -5, w: 21, h: 10, rx: 5, fill: '#F6EBD3', grad: ['#FFF8EA', '#E9D7AF'], stroke: '#C9B27E', sw: 0.8});
  const n = o.terminals ?? 3;
  for (let i = 0; i < n; i++) {
    const dy = (i - (n - 1) / 2) * 9;
    out.push({t: 'path', d: `M${len} 0 Q${len + 6} ${dy * 0.4} ${len + 12} ${dy}`, stroke: shadeHex(color, -0.3), w: 1.6}, {t: 'circle', cx: len + 14, cy: dy, r: 3.4, fill: shadeHex(color, 0.15), stroke: shadeHex(color, -0.4), w: 0.8, o: 1});
  }
  out.push({t: 'path', d: `M${-r} 0 C${-r} ${-r * 1.2} ${r * 0.6} ${-r * 1.2} ${r + 3} 0 C${r * 0.6} ${r * 1.2} ${-r} ${r * 1.2} ${-r} 0 Z`, fill: color, grad: [shadeHex(color, 0.5), color, shadeHex(color, -0.2)], gdir: 'r', stroke: shadeHex(color, -0.45), w: 1.2});
  out.push({t: 'circle', cx: -1, cy: 0, r: 4.2, fill: shadeHex(color, -0.35), o: 0.75});
  return out;
}

/** Synapse hóa học phóng to: cúc tận cùng chứa bóng chứa chất trung gian, khe synapse, màng sau có thụ thể; gốc ở giữa khe. `release` 0–1 bóng vỡ, chất khuếch tán. */
export function synapse(release = 0): Shape[] {
  const out: Shape[] = [
    {t: 'path', d: 'M-70 -34 C-40 -38 -14 -30 -6 -14 V14 C-14 30 -40 38 -70 34 Z', fill: '#CFE3F4', grad: ['#E8F2FB', '#B9D3EA'], gdir: 'h', stroke: '#4F7DA8', w: 1.6},
    {t: 'path', d: 'M6 -30 V30 C30 34 60 36 80 32 V-32 C60 -36 30 -34 6 -30 Z', fill: '#E6DDF3', grad: ['#D8CCEC', '#F1ECF8'], gdir: 'h', stroke: '#7C63A8', w: 1.6},
  ];
  const ves: Pt[] = [[-40, -14], [-30, 4], [-46, 14], [-22, -18], [-18, 14], [-54, -2]];
  ves.forEach(([x, y], i) => {
    const fused = release > 0 && i < 2;
    if (!fused) {
      out.push({t: 'circle', cx: x, cy: y, r: 6, fill: '#FFFFFF', stroke: '#4F7DA8', w: 1, o: 1});
      for (let k = 0; k < 4; k++) out.push({t: 'circle', cx: x + Math.cos(k * 1.7) * 2.6, cy: y + Math.sin(k * 1.7) * 2.6, r: 1, fill: '#D9481C', o: 1});
    }
  });
  if (release > 0) {
    out.push({t: 'path', d: 'M-6 -8 a5 5 0 0 0 0 10', stroke: '#4F7DA8', w: 1.2});
    for (let i = 0; i < 9; i++) out.push({t: 'circle', cx: -4 + ((i * 7) % 12) * release, cy: -14 + i * 3.6, r: 1.1, fill: '#D9481C', o: 1});
  }
  for (let y = -24; y <= 24; y += 12) out.push({t: 'path', d: `M6 ${y - 3} h5 v6 h-5`, stroke: '#7C63A8', w: 1.4, fill: release > 0 ? '#D9481C' : undefined, o: release > 0 ? 0.8 : 1});
  return out;
}

// ================================================================== phân tử bi – que
const ATOM: Record<string, [string, number]> = {C: ['#3F3F46', 8.5], H: ['#F5F5F4', 5.2], Br: ['#9A3412', 10], O: ['#DC2626', 8], N: ['#2563EB', 8], S: ['#EAB308', 9.5], V: ['#64748B', 9]};
/**
 * Phân tử bi – que: `atoms` = [kí hiệu, x, y, điện tích?], `bonds` = [i, j, bậc]. Màu CPK (C xám đen, H trắng, O đỏ, N lam, Br nâu đỏ).
 * Điện tích '+' vẽ kèm obitan p trống (hai thùy) cho carbocation.
 */
export function molecule(atoms: [string, number, number, string?][], bonds: [number, number, number][] = []): Shape[] {
  const out: Shape[] = [];
  for (const [i, j, ord] of bonds) {
    const [, x1, y1] = atoms[i];
    const [, x2, y2] = atoms[j];
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = (-(y2 - y1) / L) * 3;
    const ny = ((x2 - x1) / L) * 3;
    if (ord === 2) out.push({t: 'line', x1: x1 + nx, y1: y1 + ny, x2: x2 + nx, y2: y2 + ny, stroke: '#57534E', w: 2.2}, {t: 'line', x1: x1 - nx, y1: y1 - ny, x2: x2 - nx, y2: y2 - ny, stroke: '#57534E', w: 2.2});
    else out.push({t: 'line', x1, y1, x2, y2, stroke: '#57534E', w: 2.6});
  }
  for (const [el, x, y, q] of atoms) {
    const [c, r] = ATOM[el] ?? ['#A8A29E', 8];
    if (q === '+') out.push({t: 'path', d: ellD(x, y - 13, 5, 9), fill: '#FDE68A', stroke: '#B45309', w: 0.8, o: 0.6}, {t: 'path', d: ellD(x, y + 13, 5, 9), fill: '#FDE68A', stroke: '#B45309', w: 0.8, o: 0.6});
    out.push({t: 'circle', cx: x, cy: y, r, fill: c, stroke: shadeHex(c, -0.45), w: 0.8});
    if (r >= 8) out.push({t: 'text', x, y: y + 4, s: el, size: 11, fill: '#FFFFFF', bold: true});
    if (q) out.push({t: 'text', x: x + r + 3, y: y - r + 2, s: q, size: 13, fill: q === '+' ? '#B91C1C' : '#1D4ED8', bold: true, anchor: 'start'});
  }
  return out;
}

// ================================================================== vật thể khác của chuỗi bước
/** Mũi tên cong / thẳng của sơ đồ quy trình từ (x1, y1) tới (x2, y2), cong theo `bend` (px). */
export function flowArrow(x1: number, y1: number, x2: number, y2: number, color = '#78716C', bend = 0, w = 2): Shape[] {
  const mx = (x1 + x2) / 2 - ((y2 - y1) / (Math.hypot(x2 - x1, y2 - y1) || 1)) * bend;
  const my = (y1 + y2) / 2 + ((x2 - x1) / (Math.hypot(x2 - x1, y2 - y1) || 1)) * bend;
  const tx = x2 - mx;
  const ty = y2 - my;
  const L = Math.hypot(tx, ty) || 1;
  const ux = tx / L;
  const uy = ty / L;
  const bx = x2 - ux * 9;
  const by = y2 - uy * 9;
  return [
    {t: 'path', d: `M${r1(x1)} ${r1(y1)} Q${r1(mx)} ${r1(my)} ${r1(bx)} ${r1(by)}`, stroke: color, w},
    {t: 'poly', pts: [[x2, y2], [bx - uy * 4.5, by + ux * 4.5], [bx + uy * 4.5, by - ux * 4.5]], fill: color, close: true},
  ];
}

/** Phân tử ATP thu gọn: base adenine (lục giác) – ribose (ngũ giác) – ba phosphate (chấm vàng); gốc ở adenine. `n` số phosphate (2 = ADP). */
export function atp(n = 3, scale = 1): Shape[] {
  const k = scale;
  const hex: Pt[] = Array.from({length: 6}, (_, i) => [Math.cos((i * Math.PI) / 3) * 7 * k, Math.sin((i * Math.PI) / 3) * 7 * k] as Pt);
  const pent: Pt[] = Array.from({length: 5}, (_, i) => [14 * k + Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / 5) * 6 * k, 6 * k + Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / 5) * 6 * k] as Pt);
  const out: Shape[] = [{t: 'poly', pts: hex, fill: '#93C5FD', stroke: '#1E40AF', w: 1, close: true}, {t: 'poly', pts: pent, fill: '#FCD34D', stroke: '#92400E', w: 1, close: true}];
  for (let i = 0; i < n; i++) out.push({t: 'line', x1: 19 * k + i * 9 * k, y1: 6 * k, x2: 26 * k + i * 9 * k, y2: 6 * k, stroke: '#57534E', w: 1.4}, {t: 'circle', cx: 26 * k + i * 9 * k, cy: 6 * k, r: 3.6 * k, fill: '#F59E0B', stroke: '#92400E', w: 0.8});
  return out;
}
/** Chuỗi carbon (C nối nhau) nằm ngang, gốc ở nguyên tử đầu; dùng vẽ glucose 6C, pyruvate 3C… `ring` = vòng lục giác. */
export function carbonChain(n: number, color: string, ring = false, gap = 15): Shape[] {
  const pts: Pt[] = ring ? Array.from({length: n}, (_, i) => [Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n) * gap * 1.1, Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / n) * gap * 1.1] as Pt) : Array.from({length: n}, (_, i) => [i * gap, i % 2 ? 6 : -6] as Pt);
  const out: Shape[] = [];
  for (let i = 0; i < pts.length - (ring ? 0 : 1); i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    out.push({t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#57534E', w: 2.2});
  }
  if (ring) out.push({t: 'circle', cx: 0, cy: 0, r: gap * 1.4, fill: color, o: 0.22});
  for (const [x, y] of pts) out.push({t: 'circle', cx: x, cy: y, r: 5, fill: '#3F3F46', stroke: '#18181B', w: 0.6, o: 1});
  return out;
}
