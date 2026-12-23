import type {PresetSpec, ProcessItem, Shape} from './types';
import {DAD, MOM, bacterium, cell, chromatidItem, enzyme, labelItem, phage, shapeItem, shift, shiftAll, sis, spindle, strand} from './bioKit';
import type {Pose} from './bioKit';

/** Nguyên phân 2n = 4: hai cặp NST tương đồng (dài, ngắn), mỗi cặp một chiếc nguồn mẹ (đỏ) một chiếc nguồn bố (xanh). */
function mitosisItems(): ProcessItem[] {
  const C0: [number, number] = [320, 150];
  // [mã, màu, NST lớn?, vị trí kì trung gian, kì đầu (x, y, góc), hàng ở kì giữa (y), y ở kì sau, tế bào con (dx, dy, góc)]
  const chroms: [string, string, boolean, [number, number, number], [number, number, number], number, number, [number, number, number]][] = [
    ['c1', MOM, true, [288, 132, 28], [282, 128, 24], 86, 84, [-14, -10, 30]],
    ['k1', MOM, false, [334, 122, -38], [342, 112, -32], 127, 125, [16, -14, -30]],
    ['c2', DAD, true, [304, 172, -58], [300, 182, -48], 173, 172, [-12, 16, -50]],
    ['k2', DAD, false, [352, 168, 22], [358, 176, 18], 214, 214, [18, 14, 20]],
  ];
  const items: ProcessItem[] = [];
  const kin: [number, number][] = [];
  for (const [id, color, big, inter, pro, metaY, anaY, telo] of chroms) {
    for (const side of [-1, 1] as const) {
      const [ix, iy] = sis(inter[0], inter[1], inter[2], side, 3.2);
      const [px, py] = sis(pro[0], pro[1], pro[2], side);
      const toL = side < 0; // chromatid trái về cực trái
      const [tx, ty] = [(toL ? 190 : 450) + telo[0], 150 + telo[1]];
      const poses: Pose[] = [
        side < 0 ? [inter[0], inter[1], inter[2], 'thin'] : [inter[0], inter[1], inter[2], 'thin', 0],
        [ix, iy, inter[2], 'thin'],
        [px, py, pro[2], 'pair'],
        [320 + side * 4, metaY, 0, 'meta'],
        [toL ? 206 : 434, anaY, 0, toL ? 'anaL' : 'anaR'],
        [tx, ty, telo[2], 'thin'],
      ];
      items.push(chromatidItem(`${id}${side < 0 ? 'a' : 'b'}`, color, big ? [15, 24] : [9, 15], side, poses));
      kin.push([side * 4, metaY - C0[1]]);
    }
  }
  const cellAt = (pinch: number, rx: number, ry: number, nucleus?: 'whole' | 'broken') => cell({rx, ry, pinch, organelles: true, nucleus: nucleus ? {rx: 78, ry: 62, broken: nucleus === 'broken'} : undefined});
  return [
    shapeItem('cell', [], [
      {at: 0, x: C0[0], y: C0[1], shapes: cellAt(0, 150, 106, 'whole')},
      {at: 2, x: C0[0], y: C0[1], shapes: cellAt(0, 150, 106, 'broken')},
      {at: 3, x: C0[0], y: C0[1], shapes: cellAt(0, 152, 104)},
      {at: 4, x: C0[0], y: C0[1], shapes: cellAt(0.22, 170, 100)},
      {at: 5, x: C0[0], y: C0[1], o: 0, shapes: cellAt(0.22, 170, 100)},
    ]),
    shapeItem('cellL', cell({rx: 124, ry: 98, organelles: true, nucleus: {rx: 52, ry: 44}}), [{at: 5, x: 192, y: 150}]),
    shapeItem('cellR', cell({rx: 124, ry: 98, organelles: true, nucleus: {rx: 52, ry: 44}}), [{at: 5, x: 448, y: 150}]),
    shapeItem('spindle', [], [
      {at: 2, x: C0[0], y: C0[1], o: 0.85, shapes: spindle(80, 26).map((s) => shift(s, 0, -68))},
      {at: 3, x: C0[0], y: C0[1], shapes: spindle(132, 72, kin, false)},
      {at: 4, x: C0[0], y: C0[1], shapes: spindle(150, 64, kin.map(([x, y]) => [x < 0 ? -112 : 112, y * 0.85 + 4] as [number, number]), false)},
      {at: 5, x: C0[0], y: C0[1], o: 0, shapes: spindle(150, 64)},
    ]),
    ...items,
    labelItem('cell-label', 'tế bào mẹ 2n = 4 (2 cặp NST tương đồng)', [{at: 0, x: 320, y: 26}, {at: 1, x: 320, y: 26, label: 'NST nhân đôi: mỗi NST thành 2 chromatid chị em'}, {at: 2, x: 320, y: 26, label: 'NST kép co xoắn, màng nhân tiêu biến, thoi hình thành'}, {at: 3, x: 320, y: 26, label: '4 NST kép xếp một hàng ở mặt phẳng xích đạo'}, {at: 4, x: 320, y: 26, label: 'chromatid chị em tách ra, bị sợi thoi kéo về hai cực'}, {at: 5, x: 320, y: 26, label: '2 tế bào con, mỗi tế bào 2n = 4 NST đơn'}], '#5B4A1E', {size: 13}),
    shapeItem('lab-cen', [{t: 'line', x1: 6, y1: -2, x2: 62, y2: -26, stroke: '#78716C', w: 1, dash: '3 3'}, {t: 'text', x: 66, y: -26, s: 'tâm động', size: 11, anchor: 'start', fill: '#44403C'}], [{at: 3, x: 324, y: 96}, {at: 4, x: 324, y: 96, o: 0}]),
    shapeItem('lab-pole', [{t: 'text', x: 0, y: 0, s: 'cực (trung thể)', size: 11, fill: '#475569'}], [{at: 3, x: 188, y: 182}, {at: 4, x: 170, y: 182}, {at: 5, x: 170, y: 182, o: 0}]),
  ];
}

/**
 * Chạc sao chép tiến sang TRÁI (DNA chưa tháo xoắn ở bên trái). Mạch khuôn trên 5′ (trái) → 3′ (phải): mạch mới trên nó kéo dài 5′→3′ về phía chạc
 * nên liên tục; mạch khuôn dưới 3′ → 5′: mạch mới kéo dài ra XA chạc, thành từng đoạn Okazaki (đoạn cũ nhất ở xa chạc, mỗi đoạn có mồi ở đầu 5′).
 */
function forkItems(): ProcessItem[] {
  const P1 = '#5B3FA0';
  const P2 = '#1F4FA8';
  const N1 = '#B7A3EA';
  const N2 = '#8DB6F2';
  const PRIMER = '#E0453A';
  const FX = 300;
  const arm = (up: boolean): Shape[] => {
    const s = up ? -1 : 1;
    return [
      {t: 'path', d: `M0 0 C14 0 22 ${s * 57} 38 ${s * 57}`, stroke: up ? P1 : P2, w: 4},
      ...shiftAll(strand(242, up ? P1 : P2, {side: up ? 1 : -1, stub: 7, ends: ['', up ? '3′' : '5′'], offset: 30}), 38, s * 57),
    ];
  };
  const helicase: Shape[] = [0, 1, 2, 3, 4, 5].map((i) => ({t: 'circle', cx: Math.cos((i * Math.PI) / 3) * 10, cy: Math.sin((i * Math.PI) / 3) * 10, r: 6.5, fill: '#E8857A', stroke: '#A6392D', w: 1, o: 1}) as Shape);
  const pol = (label: string): Shape[] => [...enzyme(17, '#4FAE9B'), {t: 'text', x: 0, y: 4, s: label, size: 10, fill: '#FFFFFF', bold: true}];
  // mạch mới trên (liên tục): đặt ở y = 78, base hướng lên khuôn
  const lead = (len: number, arrow: boolean, ends: [string, string]) => strand(len, N1, {side: -1, stub: 7, arrow: arrow ? 'L' : undefined, ends, offset: 3});
  // đoạn Okazaki: mồi đỏ ở đầu 5′ (trái), kéo dài sang phải tới 3′
  const okazaki = (len: number, primer: boolean, arrow = true): Shape[] => [
    ...strand(len, N2, {side: 1, stub: 7, arrow: arrow ? 'R' : undefined, offset: 5}),
    ...(primer ? [{t: 'line', x1: 0, y1: 0, x2: 14, y2: 0, stroke: PRIMER, w: 4.4} as Shape] : []),
  ];
  return [
    shapeItem('s1L', strand(240, P1, {side: 1, stub: 7, ends: ['5′', '']}), [{at: 0, x: 60, y: 121}]),
    shapeItem('s2L', strand(240, P2, {side: -1, stub: 7, ends: ['3′', '']}), [{at: 0, x: 60, y: 135}]),
    shapeItem('s1R', strand(280, P1, {side: 1, stub: 7, ends: ['', '3′'], offset: 26}), [{at: 0, x: FX, y: 121}, {at: 1, x: FX, y: 121, shapes: arm(true)}]),
    shapeItem('s2R', strand(280, P2, {side: -1, stub: 7, ends: ['', '5′'], offset: 26}), [{at: 0, x: FX, y: 135}, {at: 1, x: FX, y: 135, shapes: arm(false)}]),
    shapeItem('helicase', helicase, [{at: 1, x: FX + 4, y: 128}, {at: 6, x: FX + 4, y: 128, o: 0}], {label: 'helicase (tháo xoắn)', lx: -6, ly: 36, fill: '#A6392D', size: 11}),
    shapeItem('fork-dir', [{t: 'line', x1: 40, y1: 0, x2: 0, y2: 0, stroke: '#78716C', w: 1.6, arrow: true}, {t: 'text', x: 48, y: 4, s: 'chạc tiến dần sang trái', size: 11, anchor: 'start', fill: '#57534E'}], [{at: 1, x: 96, y: 200}, {at: 6, x: 96, y: 200, o: 0}]),
    shapeItem('primer1', [{t: 'line', x1: 0, y1: 0, x2: 22, y2: 0, stroke: PRIMER, w: 4.4}, {t: 'text', x: 28, y: 4, s: '5′', size: 11, anchor: 'start', fill: '#8E2A22', bold: true}], [{at: 2, x: 548, y: 78}, {at: 6, x: 548, y: 78, o: 0}]),
    shapeItem('primer2', [{t: 'line', x1: 0, y1: 0, x2: 14, y2: 0, stroke: PRIMER, w: 4.4}, {t: 'text', x: -6, y: 18, s: '5′', size: 11, anchor: 'end', fill: '#8E2A22', bold: true}], [{at: 2, x: 470, y: 178}, {at: 5, x: 470, y: 178, o: 0}]),
    shapeItem('primase', enzyme(11, '#E3B341'), [{at: 2, x: 476, y: 160}, {at: 3, x: 476, y: 160, o: 0}], {label: 'enzyme tổng hợp mồi', lx: 0, ly: -16, fill: '#8A6514', size: 11}),
    labelItem('primer-label', 'đoạn mồi RNA (đỏ) tạo đầu 3′-OH', [{at: 2, x: 470, y: 270}, {at: 3, x: 470, y: 270, o: 0}], '#B91C1C'),
    shapeItem('n1a', lead(108, true, ['3′', '']), [{at: 3, x: 440, y: 78}, {at: 4, x: 440, y: 78, shapes: lead(108, false, ['', ''])}]),
    shapeItem('n1b', lead(110, true, ['3′', '']), [{at: 4, x: 330, y: 78}]),
    shapeItem('pol1', pol('DNA pol'), [{at: 3, x: 446, y: 98}, {at: 4, x: 336, y: 98}, {at: 6, x: 336, y: 98, o: 0}]),
    shapeItem('o1', okazaki(70, true), [{at: 3, x: 470, y: 178}, {at: 5, x: 470, y: 178, o: 0}]),
    shapeItem('o2', okazaki(66, true), [{at: 4, x: 398, y: 178}, {at: 5, x: 398, y: 178, o: 0}]),
    shapeItem('o3', okazaki(62, true), [{at: 4, x: 330, y: 178}, {at: 5, x: 330, y: 178, o: 0}]),
    shapeItem('pol2', pol('DNA pol'), [{at: 3, x: 534, y: 158}, {at: 4, x: 386, y: 158}, {at: 6, x: 386, y: 158, o: 0}]),
    shapeItem('n2', strand(210, N2, {side: 1, stub: 7, arrow: 'R', ends: ['5′', '3′'], offset: 5}), [{at: 5, x: 330, y: 178}]),
    shapeItem('ligase', enzyme(12, '#B07CD8'), [{at: 5, x: 465, y: 158}, {at: 6, x: 465, y: 158, o: 0}], {label: 'ligase nối các đoạn', lx: 0, ly: -16, fill: '#6B3FA0', size: 11}),
    labelItem('ok-label', 'đoạn Okazaki: mỗi đoạn 5′→3′ ra xa chạc', [{at: 4, x: 470, y: 230}, {at: 5, x: 470, y: 230, o: 0}], '#1E40AF', {size: 11}),
    labelItem('lab-lead', 'mạch mới tổng hợp LIÊN TỤC về phía chạc', [{at: 3, x: 470, y: 32}, {at: 6, x: 470, y: 32, o: 0}], '#4C2F8A', {size: 11}),
    labelItem('res1', 'DNA con 1: mạch khuôn cũ (đậm) + mạch mới (nhạt)', [{at: 6, x: 455, y: 36}], '#4C1D95'),
    labelItem('res2', 'DNA con 2: mạch khuôn cũ (đậm) + mạch mới (nhạt)', [{at: 6, x: 455, y: 238}], '#1E3A8A'),
  ];
}

/** Chu trình sinh tan của thực khuẩn thể T trên vi khuẩn E. coli (thân 270 × 150 tâm (425, 185)). */
function virusItems(): ProcessItem[] {
  const HOST: [number, number] = [425, 185];
  const ring = (rx: number, ry: number, seed: number, broken = false): Shape[] => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const r = 1 + 0.14 * Math.sin(a * 5 + seed) + 0.08 * Math.sin(a * 8 + seed * 2);
      pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]);
    }
    if (!broken) return [{t: 'poly', pts, stroke: '#64748B', w: 2, close: true}];
    return Array.from({length: 12}, (_, k) => ({t: 'poly', pts: pts.slice(k * 8, k * 8 + 5), stroke: '#94A3B8', w: 1.8, close: false}) as Shape);
  };
  const vdna = (len: number, seed: number): Shape[] => [{t: 'poly', pts: Array.from({length: 30}, (_, i) => [((i / 29) - 0.5) * len, Math.sin(i * 0.9 + seed) * 5 + Math.sin(i * 2.1) * 2] as [number, number]), stroke: '#F08A2C', w: 2.4, close: false}];
  const heads: Shape[] = [0, 1, 2].flatMap((i) => shiftAll(phage({scale: 0.42, empty: true}).slice(-0).filter((s) => s.t === 'poly' && s.close), i * 17 - 17, 8 + (i % 2) * 6));
  const tails: Shape[] = [0, 1, 2].flatMap((i) => [{t: 'rect', x: i * 9 - 12, y: -12 + (i % 2) * 5, w: 4, h: 15, rx: 1, fill: '#7C6FCF', stroke: '#4C3F9A', sw: 0.6} as Shape]);
  const fibres: Shape[] = [0, 1, 2, 3].map((i) => ({t: 'poly', pts: [[i * 7 - 10, -4], [i * 7 - 6, 4], [i * 7 - 1, -1]], stroke: '#4C3F9A', w: 1.2, close: false}) as Shape);
  const newPhage = (id: string, inside: [number, number, number], out: [number, number, number]) =>
    shapeItem(id, phage({scale: 1}), [
      {at: 3, x: inside[0], y: inside[1], rot: inside[2], scale: 0.5},
      {at: 4, x: out[0], y: out[1], rot: out[2], scale: 0.62},
    ]);
  const lysis: Shape[] = [-1, 1].flatMap((s) => [
    {t: 'path', d: `M${s * 60} -75 Q${s * 120} -76 ${s * 132} -40`, stroke: '#5E7A4E', w: 3} as Shape,
    {t: 'path', d: `M${s * 136} 12 Q${s * 132} 66 ${s * 80} 75`, stroke: '#5E7A4E', w: 3} as Shape,
    {t: 'path', d: `M${s * 20} 76 Q${s * 0} 77 ${s * -6} 75`, stroke: '#5E7A4E', w: 3} as Shape,
  ]);
  return [
    shapeItem('cell', bacterium(270, 150, {flagellum: false, seed: 3}), [{at: 0, x: HOST[0], y: HOST[1]}, {at: 4, x: HOST[0], y: HOST[1], o: 0.12}]),
    shapeItem('lysis', lysis, [{at: 4, x: HOST[0], y: HOST[1]}]),
    labelItem('cell-label', 'virus bám đặc hiệu vào thụ thể trên thành vi khuẩn', [{at: 0, x: 425, y: 286}, {at: 1, x: 425, y: 286, label: 'bao đuôi co lại, DNA được bơm vào; vỏ ở ngoài'}, {at: 2, x: 425, y: 286, label: 'DNA vi khuẩn bị phân hủy; tổng hợp DNA, protein virus'}, {at: 3, x: 425, y: 286, label: 'lắp ráp DNA vào đầu, gắn đuôi, sợi đuôi'}, {at: 4, x: 425, y: 286, label: 'tế bào chủ bị phá vỡ, virus mới thoát ra'}], '#334155'),
    shapeItem('host', ring(60, 32, 1), [{at: 0, x: 405, y: 190}, {at: 2, x: 405, y: 190, o: 0.7, shapes: ring(60, 32, 1, true)}, {at: 3, x: 405, y: 190, o: 0}]),
    shapeItem('host-label', [{t: 'text', x: 0, y: 0, s: 'DNA vi khuẩn', size: 11, fill: '#475569'}], [{at: 0, x: 405, y: 240}, {at: 2, x: 405, y: 240, o: 0}]),
    shapeItem('head', phage(), [{at: 0, x: 425, y: 108}, {at: 1, x: 425, y: 116, shapes: phage({empty: true, contracted: true})}]),
    shapeItem('parts', [
      {t: 'line', x1: 16, y1: -62, x2: 46, y2: -70, stroke: '#78716C', w: 1, dash: '3 3'},
      {t: 'text', x: 50, y: -66, s: 'đầu: vỏ capsid chứa DNA', size: 11, anchor: 'start', fill: '#44403C'},
      {t: 'line', x1: 8, y1: -18, x2: 46, y2: -28, stroke: '#78716C', w: 1, dash: '3 3'},
      {t: 'text', x: 50, y: -24, s: 'đuôi (bao co rút)', size: 11, anchor: 'start', fill: '#44403C'},
      {t: 'line', x1: 22, y1: 2, x2: 46, y2: 4, stroke: '#78716C', w: 1, dash: '3 3'},
      {t: 'text', x: 50, y: 8, s: 'sợi đuôi bám thụ thể', size: 11, anchor: 'start', fill: '#44403C'},
    ], [{at: 0, x: 425, y: 108}, {at: 1, x: 425, y: 108, o: 0}]),
    shapeItem('dna1', vdna(70, 0), [{at: 0, x: 425, y: 92, o: 0, rot: 90, scale: 0.3}, {at: 1, x: 440, y: 150, rot: 0}, {at: 3, x: 440, y: 150, o: 0}]),
    shapeItem('dna2', vdna(60, 2), [{at: 2, x: 345, y: 160}, {at: 3, x: 345, y: 160, o: 0}]),
    shapeItem('dna3', vdna(60, 4), [{at: 2, x: 470, y: 235}, {at: 3, x: 470, y: 235, o: 0}]),
    shapeItem('p1', heads, [{at: 2, x: 360, y: 215}, {at: 3, x: 360, y: 215, o: 0}]),
    shapeItem('p2', tails, [{at: 2, x: 505, y: 160}, {at: 3, x: 505, y: 160, o: 0}]),
    shapeItem('p3', fibres, [{at: 2, x: 525, y: 215}, {at: 3, x: 525, y: 215, o: 0}]),
    shapeItem('mats', [{t: 'text', x: 0, y: 0, s: 'protein vỏ: đầu, đuôi, sợi đuôi', size: 11, fill: '#4C3F9A'}], [{at: 2, x: 505, y: 92}, {at: 3, x: 505, y: 92, o: 0}]),
    newPhage('n1', [340, 225, -20], [70, 120, -35]),
    newPhage('n2', [400, 190, 15], [120, 230, 20]),
    newPhage('n3', [460, 230, -5], [200, 90, -10]),
    newPhage('n4', [510, 185, 25], [250, 200, 40]),
    newPhage('n5', [400, 245, 0], [592, 118, 30]),
  ];
}

export const SINH_PROCESS_PRESETS: Record<string, PresetSpec> = {
  BIO_MITOSIS: {
    family: 'PROCESS_STEPS',
    engine: 'BIOLOGY',
    title: 'Nguyên phân',
    question: 'Trước khi bấm qua các kì: em đoán NST nhân đôi ở kì nào, tách nhau ở kì nào? Sau khi đi hết: ghi số NST và số chromatid em đếm được ở kì giữa và kì sau. Một bạn nói "NST nhân đôi ở kì đầu nên kì đầu có gấp đôi NST" — số liệu em đếm được bác bỏ thế nào?',
    keywords: /nguyen phan|mitosis|\bki (?:dau|giua|sau|cuoi)\b/,
    examples: ['nguyên phân', 'các kì của nguyên phân', 'kì giữa kì sau'],
    data: {
      viewBox: [640, 300],
      hold: {name: 'nhiễm sắc thể', item: 'c1b'},
      steps: [
        {title: 'Trước nhân đôi: mỗi NST là một chromatid', body: 'Tế bào mẹ 2n = 4 có 2 cặp NST; mỗi NST ở dạng sợi mảnh dãn xoắn (chất nhiễm sắc) trong nhân.'},
        {title: 'Kì trung gian: nhân đôi NST', body: 'DNA nhân đôi, mỗi NST thành NST kép gồm hai chromatid chị em dính nhau ở tâm động.'},
        {title: 'Kì đầu', body: 'NST kép co xoắn và đóng xoắn dần, thoi phân bào hình thành, màng nhân tiêu biến.'},
        {title: 'Kì giữa', body: 'Các NST kép co xoắn cực đại, xếp thành một hàng ở mặt phẳng xích đạo, mỗi NST kép gắn vào sợi thoi phân bào ở tâm động.'},
        {title: 'Kì sau', body: 'Hai chromatid chị em tách nhau, mỗi chromatid (nay là một NST đơn) được kéo về một cực của tế bào.'},
        {title: 'Kì cuối và phân chia tế bào chất', body: 'NST dãn xoắn, màng nhân tái lập, tế bào chất phân chia tạo hai tế bào con có bộ NST 2n giống tế bào mẹ.'},
      ],
      items: mitosisItems(),
      note: 'Đỏ: NST nguồn mẹ, xanh: NST nguồn bố (hai cặp tương đồng, một dài một ngắn). Số NST ở mỗi tế bào con (2n) bằng tế bào mẹ vì mỗi NST kép tách thành hai chromatid chia đều cho hai cực.',
    },
  },

  BIO_VIRUS_CYCLE: {
    family: 'PROCESS_STEPS',
    engine: 'BIOLOGY',
    title: 'Chu kì nhân lên của virus (sinh tan)',
    question: 'Trước khi bấm qua các giai đoạn: em đoán virus tự tổng hợp protein của nó bằng gì? Sau khi đi hết: ghi năm giai đoạn em thấy và chỗ em đoán sai. Bạn em nói "kháng sinh diệt được virus như diệt vi khuẩn" — chu kì em vừa xem cho thấy vì sao không?',
    keywords: /sinh tan|tiem tan|chu k[yi] nhan len|virus nhan len|thuc khuan the|\bphage\b/,
    examples: ['chu kì sinh tan của virus', 'chu kì nhân lên của virus', 'thực khuẩn thể'],
    data: {
      viewBox: [640, 300],
      hold: {name: 'DNA virus', token: 'DNA', path: [[425, 60], [440, 150], [360, 215], [460, 230], [200, 90]]},
      steps: [
        {title: 'Hấp phụ', body: 'Virus bám đặc hiệu lên thụ thể trên bề mặt tế bào chủ.'},
        {title: 'Xâm nhập', body: 'Virus đưa vật chất di truyền (ở thực khuẩn thể là DNA) vào tế bào chủ; vỏ protein ở lại bên ngoài.'},
        {title: 'Sinh tổng hợp', body: 'Dùng nguyên liệu và enzyme của tế bào chủ, virus nhân bản DNA và tổng hợp protein vỏ; DNA tế bào chủ bị phân hủy.'},
        {title: 'Lắp ráp', body: 'DNA và protein vỏ được lắp ráp thành các virus mới hoàn chỉnh.'},
        {title: 'Phóng thích', body: 'Tế bào chủ bị phá vỡ (tan), các virus mới thoát ra và đi xâm nhiễm tế bào khác.'},
      ],
      items: virusItems(),
      note: 'Chu kì tiềm tan: DNA virus gắn vào NST của tế bào chủ, nhân lên cùng tế bào; khi điều kiện thuận lợi có thể chuyển sang chu kì sinh tan. Tím = protein vỏ virus (đầu, đuôi, sợi đuôi), cam = DNA virus, xám = DNA vi khuẩn chủ.',
    },
  },

  BIO_DNA_FORK: {
    family: 'PROCESS_STEPS',
    engine: 'BIOLOGY',
    title: 'Chạc sao chép DNA: mạch liên tục và đoạn Okazaki',
    question: 'Trước khi chạy chạc sao chép: em đoán vì sao một mạch được tổng hợp liên tục còn mạch kia thành từng đoạn? Sau khi xem: ghi chiều tổng hợp và các enzyme em thấy, chỗ em đoán sai. Một bạn nói "DNA polymerase có thể tổng hợp theo cả hai chiều" — mô phỏng của em bác bỏ thế nào?',
    keywords: /okazaki|chac sao chep|diem khoi dau sao chep|ban bao toan|(?:dna|adn) polymerase|mach lien tuc/,
    examples: ['đoạn Okazaki', 'chạc sao chép', 'nguyên tắc bán bảo toàn'],
    data: {
      viewBox: [640, 300],
      hold: {name: 'enzyme', token: 'E', path: [[600, 128], [304, 128], [476, 160], [446, 98], [336, 98], [465, 158], [600, 158]]},
      steps: [
        {title: 'DNA mẹ xoắn kép', body: 'Hai mạch của phân tử DNA mẹ liên kết bổ sung với nhau (A–T, G–C).'},
        {title: 'Khởi đầu: tháo xoắn tạo chạc hình chữ Y', body: 'Protein và enzyme liên kết vào điểm khởi đầu sao chép, tách DNA thành hai mạch đơn, tạo chạc sao chép hình chữ Y. Mỗi mạch đơn làm khuôn.'},
        {title: 'Đoạn mồi', body: 'Enzyme RNA polymerase tổng hợp đoạn RNA ngắn (đoạn mồi) trên mạch khuôn, cung cấp đầu 3′-OH cho DNA polymerase.'},
        {title: 'Tổng hợp mạch mới', body: 'DNA polymerase chỉ nối nucleotide vào đầu 3′-OH nên mạch mới luôn kéo dài theo chiều 5′→3′. Một mạch được tổng hợp liên tục, mạch kia tổng hợp từng đoạn ngắn.'},
        {title: 'Mạch gián đoạn: các đoạn Okazaki', body: 'Trên mạch khuôn còn lại, mạch mới được tổng hợp thành từng đoạn ngắn gọi là đoạn Okazaki, mỗi đoạn có mồi riêng.'},
        {title: 'Nối các đoạn Okazaki', body: 'Một loại enzyme nối nối các đoạn Okazaki lại thành mạch hoàn chỉnh.'},
        {title: 'Kết quả: bán bảo toàn', body: 'Từ một DNA mẹ tạo hai DNA con giống nhau và giống mẹ; mỗi DNA con gồm một mạch cũ (của mẹ) và một mạch mới tổng hợp.'},
      ],
      items: forkItems(),
      note: 'Hình minh họa đơn giản: chỉ vẽ một chạc sao chép; đoạn mới ngắn hơn thực tế.',
    },
  },
};
