import {expect, it} from 'vitest';
import {readFileSync} from 'fs';
import {resolve} from 'path';
import {draw} from './geoSymbolChecks';
import {PLANE} from './geoSymbolCorpus.test';
import {SOLIDS} from './geoSymbolSolids.test';
import {dragTarget3, freePoints, moveFreePoint} from '../utils/geoTools';

type V = number[];
const sub = (a: V, b: V) => [a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0)];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V) => Math.sqrt(dot(a, a));
const crs = (a: V, b: V) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** quan hệ ĐÚNG TUYỆT ĐỐI trên hình gốc (không phải gần đúng): điểm trên đường thẳng của một đoạn, trung điểm, vuông góc, song song, trên đường tròn */
function invariants(s: any) {
  const P = (n: string) => s.pts[n] as V;
  const names = Object.keys(s.pts).filter((n) => !n.startsWith('#'));
  const segs: [string, string][] = [...(s.edges ?? []), ...(s.aux ?? [])].filter(([a, b]: string[]) => P(a) && P(b) && len(sub(P(a), P(b))) > 1e-6);
  const sc = Math.max(1e-9, ...names.map((n) => len(P(n))));
  const out: {k: string; f: (t: any) => number}[] = [];
  const at = (t: any, n: string) => t.pts[n] as V;
  for (const [a, b] of segs) for (const n of names) if (n !== a && n !== b) {
    const f = (t: any) => len(crs(sub(at(t, n), at(t, a)), sub(at(t, b), at(t, a)))) / len(sub(at(t, b), at(t, a))) / sc;
    if (f(s) < 1e-9) out.push({k: `${n} trên ${a}${b}`, f});
    const m = (t: any) => len(sub(at(t, n), at(t, a).map((x, i) => (x + at(t, b)[i]) / 2))) / sc;
    if (m(s) < 1e-9) out.push({k: `${n} trung điểm ${a}${b}`, f: m});
  }
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const [a, b] = segs[i], [c, d] = segs[j];
    const cosf = (t: any) => dot(sub(at(t, b), at(t, a)), sub(at(t, d), at(t, c))) / len(sub(at(t, b), at(t, a))) / len(sub(at(t, d), at(t, c)));
    if (Math.abs(cosf(s)) < 1e-9) out.push({k: `${a}${b} ⊥ ${c}${d}`, f: (t) => Math.abs(cosf(t))});
    const sh = new Set([a, b, c, d]).size === 4;
    if (sh && Math.abs(Math.abs(cosf(s)) - 1) < 1e-9) out.push({k: `${a}${b} ∥ ${c}${d}`, f: (t) => Math.abs(Math.abs(cosf(t)) - 1)});
  }
  (s.circles ?? []).forEach((c: any, ci: number) => {
    for (const n of names) {
      const f = (t: any) => { const cc = t.circles?.[ci]; return cc ? Math.abs(len(sub(at(t, n), cc.center)) - cc.r) / sc : 1; };
      if (f(s) < 1e-9) out.push({k: `${n} trên đường tròn #${ci + 1}${c.label ? ' (' + c.label + ')' : ''}`, f});
    }
  });
  return out;
}

const texts: [string, string][] = [];
for (const c of PLANE) c.noDrag || c.forms.slice(0, 1).forEach((f) => texts.push([c.id, f]));
for (const c of SOLIDS) c.noDrag || c.forms.slice(0, 1).forEach((f) => texts.push([c.id, f]));
for (const file of ['geoExamSuite', 'geoPdfProblems', 'geoSimilarCases', 'geoLongProblems', 'geoTangentProblem']) {
  let src = '';
  try { src = readFileSync(resolve(__dirname, file + '.test.ts'), 'utf-8'); } catch { continue; }
  for (const m of src.matchAll(/\[\s*"([A-Z]\w*)",\s*"((?:[^"\\]|\\.)*)"/g)) texts.push([file + ':' + m[1], JSON.parse('"' + m[2] + '"')]);
  for (const m of src.matchAll(/\[\s*'((?:[^'\\]|\\.){12,})',\s*\[/g)) texts.push([file, m[1]]);
}

/**
 * Người dùng: "khi kéo đỉnh thì những đoạn, những điểm có tính chất cũng phải di chuyển theo".
 * Mọi đề trong các bộ đề hình (kí hiệu, đề thi, đề PDF, đề tương tự): kéo từng điểm tự do hai lần; mọi quan hệ ĐÚNG TUYỆT ĐỐI trên hình gốc
 * (điểm trên đường thẳng của một đoạn, trung điểm, vuông góc, song song, điểm trên đường tròn) phải còn đúng; hình nào cũng phải kéo được ít nhất một điểm.
 */
it('kéo đỉnh: mọi điểm, đoạn, đường tròn có tính chất đều đi theo', () => {
  const out: string[] = [];
  let nScenes = 0, nBad = 0;
  for (const [id, t] of texts) {
    let s: any;
    try { s = draw(t); } catch (e) { out.push(`CRASH ${id}: ${String(e).slice(0, 80)}`); continue; }
    if (!s) continue;
    nScenes++;
    const free = freePoints(s);
    const named = s.order.filter((n: string) => !n.startsWith('#'));
    const stat = named.filter((n: string) => !s.defs?.[n] && !free.includes(n));
    const inv = invariants(s);
    const probs: string[] = [];
    if (!free.length) probs.push('KHÔNG kéo được điểm nào');
    for (const pt of free) {
      for (const [dx, dy] of [[0.31, -0.19], [-0.27, 0.22]]) {
        const q = s.pts[pt];
        const to = s.dim === 3 ? dragTarget3(s, pt, dx * 80, dy * 80) : [q[0] + dx, q[1] + dy, 0];
        const s2 = moveFreePoint(s, pt, to as any);
        if (s2 === s) { probs.push(`kéo ${pt}: bị từ chối`); break; }
        const moved = len(sub(s2.pts[pt], q)) > 1e-6;
        if (!moved) { probs.push(`kéo ${pt}: không nhúc nhích`); break; }
        const broke = inv.filter((x) => x.f(s2) > 1e-6).map((x) => x.k);
        // điểm KHÔNG công thức, không tự do mà có quan hệ với điểm vừa kéo thì đứng yên = lỗi
        if (broke.length) { probs.push(`kéo ${pt}: mất ${[...new Set(broke)].slice(0, 6).join('; ')}${broke.length > 6 ? ` (+${broke.length - 6})` : ''}`); break; }
      }
    }
    if (probs.length || stat.length) {
      nBad += probs.length ? 1 : 0;
      out.push(`${probs.length ? 'LỖI' : 'ok '} ${id}  [tự do: ${free.join(',')}${stat.length ? ' | đứng yên: ' + stat.join(',') : ''}]  ${t.slice(0, 90).replace(/\n/g, ' ')}\n     ${probs.join('\n     ')}`);
    }
  }
  expect(nScenes).toBeGreaterThan(120);
  expect(out.filter((l) => l.startsWith('LỖI') || l.startsWith('CRASH')), `${nBad}/${nScenes} hình hỏng khi kéo`).toEqual([]);
}, 600000);
