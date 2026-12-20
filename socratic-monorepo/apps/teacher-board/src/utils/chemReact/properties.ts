/** Tính chất hóa học chung theo nhóm chất (SGK THPT) + thông tin vật lí của từng chất để hiện ở thẻ "Tính chất". */
import type {Cls, SubstanceData} from './substances';
import {ANIONS} from './substances';

export const CLASS_PROPS: Record<Cls, string[]> = {
  'kim loại kiềm': ['Tính khử rất mạnh', 'Tác dụng mạnh với nước ở nhiệt độ thường tạo kiềm và H₂', 'Cháy trong O₂, tác dụng với phi kim (Cl₂, S)', 'Tác dụng với axit rất mãnh liệt (nổ)', 'Trong dung dịch muối: tác dụng với nước trước'],
  'kim loại kiềm thổ': ['Tính khử mạnh', 'Ca, Ba tác dụng với nước ở nhiệt độ thường; Mg tác dụng với nước nóng', 'Cháy trong O₂, tác dụng với phi kim', 'Tác dụng với axit giải phóng H₂'],
  'kim loại': ['Tính khử: tác dụng với O₂, phi kim (Cl₂, S…)', 'Kim loại đứng trước H tác dụng với HCl, H₂SO₄ loãng giải phóng H₂', 'Tác dụng với HNO₃, H₂SO₄ đặc tạo sản phẩm khử (NO₂, NO, SO₂…), không tạo H₂', 'Kim loại mạnh hơn đẩy kim loại yếu hơn ra khỏi dung dịch muối'],
  'phi kim': ['Tác dụng với kim loại (tính oxi hóa)', 'Tác dụng với H₂', 'Tác dụng với O₂ tạo oxit (trừ O₂, halogen)'],
  halogen: ['Tính oxi hóa mạnh, giảm dần từ F₂ đến I₂', 'Tác dụng với kim loại tạo muối halogenua', 'Tác dụng với H₂ tạo hiđro halogenua', 'Halogen mạnh đẩy halogen yếu ra khỏi dung dịch muối'],
  'oxit bazơ': ['Tác dụng với axit tạo muối và nước', 'Oxit của kim loại kiềm, kiềm thổ tác dụng với nước tạo kiềm, với oxit axit tạo muối', 'Oxit của kim loại sau Al bị H₂, CO, C khử thành kim loại khi nung'],
  'oxit axit': ['Tác dụng với nước tạo axit (trừ SiO₂)', 'Tác dụng với dung dịch bazơ tạo muối và nước', 'Tác dụng với oxit bazơ tạo muối'],
  'oxit lưỡng tính': ['Tác dụng với cả dung dịch axit và dung dịch kiềm', 'Không tác dụng với nước'],
  'oxit trung tính': ['Không tác dụng với nước, axit, bazơ ở điều kiện thường', 'Có tính khử (CO, NO)'],
  peoxit: ['Có liên kết –O–O–', 'Vừa có tính oxi hóa vừa có tính khử; dễ giải phóng O₂'],
  axit: ['Làm quỳ tím hóa đỏ', 'Tác dụng với kim loại đứng trước H, bazơ, oxit bazơ, muối (tạo kết tủa, khí hoặc axit yếu hơn)'],
  'axit yếu': ['Phân li không hoàn toàn trong nước', 'Bị axit mạnh hơn đẩy ra khỏi muối'],
  'bazơ kiềm': ['Làm quỳ tím hóa xanh, phenolphtalein hóa hồng', 'Tác dụng với axit (trung hòa), oxit axit, dung dịch muối (tạo kết tủa hoặc khí NH₃)', 'Hòa tan kim loại, oxit, hiđroxit lưỡng tính (Al, Zn…)'],
  'bazơ không tan': ['Tác dụng với axit tạo muối và nước', 'Bị nhiệt phân thành oxit và nước', 'Không làm đổi màu chất chỉ thị'],
  'hiđroxit lưỡng tính': ['Tan trong dung dịch axit', 'Tan trong dung dịch kiềm dư', 'Bị nhiệt phân thành oxit'],
  muối: ['Tác dụng với axit, bazơ, muối khác (khi tạo kết tủa, khí hoặc chất điện li yếu)', 'Tác dụng với kim loại mạnh hơn (đẩy kim loại trong muối)', 'Một số muối bị nhiệt phân'],
  nước: ['Tác dụng với kim loại kiềm, kiềm thổ, oxit bazơ tan, oxit axit', 'Bị điện phân thành H₂ và O₂'],
  'hợp chất khí': [],
  ankan: ['Phản ứng thế với halogen khi chiếu sáng', 'Phản ứng tách (crackinh, tách H₂)', 'Cháy tỏa nhiều nhiệt', 'Không làm mất màu nước brom, thuốc tím'],
  anken: ['Phản ứng cộng H₂, Br₂ (mất màu nước brom), HX, H₂O', 'Phản ứng trùng hợp', 'Làm mất màu thuốc tím', 'Cháy'],
  ankin: ['Phản ứng cộng H₂, Br₂, HX, H₂O', 'Ank-1-in tạo kết tủa với AgNO₃/NH₃', 'Làm mất màu thuốc tím', 'Cháy'],
  aren: ['Dễ thế (halogen hóa có xúc tác Fe, nitro hóa có H₂SO₄ đặc)', 'Khó cộng (H₂/Ni, Cl₂/as)', 'Nhánh ankyl bị KMnO₄ oxi hóa khi đun'],
  'dẫn xuất halogen': ['Phản ứng thế nguyên tử halogen bằng nhóm –OH (đun với NaOH)', 'Phản ứng tách HX (KOH/ancol, t°)'],
  ancol: ['Tác dụng với kim loại kiềm giải phóng H₂', 'Tác dụng với axit (este hóa), với HX', 'Tách nước tạo anken hoặc ete', 'Oxi hóa bởi CuO tạo anđehit/xeton', 'Ancol đa chức có OH kề nhau hòa tan Cu(OH)₂'],
  phenol: ['Tính axit rất yếu: tác dụng với Na, NaOH', 'Thế nguyên tử H của vòng benzen (với nước brom tạo kết tủa trắng)'],
  anđehit: ['Tính khử: tráng bạc, khử Cu(OH)₂/NaOH tạo Cu₂O đỏ gạch, làm mất màu nước brom', 'Tính oxi hóa: cộng H₂ tạo ancol bậc một'],
  'axit cacboxylic': ['Tính axit: làm quỳ tím hóa đỏ; tác dụng với kim loại trước H, bazơ, oxit bazơ, muối cacbonat', 'Phản ứng este hóa với ancol'],
  este: ['Thủy phân trong axit (thuận nghịch)', 'Thủy phân trong kiềm (xà phòng hóa, một chiều)'],
  'chất béo': ['Thủy phân trong axit tạo axit béo và glixerol', 'Xà phòng hóa tạo xà phòng và glixerol', 'Chất béo lỏng cộng H₂ thành chất béo rắn'],
  cacbohiđrat: ['Monosaccarit: tính chất ancol đa chức (hòa tan Cu(OH)₂) và anđehit (glucozơ tráng bạc)', 'Đisaccarit, polisaccarit bị thủy phân trong axit'],
  amin: ['Tính bazơ (amin no làm quỳ hóa xanh; anilin rất yếu)', 'Tác dụng với axit tạo muối', 'Anilin tác dụng với nước brom tạo kết tủa trắng'],
  'amino axit': ['Tính lưỡng tính: tác dụng với axit và bazơ', 'Phản ứng este hóa nhóm –COOH', 'Phản ứng trùng ngưng tạo peptit, polime'],
  'hợp chất hữu cơ': [],
};

/** Tính chất riêng của muối theo anion (nhận biết, nhiệt phân…). */
const ANION_PROPS: Record<string, string> = {
  Cl: 'Nhận biết ion Cl⁻ bằng AgNO₃: kết tủa trắng AgCl',
  Br: 'Nhận biết ion Br⁻ bằng AgNO₃: kết tủa vàng nhạt AgBr; bị Cl₂ oxi hóa thành Br₂',
  I: 'Nhận biết ion I⁻ bằng AgNO₃: kết tủa vàng AgI; bị Cl₂, Br₂, Fe³⁺ oxi hóa thành I₂',
  SO4: 'Nhận biết ion SO₄²⁻ bằng BaCl₂: kết tủa trắng BaSO₄ không tan trong axit',
  CO3: 'Tác dụng với axit sủi bọt CO₂; muối cacbonat không tan bị nhiệt phân thành oxit + CO₂',
  HCO3: 'Lưỡng tính: tác dụng với axit (CO₂↑) và với kiềm; bị nhiệt phân',
  SO3: 'Tác dụng với axit mạnh giải phóng SO₂ mùi hắc',
  S: 'Tác dụng với axit mạnh giải phóng H₂S (trừ CuS, PbS, Ag₂S)',
  NO3: 'Bị nhiệt phân: muối của kim loại kiềm → nitrit + O₂; từ Mg đến Cu → oxit + NO₂ + O₂; sau Cu → kim loại + NO₂ + O₂',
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
    if (s.formula.includes('NH4')) chemical.push('Muối amoni tác dụng với kiềm (đun nóng) giải phóng NH₃ mùi khai');
  }
  for (const c of CLASS_PROPS[s.cls] ?? []) if (!chemical.includes(c)) chemical.push(c);
  return {title: `${s.name}${s.viName && s.viName !== s.name ? ` (${s.viName})` : ''}`, physical, chemical, hazard: s.hazard};
}
