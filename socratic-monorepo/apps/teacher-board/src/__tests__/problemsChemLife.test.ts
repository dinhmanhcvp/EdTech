/** Đề Hóa, Sinh nhiều cách nói → đúng mô hình, đúng số liệu, dựng được cảnh; câu ngoài nhóm thì không nhận. */
import {describe, expect, it} from 'vitest';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import {initialP, initialS} from '../engines/families/Controls';
import {chemLife} from '../utils/problem/chemLife';
import {parseProblem} from '../utils/problem/text';

/** [đề, templateId (chuỗi con), số mong đợi, chữ phải có] */
type Row = [string, string, Record<string, unknown>?, string[]?];
const CASES: Row[] = [
  // Hóa
  ['Điện phân nóng chảy nhôm oxit với dòng điện 10 ampe trong 1 giờ, tính khối lượng nhôm thu được.', 'CHEM_ELECTROLYSIS', {I: 10, tm: 60, cell: 'al2o3'}],
  ['Người ta điện phân dung dịch muối ăn có màng ngăn, I bằng hai ampe, thời gian ba mươi phút. Khí gì thoát ra?', 'CHEM_ELECTROLYSIS', {I: 2, tm: 30, cell: 'nacl'}],
  ['điện phân CuSO4 cường độ 1,5 A thời gian 1930 giây', 'CHEM_ELECTROLYSIS', {I: 1.5, tm: 32.17}],
  ['Cho pin Zn - Cu nối bằng cầu muối, suất điện động chuẩn bằng bao nhiêu?', 'DRAWN_GALVANIC', undefined, ['"L":"Zn"', '"R":"Cu"']],
  ['Pin điện hóa tạo bởi thanh bạc trong dung dịch bạc nitrat và thanh sắt trong muối sắt hai', 'DRAWN_GALVANIC', undefined, ['"L":"Fe"', '"R":"Ag"']],
  ['Vẽ giản đồ năng lượng của phản ứng tỏa ra 90 kJ/mol, năng lượng hoạt hóa là 60 ki lô jun trên mol.', 'DRAWN_ENERGY', {Ea: 60, dH: -90}],
  ['Phản ứng thu nhiệt có biến thiên enthalpy 50 kJ/mol và năng lượng hoạt hóa 120 kJ/mol', 'DRAWN_ENERGY', {Ea: 120, dH: 50}],
  ['Nguyên tử clo có Z bằng 17, hãy vẽ mô hình vỏ nguyên tử', 'DRAWN_BOHR', {z: 17, e: 17}],
  ['Viết cấu hình electron của ion Mg2+ biết số hiệu nguyên tử của magie là 12', 'DRAWN_BOHR', {z: 12, e: 10}],
  ['Tổng số hạt trong nguyên tử X là 52, số hạt mang điện nhiều hơn số hạt không mang điện là 16. Tìm X', 'DRAWN_BOHR', {z: 6}],
  ['Nguyên tử sắt có số hiệu nguyên tử 26, viết cấu hình electron', 'CHEM_ATOM_STRUCTURE', {z: 26}],
  ['Vẽ công thức Lewis của phân tử nước và cho biết góc liên kết', 'DRAWN_LEWIS', undefined, ['H2O']],
  ['Phân tử CO2 có dạng hình học gì?', 'DRAWN_LEWIS', undefined, ['CO2']],
  ['Viết công thức cấu tạo của etanol', 'DRAWN_ORGANIC', undefined, ['OH']],
  ['Cho biết cấu tạo phân tử axit axetic', 'DRAWN_ORGANIC', undefined, ['COOH']],
  ['Vẽ công thức cấu tạo của benzen', 'DRAWN_ORGANIC'],
  ['Viết công thức cấu tạo của propene', 'DRAWN_ORGANIC'],
  ['Khi tăng áp suất thì cân bằng 2NO2 ⇌ N2O4 chuyển dịch theo chiều nào?', '*'],
  ['Cho phản ứng thuận nghịch có hằng số cân bằng Kc bằng 10, ban đầu chỉ có chất đầu', 'CHEM_EQUILIBRIUM_GENERAL', {logK: 1}],
  ['Tăng nhiệt độ lên 57 độ C thì tốc độ phản ứng giữa kẽm và axit thay đổi ra sao?', 'CHEM_KINETICS', {T: 330}],
  ['Chuẩn độ 25 ml dung dịch HCl bằng NaOH 0,1 M', 'CHEM_EQUILIBRIUM_TITRATION'],
  ['Dung dịch đệm của axit có Ka bằng 1,8.10^-5, tính pH', 'CHEM_ACID_BASE', {pKa: 4.74}],
  ['Cho một đinh sắt vào ống nghiệm đựng dung dịch đồng hai sunfat', '*', undefined, ['Fe', 'CuSO4']],
  ['Sục khí cacbonic vào nước vôi trong cho tới dư', '*', undefined, ['CO2', 'Ca(OH)2']],
  ['Nung đá vôi ở nhiệt độ cao thì xảy ra phản ứng nào', '*', undefined, ['CaCO3']],
  ['Thả một mẩu natri vào cốc nước', '*', undefined, ['Na', 'H2O']],
  ['Trung hòa dung dịch axit sunfuric bằng dung dịch natri hiđroxit', '*', undefined, ['H2SO4', 'NaOH']],
  ['Cho 5,4 gam nhôm phản ứng hoàn toàn với khí oxi', '*', undefined, ['Al', 'O2']],
  // Sinh
  ['Ở đậu Hà Lan cho cây AaBb lai phân tích', 'DRAWN_CROSS', undefined, ['"p1":"AaBb"', '"p2":"aabb"']],
  ['Phép lai AaBbDd x AaBbDd cho đời con bao nhiêu kiểu gene', 'DRAWN_PAIRS', undefined, ['"b":["Aa","Aa","Aa"]']],
  ['Ở một loài, gene A quy định thân cao trội hoàn toàn so với a quy định thân thấp. Cho cây thân cao thuần chủng lai với cây thân thấp, F1 tự thụ phấn. Tìm tỉ lệ F2.', 'DRAWN_CROSS', undefined, ['"p1":"Aa"', '"p2":"Aa"']],
  ['Cho cây hoa đỏ lai với cây hoa trắng, F1 toàn hoa hồng. Đây là hiện tượng trội không hoàn toàn, cho F1 tự thụ phấn.', 'DRAWN_CROSS', undefined, ['"half":true']],
  ['Cho cây hạt vàng vỏ trơn dị hợp hai cặp gene tự thụ phấn', 'DRAWN_CROSS', undefined, ['"genes":2', '"p1":"AaBb"']],
  ['Ruồi giấm cái mắt đỏ dị hợp giao phối với ruồi đực mắt trắng', 'DRAWN_CROSS', undefined, ['"p1":"Mm"', '"p2":"mY"']],
  ['Một người phụ nữ bình thường có bố bị máu khó đông lấy chồng bình thường, hỏi xác suất con trai mắc bệnh', 'DRAWN_CROSS', undefined, ['"p1":"Mm"', '"p2":"MY"']],
  ['Mẹ nhóm máu AB, bố nhóm máu O thì con có thể có nhóm máu nào', 'DRAWN_CROSS', undefined, ['"p1":"PQ"', '"p2":"ii"']],
  ['Ông nội bị mù màu, bà nội bình thường, bố mẹ bình thường sinh một con trai mù màu và hai con gái bình thường. Lập phả hệ.', 'DRAWN_PEDIGREE'],
  ['Vẽ phả hệ: bố bị bệnh, mẹ bình thường, sinh hai con trai bị bệnh và một con gái bình thường', 'DRAWN_PEDIGREE'],
  ['Cỏ → thỏ → cáo, nếu mất thỏ thì sao', 'DRAWN_CHAIN', undefined, ['thỏ']],
  ['Trong ruộng, lúa là thức ăn của sâu và chuột. Sâu là thức ăn của chim sâu. Chuột là thức ăn của rắn. Vẽ lưới thức ăn', 'DRAWN_WEB', undefined, ['rắn', 'lúa']],
  ['Châu chấu ăn cỏ, ếch ăn châu chấu, rắn ăn ếch', 'DRAWN_CHAIN', undefined, ['rắn']],
  ['Quần thể thỏ ban đầu có 20 cá thể, sức chứa tối đa 500 cá thể, hệ số tăng trưởng r = 0,3', 'DRAWN_GROWTH', {N0: 20, K: 500, r: 0.3}],
  ['Vi khuẩn tăng trưởng theo tiềm năng sinh học, quần thể ban đầu có 100 cá thể, tốc độ tăng trưởng 0,5', 'DRAWN_GROWTH', {N0: 100, r: 0.5}],
  ['Cá rô phi Việt Nam có giới hạn sinh thái từ 5,6 độ C đến 42 độ C, cực thuận 30 độ C', 'BIO_ECOLOGICAL_LIMITS', {tmin: 5.6, tmax: 42, topt: 30}],
  ['Trong quần thể ngẫu phối, tỉ lệ người bị bạch tạng là 4 phần trăm. Tính tần số allele', 'BIO_HARDY_WEINBERG'],
  ['Quần thể có 0,36AA : 0,48Aa : 0,16aa có cân bằng di truyền không', 'DRAWN_POOL', {x: 0.36, y: 0.48}, ['"way":"random"']],
  ['Một phân tử ADN nhân đôi 3 lần, tính số nucleotide môi trường cung cấp', 'DRAWN_DOUBLE', {k: 3}],
  ['Một đoạn gene phiên mã rồi dịch mã tạo chuỗi polypeptide', 'BIO_TRANSCRIPTION_TRANSLATION'],
  ['Một tế bào 2n bằng 8 đang giảm phân, hỏi số nhiễm sắc thể ở kì sau', 'BIO_MEIOSIS'],
  ['Quan sát tế bào rễ hành đang nguyên phân ở kì giữa', 'BIO_MITOSIS'],
  ['Hoạt tính của enzyme amylase thay đổi thế nào khi đun đến 70 độ C', 'BIO_ENZYME_ACTIVITY'],
  ['Máu đi qua tim trong vòng tuần hoàn kép như thế nào', 'BIO_HEART_CIRCULATION'],
];

const REJECT = [
  'Cho tam giác ABC vuông tại A, đường cao AH, tính BC',
  'Cho hàm số y bằng x bình trừ hai x, khảo sát và vẽ đồ thị',
  'Một vật khối lượng 2 kg trượt trên mặt phẳng nghiêng 30 độ',
  'Cho mạch điện gồm nguồn 12 V và điện trở 4 ôm mắc nối tiếp',
  'Con lắc đơn dài 1 mét dao động với biên độ góc nhỏ',
  'Một ô tô chuyển động thẳng đều với vận tốc 54 km/h',
  'Thấu kính hội tụ tiêu cự 10 cm, vật cách kính 30 cm',
  'Thế nào là nguyên phân?',
  'Các em hãy mở sách giáo khoa trang 45',
  'Hôm nay chúng ta kiểm tra bài cũ nhé',
  'Giải phương trình x bình cộng năm x cộng sáu bằng không',
  'Trong không gian Oxyz cho mặt cầu tâm I bán kính 3',
  'Một hộp có 5 bi đỏ và 3 bi xanh, lấy ngẫu nhiên hai viên',
  'Bạn An ăn hai quả táo mỗi ngày',
  'Hai điện tích điểm đặt cách nhau 10 cm trong không khí',
  'Sóng dừng trên dây dài 1,2 m có hai đầu cố định',
];

const read = (s: string) => chemLife(parseProblem(s));

describe('Hóa, Sinh: đề tự đặt', () => {
  it.each(CASES)('%s', (say, id, num, words) => {
    const r = read(say);
    expect(r, 'không đọc ra mô hình').not.toBeNull();
    if (id !== '*') expect(r!.bp.templateId).toBe(id);
    const meta = (r!.bp.meta ?? {}) as Record<string, unknown>;
    const fig = meta.drawn as Fig | undefined;
    const got: Record<string, unknown> = {...(meta.set as object), ...fig?.num};
    for (const [k, v] of Object.entries(num ?? {})) {
      if (typeof v === 'number') expect(got[k], JSON.stringify(got)).toBeCloseTo(v, 1);
      else expect(got[k]).toBe(v);
    }
    const all = JSON.stringify([r!.bp.recognizedLatex, meta]);
    for (const w of words ?? []) expect(all).toContain(w);
    if (fig && r!.bp.templateId.startsWith('DRAWN_')) {
      const scene = drawnScene(fig);
      const [p, s] = [initialP(scene), initialS(scene)];
      for (const t of [0, 1]) expect(scene.draw(p, t, s).length).toBeGreaterThan(0);
    }
  });
  it.each(REJECT)('không nhận: %s', (say) => expect(read(say)).toBeNull());
});
