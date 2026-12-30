/** Những đề từng đọc sai (đợt rà tháng 12/2026): mỗi dòng là một lỗi đã sửa. */
import {describe, expect, it} from 'vitest';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import {initialP, initialS} from '../engines/families/Controls';

const read = (say: string) => {
  const bp = matchInstantStemBlueprint(say);
  const meta = (bp?.meta ?? {}) as Record<string, any>;
  return {id: bp?.templateId, num: {...meta.drawn?.num, ...meta.set} as Record<string, number>, circuit: meta.circuit as {parts: any[]} | undefined, meta};
};

describe('đề từng đọc sai', () => {
  it.each<[string, string, Record<string, number>]>([
    ['Thấu kính hội tụ cho ảnh thật cao gấp 2 lần vật và cách thấu kính 30 cm. Tính tiêu cự.', 'DRAWN_LENS', {d: 15, f: 10}],
    ['Mot vat duoc nem xien voi van toc 20 m/s, goc nem 30 do. Tinh tam xa va do cao cuc dai.', 'DRAWN_THROW', {v: 20, a: 30}],
    ['Một quần thể có 100 cá thể, mỗi năm tăng 20 phần trăm, sức chứa môi trường 1000 con. Tính số cá thể sau 5 năm.', 'DRAWN_GROWTH', {N0: 100, K: 1000, r: 0.2}],
    ['Tia sáng truyền từ thủy tinh chiết suất căn 2 ra không khí với góc tới 30 độ. Tính góc khúc xạ.', 'DRAWN_REFRACTION', {i: 30, n1: 1.414, n2: 1}],
    ['Tia sáng truyền từ không khí vào thủy tinh có chiết suất 1,5 với góc tới 45 độ. Tính góc khúc xạ.', 'DRAWN_REFRACTION', {i: 45, n1: 1, n2: 1.5}],
    ['Hai điện tích q1 = 10^-8 C và q2 = -10^-8 C đặt cách nhau 10 cm trong không khí. Tính lực tương tác.', 'DRAWN_CHARGES', {q1: 0.01, q2: -0.01, d: 0.1}],
    ['Ném một vật lên theo mặt phẳng nghiêng góc 30 độ với vận tốc đầu 6 m/s. Tính quãng đường lên cao nhất.', 'DRAWN_INCLINE', {al: 30, v0: 6}],
    ['Vật dao động với phương trình x = 6cos(4πt + π/3) cm. Tính chu kì.', 'DRAWN_SPRING', {A: 6}],
    ['Một vật dao động điều hòa theo phương trình x = 5cos(10t) (cm). Tính vận tốc cực đại.', 'DRAWN_SPRING', {k: 40, m: 0.4, A: 5}],
  ])('%s', (say, id, num) => {
    const r = read(say);
    expect(r.id).toBe(id);
    for (const [k, v] of Object.entries(num)) expect(r.num[k], k).toBeCloseTo(v, 2);
  });

  it('phương trình dao động báo lại nguyên vẹn, không xé thành từng số', () => {
    expect(read('Vật dao động với phương trình x = 6cos(4πt + π/3) cm. Tính chu kì.').meta.told).toBe('Đã dựng theo đề: x = 6cos(4πt + π/3).');
  });

  it('hai xe gặp nhau mở đúng bài hai vật, đúng số của đề', () => {
    const r = read('Lúc 7 giờ hai xe cùng khởi hành từ A và B cách nhau 100 km, đi ngược chiều với vận tốc 40 km/h và 60 km/h. Hỏi khi nào gặp nhau?');
    expect(r.id).toBe('PHYS_TWO_MOVERS');
    expect(r.meta.set).toMatchObject({dir: 'opposite', v1: 40, v2: 60, d: 100, tre: 0});
  });

  it('"2n = 8" là bộ nhiễm sắc thể, không phải 2 niutơn', () => {
    const r = read('Một loài có bộ nhiễm sắc thể 2n = 8. Tế bào nguyên phân 3 lần. Tính số tế bào con.');
    expect(r.id).toBe('DRAWN_DOUBLE');
    expect(r.meta.drawn).toMatchObject({what: 'cell', num: {k: 3, c: 8}});
    expect(r.meta.told).not.toContain('2 N');
  });

  it('điện tích cỡ 10⁻⁸ C ghi theo nC, không tròn thành 0', () => {
    const {meta} = read('Hai điện tích q1 = 10^-8 C và q2 = -10^-8 C đặt cách nhau 10 cm trong không khí. Tính lực tương tác.');
    const d = drawnScene(meta.drawn as Fig);
    const words = d.draw(initialP(d), 0, initialS(d)).flatMap((h) => (h.t === 'text' ? [h.s] : [])).join(' | ');
    expect(words).toContain('10 nC');
  });

  it.each([
    'Mạch xoay chiều có R = 100 Ω, L = 2/π H, C = 100/π µF, đặt vào điện áp u = 200√2cos(100πt) V. Tính cường độ dòng điện.',
    'Mạch RLC có R = 50 Ω, cuộn cảm thuần L = 1/π H, C = 10^-4/(2π) F, tần số 50 Hz, điện áp hiệu dụng 100 V. Tính tổng trở.',
  ])('mạch xoay chiều viết theo π: %s', (say) => {
    const c = read(say).circuit;
    expect(c).toBeDefined();
    const kinds = c!.parts.map((q) => q.kind);
    expect(kinds).toEqual(expect.arrayContaining(['resistor', 'inductor', 'capacitor', 'ac']));
  });
});
