import type {Shape} from './types';
import {C, STEEL, arrow, beaker, bunsen, bunsenTop, cylH, flame, groundShadow, shadeHex, tubeFull, txt} from './sceneKit';

/**
 * Dụng cụ thật cho các cảnh Hóa 2D (thay hộp / vòng trừu tượng): phản ứng oxi hóa – khử trong cốc, ống, bình khí; bình điện phân có nguồn,
 * điện cực, màng ngăn; que thử màu ngọn lửa trên đèn Bunsen. Màu chất theo thực tế (khớp bảng màu của /lab, `utils/lab/chem/species.ts`).
 */

/** Màu dung dịch / chất rắn dùng chung (đối chiếu species.ts của /lab). */
export const CHEM_COLOR = {
  water: '#E3F1FB',
  cu2: '#5AB4E8',
  fe2: '#CFE8B4',
  fe3: '#E0B43A',
  cuOH2: '#4F8FD8',
  feOH2: '#D8E6C2',
  feOH3: '#8E3B12',
  copper: '#B8692E',
  silver: '#C9CDD2',
  zinc: '#A7AFB8',
  iron: '#6B7280',
  cuO: '#26221F',
  cl2: '#D9EF8A',
  magnesium: '#D4D8DD',
};

/** Trộn hai màu #RRGGBB theo k (0 → a, 1 → b). */
export function mixHex(a: string, b: string, k: number): string {
  const q = Math.max(0, Math.min(1, k));
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - q) + parseInt(b.slice(i, i + 2), 16) * q).toString(16).padStart(2, '0')).join('');
}

// ================================================================== oxi hóa – khử: hình phản ứng thật
const bubbles = (cx: number, bottom: number, height: number, t: number, n = 7, spread = 14, color = '#FFFFFF'): Shape[] =>
  Array.from({length: n}, (_, i) => {
    const ph = (((t * 34 + i * 29) % height) + height) % height;
    return {t: 'circle', cx: cx - spread / 2 + ((i * 7.3) % spread) + Math.sin(t * 3 + i) * 1.5, cy: bottom - ph, r: 1.6 + (i % 3) * 0.7, stroke: color === '#FFFFFF' ? '#9FB8D0' : shadeHex(color, -0.3), w: 1, fill: color, o: 0.75} as Shape;
  });

/**
 * Hình phản ứng của một ca oxi hóa – khử trong khung (x, y) rộng ~220, cao ~170; `u` (0–1) = tiến độ phản ứng trong vòng lặp.
 */
export function redoxScene(key: string, x: number, y: number, t: number, u: number): Shape[] {
  const out: Shape[] = [];
  const cx = x + 110;
  if (key === 'zncu') {
    // thanh kẽm nhúng dung dịch CuSO₄: xanh nhạt dần, đồng đỏ nâu bám lên thanh
    out.push(...beaker(cx, y + 30, 130, 130, mixHex(CHEM_COLOR.cu2, CHEM_COLOR.water, u * 0.75), 0.72));
    out.push({t: 'rect', x: cx - 9, y: y + 4, w: 18, h: 140, rx: 2, fill: CHEM_COLOR.zinc, grad: cylH(CHEM_COLOR.zinc), gdir: 'h', stroke: '#6B7280', sw: 0.8});
    const dep = 70 * Math.min(1, 0.25 + u);
    for (let i = 0; i < 16; i++) out.push({t: 'circle', cx: cx + (i % 2 ? 9 : -9) + Math.sin(i * 3) * 1.5, cy: y + 144 - ((i * 37) % dep), r: 2 + (i % 3) * 0.6, fill: CHEM_COLOR.copper, o: 1});
    out.push(txt(cx + 58, y + 22, 'Zn', {size: 11, bold: true}), txt(cx - 74, y + 152, 'Cu bám', {size: 10, fill: '#8A4A1E', anchor: 'start'}));
  } else if (key === 'fehcl') {
    // đinh sắt trong HCl: bọt H₂, dung dịch ngả lục nhạt (Fe²⁺)
    out.push(...tubeFull(cx, y + 10, 150, mixHex(CHEM_COLOR.water, CHEM_COLOR.fe2, u), 0.62, {bubbles: 9, t, w: 40}));
    out.push({t: 'rect', x: cx - 3, y: y + 70, w: 6, h: 76, fill: CHEM_COLOR.iron, grad: cylH(CHEM_COLOR.iron), gdir: 'h'}, {t: 'rect', x: cx - 8, y: y + 66, w: 16, h: 5, rx: 2, fill: '#4B5563'});
    out.push(txt(cx + 34, y + 30, 'H₂↑', {size: 12, bold: true, fill: '#1E40AF', anchor: 'start'}), txt(cx + 34, y + 120, 'đinh Fe', {size: 10, anchor: 'start'}));
  } else if (key === 'nacl') {
    // muỗng đốt chứa Na cháy trong bình khí Cl₂ vàng lục: lửa vàng, khói trắng NaCl
    out.push({t: 'rect', x: cx - 44, y: y + 20, w: 88, h: 140, rx: 6, fill: CHEM_COLOR.cl2, o: 0.45}, {t: 'path', d: `M${cx - 44} ${y + 20} V${y + 160} H${cx + 44} V${y + 20}`, stroke: '#6E8FB0', w: 2.2});
    out.push({t: 'rect', x: cx - 50, y: y + 12, w: 100, h: 8, rx: 2, fill: '#DCE8F3', stroke: '#6E8FB0', sw: 1}, {t: 'line', x1: cx, y1: y - 6, x2: cx, y2: y + 96, stroke: '#57534E', w: 2.4});
    out.push({t: 'path', d: `M${cx - 9} ${y + 96} Q${cx} ${y + 108} ${cx + 9} ${y + 96} Z`, fill: '#57534E'}, ...flame(cx, y + 96, 30, '#FACC15', '#FFF7C2', t));
    for (let i = 0; i < 10; i++) out.push({t: 'circle', cx: cx - 30 + ((i * 13) % 60), cy: y + 60 - ((t * 12 + i * 9) % 36), r: 5 + (i % 3), fill: '#FFFFFF', o: 0.55});
    out.push(txt(cx + 52, y + 40, 'Cl₂', {size: 12, bold: true, fill: '#4D7C0F', anchor: 'start'}), txt(cx + 52, y + 70, 'khói trắng NaCl', {size: 10, anchor: 'start'}));
  } else if (key === 'mgo2') {
    // dải Mg kẹp trên kẹp sắt cháy sáng chói, tro trắng MgO
    out.push({t: 'line', x1: x + 10, y1: y + 150, x2: cx - 6, y2: y + 96, stroke: '#4B5563', w: 4}, {t: 'line', x1: x + 16, y1: y + 154, x2: cx - 2, y2: y + 100, stroke: '#6B7280', w: 3});
    const L = 70 * (1 - u * 0.7);
    out.push({t: 'line', x1: cx - 4, y1: y + 98, x2: cx - 4 + L * 0.7, y2: y + 98 - L * 0.7, stroke: CHEM_COLOR.magnesium, w: 4});
    const ex = cx - 4 + L * 0.7;
    const ey = y + 98 - L * 0.7;
    out.push({t: 'circle', cx: ex, cy: ey, r: 34, fill: '#FFFFFF', o: 0.55}, {t: 'circle', cx: ex, cy: ey, r: 18, fill: '#FFFFFF', o: 0.85}, {t: 'circle', cx: ex, cy: ey, r: 8, fill: '#FFFBEA', stroke: '#FDE68A', w: 2});
    for (let i = 0; i < 5; i++) out.push({t: 'circle', cx: cx - 10 + i * 8, cy: y + 160, r: 3, fill: '#F5F5F4', stroke: '#A8A29E', w: 0.6, o: 1});
    out.push(txt(ex + 26, ey - 30, 'ánh sáng trắng chói', {size: 10, anchor: 'start'}), txt(cx + 30, y + 164, 'tro MgO trắng', {size: 10, anchor: 'start'}));
  } else if (key === 'cuag') {
    // dây đồng xoắn trong AgNO₃: tinh thể bạc xám bám, dung dịch ngả xanh lam (Cu²⁺)
    out.push(...tubeFull(cx, y + 10, 150, mixHex(CHEM_COLOR.water, CHEM_COLOR.cu2, u * 0.8), 0.62, {w: 40}));
    const coil: [number, number][] = Array.from({length: 40}, (_, i) => [cx + Math.sin(i * 0.9) * 9, y + 70 + i * 1.9]);
    out.push({t: 'line', x1: cx, y1: y - 6, x2: cx, y2: y + 70, stroke: CHEM_COLOR.copper, w: 2.2}, {t: 'poly', pts: coil, stroke: CHEM_COLOR.copper, w: 2.4, close: false});
    for (let i = 0; i < Math.round(6 + u * 16); i++) {
      const [px, py] = coil[(i * 7) % coil.length];
      out.push({t: 'line', x1: px, y1: py, x2: px + ((i % 2) * 2 - 1) * (4 + (i % 3) * 2), y2: py - 3 - (i % 4), stroke: CHEM_COLOR.silver, w: 2});
    }
    out.push(txt(cx + 34, y + 120, 'Ag bám (xám bạc)', {size: 10, anchor: 'start'}), txt(cx + 34, y + 30, 'dây Cu', {size: 10, anchor: 'start'}));
  } else if (key === 'h2cuo') {
    // ống thủy tinh nằm ngang chứa CuO đen chuyển dần thành Cu đỏ, H₂ thổi vào, đèn đốt bên dưới, hơi nước đọng ở đầu lạnh
    const ty = y + 70;
    out.push({t: 'rect', x: x + 10, y: ty - 14, w: 200, h: 28, rx: 14, fill: '#EAF3FB', o: 0.5}, {t: 'rect', x: x + 10, y: ty - 14, w: 200, h: 28, rx: 14, stroke: '#6E8FB0', sw: 2});
    const red = 70 * u;
    out.push({t: 'rect', x: cx - 40, y: ty + 2, w: 80, h: 10, rx: 3, fill: CHEM_COLOR.cuO}, {t: 'rect', x: cx - 40, y: ty + 2, w: red, h: 10, rx: 3, fill: CHEM_COLOR.copper});
    out.push(arrow(x - 20, ty, x + 30, ty, '#1E40AF', 2.2), txt(x - 12, ty - 10, 'H₂', {size: 12, bold: true, fill: '#1E40AF'}));
    for (let i = 0; i < 4; i++) out.push({t: 'circle', cx: x + 196 - i * 5, cy: ty + 8 - (i % 2) * 3, r: 1.8, fill: '#BFDBFE', stroke: '#60A5FA', w: 0.6, o: 0.9});
    out.push(...flame(cx, ty + 70, 44, '#5B7BE0', '#BFD3FF', t), {t: 'rect', x: cx - 7, y: ty + 70, w: 14, h: 40, fill: STEEL, grad: cylH(STEEL), gdir: 'h'});
    out.push(txt(cx, ty - 22, 'CuO đen → Cu đỏ', {size: 10.5, bold: true}), txt(x + 196, ty + 30, 'H₂O', {size: 10, fill: '#1E40AF'}));
  }
  return out;
}

// ================================================================== điện phân
export interface CellLook {
  kind: 'aq' | 'melt';
  liquid: string;
  /** màu khí ở cathode / anode (null = kim loại bám) */
  cGas: string | null;
  aGas: string | null;
  deposit?: string;
  membrane?: boolean;
}
export const CELL_LOOK: Record<string, CellLook> = {
  nacl: {kind: 'aq', liquid: CHEM_COLOR.water, cGas: '#FFFFFF', aGas: CHEM_COLOR.cl2, membrane: true},
  cuso4: {kind: 'aq', liquid: CHEM_COLOR.cu2, cGas: null, aGas: '#FFFFFF', deposit: CHEM_COLOR.copper},
  al2o3: {kind: 'melt', liquid: '#F59E0B', cGas: null, aGas: '#FFFFFF', deposit: '#D6DAE0'},
};
/**
 * Bình điện phân có nguồn một chiều (cực − nối cathode), dây dẫn, điện cực; dung dịch nhạt màu dần khi Cu²⁺ bị khử (`fade` 0–1),
 * kim loại bám cathode dày theo khối lượng, bọt khí đúng màu, ion dương chạy về cathode, ion âm về anode; `amp` = cường độ dòng (A).
 */
export function electrolysisCell(cell: string, t: number, depositPx: number, fade: number, amp = 2): Shape[] {
  const L = CELL_LOOK[cell];
  const spent = cell === 'cuso4' && fade >= 1; // hết Cu²⁺ thì ở cathode H⁺ nhận electron, sủi H₂
  const gasN = Math.round(4 + amp);
  const out: Shape[] = [];
  const cxC = 206;
  const cxA = 356;
  const top = 96;
  // nguồn điện một chiều có hai cực
  out.push(...groundShadow(280, 52, 56, 4), {t: 'rect', x: 230, y: 6, w: 100, h: 44, rx: 6, fill: '#2B2823', grad: ['#3F3B35', '#1D1B16']}, {t: 'rect', x: 244, y: 14, w: 40, h: 16, rx: 2, fill: '#9AE6B4'}, txt(264, 27, '6,0 V', {size: 11, bold: true, fill: '#14532D'}));
  out.push({t: 'circle', cx: 300, cy: 38, r: 6, fill: '#2459C9', o: 1}, {t: 'circle', cx: 318, cy: 38, r: 6, fill: '#D9481C', o: 1}, txt(300, 24, '−', {size: 13, bold: true, fill: '#FFFFFF'}), txt(318, 24, '+', {size: 13, bold: true, fill: '#FFFFFF'}));
  out.push({t: 'path', d: `M300 44 V60 H${cxC} V${top - 40}`, stroke: '#2459C9', w: 2.2}, {t: 'path', d: `M318 44 V66 H${cxA} V${top - 40}`, stroke: '#D9481C', w: 2.2});
  // electron: từ cực âm của nguồn xuống cathode, từ anode về cực dương; dòng càng lớn càng dày
  const feed = Math.round(1 + amp / 2.5);
  for (let i = 0; i < feed; i++) {
    const u = (t * 0.25 + i / feed) % 1;
    const [a, b] = [u * 110, u * 60];
    for (const [x, y] of [a < 16 ? [300, 44 + a] : [316 - a, 60], b < 38 ? [cxA - b, 66] : [318, 104 - b]]) out.push({t: 'circle', cx: x, cy: y, r: 5, fill: '#3F6FD8', stroke: '#1E3F8F', w: 0.8}, {t: 'line', x1: x - 2.6, y1: y, x2: x + 2.6, y2: y, stroke: '#FFFFFF', w: 1.5});
  }
  const pill = (x: number, y: number, s: string, plus: boolean): Shape[] => {
    const w = s.length > 3 ? 32 : 26;
    return [{t: 'rect', x: x - w / 2, y: y - 8.5, w, h: 17, rx: 8.5, fill: plus ? '#C2452A' : '#2F5FB8'}, txt(x, y + 4, s, {size: 11, bold: true, fill: '#FFFFFF', halo: false})];
  };
  if (L.kind === 'melt') {
    // thùng thép lót than (cathode), cryolite nóng chảy phát sáng, khối anode than chì
    out.push({t: 'rect', x: 130, y: 120, w: 300, h: 160, rx: 6, fill: '#3F3F46', grad: ['#52525B', '#27272A']}, {t: 'rect', x: 142, y: 128, w: 276, h: 140, rx: 4, fill: '#18181B'});
    out.push({t: 'rect', x: 150, y: 150, w: 260, h: 90, fill: '#F59E0B', grad: ['#FDBA74', '#F97316', '#EA580C'], gdir: 'v', o: 0.95});
    out.push({t: 'rect', x: 150, y: 240 - depositPx * 0.6, w: 260, h: 22 + depositPx * 0.6, fill: L.deposit!, grad: ['#EEF1F4', '#B8BEC6']}, txt(280, 257, 'Al lỏng, đáy là cathode than', {size: 11, bold: true}));
    out.push({t: 'rect', x: cxA - 18, y: top - 40, w: 36, h: 120, rx: 2, fill: '#3F3F46', grad: cylH('#52525B'), gdir: 'h'}, {t: 'path', d: `M${cxC} ${top - 40} V124`, stroke: '#2459C9', w: 4});
    out.push(...bubbles(cxA, 196, 50, t, gasN, 30, '#FFFFFF'), txt(160, 168, 'cryolite + Al₂O₃, 950 °C', {size: 11, fill: '#7C2D12', bold: true, anchor: 'start'}));
    // Al³⁺ xuống đáy, O²⁻ sang thanh than
    for (let i = 0; i < 3; i++) {
      const f = (t / 5 + i / 3) % 1;
      out.push(...pill(178 + i * 42, 188 + 36 * f, 'Al³⁺', true), ...pill(286 + 36 * f, 190 + i * 19, 'O²⁻', false));
    }
  } else {
    const liquid = cell === 'cuso4' ? mixHex(L.liquid, CHEM_COLOR.water, fade) : L.liquid;
    out.push(...beaker(280, top, 300, 184, liquid, 0.78));
    if (L.membrane) out.push({t: 'line', x1: 280, y1: top + 44, x2: 280, y2: top + 178, stroke: '#78716C', w: 2.4, dash: '6 4'}, txt(280, top + 34, 'màng ngăn', {size: 11, fill: '#57534E'}));
    out.push({t: 'rect', x: cxC - 7, y: top - 40, w: 14, h: 190, rx: 2, fill: '#57534E', grad: cylH('#6B6B6B'), gdir: 'h'}, {t: 'rect', x: cxA - 7, y: top - 40, w: 14, h: 190, rx: 2, fill: '#57534E', grad: cylH('#6B6B6B'), gdir: 'h'});
    // kim loại bám đều quanh phần nhúng, dày dần và sần lên
    if (L.deposit) {
      const k = 1 + depositPx / 5;
      out.push({t: 'rect', x: cxC - 7 - k, y: top + 50, w: 14 + 2 * k, h: 102 + k, rx: 3, fill: L.deposit, grad: cylH(L.deposit), gdir: 'h'});
      for (let i = 0; i < 18; i++) out.push({t: 'circle', cx: cxC + (i % 2 ? 1 : -1) * (6.4 + k), cy: top + 54 + i * 5.7, r: 1.2 + k * 0.32 * (1 + (i % 3) * 0.3), fill: L.deposit});
    }
    if (L.cGas || spent) out.push(...bubbles(cxC, top + 146, 100, t, gasN, 26, '#FFFFFF'));
    if (L.aGas) out.push(...bubbles(cxA, top + 146, 100, t + 0.4, gasN, 26, L.aGas));
    // ion dương về cathode, ion âm về anode, mỗi loại một hàng ngang
    for (let i = 0; i < 3; i++) {
      const f = (t / 6 + i / 3) % 1;
      // màng trao đổi cation: chỉ Na⁺ qua màng; Cl⁻ chạy trong ngăn anode
      const a0 = L.membrane ? 302 : cxC + 34;
      const plus = L.membrane ? 'Na⁺' : i < Math.ceil(3 * (1 - fade)) ? 'Cu²⁺' : 'H⁺';
      out.push(...pill(cxA - 32 - 86 * f, top + 60 + i * 40, plus, true), ...pill(a0 + (cxA - 32 - a0) * f, top + 80 + i * 40, L.membrane ? 'Cl⁻' : 'SO₄²⁻', false));
    }
  }
  out.push(txt(cxC - 12, top - 28, 'cathode (−)', {size: 12, fill: C.blue, bold: true, anchor: 'end'}), txt(cxA + 22, top - 28, 'anode (+)', {size: 12, fill: C.red, bold: true, anchor: 'start'}));
  return out;
}

// ================================================================== thử màu ngọn lửa
/** Đèn Bunsen ngọn lửa nhuộm màu `tint`, que nichrome có hạt muối nhúng vào mép ngọn lửa. */
export function flameTest(tint: string, inner: string, t: number): Shape[] {
  const base = 304;
  const mouth = bunsenTop(base);
  const out: Shape[] = [...bunsen(280, base, t, tint, 150)];
  // que thủy tinh cầm tay + dây nichrome uốn vòng, hạt muối trắng ở vòng
  out.push({t: 'line', x1: 470, y1: 196, x2: 360, y2: 150, stroke: '#D6E4F0', w: 7}, {t: 'line', x1: 470, y1: 196, x2: 360, y2: 150, stroke: '#9FB8D0', w: 1.2});
  out.push({t: 'line', x1: 362, y1: 151, x2: 300, y2: mouth - 46, stroke: '#9CA3AF', w: 1.6}, {t: 'circle', cx: 296, cy: mouth - 48, r: 5, stroke: '#9CA3AF', w: 1.6}, {t: 'circle', cx: 296, cy: mouth - 48, r: 3, fill: '#F5F5F4', o: 1});
  out.push({t: 'circle', cx: 290, cy: mouth - 54, r: 10, fill: inner, o: 0.35});
  out.push(txt(420, 214, 'dây nichrome + muối', {size: 10.5, fill: '#57534E'}), txt(200, base - 30, 'đèn Bunsen', {size: 10.5, fill: '#57534E'}));
  return out;
}
