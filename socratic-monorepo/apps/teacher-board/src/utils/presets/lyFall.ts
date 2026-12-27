import type {PresetSpec, Shape} from './types';
import {C, arrow, box, f1, f2, groundShadow, ln, miniGraph, txt} from './sceneKit';

/**
 * RƠI TỰ DO (Vật lí 10): viết h = ½gt², v = gt, v² = 2gh hay "rơi tự do" đều mở mô phỏng này (trước đây rơi vào mô phỏng chuyển động thẳng).
 * Phần tính thuần xuất ra để kiểm thử và để cảnh 3D (`Scenes3DFall.tsx`) dùng chung.
 */
export const FALL_PLACES: Record<string, {g: number; name: string; rho: number}> = {
  earth: {g: 9.8, name: 'Trái Đất', rho: 1},
  earth10: {g: 10, name: 'Trái Đất', rho: 1}, // đề cho lấy g = 10
  moon: {g: 1.62, name: 'Mặt Trăng', rho: 0},
  mars: {g: 3.72, name: 'Sao Hỏa', rho: 0.016},
};
/** vận tốc giới hạn trong không khí Trái Đất (m/s): viên bi thép 2 cm và chiếc lông chim */
const VT_EARTH = {ball: 74, feather: 1.3};

export const fallTime = (h: number, g: number) => Math.sqrt((2 * h) / g);
export const impactSpeed = (h: number, g: number) => Math.sqrt(2 * g * h);

/** Vận tốc giới hạn ở nơi có gia tốc g và khối lượng riêng khí quyển tỉ đối rho (so với Trái Đất): v_gh ∝ √(g/ρ); không có khí quyển → vô hạn. */
export function terminalSpeed(kind: 'ball' | 'feather', place: string): number {
  const pl = FALL_PLACES[place] ?? FALL_PLACES.earth;
  return pl.rho > 0 ? VT_EARTH[kind] * Math.sqrt(pl.g / 9.8 / pl.rho) : Infinity;
}

/**
 * Trạng thái vật thả không vận tốc đầu sau t giây: quãng đường s, vận tốc v.
 * Chân không: s = ½gt², v = gt. Có sức cản tỉ lệ v² (vận tốc giới hạn vt): v = vt·tanh(gt/vt), s = (vt²/g)·ln cosh(gt/vt).
 */
export function fallState(g: number, t: number, vt = Infinity): {s: number; v: number} {
  const u = Math.max(0, t);
  if (!Number.isFinite(vt)) return {s: 0.5 * g * u * u, v: g * u};
  const x = (g * u) / vt;
  // ln cosh x ổn định số khi x lớn: x + ln((1 + e^(−2x)) / 2)
  return {s: ((vt * vt) / g) * (x + Math.log((1 + Math.exp(-2 * x)) / 2)), v: vt * Math.tanh(x)};
}
/** Thời gian rơi hết độ cao h (có hoặc không có sức cản). */
export function fallDuration(h: number, g: number, vt = Infinity): number {
  if (!Number.isFinite(vt)) return fallTime(h, g);
  return (vt / g) * Math.acosh(Math.exp((g * h) / (vt * vt)));
}
/** Vị trí của hai vật (bi thép, lông chim) ở thời điểm t; dừng khi chạm đất. `air` chỉ có nghĩa ở nơi có khí quyển. */
export function fallPair(h: number, place: string, air: boolean, t: number) {
  const pl = FALL_PLACES[place] ?? FALL_PLACES.earth;
  const inAir = air && pl.rho > 0;
  const one = (kind: 'ball' | 'feather') => {
    const vt = inAir ? terminalSpeed(kind, place) : Infinity;
    const tEnd = fallDuration(h, pl.g, vt);
    const st = fallState(pl.g, Math.min(t, tEnd), vt);
    return {s: Math.min(h, st.s), v: st.v, tEnd, landed: t >= tEnd, vt};
  };
  return {g: pl.g, inAir, ball: one('ball'), feather: one('feather')};
}
/** Bước ảnh hoạt nghiệm "đẹp" (0,1 · 0,2 · 0,25 · 0,5 · 1 · 2 s) để có 5–8 ảnh trong lúc rơi. */
export function strobeStep(tEnd: number): number {
  const want = tEnd / 6;
  return [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5].reduce((best, c) => (Math.abs(c - want) < Math.abs(best - want) ? c : best), 0.05);
}
/** Vạch chia thước theo độ cao: bước 1, 2, 5, 10, 20 m sao cho không quá 10 vạch. */
export const rulerStep = (h: number) => [0.5, 1, 2, 5, 10, 20, 25, 50].find((s) => h / s <= 10) ?? 50;

const TOP = 44;
const BOT = 300;

const ballShape = (cx: number, cy: number, o = 1): Shape[] => [
  {t: 'circle', cx, cy, r: 9, fill: '#6F7C8C', stroke: '#3D4651', w: 1.2, o},
  {t: 'circle', cx: cx - 3, cy: cy - 3.2, r: 2.6, fill: '#E9EEF4', o: 0.85 * o},
];
const featherShape = (cx: number, cy: number, o = 1): Shape[] => [
  {t: 'path', d: `M${cx} ${cy - 13} C${cx + 8} ${cy - 8} ${cx + 7.5} ${cy + 6} ${cx} ${cy + 11} C${cx - 7.5} ${cy + 6} ${cx - 8} ${cy - 8} ${cx} ${cy - 13} Z`, fill: '#F6F0E2', stroke: '#B5A88C', w: 1, o},
  {t: 'line', x1: cx, y1: cy - 13, x2: cx, y2: cy + 17, stroke: '#8E7F60', w: 1.3},
  {t: 'path', d: `M${cx} ${cy - 6} l5 -3 M${cx} ${cy - 1} l6 -3 M${cx} ${cy + 4} l5 -3 M${cx} ${cy - 6} l-5 -3 M${cx} ${cy - 1} l-6 -3 M${cx} ${cy + 4} l-5 -3`, stroke: '#CFC4AA', w: 0.8, o},
];

export const LY_FALL_PRESETS: Record<string, PresetSpec> = {
  PHYS_FREE_FALL: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Rơi tự do: h = ½gt², v = gt',
    question:
      'Trước khi thả: em đoán viên bi thép và chiếc lông chim, vật nào chạm đáy ống chân không trước? Sau khi thả: đo trên thước quãng đường rơi trong giây thứ nhất và giây thứ hai, hai quãng ấy hơn kém nhau mấy lần và vì sao? Bạn em nói "vật nặng rơi nhanh hơn vật nhẹ" — lần thả nào của em bác bỏ, lần thả nào dễ làm bạn tin như vậy?',
    keywords: /roi tu do|su roi (?:cua cac vat )?trong (?:chan khong|khong khi)|ong newton|ong chan khong|tha roi (?:khong van toc dau|tu do cao)|vat roi tu do cao|gia toc roi tu do|galile(?:o|i) (?:tha|thap)|thap nghieng pisa|bua va long chim/,
    examples: ['rơi tự do', 'ống Newton', 'sự rơi trong chân không', 'gia tốc rơi tự do', 'thả rơi không vận tốc đầu'],
    data: {
      viewBox: [560, 340],
      choices: [
        {key: 'air', label: 'Môi trường', value: 'vac', options: [['vac', 'Chân không (ống Newton)'], ['air', 'Trong không khí']]},
        {key: 'g', label: 'Nơi thả', value: 'earth', options: [['earth', 'Trái Đất · 9,8 m/s²'], ['earth10', 'Trái Đất · lấy g = 10 m/s²'], ['mars', 'Sao Hỏa · 3,72 m/s²'], ['moon', 'Mặt Trăng · 1,62 m/s²']]},
      ],
      sliders: [{key: 'h', label: 'Độ cao thả h', unit: 'm', min: 1, max: 100, step: 1, value: 20}],
      toggles: [{key: 'strobe', label: 'Ảnh hoạt nghiệm', value: true}],
      time: {max: 20, label: 'Thời gian t', unit: 's'},
      // cầm viên bi nâng lên / hạ xuống = độ cao thả (thước tự đổi vạch nên viên bi vẽ luôn ở đầu ống); buông tay là rơi
      grip: {key: 'h', name: 'viên bi', release: 'play', at: (p) => [128, BOT - (p.h / 100) * (BOT - TOP)], show: (p, s, t) => [128, TOP + (fallPair(p.h, s.g, s.air === 'air', t).ball.s / p.h) * (BOT - TOP)]},
      tryIt: 'Thả trong chân không rồi thả lại trong không khí; đổi sang Mặt Trăng; kéo độ cao lên 45 m và 80 m.',
      see: 'Trong chân không bi thép và lông chim luôn ngang nhau; các ảnh hoạt nghiệm cách nhau 1 : 3 : 5 : 7.',
      draw: (p, t, s) => {
        const out: Shape[] = [];
        const st = fallPair(p.h, s.g, s.air === 'air', t);
        const k = (BOT - TOP) / p.h;
        const Y = (m: number) => TOP + m * k;
        const tEnd = st.ball.tEnd;
        const tAll = Math.max(st.ball.tEnd, st.feather.tEnd);
        // nền: mặt đất, thước đo cắm thẳng đứng
        out.push(ln(26, BOT + 9, 262, BOT + 9, {stroke: C.ink, w: 2}), ...groundShadow(128, BOT + 11, 30), ...groundShadow(188, BOT + 11, 22));
        out.push(box(40, TOP - 6, 14, BOT - TOP + 15, '#F3E7C2', '#A58C4A'));
        const step = rulerStep(p.h);
        for (let m = 0; m <= p.h + 1e-9; m += step) {
          out.push(ln(40, Y(m), 54, Y(m), {stroke: '#5C4A1C', w: 1.2}), txt(34, Y(m) + 3.5, f1(m), {size: 9.5, anchor: 'end', fill: '#5C4A1C'}));
          if (m + step / 2 <= p.h) out.push(ln(47, Y(m + step / 2), 54, Y(m + step / 2), {stroke: '#8B7634', w: 0.8}));
        }
        out.push(txt(47, TOP - 12, 'm', {size: 9.5, fill: '#5C4A1C'}));
        // ống chân không (thủy tinh) hoặc không khí
        if (!st.inAir) {
          out.push({t: 'rect', x: 96, y: TOP - 16, w: 126, h: BOT - TOP + 25, rx: 16, fill: '#DCECF8', stroke: '#8FB3D3', sw: 1.6, o: 0.5}, {t: 'rect', x: 103, y: TOP - 8, w: 6, h: BOT - TOP + 6, rx: 3, fill: '#FFFFFF', o: 0.75});
          out.push(box(88, TOP - 24, 142, 9, '#6B7280', '#3F4650'), box(88, BOT + 8, 142, 9, '#6B7280', '#3F4650'), txt(159, TOP - 30, FALL_PLACES[s.g]?.rho === 0 ? 'không có khí quyển' : 'đã hút hết không khí', {size: 10, fill: '#4B6A86'}));
        } else {
          for (let i = 0; i < 7; i++) out.push({t: 'path', d: `M${104 + ((i * 53) % 110)} ${TOP + 20 + ((i * 71 + t * 18) % (BOT - TOP - 40))} q6 -5 12 0 t12 0`, stroke: '#9DB7CE', w: 1, o: 0.55});
          out.push(txt(159, TOP - 24, 'trong không khí: có lực cản', {size: 10, fill: '#4B6A86'}));
        }
        // ảnh hoạt nghiệm: vị trí ở các thời điểm cách đều
        const dT = strobeStep(tEnd);
        if (p.strobe) {
          const g = st.g;
          let lastF = -99;
          for (let i = 0; i * dT <= Math.min(t, tAll) + 1e-9 && i < 80; i++) {
            const tb = Math.min(i * dT, st.ball.tEnd);
            const tf = Math.min(i * dT, st.feather.tEnd);
            const sb = Math.min(p.h, fallState(g, tb, st.ball.vt).s);
            const sf = Math.min(p.h, fallState(g, tf, st.feather.vt).s);
            if (i * dT <= st.ball.tEnd + 1e-9) out.push(...ballShape(128, Y(sb), 0.28), ln(54, Y(sb), 116, Y(sb), {stroke: C.blue, w: 0.8, dash: '2 3'}));
            // lông chim rơi chậm: chỉ giữ các ảnh cách nhau đủ xa để không chồng thành vệt
            if (i * dT <= st.feather.tEnd + 1e-9 && Y(sf) - lastF >= 30) {
              out.push(...featherShape(188, Y(sf) - 6, 0.3));
              lastF = Y(sf);
            }
          }
        }
        // hai vật lúc này
        const sway = st.inAir && !st.feather.landed ? 7 * Math.sin(t * 5.2) : 0;
        out.push(...ballShape(128, Y(st.ball.s)), ...featherShape(188 + sway, Y(st.feather.s) - 6));
        if (!st.ball.landed && st.ball.v > 0.05) out.push(arrow(146, Y(st.ball.s), 146, Y(st.ball.s) + Math.min(64, 6 + st.ball.v * 1.5), C.red, 2.4), txt(152, Y(st.ball.s) + 4, `v = ${f1(st.ball.v)} m/s`, {size: 10, anchor: 'start', fill: C.red}));
        // tên hai vật dưới mặt đất, chạm đất thì ghi thêm giờ chạm
        out.push(txt(112, BOT + 32, `bi thép${st.ball.landed ? `: ${f2(st.ball.tEnd)} s` : ''}`, {size: 11, bold: true, fill: C.blue}), txt(210, BOT + 32, `lông chim${st.feather.landed ? `: ${f2(st.feather.tEnd)} s` : ''}`, {size: 11, bold: true, fill: '#8A6A12'}));
        // đồ thị s(t), v(t) của viên bi; lông chim (nét vàng) khi có không khí
        const tc = Math.min(t, tAll);
        out.push(...miniGraph(292, 28, 240, 118, (u) => Math.min(p.h, fallState(st.g, Math.min(u, st.ball.tEnd), st.ball.vt).s), 0, tAll, C.blue, st.inAir ? 's(t) của bi thép  (m)' : 's(t) = ½gt²  (m)', tc, [0, p.h]));
        out.push(...miniGraph(292, 176, 240, 118, (u) => fallState(st.g, Math.min(u, st.ball.tEnd), st.ball.vt).v, 0, tAll, C.red, st.inAir ? 'v(t) của bi thép  (m/s)' : 'v(t) = gt  (m/s)', tc, [0, impactSpeed(p.h, st.g)]));
        if (st.inAir) {
          const X = (u: number) => 292 + (u / tAll) * 240;
          const n = 60;
          out.push({t: 'poly', pts: Array.from({length: n + 1}, (_, i) => [X((tAll * i) / n), 28 + 118 * (1 - Math.min(p.h, fallState(st.g, Math.min((tAll * i) / n, st.feather.tEnd), st.feather.vt).s) / p.h)] as [number, number]), stroke: C.gold, w: 1.8, close: false, dash: '5 3'});
          out.push({t: 'poly', pts: Array.from({length: n + 1}, (_, i) => [X((tAll * i) / n), 176 + 118 * (1 - fallState(st.g, Math.min((tAll * i) / n, st.feather.tEnd), st.feather.vt).v / impactSpeed(p.h, st.g))] as [number, number]), stroke: C.gold, w: 1.8, close: false, dash: '5 3'});
          out.push(txt(528, 140, 'lông chim', {size: 9.5, anchor: 'end', fill: C.gold}), txt(528, 288, `lông chim: v giới hạn ≈ ${f1(st.feather.vt)} m/s`, {size: 9.5, anchor: 'end', fill: C.gold}));
        }
        out.push(txt(412, 160, `0 … ${f2(tAll)} s`, {size: 9.5, fill: '#78716C'}), txt(412, 308, p.strobe ? `ảnh hoạt nghiệm: cách nhau ${f2(dT)} s` : 'bật ảnh hoạt nghiệm để so quãng đường từng khoảng', {size: 9.5, fill: '#78716C'}));
        return out;
      },
      readouts: [
        {label: 'Bi thép lúc này: s · v', value: (p, t, s) => {
          const st = fallPair(p.h, s.g, s.air === 'air', t);
          return `${f2(st.ball.s)} m · ${f2(st.ball.v)} m/s`;
        }},
        {label: 'Thời gian rơi của bi thép', value: (p, _t, s) => { const st = fallPair(p.h, s.g, s.air === 'air', 0); return `${f2(st.ball.tEnd)} s${st.inAir ? ' (có lực cản)' : ''}`; }},
        {label: 'Vận tốc chạm đất của bi thép', value: (p, _t, s) => { const st = fallPair(p.h, s.g, s.air === 'air', 1e4); return `${f2(st.ball.v)} m/s${st.inAir ? ' (có lực cản)' : ''}`; }},
        {label: 'Tỉ số quãng đường mỗi khoảng Δt', value: (_p, _t, s) => (s.air === 'air' && (FALL_PLACES[s.g]?.rho ?? 1) > 0 ? 'bi thép ≈ 1 : 3 : 5 : 7 · lông chim gần đều' : '1 : 3 : 5 : 7 …')},
        {label: 'Lông chim', value: (p, t, s) => {
          const st = fallPair(p.h, s.g, s.air === 'air', t);
          return st.inAir ? `rơi ${f2(st.feather.tEnd)} s (bi thép ${f2(st.ball.tEnd)} s)` : 'rơi cùng lúc với bi thép';
        }},
      ],
      tell: (p, t, s) => {
        const st = fallPair(p.h, s.g, s.air === 'air', t);
        const where = {moon: 'Mặt Trăng', mars: 'Sao Hỏa'}[s.g];
        if (t < 1e-3) return `Viên bi thép và chiếc lông chim đang được giữ ở cùng một độ cao${where ? ` trên ${where}` : ''}, ${st.inAir ? 'xung quanh là không khí' : 'xung quanh không có không khí'}. Buông tay là cả hai cùng rơi.`;
        if (!st.inAir) return st.ball.landed ? 'Viên bi và lông chim vừa chạm đáy cùng một lúc, nghe như một tiếng.' : `Viên bi và lông chim rơi sát bên nhau, lúc nào cũng ngang nhau và mỗi lúc một nhanh${where ? ', nhưng chậm hơn hẳn ở Trái Đất vì nơi này hút yếu hơn' : ''}. Không có không khí cản lại nên nặng hay nhẹ đều rơi như nhau.`;
        if (!st.ball.landed) return 'Viên bi lao xuống mỗi lúc một nhanh, lông chim rơi lả tả phía trên. Không khí đẩy ngược lên gần bằng trọng lượng của lông chim nên nó không nhanh thêm được nữa.';
        return st.feather.landed ? 'Lông chim giờ mới chạm đất, viên bi đã nằm đó từ trước. Không khí cản lông chim nhiều hơn hẳn so với trọng lượng nhỏ của nó.' : 'Viên bi đã chạm đất, lông chim vẫn còn lơ lửng, rơi chậm và đều. Lực cản của không khí vừa bằng trọng lượng của nó.';
      },
      note: 'Rơi tự do là sự rơi chỉ dưới tác dụng của trọng lực: chuyển động thẳng nhanh dần đều, không vận tốc đầu, gia tốc g như nhau với mọi vật ở cùng một nơi. Trong không khí lực cản tăng theo vận tốc nên vật nhẹ, diện tích lớn (lông chim) sớm đạt vận tốc giới hạn; viên bi thép gần như vẫn rơi tự do. Mặt Trăng không có khí quyển: búa và lông chim của tàu Apollo 15 chạm đất cùng lúc.',
    },
  },
};
