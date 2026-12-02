import {describe, expect, it} from 'vitest';
import {check, draw, shownNames} from './geoSymbolChecks';
import {freePoints, moveFreePoint} from '../utils/geoTools';

/**
 * Người dùng hỏi: "tam giác ABC cân, đường cao AH, nội tiếp đường tròn tâm O" có lỗi gì không.
 * Lỗi tìm ra: viết tắt "…, AH ⊥ BC, nội tiếp (O)" (mệnh đề nội tiếp không có chủ ngữ, đường tròn chỉ ghi "(O)") làm mất đường tròn, không báo.
 */
const WAYS = [
  'tam giác ABC cân, đường cao AH, nội tiếp đường tròn tâm O',
  'Tam giác ABC cân tại A, đường cao AH, nội tiếp đường tròn tâm O',
  'tam giác ABC cân, đường cao AH, nội tiếp đường tròn (O)',
  'tg abc can, duong cao ah, noi tiep duong tron tam o',
  'ΔABC cân, AH ⊥ BC, nội tiếp (O)',
  'ΔABC cân tại A, AH ⊥ BC, nội tiếp (O)',
  '\\Delta ABC cân tại A, AH \\perp BC, nội tiếp \\left( O \\right)',
  'ΔABC cân, AH ⊥ BC (H ∈ BC), ΔABC nt (O)',
  'tam giác ABC cân tại A và nội tiếp (O), đường cao AH',
];
const SPECS = ['eq AB AC', 'perp AH BC', 'on H BC', 'mid H BC', 'onc O A B C'];

describe('tam giác cân + đường cao + nội tiếp đường tròn', () => {
  for (const w of WAYS)
    it(w, () => {
      const s = draw(w);
      expect(s, w).not.toBeNull();
      expect(shownNames(s!).sort()).toEqual(['A', 'B', 'C', 'H', 'O']);
      expect(s!.ignored).toEqual([]);
      for (const sp of SPECS) expect(check(s!, sp), sp).toBe('');
      for (const pt of freePoints(s!)) {
        const q = s!.pts[pt];
        const s2 = moveFreePoint(s!, pt, [q[0] + 0.37, q[1] - 0.21, 0]);
        for (const sp of SPECS) expect(check(s2, sp), `kéo ${pt}: ${sp}`).toBe('');
      }
    });

  it('tam giác cân không cho số đo thì KHÔNG vẽ thành tam giác đều', () => {
    const s = draw('tam giác ABC cân, đường cao AH, nội tiếp đường tròn tâm O')!;
    const d = (p: string, q: string) => Math.hypot(s.pts[p][0] - s.pts[q][0], s.pts[p][1] - s.pts[q][1]);
    expect(Math.abs(d('A', 'B') / d('B', 'C') - 1)).toBeGreaterThan(0.12);
    // vẫn là tam giác nhọn: tâm O nằm trong tam giác, giữa A và H
    expect(check(s, 'in O AH')).toBe('');
  });

  it('mệnh đề nội tiếp có chủ ngữ riêng thì không bị gắn lại', () => {
    const s = draw('ΔABC nội tiếp (O), AH ⊥ BC, ΔABH nội tiếp (I)');
    expect(s).not.toBeNull();
    expect(check(s!, 'onc O A B C')).toBe('');
  });
});
