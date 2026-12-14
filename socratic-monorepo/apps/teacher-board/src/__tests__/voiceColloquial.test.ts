import {describe, expect, it} from 'vitest';
import {interpretSpeech} from '../utils/voice/speechModels';

/** Cách thầy cô nói đời thường (ký/cân/phân, "một mét hai", "nửa mét", số chữ, STT viết liền "50cm", sai chính tả "đòn bẫy"). */
const CASES: [string, string][] = [
  ['đòn bẩy cánh tay đòn 50 phân và 80 phân vật 10 ký và 50 ký', '{"d1":0.5,"d2":0.8,"m1":10,"m2":50}'],
  ['đòn bẩy bên trái 10 cân cách điểm tựa 50 cm bên phải 50 cân cách 80 cm', '{"m1":10,"d1":0.5,"m2":50,"d2":0.8}'],
  ['đòn bẩy vật một 10 kg vật hai 50 kg', '{"m1":10,"m2":50}'],
  ['đòn bẩy m1 bằng 10 kg m2 bằng 50 kg d1 bằng 50 cm d2 bằng 80 cm', '{"m1":10,"m2":50,"d1":0.5,"d2":0.8}'],
  ['đòn bẩy hai vật nặng mười ki lô gam và năm mươi ki lô gam', '{"m1":10,"m2":50}'],
  ['đòn bẩy cánh tay đòn năm mươi xăng ti mét và tám mươi xăng ti mét', '{"d1":0.5,"d2":0.8}'],
  ['đòn bẩy 0,5 mét và 0,8 mét', '{"d1":0.5,"d2":0.8}'],
  ['đòn bẩy một mét rưỡi và hai mét', '{"d1":1.5,"d2":2}'],
  ['đòn bẩy một mét hai và hai mét năm', '{"d1":1.2,"d2":2.5}'],
  ['đòn bẩy 50cm 80cm 10kg 50kg', '{"d1":0.5,"d2":0.8,"m1":10,"m2":50}'],
  ['đòn bẩy 1 mét 2 và 2 mét 5 cách nhau vật 10 kg và 20 kg', '{"d1":1.2,"d2":2.5,"m1":10,"m2":20}'],
  ['Đòn bẩy có cánh tay đòn là năm mươi centimet và tám mươi centimet với hai vật lần lượt là mười kilogam và năm mươi kilogam', '{"d1":0.5,"d2":0.8,"m1":10,"m2":50}'],
  ['đòn bẩy cách tay đòn 50 xen ti mét và 80 xen ti mét', '{"d1":0.5,"d2":0.8}'],
  ['đòn bẫy 50 cm 80 cm 10 kg 50 kg', '{"d1":0.5,"d2":0.8,"m1":10,"m2":50}'],
  ['đòn bảy 50 cm 80 cm', '{"d1":0.5,"d2":0.8}'],
  ['cái đòn bẩy này tay đòn trái 40 cm tay đòn phải 60 cm', '{"d1":0.4,"d2":0.6}'],
  ['đòn bẩy vật bên trái 2 kg bên phải 3 kg', '{"m1":2,"m2":3}'],
  ['đòn bẩy nửa mét và 80 cm', '{"d1":0.5,"d2":0.8}'],
  ['đòn bẩy 25 kg và 5 kg cách điểm tựa 1 mét và 5 mét', '{"m1":25,"m2":5,"d1":1}'],
  ['đòn bẩy 10 ki lô 50 ki lô 50 phân 80 phân', '{"m1":10,"m2":50,"d1":0.5,"d2":0.8}'],
  ['rơi tự do thả từ độ cao 45 mét', '{"h":45}'],
  ['rơi tự do độ cao bốn mươi lăm mét', '{"h":45}'],
  ['rơi tự do độ cao 1 mét 5', '{"h":1.5}'],
  ['con lắc lò xo biên độ 5 phân chu kì 1 giây rưỡi', '{"A":5,"T":1.5}'],
  ['con lắc lò xo biên độ năm xăng ti mét chu kì hai giây', '{"A":5,"T":2}'],
  ['định luật Ohm cho toàn mạch suất điện động 12 vôn điện trở trong 1 ôm', '{"E":12,"r":1}'],
  ['mạch điện suất điện động 12 V điện trở trong 1 Ω R1 bằng 4 Ω R2 bằng 6 Ω', '{"E":12,"r":1,"R1":4,"R2":6}'],
];

describe('lời nói đời thường → số đúng', () => {
  it.each(CASES)('%s', (text, want) => {
    const r = interpretSpeech(text);
    const w = JSON.parse(want) as Record<string, number>;
    for (const [k, v] of Object.entries(w)) expect(r?.params[k], k).toBeCloseTo(v, 9);
  });

  it('"một mét hai vật" là đếm vật, không phải 1,2 m', () => {
    expect(interpretSpeech('đòn bẩy một mét hai vật 10 kg và 20 kg')?.params).toMatchObject({d1: 1, m1: 10, m2: 20});
  });
  it('"phân trăm" không bị đọc là cm', () => {
    expect(interpretSpeech('lò phản ứng thanh điều khiển cắm sâu 40 phần trăm')?.params.rod).toBe(40);
  });

  it('lệnh vẽ hàm số cụ thể không bị mô hình mẫu giành (để đường vẽ đồ thị xử lý)', () => {
    for (const t of ['vẽ đồ thị hàm số bậc hai y = x² − 4x + 3', 'vẽ hàm số bậc hai y bằng x bình trừ 4x cộng 3', 'cho hàm số bậc hai y = 2x² + 1 khảo sát sự biến thiên'])
      expect(interpretSpeech(t), t).toBeNull();
  });
  it('² của đơn vị (m/s², cm²) không bị nhầm với x²', () => {
    expect(interpretSpeech('đồ thị độ dịch chuyển thời gian gia tốc 1 m/s² độ cao rơi 33 m')?.templateId).toBe('PHYS_KINEMATICS_1D');
  });
  it('"vẽ cho thầy con lắc lò xo" vẫn mở mô hình', () => {
    expect(interpretSpeech('hãy vẽ cho thầy con lắc lò xo')?.templateId).toBe('PHYS_SHM');
  });
  it('tiếng đệm ừ/à/thì/là không đổi kết quả', () => {
    const clean = interpretSpeech('con lắc lò xo biên độ 4 cm chu kì 2 giây')?.params;
    expect(interpretSpeech('ừ con lắc lò xo thì biên độ à là 4 cm ờ chu kì là 2 giây')?.params).toEqual(clean);
  });
  it('đủ nhanh để chạy lại mỗi lần chữ đổi: lời dài 400 ký tự dưới 15 ms/lần', () => {
    const long = 'con lắc lò xo biên độ 4 cm chu kì 2 giây pha ban đầu 30 độ hệ số tắt dần 0,2 '.repeat(5);
    interpretSpeech(long); // khởi động
    const t0 = performance.now();
    for (let i = 0; i < 50; i++) interpretSpeech(long);
    expect((performance.now() - t0) / 50).toBeLessThan(15);
  });
});
