/**
 * Cách gọi ngoài bảng chất: tên đời sống, tên và chính tả cũ ("ethylene", "etylen"), tên đại diện cho hỗn hợp ("dầu ăn"),
 * tên chỉ cả nhóm ("đường", "axit") — nhóm thì bảng hỏi lại, không tự chọn.
 * Khóa viết có dấu; so khớp bỏ dấu (xem `foldVi`).
 */

/** tên → công thức */
export const EXTRA_NAMES: Record<string, string> = {
  ammoniac: 'NH3',
  'khí ammoniac': 'NH3',
  'khí amoniac': 'NH3',
  'dung dịch amoniac': 'NH3',
  ethylen: 'C2H4',
  etylen: 'C2H4',
  'khí etilen': 'C2H4',
  'khí ethylene': 'C2H4',
  axetylen: 'C2H2',
  'khí axetilen': 'C2H2',
  'khí đá': 'C2H2',
  'đất đèn': 'CaC2',
  methan: 'CH4',
  'ethyl alcohol': 'C2H5OH',
  'etyl alcohol': 'C2H5OH',
  'methyl alcohol': 'CH3OH',
  rượu: 'C2H5OH',
  'rượu trắng': 'C2H5OH',
  'cồn y tế': 'C2H5OH',
  'ancol ethylic': 'C2H5OH',
  giấm: 'CH3COOH',
  'dấm ăn': 'CH3COOH',
  dấm: 'CH3COOH',
  'dầu ăn': '(C17H33COO)3C3H5',
  'dầu dừa': '(C15H31COO)3C3H5',
  'mỡ lợn': '(C17H35COO)3C3H5',
  'mỡ động vật': '(C17H35COO)3C3H5',
  'mỡ bò': '(C17H35COO)3C3H5',
  'đường glucozơ': 'C6H12O6',
  'đường glucose': 'C6H12O6',
  'đường kính': 'C12H22O11',
  'đường ăn': 'C12H22O11',
  'đường trắng': 'C12H22O11',
  'đường saccharose': 'C12H22O11',
  saccharose: 'C12H22O11',
  'bột nở': 'NaHCO3',
  'muối nở': 'NaHCO3',
  'sô đa': 'Na2CO3',
  soda: 'Na2CO3',
  'thạch cao': 'CaSO4',
  'nước vôi': 'Ca(OH)2',
  'đồng sunfat': 'CuSO4',
  'đồng sulfat': 'CuSO4',
  'phèn xanh': 'CuSO4',
  'muối mỏ': 'NaCl',
  'propan-1-ol': 'CH3CH2CH2OH',
  'ancol propylic': 'CH3CH2CH2OH',
};

/** hỗn hợp được lấy một chất đại diện: bảng phải nói rõ */
export const REPRESENTS: Record<string, string> = {
  'dầu ăn': 'Dầu ăn là hỗn hợp nhiều chất béo; bảng lấy triolein (gốc acid béo không no) làm đại diện.',
  'dầu dừa': 'Dầu dừa là hỗn hợp chất béo; bảng lấy tripalmitin làm đại diện (gốc no).',
  'mỡ lợn': 'Mỡ lợn là hỗn hợp chất béo; bảng lấy tristearin (gốc acid béo no) làm đại diện.',
  'mỡ động vật': 'Mỡ động vật là hỗn hợp chất béo; bảng lấy tristearin làm đại diện.',
  'mỡ bò': 'Mỡ bò là hỗn hợp chất béo; bảng lấy tristearin làm đại diện.',
  mỡ: 'Mỡ là hỗn hợp chất béo; bảng lấy tristearin làm đại diện.',
};
EXTRA_NAMES['mỡ'] = '(C17H35COO)3C3H5';

/** tên chỉ cả một nhóm chất: phải hỏi lại [công thức, nhãn]; khóa có cả tên cũ để nhận chữ */
const ACIDS: [string, string][] = [['HCl', 'hydrochloric acid'], ['H2SO4', 'sulfuric acid'], ['HNO3', 'nitric acid'], ['CH3COOH', 'acetic acid']];
const BASES: [string, string][] = [['NaOH', 'sodium hydroxide'], ['KOH', 'potassium hydroxide'], ['Ca(OH)2', 'calcium hydroxide']];
const ALCOHOLS: [string, string][] = [['C2H5OH', 'ethanol'], ['CH3OH', 'methanol'], ['C3H5(OH)3', 'glycerol']];
const FE_OXIDES: [string, string][] = [['FeO', 'iron(II) oxide'], ['Fe2O3', 'iron(III) oxide'], ['Fe3O4', 'oxide sắt từ']];
const FE_OH: [string, string][] = [['Fe(OH)2', 'iron(II) hydroxide'], ['Fe(OH)3', 'iron(III) hydroxide']];
const FE_CL: [string, string][] = [['FeCl2', 'iron(II) chloride'], ['FeCl3', 'iron(III) chloride']];
const FE_SO4: [string, string][] = [['FeSO4', 'iron(II) sulfate'], ['Fe2(SO4)3', 'iron(III) sulfate']];
const CU_OXIDES: [string, string][] = [['CuO', 'copper(II) oxide'], ['Cu2O', 'copper(I) oxide']];
export const GROUPS: Record<string, [string, string][]> = {
  đường: [['C12H22O11', 'saccharose (đường ăn)'], ['C6H12O6', 'glucose (đường nho)']],
  'chất béo': [['(C17H33COO)3C3H5', 'triolein (dầu, lỏng)'], ['(C17H35COO)3C3H5', 'tristearin (mỡ, rắn)'], ['(C15H31COO)3C3H5', 'tripalmitin']],
  acid: ACIDS,
  axit: ACIDS,
  base: BASES,
  bazơ: BASES,
  kiềm: BASES,
  vôi: [['CaO', 'vôi sống CaO'], ['Ca(OH)2', 'vôi tôi Ca(OH)₂'], ['CaCO3', 'đá vôi CaCO₃']],
  alcohol: ALCOHOLS,
  ancol: ALCOHOLS,
  'iron oxide': FE_OXIDES,
  'oxide sắt': FE_OXIDES,
  'oxit sắt': FE_OXIDES,
  'sắt oxit': FE_OXIDES,
  'iron hydroxide': FE_OH,
  'sắt hiđroxit': FE_OH,
  'iron chloride': FE_CL,
  'sắt clorua': FE_CL,
  'iron sulfate': FE_SO4,
  'sắt sunfat': FE_SO4,
  'copper oxide': CU_OXIDES,
  'oxide đồng': CU_OXIDES,
  'oxit đồng': CU_OXIDES,
  'đồng oxit': CU_OXIDES,
};

/** công thức gõ chữ thường không lẫn với từ tiếng Việt / tiếng Anh ("cao" là chữ, không phải CaO) */
export const LOWER_OK = ['naoh', 'hcl', 'koh', 'nacl', 'hbr'];

/** giọng nói đọc rời từng âm: "a xít clo hi đric" → "axit clohiđric" (không thì "clo" thành khí Cl₂) */
export const JOIN: [RegExp, string][] = [
  [/a x[ií]t/giu, 'axit'], [/clo ?hi ?đ?dric|clo hi ?[đd]ric/giu, 'clohiđric'], [/sun ?(?:phu|fu) ?ric/giu, 'sunfuric'], [/ni tric/giu, 'nitric'],
  [/na tri(?!\p{L})/giu, 'natri'], [/hi ?[đd]r[ôo] ?x[ií]t/giu, 'hiđroxit'], [/hi đroxit/giu, 'hiđroxit'],
];
