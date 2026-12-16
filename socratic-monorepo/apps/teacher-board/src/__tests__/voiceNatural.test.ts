/**
 * Câu nói tự nhiên của thầy cô: chữ đệm ("ờ", "nhé", "tầm", "khoảng", "cái"), thông tin thừa, nói vòng.
 * Mỗi dòng: câu, mô hình đang mở (nếu có), mô hình + tham số mong đợi (null = không phải lệnh).
 */
import {describe, expect, it} from 'vitest';
import {interpretSpeech} from '../utils/voice/speechModels';

type Case = [string, string | undefined, string | null, Record<string, number>?];

const CASES: Case[] = [
  // thanh trượt: chữ đệm trước số ("tầm" đọc như "tám"), "chục"
  ['con lắc lò xo dao động với biên độ khoảng chừng 6 cm, chu kì tầm 1,5 s', undefined, 'PHYS_SHM', {A: 6, T: 1.5}],
  ['ờm, con lắc lò xo nha, biên độ cỡ chừng năm phân, chu kỳ khoảng hai giây rưỡi', undefined, 'PHYS_SHM', {A: 5, T: 2.5}],
  ['ờ biên độ tầm tám phân', 'PHYS_SHM', 'PHYS_SHM', {A: 8}],
  ['chu kì tầm ba giây', 'PHYS_SHM', 'PHYS_SHM', {T: 3}],
  ['rơi tự do nhé, thả viên bi ở độ cao chừng hai chục mét', undefined, 'PHYS_FREE_FALL', {h: 20}],
  ['rơi tự do, độ cao, ừm, để cô nghĩ đã, khoảng ba chục mét', undefined, 'PHYS_FREE_FALL', {h: 30}],
  ['ờ các em chú ý nhé, bây giờ cô có một cái đòn bẩy, à, cánh tay đòn bên trái dài khoảng 50 cm, bên phải thì 80 cm nhé, rồi treo hai vật nặng lần lượt là 10 kg với 50 kg', undefined, 'PHYS_MOMENT_LEVER', {d1: 0.5, d2: 0.8, m1: 10, m2: 50}],
  ['đòn bẩy nhé, ờ vật bên trái 10 kg, cách điểm tựa ừm 20 phân', undefined, 'PHYS_MOMENT_LEVER', {d1: 0.2, m1: 10}],
  ['mạch điện một chiều có nguồn suất điện động 12 vôn, điện trở trong 1 ôm, mạch ngoài 5 ôm', undefined, 'PHYS_DC_CIRCUIT', {E: 12, r: 1, R1: 5}],
  // chuyện ngoài lề khi đang mở mô hình
  ['tầm 3 giờ chiều mình nghỉ', 'PHYS_SHM', null],
  ['năm 2024 các em thi tốt nhé', 'PHYS_SHM', null],
  ['hôm nay là ngày 16', 'PHYS_SHM', null],
  ['các em tính giúp cô vận tốc cực đại', 'PHYS_SHM', null],
  ['tìm giá trị của chu kì', 'PHYS_SHM', null],
  // chuỗi bước
  ['bước số 3', 'CHEM_INDUSTRIAL_PROCESS', 'CHEM_INDUSTRIAL_PROCESS', {step: 2, stepRel: 0}],
  ['ờ chuyển sang bước thứ tư đi em', 'CHEM_INDUSTRIAL_PROCESS', 'CHEM_INDUSTRIAL_PROCESS', {step: 3, stepRel: 0}],
  ['à khoan, quay lại bước trước một chút', 'CHEM_INDUSTRIAL_PROCESS', 'CHEM_INDUSTRIAL_PROCESS', {stepRel: -1}],
  ['bạn nào lên bảng làm bài 3 nào', 'CHEM_INDUSTRIAL_PROCESS', null],
  // giải phẫu: chữ đệm giữa động từ và tên nhóm, "tách … ra", nhiều nhóm
  ['giờ ẩn cái lồng ngực đi cho dễ nhìn', 'BIO_SKELETON', 'BIO_SKELETON', {g2: 0}],
  ['được rồi giờ hiện lại cái lồng ngực lên', 'BIO_SKELETON', 'BIO_SKELETON', {g2: 1}],
  ['ẩn hết cột sống với lồng ngực đi', 'BIO_SKELETON', 'BIO_SKELETON', {g1: 0, g2: 0}],
  ['tách các xương ra xem nào', 'BIO_SKELETON', 'BIO_SKELETON', {explode: 1}],
  ['ghép tất cả lại như cũ', 'BIO_SKELETON', 'BIO_SKELETON', {explode: 0}],
  ['bấm vào cái xương đùi giúp cô', 'BIO_SKELETON', 'BIO_SKELETON', {part: 31, partN: 1}],
  ['cái này là ruột non hả, à không, ruột già', 'BIO_DIGESTIVE_SYSTEM', 'BIO_DIGESTIVE_SYSTEM', {part: 8}],
  ['2 bạn bàn cuối', 'BIO_DIGESTIVE_SYSTEM', null],
  // bảng tra: "tìm cho cô" là lệnh chọn; "có" không phải Co
  ['các em tìm cho cô nguyên tố natri', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {cell: 11}],
  ['tìm giúp cô nguyên tố có ký hiệu là Fe', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {cell: 26}],
  ['nguyên tố có số hiệu nguyên tử bằng 8', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {cell: 8}],
  ['cho cô xem nguyên tố sắt, sắt có số hiệu là 26', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {cell: 26}],
  ['nguyên tố có độ âm điện lớn nhất là nguyên tố nào', 'CHEM_PERIODIC_TABLE', null],
  ['cô có một câu hỏi, các em tìm xem nguyên tố nào nhẹ nhất', 'CHEM_PERIODIC_TABLE', null],
  ['các em trật tự', 'CHEM_PERIODIC_TABLE', null],
  // đợt 2: tăng/giảm, "mỗi bên", trái nghĩa trong nhãn, chữ bỏ dấu trùng tên mô hình
  ['giảm biên độ xuống còn 2 phân', 'PHYS_SHM', 'PHYS_SHM', {A: 2}],
  ['tăng chu kì lên 3 giây nha', 'PHYS_SHM', 'PHYS_SHM', {T: 3}],
  ['cô đi xuống cuối lớp nhé', 'PHYS_SHM', null],
  ['đòn bẩy, mỗi bên 5 kg', undefined, 'PHYS_MOMENT_LEVER', {m1: 5, m2: 5}],
  ['đòn bẩy hai bên đều cách điểm tựa 40 cm', undefined, 'PHYS_MOMENT_LEVER', {d1: 0.4, d2: 0.4}],
  ['đòn bẩy, hai bên treo 3 kg và 5 kg', undefined, 'PHYS_MOMENT_LEVER', {m1: 3, m2: 5}],
  ['đòn bẩy, mỗi vật 2 kg, cách điểm tựa lần lượt 30 và 60 cm', undefined, 'PHYS_MOMENT_LEVER', {d1: 0.3, d2: 0.6, m1: 2, m2: 2}],
  ['một cái mạch điện, nguồn 9 vôn, điện trở 3 ôm', undefined, 'PHYS_DC_CIRCUIT', {E: 9}],
  ['mạch điện một chiều, suất điện động 6 vôn, điện trở ngoài 4 ôm', undefined, 'PHYS_DC_CIRCUIT', {E: 6, R1: 4}],
  ['lùi lại hai bước', 'CHEM_INDUSTRIAL_PROCESS', 'CHEM_INDUSTRIAL_PROCESS', {stepRel: -2}],
  ['tiến thêm 2 bước nữa', 'CHEM_INDUSTRIAL_PROCESS', 'CHEM_INDUSTRIAL_PROCESS', {stepRel: 2}],
  ['đi tiếp 2 bước', 'CHEM_INDUSTRIAL_PROCESS', 'CHEM_INDUSTRIAL_PROCESS', {stepRel: 2}],
  ['các em lùi xuống bàn dưới', 'CHEM_INDUSTRIAL_PROCESS', null],
  ['bỏ chọn cái gan đi', 'BIO_DIGESTIVE_SYSTEM', 'BIO_DIGESTIVE_SYSTEM', {part: 0}],
  ['cho hiện hết các xương lên', 'BIO_SKELETON', 'BIO_SKELETON', {g0: 1, g1: 1, g2: 1, g3: 1, g4: 1}],
  ['ẩn đầu đi', 'BIO_SKELETON', 'BIO_SKELETON', {g0: 0}],
  ['ẩn tay đi', 'BIO_SKELETON', 'BIO_SKELETON', {g3: 0}],
  ['tắt xương chi trên với xương chi dưới', 'BIO_SKELETON', 'BIO_SKELETON', {g3: 0, g4: 0}],
  ['hủy chọn ô natri', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {cell: 0}],
  ['tô màu theo khối lượng nguyên tử', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {color: 1}],
  ['bỏ tô màu đi', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {color: 0}],
  ['có ba bạn chưa nộp bài', 'CHEM_PERIODIC_TABLE', null],
  ['bạn Na lên bảng', 'CHEM_PERIODIC_TABLE', null],
  // đợt 3: chữ Hy Lạp đọc thành lời, câu hỏi đuôi, mã viết hoa không từ dẫn
  ['khe Young nhé, cho lambda bằng 0,5 micro mét', undefined, 'PHYS_YOUNG_INTERFERENCE', {lam: 500}],
  ['giao thoa khe Young, bước sóng chừng 600 nano mét, khoảng cách hai khe 1 mi li mét', undefined, 'PHYS_YOUNG_INTERFERENCE', {lam: 600, a: 1}],
  ['tụ điện có điện dung tầm hai mươi mi crô fa ra nhé các em', undefined, 'PHYS_CAPACITOR', {C: 20}],
  ['cái này 5 cm hay 6 cm nhỉ', 'PHYS_SHM', null],
  ['biên độ 5 cm phải không các em', 'PHYS_SHM', null],
  ['biên độ năm, chu kì hai', 'PHYS_SHM', 'PHYS_SHM', {A: 5, T: 2}],
  ['bài 2 trang 15', 'PHYS_SHM', null],
  ['tim đập 70 lần một phút', 'BIO_HEART_CIRCULATION', null],
  ['chọn tâm nhĩ phải, à nhầm, tâm nhĩ trái', 'BIO_HEART_CIRCULATION', 'BIO_HEART_CIRCULATION', {part: 9}],
  ['chọn nhôm, à không, chọn magie', 'CHEM_PERIODIC_TABLE', 'CHEM_PERIODIC_TABLE', {cell: 12}],
  ['không phải AUG mà là UGA', 'BIO_GENETIC_CODE_TABLE', 'BIO_GENETIC_CODE_TABLE', {cell: 15}],
];

describe('câu nói tự nhiên (chữ đệm, thông tin thừa)', () => {
  it.each(CASES)('%s', (text, open, id, params) => {
    const r = interpretSpeech(text, open);
    if (id === null) {
      expect(r?.params ?? {}).toEqual({});
      return;
    }
    expect(r?.templateId).toBe(id);
    expect(r!.params).toMatchObject(params!);
    expect(r!.warnings).toEqual([]);
  });

  it('nói tên mô hình kèm số không khớp thanh trượt nào: báo mô hình chỉnh được gì', () => {
    const r = interpretSpeech('cho em một con lắc lò xo, khối lượng 200 gam, độ cứng 50 niu tơn trên mét');
    expect(r?.templateId).toBe('PHYS_SHM');
    expect(r!.params).toEqual({});
    expect(r!.warnings.join(' ')).toMatch(/chỉnh được: Biên độ A \(cm\), Chu kì T \(s\)/);
  });
});
