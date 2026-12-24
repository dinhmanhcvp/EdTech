import {describe, expect, it} from 'vitest';
import {G, freedom, periodOf, rigSim, type Mover, type Rig} from '../utils/drawn/rig';

const hang = (o: Partial<Mover> = {}): Mover => ({t: 'body', on: -1, dir: 1, lo: 100, hi: 100, ...o});
const flat = (o: Partial<Mover> = {}): Mover => hang({on: 0, ...o});
const rig = (o: Partial<Rig>): Rig => ({movers: [], surfaces: [], ropes: [], springs: [], pushes: [], pairs: [], unit: 1, ...o});
const near = (a: number, b: number, d = 3) => expect(a).toBeCloseTo(b, d);

describe('hệ cơ học ghép bất kì: so với kết quả giải tay', () => {
  it('hai vật vắt qua ròng rọc: a = (m₂ − m₁)g / (m₁ + m₂), T = 2m₁m₂g / (m₁ + m₂)', () => {
    const q = rigSim(rig({movers: [hang(), hang()], ropes: [{c: [[0, 1], [1, 1]]}]}), {m1: 2, m2: 3}).at(0.5);
    near(q.a[1], 2);
    near(q.a[0], -2);
    near(q.T[0], 24);
    near(q.v[1], 1);
  });
  it('mặt phẳng nghiêng, ròng rọc ở đỉnh, vật treo; ma sát nghỉ giữ được thì đứng yên', () => {
    const r = rig({movers: [flat(), hang()], surfaces: [{flat: false}], ropes: [{c: [[0, 1], [1, 1]]}]});
    const q = rigSim(r, {m1: 2, m2: 3, al0: 30, mu: 0.2}).at(0.3);
    near(q.a[1], (3 * G - 2 * G * 0.5 - 0.2 * 2 * G * Math.cos(Math.PI / 6)) / 5);
    const s = rigSim(r, {m1: 2, m2: 1.1, al0: 30, mu: 0.2}).at(1);
    near(s.v[0], 0, 6);
    near(s.T[0], 11);
    near(s.fr[0], 1);
  });
  it('ròng rọc động: vật nặng gấp đôi vẫn cân bằng; pa lăng ba nhánh dây: tay kéo một phần ba', () => {
    const q = rigSim(rig({movers: [hang(), hang()], ropes: [{c: [[0, 2], [1, 1]]}]}), {m1: 4, m2: 2}).at(1);
    near(q.v[0], 0, 6);
    near(q.T[0], 20);
    const h = rigSim(rig({movers: [hang()], ropes: [{c: [[0, 3]], hand: true}]}), {m1: 6}, undefined, 0.9);
    near(h.at(0).T[0], 20, 2);
    near(h.at(0).s[0], -0.3, 4);
  });
  it('ròng rọc treo dưới ròng rọc: ba vật', () => {
    // m₁ một bên, bên kia là ròng rọc nhỏ mang m₂, m₃: T = 8 m₁m₂m₃ g / (m₁m₂ + m₁m₃ + 4m₂m₃)
    const r = rig({movers: [hang(), hang(), hang(), hang({t: 'wheel'})], ropes: [{c: [[0, 1], [3, 1]]}, {c: [[1, 1], [2, 1], [3, -2]]}]});
    const q = rigSim(r, {m1: 4, m2: 1, m3: 2}).at(0.05);
    const T = (8 * 4 * 1 * 2 * G) / (4 * 1 + 4 * 2 + 4 * 1 * 2);
    expect(Math.abs(q.T[0] - T) / T).toBeLessThan(0.01);
    near(q.a[0], G - T / 4, 0);
  });
  it('vật chồng lên vật: kéo nhẹ thì đi cùng nhau, kéo mạnh thì trượt', () => {
    const r = rig({movers: [flat(), flat({over: 0})], surfaces: [{flat: true}], pushes: [{i: 0, along: 1, lift: 0}]});
    const slow = rigSim(r, {m1: 3, m2: 1, F1: 8, mu: 0, mu2: 0.3}).at(0.5);
    near(slow.a[0], 2);
    near(slow.a[1], 2);
    const fast = rigSim(r, {m1: 3, m2: 1, F1: 30, mu: 0, mu2: 0.3}).at(0.2);
    near(fast.a[1], 3);
    near(fast.a[0], 9);
  });
  it('hai vật sát nhau bị đẩy: lực ép giữa hai vật bằng m₂a', () => {
    const q = rigSim(rig({movers: [flat(), flat()], surfaces: [{flat: true}], pushes: [{i: 0, along: 1, lift: 0}], pairs: [[0, 1, 0]]}), {m1: 3, m2: 2, F1: 10, mu: 0}).at(0.4);
    near(q.touch[0], 4);
    near(q.a[1], 2);
  });
  it('lò xo song song, nối tiếp, có vật thứ hai qua ròng rọc: đúng chu kì; dao động giữ nguyên biên độ', () => {
    const par = rig({movers: [hang()], springs: [{c: [[0, 1]]}, {c: [[0, 1]]}]});
    near(periodOf(par, {m1: 0.4, k1: 40, k2: 60})!, 2 * Math.PI * Math.sqrt(0.4 / 100), 4);
    const ser = rig({movers: [hang(), hang({t: 'knot'})], springs: [{c: [[1, 1]]}, {c: [[1, -1], [0, 1]]}]});
    near(periodOf(ser, {m1: 0.4, k1: 40, k2: 60})!, 2 * Math.PI * Math.sqrt(0.4 / 24), 3);
    const two = rig({movers: [flat(), hang()], surfaces: [{flat: true}], springs: [{c: [[0, 1]]}], ropes: [{c: [[0, -1], [1, 1]]}]});
    near(periodOf(two, {m1: 0.4, m2: 0.2, k1: 60, mu: 0})!, 2 * Math.PI * Math.sqrt(0.6 / 60), 4);
    const sim = rigSim(par, {m1: 0.4, k1: 40, k2: 60}, {i: 0, by: 0.04});
    const far = Math.max(...Array.from({length: 200}, (_, i) => Math.abs(sim.at(8 + i * 0.005).s[0] - sim.rest[0])));
    near(far, 0.04, 3);
    near(sim.rest[0], 0.04, 4);
  });
  it('treo chuỗi hai vật vào trần: dây trên chịu cả hai; chạm đất thì dây chùng, vật kia còn đi tiếp', () => {
    const q = rigSim(rig({movers: [hang(), hang()], ropes: [{c: [[0, 1]]}, {c: [[0, -1], [1, 1]]}]}), {m1: 1, m2: 2}).at(0.5);
    near(q.T[0], 30, 2);
    near(q.T[1], 20, 2);
    expect(freedom(rig({movers: [hang(), hang()], ropes: [{c: [[0, 1]]}, {c: [[0, -1], [1, 1]]}]})).n).toBe(0);
    const sim = rigSim(rig({movers: [hang({lo: 5}), hang({hi: 1})], ropes: [{c: [[0, 1], [1, 1]]}]}), {m1: 1, m2: 3});
    // chạm đất lúc v = √(2·5·1), sau đó m₁ bay lên tiếp v²/2g = 0,5 m
    const top = Math.max(...Array.from({length: 200}, (_, i) => -sim.at(i * 0.01).s[0]));
    near(top, 1.5, 1);
  });
});
