import {describe, expect, it} from 'vitest';
import {applyDefs} from '../utils/geoTools';
import {buildScene, type GeoScene} from '../utils/geometryProblem';

/**
 * Đề đường tròn KÈM TỌA ĐỘ (lớp 9–10): trước đây "(O; 2)" bị tách mệnh đề ở dấu ";" trong ngoặc → mất đường tròn (và mất luôn tiếp tuyến);
 * "đường tròn (O) đi qua A, B, C" mất đường tròn; "đường tròn (C) tâm I(1;2)" lấy chữ C làm tâm, tâm không theo tọa độ.
 */
type V3 = [number, number, number];
const scene = (t: string): GeoScene => {
  const s = buildScene(t).scene;
  expect(s, t).toBeTruthy();
  return s!;
};
const d = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const near = (a: V3, b: number[]) => d(a, [b[0], b[1], 0]) < 1e-6;

describe('đường tròn trong đề có tọa độ', () => {
  it('"đường tròn (O; 2)" + O(0;0), M(4;0): đường tròn tâm O bán kính 2', () => {
    const s = scene('Cho đường tròn (O; 2) và điểm M, O(0;0), M(4;0)');
    expect(s.circles).toHaveLength(1);
    expect(near(s.circles![0].center, [0, 0])).toBe(true);
    expect(s.circles![0].r).toBeCloseTo(2, 6);
    expect(s.title).toMatch(/^Đường tròn tâm O/);
    // kéo tâm O: đường tròn đi theo, giữ bán kính
    const moved = applyDefs({...s, pts: {...s.pts, O: [1, 1, 0] as V3}});
    expect(near(moved.circles![0].center, [1, 1])).toBe(true);
    expect(moved.circles![0].r).toBeCloseTo(2, 6);
  });

  it('"(O; 3)", A(6;0) nằm ngoài, kẻ tiếp tuyến AB, AC: có đường tròn và hai tiếp điểm đúng', () => {
    const s = scene('Cho đường tròn (O; 3) và điểm A nằm ngoài, O(0;0), A(6;0). Kẻ tiếp tuyến AB, AC với đường tròn (B, C là tiếp điểm)');
    expect(s.circles).toHaveLength(1);
    expect(s.circles![0].r).toBeCloseTo(3, 6);
    for (const t of ['B', 'C']) {
      const [O, A, T] = [s.pts.O, s.pts.A, s.pts[t]];
      expect(T, t).toBeTruthy();
      expect(d(O, T)).toBeCloseTo(3, 6);
      // OT ⊥ AT
      expect(Math.abs((T[0] - O[0]) * (T[0] - A[0]) + (T[1] - O[1]) * (T[1] - A[1]))).toBeLessThan(1e-6);
    }
    expect(d(s.pts.B, s.pts.C)).toBeGreaterThan(1);
    // kéo tâm O: tiếp điểm tính lại, vẫn là tiếp điểm của đường tròn đã dời
    const moved = applyDefs({...s, pts: {...s.pts, O: [0.5, 1, 0] as V3}});
    const c = moved.circles![0];
    expect(near(c.center, [0.5, 1])).toBe(true);
    for (const t of ['B', 'C']) {
      const [O, A, T] = [moved.pts.O, moved.pts.A, moved.pts[t]];
      expect(d(O, T)).toBeCloseTo(3, 6);
      expect(Math.abs((T[0] - O[0]) * (T[0] - A[0]) + (T[1] - O[1]) * (T[1] - A[1]))).toBeLessThan(1e-6);
    }
  });

  it('"đường tròn (O) đi qua A, B, C" với tọa độ: đường tròn ngoại tiếp ABC, tâm O', () => {
    const s = scene('Cho đường tròn (O) đi qua A, B, C với A(0;3), B(-3;0), C(3;0)');
    expect(s.circles).toHaveLength(1);
    const c = s.circles![0];
    expect(near(c.center, [0, 0])).toBe(true);
    expect(c.r).toBeCloseTo(3, 6);
    expect(s.pts.O && near(s.pts.O, [0, 0])).toBe(true);
    // kéo một điểm: đường tròn vẫn qua ba điểm
    const moved = applyDefs({...s, pts: {...s.pts, A: [1, 3.5, 0] as V3}});
    const c2 = moved.circles![0];
    for (const n of ['A', 'B', 'C']) expect(d(moved.pts[n], c2.center)).toBeCloseTo(c2.r, 6);
  });

  it('"đường tròn (C) tâm I(1;2) bán kính R = 3": tâm là I đúng tọa độ, không lấy chữ C làm tâm', () => {
    const s = scene('Trong mặt phẳng tọa độ Oxy, cho đường tròn (C) tâm I(1;2) bán kính R = 3');
    expect(s.pts.I && near(s.pts.I, [1, 2])).toBe(true);
    expect(s.pts.C).toBeUndefined();
    expect(s.circles).toHaveLength(1);
    expect(near(s.circles![0].center, [1, 2])).toBe(true);
    expect(s.circles![0].r).toBeCloseTo(3, 6);
    expect(s.title).toBe('Đường tròn tâm I');
  });
});
