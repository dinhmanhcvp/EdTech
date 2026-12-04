import {readFileSync} from 'fs';
import {join} from 'path';
import {describe, expect, it} from 'vitest';
import {FX_PARTS} from '../engines/families/benchMotion';
import {BENCH_SETUP, benchManual} from '../utils/lab/hands/benchMoves';
import {BENCH_POLAR, angleParam, armFromPointer, between, equilibrant, fitAngles, initAngles, polarOf} from '../utils/lab/hands/forceBoard';
import {PHYS_BY_ID} from '../utils/lab/phys/experiments';

const B = BENCH_POLAR.FORCE_COMPOSITION;
const deg = (d: number) => (d * Math.PI) / 180;

describe('FORCE_COMPOSITION: chỉnh lực và góc bằng cách KÉO lực kế trên bảng từ', () => {
  it('kéo chốt lực kế: phương = hướng tay, độ lớn = độ dãn / k (làm tròn theo bước, kẹp trong thang)', () => {
    const [cx, cy] = B.centre;
    const r = B.pin + B.k * 3;
    const h = armFromPointer(B, cx + r * Math.cos(deg(120)), cy + r * Math.sin(deg(120)), 1, 5, 0.5);
    expect(h.F).toBeCloseTo(3, 6);
    expect((h.theta * 180) / Math.PI).toBeCloseTo(120, 6);
    expect(armFromPointer(B, cx + 5, cy, 1, 5, 0.5).F).toBe(5);
    expect(armFromPointer(B, cx + 0.1, cy, 1, 5, 0.5).F).toBe(1);
  });

  it('góc giữa hai lực kế ghi vào thông số theo bước 15°, trong 0–150°; lực kế kia không quay khi lực kế đang kéo bị làm tròn', () => {
    expect(angleParam(deg(100), deg(10), 0, 150, 15)).toBe(90);
    expect(angleParam(deg(170), deg(-10), 0, 150, 15)).toBe(150); // 180° kẹp về 150°
    expect(between(deg(350), deg(10))).toBeCloseTo(20, 6);
    const t = fitAngles([deg(97), deg(10)], 90, 1);
    expect((t[1] * 180) / Math.PI).toBeCloseTo(10, 6);
    expect(between(t[0], t[1])).toBeCloseTo(90, 6);
    // thông số đổi từ bảng điều khiển: lực kế xanh quay về đúng góc, cùng phía
    const u = initAngles(90);
    const v = fitAngles(u, 60);
    expect(v[0]).toBe(u[0]);
    expect(between(v[0], v[1])).toBeCloseTo(60, 6);
    expect(Math.sign(Math.sin(v[1] - v[0]))).toBe(Math.sign(Math.sin(u[1] - u[0])));
  });

  it('lực kế thứ ba cân bằng: phương ngược hợp lực, chỉ đúng độ lớn hợp lực theo quy tắc hình bình hành (như cột F tính)', () => {
    const e = PHYS_BY_ID.FORCE_COMPOSITION;
    for (const [F1, F2, a] of [[3, 4, 90], [2, 5, 45], [5, 5, 150], [1, 3, 0]]) {
      const [t1, t2] = fitAngles(initAngles(a), a);
      const q = equilibrant(F1, t1, F2, t2);
      const row = e.measure({F1, F2, a}, {}, () => 0.5, 0);
      expect(q.F).toBeCloseTo(row.Fc, 1);
      // tổng ba lực bằng 0 (vòng nhẫn đứng yên)
      expect(F1 * Math.cos(t1) + F2 * Math.cos(t2) + q.F * Math.cos(q.theta)).toBeCloseTo(0, 9);
      expect(F1 * Math.sin(t1) + F2 * Math.sin(t2) + q.F * Math.sin(q.theta)).toBeCloseTo(0, 9);
    }
  });

  it('ba lực kế là ba phần động riêng trong GLB, vẫn trên bảng (kể cả hợp lực 10 N); không còn núm F₁, F₂, góc', () => {
    const b = readFileSync(join(__dirname, '../../public/models/bench-phys.glb'));
    const names = new Set((JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {nodes: {name: string}[]}).nodes.map((n) => n.name));
    for (const n of [1, 2, B.arms[0].n, B.arms[1].n, B.third]) expect(names.has(`Mov_FORCE_COMPOSITION_${n}`)).toBe(true);
    expect(FX_PARTS.FORCE_COMPOSITION).toEqual(expect.arrayContaining([B.arms[0].n, B.arms[1].n, B.third]));
    // bảng từ cao từ y = 0,1 tới 2,1: lực kế dài nhất (10 N) chĩa thẳng xuống vẫn trên bảng
    expect(B.centre[1] - (B.pin + B.k * 10)).toBeGreaterThan(0.1);
    expect(BENCH_SETUP.FORCE_COMPOSITION[0].at[1]).toBeCloseTo(B.centre[1], 6);
    for (const k of ['F1', 'F2', 'a']) expect(polarOf('FORCE_COMPOSITION', k)).toBeTruthy();
    const tools = benchManual('PHYS_LAB_FORCE_COMPOSITION')!.tools!.join(' ');
    expect(tools).not.toContain('Núm vặn');
    expect(tools).toContain('lực kế đỏ');
  });
});
