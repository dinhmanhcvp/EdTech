import {describe, expect, it} from 'vitest';
import {feedbackTell} from '../engines/families/FeedbackSystem';
import {isLabTemplate, PRESETS} from '../utils/presets';
import {classifyMutation, mutate, transcribe, translate} from '../utils/presets/sinhData';
import {solveSSA} from '../utils/presets/toanScene1';
import type {P, PresetParam, S} from '../utils/presets/types';

/** mặc định, rồi lần lượt từng thanh ở nhỏ nhất, lớn nhất, giữa, 0 (nếu có trong khoảng) */
function states(sliders: PresetParam[] = [], toggles: {key: string; value: boolean}[] = []): P[] {
  const base: P = {...Object.fromEntries(sliders.map((q) => [q.key, q.value])), ...Object.fromEntries(toggles.map((q) => [q.key, q.value ? 1 : 0]))};
  const one = [base, ...sliders.flatMap((q) => [q.min, q.max, q.min + Math.round((q.max - q.min) / 2 / q.step) * q.step, ...(q.min < 0 && q.max > 0 ? [0] : [])].map((v) => ({...base, [q.key]: v})))];
  return [...one, ...toggles.flatMap((q) => one.map((p) => ({...p, [q.key]: base[q.key] ? 0 : 1}))), Object.fromEntries(Object.keys(base).map((k) => [k, sliders.find((q) => q.key === k)?.min ?? 0])), Object.fromEntries(Object.keys(base).map((k) => [k, sliders.find((q) => q.key === k)?.max ?? 1]))];
}
function said(id: string): Map<string, string> {
  const spec = PRESETS[id];
  const out = new Map<string, string>();
  const put = (w: string, where: unknown) => out.has(w) || out.set(w, JSON.stringify(where));
  if (spec.family === 'SCENE_LAB') {
    const d = spec.data;
    let ss: S[] = [Object.fromEntries([...(d.choices ?? []).map((q) => [q.key, q.value]), ...(d.texts ?? []).map((q) => [q.key, q.value])])];
    for (const q of d.choices ?? []) ss = ss.flatMap((s) => q.options.map(([v]) => ({...s, [q.key]: v})));
    for (const s of ss) for (const p of states(d.sliders, d.toggles)) for (const f of d.time ? [0, 0.3, 0.7, 1] : [0]) put(d.tell!(p, f * (d.time?.max ?? 0), s), {s, p, f});
  } else if (spec.family === 'CURVE_LAB') {
    const d = spec.data;
    for (const p of states(d.params)) {
      const [a, b] = typeof d.xRange === 'function' ? d.xRange(p) : d.xRange;
      for (let i = 0; i <= 20; i++) put(d.tell!(p, a + ((b - a) * i) / 20), {p, i});
    }
  } else if (spec.family === 'FEEDBACK_SYSTEM') {
    const d = spec.data;
    for (const p of states(d.params, d.toggles)) {
      const on = Object.fromEntries(d.toggles.map((q) => [q.key, p[q.key] === 1]));
      const series = d.simulate(p, on);
      for (let i = 0; i < series.length; i += 5) put(feedbackTell(d, series, i, on), {p, i});
    }
  }
  return out;
}
// bài ở phòng /lab không dựng trên bảng nên không có lời ở đây
const ids = Object.keys(PRESETS).filter((id) => !isLabTemplate(id) && ['SCENE_LAB', 'CURVE_LAB', 'FEEDBACK_SYSTEM'].includes(PRESETS[id].family));

describe('lời "Đang diễn ra" cho học sinh khiếm thị', () => {
  it.each(ids)('%s: có lời ở mọi trạng thái, đổi theo thao tác, chỉ tả hiện tượng', (id) => {
    const words = said(id);
    expect(words.size, 'lời phải đổi khi thầy cô chỉnh').toBeGreaterThan(1);
    for (const [w, where] of words) {
      const at = `${where}\n${w}`;
      expect(w.trim().length, at).toBeGreaterThan(20);
      expect(w.length, at).toBeLessThanOrEqual(320);
      expect(w, at).not.toMatch(/undefined|NaN|null|Infinity|\[object|\?|→|≥|≤|  |\.\.|,\s*\./);
      expect(w, at).not.toMatch(/(^|[\s,.])(em|hãy|đoán|như hình|trên hình)(?=[\s,.])/i);
      expect(w, at).toMatch(/[.]$/);
    }
  });
});

it('cạnh a vừa chạm đường đáy (a = b·sin A) chỉ ra một tam giác', () => {
  expect(solveSSA(4, 8, 30)).toHaveLength(1);
  expect(solveSSA(5, 8, 30)).toHaveLength(2);
});

it('thay cặp làm mất mã kết thúc ở bộ ba cuối: không gọi là nhầm nghĩa', () => {
  const dna = 'TACAAAATT'; // mRNA AUG UUU UAA
  const read = (d: string) => translate(transcribe(d));
  const bad = mutate(dna, 'sub', 7, 'C');
  expect(classifyMutation(read(dna), read(bad), 'sub', false)).toContain('mất mã kết thúc');
});
