import {describe, it, expect} from 'vitest';
import {collisionRun, dampedShm, frictionForce, longitudinal, lorentzAngle, niceTicks, standingMode, standingU, strongAcidH, weakAcidH} from '../utils/presets/physKit';
import {PRESETS} from '../utils/presets';
import {collide} from '../utils/presets/lyScene1';

describe('dao động tắt dần: vận tốc và năng lượng khớp với li độ', () => {
  it('v là đạo hàm của x (kể cả khi tắt dần)', () => {
    for (const b of [0, 0.2, 0.5]) for (const t of [0.3, 1.1, 2.7, 6.4]) {
      const h = 1e-5;
      const num = (dampedShm(6, 2, 30, t + h, b).x - dampedShm(6, 2, 30, t - h, b).x) / (2 * h);
      expect(dampedShm(6, 2, 30, t, b).v).toBeCloseTo(num, 5);
      const numA = (dampedShm(6, 2, 30, t + h, b).v - dampedShm(6, 2, 30, t - h, b).v) / (2 * h);
      expect(dampedShm(6, 2, 30, t, b).a).toBeCloseTo(numA, 4);
    }
  });
  it('không tắt dần: cơ năng bảo toàn, a = −ω²x', () => {
    for (const t of [0, 0.37, 1, 2.9, 7.7]) {
      const q = dampedShm(5, 1.6, -45, t);
      expect(q.wt + q.wd).toBeCloseTo(1, 10);
      expect(q.a).toBeCloseTo(-(((2 * Math.PI) / 1.6) ** 2) * q.x, 9);
    }
  });
  it('tắt dần: cơ năng giảm đơn điệu theo đường bao e^(−2bt), không bao giờ tăng lại', () => {
    let prev = Infinity;
    for (let t = 0; t <= 8; t += 0.05) {
      const q = dampedShm(6, 2, 0, t, 0.3);
      const E = q.wt + q.wd;
      expect(E).toBeLessThanOrEqual(prev + 1e-9);
      // dao động quanh đường bao với biên độ tương đối ≈ b/ω₀
      expect(E / Math.exp(-0.6 * t)).toBeGreaterThan(0.85);
      expect(E / Math.exp(-0.6 * t)).toBeLessThan(1.15);
      prev = E;
    }
    expect(dampedShm(6, 2, 0, 8, 0.5).wd).toBeLessThan(0.01); // trước đây "động năng" tiến về 100 % khi xe đã gần đứng yên
  });
});

describe('va chạm một chiều: hai xe chạm nhau thật', () => {
  const cases: [number, number, number, number, number][] = [
    [4, 5, 2, -1, 1],
    [4, 0.5, 2, 0, 0],
    [1, 8, 10, -4, 0.5],
    [3, 8, 3, 7.5, 1],
    [2, -1, 5, -4, 1],
    [10, 0.5, 1, -0.5, 0.3],
  ];
  it('tại thời điểm tc hai mặt xe trùng nhau, trước đó xe 1 luôn ở bên trái', () => {
    for (const [m1, v1, m2, v2, e] of cases) {
      const [u1, u2] = collide(m1, v1, m2, v2, e);
      const at = (t: number) => collisionRun(v1, v2, u1, u2, t);
      const tc = at(0).tc;
      expect(tc).toBeGreaterThan(0);
      expect(tc).toBeLessThanOrEqual(2.5);
      expect(at(tc).b - at(tc).a).toBeCloseTo(0, 6);
      expect(at(0).a).toBeGreaterThanOrEqual(0);
      expect(at(0).b).toBeLessThanOrEqual(11);
      for (let t = 0; t < tc; t += tc / 20) expect(at(t).b - at(t).a).toBeGreaterThan(-1e-9);
      // khoảng cách ban đầu đúng bằng tốc độ tiến lại gần nhân thời gian tới lúc chạm
      expect(at(0).b - at(0).a).toBeCloseTo((v1 - v2) * tc, 6);
      // sau va chạm không xuyên qua nhau
      for (let t = tc; t <= 6; t += 0.25) expect(at(t).b - at(t).a).toBeGreaterThan(-1e-9);
    }
  });
  it('trước va chạm chạy đúng vận tốc ban đầu, sau va chạm đúng (u₁, u₂) cho tới khi tới đầu đệm', () => {
    const [u1, u2] = collide(4, 5, 2, -1, 1);
    const r0 = collisionRun(5, -1, u1, u2, 0);
    const r1 = collisionRun(5, -1, u1, u2, 0.5);
    expect((r1.a - r0.a) / 0.5).toBeCloseTo(5, 9);
    expect((r1.b - r0.b) / 0.5).toBeCloseTo(-1, 9);
    const tc = r0.tc;
    const p = collisionRun(5, -1, u1, u2, tc + 0.1);
    const q = collisionRun(5, -1, u1, u2, tc + 0.2);
    expect(p.hit).toBe(true);
    expect((q.a - p.a) / 0.1).toBeCloseTo(u1, 6);
    expect((q.b - p.b) / 0.1).toBeCloseTo(u2, 6);
  });
  it('không tiến lại gần nhau thì không va chạm', () => {
    const r = collisionRun(-1, 2, -1, 2, 3);
    expect(r.tc).toBe(Infinity);
    expect(r.hit).toBe(false);
    expect(r.b).toBeGreaterThan(r.a);
  });
});

describe('ma sát nghỉ và ma sát trượt', () => {
  it('F nhỏ hơn μmg: ma sát nghỉ bằng đúng lực kéo (xe đứng yên)', () => {
    expect(frictionForce(5, 5, 0.2)).toBe(5);
    expect(frictionForce(0, 5, 0.2)).toBe(0);
  });
  it('F lớn hơn μmg: ma sát trượt μmg', () => {
    expect(frictionForce(30, 5, 0.2)).toBeCloseTo(0.2 * 5 * 9.8, 9);
  });
});

describe('hạt trong từ trường đều', () => {
  it('tần số góc tỉ lệ với B và không phụ thuộc tốc độ hạt', () => {
    expect(lorentzAngle(4, 3) / lorentzAngle(2, 3)).toBeCloseTo(2, 9);
    expect(lorentzAngle(1, 8)).toBeCloseTo(2 * Math.PI, 9);
  });
  it('B lớn thì giữ không quá hai vòng mỗi giây', () => {
    expect(lorentzAngle(50, 1)).toBeCloseTo(4 * Math.PI, 9);
  });
});

describe('sóng dọc: chỗ nén là nơi các phần tử dồn lại', () => {
  it('mức nén cực đại tại nơi khoảng cách giữa hai phần tử kề nhau nhỏ nhất', () => {
    const a = 0.2;
    const k = (2 * Math.PI) / 2;
    const w = 2 * Math.PI * 0.5;
    const t = 0.7;
    let best = {gap: Infinity, sq: 0};
    let worst = {gap: -Infinity, sq: 0};
    for (let x = 0; x < 4; x += 0.02) {
      const gap = x + 0.02 + longitudinal(a, k, w, x + 0.02, t).s - (x + longitudinal(a, k, w, x, t).s);
      const sq = longitudinal(a, k, w, x + 0.01, t).squeeze;
      if (gap < best.gap) best = {gap, sq};
      if (gap > worst.gap) worst = {gap, sq};
    }
    expect(best.sq).toBeGreaterThan(0.99);
    expect(worst.sq).toBeLessThan(-0.99);
  });
});

describe('pH của acid', () => {
  const pH = (h: number) => -Math.log10(h);
  it('acid yếu không bao giờ mạnh hơn acid mạnh cùng nồng độ', () => {
    for (const pKa of [2, 4.76, 7, 10]) for (let lg = -6; lg <= 0; lg += 0.5) {
      expect(pH(weakAcidH(10 ** -pKa, 10 ** lg))).toBeGreaterThanOrEqual(pH(strongAcidH(10 ** lg)) - 1e-9);
      expect(pH(weakAcidH(10 ** -pKa, 10 ** lg))).toBeLessThanOrEqual(7);
    }
  });
  it('acid acetic 0,1 M: pH ≈ 2,88; công thức gần đúng chỉ đúng khi C ≫ Ka', () => {
    expect(pH(weakAcidH(10 ** -4.76, 0.1))).toBeCloseTo(2.88, 2);
    expect(Math.abs(pH(weakAcidH(10 ** -4.76, 0.1)) - 0.5 * (4.76 + 1))).toBeLessThan(0.01);
    // pKa = 2, C = 10⁻⁴: gần đúng cho 3,0 (sai), đúng phải ≈ 4,0 vì acid gần như phân li hết
    expect(pH(weakAcidH(1e-2, 1e-4))).toBeCloseTo(4.004, 2);
  });
  it('acid mạnh rất loãng: pH tiến về 7 chứ không vượt', () => {
    expect(pH(strongAcidH(1e-1))).toBeCloseTo(1, 6);
    expect(pH(strongAcidH(1e-9))).toBeLessThan(7);
    expect(pH(strongAcidH(1e-9))).toBeGreaterThan(6.99);
  });
});

describe('vạch chia trục', () => {
  it('cho số tròn', () => {
    expect(niceTicks(0, 105)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(-95, 50)).toEqual([-75, -50, -25, 0, 25, 50]);
    expect(niceTicks(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(niceTicks(0, 34380, 4)).toEqual([0, 10000, 20000, 30000]);
    expect(niceTicks(-6, 6, 6)).toEqual([-6, -4, -2, 0, 2, 4, 6]);
  });
  it('khoảng suy biến thì trả rỗng', () => {
    expect(niceTicks(3, 3)).toEqual([]);
    expect(niceTicks(0, NaN)).toEqual([]);
  });
});

describe('sóng dừng dây hai đầu cố định', () => {
  it('mọi bước sóng của thanh trượt: hai đầu là nút ở mọi thời điểm, L = n·λ/2', () => {
    for (let lam = 1; lam <= 4; lam += 0.25) {
      const m = standingMode(10, lam);
      expect(m.n).toBeGreaterThanOrEqual(1);
      expect((m.n * m.lam) / 2).toBeCloseTo(10, 9);
      for (const t of [0, 0.3, 1.7]) {
        expect(Math.abs(standingU(0.6, 10, m.n, Math.PI, 0, t))).toBeLessThan(1e-9);
        expect(Math.abs(standingU(0.6, 10, m.n, Math.PI, 10, t))).toBeLessThan(1e-9);
      }
      // có đúng n bụng: biên độ cực đại ở x = (j + 1/2)·λn/2
      expect(Math.abs(standingU(0.6, 10, m.n, 0, m.lam / 4, 0))).toBeCloseTo(0.6, 9);
    }
  });
  it('PHYS_WAVE_MECH chế độ sóng dừng: dây đi qua trục ở hai đầu với mọi λ', () => {
    const d = (PRESETS as any).PHYS_WAVE_MECH.data;
    for (const lam of [1.5, 1.75, 2.25, 3, 3.75]) {
      for (const t of [0.4, 1.1]) {
        const sh = d.draw({lam, f: 0.5, A: 0.6}, t, {mode: 'standing'});
        const rope = sh.find((x: any) => x.t === 'poly' && x.w === 4.2);
        const pts = rope.pts ?? rope.points;
        expect(pts[0][1]).toBeCloseTo(150, 6);
        expect(pts[pts.length - 1][1]).toBeCloseTo(150, 6);
      }
    }
  });
});
