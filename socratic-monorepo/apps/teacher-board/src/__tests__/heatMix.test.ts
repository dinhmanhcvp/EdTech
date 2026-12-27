/** Đề cân bằng nhiệt, đun nước → hai cảnh trong `presets/lyScene5`: đọc đúng số, bảo toàn năng lượng, số tính ra bị che. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {PRESETS, withNumbers} from '../utils/presets';
import {kettleNow, kettleOf, mixOf, mixTemps} from '../utils/presets/lyScene5';
import type {SceneData} from '../utils/presets/types';
import {problemModel, readProblem} from '../utils/problem';
import {veilScene, type Given} from '../utils/problem/veil';

const scene = (id: string) => PRESETS[id].data as SceneData;
const read = (say: string) => {
  const m = problemModel(say);
  const set = (m?.bp.meta as {set?: Record<string, number | string>} | undefined)?.set ?? {};
  return {m, set};
};

type Case = [string, Record<string, number | string>];
// số kiểm tay: t = (ΣmcT)/(Σmc); ẩn nào giải ra từ tỏa = thu
const mixes: Case[] = [
  ['Một miếng nhôm khối lượng 0,5 kg được đun nóng tới 100 °C rồi thả vào 2 lít nước ở 20 °C. Tính nhiệt độ khi có cân bằng nhiệt.', {vat: 'al', m: 2, t1: 20, m2: 0.5, t2: 100}],
  ['Thả quả cầu chì 300 g đã nung đến 100 °C vào cốc chứa 250 g nước ở 58,5 °C, nước nóng lên đến 60 °C. Tính nhiệt dung riêng của chì.', {vat: 'pb', m: 0.25, t1: 58.5, m2: 0.3, t2: 100, c2: 131.25}],
  ['Một nhiệt lượng kế bằng đồng khối lượng 128 g chứa 210 g nước ở 8,4 °C. Thả một miếng kim loại khối lượng 192 g đã nung nóng tới 100 °C vào, nhiệt độ cân bằng là 21,5 °C. Biết nhiệt dung riêng của đồng là 380 J/(kg.K). Tính nhiệt dung riêng của miếng kim loại.', {vat: 'other', vo: 'cu', mk: 0.128, cv: 380, m: 0.21, t1: 8.4, m2: 0.192, t2: 100, c2: 808.876}],
  ['Thả một miếng đồng khối lượng 600 g ở 100 °C vào 2,5 kg nước, nhiệt độ khi cân bằng là 30 °C. Hỏi nước nóng lên từ bao nhiêu độ?', {vat: 'cu', m: 2.5, m2: 0.6, t2: 100, t1: 28.48}],
  ['Cần thả một miếng đồng khối lượng bao nhiêu, đã nung tới 120 °C, vào 500 g nước ở 20 °C để nhiệt độ cân bằng là 25 °C?', {vat: 'cu', m: 0.5, t1: 20, t2: 120, m2: 0.290859}],
  ['Người ta thả miếng sắt 400 g vào 800 g nước ở 20 °C thì nhiệt độ cân bằng là 25 °C. Xác định nhiệt độ ban đầu của miếng sắt, coi là nhiệt độ của lò.', {vat: 'fe', m: 0.8, t1: 20, m2: 0.4, t2: 116.304}],
  ['Trộn 2 lít nước ở 80 °C với 3 lít nước ở 20 °C. Tính nhiệt độ của nước sau khi cân bằng nhiệt.', {vat: 'water', m: 3, t1: 20, m2: 2, t2: 80}],
  ['Pha bao nhiêu lít nước sôi vào 3 lít nước ở 20 °C để được nước ở 40 °C?', {vat: 'water', m: 3, t1: 20, t2: 100, m2: 1}],
  ['Phải đổ bao nhiêu kg nước ở 20 °C vào 1 kg nước ở 90 °C để nhiệt độ cân bằng là 50 °C?', {vat: 'water', m2: 1, t2: 90, t1: 20, m: 1.33333}],
  ['Một bình nhôm 0,5 kg chứa 2 kg nước ở 25 độ C. Người ta thả vào bình một thỏi sắt 1 kg ở 150 độ C. Tìm nhiệt độ cân bằng của hệ.', {vat: 'fe', vo: 'al', mk: 0.5, m: 2, t1: 25, m2: 1, t2: 150}],
  ['tha mot mieng nhom 200 g o 100 do C vao 1 lit nuoc o 20 do C. tinh nhiet do can bang', {vat: 'al', m: 1, t1: 20, m2: 0.2, t2: 100}],
  ['Thả miếng đồng hai trăm gam ở một trăm độ C vào năm trăm gam nước ở hai mươi độ C. Tính nhiệt độ cân bằng.', {vat: 'cu', m: 0.5, t1: 20, m2: 0.2, t2: 100}],
  ['Một cốc thủy tinh khối lượng 120 g đang chứa 200 g nước ở 24 °C, người ta thả vào đó một miếng đồng 100 g ở 100 °C. Nhiệt độ cuối của hệ là bao nhiêu?', {vat: 'cu', vo: 'glass', mk: 0.12, m: 0.2, t1: 24, m2: 0.1, t2: 100}],
  ['Lấy miếng đồng 500 g từ nước đang sôi rồi bỏ vào 1 kg nước ở 25 °C. Cho nhiệt dung riêng của nước là 4190 J/(kg.K). Hỏi nhiệt độ cân bằng bằng bao nhiêu?', {vat: 'cu', m: 1, t1: 25, m2: 0.5, t2: 100, c1: 4190}],
  ['Một miếng kim loại 2 kg ở 200 °C thả vào 4 kg nước ở 15 °C, nước nóng thêm 10 °C. Tính nhiệt dung riêng của kim loại đó.', {vat: 'other', m: 4, t1: 15, m2: 2, t2: 200, c2: 480}],
];
const kettles: Case[] = [
  ['Một ấm điện công suất 1000 W đun 2 lít nước từ 20 °C đến khi sôi, hiệu suất của ấm là 80%. Tính thời gian đun.', {loai: 'dien', m: 2, t0: 20, td: 100, P: 1000, H: 80}],
  ['Ấm điện loại 220 V - 1000 W đun 1,5 lít nước ở 25 °C. Sau 10 phút thì nước sôi. Tính hiệu suất của ấm.', {m: 1.5, t0: 25, td: 100, P: 1000, H: 78.75}],
  ['Dùng bếp điện đun sôi 3 kg nước từ 30 °C trong 15 phút, hiệu suất 75%. Tính công suất của bếp.', {loai: 'bep', m: 3, t0: 30, td: 100, P: 1306.67, H: 75}],
  ['Một ấm đun nước bằng điện có dây đốt điện trở 48,4 Ω mắc vào hiệu điện thế 220 V, đun 2 lít nước từ 25 °C trong 7 phút, bỏ qua hao phí. Tính nhiệt độ của nước sau đó.', {m: 2, t0: 25, P: 1000, td: 75, H: 100}],
  ['Một ấm nhôm khối lượng 0,4 kg chứa 2 lít nước ở 20 °C. Tính nhiệt lượng cần để đun sôi nước trong ấm.', {m: 2, mv: 0.4, vo: 'al', t0: 20, td: 100}],
  ['am sieu toc cong suat 1800 W dun 1,7 lit nuoc tu 25 do C den 100 do C, hieu suat 90%. hoi mat bao lau', {m: 1.7, t0: 25, td: 100, P: 1800, H: 90}],
  ['Đun 1 kg nước ở 100 °C trong ấm điện 1130 W cho đến khi có 0,2 kg nước hóa hơi. Biết nhiệt hóa hơi riêng là 2,26.10^6 J/kg. Tính thời gian đun.', {m: 1, hoa: 'boil', them: 6.66667, P: 1130, L: 2260}],
  ['Bếp gas đun một ấm nước 2 lít, nhiệt độ ban đầu 20 °C, hao phí 40%, công suất 2000 W. Bao lâu thì nước sôi?', {loai: 'bep', m: 2, t0: 20, H: 60, P: 2000}],
  ['Bếp gas đun một ấm nhôm khối lượng 0,4 kg chứa 5 lít nước ở 20 °C, công suất 2000 W, hao phí 60%. Đun tới sôi rồi đun thêm 10 phút. Tính lượng nước đã hóa hơi.', {loai: 'bep', m: 5, mv: 0.4, H: 40, hoa: 'boil', them: 10}],
];

describe.each([['PHYS_HEAT_MIX', mixes], ['PHYS_KETTLE', kettles]] as const)('đề → %s', (id, cases) => {
  it.each(cases)('%s', (say, want) => {
    const {m, set} = read(say);
    expect(m?.bp.templateId).toBe(id);
    for (const [k, v] of Object.entries(want)) {
      if (typeof v === 'number') expect(Number(set[k]), k).toBeCloseTo(v, 2);
      else expect(set[k], k).toBe(v);
    }
  });
});

/** bài mẫu SGK "quả cầu nhôm… đều bằng 25 °C", đổi ẩn, đổi kim loại, có dấu và không dấu */
const ball = (kim: string, m2: string, t2: string, m: string, t1: string, hoi: string) =>
  `Thả một quả cầu ${kim}${m2} được nung nóng${t2} vào một cốc ${m}nước${t1}. Sau một thời gian nhiệt độ của quả cầu và của nước đều bằng 25 °C. ${hoi}`;
const noMarks = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/°C/g, 'do C');
const balls: Case[] = [
  [ball('nhôm', ' khối lượng 0,15 kg', ' tới 100 °C', '', ' ở 20 °C', 'Tính khối lượng nước, coi như chỉ có quả cầu và nước truyền nhiệt cho nhau.'), {vat: 'al', m: 0.471429, t1: 20, m2: 0.15, t2: 100}],
  [ball('nhôm', '', ' tới 100 °C', 'chứa 0,47 kg ', ' ở 20 °C', 'Tính khối lượng quả cầu.'), {vat: 'al', m: 0.47, t1: 20, m2: 0.149545, t2: 100}],
  [ball('sắt', ' khối lượng 0,15 kg', '', 'chứa 0,47 kg ', ' ở 20 °C', 'Tính nhiệt độ ban đầu của quả cầu.'), {vat: 'fe', m: 0.47, t1: 20, m2: 0.15, t2: 168.043}],
  [ball('chì', ' khối lượng 0,15 kg', ' tới 100 °C', 'chứa 0,47 kg ', '', 'Tính nhiệt độ ban đầu của nước.'), {vat: 'pb', m: 0.47, t1: 24.2591, m2: 0.15, t2: 100}],
  [ball('đồng', ' khối lượng 0,15 kg', ' tới 100 °C', '', ' ở 20 °C', 'Tính khối lượng nước.'), {vat: 'cu', m: 0.203571, t1: 20, m2: 0.15, t2: 100}],
];
describe('quả cầu thả vào cốc nước', () => {
  it.each([...balls, ...balls.map(([q, w]): Case => [noMarks(q), w])])('%s', (say, want) => {
    const {m, set} = read(say);
    expect(m?.bp.templateId).toBe('PHYS_HEAT_MIX');
    for (const [k, v] of Object.entries(want)) {
      if (typeof v === 'number') expect(Number(set[k]), k).toBeCloseTo(v, 2);
      else expect(set[k], k).toBe(v);
    }
    // "ở", "°C" gõ không dấu không thành kí hiệu trong lời kể
    expect(String((m!.bp.meta as {told?: string}).told)).not.toMatch(/\bo = |do C/);
  });
  it.each([
    'Thả một cục nước đá 100 g ở 0 °C vào 500 g nước ở 30 °C. Tính nhiệt độ cân bằng.',
    'Thả cục nước đá khối lượng 50 g vào cốc nhôm chứa 0,4 kg nước ở 40 °C. Tính nhiệt độ cuối cùng.',
    'tha cuc nuoc da khoi luong 50 g vao coc nhom chua 0,4 kg nuoc o 40 do C. tinh nhiet do cuoi cung',
  ])('nước đá chưa xét, không mở mô hình khác: %s', (say) => {
    expect(problemModel(say)).toBeNull();
  });
});

describe('không nhận nhầm', () => {
  it.each([
    'Cho 5,4 g nhôm tác dụng hết với dung dịch HCl, đun nóng nhẹ. Tính thể tích khí thu được ở 25 °C.',
    'Đốt cháy 1 mol methane toả ra nhiệt lượng 890 kJ dùng để đun 2 kg nước ở 20 °C. Tính nhiệt tạo thành.',
    'Một khối khí lí tưởng ở 27 °C được đun nóng đẳng áp đến 127 °C, thể tích ban đầu 3 lít. Tính thể tích sau.',
    'Một thanh ray bằng sắt dài 10 m ở 20 °C. Khi nhiệt độ tăng đến 50 °C thì thanh dãn nở thêm bao nhiêu?',
    'Đèn sợi đốt ghi 220 V - 100 W mắc vào mạng điện. Tính điện năng đèn tiêu thụ trong 5 giờ.',
    'Thả một cục nước đá 100 g ở 0 °C vào 500 g nước ở 30 °C. Tính nhiệt độ cân bằng.',
    'Đun nước đá khối lượng 2 kg từ −10 °C tới khi nóng chảy hoàn toàn. Tính nhiệt lượng cần cung cấp.',
    'Đun nóng 200 g dung dịch nước cứng tạm thời trong ấm một lúc thì thấy có cặn. Giải thích hiện tượng.',
    'Một vật bằng đồng khối lượng 2 kg rơi từ độ cao 20 m xuống đất. Tính cơ năng.',
    'Thả miếng nhôm và miếng chì cùng khối lượng 1 kg ở 100 °C vào 2 kg nước ở 20 °C. So sánh nhiệt lượng hai miếng tỏa ra.',
  ])('%s', (say) => {
    expect(['PHYS_HEAT_MIX', 'PHYS_KETTLE']).not.toContain(problemModel(say)?.bp.templateId);
  });
});

describe('bảo toàn năng lượng', () => {
  const d = scene('PHYS_HEAT_MIX');
  it.each(['cu', 'water', 'other'])('%s: tỏa = thu ở mọi lúc', (vat) => {
    const s = {...initialS(d), vat, vo: 'al'};
    const p: Record<string, number> = {...initialP(d), m2: 0.7, t2: vat === 'water' ? 90 : 180};
    const m = mixOf(p, s);
    for (const t of [0, 1.5, 2, 3.7, 8, 12]) {
      const now = mixTemps(p, s, t);
      expect((m.C1 + m.C3) * (now.water - p.t1) + m.C2 * (now.body - p.t2)).toBeCloseTo(0, 6);
    }
    expect(mixTemps(p, s, 12).body).toBeCloseTo(m.Teq, 9);
    expect(m.Qtoa).toBeCloseTo(m.Qthu, 6);
  });
  it('nước sôi nói trước hay nói sau đều đi đúng với khối lượng của nó', () => {
    for (const q of ['Pha 3 lít nước sôi vào 5 lít nước ở 20 °C. Hỏi nhiệt độ của hỗn hợp?', 'Có 5 lít nước ở 20 °C, đổ thêm vào 3 lít nước sôi. Hỏi nhiệt độ của hỗn hợp?']) {
      const m = problemModel(q)!.bp;
      expect(m.templateId).toBe('PHYS_HEAT_MIX');
      expect((m.meta as {set: object}).set).toMatchObject({m: 5, t1: 20, m2: 3, t2: 100});
    }
  });

  it('vượt 100 °C hay có nước đá: không vẽ nhiệt độ cân bằng', () => {
    const s = initialS(d);
    expect(mixOf({...initialP(d), m: 0.05, m2: 3, c2: 2500, t2: 200}, s).bad).toBe('boil');
    expect(mixOf({...initialP(d), t2: -20}, {...s, vat: 'water'}).bad).toBe('ice');
    expect(d.tell!({...initialP(d), m: 0.05, m2: 3, c2: 2500, t2: 200}, 5, s)).toContain('chưa xét');
  });
  it('đun: điện năng × hiệu suất = nhiệt lượng nước và vỏ nhận, phần dư sau khi sôi hóa hơi', () => {
    const k = scene('PHYS_KETTLE');
    const p: Record<string, number> = {...initialP(k), mv: 0.5};
    const q = kettleOf(p, {...initialS(k), hoa: 'boil'});
    expect((q.A * p.H) / 100).toBeCloseTo((p.m * 4200 + 0.5 * 880) * (100 - p.t0), 4);
    expect(kettleNow(p, 12, {...initialS(k), hoa: 'boil'}).gone).toBeCloseTo((p.P * p.H * p.them * 60) / 100 / 2.26e6, 6);
    expect(kettleNow(p, 12, initialS(k))).toMatchObject({T: 100, gone: 0});
  });
});

describe('không lộ đáp số khi che', () => {
  const words = (say: string, at: number) => {
    const m = readProblem(say)!;
    const meta = m.bp.meta as {given: Given[]; set: Record<string, number | string>};
    const d = veilScene(withNumbers(scene(m.bp.templateId!), meta.set), {given: meta.given, set: Object.keys(meta.set)});
    const s = {...initialS(d), ...Object.fromEntries(Object.entries(meta.set).filter(([k]) => d.choices?.some((c) => c.key === k)))} as Record<string, string>;
    const p = initialP(d);
    return [...d.draw(p, at, s).flatMap((h) => (h.t === 'text' ? [h.s] : [])), ...d.readouts!.map((r) => r.value(p, at, s)), d.tell!(p, at, s)].join(' | ');
  };
  it.each([
    [mixes[0][0], ['100 °C', '0,5 kg'], /23,9|24 °C|1\.76|1,76 kJ/],
    [mixes[1][0], ['100 °C', 'cân bằng 60 °C'], /131|1,58 kJ|1\.575/],
    [mixes[4][0], ['120 °C', '0,5 kg', 'cân bằng 25 °C'], /0,29|290 g|10,5 kJ/],
    [mixes[7][0], ['3 kg nước', 'cân bằng 40 °C'], /(?<![\d,])1 kg|252 kJ/],
    [kettles[0][0], ['1.000 W', '80 %', '2 kg'], /14 phút|13,|672|840 kJ/],
    [kettles[2][0], ['3 kg', '75 %', 'Đã đun 15 phút'], /1\.3\d\d|1307|882|1,18/],
    [kettles[6][0], ['1.130 W'], /6,6|6,7 phút|200 g|452/],
  ] as [string, string[], RegExp][])('%s', (say, keep, leak) => {
    const w = words(say, 12);
    for (const k of keep) expect(w).toContain(k);
    expect(w).not.toMatch(leak);
    expect(w).toContain('?');
  });
});
