/** Cầm linh kiện vẽ phấn: đúng chiều tay, đúng tỉ lệ hình, mới đặt tay thì không đổi gì. */
import {describe, expect, it} from 'vitest';
import {circuitGrips} from '../utils/circuit/inkGrips';
import type {Circuit} from '../utils/circuit/netlist';

const at = (x: number, y: number) => ({x, y});
const cir: Circuit = {
  wires: [],
  parts: [
    {id: 'E', kind: 'battery', name: 'E', a: at(0, 100), b: at(0, 160)},
    {id: 'K', kind: 'switch', name: 'K', a: at(100, 0), b: at(160, 0)},
    {id: 'R', kind: 'resistor', name: 'R', a: at(300, 0), b: at(200, 0), value: 20},
    {id: 'P', kind: 'pot', name: 'P', a: at(100, 300), b: at(300, 300), c: at(200, 260)},
    {id: 'S', kind: 'spdt', name: 'S', a: at(500, 100), b: at(560, 70), c: at(560, 130)},
  ],
};
const grips = circuitGrips(cir);
const g = (name: string) => grips.find((x) => x.name.endsWith(name))!;
const was = {sel: 'E', E_e: 12, R_r: 20, P_x: 50, K_k: 1, S_k: 0};
const drag = (name: string, x: number, y: number, dx: number, dy: number, w = was) => g(name).move(at(x + dx, y + dy), at(x, y), w);

describe('cầm linh kiện mạch trên bảng', () => {
  it('điện trở: chọn nó, sang phải hay lên là tăng, kể cả khi vẽ từ phải sang trái', () => {
    expect(drag('R', 250, 0, 0, 0)).toEqual({sel: 'R', R_r: 20});
    expect(drag('R', 250, 0, 40, 0).R_r).toBeGreaterThan(20);
    expect(drag('R', 250, 0, 0, -40).R_r).toBeGreaterThan(20);
    expect(drag('R', 250, 0, -40, 0).R_r).toBeLessThan(20);
  });
  it('nguồn nằm dọc: chỉ lên, xuống mới đổi', () => {
    expect(drag('E', 0, 130, 50, 0).E_e).toBe(12);
    expect(drag('E', 0, 130, 0, -50).E_e).toBeGreaterThan(12);
  });
  it('con chạy đi đúng tỉ lệ thân biến trở', () => {
    expect(drag('P', 200, 300, 50, 0).P_x).toBeCloseTo(75);
    expect(drag('P', 200, 300, 0, -50).P_x).toBeCloseTo(50);
  });
  it('khóa: gạt một cái là đổi, theo chiều nào cũng được; mới đặt tay giữ nguyên', () => {
    expect(drag('K', 130, 0, 0, 5).K_k).toBe(1);
    expect(drag('K', 130, 0, 0, -30).K_k).toBe(0);
    for (const [x, y] of [[0, 30], [0, -30], [30, 0]]) expect(drag('K', 130, 0, x, y, {...was, K_k: 0}).K_k).toBe(1);
  });
  it('khóa hai vị trí gạt theo phía tay đi tới', () => {
    expect(drag('S', 530, 100, 0, 30).S_k).toBe(1);
    expect(drag('S', 530, 100, 0, -30, {...was, S_k: 1}).S_k).toBe(0);
    expect(drag('S', 530, 100, 0, 5).S_k).toBe(0);
  });
});
