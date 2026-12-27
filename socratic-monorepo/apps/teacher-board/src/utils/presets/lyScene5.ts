/** Nhiệt học: cân bằng nhiệt trong nhiệt lượng kế, đun nước bằng ấm điện / bếp. */
import {mixHex} from './hoaApparatus';
import {niceTicks} from './physKit';
import {C, f1, groundShadow, ln, poly, shadeHex, sig4, txt} from './sceneKit';
import type {P, PresetSpec, S, Shape} from './types';
import {CALC} from '../problem/veil';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** J → "840 J" / "12,6 kJ" */
const joule = (q: number) => (Math.abs(q) < 1000 ? `${sig4(q)} J` : `${f1(q / 1000, 2)} kJ`);

/** nhiệt dung riêng theo SGK, J/(kg·K) */
export const HEAT_C: Record<string, number> = {water: 4200, al: 880, cu: 380, fe: 460, pb: 130, glass: 840, other: 400};
const STUFF: Record<string, {name: string; noun: string; color: string}> = {
  cu: {name: 'Đồng', noun: 'miếng đồng', color: '#C8743A'},
  al: {name: 'Nhôm', noun: 'miếng nhôm', color: '#B9C2CC'},
  fe: {name: 'Sắt / thép', noun: 'miếng sắt', color: '#7C848E'},
  pb: {name: 'Chì', noun: 'miếng chì', color: '#5F6673'},
  glass: {name: 'Thủy tinh', noun: 'miếng thủy tinh', color: '#A9D3CF'},
  water: {name: 'Nước rót thêm', noun: 'cốc nước rót thêm', color: '#4F9BE0'},
  other: {name: 'Kim loại khác', noun: 'miếng kim loại', color: '#A88F55'},
};

// ------------------------------------------------------------------ cân bằng nhiệt
export function mixOf(p: P, s: S) {
  const vat = STUFF[s.vat] ? s.vat : 'cu';
  const vo = s.vo && s.vo !== 'none' ? s.vo : '';
  const c1 = p.c1;
  const c2 = vat === 'water' ? c1 : p.c2 || HEAT_C[vat];
  const C1 = p.m * c1;
  const C2 = p.m2 * c2;
  const C3 = vo ? p.mk * (p.cv || HEAT_C[vo]) : 0;
  const Teq = ((C1 + C3) * p.t1 + C2 * p.t2) / (C1 + C2 + C3);
  const Qtoa = p.t2 >= p.t1 ? C2 * (p.t2 - Teq) : (C1 + C3) * (p.t1 - Teq);
  const Qthu = p.t2 >= p.t1 ? (C1 + C3) * (Teq - p.t1) : C2 * (Teq - p.t2);
  // ngoài nước lỏng thì mô hình không xét: nói ra, không vẽ số sai
  const bad = Teq >= 100 || p.t1 >= 100 || (vat === 'water' && p.t2 > 100) ? 'boil' : Teq <= 0 || p.t1 < 0 || (vat === 'water' && p.t2 < 0) ? 'ice' : '';
  return {vat, vo, c1, c2, C1, C2, C3, Teq, Qtoa, Qthu, bad};
}
const DROP = 1.5;
const END = 12;
/** phần chênh lệch còn lại so với nhiệt độ chung: 1 → 0. Mọi vật dùng chung một hệ số nên tổng nhiệt lượng bảo toàn ở mọi lúc. */
const rest = (t: number) => {
  const tail = Math.exp(-(END - DROP) / 2);
  return t <= DROP ? 1 : Math.max(0, (Math.exp(-(Math.min(t, END) - DROP) / 2) - tail) / (1 - tail));
};
export const mixTemps = (p: P, s: S, t: number) => {
  const m = mixOf(p, s);
  const k = m.bad ? 1 : rest(t);
  return {water: m.Teq + (p.t1 - m.Teq) * k, body: m.Teq + (p.t2 - m.Teq) * k};
};

const BATH = {x: 122, w: 156, floor: 356, top: 178};
const bathLevel = (mass: number) => 52 + 106 * Math.sqrt(clamp(mass, 0, 3) / 3);
const bodyHalf = (m2: number) => 13 + 23 * Math.cbrt(clamp(m2, 0, 3) / 3);
const cupWidth = (m2: number) => 34 + 40 * Math.cbrt(clamp(m2, 0, 3) / 3);
const HOLD_Y = 96;
const bodyY = (p: P, t: number) => {
  const a = bodyHalf(p.m2);
  const u = clamp((t - 0.3) / (DROP - 0.3), 0, 1);
  return HOLD_Y + (BATH.floor - a * 0.7 - 5 - HOLD_Y) * u * u;
};
const knobY = (v: number) => 340 - clamp(v, 0, 200);
/** màu theo nhiệt độ: xanh (lạnh) → cam → đỏ (nóng) */
const tone = (T: number) => (T < 45 ? mixHex('#3F86E0', '#F2A33C', clamp(T / 45, 0, 1)) : mixHex('#F2A33C', '#D62D1F', clamp((T - 45) / 55, 0, 1)));

/** nhiệt kế thủy tinh: thang 0–100 °C nhô trên nắp, bầu nhúng trong nước */
function thermometer(x: number, bulb: number, T: number, zero: number, k: number): Shape[] {
  const top = zero - 100 * k - 12;
  const y = zero - clamp(T, -8, 104) * k;
  const out: Shape[] = [
    {t: 'rect', x: x - 5.5, y: top, w: 11, h: bulb - top, rx: 5.5, fill: '#F4FAFC', grad: ['#FFFFFF', '#E3F0F5', '#BFD6E0'], gdir: 'h', stroke: '#7D9AAC', sw: 1.1},
    {t: 'rect', x: x - 1.8, y, w: 3.6, h: bulb - y, fill: '#D9381C'},
    {t: 'circle', cx: x, cy: bulb, r: 7.5, fill: '#D9381C', grad: ['#FF8A70', '#C42A10'], stroke: '#7D9AAC', w: 1.1},
    txt(x, top - 6, '°C', {size: 10, fill: '#57534E'}),
  ];
  for (let v = 0; v <= 100; v += 10) {
    const yy = zero - v * k;
    out.push(ln(x + 5.5, yy, x + (v % 50 ? 9 : 12), yy, {stroke: '#57534E', w: 0.9}));
    if (v % 50 === 0) out.push(txt(x + 15, yy + 3.5, String(v), {size: 9, anchor: 'start', fill: '#57534E'}));
  }
  return out;
}

/** phòng thí nghiệm: tường lát gạch men sáng, mặt bàn gỗ có cạnh trước */
const room = (by: number): Shape[] => {
  const out: Shape[] = [{t: 'rect', x: 4, y: 4, w: 552, h: by - 4, rx: 14, fill: '#DCE9EE', grad: ['#CFE0E8', '#EAF2F3', '#F6F5EE']}];
  for (let y = 44; y < by - 20; y += 40) out.push(ln(8, y, 552, y, {stroke: '#FFFFFF', w: 1.6, o: 0.75}));
  for (let x = 44; x < 552; x += 48) out.push(ln(x, 8, x, by - 4, {stroke: '#FFFFFF', w: 1.6, o: 0.55}));
  out.push(
    {t: 'rect', x: 4, y: by - 8, w: 552, h: 20, rx: 4, fill: '#D9B98A', grad: ['#EFD8B0', '#D3AE78'], stroke: '#8A6536', sw: 1.2},
    {t: 'rect', x: 4, y: by + 12, w: 552, h: 24, rx: 6, fill: '#A9773F', grad: ['#B98A50', '#8C6030'], stroke: '#6E4A24', sw: 1.2},
    ln(14, by - 1, 546, by - 3, {stroke: '#A97F48', w: 0.9, o: 0.55}),
    ln(14, by + 22, 546, by + 24, {stroke: '#D9B98A', w: 0.9, o: 0.45}),
    ln(14, by + 30, 546, by + 28, {stroke: '#6E4A24', w: 0.9, o: 0.4}),
  );
  return out;
};
const STEEL_BODY = ['#5F6B78', '#F4F8FB', '#9AA6B2', '#E3E9EF', '#55606C'];
/** nước lúc nào cũng trong, xanh nhạt; nóng thể hiện bằng ánh ấm hắt từ đáy, hơi, bọt khí */
const WATER = '#9FD4F7';
const warmGlow = (x: number, w: number, bottom: number, h: number, T: number): Shape[] =>
  T > 40 && h > 0 ? [{t: 'rect', x, y: bottom - h * 0.45, w, h: h * 0.45, rx: 8, fill: '#FFC48A', grad: ['rgba(255,238,220,0)', 'rgba(255,232,208,0.75)', 'rgba(255,190,125,0.95)'], o: clamp((T - 40) / 60, 0, 1)}] : [];

/** bề mặt nước có sóng nhẹ */
const surface = (x: number, w: number, y: number, t: number, amp: number) =>
  Array.from({length: 17}, (_, i) => `${i ? 'L' : 'M'}${(x + (w * i) / 16).toFixed(1)} ${(y + amp * Math.sin(i * 1.3 + t * 4)).toFixed(1)}`).join(' ');

const CUP_H = 46;
/** cốc rót: đứng phía trên miệng bình, nghiêng quanh mép rót khi đang rót; trả về phép đặt điểm (dx, dy) tính từ mép */
function cupAt(t: number) {
  const tilted = t > 0.3 && t < DROP;
  const a = tilted ? (48 * Math.PI) / 180 : 0;
  const lip: [number, number] = [192, tilted ? 74 : 50];
  const at = (dx: number, dy: number): [number, number] => [lip[0] + dx * Math.cos(a) - dy * Math.sin(a), lip[1] + dx * Math.sin(a) + dy * Math.cos(a)];
  return {tilted, lip, at};
}
/** phần đa giác nằm dưới mặt nước ngang y */
const below = (pts: [number, number][], y: number) =>
  pts.flatMap((a, i): [number, number][] => {
    const b = pts[(i + 1) % pts.length];
    const cross: [number, number][] = a[1] >= y !== b[1] >= y ? [[a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]] : [];
    return a[1] >= y ? [a, ...cross] : cross;
  });

/** miếng vật rắn nhìn nghiêng: mặt trước, mặt trên, mặt bên */
function chunk(cx: number, cy: number, a: number, base: string, T: number): Shape[] {
  const c = mixHex(base, '#E8431C', clamp((T - 30) / 220, 0, 0.75));
  const h = a * 0.7;
  const d = a * 0.34;
  return [
    ...(T > 60 ? [{t: 'circle' as const, cx, cy, r: a * 1.55, fill: '#F97316', o: clamp((T - 60) / 500, 0, 0.28)}] : []),
    poly([[cx - a, cy - h], [cx - a + d, cy - h - d], [cx + a, cy - h - d], [cx + a - d, cy - h]], {fill: shadeHex(c, 0.35), stroke: shadeHex(c, -0.45), w: 1, close: true}),
    poly([[cx + a - d, cy - h], [cx + a, cy - h - d], [cx + a, cy + h - d], [cx + a - d, cy + h]], {fill: shadeHex(c, -0.3), stroke: shadeHex(c, -0.45), w: 1, close: true}),
    {t: 'rect', x: cx - a, y: cy - h, w: 2 * a - d, h: 2 * h, rx: 2, fill: c, grad: [shadeHex(c, 0.3), c, shadeHex(c, -0.25)], stroke: shadeHex(c, -0.45), sw: 1},
    ln(cx - a + 3, cy - h + 4, cx - a + 3, cy + h - 5, {stroke: '#FFFFFF', w: 2, o: 0.55}),
  ];
}

/** đồ thị nhiệt độ – thời gian */
function tempGraph(gx: number, gy: number, gw: number, gh: number, x1: number, lo: number, hi: number, unit: string): {back: Shape[]; X: (v: number) => number; Y: (v: number) => number} {
  const X = (v: number) => gx + (v / x1) * gw;
  const Y = (v: number) => gy + gh - ((v - lo) / (hi - lo)) * gh;
  const back: Shape[] = [{t: 'rect', x: gx - 36, y: gy - 28, w: gw + 52, h: gh + 58, rx: 10, fill: '#FFFFFF', grad: ['#FFFFFF', '#FBF9F4'], stroke: '#E0DACB', sw: 1}];
  for (const v of niceTicks(lo, hi, 5).filter((v) => v >= lo && v <= hi)) back.push(ln(gx, Y(v), gx + gw, Y(v), {stroke: '#E9E4D8', w: 0.8, aid: true}), txt(gx - 6, Y(v) + 3.5, f1(v), {tick: ['°C', v], size: 10, anchor: 'end', fill: '#78716C'}));
  for (const v of niceTicks(0, x1, 4).filter((v) => v > 0 && v <= x1)) back.push(ln(X(v), gy, X(v), gy + gh, {stroke: '#E9E4D8', w: 0.8, aid: true}), ...(unit ? [txt(X(v), gy + gh + 14, f1(v), {tick: [unit, v], size: 10, fill: '#78716C'})] : []));
  back.push(ln(gx, gy + gh, gx + gw + 8, gy + gh, {stroke: C.ink, w: 1.4, arrow: true}), ln(gx, gy + gh, gx, gy - 10, {stroke: C.ink, w: 1.4, arrow: true}));
  back.push(txt(gx + 7, gy - 12, 'nhiệt độ (°C)', {size: 11, anchor: 'start'}), txt(gx + gw + 6, gy + gh + 27, unit ? `thời gian (${unit})` : 'thời gian', {size: 11, anchor: 'end'}));
  return {back, X, Y};
}

function drawMix(p: P, t: number, s: S): Shape[] {
  const m = mixOf(p, s);
  const now = mixTemps(p, s, t);
  const look = STUFF[m.vat];
  const poured = m.vat === 'water';
  const u = clamp((t - 0.3) / (DROP - 0.3), 0, 1);
  const level = bathLevel(p.m + (poured ? p.m2 * u : 0));
  const wy = BATH.floor - level;
  const wc = WATER;
  const vo = m.vo ? STUFF[m.vo].color : '#B9C6D2';
  const out: Shape[] = [...room(384), ...groundShadow(200, 385, 122, 9)];
  // chân đế, vỏ ngoài bằng thép bóng có hai đai, lớp xốp cách nhiệt cắt dọc
  out.push({t: 'rect', x: 112, y: 376, w: 24, h: 10, rx: 3, fill: '#2F3640'}, {t: 'rect', x: 264, y: 376, w: 24, h: 10, rx: 3, fill: '#2F3640'});
  out.push({t: 'rect', x: 92, y: 164, w: 216, h: 216, rx: 18, fill: '#AEB9C4', grad: STEEL_BODY, gdir: 'h', stroke: '#3D4651', sw: 1.4});
  out.push({t: 'rect', x: 106, y: 170, w: 188, h: 198, rx: 10, fill: '#EBDDBB', grad: ['#D9C596', '#F8EFD8', '#D2BE8E'], gdir: 'h', stroke: '#8C7A52', sw: 1});
  for (let i = 0; i < 44; i++) out.push({t: 'circle', cx: i % 2 ? 109 + ((i * 3) % 7) : 291 - ((i * 5) % 7), cy: 178 + ((i * 41) % 182), r: 1.2 + (i % 3) * 0.5, fill: '#B39D6C', o: 0.75});
  for (let i = 0; i < 14; i++) out.push({t: 'circle', cx: 118 + i * 12.6, cy: 364 - (i % 2) * 2, r: 1.4, fill: '#B39D6C', o: 0.75});
  for (const y of [190, 344]) out.push({t: 'rect', x: 89, y, w: 13, h: 9, rx: 2, fill: '#E3E9EF', grad: ['#FFFFFF', '#8D99A8'], stroke: '#3D4651', sw: 0.8}, {t: 'rect', x: 298, y, w: 13, h: 9, rx: 2, fill: '#E3E9EF', grad: ['#FFFFFF', '#8D99A8'], stroke: '#3D4651', sw: 0.8});
  // bình trong bằng kim loại và nước
  out.push({t: 'rect', x: BATH.x - 4, y: BATH.top, w: BATH.w + 8, h: BATH.floor - BATH.top + 6, rx: 9, fill: '#F7FAFC', grad: ['#E4ECF2', '#FFFFFF', '#E4ECF2'], gdir: 'h', stroke: shadeHex(vo, -0.3), sw: m.vo ? 5 : 3});
  out.push({t: 'path', d: `${surface(BATH.x, BATH.w, wy, t, t > DROP && t < 4 ? 2.4 : 0.8)} L${BATH.x + BATH.w} ${BATH.floor} L${BATH.x} ${BATH.floor} Z`, fill: wc, grad: [shadeHex(wc, 0.4), wc, shadeHex(wc, -0.1)], o: 0.93});
  out.push(...warmGlow(BATH.x, BATH.w, BATH.floor, level, now.water));
  out.push({t: 'path', d: surface(BATH.x, BATH.w, wy, t, t > DROP && t < 4 ? 2.4 : 0.8), stroke: shadeHex(wc, -0.35), w: 1.8});
  out.push({t: 'path', d: `M${BATH.x + 10} ${wy + 6} Q${BATH.x + 50} ${wy + 11} ${BATH.x + 90} ${wy + 6}`, stroke: '#FFFFFF', w: 2, o: 0.7});
  if (now.water > 55) {
    for (let i = 0; i < 4; i++) {
      const rise = (t * 16 + i * 19) % 40;
      out.push({t: 'path', d: `M${146 + i * 34} ${wy - 6 - rise} q7 -8 0 -16 q-7 -8 0 -16`, stroke: '#8FA6BA', w: 2, o: 0.6 * (1 - rise / 40)});
    }
  }
  // vật thả vào
  if (poured) {
    const w = cupWidth(p.m2);
    const {tilted, lip, at} = cupAt(t);
    const quad: [number, number][] = [at(0, 0), at(0, CUP_H), at(-w, CUP_H), at(-w, 0)];
    const ys = quad.map((q) => q[1]);
    const level = tilted ? lip[1] + (Math.max(...ys) - lip[1]) * u : lip[1] + 6 + CUP_H * u;
    if (tilted) out.push({t: 'path', d: `M${lip[0]} ${lip[1] + 2} C${lip[0] + 18} ${lip[1] + 4} 214 ${lip[1] + 34} 214 ${wy}`, stroke: '#7CC0EE', w: 7, o: 0.9}, {t: 'path', d: `M${lip[0]} ${lip[1] + 1} C${lip[0] + 17} ${lip[1] + 3} 212 ${lip[1] + 34} 212 ${wy}`, stroke: '#FFFFFF', w: 1.6, o: 0.8});
    const water = u < 1 ? below(quad, level) : [];
    if (water.length > 2) out.push(poly(water, {fill: WATER, grad: ['#D3EDFC', WATER], stroke: '#5FA8D8', w: 1, o: 0.92, close: true}));
    out.push(poly([at(-w - 5, -6), at(-w, 0), at(-w, CUP_H), at(0, CUP_H), at(0, 0), at(4, -4)], {stroke: '#6E93AE', w: 2.4, close: false}));
    for (let i = 1; i < 5; i++) out.push(ln(...at(-10, i * 9), ...at(-3, i * 9), {stroke: '#6E93AE', w: 1}));
    out.push(ln(...at(-w + 5, 7), ...at(-w + 5, CUP_H - 7), {stroke: '#FFFFFF', w: 2.4, o: 0.85}), txt(76, 34, `${f1(p.m2, 3)} kg nước`, {size: 11.5, bold: true}));
  } else {
    const a = bodyHalf(p.m2);
    const cy = bodyY(p, t);
    if (t < DROP) {
      const tip = HOLD_Y - a * 0.7;
      out.push({t: 'path', d: `M${200 - a * 0.6} ${tip + 4} L196 ${tip - 24} L212 ${tip - 48} M${200 + a * 0.6} ${tip + 4} L204 ${tip - 24} L188 ${tip - 48}`, stroke: '#4B5560', w: 4.4}, {t: 'circle', cx: 200, cy: tip - 24, r: 3, fill: '#D5DEE6'});
    }
    out.push(...chunk(200, cy, a, look.color, now.body));
  }
  // hai nửa nắp mở lên lúc thả, gập xuống sau đó
  const open = 1 - clamp((t - DROP) / 0.8, 0, 1);
  const flap = (hx: number, dir: 1 | -1) => {
    const a = (open * 100 * Math.PI) / 180;
    const [ux, uy] = [dir * Math.cos(a), -Math.sin(a)];
    const [vx, vy] = [dir * Math.sin(a), Math.cos(a)];
    const at = (u: number, v: number): [number, number] => [hx + u * ux + v * vx, 158 + u * uy + v * vy];
    out.push(poly([at(0, -8), at(104, -8), at(104, 8), at(0, 8)], {fill: '#66717E', grad: ['#AAB5C1', '#3D4651'], stroke: '#232B34', w: 1.3, close: true}));
    out.push(ln(...at(5, -4.5), ...at(98, -4.5), {stroke: '#FFFFFF', w: 1.6, o: 0.55}), {t: 'circle', cx: hx, cy: 158, r: 4.5, fill: '#E3E9EF', stroke: '#232B34', w: 1.2});
  };
  if (!poured || t >= DROP + 0.8) {
    flap(96, 1);
    flap(304, -1);
  }
  // que khuấy và nhiệt kế xuyên qua nắp
  const st = t > DROP && t < END ? Math.sin(t * 5) * 9 : 0;
  const sy = BATH.floor - 18 + st;
  out.push(ln(142, 118 + st, 142, sy, {stroke: '#59636F', w: 4}), ln(141, 120 + st, 141, sy - 3, {stroke: '#E3E9EF', w: 1.4}), {t: 'path', d: `M129 ${sy} a13 4.5 0 1 0 26 0 a13 4.5 0 1 0 -26 0`, stroke: '#59636F', w: 3}, {t: 'circle', cx: 142, cy: 114 + st, r: 7, fill: '#2F3640', grad: ['#8D99A8', '#1F242B'], gdir: 'r'});
  out.push(...thermometer(258, BATH.floor - 22, now.water, 140, 0.84));
  out.push({t: 'path', d: `M${BATH.x + 6} ${BATH.top + 10} V${BATH.floor - 12}`, stroke: '#FFFFFF', w: 5, o: 0.55});
  const label = `${f1(p.m, 3)} kg nước${m.vo ? ` · bình ${STUFF[m.vo].name.toLowerCase()} ${f1(p.mk, 3)} kg` : ''}`;
  const lw = label.length * 6.6 + 22;
  out.push({t: 'rect', x: 200 - lw / 2, y: 388, w: lw, h: 20, rx: 10, fill: '#FBF9F4', stroke: '#8A6536', sw: 1}, txt(200, 402, label, {size: 12, bold: true}));
  // núm nhiệt độ đầu của vật thả
  out.push({t: 'rect', x: 30, y: 140, w: 10, h: 200, rx: 5, fill: '#E6E2D8', grad: ['#D5CFBF', '#F4F1EA'], stroke: '#B9B1A0', sw: 0.8});
  out.push({t: 'rect', x: 30, y: knobY(p.t2), w: 10, h: 340 - knobY(p.t2), rx: 5, fill: tone(p.t2), o: 0.85}, {t: 'circle', cx: 35, cy: knobY(p.t2), r: 9.5, fill: '#FFFFFF', grad: ['#FFFFFF', '#CFC8B8'], stroke: C.ink, w: 1.4});
  out.push(txt(35, 358, 't₂ đầu', {size: 11.5, bold: true}), txt(35, 132, `${f1(p.t2)} °C`, {size: 11.5, bold: true, fill: shadeHex(tone(p.t2), -0.2)}));

  // đồ thị
  const lo = Math.floor(Math.min(p.t1, p.t2, 20) / 10) * 10;
  const hi = Math.ceil(Math.max(p.t1, p.t2) / 10) * 10 + 10;
  const {back, X, Y} = tempGraph(360, 62, 172, 190, END, lo, hi, '');
  out.push(...back);
  const bodies: [string, 'water' | 'body', string][] = [['Nước trong bình', 'water', '#2459C9'], [look.name, 'body', m.vat === 'water' ? '#D9481C' : shadeHex(look.color, -0.2)]];
  if (!m.bad) {
    out.push(ln(360, Y(m.Teq), 532, Y(m.Teq), {stroke: C.green, w: 1.2, dash: '5 4'}), txt(536, 76, `cân bằng ${f1(m.Teq)} °C`, {size: 11, anchor: 'end', fill: C.green, bold: true}));
    bodies.forEach(([, k, col]) => {
      const pts = Array.from({length: 49}, (_, i) => (i * END) / 48);
      out.push(poly(pts.map((v) => [X(v), Y(mixTemps(p, s, v)[k])]), {stroke: col, w: 1.4, dash: '4 4', o: 0.4, close: false}));
      out.push(poly([...pts.filter((v) => v < t), Math.min(t, END)].map((v) => [X(v), Y(mixTemps(p, s, v)[k])]), {stroke: col, w: 3, close: false}));
      out.push({t: 'circle', cx: X(Math.min(t, END)), cy: Y(now[k]), r: 5, fill: col, stroke: '#FFFFFF', w: 1.5});
    });
  }
  bodies.forEach(([name, k, col], i) => {
    const y = 312 + i * 26;
    out.push({t: 'rect', x: 324, y: y - 15, w: 222, h: 22, rx: 11, fill: '#FBF9F4', stroke: C.light, sw: 1}, {t: 'circle', cx: 336, cy: y - 4, r: 5, fill: col});
    out.push(txt(346, y, `${name}${i && m.vat !== 'water' ? ` ${f1(p.m2, 3)} kg` : ''}: ${f1(now[k])} °C`, {size: 12, anchor: 'start', bold: true}));
  });
  if (m.vo) out.push(txt(348, 364, 'Bình nóng lạnh cùng nhịp với nước', {size: 11, anchor: 'start', fill: '#57534E'}));
  if (m.bad) {
    out.push({t: 'rect', x: 322, y: 106, w: 228, h: 66, rx: 10, fill: '#FFF4E5', stroke: C.orange, sw: 1.6});
    out.push(txt(436, 134, m.bad === 'boil' ? 'Nước sẽ sôi và hóa hơi.' : 'Nước sẽ đông thành đá.', {size: 13, bold: true}), txt(436, 156, 'Mô hình này chưa xét.', {size: 12}));
  }
  return out;
}

function tellMix(p: P, t: number, s: S): string {
  const m = mixOf(p, s);
  const look = STUFF[m.vat];
  const hot = p.t2 >= p.t1;
  const what = m.vat === 'water' ? 'nước rót thêm' : look.noun;
  if (m.bad) return `Với bộ số này nước trong bình sẽ ${m.bad === 'boil' ? 'sôi' : 'đóng băng'}, đó là chuyển thể mà mô hình chưa xét. Hãy giảm chênh lệch nhiệt độ hoặc đổi khối lượng.`;
  if (t <= DROP) return `Nắp bình cách nhiệt đang mở, ${what} ${m.vat === 'water' ? 'ở cốc phía trên' : 'được kẹp phía trên'} ${hot ? 'nóng' : 'lạnh'} hơn nước trong bình và đang được ${m.vat === 'water' ? 'rót vào' : 'thả xuống'}.`;
  if (t < END - 0.5) return `${what[0].toUpperCase()}${what.slice(1)} đang ${hot ? 'nguội đi' : 'ấm lên'}, nước trong bình đang ${hot ? 'ấm lên' : 'nguội đi'}, vì nhiệt tự truyền từ vật nóng sang vật lạnh. Lúc đầu chênh lệch lớn nên đổi nhanh, càng về sau càng chậm.`;
  return `Nước và ${what} đã cùng một nhiệt độ, không còn truyền nhiệt nữa. Phần nhiệt bên nóng tỏa ra đúng bằng phần bên lạnh thu vào, và nhiệt độ chung nằm gần phía bên có tích khối lượng nhân nhiệt dung riêng lớn hơn.`;
}

// ------------------------------------------------------------------ đun nước
export function kettleOf(p: P, s: S) {
  const td = Math.min(100, p.td);
  const cv = p.cv || HEAT_C[s.vo || 'al'] || 880;
  const Cw = p.m * p.c + p.mv * cv;
  const Q = Cw * Math.max(0, td - p.t0);
  const useful = (p.P * p.H) / 100;
  const heat = Q / useful;
  const boil = s.hoa === 'boil' && td >= 100;
  const L = p.L * 1000;
  // cạn hết thì dừng
  const after = boil ? Math.min(p.them * 60, (p.m * L) / useful) : 0;
  const total = heat + after;
  return {td, cv, Q, useful, heat, boil, L, after, total, A: p.P * heat, vapor: (useful * after) / L};
}
export function kettleNow(p: P, t: number, s: S) {
  const k = kettleOf(p, s);
  const tau = (k.total * clamp(t, 0, END)) / END;
  const T = k.heat && tau < k.heat ? p.t0 + ((k.td - p.t0) * tau) / k.heat : k.td > p.t0 ? k.td : p.t0;
  const gone = (k.useful * Math.max(0, tau - k.heat) * (k.boil ? 1 : 0)) / k.L;
  return {tau, T, gone: Math.min(gone, p.m)};
}
const POT = {floor: 312, top: 166};
const potLevel = (m: number) => (m <= 0 ? 0 : 24 + 116 * Math.sqrt(clamp(m, 0, 5) / 5));
const powerX = (P: number) => 76 + (clamp(P, 0, 3000) / 3000) * 156;
const t0Y = (v: number) => 312 - clamp(v, 0, 100) * 1.45;
const mins = (s: number) => (s < 60 ? `${f1(s)} s` : `${f1(s / 60, 2)} phút`);

function drawKettle(p: P, t: number, s: S): Shape[] {
  const k = kettleOf(p, s);
  const now = kettleNow(p, t, s);
  const electric = s.loai !== 'bep';
  const on = t > 0 && now.tau < k.total;
  const mass = p.m - now.gone;
  const wy = POT.floor - potLevel(mass);
  const wc = WATER;
  const boiling = now.T >= 99.9;
  const vo = s.vo === 'cu' ? '#C8743A' : s.vo === 'fe' ? '#7C848E' : '#B9C6D2';
  const metal = [shadeHex(vo, -0.45), shadeHex(vo, 0.85), vo, shadeHex(vo, 0.6), shadeHex(vo, -0.5)];
  const out: Shape[] = [...room(384), ...groundShadow(155, 385, 118, 9)];
  // đế ấm có núm hoặc bếp gas
  if (electric) {
    out.push({t: 'path', d: 'M240 362 C276 362 262 390 312 384', stroke: '#232B34', w: 5});
    out.push({t: 'rect', x: 60, y: 332, w: 190, h: 50, rx: 14, fill: '#2F3640', grad: ['#6B7582', '#2F3640', '#1A1F26'], stroke: '#10141A', sw: 1.4});
    out.push({t: 'rect', x: 68, y: 335, w: 174, h: 4, rx: 2, fill: '#FFFFFF', o: 0.28}, {t: 'circle', cx: 240, cy: 348, r: 4.5, fill: on ? '#FF5A36' : '#6B7280', stroke: '#10141A', w: 1});
  } else {
    out.push({t: 'rect', x: 50, y: 350, w: 210, h: 34, rx: 9, fill: '#AEB9C4', grad: ['#F4F8FB', '#9AA6B2', '#6B7582'], stroke: '#3D4651', sw: 1.3});
    out.push({t: 'rect', x: 74, y: 343, w: 162, h: 9, rx: 4, fill: '#1F242B'});
  }
  // quai nhựa bóng, vòi và thân kim loại
  out.push({t: 'path', d: 'M226 172 C292 168 296 296 232 300', stroke: '#1F242B', w: 19}, {t: 'path', d: 'M230 172 C286 172 288 284 240 294', stroke: '#8D99A8', w: 3.4, o: 0.75});
  out.push({t: 'path', d: 'M82 196 L44 160 Q44 150 56 152 L90 166 Z', fill: vo, grad: metal, stroke: shadeHex(vo, -0.55), w: 1.3});
  const body = `M80 ${POT.top - 6} L230 ${POT.top - 6} L242 ${POT.floor + 4} Q242 ${POT.floor + 20} 224 ${POT.floor + 20} L86 ${POT.floor + 20} Q68 ${POT.floor + 20} 68 ${POT.floor + 4} Z`;
  out.push({t: 'path', d: body, fill: vo, grad: metal, gdir: 'h', stroke: shadeHex(vo, -0.55), w: 1.6});
  // lửa bếp liếm đáy ấm: vẽ sau thân để không bị che
  if (!electric && on) {
    for (let i = 0; i < 11; i++) {
      const x = 90 + i * 13;
      const h = 16 + 4 * Math.sin(t * 9 + i * 2) + (p.P / 3000) * 9;
      out.push({t: 'path', d: `M${x - 6} 344 Q${x - 5} ${344 - h * 0.6} ${x} ${344 - h} Q${x + 5} ${344 - h * 0.6} ${x + 6} 344 Z`, fill: '#3B82F6', grad: ['#DBEAFE', '#2563EB'], o: 0.92});
    }
  }
  // ô kính bổ dọc thân ấm: nước, dây đốt, bọt khí
  const win = `M88 ${POT.top + 2} L222 ${POT.top + 2} L229 ${POT.floor - 6} Q229 ${POT.floor + 6} 216 ${POT.floor + 6} L94 ${POT.floor + 6} Q81 ${POT.floor + 6} 81 ${POT.floor - 6} Z`;
  out.push({t: 'path', d: win, fill: '#F4FAFD', grad: ['#E2EEF4', '#FFFFFF', '#E2EEF4'], gdir: 'h'});
  if (mass > 1e-6) {
    const amp = boiling && on ? 4.5 : 0.8;
    const edge = (y: number) => 88 - (7 * (y - POT.top)) / (POT.floor - POT.top);
    out.push({t: 'path', d: `${surface(edge(wy), 310 - 2 * edge(wy), wy, t, amp)} L229 ${POT.floor - 6} Q229 ${POT.floor + 6} 216 ${POT.floor + 6} L94 ${POT.floor + 6} Q81 ${POT.floor + 6} 81 ${POT.floor - 6} Z`, fill: wc, grad: [shadeHex(wc, 0.4), wc, shadeHex(wc, -0.1)], o: 0.93});
    out.push(...warmGlow(86, 138, POT.floor + 4, POT.floor - wy, now.T));
    out.push({t: 'path', d: surface(edge(wy), 310 - 2 * edge(wy), wy, t, amp), stroke: shadeHex(wc, -0.35), w: 1.8});
  }
  if (electric) out.push({t: 'path', d: `M96 ${POT.floor - 2} q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0`, stroke: on ? '#E8431C' : '#59636F', w: 4.5}, {t: 'path', d: `M96 ${POT.floor - 3} q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0`, stroke: on ? '#FFB38A' : '#C3CCD6', w: 1.4});
  // bọt khí li ti bám đáy từ 50 °C, càng gần sôi càng to và nổi cao; khi sôi cuộn lên tới mặt
  if ((on || boiling) && mass > 1e-6 && now.T > 50) {
    const near = clamp((now.T - 50) / 50, 0, 1);
    const depth = Math.max(10, POT.floor - wy - 10);
    const count = boiling ? 30 : Math.round(6 + near * 14);
    for (let i = 0; i < count; i++) {
      const rise = boiling ? (t * 75 + i * 29) % depth : ((t * 22 + i * 17) % depth) * near * near;
      const r = boiling ? 2.6 + (i % 4) * 1.3 : 1 + near * (1 + (i % 3));
      out.push({t: 'circle', cx: 94 + ((i * 47) % 122) + Math.sin(t * 5 + i) * 2, cy: POT.floor - 4 - rise, r, fill: '#FFFFFF', o: 0.55, stroke: '#FFFFFF', w: 1.1});
    }
  }
  out.push({t: 'path', d: win, stroke: shadeHex(vo, -0.45), w: 2.6}, {t: 'path', d: `M94 ${POT.top + 12} L89 ${POT.floor - 14}`, stroke: '#FFFFFF', w: 5, o: 0.7});
  out.push({t: 'rect', x: 74, y: POT.top - 18, w: 162, h: 13, rx: 6, fill: '#59636F', grad: ['#AAB5C1', '#2F3640'], stroke: '#1F242B', sw: 1.2}, {t: 'rect', x: 118, y: POT.top - 30, w: 36, h: 13, rx: 6, fill: '#1F242B', grad: ['#59636F', '#14181D']});
  // hơi trắng mềm từ miệng vòi: nhiều dải loe dần và tan vào không khí
  if (now.T > 70 && mass > 1e-6) {
    const power = boiling ? 1 : clamp((now.T - 70) / 30, 0, 1) * 0.45;
    // cụm hơi nối nhau bay lên từ miệng vòi, to dần rồi tan; nhiều lớp trắng mờ chồng nhau nên không thấy viền
    for (let i = 0; i < 22; i++) {
      const v = (t * 0.45 + i / 22) % 1;
      const x = 47 - v * 14 + Math.sin(v * 6 - t * 1.6 + i * 2.4) * (2 + 9 * v);
      const y = 152 - v * (58 + 46 * power);
      const r = 2.5 + v * 12;
      const o = power * Math.min(1, v * 8) * (1 - v) ** 1.3;
      for (const k of [1.4, 1.1, 0.8, 0.5]) out.push({t: 'circle', cx: x, cy: y, r: r * k, fill: '#FFFFFF', o: 0.2 * o});
    }
  }
  // nhiệt thất thoát ra không khí: hiệu suất càng thấp càng nhiều
  const lost = on ? Math.round((100 - p.H) / 12) : 0;
  for (let i = 0; i < lost; i++) {
    const y = 206 + i * 22;
    const x = i % 2 ? 62 : 270;
    const d = i % 2 ? -1 : 1;
    out.push({t: 'path', d: `M${x} ${y} q${d * 5} -6 ${d * 10} 0 t${d * 10} 0`, stroke: '#E8743C', w: 2.4, o: 0.55 + 0.3 * Math.sin(t * 4 + i)});
  }
  out.push(...thermometer(206, POT.floor - 18, now.T, 138, 0.84));
  // núm công suất, nhiệt độ đầu
  out.push({t: 'rect', x: 76, y: 358, w: 156, h: 8, rx: 4, fill: '#14181D'}, {t: 'rect', x: 76, y: 358, w: powerX(p.P) - 76, h: 8, rx: 4, fill: '#F59E0B', grad: ['#FCD34D', '#D97706']});
  out.push({t: 'circle', cx: powerX(p.P), cy: 362, r: 9.5, fill: '#FFFFFF', grad: ['#FFFFFF', '#9AA6B2'], stroke: '#10141A', w: 1.3});
  const label = `${f1(p.m, 3)} kg nước${p.mv ? ` · vỏ ${f1(p.mv, 3)} kg` : ''} · P = ${sig4(p.P)} W · H = ${f1(p.H)} %`;
  const lw = label.length * 6.4 + 22;
  out.push({t: 'rect', x: 14, y: 388, w: lw, h: 20, rx: 10, fill: '#FBF9F4', stroke: '#8A6536', sw: 1}, txt(14 + lw / 2, 402, label, {size: 12, bold: true}));
  out.push({t: 'rect', x: 18, y: 167, w: 9, h: 145, rx: 4.5, fill: '#E6E2D8', grad: ['#D5CFBF', '#F4F1EA'], stroke: '#B9B1A0', sw: 0.8}, {t: 'rect', x: 18, y: t0Y(p.t0), w: 9, h: 312 - t0Y(p.t0), rx: 4.5, fill: tone(p.t0), o: 0.9});
  out.push({t: 'circle', cx: 22.5, cy: t0Y(p.t0), r: 9.5, fill: '#FFFFFF', grad: ['#FFFFFF', '#CFC8B8'], stroke: C.ink, w: 1.4}, txt(30, 330, 't đầu', {size: 11.5, bold: true}), txt(30, 346, `${f1(p.t0)} °C`, {size: 11.5, bold: true}));

  // đồ thị: trục co theo số của bài, từ nhiệt độ đầu
  const lo = Math.floor(Math.min(p.t0, k.td) / 10) * 10;
  const hi = Math.ceil(Math.max(p.t0, k.td) / 10) * 10 + 10;
  const unit = k.total < 120 ? 's' : 'phút';
  const div = unit === 's' ? 1 : 60;
  const x1 = (k.total || 60) / div;
  const {back, X, Y} = tempGraph(360, 62, 172, 204, x1, lo, hi, unit);
  out.push(...back);
  const path = (end: number): [number, number][] => [[X(0), Y(p.t0)], ...(end > k.heat ? [[X(k.heat / div), Y(k.td)] as [number, number]] : []), [X(end / div), Y(end >= k.heat || !k.heat ? Math.max(k.td, p.t0) : p.t0 + ((k.td - p.t0) * end) / k.heat)]];
  if (hi >= 100) out.push(ln(360, Y(100), 532, Y(100), {stroke: C.red, w: 1, dash: '4 4', o: 0.6}), txt(364, Y(100) - 5, 'sôi: 100 °C', {size: 10.5, anchor: 'start', fill: C.red}));
  out.push(poly(path(k.total), {stroke: '#2459C9', w: 1.4, dash: '4 4', o: 0.4, close: false}), poly(path(now.tau), {stroke: '#2459C9', w: 3.2, close: false}));
  out.push({t: 'circle', cx: X(now.tau / div), cy: Y(now.T), r: 6, fill: '#D9481C', grad: ['#F7B39F', '#D9481C'], stroke: '#FFFFFF', w: 1.6});
  out.push({t: 'rect', x: 324, y: 312, w: 222, h: now.gone > 0 ? 66 : 48, rx: 12, fill: '#FBF9F4', stroke: C.light, sw: 1});
  out.push(txt(338, 332, `Nước đang ở ${f1(now.T)} °C`, {size: 12.5, anchor: 'start', bold: true}), txt(338, 351, `Đã đun ${mins(now.tau)}`, {size: 12.5, anchor: 'start'}));
  if (now.gone > 0) out.push(txt(338, 370, `Đã hóa hơi ${CALC}${f1(now.gone * 1000)} g`, {size: 12.5, anchor: 'start'}));
  return out;
}

function tellKettle(p: P, t: number, s: S): string {
  const k = kettleOf(p, s);
  const now = kettleNow(p, t, s);
  const tool = s.loai === 'bep' ? 'Ấm nhôm đặt trên bếp' : 'Ấm điện';
  const loss = p.H < 100 ? ' Một phần nhiệt thoát ra không khí nên nước không nhận hết.' : '';
  if (p.t0 >= k.td) return `${tool} chứa nước đã ở sẵn nhiệt độ cần đạt nên không phải đun thêm.`;
  if (now.gone >= p.m - 1e-6) return `${tool} đã cạn: toàn bộ nước hóa thành hơi.`;
  if (t <= 0) return `${tool} chứa nước còn nguội, chưa bật. Nhiệt kế cắm trong nước đang ở mức nhiệt độ ban đầu.`;
  if (now.gone > 0) return `Nước đang sôi sùng sục, hơi phụt ra ở vòi và mực nước hạ dần. Nhiệt độ đứng ở 100 °C vì nhiệt nhận thêm dùng để hóa hơi.${loss}`;
  if (now.T >= k.td) return k.td >= 100 ? `Nước đã sôi: bọt khí nổi lên mặt, hơi ra ở vòi, nhiệt kế dừng ở 100 °C.` : `Nước đã tới nhiệt độ cần đạt, nhiệt kế dừng lại.`;
  return `${tool} đang đun, cột nhiệt kế dâng đều, bọt khí nhỏ bám đáy rồi nhiều dần. Công suất càng lớn hoặc nước càng ít thì dâng càng nhanh.${loss}`;
}

export const LY_SCENE5_PRESETS: Record<string, PresetSpec> = {
  PHYS_HEAT_MIX: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Cân bằng nhiệt',
    question: 'Trước khi thả: em đoán nhiệt độ chung gần nhiệt độ của nước hay của vật nóng hơn, vì sao? Sau khi thử: đổi chất của vật, giữ nguyên khối lượng và nhiệt độ, rồi so. Một bạn nói "hai vật cân bằng thì nhiệt độ bằng trung bình cộng" — em tìm bộ số nào bác bỏ?',
    keywords: /(?<!nhiet luong )can bang nhiet(?! dong| do co the)|nhiet luong ke|tron nuoc nong (?:voi|va) nuoc lanh|tha (?:mieng )?(?:dong|nhom|sat|kim loai) nong vao (?:coc )?nuoc/,
    examples: ['cân bằng nhiệt', 'nhiệt lượng kế', 'trộn nước nóng với nước lạnh'],
    data: {
      viewBox: [560, 424],

      tryIt: 'Đổi chất của vật thả, khối lượng nước, nhiệt độ đầu rồi cho chạy.',
      see: 'Hai đường nhiệt độ tiến lại gặp nhau ở một mức, không nhất thiết ở giữa.',
      grip: {
        key: 'm2', name: 'vật thả', release: 'play',
        at: (p, s, t) => (s.vat === 'water' ? cupAt(t).at(-cupWidth(p.m2), CUP_H / 2) : [200 + bodyHalf(p.m2), bodyY(p, t)]),
        alt: [
          {key: 't2', name: 'nhiệt độ vật', at: (p) => [35, knobY(p.t2)]},
          {key: 'm', name: 'mực nước', at: (p) => [BATH.x, BATH.floor - bathLevel(p.m)]},
        ],
      },
      choices: [
        {key: 'vat', label: 'Vật thả vào', value: 'cu', options: Object.entries(STUFF).map(([k, v]) => [k, v.name] as [string, string])},
        {key: 'vo', label: 'Bình đựng cũng trao đổi nhiệt', value: 'none', options: [['none', 'Không đáng kể'], ['al', 'Bình nhôm'], ['cu', 'Bình đồng'], ['fe', 'Bình sắt'], ['glass', 'Cốc thủy tinh']]},
      ],
      sliders: [
        {key: 'm', label: 'Khối lượng nước', unit: 'kg', min: 0.05, max: 3, step: 0.05, value: 0.5},
        {key: 't1', label: 'Nhiệt độ đầu của nước', unit: '°C', min: 0, max: 99, step: 1, value: 20},
        {key: 'm2', label: 'Khối lượng vật thả', unit: 'kg', min: 0.02, max: 3, step: 0.01, value: 0.3},
        {key: 't2', label: 'Nhiệt độ đầu của vật', unit: '°C', min: 0, max: 200, step: 1, value: 100},
        {key: 'c1', label: 'Nhiệt dung riêng nước', unit: 'J/(kg·K)', min: 4000, max: 4300, step: 10, value: 4200},
        {key: 'c2', label: 'Nhiệt dung riêng của vật (0 = theo bảng)', unit: 'J/(kg·K)', min: 0, max: 2500, step: 10, value: 0},
        {key: 'mk', label: 'Khối lượng bình', unit: 'kg', min: 0.02, max: 1, step: 0.01, value: 0.1, when: ['vo', ['al', 'cu', 'fe', 'glass']]},
        {key: 'cv', label: 'Nhiệt dung riêng của bình (0 = theo bảng)', unit: 'J/(kg·K)', min: 0, max: 1500, step: 10, value: 0, when: ['vo', ['al', 'cu', 'fe', 'glass']]},
      ],
      time: {max: END, autoplay: true, label: 'Tiến trình trao đổi nhiệt (rút gọn)'},
      draw: drawMix,
      tell: tellMix,
      readouts: [
        {label: 'Nhiệt độ cân bằng', value: (p, _t, s) => { const m = mixOf(p, s); return m.bad ? 'chưa xét' : `${f1(m.Teq)} °C`; }},
        {label: 'Nhiệt lượng bên nóng tỏa ra', value: (p, _t, s) => { const m = mixOf(p, s); return m.bad ? 'chưa xét' : `${CALC}${joule(m.Qtoa)}`; }},
        {label: 'Nhiệt lượng bên lạnh thu vào', value: (p, _t, s) => { const m = mixOf(p, s); return m.bad ? 'chưa xét' : `${CALC}${joule(m.Qthu)}`; }},
      ],
      note: 'Hệ cách nhiệt: Q tỏa = Q thu, với Q = mc|Δt|. Nhiệt tự truyền từ vật nóng sang vật lạnh cho tới khi mọi vật cùng nhiệt độ. Nhiệt dung riêng (J/(kg·K)): nước 4200, nhôm 880, thủy tinh 840, sắt, thép 460, đồng 380, chì 130.',
    },
  },

  PHYS_KETTLE: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Đun nước',
    question: 'Trước khi bật: em đoán gấp đôi lượng nước thì thời gian đun đổi thế nào? Sau khi thử: ghi thời gian ở hai lượng nước, hai công suất. Một bạn nói "ấm công suất lớn hơn thì tốn ít điện hơn" — số đo của em ủng hộ hay bác bỏ?',
    keywords: /am (?:dun (?:soi )?nuoc|sieu toc|dien dun)|dun (?:soi )?(?:mot )?am nuoc|dun nuoc bang (?:am|bep)|bep (?:dien |gas )?dun (?:soi )?(?:am |noi )?nuoc|hieu suat (?:cua )?(?:am dien|am dun|bep dun)/,
    examples: ['ấm siêu tốc', 'đun nước bằng ấm điện', 'ấm đun nước'],
    data: {
      viewBox: [560, 424],

      tryIt: 'Đổi lượng nước, công suất, hiệu suất rồi cho chạy.',
      see: 'Đường nhiệt độ đi lên đều rồi nằm ngang ở 100 °C khi nước sôi.',
      grip: {
        key: 'P', name: 'núm công suất', release: 'play', at: (p) => [powerX(p.P), 362],
        alt: [
          {key: 'm', name: 'mực nước', at: (p) => [84, POT.floor - potLevel(p.m)]},
          {key: 't0', name: 'nhiệt độ đầu', at: (p) => [22.5, t0Y(p.t0)]},
        ],
      },
      choices: [
        {key: 'loai', label: 'Dụng cụ', value: 'dien', options: [['dien', 'Ấm điện'], ['bep', 'Bếp và ấm kim loại']]},
        {key: 'hoa', label: 'Khi nước sôi', value: 'stop', options: [['stop', 'Tắt'], ['boil', 'Đun tiếp cho hóa hơi']]},
        {key: 'vo', label: 'Vỏ ấm làm bằng', value: 'al', options: [['al', 'Nhôm'], ['cu', 'Đồng'], ['fe', 'Sắt, thép']]},
      ],
      sliders: [
        {key: 'm', label: 'Khối lượng nước', unit: 'kg', min: 0.2, max: 5, step: 0.1, value: 1.5},
        {key: 't0', label: 'Nhiệt độ đầu', unit: '°C', min: 0, max: 95, step: 1, value: 25},
        {key: 'td', label: 'Nhiệt độ cần đạt', unit: '°C', min: 30, max: 100, step: 1, value: 100},
        {key: 'P', label: 'Công suất', unit: 'W', min: 200, max: 3000, step: 50, value: 1500},
        {key: 'H', label: 'Hiệu suất', unit: '%', min: 30, max: 100, step: 1, value: 80},
        {key: 'mv', label: 'Khối lượng vỏ (0 = bỏ qua)', unit: 'kg', min: 0, max: 1.5, step: 0.05, value: 0},
        {key: 'them', label: 'Đun tiếp sau khi sôi', unit: 'phút', min: 0, max: 30, step: 0.5, value: 5, when: ['hoa', ['boil']]},
        {key: 'c', label: 'Nhiệt dung riêng nước', unit: 'J/(kg·K)', min: 4000, max: 4300, step: 10, value: 4200},
        {key: 'cv', label: 'Nhiệt dung riêng của vỏ (0 = theo bảng)', unit: 'J/(kg·K)', min: 0, max: 1500, step: 10, value: 0},
        {key: 'L', label: 'Nhiệt hóa hơi riêng', unit: 'kJ/kg', min: 2200, max: 2500, step: 10, value: 2260, when: ['hoa', ['boil']]},
      ],
      time: {max: END, autoplay: true, label: 'Tiến trình đun (rút gọn)'},
      draw: drawKettle,
      tell: tellKettle,
      readouts: [
        {label: 'Nhiệt lượng nước và vỏ ấm cần nhận', value: (p, _t, s) => `${CALC}${joule(kettleOf(p, s).Q)}`},
        {label: 'Điện năng (năng lượng bếp) tới khi đạt', value: (p, _t, s) => `${CALC}${joule(kettleOf(p, s).A)}`},
        {label: 'Thời gian đun tới khi đạt', value: (p, _t, s) => mins(kettleOf(p, s).heat)},
        {label: 'Nước đã hóa hơi', when: ['hoa', ['boil']], value: (p, t, s) => `${CALC}${f1(kettleNow(p, t, s).gone * 1000)} g`},
      ],
      note: 'Nhiệt lượng cần: Q = (mc + m_vỏ·c_vỏ)Δt. Điện năng tiêu thụ A = Pτ, hiệu suất H = Q/A. Khi sôi, nhiệt độ giữ ở 100 °C (áp suất thường), nhiệt nhận thêm dùng để hóa hơi: Q = Lm với L = 2,26·10⁶ J/kg.',
    },
  },
};
