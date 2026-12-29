/** Độ dài đề cho: hình đúng tỉ lệ, nhãn "3 cm" đúng cạnh; đề không cho thì không có nhãn. */
import {describe, expect, it} from 'vitest';
import {appendPart, buildScene, renderScene, type GeoScene} from '../utils/geometryProblem';
import {toTikz} from '../utils/geoTools';

const PER: Record<string, number> = {mm: 1, cm: 10, dm: 100, m: 1000};
const labels = (sc: GeoScene) => Object.fromEntries((sc.lengths ?? []).map((l) => [[l.a, l.b].join(''), l.label]));
const dist = (sc: GeoScene, a: string, b: string) => Math.hypot(...sc.pts[a].map((v, i) => v - sc.pts[b][i]));
const value = (l: string) => {
  const m = /^(\d+(?:,\d+)?)?(a)?(?:√(\d+))? ?(mm|cm|dm|m)?$/.exec(l)!;
  return parseFloat((m[1] ?? '1').replace(',', '.')) * Math.sqrt(+(m[3] ?? 1)) * (m[4] ? PER[m[4]] : 1);
};

describe('đúng tỉ lệ, nhãn đúng như đề', () => {
  it.each<[string, Record<string, string>]>([
    ['Cho tam giác ABC có AB = 3 cm, AC = 4 cm, BC = 5 cm', {AB: '3 cm', AC: '4 cm', BC: '5 cm'}],
    ['Cho tam giác ABC có AB = 6cm, AC = 8cm, góc A = 60°', {AB: '6 cm', AC: '8 cm'}],
    ['Cho tam giác ABC có AB = 3 dm, AC = 40 cm, BC = 0,5 m', {AB: '3 dm', AC: '40 cm', BC: '0,5 m'}],
    ['Cho tam giác ABC có ba cạnh lần lượt là 5 cm, 6 cm, 7 cm', {AB: '5 cm', BC: '6 cm', CA: '7 cm'}],
    ['Cho tam giác ABC có AB = 5, AC = 7 cm', {AB: '5 cm', AC: '7 cm'}],
    ['Cho tam giác ABC có BC = 7 cm, AC = 6 cm', {BC: '7 cm', AC: '6 cm'}],
    ['Cho tam giác ABC vuông tại A có hai cạnh góc vuông 6 cm và 8 cm', {AB: '6 cm', AC: '8 cm'}],
    ['Cho tam giác ABC vuông tại A có AB = 2√3 cm, AC = 4 cm', {AB: '2√3 cm', AC: '4 cm'}],
    ['Cho tam giác đều ABC cạnh 5 cm', {AB: '5 cm'}],
    ['Cho hình vuông ABCD có cạnh bằng 4cm', {AB: '4 cm'}],
    ['Cho hình chữ nhật ABCD có AB = 8 cm, BC = 6 cm', {AB: '8 cm', BC: '6 cm'}],
    ['Cho hình chữ nhật ABCD có chiều dài 8 m, chiều rộng 5 m', {AB: '8 m', BC: '5 m'}],
    ['Cho hình thoi ABCD có AC = 6 cm, BD = 8 cm', {AC: '6 cm', BD: '8 cm'}],
    ['Cho hình bình hành ABCD có AB = 6 cm, BC = 4 cm', {AB: '6 cm', BC: '4 cm'}],
    ['Cho hình thang ABCD có đáy lớn 9 cm, đáy nhỏ 4 cm, chiều cao 5 cm', {AB: '9 cm', CD: '4 cm'}],
    ['Cho hình thang vuông ABCD vuông tại A và D, AB = 4 cm, AD = 3 cm, CD = 8 cm', {AB: '4 cm', AD: '3 cm', CD: '8 cm'}],
    ['Cho tứ giác ABCD có AB = 3 cm, BC = 4 cm, CD = 6 cm, DA = 5 cm', {AB: '3 cm', BC: '4 cm', CD: '6 cm', DA: '5 cm'}],
    ['Cho đoạn thẳng AB dài 10 cm, C là điểm trên AB sao cho AC = 4 cm', {AB: '10 cm', AC: '4 cm'}],
    ["Cho hình hộp chữ nhật ABCD.A'B'C'D' có AB = 3 cm, AD = 4 cm, AA' = 5 cm", {AB: '3 cm', AD: '4 cm', "AA'": '5 cm'}],
    ['Cho hình chóp S.ABCD có đáy là hình vuông cạnh a, SA vuông góc với đáy, SA = a√2', {SA: 'a√2', AB: 'a'}],
  ])('%s', (text, want) => {
    const sc = buildScene(text).scene!;
    expect(labels(sc)).toEqual(want);
    const ks = sc.lengths!.map((l) => dist(sc, l.a, l.b) / value(l.label));
    for (const k of ks) expect(k / ks[0]).toBeCloseTo(1, 4);
    expect(renderScene(sc).decor!.lens).toHaveLength(Object.keys(want).length); // nhãn nào cũng được vẽ ra
  });
});

it.each([
  'Cho tam giác ABC vuông tại A',
  'Cho hình bình hành ABCD, AC cắt BD tại O',
  'Cho hình chữ nhật ABCD có AB = 2AD',
  'Cho tam giác ABC có góc A = 60°, góc B = 45°',
  'Cho tam giác ABC có diện tích 24 cm². Tính BC',
  'Cho tam giác ABC, đường cao AH. Chứng minh AB.AC = AH.BC',
])('không cho độ dài thì không ghi: %s', (text) => expect(buildScene(text).scene!.lengths).toBeUndefined());

it('không ghi độ dài tính ra; vẽ thêm vẫn giữ nhãn cũ và nhận số mới', () => {
  const sc = buildScene('Cho tam giác ABC vuông tại A, AB = 6 cm, AC = 8 cm. Kẻ đường cao AH. Tính BC, AH').scene!;
  expect(labels(sc)).toEqual({AB: '6 cm', AC: '8 cm'});
  expect(labels(appendPart(sc, 'Gọi M là trung điểm BC'))).toEqual({AB: '6 cm', AC: '8 cm'});
});

it('đoạn có điểm chia ở giữa thì có đường gióng cho cả đoạn', () => {
  const lens = renderScene(buildScene('Cho tam giác ABC cân tại A có AB = 5 cm, BC = 6 cm. Kẻ đường cao AH').scene!).decor!.lens!;
  expect(lens.find((l) => l.text === '6 cm')!.span).toBeTruthy();
  expect(lens.find((l) => l.text === '5 cm')!.span).toBeUndefined();
});

it('góc đã cho vẫn đúng sau khi nắn theo độ dài', () => {
  const sc = buildScene('Cho hình bình hành ABCD có AB = 6 cm, BC = 4 cm, góc A = 120°').scene!;
  const [A, B, D] = ['A', 'B', 'D'].map((n) => sc.pts[n]);
  const cos = ((B[0] - A[0]) * (D[0] - A[0]) + (B[1] - A[1]) * (D[1] - A[1])) / dist(sc, 'A', 'B') / dist(sc, 'A', 'D');
  expect(cos).toBeCloseTo(-0.5, 4);
});

const drawn = (sc: GeoScene) => (renderScene(sc).decor!.lens ?? []).map((l) => l.text).sort();
const ratio = (sc: GeoScene, x: [string, string], y: [string, string]) => dist(sc, ...x) / dist(sc, ...y);

describe('độ dài bằng chữ', () => {
  it('cùng một chữ thì đúng tỉ lệ, nhãn và lời đề giữ chữ của đề', () => {
    const sc = buildScene('Cho hình chóp S.ABCD có đáy là hình vuông cạnh x, SA vuông góc với đáy, SA = 2x').scene!;
    expect(labels(sc)).toEqual({SA: '2x', AB: 'x'});
    expect(ratio(sc, ['S', 'A'], ['A', 'B'])).toBeCloseTo(2, 5);
    expect(sc.parts[0].text).toContain('cạnh x');
  });
  it('tổng, nhiều chữ: chỉ ghi nhãn; tên đường thẳng, vectơ không phải độ dài', () => {
    expect(labels(buildScene('Cho tam giác ABC có AB = x + 3, AC = 2x - 1, BC = 5 cm').scene!)).toEqual({AB: 'x + 3', AC: '2x - 1', BC: '5 cm'});
    expect(labels(buildScene('Cho tam giác ABC có AB = c, AC = b, BC = a').scene!)).toEqual({AB: 'c', AC: 'b', BC: 'a'});
    expect(buildScene('Cho hình chóp S.ABCD có đáy là hình bình hành, (SAB) ∩ (SCD) = d').scene!.lengths).toBeUndefined();
    expect(buildScene('Cho tam giác ABC có AB = k.AC').scene!.lengths).toBeUndefined();
  });
  it('"Tính BC biết AB = 3 cm": phần sau "biết" vẫn là số liệu', () => {
    expect(labels(buildScene('Cho tam giác ABC vuông tại A. Tính BC biết AB = 3 cm, AC = 4 cm').scene!)).toEqual({AB: '3 cm', AC: '4 cm'});
  });
});

describe('bán kính, đường kính', () => {
  it.each<[string, string[], number]>([
    ['Cho đường tròn (O; 5 cm)', ['5 cm'], 5],
    ['Cho đường tròn tâm O bán kính 2,5 cm', ['2,5 cm'], 2.5],
    ['Cho đường tròn tâm O đường kính 10 cm', ['10 cm'], 5],
    ['Cho đường tròn (O; 5 cm), dây AB = 8 cm', ['5 cm', '8 cm'], 5],
    ['Cho tam giác ABC cân tại A nội tiếp đường tròn (O; 5 cm), BC = 6 cm', ['5 cm', '6 cm'], 5],
    ['Cho đường tròn (O; R)', [], 1],
  ])('%s', (text, want, r) => {
    const sc = buildScene(text).scene!;
    expect(drawn(sc)).toEqual(want);
    expect(sc.circles).toHaveLength(1);
    expect(sc.circles![0].r).toBeCloseTo(r, 5);
  });
  it('khoảng cách tới tâm đúng theo bán kính', () => {
    const sc = buildScene('Cho đường tròn (O; 3 cm) và điểm M sao cho OM = 5 cm. Kẻ tiếp tuyến MA, MB').scene!;
    expect(dist(sc, 'O', 'M')).toBeCloseTo(5, 5);
    expect(dist(sc, 'M', 'A')).toBeCloseTo(4, 5);
    const two = buildScene("Cho đường tròn (O; 5 cm) và (O'; 3 cm) cắt nhau tại A và B, OO' = 6 cm").scene!;
    expect(dist(two, 'O', "O'")).toBeCloseTo(6, 5);
    expect(dist(two, "O'", 'A')).toBeCloseTo(3, 5);
  });
  it.each<[string, [string, string], [string, string], number, string[]]>([
    ['Cho hình nón có bán kính đáy 3 cm, chiều cao 4 cm', ['S', 'O'], ['O', 'B'], 4 / 3, ['3 cm', '4 cm']],
    ['Cho hình nón có bán kính đáy 3 cm, đường sinh 5 cm', ['S', 'O'], ['O', 'B'], 4 / 3, ['3 cm', '5 cm']],
    ['Cho hình trụ có đường kính đáy 6 cm, chiều cao 10 cm', ['O', "O'"], ['O', 'B'], 10 / 3, ['10 cm', '6 cm']],
    ['Cho hình nón cụt có bán kính đáy lớn 6 cm, bán kính đáy nhỏ 3 cm, đường sinh 5 cm', ['O', "O'"], ['O', 'B'], 4 / 6, ['3 cm', '5 cm', '6 cm']],
  ])('%s', (text, x, y, k, want) => {
    const sc = buildScene(text).scene!;
    expect(ratio(sc, x, y)).toBeCloseTo(k, 5);
    expect(drawn(sc)).toEqual(want);
  });
});

it('đường cao cho bằng số: đúng tỉ lệ với đáy và hai hình chiếu', () => {
  const a = buildScene('Cho tam giác ABC có đường cao AH = 4 cm, BC = 6 cm').scene!;
  expect(ratio(a, ['A', 'H'], ['B', 'C'])).toBeCloseTo(4 / 6, 5);
  const b = buildScene('Cho tam giác ABC vuông tại A, đường cao AH, HB = 9 cm, HC = 16 cm').scene!;
  expect(ratio(b, ['A', 'H'], ['B', 'C'])).toBeCloseTo(12 / 25, 5);
});

it('mã TikZ có đường tròn, bán kính và số đo', () => {
  const code = toTikz(buildScene('Cho đường tròn (O; 2,5 cm), dây AB = 4 cm').scene!, 9);
  expect(code).toMatch(/\\draw \([^)]*\) circle \(/);
  expect(code).toContain('{$2{,}5$\\,cm}');
  expect(code).toContain('{$4$\\,cm}');
});

describe('tỉ số nói bằng lời', () => {
  it.each([
    ['hình chóp S.ABCD đáy là hình vuông, cạnh bên SA bằng hai lần cạnh AB', 'SA', 'AB', 2],
    ['hình chóp S.ABCD đáy là hình vuông cạnh bên SA = 2 lần cạnh AB', 'SA', 'AB', 2],
    ['tam giác ABC có AB gấp 3 lần AC', 'AB', 'AC', 3],
    ['hình chữ nhật ABCD có AB gấp đôi BC', 'AB', 'BC', 2],
  ])('%s', (t, p, q, k) => {
    const s = buildScene(t).scene!;
    const d = (x: string) => Math.hypot(...s.pts[x[0]].map((v, i) => v - s.pts[x[1]][i]));
    expect(d(p) / d(q)).toBeCloseTo(k, 3);
    expect(s.lengths ?? []).toEqual([]); // không cho số đo thì không ghi
    expect(s.parts[0].text).not.toContain('2AB'); // lời đề giữ nguyên chữ thầy cô viết
  });
});
