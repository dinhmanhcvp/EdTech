import {writeFileSync} from 'node:fs';
import {it, vi} from 'vitest';
import {recognizeSketch} from '../../utils/sketchGestures';
import {detectSolidFromStrokes} from '../../utils/sketchSolid';
import {recognizeCircuit} from '../../utils/circuit/sketchCircuit';
import {problemModel} from '../../utils/problem';
import {geoSpeech} from '../../utils/voice/geoSpeech';
import cube from '../fixtures/oneStrokeCube.json';
import {CASES, pen} from '../circuitInk.fixture';
import {CHEM_LIFE, ELECTRIC, MECHANICS} from '../problems.fixture';

vi.setConfig({testTimeout: 600_000});
it('perf', () => {
  const rows: object[] = [];
  const bench = (name: string, inputs: (() => unknown)[], N = 300, warm = 30) => {
    let empty = 0;
    for (const f of inputs) if (!f()) empty++;
    for (let i = 0; i < warm; i++) inputs[i % inputs.length]();
    const t: number[] = [];
    for (let i = 0; i < N; i++) { const a = performance.now(); inputs[i % inputs.length](); t.push(performance.now() - a); }
    t.sort((a, b) => a - b);
    rows.push({name, n: N, inputs: inputs.length, noResult: empty, median: t[Math.floor(N * 0.5)], p95: t[Math.floor(N * 0.95)], max: t[N - 1]});
  };
  const zig = [{points: Array.from({length: 121}, (_, i) => ({x: 100 + i * 2, y: 300 + (Math.floor(i / 12) % 2 ? -1 : 1) * (40 - (i % 12) * (80 / 12))}))}];
  const wave = [{points: Array.from({length: 140}, (_, i) => ({x: 100 + (i / 139) * 400, y: 300 - 50 * Math.sin((i / 139) * Math.PI * 5)}))}];
  bench('recognizeSketch (lò xo, sóng)', [() => recognizeSketch(zig), () => recognizeSketch(wave)]);
  bench('detectSolidFromStrokes (hình lập phương một nét)', [() => detectSolidFromStrokes([{points: cube}])]);
  bench('recognizeCircuit (mạch mẫu)', Object.values(CASES).map(([draw]) => { const ink = draw(pen(3)); return () => recognizeCircuit(ink); }));
  for (const [n, list] of [['Lí cơ', MECHANICS], ['Lí điện-quang', ELECTRIC], ['Hóa-Sinh', CHEM_LIFE]] as const) bench(`problemModel đọc đề ${n}`, list.map((c) => () => problemModel(c.say)));
  bench('geoSpeech (một câu dài dựng hình chóp)', [() => geoSpeech('cho hình chóp s abcd đáy là hình vuông thêm điểm m là trung điểm sb thêm điểm n là trung điểm sd nối m với n vẽ thiết diện amn', null)]);
  writeFileSync(`${process.env.DO}/perf.json`, JSON.stringify(rows, null, 1));
});
