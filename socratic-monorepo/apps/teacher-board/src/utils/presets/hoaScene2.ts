import type {PresetSpec, Shape} from './types';
import {C, box, dot, f1, f2, f3, gripMark, ln, poly, rad, seeded, sig4, txt} from './sceneKit';
import {electrolysisCell} from './hoaApparatus';

// ------------------------------------------------------------------ hợp chất hữu cơ
export interface Organic {
  label: string;
  name: string;
  formula: string;
  cls: string;
  group: string;
  atoms: [number, number, string?][];
  bonds: [number, number, number][];
  hl: number[];
  iso: string;
  /** nhiệt độ sôi ở 1 atm (°C) */
  bp: number;
}
const hex = (): [number, number][] => Array.from({length: 6}, (_, i) => [280 + 52 * Math.cos(rad(60 * i - 30)), 140 + 52 * Math.sin(rad(60 * i - 30))]);
export const ORGANICS: Record<string, Organic> = {
  butane: {label: 'Butane', name: 'butane', formula: 'C₄H₁₀', cls: 'alkane', group: 'không có nhóm chức (liên kết đơn C–C, C–H)', atoms: [[190, 170], [235, 146], [280, 170], [325, 146]], bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1]], hl: [], iso: 'là đồng phân cấu tạo (mạch carbon) của 2-methylpropane', bp: -0.5},
  isobutane: {label: '2-Methylpropane', name: '2-methylpropane (isobutane)', formula: 'C₄H₁₀', cls: 'alkane', group: 'không có nhóm chức; mạch carbon phân nhánh', atoms: [[280, 150], [280, 100], [237, 175], [323, 175]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], hl: [], iso: 'là đồng phân mạch carbon của butane', bp: -11.7},
  butene: {label: 'But-1-ene', name: 'but-1-ene', formula: 'C₄H₈', cls: 'alkene', group: 'liên kết đôi C=C', atoms: [[190, 170], [235, 146], [280, 170], [325, 146]], bonds: [[0, 1, 2], [1, 2, 1], [2, 3, 1]], hl: [0, 1], iso: 'có đồng phân vị trí liên kết đôi là but-2-ene (chính but-2-ene mới có đồng phân hình học cis–trans)', bp: -6.3},
  ethanol: {label: 'Ethanol', name: 'ethanol', formula: 'C₂H₆O', cls: 'alcohol', group: 'nhóm hydroxyl –OH', atoms: [[220, 170], [265, 146], [310, 170, 'OH']], bonds: [[0, 1, 1], [1, 2, 1]], hl: [2], iso: 'là đồng phân nhóm chức của dimethyl ether (CH₃–O–CH₃)', bp: 78.4},
  propan2ol: {label: 'Propan-2-ol', name: 'propan-2-ol', formula: 'C₃H₈O', cls: 'alcohol bậc II', group: 'nhóm –OH gắn vào C bậc hai', atoms: [[220, 175], [265, 150], [310, 175], [265, 100, 'OH']], bonds: [[0, 1, 1], [1, 2, 1], [1, 3, 1]], hl: [3], iso: 'là đồng phân vị trí nhóm chức của propan-1-ol', bp: 82.5},
  ethanal: {label: 'Ethanal', name: 'ethanal (acetaldehyde)', formula: 'C₂H₄O', cls: 'aldehyde', group: 'nhóm carbonyl đầu mạch –CH=O', atoms: [[220, 170], [265, 146], [310, 170, 'O']], bonds: [[0, 1, 1], [1, 2, 2]], hl: [1, 2], iso: 'là đồng phân nhóm chức của oxirane (ethylene oxide)', bp: 20.2},
  acetic: {label: 'Acetic acid', name: 'ethanoic acid (acetic acid)', formula: 'C₂H₄O₂', cls: 'carboxylic acid', group: 'nhóm carboxyl –COOH', atoms: [[200, 175], [245, 150], [245, 100, 'O'], [290, 175, 'OH']], bonds: [[0, 1, 1], [1, 2, 2], [1, 3, 1]], hl: [1, 2, 3], iso: 'là đồng phân nhóm chức của methyl formate (HCOOCH₃)', bp: 118},
  ester: {label: 'Methyl acetate', name: 'methyl acetate', formula: 'C₃H₆O₂', cls: 'ester', group: 'nhóm ester –COO–', atoms: [[170, 175], [215, 150], [215, 100, 'O'], [260, 175, 'O'], [305, 150]], bonds: [[0, 1, 1], [1, 2, 2], [1, 3, 1], [3, 4, 1]], hl: [1, 2, 3], iso: 'là đồng phân nhóm chức của propanoic acid', bp: 57},
  benzene: {label: 'Benzene', name: 'benzene', formula: 'C₆H₆', cls: 'arene', group: 'vòng benzene (hệ electron π liên hợp)', atoms: hex().map(([x, y]) => [x, y] as [number, number]), bonds: [[0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1]], hl: [0, 1, 2, 3, 4, 5], iso: 'các đồng phân mạch hở C₆H₆ (ví dụ hexa-1,5-diyne) kém bền hơn nhiều so với vòng thơm', bp: 80.1},
};

// ------------------------------------------------------------------ điện phân
export const FARADAY = 96485;
export interface Cell {
  label: string;
  cathode: string;
  anode: string;
  /** mol sản phẩm cathode / anode trên 1 mol electron, khối lượng mol cathode */
  cMol: number;
  cM: number;
  cName: string;
  aMol: number;
  aName: string;
  /** số mol ion kim loại có trong bình; hết thì nước bị khử thành H₂ */
  limit?: number;
  note: string;
}
export const CELLS: Record<string, Cell> = {
  nacl: {label: 'Dung dịch NaCl có màng ngăn', cathode: '2H₂O + 2e → H₂ + 2OH⁻', anode: '2Cl⁻ → Cl₂ + 2e', cMol: 1 / 2, cM: 2.016, cName: 'H₂', aMol: 1 / 2, aName: 'Cl₂', note: 'Thu được NaOH ở cathode, khí H₂ và Cl₂: nền tảng công nghiệp chlor–kiềm.'},
  cuso4: {label: 'Dung dịch CuSO₄, điện cực trơ', cathode: 'Cu²⁺ + 2e → Cu', anode: '2H₂O → O₂ + 4H⁺ + 4e', cMol: 1 / 2, cM: 63.546, cName: 'Cu', aMol: 1 / 4, aName: 'O₂', limit: 0.25, note: 'Kim loại đồng bám cathode; dung dịch trở nên acid dần vì sinh H⁺ ở anode.'},
  al2o3: {label: 'Al₂O₃ nóng chảy (cryolite)', cathode: 'Al³⁺ + 3e → Al', anode: '2O²⁻ → O₂ + 4e', cMol: 1 / 3, cM: 26.982, cName: 'Al', aMol: 1 / 4, aName: 'O₂', note: 'Nhôm lỏng chảy xuống đáy; O₂ đốt cháy dần anode than chì nên phải thay định kì.'},
};
/** Số mol electron đã qua mạch: n = It/F. */
export const molElectrons = (I: number, tMin: number) => (I * tMin * 60) / FARADAY;
export const productMass = (cell: Cell, I: number, tMin: number) => Math.min(molElectrons(I, tMin) * cell.cMol, cell.limit ?? Infinity) * cell.cM;
/** Lít H₂ sinh ra ở cathode sau khi ion kim loại đã hết (2H⁺ + 2e → H₂). */
export const lateHydrogen = (cell: Cell, I: number, tMin: number) => Math.max(0, molElectrons(I, tMin) - (cell.limit ?? Infinity) / cell.cMol) * 0.5 * 24.79;
export const anodeLitres = (cell: Cell, I: number, tMin: number) => molElectrons(I, tMin) * cell.aMol * 24.79;
/** Phần Cu²⁺ đã bị khử trong 0,5 L CuSO₄ 0,5 M (0,25 mol): 0 → dung dịch xanh như đầu, 1 → hết màu. */
export const cuFade = (I: number, tMin: number) => Math.min(1, (molElectrons(I, tMin) / 2) / 0.25);

// ------------------------------------------------------------------ polymer
export interface PolymerSpec {
  label: string;
  type: string;
  unit: string;
  mUnit: number;
  monomer: string;
  condense: boolean;
}
export const POLYMERS: Record<string, PolymerSpec> = {
  pe: {label: 'Polyethylene (PE)', type: 'trùng hợp', unit: '–CH₂–CH₂–', mUnit: 28, monomer: 'CH₂=CH₂ (ethylene)', condense: false},
  pvc: {label: 'Poly(vinyl chloride) (PVC)', type: 'trùng hợp', unit: '–CH₂–CHCl–', mUnit: 62.5, monomer: 'CH₂=CHCl (vinyl chloride)', condense: false},
  nylon: {label: 'Nylon-6,6', type: 'trùng ngưng', unit: '–NH(CH₂)₆NH–CO(CH₂)₄CO–', mUnit: 226, monomer: 'hexamethylenediamine + adipic acid', condense: true},
};
export const polymerMass = (p: PolymerSpec, n: number) => p.mUnit * n;
export const waterReleased = (p: PolymerSpec, n: number) => (p.condense ? 2 * n - 1 : 0);

export const HOA_SCENE2_PRESETS: Record<string, PresetSpec> = {
  CHEM_ORGANIC_STRUCTURE: {
    family: 'SCENE_LAB',
    engine: 'CHEMISTRY',
    title: 'Công thức cấu tạo, nhóm chức và đồng phân hợp chất hữu cơ',
    question: 'Trước khi xem: em đoán butane và 2-methylpropane có cùng công thức phân tử không, nhiệt độ sôi chất nào cao hơn? Sau khi xem: ghi công thức cấu tạo, nhóm chức em đọc được cho hai cặp chất bất kì. Bạn em nói "cùng công thức phân tử thì cùng tính chất" — cặp nào của em bác bỏ?',
    keywords: /nhom chuc|dong phan (?:cau tao|mach carbon|vi tri)|cong thuc cau tao|cong thuc khung|dong dang|danh phap hop chat huu co|hop chat huu co/,
    examples: ['nhóm chức', 'đồng phân cấu tạo', 'công thức cấu tạo thu gọn', 'công thức khung phân tử', 'hợp chất hữu cơ'],
    data: {
      viewBox: [560, 260],
      choices: [{key: 'm', label: 'Hợp chất', value: 'ethanol', options: Object.entries(ORGANICS).map(([k, v]) => [k, v.label] as [string, string])}],
      toggles: [{key: 'hl', label: 'Tô nhóm chức', value: true}],
      grip: {key: 'm', name: 'thẻ hợp chất', tray: true},
      draw: (p, _t, s) => {
        const m = ORGANICS[s.m];
        const out: Shape[] = [];
        const shorten = (i: number, j: number): [number, number, number, number] => {
          const a = m.atoms[i];
          const b = m.atoms[j];
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const ux = (b[0] - a[0]) / L;
          const uy = (b[1] - a[1]) / L;
          const ca = a[2] ? 13 : 0;
          const cb = b[2] ? 13 : 0;
          return [a[0] + ux * ca, a[1] + uy * ca, b[0] - ux * cb, b[1] - uy * cb];
        };
        if (p.hl === 1) for (const i of m.hl) out.push({t: 'circle', cx: m.atoms[i][0], cy: m.atoms[i][1], r: 22, fill: 'rgba(234,88,12,0.18)'});
        for (const [i, j, n] of m.bonds) {
          const [x1, y1, x2, y2] = shorten(i, j);
          const dx = x2 - x1;
          const dy = y2 - y1;
          const L = Math.hypot(dx, dy);
          for (let k = 0; k < n; k++) {
            const off = (k - (n - 1) / 2) * 6;
            out.push(ln(x1 - (dy / L) * off, y1 + (dx / L) * off, x2 - (dy / L) * off, y2 + (dx / L) * off, {stroke: C.ink, w: 2.4}));
          }
        }
        m.atoms.forEach(([x, y, sym]) => sym && out.push(txt(x, y + 5, sym, {size: 16, bold: true, fill: C.red})));
        out.push(txt(280, 238, `${m.name} — ${m.formula}`, {size: 14, bold: true}));
        return out;
      },
      readouts: [
        {label: 'Công thức phân tử · loại hợp chất · nhiệt độ sôi', value: (_p, _t, s) => `${ORGANICS[s.m].formula} · ${ORGANICS[s.m].cls} · ${f1(ORGANICS[s.m].bp)} °C`},
        {label: 'Nhóm chức / đặc điểm cấu tạo', value: (_p, _t, s) => ORGANICS[s.m].group},
        {label: 'Đồng phân', value: (_p, _t, s) => ORGANICS[s.m].iso},
      ],
      note: 'Công thức khung: mỗi đỉnh/đầu mút là một nguyên tử C (kèm H cho đủ hóa trị 4), chỉ ghi kí hiệu của dị tố như O. Đồng phân cấu tạo gồm đồng phân mạch carbon, vị trí và nhóm chức.',
    },
  },

  CHEM_LIPID_SOAP: {
    family: 'SCENE_LAB',
    engine: 'CHEMISTRY',
    title: 'Chất béo, xà phòng và cơ chế tẩy rửa (micelle)',
    question: 'Trước khi tăng nồng độ xà phòng: em đoán dưới nồng độ micelle tới hạn thì giọt dầu có bị bao không? Sau khi thử: ghi số phân tử bám quanh giọt dầu và trạng thái em đọc được ở ba nồng độ, có và không có nước cứng. Một bạn nói "cho thật nhiều xà phòng vào nước cứng là giặt sạch như thường" — số liệu của em nói gì?',
    keywords: /xa phong|micelle|chat beo|xa phong hoa|chat giat rua|nuoc cung|acid beo|triglyceride|co che tay rua/,
    examples: ['xà phòng', 'micelle', 'chất béo', 'xà phòng hóa chất béo', 'cơ chế tẩy rửa'],
    data: {
      viewBox: [560, 320],
      grip: {key: 'c'},
      sliders: [{key: 'c', label: 'Nồng độ xà phòng (100 = nồng độ micelle tới hạn)', min: 0, max: 200, step: 5, value: 120}],
      toggles: [{key: 'hard', label: 'Nước cứng (có Ca²⁺)', value: false}],
      draw: (p) => {
        const out: Shape[] = [];
        const cx = 280;
        const cy = 160;
        const eff = p.hard === 1 ? p.c * 0.45 : p.c;
        const ring_n = Math.round(24 * Math.min(1, eff / 100));
        out.push({t: 'circle', cx, cy, r: 44, fill: '#B45309', o: 0.85}, txt(cx, cy + 4, 'dầu mỡ', {size: 12, fill: '#fff', bold: true}));
        for (let i = 0; i < ring_n; i++) {
          const a = (2 * Math.PI * i) / Math.max(ring_n, 1);
          // đuôi kị nước cắm VÀO giọt dầu (từ bán kính 30 trong dầu ra tới đầu ưa nước ở mặt ngoài)
          out.push(ln(cx + 30 * Math.cos(a), cy + 30 * Math.sin(a), cx + 82 * Math.cos(a), cy + 82 * Math.sin(a), {stroke: C.ink, w: 2}), dot(cx + 88 * Math.cos(a), cy + 88 * Math.sin(a), 5.5, C.blue));
        }
        const rng = seeded(4);
        const free = Math.min(18, Math.round(eff / 8));
        for (let i = 0; i < free; i++) {
          const x = 40 + rng() * 480;
          const y = 30 + rng() * 260;
          if (Math.hypot(x - cx, y - cy) < 110) continue;
          const a = rng() * 6.28;
          out.push(ln(x, y, x + 14 * Math.cos(a), y + 14 * Math.sin(a), {stroke: C.ink, w: 2}), dot(x, y, 4.5, C.blue));
        }
        if (p.hard === 1) for (let i = 0; i < 6; i++) out.push(dot(70 + i * 80, 285 - (i % 2) * 14, 9, '#9CA3AF'), txt(70 + i * 80, 289 - (i % 2) * 14, 'Ca²⁺', {size: 8}));
        out.push(txt(280, 24, 'đầu ưa nước → nước · đuôi kị nước → dầu', {size: 11, fill: C.grey}));
        // ống đo xà phòng bên phải: mức xanh = nồng độ, vạch đỏ = nồng độ micelle tới hạn; kéo mặt dung dịch lên xuống (bảng phấn)
        const lv = 280 - (p.c / 200) * 220;
        out.push(box(524, 60, 22, 220, '#FBF9F4', C.ink), {t: 'rect', x: 525, y: lv, w: 20, h: 280 - lv, fill: C.blue, o: 0.55}, ln(518, 170, 552, 170, {stroke: C.red, w: 1.4}), txt(535, 52, 'xà phòng', {size: 10, fill: C.grey}), txt(516, 174, 'CMC', {size: 9, fill: C.red, anchor: 'end'}), gripMark(535, lv));
        return out;
      },
      readouts: [
        {label: 'Phân tử bám quanh giọt dầu (tối đa 24)', value: (p) => String(Math.round(24 * Math.min(1, (p.hard === 1 ? p.c * 0.45 : p.c) / 100)))},
        {label: 'Trạng thái', value: (p) => ((p.hard === 1 ? p.c * 0.45 : p.c) >= 100 ? 'đã tạo micelle bao kín giọt dầu: dầu bị kéo ra khỏi vải' : 'chưa đủ xà phòng: dầu chưa bị nhũ hóa hoàn toàn')},
        {label: 'Xà phòng hóa', value: () => '(RCOO)₃C₃H₅ + 3NaOH → 3RCOONa + C₃H₅(OH)₃'},
      ],
      note: 'Trong nước cứng, Ca²⁺ và Mg²⁺ kết tủa với xà phòng thành muối không tan (cặn), nên cần nhiều xà phòng hơn; chất giặt rửa tổng hợp không tạo kết tủa đó.',
    },
  },

  CHEM_CARBOHYDRATE: {
    family: 'SCENE_LAB',
    engine: 'CHEMISTRY',
    title: 'Glucose: dạng mạch hở và dạng mạch vòng α, β',
    question: 'Trước khi chọn dạng: em đoán trong dung dịch glucose dạng nào chiếm nhiều nhất? Sau khi xem: ghi tỉ lệ các dạng em đọc được. Bạn em nói "dạng mạch hở rất ít nên glucose không thể có phản ứng của nhóm –CHO" — vì sao cân bằng giữa các dạng bác bỏ được lập luận đó?',
    keywords: /glucose (?:dang |o dang )?(?:mach|vong)|cau tao (?:cua )?glucose|dang mach vong|carbohydrate|saccharose|cacbohidrat|gluxit/,
    examples: ['glucose dạng mạch vòng', 'cấu tạo của glucose', 'carbohydrate', 'saccharose'],
    data: {
      viewBox: [560, 320],
      choices: [{key: 'form', label: 'Dạng', value: 'alpha', options: [['open', 'Mạch hở'], ['alpha', 'α-glucose (vòng)'], ['beta', 'β-glucose (vòng)']]}],
      draw: (_p, _t, s) => {
        const out: Shape[] = [];
        if (s.form === 'open') {
          const rows: [string, string][] = [['CH=O', ''], ['H–C–OH', 'R'], ['HO–C–H', 'L'], ['H–C–OH', 'R'], ['H–C–OH', 'R'], ['CH₂OH', '']];
          rows.forEach(([t, side], i) => out.push(txt(280, 50 + i * 42, t, {size: 17, bold: i === 0}), ...(i > 0 && i < 5 ? [ln(280, 56 + i * 42 - 36 + 8, 280, 40 + i * 42 + 2, {stroke: C.grey, w: 1})] : [])));
          out.push(txt(420, 140, 'nhóm –CHO tạo vòng với –OH ở C5', {size: 11, fill: C.grey}));
          return out;
        }
        const pts: [number, number][] = [[360, 130], [320, 190], [240, 190], [200, 130], [240, 70], [320, 70]];
        // công thức Haworth: O của vòng là MỘT ĐỈNH của lục giác (5 C + 1 O), nằm giữa C5 và C1 — trước đây chữ O đặt giữa cạnh nên vòng thành 6 C + O
        out.push(poly(pts, {stroke: C.ink, w: 2.6}), {t: 'circle', cx: 320, cy: 70, r: 12, fill: '#FBF9F4', o: 1});
        out.push(txt(320, 76, 'O', {size: 16, bold: true, fill: C.red}), txt(232, 62, 'C5', {size: 10, fill: C.grey, anchor: 'end'}), txt(188, 134, 'C4', {size: 10, fill: C.grey, anchor: 'end'}), txt(232, 204, 'C3', {size: 10, fill: C.grey, anchor: 'end'}), txt(330, 204, 'C2', {size: 10, fill: C.grey, anchor: 'start'}));
        const sub: [number, number, 'up' | 'down', string][] = [[360, 130, s.form === 'alpha' ? 'down' : 'up', 'OH'], [320, 190, 'down', 'OH'], [240, 190, 'up', 'OH'], [200, 130, 'down', 'OH'], [240, 70, 'up', 'CH₂OH']];
        sub.forEach(([x, y, d, l], i) => {
          const sgn = d === 'up' ? -1 : 1;
          out.push(ln(x, y, x, y + sgn * 34, {stroke: i === 0 ? C.red : C.ink, w: 2}), txt(x, y + sgn * 46, l, {size: 14, bold: true, fill: i === 0 ? C.red : C.ink}));
        });
        out.push(txt(398, 128, 'C1', {size: 11, fill: C.grey}), txt(280, 300, s.form === 'alpha' ? 'OH ở C1 hướng xuống (dưới mặt phẳng vòng)' : 'OH ở C1 hướng lên (cùng phía CH₂OH)', {size: 12, fill: C.red}));
        return out;
      },
      readouts: [
        {label: 'Tỉ lệ trong dung dịch cân bằng', value: () => 'α ≈ 36 %, β ≈ 64 %, mạch hở < 0,01 %'},
        {label: 'Công thức phân tử · phân tử khối', value: () => 'C₆H₁₂O₆ · 180'},
        {label: 'Tính chất nhóm chức', value: (_p, _t, s) => (s.form === 'open' ? 'có nhóm –CHO (phản ứng tráng bạc) và 5 nhóm –OH liền kề (hòa tan Cu(OH)₂)' : 'vòng 6 cạnh (pyranose), nhóm –OH hemiacetal ở C1 quyết định α hay β')},
      ],
      note: 'Trong dung dịch ba dạng chuyển hóa qua lại, nên glucose vẫn cho phản ứng tráng bạc dù chủ yếu ở dạng vòng. Saccharose = α-glucose + β-fructose; tinh bột và cellulose là polymer của glucose.',
    },
  },

  CHEM_POLYMER: {
    family: 'SCENE_LAB',
    engine: 'CHEMISTRY',
    title: 'Polymer: trùng hợp và trùng ngưng',
    question: 'Trước khi đổi số mắt xích: em đoán trùng ngưng nylon-6,6 khác trùng hợp PE ở sản phẩm phụ nào? Sau khi thử: ghi phân tử khối và số phân tử nước giải phóng em đọc được với hai giá trị n. Một bạn nói "phân tử khối polymer bằng n nhân phân tử khối monomer trong mọi trường hợp" — số liệu nylon của em bác bỏ thế nào?',
    keywords: /trung hop|trung ngung|polymer\b|polime|mat xich|nhua pvc|nylon|to nilon|cao su luu hoa/,
    examples: ['trùng hợp', 'trùng ngưng', 'polymer', 'mắt xích', 'nylon-6,6'],
    data: {
      viewBox: [560, 260],
      choices: [{key: 'p', label: 'Polymer', value: 'pe', options: Object.entries(POLYMERS).map(([k, v]) => [k, v.label] as [string, string])}],
      sliders: [{key: 'n', label: 'Số mắt xích n', min: 1, max: 8, step: 1, value: 4}],
      draw: (p, _t, s) => {
        const sp = POLYMERS[s.p];
        const n = Math.round(p.n);
        const out: Shape[] = [txt(280, 30, `monomer: ${sp.monomer}`, {size: 12, fill: C.grey})];
        const w = 460 / Math.max(n, 3);
        for (let i = 0; i < n; i++) {
          const x = 50 + i * w;
          // mắt xích dài (nylon) viết hai dòng; cỡ chữ co theo ô, ô quá hẹp thì ghi "…"
          const lines = sp.unit.length > 16 ? sp.unit.split(/(?=–CO)/) : [sp.unit];
          const size = Math.min(12, (w - 14) / (Math.max(...lines.map((l) => l.length)) * 0.6));
          out.push(box(x, 80, w - 8, 60, i % 2 === 0 ? '#DBEAFE' : '#FEF3C7', C.ink));
          if (size < 7) out.push(txt(x + (w - 8) / 2, 116, '…', {size: 14}));
          else lines.forEach((l, k) => out.push(txt(x + (w - 8) / 2, 115 + (k - (lines.length - 1) / 2) * 16, l, {size})));
          // mỗi mắt xích nylon-6,6 có 2 liên kết amide: n mắt xích (một mạch) giải phóng 2n − 1 phân tử H₂O, khớp số đọc
          if (sp.condense) out.push(dot(x + (w - 8) / 2, 168, 6, C.blue), txt(x + (w - 8) / 2, 190, i < n - 1 ? '2 H₂O ↑' : 'H₂O ↑', {size: 10, fill: C.blue}));
        }
        out.push(txt(30, 118, '[', {size: 60, fill: C.ink}), txt(46 + n * w, 118, ']', {size: 60, anchor: 'start', fill: C.ink}), txt(62 + n * w, 134, 'n', {size: 18, anchor: 'start'}), txt(280, 235, `${sp.type}: n = ${n}`, {size: 13, bold: true}));
        return out;
      },
      readouts: [
        {label: 'Loại phản ứng', value: (_p, _t, s) => POLYMERS[s.p].type},
        {label: 'Phân tử khối M = n × M mắt xích', value: (p, _t, s) => `${f1(polymerMass(POLYMERS[s.p], Math.round(p.n)))} (mắt xích ${f1(POLYMERS[s.p].mUnit)})`},
        {label: 'Số phân tử nước giải phóng', value: (p, _t, s) => String(waterReleased(POLYMERS[s.p], Math.round(p.n)))},
      ],
      note: 'Trùng hợp: monomer có liên kết bội cộng vào nhau, không tạo sản phẩm phụ. Trùng ngưng: monomer có ≥ 2 nhóm chức, mỗi lần nối giải phóng một phân tử nhỏ như H₂O.',
    },
  },

  CHEM_ELECTROLYSIS: {
    family: 'SCENE_LAB',
    engine: 'CHEMISTRY',
    title: 'Điện phân và định luật Faraday',
    question: 'Trước khi điện phân CuSO₄: em đoán ở cathode và anode sinh ra chất gì? Sau khi thử: ghi số mol electron và lượng chất em đọc được với hai bộ I, t. Bạn em nói "tăng gấp đôi cường độ dòng điện thì phải chạy gấp đôi thời gian" — số liệu Faraday của em nói ngược lại thế nào?',
    keywords: /dien phan|dinh luat faraday ve dien phan|ma dien|tinh luyen dong|dieu che nhom|chlor[- ]?kiem|catot|anot|(?:^| )(?:cathode|anode)\b|cuc am|cuc duong cua binh dien phan/,
    examples: ['điện phân', 'điện phân dung dịch NaCl', 'mạ điện', 'điều chế nhôm'],
    data: {
      viewBox: [560, 320],
      choices: [{key: 'cell', label: 'Hệ điện phân', value: 'cuso4', options: Object.entries(CELLS).map(([k, v]) => [k, v.label] as [string, string])}],
      grip: {key: 'I'},
      sliders: [
        {key: 'I', label: 'Cường độ dòng điện I', unit: 'A', min: 0.5, max: 10, step: 0.5, value: 2},
        {key: 'tm', label: 'Thời gian điện phân', unit: 'phút', min: 1, max: 120, step: 1, value: 30},
      ],
      time: {max: 8, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t, s) => {
        const cell = CELLS[s.cell];
        const m = productMass(cell, p.I, p.tm);
        // lớp kim loại bám dày theo khối lượng (thang log cho khỏi tràn), dung dịch CuSO₄ nhạt dần theo phần Cu²⁺ đã bị khử (0,5 L × 0,5 M = 0,25 mol)
        const dep = Math.min(30, Math.log10(m * 100 + 1) * 10);
        const fade = s.cell === 'cuso4' ? cuFade(p.I, p.tm) : 0;
        const out: Shape[] = electrolysisCell(s.cell, t, dep, fade, p.I);
        out.push(txt(206, 304, fade >= 1 ? 'hết Cu²⁺, sinh H₂' : `sinh ra ${cell.cName}`, {size: 13, bold: true, fill: C.blue}), txt(356, 304, `sinh ra ${cell.aName}`, {size: 13, bold: true, fill: C.red}));
        // núm trượt chỉnh dòng của nguồn (bảng phấn cầm núm kéo ngang = I)
        const hx = 410 + ((p.I - 0.5) / 9.5) * 120;
        out.push(ln(410, 28, 530, 28, {stroke: '#57534E', w: 4}), {t: 'circle', cx: hx, cy: 28, r: 8, fill: '#2B2823', o: 1}, txt(470, 14, `chỉnh dòng: I = ${f1(p.I)} A`, {size: 11, fill: '#57534E'}), gripMark(hx, 28));
        return out;
      },
      readouts: [
        {label: 'Ở cathode · ở anode', value: (p, _t, s) => `${lateHydrogen(CELLS[s.cell], p.I, p.tm) > 0 ? '2H⁺ + 2e → H₂' : CELLS[s.cell].cathode} · ${CELLS[s.cell].anode}`},
        {label: 'Số mol electron n = It/F', value: (p) => `${sig4(Math.round(molElectrons(p.I, p.tm) * 1e5) / 1e5)} mol`},
        {label: 'Chất ở cathode · khí ở anode', value: (p, _t, s) => `${f2(productMass(CELLS[s.cell], p.I, p.tm))} g ${CELLS[s.cell].cName} · ${f3(anodeLitres(CELLS[s.cell], p.I, p.tm))} L ${CELLS[s.cell].aName} (25 °C)${lateHydrogen(CELLS[s.cell], p.I, p.tm) > 0 ? `; đã hết Cu²⁺, cathode sinh thêm ${f2(lateHydrogen(CELLS[s.cell], p.I, p.tm))} L H₂` : ''}`},
      ],
      tell: (p, _t, s) => {
        const cell = CELLS[s.cell];
        if (s.cell === 'nacl') return 'Ở cathode, nước nhận electron nên khí hydrogen sủi lên và để lại ion OH⁻. Ở anode, ion Cl⁻ nhường electron thành khí chlorine; màng ngăn giữ khí này không gặp NaOH.';
        if (s.cell === 'al2o3') return 'Ion Al³⁺ nhận electron ở đáy bể là cathode, thành aluminium lỏng. Ion O²⁻ nhường electron ở anode thành khí oxygen, khí này đốt mòn dần thanh than.';
        if (lateHydrogen(cell, p.I, p.tm) > 0) return 'Ion Cu²⁺ đã hết nên copper không bám thêm, thay vào đó khí hydrogen sủi lên ở cathode. Ở anode vẫn sủi khí oxygen, dung dịch đã thành acid.';
        return `Ion Cu²⁺ đi về cathode, nhận electron thành copper bám quanh thanh, sau ${f1(p.tm)} phút được ${f2(productMass(cell, p.I, p.tm))} g. Ở anode, nước nhường electron nên khí oxygen sủi lên.`;
      },
      note: 'm = A·I·t/(n·F): khối lượng tỉ lệ thuận với điện lượng Q = It. ' + 'NaCl có màng ngăn tạo NaOH, H₂, Cl₂; CuSO₄ (0,5 L dung dịch 0,5 M) dùng mạ và tinh luyện đồng; Al₂O₃ nóng chảy điều chế nhôm.',
    },
  },
};
