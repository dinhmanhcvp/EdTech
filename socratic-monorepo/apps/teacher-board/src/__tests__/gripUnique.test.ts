import {describe, expect, it} from 'vitest';
import {gripPoint, gripsOf, solveGrip} from '../engines/families/HandControl';
import type {SceneData} from '../utils/presets/types';
import {PRESETS} from '../utils/presets';

// cầm vật ở giá trị nào thì tay đang ở đúng chỗ đó phải ra lại giá trị ấy: hai giá trị xa nhau mà vật ở cùng một chỗ thì kéo sẽ nhảy lung tung
const scenes = Object.entries(PRESETS).filter(([, p]) => p.family === 'SCENE_LAB');
describe('kéo vật cầm: mỗi chỗ một giá trị', () => {
  it.each(scenes.map(([id]) => id))('%s', (id) => {
    const d = PRESETS[id].data as SceneData;
    const p = Object.fromEntries((d.sliders ?? []).map((q) => [q.key, q.value]));
    const s = Object.fromEntries((d.choices ?? []).map((c) => [c.key, c.value]));
    const bad: string[] = [];
    for (const g of gripsOf(d, s).filter((x) => !x.tray && !x.key2)) {
      const sl = d.sliders?.find((q) => q.key === g.key);
      if (!sl) continue;
      for (let i = 0; i <= 12; i++) {
        const v = sl.min + Math.round(((sl.max - sl.min) * i) / 12 / sl.step) * sl.step;
        const at = gripPoint(d, {...p, [g.key]: v}, s, 0, g);
        const got = at && solveGrip(d, {...p, [g.key]: v}, s, at, 0, g);
        if (at && got !== null && Math.abs(got! - v) > 0.12 * (sl.max - sl.min)) bad.push(`${g.key}: ${v.toFixed(2)} → ${got!.toFixed(2)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
