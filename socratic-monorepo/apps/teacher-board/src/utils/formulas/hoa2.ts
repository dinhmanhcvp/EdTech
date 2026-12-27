import type {Shape} from '../presets/types';
import {bunsenTop} from '../presets/sceneKit';
import {configuration, unpaired, valenceElectrons} from '../presets/hoaData';
import {solve as mixOf} from '../presets/hoaScene3';
import {FLAMES, HALOGEN_SALTS, MOLECULES, REDOX, SPECTRA, bondEN, bondKind, halogenResult, irTransmittance, testTubeResult} from '../presets/hoaScene1';
import {CELLS, FARADAY, ORGANICS, POLYMERS, anodeLitres, molElectrons, polymerMass, productMass, waterReleased} from '../presets/hoaScene2';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {hArrow, hDisc, hLine, hRect, hRing, hSpan, hTag} from './hl';

/** gộp mảng hình lồng nhau (kể cả false) */
const hAll = (...parts: unknown[]): Shape[] => (parts.flat(Infinity) as (Shape | false | null | undefined)[]).filter((x): x is Shape => !!x);

/** Công thức Hóa SCENE (12 mô hình): cấu hình electron, liên kết, oxi hóa khử, ống nghiệm, phổ, lửa, hữu cơ, xà phòng, glucose, polymer, điện phân. */
export const HOA2_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Cấu hình electron
const at = (c: FCtx) => {
  const z = Math.round(c.p.z);
  const cfg = configuration(z);
  const nmax = Math.max(...cfg.filter((s) => s.e > 0).map((s) => s.n));
  const rows = cfg.map((s, i) => ({...s, y: 270 - i * 33}));
  const boxes = rows.flatMap((s) => Array.from({length: s.orbitals}, (_, o) => ({x: 100 + o * 34, y: s.y, up: o < s.e, down: s.e > s.orbitals && o < s.e - s.orbitals})));
  const dIn = z >= 21 && nmax === 4 && cfg.find((s) => s.sub === '3d')!.e < 10;
  return {z, cfg, nmax, rows, boxes, dIn};
};
const box = (b: {x: number; y: number}) => hRect(b.x, b.y, 30, 26, {rx: 2});
HOA2_THEORIES.CHEM_ATOM_STRUCTURE = {
  intro: 'Mỗi ô là một orbital, mũi tên là electron (xanh: spin lên, đỏ: spin xuống); các phân lớp xếp từ năng lượng thấp (dưới) lên cao.',
  lines: [
    {title: 'Nguyên lí vững bền (Aufbau)', tex: `${t('auf', `1s \\to 2s \\to 2p \\to 3s \\to 3p \\to 4s \\to 3d \\to 4p`)}`},
    {title: 'Quy tắc Hund', tex: `${t('hund', `\\text{mỗi orbital một electron } \\uparrow \\text{ trước khi ghép đôi}`)}`},
    {title: 'Nguyên lí Pauli', tex: `${t('pauli', `\\text{mỗi orbital} \\le 2e \\text{ ngược spin } (\\uparrow\\downarrow)`)}`},
    {title: 'Số electron bằng số hiệu', tex: `${t('z', `\\sum e = Z`)}`},
    {title: 'Electron hóa trị', tex: `${t('val', `e_{\\text{hóa trị}}`)}`},
  ],
  terms: {
    auf: ft('Nguyên lí vững bền', 'Electron điền vào các phân lớp có mức năng lượng thấp trước, theo thứ tự 1s 2s 2p 3s 3p 4s 3d 4p. Chú ý 4s thấp hơn 3d nên được điền trước.', ['filled'], (c) => V(at(c).rows.filter((s) => s.e > 0).length, undefined, 'phân lớp đã có electron')),
    hund: ft('Quy tắc Hund', 'Trong cùng một phân lớp, electron chiếm các orbital riêng rẽ với spin song song (cùng chiều) trước, vì như vậy năng lượng thấp hơn (các electron đẩy nhau ít hơn). Các ô khoanh là electron độc thân.', ['single'], (c) => V(unpaired(at(c).z), undefined, 'electron độc thân')),
    pauli: ft('Nguyên lí Pauli', 'Một orbital chứa tối đa 2 electron và hai electron đó phải có spin ngược nhau (hai mũi tên đối chiều). Các ô khoanh là orbital đã ghép đôi.', ['pair'], (c) => V(at(c).boxes.filter((b) => b.up && b.down).length, undefined, 'orbital đã ghép đôi')),
    z: ft('Tổng electron = Z', 'Nguyên tử trung hòa có số electron bằng số proton, tức bằng số hiệu nguyên tử Z; cộng mọi mũi tên trên hình được đúng Z.', ['filled'], (c) => V(at(c).z)),
    val: ft('Electron hóa trị', 'Electron ở lớp ngoài cùng (và phân lớp d chưa bão hòa ở lớp sát ngoài cùng của kim loại chuyển tiếp); chúng quyết định tính chất hóa học và hóa trị của nguyên tố.', ['valence'], (c) => V(valenceElectrons(at(c).z))),
  },
  marks: {
    filled: (c) => hAll(at(c).rows.filter((s) => s.e > 0).map((s) => hRect(62, s.y - 3, 44 + s.orbitals * 34, 32, {rx: 3}))),
    single: (c) => (at(c).boxes.some((b) => b.up && !b.down) ? hAll(at(c).boxes.filter((b) => b.up && !b.down).map(box)) : hTag(280, 150, 'không có electron độc thân')),
    pair: (c) => (at(c).boxes.some((b) => b.up && b.down) ? hAll(at(c).boxes.filter((b) => b.up && b.down).map(box)) : hTag(280, 150, 'chưa có orbital ghép đôi')),
    valence: (c) => hAll(at(c).rows.filter((s) => s.e > 0 && (s.n === at(c).nmax || (s.sub === '3d' && at(c).dIn))).map((s) => hRect(62, s.y - 3, 44 + s.orbitals * 34, 32, {rx: 3}))),
  },
};

// ================================================================== Liên kết hóa học
const bd = (c: FCtx) => {
  const m = MOLECULES[c.s.m];
  const [lo, hi] = bondEN(m);
  return {m, lo, hi, d: Math.round((hi - lo) * 100) / 100};
};
HOA2_THEORIES.CHEM_BONDING = {
  intro: 'Chọn chất ở ô phía trên. Chấm xanh là cặp electron chưa liên kết; nét nối là cặp electron dùng chung (1, 2 hoặc 3 nét).',
  lines: [
    {title: 'Hiệu độ âm điện', tex: `${t('den', `\\Delta\\chi = \\chi_{max} - \\chi_{min}`)}`},
    {title: 'Phân loại liên kết', tex: `${t('kind', `\\Delta\\chi < 0{,}4:\\ \\text{không cực};\\quad 0{,}4 \\le \\Delta\\chi < 1{,}7:\\ \\text{có cực};\\quad \\Delta\\chi \\ge 1{,}7:\\ \\text{ion}`)}`},
    {title: 'Bậc liên kết', tex: `${t('ord', `\\text{số cặp electron dùng chung} = n \\;(1,2,3)`)}`},
    {title: 'Cặp electron chưa liên kết', tex: `${t('lone', `\\text{cặp e tự do}`)}`},
    {title: 'Năng lượng và hình dạng', tex: `${t('E', `E_{b}\\ (\\text{kJ/mol})`)}\\;,\\qquad ${t('geom', `\\text{dạng hình học}`)}`},
  ],
  terms: {
    den: ft('Hiệu độ âm điện Δχ', 'Độ âm điện đo khả năng hút electron liên kết của nguyên tử. Hiệu của hai nguyên tử càng lớn thì cặp electron càng lệch về nguyên tử âm điện hơn.', ['atoms'], (c) => V(bd(c).d)),
    kind: ft('Loại liên kết', 'Δχ nhỏ: electron dùng chung đều giữa hai nguyên tử (không cực). Δχ trung bình: cặp electron lệch, phân tử có cực. Δχ ≥ 1,7: electron chuyển hẳn sang một nguyên tử tạo ion trái dấu hút nhau.', ['bonds'], (c) => V(bondKind(bd(c).d, !!bd(c).m.ionic))),
    ord: ft('Bậc liên kết', 'Số cặp electron dùng chung giữa hai nguyên tử: liên kết đơn (1 cặp), đôi (2 cặp), ba (3 cặp). Bậc càng cao thì liên kết càng ngắn và bền.', ['bonds'], (c) => V(bd(c).m.bonds.length ? bd(c).m.bonds.map((b) => b[2]).join('; ') : 'không có (liên kết ion)')),
    lone: ft('Cặp electron chưa liên kết', 'Cặp electron hóa trị không tham gia liên kết (chấm xanh); chúng đẩy các cặp liên kết nên quyết định hình dạng phân tử, ví dụ nước gấp khúc nhờ 2 cặp tự do ở O.', ['lone'], (c) => V(bd(c).m.atoms.reduce((a, x) => a + x.lone, 0), undefined, 'cặp (tổng)')),
    E: ft('Năng lượng liên kết', 'Năng lượng cần để phá vỡ một mol liên kết thành các nguyên tử khí: càng lớn thì liên kết càng bền (N≡N 945 kJ/mol bền hơn nhiều O=O 498).', ['bonds'], (c) => V(bd(c).m.energy)),
    geom: ft('Hình dạng phân tử', 'Các cặp electron (liên kết và tự do) tránh nhau càng xa càng tốt nên phân tử có dạng thẳng, gấp khúc hay chóp tam giác tùy số cặp quanh nguyên tử trung tâm.', ['atoms'], (c) => V(bd(c).m.geom)),
  },
  marks: {
    atoms: (c) => (bd(c).m.ionic ? hAll(hDisc(190, 150, 40), hDisc(370, 150, 48)) : hAll(bd(c).m.atoms.map((a) => hRing(a.x, a.y, 28)))),
    bonds: (c) => (bd(c).m.ionic ? hSpan(232, 150, 322, 150, 'hút tĩnh điện') : hAll(bd(c).m.bonds.map(([i, j]) => hLine(bd(c).m.atoms[i].x, bd(c).m.atoms[i].y, bd(c).m.atoms[j].x, bd(c).m.atoms[j].y, {w: 6})))),
    lone: (c) => (bd(c).m.atoms.some((a) => a.lone > 0) ? hAll(bd(c).m.atoms.filter((a) => a.lone > 0).map((a) => hRing(a.x, a.y, 48))) : hTag(280, 40, 'không có cặp electron tự do')),
  },
};

// ================================================================== Oxi hóa - khử
const rx = (c: FCtx) => REDOX[c.s.r];
HOA2_THEORIES.CHEM_REDOX = {
  intro: 'Thẻ đỏ bên trái là chất khử (nhường electron), thẻ xanh bên phải là chất oxi hóa (nhận electron); mũi tên cam là dòng electron.',
  lines: [
    {title: 'Chất khử bị oxi hóa', tex: `${t('red', `\\text{Chất khử}:\\ X^{a} \\to X^{a+n} + ne`)}`},
    {title: 'Chất oxi hóa bị khử', tex: `${t('ox', `\\text{Chất oxi hóa}:\\ Y^{b} + ne \\to Y^{b-n}`)}`},
    {title: 'Bảo toàn electron', tex: `${t('cons', `\\sum e_{\\text{nhường}} = \\sum e_{\\text{nhận}}`)}`},
    {title: 'Số oxi hóa thay đổi', tex: `${t('dso', `\\Delta(\\text{số oxi hóa}) \\ne 0`)}`},
  ],
  terms: {
    red: ft('Chất khử', 'Chất nhường electron, số oxi hóa tăng lên, bản thân bị oxi hóa và làm cho chất kia bị khử.', ['redcard'], (c) => V(`${rx(c).reducer}: ${rx(c).reducerChange[0]} → ${rx(c).reducerChange[1]}`)),
    ox: ft('Chất oxi hóa', 'Chất nhận electron, số oxi hóa giảm xuống, bản thân bị khử và làm cho chất kia bị oxi hóa.', ['oxcard'], (c) => V(`${rx(c).oxidant}: ${rx(c).oxidantChange[0]} → ${rx(c).oxidantChange[1]}`)),
    cons: ft('Bảo toàn electron', 'Electron không tự sinh ra hay mất đi: tổng số electron chất khử nhường bằng tổng số electron chất oxi hóa nhận (số hạt chạm nhau theo mũi tên cam). Từ đó cân bằng phản ứng oxi hóa khử.', ['flow'], (c) => V(rx(c).electrons, undefined, 'electron trao đổi')),
    dso: ft('Số oxi hóa thay đổi', 'Dấu hiệu nhận biết phản ứng oxi hóa khử: có nguyên tố thay đổi số oxi hóa (ở hai ô bên dưới các thẻ). Đơn chất có số oxi hóa 0.', ['soR', 'soO'], (c) => V(`${rx(c).reducerChange[1]} và ${rx(c).oxidantChange[1]}`, undefined, 'sau phản ứng')),
  },
  marks: {
    redcard: () => hRect(40, 214, 160, 96, {rx: 12}),
    oxcard: () => hRect(360, 214, 160, 96, {rx: 12}),
    flow: () => hArrow(206, 262, 354, 262, {w: 5}),
    soR: () => hRect(50, 264, 140, 16, {rx: 3}),
    soO: () => hRect(370, 264, 140, 16, {rx: 3}),
  },
};

// ================================================================== Halogen: ống nghiệm ảo
const tubeBox = (cx: number) => hRect(cx - 24, 56, 48, 180, {rx: 6});
const hg = (c: FCtx) => {
  const occurs = (c.s.reagent === 'cl2' && (c.s.salt === 'Br' || c.s.salt === 'I')) || (c.s.reagent === 'br2' && c.s.salt === 'I');
  return {occurs, res: halogenResult(c.s.salt, c.s.reagent)};
};
HOA2_THEORIES.CHEM_HALOGEN_LAB = {
  intro: 'Ống bên trái đựng muối halide, ống giữa đựng thuốc thử, ống bên phải là sản phẩm sau khi bật "Trộn hai ống".',
  lines: [
    {title: 'Tính oxi hóa giảm dần', tex: `${t('ox', `F_2 > Cl_2 > Br_2 > I_2`)}`, when: (c) => c.s.reagent !== 'ag'},
    {title: 'Phản ứng đẩy halogen', tex: `${t('disp', `X_2 + 2NaY \\to 2NaX + Y_2\\quad (X \\text{ đứng trên } Y)`)}`, when: (c) => c.s.reagent !== 'ag'},
    {title: 'Kết tủa bạc halide', tex: `${t('ppt', `Ag^{+} + X^{-} \\to AgX\\downarrow`)}`, when: (c) => c.s.reagent === 'ag'},
    {title: 'Màu kết tủa', tex: `${t('col', `AgCl\\ \\text{trắng},\\ AgBr\\ \\text{vàng nhạt},\\ AgI\\ \\text{vàng}`)}`, when: (c) => c.s.reagent === 'ag'},
  ],
  terms: {
    ox: ft('Dãy tính oxi hóa halogen', 'Từ fluorine xuống iodine bán kính nguyên tử tăng nên khả năng nhận electron giảm. Halogen mạnh hơn oxi hóa được ion halide của halogen yếu hơn.', ['reag'], (c) => V(HALOGEN_SALTS.map(([k]) => k).join(' > '))),
    disp: ft('Phản ứng đẩy halogen', 'Cl₂ đẩy được Br₂ và I₂, Br₂ chỉ đẩy được I₂. Dung dịch đổi màu (cam: bromine, nâu: iodine) báo hiệu có phản ứng; không có phản ứng thì màu thuốc thử giữ nguyên.', ['reag', 'result'], (c) => V(hg(c).occurs ? 'có phản ứng' : 'không phản ứng')),
    ppt: ft('Kết tủa AgX', 'Ion bạc kết hợp với Cl⁻, Br⁻, I⁻ cho kết tủa khó tan; riêng AgF tan nên không có kết tủa. Đây là cách nhận biết ion halide (trừ F⁻).', ['salt', 'result'], (c) => V(c.s.salt === 'F' ? 'không kết tủa' : 'có kết tủa')),
    col: ft('Màu kết tủa', 'AgCl trắng, AgBr vàng nhạt, AgI vàng: màu đậm dần khi xuống nhóm, giúp phân biệt ba halide bằng mắt thường.', ['result'], (c) => V(({F: 'không có', Cl: 'trắng', Br: 'vàng nhạt', I: 'vàng'} as Record<string, string>)[c.s.salt])),
  },
  marks: {
    salt: () => tubeBox(110),
    reag: () => tubeBox(210),
    result: () => tubeBox(400),
  },
};

// ================================================================== Ống nghiệm ảo nhận biết ion
const tt = (c: FCtx) => testTubeResult(c.s.sol, c.s.reagent, c.p.excess === 1);
const ttv = (c: FCtx) => (tt(c).precip ? 'có kết tủa' : tt(c).gas ? 'có khí thoát ra' : 'không hiện tượng');
HOA2_THEORIES.CHEM_VIRTUAL_TESTTUBE = {
  intro: 'Ống bên trái là dung dịch cần thử, ống giữa là thuốc thử, ống bên phải sau khi nhỏ thuốc thử (bật công tắc).',
  lines: [
    {title: 'Kết tủa hydroxide', tex: `${t('oh', `M^{n+} + nOH^{-} \\to M(OH)_n\\downarrow`)}`, when: (c) => c.s.reagent === 'naoh'},
    {title: 'Tính lưỡng tính', tex: `${t('amph', `Al(OH)_3 + OH^{-} \\to [Al(OH)_4]^{-}\\ (\\text{tan})`)}`, when: (c) => c.s.reagent === 'naoh'},
    {title: 'Ion ammonium', tex: `${t('nh3', `NH_4^{+} + OH^{-} \\to NH_3\\uparrow + H_2O`)}`, when: (c) => c.s.reagent === 'naoh'},
    {title: 'Ion sulfate, carbonate với barium', tex: `${t('ba', `Ba^{2+} + SO_4^{2-} \\to BaSO_4\\downarrow`)}`, when: (c) => c.s.reagent === 'bacl2'},
    {title: 'Ion chloride với bạc', tex: `${t('ag', `Ag^{+} + Cl^{-} \\to AgCl\\downarrow`)}`, when: (c) => c.s.reagent === 'agno3'},
    {title: 'Ion carbonate với acid', tex: `${t('gas', `CO_3^{2-} + 2H^{+} \\to CO_2\\uparrow + H_2O`)}`, when: (c) => c.s.reagent === 'hcl'},
  ],
  terms: {
    oh: ft('Tạo kết tủa hydroxide', 'Nhiều ion kim loại tạo hydroxide ít tan với màu đặc trưng: Cu(OH)₂ xanh lam, Fe(OH)₃ nâu đỏ, Fe(OH)₂ trắng xanh, Mg(OH)₂ trắng. Màu giúp nhận biết ion.', ['sample', 'result'], (c) => V(ttv(c))),
    amph: ft('Hydroxide lưỡng tính', 'Al(OH)₃ và Zn(OH)₂ tan trong NaOH dư vì tạo ion phức tan [Al(OH)₄]⁻, [Zn(OH)₄]²⁻; Mg(OH)₂ hay Cu(OH)₂ thì không tan. Bật "Cho dư thuốc thử" để thấy kết tủa tan.', ['result'], (c) => V(c.p.excess === 1 ? 'đã cho dư thuốc thử' : 'chưa cho dư')),
    nh3: ft('Nhận biết NH₄⁺', 'Kiềm đun nhẹ giải phóng khí NH₃ mùi khai, làm xanh quỳ tím ẩm: phản ứng đặc trưng của muối ammonium.', ['result'], (c) => V(tt(c).gas ? 'có khí NH₃' : 'không có khí')),
    ba: ft('Thuốc thử Ba²⁺', 'Ion barium tạo kết tủa trắng với sulfate (BaSO₄, không tan trong acid) và carbonate (BaCO₃, tan trong acid mạnh, sủi khí CO₂), nên phân biệt được hai ion này.', ['sample', 'result'], (c) => V(ttv(c))),
    ag: ft('Thuốc thử Ag⁺', 'Ag⁺ cho kết tủa trắng AgCl với ion chloride (hóa đen ngoài sáng, tan trong NH₃); với carbonate cho Ag₂CO₃ tan trong acid.', ['sample', 'result'], (c) => V(ttv(c))),
    gas: ft('Khí CO₂ thoát ra', 'Acid mạnh đẩy gốc carbonate thành H₂CO₃ không bền, phân hủy thành CO₂ và H₂O nên sủi bọt; khí làm đục nước vôi trong.', ['result'], (c) => V(tt(c).gas ? 'có khí CO₂' : 'không có khí')),
  },
  marks: {
    sample: () => tubeBox(120),
    result: () => tubeBox(410),
  },
};
void tubeBox;

// ================================================================== Phổ IR và MS
const sp = (c: FCtx) => {
  const S = SPECTRA[c.s.c];
  return {S, X: (x: number) => 50 + ((4000 - x) / 3500) * 470, Y: (tr: number) => 250 - (tr / 100) * 210, Xm: (mz: number) => 50 + (mz / (S.M + 6)) * 470};
};
const irPeaks = (c: FCtx, prefix: string) => sp(c).S.ir.filter((p) => p[3].startsWith(prefix));
const irMark = (prefix: string, none: string) => (c: FCtx): Shape[] => {
  const P = irPeaks(c, prefix);
  return P.length ? hAll(P.map(([x0]) => hAll(hLine(sp(c).X(x0), sp(c).Y(irTransmittance(sp(c).S, x0)), sp(c).X(x0), 250, {w: 4}), hRing(sp(c).X(x0), sp(c).Y(irTransmittance(sp(c).S, x0)), 9)))) : hTag(280, 60, none);
};
const irVal = (prefix: string) => (c: FCtx) => V(irPeaks(c, prefix).length ? `${irPeaks(c, prefix)[0][0]} cm⁻¹` : 'không có peak');
HOA2_THEORIES.CHEM_SPECTRA = {
  intro: 'Phổ IR: peak hướng xuống là hấp thụ ánh sáng hồng ngoại của một nhóm nguyên tử. Phổ MS: mỗi vạch là một mảnh ion theo m/z.',
  lines: [
    {title: 'Số sóng', tex: `${t('wn', `\\tilde\\nu = \\dfrac{1}{\\lambda}\\ (\\text{cm}^{-1})`)}`, when: (c) => c.s.mode === 'ir'},
    {title: 'Nhóm O–H (rượu, acid)', tex: `${t('oh', `O{-}H:\\ 3200\\text{–}3600\\ \\text{cm}^{-1}`)}`, when: (c) => c.s.mode === 'ir'},
    {title: 'Nhóm C=O (carbonyl)', tex: `${t('co', `C{=}O:\\ 1650\\text{–}1750\\ \\text{cm}^{-1}`)}`, when: (c) => c.s.mode === 'ir'},
    {title: 'Nhóm C–H', tex: `${t('ch', `C{-}H:\\ 2850\\text{–}3000\\ \\text{cm}^{-1}`)}`, when: (c) => c.s.mode === 'ir'},
    {title: 'Ion phân tử', tex: `${t('Mp', `M = m/z\\,\\text{ của }[M]^{+}`)}`, when: (c) => c.s.mode === 'ms'},
    {title: 'Peak cơ sở', tex: `${t('base', `\\text{peak cao nhất} = 100\\%`)}`, when: (c) => c.s.mode === 'ms'},
    {title: 'Mảnh bị mất', tex: `${t('loss', `\\Delta m = M - m/z`)}`, when: (c) => c.s.mode === 'ms'},
  ],
  terms: {
    wn: ft('Số sóng', 'Nghịch đảo bước sóng, đơn vị cm⁻¹; số sóng càng lớn thì năng lượng photon càng cao. Trục được vẽ từ 4000 sang 500 cm⁻¹ theo quy ước của phổ IR.', ['axis'], () => V('4000 → 500 cm⁻¹')),
    oh: ft('Peak O–H', 'Liên kết O–H dao động ở số sóng cao, peak rộng và sâu do liên kết hydrogen (rộng nhất ở acid carboxylic). Nhận biết rượu và acid.', ['pOH'], irVal('O–H')),
    co: ft('Peak C=O', 'Peak nhọn, rất mạnh ở khoảng 1700 cm⁻¹: dấu hiệu rõ nhất của carbonyl (ketone, aldehyde, acid, ester).', ['pCO'], irVal('C=O')),
    ch: ft('Peak C–H', 'Hầu như hợp chất hữu cơ nào cũng có peak ở khoảng 2900 cm⁻¹ do dao động hóa trị C–H; một mình nó không xác định nhóm chức.', ['pCH'], irVal('C–H')),
    Mp: ft('Peak ion phân tử', 'Ion [M]⁺ là phân tử mất một electron, m/z bằng phân tử khối M: peak có m/z lớn nhất (vạch đỏ) cho biết khối lượng của chất.', ['molpeak'], (c) => V(sp(c).S.M)),
    base: ft('Peak cơ sở', 'Mảnh bền nhất nên nhiều nhất, được quy ước cao 100 %; các peak khác tính theo tỉ lệ so với nó.', ['basepeak'], (c) => V(sp(c).S.ms.reduce((a, b) => (b[1] > a[1] ? b : a))[0], undefined, 'm/z')),
    loss: ft('Mảnh bị mất', 'Hiệu M − m/z cho khối lượng mảnh trung hòa bị tách ra: ví dụ 15 là CH₃, 18 là H₂O, 29 là C₂H₅. Từ đó dự đoán cấu tạo.', ['molpeak', 'basepeak'], (c) => V(sp(c).S.M - sp(c).S.ms.reduce((a, b) => (b[1] > a[1] ? b : a))[0])),
  },
  marks: {
    axis: () => hRect(50, 256, 470, 22, {rx: 3}),
    pOH: irMark('O–H', 'chất này không có nhóm O–H'),
    pCO: irMark('C=O', 'chất này không có nhóm C=O'),
    pCH: irMark('C–H', 'chất này không có peak C–H'),
    molpeak: (c) => hAll(hLine(sp(c).Xm(sp(c).S.M), 250, sp(c).Xm(sp(c).S.M), 250 - (sp(c).S.ms.find((x) => x[0] === sp(c).S.M)?.[1] ?? 20) * 2, {w: 8})),
    basepeak: (c) => {
      const b = sp(c).S.ms.reduce((a, x) => (x[1] > a[1] ? x : a));
      return hLine(sp(c).Xm(b[0]), 250, sp(c).Xm(b[0]), 250 - b[1] * 2, {w: 8});
    },
  },
};

// ================================================================== Màu ngọn lửa
const mouth = bunsenTop(304);
const fl = (c: FCtx) => {
  const F = FLAMES[c.s.ion];
  const nm = parseInt(F.wave.replace(/[^\d]*/, ''), 10);
  return {F, nm, E: 1239.84 / nm};
};
HOA2_THEORIES.CHEM_ALKALI_EARTH = {
  intro: 'Muối được đưa vào mép ngọn lửa đèn Bunsen trên dây nichrome; màu ngọn lửa là dấu hiệu nhận biết kim loại.',
  lines: [
    {title: 'Electron kích thích rồi hồi về', tex: `${t('trans', `E_{cao} \\to E_{thấp} + h\\nu`)}`},
    {title: 'Năng lượng photon', tex: `${t('E', `E = h\\nu = \\dfrac{hc}{\\lambda}`)}`},
    {title: 'Bước sóng quyết định màu', tex: `${t('lam', `\\lambda \\;\\to\\; \\text{màu ngọn lửa}`)}`},
  ],
  terms: {
    trans: ft('Chuyển mức năng lượng', 'Nhiệt của ngọn lửa kích thích electron lên mức cao; khi trở về mức thấp electron phát ra photon có năng lượng bằng đúng hiệu hai mức. Mỗi nguyên tố có các mức riêng nên màu đặc trưng.', ['bead', 'flame'], () => V('hiệu hai mức năng lượng')),
    E: ft('Năng lượng photon E = hc/λ', 'Photon bước sóng ngắn có năng lượng lớn (tím, lam), bước sóng dài năng lượng nhỏ (đỏ). Giá trị là tính gần đúng từ bước sóng ở bên cạnh (hc ≈ 1240 eV·nm).', ['flame'], (c) => V(Math.round(fl(c).E * 100) / 100, 'eV')),
    lam: ft('Bước sóng λ', 'Bước sóng ánh sáng phát ra mạnh nhất quyết định màu mắt nhìn thấy: Na ≈ 589 nm vàng, K ≈ 766 nm tím đỏ, Ba ≈ 524 nm lục.', ['flame'], (c) => V(fl(c).F.wave, undefined, fl(c).F.name)),
  },
  marks: {
    bead: () => hRing(296, mouth - 48, 13),
    flame: () => hRect(236, mouth - 150, 88, 150, {rx: 14}),
  },
};

// ================================================================== Hữu cơ: cấu tạo
const SUBS: Record<string, string> = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'};
const og = (c: FCtx) => {
  const m = ORGANICS[c.s.m];
  const f = m.formula.replace(/[₀-₉]/g, (d) => SUBS[d]);
  const num = (el: string) => {
    const r = new RegExp(`${el}(\\d*)`).exec(f);
    return r ? (r[1] ? parseInt(r[1], 10) : 1) : 0;
  };
  const C = num('C');
  const H = num('H');
  return {m, k: (2 * C + 2 - H) / 2, C, H};
};
HOA2_THEORIES.CHEM_ORGANIC_STRUCTURE = {
  intro: 'Công thức khung: mỗi đỉnh là một nguyên tử C (kèm H cho đủ hóa trị 4), chỉ ghi kí hiệu dị tố như O. Vùng cam là nhóm chức.',
  lines: [
    {title: 'Công thức phân tử', tex: `${t('f', `C_xH_yO_z`)}`},
    {title: 'Nhóm chức', tex: `${t('grp', `\\text{nhóm chức quyết định tính chất đặc trưng}`)}`},
    {title: 'Độ bất bão hòa', tex: `${t('k', `k = \\dfrac{2C + 2 - H}{2}`)}`},
    {title: 'Đồng phân', tex: `${t('iso', `\\text{cùng công thức phân tử, khác cấu tạo}`)}`},
  ],
  terms: {
    f: ft('Công thức phân tử', 'Cho biết số nguyên tử mỗi nguyên tố trong một phân tử nhưng chưa cho biết chúng nối với nhau thế nào; một công thức phân tử có thể ứng với nhiều chất (đồng phân).', ['skeleton'], (c) => V(og(c).m.formula)),
    grp: ft('Nhóm chức', 'Nguyên tử hay nhóm nguyên tử gây ra tính chất hóa học đặc trưng của cả họ chất: –OH (rượu), –CHO (aldehyde), –COOH (acid), –COO– (ester), C=C (alkene).', ['group'], (c) => V(og(c).m.group)),
    k: ft('Độ bất bão hòa k', 'k bằng tổng số liên kết π và số vòng trong phân tử (dị tố O không ảnh hưởng). k = 0: mạch hở no; k = 1: một nối đôi hoặc một vòng; benzene k = 4 (3 nối đôi và 1 vòng).', ['multi'], (c) => V(og(c).k)),
    iso: ft('Đồng phân', 'Các chất có cùng công thức phân tử nhưng khác công thức cấu tạo (mạch carbon, vị trí nhóm chức hoặc loại nhóm chức) thì tính chất khác nhau.', ['skeleton'], (c) => V(og(c).m.iso ?? 'xem các chất cùng công thức phân tử')),
  },
  marks: {
    skeleton: (c) => hAll(og(c).m.atoms.map(([x, y]) => hRing(x, y, 9))),
    group: (c) => (og(c).m.hl.length ? hAll(og(c).m.hl.map((i) => hRing(og(c).m.atoms[i][0], og(c).m.atoms[i][1], 26))) : hTag(280, 40, 'không có nhóm chức đặc trưng')),
    multi: (c) => {
      const mb = og(c).m.bonds.filter((b) => b[2] >= 2);
      return mb.length ? hAll(mb.map(([i, j]) => hLine(og(c).m.atoms[i][0], og(c).m.atoms[i][1], og(c).m.atoms[j][0], og(c).m.atoms[j][1], {w: 6}))) : hTag(280, 40, 'chỉ có liên kết đơn');
    },
  },
};

// ================================================================== Chất béo, xà phòng, micelle
const sb = (c: FCtx) => {
  const eff = c.p.hard === 1 ? c.p.c * 0.45 : c.p.c;
  const n = Math.round(24 * Math.min(1, eff / 100));
  return {eff, n};
};
const ang = (i: number, n: number) => (2 * Math.PI * i) / Math.max(n, 1);
HOA2_THEORIES.CHEM_LIPID_SOAP = {
  intro: 'Giọt dầu mỡ (nâu) ở giữa; các phân tử xà phòng quay đuôi kị nước vào dầu và đầu ưa nước ra nước, tạo thành micelle.',
  lines: [
    {title: 'Xà phòng hóa chất béo', tex: `${t('sap', `(RCOO)_3C_3H_5 + 3NaOH \\to 3\\,RCOONa + C_3H_5(OH)_3`)}`},
    {title: 'Cấu tạo phân tử xà phòng', tex: `${t('tail', `R{-}`)}\\;\\text{(đuôi kị nước)}\\quad ${t('head', `{-}COO^{-}Na^{+}`)}\\;\\text{(đầu ưa nước)}`},
    {title: 'Ngưỡng tạo micelle', tex: `${t('cmc', `c \\ge c_{\\text{mic}}`)}`},
    {title: 'Nước cứng', tex: `${t('hard', `2RCOO^{-} + Ca^{2+} \\to (RCOO)_2Ca\\downarrow`)}`, when: (c) => c.p.hard === 1},
  ],
  terms: {
    sap: ft('Xà phòng hóa', 'Thủy phân chất béo (triglyceride) bằng kiềm tạo glycerol và muối sodium của acid béo, chính là xà phòng. Phản ứng một chiều vì muối tạo thành tách khỏi cân bằng.', ['oil'], () => V('3 mol NaOH cho 1 mol chất béo')),
    tail: ft('Đuôi hydrocarbon kị nước', 'Gốc R dài, không phân cực, hòa tan trong dầu mỡ nên cắm vào giọt dầu (các nét đen hướng vào tâm).', ['tails'], (c) => V(sb(c).n, undefined, 'phân tử bám quanh giọt dầu')),
    head: ft('Đầu –COO⁻Na⁺ ưa nước', 'Nhóm ion phân cực, hút các phân tử nước nên quay ra ngoài; lớp đầu mang điện cùng dấu đẩy nhau giữ cho giọt dầu phân tán trong nước (chấm xanh ngoài cùng).', ['heads'], (c) => V(sb(c).n, undefined, 'phân tử bám quanh giọt dầu')),
    cmc: ft('Nồng độ micelle tới hạn', 'Từ nồng độ này các phân tử xà phòng tự tập hợp thành micelle bao kín giọt dầu và kéo nó ra khỏi vải; dưới ngưỡng thì chỉ có phân tử rời rạc.', ['shell'], (c) => V(Math.round(sb(c).eff), '%', 'nồng độ hiệu dụng (100 % = ngưỡng)')),
    hard: ft('Nước cứng', 'Ca²⁺, Mg²⁺ làm xà phòng kết tủa thành muối không tan (cặn bẩn), nên một phần xà phòng bị mất; ở mô hình nồng độ hiệu dụng chỉ còn 45 %.', ['calcium'], (c) => V(Math.round(sb(c).eff), '%', 'nồng độ hiệu dụng')),
  },
  marks: {
    oil: () => hDisc(280, 160, 44),
    tails: (c) => (sb(c).n > 0 ? hAll(Array.from({length: sb(c).n}, (_, i) => hLine(280 + 30 * Math.cos(ang(i, sb(c).n)), 160 + 30 * Math.sin(ang(i, sb(c).n)), 280 + 82 * Math.cos(ang(i, sb(c).n)), 160 + 82 * Math.sin(ang(i, sb(c).n)), {w: 3}))) : hTag(280, 160, 'chưa có micelle: tăng nồng độ')),
    heads: (c) => (sb(c).n > 0 ? hAll(Array.from({length: sb(c).n}, (_, i) => hRing(280 + 88 * Math.cos(ang(i, sb(c).n)), 160 + 88 * Math.sin(ang(i, sb(c).n)), 8, 3))) : hTag(280, 160, 'chưa có micelle: tăng nồng độ')),
    shell: (c) => (sb(c).n > 0 ? hRing(280, 160, 94) : hTag(280, 160, 'chưa đủ ngưỡng: tăng nồng độ')),
    calcium: (c) => (c.p.hard === 1 ? hAll(Array.from({length: 6}, (_, i) => hRing(70 + i * 80, 285 - (i % 2) * 14, 13))) : hTag(280, 290, 'nước mềm: không có Ca²⁺')),
  },
};

// ================================================================== Glucose
const rowY = (i: number) => 50 + i * 42;
const cs = (c: FCtx) => ({open: c.s.form === 'open', alpha: c.s.form === 'alpha'});
HOA2_THEORIES.CHEM_CARBOHYDRATE = {
  intro: 'Chọn dạng ở ô phía trên: mạch hở (có nhóm –CHO) hoặc hai dạng vòng α, β chỉ khác vị trí nhóm –OH ở C1.',
  lines: [
    {title: 'Công thức phân tử', tex: `${t('f', `C_6H_{12}O_6`)}\\;,\\quad M = 180`},
    {title: 'Nhóm aldehyde', tex: `${t('cho', `{-}CH{=}O\\ (C1)`)}`},
    {title: 'Năm nhóm hydroxyl', tex: `${t('oh', `5\\,{-}OH\\ (C2\\text{–}C6)`)}`},
    {title: 'Đóng vòng', tex: `${t('cyc', `\\text{C1} + \\text{–OH ở C5} \\to \\text{vòng 6 cạnh (pyranose)}`)}`},
    {title: 'Cân bằng giữa các dạng', tex: `${t('eq', `\\alpha \\rightleftharpoons \\text{mạch hở} \\rightleftharpoons \\beta`)}`},
    {title: 'Đồng phân anome', tex: `${t('an', `\\text{OH ở C1: } \\alpha\\ (\\text{xuống}),\\ \\beta\\ (\\text{lên})`)}`},
  ],
  terms: {
    f: ft('Công thức phân tử', 'Glucose C₆H₁₂O₆ có phân tử khối 180; nhóm chức gồm 1 nhóm aldehyde và 5 nhóm hydroxyl, nên là monosaccharide loại aldohexose.', [], () => V('C₆H₁₂O₆ · 180')),
    cho: ft('Nhóm –CH=O', 'Ở dạng mạch hở C1 là nhóm aldehyde, cho phản ứng tráng bạc và làm mất màu nước bromine. Ở dạng vòng nhóm này đã mất, C1 trở thành nhóm hemiacetal.', ['cho'], (c) => V(cs(c).open ? 'còn nhóm –CHO' : 'đã đóng vòng (hemiacetal)')),
    oh: ft('Năm nhóm –OH', 'Các nhóm –OH liền kề hòa tan Cu(OH)₂ tạo dung dịch xanh lam; một trong số chúng (ở C5) tham gia đóng vòng.', ['ohs'], () => V(5, undefined, 'nhóm –OH')),
    cyc: ft('Đóng vòng', 'Nhóm –OH ở C5 cộng vào nhóm C=O ở C1 tạo vòng sáu cạnh gồm 5 C và 1 O (nguyên tử O đỉnh trên bên phải), gọi là dạng pyranose.', ['ringO'], (c) => V(cs(c).open ? 'mạch hở: chưa vòng' : 'vòng 6 cạnh')),
    eq: ft('Cân bằng α ⇌ hở ⇌ β', 'Trong dung dịch ba dạng chuyển hóa qua lại: khoảng 36 % α, 64 % β, mạch hở dưới 0,01 %. Dù rất ít, dạng mạch hở vẫn cho phản ứng tráng bạc vì cân bằng bị kéo sang phải.', [], () => V('α 36 % · β 64 %')),
    an: ft('Dạng anome α và β', 'Hai dạng vòng chỉ khác cách sắp xếp nhóm –OH ở C1: α hướng xuống (đối diện CH₂OH), β hướng lên (cùng phía CH₂OH). Tinh bột tạo từ α-glucose, cellulose từ β-glucose.', ['c1'], (c) => V(cs(c).open ? 'chỉ có ở dạng vòng' : cs(c).alpha ? 'α (OH xuống)' : 'β (OH lên)')),
  },
  marks: {
    cho: (c) => (cs(c).open ? hRect(222, rowY(0) - 20, 116, 28, {rx: 4}) : hRing(360, 130, 18)),
    ohs: (c) => (cs(c).open ? hAll([1, 2, 3, 4, 5].map((i) => hRect(222, rowY(i) - 20, 116, 28, {rx: 4}))) : hAll(hRing(360, 130 + (cs(c).alpha ? 46 : -46), 17), hRing(320, 236, 17), hRing(240, 24, 17), hRing(200, 176, 17))),
    ringO: (c) => (cs(c).open ? hTag(280, 40, 'mạch hở: chưa có vòng') : hAll(hRing(320, 70, 16), hRing(360, 130, 14))),
    c1: (c) => (cs(c).open ? hTag(280, 40, 'dạng mạch hở không có anome') : hRing(360, 130 + (cs(c).alpha ? 46 : -46), 20)),
  },
};

// ================================================================== Polymer
const pl = (c: FCtx) => {
  const P = POLYMERS[c.s.p];
  const n = Math.round(c.p.n);
  const w = 460 / Math.max(n, 3);
  return {P, n, w, x: (i: number) => 50 + i * w};
};
HOA2_THEORIES.CHEM_POLYMER = {
  intro: 'Mỗi ô xanh/vàng là một mắt xích của mạch polymer; kéo thanh n để tăng độ dài mạch.',
  lines: [
    {title: 'Tạo polymer', tex: `${t('rx', `n\\,M \\to (\\,{-}M{-}\\,)_n\\ [+\\ (2n-1)\\,H_2O]`)}`},
    {title: 'Độ trùng hợp', tex: `${t('n', `n`)}`},
    {title: 'Phân tử khối polymer', tex: `${t('M', `M_{\\text{polymer}} = n \\times M_{\\text{mắt xích}}`)}`},
    {title: 'Nước giải phóng (trùng ngưng nylon-6,6)', tex: `${t('water', `n_{H_2O} = 2n - 1`)}`, when: (c) => c.s.p === 'nylon'},
  ],
  terms: {
    rx: ft('Loại phản ứng', 'Trùng hợp: các monomer có liên kết bội cộng vào nhau, không có sản phẩm phụ (PE, PVC). Trùng ngưng: monomer có ≥ 2 nhóm chức, mỗi lần nối giải phóng một phân tử nhỏ như H₂O (nylon-6,6).', ['units'], (c) => V(pl(c).P.type)),
    n: ft('Số mắt xích n', 'Số đơn vị lặp lại trong một mạch (ô trên hình, dấu ]ₙ ở cuối); polymer thật có n từ hàng trăm đến hàng chục nghìn.', ['bracket'], (c) => V(pl(c).n)),
    M: ft('Phân tử khối polymer', 'Bằng số mắt xích nhân khối lượng một mắt xích; polymer là hỗn hợp các mạch dài ngắn khác nhau nên phân tử khối là giá trị trung bình.', ['first', 'units'], (c) => V(polymerMass(pl(c).P, pl(c).n), undefined, `mắt xích ${nf(pl(c).P.mUnit)}`)),
    water: ft('Số phân tử nước', 'Mỗi mắt xích nylon-6,6 gồm hai liên kết amide, nối n mắt xích tách ra 2n − 1 phân tử H₂O (các chấm xanh bên dưới).', ['water'], (c) => V(waterReleased(pl(c).P, pl(c).n))),
  },
  marks: {
    units: (c) => hAll(Array.from({length: pl(c).n}, (_, i) => hRect(pl(c).x(i), 80, pl(c).w - 8, 60, {rx: 4}))),
    first: (c) => hRect(pl(c).x(0), 80, pl(c).w - 8, 60, {rx: 4}),
    bracket: (c) => hRect(44 + pl(c).n * pl(c).w, 70, 36, 74, {rx: 4}),
    water: (c) => (pl(c).P.condense ? hAll(Array.from({length: pl(c).n}, (_, i) => hRing(pl(c).x(i) + (pl(c).w - 8) / 2, 168, 10))) : hTag(280, 170, 'trùng hợp: không có nước')),
  },
};

// ================================================================== Điện phân
const el = (c: FCtx) => {
  const cell = CELLS[c.s.cell];
  return {cell, melt: c.s.cell === 'al2o3', n: molElectrons(c.p.I, c.p.tm), m: productMass(cell, c.p.I, c.p.tm), v: anodeLitres(cell, c.p.I, c.p.tm)};
};
HOA2_THEORIES.CHEM_ELECTROLYSIS = {
  intro: 'Dòng điện từ nguồn một chiều: cathode (−) nối cực âm, nhận electron (khử); anode (+) nhận electron từ ion (oxi hóa).',
  lines: [
    {title: 'Điện lượng', tex: `${t('Q', `Q = I\\,t`)}`},
    {title: 'Số mol electron', tex: `${t('ne', `n_e = \\dfrac{I\\,t}{F}`)}`},
    {title: 'Hằng số Faraday', tex: `${t('F', `F = 96\\,485\\ \\text{C/mol}`)}`},
    {title: 'Khối lượng chất ở cathode', tex: `${t('m', `m = \\dfrac{A\\,I\\,t}{n\\,F}`)}`},
    {title: 'Thể tích khí ở anode', tex: `${t('V', `V = n_{\\text{khí}} \\times 24{,}79\\ \\text{L}`)}`},
    {title: 'Nửa phản ứng', tex: `${t('cath', `\\text{Cathode (−): khử}`)}\\;,\\qquad ${t('an', `\\text{Anode (+): oxi hóa}`)}`},
  ],
  terms: {
    Q: ft('Điện lượng Q = It', 'Lượng điện tích đã chạy qua bình: cường độ nhân thời gian (đổi ra giây). Điện lượng tỉ lệ thuận với lượng chất sinh ra.', ['source'], (c) => V(c.p.I * c.p.tm * 60, 'C')),
    ne: ft('Số mol electron', 'Mỗi mol electron mang điện tích F, nên n = Q/F. Từ n suy ra số mol chất ở mỗi điện cực theo tỉ lệ nửa phản ứng.', ['source'], (c) => V(el(c).n, 'mol')),
    F: ft('Hằng số Faraday', 'Điện tích của một mol electron: 96 485 C/mol (≈ 1,602·10⁻¹⁹ C × 6,022·10²³).', ['source'], () => V(FARADAY, 'C/mol')),
    m: ft('Khối lượng chất ở cathode', 'm = A·I·t/(n·F) với A là khối lượng mol, n là số electron cho một nguyên tử: kim loại bám lên cathode hay khí H₂ bay ra; mô hình lấy lượng sinh ra ở dung dịch.', ['cathode', 'prodC'], (c) => V(el(c).m, 'g', el(c).cell.cName)),
    V: ft('Thể tích khí ở anode', 'Số mol khí ở anode bằng n_e nhân hệ số (Cl₂: 1/2, O₂: 1/4); nhân 24,79 L/mol ở điều kiện chuẩn (25 °C, 1 bar).', ['anode', 'prodA'], (c) => V(el(c).v, 'L', el(c).cell.aName)),
    cath: ft('Nửa phản ứng ở cathode', 'Cực âm hút cation: nhận electron và bị khử. Ví dụ Cu²⁺ + 2e → Cu; với dung dịch muối của kim loại mạnh, nước bị khử thành H₂.', ['cathode'], (c) => V(el(c).cell.cathode)),
    an: ft('Nửa phản ứng ở anode', 'Cực dương hút anion: nhường electron và bị oxi hóa (Cl⁻ thành Cl₂, nước thành O₂). Electron chạy qua dây dẫn về cathode.', ['anode'], (c) => V(el(c).cell.anode)),
  },
  marks: {
    source: () => hRect(230, 6, 100, 44, {rx: 6}),
    cathode: (c) => (el(c).melt ? hRect(150, 236, 260, 32, {rx: 3}) : hRect(199, 56, 14, 190, {rx: 2})),
    anode: (c) => (el(c).melt ? hRect(338, 56, 36, 120, {rx: 2}) : hRect(349, 56, 14, 190, {rx: 2})),
    prodC: (c) => (el(c).melt ? hRing(280, 252, 22) : hRing(206, 242, 24)),
    prodA: (c) => (el(c).melt ? hRing(356, 170, 24) : hRing(356, 242, 24)),
  },
};

// ================================================================== Pha dung dịch và nồng độ
const mix = (c: FCtx) => mixOf(c.p, c.s as Record<string, string>);
const val = (x: number | null, unit: string) => (x === null ? null : V(x, unit));
HOA2_THEORIES.CHEM_SOLUTION_MIX = {
  intro: 'Theo dõi chất tan: lượng của nó quyết định mọi nồng độ. Thêm nước thì lượng ấy giữ nguyên.',
  lines: [
    {title: 'Nồng độ phần trăm', tex: `${t('cp', 'C\\%')} = \\dfrac{${t('mct', 'm_{ct}')}}{${t('mdd', 'm_{dd}')}}\\cdot 100\\%`},
    {title: 'Nồng độ mol', tex: `${t('cm', 'C_M')} = \\dfrac{${t('n', 'n')}}{${t('V', 'V_{dd}')}}\\;,\\qquad n = \\dfrac{m_{ct}}{M}`},
    {title: 'Khối lượng riêng nối hai cách tính', tex: `m_{dd} = ${t('D', 'D')}\\cdot V_{dd}`},
    {title: 'Pha loãng', tex: `${t('dil', 'C_1V_1 = C_2V_2')}`, when: (c) => c.s.mode.startsWith('loang')},
    {title: 'Trộn hai dung dịch cùng chất tan', tex: `n = ${t('two', 'n_1 + n_2')}\\;,\\qquad m_{ct} = m_{ct1} + m_{ct2}`, when: (c) => c.s.mode.startsWith('tron')},
  ],
  terms: {
    mct: ft('Khối lượng chất tan', 'Chỉ tính phần đã tan. Tinh thể ngậm nước thì chất tan là phần khan, nước kết tinh nhập vào dung môi.', ['solute'], (c) => val(mix(c).mct, 'g')),
    mdd: ft('Khối lượng dung dịch', 'Bằng khối lượng chất đã tan cộng khối lượng nước, không tính phần còn đọng ở đáy.', ['solution'], (c) => val(mix(c).mdd, 'g')),
    cp: ft('Nồng độ phần trăm', 'Số gam chất tan có trong 100 g dung dịch.', ['lens'], (c) => val(mix(c).cp, '%')),
    cm: ft('Nồng độ mol', 'Số mol chất tan có trong 1 lít dung dịch.', ['lens'], (c) => val(mix(c).cm, 'mol/L')),
    n: ft('Số mol chất tan', 'Khối lượng chất tan chia khối lượng mol. Pha loãng không làm đại lượng này đổi.', ['solute'], (c) => val(mix(c).n, 'mol')),
    V: ft('Thể tích dung dịch', 'Thể tích của cả dung dịch sau khi pha, không phải thể tích nước đem dùng.', ['solution'], (c) => val(mix(c).V, 'mL')),
    D: ft('Khối lượng riêng', 'Khối lượng của 1 mL dung dịch; phải được cho hoặc đo, không tự coi bằng 1 g/mL với dung dịch đặc.', ['solution'], (c) => (c.p.D > 0 ? V(c.p.D, 'g/mL') : null)),
    dil: ft('Bảo toàn chất tan khi pha loãng', 'Trước và sau khi thêm nước số mol chất tan như nhau.', ['solute'], (c) => val(mix(c).n, 'mol')),
    two: ft('Cộng lượng chất tan', 'Chất tan của hai cốc gộp lại; nồng độ mới không phải tổng hai nồng độ.', ['solute'], (c) => val(mix(c).n, 'mol')),
  },
  marks: {
    solute: (c) => (['tan', 'dm'].includes(c.s.mode) ? hRing(96, 245, 50) : c.s.mode.startsWith('tron') ? hRing(82, 140, 50) : hRing(70, 290, 52)),
    solution: (c) => (c.s.mode === 'tan' ? hRect(204, 142, 164, 200) : c.s.mode === 'dm' ? hRect(392, 106, 140, 236) : c.s.mode.startsWith('tron') ? hRect(186, 156, 188, 186) : hRect(220, 106, 144, 236)),
    lens: (c) => (c.s.mode === 'tan' ? hRing(470, 150, 72) : c.s.mode === 'dm' ? hRing(140, 100, 54) : c.s.mode.startsWith('loang') ? hRing(478, 92, 62) : hRing(280, 58, 50)),
  },
};
void nf;
