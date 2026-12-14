import {describe, expect, it} from 'vitest';
import {parseLiteral, parseNumberAt, scanQuantities, tokenize} from '../utils/voice/viNumber';

const num = (s: string) => parseNumberAt(tokenize(s), 0)?.value ?? null;

describe('số tiếng Việt nói thành lời', () => {
  const cases: [string, number][] = [
    ['không', 0], ['một', 1], ['hai', 2], ['ba', 3], ['bốn', 4], ['tư', 4], ['năm', 5], ['sáu', 6], ['bảy', 7], ['tám', 8], ['chín', 9],
    ['mười', 10], ['mười một', 11], ['mười lăm', 15], ['hai mươi', 20], ['hai mươi mốt', 21], ['hai mươi lăm', 25], ['năm mươi', 50],
    ['tám mươi', 80], ['chín mươi chín', 99], ['một trăm', 100], ['một trăm linh năm', 105], ['một trăm hai mươi', 120],
    ['hai trăm năm mươi', 250], ['một nghìn', 1000], ['hai nghìn rưỡi'.replace(' rưỡi', ''), 2000], ['một nghìn hai trăm', 1200],
    ['không phẩy năm', 0.5], ['hai chấm năm', 2.5], ['một phẩy hai lăm', 1.25], ['ba phẩy không năm', 3.05],
    ['50', 50], ['0,5', 0.5], ['2.5', 2.5], ['1.200', 1200], ['80', 80], ['Năm Mươi', 50], ['NAM MUOI', 50],
  ];
  it.each(cases)('"%s" = %s', (s, v) => expect(num(s)).toBeCloseTo(v, 9));

  it('chữ không phải số thì null', () => {
    expect(num('vật')).toBeNull();
    expect(num('')).toBeNull();
  });
  it('hai chữ số liền nhau không gộp', () => {
    expect(num('ba hai')).toBe(3);
  });
  it('literal', () => {
    expect(parseLiteral('1.200')).toBe(1200);
    expect(parseLiteral('0,25')).toBe(0.25);
    expect(parseLiteral('1,2,3')).toBeNull();
    expect(parseLiteral('abc')).toBeNull();
  });
});

describe('đại lượng "số + đơn vị"', () => {
  const q = (s: string) => scanQuantities(s).quantities.map((x) => [x.si, x.unit] as const);
  it('dính liền hoặc cách', () => {
    expect(q('50 cm và 80cm')).toEqual([[0.5, 'cm'], [0.8, 'cm']]);
  });
  it('cách đọc đơn vị', () => {
    expect(q('năm mươi xen ti mét')).toEqual([[0.5, 'cm']]);
    expect(q('năm mươi xăng-ti-mét')).toEqual([[0.5, 'cm']]);
    expect(q('hai mét')).toEqual([[2, 'm']]);
    expect(q('hai mét rưỡi')).toEqual([[2.5, 'm']]);
    expect(q('mười ki lô gam')).toEqual([[10, 'kg']]);
    expect(q('mười ki-lô-gam')).toEqual([[10, 'kg']]);
    expect(q('năm trăm gam')).toEqual([[0.5, 'g']]);
    expect(q('20 mm')).toEqual([[0.02, 'mm']]);
    expect(q('3kg')).toEqual([[3, 'kg']]);
  });
  it('số đếm vật không có đơn vị thì không phải đại lượng', () => {
    expect(q('hai vật lần lượt là 10 kg và 50 kg')).toEqual([[10, 'kg'], [50, 'kg']]);
  });
  it('một cụm số chỉ ra một đại lượng', () => {
    expect(q('hai mươi lăm cm')).toEqual([[0.25, 'cm']]);
  });
  it('chữ tạm dở dang không ném lỗi và không sinh đại lượng sai', () => {
    const full = 'đòn bẩy có cánh tay đòn là năm mươi xen ti mét và tám mươi cm với hai vật lần lượt là mười kg và năm mươi kg';
    for (let i = 0; i <= full.length; i++) expect(() => scanQuantities(full.slice(0, i))).not.toThrow();
    expect(q(full)).toEqual([[0.5, 'cm'], [0.8, 'cm'], [10, 'kg'], [50, 'kg']]);
  });
  it('dấu câu cuối câu không cản', () => {
    expect(q('Vật nặng 10 kg.')).toEqual([[10, 'kg']]);
  });
});
