/**
 * Chuẩn của bài lõi sắt cho MỌI hình vẽ bằng phấn: tay đặt lên vật nào đã vẽ rồi đưa đi thì mô hình đổi đúng vật đó.
 * Đặt tay chưa đưa đi: không đại lượng nào nhảy. Mọi đại lượng trả ra phải có thật trong mô hình.
 */
import {describe, expect, it} from 'vitest';
import {drawnScene, KINDS, recognizeDrawn} from '../utils/drawn';
import {initialP, initialS} from '../engines/families/Controls';
import type {InkGrip} from '../utils/chalkHold';
import type {SceneData} from '../utils/presets/types';
import {BIO, CHEM, COILS, GRAPHS, MECH, MORE, OPTICS} from './drawnInk.fixture';
import {COMPLEX, drawComplex} from './complexInk.fixture';
import {pen} from './circuitInk.fixture';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {circuitGrips} from '../utils/circuit/inkGrips';
import {circuitScene} from '../utils/circuit/scene';

/** lõi sắt cầm theo cả bề ngang ống (`hold`), không phải theo từng vật */
const WHOLE = new Set(['solenoid']);
const ALL = {...MECH, ...COILS, ...OPTICS, ...GRAPHS, ...CHEM, ...BIO, ...MORE};

function check(scene: SceneData, grips: InkGrip[]) {
  const was = {...initialP(scene), ...initialS(scene)};
  const slider = (k: string) => scene.sliders?.find((q) => q.key === k);
  const settle = (k: string, v: number | string) => {
    const q = slider(k);
    return q && typeof v === 'number' ? Math.min(q.max, Math.max(q.min, q.min + Math.round((v - q.min) / q.step) * q.step)) : v;
  };
  for (const g of grips) {
    expect(g.box.x1, g.name).toBeGreaterThan(g.box.x0);
    expect(g.box.y1, g.name).toBeGreaterThan(g.box.y0);
    const from = {x: (g.box.x0 + g.box.x1) / 2, y: (g.box.y0 + g.box.y1) / 2};
    for (const [k, v] of Object.entries(g.move(from, from, was))) {
      expect(k in was, `${g.name}: ${k}`).toBe(true);
      const q = slider(k);
      if (q) expect(Math.abs(Number(v) - Number(was[k])), `${g.name}: ${k} nhảy khi mới đặt tay`).toBeLessThanOrEqual(q.step + 1e-6);
    }
    // đưa tay đi vừa phải (một gang tay) về hướng nào đó thì mô hình phải đổi
    const changed = [60, 140].some((r) => Array.from({length: 8}, (_, i) => (i * Math.PI) / 4).some((a) => {
      const out = g.move({x: from.x + r * Math.cos(a), y: from.y + r * Math.sin(a)}, from, was);
      return Object.entries(out).some(([k, v]) => {
        const c = scene.choices?.find((q) => q.key === k);
        expect(k in was && (!c || c.options.some(([o]) => o === v)), `${g.name}: ${k} = ${v}`).toBe(true);
        return settle(k, v) !== was[k];
      });
    }));
    expect(changed, `${g.name}: đưa tay đi mà mô hình không đổi`).toBe(true);
  }
}

describe('vật vẽ bằng phấn là vật cầm', () => {
  for (const [name, ink] of Object.entries(ALL)) {
    const kind = () => recognizeDrawn(ink(1), {subject: name in CHEM ? 'CHEMISTRY' : name in BIO ? 'BIOLOGY' : undefined});
    it(name, () => {
      for (const hit of kind()) {
        const k = hit.fig.kind;
        if (WHOLE.has(k)) continue;
        const grips = hit.grips?.(hit.fig.num) ?? [];
        expect(grips.length, `${KINDS[k].title} (${k}) chưa có vật cầm trên hình phấn`).toBeGreaterThan(0);
        check(drawnScene(hit.fig), grips);
      }
    });
  }
  for (const [name, spec] of Object.entries(COMPLEX))
    it(`mạch: ${name}`, () => {
      const cir = recognizeCircuit(drawComplex(spec, pen(1)));
      if (!cir) return;
      const grips = circuitGrips(cir.circuit);
      expect(grips.length).toBeGreaterThan(0);
      check(circuitScene(cir.circuit), grips);
    });
});
