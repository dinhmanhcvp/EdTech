/**
 * "Phần vừa viết" để Trực quan mà không phải khoanh (nút nam châm trên bảng phấn):
 * khối nét mực sát nhau chứa nét viết cuối cùng, chỉ xét các nét chưa Trực quan lần nào (`done`).
 * Viết hai bài cách xa nhau trên bảng → chỉ lấy bài vừa viết; nét cũ đã dựng mô hình không bị kéo vào lại.
 */
import type {Stroke} from './lassoGeometry';
import {bboxOfStrokes, sourceStrokes} from './inkConvert';
import {strokeBoxes} from './boardImage';
import {simplify} from './sketchSolid';

/** khoảng hở tối đa (đơn vị bảng, bảng rộng 1200) giữa hai nét cùng khối: cỡ một dòng chữ phấn */
export const BLOCK_GAP = 70;

export function recentBlock(strokes: Stroke[], done: ReadonlySet<string>, gap = BLOCK_GAP, seeds?: ReadonlySet<string>): Stroke[] {
  const cand = sourceStrokes(strokes).filter((s) => !done.has(s.id));
  if (!cand.length) return [];
  const box = (s: Stroke[]) => bboxOfStrokes(s);
  const from = seeds ? cand.filter((s) => seeds.has(s.id)) : [];
  const inBlock = new Set(from.length ? from : [cand[cand.length - 1]]);
  for (let grew = true; grew; ) {
    grew = false;
    const b = box([...inBlock]);
    for (const s of cand) {
      if (inBlock.has(s)) continue;
      const c = box([s]);
      if (c.x0 <= b.x1 + gap && c.x1 >= b.x0 - gap && c.y0 <= b.y1 + gap && c.y1 >= b.y0 - gap) {
        inBlock.add(s);
        grew = true;
      }
    }
  }
  return cand.filter((s) => inBlock.has(s));
}

/**
 * Hình vẽ to trên bảng có các phần cách xa nhau (viên bi và mặt đất, hai điện tích, lõi và cuộn dây), hoặc chữ viết sát hình:
 * thử gom gần, gom rộng hơn, gom hẹp hơn, lấy cách gom mà bộ đọc hiểu chắc chắn và giải thích được nhiều nét nhất.
 * Gom từ nét cuối của `strokes`. null = không cách nào đọc chắc.
 */
export function readableBlock<T extends {used: number}>(strokes: Stroke[], read: (block: Stroke[]) => T | null, gaps = [BLOCK_GAP, 140, 260, 420, 35]): {block: Stroke[]; got: T} | null {
  let best: {block: Stroke[]; got: T; score: number} | null = null;
  const seen = new Set<string>();
  for (const gap of gaps) {
    const block = recentBlock(strokes, new Set(), gap);
    const key = block.map((s) => s.id).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const got = read(block);
    if (!got) continue;
    const score = got.used - (block.length - got.used) / 2;
    if (!best || score > best.score) best = {block, got, score};
  }
  return best;
}

/**
 * Bảng phấn: chỗ đặt mô hình trực quan cạnh khối vừa viết (không đè lên chữ), theo thứ tự phải → dưới → trái → trên.
 * Thầy nhìn thấy mô hình nằm đúng phần bảng trống cạnh chữ của mình, đưa tay vào đó để điều khiển.
 * Không bên nào đủ chỗ: bên rộng nhất, kẹp trong bảng (có thể đè một phần).
 */
export function placeBeside(b: {x0: number; y0: number; x1: number; y1: number}, w: number, h: number, W = 1200, H = 800, gap = 24, m = 10, top = m): {x: number; y: number; side: 'right' | 'below' | 'left' | 'above'} {
  const cx = (x: number) => Math.max(m, Math.min(W - w - m, x));
  // top: lề trên riêng (dải thanh công cụ trên cùng đè lên bảng)
  const cy = (y: number) => Math.max(top, Math.min(H - h - m, y));
  const sides = [
    {side: 'right' as const, x: b.x1 + gap, y: cy(b.y0), room: W - m - (b.x1 + gap) - w},
    {side: 'below' as const, x: cx(b.x0), y: b.y1 + gap, room: H - m - (b.y1 + gap) - h},
    {side: 'left' as const, x: b.x0 - gap - w, y: cy(b.y0), room: b.x0 - gap - w - m},
    {side: 'above' as const, x: cx(b.x0), y: b.y0 - gap - h, room: b.y0 - gap - h - top},
  ];
  const fit = sides.find((s) => s.room >= 0) ?? sides.reduce((a, s) => (s.room > a.room ? s : a));
  return {x: Math.round(cx(fit.x)), y: Math.round(cy(fit.y)), side: fit.side};
}

type Rect = {x0: number; y0: number; x1: number; y1: number};
/**
 * Chỗ đặt mô hình không đè lên chữ/nét/ảnh đang có (`boxes`): giữ chỗ cũ nếu trống, không thì chỗ trống gần nhất trong `area`.
 * `w`, `h`: kích thước ở cỡ 1. Hết chỗ ở cỡ `scale` thì thu dần tới `min`; vẫn không có thì giữ cỡ và chọn chỗ đè ít nhất.
 */
export function placeClear(from: {x: number; y: number}, w: number, h: number, scale: number, boxes: Rect[], area: Rect, min = 0.6, gap = 12): {x: number; y: number; scale: number} {
  const at = (k: number) => {
    const W = w * k;
    const H = h * k;
    const cx = (x: number) => Math.max(area.x0, Math.min(area.x1 - W, x));
    const cy = (y: number) => Math.max(area.y0, Math.min(area.y1 - H, y));
    // chỗ trống gần nhất luôn chạm mép một khung chữ, mép vùng, hoặc giữ nguyên x / y cũ
    const xs = new Set([from.x, area.x0, area.x1 - W, ...boxes.flatMap((b) => [b.x1 + gap, b.x0 - gap - W])].map((x) => Math.round(cx(x))));
    const ys = new Set([from.y, area.y0, area.y1 - H, ...boxes.flatMap((b) => [b.y1 + gap, b.y0 - gap - H])].map((y) => Math.round(cy(y))));
    let best = {x: Math.round(cx(from.x)), y: Math.round(cy(from.y)), over: Infinity, d: Infinity};
    for (const x of xs)
      for (const y of ys) {
        let over = 0;
        for (const b of boxes) over += Math.max(0, Math.min(b.x1, x + W) - Math.max(b.x0, x)) * Math.max(0, Math.min(b.y1, y + H) - Math.max(b.y0, y));
        const d = Math.hypot(x - from.x, y - from.y);
        if (over < best.over || (over === best.over && d < best.d)) best = {x, y, over, d};
      }
    return best;
  };
  const full = at(scale);
  for (let k = scale, b = full; ; b = at(k)) {
    if (b.over === 0) return {x: b.x, y: b.y, scale: k};
    if (k <= min) return {x: full.x, y: full.y, scale};
    k = Math.max(min, k - 0.05);
  }
}

/** Khung bao từng nét; nét dài (dây mạch điện, cạnh hình) tách theo từng đoạn để biết khoảng trống giữa hình */
export const inkBoxes = (strokes: Stroke[]): Rect[] =>
  strokes.flatMap((s) => {
    const b = strokeBoxes([s]);
    if (s.typeset || !b.length || Math.hypot(b[0].x1 - b[0].x0, b[0].y1 - b[0].y0) < 200) return b;
    const p = simplify(s.points, 6);
    const r = 4; // bề dày nét: đoạn ngang dọc không có bề dày thì placeClear tính diện tích đè bằng 0
    return p.slice(1).map((q, i) => ({x0: Math.min(q.x, p[i].x) - r, y0: Math.min(q.y, p[i].y) - r, x1: Math.max(q.x, p[i].x) + r, y1: Math.max(q.y, p[i].y) + r}));
  });
/**
 * Tab Khung: chỗ cho mô hình nổi ngay cạnh hình vừa vẽ (`ink`), không đè lên nét nào. Lấy cỡ lớn nhất còn trống (tới `scale`, nhỏ nhất `min`),
 * cùng cỡ thì chỗ gần hình nhất, ngang tầm với hình. Bên cạnh chật quá (hình to gần kín bảng) thì vào khoảng trống giữa hình. `keep`: chỗ đang đứng, vẫn trống thì giữ để mô hình không nhảy.
 */
export function placeNear(ink: Rect | null, w: number, h: number, scale: number, boxes: Rect[], area: Rect, keep?: {x: number; y: number; scale: number}, min = 0.4): {x: number; y: number; scale: number; clear: boolean} {
  const gap = 24;
  const hits = (a: Rect, b: Rect, g: number) => a.x0 < b.x1 + g && a.x1 > b.x0 - g && a.y0 < b.y1 + g && a.y1 > b.y0 - g;
  // các nét sát nhau là một khối: mô hình không chui vào giữa mạch điện hay lòng tam giác
  const all: Rect[] = [];
  for (let b of [...(ink ? [ink] : []), ...boxes]) {
    for (let i; (i = all.findIndex((q) => hits(q, b, gap))) >= 0; ) {
      const [q] = all.splice(i, 1);
      b = {x0: Math.min(b.x0, q.x0), y0: Math.min(b.y0, q.y0), x1: Math.max(b.x1, q.x1), y1: Math.max(b.y1, q.y1)};
    }
    all.push(b);
  }
  const clear = (s: {x: number; y: number; scale: number}, at: Rect[]) => !at.some((b) => hits({x0: s.x, y0: s.y, x1: s.x + w * s.scale, y1: s.y + h * s.scale}, b, 0));
  const cap = Math.min(scale, (area.x1 - area.x0) / w, (area.y1 - area.y0) / h);
  if (keep && keep.scale <= cap && keep.x + w * keep.scale <= area.x1 && keep.y + h * keep.scale <= area.y1 && (clear(keep, all) || (keep.scale >= min && clear(keep, boxes)))) return {...keep, clear: true};
  const on = ink ?? {x0: area.x0, y0: area.y0, x1: area.x0, y1: area.y1};
  const right = area.x1 - on.x1 >= on.x0 - area.x0;
  const best = (rs: Rect[]) => {
    const at = (k: number) => placeClear({x: right ? on.x1 + gap : on.x0 - gap - w * k, y: (on.y0 + on.y1 - h * k) / 2}, w, h, k, rs, area, k, gap);
    for (let k = cap; k > min; k -= 0.05) {
      const s = at(k);
      if (clear(s, rs)) return {...s, clear: true};
    }
    const s = at(Math.min(cap, min));
    return {...s, clear: clear(s, rs)};
  };
  const beside = best(all);
  if (beside.clear && beside.scale >= Math.min(cap, 0.6)) return beside;
  const inside = best(boxes);
  return inside.clear && (!beside.clear || inside.scale > beside.scale) ? inside : beside;
}
