import {describe, expect, it} from 'vitest';
import {advance, arrangement, cycle, phasor, read, rest, seenFrom, solve, type Circuit, type Part, type PartKind, type Pt, type States} from '../utils/circuit/netlist';

/** mạch viết theo tên nút: 'R r A B' … mỗi nút là một điểm, không cần dây */
const net = (...rows: [string, PartKind, ...string[]][]): Circuit => {
  const at = (n: string): Pt => ({x: 50 * n.charCodeAt(0), y: 50 * n.length});
  return {wires: [], parts: rows.map(([id, kind, a, b, c, d]): Part => ({id, kind, name: id, a: at(a), b: at(b), ...(c ? {c: at(c)} : {}), ...(d ? {d: at(d)} : {})}))};
};

describe('mạch bất kì theo thời gian', () => {
  it('tụ nạp qua điện trở: u = E(1 − e^(−t/RC)), rồi phóng khi khóa chuyển sang chốt kia', () => {
    const c = net(['E', 'battery', 'A', 'G'], ['K', 'spdt', 'P', 'A', 'G'], ['R', 'resistor', 'P', 'Q'], ['C', 'capacitor', 'Q', 'G']);
    const st = (closed: boolean): States => ({E: {e: 10, r: 0}, K: {closed}, R: {r: 100}, C: {c: 1e-3}});
    let m = advance(c, st(false), rest(c), 0.1, 1e-3);
    expect(read(c, m).u.C).toBeCloseTo(10 * (1 - Math.exp(-1)), 1);
    m = advance(c, st(false), m, 1, 1e-3);
    expect(read(c, m).u.C).toBeCloseTo(10, 2);
    m = advance(c, st(true), m, 0.1, 1e-3);
    expect(read(c, m).u.C).toBeCloseTo(10 * Math.exp(-1), 1);
    expect(read(c, m).i.R).toBeLessThan(0); // phóng: dòng đổi chiều
    expect(seenFrom(c, st(false), 'C')).toBeCloseTo(100, 1);
  });

  it('mạch dao động LC: chu kì 2π√(LC), biên độ gần như giữ nguyên sau 5 chu kì', () => {
    const c = net(['E', 'battery', 'A', 'G'], ['K', 'spdt', 'P', 'A', 'Q'], ['C', 'capacitor', 'P', 'G'], ['L', 'inductor', 'Q', 'G']);
    const st = (closed: boolean): States => ({E: {e: 6, r: 1}, K: {closed}, C: {c: 1e-4}, L: {l: 0.1, r: 0}});
    const T = 2 * Math.PI * Math.sqrt(1e-5);
    let m = advance(c, st(false), rest(c), 0.01, 1e-5);
    m = advance(c, st(true), m, 5 * T, T / 400);
    expect(read(c, m).u.C).toBeGreaterThan(5.6);
    m = advance(c, st(true), m, T / 2, T / 400);
    expect(read(c, m).u.C).toBeLessThan(-5.5);
  });

  it('ngắt khóa: cuộn cảm giữ dòng, đèn mắc song song lóe lên theo chiều ngược lại', () => {
    const c = net(['E', 'battery', 'A', 'G'], ['K', 'switch', 'A', 'P'], ['L', 'inductor', 'P', 'G'], ['D', 'lamp', 'P', 'G']);
    const st = (closed: boolean): States => ({E: {e: 6, r: 1}, K: {closed}, L: {l: 1, r: 2}, D: {r: 12}});
    let m = advance(c, st(true), rest(c), 5, 5e-3);
    const on = read(c, m);
    expect(on.i.L).toBeCloseTo(solve(c, st(true)).i.L, 2);
    m = advance(c, st(false), m, 1e-3, 1e-4);
    expect(read(c, m).i.D).toBeCloseTo(-on.i.L, 1);
    expect(Math.abs(read(c, m).i.D)).toBeGreaterThan(3 * on.i.D);
  });

  it('nguồn không đổi chập vào tụ, cuộn cảm hở mạch: không nổ số', () => {
    const c = net(['E', 'battery', 'A', 'G'], ['C', 'capacitor', 'A', 'G'], ['L', 'inductor', 'A', 'Z']);
    const m = advance(c, {E: {e: 12, r: 0}, C: {c: 1e-4}, L: {l: 1}}, rest(c), 1, 1e-3);
    expect(read(c, m).u.C).toBeCloseTo(12, 2);
    expect(read(c, m).i.C).toBeCloseTo(0, 2);
  });
});

describe('xoay chiều', () => {
  const w = 100 * Math.PI;
  it('RLC nối tiếp: tổng trở, độ lệch pha, công suất; cộng hưởng thì Z = R', () => {
    const c = net(['U', 'ac', 'A', 'G'], ['R', 'resistor', 'A', 'B'], ['L', 'inductor', 'B', 'C'], ['C', 'capacitor', 'C', 'G']);
    const st = (cap: number): States => ({U: {e: 220, r: 0, f: 50}, R: {r: 100}, L: {l: 2 / Math.PI, r: 0}, C: {c: cap}});
    const s = phasor(c, st(1e-4 / Math.PI), 50); // Z_L = 200, Z_C = 100
    expect(s.i.R).toBeCloseTo(220 / Math.hypot(100, 100), 3);
    expect(s.u.L).toBeCloseTo(200 * s.i.R, 2);
    expect((s.pi.R * 180) / Math.PI).toBeCloseTo(-45, 1); // có tính cảm kháng: i trễ pha
    expect(s.p.R).toBeCloseTo(242, 0);
    expect(s.p.L).toBeCloseTo(0, 6);
    expect(phasor(c, st(1 / (w * w * (2 / Math.PI))), 50).i.R).toBeCloseTo(2.2, 3);
    expect(arrangement(c, st(1))).toBe('R nt L nt C');
    // tính theo từng bước thời gian cũng ra như vậy
    expect(cycle(c, st(1e-4 / Math.PI), 50).i.R).toBeCloseTo(s.i.R, 1);
  });

  it('chỉnh lưu nửa chu kì, cầu bốn điốt, và lọc bằng tụ', () => {
    const half = net(['U', 'ac', 'A', 'G'], ['D', 'diode', 'A', 'B'], ['R', 'resistor', 'B', 'G']);
    const base: States = {U: {e: 12, r: 0, f: 50}, R: {r: 100}, C: {c: 1e-3}};
    const h = cycle(half, base, 50);
    expect(h.lo.R).toBeCloseTo(0, 2);
    expect(h.mu.R).toBeGreaterThan(4.7);
    expect(h.mu.R).toBeLessThan(5.4);
    const bridge: [string, PartKind, ...string[]][] = [['U', 'ac', 'A', 'B'], ['D1', 'diode', 'A', 'P'], ['D2', 'diode', 'B', 'P'], ['D3', 'diode', 'N', 'A'], ['D4', 'diode', 'N', 'B'], ['R', 'resistor', 'P', 'N']];
    const f = cycle(net(...bridge), base, 50);
    expect(f.lo.R).toBeGreaterThan(-0.01);
    expect(f.mu.R).toBeGreaterThan(9);
    const smooth = cycle(net(...bridge, ['C', 'capacitor', 'P', 'N']), base, 50);
    expect(smooth.hi.R - smooth.lo.R).toBeLessThan(2);
    expect(smooth.mu.R).toBeGreaterThan(14);
  });

  it('máy biến áp: U₂/U₁ = N₂/N₁, công suất vào bằng công suất ra; nối nguồn không đổi thì thứ cấp không có điện', () => {
    const c = net(['U', 'ac', 'A', 'G'], ['T', 'transformer', 'A', 'G', 'X', 'Y'], ['R', 'resistor', 'X', 'Y']);
    const st: States = {U: {e: 220, r: 0, f: 50}, T: {n: 0.1}, R: {r: 11}};
    const s = phasor(c, st, 50);
    expect(s.u.R).toBeCloseTo(22, 0);
    expect(s.p.R).toBeCloseTo(44, 0);
    expect(-s.p.U).toBeCloseTo(s.p.R, 0);
    expect(cycle(c, st, 50).u.R).toBeCloseTo(22, 0);
    const dc = net(['U', 'battery', 'A', 'G'], ['T', 'transformer', 'A', 'G', 'X', 'Y'], ['R', 'resistor', 'X', 'Y']);
    expect(solve(dc, {U: {e: 12, r: 1}, T: {n: 0.5}, R: {r: 10}}).i.R).toBe(0);
  });
});

describe('linh kiện nhiều đầu và một chiều dẫn', () => {
  it('biến trở con chạy chia hiệu điện thế; mắc tắt một đầu thì chỉ còn một phần', () => {
    const c = net(['E', 'battery', 'A', 'G'], ['Rb', 'pot', 'A', 'G', 'M'], ['V', 'voltmeter', 'M', 'G']);
    const st: States = {E: {e: 12, r: 0}, Rb: {r: 60, x: 0.25}};
    expect(solve(c, st).u.V).toBeCloseTo(9, 2);
    const one = net(['E', 'battery', 'A', 'G'], ['Rb', 'pot', 'A', 'G', 'G'], ['R', 'resistor', 'A', 'G']);
    expect(solve(one, {...st, R: {r: 30}}).i.Rb).toBeCloseTo(12 / 15, 3);
  });
  it('điốt chỉ dẫn một chiều; mọi cách mắc điốt đều có nghiệm ổn định', () => {
    const st: States = {E: {e: 5.7, r: 0}, R: {r: 100}};
    expect(solve(net(['E', 'battery', 'A', 'G'], ['D', 'diode', 'A', 'B'], ['R', 'resistor', 'B', 'G']), st).i.R).toBeCloseTo(0.05, 3);
    expect(solve(net(['E', 'battery', 'A', 'G'], ['D', 'diode', 'B', 'A'], ['R', 'resistor', 'B', 'G']), st).i.R).toBe(0);
    // 200 mạch điốt – điện trở ngẫu nhiên: điốt dẫn không có dòng ngược, điốt chặn không có áp thuận vượt ngưỡng
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let k = 0; k < 200; k++) {
      const c = net(['E', 'battery', 'A', 'B'], ...Array.from({length: 4 + rnd(6)}, (_, j): [string, PartKind, ...string[]] => [`x${j}`, rnd(2) ? 'diode' : 'resistor', 'ABCDF'[rnd(5)], 'ABCDF'[rnd(5)]]));
      const s = solve(c, {E: {e: 9, r: 1}, ...Object.fromEntries(c.parts.slice(1).map((q) => [q.id, {r: 5 + rnd(50)}]))});
      for (const q of c.parts) if (q.kind === 'diode') {
        expect(s.i[q.id]).toBeGreaterThan(-1e-4);
        expect(s.u[q.id]).toBeLessThan(0.7 + 0.06 * Math.max(1, s.i[q.id]) );
      }
    }
  });
});
