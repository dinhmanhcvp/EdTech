/**
 * Đặt chữ vào chỗ trống cho hình quang học và đồ thị: mỗi nhãn đưa vài chỗ ưu tiên, lấy chỗ ít đè lên chữ khác, lên vật và lên tia nhất.
 * Khác `labels.ts` (nhãn đi theo mũi tên lực): ở đây tia sáng và đường cong phải tránh do cảnh tự khai báo.
 */
import {txt} from '../presets/sceneKit';
import type {Shape} from '../presets/types';
import {textBox} from './labels';

type XY = [number, number];
type Text = Extract<Shape, {t: 'text'}>;
export type Spot = [number, number, Text['anchor']?];
type Box = [number, number, number, number];

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
/** các chỗ quanh một điểm: dưới, trên, phải, trái, rồi bốn góc, rồi xa hơn */
export const near = (x: number, y: number, r = 14): Spot[] => [r, r + 14].flatMap((q): Spot[] => [[x, y + q + 6], [x, y - q + 2], [x + q, y + 5, 'start'], [x - q, y + 5, 'end'], [x + q * 0.7, y + q + 5, 'start'], [x - q * 0.7, y + q + 5, 'end'], [x + q * 0.7, y - q + 3, 'start'], [x - q * 0.7, y - q + 3, 'end']]);

export function labeler(W: number, H: number) {
  const boxes: Box[] = [];
  const segs: [XY, XY][] = [];
  const cost = (b: Box) => {
    const off = (b[2] - b[0]) * (b[3] - b[1]) - overlap(b, [3, 2, W - 3, H - 2]);
    const over = segs.reduce((q, [p, r]) => {
      const n = Math.ceil(Math.hypot(r[0] - p[0], r[1] - p[1]) / 4);
      for (let i = 0; i <= n; i++) {
        const [x, y] = [p[0] + ((r[0] - p[0]) * i) / (n || 1), p[1] + ((r[1] - p[1]) * i) / (n || 1)];
        if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) q += 6;
      }
      return q;
    }, 0);
    return off * 40 + boxes.reduce((q, k) => q + overlap(b, k), 0) * 4 + over;
  };
  return {
    /** vật phải tránh */
    block: (x0: number, y0: number, x1: number, y1: number) => void boxes.push([Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)]),
    /** đường gấp khúc phải tránh */
    line: (...pts: XY[]) => pts.slice(1).forEach((p, i) => segs.push([pts[i], p])),
    put: (s: string, spots: Spot[], o: Partial<Text> = {}): Shape => {
      const made = spots.map(([x, y, anchor = 'middle']) => txt(x, y, s, {size: 14, bold: true, halo: true, ...o, anchor}) as Text);
      const best = made.map((q, i) => ({q, b: textBox(q), i})).map((q) => ({...q, c: cost(q.b) + q.i})).sort((a, b) => a.c - b.c)[0];
      boxes.push(best.b);
      return best.q;
    },
  };
}
