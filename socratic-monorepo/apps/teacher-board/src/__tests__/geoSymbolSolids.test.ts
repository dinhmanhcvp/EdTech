import {describe, expect, it} from 'vitest';
import {judge, type SymbolCase} from './geoSymbolChecks';

/**
 * ĐỀ HÌNH KHÔNG GIAN lớp 11–12 VIẾT BẰNG KÍ HIỆU (chóp S.ABCD có SA ⊥ (ABCD), đáy vuông / chữ nhật / thoi / thang vuông; chóp đều; lăng trụ
 * đứng, đều, xiên; lập phương; hộp chữ nhật; tứ diện; hình chiếu, giao điểm, giao tuyến, góc, khoảng cách) — mỗi đề nhiều cách viết:
 * kí hiệu Unicode, LaTeX của bộ nhận dạng chữ viết tay, viết tắt / chữ thường. Đi qua đúng hàm bảng gọi; kiểm bằng số, cả sau khi kéo đỉnh.
 */
const R = String.raw;
export const SOLIDS: SymbolCase[] = [
  {
    id: 'S01',
    from: 'lớp 11: chóp đáy vuông, SA ⊥ đáy, trung điểm cạnh bên',
    forms: [
      'S.ABCD, ABCD: hv cạnh a, SA ⊥ (ABCD), SA = a√2, M: tđ SB, N: tđ SD',
      R`S.ABCD, ABCD \text{ là hình vuông cạnh } a, SA \perp \left( ABCD \right), SA = a\sqrt{2}, M \text{ là trung điểm } SB, N \text{ là trung điểm } SD`,
      's.abcd có đáy abcd là hv cạnh a, sa vuông góc (abcd), sa = a√2, m, n lần lượt là tđ sb, sd',
      'Chóp S.ABCD; đáy ABCD: hv, AB = a; SA ⊥ (ABCD); SA = a√2; M, N: tđ SB, SD',
      'GT: S.ABCD, đáy là hv cạnh a\nSA ⊥ (ABCD), SA = a√2\nM: tđ SB; N: tđ SD\nKL: MN // (ABCD); d(A, (SBD)) = ?',
    ],
    pts: 'SABCDMN',
    checks: ['sq ABCD', 'pperp SA ABC', 'ratio SA AB √2', 'mid M SB', 'mid N SD', 'par MN BD', 'ppar MN ABC'],
  },
  {
    id: 'S02',
    from: 'lớp 11: chóp đáy chữ nhật, hai hình chiếu của A lên cạnh bên',
    forms: [
      'S.ABCD, đáy hcn, AB = a, AD = 2a, SA ⊥ (ABCD), SA = a, AH ⊥ SB (H ∈ SB), AK ⊥ SD (K ∈ SD)',
      R`S.ABCD, ABCD \text{ là hình chữ nhật}, AB=a, AD=2a, SA \perp \left( ABCD \right), SA=a, AH \perp SB, AK \perp SD`,
      's.abcd có đáy abcd là hcn, ab = a, ad = 2a, sa vuông góc với đáy, sa = a, h, k lần lượt là hình chiếu của a trên sb, sd',
      'S.ABCD; ABCD: hcn (AB = a, AD = 2a); SA ⊥ đáy; SA = a; H: hình chiếu của A trên SB; K: hình chiếu của A trên SD',
    ],
    pts: 'SABCDHK',
    checks: ['rect ABCD', 'ratio AD AB 2', 'pperp SA ABC', 'ratio SA AB 1', 'foot H A SB', 'foot K A SD', 'pperp AH SBC', 'pperp AK SCD'],
  },
  {
    id: 'S03',
    from: 'lớp 11: chóp tam giác, đáy vuông tại B',
    forms: [
      'S.ABC, ΔABC vuông tại B, SA ⊥ (ABC), AB = a, BC = a√3, SA = 2a, AH ⊥ SB (H ∈ SB), AK ⊥ SC (K ∈ SC)',
      R`S.ABC, \triangle ABC \text{ vuông tại } B, SA \perp \left( ABC \right), AB=a, BC=a\sqrt{3}, SA=2a, AH \perp SB, AK \perp SC`,
      's.abc có đáy abc là tam giác vuông tại b, sa vuông góc (abc), ab = a, bc = a√3, sa = 2a, ah vuông góc sb tại h, ak vuông góc sc tại k',
      'Chóp S.ABC; đáy: ΔABC, B̂ = 90°, AB = a, BC = a√3; SA ⊥ (ABC), SA = 2a; AH ⊥ SB tại H; AK ⊥ SC tại K',
    ],
    pts: 'SABCHK',
    checks: ['perp AB BC', 'ratio BC AB √3', 'pperp SA ABC', 'ratio SA AB 2', 'foot H A SB', 'foot K A SC', 'pperp AH SBC', 'perp SC HK'],
  },
  {
    id: 'S04',
    from: 'lớp 11: chóp tứ giác đều',
    forms: [
      'S.ABCD đều, AB = a, SA = a√2, O = AC ∩ BD, M: tđ SC',
      'chóp tứ giác đều S.ABCD, cạnh đáy a, cạnh bên a√2, AC ∩ BD = O, M: tđ SC',
      R`\text{Hình chóp tứ giác đều } S.ABCD, AB=a, SA=a\sqrt{2}, AC \cap BD = O, M \text{ là trung điểm } SC`,
      'hình chóp đều s.abcd có cạnh đáy bằng a, cạnh bên bằng a√2, o là giao điểm của ac và bd, m là tđ sc',
    ],
    pts: 'SABCDOM',
    checks: ['sq ABCD', 'eq SA SB SC SD', 'ratio SA AB √2', 'mid O AC', 'pperp SO ABC', 'mid M SC', 'par OM SA'],
  },
  {
    id: 'S05',
    from: 'lớp 11: lăng trụ đứng đáy tam giác vuông',
    forms: [
      "lăng trụ đứng ABC.A'B'C', ΔABC vuông tại A, AB = a, AC = a√3, AA' = 2a, M: tđ BC, N: tđ B'C'",
      R`\text{Lăng trụ đứng } ABC.A^{\prime}B^{\prime}C^{\prime}, \triangle ABC \text{ vuông tại } A, AB=a, AC=a\sqrt{3}, AA^{\prime}=2a, M \text{ là trung điểm } BC, N \text{ là trung điểm } B^{\prime}C^{\prime}`,
      "lăng trụ đứng abc.a'b'c' có đáy abc là tam giác vuông tại a, ab = a, ac = a√3, aa' = 2a, m là tđ bc, n là tđ b'c'",
      "LT đứng ABC.A'B'C'; đáy: ΔABC, Â = 90°, AB = a, AC = a√3; AA' = 2a; M: tđ BC; N: tđ B'C'",
    ],
    pts: "ABCA'B'C'MN",
    checks: ['perp AB AC', 'ratio AC AB √3', "pperp AA' ABC", "ratio AA' AB 2", "para ABB'A'", 'mid M BC', "mid N B'C'", "par MN AA'"],
  },
  {
    id: 'S06',
    from: 'lớp 11: lăng trụ tam giác đều',
    forms: [
      "lăng trụ đều ABC.A'B'C', AB = a, AA' = a√3, M: tđ BC, AH ⊥ A'M (H ∈ A'M)",
      "ABC.A'B'C': lăng trụ tam giác đều, cạnh đáy a, cạnh bên a√3; M: tđ BC; H: hình chiếu của A trên A'M",
      R`\text{Lăng trụ tam giác đều } ABC.A^{\prime}B^{\prime}C^{\prime}, AB=a, AA^{\prime}=a\sqrt{3}, M \text{ là trung điểm } BC, AH \perp A^{\prime}M`,
      "lăng trụ tam giác đều abc.a'b'c' có cạnh đáy bằng a, cạnh bên bằng a√3, m là tđ bc, ah vuông góc a'm tại h",
    ],
    pts: "ABCA'B'C'MH",
    checks: ['eq AB BC CA', "pperp AA' ABC", "ratio AA' AB √3", 'mid M BC', "foot H A A'M", "pperp AH A'BC"],
  },
  {
    id: 'S07',
    from: 'lớp 11: hình lập phương, tâm hai đáy',
    forms: [
      "lập phương ABCD.A'B'C'D' cạnh a, M: tđ AA', N: tđ CC', O = AC ∩ BD, O' = A'C' ∩ B'D'",
      R`\text{Hình lập phương } ABCD.A^{\prime}B^{\prime}C^{\prime}D^{\prime} \text{ cạnh } a, M \text{ là trung điểm } AA^{\prime}, N \text{ là trung điểm } CC^{\prime}, AC \cap BD = O, A^{\prime}C^{\prime} \cap B^{\prime}D^{\prime} = O^{\prime}`,
      "hình lập phương abcd.a'b'c'd' cạnh a, m là tđ aa', n là tđ cc', ac cắt bd tại o, a'c' cắt b'd' tại o'",
      "HLP ABCD.A'B'C'D', AB = a; M: tđ AA'; N: tđ CC'; O = AC ∩ BD; O' = A'C' ∩ B'D'",
    ],
    pts: "ABCDA'B'C'D'MNOO'",
    checks: ['sq ABCD', "sq ABB'A'", "pperp AA' ABC", "mid M AA'", "mid N CC'", 'mid O AC', "mid O' A'C'", 'par MN AC', "par OO' AA'"],
  },
  {
    id: 'S08',
    from: 'lớp 11: hình hộp chữ nhật, giao hai đường chéo',
    forms: [
      "hộp chữ nhật ABCD.A'B'C'D': AB = a, AD = 2a, AA' = 3a, AC' ∩ A'C = I",
      R`\text{Hình hộp chữ nhật } ABCD.A^{\prime}B^{\prime}C^{\prime}D^{\prime}, AB=a, AD=2a, AA^{\prime}=3a, AC^{\prime} \cap A^{\prime}C = I`,
      "hình hộp chữ nhật abcd.a'b'c'd' có ab = a, ad = 2a, aa' = 3a, ac' cắt a'c tại i",
      "HHCN ABCD.A'B'C'D'; AB = a; AD = 2a; AA' = 3a; I = AC' ∩ A'C",
    ],
    pts: "ABCDA'B'C'D'I",
    checks: ['rect ABCD', 'ratio AD AB 2', "ratio AA' AB 3", "pperp AA' ABC", "mid I AC'", "mid I A'C"],
  },
  {
    id: 'S09',
    from: 'lớp 11: tứ diện, trung điểm hai cạnh đối',
    forms: [
      'tứ diện ABCD, M, N: tđ AB, CD, G: tđ MN, P: tđ BC, Q: tđ AD',
      R`\text{Tứ diện } ABCD, M \text{ là trung điểm } AB, N \text{ là trung điểm } CD, G \text{ là trung điểm } MN, P \text{ là trung điểm } BC, Q \text{ là trung điểm } AD`,
      'tứ diện abcd, m, n lần lượt là tđ ab, cd, g là tđ mn, p là tđ bc, q là tđ ad',
      'Tứ diện ABCD; M: tđ AB; N: tđ CD; G: tđ MN; P: tđ BC; Q: tđ AD',
    ],
    pts: 'ABCDMNGPQ',
    checks: ['mid M AB', 'mid N CD', 'mid G MN', 'mid P BC', 'mid Q AD', 'mid G PQ', 'par MP AC'],
  },
  {
    id: 'S10',
    from: 'lớp 11: tứ diện vuông, hình chiếu của đỉnh lên mặt đối',
    forms: [
      'tứ diện OABC, OA, OB, OC đôi một ⊥, OA = a, OB = 2a, OC = 3a, OH ⊥ (ABC) (H ∈ (ABC))',
      R`\text{Tứ diện } OABC, OA, OB, OC \text{ đôi một vuông góc}, OA=a, OB=2a, OC=3a, OH \perp \left( ABC \right)`,
      'tứ diện oabc có oa, ob, oc đôi một vuông góc, oa = a, ob = 2a, oc = 3a, h là hình chiếu của o trên (abc)',
      'Tứ diện OABC: OA ⊥ OB, OB ⊥ OC, OC ⊥ OA; OA = a, OB = 2a, OC = 3a; H: hình chiếu của O lên (ABC)',
    ],
    pts: 'OABCH',
    checks: ['perp OA OB', 'perp OB OC', 'perp OC OA', 'ratio OB OA 2', 'ratio OC OA 3', 'fpl H O ABC', 'orth H ABC'],
  },
  {
    id: 'S11',
    from: 'lớp 11: chóp đáy hình thoi có góc 60°',
    forms: [
      'S.ABCD, đáy hình thoi cạnh a, ∠BAD = 60°, SA ⊥ (ABCD), SA = a, O = AC ∩ BD',
      R`S.ABCD, ABCD \text{ là hình thoi cạnh } a, \widehat{BAD}=60^{\circ}, SA \perp \left( ABCD \right), SA=a, AC \cap BD = O`,
      's.abcd có đáy abcd là hình thoi cạnh a, góc bad = 60 độ, sa vuông góc (abcd), sa = a, o là giao điểm của ac và bd',
      'S.ABCD; ABCD: h.thoi, AB = a, góc BAD = 60°; SA ⊥ (ABCD); SA = a; O = AC ∩ BD',
    ],
    pts: 'SABCDO',
    checks: ['rhom ABCD', 'ang BAD 60', 'pperp SA ABC', 'ratio SA AB 1', 'mid O AC', 'mid O BD', 'pperp BD SAC'],
  },
  {
    id: 'S12',
    from: 'lớp 11: chóp đáy hình thang vuông tại A và B',
    forms: [
      'S.ABCD, đáy hình thang vuông tại A, B, AB = BC = a, AD = 2a, SA ⊥ (ABCD), SA = a√2, I: tđ AD',
      R`S.ABCD, ABCD \text{ là hình thang vuông tại } A \text{ và } B, AB=BC=a, AD=2a, SA \perp \left( ABCD \right), SA=a\sqrt{2}, I \text{ là trung điểm } AD`,
      's.abcd có đáy abcd là hình thang vuông tại a và b, ab = bc = a, ad = 2a, sa vuông góc (abcd), sa = a√2, i là tđ ad',
      'S.ABCD; ABCD: htv tại A và B (AD // BC), AB = BC = a, AD = 2a; SA ⊥ (ABCD), SA = a√2; I: tđ AD',
    ],
    pts: 'SABCDI',
    checks: ['par AD BC', 'perp AB AD', 'eq AB BC', 'ratio AD BC 2', 'pperp SA ABC', 'ratio SA AB √2', 'mid I AD', '~perp CI AD', '~pperp CD SAC'],
  },
  {
    id: 'S13',
    from: 'lớp 11: chóp đáy tam giác đều, khoảng cách từ A tới (SBC)',
    forms: [
      'S.ABC, đáy ΔABC đều cạnh a, SA ⊥ (ABC), SA = 2a, M: tđ BC, AH ⊥ SM (H ∈ SM)',
      R`S.ABC, \triangle ABC \text{ đều cạnh } a, SA \perp \left( ABC \right), SA=2a, M \text{ là trung điểm } BC, AH \perp SM`,
      's.abc có đáy abc là tam giác đều cạnh a, sa vuông góc (abc), sa = 2a, m là tđ bc, ah vuông góc sm tại h',
      'S.ABC; ΔABC đều, AB = a; SA ⊥ (ABC); SA = 2a; M: tđ BC; H: hình chiếu của A trên SM. Tính d(A, (SBC))',
    ],
    pts: 'SABCMH',
    checks: ['eq AB BC CA', 'pperp SA ABC', 'ratio SA AB 2', 'mid M BC', 'foot H A SM', 'pperp AH SBC'],
  },
  {
    id: 'S14',
    from: 'lớp 11: chóp đều, khoảng cách từ tâm đáy tới mặt bên',
    forms: [
      'S.ABCD, đáy hv tâm O cạnh a, SO ⊥ (ABCD), SO = a, M: tđ CD, OH ⊥ SM (H ∈ SM)',
      R`S.ABCD, ABCD \text{ là hình vuông tâm } O \text{ cạnh } a, SO \perp \left( ABCD \right), SO=a, M \text{ là trung điểm } CD, OH \perp SM`,
      's.abcd có đáy abcd là hình vuông tâm o cạnh a, so vuông góc (abcd), so = a, m là tđ cd, oh vuông góc sm tại h',
      'S.ABCD; ABCD: hv cạnh a; O = AC ∩ BD; SO ⊥ (ABCD), SO = a; M: tđ CD; H: hình chiếu của O trên SM',
    ],
    pts: 'SABCDOMH',
    checks: ['sq ABCD', 'mid O AC', 'pperp SO ABC', 'ratio SO AB 1', 'eq SA SB SC SD', 'mid M CD', 'foot H O SM', 'pperp OH SCD'],
  },
  {
    id: 'S15',
    from: 'lớp 11: giao điểm của đường thẳng với mặt phẳng (thiết diện)',
    forms: [
      'S.ABCD, đáy hbh, M: tđ SA, N: tđ SC, (BMN) ∩ SD = P',
      R`S.ABCD, ABCD \text{ là hình bình hành}, M \text{ là trung điểm } SA, N \text{ là trung điểm } SC, SD \cap \left( BMN \right) = P`,
      's.abcd có đáy abcd là hbh, m là tđ sa, n là tđ sc, p là giao điểm của sd và mặt phẳng (bmn)',
      'S.ABCD; ABCD: hbh; M, N: tđ SA, SC; P = SD ∩ (BMN)',
    ],
    pts: 'SABCDMNP',
    checks: ['para ABCD', 'mid M SA', 'mid N SC', 'par MN AC', 'inpl P BMN', 'on P SD', 'ratio SD SP 3'],
  },
  {
    id: 'S16',
    from: 'lớp 11: giao tuyến của hai mặt bên đối nhau',
    forms: [
      'S.ABCD, đáy hbh, O = AC ∩ BD, (SAC) ∩ (SBD) = SO, (SAB) ∩ (SCD) = d',
      R`S.ABCD, ABCD \text{ là hình bình hành}, AC \cap BD = O, \left( SAB \right) \cap \left( SCD \right) = d`,
      's.abcd có đáy abcd là hbh, o là giao điểm của ac và bd, tìm giao tuyến của (sab) và (scd)',
      'S.ABCD; ABCD: hbh; O = AC ∩ BD; d = (SAB) ∩ (SCD)',
    ],
    pts: 'SABCDO',
    checks: ['para ABCD', 'mid O AC', 'mid O BD', 'par #d1#d2 AB', 'on S #d1#d2'],
  },
  {
    id: 'S17',
    from: 'lớp 11: lăng trụ xiên, hình chiếu của đỉnh là trung điểm cạnh đáy',
    forms: [
      "lăng trụ ABC.A'B'C', ΔABC đều cạnh a, A'H ⊥ (ABC), H: tđ BC, AA' = 2a",
      R`\text{Lăng trụ } ABC.A^{\prime}B^{\prime}C^{\prime}, \triangle ABC \text{ đều cạnh } a, \text{ hình chiếu của } A^{\prime} \text{ lên } \left( ABC \right) \text{ là trung điểm } H \text{ của } BC, AA^{\prime}=2a`,
      "lăng trụ abc.a'b'c' có đáy abc là tam giác đều cạnh a, hình chiếu của a' lên (abc) là trung điểm h của bc, aa' = 2a",
      "LT ABC.A'B'C'; ΔABC đều cạnh a; H: tđ BC; A'H ⊥ (ABC); AA' = 2a",
    ],
    pts: "ABCA'B'C'H",
    checks: ['eq AB BC CA', 'mid H BC', "pperp A'H ABC", "ratio AA' AB 2", "para ABB'A'", "para ACC'A'"],
  },
  {
    id: 'S18',
    from: 'lớp 12: mặt bên là tam giác đều nằm trong mặt phẳng vuông góc với đáy',
    forms: [
      'S.ABCD, ABCD: hv cạnh a, ΔSAB đều, (SAB) ⊥ (ABCD), H: tđ AB',
      R`S.ABCD, ABCD \text{ là hình vuông cạnh } a, \triangle SAB \text{ đều}, \left( SAB \right) \perp \left( ABCD \right), H \text{ là trung điểm } AB`,
      's.abcd có đáy abcd là hình vuông cạnh a, tam giác sab đều và nằm trong mặt phẳng vuông góc với đáy, h là tđ ab',
      'S.ABCD; đáy: hv cạnh a; mặt bên SAB là tam giác đều, (SAB) ⊥ đáy; H: tđ AB',
    ],
    pts: 'SABCDH',
    checks: ['sq ABCD', 'eq SA SB AB', 'plperp SAB ABC', 'mid H AB', 'pperp SH ABC'],
  },
  {
    id: 'S19',
    from: 'lớp 11: góc giữa cạnh bên và đáy cho trước',
    forms: [
      'S.ABCD, ABCD: hv cạnh a, SA ⊥ (ABCD), (SC, (ABCD)) = 60°',
      R`S.ABCD, ABCD \text{ là hình vuông cạnh } a, SA \perp \left( ABCD \right), \text{ góc giữa } SC \text{ và } \left( ABCD \right) \text{ bằng } 60^{\circ}`,
      's.abcd có đáy abcd là hình vuông cạnh a, sa vuông góc (abcd), góc giữa sc và mặt phẳng đáy bằng 60 độ',
      'S.ABCD; đáy: hv cạnh a; SA ⊥ (ABCD); góc giữa SC và (ABCD) = 60°',
    ],
    pts: 'SABCD',
    checks: ['sq ABCD', 'pperp SA ABC', 'angLP SC ABC 60', 'ratio SA AB √6'],
  },
  {
    id: 'S20',
    from: 'lớp 11: hình hộp, điểm chia cạnh theo tỉ số',
    forms: [
      "hình hộp ABCD.A'B'C'D', M ∈ AA': AM = 2MA', N: tđ CC'",
      R`\text{Hình hộp } ABCD.A^{\prime}B^{\prime}C^{\prime}D^{\prime}, M \in AA^{\prime} \text{ sao cho } AM = 2MA^{\prime}, N \text{ là trung điểm } CC^{\prime}`,
      "hình hộp abcd.a'b'c'd', m thuộc aa' sao cho am = 2ma', n là tđ cc'",
      "Hình hộp ABCD.A'B'C'D'; M ∈ AA', AM = 2MA'; N: tđ CC'",
    ],
    pts: "ABCDA'B'C'D'MN",
    checks: ['para ABCD', "para ABB'A'", "para ADD'A'", "in M AA'", "ratio AM MA' 2", "mid N CC'"],
  },
  {
    id: 'S21',
    from: 'lớp 11: chóp tam giác đều, trọng tâm đáy',
    forms: [
      'S.ABC đều, AB = a, SA = 2a, G: trọng tâm ΔABC, M: tđ BC',
      'chóp tam giác đều S.ABC, cạnh đáy a, cạnh bên 2a; G: trọng tâm ΔABC; M: tđ BC',
      R`\text{Hình chóp tam giác đều } S.ABC, AB=a, SA=2a, G \text{ là trọng tâm } \triangle ABC, M \text{ là trung điểm } BC`,
      'hình chóp tam giác đều s.abc có cạnh đáy bằng a, cạnh bên bằng 2a, g là trọng tâm tam giác abc, m là tđ bc',
    ],
    pts: 'SABCGM',
    checks: ['eq AB BC CA', 'eq SA SB SC', 'ratio SA AB 2', 'cen G ABC', 'pperp SG ABC', 'mid M BC', 'col A G M'],
  },
  {
    id: 'S22',
    from: 'lớp 11: tứ diện đều, đường cao',
    forms: [
      'tứ diện đều ABCD cạnh a, G: trọng tâm ΔBCD, M: tđ CD',
      R`\text{Tứ diện đều } ABCD \text{ cạnh } a, G \text{ là trọng tâm } \triangle BCD, M \text{ là trung điểm } CD`,
      'tứ diện đều abcd cạnh a, g là trọng tâm tam giác bcd, m là tđ cd',
      'Tứ diện đều ABCD, AB = a; G: trọng tâm ΔBCD; M: tđ CD',
    ],
    pts: 'ABCDGM',
    checks: ['eq AB AC AD BC CD DB', 'cen G BCD', 'pperp AG BCD', 'mid M CD', 'col B G M'],
  },
  {
    id: 'S23',
    from: 'lớp 12: lập phương, khoảng cách và góc giữa đường chéo và mặt',
    forms: [
      "lập phương ABCD.A'B'C'D' cạnh a, AC' ∩ (A'BD) = G",
      R`\text{Hình lập phương } ABCD.A^{\prime}B^{\prime}C^{\prime}D^{\prime} \text{ cạnh } a, AC^{\prime} \cap \left( A^{\prime}BD \right) = G`,
      "hình lập phương abcd.a'b'c'd' cạnh a, g là giao điểm của ac' và mặt phẳng (a'bd)",
      "HLP ABCD.A'B'C'D' cạnh a; G = AC' ∩ (A'BD)",
    ],
    pts: "ABCDA'B'C'D'G",
    checks: ['sq ABCD', "sq ABB'A'", "inpl G A'BD", "on G AC'", "pperp AC' A'BD", "cen G A'BD", "ratio GC' AG 2"],
  },
];

describe('đề hình không gian viết bằng kí hiệu: đủ điểm, đúng số liệu và quan hệ, giữ khi kéo', () => {
  for (const c of SOLIDS) {
    c.forms.forEach((form, i) => {
      it(`${c.id}.${i + 1} ${form.replace(/\s+/g, ' ').slice(0, 70)}`, () => {
        expect(judge(c, form), `${c.id} (${c.from})\n${form}`).toEqual([]);
      });
    });
  }
});
