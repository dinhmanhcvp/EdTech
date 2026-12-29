/** Độ dài đề cho: hình đúng tỉ lệ, nhãn "3 cm" đúng cạnh; đề không cho thì không có nhãn. */
import {describe, expect, it} from 'vitest';
import {appendPart, buildScene, renderScene, type GeoScene} from '../utils/geometryProblem';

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
