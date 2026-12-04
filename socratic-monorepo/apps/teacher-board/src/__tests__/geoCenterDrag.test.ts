import {expect, it} from 'vitest';
import {draw} from './geoSymbolChecks';
import {freePoints, moveFreePoint} from '../utils/geoTools';

/** Kéo TÂM đường tròn (cố định hay dựng theo hình: đường kính, nửa đường tròn, ngoại tiếp, nội tiếp) = dời cả hình, mọi tính chất giữ nguyên. */
it.each([
  ['Cho đường tròn (O; R), dây AB', 'O'],
  ['Cho nửa đường tròn tâm O đường kính AB', 'O'],
  ['Cho đường tròn (O) đường kính AB, C thuộc (O)', 'O'],
  ['Cho tam giác ABC cân tại A, đường cao AH, nội tiếp đường tròn tâm O', 'O'],
  ['Cho tứ giác ABCD nội tiếp đường tròn (O)', 'O'],
  ['Cho tam giác ABC có đường tròn nội tiếp (I)', 'I'],
])('%s: kéo tâm %s dời cả hình', (t, c) => {
  const s = draw(t)!;
  expect(freePoints(s)).toContain(c);
  const d = [0.5, -0.3];
  const s2 = moveFreePoint(s, c, [s.pts[c][0] + d[0], s.pts[c][1] + d[1], 0]);
  for (const n of Object.keys(s.pts)) {
    expect(s2.pts[n][0] - s.pts[n][0]).toBeCloseTo(d[0], 9);
    expect(s2.pts[n][1] - s.pts[n][1]).toBeCloseTo(d[1], 9);
  }
  for (const [i, k] of (s.circles ?? []).entries()) {
    expect(s2.circles![i].r).toBeCloseTo(k.r, 9);
    expect(s2.circles![i].center[0] - k.center[0]).toBeCloseTo(d[0], 9);
  }
});
