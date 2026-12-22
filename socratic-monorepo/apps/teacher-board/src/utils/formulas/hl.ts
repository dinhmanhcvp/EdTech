import type {Shape} from '../presets/types';

/**
 * Hình LÀM NỔI trên cảnh SVG: nét hổ phách đậm có quầng sáng, vẽ chồng lên hình gốc (hình gốc được làm mờ bớt khi có đối tượng được chọn).
 * Mọi hàm trả Shape[] nên nối thẳng vào kết quả `marks`.
 */
export const HL = '#F59E0B';
export const HL_DARK = '#B45309';
const HALO = 0.3;

export const hLine = (x1: number, y1: number, x2: number, y2: number, o: {w?: number; dash?: string} = {}): Shape[] => [
  {t: 'line', x1, y1, x2, y2, stroke: HL, w: (o.w ?? 4) + 7, o: HALO},
  {t: 'line', x1, y1, x2, y2, stroke: HL, w: o.w ?? 4, dash: o.dash},
];

export const hArrow = (x1: number, y1: number, x2: number, y2: number, o: {w?: number} = {}): Shape[] => [
  {t: 'line', x1, y1, x2, y2, stroke: HL, w: (o.w ?? 4) + 7, o: HALO},
  {t: 'line', x1, y1, x2, y2, stroke: HL, w: o.w ?? 4, arrow: true},
];

/** vòng tròn viền sáng (nhấn một vật hay một điểm) */
export const hRing = (cx: number, cy: number, r: number, w = 3.5): Shape[] => [
  {t: 'circle', cx, cy, r, stroke: HL, w: w + 7, o: HALO},
  {t: 'circle', cx, cy, r, stroke: HL, w},
];

/** đĩa tô mờ (một vùng, một vật tròn) */
export const hDisc = (cx: number, cy: number, r: number): Shape[] => [
  {t: 'circle', cx, cy, r, fill: HL, o: 0.28},
  {t: 'circle', cx, cy, r, stroke: HL, w: 3},
];

export const hRect = (x: number, y: number, w: number, h: number, o: {fill?: boolean; rx?: number} = {}): Shape[] => [
  ...(o.fill === false ? [] : [{t: 'rect', x, y, w, h, rx: o.rx ?? 4, fill: HL, o: 0.22} as Shape]),
  {t: 'rect', x: x - 1, y: y - 1, w: w + 2, h: h + 2, rx: o.rx ?? 4, stroke: HL, sw: 3.2},
];

export const hPoly = (pts: [number, number][], o: {close?: boolean; fill?: boolean; w?: number; dash?: string} = {}): Shape[] => {
  const close = o.close ?? true;
  const out: Shape[] = [];
  if (close && o.fill !== false) out.push({t: 'poly', pts, fill: HL, o: 0.25});
  out.push({t: 'poly', pts, stroke: HL, w: (o.w ?? 3.6) + 7, close, o: HALO}, {t: 'poly', pts, stroke: HL, w: o.w ?? 3.6, close, dash: o.dash});
  return out;
};

/** đường cong theo dãy điểm (đồ thị, quỹ đạo) */
export const hCurve = (pts: [number, number][], w = 4): Shape[] => hPoly(pts, {close: false, w});

/** cung góc quanh (cx, cy): góc a0→a1 (độ, đo từ trục +x ngược chiều kim đồng hồ theo hình toán học; y màn hình hướng xuống) */
export const hArc = (cx: number, cy: number, r: number, a0: number, a1: number, o: {fill?: boolean} = {}): Shape[] => {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 4));
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    pts.push([cx + r * Math.cos(a), cy - r * Math.sin(a)]);
  }
  const out: Shape[] = [];
  if (o.fill) out.push({t: 'poly', pts: [[cx, cy], ...pts], fill: HL, o: 0.28});
  out.push(...hPoly(pts, {close: false, w: 3.6}));
  return out;
};

/** nhãn chữ đậm ở vị trí cho trước, nằm trên nền kem để luôn đọc được */
export const hTag = (x: number, y: number, s: string, o: {anchor?: 'start' | 'middle' | 'end'; size?: number} = {}): Shape[] => {
  const size = o.size ?? 13;
  const w = Math.max(18, s.length * size * 0.56 + 10);
  const x0 = o.anchor === 'start' ? x - 5 : o.anchor === 'end' ? x - w + 5 : x - w / 2;
  return [
    {t: 'rect', x: x0, y: y - size - 1, w, h: size + 8, rx: 6, fill: '#FFF7E0', stroke: HL, sw: 1.6, o: 0.96},
    {t: 'text', x, y: y + 2, s, size, fill: HL_DARK, anchor: o.anchor ?? 'middle', bold: true},
  ];
};

/** đoạn đo có hai đầu chặn và nhãn (độ dài, khoảng cách): song song với đoạn (x1,y1)-(x2,y2), lệch `off` px */
export const hSpan = (x1: number, y1: number, x2: number, y2: number, label?: string, off = 0): Shape[] => {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / L;
  const ny = (x2 - x1) / L;
  const ax = x1 + nx * off;
  const ay = y1 + ny * off;
  const bx = x2 + nx * off;
  const by = y2 + ny * off;
  const out: Shape[] = [...hLine(ax, ay, bx, by, {w: 3}), ...hLine(ax + nx * 7, ay + ny * 7, ax - nx * 7, ay - ny * 7, {w: 3}), ...hLine(bx + nx * 7, by + ny * 7, bx - nx * 7, by - ny * 7, {w: 3})];
  if (label) out.push(...hTag((ax + bx) / 2 + nx * 16, (ay + by) / 2 + ny * 16, label));
  return out;
};

/** đường gióng đứt nét (hình chiếu của một điểm lên trục) */
export const hGuide = (x1: number, y1: number, x2: number, y2: number): Shape[] => hLine(x1, y1, x2, y2, {w: 2.6, dash: '6 5'});

/** dấu góc vuông tại (x, y), hai cạnh hướng (ux,uy) và (vx,vy) đã chuẩn hóa */
export const hRightAngle = (x: number, y: number, ux: number, uy: number, vx: number, vy: number, s = 11): Shape[] =>
  hPoly([[x + ux * s, y + uy * s], [x + (ux + vx) * s, y + (uy + vy) * s], [x + vx * s, y + vy * s]], {close: false, w: 2.6});

/** gộp nhiều mảng hình */
export const hAll = (...parts: (Shape[] | Shape | false | null | undefined)[]): Shape[] => parts.flatMap((q) => (!q ? [] : Array.isArray(q) ? q : [q]));

// ---------------------------------------------------------------- chọn hình đang vẽ rồi làm nổi chính nó
const same = (a: string | undefined, b: string | undefined) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

/** làm nổi chính hình đó (cùng tọa độ): đường → nét vàng, mũi tên giữ đầu mũi, vòng/đĩa, khung, đa giác, đường cong, chữ → nhãn */
export function lit(sh: Shape | undefined | null): Shape[] {
  if (!sh) return [];
  switch (sh.t) {
    case 'line':
      return sh.arrow ? hArrow(sh.x1, sh.y1, sh.x2, sh.y2, {w: Math.max(3.4, (sh.w ?? 2.4) + 1.2)}) : hLine(sh.x1, sh.y1, sh.x2, sh.y2, {w: Math.max(3.6, (sh.w ?? 2) + 1.4), dash: sh.dash});
    case 'circle':
      return sh.r > 14 && !sh.fill ? hRing(sh.cx, sh.cy, sh.r) : hDisc(sh.cx, sh.cy, sh.r + 2);
    case 'rect':
      return hRect(sh.x, sh.y, sh.w, sh.h, {rx: sh.rx});
    case 'poly':
      return hPoly(sh.pts, {close: sh.close !== false, fill: !!sh.fill});
    case 'path':
      return [{t: 'path', d: sh.d, stroke: HL, w: (sh.w ?? 2) + 7, o: HALO}, {t: 'path', d: sh.d, stroke: HL, w: (sh.w ?? 2) + 1.6}];
    case 'text':
      return hTag(sh.x, sh.y, sh.s, {anchor: sh.anchor, size: Math.max(12, sh.size ?? 12)});
  }
}
export const litAll = (shs: (Shape | undefined | null)[]): Shape[] => shs.flatMap(lit);

// dấu vật cầm của bảng phấn (gripMark) không phải hình để làm nổi
const shapesOf = (c: {shapes?: Shape[]}) => (c.shapes ?? []).filter((s) => !('grip' in s && s.grip));
/** mũi tên (đường có đầu mũi) theo màu nét */
export const arrowsOf = (c: {shapes?: Shape[]}, color?: string): Extract<Shape, {t: 'line'}>[] => shapesOf(c).filter((s): s is Extract<Shape, {t: 'line'}> => s.t === 'line' && !!s.arrow && (!color || same(s.stroke, color)));
/** đường thường (không mũi tên) theo màu nét */
export const linesOf = (c: {shapes?: Shape[]}, color?: string): Extract<Shape, {t: 'line'}>[] => shapesOf(c).filter((s): s is Extract<Shape, {t: 'line'}> => s.t === 'line' && !s.arrow && (!color || same(s.stroke, color)));
/** chữ có nội dung khớp */
export const textsOf = (c: {shapes?: Shape[]}, re: RegExp | string): Extract<Shape, {t: 'text'}>[] =>
  shapesOf(c).filter((s): s is Extract<Shape, {t: 'text'}> => s.t === 'text' && (typeof re === 'string' ? s.s === re : re.test(s.s)));
/** vòng tròn theo màu tô hoặc màu nét */
export const circlesOf = (c: {shapes?: Shape[]}, color?: string): Extract<Shape, {t: 'circle'}>[] =>
  shapesOf(c).filter((s): s is Extract<Shape, {t: 'circle'}> => s.t === 'circle' && (!color || same(s.fill, color) || same(s.stroke, color)));
export const polysOf = (c: {shapes?: Shape[]}, color?: string): Extract<Shape, {t: 'poly'}>[] =>
  shapesOf(c).filter((s): s is Extract<Shape, {t: 'poly'}> => s.t === 'poly' && (!color || same(s.fill, color) || same(s.stroke, color)));
export const rectsOf = (c: {shapes?: Shape[]}, color?: string): Extract<Shape, {t: 'rect'}>[] =>
  shapesOf(c).filter((s): s is Extract<Shape, {t: 'rect'}> => s.t === 'rect' && (!color || same(s.fill, color) || same(s.stroke, color)));
