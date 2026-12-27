/** Đề pha dung dịch → CHEM_SOLUTION_MIX đúng cách làm, đúng số; đề có phản ứng thì để yên; số tính ra bị che. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {PRESETS, withNumbers} from '../utils/presets';
import {solidOf, SOLUTES, solve} from '../utils/presets/hoaScene3';
import type {SceneData} from '../utils/presets/types';
import {problemModel} from '../utils/problem';
import {veiledKey, veilScene, type Given} from '../utils/problem/veil';

const data = PRESETS.CHEM_SOLUTION_MIX.data as SceneData;
function open(say: string) {
  const m = problemModel(say);
  if (m?.bp.templateId !== 'CHEM_SOLUTION_MIX') return null;
  const meta = m.bp.meta as {given: Given[]; set: Record<string, number | string>};
  const d = withNumbers(data, meta.set);
  const p = initialP(d);
  const s = initialS(d);
  const veil = {given: meta.given, set: Object.keys(meta.set)};
  return {m, d, p, s, veil, r: solve(p, s)};
}
type Open = NonNullable<ReturnType<typeof open>>;
const readout = (o: Open, label: string) => veilScene(o.d, o.veil).readouts!.find((r) => r.label === label)!.value(o.p, 8, o.s);
const hidden = (o: Open, key: string) => veiledKey(o.veil, o.d.sliders!.find((q) => q.key === key)!, o.p);

// đề, cách làm, chất, các số kiểm tay
const CASES: [string, string, string, Record<string, number>][] = [
  ['Hòa tan 15 g sodium chloride vào 45 g nước. Tính nồng độ phần trăm của dung dịch thu được.', 'tan', 'NaCl', {cp: 25, mdd: 60}],
  ['hoa tan 20 g NaOH vao 180 g nuoc, tinh nong do phan tram dung dich', 'tan', 'NaOH', {cp: 10, n: 0.5}],
  ['Hòa tan hai mươi gam đường vào tám mươi gam nước thì được dung dịch có nồng độ phần trăm bao nhiêu?', 'tan', 'C12H22O11', {cp: 20, mdd: 100}],
  ['Cần bao nhiêu gam muối ăn để pha được 250 g dung dịch nồng độ 8%?', 'tan', 'NaCl', {mct: 20, mdd: 250}],
  ['Cần lấy bao nhiêu gam NaOH để pha chế 500 ml dung dịch NaOH 0,2M?', 'dm', 'NaOH', {mct: 4, n: 0.1}],
  ['Hòa tan 8 g NaOH vào nước để được 400 ml dung dịch. Tính nồng độ mol của dung dịch.', 'dm', 'NaOH', {cm: 0.5}],
  ['Hòa tan 0,3 mol CuSO4 vào nước thu được 600 ml dung dịch, xác định nồng độ mol.', 'dm', 'CuSO4', {cm: 0.5, mct: 48}],
  ['Pha loãng 100 ml dung dịch HCl 2M thành 500 ml. Tính nồng độ mol của dung dịch mới.', 'loang', 'HCl', {cm: 0.4, n: 0.2, water: 400}],
  ['Cần thêm bao nhiêu ml nước vào 200 ml dung dịch NaOH 1,5M để được dung dịch NaOH 0,5M?', 'loang', 'NaOH', {water: 400, V: 600}],
  ['Tính thể tích dung dịch H2SO4 2M cần lấy để pha loãng được 400 ml dung dịch H2SO4 0,25M.', 'loang', 'H2SO4', {n: 0.1, water: 350}],
  ['Thêm 300 ml nước vào 100 ml dung dịch KMnO4 0,4 M, nồng độ mol sau đó là bao nhiêu?', 'loang', 'KMnO4', {cm: 0.1}],
  ['Pha thêm 150 g nước vào 50 g dung dịch glucose 20%. Tính C% của dung dịch sau pha.', 'loangPt', 'C6H12O6', {cp: 5, mct: 10}],
  ['Phải thêm bao nhiêu gam nước vào 120 g dung dịch muối ăn 15% để được dung dịch 9%?', 'loangPt', 'NaCl', {water: 80, mct: 18}],
  ['Trộn 200 ml dung dịch NaCl 1M với 300 ml dung dịch NaCl 2M. Tính nồng độ mol của dung dịch sau khi trộn.', 'tron', 'NaCl', {cm: 1.6, V: 500}],
  ['Trộn 100 g dung dịch KOH 30% với 300 g dung dịch KOH 10% thì dung dịch thu được có nồng độ phần trăm là bao nhiêu?', 'tronPt', 'KOH', {cp: 15, mdd: 400}],
  ['Cần trộn bao nhiêu ml dung dịch HCl 3M với 200 ml dung dịch HCl 0,5M để được dung dịch HCl 1M?', 'tron', 'HCl', {cm: 1, V: 250}],
  ['Cần bao nhiêu gam tinh thể CuSO4.5H2O để pha được 200 g dung dịch CuSO4 16%?', 'tan', 'CuSO4', {mct: 32, mdd: 200, cp: 16}],
  ['Dung dịch H2SO4 1M có khối lượng riêng 1,06 g/ml. Tính nồng độ phần trăm của dung dịch.', 'dm', 'H2SO4', {cp: 9.245, mdd: 1060}],
  ['Dung dịch HCl 20% có D = 1,1 g/ml. Tính nồng độ mol của dung dịch này.', 'dm', 'HCl', {cm: 6.027}],
  ['Cho 50 g NaCl vào 100 g nước ở 20 độ C rồi khuấy. Tính nồng độ phần trăm dung dịch thu được, biết độ tan của NaCl là 35,9 g.', 'tan', 'NaCl', {du: 14.1, cp: 26.42}],
];

describe('đề pha dung dịch', () => {
  it.each(CASES)('%s', (say, mode, chat, want) => {
    const o = open(say);
    expect(o, say).not.toBeNull();
    expect([o!.s.mode, o!.s.chat]).toEqual([mode, chat]);
    for (const [k, v] of Object.entries(want)) expect(o!.r[k as keyof Open['r']]! / v, k).toBeCloseTo(1, 3);
  });

  it('không cướp đề có phản ứng, pH, hai chất, thấm thấu, nhiệt', () => {
    for (const say of [
      'Cho 6,5 g Zn tác dụng với 200 ml dung dịch HCl 2M. Tính nồng độ mol các chất sau phản ứng.',
      'Trung hòa 200 ml dung dịch NaOH 1M bằng dung dịch H2SO4 1M, tính thể tích acid cần dùng.',
      'Trộn 100 ml dung dịch BaCl2 1M với 100 ml dung dịch Na2SO4 1M, tính khối lượng kết tủa.',
      'Trộn 100 ml dung dịch HCl 1M với 200 ml dung dịch NaOH 1M, tính nồng độ mol các chất.',
      'Tính pH của dung dịch HCl 0,01M sau khi pha loãng 10 lần.',
      'Hòa tan 2,3 g Na vào 100 g nước, tính nồng độ phần trăm dung dịch thu được.',
      'Hòa tan 6,2 g Na2O vào 200 g nước. Tính nồng độ phần trăm của dung dịch.',
      'Ngâm tế bào hồng cầu trong dung dịch NaCl 10% thì hiện tượng gì xảy ra?',
      'Chiếu tia sáng từ không khí vào dung dịch đường 40% có chiết suất 1,4 với góc tới 30 độ.',
      'Điện phân 200 ml dung dịch CuSO4 1M với dòng điện 5 A trong 30 phút.',
      'Cô cạn 200 g dung dịch NaCl 15% thu được bao nhiêu gam muối?',
      'Một nhiệt lượng kế chứa 200 g nước ở 20 °C, thả vào miếng đồng 100 g ở 100 °C, tính nhiệt độ cân bằng.',
    ]) expect(problemModel(say)?.bp.templateId, say).not.toBe('CHEM_SOLUTION_MIX');
  });

  it('số tính ra bị che, số đề cho còn', () => {
    // thẻ dưới bàn giữ số đề cho; ô số đo là số tính ra nên che (quy tắc chung của veil)
    const shown = (o: Open) => veilScene(o.d, o.veil).draw(o.p, 8, o.s).flatMap((h) => (h.t === 'text' ? [h.s] : [])).join(' | ');
    const tan = open(CASES[3][0])!; // hỏi khối lượng muối
    expect(readout(tan, 'Khối lượng chất tan')).toBe('? g');
    expect(shown(tan)).toMatch(/250 g/);
    expect(shown(tan)).toMatch(/8 %/);
    expect([hidden(tan, 'm'), hidden(tan, 'w')]).toEqual([true, true]);
    const loang = open(CASES[7][0])!; // hỏi nồng độ sau pha
    expect(readout(loang, 'Nồng độ mol')).toBe('? mol/L');
    expect(readout(loang, 'Số mol chất tan')).toBe('? mol');
    expect(shown(loang)).toMatch(/500 mL/);
    const v1 = open(CASES[9][0])!; // hỏi thể tích cần lấy
    expect(hidden(v1, 'v1')).toBe(true);
    expect(shown(v1)).toMatch(/0,25 M/);
    // trộn ra đúng một thể tích đề cho thì vẫn che đáp số nồng độ
    const same = open('Trộn 200 g dung dịch NaCl 10% với 200 g dung dịch NaCl 30%, tính nồng độ phần trăm.')!;
    expect(readout(same, 'Nồng độ phần trăm C%')).toBe('? %');
    expect(shown(same)).not.toMatch(/20 %/);
    for (const [say] of CASES) {
      const o = open(say)!;
      const texts = [0, 3, 8].flatMap((t) => veilScene(o.d, o.veil).draw(o.p, t, o.s).flatMap((h) => (h.t === 'text' ? [h.s] : [])));
      expect(texts.join(' '), say).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it('dung dịch bão hòa: suy độ tan và che; cho độ tan thì hỏi khối lượng tối đa', () => {
    const bh = open('Ở 20 °C hòa tan 60 g KNO₃ vào 190 g nước thì được dung dịch bão hòa. Tính độ tan')!;
    expect([bh.s.mode, bh.s.chat, bh.p.m, bh.p.w]).toEqual(['tan', 'KNO3', 60, 190]);
    expect(bh.p.S).toBeCloseTo(31.579, 2);
    expect(bh.r.du).toBeLessThan(0.005);
    expect([hidden(bh, 'S'), readout(bh, 'Độ tan')]).toEqual([true, '? g']);
    const max = open('Độ tan của NaCl ở 25 °C là 36 g. Hỏi 250 g nước hòa tan được tối đa bao nhiêu gam NaCl?')!;
    expect([max.p.m, max.p.w, max.p.S]).toEqual([90, 250, 36]);
    expect(max.r.du).toBeLessThan(0.005);
    expect(hidden(max, 'm')).toBe(true);
  });

  it.each([
    ['Độ tan của NaCl ở 25 °C là 36 g. Tính khối lượng NaCl tối đa tan trong 150 g nước.', 54, 150, 36],
    ['Biết độ tan của KNO3 ở 20 °C là 31,6 g. Có thể hòa tan tối đa bao nhiêu gam KNO3 vào 250 g nước?', 79, 250, 31.6],
    ['Ở 60 °C độ tan của KNO3 là 110 g. Hỏi 200 g nước hòa tan được nhiều nhất bao nhiêu gam KNO3?', 220, 200, 110],
    ['Độ tan của đường ăn ở 20 °C là 204 g. Tính khối lượng đường cần để pha dung dịch bão hòa với 50 g nước.', 102, 50, 204],
  ])('độ tan cho trước: %s', (say, m, w, S) => {
    const o = open(say)!;
    expect(o, say).not.toBeNull();
    expect([o.s.mode, o.p.m, o.p.w, o.p.S]).toEqual(['tan', m, w, S]);
    expect(hidden(o, 'm')).toBe(true);
  });

  it.each([
    ['Cần bao nhiêu mL dung dịch HCl 36,5% (D = 1,18 g/mL) để pha 500 mL dung dịch HCl 1M?', 'HCl', 11.8, 500, 1],
    ['Tính thể tích dung dịch H2SO4 98% (D = 1,84 g/ml) cần để pha chế 250 ml dung dịch H2SO4 0,5M.', 'H2SO4', 18.4, 250, 0.5],
    ['Muốn pha 200 ml dung dịch HNO3 2M cần lấy bao nhiêu ml dung dịch HNO3 63% có D = 1,38 g/ml?', 'HNO3', 13.8, 200, 2],
    ['Cần bao nhiêu ml dung dịch NH3 25% (D = 0,91 g/ml) để pha được 1 lít dung dịch NH3 1M?', 'NH3', 13.38235, 1000, 1],
  ])('pha từ dung dịch đặc: %s', (say, chat, c1, v2, c2) => {
    const o = open(say)!;
    expect(o, say).not.toBeNull();
    expect([o.s.mode, o.s.chat, o.p.v2]).toEqual(['loang', chat, v2]);
    expect(o.p.c1).toBeCloseTo(c1, 3);
    expect((o.p.c1 * o.p.v1) / o.p.v2).toBeCloseTo(c2, 3);
    expect([hidden(o, 'c1'), hidden(o, 'v1'), o.p.D]).toEqual([true, true, 0]);
  });

  it('dung dịch đặc thiếu D thì không dựng, không dựng sai', () => {
    expect(problemModel('Cần bao nhiêu mL dung dịch HCl 36,5% để pha 500 mL dung dịch HCl 1M?')?.bp.templateId).not.toBe('CHEM_SOLUTION_MIX');
  });

  it('số tính ra trùng giá trị mặc định của thanh trượt đang ẩn vẫn bị che', () => {
    const o = open('Hòa tan 16 g CuSO4 vào 184 g nước. Tính nồng độ phần trăm của dung dịch.')!;
    expect(readout(o, 'Khối lượng dung dịch')).toMatch(/^\?/); // 200 g, bằng số mặc định của thanh m1 chỉ có khi pha loãng
  });

  it('copper(II) sulfate khan màu trắng, tinh thể ngậm nước màu xanh', () => {
    const s = initialS(data);
    expect(solidOf(SOLUTES.CuSO4, {...s, ngam: '0'})).toBe(SOLUTES.CuSO4.dry);
    expect(solidOf(SOLUTES.CuSO4, {...s, ngam: '5'})).toBe(SOLUTES.CuSO4.solid);
  });

  it('acid: nước vào bình trước khi cho acid; nút mở lúc rót, đậy khi xong', () => {
    const s = {...initialS(data), mode: 'loang', chat: 'H2SO4'};
    const p = initialP(data);
    expect(data.tell!(p, 1, s)).toMatch(/một phần nước cất.*chưa cho acid/);
    expect(data.tell!(p, 4, s)).toMatch(/từ từ.*rót acid vào nước/);
    expect(data.tell!(p, 8, s)).toMatch(/đậy nút/);
  });

  it('trộn hai acid không mở cân phương trình; acid với base vẫn mở', () => {
    for (const say of ['Trộn dung dịch HCl 1M với dung dịch H₂SO₄ 0,5M. Tính nồng độ H⁺', 'Trộn 100 ml dung dịch HCl 1M với 100 ml dung dịch H2SO4 0,5M. Tính nồng độ ion H+.']) expect(problemModel(say)?.bp.templateId, say).toBeUndefined();
    expect(problemModel('Trộn 100 ml dung dịch HCl 1M với 100 ml dung dịch NaOH 1M. Tính khối lượng muối thu được.')?.bp.templateId).toBe('CHEM_BALANCE_SCALE');
  });

  it('pha loãng, trộn giữ nguyên lượng chất tan; thiếu D thì không đổi ra khối lượng dung dịch', () => {
    const s = initialS(data);
    const p = initialP(data);
    const loang = solve({...p, c1: 2, v1: 50, v2: 800}, {...s, mode: 'loang'});
    expect(loang.n).toBeCloseTo(0.1);
    expect(loang.cm! * loang.V!).toBeCloseTo(2 * 50);
    expect([loang.mdd, loang.cp]).toEqual([null, null]);
    const tron = solve({...p, a1: 20, m1: 100, a2: 5, mb: 200}, {...s, mode: 'tronPt'});
    expect(tron.mct).toBeCloseTo(30);
    expect(tron.cm).toBeNull();
    expect(solve({...p, m: 40, w: 100}, {...s, mode: 'tan', chat: 'CuSO4'}).du).toBeCloseTo(19.5);
  });
});
