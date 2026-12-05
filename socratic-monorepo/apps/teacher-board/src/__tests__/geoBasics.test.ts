// Ca CƠ BẢN giáo viên hay gõ/viết nhất (tam giác ABC, đường cao AH, MN // BC, trung tuyến, phân giác…) dưới đủ kiểu ký hiệu:
// chữ thường, không dấu, viết tắt, ⊥ ∥ //, LaTeX (\triangle, \perp, \text{}, \\ xuống dòng), thiếu chữ "tam giác".
import {describe, expect, it} from 'vitest';
import {draw, shownNames, check} from './geoSymbolChecks';
const R = String.raw;
const C: [string, string, string[]][] = [
  ['alt', 'ABCH', ['foot H A BC']],
  ['par', 'ABCMN', ['par MN BC', 'col A M B', 'col A N C']],
  ['altpar', 'ABCHMN', ['foot H A BC', 'par MN BC', 'col A M B', 'col A N C']],
  ['med', 'ABCM', ['mid M BC']],
  ['bis', 'ABCD', ['bis D A BC']],
  ['tri', 'ABC', []],
  ['right', 'ABC', ['perp AB AC']],
  ['iso', 'ABC', ['eq AB AC']],
];
const forms: [string, string][] = [
  ['alt', 'tam giác ABC AH vuông góc BC'], ['alt', 'tam giác ABC, AH vuông góc BC'], ['alt', 'tam giác ABC AH ⊥ BC'], ['alt', 'tam giác ABC: AH ⊥ BC'],
  ['alt', 'ΔABC AH⊥BC'], ['alt', '△ABC, AH⊥BC'], ['alt', 'tg ABC AH vg BC'], ['alt', 'tam giac ABC AH vuong goc BC'], ['alt', 'tam giác abc ah vuông góc bc'],
  ['alt', R`\triangle ABC AH \perp BC`], ['alt', R`\Delta ABC,\ AH\perp BC`], ['alt', 'Cho tam giác ABC, kẻ AH vuông góc với BC'], ['alt', 'tam giác ABC có AH vuông góc BC tại H'],
  ['alt', 'tam giác ABC đường cao AH'], ['alt', 'tam giác ABC, đường cao AH'], ['alt', 'tam giác ABC\nAH ⊥ BC'], ['alt', 'tam giác ABC có đường cao AH'], ['alt', 'tam giác ABC, kẻ đường cao AH'],
  ['alt', 'ABC AH vuông góc BC'], ['alt', 'tam giác ABC AH là đường cao'], ['alt', 'tam giác ABC AH ┴ BC'], ['alt', 'Tam giác ABC. AH ⊥ BC.'], ['alt', 'tam giác ABC , AH ⊥BC'],
  ['par', 'tam giác ABC MN//BC'], ['par', 'tam giác ABC, MN // BC'], ['par', 'tam giác ABC MN song song BC'], ['par', 'ΔABC MN∥BC'], ['par', R`\triangle ABC, MN \parallel BC`],
  ['par', 'tam giác ABC, MN//BC (M ∈ AB, N ∈ AC)'], ['par', 'tg ABC MN ss BC'], ['par', 'tam giác ABC, kẻ MN song song với BC'], ['par', 'tam giác ABC, M thuộc AB, kẻ MN // BC'],
  ['altpar', 'tam giác ABC, đường cao AH, MN//BC'], ['altpar', 'tam giác ABC AH vuông góc BC MN//BC'], ['altpar', 'tam giác ABC\nAH ⊥ BC\nMN // BC'], ['altpar', '△ABC, AH ⊥ BC, MN ∥ BC'],
  ['med', 'tam giác ABC trung tuyến AM'], ['med', 'tam giác ABC, M là trung điểm BC'], ['med', 'tam giác ABC AM là trung tuyến'], ['med', 'ΔABC, M: tđ BC'], ['med', 'tam giác ABC, MB = MC, M thuộc BC'],
  ['bis', 'tam giác ABC phân giác AD'], ['bis', 'tam giác ABC, AD là phân giác'], ['bis', 'tam giác ABC, AD là tia phân giác góc A'],
  ['tri', 'tam giác ABC'], ['tri', 'ΔABC'], ['tri', '△ABC'], ['tri', 'tg ABC'], ['tri', 'tam giac abc'],
  ['right', 'tam giác ABC vuông tại A'], ['right', 'ΔABC vuông A'], ['right', 'tam giác ABC, góc A = 90°'], ['right', '△ABC, Â = 90°'], ['right', 'tam giác ABC vuông ở A'],
  ['iso', 'tam giác ABC cân tại A'], ['iso', 'ΔABC cân A'], ['iso', 'tam giác ABC, AB = AC'],
  ['alt', 'A H ⊥ B C, tam giác A B C'], ['alt', 'Tam giác ABC\nAH ⊥ BC'], ['alt', R`\text{Tam giác } ABC \\ AH \perp BC`], ['alt', R`\text{tam giác }ABC\text{, }AH\perp BC`],
  ['alt', R`\triangle{ABC}, AH\perp BC`], ['alt', R`\overline{AH} \perp \overline{BC}, \triangle ABC`], ['alt', 'tam giác ABC, AH ⟂ BC'], ['alt', R`tam giác ABC, AH \bot BC`],
  ['alt', '∆ ABC, AH ⊥ BC'], ['alt', 'Δ ABC\nAH ⊥ BC tại H'], ['alt', R`\Delta ABC \\ AH \perp BC`], ['alt', 'tam giác ABC\nAH vuông góc với BC'], ['alt', 'tam giác ABC AH vuông góc vs BC'],
  ['alt', 'tam giác ABC, AH⊥BC (H∈BC)'], ['alt', R`\triangle ABC;\ AH\perp BC\ (H\in BC)`], ['alt', 'Tam giác ABC, AH vuông góc BC.'], ['alt', 'tam giác ABC AH⊥ BC'],
  ['alt', 'tam giác ABC\\AH ⊥ BC'], ['alt', R`\mathrm{tam\ giác}\ ABC,\ AH \perp BC`], ['alt', 'tam giác ABC . AH ⊥ BC'], ['alt', 'tam giác ABC – AH ⊥ BC'],
  ['par', R`\triangle ABC \\ MN // BC`], ['par', 'tam giác ABC\nMN // BC'], ['par', R`\text{tam giác } ABC,\ MN \parallel BC`], ['par', 'tam giác ABC, MN || BC'], ['par', 'tam giác ABC, MN ∥ BC'],
  ['altpar', R`\triangle ABC \\ AH \perp BC \\ MN \parallel BC`], ['altpar', 'Tam giác ABC\nĐường cao AH\nMN // BC'],
];
describe('hình cơ bản từ ký hiệu', () => {
  it.each(forms)('%s: %j', (k, f) => {
    const [, pts, checks] = C.find((c) => c[0] === k)!;
    const s = draw(f);
    expect(s, 'không dựng được hình').toBeTruthy();
    expect(shownNames(s!).join('')).toBe(pts);
    expect(checks.map((c) => check(s!, c)).filter(Boolean)).toEqual([]);
  });
});
