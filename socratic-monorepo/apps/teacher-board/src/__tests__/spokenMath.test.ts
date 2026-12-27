import {readPlane} from '../utils/planeFunction';
import {describe, expect, it} from 'vitest';
import {spokenFunctions} from '../utils/voice/spokenMath';
import {parseEquation} from '../utils/mathExpr';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';

/** giá trị hàm tại x: so bằng số, không so chuỗi */
const at = (text: string, x: number) => (spokenFunctions(text) ?? '').split(' ; ').map((e) => {
    const q = parseEquation(e);
    return q.kind === 'explicit' ? q.fn.eval(x) : NaN;
  });

describe('lời đọc hàm số', () => {
  it.each([
    ['Vẽ đồ thị y bằng x bình phương trừ 3x.', (x: number) => x * x - 3 * x],
    ['Vẽ đồ thị hàm số y bằng x mũ 3 trừ 3x cộng 2 nhé.', (x: number) => x ** 3 - 3 * x + 2],
    ['Vẽ đồ thị sin 2x', (x: number) => Math.sin(2 * x)],
    ['Vẽ đồ thị hàm số y = 2x + 1', (x: number) => 2 * x + 1],
    ['bây giờ cô vẽ đồ thị hàm số y bằng hai x bình phương cộng ba x trừ năm', (x: number) => 2 * x * x + 3 * x - 5],
    ['đồ thị hàm số y bằng một phần x', (x: number) => 1 / x],
    ['vẽ đồ thị y bằng một phần hai x bình phương', (x: number) => (x * x) / 2],
    ['vẽ đồ thị y bằng căn bậc hai của x cộng 1', (x: number) => Math.sqrt(x) + 1],
    ['vẽ đồ thị y bằng e mũ 2x trừ 1', (x: number) => Math.exp(2 * x) - 1],
    ['vẽ đồ thị f x bằng âm x lập phương', (x: number) => -(x ** 3)],
    ['vẽ đồ thị y bằng 2 sin 3x cộng 1', (x: number) => 2 * Math.sin(3 * x) + 1],
    ['vẽ đồ thị y bằng mở ngoặc x trừ 1 đóng ngoặc bình phương', (x: number) => (x - 1) ** 2],
    ['vẽ parabol y bằng x bình phương trừ 4x cộng 3 trên đoạn 0 đến 4', (x: number) => x * x - 4 * x + 3],
    ['vẽ đồ thị y bằng 0,5x cộng 2', (x: number) => 0.5 * x + 2],
  ])('%s', (text, f) => {
    for (const x of [0.7, 2.3]) expect(at(text, x)[0]).toBeCloseTo(f(x), 9);
    expect(at(text, 1)).toHaveLength(1);
  });

  it('hai hàm số trong một câu', () => {
    expect(at('vẽ đồ thị y bằng x bình phương và y bằng 2x cộng 3', 3)).toEqual([9, 9]);
  });

  it.each(['Vẽ đồ thị vận tốc theo thời gian', 'đồ thị phân bố chuẩn', 'đồ thị nam châm', 'mở mô hình tim người', 'con lắc đơn dài 1,2 m'])('không phải hàm số: %s', (t) => {
    expect(spokenFunctions(t)).toBeNull();
  });
});

describe('câu nói có số liệu mở đúng mô hình với đúng số', () => {
  const open = (t: string) => {
    const bp = matchInstantStemBlueprint(t);
    return {id: bp?.templateId, p: Object.fromEntries((bp?.parameters ?? []).map((q) => [q.key, q.defaultValue]))};
  };
  it('con lắc đơn: đổi độ ra radian, không bị "chu kì dao động" kéo sang con lắc lò xo', () => {
    const r = open('Bây giờ cô vẽ con lắc đơn dây dài 1,2 m, góc lệch ban đầu 30 độ. Các em quan sát chu kì dao động nhé.');
    expect(r.id).toBe('PHYS_PENDULUM');
    expect(r.p.L).toBe(1.2);
    expect(r.p.theta0).toBeCloseTo(Math.PI / 6, 6);
  });
  it('ném xiên, thấu kính (cm → mm), mạch xoay chiều', () => {
    expect(open('Ném xiên với vận tốc 20 m/s, góc 30 độ').p).toMatchObject({v0: 20, alpha: 30});
    expect(open('Cho thấu kính hội tụ tiêu cự 10 cm, vật cách thấu kính 15 cm').p).toMatchObject({f: 100, d: 150});
    expect(open('Mạch RLC nối tiếp R bằng 80 ôm, L = 0,3 H, C = 20 μF').p).toMatchObject({R: 80, L: 0.3, C: 20});
  });
  it('công thức không bị đọc thành số liệu', () => {
    expect(open('T = 2π√(l/g)').p).toMatchObject({L: 2, g: 9.8});
    expect(open("1/f = 1/d + 1/d'").p).toMatchObject({f: 100, d: 220});
  });
  it('cách gọi thường dùng khi nói; chữ gần giống không mở nhầm mô hình khác', () => {
    expect(open('Định luật Ôm').id).toBe('PHYS_DC_CIRCUIT');
    expect(open('Lực đẩy Ác-si-mét').id).toBe('PHYS_FLUID_PRESSURE');
    expect(open('Phản ứng trung hòa').id).toBe('CHEM_ACID_BASE');
    expect(open('Cho kẽm tác dụng với axit clohidric nồng độ 0,5 mol/l.').id).toBe('CHEM_BALANCE_SCALE');
    expect(open('Động cơ điện một chiều').id).toBeUndefined();
    expect(open('Khúc xạ ánh sáng góc tới 30 độ').id).toBeUndefined();
  });
  it('"vuông tại A" không phải "ống tai"', () => {
    expect(open('Cho tam giác ABC vuông tại A, AB bằng 3 cm, AC bằng 4 cm').id).not.toBe('BIO_EAR_HEARING');
    expect(open('cấu tạo ống tai').id).toBe('BIO_EAR_HEARING');
  });
});

describe('lời đọc mơ hồ hoặc nhiều vế', () => {
  it.each([
    ['vẽ đồ thị y bằng sin bình x', (x: number) => Math.sin(x) ** 2],
    ['vẽ đồ thị y bằng cos bình 2x', (x: number) => Math.cos(2 * x) ** 2],
    ['vẽ đồ thị y bằng tang bình x cộng 1', (x: number) => Math.tan(x) ** 2 + 1],
    ['vẽ đồ thị y bằng x trừ 1 tất cả bình phương', (x: number) => (x - 1) ** 2],
    ['vẽ đồ thị y bằng x cộng 1 tất cả mũ 3', (x: number) => (x + 1) ** 3],
    ['vẽ đồ thị y bằng x cộng 1 tất cả trên x trừ 2', (x: number) => (x + 1) / (x - 2)],
    ['vẽ đồ thị y bằng x cộng 1 trên x trừ 2', (x: number) => (x + 1) / (x - 2)],
    ['vẽ đồ thị y bằng x bình trừ 4 trên x', (x: number) => x * x - 4 / x],
    ['vẽ đồ thị y bằng x cộng một trên x', (x: number) => x + 1 / x],
    ['vẽ đồ thị y bằng cos của 2x cộng pi trên 3', (x: number) => Math.cos(2 * x + Math.PI / 3)],
    ['vẽ đồ thị y bằng sin x cộng 1', (x: number) => Math.sin(x) + 1],
  ])('%s', (text, f) => {
    for (const x of [0.7, 2.3]) expect(at(text, x)[0]).toBeCloseTo(f(x), 9);
  });
  it('bất phương trình và y² không phải hàm số', () => {
    for (const s of ['y^2 = 4x', String.raw`y \le 2x+1`, 'y > x^2', 'y ≤ 3']) expect(readPlane(s)).toBeNull();
    expect(readPlane(String.raw`y = \left(x-1\right)^2`)).not.toBeNull();
  });
});
