/** Đọc đề → mô hình đúng tình huống, đúng số liệu. */
import {describe, expect, it} from 'vitest';
import {problemModel, readProblem} from '../utils/problem';
import {parseProblem} from '../utils/problem/text';
import {withNumbers} from '../utils/presets';
import {pushed} from '../utils/drawn/sceneMore';
import {waveOf, waveReal} from '../utils/presets/lyScene1';
import {CHEM_LIFE, ELECTRIC, MECHANICS, type Case} from './problems.fixture';
import {GENETICS} from './problemsGene.fixture';
import {NOT_MINE, REAL} from './problemsReal.fixture';

const facts = (meta: Record<string, unknown>): Record<string, number> => {
  const {drawn, circuit, set} = meta as {drawn?: {num: Record<string, number>}; circuit?: {parts: {id: string; name: string; value?: number}[]}; set?: Record<string, number>};
  return {...set, ...drawn?.num, ...Object.fromEntries((circuit?.parts ?? []).map((q) => [q.name.replace(/[₀-₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))), q.value ?? NaN]))};
};
const run = (name: string, list: Case[]) => describe(name, () => {
  it.each(list.map((c) => [c.say, c] as const))('%s', (_, c) => {
    const r = readProblem(c.say);
    expect(r, 'không đọc ra mô hình').not.toBeNull();
    if (c.id !== '*') expect(c.id.split('|')).toContain(r!.bp.templateId);
    const got = facts(r!.bp.meta as Record<string, unknown>);
    for (const [k, v] of Object.entries(c.num ?? {})) expect(got[k], `${k} trong ${JSON.stringify(got)}`).toBeCloseTo(v, 1);
    const all = JSON.stringify([r!.bp.recognizedLatex, r!.bp.meta]);
    for (const w of c.has ?? []) expect(all).toContain(w);
  });
});
run('Lí: cơ, sóng, hạt nhân', MECHANICS);
run('Sinh: di truyền', GENETICS);
run('Lí: điện, quang', ELECTRIC);
run('Hóa, Sinh', CHEM_LIFE);
for (const [k, v] of Object.entries(REAL)) run(`đề thật ${k}`, v);

it.each(NOT_MINE)('không nhận nhầm: %s', (say) => expect(problemModel(say)?.bp.templateId).toBeUndefined());

it('số nào báo "đã dựng theo đề" thì có thật trong số liệu mở mô hình', () => {
  const lost: string[] = [];
  const SCALE = [1, 10, 100, 1000, 1e6, 0.1, 0.01, 0.001, 1e-6, 3.6, 2]; // đổi đơn vị của thanh trượt, hiệu dụng ↔ một nửa
  for (const {say} of [...MECHANICS, ...ELECTRIC, ...CHEM_LIFE, ...GENETICS, ...Object.values(REAL).flat()]) {
    const r = readProblem(say);
    // sóng: v = λf nên một trong ba số nằm trong mô hình dưới dạng tính ra
    if (!r || /WAVE_MECH|RIPPLE|GROWTH|GAS_STATE|MOTION/.test(r.bp.templateId)) continue;
    const vals = (JSON.stringify([r.bp.meta, r.bp.parameters]).match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map((v) => Math.abs(Number(v)));
    for (const n of parseProblem(say).nums) {
      const near = [n.value, n.si].some((v) => vals.some((x) => SCALE.some((k) => Math.abs(x - Math.abs(v) * k) <= 0.006 * Math.abs(v) * k + 1e-12)));
      if (!near && r.heard.some((h) => h === n.text || h.endsWith(`= ${n.text}`))) lost.push(`${n.text} · ${say}`);
    }
  }
  expect(lost).toEqual([]);
});
it('câu báo lại viết kí hiệu và đơn vị như trong vở, không lẫn mẩu chữ', () => {
  expect(problemModel('Hai điện trở R một bằng 10 ôm và R hai bằng 15 ôm mắc song song vào nguồn 12 vôn. Tính cường độ dòng điện.')!.heard).toEqual(['R₁ = 10 Ω', 'R₂ = 15 Ω', '12 V']);
  const lens = problemModel('Một thấu kính hội tụ có tiêu cự 20 xăng ti mét, vật cao 3 cm đặt cách thấu kính 60 cm.')!;
  expect(lens.heard).toEqual(['20 cm', '3 cm', '60 cm']);
  expect(problemModel('Một vật được ném ngang từ độ cao 50 m với vận tốc 18 m/s, lấy g = 9,8 m/s². Tính tầm xa.')!.bp.meta!.told).toContain('Mô hình lấy g = 10 m/s²');
});
it('mở bài có sẵn bằng số của đề: nới thang thay vì ép số, đổi được đơn vị thời gian', () => {
  const d = withNumbers({params: [{key: 'T', label: 'T', unit: 'năm', min: 1, max: 100, step: 1, value: 5}], xLabel: 'thời gian t (năm)', readouts: [{label: 'x', value: () => '3 năm'}]}, {T: 800, unit: ['năm', 'ngày']});
  expect(d.params[0]).toMatchObject({value: 800, max: 800, unit: 'ngày'});
  expect([d.xLabel, d.readouts[0].value()]).toEqual(['thời gian t (ngày)', '3 ngày']);
});
it('kéo chếch lên: sàn đỡ nhẹ bớt, chỉ phần ngang kéo vật đi', () => {
  const q = pushed({F: 100, m: 20, mu: 0.1, ang: 30});
  expect(q.N).toBeCloseTo(150, 6);
  expect(q.a).toBeCloseTo((100 * Math.cos(Math.PI / 6) - 15) / 20, 6);
});
it('sóng: đoạn dây L trải kín khung, rung nhanh thì chiếu chậm nhưng số đo vẫn thật', () => {
  const p = {v: 60, n: 4, L: 1.2, A: 0.6, f: 1};
  expect(waveReal(p, 'standing')).toEqual({lam: 0.6, f: 100});
  expect(waveOf(p, 'standing')).toEqual({lam: 5, f: 1.5});
});
