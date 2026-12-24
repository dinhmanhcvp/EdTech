import {describe, expect, it} from 'vitest';
import {PRESETS} from '../utils/presets';
import {THEORIES, theoryOf} from '../utils/formulas';
import {KINDS} from '../utils/drawn';
import {fitControl, type LiveControl} from '../utils/liveModel';
import {effects, STORIES, storyOf} from '../utils/story';

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const board = Object.entries(PRESETS as Any).filter(([, d]) => ['CURVE_LAB', 'ANATOMY_FLOW', 'PROCESS_STEPS', 'FEEDBACK_SYSTEM', 'TRIAL_LAB', 'TABLE_LAB', 'SCENE_LAB'].includes(d.family) && !d.userModel);
const controlsOf = (d: Any): Map<string, LiveControl> =>
  new Map([
    ...(d.sliders ?? d.params ?? []).map((q: Any) => [q.key, {...q, kind: 'number'}]),
    ...(d.toggles ?? []).map((q: Any) => [q.key, {...q, kind: 'toggle'}]),
    ...(d.choices ?? []).map((q: Any) => [q.key, {...q, kind: 'choice'}]),
    ...(d.steps ? [['step', {key: 'step', kind: 'choice', options: d.steps.map((x: Any, i: number) => [String(i + 1), x.title])}]] : []),
  ] as [string, LiveControl][]);
const terms = (id: string) => Object.entries((THEORIES as Any)[id]?.terms ?? {}).filter(([, q]) => (q as Any).hl.length).map(([k]) => k);

describe('kho lời mô tả và câu hỏi gợi mở', () => {
  it('mô hình nào trên bảng cũng có: preset, bộ dựng riêng, hình vẽ tay, mạch điện', () => {
    const ids = [...board.map(([id]) => id), ...Object.keys(THEORIES).filter((id) => id.startsWith('ENGINE_') || /^PHYS_(PROJECTILE|PENDULUM|OPTICS_LENS|INCLINED|RIPPLE_TANK|RLC_PHASOR)$/.test(id)), 'PHYS_CIRCUIT_SKETCH', 'CHEM_BALANCE_SCALE', 'CHEM_SN2_MECHANISM', ];
    expect(ids.filter((id) => !storyOf(id))).toEqual([]);
    expect(Object.entries(KINDS).filter(([k, d]) => !storyOf(`DRAWN_${k.toUpperCase()}`) && !(d.as && storyOf(d.as)))).toEqual([]);
  });
  it('mỗi mô hình đủ ba phần lời và ba câu hỏi, mỗi câu có gợi ý và ý cốt lõi; gợi ý không lộ đáp án', () => {
    const bad: string[] = [];
    for (const [id, s] of Object.entries(STORIES)) {
      if (s.see.length < 40 || s.happen.length < 40 || s.feel.length < 30) bad.push(`${id}: lời ngắn`);
      if (s.asks.length < 3) bad.push(`${id}: ${s.asks.length} câu hỏi`);
      for (const a of s.asks) {
        if (!a.q || !a.hint) bad.push(`${id}: thiếu gợi ý "${a.q}"`);
        if (a.key && a.key.length > 6 && a.hint.toLowerCase().includes(a.key.toLowerCase())) bad.push(`${id}: gợi ý lộ đáp án "${a.key}"`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('việc làm trên hình của preset đều có thật: đúng khóa, đúng khoảng, đúng lựa chọn, đúng bộ phận', () => {
    const bad: string[] = [];
    for (const [id, d] of board) {
      const cs = controlsOf(d.data);
      const parts = new Set([...terms(id), ...(d.data.parts ?? []).map((x: Any) => x.id)]);
      for (const a of storyOf(id)!.asks.flatMap((x) => x.show)) {
        if (a.do === 'mark' && !parts.has(a.part)) bad.push(`${id}: @${a.part}`);
        if (a.do === 'set') {
          const c = cs.get(a.key);
          const v = c && fitControl(c, a.value);
          if (!c || v === null || (c.kind === 'number' && v !== a.value)) bad.push(`${id}: ${a.key}=${a.value}`);
        }
        if (a.do === 'run' && !d.data.time && !d.data.steps && d.family !== 'TRIAL_LAB') bad.push(`${id}: chạy`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('bộ phận nêu trong câu hỏi của bộ dựng riêng đều có trong lý thuyết', () => {
    const bad = Object.keys(STORIES).filter((id) => id.startsWith('ENGINE_') && id !== 'ENGINE_GEOMETRY').flatMap((id) => storyOf(id)!.asks.flatMap((x) => x.show).filter((a) => a.do === 'mark' && !terms(id).includes(a.part)).map((a) => `${id}: ${JSON.stringify(a)}`));
    expect(bad).toEqual([]);
  });
});

it('hình vẽ tay nào cũng có khung Lý thuyết', () => {
  expect(Object.entries(KINDS).filter(([k, d]) => !theoryOf(d.as ?? `DRAWN_${k.toUpperCase()}`)).map(([k]) => k)).toEqual([]);
});

it('câu "tăng … thì …" tính từ mô hình: đúng chiều, tách đại lượng ghép, bỏ qua số không đổi', () => {
  const c: LiveControl = {key: 'R', label: 'Điện trở', kind: 'number', value: 10, min: 1, max: 19, step: 1};
  const [say] = effects([c], {R: 10}, (p) => [['Dòng điện · Công suất', `${(12 / p.R).toFixed(2).replace('.', ',')} A · ${(144 / p.R).toFixed(1).replace('.', ',')} W`], ['Suất điện động', '12 V'], ['Đỉnh', String(Math.round(100 - (p.R - 10) ** 2))]]);
  expect(say).toBe('Tăng điện trở thì dòng điện, công suất giảm; đỉnh tăng rồi giảm; còn suất điện động không đổi.');
});
