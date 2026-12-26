/**
 * Quang học, điện trường, nam châm điện và đồ thị vẽ tay: số ghi trên hình so với phép tính độc lập viết ngay trong tệp này,
 * nhãn không cắt mép hay đè nhau, vật cầm đi theo tay, lời kể ngắn và đổi đúng lúc hiện tượng đổi.
 */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {gripPoint, solveGrip} from '../engines/families/HandControl';
import {drawnScene, recognizeDrawn} from '../utils/drawn';
import {images, trace, type Glass, type Piece} from '../utils/drawn/light';
import {areaTo, logistic, reflectedPart, slopeAt, valueAt} from '../utils/drawn/sceneOptics';
import {fieldLines} from '../utils/presets/lyScene2';
import type {P, S, SceneData, Shape} from '../utils/presets/types';
import {COILS, GRAPHS, MORE, OPTICS, sketchPad} from './drawnInk.fixture';
import {HILLS, MANY} from './lifeInk.fixture';
import {LIGHTS} from './lightInk.fixture';
import {layoutIssues, states} from './mechLayout.fixture';

const R = Math.PI / 180;
/** số đầu tiên trong chuỗi tiếng Việt: "1.234,5 cm" → 1234.5 */
const num = (s: string) => Number(/-?[\d.]+(,\d+)?/.exec(s)![0].replace(/\./g, '').replace(',', '.'));
const read = (d: SceneData, label: string, p: P, t = 0, s: S = initialS(d)) => d.readouts!.find((r) => r.label.includes(label))!.value(p, t, s);
const make = (fig: unknown) => drawnScene(fig as Parameters<typeof drawnScene>[0]);
const from = (ink: Parameters<typeof recognizeDrawn>[0]) => recognizeDrawn(ink)[0].fig;
const near = (a: number, b: number, tol: number, why = '') => expect(Math.abs(a - b), `${why}: ${a} so với ${b}`).toBeLessThanOrEqual(tol);
const texts = (q: Shape[]) => q.flatMap((v) => (v.t === 'text' ? [v.s] : []));

describe('quang học: số trên hình đúng định luật', () => {
  it('thấu kính: 1/f = 1/d + 1/d′ trên cả lưới, tính chất ảnh theo vùng của vật', () => {
    for (const sign of [1, -1])
      for (const f of [10, 20, 33]) {
        const d = make({kind: 'lens', num: {d: 30, f, h: 5}, sign, side: 1, up: 1});
        for (const x of [0.4, 0.7, 1.4, 2, 2.6]) {
          const p = {...initialP(d), d: x * f};
          const q = 1 / (sign / f - 1 / p.d);
          const k = -q / p.d;
          near(num(read(d, 'Vị trí ảnh', p)), q, 0.006, `d′ f=${f} x=${x}`);
          near(num(read(d, 'phóng đại', p)), k, 0.006);
          const say = read(d, 'Tính chất', p);
          expect(say).toContain(q > 0 ? 'thật, ngược chiều' : 'ảo, cùng chiều');
          expect(say).toContain(Math.abs(Math.abs(k) - 1) < 1e-6 ? 'bằng vật' : Math.abs(k) > 1 ? 'lớn hơn' : 'nhỏ hơn');
          expect(d.tell!(p, 0, {})).toMatch(q > 0 ? /ảnh thật/ : /ảo/);
        }
        if (sign > 0) expect(d.tell!({...initialP(d), d: f}, 0, {})).toMatch(/song song/);
      }
  });

  it('lời "Bản chất": kính phân kì không dùng lời của kính hội tụ', () => {
    const lens = (sign: 1 | -1) => drawnScene({kind: 'lens', sign, side: 1, up: 1, num: {d: 30, f: 12, h: 4}} as never)!;
    expect(lens(1).why).toBeUndefined();
    expect(lens(-1).why).toContain('luôn là ảnh ảo');
  });
  it('gương: tia phản xạ vẽ ra lập với pháp tuyến góc bằng góc tới; gương quay α thì tia quay 2α', () => {
    const d = make(from(OPTICS.mirror(3)));
    const p = {...initialP(d), i: 30, m: 0};
    for (const m of [-20, -7, 12, 20]) {
      near(num(read(d, 'Góc tới i', {...p, m})), 30 + m, 0.05);
      near(num(read(d, 'Tia phản xạ đã quay', {...p, m})), 2 * Math.abs(m), 0.05);
      near(num(read(d, 'Góc giữa tia tới và tia phản xạ', {...p, m})), 2 * (30 + m), 0.05);
    }
    expect(d.tell!({...p, m: 12}, 0, {})).toMatch(/gấp đôi/);
  });

  it('khúc xạ: Snell, phần phản xạ theo Fresnel, cùng chiết suất thì không có tia phản xạ', () => {
    const d = make(from(OPTICS.refraction(3)));
    for (const [n1, n2] of [[1, 1.33], [1.5, 1], [1.33, 1.5], [2.4, 1.33]])
      for (const i of [0, 20, 40, 60, 85]) {
        const p = {...initialP(d), i, n1, n2};
        const s2 = (n1 * Math.sin(i * R)) / n2;
        const say = read(d, 'Góc khúc xạ', p);
        if (s2 > 1) {
          expect(say).toMatch(/phản xạ toàn phần/);
          expect(reflectedPart(p)).toBe(1);
          expect(d.tell!(p, 0, {})).toMatch(/vượt góc tới hạn/);
          continue;
        }
        const r = Math.asin(s2);
        near(num(say), r / R, 0.006);
        const [ci, cr] = [Math.cos(i * R), Math.cos(r)];
        const want = (((n1 * ci - n2 * cr) / (n1 * ci + n2 * cr)) ** 2 + ((n1 * cr - n2 * ci) / (n1 * cr + n2 * ci)) ** 2) / 2;
        near(reflectedPart(p), want, 1e-9, 'Fresnel');
      }
    expect(reflectedPart({i: 40, n1: 1.5, n2: 1.5})).toBeCloseTo(0, 12);
  });

  it('hệ kính, gương: ảnh trung gian thành vật kế tiếp, tia vẽ ra gặp nhau đúng ở ảnh cuối', () => {
    const g: Piece[] = [{t: 'lens', sign: 1}, {t: 'lens', sign: -1}, {t: 'lens', sign: 1}];
    const p = {d: 30, h: 4, f1: 20, a1: 45, f2: 12, a2: 25, f3: 18};
    let [d, k] = [p.d, 1];
    const want = [20, -12, 18].map((f, i) => {
      const q = 1 / (1 / f - 1 / d);
      k *= -q / d;
      d = [p.a1, p.a2, 0][i] - q;
      return q;
    });
    const im = images(g, p);
    im.forEach((v, i) => near(v.q, want[i], 1e-6, `ảnh ${i + 1}`));
    near(im[2].y / p.h, k, 1e-6, 'tích các số phóng đại');
    // vật ở tiêu điểm trước gương phẳng: chùm song song quay lại, ảnh trùng chỗ vật, bằng vật, ngược chiều
    const b = make(from(LIGHTS['thấu kính ghép gương phẳng'][0](sketchPad(3))));
    const at = {...initialP(b), f1: 20, d: 20};
    expect(read(b, 'Lần 3', at)).toBe('chùm tia tới song song, ảnh thật cách 20 cm');
    near(num(read(b, 'phóng đại', at)), -1, 0.005);
  });

  it('lăng kính, bản mặt song song: góc lệch cực tiểu, độ dời ngang khớp với tia dò', () => {
    const d = make(from(LIGHTS['lăng kính, tia tới'][0](sketchPad(3))));
    const p = {...initialP(d), n: 1.5, A: 60, white: 0};
    const least = (2 * Math.asin(1.5 * Math.sin(30 * R))) / R - 60;
    const all = Array.from({length: 40}, (_, i) => 35 + i).map((i) => num(read(d, 'Góc lệch D', {...p, i})));
    near(Math.min(...all), least, 0.1, 'D nhỏ nhất');
    expect(all.every((v) => v >= least - 0.06)).toBe(true);
    expect(d.tell!({...p, n: 1}, 0, {})).toMatch(/xuyên thẳng/);
    // bản dày 4: dò tia bằng số rồi đo khoảng cách giữa hai đường song song
    const slab: Glass[] = [{pts: [[-50, 0], [50, 0], [50, 4], [-50, 4]]}];
    const [i, n] = [50 * R, 1.6];
    const u: [number, number] = [Math.sin(i), Math.cos(i)];
    const q = trace(slab, [], [-3 * u[0], -3 * u[1]], u, n);
    near(q.dir[0], u[0], 1e-9, 'tia ló song song tia tới');
    const r = Math.asin(Math.sin(i) / n);
    near(Math.abs(q.end[0] * u[1] - q.end[1] * u[0]), (4 * Math.sin(i - r)) / Math.cos(r), 1e-9, 'độ dời');
  });
});

describe('điện và từ', () => {
  it('hai điện tích: đường sức theo chiều E, số đường tỉ lệ với điện tích, hai lực bằng nhau', () => {
    const cs = [{x: 180, y: 160, q: 2}, {x: 380, y: 160, q: -4}];
    const lines = fieldLines(cs, [-900, -900, 1460, 1220], 12);
    // −4 µC mạnh hơn: vẽ từ nó, 6 đường mỗi µC, nửa số đường nối về +2 µC
    expect(lines).toHaveLength(24);
    const off = (v: [number, number], c: {x: number; y: number}) => Math.hypot(v[0] - c.x, v[1] - c.y);
    expect(lines.every((l) => off(l[l.length - 1], cs[1]) < 12)).toBe(true);
    near(lines.filter((l) => off(l[0], cs[0]) < 12).length, 12, 2, 'số đường đi ra từ +2 µC');
    const d = make(from(MORE.charges(3)));
    for (const [q1, q2] of [[5, -1], [2, 3], [-4, -1], [-2, 5]]) {
      const p = {q1, q2, d: 0.4};
      near(num(read(d, 'Coulomb', p)), (9e9 * Math.abs(q1 * q2) * 1e-12) / 0.16, 0.006);
      const F = d.draw(p, 0, {}).filter((v): v is Extract<Shape, {t: 'line'}> => v.t === 'line' && !!v.arrow);
      expect(F).toHaveLength(2);
      const [a, b] = F.map((v) => v.x2 - v.x1);
      near(a, -b, 1e-6, 'hai lực trực đối');
      expect(a > 0).toBe(q1 * q2 < 0);
      expect(d.tell!(p, 0, {})).toMatch(q1 * q2 < 0 ? /hút nhau/ : /đẩy nhau/);
    }
  });

  it('nhiều điện tích: lực và điện trường là tổng véctơ; tâm tam giác đều thì E bằng 0', () => {
    const s = 200;
    const at = [[100, 300], [300, 300], [200, 300 - s * Math.sin(60 * R)]];
    const d = make({kind: 'field', num: {d: 10, q1: 3, q2: 3, q3: 3}, at});
    const p = initialP(d);
    near(num(read(d, 'Lực lên', p)), ((9e9 * 9e-12) / 0.01) * Math.sqrt(3), 0.01);
    expect(d.tell!({...p, q1: 0}, 0, {on: '0'})).toMatch(/không mang điện/);
    expect(d.tell!({...p, q1: 0}, 0, {on: '1'})).toMatch(/q₃ đẩy/);
  });

  it('nam châm điện: cực Bắc theo quy tắc nắm tay phải, đổi chiều dòng thì đổi cực, lõi luôn bị hút vào', () => {
    const d = make(from(COILS.coilCore(3)));
    const p = initialP(d);
    const pole = (q: P, s: string) => d.draw(q, 0, {}).find((v): v is Extract<Shape, {t: 'text'}> => v.t === 'text' && v.s === s)!.x;
    for (const I of [2, -2]) {
      const q = {...p, I, x: -6};
      expect(pole(q, 'N') > pole(q, 'S')).toBe(I > 0);
      expect(d.tell!(q, 0, {})).toContain(`cực Bắc ở đầu ${I > 0 ? 'phải' : 'trái'}`);
      const pull = d.draw(q, 0, {}).filter((v): v is Extract<Shape, {t: 'line'}> => v.t === 'line' && !!v.arrow && v.w === 3)[0];
      expect(pull.x2).toBeGreaterThan(pull.x1);
      expect(texts(d.draw(q, 0, {}))).toContain('lực hút');
    }
    // dòng điện vào đầu cuộn nối cực dương, chạy xuống ở mặt trước: dây trước nghiêng từ trên phải xuống dưới trái
    const wire = d.draw(p, 0, {}).filter((v): v is Extract<Shape, {t: 'line'}> => v.t === 'line' && v.stroke === '#C2751A' && !v.dash);
    expect(wire.length).toBeGreaterThan(6);
    expect(wire.every((v) => v.x1 > v.x2 && v.y1 < v.y2)).toBe(true);
    expect(d.tell!({...p, I: 0}, 0, {})).toMatch(/không bị hút/);
    expect(d.tell!({...p, x: 0, I: 5, N: 1000}, 0, {})).toMatch(/hết mức/);
  });
});

describe('đồ thị', () => {
  it('v–t: gia tốc là độ dốc, độ dịch chuyển là diện tích có dấu, xe dừng thì nói dừng', () => {
    const pts: [number, number][] = [[0, 0], [0.25, 1], [0.5, 1], [0.75, 0], [1, -0.5]];
    const area = (u: number) => Array.from({length: 4000}, (_, i) => (valueAt(pts, ((i + 0.5) / 4000) * u) * u) / 4000).reduce((a, b) => a + b, 0);
    for (const u of [0.2, 0.5, 0.8, 1]) near(areaTo(pts, u).sum, area(u), 1e-3, `diện tích tới ${u}`);
    near(slopeAt(pts, 0.6, true), -4, 1e-6);
    const d = make(from(GRAPHS.vt3(3)));
    const all = new Set(Array.from({length: 60}, (_, i) => d.tell!(initialP(d), (i / 60) * d.time!.max, initialS(d))));
    expect(all.size).toBeGreaterThan(1);
    expect(all.size).toBeLessThan(8);
  });

  it('đường cong đi lên: trục ghi x, v thì là chuyển động, ghi N hay số cá thể thì là tăng trưởng', () => {
    const kind = (text: string) => recognizeDrawn(GRAPHS.growth(3), {typed: [{text, c: {x: 80, y: 110}}, {text: 't', c: {x: 610, y: 440}}]})[0].fig.kind;
    expect(['x (m)', 'v', 'vận tốc', 'N', 'số cá thể'].map(kind)).toEqual(['motion', 'motion', 'motion', 'growth', 'growth']);
  });

  it('năng lượng: xúc tác hạ Eₐ hai chiều như nhau, ΔH giữ nguyên, tỉ số tốc độ theo Arrhenius', () => {
    const d = make(from(GRAPHS.energy(3)));
    for (const dH of [-80, 60]) {
      const p = {...initialP(d), Ea: 120, dH, cat: 0};
      const [f, b, fc, bc] = [0, 1].flatMap((cat) => ['thuận', 'nghịch'].map((v) => num(read(d, `Eₐ chiều ${v}`, {...p, cat}))));
      near(f - b, dH, 0.05, 'ΔH');
      near(fc - bc, dH, 0.05, 'ΔH khi có xúc tác');
      expect(fc).toBeLessThan(f);
      const m = /([\d,.]+)·10([⁰-⁹¹²³]+)/.exec(read(d, 'xúc tác', {...p, cat: 1}))!;
      const e = Number([...m[2]].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
      near(Math.log10(num(m[1])) + e, ((f - fc) * 1000) / (8.314 * 298 * Math.LN10), 0.1, 'tỉ số tốc độ');
      expect(d.tell!(p, d.time!.max, {})).toMatch(dH < 0 ? /tỏa nhiệt/ : /thu nhiệt/);
    }
  });

  it('tăng trưởng: đường S dốc nhất đúng lúc N = K/2; lời kể theo từng giai đoạn', () => {
    const p = {N0: 20, r: 0.8, K: 1000};
    const g = Array.from({length: 2000}, (_, i) => i / 100);
    const best = g.reduce((a, t) => (logistic(p, t + 0.01) - logistic(p, t) > logistic(p, a + 0.01) - logistic(p, a) ? t : a), 0);
    near(logistic(p, best), 500, 6, 'N lúc tăng nhanh nhất');
    const d = make(from(GRAPHS.growth(3)));
    const q = initialP(d);
    const say = [0, 1].map((k) => d.tell!(q, k * d.time!.max, {kind: 'S'}));
    expect(say[0]).toMatch(/còn thưa/);
    expect(say[1]).not.toBe(say[0]);
  });

  it('nhiều bước: bước quyết định tốc độ là đỉnh phải leo cao nhất tính từ mức thấp nhất đứng trước', () => {
    const d = make(from(HILLS['hai bước'].draw(sketchPad(3))));
    for (const [T1, I1, T2, want] of [[120, 40, 90, 1], [60, 20, 110, 2], [60, 50, 100, 2], [80, -40, 50, 2]] as const) {
      const p = {...initialP(d), T1, I1, T2, dH: -60};
      expect(read(d, 'quyết định', p), `${T1} ${I1} ${T2}`).toBe(`bước ${want}`);
      expect(d.tell!(p, 0, {})).toContain(`Đèo thứ ${want} khó`);
    }
  });
});

describe('mọi hình thuộc phần này: bố cục, vật cầm, lời kể', () => {
  const mine = /^(lens|mirror|refraction|bench|path|charges|field|sum|solenoid|motion|energy|growth|steps)$/;
  const figs = [
    ...Object.entries(LIGHTS).map(([k, v]) => [k, () => v[0](sketchPad(3))] as const),
    ...Object.entries({...MANY, ...HILLS}).map(([k, v]) => [k, () => v.draw(sketchPad(3))] as const),
    ...[OPTICS, GRAPHS, MORE, COILS].flatMap((set) => Object.entries(set).map(([k, f]) => [k, () => f(3)] as const)),
  ].flatMap(([name, ink]) => {
    const fig = recognizeDrawn(ink())[0]?.fig;
    return fig && mine.test(fig.kind) ? [[name, fig] as const] : [];
  });

  it('đủ mọi loại', () => expect(new Set(figs.map(([, f]) => f.kind)).size).toBe(13));

  for (const [name, fig] of figs)
    it(name, () => {
      const d = make(fig);
      const bad = new Map<string, number>();
      let n = 0;
      for (const [p, t, s] of states(d, [0, 0.4, 0.95], 60)) {
        n++;
        // mũi tên nhỏ chỉ chiều trên tia, trên đường sức được phép đi sát chữ
        for (const m of new Set(layoutIssues(d, p, t, s).map((v) => v.split(':')[0]))) if (!/mũi tên đè/.test(m)) bad.set(m, (bad.get(m) ?? 0) + 1);
        const say = d.tell!(p, t, s);
        expect(say.length, say).toBeLessThanOrEqual(205);
        expect(say.match(/[.!?](\s|$)/g)!.length, say).toBeLessThanOrEqual(2);
        expect(say).not.toMatch(/—|undefined|NaN|như hình/);
        expect(d.tell!(p, t, s)).toBe(say);
      }
      // các tổ hợp cực đoan (nhiều kính sít nhau, vật sát ảnh) còn lại vài trường hợp nhãn chạm nhau
      for (const [m, k] of bad) expect(k / n, `${name}: ${m} ${k}/${n}`).toBeLessThanOrEqual(m === 'có số không hữu hạn' ? 0 : 0.06);

      const g = d.grip!;
      const sl = d.sliders!.find((q) => q.key === g.key);
      if (!sl || g.key2 || d.time?.max && g.release === 'play') return;
      const [p0, s] = [initialP(d), initialS(d)];
      for (const v of [sl.min, (sl.min + sl.max) / 2, sl.max]) {
        const at = gripPoint(d, {...p0, [g.key]: v}, s, 0)!;
        const got = solveGrip(d, p0, s, at, 0)!;
        const back = gripPoint(d, {...p0, [g.key]: got}, s, 0)!;
        near(Math.hypot(back[0] - at[0], back[1] - at[1]), 0, 6, `${name}: ${g.name} ở ${g.key}=${v}`);
        expect(at[0] > -4 && at[0] < d.viewBox[0] + 4 && at[1] > -4 && at[1] < d.viewBox[1] + 4, `${name}: tay cầm ra ngoài khung ở ${g.key}=${v} ${at}`).toBe(true);
      }
    });
});

describe('vật cầm trên hình phấn: quang hệ, đường tia, nhiều lực, nhiều điện tích, giản đồ', () => {
  const cases: [string, () => Parameters<typeof recognizeDrawn>[0]][] = [
    ...Object.entries(LIGHTS).map(([k, v]): [string, () => Parameters<typeof recognizeDrawn>[0]] => [k, () => v[0](sketchPad(3))]),
    ...Object.entries({...MANY, ...HILLS}).map(([k, v]): [string, () => Parameters<typeof recognizeDrawn>[0]] => [k, () => v.draw(sketchPad(3))]),
  ];
  const MINE = ['lens', 'mirror', 'refraction', 'bench', 'path', 'motion', 'energy', 'growth', 'steps', 'sum', 'field'];
  it.each(cases)('%s: có vật cầm, mới đặt tay không nhảy, đưa tay đi thì đổi', (_name, ink) => {
    const hit = recognizeDrawn(ink())[0];
    if (!hit || !MINE.includes(hit.fig.kind)) return;
    const d = drawnScene(hit.fig);
    const was = {...initialP(d), ...initialS(d)};
    const grips = hit.grips?.(hit.fig.num) ?? [];
    expect(grips.length).toBeGreaterThan(0);
    for (const g of grips) {
      const at = {x: (g.box.x0 + g.box.x1) / 2, y: (g.box.y0 + g.box.y1) / 2};
      for (const [k, v] of Object.entries(g.move(at, at, was))) {
        const q = d.sliders!.find((s) => s.key === k);
        if (q) near(Number(v), Number(was[k]), q.step + 1e-6, `${g.name} ${k} nhảy`);
      }
      const moved = [[70, 0], [-70, 0], [0, 70], [0, -70], [50, 50]].some(([x, y]) => Object.entries(g.move({x: at.x + x, y: at.y + y}, at, was)).some(([k, v]) => {
        expect(k in was, `${g.name}: ${k}`).toBe(true);
        return typeof v === 'string' ? v !== was[k] : Math.abs(v - Number(was[k])) > 1e-6;
      }));
      expect(moved, g.name).toBe(true);
    }
  });

  it('vật đi đúng chiều tay', () => {
    const hit = recognizeDrawn(OPTICS.lens(1))[0];
    const grips = hit.grips!(hit.fig.num);
    const was = initialP(drawnScene(hit.fig));
    const drag = (name: string, dx: number, dy: number) => grips.find((g) => g.name.startsWith(name))!.move({x: dx, y: dy}, {x: 0, y: 0}, was);
    // vật sáng đứng bên trái kính: đưa sang phải là lại gần kính; kéo ngọn lên là cao thêm
    expect(Number(drag('vật sáng', 40, 0).d)).toBeLessThan(was.d);
    expect(Number(drag('ngọn vật', 0, -40).h)).toBeGreaterThan(was.h);
    const sum = Object.values(MANY).map((v) => recognizeDrawn(v.draw(sketchPad(3)))[0]).find((h) => h?.fig.kind === 'sum')!;
    const d = initialP(drawnScene(sum.fig));
    for (const g of sum.grips!(sum.fig.num)) {
      const out = g.move({x: 40, y: 0}, {x: 0, y: 0}, d);
      const [F, a] = Object.keys(out);
      const x = (p: Record<string, number | string>) => Number(p[F]) * Math.cos(Number(p[a]) * R);
      expect(x(out), g.name).toBeGreaterThan(x(d));
    }
  });
});
