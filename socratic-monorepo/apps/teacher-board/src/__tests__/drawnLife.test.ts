import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {drawnScene, recognizeDrawn} from '../utils/drawn';
import {coulomb, fieldAt, resultant, turnsOf} from '../utils/drawn/sceneMany';
import {speechText} from '../utils/narrate';
import {DECOYS, sketchPad} from './drawnInk.fixture';
import {GRIDS, HILLS, MANY, MOLECULES, SUBJECT_OF, WEBS, byHand, lifeSign} from './lifeInk.fixture';

const SETS = {MOLECULES, HILLS, WEBS, GRIDS, MANY};
const each = Object.entries(SETS).flatMap(([g, set]) => Object.entries(set).map(([n, c]) => ({n, c, subject: SUBJECT_OF[g as keyof typeof SETS]})));

describe('Hóa, Sinh, nhiều lực, nhiều điện tích: vẽ thế nào thì dựng đúng thế ấy', () => {
  for (const {n, c, subject} of each)
    it(n, () => {
      let [neat, hand] = [0, 0];
      for (let s = 1; s <= 8; s++) {
        if (lifeSign(recognizeDrawn(c.draw(sketchPad(s)), {typed: c.typed, subject})[0]?.fig) === c.want) neat++;
        const w = byHand(c, s);
        if (lifeSign(recognizeDrawn(w.ink, {typed: w.typed, subject})[0]?.fig) === c.want) hand++;
      }
      expect(neat).toBeGreaterThanOrEqual(6);
      expect(hand).toBeGreaterThanOrEqual(4);
    });
  it('mọi hình: số hữu hạn, chữ trong khung, lời đọc sạch ở cả hai biên', () => {
    for (const {n, c, subject} of each) {
      const d = drawnScene(recognizeDrawn(c.draw(sketchPad(3)), {typed: c.typed, subject})[0].fig);
      const [W, H] = d.viewBox;
      const [p0, s0] = [initialP(d), initialS(d)];
      const runs = [[p0, s0], ...(d.sliders ?? []).flatMap((q) => [q.min, q.max].map((v) => [{...p0, [q.key]: v}, s0])), ...(d.toggles ?? []).map((q) => [{...p0, [q.key]: q.value ? 0 : 1}, s0]), ...(d.choices ?? []).flatMap((q) => q.options.slice(0, 5).map(([v]) => [p0, {...s0, [q.key]: v}]))] as [typeof p0, typeof s0][];
      for (const [p, s] of runs)
        for (const t of [0, 5]) {
          for (const sh of d.draw(p, t, s)) {
            for (const [k, v] of Object.entries(sh)) if (typeof v === 'number') expect(Number.isFinite(v), `${n} ${sh.t}.${k}`).toBe(true);
            if (sh.t === 'path') expect(sh.d, n).not.toMatch(/NaN|Infinity|undefined/);
            if (sh.t === 'text') expect(sh.x >= 0 && sh.x <= W && sh.y > 0 && sh.y < H, `${n} "${sh.s}" ${sh.x},${sh.y}`).toBe(true);
          }
          for (const r of d.readouts!) {
            const v = r.value(p, t, s);
            expect(v, `${n} ${r.label}`).not.toMatch(/NaN|Infinity|undefined/);
            expect(speechText(`${r.label}: ${v}`), n).not.toMatch(/[₀-₉²ᴬᴮᵃ→]/);
          }
        }
      expect(d.grip, n).toBeTruthy();
    }
  });
  it('hình mồi (chữ, hình học, bảng) không bị nhận thành hình mới', () => {
    for (const [n, f] of Object.entries(DECOYS))
      for (let s = 1; s <= 4; s++) {
        const hit = recognizeDrawn(f(s))[0];
        expect(hit?.sure && ['mole', 'web', 'field', 'sum', 'steps', 'cross'].includes(hit.fig.kind), `${n} ${s} ${hit?.fig.kind}`).toBeFalsy();
      }
  });
  it('số tính tay', () => {
    // ba điện tích 3 µC ở đỉnh tam giác đều cạnh 10 cm: mỗi lực 8,1 N, hợp lực 8,1√3
    const at: [number, number][] = [[0, 0], [10, 0], [5, -5 * Math.sqrt(3)]];
    const [a, b] = [coulomb([3, 3, 3], at, 0, 1), coulomb([3, 3, 3], at, 0, 2)];
    expect(Math.hypot(...a)).toBeCloseTo(8.1, 6);
    expect(Math.hypot(a[0] + b[0], a[1] + b[1])).toBeCloseTo(8.1 * Math.sqrt(3), 6);
    expect(fieldAt([3, 3, 3], at, 5, (-5 * Math.sqrt(3)) / 3).e).toBeLessThan(1e-3);
    expect(fieldAt([2], [[0, 0]], 3, 0)).toMatchObject({e: 2e7, v: 6e5});
    expect(Math.hypot(...resultant({F1: 3, a1: 0, F2: 4, a2: 90, F3: 5, a3: 180 + (Math.atan2(4, 3) * 180) / Math.PI}, 3))).toBeLessThan(1e-9);
    expect(turnsOf([0.3, 0.6, 0.9, 0.6, 0.5, 0.7, 0.8, 0.2].map((v, i) => [i / 7, v]))).toEqual([0, 2, 4, 6, 7]);
  });
});
