import type {ProcessItem, Shape} from './types';
import {atp, bacterium, cell, ellD, flowArrow, labelItem, molecule, shapeItem, shiftAll, strand} from './bioKit';
import {flame, shadeHex} from './sceneKit';

/**
 * Hình của bốn chuỗi bước Sinh (đường phân – lên men, biến thái côn trùng, nguồn gốc sự sống, chu trình nitrogen):
 * phân tử bi – que đúng công thức, sinh vật vẽ đúng hình (sâu có đốt, nhộng treo, bướm có gân cánh, châu chấu chân sau to),
 * dụng cụ Miller–Urey, nốt sần rễ cây họ Đậu… Mọi vật giữ nguyên mã cũ (test và hướng dẫn dựa vào mã).
 */

const cap = (x: number, y: number, s: string, fill = '#44403C', size = 11, bold = false): Shape => ({t: 'text', x, y, s, size, fill, bold});

// ================================================================== đường phân và lên men
/** Glucose dạng vòng pyranose: 5 C + 1 O trong vòng, C6 (CH₂OH) nhánh ngoài; gốc ở tâm vòng. */
const glucose = (): Shape[] => {
  const v = Array.from({length: 6}, (_, i) => [Math.round(Math.cos(-Math.PI / 6 + (i * Math.PI) / 3) * 22), Math.round(Math.sin(-Math.PI / 6 + (i * Math.PI) / 3) * 22)] as [number, number]);
  // v[0] phải trên = O vòng; v[1..5] = C1..C5 theo chiều kim đồng hồ; C6 nối C5 (v[5])
  const atoms: [string, number, number, string?][] = [['O', ...v[0]], ['C', ...v[1]], ['C', ...v[2]], ['C', ...v[3]], ['C', ...v[4]], ['C', ...v[5]], ['C', v[5][0] - 4, v[5][1] - 26], ['O', v[1][0] + 22, v[1][1] + 6], ['O', v[2][0], v[2][1] + 22], ['O', v[3][0] - 22, v[3][1] + 6], ['O', v[4][0] - 22, v[4][1] - 6], ['O', v[5][0] + 14, v[5][1] - 40]];
  return molecule(atoms, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 0, 1], [5, 6, 1], [1, 7, 1], [2, 8, 1], [3, 9, 1], [4, 10, 1], [6, 11, 1]]);
};
/** Pyruvate CH₃–CO–COO⁻. */
const pyruvate = (): Shape[] => molecule([['C', -22, 0], ['C', 0, 0], ['C', 22, 0], ['O', 0, -22], ['O', 36, -14], ['O', 36, 14, '−']], [[0, 1, 1], [1, 2, 1], [1, 3, 2], [2, 4, 2], [2, 5, 1]]);
/** Lactate CH₃–CH(OH)–COO⁻. */
const lactate = (): Shape[] => molecule([['C', -22, 0], ['C', 0, 0], ['C', 22, 0], ['O', 0, -22], ['H', 10, -32], ['O', 36, -14], ['O', 36, 14, '−']], [[0, 1, 1], [1, 2, 1], [1, 3, 1], [3, 4, 1], [2, 5, 2], [2, 6, 1]]);
/** Ethanol CH₃–CH₂–OH và CO₂ (O=C=O) tách riêng. */
const ethanolCO2 = (): Shape[] => [
  ...molecule([['C', -30, 0], ['C', -8, 0], ['O', 12, -10], ['H', 24, -4]], [[0, 1, 1], [1, 2, 1], [2, 3, 1]]),
  ...molecule([['O', 52, -2], ['C', 70, -2], ['O', 88, -2]], [[0, 1, 2], [1, 2, 2]]),
];
const atpRow = (n: number, spent = false): Shape[] => Array.from({length: n}, (_, i) => shiftAll(atp(spent ? 2 : 3, 1.1), i * 58, 0)).flat();

export function metabolismItems(): ProcessItem[] {
  return [
    shapeItem('cyto', [
      {t: 'rect', x: -306, y: -128, w: 612, h: 252, rx: 40, fill: '#FBF3DC', grad: ['#FFFBEF', '#F6EACB'], gdir: 'r', stroke: '#C9A55A', sw: 2.4},
      {t: 'text', x: 290, y: -108, s: 'tế bào chất (không cần O₂)', size: 11, fill: '#8A6A2A', anchor: 'end'},
    ], [{at: 0, x: 320, y: 140}]),
    shapeItem('glu', glucose(), [{at: 0, x: 92, y: 140}, {at: 1, x: 92, y: 140, o: 0.25}], {label: 'Glucose (6C)', lx: 0, ly: 64, fill: '#92400E'}),
    shapeItem('atp-in', [...atpRow(2, true), cap(56, -14, '2 ATP → 2 ADP (hoạt hóa)', '#B45309', 10.5)], [{at: 0, x: 40, y: 50}, {at: 2, x: 40, y: 50, o: 0}]),
    shapeItem('arr1', [...flowArrow(0, 0, 76, -46, '#78716C', -8), ...flowArrow(0, 0, 76, 46, '#78716C', 8)], [{at: 1, x: 140, y: 140}]),
    labelItem('atp', '2 ATP dùng · 4 ATP tạo', [{at: 1, x: 190, y: 266}], '#B45309'),
    shapeItem('atp-out', atpRow(4), [{at: 1, x: 70, y: 232}, {at: 2, x: 70, y: 232, o: 0.35}]),
    shapeItem('pyr1', pyruvate(), [{at: 1, x: 255, y: 90}], {label: 'Pyruvate (3C)', lx: 0, ly: 36, fill: '#166534'}),
    shapeItem('pyr2', pyruvate(), [{at: 1, x: 255, y: 190}], {label: 'Pyruvate (3C)', lx: 0, ly: 36, fill: '#166534'}),
    labelItem('nadh', '2 NADH', [{at: 1, x: 372, y: 146}, {at: 2, x: 372, y: 146, label: 'NADH → NAD⁺'}], '#6D28D9', {size: 13}),
    shapeItem('recycle', [{t: 'path', d: 'M-34 0 A34 14 0 1 1 30 6', stroke: '#6D28D9', w: 1.8, dash: '5 4'}, {t: 'poly', pts: [[30, 6], [22, 0], [22, 10]], fill: '#6D28D9', close: true}, cap(0, 30, 'NAD⁺ quay lại đường phân', '#6D28D9', 10.5)], [{at: 2, x: 372, y: 142}]),
    shapeItem('arr2', flowArrow(0, 0, 84, -6, '#BE185D', 0), [{at: 3, x: 316, y: 88}]),
    shapeItem('lac', [...lactate(), cap(10, 40, 'Lactate (lactic)', '#9D174D', 12, true), ...shiftAll(bacterium(56, 16, {seed: 2}), 110, -2), ...shiftAll(bacterium(56, 16, {seed: 4}), 128, 18), cap(118, 46, 'vi khuẩn lactic', '#57534E', 10)], [{at: 3, x: 450, y: 82}]),
    shapeItem('arr3', flowArrow(0, 0, 84, 6, '#6D28D9', 0), [{at: 4, x: 316, y: 190}]),
    shapeItem('eth', [
      ...ethanolCO2(), cap(-8, 30, 'Ethanol', '#5B21B6', 12, true), cap(70, 22, 'CO₂', '#5B21B6', 12, true),
      ...[0, 1, 2].map((i) => ({t: 'circle', cx: 72 + i * 7, cy: -24 - i * 10, r: 3 + i, stroke: '#7C8A9A', w: 1, fill: '#FFFFFF', o: 0.7}) as Shape),
      {t: 'path', d: ellD(140, 0, 20, 15), fill: '#F5E6B8', grad: ['#FFF6D8', '#E8CF8A'], gdir: 'r', stroke: '#A98A3E', w: 1.2},
      {t: 'path', d: ellD(162, -12, 9, 7), fill: '#F5E6B8', stroke: '#A98A3E', w: 1},
      {t: 'circle', cx: 136, cy: 2, r: 4, fill: '#C4A35A', o: 0.8},
      cap(146, 34, 'nấm men', '#57534E', 10),
    ], [{at: 4, x: 448, y: 196}]),
    labelItem('net', 'thu thuần 2 ATP / glucose', [{at: 2, x: 480, y: 258}], '#166534', {size: 12}),
  ];
}

// ================================================================== biến thái côn trùng
const leaf = (w: number): Shape[] => [
  {t: 'path', d: `M${-w / 2} 0 C${-w / 4} ${-w * 0.32} ${w / 4} ${-w * 0.32} ${w / 2} 0 C${w / 4} ${w * 0.32} ${-w / 4} ${w * 0.32} ${-w / 2} 0 Z`, fill: '#6BAF4E', grad: ['#8FCB6A', '#4E8D36'], gdir: 'v', stroke: '#3B6E27', w: 1},
  {t: 'line', x1: -w / 2, y1: 0, x2: w / 2, y2: 0, stroke: '#3B6E27', w: 1.2},
];
const eggs = (): Shape[] => [...leaf(110), ...[[-18, -6], [-6, -9], [6, -6], [-12, 4], [0, 2], [12, 5]].map(([x, y]) => ({t: 'circle', cx: x, cy: y, r: 5, fill: '#F6E7A6', stroke: '#C9AE5C', w: 0.8}) as Shape)];
/** Sâu (ấu trùng) bò ngang: 11 đốt, đầu sẫm có mắt đơn, chân thật ở 3 đốt ngực, chân giả ở đốt bụng. */
const caterpillar = (len = 110): Shape[] => {
  const out: Shape[] = [];
  const n = 11;
  for (let i = n - 1; i >= 0; i--) {
    const x = -len / 2 + (i * len) / (n - 1);
    const y = Math.sin(i * 0.8) * 3;
    const r = i === n - 1 ? 9 : 10 - Math.abs(i - 5) * 0.25;
    if (i < n - 1 && i % 1 === 0) out.push({t: 'line', x1: x, y1: y + r - 2, x2: x - 1, y2: y + r + 5, stroke: '#3E6B22', w: i > 6 ? 2.4 : 1.6});
    out.push({t: 'circle', cx: x, cy: y, r, fill: i === n - 1 ? '#3D5A1E' : '#8BC34A', stroke: '#4E7A25', w: 0.9, o: 1});
    if (i < n - 1) out.push({t: 'circle', cx: x, cy: y - 4, r: 1.8, fill: '#F4E04D', o: 1}, {t: 'circle', cx: x + 2, cy: y + 2, r: 1.2, fill: '#1F2937', o: 0.8});
  }
  out.push({t: 'circle', cx: len / 2 + 4, cy: Math.sin(10 * 0.8) * 3 - 2, r: 1.6, fill: '#FFFFFF', o: 1});
  return out;
};
/** Nhộng (kén) treo dưới cành bằng sợi tơ. */
const pupa = (): Shape[] => [
  {t: 'line', x1: -50, y1: -44, x2: 50, y2: -44, stroke: '#7A5534', w: 5},
  {t: 'line', x1: 0, y1: -44, x2: 0, y2: -34, stroke: '#D6D3D1', w: 1.4},
  {t: 'path', d: 'M0 -34 C16 -30 18 0 10 18 C6 28 -6 28 -10 18 C-18 0 -16 -30 0 -34 Z', fill: '#9DB86A', grad: ['#7F9A4E', '#C5D98F', '#7F9A4E'], gdir: 'h', stroke: '#5C7233', w: 1.2},
  ...[-22, -12, -2, 8].map((y) => ({t: 'path', d: `M-13 ${y} Q0 ${y + 4} 13 ${y}`, stroke: '#5C7233', w: 0.8, o: 0.7}) as Shape),
  {t: 'circle', cx: -5, cy: -26, r: 1.6, fill: '#E8C547', o: 1},
  {t: 'circle', cx: 5, cy: -26, r: 1.6, fill: '#E8C547', o: 1},
];
/** Bướm đậu nhìn từ trên: cánh trước lớn, cánh sau nhỏ, gân đen, mép đen chấm trắng (kiểu bướm vua). */
const butterfly = (): Shape[] => {
  const out: Shape[] = [];
  for (const s of [-1, 1]) {
    const fw = `M0 -4 C${s * 18} -40 ${s * 60} -46 ${s * 62} -28 C${s * 62} -10 ${s * 30} 0 0 2 Z`;
    const hw = `M0 2 C${s * 28} 4 ${s * 50} 14 ${s * 44} 32 C${s * 34} 44 ${s * 10} 30 0 8 Z`;
    out.push({t: 'path', d: hw, fill: '#E8861C', grad: ['#F6A63A', '#D8701A'], gdir: 'r', stroke: '#1F1A17', w: 3});
    out.push({t: 'path', d: fw, fill: '#EE8E1F', grad: ['#F9B24A', '#DC6F12'], gdir: 'r', stroke: '#1F1A17', w: 3});
    for (const [a, b] of [[0.3, -30], [0.55, -34], [0.75, -26], [0.5, -10]] as [number, number][]) out.push({t: 'line', x1: 0, y1: -2, x2: s * 62 * a, y2: b, stroke: '#1F1A17', w: 1.2});
    for (const [a, b] of [[0.5, 14], [0.7, 26]] as [number, number][]) out.push({t: 'line', x1: 0, y1: 4, x2: s * 48 * a, y2: b, stroke: '#1F1A17', w: 1.2});
    for (const k of [0.6, 0.75, 0.9]) out.push({t: 'circle', cx: s * 62 * k, cy: -36 + k * 6, r: 1.4, fill: '#FFFFFF', o: 1});
  }
  out.push({t: 'path', d: ellD(0, 4, 3.4, 20), fill: '#1F1A17'}, {t: 'circle', cx: 0, cy: -18, r: 4, fill: '#1F1A17', o: 1});
  out.push({t: 'path', d: 'M-1 -21 Q-8 -36 -12 -40', stroke: '#1F1A17', w: 1.2}, {t: 'path', d: 'M1 -21 Q8 -36 12 -40', stroke: '#1F1A17', w: 1.2});
  return out;
};
/** Châu chấu nhìn nghiêng: đầu, ngực, bụng có đốt, chân sau to gập; `wings` = cánh trưởng thành (con non không có). */
const grasshopper = (k = 1, wings = true): Shape[] => {
  const out: Shape[] = [
    {t: 'path', d: `M${-30 * k} 0 C${-30 * k} ${-6 * k} ${20 * k} ${-9 * k} ${30 * k} ${-4 * k} L${30 * k} ${4 * k} C${20 * k} ${8 * k} ${-30 * k} ${6 * k} ${-30 * k} 0 Z`, fill: '#8DAA3C', grad: ['#A9C45A', '#6E8A2A'], gdir: 'v', stroke: '#4F6620', w: 1},
    {t: 'path', d: ellD(34 * k, -2 * k, 7 * k, 7 * k), fill: '#7E9A34', stroke: '#4F6620', w: 1},
    {t: 'circle', cx: 37 * k, cy: -4 * k, r: 2 * k, fill: '#2B2823', o: 1},
    {t: 'path', d: `M${38 * k} ${-8 * k} Q${50 * k} ${-26 * k} ${64 * k} ${-30 * k}`, stroke: '#4F6620', w: 1},
    {t: 'poly', pts: [[-4 * k, 0], [-22 * k, -18 * k], [-34 * k, 8 * k]], stroke: '#5C7826', w: 3.2 * k, close: false},
    {t: 'line', x1: 14 * k, y1: 4 * k, x2: 18 * k, y2: 14 * k, stroke: '#5C7826', w: 1.4},
    {t: 'line', x1: 22 * k, y1: 4 * k, x2: 28 * k, y2: 14 * k, stroke: '#5C7826', w: 1.4},
  ];
  for (let i = 0; i < 5; i++) out.push({t: 'line', x1: (-24 + i * 7) * k, y1: -5 * k, x2: (-24 + i * 7) * k, y2: 5 * k, stroke: '#4F6620', w: 0.6, o: 0.7});
  if (wings) out.push({t: 'path', d: `M${24 * k} ${-6 * k} C${0} ${-14 * k} ${-30 * k} ${-12 * k} ${-40 * k} ${-4 * k} C${-20 * k} ${-6 * k} ${0} ${-4 * k} ${24 * k} ${-4 * k} Z`, fill: '#B7C77A', stroke: '#5C7826', w: 0.9, o: 0.95});
  return out;
};

export function developmentItems(): ProcessItem[] {
  const arrow = (id: string, x: number, at: number) => shapeItem(id, flowArrow(0, 0, 40, 0, '#78716C'), [{at, x, y: 96}]);
  return [
    shapeItem('egg', eggs(), [{at: 0, x: 80, y: 96}], {label: 'Trứng (trên lá)', lx: 0, ly: 48, fill: '#6B5B1E'}),
    arrow('a1', 142, 1),
    shapeItem('larva', caterpillar(), [{at: 1, x: 250, y: 98}], {label: 'Ấu trùng (sâu)', lx: 0, ly: 46, fill: '#3E6B22'}),
    arrow('a2', 320, 2),
    shapeItem('pupa', pupa(), [{at: 2, x: 400, y: 98}], {label: 'Nhộng (cải tổ cơ thể)', lx: 0, ly: 46, fill: '#5C7233'}),
    arrow('a3', 450, 3),
    shapeItem('adult', butterfly(), [{at: 3, x: 560, y: 96}], {label: 'Bướm trưởng thành', lx: 0, ly: 54, fill: '#9A3412'}),
    labelItem('hormone', 'JH cao → ấu trùng', [{at: 1, x: 250, y: 178, label: 'JH cao, ecdysone → lột xác'}, {at: 2, x: 400, y: 178, label: 'JH giảm → nhộng'}, {at: 3, x: 540, y: 178, label: 'JH rất thấp → trưởng thành'}], '#9A3412', {size: 12}),
    labelItem('incomplete', 'Không hoàn toàn (châu chấu): không có nhộng', [{at: 2, x: 20, y: 236}], '#4F6620', {anchor: 'start', size: 11.5}),
    shapeItem('gh-egg', [...[0, 1, 2, 3, 4].map((i) => ({t: 'path', d: ellD(i * 6 - 12, Math.sin(i) * 2, 3, 6), fill: '#D9C38C', stroke: '#9C8550', w: 0.8}) as Shape)], [{at: 2, x: 330, y: 236}]),
    shapeItem('gh-nymph', grasshopper(0.6, false), [{at: 2, x: 410, y: 238}], {label: 'con non (chưa có cánh)', lx: 0, ly: 30, fill: '#4F6620', size: 10.5}),
    shapeItem('gh-adult', grasshopper(1, true), [{at: 2, x: 540, y: 236}], {label: 'trưởng thành (có cánh)', lx: 0, ly: 32, fill: '#4F6620', size: 10.5}),
    shapeItem('gh-arrows', [...flowArrow(0, 0, 30, 0, '#A8A29E'), ...flowArrow(100, 0, 140, 0, '#A8A29E')], [{at: 2, x: 352, y: 236}]),
  ];
}

// ================================================================== nguồn gốc sự sống
/** Dụng cụ Miller–Urey: bình lớn chứa khí có hai điện cực phóng tia lửa, ống sinh hàn, bẫy chữ U, bình nước sôi trên đèn. Gốc ở tâm bình lớn. */
const millerUrey = (spark: boolean): Shape[] => {
  const glass = '#6E8FB0';
  const out: Shape[] = [
    {t: 'path', d: 'M30 -6 C60 -6 66 0 70 20 V70', stroke: glass, w: 3},
    {t: 'path', d: 'M70 70 V88 Q70 98 60 98 H-56 Q-66 98 -66 88 V64', stroke: glass, w: 3},
    {t: 'path', d: 'M-30 -2 C-50 -2 -66 10 -66 30 V40', stroke: glass, w: 3},
    {t: 'rect', x: 62, y: 16, w: 16, h: 50, rx: 4, fill: '#D6EAF8', stroke: glass, sw: 1.5},
    {t: 'text', x: 84, y: 40, s: 'sinh hàn', size: 9.5, fill: '#475569', anchor: 'start'},
    {t: 'path', d: 'M-8 88 V104 Q0 112 8 104 V88', fill: '#B98B4A', stroke: glass, w: 1.5},
    {t: 'circle', cx: 0, cy: 0, r: 32, fill: '#E8F0FA', grad: ['#FFFFFF', '#DCE8F5'], gdir: 'r', stroke: glass, w: 2.2},
    {t: 'path', d: ellD(-66, 50, 16, 14), fill: '#CFE3F4', stroke: glass, w: 2},
    {t: 'rect', x: -80, y: 50, w: 28, h: 12, fill: '#9CC3E6', o: 0.8},
    {t: 'line', x1: -24, y1: -28, x2: -8, y2: -4, stroke: '#475569', w: 2},
    {t: 'line', x1: 24, y1: -28, x2: 8, y2: -4, stroke: '#475569', w: 2},
    ...flame(-66, 86, 18, '#F59E0B'),
    {t: 'text', x: 0, y: 46, s: 'CH₄ NH₃ H₂ H₂O', size: 9.5, fill: '#334155'},
    {t: 'text', x: 18, y: 124, s: 'chất hữu cơ màu nâu tích tụ', size: 9.5, fill: '#7A5534'},
  ];
  if (spark) out.push({t: 'poly', pts: [[-8, -4], [-2, -10], [0, -2], [6, -8], [8, -4]], stroke: '#FACC15', w: 2.4, close: false});
  return out;
};
const glycine = (): Shape[] => molecule([['N', -36, 0], ['C', -14, 0], ['C', 8, 0], ['O', 20, -16], ['O', 20, 16], ['H', -14, -18], ['H', -14, 18]], [[0, 1, 1], [1, 2, 1], [2, 3, 2], [2, 4, 1], [1, 5, 1], [1, 6, 1]]);
/** Tế bào sơ khai: túi màng kép lipid (đầu ưa nước chấm tròn) bao RNA. */
const protocell = (r: number): Shape[] => {
  const out: Shape[] = [{t: 'circle', cx: 0, cy: 0, r, fill: '#FCE7F3', o: 0.65}];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    out.push({t: 'circle', cx: Math.cos(a) * r, cy: Math.sin(a) * r, r: 2.3, fill: '#DB2777', o: 1}, {t: 'circle', cx: Math.cos(a) * (r - 9), cy: Math.sin(a) * (r - 9), r: 2.3, fill: '#DB2777', o: 1});
  }
  out.push(...shiftAll(strand(36, '#B0569A', {stub: 5, rna: true, dense: 6}), -18, 0));
  return out;
};
const eukaryote = (): Shape[] => [
  ...cell({rx: 92, ry: 58, fill: '#F7E8D0', edge: '#A9773A', nucleus: {rx: 26, ry: 20, dx: -30, dy: 4}}),
  // ti thể: màng kép, mào răng lược
  {t: 'path', d: ellD(28, -24, 18, 9), fill: '#F3A86C', stroke: '#B4632E', w: 1.4},
  {t: 'path', d: 'M14 -24 l4 -5 4 9 4 -9 4 9 4 -9 4 5', stroke: '#B4632E', w: 0.9},
  // lục lạp: màng kép, tilacoit xếp chồng (grana)
  {t: 'path', d: ellD(40, 22, 22, 11), fill: '#7DBE5A', stroke: '#3B7A28', w: 1.4},
  ...[-12, -2, 8].map((dx) => ({t: 'rect', x: 40 + dx, y: 16, w: 7, h: 12, rx: 1, fill: '#2F7A2A', o: 1}) as Shape),
  {t: 'text', x: 28, y: -38, s: 'ti thể', size: 10, fill: '#8A4A1E'},
  {t: 'text', x: 40, y: 46, s: 'lục lạp', size: 10, fill: '#2F6B22'},
  {t: 'text', x: -30, y: 34, s: 'nhân', size: 10, fill: '#6B4E8A'},
];

export function originItems(): ProcessItem[] {
  const sky: Shape[] = [
    {t: 'rect', x: 0, y: 0, w: 170, h: 104, rx: 10, fill: '#3B3F6B', grad: ['#2E3360', '#7A5A78', '#E39A55'], gdir: 'v'},
    {t: 'poly', pts: [[20, 104], [62, 52], [74, 56], [118, 104]], fill: '#4A3A32', close: true},
    {t: 'path', d: 'M64 50 C60 34 72 26 66 12 M70 52 C76 38 84 34 82 22', stroke: '#9CA3AF', w: 4, o: 0.6},
    {t: 'poly', pts: [[130, 14], [122, 40], [132, 40], [124, 64]], stroke: '#FACC15', w: 2.2, close: false},
    {t: 'text', x: 85, y: 96, s: 'CH₄ · NH₃ · H₂ · H₂O', size: 11, fill: '#FFFFFF', bold: true},
  ];
  return [
    shapeItem('atm', sky, [{at: 0, x: 24, y: 30}, {at: 2, x: 24, y: 30, o: 0.3}, {at: 4, x: 24, y: 30, o: 0}], {label: 'khí quyển nguyên thủy, ít O₂', lx: 85, ly: 122, fill: '#334155', size: 11}),
    shapeItem('spark', millerUrey(false), [{at: 1, x: 318, y: 56, shapes: millerUrey(true)}, {at: 2, x: 318, y: 56, o: 0.3}, {at: 4, x: 318, y: 56, o: 0}], {label: 'Miller–Urey: tia lửa điện', lx: 0, ly: -40, fill: '#854D0E', size: 11}),
    shapeItem('aa', [...glycine(), cap(-6, 36, 'glycine (amino acid)', '#166534', 10.5)], [{at: 1, x: 520, y: 70}, {at: 2, x: 520, y: 70, o: 0.3}, {at: 4, x: 520, y: 70, o: 0}], {label: 'amino acid, đường, base', lx: -6, ly: 54, fill: '#166534', size: 11}),
    shapeItem('poly', [
      ...Array.from({length: 9}, (_, i) => ({t: 'circle', cx: i * 13, cy: Math.sin(i * 0.9) * 6, r: 5.6, fill: ['#F97316', '#22C55E', '#3B82F6', '#EAB308', '#A855F7'][i % 5], stroke: '#44403C', w: 0.6, o: 1}) as Shape),
      ...shiftAll(strand(100, '#B0569A', {stub: 6, rna: true, dense: 8, ends: ['5′', '3′']}), 0, 34),
    ], [{at: 2, x: 140, y: 196}, {at: 4, x: 140, y: 196, o: 0}], {label: 'protein, RNA (vừa mang tin vừa xúc tác)', lx: 52, ly: 64, fill: '#9A3412', size: 11}),
    shapeItem('proto', protocell(34), [{at: 2, x: 410, y: 196}, {at: 4, x: 410, y: 196, o: 0}], {label: 'tế bào sơ khai: màng lipid bao RNA', lx: 0, ly: 54, fill: '#9D174D', size: 11}),
    shapeItem('prok', [...bacterium(90, 34, {nucleoid: true, fill: '#CDE8C0', seed: 6}), ...[0, 1, 2].map((i) => ({t: 'circle', cx: 50 + i * 8, cy: -20 - i * 9, r: 3 + i * 0.6, stroke: '#2563EB', w: 1.2, fill: '#FFFFFF', o: 0.9}) as Shape), cap(62, -48, 'O₂', '#1D4ED8', 11, true)], [{at: 3, x: 560, y: 196}, {at: 4, x: 560, y: 196, o: 0}], {label: 'vi khuẩn lam ≈ 3,5 tỉ năm', lx: 0, ly: 40, fill: '#166534', size: 10.5}),
    labelItem('cyan', 'quang hợp → O₂ trong khí quyển tăng', [{at: 3, x: 540, y: 262}, {at: 4, x: 540, y: 262, o: 0}], '#166534'),
    shapeItem('euk', eukaryote(), [{at: 4, x: 230, y: 130}], {label: 'tế bào nhân thực (≈ 2 tỉ năm)', lx: 0, ly: 78, fill: '#7A4B1E', size: 11}),
    shapeItem('engulf', [
      ...shiftAll(bacterium(40, 16, {fill: '#F8C9A0', seed: 1}), 40, 0), ...flowArrow(16, 0, -40, 4, '#B4632E'), cap(40, -16, 'vi khuẩn hiếu khí', '#8A4A1E', 10),
      ...shiftAll(bacterium(40, 16, {fill: '#9FD27E', seed: 2}), 40, 56), ...flowArrow(16, 56, -40, 44, '#3B7A28'), cap(40, 40, 'vi khuẩn lam', '#2F6B22', 10),
    ], [{at: 4, x: 380, y: 112}]),
    labelItem('endo', 'nội cộng sinh → ti thể, lục lạp', [{at: 4, x: 470, y: 230}], '#9A3412', {size: 12}),
  ];
}

// ================================================================== chu trình nitrogen
const n2 = (): Shape[] => [{t: 'line', x1: -5, y1: 0, x2: 5, y2: 0, stroke: '#1E3A8A', w: 3}, {t: 'circle', cx: -6, cy: 0, r: 5, fill: '#3B6FD0', o: 1}, {t: 'circle', cx: 6, cy: 0, r: 5, fill: '#3B6FD0', o: 1}];
/** Cây họ Đậu: thân, lá kép, rễ có nốt sần hồng (vi khuẩn Rhizobium). Gốc ở mặt đất. */
const legume = (): Shape[] => {
  const out: Shape[] = [{t: 'path', d: 'M0 0 C-2 -30 4 -60 0 -84', stroke: '#4E8D36', w: 3}];
  for (const [y, s] of [[-30, -1], [-48, 1], [-66, -1], [-80, 1]] as [number, number][]) out.push(...shiftAll(leaf(34), s * 18, y).map((sh) => sh));
  for (const [dx, dy] of [[-16, 26], [10, 40], [-6, 52], [20, 20]]) out.push({t: 'path', d: `M0 4 Q${dx * 0.5} ${dy * 0.5} ${dx} ${dy}`, stroke: '#B08A5A', w: 1.6});
  for (const [x, y] of [[-12, 20], [8, 32], [-4, 44], [16, 16], [-16, 28]]) out.push({t: 'circle', cx: x, cy: y, r: 4.2, fill: '#E7A6A0', stroke: '#B5524A', w: 0.8, o: 1});
  return out;
};
const rods = (n: number, color: string): Shape[] => Array.from({length: n}, (_, i) => ({t: 'rect', x: (i % 3) * 16 - 22, y: Math.floor(i / 3) * 10 - 6, w: 12, h: 6, rx: 3, fill: color, stroke: shadeHex(color, -0.4), sw: 0.6}) as Shape);
export function nitrogenItems(): ProcessItem[] {
  const ground: Shape[] = [
    {t: 'rect', x: 0, y: 0, w: 640, h: 150, fill: '#DCEFFB', grad: ['#C9E6F8', '#F1F8FC'], gdir: 'v'},
    {t: 'rect', x: 0, y: 150, w: 640, h: 150, fill: '#8B6B4A', grad: ['#A1825E', '#6F5236'], gdir: 'v'},
    {t: 'path', d: 'M0 150 Q160 144 320 150 T640 150', stroke: '#5E8F3A', w: 4},
    {t: 'rect', x: 470, y: 236, w: 170, h: 64, fill: '#4E5E6E', o: 0.35},
    {t: 'text', x: 556, y: 252, s: 'đất ngập nước, thiếu O₂', size: 10, fill: '#FFFFFF'},
  ];
  return [
    shapeItem('bg', ground, [{at: 0, x: 0, y: 0}]),
    shapeItem('atm', [...[[-70, 0], [-30, -8], [10, 4], [50, -6], [90, 2]].flatMap(([x, y]) => shiftAll(n2(), x, y)), cap(10, 30, 'N₂ ≈ 78 % khí quyển', '#1E3A8A', 11.5, true)], [{at: 0, x: 300, y: 34}]),
    shapeItem('fix', [
      {t: 'poly', pts: [[-62, -140], [-72, -108], [-60, -108], [-70, -76]], stroke: '#EAB308', w: 3, close: false},
      ...legume(),
      cap(56, -36, 'cây họ Đậu', '#2F6B22', 10.5),
      cap(40, 76, 'Rhizobium ở nốt sần: N₂ → NH₄⁺', '#FFFFFF', 11, true),
      cap(-66, -62, 'sấm sét', '#A16207', 10),
    ], [{at: 1, x: 90, y: 150}]),
    shapeItem('nit', [...rods(6, '#F4B860'), cap(0, -16, 'NH₄⁺ → NO₂⁻ → NO₃⁻', '#FFFFFF', 11.5, true), cap(0, 26, 'Nitrosomonas, Nitrobacter', '#FFFFFF', 10)], [{at: 2, x: 296, y: 208}]),
    shapeItem('plant', [
      {t: 'path', d: 'M0 0 V-80', stroke: '#6B4A2E', w: 7},
      {t: 'circle', cx: 0, cy: -100, r: 32, fill: '#5DA342', o: 1},
      {t: 'circle', cx: -22, cy: -84, r: 20, fill: '#4E8D36', o: 1},
      {t: 'circle', cx: 24, cy: -86, r: 22, fill: '#6BAF4E', o: 1},
      ...[[-18, 30], [14, 36], [0, 46]].map(([dx, dy]) => ({t: 'path', d: `M0 0 Q${dx * 0.4} ${dy * 0.6} ${dx} ${dy}`, stroke: '#B08A5A', w: 1.8}) as Shape),
      ...flowArrow(-60, 40, -12, 20, '#1D4ED8'),
      cap(-74, 58, 'rễ hút NO₃⁻, NH₄⁺', '#FFFFFF', 10.5, true),
      cap(56, -60, 'protein thực vật → động vật', '#2F6B22', 10.5),
    ], [{at: 2, x: 452, y: 150}]),
    shapeItem('amm', [
      {t: 'path', d: 'M-36 0 C-20 -12 10 -10 30 -2 C10 4 -20 6 -36 0 Z', fill: '#8A6A3A', stroke: '#5C4423', w: 1},
      {t: 'path', d: 'M40 -2 C40 -16 62 -16 62 -2 Z', fill: '#C98B5A', stroke: '#7A4E2A', w: 1},
      {t: 'rect', x: 48, y: -2, w: 6, h: 10, fill: '#F2E6D0'},
      ...rods(3, '#C9A3D9').map((sh) => sh),
      cap(10, 26, 'vi sinh vật phân giải xác, chất thải → NH₄⁺', '#FFFFFF', 10.5, true),
    ], [{at: 3, x: 240, y: 262}]),
    shapeItem('den', [
      ...rods(6, '#9AA6B8'),
      ...[0, 1, 2, 3].map((i) => ({t: 'circle', cx: -10 + i * 8, cy: -24 - i * 18, r: 3 + i * 0.4, stroke: '#E2E8F0', w: 1.2, fill: '#FFFFFF', o: 0.7}) as Shape),
      ...flowArrow(20, -30, 26, -150, '#1E3A8A', 8),
      cap(-8, 26, 'NO₃⁻ → N₂ (vi khuẩn kị khí)', '#FFFFFF', 10.5, true),
    ], [{at: 4, x: 548, y: 262}]),
    labelItem('dien', 'Diễn thế → quần xã đỉnh cực', [{at: 4, x: 300, y: 118}], '#9A3412', {size: 11}),
  ];
}
