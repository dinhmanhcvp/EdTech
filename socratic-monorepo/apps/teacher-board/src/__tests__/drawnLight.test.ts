import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {drawnScene, recognizeDrawn} from '../utils/drawn';
import {speechText} from '../utils/narrate';
import {sketchPad} from './drawnInk.fixture';
import {asHand} from './handInk.fixture';
import {LIGHTS, lightSign as sign} from './lightInk.fixture';

describe('quang hệ và đường tia sáng vẽ tay: ghép thế nào thì tính đúng thế ấy', () => {
  for (const [name, [draw, want]] of Object.entries(LIGHTS))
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
      expect(hand).toBeGreaterThanOrEqual(4);
    });

  it('mọi hình: hữu hạn, chữ trong khung, số đọc được ở cả hai biên của mọi thanh trượt', () => {
    for (const [name, [draw]] of Object.entries(LIGHTS)) {
      const d = drawnScene(recognizeDrawn(draw(sketchPad(3)))[0].fig);
      const s = initialS(d);
      const base = initialP(d);
      const [W, H] = d.viewBox;
      const cases = [base, {...base, white: 1}, ...d.sliders!.flatMap((q) => [{...base, [q.key]: q.min}, {...base, [q.key]: q.max}])];
      for (const p of cases) {
        for (const sh of d.draw(p, 0.5, s)) {
          for (const [k, v] of Object.entries(sh)) if (typeof v === 'number') expect(Number.isFinite(v), `${name} ${sh.t}.${k}`).toBe(true);
          if (sh.t === 'text') expect(sh.x > 0 && sh.x < W && sh.y > 0 && sh.y < H, `${name} "${sh.s}" ${sh.x},${sh.y}`).toBe(true);
        }
        for (const r of d.readouts!) {
          const v = r.value(p, 0, s);
          expect(v, `${name} ${r.label}`).not.toMatch(/NaN|Infinity|undefined/);
          expect(speechText(`${r.label}: ${v}`), name).not.toMatch(/[₀-₉²]/);
        }
      }
      expect(d.grip, name).toBeTruthy();
    }
  });
  it('số ghi trên hình vào đúng kính, đúng góc', () => {
    const c = (t: string, x: number, y: number) => ({text: t, c: {x, y}});
    const a = recognizeDrawn(LIGHTS['hai thấu kính hội tụ'][0](sketchPad(2)), {typed: [c('f1 = 20 cm', 280, 160), c('f2 = 10 cm', 520, 160), c('a = 40 cm', 400, 340), c('d = 30 cm', 200, 340)]})[0];
    expect(a.fig.num).toMatchObject({f1: 20, f2: 10, a1: 40, d: 30});
    const d = drawnScene(a.fig);
    // d₁′ = 60 nên vật ảo cách L₂ 20 cm, d₂′ = 20/3
    expect(d.readouts!.find((r) => r.label.includes('L₂'))!.value(initialP(d), 0, {})).toBe('vật cách 20 cm (vật ảo), ảnh thật cách 6,67 cm');
    const b = recognizeDrawn(LIGHTS['lăng kính, tia tới'][0](sketchPad(2)), {typed: [c('A = 60°', 380, 80), c('n = 1,5', 380, 300), c('i = 48,6°', 250, 200)]})[0];
    const e = drawnScene(b.fig);
    expect(e.readouts!.find((r) => r.label.includes('Góc lệch D'))!.value(initialP(e), 0, {})).toBe('37,2°');
  });
});
