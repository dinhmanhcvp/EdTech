/** Ống dây (kèm lõi sắt nếu có) vẽ tay → bài nam châm điện: lõi ở đâu so với ống trên bảng thì ở đó trong mô hình. */
import type {SceneData} from '../presets/types';
import {LY_SCENE2_PRESETS} from '../presets/lyScene2';
import {COIL_L} from '../presets/electromagnetField';
import {boxOf, dist, lenOf, type Pt} from './ink';
import {P, type Fig, type Found} from './mech';
import {clamp, coilOf, gapTo, leftover, round, toSeg, type Blob, type Look} from './shapes';

interface Coil {
  a: Pt;
  b: Pt;
  /** nửa bề cao của ống */
  r: number;
  turns: number;
  strokes: number[];
  /** nét cuộn thành vòng tự cắt (lò xo, dây điện trở, mạch carbon vẽ gấp khúc thì không) */
  looped: boolean;
}

/** số lần nét tự cắt chính nó */
function selfCuts(ps: Pt[]): number {
  const step = Math.max(1, Math.floor(ps.length / 240));
  const q = ps.filter((_, i) => i % step === 0);
  const side = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  let n = 0;
  for (let i = 1; i < q.length; i++)
    for (let j = i + 2; j < q.length; j++) if (side(q[i - 1], q[i], q[j - 1]) * side(q[i - 1], q[i], q[j]) < 0 && side(q[j - 1], q[j], q[i - 1]) * side(q[j - 1], q[j], q[i]) < 0) n++;
  return n;
}

/** nét quay ngược một đoạn dài dọc trục: đồ đi đồ lại một đường thẳng, không phải cuộn dần sang một phía */
function goesBack(ps: Pt[], a: Pt, b: Pt): boolean {
  const L = dist(a, b);
  let top = -Infinity;
  return ps.some((p) => {
    const s = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L;
    top = Math.max(top, s);
    return top - s > 0.32 * L;
  });
}
/** ống dây vẽ một nét; hai đầu nét có thể kéo dài thành dây nối: cắt bỏ phần đó */
function oneStroke(ps: Pt[], i: number): Coil | null {
  for (let cut = 0; cut <= 12; cut++)
    for (let l = 0; l <= cut; l++) {
      const q = ps.slice(Math.floor((l * ps.length) / 25), ps.length - Math.floor(((cut - l) * ps.length) / 25));
      const c = q.length > 20 ? coilOf(q, 0.42) : null;
      // phần cuộn phải là phần chính của nét: một chỗ đồ đi đồ lại trên đường thẳng không phải ống dây
      if (!c || c.turns < 3 || lenOf(q) < 0.55 * lenOf(ps) || goesBack(q, c.a, c.b)) continue;
      const off = q.map((p) => {
        const L = dist(c.a, c.b);
        return ((p.x - c.a.x) * -(c.b.y - c.a.y) + (p.y - c.a.y) * (c.b.x - c.a.x)) / L;
      });
      const [lo, hi] = [Math.min(...off), Math.max(...off)];
      const L = dist(c.a, c.b);
      const m = (lo + hi) / 2;
      const n = {x: (-(c.b.y - c.a.y) / L) * m, y: ((c.b.x - c.a.x) / L) * m};
      return {a: P(c.a.x + n.x, c.a.y + n.y), b: P(c.b.x + n.x, c.b.y + n.y), r: (hi - lo) / 2, turns: c.turns, strokes: [i], looped: selfCuts(q) >= 4};
    }
  return null;
}

/** ống dây vẽ từng vòng: các nét (vạch chéo, cung, bầu dục) cao bằng nhau, xếp đều thành một hàng */
function byTurns(L: Look, flat: boolean): Coil | null {
  const at = (p: Pt) => (flat ? p : P(p.y, p.x));
  const all = L.D.map((ps, i) => ({i, b: boxOf(ps.map(at)), n: lenOf(ps)})).filter(({b, n}) => b.y1 - b.y0 > 0.08 * L.span && n < 4 * b.size && b.x1 - b.x0 < 0.75 * (b.y1 - b.y0));
  let best: typeof all = [];
  for (const s of all) {
    const h = s.b.y1 - s.b.y0;
    const row = all.filter(({b}) => Math.abs(b.y1 - b.y0 - h) < 0.25 * h && Math.abs(b.c.y - s.b.c.y) < 0.18 * h).sort((p, q) => p.b.c.x - q.b.c.x);
    const gaps = row.slice(1).map((q, k) => q.b.c.x - row[k].b.c.x);
    const g = gaps.reduce((x, y) => x + y, 0) / (gaps.length || 1);
    if (row.length > Math.max(3, best.length) && g < 0.8 * h && gaps.every((v) => v > 0.35 * g && v < 1.8 * g)) best = row;
  }
  if (!best.length) return null;
  const [x0, x1] = [Math.min(...best.map((q) => q.b.x0)), Math.max(...best.map((q) => q.b.x1))];
  const y = best.reduce((s, q) => s + q.b.c.y, 0) / best.length;
  return {a: at(P(x0, y)), b: at(P(x1, y)), r: (best[0].b.y1 - best[0].b.y0) / 2, turns: best.length, strokes: best.map((q) => q.i), looped: false};
}

/** tâm vật cách trục ống, và vị trí dọc trục tính từ tâm ống */
const onAxis = (p: Pt, c: Pt, u: Pt) => ({s: (p.x - c.x) * u.x + (p.y - c.y) * u.y, d: Math.abs((p.x - c.x) * -u.y + (p.y - c.y) * u.x)});

export function solenoid(L: Look): Found | null {
  const {tol, loops, segs, D, span} = L;
  const singles = D.flatMap((ps, i) => (boxOf(ps).size > 0.15 * span ? oneStroke(ps, i) ?? [] : []));
  const coils = singles.length ? singles : [byTurns(L, true), byTurns(L, false)].filter((q): q is Coil => !!q);
  if (coils.length !== 1) return null;
  const coil = coils[0];
  const len = dist(coil.a, coil.b);
  if (coil.r < 0.1 * len) return null; // lò xo mảnh, dây điện trở
  const mid = P((coil.a.x + coil.b.x) / 2, (coil.a.y + coil.b.y) / 2);
  // chiều dương: sang phải; ống đứng thì lên trên
  let u = {x: (coil.b.x - coil.a.x) / len, y: (coil.b.y - coil.a.y) / len};
  if (Math.abs(u.x) > 0.5 ? u.x < 0 : u.y > 0) u = {x: -u.x, y: -u.y};
  // lõi: thanh dài nằm dọc trục ống, không to hơn ống
  const rod = (b: Blob) => {
    const {s, d} = onAxis(b.ob.c, mid, u);
    return (b.kind === 'box' || b.kind === 'oval') && !b.strokes.some((i) => coil.strokes.includes(i)) && b.ob.w > 1.7 * b.ob.h && Math.abs(b.ob.u.x * u.x + b.ob.u.y * u.y) > 0.94 && d < 0.5 * coil.r + 0.5 * tol && b.ob.h < 2.3 * coil.r && b.ob.w > 0.3 * len && b.ob.w < 2.5 * len && Math.abs(s) < 2.2 * len;
  };
  const rods = loops.filter(rod);
  if (rods.length > 1) return null;
  const core = rods[0];
  const ends = [coil.a, coil.b];
  // tường, trần ở một đầu: con lắc lò xo; vật nối vào đầu bằng dây nằm trên trục: hai linh kiện nối tiếp trong mạch
  const at = (p: Pt) => ends.some((e) => dist(e, p) < 1.3 * tol);
  if (segs.some((s) => !coil.strokes.includes(s.i) && !core?.strokes.includes(s.i) && ends.some((e) => toSeg(e, s) < tol && Math.min(dist(e, s.a), dist(e, s.b)) > 0.25 * s.len) && Math.abs(((s.b.x - s.a.x) * u.x + (s.b.y - s.a.y) * u.y) / s.len) < 0.4)) return null;
  if (core && segs.some((s) => !core.strokes.includes(s.i) && ((at(s.a) && gapTo(s.b, core) < tol) || (at(s.b) && gapTo(s.a, core) < tol)))) return null;
  if (!core && (!coil.looped || loops.some((b) => !b.strokes.some((i) => coil.strokes.includes(i)) && b.size > 0.4 * coil.r && Math.min(...ends.map((e) => gapTo(e, b))) < 1.8 * tol))) return null;
  const used = new Set([...coil.strokes, ...(core?.strokes ?? [])]);
  const {big} = leftover(L, used);
  if (big.length > 8) return null;
  if (!core) big.forEach((i) => used.add(i)); // hai dây nối là dấu hiệu của ống dây có dòng điện
  const cm = len / COIL_L;
  const along = (p: Pt) => onAxis(p, mid, u).s;
  const x = core ? clamp(round(along(core.ob.c) / cm, 0.5), -18, 18) : -18; // chưa vẽ lõi: thanh sắt ở ngoài khung nhìn, tay đưa tới đâu thì nó hiện ra ở đó
  const spot = (s: number, d: number) => P(mid.x + u.x * s - u.y * d, mid.y + u.y * s + u.x * d);
  const n = clamp(coil.turns, 5, 12);
  const loop: Pt[] = Array.from({length: 24 * n + 1}, (_, i) => {
    const w = (2 * Math.PI * i) / 24;
    const lead = (len / n) * 0.45;
    return spot(-len / 2 + ((len - lead) * i) / (24 * n) + (lead / 2) * (1 - Math.cos(w)), coil.r * Math.sin(w));
  });
  const bar = core && [spot(along(core.ob.c) - core.ob.w / 2, -core.ob.h / 2), spot(along(core.ob.c) + core.ob.w / 2, -core.ob.h / 2), spot(along(core.ob.c) + core.ob.w / 2, core.ob.h / 2), spot(along(core.ob.c) - core.ob.w / 2, core.ob.h / 2)];
  const reach = [spot(-1.9 * len, -coil.r), spot(1.9 * len, coil.r), spot(-1.9 * len, coil.r), spot(1.9 * len, -coil.r)];
  return {
    label: core ? 'Lõi sắt và ống dây' : 'Ống dây có dòng điện',
    sure: !!core || big.length > 0,
    used,
    fig: {kind: 'solenoid', num: {x, I: 2, N: 500}},
    slots: [{key: 'N', dim: 'none', sym: 'N', at: mid}, {key: 'I', dim: 'none', sym: 'I', at: mid}],
    tidy: [loop, ...(bar ? [[...bar, bar[0]]] : big.map((i) => D[i]))],
    room: boxOf(reach),
    hold: (p) => along(p) / cm,
    half: core ? core.ob.w / 2 / cm : 0,
  };
}

/** bài nam châm điện sẵn có, bắt đầu từ vị trí lõi và số liệu trên hình vẽ */
export function solenoidScene(fig: Fig): SceneData {
  const d = LY_SCENE2_PRESETS.PHYS_ELECTROMAGNET.data as SceneData;
  return {...d, sliders: d.sliders?.map((q) => (Number.isFinite(fig.num[q.key]) ? {...q, value: fig.num[q.key], min: Math.min(q.min, fig.num[q.key]), max: Math.max(q.max, fig.num[q.key])} : q))};
}
