/**
 * Cách gọi ngoài bảng chất: tên đời sống, chính tả khác ("ethylene", "etylen"), tên đại diện cho hỗn hợp ("dầu ăn"),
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
  'dầu ăn': 'Dầu ăn là hỗn hợp nhiều chất béo; bảng lấy triolein (gốc axit béo không no) làm đại diện.',
  'dầu dừa': 'Dầu dừa là hỗn hợp chất béo; bảng lấy tripanmitin làm đại diện (gốc no).',
  'mỡ lợn': 'Mỡ lợn là hỗn hợp chất béo; bảng lấy tristearin (gốc axit béo no) làm đại diện.',
  'mỡ động vật': 'Mỡ động vật là hỗn hợp chất béo; bảng lấy tristearin làm đại diện.',
  'mỡ bò': 'Mỡ bò là hỗn hợp chất béo; bảng lấy tristearin làm đại diện.',
  mỡ: 'Mỡ là hỗn hợp chất béo; bảng lấy tristearin làm đại diện.',
};
EXTRA_NAMES['mỡ'] = '(C17H35COO)3C3H5';

/** tên chỉ cả một nhóm chất: phải hỏi lại [công thức, nhãn] */
export const GROUPS: Record<string, [string, string][]> = {
  đường: [['C12H22O11', 'saccarozơ (đường ăn)'], ['C6H12O6', 'glucozơ (đường nho)']],
  'chất béo': [['(C17H33COO)3C3H5', 'triolein (dầu, lỏng)'], ['(C17H35COO)3C3H5', 'tristearin (mỡ, rắn)'], ['(C15H31COO)3C3H5', 'tripanmitin']],
  axit: [['HCl', 'axit clohiđric'], ['H2SO4', 'axit sunfuric'], ['HNO3', 'axit nitric'], ['CH3COOH', 'axit axetic']],
  bazơ: [['NaOH', 'natri hiđroxit'], ['KOH', 'kali hiđroxit'], ['Ca(OH)2', 'canxi hiđroxit']],
  kiềm: [['NaOH', 'natri hiđroxit'], ['KOH', 'kali hiđroxit'], ['Ca(OH)2', 'canxi hiđroxit']],
  vôi: [['CaO', 'vôi sống CaO'], ['Ca(OH)2', 'vôi tôi Ca(OH)₂'], ['CaCO3', 'đá vôi CaCO₃']],
  ancol: [['C2H5OH', 'ethanol'], ['CH3OH', 'methanol'], ['C3H5(OH)3', 'glixerol']],
  'oxit sắt': [['FeO', 'sắt(II) oxit'], ['Fe2O3', 'sắt(III) oxit'], ['Fe3O4', 'oxit sắt từ']],
  'sắt oxit': [['FeO', 'sắt(II) oxit'], ['Fe2O3', 'sắt(III) oxit'], ['Fe3O4', 'oxit sắt từ']],
  'sắt hiđroxit': [['Fe(OH)2', 'sắt(II) hiđroxit'], ['Fe(OH)3', 'sắt(III) hiđroxit']],
  'sắt clorua': [['FeCl2', 'sắt(II) clorua'], ['FeCl3', 'sắt(III) clorua']],
  'sắt sunfat': [['FeSO4', 'sắt(II) sunfat'], ['Fe2(SO4)3', 'sắt(III) sunfat']],
  'oxit đồng': [['CuO', 'đồng(II) oxit'], ['Cu2O', 'đồng(I) oxit']],
  'đồng oxit': [['CuO', 'đồng(II) oxit'], ['Cu2O', 'đồng(I) oxit']],
};

/** công thức gõ chữ thường không lẫn với từ tiếng Việt / tiếng Anh ("cao" là chữ, không phải CaO) */
export const LOWER_OK = ['naoh', 'hcl', 'koh', 'nacl', 'hbr'];
