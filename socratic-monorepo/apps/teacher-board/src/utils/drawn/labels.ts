/**
 * Mũi tên lực và nhãn của nó cho các hình có bố cục tùy nét vẽ: vẽ hết vật, dây, mũi tên trước, rồi mới tìm chỗ trống cho từng nhãn,
 * nên ở mọi giá trị thanh trượt nhãn không đè nhau, không đè vật, không bị cắt ở mép.
 */
import {dot, txt} from '../presets/sceneKit';
import type {Shape} from '../presets/types';
import type {XY} from './look';

type Text = Extract<Shape, {t: 'text'}>;
type Box = [number, number, number, number];
/** bề rộng một chữ (em) của phông không chân đậm, ước lượng hơi dư */
const em = (c: string) => (c === '\u2060' ? 0 : c === ' ' ? 0.28 : /[.,:;|il'!()]/.test(c) ? 0.3 : /[₀-₉ₓᵧₐ⁰-⁹°jtfr]/.test(c) ? 0.42 : /[mwMW%]/.test(c) ? 0.88 : c !== c.toLowerCase() ? 0.7 : 0.58);
export const textBox = (q: Text): Box => {
  const z = Math.max(q.size ?? 12, 11);
  const w = [...q.s.normalize('NFC')].reduce((s, c) => s + em(c), 0) * z;
  const x = q.anchor === 'start' ? q.x : q.anchor === 'end' ? q.x - w : q.x - w / 2;
  return [x, q.y - 0.76 * z, x + w, q.y + 0.2 * z];
};
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const covers = (q: Shape, x: number, y: number): boolean => {
  if (q.t === 'circle') return Math.hypot(x - q.cx, y - q.cy) < q.r;
  if (q.t === 'rect') return x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h;
  if (q.t !== 'poly') return false;
  let odd = false;
  q.pts.forEach(([ax, ay], i) => {
    const [bx, by] = q.pts[(i + 1) % q.pts.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  });
  return odd;
};
export const areaOf = (q: Shape) => {
  if (q.t === 'rect') return q.w * q.h;
  if (q.t === 'circle') return Math.PI * q.r * q.r;
  if (q.t !== 'poly') return 0;
  return Math.abs(q.pts.reduce((s, [ax, ay], i) => s + ax * q.pts[(i + 1) % q.pts.length][1] - q.pts[(i + 1) % q.pts.length][0] * ay, 0)) / 2;
};

export interface ForceLayer {
  /**
   * Mũi tên từ o theo hướng d, dài len px; nhãn tự tìm chỗ quanh đầu mũi tên.
   * `side`: thử phía trái (−1) hay phải (1) trước, với mũi tên đứng; `clear`: nửa bề ngang của vật, để nhãn tránh hẳn ra ngoài vật;
   * `fixed`: đầu chạm vào vật ('e' khi lực đẩy vẽ từ ngoài vào)
   */
  force: (o: XY, d: XY, len: number, name: string, col: string, side?: 1 | -1, clear?: number, fixed?: 'o' | 'e') => void;
  /** chỉ tìm chỗ cho nhãn của một mũi tên đã vẽ */
  tag: (o: XY, d: XY, len: number, name: string, col: string, size?: number, side?: 1 | -1, clear?: number) => void;
  /** chữ không có mũi tên: thử lần lượt các chỗ trong `spots` (tâm chữ) */
  note: (s: string, spots: XY[], col: string, size?: number) => void;
  /** đặt mọi nhãn, trả hình đủ */
  done: () => Shape[];
}
/** `out`: các hình đã vẽ (vật, dây, dòng chữ cố định); vẽ thêm vào chính nó trước khi gọi `done` */
export function forceLayer(out: Shape[], W: number, H: number): ForceLayer {
  const asks: {s: string; col: string; size: number; spots: (w: number, h: number) => XY[]}[] = [];
  return {
    force(o, d, len, name, col, side, clear, fixed = 'o') {
      if (!(len >= 3)) return;
      out.push({t: 'line', x1: o[0], y1: o[1], x2: o[0] + d[0] * len, y2: o[1] + d[1] * len, stroke: col, w: 3.6, arrow: true, vec: fixed}, dot(o[0], o[1], 3, col));
      if (name) this.tag(o, d, len, name, col, 14, side, clear);
    },
    tag(o, d, len, name, col, size = 14, side, clear = 0) {
      const e: XY = [o[0] + d[0] * len, o[1] + d[1] * len];
      const n: XY = [-d[1], d[0]];
      asks.push({s: name, col, size, spots: (w, h) => {
        const reach = (v: XY) => (Math.abs(v[0]) * w + Math.abs(v[1]) * h) / 2;
        const beside = (back: number, z: number, gap: number): XY => [e[0] - d[0] * back + n[0] * z * (reach(n) + gap), e[1] - d[1] * back + n[1] * z * (reach(n) + gap)];
        const past = (gap: number, off = 0): XY => [e[0] + d[0] * (reach(d) + gap) + n[0] * off, e[1] + d[1] * (reach(d) + gap) + n[1] * off];
        const tail = (off: number): XY => [o[0] - d[0] * (reach(d) + 8) + n[0] * off, o[1] - d[1] * (reach(d) + 8) + n[1] * off];
        // bên phải trước với mũi tên đứng, bên trên trước với mũi tên ngang
        const s = side ? side * (Math.sign(n[0]) || 1) : n[0] - n[1] > 0 ? 1 : -1;
        return [...(side ? [beside(6, s, 7)] : []), past(4), beside(6, s, 7), beside(6, -s, 7), beside(len * 0.45, s, 7), beside(len * 0.45, -s, 7), past(4, w / 2 + 6), past(4, -w / 2 - 6), past(18), beside(-12, s, 12), beside(-12, -s, 12), beside(len * 0.7, s, 18), beside(len * 0.7, -s, 18), past(34), ...(clear ? [beside(4, s, clear), beside(4, -s, clear), beside(len, s, clear), beside(len, -s, clear), past(clear), tail(0), tail(h + 4), tail(-h - 4)] : [])];
      }});
    },
    note: (s, spots, col, size = 14) => void asks.push({s, col, size, spots: () => spots}),
    done() {
      const solids = out.filter((q) => 'grad' in q && q.grad && (q.o ?? 1) > 0.85).map((q) => ({q, big: areaOf(q) > 15000}));
      const lines = out.flatMap((q) => (q.t === 'line' && !q.dash ? [{q, cost: q.arrow ? 40 : 3}] : []));
      const boxes = out.flatMap((q) => (q.t === 'text' && q.s ? [textBox(q)] : []));
      for (const {s, col, size, spots} of asks) {
        const [, , w, h] = textBox({t: 'text', x: 0, y: 0.76 * size, s, size, anchor: 'start'});
        let best: {cost: number; c: XY} | null = null;
        spots(w, h).forEach((c, i) => {
          const b: Box = [c[0] - w / 2, c[1] - h / 2, c[0] + w / 2, c[1] + h / 2];
          const wide: Box = [b[0] - 2, b[1] - 1, b[2] + 2, b[3] + 1];
          let cost = i * 0.5;
          // phần phạt chỉ cộng thêm: đã không hơn chỗ tốt nhất thì thôi, khỏi xét tiếp (hàm này chạy mỗi khung hình)
          const lost = () => !!best && cost >= best.cost;
          if (lost()) return;
          if (wide[0] < 2 || wide[1] < 1 || wide[2] > W - 2 || wide[3] > H - 1) cost += 400;
          for (const q of boxes) if (shared(wide, q)) cost += 60 + shared(wide, q);
          if (lost()) return;
          const pts = [0, 0.33, 0.67, 1].flatMap((u) => [0, 0.5, 1].map((v): XY => [b[0] + u * w, b[1] + v * h]));
          for (const {q, big} of solids) {
            const k = pts.filter(([x, y]) => covers(q, x, y)).length;
            // nằm trọn trên mặt gỗ rộng thì vẫn đọc rõ; vắt qua mép hay đè lên vật thì không
            if (k) cost += big && k === pts.length ? 6 : 20 + 3 * k;
          }
          if (lost()) return;
          for (const {q, cost: z} of lines) if (Array.from({length: 25}, (_, j) => j / 24).some((u) => { const [x, y] = [q.x1 + (q.x2 - q.x1) * u, q.y1 + (q.y2 - q.y1) * u]; return x > b[0] && x < b[2] && y > b[1] && y < b[3]; })) cost += z;
          if (!best || cost < best.cost) best = {cost, c};
        });
        const c = best!.c;
        const t = txt(c[0], c[1] + 0.28 * size, s, {size, bold: true, fill: col, halo: true}) as Text;
        out.push(t);
        boxes.push(textBox(t));
      }
      return out;
    },
  };
}
