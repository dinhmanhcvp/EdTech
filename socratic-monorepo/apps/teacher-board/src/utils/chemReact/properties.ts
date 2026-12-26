/** Tính chất hóa học chung theo nhóm chất (SGK THPT) + thông tin vật lí của từng chất để hiện ở thẻ "Tính chất". */
import type {Cls, SubstanceData} from './substances';
import {ANIONS} from './substances';

export const CLASS_PROPS: Record<Cls, string[]> = {
  'kim loại kiềm': ['Tính khử rất mạnh', 'Tác dụng mạnh với nước ở nhiệt độ thường tạo kiềm và H₂', 'Cháy trong O₂, tác dụng với phi kim (Cl₂, S)', 'Tác dụng với acid rất mãnh liệt (nổ)', 'Trong dung dịch muối: tác dụng với nước trước'],
  'kim loại kiềm thổ': ['Tính khử mạnh', 'Ca, Ba tác dụng với nước ở nhiệt độ thường; Mg tác dụng với nước nóng', 'Cháy trong O₂, tác dụng với phi kim', 'Tác dụng với acid giải phóng H₂'],
  'kim loại': ['Tính khử: tác dụng với O₂, phi kim (Cl₂, S…)', 'Kim loại đứng trước H tác dụng với HCl, H₂SO₄ loãng giải phóng H₂', 'Tác dụng với HNO₃, H₂SO₄ đặc tạo sản phẩm khử (NO₂, NO, SO₂…), không tạo H₂', 'Kim loại mạnh hơn đẩy kim loại yếu hơn ra khỏi dung dịch muối'],
  'phi kim': ['Tác dụng với kim loại (tính oxi hóa)', 'Tác dụng với H₂', 'Tác dụng với O₂ tạo oxide (trừ O₂, halogen)'],
  halogen: ['Tính oxi hóa mạnh, giảm dần từ F₂ đến I₂', 'Tác dụng với kim loại tạo muối halide', 'Tác dụng với H₂ tạo hydrogen halide', 'Halogen mạnh đẩy halogen yếu ra khỏi dung dịch muối'],
  'oxide base': ['Tác dụng với acid tạo muối và nước', 'Oxide của kim loại kiềm, kiềm thổ tác dụng với nước tạo kiềm, với oxide acid tạo muối', 'Oxide của kim loại sau Al bị H₂, CO, C khử thành kim loại khi nung'],
  'oxide acid': ['Tác dụng với nước tạo acid (trừ SiO₂)', 'Tác dụng với dung dịch base tạo muối và nước', 'Tác dụng với oxide base tạo muối'],
  'oxide lưỡng tính': ['Tác dụng với cả dung dịch acid và dung dịch kiềm', 'Không tác dụng với nước'],
  'oxide trung tính': ['Không tác dụng với nước, acid, base ở điều kiện thường', 'Có tính khử (CO, NO)'],
  peroxide: ['Có liên kết –O–O–', 'Vừa có tính oxi hóa vừa có tính khử; dễ giải phóng O₂'],
  acid: ['Làm quỳ tím hóa đỏ', 'Tác dụng với kim loại đứng trước H, base, oxide base, muối (tạo kết tủa, khí hoặc acid yếu hơn)'],
  'acid yếu': ['Phân li không hoàn toàn trong nước', 'Bị acid mạnh hơn đẩy ra khỏi muối'],
  'base kiềm': ['Làm quỳ tím hóa xanh, phenolphthalein hóa hồng', 'Tác dụng với acid (trung hòa), oxide acid, dung dịch muối (tạo kết tủa hoặc khí NH₃)', 'Hòa tan kim loại, oxide, hydroxide lưỡng tính (Al, Zn…)'],
  'base không tan': ['Tác dụng với acid tạo muối và nước', 'Bị nhiệt phân thành oxide và nước', 'Không làm đổi màu chất chỉ thị'],
  'hydroxide lưỡng tính': ['Tan trong dung dịch acid', 'Tan trong dung dịch kiềm dư', 'Bị nhiệt phân thành oxide'],
  muối: ['Tác dụng với acid, base, muối khác (khi tạo kết tủa, khí hoặc chất điện li yếu)', 'Tác dụng với kim loại mạnh hơn (đẩy kim loại trong muối)', 'Một số muối bị nhiệt phân'],
  nước: ['Tác dụng với kim loại kiềm, kiềm thổ, oxide base tan, oxide acid', 'Bị điện phân thành H₂ và O₂'],
  'hợp chất khí': [],
  alkane: ['Phản ứng thế với halogen khi chiếu sáng', 'Phản ứng tách (cracking, tách H₂)', 'Cháy tỏa nhiều nhiệt', 'Không làm mất màu nước bromine, thuốc tím'],
  alkene: ['Phản ứng cộng H₂, Br₂ (mất màu nước bromine), HX, H₂O', 'Phản ứng trùng hợp', 'Làm mất màu thuốc tím', 'Cháy'],
  alkyne: ['Phản ứng cộng H₂, Br₂, HX, H₂O', 'Ank-1-in tạo kết tủa với AgNO₃/NH₃', 'Làm mất màu thuốc tím', 'Cháy'],
  arene: ['Dễ thế (halogen hóa có xúc tác Fe, nitro hóa có H₂SO₄ đặc)', 'Khó cộng (H₂/Ni, Cl₂/as)', 'Nhánh alkyl bị KMnO₄ oxi hóa khi đun'],
  'dẫn xuất halogen': ['Phản ứng thế nguyên tử halogen bằng nhóm –OH (đun với NaOH)', 'Phản ứng tách HX (KOH/alcohol, t°)'],
  alcohol: ['Tác dụng với kim loại kiềm giải phóng H₂', 'Tác dụng với acid (ester hóa), với HX', 'Tách nước tạo alkene hoặc ether', 'Oxi hóa bởi CuO tạo aldehyde/ketone', 'Alcohol đa chức có OH kề nhau hòa tan Cu(OH)₂'],
  phenol: ['Tính acid rất yếu: tác dụng với Na, NaOH', 'Thế nguyên tử H của vòng benzene (với nước bromine tạo kết tủa trắng)'],
  aldehyde: ['Tính khử: tráng bạc, khử Cu(OH)₂/NaOH tạo Cu₂O đỏ gạch, làm mất màu nước bromine', 'Tính oxi hóa: cộng H₂ tạo alcohol bậc một'],
  'carboxylic acid': ['Tính acid: làm quỳ tím hóa đỏ; tác dụng với kim loại trước H, base, oxide base, muối carbonate', 'Phản ứng ester hóa với alcohol'],
  ester: ['Thủy phân trong acid (thuận nghịch)', 'Thủy phân trong kiềm (xà phòng hóa, một chiều)'],
  'chất béo': ['Thủy phân trong acid tạo acid béo và glycerol', 'Xà phòng hóa tạo xà phòng và glycerol', 'Chất béo lỏng cộng H₂ thành chất béo rắn'],
  carbohydrate: ['Monosaccharide: tính chất alcohol đa chức (hòa tan Cu(OH)₂) và aldehyde (glucose tráng bạc)', 'Disaccharide, polysaccharide bị thủy phân trong acid'],
  amine: ['Tính base (amine no làm quỳ hóa xanh; aniline rất yếu)', 'Tác dụng với acid tạo muối', 'Aniline tác dụng với nước bromine tạo kết tủa trắng'],
  'amino acid': ['Tính lưỡng tính: tác dụng với acid và base', 'Phản ứng ester hóa nhóm –COOH', 'Phản ứng trùng ngưng tạo peptide, polymer'],
  'hợp chất hữu cơ': [],
};

/** Tính chất riêng của muối theo anion (nhận biết, nhiệt phân…). */
const ANION_PROPS: Record<string, string> = {
  Cl: 'Nhận biết ion Cl⁻ bằng AgNO₃: kết tủa trắng AgCl',
  Br: 'Nhận biết ion Br⁻ bằng AgNO₃: kết tủa vàng nhạt AgBr; bị Cl₂ oxi hóa thành Br₂',
  I: 'Nhận biết ion I⁻ bằng AgNO₃: kết tủa vàng AgI; bị Cl₂, Br₂, Fe³⁺ oxi hóa thành I₂',
  SO4: 'Nhận biết ion SO₄²⁻ bằng BaCl₂: kết tủa trắng BaSO₄ không tan trong acid',
  CO3: 'Tác dụng với acid sủi bọt CO₂; muối carbonate không tan bị nhiệt phân thành oxide + CO₂',
  HCO3: 'Lưỡng tính: tác dụng với acid (CO₂↑) và với kiềm; bị nhiệt phân',
  SO3: 'Tác dụng với acid mạnh giải phóng SO₂ mùi hắc',
  S: 'Tác dụng với acid mạnh giải phóng H₂S (trừ CuS, PbS, Ag₂S)',
  NO3: 'Bị nhiệt phân: muối của kim loại kiềm → nitrite + O₂; từ Mg đến Cu → oxide + NO₂ + O₂; sau Cu → kim loại + NO₂ + O₂',
  PO4: 'Nhận biết ion PO₄³⁻ bằng AgNO₃: kết tủa vàng Ag₃PO₄',
  OH: '',
};

export interface PropertyCard {
  title: string;
  physical: string[];
  chemical: string[];
  hazard?: string;
}

export function propertyCard(s: SubstanceData): PropertyCard {
  const physical: string[] = [];
  const st = {s: 'chất rắn', l: 'chất lỏng', g: 'chất khí', aq: 'thường dùng ở dạng dung dịch'}[s.state];
  physical.push(st);
  physical.push(s.state === 'aq' ? `dung dịch ${s.aqColor ?? s.color}` : `màu ${s.color}`);
  if (s.smell) physical.push(s.smell);
  if (s.soluble) physical.push(s.soluble === 'tan' ? 'tan trong nước' : s.soluble === 'ít' ? 'ít tan trong nước' : 'không tan trong nước');
  const chemical = [...(s.props ?? [])];
  if (s.cls === 'muối') {
    const an = ANIONS.find((a) => s.formula.endsWith(a.sym) || s.formula.endsWith(`(${a.sym})2`) || s.formula.endsWith(`(${a.sym})3`));
    if (an && ANION_PROPS[an.sym]) chemical.push(ANION_PROPS[an.sym]);
    if (s.formula.includes('NH4')) chemical.push('Muối ammonium tác dụng với kiềm (đun nóng) giải phóng NH₃ mùi khai');
  }
  for (const c of CLASS_PROPS[s.cls] ?? []) if (!chemical.includes(c)) chemical.push(c);
  return {title: `${s.name}${s.viName && s.viName !== s.name ? ` (${s.viName})` : ''}`, physical, chemical, hazard: s.hazard};
}
