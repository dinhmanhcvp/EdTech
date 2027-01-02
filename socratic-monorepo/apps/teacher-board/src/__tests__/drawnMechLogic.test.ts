/** Mô hình cơ học vẽ tay: số đọc, mũi tên, chuyển động so với phép tính riêng viết lại ở đây; nhãn không đè, không cắt; lời kể đúng lúc. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {drawnScene, recognizeDrawn} from '../utils/drawn';
import {theoryOf} from '../utils/formulas';
import type {Fig} from '../utils/drawn/mech';
import {C} from '../utils/presets/sceneKit';
import type {P, S, SceneData, Shape} from '../utils/presets/types';
import {MECH, MORE, sketchPad} from './drawnInk.fixture';
import {layoutIssues, states} from './mechLayout.fixture';
import {RIGS} from './rigInk.fixture';

type Line = Extract<Shape, {t: 'line'}>;
const G = 10;
const MINE = [...Object.keys(MECH), 'fall', 'fallH', 'throwUp', 'throwFlat', 'throwDown', 'push', 'cart', 'collide', 'collideStill', 'forces', 'strings', 'orbit', ...Object.keys(RIGS)];
const figOf = (name: string): Fig => recognizeDrawn(RIGS[name] ? RIGS[name][0](sketchPad(3)) : (MECH[name] ?? MORE[name])(3), {subject: 'PHYSICS'})[0].fig;
const open = (name: string) => drawnScene(figOf(name));
/** đọc số đầu tiên trong dòng số liệu có nhãn chứa `label` */
const read = (d: SceneData, label: string, p: P, t = 0, s: S = initialS(d), nth = 0) => {
  const v = d.readouts!.find((r) => r.label.includes(label))!.value(p, t, s);
  return Number([...v.matchAll(/[−-]?\d[\d.]*(?:,\d+)?/g)][nth][0].replace(/\./g, '').replace(',', '.').replace('−', '-'));
};
const near = (a: number, b: number, eps = 0.011) => expect(Math.abs(a - b), `${a} khác ${b}`).toBeLessThanOrEqual(eps + 2e-3 * Math.abs(b));
const rad = (x: number) => (x * Math.PI) / 180;
/** bước nhỏ, đủ đúng để làm chuẩn */
const run = (x: number, v: number, acc: (x: number, v: number) => number, t: number, stop: (x: number) => boolean = () => false) => {
  const h = 1e-4;
  let q = 0;
  for (; q < t - h / 2 && !stop(x); q += h) {
    const vm = v + (acc(x, v) * h) / 2;
    const xm = x + (v * h) / 2;
    x += vm * h;
    v += acc(xm, vm) * h;
  }
  return {x, v, t: q};
};
const arrows = (d: SceneData, p: P, t = 0, s: S = initialS(d)) => d.draw(p, t, s).filter((q): q is Line => q.t === 'line' && !!q.arrow);
const vec = (l: Line) => [l.x2 - l.x1, l.y2 - l.y1];

describe('bố cục và lời kể của mọi mô hình cơ học', () => {
  it.each(MINE)('%s: nhãn không đè, không cắt ở mọi góc của thanh trượt; lời kể ngắn, chỉ đổi khi sang giai đoạn khác', (name) => {
    const d = open(name);
    const bad = new Set<string>();
    for (const [p, t, s] of states(d, [0, 0.13, 0.6, 1], 30)) {
      layoutIssues(d, p, t, s).forEach((q) => bad.add(`${q} @ ${JSON.stringify(p)} t=${t}`));
      const say = d.tell!(p, t, s);
      if (say.length > 215 || say.length < 40 || (say.match(/[.!?](?=\s|$)/g) ?? []).length > 2 || /NaN|undefined|Infinity|—|–/.test(say)) bad.add(`lời kể ${say.length}: ${say}`);
      for (const r of d.readouts ?? []) if (/NaN|undefined|Infinity|∞/.test(r.value(p, t, s))) bad.add(`${r.label}: ${r.value(p, t, s)}`);
    }
    expect([...bad].slice(0, 5)).toEqual([]);
    if (d.time) {
      const [p, s] = [initialP(d), initialS(d)];
      const said = Array.from({length: 121}, (_, i) => d.tell!(p, (i / 120) * d.time!.max, s));
      expect(said.filter((q, i) => i && q !== said[i - 1]).length).toBeLessThanOrEqual(4);
    }
  }, 30_000); // quét mọi góc thanh trượt của mọi mô hình cơ học: ca nặng nhất (ba vật, hai ròng rọc) chạy ~7 s trên máy 4 nhân
});

describe('đòn bẩy', () => {
  it('moment hai bên, chiều nghiêng, khối lượng để cân bằng; vật ở đúng điểm tựa không làm quay', () => {
    const d = open('lever');
    const p0 = initialP(d);
    for (const [m0, d0, m1, d1] of [[3, 0.6, 5, 1], [10, 0.8, 0.5, 0.05], [4, 0.5, 2, 1], [5, 0, 2, 0.4]]) {
      const p: P = {...p0, m0, d0, m1, d1};
      near(read(d, 'sang trái', p), m0 * G * d0);
      near(read(d, 'sang phải', p), m1 * G * d1);
      const diff = m1 * d1 - m0 * d0;
      expect(d.tell!(p, 0, {})).toContain(Math.abs(diff) < 1e-9 ? 'nằm ngang' : `Đầu bên ${diff > 0 ? 'phải' : 'trái'} hạ xuống`);
      if (m0 * d0 > 0) {
        const q = {...p, m1: read(d, 'cân bằng', p)};
        expect(Math.abs(read(d, 'sang trái', q) - read(d, 'sang phải', q))).toBeLessThan(0.02 * m0 * G * d0);
      }
    }
  });
  it('lực ấn, điểm tựa ở đầu thanh với lực nâng: đọc đúng chiều', () => {
    expect((figOf('leverPress').loads as {force: boolean; up: boolean; press: boolean; side: number}[]).map((q) => [q.force, q.up, q.press, q.side])).toEqual([[true, false, true, -1], [false, false, false, 1]]);
    const d = open('leverEnd');
    const p = initialP(d);
    const [down, up] = [p.m0 * G * p.d0, p.F1 * p.d1];
    near(read(d, 'quay xuống', p), down);
    near(read(d, 'quay lên', p), up);
    near(read(d, 'cân bằng', p), down / p.d1, 0.02);
    // chưa cân bằng thì thanh đang quay, không lấy tổng lực làm lực của giá
    expect(d.readouts!.at(-1)!.value(p, 0, {})).toMatch(/chỉ tính được khi/);
    near(read(d, 'giá đỡ', {...p, m0: 4, d0: 0.5, F1: 20, d1: 1}), 20);
  });
});

it.each([['phải', 'leverEnd', (f: Fig) => f], ['trái', 'leverEnd', (f: Fig): Fig => ({...f, bar: [...(f.bar as number[])].reverse(), loads: (f.loads as {side: number}[]).map((q) => ({...q, side: -q.side}))})]] as const)('điểm tựa ở một đầu thanh: chỉ đầu bên %s lên xuống, đầu tựa đứng yên', (free, name, turn) => {
  const d = drawnScene(turn(figOf(name)));
  const p0 = initialP(d);
  for (const [F1, way] of [[5, 'hạ xuống'], [100, 'được nâng lên']] as const) {
    const p: P = {...p0, m0: 4, d0: 0.8, F1, d1: 1.8};
    const said = [d.tell!(p, 0, {}), ...d.draw(p, 0, {}).flatMap((q) => (q.t === 'text' && q.s.startsWith('Chưa cân bằng') ? [q.s] : []))];
    expect(said).toHaveLength(2);
    for (const q of said) expect(q.toLowerCase()).toContain(`đầu bên ${free} ${way}`);
    expect(said.join()).not.toMatch(new RegExp(`đầu bên ${free === 'phải' ? 'trái' : 'phải'} (hạ|được|nhấc)`, 'i'));
    near(read(d, way === 'hạ xuống' ? 'quay xuống' : 'quay lên', p), way === 'hạ xuống' ? 4 * G * 0.8 : F1 * 1.8);
  }
});

describe('mặt phẳng nghiêng', () => {
  const d = open('incline');
  const p0: P = {...initialP(d), x0: 60, len: 4};
  it('trượt khi và chỉ khi tan α > μ; tốc độ khớp tích phân từng bước, tới chân thì dừng hình', () => {
    for (const [al, mu] of [[30, 0.2], [45, 0], [20, 0.5], [26, 0.5], [27, 0.5]]) {
      const p: P = {...p0, al, mu};
      const a = G * (Math.sin(rad(al)) - mu * Math.cos(rad(al)));
      const v = read(d, 'Tốc độ', p, 0.5);
      if (Math.tan(rad(al)) <= mu) expect([v, read(d, 'Lực ma sát', p, 0.5)]).toEqual([0, Number((p.m * G * Math.sin(rad(al))).toFixed(2))]);
      else near(v, run(0, 0, () => a, 0.5).v);
    }
    const [v5, v6] = [read(d, 'Tốc độ', p0, 5), read(d, 'Tốc độ', p0, 6)];
    expect(v5).toBe(v6);
    const s = read(d, 'Trượt từ chỗ thả', p0);
    near(v5, Math.sqrt(2 * read(d, 'Gia tốc', p0) * s), 0.02);
  });
  it('đẩy lên dốc: ma sát quay xuống dốc nên hãm nhanh hơn; dừng rồi trượt lại hoặc nằm yên', () => {
    const p: P = {...p0, al: 30, mu: 0.2, v0: 3};
    const brake = G * (Math.sin(rad(30)) + 0.2 * Math.cos(rad(30)));
    near(read(d, 'Tốc độ', p, 0.2), 3 - brake * 0.2);
    expect(d.tell!(p, 0.2, {})).toContain('lao lên dốc');
    near(read(d, 'Tốc độ', p, 3 / brake + 0.3), G * (0.5 - 0.2 * Math.cos(rad(30))) * 0.3);
    expect(read(d, 'Tốc độ', {...p, mu: 0.8}, 2)).toBe(0);
  });
});

/** góc quay của viên bi hay bánh xe đang vẽ: từ tâm tới chấm đỏ trên bi, hoặc nan hoa đầu tiên của bánh */
const angleAt = (d: SceneData, p: P, t: number) => {
  const all = d.draw(p, t, initialS(d));
  const spoke = all.find((q, i): q is Line => q.t === 'line' && q.stroke === '#6F7783' && all[i - 1].t === 'circle');
  const red = all.findIndex((q) => q.t === 'circle' && q.fill === C.red);
  const ball = (spoke ? null : all.slice(0, red).reverse().find((q) => q.t === 'circle' && q.r > 20)) as Extract<Shape, {t: 'circle'}>;
  const [hub, mark] = spoke ? [[spoke.x1, spoke.y1], [spoke.x2, spoke.y2]] : [[ball.cx, ball.cy], [(all[red] as typeof ball).cx, (all[red] as typeof ball).cy]];
  return Math.atan2(mark[1] - hub[1], mark[0] - hub[0]);
};
const turned = (d: SceneData, p: P, t: number) => {
  let [sum, last] = [0, angleAt(d, p, 0)];
  for (let i = 1; i <= 400; i++) {
    const a = angleAt(d, p, (t * i) / 400);
    sum += Math.atan2(Math.sin(a - last), Math.cos(a - last));
    last = a;
  }
  return sum;
};

describe('vật lăn', () => {
  /** quả cầu đặc bán kính r: giải riêng lực và vòng quay từng bước, ma sát tại chỗ chạm chỉ biết trượt hay không */
  const sphere = (pull: number, press: number, mu: number, v0: number, t: number) => {
    const [h, r] = [1e-4, 0.1];
    let [v, w, x, th, f] = [v0, v0 / r, 0, 0, 0];
    for (let q = 0; q < t - h / 2; q += h) {
      const need = (2 / 7) * pull; // ma sát cần có để điểm chạm không trượt
      const sliding = Math.abs(v - w * r) > 1e-6 || Math.abs(need) > mu * press;
      f = sliding ? mu * press * Math.sign(v - w * r || need) : need;
      v += (pull - f) * h;
      w += (2.5 * f * h) / r;
      x += v * h;
      th += w * h;
    }
    return {v, x, roll: th * r, f};
  };
  it('bi trên dốc: đủ nhám thì a = 5/7 g sin α và ma sát nghỉ, dốc hơn mới trượt; quay khớp với quãng đường', () => {
    const fig = figOf('inclineGround');
    expect(fig.round).toBe(true);
    const d = drawnScene(fig);
    for (const [al, mu, v0] of [[30, 0.2, 0], [30, 0.1, 0], [10, 0.05, 0], [20, 0, 0], [30, 0.2, 2], [45, 0.1, 2]]) {
      const p: P = {...initialP(d), al, mu, v0, m: 2, len: 10, x0: 50};
      const q = sphere(G * Math.sin(rad(al)), G * Math.cos(rad(al)), mu, -v0, 0.6);
      near(read(d, 'Tốc độ', p, 0.6), Math.abs(q.v));
      near(read(d, 'Lực ma sát', p, 0.6), 2 * Math.abs(q.f));
      const slip = Math.tan(rad(al)) > 3.5 * mu;
      const kind = d.readouts!.find((r) => r.label === 'Bi đang')!.value(p, 0, {});
      expect(kind).toMatch(!slip ? /^lăn không trượt/ : mu ? /^vừa lăn vừa trượt/ : /^trượt mà không quay/);
      if (!slip) near(read(d, 'Gia tốc', p, 0.6), (5 / 7) * G * Math.sin(rad(al)));
      expect(d.tell!(p, 0.6, {})).toMatch(/^Bi /);
      expect(JSON.stringify([d.tell!(p, 0.6, {}), d.readouts!.map((r) => r.value(p, 0.6, {}))])).not.toMatch(slip ? /ma sát nghỉ/ : /ma sát trượt/);
      // quãng đường trên hình chia bán kính: bi lăn thì bằng đúng góc quay, bi trượt thì góc quay nhỏ hơn theo đúng phép giải
      const L = Math.min(500 / Math.cos(rad(al)), 250 / Math.sin(rad(al)));
      near(turned(d, p, 0.6) * (fig.dir as number), ((q.roll / 10) * L) / 25, 0.03);
    }
  });
  it('xe có bánh: thấy hai bánh quay đúng quãng đường, gọi là ma sát lăn, không có đồ thị ma sát; đọc lại nét đã nắn vẫn là xe', () => {
    const fig = figOf('cart');
    expect(fig.body).toBe('cart');
    const again = recognizeDrawn(recognizeDrawn(MORE.cart(3), {subject: 'PHYSICS'})[0].tidy.map((points) => ({points})), {subject: 'PHYSICS'})[0].fig;
    expect(again.body).toBe('cart');
    const d = drawnScene(fig);
    const p: P = {...initialP(d), F: 10, m: 2, mu: 0.05};
    near(read(d, 'Gia tốc', p), (10 - 0.05 * 20) / 2);
    const tires = (t: number) => d.draw(p, t, {}).filter((q): q is Extract<Shape, {t: 'circle'}> => q.t === 'circle' && q.fill === '#2B2823');
    expect(tires(0)).toHaveLength(2);
    near(turned(d, p, 0.8), (tires(0.8)[0].cx - tires(0)[0].cx) / tires(0)[0].r, 0.03);
    const all = JSON.stringify([d.draw(p, 0.8, {}), d.tell!(p, 0.8, {}), d.readouts!.map((r) => [r.label, r.value(p, 0.8, {})]), d.tryIt, d.see, d.note, d.sliders]);
    expect(all).toContain('ma sát lăn');
    expect(all).not.toMatch(/trượt|theo lực kéo F/);
  });
  it('khung lí thuyết của bi và xe nói đúng vật đang có: gia tốc, ma sát khớp số đo của mô hình', () => {
    const own = [open('inclineGround'), open('cart'), drawnScene({...figOf('push'), body: 'ball'})];
    expect(own.map((d) => d.theory)).toEqual(['DRAWN_INCLINE_BALL', 'DRAWN_PUSH_CART', 'DRAWN_PUSH_BALL']);
    expect([open('incline').theory, open('push').theory]).toEqual([undefined, undefined]);
    for (const d of own) {
      const th = theoryOf(d.theory!)!;
      const p: P = {...initialP(d), ...(d.theory === 'DRAWN_INCLINE_BALL' ? {al: 30, mu: 0.2} : {F: 12, mu: 0.1, m: 2})};
      near(Number(th.terms.a.val!({p, s: {}, t: 0})!.n), read(d, 'Gia tốc', p));
      near(Number((th.terms.fms ?? th.terms.tr).val!({p, s: {}, t: 0})!.n), read(d, 'Lực ma sát', p));
    }
  });
  it('bi kéo trên sàn: vẽ ra bi, lăn không trượt khi kéo không quá 3,5μN', () => {
    const d = drawnScene({...figOf('push'), body: 'ball'});
    for (const F of [5, 20, 30]) {
      const p: P = {...initialP(d), F, m: 2, mu: 0.3};
      const q = sphere(F / 2, G, 0.3, 0, 0.5);
      near(read(d, 'Tốc độ', p, 0.5), q.v);
      near(read(d, 'Lực ma sát', p, 0.5), 2 * q.f, 0.06);
    }
  });
});

describe('con lắc và lò xo', () => {
  it('con lắc đơn: chu kì, tốc độ, lực căng khớp tích phân ở cả biên độ lớn', () => {
    const d = open('pendulum');
    for (const [l, a0] of [[1, 10], [1.5, 80], [0.5, 45]]) {
      const p: P = {...initialP(d), l, a0};
      const acc = (x: number) => (-p.g / l) * Math.sin(x);
      const quarter = run(rad(a0), 0, acc, 9, (x) => x <= 0);
      near(read(d, 'Chu kì', p), 4 * quarter.t, 0.01);
      const t = 0.37 * 4 * quarter.t;
      const q = run(rad(a0), 0, acc, t);
      near(read(d, 'Tốc độ lúc này', p, t), Math.abs(q.v) * l, 0.03);
      near(read(d, 'căng dây lúc này', p, t), p.m * (p.g * Math.cos(q.x) + q.v ** 2 * l), 0.03);
      near(read(d, 'thấp nhất · ở biên', p), p.m * (p.g + quarter.v ** 2 * l), 0.03);
    }
  });
  it('lò xo thẳng đứng: lực đàn hồi bằng trọng lượng ở vị trí cân bằng, dù treo hay kê trên sàn', () => {
    for (const fig of [figOf('springHang'), {...figOf('springHang'), dir: -1}]) {
      const d = drawnScene(fig);
      const p = initialP(d);
      const T = 2 * Math.PI * Math.sqrt(p.m / p.k);
      near(read(d, 'Chu kì', p), T, 0.002);
      near(read(d, 'Lực đàn hồi', p, T / 4), p.m * G, 0.03);
      near(read(d, 'Lực đàn hồi', p, 0), p.m * G + (p.k * p.A) / 100);
      near(read(d, 'Lực đàn hồi', p, T / 2), Math.abs(p.m * G - (p.k * p.A) / 100), 0.02);
    }
  });
});

describe('vật trong chất lỏng', () => {
  it('lực đẩy theo thể tích chìm, các lực luôn cân bằng, đúng trạng thái', () => {
    for (const name of ['buoyFloat', 'buoySink', 'buoyHung']) {
      const d = open(name);
      for (const rho of [600, 1000, 2700]) for (const z of [0, 50, 100]) {
        const p: P = {...initialP(d), rho, rhoL: 1000, z};
        const [w, f, sub] = [read(d, 'Trọng lượng', p), read(d, 'Archimedes', p), read(d, 'thể tích chìm', p) / 100];
        near(w, rho * p.V * 1e-6 * G);
        near(f, 1000 * p.V * 1e-6 * G * sub);
        const rest = read(d, name === 'buoyHung' ? 'lực kế' : 'Đáy bình', p);
        if (name === 'buoyHung' || !z) near(f + rest, w, 0.02);
        if (name !== 'buoyHung' && !z) expect(d.tell!(p, 0, {})).toMatch(rho < 1000 ? /^Vật nổi/ : rho > 1000 ? /^Vật chìm/ : /^Vật lơ lửng/);
      }
    }
  });
});

describe('ròng rọc và hệ vật', () => {
  it('hai vật qua ròng rọc: gia tốc, lực căng; tới giới hạn thì dừng, không vật nào chui vào ròng rọc', () => {
    const d = open('pulleyTwo');
    for (const [m1, m2] of [[3, 5], [10, 0.5], [2, 2]]) for (const y0 of [-0.5, 0, 0.5]) {
      const p: P = {...initialP(d), m1, m2, y0};
      near(read(d, 'Gia tốc', p), (Math.abs(m2 - m1) * G) / (m1 + m2));
      near(read(d, 'Lực căng', p), (2 * m1 * m2 * G) / (m1 + m2));
      const wheel = d.draw(p, 6, {}).filter((q): q is Extract<Shape, {t: 'circle'}> => q.t === 'circle').reduce((a, b) => (b.r > a.r ? b : a));
      for (const l of arrows(d, p, 6).filter((q) => q.y2 > q.y1)) expect(l.y1).toBeGreaterThan(wheel.cy + wheel.r + 20);
    }
  });
  it('ròng rọc động và pa lăng: lực kéo bằng nửa trọng lượng, vật lên bằng nửa đoạn dây kéo và thấy lên trên hình', () => {
    const d = open('pulleyMove');
    const p: P = {...initialP(d), s: 0.8};
    near(read(d, 'Lực kéo', p), read(d, 'Trọng lượng', p) / 2);
    near(read(d, 'Vật lên cao', p), 0.4);
    const q = open('pa lăng: ròng rọc cố định và ròng rọc động');
    const weight = (s: number) => arrows(q, {...initialP(q), s, f: 1}).find((l) => l.stroke === C.blue)!.y1;
    const hand = (s: number) => q.draw({...initialP(q), s}, 0, {}).find((l) => l.t === 'circle' && l.grip) as Extract<Shape, {t: 'circle'}>;
    expect((weight(0) - weight(1)) / (hand(1).cy - hand(0).cy)).toBeCloseTo(0.5, 2);
  });
  it('bàn, hai vật nối dây và vật treo: gia tốc và từng lực căng', () => {
    const d = open('bàn, hai vật nối dây, ròng rọc mép bàn, vật treo');
    for (const [m1, m2, m3, mu] of [[1, 2, 3, 0], [0.5, 10, 4, 0.2], [3, 2, 2, 0.1]]) {
      const p: P = {...initialP(d), m1, m2, m3, mu};
      const a = Math.max(0, ((m3 - mu * (m1 + m2)) * G) / (m1 + m2 + m3));
      near(read(d, 'Vật m₃', p), a, 0.02);
      near(read(d, 'T₁', p), m1 * (a + mu * G), 0.05);
      near(read(d, 'T₂', p), m3 * (G - a), 0.05);
    }
    const still = {...initialP(d), m1: 3, m2: 3, m3: 2, mu: 0.5};
    expect(d.tell!(still, 1, {})).toContain('đứng yên');
    expect(d.readouts!.find((r) => r.label.includes('lên m₂'))!.value(still, 1, {})).toContain('ma sát nghỉ');
  });
  it('tay dời vật không vượt quá đường đi: không vật nào rời khỏi dốc', () => {
    const d = open('hai dốc chung đỉnh, hai vật');
    const p = initialP(d);
    for (const x0 of [-0.5, 0.5]) for (const al1 of [50, 75]) for (const r of d.readouts!.filter((q) => q.label.startsWith('Vật'))) expect(Number(r.value({...p, x0, al1, mu: 0}, 0, {}).match(/a = (\d+)/)![1])).toBeLessThan(11);
  });
});

describe('kéo vật, ném vật, rơi', () => {
  it('kéo vật: ma sát nghỉ bằng lực kéo tới ngưỡng rồi thôi tăng; F và Fms vẽ cùng tỉ lệ', () => {
    const d = open('push');
    for (const F of [2, 5.5, 6, 6.5, 20]) {
      const p: P = {...initialP(d), F, m: 2, mu: 0.3};
      near(read(d, 'Lực ma sát', p), Math.min(F, 6));
      near(read(d, 'Tốc độ', p, 0.5), (Math.max(0, F - 6) / 2) * 0.5);
      const flat = arrows(d, p).filter((l) => Math.abs(l.y1 - l.y2) < 0.1).map((l) => Math.abs(l.x2 - l.x1));
      if (flat.length === 2) near(flat[0] / flat[1], F / Math.min(F, 6), 0.02);
    }
  });
  it('ném: thời gian, tầm xa, độ cao khớp tích phân; ném chúc xuống không cao hơn chỗ ném', () => {
    expect(figOf('throwDown').num.a).toBeLessThan(-20);
    const d = open('throwFlat');
    for (const [v, a, h] of [[10, 0, 13], [20, 60, 0], [40, 85, 50], [12, -40, 20], [15, 30, 8]]) {
      const p: P = {...initialP(d), v, a, h};
      const vy = v * Math.sin(rad(a));
      const q = run(h, vy, () => -G, 30, (y) => y < 0);
      near(read(d, 'Thời gian bay', p), q.t, 0.02);
      near(read(d, 'Tầm xa', p), v * Math.cos(rad(a)) * q.t, 0.1);
      near(read(d, 'cao lớn nhất', p), vy > 0 ? h + vy ** 2 / 20 : h, 0.06);
      expect(d.time!.max).toBeGreaterThanOrEqual(q.t - 0.01);
      expect(d.tell!(p, d.time!.max, {})).toContain('vừa chạm đất');
    }
    expect(read(d, 'Thời gian bay', {...initialP(d), h: 0, a: -40})).toBe(0);
  });
  it('rơi: trong không khí thời gian và vận tốc chạm đất là số có lực cản', () => {
    const d = open('fall');
    const p: P = {...initialP(d), h: 80};
    const air = run(0, 0, (_, v) => 9.8 * (1 - (v / 74) ** 2), 30, (x) => x >= 80);
    near(read(d, 'Thời gian rơi', p, 0, {air: 'air', g: 'earth'}), air.t);
    near(read(d, 'chạm đất', p, 0, {air: 'air', g: 'earth'}), air.v, 0.03);
    near(read(d, 'Thời gian rơi', p, 0, {air: 'vac', g: 'moon'}), Math.sqrt(160 / 1.62));
  });
});

describe('va chạm, hợp lực, chuyển động tròn', () => {
  it('va chạm: động lượng giữ nguyên, tốc độ rời nhau bằng e lần tốc độ lại gần; vận tốc không về 0 ở đầu đệm', () => {
    const d = open('collide');
    for (const [m1, m2, v1, v2, e] of [[4, 2, 5, -1, 1], [1, 10, 8, -4, 0.5], [3, 3, 4, 0, 0]]) {
      const p: P = {...initialP(d), m1, m2, v1, v2, e};
      const [u1, u2] = [read(d, 'v₁′', p, 0, {}, 0), read(d, 'v₁′', p, 0, {}, 1)];
      near(m1 * u1 + m2 * u2, m1 * v1 + m2 * v2, 0.08);
      near(u2 - u1, e * (v1 - v2), 0.02);
      const say = d.draw(p, 6, {}).filter((q) => q.t === 'text' && / m\/s$/.test(q.s)).map((q) => Number((q as {s: string}).s.replace(/\u2060| m\/s/g, '').replace(',', '.').replace('−', '-')));
      near(say[0], u1, 0.06);
      near(say[1], u2, 0.06);
    }
  });
  it('hợp lực theo quy tắc hình bình hành; hai dây treo cân bằng với trọng lực', () => {
    const d = open('forces');
    for (const [F1, F2, a] of [[10, 8, 60], [6, 12, 150], [5, 5, 90]]) {
      const [F, f1, f2] = arrows(d, {...initialP(d), F1, F2, a}, 0, {mode: 'sum'}).map(vec);
      near(F[0], f1[0] + f2[0], 0.1);
      near(F[1], f1[1] + f2[1], 0.1);
      near(Math.hypot(...F) / Math.hypot(...f1), Math.hypot(F1 + F2 * Math.cos(rad(a)), F2 * Math.sin(rad(a))) / F1);
    }
    for (const [al, b] of [[60, 40], [20, 20], [80, 80]]) {
      const all = arrows(d, {...initialP(d), F1: 12, al, b}, 0, {mode: 'balance'}).map(vec);
      expect(all).toHaveLength(3);
      for (const k of [0, 1]) near(all.reduce((z, v) => z + v[k], 0), 0, 0.1);
    }
  });
  it('tròn đều: gia tốc luôn chỉ vào tâm, vận tốc vuông góc với bán kính', () => {
    const d = open('orbit');
    const p: P = {...initialP(d), r: 1.5, T: 2};
    for (const t of [0, 0.3, 1.1]) {
      const [v, a] = arrows(d, p, t, {mode: 'circle'});
      const [out, vv, aa] = [[v.x1 - 280, v.y1 - 160], vec(v), vec(a)];
      near(out[0] * vv[0] + out[1] * vv[1], 0, 1e-6);
      near(out[0] * aa[1] - out[1] * aa[0], 0, 1e-6);
      expect(out[0] * aa[0] + out[1] * aa[1]).toBeLessThan(0);
    }
    near(read(d, 'Gia tốc', p, 0, {mode: 'circle'}), (2 * Math.PI * 1.5 * (2 * Math.PI)) / 2 / 2);
  });
});

describe('cầm vật trên hình phấn', () => {
  const held = (name: string) => {
    const fig = figOf(name);
    const hit = recognizeDrawn(RIGS[name] ? RIGS[name][0](sketchPad(3)) : (MECH[name] ?? MORE[name])(3), {subject: 'PHYSICS'})[0];
    const d = drawnScene(fig);
    const was = {...initialP(d), ...initialS(d)};
    const grips = hit.grips!(hit.fig.num);
    /** cầm vật `name` rồi đưa tay đi (dx, dy): đại lượng nào đổi bao nhiêu */
    const pull = (who: string, dx: number, dy: number) => {
      const g = grips.find((q) => q.name === who)!;
      const from = {x: (g.box.x0 + g.box.x1) / 2, y: (g.box.y0 + g.box.y1) / 2};
      return Object.fromEntries(Object.entries(g.move({x: from.x + dx, y: from.y + dy}, from, was)).map(([k, v]) => [k, Number(v) - Number(was[k])]));
    };
    return {d, was, grips, pull};
  };

  it('mọi hệ vật ghép: mỗi vật một chỗ cầm, khóa có thật, đặt tay chưa đi thì không đổi', () => {
    for (const name of Object.keys(RIGS)) {
      const {d, grips, pull} = held(name);
      const bodies = (figOf(name) as unknown as {bodies: unknown[]}).bodies.length;
      expect(grips.filter((q) => /^vật/.test(q.name)).length, name).toBe(bodies);
      for (const g of grips) for (const [k, v] of Object.entries(pull(g.name, 0, 0))) {
        expect(d.sliders!.some((q) => q.key === k), `${name} ${g.name}: ${k}`).toBe(true);
        expect(v, `${name} ${g.name}: ${k}`).toBeCloseTo(0, 6);
      }
    }
  });

  it('vật đi theo tay: đòn bẩy, ròng rọc, chỗ thả trên dốc, lực kéo', () => {
    const lever = held('lever');
    // vật bên trái đưa ra xa điểm tựa (sang trái), vật bên phải đưa sang phải: cánh tay đòn đều dài ra
    expect(lever.pull('vật 1', -40, 0).d0).toBeGreaterThan(0);
    expect(lever.pull('vật 2', 40, 0).d1).toBeGreaterThan(0);
    const two = held('pulleyTwo');
    expect(two.pull('vật m₁', 0, -30).y0).toBeGreaterThan(0);
    expect(two.pull('vật m₂', 0, -30).y0).toBeLessThan(0);
    expect(held('pulleyOne').pull('đầu dây', 0, 30).s).toBeGreaterThan(0);
    expect(held('pulleyMove').pull('đầu dây', 0, -30).s).toBeGreaterThan(0);
    // dốc cao bên trái: xuống theo dốc (sang phải) là xa đỉnh hơn
    expect(held('incline').pull('vật', 40, 23).x0).toBeGreaterThan(0);
    const press = held('vật chồng lên vật, lực kéo vật dưới');
    expect(press.pull('lực F', 40, 0).F1).toBeGreaterThan(0);
  });

  it('kéo dọc dây con lắc đổi chiều dài, đưa ngang đổi góc', () => {
    const q = held('pendulum');
    expect(q.pull('quả nặng', 40, 70).l).toBeGreaterThan(0.1);
    expect(q.pull('quả nặng', 30, -17).a0).toBeGreaterThan(3);
    expect(q.pull('quả nặng', 8, -4).l).toBe(0);
  });
});
