/** Hình cơ học vẽ tay → số liệu của hình: đòn bẩy, mặt phẳng nghiêng, con lắc đơn, con lắc lò xo, vật trong chất lỏng, ròng rọc. */
import type {InkGrip} from '../chalkHold';
import {around, slide, swing} from './grips';
import {angle, boxOf, dist, insidePoly, mid, minus, project, type Pt} from './ink';
import {clamp, coilOf, endsOf, gapTo, hatchOf, headsAt, leftover, round, topDown, toSeg, type Blob, type Look, type Note, type Slot} from './shapes';

/** phần nhìn thấy của hình, đủ để dựng lại mô hình (JSON, nằm trong `blueprint.meta.drawn`) */
export interface Fig {
  kind: string;
  num: Record<string, number>;
  [k: string]: unknown;
}
export interface Found {
  /** tên hiện trên nút hỏi lại */
  label: string;
  /** false: hình cũng có thể là thứ khác → hỏi một chạm */
  sure: boolean;
  fig: Fig;
  slots: Slot[];
  /** các nét thuộc hình (được thay bằng nét gọn); còn lại là chữ */
  used: Set<number>;
  tidy: Pt[][];
  /** đọc thêm từ các cụm chữ (chữ trên trục, vạch số, nhóm chức…): trả hình đã điền */
  refine?: (fig: Fig, notes: Note[]) => Fig;
  /** bảng phấn: tay ở điểm này của hình vẽ thì vật đang cầm (`grip.key` của mô hình) có giá trị bao nhiêu, theo đúng tỉ lệ hình */
  hold?: (p: Pt, num: Fig['num']) => number;
  /** bảng phấn: từng vật trên hình cầm được riêng (xem `InkGrip`); `num` = số liệu đã điền của hình */
  grips?: (num: Fig['num']) => InkGrip[];
  /** nửa bề dài vật cầm, theo đơn vị của `hold` */
  half?: number;
  /** vùng đặt tay khi rộng hơn chính hình vẽ (ống dây: khoảng trống hai bên để đưa lõi vào, ra) */
  room?: {x0: number; y0: number; x1: number; y1: number};
}

export const P = (x: number, y: number): Pt => ({x, y});
export const ringPts = (c: Pt, r: number, ry = r): Pt[] => Array.from({length: 49}, (_, i) => P(c.x + r * Math.cos((i * Math.PI) / 24), c.y + ry * Math.sin((i * Math.PI) / 24)));
export const boxPts = (x0: number, y0: number, x1: number, y1: number): Pt[] => [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), P(x0, y0)];
const bodyPts = (b: Blob, c: Pt = b.c): Pt[] => {
  if (b.kind === 'circle') return ringPts(c, (b.ob.w + b.ob.h) / 4);
  const [w, h] = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2];
  return boxPts(c.x - w, c.y - h, c.x + w, c.y + h);
};
/** nét gạch chéo của trần / tường / nền */
export const hatchPts = (a: Pt, b: Pt, side: 1 | -1): Pt[][] => {
  const L = dist(a, b) || 1;
  const [ux, uy] = [(b.x - a.x) / L, (b.y - a.y) / L];
  const n = Math.max(2, Math.round(L / 22));
  return Array.from({length: n}, (_, i) => {
    const s = ((i + 0.6) * L) / n;
    const q = P(a.x + ux * s, a.y + uy * s);
    return [q, P(q.x + side * uy * 11 + ux * 7, q.y - side * ux * 11 + uy * 7)];
  });
};
const isBody = (b: Blob) => b.kind !== 'triangle';
/** khối lượng gợi ý theo cỡ vật vẽ: vật to nhất 5 kg; cỡ xấp xỉ nhau thì bằng nhau */
const massBySize = (bs: Blob[]) => {
  if (!bs.length) return [];
  const top = Math.max(...bs.map((b) => b.ob.w * b.ob.h));
  const r = bs.map((b) => (b.ob.w * b.ob.h) / top);
  return Math.min(...r) > 0.72 ? bs.map(() => 2) : r.map((v) => clamp(round(5 * v, 0.5), 0.5, 5));
};

// ------------------------------------------------------------------ đòn bẩy
export function lever(L: Look): Found | null {
  const {span, tol, loops, segs, D} = L;
  const wedges = [
    ...loops.filter((b) => b.kind === 'triangle' && b.size > 0.045 * span && b.size < 0.42 * span).map((b) => ({strokes: b.strokes, apex: [...b.corners].sort((p, q) => p.y - q.y)[0], c: b.c, size: b.size})),
    // chữ Λ không có đáy; gạch chéo của trần có móc đầu nét cũng gập nhưng nhỏ và lệch hẳn một bên
    ...D.flatMap((_, i) => {
      const s = segs.filter((q) => q.i === i);
      if (s.length !== 2 || s.some((q) => q.tilt < 35 || q.len > 0.3 * span || q.len < 0.045 * span) || Math.min(s[0].len, s[1].len) < 0.5 * Math.max(s[0].len, s[1].len)) return [];
      const apex = s[0].b;
      return apex.y < s[0].a.y && apex.y < s[1].b.y ? [{strokes: [i], apex, c: mid(s[0].a, s[1].b), size: Math.max(s[0].len, s[1].len)}] : [];
    }),
  ];
  for (const w of wedges) {
    const flat = [
      ...segs.filter((s) => s.tilt < 24 && s.len > 0.5 * span && !w.strokes.includes(s.i)).map((s) => ({a: s.a, b: s.b, strokes: [s.i], th: 0})),
      ...loops.filter((b) => b.kind !== 'triangle' && b.ob.w > 0.5 * span && b.ob.w > 6 * b.ob.h).map((b) => ({a: P(b.c.x - (b.ob.u.x * b.ob.w) / 2, b.c.y - (b.ob.u.y * b.ob.w) / 2), b: P(b.c.x + (b.ob.u.x * b.ob.w) / 2, b.c.y + (b.ob.u.y * b.ob.w) / 2), strokes: b.strokes, th: b.ob.h / 2})),
    ].filter((q) => project(w.apex, q.a, q.b).d < 1.4 * tol + q.th && w.c.y > project(w.c, q.a, q.b).q.y);
    const bar = flat.sort((p, q) => dist(q.a, q.b) - dist(p.a, p.b))[0];
    if (!bar) continue;
    const [l, r] = bar.a.x < bar.b.x ? [bar.a, bar.b] : [bar.b, bar.a];
    const len = dist(l, r);
    const along = (p: Pt) => project(p, l, r).t * len;
    // điểm tựa ở ngay đầu thanh (xe cút kít, cái mở nắp chai): phải có lực nâng thì mới là đòn bẩy
    const end = along(w.apex) < 0.06 * len ? 0 : along(w.apex) > 0.94 * len ? len : null;
    const O = end ?? along(w.apex);
    const used = new Set([...bar.strokes, ...w.strokes]);
    const loads: {s: number; hang: boolean; force?: boolean; up?: boolean; press?: boolean; at: Pt; blob?: Blob}[] = [];
    for (const b of loops) {
      if (!isBody(b) || b.strokes.some((i) => used.has(i)) || b.size > 0.4 * span || b.size < 0.035 * span) continue;
      const gap = Math.min(...b.pts.map((p) => project(p, l, r).d)) - bar.th;
      const over = b.c.y < project(b.c, l, r).q.y;
      if (gap < 1.3 * tol && b.c.x > l.x - tol && b.c.x < r.x + tol && (over || gap < 0.6 * tol)) loads.push({s: along(b.c), hang: !over, at: b.c, blob: b});
      else {
        const rope = segs.find((s) => s.tilt > 62 && !used.has(s.i) && !b.strokes.includes(s.i) && project(topDown(s)[0], l, r).d < 1.4 * tol + bar.th && gapTo(topDown(s)[1], b) < 1.4 * tol && topDown(s)[1].y < b.c.y);
        if (!rope) continue;
        used.add(rope.i);
        loads.push({s: along(topDown(rope)[0]), hang: true, at: b.c, blob: b});
      }
      b.strokes.forEach((i) => used.add(i));
    }
    // mũi tên lực: một đầu ở thanh, ngọn quay lên là lực nâng, quay xuống là lực kéo hay ấn
    for (const s of segs) {
      if (used.has(s.i) || s.tilt < 65 || s.len < 0.08 * span || s.len > 0.6 * span) continue;
      const [t, d] = topDown(s);
      const [hang, far, near] = project(t, l, r).d < project(d, l, r).d ? [true, d, t] : [false, t, d];
      if (project(near, l, r).d > 1.3 * tol + bar.th || along(near) < -tol || along(near) > len + tol) continue;
      const free = new Set([...used, s.i]);
      const [atFar, atBar] = [headsAt(L, far, near, free), headsAt(L, near, far, free)];
      const hooked = (e: Pt) => segs.some((q) => q.i === s.i && q !== s && q.len < 0.4 * s.len && Math.min(dist(q.a, e), dist(q.b, e)) < 0.5 * tol);
      const out = atFar.strokes.length > 0 || hooked(far);
      if (!out && !atBar.strokes.length && !hooked(near)) continue;
      [s.i, ...(out ? atFar : atBar).strokes].forEach((i) => used.add(i));
      loads.push({s: along(near), hang, force: true, up: hang !== out, press: !out, at: far});
    }
    if (end !== null && !(loads.some((q) => q.up) && loads.some((q) => !q.up))) continue;
    if (!loads.length || loads.length > 6) continue;
    loads.sort((p, q) => p.s - q.s);
    const {big} = leftover(L, used);
    // mặt đất dưới giá đỡ
    const ground = segs.filter((s) => big.includes(s.i) && s.whole && s.tilt < 14 && Math.min(s.a.y, s.b.y) > w.c.y);
    ground.forEach((s) => [s.i, ...hatchOf(L, s, used)].forEach((i) => used.add(i)));
    if (big.filter((i) => !used.has(i)).length) continue;
    const k = 2 / len;
    const sized = massBySize(loads.flatMap((q) => q.blob ?? []));
    const m = loads.map((q) => (q.blob ? sized.shift()! : 2)); // mũi tên lực: 20 N
    const num: Record<string, number> = {};
    const slots: Slot[] = [];
    loads.forEach((q, i) => {
      num[`m${i}`] = m[i];
      num[`d${i}`] = round(Math.abs(q.s - O) * k, 0.05);
      const foot = P(l.x + ((r.x - l.x) * (q.s + O)) / 2 / len, l.y + ((r.y - l.y) * (q.s + O)) / 2 / len);
      slots.push({key: `m${i}`, dim: 'mass', sym: `m${i + 1}`, at: q.at}, {key: `m${i}`, dim: 'force', sym: `F${i + 1}`, at: q.at, k: 0.1}, {key: `m${i}`, dim: 'force', sym: `P${i + 1}`, at: q.at, k: 0.1}, {key: `d${i}`, dim: 'length', sym: `d${i + 1}`, at: foot}, {key: `d${i}`, dim: 'length', sym: `l${i + 1}`, at: foot});
    });
    const y = (l.y + r.y) / 2;
    const h = clamp(0.4 * w.size, 14, 60);
    const ax = l.x + O;
    const tidy: Pt[][] = [[P(l.x, y), P(l.x + len, y)], [P(ax, y), P(ax - h * 0.75, y + 1.4 * h), P(ax + h * 0.75, y + 1.4 * h), P(ax, y)]];
    loads.forEach((q) => {
      const x = l.x + q.s;
      if (q.blob) {
        const bh = (q.blob.y1 - q.blob.y0) / 2;
        const c = P(x, q.hang ? Math.max(q.blob.c.y, y + bh + 14) : y - bh);
        tidy.push(bodyPts(q.blob, c));
        if (q.hang) tidy.push([P(x, y), P(x, c.y - bh)]);
      } else {
        const [tip, back] = [q.press ? y : q.at.y, q.up ? 12 : -12];
        tidy.push([P(x, y), P(x, q.at.y)], [P(x - 7, tip + back), P(x, tip), P(x + 7, tip + back)]);
      }
    });
    return {
      label: 'Đòn bẩy', sure: true, used, slots, tidy,
      hold: (p, v) => {
        const [last, d] = [loads[loads.length - 1], v[`d${loads.length - 1}`]];
        // vật vẽ đúng điểm tựa: chưa có tỉ lệ riêng, lấy tỉ lệ của cả thanh
        return d > 0 && Math.abs(last.s - O) > 1 ? ((along(p) - O) / (last.s - O)) * d : (along(p) - O) * (last.s < O ? -k : k);
      },
      grips: (v) => loads.map((q, i) => {
        // tỉ lệ riêng của vật: số ghi trên bảng ↔ khoảng cách đã vẽ; vật sát điểm tựa thì lấy tỉ lệ cả thanh
        const per = Math.abs(q.s - O) > 0.08 * len && v[`d${i}`] > 0 ? v[`d${i}`] / Math.abs(q.s - O) : k;
        const foot = P(l.x + ((r.x - l.x) * q.s) / len, l.y + ((r.y - l.y) * q.s) / len);
        const side = q.s < O ? -1 : 1;
        return slide(q.force ? `lực F${i + 1}` : `vật ${i + 1}`, around(q.blob ? q.blob.pts : [foot, q.at], q.blob ? 10 : 16), `d${i}`, P((side * (r.x - l.x)) / len, (side * (r.y - l.y)) / len), per);
      }),
      fig: {kind: 'lever', num, bar: [round((O * k), 0.01), round((len - O) * k, 0.01)], loads: loads.map((q) => ({side: q.s < O ? -1 : 1, hang: q.hang, force: !!q.force, up: !!q.up, press: !!q.press, round: q.blob?.kind === 'circle'}))},
    };
  }
  return null;
}

// ------------------------------------------------------------------ mặt phẳng nghiêng
export function incline(L: Look): Found | null {
  const {span, tol, loops, segs} = L;
  interface Wedge {strokes: number[]; toe: Pt; top: Pt; foot: Pt; poly: Pt[]}
  const wedges: Wedge[] = [];
  for (const b of loops) {
    if (b.kind !== 'triangle' || b.size < 0.45 * span) continue;
    const v = [...b.corners].sort((p, q) => p.y - q.y);
    const [top, ...base] = v;
    if (Math.abs(base[0].y - base[1].y) > 0.24 * Math.abs(base[0].x - base[1].x)) continue;
    for (const toe of base) wedges.push({strokes: b.strokes, toe, top, foot: base.find((q) => q !== toe)!, poly: v});
  }
  // chỉ có đáy và mặt nghiêng (chữ ∠)
  for (const s of segs) {
    if (s.tilt < 7 || s.tilt > 78 || s.len < 0.25 * span) continue;
    const [neck, toe] = topDown(s);
    // mặt dốc vẽ thành hai nét nối đuôi nhau (nhấc phấn giữa chừng)
    const upper = segs.find((q) => q.i !== s.i && q.len > 0.25 * span && Math.abs(q.tilt - s.tilt) < 8 && dist(topDown(q)[1], neck) < 1.6 * tol && Math.sign(topDown(q)[0].x - neck.x) === Math.sign(neck.x - toe.x));
    const top = upper ? topDown(upper)[0] : neck;
    if (dist(top, toe) < 0.4 * span) continue;
    for (const g of segs) {
      if (g === s || g.tilt > 11 || g.len < 0.35 * span) continue;
      // mặt đất hay kéo dài quá chân dốc: chỉ cần chân dốc nằm trên đó và nó chạy vào dưới dốc
      const side = Math.sign(top.x - toe.x);
      const under = Math.max(...endsOf(g).map((p) => (p.x - toe.x) * side));
      if (project(toe, g.a, g.b).d > 1.4 * tol || under < 0.5 * Math.abs(top.x - toe.x)) continue;
      wedges.push({strokes: [...new Set([s.i, g.i, ...(upper ? [upper.i] : [])])], toe, top, foot: P(top.x, toe.y), poly: [toe, top, P(top.x, toe.y)]});
    }
  }
  for (const w of wedges.sort((p, q) => q.strokes.length - p.strokes.length)) {
    const s = dist(w.toe, w.top);
    const body = loops.find((b) => {
      if (!isBody(b) || b.strokes.some((i) => w.strokes.includes(i)) || b.size > 0.45 * s || b.size < 0.05 * span) return false;
      const q = project(b.c, w.toe, w.top);
      const above = b.c.y < q.q.y;
      return above && !insidePoly(b.c, w.poly) && q.t > 0.03 && q.t < 0.99 && Math.min(...b.pts.map((p) => project(p, w.toe, w.top).d)) < 1.3 * tol;
    });
    if (!body) continue;
    const used = new Set([...w.strokes, ...body.strokes]);
    // cạnh đứng vẽ rời của hình ∠, mặt đất kéo dài
    segs.forEach((q) => {
      if (q.whole && ((q.tilt > 72 && Math.min(...endsOf(q).map((p) => dist(p, w.top))) < 1.5 * tol) || (q.tilt < 9 && Math.abs(mid(q.a, q.b).y - w.toe.y) < 1.5 * tol))) [q.i, ...hatchOf(L, q, used)].forEach((i) => used.add(i));
    });
    if (leftover(L, used).big.some((i) => !onlyArrow(L, i, body.c, tol))) continue;
    const al = clamp(Math.round((Math.atan2(w.toe.y - w.top.y, Math.abs(w.top.x - w.toe.x)) * 180) / Math.PI), 5, 75);
    const at = 1 - project(body.c, w.toe, w.top).t;
    const dir = w.top.x < w.toe.x ? 1 : -1; // chiều trượt xuống theo x
    const ux = P(((w.toe.x - w.top.x) / s), (w.toe.y - w.top.y) / s);
    const up = P(dir * ux.y, -Math.abs(ux.x));
    const c0 = P(w.top.x + ux.x * s * at, w.top.y + ux.y * s * at);
    const [hw, hh] = [clamp(body.ob.w / 2, 10, 60), clamp(body.ob.h / 2, 10, 60)];
    const place = (a: number, b: number) => P(c0.x + ux.x * a + up.x * b, c0.y + ux.y * a + up.y * b);
    const foot = P(w.top.x, w.toe.y);
    return {
      label: 'Mặt phẳng nghiêng', sure: true, used,
      fig: {kind: 'incline', num: {al, m: 2, mu: 0.2, len: 2}, dir, at: round(at, 0.01), round: body.kind === 'circle'},
      slots: [
        {key: 'al', dim: 'angle', sym: 'α', at: w.toe}, {key: 'm', dim: 'mass', sym: 'm', at: body.c}, {key: 'mu', dim: 'none', sym: 'μ', at: c0}, {key: 'len', dim: 'length', sym: 'l', at: mid(w.toe, w.top)}, {key: 'len', dim: 'length', sym: 's', at: mid(w.toe, w.top)}, {key: 'h', dim: 'length', sym: 'h', at: mid(w.top, foot)},
      ],
      grips: () => [
        slide(body.kind === 'circle' ? 'bi' : 'vật', around(body.pts), 'x0', ux, 100 / s),
        swing('đỉnh dốc', around([w.top], 28), 'al', w.toe, dir),
      ],
      tidy: [[w.toe, w.top, foot, w.toe], body.kind === 'circle' ? ringPts(place(0, (hw + hh) / 2), (hw + hh) / 2) : [place(-hw, 0), place(-hw, 2 * hh), place(hw, 2 * hh), place(hw, 0), place(-hw, 0)]],
    };
  }
  return null;
}
/** nét lớn chỉ là mũi tên lực gốc ở vật (P, N, F): để lại trên bảng, không cản việc nhận hình */
const onlyArrow = (L: Look, i: number, c: Pt, tol: number) => L.segs.some((s) => s.i === i && Math.min(dist(s.a, c), dist(s.b, c)) < 2.6 * tol && s.len > 0.6 * boxOf(L.D[i]).size);

// ------------------------------------------------------------------ con lắc đơn
export function pendulum(L: Look): Found | null {
  const {span, tol, loops, segs} = L;
  for (const bob of loops) {
    if (!(bob.kind === 'circle' || bob.kind === 'box') || bob.size > 0.36 * span || bob.size < 0.03 * span) continue;
    const strings = segs.filter((s) => s.len > 1.5 * bob.size && !bob.strokes.includes(s.i) && gapTo(topDown(s)[1], bob) < 1.3 * tol && topDown(s)[0].y < bob.y0);
    if (strings.length !== 1) continue;
    const s = strings[0];
    const [top, end] = topDown(s);
    // dây hướng vào tâm quả nặng (không phải tiếp tuyến của đường tròn)
    if (angle(minus(end, top), minus(bob.c, top)) > 14) continue;
    const ceil = segs.find((q) => q !== s && q.tilt < 20 && toSeg(top, q) < 1.3 * tol && q.len > 0.06 * span && !bob.strokes.includes(q.i));
    const used = new Set([s.i, ...bob.strokes]);
    if (ceil) [ceil.i, ...hatchOf(L, ceil, used)].forEach((i) => used.add(i));
    // ngọn mũi tên ở đầu trên: đó là lực kéo vật, không phải dây treo
    else if (headsAt(L, top, end, used).strokes.length) continue;
    // con lắc vẽ ở nhiều vị trí (thẳng đứng và ở biên) là một con lắc; không có vị trí thẳng đứng thì là hai vật treo chung một điểm
    const lean = (b: Blob) => Math.abs(Math.atan2(b.c.x - top.x, b.c.y - top.y));
    const twins = loops.filter((b) => b !== bob && b.kind === bob.kind && Math.abs(dist(b.c, top) / dist(bob.c, top) - 1) < 0.15 && Math.abs(b.size / bob.size - 1) < 0.4);
    if (twins.length && Math.min(...[bob, ...twins].map(lean)) < 0.1) {
      if (twins.some((b) => lean(b) > lean(bob))) continue;
      twins.forEach((b) => [...b.strokes, ...segs.filter((q) => toSeg(top, q) < 1.3 * tol && gapTo(topDown(q)[1], b) < 1.3 * tol).map((q) => q.i)].forEach((i) => used.add(i)));
    }
    if (loops.some((b) => b !== bob && b.size > 0.35 * bob.size && !b.strokes.some((i) => used.has(i)))) continue;
    const rest = leftover(L, used).big.filter((i) => {
      const own = segs.filter((q) => q.i === i);
      // đường thẳng đứng (vị trí cân bằng) hoặc cung quỹ đạo: vẽ lại được từ mô hình
      const plumb = own.length === 1 && own[0].tilt > 80 && dist(topDown(own[0])[0], top) < 2 * tol;
      const r = L.D[i].map((p) => dist(p, top));
      const arc = Math.max(...r) - Math.min(...r) < 0.16 * s.len && Math.min(...r) > 0.5 * s.len;
      if (plumb || arc) used.add(i);
      return !plumb && !arc && !onlyArrow(L, i, bob.c, tol);
    });
    if (rest.length) continue;
    const th = (Math.atan2(bob.c.x - top.x, bob.c.y - top.y) * 180) / Math.PI;
    if (Math.abs(th) > 80) continue;
    const a0 = Math.abs(th) < 3 ? 20 : Math.round(Math.abs(th));
    const r = (bob.ob.w + bob.ob.h) / 4;
    const far = dist(top, bob.c);
    const near = P(top.x + ((bob.c.x - top.x) * (far - r)) / far, top.y + ((bob.c.y - top.y) * (far - r)) / far);
    const cw = Math.max(40, ceil ? ceil.len / 2 : 40);
    return {
      label: 'Con lắc đơn', sure: !!ceil, used,
      hold: (p) => ((th < -3 ? -1 : 1) * Math.atan2(p.x - top.x, p.y - top.y) * 180) / Math.PI,
      grips: (v) => [{
        name: 'quả nặng', box: around(bob.pts),
        move: (to, from, was) => {
          const at = (p: Pt) => Math.atan2(p.x - top.x, p.y - top.y);
          const pull = dist(top, to) - dist(top, from);
          // tay đưa theo cung không tròn hẳn: lệch dọc dây ít thì chưa phải đổi chiều dài
          const long = Math.sign(pull) * Math.max(0, Math.abs(pull) - 0.12 * far);
          return {a0: Number(was.a0) + ((th < -3 ? -1 : 1) * (at(to) - at(from)) * 180) / Math.PI, l: Number(was.l) + (long * v.l) / far};
        },
      }],
      fig: {kind: 'pendulum', num: {l: 1, a0, m: 0.2, g: 9.8}, side: th < -3 ? -1 : 1},
      slots: [{key: 'l', dim: 'length', sym: 'l', at: mid(top, end)}, {key: 'a0', dim: 'angle', sym: 'α', at: top}, {key: 'm', dim: 'mass', sym: 'm', at: bob.c}, {key: 'g', dim: 'none', sym: 'g', at: bob.c}],
      tidy: [[P(top.x - cw, top.y), P(top.x + cw, top.y)], ...hatchPts(P(top.x - cw, top.y), P(top.x + cw, top.y), 1), [top, near], bodyPts(bob)],
    };
  }
  return null;
}

// ------------------------------------------------------------------ lò xo gắn vật
export function springMass(L: Look): Found | null {
  const {span, tol, loops, segs, D} = L;
  const coils = D.map((ps, i) => ({i, c: coilOf(ps)})).filter((q) => q.c && !loops.some((b) => b.strokes.includes(q.i) && b.size < 0.12 * span));
  if (coils.length !== 1 || !coils[0].c) return null;
  const {i: ci, c: coil} = coils[0];
  const lean = (Math.atan2(Math.abs(coil.b.y - coil.a.y), Math.abs(coil.b.x - coil.a.x)) * 180) / Math.PI;
  if (lean > 25 && lean < 65) return null;
  const flat = lean <= 25;
  const bodies = loops.filter((b) => isBody(b) && !b.strokes.includes(ci) && b.size > 0.06 * span && b.size < 0.6 * span && Math.min(gapTo(coil.a, b), gapTo(coil.b, b)) < 1.8 * tol);
  if (bodies.length !== 1) return null;
  const body = bodies[0];
  const [near, far] = gapTo(coil.a, body) < gapTo(coil.b, body) ? [coil.a, coil.b] : [coil.b, coil.a];
  const used = new Set([ci, ...body.strokes]);
  const wall = segs.find((s) => !used.has(s.i) && (flat ? s.tilt > 65 : s.tilt < 25) && toSeg(far, s) < 1.6 * tol && s.len > 0.06 * span);
  if (wall) [wall.i, ...hatchOf(L, wall, used)].forEach((i) => used.add(i));
  segs.forEach((s) => {
    if (!used.has(s.i) && s.tilt < 12 && s.len > 0.25 * span && (flat ? Math.abs(mid(s.a, s.b).y - body.y1) < 1.8 * tol : Math.min(s.a.y, s.b.y) > body.y1)) [s.i, ...hatchOf(L, s, used)].forEach((i) => used.add(i));
  });
  if (leftover(L, used).big.some((i) => !onlyArrow(L, i, body.c, tol)) || loops.some((b) => b !== body && !b.strokes.some((i) => used.has(i)) && b.size > 0.5 * body.size)) return null;
  const dir = flat ? Math.sign(near.x - far.x) || 1 : Math.sign(near.y - far.y) || 1;
  const n = clamp(coil.turns, 4, 14);
  const w = 11;
  const [A, B] = flat ? [P(far.x, body.c.y), P(dir > 0 ? body.x0 : body.x1, body.c.y)] : [P(body.c.x, far.y), P(body.c.x, dir > 0 ? body.y0 : body.y1)];
  const zig: Pt[] = [A];
  for (let k = 0; k < 2 * n; k++) {
    const t = 0.08 + (0.84 * (k + 0.5)) / (2 * n);
    const s = (k % 2 ? 1 : -1) * w;
    zig.push(flat ? P(A.x + (B.x - A.x) * t, A.y + s) : P(A.x + s, A.y + (B.y - A.y) * t));
  }
  zig.push(B);
  const wa = flat ? [P(A.x, A.y - 45), P(A.x, Math.max(A.y + 45, body.y1))] : [P(A.x - 50, A.y), P(A.x + 50, A.y)];
  return {
    label: 'Con lắc lò xo', sure: !!wall, used,
    // hình không ghi tỉ lệ: coi lò xo đã vẽ dài 20 cm
    hold: (p) => (Math.abs(flat ? p.x - body.c.x : p.y - body.c.y) * 20) / dist(coil.a, coil.b),
    grips: () => [
      // t = 0 vật đang giữ ở +A: xa tường (nằm ngang), xuống dưới (thẳng đứng)
      slide('vật', around(body.pts), 'A', flat ? P(dir, 0) : P(0, 1), 20 / dist(coil.a, coil.b)),
      slide('lò xo', around(D[ci]), 'k', P(0, -1), 0.95),
    ],
    fig: {kind: 'spring', num: {k: 40, m: 0.4, A: 4}, flat, dir, n, round: body.kind === 'circle'},
    slots: [{key: 'k', dim: 'stiff', sym: 'k', at: mid(coil.a, coil.b)}, {key: 'm', dim: 'mass', sym: 'm', at: body.c}, {key: 'A', dim: 'length', sym: 'A', at: body.c, k: 100}],
    tidy: [wa, ...hatchPts(wa[0], wa[1], flat ? (dir > 0 ? -1 : 1) : dir > 0 ? 1 : -1), zig, bodyPts(body), ...(flat ? [[P(Math.min(A.x, body.x0) - 4, body.y1), P(Math.max(A.x, body.x1) + 30, body.y1)]] : [])],
  };
}

// ------------------------------------------------------------------ vật trong chất lỏng
export function buoyancy(L: Look): Found | null {
  const {span, tol, loops, segs, D} = L;
  interface Tank {strokes: number[]; x0: number; x1: number; y0: number; y1: number}
  const tanks: Tank[] = [];
  const steep = segs.filter((s) => s.tilt > 66 && s.len > 0.22 * span);
  for (const l of steep)
    for (const r of steep) {
      if (l === r || mid(r.a, r.b).x - mid(l.a, l.b).x < 0.2 * span) continue;
      const [lb, rb] = [topDown(l)[1], topDown(r)[1]];
      if (Math.abs(lb.y - rb.y) > 0.16 * span) continue;
      const floor = segs.find((s) => s !== l && s !== r && s.tilt < 16 && Math.min(dist(s.a, lb), dist(s.b, lb)) < 2 * tol && Math.min(dist(s.a, rb), dist(s.b, rb)) < 2 * tol);
      if (!floor) continue;
      const strokes = [...new Set([l.i, r.i, floor.i])];
      tanks.push({strokes, x0: mid(l.a, l.b).x, x1: mid(r.a, r.b).x, y0: Math.min(topDown(l)[0].y, topDown(r)[0].y), y1: (lb.y + rb.y) / 2});
    }
  loops.filter((b) => b.kind === 'box' && b.size > 0.5 * span).forEach((b) => tanks.push({strokes: b.strokes, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1}));
  for (const t of tanks.sort((p, q) => (q.x1 - q.x0) * (q.y1 - q.y0) - (p.x1 - p.x0) * (p.y1 - p.y0))) {
    const [w, h] = [t.x1 - t.x0, t.y1 - t.y0];
    if (h < 0.3 * w || h > 3.5 * w) continue;
    const own = new Set(t.strokes);
    // cạnh trên, cạnh dưới của hộp vẽ bốn nét không phải mặt nước
    const edges = new Set(loops.filter((b) => isBody(b) && b.size < 0.6 * w && !b.strokes.some((i) => own.has(i))).flatMap((b) => b.strokes));
    // mặt nước: một nét ngang hay gợn sóng, hoặc hai nét hai bên vật nổi
    const waves = D.map((ps, i) => ({i, b: boxOf(ps)})).filter(({i, b}) => !own.has(i) && !edges.has(i) && b.y1 - b.y0 < 0.17 * h && b.x1 - b.x0 > 0.14 * w && b.x0 > t.x0 - 1.5 * tol && b.x1 < t.x1 + 1.5 * tol && b.c.y > t.y0 - 0.5 * tol && b.c.y < t.y1 - 0.12 * h);
    if (!waves.length) continue;
    const top = waves.reduce((m, q) => (q.b.c.y < m.b.c.y ? q : m));
    const row = waves.filter((q) => Math.abs(q.b.c.y - top.b.c.y) < 0.09 * h);
    if (Math.max(...row.map((q) => q.b.x1)) - Math.min(...row.map((q) => q.b.x0)) < 0.68 * w) continue;
    const wy = row.reduce((s, q) => s + q.b.c.y * (q.b.x1 - q.b.x0), 0) / row.reduce((s, q) => s + (q.b.x1 - q.b.x0), 0);
    const bodies = loops.filter((b) => isBody(b) && !b.strokes.some((i) => own.has(i) || row.some((q) => q.i === i)) && b.x0 > t.x0 - 0.5 * tol && b.x1 < t.x1 + 0.5 * tol && b.y1 > wy + 0.1 * b.size && b.y1 < t.y1 + tol && b.size < 0.8 * w && b.size > 0.08 * w);
    if (bodies.length !== 1) continue;
    const b = bodies[0];
    const used = new Set([...t.strokes, ...row.map((q) => q.i), ...b.strokes]);
    const rope = segs.find((s) => !used.has(s.i) && s.tilt > 72 && gapTo(topDown(s)[1], b) < 1.4 * tol && topDown(s)[0].y < Math.min(wy, b.y0) - 0.4 * tol && Math.abs(topDown(s)[1].x - b.c.x) < 0.4 * b.size);
    if (rope) used.add(rope.i);
    // các gạch ngắn tô nước
    waves.filter((q) => !row.includes(q)).forEach((q) => used.add(q.i));
    D.forEach((ps, i) => {
      const q = boxOf(ps);
      if (!used.has(i) && q.c.x > t.x0 && q.c.x < t.x1 && q.c.y > wy && q.c.y < t.y1 && q.y1 - q.y0 < 0.03 * span && q.x1 - q.x0 > 0.03 * span) used.add(i);
    });
    if (leftover(L, used).big.some((i) => !onlyArrow(L, i, b.c, tol))) continue;
    const sub = clamp((b.y1 - wy) / (b.y1 - b.y0), 0, 1);
    const deep = b.y1 > t.y1 - 0.12 * h;
    const rho = rope ? 2700 : sub < 0.97 ? clamp(round(sub * 1000, 50), 50, 950) : deep ? 2700 : 1000;
    const c = b.c;
    return {
      label: 'Vật trong chất lỏng', sure: true, used,
      fig: {kind: 'buoy', num: {rho, rhoL: 1000, V: 200}, hung: !!rope, round: b.kind === 'circle', size: round(clamp((b.x1 - b.x0) / w, 0.15, 0.6), 0.01), level: round(clamp((t.y1 - wy) / h, 0.35, 0.9), 0.01)},
      grips: () => [{
        name: 'vật', box: around(b.pts),
        move: (to, from, was) => {
          const tall = b.y1 - b.y0;
          const rest = Number(was.rho) / Number(was.rhoL);
          // z 100% ứng với đoạn vật đi được trên hình; vật chìm: tay nhấc LÊN là z tăng
          const up = !rope && rest > 1;
          const way = rope ? tall : up ? Math.max(b.y0 - wy, 0.5 * tall) : Math.max((1 - rest) * tall, 0.5 * tall);
          return {z: Number(was.z) + ((up ? from.y - to.y : to.y - from.y) * 100) / way};
        },
      }],
      slots: [{key: 'rho', dim: 'density', sym: 'ρ', at: c}, {key: 'rho', dim: 'density', sym: 'D', at: c}, {key: 'rhoL', dim: 'density', sym: 'ρ0', at: P(t.x1, (wy + t.y1) / 2)}, {key: 'V', dim: 'volume', sym: 'V', at: c}, {key: 'm', dim: 'mass', sym: 'm', at: c}],
      tidy: [[P(t.x0, t.y0), P(t.x0, t.y1), P(t.x1, t.y1), P(t.x1, t.y0)], ...(b.y0 < wy ? [[P(t.x0, wy), P(b.x0, wy)], [P(b.x1, wy), P(t.x1, wy)]] : [[P(t.x0, wy), P(t.x1, wy)]]), bodyPts(b), ...(rope ? [[P(c.x, topDown(rope)[0].y), P(c.x, b.y0)]] : [])],
    };
  }
  return null;
}

// ------------------------------------------------------------------ ròng rọc
export function pulley(L: Look): Found | null {
  const {span, tol, loops, segs} = L;
  for (const w of loops) {
    if (w.kind !== 'circle' || w.size < 0.07 * span || w.size > 0.5 * span) continue;
    const r = (w.ob.w + w.ob.h) / 4;
    const ropes = segs.filter((s) => s.tilt > 68 && s.len > 0.9 * r && !w.strokes.includes(s.i)).flatMap((s) => {
      const [t, d] = topDown(s);
      const side = Math.abs(t.x - (w.c.x - r)) < 0.55 * r + 0.4 * tol ? -1 : Math.abs(t.x - (w.c.x + r)) < 0.55 * r + 0.4 * tol ? 1 : 0;
      const sideD = Math.abs(d.x - (w.c.x - r)) < 0.55 * r + 0.4 * tol ? -1 : Math.abs(d.x - (w.c.x + r)) < 0.55 * r + 0.4 * tol ? 1 : 0;
      if (side && Math.abs(t.y - w.c.y) < r + 1.2 * tol && d.y > w.y1) return [{s, side, down: true, end: d}];
      if (sideD && Math.abs(d.y - w.c.y) < r + 1.2 * tol && t.y < w.y0) return [{s, side: sideD, down: false, end: t}];
      return [];
    });
    const [lt, rt] = [ropes.filter((q) => q.side < 0).sort((p, q) => q.s.len - p.s.len)[0], ropes.filter((q) => q.side > 0).sort((p, q) => q.s.len - p.s.len)[0]];
    if (!lt || !rt || lt.down !== rt.down) continue;
    const used = new Set([...w.strokes, lt.s.i, rt.s.i]);
    // trục, giá treo ròng rọc
    L.D.forEach((ps, i) => {
      if (!used.has(i) && boxOf(ps).size < 0.5 * r && dist(boxOf(ps).c, w.c) < 0.6 * r) used.add(i);
    });
    const hangers = (from: (p: Pt) => boolean) => segs.filter((s) => !used.has(s.i) && s.tilt > 65 && Math.abs(mid(s.a, s.b).x - w.c.x) < 0.7 * r && endsOf(s).some(from));
    const bars = () => segs.filter((s) => !used.has(s.i) && s.tilt < 16 && s.len > 0.8 * r && Math.max(s.a.y, s.b.y) < w.c.y - 0.4 * r);
    const bodyAt = (p: Pt) => loops.find((b) => isBody(b) && !b.strokes.some((i) => used.has(i)) && b.size > 0.04 * span && gapTo(p, b) < 1.5 * tol && b.c.y > p.y);
    if (lt.down) {
      hangers((p) => p.y > w.y0 - 1.4 * tol && p.y < w.c.y + 0.4 * r).filter((s) => topDown(s)[0].y < w.y0).forEach((s) => used.add(s.i));
      bars().forEach((s) => [s.i, ...hatchOf(L, s, used)].forEach((i) => used.add(i)));
      const [a, b] = [bodyAt(lt.end), bodyAt(rt.end)];
      if (!a && !b) continue;
      [a, b].forEach((q) => q?.strokes.forEach((i) => used.add(i)));
      const free = !a ? lt : !b ? rt : null;
      if (free) headsAt(L, free.end, topDown(free.s)[0], used).strokes.forEach((i) => used.add(i));
      if (leftover(L, used).big.length) continue;
      const two = !!a && !!b;
      const [m1, m2] = two ? massBySize([a!, b!]) : [2, 2];
      const cy = w.c.y;
      const line = (q: typeof lt, bd?: Blob) => [P(w.c.x + q.side * r, cy), P(w.c.x + q.side * r, bd ? bd.y0 : q.end.y)];
      const num: Record<string, number> = two ? {m1, m2: m1 === m2 ? m2 + 1 : m2} : {m1: 2};
      // mô hình vẽ 1 m bằng 65 (hai vật) hay 160 (một vật) khi bán kính là 44
      const px = ((two ? 65 : 160) * r) / 44;
      return {
        label: 'Ròng rọc cố định', sure: true, used,
        grips: () => (two
          ? [slide('vật m₁', around(a!.pts), 'y0', P(0, -1), 1 / px), slide('vật m₂', around(b!.pts), 'y0', P(0, 1), 1 / px)]
          : [slide('vật', around((a ?? b)!.pts), 's', P(0, -1), 1 / px), slide('đầu dây', around([free!.end], 26), 's', P(0, 1), 1 / px)]),
        fig: {kind: 'pulley', num, type: 'fixed', two, load: a ? -1 : 1, hang: [((a?.y0 ?? cy) - cy) / r, ((b?.y0 ?? cy) - cy) / r].map((v) => Math.round(v * 10) / 10)},
        slots: two
          ? [{key: 'm1', dim: 'mass', sym: 'm1', at: a!.c}, {key: 'm2', dim: 'mass', sym: 'm2', at: b!.c}]
          : [{key: 'm1', dim: 'mass', sym: 'm', at: (a ?? b)!.c}, {key: 'm1', dim: 'force', sym: 'P', at: (a ?? b)!.c, k: 0.1}],
        tidy: [ringPts(w.c, r), [P(w.c.x, cy), P(w.c.x, w.y0 - 34)], [P(w.c.x - 46, w.y0 - 34), P(w.c.x + 46, w.y0 - 34)], ...hatchPts(P(w.c.x - 46, w.y0 - 34), P(w.c.x + 46, w.y0 - 34), 1), line(lt, a), line(rt, b),
          ...[{q: lt, bd: a}, {q: rt, bd: b}].flatMap(({q, bd}) => (bd ? [bodyPts(bd, P(w.c.x + q.side * r, bd.c.y))] : [[P(w.c.x + q.side * r - 7, q.end.y - 12), P(w.c.x + q.side * r, q.end.y), P(w.c.x + q.side * r + 7, q.end.y - 12)]]))],
      };
    }
    // ròng rọc động: hai nhánh dây đi lên, vật treo dưới trục
    const hook = hangers((p) => p.y > w.c.y - 0.4 * r && p.y < w.y1 + 1.4 * tol).find((s) => topDown(s)[1].y > w.y1);
    const load = bodyAt(hook ? topDown(hook)[1] : P(w.c.x, w.y1));
    if (!load) continue;
    if (hook) used.add(hook.i);
    load.strokes.forEach((i) => used.add(i));
    bars().forEach((s) => [s.i, ...hatchOf(L, s, used)].forEach((i) => used.add(i)));
    const fixed = lt.end.y < rt.end.y ? lt : rt;
    const pull = fixed === lt ? rt : lt;
    headsAt(L, pull.end, topDown(pull.s)[1], used).strokes.forEach((i) => used.add(i));
    if (leftover(L, used).big.length) continue;
    const X = (q: typeof lt) => w.c.x + q.side * r;
    // mô hình: vật lên 1 m vẽ 70 (bán kính 44), đầu dây phải đi gấp đôi
    const px = (70 * r) / 44;
    return {
      label: 'Ròng rọc động', sure: true, used,
      grips: () => [slide('vật', around(load.pts), 's', P(0, -1), 2 / px), slide('đầu dây', around([pull.end], 26), 's', P(0, -1), 1 / px)],
      fig: {kind: 'pulley', num: {m1: 4}, type: 'movable', two: false, load: pull.side},
      slots: [{key: 'm1', dim: 'mass', sym: 'm', at: load.c}, {key: 'm1', dim: 'force', sym: 'P', at: load.c, k: 0.1}],
      tidy: [ringPts(w.c, r), [P(X(fixed), w.c.y), P(X(fixed), fixed.end.y)], [P(X(pull), w.c.y), P(X(pull), pull.end.y)], [P(X(pull) - 7, pull.end.y + 12), P(X(pull), pull.end.y), P(X(pull) + 7, pull.end.y + 12)], [P(X(fixed) - 40, fixed.end.y), P(X(fixed) + 40, fixed.end.y)], ...hatchPts(P(X(fixed) - 40, fixed.end.y), P(X(fixed) + 40, fixed.end.y), 1), [w.c, P(w.c.x, load.y0)], bodyPts(load, P(w.c.x, load.c.y))],
    };
  }
  return null;
}
