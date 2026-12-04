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
  {
    id: 'G08',
    from: 'tên có chỉ số: tam giác trung điểm A₁B₁C₁',
    forms: [
      'ΔABC, A₁, B₁, C₁: tđ BC, CA, AB; AA₁ ∩ BB₁ = G',
      R`\triangle ABC, A_1, B_1, C_1 \text{ lần lượt là trung điểm } BC, CA, AB, AA_{1} \cap BB_{1} = G`,
      'tg ABC, A1, B1, C1 lần lượt là tđ BC, CA, AB, AA1 cắt BB1 tại G',
    ],
    pts: 'ABCPQTG',
    alias: {'A₁': 'P', 'B₁': 'Q', 'C₁': 'T'},
    checks: ['mid P BC', 'mid Q CA', 'mid T AB', 'cen G ABC', 'par PQ AB'],
  },
  {
    id: 'G09',
    from: 'tên có chỉ số: chân ba đường cao A₁, B₁, C₁ (tam giác orthic)',
    forms: [
      'ΔABC nhọn, AA₁ ⊥ BC, BB₁ ⊥ CA, CC₁ ⊥ AB, H: trực tâm',
      R`\triangle ABC \text{ nhọn}, AA_1 \perp BC, BB_1 \perp CA, CC_1 \perp AB, H \text{ là trực tâm}`,
      'ΔABC nhọn; đcao AA1, BB1, CC1 cắt nhau tại H',
    ],
    pts: 'ABCPQTH',
    alias: {'A₁': 'P', 'B₁': 'Q', 'C₁': 'T'},
    checks: ['foot P A BC', 'foot Q B CA', 'foot T C AB', 'orth H ABC', 'col A H P'],
  },
  {
    id: 'G10',
    from: 'tên có chỉ số: hai đường tròn (O₁), (O₂) cắt nhau',
    forms: ['(O₁) ∩ (O₂) = {A; B}, O₁O₂ ∩ AB = H', R`\left( O_1 \right) \cap \left( O_2 \right) = \{A; B\}, O_1O_2 \cap AB = H`, '(O1) và (O2) cắt nhau tại A, B; O1O2 cắt AB tại H'],
    pts: 'PQABH',
    alias: {'O₁': 'P', 'O₂': 'Q'},
    checks: ['eq PA PB', 'eq QA QB', 'x H PQ AB', 'perp PQ AB', 'mid H AB'],
  },
  {
    id: 'G11',
    from: 'lớp 8: đường thẳng d qua trung điểm song song cạnh đáy (đường trung bình)',
    forms: [
      'ΔABC, M: tđ AB, d qua M ∥ BC, d ∩ AC = N',
      'ΔABC; M: tđ AB; đường thẳng d qua M và song song với BC cắt AC tại N',
      R`\triangle ABC, M \text{ là trung điểm } AB, d \text{ qua } M, d \parallel BC, d \cap AC = N`,
      'tg abc, m la tđ ab, qua m kẻ d // bc, d cắt ac tại n',
    ],
    pts: 'ABCMN',
    checks: ['mid M AB', 'par MN BC', 'mid N AC'],
  },
  {
    id: 'G12',
    from: 'lớp 7: hai đường thẳng d, d\' cho hình bình hành',
    forms: ["ΔABC, qua A kẻ d ∥ BC, qua B kẻ d' ∥ AC, d ∩ d' = D", "ΔABC; d qua A, d ∥ BC; d' qua B, d' ∥ AC; D = d ∩ d'", R`\Delta ABC, d \ni A, \text{ qua } A \text{ kẻ } d \parallel BC, \text{ qua } B \text{ kẻ } d' \parallel AC, d \cap d' = D`],
    pts: 'ABCD',
    checks: ['par AD BC', 'par BD AC', 'para ACBD'],
  },
  {
    id: 'G13',
    from: 'lớp 7: tia Ax vuông góc AB, điểm trên tia cách A cho trước',
    forms: ['ΔABC vuông tại A, Ax ⊥ AB (Ax, C cùng phía), D ∈ Ax: AD = AB', 'ΔABC vuông tại A; tia Ax ⊥ AB, Ax và C cùng phía; D ∈ tia Ax sao cho AD = AB', R`\triangle ABC, \widehat{A}=90^{\circ}, Ax \perp AB, D \in Ax, AD = AB`],
    pts: 'ABCD',
    checks: ['perp AB AC', 'perp AD AB', '~eq AD AB', 'col A C D'],
  },
  {
    id: 'G14',
    from: 'lớp 7: tia Ax song song BC khác phía, điểm E với AE = BC',
    forms: ['ΔABC, tia Ax ∥ BC (Ax, C khác phía đối với AB), E ∈ Ax: AE = BC', 'ΔABC; Ax // BC, Ax và C khác phía đối với AB; E thuộc tia Ax, AE = BC'],
    pts: 'ABCE',
    checks: ['par AE BC', '~para ACBE'],
  },
  {
    id: 'G15',
    from: 'lớp 9: đường thẳng d là tiếp tuyến tại A cắt BC',
    forms: ['ΔABC nt (O), d là tiếp tuyến tại A của (O), d ∩ BC = T', 'ΔABC nội tiếp (O); tiếp tuyến d của (O) tại A cắt BC tại T'],
    pts: 'ABCOT',
    checks: ['onc O A B C', 'perp AT OA', 'col B C T'],
  },
  {
    id: 'G16',
    from: 'lớp 9: hạ vuông góc xuống đường thẳng d qua đỉnh',
    forms: ['ΔABC, d qua A, d ∥ BC; BM ⊥ d tại M, CN ⊥ d tại N', R`\triangle ABC, d \text{ qua } A, d \parallel BC, BM \perp d, CN \perp d (M, N \in d)`],
    pts: 'ABCMN',
    checks: ['par MN BC', 'foot M B AN', 'foot N C AM', 'rect BCNM'],
  },
  {
    id: 'G17',
    from: 'lớp 9: hai đường tròn tiếp xúc ngoài, tiếp tuyến chung ngoài và tiếp tuyến chung tại tiếp điểm',
    forms: [
      "(O; 3cm) và (O'; 1cm) tiếp xúc ngoài tại A. Tiếp tuyến chung ngoài BC, B ∈ (O), C ∈ (O'). Tiếp tuyến chung tại A cắt BC tại M",
      "(O; R), (O'; r) tx ngoài tại A, BC: tt chung ngoài (B ∈ (O), C ∈ (O')), tt chung tại A ∩ BC = M",
      R`\left( O \right), \left( O' \right) \text{ tiếp xúc ngoài tại } A, BC \text{ là tiếp tuyến chung ngoài}, \text{tiếp tuyến chung tại } A \text{ cắt } BC \text{ tại } M`,
      "hai đường tròn (O) và (O') tiếp xúc ngoài tại A, kẻ tiếp tuyến chung ngoài BC, tiếp tuyến chung tại A cắt BC tại M",
    ],
    pts: "OO'ABCM",
    checks: ["col O A O'", 'onc O A B', "onc O' A C", 'tan CB O', "tan BC O'", 'eq MA MB MC', "perp MA OO'", 'ang BAC 90'],
  },
  {
    id: 'G18',
    from: 'lớp 9: hai đường tròn tiếp xúc trong',
    forms: ["(O) tiếp xúc trong với (O') tại A", "(O), (O') tx trong tại A", R`\left( O \right) \text{ và } \left( O' \right) \text{ tiếp xúc trong tại } A`],
    pts: "OO'A",
    checks: ["col O A O'", 'onc O A', "onc O' A", "lt O'A OA"],
  },
  {
    id: 'G19',
    from: 'lớp 9: góc nội tiếp cho trước trên nửa đường tròn',
    forms: [
      '(O) đk AB, C ∈ (O): ∠CAB = 30°, CH ⊥ AB',
      R`\left( O \right) \text{ đường kính } AB, C \in \left( O \right), \widehat{CAB} = 30^{\circ}, CH \perp AB`,
      '(o) đk ab, c thuộc (o) sao cho góc cab = 30 độ, ch vuông góc ab',
    ],
    pts: 'ABCOH',
    checks: ['ang CAB 30', 'ang ACB 90', 'foot H C AB', 'onc O A B C'],
  },
  {
    id: 'G20',
    from: 'lớp 9: số đo cung / góc ở tâm cho trước',
    forms: ['(O; R), dây AB, sđ cung AB = 60°', '(O; R), A, B ∈ (O), ∠AOB = 60°', R`\left( O;R \right), \text{ dây } AB, \text{ số đo cung } AB = 60^{\circ}`],
    pts: 'ABO',
    checks: ['ang AOB 60', 'eq AB OA'],
  },
  {
    id: 'G21',
    from: 'lớp 9: góc nội tiếp cho trước, trung điểm dây',
    forms: ['(O; R) đk AB, C ∈ (O), góc ABC = 60°, M: tđ BC', '(O) đường kính AB; C thuộc (O); ∠ABC = 60°; M là trung điểm BC; OM ⊥ BC'],
    pts: 'ABCOM',
    checks: ['ang ABC 60', 'mid M BC', 'onc O A B C', 'perp OM BC'],
  },
  {
    id: 'G22',
    from: 'lớp 12: chóp có mặt bên đều nằm trong mặt phẳng vuông góc đáy (tự kẻ đường cao SH)',
    forms: [
      'S.ABCD, ABCD: hv cạnh a, (SAB) ⊥ (ABCD), ΔSAB đều',
      'S.ABCD đáy hv cạnh a, mặt bên SAB là tam giác đều và nằm trong mặt phẳng vuông góc với đáy',
      R`S.ABCD, ABCD \text{ là hình vuông cạnh } a, \left( SAB \right) \perp \left( ABCD \right), \triangle SAB \text{ đều}`,
      's.abcd, đáy abcd là hv cạnh a, (sab) vuông góc (abcd), tam giác sab đều',
    ],
    pts: 'ABCDSH',
    checks: ['sq ABCD', 'pperp SH ABC', 'mid H AB', '~eq SA SB AB'],
  },
  {
    id: 'G23',
    from: 'lớp 12: mặt bên vuông cân ⊥ đáy, tên chân đường cao do đề đặt',
    forms: ['S.ABCD, ABCD: hv, ΔSAD vuông cân tại S, (SAD) ⊥ (ABCD), H: tđ AD, M: tđ SC', 'S.ABCD có đáy là hình vuông, tam giác SAD vuông cân tại S và nằm trong mặt phẳng vuông góc với đáy; H, M lần lượt là trung điểm AD, SC'],
    pts: 'ABCDSHM',
    checks: ['pperp SH ABC', 'mid H AD', '~perp SA SD', 'mid M SC'],
  },
  {
    id: 'G24',
    from: 'lớp 12: hình chiếu của đỉnh là trung điểm cạnh đáy',
    forms: ['S.ABC, ΔABC đều cạnh a, hình chiếu của S lên (ABC) là trung điểm của AB, SC = a', 'S.ABC; ABC đều cạnh a; hình chiếu vuông góc của S trên (ABC) là trung điểm AB'],
    pts: 'ABCSH',
    checks: ['pperp SH ABC', 'mid H AB', 'eq AB BC CA'],
  },
];

describe('góc cho trước trên đường tròn giữ khi kéo', () => {
  it('kéo tâm / đầu đường kính: góc nội tiếp 30° và góc ở tâm 60° không đổi', async () => {
    const {draw, dragged, check} = await import('./geoSymbolChecks');
    for (const [t, k] of [['(O) đk AB, C ∈ (O): ∠CAB = 30°', 'ang CAB 30'], ['(O; R), A, B ∈ (O), ∠AOB = 60°', 'ang AOB 60']] as const) {
      const s = draw(t)!;
      expect(check(s, k)).toBe('');
      for (const {who, t: d} of dragged(s)) expect(check(d, k), who).toBe('');
    }
  });
});

describe('đề kí hiệu, các dạng còn thiếu: đủ điểm, đúng quan hệ, giữ khi kéo', () => {
  for (const c of GAPS) {
    c.forms.forEach((form, i) => {
      it(`${c.id}.${i + 1} ${form.replace(/\s+/g, ' ').slice(0, 70)}`, () => {
        expect(judge(c, form), `${c.id} (${c.from})\n${form}`).toEqual([]);
      });
    });
  }
});
