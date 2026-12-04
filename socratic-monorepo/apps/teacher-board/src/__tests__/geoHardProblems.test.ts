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
];
describe('đề khó: văn xuôi, kí hiệu, không dấu', () => {
  for (const c of HARD)
    c.forms.forEach((f, i) => {
      it(`${c.id}#${i} ${c.from}`, () => {
        expect(judge(c, f)).toEqual([]);
      });
    });
});
