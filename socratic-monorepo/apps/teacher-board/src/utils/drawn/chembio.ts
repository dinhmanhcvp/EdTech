/** Hình Hóa học, Sinh học vẽ tay: công thức khung hữu cơ, mô hình vỏ nguyên tử, phả hệ. */
import {boxOf, dist, insidePoly, mid, project, roundOf, toPath, type Pt} from './ink';
import {P, ringPts, type Fig, type Found} from './mech';
import {bends, clamp, endsOf, gapTo, topDown, toSeg, type Blob, type Look, type Seg} from './shapes';
import {SWAP, readGroup, swapEnds, type Skeleton} from './molecule';
import type {InkGrip} from '../chalkHold';
import {around, choose, slide} from './grips';

const deg = (a: Pt, b: Pt) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
/** góc nhọn giữa hai đường thẳng */
const between = (a: [Pt, Pt], b: [Pt, Pt]) => {
  const d = Math.abs(deg(...a) - deg(...b)) % 180;
  return Math.min(d, 180 - d);
};

// ------------------------------------------------------------------ công thức khung
/** vòng sáu cạnh vẽ một nét hay nhiều nét: sáu góc, các cạnh thẳng và dài gần bằng nhau */
function hexagon(b: Blob): Pt[] | null {
  const v = bends([...b.pts, b.pts[0]], 0.075 * b.size);
  v.pop();
  const q: Pt[] = [];
  for (const p of v) if (!q.some((r) => dist(p, r) < 0.2 * b.size)) q.push(p);
  // điểm bắt đầu nét có thể nằm giữa một cạnh
  const c = q.filter((p, i) => q.length <= 6 || project(p, q[(i + q.length - 1) % q.length], q[(i + 1) % q.length]).d > 0.08 * b.size);
  if (c.length !== 6) return null;
  const e = c.map((p, i) => dist(p, c[(i + 1) % 6]));
  if (Math.max(...e) > 1.75 * Math.min(...e)) return null;
  const off = b.pts.map((p) => Math.min(...c.map((r, i) => project(p, r, c[(i + 1) % 6]).d)));
  return off.reduce((s, d) => s + d, 0) / off.length < 0.024 * b.size ? c : null;
}

export function organic(L: Look, chem: boolean): Found | null {
  const {D, loops, segs, span} = L;
  const hexes = loops.flatMap((b) => {
    const hex = b.size > 0.12 * span ? hexagon(b) : null;
    return hex ? [{b, hex}] : [];
  });
  // vòng tròn nhỏ vẽ vội trong vòng sáu cạnh trông cũng như lục giác: nằm lọt giữa vòng khác thì là vòng thơm
  const rings = hexes.filter(({b}) => !hexes.some((q) => q.b !== b && b.size < 0.85 * q.b.size && dist(q.b.c, b.c) < 0.16 * q.b.size));
  // vòng cạnh vẽ méo: khép kín, cỡ bằng và dính cạnh một vòng sáu cạnh chắc chắn thì cũng là vòng sáu cạnh (vị trí nắn theo tổ ong ở dưới)
  for (let i = 0; i < rings.length; i++) {
    const {b: a, hex} = rings[i];
    const r = hex.reduce((s, p) => s + dist(p, a.c), 0) / 6;
    for (const b of loops) {
      const d = dist(a.c, b.c);
      if (rings.some((q) => q.b === b) || b.size < 0.8 * a.size || b.size > 1.25 * a.size || d < 1.5 * r || d > 2 * r) continue;
      rings.push({b, hex: hex.map((p) => P(p.x - a.c.x + b.c.x, p.y - a.c.y + b.c.y))});
    }
  }
  const used = new Set<number>(rings.flatMap((r) => r.b.strokes));
  const inRing = new Set(used);
  // độ dài một liên kết: cạnh vòng, không có vòng thì trung vị các đoạn của mạch gấp khúc
  const round = new Set(loops.filter((b) => b.kind === 'circle' || b.kind === 'oval').flatMap((b) => b.strokes));
  const chain = segs.filter((s) => !inRing.has(s.i) && !round.has(s.i) && s.len > 0.07 * span);
  if (!rings.length && !chain.length) return null;
  const sorted = chain.map((s) => s.len).sort((a, b) => a - b);
  const unit = rings.length ? rings[0].hex.reduce((s, p, i) => s + dist(p, rings[0].hex[(i + 1) % 6]), 0) / 6 : sorted[sorted.length >> 1];
  const near = 0.34 * unit;

  const atoms: Pt[] = [];
  const bonds: [number, number, number][] = [];
  const put = (p: Pt) => {
    const k = atoms.findIndex((q) => dist(p, q) < near);
    if (k >= 0) return k;
    atoms.push(p);
    return atoms.length - 1;
  };
  const link = (a: number, b: number) => {
    if (a !== b && !bonds.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) bonds.push([a, b, 1]);
  };
  // vòng: dựng lục giác đều cùng tâm, cùng cỡ, cùng hướng; vòng chung cạnh gộp đỉnh
  const arom: number[][] = [];
  const cycles: number[][] = [];
  const kekule: [number, number][] = [];
  // mỗi vòng vẽ to nhỏ, nghiêng một kiểu: vòng dính vào vòng đã đặt thì xếp lại đúng ô tổ ong bên cạnh, hai đỉnh chung mới trùng nhau
  const placed: {c: Pt; r: number; rot: number}[] = [];
  rings.sort((p, q) => p.b.c.x + p.b.c.y - q.b.c.x - q.b.c.y);
  for (const {hex} of rings) {
    let c = {x: hex.reduce((s, p) => s + p.x, 0) / 6, y: hex.reduce((s, p) => s + p.y, 0) / 6};
    let r = hex.reduce((s, p) => s + dist(p, c), 0) / 6;
    const start = hex.map((p) => (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI);
    // góc xoay chung (chu kì 60°), nắn về thẳng đứng hay nằm ngang khi lệch ít
    const [sx, sy] = [start.reduce((s, a) => s + Math.cos((6 * a * Math.PI) / 180), 0), start.reduce((s, a) => s + Math.sin((6 * a * Math.PI) / 180), 0)];
    let rot = (Math.atan2(sy, sx) * 180) / Math.PI / 6;
    if (Math.abs(rot) < 11) rot = 0;
    else if (30 - Math.abs(rot) < 11) rot = 30;
    const by = placed.find((q) => dist(q.c, c) > 1.35 * q.r && dist(q.c, c) < 2.15 * q.r);
    if (by) {
      ({r, rot} = by);
      const go = (Math.atan2(c.y - by.c.y, c.x - by.c.x) * 180) / Math.PI;
      const dir = ((rot + 30 + 60 * Math.round((go - rot - 30) / 60)) * Math.PI) / 180;
      c = {x: by.c.x + Math.sqrt(3) * r * Math.cos(dir), y: by.c.y + Math.sqrt(3) * r * Math.sin(dir)};
    }
    placed.push({c, r, rot});
    const ids = Array.from({length: 6}, (_, k) => put(P(c.x + r * Math.cos(((rot + 60 * k) * Math.PI) / 180), c.y + r * Math.sin(((rot + 60 * k) * Math.PI) / 180))));
    ids.forEach((a, k) => link(a, ids[(k + 1) % 6]));
    cycles.push(ids);
  }
  for (const [k, {b, hex}] of rings.entries()) {
    const inner = loops.find((o) => o !== b && !o.strokes.some((i) => inRing.has(i)) && o.size < 0.85 * b.size && o.size > 0.3 * b.size && dist(o.c, b.c) < 0.16 * b.size && insidePoly(o.c, hex));
    if (inner) {
      inner.strokes.forEach((i) => used.add(i));
      arom.push(cycles[k]);
    }
  }
  // các đoạn còn lại: liên kết đôi (song song, sát một liên kết đã có) hoặc liên kết mới
  const rest = segs.filter((s) => !used.has(s.i) && !round.has(s.i) && s.len > 0.3 * unit && s.len < 1.9 * unit).sort((a, b) => b.len - a.len);
  const strokeSegs = new Map<number, Seg[]>();
  rest.forEach((s) => strokeSegs.set(s.i, [...(strokeSegs.get(s.i) ?? []), s]));
  const doubles: Seg[] = [];
  const beside = (s: Seg, a: Pt, b: Pt) => {
    const m = project(mid(s.a, s.b), a, b);
    return between([s.a, s.b], [a, b]) < 17 && m.d > 0.04 * unit && m.d < 0.36 * unit && m.t > 0.2 && m.t < 0.8 && s.len < 1.25 * dist(a, b);
  };
  const singles: Seg[] = [];
  for (const [i, own] of strokeSegs) {
    // chữ viết: nét có đoạn ngắn hoặc nhiều đoạn lộn xộn; mạch thật có mọi đoạn dài cỡ một liên kết
    const all = segs.filter((q) => q.i === i);
    if (all.some((q) => q.len < 0.45 * unit) && !(all.length === 1 && own[0].len > 0.3 * unit)) continue;
    singles.push(...own);
  }
  const skeletal = singles.filter((s) => {
    const twin = singles.find((q) => q !== s && q.i !== s.i && (q.len > s.len || (q.len === s.len && q.i < s.i)) && beside(s, q.a, q.b));
    const ring = bonds.some(([a, b]) => beside(s, atoms[a], atoms[b]));
    if (s.whole && (twin || ring)) {
      doubles.push(s);
      return false;
    }
    return s.len > 0.55 * unit;
  });
  for (const s of skeletal) {
    // nét liền một liên kết phải chạm khung hoặc chạm nhau; nét lẻ loi không phải liên kết
    const touch = endsOf(s).some((p) => atoms.some((q) => dist(p, q) < near) || skeletal.some((o) => o !== s && endsOf(o).some((q) => dist(p, q) < near)));
    if (!touch && (rings.length || skeletal.length > 1)) continue;
    used.add(s.i);
    link(put(s.a), put(s.b));
  }
  for (const s of doubles) {
    const k = bonds.map(([a, b], i) => ({i, d: beside(s, atoms[a], atoms[b]) ? project(mid(s.a, s.b), atoms[a], atoms[b]).d : Infinity})).sort((p, q) => p.d - q.d)[0];
    if (!k || k.d === Infinity) continue;
    bonds[k.i][2] = Math.min(3, bonds[k.i][2] + 1);
    used.add(s.i);
  }
  if (atoms.length < 3 && !(atoms.length === 2 && bonds.length === 1)) return null;
  // vòng vẽ rời từng cạnh: tìm vòng sáu cạnh gần đều trong các liên kết vừa nối
  if (!cycles.length)
    for (const ids of sixRings(atoms, bonds)) {
      cycles.push(ids);
      const c = mean(ids.map((k) => atoms[k]));
      const inner = loops.find((o) => !o.strokes.some((i) => used.has(i)) && o.size < 1.7 * unit && o.size > 0.6 * unit && dist(o.c, c) < 0.32 * unit);
      if (!inner) continue;
      inner.strokes.forEach((i) => used.add(i));
      arom.push(ids);
    }
  // vòng có ba liên kết đôi xen kẽ là vòng thơm
  for (const ids of cycles) {
    if (arom.includes(ids)) continue;
    const own = ids.map((a, k) => bonds.find(([p, q]) => (p === a && q === ids[(k + 1) % 6]) || (q === a && p === ids[(k + 1) % 6]))!);
    const two = own.map((b) => b[2] === 2);
    if (two.filter(Boolean).length === 3 && two.every((v, k) => v !== two[(k + 1) % 6])) {
      arom.push(ids);
      own.forEach((b) => b[2] === 2 && kekule.push([b[0], b[1]]));
      own.forEach((b) => (b[2] = 1));
    }
  }
  // liên thông
  const seen = new Set([0]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [a, b] of bonds) if (seen.has(a) !== seen.has(b)) [a, b].forEach((k) => seen.add(k)), (grew = true);
  }
  if (seen.size !== atoms.length) return null;
  const degree = atoms.map((_, k) => bonds.filter(([a, b]) => a === k || b === k).length);
  if (degree.some((d) => d > 4)) return null;
  // nét lớn không giải thích được (ngoài chữ) → không phải công thức khung
  const big = D.map((ps, i) => ({i, b: boxOf(ps)})).filter(({i, b}) => !used.has(i) && b.size > 1.15 * unit);
  if (big.length) return null;
  const pi = bonds.some((b) => b[2] > 1);
  const zig = !rings.length && atoms.length >= 4 && bonds.length === atoms.length - 1 && skeletal.length >= 3 && zigzagged(atoms, bonds);
  if (!arom.length && !(cycles.length && (chem || pi)) && !(zig && (chem || pi)) && !(chem && atoms.length >= 2 && skeletal.length >= 1 && !rings.length && atoms.length < 14 && (atoms.length === 2 || zigzagged(atoms, bonds)))) return null;
  const ends = atoms.map((_, k) => k).filter((k) => degree[k] === 1);
  const fig: Fig & {mol: Skeleton} = {kind: 'organic', num: {}, mol: {atoms: atoms.map((p) => ({x: Math.round(p.x), y: Math.round(p.y)})), bonds, arom, unread: [], ...(kekule.length ? {kekule} : {})}};
  const out = (k: number): Pt => {
    const b = bonds.find(([a, c]) => a === k || c === k)!;
    const n = atoms[b[0] === k ? b[1] : b[0]];
    const l = dist(atoms[k], n) || 1;
    return P(atoms[k].x + ((atoms[k].x - n.x) / l) * 0.35 * unit, atoms[k].y + ((atoms[k].y - n.y) / l) * 0.35 * unit);
  };
  const tidy: Pt[][] = [];
  cycles.forEach((ids) => tidy.push([...ids, ids[0]].map((k) => atoms[k])));
  const lined = (a: number, b: number) => kekule.some((k) => k[0] === a && k[1] === b);
  for (const [a, b, order] of bonds) {
    const o = lined(a, b) ? 2 : order;
    if (!cycles.some((ids) => ids.includes(a) && ids.includes(b))) tidy.push([atoms[a], atoms[b]]);
    const l = dist(atoms[a], atoms[b]) || 1;
    const n = P(-(atoms[b].y - atoms[a].y) / l, (atoms[b].x - atoms[a].x) / l);
    const c = cycles.find((ids) => ids.includes(a) && ids.includes(b));
    const cc = c && mean(c.map((k) => atoms[k]));
    const m = mid(atoms[a], atoms[b]);
    const s = cc && (cc.x - m.x) * n.x + (cc.y - m.y) * n.y < 0 ? -1 : 1;
    for (let k = 1; k < o; k++) {
      const off = (k === 1 ? s : -s) * 0.14 * unit;
      const at = (t: number) => P(atoms[a].x + (atoms[b].x - atoms[a].x) * t + n.x * off, atoms[a].y + (atoms[b].y - atoms[a].y) * t + n.y * off);
      tidy.push([at(0.12), at(0.88)]);
    }
  }
  for (const ids of arom) {
    if (kekule.some(([a, b]) => ids.includes(a) && ids.includes(b))) continue;
    const c = mean(ids.map((k) => atoms[k]));
    tidy.push(ringPts(c, 0.6 * dist(c, atoms[ids[0]])));
  }
  // chữ đọc sau (`refine`) đổi các đầu thay được: vật cầm theo bản mới nhất
  let read = fig.mol;
  /** đầu mạch: đưa tay lên, xuống để đổi nhóm; phần khung còn lại: nghiêng mô hình */
  const grips = (): InkGrip[] => [
    ...swapEnds(read).map((k, i): InkGrip => ({
      name: `nhóm ở đầu ${i + 1}`, box: around([atoms[k]], 0.3 * unit),
      move: (to, from, was) => ({[`g${i}`]: SWAP[clamp(SWAP.indexOf(String(was[`g${i}`])) + Math.round((from.y - to.y) / 25), 0, SWAP.length - 1)]}),
    })),
    slide('khung phân tử', around(atoms), 'tilt', P(0, -1), 0.9),
  ];
  return {
    grips,
    label: 'Phân tử hữu cơ', sure: arom.length > 0 || chem, used, tidy, slots: [], fig,
    // nhóm nguyên tử viết ở cuối liên kết
    refine: (f, notes) => {
      const mol = structuredClone((f as typeof fig).mol);
      const unread = new Set<number>();
      const own = notes.map((n) => {
        const k = ends.map((e) => ({e, d: Math.min(dist(out(e), n.c), dist(atoms[e], n.c))})).sort((p, q) => p.d - q.d)[0];
        const v = atoms.map((p, e) => ({e, d: dist(p, n.c)})).sort((p, q) => p.d - q.d)[0];
        return {n, e: k && k.d < 1.25 * unit ? k.e : v && v.d < 0.4 * unit ? v.e : -1};
      });
      for (const e of new Set(own.map((q) => q.e))) {
        if (e < 0) continue;
        const text = own.filter((q) => q.e === e).sort((p, q) => p.n.c.x - q.n.c.x).map((q) => q.n.text).join('');
        const g = readGroup(text);
        if (g) mol.atoms[e].g = g;
        else if (degree[e] === 1) unread.add(e);
      }
      mol.unread = [...unread];
      read = mol;
      return {...f, mol} as Fig;
    },
  };
}
const mean = (ps: Pt[]) => P(ps.reduce((s, p) => s + p.x, 0) / ps.length, ps.reduce((s, p) => s + p.y, 0) / ps.length);
/** các vòng sáu cạnh gần đều trong đồ thị liên kết */
function sixRings(atoms: Pt[], bonds: [number, number, number][]): number[][] {
  const next = atoms.map((_, k) => bonds.flatMap(([a, b]) => (a === k ? [b] : b === k ? [a] : [])));
  const out = new Map<string, number[]>();
  const go = (path: number[]) => {
    const end = path[path.length - 1];
    if (path.length === 6) {
      if (!next[end].includes(path[0])) return;
      const e = path.map((k, i) => dist(atoms[k], atoms[path[(i + 1) % 6]]));
      const c = mean(path.map((k) => atoms[k]));
      const r = path.map((k) => dist(atoms[k], c));
      if (Math.max(...e) < 1.75 * Math.min(...e) && Math.max(...r) < 1.4 * Math.min(...r)) out.set([...path].sort((a, b) => a - b).join(), path);
      return;
    }
    // bắt đầu từ đỉnh có số nhỏ nhất để mỗi vòng chỉ đi hai chiều
    for (const n of next[end]) if (n > path[0] && !path.includes(n)) go([...path, n]);
  };
  atoms.forEach((_, k) => go([k]));
  return [...out.values()];
}
/** mạch gấp khúc hóa học: các góc quanh 120° (100–145°) */
const zigzagged = (atoms: Pt[], bonds: [number, number, number][]) =>
  atoms.every((p, k) => {
    const n = bonds.filter(([a, b]) => a === k || b === k).map(([a, b]) => atoms[a === k ? b : a]);
    if (n.length !== 2) return true;
    const a = Math.abs(((deg(p, n[0]) - deg(p, n[1]) + 540) % 360) - 180);
    return a > 92 && a < 150;
  });

// ------------------------------------------------------------------ vỏ nguyên tử
export const SHELL_MAX = [2, 8, 18, 32];
export function bohr(L: Look): Found | null {
  const {D, loops, span} = L;
  const round = loops.filter((b) => (b.kind === 'circle' || b.kind === 'oval' || b.kind === 'blob') && b.ob.w < 1.45 * b.ob.h && b.ob.fill > 0.62).sort((p, q) => q.size - p.size);
  const outer = round[0];
  if (!outer || outer.size < 0.7 * span) return null;
  const same = round.filter((b) => dist(b.c, outer.c) < 0.15 * outer.size && b.size > 0.08 * span);
  if (same.length < 2 || same.length > 5) return null;
  const nucleus = same[same.length - 1];
  const shells = same.slice(0, -1).reverse();
  const c = mean(same.map((b) => b.c));
  const R = shells.map((b) => (b.ob.w + b.ob.h) / 4);
  if (R.some((r, k) => k && r < 1.08 * R[k - 1]) || nucleus.size / 2 > 0.8 * R[0]) return null;
  const used = new Set(same.flatMap((b) => b.strokes));
  // electron: chấm hay vòng nhỏ nằm trên một lớp; nét chấm liền nhau gộp một hạt
  const dots: {c: Pt; k: number}[] = [];
  D.forEach((ps, i) => {
    const b = boxOf(ps);
    if (used.has(i) || b.size > 0.12 * span) return;
    const r = dist(b.c, c);
    const k = R.map((v, j) => ({j, d: Math.abs(v - r), g: toPath(b.c, shells[j].pts)})).sort((p, q) => p.g - q.g)[0];
    if (k.g > 0.045 * span) return;
    used.add(i);
    if (!dots.some((d) => d.k === k.j && dist(d.c, b.c) < 0.045 * span)) dots.push({c: b.c, k: k.j});
  });
  const drawn = shells.map((_, k) => dots.filter((d) => d.k === k).length);
  const e = drawn.reduce((s, v) => s + v, 0);
  if (!e || drawn.some((v, k) => v > SHELL_MAX[k])) return null;
  if (D.some((ps, i) => !used.has(i) && boxOf(ps).size > 0.25 * span)) return null;
  const z = clamp(e, 1, 20);
  const last = Math.max(...dots.map((d) => d.k));
  return {
    label: 'Vỏ nguyên tử', sure: true, used, slots: [],
    grips: () => [
      // electron lớp ngoài: kéo ra xa hạt nhân là bớt, kéo vào là thêm
      ...dots.filter((d) => d.k === last).map((d): InkGrip => ({
        name: 'electron lớp ngoài', box: around([d.c], 12),
        move: (to, from, was) => ({e: Number(was.e) + (dist(from, c) - dist(to, c)) / 40}),
      })),
      slide('hạt nhân', around(nucleus.pts, 0), 'z', P(0, -1), 19 / 200),
    ],
    fig: {kind: 'bohr', num: {z, e: z}, drawn},
    tidy: [ringPts(c, nucleus.size / 2), ...R.map((r) => ringPts(c, r)), ...R.flatMap((r, k) => Array.from({length: drawn[k]}, (_, j) => ringPts(P(c.x + r * Math.cos((2 * Math.PI * j) / drawn[k] - Math.PI / 2), c.y + r * Math.sin((2 * Math.PI * j) / drawn[k] - Math.PI / 2)), Math.max(4, 0.014 * span))))],
    // "+11", "11+" viết trong hạt nhân
    refine: (f, notes) => {
      const own = notes.filter((n) => dist(n.c, c) < 0.75 * nucleus.size).map((n) => /(\d{1,2})/.exec(n.text)?.[1]).find(Boolean);
      const p = Number(own);
      return p >= 1 && p <= 20 && Math.abs(p - e) <= 3 ? {...f, num: {...f.num, z: p}} : f;
    },
  };
}

// ------------------------------------------------------------------ phả hệ
export interface Person {
  x: number;
  y: number;
  male: boolean;
  sick: boolean;
  /** chỉ số bố, mẹ trong danh sách */
  dad?: number;
  mom?: number;
  /** "II.3" */
  name: string;
}
/** hai đoạn cắt ngang nhau */
const crosses = (s: Seg, t: Seg) => {
  const side = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  return side(s.a, s.b, t.a) * side(s.a, s.b, t.b) < 0 && side(t.a, t.b, s.a) * side(t.a, t.b, s.b) < 0;
};
export function pedigree(L: Look): Found | null {
  const {D, loops, segs, span, tol} = L;
  const cand = loops.filter((b) => (b.kind === 'box' || b.kind === 'circle' || (b.kind === 'oval' && b.ob.w < 1.6 * b.ob.h) || b.kind === 'blob') && b.size < 0.24 * span && b.size > 0.035 * span && b.ob.w < 1.7 * b.ob.h);
  if (cand.length < 3) return null;
  const mids = cand.map((b) => b.size).sort((p, q) => p - q);
  const size = mids[mids.length >> 1];
  const who = cand.filter((b) => b.size > 0.6 * size && b.size < 1.6 * size && !cand.some((o) => o !== b && o.size > b.size && insidePoly(b.c, o.pts)));
  if (who.length < 3 || who.length > 16) return null;
  const used = new Set(who.flatMap((b) => b.strokes));
  // tô đậm, gạch chéo kín: người mắc bệnh
  const sick = who.map((b) => {
    const ink = D.flatMap((ps, i) => (b.strokes.includes(i) ? [] : ps.filter((p) => insidePoly(p, b.pts)).map((p) => ({i, p}))));
    const n = 5;
    const cells = new Set(ink.map(({p}) => `${Math.floor(((p.x - b.x0) / (b.x1 - b.x0)) * n)},${Math.floor(((p.y - b.y0) / (b.y1 - b.y0)) * n)}`));
    // tô chưa tới mép vẫn là tô: nét của riêng hình này dài gấp nhiều lần cỡ hình (chữ ghi trong hình ngắn hơn hẳn)
    const own = [...new Set(ink.map(({i}) => i))].filter((i) => D[i].filter((p) => insidePoly(p, b.pts)).length > 0.8 * D[i].length);
    const drawn = own.reduce((sum, i) => sum + D[i].slice(1).reduce((q, p, j) => q + Math.hypot(p.x - D[i][j].x, p.y - D[i][j].y), 0), 0);
    const full = cells.size >= 0.5 * n * n || (cells.size >= 0.32 * n * n && drawn > 3.4 * b.size);
    // dây nối vẽ quá tay lấn vào trong hình không phải nét tô
    if (full) ink.forEach(({i}) => boxOf(D[i]).size < 1.5 * size && D[i].filter((p) => insidePoly(p, b.pts)).length > 0.6 * D[i].length && used.add(i));
    return full;
  });
  const lines = segs.filter((s) => !used.has(s.i) && s.len > 0.25 * size && (s.tilt < 16 || s.tilt > 74));
  const near = Math.min(1.5 * tol, 0.6 * size);
  const isMate = (s: Seg) => {
    if (s.tilt > 16) return null;
    const [l, r] = s.a.x < s.b.x ? [s.a, s.b] : [s.b, s.a];
    const L1 = who.findIndex((b) => b.c.x < l.x + near && gapTo(l, b) < near && Math.abs(l.y - b.c.y) < 0.42 * size);
    const R1 = who.findIndex((b) => b.c.x > r.x - near && gapTo(r, b) < near && Math.abs(r.y - b.c.y) < 0.42 * size);
    return L1 >= 0 && R1 >= 0 && L1 !== R1 ? ([L1, R1] as const) : null;
  };
  const couples = lines.flatMap((s) => {
    const m = isMate(s);
    return m ? [{s, m}] : [];
  });
  if (!couples.length) return null;
  couples.forEach(({s}) => used.add(s.i));
  const wires = lines.filter((s) => !couples.some((c) => c.s === s));
  const parents = new Map<number, [number, number]>();
  who.forEach((b, k) => {
    const up = wires.filter((s) => s.tilt > 74 && Math.abs(topDown(s)[1].x - b.c.x) < 0.45 * size && gapTo(topDown(s)[1], b) < near && topDown(s)[0].y < b.y0);
    if (!up.length) return;
    const flood = [up[0]];
    const seen = new Set(flood);
    for (let i = 0; i < flood.length; i++) {
      const s = flood[i];
      const hit = couples.find((c) => endsOf(s).some((p) => toSeg(p, c.s) < near && p.y < b.y0) && !c.m.includes(k));
      if (hit && s.tilt > 74) {
        parents.set(k, [hit.m[0], hit.m[1]]);
        break;
      }
      // xuống con khác thì dừng, chỉ đi lên hoặc đi ngang
      wires.forEach((q) => {
        if (seen.has(q) || Math.min(q.a.y, q.b.y) > b.y0) return;
        if (endsOf(q).some((p) => toSeg(p, s) < near) || endsOf(s).some((p) => toSeg(p, q) < near) || crosses(s, q)) {
          seen.add(q);
          flood.push(q);
        }
      });
    }
    if (parents.has(k)) seen.forEach((s) => used.add(s.i));
  });
  if (!parents.size) return null;
  wires.forEach((s) => {
    if (who.some((b, k) => parents.has(k) && gapTo(topDown(s)[1], b) < near) || couples.some((c) => endsOf(s).some((p) => toSeg(p, c.s) < near))) used.add(s.i);
  });
  // thế hệ: con xếp dưới bố mẹ, vợ chồng cùng hàng
  const gen = who.map(() => 0);
  for (let k = 0; k < who.length; k++) {
    parents.forEach(([a, b], c) => (gen[c] = Math.max(gen[c], gen[a] + 1, gen[b] + 1)));
    couples.forEach(({m: [a, b]}) => (gen[a] = gen[b] = Math.max(gen[a], gen[b])));
  }
  const linked = new Set([...parents.keys(), ...couples.flatMap((c) => [...c.m])]);
  if (linked.size < who.length) return null;
  if (D.some((ps, i) => !used.has(i) && boxOf(ps).size > 1.6 * size)) return null;
  const male = who.map((b) => b.kind === 'box');
  // vợ chồng một nam một nữ: hình méo khó nói thì suy từ người kia
  for (const {m: [a, b]} of couples) {
    if (male[a] !== male[b]) continue;
    const [p, q] = [roundOf(who[a].pts).off, roundOf(who[b].pts).off];
    if (Math.abs(p - q) < 0.02) return null;
    [male[a], male[b]] = [p > q, q > p];
  }
  const rows = gen.map((g, k) => ({k, g, x: who[k].c.x})).sort((p, q) => p.g - q.g || p.x - q.x);
  const roman = ['I', 'II', 'III', 'IV', 'V'];
  const count: Record<number, number> = {};
  const name: string[] = [];
  rows.forEach(({k, g}) => (name[k] = `${roman[g] ?? g + 1}.${(count[g] = (count[g] ?? 0) + 1)}`));
  const order = rows.map((r) => r.k);
  const at = new Map(order.map((k, i) => [k, i]));
  const rowY = (g: number) => {
    const ys = who.filter((_, k) => gen[k] === g).map((b) => b.c.y);
    return ys.reduce((s, y) => s + y, 0) / ys.length;
  };
  const people = order.map((k): Person => {
    const pr = parents.get(k);
    const [dad, mom] = pr ? (male[pr[0]] ? pr : [pr[1], pr[0]]) : [];
    return {x: Math.round(who[k].c.x), y: Math.round(rowY(gen[k])), male: male[k], sick: sick[k], name: name[k], ...(pr ? {dad: at.get(dad!), mom: at.get(mom!)} : {})};
  });
  const h = size / 2;
  // con một nằm lệch chút ít so với giữa bố mẹ là do tay
  people.forEach((p) => {
    if (p.dad === undefined || people.some((q) => q !== p && q.dad === p.dad && q.mom === p.mom)) return;
    const mx = (people[p.dad].x + people[p.mom!].x) / 2;
    if (Math.abs(p.x - mx) < h) p.x = Math.round(mx);
  });
  const tidy: Pt[][] = [];
  people.forEach((p) => {
    const o = p.male ? [P(p.x - h, p.y - h), P(p.x + h, p.y - h), P(p.x + h, p.y + h), P(p.x - h, p.y + h), P(p.x - h, p.y - h)] : ringPts(P(p.x, p.y), h);
    tidy.push(o);
    if (p.sick) tidy.push(Array.from({length: 14}, (_, i) => P(p.x + (i % 2 ? 1 : -1) * h * (p.male ? 0.9 : Math.sqrt(Math.max(0.1, 1 - ((i - 6.5) / 7.2) ** 2))), p.y - h + ((i + 0.5) * size) / 14)));
  });
  const pairs = couples.map(({m}) => m.map((k) => at.get(k)!).sort((p, q) => people[p].x - people[q].x) as [number, number]);
  for (const [a, b] of pairs) {
    tidy.push([P(people[a].x + h, people[a].y), P(people[b].x - h, people[b].y)]);
    const kids = people.filter((p) => p.dad !== undefined && [p.dad, p.mom].includes(a) && [p.dad, p.mom].includes(b));
    if (!kids.length) continue;
    const mx = (people[a].x + people[b].x) / 2;
    const y1 = (people[a].y + kids[0].y) / 2;
    tidy.push([P(mx, people[a].y), P(mx, y1)], [P(Math.min(mx, ...kids.map((q) => q.x)), y1), P(Math.max(mx, ...kids.map((q) => q.x)), y1)], ...kids.map((q) => [P(q.x, y1), P(q.x, q.y - h)]));
  }
  const spots = order.map((k, i) => ({id: String(i), at: who[k].c}));
  const grips = () => order.map((k, i) => choose(people[i].name, around(who[k].pts, 4), 'who', spots));
  return {label: 'Phả hệ', sure: true, used, slots: [], tidy, grips, fig: {kind: 'pedigree', num: {}, people, pairs}};
}
