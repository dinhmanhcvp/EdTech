import {describe, expect, it} from 'vitest';
import {arrangement, solve, type Circuit, type PartState} from '../utils/circuit/netlist';
import {nameParts, parseLabel, recognizeCircuit, tidyStrokes, relabel} from '../utils/circuit/sketchCircuit';
import {circleStrokePoints} from '../utils/sketchSolid';
import {pen, type Ink} from './circuitInk.fixture';

type Pen = ReturnType<typeof pen>;
const SEEDS = Array.from({length: 24}, (_, i) => i + 1);
const kinds = (c?: Circuit | null) => (c ? c.parts.map((q) => q.kind).sort().join(' ') : 'null');
/** mọi điện trở, đèn 10 Ω, nguồn 12 V không điện trở trong, khóa đóng */
const state = (c: Circuit): Record<string, PartState> => Object.fromEntries(c.parts.map((q) => [q.id, {e: 12, r: q.kind === 'battery' || q.kind === 'terminals' ? 0 : 10, closed: true}]));
const total = (c: Circuit) => {
  const s = solve(c, state(c));
  const src = c.parts.find((q) => q.kind === 'battery' || q.kind === 'terminals')!;
  return src ? -s.i[src.id] : NaN;
};
const shape = (c: Circuit) => arrangement(c, state(c))?.replace(/[₀-₉]/g, '') ?? null;

/** tên → [cách vẽ, linh kiện, dòng mạch chính khi R = 10 Ω, E = 12 V, dạng mắc] */
const CASES: Record<string, [(p: Pen) => Ink[], string, number, string | null]> = {
  'nguồn + 2 điện trở nối tiếp, dây từng đoạn': [(p) => [p.line([100, 215], [100, 100], [180, 100]), ...p.box(220, 100, 80, 32), p.line([260, 100], [340, 100]), ...p.box(380, 100, 80, 32), p.line([420, 100], [500, 100], [500, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true)], 'battery resistor resistor', 0.6, 'R nt R'],
  'khung dây một nét, linh kiện vẽ đè lên': [(p) => [p.line([100, 100], [500, 100], [500, 340], [100, 340], [100, 100]), ...p.box(220, 100, 80, 32), ...p.lamp(390, 100), ...p.battery(300, 340, false)], 'battery lamp resistor', 0.6, 'R nt Đ'],
  'hộp vẽ bốn nét': [(p) => [p.line([100, 200], [100, 100], [210, 100]), ...p.box4(250, 100, 80, 34), p.line([290, 100], [420, 100], [420, 330], [100, 330], [100, 213]), ...p.battery(100, 206, true, 1)], 'battery resistor', 1.2, 'R'],
  'R₁ nt (R₂ ∥ R₃)': [(p) => [p.line([90, 230], [90, 120], [140, 120]), ...p.box(180, 120, 76, 30), p.line([218, 120], [280, 120]), p.line([340, 70], [280, 70], [280, 180], [340, 180]), ...p.box(380, 70, 76, 30), ...p.box(380, 180, 76, 30), p.line([418, 70], [480, 70], [480, 180], [418, 180]), p.line([480, 120], [560, 120], [560, 350], [90, 350], [90, 243]), ...p.battery(90, 236, true)], 'battery resistor resistor resistor', 0.8, 'R nt (R ∥ R)'],
  'hai đèn song song, nhánh dọc': [(p) => [p.line([100, 210], [100, 100], [500, 100], [500, 190]), ...p.lamp(500, 214), p.line([500, 238], [500, 340], [100, 340], [100, 223]), ...p.battery(100, 216, true), p.line([300, 100], [300, 190]), ...p.lamp(300, 214), p.line([300, 238], [300, 340])], 'battery lamp lamp', 2.4, 'Đ ∥ Đ'],
  'khóa K mở, ampe kế, vôn kế đo hai đầu đèn': [(p) => [p.line([100, 210], [100, 120], [150, 120]), p.line([150, 120], [198, 90]), p.line([208, 120], [260, 120]), ...p.meter(284, 120, 'A'), p.line([308, 120], [400, 120]), ...p.lamp(424, 120), p.line([448, 120], [540, 120], [540, 340], [100, 340], [100, 223]), ...p.battery(100, 216, true), p.line([370, 120], [370, 50], [400, 50]), ...p.meter(424, 50, 'V'), p.line([448, 50], [480, 50], [480, 120])], 'ammeter battery lamp switch voltmeter', 1.2, 'Đ'],
  'khóa K là đoạn cuối của nét dây': [(p) => [p.line([100, 210], [100, 120], [200, 120], [252, 86]), p.line([262, 120], [400, 120], [400, 200]), ...p.box(400, 240, 32, 80), p.line([400, 280], [400, 340], [100, 340], [100, 223]), ...p.battery(100, 216, true)], 'battery resistor switch', 1.2, 'R'],
  'điện trở zigzag liền dây': [(p) => [p.line([100, 215], [100, 100], [220, 100], [228, 84], [244, 116], [260, 84], [276, 116], [292, 84], [308, 116], [316, 100], [460, 100], [460, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true)], 'battery resistor', 1.2, 'R'],
  'tụ song song với điện trở': [(p) => [p.line([100, 215], [100, 100], [460, 100], [460, 180]), ...p.box(460, 220, 32, 80), p.line([460, 260], [460, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true), p.line([280, 100], [280, 160], [320, 160]), ...p.capacitor(327, 160), p.line([334, 160], [380, 160], [380, 340])], 'battery capacitor resistor', 1.2, 'R'],
  'biến trở có mũi tên chéo': [(p) => [p.line([100, 215], [100, 100], [240, 100]), ...p.box(285, 100, 90, 32), p.line([250, 140], [322, 58]), p.line([330, 100], [460, 100], [460, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true)], 'battery rheostat', 1.2, 'R'],
  'bộ hai pin': [(p) => [p.line([100, 100], [500, 100], [500, 340], [100, 340], [100, 100]), ...p.box(300, 100, 90, 34), ...p.battery(300, 340, false, 1, 2)], 'battery resistor', 1.2, 'R'],
  'không nguồn, hai đầu A B': [(p) => [p.line([60, 200], [140, 200]), ...p.box(180, 200, 80, 32), p.line([220, 200], [280, 200]), p.line([330, 140], [280, 140], [280, 260], [330, 260]), ...p.box(370, 140, 80, 32), ...p.lamp(370, 260), p.line([410, 140], [470, 140], [470, 260], [393, 260]), p.line([470, 200], [560, 200])], 'lamp resistor resistor terminals', 0.8, 'R nt (R ∥ Đ)'],
};

describe('đọc sơ đồ mạch vẽ tay', () => {
  for (const [name, [draw, want, amps, arr]] of Object.entries(CASES))
    it(name, () => {
      const bad: string[] = [];
      for (const seed of SEEDS) {
        const r = recognizeCircuit(draw(pen(seed)));
        const c = r?.circuit;
        const got = `${kinds(c)} | ${c ? total(c).toFixed(2) : ''} | ${c ? shape(c) : ''} | ${r?.sure}`;
        if (got !== `${want} | ${amps.toFixed(2)} | ${arr} | true`) bad.push(`${seed}: ${got}`);
      }
      expect(bad).toEqual([]);
    });

  it('kí hiệu gọn đọc lại ra đúng mạch cũ, và vẽ thêm một điện trở song song thì tính lại', () => {
    for (const [name, [draw, want, amps]] of Object.entries(CASES)) {
      const c = recognizeCircuit(draw(pen(3)))!.circuit;
      const again = recognizeCircuit(tidyStrokes(c).map((points) => ({points})));
      expect(`${name}: ${kinds(again?.circuit)}`).toBe(`${name}: ${want}`);
      expect(total(again!.circuit)).toBeCloseTo(amps, 2);
    }
    const p = pen(5);
    const c = recognizeCircuit(CASES['hộp vẽ bốn nét'][0](p))!.circuit;
    const more = recognizeCircuit([...tidyStrokes(c).map((points) => ({points})), p.line([180, 100], [180, 200], [220, 200]), ...p.box(255, 200, 70, 30), p.line([290, 200], [340, 200], [340, 100])])!;
    expect(shape(more.circuit)).toBe('R ∥ R');
    expect(total(more.circuit)).toBeCloseTo(2.4, 2);
  });

  it('chữ ghi sát linh kiện không bị coi là dây, không làm sai mạch, không mất khỏi bảng', () => {
    const LABELS: [string, (p: Pen) => Ink[]][] = [
      ['khóa K mở, ampe kế, vôn kế đo hai đầu đèn', (p) => [...p.word(170, 55, 26, 'K'), ...p.word(130, 205, 24, 'E=12V')]],
      ['hộp vẽ bốn nét', (p) => [...p.word(215, 42, 28, 'R=20Ω'), ...p.word(130, 195, 24, '12V')]],
      ['R₁ nt (R₂ ∥ R₃)', (p) => [...p.word(150, 66, 26, 'R₁=20Ω'), ...p.word(350, 22, 24, 'R₂=10Ω'), ...p.word(126, 225, 24, 'E')]],
      ['khóa K là đoạn cuối của nét dây', (p) => [...p.word(200, 50, 24, 'K'), ...p.word(424, 225, 28, 'R=10Ω')]],
      ['không nguồn, hai đầu A B', (p) => [...p.word(150, 145, 26, 'R₁=20Ω'), ...p.word(350, 88, 24, 'R₂')]],
    ];
    const bad: string[] = [];
    for (const [name, labels] of LABELS)
      for (const seed of SEEDS) {
        const p = pen(seed);
        const ink = CASES[name][0](p);
        const notes = labels(p);
        const r = recognizeCircuit([...ink, ...notes]);
        const [, want, amps] = CASES[name];
        const got = r ? `${kinds(r.circuit)} ${total(r.circuit).toFixed(2)} sót ${notes.map((_, k) => k).filter((k) => !r.labels.includes(ink.length + k)).join()}` : 'null';
        if (got !== `${want} ${amps.toFixed(2)} sót `) bad.push(`${name} ${seed}: ${got}`);
      }
    expect(bad).toEqual([]);
  });

  it('cực dương ở phía vạch dài', () => {
    const at = (plus: 1 | -1) => {
      const p = pen(2);
      const c = recognizeCircuit([p.line([100, 100], [500, 100], [500, 340], [100, 340], [100, 100]), ...p.box(300, 100, 90, 34), ...p.battery(300, 340, false, plus)])!.circuit;
      const b = c.parts.find((q) => q.kind === 'battery')!;
      return Math.sign(b.a.x - b.b.x);
    };
    expect(at(1)).toBe(1);
    expect(at(-1)).toBe(-1);
  });

  it('vẽ bằng công cụ Hình (chỉ có đỉnh, thẳng tuyệt đối)', () => {
    const q = (...v: [number, number][]) => ({points: v.map(([x, y]) => ({x, y}))});
    const ink = [q([100, 100], [500, 100], [500, 340], [100, 340], [100, 100]), q([180, 84], [260, 84], [260, 116], [180, 116], [180, 84]), {points: circleStrokePoints(390, 100, 22)}, q([374, 84], [406, 116]), q([406, 84], [374, 116]), q([294, 318], [294, 362]), q([306, 330], [306, 350])];
    const r = recognizeCircuit(ink)!;
    expect(kinds(r.circuit)).toBe('battery lamp resistor');
    expect(total(r.circuit)).toBeCloseTo(0.6, 3);
  });
});

describe('không bắt nhầm hình khác thành mạch điện', () => {
  const other: Record<string, (p: Pen) => Ink[]> = {
    'chữ nhật có hai đường chéo': (p) => [p.line([100, 100], [400, 100], [400, 300], [100, 300], [100, 100]), p.line([100, 100], [400, 300]), p.line([400, 100], [100, 300])],
    'tam giác có đường tròn nội tiếp': (p) => [p.line([100, 350], [300, 80], [500, 350], [100, 350]), p.ring(300, 262, 88)],
    'đường tròn và hai tiếp tuyến': (p) => [p.ring(350, 220, 90), p.line([80, 220], [310, 139]), p.line([80, 220], [310, 301])],
    'hình lập phương': (p) => [p.line([100, 180], [280, 180], [280, 360], [100, 360], [100, 180]), p.line([100, 180], [170, 110], [350, 110], [280, 180]), p.line([350, 110], [350, 290], [280, 360]), p.line([170, 110], [170, 290], [350, 290]), p.line([170, 290], [100, 360])],
    'benzen': (p) => [p.line([300, 190], [395, 245], [395, 355], [300, 410], [205, 355], [205, 245], [300, 190]), p.line([300, 215], [372, 257]), p.line([372, 343], [300, 385]), p.line([228, 343], [228, 257])],
    'trục và đồ thị gấp khúc': (p) => [p.line([100, 400], [100, 80]), p.line([80, 380], [520, 380]), p.line([100, 380], [220, 200], [360, 200], [480, 380])],
    'đòn bẩy và hai vật': (p) => [p.line([100, 200], [500, 200]), p.line([280, 260], [300, 200], [320, 260], [280, 260]), ...p.box(135, 175, 50, 50), ...p.box(467, 182, 35, 35)],
    'vật chìm trong bình nước': (p) => [p.line([100, 100], [100, 400], [400, 400], [400, 100]), p.line([100, 180], [400, 180]), ...p.box(250, 290, 80, 80)],
    'hình chữ nhật trong hình chữ nhật': (p) => [p.line([100, 100], [500, 100], [500, 400], [100, 400], [100, 100]), ...p.box(300, 250, 130, 90)],
    'mặt phẳng nghiêng có vật': (p) => [p.line([100, 350], [480, 350], [480, 140], [100, 350]), p.line([270, 252], [315, 228], [292, 185], [247, 209], [270, 252])],
  };
  for (const [name, draw] of Object.entries(other))
    it(name, () => {
      const hit = SEEDS.filter((s) => recognizeCircuit(draw(pen(s)))?.sure);
      expect(hit).toEqual([]);
    });
});

describe('chữ ghi cạnh linh kiện', () => {
  it('đọc tên và giá trị', () => {
    expect(parseLabel('R_{1}=10\\Omega')).toEqual({base: 'R', index: '1', value: 10});
    expect(parseLabel('E = 4,5 V')).toEqual({base: 'E', index: undefined, value: 4.5});
    expect(parseLabel('r=0.5')).toEqual({base: 'r', index: undefined, value: 0.5});
    expect(parseLabel('12V')).toEqual({base: 'E', value: 12});
    expect(parseLabel('Đ₂')).toEqual({base: 'D', index: '2', value: undefined});
    expect(parseLabel('x^2+1')).toBeNull();
  });
  it('số AI đọc cả vùng được điền đúng linh kiện đứng cạnh chữ, không theo tên mặc định', () => {
    const p = pen(4);
    const sk = recognizeCircuit([...CASES['R₁ nt (R₂ ∥ R₃)'][0](p), ...p.word(150, 66, 26, 'R₁=20Ω'), ...p.word(126, 225, 24, 'E=12V')])!;
    const left = (c: Circuit) => c.parts.filter((q) => q.kind === 'resistor').sort((a, b) => a.a.x + a.b.x - b.a.x - b.b.x)[0];
    expect(sk.notes).toHaveLength(2);
    const c = relabel(sk, 'R_1 = 20\\Omega\nE = 9V, r = 1,5\\,\\Omega')!;
    expect([left(c).name, left(c).value]).toEqual(['R₁', 20]);
    expect(c.parts.filter((q) => q.value !== undefined).length).toBe(2);
    expect(c.parts.find((q) => q.kind === 'battery')).toMatchObject({value: 9, r: 1.5});
    // AI đọc ra nhiều chữ hơn số cụm chữ cạnh điện trở: không đoán bừa
    expect(relabel(sk, 'R_1 = 20\\Omega\nR_2 = 30\\Omega')).toBeNull();
  });
  it('tên ghi trên bảng được giữ, chỗ còn lại đánh số tiếp', () => {
    const c: Circuit = {parts: [
      {id: 'a', kind: 'resistor', name: '', a: {x: 0, y: 0}, b: {x: 50, y: 0}},
      {id: 'b', kind: 'resistor', name: '', a: {x: 100, y: 0}, b: {x: 150, y: 0}},
      {id: 'e', kind: 'battery', name: '', a: {x: 0, y: 200}, b: {x: 10, y: 200}},
    ], wires: []};
    nameParts(c, [{c: {x: 25, y: -20}, base: 'R', index: '2', value: 30}, {c: {x: 5, y: 230}, base: 'E', value: 9}, {c: {x: 5, y: 230}, base: 'r', value: 1}]);
    expect(c.parts.map((q) => [q.name, q.value, q.r])).toEqual([['R₂', 30, undefined], ['R₁', undefined, undefined], ['E', 9, 1]]);
  });
});
