/** Gõ bằng tên chất, công thức, hoặc trộn cả hai; nhập nhằng thì hỏi lại; không hiểu thì nói rõ. */
import {phenomena} from '../utils/chemReact/visual';
import {describe, expect, it} from 'vitest';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {matchChemEquation} from '../utils/chemBalanceBlueprint';
import {completeReaction} from '../utils/chemReact/complete';
import type {EquationMeta} from '../utils/chemBalanceBlueprint';

const meta = (q: string) => matchInstantStemBlueprint(q)?.meta as unknown as EquationMeta | undefined;
const eq = (q: string) => {
  const r = matchChemEquation(q)?.meta.reaction;
  return r ? `${r.left.join(' + ')} -> ${r.right.join(' + ')}` : null;
};

const OLEIN = '(C17H33COO)3C3H5';

describe('phản ứng từ tên chất, công thức, hoặc trộn', () => {
  it.each([
    ['dầu ăn + NaOH', `${OLEIN} + NaOH -> C17H33COONa + C3H5(OH)3`],
    ['dau an + NaOH', `${OLEIN} + NaOH -> C17H33COONa + C3H5(OH)3`],
    ['mỡ lợn + xút', '(C17H35COO)3C3H5 + NaOH -> C17H35COONa + C3H5(OH)3'],
    ['mỡ + xút', '(C17H35COO)3C3H5 + NaOH -> C17H35COONa + C3H5(OH)3'],
    ['ethanol + Na', 'C2H5OH + Na -> C2H5ONa + H2'],
    ['rượu etylic + natri', 'C2H5OH + Na -> C2H5ONa + H2'],
    ['c2h5oh + Na', 'C2H5OH + Na -> C2H5ONa + H2'],
    ['cồn + Na', 'C2H5OH + Na -> C2H5ONa + H2'],
    ['ammoniac + HCl', 'NH3 + HCl -> NH4Cl'],
    ['nh3 + hcl', 'NH3 + HCl -> NH4Cl'],
    ['ethylene + nước brom', 'C2H4 + Br2 -> C2H4Br2'],
    ['etylen + Br2', 'C2H4 + Br2 -> C2H4Br2'],
    ['giấm + bột nở', 'CH3COOH + NaHCO3 -> CH3COONa + CO2 + H2O'],
    ['propan-1-ol + Na', 'CH3CH2CH2OH + Na -> CH3CH2CH2ONa + H2'],
    ['saccharose thủy phân', 'C12H22O11 + H2O -> C6H12O6'],
  ])('%s', (q, want) => expect(eq(q)).toBe(want));

  it('glucozơ tráng bạc đọc "tráng bạc" là tên phản ứng, không phải kim loại bạc', () => {
    expect(eq('đường glucozơ tráng bạc')).toContain('Ag');
    expect(completeReaction('đường glucozơ tráng bạc')!.left[0]).toBe('C6H12O6');
  });

  it('chất đại diện cho hỗn hợp thì nói rõ', () => {
    expect(completeReaction('dầu ăn + NaOH')!.nameNote).toMatch(/triolein/);
  });

  it('chữ có dấu khác nghĩa không bị nhận nhầm ("với" không phải vôi, "giảm" không phải giấm)', () => {
    expect(eq('cho sắt tác dụng với axit clohiđric')).toBe('Fe + HCl -> FeCl2 + H2');
    expect(matchInstantStemBlueprint('giảm')?.meta?.substance).toBeUndefined();
  });
});

describe('nhập nhằng thì cho chọn, không hiểu thì nói rõ', () => {
  it.each(['đường + Cu(OH)2', 'axit + NaOH', 'chất béo + NaOH', 'H2SO4 đặc + đường'])('%s → hỏi lại, mỗi lựa chọn ra phản ứng đọc được', (q) => {
    const m = matchChemEquation(q)!;
    expect(m.meta.reaction).toBeUndefined();
    expect(m.meta.choose!.options.length).toBeGreaterThan(1);
    for (const o of m.meta.choose!.options) expect(matchChemEquation(o.text)?.meta.choose).toBeUndefined();
    expect(completeReaction(q)).toBeNull();
  });

  it.each(['dầu hỏa + NaOH', 'abcxyz + Na', 'xút + phèn'])('%s → nói chưa nhận ra chữ nào, không đoán từ phần còn lại', (q) => {
    const m = matchChemEquation(q)!;
    expect(m.meta.note).toMatch(/Chưa nhận ra/);
    expect(m.meta.reaction).toBeUndefined();
  });

  it.each(['x + y', 'a + b', 'khối lượng + vận tốc'])('%s không phải câu hóa học', (q) => expect(matchChemEquation(q)).toBeNull());
});

describe('cả câu chỉ là một chất → thẻ chất', () => {
  it.each([
    ['dầu ăn', OLEIN],
    ['dau an', OLEIN],
    ['ethylene', 'C2H4'],
    ['ethanol', 'C2H5OH'],
    ['tính chất của thuốc tím', 'KMnO4'],
    ['Na', 'Na'],
  ])('%s', (q, f) => expect(meta(q)?.substance).toBe(f));

  it('tên chỉ cả nhóm → cho chọn', () => expect(meta('axit')!.choose!.options.length).toBeGreaterThan(1));

  it.each([
    ['NH3', 'CHEM_MOLECULE_3D'],
    ['ammoniac', 'CHEM_MOLECULE_3D'],
    ['hormone ethylene', 'BIO_PLANT_GROWTH'],
    ['phân tử metan', 'CHEM_MOLECULE_3D'],
    ['chất béo', 'CHEM_LIPID_SOAP'],
    ['saccharose', 'CHEM_CARBOHYDRATE'],
    ['lên men rượu', 'BIO_METABOLISM_PATHWAYS'],
  ])('%s giữ mô hình chuyên đề cũ', (q, id) => expect(matchInstantStemBlueprint(q)?.templateId).toBe(id));

  it('"tin" (môn học) không phải thiếc', () => expect(meta('tin')?.substance).toBeUndefined());
});

describe('hiện tượng vẽ ra đúng khoa học', () => {
  const see = (q: string) => {
    const r = completeReaction(q)!;
    return phenomena(r.visual, r.none, r.dH).map((x) => x.text).join(' | ');
  };
  it('chất tan dùng ở dạng dung dịch thì không "tan dần"', () => {
    expect(see('KMnO4 + SO2')).not.toContain('tan dần');
    expect(see('glucozơ tráng bạc')).not.toContain('tan dần');
  });
  it('tráng bạc không có khí thoát ra', () => expect(see('glucozơ tráng bạc')).not.toContain('Khí'));
  it('iot sinh trong dung dịch KI không phải kết tủa', () => expect(see('Cl2 + KI')).not.toContain('Kết tủa'));
  it('chất rắn thật vẫn tan dần', () => expect(see('CaCO3 + HCl')).toContain('CaCO₃ tan dần'));
});

describe('điện phân ra đúng chất đã viết', () => {
  const engine = (q: string) => matchInstantStemBlueprint(q)?.templateId;
  it('chất mô hình Faraday không có thì mở Phòng phản ứng', () => {
    for (const q of ['điện phân CuCl2', 'điện phân dung dịch AgNO3', 'điện phân nước', 'điện phân nóng chảy NaCl']) expect(engine(q), q).toBe('CHEM_BALANCE_SCALE');
  });
  it('ba hệ có sẵn và câu chung chung vẫn mở mô hình Faraday', () => {
    for (const q of ['điện phân', 'điện phân dung dịch NaCl', 'điện phân dung dịch CuSO4']) expect(engine(q), q).toBe('CHEM_ELECTROLYSIS');
  });
});
