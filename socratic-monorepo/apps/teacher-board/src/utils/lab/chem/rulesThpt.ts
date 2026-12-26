import type {Rule, SpeciesInfo} from './types';

/**
 * Bổ sung các phản ứng phổ thông giữa những chất ĐÃ có trên kệ: trộn hai chất phản ứng được mà phòng thí nghiệm im lặng là dạy sai.
 * Mọi phương trình được `chemRuleBalance.test.ts` kiểm nguyên tố và điện tích.
 */
const aq = (name: string, charge = 0, color?: string): SpeciesInfo => ({name, phase: 'aq', color, ...(charge ? {charge} : {})});
const ppt = (name: string, color = '#FFFFFF'): SpeciesInfo => ({name, phase: 's', color});

export const THPT_SPECIES: Record<string, SpeciesInfo> = {
  'S4O6 2-': aq('ion S₄O₆²⁻', 2),
  'ClO-': aq('ion ClO⁻ (nước Javel)', 1),
  'BrO-': aq('ion BrO⁻', 1),
  'IO-': aq('ion IO⁻', 1),
  'SO3 2-': aq('ion SO₃²⁻', 2),
  'HPO4 2-': aq('ion HPO₄²⁻', 2),
  'C2O4 2-': aq('ion oxalate C₂O₄²⁻', 2),
  'Zn(NH3)4 2+': aq('ion [Zn(NH₃)₄]²⁺', 2),
  'Pb(OH)4 2-': aq('ion [Pb(OH)₄]²⁻', 2),
  'Cr3+': aq('ion Cr³⁺', 3, '#15803D'),
  'Cr(OH)4-': aq('ion [Cr(OH)₄]⁻', 1, '#16A34A'),
  'C2H5O-': aq('ion ethoxide C₂H₅O⁻', 1),
  'Cr(OH)3': ppt('Cr(OH)₃', '#7C9A80'),
  Ag2S: ppt('Ag₂S', '#111827'),
  ZnS: ppt('ZnS'),
  AgSCN: ppt('AgSCN'),
  PbBr2: ppt('PbBr₂'),
  CuI: ppt('CuI', '#F5F0E6'),
  Ag2C2: ppt('bạc acetylide Ag₂C₂', '#FDE68A'),
  CaSO3: ppt('CaSO₃'),
  CaSO4: ppt('CaSO₄ (ít tan)'),
  CaC2O4: ppt('CaC₂O₄'),
  FeCO3: ppt('FeCO₃', '#E7ECDD'),
  ZnCO3: ppt('ZnCO₃'),
  PbCO3: ppt('PbCO₃'),
  FePO4: ppt('FePO₄', '#FEF3C7'),
  AlPO4: ppt('AlPO₄', '#F5F5F4'),
  'Fe3(PO4)2': ppt('Fe₃(PO₄)₂', '#D8E6DC'),
  'Cu3(PO4)2': ppt('Cu₃(PO₄)₂', '#7DB9E8'),
  'Mg3(PO4)2': ppt('Mg₃(PO₄)₂'),
  'Zn3(PO4)2': ppt('Zn₃(PO₄)₂'),
  'Pb3(PO4)2': ppt('Pb₃(PO₄)₂'),
};

type Mol = Record<string, number>;
const r = (id: string, priority: number, reactants: Mol, products: Mol, eq: string, text: string, extra: Partial<Rule> = {}): Rule => ({id, priority, reactants, products, eq, text, ...extra});
const ION: Record<string, string> = {'Cu2+': 'Cu²⁺', 'Fe2+': 'Fe²⁺', 'Fe3+': 'Fe³⁺', 'Al3+': 'Al³⁺', 'Zn2+': 'Zn²⁺', 'Mg2+': 'Mg²⁺', 'Pb2+': 'Pb²⁺'};
const HYDROXIDE: Record<string, [string, string, string]> = {
  'Cu2+': ['Cu(OH)2', 'Cu(OH)₂', 'xanh lam'], 'Fe2+': ['Fe(OH)2', 'Fe(OH)₂', 'trắng xanh'], 'Fe3+': ['Fe(OH)3', 'Fe(OH)₃', 'nâu đỏ'], 'Al3+': ['Al(OH)3', 'Al(OH)₃', 'keo trắng'],
  'Zn2+': ['Zn(OH)2', 'Zn(OH)₂', 'trắng'], 'Mg2+': ['Mg(OH)2', 'Mg(OH)₂', 'trắng'], 'Pb2+': ['Pb(OH)2', 'Pb(OH)₂', 'trắng'],
};

// NH₃, CH₃NH₂ là base yếu: đủ để kết tủa hydroxide
const weakBase = (base: string, label: string, acid: string, acidLabel: string, ions: string[], tag: string) =>
  ions.map((m) => r(`${tag}:${m}`, 4, {[m]: 1, [base]: 2}, {[HYDROXIDE[m][0]]: 1, [acid]: 2}, `${ION[m]} + 2${label} + 2H₂O → ${HYDROXIDE[m][1]}↓ + 2${acidLabel}`, `xuất hiện kết tủa ${HYDROXIDE[m][2]} ${HYDROXIDE[m][1]}`));
// nước vôi trong (ghi là một chất) với muối kim loại
const lime = Object.entries(HYDROXIDE).map(([m, [s, f, color]]) =>
  m === 'Fe3+' || m === 'Al3+'
    ? r(`lime:${m}`, 4, {[m]: 2, 'Ca(OH)2(aq)': 3}, {[s]: 2, 'Ca2+': 3}, `2${ION[m]} + 3Ca(OH)₂ → 2${f}↓ + 3Ca²⁺`, `xuất hiện kết tủa ${color} ${f}`)
    : r(`lime:${m}`, 4, {[m]: 1, 'Ca(OH)2(aq)': 1}, {[s]: 1, 'Ca2+': 1}, `${ION[m]} + Ca(OH)₂ → ${f}↓ + Ca²⁺`, `xuất hiện kết tủa ${color} ${f}`),
);
const PO4_COLOR: Record<string, string> = {'Cu2+': 'xanh lam', 'Fe2+': 'trắng xanh'};
const phosphate = [
  r('p:Fe3++PO4', 4, {'Fe3+': 1, 'PO4 3-': 1}, {FePO4: 1}, 'Fe³⁺ + PO₄³⁻ → FePO₄↓', 'xuất hiện kết tủa vàng nhạt FePO₄'),
  r('p:Al3++PO4', 4, {'Al3+': 1, 'PO4 3-': 1}, {AlPO4: 1}, 'Al³⁺ + PO₄³⁻ → AlPO₄↓', 'xuất hiện kết tủa keo trắng AlPO₄'),
  ...['Fe2+', 'Cu2+', 'Mg2+', 'Zn2+', 'Pb2+'].map((m) => {
    const el = m.slice(0, 2);
    return r(`p:${m}+PO4`, 4, {[m]: 3, 'PO4 3-': 2}, {[`${el}3(PO4)2`]: 1}, `3${ION[m]} + 2PO₄³⁻ → ${el}₃(PO₄)₂↓`, `xuất hiện kết tủa ${PO4_COLOR[m] ?? 'trắng'} ${el}₃(PO₄)₂`);
  }),
];
const salt = (id: string, a: string, na: number, b: string, nb: number, s: string, eq: string, color: string) => r(id, 4, {[a]: na, [b]: nb}, {[s]: 1}, `${eq}↓`, `xuất hiện kết tủa ${color} ${eq.split('→ ')[1]}`);
const dissolve = (s: string, ion: string, f: string, il: string) => r(`ad:${s}`, 5, {[s]: 1, 'H+': 2}, {[ion]: 1, CO2: 1}, `${f} + 2H⁺ → ${il} + CO₂↑ + H₂O`, `kết tủa ${f} tan, sủi bọt khí CO₂`);

export const THPT_RULES: Rule[] = [
  // ---- muối sắt(III), sắt(II), bạc với kim loại và ion khử
  r('fe3-cu', 6, {Cu: 1, 'Fe3+': 2}, {'Cu2+': 1, 'Fe2+': 2}, 'Cu + 2Fe³⁺ → Cu²⁺ + 2Fe²⁺', 'đồng tan dần, dung dịch vàng nâu chuyển sang xanh lam nhạt; không có khí, không có sắt bám ra', {k: 0.01, rateSpecies: ['Fe3+']}),
  r('fe3-fe', 6, {Fe: 1, 'Fe3+': 2}, {'Fe2+': 3}, 'Fe + 2Fe³⁺ → 3Fe²⁺', 'sắt tan dần, dung dịch vàng nâu nhạt đi rồi có màu lục nhạt (Fe²⁺)', {k: 0.01, rateSpecies: ['Fe3+']}),
  r('fe3-zn', 6, {Zn: 1, 'Fe3+': 2}, {'Zn2+': 1, 'Fe2+': 2}, 'Zn + 2Fe³⁺ → Zn²⁺ + 2Fe²⁺', 'kẽm tan dần, màu vàng nâu nhạt đi', {k: 0.02, rateSpecies: ['Fe3+']}),
  r('fe3-mg', 6, {Mg: 1, 'Fe3+': 2}, {'Mg2+': 1, 'Fe2+': 2}, 'Mg + 2Fe³⁺ → Mg²⁺ + 2Fe²⁺', 'Mg tan nhanh, màu vàng nâu nhạt đi', {k: 0.04, rateSpecies: ['Fe3+']}),
  r('fe3-al', 6, {Al: 1, 'Fe3+': 3}, {'Al3+': 1, 'Fe2+': 3}, 'Al + 3Fe³⁺ → Al³⁺ + 3Fe²⁺', 'nhôm tan chậm (lớp oxide), màu vàng nâu nhạt đi', {k: 0.005, rateSpecies: ['Fe3+']}),
  r('ag-fe2', 6, {'Ag+': 1, 'Fe2+': 1}, {'Ag(s)': 1, 'Fe3+': 1}, 'Ag⁺ + Fe²⁺ → Ag↓ + Fe³⁺', 'có bạc trắng xám tách ra, dung dịch chuyển vàng nâu (Fe³⁺)', {k: 0.02, rateSpecies: ['Ag+']}),
  r('fe3-i', 4, {'Fe3+': 2, 'I-': 2}, {'Fe2+': 2, 'I2(aq)': 1}, '2Fe³⁺ + 2I⁻ → 2Fe²⁺ + I₂', 'dung dịch chuyển nâu sẫm vì có I₂ (thêm hồ tinh bột thì xanh tím)'),
  r('cu2-i', 4, {'Cu2+': 2, 'I-': 4}, {CuI: 2, 'I2(aq)': 1}, '2Cu²⁺ + 4I⁻ → 2CuI↓ + I₂', 'có kết tủa trắng ngà CuI trong dung dịch nâu của I₂'),
  r('fe2-cl2', 4, {'Fe2+': 2, 'Cl2(aq)': 1}, {'Fe3+': 2, 'Cl-': 2}, '2Fe²⁺ + Cl₂ → 2Fe³⁺ + 2Cl⁻', 'dung dịch lục nhạt chuyển vàng nâu (Fe³⁺)'),
  r('fe2-br2', 4, {'Fe2+': 2, 'Br2(aq)': 1}, {'Fe3+': 2, 'Br-': 2}, '2Fe²⁺ + Br₂ → 2Fe³⁺ + 2Br⁻', 'màu cam của bromine mất, dung dịch chuyển vàng nâu (Fe³⁺)'),
  // ---- kim loại với HNO₃ loãng (không cho H₂) và H₂SO₄ đặc
  r('mg-hno3', 6, {Mg: 3, 'H+': 8, 'NO3-': 2}, {'Mg2+': 3, NO: 2}, '3Mg + 8H⁺ + 2NO₃⁻ → 3Mg²⁺ + 2NO↑ + 4H₂O', 'Mg tan nhanh, khí NO không màu hóa nâu đỏ khi gặp không khí (HNO₃ không cho khí H₂)', {k: 0.02, rateSpecies: ['H+']}),
  r('zn-hno3', 6, {Zn: 3, 'H+': 8, 'NO3-': 2}, {'Zn2+': 3, NO: 2}, '3Zn + 8H⁺ + 2NO₃⁻ → 3Zn²⁺ + 2NO↑ + 4H₂O', 'Zn tan, khí NO không màu hóa nâu đỏ khi gặp không khí (HNO₃ không cho khí H₂)', {k: 0.004, rateSpecies: ['H+']}),
  r('fe-hno3', 6, {Fe: 1, 'H+': 4, 'NO3-': 1}, {'Fe3+': 1, NO: 1}, 'Fe + 4H⁺ + NO₃⁻ → Fe³⁺ + NO↑ + 2H₂O', 'sắt tan, dung dịch vàng nâu (Fe³⁺), khí NO hóa nâu đỏ ngoài không khí', {k: 0.002, rateSpecies: ['H+']}),
  r('al-hno3', 6, {Al: 1, 'H+': 4, 'NO3-': 1}, {'Al3+': 1, NO: 1}, 'Al + 4H⁺ + NO₃⁻ → Al³⁺ + NO↑ + 2H₂O', 'nhôm tan chậm, khí NO hóa nâu đỏ ngoài không khí', {k: 0.001, rateSpecies: ['H+']}),
  r('zn-h2so4-conc', 6, {Zn: 1, 'H2SO4(conc)': 2}, {'Zn2+': 1, 'SO4 2-': 1, SO2: 1}, 'Zn + 2H₂SO₄ (đặc) → Zn²⁺ + SO₄²⁻ + SO₂↑ + 2H₂O', 'kẽm tan, thoát khí SO₂ mùi hắc (không phải H₂)', {k: 0.02}),
  r('mg-h2so4-conc', 6, {Mg: 1, 'H2SO4(conc)': 2}, {'Mg2+': 1, 'SO4 2-': 1, SO2: 1}, 'Mg + 2H₂SO₄ (đặc) → Mg²⁺ + SO₄²⁻ + SO₂↑ + 2H₂O', 'Mg tan, thoát khí SO₂ mùi hắc (không phải H₂)', {k: 0.04}),
  r('fe-h2so4-hot', 6, {'Fe(passive)': 2, 'H2SO4(conc)': 6}, {'Fe3+': 2, 'SO4 2-': 3, SO2: 3}, '2Fe + 6H₂SO₄ (đặc) → 2Fe³⁺ + 3SO₄²⁻ + 3SO₂↑ + 6H₂O (đun nóng)', 'đun nóng: màng thụ động bị phá, sắt tan, thoát khí SO₂ mùi hắc', {k: 0.02, minTemp: 80}),
  r('al-h2so4-hot', 6, {'Al(passive)': 2, 'H2SO4(conc)': 6}, {'Al3+': 2, 'SO4 2-': 3, SO2: 3}, '2Al + 6H₂SO₄ (đặc) → 2Al³⁺ + 3SO₄²⁻ + 3SO₂↑ + 6H₂O (đun nóng)', 'đun nóng: màng thụ động bị phá, nhôm tan, thoát khí SO₂ mùi hắc', {k: 0.02, minTemp: 80}),
  r('s-h2so4-hot', 6, {S: 1, 'H2SO4(conc)': 2}, {SO2: 3}, 'S + 2H₂SO₄ (đặc) → 3SO₂↑ + 2H₂O (đun nóng)', 'lưu huỳnh tan dần, thoát khí SO₂ mùi hắc', {k: 0.02, minTemp: 80}),
  r('nacl-h2so4', 6, {'NaCl(s)': 1, 'H2SO4(conc)': 1}, {'Na+': 1, 'H+': 1, 'SO4 2-': 1, 'HCl(g)': 1}, 'NaCl + H₂SO₄ (đặc) → Na⁺ + H⁺ + SO₄²⁻ + HCl↑', 'sủi bọt khí HCl mùi xốc, tạo khói trắng trong không khí ẩm', {k: 0.02}),
  r('sugar-char', 6, {'sucrose(s)': 1}, {'C(char)': 1}, 'C₁₂H₂₂O₁₁ → 12C + 11H₂O (H₂SO₄ đặc hút nước)', 'đường hóa vàng, nâu rồi đen, khối than phồng lên: H₂SO₄ đặc hút nước', {k: 0.03, catalysts: ['H2SO4(conc)'], heat: -900}),
  // ---- Al, Zn và hợp chất lưỡng tính
  r('al-oh', 6, {Al: 1, 'OH-': 1}, {'Al(OH)4-': 1, H2: 1.5}, '2Al + 2OH⁻ + 6H₂O → 2[Al(OH)₄]⁻ + 3H₂↑', 'nhôm tan trong dung dịch kiềm, sủi bọt khí H₂', {k: 0.002, rateSpecies: ['OH-'], wet: true}),
  r('zn-oh', 6, {Zn: 1, 'OH-': 2}, {'Zn(OH)4 2-': 1, H2: 1}, 'Zn + 2OH⁻ + 2H₂O → [Zn(OH)₄]²⁻ + H₂↑', 'kẽm tan chậm trong dung dịch kiềm, sủi bọt khí H₂', {k: 0.0004, rateSpecies: ['OH-'], wet: true}),
  r('aloh4-h', 2, {'Al(OH)4-': 1, 'H+': 1}, {'Al(OH)3': 1}, '[Al(OH)₄]⁻ + H⁺ → Al(OH)₃↓ + H₂O', 'xuất hiện kết tủa keo trắng Al(OH)₃; acid dư thì kết tủa tan'),
  r('znoh4-h', 2, {'Zn(OH)4 2-': 1, 'H+': 2}, {'Zn(OH)2': 1}, '[Zn(OH)₄]²⁻ + 2H⁺ → Zn(OH)₂↓ + 2H₂O', 'xuất hiện kết tủa trắng Zn(OH)₂; acid dư thì kết tủa tan'),
  r('aloh4-co2', 3, {'Al(OH)4-': 1, CO2: 1}, {'Al(OH)3': 1, 'HCO3-': 1}, '[Al(OH)₄]⁻ + CO₂ → Al(OH)₃↓ + HCO₃⁻', 'xuất hiện kết tủa keo trắng Al(OH)₃, không tan khi CO₂ dư'),
  r('aloh4-nh4', 3, {'Al(OH)4-': 1, 'NH4+': 1}, {'Al(OH)3': 1, 'NH3(aq)': 1}, '[Al(OH)₄]⁻ + NH₄⁺ → Al(OH)₃↓ + NH₃ + H₂O', 'xuất hiện kết tủa keo trắng Al(OH)₃ và mùi khai NH₃'),
  r('pboh2-oh', 5, {'Pb(OH)2': 1, 'OH-': 2}, {'Pb(OH)4 2-': 1}, 'Pb(OH)₂ + 2OH⁻ → [Pb(OH)₄]²⁻', 'kết tủa Pb(OH)₂ tan trong kiềm dư (hydroxide lưỡng tính)'),
  r('pboh2-h', 5, {'Pb(OH)2': 1, 'H+': 2}, {'Pb2+': 1}, 'Pb(OH)₂ + 2H⁺ → Pb²⁺ + 2H₂O', 'kết tủa Pb(OH)₂ tan trong acid'),
  ...weakBase('NH3(aq)', 'NH₃', 'NH4+', 'NH₄⁺', ['Fe2+', 'Zn2+', 'Pb2+'], 'nh3'),
  ...weakBase('CH3NH2', 'CH₃NH₂', 'CH3NH3+', 'CH₃NH₃⁺', ['Fe2+', 'Zn2+', 'Mg2+', 'Pb2+'], 'mea'),
  r('zn-nh3-ex', 5, {'Zn(OH)2': 1, 'NH3(aq)': 4}, {'Zn(NH3)4 2+': 1}, 'Zn(OH)₂ + 4NH₃ → [Zn(NH₃)₄]²⁺ + 2OH⁻', 'kết tủa trắng Zn(OH)₂ tan trong NH₃ dư (tạo phức), còn Al(OH)₃ thì không tan'),
  r('agcl-nh3', 5, {AgCl: 1, 'NH3(aq)': 2}, {'Ag(NH3)2+': 1, 'Cl-': 1}, 'AgCl + 2NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻', 'kết tủa trắng AgCl tan trong dung dịch NH₃ (AgI thì không tan)'),
  r('cunh3-h', 1, {'Cu(NH3)4 2+': 1, 'H+': 4}, {'Cu2+': 1, 'NH4+': 4}, '[Cu(NH₃)₄]²⁺ + 4H⁺ → Cu²⁺ + 4NH₄⁺', 'màu xanh thẫm trở lại xanh lam nhạt vì phức bị acid phá'),
  r('agnh3-h', 1, {'Ag(NH3)2+': 1, 'H+': 2}, {'Ag+': 1, 'NH4+': 2}, '[Ag(NH₃)₂]⁺ + 2H⁺ → Ag⁺ + 2NH₄⁺', 'phức bạc bị acid phá (nếu là HCl thì có kết tủa trắng AgCl)'),
  // ---- nước vôi trong
  r('lime-h', 1, {'Ca(OH)2(aq)': 1, 'H+': 2}, {'Ca2+': 1}, 'Ca(OH)₂ + 2H⁺ → Ca²⁺ + 2H₂O', 'không có kết tủa hay khí: phản ứng trung hòa', {heat: -115}),
  r('lime-ac', 1, {'Ca(OH)2(aq)': 1, CH3COOH: 2}, {'Ca2+': 1, 'CH3COO-': 2}, 'Ca(OH)₂ + 2CH₃COOH → Ca²⁺ + 2CH₃COO⁻ + 2H₂O', 'không có kết tủa hay khí: phản ứng trung hòa'),
  r('lime-co3', 2, {'Ca(OH)2(aq)': 1, 'CO3 2-': 1}, {CaCO3: 1, 'OH-': 2}, 'Ca(OH)₂ + CO₃²⁻ → CaCO₃↓ + 2OH⁻', 'xuất hiện kết tủa trắng CaCO₃'),
  r('lime-hco3', 2, {'Ca(OH)2(aq)': 1, 'HCO3-': 2}, {CaCO3: 1, 'CO3 2-': 1}, 'Ca(OH)₂ + 2HCO₃⁻ → CaCO₃↓ + CO₃²⁻ + 2H₂O', 'xuất hiện kết tủa trắng CaCO₃'),
  r('lime-nh4', 2, {'Ca(OH)2(aq)': 1, 'NH4+': 2}, {'Ca2+': 1, 'NH3(aq)': 2}, 'Ca(OH)₂ + 2NH₄⁺ → Ca²⁺ + 2NH₃ + 2H₂O', 'có mùi khai NH₃ (rõ hơn khi đun nhẹ)'),
  r('lime-so2', 2, {SO2: 1, 'Ca(OH)2(aq)': 1}, {CaSO3: 1}, 'SO₂ + Ca(OH)₂ → CaSO₃↓ + H₂O', 'nước vôi trong vẩn đục (CaSO₃): SO₂ cũng làm đục nước vôi như CO₂, phải phân biệt bằng nước bromine'),
  r('lime-po4', 4, {'Ca(OH)2(aq)': 3, 'H2PO4-': 2}, {'Ca3(PO4)2': 1, 'OH-': 2}, '3Ca(OH)₂ + 2H₂PO₄⁻ → Ca₃(PO₄)₂↓ + 2OH⁻ + 4H₂O', 'xuất hiện kết tủa trắng Ca₃(PO₄)₂'),
  ...lime,
  r('caco3-co2', 7, {CaCO3: 1, CO2: 1}, {'Ca2+': 1, 'HCO3-': 2}, 'CaCO₃ + CO₂ + H₂O → Ca²⁺ + 2HCO₃⁻', 'CO₂ dư: kết tủa bắt đầu tan; dẫn tiếp CO₂ thì dung dịch trong trở lại', {k: 0.004, absent: ['Ca(OH)2(aq)', 'H+'], wet: true}),
  r('cahco3-heat', 7, {'Ca2+': 1, 'HCO3-': 2}, {CaCO3: 1, CO2: 1}, 'Ca²⁺ + 2HCO₃⁻ → CaCO₃↓ + CO₂↑ + H₂O (đun nóng)', 'đun nóng thì vẩn đục trở lại: cách làm mềm nước cứng tạm thời', {k: 0.02, minTemp: 70}),
  // ---- carbonate, hydrogencarbonate, sulfite, sulfide
  r('hco3-oh', 2, {'HCO3-': 1, 'OH-': 1}, {'CO3 2-': 1}, 'HCO₃⁻ + OH⁻ → CO₃²⁻ + H₂O', 'không thấy hiện tượng: HCO₃⁻ lưỡng tính, tác dụng được cả với base'),
  r('co2-oh', 2, {CO2: 1, 'OH-': 2}, {'CO3 2-': 1}, 'CO₂ + 2OH⁻ → CO₃²⁻ + H₂O', 'khí CO₂ bị hấp thụ, dung dịch vẫn trong suốt'),
  r('so2-oh', 2, {SO2: 1, 'OH-': 2}, {'SO3 2-': 1}, 'SO₂ + 2OH⁻ → SO₃²⁻ + H₂O', 'khí SO₂ bị hấp thụ, mùi hắc mất (cách xử lí khí SO₂ thừa)'),
  r('so3-h', 2, {'SO3 2-': 1, 'H+': 2}, {SO2: 1}, 'SO₃²⁻ + 2H⁺ → SO₂↑ + H₂O', 'thoát khí SO₂ mùi hắc'),
  r('fe3-co3', 4, {'Fe3+': 2, 'CO3 2-': 3}, {'Fe(OH)3': 2, CO2: 3}, '2Fe³⁺ + 3CO₃²⁻ + 3H₂O → 2Fe(OH)₃↓ + 3CO₂↑', 'có kết tủa nâu đỏ Fe(OH)₃ và sủi bọt khí CO₂ (không tạo muối carbonate)'),
  r('fe3-hco3', 4, {'Fe3+': 1, 'HCO3-': 3}, {'Fe(OH)3': 1, CO2: 3}, 'Fe³⁺ + 3HCO₃⁻ → Fe(OH)₃↓ + 3CO₂↑', 'có kết tủa nâu đỏ Fe(OH)₃ và sủi bọt khí CO₂'),
  r('al3-hco3', 4, {'Al3+': 1, 'HCO3-': 3}, {'Al(OH)3': 1, CO2: 3}, 'Al³⁺ + 3HCO₃⁻ → Al(OH)₃↓ + 3CO₂↑', 'có kết tủa keo trắng Al(OH)₃ và sủi bọt khí CO₂ (nguyên lí bình chữa cháy bọt)'),
  salt('p:Fe2++CO3', 'Fe2+', 1, 'CO3 2-', 1, 'FeCO3', 'Fe²⁺ + CO₃²⁻ → FeCO₃', 'trắng xanh'),
  salt('p:Zn2++CO3', 'Zn2+', 1, 'CO3 2-', 1, 'ZnCO3', 'Zn²⁺ + CO₃²⁻ → ZnCO₃', 'trắng'),
  salt('p:Pb2++CO3', 'Pb2+', 1, 'CO3 2-', 1, 'PbCO3', 'Pb²⁺ + CO₃²⁻ → PbCO₃', 'trắng'),
  dissolve('FeCO3', 'Fe2+', 'FeCO₃', 'Fe²⁺'),
  dissolve('ZnCO3', 'Zn2+', 'ZnCO₃', 'Zn²⁺'),
  dissolve('PbCO3', 'Pb2+', 'PbCO₃', 'Pb²⁺'),
  r('ad:Ag2CO3', 5, {Ag2CO3: 1, 'H+': 2}, {'Ag+': 2, CO2: 1}, 'Ag₂CO₃ + 2H⁺ → 2Ag⁺ + CO₂↑ + H₂O', 'kết tủa Ag₂CO₃ tan, sủi bọt khí CO₂'),
  salt('p:Ag+S', 'Ag+', 2, 'S2-', 1, 'Ag2S', '2Ag⁺ + S²⁻ → Ag₂S', 'đen'),
  salt('p:Zn+S', 'Zn2+', 1, 'S2-', 1, 'ZnS', 'Zn²⁺ + S²⁻ → ZnS', 'trắng'),
  r('fe3-s', 4, {'Fe3+': 2, 'S2-': 3}, {'FeS(p)': 2, 'S(coll)': 1}, '2Fe³⁺ + 3S²⁻ → 2FeS↓ + S↓', 'xuất hiện kết tủa đen FeS lẫn lưu huỳnh (Fe³⁺ oxi hóa S²⁻)'),
  r('al3-s', 4, {'Al3+': 2, 'S2-': 3}, {'Al(OH)3': 2, H2S: 3}, '2Al³⁺ + 3S²⁻ + 6H₂O → 2Al(OH)₃↓ + 3H₂S↑', 'có kết tủa keo trắng Al(OH)₃ và khí H₂S mùi trứng thối (rất độc)'),
  r('fes-h', 6, {FeS: 1, 'H+': 2}, {'Fe2+': 1, H2S: 1}, 'FeS + 2H⁺ → Fe²⁺ + H₂S↑', 'chất rắn đen tan, thoát khí H₂S mùi trứng thối (rất độc)', {k: 0.01, rateSpecies: ['H+']}),
  r('fesp-h', 5, {'FeS(p)': 1, 'H+': 2}, {'Fe2+': 1, H2S: 1}, 'FeS + 2H⁺ → Fe²⁺ + H₂S↑', 'kết tủa đen FeS tan, thoát khí H₂S mùi trứng thối (CuS, PbS thì không tan)'),
  r('zns-h', 5, {ZnS: 1, 'H+': 2}, {'Zn2+': 1, H2S: 1}, 'ZnS + 2H⁺ → Zn²⁺ + H₂S↑', 'kết tủa trắng ZnS tan, thoát khí H₂S mùi trứng thối'),
  r('h2s-cu', 3, {H2S: 1, 'Cu2+': 1}, {CuS: 1, 'H+': 2}, 'H₂S + Cu²⁺ → CuS↓ + 2H⁺', 'xuất hiện kết tủa đen CuS, không tan trong acid'),
  r('h2s-pb', 3, {H2S: 1, 'Pb2+': 1}, {PbS: 1, 'H+': 2}, 'H₂S + Pb²⁺ → PbS↓ + 2H⁺', 'xuất hiện kết tủa đen PbS (nhận biết khí H₂S)'),
  r('h2s-br2', 3, {H2S: 1, 'Br2(aq)': 1}, {'S(coll)': 1, 'Br-': 2, 'H+': 2}, 'H₂S + Br₂ → S↓ + 2Br⁻ + 2H⁺', 'nước bromine mất màu, có vẩn đục vàng của lưu huỳnh'),
  // ---- halogen với kiềm, thiosulfate, SO₂, sulfide
  r('cl2-oh', 3, {'Cl2(aq)': 1, 'OH-': 2}, {'Cl-': 1, 'ClO-': 1}, 'Cl₂ + 2OH⁻ → Cl⁻ + ClO⁻ + H₂O', 'màu vàng lục và mùi xốc của chlorine mất: tạo nước Javel'),
  r('br2-oh', 3, {'Br2(aq)': 1, 'OH-': 2}, {'Br-': 1, 'BrO-': 1}, 'Br₂ + 2OH⁻ → Br⁻ + BrO⁻ + H₂O', 'màu cam của nước bromine mất trong dung dịch kiềm'),
  r('i2-oh', 3, {'I2(aq)': 1, 'OH-': 2}, {'I-': 1, 'IO-': 1}, 'I₂ + 2OH⁻ → I⁻ + IO⁻ + H₂O', 'màu nâu của iodine mất trong dung dịch kiềm'),
  r('javel-h', 3, {'ClO-': 1, 'Cl-': 1, 'H+': 2}, {'Cl2(aq)': 1}, 'ClO⁻ + Cl⁻ + 2H⁺ → Cl₂ + H₂O', 'thoát khí chlorine rất độc: không bao giờ trộn nước Javel với acid'),
  r('i2-thio', 3, {'I2(aq)': 1, 'S2O3 2-': 2}, {'I-': 2, 'S4O6 2-': 1}, 'I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻', 'màu nâu của iodine mất ngay (cơ sở của phép chuẩn độ iodine)'),
  r('cl2-thio', 3, {'Cl2(aq)': 4, 'S2O3 2-': 1}, {'SO4 2-': 2, 'Cl-': 8, 'H+': 10}, '4Cl₂ + S₂O₃²⁻ + 5H₂O → 2SO₄²⁻ + 8Cl⁻ + 10H⁺', 'màu và mùi chlorine mất: thiosulfate dùng để khử chlorine dư'),
  r('br2-thio', 3, {'Br2(aq)': 4, 'S2O3 2-': 1}, {'SO4 2-': 2, 'Br-': 8, 'H+': 10}, '4Br₂ + S₂O₃²⁻ + 5H₂O → 2SO₄²⁻ + 8Br⁻ + 10H⁺', 'màu cam của bromine mất'),
  r('so2-br2', 3, {SO2: 1, 'Br2(aq)': 1}, {'SO4 2-': 1, 'Br-': 2, 'H+': 4}, 'SO₂ + Br₂ + 2H₂O → SO₄²⁻ + 2Br⁻ + 4H⁺', 'nước bromine mất màu: phân biệt SO₂ với CO₂'),
  r('so2-mno4', 3, {SO2: 5, 'MnO4-': 2}, {'SO4 2-': 5, 'Mn2+': 2, 'H+': 4}, '5SO₂ + 2MnO₄⁻ + 2H₂O → 5SO₄²⁻ + 2Mn²⁺ + 4H⁺', 'thuốc tím mất màu: SO₂ có tính khử'),
  r('cl2-s', 3, {'Cl2(aq)': 1, 'S2-': 1}, {'Cl-': 2, 'S(coll)': 1}, 'Cl₂ + S²⁻ → 2Cl⁻ + S↓', 'có vẩn đục vàng của lưu huỳnh'),
  r('br2-s', 3, {'Br2(aq)': 1, 'S2-': 1}, {'Br-': 2, 'S(coll)': 1}, 'Br₂ + S²⁻ → 2Br⁻ + S↓', 'màu cam mất, có vẩn đục vàng của lưu huỳnh'),
  // ---- KMnO₄, H₂O₂, K₂Cr₂O₇
  r('mno4-i', 3, {'MnO4-': 2, 'I-': 10, 'H+': 16}, {'Mn2+': 2, 'I2(aq)': 5}, '2MnO₄⁻ + 10I⁻ + 16H⁺ → 2Mn²⁺ + 5I₂ + 8H₂O', 'màu tím mất, dung dịch chuyển nâu vì có I₂'),
  r('mno4-h2o2', 3, {'MnO4-': 2, H2O2: 5, 'H+': 6}, {'Mn2+': 2, O2: 5}, '2MnO₄⁻ + 5H₂O₂ + 6H⁺ → 2Mn²⁺ + 5O₂↑ + 8H₂O', 'màu tím mất, sủi bọt khí O₂: H₂O₂ thể hiện tính khử'),
  r('h2o2-i', 4, {H2O2: 1, 'I-': 2, 'H+': 2}, {'I2(aq)': 1}, 'H₂O₂ + 2I⁻ + 2H⁺ → I₂ + 2H₂O', 'dung dịch chuyển nâu vì có I₂: H₂O₂ thể hiện tính oxi hóa'),
  r('h2o2-fe2', 4, {H2O2: 1, 'Fe2+': 2, 'H+': 2}, {'Fe3+': 2}, 'H₂O₂ + 2Fe²⁺ + 2H⁺ → 2Fe³⁺ + 2H₂O', 'dung dịch lục nhạt chuyển vàng nâu (Fe³⁺)'),
  r('cr2o7-fe2', 3, {'Cr2O7 2-': 1, 'Fe2+': 6, 'H+': 14}, {'Cr3+': 2, 'Fe3+': 6}, 'Cr₂O₇²⁻ + 6Fe²⁺ + 14H⁺ → 2Cr³⁺ + 6Fe³⁺ + 7H₂O', 'màu da cam mất dần, dung dịch có màu lục của Cr³⁺ lẫn vàng nâu của Fe³⁺'),
  r('cr2o7-ethanol', 6, {'Cr2O7 2-': 2, C2H5OH: 3, 'H+': 16}, {'Cr3+': 4, CH3COOH: 3}, '2Cr₂O₇²⁻ + 3C₂H₅OH + 16H⁺ → 4Cr³⁺ + 3CH₃COOH + 11H₂O', 'màu da cam chuyển dần sang lục: nguyên lí ống thử nồng độ cồn', {k: 0.02}),
  r('cr3-oh', 4, {'Cr3+': 1, 'OH-': 3}, {'Cr(OH)3': 1}, 'Cr³⁺ + 3OH⁻ → Cr(OH)₃↓', 'xuất hiện kết tủa lục xám Cr(OH)₃'),
  r('croh3-oh', 5, {'Cr(OH)3': 1, 'OH-': 1}, {'Cr(OH)4-': 1}, 'Cr(OH)₃ + OH⁻ → [Cr(OH)₄]⁻', 'kết tủa tan trong kiềm dư, dung dịch màu lục'),
  r('croh3-h', 5, {'Cr(OH)3': 1, 'H+': 3}, {'Cr3+': 1}, 'Cr(OH)₃ + 3H⁺ → Cr³⁺ + 3H₂O', 'kết tủa Cr(OH)₃ tan trong acid'),
  // ---- kết tủa ít gặp, phosphate, oxalate
  salt('p:Ag+SCN', 'Ag+', 1, 'SCN-', 1, 'AgSCN', 'Ag⁺ + SCN⁻ → AgSCN', 'trắng'),
  salt('p:Pb+Br', 'Pb2+', 1, 'Br-', 2, 'PbBr2', 'Pb²⁺ + 2Br⁻ → PbBr₂', 'trắng'),
  r('p:Ca+SO4', 6, {'Ca2+': 1, 'SO4 2-': 1}, {CaSO4: 1}, 'Ca²⁺ + SO₄²⁻ → CaSO₄↓', 'dung dịch vẩn đục trắng vì CaSO₄ ít tan (loãng quá thì không thấy)', {k: 0.02, absent: ['CaCO3-coarse', 'CaCO3-fine']}),
  salt('p:Ca+C2O4', 'Ca2+', 1, 'C2O4 2-', 1, 'CaC2O4', 'Ca²⁺ + C₂O₄²⁻ → CaC₂O₄', 'trắng'),
  ...phosphate,
  r('ag3po4-h', 5, {Ag3PO4: 1, 'H+': 2}, {'Ag+': 3, 'H2PO4-': 1}, 'Ag₃PO₄ + 2H⁺ → 3Ag⁺ + H₂PO₄⁻', 'kết tủa vàng Ag₃PO₄ tan trong acid mạnh (AgCl, AgBr, AgI thì không)'),
  r('ca3po4-h', 5, {'Ca3(PO4)2': 1, 'H+': 4}, {'Ca2+': 3, 'H2PO4-': 2}, 'Ca₃(PO₄)₂ + 4H⁺ → 3Ca²⁺ + 2H₂PO₄⁻', 'kết tủa tan trong acid (nguyên lí sản xuất superphosphate)'),
  r('ba3po4-h', 5, {'Ba3(PO4)2': 1, 'H+': 4}, {'Ba2+': 3, 'H2PO4-': 2}, 'Ba₃(PO₄)₂ + 4H⁺ → 3Ba²⁺ + 2H₂PO₄⁻', 'kết tủa tan trong acid (khác BaSO₄)'),
  r('po4-h', 2, {'PO4 3-': 1, 'H+': 2}, {'H2PO4-': 1}, 'PO₄³⁻ + 2H⁺ → H₂PO₄⁻', 'không thấy hiện tượng: ion phosphate nhận proton'),
  r('h2po4-oh', 2, {'H2PO4-': 1, 'OH-': 1}, {'HPO4 2-': 1}, 'H₂PO₄⁻ + OH⁻ → HPO₄²⁻ + H₂O', 'không thấy hiện tượng: trung hòa nấc thứ hai của H₃PO₄'),
  r('hpo4-oh', 3, {'HPO4 2-': 1, 'OH-': 1}, {'PO4 3-': 1}, 'HPO₄²⁻ + OH⁻ → PO₄³⁻ + H₂O', 'không thấy hiện tượng: trung hòa nấc thứ ba của H₃PO₄'),
  r('hpo4-h', 2, {'HPO4 2-': 1, 'H+': 1}, {'H2PO4-': 1}, 'HPO₄²⁻ + H⁺ → H₂PO₄⁻', 'không thấy hiện tượng: ion nhận proton'),
  r('hpo4-ag', 4, {'HPO4 2-': 1, 'Ag+': 3}, {Ag3PO4: 1, 'H+': 1}, '3Ag⁺ + HPO₄²⁻ → Ag₃PO₄↓ + H⁺', 'xuất hiện kết tủa vàng Ag₃PO₄'),
  r('oxalic-oh', 1, {H2C2O4: 1, 'OH-': 2}, {'C2O4 2-': 1}, 'H₂C₂O₄ + 2OH⁻ → C₂O₄²⁻ + 2H₂O', 'không đổi màu; dung dịch ấm lên', {heat: -110}),
  r('oxalic-co3', 2, {H2C2O4: 1, 'CO3 2-': 1}, {'C2O4 2-': 1, CO2: 1}, 'H₂C₂O₄ + CO₃²⁻ → C₂O₄²⁻ + CO₂↑ + H₂O', 'sủi bọt khí CO₂'),
  r('oxalic-hco3', 2, {H2C2O4: 1, 'HCO3-': 2}, {'C2O4 2-': 1, CO2: 2}, 'H₂C₂O₄ + 2HCO₃⁻ → C₂O₄²⁻ + 2CO₂↑ + 2H₂O', 'sủi bọt khí CO₂'),
  r('oxalate-h', 3, {'C2O4 2-': 1, 'H+': 2}, {H2C2O4: 1}, 'C₂O₄²⁻ + 2H⁺ → H₂C₂O₄', 'không thấy hiện tượng: acid mạnh đẩy acid yếu'),
  // ---- acid yếu với kim loại, oxide, hydroxide, carbonate rắn
  r('zn-ac', 6, {Zn: 1, CH3COOH: 2}, {'Zn2+': 1, 'CH3COO-': 2, H2: 1}, 'Zn + 2CH₃COOH → Zn²⁺ + 2CH₃COO⁻ + H₂↑', 'Zn tan chậm, sủi bọt khí H₂', {k: 0.00006, rateSpecies: ['CH3COOH']}),
  r('fe-ac', 6, {Fe: 1, CH3COOH: 2}, {'Fe2+': 1, 'CH3COO-': 2, H2: 1}, 'Fe + 2CH₃COOH → Fe²⁺ + 2CH₃COO⁻ + H₂↑', 'sắt tan rất chậm, bọt khí H₂ bám trên bề mặt', {k: 0.00002, rateSpecies: ['CH3COOH']}),
  ...(['coarse', 'fine'] as const).map((g) => r(`caco3-${g}-ac`, 6, {[`CaCO3-${g}`]: 1, CH3COOH: 2}, {'Ca2+': 1, 'CH3COO-': 2, CO2: 1}, 'CaCO₃ + 2CH₃COOH → Ca²⁺ + 2CH₃COO⁻ + CO₂↑ + H₂O', 'đá vôi tan dần trong giấm, sủi bọt khí CO₂', {k: 0.0001, rateSpecies: ['CH3COOH']})),
  ...(['coarse', 'fine'] as const).map((g) => r(`caco3-${g}-hcooh`, 6, {[`CaCO3-${g}`]: 1, HCOOH: 2}, {'Ca2+': 1, 'HCOO-': 2, CO2: 1}, 'CaCO₃ + 2HCOOH → Ca²⁺ + 2HCOO⁻ + CO₂↑ + H₂O', 'đá vôi (cặn ấm nước) tan dần, sủi bọt khí CO₂', {k: 0.0004, rateSpecies: ['HCOOH']})),
  r('caco3p-ac', 5, {CaCO3: 1, CH3COOH: 2}, {'Ca2+': 1, 'CH3COO-': 2, CO2: 1}, 'CaCO₃ + 2CH₃COOH → Ca²⁺ + 2CH₃COO⁻ + CO₂↑ + H₂O', 'kết tủa CaCO₃ tan trong giấm, sủi bọt khí CO₂'),
  r('cuo-ac', 6, {CuO: 1, CH3COOH: 2}, {'Cu2+': 1, 'CH3COO-': 2}, 'CuO + 2CH₃COOH → Cu²⁺ + 2CH₃COO⁻ + H₂O', 'bột đen tan dần khi đun nóng nhẹ, dung dịch chuyển xanh', {k: 0.002, minTemp: 40, rateSpecies: ['CH3COOH']}),
  r('cuoh2-ac', 5, {'Cu(OH)2': 1, CH3COOH: 2}, {'Cu2+': 1, 'CH3COO-': 2}, 'Cu(OH)₂ + 2CH₃COOH → Cu²⁺ + 2CH₃COO⁻ + 2H₂O', 'kết tủa xanh lam tan trong acetic acid, dung dịch xanh'),
  r('mgoh2-ac', 5, {'Mg(OH)2': 1, CH3COOH: 2}, {'Mg2+': 1, 'CH3COO-': 2}, 'Mg(OH)₂ + 2CH₃COOH → Mg²⁺ + 2CH₃COO⁻ + 2H₂O', 'kết tủa trắng tan trong acetic acid'),
  r('cuoh2-heat', 8, {'Cu(OH)2': 1}, {CuO: 1}, 'Cu(OH)₂ → CuO + H₂O (đun nóng)', 'kết tủa xanh lam chuyển đen dần vì Cu(OH)₂ bị nhiệt phân thành CuO', {k: 0.002, minTemp: 80, absent: ['glucose', 'CH3CHO', 'HCHO']}),
  r('nh4-no2', 7, {'NH4+': 1, 'NO2-': 1}, {N2: 1}, 'NH₄⁺ + NO₂⁻ → N₂↑ + 2H₂O (đun nóng)', 'sủi bọt khí N₂ không màu, không mùi (điều chế N₂ trong phòng thí nghiệm)', {k: 0.01, minTemp: 60}),
  // ---- hữu cơ
  r('phenolate-h', 1, {'C6H5O-': 1, 'H+': 1}, {C6H5OH: 1}, 'C₆H₅O⁻ + H⁺ → C₆H₅OH', 'dung dịch vẩn đục vì phenol ít tan tách ra'),
  r('phenolate-co2', 3, {'C6H5O-': 1, CO2: 1}, {C6H5OH: 1, 'HCO3-': 1}, 'C₆H₅O⁻ + CO₂ + H₂O → C₆H₅OH + HCO₃⁻', 'dung dịch vẩn đục: phenol có tính acid yếu hơn H₂CO₃'),
  r('formate-h', 1, {'HCOO-': 1, 'H+': 1}, {HCOOH: 1}, 'HCOO⁻ + H⁺ → HCOOH', 'có mùi hắc của formic acid'),
  r('citrate-h', 1, {'Cit3-': 1, 'H+': 3}, {citric: 1}, 'Cit³⁻ + 3H⁺ → H₃Cit', 'không thấy hiện tượng: acid mạnh đẩy acid yếu'),
  r('gly-anion-h', 1, {'Gly-': 1, 'H+': 1}, {Gly: 1}, 'H₂NCH₂COO⁻ + H⁺ → H₂NCH₂COOH', 'không thấy hiện tượng: glycine được tạo lại (lưỡng tính)'),
  r('ala-anion-h', 1, {'Ala-': 1, 'H+': 1}, {Ala: 1}, 'CH₃CH(NH₂)COO⁻ + H⁺ → CH₃CH(NH₂)COOH', 'không thấy hiện tượng: alanine được tạo lại (lưỡng tính)'),
  r('glucose-tollens', 6, {'Ag(NH3)2+': 2, glucose: 1}, {'Ag-mirror': 2, gluconate: 1, 'NH4+': 3, 'NH3(aq)': 1}, 'CH₂OH[CHOH]₄CHO + 2[Ag(NH₃)₂]OH → CH₂OH[CHOH]₄COONH₄ + 2Ag↓ + 3NH₃ + H₂O (đun nóng)', 'có lớp bạc sáng bóng bám thành ống: glucose có nhóm –CHO (tráng ruột phích, gương soi)', {k: 0.05, minTemp: 50}),
  r('glucose-br2', 6, {glucose: 1, 'Br2(aq)': 1}, {gluconate: 1, 'H+': 3, 'Br-': 2}, 'CH₂OH[CHOH]₄CHO + Br₂ + H₂O → CH₂OH[CHOH]₄COOH + 2HBr', 'nước bromine nhạt dần rồi mất màu (fructose, saccharose thì không)', {k: 0.02}),
  r('ch3cho-br2', 6, {CH3CHO: 1, 'Br2(aq)': 1}, {CH3COOH: 1, 'H+': 2, 'Br-': 2}, 'CH₃CHO + Br₂ + H₂O → CH₃COOH + 2HBr', 'nước bromine nhạt dần rồi mất màu', {k: 0.05}),
  r('hcho-br2', 6, {HCHO: 1, 'Br2(aq)': 2}, {CO2: 1, 'H+': 4, 'Br-': 4}, 'HCHO + 2Br₂ + H₂O → CO₂↑ + 4HBr', 'nước bromine mất màu, có bọt khí CO₂', {k: 0.05}),
  r('hcooh-br2', 6, {HCOOH: 1, 'Br2(aq)': 1}, {CO2: 1, 'H+': 2, 'Br-': 2}, 'HCOOH + Br₂ → CO₂↑ + 2HBr', 'nước bromine mất màu dần, có bọt khí CO₂', {k: 0.02}),
  r('ch3cho-cuoh2', 6, {'Cu(OH)2': 2, CH3CHO: 1, 'OH-': 1}, {Cu2O: 1, 'CH3COO-': 1}, 'CH₃CHO + 2Cu(OH)₂ + OH⁻ → CH₃COO⁻ + Cu₂O↓ + 3H₂O (đun nóng)', 'đun nóng xuất hiện kết tủa đỏ gạch Cu₂O (acetaldehyde có nhóm –CHO)', {k: 0.05, minTemp: 60}),
  r('hcho-cuoh2', 6, {'Cu(OH)2': 4, HCHO: 1, 'OH-': 2}, {Cu2O: 2, 'CO3 2-': 1}, 'HCHO + 4Cu(OH)₂ + 2OH⁻ → CO₃²⁻ + 2Cu₂O↓ + 6H₂O (đun nóng)', 'đun nóng xuất hiện kết tủa đỏ gạch Cu₂O', {k: 0.05, minTemp: 60}),
  r('sucrose-hydro', 6, {sucrose: 1}, {glucose: 2}, 'C₁₂H₂₂O₁₁ + H₂O → C₆H₁₂O₆ (glucose) + C₆H₁₂O₆ (fructose) (H⁺, đun nóng)', 'không thấy hiện tượng ngay; trung hòa acid rồi thử với Cu(OH)₂ hay thuốc thử Tollens thì có phản ứng', {k: 0.005, minTemp: 60, catalysts: ['H+']}),
  r('c2h2-ag', 3, {C2H2: 1, 'Ag(NH3)2+': 2}, {Ag2C2: 1, 'NH4+': 2, 'NH3(aq)': 2}, 'C₂H₂ + 2[Ag(NH₃)₂]⁺ → Ag₂C₂↓ + 2NH₄⁺ + 2NH₃', 'xuất hiện kết tủa vàng nhạt Ag₂C₂ (alkyne có H ở liên kết ba đầu mạch); chất này nổ khi khô, phải hủy bằng HCl'),
  r('c2h2-mno4-h', 3, {C2H2: 1, 'MnO4-': 2, 'H+': 6}, {CO2: 2, 'Mn2+': 2}, 'C₂H₂ + 2MnO₄⁻ + 6H⁺ → 2CO₂↑ + 2Mn²⁺ + 4H₂O', 'thuốc tím mất màu'),
  r('c2h2-mno4', 4, {C2H2: 3, 'MnO4-': 8}, {'C2O4 2-': 3, MnO2: 8, 'OH-': 2}, '3C₂H₂ + 8MnO₄⁻ → 3C₂O₄²⁻ + 8MnO₂↓ + 2OH⁻ + 2H₂O', 'thuốc tím mất màu, có kết tủa nâu đen MnO₂'),
  r('na-ethanol', 4, {Na: 2, C2H5OH: 2}, {'Na+': 2, 'C2H5O-': 2, H2: 1}, '2C₂H₅OH + 2Na → 2C₂H₅O⁻ + 2Na⁺ + H₂↑', 'sodium chìm, tan dần và sủi bọt khí H₂ êm hơn nhiều so với khi cho vào nước', {k: 0.02}),
  r('ethoxide-water', 2, {'C2H5O-': 1}, {C2H5OH: 1, 'OH-': 1}, 'C₂H₅O⁻ + H₂O → C₂H₅OH + OH⁻', 'dung dịch có tính kiềm (phenolphthalein hóa hồng)', {wet: true}),
  r('cuo-ethanol', 6, {CuO: 1, C2H5OH: 1}, {Cu: 1, CH3CHO: 1}, 'C₂H₅OH + CuO → CH₃CHO + Cu + H₂O (đun nóng)', 'CuO đen chuyển thành đồng đỏ, có mùi hắc của acetaldehyde', {k: 0.01, minTemp: 65, absent: ['H+', 'CH3COOH']}),
];
/** kim loại trong acid có NO₃⁻ cho NO chứ không cho H₂ */
export const NO_H2_WITH_NITRATE = ['ma:Mg+H', 'ma:Zn+H', 'ma:Fe+H', 'ma:Al+H'];
