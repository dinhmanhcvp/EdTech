import {describe, expect, it} from 'vitest';
import {interpretSpeech} from '../utils/voice/speechModels';
import {convert} from '../utils/voice/units';

const say = (t: string, assume?: string) => interpretSpeech(t, assume);

describe('lời tự sửa: số mới thế chỗ số cũ', () => {
  it.each([
    // đòn bẩy (nhánh riêng)
    ['đòn bẩy vật bên trái 10 kg à nhầm 12 kg', {m1: 12}],
    ['đòn bẩy vật bên trái 10 kg à nhầm 12', {m1: 12}], // số mới thiếu đơn vị: mượn đơn vị số cũ
    ['đòn bẩy hai vật 10 kg và 50 kg, xin lỗi, 40 kg', {m1: 10, m2: 40}],
    ['đòn bẩy cánh tay đòn 50 cm nói nhầm 60 cm và 80 cm', {d1: 0.6, d2: 0.8}],
    ['đòn bẩy bên phải 80 cm à không 90 cm bên trái 50 cm', {d1: 0.5, d2: 0.9}], // giữ vai "bên phải" của số cũ
    ['đòn bẩy vật bên trái 12 kg chứ không phải 10 kg', {m1: 12}],
    ['đòn bẩy vật 10 kg à nhầm 12 kg à nhầm 15 kg và 20 kg', {m1: 15, m2: 20}], // sửa liên tiếp
    ['đòn bẩy vật 10 kg ờ không phải 12 kg', {m1: 12}],
  ])('%s', (t, want) => {
    const r = say(t);
    expect(r?.templateId).toBe('PHYS_MOMENT_LEVER');
    expect(r?.params).toEqual(want);
    expect(r?.warnings.join(' ')).not.toMatch(/Nghe thấy/);
  });

  it('nhánh chung: nhãn đứng trước số cũ được giữ cho số mới', () => {
    expect(say('con lắc lò xo biên độ 4 cm à nhầm 6 cm chu kì 2 giây')?.params).toMatchObject({A: 6, T: 2});
    expect(say('con lắc lò xo biên độ 4 cm xin lỗi 6 chu kì 2 giây')?.params).toMatchObject({A: 6, T: 2});
    expect(say('rơi tự do độ cao 45 mét chứ không phải 20 mét')?.params).toEqual({h: 45});
  });

  it('không nhầm "không" của con số là lời sửa', () => {
    expect(say('hàm số bậc hai a âm không phẩy sáu')?.params.a).toBe(-0.6);
    expect(say('đòn bẩy một mét không năm và 2 mét')?.params).toEqual({d1: 1.05, d2: 2});
  });

  it('hai đại lượng khác loại thì không phải lời sửa', () => {
    // "nhầm" chen giữa 10 kg và 50 cm: hai số khác loại, giữ cả hai
    expect(say('đòn bẩy vật 10 kg nhầm 50 cm')?.params).toEqual({m1: 10, d1: 0.5});
  });

  it('từ sửa lời không có số trước/sau thì để nguyên', () => {
    expect(say('đòn bẩy à nhầm vật 10 kg và 20 kg')?.params).toEqual({m1: 10, m2: 20});
  });
});

describe('đơn vị mới của thanh trượt', () => {
  it('nhiệt độ: độ C, °C, độ (khi mô hình không có góc), đổi K → °C', () => {
    expect(say('nhiệt độ tối ưu của enzyme 45 độ C', 'BIO_ENZYME_ACTIVITY')?.params).toMatchObject({topt: 45});
    expect(say('điểm cực thuận 30 độ', 'BIO_ECOLOGICAL_LIMITS')?.params).toMatchObject({topt: 30});
    expect(say('nhiệt độ cần đổi 37°C', 'PHYS_THERMOMETER')?.params).toEqual({T: 37});
    expect(say('nhiệt độ cần đổi 300 K', 'PHYS_THERMOMETER')?.params.T).toBeCloseTo(26.85, 6);
    expect(convert(0, 'degC', 'K')).toBeCloseTo(273.15, 9);
  });
  it('năm, kJ/mol, nm, µF, cm², MW, kV', () => {
    expect(say('chu kì bán rã 30 năm', 'PHYS_RADIOACTIVE_DECAY')?.params).toEqual({T: 30});
    expect(say('chu kì bán rã năm năm', 'PHYS_RADIOACTIVE_DECAY')?.params).toEqual({T: 5});
    expect(say('năng lượng hoạt hóa 120 kJ/mol', 'CHEM_ENERGETICS')?.params).toMatchObject({Ea: 120});
    expect(say('năng lượng hoạt hóa 120 ki lô jun trên mol', 'CHEM_ENERGETICS')?.params).toMatchObject({Ea: 120});
    expect(say('bước sóng 500 nanomet', 'PHYS_YOUNG_INTERFERENCE')?.params).toMatchObject({lam: 500});
    expect(say('điện dung C1 20 micro fara', 'PHYS_CAPACITOR')?.params).toMatchObject({C: 20});
    expect(say('điện dung C1 20 µF', 'PHYS_CAPACITOR')?.params).toMatchObject({C: 20});
    expect(say('diện tích khung 200 cm vuông', 'PHYS_EM_INDUCTION')?.params).toMatchObject({S: 200});
    expect(say('diện tích khung 0,02 mét vuông', 'PHYS_EM_INDUCTION')?.params).toMatchObject({S: 200});
    expect(say('công suất truyền tải 200 mê ga oát', 'PHYS_TRANSFORMER_GRID')?.params).toMatchObject({P: 200});
    expect(say('điện áp cuộn sơ cấp 11 ki lô vôn', 'PHYS_TRANSFORMER_GRID')?.params).toMatchObject({u1: 11});
  });
  it('dao động kí, cá thể, triệu đồng', () => {
    expect(say('thang điện áp 2 vôn trên ô thang thời gian 0,5 mili giây trên ô', 'PHYS_OSCILLOSCOPE')?.params).toMatchObject({vd: 2, td: 0.5});
    expect(say('sức chứa của môi trường 600 cá thể kích thước ban đầu 20 con', 'BIO_POPULATION_GROWTH')?.params).toMatchObject({K: 600, N0: 20});
    expect(say('số tiền gửi ban đầu 200 triệu', 'MATH_FINANCE_GROWTH')?.params).toMatchObject({P0: 200});
    expect(say('số tiền gửi ban đầu 1 tỷ', 'MATH_FINANCE_GROWTH')?.warnings.join(' ')).toMatch(/ngoài thang/);
  });
  it('mô hình độ dài: "1 mét 2" vẫn là 1,2 m, không phải m²', () => {
    expect(say('đòn bẩy 1 mét 2 và 2 mét 5')?.params).toEqual({d1: 1.2, d2: 2.5});
    expect(say('rơi tự do độ cao 1 mét 2')?.params).toEqual({h: 1.2});
  });
});
