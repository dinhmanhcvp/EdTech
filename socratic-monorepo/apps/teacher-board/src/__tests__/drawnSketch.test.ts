import {describe, expect, it, vi} from 'vitest';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {KINDS, drawnScene, makeDrawnBlueprint, recognizeDrawn, relabelDrawn, type Subject} from '../utils/drawn';
import type {Person} from '../utils/drawn/chembio';
import {asFraction, genoName, solvePedigree} from '../utils/drawn/genetics';
import type {Note} from '../utils/drawn/shapes';
import {shellsOf} from '../utils/drawn/sceneChemBio';
import {theoryOf} from '../utils/formulas';
import type {P, S} from '../utils/presets/types';
import {CASES, pen} from './circuitInk.fixture';
import {BIO, CHEM, COILS, DECOYS, GRAPHS, MECH, MORE, OPTICS} from './drawnInk.fixture';

// hàng trăm nét tay mỗi bài: chạy cả bộ cùng lúc thì chậm gấp nhiều lần chạy riêng
vi.setConfig({testTimeout: 120_000});

const SEEDS = Array.from({length: 24}, (_, i) => i + 1);
const WANT: Record<string, string> = {
  lever: 'lever', leverHang: 'lever', leverPress: 'lever', leverEnd: 'lever', leverThree: 'lever', throwDown: 'throw', inclineGround: 'incline', incline: 'incline', pendulum: 'pendulum', springFlat: 'spring', springHang: 'spring', buoyFloat: 'buoy', buoyHung: 'buoy', buoySink: 'buoy',
  pulleyTwo: 'pulley', pulleyOne: 'pulley', pulleyMove: 'pulley', lens: 'lens', lensOval: 'lens', lensDiv: 'lens', lensRays: 'lens', mirror: 'mirror', refraction: 'refraction',
  coilCore: 'solenoid', coilCoreIn: 'solenoid', coilTurns: 'solenoid', coilUp: 'solenoid', coilOnly: 'solenoid', coilLines: 'solenoid',
  vt: 'motion', vt3: 'motion', energy: 'energy', growth: 'growth', bohrNa: 'bohr', pedigree: 'pedigree', pedigree3: 'pedigree',
  fall: 'fall', fallH: 'fall', throwUp: 'throw', throwFlat: 'throw', throwDash: 'throw', push: 'push', pushAll: 'push', cart: 'push', collide: 'collide', collideStill: 'collide', forces: 'forces', forcesSum: 'forces', strings: 'strings', stringsBall: 'strings',
  charges: 'charges', chargesLine: 'charges', orbit: 'orbit', orbitSpoke: 'orbit', electrolysis: 'electrolysis', electrolysisBars: 'electrolysis', galvanic: 'galvanic', galvanicTube: 'galvanic',
  lewisWater: 'lewis', lewisAmmonia: 'lewis', lewisMethane: 'lewis', lewisCO2: 'lewis', lewisN2: 'lewis', cross: 'cross', crossHead: 'cross', cross4: 'cross', circulation: 'circulation', circulation4: 'circulation', chain: 'chain?',
};
const SUBJECT: Record<string, Subject> = {energy: 'CHEMISTRY', growth: 'BIOLOGY', butene: 'CHEMISTRY', cyclohexane: 'CHEMISTRY', ...Object.fromEntries(['lewisWater', 'lewisAmmonia', 'lewisMethane', 'lewisCO2', 'lewisN2'].map((k) => [k, 'CHEMISTRY' as const])), ...Object.fromEntries(['cross', 'crossHead', 'cross4', 'circulation', 'circulation4', 'chain'].map((k) => [k, 'BIOLOGY' as const]))};
const ALL = {...MECH, ...COILS, ...OPTICS, ...GRAPHS, ...CHEM, ...BIO, ...MORE};
const read = (name: string, seed: number, typed?: Note[], subject = SUBJECT[name]) => recognizeDrawn(ALL[name](seed), {subject, typed});
const start = (d: ReturnType<typeof drawnScene>) => ({
  p: Object.fromEntries([...(d.sliders ?? []).map((q) => [q.key, q.value]), ...(d.toggles ?? []).map((q) => [q.key, q.value ? 1 : 0])]) as P,
  s: Object.fromEntries((d.choices ?? []).map((c) => [c.key, c.value])) as S,
});

describe('nhận hình vẽ tay Lí, Hóa, Sinh', () => {
  it.each(Object.keys(ALL))('%s: 24 nét tay khác nhau, nét đã nắn gọn đọc lại vẫn ra hình đó', (name) => {
    const want = WANT[name] ?? 'organic';
    const bad = SEEDS.flatMap((s) => {
      const r = read(name, s);
      const ink = ALL[name](s);
      const again = r[0] ? recognizeDrawn([...r[0].tidy.map((points) => ({points})), ...r[0].labels.map((i) => ink[i])], {subject: SUBJECT[name]}) : [];
      const got = [r, again].map((q) => q.map((h) => h.fig.kind + (h.sure ? '' : '?')).join('+'));
      return got.every((g) => g === want) ? [] : [`${s}: ${got}`];
    });
    expect(bad).toEqual([]);
  });

  it.each([
    ...Object.entries(DECOYS).map(([n, f]) => [n, f] as const),
    ...Object.entries(CASES).map(([n, c]) => [n, (s: number) => c[0](pen(s))] as const),
  ])('hình học và mạch điện không bị nhận nhầm: %s', (_, draw) => {
    expect(SEEDS.flatMap((s) => recognizeDrawn(draw(s)).map((h) => `${s}: ${h.fig.kind}`))).toEqual([]);
  });

  it('đồ thị chưa rõ môn thì đưa nhiều lựa chọn; bài Toán không bị hiểu thành đồ thị vật lí', () => {
    expect(recognizeDrawn(GRAPHS.energy(2)).map((h) => [h.fig.kind, h.sure])).toEqual([['energy', false], ['motion', false]]);
    expect(recognizeDrawn(GRAPHS.vt(2), {subject: 'MATH'})).toEqual([]);
  });
});

describe('chỗ cầm trên hình phấn', () => {
  it('tay ở vật đã vẽ thì ra đúng giá trị của hình; dời tay theo tỉ lệ hình', () => {
    const bad = SEEDS.flatMap((s) => {
      const at = (n: string) => read(n, s)[0];
      const near = (n: string, got: number, want: number, tol: number) => (Math.abs(got - want) <= tol ? [] : [`${n} ${s}: ${got.toFixed(2)} ≠ ${want}`]);
      const c = at('coilCore'); // cuộn 300..520, lõi tâm 150
      const mid = {x: 412, y: 300};
      const up = at('coilUp');
      const l = at('lens');
      return [
        ...near('lõi ở giữa cuộn', c.hold!(mid, c.fig.num), 0, 0.8),
        ...near('lõi chỗ đã vẽ', c.hold!({x: 150, y: 300}, c.fig.num), c.fig.num.x, 0.8),
        ...near('ống đứng: lên trên là dương', Math.sign(up.hold!({x: 400, y: 110}, up.fig.num)), 1, 0),
        ...near('thấu kính', l.hold!({x: l.slots[0].at.x, y: 0}, l.fig.num), l.fig.num.d / 2, 0.5),
      ];
    });
    expect(bad).toEqual([]);
    for (const n of ['lever', 'pendulum', 'mirror', 'refraction', 'springFlat']) expect(read(n, 3)[0].hold, n).toBeTypeOf('function');
  });
});

describe('số ghi trên hình', () => {
  const note = (x: number, y: number, text: string): Note => ({c: {x, y}, text});
  it('đòn bẩy: khối lượng và độ dài vào đúng vật; phía chưa ghi suy theo tỉ lệ hình', () => {
    const f = read('lever', 3, [note(140, 230, '2 kg'), note(560, 215, '1 kg'), note(220, 325, '40 cm')])[0].fig;
    expect(f.num).toMatchObject({m0: 2, m1: 1, d0: 0.4});
    // trên hình bên phải dài gấp 260/160 bên trái
    expect(f.num.d1).toBeGreaterThan(0.6);
    expect(f.num.d1).toBeLessThan(0.7);
  });
  it('thấu kính, con lắc, mặt phẳng nghiêng (cho chiều cao)', () => {
    expect(read('lens', 3, [note(460, 330, 'f = 15 cm'), note(280, 330, 'd = 30 cm')])[0].fig.num).toMatchObject({f: 15, d: 30});
    expect(read('pendulum', 3, [note(330, 230, 'l = 80 cm')])[0].fig.num.l).toBeCloseTo(0.8);
    const f = read('incline', 3, [note(70, 280, 'h = 1 m'), note(330, 250, '2 m')])[0].fig.num;
    expect([f.len, f.al]).toEqual([2, 30]);
  });
  it('AI đọc chữ sau: điền thêm số, không có gì mới thì thôi', () => {
    const d = read('pendulum', 3, [note(330, 230, '')])[0];
    expect(relabelDrawn(d, 'l = 80 cm')?.fig.num.l).toBeCloseTo(0.8);
    expect(relabelDrawn(d, 'abc')).toBeNull();
  });
  it('nhóm nguyên tử ở cuối liên kết: đọc máy hoặc AI', () => {
    expect((read('toluene', 3, [note(300, 120, 'OH')])[0].fig.mol as {atoms: {g?: string}[]}).atoms.filter((a) => a.g).map((a) => a.g)).toEqual(['OH']);
    const d = read('toluene', 3, [note(300, 120, '')])[0];
    expect((relabelDrawn(d, 'NH_2')?.fig.mol as {atoms: {g?: string}[]}).atoms.filter((a) => a.g).map((a) => a.g)).toEqual(['NH2']);
  });
});

describe('mô hình dựng từ hình vẽ', () => {
  it.each(Object.keys(ALL))('%s: vẽ và đọc số không lỗi ở giá trị đầu và hai biên mọi thanh trượt', (name) => {
    const fig = read(name, 5)[0].fig;
    const d = drawnScene(fig);
    const {p, s} = start(d);
    const cases: [P, S][] = [[p, s], ...(d.sliders ?? []).flatMap((q): [P, S][] => [[{...p, [q.key]: q.min}, s], [{...p, [q.key]: q.max}, s]]), ...(d.choices ?? []).flatMap((c) => c.options.map(([v]): [P, S] => [p, {...s, [c.key]: v}]))];
    const bad: string[] = [];
    for (const q of d.sliders ?? []) if (!(q.min <= q.value && q.value <= q.max)) bad.push(`${q.key} = ${q.value} ngoài [${q.min}, ${q.max}]`);
    for (const [a, b] of cases)
      for (const t of [0, 0.37 * (d.time?.max ?? 0), d.time?.max ?? 0]) {
        const text = JSON.stringify([d.draw(a, t, b), (d.readouts ?? []).filter((r) => !r.when || r.when[1].includes(b[r.when[0]])).map((r) => r.value(a, t, b))], (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : v));
        const hit = text.match(/.{0,60}(NaN|Infinity|undefined|∞).{0,30}/);
        if (hit) bad.push(`${JSON.stringify([a, b])} t=${t}: ${hit[0]}`);
      }
    expect(bad).toEqual([]);
    const bp = makeDrawnBlueprint(fig);
    expect(theoryOf(KINDS[fig.kind].as ?? bp.templateId)).toBeTruthy();
    expect(bp.engine).toBe(KINDS[fig.kind].engine);
  });

  it('vỏ nguyên tử vẽ đúng là Na; electron của 20 nguyên tố đầu xếp 2/8/8/2', () => {
    const f = read('bohrNa', 4)[0].fig;
    expect([f.num.z, f.num.e, f.drawn]).toEqual([11, 11, [2, 8, 1]]);
    expect([1, 2, 6, 11, 18, 20].map((e) => shellsOf(e).join('/'))).toEqual(['1', '2', '2/4', '2/8/1', '2/8/8', '2/8/8/2']);
  });
});

describe('suy luận phả hệ', () => {
  const who = (male: boolean, sick: boolean, dad?: number, mom?: number): Person => ({x: 0, y: 0, male, sick, name: '', ...(dad === undefined ? {} : {dad, mom})});
  // bố mẹ thường, con gái bệnh, con trai thường
  const fam = [who(true, false), who(false, false), who(false, true, 0, 1), who(true, false, 0, 1)];
  it('bố mẹ thường sinh con gái bệnh: chỉ còn gene lặn trên NST thường', () => {
    expect((['ar', 'ad', 'xr', 'xd'] as const).filter((m) => solvePedigree(fam, [[0, 1]], m, 0.05).ok)).toEqual(['ar']);
    const r = solvePedigree(fam, [[0, 1]], 'ar', 0.05);
    expect(r.geno[0]).toEqual([0, 1, 0]);
    expect(r.geno[3].map(asFraction)).toEqual(['1/3', '2/3', '0']);
    expect(asFraction(r.next[0].any)).toBe('1/4');
  });
  it('gene lặn trên X: mẹ dị hợp, một nửa con trai bệnh, con gái không', () => {
    const r = solvePedigree([who(true, false), who(false, false), who(true, true, 0, 1)], [[0, 1]], 'xr', 0.05);
    expect(r.geno[1]).toEqual([0, 1, 0]);
    expect([r.next[0].son, r.next[0].daughter, r.next[0].any]).toEqual([0.5, 0, 0.25]);
  });
  it('hai người thường, anh em ruột cùng bệnh: con họ bệnh với xác suất 1/9', () => {
    const p = [who(true, false), who(false, false), who(true, false), who(false, false), who(true, true, 0, 1), who(true, false, 0, 1), who(false, false, 2, 3), who(false, true, 2, 3)];
    expect(asFraction(solvePedigree(p, [[0, 1], [2, 3], [5, 6]], 'ar', 0.05).next[2].any)).toBe('1/9');
    expect([genoName('ad', true, 1), genoName('xr', true, 1), genoName('xd', false, 2)]).toEqual(['Aa', 'XᵃY', 'XᴬXᴬ']);
  });
});

it('bộ đọc mạch điện vẫn nhận mạch như trước khi có hình mới đứng trước', () => {
  for (const [, c] of Object.entries(CASES)) expect(recognizeCircuit(c[0](pen(4)))?.sure).toBe(true);
});
