/** Đề tính theo phương trình: đúng chất, đúng lượng, đúng vai trò; chữ hiện ra và lời kể không có số tính ra. */
import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, fireEvent, render} from '@testing-library/react';
import React from 'react';
import {ReactionStudio} from '../engines/ReactionStudio';
import {ChemAmounts, amountsTell} from '../engines/ChemAmounts';
import type {EquationMeta} from '../utils/chemBalanceBlueprint';
import {problemModel, readProblem} from '../utils/problem';
import {VeilContext, veilSpoken} from '../utils/problem/veil';
import {completeReaction} from '../utils/chemReact/complete';
import {liveState} from '../utils/liveModel';

/** "chất:chữ của đề", vai trò product thêm "*" */
const CASES: [string, string[]][] = [
  ['Cho 5,6 g sắt tác dụng hết với dung dịch HCl dư. Tính thể tích khí hydrogen ở đkc.', ['Fe:5,6 g', 'HCl:dư']],
  ['Hòa tan 6,5 g zinc vào 200 mL dung dịch HCl 1 M. Tính khối lượng muối thu được.', ['Zn:6,5 g', 'HCl:200 mL', 'HCl:1 M']],
  ['Đốt cháy 2,479 L khí methane (đkc). Tính thể tích khí oxygen cần dùng.', ['CH4:2,479 L']],
  ['Dẫn 0,1 mol CO2 vào 150 mL dung dịch NaOH 1M. Tính khối lượng muối thu được.', ['CO2:0,1 mol', 'NaOH:150 mL', 'NaOH:1 M']],
  ['Cho 10 g đá vôi tác dụng với 200 g dung dịch HCl 7,3%. Tính thể tích khí thoát ra.', ['CaCO3:10 g', 'HCl:200 g', 'HCl:7,3 %']],
  ['Cho năm phẩy sáu gam sắt tác dụng với dung dịch axit clohiđric dư, tính thể tích khí hiđro ở đktc.', ['Fe:5,6 g', 'HCl:dư']],
  ['Cho 6,5 gam kẽm phản ứng hết với lượng dư dung dịch axit sunfuric loãng. Tính khối lượng muối.', ['Zn:6,5 g', 'H2SO4:dư']],
  ['Cho Fe tác dụng với dung dịch HCl, thu được 2,479 L khí H2 (đkc). Tính khối lượng sắt đã dùng.', ['H2:2,479 L*']],
  ['Cho zinc tác dụng với dung dịch HCl dư, sau phản ứng thu được 2,24 lít khí (đktc). Tính khối lượng zinc.', ['H2:2,24 l*', 'HCl:dư']],
  ['Cho đinh sắt vào dung dịch CuSO4 dư, phản ứng sinh ra 6,4 g chất rắn màu đỏ. Tính khối lượng sắt tan.', ['Cu:6,4 g*', 'CuSO4:dư']],
  ['Cho 100 mL dung dịch BaCl2 1M tác dụng với dung dịch Na2SO4 dư. Tính khối lượng kết tủa thu được.', ['BaCl2:100 mL', 'BaCl2:1 M', 'Na2SO4:dư']],
  ['Trung hòa 200 ml dung dịch NaOH 1M bằng dung dịch H2SO4 0,5M. Tính thể tích dung dịch acid cần dùng.', ['NaOH:200 ml', 'NaOH:1 M', 'H2SO4:0,5 M']],
  ['Cho 4,6 g sodium vào nước dư. Tính thể tích khí thu được ở đkc.', ['Na:4,6 g', 'H2O:dư']],
  ['Đốt cháy hoàn toàn 5,4 g nhôm trong khí oxi dư. Tính khối lượng oxide tạo thành.', ['Al:5,4 g', 'O2:dư']],
  ['Cho hỗn hợp gồm 5,6 g Fe và 6,4 g Cu vào dung dịch HCl dư. Tính thể tích khí thoát ra.', ['Cu:6,4 g', 'Fe:5,6 g', 'HCl:dư']],
  ['Cho 12 g hỗn hợp sắt và đồng vào dung dịch HCl dư, thu được 2,479 L khí ở đkc. Tính phần trăm mỗi kim loại.', []],
  ['Nung 20 g CaCO3 ở nhiệt độ cao, thu được 8,96 g CaO. Tính hiệu suất phản ứng.', ['CaCO3:20 g', 'CaO:8,96 g*']],
  ['Cho 0,2 mol Mg tác dụng với 0,5 mol HCl. Chất nào còn dư và dư bao nhiêu?', ['Mg:0,2 mol', 'HCl:0,5 mol']],
  ['Cho 16 g copper(II) oxide tác dụng với 100 g dung dịch sulfuric acid 20%. Tính nồng độ muối sau phản ứng.', ['CuO:16 g', 'H2SO4:100 g', 'H2SO4:20 %']],
  ['Cho 200 ml dung dịch 1M HCl tác dụng với 13 g kẽm. Tính thể tích khí sinh ra.', ['HCl:200 ml', 'HCl:1 M', 'Zn:13 g']],
  ['Cho sắt có khối lượng 11,2 g tác dụng với dung dịch đồng(II) sunfat nồng độ 0,5 M dư. Tính khối lượng đồng.', ['Fe:11,2 g', 'CuSO4:0,5 M']],
  ['cho 5,6 g sat tac dung voi dung dich HCl du, tinh the tich khi hidro', ['Fe:5,6 g', 'HCl:dư']],
];

const read = (text: string) => {
  const got = readProblem(text)!;
  return {got, meta: got.bp.meta as unknown as EquationMeta & {given: [string, number][]}};
};
afterEach(cleanup);

describe('lượng chất đề cho', () => {
  it.each(CASES)('%s', (text, want) => {
    const {got, meta} = read(text);
    expect(got.bp.templateId).toBe('CHEM_BALANCE_SCALE');
    expect((meta.amounts ?? []).map((a) => `${a.formula}:${a.text}${a.role === 'product' ? '*' : ''}`).sort()).toEqual([...want].sort());

    // hỗn hợp chưa dựng được phản ứng, hoặc sản phẩm còn phụ thuộc tỉ lệ mol
    const r = meta.reaction;
    if (!r) return expect(meta.choose?.word ?? text).toMatch(/tỉ lệ|hỗn hợp/);
    const view = render(<ChemAmounts r={r} amounts={meta.amounts!} />);
    const tell = amountsTell(r, meta.amounts!);
    // bỏ hằng số của công thức; mọi số còn lại phải có trong đề (hoặc nằm trong công thức hóa học)
    const shown = `${view.container.textContent} ${tell}`.replace(/24,79|22,4|\/ 100/g, '').replace(/[₀-₉]/g, '');
    const names = [...r.left, ...r.right].join(' ');
    const texts = meta.amounts!.map((a) => a.text);
    for (const n of texts.reduce((s, t) => s.split(t).join(' '), shown).match(/\d+(?:,\d+)?/g) ?? []) expect(names).toContain(n);
    expect(veilSpoken(tell, meta.given)).toBe(tell);
    expect(tell).not.toMatch(/hết trước|M =/);
  });

  it('số không gắn được thì báo là không dùng', () => {
    const {got, meta} = read('Cho 10 g hỗn hợp Fe và Cu vào dung dịch HCl dư, hiệu suất 80%. Tính thể tích khí.');
    expect(meta.amounts).toBeUndefined();
    expect(got.left).toEqual(['10 g', '80 %']);
  });

  it('đề không có lượng chất: như cũ', () => {
    expect(read('Cho sắt tác dụng với dung dịch HCl dư thì có hiện tượng gì?').meta.amounts).toBeUndefined();
  });

  it('phòng phản ứng hiện hình lượng chất, lời mô tả có số của đề', () => {
    const {got} = read(CASES[1][0]);
    const view = render(<ReactionStudio blueprint={got.bp} params={{}} />);
    expect(view.getByTestId('chem-amounts').textContent).toContain('n = CM·V (V đổi ra lít)');
    expect(liveState()?.tell).toContain('6,5 g');
  });
});

describe('sản phẩm phụ thuộc tỉ lệ mol: không khẳng định sẵn', () => {
  const done = (text: string) => {
    const r = completeReaction(text)!;
    return r.right.join('+');
  };
  it.each([
    ['CO2', 'NaOH', 'Na2CO3+H2O', 'NaHCO3'], ['CO2', 'KOH', 'K2CO3+H2O', 'KHCO3'], ['CO2', 'Ca(OH)2', 'CaCO3+H2O', 'Ca(HCO3)2'], ['CO2', 'Ba(OH)2', 'BaCO3+H2O', 'Ba(HCO3)2'],
    ['SO2', 'NaOH', 'Na2SO3+H2O', 'NaHSO3'], ['SO2', 'KOH', 'K2SO3+H2O', 'KHSO3'], ['SO2', 'Ca(OH)2', 'CaSO3+H2O', 'Ca(HSO3)2'], ['SO2', 'Ba(OH)2', 'BaSO3+H2O', 'Ba(HSO3)2'],
  ])('%s + %s', (g, base, neutral, acid) => {
    const {meta, got} = read(`Dẫn 0,1 mol ${g} vào dung dịch chứa 0,15 mol ${base}. Tính khối lượng muối.`);
    expect(meta.reaction).toBeUndefined();
    expect(got.bp.parameters).toEqual([]);
    expect(meta.choose!.options.map((o) => done(o.text))).toEqual([neutral, acid]);
  });

  it.each([
    ['AlCl3', 'NaOH', ['Al(OH)3+NaCl', 'Na[Al(OH)4]+NaCl']], ['AlCl3', 'KOH', ['Al(OH)3+KCl', 'K[Al(OH)4]+KCl']],
    ['Al2(SO4)3', 'NaOH', ['Al(OH)3+Na2SO4', 'Na[Al(OH)4]+Na2SO4']], ['Al2(SO4)3', 'KOH', ['Al(OH)3+K2SO4', 'K[Al(OH)4]+K2SO4']],
    ['ZnSO4', 'NaOH', ['Zn(OH)2+Na2SO4', 'Na2[Zn(OH)4]+Na2SO4']], ['Fe', 'AgNO3', ['Fe(NO3)2+Ag', 'Fe(NO3)3+Ag']],
    ['H3PO4', 'NaOH', ['NaH2PO4+H2O', 'Na2HPO4+H2O', 'Na3PO4+H2O']], ['H3PO4', 'KOH', ['KH2PO4+H2O', 'K2HPO4+H2O', 'K3PO4+H2O']],
    ['Na2CO3', 'HCl', ['NaHCO3+NaCl', 'NaCl+CO2+H2O']],
  ])('%s + %s', (a, b, want) => {
    const {meta} = read(`Cho 0,1 mol ${a} tác dụng với 0,25 mol ${b}. Tính khối lượng chất thu được.`);
    expect(meta.reaction).toBeUndefined();
    expect(meta.choose!.options.map((o) => done(o.text).split('+').sort())).toEqual(want.map((w) => w.split('+').sort()));
  });

  it('chưa chọn vẫn thấy lượng chất; chọn xong hệ số vẫn che', () => {
    const {got} = read(CASES[3][0]);
    const view = render(<VeilContext.Provider value={{given: []}}><ReactionStudio blueprint={got.bp} params={{}} /></VeilContext.Provider>);
    expect(view.getByTestId('chem-amounts').textContent).toContain('0,1 mol');
    expect(view.container.textContent).not.toContain('Na₂CO₃');
    fireEvent.click(view.getByText('Tạo muối acid'));
    expect(view.container.textContent).toContain('NaHCO₃');
    expect((view.getByRole('checkbox') as HTMLInputElement).checked).toBe(false);
  });

  it('có chữ dư thì mở thẳng', () => {
    expect(read('Dẫn 0,1 mol CO2 vào 200 mL dung dịch NaOH 1M dư. Tính khối lượng muối.').meta.reaction!.right).toContain('Na2CO3');
  });
});

describe('đọc đề và lời dặn', () => {
  it.each([
    ['Cho Zn + 2HCl → ZnCl2 + H2, biết có 6,5 g Zn. Tính thể tích khí.', 'Zn+HCl>ZnCl2+H2'],
    ['Cho Fe tác dụng với HCl (biết H = 1, Fe = 56). Tính khối lượng muối.', 'Fe+HCl>FeCl2+H2'],
    ['Hấp thụ hoàn toàn 7,437 lít khí CO2 vào dung dịch Ca(OH)2 dư.', 'CO2+Ca(OH)2>CaCO3+H2O'],
    ['Khử 16 g CuO bằng khí CO dư. Tính khối lượng đồng thu được.', 'CuO+CO>Cu+CO2'],
    ['Trộn dung dịch AgNO3 với dung dịch NaCl thì thu được gì?', 'AgNO3+NaCl>AgCl+NaNO3'],
    ['Nung nóng Cu(OH)2 thì được chất rắn nào?', 'Cu(OH)2>CuO+H2O'],
    ['Nhiệt phân Fe(OH)3 thu được chất nào?', 'Fe(OH)3>Fe2O3+H2O'],
  ])('%s', (text, want) => {
    const r = read(text).meta.reaction!;
    expect(`${r.left.join('+')}>${r.right.join('+')}`).toBe(want);
  });

  it('"tin" trong lời nói không phải thiếc', () => {
    expect(readProblem('Một pin điện hóa, tin rằng Zn - Cu có cầu muối, suất điện động bao nhiêu?')!.bp.templateId).toContain('GALVANIC');
  });

  it('kim loại dư còn lại trên hình', () => {
    expect(completeReaction('Fe dư + H2SO4 loãng')!.visual.solid!.excess).toBe(true);
    expect(completeReaction('Fe + H2SO4 loãng')!.visual.solid!.excess).toBeUndefined();
  });
});

describe('chất với nước: hòa tan không phải phản ứng', () => {
  it.each(['NaOH + H2O', 'NaCl + H2O', 'HCl + H2O', 'KOH + H2O', 'CuSO4 + H2O', 'AgNO3 + H2O', 'CaCO3 + H2O'])('%s: không tự thêm chất, không tự điện phân', (t) => {
    const r = completeReaction(t)!;
    expect(r.none).toBe(true);
    expect(r.left).toHaveLength(2);
  });
  it.each([['Na + H2O', 'NaOH'], ['CaO + H2O', 'Ca(OH)2'], ['Cl2 + H2O', 'HCl'], ['điện phân dung dịch NaCl', 'Cl2'], ['SO3 + H2O', 'H2SO4']])('%s: vẫn phản ứng', (t, out) => expect(completeReaction(t)!.right).toContain(out));
  it('bài pha dung dịch không mở phản ứng', () => {
    expect(problemModel('Hòa tan 5,85 g NaCl vào nước được 500 ml dung dịch. Tính nồng độ mol.')?.bp.templateId).toBe('CHEM_SOLUTION_MIX');
    expect(problemModel('Hòa tan 2,3 g Na vào nước dư. Tính thể tích khí H2 ở điều kiện chuẩn.')?.bp.recognizedLatex).toContain('NaOH');
  });
  it('câu hỏi đứng trước: "Tính … khi khử …"', () => {
    const m = problemModel('Tính khối lượng Fe thu được khi khử hoàn toàn 16 gam Fe2O3 bằng khí CO dư.');
    expect(m?.bp.recognizedLatex).toContain('CO');
    expect(problemModel('Tính thể tích khí thoát ra khi cho 6,5 gam Zn tác dụng với dung dịch HCl dư.')?.bp.recognizedLatex).toContain('ZnCl');
  });
});
