import type {PresetSpec, ProcessItem, Shape} from './types';
import {bacterium, enzyme, flowArrow, helix, labelItem, plasmid, shapeItem, shiftAll} from './bioKit';

/** Gene người (cam) cắt bằng enzyme giới hạn, ghép vào plasmid (vòng xanh, có gene kháng kháng sinh tím), biến nạp vào E. coli, nhân dòng. */
function geneItems(): ProcessItem[] {
  const GENE = '#F08A2C';
  const insulin: Shape[] = [
    ...Array.from({length: 7}, (_, i) => ({t: 'circle', cx: i * 5, cy: 0, r: 2.6, fill: '#E5533D', o: 1}) as Shape),
    ...Array.from({length: 9}, (_, i) => ({t: 'circle', cx: i * 5 - 4, cy: 11, r: 2.6, fill: '#C2410C', o: 1}) as Shape),
    {t: 'line', x1: 5, y1: 2, x2: 5, y2: 9, stroke: '#EAB308', w: 1.6},
    {t: 'line', x1: 25, y1: 2, x2: 25, y2: 9, stroke: '#EAB308', w: 1.6},
  ];
  const cut = [...helix(96, {hi: [72, 96, GENE], phase: 0}), ...shiftAll(helix(110, {phase: 2.1}), 160, 0)];
  return [
    shapeItem('cell', bacterium(260, 140, {nucleoid: true, plasmids: [], seed: 5, flagellum: true}), [{at: 3, x: 470, y: 188}]),
    labelItem('cell-label', 'E. coli (tế bào nhận)', [{at: 3, x: 470, y: 278}], '#3F5A30'),
    shapeItem('cell2', bacterium(120, 54, {plasmids: [[-24, 0], [22, 4]], insert: GENE, seed: 7}), [{at: 4, x: 392, y: 50}]),
    shapeItem('cell3', bacterium(120, 54, {plasmids: [[-20, 2], [26, -2]], insert: GENE, seed: 9}), [{at: 4, x: 548, y: 50}]),
    shapeItem('dna', helix(270, {hi: [96, 160, GENE]}), [{at: 0, x: 24, y: 52}, {at: 1, x: 24, y: 52, shapes: cut}], {label: 'DNA tế bào người', lx: 60, ly: -24, fill: '#3B4A8C', anchor: 'start'}),
    shapeItem('gene', helix(64, {hi: [0, 64, GENE]}), [{at: 0, x: 120, y: 52, o: 0}, {at: 1, x: 340, y: 52}, {at: 2, x: 120, y: 214, o: 0}], {label: 'gene', lx: 32, ly: -22, fill: '#B45309'}),
    shapeItem('plasmid', plasmid(46, {marker: '#8B5CF6'}), [
      {at: 0, x: 120, y: 214, label: 'plasmid'},
      {at: 1, x: 120, y: 214, label: 'plasmid mở', shapes: plasmid(46, {marker: '#8B5CF6', open: true})},
      {at: 2, x: 120, y: 214, label: 'tái tổ hợp', shapes: plasmid(46, {marker: '#8B5CF6', insert: GENE})},
      {at: 3, x: 480, y: 232, label: '', scale: 0.42, shapes: plasmid(46, {marker: '#8B5CF6', insert: GENE})},
    ], {label: 'plasmid', lx: 0, ly: 4, fill: '#1F6B43'}),
    shapeItem('marker', [{t: 'line', x1: -30, y1: 24, x2: -66, y2: 46, stroke: '#78716C', w: 1, dash: '3 3'}, {t: 'text', x: -70, y: 58, s: 'gene kháng kháng sinh (để chọn lọc)', size: 10.5, anchor: 'start', fill: '#6D28D9'}], [{at: 0, x: 120, y: 214}, {at: 3, x: 120, y: 214, o: 0}]),
    shapeItem('enzyme', [...enzyme(15, '#F28B82'), {t: 'text', x: 24, y: 4, s: 'enzyme giới hạn (vd. EcoRI)', size: 11, anchor: 'start', fill: '#B42318', bold: true}], [{at: 1, x: 196, y: 128}, {at: 2, x: 196, y: 128, o: 0}]),
    shapeItem('site', [
      {t: 'text', x: 0, y: 0, s: "5′ – G ↓A A T T C – 3′", size: 12, anchor: 'start', fill: '#44403C', bold: true},
      {t: 'text', x: 0, y: 16, s: "3′ – C T T A A↑ G – 5′", size: 12, anchor: 'start', fill: '#44403C', bold: true},
      {t: 'text', x: 0, y: 34, s: 'cắt so le → hai đầu dính AATT bổ sung', size: 11, anchor: 'start', fill: '#B42318'},
    ], [{at: 1, x: 420, y: 110}, {at: 3, x: 420, y: 110, o: 0}]),
    shapeItem('ligase', [...enzyme(14, '#B07CD8'), {t: 'text', x: 22, y: 4, s: 'ligase nối liên kết phosphodiester', size: 11, anchor: 'start', fill: '#6B3FA0', bold: true}], [{at: 2, x: 196, y: 150}, {at: 3, x: 196, y: 150, o: 0}]),
    shapeItem('arrow', flowArrow(0, 0, 220, -24, '#78716C', -30), [{at: 3, x: 172, y: 214}, {at: 4, x: 172, y: 214, o: 0}], {label: 'biến nạp (sốc nhiệt / xung điện)', lx: 110, ly: 30, fill: '#57534E', size: 11}),
    shapeItem('prod1', insulin, [{at: 4, x: 382, y: 150}]),
    shapeItem('prod2', insulin, [{at: 4, x: 520, y: 220}]),
    shapeItem('prod3', insulin, [{at: 4, x: 540, y: 150}]),
    labelItem('prod-label', 'insulin người: chuỗi A (21 aa) + chuỗi B (30 aa) nối cầu disulfide', [{at: 4, x: 470, y: 296}], '#B91C1C', {size: 11}),
    labelItem('clone', 'nhân dòng: mọi tế bào con đều mang plasmid tái tổ hợp', [{at: 4, x: 470, y: 98}], '#3F5A30', {size: 11}),
  ];
}

export const PROCESS_PRESETS: Record<string, PresetSpec> = {
  BIO_GENE_ENGINEERING: {
    family: 'PROCESS_STEPS',
    engine: 'BIOLOGY',
    title: 'DNA tái tổ hợp và chuyển gene',
    question: 'Trước khi bấm qua các bước: em đoán vì sao phải dùng cùng một enzyme cắt cho cả gene và plasmid? Sau khi đi hết: ghi các bước em thấy và chỗ em đoán sai. Bạn em nói "chuyển gene là trộn gene vào vi khuẩn là xong" — bước nào em thấy là bắt buộc để biết tế bào nào đã nhận gene?',
    keywords: /(?:dna|adn) tai to hop|cong nghe (?:dna|adn|gene|gen)\b|plasmid|enzyme gioi han|recombinant/,
    examples: ['DNA tái tổ hợp', 'plasmid và enzyme giới hạn', 'công nghệ gene'],
    data: {
      viewBox: [640, 300],
      hold: {name: 'gene', token: 'gene', path: [[120, 52], [340, 52], [120, 214], [480, 232], [382, 150]]},
      steps: [
        {title: 'Tách gene và plasmid', body: 'Tách DNA từ tế bào cho (ví dụ gene insulin của người) và plasmid từ vi khuẩn dùng làm vector. Plasmid là DNA vòng nhỏ, có khả năng tái bản.'},
        {title: 'Cắt bằng enzyme giới hạn', body: 'Cùng một enzyme giới hạn cắt gene và cắt mở vòng plasmid, tạo hai đầu dính bổ sung.'},
        {title: 'Nối bằng ligase', body: 'Enzyme ligase nối gene vào plasmid theo nguyên tắc bổ sung ở đầu dính, tạo plasmid tái tổ hợp.'},
        {title: 'Biến nạp vào E. coli', body: 'Đưa plasmid tái tổ hợp vào tế bào vi khuẩn. Plasmid tái bản cùng tế bào chủ.'},
        {title: 'Nhân dòng và biểu hiện', body: 'Vi khuẩn phân chia thành nhiều tế bào mang gene chuyển và tổng hợp protein của gene (ví dụ insulin người); sản phẩm được tách và tinh chế.'},
      ],
      items: geneItems(),
      note: 'Bấm "Bước tiếp" hoặc ▶ để chạy quy trình; chạm một bước để nhảy tới.',
    },
  },
};
