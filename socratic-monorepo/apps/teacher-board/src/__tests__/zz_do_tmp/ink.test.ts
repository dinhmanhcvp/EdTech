import {writeFileSync} from 'node:fs';
import {it, vi} from 'vitest';
import fixtures from '../fixtures/ink-fixtures.json';
import {recognizeInk} from '../../utils/inkRecognizer';
import {recognizeCircuit} from '../../utils/circuit/sketchCircuit';
import {recognizeDrawn} from '../../utils/drawn';
import {CASES, pen} from '../circuitInk.fixture';
import {MECH, COILS, OPTICS, GRAPHS, CHEM, BIO, MORE, DECOYS} from '../drawnInk.fixture';
import {asHand} from '../handInk.fixture';
import src from '../drawnSketch.test.ts?raw';

vi.setConfig({testTimeout: 600_000});
const canon = (s: string) => s.replace(/\\,/g, '').replace(/\s+/g, '').replace(/\\\\/g, '|').replace(/([\^_])\{(\w)\}/g, '$1$2');
const block = (s: string, name: string) => new RegExp(`const ${name}[^=]*= (\\{[\\s\\S]*?\\n\\});`).exec(s)?.[1];
it('ink', () => {
  const EXPECT: Record<string, string> = {lin1: '2x+3=7', lin2: '3x-5=2x+1', par: 'y=x^2-3', circ: 'x^2+y^2=25', pyth: 'a^2+b^2=c^2', sinf: String.raw`y=A\sinx+B`, fx: 'f(x)=2x^2-4x+1', neg: 'y=-x+4', sum: '12+35=47', sub: 'x_1+x_2=5', frac1: String.raw`\frac{1}{2}+\frac{3}{4}`, frac2: String.raw`\frac{x+1}{x-1}=2`, sqrt1: String.raw`y=\sqrt{x+1}`, cub: 'y=x^3-3x', two: 'x+y=5|x-y=1'};
  let n = 0, ok = 0, top3 = 0; const miss: string[] = [];
  for (const [id, f] of Object.entries(fixtures as unknown as Record<string, {variants: number[][][][]}>)) for (const v of f.variants) {
    const r = recognizeInk(v.map((s) => ({points: s.map(([x, y]) => ({x: x * 60, y: y * 60}))})));
    const got = canon(r.latex); n++;
    if (got === EXPECT[id]) ok++; else miss.push(`${id}: ${got}`);
    if (got === EXPECT[id] || (r.lines.length === 1 && r.lines[0].alternatives.some((a) => canon(a.latex) === EXPECT[id]))) top3++;
  }
  const WANT: Record<string, string> = new Function(`return ${block(src, 'WANT')}`)();
  const kinds = (c?: {parts: {kind: string}[]} | null) => (c ? c.parts.map((q) => q.kind).sort().join(' ') : 'null');
  const SEEDS = Array.from({length: 24}, (_, i) => i + 1);
  const res: Record<string, unknown> = {formula: {n, ok, top3, miss}};
  for (const hand of [false, true]) {
    let cn = 0, cok = 0, dn = 0, dok = 0, xn = 0, xok = 0; const bad: Record<string, number> = {};
    const d = (f: () => any, s: number) => (hand ? asHand(s, f) : f());
    for (const [name, [draw, want]] of Object.entries(CASES)) for (const s of SEEDS) { cn++; if (kinds(recognizeCircuit(d(() => draw(pen(s)), s))?.circuit) === want) cok++; else bad[name] = (bad[name] ?? 0) + 1; }
    const SUBJ: Record<string, 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY'> = {energy: 'CHEMISTRY', growth: 'BIOLOGY', butene: 'CHEMISTRY', cyclohexane: 'CHEMISTRY'};
    for (const k of ['lewisWater', 'lewisAmmonia', 'lewisMethane', 'lewisCO2', 'lewisN2']) SUBJ[k] = 'CHEMISTRY';
    for (const k of ['cross', 'crossHead', 'cross4', 'circulation', 'circulation4', 'chain']) SUBJ[k] = 'BIOLOGY';
    for (const [name, f] of Object.entries({...MECH, ...COILS, ...OPTICS, ...GRAPHS, ...CHEM, ...BIO, ...MORE})) for (const s of SEEDS) {
      dn++; const got = recognizeDrawn(d(() => f(s), s), {subject: SUBJ[name]}).map((h) => h.fig.kind + (h.sure ? '' : '?')).join('+');
      if (got === (WANT[name] ?? 'organic')) dok++; else bad[name] = (bad[name] ?? 0) + 1;
    }
    for (const f of Object.values(DECOYS)) for (const s of SEEDS) { xn++; if (!recognizeDrawn(d(() => f(s), s)).length) xok++; }
    res[hand ? 'hand' : 'machine'] = {circuit: [cok, cn], drawn: [dok, dn], decoysRejected: [xok, xn], bad};
  }
  writeFileSync(`${process.env.DO}/ink.json`, JSON.stringify(res, null, 1));
});
