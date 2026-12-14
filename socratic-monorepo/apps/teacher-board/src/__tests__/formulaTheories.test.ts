import {describe, it, expect} from 'vitest';
import katex from 'katex';
import {PRESETS} from '../utils/presets';
import {THEORIES, valueOf} from '../utils/formulas';
import type {FCtx} from '../utils/formulas';
import {initialP, initialS} from '../engines/families/Controls';
import type {ChartMark, TrialMark} from '../utils/formulas';
import {ENGINE_CTX as CTX1} from '../utils/formulas/engines1';
import {ENGINE_GRAPH_CTX, ENGINE_RIEMANN_CTX, ENGINE_GEOMETRY_CTX, ENGINE_MATHPLOT_CTX} from '../utils/formulas/engines2';
import {ENGINE16_CTX as CTX16} from '../utils/formulas/engines16';
import {ENGINE17_CTX} from '../utils/formulas/engines17';
import {ENGINE18_THEORIES} from '../utils/formulas/engines18';
const ENGINE16_CTX = {...CTX16, ...ENGINE17_CTX};
import {ENGINE15_CTX} from '../utils/formulas/engines15';
import {ENGINE14_CTX} from '../utils/formulas/engines14';
import {ENGINE13_CTX} from '../utils/formulas/engines13';
import {ENGINE12_CTX} from '../utils/formulas/engines12';
import {ENGINE11_CTX} from '../utils/formulas/engines11';
import {ENGINE10_CTX} from '../utils/formulas/engines10';
import {ENGINE9_CTX} from '../utils/formulas/engines9';
import {ENGINE8_CTX} from '../utils/formulas/engines8';
import {ENGINE7_CTX} from '../utils/formulas/engines7';
import {ENGINE6_CTX} from '../utils/formulas/engines6';
import {ENGINE5_CTX} from '../utils/formulas/engines5';
import {ENGINE4_CTX} from '../utils/formulas/engines4';
import {ENGINE3_CTX} from '../utils/formulas/engines3';
const ENGINE_CTX: Record<string, FCtx[]> = {...CTX1, ...ENGINE3_CTX, ...ENGINE4_CTX, ...ENGINE5_CTX, ...ENGINE6_CTX, ...ENGINE7_CTX, ...ENGINE8_CTX, ...ENGINE9_CTX, ...ENGINE10_CTX, ...ENGINE11_CTX, ...ENGINE12_CTX, ...ENGINE13_CTX, ...ENGINE14_CTX, ...ENGINE15_CTX};
import {EXEMPT_THEORY, PENDING_THEORY} from '../utils/formulas/exempt';

/**
 * Mọi bộ công thức ("Lý thuyết"): LaTeX dựng được, đại lượng và đối tượng làm nổi khớp nhau, giá trị số hữu hạn, hình làm nổi
 * không rỗng và nằm trong khung ở mọi vị trí thanh trượt (mặc định, nhỏ nhất, lớn nhất).
 */
const FAMILIES = new Set(['SCENE_LAB', 'CURVE_LAB', 'FEEDBACK_SYSTEM', 'TRIAL_LAB']);
const ids = (tex: string) => Array.from(tex.matchAll(/\\htmlData\{ft=(\w+)\}/g)).map((m) => m[1]);

describe('công thức: cấu trúc', () => {
  it('mọi mô hình họ SCENE/CURVE/FEEDBACK/TRIAL có công thức hoặc có lí do miễn', () => {
    const missing = Object.entries(PRESETS)
      .filter(([id, s]) => FAMILIES.has(s.family) && !THEORIES[id] && !EXEMPT_THEORY[id] && !PENDING_THEORY.includes(id))
      .map(([id]) => id);
    expect(missing).toEqual([]);
    for (const id of PENDING_THEORY) {
      expect(PRESETS[id], `${id} không có trong PRESETS`).toBeDefined();
      expect(THEORIES[id], `${id} đã có công thức: xóa khỏi PENDING_THEORY`).toBeUndefined();
    }
    for (const id of Object.keys(EXEMPT_THEORY)) {
      expect(THEORIES[id], `${id} vừa miễn vừa có công thức`).toBeUndefined();
      expect(EXEMPT_THEORY[id].length).toBeGreaterThan(15);
    }
  });

  for (const [id, th] of Object.entries(THEORIES)) {
    it(`${id}: LaTeX hợp lệ, đại lượng khớp, đối tượng làm nổi khớp`, () => {
      expect(th.lines.length).toBeGreaterThan(0);
      const used = new Set<string>();
      for (const l of th.lines) {
        expect(() => katex.renderToString(l.tex, {throwOnError: true, strict: 'ignore', output: 'html', trust: (c) => c.command === '\\htmlData'})).not.toThrow();
        ids(l.tex).forEach((q) => used.add(q));
      }
      expect([...used].filter((q) => !th.terms[q]), 'đại lượng trong công thức chưa khai báo').toEqual([]);
      expect(Object.keys(th.terms).filter((q) => !used.has(q)), 'đại lượng khai báo mà không có trong công thức').toEqual([]);
      const marksUsed = new Set<string>();
      for (const [k, term] of Object.entries(th.terms)) {
        expect(term.name.length, `${k}.name`).toBeGreaterThan(2);
        expect(term.say.length, `${k}.say`).toBeGreaterThan(30);
        for (const h of term.hl) {
          expect(th.marks[h], `${k} → ${h}`).toBeTypeOf('function');
          marksUsed.add(h);
        }
      }
      expect(Object.keys(th.marks).filter((m) => !marksUsed.has(m)), 'đối tượng làm nổi không đại lượng nào dùng').toEqual([]);
    });
  }
});

/** các bộ giá trị thanh trượt cần thử: mặc định, mọi thanh nhỏ nhất, mọi thanh lớn nhất */
function paramSets(sliders: {key: string; min: number; max: number; value: number}[], base: Record<string, number>): Record<string, number>[] {
  return [base, {...base, ...Object.fromEntries(sliders.map((q) => [q.key, q.min]))}, {...base, ...Object.fromEntries(sliders.map((q) => [q.key, q.max]))}];
}
const finiteShape = (sh: Record<string, unknown>) => Object.values(sh).every((v) => typeof v !== 'number' || Number.isFinite(v));

describe('công thức: SCENE_LAB', () => {
  for (const [id, spec] of Object.entries(PRESETS)) {
    const th = THEORIES[id];
    if (!th || spec.family !== 'SCENE_LAB') continue;
    it(`${id}: giá trị và hình làm nổi hợp lệ`, () => {
      const d = spec.data as import('../utils/presets/types').SceneData;
      const [vw, vh] = d.viewBox;
      // mọi chế độ của ô chọn (mỗi ô một lần, các ô khác để mặc định); hình làm nổi chỉ cần có ở ít nhất một chế độ
      const s0 = initialS(d);
      const sets = [s0, ...(d.choices ?? []).flatMap((q) => q.options.map(([v]) => ({...s0, [q.key]: v})))];
      const seen = new Set<string>();
      for (const s of sets) {
        for (const p of paramSets(d.sliders ?? [], initialP(d))) {
          for (const tm of [0, (d.time?.max ?? 0) * 0.5]) {
            const shapes = d.draw(p, tm, s);
            const c: FCtx = {p, s, t: tm, shapes};
            for (const [k, term] of Object.entries(th.terms)) {
              const v = valueOf(term, c);
              if (term.val && v) expect(typeof v.n === 'number' ? Number.isFinite(v.n) : true, `${id}.${k} giá trị`).toBe(true);
            }
            for (const [m, fn] of Object.entries(th.marks)) {
              const out = fn(c) as Record<string, unknown>[];
              if (out.length) seen.add(m);
              for (const sh of out) expect(finiteShape(sh), `${id}.${m} có số không hữu hạn`).toBe(true);
              const xs = out.flatMap((sh) => [(sh as {x?: number}).x, (sh as {x1?: number}).x1, (sh as {x2?: number}).x2, (sh as {cx?: number}).cx].filter((q): q is number => typeof q === 'number'));
              expect(xs.every((x) => x > -vw * 0.5 && x < vw * 1.5), `${id}.${m} ra khỏi khung`).toBe(true);
            }
          }
        }
      }
      expect(Object.keys(th.marks).filter((m) => !seen.has(m)), `${id}: đối tượng luôn rỗng`).toEqual([]);
    });
  }
});

describe('công thức: CURVE_LAB', () => {
  for (const [id, spec] of Object.entries(PRESETS)) {
    const th = THEORIES[id];
    if (!th || spec.family !== 'CURVE_LAB') continue;
    it(`${id}: giá trị và hình làm nổi hợp lệ`, () => {
      const d = spec.data as import('../utils/presets/types').CurveData;
      const base = Object.fromEntries(d.params.map((q) => [q.key, q.value]));
      for (const p of paramSets(d.params, base)) {
        const [x0, x1] = typeof d.xRange === 'function' ? d.xRange(p) : d.xRange;
        for (const f of [0.1, 0.5, 0.9]) {
          const c: FCtx = {p, s: {}, t: x0 + f * (x1 - x0)};
          for (const [k, term] of Object.entries(th.terms)) {
            const v = valueOf(term, c);
            if (term.val && v && typeof v.n === 'number') expect(Number.isFinite(v.n), `${id}.${k}`).toBe(true);
          }
          for (const [m, fn] of Object.entries(th.marks)) {
            const out = fn(c) as ChartMark[];
            expect(out.length, `${id}.${m} rỗng`).toBeGreaterThan(0);
            for (const mk of out) {
              expect(finiteShape(mk as never), `${id}.${m}`).toBe(true);
              if (mk.k === 'curve' || mk.k === 'area') expect(d.curves.some((q) => q.id === mk.id), `${id}.${m}: đường ${mk.id} không có`).toBe(true);
            }
          }
        }
      }
    });
  }
});

describe('công thức: FEEDBACK_SYSTEM và TRIAL_LAB', () => {
  for (const [id, spec] of Object.entries(PRESETS)) {
    const th = THEORIES[id];
    if (!th || (spec.family !== 'FEEDBACK_SYSTEM' && spec.family !== 'TRIAL_LAB')) continue;
    it(`${id}: giá trị và hình làm nổi hợp lệ`, () => {
      if (spec.family === 'FEEDBACK_SYSTEM') {
        const d = spec.data as import('../utils/presets/types').FeedbackData;
        const base = Object.fromEntries(d.params.map((q) => [q.key, q.value]));
        const s = Object.fromEntries(d.toggles.map((q) => [q.key, q.value ? '1' : '0']));
        for (const p of paramSets(d.params, base)) {
          for (const tm of [0, d.eventAt, d.tMax / 2, d.tMax]) {
            const c: FCtx = {p, s, t: tm};
            for (const [k, term] of Object.entries(th.terms)) {
              const v = valueOf(term, c);
              if (term.val && v && typeof v.n === 'number') expect(Number.isFinite(v.n), `${id}.${k}`).toBe(true);
            }
            for (const [m, fn] of Object.entries(th.marks)) {
              const out = fn(c) as ChartMark[];
              expect(out.length, `${id}.${m} rỗng`).toBeGreaterThan(0);
              for (const mk of out) expect(finiteShape(mk as never), `${id}.${m}`).toBe(true);
            }
          }
        }
      } else {
        const d = spec.data as import('../utils/presets/types').TrialData;
        const s = initialS(d);
        for (const p of paramSets(d.sliders ?? [], initialP(d))) {
          for (const n of [0, 50, 5000]) {
            const c: FCtx = {p, s, t: n};
            const nOut = d.outcomes(p, s).length;
            for (const [k, term] of Object.entries(th.terms)) {
              const v = valueOf(term, c);
              if (term.val && v && typeof v.n === 'number') expect(Number.isFinite(v.n), `${id}.${k}`).toBe(true);
            }
            for (const [m, fn] of Object.entries(th.marks)) {
              const out = fn(c) as TrialMark[];
              expect(out.length, `${id}.${m} rỗng`).toBeGreaterThan(0);
              for (const mk of out) if ('i' in mk) expect(mk.i >= 0 && mk.i < nOut, `${id}.${m}: chỉ số ${mk.i}`).toBe(true);
            }
          }
        }
      }
    });
  }
});

describe('công thức: engine lõi vẽ canvas', () => {
  const noop = new Proxy({}, {get: (_t, k) => (k === 'measureText' ? () => ({width: 40}) : () => undefined), set: () => true}) as unknown as CanvasRenderingContext2D;
  for (const [id, th] of Object.entries(THEORIES)) {
    if (PRESETS[id] || ENGINE_CTX[id] || id === 'ENGINE_GRAPH' || id === 'ENGINE_RIEMANN' || id === 'ENGINE_GEOMETRY' || id === 'ENGINE_MATHPLOT' || id in ENGINE16_CTX) continue;
    it(`${id}: hình làm nổi chạy được trên canvas`, () => {
      const L = new Proxy({} as Record<string, number>, {get: (_t, k) => (k === 'a' ? 45 : 7)});
      for (const fn of Object.values(th.marks)) {
        const ms = fn({p: {}, s: {}, t: 0}) as ((g: CanvasRenderingContext2D, L: Record<string, number>) => void)[];
        expect(ms.length).toBeGreaterThan(0);
        for (const m of ms) expect(() => m(noop, L)).not.toThrow();
      }
    });
  }
});

describe('công thức: engine React có trạng thái riêng (SVG/DOM)', () => {
  for (const [id, ctxs] of Object.entries(ENGINE_CTX)) {
    it(`${id}: giá trị hữu hạn, hình làm nổi hợp lệ`, () => {
      const th = THEORIES[id];
      const seen = new Set<string>();
      for (const c of ctxs) {
        for (const term of Object.values(th.terms)) {
          const v = valueOf(term, c);
          if (term.val && v && typeof v.n === 'number') expect(Number.isFinite(v.n)).toBe(true);
        }
        for (const [m, fn] of Object.entries(th.marks)) {
          const out = fn(c) as Record<string, unknown>[];
          if (out.length) seen.add(m);
          for (const sh of out) expect(finiteShape(sh)).toBe(true);
        }
      }
      expect(Object.keys(th.marks).filter((m) => !seen.has(m))).toEqual([]);
    });
  }
});

describe.each([['ENGINE_GRAPH', ENGINE_GRAPH_CTX], ['ENGINE_RIEMANN', ENGINE_RIEMANN_CTX], ['ENGINE_GEOMETRY', ENGINE_GEOMETRY_CTX], ['ENGINE_MATHPLOT', ENGINE_MATHPLOT_CTX], ...Object.entries(ENGINE16_CTX)] as const)('công thức: %s (canvas, chạy trên canvas giả)', (id, CTXS) => {
  const noop = new Proxy({}, {get: (_t, k) => (k === 'measureText' ? () => ({width: 40}) : () => undefined), set: () => true}) as unknown as CanvasRenderingContext2D;
  it('giá trị hữu hạn, hình làm nổi chạy được và có ở ít nhất một trạng thái', () => {
    const th = THEORIES[id];
    const seen = new Set<string>();
    for (const c of CTXS) {
      for (const term of Object.values(th.terms)) {
        const v = valueOf(term, c);
        if (v && typeof v.n === 'number') expect(Number.isFinite(v.n)).toBe(true);
      }
      for (const [m, fn] of Object.entries(th.marks)) {
        const ms = fn(c) as ((g: CanvasRenderingContext2D, L: Record<string, number>) => void)[];
        if (ms.length) seen.add(m);
        for (const q of ms) expect(() => q(noop, {w: 600, h: 400, ox: 300, oy: 200, kx: 40, ky: -40, sc: 36, nF: 1, f0n: 3, f0fr: 1, f0x0: 1, f0y0: 1, f0x1: 50, f0y1: 5, f0x2: 20, f0y2: 60, ns: 3, sx0: 1, sy0: 1, sx1: 9, sy1: 2, sx2: 4, sy2: 8})).not.toThrow();
      }
    }
    expect(Object.keys(th.marks).filter((m) => !seen.has(m))).toEqual([]);
  });
});

describe('công thức: ANATOMY_FLOW, PROCESS_STEPS, TABLE_LAB (mã làm nổi phải có trong dữ liệu)', () => {
  for (const [id, th] of Object.entries(ENGINE18_THEORIES)) {
    it(`${id}: mọi mã bộ phận/vật/ô và bước đều có thật`, () => {
      const spec = PRESETS[id] as {family: string; data: any};
      expect(spec, `${id} không có trong PRESETS`).toBeDefined();
      const d = spec.data;
      const have = new Set<string>(spec.family === 'ANATOMY_FLOW' ? d.parts.map((x: {id: string}) => x.id) : spec.family === 'PROCESS_STEPS' ? d.items.map((x: {id: string}) => x.id) : d.cells.map((x: {id: string}) => x.id));
      for (const [k, fn] of Object.entries(th.marks)) {
        const out = fn({p: {}, s: {}, t: 0});
        expect(out.length, `${id}.${k} rỗng`).toBeGreaterThan(0);
        for (const mk of out) {
          expect(mk.ids.length).toBeGreaterThan(0);
          for (const q of mk.ids) expect(have.has(q), `${id}.${k}: không có "${q}"`).toBe(true);
          if (mk.step !== undefined) expect(mk.step >= 0 && mk.step < (d.steps?.length ?? 0), `${id}.${k}: bước ${mk.step}`).toBe(true);
        }
      }
    });
  }
});
