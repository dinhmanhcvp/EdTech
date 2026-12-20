import {describe, it, expect} from 'vitest';
import {catalog, completeReaction, entriesWith, parseQuery, reactionFromEntryId} from '../utils/chemReact/complete';
import {ruleProducts} from '../utils/chemReact/rules';
import {SUBSTANCES, substance, saltFormula, CATIONS, ANIONS} from '../utils/chemReact/substances';
import {COLOR_HEX} from '../utils/chemReact/colors';
import {propertyCard} from '../utils/chemReact/properties';
import {parseFormula, sideCounts} from '../utils/chemEquation';
import {matchChemEquation} from '../utils/chemBalanceBlueprint';
import {matchStemModel} from '../utils/localRouter';

const eq = (t: string) => {
  const r = completeReaction(t);
  return r ? `${r.left.join(' + ')} -> ${r.right.join(' + ')}` : null;
};

describe('danh mục phản ứng', () => {
  it('có nhiều phản ứng, mỗi dòng đọc được, mọi công thức hợp lệ và có trong dữ liệu chất', () => {
    const cat = catalog();
    expect(cat.length).toBeGreaterThan(450);
    const bad: string[] = [];
    for (const e of cat) for (const f of [...e.left, ...e.right]) if (!parseFormula(f) || !substance(f)) bad.push(`${f} :: ${e.line.slice(0, 50)}`);
    expect(bad).toEqual([]);
  });
  it('mọi phản ứng có sản phẩm đều cân bằng được (bảo toàn từng nguyên tố)', () => {
    const bad: string[] = [];
    for (const e of catalog()) {
      if (e.none) continue;
      if (!e.coefs) {
        bad.push(`không cân bằng: ${e.line.slice(0, 60)}`);
        continue;
      }
      const L = sideCounts(e.left.map((f) => parseFormula(f)!), e.coefs.slice(0, e.left.length));
      const R = sideCounts(e.right.map((f) => parseFormula(f)!), e.coefs.slice(e.left.length));
      if (JSON.stringify(Object.entries(L).sort()) !== JSON.stringify(Object.entries(R).sort())) bad.push(`lệch: ${e.line.slice(0, 60)}`);
    }
    expect(bad).toEqual([]);
  });
  it('màu trong gợi ý và trong dữ liệu chất đều có mã màu', () => {
    const names = new Set<string>();
    for (const s of SUBSTANCES) {
      names.add(s.color);
      if (s.aqColor) names.add(s.aqColor);
    }
    for (const e of catalog()) for (const k of ['from', 'to', 'flame', 'smoke']) if (e.hints[k]) names.add(e.hints[k]);
    expect([...names].filter((n) => !(n in COLOR_HEX))).toEqual([]);
  });
});

describe('dữ liệu chất và muối sinh từ bảng ion', () => {
  it('công thức muối đúng hóa trị', () => {
    const c = (s: string, z?: number) => CATIONS.find((x) => x.sym === s && (z == null || x.z === z))!;
    const a = (s: string) => ANIONS.find((x) => x.sym === s)!;
    expect(saltFormula(c('Al'), a('SO4'))).toBe('Al2(SO4)3');
    expect(saltFormula(c('NH4'), a('CO3'))).toBe('(NH4)2CO3');
    expect(saltFormula(c('Ca'), a('PO4'))).toBe('Ca3(PO4)2');
    expect(saltFormula(c('Fe', 3), a('Cl'))).toBe('FeCl3');
    expect(saltFormula(c('Ca'), a('CH3COO'))).toBe('(CH3COO)2Ca');
  });
  it('tính tan, màu kết tủa, nhiệt tạo thành của ion', () => {
    expect(substance('AgCl')?.soluble).toBe('không');
    expect(substance('AgCl')?.color).toBe('trắng');
    expect(substance('AgI')?.color).toBe('vàng');
    expect(substance('Cu(OH)2')?.color).toBe('xanh lam');
    expect(substance('Fe(OH)3')?.color).toBe('nâu đỏ');
    expect(substance('BaSO4')?.soluble).toBe('không');
    expect(substance('CuSO4')?.aqColor).toBe('xanh lam');
    expect(substance('NaCl')?.hf?.aq).toBeCloseTo(-407.3, 1);
    expect(substance('NaOH')?.cls).toBe('bazơ kiềm');
    expect(substance('Al(OH)3')?.cls).toBe('hiđroxit lưỡng tính');
  });
  it('thẻ tính chất gộp tính chất riêng, theo anion và theo nhóm', () => {
    const c = propertyCard(substance('AgNO3')!);
    expect(c.chemical.join(' ')).toContain('halogenua');
    expect(c.chemical.join(' ')).toContain('Bị nhiệt phân');
    expect(propertyCard(substance('HNO3')!).chemical.join(' ')).toContain('thụ động');
    expect(propertyCard(substance('Na')!).hazard).toBeTruthy();
  });
});

describe('hoàn thành phương trình: chỉ vế trái', () => {
  it('kim loại + axit, trung hòa, trao đổi có kết tủa', () => {
    expect(eq('Zn + HCl')).toBe('Zn + HCl -> ZnCl2 + H2');
    expect(eq('Fe + HCl')).toBe('Fe + HCl -> FeCl2 + H2');
    expect(eq('HCl + NaOH')).toBe('HCl + NaOH -> NaCl + H2O');
    expect(eq('CuSO4 + NaOH')).toBe('CuSO4 + NaOH -> Cu(OH)2 + Na2SO4');
    expect(eq('BaCl2 + Na2SO4')).toBe('BaCl2 + Na2SO4 -> BaSO4 + NaCl');
  });
  it('điều kiện đặc / loãng / nguội chọn đúng sản phẩm khử', () => {
    expect(eq('Cu + HNO3 đặc')).toBe('Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O');
    expect(eq('Cu + HNO3 loãng')).toBe('Cu + HNO3 -> Cu(NO3)2 + NO + H2O');
    expect(eq('Cu + HNO3')).toBe('Cu + HNO3 -> Cu(NO3)2 + NO + H2O'); // mặc định loãng, có nút chuyển sang đặc
    expect(completeReaction('Cu + HNO3')!.alternatives.some((a) => a.label.includes('NO₂'))).toBe(true);
    expect(eq('Fe + H2SO4 đặc nóng')).toBe('Fe + H2SO4 -> Fe2(SO4)3 + SO2 + H2O');
    expect(eq('Fe + H2SO4 loãng')).toBe('Fe + H2SO4 -> FeSO4 + H2');
    expect(eq('Cu + H2SO4 (đặc, t°)')).toBe('Cu + H2SO4 -> CuSO4 + SO2 + H2O');
    const passive = completeReaction('Fe + HNO3 đặc nguội')!;
    expect(passive.none).toBe(true);
    expect(passive.note).toContain('thụ động');
    expect(completeReaction('Al + H2SO4 đặc nguội')!.none).toBe(true);
  });
  it('chỉ viết chất chính: bảng thêm chất cần cho đủ phương trình', () => {
    const r = completeReaction('Al + NaOH')!;
    expect(r.right).toEqual(['NaAlO2', 'H2']);
    expect(r.added).toEqual(['H2O']);
    expect(r.coefs).toEqual([2, 2, 2, 2, 3]);
    expect(eq('KMnO4 + HCl')).toBe('KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O');
    expect(completeReaction('KMnO4 + HCl')!.coefs).toEqual([2, 16, 2, 2, 5, 8]);
    expect(eq('C2H5OH + CH3COOH')).toBe('C2H5OH + CH3COOH -> CH3COOC2H5 + H2O');
    expect(eq('glucozơ + AgNO3 + NH3')).toBe('C6H12O6 + AgNO3 + NH3 + H2O -> C5H11O5COONH4 + Ag + NH4NO3');
  });
  it('một chất: nhiệt phân, điện phân', () => {
    expect(eq('KMnO4')).toBe('KMnO4 -> K2MnO4 + MnO2 + O2');
    expect(eq('nhiệt phân KClO3')).toBe('KClO3 -> KCl + O2');
    expect(eq('CaCO3 (t°)')).toBe('CaCO3 -> CaO + CO2');
    expect(eq('Cu(NO3)2 t°')).toBe('Cu(NO3)2 -> CuO + NO2 + O2');
    expect(eq('điện phân nóng chảy NaCl')).toBe('NaCl -> Na + Cl2');
    expect(eq('điện phân dung dịch NaCl có màng ngăn')).toBe('NaCl + H2O -> NaOH + H2 + Cl2');
  });
  it('không xảy ra phản ứng thì nói lí do', () => {
    expect(completeReaction('Cu + HCl')!.note).toContain('sau H');
    expect(completeReaction('NaCl + KNO3')!.none).toBe(true);
    expect(completeReaction('Cu + FeSO4')!.none).toBe(true);
    expect(completeReaction('Ag + H2SO4 loãng')!.none).toBe(true);
    expect(completeReaction('BaSO4 + HCl')!.none).toBe(true);
  });
});

describe('hoàn thành phương trình: viết thiếu', () => {
  it('thiếu sản phẩm, thiếu chất tham gia', () => {
    expect(eq('Fe + HCl → FeCl2 + ?')).toBe('Fe + HCl -> FeCl2 + H2');
    expect(eq('? + HCl → NaCl + H2O')).toBe('HCl + NaOH -> NaCl + H2O');
    expect(eq('Fe + ? → FeCl3')).toBe('Fe + Cl2 -> FeCl3');
    expect(eq('? → CaO + CO2')).toBe('CaCO3 -> CaO + CO2');
    expect(eq('Cu + ? → Cu(NO3)2 + NO2 + H2O')).toBe('Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O');
  });
  it('vế phải chỉ ghi "→" thì máy tìm sản phẩm', () => {
    expect(eq('Al + HCl →')).toBe('Al + HCl -> AlCl3 + H2');
  });
});

describe('hoàn thành phương trình: chữ tiếng Việt', () => {
  it('tên chất, động từ, điều kiện', () => {
    expect(eq('cho sắt tác dụng với axit clohiđric')).toBe('Fe + HCl -> FeCl2 + H2');
    expect(eq('nhiệt phân thuốc tím')).toBe('KMnO4 -> K2MnO4 + MnO2 + O2');
    expect(eq('đốt cháy magie')).toBe('Mg + O2 -> MgO');
    expect(eq('sục khí CO2 vào nước vôi trong')).toBe('CO2 + Ca(OH)2 -> CaCO3 + H2O');
    expect(eq('cho đinh sắt vào dung dịch CuSO4')).toBe('Fe + CuSO4 -> FeSO4 + Cu');
    expect(eq('cho đồng vào axit nitric đặc')).toBe('Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O');
    expect(eq('cho natri vào nước')).toBe('Na + H2O -> NaOH + H2');
    expect(eq('đốt cháy metan')).toBe('CH4 + O2 -> CO2 + H2O');
    expect(eq('nhỏ dung dịch AgNO3 vào dung dịch NaCl')).toBe('AgNO3 + NaCl -> AgCl + NaNO3');
  });
  it('dư / thiếu', () => {
    expect(eq('CO2 dư + Ca(OH)2')).toBe('CO2 + Ca(OH)2 -> Ca(HCO3)2');
    expect(eq('AlCl3 + NaOH dư')).toBe('AlCl3 + NaOH -> NaAlO2 + NaCl + H2O');
    expect(parseQuery('AlCl3 + NaOH dư')!.cond.has('dư:NaOH')).toBe(true);
  });
  it('"đồng phân", "đặc điểm" không bị đọc thành chất / điều kiện', () => {
    expect(parseQuery('đồng phân của C4H10')!.left).toEqual(['C4H10']);
    expect(parseQuery('đặc điểm của Fe + HCl')!.cond.has('đặc')).toBe(false);
  });
});

describe('luật tổng quát (ngoài danh mục)', () => {
  const r = (xs: string[], c: string[] = []) => {
    const out = ruleProducts(xs, new Set(c));
    return out && 'products' in out ? {...out, products: [...out.products].sort()} : out;
  };
  const S = (...xs: string[]) => ({products: xs.sort()});
  it('trao đổi ion theo bảng tính tan', () => {
    expect(r(['K2CO3', 'HNO3'])).toMatchObject(S('KNO3', 'CO2', 'H2O'));
    expect(r(['Na2S', 'Pb(NO3)2'])).toMatchObject(S('PbS', 'NaNO3'));
    expect(r(['NH4Cl', 'KOH'])).toMatchObject(S('KCl', 'NH3', 'H2O'));
    expect(r(['ZnCl2', 'KOH'])).toMatchObject(S('Zn(OH)2', 'KCl'));
    expect(r(['KCl', 'NaNO3'])).toMatchObject({none: true});
    expect(r(['CaCO3', 'NaCl'])).toMatchObject({none: true});
  });
  it('kim loại + muối theo dãy hoạt động', () => {
    expect(r(['Mg', 'AgNO3'])).toMatchObject(S('Mg(NO3)2', 'Ag'));
    expect(r(['Zn', 'Pb(NO3)2'])).toMatchObject(S('Zn(NO3)2', 'Pb'));
    expect(r(['Pb', 'ZnCl2'])).toMatchObject({none: true});
  });
  it('kim loại + phi kim, oxit, khử oxit, hữu cơ', () => {
    expect(r(['Zn', 'Cl2'])).toMatchObject(S('ZnCl2'));
    expect(r(['Ni', 'O2'])).toMatchObject(S('NiO'));
    expect(r(['BaO', 'H2O'])).toMatchObject(S('Ba(OH)2'));
    expect(r(['SO3', 'KOH'])).toMatchObject(S('K2SO4', 'H2O'));
    expect(r(['PbO', 'H2'])).toMatchObject(S('Pb', 'H2O'));
    expect(r(['MgO', 'H2'])).toMatchObject({none: true});
    expect(r(['C4H8', 'Br2'])).toMatchObject(S('C4H8Br2'));
    expect(r(['C2H6', 'Cl2'])).toMatchObject(S('C2H5Cl', 'HCl'));
    expect(r(['C2H5COOH', 'NaOH'])).toMatchObject(S('C2H5COONa', 'H2O'));
    expect(r(['C5H12', 'O2'])).toMatchObject(S('CO2', 'H2O'));
  });
});

describe('thí nghiệm mô phỏng, hiện tượng, nhiệt', () => {
  it('kết tủa, màu dung dịch, khí, kim loại bám', () => {
    const a = completeReaction('CuSO4 + NaOH')!;
    expect(a.visual.setup).toBe('tube');
    expect(a.visual.ppt?.formula).toBe('Cu(OH)2');
    expect(a.visual.ppt?.colorName).toBe('xanh lam');
    const b = completeReaction('Fe + CuSO4')!;
    expect(b.visual.deposit?.formula).toBe('Cu');
    expect(b.visual.liquidFromName).toBe('xanh lam');
    const c = completeReaction('Cu + HNO3 đặc')!;
    expect(c.visual.gas?.formula).toBe('NO2');
    expect(c.visual.gas?.colorName).toBe('nâu đỏ');
    expect(c.visual.liquidToName).toBe('xanh lam');
    expect(c.visual.solid?.formula).toBe('Cu');
  });
  it('dụng cụ theo loại phản ứng', () => {
    expect(completeReaction('đốt cháy magie')!.visual.setup).toBe('burn');
    expect(completeReaction('đốt cháy magie')!.visual.light).toBe(true);
    expect(completeReaction('KMnO4')!.visual.setup).toBe('heat');
    expect(completeReaction('CuO + H2')!.visual.solidTo?.formula).toBe('Cu');
    expect(completeReaction('điện phân dung dịch CuSO4')!.visual.setup).toBe('electro');
    expect(completeReaction('NH3 + HCl')!.visual.setup).toBe('gas');
    expect(completeReaction('NH3 + HCl')!.visual.smoke).toBeTruthy();
  });
  it('ΔH từ nhiệt tạo thành chuẩn: trung hòa ≈ −55,8 kJ, đốt metan ≈ −890 kJ', () => {
    expect(completeReaction('HCl + NaOH')!.dH).toBeCloseTo(-55.8, 1);
    expect(completeReaction('CH4 + O2')!.dH).toBeCloseTo(-890.3, 0);
    expect(completeReaction('Zn + HCl')!.visual.heat).toBe('exo');
    expect(completeReaction('CaCO3 (t°)')!.visual.heat).toBe('endo');
    expect(completeReaction('HCl + NaOH')!.observations.some((o) => o.includes('tỏa nhiệt'))).toBe(true);
  });
  it('hiện tượng tự viết khi danh mục không ghi', () => {
    const r = completeReaction('Na2S + Pb(NO3)2')!;
    expect(r.source).toBe('rule');
    expect(r.observations.join(' ')).toContain('kết tủa đen');
  });
  it('phản ứng khác của một chất và chuyển phương án', () => {
    const rel = entriesWith('Cu');
    expect(rel.length).toBeGreaterThan(5);
    const alt = completeReaction('Cu + HNO3')!.alternatives[0];
    expect(reactionFromEntryId(alt.entryId)).toBeTruthy();
  });
});

describe('định tuyến bảng', () => {
  it('vế trái, câu tiếng Việt có động từ → Phòng phản ứng (CHEM_BALANCE_SCALE) kèm phản ứng hoàn chỉnh', () => {
    for (const t of ['Mg + HCl', 'Cu + HNO3 đặc', 'Fe + HCl → FeCl2 + ?', 'cho sắt tác dụng với axit clohiđric', 'nhiệt phân thuốc tím', 'đốt cháy magie']) {
      expect(matchStemModel(t)?.templateId, t).toBe('CHEM_BALANCE_SCALE');
    }
    const m = matchChemEquation('Cu + HNO3 đặc')!;
    expect(m.meta.reaction?.right).toEqual(['Cu(NO3)2', 'NO2', 'H2O']);
    expect(m.parameters.map((p) => p.label)).toEqual(['Hệ số Cu', 'Hệ số HNO₃', 'Hệ số Cu(NO₃)₂', 'Hệ số NO₂', 'Hệ số H₂O']);
  });
  it('không cướp câu của mô phỏng khác', () => {
    expect(matchStemModel('điện phân dung dịch NaCl')?.templateId).not.toBe('CHEM_BALANCE_SCALE');
    expect(matchStemModel('tốc độ phản ứng')?.templateId).not.toBe('CHEM_BALANCE_SCALE');
    expect(matchStemModel('cho tam giác ABC, AH vuông góc BC')?.templateId).not.toBe('CHEM_BALANCE_SCALE');
    expect(matchStemModel('tính diện tích tam giác ABC')?.templateId).not.toBe('CHEM_BALANCE_SCALE');
    expect(matchStemModel('đồng phân của C4H10')?.templateId).not.toBe('CHEM_BALANCE_SCALE');
  });
});
