import {HL, HL_DARK} from './hl';

/** Hàm làm nổi cho canvas 2D (cùng phong cách với hl.ts của cảnh SVG): nét vàng có quầng, nhãn đậm trên nền kem. */
export const cLine = (g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, o: {w?: number; dash?: number[]} = {}) => {
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(245,158,11,0.3)';
  g.lineWidth = (o.w ?? 4) + 7;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
  g.strokeStyle = HL;
  g.lineWidth = o.w ?? 4;
  g.setLineDash(o.dash ?? []);
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
  g.restore();
};
export const cArrow = (g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w = 4) => {
  cLine(g, x1, y1, x2, y2, {w});
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 3) return;
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const h = Math.min(12 + w, L * 0.7);
  g.save();
  g.fillStyle = HL;
  g.beginPath();
  g.moveTo(x2 + ux * 2, y2 + uy * 2);
  g.lineTo(x2 - ux * h - uy * h * 0.42, y2 - uy * h + ux * h * 0.42);
  g.lineTo(x2 - ux * h + uy * h * 0.42, y2 - uy * h - ux * h * 0.42);
  g.closePath();
  g.fill();
  g.restore();
};
export const cGuide = (g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => cLine(g, x1, y1, x2, y2, {w: 2.6, dash: [6, 5]});
export const cRing = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.save();
  g.fillStyle = 'rgba(245,158,11,0.25)';
  g.strokeStyle = HL;
  g.lineWidth = 3.4;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.restore();
};
/** cung góc tại (x, y) từ góc a0 đến a1 (độ, toán học: ngược chiều kim đồng hồ, y màn hình hướng xuống) */
export const cArc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a0: number, a1: number) => {
  g.save();
  g.fillStyle = 'rgba(245,158,11,0.28)';
  g.strokeStyle = HL;
  g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, r, (-a0 * Math.PI) / 180, (-a1 * Math.PI) / 180, a1 > a0);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
};
export const cPath = (g: CanvasRenderingContext2D, pts: [number, number][], w = 4.5) => {
  if (pts.length < 2) return;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [col, lw] of [['rgba(245,158,11,0.3)', w + 7], [HL, w]] as const) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  g.restore();
};
export const cTag = (g: CanvasRenderingContext2D, x: number, y: number, s: string, anchor: 'left' | 'center' | 'right' = 'center') => {
  g.save();
  g.font = '700 11.5px ui-monospace, monospace';
  const w = g.measureText(s).width + 12;
  const x0 = anchor === 'left' ? x - 4 : anchor === 'right' ? x - w + 4 : x - w / 2;
  g.fillStyle = 'rgba(255,247,224,0.97)';
  g.strokeStyle = HL;
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(x0, y - 13, w, 19, 6);
  g.fill();
  g.stroke();
  g.fillStyle = HL_DARK;
  g.textAlign = 'left';
  g.fillText(s, x0 + 6, y + 1);
  g.restore();
};
export const cSpan = (g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, label?: string, off = 0) => {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / L;
  const ny = (x2 - x1) / L;
  const ax = x1 + nx * off;
  const ay = y1 + ny * off;
  const bx = x2 + nx * off;
  const by = y2 + ny * off;
  cLine(g, ax, ay, bx, by, {w: 3});
  cLine(g, ax + nx * 7, ay + ny * 7, ax - nx * 7, ay - ny * 7, {w: 3});
  cLine(g, bx + nx * 7, by + ny * 7, bx - nx * 7, by - ny * 7, {w: 3});
  if (label) cTag(g, (ax + bx) / 2 + nx * 16, (ay + by) / 2 + ny * 16, label);
};
/** phủ mờ cảnh gốc để hình làm nổi nổi lên */
export const cVeil = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.save();
  g.fillStyle = 'rgba(252,251,249,0.55)';
  g.fillRect(0, 0, W, H);
  g.restore();
};
