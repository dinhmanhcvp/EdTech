import {describe, expect, it} from 'vitest';
import {judge, type SymbolCase} from './geoSymbolChecks';

// Đề gõ/dán thường gặp (lớp 7–12, nhiều cách viết: có dấu, không dấu, kí hiệu, LaTeX, OCR): đủ điểm, đúng quan hệ, giữ khi kéo.
// Gom từ đợt rà soát vẽ hình 2026-12-05 (các lỗi đã sửa: "M trung điểm BC" thiếu "là", "cat nhau o H", "O là tâm", "(I) nội tiếp",
// "Qua M kẻ tiếp tuyến thứ ba", góc xOy / tia Ox, điểm trên tia, "AB dài 6cm", điểm chính giữa cung là đường kính, đường cao hình thang…)
const R = String.raw;
const K = (id: string, pts: string, checks: string[], forms: string[], extra: Partial<SymbolCase> = {}): SymbolCase => ({id, from: 'sweep', pts, checks, forms, ...extra});
const CASES: SymbolCase[] = [
  K('vuong-cao-hinhchieu', 'ABCHMN', ['perp AB AC', 'foot H A BC', 'foot M H AB', 'foot N H AC'], [
    'Cho tam giác ABC vuông tại A, đường cao AH. Gọi M, N lần lượt là hình chiếu của H trên AB và AC. Chứng minh AMHN là hình chữ nhật.',
    'ΔABC vuông tại A, đường cao AH. HM ⊥ AB (M ∈ AB), HN ⊥ AC (N ∈ AC). CM: AMHN là hcn',
    'cho tam giac ABC vuong tai A duong cao AH, ke HM vuong goc AB tai M, HN vuong goc AC tai N',
    R`\triangle ABC\ \text{vuông tại } A,\ AH \perp BC,\ HM \perp AB,\ HN \perp AC`,
    'tam giác ABC vuông A, AH ⊥ BC, M, N là hình chiếu của H lên AB, AC',
  ]),
  K('can-trungdiem-hinhchieu', 'ABCMEF', ['eq AB AC', 'mid M BC', 'foot E M AB', 'foot F M AC'], [
    'Cho tam giác ABC cân tại A. Gọi M là trung điểm của BC. Kẻ ME vuông góc với AB tại E, MF vuông góc với AC tại F. Chứng minh ME = MF.',
    'ΔABC cân tại A, M là tđ BC, ME ⊥ AB (E ∈ AB), MF ⊥ AC (F ∈ AC)',
    'tam giac ABC can tai A, M trung diem BC, ME vuong goc AB, MF vuong goc AC',
  ]),
  K('ba-duong-cao', 'ABCDEFH', ['acute ABC', 'foot D A BC', 'foot E B AC', 'foot F C AB', 'orth H ABC'], [
    'Cho tam giác ABC có ba góc nhọn, các đường cao AD, BE, CF cắt nhau tại H.',
    'ΔABC nhọn, ba đường cao AD, BE, CF cắt nhau tại H',
    'tam giac ABC nhon co cac duong cao AD, BE, CF cat nhau o H',
    'tam giác ABC nhọn, AD ⊥ BC, BE ⊥ AC, CF ⊥ AB, H là trực tâm',
    R`\triangle ABC \text{ nhọn},\ AD\perp BC,\ BE\perp AC,\ CF\perp AB,\ AD\cap BE=H`,
  ]),
  K('noitiep-duongkinh', 'ABCHOD', ['onc O A B C D', 'foot H A BC', 'mid O AD'], [
    'Cho tam giác ABC nội tiếp đường tròn (O), đường cao AH. Kẻ đường kính AD của đường tròn (O).',
    'ΔABC nội tiếp (O), AH ⊥ BC, đường kính AD',
    'tam giac ABC noi tiep duong tron (O), duong cao AH, duong kinh AD',
  ]),
  K('hai-tieptuyen', 'OABCH', ['onc O B C', 'tan AB O', 'tan AC O', 'out A O', 'x H OA BC'], [
    'Cho đường tròn (O; R) và điểm A nằm ngoài đường tròn. Kẻ các tiếp tuyến AB, AC với đường tròn (B, C là các tiếp điểm). Gọi H là giao điểm của OA và BC.',
    'Từ A nằm ngoài (O) kẻ hai tiếp tuyến AB, AC (B, C là tiếp điểm). OA cắt BC tại H',
    'tu diem A ngoai (O) ve 2 tiep tuyen AB, AC voi (O), B, C la tiep diem, OA cat BC tai H',
    'A ngoài (O), AB, AC là tiếp tuyến, H = OA ∩ BC',
  ]),
  K('nua-tron-AxBy', 'OABMCD', ['onc O A B M', 'mid O AB', 'tan CM O', 'tan DM O', 'perp AC AB', 'perp BD AB', 'col C M D'], [
    'Cho nửa đường tròn tâm O đường kính AB. Kẻ các tiếp tuyến Ax, By cùng phía với nửa đường tròn. Qua điểm M thuộc nửa đường tròn kẻ tiếp tuyến thứ ba cắt Ax, By lần lượt tại C và D.',
    'nửa (O) đường kính AB, tiếp tuyến Ax, By. M thuộc nửa đường tròn, tiếp tuyến tại M cắt Ax, By tại C, D',
    'cho nua duong tron (O) duong kinh AB, Ax va By la cac tiep tuyen, M thuoc nua duong tron, tiep tuyen tai M cat Ax o C, cat By o D',
  ]),
  K('hbh-cheo-trungdiem', 'ABCDOEF', ['para ABCD', 'x O AC BD', 'mid E AB', 'mid F CD'], [
    'Cho hình bình hành ABCD, O là giao điểm của hai đường chéo. Gọi E, F lần lượt là trung điểm của AB, CD.',
    'hbh ABCD, AC ∩ BD = O, E, F là trung điểm AB, CD',
    'hinh binh hanh ABCD co O la giao diem 2 duong cheo, E la trung diem AB, F la trung diem CD',
  ]),
  K('hcn-AH-BD', 'ABCDH', ['rect ABCD', 'foot H A BD'], [
    'Cho hình chữ nhật ABCD. Kẻ AH vuông góc với BD (H thuộc BD).',
    'hcn ABCD, AH ⊥ BD',
    'hinh chu nhat ABCD, ke AH vuong goc BD tai H',
  ]),
  K('vuong-AM-BD', 'ABCDMI', ['sq ABCD', 'mid M BC', 'x I AM BD'], [
    'Cho hình vuông ABCD, M là trung điểm của BC. AM cắt BD tại I.',
    'hình vuông ABCD, M là tđ BC, AM ∩ BD = I',
    'hinh vuong ABCD, M trung diem BC, AM cat BD tai I',
  ]),
  K('thang-dtb', 'ABCDMN', ['par AB CD', 'mid M AD', 'mid N BC'], [
    'Cho hình thang ABCD (AB // CD). Gọi M, N lần lượt là trung điểm của AD và BC.',
    'hình thang ABCD, AB // CD, M, N là trung điểm AD, BC',
    'hinh thang ABCD (AB//CD), M la trung diem AD, N la trung diem BC',
  ]),
  K('trungtuyen-G', 'ABCMNG', ['mid M AC', 'mid N AB', 'cen G ABC'], [
    'Cho tam giác ABC, hai đường trung tuyến BM và CN cắt nhau tại G.',
    'ΔABC, trung tuyến BM, CN cắt nhau ở G',
    'tam giac ABC co 2 trung tuyen BM, CN cat nhau tai G',
  ]),
  K('phangiac-I', 'ABCDEI', ['bis D B AC', 'on D AC', 'bis E C AB', 'on E AB', 'inc I ABC'], [
    'Cho tam giác ABC, các tia phân giác BD và CE cắt nhau tại I (D ∈ AC, E ∈ AB).',
    'ΔABC, phân giác BD, CE cắt nhau tại I',
    'tam giac ABC, hai duong phan giac BD va CE cat nhau tai I',
  ]),
  K('vuong-so-do', 'ABCH', ['perp AB AC', '~ratio AC AB 4/3', 'foot H A BC'], [
    'Cho tam giác ABC vuông tại A có AB = 6 cm, AC = 8 cm, đường cao AH. Tính BC, AH.',
    'ΔABC vuông tại A, AB = 6cm, AC = 8cm, AH ⊥ BC',
    'tam giac ABC vuong tai A, AB=6, AC=8, duong cao AH',
  ]),
  K('tia-doi', 'ABCD', ['mid A BD'], [
    'Cho tam giác ABC. Trên tia đối của tia AB lấy điểm D sao cho AD = AB.',
    'ΔABC, trên tia đối tia AB lấy D: AD = AB',
    'tam giac ABC, tren tia doi cua tia AB lay diem D sao cho AD = AB',
  ]),
  K('day-vuong-dk', 'OABCDH', ['onc O A B C D', 'mid O AB', 'perp CD AB', 'x H CD AB', 'mid H CD'], [
    'Cho đường tròn (O) đường kính AB, dây CD vuông góc với AB tại H.',
    '(O) đường kính AB, dây CD ⊥ AB tại H',
    'duong tron (O) duong kinh AB, day CD vuong goc voi AB tai H',
  ]),
  K('hai-tron-cat', "OO'AB", ["onc O A B", "onc O' A B"], [
    "Cho hai đường tròn (O) và (O') cắt nhau tại A và B.",
    "(O) và (O') cắt nhau tại A, B",
    "hai duong tron (O) va (O') cat nhau tai A va B",
  ]),
  K('tgnt-cheo', 'OABCDI', ['onc O A B C D', 'x I AC BD'], [
    'Cho tứ giác ABCD nội tiếp đường tròn (O). AC cắt BD tại I.',
    'tứ giác ABCD nội tiếp (O), AC ∩ BD = I',
    'tu giac ABCD noi tiep (O), AC cat BD tai I',
  ]),
  K('nhon-nt-truc-tam', 'ABCOEFH', ['onc O A B C', 'foot E B AC', 'foot F C AB', 'orth H ABC'], [
    'Cho tam giác ABC nhọn nội tiếp đường tròn (O). Các đường cao BE, CF cắt nhau tại H.',
    'ΔABC nhọn nội tiếp (O), đường cao BE, CF cắt nhau tại H',
    'tam giac ABC nhon noi tiep (O), cac duong cao BE va CF cat nhau tai H',
  ]),
  K('cat-tuyen-tiep-tuyen', 'OMABC', ['onc O A B C', 'col M A B', 'tan MC O', 'out M O'], [
    'Từ điểm M nằm ngoài đường tròn (O) vẽ cát tuyến MAB và tiếp tuyến MC với đường tròn (C là tiếp điểm).',
    'M ngoài (O), cát tuyến MAB, tiếp tuyến MC',
    'tu M nam ngoai (O) ke cat tuyen MAB va tiep tuyen MC (C la tiep diem)',
  ]),
  K('vuong-tron-dk-AB', 'ABCD', ['perp AB AC', 'foot D A BC'], [
    'Cho tam giác ABC vuông tại A. Đường tròn đường kính AB cắt BC tại D.',
    'ΔABC vuông tại A, đường tròn đường kính AB cắt BC ở D',
    'tam giac ABC vuong tai A, duong tron duong kinh AB cat BC tai D',
  ]),
  K('deu-tam', 'ABCO', ['eq AB BC CA', 'cen O ABC'], [
    'Cho tam giác đều ABC có O là tâm.',
    'ΔABC đều, O là tâm tam giác',
    'tam giac deu ABC, O la tam',
  ]),
  K('trung-truc', 'ABCD', ['eq DB DC', 'on D AC'], [
    'Cho tam giác ABC. Đường trung trực của BC cắt AC tại D.',
    'ΔABC, trung trực của BC cắt AC tại D',
    'tam giac ABC, duong trung truc cua BC cat AC o D',
  ]),
  K('thoi-OH', 'ABCDOH', ['rhom ABCD', 'x O AC BD', 'foot H O AB'], [
    'Cho hình thoi ABCD, O là giao điểm của hai đường chéo. Kẻ OH vuông góc với AB (H ∈ AB).',
    'hình thoi ABCD, AC ∩ BD = O, OH ⊥ AB',
    'hinh thoi ABCD, O la giao diem hai duong cheo, ke OH vuong goc AB',
  ]),
  K('trungtuyen-keodai', 'ABCME', ['mid M BC', 'mid M AE'], [
    'Cho tam giác ABC, M là trung điểm của BC. Trên tia đối của tia MA lấy điểm E sao cho ME = MA.',
    'ΔABC, M là trung điểm BC, trên tia đối của tia MA lấy E: ME = MA',
    'tam giac ABC, M la trung diem BC, tren tia doi cua tia MA lay E sao cho ME = MA',
  ]),
  K('vuong-phangiac-DE', 'ABCDE', ['perp AB AC', 'bis D B AC', 'on D AC', 'foot E D BC'], [
    'Cho tam giác ABC vuông tại A, đường phân giác BD (D ∈ AC). Kẻ DE vuông góc với BC (E ∈ BC).',
    'ΔABC vuông tại A, BD là phân giác, DE ⊥ BC',
    'tam giac ABC vuong tai A, phan giac BD, ke DE vuong goc BC tai E',
  ]),
  K('day-trungdiem', 'OABM', ['onc O A B', 'mid M AB', 'perp OM AB'], [
    'Cho đường tròn (O), dây AB. Gọi M là trung điểm của AB.',
    '(O), dây AB, M là trung điểm AB',
    'duong tron (O) co day AB, M la trung diem cua AB',
  ]),
  K('noi-tiep-tiep-diem', 'ABCIDEF', ['inc I ABC', 'foot D I BC', 'foot E I AC', 'foot F I AB'], [
    'Cho tam giác ABC, đường tròn (I) nội tiếp tam giác tiếp xúc với BC, CA, AB lần lượt tại D, E, F.',
    'ΔABC, (I) nội tiếp, tiếp xúc BC, CA, AB tại D, E, F',
    'tam giac ABC co duong tron noi tiep (I) tiep xuc voi BC, CA, AB tai D, E, F',
  ]),
  K('goc-ptgiac', 'OABM', ['eq OA OB', 'bis M O AB'], [
    'Cho góc xOy, tia phân giác Oz. Lấy A thuộc Ox, B thuộc Oy sao cho OA = OB. Lấy M thuộc Oz.',
    'góc xOy, Oz là phân giác, A ∈ Ox, B ∈ Oy, OA = OB, M ∈ Oz',
    'Cho góc xOy khác góc bẹt, Oz là tia phân giác của góc xOy. Trên tia Ox lấy điểm A, trên tia Oy lấy điểm B sao cho OA = OB. Lấy điểm M thuộc tia Oz.',
    'cho goc xOy, tia phan giac Oz, lay A thuoc Ox, B thuoc Oy sao cho OA = OB, M thuoc Oz',
  ], {noDrag: true}),
  K('goc-trungdiem', 'OABI', ['eq OA OB', 'mid I AB'], [
    'Cho góc xOy khác góc bẹt. Lấy điểm A trên tia Ox, điểm B trên tia Oy sao cho OA = OB. Gọi I là trung điểm AB.',
    'góc xOy, A ∈ Ox, B ∈ Oy, OA = OB, I là trung điểm AB',
  ], {noDrag: true}),
  K('tia-so-do', 'OAB', ['col O A B', '~ratio OB OA 5/3'], [
    'Trên tia Ox lấy hai điểm A, B sao cho OA = 3cm, OB = 5cm.',
    'Trên tia Ox, lấy hai điểm A và B sao cho OA = 3 cm, OB = 5 cm. Tính AB.',
  ], {noDrag: true}),
  K('tia-doi-nhau', 'OAB', ['col A O B', 'in O AB'], [
    "Cho hai tia đối nhau Ox, Ox'. Trên tia Ox lấy điểm A, trên tia Ox' lấy điểm B.",
    "Cho hai tia Ox và Ox' đối nhau. Lấy A thuộc Ox, B thuộc Ox'",
  ], {noDrag: true}),
  K('goc-so-do', 'OAB', ['~ang AOB 60', '~ratio OB OA 3/2'], [
    'Cho góc xOy = 60°, trên tia Ox lấy A sao cho OA = 4cm, trên Oy lấy B sao cho OB = 6cm',
    'góc xOy bằng 60 độ. Trên Ox lấy điểm A, trên Oy lấy điểm B sao cho OA = 4 cm, OB = 6 cm',
  ], {noDrag: true}),
  K('goc-BAC-ptgiac', 'ABCD', ['bis D A BC'], [
    'Cho góc BAC, AD là tia phân giác',
    'Cho góc nhọn BAC có tia phân giác AD',
  ], {noDrag: true}),
  K('doan-tia', 'ABC', ['in C AB', '~ratio AC AB 1/3'], [
    'Cho đoạn thẳng AB dài 6cm. Trên tia AB lấy điểm C sao cho AC = 2cm',
    'Cho đoạn thẳng AB = 6 cm, lấy điểm C trên tia AB sao cho AC = 2 cm',
  ], {noDrag: true}),
  K('vuong-trungtuyen', 'ABCM', ['perp AB AC', 'mid M BC'], [
    'Cho tam giác ABC vuông tại A, trung tuyến AM.',
    'ΔABC vuông A, AM là trung tuyến',
    'tam giac ABC vuong o A co trung tuyen AM',
  ]),
  K('can-duong-cao-trung', 'ABCHM', ['eq AB AC', 'foot H A BC', 'mid M AB'], [
    'Cho tam giác ABC cân tại A, đường cao AH. Gọi M là trung điểm của AB.',
    'ΔABC cân A, AH ⊥ BC, M tđ AB',
    'tam giac ABC can tai A, duong cao AH, M la trung diem AB',
  ]),
  // ---- không gian
  K('chop-SA-vuongB', 'SABC', ['pperp SA ABC', 'perp BA BC'], [
    'Cho hình chóp S.ABC có SA vuông góc với mặt phẳng (ABC), tam giác ABC vuông tại B.',
    'chóp S.ABC, SA ⊥ (ABC), ΔABC vuông tại B',
    'hinh chop S.ABC co SA vuong goc (ABC), day ABC vuong tai B',
  ]),
  K('chop-deu-4', 'SABCDO', ['sq ABCD', 'x O AC BD', 'pperp SO ABC', 'eq SA SB SC SD'], [
    'Cho hình chóp tứ giác đều S.ABCD, O là tâm của đáy.',
    'chóp tứ giác đều S.ABCD, O = AC ∩ BD',
    'hinh chop tu giac deu S.ABCD co O la tam day',
  ]),
  K('lang-tru-vuong-A', "ABCA'B'C'", ['perp AB AC', "pperp AA' ABC", "para ABB'A'"], [
    "Cho hình lăng trụ đứng ABC.A'B'C' có đáy ABC là tam giác vuông tại A.",
    "lăng trụ đứng ABC.A'B'C', ΔABC vuông tại A",
    "hinh lang tru dung ABC.A'B'C' day la tam giac vuong tai A",
  ]),
  K('hop-cn', "ABCDA'B'C'D'", ['rect ABCD', "pperp AA' ABC", "para AA'C'C"], [
    "Cho hình hộp chữ nhật ABCD.A'B'C'D'.",
    "hình hộp chữ nhật ABCD.A'B'C'D'",
    "hinh hop chu nhat ABCD.A'B'C'D'",
  ]),
  K('chop-hcn-M', 'SABCDM', ['rect ABCD', 'pperp SA ABC', 'mid M SC'], [
    'Cho hình chóp S.ABCD có đáy ABCD là hình chữ nhật, SA vuông góc với đáy. Gọi M là trung điểm của SC.',
    'chóp S.ABCD, đáy hcn, SA ⊥ (ABCD), M là tđ SC',
    'hinh chop S.ABCD day hinh chu nhat, SA vuong goc voi day, M trung diem SC',
  ]),
  K('tu-dien-MN', 'ABCDMN', ['mid M AB', 'mid N CD'], [
    'Cho tứ diện ABCD. Gọi M, N lần lượt là trung điểm của AB và CD.',
    'tứ diện ABCD, M, N là trung điểm AB, CD',
    'tu dien ABCD, M la trung diem AB, N la trung diem CD',
  ]),
  K('chop-hbh-O', 'SABCDO', ['para ABCD', 'x O AC BD'], [
    'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O.',
    'chóp S.ABCD, đáy hbh tâm O',
    'hinh chop S.ABCD day la hinh binh hanh tam O',
  ]),
  K('lap-phuong', "ABCDA'B'C'D'", ['sq ABCD', "pperp AA' ABC", "eq AB AA'"], [
    "Cho hình lập phương ABCD.A'B'C'D'.",
    "hình lập phương ABCD.A'B'C'D' cạnh a",
    "hinh lap phuong ABCD.A'B'C'D'",
  ]),
  K('chop-deu-day-SA', 'SABCH', ['eq AB BC CA', 'pperp SA ABC', 'mid H BC'], [
    'Cho hình chóp S.ABC có đáy ABC là tam giác đều, SA vuông góc với (ABC). Gọi H là trung điểm của BC.',
    'chóp S.ABC, ΔABC đều, SA ⊥ (ABC), H là trung điểm BC',
    'hinh chop S.ABC day tam giac deu, SA vuong goc (ABC), H trung diem BC',
  ]),
  K('chop-mat-ben-vuong', 'SABCDH', ['sq ABCD', 'eq SA SB AB', 'plperp SAB ABC', 'mid H AB', 'pperp SH ABC'], [
    'Cho hình chóp S.ABCD có đáy ABCD là hình vuông, mặt bên SAB là tam giác đều và nằm trong mặt phẳng vuông góc với đáy. Gọi H là trung điểm của AB.',
    'chóp S.ABCD đáy hình vuông, ΔSAB đều, (SAB) ⊥ (ABCD), H là tđ AB',
  ]),

  K('cung-lon-ba-cao', 'OABCDEFH', ['onc O A B C', 'foot D A BC', 'foot E B AC', 'foot F C AB', 'orth H ABC'], [
    'Cho đường tròn (O; R), dây BC cố định không đi qua O. Điểm A di động trên cung lớn BC sao cho tam giác ABC nhọn. Các đường cao AD, BE, CF của tam giác ABC cắt nhau tại H.',
    '(O; R), dây BC cố định, A thuộc cung lớn BC, ΔABC nhọn, đường cao AD, BE, CF cắt nhau tại H',
    'cho duong tron (O;R) day BC co dinh, A di dong tren cung lon BC, tam giac ABC nhon, cac duong cao AD, BE, CF cat nhau tai H',
  ]),
  K('tt-BC-AM', 'OABCMD', ['onc O A B C D', 'tan MB O', 'tan MC O', 'col A D M'], [
    'Cho tam giác ABC nhọn (AB < AC) nội tiếp đường tròn (O). Hai tiếp tuyến tại B và C của (O) cắt nhau tại M. AM cắt (O) tại điểm thứ hai D.',
    'ΔABC nhọn nội tiếp (O), tiếp tuyến tại B và C cắt nhau ở M, AM cắt (O) tại D',
    'tam giac ABC nhon noi tiep (O), hai tiep tuyen tai B va C cat nhau tai M, AM cat (O) tai diem thu hai D',
  ]),
  K('tt-cat-tuyen-H', 'OABCDEH', ['onc O B C D E', 'tan AB O', 'tan AC O', 'col A D E', 'in D AE', 'x H AO BC'], [
    'Từ điểm A nằm ngoài đường tròn (O) kẻ hai tiếp tuyến AB, AC (B, C là tiếp điểm) và cát tuyến ADE (D nằm giữa A và E). Gọi H là giao điểm của AO và BC.',
    'A ngoài (O), tiếp tuyến AB, AC, cát tuyến ADE (D nằm giữa A, E), AO cắt BC tại H',
    'tu A nam ngoai (O) ke 2 tiep tuyen AB, AC va cat tuyen ADE, H la giao diem cua AO va BC',
  ]),
  K('chinh-giua-cung', 'OABCME', ['onc O A B C M', 'perp OC AB', 'x E AM OC'], [
    'Cho nửa đường tròn (O) đường kính AB. C là điểm chính giữa cung AB, M là một điểm thuộc cung BC. AM cắt OC tại E.',
    'nửa (O) đk AB, C là điểm chính giữa cung AB, M ∈ cung BC, AM ∩ OC = E',
  ]),
  K('vuong-tron-AH', 'ABCHIMN', ['perp AB AC', 'foot H A BC', 'mid I AH', 'foot M H AB', 'foot N H AC'], [
    'Cho tam giác ABC vuông tại A (AB < AC), đường cao AH. Đường tròn tâm I đường kính AH cắt AB, AC lần lượt tại M và N.',
    'ΔABC vuông tại A, AH ⊥ BC, đường tròn (I) đường kính AH cắt AB, AC tại M, N',
    'tam giac ABC vuong tai A, duong cao AH, duong tron tam I duong kinh AH cat AB, AC lan luot tai M, N',
  ]),
  K('vuong-AE-CD', 'ABCDEF', ['sq ABCD', 'in E BC', 'x F AE CD'], [
    'Cho hình vuông ABCD. Trên cạnh BC lấy điểm E, đường thẳng AE cắt đường thẳng CD tại F.',
    'hình vuông ABCD, E ∈ BC, AE cắt CD tại F',
    'hinh vuong ABCD, lay E tren canh BC, AE cat CD tai F',
  ]),
  K('6-8-10', 'ABCD', ['perp AB AC', '~ratio AC AB 4/3', 'bis D A BC', 'on D BC'], [
    'Cho tam giác ABC có AB = 6cm, AC = 8cm, BC = 10cm. Kẻ đường phân giác AD.',
    'ΔABC, AB = 6, AC = 8, BC = 10, phân giác AD',
  ]),
  K('thang-can-cao', 'ABCDHK', ['eq AD BC', 'par AB CD', 'foot H A CD', 'foot K B CD'], [
    'Cho hình thang cân ABCD (AB // CD, AB < CD), các đường cao AH, BK.',
    'hình thang cân ABCD, AB // CD, AH ⊥ CD, BK ⊥ CD',
    'hinh thang can ABCD co AB song song CD, duong cao AH va BK',
  ]),
  K('can-truc-tam', 'ABCDH', ['eq AB AC', 'foot D A BC', 'orth H ABC'], [
    'Cho tam giác ABC cân tại A, đường cao AD, H là trực tâm.',
    'ΔABC cân tại A, AD ⊥ BC, trực tâm H',
    'tam giac ABC can tai A co duong cao AD, truc tam H',
  ]),
  K('hbh-2AD', 'ABCDEF', ['para ABCD', '~ratio AB AD 2', 'mid E AB', 'mid F CD'], [
    'Cho hình bình hành ABCD có AB = 2AD. Gọi E, F lần lượt là trung điểm của AB, CD.',
    'hbh ABCD, AB = 2AD, E, F là trung điểm AB, CD',
  ]),
  K('nhon-ngoai-tiep-dk', 'ABCOHK', ['onc O A B C K', 'foot H A BC', 'mid O AK'], [
    'Cho tam giác nhọn ABC nội tiếp đường tròn tâm O, đường cao AH. Vẽ đường kính AK.',
    'tam giác ABC nhọn nội tiếp (O), AH là đường cao, AK là đường kính',
  ]),
  K('doi-xung', 'ABCHDE', ['perp AB AC', 'foot H A BC', 'refl D H AB', 'refl E H AC'], [
    'Cho tam giác ABC vuông tại A, đường cao AH. Gọi D là điểm đối xứng của H qua AB, E là điểm đối xứng của H qua AC.',
    'ΔABC vuông tại A, AH ⊥ BC, D đối xứng H qua AB, E đối xứng H qua AC',
    'tam giac ABC vuong tai A, duong cao AH, D doi xung voi H qua AB, E doi xung voi H qua AC',
  ]),
  K('trung-binh', 'ABCMNP', ['mid M AB', 'mid N AC', 'mid P BC', 'par MN BC'], [
    'Cho tam giác ABC. Gọi M, N, P lần lượt là trung điểm của AB, AC, BC.',
    'ΔABC, M, N, P là trung điểm AB, AC, BC',
    'tam giac ABC, M N P lan luot la trung diem cua AB, AC, BC',
  ]),
  K('hai-tron-tx-ngoai', "OO'A", ["col O A O'"], [
    "Cho hai đường tròn (O) và (O') tiếp xúc ngoài tại A.",
    "(O) và (O') tiếp xúc ngoài tại A",
  ]),
  K('tron-ngoai-tiep-vuong', 'ABCO', ['perp AB AC', 'mid O BC', 'onc O A B C'], [
    'Cho tam giác ABC vuông tại A nội tiếp đường tròn (O).',
    'ΔABC vuông A nội tiếp (O)',
  ]),
  K('chop-hinh-chieu', 'SABCDMN', ['sq ABCD', 'pperp SA ABC', '~ratio SA AB √2', 'foot M A SB', 'foot N A SD'], [
    'Cho hình chóp S.ABCD có đáy là hình vuông cạnh a, SA ⊥ (ABCD), SA = a√2. Gọi M, N lần lượt là hình chiếu của A lên SB, SD.',
    'chóp S.ABCD đáy hv cạnh a, SA ⊥ (ABCD), SA = a√2, M, N là hình chiếu của A trên SB, SD',
  ]),
  K('lt-deu-M', "ABCA'B'C'M", ['eq AB BC CA', "pperp AA' ABC", "~ratio AA' AB 2", 'mid M BC'], [
    "Cho lăng trụ đứng ABC.A'B'C' có đáy là tam giác đều cạnh a, AA' = 2a. Gọi M là trung điểm BC.",
    "lăng trụ đứng ABC.A'B'C', đáy ABC đều cạnh a, AA' = 2a, M là tđ BC",
  ]),
  K('doi-mot-vuong', 'SABC', ['perp SA SB', 'perp SB SC', 'perp SA SC'], [
    'Cho hình chóp S.ABC có SA, SB, SC đôi một vuông góc.',
    'chóp S.ABC, SA, SB, SC đôi một vuông góc',
    'tu dien SABC co SA, SB, SC doi mot vuong goc',
  ]),
  K('tu-dien-G', 'ABCDG', ['cen G BCD'], [
    'Cho tứ diện ABCD, G là trọng tâm tam giác BCD.',
    'tứ diện ABCD có G là trọng tâm của tam giác BCD',
  ]),
  K('chop-thang-vuong', 'SABCD', ['perp AB AD', 'perp DA DC', 'par AB CD', '~ratio AB DC 2', 'pperp SA ABC'], [
    'Cho hình chóp S.ABCD có đáy ABCD là hình thang vuông tại A và D, AB = 2a, AD = DC = a, SA ⊥ (ABCD).',
    'chóp S.ABCD, đáy là hình thang vuông tại A và D, AB = 2a, AD = DC = a, SA vuông góc với đáy',
  ]),
  // ---- kiểu chữ bộ nhận dạng chữ viết tay trả về (dấu cách thừa, dấu thiếu, LaTeX lẫn chữ)
  K('ocr-vuong-cao', 'ABCH', ['perp AB AC', 'foot H A BC'], [
    'tam giac ABC vuong tai A , duong cao AH',
    'Δ ABC vuông tại A , AH ⊥ BC ( H ∈ BC )',
    'Cho △ABC vuông tai A, đường cao AH .',
    R`\Delta ABC \text{ vuông tại } A,\ AH \perp BC`,
    R`\triangle ABC,\ \widehat{BAC}=90^{\circ},\ AH\perp BC`,
    'tam giác ABC vuông tại A đường cao AH',
    'Tam giác ABC vuông tại A, có đường cao AH.',
    'Cho tam giác ABC vuông ở A có AH là đường cao',
  ]),
  K('ocr-ba-cao', 'ABCDEFH', ['foot D A BC', 'foot E B AC', 'foot F C AB', 'orth H ABC'], [
    'Cho △ABC nhọn , các đường cao AD , BE , CF cắt nhau tại H .',
    R`\triangle ABC \text{ nhọn},\ \text{các đường cao } AD,\ BE,\ CF \text{ cắt nhau tại } H`,
    'ΔABC nhọn\nAD ⊥ BC, BE ⊥ AC, CF ⊥ AB\nAD ∩ BE ∩ CF = {H}',
  ]),
  K('ocr-trung-diem', 'ABCMN', ['mid M AB', 'mid N AC', 'par MN BC'], [
    'tam giác ABC , M là trung điêm AB , N là trung điêm AC',
    'ΔABC, M, N lần lượt là tđ của AB và AC',
    'tam giác ABC có M , N là trung điểm của AB , AC',
    R`\triangle ABC,\ M,N \text{ lần lượt là trung điểm } AB, AC`,
  ]),
  K('ocr-tron-tt', 'OAMB', ['onc O A B', 'tan MA O', 'tan MB O'], [
    'Từ điểm M nằm ngoài (O) , kẻ 2 tiếp tuyến MA , MB',
    'M ở ngoài (O), MA, MB là 2 tiếp tuyến (A, B là tiếp điểm)',
    'Cho (O) và điểm M ngoài (O). Kẻ tiếp tuyến MA, MB với (O) ( A, B là các tiếp điểm )',
    R`M \notin (O),\ MA, MB \text{ là tiếp tuyến}`,
  ]),
  // hình thang: đọc cặp đáy và đáy lớn ("AB < CD", "AD // BC", "đáy nhỏ AB"); trước đây luôn vẽ AB là đáy lớn → chân đường cao rơi ra ngoài CD
  K('thang-can-AB-nho', 'ABCDHK', ['par AB CD', 'eq AD BC', '~lt AB CD', 'foot H A CD', 'foot K B CD', '~in H CD', '~in K CD'], [
    'Cho hình thang cân ABCD (AB // CD, AB < CD), các đường cao AH, BK.',
    'hình thang cân ABCD đáy nhỏ AB, đáy lớn CD, đường cao AH, BK',
  ]),
  K('thang-AB-nho', 'ABCD', ['par AB CD', '~lt AB CD'], [
    'Cho hình thang ABCD có AB // CD, AB < CD',
    'Cho hình thang ABCD (AB // CD, AB < CD), AB = 3',
  ]),
  K('thang-AD-BC', 'ABCD', ['par AD BC', '~lt BC AD'], [
    'Cho hình thang ABCD (AD // BC, AD > BC)',
    'Cho hình thang ABCD có hai đáy AD, BC',
  ]),
  K('thang-vuong-AD', 'ABCD', ['par AB CD', 'perp AB AD', 'perp DA DC', '~lt AB CD'], [
    'Cho hình thang vuông ABCD (góc A = góc D = 90°), AB < CD',
    'Cho hình thang vuông ABCD vuông tại A và D, AB < CD',
  ]),
  K('thang-vuong-BC', 'ABCD', ['par AB CD', 'perp BA BC', 'perp CB CD'], [
    'Cho hình thang vuông ABCD vuông tại B và C (AB // CD)',
  ]),
  K('thang-can-canh-ben', 'ABCD', ['par AB CD', 'len AB 2', 'len CD 6', 'len AD 5', 'eq AD BC'], [
    'Cho hình thang cân ABCD (AB // CD) có AB = 2, CD = 6, AD = 5',
  ], {noDrag: true}),
  K('tia-hai-diem', 'OAB', ['~len OA 3', '~len OB 5'], [
    'Trên tia Ox lấy hai điểm A, B sao cho OA = 3cm, OB = 5cm',
    'Trên tia Ox, lấy hai điểm A và B sao cho OA = 3 cm, OB = 5 cm',
  ]),
];

describe('đề hình học thường gặp: đủ điểm, đúng quan hệ, giữ khi kéo', () => {
  for (const c of CASES)
    c.forms.forEach((form, i) =>
      it(`${c.id}.${i + 1} ${form.replace(/\s+/g, ' ').slice(0, 70)}`, () => {
        expect(judge(c, form), `${c.id}\n${form}`).toEqual([]);
      }),
    );
});
