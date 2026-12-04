import {expect, it} from 'vitest';
import {PLANE} from './geoSymbolCorpus.test';
import {SOLIDS} from './geoSymbolSolids.test';
import {judge} from './geoSymbolChecks';

/**
 * Mọi cách viết (không LaTeX) của hai bộ đề kí hiệu, gõ KHÔNG DẤU: (1) giữ chữ hoa tên điểm, (2) toàn chữ thường (gõ trên điện thoại).
 * Phải dựng đủ điểm, đúng mọi quan hệ như bản có dấu, và giữ quan hệ khi kéo. Bộ sinh giữ nguyên kí hiệu (≠, ∉, Δ, góc mũ) — chỉ bỏ dấu tiếng Việt.
 */
const strip = (s: string) =>
  s
    .normalize('NFC')
    .replace(/≠/g, '¤')
    .replace(/∉/g, '¢')
    .replace(/Ĉ/g, 'Ĉ')
    .replace(/([A-Z])̂|[ÂÊÔ](?=\s*=)/g, (m) => 'góc ' + m.normalize('NFD')[0])
    .replace(/Δ/g, '§')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/§/g, 'Δ')
    .replace(/¤/g, '≠')
    .replace(/¢/g, '∉')
    .normalize('NFC');

it('đề kí hiệu gõ không dấu (chữ hoa / chữ thường) dựng đúng như bản có dấu', () => {
  const out: string[] = [];
  let n = 0;
  for (const c of [...PLANE, ...SOLIDS])
    for (const f of c.forms) {
      if (f.includes('\\') || judge(c, f, false).length) continue;
      for (const [k, v] of [['không dấu', strip(f)], ['không dấu, chữ thường', strip(f).toLowerCase().replace(/δ/g, 'Δ')]] as const) {
        n++;
        const e = judge(c, v); // kèm kéo từng điểm tự do: quan hệ phải giữ
        if (e.length) out.push(`${c.id} [${k}] ${e.join(' ; ').slice(0, 200)}\n    ${v.slice(0, 200)}`);
      }
    }
  expect(n).toBeGreaterThan(380);
  expect(out).toEqual([]);
}, 600000);
