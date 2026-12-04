/**
 * Đề khó (vào 10, lớp 8–9, lớp 11) viết ba kiểu: văn xuôi, kí hiệu gọn, không dấu. Mọi dạng phải dựng ra cùng một hình đúng tính chất.
 */
import {describe, expect, it} from 'vitest';
import {judge, type SymbolCase} from './geoSymbolChecks';
export const HARD: SymbolCase[] = [
  {id: 'H01', from: 'vào 10: H đối xứng qua trung điểm BC', pts: 'ABCDEFHMKO', checks: ['foot D A BC', 'foot E B AC', 'foot F C AB', 'mid M BC', 'mid M HK', 'onc O A B C K', 'mid O AK'], forms: [
    'Cho tam giác ABC nhọn (AB < AC) nội tiếp đường tròn (O), các đường cao AD, BE, CF cắt nhau tại H. Gọi M là trung điểm của BC, K là điểm đối xứng của H qua M.',
    'ΔABC nhọn (AB < AC) nt (O); đcao AD, BE, CF ∩ tại H; M: tđ BC; K: đx của H qua M',
    'tam giac abc nhon (ab < ac) noi tiep (o), cac duong cao ad, be, cf cat nhau tai h, m la trung diem bc, k doi xung voi h qua m']},
  {id: 'H02', from: 'vào 10: tiếp tuyến + cát tuyến', pts: 'ABCDHIMO', checks: ['tan MA O', 'tan MB O', 'onc O A B C D', 'col M C D', 'in C MD', 'mid I CD', 'x H MO AB', 'perp OI CD', 'perp MO AB'], forms: [
    'Từ điểm M nằm ngoài đường tròn (O) kẻ hai tiếp tuyến MA, MB (A, B là tiếp điểm) và cát tuyến MCD (C nằm giữa M và D). Gọi I là trung điểm của CD, H là giao điểm của MO và AB.',
    'M ngoài (O); MA, MB: tt (A, B: tiếp điểm); cát tuyến MCD (C giữa M, D); I: tđ CD; H = MO ∩ AB',
    'tu diem m nam ngoai duong tron (o) ke hai tiep tuyen ma, mb (a, b la tiep diem) va cat tuyen mcd (c nam giua m va d). goi i la trung diem cd, h la giao diem cua mo va ab']},
  {id: 'H03', from: 'lớp 9: đường tròn đường kính đường cao', pts: 'ABCEFH', checks: ['perp AB AC', 'foot H A BC', 'cyc A H E F', 'in E AB', 'in F AC', 'perp HE AB', 'perp HF AC'], forms: [
    'Cho tam giác ABC vuông tại A, đường cao AH. Đường tròn đường kính AH cắt AB, AC lần lượt tại E và F.',
    'ΔABC vuông tại A, AH ⊥ BC; đtr đk AH ∩ AB = E, ∩ AC = F',
    'tam giac abc vuong tai a, duong cao ah. duong tron duong kinh ah cat ab, ac lan luot tai e va f']},
  {id: 'H04', from: 'lớp 8: hình vuông, đường vuông góc', pts: 'ABCDMN', checks: ['sq ABCD', 'in M BC', 'perp AN AM', 'on N CD'], forms: [
    'Cho hình vuông ABCD, M là điểm thuộc cạnh BC. Đường thẳng qua A vuông góc với AM cắt đường thẳng CD tại N.',
    'hv ABCD; M ∈ BC; đường thẳng qua A ⊥ AM cắt CD tại N',
    'cho hinh vuong abcd, m thuoc canh bc. duong thang qua a vuong goc voi am cat duong thang cd tai n']},
  {id: 'H05', from: 'lớp 8: tâm nội tiếp, song song', pts: 'ABCDEIMN', checks: ['bis D A BC', 'inc I ABC', 'par MN BC', 'on M AB', 'on N AC', 'col M I N'], forms: [
    'Cho tam giác ABC, các phân giác AD, BE cắt nhau tại I. Qua I kẻ đường thẳng song song với BC cắt AB, AC lần lượt tại M, N.',
    'ΔABC; pg AD, BE ∩ tại I; qua I kẻ đường thẳng // BC cắt AB, AC lần lượt tại M, N',
    'tam giac abc, cac phan giac ad, be cat nhau tai i. qua i ke duong thang song song voi bc cat ab, ac lan luot tai m, n']},
  {id: 'H06', from: 'vào 10: nửa đường tròn, đường tròn đường kính CH', pts: 'ABCHMNO', checks: ['mid O AB', 'onc O A B C', 'foot H C AB', 'cyc C H M N', 'in M AC', 'in N BC'], forms: [
    'Cho nửa đường tròn (O) đường kính AB, C là một điểm trên nửa đường tròn. Gọi H là hình chiếu của C trên AB. Đường tròn đường kính CH cắt AC, BC lần lượt tại M, N.',
    'nửa (O) đk AB; C ∈ nửa (O); H: hình chiếu của C trên AB; đtr đk CH cắt AC, BC lần lượt tại M, N',
    'cho nua duong tron (o) duong kinh ab, c la mot diem tren nua duong tron. goi h la hinh chieu cua c tren ab. duong tron duong kinh ch cat ac, bc lan luot tai m, n']},
  {id: 'H07', from: 'HSG: đường đối trung', pts: 'ABCDOT', checks: ['tan TB O', 'tan TC O', 'onc O A B C D', 'col A T D'], forms: [
    'Cho tam giác ABC nội tiếp đường tròn (O). Các tiếp tuyến tại B và C của (O) cắt nhau tại T. Đường thẳng AT cắt (O) tại điểm thứ hai D.',
    'ΔABC nt (O); tt tại B, tt tại C cắt nhau tại T; AT ∩ (O) = D (D ≠ A)',
    'cho tam giac abc noi tiep duong tron (o). cac tiep tuyen tai b va c cua (o) cat nhau tai t. at cat (o) tai diem thu hai d']},
  {id: 'H08', from: 'lớp 8: hình bình hành, tỉ số', pts: 'ABCDEF', checks: ['para ABCD', 'in E AB', 'ratio AB AE 3', 'x F DE AC'], forms: [
    'Cho hình bình hành ABCD. Lấy điểm E trên cạnh AB sao cho AE = 1/3 AB. DE cắt AC tại F.',
    'hbh ABCD; E ∈ AB, AE = AB/3; DE ∩ AC = F',
    'cho hinh binh hanh abcd, diem e tren canh ab sao cho ae = 1/3 ab. de cat ac tai f']},
  {id: 'H09', from: 'lớp 8: tam giác đều, hình chiếu', pts: 'ABCHKMO', checks: ['eq AB BC CA', 'in M BC', 'foot H M AB', 'foot K M AC', 'mid O AM'], forms: [
    'Cho tam giác đều ABC, M là điểm trên cạnh BC. Kẻ MH vuông góc với AB tại H, MK vuông góc với AC tại K. Gọi O là trung điểm của AM.',
    'ΔABC đều; M ∈ BC; MH ⊥ AB tại H; MK ⊥ AC tại K; O: tđ AM',
    'tam giac deu abc, m thuoc canh bc, ke mh vuong goc ab tai h, mk vuong goc ac tai k, o la trung diem am']},
  {id: 'H10', from: 'lớp 9: hai đường tròn cắt nhau', pts: "ABCDOO'", checks: ['onc O A B C', "onc O' A B D", 'mid O AC', "mid O' AD", 'col C B D'], forms: [
    "Cho hai đường tròn (O) và (O') cắt nhau tại A và B. Vẽ đường kính AC của (O) và đường kính AD của (O').",
    "(O) ∩ (O') = {A; B}; AC: đk của (O); AD: đk của (O')",
    "hai duong tron (o) va (o') cat nhau tai a va b. ve duong kinh ac cua (o) va duong kinh ad cua (o')"]},
  {id: 'H11', from: 'lớp 8: trọng tâm, Ta-lét', pts: 'ABCGMPQ', checks: ['mid M BC', 'cen G ABC', 'par PQ BC', 'col P G Q', 'on P AB', 'on Q AC', 'ratio BC PQ 1.5'], forms: [
    'Cho tam giác ABC, trung tuyến AM, G là trọng tâm. Qua G kẻ đường thẳng song song với BC cắt AB, AC lần lượt tại P và Q.',
    'ΔABC; AM: trung tuyến; G: trọng tâm; qua G kẻ đường thẳng // BC cắt AB, AC lần lượt tại P, Q',
    'tam giac abc, trung tuyen am, g la trong tam. qua g ke duong thang song song bc cat ab, ac lan luot tai p va q']},
  {id: 'H12', from: 'lớp 9: đường tròn đường kính BC, trực tâm', pts: 'ABCDEFHO', checks: ['mid O BC', 'onc O B C E F', 'x H BE CF', 'x D AH BC', 'perp AD BC'], forms: [
    'Cho tam giác ABC nhọn. Đường tròn (O) đường kính BC cắt AB, AC lần lượt tại F và E. BE cắt CF tại H, AH cắt BC tại D.',
    'ΔABC nhọn; (O) đk BC cắt AB, AC lần lượt tại F, E; BE ∩ CF = H; AH ∩ BC = D',
    'tam giac abc nhon. duong tron (o) duong kinh bc cat ab, ac lan luot tai f va e. be cat cf tai h, ah cat bc tai d']},
  {id: 'H13', from: 'lớp 8: trung trực cạnh huyền', pts: 'ABCDEM', checks: ['perp AB AC', 'lt AB AC', 'mid M BC', 'perp DM BC', 'on D AC', 'on E AB', 'col D M E'], forms: [
    'Cho tam giác ABC vuông tại A (AB < AC), M là trung điểm của BC. Đường thẳng qua M vuông góc với BC cắt AC tại D và cắt đường thẳng AB tại E.',
    'ΔABC vuông tại A (AB < AC); M: tđ BC; đường thẳng qua M ⊥ BC cắt AC tại D, cắt AB tại E',
    'tam giac abc vuong tai a (ab < ac), m la trung diem bc. duong thang qua m vuong goc voi bc cat ac tai d va cat duong thang ab tai e']},
  {id: 'H14', from: 'lớp 11: chóp, thiết diện qua trung điểm', pts: 'ABCDSMN', checks: ['sq ABCD', 'pperp SA ABC', 'ratio SA AB √2', 'mid M SB', 'mid N SD'], forms: [
    'Cho hình chóp S.ABCD có đáy ABCD là hình vuông cạnh a, SA vuông góc với mặt phẳng đáy, SA = a√2. Gọi M, N lần lượt là trung điểm của SB, SD.',
    'S.ABCD; ABCD: hv cạnh a; SA ⊥ (ABCD); SA = a√2; M, N: tđ SB, SD',
    'hinh chop s.abcd co day abcd la hinh vuong canh a, sa vuong goc voi day, sa = a√2. goi m, n lan luot la trung diem sb, sd']},
  {id: 'H15', from: 'lớp 11: tứ diện, trọng tâm', pts: 'ABCDGMN', checks: ['mid M AB', 'mid N CD', 'mid G MN'], forms: [
    'Cho tứ diện ABCD. Gọi M, N lần lượt là trung điểm của AB và CD, G là trung điểm của MN.',
    'tứ diện ABCD; M: tđ AB; N: tđ CD; G: tđ MN',
    'cho tu dien abcd, goi m, n lan luot la trung diem ab va cd, g la trung diem mn']},

  {id: 'H16', from: 'vào 10: nửa đường tròn, hai tiếp tuyến Ax By', pts: 'ABCDMO', checks: ['mid O AB', 'onc O A B M', 'perp AC AB', 'perp BD AB', 'tan CM O', 'col C M D'], forms: [
    'Cho nửa đường tròn (O) đường kính AB. Kẻ các tiếp tuyến Ax, By với nửa đường tròn. Lấy điểm M trên nửa đường tròn, tiếp tuyến tại M cắt Ax, By lần lượt tại C và D.',
    'nửa (O) đk AB; Ax, By: tt; M ∈ nửa (O); tt tại M cắt Ax, By lần lượt tại C, D',
    'cho nua duong tron (o) duong kinh ab, ke cac tiep tuyen ax, by. lay diem m tren nua duong tron, tiep tuyen tai m cat ax, by lan luot tai c va d']},
  {id: 'H17', from: 'vào 10: tứ giác nội tiếp có đường kính', pts: 'ABCDEO', checks: ['onc O A B C D', 'mid O AD', 'x E AC BD'], forms: [
    'Cho tứ giác ABCD nội tiếp đường tròn (O) đường kính AD. Hai đường chéo AC và BD cắt nhau tại E.',
    'tứ giác ABCD nt (O) đk AD; AC ∩ BD = E',
    'cho tu giac abcd noi tiep duong tron (o) duong kinh ad, hai duong cheo ac va bd cat nhau tai e']},
  {id: 'H18', from: 'lớp 8: tam giác vuông, phân giác', pts: 'ABCD', checks: ['perp AB AC', 'bis D A BC', 'in D BC'], forms: [
    'Cho tam giác ABC vuông tại A, đường phân giác AD (D thuộc BC).',
    'ΔABC vuông tại A; AD: phân giác (D ∈ BC)',
    'tam giac abc vuong tai a, duong phan giac ad (d thuoc bc)']},
  {id: 'H19', from: 'lớp 9: đường tròn nội tiếp', pts: 'ABCIDEF', checks: ['inc I ABC', 'foot D I BC', 'foot E I CA', 'foot F I AB'], forms: [
    'Cho tam giác ABC, đường tròn (I) nội tiếp tam giác tiếp xúc với BC, CA, AB lần lượt tại D, E, F.',
    'ΔABC; (I) nội tiếp ΔABC, tiếp xúc BC, CA, AB lần lượt tại D, E, F',
    'cho tam giac abc, duong tron (i) noi tiep tam giac tiep xuc voi bc, ca, ab lan luot tai d, e, f']},
  {id: 'H20', from: 'lớp 8: hình thang, đường trung bình', pts: 'ABCDMN', checks: ['par AB CD', 'mid M AD', 'mid N BC', 'par MN AB'], forms: [
    'Cho hình thang ABCD (AB // CD). Gọi M, N lần lượt là trung điểm của AD và BC.',
    'hình thang ABCD (AB // CD); M, N: tđ AD, BC',
    'cho hinh thang abcd (ab // cd), goi m, n lan luot la trung diem cua ad va bc']},
  {id: 'H21', from: 'lớp 8: hình chữ nhật, hình chiếu', pts: 'ABCDH', checks: ['rect ABCD', 'foot H A BD'], forms: [
    'Cho hình chữ nhật ABCD. Kẻ AH vuông góc với BD tại H.',
    'HCN ABCD; AH ⊥ BD tại H',
    'cho hinh chu nhat abcd, ke ah vuong goc voi bd tai h']},
  {id: 'H22', from: 'vào 10: tiếp tuyến từ điểm ngoài, đường kính', pts: 'ABCMO', checks: ['tan MA O', 'tan MB O', 'mid O AC', 'onc O A B C', 'par BC MO'], forms: [
    'Từ điểm M nằm ngoài đường tròn (O), kẻ hai tiếp tuyến MA, MB với đường tròn (A, B là các tiếp điểm). Kẻ đường kính AC của (O).',
    'M ngoài (O); MA, MB: tt của (O) (A, B: tiếp điểm); đk AC',
    'tu diem m nam ngoai duong tron (o) ke hai tiep tuyen ma, mb (a, b la tiep diem). ke duong kinh ac']},
  {id: 'H23', from: 'lớp 9: tam giác vuông, hệ thức lượng', pts: 'ABCHDE', checks: ['perp AB AC', 'foot H A BC', 'foot D H AB', 'foot E H AC', 'rect ADHE'], forms: [
    'Cho tam giác ABC vuông tại A, đường cao AH. Kẻ HD vuông góc với AB tại D, HE vuông góc với AC tại E.',
    'ΔABC vuông tại A, đcao AH; HD ⊥ AB tại D; HE ⊥ AC tại E',
    'tam giac abc vuong tai a, duong cao ah. ke hd vuong goc ab tai d, he vuong goc ac tai e']},
  {id: 'H24', from: 'vào 10: điểm chính giữa cung', pts: 'ABCMO', checks: ['onc O A B C M', 'eq MB MC'], forms: [
    'Cho tam giác ABC nội tiếp đường tròn (O). Gọi M là điểm chính giữa của cung BC không chứa A.',
    'ΔABC nt (O); M: điểm chính giữa ⌢BC không chứa A',
    'cho tam giac abc noi tiep duong tron (o), goi m la diem chinh giua cung bc khong chua a']},
  {id: 'H25', from: 'lớp 8: hình bình hành, hai đường chéo', pts: 'ABCDOMN', checks: ['para ABCD', 'x O AC BD', 'mid M AB', 'mid N CD', 'mid O MN'], forms: [
    'Cho hình bình hành ABCD có O là giao điểm hai đường chéo. Gọi M, N lần lượt là trung điểm của AB, CD.',
    'hbh ABCD; O = AC ∩ BD; M, N: tđ AB, CD',
    'cho hinh binh hanh abcd co o la giao diem hai duong cheo, goi m, n lan luot la trung diem ab, cd']},
  {id: 'H26', from: 'lớp 11: lăng trụ đứng', pts: "ABCA'B'C'M", checks: ["pperp AA' ABC", "par AA' BB'", "mid M B'C'"], forms: [
    "Cho lăng trụ đứng ABC.A'B'C' có đáy là tam giác đều cạnh a, AA' = 2a. Gọi M là trung điểm của B'C'.",
    "lăng trụ đứng ABC.A'B'C', đáy ΔABC đều cạnh a, AA' = 2a; M: tđ B'C'",
    "cho lang tru dung abc.a'b'c' co day la tam giac deu canh a, aa' = 2a, goi m la trung diem b'c'"]},
  {id: 'H27', from: 'lớp 11: chóp tam giác đều', pts: 'SABCGM', checks: ['eq AB BC CA', 'eq SA SB SC', 'cen G ABC', 'pperp SG ABC', 'mid M BC'], forms: [
    'Cho hình chóp tam giác đều S.ABC, G là trọng tâm tam giác ABC, M là trung điểm BC.',
    'chóp tam giác đều S.ABC; G: trọng tâm ΔABC; M: tđ BC',
    'cho hinh chop tam giac deu s.abc, g la trong tam tam giac abc, m la trung diem bc']},
  {id: 'H28', from: 'vào 10: đường tròn ngoại tiếp tam giác vuông', pts: 'ABCMO', checks: ['perp AB AC', 'mid O BC', 'onc O A B C', 'mid M AB', 'perp OM AB'], forms: [
    'Cho tam giác ABC vuông tại A nội tiếp đường tròn (O). Gọi M là trung điểm của AB.',
    'ΔABC vuông tại A nt (O); M: tđ AB',
    'cho tam giac abc vuong tai a noi tiep duong tron (o), goi m la trung diem ab']},
  {id: 'H29', from: 'lớp 7: tam giác cân, trung tuyến', pts: 'ABCMDE', checks: ['eq AB AC', 'mid M BC', 'foot D M AB', 'foot E M AC', 'eq MD ME'], forms: [
    'Cho tam giác ABC cân tại A, M là trung điểm của BC. Kẻ MD vuông góc với AB tại D, ME vuông góc với AC tại E.',
    'ΔABC cân tại A; M: tđ BC; MD ⊥ AB tại D; ME ⊥ AC tại E',
    'tam giac abc can tai a, m la trung diem bc, ke md vuong goc ab tai d, me vuong goc ac tai e']},
  {id: 'H30', from: 'vào 10: dây vuông góc đường kính', pts: 'ABCDHO', checks: ['mid O AB', 'onc O A B C D', 'perp CD AB', 'x H CD AB', 'mid H CD'], forms: [
    'Cho đường tròn (O) đường kính AB, dây CD vuông góc với AB tại H.',
    '(O) đk AB; dây CD ⊥ AB tại H',
    'cho duong tron (o) duong kinh ab, day cd vuong goc voi ab tai h']},
];
describe('đề khó: văn xuôi, kí hiệu, không dấu', () => {
  for (const c of HARD)
    c.forms.forEach((f, i) => {
      it(`${c.id}#${i} ${c.from}`, () => {
        expect(judge(c, f)).toEqual([]);
      });
    });
});
