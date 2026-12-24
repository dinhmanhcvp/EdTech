import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {drawnScene, recognizeDrawn} from '../utils/drawn';
import type {RigFig} from '../utils/drawn/readRig';
import {speechText} from '../utils/narrate';
import {sketchPad} from './drawnInk.fixture';
import {asHand} from './handInk.fixture';
import {RIGS} from './rigInk.fixture';

/** dấu hiệu của hệ đọc được: vật ở đâu, ròng rọc nào động, hệ số từng dây, số lò xo, số lực */
const sign = (f?: unknown) => {
  const q = f as RigFig & {kind: string};
  if (!q?.rig) return q?.kind ?? 'không nhận';
  const r = q.rig;
  const where = r.movers.filter((m) => m.t === 'body').map((m) => (m.over !== undefined ? 'c' : m.on < 0 ? 't' : r.surfaces[m.on].flat ? 'b' : 'd')).sort((a, b) => 'dbct'.indexOf(a) - 'dbct'.indexOf(b));
  const list = (xs: string[]) => xs.sort().join(' ') || '–';
  return `${where.join(' ')} | ${list(q.wheels.map((w) => (w.by < 0 ? 'cố định' : 'động')))} | ${list(r.ropes.map((z) => z.c.map(([, c]) => Math.abs(Math.round(c * 10) / 10)).sort().join()))} | ${r.springs.length} lò xo${r.pushes.length ? ` ${r.pushes.length} lực` : ''}`;
};

describe('hệ vật, dây, ròng rọc, lò xo vẽ tay: đọc đúng cách nối, không theo mẫu có sẵn', () => {
  for (const [name, [draw, want]] of Object.entries(RIGS))
    it(name, () => {
      let [neat, again, hand] = [0, 0, 0];
      for (let s = 1; s <= 8; s++) {
        const d = recognizeDrawn(draw(sketchPad(s)))[0];
        if (sign(d?.fig) === want) {
          neat++;
          if (sign(recognizeDrawn(d.tidy.map((points) => ({points})))[0]?.fig) === want) again++;
        }
        if (sign(recognizeDrawn(asHand(s, () => draw(sketchPad(s))))[0]?.fig) === want) hand++;
      }
      expect(neat).toBeGreaterThanOrEqual(7);
      expect(again).toBeGreaterThanOrEqual(neat - 1);
      // nét tay giả lập rất ẩu: hình tám chi tiết đôi khi hở hộp, méo vòng nên phải vẽ lại
      expect(hand).toBeGreaterThanOrEqual(3);
    });

  it('mọi hệ: hình hữu hạn, trong khung, số đọc được, lời không còn kí hiệu lạ, chạy hết đường không vỡ', () => {
    for (const [name, [draw]] of Object.entries(RIGS)) {
      const d = drawnScene(recognizeDrawn(draw(sketchPad(3)))[0].fig);
      const p = {...initialP(d), f: 1};
      const s = initialS(d);
      const [W, H] = d.viewBox;
      for (const t of [0, 0.7, 3, 0.2])
        for (const sh of d.draw(p, t, s)) {
          for (const [k, v] of Object.entries(sh)) if (typeof v === 'number') expect(Number.isFinite(v), `${name} ${sh.t}.${k}`).toBe(true);
          if (sh.t === 'text') expect(sh.x > 0 && sh.x < W && sh.y > 0 && sh.y < H, `${name} t=${t}: "${sh.s}" ${sh.x},${sh.y}`).toBe(true);
        }
      for (const r of d.readouts!) {
        const v = r.value(p, 0.4, s);
        expect(v, `${name} ${r.label}`).not.toMatch(/NaN|Infinity|undefined/);
        expect(speechText(`${r.label}: ${v}`), name).not.toMatch(/[Ωµ∥₀-₉²]/);
      }
      expect(d.grip || !d.time, name).toBeTruthy();
    }
  });
  it('số ghi trên hình vào đúng vật; đổi góc dốc thì gia tốc đổi theo', () => {
    const [draw] = RIGS['dốc, ròng rọc ở đỉnh, vật treo'];
    const c = (t: string, x: number, y: number) => ({text: t, c: {x, y}});
    const q = recognizeDrawn(draw(sketchPad(2)), {typed: [c('m1 = 2 kg', 250, 250), c('3 kg', 570, 330), c('α = 30°', 140, 400), c('μ = 0,2', 300, 390)]})[0];
    expect(q.fig.num).toMatchObject({m1: 2, m2: 3, al0: 30, mu: 0.2});
    const d = drawnScene(q.fig);
    const p = initialP(d);
    const a = () => d.readouts!.find((r) => r.label.includes('m₂'))!;
    expect(a().value(p, 0, {})).toContain('a = 3,31 m/s²');
    expect(a().value({...p, al0: 60}, 0, {})).toContain('a = 2,14 m/s²');
  });
});
