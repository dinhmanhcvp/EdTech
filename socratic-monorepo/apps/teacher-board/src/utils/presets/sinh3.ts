import type {PresetSpec, ProcessItem, Shape} from './types';
import {C, box, dot, f1, flame, seeded, shadeHex, txt} from './sceneKit';
import {DAD, MOM, cell, chromatidItem, shapeItem, labelItem, sis, spindle, synapse} from './bioKit';

const rect = (id: string, x: number, y: number, w: number, h: number, fill: string, label: string, from: number, frames?: ProcessItem['frames']): ProcessItem => ({id, kind: 'rect', w, h, fill, stroke: '#44403C', label, frames: frames ?? [{at: from, x, y}]});

/** Ước lượng kích thước quần thể bằng phương pháp đánh dấu – bắt lại (Lincoln–Petersen). */
export const lincolnPetersen = (M: number, n: number, m: number) => (m > 0 ? (M * n) / m : Infinity);
export const PYRAMIDS: Record<string, {label: string; widths: [number, number, number]; trend: string}> = {
  expand: {label: 'Dạng phát triển (đáy rộng)', widths: [250, 150, 60], trend: 'nhóm tuổi trước sinh sản đông: quần thể tăng nhanh'},
  stable: {label: 'Dạng ổn định', widths: [170, 170, 120], trend: 'ba nhóm tuổi gần bằng nhau: quần thể giữ ổn định'},
  decline: {label: 'Dạng suy giảm (đáy hẹp)', widths: [90, 150, 190], trend: 'nhóm trước sinh sản ít: quần thể suy giảm'},
};

/**
 * Giảm phân, một cặp NST tương đồng (đỏ nguồn mẹ, xanh nguồn bố), mỗi chromatid một vật: ra, rb (chị em đỏ), ba, bb (chị em xanh).
 * Trao đổi chéo giữa hai chromatid KHÔNG chị em rb – ba: từ kì đầu I đầu vai dài của rb mang màu xanh, của ba mang màu đỏ.
 */
function meiosisItems(): ProcessItem[] {
  const PQ: [number, number] = [20, 33];
  const X1 = {color: DAD, from: 9};
  const X2 = {color: MOM, from: 9};
  const g = [80, 240, 400, 560];
  const chrom = (id: string, color: string, side: -1 | 1, inter: [number, number, number], pro: number, meta: number, half: number, gamete: number, cross?: {color: string; from: number}): ProcessItem => {
    const [ix, iy] = sis(inter[0], inter[1], inter[2], side, 3.2);
    const first = side < 0;
    return chromatidItem(id, color, PQ, side, [
      [inter[0], inter[1], inter[2], 'thin', first ? 1 : 0],
      [ix, iy, inter[2], 'thin'],
      [pro + side * 4.3, 150, 0, 'pair', 1, cross],
      [meta + side * 4.3, 150, 0, 'pair', 1, cross],
      [half + side * 4.3, 150, 0, 'pair', 1, cross],
      [gamete, 152, 0, 'one', 1, cross],
    ]);
  };
  const cellOf = (rx: number, ry: number, nucleus?: 'whole' | 'broken', nr = 0.5) => cell({rx, ry, organelles: true, nucleus: nucleus ? {rx: rx * nr, ry: ry * nr, broken: nucleus === 'broken'} : undefined});
  const kin: [number, number][] = [[-21, 0], [21, 0]];
  return [
    shapeItem('cell', [], [
      {at: 0, x: 320, y: 150, shapes: cellOf(150, 106, 'whole')},
      {at: 2, x: 320, y: 150, shapes: cellOf(150, 106, 'broken')},
      {at: 3, x: 320, y: 150, shapes: cellOf(150, 106)},
      {at: 4, x: 320, y: 150, o: 0, shapes: cellOf(150, 106)},
    ]),
    shapeItem('cellL', cellOf(118, 100, 'whole', 0.42), [{at: 4, x: 196, y: 150}, {at: 5, x: 196, y: 150, o: 0}]),
    shapeItem('cellR', cellOf(118, 100, 'whole', 0.42), [{at: 4, x: 444, y: 150}, {at: 5, x: 444, y: 150, o: 0}]),
    ...g.map((x, i) => shapeItem(`g${i}`, cellOf(72, 74, 'whole', 0.58), [{at: 5, x, y: 150}])),
    shapeItem('spindle', [], [
      {at: 3, x: 320, y: 150, shapes: spindle(126, 66, kin, false)},
      {at: 4, x: 320, y: 150, o: 0, shapes: spindle(126, 66)},
    ]),
    chrom('ra', MOM, -1, [292, 146, 24], 310, 299, 196, g[0]),
    chrom('rb', MOM, 1, [292, 146, 24], 310, 299, 196, g[1], X1),
    chrom('ba', DAD, -1, [348, 156, -30], 330, 341, 444, g[2], X2),
    chrom('bb', DAD, 1, [348, 156, -30], 330, 341, 444, g[3]),
    labelItem('title', 'tế bào mẹ 2n (vẽ một cặp NST tương đồng)', [{at: 0, x: 320, y: 26}, {at: 1, x: 320, y: 26, label: 'nhân đôi: mỗi NST thành NST kép (2 chromatid chị em)'}, {at: 2, x: 320, y: 26, label: 'kì đầu I: cặp tương đồng tiếp hợp, trao đổi chéo'}, {at: 3, x: 320, y: 26, label: 'kì giữa I: cặp NST kép tương đồng xếp hai hàng ở xích đạo'}, {at: 4, x: 320, y: 26, label: 'giảm phân I xong: 2 tế bào, mỗi tế bào n NST KÉP'}, {at: 5, x: 320, y: 26, label: 'giảm phân II: 4 tế bào n NST đơn, tổ hợp gene khác nhau'}], '#5B4A1E', {size: 13}),
    shapeItem('lab-chiasma', [{t: 'line', x1: 4, y1: 14, x2: 62, y2: 44, stroke: '#78716C', w: 1, dash: '3 3'}, {t: 'text', x: 66, y: 50, s: 'đoạn trao đổi chéo', size: 11, anchor: 'start', fill: '#44403C'}], [{at: 2, x: 320, y: 166}, {at: 3, x: 320, y: 166, o: 0}]),
  ];
}

/**
 * Cung phản xạ tủy (rụt tay khi chạm vật nóng), lát cắt ngang tủy sống mặt lưng hướng lên: thụ thể ở da → nơ-ron cảm giác (thân ở hạch rễ sau) →
 * nơ-ron trung gian trong chất xám → nơ-ron vận động (thân ở sừng trước, sợi trục ra rễ trước) → cơ.
 */
function reflexItems(): ProcessItem[] {
  const SENS = '#2F7FC1';
  const MOT = '#C2410C';
  const INTER = '#7C3AED';
  /** sợi trục có bao myelin: đoạn myelin nhạt ngắt quãng (eo Ranvier) phủ lên dây trục màu */
  const fibre = (d: string, color: string, myelin = true): Shape[] => [
    ...(myelin ? [{t: 'path', d, stroke: '#EADCB8', w: 8, dash: '15 4'} as Shape] : []),
    {t: 'path', d, stroke: color, w: 2.4},
  ];
  const arrowAt = (x: number, y: number, ang: number, color: string): Shape => {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return {t: 'poly', pts: [[x + c * 7, y + s * 7], [x - c * 4 - s * 5, y - s * 4 + c * 5], [x - c * 4 + s * 5, y - s * 4 - c * 5]], fill: color, close: true};
  };
  const soma = (x: number, y: number, r: number, color: string, dendrites = 0): Shape[] => [
    ...Array.from({length: dendrites}, (_, i) => {
      const a = -Math.PI * 0.9 + (i * Math.PI * 1.1) / Math.max(1, dendrites - 1);
      return {t: 'path', d: `M${x} ${y} q${Math.cos(a) * 10} ${Math.sin(a) * 10 - 4} ${Math.cos(a) * 20} ${Math.sin(a) * 20}`, stroke: color, w: 1.8} as Shape;
    }),
    {t: 'circle', cx: x, cy: y, r, fill: color, grad: [shadeHex(color, 0.55), color, shadeHex(color, -0.2)], gdir: 'r', stroke: shadeHex(color, -0.4), w: 1},
    {t: 'circle', cx: x, cy: y, r: r * 0.38, fill: shadeHex(color, -0.35), o: 0.8},
  ];
  // tủy sống: chất trắng (bầu dục), chất xám hình cánh bướm, ống tủy; rễ sau có hạch, rễ trước
  const cord: Shape[] = [
    {t: 'path', d: 'M262 104 C262 66 296 50 330 50 C364 50 398 66 398 104 C398 142 364 160 330 160 C296 160 262 142 262 104 Z', fill: '#F4EEE2', grad: ['#FFFDF7', '#EDE4D2'], gdir: 'r', stroke: '#B8A88A', w: 2},
    {t: 'path', d: 'M330 96 C322 86 312 66 302 64 C294 64 300 84 310 98 C300 108 286 122 292 136 C300 148 320 132 330 118 C340 132 360 148 368 136 C374 122 360 108 350 98 C360 84 366 64 358 64 C348 66 338 86 330 96 Z', fill: '#CDBFB0', grad: ['#D8CBBE', '#B9A898'], gdir: 'r', stroke: '#9A8775', w: 1.2},
    {t: 'circle', cx: 330, cy: 104, r: 3, fill: '#FBF9F4', stroke: '#9A8775', w: 0.8, o: 1},
    {t: 'path', d: 'M282 66 C270 58 254 52 238 50', stroke: '#C9B48A', w: 12},
    {t: 'path', d: 'M300 146 C318 168 340 180 380 186', stroke: '#C9B48A', w: 12},
    {t: 'text', x: 372, y: 40, s: 'tủy sống (cắt ngang)', size: 11, fill: '#6B5B45'},
    {t: 'text', x: 366, y: 62, s: 'sừng sau', size: 9.5, fill: '#6B5B45', anchor: 'start'},
    {t: 'text', x: 372, y: 152, s: 'sừng trước', size: 9.5, fill: '#6B5B45', anchor: 'start'},
  ];
  const skin: Shape[] = [
    {t: 'rect', x: 18, y: 176, w: 130, h: 10, fill: '#E9B79A', grad: ['#F3CDB6', '#D99D7E']},
    {t: 'rect', x: 18, y: 186, w: 130, h: 40, fill: '#F6D8C4', grad: ['#F6D8C4', '#EFC3A8']},
    {t: 'path', d: 'M64 216 C66 204 70 196 72 184 M72 184 l-6 -6 M72 184 l5 -7 M72 184 l1 -9', stroke: SENS, w: 1.6},
    {t: 'text', x: 18, y: 240, s: 'da: thụ thể (đầu mút sợi cảm giác)', size: 10.5, fill: '#7A4B32', anchor: 'start'},
  ];
  const muscle = (k: number): Shape[] => {
    const cx = 566;
    const cy = 196;
    const L = 56 * k;
    const H = 22 / Math.sqrt(k);
    const out: Shape[] = [
      {t: 'line', x1: cx - L - 18, y1: cy, x2: cx - L, y2: cy, stroke: '#E7E1D3', w: 5},
      {t: 'line', x1: cx + L, y1: cy, x2: cx + L + 18, y2: cy, stroke: '#E7E1D3', w: 5},
      {t: 'path', d: `M${cx - L} ${cy} C${cx - L * 0.5} ${cy - H} ${cx + L * 0.5} ${cy - H} ${cx + L} ${cy} C${cx + L * 0.5} ${cy + H} ${cx - L * 0.5} ${cy + H} ${cx - L} ${cy} Z`, fill: '#C8504A', grad: ['#E07E74', '#B23B35', '#8E2A26'], gdir: 'v', stroke: '#7A2320', w: 1.2},
    ];
    for (let i = -3; i <= 3; i++) out.push({t: 'path', d: `M${cx - L * 0.8} ${cy + i * H * 0.2} Q${cx} ${cy + i * H * 0.26} ${cx + L * 0.8} ${cy + i * H * 0.2}`, stroke: '#7A2320', w: 0.7, o: 0.5});
    out.push({t: 'text', x: cx, y: cy + H + 16, s: k < 1 ? 'cơ CO → rụt tay' : 'cơ (cơ quan đáp ứng)', size: 11, fill: '#7A2320', bold: k < 1});
    return out;
  };
  const sensD = 'M72 184 C78 120 150 52 236 50 C258 50 276 62 300 80 C306 86 312 92 318 98';
  const motD = 'M352 132 C360 160 380 186 420 190 C460 194 490 196 510 196';
  return [
    shapeItem('cord', cord, [{at: 0, x: 0, y: 0, o: 0.45}, {at: 2, x: 0, y: 0}]),
    shapeItem('r', [...skin, ...flame(72, 168, 26, '#F59E0B')], [{at: 0, x: 0, y: 0}, {at: 1, x: 0, y: 0, shapes: skin}]),
    shapeItem('e', muscle(1), [{at: 0, x: 0, y: 0, o: 0.45}, {at: 3, x: 0, y: 0}, {at: 4, x: 0, y: 0, shapes: muscle(0.78)}]),
    shapeItem('s', [...fibre(sensD, SENS), ...soma(236, 50, 8, SENS), arrowAt(150, 70, -0.45, SENS), {t: 'text', x: 112, y: 150, s: 'nơ-ron cảm giác (hướng tâm)', size: 11, fill: SENS, bold: true, anchor: 'start'}, {t: 'text', x: 236, y: 30, s: 'thân ở hạch rễ sau', size: 10, fill: SENS}], [{at: 1, x: 0, y: 0}]),
    shapeItem('c', [...fibre('M318 98 C324 108 334 118 344 128', INTER, false), ...soma(330, 110, 4.5, INTER, 3), {t: 'circle', cx: 318, cy: 98, r: 3.2, fill: '#F59E0B', o: 1}, {t: 'circle', cx: 345, cy: 129, r: 3.2, fill: '#F59E0B', o: 1}], [{at: 2, x: 0, y: 0}], {label: 'nơ-ron trung gian', lx: 404, ly: 104, fill: INTER, anchor: 'start', size: 11}),
    shapeItem('m', [...fibre(motD, MOT), ...soma(352, 132, 7.5, MOT, 4), arrowAt(450, 193, 0.08, MOT), ...[-6, 0, 6].map((d) => ({t: 'circle', cx: 514, cy: 196 + d, r: 2.6, fill: MOT, o: 1}) as Shape), {t: 'text', x: 444, y: 222, s: 'nơ-ron vận động (li tâm, ra rễ trước)', size: 11, fill: MOT, bold: true}], [{at: 3, x: 0, y: 0}]),
    shapeItem('syn', [{t: 'circle', cx: 0, cy: 0, r: 88, fill: '#FFFFFF', o: 0.94}, ...synapse(1), {t: 'circle', cx: 0, cy: 0, r: 88, stroke: '#2B2823', w: 3}], [{at: 2, x: 556, y: 66, scale: 0.6}, {at: 3, x: 556, y: 66, o: 0, scale: 0.6}]),
    shapeItem('syn-lead', [{t: 'line', x1: 318, y1: 98, x2: 503, y2: 76, stroke: '#78716C', w: 1, dash: '3 3'}, {t: 'text', x: 556, y: 136, s: 'synapse: acetylcholine qua khe', size: 10.5, fill: '#44403C'}, {t: 'text', x: 556, y: 150, s: 'gắn thụ thể màng sau', size: 10.5, fill: '#44403C'}], [{at: 2, x: 0, y: 0}, {at: 3, x: 0, y: 0, o: 0}]),
    shapeItem('impulse', [{t: 'circle', cx: 0, cy: 0, r: 11, fill: '#EF4444', o: 0.25}, {t: 'circle', cx: 0, cy: 0, r: 6, fill: '#EF4444', stroke: '#FFFFFF', w: 1.5}], [{at: 0, x: 72, y: 186}, {at: 1, x: 236, y: 50}, {at: 2, x: 330, y: 110}, {at: 3, x: 430, y: 191}, {at: 4, x: 520, y: 196}]),
    labelItem('cap', 'thụ thể biến kích thích nóng thành xung thần kinh', [{at: 0, x: 330, y: 254}, {at: 1, x: 330, y: 254, label: 'xung theo sợi cảm giác về tủy sống'}, {at: 2, x: 330, y: 254, label: 'qua synapse ở chất xám (chỉ một chiều)'}, {at: 3, x: 330, y: 254, label: 'xung theo sợi vận động ra cơ'}, {at: 4, x: 330, y: 254, label: 'phản xạ hoàn tất trước khi não nhận biết'}], '#9A3412', {size: 12}),
  ];
}

export const SINH3_PRESETS: Record<string, PresetSpec> = {
  BIO_MEIOSIS: {
    family: 'PROCESS_STEPS',
    engine: 'BIOLOGY',
    title: 'Giảm phân và trao đổi chéo',
    question: 'Trước khi bấm qua các kì: em đoán trao đổi chéo xảy ra ở kì nào và giữa những chromatid nào? Sau khi đi hết: ghi số NST ở tế bào con em đếm được, chỗ em đoán sai. Bạn em nói "giảm phân chỉ khác nguyên phân ở số tế bào con" — mô phỏng của em cho thấy những khác biệt nào nữa?',
    keywords: /giam phan|trao doi cheo|tiep hop nhiem sac the|meiosis|giao tu|bo nst don boi/,
    examples: ['giảm phân', 'trao đổi chéo', 'tiếp hợp nhiễm sắc thể', 'hình thành giao tử'],
    data: {
      viewBox: [640, 300],
      hold: {name: 'nhiễm sắc thể', item: 'bb'},
      steps: [
        {title: 'Tế bào mẹ 2n', body: 'Chỉ vẽ một cặp NST tương đồng: NST đỏ từ mẹ, NST xanh từ bố, mỗi NST là một chromatid.'},
        {title: 'Kì trung gian: nhân đôi', body: 'DNA nhân đôi, mỗi NST thành NST kép gồm hai chromatid chị em.'},
        {title: 'Kì đầu I: tiếp hợp và trao đổi chéo', body: 'Hai NST kép tương đồng bắt cặp; các chromatid không chị em trao đổi các đoạn tương ứng (trao đổi chéo) tạo tổ hợp gene mới.'},
        {title: 'Kì giữa I', body: 'Các cặp NST kép tương đồng xếp thành hai hàng ở mặt phẳng xích đạo.'},
        {title: 'Kì sau I', body: 'Hai NST kép trong cặp tương đồng phân li về hai cực (chromatid chị em vẫn dính nhau): tạo hai tế bào có n NST kép.'},
        {title: 'Giảm phân II', body: 'Các chromatid chị em tách nhau: tạo 4 tế bào con, mỗi tế bào n NST đơn, khác nhau về tổ hợp gene.'},
      ],
      items: meiosisItems(),
      note: 'Giảm phân gồm hai lần phân bào liên tiếp nhưng chỉ một lần nhân đôi NST. Đa dạng giao tử tạo bởi trao đổi chéo và sự phân li độc lập, tổ hợp tự do của các cặp NST.',
    },
  },

  BIO_REFLEX_ARC: {
    family: 'PROCESS_STEPS',
    engine: 'BIOLOGY',
    title: 'Cung phản xạ và dẫn truyền qua synapse',
    question: 'Trước khi kích thích: em đoán xung thần kinh đi qua synapse theo một chiều hay hai chiều? Sau khi xem: ghi các bộ phận cung phản xạ em thấy theo thứ tự, chỗ em đoán sai. Một bạn nói "chất dẫn truyền đi ngược về được neuron trước" — mô phỏng em vừa xem bác bỏ thế nào?',
    keywords: /cung phan xa|phan xa tuy song|synapse|xinap|chat trung gian hoa hoc|acetylcholine|dan truyen xung than kinh|ket noi than kinh/,
    examples: ['cung phản xạ', 'synapse', 'chất trung gian hóa học'],
    data: {
      viewBox: [640, 260],
      hold: {name: 'xung thần kinh', item: 'impulse', path: [[72, 186], [236, 50], [330, 110], [430, 191], [520, 196]]},
      steps: [
        {title: 'Thụ thể tiếp nhận kích thích', body: 'Thụ thể ở da (đau, nóng) biến kích thích thành xung thần kinh.'},
        {title: 'Nơ-ron cảm giác (hướng tâm)', body: 'Xung truyền theo sợi cảm giác về trung ương thần kinh (tủy sống).'},
        {title: 'Trung ương thần kinh xử lí', body: 'Xung qua synapse sang nơ-ron trung gian rồi nơ-ron vận động. Ở synapse hóa học: xung làm các bóng chứa chất trung gian (acetylcholine) gắn vào màng trước và giải phóng chất này vào khe synapse (xuất bào), chất này khuếch tán qua khe, gắn vào thụ thể màng sau, tạo xung mới. Chỉ truyền một chiều.'},
        {title: 'Nơ-ron vận động (li tâm)', body: 'Xung truyền theo sợi vận động đến cơ quan đáp ứng.'},
        {title: 'Cơ quan đáp ứng', body: 'Cơ co, rụt tay lại: phản xạ hoàn tất trong chưa đầy một phần giây, thường trước khi não nhận biết.'},
      ],
      items: reflexItems(),
      note: 'Cung phản xạ gồm 5 thành phần: thụ thể, đường dẫn truyền vào, trung ương, đường dẫn truyền ra, cơ quan đáp ứng. Synapse điện hiếm hơn; synapse hóa học là loại phổ biến ở người.',
    },
  },

  BIO_EAR_HEARING: {
    family: 'ANATOMY_FLOW',
    engine: 'BIOLOGY',
    title: 'Cấu tạo tai và cơ chế nghe',
    question: 'Trước khi đi theo đường âm: em đoán âm cao và âm thấp làm rung vùng nào của màng đáy? Sau khi đi hết: ghi đường đi của âm em thấy và chỗ em đoán sai. Bạn em nói "tai nghe bằng màng nhĩ, màng nhĩ thủng là điếc hoàn toàn" — các bộ phận em vừa xem phản biện thế nào?',
    keywords: /^\s*(?:tai|lo tai|tai nguoi)(?: nguoi| 3d| ba chieu)?\s*$|cau tao cua tai|cau tao tai|oc tai|mang nhi|xuong con|co quan thinh giac|co che nghe|ong tai|tai trong|tai giua/,
    examples: ['cấu tạo của tai', 'tai', 'tai người', 'ốc tai', 'màng nhĩ', 'cơ chế nghe', 'chuỗi xương con'],
    data: {
      viewBox: [440, 300],
      tour: ['pinna', 'canal', 'drum', 'ossicles', 'cochlea', 'nerve'],
      flow: {label: 'Đường truyền của sóng âm', color: '#2563EB', d: 'M20 150 H150 L225 150 L275 150'},
      parts: [
        {id: 'pinna', label: 'Vành tai', d: 'M30 100 C10 140 20 190 55 200 C70 160 65 120 30 100 Z', fill: '#FBCFE8', stroke: '#BE185D', labelAt: [14, 90], title: 'Vành tai', body: 'Hứng và hướng sóng âm vào ống tai ngoài, giúp xác định hướng của âm thanh.', facts: [['Chức năng', 'thu và định hướng âm thanh']]},
        {id: 'canal', label: 'Ống tai', d: 'M62 150 H148', stroke: '#F9A8D4', strokeWidth: 12, labelAt: [90, 135], title: 'Ống tai ngoài', body: 'Dẫn sóng âm tới màng nhĩ; có lông và dịch ráy tai giữ bụi, bảo vệ.', facts: [['Chức năng', 'dẫn âm, bảo vệ']]},
        {id: 'drum', label: 'Màng nhĩ', d: 'M152 120 V180', stroke: '#F59E0B', strokeWidth: 5, labelAt: [150, 112], title: 'Màng nhĩ', body: 'Màng mỏng rung theo sóng âm, ngăn tai ngoài với tai giữa.', facts: [['Chức năng', 'rung theo sóng âm']]},
        {id: 'ossicles', label: 'Xương búa, đe, bàn đạp', d: 'M165 150 L195 140 L225 152', stroke: '#92400E', strokeWidth: 7, labelAt: [195, 124], title: 'Chuỗi xương con', body: 'Ba xương nhỏ nhất cơ thể (búa, đe, bàn đạp) truyền và khuếch đại rung động từ màng nhĩ vào cửa sổ bầu dục của tai trong (diện tích nhỏ hơn nên áp suất tăng).', facts: [['Chức năng', 'khuếch đại rung động'], ['Bảo vệ', 'cơ nhỏ giảm rung khi âm quá to']]},
        {id: 'cochlea', label: 'Ốc tai', d: 'M260 150 a40 40 0 1 1 -20 35 a24 24 0 1 1 22 -20', stroke: '#16A34A', strokeWidth: 9, labelAt: [310, 214], title: 'Ốc tai', body: 'Ống xoắn chứa dịch; rung động của dịch làm màng cơ sở rung, các tế bào lông chuyển rung động thành xung thần kinh (đoạn đầu ốc tai nhận âm cao, đoạn cuối nhận âm trầm).', facts: [['Cấu tạo', 'ống xoắn chứa dịch và tế bào lông'], ['Chức năng', 'biến rung động cơ học thành xung thần kinh']]},
        {id: 'nerve', label: 'Dây thần kinh thính giác', d: 'M298 118 L388 70', stroke: '#FBBF24', strokeWidth: 8, labelAt: [330, 88], title: 'Dây thần kinh thính giác', body: 'Truyền xung thần kinh về vùng thính giác ở thùy thái dương của não, nơi diễn ra cảm nhận âm thanh.', facts: [['Về', 'thùy thái dương của não']]},
        {id: 'canals', label: 'Ống bán khuyên', d: 'M232 80 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 Z', fill: 'none', stroke: '#7C3AED', strokeWidth: 5, labelAt: [160, 66], title: 'Ống bán khuyên (tiền đình)', body: 'Không tham gia nghe mà giữ thăng bằng: dịch trong ba ống vuông góc nhau cảm nhận chuyển động đầu.', facts: [['Chức năng', 'cảm nhận thăng bằng']]},
      ],
      note: 'Tai gồm ba phần: tai ngoài (vành tai, ống tai), tai giữa (màng nhĩ, xương con, vòi nhĩ cân bằng áp suất) và tai trong (ốc tai, bộ phận tiền đình).',
    },
  },

  BIO_POPULATION_ECOLOGY: {
    family: 'SCENE_LAB',
    engine: 'BIOLOGY',
    title: 'Tháp tuổi và ước lượng kích thước quần thể (đánh dấu – bắt lại)',
    question: 'Trước khi đổi dạng tháp tuổi: em đoán tháp đáy hẹp báo hiệu quần thể tương lai thế nào? Sau khi thử đánh dấu – bắt lại: ghi số con đánh dấu, số bắt lại và ước lượng kích thước em tính được. Một bạn nói "con đánh dấu trốn kĩ hơn cũng không sao" — ước lượng của em sẽ lệch về phía nào?',
    keywords: /thap tuoi|nhom tuoi cua quan the|danh dau bat lai|danh dau va bat lai|uoc luong kich thuoc quan the|mat do quan the|kieu phan bo cua quan the|ti le gioi tinh/,
    examples: ['tháp tuổi', 'nhóm tuổi của quần thể', 'phương pháp đánh dấu bắt lại', 'ước lượng kích thước quần thể'],
    data: {
      viewBox: [560, 300],
      flat: true,
      grip: {
        key: 'kind', name: 'góc đáy tháp', when: ['mode', ['pyr']], at: (_p, s) => [280 + PYRAMIDS[s.kind].widths[0], 210],
        alt: [{key: 'n', name: 'mẻ lưới', when: ['mode', ['mr']], at: (p) => [40 + p.n * 4.7, 250]}],
      },
      choices: [
        {key: 'mode', label: 'Nội dung', value: 'pyr', options: [['pyr', 'Tháp tuổi'], ['mr', 'Đánh dấu – bắt lại']]},
        {key: 'kind', label: 'Dạng tháp tuổi', value: 'expand', options: Object.entries(PYRAMIDS).map(([k, v]) => [k, v.label] as [string, string]), when: ['mode', ['pyr']]},
      ],
      sliders: [
        {key: 'N', label: 'Số cá thể thực của quần thể', min: 100, max: 1000, step: 50, value: 400, when: ['mode', ['mr']]},
        {key: 'M', label: 'Số cá thể đánh dấu lần 1', min: 10, max: 100, step: 5, value: 50, when: ['mode', ['mr']]},
        {key: 'n', label: 'Số cá thể bắt lần 2', min: 10, max: 100, step: 5, value: 60, when: ['mode', ['mr']]},
      ],
      draw: (p, _t, s) => {
        const out: Shape[] = [];
        if (s.mode === 'pyr') {
          const pr = PYRAMIDS[s.kind];
          ['Sau sinh sản', 'Đang sinh sản', 'Trước sinh sản'].forEach((lab, i) => {
            const w = pr.widths[2 - i];
            out.push(box(280 - w, 40 + i * 70, 2 * w, 60, ['#FCA5A5', '#FDE68A', '#BBF7D0'][i], C.ink), txt(280, 76 + i * 70, lab, {size: 13, bold: true}));
          });
          out.push(txt(280, 28, pr.label, {size: 13, bold: true}));
          return out;
        }
        const rng = seeded(21);
        const shown = Math.min(220, Math.round(p.N / 3));
        const markedShown = Math.min(shown, Math.round((p.M / p.N) * shown));
        out.push(box(30, 30, 500, 240, '#F0FDF4', C.green));
        for (let i = 0; i < shown; i++) out.push(dot(45 + rng() * 470, 45 + rng() * 210, 3.5, i < markedShown ? C.red : C.grey));
        out.push(txt(280, 290, `chấm đỏ = cá thể đã đánh dấu; chấm xám = chưa đánh dấu (mỗi chấm ứng với khoảng ${f1(p.N / shown)} cá thể)`, {size: 10, fill: C.grey}));
        return out;
      },
      readouts: [
        {label: 'Xu hướng quần thể', value: (_p, _t, s) => PYRAMIDS[s.kind].trend, when: ['mode', ['pyr']]},
        {label: 'Số cá thể bắt lại có đánh dấu (kì vọng)', value: (p) => String(Math.round((p.n * p.M) / p.N)), when: ['mode', ['mr']]},
        {label: 'Ước lượng N = M·n/m', when: ['mode', ['mr']], value: (p) => {
          const m = Math.round((p.n * p.M) / p.N);
          return m === 0 ? 'chưa bắt lại được cá thể đánh dấu: không ước lượng được' : `${f1(lincolnPetersen(p.M, p.n, m))} (thực: ${p.N})`;
        }},
      ],
      note: 'Phương pháp đánh dấu – bắt lại giả sử cá thể đánh dấu phân bố đều, không chết hoặc di cư giữa hai lần bắt. Kết quả càng chính xác khi số cá thể bắt lại càng lớn.',
    },
  },
};
