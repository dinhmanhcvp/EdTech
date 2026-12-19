// Nói → mô hình phải khớp thực tế: vật treo đúng chỗ đã nói, hình không tràn khung / không xuyên sàn,
// số nói ra không bị bỏ lặng lẽ (suy ra bằng công thức vật lí hoặc báo rõ).
import {describe, expect, it} from 'vitest';
import {interpretSpeech} from '../utils/voice/speechModels';
import {PRESETS} from '../utils/presets';
import {leverGeometry} from '../utils/presets/lyScene1';
import {LEVER3D_HALF, lever3dAngle, lever3dLayout} from '../utils/presets/scene3dExtra';
import type {Shape} from '../utils/presets/types';

const scene = (id: string) => (PRESETS[id] as unknown as {data: {sliders: {key: string; value: number; min: number; max: number; when?: [string, string[]]}[]; choices?: {key: string; value: string}[]; toggles?: {key: string; value: boolean}[]; viewBox: [number, number]; time?: {max: number}; draw: (p: Record<string, number>, t: number, s: Record<string, string>) => Shape[]}}).data;
const defaults = (id: string) => {
  const d = scene(id);
  const p: Record<string, number> = {};
  for (const sl of d.sliders) p[sl.key] = sl.value;
  for (const tg of d.toggles ?? []) p[tg.key] = tg.value ? 1 : 0;
  const s: Record<string, string> = {};
  for (const c of d.choices ?? []) s[c.key] = c.value;
  return {p, s};
};
const pointsOf = (sh: Shape): number[][] => {
  const x = sh as never as Record<string, number & number[][]>;
  switch (sh.t) {
    case 'line': return [[x.x1, x.y1], [x.x2, x.y2]];
    case 'circle': return [[x.cx - x.r, x.cy - x.r], [x.cx + x.r, x.cy + x.r]];
    case 'rect': return [[x.x, x.y], [x.x + x.w, x.y + x.h]];
    case 'poly': return x.pts;
    default: return [];
  }
};
const overflow = (shapes: Shape[], [W, H]: [number, number]) => Math.max(0, ...shapes.flatMap((sh) => pointsOf(sh).map(([a, b]) => Math.max(-a, a - W, -b, b - H))));

describe('đòn bẩy nói bằng giọng', () => {
  const said = 'đòn bẩy cánh tay đòn bên trái 50 cm, bên phải 80 cm, bên trái treo vật 10 kg, bên phải treo vật 50 kg';
  it('hiểu đúng vai trái / phải', () => {
    expect(interpretSpeech(said)?.params).toEqual({d1: 0.5, d2: 0.8, m1: 10, m2: 50});
  });
  it('hai vật treo ở HAI ĐẦU thanh (thanh dài đúng d₁ + d₂), không treo sát giữa', () => {
    for (const p of [{d1: 0.5, d2: 0.8, m1: 10, m2: 50}, {d1: 0.1, d2: 4, m1: 100, m2: 1}, {d1: 2, d2: 2, m1: 5, m2: 5}]) {
      const g = leverGeometry(p);
      const extra = Math.max(0.05 * (p.d1 + p.d2), 0.01);
      expect(g.left).toBeCloseTo(p.d1 + extra, 6); // đầu thanh chỉ thừa ra một chút sau điểm treo
      expect(g.right).toBeCloseTo(p.d2 + extra, 6);
      // thanh chiếm gần hết bề ngang khung dù cánh tay đòn chỉ vài chục cm
      expect((g.left + g.right) * g.k).toBeGreaterThan(330);
    }
  });
  it('đầu nặng hạ xuống nhưng quả cân không xuyên sàn', () => {
    const d = scene('PHYS_MOMENT_LEVER');
    for (const p of [{d1: 0.5, d2: 0.8, m1: 10, m2: 50}, {d1: 4, d2: 0.1, m1: 100, m2: 0}, {d1: 0.1, d2: 4, m1: 0, m2: 100}]) {
      const g = leverGeometry(p);
      const shapes = d.draw(p, 0, {});
      const maxY = Math.max(...shapes.filter((sh) => sh.t !== 'text').flatMap((sh) => pointsOf(sh).map(([, y]) => y)));
      expect(maxY).toBeLessThanOrEqual(g.groundY + 10); // bóng đổ của giá đỡ nằm ngay dưới sàn
      expect(overflow(shapes, d.viewBox)).toBeLessThanOrEqual(15);
    }
    expect(leverGeometry({d1: 0.5, d2: 0.8, m1: 10, m2: 50}).resting).toBe(true); // ghi "đầu nặng hơn đã chạm sàn"
  });
});

describe('đòn bẩy 3D (chế độ mặc định khi mở)', () => {
  it('hai vật treo ở hai đầu thanh, điểm tựa lệch theo d₁ : d₂', () => {
    for (const [d1, d2] of [[0.5, 0.8], [2, 4], [0.1, 4]]) {
      const L = lever3dLayout(d1, d2);
      // đầu thanh (đã dời shift) cách điểm treo chỉ một đoạn thừa nhỏ
      expect(L.shift - LEVER3D_HALF).toBeCloseTo(L.x1 - Math.max(0.05 * (d1 + d2), 0.01) * L.u, 6);
      expect(L.shift + LEVER3D_HALF).toBeCloseTo(L.x2 + Math.max(0.05 * (d1 + d2), 0.01) * L.u, 6);
      expect(-L.x1 / L.x2).toBeCloseTo(d1 / d2, 6);
    }
  });
  it('thanh nghiêng nhưng quả cân không xuyên sàn', () => {
    const drop = (m: number) => 1.3 * (0.65 + 0.55 * Math.cbrt(m / 10));
    const a = lever3dAngle(10, 0.5, 50, 0.8, 2.6, drop);
    const {x2} = lever3dLayout(0.5, 0.8);
    expect(2.6 + x2 * Math.sin((a * Math.PI) / 180) - drop(50)).toBeGreaterThanOrEqual(0.02);
    expect(a).toBeLessThan(0); // bên phải nặng hơn: hạ bên phải
  });
});

describe('số nói ra không bị bỏ lặng lẽ', () => {
  it('con lắc lò xo: m và k suy ra chu kì T = 2π√(m/k)', () => {
    const r = interpretSpeech('con lắc lò xo khối lượng 200 g độ cứng 50 N/m biên độ 5 cm')!;
    expect(r.templateId).toBe('PHYS_SHM');
    expect(r.params.A).toBe(5);
    expect(r.params.T).toBeCloseTo(2 * Math.PI * Math.sqrt(0.2 / 50), 6);
    expect(r.heard.join(' ')).toContain('T = 2π√(m/k)');
  });
  it('tần số → chu kì', () => {
    const r = interpretSpeech('con lắc lò xo tần số 2 Hz')!;
    expect(r.params.T).toBeCloseTo(0.5, 6);
  });
  it('chuyển động tròn (không cần chữ "đều"): bán kính và tốc độ → chu kì', () => {
    const r = interpretSpeech('chuyển động tròn bán kính 50 cm tốc độ 2 m/s')!;
    expect(r.templateId).toBe('PHYS_CIRCULAR_MOTION');
    expect(r.params.r).toBe(0.5);
    expect(r.params.T).toBeCloseTo((2 * Math.PI * 0.5) / 2, 6);
  });
  it('số mô hình không dùng được thì báo rõ; "rơi tự do" không bị hiểu thành "tư độ"', () => {
    const fall = interpretSpeech('rơi tự do từ độ cao 45 m')!;
    expect(fall.params.h).toBe(45);
    expect(fall.warnings).toEqual([]);
    const r = interpretSpeech('rơi tự do từ độ cao 45 m vật nặng 2 kg')!;
    expect(r.warnings.join(' ')).toMatch(/không có khối lượng: bỏ qua 2 kg/);
  });
});

describe('hình theo đúng số và nằm trong khung', () => {
  const cases: [string, Record<string, number>, Record<string, string>?][] = [
    ['PHYS_RELATIVE_VELOCITY', {W: 200}],
    ['PHYS_RELATIVE_VELOCITY', {W: 50, vr: 8, vb: 1}],
    ['PHYS_CIRCULAR_MOTION', {r: 2}],
    ['PHYS_NEWTON_CRADLE', {L: 60}],
    ['PHYS_SPRING_HOOKE', {m: 5, k1: 20}],
    ['PHYS_SPRING_HOOKE', {m: 5, k1: 20, k2: 20}, {mode: 'series'}],
  ];
  it.each(cases)('%s %j không tràn khung', (id, over, ch) => {
    const d = scene(id);
    const {p, s} = defaults(id);
    for (const t of [0, (d.time?.max ?? 0) / 2, d.time?.max ?? 0]) expect(overflow(d.draw({...p, ...over}, t, {...s, ...ch}), d.viewBox)).toBeLessThanOrEqual(15);
  });
  it('lò xo ghép nối tiếp: k₂ mềm hơn thì dãn nhiều hơn, ghi số Δl thật', () => {
    const d = scene('PHYS_SPRING_HOOKE');
    const {p} = defaults('PHYS_SPRING_HOOKE');
    const label = (k2: number) => (d.draw({...p, k2}, 0, {mode: 'series'}).find((sh) => sh.t === 'text' && sh.s.startsWith('Δl')) as {s: string}).s;
    expect(label(50)).toBe('Δl = 29,4 cm');
    expect(label(300)).toBe('Δl = 13,1 cm');
  });
  it('khung dây cảm ứng to theo diện tích S', () => {
    const d = scene('PHYS_EM_INDUCTION');
    const {p} = defaults('PHYS_EM_INDUCTION');
    const coil = (S: number) => d.draw({...p, S}, 0, {}).find((sh) => sh.t === 'line' && (sh as {w?: number}).w === 6) as {y1: number; y2: number};
    expect(Math.abs(coil(400).y2 - coil(400).y1)).toBeGreaterThan(2.5 * Math.abs(coil(50).y2 - coil(50).y1));
  });
});
