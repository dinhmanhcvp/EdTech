import {describe, expect, it} from 'vitest';
import {arrangement, solve, type Circuit, type Part, type Pt} from '../utils/circuit/netlist';

const P = (x: number, y: number): Pt => ({x, y});
const part = (id: string, kind: Part['kind'], a: Pt, b: Pt): Part => ({id, kind, name: id, a, b});
const src = part('E', 'battery', P(0, 0), P(0, 100));

describe('giải mạch một chiều', () => {
  it('nối tiếp: E = 12 V, r = 1, R₁ = 10, R₂ = 13 → I = 0,5 A', () => {
    const c: Circuit = {parts: [src, part('R1', 'resistor', P(10, 0), P(20, 0)), part('R2', 'resistor', P(30, 0), P(40, 0))], wires: [[P(0, 0), P(10, 0)], [P(20, 0), P(30, 0)], [P(40, 0), P(40, 100), P(0, 100)]]};
    const st = {E: {e: 12, r: 1}, R1: {r: 10}, R2: {r: 13}};
    const s = solve(c, st);
    expect(s.i.R1).toBeCloseTo(0.5, 3);
    expect(s.i.E).toBeCloseTo(-0.5, 3); // trong nguồn dòng đi từ cực âm sang cực dương
    expect(s.u.E).toBeCloseTo(11.5, 3);
    expect(s.wire[2]).toHaveLength(2);
    expect(s.wire[2][1]).toBeCloseTo(0.5, 3);
    expect(arrangement(c, st)).toBe('R1 nt R2');
  });

  const mixed = (): Circuit => ({
    parts: [src, part('R1', 'resistor', P(10, 0), P(20, 0)), part('R2', 'resistor', P(30, -20), P(40, -20)), part('R3', 'resistor', P(30, 20), P(40, 20)), part('V', 'voltmeter', P(30, -40), P(40, -40)), part('K', 'switch', P(60, 0), P(70, 0)), part('A', 'ammeter', P(80, 0), P(90, 0))],
    wires: [[P(0, 0), P(10, 0)], [P(20, 0), P(30, 0)], [P(30, 0), P(30, -20), P(30, -40)], [P(30, 0), P(30, 20)], [P(40, 0), P(40, -20), P(40, -40)], [P(40, 0), P(40, 20)], [P(40, 0), P(60, 0)], [P(70, 0), P(80, 0)], [P(90, 0), P(90, 100), P(0, 100)]],
  });
  it('hỗn hợp có khóa, ampe kế, vôn kế: R₁ nt (R₂ ∥ R₃)', () => {
    const st = {E: {e: 9, r: 1}, R1: {r: 2}, R2: {r: 10}, R3: {r: 15}, K: {closed: true}};
    const s = solve(mixed(), st);
    expect(s.i.A).toBeCloseTo(1, 3);
    expect(s.u.V).toBeCloseTo(6, 2);
    expect(s.i.R2).toBeCloseTo(0.6, 3);
    expect(s.i.R3).toBeCloseTo(0.4, 3);
    expect(arrangement(mixed(), st)).toBe('R1 nt (R2 ∥ R3)');
  });
  it('khóa mở: không có dòng, hai cực nguồn đo được E', () => {
    const st = {E: {e: 9, r: 1}, R1: {r: 2}, R2: {r: 10}, R3: {r: 15}, K: {closed: false}};
    const s = solve(mixed(), st);
    expect(s.i.A).toBe(0);
    expect(s.i.R1).toBe(0);
    expect(s.u.E).toBeCloseTo(9, 3);
    expect(arrangement(mixed(), st)).toBeNull();
  });

  it('mạch cầu: cân bằng thì ampe kế chỉ 0, lệch thì có dòng; không gộp được bằng nt và ∥', () => {
    const c: Circuit = {
      parts: [part('E', 'battery', P(0, 0), P(100, 0)), part('R1', 'resistor', P(0, 0), P(50, 50)), part('R2', 'resistor', P(50, 50), P(100, 0)), part('R3', 'resistor', P(0, 0), P(50, -50)), part('R4', 'resistor', P(50, -50), P(100, 0)), part('R5', 'resistor', P(50, 50), P(50, -50))],
      wires: [],
    };
    const st = (r4: number) => ({E: {e: 6, r: 0}, R1: {r: 10}, R2: {r: 20}, R3: {r: 5}, R4: {r: r4}, R5: {r: 8}});
    expect(solve(c, st(10)).i.R5).toBeCloseTo(0, 5);
    expect(Math.abs(solve(c, st(30)).i.R5)).toBeGreaterThan(0.01);
    expect(arrangement(c, st(30))).toBeNull();
  });

  it('định luật nút: tổng dòng vào mọi nút bằng 0; mảnh rời không làm hỏng phép giải', () => {
    const c = mixed();
    c.parts.push(part('R9', 'resistor', P(500, 500), P(600, 500)));
    const s = solve(c, {E: {e: 9, r: 1}, R1: {r: 2}, R2: {r: 10}, R3: {r: 15}, K: {closed: true}, R9: {r: 5}});
    expect(s.i.R9).toBe(0);
    expect(s.i.R1).toBeCloseTo(s.i.R2 + s.i.R3, 3);
  });
});
