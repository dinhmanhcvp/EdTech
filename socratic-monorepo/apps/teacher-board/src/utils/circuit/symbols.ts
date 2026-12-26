/**
 * Kí hiệu linh kiện vẽ tay ngoài hộp, vòng tròn và cặp vạch: cuộn cảm (cung liền nhau hoặc vòng xoắn), máy biến áp, điốt, LED,
 * cầu chì, nhiệt điện trở, quang điện trở. Chỉ xét hình dạng nét, không gọi AI.
 */
import {angle, boxOf, densify, dist, findLoops, insidePoly, lenOf, mid, minus, orientedBox, project, toPath, type Pt} from '../drawn/ink';
import {simplify} from '../sketchSolid';

const cross = (a: Pt, b: Pt) => a.x * b.y - a.y * b.x;
const slope = (u: Pt, v: Pt) => ((a) => Math.min(a, 180 - a))(angle(u, v));
/** hai điểm xa nhau nhất của một nét */
export const farthest = (ps: Pt[]): [Pt, Pt] => {
  const far = (p: Pt) => ps.reduce((m, q) => (dist(p, q) > dist(p, m) ? q : m), p);
  const a = far(ps[0]);
  return [a, far(a)];
};

export interface Coil {
  /** nét nào, từ điểm nào tới điểm nào */
  cut: {i: number; from: number; to: number}[];
  a: Pt;
  b: Pt;
  /** bề cao của các vòng */
  h: number;
  turns: number;
  /** vòng đầu và vòng cuối của cuộn xoắn: người vẽ có thể nối dây vào bất kì chỗ nào trên đó */
  tips?: [Pt[], Pt[]];
  /** tâm cuộn xoắn: hai đầu nét có thể nằm lệch về một phía của trục */
  c?: Pt;
}

/** độ "tròn đầy" của một cung trên dây cung của nó: răng nhọn ≈ 0,5; nửa vòng tròn ≈ 0,79 */
function bulge(ps: Pt[]): {full: number; rise: number; side: number} {
  const [a, b] = [ps[0], ps[ps.length - 1]];
  const L = dist(a, b) || 1;
  const d = ps.map((p) => ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / L);
  const top = d.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0);
  let area = 0;
  for (let i = 1; i < ps.length; i++) area += cross(minus(ps[i - 1], a), minus(ps[i], a)) / 2;
  // vòng phình rộng hơn dây cung thì diện tích chia cho bề rộng thật
  const u = ps.map((p) => ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L);
  return {full: Math.abs(area) / ((Math.max(...u) - Math.min(...u)) * Math.abs(top) || 1), rise: Math.abs(top) / L, side: Math.sign(top)};
}

/**
 * Dây và vạch pin (tụ) vẽ liền một nét: dây đi tới khoảng giữa vạch rồi bút ngược lên, kéo xuống. Trả phần dây và thân vạch.
 * Góc khung thì chỗ rẽ nằm ở đầu đoạn chứ không ở giữa, nên không bị tách.
 */
export function splitPlate(ps: Pt[], span: number): [Pt[], Pt[]] | null {
  let best: {k: number; plate: Pt[]; off: number; wire: Pt[]} | null = null;
  for (let k = ps.length - 3, run = 0; k > 3 && run < 0.7 * span; k--) {
    run += dist(ps[k], ps[k + 1]);
    const tail = ps.slice(k);
    const [a, b] = farthest(tail);
    const E = dist(a, b);
    if (E < 0.05 * span || E > 0.28 * span || run < 1.25 * E || run > 2.4 * E) continue;
    const u = {x: (b.x - a.x) / E, y: (b.y - a.y) / E};
    const s = ((ps[k].x - a.x) * u.x + (ps[k].y - a.y) * u.y) / E;
    const off = Math.abs(cross(u, minus(ps[k], a)));
    let m = k;
    while (m > 0 && dist(ps[m], ps[k]) < 0.6 * E) m--;
    if (s < 0.2 || s > 0.8 || off > 0.16 * E || dist(ps[m], ps[k]) < 0.6 * E || slope(minus(ps[k], ps[m]), u) < 62) continue;
    const [i, j] = [tail.indexOf(a), tail.indexOf(b)];
    const plate = tail.slice(Math.min(i, j), Math.max(i, j) + 1);
    if (lenOf(plate) > 1.12 * E) continue;
    if (best && off >= best.off) continue;
    // phần bút trèo dọc sát vạch không phải dây: dây dừng trước đó rồi đi thẳng vào vạch
    let e = k;
    while (e > m && Math.abs(cross(u, minus(ps[e], a))) < 0.2 * E) e--;
    const t = (ps[e].x - a.x) * u.x + (ps[e].y - a.y) * u.y;
    best = {k, plate, off, wire: [...ps.slice(0, e + 1), {x: a.x + u.x * t, y: a.y + u.y * t}]};
  }
  return best && [best.wire, best.plate];
}

/** các đoạn cuộn dây trong một nét: [điểm đầu, điểm cuối, số vòng, bề cao] */
export function coilSpans(ps: Pt[], span: number, full = 0.6): {from: number; to: number; turns: number; h: number; ring?: number}[] {
  if (ps.length < 16) return [];
  const step = lenOf(ps) / (ps.length - 1);
  const out: {from: number; to: number; turns: number; h: number; ring?: number}[] = [];
  const at = [0];
  for (let i = 1; i < ps.length; i++) at.push(at[i - 1] + dist(ps[i - 1], ps[i]));

  // ---- vòng xoắn: nét tự cắt thành nhiều vòng nhỏ kế tiếp nhau
  const rings: {i: number; j: number; c: Pt; slim: boolean}[] = [];
  const near = Math.ceil((1.2 * span) / step); // vòng cao gần bằng khung dây vẫn là một vòng
  const longest = ps.reduce((m, p, i) => (i ? Math.max(m, at[i] - at[i - 1]) : m), 0);
  for (let i = 1; i < ps.length; i++) {
    let hit = -1;
    for (let j = i + 3; j < Math.min(ps.length, i + near); j++) {
      const [a, c] = [ps[i - 1], ps[j - 1]];
      // hai đoạn cách xa nhau thì không thể cắt nhau: nhảy thẳng tới chỗ sớm nhất có thể gần lại
      const far = Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y)) - 2 * longest;
      if (far > 0) {
        j += Math.max(0, Math.floor(far / longest) - 1);
        continue;
      }
      const [b, d] = [ps[i], ps[j]];
      if (cross(minus(b, a), minus(c, a)) * cross(minus(b, a), minus(d, a)) < 0 && cross(minus(d, c), minus(a, c)) * cross(minus(d, c), minus(b, c)) < 0 && at[j] - at[i] > 0.03 * span) {
        hit = j;
        break;
      }
    }
    if (hit < 0) continue;
    const lap = boxOf(ps.slice(i, hit));
    // vòng rất hẹp: nét đồ đi đồ lại, hoặc cuộn vẽ cao và thưa. Vòng hẹp chỉ tính khi đủ cao và có từ bốn vòng liền nhau
    const slim = Math.min(lap.x1 - lap.x0, lap.y1 - lap.y0) < 0.012 * span;
    if (slim && Math.max(lap.x1 - lap.x0, lap.y1 - lap.y0) < 0.05 * span) continue;
    const c = lap.c;
    // vòng mới phải tách khỏi vòng trước: cùng một vòng cắt nhiều lần chỉ tính một
    const last = rings[rings.length - 1];
    if (last && dist(last.c, c) < 0.012 * span) continue;
    rings.push({i, j: hit, c, slim});
  }
  for (let k = 0; k < rings.length; ) {
    let e = k;
    while (e + 1 < rings.length && dist(rings[e].c, rings[e + 1].c) < 0.3 * span && rings[e + 1].i - rings[e].j < span / step) e++;
    const row = rings.slice(k, e + 1);
    // nét đồ lại nhiều lần cũng cắt thành vòng hẹp, nhưng các vòng ấy chạy quanh hình hay nằm dọc theo nét; vòng của cuộn thì xếp thẳng hàng và dựng ngang trục
    const axis = minus(row[row.length - 1].c, row[0].c);
    const inLine = row.slice(1).reduce((L, q, i) => L + dist(q.c, row[i].c), 0) < 1.15 * Math.hypot(axis.x, axis.y) && row.every((q) => slope(axis, minus(...farthest(ps.slice(q.i, q.j)))) > 50);
    // vòng của cuộn nối tiếp nhau; các vòng lồng nhau quanh một chỗ quay đầu là nét vẽ xong rồi đồ ngược lại
    if (e - k >= 2 && rings[e].i > rings[k].j && (!row.some((q) => q.slim) || (e - k >= 3 && inLine))) {
      // vòng đầu và vòng cuối còn nửa vòng dẫn ra dây
      const lead = Math.round((0.3 * (rings[e].i - rings[k].i)) / (e - k));
      let [from, to] = [Math.max(0, rings[k].i - lead), Math.min(ps.length - 1, rings[e].j + lead)];
      // phần thừa ngắn hơn một vòng và không đi ra khỏi vùng của cuộn là đuôi của chính cuộn dây; đi ra ngoài là dây dẫn
      const own = boxOf(ps.slice(rings[k].i, rings[e].j + 1));
      const pad = Math.max(0.25 * Math.min(own.x1 - own.x0, own.y1 - own.y0), Math.hypot(axis.x, axis.y) / (e - k));
      const stays = (tail: Pt[]) => tail.every((p) => p.x > own.x0 - pad && p.x < own.x1 + pad && p.y > own.y0 - pad && p.y < own.y1 + pad);
      if (from < 3.5 * lead && stays(ps.slice(0, from))) from = 0;
      if (ps.length - 1 - to < 3.5 * lead && stays(ps.slice(to))) to = ps.length - 1;
      const h = boxOf(ps.slice(from, to + 1));
      const L = dist(ps[from], ps[to]);
      if (L > 0.05 * span && Math.min(h.x1 - h.x0, h.y1 - h.y0) > 0.022 * span && lenOf(ps.slice(from, to + 1)) > 1.8 * L) out.push({from, to, turns: e - k + 1, h: Math.min(h.x1 - h.x0, h.y1 - h.y0), ring: Math.round((rings[e].i - rings[k].i) / (e - k))});
    }
    k = e + 1;
  }
  if (out.length) return out;

  // ---- cung liền nhau: các chỗ gãy nhọn cùng chiều, giữa hai chỗ gãy là một cung tròn đầy
  const w = Math.max(2, Math.round((0.012 * span) / step));
  const turn = ps.map((p, i) => {
    if (i < w || i >= ps.length - w) return 0;
    const [u, v] = [minus(p, ps[i - w]), minus(ps[i + w], p)];
    return angle(u, v) * Math.sign(cross(u, v));
  });
  for (const s of [1, -1]) {
    const cusps: number[] = [];
    for (let i = w; i < ps.length - w; i++) {
      if (s * turn[i] < 62) continue;
      const lo = Math.max(0, i - 2 * w);
      if (turn.slice(lo, i + 2 * w + 1).some((v, k) => s * v > s * turn[i] || (s * v === s * turn[i] && lo + k < i))) continue;
      cusps.push(i);
    }
    for (let k = 0; k < cusps.length; ) {
      let e = k;
      const chords: number[] = [];
      /** phía các cung phình ra */
      let out1: Pt | null = null;
      while (e + 1 < cusps.length) {
        const arc = ps.slice(cusps[e], cusps[e + 1] + 1);
        const L = dist(arc[0], arc[arc.length - 1]);
        const q = bulge(arc);
        if (L < 0.014 * span || L > 0.17 * span || q.full < full || q.rise < 0.2 || q.rise > 2.2 || (chords.length && (L > 2.4 * chords[0] || L < chords[0] / 2.4))) break;
        // cung phải phình về phía ngược với chỗ gãy
        const m = arc[arc.length >> 1];
        const c = mid(arc[0], arc[arc.length - 1]);
        const next = minus(m, c);
        if (out1 && next.x * out1.x + next.y * out1.y < 0) break;
        out1 ??= next;
        chords.push(L);
        e++;
      }
      if (e - k >= 1) {
        const L = chords.reduce((a, b) => a + b, 0) / chords.length;
        const arcLen = (at[cusps[e]] - at[cusps[k]]) / chords.length;
        const axis = minus(ps[cusps[e]], ps[cusps[k]]);
        const n = Math.hypot(axis.x, axis.y) || 1;
        const off = (p: Pt) => Math.abs(cross(axis, minus(p, ps[cusps[k]]))) / n;
        /** đi thêm một cung ở mỗi đầu: tới chỗ cách chỗ gãy đúng một dây cung và về lại trục */
        const extend = (i0: number, dirn: 1 | -1) => {
          let best = {i: i0, cost: Infinity};
          for (let i = i0 + dirn; i >= 0 && i < ps.length && Math.abs(at[i] - at[i0]) < 1.5 * arcLen; i += dirn) {
            if (Math.abs(at[i] - at[i0]) < 0.6 * arcLen) continue;
            const cost = Math.abs(dist(ps[i], ps[i0]) - L) + off(ps[i]);
            if (cost < best.cost) best = {i, cost};
          }
          const arc = dirn > 0 ? ps.slice(i0, best.i + 1) : ps.slice(best.i, i0 + 1);
          return best.cost < 0.8 * L && arc.length > 3 && bulge(arc).rise > 0.2 && bulge(arc).full > 0.55 ? best.i : i0;
        };
        const [from, to] = [extend(cusps[k], -1), extend(cusps[e], 1)];
        const turns = e - k + (from !== cusps[k] ? 1 : 0) + (to !== cusps[e] ? 1 : 0);
        const h = Math.max(...ps.slice(from, to + 1).map(off));
        if (turns >= 3 && h > 0.012 * span && !out.some((q) => from < q.to && to > q.from)) out.push({from, to, turns, h});
      }
      k = e + 1;
    }
  }
  return out;
}

/** mọi cuộn dây: nằm gọn trong một nét (liền dây hay riêng), hoặc nhiều cung rời nối đuôi nhau */
export function coilsIn(D: Pt[][], span: number): Coil[] {
  const out: Coil[] = [];
  const busy = new Set<number>();
  D.forEach((ps, i) => {
    const z = coilSpans(ps, span);
    if (z.length) busy.add(i);
    for (const q of z) out.push({cut: [{i, from: q.from, to: q.to}], a: ps[q.from], b: ps[q.to], h: q.h, turns: q.turns, tips: q.ring ? [ps.slice(q.from, q.from + q.ring), ps.slice(q.to - q.ring + 1, q.to + 1)] : undefined, c: q.ring ? boxOf(ps.slice(q.from, q.to + 1)).c : undefined});
  });
  // vòng xoắn bị nhấc bút giữa chừng: hai nét nhỏ nối đuôi nhau mới đủ vòng
  const part = D.map((ps, i) => ({i, ps, size: ps.length > 8 ? boxOf(ps).size : 0})).filter((q) => q.size > 0.04 * span && q.size < 0.4 * span);
  for (const p of part)
    for (const q of part) {
      if (p.i === q.i || busy.has(p.i) || busy.has(q.i)) continue;
      // nằm cạnh nhau, không chồng lên nhau như vòng tròn và dấu ⊗ của đèn
      if (dist(boxOf(p.ps).c, boxOf(q.ps).c) < 0.4 * Math.max(p.size, q.size)) continue;
      for (const a of [p.ps, [...p.ps].reverse()])
        for (const b of [q.ps, [...q.ps].reverse()]) {
          if (busy.has(p.i) || dist(a[a.length - 1], b[0]) > 0.04 * span || (lenOf(a) < 1.5 * p.size && lenOf(b) < 1.5 * q.size)) continue;
          const both = [...a, ...b];
          // hai nửa của một cái hộp khép kín lại, không phải cuộn dây
          if (dist(both[0], both[both.length - 1]) < 0.6 * Math.max(p.size, q.size)) continue;
          // chỗ đứt nằm giữa một cung thì cung ấy khuyết đi
          const z = [0.6, 0.5].map((full) => coilSpans(both, span, full).find((k) => k.from < 3 && k.to > both.length - 4 && (full > 0.55 || k.turns > 3))).find((k) => k);
          if (!z) continue;
          busy.add(p.i).add(q.i);
          out.push({cut: [p, q].map((k) => ({i: k.i, from: 0, to: k.ps.length - 1})), a: both[0], b: both[both.length - 1], h: z.h, turns: z.turns, tips: z.ring ? [both.slice(0, z.ring), both.slice(-z.ring)] : undefined});
        }
    }
  // từng cung một nét: nối đuôi nhau thành hàng
  const arcs = D.map((ps, i) => ({i, ps})).filter(({i, ps}) => {
    if (busy.has(i) || ps.length < 5) return false;
    const L = dist(ps[0], ps[ps.length - 1]);
    const q = bulge(ps);
    return L > 0.014 * span && L < 0.17 * span && q.full > 0.6 && q.rise > 0.22 && q.rise < 1.6;
  });
  const left = new Set(arcs.map((q) => q.i));
  for (const {i} of arcs) {
    if (!left.has(i)) continue;
    left.delete(i);
    const chain = [{i, ps: D[i]}];
    const lim = Math.max(6, 0.03 * span);
    for (let grew = true; grew; ) {
      grew = false;
      for (const j of left) {
        const [head, tail] = [chain[0].ps[0], chain[chain.length - 1].ps[chain[chain.length - 1].ps.length - 1]];
        for (const q of [D[j], [...D[j]].reverse()]) {
          if (dist(q[0], tail) < lim) chain.push({i: j, ps: q});
          else if (dist(q[q.length - 1], head) < lim) chain.unshift({i: j, ps: q});
          else continue;
          left.delete(j);
          grew = true;
          break;
        }
        if (grew) break;
      }
    }
    if (chain.length < 3) continue;
    const all = chain.flatMap((q) => q.ps);
    const [a, b] = [all[0], all[all.length - 1]];
    const L = dist(a, b);
    // xếp thành hàng, các cung phình cùng một phía
    const n = (p: Pt) => cross(minus(b, a), minus(p, a)) / (L || 1);
    const side = chain.map((q) => Math.sign(n(q.ps[q.ps.length >> 1])));
    if (L < 1.6 * Math.max(...chain.map((q) => dist(q.ps[0], q.ps[q.ps.length - 1]))) || side.some((v) => v !== side[0])) continue;
    out.push({cut: chain.map((q) => ({i: q.i, from: 0, to: D[q.i].length - 1})), a, b, h: Math.max(...all.map((p) => Math.abs(n(p)))), turns: chain.length});
  }
  return out;
}

/** vạch lõi sắt vẽ song song với cuộn dây, không chạm vào đâu */
export function coreLines(D: Pt[][], coils: Coil[], taken: Set<number>, span: number): {i: number; coil: number}[] {
  const found = D.flatMap((ps, i) => {
    if (taken.has(i)) return [];
    const [p, q] = [ps[0], ps[ps.length - 1]];
    const L = dist(p, q);
    if (L < 0.9 * lenOf(ps)) return [];
    const c = mid(p, q);
    let best = -1;
    coils.forEach((k, j) => {
      const len = dist(k.a, k.b);
      const u = minus(k.b, k.a);
      const m = k.c ?? mid(k.a, k.b);
      const off = Math.abs(cross(u, minus(c, m))) / len;
      const along = Math.abs(u.x * (c.x - m.x) + u.y * (c.y - m.y)) / len;
      if (L > 0.5 * len && L < 1.7 * len && slope(u, minus(q, p)) < 15 && off < Math.max((k.c ? 1.2 : 3.2) * k.h, 0.09 * span) && off > 0.15 * k.h && along < 0.35 * len) best = best < 0 || off < Math.abs(cross(minus(coils[best].b, coils[best].a), minus(c, mid(coils[best].a, coils[best].b)))) / dist(coils[best].a, coils[best].b) ? j : best;
    });
    return best < 0 ? [] : [{i, coil: best}];
  });
  // đầu chạm nét khác (không phải vạch lõi kia, không phải chính các vòng dây) thì là dây nối
  return found.filter(({i}) => [D[i][0], D[i][D[i].length - 1]].every((e) => D.every((r, j) => taken.has(j) || found.some((k) => k.i === j) || toPath(e, r) > 0.02 * span)));
}

export interface Tri {
  strokes: number[];
  /** a: giữa đáy (anode), b: chỗ vạch (cathode) */
  a: Pt;
  b: Pt;
  pts: Pt[];
  size: number;
  led: boolean;
}

/** hai mũi tên xiên song song đứng ngoài linh kiện: tia sáng của LED, quang điện trở. Phải có đầu mũi tên, nếu không chân chữ K, chữ R cũng thành tia sáng. */
export function raysBy(D: Pt[][], taken: Set<number>, body: Pt[], u: Pt, size: number, own: Set<number>): number[] | null {
  const c = boxOf(body).c;
  const cand = D.map((ps, i) => ({i, ps}))
    .filter(({i, ps}) => !taken.has(i) && !own.has(i) && ps.length > 1)
    .flatMap(({i, ps}) => {
      const [p, q] = farthest(ps);
      const [k0, k1] = [ps.indexOf(p), ps.indexOf(q)].sort((x, y) => x - y);
      const L = dist(p, q);
      // cán thẳng; phần còn lại của nét (nếu có) là đầu mũi tên vẽ liền
      if (L < 0.4 * size || L > 1.6 * size || lenOf(ps.slice(k0, k1 + 1)) > 1.09 * L) return [];
      const [head, tail] = [lenOf(ps.slice(k1)), lenOf(ps.slice(0, k0 + 1))];
      if (head + tail > 1.6 * L) return [];
      /** đầu mang mũi tên vẽ liền trong nét */
      const own = head > 0.18 * L && tail < 0.1 * L ? ps[k1] : tail > 0.18 * L && head < 0.1 * L ? ps[k0] : null;
      return [{i, a: ps[k0], b: ps[k1], own, L, d: minus(ps[k1], ps[k0]), m: mid(p, q)}];
    })
    .filter((q) => slope(q.d, u) > 18 && slope(q.d, u) < 75 && [q.a, q.b].every((e) => !insidePoly(e, body)) && Math.min(toPath(q.a, body), toPath(q.b, body)) < 0.9 * size);
  /** các nét cánh mũi tên ở đầu e của tia */
  const barbs = (q: (typeof cand)[number], e: Pt) => D.flatMap((r, i) => {
    if (i === q.i || taken.has(i) || own.has(i) || cand.some((k) => k.i === i && k.L > 0.7 * q.L)) return [];
    const z = boxOf(r).size;
    return z > 0.12 * q.L && z < 0.75 * q.L && lenOf(r) < 1.8 * q.L && toPath(e, r) < 0.22 * q.L && !insidePoly(boxOf(r).c, body) ? [i] : [];
  });
  for (const p of cand)
    for (const q of cand) {
      if (p.i >= q.i || slope(p.d, q.d) > 26 || Math.max(p.L, q.L) > 2 * Math.min(p.L, q.L)) continue;
      const gap = Math.abs(cross(p.d, minus(q.m, p.m))) / p.L;
      const side = (m: Pt) => Math.sign(cross(u, minus(m, c)));
      if (gap < 0.1 * size || gap > 1.1 * size || side(p.m) !== side(q.m) || dist(p.m, q.m) > 1.3 * size) continue;
      // hai mũi tên cùng chỉ một chiều: cùng ở đầu gần hoặc cùng ở đầu xa linh kiện
      const ends = (r: (typeof cand)[number]) => (toPath(r.a, body) < toPath(r.b, body) ? [r.a, r.b] : [r.b, r.a]);
      const [ep, eq] = [ends(p), ends(q)];
      for (const k of [0, 1]) {
        const [hp, hq] = [barbs(p, ep[k]), barbs(q, eq[k])];
        if ((p.own === ep[k] || hp.length) && (q.own === eq[k] || hq.length) && hp.length < 3 && hq.length < 3) return [...new Set([p.i, q.i, ...hp, ...hq])];
      }
    }
  return null;
}

/** tam giác có vạch chặn ở đỉnh */
export function diodesIn(D: Pt[][], span: number, busy: Set<number>): Tri[] {
  const out: Tri[] = [];
  const free = D.map((ps, i) => (busy.has(i) ? [] : ps));
  const closed = findLoops(free, span, 0.24, 0.3);
  // tam giác nhỏ hay hở một góc, hoặc đứt làm hai nét: khép lại rồi xét (vạch chặn ở đỉnh vẫn phải có)
  const small = free.map((ps, i) => ({i, ps, size: ps.length > 2 ? boxOf(ps).size : 0})).filter((q) => q.size > 0.02 * span && q.size < 0.2 * span);
  for (const p of small) {
    if (dist(p.ps[0], p.ps[p.ps.length - 1]) < 0.5 * p.size && lenOf(p.ps) > 1.9 * p.size) closed.push({strokes: [p.i], pts: p.ps, size: p.size});
    for (const q of small) {
      if (q.i <= p.i) continue;
      for (const r of [q.ps, [...q.ps].reverse()]) {
        const pts = [...p.ps, ...r];
        const size = boxOf(pts).size;
        if (dist(p.ps[p.ps.length - 1], r[0]) < 0.35 * size && dist(r[r.length - 1], p.ps[0]) < 0.35 * size && lenOf(pts) > 1.9 * size) closed.push({strokes: [p.i, q.i], pts, size});
      }
    }
  }
  for (const L of closed.sort((a, b) => a.size - b.size)) {
    if (L.size < 0.028 * span || out.some((q) => q.strokes.some((i) => L.strokes.includes(i)))) continue;
    const pts = simplify(L.pts, 0.05 * L.size);
    let tri: Pt[] = [];
    let big = 0;
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++)
        for (let k = j + 1; k < pts.length; k++) {
          const a = Math.abs(cross(minus(pts[j], pts[i]), minus(pts[k], pts[i]))) / 2;
          if (a > big) [big, tri] = [a, [pts[i], pts[j], pts[k]]];
        }
    const area = Math.abs(L.pts.reduce((s, p, i) => s + cross(p, L.pts[(i + 1) % L.pts.length]), 0)) / 2;
    // tam giác vẽ tay góc bo tròn còn khoảng 0,7; hình chữ nhật chỉ 0,5
    if (!big || big < 0.68 * area || big > 1.35 * area) continue;
    const sides = [0, 1, 2].map((i) => dist(tri[(i + 1) % 3], tri[(i + 2) % 3]));
    if (Math.min(...sides) < 0.38 * Math.max(...sides)) continue;
    let best: {bar: number; v: Pt; base: Pt; at: Pt; d: number} | null = null;
    tri.forEach((v, i) => {
      const [p, q] = [tri[(i + 1) % 3], tri[(i + 2) % 3]];
      const base = mid(p, q);
      const ax = minus(v, base);
      const h = Math.hypot(ax.x, ax.y);
      // đỉnh của tam giác điốt nằm trên trục giữa đáy
      if (slope(ax, minus(q, p)) < 62) return;
      free.forEach((ps, j) => {
        if (ps.length < 2 || L.strokes.includes(j)) return;
        const [a, b] = farthest(ps);
        const len = dist(a, b);
        if (len < 0.35 * sides[i] || len > 1.9 * sides[i] || lenOf(ps) > 1.25 * len || slope(minus(b, a), ax) < 60) return;
        const r = project(v, a, b);
        const reach = ((r.q.x - base.x) * ax.x + (r.q.y - base.y) * ax.y) / h;
        if (r.t < 0.2 || r.t > 0.8 || reach < 0.72 * h || reach > 1.6 * h) return;
        if (!best || r.d < best.d) best = {bar: j, v, base, at: r.q, d: r.d};
      });
    });
    if (!best) continue;
    const {bar, base, at} = best as {bar: number; base: Pt; at: Pt};
    const own = new Set([...L.strokes, bar]);
    const rays = raysBy(D, busy, L.pts, minus(at, base), L.size, own);
    rays?.forEach((i) => own.add(i));
    out.push({strokes: [...own], a: base, b: at, pts: L.pts, size: L.size, led: !!rays});
  }
  return out;
}

/** nét trong / xuyên hộp cho biết hộp là linh kiện gì */
export function boxMark(ps: Pt[], box: Pt[]): 'rheostat' | 'thermistor' | 'fuse' | null {
  const b = orientedBox(box);
  const [p, q] = farthest(ps);
  const L = dist(p, q);
  const tilt = slope(minus(q, p), b.u);
  const m = mid(p, q);
  // vạch phải chạy giữa lòng hộp: cạnh dài của chính hộp (hộp vẽ hai nét) cũng dài và dọc trục như vậy
  if (tilt < 14 && L > 0.72 * b.w && L < 1.3 * b.w && lenOf(ps) < 1.2 * L && Math.abs(cross(b.u, minus(m, b.c))) < 0.27 * b.h && dist(m, b.c) < 0.2 * b.w && b.w > 1.5 * b.h && ((q) => toPath(q[q.length >> 1], box) > 0.2 * b.h)(densify(ps, L / 20))) return 'fuse';
  if (insidePoly(p, box) || insidePoly(q, box) || tilt < 16 || tilt > 84 || !ps.some((r) => insidePoly(r, box))) return null;
  // nhiệt điện trở: vạch chéo có chân nằm ngang (gãy góc tù); biến trở: mũi tên chéo
  const v = simplify(ps, Math.max(2, 0.07 * L));
  for (const w of [v, [...v].reverse()]) {
    if (w.length < 3) continue;
    const [foot, shaft] = [minus(w[1], w[0]), minus(w[2], w[1])];
    const [lf, ls] = [Math.hypot(foot.x, foot.y), Math.hypot(shaft.x, shaft.y)];
    if (slope(foot, b.u) < 24 && slope(shaft, b.u) > 24 && lf > 0.14 * ls && lf < 0.9 * ls && angle(foot, shaft) < 84) return 'thermistor';
  }
  return 'rheostat';
}

/** "~" viết giữa hai đầu nguồn: một gò, một hõm */
export function isTilde(ps: Pt[]): boolean {
  const q = densify(ps, Math.max(1.5, lenOf(ps) / 40));
  const [a, b] = [q[0], q[q.length - 1]];
  const L = dist(a, b);
  if (L < 6 || slope(minus(b, a), {x: 1, y: 0}) > 32) return false;
  const d = q.map((p) => cross(minus(b, a), minus(p, a)) / L);
  const [lo, hi] = [Math.min(...d), Math.max(...d)];
  return lo < -0.07 * L && hi > 0.07 * L && hi - lo < 0.9 * L && lenOf(q) < 1.9 * L;
}
