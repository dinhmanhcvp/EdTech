import {describe, expect, it} from 'vitest';
import {check, draw, shownNames} from './geoSymbolChecks';
import {freePoints, moveFreePoint} from '../utils/geoTools';

/**
 * Các đề TƯƠNG TỰ "tam giác ABC cân, đường cao AH, nội tiếp (O)" (người dùng yêu cầu sửa những bài tương tự).
 * Hai loại lỗi: (1) mệnh đề về đường tròn của đa giác viết rời / viết tắt bị bỏ lặng lẽ hoặc hiểu ngược (nội ↔ ngoại tiếp);
 * (2) hình mặc định khi đề không cho số đo vô tình là trường hợp đặc biệt (cân → đều, thang → thang cân, thoi 60°) hoặc sai loại (tù → nhọn).
 */
const CASES: [string, string[], string][] = [
  ['ΔABC nhọn, nội tiếp (O; R), các đường cao AD, BE, CF cắt nhau tại H', ['onc O A B C', 'foot D A BC', 'foot E B AC', 'orth H ABC'], 'ABCDEFHO'],
  ['ΔABC vuông tại A, ngoại tiếp đường tròn (I)', ['perp AB AC', 'inc I ABC'], 'ABCI'],
  ['ΔABC, ngoại tiếp (I)', ['inc I ABC'], 'ABCI'],
  ['tam giác ABC ngoại tiếp đường tròn (I)', ['inc I ABC'], 'ABCI'],
  ['tam giác ABC, (I) là đường tròn nội tiếp', ['inc I ABC'], 'ABCI'],
  ['ΔABC vuông tại A, đường cao AH, ngoại tiếp (I)', ['perp AB AC', 'foot H A BC', 'inc I ABC'], 'ABCHI'],
  ['ΔABC cân tại A, có đường cao AH, phân giác BD', ['eq AB AC', 'foot H A BC', 'eqang ABD DBC', 'on D AC'], 'ABCDH'],
  ['hình vuông ABCD, nội tiếp (O)', ['onc O A B C D', 'perp AB BC', 'eq AB BC'], 'ABCDO'],
  ['hình vuông ABCD nội tiếp đường tròn (O)', ['onc O A B C D', 'perp AB BC', 'eq AB BC'], 'ABCDO'],
  ['hcn ABCD, nội tiếp (O)', ['onc O A B C D', 'perp AB BC'], 'ABCDO'],
  ['hình chữ nhật ABCD nội tiếp đường tròn tâm O', ['onc O A B C D', 'perp AB BC'], 'ABCDO'],
  ['hình thang cân ABCD nội tiếp (O)', ['onc O A B C D', 'par AB CD'], 'ABCDO'],
  ['tứ giác ABCD, nội tiếp (O), AC ∩ BD = I', ['onc O A B C D', 'x I AC BD'], 'ABCDIO'],
  ['ΔABC đều, nội tiếp (O), M ∈ cung BC nhỏ', ['onc O A B C M', 'eq AB BC'], 'ABCMO'],
  ['ΔABC cân tại A, nội tiếp (O), đường kính AD', ['eq AB AC', 'onc O A B C D', 'mid O AD'], 'ABCDO'],
  ['ΔABC, AB < AC, nội tiếp (O), tia phân giác góc A cắt (O) tại D', ['onc O A B C D', 'eqang BAD DAC'], 'ABCDO'],
  ['tam giác ABC nội tiếp (O). Tia phân giác của góc BAC cắt (O) tại D', ['onc O A B C D', 'eqang BAD DAC'], 'ABCDO'],
  ['tam giác ABC nội tiếp (O). Phân giác góc BAC cắt đường tròn (O) tại điểm thứ hai D', ['onc O A B C D', 'eqang BAD DAC'], 'ABCDO'],
  ['tam giác ABC nội tiếp (O). Đường phân giác AD của góc BAC cắt (O) tại E', ['onc O A B C E', 'eqang BAE EAC', 'on D BC'], 'ABCDEO'],
  ['tam giác ABC nội tiếp (O). Tia phân giác góc BAC cắt BC tại E và cắt (O) tại D', ['onc O A B C D', 'eqang BAD DAC', 'on E BC'], 'ABCDEO'],
  ['ΔABC nhọn (AB < AC), nt (O), đcao AD, BE', ['onc O A B C', 'foot D A BC', 'foot E B AC'], 'ABCDEO'],
  // không ghi "tam giác ABC": đường cao kẻ từ B, C ngầm chỉ tam giác của ba điểm đã có
  ['Cho đường tròn (O) và dây BC cố định không đi qua tâm. Điểm A di động trên cung lớn BC. Các đường cao BE, CF cắt nhau tại H', ['onc O A B C', 'foot E B AC', 'foot F C AB', 'orth H ABC'], 'ABCEFHO'],
  ['(O), dây BC, A ∈ cung lớn BC, các đường cao BE, CF cắt nhau tại H', ['onc O A B C', 'foot E B AC', 'foot F C AB', 'orth H ABC'], 'ABCEFHO'],
];

describe('đề tương tự: đường tròn của đa giác viết rời / viết tắt', () => {
  for (const [t, specs, want] of CASES)
    it(t, () => {
      const s = draw(t);
      expect(s, t).not.toBeNull();
      expect(shownNames(s!).sort().join('')).toBe(want);
      expect(s!.ignored).toEqual([]);
      for (const sp of specs) expect(check(s!, sp), sp).toBe('');
      for (const pt of freePoints(s!)) {
        const q = s!.pts[pt];
        const s2 = moveFreePoint(s!, pt, [q[0] + 0.23, q[1] - 0.17, 0]);
        for (const sp of specs) if (!/^eq AB BC$/.test(sp)) expect(check(s2, sp), `kéo ${pt}: ${sp}`).toBe('');
      }
    });
});

const P = (s: ReturnType<typeof draw>, n: string) => s!.pts[n];
const ang = (s: ReturnType<typeof draw>, a: string, o: string, b: string) => {
  const u = [P(s, a)[0] - P(s, o)[0], P(s, a)[1] - P(s, o)[1]];
  const v = [P(s, b)[0] - P(s, o)[0], P(s, b)[1] - P(s, o)[1]];
  return (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(u[0], u[1]) / Math.hypot(v[0], v[1])) * 180) / Math.PI;
};
const D = (s: ReturnType<typeof draw>, a: string, b: string) => Math.hypot(P(s, a)[0] - P(s, b)[0], P(s, a)[1] - P(s, b)[1]);

describe('hình mặc định không vô tình đặc biệt hóa', () => {
  it('tam giác tù: mọi cách viết đều tù đúng đỉnh', () => {
    for (const [t, v] of [['tam giác ABC tù', 'A'], ['tam giác tù ABC', 'A'], ['tg abc tu', 'A'], ['ΔABC tù tại B', 'B'], ['tam giác ABC có góc C tù', 'C']] as const) {
      const s = draw(t)!;
      const others = 'ABC'.replace(v, '').split('');
      expect(ang(s, others[0], v, others[1]), t).toBeGreaterThan(100);
      expect(ang(s, others[0], v, others[1]), t).toBeLessThan(130);
    }
  });
  it('tam giác cân không đều; tam giác thường không cân', () => {
    const iso = draw('tam giác ABC cân tại A')!;
    expect(Math.abs(D(iso, 'A', 'B') / D(iso, 'B', 'C') - 1)).toBeGreaterThan(0.12);
    const g = draw('tam giác ABC')!;
    const ls = [D(g, 'A', 'B'), D(g, 'B', 'C'), D(g, 'A', 'C')].sort((a, b) => a - b);
    expect(ls[1] / ls[0]).toBeGreaterThan(1.08);
    expect(ls[2] / ls[1]).toBeGreaterThan(1.03);
  });
  it('hình thang thường không cân; hình thoi không 60°; hình bình hành không chữ nhật', () => {
    const tr = draw('hình thang ABCD (AB // CD)')!;
    expect(Math.abs(D(tr, 'A', 'D') - D(tr, 'B', 'C'))).toBeGreaterThan(0.1);
    expect(check(tr, 'par AB CD')).toBe('');
    const rh = draw('hình thoi ABCD')!;
    expect(Math.abs(ang(rh, 'D', 'A', 'B') - 60)).toBeGreaterThan(5);
    expect(Math.abs(ang(rh, 'D', 'A', 'B') - 90)).toBeGreaterThan(5);
    const pa = draw('hình bình hành ABCD')!;
    expect(Math.abs(ang(pa, 'D', 'A', 'B') - 90)).toBeGreaterThan(10);
  });
});

describe('kéo tâm đường tròn cố định', () => {
  it('dời cả hình, mọi tính chất giữ nguyên', () => {
    const s = draw('Cho đường tròn (O) và dây BC. Điểm A trên cung lớn BC. Các đường cao BE, CF cắt nhau tại H')!;
    expect(freePoints(s)).toContain('O');
    const q = s.pts.O;
    const s2 = moveFreePoint(s, 'O', [q[0] + 0.7, q[1] - 0.4, 0]);
    expect(s2.pts.O[0]).toBeCloseTo(q[0] + 0.7, 9);
    expect(s2.pts.A[0] - s.pts.A[0]).toBeCloseTo(0.7, 9);
    for (const sp of ['onc O A B C', 'foot E B AC', 'foot F C AB', 'orth H ABC']) expect(check(s2, sp), sp).toBe('');
  });
});
