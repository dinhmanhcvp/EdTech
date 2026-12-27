/**
 * Cơ sở dữ liệu chất cho bộ hoàn thành phương trình hóa học (bảng): tên (SGK 2018 + tên thường gọi), trạng thái ở điều kiện thường,
 * màu, mùi, tính tan, nhiệt tạo thành chuẩn ΔfH° (kJ/mol, theo trạng thái), nhóm chất và tính chất riêng.
 * Muối (cation × anion) được sinh tự động từ bảng ion + bảng tính tan; ΔfH° của muối tan trong nước = tổng ΔfH° các ion (aq).
 * Nguồn số liệu: bảng ΔfH° chuẩn ở 298 K (NBS/CRC), làm tròn 0,1 kJ/mol. Chất thiếu số liệu thì không tính ΔH, không đoán.
 */
export type Phase = 's' | 'l' | 'g' | 'aq';
export type Cls =
  | 'kim loại kiềm'
  | 'kim loại kiềm thổ'
  | 'kim loại'
  | 'phi kim'
  | 'halogen'
  | 'oxide base'
  | 'oxide acid'
  | 'oxide lưỡng tính'
  | 'oxide trung tính'
  | 'peroxide'
  | 'acid'
  | 'acid yếu'
  | 'base kiềm'
  | 'base không tan'
  | 'hydroxide lưỡng tính'
  | 'muối'
  | 'nước'
  | 'hợp chất khí'
  | 'alkane'
  | 'alkene'
  | 'alkyne'
  | 'arene'
  | 'dẫn xuất halogen'
  | 'alcohol'
  | 'phenol'
  | 'aldehyde'
  | 'carboxylic acid'
  | 'ester'
  | 'chất béo'
  | 'carbohydrate'
  | 'amine'
  | 'amino acid'
  | 'hợp chất hữu cơ';

export type Solubility = 'tan' | 'ít' | 'không';

export interface SubstanceData {
  formula: string;
  /** tên theo SGK 2018 (IUPAC) */
  name: string;
  /** tên thường gọi tiếng Việt để hiện kèm ("thuốc tím", "sắt"); tên phiên âm cũ không để ở đây mà để trong `aliases` */
  viName?: string;
  /** các cách gọi khác dùng để nhận chữ ("axit clohiđric", "thuốc tím") */
  aliases: string[];
  state: Phase;
  /** màu ở trạng thái thường (tên màu tiếng Việt, xem colors.ts) */
  color: string;
  /** màu khi tan trong nước (nếu khác màu chất rắn) */
  aqColor?: string;
  smell?: string;
  soluble?: Solubility;
  hf?: Partial<Record<Phase, number>>;
  cls: Cls;
  /** tính chất riêng (ngoài tính chất chung của nhóm) */
  props?: string[];
  hazard?: string;
}

type Extra = Partial<Pick<SubstanceData, 'aqColor' | 'smell' | 'soluble' | 'props' | 'hazard'>>;
const hfOf = (state: Phase, hf?: number | Partial<Record<Phase, number>>) => (hf == null ? undefined : typeof hf === 'number' ? {[state]: hf} : hf);
/** `vi`: "tên thường gọi|cách gọi khác…"; mở đầu bằng "|" = không có tên thường gọi, phần sau (cả tên cũ "natri", "axit clohiđric") chỉ để nhận chữ */
const S = (formula: string, name: string, vi: string, state: Phase, color: string, hf: number | Partial<Record<Phase, number>> | undefined, cls: Cls, extra: Extra = {}): SubstanceData => {
  const names = vi.split('|').map((x) => x.trim());
  return {formula, name, viName: names[0] || undefined, aliases: [name, ...names.filter(Boolean)], state, color, hf: hfOf(state, hf), cls, ...extra};
};

const MANUAL: SubstanceData[] = [
  // ---------------------------------------------------------------- kim loại
  S('Li', 'lithium', '|liti', 's', 'trắng bạc', 0, 'kim loại kiềm', {props: ['kim loại nhẹ nhất', 'cháy cho ngọn lửa màu đỏ tía']}),
  S('Na', 'sodium', '|natri', 's', 'trắng bạc', 0, 'kim loại kiềm', {props: ['mềm, cắt được bằng dao', 'bảo quản trong dầu hỏa', 'cháy cho ngọn lửa màu vàng'], hazard: 'phản ứng mãnh liệt với nước'}),
  S('K', 'potassium', '|kali', 's', 'trắng bạc', 0, 'kim loại kiềm', {props: ['mềm, hoạt động mạnh hơn sodium', 'cháy cho ngọn lửa màu tím'], hazard: 'phản ứng với nước có thể bốc cháy'}),
  S('Mg', 'magnesium', '|magie', 's', 'trắng bạc', 0, 'kim loại kiềm thổ', {props: ['cháy với ánh sáng trắng chói', 'cháy được cả trong khí CO₂', 'tác dụng chậm với nước nóng']}),
  S('Ca', 'calcium', '|canxi', 's', 'trắng bạc', 0, 'kim loại kiềm thổ', {props: ['tác dụng với nước ở nhiệt độ thường', 'ngọn lửa màu đỏ cam']}),
  S('Ba', 'barium', '|bari', 's', 'trắng bạc', 0, 'kim loại kiềm thổ', {props: ['tác dụng mạnh với nước', 'ngọn lửa màu lục nhạt'], hazard: 'hợp chất tan của barium độc'}),
  S('Al', 'aluminium', 'nhôm', 's', 'trắng bạc', 0, 'kim loại', {props: ['có lớp oxide Al₂O₃ bảo vệ', 'tan trong dung dịch kiềm giải phóng H₂', 'thụ động trong HNO₃ đặc nguội và H₂SO₄ đặc nguội', 'khử được iron oxide (phản ứng nhiệt nhôm)']}),
  S('Zn', 'zinc', 'kẽm', 's', 'trắng xám', 0, 'kim loại', {props: ['tan trong dung dịch kiềm giải phóng H₂ (Zn(OH)₂ lưỡng tính)']}),
  S('Fe', 'iron', 'sắt', 's', 'xám', 0, 'kim loại', {props: ['có hóa trị II và III', 'với HCl, H₂SO₄ loãng tạo muối sắt(II)', 'với Cl₂, HNO₃, H₂SO₄ đặc nóng tạo muối sắt(III)', 'thụ động trong HNO₃ đặc nguội và H₂SO₄ đặc nguội', 'bị nam châm hút']}),
  S('Cu', 'copper', 'đồng', 's', 'đỏ', 0, 'kim loại', {props: ['đứng sau H: không tác dụng với HCl, H₂SO₄ loãng', 'tan trong HNO₃ và H₂SO₄ đặc nóng', 'khử được ion Fe³⁺, Ag⁺']}),
  S('Ag', 'silver', 'bạc', 's', 'trắng bạc', 0, 'kim loại', {props: ['dẫn điện tốt nhất', 'tan trong HNO₃', 'hóa đen khi gặp H₂S trong không khí (Ag₂S)']}),
  S('Au', 'gold', 'kim loại vàng', 's', 'vàng', 0, 'kim loại', {props: ['chỉ tan trong nước cường toan (HNO₃ + 3HCl)']}),
  S('Pb', 'lead', 'chì', 's', 'xám', 0, 'kim loại', {props: ['với HCl, H₂SO₄ loãng tạo lớp muối ít tan nên dừng phản ứng'], hazard: 'độc'}),
  S('Sn', 'tin', 'thiếc', 's', 'trắng bạc', 0, 'kim loại'),
  S('Ni', 'nickel', '|niken', 's', 'trắng bạc', 0, 'kim loại'),
  S('Cr', 'chromium', '|crom', 's', 'trắng bạc', 0, 'kim loại', {props: ['cứng nhất trong các kim loại', 'với HCl tạo muối chromium(II), với Cl₂ tạo chromium(III)', 'thụ động trong HNO₃ đặc nguội']}),
  S('Mn', 'manganese', '|mangan', 's', 'trắng bạc', 0, 'kim loại'),
  S('Hg', 'mercury', 'thủy ngân', 'l', 'trắng bạc', 0, 'kim loại', {props: ['kim loại duy nhất ở thể lỏng', 'tác dụng với lưu huỳnh ở nhiệt độ thường (thu hồi thủy ngân rơi vãi)'], hazard: 'hơi thủy ngân rất độc'}),
  S('Pt', 'platinum', 'bạch kim|platin', 's', 'trắng bạc', 0, 'kim loại'),

  // ---------------------------------------------------------------- phi kim
  S('H2', 'hydrogen', '|hiđro|khí hiđro|hidro|khí hidro|khí hydrogen', 'g', 'không màu', 0, 'phi kim', {props: ['khí nhẹ nhất', 'cháy với ngọn lửa xanh nhạt', 'hỗn hợp với O₂ tỉ lệ 2:1 nổ mạnh', 'khử được oxide của kim loại đứng sau Al']}),
  S('O2', 'oxygen', '|oxi|khí oxi|oxy|khí oxygen', 'g', 'không màu', 0, 'phi kim', {props: ['duy trì sự cháy: que đóm còn tàn đỏ bùng cháy', 'oxi hóa hầu hết kim loại (trừ Au, Pt) và phi kim'], soluble: 'ít'}),
  S('O3', 'ozone', '|ozon', 'g', 'xanh lam', 142.7, 'phi kim', {smell: 'mùi đặc trưng', props: ['tính oxi hóa mạnh hơn O₂', 'oxi hóa Ag, KI ở nhiệt độ thường']}),
  S('N2', 'nitrogen', '|nitơ|khí nitơ|nito|khí nitrogen', 'g', 'không màu', 0, 'phi kim', {props: ['khá trơ ở nhiệt độ thường (liên kết ba bền)', 'tác dụng với H₂ (xúc tác, t°, p) và O₂ (tia lửa điện)'], soluble: 'ít'}),
  S('F2', 'fluorine', '|flo', 'g', 'lục nhạt', 0, 'halogen', {props: ['phi kim mạnh nhất', 'đẩy oxygen ra khỏi nước'], hazard: 'rất độc'}),
  S('Cl2', 'chlorine', '|clo|khí clo|khí chlorine', 'g', 'vàng lục', 0, 'halogen', {smell: 'mùi xốc', hazard: 'độc', props: ['tính oxi hóa mạnh', 'tác dụng với kim loại tạo muối hóa trị cao nhất', 'đẩy Br₂, I₂ khỏi muối', 'với nước tạo HCl và HClO (tẩy màu)', 'với NaOH tạo nước Gia-ven']}),
  S('Br2', 'bromine', '|brom|nước brom|nước bromine', 'l', 'nâu đỏ', 0, 'halogen', {aqColor: 'da cam', smell: 'mùi xốc', hazard: 'độc, gây bỏng', props: ['nước bromine màu da cam, bị mất màu bởi alkene, alkyne, SO₂, phenol, aniline']}),
  S('I2', 'iodine', '|iot', 's', 'tím đen', 0, 'halogen', {aqColor: 'vàng nâu', props: ['thăng hoa tạo hơi màu tím', 'làm hồ tinh bột hóa xanh tím'], soluble: 'ít'}),
  S('S', 'sulfur', 'lưu huỳnh|luu huynh', 's', 'vàng', 0, 'phi kim', {soluble: 'không', props: ['vừa có tính oxi hóa (với kim loại, H₂) vừa có tính khử (với O₂, chất oxi hóa mạnh)', 'cháy với ngọn lửa xanh nhạt']}),
  S('P', 'phosphorus', '|photpho|phốtpho|photpho đỏ|phosphorus đỏ', 's', 'đỏ', 0, 'phi kim', {soluble: 'không', props: ['phosphorus trắng tự bốc cháy trong không khí, phát quang', 'cháy tạo khói trắng P₂O₅']}),
  S('C', 'carbon', '|cacbon|than cốc|than gỗ|than đá', 's', 'đen', 0, 'phi kim', {soluble: 'không', props: ['tính khử là chủ yếu: khử oxide kim loại', 'cháy tạo CO₂ (đủ oxygen) hoặc CO (thiếu oxygen)']}),
  S('Si', 'silicon', '|silic', 's', 'xám', 0, 'phi kim', {soluble: 'không', props: ['tan trong dung dịch kiềm giải phóng H₂']}),

  // ---------------------------------------------------------------- nước, oxide
  S('H2O', 'water', 'nước', 'l', 'không màu', {l: -285.8, g: -241.8}, 'nước'),
  S('H2O2', 'hydrogen peroxide', 'nước oxi già|hiđro peoxit|oxi già', 'l', 'không màu', -187.8, 'peroxide', {props: ['phân hủy thành H₂O và O₂, xúc tác MnO₂', 'vừa có tính oxi hóa vừa có tính khử']}),
  S('CO', 'carbon monoxide', '|cacbon monooxit|khí than', 'g', 'không màu', -110.5, 'oxide trung tính', {hazard: 'rất độc, không mùi', props: ['cháy với ngọn lửa màu xanh', 'khử oxide kim loại ở nhiệt độ cao (luyện gang)']}),
  S('CO2', 'carbon dioxide', '|cacbon đioxit|khí cacbonic|cacbonic|khí carbon dioxide', 'g', 'không màu', -393.5, 'oxide acid', {props: ['làm vẩn đục nước vôi trong', 'không duy trì sự cháy (trừ Mg cháy được trong CO₂)', 'nặng hơn không khí']}),
  S('SO2', 'sulfur dioxide', '|lưu huỳnh đioxit|khí sunfurơ|sunfurơ', 'g', 'không màu', -296.8, 'oxide acid', {smell: 'mùi hắc', hazard: 'độc', props: ['làm mất màu nước bromine và dung dịch thuốc tím (tính khử)', 'oxi hóa H₂S thành S (tính oxi hóa)', 'làm vẩn đục nước vôi trong']}),
  S('SO3', 'sulfur trioxide', '|lưu huỳnh trioxit', 'l', 'không màu', {l: -441.0, g: -395.7}, 'oxide acid', {props: ['tan mạnh trong nước tạo H₂SO₄, tỏa nhiều nhiệt']}),
  S('NO', 'nitrogen monoxide', '|nitơ monooxit', 'g', 'không màu', 90.3, 'oxide trung tính', {props: ['hóa nâu ngay trong không khí (tạo NO₂)']}),
  S('NO2', 'nitrogen dioxide', '|nitơ đioxit', 'g', 'nâu đỏ', 33.2, 'oxide acid', {smell: 'mùi hắc', hazard: 'rất độc', props: ['dimer hóa thành N₂O₄ không màu khi làm lạnh', 'với nước và O₂ tạo HNO₃']}),
  S('N2O', 'dinitrogen monoxide', 'khí cười|đinitơ oxit|dinitrogen oxide', 'g', 'không màu', 82.1, 'oxide trung tính'),
  S('N2O5', 'dinitrogen pentoxide', '|đinitơ pentaoxit', 's', 'trắng', -43.1, 'oxide acid'),
  S('P2O5', 'diphosphorus pentoxide', '|điphotpho pentaoxit', 's', 'trắng', -1492.0, 'oxide acid', {props: ['háo nước mạnh, dùng làm khô khí']}),
  S('SiO2', 'silicon dioxide', 'thạch anh|silic đioxit', 's', 'trắng', -910.7, 'oxide acid', {soluble: 'không', props: ['tan trong kiềm nóng chảy', 'tan trong HF (khắc thủy tinh)']}),
  S('Li2O', 'lithium oxide', '|liti oxit', 's', 'trắng', -597.9, 'oxide base'),
  S('Na2O', 'sodium oxide', '|natri oxit', 's', 'trắng', -414.2, 'oxide base'),
  S('Na2O2', 'sodium peroxide', '|natri peoxit', 's', 'vàng nhạt', -510.9, 'peroxide', {props: ['tác dụng với nước giải phóng O₂']}),
  S('K2O', 'potassium oxide', '|kali oxit', 's', 'trắng', -361.5, 'oxide base'),
  S('MgO', 'magnesium oxide', '|magie oxit', 's', 'trắng', -601.6, 'oxide base', {soluble: 'không'}),
  S('CaO', 'calcium oxide', 'vôi sống|canxi oxit', 's', 'trắng', -635.1, 'oxide base', {props: ['tác dụng mạnh với nước, tỏa nhiều nhiệt (tôi vôi)', 'hút ẩm, dùng làm khô khí NH₃']}),
  S('BaO', 'barium oxide', '|bari oxit', 's', 'trắng', -548.0, 'oxide base'),
  S('Al2O3', 'aluminium oxide', '|nhôm oxit|corinđon', 's', 'trắng', -1675.7, 'oxide lưỡng tính', {soluble: 'không', props: ['rất bền, nóng chảy ở 2050 °C', 'tan được trong acid và trong kiềm']}),
  S('ZnO', 'zinc oxide', '|kẽm oxit', 's', 'trắng', -350.5, 'oxide lưỡng tính', {soluble: 'không'}),
  S('FeO', 'iron(II) oxide', '|sắt(II) oxit', 's', 'đen', -272.0, 'oxide base', {soluble: 'không', props: ['có tính khử: với HNO₃, H₂SO₄ đặc tạo muối sắt(III)']}),
  S('Fe2O3', 'iron(III) oxide', 'gỉ sắt|sắt(III) oxit|quặng hematit|quặng hematite', 's', 'nâu đỏ', -824.2, 'oxide base', {soluble: 'không'}),
  S('Fe3O4', 'iron(II,III) oxide', 'oxide sắt từ|oxit sắt từ|sắt từ oxit|quặng manhetit|sắt từ oxide|quặng magnetite', 's', 'đen', -1118.4, 'oxide base', {soluble: 'không', props: ['có từ tính', 'với HCl tạo hỗn hợp muối sắt(II) và sắt(III)']}),
  S('CuO', 'copper(II) oxide', '|đồng(II) oxit', 's', 'đen', -157.3, 'oxide base', {soluble: 'không', props: ['bị H₂, CO, C, NH₃ khử thành Cu màu đỏ khi đun nóng']}),
  S('Cu2O', 'copper(I) oxide', '|đồng(I) oxit', 's', 'đỏ gạch', -168.6, 'oxide base', {soluble: 'không'}),
  S('Ag2O', 'silver oxide', '|bạc oxit', 's', 'nâu đen', -31.1, 'oxide base', {soluble: 'không'}),
  S('HgO', 'mercury(II) oxide', '|thủy ngân(II) oxit', 's', 'đỏ', -90.8, 'oxide base', {soluble: 'không'}),
  S('PbO', 'lead(II) oxide', '|chì(II) oxit', 's', 'vàng', -219.0, 'oxide lưỡng tính', {soluble: 'không'}),
  S('MnO2', 'manganese dioxide', '|mangan đioxit', 's', 'đen', -520.0, 'oxide lưỡng tính', {soluble: 'không', props: ['xúc tác phân hủy H₂O₂, KClO₃', 'oxi hóa HCl đặc thành Cl₂']}),
  S('Cr2O3', 'chromium(III) oxide', '|crom(III) oxit', 's', 'lục thẫm', -1139.7, 'oxide lưỡng tính', {soluble: 'không'}),
  S('CrO3', 'chromium(VI) oxide', '|crom(VI) oxit|crom trioxit|chromium trioxide', 's', 'đỏ thẫm', -589.5, 'oxide acid', {props: ['tính oxi hóa rất mạnh: làm bốc cháy alcohol, S, P', 'tan trong nước tạo chromic acid']}),

  // ---------------------------------------------------------------- acid
  S('HCl', 'hydrochloric acid', '|axit clohiđric|axit clohidric|axit HCl|hiđro clorua|acid HCl|hydrogen chloride', 'aq', 'không màu', {aq: -167.2, g: -92.3}, 'acid', {smell: 'HCl đặc bốc khói, mùi xốc', props: ['acid mạnh', 'tính khử của Cl⁻: với MnO₂, KMnO₄ tạo Cl₂', 'nhận biết bằng AgNO₃ (kết tủa trắng AgCl)']}),
  S('HBr', 'hydrobromic acid', '|axit bromhiđric', 'aq', 'không màu', {aq: -121.6, g: -36.3}, 'acid'),
  S('HI', 'hydroiodic acid', '|axit iothiđric', 'aq', 'không màu', {aq: -55.2, g: 26.5}, 'acid'),
  S('HF', 'hydrofluoric acid', '|axit flohiđric', 'aq', 'không màu', {aq: -332.6, g: -273.3}, 'acid yếu', {props: ['ăn mòn thủy tinh (tác dụng với SiO₂)'], hazard: 'rất độc, gây bỏng sâu'}),
  S('HClO', 'hypochlorous acid', '|axit hipoclorơ', 'aq', 'không màu', -120.9, 'acid yếu', {props: ['tính oxi hóa mạnh, tẩy màu, sát trùng']}),
  S('H2SO4', 'sulfuric acid', '|axit sunfuric|axit sunfuric loãng|axit sunfuric đặc|sulfuric acid loãng|sulfuric acid đặc', 'aq', 'không màu', {aq: -909.3, l: -814.0}, 'acid', {props: ['loãng: acid mạnh hai nấc', 'đặc: háo nước (hóa than đường, giấy), oxi hóa mạnh (tác dụng với Cu, C, S; sản phẩm khử SO₂)', 'đặc nguội làm thụ động Al, Fe, Cr', 'pha loãng: rót từ từ acid vào nước, không làm ngược lại'], hazard: 'gây bỏng nặng'}),
  S('H2SO3', 'sulfurous acid', '|axit sunfurơ', 'aq', 'không màu', -608.8, 'acid yếu', {props: ['không bền, phân hủy thành SO₂ và H₂O']}),
  S('HNO3', 'nitric acid', '|axit nitric|axit nitric đặc|axit nitric loãng|nitric acid đặc|nitric acid loãng', 'aq', 'không màu', {aq: -205.0, l: -174.1}, 'acid', {props: ['acid mạnh', 'oxi hóa mạnh: tác dụng với hầu hết kim loại (trừ Au, Pt) không giải phóng H₂', 'sản phẩm khử: đặc → NO₂ (nâu đỏ), loãng → NO (hóa nâu trong không khí), rất loãng với kim loại mạnh → N₂O, N₂, NH₄NO₃', 'đặc nguội làm thụ động Al, Fe, Cr'], hazard: 'gây bỏng, bốc khói độc'}),
  S('H3PO4', 'phosphoric acid', '|axit photphoric', 'aq', 'không màu', {aq: -1277.4, s: -1284.4}, 'acid', {props: ['acid ba nấc, độ mạnh trung bình, không có tính oxi hóa']}),
  S('H2CO3', 'carbonic acid', '|axit cacbonic', 'aq', 'không màu', -699.7, 'acid yếu', {props: ['rất yếu và không bền: phân hủy thành CO₂ và H₂O']}),
  S('H2S', 'hydrogen sulfide', '|hiđro sunfua|khí hiđro sunfua|axit sunfuhiđric|khí hydrogen sulfide|hydrosulfuric acid', 'g', 'không màu', -20.6, 'acid yếu', {smell: 'mùi trứng thối', hazard: 'rất độc', props: ['tính khử mạnh', 'tạo kết tủa đen với Cu²⁺, Pb²⁺, Ag⁺']}),
  S('H2SiO3', 'silicic acid', '|axit silixic', 's', 'keo trắng', -1188.7, 'acid yếu', {soluble: 'không', props: ['kết tủa keo, yếu hơn cả carbonic acid']}),
  S('HNO2', 'nitrous acid', '|axit nitrơ', 'aq', 'không màu', -119.2, 'acid yếu'),

  // ---------------------------------------------------------------- base (hydroxide sinh tự động ở dưới), khí NH₃
  S('NH3', 'ammonia', '|amoniac|khí amoniac|khí ammonia', 'g', 'không màu', {g: -45.9, aq: -80.3}, 'hợp chất khí', {smell: 'mùi khai', props: ['tan rất nhiều trong nước (thí nghiệm đài phun), dung dịch có tính base yếu: quỳ tím hóa xanh', 'tác dụng với HCl tạo khói trắng NH₄Cl', 'tính khử: cháy trong O₂, khử CuO', 'tạo phức tan màu xanh thẫm với Cu²⁺ khi dư']}),

  // ---------------------------------------------------------------- muối riêng (không sinh từ bảng ion)
  S('KMnO4', 'potassium permanganate', 'thuốc tím|kali pemanganat', 's', 'tím đen', {s: -837.2, aq: -793.8}, 'muối', {aqColor: 'tím', soluble: 'tan', props: ['tính oxi hóa rất mạnh, dung dịch màu tím', 'nhiệt phân giải phóng O₂', 'bị mất màu bởi SO₂, H₂O₂, Fe²⁺, alkene, alkyne', 'với HCl đặc tạo Cl₂']}),
  S('K2MnO4', 'potassium manganate', '|kali manganat|potassium manganat', 's', 'lục thẫm', undefined, 'muối', {aqColor: 'xanh lục', soluble: 'tan'}),
  S('KClO3', 'potassium chlorate', '|kali clorat', 's', 'trắng', {s: -397.7, aq: -356.4}, 'muối', {soluble: 'tan', props: ['nhiệt phân (xúc tác MnO₂) giải phóng O₂', 'trộn với chất dễ cháy dễ gây nổ (thuốc pháo, đầu que diêm)']}),
  S('KClO', 'potassium hypochlorite', '|kali hipoclorit', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('NaClO', 'sodium hypochlorite', 'nước gia-ven|natri hipoclorit|nước javel', 'aq', 'không màu', -347.0, 'muối', {soluble: 'tan', props: ['tính oxi hóa mạnh: tẩy màu, sát trùng']}),
  S('CaOCl2', 'calcium oxychloride', '|clorua vôi|chloride vôi', 's', 'trắng', undefined, 'muối', {smell: 'mùi chlorine', props: ['tính oxi hóa mạnh, dùng tẩy trắng, sát trùng']}),
  S('K2Cr2O7', 'potassium dichromate', '|kali đicromat', 's', 'da cam', {s: -2061.5}, 'muối', {aqColor: 'da cam', soluble: 'tan', props: ['tính oxi hóa mạnh trong môi trường acid (Cr⁺⁶ → Cr⁺³ màu xanh lục)', 'thêm kiềm chuyển thành chromate màu vàng']}),
  S('K2CrO4', 'potassium chromate', '|kali cromat', 's', 'vàng', -1403.7, 'muối', {aqColor: 'vàng', soluble: 'tan', props: ['thêm acid chuyển thành dichromate màu da cam']}),
  S('(NH4)2Cr2O7', 'ammonium dichromate', '|amoni đicromat', 's', 'da cam', -1806.7, 'muối', {soluble: 'tan', props: ['nhiệt phân mãnh liệt ("núi lửa") tạo Cr₂O₃ màu lục']}),
  S('NaCrO2', 'sodium chromite', '|natri cromit', 'aq', 'xanh lục', undefined, 'muối', {soluble: 'tan'}),
  S('Cr2(SO4)3', 'chromium(III) sulfate', '|crom(III) sunfat', 'aq', 'xanh lục', undefined, 'muối', {soluble: 'tan'}),
  S('CrCl2', 'chromium(II) chloride', '|crom(II) clorua', 'aq', 'xanh lam', undefined, 'muối', {soluble: 'tan'}),
  S('NaAlO2', 'sodium aluminate', '|natri aluminat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['SGK mới viết dạng phức Na[Al(OH)₄]', 'sục CO₂ hoặc thêm acid vừa đủ tạo lại kết tủa keo Al(OH)₃']}),
  S('Na2ZnO2', 'sodium zincate', '|natri zincat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['SGK mới viết dạng phức Na₂[Zn(OH)₄]']}),
  S('Na2SiO3', 'sodium silicate', 'thủy tinh lỏng|natri silicat', 'aq', 'không màu', -1554.9, 'muối', {soluble: 'tan', props: ['dung dịch đặc gọi là thủy tinh lỏng', 'với acid (kể cả CO₂) tạo kết tủa keo H₂SiO₃']}),
  S('SiF4', 'silicon tetrafluoride', '|silic tetraflorua', 'g', 'không màu', -1615.0, 'hợp chất khí'),
  S('NaHSO4', 'sodium hydrogensulfate', '|natri hiđrosunfat', 's', 'trắng', {s: -1125.5}, 'muối', {soluble: 'tan'}),
  S('Fe(SCN)3', 'iron(III) thiocyanate', '|sắt(III) thioxianat', 'aq', 'đỏ máu', undefined, 'muối', {soluble: 'tan', props: ['màu đỏ máu dùng nhận biết ion Fe³⁺']}),
  S('KSCN', 'potassium thiocyanate', '|kali thioxianat|potassium thioxianat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['thuốc thử nhận biết Fe³⁺ (màu đỏ máu)']}),
  S('Mg3N2', 'magnesium nitride', '|magie nitrua', 's', 'vàng lục', -461.1, 'muối', {soluble: 'không'}),
  S('Al2S3', 'aluminium sulfide', '|nhôm sunfua', 's', 'vàng nhạt', -724.0, 'muối', {props: ['bị nước phân hủy hoàn toàn thành Al(OH)₃ và H₂S']}),
  S('Cu2S', 'copper(I) sulfide', '|đồng(I) sunfua', 's', 'đen', -79.5, 'muối', {soluble: 'không'}),
  S('HgS', 'mercury(II) sulfide', '|thủy ngân(II) sunfua', 's', 'đen', -58.2, 'muối', {soluble: 'không'}),
  S('FeS2', 'iron disulfide', 'quặng pyrite|pirit sắt|quặng pirit|pyrite sắt', 's', 'vàng', -178.2, 'muối', {soluble: 'không', props: ['ánh kim vàng ("vàng của kẻ ngốc")', 'đốt trong không khí tạo Fe₂O₃ và SO₂ (sản xuất H₂SO₄)']}),
  S('CaC2', 'calcium carbide', 'đất đèn|canxi cacbua', 's', 'xám đen', -59.8, 'muối', {props: ['tác dụng với nước giải phóng acetylene C₂H₂']}),
  S('Al4C3', 'aluminium carbide', '|nhôm cacbua', 's', 'vàng', -208.8, 'muối', {props: ['tác dụng với nước giải phóng methane CH₄']}),
  S('C2Ag2', 'silver acetylide', '|bạc axetilua', 's', 'vàng nhạt', undefined, 'muối', {soluble: 'không', props: ['kết tủa vàng nhạt, dùng nhận biết ank-1-in'], hazard: 'khô dễ nổ'}),
  S('PCl3', 'phosphorus trichloride', '|photpho triclorua', 'l', 'không màu', -319.7, 'hợp chất khí'),
  S('PCl5', 'phosphorus pentachloride', '|photpho pentaclorua', 's', 'trắng', -443.5, 'hợp chất khí'),
  S('SF6', 'sulfur hexafluoride', '|lưu huỳnh hexaflorua', 'g', 'không màu', -1220.5, 'hợp chất khí'),
  S('Ca(ClO)2', 'calcium hypochlorite', '|canxi hipoclorit', 's', 'trắng', undefined, 'muối'),

  // ---------------------------------------------------------------- hữu cơ
  S('CH4', 'methane', '|metan|khí metan|khí thiên nhiên|khí bùn ao|khí methane', 'g', 'không màu', -74.8, 'alkane', {props: ['cháy với ngọn lửa xanh, tỏa nhiều nhiệt', 'thế với Cl₂ khi chiếu sáng', 'không làm mất màu nước bromine']}),
  S('C2H6', 'ethane', '|etan', 'g', 'không màu', -84.7, 'alkane'),
  S('C3H8', 'propane', '|propan', 'g', 'không màu', -103.8, 'alkane', {props: ['thành phần chính của khí đốt hóa lỏng (gas)']}),
  S('C4H10', 'butane', '|butan', 'g', 'không màu', -125.6, 'alkane', {props: ['cracking tạo alkane và alkene nhỏ hơn']}),
  S('C6H12', 'cyclohexane', '|xiclohexan', 'l', 'không màu', -156.4, 'alkane'),
  S('C2H4', 'ethylene', '|etilen|eten', 'g', 'không màu', 52.4, 'alkene', {props: ['làm mất màu nước bromine và dung dịch thuốc tím', 'cộng H₂, HX, H₂O', 'trùng hợp tạo polyethylene (PE)', 'kích thích quả mau chín']}),
  S('C3H6', 'propene', '|propilen|propen', 'g', 'không màu', 20.0, 'alkene', {props: ['cộng HX theo quy tắc Markovnikov']}),
  S('C2H2', 'acetylene', '|axetilen|etin|ethyne', 'g', 'không màu', 226.7, 'alkyne', {props: ['cháy với ngọn lửa sáng, rất nóng (đèn xì oxygen – acetylene ~3000 °C)', 'làm mất màu nước bromine, thuốc tím', 'tạo kết tủa vàng nhạt với AgNO₃/NH₃ (nhận biết ank-1-in)']}),
  S('C6H6', 'benzene', '|benzen', 'l', 'không màu', 49.1, 'arene', {smell: 'mùi thơm đặc trưng', hazard: 'độc, gây ung thư', props: ['dễ thế (Br₂ có xúc tác Fe, HNO₃ có H₂SO₄ đặc), khó cộng', 'không làm mất màu nước bromine và thuốc tím']}),
  S('C6H5CH3', 'toluene', '|toluen', 'l', 'không màu', 12.4, 'arene', {props: ['làm mất màu thuốc tím khi đun nóng (oxi hóa nhánh)']}),
  S('C6H5Br', 'bromobenzene', '|brombenzen', 'l', 'không màu', 60.9, 'dẫn xuất halogen'),
  S('C6H5NO2', 'nitrobenzene', '|nitrobenzen', 'l', 'vàng nhạt', 12.5, 'hợp chất hữu cơ', {smell: 'mùi hạnh nhân'}),
  S('C6H6Cl6', 'hexachlorocyclohexane', '|hexacloran|thuốc trừ sâu 666', 's', 'trắng', undefined, 'dẫn xuất halogen'),
  S('C6H5CH2Br', 'benzyl bromide', '|benzyl bromua', 'l', 'không màu', undefined, 'dẫn xuất halogen'),
  S('C6H5COOK', 'potassium benzoate', '|kali benzoat', 'aq', 'không màu', undefined, 'muối'),
  S('CH3Cl', 'chloromethane', '|metyl clorua|clometan|methyl chloride', 'g', 'không màu', -81.9, 'dẫn xuất halogen'),
  S('CH2Cl2', 'dichloromethane', '|điclometan|diclometan', 'l', 'không màu', -124.2, 'dẫn xuất halogen'),
  S('C2H5Cl', 'chloroethane', '|etyl clorua|cloetan|ethyl chloride', 'g', 'không màu', -112.1, 'dẫn xuất halogen'),
  S('C2H5Br', 'bromoethane', '|etyl bromua|brometan|ethyl bromide', 'l', 'không màu', -90.5, 'dẫn xuất halogen'),
  S('C2H4Br2', '1,2-dibromoethane', '|1,2-đibrometan|1,2-dibrometan', 'l', 'không màu', -81.0, 'dẫn xuất halogen'),
  S('C2H2Br4', '1,1,2,2-tetrabromoethane', '|1,1,2,2-tetrabrometan', 'l', 'không màu', undefined, 'dẫn xuất halogen'),
  S('C2H3Cl', 'vinyl chloride', '|vinyl clorua', 'g', 'không màu', 37.3, 'dẫn xuất halogen', {props: ['trùng hợp tạo PVC']}),
  S('C3H6Br2', '1,2-dibromopropane', '|1,2-đibrompropan|1,2-dibrompropan', 'l', 'không màu', undefined, 'dẫn xuất halogen'),
  S('CH3CHBrCH3', '2-bromopropane', '|2-brompropan', 'l', 'không màu', -99.4, 'dẫn xuất halogen'),
  S('CH3CHClCH3', '2-chloropropane', '|2-clopropan', 'l', 'không màu', -146.3, 'dẫn xuất halogen'),
  S('CH3OH', 'methanol', '|metanol|ancol metylic|rượu metylic|alcohol metylic', 'l', 'không màu', -239.2, 'alcohol', {hazard: 'rất độc: gây mù, tử vong'}),
  S('C2H5OH', 'ethanol', 'cồn|etanol|ancol etylic|rượu etylic|ethyl alcohol', 'l', 'không màu', -277.7, 'alcohol', {smell: 'mùi đặc trưng', props: ['tác dụng với Na giải phóng H₂', 'cháy với ngọn lửa màu xanh nhạt', 'oxi hóa bởi CuO tạo aldehyde', 'tách nước (H₂SO₄ đặc, 170 °C) tạo ethylene', 'lên men giấm tạo acetic acid', 'không làm đổi màu quỳ tím']}),
  S('CH3CH(OH)CH3', 'propan-2-ol', '|ancol isopropylic|propan-2-ol|alcohol isopropylic', 'l', 'không màu', -318.1, 'alcohol'),
  S('C2H4(OH)2', 'ethylene glycol', '|etylen glicol|etan-1,2-điol|ethylene glicol|ethane-1,2-điol', 'l', 'không màu', -460.0, 'alcohol', {props: ['hòa tan Cu(OH)₂ tạo dung dịch xanh lam']}),
  S('C3H5(OH)3', 'glycerol', '|glixerol|glyxerol|glixerin|glycerine', 'l', 'không màu', -668.5, 'alcohol', {props: ['hòa tan Cu(OH)₂ tạo dung dịch xanh lam (nhận biết alcohol đa chức có nhóm OH kề nhau)']}),
  S('(C3H7O3)2Cu', 'copper(II) glycerate', '|đồng(II) glixerat|phức đồng glixerat', 'aq', 'xanh lam', undefined, 'muối'),
  S('C2H5ONa', 'sodium ethoxide', '|natri etylat', 's', 'trắng', undefined, 'muối'),
  S('C2H5OC2H5', 'diethyl ether', '|đietyl ete', 'l', 'không màu', -279.5, 'hợp chất hữu cơ'),
  S('C6H5OH', 'phenol', '|phenol|axit phenic|acid phenic', 's', 'trắng', -165.0, 'phenol', {soluble: 'ít', hazard: 'độc, gây bỏng', props: ['tính acid rất yếu: tác dụng với NaOH, không làm đổi màu quỳ tím', 'với nước bromine tạo kết tủa trắng 2,4,6-tribromophenol', 'để lâu trong không khí hóa hồng']}),
  S('C6H5ONa', 'sodium phenoxide', '|natri phenolat|sodium phenolate', 'aq', 'không màu', undefined, 'muối'),
  S('C6H2Br3OH', '2,4,6-tribromophenol', '|2,4,6-tribromphenol', 's', 'trắng', undefined, 'phenol', {soluble: 'không'}),
  S('HCHO', 'formaldehyde', '|anđehit fomic|fomanđehit|metanal|fomalin|aldehyde fomic', 'g', 'không màu', -108.6, 'aldehyde', {smell: 'mùi xốc', props: ['tráng bạc (1 mol HCHO cho 4 mol Ag)', 'dung dịch 37–40% là fomalin dùng ngâm mẫu vật']}),
  S('CH3CHO', 'acetaldehyde', '|anđehit axetic|axetanđehit|etanal|aldehyde axetic', 'l', 'không màu', -192.2, 'aldehyde', {props: ['tráng bạc với AgNO₃/NH₃', 'khử Cu(OH)₂/NaOH tạo kết tủa đỏ gạch Cu₂O khi đun nóng', 'làm mất màu nước bromine', 'cộng H₂ tạo alcohol bậc một']}),
  S('HCOOH', 'formic acid', '|axit fomic|axit metanoic|methanoic acid', 'l', 'không màu', -425.0, 'carboxylic acid', {props: ['có nhóm –CHO nên tráng bạc được']}),
  S('CH3COOH', 'acetic acid', '|axit axetic|giấm ăn|axit etanoic|ethanoic acid', 'l', 'không màu', {l: -484.5, aq: -486.0}, 'carboxylic acid', {smell: 'mùi chua (giấm)', props: ['acid yếu: làm quỳ tím hóa đỏ', 'tác dụng với kim loại trước H, base, oxide base, muối carbonate', 'ester hóa với alcohol (H₂SO₄ đặc, t°)']}),
  S('CH3COOC2H5', 'ethyl acetate', '|etyl axetat', 'l', 'không màu', -479.3, 'ester', {smell: 'mùi thơm trái cây', soluble: 'ít', props: ['thủy phân trong acid (thuận nghịch) và trong kiềm (xà phòng hóa, một chiều)', 'nhẹ hơn nước, nổi thành lớp']}),
  S('HCOOCH3', 'methyl formate', '|metyl fomat|methyl fomat', 'l', 'không màu', -386.1, 'ester', {props: ['có nhóm –CHO nên tráng bạc được']}),
  S('(C17H35COO)3C3H5', 'tristearin', '|tristearin|chất béo no', 's', 'trắng', undefined, 'chất béo', {soluble: 'không', props: ['xà phòng hóa bằng NaOH tạo xà phòng và glycerol']}),
  S('(C17H33COO)3C3H5', 'triolein', '|triolein|dầu thực vật|chất béo không no', 'l', 'vàng nhạt', undefined, 'chất béo', {soluble: 'không', props: ['cộng H₂ (Ni, t°) thành chất béo rắn (bơ nhân tạo)']}),
  S('(C15H31COO)3C3H5', 'tripalmitin', '|tripanmitin', 's', 'trắng', undefined, 'chất béo', {soluble: 'không'}),
  S('C17H35COONa', 'sodium stearate', 'xà phòng|natri stearat', 's', 'trắng', undefined, 'muối'),
  S('C17H33COONa', 'sodium oleate', '|natri oleat', 's', 'trắng', undefined, 'muối'),
  S('C15H31COONa', 'sodium palmitate', '|natri panmitat', 's', 'trắng', undefined, 'muối'),
  S('C6H12O6', 'glucose', 'đường nho|glucozơ|glucose|fructozơ|fructose', 's', 'trắng', -1273.3, 'carbohydrate', {soluble: 'tan', props: ['hòa tan Cu(OH)₂ ở nhiệt độ thường tạo dung dịch xanh lam (nhiều nhóm OH kề nhau)', 'tráng bạc; khử Cu(OH)₂/NaOH khi đun tạo Cu₂O đỏ gạch (nhóm –CHO)', 'làm mất màu nước bromine (fructose thì không)', 'lên men rượu tạo C₂H₅OH và CO₂']}),
  S('C12H22O11', 'saccharose', 'đường mía|saccarozơ|saccarozo|đường saccarozơ|sucrose|đường saccharose', 's', 'trắng', -2226.1, 'carbohydrate', {props: ['không tráng bạc', 'thủy phân (H⁺, t°) tạo glucose và fructose', 'bị H₂SO₄ đặc hóa than']}),
  S('C6H10O5', 'starch', 'tinh bột|xenlulozơ|hồ tinh bột|cellulose', 's', 'trắng', undefined, 'carbohydrate', {props: ['công thức (C₆H₁₀O₅)ₙ; ở đây viết một mắt xích', 'hồ tinh bột gặp iodine hóa xanh tím', 'thủy phân hoàn toàn tạo glucose']}),
  S('C6H14O6', 'sorbitol', '|sobitol', 's', 'trắng', -1353.7, 'alcohol'),
  S('C5H11O5COONH4', 'ammonium gluconate', '|amoni gluconat', 'aq', 'không màu', undefined, 'muối'),
  S('C5H11O5COONa', 'sodium gluconate', '|natri gluconat', 'aq', 'không màu', undefined, 'muối'),
  S('C5H11O5COOH', 'gluconic acid', '|axit gluconic', 'aq', 'không màu', undefined, 'carboxylic acid'),
  S('CH3COONH4', 'ammonium acetate', '|amoni axetat', 'aq', 'không màu', -618.5, 'muối'),
  S('CH3NH2', 'methylamine', '|metylamin', 'g', 'không màu', -23.0, 'amine', {smell: 'mùi khai, tanh', props: ['dung dịch làm quỳ tím hóa xanh', 'tác dụng với acid tạo muối', 'tạo kết tủa hydroxide với dung dịch FeCl₃, CuSO₄']}),
  S('CH3NH3Cl', 'methylammonium chloride', '|metylamoni clorua', 'aq', 'không màu', undefined, 'muối'),
  S('C6H5NH2', 'aniline', '|anilin', 'l', 'không màu', 31.3, 'amine', {soluble: 'ít', hazard: 'độc', props: ['base rất yếu: không làm đổi màu quỳ tím', 'với nước bromine tạo kết tủa trắng 2,4,6-tribromoaniline', 'tan trong HCl tạo muối']}),
  S('C6H5NH3Cl', 'anilinium chloride', '|phenylamoni clorua|phenylammonium chloride', 'aq', 'không màu', undefined, 'muối'),
  S('C6H2Br3NH2', '2,4,6-tribromoaniline', '|2,4,6-tribromanilin', 's', 'trắng', undefined, 'amine', {soluble: 'không'}),
  S('H2NCH2COOH', 'glycine (Gly)', '|glyxin|glixin|glycine|gly|axit aminoaxetic|aminoacetic acid', 's', 'trắng', -528.1, 'amino acid', {props: ['lưỡng tính: tác dụng với cả acid và base', 'tồn tại dạng ion lưỡng cực, chất rắn kết tinh, dễ tan']}),
  S('ClH3NCH2COOH', 'glycine hydrochloride', '|muối glyxin hiđroclorua|muối glycine hydrogen chloride', 'aq', 'không màu', undefined, 'muối'),
  S('H2NCH2COONa', 'sodium glycinate', '|natri glyxinat|sodium glyxinat', 'aq', 'không màu', undefined, 'muối'),
  S('CH3COONa', 'sodium acetate', '|natri axetat', 's', 'trắng', {s: -708.8, aq: -726.1}, 'muối', {soluble: 'tan'}),
  S('(CH3COO)2Ca', 'calcium acetate', '|canxi axetat', 'aq', 'không màu', undefined, 'muối'),
  S('(CH3COO)2Mg', 'magnesium acetate', '|magie axetat', 'aq', 'không màu', undefined, 'muối'),
  S('(CH3COO)2Zn', 'zinc acetate', '|kẽm axetat', 'aq', 'không màu', undefined, 'muối'),
  S('(CH3COO)2Cu', 'copper(II) acetate', '|đồng(II) axetat', 'aq', 'xanh lam', undefined, 'muối'),
  S('FeBr3', 'iron(III) bromide', '|sắt(III) bromua', 's', 'nâu đỏ', -268.2, 'muối', {aqColor: 'vàng nâu', soluble: 'tan'}),
  S('AlBr3', 'aluminium bromide', '|nhôm bromua', 's', 'trắng', -527.2, 'muối', {soluble: 'tan'}),
  S('AlI3', 'aluminium iodide', '|nhôm iotua', 's', 'trắng', -302.9, 'muối', {soluble: 'tan'}),
  S('FeI2', 'iron(II) iodide', '|sắt(II) iotua', 's', 'xám đen', -113.0, 'muối', {soluble: 'tan'}),
  S('CuI', 'copper(I) iodide', '|đồng(I) iotua', 's', 'trắng', -67.8, 'muối', {soluble: 'không'}),
  S('KAlO2', 'potassium aluminate', '|kali aluminat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('Ba(AlO2)2', 'barium aluminate', '|bari aluminat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('H2CrO4', 'chromic acid', '|axit cromic', 'aq', 'vàng', undefined, 'acid'),
  S('Na2CrO4', 'sodium chromate', '|natri cromat', 'aq', 'vàng', -1342.2, 'muối', {soluble: 'tan'}),
  S('COCl2', 'phosgene', '|photgen', 'g', 'không màu', -219.1, 'hợp chất khí', {hazard: 'rất độc'}),
  S('C2H4Cl2', '1,2-dichloroethane', '|1,2-đicloetan|1,2-dicloetan', 'l', 'không màu', -166.8, 'dẫn xuất halogen'),
  S('CH3ONa', 'sodium methoxide', '|natri metylat', 's', 'trắng', undefined, 'muối'),
  S('HCOONa', 'sodium formate', '|natri fomat|sodium fomat', 'aq', 'không màu', undefined, 'muối'),
  S('C17H35COOH', 'stearic acid', '|axit stearic', 's', 'trắng', -947.7, 'carboxylic acid', {soluble: 'không'}),
  S('H2NCH2COOC2H5', 'ethyl glycinate', '|etyl glyxinat|ethyl glyxinat', 'l', 'không màu', undefined, 'ester'),
  S('NaHSO3', 'sodium hydrogensulfite', '|natri hiđrosunfit', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('KHSO3', 'potassium hydrogensulfite', '|kali hiđrosunfit', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('Ca(HSO3)2', 'calcium hydrogensulfite', '|canxi hiđrosunfit', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('Ba(HSO3)2', 'barium hydrogensulfite', '|bari hiđrosunfit', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('KH2PO4', 'potassium dihydrogenphosphate', '|kali đihiđrophotphat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('CaS', 'calcium sulfide', '|canxi sunfua', 's', 'trắng', -482.4, 'muối', {soluble: 'ít'}),
  S('NaH2PO4', 'sodium dihydrogenphosphate', '|natri đihiđrophotphat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('Na2HPO4', 'sodium hydrogenphosphate', '|natri hiđrophotphat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('Ca(H2PO4)2', 'calcium dihydrogenphosphate', '|canxi đihiđrophotphat|supephotphat|superphosphate', 's', 'trắng', -3104.7, 'muối', {soluble: 'tan'}),
  S('AuCl3', 'gold(III) chloride', '|vàng(III) clorua|vàng(III) chloride', 'aq', 'vàng', -117.6, 'muối', {soluble: 'tan'}),
  S('SnCl2', 'tin(II) chloride', '|thiếc(II) clorua|thiếc(II) chloride', 'aq', 'không màu', -325.1, 'muối', {soluble: 'tan'}),
  S('MgS', 'magnesium sulfide', '|magie sunfua', 's', 'trắng', -346.0, 'muối'),
  S('Mg(HCO3)2', 'magnesium hydrogencarbonate', '|magie hiđrocacbonat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  // ---------------------------------------------------------------- phức chất (cách viết SGK 2018)
  S('Na[Al(OH)4]', 'sodium tetrahydroxidoaluminate', '|natri tetrahiđroxoaluminat|natri aluminat|sodium aluminate', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['cách viết cũ: NaAlO₂', 'sục CO₂ hoặc thêm acid vừa đủ tạo lại kết tủa keo Al(OH)₃']}),
  S('K[Al(OH)4]', 'potassium tetrahydroxidoaluminate', '|kali tetrahiđroxoaluminat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['cách viết cũ: KAlO₂']}),
  S('Ba[Al(OH)4]2', 'barium tetrahydroxidoaluminate', '|bari tetrahiđroxoaluminat', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['cách viết cũ: Ba(AlO₂)₂']}),
  S('Na2[Zn(OH)4]', 'sodium tetrahydroxidozincate', '|natri tetrahiđroxozincat|natri zincat|sodium tetrahiđroxozincat|sodium zincate', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['cách viết cũ: Na₂ZnO₂']}),
  S('Na[Cr(OH)4]', 'sodium tetrahydroxidochromate(III)', '|natri tetrahiđroxocromat(III)|sodium tetrahiđroxocromat(III)', 'aq', 'xanh lục', undefined, 'muối', {soluble: 'tan', props: ['cách viết cũ: NaCrO₂', 'bị Br₂ trong kiềm oxi hóa thành chromate màu vàng']}),
  S('[Cu(NH3)4]SO4', 'tetraamminecopper(II) sulfate', '|tetraamminđồng(II) sunfat|phức đồng amoniac|tetraamminđồng(II) sulfate|phức đồng ammonia', 'aq', 'xanh thẫm', undefined, 'muối', {soluble: 'tan', props: ['ion phức [Cu(NH₃)₄]²⁺ màu xanh thẫm, dùng nhận biết Cu²⁺']}),
  S('[Cu(NH3)4](OH)2', 'tetraamminecopper(II) hydroxide', 'nước Schweizer|nước Svayde', 'aq', 'xanh thẫm', undefined, 'muối', {soluble: 'tan', props: ['hòa tan được cellulose (sản xuất tơ đồng – ammonia)']}),
  S('[Zn(NH3)4](OH)2', 'tetraamminezinc hydroxide', '|tetraamminkẽm hiđroxit|tetraamminkẽm hydroxide', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  S('[Ag(NH3)2]OH', 'diamminesilver(I) hydroxide', 'thuốc thử Tollens|bạc amoniac|bạc ammonia', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan', props: ['thuốc thử Tollens: oxi hóa nhóm –CHO, giải phóng bạc (tráng gương)']}),
  S('[Ag(NH3)2]Cl', 'diamminesilver(I) chloride', '|điamminbạc(I) clorua|điamminbạc(I) chloride', 'aq', 'không màu', undefined, 'muối', {soluble: 'tan'}),
  // ---------------------------------------------------------------- monomer, polymer
  S('C8H8', 'styrene', '|stiren|styrene|vinylbenzen', 'l', 'không màu', 103.8, 'arene', {props: ['làm mất màu nước bromine (nhánh vinyl)', 'trùng hợp tạo polystyrene (PS)']}),
  S('C2F4', 'tetrafluoroethylene', '|tetrafloetilen', 'g', 'không màu', -658.9, 'dẫn xuất halogen'),
  S('C5H8O2', 'methyl methacrylate', '|metyl metacrylat', 'l', 'không màu', undefined, 'ester'),
  S('C4H6O2', 'vinyl acetate', '|vinyl axetat', 'l', 'không màu', -314.0, 'ester'),
  S('C3H3N', 'acrylonitrile', '|acrilonitrin|vinyl xianua|vinyl cyanide', 'l', 'không màu', 147.2, 'hợp chất hữu cơ', {hazard: 'độc'}),
  S('C4H6', 'buta-1,3-diene', '|buta-1,3-đien|butađien|đivinyl|butadiene', 'g', 'không màu', 110.2, 'alkene', {props: ['alkadiene liên hợp: cộng 1,2 và 1,4; trùng hợp tạo cao su buna']}),
  S('C5H8', 'isoprene', '|isopren|2-metylbuta-1,3-đien', 'l', 'không màu', 48.2, 'alkene', {props: ['trùng hợp tạo cao su isoprene (giống cao su thiên nhiên)']}),
  S('C6H11NO', 'caprolactam', '|caprolactam', 's', 'trắng', -329.4, 'hợp chất hữu cơ', {props: ['trùng hợp mở vòng tạo tơ capron (nylon-6)']}),
  S('H2N[CH2]5COOH', '6-aminohexanoic acid', '|axit ε-aminocaproic|axit 6-aminohexanoic|acid ε-aminocaproic|acid 6-aminohexanoic', 's', 'trắng', undefined, 'amino acid', {props: ['trùng ngưng tạo tơ nylon-6']}),
  S('H2N[CH2]6NH2', 'hexamethylenediamine', '|hexametylenđiamin', 's', 'trắng', -205.0, 'amine'),
  S('HOOC[CH2]4COOH', 'adipic acid', '|axit ađipic|axit adipic', 's', 'trắng', -994.3, 'carboxylic acid'),
  S('HOOCC6H4COOH', 'terephthalic acid', '|axit terephtalic', 's', 'trắng', -816.1, 'carboxylic acid'),
  S('(C2H4)n', 'polyethylene (PE)', '|polietilen|PE|nhựa PE|polyethylene', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['chất dẻo: túi, màng bọc, chai lọ', 'trơ về mặt hóa học, mềm ra khi đun nóng (nhựa nhiệt dẻo)']}),
  S('(C3H6)n', 'polypropylene (PP)', '|polipropilen|PP|polypropylene', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không'}),
  S('(C2H3Cl)n', 'poly(vinyl chloride) (PVC)', '|poli(vinyl clorua)|PVC|nhựa PVC|poly(vinyl chloride)', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['cách điện tốt, làm ống nước, vỏ dây điện', 'đốt sinh khí HCl độc']}),
  S('(C8H8)n', 'polystyrene (PS)', '|polistiren|PS|xốp|polystyrene', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không'}),
  S('(C2F4)n', 'polytetrafluoroethylene (Teflon)', '|teflon|politetrafloetilen', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['rất bền với nhiệt và hóa chất, chống dính (chảo)']}),
  S('(C5H8O2)n', 'poly(methyl methacrylate) (PMMA)', 'thủy tinh hữu cơ|poli(metyl metacrylat)|plexiglas|poly(methyl methacrylate)', 's', 'không màu', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['trong suốt, cho ánh sáng truyền qua tốt (thủy tinh hữu cơ)']}),
  S('(C4H6O2)n', 'poly(vinyl acetate) (PVAc)', '|poli(vinyl axetat)|PVA|poly(vinyl acetate)', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không'}),
  S('(C3H3N)n', 'polyacrylonitrile', 'tơ nitron|tơ olon|poliacrilonitrin', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['tơ dai, giữ nhiệt tốt (len nhân tạo)']}),
  S('(C4H6)n', 'polybutadiene', 'cao su buna', 's', 'xám', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['có tính đàn hồi']}),
  S('(C5H8)n', 'polyisoprene', 'cao su thiên nhiên|cao su isopren|cao su isoprene', 's', 'vàng nhạt', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['đàn hồi; lưu hóa bằng lưu huỳnh tăng độ bền']}),
  S('(C12H14)n', 'styrene–butadiene rubber', 'cao su buna-S', 's', 'xám', undefined, 'hợp chất hữu cơ', {soluble: 'không'}),
  S('(C7H9N)n', 'nitrile–butadiene rubber', 'cao su buna-N', 's', 'xám', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['bền với dầu mỡ']}),
  S('(C6H11NO)n', 'nylon-6', 'tơ capron|nilon-6', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['tơ polyamide: có liên kết –CO–NH–, kém bền trong acid, kiềm']}),
  S('(C12H22N2O2)n', 'nylon-6,6', '|nilon-6,6|tơ nilon-6,6|tơ nylon-6,6', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['tơ polyamide dai, bền, mềm mại']}),
  S('(C10H8O4)n', 'poly(ethylene terephthalate) (PET)', 'tơ lapsan|PET|poli(etylen terephtalat)|poly(ethylene terephthalate)', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', props: ['polyester: làm chai nước, sợi vải']}),
  S('(C7H6O)n', 'novolac (phenol–formaldehyde resin)', '|nhựa novolac|nhựa phenol fomanđehit|nhựa phenol formaldehyde', 's', 'nâu', undefined, 'hợp chất hữu cơ', {soluble: 'không'}),
  S('(C2H3NO)n', 'polyglycine', '|poliglyxin', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không'}),
  S('(C6H10O5)n', 'starch / cellulose', 'tinh bột|xenlulozơ|cellulose', 's', 'trắng', undefined, 'carbohydrate', {soluble: 'không', props: ['thủy phân hoàn toàn tạo glucose', 'cellulose tác dụng với HNO₃ đặc (H₂SO₄ đặc) tạo cellulose trinitrate']}),
  S('(C6H7O11N3)n', 'cellulose trinitrate', 'thuốc súng không khói|xenlulozơ trinitrat', 's', 'trắng', undefined, 'hợp chất hữu cơ', {soluble: 'không', hazard: 'dễ cháy nổ'}),
  // ---------------------------------------------------------------- amino acid, peptide
  S('CH3CH(NH2)COOH', 'alanine (Ala)', '|alanin|alanine|ala|axit 2-aminopropanoic|acid 2-aminopropanoic', 's', 'trắng', -604.0, 'amino acid', {props: ['lưỡng tính, dung dịch gần như trung tính (một –NH₂, một –COOH)']}),
  S('(CH3)2CHCH(NH2)COOH', 'valine (Val)', '|valin|valine|val', 's', 'trắng', -628.9, 'amino acid'),
  S('H2NCH2CONHCH2COOH', 'glycylglycine (Gly-Gly)', '|gly-gly|glyxylglyxin', 's', 'trắng', undefined, 'amino acid', {props: ['dipeptide: một liên kết peptide –CO–NH–, không có phản ứng màu biuret']}),
  S('H2NCH2CONHCH(CH3)COOH', 'glycylalanine (Gly-Ala)', '|gly-ala|glyxylalanin', 's', 'trắng', undefined, 'amino acid', {props: ['dipeptide: không có phản ứng màu biuret', 'thủy phân tạo Gly và Ala']}),
  S('CH3CH(NH2)CONHCH2COOH', 'alanylglycine (Ala-Gly)', '|ala-gly|alanylglyxin', 's', 'trắng', undefined, 'amino acid', {props: ['dipeptide đồng phân với Gly-Ala (thứ tự gốc khác nhau)']}),
  S('H2NCH2CONHCH(CH3)CONHCH2COOH', 'glycylalanylglycine (Gly-Ala-Gly)', '|gly-ala-gly', 's', 'trắng', undefined, 'amino acid', {props: ['tripeptide: có phản ứng màu biuret (tím) với Cu(OH)₂']}),
  S('CH3CH(NH3Cl)COOH', 'alanine hydrochloride', '|muối alanin hiđroclorua|muối alanine hydrogen chloride', 'aq', 'không màu', undefined, 'muối'),
  S('CH3CH(NH2)COONa', 'sodium alaninate', '|natri alaninat|sodium alaninat', 'aq', 'không màu', undefined, 'muối'),
  S('C4H4', 'vinylacetylene', '|vinylaxetilen', 'g', 'không màu', 305.0, 'alkyne'),
];

// ---------------------------------------------------------------- bảng ion → muối, hydroxide
export interface Cation {
  sym: string;
  z: number;
  en: string;
  vi: string;
  color?: string;
  hf?: number;
}
export interface Anion {
  sym: string;
  z: number;
  en: string;
  vi: string;
  hf?: number;
  poly: boolean;
}

export const CATIONS: Cation[] = [
  {sym: 'Na', z: 1, en: 'sodium', vi: 'natri', hf: -240.1},
  {sym: 'K', z: 1, en: 'potassium', vi: 'kali', hf: -252.4},
  {sym: 'Li', z: 1, en: 'lithium', vi: 'liti', hf: -278.5},
  {sym: 'NH4', z: 1, en: 'ammonium', vi: 'amoni', hf: -132.5},
  {sym: 'Ag', z: 1, en: 'silver', vi: 'bạc', hf: 105.6},
  {sym: 'Mg', z: 2, en: 'magnesium', vi: 'magie', hf: -466.9},
  {sym: 'Ca', z: 2, en: 'calcium', vi: 'canxi', hf: -542.8},
  {sym: 'Ba', z: 2, en: 'barium', vi: 'bari', hf: -537.6},
  {sym: 'Zn', z: 2, en: 'zinc', vi: 'kẽm', hf: -153.9},
  {sym: 'Fe', z: 2, en: 'iron(II)', vi: 'sắt(II)', color: 'lục nhạt', hf: -89.1},
  {sym: 'Fe', z: 3, en: 'iron(III)', vi: 'sắt(III)', color: 'vàng nâu', hf: -48.5},
  {sym: 'Al', z: 3, en: 'aluminium', vi: 'nhôm', hf: -531.0},
  {sym: 'Cu', z: 2, en: 'copper(II)', vi: 'đồng(II)', color: 'xanh lam', hf: 64.8},
  {sym: 'Pb', z: 2, en: 'lead(II)', vi: 'chì(II)', hf: -1.7},
  {sym: 'Mn', z: 2, en: 'manganese(II)', vi: 'mangan(II)', color: 'hồng nhạt', hf: -220.8},
  {sym: 'Ni', z: 2, en: 'nickel(II)', vi: 'niken(II)', color: 'xanh lục', hf: -54.0},
  {sym: 'Cr', z: 3, en: 'chromium(III)', vi: 'crom(III)', color: 'xanh lục'},
];
export const ANIONS: Anion[] = [
  {sym: 'Cl', z: 1, en: 'chloride', vi: 'clorua', hf: -167.2, poly: false},
  {sym: 'Br', z: 1, en: 'bromide', vi: 'bromua', hf: -121.6, poly: false},
  {sym: 'I', z: 1, en: 'iodide', vi: 'iotua', hf: -55.2, poly: false},
  {sym: 'F', z: 1, en: 'fluoride', vi: 'florua', hf: -332.6, poly: false},
  {sym: 'NO3', z: 1, en: 'nitrate', vi: 'nitrat', hf: -205.0, poly: true},
  {sym: 'NO2', z: 1, en: 'nitrite', vi: 'nitrit', hf: -104.6, poly: true},
  {sym: 'SO4', z: 2, en: 'sulfate', vi: 'sunfat', hf: -909.3, poly: true},
  {sym: 'SO3', z: 2, en: 'sulfite', vi: 'sunfit', hf: -635.5, poly: true},
  {sym: 'CO3', z: 2, en: 'carbonate', vi: 'cacbonat', hf: -677.1, poly: true},
  {sym: 'HCO3', z: 1, en: 'hydrogencarbonate', vi: 'hiđrocacbonat', hf: -692.0, poly: true},
  {sym: 'PO4', z: 3, en: 'phosphate', vi: 'photphat', hf: -1277.4, poly: true},
  {sym: 'S', z: 2, en: 'sulfide', vi: 'sunfua', hf: 33.1, poly: false},
  {sym: 'OH', z: 1, en: 'hydroxide', vi: 'hiđroxit', hf: -230.0, poly: true},
  {sym: 'CH3COO', z: 1, en: 'acetate', vi: 'axetat', hf: -486.0, poly: true},
];

const ALKALI = new Set(['Na', 'K', 'Li', 'NH4']);
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Muối/hydroxide có tồn tại trong dung dịch nước (loại các cặp bị thủy phân hoặc oxi hóa – khử lẫn nhau). */
export function saltExists(c: Cation, a: Anion): boolean {
  if (c.sym === 'NH4' && a.sym === 'OH') return false; // NH₄OH: NH₃ + H₂O
  if (c.sym === 'Ag' && a.sym === 'OH') return false; // AgOH → Ag₂O
  if (c.z === 3 && ['CO3', 'SO3', 'S', 'HCO3', 'NO2', 'CH3COO'].includes(a.sym)) return false; // thủy phân
  if (c.z === 3 && c.sym === 'Fe' && a.sym === 'I') return false; // Fe³⁺ oxi hóa I⁻
  if (c.sym === 'Cu' && ['I', 'SO3', 'HCO3'].includes(a.sym)) return false;
  if (a.sym === 'HCO3' && !['Na', 'K', 'NH4', 'Ca', 'Mg', 'Ba'].includes(c.sym)) return false;
  if (a.sym === 'S' && ['Mg', 'Ca', 'Ba', 'Al', 'Cr'].includes(c.sym)) return false; // thủy phân
  if (c.sym === 'Ag' && ['SO3', 'HCO3'].includes(a.sym)) return false;
  if (c.sym === 'Cr' && a.sym === 'F') return false;
  if (c.sym === 'Pb' && ['HCO3', 'SO3'].includes(a.sym)) return false;
  if (c.sym === 'Mn' && ['F', 'SO3'].includes(a.sym)) return false;
  if (c.sym === 'Ni' && ['F', 'SO3'].includes(a.sym)) return false;
  return true;
}

/** Tính tan trong nước theo bảng tính tan SGK. */
export function solubility(c: Cation, a: Anion): Solubility {
  if (ALKALI.has(c.sym)) return c.sym === 'Li' && (a.sym === 'PO4' || a.sym === 'F') ? 'không' : c.sym === 'Li' && a.sym === 'CO3' ? 'ít' : 'tan';
  switch (a.sym) {
    case 'NO3':
    case 'CH3COO':
    case 'HCO3':
      return 'tan';
    case 'NO2':
      return c.sym === 'Ag' ? 'ít' : 'tan';
    case 'Cl':
    case 'Br':
      return c.sym === 'Ag' ? 'không' : c.sym === 'Pb' ? 'ít' : 'tan';
    case 'I':
      return c.sym === 'Ag' || c.sym === 'Pb' ? 'không' : 'tan';
    case 'F':
      return ['Ca', 'Mg', 'Pb'].includes(c.sym) ? 'không' : c.sym === 'Ba' || c.sym === 'Al' || c.sym === 'Zn' ? 'ít' : 'tan';
    case 'SO4':
      return c.sym === 'Ba' || c.sym === 'Pb' ? 'không' : c.sym === 'Ca' || c.sym === 'Ag' ? 'ít' : 'tan';
    case 'OH':
      return c.sym === 'Ba' ? 'tan' : c.sym === 'Ca' ? 'ít' : 'không';
    default:
      return 'không'; // SO3, CO3, PO4, S với cation không phải kim loại kiềm/ammonium
  }
}

const SOLID_COLOR: Record<string, string> = {
  'Cu(OH)2': 'xanh lam',
  'Fe(OH)2': 'trắng xanh',
  'Fe(OH)3': 'nâu đỏ',
  'Al(OH)3': 'keo trắng',
  'Zn(OH)2': 'trắng',
  'Ni(OH)2': 'xanh lục',
  'Cr(OH)3': 'xanh xám',
  'Mn(OH)2': 'trắng',
  'Pb(OH)2': 'trắng',
  AgCl: 'trắng',
  AgBr: 'vàng nhạt',
  AgI: 'vàng',
  PbI2: 'vàng tươi',
  PbCl2: 'trắng',
  Ag3PO4: 'vàng',
  Ag2CO3: 'trắng ngà',
  CuCO3: 'xanh lục',
  FeCO3: 'trắng xám',
  CuS: 'đen',
  PbS: 'đen',
  Ag2S: 'đen',
  FeS: 'đen',
  NiS: 'đen',
  ZnS: 'trắng',
  MnS: 'hồng',
  CuSO4: 'trắng',
  CuCl2: 'nâu',
  FeCl3: 'nâu đen',
  FeCl2: 'lục nhạt',
  'Cu(NO3)2': 'xanh lam',
  'Fe(NO3)3': 'tím hồng',
};

const SOLID_HF: Record<string, number> = {
  NaCl: -411.2, KCl: -436.5, LiCl: -408.6, NaBr: -361.1, KBr: -393.8, NaI: -287.8, KI: -327.9, NaF: -576.6, KF: -567.3,
  NaNO3: -467.9, KNO3: -494.6, NaNO2: -358.7, KNO2: -369.8, Na2CO3: -1130.7, K2CO3: -1151.0, Li2CO3: -1216.0, NaHCO3: -950.8, KHCO3: -963.2,
  CaCO3: -1207.6, MgCO3: -1095.8, BaCO3: -1213.0, ZnCO3: -812.8, FeCO3: -740.6, PbCO3: -699.1, Na2SO4: -1387.1, K2SO4: -1437.8, CuSO4: -771.4,
  ZnSO4: -982.8, FeSO4: -928.4, MgSO4: -1284.9, CaSO4: -1434.5, BaSO4: -1473.2, PbSO4: -920.0, Ag2SO4: -715.9, 'Al2(SO4)3': -3440.8,
  AgNO3: -124.4, 'Cu(NO3)2': -302.9, 'Pb(NO3)2': -451.9, 'Mg(NO3)2': -790.7, 'Zn(NO3)2': -483.7, 'Ca(NO3)2': -938.2, 'Ba(NO3)2': -992.1,
  NH4Cl: -314.4, NH4NO3: -365.6, '(NH4)2SO4': -1180.9, NH4HCO3: -849.4, NH4NO2: -256.5, '(NH4)2CO3': -942.0,
  AgCl: -127.0, AgBr: -100.4, AgI: -61.8, PbI2: -175.5, PbCl2: -359.4, CaF2: -1228.0, 'Ca3(PO4)2': -4120.8, Na3PO4: -1917.4,
  'Cu(OH)2': -449.8, 'Fe(OH)3': -823.0, 'Fe(OH)2': -569.0, 'Al(OH)3': -1276.0, 'Mg(OH)2': -924.5, 'Zn(OH)2': -641.9, 'Ca(OH)2': -985.2,
  NaOH: -425.6, KOH: -424.6, LiOH: -484.9, 'Ba(OH)2': -944.7, 'Pb(OH)2': -515.9, 'Ni(OH)2': -529.7, 'Mn(OH)2': -695.4,
  CuS: -53.1, PbS: -100.4, FeS: -100.0, ZnS: -206.0, Ag2S: -32.6, MnS: -214.2, Na2S: -364.8, Na2SO3: -1100.8, CaSO3: -1634.9, BaSO3: -1050.0,
  FeCl3: -399.5, FeCl2: -341.8, AlCl3: -704.2, ZnCl2: -415.1, MgCl2: -641.3, CaCl2: -795.4, BaCl2: -855.0, CuCl2: -220.1, CrCl3: -556.5,
  AgF: -204.6, 'Fe2(SO4)3': -2582.0,
};

const fmt = (sym: string, n: number, poly: boolean) => (n === 1 ? sym : poly ? `(${sym})${n}` : `${sym}${n}`);

/** Công thức muối từ cation và anion ("Al2(SO4)3", "(NH4)2CO3", "(CH3COO)2Ca"). */
export function saltFormula(c: Cation, a: Anion): string {
  const g = gcd(c.z, a.z);
  const nc = a.z / g;
  const na = c.z / g;
  const cat = fmt(c.sym, nc, c.sym === 'NH4');
  if (a.sym === 'CH3COO') return `${fmt('CH3COO', na, true)}${cat}`;
  return `${cat}${fmt(a.sym, na, a.poly)}`;
}

/** tên thường gọi của muối, hydroxide: tên đầu hiện kèm tên hóa học */
const COMMON_NAMES: Record<string, string[]> = {
  NaCl: ['muối ăn'],
  'Ca(OH)2': ['nước vôi trong', 'vôi tôi'],
  CaCO3: ['đá vôi', 'đá hoa'],
  NaHCO3: ['thuốc muối', 'baking soda'],
  Na2CO3: ['soda', 'sođa'],
  NaOH: ['xút', 'xút ăn da'],
  KOH: ['potat ăn da'],
  KNO3: ['diêm tiêu'],
  CaSO4: ['thạch cao'],
};
/** cách viết cũ, chỉ để nhận chữ */
const OLD_NAMES: Record<string, string[]> = {
  'Ca(OH)2': ['canxi hidroxit'],
  NaHCO3: ['natri bicacbonat', 'sodium bicarbonate'],
  NaOH: ['natri hidroxit'],
  KOH: ['kali hidroxit'],
  CuSO4: ['đồng sunphat'],
  FeCl3: ['sắt ba clorua'],
  FeCl2: ['sắt hai clorua'],
  KI: ['kali iodua', 'kali iođua'],
  NH4Cl: ['muối amoni clorua', 'muối ammonium chloride'],
  'Ba(OH)2': ['nước bari', 'bari hidroxit', 'nước barium'],
  'Al(OH)3': ['nhôm hidroxit'],
  'Fe(OH)3': ['sắt hidroxit'],
  'Cu(OH)2': ['đồng hidroxit'],
  'Ca3(PO4)2': ['quặng photphorit', 'quặng phosphorite'],
};

const generated: SubstanceData[] = [];
for (const c of CATIONS) {
  for (const a of ANIONS) {
    if (!saltExists(c, a)) continue;
    const f = saltFormula(c, a);
    const sol = solubility(c, a);
    const g = gcd(c.z, a.z);
    const nc = a.z / g;
    const na = c.z / g;
    const isOH = a.sym === 'OH';
    const hfAq = c.hf != null && a.hf != null && sol === 'tan' ? Math.round((nc * c.hf + na * a.hf) * 10) / 10 : undefined;
    const hfS = SOLID_HF[f];
    const hf: Partial<Record<Phase, number>> = {};
    if (hfAq != null) hf.aq = hfAq;
    if (hfS != null) hf.s = hfS;
    const strongBase = isOH && (ALKALI.has(c.sym) || c.sym === 'Ba');
    const amph = isOH && ['Al', 'Zn', 'Cr', 'Pb'].includes(c.sym);
    const solidColor = SOLID_COLOR[f] ?? (sol === 'tan' ? (c.color ?? 'trắng') : 'trắng');
    const cls: Cls = isOH ? (strongBase || c.sym === 'Ca' ? 'base kiềm' : amph ? 'hydroxide lưỡng tính' : 'base không tan') : 'muối';
    const enName = `${c.en} ${a.en}`;
    const names = [enName, `${c.vi} ${a.vi}`]; // tên cũ ("natri clorua") chỉ để nhận chữ
    const aliases = [...names, ...names.filter((n) => n.includes('(')).map((n) => n.replace(/\(.*\)/, ''))];
    generated.push({
      formula: f,
      name: enName,
      viName: COMMON_NAMES[f]?.[0],
      aliases: [...aliases, ...(COMMON_NAMES[f] ?? []), ...(OLD_NAMES[f] ?? [])],
      state: sol === 'tan' || f === 'Ca(OH)2' ? 'aq' : 's', // nước vôi trong dùng ở dạng dung dịch
      color: sol === 'tan' || f === 'Ca(OH)2' ? (c.color ?? 'không màu') : solidColor,
      aqColor: sol === 'tan' ? (c.color ?? 'không màu') : undefined,
      soluble: sol,
      hf,
      cls,
    });
  }
}
// màu chất rắn của muối tan (khi nhiệt phân, chất rắn ban đầu): giữ ở trường riêng
for (const g of generated) if (g.soluble === 'tan' && SOLID_COLOR[g.formula]) (g as SubstanceData & {solidColor?: string}).solidColor = SOLID_COLOR[g.formula];

// chất riêng bổ sung props cho base/muối hay gặp
const EXTRA_PROPS: Record<string, string[]> = {
  NaOH: ['kiềm mạnh, hút ẩm, ăn da', 'làm quỳ tím hóa xanh, phenolphthalein hóa hồng'],
  KOH: ['kiềm mạnh, làm quỳ tím hóa xanh'],
  'Ca(OH)2': ['ít tan; dung dịch là nước vôi trong, bị CO₂ làm vẩn đục'],
  'Ba(OH)2': ['kiềm mạnh; với H₂SO₄ hoặc muối sulfate tạo kết tủa trắng BaSO₄'],
  'Al(OH)3': ['kết tủa keo trắng, tan trong acid và trong kiềm dư'],
  'Zn(OH)2': ['tan trong acid, kiềm dư và cả dung dịch NH₃ dư'],
  'Cu(OH)2': ['kết tủa xanh lam; nhiệt phân thành CuO đen', 'tan trong NH₃ dư tạo dung dịch xanh thẫm'],
  'Fe(OH)2': ['kết tủa trắng xanh, để ngoài không khí hóa nâu đỏ (bị oxi hóa thành Fe(OH)₃)'],
  'Fe(OH)3': ['kết tủa nâu đỏ; nhiệt phân thành Fe₂O₃'],
  NaCl: ['muối ăn; điện phân nóng chảy tạo Na và Cl₂, điện phân dung dịch có màng ngăn tạo NaOH, H₂, Cl₂'],
  CaCO3: ['nhiệt phân ở ~900 °C thành vôi sống CaO và CO₂', 'tan trong acid sủi bọt CO₂', 'tan dần trong nước có CO₂ (tạo Ca(HCO₃)₂, hiện tượng xâm thực núi đá vôi)'],
  NaHCO3: ['lưỡng tính: tác dụng với acid và với kiềm', 'nhiệt phân thành Na₂CO₃, CO₂, H₂O (bột nở)'],
  Na2CO3: ['dung dịch có tính kiềm'],
  CuSO4: ['CuSO₄ khan màu trắng, hút nước thành CuSO₄·5H₂O xanh lam (nhận biết nước)'],
  AgNO3: ['thuốc thử nhận biết ion halide (trừ F⁻) và PO₄³⁻', 'nhiệt phân thành Ag, NO₂, O₂'],
  BaCl2: ['thuốc thử nhận biết ion sulfate (kết tủa trắng BaSO₄)'],
  FeCl3: ['dung dịch vàng nâu; với KSCN cho màu đỏ máu', 'tính oxi hóa: hòa tan Fe, Cu; oxi hóa I⁻ thành I₂'],
  FeSO4: ['tính khử: làm mất màu thuốc tím trong môi trường acid'],
  FeCl2: ['tính khử: bị Cl₂ oxi hóa thành FeCl₃'],
  NH4Cl: ['đun với kiềm giải phóng NH₃ mùi khai (nhận biết ion ammonium)', 'nhiệt phân thành NH₃ và HCl (thăng hoa hóa học)'],
  NH4NO3: ['tan trong nước thu nhiệt mạnh (túi chườm lạnh)', 'nhiệt phân thành N₂O và H₂O'],
  KNO3: ['nhiệt phân thành KNO₂ và O₂ (thành phần thuốc nổ đen)'],
  'Cu(NO3)2': ['nhiệt phân thành CuO, NO₂, O₂'],
  KI: ['tính khử: bị Cl₂, Br₂, Fe³⁺, H₂O₂ oxi hóa thành I₂'],
  KBr: ['bị Cl₂ oxi hóa thành Br₂'],
  'Al2(SO4)3': ['phèn nhôm: thủy phân tạo keo Al(OH)₃ làm trong nước'],
};
for (const g of generated) if (EXTRA_PROPS[g.formula]) g.props = EXTRA_PROPS[g.formula];

export const SUBSTANCES: SubstanceData[] = [...MANUAL, ...generated.filter((g) => !MANUAL.some((m) => m.formula === g.formula))];
const BY_FORMULA = new Map(SUBSTANCES.map((s) => [s.formula, s]));

/** Chất theo công thức (đúng chuỗi, hoặc cùng số nguyên tử khi viết khác thứ tự như "Ca(OH)2"). */
export function substance(formula: string): SubstanceData | undefined {
  return BY_FORMULA.get(formula);
}

/** Tên ghi trên chai và trong câu: kim loại quen thuộc, nước, tinh bột gọi tên Việt; chất khác gọi tên hóa học theo CT 2018. */
export function showName(formula: string): string {
  const s = substance(formula);
  return (/^(?:[A-Z][a-z]?|H2O|C6H10O5|\(C6H10O5\)n)$/.test(formula) && s?.viName) || s?.name || formula;
}

/** Màu chất rắn (kể cả muối tan khi ở dạng tinh thể). */
export function solidColorOf(s: SubstanceData): string {
  return (s as SubstanceData & {solidColor?: string}).solidColor ?? s.color;
}

export const CATION_BY_SYM = (sym: string, z?: number) => CATIONS.find((c) => c.sym === sym && (z == null || c.z === z));
export const ANION_BY_SYM = (sym: string) => ANIONS.find((a) => a.sym === sym);
