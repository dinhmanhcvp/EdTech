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
      if (e.none || e.test) continue;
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
    expect(substance('NaOH')?.cls).toBe('base kiềm');
    expect(substance('Al(OH)3')?.cls).toBe('hydroxide lưỡng tính');
  });
  it('thẻ tính chất gộp tính chất riêng, theo anion và theo nhóm', () => {
    const c = propertyCard(substance('AgNO3')!);
    expect(c.chemical.join(' ')).toContain('halide');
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
    expect(r.right).toEqual(['Na[Al(OH)4]', 'H2']); // cách viết phức chất của SGK 2018
    expect(r.added).toEqual(['H2O']);
    expect(r.coefs).toEqual([2, 2, 6, 2, 3]);
    expect(r.legacy).toBe('2Al + 2NaOH + 2H₂O → 2NaAlO₂ + 3H₂');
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
    expect(eq('AlCl3 + NaOH dư')).toBe('AlCl3 + NaOH -> Na[Al(OH)4] + NaCl');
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

describe('phương trình ion thu gọn', () => {
  const net = (t: string) => completeReaction(t)?.ionic?.net;
  it('trao đổi, trung hòa, kết tủa, khí: lược ion không tham gia', () => {
    expect(net('HCl + NaOH')).toBe('H⁺ + OH⁻ → H₂O');
    expect(net('CuSO4 + NaOH')).toBe('Cu²⁺ + 2OH⁻ → Cu(OH)₂↓');
    expect(net('BaCl2 + Na2SO4')).toBe('Ba²⁺ + SO₄²⁻ → BaSO₄↓');
    expect(net('CaCO3 + HCl')).toBe('CaCO₃ + 2H⁺ → Ca²⁺ + CO₂↑ + H₂O');
    expect(net('NH4Cl + NaOH')).toBe('NH₄⁺ + OH⁻ → NH₃↑ + H₂O');
    expect(net('AgNO3 + NaCl')).toBe('Ag⁺ + Cl⁻ → AgCl↓');
    expect(net('CH3COOH + NaOH')).toBe('CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O'); // axit yếu giữ dạng phân tử
    const r = completeReaction('BaCl2 + Na2SO4')!;
    expect(r.ionic!.full).toBe('Ba²⁺ + 2Cl⁻ + 2Na⁺ + SO₄²⁻ → BaSO₄↓ + 2Na⁺ + 2Cl⁻');
    expect(r.ionic!.spectators.sort()).toEqual(['Cl⁻', 'Na⁺']);
  });
  it('kim loại, oxi hóa – khử, phức chất', () => {
    expect(net('Fe + CuSO4')).toBe('Fe + Cu²⁺ → Fe²⁺ + Cu');
    expect(net('Cu + HNO3 đặc')).toBe('Cu + 4H⁺ + 2NO₃⁻ → Cu²⁺ + 2NO₂↑ + 2H₂O');
    expect(net('Al + NaOH')).toBe('2Al + 2OH⁻ + 6H₂O → 2[Al(OH)₄]⁻ + 3H₂↑');
    expect(net('CuSO4 + NH3 dư')).toBe('Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺');
  });
  it('không lập khi không phải dung dịch, polime hay không phản ứng', () => {
    expect(completeReaction('đốt cháy magie')!.ionic).toBeUndefined();
    expect(completeReaction('nCH2=CH2 →')!.ionic).toBeUndefined();
    expect(completeReaction('NaCl + KNO3')!.ionic).toBeUndefined();
  });
});

describe('phức chất viết ngoặc vuông (SGK 2018)', () => {
  it('đọc được công thức có ngoặc vuông', () => {
    expect(parseFormula('Na[Al(OH)4]')).toEqual({Na: 1, Al: 1, O: 4, H: 4});
    expect(parseFormula('[Cu(NH3)4]SO4')).toEqual({Cu: 1, N: 4, H: 12, S: 1, O: 4});
  });
  it('kết quả đổi sang cách viết mới, giữ cách viết cũ để đối chiếu; viết kiểu nào cũng tra được', () => {
    expect(eq('Al2O3 + NaOH')).toBe('Al2O3 + NaOH + H2O -> Na[Al(OH)4]');
    expect(eq('Al(OH)3 + NaOH')).toBe('Al(OH)3 + NaOH -> Na[Al(OH)4]');
    expect(eq('Zn(OH)2 + NaOH')).toBe('Zn(OH)2 + NaOH -> Na2[Zn(OH)4]');
    expect(eq('Na[Al(OH)4] + CO2')).toBe('Na[Al(OH)4] + CO2 -> Al(OH)3 + NaHCO3');
    expect(eq('NaAlO2 + CO2 + H2O')).toBe('Na[Al(OH)4] + CO2 -> Al(OH)3 + NaHCO3');
    expect(eq('AgNO3 + NH3')).toBe('AgNO3 + NH3 + H2O -> [Ag(NH3)2]OH + NH4NO3');
    expect(eq('CuSO4 + NH3 dư')).toBe('CuSO4 + NH3 -> [Cu(NH3)4]SO4');
    expect(eq('AgCl + NH3')).toBe('AgCl + NH3 -> [Ag(NH3)2]Cl');
    expect(eq('CH3CHO + [Ag(NH3)2]OH')).toBe('CH3CHO + [Ag(NH3)2]OH -> CH3COONH4 + Ag + NH3 + H2O');
  });
  it('phương trình hai vế người viết giữ nguyên cách viết cũ', () => {
    const r = completeReaction('Al + NaOH + H2O → NaAlO2 + H2')!;
    expect(r.right).toEqual(['NaAlO2', 'H2']);
    expect(r.legacy).toBeUndefined();
  });
});

describe('polime và peptit', () => {
  it('trùng hợp: hệ số n, công thức cấu tạo, cân bằng theo mắt xích', () => {
    const r = completeReaction('nCH2=CH2 →')!;
    expect(r.right).toEqual(['(C2H4)n']);
    expect(r.coefText).toEqual(['n', null]);
    expect(r.show).toBe('nCH₂=CH₂ → (–CH₂–CH₂–)ₙ');
    expect(r.visual.setup).toBe('poly');
    expect(eq('nCH2=CHCl')).toBe('C2H3Cl -> (C2H3Cl)n');
    expect(eq('nC4H6 + nC8H8 →')).toBe('C4H6 + C8H8 -> (C12H14)n');
    expect(eq('C2H4 trùng hợp →')).toBe('C2H4 -> (C2H4)n');
  });
  it('trùng ngưng tách nước', () => {
    const r = completeReaction('nH2N[CH2]5COOH →')!;
    expect(r.right).toEqual(['(C6H11NO)n', 'H2O']);
    expect(r.coefText).toEqual(['n', null, 'n']);
    expect(r.visual.poly?.byproduct).toBe('H2O');
    expect(eq('nH2N[CH2]6NH2 + nHOOC[CH2]4COOH →')).toBe('H2N[CH2]6NH2 + HOOC[CH2]4COOH -> (C12H22N2O2)n + H2O');
    expect(completeReaction('nH2N[CH2]6NH2 + nHOOC[CH2]4COOH →')!.coefText).toEqual(['n', 'n', null, '2n']);
  });
  it('peptit: viết tắt Gly/Ala, tạo và thủy phân, màu biure', () => {
    expect(eq('Gly + Ala')).toBe('H2NCH2COOH + CH3CH(NH2)COOH -> H2NCH2CONHCH(CH3)COOH + H2O');
    expect(eq('Gly + Gly')).toBe('H2NCH2COOH -> H2NCH2CONHCH2COOH + H2O');
    expect(completeReaction('Gly + Gly')!.coefs).toEqual([2, 1, 1]);
    expect(eq('Gly-Ala + H2O')).toBe('H2NCH2CONHCH(CH3)COOH + H2O -> H2NCH2COOH + CH3CH(NH2)COOH');
    const b = completeReaction('Gly-Ala-Gly + Cu(OH)2')!;
    expect(b.test).toBe(true);
    expect(b.none).toBe(false);
    expect(b.visual.liquidToName).toBe('tím');
    expect(completeReaction('Gly-Ala + Cu(OH)2')!.none).toBe(true);
  });
  it('liên kết sang mô hình chuyên đề có sẵn thay vì thay thế', () => {
    expect(completeReaction('nCH2=CH2 →')!.related?.id).toBe('CHEM_POLYMER');
    expect(completeReaction('Gly + Ala')!.related?.id).toBe('CHEM_AMINO_PROTEIN');
    expect(completeReaction('điện phân nóng chảy NaCl')!.related?.id).toBe('CHEM_ELECTROLYSIS');
    expect(completeReaction('CuSO4 + NH3 dư')!.related?.id).toBe('CHEM_TRANSITION_COMPLEX');
  });
});

describe('không va chạm với mô hình chuyên đề của mô-đun Hóa', () => {
  it('câu chữ chủ đề vẫn mở mô hình có sẵn', () => {
    const not = (t: string) => expect(matchStemModel(t)?.templateId, t).not.toBe('CHEM_BALANCE_SCALE');
    for (const t of ['trùng hợp', 'trùng ngưng', 'trùng hợp etilen', 'polymer', 'mắt xích', 'nylon-6,6', 'liên kết peptide', 'protein', 'amino acid', 'điểm đẳng điện', 'xà phòng hóa chất béo', 'phản ứng cộng HBr vào anken', 'quy tắc Markovnikov', 'điện phân dung dịch NaCl', 'ion kim loại chuyển tiếp', 'số phối trí']) not(t);
  });
  it('công thức phản ứng polime, peptit, phức mở Phòng phản ứng', () => {
    for (const t of ['nCH2=CH2 →', 'Gly + Ala', 'CuSO4 + NH3 dư', 'Al + NaOH']) expect(matchStemModel(t)?.templateId, t).toBe('CHEM_BALANCE_SCALE');
  });
});

describe('chất ít tan, phương trình sai, đọc rời, chất dư', () => {
  const run = (t: string) => {
    const r = completeReaction(t)!;
    return r.none ? 'không' : `${r.left.join('+')}>${r.right.join('+')}`;
  };
  it.each([
    ['FeCl3 + Ca(OH)2', 'Fe(OH)3'], ['CuSO4 + Ca(OH)2', 'Cu(OH)2'], ['MgCl2 + Ca(OH)2', 'Mg(OH)2'], ['K2CO3 + Ca(OH)2', 'CaCO3'],
    ['CH3COOH + Ca(OH)2', '(CH3COO)2Ca'], ['H3PO4 + Ca(OH)2', 'Ca3(PO4)2'], ['H2S + Ca(OH)2', 'CaS'], ['CaSO4 + Na2CO3', 'CaCO3'],
  ])('ít tan vẫn phản ứng: %s', (t, has) => expect(run(t)).toContain(has));

  it.each(['Cu + HCl → CuCl2 + H2', 'Ag + HCl → AgCl + H2', 'Cu + H2SO4 loãng → CuSO4 + H2', 'NaCl + KNO3 → NaNO3 + KCl', 'Al2O3 + H2 → Al + H2O'])('phương trình viết sai: %s', (t) => {
    expect(completeReaction(t)!.none).toBe(true);
    expect(completeReaction(t)!.note).toContain('không xảy ra');
  });
  it('sai sản phẩm thì nhắc; đúng thì không nhắc', () => {
    expect(completeReaction('Fe + HCl → FeCl3 + H2')!.note).toContain('FeCl₂');
    for (const t of ['Fe + HCl → FeCl2 + H2', 'Zn(OH)2 + NaOH → Na2ZnO2 + H2O', 'CuS + HNO3 → Cu(NO3)2 + H2SO4 + NO + H2O']) {
      expect(completeReaction(t)!.none, t).toBe(false);
      expect(completeReaction(t)!.note, t).toBe('');
    }
  });

  it('methane không làm mất màu nước bromine, có ánh sáng thì thế', () => {
    expect(run('CH4 + Br2')).toBe('không');
    expect(run('CH4 + Br2 (as)')).toContain('CH3Br');
  });

  it.each([
    ['axit clo hi đric', 'HCl'], ['a xít clo hi đric', 'HCl'], ['axit sun phu ric', 'H2SO4'], ['axit ni tric', 'HNO3'], ['na tri hi đrô xít', 'NaOH'],
  ])('đọc rời: %s', (said, f) => expect(parseQuery(`cho ${said} tác dụng với sắt`)!.left.filter((x) => x !== 'Fe')).toEqual([f]));

  it.each([
    ['HCl dư + NaAlO2', 'AlCl3'], ['Fe dư + HNO3 loãng', 'Fe(NO3)2'], ['Fe dư + H2SO4 đặc, nóng', 'FeSO4'], ['Ba(OH)2 dư + Al2(SO4)3', 'Ba[Al(OH)4]2+BaSO4'],
    ['NaOH dư + ZnSO4', 'Na2[Zn(OH)4]+Na2SO4'], ['Fe dư + AgNO3', 'Fe(NO3)2+Ag'], ['AlCl3 dư + NaOH', 'Al(OH)3+NaCl'],
    ['Ca(HCO3)2 + NaOH', 'CaCO3+Na2CO3'], ['Ca(HCO3)2 dư + NaOH', 'CaCO3+NaHCO3'], ['Ba(HCO3)2 + NaOH', 'BaCO3+Na2CO3'], ['Ca(HCO3)2 + Ca(OH)2', 'CaCO3+H2O'], ['Ba(HCO3)2 + Ba(OH)2', 'BaCO3+H2O'],
  ])('%s', (t, has) => expect(run(t)).toContain(has));
});
