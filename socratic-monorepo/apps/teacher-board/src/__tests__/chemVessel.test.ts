import {describe, expect, it} from 'vitest';
import {INNER, fillProfile, floorY, innerR, labelUpTurn, layerOrder, pourBase, scoopKind, seatY} from '../utils/lab/chem/vessel';
import {lookOf} from '../utils/lab/chem/looks';

describe('dụng cụ thủy tinh bàn Hóa: chất bên trong theo đúng lòng ống', () => {
  it('ống nghiệm đáy tròn: lòng ống hẹp dần về đáy, cốc đáy gần phẳng', () => {
    expect(innerR('tube', floorY('tube') + 0.003)).toBeLessThan(0.08);
    expect(innerR('tube', 0.05)).toBeLessThan(innerR('tube', 0.2));
    expect(innerR('tube', 0.5)).toBeCloseTo(0.158, 3);
    expect(innerR('beaker', 0.035)).toBeGreaterThan(0.45);
    // mặt trong nằm trong mặt ngoài của mô hình (ống r 0,17, cốc r 0,55)
    for (const [r] of INNER.tube) expect(r).toBeLessThan(0.17);
    for (const [r] of INNER.beaker) expect(r).toBeLessThan(0.55);
  });

  it('khối chất lỏng: kín (bắt đầu, kết thúc trên trục), bám thành, mặt khum lõm ở giữa', () => {
    const pr = fillProfile('tube', 0.02, 0.4, 0.025);
    expect(pr[0][0]).toBe(0);
    expect(pr[pr.length - 1][0]).toBeCloseTo(0, 6);
    const rim = pr.find(([, y]) => y === 0.4)!;
    expect(rim[0]).toBeGreaterThan(0.15);
    expect(pr[pr.length - 1][1]).toBeCloseTo(0.4 - 0.025, 6); // giữa mặt thấp hơn mép
    for (const [r, y] of pr) expect(r).toBeLessThanOrEqual(innerR('tube', Math.max(y, 0.0121)) + 1e-9);
    // đáy cột lỏng nhỏ ở đáy tròn: hẹp hơn hẳn thân ống
    expect(fillProfile('tube', 0.02, 0.06)[1][0]).toBeLessThan(0.1);
  });

  it('mẩu rắn lệch tâm nằm cao hơn ở đáy cong; ở giữa thì chạm đáy', () => {
    expect(seatY('tube', 0)).toBe(floorY('tube'));
    expect(seatY('tube', 0.14)).toBeGreaterThan(seatY('tube', 0.05));
    expect(innerR('tube', seatY('tube', 0.12))).toBeCloseTo(0.12, 3);
  });

  it('nhiều kết tủa: mỗi chất một lớp, vón cục lắng nhanh nằm dưới keo bông; keo lơ lửng không thành lớp', () => {
    const o = layerOrder([
      {species: 'Fe(OH)3', mol: 2e-4},
      {species: 'AgCl', mol: 1e-4},
      {species: 'S(coll)', mol: 1e-4},
      {species: 'BaSO4', mol: 1e-4},
    ]);
    expect(o.map((x) => x.species)).toEqual(['AgCl', 'BaSO4', 'Fe(OH)3']);
    expect(new Set(o.map((x) => x.look)).size).toBe(3);
  });

  it('tư thế rót: miệng chai ở đúng mép ống khi nghiêng, nhãn quay lên trên khi đang rót', () => {
    const lip = {x: 1, y: 1.2};
    for (const tilt of [0.4, 1.2, 1.9]) {
      const b = pourBase(lip, tilt, 0.73);
      // miệng chai = đáy chai + trục chai đã quay quanh z một góc tilt
      expect(b.x - Math.sin(tilt) * 0.73).toBeCloseTo(lip.x, 6);
      expect(b.y + Math.cos(tilt) * 0.73).toBeCloseTo(lip.y, 6);
    }
    // nghiêng hẳn (quá 90°): thân chai cao hơn miệng chai, nằm bên phải ống
    const b = pourBase(lip, 1.9, 0.73);
    expect(b.x).toBeGreaterThan(lip.x);
    expect(b.y).toBeGreaterThan(lip.y);
    expect(labelUpTurn(0)).toBe(0);
    expect(labelUpTurn(1.9)).toBeCloseTo(Math.PI / 2, 6);
  });

  it('chất rắn lấy bằng thìa (bột, tinh thể, viên) hoặc kẹp (mẩu kim loại, đinh, lá), không rót như chất lỏng', () => {
    expect(scoopKind(lookOf('MnO2'))).toBe('spatula');
    expect(scoopKind(lookOf('NaCl(s)'))).toBe('spatula');
    expect(scoopKind(lookOf('Zn'))).toBe('tongs');
    expect(scoopKind(lookOf('Fe'))).toBe('tongs');
    expect(scoopKind(lookOf('Na'))).toBe('tongs');
  });
});
