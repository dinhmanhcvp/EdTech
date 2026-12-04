import {expect, it} from 'vitest';
import {readFileSync} from 'fs';
import {resolve} from 'path';
import {draw, shownNames} from './geoSymbolChecks';
const texts: [string, string][] = [];
for (const file of ['geoExamSuite', 'geoPdfProblems']) {
  const src = readFileSync(resolve(__dirname, file + '.test.ts'), 'utf-8');
  for (const m of src.matchAll(/\[\s*"([A-Z]\w*)",\s*"((?:[^"\\]|\\.)*)"/g)) texts.push([m[1], JSON.parse('"' + m[2] + '"')]);
}
const given = (t: string) => t.split(/\n|(?:\s|^)(?:a\)|b\)|c\)|d\)|1\)|2\)|Chứng minh|Tính|CMR)/)[0];
const SYM: [RegExp, string][] = [[/tam giác/g, 'Δ'], [/vuông góc với/g, '⊥'], [/vuông góc/g, '⊥'], [/song song với/g, '//'], [/song song/g, '//'], [/là trung điểm của/g, ': tđ'], [/trung điểm/g, 'tđ'], [/đường tròn/g, 'đtr'], [/đường kính/g, 'đk'], [/tiếp tuyến/g, 'tt'], [/nội tiếp/g, 'nt'], [/đường cao/g, 'đcao'], [/giao điểm của ([A-Z]{2}) và ([A-Z]{2})/g, '$1 ∩ $2'], [/thuộc/g, '∈'], [/(\. )(?=[A-ZĐ])/g, ', '], [/Cho /g, ''], [/Gọi /g, ''], [/Kẻ /g, 'kẻ ']];
const fold = (s: string) => s.replace(/Δ/g, '§').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/§/g, 'Δ');
/**
 * Cùng một đề thi, viết theo cách giáo viên gõ nhanh trên bảng: (1) kí hiệu + viết tắt (Δ, ⊥, //, tđ, đtr, đk, tt, nt, đcao, ∩, ∈, dấu phẩy thay dấu chấm),
 * (2) KHÔNG DẤU (bộ gõ tắt), (3) cả hai. Phải dựng được ĐÚNG các điểm như bản gốc có dấu.
 * KNOWN = các biến thể được phép chưa đạt: hiện RỖNG (mọi biến thể phải dựng đúng như bản gốc).
 */
const KNOWN = new Set<string>([]);
it('biến thể kí hiệu / không dấu của đề thi dựng đúng như bản gốc', () => {
  const out: string[] = [];
  let bad = 0, n = 0;
  for (const [id, t0] of texts) {
    const t = given(t0);
    const base = draw(t);
    if (!base) continue;
    const want = shownNames(base).sort().join('');
    let sym = t;
    for (const [re, rep] of SYM) sym = sym.replace(re, rep);
    for (const [kind, v] of [['kí hiệu', sym], ['không dấu', fold(t)], ['kí hiệu + không dấu', fold(sym)]] as const) {
      n++;
      const s = draw(v);
      const got = s ? shownNames(s).sort().join('') : 'NULL';
      if ((got !== want || (s && s.ignored.length > base.ignored.length)) && !KNOWN.has(`${id}|${kind}`)) { bad++; out.push(`${id} [${kind}] cần ${want} được ${got}${s?.ignored.length ? ' bỏ ' + JSON.stringify(s.ignored).slice(0, 160) : ''}\n    ${v.replace(/\n/g, ' ').slice(0, 230)}`); }
    }
  }
  expect(n).toBeGreaterThan(150);
  expect(out, `${bad}/${n} biến thể mới hỏng`).toEqual([]);
}, 600000);
