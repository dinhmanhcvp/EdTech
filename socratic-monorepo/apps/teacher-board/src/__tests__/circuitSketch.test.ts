import {describe, expect, it, vi} from 'vitest';
import {arrangement, solve, type Circuit, type PartState} from '../utils/circuit/netlist';
import {nameParts, parseLabel, recognizeCircuit, tidyStrokes, relabel} from '../utils/circuit/sketchCircuit';
import {circleStrokePoints, losesParts} from '../utils/sketchSolid';
import {recognizeDrawn} from '../utils/drawn';
import {DECOYS, MECH, OPTICS} from './drawnInk.fixture';
import {joinedPlate, USER_COIL} from './userCircuitInk.fixture';
import {CASES, PARTS, pen, type Ink} from './circuitInk.fixture';
import {asHand} from './handInk.fixture';

// hàng trăm nét tay mỗi bài: chạy cả bộ cùng lúc thì chậm gấp nhiều lần chạy riêng
vi.setConfig({testTimeout: 120_000});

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

  for (const [name, [draw, want]] of Object.entries(PARTS))
    it(`${name}: đọc đúng cả nét tay, vẽ gọn lại vẫn đọc ra như cũ`, () => {
      let [neat, hand] = [0, 0];
      for (let seed = 1; seed <= 12; seed++) {
        const a = recognizeCircuit(draw(pen(seed)));
        if (a && kinds(a.circuit) === want && kinds(recognizeCircuit(tidyStrokes(a.circuit).map((points) => ({points})))!.circuit) === want) neat++;
        const b = recognizeCircuit(asHand(seed, () => draw(pen(seed))));
        if (b && kinds(b.circuit) === want) hand++;
      }
      expect(neat).toBe(12);
      expect(hand).toBeGreaterThanOrEqual(9);
    });
  it('khóa hai vị trí: chốt chung là đầu nối với tụ, không phải với nguồn', () => {
    const c = recognizeCircuit(PARTS['khóa hai vị trí, tụ, cuộn cảm'][0](pen(3)))!.circuit;
    const k = c.parts.find((q) => q.kind === 'spdt')!;
    const cap = c.parts.find((q) => q.kind === 'capacitor')!;
    expect(k.a.x).toBeCloseTo(cap.a.x, 0);
  });

  const LABELS: [string, (p: Pen) => Ink[]][] = [
    ['khóa K mở, ampe kế, vôn kế đo hai đầu đèn', (p) => [...p.word(170, 55, 26, 'K'), ...p.word(130, 205, 24, 'E=12V')]],
    ['hộp vẽ bốn nét', (p) => [...p.word(215, 42, 28, 'R=20Ω'), ...p.word(130, 195, 24, '12V')]],
    ['R₁ nt (R₂ ∥ R₃)', (p) => [...p.word(150, 66, 26, 'R₁=20Ω'), ...p.word(350, 22, 24, 'R₂=10Ω'), ...p.word(126, 225, 24, 'E')]],
    ['khóa K là đoạn cuối của nét dây', (p) => [...p.word(200, 50, 24, 'K'), ...p.word(424, 225, 28, 'R=10Ω')]],
    ['không nguồn, hai đầu A B', (p) => [...p.word(150, 145, 26, 'R₁=20Ω'), ...p.word(350, 88, 24, 'R₂')]],
  ];
  for (const [name, labels] of LABELS)
    it(`chữ ghi sát linh kiện không bị coi là dây, không làm sai mạch, không mất khỏi bảng: ${name}`, () => {
      const bad: string[] = [];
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

it('khung cảm ứng làm nét rung li ti: vẫn đọc ra đúng mạch', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const dense = (p: {x: number; y: number}[]) => p.flatMap((b, i) => {
    const a = p[i - 1] ?? b;
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 3));
    return Array.from({length: n}, (_, j) => ({x: a.x + ((b.x - a.x) * (j + 1)) / n + 2 * rnd(), y: a.y + ((b.y - a.y) * (j + 1)) / n + 2 * rnd()}));
  });
  let [n, ok] = [0, 0];
  for (const [draw, want] of Object.values(CASES)) for (let s = 1; s <= 3; s++) {
    n++;
    const c = recognizeCircuit(draw(pen(s)).map((q) => ({points: dense(q.points)})));
    if (c?.sure && kinds(c.circuit) === want) ok++;
  }
  expect(ok).toBeGreaterThanOrEqual(0.85 * n);
});

it('mạch đọc chưa ra thì không bị nắn thành hình học mất pin, điện trở; hình học thật vẫn nắn', () => {
  for (const n of ['hộp vẽ bốn nét', 'bộ hai pin', 'tụ song song với điện trở', 'hai đèn song song, nhánh dọc'] as const) expect(losesParts(CASES[n][0](pen(2))), n).toBe(true);
  for (const [n, f] of Object.entries(DECOYS)) for (let k = 1; k <= 4; k++) expect(losesParts(f(k)), n).toBe(false);
});

it('cuộn dây và nguồn thầy vẽ trên khung: nhấc phấn chỗ nào cũng ra cuộn dây, bộ đọc mạch vẫn thấy đủ cuộn và pin', () => {
  for (const [n, ink] of Object.entries(USER_COIL)) {
    const c = recognizeCircuit(ink);
    expect(recognizeDrawn(ink)[0]?.fig.kind, n).toBe('solenoid');
    expect([c?.sure, kinds(c?.circuit), c?.labels], n).toEqual([true, 'battery inductor', []]);
    expect(kinds(recognizeCircuit(tidyStrokes(c!.circuit).map((points) => ({points})))!.circuit), n).toBe('battery inductor');
  }
});

it('móc nhỏ lúc đặt và nhấc bút không làm hỏng việc đọc hình', () => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  type P = {x: number; y: number};
  const tail = (e: P, n: P): P[] => {
    if (rnd() > 0.6) return [];
    const a = Math.atan2(n.y - e.y, n.x - e.x) + (rnd() < 0.5 ? 1 : -1) * (0.3 + 0.9 * rnd());
    const r = 10 * (0.5 + rnd() / 2);
    return [1, 2, 3, 4].map((i) => ({x: e.x + (Math.cos(a) * r * i) / 4, y: e.y + (Math.sin(a) * r * i) / 4}));
  };
  const hooked = (ink: {points: P[]}[]) => ink.map(({points: p}) => ({points: [...tail(p[0], p[Math.min(3, p.length - 1)]).reverse(), ...p, ...tail(p[p.length - 1], p[Math.max(0, p.length - 4)])]}));
  let [n, ok] = [0, 0];
  for (const [draw, want] of Object.values(CASES)) for (let s = 1; s <= 6; s++) (n++, kinds(recognizeCircuit(hooked(draw(pen(s))))?.circuit) === want && ok++);
  expect(ok).toBeGreaterThanOrEqual(0.8 * n);
  for (const f of [...Object.values(MECH), ...Object.values(OPTICS)]) expect(recognizeDrawn(hooked(f(1)))[0]?.fig.kind).toBe(recognizeDrawn(f(1))[0]?.fig.kind);
});

it('cuộn dây to, vạch pin liền nét với dây: nắn thành ống dây vẫn còn đủ dây dẫn và pin', () => {
  for (const n of [3, 4, 6]) for (const h of [150, 300]) for (const joined of [true, false]) {
    const ink = joinedPlate(n, 85, h, joined);
    const c = recognizeCircuit(ink);
    expect([kinds(c?.circuit), c?.sure, c?.labels], `${n} ${h} ${joined}`).toEqual(['battery inductor', true, []]);
    const hit = recognizeDrawn(ink)[0];
    expect([hit?.fig.kind, hit?.sure], `${n} ${h} ${joined}`).toEqual(['solenoid', true]);
    expect(kinds(recognizeCircuit(hit.tidy.map((points) => ({points})))!.circuit), `${n} ${h} ${joined}`).toBe('battery inductor');
    expect(kinds(recognizeCircuit(tidyStrokes(c!.circuit).map((points) => ({points})))!.circuit)).toBe('battery inductor');
  }
});

it('ống dây liền dây nối, có hay không có lõi: nắn xong vẫn còn đủ hai dây nối', () => {
  const coil = Array.from({length: 97}, (_, i) => ({x: 300 + 2.4 * i + 18 * Math.sin((i * Math.PI) / 8), y: 300 - 45 * (1 - Math.cos((i * Math.PI) / 8))}));
  const ink = [{points: [{x: 300, y: 420}, ...coil, {x: 530, y: 420}]}, {points: [{x: 250, y: 420}, {x: 300, y: 420}]}];
  for (const all of [ink, [...ink, {points: [{x: 260, y: 255}, {x: 575, y: 255}]}]]) {
    const hit = recognizeDrawn(all)[0];
    expect(hit?.fig.kind).toBe('solenoid');
    for (const x of [300, 530]) expect(hit.tidy.some((ps) => ps.some((p) => Math.hypot(p.x - x, p.y - 420) < 6))).toBe(true);
  }
});
