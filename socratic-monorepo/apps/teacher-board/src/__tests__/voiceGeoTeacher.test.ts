/** Lời giáo viên vẽ hình: lời sửa, tên chân đường cao, số đo mâu thuẫn, nội tiếp, tô, đường trung bình. */
import {describe, expect, it} from 'vitest';
import {geoSpeech, geoSummary, type GeoHeard} from '../utils/voice/geoSpeech';

const run = (...lines: string[]): GeoHeard => {
  let sc: GeoHeard['scene'] | null = null;
  let last: GeoHeard | null = null;
  for (const l of lines) {
    last = geoSpeech(l, sc);
    if (last) sc = last.scene;
  }
  expect(last, lines[lines.length - 1]).not.toBeNull();
  return last!;
};
const lengths = (h: GeoHeard) => (h.scene.lengths ?? []).map((l) => `${[l.a, l.b].sort().join('')}=${l.label}`).sort();
const radii = (h: GeoHeard) => (h.scene.radii ?? []).map((r) => r.label);
const TG = 'vẽ tam giác ABC';
const CHOP = ['cho hình chóp S.ABC đáy là tam giác vuông tại B AB bằng 3 SA bằng 5 SA vuông góc đáy', 'kẻ AH vuông góc với SB'];
const TRON = 'vẽ đường tròn tâm O bán kính 3';

describe('giáo viên vẽ hình bằng lời', () => {
  it('lời sửa không nuốt lệnh vẽ nói liền sau', () => {
    const h = run('cho hình chóp S.ABC đáy là tam giác vuông tại B', 'AB bằng 3 SA bằng 5', 'không phải SA mà là SB bằng 6 gọi K là hình chiếu của A lên SC');
    expect(h.scene.pts.K).toBeDefined();
    expect(lengths(h)).toContain('BS=6');
  });

  it.each([
    ['từ A kẻ đường cao xuống BC gọi chân đường cao là H', 'H'],
    ['kẻ đường cao từ A xuống BC chân đường cao đặt là H', 'H'],
    ['hạ đường cao từ A chân đường cao đặt là H', 'H'],
    ['từ A kẻ đường vuông góc xuống BC, chân là K', 'K'],
  ])('đặt đúng tên chân: %s', (say, name) => {
    const h = run(TG, say);
    expect(h.scene.order).toContain(name);
    expect(h.scene.order).toHaveLength(4);
  });

  it('kẻ đường cao từ B gọi là BE', () => {
    expect(run(TG, 'kẻ đường cao từ B gọi là BE').scene.order).toContain('E');
  });

  it('góc mới trái ba cạnh: giữ hai cạnh kề góc', () => {
    const h = run('vẽ tam giác ABC có AB bằng 6 BC bằng 8 AC bằng 8', 'góc B bằng 60 độ');
    expect(lengths(h)).toEqual(['AB=6', 'BC=8']);
  });

  it('cạnh mới trái số đo cũ: hiện số mới, giữ đường đã kẻ', () => {
    for (const say of ['SB bằng 6', 'không phải SA mà là SB bằng 6']) {
      const h = run(...CHOP, say);
      expect(lengths(h)).toEqual(['AB=3', 'BS=6']);
      expect(h.scene.pts.H).toBeDefined();
    }
  });

  it('SA đổi lại thành 6', () => {
    expect(lengths(run(...CHOP, 'SA đổi lại thành 6'))).toContain('AS=6');
  });

  it('OA là bán kính thì đổi bán kính; điểm ngoài đường tròn thì báo, giữ số cũ', () => {
    expect(radii(run(TRON, 'cho OA bằng 5'))).toEqual(['5']);
    expect(radii(run(TRON, 'lấy điểm A trên đường tròn', 'cho OA bằng 5'))).toEqual(['5']);
    const h = run(TRON, 'lấy điểm A nằm ngoài đường tròn', 'cho OA bằng 5');
    expect(radii(h)).toEqual(['3']);
    expect(geoSummary(h)).toMatch(/Chưa đặt được OA = 5/);
  });

  it.each([
    ['vẽ tam giác ABC nội tiếp đường tròn tâm O', 'ABC'],
    ['vẽ cho cô tam giác ABC nội tiếp đường tròn tâm O', 'ABC'],
    ['vẽ tứ giác ABCD nội tiếp đường tròn tâm O', 'ABCD'],
  ])('%s: đủ đa giác và đường tròn', (say, names) => {
    const h = run(say);
    for (const n of names) expect(h.scene.pts[n]).toBeDefined();
    expect(h.scene.circles).toHaveLength(1);
    expect(h.missed).toEqual([]);
  });

  it.each([
    ['cạnh BC không phải 8 mà là 9', 'BC=9'],
    ['thầy nói nhầm AB bằng 5', 'AB=5'],
    ['cô nói nhầm AC bằng 6', 'AC=6'],
  ])('sửa số đo: %s', (say, want) => {
    expect(lengths(run('vẽ tam giác ABC có AB bằng 6 BC bằng 8 AC bằng 7', say))).toContain(want);
  });

  it('bán kính không phải 3 mà là 4', () => {
    expect(radii(run(TRON, 'bán kính không phải 3 mà là 4'))).toEqual(['4']);
  });

  it('hình thoi chỉ cho hai đường chéo', () => {
    expect(lengths(run('vẽ hình thoi có hai đường chéo 6 và 8'))).toEqual(['AC=6', 'BD=8']);
  });

  it('tô tam giác; màu và cạnh riêng thì báo chưa được', () => {
    expect(run(TG, 'tô màu tam giác ABC').scene.polys).toHaveLength(1);
    expect(geoSummary(run(TG, 'tô đỏ cạnh BC'))).toMatch(/Chưa chọn được màu/);
  });

  it('sửa trung tuyến thành phân giác, kể cả khi dựng bằng "nối A với M"', () => {
    for (const setup of [['kẻ trung tuyến AM'], ['lấy M là trung điểm BC', 'nối A với M']]) {
      const h = run(TG, ...setup, 'không phải trung tuyến AM mà là phân giác AD');
      expect(h.scene.pts.D).toBeDefined();
      expect(h.scene.aux.some(([a, b]) => [a, b].sort().join('') === 'AM')).toBe(false);
    }
  });

  it('đường trung bình của hình thang', () => {
    const h = run('vẽ hình thang ABCD đáy AB bằng 4 đáy CD bằng 8', 'kẻ đường trung bình MN');
    const {M, N, A, D} = h.scene.pts;
    expect(M).toBeDefined();
    expect(N).toBeDefined();
    expect(M[1]).toBeCloseTo((A[1] + D[1]) / 2);
  });

  it('gợi ý không đề nghị nối hai điểm đã nối', () => {
    expect(geoSummary(run(TG, 'vẽ cái gì đó ở A'))).not.toMatch(/nối A với/);
  });

  it('khối tròn xoay: đổi bán kính, chiều cao thay đúng số đã cho', () => {
    const non = 'vẽ hình nón đỉnh S tâm đáy O bán kính 3 chiều cao 4';
    expect(lengths(run(non, 'đổi bán kính thành 5'))).toEqual(['BO=5', 'OS=4']);
    expect(lengths(run(non, 'đổi bán kính thành 5', 'chiều cao bằng 8'))).toEqual(['BO=5', 'OS=8']);
  });

  it('"à nhầm gọi N là trung điểm AC": đổi cả tên điểm lẫn việc làm sau', () => {
    const h = run(TG, 'lấy M là trung điểm BC', 'nối AM', 'à nhầm gọi N là trung điểm của AC');
    expect(Object.keys(h.scene.pts)).toContain('N');
    expect(Object.keys(h.scene.pts)).not.toContain('M');
  });
  it('"nối S với tâm O của đáy" khi chưa có O; "cái cạnh AB nhìn ngắn quá cho lên 10 đi"', () => {
    const h = run('vẽ hình chóp S.ABCD đáy là hình vuông', 'nối S với tâm O của đáy dùm');
    expect(Object.keys(h.scene.pts)).toContain('O');
    expect(lengths(run('vẽ tam giác ABC', 'cái cạnh AB nhìn ngắn quá cho lên 10 đi'))).toEqual(['AB=10']);
  });
});
