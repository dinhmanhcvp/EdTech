import {describe, expect, it} from 'vitest';
import {RULES} from '../utils/lab/chem/rules';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP: Record<string, string> = {'⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-'};
/** đếm nguyên tử và điện tích: "SO4 2-" (điện tích sau dấu cách), "Cu2+" (ion một nguyên tử: số là điện tích), "NH4+" (số thuộc công thức) */
function count(formula: string): Record<string, number> {
  const f = formula.trim();
  const m = f.match(/^([A-Z][a-z]?)(\d*)([+-])$/) ?? f.match(/^(.*) (\d*)([+-])$/) ?? f.match(/^(.*?)()([+-])?$/)!;
  const out: Record<string, number> = {};
  if (m[3]) out.q = (m[2] ? +m[2] : 1) * (m[3] === '+' ? 1 : -1);
  const stack: Record<string, number>[] = [{}];
  for (const t of m[1].replace(/\[/g, '(').replace(/\]/g, ')').matchAll(/([A-Z][a-z]?|\(|\))(\d*)/g)) {
    const n = t[2] ? +t[2] : 1;
    if (t[1] === '(') stack.push({});
    else if (t[1] === ')') {
      const g = stack.pop()!;
      for (const k in g) stack[stack.length - 1][k] = (stack[stack.length - 1][k] ?? 0) + g[k] * n;
    } else stack[stack.length - 1][t[1]] = (stack[stack.length - 1][t[1]] ?? 0) + n;
  }
  return Object.assign(out, stack[0]);
}
const add = (sum: Record<string, number>, c: Record<string, number>, n: number) => {
  for (const k in c) sum[k] = (sum[k] ?? 0) + c[k] * n;
};
const side = (text: string) => {
  const sum: Record<string, number> = {};
  for (const raw of text.replace(/ \([^()]*(?:\([^()]*\)[^()]*)*\)$/, '').replace(/ \(đặc\)/g, '').split(' + ')) {
    let t = raw.replace(/[↓↑]/g, '').trim();
    const n = t.match(/^(\d+)/)?.[1] ?? '1';
    if (/^\d/.test(t)) t = t.slice(n.length).trim();
    let ascii = '';
    let charge = '';
    for (const ch of t) {
      if (SUB.includes(ch)) ascii += SUB.indexOf(ch);
      else if (ch in SUP) charge += SUP[ch];
      else ascii += ch;
    }
    add(sum, count(`${ascii}${charge ? ` ${charge}` : ''}`), +n);
  }
  return sum;
};
const clean = (o: Record<string, number>, skip: string[] = []) => Object.fromEntries(Object.entries(o).filter(([k, v]) => v && !skip.includes(k)).sort());

/** chất viết bằng tên hay viết tắt (amino acid, polymer, phức hữu cơ): không đếm nguyên tử được */
const NAMED = /[a-z]{3,}|\d[a-z]|ₙ|\bn[A-Z(₁-₉]|Gly|Ala|Glu|Lys|Cit|PVC|HMDA|C6H5N2|C₆H₅N₂|phức|hồ|sợi|nhựa|hợp chất|không tan|peptide|protein/;
/** tan trong NH₃ / amine dư: máy không ghi 2OH⁻ sinh ra (dung dịch đã kiềm vì base dư) */
const NO_OH = ['ag-nh3-ex', 'cu-nh3-ex', 'mea-cu2-ex', 'zn-nh3-ex'];
const bare = (s: string) => s.replace('Ag-mirror', 'Ag').replace('FeSCN2+', 'FeSCN 2+').replace(/\((?:s|p|aq|g|l|conc|passive|char)\)/, '');

describe('mọi luật phản ứng của phòng Hóa', () => {
  it('phương trình viết ra cân bằng nguyên tố và điện tích', () => {
    const bad = RULES.flatMap((r) => {
      if (NAMED.test(r.eq.replace(/ \([^()]*(?:\([^()]*\)[^()]*)*\)$/, '').replace(/ \(đặc\)/g, ''))) return [];
      const [l, rr] = r.eq.split(/\s*(?:→|⇌)\s*/);
      const a = clean(side(l));
      const b = clean(side(rr ?? ''));
      return JSON.stringify(a) === JSON.stringify(b) ? [] : [`${r.id}: ${r.eq} ${JSON.stringify(a)} ${JSON.stringify(b)}`];
    });
    expect(bad).toEqual([]);
  });
  it('lượng chất tính trong máy cũng bảo toàn (nước không ghi nên bỏ H, O)', () => {
    const bad = RULES.flatMap((r) => {
      if (NO_OH.includes(r.id)) return [];
      if ([...Object.keys(r.reactants), ...Object.keys(r.products)].some((s) => NAMED.test(bare(s)))) return [];
      const l: Record<string, number> = {};
      const p: Record<string, number> = {};
      for (const [s, n] of Object.entries(r.reactants)) add(l, count(bare(s)), n);
      for (const [s, n] of Object.entries(r.products)) add(p, count(bare(s)), n);
      return JSON.stringify(clean(l, ['H', 'O'])) === JSON.stringify(clean(p, ['H', 'O'])) ? [] : [`${r.id}: ${JSON.stringify(r.reactants)} -> ${JSON.stringify(r.products)}`];
    });
    expect(bad).toEqual([]);
  });
});
