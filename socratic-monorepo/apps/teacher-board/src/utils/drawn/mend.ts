/** Sửa nét trước khi đọc hình: phấn trượt làm một nét đứt thành hai thì nối lại. Dãy gạch đứt, gạch chéo, chữ thì để nguyên. */
import {angle, boxOf, coilOf, densify, dist, lenOf, minus, roundOf, toPath, type Pt, type StrokeLike} from './ink';

export interface Mended {
  ink: StrokeLike[];
  /** nét thứ k sau khi nối gồm những nét gốc nào */
  from: number[][];
}
/** hướng nét đi ra khỏi đầu mút; bỏ móc nhỏ lúc chạm và nhấc phấn */
const outward = (ps: Pt[], tail: boolean, reach: number): Pt => {
  const q = tail ? [...ps].reverse() : ps;
  let s = 0;
  let [a, b] = [q[0], q[q.length - 1]];
  for (let i = 1, on = false; i < q.length; i++) {
    s += dist(q[i - 1], q[i]);
    if (!on && s > 0.18 * reach) [a, on] = [q[i], true];
    if (s > reach) {
      b = q[i];
      break;
    }
  }
  return minus(a, b);
};
/** đồ lại nét: phấn quay đầu rồi đi ngược đúng lối cũ; bỏ phần đi ngược */
function once(ps: Pt[], span: number): Pt[] {
  const L = lenOf(ps);
  if (L < 0.08 * span || ps.length < 8) return ps;
  for (let i = 2, s = dist(ps[0], ps[1]); i < ps.length - 3; i++) {
    s += dist(ps[i - 1], ps[i]);
    if (s < 0.35 * L) continue;
    const k = Math.min(ps.length - 1, i + 3);
    if (angle(minus(ps[i], ps[Math.max(0, i - 3)]), minus(ps[k], ps[i])) < 125) continue;
    const old = ps.slice(0, i + 1);
    if (L - s < 0.03 * span) continue;
    const off = ps.slice(i + 1).map((p) => toPath(p, old));
    // nét ngắn thì so theo chính nó, nếu không cánh mũi tên nhỏ cũng bị coi là đồ lại
    if (Math.max(...off) < Math.min(0.02 * span, 0.12 * s) && off.reduce((a, b) => a + b, 0) / off.length < 0.009 * span) return old;
  }
  return ps;
}
/** mũi tên vẽ một nét: đi hết thân rồi gập lại vẽ luôn hai cánh; tách thành thân và đầu để đọc như mũi tên vẽ rời */
function splitArrow(ps: Pt[], span: number): [Pt[], Pt[]] | null {
  const L = lenOf(ps);
  if (L < 0.1 * span) return null;
  for (let i = 3, s = dist(ps[0], ps[1]) + dist(ps[1], ps[2]); i < ps.length - 3; i++) {
    s += dist(ps[i - 1], ps[i]);
    const rest = L - s;
    if (rest > 0.62 * s || rest > 0.3 * span) continue;
    if (rest < 0.03 * span) return null;
    const tip = ps[i];
    const u = minus(tip, ps[0]);
    const n = Math.hypot(u.x, u.y);
    if (n < 0.93 * s) return null; // thân không thẳng
    const w = ps.slice(i + 1).map((p) => ({f: ((p.x - tip.x) * u.x + (p.y - tip.y) * u.y) / n, d: ((p.x - tip.x) * u.y - (p.y - tip.y) * u.x) / n}));
    const [lo, hi] = [Math.min(...w.map((q) => q.d)), Math.max(...w.map((q) => q.d))];
    const deep = -Math.min(...w.map((q) => q.f));
    // hai cánh nằm hai bên thân, đều ngả về phía sau ngọn
    if (lo < -0.09 * rest && hi > 0.09 * rest && Math.max(...w.map((q) => q.f)) < 0.12 * rest && deep > 0.12 * rest && deep < 0.5 * n && hi - lo < 3 * deep) return [ps.slice(0, i + 1), ps.slice(i)];
  }
  return null;
}
/** Khung cảm ứng làm nét rung li ti 1–3 đơn vị: làm mượt cho lần đọc dự phòng, đầu mút giữ nguyên. Đọc thẳng được thì không dùng vì góc nhọn bị tù đi. */
export const calm = (ink: StrokeLike[]): StrokeLike[] =>
  ink.map((s) => {
    let p = s.points;
    for (let k = 0; k < 3; k++) p = p.map((q, i, a) => (i && i < a.length - 1 ? {x: (a[i - 1].x + 2 * q.x + a[i + 1].x) / 4, y: (a[i - 1].y + 2 * q.y + a[i + 1].y) / 4} : q));
    return {...s, points: p};
  });
const HOOK = 18;
/** bỏ móc nhỏ lúc đặt bút: chỗ quay gắt nhất trong đoạn đầu nét, móc ngắn hẳn so với phần còn lại */
const offHook = (ps: Pt[], sharp: boolean): Pt[] => {
  const L = lenOf(ps);
  // gạch chéo của gương, trần chỉ dài chừng 16 px: móc dài tới bốn phần mười nét vẫn là móc
  const reach = Math.min(HOOK, 0.4 * L);
  let [cut, worst] = [0, 40];
  for (let i = 1, s = dist(ps[0], ps[1]); i < ps.length - 1 && s <= reach; i++, s += dist(ps[i - 1], ps[i])) {
    const ahead = (d: number) => {
      let j = i + 1;
      while (j < ps.length - 1 && dist(ps[i], ps[j]) < d) j++;
      return minus(ps[j], ps[i]);
    };
    const turn = angle(minus(ps[i], ps[0]), ahead(Math.max(8, s)));
    if (turn > worst && (!sharp || angle(minus(ps[i], ps[0]), ahead(4)) > 25)) [cut, worst] = [i, turn];
  }
  return cut ? ps.slice(cut) : ps;
};
/** Nét thật trên khung hay có móc nhỏ lúc đặt và nhấc bút: cắt đi, thân nét giữ nguyên. `sharp` (mạch điện): phải gãy ngay tại chỗ cắt, không thì góc của chữ V trong vôn kế cũng thành móc */
export const unhook = (ink: StrokeLike[], sharp = false): StrokeLike[] =>
  ink.map((s) => {
    if (s.points.length < 4) return s;
    const p = offHook([...offHook(s.points, sharp)].reverse(), sharp).reverse();
    return p.length === s.points.length ? s : {...s, points: p};
  });
/** khoảng cách tới đường thẳng ab */
const toLine = (p: Pt, a: Pt, b: Pt) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / (dist(a, b) || 1);
/** vòng tròn đứt thành hai, ba cung (vòng đèn, ampe kế): gom các cung cùng nằm trên một đường tròn, trước khi cung bị nối nhầm vào dây chạm nó */
function closeRings(P: Pt[][], from: number[][], span: number): void {
  const seeds = P.flatMap((ps, i) => {
    const {size} = boxOf(ps);
    if (ps.length < 8 || size < 0.02 * span || size > 0.2 * span || lenOf(ps) < 1.4 * size) return [];
    const o = roundOf(ps);
    return o.off < 0.14 && o.cover >= 150 && o.r * 2 < 1.5 * size ? [{i, ...o}] : [];
  }).sort((a, b) => b.cover - a.cover);
  for (const s of seeds) {
    if (!from[s.i].length || s.cover > 340) continue;
    let [o, pts] = [s as ReturnType<typeof roundOf>, P[s.i]];
    const own: number[] = [];
    P.forEach((q, j) => {
      if (j === s.i || !from[j].length || q.length < 2 || lenOf(q) < 0.3 * o.r || boxOf(q).size > 2.4 * o.r || q.some((p) => dist(p, o.c) > 2 * o.r)) return;
      const both = [...pts, ...q];
      const n = roundOf(both);
      if (n.off > 0.14 || n.cover < o.cover + 20 || q.some((p) => Math.abs(dist(p, n.c) - n.r) > 0.35 * n.r)) return;
      [o, pts] = [n, both];
      own.push(j);
    });
    if (!own.length || o.cover < 290) continue;
    const at = (p: Pt) => Math.atan2(p.y - o.c.y, p.x - o.c.x);
    P[s.i] = [...pts].sort((p, q) => at(p) - at(q));
    P[s.i].push(P[s.i][0]);
    from[s.i] = [...from[s.i], ...own.flatMap((j) => from[j])];
    own.forEach((j) => ([from[j], P[j]] = [[], P[j].slice(0, 1)]));
  }
}
/** `corner`: nối cả hai đầu hở gần nhau dù nét gãy góc (đường mạch máu, vòng carbon đứt ngay chỗ rẽ). `scale`: mạch điện, cỡ dùng cho các ngưỡng khi hình có nhiều bộ phận nhỏ */
export function mend(ink: StrokeLike[], corner = false, scale = Infinity): Mended {
  let P = ink.map((s) => s.points.filter((p, i, a) => !i || p.x !== a[i - 1].x || p.y !== a[i - 1].y));
  let from = ink.map((_, i) => [i]);
  const all = P.flat();
  if (P.length < 2 || P.length > 160 || !all.length) return {ink, from};
  const span = Math.min(scale, boxOf(all).size);
  // nét vẽ bằng công cụ Hình hay nét đã nắn gọn chỉ có đỉnh: rải thêm điểm để xét
  P = P.map((ps) => (ps.length > 1 ? densify(ps, Math.max(2, Math.min(scale < Infinity ? 4 : Infinity, boxOf(all).size / 220))) : ps));
  const src = P;
  const circuit = scale < Infinity;
  if (circuit) closeRings((P = [...P]), from, span);
  P = P.map((ps) => {
    if (coilOf(ps, 0.42)) return ps;
    const q = once(ps, span);
    if (!circuit) return q;
    // đồ lại ngay từ đầu nét: bút đi tới rồi mới quay lại đi tiếp
    const back = once([...q].reverse(), span);
    return back.length < q.length ? back.reverse() : q;
  });
  const redone = P.map((ps, i) => ps !== src[i]);
  const heads: {ps: Pt[]; i: number}[] = [];
  P = P.map((ps, i) => {
    const q = splitArrow(ps, span);
    if (!q) return ps;
    redone[i] = true;
    heads.push({ps: q[1], i});
    return q[0];
  });
  // nét đồ lại nằm trọn trên một nét khác thì nhập vào nét đó
  P.forEach((ps, i) => {
    if (!from[i].length || lenOf(ps) < 0.1 * span) return;
    const j = P.findIndex((q, k) => k !== i && from[k].length && lenOf(q) >= lenOf(ps) && ps.every((p) => toPath(p, q) < 0.014 * span) && ps.reduce((s, p) => s + toPath(p, q), 0) / ps.length < 0.007 * span);
    if (j < 0) return;
    // cạnh đáy của hộp đặt sát mặt đất: hai đầu đều nối vào cạnh khác, không phải nét đồ lại
    if ([ps[0], ps[ps.length - 1]].every((e) => P.some((q, k) => k !== i && k !== j && lenOf(q) > 0.3 * lenOf(ps) && [q[0], q[q.length - 1]].some((p) => dist(p, e) < 0.035 * span)))) return;
    from[j] = [...from[j], ...from[i]];
    from[i] = [];
  });
  P = P.filter((_, i) => from[i].length);
  from = from.filter((g) => g.length);
  const lim = Math.max(12, Math.min(56, 0.085 * span));
  for (let again = true; again; ) {
    again = false;
    const len = P.map(lenOf);
    const bs = P.map((ps) => boxOf(ps));
    const whole = P.map((ps, k) => len[k] > 1.7 * bs[k].size && !!coilOf(ps));
    const straight = P.map((ps, i) => dist(ps[0], ps[ps.length - 1]) > 0.93 * len[i]);
    // vòng tròn, hộp vẽ quá tay: đầu nét nằm ngay trên phần cuối của chính nét ấy
    const lapped = (ps: Pt[], k: number) => circuit && bs[k].size < 0.2 * span && len[k] > 2.3 * bs[k].size && Math.min(toPath(ps[0], ps.slice(ps.length >> 1)), toPath(ps[ps.length - 1], ps.slice(0, ps.length >> 1))) < 0.15 * bs[k].size;
    const shut = P.map((ps, k) => dist(ps[0], ps[ps.length - 1]) < 0.08 * bs[k].size || lapped(ps, k));
    /** khe cố ý: ở giữa có vạch pin, bóng đèn, chữ. Một nét cắt ngang hay gạch chéo bám bên cạnh thì không tính */
    const filled = (m: Pt, d: number, i: number, j: number, dir: Pt) => {
      const near = P.map((_, k) => k).filter((k) => k !== i && k !== j && dist(bs[k].c, m) < 0.55 * d + 0.3 * bs[k].size && toPath(m, P[k]) < d + 0.3 * bs[k].size && bs[k].size > 0.02 * span && bs[k].size < Math.min(0.35 * span, 7 * d + 0.03 * span));
      return near.some((k) => !straight[k]) || near.some((k) => {
        const t = angle(minus(P[k][0], P[k][P[k].length - 1]), dir);
        return t > 62 && t < 118 && dist(bs[k].c, m) < 0.55 * d + 0.2 * bs[k].size;
      });
    };
    /** đầu nét đang mang đầu mũi tên, hoặc có nét khác chạm vào: không phải chỗ đứt */
    const headed = (p: Pt, i: number, j: number) => heads.some((h) => dist(h.ps[0], p) < 0.03 * span) || P.filter((ps, k) => k !== i && k !== j && bs[k].size < 0.12 * span && bs[k].size > 0.012 * span && toPath(p, ps) < 0.016 * span).some((ps, k, near) => dist(ps[0], ps[ps.length - 1]) < 0.86 * lenOf(ps) || near.slice(k + 1).some((q) => (angle(minus(ps[0], ps[ps.length - 1]), minus(q[0], q[q.length - 1])) + 30) % 180 > 60));
    /** đầu một nét thứ ba cũng nằm đúng chỗ đó: góc hộp có mũi tên đi ra, không phải chỗ đứt */
    const fork = (p: Pt, i: number, j: number) => P.some((ps, k) => k !== i && k !== j && len[k] > (circuit ? 0.045 : 0.07) * span && [ps[0], ps[ps.length - 1]].some((q) => dist(p, q) < 0.03 * span));
    const dashes = (i: number, j: number) => P.filter((ps, k) => k !== i && k !== j && straight[k] && (!circuit || toLine(bs[k].c, P[i][0], P[i][P[i].length - 1]) < 0.15 * len[k]) && len[k] > 0.4 * Math.min(len[i], len[j]) && len[k] < 2 * Math.max(len[i], len[j]) && [ps[0], ps[ps.length - 1]].some((p) => Math.min(...[P[i], P[j]].flatMap((q) => [dist(p, q[0]), dist(p, q[q.length - 1])])) < lim) && angle(minus(ps[0], ps[ps.length - 1]), minus(P[i][0], P[i][P[i].length - 1])) % 155 < 25).length > 0;
    const alone = (p: Pt, i: number, j: number) => P.every((ps, k) => k === i || k === j || toPath(p, ps) > 0.045 * span);
    let best: {i: number; ti: boolean; j: number; tj: boolean; d: number} | null = null;
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const [lo, hi] = [Math.min(len[i], len[j]), Math.max(len[i], len[j])];
        // hai mẩu đều ngắn là gạch đứt hoặc chữ
        if (hi < (circuit ? 0.06 : 0.045) * span || lo < 0.025 * span || (hi < 0.11 * span && dashes(i, j))) continue;
        // nét đã tự khép kín (vòng tròn, hộp một nét) không nối thêm với nét nào
        if ([i, j].some((k) => shut[k])) continue;
        // hai lò xo trọn vẹn đặt nối tiếp nhau: để nguyên hai chiếc
        if (whole[i] && whole[j]) continue;
        for (const ti of [true, false])
          for (const tj of [false, true]) {
            const [p, q] = [P[i][ti ? P[i].length - 1 : 0], P[j][tj ? P[j].length - 1 : 0]];
            const d = dist(p, q);
            if (d > lim || d > 0.7 * lo) continue;
            const reach = 0.05 * span;
            const [u, v] = [outward(P[i], ti, Math.min(reach, 0.5 * len[i])), outward(P[j], tj, Math.min(reach, 0.5 * len[j]))];
            const turn = angle(u, {x: -v.x, y: -v.y});
            const off = d > 0.012 * span ? Math.max(angle(u, minus(q, p)), angle(v, minus(p, q))) : 0;
            // khe càng hẹp càng cho lệch hướng nhiều; nửa lò xo thì xét cả trục
            const spring = () => len[i] > 1.7 * bs[i].size && len[j] > 1.7 * bs[j].size && !!coilOf([...(ti ? P[i] : [...P[i]].reverse()), ...(tj ? [...P[j]].reverse() : P[j])]);
            const t = d / lim;
            const coil = spring();
            // nửa lò xo ưu tiên ghép với nhau trước khi ghép với dây nối
            const cost = coil ? 0.2 * d : d;
            if (best && cost >= best.d) continue;
            if ((turn > 28 - 14 * t || off > 32 - 16 * t) && !coil && !(corner && turn < 110 && alone(p, i, j) && alone(q, i, j))) continue;
            if (!coil && (headed(p, i, j) || headed(q, i, j) || fork(p, i, j) || fork(q, i, j))) continue;
            if (!coil && filled({x: (p.x + q.x) / 2, y: (p.y + q.y) / 2}, d, i, j, u)) continue;
            best = {i, ti, j, tj, d: cost};
          }
      }
    const b = best as {i: number; ti: boolean; j: number; tj: boolean} | null;
    if (b) {
      const one = b.ti ? P[b.i] : [...P[b.i]].reverse();
      const two = b.tj ? [...P[b.j]].reverse() : P[b.j];
      P = P.map((r, k) => (k === b.i ? [...one, ...two] : r)).filter((_, k) => k !== b.j);
      from = from.map((r, k) => (k === b.i ? [...r, ...from[b.j]] : r)).filter((_, k) => k !== b.j);
      again = true;
    }
  }
  return heads.reduce<Mended>((m, h) => ({ink: [...m.ink, {points: h.ps}], from: [...m.from, [h.i]]}), {ink: from.map((g, k) => (g.length > 1 || redone[g[0]] ? {points: P[k]} : ink[g[0]])), from});
}
/** xoay cả hình cho thẳng khi người viết nghiêng tay; null khi hình đã thẳng */
export function level(ink: StrokeLike[]): StrokeLike[] | null {
  const all = ink.flatMap((s) => s.points);
  if (!all.length) return null;
  const {size, c} = boxOf(all);
  const dev: {a: number; w: number}[] = [];
  for (const {points: ps} of ink) {
    const L = dist(ps[0], ps[ps.length - 1]);
    if (L < 0.12 * size || L < 0.95 * lenOf(ps)) continue;
    const a = (Math.atan2(ps[ps.length - 1].y - ps[0].y, ps[ps.length - 1].x - ps[0].x) * 180) / Math.PI;
    const r = a - 90 * Math.round(a / 90);
    if (Math.abs(r) < 11) dev.push({a: r, w: L});
  }
  dev.sort((p, q) => p.a - q.a);
  let half = dev.reduce((s, q) => s + q.w, 0) / 2;
  const mid = dev.find((q) => (half -= q.w) <= 0)?.a ?? 0;
  if (Math.abs(mid) < 1.2) return null;
  const [k, s] = [Math.cos((-mid * Math.PI) / 180), Math.sin((-mid * Math.PI) / 180)];
  return ink.map((q) => ({...q, points: q.points.map((p) => ({x: c.x + (p.x - c.x) * k - (p.y - c.y) * s, y: c.y + (p.x - c.x) * s + (p.y - c.y) * k}))}));
}
