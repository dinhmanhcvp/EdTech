import {readFileSync} from 'fs';
import {join} from 'path';
import {describe, expect, it} from 'vitest';
import {BENCH_PULL, benchManual, pullParam} from '../utils/lab/hands/benchMoves';
import {BALANCE, PARAM_PICK, countOf, countSpot, countValue} from '../utils/lab/hands/benchPick';
import {PHYS_BY_ID} from '../utils/lab/phys/experiments';

const props = (() => {
  const b = readFileSync(join(__dirname, '../../public/models/bench-props.glb'));
  return new Set((JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {nodes: {name: string}[]}).nodes.map((n) => n.name));
})();

describe('thông số bằng thao tác thật: cân điện tử, gia trọng trên xe, quãng kéo', () => {
  it('cân điện tử của bài tách DNA có trong bench-props.glb; mẫu đặt lên khay cân, số trên cân = tổng các mẩu', () => {
    expect(props.has('Prop_balance')).toBe(true);
    const pp = PARAM_PICK.DNA_EXTRACT.mass;
    expect(pp.scale).toBe(true);
    expect(pp.at[1]).toBe(BALANCE.pan[1]);
    // bốn mẩu 5 g → 20 g; mẩu nằm trong khay (khay vuông 0,34 quanh tâm đĩa)
    expect(countValue(pp, 4, 5, 50)).toBe(20);
    for (let i = 0; i < (pp.n ?? 0); i++) {
      const [x, , z] = countSpot(pp, i);
      expect(Math.abs(x - pp.at[0])).toBeLessThanOrEqual(0.145);
      expect(Math.abs(z - pp.at[2])).toBeLessThanOrEqual(0.145);
    }
  });

  it('NEWTON2: khối lượng xe = 0,3 kg + số quả gia trọng 100 g chồng trên xe, đi theo xe', () => {
    expect(props.has('Prop_weight')).toBe(true);
    const pp = PARAM_PICK.NEWTON2.m;
    const s = PHYS_BY_ID.NEWTON2.sliders.find((p) => p.key === 'm')!;
    expect(pp.ride).toBe(2);
    expect(countValue(pp, 0, s.min, s.max)).toBe(s.min);
    expect(countValue(pp, 3, s.min, s.max)).toBe(0.6);
    expect(countOf(pp, 0.6)).toBe(3);
    expect(countValue(pp, pp.n!, s.min, s.max)).toBe(s.max);
    const a = countSpot(pp, 0);
    const b = countSpot(pp, 2);
    expect(b[1] - a[1]).toBeCloseTo(2 * pp.stack!, 9);
    expect([a[0], a[2]]).toEqual([b[0], b[2]]);
  });

  it('v₀ ném ngang và tốc độ đưa nam châm do quãng kéo quyết định (không còn núm)', () => {
    for (const id of ['PROJECTILE_HORIZONTAL', 'EM_INDUCTION']) {
      const pl = BENCH_PULL[id];
      expect(pl.param).toBeTruthy();
      expect(pullParam(pl, 0.2)).toBe(0);
      expect(pullParam(pl, pl.max)).toBe(1);
      expect(pullParam(pl, (0.2 + pl.max) / 2)).toBeCloseTo(0.5, 9);
      const t = benchManual(`PHYS_LAB_${id}`)!.tools!.join(' ');
      expect(t).not.toContain('Núm vặn');
    }
  });
});
