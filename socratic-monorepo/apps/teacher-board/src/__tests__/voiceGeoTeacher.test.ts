/** Lời giáo viên vẽ hình: lời sửa, tên chân đường cao, số đo mâu thuẫn, nội tiếp, tô, đường trung bình. */
import {describe, expect, it} from 'vitest';
import {geoSpeech, geoSummary, type GeoHeard} from '../utils/voice/geoSpeech';
import {owes} from '../utils/voice/voiceBuild';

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

  it('tô tam giác; tô mà không nói phần nào có trên hình thì gợi ý', () => {
    expect(run(TG, 'tô màu tam giác ABC').scene.polys).toHaveLength(1);
    expect(geoSummary(run(TG, 'tô đỏ cạnh SD'))).toMatch(/chưa có điểm S/);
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
  it.each([
    ['vẽ hình chóp S.ABCD đáy là hình vuông SA vuông góc với đáy', 'cho AB bằng 3 và SA bằng 5', ['AB=3', 'AS=5']],
    ['vẽ hình chóp S.ABCD đáy là hình chữ nhật', 'AB bằng 3 BC bằng 4 SA bằng 5', ['AB=3', 'AS=5', 'BC=4']],
    ['vẽ hình hộp chữ nhật ABCD.EFGH', 'AB bằng 3 BC bằng 4 AE bằng 5', ['AB=3', 'AE=5', 'BC=4']],
    [TG, 'AB bằng 3 còn AC bằng 4', ['AB=3', 'AC=4']],
  ])('nhiều số đo trong một câu: %s, %s', (first, say, want) => {
    const h = run(first, say);
    expect(lengths(h)).toEqual(want);
    const d = (a: string, b: string) => Math.hypot(...h.scene.pts[a].map((v, i) => v - h.scene.pts[b][i]));
    for (const w of want) expect(d(w[0], w[1]), w).toBeCloseTo(Number(w.slice(3)), 3);
  });

  it('số đo mâu thuẫn trong một câu: báo rõ, hình giữ nguyên', () => {
    for (const [first, say] of [[TG, 'AB bằng 3 AC bằng 9 BC bằng 4'], ['vẽ hình chóp S.ABCD đáy là hình vuông', 'AB bằng 3 BC bằng 4']]) {
      const h = run(first, say);
      expect(h.missed.join()).toMatch(/trái với số đo/);
      expect(lengths(h)).toEqual([]);
    }
  });

  it('câu cụt thì biết thiếu gì, câu trọn vẹn thì không hỏi', () => {
    expect(owes('vẽ hình trụ bán kính đáy')?.ask).toBe('Bán kính đáy bằng bao nhiêu?');
    expect(owes('vẽ tam giác ABC có AB bằng')?.ask).toBe('AB bằng bao nhiêu?');
    expect(owes('kẻ đường cao từ')?.point).toBe(true);
    for (const t of ['nối I với A cho các em thấy bán kính', 'đường tròn có AB là đường kính', 'vẽ bán kính', 'nối A với M', 'AB bằng 3', 'tính chiều cao']) expect(owes(t), t).toBeNull();
  });

  it('tô màu riêng từng cạnh, đổi màu, bỏ màu đúng cạnh ấy', () => {
    const tints = (h: GeoHeard) => (h.scene.tints ?? []).map(([a, b, c]) => a + b + c);
    const S = 'vẽ hình chóp S.ABCD đáy là hình vuông';
    expect(tints(run(S, 'tô đỏ cạnh SA'))).toEqual(['SA#DC2626']);
    expect(tints(run(S, 'tô cạnh AB màu đỏ AC màu xanh lá'))).toEqual(['AB#DC2626', 'AC#16A34A']);
    expect(tints(run(S, 'tô đỏ cạnh SA', 'cho cạnh SB màu xanh', 'bỏ màu cạnh SA'))).toEqual(['SB#2563EB']);
    expect(tints(run(S, 'tô đỏ cạnh SA', 'đổi màu SA sang tím', 'AB bằng 3 SA bằng 5'))).toEqual(['SA#7C3AED']);
    expect(tints(run(S, 'tô đỏ cạnh SA', 'bỏ hết màu'))).toEqual([]);
    expect(tints(run(TG, 'tô xanh cạnh đáy BC', 'đổi tên B thành D'))).toEqual(['DC#2563EB']);
  });
});
