/** Đề kể số theo danh sách "lần lượt", và đề đi tới nơi rồi quay lại. Số mong đợi tính tay. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import type {Circuit} from '../utils/circuit/netlist';
import {makePresetBlueprint, PRESETS, withNumbers} from '../utils/presets';
import {meetings, moverX, moversOf, turnTimes} from '../utils/presets/lyScene4';
import {shown, type SceneData} from '../utils/presets/types';
import {problemModel, readProblem} from '../utils/problem';
import {parseProblem} from '../utils/problem/text';
import {veilScene, type Given} from '../utils/problem/veil';

type Meta = {circuit?: Circuit; set?: Record<string, number | string>; drawn?: {num: Record<string, number>}; given: Given[]};
const meta = (say: string) => readProblem(say)!.bp.meta as unknown as Meta;
/** tên (bỏ chỉ số dưới) → giá trị, hoặc [giá trị, điện trở trong] */
const parts = (say: string) => Object.fromEntries(meta(say).circuit!.parts.filter((q) => q.value !== undefined).map((q) => [q.name.replace(/[₀-₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))), q.r ? [q.value, q.r] : q.value]));

describe('mạch điện kể "lần lượt"', () => {
  it.each([
    ['Hai nguồn ghép nối tiếp có E1, E2 lần lượt là 12 V và 6 V, r1 = 1 Ω, r2 = 2 Ω, mạch ngoài R = 3 Ω. Tính cường độ dòng điện.', {E1: [12, 1], E2: [6, 2], R: 3}],
    ['Cho E1, E2 mắc nối tiếp, suất điện động và điện trở trong của hai nguồn lần lượt là 6 V, 1 Ω và 3 V, 2 Ω, mạch ngoài có R = 6 Ω. Tính I.', {E1: [6, 1], E2: [3, 2], R: 6}],
    ['Cho hai nguồn E1 = E2 = 6 V, r1, r2 lần lượt bằng 1 Ω và 0,5 Ω mắc nối tiếp với điện trở R = 4,5 Ω. Tính dòng điện.', {E1: [6, 1], E2: [6, 0.5], R: 4.5}],
    ['Nguồn 12 V nối với các điện trở R1, R2, R3 lần lượt là 2, 4 và 6 ôm mắc nối tiếp. Tính cường độ dòng điện.', {U: 12, R1: 2, R2: 4, R3: 6}],
    ['Bộ nguồn gồm hai nguồn có suất điện động lần lượt 9 V và 6 V, điện trở trong tương ứng 1 Ω và 0,5 Ω mắc nối tiếp, nối với điện trở 6 Ω. Tính I.', {E1: [9, 1], E2: [6, 0.5], R1: 6}],
    ['Một nguồn có suất điện động và điện trở trong lần lượt là 12 V và 1 Ω, mạch ngoài có điện trở 5 Ω. Tính cường độ dòng điện.', {E: [12, 1], R1: 5}],
    ['Hai điện trở lần lượt có giá trị 10 và 20 ôm mắc song song vào nguồn 6 V. Tính dòng điện mạch chính.', {U: 6, R1: 10, R2: 20}],
    ['Hai tụ điện C1, C2 lần lượt có điện dung 20 µF và 30 µF mắc song song rồi nối vào hiệu điện thế 12 V. Tính điện tích của bộ tụ.', {U: 12, C1: 20, C2: 30}],
    ['Mạch gồm R1 và R2 mắc song song, R1, R2 lần lượt là sáu và mười hai ôm, đặt vào hiệu điện thế 12 V', {U: 12, R1: 6, R2: 12}],
  ] as [string, Record<string, unknown>][])('%s', (say, want) => expect(parts(say)).toMatchObject(want));
});

describe('bộ đọc khác kể "lần lượt"', () => {
  it.each([
    ['Hai điện tích q1, q2 lần lượt là 2 và -3 µC đặt tại A, B cách nhau 20 cm. Tính lực tương tác.', {q1: 2, q2: -3, d: 0.2}],
    ['Hai lực đồng quy có độ lớn lần lượt là 6 và 8 N, vuông góc với nhau. Tìm hợp lực.', {F1: 6, F2: 8, a: 90}],
    ['Hai lực F1, F2 lần lượt có độ lớn 30 N và 40 N hợp với nhau góc 90 độ. Tính hợp lực.', {F1: 30, F2: 40}],
    ['Hai xe nặng lần lượt 300 và 500 g chạy cùng chiều với tốc độ lần lượt bằng 4 m/s, 1 m/s, va chạm đàn hồi. Tính vận tốc sau va chạm.', {m1: 0.3, m2: 0.5, v1: 4, v2: 1}],
    ['Hai vật có khối lượng m1, m2 lần lượt là 2 kg và 3 kg chuyển động ngược chiều với vận tốc v1, v2 lần lượt là 5 m/s và 2 m/s rồi va chạm mềm. Tính vận tốc sau va chạm.', {m1: 2, m2: 3, v1: 5, v2: -2}],
  ] as [string, Record<string, number>][])('%s', (say, want) => expect(meta(say).drawn!.num).toMatchObject(want));
  it.each([
    ['Hai lò xo có độ cứng k1, k2 lần lượt là 100 N/m và 150 N/m ghép nối tiếp, treo vật 0,6 kg. Tính độ dãn.', {k1: 100, k2: 150, m: 0.6}],
    ['Hai lò xo độ cứng lần lượt 40 và 60 N/m ghép song song, treo vật khối lượng 500 g. Tìm độ cứng tương đương.', {k1: 40, k2: 60, m: 0.5}],
  ] as [string, Record<string, number>][])('%s', (say, want) => expect(meta(say).set).toMatchObject(want));
});

const scene = PRESETS.PHYS_TWO_MOVERS.data as SceneData;
const read = (say: string) => {
  const m = problemModel(say);
  expect(m?.bp.templateId, say).toBe('PHYS_TWO_MOVERS');
  const set = (m!.bp.meta as unknown as Meta).set!;
  const p = {...initialP(scene), ...Object.fromEntries(Object.entries(set).filter(([, v]) => typeof v === 'number'))} as Record<string, number>;
  const s = {...initialS(scene), ...Object.fromEntries(Object.entries(set).filter(([, v]) => typeof v === 'string'))} as Record<string, string>;
  return {m: m!, set, movers: moversOf(p, s)};
};

describe('đi tới nơi rồi quay lại', () => {
  // [đề, số đặt lên mô hình, lần gặp đầu tiên (hai xe) hoặc lúc về tới A (một xe)]
  it.each([
    ['Hai người cùng xuất phát từ A đi về B với vận tốc 5 km/h và 10 km/h, AB dài 20 km. Người đi nhanh đến B rồi quay lại ngay. Khi nào hai người gặp nhau?', {dir: 'back', v1: 10, v2: 5, d: 20, nghi: 0}, 8 / 3],
    ['Hai xe cùng khởi hành từ A đến B cách nhau 120 km với tốc độ lần lượt là 40 và 60 km/h. Xe nhanh tới B nghỉ 30 phút rồi quay về A. Hỏi hai xe gặp nhau sau bao lâu?', {dir: 'back', v1: 60, v2: 40, d: 120, nghi: 0.5}, 2.7],
    ['Hai xe đi từ A và B, hai xe từ A và B cách nhau 90 km đi ngược chiều với vận tốc 60 km/h và 30 km/h. Xe đi từ A đến B rồi quay lại ngay. Tìm lần gặp thứ hai.', {dir: 'backAB', v1: 60, v2: 30, d: 90}, 1],
    ['Một người đi xe máy từ A đến B với tốc độ 40 km/h rồi quay về A với tốc độ 60 km/h, AB dài 60 km. Tính tốc độ trung bình cả đi lẫn về.', {dir: 'round', v1: 40, v2: 60, d: 60, xe1: 'moto'}, 2.5],
    ['Một ô tô đi từ A đến B hết 1,5 giờ, nghỉ 30 phút rồi quay về A hết 1 giờ. Quãng đường AB dài 90 km. Tính tốc độ trung bình và vận tốc trung bình.', {dir: 'round', v1: 60, v2: 90, d: 90, nghi: 0.5}, 3],
    ['Một bạn chạy bộ từ A đến B dài 400 m hết 100 s rồi chạy về A hết 160 s. Tìm tốc độ trung bình.', {dir: 'round', unit: 'ms', u1: 4, u2: 2.5, D: 400}, 260],
    ['Một xe đạp đi từ A đến B với vận tốc 12 km/h mất 2 giờ rồi quay trở lại A mất 3 giờ. Tính độ dịch chuyển và quãng đường.', {dir: 'round', v1: 12, v2: 8, d: 24}, 5],
    ['Một ô tô đi từ A đến B với tốc độ 30 km/h, sau đó quay lại A với cùng tốc độ. Tính vận tốc trung bình của cả chuyến đi.', {dir: 'round', v1: 30, v2: 30, d: 45}, 3],
    ['mot o to di tu A den B voi van toc 50 km/h roi quay ve A voi van toc 40 km/h, AB dai 100 km. tinh toc do trung binh', {dir: 'round', v1: 50, v2: 40, d: 100}, 4.5],
    ['Một xe máy đi từ A đến B với tốc độ mười mét trên giây, dừng ở B hai mươi giây rồi quay về A với tốc độ 5 m/s. Biết AB dài 300 m.', {dir: 'round', unit: 'ms', u1: 10, u2: 5, D: 300, Tn: 20}, 110],
    ['Một người đi bộ từ A đến B với vận tốc 6 km/h rồi quay về A, lúc về mất 45 phút. AB dài 3 km.', {dir: 'round', v1: 6, v2: 4, d: 3}, 1.25],
  ] as [string, Record<string, number | string>, number][])('%s', (say, want, when) => {
    const {set, movers} = read(say);
    for (const [k, v] of Object.entries(want)) expect(typeof v === 'number' ? Number(set[k]) : set[k], k).toEqual(typeof v === 'number' ? expect.closeTo(v, 3) : v);
    if (movers.turn === 'round') expect(turnTimes(movers).home).toBeCloseTo(when, 3);
    else expect(meetings(movers)[0].t).toBeCloseTo(when, 3);
  });

  it('gặp hai lần khi rời A và B; quay đầu thì vị trí giảm, nghỉ thì đứng yên', () => {
    const m = {v1: 60, v2: 30, d: 90, delay: 0, same: false, turn: 'backAB' as const, rest: 0};
    expect(meetings(m).map((q) => q.t)).toEqual([expect.closeTo(1, 6), expect.closeTo(3, 6)]);
    expect(moverX(m, 2)).toEqual([60, 30]);
    expect(moverX({...m, rest: 1}, 2)[0]).toBe(90);
  });

  it.each([
    'Một ca nô đi từ A đến B xuôi dòng với vận tốc 20 km/h rồi quay về A với vận tốc 12 km/h, AB dài 30 km. Tính tốc độ trung bình.',
    'Một quả bóng bay tới tường với vận tốc 10 m/s va chạm rồi quay lại với vận tốc 8 m/s. Tính độ biến thiên động lượng.',
    'Một người đi từ A đến B rồi quay về A. Tính độ dịch chuyển.',
    'Một vật dao động quay trở lại vị trí cân bằng với vận tốc 2 m/s.',
    'Hai xe đi ngược chiều, một xe từ A đến B rồi quay lại với vận tốc 40 km/h, xe kia 30 km/h, AB dài 100 km. Khi nào gặp nhau?',
    'Âm phát ra truyền đến vách núi với tốc độ 340 m/s rồi quay lại sau 2 s. Tính khoảng cách.',
    'Một người đi từ A đến B với vận tốc 6 km/h, lúc về đi nhanh hơn 2 km/h rồi quay về A, AB dài 6 km.',
  ])('không nhận nhầm: %s', (say) => expect(problemModel(say)?.bp.templateId).not.toBe('PHYS_TWO_MOVERS'));

  it('cảnh và số đo: chạy hết tiến trình được, không lộ số đề không cho', () => {
    const {m, set} = read('Một người đi xe máy từ A đến B với tốc độ 40 km/h rồi quay về A với tốc độ 60 km/h, AB dài 60 km. Tính tốc độ trung bình cả đi lẫn về.');
    const given = (m.bp.meta as unknown as Meta).given;
    const d = veilScene(withNumbers(scene, set), {given, set: Object.keys(set)});
    const [p, s] = [initialP(d), initialS(d)];
    for (const t of [0, 4, 7, 10]) {
      const words = [...d.draw(p, t, s).flatMap((h) => (h.t === 'text' ? [h.s] : [])), ...d.readouts!.filter((r) => r.when?.[1].includes('round')).map((r) => r.value(p, t, s)), d.tell!(p, t, s)].join(' | ');
      expect(words).not.toMatch(/48|2,5 h|NaN/);
    }
    expect(d.draw(p, 10, s).some((h) => h.t === 'text' && h.s.startsWith('về tới A') && h.s.includes('?'))).toBe(true);
  });
});

describe('soát lại: quay lại, phương tiện, địa danh, ca nô', () => {
  const BOTH = 'Hai xe xuất phát cùng lúc từ A và B cách nhau 60 km, đi ngược chiều với tốc độ 40 km/h và 20 km/h. Tới nơi hai xe quay lại ngay. Hỏi lần gặp thứ hai cách A bao xa?';

  it('cả hai xe cùng quay lại: hai lần gặp, lần hai đúng', () => {
    const r = meta(BOTH);
    expect(r.set).toMatchObject({dir: 'both', v1: 40, v2: 20, d: 60});
    const q = meetings({v1: 40, v2: 20, d: 60, delay: 0, rest: 0, same: false, turn: 'both'});
    expect(q.map((m) => [m.t, m.x].map((v) => Math.round(v * 100) / 100))).toEqual([[1, 40], [3, 0]]);
  });

  it('phương tiện đúng lời đề, lượt về khác phương tiện thì đổi', () => {
    const r = meta('Bạn Nam đạp xe từ nhà đến trường cách 3 km với tốc độ 12 km/h, sau đó đi bộ về nhà với tốc độ 4 km/h');
    expect(r.set).toMatchObject({dir: 'round', xe1: 'bike', xe2: 'walk', noi: 'school'});
    expect(meta('Một người chạy xe máy từ A đến B dài 30 km với tốc độ 30 km/h rồi lái ô tô về A với tốc độ 60 km/h').set).toMatchObject({xe1: 'moto', xe2: 'car'});
    expect(meta('Bạn Hà đi xe đạp từ nhà đến trường cách 2 km với tốc độ 10 km/h rồi quay về nhà với cùng tốc độ').set).toMatchObject({xe1: 'bike', xe2: 'bike'});
  });

  it('địa danh trong đề không phải kí hiệu đại lượng', () => {
    const p = parseProblem('Một xe đi từ A đến B dài 90 km với tốc độ 45 km/h, nghỉ tại B 30 phút rồi về A');
    expect(p.nums.find((n) => n.fam === 'time')?.sym).toBe('');
  });

  it('nhắc lại tốc độ sau "lần lượt" và "roi" không dấu', () => {
    const r = meta('Hai xe cùng lúc từ A và B cách nhau 100 km đi ngược chiều, tốc độ lần lượt là 30 km/h và 20 km/h. Xe đi 30 km/h chở hàng, xe đi 20 km/h chở khách. Hỏi khi nào gặp nhau?');
    expect(r.set).toMatchObject({dir: 'opposite', v1: 30, v2: 20, d: 100});
    expect(meta('Mot xe di tu A den B dai 80 km voi toc do 40 km/h roi quay ve A voi toc do 40 km/h').set).toMatchObject({dir: 'round'});
  });

  it('kể từng xe "từ A đến B", "từ B về A" rồi cả hai quay lại; xe đi từ A luôn là xe 1', () => {
    const tail = 'Khi đến nơi cả hai xe đều quay lại. Tìm thời điểm hai xe gặp nhau lần thứ hai.';
    expect(meta(`Lúc 7 giờ, một ô tô đi từ A đến B và một xe máy đi từ B về A, AB = 100 km, tốc độ lần lượt là 60 km/h và 40 km/h. ${tail}`).set)
      .toMatchObject({dir: 'both', v1: 60, v2: 40, d: 100, xe1: 'car', xe2: 'moto'});
    expect(meta(`Một xe máy đi từ B về A với tốc độ 40 km/h và một ô tô đi từ A đến B với tốc độ 60 km/h, AB = 100 km. ${tail}`).set)
      .toMatchObject({dir: 'both', v1: 60, v2: 40, d: 100, xe1: 'car', xe2: 'moto'});
  });

  it('lời kể giữ đủ kí hiệu', () => {
    const told = (q: string) => (problemModel(q)!.bp.meta as {told: string}).told;
    expect(told('Hai tụ điện C1, C2 lần lượt có điện dung 2 µF và 3 µF nối tiếp vào nguồn 10 V. Tính điện tích.')).toContain('C₁ = 2 µF · C₂ = 3 µF');
    expect(told('Ba điện trở R1, R2, R3 có giá trị lần lượt là 10 Ω, 20 Ω, 30 Ω mắc song song vào hiệu điện thế 12 V. Tính cường độ dòng điện.')).toContain('R₁ = 10 Ω · R₂ = 20 Ω · R₃ = 30 Ω');
    expect(told('Đoạn mạch AB gồm R1 = 6 Ω nối tiếp R2 = 4 Ω, hiệu điện thế giữa hai đầu AB là 12 V. Tính cường độ dòng điện.')).toContain('U = 12 V');
  });

  it('ca nô xuôi, ngược dòng: không lấy AB làm bề rộng sông', () => {
    expect(problemModel('Một ca nô xuôi dòng từ A đến B rồi quay lại A, vận tốc ca nô 20 km/h, vận tốc nước 4 km/h, AB = 48 km')).toBeNull();
  });

  it('thanh không dùng tới thì ẩn', () => {
    const s = makePresetBlueprint('PHYS_TWO_MOVERS');
    const sliders = (PRESETS.PHYS_TWO_MOVERS.data as SceneData).sliders!;
    const keys = (dir: string) => sliders.filter((q) => shown(q.when, {dir, unit: 'kmh'})).map((q) => q.key);
    expect(s.templateId).toBe('PHYS_TWO_MOVERS');
    expect(keys('opposite')).toContain('tre');
    expect(keys('opposite')).not.toContain('nghi');
    expect(keys('both')).toContain('nghi');
    expect(keys('round')).not.toContain('tre');
  });
});
