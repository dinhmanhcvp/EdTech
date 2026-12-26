/** Rà bố cục một cảnh: chữ bị cắt ở mép, chữ đè chữ, mũi tên đè chữ, mũi tên ra ngoài khung, chữ đè lên vật. */
import {areaOf, textBox as boxOf} from '../utils/drawn/labels';
import type {P, S, SceneData, Shape} from '../utils/presets/types';

type Box = [number, number, number, number];
type Text = Extract<Shape, {t: 'text'}>;
type Line = Extract<Shape, {t: 'line'}>;
const hits = (a: Box, b: Box, by = 2) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > by && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > by;
/** đoạn thẳng có đi qua hộp không (dò 60 điểm là đủ với cỡ khung 640) */
const crosses = (l: Line, [x0, y0, x1, y1]: Box, by = 2) =>
  Array.from({length: 61}, (_, i) => [l.x1 + ((l.x2 - l.x1) * i) / 60, l.y1 + ((l.y2 - l.y1) * i) / 60]).some(([x, y]) => x > x0 + by && x < x1 - by && y > y0 + by && y < y1 - by);
const inside = (pts: [number, number][], x: number, y: number) => {
  let odd = false;
  pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  });
  return odd;
};
const covers = (q: Shape, x: number, y: number) => {
  if (!('grad' in q) || !q.grad || (q.o ?? 1) < 0.9) return false;
  if (q.t === 'circle') return q.r > 6 && Math.hypot(x - q.cx, y - q.cy) < q.r - 2;
  if (q.t === 'rect') return q.w * q.h < 30000 && x > q.x + 2 && x < q.x + q.w - 2 && y > q.y + 2 && y < q.y + q.h - 2;
  return q.t === 'poly' && inside(q.pts, x, y);
};
/** chữ vắt qua mép vật đặc nằm trên cùng, hoặc nằm trọn trên một vật nhỏ */
const onBody = (shapes: Shape[], pts: [number, number][]) => {
  for (const q of [...shapes].reverse()) {
    const n = pts.filter(([x, y]) => covers(q, x, y)).length;
    if (n) return n < pts.length || areaOf(q) < 15000;
  }
  return false;
};
const white = (q: Text) => /^#f{3}(f{3})?$/i.test(q.fill ?? '');

export function layoutIssues(d: SceneData, p: P, t: number, s: S): string[] {
  const [W, H] = d.viewBox;
  const shapes = d.draw(p, t, s);
  const out: string[] = [];
  const texts = shapes.filter((q): q is Text => q.t === 'text' && q.s !== '');
  const boxes = texts.map(boxOf);
  const arrows = shapes.filter((q): q is Line => q.t === 'line' && !!q.arrow);
  texts.forEach((q, i) => {
    const b = boxes[i];
    if (b[0] < 1 || b[1] < 0 || b[2] > W - 1 || b[3] > H) out.push(`cắt mép: "${q.s}"`);
    for (let j = i + 1; j < texts.length; j++) if (hits(b, boxes[j])) out.push(`chữ đè chữ: "${q.s}" và "${texts[j].s}"`);
    if (arrows.some((l) => crosses(l, b))) out.push(`mũi tên đè chữ: "${q.s}"`);
    // chữ in sẵn trên vật (`halo: false`), chữ trắng trong vật, chữ nằm trọn trên mặt gỗ rộng (nêm) thì đúng ý
    if (!white(q) && q.halo !== false && onBody(shapes, [b[0] + 3, (b[0] + b[2]) / 2, b[2] - 3].map((x) => [x, (b[1] + b[3]) / 2]))) out.push(`chữ đè vật: "${q.s}"`);
  });
  arrows.forEach((l) => {
    if ([l.x1, l.x2].some((x) => x < 1 || x > W - 1) || [l.y1, l.y2].some((y) => y < 1 || y > H - 1)) out.push(`mũi tên ra ngoài khung: ${[l.x1, l.y1, l.x2, l.y2].map(Math.round)}`);
  });
  if (/NaN|Infinity/.test(JSON.stringify(shapes, (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : v)))) out.push('có số không hữu hạn');
  return out;
}

/** mọi tổ hợp giá trị nhỏ, giữa, lớn của các thanh trượt (nhiều quá thì lấy đều), mọi lựa chọn, kèm vài thời điểm */
export function* states(d: SceneData, ts = [0, 0.13, 0.37, 0.71, 1], most = 400): Generator<[P, number, S]> {
  const sl = d.sliders ?? [];
  const s0: S = Object.fromEntries((d.choices ?? []).map((q) => [q.key, q.value]));
  const S0: S[] = [s0, ...(d.choices ?? []).flatMap((c) => c.options.filter(([v]) => v !== c.value).map(([v]) => ({...s0, [c.key]: v})))];
  const total = 3 ** sl.length;
  const step = Math.max(1, Math.floor(total / most) | 1);
  const p0: P = Object.fromEntries([...sl.map((q) => [q.key, q.value]), ...(d.toggles ?? []).map((q) => [q.key, 1])]);
  for (const s of S0)
    for (let n = -1; n < total; n += n < 0 ? 1 : step) {
      const p = {...p0};
      if (n >= 0) sl.forEach((q, i) => (p[q.key] = [q.min, q.value, q.max][Math.floor(n / 3 ** i) % 3]));
      for (const f of d.time ? ts : [0]) yield [p, f * (d.time?.max ?? 0), s];
    }
}
