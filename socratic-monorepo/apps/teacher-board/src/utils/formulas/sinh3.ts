import type {Shape} from '../presets/types';
import {seeded} from '../presets/sceneKit';
import {AA_NAME, classifyMutation, mutate, transcribe, translate, type MutationKind} from '../presets/sinhData';
import {CODON_W, STRUCT, bioAccumulation, driftPath, energyAt, expectedPath, offspring, surfaceToVolume} from '../presets/sinh2Scene';
import {PYRAMIDS, lincolnPetersen} from '../presets/sinh3';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {hArrow, hDisc, hLine, hPoly, hRect, hRing, hTag} from './hl';

/** gộp mảng hình lồng nhau (kể cả false) */
const hAll = (...parts: unknown[]): Shape[] => (parts.flat(Infinity) as (Shape | false | null | undefined)[]).filter((x): x is Shape => !!x);

/** Công thức Sinh SCENE (10 mô hình). */
export const SINH3_THEORIES: Record<string, Theory<Shape[]>> = {};

const rad = (d: number) => (d * Math.PI) / 180;

// ================================================================== Tỉ lệ S/V, tế bào nhân sơ - nhân thực
const sv = (c: FCtx) => {
  const L = c.p.L;
  const cube = (l: number, i: number) => {
    const side = l * 5; // khớp hình vẽ ở sinh2Scene (một thang cho hai khối)
    return {x: 80 + i * 240, y: 260 - side, side};
  };
  return {L, a: cube(L, 0), b: cube(2 * L, 1)};
};
const svOn = (c: FCtx) => c.s.mode === 'sv';
SINH3_THEORIES.BIO_SCALE_CELL_TYPES = {
  intro: 'Chọn "Nhân sơ và nhân thực" để so sánh hai kiểu tế bào, hoặc "Tỉ lệ S/V" để xem vì sao tế bào không thể lớn tùy ý.',
  lines: [
    {title: 'Diện tích mặt (hình lập phương)', tex: `${t('S', `S = 6L^{2}`)}`, when: svOn},
    {title: 'Thể tích', tex: `${t('V', `V = L^{3}`)}`, when: svOn},
    {title: 'Tỉ lệ diện tích trên thể tích', tex: `${t('sv', `\\dfrac{S}{V} = \\dfrac{6}{L}`)}`, when: svOn},
    {title: 'Tế bào lớn gấp đôi', tex: `${t('dbl', `L \\to 2L:\\; S\\times 4,\\; V \\times 8,\\; \\dfrac{S}{V} \\text{ giảm một nửa}`)}`, when: svOn},
    {title: 'Kích thước tế bào nhân sơ', tex: `${t('pro', `1\\text{–}5\\ \\mu m`)}`, when: (c) => !svOn(c)},
    {title: 'Kích thước tế bào nhân thực', tex: `${t('euk', `10\\text{–}100\\ \\mu m`)}`, when: (c) => !svOn(c)},
    {title: 'Màng nhân và vùng nhân', tex: `${t('nuc', `\\text{nhân thực: có màng nhân;\\ nhân sơ: vùng nhân}`)}`, when: (c) => !svOn(c)},
  ],
  terms: {
    S: ft('Diện tích bề mặt S', 'Tổng diện tích sáu mặt của khối: nơi chất đi vào và ra khỏi tế bào qua màng. Tăng theo bình phương cạnh.', ['cubeA'], (c) => V(6 * sv(c).L ** 2, 'µm²')),
    V: ft('Thể tích V', 'Lượng chất sống cần được nuôi dưỡng. Tăng theo lập phương cạnh nên tăng nhanh hơn diện tích khi tế bào lớn lên.', ['cubeA'], (c) => V(sv(c).L ** 3, 'µm³')),
    sv: ft('Tỉ lệ S/V = 6/L', 'Mỗi đơn vị thể tích "được" bao nhiêu diện tích màng. Tế bào nhỏ có S/V lớn nên trao đổi chất nhanh đủ nuôi tế bào; tế bào lớn S/V nhỏ nên khó trao đổi.', ['cubeA'], (c) => V(surfaceToVolume(sv(c).L), 'µm⁻¹')),
    dbl: ft('Tế bào lớn gấp đôi', 'Khối bên phải có cạnh gấp đôi: S tăng 4 lần nhưng V tăng 8 lần nên S/V chỉ còn một nửa. Đó là lí do tế bào phải nhỏ hoặc có cấu trúc gấp nếp (lông ruột, tế bào kéo dài).', ['cubeB'], (c) => V(surfaceToVolume(2 * sv(c).L), 'µm⁻¹', 'S/V của khối 2L')),
    pro: ft('Tế bào nhân sơ', 'Nhỏ (1–5 µm), chưa có màng nhân, DNA vòng nằm ở vùng nhân, ribosome 70S, không có bào quan có màng; S/V lớn nên sinh sản rất nhanh.', ['proc'], () => V('1–5 µm')),
    euk: ft('Tế bào nhân thực', 'Lớn hơn (10–100 µm), có nhân hoàn chỉnh và nhiều bào quan có màng (ti thể, lưới nội chất...), ribosome 80S: phân chia các hoạt động sống vào từng ngăn riêng.', ['eukc'], () => V('10–100 µm')),
    nuc: ft('Màng nhân', 'Điểm khác biệt cơ bản: ở nhân thực DNA được bao trong nhân có màng kép, ở nhân sơ DNA nằm tự do trong vùng nhân.', ['nucleus', 'nucleoid'], () => V('có ở nhân thực')),
  },
  marks: {
    cubeA: (c) => hRect(sv(c).a.x, sv(c).a.y, sv(c).a.side, sv(c).a.side, {rx: 2}),
    cubeB: (c) => hRect(sv(c).b.x, sv(c).b.y, sv(c).b.side, sv(c).b.side, {rx: 2}),
    proc: () => hRect(46, 100, 150, 100, {rx: 40}),
    eukc: () => hDisc(400, 150, 85),
    nucleus: () => hRing(400, 140, 36),
    nucleoid: () => hRect(86, 120, 56, 36, {rx: 14}),
  },
};

// ================================================================== Phân tử sinh học
const bm = (c: FCtx) => ({m: c.s.m as string, lvl: Math.round(c.p.lvl)});
const on = (m: string) => (c: FCtx) => c.s.m === m;
const protBox = (lvl: number): Shape[] => [hRect(50, 135, 420, 30, {rx: 6}), hRect(55, 105, 460, 90, {rx: 6}), hRect(165, 70, 230, 170, {rx: 8}), hRect(145, 65, 270, 200, {rx: 8})][lvl - 1] as unknown as Shape[];
SINH3_THEORIES.BIO_BIOMOLECULES = {
  intro: 'Chọn phân tử ở ô phía trên; với protein, kéo thanh "Bậc cấu trúc" từ 1 đến 4.',
  lines: [
    {title: 'Liên kết hydrogen giữa các phân tử nước', tex: `${t('hbw', `O^{\\delta-}\\cdots H^{\\delta+}{-}O`)}`, when: on('water')},
    {title: 'Phospholipid', tex: `${t('head', `\\text{đầu ưa nước}`)}\\;+\\;${t('tail', `\\text{đuôi kị nước}`)}`, when: on('lipid')},
    {title: 'Liên kết peptide', tex: `${t('pep', `{-}CO{-}NH{-}`)}`, when: on('protein')},
    {title: 'Bậc cấu trúc protein', tex: `${t('lv', `\\text{bậc } 1 \\to 2 \\to 3 \\to 4`)}`, when: on('protein')},
    {title: 'Cặp base A–T', tex: `${t('at', `A = T\\ (2\\ \\text{liên kết H})`)}`, when: on('nucleic')},
    {title: 'Cặp base G–C', tex: `${t('gc', `G \\equiv C\\ (3\\ \\text{liên kết H})`)}`, when: on('nucleic')},
    {title: 'Số liên kết hydrogen', tex: `${t('H', `H = 2N_{A=T} + 3N_{G\\equiv C}`)}`, when: on('nucleic')},
  ],
  terms: {
    hbw: ft('Liên kết hydrogen', 'Nguyên tử H mang điện tích dương một phần (δ+) của phân tử nước bị hút bởi O mang điện tích âm một phần (δ−) của phân tử khác. Nhờ đó nước có nhiệt dung riêng lớn, sức căng bề mặt cao và là dung môi tốt.', ['waterO', 'hbond'], () => V('3 liên kết ở hình')),
    head: ft('Đầu ưa nước', 'Nhóm phosphate phân cực hướng ra phía có nước (ngoài và trong tế bào), tạo hai mặt của màng.', ['heads'], () => V('quay ra ngoài')),
    tail: ft('Đuôi kị nước', 'Hai chuỗi acid béo không phân cực xếp quay vào nhau ở giữa lớp kép, tạo hàng rào ngăn các chất tan trong nước đi qua tự do.', ['tails'], () => V('quay vào trong')),
    pep: ft('Liên kết peptide', 'Nhóm –COOH của amino acid này nối với –NH₂ của amino acid sau, loại một phân tử nước; nhiều amino acid nối nhau thành chuỗi polypeptide (cấu trúc bậc 1).', ['prot'], (c) => V(bm(c).lvl, undefined, 'bậc cấu trúc đang xem')),
    lv: ft('Bốn bậc cấu trúc protein', 'Bậc 1: trình tự amino acid. Bậc 2: xoắn α, gấp nếp β nhờ liên kết hydrogen. Bậc 3: chuỗi cuộn tạo hình không gian. Bậc 4: nhiều chuỗi ghép lại (hemoglobin có 4 chuỗi). Hình dạng quyết định chức năng.', ['prot'], (c) => V(bm(c).lvl)),
    at: ft('Cặp A–T', 'Adenine ghép với thymine bằng 2 liên kết hydrogen (ở RNA, T được thay bằng uracil).', ['atRows'], () => V(2, undefined, 'liên kết H mỗi cặp')),
    gc: ft('Cặp G–C', 'Guanine ghép với cytosine bằng 3 liên kết hydrogen nên bền hơn A–T: đoạn DNA nhiều G–C khó tách mạch hơn.', ['gcRows'], () => V(3, undefined, 'liên kết H mỗi cặp')),
    H: ft('Tổng liên kết hydrogen', 'Cộng số liên kết của mọi cặp base: H = 2·N(A–T) + 3·N(G–C). Với 5 cặp ở hình (3 cặp A–T, 2 cặp G–C) có 12 liên kết.', ['allRows'], () => V(12)),
  },
  marks: {
    waterO: () => hAll([[262, 150], [318.6, 222.5], [318.6, 77.5], [170, 150]].map(([x, y]) => hRing(x, y, 22))),
    hbond: () => hAll(hLine(262, 150, 318.6, 222.5, {w: 4, dash: '6 4'}), hLine(262, 150, 318.6, 77.5, {w: 4, dash: '6 4'}), hLine(170, 150, 262, 150, {w: 4, dash: '6 4'})),
    heads: () => hAll(hRect(50, 78, 440, 24, {rx: 8}), hRect(50, 198, 440, 24, {rx: 8})),
    tails: () => hRect(50, 104, 440, 92, {rx: 6}),
    prot: (c) => protBox(bm(c).lvl),
    atRows: () => hAll([0, 2, 4].map((i) => hRect(84, 70 + i * 42 - 18, 392, 36, {rx: 4}))),
    gcRows: () => hAll([1, 3].map((i) => hRect(84, 70 + i * 42 - 18, 392, 36, {rx: 4}))),
    allRows: () => hRect(76, 46, 408, 218, {rx: 6}),
  },
};

// ================================================================== Vận chuyển qua màng
const mt = (c: FCtx) => ({m: c.s.m as string, out: Math.round(c.p.out), inn: Math.round(c.p.in), g: Math.round(c.p.out) - Math.round(c.p.in), atp: c.p.atp === 1});
SINH3_THEORIES.BIO_MEMBRANE_TRANSPORT = {
  intro: 'Màng ở giữa, bên trên là ngoài tế bào, bên dưới là trong tế bào; chấm đỏ là chất tan, chấm xanh lục là dòng vận chuyển thực.',
  lines: [
    {title: 'Chênh lệch nồng độ', tex: `${t('grad', `\\Delta C = C_{ngoài} - C_{trong}`)}`},
    {title: 'Nồng độ hai bên màng', tex: `${t('co', `C_{ngoài}`)}\\;,\\qquad ${t('ci', `C_{trong}`)}`},
    {title: 'Vận chuyển thụ động', tex: `${t('J', `J \\propto \\Delta C`)}`, when: (c) => c.s.m !== 'active'},
    {title: 'Vận chuyển chủ động', tex: `${t('atp', `ATP \\to ADP + P_i`)}`, when: (c) => c.s.m === 'active'},
    {title: 'Kênh hay bơm protein', tex: `${t('prot', `\\text{protein xuyên màng}`)}`, when: (c) => c.s.m !== 'passive'},
  ],
  terms: {
    grad: ft('Chênh lệch nồng độ ΔC', 'Hiệu nồng độ chất tan hai bên màng. Chất khuếch tán xuôi gradient: từ nơi đậm đặc sang nơi loãng hơn, cho đến khi cân bằng.', ['zout', 'zin'], (c) => V(mt(c).g)),
    co: ft('Nồng độ ngoài tế bào', 'Mật độ chấm đỏ phía trên màng: càng nhiều chấm thì nồng độ càng cao.', ['zout'], (c) => V(mt(c).out)),
    ci: ft('Nồng độ trong tế bào', 'Mật độ chấm đỏ phía dưới màng, tức lượng chất tan trong tế bào.', ['zin'], (c) => V(mt(c).inn)),
    J: ft('Tốc độ khuếch tán', 'Khuếch tán thụ động (qua lớp kép hay qua kênh) có dòng thực tỉ lệ với chênh lệch nồng độ và không tốn năng lượng; ΔC = 0 thì chỉ còn cân bằng động.', ['membrane'], (c) => V(Math.abs(mt(c).g), undefined, mt(c).g === 0 ? 'cân bằng' : mt(c).g > 0 ? 'vào trong' : 'ra ngoài')),
    atp: ft('Năng lượng ATP', 'Bơm vận chuyển chủ động tiêu tốn ATP để đưa chất ngược gradient, từ nơi loãng sang nơi đậm đặc (ví dụ bơm Na⁺–K⁺: 3 Na⁺ ra, 2 K⁺ vào). Tắt ATP thì bơm ngừng.', ['pump'], (c) => V(mt(c).atp ? 'có ATP' : 'không có ATP')),
    prot: ft('Protein xuyên màng', 'Kênh cho chất phân cực hoặc ion đi qua màng xuôi gradient (khuếch tán tăng cường); bơm dùng năng lượng đưa chất ngược gradient. Cả hai có tính chọn lọc.', ['pump'], () => V('kênh hoặc bơm')),
  },
  marks: {
    zout: () => hRect(40, 26, 480, 104, {rx: 6}),
    zin: () => hRect(40, 228, 480, 76, {rx: 6}),
    membrane: () => hRect(36, 140, 490, 80, {rx: 6}),
    pump: (c) => (c.s.m === 'passive' ? hTag(280, 180, 'khuếch tán trực tiếp qua lớp kép') : hRect(258, 136, 44, 88, {rx: 10})),
  },
};

// ================================================================== Hướng động
const tp = (c: FCtx) => {
  const grow = 1 - Math.exp(-c.t / 2.5);
  const theta = c.p.tip === 1 ? rad(c.p.ang) * 0.9 * grow : 0;
  const pts: [number, number][] = [];
  let x = 280;
  let y = 270;
  for (let i = 0; i <= 40; i++) {
    pts.push([x, y]);
    const a = theta * (i / 40);
    x += (190 / 40) * Math.sin(a);
    y -= (190 / 40) * Math.cos(a);
  }
  const bend = rad(75) * grow;
  const shoot: [number, number][] = [];
  const root: [number, number][] = [];
  for (let i = 0; i <= 30; i++) {
    const a = (bend * i) / 30;
    shoot.push([280 + i * 5.5 * Math.cos(a), 160 - i * 5.5 * Math.sin(a)]);
    root.push([280 - i * 4 * Math.cos(a), 160 + i * 4 * Math.sin(a)]);
  }
  return {grow, theta, pts, tip: pts[pts.length - 1], shoot, root, sun: [280 + 220 * Math.sin(rad(c.p.ang)), 100 - 40 * Math.cos(rad(c.p.ang))] as [number, number]};
};
const photo = (c: FCtx) => c.s.mode === 'photo';
SINH3_THEORIES.BIO_PLANT_TROPISM = {
  intro: 'Chọn kích thích (ánh sáng hoặc trọng lực), kéo thanh thời gian để xem cây sinh trưởng; các chấm cam là auxin.',
  lines: [
    {title: 'Auxin phân bố không đều', tex: `${t('aux', `C_{auxin}\\ (\\text{phía tối}) > C_{auxin}\\ (\\text{phía sáng})`)}`, when: photo},
    {title: 'Góc ánh sáng', tex: `${t('sun', `\\alpha`)}`, when: photo},
    {title: 'Đỉnh ngọn tạo auxin', tex: `${t('tip', `\\text{đỉnh ngọn} \\to \\text{auxin}`)}`, when: photo},
    {title: 'Mô hình độ uốn (minh họa)', tex: `${t('bend', `\\theta(t) = 0{,}9\\,\\alpha\\,(1 - e^{-t/2{,}5})`)}`, when: photo},
    {title: 'Hướng trọng lực', tex: `${t('shoot', `\\text{thân: hướng trọng lực âm}`)}\\;,\\quad ${t('root', `\\text{rễ: hướng trọng lực dương}`)}`, when: (c) => !photo(c)},
    {title: 'Trọng lực', tex: `${t('g', `\\vec g`)}`, when: (c) => !photo(c)},
  ],
  terms: {
    aux: ft('Phân bố auxin', 'Ánh sáng một phía làm auxin di chuyển sang phía tối. Tế bào thân bên có nhiều auxin dãn dài nhanh hơn nên thân uốn về phía ánh sáng (hướng sáng dương). Chấm cam nhiều hơn ở phía tối.', ['auxdots'], (c) => V(c.p.tip !== 1 ? 'không có (đã cắt ngọn)' : c.p.ang === 0 ? 'đều hai bên' : c.p.ang > 0 ? 'phía trái (tối)' : 'phía phải (tối)')),
    sun: ft('Góc chiếu của ánh sáng', 'Hướng ngọn đèn so với phương thẳng đứng: góc càng lớn thì chênh lệch auxin hai bên càng rõ và thân uốn nhiều hơn.', ['lamp'], (c) => V(c.p.ang, '°')),
    tip: ft('Đỉnh ngọn', 'Đỉnh thân là nơi tổng hợp auxin; cắt ngọn thì không còn nguồn auxin và cây không uốn về phía sáng (tắt công tắc "Còn đỉnh ngọn" để kiểm chứng).', ['tipdot'], (c) => V(c.p.tip === 1 ? 'còn đỉnh ngọn' : 'đã cắt ngọn')),
    bend: ft('Độ uốn theo thời gian', 'Mô hình minh họa của mô phỏng (không phải định luật): độ uốn tăng nhanh lúc đầu rồi chậm dần về 0,9 lần góc chiếu.', ['stem'], (c) => V(Math.round(((tp(c).theta * 180) / Math.PI) * 10) / 10, '°')),
    shoot: ft('Thân hướng sáng, nghịch trọng lực', 'Thân có hướng động âm với trọng lực: phía dưới nhiều auxin hơn, dãn nhanh hơn nên thân uốn mọc lên trên.', ['shoot'], () => V('mọc lên')),
    root: ft('Rễ hướng trọng lực dương', 'Rễ nhạy với auxin hơn thân: nồng độ auxin ở phía dưới ức chế dãn dài nên phía trên dài nhanh hơn và rễ uốn xuống đất.', ['root'], () => V('mọc xuống')),
    g: ft('Trọng lực', 'Kích thích làm cây nằm ngang: các hạt tinh bột trong tế bào lắng xuống phía dưới báo cho cây biết phương của trọng lực.', ['gravity'], () => V('hướng xuống')),
  },
  marks: {
    stem: (c) => hPoly(tp(c).pts, {close: false, w: 6}),
    tipdot: (c) => hRing(tp(c).tip[0], tp(c).tip[1], 14),
    lamp: (c) => hDisc(tp(c).sun[0], tp(c).sun[1], 22),
    auxdots: (c) => {
      const sg = Math.sign(c.p.ang) === 0 ? 0 : -Math.sign(c.p.ang);
      return c.p.tip === 1 ? hAll(Array.from({length: 9}, (_, i) => {
        const q = tp(c).pts[Math.round(((i + 1) / 10) * 40)];
        return hRing(q[0] + sg * 11, q[1], 7, 3);
      })) : hTag(280, 200, 'không còn auxin');
    },
    shoot: (c) => hPoly(tp(c).shoot, {close: false, w: 6}),
    root: (c) => hPoly(tp(c).root, {close: false, w: 6}),
    gravity: () => hArrow(500, 60, 500, 110, {w: 5}),
  },
};

// ================================================================== Phiên mã, dịch mã
const tr = (c: FCtx) => {
  const clean = String(c.s.dna).toUpperCase().replace(/[^ATGC]/g, '').slice(0, 24);
  const kind = c.s.kind as MutationKind;
  const mutated = mutate(clean, kind, Math.round(c.p.pos), c.s.base);
  const mrna = transcribe(clean);
  const mm = transcribe(mutated);
  const aa = translate(mrna);
  const aam = translate(mm);
  const start = mrna.indexOf('AUG');
  return {clean, kind, mutated, mrna, mm, aa, aam, start, n: Math.min(8, Math.ceil(clean.length / 3)), nm: Math.min(8, Math.ceil(mutated.length / 3))};
};
const cx = (cdn: number) => 90 + cdn * CODON_W;
SINH3_THEORIES.BIO_TRANSCRIPTION_TRANSLATION = {
  intro: 'Hàng trên là mạch gốc DNA, hàng giữa là mRNA vừa phiên mã, hàng dưới là chuỗi amino acid; khung đỏ là chỗ khác sau đột biến.',
  lines: [
    {title: 'Phiên mã: nguyên tắc bổ sung', tex: `${t('comp', `A \\to U,\\; T \\to A,\\; G \\to C,\\; C \\to G`)}`},
    {title: 'Bộ ba mã hóa', tex: `${t('codon', `3\\ \\text{nucleotide (codon)} \\to 1\\ \\text{amino acid}`)}`},
    {title: 'Codon mở đầu', tex: `${t('aug', `AUG \\to \\text{Met (bắt đầu dịch mã)}`)}`},
    {title: 'Đột biến điểm', tex: `${t('mut', `\\text{thay thế / thêm / mất một cặp nucleotide}`)}`},
    {title: 'Dịch khung', tex: `${t('frame', `\\text{thêm hoặc mất } 1 \\text{ cặp} \\Rightarrow \\text{đọc lệch từ vị trí đó}`)}`, when: (c) => c.s.kind === 'ins' || c.s.kind === 'del'},
  ],
  terms: {
    comp: ft('Nguyên tắc bổ sung khi phiên mã', 'Enzyme RNA polymerase đọc mạch gốc và lắp ráp mRNA với base bổ sung: A–U, T–A, G–C, C–G (RNA dùng uracil thay thymine). mRNA có trình tự như mạch bổ sung của mạch gốc.', ['tplrow', 'mrnarow'], (c) => V(tr(c).mrna.slice(0, 24))),
    codon: ft('Bộ ba mã di truyền', 'Cứ ba nucleotide liên tiếp trên mRNA (một codon) quy định một amino acid, nên chuỗi n codon cho chuỗi n amino acid. Mã di truyền có tính thoái hóa: nhiều codon cùng mã hóa một amino acid.', ['aarow'], (c) => V(tr(c).aa.map((a) => AA_NAME[a]).join(' – ') || 'chưa có AUG')),
    aug: ft('Codon mở đầu AUG', 'Ribosome bắt đầu dịch mã ở codon AUG đầu tiên (mã hóa methionine) và đọc liên tiếp từng bộ ba cho đến codon kết thúc UAA, UAG hoặc UGA.', ['startc'], (c) => V(tr(c).start >= 0 ? tr(c).start + 1 : 'không có AUG', undefined, 'vị trí trên mRNA')),
    mut: ft('Đột biến điểm', 'Thay đổi trình tự DNA ở một cặp nucleotide. Mức ảnh hưởng tùy loại: im lặng, nhầm nghĩa, vô nghĩa hay dịch khung (khung đỏ ở bản sau đột biến).', ['diff'], (c) => V(classifyMutation(tr(c).aa, tr(c).aam, tr(c).kind, tr(c).mutated === tr(c).clean))),
    frame: ft('Dịch khung', 'Thêm hoặc mất một cặp làm mọi codon phía sau bị đọc lệch một base nên hầu hết amino acid phía sau đổi; thường gây hậu quả nặng hơn thay thế một cặp.', ['diff'], (c) => V(tr(c).aam.map((a) => AA_NAME[a]).join(' – ') || '—')),
  },
  marks: {
    tplrow: (c) => hRect(88, 34, tr(c).n * CODON_W - 2, 26, {rx: 3}),
    mrnarow: (c) => hRect(88, 64, tr(c).n * CODON_W - 2, 26, {rx: 3}),
    aarow: (c) => (tr(c).aa.length ? hRect(cx(tr(c).start / 3) - 2, 124, tr(c).aa.length * CODON_W - 2, 28, {rx: 3}) : hTag(280, 138, 'chưa có AUG nên chưa dịch mã')),
    startc: (c) => (tr(c).start >= 0 ? hRect(cx(tr(c).start / 3) - 2, 62, CODON_W - 2, 30, {rx: 3}) : hTag(280, 100, 'mạch này không có AUG')),
    diff: (c) => {
      if (tr(c).kind === 'none') return hTag(280, 290, 'chọn một loại đột biến');
      const out: Shape[] = [];
      for (let k = 0; k < tr(c).nm; k++) if (tr(c).mm.slice(3 * k, 3 * k + 3) !== tr(c).mrna.slice(3 * k, 3 * k + 3)) out.push(...hRect(cx(k) - 2, 212, CODON_W - 2, 58, {rx: 3}));
      return out.length ? out : hTag(280, 290, 'bộ ba không đổi');
    },
  },
};

// ================================================================== Nhiễm sắc thể
const ch = (c: FCtx) => {
  const k = c.s.k as string;
  const copies = ({tri: [2, 2, 3], mono: [2, 2, 1], tri3: [3, 3, 3], tetra: [4, 4, 4]} as Record<string, number[]>)[k] ?? [2, 2, 2];
  return {k, copies, total: copies.reduce((a, b) => a + b, 0), struct: ['del', 'dup', 'inv', 'trans'].includes(k)};
};
const kindIs = (...ks: string[]) => (c: FCtx) => ks.includes(c.s.k);
const heights = [110, 80, 54];
SINH3_THEORIES.BIO_CHROMOSOME = {
  intro: 'Dạng cấu trúc: hàng trên là NST trước đột biến, hàng dưới là sau đột biến. Dạng số lượng: mỗi cột là một cặp NST.',
  lines: [
    {title: 'Mất đoạn', tex: `${t('del', `ABC\\!D\\!EFG \\to ABDEFG`)}`, when: kindIs('del')},
    {title: 'Lặp đoạn', tex: `${t('dup', `ABCDEFG \\to ABC\\underline{BC}DEFG`)}`, when: kindIs('dup')},
    {title: 'Đảo đoạn', tex: `${t('inv', `AB\\underline{CDE}FG \\to AB\\underline{EDC}FG`)}`, when: kindIs('inv')},
    {title: 'Chuyển đoạn tương hỗ', tex: `${t('trans', `\\text{hai NST không tương đồng trao đổi đoạn}`)}`, when: kindIs('trans')},
    {title: 'Lệch bội', tex: `${t('aneu', `2n \\pm 1`)}`, when: kindIs('tri', 'mono')},
    {title: 'Đa bội', tex: `${t('poly', `3n,\\ 4n,\\ \\dots`)}`, when: kindIs('tri3', 'tetra')},
    {title: 'Tổng số NST', tex: `${t('cnt', `N = \\sum_{\\text{cặp}} (\\text{số chiếc})`)}`, when: (c) => !ch(c).struct},
  ],
  terms: {
    del: ft('Mất đoạn', 'Một đoạn NST bị mất (gene C ở hình): mất cân bằng gene nên thường có hại, có thể gây chết; dùng để xác định vị trí gene trên NST.', ['seg'], (c) => V(STRUCT.del.after[0])),
    dup: ft('Lặp đoạn', 'Một đoạn nhân đôi (BC xuất hiện hai lần): tăng số bản sao gene, có thể làm tăng hoạt tính (ví dụ enzyme amylase ở lúa mạch) và là nguyên liệu tiến hóa.', ['seg'], (c) => V(STRUCT.dup.after[0])),
    inv: ft('Đảo đoạn', 'Một đoạn đứt ra quay ngược 180° rồi nối lại (CDE thành EDC): số gene không đổi nhưng thứ tự đổi, có thể gây cách li sinh sản.', ['seg'], (c) => V(STRUCT.inv.after[0])),
    trans: ft('Chuyển đoạn', 'Hai NST không tương đồng trao đổi đoạn cho nhau (DEF ↔ XYZ): gây thay đổi nhóm gene liên kết; chuyển đoạn lớn có thể gây bệnh (ví dụ ung thư máu).', ['seg'], () => V('ABCXYZ + UVWDEF')),
    aneu: ft('Lệch bội', 'Một vài cặp NST thừa hoặc thiếu một chiếc: thể ba 2n + 1 (ví dụ hội chứng Down: 3 NST số 21) hoặc thể một 2n − 1; thường gây rối loạn nặng.', ['extra'], (c) => V(ch(c).total, undefined, 'NST (bình thường 6)')),
    poly: ft('Đa bội', 'Cả bộ NST tăng thành 3n, 4n...: tế bào và cơ quan to hơn, phổ biến ở thực vật (dưa hấu không hạt 3n, lúa mì 6n), ít gặp ở động vật.', ['extra'], (c) => V(ch(c).total, undefined, 'NST')),
    cnt: ft('Tổng số NST', 'Cộng số chiếc của mọi cặp. Bình thường 2n = 6 (3 cặp × 2); so sánh với 6 để biết thừa hay thiếu NST.', ['count'], (c) => V(ch(c).total)),
  },
  marks: {
    seg: (c) => {
      if (c.s.k === 'del') return hAll(hRect(30 + 2 * 38, 50, 36, 28, {rx: 2}), hRect(30 + 38, 178, 76, 28, {rx: 2}));
      if (c.s.k === 'dup') return hRect(30 + 3 * 38, 178, 76, 28, {rx: 2});
      if (c.s.k === 'inv') return hRect(30 + 2 * 38, 178, 114, 28, {rx: 2});
      if (c.s.k === 'trans') return hAll(hRect(30 + 3 * 38, 178, 114, 28, {rx: 2}), hRect(330 + 3 * 38, 178, 114, 28, {rx: 2}));
      return [];
    },
    extra: (c) => {
      const k = c.s.k;
      if (k === 'tri') return hRect(80 + 2 * 160 + 2 * 24 - 2, 220 - heights[2] - 2, 16, heights[2] + 4, {rx: 2});
      if (k === 'mono') return hAll(hRect(80 + 2 * 160 - 2, 220 - heights[2] - 2, 16, heights[2] + 4, {rx: 2}), hTag(80 + 2 * 160 + 6, 190 - heights[2], 'thiếu 1 chiếc'));
      return hAll(ch(c).copies.map((n, type) => hRect(78 + type * 160, 216 - heights[type], n * 24 + 4, heights[type] + 8, {rx: 3})));
    },
    count: () => hRect(100, 12, 360, 26, {rx: 4}),
  },
};

// ================================================================== Phả hệ
const pd = (c: FCtx) => {
  const r = offspring(c.s.mode, c.s.cross);
  return {r, sons: Math.round(4 * r.son), daus: Math.round(4 * r.daughter)};
};
SINH3_THEORIES.BIO_PEDIGREE = {
  intro: 'Bố (hình vuông) và mẹ (hình tròn) ở trên; 4 con trai và 4 con gái ở dưới, tô đen là mắc bệnh theo xác suất tính được.',
  lines: [
    {title: 'Kiểu gene bố mẹ', tex: `${t('geno', `\\text{kiểu gene bố mẹ}`)}`},
    {title: 'Xác suất mắc bệnh', tex: `${t('p', `P = \\dfrac{\\text{số tổ hợp gene gây bệnh}}{\\text{tổng số tổ hợp}}`)}`},
    {title: 'Xác suất theo giới', tex: `${t('son', `P_{\\text{con trai}}`)}\\;,\\qquad ${t('dau', `P_{\\text{con gái}}`)}`},
    {title: 'Gene lặn trên NST thường', tex: `${t('ar', `aa \\to \\text{bệnh}`)}`, when: (c) => c.s.mode === 'ar'},
    {title: 'Gene trội trên NST thường', tex: `${t('ad', `AA,\\ Aa \\to \\text{bệnh}`)}`, when: (c) => c.s.mode === 'ad'},
    {title: 'Gene lặn trên NST X', tex: `${t('xr', `X^{a}Y,\\ X^{a}X^{a} \\to \\text{bệnh}`)}`, when: (c) => c.s.mode === 'xr'},
  ],
  terms: {
    geno: ft('Kiểu gene bố mẹ', 'Kiểu gene của hai người ở hàng trên quyết định các loại giao tử và do đó tỉ lệ kiểu gene ở đời con (bảng Punnett).', ['parents'], (c) => V(pd(c).r.geno)),
    p: ft('Xác suất mắc bệnh', 'Đếm số tổ hợp giao tử cho kiểu gene biểu hiện bệnh rồi chia cho tổng số tổ hợp. Mỗi đứa con là một lần "tung" độc lập nên xác suất không phụ thuộc vào anh chị em.', ['kids'], (c) => V(`${Math.round(1000 * pd(c).r.affected) / 10} %`)),
    son: ft('Xác suất con trai mắc bệnh', 'Với gene trên NST thường nam và nữ như nhau; với gene trên X, con trai chỉ có một NST X từ mẹ nên chỉ cần mẹ mang allele bệnh là có thể biểu hiện.', ['sons'], (c) => V(`${Math.round(1000 * pd(c).r.son) / 10} %`)),
    dau: ft('Xác suất con gái mắc bệnh', 'Con gái có hai NST X nên với gene lặn trên X phải nhận allele bệnh từ cả bố và mẹ mới mắc bệnh, nên xác suất thường thấp hơn con trai.', ['daus'], (c) => V(`${Math.round(1000 * pd(c).r.daughter) / 10} %`)),
    ar: ft('Di truyền lặn thường', 'Chỉ người đồng hợp lặn aa mới bệnh; người Aa mang allele bệnh nhưng bình thường (người lành mang gene). Hai bố mẹ Aa sinh con bệnh với xác suất 1/4.', ['kids']),
    ad: ft('Di truyền trội thường', 'Chỉ cần một allele A là biểu hiện bệnh, bố mẹ bình thường (aa) không thể sinh con bệnh; bố mẹ bệnh Aa × Aa sinh con bệnh với xác suất 3/4.', ['kids']),
    xr: ft('Di truyền lặn liên kết X', 'Gene nằm trên NST X, không có allele tương ứng trên Y: nam chỉ cần một allele lặn là bệnh nên bệnh gặp ở nam nhiều hơn nữ (ví dụ bệnh máu khó đông, mù màu).', ['kids']),
  },
  marks: {
    parents: () => hAll(hRect(190, 40, 44, 44, {rx: 3}), hRing(350, 62, 25)),
    sons: () => hRect(76, 156, 192, 42, {rx: 4}),
    daus: () => hRect(276, 156, 192, 42, {rx: 4}),
    kids: (c) => {
      const out: Shape[] = [];
      for (let k = 0; k < pd(c).sons; k++) out.push(...hRect(80 + k * 50, 160, 34, 34, {rx: 2}));
      for (let k = 0; k < pd(c).daus; k++) out.push(...hRing(280 + k * 50 + 17, 177, 20));
      return out.length ? out : hTag(280, 177, 'không có con mắc bệnh');
    },
  },
};

// ================================================================== Tiến hóa quần thể
const ev = (c: FCtx) => {
  const G = 100;
  const X = (g: number) => 50 + (g / G) * 470;
  const Y = (v: number) => 280 - v * 240;
  const q = 1 - c.p.p0;
  return {X, Y, exp: expectedPath(c.p.p0, c.p.s, c.p.m, G), sd: Math.sqrt((c.p.p0 * q) / (2 * c.p.N)), dSel: (c.p.s * c.p.p0 * q) / (1 + c.p.s * c.p.p0)};
};
SINH3_THEORIES.BIO_POPULATION_EVOLUTION = {
  intro: 'Năm đường màu là năm quần thể mô phỏng ngẫu nhiên; đường đen nét đứt là giá trị kì vọng khi không có phiêu bạt di truyền.',
  lines: [
    {title: 'Phiêu bạt di truyền', tex: `${t('drift', `\\sigma_p = \\sqrt{\\dfrac{p\\,q}{2N}}`)}`},
    {title: 'Chọn lọc tự nhiên', tex: `${t('sel', `p' = \\dfrac{p\\,(1 + s)}{1 + s\\,p}`)}`},
    {title: 'Di nhập gene', tex: `${t('mig', `p' = (1-m)\\,p + m\\,p_{\\text{nguồn}}`)}`},
    {title: 'Tần số allele ban đầu', tex: `${t('p0', `p_0`)}`},
    {title: 'Cố định allele', tex: `${t('fix', `p = 0\\ \\text{hoặc}\\ p = 1`)}`},
  ],
  terms: {
    drift: ft('Phiêu bạt di truyền', 'Biến đổi ngẫu nhiên của tần số allele do lấy mẫu ở quần thể hữu hạn; độ lệch chuẩn σ = √(pq/2N), với 2N là số bản sao gene của N cá thể lưỡng bội, giảm khi N lớn nên quần thể nhỏ dao động mạnh và dễ mất hẳn một allele.', ['paths'], (c) => V(ev(c).sd)),
    sel: ft('Chọn lọc tự nhiên', 'Allele A có ưu thế s > 0 thì tần số tăng dần theo công thức; s < 0 thì giảm. Đường kì vọng (nét đứt) chỉ chịu tác động của chọn lọc và di nhập, không có phiêu bạt.', ['expected'], (c) => V(ev(c).dSel, undefined, 'Δp ở thế hệ đầu')),
    mig: ft('Di nhập', 'Nhập cư từ quần thể nguồn có tần số 0,5 kéo tần số allele của quần thể về gần 0,5 và làm quần thể giống quần thể nguồn hơn.', ['expected'], (c) => V(ev(c).exp[Math.min(100, 100)])),
    p0: ft('Tần số ban đầu p₀', 'Tần số allele A ở thế hệ 0 (điểm xuất phát bên trái của mọi đường).', ['start'], (c) => V(c.p.p0)),
    fix: ft('Cố định allele', 'Khi tần số chạm 0 hoặc 1 thì allele mất hẳn hoặc cố định vĩnh viễn nếu không có đột biến hay di nhập mới. Quần thể nhỏ dễ cố định hơn.', ['edges'], () => V('p = 0 hoặc 1')),
  },
  marks: {
    paths: (c) => hAll([3, 4, 5, 6, 7].map((sd) => hPoly(driftPath(c.p.N, c.p.p0, c.p.s, c.p.m, 100, sd).map((v, g) => [ev(c).X(g), ev(c).Y(v)] as [number, number]), {close: false, w: 3}))),
    expected: (c) => hPoly(ev(c).exp.map((v, g) => [ev(c).X(g), ev(c).Y(v)] as [number, number]), {close: false, w: 5, dash: '6 4'}),
    start: (c) => hRing(ev(c).X(0), ev(c).Y(c.p.p0), 10),
    edges: (c) => hAll(hLine(50, ev(c).Y(1), 520, ev(c).Y(1), {w: 4}), hLine(50, ev(c).Y(0), 520, ev(c).Y(0), {w: 4})),
  },
};

// ================================================================== Dòng năng lượng và phóng đại sinh học
const fw = (c: FCtx) => {
  const e = (i: number) => energyAt(c.p.e0, c.p.eff, i);
  const row = (i: number) => {
    const w = Math.max(18, 380 * Math.pow(e(i) / c.p.e0, 0.28));
    return {x: 280 - w / 2, y: 250 - i * 48, w};
  };
  return {e, row};
};
SINH3_THEORIES.BIO_FOOD_WEB_ENERGY = {
  intro: 'Mỗi tầng là một bậc dinh dưỡng, bề rộng tỉ lệ với năng lượng (thang nén); bật "Hiện DDT" để xem chất độc tích lũy ngược lại.',
  lines: [
    {title: 'Năng lượng ở bậc n', tex: `${t('En', `E_n = E_0\\,\\left(\\dfrac{\\eta}{100}\\right)^{n}`)}`},
    {title: 'Hiệu suất chuyển hóa', tex: `${t('eta', `\\eta = \\dfrac{E_{n+1}}{E_n}\\times 100\\%`)}`},
    {title: 'Phần năng lượng còn lại', tex: `${t('rem', `\\dfrac{E_4}{E_0} = \\left(\\dfrac{\\eta}{100}\\right)^{4}`)}`},
    {title: 'Phóng đại sinh học', tex: `${t('ddt', `C_n = C_0\\times 10^{\\,n}`)}`},
  ],
  terms: {
    En: ft('Năng lượng bậc n', 'Chỉ khoảng 10 % năng lượng được chuyển lên bậc sau, phần còn lại mất đi dưới dạng nhiệt hô hấp, chất thải và phần không ăn được; nên năng lượng giảm theo cấp số nhân qua các bậc.', ['levels'], (c) => V(fw(c).e(4), 'kcal', 'E₄')),
    eta: ft('Hiệu suất chuyển hóa η', 'Tỉ lệ năng lượng bậc sau nhận được so với bậc trước (các mũi tên giữa tầng); thường 5–20 %, trung bình khoảng 10 %.', ['arrows'], (c) => V(c.p.eff, '%')),
    rem: ft('Năng lượng còn lại ở bậc 4', 'Do nhân η bốn lần nên chỉ còn rất nhỏ năng lượng sản xuất tới được bậc tiêu thụ cao nhất; vì thế chuỗi thức ăn hiếm khi dài quá 4–5 bậc.', ['top'], (c) => V(Math.round(10000 * Math.pow(c.p.eff / 100, 4)) / 100, '%')),
    ddt: ft('Phóng đại sinh học', 'Chất độc bền như DDT không bị phân hủy hay thải ra nên tích tụ: mỗi bậc ăn nhiều sinh vật bậc dưới nên nồng độ tăng khoảng 10 lần, bậc cao nhất bị nhiễm nặng nhất.', ['ppm'], () => V(bioAccumulation(1, 4), undefined, 'lần ở bậc 4')),
  },
  marks: {
    levels: (c) => hAll(Array.from({length: 5}, (_, i) => hRect(fw(c).row(i).x, fw(c).row(i).y, fw(c).row(i).w, 40, {rx: 3}))),
    arrows: (c) => hAll(Array.from({length: 4}, (_, i) => hArrow(280, fw(c).row(i).y, 280, fw(c).row(i + 1).y + 42, {w: 4}))),
    top: (c) => hRect(fw(c).row(4).x, fw(c).row(4).y, fw(c).row(4).w, 40, {rx: 3}),
    ppm: (c) => (c.p.ddt === 1 ? hAll(Array.from({length: 5}, (_, i) => hRect(450, fw(c).row(i).y + 8, 100, 24, {rx: 4}))) : hTag(280, 290, 'bật "Hiện DDT" để xem nồng độ')),
  },
};

// ================================================================== Tháp tuổi, đánh dấu - bắt lại
const pe = (c: FCtx) => {
  const pr = PYRAMIDS[c.s.kind];
  const N = c.p.N;
  const shown = Math.min(220, Math.round(N / 3));
  const markedShown = Math.min(shown, Math.round((c.p.M / N) * shown));
  const m = Math.round((c.p.n * c.p.M) / N);
  const widths = pr.widths;
  return {pr, N, shown, markedShown, m, tot: widths[0] + widths[1] + widths[2]};
};
const pyr = (c: FCtx) => c.s.mode === 'pyr';
SINH3_THEORIES.BIO_POPULATION_ECOLOGY = {
  intro: 'Tháp tuổi: ba tầng là nhóm trước sinh sản (đáy), đang sinh sản, sau sinh sản. Đánh dấu – bắt lại: chấm đỏ là cá thể đã đánh dấu.',
  lines: [
    {title: 'Nhóm trước sinh sản', tex: `${t('pre', `N_{\\text{trước}}`)}`, when: pyr},
    {title: 'Nhóm đang sinh sản', tex: `${t('rep', `N_{\\text{sinh sản}}`)}`, when: pyr},
    {title: 'Nhóm sau sinh sản', tex: `${t('post', `N_{\\text{sau}}`)}`, when: pyr},
    {title: 'Xu hướng quần thể', tex: `${t('trend', `N_{\\text{trước}} \\;\\gtrless\\; N_{\\text{sau}}`)}`, when: pyr},
    {title: 'Ước lượng kích thước quần thể', tex: `${t('LP', `N = \\dfrac{M\\,n}{m}`)}`, when: (c) => !pyr(c)},
    {title: 'Các đại lượng', tex: `${t('M', `M`)}\\;,\\quad ${t('n', `n`)}\\;,\\quad ${t('m', `m`)}`, when: (c) => !pyr(c)},
  ],
  terms: {
    pre: ft('Nhóm trước sinh sản', 'Cá thể còn non, chưa sinh sản, quyết định sự phát triển trong tương lai; đáy rộng nghĩa là số lượng nhiều.', ['grpPre'], (c) => V(Math.round((100 * pe(c).pr.widths[0]) / pe(c).tot), '%', 'bề rộng tương đối')),
    rep: ft('Nhóm đang sinh sản', 'Cá thể trưởng thành sinh ra thế hệ mới; số lượng nhóm này quyết định tốc độ sinh sản hiện tại.', ['grpRep'], (c) => V(Math.round((100 * pe(c).pr.widths[1]) / pe(c).tot), '%', 'bề rộng tương đối')),
    post: ft('Nhóm sau sinh sản', 'Cá thể già không còn sinh sản; nhóm đông cho thấy quần thể đang già hóa.', ['grpPost'], (c) => V(Math.round((100 * pe(c).pr.widths[2]) / pe(c).tot), '%', 'bề rộng tương đối')),
    trend: ft('Xu hướng quần thể', 'So sánh đáy với đỉnh tháp: đáy rộng hơn đỉnh thì quần thể phát triển; ba tầng gần bằng nhau thì ổn định; đáy hẹp hơn đỉnh thì suy giảm.', ['grpPre', 'grpPost'], (c) => V(pe(c).pr.label)),
    LP: ft('Công thức Lincoln–Petersen', 'Giả sử tỉ lệ cá thể đánh dấu trong lần bắt thứ hai bằng tỉ lệ của chúng trong cả quần thể: m/n = M/N nên N = M·n/m. Chính xác khi cá thể đánh dấu phân bố đều và không chết hay di cư.', ['arena', 'marked'], (c) => V(pe(c).m > 0 ? lincolnPetersen(c.p.M, c.p.n, pe(c).m) : 'chưa ước lượng được')),
    M: ft('Số đã đánh dấu M', 'Số cá thể bắt lần 1, đánh dấu rồi thả lại: các chấm đỏ.', ['marked'], (c) => V(c.p.M)),
    n: ft('Số bắt lần 2', 'Tổng số cá thể bắt ở lần thứ hai (mẫu): cỡ mẫu càng lớn thì ước lượng càng tin cậy.', ['arena'], (c) => V(c.p.n)),
    m: ft('Số bắt lại có đánh dấu', 'Số cá thể có dấu trong mẫu lần 2; kì vọng bằng n·M/N. Nếu m = 0 thì không ước lượng được kích thước quần thể.', [], (c) => V(pe(c).m)),
  },
  marks: {
    grpPost: (c) => hRect(280 - pe(c).pr.widths[2], 40, 2 * pe(c).pr.widths[2], 60, {rx: 3}),
    grpRep: (c) => hRect(280 - pe(c).pr.widths[1], 110, 2 * pe(c).pr.widths[1], 60, {rx: 3}),
    grpPre: (c) => hRect(280 - pe(c).pr.widths[0], 180, 2 * pe(c).pr.widths[0], 60, {rx: 3}),
    arena: () => hRect(30, 30, 500, 240, {rx: 6}),
    marked: (c) => {
      const rng = seeded(21);
      const out: Shape[] = [];
      for (let i = 0; i < pe(c).shown; i++) {
        const x = 45 + rng() * 470;
        const y = 45 + rng() * 210;
        if (i < pe(c).markedShown) out.push(...hRing(x, y, 8, 2.5));
      }
      return out;
    },
  },
};
void nf;
void kindIs;
