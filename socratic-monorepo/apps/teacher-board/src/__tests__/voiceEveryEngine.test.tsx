/**
 * Mọi mô hình không phải preset (engine tự vẽ điều khiển, hình dựng từ đề, mạch điện): ấn nói là chỉnh được.
 * Hai tầng: (1) đầu nối `liveModel` đổi được từng điều khiển đang thấy; (2) câu nói tự nhiên đi qua `voiceOrders` ra đúng điều khiển đó.
 */
import React from 'react';
import {act, cleanup, render} from '@testing-library/react';
import {afterEach, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {preloadEngines} from '../engines/lazyEngines';
import {ADVANCED_TEMPLATES} from '../utils/advancedStemModels';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {makeCircuitBlueprint} from '../utils/circuit/scene';
import {DRAWN_IDS, makeDrawnBlueprint, recognizeDrawn} from '../utils/drawn';
import {LEGACY_BLUEPRINTS} from '../utils/legacyBlueprints';
import {liveDo, liveFind, liveRun, liveState, useLiveTurn, type LiveControl, type ModelAct} from '../utils/liveModel';
import {PRESETS} from '../utils/presets';
import {problemModel} from '../utils/problem';
import {trialBlueprint} from '../utils/trialModel';
import {voiceOrders} from '../utils/voice/modelVoice';
import {CASES, pen} from './circuitInk.fixture';
import * as D from './drawnInk.fixture';
import {CHEM_LIFE, ELECTRIC, MECHANICS} from './problems.fixture';
import {GENETICS} from './problemsGene.fixture';
import {REAL} from './problemsReal.fixture';

beforeAll(preloadEngines);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const OWN = ['MATH_GRAPH', 'MATH_LINEAR_PROGRAMMING', 'MATH_COBWEB_CHAOS', 'MATH_STAT_BOXPLOT', 'MATH_VARIATION_TABLE', 'PHYS_GAS_STATE_PV', 'PHYS_DOUBLE_PENDULUM', 'PHYS_CORIOLIS_FORCE', 'PHYS_FRAUNHOFER_DIFF', 'PHYS_OPTICS_LENS', 'CHEM_MOLECULE_3D', 'CHEM_LE_CHATELIER_GAS', 'CHEM_GALVANIC_DANIELL', 'CHEM_REACTION_LAB', 'BIO_HEART_CYCLE', 'BIO_PUNNETT_SQUARE', 'BIO_HARDY_WEINBERG', 'BIO_STOMATA_GAS', 'BIO_OSMOSIS_CELL', 'BIO_OPERON_LAC', ...Object.keys(ADVANCED_TEMPLATES), ...Object.keys(LEGACY_BLUEPRINTS)];

const circuit = (name: string) => makeCircuitBlueprint(recognizeCircuit(CASES[name][0](pen(3)))!.circuit);
function blueprints(): Map<string, any> {
  const bps = new Map<string, any>();
  for (const id of OWN) if (!PRESETS[id]) bps.set(id, trialBlueprint(id));
  for (const g of [D.MECH, D.COILS, D.OPTICS, D.GRAPHS, D.CHEM, D.BIO, D.MORE])
    for (const make of Object.values(g)) {
      const r = recognizeDrawn(make(3))[0];
      if (r && !bps.has(`DRAWN_${r.fig.kind.toUpperCase()}`)) bps.set(`DRAWN_${r.fig.kind.toUpperCase()}`, makeDrawnBlueprint(r.fig));
    }
  for (const {say} of [...MECHANICS, ...ELECTRIC, ...CHEM_LIFE, ...GENETICS, ...Object.values(REAL).flat()]) {
    const bp = problemModel(say)?.bp;
    if (bp && !PRESETS[bp.templateId] && !bps.has(bp.templateId)) bps.set(bp.templateId, bp);
  }
  for (const name of ['nguồn + 2 điện trở nối tiếp, dây từng đoạn', 'hai đèn song song, nhánh dọc', 'khóa K mở, ampe kế, vôn kế đo hai đầu đèn', 'tụ song song với điện trở', 'biến trở có mũi tên chéo', 'không nguồn, hai đầu A B']) {
    const r = recognizeCircuit(CASES[name][0](pen(3)));
    if (r) bps.set(`CIRCUIT ${name}`, makeCircuitBlueprint(r.circuit));
  }
  return bps;
}

const wait = () => act(async () => void (await new Promise((r) => setTimeout(r, 5))));
async function open(bp: any) {
  const view = render(<SimulationWidget blueprint={bp} />);
  await wait();
  return view;
}
const ctl = (key: string) => liveState()!.controls.find((c) => c.key === key)!;
const run = async (acts: ModelAct[]) => {
  await act(async () => void (await liveRun(acts)));
  await wait();
};
const orders = (say: string) => voiceOrders(say, liveState(), liveFind);
const say = async (text: string) => {
  const o = orders(text);
  if (o && 'acts' in o) await run(o.acts);
  return o;
};

/** giá trị khác giá trị đang có, để thấy đổi thật; null = nhóm nút bấm một lần, không giữ trạng thái */
const other = (c: LiveControl): number | string | null => {
  if (c.kind === 'toggle') return Number(c.value) ? 0 : 1;
  if (c.kind === 'choice') return c.value === '' ? null : c.options!.filter(([k]) => k !== c.value).pop()?.[0] ?? null;
  const [lo, hi] = [c.min ?? Number(c.value) - 1, c.max ?? Number(c.value) + 1];
  return Number(c.value) > (lo + hi) / 2 ? lo : hi;
};
const sentence = (c: LiveControl): string => {
  if (c.kind === 'toggle') return `${Number(c.value) ? 'tắt' : 'bật'} ${c.label}`;
  if (c.kind === 'choice') return `chọn ${c.options!.find(([k]) => k === other(c))?.[1] ?? c.options![0][1]}`;
  return `${other(c) === (c.max ?? Infinity) || c.max === undefined ? 'tăng' : 'giảm'} ${c.label}`;
};

/**
 * Chỗ `modelVoice.ts` chưa hiểu khi nói đúng nhãn (mã mô hình|khóa điều khiển → vì sao). Đầu nối vẫn đổi được (bài kiểm tầng 1).
 */
const TWO = 'hai ô chọn cùng danh sách: chỉ nói tên chất thì không biết đổi bên nào';
const NOT_UNDERSTOOD: Record<string, string> = {
  'CHEM_GALVANIC_DANIELL|daniell-anode': TWO,
  'CHEM_GALVANIC_DANIELL|daniell-cathode': TWO,
  'DRAWN_GALVANIC|L': TWO,
  'DRAWN_GALVANIC|R': TWO,
  'DRAWN_CROSS|p1': TWO,
  'DRAWN_CROSS|p2': TWO,
  ...Object.fromEntries(['LINKAGE', 'POLYGENE', 'POLY'].flatMap((k) => ['p1', 'p2'].map((q) => [`DRAWN_${k}|${q}`, TWO]))),
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`DRAWN_PAIRS|w${i}`, 'AA, Aa, aa đọc lên như nhau, máy không phân biệt được'])),
};

/** cảnh đang chạy vẽ một khung lâu hơn 16 ms trong jsdom thì `act` chờ mãi không dứt: cho khung hình thưa ra */
const slowFrames = () => void vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 120));

describe('mọi mô hình ngoài preset', () => {
  beforeEach(slowFrames);
  const bps = blueprints();
  it('đủ các hình dựng từ đề, trừ loại không có dữ liệu mẫu', () => {
    expect(DRAWN_IDS.filter((id) => !bps.has(id)).length).toBeLessThanOrEqual(5);
  });

  // mỗi mô hình một bài: máy chậm thì không dồn thời gian, một mô hình hỏng không kéo theo bài khác
  it.each([...bps])('%s: điều khiển nào cũng có nhãn đọc được, không trùng khóa, và đổi được thật', async (id, bp) => {
    const bad: string[] = [];
    await open(bp);
    const keys = liveState()!.controls.map((c) => c.key);
    if (new Set(keys).size !== keys.length) bad.push(`${id}: trùng khóa`);
    for (const key of keys) {
      const c = liveState()!.controls.find((x) => x.key === key);
      if (!c) continue; // đổi lựa chọn trước đó làm điều khiển này ẩn đi
      if (!/\p{L}/u.test(c.label) || c.label === c.key) bad.push(`${id}|${key}: nhãn «${c.label}»`);
      const v = other(c);
      if (v === null || key === 'view' || key === 'daniell-anode') continue; // hai điện cực không được trùng kim loại; // jsdom không có WebGL: cảnh 3D báo hỏng rồi tự về 2D
      await run([{do: 'set', key, value: v}]);
      const now = liveState()!.controls.find((x) => x.key === key);
      if (now && String(now.value) === String(c.value)) bad.push(`${id}|${key}: đặt ${v} mà vẫn ${c.value}`);
    }
    expect(bad).toEqual([]);
  }, 60000);

  let ok = 0;
  it.each([...bps])('%s: nói đúng tên điều khiển thì ra đúng khóa', async (id, bp) => {
    const bad: string[] = [];
    await open(bp);
    for (const c of liveState()!.controls) {
      if (c.kind === 'choice' && !c.options!.some(([k]) => k !== c.value)) continue;
      const o = orders(sentence(c));
      const hit = !!o && 'acts' in o && o.acts.some((a) => a.do === 'set' && a.key === c.key);
      if (hit) ok++;
      else if (!NOT_UNDERSTOOD[`${id}|${c.key}`]) bad.push(`${id}|${c.key}: «${sentence(c)}» → ${JSON.stringify(o)}`);
    }
    expect(bad).toEqual([]);
  }, 60000);
  it('số điều khiển đã gọi bằng lời đủ nhiều', () => expect(ok).toBeGreaterThan(200));
});

describe('mạch điện và hình dựng từ đề', () => {
  beforeEach(slowFrames);
  it('thanh trượt của linh kiện chưa chọn vẫn gọi được, đặt nó thì chuyển "Đang xem"', async () => {
    await open(circuit('nguồn + 2 điện trở nối tiếp, dây từng đoạn'));
    const r1 = liveState()!.controls.find((c) => c.label === 'R₁')!;
    const r2 = liveState()!.controls.find((c) => c.label === 'R₂')!;
    const hidden = ctl('sel').value === r1.key.split('_')[0] ? r2 : r1;
    await run([{do: 'set', key: hidden.key, value: 33}]);
    expect(ctl(hidden.key).value).toBe(33);
    expect(ctl('sel').value).toBe(hidden.key.split('_')[0]);
    await say('tăng R1 lên 40 ôm');
    expect(ctl(r1.key).value).toBe(40);
  });

  it('khóa và nguồn có tên gọi được', async () => {
    await open(circuit('khóa K mở, ampe kế, vôn kế đo hai đầu đèn'));
    const labels = liveState()!.controls.map((c) => c.label);
    expect(labels.some((l) => l.startsWith('Nguồn, '))).toBe(true);
    const k = liveState()!.controls.find((c) => c.label === 'Khóa K')!;
    await say('đóng khóa K');
    expect(ctl(k.key).value).toBe('1');
    await say('mở khóa');
    expect(ctl(k.key).value).toBe('0');
    const e = liveState()!.controls.find((c) => c.label.startsWith('Nguồn, '))!;
    await say('nguồn 9 vôn');
    expect(ctl(e.key).value).toBe(9);
  });
});

describe('xoay, dời, phóng', () => {
  const still = () => vi.stubGlobal('matchMedia', (q: string) => ({matches: /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {}}));

  it.each([
    ['CHEM_MOLECULE_3D', 'CHEM_MOLECULE_3D'],
    ['mặt cầu Oxyz', 'MATH_3D_OXYZ'],
  ])('%s xoay được', async (_, id) => {
    still();
    const view = await open(trialBlueprint(id));
    expect(liveState()!.canTurn).toBe(true);
    const picture = () => view.getByTestId('engine-canvas-container').querySelector('svg')!.innerHTML;
    const before = picture();
    await act(async () => void expect(liveDo({do: 'turn', yaw: 0.8, pitch: 0}).say).toBe('Đã xoay mô hình sang phải.'));
    expect(picture()).not.toBe(before);
  });

  it('hình phẳng thì nói rõ là không xoay được', async () => {
    await open(trialBlueprint('MATH_GRAPH'));
    expect(liveState()!.canTurn).toBe(false);
    expect(liveDo({do: 'turn', yaw: 1, pitch: 0})).toMatchObject({ok: false});
    expect(liveDo({do: 'zoom', k: 2})).toMatchObject({ok: false});
    expect(liveDo({do: 'move', dx: 0, dy: -50})).toMatchObject({ok: false});
  });

  it('xoay mượt cộng đủ góc; khung chỉ khai dời / phóng không tự thành một mô hình', async () => {
    let yaw = 0;
    let steps = 0;
    const Box: React.FC = () => {
      useLiveTurn((y) => ((yaw += y), steps++));
      return null;
    };
    render(<Box />);
    expect(liveState()).toBeNull();
    await act(async () => {
      liveDo({do: 'turn', yaw: 1, pitch: 0});
      await new Promise((r) => setTimeout(r, 900));
    });
    expect(yaw).toBeCloseTo(1, 6);
    expect(steps).toBeGreaterThan(3);
  });

  it('gas, con lắc kép: chạy và dừng', async () => {
    for (const id of ['PHYS_GAS_STATE_PV', 'PHYS_DOUBLE_PENDULUM']) {
      const view = await open(trialBlueprint(id));
      const btn = view.getByTestId('engine-canvas-container').querySelector('[data-live="run"]')!;
      expect(liveState()!.canRun).toBe(true);
      await run([{do: 'run', on: false}]);
      expect(btn.getAttribute('data-on')).toBe('false');
      await run([{do: 'run', on: true}]);
      expect(btn.getAttribute('data-on')).toBe('true');
      cleanup();
    }
  });
});
