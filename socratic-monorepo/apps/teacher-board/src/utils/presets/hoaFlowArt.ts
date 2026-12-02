import type {ProcessItem, Shape} from './types';
import {flowArrow, labelItem, molecule, shapeItem} from './bioKit';
import {beaker, flame, shadeHex} from './sceneKit';

/** Hình thiết bị và phân tử của ba chuỗi bước Hóa (sản xuất H₂SO₄, cộng HBr vào propene, quy trình nghiên cứu). Mã vật giữ như cũ. */

const cap = (x: number, y: number, s: string, fill = '#44403C', size = 11, bold = false): Shape => ({t: 'text', x, y, s, size, fill, bold});
const txt = (id: string, label: string, frames: ProcessItem['frames'], fill = '#1C1917'): ProcessItem => ({id, kind: 'text', fill, label, frames});

// ================================================================== sản xuất sulfuric acid
/** Lò đốt lưu huỳnh xây gạch: buồng lửa, phễu nạp S vàng, ống khí ra. Gốc ở góc trái trên của thân lò. */
const furnace = (): Shape[] => {
  const out: Shape[] = [{t: 'rect', x: 0, y: 0, w: 110, h: 84, rx: 4, fill: '#B5653F', grad: ['#C97A50', '#9A4F2E'], stroke: '#6B3420', sw: 1.4}];
  for (let y = 10; y < 84; y += 10) out.push({t: 'line', x1: 0, y1: y, x2: 110, y2: y, stroke: '#7A3B22', w: 0.7, o: 0.7});
  for (let y = 0; y < 84; y += 10) for (let x = (y / 10) % 2 ? 10 : 0; x < 110; x += 20) out.push({t: 'line', x1: x, y1: y, x2: x, y2: y + 10, stroke: '#7A3B22', w: 0.7, o: 0.7});
  out.push({t: 'rect', x: 24, y: 34, w: 62, h: 40, rx: 6, fill: '#2B1A12'}, ...flame(55, 72, 30, '#2F6FD6', '#BFE3FF'), {t: 'path', d: 'M40 72 Q55 66 70 72 Z', fill: '#E3C33A'});
  out.push({t: 'poly', pts: [[-6, -22], [26, -22], [16, 0], [4, 0]], fill: '#9CA3AF', stroke: '#4B5563', w: 1, close: true}, {t: 'path', d: 'M2 -22 Q11 -30 20 -22 Z', fill: '#E3C33A'});
  out.push({t: 'rect', x: 80, y: -26, w: 14, h: 26, fill: '#6B7280', grad: ['#4B5563', '#9CA3AF', '#4B5563'], gdir: 'h'});
  return out;
};
/** Tháp thép hình trụ (chuyển sắc kim loại), gốc ở góc trái trên. */
const tower = (w: number, h: number, inner: Shape[]): Shape[] => [
  {t: 'rect', x: 0, y: 0, w, h, rx: w / 2.6, fill: '#B8C0CA', grad: ['#7C8794', '#E3E8EE', '#AEB7C2', '#6B7683'], gdir: 'h', stroke: '#4B5563', sw: 1.4},
  ...inner,
];
/** Tháp tiếp xúc: 4 tầng xúc tác V₂O₅ (hạt nâu cam) xen ống trao đổi nhiệt. */
const converter = (): Shape[] =>
  tower(100, 150, [
    ...[22, 54, 86, 118].flatMap((y) => [
      {t: 'rect', x: 10, y, w: 80, h: 14, rx: 3, fill: '#B9692A', grad: ['#D58A45', '#9A5420'], stroke: '#6B3A14', sw: 0.8} as Shape,
      ...Array.from({length: 9}, (_, i) => ({t: 'circle', cx: 16 + i * 8.5, cy: y + 7, r: 2.4, fill: '#E9A562', o: 1}) as Shape),
      {t: 'path', d: `M10 ${y + 22} H90`, stroke: '#7C8794', w: 2, dash: '6 3'} as Shape,
    ]),
  ]);
/** Tháp hấp thụ: lớp đệm vòng sứ, vòi phun H₂SO₄ 98 % ở đỉnh, oleum đọng ở đáy. */
const absorber = (): Shape[] =>
  tower(92, 150, [
    {t: 'rect', x: 10, y: 34, w: 72, h: 86, rx: 4, fill: '#E8EEF4', o: 0.9},
    ...Array.from({length: 24}, (_, i) => ({t: 'circle', cx: 20 + (i % 6) * 10.5, cy: 44 + Math.floor(i / 6) * 20, r: 4.2, stroke: '#94A3B8', w: 1.6}) as Shape),
    {t: 'line', x1: 46, y1: -12, x2: 46, y2: 22, stroke: '#4B5563', w: 3},
    ...[-16, -6, 6, 16].map((dx) => ({t: 'line', x1: 46, y1: 22, x2: 46 + dx, y2: 32, stroke: '#60A5FA', w: 1.2, dash: '2 2'}) as Shape),
    {t: 'rect', x: 10, y: 124, w: 72, h: 18, rx: 3, fill: '#E6E0B8', o: 0.95},
  ]);
/** Bể pha loãng: thùng có chất lỏng sánh, ống nước vào, ống sản phẩm ra. */
const diluter = (): Shape[] => [
  {t: 'rect', x: 0, y: 0, w: 100, h: 84, rx: 8, fill: '#C9D1DA', grad: ['#9AA5B1', '#E5E9EE', '#9AA5B1'], gdir: 'h', stroke: '#4B5563', sw: 1.4},
  {t: 'rect', x: 8, y: 30, w: 84, h: 48, rx: 4, fill: '#F2F0E1', grad: ['#FBFAF0', '#E6E1C2'], o: 0.95},
  {t: 'path', d: 'M64 -18 V10', stroke: '#3B82F6', w: 4},
  cap(80, -10, 'H₂O', '#1D4ED8', 10.5, true),
];
export function industrialItems(): ProcessItem[] {
  const pipe = (d: string): Shape[] => [{t: 'path', d, stroke: '#6B7280', w: 7}, {t: 'path', d, stroke: '#D1D5DB', w: 3}];
  return [
    shapeItem('pipes', pipe('M107 94 V66 H200 V90'), [{at: 0, x: 0, y: 0}]),
    shapeItem('pipe2', pipe('M262 90 V66 H378 V90'), [{at: 1, x: 0, y: 0}]),
    shapeItem('pipe3', pipe('M420 240 V268 H580 V202'), [{at: 2, x: 0, y: 0}]),
    shapeItem('furnace', furnace(), [{at: 0, x: 20, y: 120}], {label: 'Lò đốt S', lx: 55, ly: 104, fill: '#7A3B22'}),
    shapeItem('conv', converter(), [{at: 1, x: 182, y: 90}], {label: 'Tháp tiếp xúc V₂O₅ 450 °C', lx: 50, ly: 162, fill: '#7A3B14', size: 11}),
    shapeItem('abs', absorber(), [{at: 2, x: 352, y: 90}], {label: 'Tháp hấp thụ H₂SO₄ 98 %', lx: 46, ly: 162, fill: '#1E40AF', size: 11}),
    shapeItem('dil', diluter(), [{at: 3, x: 530, y: 118}], {label: 'Pha loãng với nước', lx: 50, ly: 102, fill: '#5B21B6', size: 11}),
    shapeItem('recycle', [...flowArrow(0, 0, -250, 0, '#16A34A', -26), cap(-125, -34, 'SO₂ chưa phản ứng quay lại tháp tiếp xúc', '#15803D', 10.5)], [{at: 4, x: 480, y: 64}]),
    {id: 'gas', kind: 'pill', w: 84, h: 26, fill: '#FCA5A5', stroke: '#B91C1C', label: 'SO₂', frames: [{at: 0, x: 112, y: 76}, {at: 1, x: 272, y: 76, label: 'SO₃'}, {at: 2, x: 446, y: 150, label: 'oleum'}, {at: 3, x: 538, y: 234, label: 'H₂SO₄ đặc'}, {at: 4, x: 538, y: 234, label: 'H₂SO₄ 98 %', fill: '#BBF7D0'}]},
    txt('note', 'S + O₂ → SO₂', [{at: 0, x: 20, y: 26, label: 'S + O₂ → SO₂ (lò đốt, không khí khô)'}, {at: 1, x: 20, y: 26, label: '2SO₂ + O₂ ⇌ 2SO₃  ΔH < 0, V₂O₅, 450–500 °C'}, {at: 2, x: 20, y: 26, label: 'SO₃ + H₂SO₄ (98 %) → H₂SO₄·nSO₃ (oleum)'}, {at: 3, x: 20, y: 26, label: 'H₂SO₄·nSO₃ + nH₂O → (n + 1)H₂SO₄'}, {at: 4, x: 20, y: 26, label: 'thu H₂SO₄ 98 %, tuần hoàn SO₂ dư'}], '#9A3412'),
  ];
}

// ================================================================== cộng HBr vào propene
/** Thêm các H quanh nguyên tử `at`. */
function withH(atoms: [string, number, number, string?][], bonds: [number, number, number][], at: number, pos: [number, number][]) {
  for (const [x, y] of pos) {
    atoms.push(['H', x, y]);
    bonds.push([at, atoms.length - 1, 1]);
  }
}
/** Khung ba C: C1 (−32, 8), C2 (0, −6), C3 (32, 8). propene CH₂=CH–CH₃ (C1 là CH₂), cation bậc II / I, 2- và 1-bromopropane, đủ H. */
export function c3(kind: 'propene' | 'cat2' | 'cat1' | 'br2' | 'br1'): Shape[] {
  const atoms: [string, number, number, string?][] = [['C', -32, 8], ['C', 0, -6, kind === 'cat2' ? '+' : undefined], ['C', 32, 8, kind === 'cat1' ? '+' : undefined]];
  const bonds: [number, number, number][] = [[0, 1, kind === 'propene' ? 2 : 1], [1, 2, 1]];
  withH(atoms, bonds, 0, kind === 'propene' ? [[-50, -4], [-44, 28]] : [[-52, -2], [-44, 28], [-28, 30]]);
  if (kind === 'br2') {
    atoms.push(['Br', 0, -38]);
    bonds.push([1, atoms.length - 1, 1]);
    withH(atoms, bonds, 1, [[6, 16]]);
  } else withH(atoms, bonds, 1, kind === 'propene' || kind === 'cat2' ? [[18, -24]] : [[-12, -26], [12, -26]]);
  if (kind === 'br1') {
    atoms.push(['Br', 60, 0]);
    bonds.push([2, atoms.length - 1, 1]);
    withH(atoms, bonds, 2, [[36, 30], [28, -14]]);
  } else withH(atoms, bonds, 2, kind === 'cat1' ? [[50, 0], [36, 30]] : [[52, 0], [40, 28], [26, 30]]);
  return molecule(atoms, bonds);
}
/** Giản đồ năng lượng hai đường: qua cation bậc II (thấp) và bậc I (cao). Gốc ở gốc trục. */
const energy = (): Shape[] => {
  const W = 150;
  const H = 90;
  const path = (peak: number, mid: number) => `M0 -30 C20 -30 24 ${-peak} 40 ${-peak} C56 ${-peak} 60 ${-mid} 75 ${-mid} C90 ${-mid} 94 ${-peak + 14} 108 ${-peak + 14} C122 ${-peak + 14} 128 -10 ${W} -10`;
  return [
    {t: 'line', x1: 0, y1: 0, x2: 0, y2: -H, stroke: '#57534E', w: 1.2, arrow: true},
    {t: 'line', x1: 0, y1: 0, x2: W + 6, y2: 0, stroke: '#57534E', w: 1.2},
    {t: 'path', d: path(84, 66), stroke: '#DC2626', w: 2, dash: '5 3'},
    {t: 'path', d: path(62, 46), stroke: '#16A34A', w: 2.4},
    cap(10, -H - 4, 'E', '#57534E', 10, true),
    cap(W / 2, 14, 'tiến trình phản ứng', '#57534E', 10),
    {t: 'text', x: W + 6, y: -60, s: 'qua bậc I', size: 10, fill: '#B91C1C', anchor: 'start'},
    {t: 'text', x: W + 6, y: -38, s: 'qua bậc II', size: 10, fill: '#15803D', anchor: 'start'},
  ];
};
export function organicItems(): ProcessItem[] {
  return [
    txt('main', 'CH₃–CH=CH₂ + H–Br', [{at: 0, x: 320, y: 34}, {at: 1, x: 320, y: 34, label: 'CH₃–CH=CH₂ + H⁺ + Br⁻'}, {at: 2, x: 320, y: 34, label: 'CH₃–C⁺H–CH₃  (bậc II, bền hơn)'}, {at: 3, x: 320, y: 34, label: 'CH₃–CHBr–CH₃  (2-bromopropane)'}, {at: 4, x: 320, y: 34, label: 'H vào C nhiều H, Br vào C ít H'}]),
    shapeItem('reactants', [...c3('propene'), ...molecule([['H', 112, 4], ['Br', 138, 4]], [[0, 1, 1]]), cap(0, 54, 'propene: liên kết π giàu electron', '#44403C', 10.5), cap(126, 34, 'H–Br', '#44403C', 10.5)], [{at: 0, x: 260, y: 116, scale: 1.3}, {at: 1, x: 260, y: 116, o: 0, scale: 1.3}]),
    shapeItem('major', c3('cat2'), [{at: 1, x: 180, y: 116, scale: 1.3}, {at: 3, x: 180, y: 116, scale: 1.3, label: '2-bromopropane (chính)', shapes: c3('br2')}], {label: 'cation bậc II', lx: 0, ly: 56, fill: '#166534', size: 10}),
    shapeItem('minor', c3('cat1'), [{at: 1, x: 460, y: 116, scale: 1.3}, {at: 3, x: 460, y: 116, scale: 1.3, o: 0.3, label: '1-bromopropane (phụ)', shapes: c3('br1')}], {label: 'cation bậc I (kém bền)', lx: 0, ly: 56, fill: '#991B1B', size: 10}),
    shapeItem('hplus', [...flowArrow(-30, -30, -36, -6, '#B91C1C', 6), cap(-30, -38, 'H⁺ vào C1', '#B91C1C', 10.5, true)], [{at: 1, x: 180, y: 116, scale: 1.3}, {at: 3, x: 180, y: 116, scale: 1.3, o: 0}]),
    shapeItem('hplus2', [...flowArrow(4, -40, 2, -16, '#B91C1C', 6), cap(4, -48, 'H⁺ vào C2', '#B91C1C', 10.5, true)], [{at: 1, x: 460, y: 116, scale: 1.3}, {at: 3, x: 460, y: 116, scale: 1.3, o: 0}]),
    shapeItem('brminus', [...molecule([['Br', 0, 0, '−']]), ...flowArrow(14, 6, 74, 30, '#9A3412', -8)], [{at: 2, x: 96, y: 72}, {at: 3, x: 96, y: 72, o: 0}]),
    shapeItem('energy', energy(), [{at: 2, x: 250, y: 256}, {at: 3, x: 250, y: 256, o: 0}]),
    txt('arrow-major', '→ sản phẩm chính ~ 90 %', [{at: 3, x: 110, y: 250}], '#166534'),
    txt('arrow-minor', '→ 1-bromopropane (phụ)', [{at: 3, x: 380, y: 250, o: 0.4}], '#991B1B'),
    labelItem('rule', 'H⁺ cộng vào C1 (nhiều H) → cation bậc II', [{at: 4, x: 320, y: 272}], '#166534', {size: 12}),
  ];
}

// ================================================================== quy trình nghiên cứu
/** Thẻ bước nghiên cứu: nền giấy, dải màu bên trái, biểu tượng, tên bước. Gốc ở góc trái trên. */
const card = (color: string, title: string, icon: Shape[]): Shape[] => [
  {t: 'rect', x: 2, y: 4, w: 170, h: 72, rx: 12, fill: '#1D1B16', o: 0.08},
  {t: 'rect', x: 0, y: 0, w: 170, h: 72, rx: 12, fill: '#FFFFFF', stroke: shadeHex(color, -0.25), sw: 1.4},
  {t: 'rect', x: 0, y: 0, w: 8, h: 72, rx: 4, fill: color},
  ...icon,
  ...title.split('|').map((ln, i, all) => ({t: 'text', x: 74, y: 41 + (i - (all.length - 1) / 2) * 16, s: ln, size: 12.5, anchor: 'start', fill: '#1C1917', bold: true}) as Shape),
];
const ICONS: Shape[][] = [
  // đặt vấn đề: kính lúp trên cốc có viên sủi
  [...beaker(36, 18, 34, 42, '#DCEBF8', 0.7), ...[0, 1, 2].map((i) => ({t: 'circle', cx: 32 + i * 5, cy: 48 - i * 8, r: 1.8, stroke: '#60A5FA', w: 1, fill: '#FFFFFF', o: 0.8}) as Shape), {t: 'circle', cx: 52, cy: 28, r: 9, stroke: '#57534E', w: 2.4, fill: '#FFFFFF', o: 0.5}, {t: 'line', x1: 58, y1: 34, x2: 64, y2: 41, stroke: '#57534E', w: 3}],
  // giả thuyết: bóng đèn
  [{t: 'circle', cx: 38, cy: 30, r: 14, fill: '#FDE68A', stroke: '#B45309', w: 1.4}, {t: 'rect', x: 32, y: 43, w: 12, h: 10, rx: 2, fill: '#9CA3AF'}, {t: 'path', d: 'M33 32 l3 -6 l3 6 l3 -6 l3 6', stroke: '#B45309', w: 1.2}, ...[-1, 1].map((sg) => ({t: 'line', x1: 38 + sg * 20, y1: 22, x2: 38 + sg * 26, y2: 17, stroke: '#F59E0B', w: 1.6}) as Shape)],
  // thiết kế: cốc trên đèn + nhiệt kế
  [...beaker(34, 14, 30, 34, '#BFDBFE', 0.6), {t: 'rect', x: 44, y: 8, w: 4, h: 38, rx: 2, fill: '#FFFFFF', stroke: '#6B7280', sw: 0.8}, {t: 'rect', x: 45, y: 30, w: 2, h: 16, fill: '#DC2626'}, ...flame(34, 64, 13, '#2F6FD6', '#BFE3FF')],
  // thu thập dữ liệu: bảng số liệu
  [{t: 'rect', x: 16, y: 14, w: 44, h: 46, rx: 3, fill: '#FFFFFF', stroke: '#57534E', sw: 1.2}, ...[26, 37, 48].map((y) => ({t: 'line', x1: 16, y1: y, x2: 60, y2: y, stroke: '#A8A29E', w: 0.9}) as Shape), {t: 'line', x1: 32, y1: 14, x2: 32, y2: 60, stroke: '#A8A29E', w: 0.9}, {t: 'line', x1: 46, y1: 14, x2: 46, y2: 60, stroke: '#A8A29E', w: 0.9}],
  // phân tích: thời gian tan giảm khi nhiệt độ tăng
  [{t: 'line', x1: 18, y1: 58, x2: 62, y2: 58, stroke: '#57534E', w: 1.2}, {t: 'line', x1: 18, y1: 58, x2: 18, y2: 14, stroke: '#57534E', w: 1.2}, {t: 'path', d: 'M22 20 Q32 46 58 52', stroke: '#16A34A', w: 2.2}, ...[[24, 24], [33, 38], [44, 46], [56, 51]].map(([x, y]) => ({t: 'circle', cx: x, cy: y, r: 2.4, fill: '#16A34A', o: 1}) as Shape)],
  // trình bày: trang báo cáo
  [{t: 'path', d: 'M20 12 H50 L60 22 V62 H20 Z', fill: '#FFFFFF', stroke: '#57534E', w: 1.2}, {t: 'path', d: 'M50 12 V22 H60', stroke: '#57534E', w: 1}, ...[30, 38, 46, 54].map((y) => ({t: 'line', x1: 26, y1: y, x2: 54, y2: y, stroke: '#A8A29E', w: 1.2}) as Shape)],
];
export function scienceItems(): ProcessItem[] {
  const steps: [string, string, string, number, number][] = [
    ['s0', '#2563EB', 'Đặt vấn đề', 30, 40],
    ['s1', '#4F46E5', 'Giả thuyết', 235, 40],
    ['s2', '#D97706', 'Thiết kế|thí nghiệm', 440, 40],
    ['s3', '#EA580C', 'Thu thập|dữ liệu', 440, 170],
    ['s4', '#16A34A', 'Phân tích,|kết luận', 235, 170],
    ['s5', '#C026D3', 'Trình bày,|công bố', 30, 170],
  ];
  return [
    shapeItem('flow', [...flowArrow(204, 76, 231, 76), ...flowArrow(409, 76, 436, 76), ...flowArrow(525, 116, 525, 166), ...flowArrow(436, 206, 409, 206), ...flowArrow(231, 206, 204, 206), ...flowArrow(115, 166, 115, 118, '#A8A29E', 0, 1.4)], [{at: 0, x: 0, y: 0, o: 0.8}]),
    ...steps.map(([id, color, title, x, y], i) => shapeItem(id, card(color, title, ICONS[i]), [{at: i, x, y}])),
    txt('cur', '▲', [{at: 0, x: 108, y: 132}, {at: 1, x: 313, y: 132}, {at: 2, x: 518, y: 132}, {at: 3, x: 518, y: 262}, {at: 4, x: 313, y: 262}, {at: 5, x: 108, y: 262}], '#B91C1C'),
    txt('loop', 'kết quả mới → câu hỏi mới', [{at: 5, x: 126, y: 146}], '#78716C'),
  ];
}
