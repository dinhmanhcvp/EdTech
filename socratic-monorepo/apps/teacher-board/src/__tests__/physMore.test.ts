/** Hai vật gặp nhau, thanh dẫn trên ray, quang điện: vật lí của cảnh và bộ đọc đề. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {PRESETS, withNumbers} from '../utils/presets';
import {HC_EV_NM, meeting, moverX, photo, photoCurrent, rodState} from '../utils/presets/lyScene4';
import type {SceneData, Shape} from '../utils/presets/types';
import {drawnScene} from '../utils/drawn';
import {problemModel, readProblem} from '../utils/problem';
import {veilScene, type Given} from '../utils/problem/veil';
import {C} from '../utils/presets/sceneKit';

const scene = (id: string) => PRESETS[id].data as SceneData;

describe('hai vật chuyển động thẳng đều', () => {
  const m = (v1: number, v2: number, d: number, delay = 0, same = false) => ({v1, v2, d, delay, same});
  it('thời điểm và chỗ gặp', () => {
    expect(meeting(m(40, 60, 120))).toEqual({t: 1.2, x: 48});
    expect(meeting(m(60, 40, 40, 0, true))).toEqual({t: 2, x: 120});
    expect(meeting(m(12, 36, 0, 1, true))).toEqual({t: 1.5, x: 18});
    // vật 2 xuất phát muộn: 40·t + 60·(t − 0,5) = 120
    expect(meeting(m(40, 60, 120, 0.5))!.t).toBeCloseTo(1.5, 10);
    // vật 1 tới tận nơi trước khi vật 2 đi
    expect(meeting(m(60, 40, 30, 1))).toEqual({t: 0.5, x: 30});
    for (const q of [m(40, 60, 120), m(60, 40, 40, 0.25, true), m(12, 36, 5, 1, true)]) {
      const [a, b] = moverX(q, meeting(q)!.t);
      expect(a).toBeCloseTo(b, 8);
    }
  });
  it('không gặp: xe sau không nhanh hơn, hoặc xuất phát cùng chỗ đi hai ngả', () => {
    expect(meeting(m(30, 50, 100, 0, true))).toBeNull();
    expect(meeting(m(40, 40, 100, 0, true))).toBeNull();
    expect(meeting(m(40, 60, 0))).toBeNull();
    const d = scene('PHYS_TWO_MOVERS');
    const p = {...initialP(d), v1: 30, v2: 50};
    const s = {...initialS(d), dir: 'same'};
    expect(d.tell!(p, 5, s)).toContain('không bao giờ gặp');
    expect(d.readouts![1].value(p, 0, s)).toBe('không gặp');
    expect(d.draw(p, 10, s).some((h) => h.t === 'text' && h.s.startsWith('gặp nhau'))).toBe(false);
  });
  it('vật 2 chưa xuất phát thì đứng yên; lúc gặp luôn nằm trong khung thời gian', () => {
    expect(moverX(m(40, 60, 120, 1), 0.5)[1]).toBe(120);
    const d = scene('PHYS_TWO_MOVERS');
    for (const over of [{v1: 150, v2: 1, d: 600, tre: 0}, {v1: 1, v2: 1.5, d: 0, tre: 5}, {v1: 50.5, v2: 50, d: 1, tre: 0}]) {
      const s = {...initialS(d), dir: 'same'};
      const shapes = d.draw({...initialP(d), ...over}, 10, s);
      expect(shapes.some((h) => h.t === 'text' && h.s.startsWith('gặp nhau')) || !meeting({v1: over.v1, v2: over.v2, d: over.d, delay: over.tre, same: true})).toBe(true);
    }
  });
});

describe('thanh dẫn trên ray: chiều dòng và chiều lực', () => {
  type V = [number, number, number];
  const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const p = {B: 0.4, l: 20, v: 5, R: 2, I: 3};
  it.each(['in', 'out'])('B %s: lực Lorentz, lực từ F = Il×B và định luật Lenz', (b) => {
    const B: V = [0, 0, b === 'out' ? 1 : -1];
    const pull = rodState(p, {mode: 'pull', b});
    expect(Math.sign(cross([pull.v, 0, 0], B)[1])).toBe(pull.current);
    expect(Math.sign(cross([0, pull.current, 0], B)[0])).toBe(pull.force);
    expect(pull.force).toBe(-pull.v);
    expect([pull.emf, pull.I]).toEqual([expect.closeTo(0.4, 10), expect.closeTo(0.2, 10)]);
    expect(pull.F).toBeCloseTo(0.016, 10);
    const power = rodState(p, {mode: 'power', b});
    expect(Math.sign(cross([0, power.current, 0], B)[0])).toBe(power.force);
    expect(power.v).toBe(power.force);
    expect(power.F).toBeCloseTo(0.4 * 3 * 0.2, 10);
  });
  it('mũi tên trên hình đúng chiều trạng thái', () => {
    const d = scene('PHYS_RAIL_ROD');
    for (const mode of ['pull', 'power']) {
      for (const b of ['in', 'out']) {
        const s = {mode, b};
        const r = rodState(initialP(d), s);
        const arrows = d.draw(initialP(d), 1, s).filter((h): h is Extract<Shape, {t: 'line'}> => h.t === 'line' && !!h.arrow);
        const of = (c: string) => arrows.find((h) => h.stroke === c)!;
        expect(Math.sign(of(C.green).x2 - of(C.green).x1)).toBe(r.v);
        expect(Math.sign(of(C.red).x2 - of(C.red).x1)).toBe(r.force);
        // trên màn hình y hướng xuống
        expect(Math.sign(of(C.orange).y1 - of(C.orange).y2)).toBe(r.current);
      }
    }
  });
});

describe('đề gọi tên xe nào thì vẽ xe đó', () => {
  it.each([
    ['Một ô tô đi từ A với vận tốc 60 km/h, cùng lúc một xe máy đi từ B ngược chiều với vận tốc 40 km/h. AB dài 100 km. Sau bao lâu hai xe gặp nhau?', 'car', 'moto'],
    ['Xe máy đi từ B với vận tốc 40 km/h, ô tô đi từ A với vận tốc 60 km/h, cùng chiều từ A đến B, A cách B 30 km. Khi nào ô tô đuổi kịp xe máy?', 'car', 'moto'],
    ['Người đi bộ từ A với vận tốc 5 km/h, người đi xe đạp từ B ngược chiều với vận tốc 15 km/h, AB dài 20 km. Khi nào hai người gặp nhau?', 'walk', 'bike'],
    ['Hai xe đi ngược chiều từ A và B cách nhau 100 km với vận tốc 40 km/h và 60 km/h. Sau bao lâu gặp nhau?', 'car', 'car'],
  ])('%s', (say, a, b) => {
    const bp = problemModel(say)!.bp;
    const all = JSON.stringify(bp);
    expect(bp.templateId).toBe('PHYS_TWO_MOVERS');
    expect(all).toContain(`"xe1":"${a}"`);
    expect(all).toContain(`"xe2":"${b}"`);
  });
});

describe('quang điện', () => {
  const at = (lam: number, A: number) => photo({lam, A}, {metal: 'other'});
  it('ngưỡng, U hãm, tốc độ cực đại', () => {
    expect(HC_EV_NM).toBeCloseTo(1240.8, 1);
    expect(at(600, 2.1).emit).toBe(false);
    expect(at(590, 2.1).emit).toBe(true);
    expect(at(400, 2.1).Uh).toBeCloseTo(1.002, 3);
    expect(at(400, 2.1).vmax).toBeCloseTo(5.94e5, -3);
    expect(at(400, 2.1).lam0).toBeCloseTo(590.9, 1);
  });
  it('dòng bằng 0 khi U ≤ −U_h hoặc λ > λ₀, tăng theo U rồi bão hòa', () => {
    const q = at(400, 2.1);
    expect(photoCurrent(-q.Uh, q)).toBe(0);
    expect(photoCurrent(-q.Uh + 0.05, q)).toBeGreaterThan(0);
    expect(photoCurrent(0, q)).toBeLessThan(photoCurrent(1, q));
    expect(photoCurrent(3, q)).toBe(1);
    expect(photoCurrent(8, q)).toBe(1);
    expect(photoCurrent(8, at(700, 2.1))).toBe(0);
  });
});

type Case = [string, Record<string, number | string>];
const read = (say: string) => {
  const m = problemModel(say);
  return {m, set: (m?.bp.meta as {set?: Record<string, number | string>} | undefined)?.set ?? {}};
};
const movers: Case[] = [
  ['Hai xe khởi hành cùng lúc từ A và B cách nhau 120 km, đi ngược chiều với vận tốc 40 km/h và 60 km/h. Hỏi sau bao lâu gặp nhau?', {dir: 'opposite', v1: 40, v2: 60, d: 120, tre: 0}],
  ['Lúc 7 giờ, một người đi xe đạp từ A với vận tốc 12 km/h. Lúc 8 giờ một người đi xe máy cũng từ A đuổi theo với vận tốc 36 km/h. Hỏi hai người gặp nhau lúc mấy giờ?', {dir: 'same', v1: 12, v2: 36, d: 0, tre: 1}],
  ['Một ô tô đi từ A với vận tốc 60 km/h đuổi theo một xe máy đi từ B với vận tốc 40 km/h, biết A cách B 30 km và hai xe chuyển động cùng chiều. Tìm chỗ gặp.', {dir: 'same', v1: 60, v2: 40, d: 30}],
  ['Một người đi bộ với vận tốc 5 km/h và một người đi xe đạp với vận tốc 15 km/h xuất phát cùng lúc từ hai địa điểm cách nhau 10 km, đi ngược chiều nhau. Sau bao lâu họ gặp nhau?', {dir: 'opposite', v1: 5, v2: 15, d: 10}],
  ['Xe thứ nhất đi từ A với vận tốc 40 km/h. Sau 30 phút xe thứ hai xuất phát từ B đi ngược chiều với vận tốc 50 km/h. AB dài 110 km. Tính thời gian đến lúc hai xe gặp nhau.', {dir: 'opposite', v1: 40, v2: 50, d: 110, tre: 0.5}],
  ['Hai vật chuyển động thẳng đều cùng chiều, ban đầu cách nhau 100 m, vật phía sau có tốc độ 8 m/s, vật phía trước có tốc độ 3 m/s. Sau bao lâu thì đuổi kịp?', {dir: 'same', unit: 'ms', u1: 8, u2: 3, D: 100}],
  ['Hai động tử xuất phát cùng lúc từ A và B cách nhau 600 m đi ngược chiều, vận tốc lần lượt là 4 m/s và 6 m/s. Xác định vị trí gặp nhau.', {unit: 'ms', u1: 4, u2: 6, D: 600}],
  ['Hai xe cùng lúc đi ngược chiều từ A và B cách nhau 100 km, sau 1 giờ thì gặp nhau. Biết xe đi từ A có vận tốc 45 km/h. Tính vận tốc xe còn lại.', {v1: 45, v2: 55, d: 100}],
];
const rails: Case[] = [
  ['Thanh dẫn MN dài 20 cm trượt đều với vận tốc 5 m/s trên hai thanh ray đặt trong từ trường đều B = 0,4 T, điện trở mạch 2 Ω. Tính cường độ dòng điện cảm ứng.', {mode: 'pull', B: 0.4, l: 20, v: 5, R: 2}],
  ['Một thanh kim loại dài 50 cm được kéo với tốc độ 2 m/s trên hai ray song song nằm ngang, trong từ trường đều có cảm ứng từ 0,8 T vuông góc mặt phẳng ray. Mạch có điện trở 4 ôm. Tìm suất điện động cảm ứng.', {mode: 'pull', B: 0.8, l: 50, v: 2, R: 4}],
  ['Hai thanh ray cách nhau 40 cm đặt trong từ trường đều B = 0,2 T hướng từ dưới lên. Thanh MN trượt trên ray với vận tốc 10 m/s. Tính lực từ tác dụng lên thanh.', {mode: 'pull', b: 'out', B: 0.2, l: 40, v: 10}],
  ['Đoạn dây dẫn MN dạng thanh dài 10 cm đặt trên hai ray trong từ trường 0,5 T, có dòng điện 3 A chạy qua thanh. Tính lực từ làm thanh trượt.', {mode: 'power', B: 0.5, l: 10, I: 3}],
  ['Thanh đồng khối lượng 20 g đặt trên hai ray cách nhau 25 cm trong từ trường đều 0,1 T, nối hai đầu ray với nguồn điện thì dòng qua thanh là 5 A. Tính lực đẩy thanh.', {mode: 'power', B: 0.1, l: 25, I: 5}],
  ['Cho thanh MN trượt không ma sát trên hai ray, MN = 30 cm, B = 1 T, v = 1,5 m/s, R = 3 Ω. Xác định chiều và độ lớn dòng điện qua thanh.', {mode: 'pull', B: 1, l: 30, v: 1.5, R: 3}],
  ['Thanh dẫn trượt trên hai ray trong từ trường B = 0,5 T, hai ray cách nhau 40 cm, suất điện động cảm ứng là 0,6 V. Tính tốc độ của thanh.', {mode: 'pull', B: 0.5, l: 40, v: 3}],
];
const photos: Case[] = [
  ['Chiếu bức xạ có bước sóng 0,4 µm vào kim loại có công thoát 2,1 eV. Tính động năng ban đầu cực đại của electron quang điện.', {metal: 'other', A: 2.1, lam: 400}],
  ['Một kim loại có giới hạn quang điện 0,5 µm, được chiếu bởi ánh sáng bước sóng 0,3 µm. Tính hiệu điện thế hãm.', {metal: 'other', lam: 300}],
  ['Công thoát electron của một kim loại là 4,14 eV. Tính giới hạn quang điện của kim loại đó.', {metal: 'other', A: 4.14}],
  ['Chiếu ánh sáng tử ngoại bước sóng 250 nm vào tấm sodium trong tế bào quang điện. Hãy tính vận tốc ban đầu cực đại của electron quang điện.', {metal: 'na', lam: 250}],
  ['Chiếu bức xạ có λ = 0,33 µm vào cathode thì hiệu điện thế hãm là 1,5 V. Tính công thoát của kim loại làm cathode, biết hiện tượng quang điện xảy ra.', {metal: 'other', lam: 330, U: -1.5}],
  ['Kim loại có công thoát A = 3,04.10⁻¹⁹ J được chiếu bằng bức xạ tần số 7,5.10¹⁴ Hz. Có xảy ra hiện tượng quang điện không, vì sao?', {metal: 'other', lam: 400}],
  ['Đặt vào anode và cathode của tế bào quang điện hiệu điện thế 3 V, chiếu bức xạ 0,45 µm, công thoát của cathode là 2,26 eV. Tính động năng electron khi tới anode.', {A: 2.26, lam: 450, U: 3}],
];

describe.each([['PHYS_TWO_MOVERS', movers], ['PHYS_RAIL_ROD', rails], ['PHYS_PHOTOELECTRIC', photos]] as const)('đề → %s', (id, cases) => {
  it.each(cases)('%s', (say, want) => {
    const {m, set} = read(say);
    expect(m?.bp.templateId).toBe(id);
    for (const [k, v] of Object.entries(want)) expect(typeof v === 'number' ? Number(set[k]) : set[k], k).toEqual(typeof v === 'number' ? expect.closeTo(v, 3) : v);
  });
});

describe('không nhận nhầm', () => {
  it.each([
    'Một khung dây có 100 vòng, diện tích 200 cm² quay đều trong từ trường B = 0,2 T với tần số 50 Hz. Tính suất điện động cực đại.',
    'Một vòng dây có từ thông giảm đều từ 0,5 Wb về 0 trong 0,1 s. Tính suất điện động cảm ứng.',
    'Một đoạn dây dẫn dài 20 cm mang dòng điện 5 A đặt vuông góc trong từ trường đều B = 0,5 T. Tính lực từ tác dụng lên dây.',
    'Trong mẫu nguyên tử Bohr, electron chuyển từ quỹ đạo dừng có năng lượng −1,51 eV về −3,4 eV. Tính bước sóng phát ra.',
    'Ống tia X có hiệu điện thế 20 kV. Tính bước sóng ngắn nhất của tia X phát ra, bỏ qua động năng khi electron bật khỏi cathode.',
    'Hai xe nặng 2 kg và 3 kg đi ngược chiều với vận tốc 4 m/s và 2 m/s va chạm mềm vào nhau. Tính vận tốc sau va chạm.',
    'Một ca nô đi xuôi dòng sông với vận tốc 20 km/h, gặp một bè trôi theo dòng nước 4 km/h. Tính thời gian.',
    'Hai xe xuất phát từ A và B cách nhau 200 m, chuyển động nhanh dần đều ngược chiều với gia tốc 2 m/s². Sau bao lâu gặp nhau?',
    'Một người đi xe đạp đi 10 km với vận tốc 12 km/h rồi nghỉ 30 phút. Vẽ đồ thị quãng đường thời gian.',
    'Dùng cổng quang điện đo thời gian vật rơi từ độ cao 0,8 m.',
  ])('%s', (say) => {
    expect(['PHYS_TWO_MOVERS', 'PHYS_RAIL_ROD', 'PHYS_PHOTOELECTRIC']).not.toContain(problemModel(say)?.bp.templateId);
  });
});

describe('không lộ đáp số khi che', () => {
  const words = (say: string) => {
    const {m} = read(say);
    const meta = m!.bp.meta as {given: Given[]; set: Record<string, number | string>};
    const d = veilScene(withNumbers(scene(m!.bp.templateId!), meta.set), {given: meta.given, set: Object.keys(meta.set)});
    const [p, s] = [initialP(d), initialS(d)];
    return [...d.draw(p, 5, s).flatMap((h) => (h.t === 'text' ? [h.s] : [])), ...d.readouts!.map((r) => r.value(p, 5, s)), d.tell!(p, 5, s)].join(' | ');
  };
  it.each([
    [movers[0][0], ['40 km/h', '60 km/h', '120 km'], /1,2 h|48 km|72 km/],
    [movers[1][0], ['12 km/h', '36 km/h'], /1,5 h|18 km|8,5/],
    [movers[7][0], ['45 km/h', '100 km'], /55/],
    [rails[0][0], ['0,4 T', '20 cm', '5 m/s', '2 Ω'], /0,4 V|0,2 A|0,016/],
    [rails[6][0], ['0,5 T', '40 cm', '0,6 V'], /3 m\/s/],
    [photos[0][0], ['400 nm', '2,1 eV'], /(?<![\d,])(?:3,1 eV|1 eV|1 V|590|5,9)/],
    [photos[1][0], ['500 nm', '300 nm'], /1,65|2,48|4,14 eV/],
    [photos[2][0], ['4,14 eV'], /299|300 nm/],
  ] as [string, string[], RegExp][])('%s', (say, keep, leak) => {
    const w = words(say);
    for (const k of keep) expect(w).toContain(k);
    expect(w).not.toMatch(leak);
    expect(w).toContain('?');
  });
});

describe('lỗi từ lượt dò mảng Lí', () => {
  const meta = (say: string) => problemModel(say)!.bp.meta as {set?: Record<string, number | string>; drawn?: {num: Record<string, number>; pick?: {g: string}; sign?: number}; gas?: {to: number}};
  const set = (say: string) => meta(say).set!;
  const num = (say: string) => meta(say).drawn!.num;

  it('1: "khối lượng", "vuông góc" không biến cm thành cm³, cm²', () => {
    expect(set('Thanh MN dài 20 cm khối lượng 10 g đặt trên hai ray trong từ trường B = 0,5 T, dòng điện 2 A chạy qua thanh. Tính lực từ.').l).toBe(20);
    expect(set('Thanh MN dài 20 cm vuông góc với hai ray, trượt với vận tốc 2 m/s trong từ trường B = 0,5 T. Tính suất điện động.').l).toBe(20);
  });
  it('2: "cảm ứng từ" không phải dòng cảm ứng', () => {
    expect(set('Thanh MN đặt trên hai ray cách nhau 20 cm trong từ trường có cảm ứng từ 0,1 T, nối với nguồn điện, dòng 5 A. Tính lực từ.')).toMatchObject({mode: 'power', I: 5});
  });
  it('3: I = E/(R + r)', () => {
    expect(set('Thanh MN dài 20 cm đặt trên hai ray trong từ trường B = 0,5 T, hai đầu ray nối nguồn có E = 6 V, điện trở trong r = 1 Ω, mạch ngoài R = 5 Ω. Tính lực từ lên thanh.').I).toBe(1);
  });
  it('4: "kèm", "dòng" không phải kẽm, đồng', () => {
    expect(set('Chiếu bức xạ 0,3 µm vào kim loại chưa biết, kèm theo một kính lọc. Hiện tượng quang điện có xảy ra không?').metal).toBe('other');
    expect(set('Chiếu bức xạ 0,3 µm thì tế bào quang điện có dòng quang điện, biết công thoát nhỏ hơn năng lượng photon. Tính năng lượng photon.').metal).toBe('other');
    expect((readProblem('chieu buc xa 0,3 um vao tam kem. co xay ra hien tuong quang dien khong')!.bp.meta as {set: {metal: string}}).set.metal).toBe('zn');
  });
  it('5: bạc, nhôm có trong bảng; kim loại chưa chắc thì không dựng số bịa', () => {
    expect(set('Chiếu bức xạ bước sóng 0,2 µm vào tấm bạc. Xét hiện tượng quang điện.').metal).toBe('ag');
    expect(set('Chiếu ánh sáng bước sóng 250 nm vào tấm nhôm thì có hiện tượng quang điện không?').metal).toBe('al');
    expect(problemModel('Chiếu bức xạ bước sóng 0,2 µm vào tấm platinum. Xét hiện tượng quang điện.')?.bp.templateId).not.toBe('PHYS_PHOTOELECTRIC');
  });
  it('6: động năng ban đầu cực đại không phải công thoát', () => {
    expect(set('Chiếu bức xạ bước sóng 0,4 µm vào cathode tế bào quang điện thì electron có động năng ban đầu cực đại 1,5 eV. Tính công thoát.').A).toBeCloseTo(1.6, 2);
  });
  it('7: "sau 30 phút", "sau 1 giờ" không phải xuất phát muộn', () => {
    expect(set('Hai xe cùng khởi hành từ A và B cách nhau 100 km đi ngược chiều với vận tốc 40 km/h và 60 km/h. Tính khoảng cách giữa hai xe sau 30 phút kể từ khi gặp nhau.').tre).toBe(0);
    expect(set('Hai xe đi ngược chiều từ A và B cách nhau 100 km với vận tốc 40 km/h và 30 km/h. Sau 1 giờ hai xe cách nhau bao nhiêu?').tre).toBe(0);
  });
  it('8: thứ tự A/B, trước/sau theo lời đề', () => {
    expect(set('Hai vật chuyển động cùng chiều, cách nhau 100 m. Xe phía trước có vận tốc 3 m/s, xe phía sau 8 m/s. Sau bao lâu xe sau đuổi kịp xe trước?')).toMatchObject({u1: 8, u2: 3});
    expect(set('Xe máy đi từ B với vận tốc 40 km/h, ô tô đi từ A với vận tốc 60 km/h, cùng chiều từ A đến B, A cách B 30 km. Khi nào ô tô đuổi kịp xe máy?')).toMatchObject({v1: 60, v2: 40});
    expect(set('Hai xe đi ngược chiều, xe đi từ B vận tốc 50 km/h, xe đi từ A vận tốc 40 km/h, AB dài 90 km. Sau bao lâu gặp nhau?')).toMatchObject({v1: 40, v2: 50});
    expect(set('Hai xe cùng lúc đi ngược chiều từ A và B cách nhau 100 km, sau 1 giờ thì gặp nhau. Biết xe đi từ B có vận tốc 45 km/h. Tính vận tốc xe đi từ A.')).toMatchObject({v1: 55, v2: 45});
  });
  it('9: "đến 6 giờ 30 phút" là giờ; quay lại, cùng rời A thì không dựng ngược chiều', () => {
    expect(set('Lúc 6 giờ một xe đi từ A với vận tốc 40 km/h, đến 6 giờ 30 phút xe khác đi từ B ngược chiều với vận tốc 60 km/h. AB dài 120 km. Khi nào hai xe gặp nhau?').tre).toBe(0.5);
    for (const say of [
      'Hai xe đi ngược chiều, một xe từ A đến B rồi quay lại với vận tốc 40 km/h, xe kia 30 km/h, AB dài 100 km. Khi nào gặp nhau?',
      'Hai người cùng xuất phát từ A đi về B với vận tốc 5 km/h và 10 km/h, AB dài 20 km. Người đi nhanh đến B rồi đi ngược chiều trở lại. Khi nào gặp nhau?',
      'Hai xe cùng xuất phát từ A đi về B với vận tốc 40 km/h và 60 km/h, AB dài 120 km. Khi nào gặp nhau?',
    ]) expect(problemModel(say)?.bp.templateId).not.toBe('PHYS_TWO_MOVERS');
  });
  it('10: khối lượng riêng của gỗ không bị lấy làm của nước', () => {
    expect(num('Một khối gỗ thể tích 200 cm³ được thả vào nước, khối lượng riêng của gỗ là 600 kg/m³. Tính lực đẩy Ác-si-mét.')).toMatchObject({rho: 600, rhoL: 1000});
  });
  it('11, 12: giây cuối; cảnh rơi dùng g của đề', () => {
    expect(num('Một vật rơi tự do, trong giây cuối rơi được 35 m. Lấy g = 10 m/s². Tính độ cao thả vật.').h).toBe(80);
    const q = meta('Một vật được thả rơi tự do, sau 3 s thì chạm đất. Lấy g = 10 m/s². Tính độ cao.').drawn!;
    expect([q.num.h, q.pick?.g]).toEqual([45, 'earth10']);
    const d = scene('PHYS_FREE_FALL');
    expect(d.readouts![1].value({...initialP(d), h: 45}, 0, {...initialS(d), g: 'earth10'})).toBe('3 s');
  });
  it('13: tăng thêm, giảm bớt là độ thay đổi', () => {
    expect(meta('Một khối khí ở 27 °C, thể tích 5 lít được đun đẳng áp cho nhiệt độ tăng thêm 100 °C. Tính thể tích lúc sau.').gas!.to).toBeCloseTo(20 / 3, 6);
    expect(meta('Một khối khí ở áp suất 2 atm, thể tích 6 lít, nén đẳng nhiệt cho áp suất tăng thêm 1 atm. Tính thể tích.').gas!.to).toBeCloseTo(4, 6);
    expect(meta('Một khối khí ở áp suất 3 atm thể tích 4 lít giãn đẳng nhiệt cho áp suất giảm bớt 1 atm. Tính thể tích.').gas!.to).toBeCloseTo(6, 6);
  });
  it('14: 75% đã phân rã thì còn 25%', () => {
    expect(set('Một chất phóng xạ có chu kì bán rã 8 ngày. Sau bao lâu thì 75% số hạt đã bị phân rã?').r).toBe(25);
  });
  it('15: đòn bẩy tính vật thứ hai cho cân bằng', () => {
    expect(num('Đòn bẩy AB dài 1 m, điểm tựa O cách A 0,2 m. Đầu A treo vật 4 kg. Phải treo ở đầu B vật có khối lượng bao nhiêu để đòn bẩy cân bằng?')).toMatchObject({m0: 4, d0: 0.2, m1: 1, d1: 0.8});
  });
  it('16: "ảnh cao 1 cm" không phải d′', () => {
    const q = meta('Vật sáng AB cao 2 cm đặt trước thấu kính phân kì cách kính 30 cm cho ảnh cao 1 cm. Tính tiêu cự.').drawn!;
    expect([q.num.f, q.sign]).toEqual([30, -1]);
  });
  it('17: cho dòng cảm ứng, hỏi vận tốc', () => {
    expect(set('Thanh MN dài 50 cm trượt trên hai ray trong từ trường B = 0,4 T, mạch có điện trở 2 Ω, cường độ dòng điện cảm ứng là 0,3 A. Tính vận tốc của thanh.').v).toBe(3);
  });
  it('18: năng lượng photon cho λ, không phải công thoát', () => {
    expect(set('Chiếu chùm sáng có photon năng lượng 4 eV vào kim loại có công thoát 2 eV trong hiện tượng quang điện. Tính động năng cực đại.')).toMatchObject({A: 2, lam: 310.206});
  });
  it('19: lời kể gọi đúng tên vật', () => {
    const say = (s: string) => {
      const d = drawnScene(meta(s).drawn as never);
      return d.tell!(initialP(d), 5, initialS(d));
    };
    expect(say('Viên đạn khối lượng 10 g bay với vận tốc 300 m/s cắm vào khối gỗ khối lượng 990 g đang nằm yên. Tính vận tốc sau va chạm.')).toContain('Viên đạn cắm vào khối gỗ');
    expect(say('Quả cầu 2 kg chuyển động 3 m/s va chạm mềm với quả cầu 1 kg đang đứng yên. Tính vận tốc sau.')).not.toMatch(/(?<!\p{L})[Xx]e(?!\p{L})/u);
    expect(say('Xe 2 kg chạy 3 m/s va chạm mềm với xe 1 kg đang đứng yên. Tính vận tốc sau.')).toContain('Hai xe');
  });
  it('20: đun nước lấy đúng khối lượng của đề; chuỗi thức ăn kể tên loài thì vẽ đúng loài', () => {
    expect(set('Một ấm đun nước. Tính nhiệt lượng cần cung cấp để đun 2 kg nước từ 20 °C lên 100 °C.')).toMatchObject({m: 2});
    expect(readProblem('Thả miếng nhôm 0,5 kg ở 100 °C vào nước. Tính nhiệt lượng nhôm tỏa ra.')?.bp.meta?.set ?? {}).not.toMatchObject({m: 0.5});
    expect((problemModel('Chuỗi thức ăn gồm cỏ, châu chấu, ếch, rắn, đại bàng')?.bp.meta?.drawn as {names: string[]}).names).toHaveLength(5);
    const roles = (t: string) => { const d = drawnScene(meta(t).drawn as never); return JSON.stringify([d.draw(initialP(d), 0, initialS(d)), d.tell?.(initialP(d), 0, initialS(d))]); };
    expect(roles('Chuỗi thức ăn gồm cỏ, châu chấu, ếch, rắn. Loài nào là sinh vật tiêu thụ bậc 2?')).not.toMatch(/tiêu thụ bậc \d/);
    expect(roles('Chuỗi thức ăn gồm cỏ, châu chấu, ếch, rắn. Nếu ếch biến mất thì sao?')).toContain('tiêu thụ bậc 2');
  });
  it('21: lai liên kết gene từ đề: thanh tỉ lệ để trống, không đo ra đáp số', () => {
    const bars = (fig: object) => {
      const d = drawnScene(fig as never);
      return d.draw(initialP(d), 0, initialS(d)).filter((q) => q.t === 'rect' && q.x === 280).length;
    };
    const fig = meta('Cho P dị hợp hai cặp gene AB/ab lai phân tích, hoán vị gene với tần số 20%. Tính tỉ lệ kiểu hình đời con').drawn as object;
    expect(bars(fig)).toBe(4);
    expect(bars({...fig, calc: false})).toBe(8);
  });
});
