import {describe, expect, it} from 'vitest';
import {buildScene, renderScene, sectionHits, type GeoScene} from '../utils/geometryProblem';
import {freePoints, moveFreePoint} from '../utils/geoTools';
import {add, cross, dot, len, mul, norm, sub, type V3} from '../utils/solids';
import {geoOrder, splitOrders, twoParallelograms, type GeoStep} from '../utils/voice/geoOrder';
import {geoNames, freshFigure} from '../utils/voice/geoNames';
import {unmetFacts} from './geoFacts';
import {geoSpeech} from '../utils/voice/geoSpeech';
import {PRESETS} from '../utils/presets';
import * as heard from './heardGoogle.fixture';
import * as problems from './problems.fixture';
import * as real from './problemsReal.fixture';

const fig = (t: string) => buildScene(t).scene!;
const chop = () => fig('Cho hình chóp S.ABCD có đáy là hình vuông, SA vuông góc với đáy');
const tudien = () => fig('cho tứ diện ABCD');
const lp = () => fig("Cho hình lập phương ABCD.A'B'C'D' cạnh a");
const lt = () => fig("Cho lăng trụ ABC.A'B'C'");
const tg = () => fig('Cho tam giác ABC');
const tron = () => fig('Cho đường tròn tâm O');

const P = (sc: GeoScene, n: string) => sc.pts[n] as V3;
const dist = (sc: GeoScene, a: string, b: string) => len(sub(P(sc, a), P(sc, b)));
const dir = (sc: GeoScene, a: string, b: string) => norm(sub(P(sc, b), P(sc, a)));
const normal = (sc: GeoScene, [a, b, c]: string[]) => norm(cross(sub(P(sc, b), P(sc, a)), sub(P(sc, c), P(sc, a))));
const parallel = (u: V3, v: V3) => len(cross(u, v)) < 1e-5;
const perp = (u: V3, v: V3) => Math.abs(dot(u, v)) < 1e-5;
const onPlane = (sc: GeoScene, plane: string[], n: string) => Math.abs(dot(normal(sc, plane), sub(P(sc, n), P(sc, plane[0])))) < 1e-5;
const collinear = (sc: GeoScene, a: string, b: string, c: string) => parallel(dir(sc, a, b), dir(sc, a, c));
const hasSeg = (sc: GeoScene, a: string, b: string) => [...sc.aux, ...sc.edges].some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** chạy lần lượt các lệnh, mỗi lệnh phải đổi được hình */
function run(sc: GeoScene, ...orders: string[]): GeoScene {
  for (const o of orders) {
    const r = geoOrder(sc, o);
    if (!r || !('scene' in r)) throw new Error(`${o} → ${JSON.stringify(r)}`);
    sc = r.scene;
  }
  return sc;
}
const say = (r: GeoStep | null) => (r && 'say' in r ? r.say : r && 'miss' in r ? `MISS ${r.miss}` : r && 'tell' in r ? r.tell : String(r));
const missed = (sc: GeoScene, o: string, re: RegExp) => {
  const r = geoOrder(sc, o);
  expect(r && 'miss' in r ? r.miss : `không miss: ${say(r)}`, o).toMatch(re);
};
/** kéo đỉnh rồi trả cảnh mới (phải đổi thật) */
function drag(sc: GeoScene, n: string): GeoScene {
  expect(freePoints(sc)).toContain(n);
  const p = P(sc, n);
  const out = moveFreePoint(sc, n, sc.dim === 2 ? [p[0] + 0.3, p[1] + 0.2, 0] : sc.defs?.[n] ? [p[0], p[1] * 1.4, p[2]] : [p[0] + 0.25, p[1], p[2] + 0.2]);
  expect(len(sub(P(out, n), p)), `kéo ${n}`).toBeGreaterThan(1e-3);
  return out;
}
/** thiết diện cuối: số cạnh */
const sides = (sc: GeoScene) => {
  const x = sc.sections![sc.sections!.length - 1];
  return sectionHits(sc.edges, (n) => sc.pts[n] as V3, x.plane)!.length;
};
const lastPlane = (sc: GeoScene) => sc.sections![sc.sections!.length - 1].plane;
/** mặt cắt phải thật sự được vẽ (thêm ít nhất một đa giác) */
const drawn = (before: GeoScene, after: GeoScene) => expect(renderScene(after).polys?.length ?? 0).toBeGreaterThan(renderScene(before).polys?.length ?? 0);

describe('tách lệnh', () => {
  it.each([
    ['thêm điểm M là trung điểm AB thêm điểm N là trung điểm SC nối M với N', 3],
    ['M là trung điểm AB N là trung điểm cạnh SC nối M với N vẽ thiết diện MNP', 4],
    ['thêm điểm M là trung điểm của AB, thêm điểm N là trung điểm cạnh SC, nối M với N, vẽ thiết diện MNP, vẽ mặt phẳng qua M song song với đáy', 5],
    ['lấy K trên SC sao cho SK bằng 2 KC', 1],
    ['qua M kẻ đường thẳng song song với BC cắt SC tại K', 1],
    ['vẽ mặt phẳng qua M song song với đáy', 1],
    ['cắt hình chóp bởi mặt phẳng MNC', 1],
    ['nối A với G kéo dài cắt BC tại I', 1],
    ['E đối xứng với A qua B', 1],
    ['vẽ đường cao AH và trung tuyến AM', 2],
    ['Nối M với N rồi vẽ thiết diện MNP xong tính độ dài MN', 3],
    ['gọi O là tâm đáy kẻ đường cao SH', 2],
    ['giao điểm của SC và mặt phẳng ABD', 1],
    ['góc giữa SC và đáy', 1],
    ['xoay sang trái phóng to lên', 2],
    ['thiết diện qua M N P', 1],
    ['cho mình vẽ thiết diện MNP', 1],
    ['hoàn tác', 1],
  ])('%s', (t, n) => expect(splitOrders(t)).toHaveLength(n));
});

describe('hình chóp', () => {
  it('chuỗi lệnh của thầy cô, rồi kéo đỉnh', () => {
    let sc = chop();
    for (const o of splitOrders('thêm điểm M là trung điểm AB thêm điểm N là trung điểm SC nối M với N lấy P là trung điểm AD vẽ thiết diện MNP')) sc = run(sc, o);
    expect(hasSeg(sc, 'M', 'N')).toBe(true);
    expect([3, 4, 5]).toContain(sides(sc));
    drawn(chop(), sc);
    for (const s of [drag(sc, 'S'), drag(sc, 'B')]) {
      expect(dist(s, 'A', 'M')).toBeCloseTo(dist(s, 'M', 'B'), 6);
      expect(dist(s, 'S', 'N')).toBeCloseTo(dist(s, 'N', 'C'), 6);
    }
  });
  it.each([
    'vẽ mặt phẳng qua M song song với đáy',
    'mặt phẳng qua M song song với ABCD',
    'qua M song song mặt phẳng đáy',
  ])('%s', (o) => {
    const base = run(chop(), 'M là trung điểm SA');
    const sc = run(base, o);
    drawn(base, sc);
    expect(sides(sc)).toBe(4);
    for (const s of [sc, drag(sc, 'S'), drag(sc, 'B')]) {
      expect(parallel(normal(s, lastPlane(s)), normal(s, ['A', 'B', 'C']))).toBe(true);
      expect(onPlane(s, lastPlane(s), 'M')).toBe(true);
    }
  });
  it('song song mặt bên SBC', () => {
    const sc = run(chop(), 'M là trung điểm AB', 'vẽ mặt phẳng qua M song song với SBC');
    expect(sides(sc)).toBe(4);
    for (const s of [sc, drag(sc, 'S')]) expect(parallel(normal(s, lastPlane(s)), normal(s, ['S', 'B', 'C']))).toBe(true);
  });
  it('qua M song song BC và SA', () => {
    const sc = run(chop(), 'M là trung điểm AB', 'qua M song song với BC và SA');
    expect(sides(sc)).toBe(4);
    for (const s of [sc, drag(sc, 'B')]) {
      const n = normal(s, lastPlane(s));
      expect(perp(n, dir(s, 'B', 'C')) && perp(n, dir(s, 'S', 'A'))).toBe(true);
    }
  });
  it('qua MN song song SA', () => {
    const sc = run(chop(), 'M là trung điểm AB', 'N là trung điểm CD', 'mặt phẳng qua MN song song với SA');
    for (const s of [sc, drag(sc, 'S')]) {
      expect(perp(normal(s, lastPlane(s)), dir(s, 'S', 'A'))).toBe(true);
      expect(onPlane(s, lastPlane(s), 'N')).toBe(true);
    }
  });
  it('qua M vuông góc SC', () => {
    const sc = run(chop(), 'M là trung điểm SB', 'mặt phẳng qua M vuông góc với SC');
    for (const s of [sc, drag(sc, 'S'), drag(sc, 'B')]) {
      expect(parallel(normal(s, lastPlane(s)), dir(s, 'S', 'C'))).toBe(true);
      expect(onPlane(s, lastPlane(s), 'M')).toBe(true);
    }
  });
  it('trung trực của SC', () => {
    const sc = run(chop(), 'mặt phẳng trung trực của SC');
    expect(parallel(normal(sc, lastPlane(sc)), dir(sc, 'S', 'C'))).toBe(true);
  });
  it('chứa MN và vuông góc đáy', () => {
    const sc = run(chop(), 'M là trung điểm SB', 'N là trung điểm CD', 'mặt phẳng chứa MN vuông góc với đáy');
    for (const s of [sc, drag(sc, 'S')]) {
      expect(perp(normal(s, lastPlane(s)), normal(s, ['A', 'B', 'C']))).toBe(true);
      expect(onPlane(s, lastPlane(s), 'N')).toBe(true);
    }
  });
  it.each([
    ['vẽ mặt phẳng SAC', 3],
    ['mặt phẳng SBD', 3],
    ['cắt hình chóp bởi mặt phẳng MNC', 3],
    ['thiết diện qua M N C', 3],
    ['thiết diện của hình chóp S.ABCD cắt bởi mặt phẳng (MNC)', 3],
    ['tô màu mặt SBC', 3],
  ])('%s', (o) => {
    const base = run(chop(), 'M là trung điểm AB', 'N là trung điểm SA');
    drawn(base, run(base, o));
  });
  it('đường cao SH rơi đúng đáy (trùng A vì SA ⊥ đáy)', () => expect(say(geoOrder(chop(), 'vẽ đường cao SH'))).toContain('H trùng A'));
  it('đường cao AH của tam giác SAB', () => {
    const sc = run(chop(), 'đường cao AH của tam giác SAB');
    for (const s of [sc, drag(sc, 'S')]) expect(perp(dir(s, 'A', 'H'), dir(s, 'S', 'B')) && collinear(s, 'S', 'B', 'H')).toBe(true);
  });
  it('tâm đáy, trọng tâm, hình chiếu', () => {
    const sc = run(chop(), 'gọi O là tâm đáy', 'G là trọng tâm tam giác SBC', 'H là hình chiếu của A lên SB', 'K là hình chiếu vuông góc của A lên mặt phẳng SBD', 'kẻ đường chéo AC và BD');
    for (const s of [sc, drag(sc, 'S'), drag(sc, 'B')]) {
      expect(dist(s, 'O', 'A')).toBeCloseTo(dist(s, 'O', 'C'), 6);
      expect(len(sub(P(s, 'G'), mul(add(add(P(s, 'S'), P(s, 'B')), P(s, 'C')), 1 / 3)))).toBeLessThan(1e-6);
      expect(perp(dir(s, 'A', 'H'), dir(s, 'S', 'B'))).toBe(true);
      expect(onPlane(s, ['S', 'B', 'D'], 'K') && parallel(dir(s, 'A', 'K'), normal(s, ['S', 'B', 'D']))).toBe(true);
    }
    expect(hasSeg(sc, 'A', 'C') && hasSeg(sc, 'B', 'D')).toBe(true);
  });
  it.each([
    ['lấy K trên SC sao cho SK bằng 2 KC', 2 / 3],
    ['K trên SC sao cho SK = 2KC', 2 / 3],
    ['lấy K thuộc SC sao cho SK bằng một phần ba SC', 1 / 3],
    ['K trên cạnh SC sao cho KC bằng ba lần SK', 1 / 4],
    ['K nằm trên SC sao cho SK bằng KC', 1 / 2],
    ['lấy điểm K trên cạnh SC', 0.6],
  ])('%s', (o, t) => {
    const sc = run(chop(), o);
    for (const s of [sc, drag(sc, 'S')]) expect(dist(s, 'S', 'K') / dist(s, 'S', 'C')).toBeCloseTo(t, 6);
  });
  it('trung điểm không đặt tên', () => expect(say(geoOrder(chop(), 'thêm trung điểm AB'))).toBe('M là trung điểm AB'));
  it('giao tuyến', () => {
    expect(say(geoOrder(chop(), 'vẽ giao tuyến của SAC và SBD'))).toContain('Giao tuyến của (SAC) và (SBD)');
    run(chop(), 'giao tuyến của mặt phẳng SAB và mặt phẳng SCD');
  });
  it('giao điểm đường và mặt, đường song song cắt cạnh', () => {
    const sc = run(chop(), 'M là trung điểm SB', 'qua M kẻ đường thẳng song song với BC cắt SC tại K', 'I là giao điểm của AK và mặt phẳng SBD');
    for (const s of [sc, drag(sc, 'S'), drag(sc, 'B')]) {
      expect(parallel(dir(s, 'M', 'K'), dir(s, 'B', 'C')) && collinear(s, 'S', 'C', 'K')).toBe(true);
      expect(onPlane(s, ['S', 'B', 'D'], 'I') && collinear(s, 'A', 'K', 'I')).toBe(true);
    }
  });
  it('đối xứng', () => {
    const sc = run(chop(), 'E đối xứng với A qua B', 'F đối xứng với S qua đáy', 'I là điểm đối xứng của B qua SA');
    for (const s of [sc, drag(sc, 'S'), drag(sc, 'B')]) {
      expect(len(sub(P(s, 'E'), sub(mul(P(s, 'B'), 2), P(s, 'A'))))).toBeLessThan(1e-6);
      expect(len(sub(mul(add(P(s, 'F'), P(s, 'S')), 0.5), P(s, 'A')))).toBeLessThan(1e-6);
      expect(len(sub(mul(add(P(s, 'I'), P(s, 'B')), 0.5), P(s, 'A')))).toBeLessThan(1e-6);
    }
  });
  it.each([
    ['nối M với N', /Đã có đoạn MN/],
    ['nối M với K', /chưa có điểm K/],
    ['M là trung điểm BC', /đã có điểm M/],
    ['thiết diện MNK', /chưa có điểm K/],
    ['thiết diện MN', /ba điểm/],
    ['xóa đoạn AB', /cạnh của hình/],
    ['xóa điểm A', /đỉnh của hình/],
    ['vẽ mặt cầu ngoại tiếp', /mặt cầu/],
    ['M là giao của SA và BC', /đã có điểm M/],
    ['I là giao của SA và BC', /chéo nhau/],
    ['mặt phẳng ABCN', /không cùng nằm/],
    ['vẽ đường song song với M', /Chưa/],
  ])('từ chối: %s', (o, re) => missed(run(chop(), 'M là trung điểm AB', 'N là trung điểm SC', 'nối M với N'), o, re));
  it.each(['vì sao thiết diện là ngũ giác', 'chứng minh MN song song với BC', 'chạy', 'đặt lại', 'tăng góc nghiêng lên 30 độ', 'hôm nay chúng ta học bài mới', 'nữa', 'thêm nữa', 'tiếp', 'chuyển sang bài khác'])(
    'không phải lệnh hình: %s',
    (o) => expect(geoOrder(chop(), o)).toBeNull(),
  );
  it('xóa, ẩn, hiện, đổi tên', () => {
    let sc = run(chop(), 'M là trung điểm AB', 'N là trung điểm SC', 'nối M với N', 'thiết diện MNA');
    sc = run(sc, 'xóa đoạn MN');
    expect(sc.aux).toHaveLength(0);
    sc = run(sc, 'xóa thiết diện');
    expect(sc.sections).toHaveLength(0);
    sc = run(sc, 'ẩn điểm M');
    expect(sc.hiddenPts).toEqual(['M']);
    sc = run(sc, 'hiện điểm M', 'ẩn tên điểm A');
    expect(sc.hiddenPts).toEqual([]);
    expect(sc.hiddenLabels).toEqual(['A']);
    sc = run(sc, 'đổi tên M thành K', 'đổi tên A thành E');
    expect(sc.pts.M).toBeUndefined();
    expect(sc.faces[0]).toContain('E');
    expect(dist(sc, 'E', 'K')).toBeCloseTo(dist(sc, 'K', 'B'), 6);
    sc = run(sc, 'xóa điểm K');
    expect(sc.pts.K).toBeUndefined();
  });
  it('xóa mặt phẳng dọn điểm phụ', () => {
    const sc = run(chop(), 'M là trung điểm SA', 'mặt phẳng qua M song song với đáy', 'xóa mặt phẳng');
    expect(sc.order.filter((n) => n.startsWith('#'))).toEqual([]);
  });
  it.each([
    ['tính độ dài SC', /^SC ≈ [\d,]+·AB .*chưa cho số đo/],
    ['góc giữa SC và đáy', /Góc giữa SC và đáy = [\d,]+° \(theo hình vẽ\)/],
    ['góc SCA', /∠SCA = [\d,]+°/],
    ['góc giữa SBC và đáy', /Góc giữa SBC và đáy/],
    ['góc giữa SA và BC', /= 90°/],
  ])('%s', (o, re) => expect(say(geoOrder(chop(), o))).toMatch(re));
  it('số đo khi đề cho cạnh a', () => {
    const sc = fig('Cho hình chóp S.ABCD đáy là hình vuông cạnh a, SA vuông góc với đáy, SA = a');
    expect(say(geoOrder(sc, 'tính SC'))).toBe('SC = a√3 (≈ 1,73a)');
    expect(say(geoOrder(sc, 'khoảng cách từ A đến SBC'))).toBe('d(A, SBC) = a√2/2 (≈ 0,71a)');
    expect(say(geoOrder(sc, 'khoảng cách giữa SB và CD'))).toBe('d(SB, CD) = a');
    expect(say(geoOrder(sc, 'góc giữa SC và đáy'))).toBe('Góc giữa SC và đáy = 35,3°');
    expect(say(geoOrder(sc, 'diện tích tam giác SBC'))).toContain('√2/2 a²');
    expect(say(geoOrder(sc, 'diện tích đáy'))).toContain('1 a²');
    expect(say(geoOrder(sc, 'thể tích khối chóp'))).toContain('V = 1/3 a³');
    expect(say(geoOrder(run(sc, 'mặt phẳng SAC'), 'diện tích thiết diện'))).toContain('a²');
  });
  it('hiển thị và việc của khung', () => {
    expect(run(chop(), 'tô màu các mặt').colors).toBe(true);
    expect(run(chop(), 'ẩn nét khuất').hideHidden).toBe(true);
    expect(run(chop(), 'ẩn nét khuất', 'hiện nét khuất').hideHidden).toBe(false);
    for (const [o, a] of [
      ['khai triển hình chóp', {do: 'net', on: true}],
      ['gập lại', {do: 'net', on: false}],
      ['hoàn tác', {do: 'undo'}],
      ['bỏ bước vừa rồi', {do: 'undo'}],
      ['làm lại', {do: 'redo'}],
      ['xóa hình', {do: 'remove'}],
      ['về góc nhìn ban đầu', {do: 'view'}],
    ] as const)
      expect(geoOrder(chop(), o), o).toMatchObject({act: a});
  });
});

describe('tứ diện, lập phương, lăng trụ', () => {
  it('tứ diện: thiết diện hình bình hành / song song', () => {
    const sc = run(tudien(), 'M là trung điểm AB', 'mặt phẳng qua M song song với AC và BD');
    expect(sides(sc)).toBe(4);
    for (const s of [sc, drag(sc, 'A'), drag(sc, 'B')]) {
      const n = normal(s, lastPlane(s));
      expect(perp(n, dir(s, 'A', 'C')) && perp(n, dir(s, 'B', 'D'))).toBe(true);
    }
    expect(say(geoOrder(run(tudien(), 'M là trung điểm AB'), 'mặt phẳng qua M song song với AC và BD'))).toContain('hình bình hành');
  });
  it('tứ diện: trọng tâm, nối kéo dài', () => {
    const sc = run(tudien(), 'G là trọng tâm tam giác BCD', 'nối B với G kéo dài cắt CD tại I');
    for (const s of [sc, drag(sc, 'B')]) expect(dist(s, 'C', 'I')).toBeCloseTo(dist(s, 'I', 'D'), 6);
  });
  it('lập phương: lục giác đều', () => {
    let sc = run(lp(), 'M là trung điểm AB', 'N là trung điểm BC', "P là trung điểm CC'");
    const r = geoOrder(sc, 'vẽ thiết diện MNP');
    expect(say(r)).toBe('Thiết diện qua (MNP) là lục giác đều');
    sc = run(sc, 'vẽ thiết diện MNP');
    expect(sides(sc)).toBe(6);
  });
  it.each([
    ["thiết diện AB'D'", 'tam giác đều'],
    ["mặt phẳng ACC'A'", 'hình chữ nhật'],
    ["mặt phẳng A'BD", 'tam giác đều'],
    ['mặt phẳng ABCD', 'hình vuông'],
  ])('%s', (o, shape) => expect(say(geoOrder(lp(), o))).toContain(shape));
  it("mặt phẳng qua A vuông góc với BD'", () => {
    const sc = run(lp(), "mặt phẳng qua A vuông góc với BD'");
    // qua A vuông góc BD' chỉ chạm khối tại... phải đúng tính chất
    expect(parallel(normal(sc, lastPlane(sc)), dir(sc, 'B', "D'"))).toBe(true);
  });
  it('lập phương: đo', () => {
    expect(say(geoOrder(lp(), "độ dài AC'"))).toBe("AC' = a√3 (≈ 1,73a)");
    expect(say(geoOrder(lp(), "góc giữa AC' và đáy"))).toContain('35,3°');
  });
  it('lăng trụ: trung điểm, song song, trọng tâm', () => {
    const sc = run(lt(), "M là trung điểm BB'", 'mặt phẳng qua M song song với đáy', "G là trọng tâm tam giác A'B'C'", "nối G với M");
    for (const s of [sc, drag(sc, 'B')]) expect(parallel(normal(s, lastPlane(s)), normal(s, ['A', 'B', 'C']))).toBe(true);
    expect(sides(sc)).toBe(3);
  });
});

describe('hình phẳng', () => {
  it('ba đường cao, trung tuyến, phân giác', () => {
    let sc = run(tg(), 'vẽ ba đường cao');
    expect(sc.aux).toHaveLength(3);
    for (const [a, h] of sc.aux) expect(perp(dir(drag(sc, 'A'), a, h), dir(drag(sc, 'A'), ...(['A', 'B', 'C'].filter((x) => x !== a) as [string, string])))).toBe(true);
    expect(run(tg(), 'ba đường trung tuyến').aux).toHaveLength(3);
    sc = run(tg(), 'kẻ ba đường phân giác');
    expect(sc.aux).toHaveLength(3);
  });
  it('đường cao, trung tuyến, phân giác có tên', () => {
    const sc = run(tg(), 'đường cao AH', 'trung tuyến AM', 'phân giác AD');
    for (const s of [sc, drag(sc, 'A'), drag(sc, 'B')]) {
      expect(perp(dir(s, 'A', 'H'), dir(s, 'B', 'C'))).toBe(true);
      expect(dist(s, 'B', 'M')).toBeCloseTo(dist(s, 'M', 'C'), 6);
      expect(dist(s, 'B', 'D') / dist(s, 'D', 'C')).toBeCloseTo(dist(s, 'A', 'B') / dist(s, 'A', 'C'), 6);
    }
  });
  it.each(['phân giác góc A', 'phân giác góc BAC', 'đường cao từ A', 'đường cao hạ từ A xuống BC'])('%s', (o) => expect(run(tg(), o).aux).toHaveLength(1));
  it('trực tâm, trọng tâm, tâm đường tròn', () => {
    const sc = run(tg(), 'H là trực tâm tam giác ABC', 'G là trọng tâm tam giác ABC', 'O là tâm đường tròn ngoại tiếp tam giác ABC', 'I là tâm đường tròn nội tiếp');
    for (const s of [sc, drag(sc, 'C')]) {
      expect(perp(dir(s, 'A', 'H'), dir(s, 'B', 'C'))).toBe(true);
      expect(dist(s, 'O', 'A')).toBeCloseTo(dist(s, 'O', 'B'), 6);
      expect(dist(s, 'O', 'A')).toBeCloseTo(dist(s, 'O', 'C'), 6);
    }
  });
  it('đường tròn ngoại tiếp, nội tiếp, tiếp tuyến tại A', () => {
    const sc = run(tg(), 'vẽ đường tròn ngoại tiếp tam giác ABC', 'tiếp tuyến tại A');
    expect(sc.circles).toHaveLength(1);
    const c = sc.circles![0];
    const [a, b] = sc.aux[0];
    expect(perp(norm(sub(P(sc, b), P(sc, a))), norm(sub(P(sc, 'A'), c.center)))).toBe(true);
    expect(run(tg(), 'đường tròn nội tiếp tam giác ABC').circles).toHaveLength(1);
  });
  it('song song, vuông góc, trung trực', () => {
    const sc = run(tg(), 'M là trung điểm AB', 'qua M kẻ đường thẳng song song với BC cắt AC tại N', 'qua M kẻ đường vuông góc với BC');
    for (const s of [sc, drag(sc, 'A')]) expect(parallel(dir(s, 'M', 'N'), dir(s, 'B', 'C')) && collinear(s, 'A', 'C', 'N')).toBe(true);
    for (const o of ['đường trung trực của BC', 'qua A kẻ đường thẳng song song với BC']) {
      const s = run(tg(), o);
      const [a, b] = s.aux[0];
      expect((o.includes('trực') ? perp : parallel)(dir(s, a, b), dir(s, 'B', 'C'))).toBe(true);
    }
  });
  it('giao điểm, đối xứng, nối', () => {
    const sc = run(tg(), 'M là trung điểm BC', 'N là trung điểm AC', 'nối A với M', 'nối B với N', 'G là giao điểm của AM và BN', 'D đối xứng với A qua M', 'E đối xứng với A qua BC', 'nối B với D và C');
    for (const s of [sc, drag(sc, 'A'), drag(sc, 'B')]) {
      expect(dist(s, 'A', 'G')).toBeCloseTo(2 * dist(s, 'G', 'M'), 6);
      expect(len(sub(mul(add(P(s, 'A'), P(s, 'D')), 0.5), P(s, 'M')))).toBeLessThan(1e-6);
      expect(perp(dir(s, 'A', 'E'), dir(s, 'B', 'C'))).toBe(true);
    }
  });
  it('điểm trùng: gộp nhãn một lần', () => {
    const sc = run(tg(), 'M là trung điểm BC', 'D đối xứng với B qua M');
    expect(sc.merged.C).toEqual(['D']);
    expect(say(geoOrder(sc, 'D đối xứng với B qua M'))).toBe('D đã có');
  });
  it('đo trong tam giác', () => {
    const sc = fig('Cho tam giác ABC có AB = 6, AC = 8, BC = 10');
    expect(say(geoOrder(sc, 'tính độ dài BC'))).toBe('BC = 10a');
    expect(say(geoOrder(sc, 'góc A'))).toBe('∠A = 90°');
    expect(say(geoOrder(sc, 'diện tích tam giác ABC'))).toContain('24 a²');
    expect(say(geoOrder(sc, 'chu vi tam giác ABC'))).toContain('24a');
  });
  it('đường tròn: điểm, đường kính, dây, tiếp tuyến', () => {
    const sc = run(tron(), 'lấy điểm M trên đường tròn', 'đường kính AB', 'dây CD', 'tiếp tuyến tại M', 'nối M với A');
    const r = sc.circles![0].r;
    for (const n of ['M', 'A', 'B', 'C', 'D']) expect(dist(sc, 'O', n)).toBeCloseTo(r, 6);
    const moved = drag(sc, 'A');
    expect(dist(moved, 'A', 'B')).toBeCloseTo(2 * r, 6);
  });
  it('hình phẳng không có thiết diện', () => missed(tg(), 'thiết diện ABC', /không có thiết diện/));
});

describe('lời chung chung', () => {
  const act = (sc: GeoScene, o: string) => {
    const r = geoOrder(sc, o);
    if (!r || !('act' in r)) throw new Error(`${o} → ${say(r)}`);
    return r.act as Record<string, number | string | boolean>;
  };
  const deg = Math.PI / 180;
  it.each([
    ['xoay', 30, 0],
    ['xoay hình', 30, 0],
    ['xoay sang trái', -30, 0],
    ['xoay sang phải một chút', 10, 0],
    ['quay một chút', 10, 0],
    ['xoay mạnh sang trái', -60, 0],
    ['lật lên', 0, -30],
    ['xoay xuống', 0, 30],
    ['xoay 90 độ', 90, 0],
    ['quay hình sang trái 45 độ', -45, 0],
  ])('%s', (o, yaw, pitch) => {
    const a = act(chop(), o as string);
    expect(a.do).toBe('turn');
    expect(a.yaw).toBeCloseTo((yaw as number) * deg, 6);
    expect(a.pitch).toBeCloseTo((pitch as number) * deg, 6);
  });
  it.each(['nhìn từ trên xuống', 'nhìn từ bên trái', 'nhìn từ phía trước', 'nhìn từ phía sau'])('%s', (o) => expect(act(chop(), o)).toMatchObject({do: 'turn', set: true}));
  it.each([
    ['dịch sang trái', -150, 0],
    ['đưa hình lên trên', 0, -150],
    ['kéo hình xuống dưới', 0, 150],
    ['nâng lên trên', 0, -150],
    ['hạ xuống dưới', 0, 150],
    ['đẩy hình sang phải một chút', 50, 0],
    ['chuyển hình sang trái nhiều', -300, 0],
    ['dịch hình sang phải đi', 150, 0],
  ])('%s', (o, dx, dy) => expect(act(chop(), o as string)).toEqual({do: 'move', dx, dy}));
  it.each([
    ['phóng to', 1.25],
    ['to ra', 1.25],
    ['cho hình to lên một chút', 1 + 0.25 / 3],
    ['nhỏ lại', 0.8],
    ['thu nhỏ hình', 0.8],
    ['to gấp đôi', 2],
    ['thu nhỏ một nửa', 0.5],
    ['phóng to 3 lần', 3],
  ])('%s', (o, k) => {
    const a = act(chop(), o as string);
    expect(a.do).toBe('zoom');
    expect(a.k).toBeCloseTo(k as number, 6);
  });
  it.each(['nâng đỉnh S lên', 'cho chóp cao hơn', 'kéo đỉnh S lên cao'])('%s', (o) => {
    const sc = run(chop(), 'M là trung điểm SC');
    const out = run(sc, o);
    expect(P(out, 'S')[1]).toBeGreaterThan(P(sc, 'S')[1] + 0.05);
    expect(dist(out, 'S', 'M')).toBeCloseTo(dist(out, 'M', 'C'), 6);
  });
  it.each(['hạ thấp S xuống', 'hạ đỉnh S xuống', 'cho chóp thấp xuống'])('%s', (o) => expect(P(run(chop(), o), 'S')[1]).toBeLessThan(P(chop(), 'S')[1] - 0.05));
  it('lăng trụ: nâng đỉnh trên', () => expect(P(run(lt(), "nâng đỉnh B' lên"), "B'")[1]).toBeGreaterThan(P(lt(), "B'")[1]));
  it.each([
    ['kéo M lên gần S', 'S'],
    ['đưa M xuống gần C', 'C'],
    ['dịch M về phía S', 'S'],
    ['nâng điểm M lên', 'S'],
    ['hạ M xuống', 'C'],
  ])('%s', (o, end) => {
    const sc = run(chop(), 'lấy M trên SC');
    const out = run(sc, o);
    expect(dist(out, 'M', end)).toBeLessThan(dist(sc, 'M', end) - 0.02);
    expect(collinear(out, 'S', 'C', 'M')).toBe(true);
  });
  it('cho M ở giữa', () => {
    const sc = run(chop(), 'lấy M trên SC', 'cho M ở giữa');
    expect(dist(sc, 'S', 'M')).toBeCloseTo(dist(sc, 'M', 'C'), 6);
  });
  it('mặt cắt ngang và mặt phẳng qua điểm trượt', () => {
    const sc = {...chop(), slice: 0.5};
    expect(run(sc, 'nâng mặt phẳng cắt lên').slice).toBeCloseTo(0.65, 6);
    expect(run(sc, 'hạ mặt phẳng xuống').slice).toBeCloseTo(0.35, 6);
    expect(run(sc, 'nâng lên').slice).toBeCloseTo(0.65, 6);
    const m = run(chop(), 'lấy M trên SA', 'mặt phẳng qua M song song với đáy');
    const up = run(m, 'nâng mặt phẳng lên');
    expect(dist(up, 'M', 'S')).toBeLessThan(dist(m, 'M', 'S'));
    expect(parallel(normal(up, lastPlane(up)), normal(up, ['A', 'B', 'C']))).toBe(true);
  });
  it('đáy', () => {
    const out = run(chop(), 'mở rộng đáy');
    expect(dist(out, 'A', 'B')).toBeGreaterThan(dist(chop(), 'A', 'B'));
    expect(dist(out, 'S', 'A')).toBeCloseTo(dist(chop(), 'S', 'A'), 6);
    expect(dist(run(chop(), 'cho đáy nhỏ lại'), 'A', 'B')).toBeLessThan(dist(chop(), 'A', 'B'));
  });
  it('hình phẳng: xoay, dời đỉnh', () => {
    const sc = run(tg(), 'đường cao AH');
    for (const o of ['xoay', 'xoay sang trái 90 độ', 'xoay hình một chút']) {
      const out = run(sc, o);
      expect(dist(out, 'A', 'B')).toBeCloseTo(dist(sc, 'A', 'B'), 6);
      expect(P(out, 'B')[1]).not.toBeCloseTo(P(sc, 'B')[1], 3);
      expect(perp(dir(out, 'A', 'H'), dir(out, 'B', 'C'))).toBe(true);
    }
    expect(P(run(sc, 'nâng đỉnh A lên'), 'A')[1]).toBeGreaterThan(P(sc, 'A')[1]);
  });
  it.each([
    [chop, 'nâng đỉnh A lên', /không đổi được độ cao/],
    [lp, "nâng đỉnh A' lên", /đề quy định/],
    [tg, 'nhìn từ trên xuống', /Hình phẳng/],
    [chop, 'hạ mặt phẳng xuống', /chưa có mặt cắt/],
    [chop, 'kéo K lên', /chưa có điểm K/],
  ])('từ chối %#: %s', (f, o, re) => missed((f as () => GeoScene)(), o as string, re as RegExp));
});

describe('câu mẫu của thầy', () => {
  const speak = (base: GeoScene, text: string) => {
    let sc = base;
    const said: string[] = [];
    for (const o of splitOrders(text)) {
      const r = geoOrder(sc, o);
      if (r && 'scene' in r) {
        sc = r.scene;
        said.push(r.say);
      } else if (r) said.push(say(r));
    }
    return {sc, said};
  };
  const teacher = 'ABCD thêm điểm M là trung điểm thêm điểm N là trung điểm cạnh khác nối M với N vẽ thiết diện';
  it.each([
    ['chóp', chop],
    ['tứ diện', tudien],
    ['lập phương', lp],
    ['lăng trụ', lt],
  ])('chạy trọn trên %s', (_n, f) => {
    const {sc, said} = speak(f(), teacher);
    expect(said.join(' | ')).not.toContain('MISS');
    expect(said).toHaveLength(4);
    expect(hasSeg(sc, 'M', 'N')).toBe(true);
    expect(sc.sections).toHaveLength(1);
    expect(sides(sc)).toBeGreaterThanOrEqual(3);
    drawn(f(), sc);
    for (const n of ['M', 'N']) expect(sc.defs![n]).toMatchObject({k: 'seg', t: 0.5});
  });
  it('chóp: SB, SD, mặt (MNA)', () => {
    const {said} = speak(chop(), teacher);
    expect(said[0]).toBe('M là trung điểm SB (cạnh tự chọn)');
    expect(said[1]).toBe('N là trung điểm SD (cạnh tự chọn)');
    expect(said[3]).toContain('Thiết diện qua (MNA)');
  });
  it('tam giác: AB rồi AC; mặt phẳng song song qua điểm vừa thêm', () => {
    expect(speak(tg(), 'thêm trung điểm thêm trung điểm').said).toEqual(['M là trung điểm AB (cạnh tự chọn)', 'N là trung điểm AC (cạnh tự chọn)']);
    const {sc, said} = speak(chop(), 'M là trung điểm SA vẽ mặt phẳng song song');
    expect(said[1]).toContain('qua M song song với đáy');
    expect(parallel(normal(sc, lastPlane(sc)), normal(sc, ['A', 'B', 'C']))).toBe(true);
  });
  it('vẽ tam giác, tứ giác', () => {
    const sc = run(chop(), 'vẽ tam giác SBD');
    expect(hasSeg(sc, 'B', 'D')).toBe(true);
    expect(sc.polys.map((p) => p.names.join(''))).toContain('SBD');
    missed(sc, 'vẽ tam giác SBD', /Đã có tam giác/);
    expect(run(sc, 'xóa tam giác SBD').polys).toHaveLength(sc.polys.length - 1);
    expect(say(geoOrder(run(chop(), 'M là trung điểm SA', 'N là trung điểm SB', 'P là trung điểm SC', 'Q là trung điểm SD'), 'vẽ tứ giác MNPQ'))).toBe('Đã vẽ tứ giác MNPQ');
  });
  it.each([
    ['cho hình chóp S.ABCD đáy là hình vuông thêm điểm M là trung điểm SB thêm điểm N là trung điểm SD', 3],
    ['cho hình lập phương xoay sang trái', 2],
    ['cho tam giác ABC gọi M là trung điểm BC', 2],
    ['hình chóp S.ABCD M là trung điểm SB', 2],
    ['vẽ thiết diện vẽ mặt phẳng song song xoay sang trái', 3],
    ['xoay hình thêm trung điểm AB', 2],
    ['cho tứ diện ABCD thêm trung điểm AB', 2],
    ['xoay sang trái, nữa', 2],
    ['xoay thêm nữa', 1],
    ['xoay sang trái một chút nữa', 1],
    ['vẽ thiết diện mặt phẳng MNP', 1],
    ['cho tam giác ABC có M là trung điểm BC', 1],
  ])('tách: %s', (t, n) => expect(splitOrders(t as string)).toHaveLength(n as number));
});

describe('lời không phải lệnh hình', () => {
  const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : []);
  const fromCases = (mod: object) => Object.values(mod).flatMap((list) => (Array.isArray(list) ? list.flatMap((c) => (typeof c === 'string' ? [c] : Array.isArray(c) ? strings(c) : strings((c as {say?: string; heard?: string}).say ?? (c as {heard?: string}).heard))) : []));
  const all = [...new Set([...fromCases(problems), ...fromCases(real), ...fromCases(heard), ...Object.values(PRESETS).flatMap((p) => p.examples ?? [])])];
  it('quét đề và ví dụ mẫu trên sáu hình: null', () => {
    expect(all.length).toBeGreaterThan(100);
    const figs = [chop(), tudien(), lp(), lt(), tg(), tron()];
    const bad = new Set<string>();
    for (const t of all) for (const part of [t, ...splitOrders(t)]) if (figs.some((f) => geoOrder(f, part))) bad.add(part);
    // những câu trong kho đúng là lệnh hình: hỏi số đo trên hình, và "quay"
    const commands = /^(?:tính (?:độ dài|góc giữa|khoảng cách từ)|quay$)/;
    expect([...bad].filter((x) => !commands.test(x))).toEqual([]);
  });
  it('hạ đường vuông góc, đổi điểm', () => {
    const sc = run(chop(), 'hạ AH vuông góc với SB tại H', 'đổi điểm H thành K');
    expect(perp(dir(sc, 'A', 'K'), dir(sc, 'S', 'B'))).toBe(true);
    expect(hasSeg(sc, 'A', 'K')).toBe(true);
  });
  it.each([
    'SA vuông góc với đáy',
    'góc A bằng 60 độ',
    'nối tiếp',
    'xoay chiều',
    'tính diện tích',
    'một vật hình hộp khối lượng 2 kg trượt trên mặt phẳng nghiêng',
    'mặt phẳng nghiêng',
    'các em nhìn đường cao này',
    'nhìn đường cao này',
    'đường cao này',
    'tam giác ABC',
    'cho tam giác ABC',
    'em trả lời to lên',
    'lên bảng làm bài',
    'tính gia tốc của vật',
  ])('%s', (o) => {
    for (const f of [chop(), tg()]) expect(geoOrder(f, o)).toBeNull();
  });
});

describe('cách nói tự nhiên', () => {
  /** như trên bảng: qua bộ đọc tên rồi tách lệnh */
  const speak = (sc: GeoScene, text: string) => {
    for (const o of splitOrders(geoNames(text, sc.order))) sc = run(sc, o);
    return sc;
  };
  const mid = (sc: GeoScene, m: string, a: string, b: string) => expect(len(sub(P(sc, m), mul(add(P(sc, a), P(sc, b)), 0.5))), `${m} giữa ${a}${b}`).toBeLessThan(1e-6);

  it.each(['gọi O là tâm hình lập phương', 'O là tâm của hình hộp'])('%s', (o) => mid(speak(lp(), o), 'O', 'A', "C'"));
  it.each(['cho hình cao lên', 'kéo dài hình hộp ra', 'cho hình hộp cao hơn'])('khối cao lên: %s', (o) => {
    for (const f of [lp, lt]) {
      const sc = speak(f(), o);
      expect(P(sc, "A'")[1]).toBeGreaterThan(P(f(), "A'")[1] + 0.05);
      expect(P(sc, "B'")[1]).toBeCloseTo(P(sc, "A'")[1], 6);
      expect(dist(sc, 'A', 'B')).toBeCloseTo(dist(f(), 'A', 'B'), 6);
    }
  });
  it.each(['S dịch sang phải', 'dịch đỉnh S sang phải'])('%s', (o) => {
    const sc = speak(chop(), o);
    expect(P(sc, 'S')[0]).toBeGreaterThan(P(chop(), 'S')[0] + 0.05);
    expect(P(sc, 'S')[1]).toBeCloseTo(P(chop(), 'S')[1], 6);
    expect(dist(sc, 'A', 'C')).toBeCloseTo(dist(chop(), 'A', 'C'), 6);
  });
  it('S thẳng đứng trên tâm đáy', () => {
    const sc = speak(chop(), 'cho S thẳng đứng trên tâm đáy');
    expect(dist(sc, 'S', 'A')).toBeCloseTo(dist(sc, 'S', 'C'), 6);
    expect(dist(sc, 'S', 'B')).toBeCloseTo(dist(sc, 'S', 'D'), 6);
  });
  it.each(['hạ đường vuông góc từ A xuống mặt phẳng SBC', 'kẻ AH vuông góc với (SBC)', 'H là hình chiếu của A trên mặt phẳng SBC', 'từ A kẻ đường thẳng vuông góc với mặt phẳng SBC'])('%s', (o) => {
    const sc = speak(chop(), o);
    const h = sc.order.filter((n) => !chop().order.includes(n))[0];
    for (const x of [sc, drag(sc, 'S'), drag(sc, 'B')]) {
      expect(onPlane(x, ['S', 'B', 'C'], h)).toBe(true);
      expect(parallel(dir(x, 'A', h), normal(x, ['S', 'B', 'C']))).toBe(true);
    }
    expect(sc.sections ?? []).toHaveLength(0);
  });
  it('nghiêng ra trước / sau', () => {
    expect(geoOrder(lp(), 'nghiêng hình ra trước')).toMatchObject({act: {do: 'turn', yaw: 0, pitch: Math.PI / 6}});
    expect(geoOrder(lp(), 'nghiêng hình ra sau')).toMatchObject({act: {do: 'turn', yaw: 0, pitch: -Math.PI / 6}});
  });
  it('lật tam giác', () => {
    const base = run(tg(), 'đường cao AH');
    const sc = speak(base, 'lật tam giác');
    expect(P(sc, 'B')[0] - P(sc, 'A')[0]).toBeCloseTo(-(P(base, 'B')[0] - P(base, 'A')[0]), 6);
    expect(P(sc, 'C')[1]).toBeCloseTo(P(base, 'C')[1], 6);
    expect(perp(dir(sc, 'A', 'H'), dir(sc, 'B', 'C'))).toBe(true);
  });
  const angleA = (sc: GeoScene) => (Math.acos(dot(dir(sc, 'A', 'B'), dir(sc, 'A', 'C'))) * 180) / Math.PI;
  it('cho điều kiện', () => {
    expect(angleA(speak(tg(), 'cho góc A vuông'))).toBeCloseTo(90, 6);
    expect(angleA(speak(tg(), 'cho góc A bằng 60 độ'))).toBeCloseTo(60, 6);
    let sc = speak(tg(), 'cho AB bằng 3');
    expect(dist(sc, 'A', 'B')).toBeCloseTo(3, 6);
    expect(angleA(sc)).toBeCloseTo(angleA(tg()), 6);
    sc = speak(sc, 'cho AC bằng 4');
    expect(dist(sc, 'A', 'C')).toBeCloseTo(4, 6);
    expect(dist(sc, 'A', 'B')).toBeCloseTo(3, 6);
    expect(say(geoOrder(sc, 'tính AB'))).toBe('AB = 3');
    missed(chop(), 'cho góc A vuông', /tam giác/);
  });
  it.each(['lấy trung điểm của SB đặt tên là M', 'lấy trung điểm SB gọi là M'])('%s', (o) => mid(speak(chop(), o), 'M', 'S', 'B'));
  it.each(['gọi m n lần lượt là trung điểm của sb và sd', 'MN lần lượt là trung điểm SB SD', 'M và N lần lượt là trung điểm của SB và SD'])('%s', (o) => {
    const sc = speak(chop(), o);
    mid(sc, 'M', 'S', 'B');
    mid(sc, 'N', 'S', 'D');
  });
  it.each(["M N P lần lượt là trung điểm AB BC và CC phẩy", "MNP lần lượt là trung điểm của AB, BC, CC'"])('%s', (o) => {
    const sc = speak(lp(), o.replace(/,/g, ''));
    mid(sc, 'M', 'A', 'B');
    mid(sc, 'N', 'B', 'C');
    mid(sc, 'P', 'C', "C'");
  });
  it('lần lượt là hình chiếu', () => {
    const sc = speak(chop(), 'H K lần lượt là hình chiếu của A lên SB và SD');
    expect(perp(dir(sc, 'A', 'H'), dir(sc, 'S', 'B')) && perp(dir(sc, 'A', 'K'), dir(sc, 'S', 'D'))).toBe(true);
  });
  it('giao hai đường chéo', () => mid(speak(chop(), 'O là giao điểm hai đường chéo'), 'O', 'A', 'C'));
  it('cắt ngang', () => {
    for (const o of ['cắt hình chóp bằng một mặt phẳng song song với đáy', 'cắt ngang hình chóp', 'nâng mặt phẳng cắt lên']) expect(speak(chop(), o).slice, o).toBe(0.5);
    expect(speak(speak(chop(), 'cắt ngang hình chóp'), 'nâng mặt phẳng cắt lên').slice).toBeCloseTo(0.65, 6);
  });
  it.each([
    ['SK bằng một phần ba SC', 1 / 3],
    ['lấy K trên SC sao cho SK bằng một phần ba SC', 1 / 3],
    ['lấy K trên SC sao cho SK bằng nửa SC', 1 / 2],
    ['lấy K trên SC sao cho SK bằng hai phần ba SC', 2 / 3],
    ['K chia SC theo tỉ số một hai', 1 / 3],
    ['K chia đoạn SC theo tỉ số 1:2', 1 / 3],
  ])('%s', (o, t) => {
    const base = chop();
    const sc = speak(base, o);
    expect(dist(sc, 'S', 'K') / dist(sc, 'S', 'C')).toBeCloseTo(t, 6);
  });
  it('qua A song song BD, chứa thêm điểm vừa dựng', () => {
    const sc = speak(chop(), 'M là trung điểm SC vẽ mặt phẳng qua A và song song với BD');
    expect(perp(normal(sc, lastPlane(sc)), dir(sc, 'B', 'D'))).toBe(true);
    expect(onPlane(sc, lastPlane(sc), 'M') && onPlane(sc, lastPlane(sc), 'A')).toBe(true);
    missed(chop(), 'mặt phẳng qua A song song với BD', /đường thứ hai/);
  });
  it('tô đậm mặt, mặt chéo', () => {
    expect(speak(chop(), 'tô đậm mặt SBC').sections).toHaveLength(1);
    expect(sides(speak(lp(), "vẽ mặt chéo ACC'A'"))).toBe(4);
    expect(sides(speak(chop(), 'vẽ mặt chéo SAC'))).toBe(3);
  });
  it('kéo dài AB, mở rộng cạnh, to ra', () => {
    for (const o of ['kéo dài AB', 'kéo dài BC ra']) {
      const sc = speak(tg(), o);
      const [x, y] = sc.aux[0];
      const [a, b] = o.includes('AB') ? ['A', 'B'] : ['B', 'C'];
      expect(dist(sc, x, y)).toBeCloseTo(2 * dist(sc, a, b), 6);
      expect(collinear(drag(sc, 'A'), a, x, y)).toBe(true);
    }
    expect(dist(speak(tg(), 'mở rộng cạnh BC'), 'B', 'C')).toBeGreaterThan(dist(tg(), 'B', 'C') * 1.2);
    const box = speak(lp(), 'mở rộng cạnh BC');
    expect(dist(box, 'B', 'C')).toBeCloseTo(1.25 * dist(lp(), 'B', 'C'), 6);
    expect(dist(box, 'A', 'B')).toBeCloseTo(dist(lp(), 'A', 'B'), 6);
    expect(dist(box, 'A', "A'")).toBeCloseTo(dist(lp(), 'A', "A'"), 6);
    expect(geoOrder(tg(), 'tam giác to ra')).toMatchObject({act: {do: 'zoom'}});
  });
  it('đường trung bình', () => {
    const sc = speak(chop(), 'đường trung bình của tam giác SAB');
    const [x, y] = sc.aux[0];
    expect(parallel(dir(sc, x, y), dir(sc, 'A', 'B'))).toBe(true);
    expect(dist(sc, x, y)).toBeCloseTo(dist(sc, 'A', 'B') / 2, 6);
  });
  it.each(['xóa hết các điểm vừa thêm', 'xóa hết phần vẽ thêm'])('%s', (o) => {
    const sc = speak(chop(), 'M là trung điểm SB nối A với M mặt phẳng SAC');
    const out = speak(sc, o);
    expect(out.order).toEqual(chop().order);
    expect([out.aux.length, out.sections!.length, Object.keys(out.pts).length]).toEqual([0, 0, 5]);
  });
  it('điểm M nằm giữa B và C', () => {
    const sc = speak(tg(), 'điểm M nằm giữa B và C');
    expect(collinear(sc, 'B', 'C', 'M')).toBe(true);
    expect(dist(sc, 'B', 'M') + dist(sc, 'M', 'C')).toBeCloseTo(dist(sc, 'B', 'C'), 6);
    expect(sc.defs!.M).not.toHaveProperty('fix');
  });
  it('song song mặt bên, không nêu điểm', () => {
    const sc = speak(chop(), 'vẽ mặt phẳng song song với mặt SBC');
    mid(sc, 'M', 'A', 'B');
    expect(parallel(normal(sc, lastPlane(sc)), normal(sc, ['S', 'B', 'C']))).toBe(true);
  });
  it('tiếp tuyến khi chưa có đường tròn', () => {
    const sc = speak(tg(), 'vẽ tiếp tuyến tại A của đường tròn ngoại tiếp');
    const [x, y] = sc.aux[0];
    expect(perp(norm(sub(P(sc, y), P(sc, x))), norm(sub(P(sc, 'A'), sc.circles![0].center)))).toBe(true);
  });
  it.each([
    ['đường tròn đường kính BC', 'B', (sc: GeoScene) => dist(sc, 'B', 'C') / 2],
    ['đường tròn tâm A bán kính AB', 'A', (sc: GeoScene) => dist(sc, 'A', 'B')],
    ['đường tròn tâm A đi qua B', 'A', (sc: GeoScene) => dist(sc, 'A', 'B')],
    ['đường tròn tâm A bán kính BC', 'A', (sc: GeoScene) => dist(sc, 'B', 'C')],
  ] as const)('%s', (o, _c, r) => {
    const sc = run(tg(), o);
    expect(sc.circles![0].r).toBeCloseTo(r(sc), 6);
  });
  it.each([
    ['dựng hình vuông trên cạnh AB', 'C', 4],
    ['dựng tam giác đều trên cạnh BC', 'A', 3],
  ] as const)('%s', (o, other, n) => {
    const sc = run(tg(), o);
    const made = sc.order.filter((x) => !tg().order.includes(x));
    expect(made).toHaveLength(n - 2);
    const [a, b] = n === 4 ? ['A', 'B'] : ['B', 'C'];
    const side = (p: string) => Math.sign(cross(sub(P(sc, b), P(sc, a)), sub(P(sc, p), P(sc, a)))[2]);
    for (const m of made) expect(side(m)).toBe(-side(other));
    expect(Math.min(dist(sc, made[0], a), dist(sc, made[0], b))).toBeCloseTo(dist(sc, a, b), 6);
  });
  it('gợi ý khi chưa hiểu', () => expect(say(geoOrder(chop(), 'vẽ đường song song với M'))).toMatch(/Chưa hiểu.*Thử nói/));
});

describe('điểm được tả chưa có tên', () => {
  const speak = (sc: GeoScene, text: string) => {
    for (const o of splitOrders(geoNames(text, sc.order))) sc = run(sc, o);
    return sc;
  };
  const mid = (sc: GeoScene, m: string, a: string, b: string) => expect(len(sub(P(sc, m), mul(add(P(sc, a), P(sc, b)), 0.5))), `${m} giữa ${a}${b}`).toBeLessThan(1e-6);
  it('nối A với trung điểm của SB', () => {
    const base = chop();
    expect(say(geoOrder(base, 'nối A với trung điểm của SB'))).toBe('M là trung điểm SB; Đã nối AM');
    const sc = speak(base, 'nối A với trung điểm của sb');
    mid(drag(sc, 'S'), 'M', 'S', 'B');
    expect(hasSeg(sc, 'A', 'M')).toBe(true);
    // điểm đã có thì dùng lại, không đặt tên mới
    expect(speak(run(base, 'K là trung điểm SB'), 'nối A với trung điểm SB').order).not.toContain('M');
  });
  it('trọng tâm, tâm đáy, giao hai đường chéo', () => {
    const g = speak(chop(), 'nối C với trọng tâm tam giác SAB');
    expect(len(sub(P(g, 'M'), mul(add(add(P(g, 'S'), P(g, 'A')), P(g, 'B')), 1 / 3)))).toBeLessThan(1e-6);
    expect(hasSeg(g, 'C', 'M')).toBe(true);
    for (const o of ['nối S với tâm của đáy', 'nối S với giao điểm hai đường chéo']) {
      const sc = speak(chop(), o);
      mid(sc, 'M', 'A', 'C');
      expect(hasSeg(sc, 'S', 'M'), o).toBe(true);
    }
  });
  it.each(['vẽ mặt phẳng qua A và trung điểm của SB, SD', 'mặt phẳng qua A và trung điểm của SB và SD'])('%s', (o) => {
    const sc = speak(chop(), o);
    mid(sc, 'M', 'S', 'B');
    mid(sc, 'N', 'S', 'D');
    expect(onPlane(sc, lastPlane(sc), 'A') && onPlane(sc, lastPlane(sc), 'M') && onPlane(sc, lastPlane(sc), 'N')).toBe(true);
    expect(sides(sc)).toBe(4);
  });
  it("mặt phẳng qua trung điểm AA' song song đáy", () => {
    const sc = speak(lp(), "mặt phẳng qua trung điểm AA' song song với đáy");
    mid(sc, 'M', 'A', "A'");
    expect(parallel(normal(sc, lastPlane(sc)), normal(sc, ['A', 'B', 'C']))).toBe(true);
    expect(onPlane(sc, lastPlane(sc), 'M')).toBe(true);
  });
  it('từ trung điểm AB kẻ đường vuông góc xuống CD', () => {
    const sc = speak(tg(), 'từ trung điểm của AB kẻ đường vuông góc xuống BC');
    mid(sc, 'M', 'A', 'B');
    const [x, y] = sc.aux[0];
    expect(x).toBe('M');
    expect(perp(dir(sc, x, y), dir(sc, 'B', 'C')) && collinear(sc, 'B', 'C', y)).toBe(true);
  });
  it('lời liền sau đề hình mới không bị mất', () => {
    const text = 'vẽ hình chóp SABC nâng đỉnh S lên cao xoay hình sang trái một chút Nối A với trung điểm của sb';
    expect(splitOrders(geoNames(text))).toHaveLength(4);
    const h = geoSpeech(text, null)!;
    expect(h.done[0]).toContain('nâng đỉnh S');
    expect(h.act).toMatchObject({do: 'turn'});
    expect(h.missed).toEqual([]);
    // phần sau việc xoay được đọc tiếp trên hình đã xoay
    const rest = geoSpeech(text.split(/\s+/).slice(h.words).join(' '), h.scene)!;
    expect(rest.done.join()).toContain('trung điểm SB; Đã nối AM');
  });
});

describe('qua geoSpeech', () => {
  const base = () => geoSpeech('vẽ tam giác ABC', null)!.scene;
  it('tam giác to ra là chỉnh hình đang có', () => expect(geoSpeech('tam giác to ra', base())!.act).toMatchObject({do: 'zoom'}));
});
it('cho hình chóp cao lên không vẽ hình mới', () => {
  const b = geoSpeech('vẽ hình chóp S.ABCD đáy là hình vuông', null)!.scene;
  const h = geoSpeech('cho hình chóp cao lên', b)!;
  expect([h.fresh, h.done.length]).toEqual([false, 1]);
});

describe('bước dựng của đề (nhiều việc một câu)', () => {
  const cases: [string, string, string[], string[]][] = [
    ['q18: tiếp tuyến Ax By', 'nửa đường tròn tâm O đường kính AB', ['kẻ hai tiếp tuyến AX BY cùng phía với nửa đường tròn', 'lấy điểm M thuộc nửa đường tròn', 'tiếp tuyến tại M cắt AX tại C và cắt BY tại D'], ['perp CA AB', 'perp DB AB', 'on M C D', 'perp CD OM']],
    ['cát tuyến cắt đường tròn tại M và N', 'tam giác ABC nội tiếp đường tròn tâm O', ['E là trung điểm AB và F là trung điểm AC', 'đường thẳng EF cắt đường tròn tại M và N'], ['eq OM OA', 'eq ON OA', 'line N E F', 'line M E F']],
    ['đường cao cắt nhau', 'tam giác ABC', ['các đường cao AD BE CF cắt nhau tại H'], ['foot D A BC', 'foot E B CA', 'foot F C AB', 'on H A D', 'on H B E']],
    ['trọng tâm, tia đối', 'tam giác ABC', ['M là trung điểm BC', 'G là trọng tâm trên tia đối của tia MG lấy điểm D sao cho MD bằng MG'], ['cen G A B C', 'mid M G D']],
    ['hình vuông ra ngoài', 'tam giác ABC', ['dựng ra phía ngoài tam giác các hình vuông ABDE và ACFG'], ['eq AB BD', 'ang ABD 90', 'eq AC CF', 'ang ACF 90', 'conv A B D E']],
    ['đường qua O cắt hai cạnh', 'hình bình hành ABCD', ['O là giao điểm của hai đường chéo', 'qua O kẻ một đường thẳng cắt AB tại M và cắt CD tại N'], ['on M A B', 'on N C D', 'on O M N']],
    ['hạ hai đường vuông góc', 'tam giác ABC', ['lấy điểm M trên cạnh BC', 'kẻ MP vuông góc với AB và MQ vuông góc với AC'], ['on M B C', 'foot P M AB', 'foot Q M AC']],
  ];
  it.each(cases)('%s', (_name, figure, list, facts) => {
    let sc = freshFigure(figure)!;
    for (const step of list.flatMap(splitOrders)) sc = run(sc, geoNames(step, sc.order));
    expect(unmetFacts(sc, facts)).toEqual([]);
  });
});

describe('bước dựng đề lạ: theo quy luật', () => {
  const O = 'đường tròn tâm O đường kính AB';
  const cases: [string, string, string[], string[]][] = [
    ['hai tiếp tuyến cắt nhau', O, ['lấy điểm C thuộc đường tròn', 'tiếp tuyến tại A và tại C cắt nhau tại M'], ['perp MA OA', 'perp MC OC']],
    ['tiếp tuyến của đường tròn ngoại tiếp', 'tam giác ABC nội tiếp đường tròn tâm O', ['hai tiếp tuyến tại B và C của đường tròn cắt nhau tại D'], ['perp DB OB', 'perp DC OC']],
    ['hai điểm khác phía đường kính', O, ['hai điểm C D thuộc đường tròn nằm khác phía đối với AB'], ['eq OC OA', 'eq OD OA', 'conv A C B D']],
    ['ba điểm trên đường tròn', 'đường tròn tâm O', ['ba điểm A B C thuộc đường tròn'], ['eq OA OB', 'eq OB OC']],
    ['hai cát tuyến', 'đường tròn tâm O', ['từ điểm P nằm ngoài đường tròn tâm O kẻ hai cát tuyến PAB và PCD'], ['eq OA OB', 'eq OC OD', 'on A P B', 'on C P D']],
    ['tiếp tuyến và cát tuyến đứng riêng', 'đường tròn tâm O', ['từ A ở ngoài đường tròn kẻ hai tiếp tuyến AB và AC', 'vẽ cát tuyến ADE', 'gọi I là trung điểm của DE', 'BC cắt AE tại K'], ['eq OD OB', 'eq OE OB', 'on D A E', 'on K B C', 'on K A E']],
    ['tiếp xúc ngoài, tiếp tuyến chung', 'đường tròn tâm O', ['đường tròn tâm O và đường tròn tâm I tiếp xúc ngoài tại A', 'kẻ tiếp tuyến chung ngoài BC'], ['on A O I', 'eq OB OA', 'eq IC IA', 'perp OB BC', 'perp IC BC']],
    ['tiếp xúc ngoài, bán kính nói kèm', 'đường tròn tâm O', ['đường tròn tâm O và đường tròn tâm I tiếp xúc ngoài tại A bán kính lần lượt là 9 và 4'], ['on A O I', 'eq OA IA 2.25']],
    ['điểm nằm giữa', 'tam giác ABC', ['điểm M nằm giữa A và B trên cùng một nửa mặt phẳng bờ AB'], ['on M A B']],
    ['hai đường tròn cắt nhau', 'đường tròn tâm O', ['hai đường tròn tâm O và tâm I cắt nhau tại A và B'], ['eq OA OB', 'eq IA IB']],
    ['hai trung tuyến', 'tam giác ABC', ['các đường trung tuyến BM và CN cắt nhau tại G'], ['mid M A C', 'mid N A B', 'on G B M', 'on G C N']],
    ['hai phân giác', 'tam giác ABC', ['hai đường phân giác BD và CE cắt nhau tại I'], ['on D A C', 'on E A B', 'on I B D', 'on I C E']],
    ['vuông góc rồi cắt tiếp tuyến', O, ['lấy điểm C thuộc đường tròn', 'từ O kẻ đường thẳng vuông góc với AC tại K và cắt tiếp tuyến tại A của đường tròn ở điểm D'], ['foot K O AC', 'perp DA AB', 'line D O K']],
    ['chân đường cao không nêu tam giác', 'tam giác ABC', ['H là chân đường cao kẻ từ A'], ['foot H A BC']],
    ['phân giác trong', 'tam giác ABC', ['D là chân đường phân giác trong kẻ từ A', 'phân giác ngoài góc A cắt BC tại E'], ['on D B C', 'line E B C', 'perp AE AD']],
    ['hai tam giác đều cùng phía', 'tam giác ABC', ['vẽ hai tam giác đều ABD và ACE'], ['eq AB BD', 'eq BD DA', 'eq AC CE']],
    ['đỉnh trên cung lớn, đường cao', 'đường tròn tâm O', ['dây BC', 'ba đường cao AD BE CF cắt nhau tại H'], ['eq OA OB', 'foot D A BC', 'foot E B AC', 'foot F C AB', 'on H A D', 'on H B E']],
    ['điều kiện so sánh đi kèm', O, ['điểm M thuộc đường tròn sao cho MA nhỏ hơn MB'], ['eq OM OA']],
    ['qua H song song cắt hai cạnh', 'tam giác ABC', ['H là chân đường cao kẻ từ A', 'M là trung điểm AH', 'qua M kẻ đường thẳng song song với BC cắt AB AC lần lượt tại E và F'], ['on E A B', 'on F A C', 'par EF BC']],
    ['mặt phẳng song song cắt cạnh', 'hình chóp S.ABCD đáy là hình bình hành', ['M là trung điểm SA', 'mặt phẳng qua M song song với ABCD cắt SB SC SD lần lượt tại N P Q'], ['mid N S B', 'mid P S C', 'mid Q S D']],
  ];
  it.each(cases)('%s', (_name, figure, list, facts) => {
    let sc = freshFigure(figure)!;
    for (const step of list.flatMap(splitOrders)) sc = run(sc, geoNames(step, sc.order));
    expect(unmetFacts(sc, facts)).toEqual([]);
  });
});

describe('bước dựng đề lạ: mặt phẳng cắt, dây cung, nhiều đường tròn', () => {
  const O = 'đường tròn tâm O đường kính AB';
  const cases: [string, string, string[], string[]][] = [
    ['mặt phẳng chứa đoạn, song song cạnh', 'hình chóp S.ABCD đáy là hình bình hành', ['M là trung điểm AB', 'N là trung điểm CD', 'mặt phẳng alpha chứa MN và song song với SA cắt SB tại P và cắt SC tại Q'], ['on P S B', 'on Q S C', 'par MP SA', 'cop M N P Q']],
    ['một đường cắt hai cạnh', 'tam giác ABC', ['M là trung điểm AB', 'N là điểm trên cạnh BC sao cho BN = 3 NC', 'MN cắt AB AC lần lượt tại M E'], ['line M N E', 'line E A C']],
    ['tiếp tuyến cắt hai tiếp tuyến, liệt kê gộp', 'đường tròn tâm O', ['từ A ở ngoài đường tròn kẻ hai tiếp tuyến AB và AC', 'lấy điểm M trên cung nhỏ BC', 'tiếp tuyến tại M cắt AB AC lần lượt tại D và E'], ['on D A B', 'on E A C', 'on M D E', 'perp DE OM']],
    ['đường cao kéo dài cắt đường tròn', 'tam giác ABC nội tiếp đường tròn tâm O', ['hai đường cao BD và CE cắt đường tròn tại điểm thứ hai lần lượt là P và Q'], ['foot D B AC', 'foot E C AB', 'line P B D', 'line Q C E', 'eq OP OA', 'eq OQ OA']],
    ['đường tròn đường kính có tên tâm cắt hai cạnh', 'tam giác ABC', ['đường tròn tâm O đường kính BC cắt AB AC lần lượt tại F và E'], ['mid O B C', 'on F A B', 'on E A C', 'eq OE OB', 'eq OF OB']],
    ['một tia tiếp tuyến, tiếp tuyến thứ hai', 'nửa đường tròn tâm O đường kính AB', ['vẽ tiếp tuyến Ax', 'lấy điểm M trên Ax sao cho AM lớn hơn R', 'từ M kẻ tiếp tuyến MC với nửa đường tròn'], ['perp MA AB', 'eq OC OA', 'perp MC OC']],
    ['tiếp tuyến cắt hai tiếp tuyến', O, ['lấy điểm C trên đường tròn khác A và B', 'tiếp tuyến tại C cắt hai tiếp tuyến tại A và B lần lượt ở D và E'], ['perp DA AB', 'perp EB AB', 'on C D E', 'perp DE OC']],
    ['đường tròn bán kính HA cắt hai cạnh', 'tam giác ABC vuông tại A', ['đường cao AH', 'vẽ đường tròn tâm H bán kính HA cắt AB tại D và cắt AC tại E khác A'], ['line D A B', 'line E A C', 'eq HD HA', 'eq HE HA']],
    ['đường tròn đường kính cắt tại điểm thứ hai', 'hình vuông ABCD', ['điểm M thuộc cạnh BC', 'đường thẳng AM cắt đường thẳng CD tại N', 'đường tròn đường kính AN cắt đường thẳng BD tại điểm thứ hai là E'], ['line E B D', 'perp EA EN']],
    ['hai đường cùng vuông góc', 'hình bình hành ABCD', ['kẻ AE và CF vuông góc với BD lần lượt tại E và F'], ['foot E A BD', 'foot F C BD']],
    ['hai dây cắt nhau', 'đường tròn tâm O', ['hai dây AB và CD cắt nhau tại điểm I nằm trong đường tròn'], ['eq OA OB', 'eq OC OD', 'on I A B', 'on I C D']],
    ['hai dây song song', 'đường tròn tâm O', ['hai dây AB và CD song song với nhau'], ['eq OA OC', 'eq OB OD', 'par AB CD']],
    ['dây vuông góc dây', 'đường tròn tâm O', ['dây AB vuông góc với dây CD tại I'], ['eq OA OC', 'on I A B', 'perp AB CD']],
    ['đường kính hai đường tròn', 'đường tròn tâm O', ["đường tròn tâm O và đường tròn tâm O' cắt nhau tại A và B", "đường kính AC của đường tròn tâm O và đường kính AD của đường tròn tâm O'"], ['mid O A C', "mid O' A D"]],
    ['vuông góc cắt nửa đường tròn', O, ['lấy điểm C nằm giữa O và A', 'qua C kẻ đường thẳng vuông góc với AB cắt nửa đường tròn tại D', 'lấy điểm M bất kì trên cung BD', 'đoạn AM cắt CD tại E'], ['perp CD AB', 'eq OD OA', 'on E A M', 'on E C D']],
    ['đường cao cắt phân giác', 'tam giác ABC', ['đường cao AH và đường phân giác BD cắt nhau tại I'], ['on I A H', 'on I B D']],
    ['trung tuyến cắt đường cao', 'tam giác ABC', ['trung tuyến AM và đường cao BE cắt nhau tại K'], ['mid M B C', 'foot E B AC', 'on K A M', 'on K B E']],
    ['giao với đường tròn đường kính', O, ['lấy điểm M thuộc đường tròn', 'kẻ MH vuông góc với AB tại H', 'đường tròn đường kính MH cắt MA tại E và cắt MB tại F'], ['foot E H MA', 'foot F H MB']],
  ];
  it.each(cases)('%s', (_name, figure, list, facts) => {
    let sc = freshFigure(figure)!;
    for (const step of list.flatMap(splitOrders)) sc = run(sc, geoNames(step, sc.order));
    expect(unmetFacts(sc, facts)).toEqual([]);
  });
  it('tâm hai đáy', () => {
    const sc = run(freshFigure('hình lăng trụ tam giác ABC.A\'B\'C\'')!, "gọi O và O' lần lượt là tâm của hai đáy");
    expect(unmetFacts(sc, ['cen O A B C', "cen O' A' B' C'"])).toEqual([]);
  });
});

it('hai hình bình hành khác mặt phẳng', () => {
  let sc = twoParallelograms('ABCD', 'ABEF');
  sc = run(sc, "gọi O và O' lần lượt là tâm của ABCD và ABEF");
  expect(unmetFacts(sc, ['par AB CD', 'par AF BE', 'mid O A C', "mid O' A E"])).toEqual([]);
});
