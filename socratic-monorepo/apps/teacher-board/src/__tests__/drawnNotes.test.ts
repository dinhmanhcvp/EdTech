import {describe, expect, it} from 'vitest';
import {circuitModel, readoutsOf, slidersOf} from '../utils/circuit/model';
import type {Circuit, Part} from '../utils/circuit/netlist';
import {parseLabel} from '../utils/circuit/sketchCircuit';
import {drawnScene, recognizeDrawn} from '../utils/drawn';
import {pushed, pushScene} from '../utils/drawn/sceneMore';
import {motionScene} from '../utils/drawn/sceneOptics';
import {springScene} from '../utils/drawn/sceneMech';
import {gripPoint} from '../engines/families/HandControl';
import {fillSlots, quantitiesIn, type Slot} from '../utils/drawn/shapes';
import {initialP, initialS} from '../engines/families/Controls';
import {MORE} from './drawnInk.fixture';

const q = (t: string) => quantitiesIn(t).map((x) => [x.sym, x.value * (x.sign ?? 1), x.dim]);
const slot = (key: string, sym: string, dim: Slot['dim'], x: number): Slot => ({key, sym, dim, at: {x, y: 0}});

describe('nhãn linh kiện trên mạch vẽ tay', () => {
  it('số định mức viết cách tên không bị ăn thành chỉ số', () => {
    expect(parseLabel('Đ 12V-6W')).toEqual({base: 'D', index: undefined, rated: {u: 12, p: 6}});
    expect(parseLabel('Đ 220V-100W')?.rated).toEqual({u: 220, p: 100});
    expect(parseLabel('U 220V-50Hz')).toMatchObject({base: 'U', value: 220, hz: 50});
    expect(parseLabel('Đ1 12V-6W')).toMatchObject({index: '1', rated: {u: 12, p: 6}});
  });
  it('bội số của đơn vị đổi về đơn vị của mô hình', () => {
    expect(parseLabel('R = 2 MΩ')).toMatchObject({base: 'R', value: 2e6});
    expect(parseLabel('U = 1 kV')).toMatchObject({base: 'U', value: 1000});
  });
  it('mu Hi Lạp và kí hiệu ohm đều đọc được', () => {
    expect(parseLabel('C=10μF')).toMatchObject({base: 'C', value: 10});
    expect(parseLabel('R=10\u2126')).toMatchObject({base: 'R', value: 10});
  });
});

describe('số liệu ghi cạnh hình', () => {
  it('số âm: hai kiểu dấu trừ, chỉ năng lượng mang dấu vào ô', () => {
    for (const t of ['ΔH = -50 kJ', 'ΔH = −50 kJ']) expect(fillSlots([slot('Ea', 'Ea', 'energy', 0), slot('dH', 'ΔH', 'energy', 500)], [{c: {x: 0, y: 0}, text: t}], 900)).toEqual({dH: -50});
    expect(fillSlots([slot('m', 'm', 'mass', 0)], [{c: {x: 0, y: 0}, text: 'm = -2 kg'}], 90)).toEqual({m: 2});
  });
  it('đổi đơn vị; phân số, lũy thừa của 10; đơn vị lạ thì bỏ', () => {
    expect(q('v = 36 km/h')).toEqual([['v', 10, 'speed']]);
    expect(q('v = 50 cm/s')).toEqual([['v', 0.5, 'speed']]);
    expect(q('F = 1,5 kN')).toEqual([['F', 1500, 'force']]);
    expect(q('m = 2 tấn')).toEqual([['m', 2000, 'mass']]);
    expect(q('D = 7,8 g/cm³')).toEqual([['D', 7800, 'density']]);
    expect(q('g = 9,8 m/s²')).toEqual([['g', 9.8, 'none']]);
    expect(q('q1 = 4 nC')).toEqual([['q1', 0.004, 'none']]);
    expect(q('q1 = 5.10^-6 C')).toEqual([['q1', 5, 'none']]);
    expect(q('q2 = 5·10⁻⁶ C')).toEqual([['q2', 5, 'none']]);
    expect(q('I = 500 mA')).toEqual([['I', 0.5, 'none']]);
    expect(q('n2 = 4/3')).toEqual([['n2', 1.33333, 'none']]);
    expect(q('n = \\frac{3}{2}')).toEqual([['n', 1.5, 'none']]);
    expect(q('R = 2 kΩ')).toEqual([['R', 2000, 'none']]);
    expect(q('F = 3 MN')).toEqual([]);
    expect(q('p = 2 Pa')).toEqual([]);
    expect(q('40 cm, α = 30°, 2 kg')).toEqual([[undefined, 0.4, 'length'], ['α', 30, 'angle'], [undefined, 2, 'mass']]);
  });
  it('điện tích: nhãn trái dấu vẽ thì theo nhãn và lời kể nói ra', () => {
    const plain = recognizeDrawn(MORE.charges(3), {subject: 'PHYSICS'})[0];
    const at = plain.slots.find((s) => s.key === 'q1')!.at;
    const drawn = plain.fig.num.q1;
    const d = recognizeDrawn(MORE.charges(3), {subject: 'PHYSICS', typed: [{c: at, text: `q1 = ${drawn > 0 ? '-' : '+'}4 µC`}]})[0];
    expect(d.fig.num.q1).toBe(drawn > 0 ? -4 : 4);
    const scene = drawnScene(d.fig);
    expect(scene.tell!(initialP(scene), 0, initialS(scene))).toContain('lấy theo nhãn');
  });
});

describe('cảnh', () => {
  it('kéo chếch quá mạnh thì vật bị nhấc khỏi sàn', () => {
    expect(pushed({F: 30, m: 0.5, ang: 80, mu: 0.3})).toMatchObject({lift: true, moves: false, N: 0});
    const s = pushScene({kind: 'push', num: {F: 30, m: 0.5, ang: 80, mu: 0.3}, dir: 1} as never);
    expect(s.tell!(initialP(s), 0, {})).toContain('nhấc khỏi sàn');
  });
  it('đồ thị theo km, giờ: gia tốc km/h², vận tốc km/h', () => {
    const s = motionScene({kind: 'motion', num: {X: 2, Y: 100}, pts: [[0, 0], [1, 1]], poly: true, q: 'a', unit: 'km'} as never);
    const text = s.readouts!.filter((r) => r.when?.[1].includes('a')).map((r) => r.value(initialP(s), 1, initialS(s))).join(' ');
    expect(text).toContain('km/h²');
    expect(text).not.toContain('m/s');
  });
});

const at = (x: number, y: number) => ({x, y});
const loop = (parts: [string, Part['kind'], number?][]): Circuit => ({
  parts: parts.map(([id, kind, value], i) => ({id, kind, name: id, value, ...(kind === 'battery' || kind === 'inductor' ? {r: 0} : {}), a: at(i * 100, 0), b: at(i * 100 + 50, 0)})),
  wires: [...parts.slice(1).map((_, i) => [at(i * 100 + 50, 0), at(i * 100 + 100, 0)]), [at((parts.length - 1) * 100 + 50, 0), at((parts.length - 1) * 100 + 50, 90), at(0, 90), at(0, 0)]],
});
const start = (c: Circuit) => Object.fromEntries(slidersOf(c).map((s) => [s.key, s.value]));

describe('mạch lí tưởng r = 0', () => {
  it('cộng hưởng LC không bị gọi là nối tắt bằng dây', () => {
    const c = loop([['U', 'ac', 10], ['L', 'inductor', 0.1], ['C', 'capacitor', 100]]);
    const m = circuitModel(c)({...start(c), U_f: 1 / (2 * Math.PI * Math.sqrt(0.1 * 100e-6))});
    expect([m.short, m.status]).toEqual([false, 'Cộng hưởng: tổng trở gần bằng 0, dòng rất lớn']);
  });
  it('cuộn cảm một mình: không hiện hằng số thời gian, năng lượng', () => {
    const c = loop([['E', 'battery', 6], ['L', 'inductor', 0.5]]);
    const model = circuitModel(c);
    const text = readoutsOf(c, model).map((r) => r.value(start(c))).join(' | ');
    expect(text).toContain('không tính được năng lượng');
    expect(text).not.toMatch(/\d\s*(J|s\b)/);
  });
});

describe('vật cầm lò xo', () => {
  it('kéo biên độ lớn dần thì quả nặng luôn đi theo một chiều', () => {
    for (const flat of [false, true]) {
      const s = springScene({kind: 'spring', num: {k: 40, m: 0.4, A: 4}, dir: 1, flat} as never);
      const p = initialP(s);
      const pts = [1, 4, 7, 8, 9, 10].map((A) => gripPoint(s, {...p, A}, initialS(s), 0)!);
      const axis = flat ? 0 : 1;
      expect(pts.slice(1).every((q, i) => q[axis] > pts[i][axis])).toBe(true);
    }
  });
});
