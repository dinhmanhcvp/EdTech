import {describe, expect, it} from 'vitest';
import {draw, drawSources, judge, shownNames, check, type SymbolCase} from './geoSymbolChecks';

/**
 * ĐỀ HÌNH PHẲNG VIẾT BẰNG KÍ HIỆU, như giáo viên tóm tắt đề lên bảng (không phải câu văn đầy đủ).
 * Nguồn: câu hình (Câu IV) đề thi vào 10 Hà Nội / TP.HCM / chuyên, HSG lớp 9, hình Oxy lớp 10. Mỗi đề viết theo NHIỀU kiểu:
 *   (1) kí hiệu Unicode (△ ⊥ ∥ // ∩ ∈ ∉ ∠ Â ⌢ ⇒ → (O; R), "M: tđ BC", "AM: trung tuyến", khối GT/KL, gạch đầu dòng, đánh số);
 *   (2) LaTeX do bộ nhận dạng chữ viết tay trả về (\triangle, \perp, \parallel, \cap, \in, \widehat{…}=90^{\circ}, \left( O;R \right), \text{…}, \\);
 *   (3) viết tắt / không dấu / chữ thường (tg abc vuong tai a, đtr, tt, tđ, pg, đcao, đk, nt, hbh, hcn, hv, đx…).
 * Mọi cách viết đi qua ĐÚNG hàm bảng gọi (parseRichestGeometry) và phải: đủ điểm, không thừa điểm, không nhập điểm, không báo bỏ qua,
 * mọi quan hệ của đề đúng BẰNG SỐ trên hình, và các quan hệ dựng hình còn đúng sau khi kéo từng điểm gốc / trượt điểm trên cạnh.
 */
const R = String.raw;
export const PLANE: SymbolCase[] = [
  {
    id: 'P01',
    from: 'vào 10 Hà Nội: ba đường cao, trực tâm, đường tròn ngoại tiếp',
    forms: [
      '△ABC nhọn nt (O). AD ⊥ BC, BE ⊥ AC, CF ⊥ AB (D ∈ BC, E ∈ AC, F ∈ AB). AD ∩ BE = H',
      R`\triangle ABC \text{ nhọn nội tiếp } \left( O \right). AD \perp BC, BE \perp AC, CF \perp AB. AD \cap BE = \{H\}`,
      'tg abc nhọn nt (o), 3 đcao ad, be, cf cắt nhau tại h',
      'GT: ΔABC nhọn, nt (O)\nAD, BE, CF: đường cao\nAD ∩ BE ∩ CF = {H}\nKL: BCEF nt',
      '∆ABC nhọn, nội tiếp (O); đcao AD, BE, CF; H: trực tâm',
    ],
    pts: 'ABCDEFHO',
    checks: ['acute ABC', 'onc O A B C', 'foot D A BC', 'foot E B AC', 'foot F C AB', 'x H AD BE', 'col C H F', 'orth H ABC'],
  },
  {
    id: 'P02',
    from: 'lớp 9: tam giác vuông 3–4–5, đường cao, trung tuyến',
    forms: [
      'ΔABC, Â = 90°, AB = 3, AC = 4, AH ⊥ BC (H ∈ BC), AM: trung tuyến',
      R`\Delta ABC, \widehat{A}=90^{\circ}, AB=3, AC=4, AH \perp BC, M \text{ là trung điểm } BC`,
      'tg abc vuong tai a, ab = 3, ac = 4, đcao ah, ttuyến am',
      '△ABC vuông ở A; AB = 3; AC = 4; AH: đcao; M: tđ BC',
      'ΔABC: ∠BAC = 90°, AB = 3cm, AC = 4cm\nAH ⊥ BC tại H\nM ∈ BC: MB = MC',
    ],
    pts: 'ABCHM',
    checks: ['perp AB AC', 'len AB 3', 'len AC 4', 'len BC 5', 'foot H A BC', 'mid M BC'],
  },
  {
    id: 'P03',
    from: 'vào 10: hai tiếp tuyến kẻ từ điểm ngoài',
    forms: [
      '(O; R), M nằm ngoài (O). MA, MB: tt (A, B: tiếp điểm). MO ∩ AB = H',
      'Cho (O;R), M ∉ (O). Kẻ tt MA, MB (A, B ∈ (O)). H = MO ∩ AB',
      R`\left( O;R \right), M \text{ nằm ngoài } \left( O \right), MA, MB \text{ là tiếp tuyến}, OM \cap AB = H`,
      'đtr (O), điểm M ngoài đtr, kẻ 2 tt MA, MB, OM cắt AB tại H',
      'GT: (O; R); M ngoài (O); MA, MB là 2 tt của (O) (A, B là tiếp điểm); OM ∩ AB = {H}\nKL: OM ⊥ AB; OH.OM = R²',
    ],
    pts: 'OMABH',
    checks: ['out M O', 'tan MA O', 'tan MB O', 'x H MO AB', 'perp MO AB', 'mid H AB', 'eq MA MB'],
  },
  {
    id: 'P04',
    from: 'vào 10: tiếp tuyến + cát tuyến',
    forms: [
      '(O), M ngoài (O), tt MA (A: tiếp điểm), cát tuyến MBC (MB < MC), I: tđ BC, AH ⊥ MO (H ∈ MO)',
      R`\left( O \right), M \text{ nằm ngoài } \left( O \right), \text{tiếp tuyến } MA, \text{cát tuyến } MBC, I \text{ là trung điểm } BC, AH \perp MO`,
      'đtr (o), m ngoài (o), tt ma, cát tuyến mbc, i là tđ bc, ah vuông góc mo',
      '(O); M nằm ngoài (O)\nMA: tiếp tuyến (A ∈ (O))\nMBC: cát tuyến (B nằm giữa M, C)\nI: trung điểm BC\nAH ⊥ OM tại H',
    ],
    pts: 'OMABCIH',
    checks: ['out M O', 'tan MA O', 'col M B C', 'onc O A B C', 'lt MB MC', 'mid I BC', 'perp OI BC', 'foot H A MO'],
  },
  {
    id: 'P05',
    from: 'vào 10: nửa đường tròn, hai tia tiếp tuyến Ax, By',
    forms: [
      'Nửa (O), đk AB. Ax, By: tt. M ∈ nửa (O). tt tại M cắt Ax, By tại C, D',
      'nửa đtr (O) đk AB, 2 tt Ax, By, M ∈ nửa đtr, tt tại M cắt Ax tại C, cắt By tại D',
      R`\text{Nửa đường tròn } \left( O \right) \text{ đường kính } AB, \text{ tiếp tuyến } Ax, By. M \in \left( O \right). \text{ Tiếp tuyến tại } M \text{ cắt } Ax, By \text{ lần lượt tại } C, D`,
      'GT: nửa (O; R), AB = 2R; Ax ⊥ AB, By ⊥ AB (Ax, By là tt); M ∈ nửa (O); tt tại M cắt Ax, By lần lượt ở C, D\nKL: ∠COD = 90°; CD = AC + BD',
    ],
    pts: 'OABMCD',
    checks: ['mid O AB', 'onc O A B M', 'perp CA AB', 'perp DB AB', 'perp OM CD', 'col C M D', 'eq CA CM', 'eq DB DM', 'ang COD 90'],
  },
  {
    id: 'P06',
    from: 'vào 10: đường kính, tiếp tuyến tại hai điểm',
    forms: [
      '(O), đk AB, C ∈ (O), CH ⊥ AB, tt tại C cắt tt tại A ở D',
      '(O; R), AB: đk, C ∈ (O) (C ≠ A, B), CH ⊥ AB (H ∈ AB), tt tại C ∩ tt tại A = D',
      R`\left( O \right) \text{ đường kính } AB, C \in \left( O \right), CH \perp AB, \text{ tiếp tuyến tại } C \text{ cắt tiếp tuyến tại } A \text{ ở } D`,
      'đtr (o) đk ab, c thuộc (o), ch vuông góc ab, tt tại c cắt tt tại a ở d',
    ],
    pts: 'OABCHD',
    checks: ['mid O AB', 'onc O A B C', 'foot H C AB', 'perp DC OC', 'perp DA OA', 'eq DA DC', 'ang ACB 90'],
  },
  {
    id: 'P07',
    from: 'HSG 9: tứ giác nội tiếp, giao hai đường chéo và hai cặp cạnh đối',
    forms: [
      'tứ giác ABCD nt (O), AC ∩ BD = I, AB ∩ CD = E, AD ∩ BC = F',
      'ABCD nt (O); AC ∩ BD = {I}; E = AB ∩ CD; F = AD ∩ BC',
      R`\text{Tứ giác } ABCD \text{ nội tiếp } \left( O \right), AC \cap BD = I, AB \cap CD = E, AD \cap BC = F`,
      'tứ giác abcd nt (o), ac cắt bd tại i, ab cắt cd tại e, ad cắt bc tại f',
    ],
    pts: 'ABCDOIEF',
    checks: ['onc O A B C D', 'x I AC BD', 'x E AB CD', 'x F AD BC'],
  },
  {
    id: 'P08',
    from: 'lớp 8: hình bình hành, trung điểm, đường chéo chia ba',
    forms: [
      'hbh ABCD, AC ∩ BD = O, M: tđ AB, N: tđ CD, BD ∩ AN = E, BD ∩ CM = F',
      'ABCD: hbh; O = AC ∩ BD; M, N: tđ AB, CD; AN ∩ BD = E; CM ∩ BD = F',
      R`\text{Hình bình hành } ABCD, AC \cap BD = O, M \text{ là trung điểm } AB, N \text{ là trung điểm } CD, BD \cap AN = E, BD \cap CM = F`,
      'hbh abcd, ac cắt bd tại o, m là tđ ab, n là tđ cd, bd cắt an tại e, bd cắt cm tại f',
    ],
    pts: 'ABCDOMNEF',
    checks: ['para ABCD', 'mid O AC', 'mid O BD', 'mid M AB', 'mid N CD', 'x E BD AN', 'x F BD CM', 'eq DE EF FB'],
  },
  {
    id: 'P09',
    from: 'lớp 9: tam giác vuông, hình chiếu của chân đường cao',
    forms: [
      'ΔABC vuông tại A, AH ⊥ BC, HD ⊥ AB, HE ⊥ AC (D ∈ AB, E ∈ AC), M: tđ BC',
      R`\triangle ABC \text{ vuông tại } A, AH \perp BC, HD \perp AB, HE \perp AC, M \text{ là trung điểm } BC`,
      'tg abc vuông tại a, đcao ah, d, e là hình chiếu của h trên ab, ac, m là tđ bc',
      'ΔABC (Â = 90°) → AH ⊥ BC → HD ⊥ AB, HE ⊥ AC → M: tđ BC',
    ],
    pts: 'ABCHDEM',
    checks: ['perp AB AC', 'foot H A BC', 'foot D H AB', 'foot E H AC', 'mid M BC', 'perp AM DE', 'eq AH DE'],
  },
  {
    id: 'P10',
    from: 'vào 10: đường tròn đường kính BC cắt hai cạnh',
    forms: [
      'ΔABC nhọn, (O) đk BC cắt AB, AC tại F, E. BE ∩ CF = H, AH ∩ BC = D',
      R`\triangle ABC \text{ nhọn}, \left( O \right) \text{ đường kính } BC \text{ cắt } AB, AC \text{ lần lượt tại } F, E. BE \cap CF = H, AH \cap BC = D`,
      'tg abc nhọn, đtr (o) đk bc cắt ab, ac lần lượt tại f, e, be cắt cf tại h, ah cắt bc tại d',
      '△ABC nhọn; (O; BC/2) cắt AB tại F, cắt AC tại E; H = BE ∩ CF; D = AH ∩ BC',
    ],
    pts: 'ABCOFEHD',
    checks: ['mid O BC', 'onc O B C E F', 'in F AB', 'in E AC', 'perp BE AC', 'perp CF AB', 'x H BE CF', 'x D AH BC', 'perp AD BC'],
  },
  {
    id: 'P11',
    from: 'lớp 9: đường tròn nội tiếp và ba tiếp điểm',
    forms: [
      'ΔABC, (I) nt ΔABC, tiếp xúc BC, CA, AB tại D, E, F',
      'ΔABC, đtnt (I) tiếp xúc BC, CA, AB lần lượt tại D, E, F',
      R`\triangle ABC, \left( I \right) \text{ nội tiếp } \triangle ABC \text{ tiếp xúc } BC, CA, AB \text{ lần lượt tại } D, E, F`,
      'tg abc, đường tròn (i) nội tiếp tam giác abc tiếp xúc với bc, ca, ab lần lượt tại d, e, f',
    ],
    pts: 'ABCIDEF',
    checks: ['inc I ABC', 'foot D I BC', 'foot E I CA', 'foot F I AB', 'onc I D E F', 'eq AE AF', 'eq BD BF'],
  },
  {
    id: 'P12',
    from: 'vào 10 chuyên: trực tâm, đối xứng qua trung điểm và qua cạnh',
    forms: [
      'ΔABC nhọn, trực tâm H, M: tđ BC, K đối xứng H qua M, N đx H qua BC',
      R`\triangle ABC \text{ nhọn có trực tâm } H, M \text{ là trung điểm } BC, K \text{ đối xứng với } H \text{ qua } M, N \text{ đối xứng với } H \text{ qua } BC`,
      'tg abc nhọn, h là trực tâm, m là tđ bc, k đối xứng h qua m, n đối xứng h qua bc',
      'ΔABC nhọn; H: trực tâm; M: tđ BC; K: đx của H qua M; N: đx của H qua BC',
    ],
    pts: 'ABCHMKN',
    checks: ['acute ABC', 'orth H ABC', 'mid M BC', 'mid M HK', 'refl N H BC', 'para BHCK', 'perp KB AB'],
  },
  {
    id: 'P13',
    from: 'HSG 9: hình vuông, góc 45°',
    forms: [
      'hv ABCD, M ∈ BC, N ∈ CD: ∠MAN = 45°, BD ∩ AM = P, BD ∩ AN = Q',
      R`\text{Hình vuông } ABCD, M \in BC, N \in CD \text{ sao cho } \widehat{MAN}=45^{\circ}, BD \cap AM = P, BD \cap AN = Q`,
      'hv abcd, m thuộc bc, n thuộc cd sao cho góc man = 45 độ, bd cắt am tại p, bd cắt an tại q',
      'ABCD: hv; M ∈ BC; N ∈ CD sao cho góc MAN = 45°; P = BD ∩ AM; Q = BD ∩ AN',
    ],
    pts: 'ABCDMNPQ',
    checks: ['sq ABCD', 'in M BC', 'in N CD', 'ang MAN 45', 'x P BD AM', 'x Q BD AN'],
  },
  {
    id: 'P14',
    from: 'HSG 9: tam giác cân, trung điểm của đoạn vuông góc',
    forms: [
      'ΔABC cân tại A, M: tđ BC, MH ⊥ AC (H ∈ AC), O: tđ MH',
      'ΔABC, AB = AC, M: tđ BC, MH ⊥ AC tại H, O: tđ MH',
      R`\triangle ABC \text{ cân tại } A, M \text{ là trung điểm } BC, MH \perp AC, O \text{ là trung điểm } MH`,
      'tg abc cân tại a, m là tđ bc, mh vuông góc ac tại h, o là tđ mh',
    ],
    pts: 'ABCMHO',
    checks: ['eq AB AC', 'mid M BC', 'foot H M AC', 'mid O MH', 'perp AO BH'],
  },
  {
    id: 'P15',
    from: 'vào 10 Hà Nội: hai đường cao, đường kính AK, hình bình hành BHCK',
    forms: [
      'ΔABC nhọn nt (O; R), BD ⊥ AC, CE ⊥ AB (D ∈ AC, E ∈ AB), BD ∩ CE = H, AO ∩ (O) = K, M: tđ BC',
      'ΔABC nhọn nt (O;R); đcao BD, CE cắt nhau tại H; AK: đk; M: tđ BC',
      R`\triangle ABC \text{ nhọn nội tiếp } \left( O;R \right), BD \perp AC, CE \perp AB, BD \cap CE = H, \text{ đường kính } AK, M \text{ là trung điểm } BC`,
      'tg abc nhọn nt (o), 2 đcao bd, ce cắt nhau tại h, kẻ đk ak, m là tđ bc',
    ],
    pts: 'ABCODEHKM',
    checks: ['onc O A B C K', 'mid O AK', 'foot D B AC', 'foot E C AB', 'x H BD CE', 'mid M BC', 'mid M HK', 'para BHCK'],
  },
  {
    id: 'P16',
    from: 'vào 10: phân giác cắt đường tròn ngoại tiếp',
    forms: [
      'ΔABC nt (O), pg AD (D ∈ BC), AD ∩ (O) = M',
      'ΔABC nt (O); pg góc BAC cắt BC tại D, cắt (O) tại M',
      R`\triangle ABC \text{ nội tiếp } \left( O \right), \text{ tia phân giác góc } BAC \text{ cắt } BC \text{ tại } D \text{ và cắt đường tròn } \left( O \right) \text{ tại } M`,
      'tg abc nt (o), tia pg góc bac cắt bc tại d và cắt đường tròn (o) tại m',
    ],
    pts: 'ABCODM',
    checks: ['onc O A B C M', 'in D BC', 'eqang BAD DAC', 'col A D M', 'perp OM BC', 'eq MB MC'],
  },
  {
    id: 'P17',
    from: 'vào 10: hai đường kính vuông góc',
    forms: [
      '(O; R), 2 đk AB ⊥ CD. M ∈ OA, CM ∩ (O) = N',
      '(O;R), đk AB, đk CD, AB ⊥ CD, M ∈ đoạn OA, CM cắt (O) tại N',
      R`\left( O;R \right), \text{ hai đường kính } AB \text{ và } CD \text{ vuông góc với nhau}, M \in OA, CM \text{ cắt } \left( O \right) \text{ tại } N`,
      'đtr (o), hai đường kính ab và cd vuông góc, m thuộc oa, cm cắt (o) tại n',
    ],
    pts: 'OABCDMN',
    checks: ['mid O AB', 'mid O CD', 'perp AB CD', 'onc O A B C D N', 'in M OA', 'col C M N'],
  },
  {
    id: 'P18',
    from: 'lớp 8: hình thang, đường trung bình',
    forms: [
      'ht ABCD (AB // CD), M: tđ AD, N: tđ BC, MN ∩ BD = I, MN ∩ AC = K',
      'hình thang ABCD, AB ∥ CD; M, N: tđ AD, BC; MN ∩ BD = I; MN ∩ AC = K',
      R`\text{Hình thang } ABCD \left( AB \parallel CD \right), M \text{ là trung điểm } AD, N \text{ là trung điểm } BC, MN \cap BD = I, MN \cap AC = K`,
      'hình thang abcd (ab // cd), m, n lần lượt là tđ ad, bc, mn cắt bd tại i, mn cắt ac tại k',
    ],
    pts: 'ABCDMNIK',
    checks: ['par AB CD', 'mid M AD', 'mid N BC', 'par MN AB', 'x I MN BD', 'mid I BD', 'x K MN AC', 'mid K AC'],
  },
  {
    id: 'P19',
    from: 'lớp 8: trọng tâm, đối xứng qua trung điểm',
    forms: [
      'ΔABC, trung tuyến AM, BN, AM ∩ BN = G, D đx G qua M',
      'ΔABC; M: tđ BC; N: tđ AC; G = AM ∩ BN; D: đx của G qua M',
      R`\triangle ABC, M \text{ là trung điểm } BC, N \text{ là trung điểm } AC, AM \cap BN = G, D \text{ đối xứng với } G \text{ qua } M`,
      'tg abc, các đường trung tuyến am, bn cắt nhau tại g, d đối xứng g qua m',
    ],
    pts: 'ABCMNGD',
    checks: ['mid M BC', 'mid N AC', 'cen G ABC', 'mid M GD', 'para BGCD', 'eq AG GD'],
  },
  {
    id: 'P20',
    from: 'HSG 8: hình chữ nhật, vuông góc BM ⊥ MN',
    forms: [
      'hcn ABCD, BH ⊥ AC (H ∈ AC), M: tđ AH, N: tđ CD, K: tđ BH',
      'ABCD: hcn; BH ⊥ AC tại H; M, N, K: tđ AH, CD, BH',
      R`\text{Hình chữ nhật } ABCD, BH \perp AC, M \text{ là trung điểm } AH, N \text{ là trung điểm } CD, K \text{ là trung điểm } BH`,
      'hcn abcd, bh vuông góc ac tại h, m là tđ ah, n là tđ cd, k là tđ bh',
    ],
    pts: 'ABCDHMNK',
    checks: ['rect ABCD', 'foot H B AC', 'mid M AH', 'mid N CD', 'mid K BH', 'par MK AB', 'perp BM MN'],
  },
  {
    id: 'P21',
    from: 'vào 10: tam giác đều nội tiếp, điểm trên cung nhỏ',
    forms: [
      'ΔABC đều nt (O), M ∈ cung nhỏ BC, D ∈ MA: MD = MB',
      'ΔABC đều nt (O); M ∈ ⌢BC nhỏ; D ∈ đoạn MA sao cho MD = MB',
      R`\triangle ABC \text{ đều nội tiếp } \left( O \right), M \text{ thuộc cung nhỏ } BC, D \in MA \text{ sao cho } MD = MB`,
      'tg abc đều nt (o), trên cung nhỏ bc lấy điểm m, trên đoạn ma lấy điểm d sao cho md = mb',
    ],
    pts: 'ABCOMD',
    checks: ['eq AB BC CA', 'onc O A B C M', 'in D MA', 'eq MD MB', 'eq MB BD'],
  },
  {
    id: 'P22',
    from: 'lớp 8: phân giác, hai đường song song tạo hình thoi',
    forms: [
      'ΔABC (AB < AC), pg AD (D ∈ BC). DE // AB (E ∈ AC), DF // AC (F ∈ AB)',
      'ΔABC, AB < AC; AD: pg; DE ∥ AB, E ∈ AC; DF ∥ AC, F ∈ AB',
      R`\triangle ABC \left( AB<AC \right), \text{ phân giác } AD. DE \parallel AB \left( E \in AC \right), DF \parallel AC \left( F \in AB \right)`,
      'tg abc có ab < ac, pg ad, qua d kẻ đường thẳng song song với ab cắt ac tại e, kẻ đường thẳng song song với ac cắt ab tại f',
    ],
    pts: 'ABCDEF',
    checks: ['lt AB AC', 'in D BC', 'eqang BAD DAC', 'par DE AB', 'in E AC', 'par DF AC', 'in F AB', 'eq AE ED DF FA'],
  },
  {
    id: 'P23',
    from: 'vào 10 Hà Nội: dây vuông góc đường kính tại trung điểm bán kính',
    forms: [
      '(O), đk AB = 2R, C: tđ OA, dây MN ⊥ AB tại C, K ∈ cung nhỏ BM, AK ∩ MN = H',
      '(O; R), AB: đk; C: tđ OA; MN ⊥ AB tại C (M, N ∈ (O)); K ∈ ⌢BM nhỏ; H = AK ∩ MN',
      R`\left( O \right) \text{ đường kính } AB=2R, C \text{ là trung điểm } OA, \text{ dây } MN \perp AB \text{ tại } C, K \text{ thuộc cung nhỏ } BM, AK \cap MN = H`,
      'đtr (o) đk ab, c là tđ oa, qua c kẻ dây mn vuông góc ab, k thuộc cung nhỏ bm, ak cắt mn tại h',
    ],
    pts: 'OABCMNKH',
    checks: ['mid O AB', 'mid C OA', 'mid C MN', 'perp MN AB', 'onc O A B M N K', 'x H AK MN'],
  },
  {
    id: 'P24',
    from: 'vào 10: tam giác vuông, đường tròn đường kính cạnh góc vuông',
    forms: [
      'ΔABC vuông tại A (AB < AC), (O) đk AC cắt BC tại D, E: tđ AB',
      'ΔABC, Â = 90°, AB < AC; (O; AC/2) ∩ BC = D; E: tđ AB',
      R`\triangle ABC \text{ vuông tại } A \left( AB<AC \right), \text{ đường tròn } \left( O \right) \text{ đường kính } AC \text{ cắt } BC \text{ tại } D, E \text{ là trung điểm } AB`,
      'tg abc vuông tại a (ab < ac), vẽ đtr (o) đk ac cắt bc tại d, e là tđ ab',
    ],
    pts: 'ABCODE',
    checks: ['perp AB AC', 'lt AB AC', 'mid O AC', 'onc O A C D', 'in D BC', 'perp AD BC', 'mid E AB', 'perp ED OD'],
  },
  {
    id: 'P25',
    from: 'vào 10: đường tròn tâm A bán kính AH, hai tiếp tuyến từ B, C',
    forms: [
      'ΔABC vuông tại A, đcao AH, (A; AH), tt BM, CN (M, N: tiếp điểm, ≠ H)',
      'ΔABC, Â = 90°, AH ⊥ BC; đtr (A; AH); BM, CN: tt của (A) (M, N ≠ H)',
      R`\triangle ABC \text{ vuông tại } A, \text{ đường cao } AH, \text{ đường tròn tâm } A \text{ bán kính } AH, \text{ tiếp tuyến } BM, CN \left( M, N \text{ là tiếp điểm khác } H \right)`,
      'tg abc vuông tại a, đcao ah, vẽ đường tròn tâm a bán kính ah, từ b kẻ tiếp tuyến bm, từ c kẻ tiếp tuyến cn (m, n là tiếp điểm khác h)',
    ],
    pts: 'ABCHMN',
    checks: ['perp AB AC', 'foot H A BC', 'eq AH AM AN', 'perp BM AM', 'perp CN AN', 'col M A N', 'eq BM BH', 'eq CN CH'],
  },
  {
    id: 'P26',
    from: 'lớp 10 Oxy: tam giác theo tọa độ',
    forms: [
      'Oxy: A(1; 2), B(4; 6), C(-2; 3). M: tđ BC, G: trọng tâm ΔABC',
      'Trong mp Oxy cho ΔABC: A(1;2), B(4;6), C(−2;3); M là tđ BC; G là trọng tâm',
      R`\triangle ABC: A\left( 1;2 \right), B\left( 4;6 \right), C\left( -2;3 \right), M \text{ là trung điểm } BC, G \text{ là trọng tâm } \triangle ABC`,
      'tam giác abc có a(1;2), b(4;6), c(-2;3), m là tđ bc, g là trọng tâm tam giác abc',
    ],
    pts: 'ABCMG',
    checks: ['at A 1 2', 'at B 4 6', 'at C -2 3', 'len AB 5', 'mid M BC', 'cen G ABC'],
    noDrag: true,
  },
  {
    id: 'P27',
    from: 'lớp 9: hình thoi có góc 60°',
    forms: [
      'hình thoi ABCD, ∠BAD = 60°, AC ∩ BD = O, OH ⊥ AB (H ∈ AB)',
      'h.thoi ABCD, Â = 60°, O = AC ∩ BD, OH ⊥ AB tại H',
      R`\text{Hình thoi } ABCD, \widehat{BAD}=60^{\circ}, AC \cap BD = O, OH \perp AB`,
      'hình thoi abcd có góc bad = 60 độ, ac cắt bd tại o, oh vuông góc ab tại h',
    ],
    pts: 'ABCDOH',
    checks: ['rhom ABCD', 'ang BAD 60', 'mid O AC', 'mid O BD', 'perp AC BD', 'foot H O AB'],
  },
  {
    id: 'P28',
    from: 'lớp 7: đường trung trực',
    forms: [
      'ΔABC (AB < AC), trung trực BC cắt AC tại D, M: tđ BC',
      'ΔABC, AB < AC; M: tđ BC; đường trung trực của BC cắt AC tại D',
      R`\triangle ABC \left( AB<AC \right), M \text{ là trung điểm } BC, \text{ đường trung trực của } BC \text{ cắt } AC \text{ tại } D`,
      'tg abc có ab < ac, m là tđ bc, đường trung trực của bc cắt ac tại d',
    ],
    pts: 'ABCDM',
    checks: ['lt AB AC', 'mid M BC', 'on D AC', 'eq DB DC', 'perp DM BC'],
  },
  {
    id: 'P29',
    from: 'lớp 8: đường trung bình của tam giác (có kết luận sau mũi tên)',
    forms: [
      'ΔABC, M, N: tđ AB, AC ⇒ MN // BC, MN = BC/2',
      'ΔABC; M: tđ AB; N: tđ AC → MN ∥ BC',
      R`\triangle ABC, M \text{ là trung điểm } AB, N \text{ là trung điểm } AC \Rightarrow MN \parallel BC, MN = \frac{BC}{2}`,
      'tg abc, m, n lần lượt là tđ ab, ac. cm: mn // bc',
    ],
    pts: 'ABCMN',
    checks: ['mid M AB', 'mid N AC', 'par MN BC', 'ratio BC MN 2'],
  },
  {
    id: 'P30',
    from: 'lớp 9: số đo hai góc và một cạnh, đường cao, phân giác',
    forms: [
      'ΔABC: ∠B = 60°, ∠C = 45°, BC = 6, đcao AH, pg BD',
      'ΔABC có B̂ = 60°, Ĉ = 45°, BC = 6cm; AH ⊥ BC (H ∈ BC); BD: pg (D ∈ AC)',
      R`\triangle ABC, \widehat{B}=60^{\circ}, \widehat{C}=45^{\circ}, BC=6, \text{ đường cao } AH, \text{ phân giác } BD`,
      'tg abc có góc b = 60 độ, góc c = 45 độ, bc = 6, đcao ah, pg bd',
    ],
    pts: 'ABCHD',
    checks: ['ang ABC 60', 'ang ACB 45', 'len BC 6', 'foot H A BC', 'in D AC', 'eqang ABD DBC'],
  },
  {
    id: 'P31',
    from: 'lớp 9: dây cung và khoảng cách từ tâm',
    forms: [
      '(O; 5), dây AB = 8, OH ⊥ AB (H ∈ AB)',
      '(O; 5cm); AB: dây, AB = 8cm; OH ⊥ AB tại H',
      R`\left( O;5 \right), \text{ dây } AB=8, OH \perp AB`,
      'đtr (o; 5), dây ab = 8, oh vuông góc ab tại h',
    ],
    pts: 'OABH',
    checks: ['len OA 5', 'len OB 5', 'len AB 8', 'foot H O AB', 'len OH 3', 'mid H AB'],
  },
  {
    id: 'P32',
    from: 'vào 10: tiếp tuyến tại đỉnh của đường tròn ngoại tiếp',
    forms: [
      'ΔABC (AB < AC) nt (O), tt tại A cắt BC tại D',
      'ΔABC nt (O), AB < AC; tt tại A của (O) ∩ BC = D',
      R`\triangle ABC \left( AB<AC \right) \text{ nội tiếp } \left( O \right), \text{ tiếp tuyến tại } A \text{ của } \left( O \right) \text{ cắt } BC \text{ tại } D`,
      'tg abc (ab < ac) nt (o), tiếp tuyến tại a của (o) cắt bc tại d',
    ],
    pts: 'ABCOD',
    checks: ['lt AB AC', 'onc O A B C', 'on D BC', 'perp DA OA'],
  },
  {
    id: 'P33',
    from: 'vào 10: đường tròn đường kính là đường cao',
    forms: [
      'ΔABC nhọn, đcao AH, (I) đk AH cắt AB, AC tại M, N',
      'ΔABC nhọn; AH ⊥ BC (H ∈ BC); (I; AH/2) cắt AB tại M, cắt AC tại N',
      R`\triangle ABC \text{ nhọn}, \text{ đường cao } AH, \text{ đường tròn } \left( I \right) \text{ đường kính } AH \text{ cắt } AB, AC \text{ lần lượt tại } M, N`,
      'tg abc nhọn, đcao ah, đtr (i) đk ah cắt ab, ac lần lượt tại m, n',
    ],
    pts: 'ABCHIMN',
    checks: ['foot H A BC', 'mid I AH', 'onc I A H M N', 'in M AB', 'in N AC', 'perp HM AB', 'perp HN AC'],
  },
  {
    id: 'P34',
    from: 'lớp 8: đối xứng trục qua hai cạnh góc vuông',
    forms: [
      'ΔABC vuông tại A, đcao AH. D đx H qua AB, E đx H qua AC',
      'ΔABC, Â = 90°; AH ⊥ BC; D: đx của H qua AB; E: đx của H qua AC',
      R`\triangle ABC \text{ vuông tại } A, \text{ đường cao } AH, D \text{ đối xứng với } H \text{ qua } AB, E \text{ đối xứng với } H \text{ qua } AC`,
      'tg abc vuông tại a, đcao ah, d là điểm đối xứng của h qua ab, e là điểm đối xứng của h qua ac',
    ],
    pts: 'ABCHDE',
    checks: ['perp AB AC', 'foot H A BC', 'refl D H AB', 'refl E H AC', 'col D A E', 'mid A DE'],
  },
  {
    id: 'P35',
    from: 'lớp 7: kéo dài trung tuyến một đoạn bằng nó',
    forms: [
      'ΔABC, M: tđ BC, D ∈ tia đối tia MA: MD = MA',
      'ΔABC; AM: trung tuyến; trên tia đối của tia MA lấy D sao cho MD = MA',
      R`\triangle ABC, M \text{ là trung điểm } BC, \text{ trên tia đối của tia } MA \text{ lấy điểm } D \text{ sao cho } MD = MA`,
      'tg abc, m là tđ bc, trên tia đối của tia ma lấy điểm d sao cho md = ma',
    ],
    pts: 'ABCMD',
    checks: ['mid M BC', 'mid M AD', 'para ABDC'],
  },
  {
    id: 'P36',
    from: 'khối GT/KL đánh số, tam giác cân, hai đường cao',
    forms: [
      'GT: (1) ΔABC cân tại A\n(2) BD ⊥ AC, CE ⊥ AB (D ∈ AC, E ∈ AB)\n(3) BD ∩ CE = H\nKL: AH ⊥ BC',
      'GT: ΔABC, AB = AC; BD ⊥ AC; CE ⊥ AB; BD ∩ CE = {H}\nKL: a) ΔABD = ΔACE; b) AH ⊥ BC',
      R`\text{GT: } \triangle ABC \text{ cân tại } A, BD \perp AC, CE \perp AB, BD \cap CE = H \\ \text{KL: } AH \perp BC`,
      '• tg abc cân tại a\n• bd vuông góc ac tại d\n• ce vuông góc ab tại e\n• bd cắt ce tại h',
    ],
    pts: 'ABCDEH',
    checks: ['eq AB AC', 'foot D B AC', 'foot E C AB', 'x H BD CE', 'perp AH BC', 'eq BD CE'],
  },
  {
    id: 'P37',
    from: 'lớp 8: trung điểm ba cạnh, tên điểm có dấu phẩy',
    forms: [
      "ΔABC, A', B', C': tđ BC, CA, AB; AA' ∩ BB' = G",
      "ΔABC; A': tđ BC; B': tđ CA; C': tđ AB; G = AA' ∩ BB'",
      R`\triangle ABC, A^{\prime} \text{ là trung điểm } BC, B^{\prime} \text{ là trung điểm } CA, C^{\prime} \text{ là trung điểm } AB, AA^{\prime} \cap BB^{\prime} = G`,
      "tam giác ABC, A', B', C' lần lượt là trung điểm BC, CA, AB, AA' cắt BB' tại G",
    ],
    pts: "ABCA'B'C'G",
    checks: ["mid A' BC", "mid B' CA", "mid C' AB", 'cen G ABC', "col C G C'", "par A'B' AB"],
  },
  {
    id: 'P38',
    from: 'vào 10 TP.HCM: điểm ngoài, hai tiếp tuyến, đường kính, giao với đường tròn',
    forms: [
      '(O; R), A ngoài (O), OA = 2R. tt AB, AC (B, C: tiếp điểm). OA ∩ BC = H. Kẻ đk BD. AD ∩ (O) = E (E ≠ D)',
      '(O;R); A: OA = 2R; AB, AC: tt (B, C ∈ (O)); H = OA ∩ BC; BD: đk; AD cắt (O) tại E',
      R`\left( O;R \right), A \text{ nằm ngoài } \left( O \right), OA=2R, \text{ tiếp tuyến } AB, AC, OA \cap BC = H, \text{ đường kính } BD, AD \text{ cắt } \left( O \right) \text{ tại } E`,
      'đtr (o; r), điểm a ngoài (o) sao cho oa = 2r, kẻ 2 tt ab, ac, oa cắt bc tại h, kẻ đk bd, ad cắt (o) tại điểm thứ hai e',
    ],
    pts: 'OABCHDE',
    checks: ['tan AB O', 'tan AC O', 'ratio OA OB 2', 'ang BAC 60', 'x H OA BC', 'mid O BD', 'onc O B C D E', 'col A E D'],
  },
  {
    id: 'P39',
    from: 'HSG 9: tâm ngoại tiếp, tâm nội tiếp, trọng tâm cùng một tam giác',
    forms: [
      'ΔABC: O: tâm đtngt, I: tâm đtnt, G: trọng tâm, H: trực tâm',
      'ΔABC nhọn; (O) ngt ΔABC; (I) nt ΔABC; G: trọng tâm; H: trực tâm',
      R`\triangle ABC, O \text{ là tâm đường tròn ngoại tiếp}, I \text{ là tâm đường tròn nội tiếp}, G \text{ là trọng tâm}, H \text{ là trực tâm}`,
      'tg abc, o là tâm đtngt, i là tâm đtnt, g là trọng tâm, h là trực tâm',
    ],
    pts: 'ABCOIGH',
    checks: ['onc O A B C', 'inc I ABC', 'cen G ABC', 'orth H ABC', 'col O G H'],
  },
  {
    id: 'P40',
    from: 'vào 10: đường kính, điểm trên tia đối, tiếp tuyến',
    forms: [
      '(O), đk AB. C ∈ tia đối tia BA. tt CD (D: tiếp điểm). tt tại A cắt CD tại E',
      '(O); AB: đk; C thuộc tia đối của tia BA; CD: tt (D ∈ (O)); tt tại A ∩ CD = E',
      R`\left( O \right) \text{ đường kính } AB, \text{ trên tia đối của tia } BA \text{ lấy điểm } C, \text{ tiếp tuyến } CD, \text{ tiếp tuyến tại } A \text{ cắt } CD \text{ tại } E`,
      'đtr (o) đk ab, trên tia đối của tia ba lấy điểm c, kẻ tt cd (d là tiếp điểm), tt tại a của (o) cắt đường thẳng cd tại e',
    ],
    pts: 'OABCDE',
    checks: ['mid O AB', 'col A B C', 'out C O', 'tan CD O', 'perp EA AB', 'col C D E', 'eq EA ED'],
  },
  {
    id: 'P41',
    from: 'lớp 9: tam giác vuông cân, hình chiếu của trung điểm cạnh huyền',
    forms: [
      'ΔABC vuông cân tại A, BC = 4, M: tđ BC, MD ⊥ AB, ME ⊥ AC (D ∈ AB, E ∈ AC)',
      'ΔABC, Â = 90°, AB = AC, BC = 4; M: tđ BC; MD ⊥ AB tại D; ME ⊥ AC tại E',
      R`\triangle ABC \text{ vuông cân tại } A, BC=4, M \text{ là trung điểm } BC, MD \perp AB, ME \perp AC`,
      'tg abc vuông cân tại a, bc = 4, m là tđ bc, md vuông góc ab tại d, me vuông góc ac tại e',
    ],
    pts: 'ABCMDE',
    checks: ['perp AB AC', 'eq AB AC', 'len BC 4', 'mid M BC', 'foot D M AB', 'foot E M AC', 'mid D AB', 'mid E AC'],
  },
  {
    id: 'P42',
    from: 'vào 10: C trên đường tròn đường kính AB, hình chiếu và hình chữ nhật',
    forms: [
      '(O; R), đk AB, C ∈ (O), CH ⊥ AB (H ∈ AB), HE ⊥ CA, HF ⊥ CB (E ∈ CA, F ∈ CB)',
      '(O;R); AB = 2R: đk; C ∈ (O); H: hình chiếu của C trên AB; E, F: hình chiếu của H trên CA, CB',
      R`\left( O;R \right) \text{ đường kính } AB, C \in \left( O \right), CH \perp AB, HE \perp CA, HF \perp CB`,
      'đtr (o) đk ab, c thuộc (o), h là hình chiếu của c trên ab, e, f lần lượt là hình chiếu của h trên ca, cb',
    ],
    pts: 'OABCHEF',
    checks: ['mid O AB', 'onc O A B C', 'foot H C AB', 'foot E H CA', 'foot F H CB', 'eq CH EF', 'perp CE CF'],
  },
  {
    id: 'P43',
    from: 'HSG 9: hai đường tròn cắt nhau',
    forms: [
      "(O) ∩ (O') = {A; B}. OO' ∩ AB = H",
      "(O) và (O') cắt nhau tại A, B; OO' cắt AB tại H",
      R`\left( O \right) \cap \left( O^{\prime} \right) = \left\{ A;B \right\}, OO^{\prime} \cap AB = H`,
      "hai đường tròn (O) và (O') cắt nhau tại A và B, OO' cắt AB tại H",
    ],
    pts: "OO'ABH",
    checks: ['eq OA OB', "eq O'A O'B", "x H OO' AB", "perp OO' AB", 'mid H AB'],
  },
  {
    id: 'P44',
    from: 'lớp 10: hình bình hành dựng từ tam giác, vectơ',
    forms: [
      'ΔABC, D: ABDC là hbh, AD ∩ BC = M',
      'ΔABC; dựng hbh ABDC; M = AD ∩ BC',
      R`\triangle ABC, \text{ hình bình hành } ABDC, AD \cap BC = M`,
      'tg abc, vẽ hình bình hành abdc, ad cắt bc tại m',
    ],
    pts: 'ABCDM',
    checks: ['para ABDC', 'x M AD BC', 'mid M BC', 'mid M AD'],
  },
];

describe('đề hình phẳng viết bằng kí hiệu: đủ điểm, đúng quan hệ, giữ khi kéo', () => {
  for (const c of PLANE) {
    c.forms.forEach((form, i) => {
      it(`${c.id}.${i + 1} ${form.replace(/\s+/g, ' ').slice(0, 70)}`, () => {
        expect(judge(c, form), `${c.id} (${c.from})\n${form}`).toEqual([]);
      });
    });
  }
});

describe('chữ viết tay: bảng đưa cả chữ đọc được lẫn LaTeX của từng dòng', () => {
  it('nhiều dòng LaTeX nối bằng \\\\ và nguồn chữ thô đi kèm: lấy nguồn dựng được', () => {
    const latex = R`\triangle ABC \text{ nhọn} \\ AD \perp BC \\ BE \perp AC \\ AD \cap BE = H`;
    const text = 'ABC nhon\nAD BC\nBE AC\nAD BE = H'; // chữ thô mất kí hiệu
    const s = drawSources([text, latex])!;
    expect(s).toBeTruthy();
    expect(shownNames(s)).toEqual(['A', 'B', 'C', 'D', 'E', 'H']);
    for (const k of ['foot D A BC', 'foot E B AC', 'x H AD BE']) expect(check(s, k)).toBe('');
  });

  it('chữ cái đỉnh bị đọc tách, dấu phẩy trên, góc mũ, độ: vẫn ra đúng hình', () => {
    const s = draw(R`\triangle A B C, \widehat{B A C}=90^{\circ}, A H \perp B C, M \in B C, M B=M C`)!;
    expect(shownNames(s)).toEqual(['A', 'B', 'C', 'H', 'M']);
    for (const k of ['perp AB AC', 'foot H A BC', 'mid M BC']) expect(check(s, k)).toBe('');
  });
});

describe('kết luận / điều cần chứng minh bằng kí hiệu không làm bẩn hình', () => {
  it.each([
    'ΔABC cân tại A, BD ⊥ AC, CE ⊥ AB. KL: ΔABD = ΔACE; BD = CE; ΔBEC ≅ ΔCDB; ΔAED ∽ ΔABC; DE // BC',
    'ΔABC cân tại A, BD ⊥ AC, CE ⊥ AB ⇒ ΔABD = ΔACE ⇒ BD = CE; ∠ABD = ∠ACE; AD ≠ DC; S(ABC) = ½·BD·AC',
    R`\triangle ABC \text{ cân tại } A, BD \perp AC, CE \perp AB \\ \text{CM: } \triangle ABD = \triangle ACE, \widehat{ABD}=\widehat{ACE}, \frac{AE}{AB}=\frac{AD}{AC}`,
  ])('%s', (t) => {
    const s = draw(t)!;
    expect(s, 'có hình').toBeTruthy();
    expect(shownNames(s)).toEqual(['A', 'B', 'C', 'D', 'E']);
    for (const k of ['eq AB AC', 'foot D B AC', 'foot E C AB']) expect(check(s, k)).toBe('');
  });
});

describe('không hiểu một mệnh đề: vẫn vẽ phần hiểu được và NÓI RÕ phần bị bỏ', () => {
  it.each([
    ['ΔABC vuông tại A, AH ⊥ BC, K: điểm Fermat của ΔABC', 'ABCH', 'K'],
    ['(O; R), M ngoài (O), tt MA, MB. P là điểm Miquel của tứ giác', 'OMAB', 'P'],
    ['ΔABC, M: tđ BC, N ∈ (d): d là đường thẳng Euler', 'ABCM', 'N'],
    ['hbh ABCD, AC ∩ BD = O, T: tâm vị tự ngoài của hai đường tròn', 'ABCDO', 'T'],
    ['ΔABC, AH ⊥ BC, đường thẳng Simson của M cắt AC tại T', 'ABCH', 'T'],
    ['ΔABC, M: tđ BC, đường đối trung qua A ∩ BC = L', 'ABCM', 'L'],
  ])('%s', (t, have, lost) => {
    const s = draw(t)!;
    expect(s, 'vẫn có hình').toBeTruthy();
    expect(shownNames(s)).toEqual([...have].sort());
    expect(s.ignored.join(' | '), 'báo điểm chưa dựng được').toMatch(new RegExp(`(?<![A-Za-z])${lost}(?![A-Za-z])`));
  });

  it('đề hiểu hết thì không báo gì', () => {
    expect(draw('ΔABC vuông tại A, AH ⊥ BC, M: tđ BC')!.ignored).toEqual([]);
  });
});
