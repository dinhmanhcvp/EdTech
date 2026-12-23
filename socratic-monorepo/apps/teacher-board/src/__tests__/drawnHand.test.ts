/** Hình vẽ như tay người thật trên bảng phấn: nét run, cong, hở góc, đứt phấn, đồ lại, nghiêng, mũi tên một nét… (handInk.fixture) */
import {describe, expect, it} from 'vitest';
import {recognizeDrawn} from '../utils/drawn';
import {level, mend} from '../utils/drawn/mend';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {CASES, pen} from './circuitInk.fixture';
import {BIO, CHEM, COILS, DECOYS, GRAPHS, MECH, MORE, OPTICS} from './drawnInk.fixture';
import {asHand} from './handInk.fixture';

const PEOPLE = Array.from({length: 14}, (_, i) => i + 1);
const ALL = {...MECH, ...COILS, ...OPTICS, ...GRAPHS, ...CHEM, ...BIO, ...MORE};
const subject = (n: string) => (n in CHEM || /^lewis|^electrol|^galv|energy/.test(n) ? 'CHEMISTRY' : n in BIO || /^(cross|circul|chain|growth)/.test(n) ? 'BIOLOGY' : 'PHYSICS') as 'CHEMISTRY' | 'BIOLOGY' | 'PHYSICS';
const line = (...v: [number, number][]) => ({points: v.slice(1).flatMap(([x, y], k) => Array.from({length: 20}, (_, i) => ({x: v[k][0] + ((x - v[k][0]) * i) / 19, y: v[k][1] + ((y - v[k][1]) * i) / 19})))});

describe('nét phấn tự nhiên', () => {
  it('đa số người vẽ được nhận đúng; hiếm khi chắc chắn mà sai', () => {
    let [all, ok, wrong] = [0, 0, 0];
    const low: string[] = [];
    for (const [n, draw] of Object.entries(ALL)) {
      const want = recognizeDrawn(draw(2), {subject: subject(n)})[0]?.fig.kind;
      const got = PEOPLE.map((s) => recognizeDrawn(asHand(s, () => draw(s)), {subject: subject(n)})[0]);
      const right = got.filter((h) => h?.fig.kind === want).length;
      all += got.length;
      ok += right;
      wrong += got.filter((h) => h?.sure && h.fig.kind !== want).length;
      if (right < 0.6 * got.length) low.push(`${n} ${right}/${got.length}`);
    }
    expect(low).toEqual([]);
    expect(ok / all).toBeGreaterThan(0.92);
    expect(wrong / all).toBeLessThan(0.005);
  }, 90000);

  it('mạch điện vẽ tự nhiên đọc ra đúng linh kiện', () => {
    const got = Object.values(CASES).flatMap(([draw, want]) => PEOPLE.map((s) => recognizeCircuit(asHand(s, () => draw(pen(s))))?.circuit.parts.map((p) => p.kind).sort().join(' ') === want));
    expect(got.filter(Boolean).length / got.length).toBeGreaterThan(0.9);
  }, 90000);

  it('nhiều vòng benzene dính nhau: đủ số nguyên tử carbon', () => {
    for (const [n, want] of [['naphthalene', 10], ['anthracene', 14], ['biphenyl', 12]] as const)
      for (const s of PEOPLE) expect([n, s, (recognizeDrawn(asHand(s, () => CHEM[n](s)))[0]?.fig.mol as {atoms: unknown[]} | undefined)?.atoms.length]).toEqual([n, s, want]);
  });

  it('hình có trần gạch chéo không bao giờ chắc chắn là mạch điện', () => {
    for (const s of PEOPLE) expect(recognizeCircuit(asHand(s, () => MECH.springHang(s)))?.sure ?? false).toBe(false);
  });

  it('hình toán vẽ ẩu không bị mở nhầm mô hình', () => {
    const bad = Object.entries(DECOYS).flatMap(([n, f]) => PEOPLE.flatMap((s) => recognizeDrawn(asHand(s, () => f(s))).filter((h) => h.sure).map((h) => `${n} ${s}: ${h.label}`)));
    expect(bad).toEqual([]);
  }, 60000);
});

describe('nối nét đứt', () => {
  it('đường thẳng đứt giữa nối lại một nét; khe có vạch pin thì giữ nguyên; nét chỉ có hai đỉnh không lỗi', () => {
    const rail = line([0, 300], [600, 300]);
    expect(mend([line([0, 0], [290, 0]), line([310, 0], [600, 0]), rail]).from).toEqual([[0, 1], [2]]);
    expect(mend([line([0, 0], [290, 0]), line([310, 0], [600, 0]), line([295, -30], [295, 30]), line([305, -15], [305, 15]), rail]).ink).toHaveLength(5);
    expect(mend([{points: [{x: 0, y: 0}, {x: 400, y: 0}]}, {points: [{x: 0, y: 0}, {x: 0, y: 300}]}]).ink).toHaveLength(2);
  });

  it('mũi tên một nét tách thành thân và đầu; hình nghiêng được xoay thẳng', () => {
    const m = mend([line([0, 0], [300, 0], [280, -14], [300, 0], [280, 14]), line([0, 200], [300, 200])]);
    expect(m.from).toEqual([[0], [1], [0]]);
    const flat = level([line([0, 0], [500, 30]), line([0, 300], [500, 330])])!;
    expect(Math.abs(flat[0].points[0].y - flat[0].points.at(-1)!.y)).toBeLessThan(2);
  });
});
