/** Ba cảnh 2D: hai vật chuyển động thẳng đều gặp nhau, thanh dẫn trên hai ray, hiện tượng quang điện. */
import {wavelengthToRgb} from '../physicsModels';
import {CALC} from '../problem/veil';
import type {Grip, P, PresetSpec, S, Shape} from './types';
import {bulb, cell, dial, house, signpost, tree, vehicle, type Mover} from './lyArt';
import {BRASS, C, STEEL, arrow, cylH, f1, f2, groundShadow, ln, poly, ring, sci, shadeHex, sig4, txt, vec} from './sceneKit';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** khung đồ thị tọa độ – thời gian dưới mặt đường */
export const MOVER_GRAPH = {x: 62, y: 232, w: 448, h: 134};
// ================================================================== hai vật chuyển động thẳng đều
export interface Movers {
  v1: number; v2: number; d: number; delay: number; same: boolean;
  /** xe 1 tới B rồi quay về: xe 2 cùng rời A (`back`) hay từ B về A (`backAB`); `both`: từ A và B, cả hai tới nơi đều quay về; `round`: chỉ một xe, v2 là tốc độ lượt về */
  turn?: 'back' | 'backAB' | 'both' | 'round';
  rest?: number;
}
/** các mốc đổi trạng thái khi có quay lại: tới B, rời B, xe 1 về tới A */
export function turnTimes(m: Movers) {
  const there = m.d / m.v1;
  const leave = there + (m.rest ?? 0);
  // shortcut: hai xe thì xe quay lại giữ nguyên tốc độ; thêm thanh "tốc độ lượt về" khi có đề cần
  return {there, leave, home: leave + m.d / (m.turn === 'round' ? m.v2 : m.v1)};
}
/** vị trí (gốc ở A, chiều dương A → B): vật 1 đi từ A lúc 0; vật 2 ở B (cách A đoạn d), xuất phát muộn `delay` */
export function moverX(m: Movers, t: number): [number, number] {
  const gone = m.v2 * Math.max(0, t - m.delay);
  if (!m.turn) return [m.v1 * t, m.d + (m.same ? 1 : -1) * gone];
  const {there, leave} = turnTimes(m);
  const a = t <= there ? m.v1 * t : Math.max(0, m.d - (m.turn === 'round' ? m.v2 : m.v1) * Math.max(0, t - leave));
  if (m.turn === 'both') {
    const u = t - m.delay;
    const at = m.d / m.v2;
    return [a, u <= at ? m.d - gone : Math.min(m.d, m.v2 * Math.max(0, u - at - (m.rest ?? 0)))];
  }
  return [a, m.turn === 'round' ? a : m.turn === 'back' ? Math.min(m.d, gone) : Math.max(0, m.d - gone)];
}
const breaks = (m: Movers): number[] => {
  if (!m.turn) return [0, m.delay];
  const {there, leave, home} = turnTimes(m);
  const at = m.delay + m.d / m.v2;
  const second = m.turn === 'round' ? [] : m.turn === 'both' ? [m.delay, at, at + (m.rest ?? 0), at + (m.rest ?? 0) + m.d / m.v2] : [m.delay, at];
  return [0, there, leave, home, ...second].sort((a, b) => a - b);
};
/** mọi lần gặp sau lúc 0 */
export function meetings(m: Movers): {t: number; x: number}[] {
  if (!m.turn) return ((q) => (q ? [q] : []))(meeting(m));
  if (m.turn === 'round') return [];
  const gap = (t: number) => { const [a, b] = moverX(m, t); return a - b; };
  const out: {t: number; x: number}[] = [];
  const ts = breaks(m);
  // giữa hai mốc liền nhau cả hai xe đi đều, khoảng cách đổi theo đường thẳng
  for (let i = 1; i < ts.length; i++) {
    const [u, w] = [gap(ts[i - 1]), gap(ts[i])];
    if (Math.abs(u) < 1e-9) continue;
    const t = Math.abs(w) < 1e-9 ? ts[i] : u * w < 0 ? ts[i - 1] + ((ts[i] - ts[i - 1]) * u) / (u - w) : null;
    if (t !== null) out.push({t, x: moverX(m, t)[0]});
  }
  return out;
}
/** lần gặp đầu tiên sau lúc 0; null = không bao giờ gặp (hoặc đi cạnh nhau suốt) */
export function meeting(m: Movers): {t: number; x: number} | null {
  if (m.turn) return meetings(m)[0] ?? null;
  const {v1, v2, d, delay, same} = m;
  let t: number | null = null;
  // vật 1 tới tận chỗ vật 2 đang còn đứng chờ
  if (d > 0 && v1 * delay >= d) t = d / v1;
  else {
    // khoảng cách vật 2 – vật 1 lúc vật 2 bắt đầu đi, và tốc độ thu hẹp nó
    const gap = d - v1 * delay;
    const close = same ? v1 - v2 : v1 + v2;
    if (gap * close > 1e-12) t = delay + gap / close;
  }
  return t === null ? null : {t, x: v1 * t};
}
export function moversOf(p: P, s: S): Movers {
  const m = s.unit === 'ms';
  const turn = s.dir === 'back' || s.dir === 'backAB' || s.dir === 'both' || s.dir === 'round' ? s.dir : undefined;
  return {v1: m ? p.u1 : p.v1, v2: m ? p.u2 : p.v2, d: m ? p.D : p.d, delay: m ? p.T0 : p.tre, same: s.dir === 'same', turn, rest: turn ? (m ? p.Tn : p.nghi) : 0};
}
const unitsOf = (s: S) => (s.unit === 'ms' ? {x: 'm', v: 'm/s', t: 's'} : {x: 'km', v: 'km/h', t: 'h'});
/** px trên một đơn vị vận tốc: nấc tỉ lệ theo vận tốc lớn nhất, cho người đi bộ cũng thấy rõ mũi tên */
const arrowK = (m: Movers) => 58 / ([5, 10, 20, 50, 100].find((q) => q >= Math.max(m.v1, m.v2)) ?? 150);
/** khung nhìn: khoảng thời gian đủ thấy lúc gặp, và đoạn đường tương ứng */
export function moverView(m: Movers) {
  const meets = meetings(m);
  const meet = meets[0] ?? null;
  let T: number;
  let lo = 0;
  let hi: number;
  if (m.turn) {
    const {home} = turnTimes(m);
    const last = meets[meets.length - 1];
    T = (m.turn === 'round' ? home * 1.08 : last ? last.t * 1.2 : Math.max(home, m.delay + m.d / m.v2) * 1.05) || 1;
    // chừa chỗ cho mũi tên vận tốc ở đầu B
    hi = Math.max(m.d * 1.13, 1);
  } else {
    T = meet ? meet.t * 1.3 : (m.delay + Math.max(m.d, m.v1) / Math.max(m.v1, m.v2)) * 1.5 || 1;
    const ends = [0, m.d, ...moverX(m, T)];
    lo = Math.min(...ends);
    hi = Math.max(...ends, lo + 1);
  }
  return {meet, meets, T, lo, hi, X: (x: number) => 50 + ((x - lo) / (hi - lo)) * 460};
}
/** chiều đi của hai mũi tên vận tốc lúc `t`; đi một mình thì mũi tên dưới là lượt về */
function moverDirs(m: Movers, t: number): [number, number] {
  const first = m.turn && m.turn !== 'round' && t > turnTimes(m).leave ? -1 : 1;
  const back = m.turn === 'both' && t > m.delay + m.d / m.v2 + (m.rest ?? 0);
  return [first, m.turn === 'back' || m.same || back ? 1 : -1];
}
const moverTime = (p: P, s: S, t: number) => (moverView(moversOf(p, s)).T * clamp(t, 0, 10)) / 10;
const ROAD = {top: 104, bot: 156};
const LANE = [121, 150];
const moverColor = [C.blue, C.orange];
/** tên hai đầu đường theo đề: chỉ bài một xe đi rồi về mới gọi bằng địa danh */
const PLACES: Record<string, [string, string]> = {ab: ['A', 'B'], school: ['nhà', 'trường'], office: ['nhà', 'cơ quan']};
const endsOf = (s: S) => (s.dir === 'round' ? PLACES[s.noi] : undefined) ?? PLACES.ab;
const TIP = [42, 172];
const KINDS: [string, string][] = [['car', 'ô tô'], ['moto', 'xe máy'], ['bike', 'xe đạp'], ['walk', 'người đi bộ']];
const kindOf = (s: S, i: number): Mover => (s[i ? 'xe2' : 'xe1'] as Mover) ?? 'car';

/** cảnh nền: trời, đồi xa, bãi cỏ, mặt đường hai làn; nhà và cây đứng ở hai đầu A, B */
function roadside(xa: number, xb: number, roof: boolean): Shape[] {
  const out: Shape[] = [
    {t: 'rect', x: 0, y: 0, w: 560, h: 104, fill: '#CFE6F7', grad: ['#A9D2F0', '#DDEFFA', '#FBF4E2'], rx: 12},
    {t: 'circle', cx: 500, cy: 24, r: 20, fill: '#FFE9A8', o: 0.5},
    {t: 'circle', cx: 500, cy: 24, r: 12, fill: '#FFD75E', o: 1},
    {t: 'path', d: 'M0 88 C60 58 110 62 160 80 C220 50 290 52 340 78 C400 56 470 58 560 82 L560 104 L0 104 Z', fill: '#B9D3B0', grad: ['#C6DDC4', '#A9CBA0']},
    {t: 'path', d: 'M0 96 C90 78 170 84 250 94 C340 80 450 82 560 96 L560 106 L0 106 Z', fill: '#8DBB78', grad: ['#A5CC8C', '#7FAF68']},
  ];
  for (const [cx, cy, k] of [[90, 26, 1], [262, 18, 0.8], [398, 34, 0.9]]) out.push({t: 'path', d: `M${cx - 24 * k} ${cy + 6 * k} C${cx - 30 * k} ${cy - 5 * k} ${cx - 12 * k} ${cy - 9 * k} ${cx - 8 * k} ${cy - 5 * k} C${cx - 2 * k} ${cy - 15 * k} ${cx + 14 * k} ${cy - 11 * k} ${cx + 13 * k} ${cy - 3 * k} C${cx + 26 * k} ${cy - 5 * k} ${cx + 27 * k} ${cy + 6 * k} ${cx + 18 * k} ${cy + 6 * k} Z`, fill: '#FFFFFF', o: 0.85});
  const free = (x: number, w: number) => Math.abs(x - xa) > w && Math.abs(x - xb) > w;
  for (const [x, h] of [[24, 30], [128, 26], [176, 34], [236, 24], [300, 32], [352, 26], [424, 34], [476, 26], [540, 32]] as const) if (free(x, 46)) out.push(...tree(x, 102, h));
  if (roof) {
    const place = (x: number, i: number) => {
      const side = x < 280 ? 1 : -1;
      const wall = i ? '#E7DDF0' : '#F6E6C9';
      const tile = i ? '#7A5BA8' : '#B4472E';
      out.push(...house(x + (side > 0 ? 14 : -44), 102, 30, 20, wall, tile), ...tree(x + side * 56, 102, 28, '#5E9A48'));
    };
    place(xa, 0);
    if (Math.abs(xb - xa) > 100) place(xb, 1);
  }
  out.push(
    {t: 'rect', x: 0, y: ROAD.top, w: 560, h: ROAD.bot - ROAD.top, fill: '#5E6268', grad: ['#777C83', '#5E6268', '#4C5056']},
    {t: 'rect', x: 0, y: ROAD.top + 2, w: 560, h: 1.8, fill: '#F4F1EA', o: 0.85}, {t: 'rect', x: 0, y: ROAD.bot - 4, w: 560, h: 1.8, fill: '#F4F1EA', o: 0.85},
  );
  for (let x = 6; x < 560; x += 34) out.push({t: 'rect', x, y: 126.5, w: 18, h: 2, fill: '#FFE08A', o: 0.95});
  out.push({t: 'rect', x: 0, y: ROAD.bot, w: 560, h: 34, fill: '#8DBB78', grad: ['#8FBD79', '#C9DDB4', '#F4F1EA']});
  return out;
}

/** cuối đường ở B: biển quay đầu trên cột và vạch chữ U sơn trên mặt đường */
function uTurn(x: number, k = 1): Shape[] {
  // k = -1: lật lại cho đầu A (xe 2 quay đầu ở đó)
  const at = (dx: number) => x + k * dx;
  const bend = `M${at(-6)} 115 C${at(30)} 114 ${at(30)} 147 ${at(-4)} 146`;
  return [
    {t: 'path', d: bend, stroke: '#F4F1EA', w: 4.5, o: 0.9},
    {t: 'poly', pts: [[at(-13), 146], [at(-2), 139], [at(-2), 153]], fill: '#F4F1EA', close: true},
    ...groundShadow(x, 104, 9, 2),
    {t: 'rect', x: x - 1.6, y: 74, w: 3.2, h: 30, fill: STEEL, grad: cylH(STEEL)},
    {t: 'circle', cx: x, cy: 67, r: 12.5, fill: '#1D5FBF', grad: ['#4D8BE0', '#14498F'], stroke: '#FFFFFF', w: 2},
    {t: 'path', d: `M${x + 5} 73 L${x + 5} 65 C${x + 5} 59 ${x - 5} 59 ${x - 5} 65 L${x - 5} 68`, stroke: '#FFFFFF', w: 2.4},
    {t: 'poly', pts: [[x - 9, 67], [x - 1, 67], [x - 5, 73]], fill: '#FFFFFF', close: true},
  ];
}

function drawMovers(p: P, t: number, s: S): Shape[] {
  const m = moversOf(p, s);
  const u = unitsOf(s);
  const {meets, T, lo, hi, X} = moverView(m);
  const now = (T * clamp(t, 0, 10)) / 10;
  const xs = moverX(m, now);
  const one = m.turn === 'round';
  const tt = m.turn ? turnTimes(m) : null;
  const dirs = moverDirs(m, now);
  const [a, b] = endsOf(s);
  const apart = m.d > 0;
  const out: Shape[] = roadside(X(0), X(m.d), true);
  out.push(...signpost(X(0), 104, a));
  if (apart) out.push(...signpost(X(m.d), 104, b, '#B4470F'));
  if (tt && apart) out.push(...uTurn(X(m.d) + Math.max(34, b.length * 4.5 + 22)));
  if (tt && m.turn === 'both') out.push(...uTurn(X(0) - 34, -1));
  // chỗ gặp nhau: chỉ cắm cờ khi hai xe đã tới, để học sinh đoán trước
  const met = meets.filter((q) => now >= q.t - 1e-9);
  for (const q of met) out.push(ln(X(q.x), 100, X(q.x), ROAD.bot + 2, {stroke: '#FFFFFF', w: 2, dash: '4 3'}));
  const returning = !!tt && now > tt.leave;
  xs.forEach((x, i) => {
    const cx = X(x);
    const v = i ? m.v2 : m.v1;
    const dir = dirs[i];
    const waiting = !!i && !one && m.delay > 0 && now < m.delay;
    const kind = kindOf(s, one && returning ? 1 : i);
    // đi một mình: lượt về chạy sang làn bên kia, quay mặt lại
    if (!one) out.push(...vehicle(kind, cx, LANE[i], dir, moverColor[i], x * (460 / (hi - lo)), kind === 'car' ? 0.92 : 0.82));
    else if (!i) out.push(...vehicle(kind, cx, LANE[returning ? 1 : 0], returning ? -1 : 1, moverColor[0], (returning ? 2 * m.d - x : x) * (460 / (hi - lo)), kind === 'car' ? 0.92 : 0.82));
    const y = TIP[i];
    const reach = i ? (m.turn === 'both' ? m.delay + m.d / m.v2 : Infinity) : tt?.there ?? Infinity;
    const resting = !!tt && now > reach && now <= reach + (m.rest ?? 0);
    // đi hết đường rồi thì đứng yên, mũi tên vận tốc mờ đi
    const stopped = !!tt && now > 0 && !resting && !waiting && moverX(m, now)[i] === moverX(m, now + 1e-3)[i];
    // đi một mình: chỉ lượt đang chạy mới nói trạng thái
    const active = !one || i === (returning ? 1 : 0);
    const state = !active ? '' : waiting ? ' · chưa đi' : resting ? ' · đang nghỉ' : stopped ? ' · đã dừng' : '';
    const name = one ? (i ? 'lượt về: v' : 'lượt đi: v') : `v${i ? '₂' : '₁'}`;
    // mũi tên mờ: vận tốc ấy lúc này không phải của xe (đang nghỉ, hoặc của lượt kia)
    const off = resting || stopped || (one && (i ? !returning : returning));
    out.push({...vec(cx, y, cx + dir * v * arrowK(m), y, moverColor[i], 3.2), ...(off && {o: 0.35})});
    out.push(txt(clamp(cx + (dir * v * arrowK(m)) / 2, state ? 100 : 74, state ? 450 : 486), i ? y + 15 : y - 8, `${name} = ${f2(v)} ${u.v}${state}`, {size: 12, fill: shadeHex(moverColor[i], -0.15), bold: true}));
  });
  for (const q of met) out.push({t: 'path', d: `M${X(q.x)} 74 L${X(q.x)} 100 M${X(q.x)} 74 L${X(q.x) + 15} 79 L${X(q.x)} 85`, stroke: '#7F1D1D', w: 1.6}, {t: 'poly', pts: [[X(q.x), 74], [X(q.x) + 16, 79.5], [X(q.x), 85]], fill: C.red, close: true});
  if (apart) {
    const [xa, xb] = [X(0), X(m.d)];
    const y = 200;
    out.push(ln(xa, y - 6, xa, y + 6, {stroke: C.ink, w: 1.2}), ln(xb, y - 6, xb, y + 6, {stroke: C.ink, w: 1.2}), ...(xb - xa > 130 ? [ln(xa, y, (xa + xb) / 2 - 52, y, {stroke: C.ink, w: 1.2}), ln((xa + xb) / 2 + 52, y, xb, y, {stroke: C.ink, w: 1.2})] : [ln(xa, y, xb, y, {stroke: C.ink, w: 1.2})]));
    const say = `${a === 'A' ? 'AB =' : `${a} – ${b}:`} ${f2(m.d)} ${u.x}`;
    // đoạn ngắn thì chữ đứng cạnh, không chèn lên nhãn vận tốc ngay phía trên
    const wide = xb - xa > 130;
    out.push(txt(wide ? (xa + xb) / 2 : xb < 420 ? xb + 10 : xa - 10, y + 4, say, {size: 12.5, bold: true, anchor: wide ? 'middle' : xb < 420 ? 'start' : 'end'}));
  } else out.push(txt(clamp(X(0), 90, 470), 204, 'cùng xuất phát từ A', {size: 12}));

  // đồ thị tọa độ – thời gian của cả hai trên cùng trục
  const {x: gx, y: gy, w: gw, h: gh} = MOVER_GRAPH;
  const TX = (v: number) => gx + (v / T) * gw;
  const XY = (x: number) => gy + gh - ((x - lo) / (hi - lo)) * gh;
  out.push({t: 'rect', x: gx - 44, y: gy - 22, w: gw + 78, h: gh + 48, rx: 10, fill: '#FFFFFF', grad: ['#FFFFFF', '#FBF9F4'], stroke: '#E0DACB', sw: 1});
  for (let i = 1; i <= 8; i++) out.push(ln(gx + (i * gw) / 8, gy, gx + (i * gw) / 8, gy + gh, {stroke: '#E9E4D8', w: 0.8, aid: true}));
  for (let i = 0; i < 5; i++) out.push(ln(gx, gy + (i * gh) / 5, gx + gw, gy + (i * gh) / 5, {stroke: '#E9E4D8', w: 0.8, aid: true}));
  out.push(arrow(gx, gy + gh, gx + gw + 14, gy + gh, C.ink, 1.4), arrow(gx, gy + gh, gx, gy - 14, C.ink, 1.4));
  out.push(txt(gx + 8, gy - 8, `x (${u.x})`, {size: 11.5, anchor: 'start'}), txt(gx + gw + 14, gy + gh + 16, `t (${u.t})`, {size: 11.5, anchor: 'end'}));
  const row = (x: number, name: string, color: string) => out.push(ln(gx, XY(x), gx + gw, XY(x), {stroke: color, dash: '2 4', w: 1, o: 0.6}), txt(gx - (name.length > 1 ? 5 : 10), XY(x) + 4, name, {size: name.length > 1 ? 10.5 : 13, bold: true, anchor: 'end', fill: color}));
  row(0, a, '#1D5FBF');
  if (apart) row(m.d, b, '#B4470F');
  const upto = (i: number, end: number) => [...breaks(m), end].sort((a, b) => a - b).filter((v) => v <= end).map((v) => [TX(v), XY(moverX(m, v)[i])] as [number, number]);
  (one ? [0] : [0, 1]).forEach((i) => out.push(poly(upto(i, T), {stroke: moverColor[i], w: 1.6, close: false, dash: '5 5', o: 0.45}), poly(upto(i, now), {stroke: moverColor[i], w: 3.2, close: false})));
  if (!one && m.delay > 0 && m.delay <= T) out.push(ln(TX(m.delay), gy, TX(m.delay), gy + gh, {stroke: C.grey, dash: '2 4', w: 1}), txt(TX(m.delay), gy + gh + 16, `t = ${f2(m.delay)} ${u.t}`, {size: 11}));
  // khoảng cách hai xe lúc này: đoạn thẳng đứng giữa hai đường
  if (!one && Math.abs(XY(xs[0]) - XY(xs[1])) > 12) out.push(ln(TX(now), XY(xs[0]), TX(now), XY(xs[1]), {stroke: C.ink, dash: '3 3', w: 1.4}));
  xs.slice(0, one ? 1 : 2).forEach((x, i) => out.push({t: 'circle', cx: TX(now), cy: XY(x), r: 6, fill: moverColor[i], grad: [shadeHex(moverColor[i], 0.5), moverColor[i]], stroke: '#FFFFFF', w: 1.6}));
  met.forEach((q, i) => {
    const mx = TX(q.t);
    const my = XY(q.x);
    out.push(ln(mx, my, mx, gy + gh, {stroke: C.red, dash: '3 3', w: 1.2}), ln(gx, my, mx, my, {stroke: C.red, dash: '3 3', w: 1.2}), ring(mx, my, 10, C.red, 2.4));
    // đi rồi quay lại thì hai số này là đáp số (kể cả khi bằng 0): luôn đặt CALC
    const c = m.turn ? CALC : '';
    const two = meets.length > 1;
    if (two) out.push(txt(mx + 13, my - 9, `${i + 1}`, {size: 12, fill: C.red, bold: true}));
    out.push(txt(two && !i ? gx + 58 : gx + gw + 30, gy - 7, `${i ? 'lần 2' : 'gặp nhau'}: t = ${c}${f2(q.t)} ${u.t}, cách ${a} ${c}${f1(Math.abs(q.x), 1)} ${u.x}`, {size: two ? 11.5 : 12.5, fill: C.red, bold: true, anchor: two && !i ? 'start' : 'end'}));
  });
  if (one && tt) {
    // hai mốc của chuyến đi: là số tính ra nên luôn đặt CALC
    for (const [at, x, say, lx, anchor] of [[tt.there, m.d, `tới ${b}`, gx + 58, 'start'], [tt.home, 0, `về tới ${a}`, gx + gw + 30, 'end']] as const) {
      if (now < at - 1e-9 || at > T) continue;
      out.push(ring(TX(at), XY(x), 9, C.red, 2), txt(lx, gy - 7, `${say}: t = ${CALC}${f2(at)} ${u.t}`, {size: 12, fill: C.red, bold: true, anchor}));
    }
  }
  return out;
}

/** quãng đường một xe đi một mình đã đi tới lúc `t` */
const walked = (m: Movers, t: number) => (t <= turnTimes(m).there ? m.v1 * t : 2 * m.d - moverX(m, t)[0]);

function tellMovers(p: P, t: number, s: S): string {
  const m = moversOf(p, s);
  const meet = meeting(m);
  const now = moverTime(p, s, t);
  const [a, b] = moverX(m, now);
  if (m.turn === 'round') {
    const {there, leave, home} = turnTimes(m);
    const [from, to] = endsOf(s);
    if (now < there) return `Đang đi từ ${from} tới ${to}. Đường trên đồ thị đi lên: càng lúc càng xa ${from}.`;
    if (now <= leave && leave > there) return `Đã tới ${to} và đang nghỉ. Đường trên đồ thị nằm ngang: thời gian vẫn trôi mà vị trí không đổi.`;
    if (now < home) return `Đã quay đầu, đi trên làn bên kia về ${from}. Đường trên đồ thị đi xuống: quãng đường vẫn tăng thêm còn độ dịch chuyển thì giảm.`;
    return `Đã về đúng chỗ xuất phát: đường trên đồ thị trở lại vạch ${from}, dù quãng đường đã đi gấp đôi đoạn từ ${from} tới ${to}.`;
  }
  if (m.turn) {
    const {there, leave} = turnTimes(m);
    const met = !!meet && now >= meet.t - 1e-9;
    if (meet && Math.abs(now - meet.t) <= moverView(m).T / 60) return 'Lúc này hai xe đang ở cùng một chỗ: đó là lúc gặp nhau, hai đường trên đồ thị cắt nhau.';
    if (m.turn === 'both') {
      const [x, y] = moverDirs(m, now);
      const count = meetings(m).filter((q) => now >= q.t - 1e-9).length;
      return `Xe thứ nhất đang ${x > 0 ? 'đi từ A sang B' : 'quay về A'}, xe thứ hai đang ${y < 0 ? 'đi từ B sang A' : 'quay về B'}. ${count > 1 ? 'Hai xe đã gặp nhau lần thứ hai.' : count ? 'Hai xe đã gặp nhau một lần.' : 'Hai xe chưa gặp nhau.'}`;
    }
    if (now < there) return `Cả hai đang đi: xe thứ nhất từ A sang B, xe thứ hai ${m.turn === 'back' ? 'cũng từ A sang B' : 'từ B về A'}${met ? ', hai xe đã gặp nhau một lần' : ''}.`;
    if (now <= leave && leave > there) return 'Xe thứ nhất đã tới B và đang nghỉ, xe kia vẫn đi tiếp.';
    return `Xe thứ nhất đã quay đầu, đang chạy từ B về A${met ? ', hai xe đã gặp nhau' : ' và chưa gặp xe kia'}.`;
  }
  const way = m.same ? 'cùng đi theo chiều từ A sang B' : 'đi ngược chiều nhau';
  if (!meet) {
    if (m.same && !m.d && !m.delay && m.v1 === m.v2) return 'Hai xe xuất phát cùng chỗ, cùng lúc, cùng tốc độ nên đi cạnh nhau suốt, không xe nào vượt xe nào.';
    return `Hai xe ${way} và không bao giờ gặp lại: ${m.same ? 'xe ở phía sau không chạy nhanh hơn xe ở phía trước nên không rút ngắn được khoảng cách' : 'chúng xuất phát từ cùng một chỗ rồi ngày càng xa nhau'}.`;
  }
  if (now < m.delay && now < meet.t) return `Xe thứ hai chưa xuất phát, còn đứng yên tại chỗ. Xe thứ nhất đang chạy một mình từ A ${b >= a ? 'về phía xe kia' : 'đi trước'}.`;
  if (Math.abs(now - meet.t) <= moverView(m).T / 60) return 'Lúc này hai xe đang ở cùng một chỗ: đó là lúc gặp nhau, hai đường trên đồ thị cắt nhau.';
  if (now < meet.t) return `Hai xe ${way}, khoảng cách giữa chúng đang thu hẹp dần vì ${m.same ? 'xe phía sau chạy nhanh hơn' : 'mỗi xe đều tiến về phía xe kia'}.`;
  return 'Hai xe đã gặp nhau rồi vượt qua nhau, từ đó khoảng cách giữa chúng tăng dần.';
}

/** vật cầm của một hệ đơn vị: mốc B (khoảng cách) và đầu mũi tên vận tốc của hai xe */
function moverGrips(unit: 'kmh' | 'ms'): Grip[] {
  const [k1, k2, kd, vmax, dmax] = unit === 'ms' ? ['u1', 'u2', 'D', 40, 2000] as const : ['v1', 'v2', 'd', 150, 600] as const;
  const when: [string, string[]] = ['unit', [unit]];
  const tip = (i: number) => (p: P, s: S, t: number): [number, number] => {
    const m = moversOf(p, s);
    const x = moverView(m).X(moverX(m, moverTime(p, s, t))[i]);
    return [x + moverDirs(m, moverTime(p, s, t))[i] * (i ? m.v2 : m.v1) * arrowK(m), TIP[i]];
  };
  return [
    {key: kd, name: 'mốc B', when, at: (p) => [60 + (p[kd] / dmax) * 440, 62], show: (p, s) => [moverView(moversOf(p, s)).X(p[kd]), 62]},
    {key: k1, name: 'vận tốc xe 1', when, at: (p) => [60 + (p[k1] / vmax) * 440, TIP[0]], show: tip(0)},
    {key: k2, name: 'vận tốc xe 2', when, at: (p) => [60 + (p[k2] / vmax) * 440, TIP[1]], show: tip(1)},
  ];
}
const [mainGrip, ...otherGrips] = [...moverGrips('kmh'), ...moverGrips('ms')];

// ================================================================== thanh dẫn trên hai ray
export interface RodState {
  /** suất điện động cảm ứng (V), cường độ (A), lực từ (N) */
  emf: number; I: number; F: number;
  /** từ trường: −1 = hướng vào mặt phẳng hình, +1 = hướng ra */
  bz: number;
  /** chiều vận tốc thanh (+1 sang phải), chiều dòng trong thanh (+1 đi lên), chiều lực từ (+1 sang phải) */
  v: number; current: number; force: number;
}
export function rodState(p: P, s: S): RodState {
  const bz = s.b === 'out' ? 1 : -1;
  const l = p.l / 100;
  if (s.mode === 'power') {
    // nguồn đặt cho dòng đi XUỐNG qua thanh; F = I·l × B
    const current = -1;
    const force = current * bz; // (±ŷ) × (Bz ẑ) = ±Bz x̂
    return {emf: 0, I: p.I, F: p.B * p.I * l, bz, v: force, current, force};
  }
  const v = 1;
  const current = -v * bz; // lực Lorentz trên hạt dương: v x̂ × Bz ẑ = −v·Bz ŷ
  const emf = p.B * l * p.v;
  const I = emf / p.R;
  return {emf, I, F: p.B * I * l, bz, v, current, force: current * bz};
}
export const RAIL = {x0: 104, y: 168, end: 516};
export const railHalf = (p: P) => 40 + p.l * 0.6;
function rodX(p: P, t: number, s: S): number {
  const r = rodState(p, s);
  if (s.mode !== 'power') return 190 + ((t * (25 + p.v * 9)) % 260);
  // thanh được đẩy nhanh dần rồi đặt lại
  const u = t % 2.5;
  return 320 + r.force * Math.min(150, (25 + r.F * 60) * u * u);
}

function drawRod(p: P, t: number, s: S): Shape[] {
  const r = rodState(p, s);
  const power = s.mode === 'power';
  const {x0, y, end} = RAIL;
  const h = railHalf(p);
  const top = y - h;
  const bot = y + h;
  const x = rodX(p, t, s);
  const pole = r.bz < 0 ? {name: 'S', c: '#2F62C4'} : {name: 'N', c: '#C9402A'};
  const out: Shape[] = [];
  // mặt bàn gỗ có vân
  out.push({t: 'rect', x: 10, y: 34, w: 540, h: 268, rx: 12, fill: '#D9B98A', grad: ['#E9D2AC', '#D9B98A', '#C49E69'], stroke: '#8A6536', sw: 1.4});
  for (let i = 0; i < 9; i++) out.push({t: 'path', d: `M14 ${54 + i * 29} C150 ${48 + i * 29 + (i % 3) * 5} 330 ${64 + i * 29 - (i % 2) * 8} 546 ${52 + i * 29}`, stroke: '#A97F48', w: 0.8, o: 0.32});
  // cực nam châm rộng nằm dưới hai ray: từ trường đều vuông góc với mặt bàn
  out.push(
    {t: 'rect', x: 146, y: y - 106, w: 366, h: 212, rx: 10, fill: '#1D1B16', o: 0.16},
    {t: 'rect', x: 142, y: y - 110, w: 366, h: 212, rx: 10, fill: pole.c, grad: [shadeHex(pole.c, 0.62), shadeHex(pole.c, 0.46), shadeHex(pole.c, 0.34)], stroke: shadeHex(pole.c, -0.3), sw: 1.6},
    {t: 'rect', x: 146, y: y - 107, w: 358, h: 5, rx: 2.5, fill: '#FFFFFF', o: 0.55},
  );
  const ink = 0.35 + Math.min(1, p.B) * 0.6;
  const pc = shadeHex(pole.c, -0.25);
  for (let gx = 172; gx <= 482; gx += 44) {
    for (let gy = y - 84; gy <= y + 84; gy += 42) {
      out.push({t: 'circle', cx: gx, cy: gy, r: 7.5, stroke: pc, w: 1.5, o: ink});
      if (r.bz < 0) out.push(ln(gx - 4.6, gy - 4.6, gx + 4.6, gy + 4.6, {stroke: pc, w: 1.5, o: ink}), ln(gx - 4.6, gy + 4.6, gx + 4.6, gy - 4.6, {stroke: pc, w: 1.5, o: ink}));
      else out.push({t: 'circle', cx: gx, cy: gy, r: 2.6, fill: pc, o: ink});
    }
  }
  out.push(txt(496, y + 97, `cực ${pole.name} ở dưới`, {size: 11.5, bold: true, fill: pc, anchor: 'end'}));
  // dây đồng nối hai ray với đèn hoặc pin
  const lx = 58;
  for (const ry of [top, bot]) {
    const mid = ry < y ? (power ? y - 40 : y - 14) : power ? y + 34 : y + 28;
    const d = `M${x0 + 4} ${ry} C${lx + 18} ${ry} ${lx} ${ry} ${lx} ${mid}`;
    const col = ry < y ? '#C8371F' : '#2B2823';
    out.push({t: 'path', d: `M${x0 + 4} ${ry + 3} C${lx + 18} ${ry + 3} ${lx + 2} ${ry + 3} ${lx + 2} ${mid + 3}`, stroke: '#1D1B16', w: 5, o: 0.14}, {t: 'path', d, stroke: shadeHex(col, -0.35), w: 5}, {t: 'path', d, stroke: col, w: 3.4}, {t: 'path', d, stroke: '#FFFFFF', w: 0.9, o: 0.5});
  }
  // tà vẹt cách điện, hai ray thép có mặt lăn sáng
  for (let gx = x0 + 16; gx <= end - 8; gx += 66) for (const ry of [top, bot]) out.push({t: 'rect', x: gx - 7, y: ry - 9, w: 14, h: 18, rx: 2, fill: '#4A4F58', grad: ['#6F7783', '#33373D'], stroke: '#1D1B16', sw: 0.6});
  for (const ry of [top, bot]) out.push(
    {t: 'rect', x: x0, y: ry + 3, w: end - x0, h: 6, rx: 3, fill: '#1D1B16', o: 0.2},
    {t: 'rect', x: x0, y: ry - 5, w: end - x0, h: 10, rx: 3, fill: STEEL, grad: ['#F7F9FA', '#C3CAD2', '#8A939E', '#5B636D'], stroke: '#454B54', sw: 0.9},
    {t: 'rect', x: x0 + 3, y: ry - 3.4, w: end - x0 - 6, h: 1.8, rx: 1, fill: '#FFFFFF', o: 0.85},
    {t: 'circle', cx: x0 + 6, cy: ry, r: 6, fill: '#C9A227', grad: ['#F6E3A1', '#C9A227', '#7A6010'], stroke: '#5A4A1E', w: 0.9, o: 1}, ln(x0 + 2.6, ry - 2, x0 + 9.4, ry + 2, {stroke: '#5A4A1E', w: 1.3}),
  );
  if (power) out.push(...cell(lx, y, 62, 28), txt(lx, y + 56 > bot - 6 ? bot + 26 : y + 56, 'pin', {size: 11.5}));
  else {
    out.push({t: 'rect', x: lx - 17, y: y + 14, w: 34, h: 15, rx: 4, fill: '#33373D', grad: ['#5B616B', '#22252A'], stroke: '#14120F', sw: 0.8}, ...bulb(lx, y + 17, Math.sqrt(r.I / 2), 0.92));
    out.push(txt(lx, 292, `R = ${f2(p.R)} Ω`, {size: 12.5, bold: true}));
  }
  // hạt mang điện chạy theo chiều dòng (quy ước) quanh mạch kín
  const w = x - x0;
  const loop = 2 * w + 2 * h;
  const at = (q: number): [number, number] => (q < w ? [x0 + q, top] : q < w + 2 * h ? [x, top + q - w] : [x - (q - w - 2 * h), bot]);
  // thanh: dòng đi xuống = chạy vòng theo chiều kim đồng hồ trên màn hình
  const turn = -r.current;
  const run = (t * (20 + Math.min(10, r.I) * 25) * turn) % loop;
  // thanh đồng thau sáng bóng gác ngang hai ray, có bóng đổ
  out.push(
    {t: 'rect', x: x - 3, y: top - 14, w: 15, h: 2 * h + 32, rx: 7, fill: '#1D1B16', o: 0.2},
    {t: 'rect', x: x - 7.5, y: top - 18, w: 15, h: 2 * h + 36, rx: 6, fill: BRASS, grad: ['#6B520E', '#F9EBB2', '#D9B53A', '#9C7A17', '#5A450B'], gdir: 'h', stroke: '#5A450B', sw: 1},
  );
  for (const cy of [top - 14, bot + 14]) out.push({t: 'rect', x: x - 8.5, y: cy - 3, w: 17, h: 6, rx: 2, fill: '#3D424A', grad: cylH('#6F7783'), gdir: 'h', stroke: '#1D1B16', sw: 0.6});
  for (let i = 0; i < 13; i++) {
    const [px, py] = at((((i * loop) / 13 + run) % loop + loop) % loop);
    out.push({t: 'circle', cx: px, cy: py, r: 5, fill: '#FFE08A', o: 0.45}, {t: 'circle', cx: px, cy: py, r: 2.9, fill: '#F59E0B', grad: ['#FFF3C4', '#F59E0B'], stroke: '#92400E', w: 0.6});
  }
  // kéo thanh: sợi dây quấn vào tời ở mép bàn
  if (!power) {
    out.push(ln(x + 8, y + 22, 530, y + 22, {stroke: '#7A5230', w: 2.2}), {t: 'circle', cx: x + 9, cy: y + 22, r: 3.6, stroke: '#3D424A', w: 1.8});
    out.push({t: 'rect', x: 521, y: y + 4, w: 20, h: 36, rx: 5, fill: '#5B616B', grad: cylH('#8E96A1'), gdir: 'h', stroke: '#2B2823', sw: 1});
    for (let i = 0; i < 4; i++) out.push(ln(523, y + 14 + i * 5, 539, y + 12 + i * 5, {stroke: '#7A5230', w: 2}));
    out.push(txt(531, y + 54, 'tời', {size: 11}));
  }
  // chiều dòng trong thanh và trên ray
  const tag = (cx: number, cy: number, name: string, c: string): Shape[] => [{t: 'circle', cx, cy, r: 10, fill: '#FFFFFF', stroke: c, w: 1.4, o: 0.95}, txt(cx, cy + 4.6, name, {size: 13, fill: c, bold: true, halo: false})];
  out.push(arrow(x, y - 6 + r.current * 26, x, y - 6 - r.current * 26, C.orange, 4), ...tag(x + 22, y - 26, 'I', C.orange));
  const mid = (x0 + x) / 2;
  out.push(arrow(mid - turn * 18, top - 17, mid + turn * 18, top - 17, C.orange, 2.6), arrow(mid + turn * 18, bot + 17, mid - turn * 18, bot + 17, C.orange, 2.6));
  // vận tốc (xanh lá) và lực từ (đỏ)
  const vl = 30 + (power ? 20 : p.v * 3);
  out.push(vec(x + r.v * 9, top - 28, x + r.v * vl, top - 28, C.green, 4), ...tag(x + r.v * (vl + 14), top - 28, 'v', C.green));
  const fl = 34 + Math.min(46, r.F * 60);
  out.push(vec(x + r.force * 9, y, x + r.force * fl, y, C.red, 4.4), ...tag(x + r.force * (fl + 13), y, 'F', C.red));
  out.push(txt(x, top - 24, 'M', {size: 13, bold: true}), txt(x, bot + 34, 'N', {size: 13, bold: true}));
  out.push(txt(280, 22, `B = ${f2(p.B)} T, hướng ${r.bz < 0 ? 'vào' : 'ra khỏi'} mặt bàn`, {size: 13, fill: pc, bold: true}));
  const dx = 118;
  out.push(ln(dx, top + 7, dx, bot - 7, {stroke: C.ink, w: 1.2}), ln(dx - 5, top + 7, dx + 5, top + 7, {stroke: C.ink}), ln(dx - 5, bot - 7, dx + 5, bot - 7, {stroke: C.ink}), txt(dx, y - 4, 'l', {size: 13, bold: true}), txt(dx, y + 12, `${f1(p.l, 1)} cm`, {size: 11.5, bold: true}));
  out.push(txt(280, 326, power ? `I = ${f2(p.I)} A  →  F = ${sig4(r.F)} N` : `v = ${f2(p.v)} m/s  →  ε = ${sig4(r.emf)} V, I = ${sig4(r.I)} A`, {size: 13, bold: true}));
  return out;
}

// ================================================================== hiện tượng quang điện
const H = 6.626e-34;
const LIGHT = 3e8;
const E = 1.602e-19;
/** hc tính theo eV·nm */
export const HC_EV_NM = ((H * LIGHT) / E) * 1e9;
export const METALS: Record<string, [string, number]> = {cs: ['cesium', 1.89], k: ['potassium', 2.26], na: ['sodium', 2.48], zn: ['zinc', 3.55], cu: ['copper', 4.14], ag: ['silver', 4.78], al: ['aluminium', 3.45]};
export interface Photo { A: number; eps: number; lam0: number; emit: boolean; Ed: number; Uh: number; vmax: number }
export function photo(p: P, s: S): Photo {
  const A = METALS[s.metal]?.[1] ?? p.A;
  const eps = HC_EV_NM / p.lam;
  const Ed = Math.max(0, eps - A);
  return {A, eps, lam0: HC_EV_NM / A, emit: eps >= A, Ed, Uh: Ed, vmax: Math.sqrt((2 * Ed * E) / 9.1e-31)};
}
/** dáng đường đặc trưng vôn – ampe (0…1): bằng 0 khi U ≤ −U_h, tăng rồi bão hòa. shortcut: dạng định tính, không phải đo thật */
export function photoCurrent(U: number, q: Photo): number {
  if (!q.emit || U <= -q.Uh) return 0;
  const SAT = 3;
  return U >= SAT ? 1 : 1 - ((SAT - U) / (SAT + q.Uh)) ** 2;
}
export const UMAX = 8;
const G = {x: 62, y: 292, w: 436, h: 104};
export const TUBE = {l: 150, r: 446, top: 62, bot: 194, cy: 128};
export const CATH = 188;
const ANOD = 408;
export const uX = (U: number) => G.x + ((clamp(U, -UMAX, UMAX) + UMAX) / (2 * UMAX)) * G.w;
const lamX = (lam: number) => 130 + ((lam - 100) / 900) * 300;

function drawPhoto(p: P, t: number, s: S): Shape[] {
  const q = photo(p, s);
  const seen = p.lam >= 380 && p.lam <= 760;
  const color = p.lam < 380 ? '#7C3AED' : p.lam > 760 ? '#7F1D1D' : wavelengthToRgb(p.lam);
  const out: Shape[] = [];
  const bright = p.P / 100;
  // thước bước sóng: vùng nhìn thấy đúng màu, hai bên là tử ngoại và hồng ngoại; con trỏ chỉ λ
  out.push({t: 'rect', x: 126, y: 10, w: 308, h: 15, rx: 5, fill: '#33373D'});
  out.push({t: 'rect', x: 130, y: 13, w: lamX(380) - 130, h: 9, fill: '#3B2A6B', grad: ['#241A45', '#4C1D95'], gdir: 'h'});
  for (let l = 380; l < 760; l += 20) out.push({t: 'rect', x: lamX(l), y: 13, w: lamX(l + 20) - lamX(l) + 0.4, h: 9, fill: wavelengthToRgb(l + 10)});
  out.push({t: 'rect', x: lamX(760), y: 13, w: 430 - lamX(760), h: 9, fill: '#4A1616', grad: ['#5B1A1A', '#2A1010'], gdir: 'h'});
  out.push(txt(lamX(240), 38, 'tử ngoại', {size: 11}), txt(lamX(570), 38, 'nhìn thấy', {size: 11}), txt(lamX(880), 38, 'hồng ngoại', {size: 11}));
  const kx = lamX(p.lam);
  out.push({t: 'path', d: `M${kx} 26 L${kx - 7} 4 C${kx - 7} 0 ${kx + 7} 0 ${kx + 7} 4 Z`, fill: '#FFFFFF', grad: ['#FFFFFF', '#D5D9DF'], stroke: C.ink, w: 1.3});
  out.push(txt(444, 22, `λ = ${f1(p.lam, 1)} nm`, {size: 13, bold: true, anchor: 'start'}));

  // chùm sáng hình nón từ đèn tới cathode
  const [lx, ly] = [76, 92];
  out.push({t: 'poly', pts: [[lx, ly - 9], [lx + 9, ly + 9], [CATH, TUBE.cy + 38], [CATH, TUBE.cy - 38]], fill: color, close: true, o: 0.1 + bright * 0.26});
  // vỏ đèn chiếu: thân trụ có gân tản nhiệt, ống kính, chân đế
  out.push(
    ...groundShadow(46, 196, 30, 5),
    {t: 'rect', x: 41, y: 92, w: 8, h: 100, fill: STEEL, grad: cylH(STEEL), gdir: 'h', stroke: '#454B54', sw: 0.8},
    {t: 'path', d: 'M18 196 C18 189 32 187 45 187 C58 187 72 189 72 196 Z', fill: '#3D424A', grad: ['#7D8591', '#33373D'], stroke: '#1D1B16', w: 0.9},
    {t: 'poly', pts: [[16, 56], [54, 50], [64, 92], [26, 104]], fill: '#4A4F58', grad: ['#8E96A1', '#4A4F58', '#26292E'], stroke: '#1D1B16', w: 1.2, close: true},
    {t: 'poly', pts: [[56, 60], [74, 72], [80, 96], [64, 96]], fill: '#33373D', grad: ['#6F7783', '#22252A'], stroke: '#14120F', w: 1.1, close: true},
    {t: 'poly', pts: [[73, 73], [79, 72], [87, 97], [80, 98]], fill: color, stroke: '#FFFFFF', w: 1.2, close: true},
  );
  for (let i = 0; i < 4; i++) out.push(ln(23 + i * 9, 61 - i * 1.4, 32 + i * 9, 97 - i * 2.8, {stroke: '#1D1B16', w: 1.4, o: 0.55}));
  // bóng chân không: vỏ thủy tinh có vệt sáng, hai đầu bịt đui kim loại
  const {l, r, top, bot, cy} = TUBE;
  for (const [ex, d] of [[l, -1], [r, 1]] as const) out.push({t: 'rect', x: d < 0 ? ex - 11 : ex - 5, y: cy - 25, w: 16, h: 50, rx: 4, fill: '#8E96A1', grad: ['#E4E8EC', '#9AA3AE', '#5B616B'], stroke: '#454B54', sw: 1});
  out.push({t: 'rect', x: l, y: top, w: r - l, h: bot - top, rx: 62, fill: '#DCEBF8', grad: ['#F5FAFE', '#D5E6F4', '#C2D8EA'], o: 0.5, stroke: '#6E8FB0', sw: 2.2});
  out.push({t: 'path', d: `M${l + 32} ${top + 15} C${l + 80} ${top + 7} ${r - 90} ${top + 7} ${r - 42} ${top + 13}`, stroke: '#FFFFFF', w: 5, o: 0.85}, {t: 'path', d: `M${l + 40} ${bot - 11} C${l + 100} ${bot - 6} ${r - 110} ${bot - 6} ${r - 60} ${bot - 10}`, stroke: '#FFFFFF', w: 2.4, o: 0.7});
  // cathode: bản kim loại cong; anode: vòng dây
  const metalTint: Record<string, string> = {cu: '#C87B45', cs: '#D9C27A'};
  const mc = metalTint[s.metal] ?? '#A9B2BD';
  out.push({t: 'path', d: `M${CATH} ${cy - 42} C${CATH - 20} ${cy - 22} ${CATH - 20} ${cy + 22} ${CATH} ${cy + 42} L${CATH + 7} ${cy + 40} C${CATH - 10} ${cy + 20} ${CATH - 10} ${cy - 20} ${CATH + 7} ${cy - 40} Z`, fill: mc, grad: [shadeHex(mc, -0.3), shadeHex(mc, 0.6), mc, shadeHex(mc, -0.25)], gdir: 'h', stroke: shadeHex(mc, -0.55), w: 1.2});
  out.push(ln(l + 4, cy, CATH - 14, cy, {stroke: '#5B616B', w: 3}), ln(ANOD + 5, cy, r - 2, cy, {stroke: '#5B616B', w: 3}));
  out.push({t: 'path', d: `M${ANOD} ${cy - 38} C${ANOD + 11} ${cy - 38} ${ANOD + 11} ${cy + 38} ${ANOD} ${cy + 38} C${ANOD - 11} ${cy + 38} ${ANOD - 11} ${cy - 38} ${ANOD} ${cy - 38} Z`, stroke: '#7A6010', w: 5}, {t: 'path', d: `M${ANOD} ${cy - 38} C${ANOD + 11} ${cy - 38} ${ANOD + 11} ${cy + 38} ${ANOD} ${cy + 38} C${ANOD - 11} ${cy + 38} ${ANOD - 11} ${cy - 38} ${ANOD} ${cy - 38} Z`, stroke: '#E5C558', w: 2.4});
  // photon: gói sóng ngắn bay dọc chùm sáng, bước sóng ngắn thì gợn dày
  const n = 3 + Math.round(bright * 4);
  const waves = clamp(1300 / p.lam, 1.6, 6);
  for (let i = 0; i < n; i++) {
    const ty = cy - 32 + (i * 64) / Math.max(1, n - 1);
    const ph = (t * 0.9 + i * 0.37) % 1;
    const [ax, ay] = [lx + 8, ly];
    const L = Math.hypot(CATH - 6 - ax, ty - ay);
    const [ux, uy] = [(CATH - 6 - ax) / L, (ty - ay) / L];
    const head = clamp(ph * (L + 30), 0, L);
    const tail = clamp(ph * (L + 30) - 30, 0, L);
    if (head - tail < 6) continue;
    const pts = Array.from({length: 33}, (_, k): [number, number] => {
      const d = tail + ((head - tail) * k) / 32;
      const o = 5 * Math.sin((k / 32) * Math.PI) * Math.sin((k / 32) * waves * 2 * Math.PI);
      return [ax + ux * d - uy * o, ay + uy * d + ux * o];
    });
    out.push(poly(pts, {stroke: '#FFFFFF', w: 4.4, close: false, o: 0.8}), poly(pts, {stroke: color, w: 2.1, close: false, dash: seen ? undefined : '4 2'}));
  }
  if (q.emit) {
    const count = 4 + Math.round(bright * 12);
    for (let i = 0; i < count; i++) {
      // electron bật ra với động năng từ một phần tới cực đại
      const K = q.Ed * (i % 3 === 0 ? 1 : 0.25 + ((i * 7) % 10) / 14);
      const speed = 0.3 + 0.3 * Math.sqrt(q.Ed);
      // hiệu điện thế hãm lớn hơn động năng: electron dừng giữa đường rồi quay về
      const back = p.U < 0 && K < -p.U;
      const reach = back ? Math.min(1, K / -p.U) : 1;
      const way = (u: number) => (back ? reach * Math.sin(Math.PI * u) : p.U > 0 ? (u * Math.sqrt(K + 0.05) + p.U * u * u) / (Math.sqrt(K + 0.05) + p.U) : u);
      const u = (t * speed + i / count) % 1;
      const ex = CATH + 8 + way(u) * (ANOD - CATH - 16);
      const old = CATH + 8 + way(Math.max(0, u - 0.05)) * (ANOD - CATH - 16);
      const ey = cy - 33 + ((i * 37) % 67);
      out.push(ln(old, ey, ex, ey, {stroke: '#5B8DEF', w: 3, o: 0.35}), {t: 'circle', cx: ex, cy: ey, r: 5, fill: C.blue, grad: ['#A9C4F7', C.blue, '#173C8C'], stroke: '#12306F', w: 0.6}, txt(ex, ey + 3.6, '−', {size: 11, fill: '#FFFFFF', halo: false, bold: true}));
    }
  } else {
    out.push({t: 'rect', x: 212, y: cy - 15, w: 172, h: 30, rx: 8, fill: '#FFFFFF', stroke: C.red, sw: 1.2, o: 0.92}, txt(298, cy + 5, 'không có electron bật ra', {size: 13, fill: C.red, bold: true}));
  }
  const name = METALS[s.metal] ? ` ${METALS[s.metal][0]}` : '';
  out.push(txt(CATH + 4, top - 7, `cathode${name}`, {size: 12, bold: true}), txt(ANOD, top - 7, 'anode', {size: 12, bold: true}));
  out.push(txt(298, bot - 16, `A = ${f2(q.A)} eV · λ₀ = ${f1(q.lam0, 1)} nm`, {size: 12.5, bold: true}));
  // mạch ngoài: dây bọc nhựa, bộ nguồn chỉnh được, microampe kế kim
  const wire = (d: string, c: string) => out.push({t: 'path', d, stroke: shadeHex(c, -0.4), w: 5}, {t: 'path', d, stroke: c, w: 3.2}, {t: 'path', d, stroke: '#FFFFFF', w: 0.8, o: 0.5});
  wire(`M${l - 10} ${cy + 10} C${l - 34} ${cy + 26} ${l - 30} 232 ${l + 32} 232`, '#2B2823');
  wire('M296 232 L336 232', '#C8371F');
  wire(`M384 232 C${r + 44} 234 ${r + 40} ${cy + 30} ${r + 10} ${cy + 10}`, '#C8371F');
  out.push(
    {t: 'rect', x: 180, y: 208, w: 118, h: 50, rx: 7, fill: '#3D6E8F', grad: ['#7FAFCB', '#3D6E8F', '#28506B'], stroke: '#17364A', sw: 1.2},
    {t: 'rect', x: 188, y: 215, w: 70, h: 24, rx: 3, fill: '#0E1F16', stroke: '#0A140E', sw: 1},
    txt(223, 232, `${f1(p.U, 2).replace('-', '−')} V`, {size: 14, bold: true, fill: '#7CF2A4', halo: false}),
    {t: 'circle', cx: 278, cy: 227, r: 11, fill: '#22252A', grad: ['#7D8591', '#22252A'], stroke: '#0F0E0C', w: 1, o: 1},
    ln(278, 227, 278 + 9 * Math.sin((p.U / UMAX) * 2.3), 227 - 9 * Math.cos((p.U / UMAX) * 2.3), {stroke: '#FFFFFF', w: 2}),
    txt(223, 252, 'nguồn U', {size: 11, fill: '#FFFFFF', halo: false}),
  );
  const i = photoCurrent(p.U, q) * bright;
  out.push(...dial(360, 232, 24, -0.9 + 1.8 * i, 'µA'));
  // núm cường độ sáng
  const ky = 186 - bright * 120;
  out.push({t: 'rect', x: 515, y: 62, w: 10, h: 128, rx: 5, fill: '#E6E2D8', grad: ['#D5CFBF', '#F4F1EA'], stroke: '#B9B1A0', sw: 0.8}, {t: 'rect', x: 515, y: ky, w: 10, h: 190 - ky, rx: 5, fill: color, o: 0.8});
  out.push({t: 'circle', cx: 520, cy: ky, r: 9.5, fill: '#FFFFFF', grad: ['#FFFFFF', '#CFC8B8'], stroke: C.ink, w: 1.4}, txt(520, 208, 'độ sáng', {size: 11.5}));
  // đường đặc trưng vôn – ampe
  const base = G.y + G.h;
  const IY = (v: number) => base - v * (G.h - 14);
  out.push({t: 'rect', x: G.x - 26, y: G.y - 22, w: G.w + 60, h: G.h + 46, rx: 10, fill: '#FFFFFF', grad: ['#FFFFFF', '#FBF9F4'], stroke: '#E0DACB', sw: 1});
  for (let v = -UMAX; v <= UMAX; v += 2) out.push(ln(uX(v), G.y, uX(v), base, {stroke: '#E9E4D8', w: 0.8, aid: true}));
  for (let k = 1; k <= 4; k++) out.push(ln(G.x, base - (k * G.h) / 4, G.x + G.w, base - (k * G.h) / 4, {stroke: '#E9E4D8', w: 0.8, aid: true}));
  const pts = Array.from({length: 201}, (_, k) => -UMAX + (k * UMAX) / 100).map((U) => [uX(U), IY(photoCurrent(U, q) * bright)] as [number, number]);
  out.push({t: 'poly', pts: [...pts, [uX(UMAX), base], [uX(-UMAX), base]], fill: color, close: true, o: 0.1});
  out.push(arrow(G.x - 6, base, G.x + G.w + 16, base, C.ink, 1.4), arrow(uX(0), base, uX(0), G.y - 14, C.ink, 1.4));
  out.push(txt(uX(0) + 9, G.y - 6, 'I', {size: 13, anchor: 'start', bold: true}), txt(G.x + G.w + 16, base + 16, 'U (V)', {size: 11.5, anchor: 'end'}), txt(uX(0), base + 16, '0', {size: 11.5}));
  out.push(poly(pts, {stroke: color, w: 3.2, close: false}));
  if (q.emit && q.Uh <= UMAX) out.push(ln(uX(-q.Uh), base - 36, uX(-q.Uh), base, {stroke: C.red, w: 1.6, dash: '3 3'}), txt(uX(-q.Uh) - (q.Uh < 1 ? 10 : 0), base + 16, '−Uₕ', {size: 12, fill: C.red, bold: true}));
  out.push(ln(uX(p.U), IY(i), uX(p.U), base, {stroke: C.red, w: 1.2, dash: '3 3'}), {t: 'circle', cx: uX(p.U), cy: IY(i), r: 6, fill: C.red, grad: ['#F7B39F', C.red], stroke: '#FFFFFF', w: 1.6});
  return out;
}

function tellPhoto(p: P, _t: number, s: S): string {
  const q = photo(p, s);
  if (!q.emit) return 'Photon đập vào cathode nhưng mỗi photon không đủ năng lượng để thắng công thoát, nên không electron nào bật ra và kim điện kế chỉ số không, dù có tăng độ sáng.';
  if (p.U <= -q.Uh) return 'Electron vẫn bật ra khỏi cathode, nhưng điện trường hãm mạnh tới mức cả những electron nhanh nhất cũng phải quay lại trước khi tới anode: dòng quang điện bằng không.';
  if (p.U < 0) return 'Electron bật ra và bay ngược lại lực điện kéo chúng về. Những electron chậm quay về cathode, chỉ những electron đủ nhanh mới tới được anode nên dòng điện yếu đi.';
  return `Photon đủ năng lượng nên electron bật khỏi cathode và bay sang anode, mạch kín có dòng quang điện. Ánh sáng càng mạnh thì càng nhiều electron mỗi giây${p.U >= 3 ? ', và dòng đã đạt mức bão hòa' : ''}.`;
}

const MEETING: [string, string[]] = ['dir', ['opposite', 'same', 'back', 'backAB', 'both']];
const TURNS: [string, string[]] = ['dir', ['back', 'backAB', 'both', 'round']];
const TWICE: [string, string[]] = ['dir', ['back', 'backAB', 'both']];
const ROUND: [string, string[]] = ['dir', ['round']];

export const LY_SCENE4_PRESETS: Record<string, PresetSpec> = {
  PHYS_TWO_MOVERS: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Hai vật chuyển động thẳng đều gặp nhau',
    question: 'Trước khi chạy: em đoán hai xe gặp nhau gần A hay gần B hơn, vì sao? Sau khi thử: đổi một vận tốc rồi đọc lại chỗ hai đường trên đồ thị cắt nhau. Một bạn nói "xe sau cứ đi là sẽ đuổi kịp xe trước" — em tìm được bộ số nào bác bỏ?',
    keywords: /hai xe (?:gap nhau|duoi nhau)|hai vat gap nhau|bai toan (?:gap nhau|duoi kip)|chuyen dong (?:nguoc chieu|cung chieu) gap nhau|do thi toa do thoi gian cua hai (?:xe|vat)/,
    examples: ['hai xe gặp nhau', 'bài toán đuổi kịp', 'chuyển động ngược chiều gặp nhau'],
    data: {
      viewBox: [560, 402],
      flat: true,
      grip: {...mainGrip, alt: otherGrips},
      choices: [
        {key: 'dir', label: 'Chiều chuyển động', value: 'opposite', options: [['opposite', 'Ngược chiều (đi lại gần nhau)'], ['same', 'Cùng chiều (đuổi theo)'], ['back', 'Cùng rời A, xe 1 tới B quay lại'], ['backAB', 'Rời A và B, xe 1 tới B quay lại'], ['both', 'Rời A và B, cả hai tới nơi đều quay lại'], ['round', 'Một xe đi tới B rồi về A']]},
        {key: 'noi', label: 'Hai đầu đường', value: 'ab', options: [['ab', 'A – B'], ['school', 'nhà – trường'], ['office', 'nhà – cơ quan']], when: ['dir', ['round']]},
        {key: 'unit', label: 'Đơn vị', value: 'kmh', options: [['kmh', 'km · km/h · h'], ['ms', 'm · m/s · s']]},
        {key: 'xe1', label: 'Xe 1 là', value: 'car', options: KINDS},
        {key: 'xe2', label: 'Xe 2 là', value: 'car', options: KINDS},
      ],
      sliders: [
        {key: 'v1', label: 'Vận tốc xe 1 (hoặc lượt đi)', unit: 'km/h', min: 1, max: 150, step: 0.5, value: 40, when: ['unit', ['kmh']]},
        {key: 'v2', label: 'Tốc độ xe 2 (hoặc lượt về)', unit: 'km/h', min: 1, max: 150, step: 0.5, value: 60, when: ['unit', ['kmh']]},
        {key: 'd', label: 'Đoạn đường AB', unit: 'km', min: 0, max: 600, step: 1, value: 120, when: ['unit', ['kmh']]},
        {key: 'tre', label: 'Xe 2 xuất phát muộn', unit: 'h', min: 0, max: 5, step: 0.25, value: 0, when: [['unit', ['kmh']], MEETING]},
        {key: 'nghi', label: 'Nghỉ ở B (khi quay lại)', unit: 'h', min: 0, max: 5, step: 0.05, value: 0, when: [['unit', ['kmh']], TURNS]},
        {key: 'u1', label: 'Vận tốc xe 1 (hoặc lượt đi)', unit: 'm/s', min: 0.5, max: 40, step: 0.5, value: 10, when: ['unit', ['ms']]},
        {key: 'u2', label: 'Tốc độ xe 2 (hoặc lượt về)', unit: 'm/s', min: 0.5, max: 40, step: 0.5, value: 15, when: ['unit', ['ms']]},
        {key: 'D', label: 'Đoạn đường AB', unit: 'm', min: 0, max: 2000, step: 10, value: 500, when: ['unit', ['ms']]},
        {key: 'T0', label: 'Xe 2 xuất phát muộn', unit: 's', min: 0, max: 120, step: 1, value: 0, when: [['unit', ['ms']], MEETING]},
        {key: 'Tn', label: 'Nghỉ ở B (khi quay lại)', unit: 's', min: 0, max: 600, step: 5, value: 0, when: [['unit', ['ms']], TURNS]},
      ],
      time: {max: 10, label: 'Tiến trình chuyển động (rút gọn)', unit: 's'},
      draw: drawMovers,
      tell: tellMovers,
      readouts: [
        {label: 'Khoảng cách hai xe lúc này', when: MEETING, value: (p, t, s) => { const [a, b] = moverX(moversOf(p, s), moverTime(p, s, t)); return `${f1(Math.abs(b - a), 1)} ${unitsOf(s).x}`; }},
        {label: 'Thời điểm gặp', when: MEETING, value: (p, _t, s) => { const m = meeting(moversOf(p, s)); return m ? `${s.dir === 'opposite' || s.dir === 'same' ? '' : CALC}${f2(m.t)} ${unitsOf(s).t}` : 'không gặp'; }},
        {label: 'Chỗ gặp cách A', when: MEETING, value: (p, _t, s) => { const m = meeting(moversOf(p, s)); return m ? `${s.dir === 'opposite' || s.dir === 'same' ? '' : CALC}${f1(Math.abs(m.x), 1)} ${unitsOf(s).x}` : 'không gặp'; }},
        {label: 'Lần gặp thứ hai', when: TWICE, value: (p, _t, s) => { const q = meetings(moversOf(p, s))[1]; return q ? `${CALC}${f2(q.t)} ${unitsOf(s).t}, cách A ${CALC}${f1(Math.abs(q.x), 1)} ${unitsOf(s).x}` : 'không có'; }},
        {label: 'Độ dịch chuyển lúc này', when: ROUND, value: (p, t, s) => `${CALC}${f1(moverX(moversOf(p, s), moverTime(p, s, t))[0], 1)} ${unitsOf(s).x}`},
        {label: 'Quãng đường đã đi', when: ROUND, value: (p, t, s) => `${CALC}${f1(walked(moversOf(p, s), moverTime(p, s, t)), 1)} ${unitsOf(s).x}`},
        {label: 'Thời gian cả đi lẫn về', when: ROUND, value: (p, _t, s) => `${CALC}${f2(turnTimes(moversOf(p, s)).home)} ${unitsOf(s).t}`},
        {label: 'Tốc độ trung bình cả chuyến', when: ROUND, value: (p, _t, s) => { const m = moversOf(p, s); return `${CALC}${f1((2 * m.d) / turnTimes(m).home || 0, 1)} ${unitsOf(s).v}`; }},
      ],
      note: 'Chuyển động thẳng đều: x = x₀ + v(t − t₀). Hai vật gặp nhau khi x₁ = x₂, tức là chỗ hai đường trên đồ thị tọa độ – thời gian cắt nhau. Ngược chiều thì khoảng cách thu hẹp nhanh bằng tổng hai tốc độ, cùng chiều thì bằng hiệu hai tốc độ. Quay đầu thì đường trên đồ thị đổi hướng, lúc nghỉ thì nằm ngang. Tốc độ trung bình bằng quãng đường chia thời gian; vận tốc trung bình bằng độ dịch chuyển chia thời gian, hai số ấy khác nhau khi vật quay lại.',
    },
  },

  PHYS_RAIL_ROD: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Thanh dẫn trượt trên hai ray trong từ trường',
    question: 'Trước khi đổi chiều từ trường: em đoán chiều dòng điện và chiều lực từ đổi thế nào? Sau khi thử: ghi chiều của v, I, F ở cả hai chiều của B. Một bạn nói "lực từ giúp thanh chạy nhanh thêm khi mình kéo nó" — nếu vậy năng lượng làm đèn sáng lấy từ đâu?',
    keywords: /thanh dan (?:truot )?(?:tren )?(?:hai )?(?:thanh )?ray|thanh (?:dan )?truot tren (?:hai )?(?:thanh )?ray|suat dien dong (?:cam ung )?trong thanh (?:dan )?(?:chuyen dong|truot)|thanh dan (?:dien )?chuyen dong trong tu truong/,
    examples: ['thanh dẫn trượt trên hai ray', 'thanh dẫn chuyển động trong từ trường', 'thanh truot tren hai thanh ray'],
    data: {
      viewBox: [560, 340],
      flat: true,
      grip: {
        key: 'v', name: 'kéo thanh', when: ['mode', ['pull']], at: (p, s, t) => [rodX(p, t, s) + 30 + p.v * 3, RAIL.y - railHalf(p) - 28],
        alt: [
          {key: 'I', name: 'núm dòng điện', when: ['mode', ['power']], at: (p) => [130 + p.I * 18, 312]},
          {key: 'l', name: 'khoảng cách ray', at: (p) => [500, RAIL.y + railHalf(p)]},
        ],
      },
      choices: [
        {key: 'mode', label: 'Chế độ', value: 'pull', options: [['pull', 'Kéo thanh (máy phát)'], ['power', 'Nối nguồn (động cơ)']]},
        {key: 'b', label: 'Chiều từ trường', value: 'in', options: [['in', 'Đi vào mặt phẳng ⊗'], ['out', 'Đi ra khỏi mặt phẳng ⊙']]},
      ],
      sliders: [
        {key: 'B', label: 'Cảm ứng từ B', unit: 'T', min: 0.05, max: 2, step: 0.05, value: 0.5},
        {key: 'l', label: 'Khoảng cách hai ray l', unit: 'cm', min: 5, max: 100, step: 1, value: 40},
        {key: 'v', label: 'Tốc độ kéo thanh v', unit: 'm/s', min: 0.5, max: 20, step: 0.5, value: 4, when: ['mode', ['pull']]},
        {key: 'R', label: 'Điện trở mạch R', unit: 'Ω', min: 0.1, max: 20, step: 0.1, value: 2, when: ['mode', ['pull']]},
        {key: 'I', label: 'Cường độ dòng điện I', unit: 'A', min: 0.1, max: 20, step: 0.1, value: 2, when: ['mode', ['power']]},
      ],
      time: {max: 5, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t, s) => {
        const out = drawRod(p, t, s);
        // núm chỉnh I đặt dưới hình khi nối nguồn
        if (s.mode === 'power') out.push({t: 'rect', x: 126, y: 308, w: 368, h: 8, rx: 4, fill: '#E6E2D8', grad: ['#D5CFBF', '#F4F1EA'], stroke: '#B9B1A0', sw: 0.8}, {t: 'rect', x: 126, y: 308, w: 4 + p.I * 18, h: 8, rx: 4, fill: C.orange, o: 0.75}, {t: 'circle', cx: 130 + p.I * 18, cy: 312, r: 9.5, fill: '#FFFFFF', grad: ['#FFFFFF', '#CFC8B8'], stroke: C.ink, w: 1.4});
        return out;
      },
      tell: (p, _t, s) => {
        const r = rodState(p, s);
        const side = (d: number) => (d > 0 ? 'sang phải' : 'sang trái');
        const way = r.current > 0 ? 'từ N lên M' : 'từ M xuống N';
        if (s.mode === 'power') return `Nguồn đẩy dòng điện chạy qua thanh ${way}. Từ trường tác dụng lực lên đoạn dây có dòng điện, đẩy thanh trượt ${side(r.force)} mỗi lúc một nhanh. Chiều lực xác định bằng quy tắc bàn tay trái.`;
        return `Thanh được kéo sang phải, cắt các đường sức từ nên trong thanh xuất hiện dòng điện chạy ${way} và đèn sáng. Lực từ tác dụng lên thanh hướng ${side(r.force)}, cản lại chuyển động đúng như định luật Lenz, nên phải kéo liên tục thì dòng điện mới duy trì.`;
      },
      readouts: [
        {label: 'Suất điện động cảm ứng ε = Blv', value: (p, _t, s) => `${sig4(rodState(p, s).emf)} V`, when: ['mode', ['pull']]},
        {label: 'Cường độ dòng điện I = ε/R', value: (p, _t, s) => `${sig4(rodState(p, s).I)} A`, when: ['mode', ['pull']]},
        {label: 'Lực từ lên thanh F = BIl', value: (p, _t, s) => `${sig4(rodState(p, s).F)} N`},
      ],
      note: 'Thanh vuông góc với hai ray, B vuông góc với mặt phẳng mạch. Kéo thanh: ε = Blv, I = ε/R, lực từ F = BIl ngược chiều chuyển động (định luật Lenz), công của lực kéo chuyển thành điện năng. Nối nguồn: lực từ F = BIl làm thanh chuyển động; chiều lực theo quy tắc bàn tay trái.',
    },
  },

  PHYS_PHOTOELECTRIC: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Hiện tượng quang điện: tế bào quang điện',
    question: 'Trước khi tăng độ sáng: em đoán electron bật ra sẽ nhanh hơn hay nhiều hơn? Sau khi thử: ghi điều em thấy khi đổi độ sáng và khi đổi bước sóng. Một bạn nói "ánh sáng đỏ đủ mạnh thì kim loại nào cũng phóng electron" — thí nghiệm nào của em bác bỏ?',
    keywords: /hien tuong quang dien|te bao quang dien|gioi han quang dien|cong thoat|hieu dien the ham|dien ap ham|phuong trinh einstein|quang dien ngoai/,
    examples: ['hiện tượng quang điện', 'tế bào quang điện', 'giới hạn quang điện và công thoát'],
    data: {
      viewBox: [560, 424],
      flat: true,
      grip: {
        key: 'lam', name: 'bước sóng', at: (p) => [lamX(p.lam), 17.5],
        alt: [
          {key: 'U', name: 'hiệu điện thế U', at: (p) => [uX(p.U), G.y + G.h]},
          {key: 'P', name: 'độ sáng', at: (p) => [520, 186 - (p.P / 100) * 120]},
        ],
      },
      choices: [{key: 'metal', label: 'Kim loại làm cathode', value: 'na', options: [...Object.entries(METALS).map(([k, [name]]) => [k, name] as [string, string]), ['other', 'Tự đặt công thoát A']]}],
      sliders: [
        {key: 'lam', label: 'Bước sóng ánh sáng λ', unit: 'nm', min: 100, max: 1000, step: 5, value: 400},
        {key: 'A', label: 'Công thoát A', unit: 'eV', min: 1.5, max: 6.5, step: 0.01, value: 2.1, when: ['metal', ['other']]},
        {key: 'U', label: 'Hiệu điện thế U giữa anode và cathode', unit: 'V', min: -8, max: 8, step: 0.1, value: 2},
        {key: 'P', label: 'Cường độ chùm sáng', unit: '%', min: 10, max: 100, step: 10, value: 60},
      ],
      time: {max: 4, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: drawPhoto,
      tell: tellPhoto,
      readouts: [
        {label: 'Năng lượng photon ε = hc/λ', value: (p, _t, s) => `${f2(photo(p, s).eps)} eV`},
        {label: 'Giới hạn quang điện λ₀ = hc/A', value: (p, _t, s) => `${f1(photo(p, s).lam0, 1)} nm`},
        {label: 'Động năng ban đầu cực đại', value: (p, _t, s) => { const q = photo(p, s); return q.emit ? `${f2(q.Ed)} eV` : 'không có electron'; }},
        {label: 'Tốc độ ban đầu cực đại', value: (p, _t, s) => { const q = photo(p, s); return q.emit ? `${sci(q.vmax)} m/s` : 'không có electron'; }},
        {label: 'Hiệu điện thế hãm Uₕ', value: (p, _t, s) => { const q = photo(p, s); return q.emit ? `${f2(q.Uh)} V` : 'không có electron'; }},
      ],
      note: 'Electron chỉ bật ra khi ε = hc/λ ≥ A, tức λ ≤ λ₀. Phương trình Einstein: hc/λ = A + W_đ cực đại, và e·Uₕ = W_đ cực đại. Độ sáng quyết định số electron mỗi giây (dòng bão hòa), không quyết định động năng. h = 6,626·10⁻³⁴ J·s, c = 3·10⁸ m/s, e = 1,602·10⁻¹⁹ C.',
    },
  },
};
