/** Đọc đề điện, từ, quang: thêm nhiều cách nói; dựng cảnh thật để chắc không lỗi. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {circuitScene} from '../utils/circuit/scene';
import {slidersOf, statesOf} from '../utils/circuit/model';
import {arrangement, solve, type Circuit} from '../utils/circuit/netlist';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import {PRESETS, withNumbers} from '../utils/presets';
import type {SceneData} from '../utils/presets/types';
import {electric} from '../utils/problem/electric';
import {parseProblem} from '../utils/problem/text';

interface Meta {drawn?: Fig; circuit?: Circuit; set?: Record<string, number>}
interface Case {say: string; id: string; num?: Record<string, number>; how?: string; I?: number; has?: string[]}
const C = 'PHYS_CIRCUIT_SKETCH';

const CASES: Case[] = [
  // ---- mạch một chiều
  {say: 'Cho mạch điện gồm R1 nối tiếp với R2 song song R3, biết R1 bằng 4 ôm, R2 bằng 6 ôm, R3 bằng 12 ôm, hiệu điện thế hai đầu đoạn mạch là 16 vôn. Tính cường độ dòng điện qua R2.', id: C, how: 'R₁ nt (R₂ ∥ R₃)', I: 2},
  {say: 'Cho đoạn mạch (R1 // R2) nt R3 với R1 = 6 Ω, R2 = 3 Ω, R3 = 4 Ω, U = 12 V. Tính điện trở tương đương.', id: C, how: '(R₁ ∥ R₂) nt R₃', I: 2},
  {say: 'Ba điện trở R1 = 5 Ω, R2 = 10 Ω và R3 = 15 Ω mắc nối tiếp vào nguồn có hiệu điện thế 30 V. Tính hiệu điện thế trên mỗi điện trở.', id: C, how: 'R₁ nt R₂ nt R₃', I: 1},
  {say: 'Có ba điện trở 10 ôm, 20 ôm, 30 ôm mắc nối tiếp vào hiệu điện thế 12 vôn, tính dòng điện', id: C, how: 'R₁ nt R₂ nt R₃', I: 0.2},
  {say: 'Hai điện trở giống nhau loại 10 ôm mắc song song, đặt vào hiệu điện thế 5 V. Tính dòng điện mạch chính.', id: C, how: 'R₁ ∥ R₂', I: 1},
  {say: 'Điện trở 6 ôm mắc nối tiếp với điện trở 12 ôm rồi mắc vào nguồn 9 V. Tính cường độ dòng điện.', id: C, how: 'R₁ nt R₂', I: 0.5},
  {say: 'Đặt hiệu điện thế 12 V vào hai đầu điện trở 6 ôm. Tính cường độ dòng điện.', id: C, I: 2},
  {say: 'Mắc R1 song song R2 rồi mắc nối tiếp với R3. Cho R1 = 20 Ω, R2 = 30 Ω, R3 = 8 Ω và UAB = 40 V.', id: C, how: '(R₁ ∥ R₂) nt R₃', I: 2},
  {say: 'Cho R1 = 3 Ω, R2 = 6 Ω, R3 = 2 Ω. Mắc R3 nối tiếp với đoạn mạch gồm R1 và R2 mắc song song vào nguồn 8 V. Tính cường độ dòng điện.', id: C, how: 'R₃ nt (R₁ ∥ R₂)', I: 2},
  {say: 'Nguồn điện có suất điện động 12 V và điện trở trong 2 ôm, mạch ngoài có điện trở R = 10 ôm. Tính công suất mạch ngoài.', id: C, I: 1, has: ['battery', '"r":2']},
  {say: 'Một bộ nguồn gồm 4 pin giống nhau mắc nối tiếp, mỗi pin có suất điện động 1,5 V và điện trở trong 0,5 ôm, thắp sáng bóng đèn ghi 6V-6W. Đèn sáng thế nào?', id: C, has: ['lamp', '"u":6', '"cells":4', 'battery']},
  {say: 'Hai bóng đèn giống nhau ghi 12 V 6 W mắc song song vào nguồn 12 V. Tính dòng điện qua mỗi đèn.', id: C, how: 'Đ₁ ∥ Đ₂', I: 1},
  {say: 'Đèn Đ1 ghi 6 V 3 W và đèn Đ2 ghi 6 V 6 W mắc nối tiếp vào hiệu điện thế 12 V. Đèn nào dễ cháy?', id: C, has: ['"p":3', '"p":6']},
  {say: 'Mạch gồm R1 = 4 ôm nối tiếp với R2 = 8 ôm, vôn kế mắc vào hai đầu R2, ampe kế đo cường độ dòng điện mạch chính, nguồn 24 V.', id: C, I: 2, has: ['voltmeter', 'ammeter']},
  {say: 'Cho mạch điện gồm nguồn 6 V, khóa K, ampe kế và điện trở 12 Ω mắc nối tiếp. Đóng khóa K, số chỉ ampe kế là bao nhiêu?', id: C, I: 0.5, has: ['switch', 'ammeter']},
  {say: 'Cho (R1 nt R2) // R3, R1 = 2 ôm, R2 = 4 ôm, R3 = 3 ôm, U = 6 V', id: C, how: '(R₁ nt R₂) ∥ R₃', I: 3},
  {say: 'cho mạch điện ờ R một nối tiếp R hai nối tiếp R ba, R một bằng một ôm, R hai bằng hai ôm, R ba bằng ba ôm, hiệu điện thế sáu vôn', id: C, how: 'R₁ nt R₂ nt R₃', I: 1},
  {say: 'Ba điện trở R1, R2, R3 mắc song song, có giá trị lần lượt là 6 Ω, 12 Ω và 4 Ω, mắc vào hiệu điện thế 12 V.', id: C, how: 'R₁ ∥ R₂ ∥ R₃', I: 6},
  {say: 'Một bếp điện có điện trở 44 ôm mắc vào mạng điện có hiệu điện thế 220 V. Tính nhiệt lượng tỏa ra trong 10 phút, biết nó là điện trở thuần.', id: C, I: 5},
  {say: 'Hai điện trở R1 = 15 Ω và R2 = 25 Ω mắc nối tiếp, cường độ dòng điện qua mạch là 0,5 A. Tính hiệu điện thế.', id: C, I: 0.5},
  {say: 'Một đoạn mạch gồm ba bóng đèn mắc nối tiếp vào nguồn 12 vôn, mỗi đèn có điện trở 4 ôm.', id: C, how: 'Đ₁ nt Đ₂ nt Đ₃', I: 1},
  {say: 'Mạch ngoài gồm biến trở R mắc với nguồn có suất điện động 6 V, điện trở trong 1 ôm. Tìm R để công suất cực đại.', id: C, has: ['rheostat', '"r":1']},
  // ---- xoay chiều, biến áp, tụ, diode
  {say: 'Đặt điện áp u = 220√2cos(100πt) (V) vào hai đầu đoạn mạch RLC nối tiếp có R = 50 Ω, cảm kháng 100 Ω và dung kháng 50 Ω.', id: C, has: ['"ac"', '"value":220', '"f":50', 'inductor', 'capacitor']},
  {say: 'Đoạn mạch xoay chiều gồm điện trở 40 ôm và tụ điện 100 micro fara mắc nối tiếp, điện áp hiệu dụng hai đầu mạch là 120 V, tần số 50 Hz.', id: C, has: ['"ac"', 'capacitor', '"value":120']},
  {say: 'Cho đoạn mạch RLC nối tiếp với R = 30 Ω, L = 0,4 H, C = 100 µF, mắc vào điện áp xoay chiều 100 V tần số 50 Hz.', id: C, has: ['inductor', 'capacitor', 'resistor']},
  {say: 'Một máy hạ áp có cuộn sơ cấp 2200 vòng mắc vào mạng điện 220 V, cuộn thứ cấp 110 vòng nối với điện trở 5 ôm.', id: C, has: ['transformer', '"value":0.05', 'resistor']},
  {say: 'Truyền tải công suất điện 200 MW trên đường dây có điện trở 20 Ω. Tính công suất hao phí.', id: 'PHYS_TRANSFORMER_GRID', num: {P: 200, R: 20}},
  {say: 'Hai tụ điện có điện dung 3 µF và 6 µF mắc nối tiếp vào hiệu điện thế 12 V. Tính điện tích của bộ tụ.', id: C, has: ['capacitor', '"value":3', '"value":6']},
  {say: 'Nguồn xoay chiều 12 V tần số 50 Hz, diode mắc nối tiếp với điện trở 100 ôm. Vẽ dạng dòng điện.', id: C, has: ['diode', '"ac"']},
  {say: 'Mạch dao động gồm cuộn cảm có độ tự cảm 2 mH và tụ điện có điện dung 5 µF. Tính chu kì dao động riêng.', id: C, has: ['inductor', 'capacitor', 'spdt']},
  {say: 'Một tụ điện 47 µF được mắc vào hiệu điện thế 50 V rồi ngắt ra. Tính năng lượng điện trường trong tụ.', id: 'PHYS_CAPACITOR', num: {C: 47}},
  // ---- điện tích
  {say: 'Trong không khí, hai điện tích điểm q1 = 4.10^-6 C và q2 = -4.10^-6 C đặt tại A và B cách nhau 20 cm.', id: 'DRAWN_CHARGES', num: {q1: 4, q2: -4, d: 0.2}},
  {say: 'Hai điện tích q1 = 8 nC và q2 = 2 nC đặt tại hai điểm A, B cách nhau 6 cm. Tính cường độ điện trường tại điểm M với MA = 4 cm, MB = 2 cm.', id: 'DRAWN_FIELD', num: {d: 6}},
  {say: 'Bốn điện tích q bằng nhau, mỗi điện tích 1 µC, đặt ở bốn đỉnh hình vuông cạnh 20 cm. Tìm lực tác dụng lên một điện tích.', id: 'DRAWN_FIELD', num: {q1: 1, q4: 1, d: 20}},
  {say: 'Ba điện tích điểm q1 = 1 µC, q2 = -2 µC, q3 = 3 µC đặt thẳng hàng cách nhau 10 cm.', id: 'DRAWN_FIELD', num: {q1: 1, q2: -2, q3: 3}},
  {say: 'Một điện tích điểm Q = 5 nC đặt trong chân không. Xác định cường độ điện trường tại điểm M cách Q 10 cm.', id: 'DRAWN_CHARGES', num: {q1: 0.005, q2: 0}},
  // ---- từ, cảm ứng, sóng
  {say: 'Một electron bay vào từ trường đều có cảm ứng từ 2 mT với vận tốc 3.10^6 m/s theo phương vuông góc đường sức.', id: 'PHYS_MAGNETIC_FIELD', num: {v: 3, B: 2}},
  {say: 'Hai dây dẫn thẳng dài song song cách nhau 10 cm mang dòng điện I1 = 5 A, I2 = 8 A ngược chiều. Tính lực từ trên mỗi mét dây.', id: 'PHYS_MAGNETIC_FIELD', num: {I1: 5, I2: -8, d: 10}},
  {say: 'Khung dây gồm 100 vòng, diện tích 200 cm2, quay đều trong từ trường đều B = 0,4 T với tần số 3 Hz. Tính suất điện động cực đại.', id: 'PHYS_EM_INDUCTION', num: {N: 100, S: 200, B: 0.4, f: 3}},
  {say: 'Khung dây phẳng 200 vòng, diện tích 50 cm2 quay 1800 vòng trên phút trong từ trường 0,1 T.', id: 'PHYS_EM_INDUCTION', num: {N: 200, S: 50, B: 0.1, f: 30}},
  {say: 'Đưa nam châm lại gần một ống dây nối với điện kế, hiện tượng gì xảy ra?', id: 'PHYS_EM_INDUCTION'},
  {say: 'Ống dây có 800 vòng, cho dòng điện 1,5 A chạy qua, bên trong có lõi sắt. Mô tả từ trường.', id: 'PHYS_ELECTROMAGNET', num: {N: 800, I: 1.5}},
  {say: 'Sóng điện từ có tần số 100 MHz lan truyền trong chân không. Tính bước sóng.', id: 'PHYS_EM_WAVE_3D', num: {lam: 3}},
  // ---- quang
  {say: 'Vật AB cao 2 cm đặt cách thấu kính 24 cm cho ảnh thật cách thấu kính 48 cm. Tìm tiêu cự của thấu kính.', id: 'DRAWN_LENS', num: {d: 24, f: 16}},
  {say: 'Chiếu tia sáng vuông góc vào mặt bên của lăng kính có góc chiết quang 30 độ, chiết suất 1,5.', id: 'DRAWN_PATH', num: {i: 0, A: 30}},
  {say: 'Vật AB đặt cách thấu kính hội tụ một khoảng 45 cm, tiêu cự của thấu kính là 15 cm. Xác định ảnh.', id: 'DRAWN_LENS', num: {d: 45, f: 15}},
  {say: 'Một thấu kính có độ tụ 5 điốp. Vật sáng cao 3 cm đặt trước kính 30 cm.', id: 'DRAWN_LENS', num: {d: 30, f: 20, h: 3}, has: ['"sign":1']},
  {say: 'Thấu kính phân kỳ có tiêu cự 20 phân, vật đặt cách kính 60 phân, hỏi ảnh ở đâu', id: 'DRAWN_LENS', num: {d: 60, f: 20}, has: ['"sign":-1']},
  {say: 'Dùng kính lúp có tiêu cự 5 cm để quan sát một vật nhỏ đặt cách kính 4 cm.', id: 'DRAWN_LENS', num: {d: 4, f: 5}},
  {say: 'Một người cận thị có điểm cực viễn cách mắt 50 cm. Để nhìn rõ vật ở xa phải đeo kính gì?', id: 'DRAWN_LENS', num: {f: 50}, has: ['"sign":-1']},
  {say: 'Hệ hai thấu kính đồng trục: thấu kính hội tụ tiêu cự 30 cm và thấu kính phân kì tiêu cự 10 cm cách nhau 40 cm, vật đặt trước thấu kính thứ nhất 60 cm.', id: 'DRAWN_BENCH', num: {f1: 30, f2: 10, a1: 40, d: 60}, has: ['"sign":-1']},
  {say: 'Vật AB cao 4 cm đặt trước gương cầu lõm tiêu cự 12 cm, cách gương 36 cm.', id: 'DRAWN_BENCH', num: {d: 36, f1: 12, h: 4}, has: ['"mirror"']},
  {say: 'Một người cao 1,6 m đứng cách gương phẳng 2 m. Ảnh của người cách người bao xa?', id: 'DRAWN_BENCH', num: {d: 200, h: 160}},
  {say: 'Tia tới hợp với mặt gương phẳng một góc 30 độ. Tính góc phản xạ.', id: 'DRAWN_MIRROR', num: {i: 60}},
  {say: 'Góc hợp bởi tia tới và tia phản xạ trên gương phẳng là 80 độ. Tìm góc tới.', id: 'DRAWN_MIRROR', num: {i: 40}},
  {say: 'Hai gương phẳng đặt hợp với nhau một góc 60 độ, một tia sáng chiếu tới gương thứ nhất với góc tới 40 độ.', id: 'DRAWN_PATH', num: {al: 60, i: 40}},
  {say: 'Một tia sáng truyền từ nước ra không khí với góc tới 30 độ. Biết chiết suất của nước là 4/3.', id: 'DRAWN_REFRACTION', num: {i: 30, n2: 1}},
  {say: 'Chiếu tia sáng từ không khí vào một khối chất trong suốt, góc tới 60 độ thì góc khúc xạ 35 độ. Tính chiết suất.', id: 'DRAWN_REFRACTION', num: {i: 60, n1: 1, n2: 1.51}},
  {say: 'Tính góc giới hạn phản xạ toàn phần khi ánh sáng đi từ kim cương sang nước.', id: 'DRAWN_REFRACTION', num: {n1: 2.42, n2: 1.33}},
  {say: 'Một bản mặt song song dày 6 cm, chiết suất 1,5, tia sáng tới với góc tới 45 độ. Tính độ dời ngang.', id: 'DRAWN_PATH', num: {e: 6, n: 1.5, i: 45}},
  {say: 'Lăng kính tiết diện là tam giác đều, chiết suất 1,6, góc tới 50 độ.', id: 'DRAWN_PATH', num: {A: 60, n: 1.6, i: 50}},
  {say: 'Trong thí nghiệm Y-âng về giao thoa ánh sáng, khoảng cách hai khe là 0,5 mm, màn cách hai khe 1,5 m, bước sóng 600 nm.', id: 'PHYS_YOUNG_INTERFERENCE', num: {a: 0.5, D: 1.5, lam: 600}},
];

const NOT = [
  'Phát biểu định luật Ôm cho đoạn mạch.',
  'Thế nào là hiện tượng khúc xạ ánh sáng?',
  'Điện trở của dây dẫn phụ thuộc vào những yếu tố nào?',
  'Cho tam giác ABC đều cạnh 10 cm. Tính diện tích tam giác.',
  'Vẽ đồ thị hàm số y bằng hai x cộng một.',
  'Một vật khối lượng 2 kg trượt trên mặt phẳng nghiêng góc 30 độ.',
  'Con lắc lò xo có độ cứng 100 N/m, vật nặng 100 g dao động điều hòa.',
  'Điện phân dung dịch đồng sunfat với dòng điện 5 A trong 16 phút.',
  'Cho 6,5 gam kẽm tác dụng với dung dịch axit clohiđric dư.',
  'Ở đậu Hà Lan, gene A quy định hạt vàng trội hoàn toàn so với hạt xanh.',
  'Một ô tô chuyển động thẳng đều với vận tốc 36 km/h trên đoạn đường 2 km.',
  'Nêu vai trò của điện năng trong đời sống hằng ngày.',
  'Cho hai đường thẳng song song cắt bởi một đường thẳng thứ ba tạo góc 60 độ.',
  'Quần thể có 100 cá thể đặt trong môi trường có sức chứa 500 cá thể.',
  'Một khối khí lí tưởng có thể tích 2 lít ở áp suất 1 atm được nén đẳng nhiệt.',
];

const facts = (m: Meta): Record<string, number> => ({...m.set, ...m.drawn?.num});
const draws = (d: SceneData) => {
  const [p, s] = [initialP(d), initialS(d)];
  for (const t of [0, 1]) expect(() => d.draw(p, t, s)).not.toThrow();
};

describe('đề điện, từ, quang', () => {
  it.each(CASES.map((c) => [c.say, c] as const))('%s', (_, c) => {
    const r = electric(parseProblem(c.say));
    expect(r, 'không đọc ra mô hình').not.toBeNull();
    expect(r!.bp.templateId).toBe(c.id);
    const m = r!.bp.meta as Meta;
    for (const [k, v] of Object.entries(c.num ?? {})) expect(facts(m)[k], `${k} trong ${JSON.stringify(facts(m))}`).toBeCloseTo(v, 1);
    const all = JSON.stringify([r!.bp.recognizedLatex, r!.bp.meta]);
    for (const w of c.has ?? []) expect(all).toContain(w);
    if (m.circuit) {
      const circ = m.circuit;
      const p = Object.fromEntries([...slidersOf(circ).map((q) => [q.key, q.value]), ...circ.parts.map((q) => [`${q.id}_k`, q.kind === 'spdt' ? 0 : 1])]);
      if (c.how) expect(arrangement(circ, statesOf(circ, p))).toBe(c.how);
      if (c.I) expect(Math.abs(solve(circ, statesOf(circ, p)).i.src)).toBeCloseTo(c.I, 2);
      draws(circuitScene(circ));
    } else if (m.drawn) draws(drawnScene(m.drawn));
    else if ('draw' in (PRESETS[c.id].data as object)) draws(withNumbers(PRESETS[c.id].data as SceneData, m.set ?? {}));
  });
  it.each(NOT)('không nhận: %s', (say) => expect(electric(parseProblem(say))).toBeNull());
});
