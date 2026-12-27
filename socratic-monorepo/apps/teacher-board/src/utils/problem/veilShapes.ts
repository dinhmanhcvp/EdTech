/** Phần hình của lớp che đáp số (`veil.ts`): mũi tên không theo tỉ lệ, trục đồ thị chỉ còn số đề cho. Hàm thuần trên `Shape[]`. */
import {forceLayer, textBox} from '../drawn/labels';
import {sig4} from '../presets/sceneKit';
import type {Shape} from '../presets/types';

type Line = Extract<Shape, {t: 'line'}>;
type Text = Extract<Shape, {t: 'text'}>;
type XY = [number, number];

// ------------------------------------------------------------------ trục
/**
 * Bỏ nét dựng, lưới và vạch cũ; đặt vạch ở đúng chỗ các số `marks(đơn vị, từ, đến)`, kèm một đường gióng mảnh thay cho lưới.
 * Tỉ lệ của trục suy từ các vạch cũ.
 */
export function veilAxes(all: Shape[], marks: (unit: string, lo: number, hi: number) => number[]): Shape[] {
  const ticks = all.flatMap((h, i) => (h.t === 'text' && h.tick ? [{h, line: all[i - 1], u: h.tick[0], v: h.tick[1]}] : []));
  const aids = all.filter((h): h is Line => h.t === 'line' && !!h.aid && !h.arrow);
  const kept = all.flatMap((h): Shape[] => {
    if (h.t === 'text') return h.tick || h.aid === '' ? [] : [h.aid ? {...h, s: h.aid} : h];
    return 'aid' in h && h.aid ? [] : [h];
  });
  const guides: Shape[] = [];
  const words: Shape[] = [];
  for (const flat of [true, false]) {
    // trục ngang: các số cùng hàng; trục đứng: cùng cột
    const row = ticks.filter((q) => ticks.some((o) => o !== q && (flat ? o.h.y === q.h.y && o.h.x !== q.h.x : o.h.x === q.h.x && o.h.y !== q.h.y)));
    if (row.length < 2) continue;
    const [a, b] = [row[0], row[row.length - 1]];
    const step = Math.abs((b.v - a.v) / (row.length - 1));
    const grid = aids.find((l) => (flat ? l.x1 === l.x2 && Math.abs(l.x1 - a.h.x) < 0.1 && Math.abs(l.y1 - l.y2) > 20 : l.y1 === l.y2 && Math.abs(l.y1 - a.h.y) < 6 && Math.abs(l.x1 - l.x2) > 20));
    for (const v of marks(a.u, Math.min(a.v, b.v) - 1.01 * step, Math.max(a.v, b.v) + 0.99 * step)) {
      const u = (v - a.v) / (b.v - a.v);
      const [dx, dy] = [(b.h.x - a.h.x) * u, (b.h.y - a.h.y) * u];
      const at = (l: Line, o: Partial<Line>): Line => ({...l, aid: undefined, x1: l.x1 + dx, x2: l.x2 + dx, y1: l.y1 + dy, y2: l.y2 + dy, ...o});
      if (grid && v) guides.push(at(grid, {stroke: '#A8A29E', w: 1, dash: '3 5', o: 0.7}));
      // gốc của khung đồ thị đã có chữ O
      if (v || !all.some((h) => h.t === 'text' && h.s === 'O')) words.push(...(a.line?.t === 'line' && Math.hypot(a.line.x2 - a.line.x1, a.line.y2 - a.line.y1) < 20 ? [at(a.line, {})] : []), {...a.h, x: a.h.x + dx, y: a.h.y + dy, s: sig4(Number.isInteger(v) ? v : Number(v.toPrecision(3))), tick: [a.u, v]});
    }
  }
  return [...guides, ...kept, ...words];
}

// ------------------------------------------------------------------ mũi tên
/** độ dài chung của mọi mũi tên đại lượng khi hình có số đang che */
export const VEC_LEN = 64;
/** khoảng cách hai mũi tên song song cùng gốc */
export const TWIN = 8;
export const VEC_NOTE = 'Mũi tên chỉ cho biết phương và chiều, không theo tỉ lệ';

const gapTo = (a: Line, x: Text) => {
  const b = textBox(x);
  const [cx, cy] = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  const [dx, dy] = [a.x2 - a.x1, a.y2 - a.y1];
  const u = Math.max(0, Math.min(1, ((cx - a.x1) * dx + (cy - a.y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(cx - a.x1 - u * dx, cy - a.y1 - u * dy);
};
type Box = ReturnType<typeof textBox>;
export const touch = (a: Box, b: Box) => a[0] < b[2] + 3 && b[0] < a[2] + 3 && a[1] < b[3] && b[1] < a[3];
export interface Even {
  shapes: Shape[];
  /** ngọn cũ → ngọn mới, để vòng cầm đi theo */
  tips: [XY, XY][];
}
/** Mọi mũi tên `vec` dài bằng nhau, giữ đầu cố định, phương, chiều; nhãn cùng màu tìm chỗ mới. null: không có mũi tên nào phải che độ lớn. */
export function evenVectors(all: Shape[], W: number, H: number): Even | null {
  const vecs = all.filter((h): h is Line => h.t === 'line' && !!h.vec && Math.hypot(h.x2 - h.x1, h.y2 - h.y1) > 0.5);
  if (!vecs.length) return null;
  const words = all.filter((h): h is Text => h.t === 'text' && !!h.s && !!h.fill);
  const tagOf = new Map<Line, Text>();
  const taken = new Set<Shape>();
  // kí hiệu của mũi tên nhạt màu thường viết đậm hơn một chút (E₁, E₂): đúng màu ghép trước, gần màu ghép sau
  const hue = (c = '') => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
  const kin = (a: Line, x: Text) => (x.fill === a.stroke ? 0 : /^\p{Lu}[₀-₉]$/u.test(x.s) && Math.hypot(...hue(x.fill).map((v, k) => v - hue(a.stroke)[k])) < 60 ? 100 : NaN);
  const pairs = vecs.flatMap((a) => words.map((x) => ({a, x, d: gapTo(a, x), far: kin(a, x)}))).filter((q) => q.d < 60 && q.far >= 0).sort((p, q) => p.d + p.far - q.d - q.far);
  for (const {a, x} of pairs) if (!tagOf.has(a) && !taken.has(x)) tagOf.set(a, x), taken.add(x);
  const told = (s = '') => /\d/.test(s.replace(/^[^=]*=/, '')) && !s.includes('?');
  if (vecs.every((a) => told(tagOf.get(a)?.s))) return null;
  // đầu đứng yên `o` và hướng `d` từ đó ra đầu kia
  const ends: {a: Line; z: number; home: XY; o: XY; d: XY}[] = [];
  for (const a of vecs) {
    const L = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
    const z = a.vec === 'e' ? -1 : 1;
    const [home, d]: [XY, XY] = [z < 0 ? [a.x2, a.y2] : [a.x1, a.y1], [((a.x2 - a.x1) / L) * z, ((a.y2 - a.y1) / L) * z]];
    // cùng gốc, cùng chiều thì dài bằng nhau sẽ trùng khít: xếp song song sát nhau
    const twin = ends.filter((q) => q.z === z && Math.hypot(q.home[0] - home[0], q.home[1] - home[1]) < 12 && q.d[0] * d[0] + q.d[1] * d[1] > 0.99 && Math.abs((home[0] - q.home[0]) * d[1] - (home[1] - q.home[1]) * d[0]) < 5).length;
    ends.push({a, z, home, o: [home[0] - d[1] * TWIN * twin, home[1] + d[0] * TWIN * twin], d});
  }
  const room = (o: number, d: number, top: number) => (d > 1e-6 ? (top - 6 - o) / d : d < -1e-6 ? (6 - o) / d : Infinity);
  let len = Math.min(VEC_LEN, ...ends.map(({o, d}) => Math.min(room(o[0], d[0], W), room(o[1], d[1], H))));
  // hai mũi tên đâm đầu vào nhau (hai điện tích hút nhau) thì chừa khoảng giữa
  ends.forEach((p, i) => ends.slice(i + 1).forEach((q) => {
    const [x, y] = [q.o[0] - p.o[0], q.o[1] - p.o[1]];
    const along = x * p.d[0] + y * p.d[1];
    if (p.d[0] * q.d[0] + p.d[1] * q.d[1] < -0.98 && along > 0 && Math.abs(x * p.d[1] - y * p.d[0]) < 8) len = Math.min(len, along / 2 - 9);
  }));
  len = Math.max(24, len);
  const moved = new Map<Shape, Shape>();
  const tips: [XY, XY][] = [];
  for (const {a, z, o, d} of ends) {
    const far: XY = [o[0] + d[0] * len, o[1] + d[1] * len];
    moved.set(a, z > 0 ? {...a, x1: o[0], y1: o[1], x2: far[0], y2: far[1]} : {...a, x1: far[0], y1: far[1], x2: o[0], y2: o[1]});
    tips.push([z > 0 ? [a.x2, a.y2] : [a.x1, a.y1], far]);
    // "U" và chỉ số dưới viết thành hai chữ sát nhau, hay chữ nằm trong vòng tròn: cả cụm dời theo ngọn, giữ nguyên chỗ so với nhau
    const tag = tagOf.get(a);
    const sub = tag && all.find((x) => x !== tag && ((x.t === 'text' && x.s && x.fill === tag.fill && (x.size ?? 12) !== (tag.size ?? 12) && touch(textBox(x), textBox(tag))) || (x.t === 'circle' && x.stroke === tag.fill && x.r < 16 && Math.hypot(x.cx - tag.x, x.cy - tag.y) < 8)));
    if (tag && sub && (sub.t === 'text' || sub.t === 'circle')) {
      const [dx, dy] = [far[0] - (z > 0 ? a.x2 : a.x1), far[1] - (z > 0 ? a.y2 : a.y1)];
      for (const x of [tag, sub]) moved.set(x, x.t === 'text' ? {...x, x: x.x + dx, y: x.y + dy} : {...x, cx: x.cx + dx, cy: x.cy + dy}), taken.delete(x);
      tagOf.delete(a);
    }
    // chấm gốc của mũi tên đẩy đi theo gốc
    if (z < 0) for (const h of all) if (h.t === 'circle' && h.fill === a.stroke && Math.hypot(h.cx - a.x1, h.cy - a.y1) < 0.1) moved.set(h, {...h, cx: far[0], cy: far[1]});
  }
  const lay = forceLayer(all.filter((h) => !taken.has(h)).map((h) => moved.get(h) ?? h), W, H);
  // bó mũi tên song song sát nhau: nhãn xếp hàng ngay sau ngọn, đúng thứ tự các mũi tên
  const bunch = (p: (typeof ends)[number]) => {
    const across = (q: typeof p) => (q.o[1] - p.o[1]) * p.d[0] - (q.o[0] - p.o[0]) * p.d[1];
    return ends.filter((q) => q.z > 0 && tagOf.has(q.a) && q.d[0] * p.d[0] + q.d[1] * p.d[1] > 0.99 && Math.hypot(q.o[0] - p.o[0], q.o[1] - p.o[1]) < 20).sort((q, r) => across(q) - across(r));
  };
  for (const end of ends) {
    const {a, z, o, d} = end;
    const tag = tagOf.get(a);
    if (!tag) continue;
    // nhãn cũ nằm bên nào của mũi tên thì thử bên ấy trước
    const [ux, uy] = [d[0] * z, d[1] * z];
    const b = textBox(tag);
    const row = z > 0 ? bunch(end) : [];
    if (row.length > 1) {
      const [w, h] = [b[2] - b[0], b[3] - b[1]];
      const along = (Math.abs(d[0]) * w + Math.abs(d[1]) * h) / 2;
      const wide = Math.abs(d[1]) * w + Math.abs(d[0]) * h;
      const k = row.indexOf(end) - (row.length - 1) / 2;
      const at = (u: number, v: number): XY => [o[0] + d[0] * u - d[1] * v, o[1] + d[1] * u + d[0] * v];
      const out = (Math.sign(k) || 1) * (wide / 2 + 7);
      lay.note(tag.s, [at(len + along + 4, k * (wide + 2)), at(len + along + 14, k * (wide + 2)), at(len - 6, out), at(len * 0.45, out)], tag.fill!, tag.size);
      continue;
    }
    const off = ((b[0] + b[2]) / 2 - a.x1) * -uy + ((b[1] + b[3]) / 2 - a.y1) * ux;
    lay.tag(z > 0 ? o : [o[0] + d[0] * len, o[1] + d[1] * len], [ux, uy], len, tag.s, tag.fill!, tag.size, Math.abs(off) > 8 ? ((off > 0 ? 1 : -1) * (Math.sign(-uy) || 1)) as 1 | -1 : undefined);
  }
  return {shapes: lay.done(), tips};
}
