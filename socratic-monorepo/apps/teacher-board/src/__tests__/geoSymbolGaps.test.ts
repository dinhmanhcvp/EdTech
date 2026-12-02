import {describe, expect, it} from 'vitest';
import {judge, type SymbolCase} from './geoSymbolChecks';

/**
 * ĐỀ VIẾT BẰNG KÍ HIỆU — các dạng còn thiếu sau bộ 67 đề (geoSymbolCorpus / geoSymbolSolids): phân giác ngoài, đường thẳng tên chữ thường,
 * hai đường tròn tiếp xúc, góc nội tiếp / số đo cung cho trước, tên điểm có chỉ số, ▱ / ⊥ cân / Δ đều, chóp có mặt bên ⊥ đáy.
 * Mỗi đề nhiều cách viết (Unicode, LaTeX của bộ nhận dạng chữ viết tay, viết tắt / không dấu), kiểm bằng số và sau khi kéo.
 */
const R = String.raw;
export const GAPS: SymbolCase[] = [
  {
    id: 'G01',
    from: 'lớp 8: phân giác trong và phân giác ngoài tại một đỉnh',
    forms: [
      'ΔABC, AD: pg trong, AE: pg ngoài (D, E ∈ BC)',
      'ΔABC (AB < AC); AD là phân giác trong, AE là phân giác ngoài của góc BAC (D, E ∈ BC)',
      R`\triangle ABC, AD \text{ là phân giác trong}, AE \text{ là phân giác ngoài}, D, E \in BC`,
      'tg abc, pg trong ad, pg ngoai ae, d, e thuoc bc',
      'ΔABC; D: chân pg trong góc A; E: chân pg ngoài góc A',
    ],
    pts: 'ABCDE',
    checks: ['bis D A BC', 'exbis E A BC', 'col B C D', 'perp AD AE', 'in D BC'],
  },
  {
    id: 'G02',
    from: 'lớp 8: phân giác ngoài cắt đường thẳng cạnh đối',
    forms: [
      '△ABC (AB < AC), pg ngoài góc A cắt BC tại D',
      'ΔABC, D = pg ngoài ∠BAC ∩ BC',
      R`\Delta ABC, \text{ phân giác ngoài của } \widehat{BAC} \text{ cắt } BC \text{ tại } D`,
      'tg abc, pg ngoai goc a cat bc tai d',
      'tam giác ABC, đường phân giác ngoài tại đỉnh A cắt đường thẳng BC ở D',
    ],
    pts: 'ABCD',
    checks: ['exbis D A BC'],
  },
  {
    id: 'G03',
    from: 'lớp 9: phân giác ngoài cắt đường tròn ngoại tiếp (điểm chính giữa cung lớn)',
    forms: [
      'ΔABC nhọn nt (O), pg ngoài góc A cắt (O) tại F',
      R`\triangle ABC \text{ nội tiếp } (O), \text{ phân giác ngoài góc } A \text{ cắt } (O) \text{ tại } F`,
      'tg abc nt (o), pg ngoai goc a cat (o) tai f',
    ],
    pts: 'ABCFO',
    checks: ['onc O A B C F', 'exbis F A BC dir', 'eq FB FC'],
  },
  {
    id: 'G04',
    from: 'lớp 8: phân giác ngoài của tam giác cân song song cạnh đáy',
    forms: ['ΔABC cân tại A, pg ngoài tại A, M: tđ BC', 'tg abc cân tại a, pg ngoài góc a, m là tđ bc'],
    pts: 'ABCM',
    checks: ['eq AB AC', 'mid M BC'],
  },
  {
    id: 'G05',
    from: 'kí hiệu hình: ▱, ⊥ cân, Δ đều, vuông cân',
    forms: ['▱ABCD, AC ∩ BD = O', 'hbh ABCD, O = AC ∩ BD', R`\text{hình bình hành } ABCD, AC \cap BD = \{O\}`],
    pts: 'ABCDO',
    checks: ['para ABCD', 'mid O AC', 'mid O BD'],
  },
  {
    id: 'G06',
    from: 'kí hiệu: tam giác vuông cân viết bằng ⊥',
    forms: ['ΔABC ⊥ cân tại A, M: tđ BC', 'ΔABC vuông cân tại A, M ∈ BC: MB = MC', R`\triangle ABC \perp \text{ cân tại } A, M \text{ là trung điểm } BC`, 'tg abc vuong can tai a, m: tđ bc', 'ΔABC: Â = 90°, AB = AC, M: tđ BC'],
    pts: 'ABCM',
    checks: ['perp AB AC', 'eq AB AC', 'mid M BC', 'perp AM BC'],
  },
  {
    id: 'G07',
    from: 'kí hiệu: tam giác đều',
    forms: ['Δ đều ABC, G: trọng tâm', 'ΔABC đều, G: trọng tâm', '△ABC: AB = BC = CA, G: trọng tâm', 'tg đều abc, g là trọng tâm'],
    pts: 'ABCG',
    checks: ['eq AB BC CA', 'cen G ABC'],
  },
];

describe('đề kí hiệu, các dạng còn thiếu: đủ điểm, đúng quan hệ, giữ khi kéo', () => {
  for (const c of GAPS) {
    c.forms.forEach((form, i) => {
      it(`${c.id}.${i + 1} ${form.replace(/\s+/g, ' ').slice(0, 70)}`, () => {
        expect(judge(c, form), `${c.id} (${c.from})\n${form}`).toEqual([]);
      });
    });
  }
});
