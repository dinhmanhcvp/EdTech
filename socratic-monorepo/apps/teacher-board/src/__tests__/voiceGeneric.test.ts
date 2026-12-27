import {describe, expect, it} from 'vitest';
import {PRESETS} from '../utils/presets';
import {controlsOf} from '../utils/voice/speechGeneric';
import {interpretSpeech} from '../utils/voice/speechModels';
import {convert, matchUnitAt} from '../utils/voice/units';
import {parseLiteral, tokenize} from '../utils/voice/viNumber';

const ids = Object.keys(PRESETS).filter((id) => controlsOf(id).length);

describe('mọi mô hình có thanh trượt đều nhận số bằng giọng nói', () => {
  it('có đủ mô hình để kiểm', () => expect(ids.length).toBeGreaterThanOrEqual(80));

  // nói tên + đọc từng nhãn với một giá trị trong thang: phải ra đúng mô hình và đúng từng số
  it.each(ids)('%s', (id) => {
    const p = PRESETS[id];
    // cùng một đại lượng ở hai đơn vị (km/h, m/s) là hai thanh cùng tên: mở mô hình bằng lời thì số đổi về thanh đầu
    const name = (l: string) => l.replace(/\([^)]*\)/g, '').trim();
    const cs = controlsOf(id).filter((c, i, all) => all.findIndex((q) => name(q.label) === name(c.label)) === i);
    const want: Record<string, number> = {};
    const parts = cs.map((c) => {
      const v = Number((c.min + c.step * Math.round(((c.max - c.min) / c.step) * 0.4)).toFixed(6));
      want[c.key] = v;
      const base = c.label.replace(/\([^)]*\)/g, '').trim();
      return `${base.length < 4 ? c.label.replace(/[()]/g, ' ') : base} ${v} ${c.unit ?? ''}`;
    });
    const r = interpretSpeech(`${p.examples[0]}, ${parts.join(', ')}`);
    expect(r?.templateId).toBe(id);
    for (const [k, v] of Object.entries(want)) expect(r?.params[k], `${id}.${k}`).toBeCloseTo(v, 6);
  });
});

describe('lời nói tự nhiên', () => {
  const say = (t: string, assume?: string) => interpretSpeech(t, assume);

  it('đổi đơn vị về đơn vị của thanh trượt', () => {
    expect(say('con lắc lò xo biên độ 4 cm chu kì 2 giây')?.params).toMatchObject({A: 4, T: 2});
    expect(say('rơi tự do thả từ độ cao 45 mét')?.params).toEqual({h: 45});
  });
  it('số bằng chữ và số âm', () => {
    expect(say('rơi tự do độ cao bốn mươi lăm mét')?.params).toEqual({h: 45});
    expect(say('đường tròn lượng giác góc 30 độ')?.params.a).toBe(30);
    expect(say('hàm số bậc hai a âm không phẩy sáu')?.params.a).toBe(-0.6);
    expect(say('hàm số bậc hai a -0,6 b trừ 1')?.params).toMatchObject({a: -0.6, b: -1});
  });
  it('nói rời chỉ số: R 1, R 2', () => {
    const r = say('mạch điện một chiều suất điện động 12 vôn điện trở trong 1 ôm R 1 bằng 4 ôm R 2 bằng 6 ôm');
    expect(r?.params).toMatchObject({E: 12, r: 1, R1: 4, R2: 6});
  });
  it('chỉ nói tên mô hình thì mở ngay, chưa có số', () => {
    const r = say('con lắc lò xo');
    expect(r).toMatchObject({templateId: 'PHYS_SHM', params: {}, complete: false});
  });
  it('số ngoài thang không bị áp, có cảnh báo', () => {
    const r = say('rơi tự do độ cao 999999 mét');
    expect(r?.params).toEqual({});
    expect(r?.warnings.join(' ')).toMatch(/ngoài thang/);
  });
  it('đang mở mô hình thì số đi vào mô hình đó dù không nhắc tên', () => {
    expect(say('độ cao 20 mét', 'PHYS_FREE_FALL')?.params).toEqual({h: 20});
  });
  it('câu hỏi không bị giành làm lệnh dựng', () => {
    expect(say('tính độ cao rơi tự do bằng bao nhiêu mét')).toBeNull();
    expect(say('tại sao con lắc lò xo lại có biên độ 4 cm')).toBeNull();
  });
  it('"vệ tinh", "hoạt tính", "biến tính" không phải lệnh tính', () => {
    expect(say('chuyển động tròn đều của vệ tinh nhân tạo')?.templateId).toBe('PHYS_CIRCULAR_MOTION');
    expect(say('hoạt tính enzyme nhiệt độ tối ưu của enzyme 40 độ')?.templateId).toBe('BIO_ENZYME_ACTIVITY');
  });
  it('nhiều mô hình cùng từ khóa: lấy mô hình được nói tên trước', () => {
    expect(say('cảm ứng điện từ, cảm ứng từ B 0,5 T')?.templateId).toBe('PHYS_EM_INDUCTION');
  });
  it('từ trong nhãn trùng từ số ("năm", "sâu") không bị đọc thành 5, 6', () => {
    expect(say('rơi tự do độ cao 10 mét trong năm')?.params).toEqual({h: 10});
  });
  it('chữ đơn không bị nuốt làm đơn vị: "a 4 a 5"', () => {
    expect(matchUnitAt(tokenize('4 a 5'), 1)).toBeNull();
  });
});

describe('số thập phân và dấu chấm ngăn nghìn', () => {
  it('0.081 là thập phân, 1.000 là một nghìn', () => {
    expect(parseLiteral('0.081')).toBe(0.081);
    expect(parseLiteral('0.500')).toBe(0.5);
    expect(parseLiteral('1.000')).toBe(1000);
    expect(parseLiteral('12.500')).toBe(12500);
  });
});

describe('đổi đơn vị', () => {
  it('cùng họ thì đổi, khác họ thì không đoán', () => {
    expect(convert(50, 'cm', 'm')).toBe(0.5);
    expect(convert(90, 'kmh', 'mps')).toBe(25);
    expect(convert(2, 'kg', 'm')).toBeNull();
  });
});
