import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {KINDS, drawnScene, recognizeDrawn} from '../utils/drawn';
import {chainsOf, crowd, isDecay, ripple, type Link} from '../utils/drawn/foodWeb';
import {solvePedigree, type Mode} from '../utils/drawn/genetics';
import type {Fig} from '../utils/drawn/mech';
import {shellsOf} from '../utils/drawn/sceneChemBio';
import {offspring} from '../utils/drawn/sceneCross';
import {artOf, bloodAt, CHAINS, heartAt} from '../utils/drawn/sceneLife';
import {fillH} from '../utils/drawn/more';
import {MOLS, cell, dirsOf, plateChange} from '../utils/drawn/sceneMore';
import {formulaOf, type Mole} from '../utils/drawn/vsepr';
import {recognizeLocal} from '../utils/inkConvert';
import {CELLS, anodeLitres, lateHydrogen, productMass} from '../utils/presets/hoaScene2';
import type {P, S, SceneData, Shape} from '../utils/presets/types';
import {BIO, CHEM, MORE, sketchPad, write} from './drawnInk.fixture';
import {GRIDS, MOLECULES, SUBJECT_OF, WEBS} from './lifeInk.fixture';

const read = (kind: string, name: string, p: P, s: S, d: SceneData, t = 0) => d.readouts!.find((r) => r.label.startsWith(name))!.value(p, t, s) ?? `thiếu ${kind} ${name}`;
const make = (kind: string, fig: Partial<Fig> = {}) => KINDS[kind].scene({kind, num: {}, ...fig} as Fig);

describe('phả hệ: tô kín, tô qua loa, gạch chéo đều là mắc bệnh; chữ ghi trong hình thì không', () => {
  const sick = (ink: ReturnType<(typeof BIO)[string]>) => ((recognizeDrawn(ink)[0]?.fig as unknown as {people?: {sick: boolean}[]})?.people ?? []).map((q) => (q.sick ? '#' : '.')).join('');
  it('12 nét tay khác nhau', () => {
    for (let s = 1; s <= 12; s++) {
      expect(sick(BIO.pedigree3(s)), `tô chưa tới mép, nét ${s}`).toBe('...#..#');
      const q = sketchPad(s, 0.7);
      const hatch = [-14, -5, 5, 14].map((k) => q.line([400 + Math.max(-18, k - 14), 260 + Math.min(18, k + 14)], [400 + Math.min(18, k + 14), 260 + Math.max(-18, k - 14)]));
      expect(sick([...BIO.pedigree(s), ...hatch]), `gạch chéo, nét ${s}`).toBe('...##');
      for (const w of ['A', 'AA', 'H', 'N']) expect(sick([...BIO.pedigree(s), ...write(q, 148, 250, 20, w)]), `chữ ${w}, nét ${s}`).toBe('...#.');
    }
  });
});

describe('pin điện hóa: tính lại bằng phương trình Nernst', () => {
  // thế điện cực chuẩn theo SGK Hóa học 12
  const E0: Record<string, [number, number, number]> = {Mg: [-2.356, 2, 24], Al: [-1.676, 3, 27], Zn: [-0.763, 2, 65], Fe: [-0.44, 2, 56], Ni: [-0.257, 2, 59], Cu: [0.34, 2, 64], Ag: [0.799, 1, 108]};
  it('suất điện động, cực âm, khối lượng đổi', () => {
    for (const L of Object.keys(E0)) for (const R of Object.keys(E0)) for (const cl of [0.01, 0.5, 2]) for (const cr of [0.01, 1]) {
      const e = (m: string, c: number) => E0[m][0] + ((8.314 * 298.15 * Math.LN10) / 96485 / E0[m][1]) * Math.log10(c);
      const q = cell({cl, cr, br: 0}, {L, R});
      expect(Math.abs(q.emf - Math.abs(e(L, cl) - e(R, cr))), `${L} ${R}`).toBeLessThan(2e-3);
      if (q.emf > 5e-3) expect(q.anode).toBe(e(L, cl) < e(R, cr) ? 'L' : 'R');
    }
    for (const m of Object.keys(E0)) expect(plateChange(m)).toBeCloseTo((0.1 / E0[m][1]) * E0[m][2], 9);
  });
  it('nhấc cầu muối thì hở mạch, hai cực như nhau thì không có dòng', () => {
    const d = make('galvanic', {pick: {L: 'Zn', R: 'Cu'}});
    const [p, s] = [initialP(d), initialS(d)];
    expect(d.tell!(p, 0, s)).toMatch(/zinc bên trái.*tan dần.*1,1 V/);
    expect(read('galvanic', 'Vôn kế', {...p, br: 60}, s, d)).toBe('0 V');
    expect(d.tell!({...p, br: 60}, 0, s)).toMatch(/mạch hở/);
    expect(d.tell!(p, 0, {L: 'Cu', R: 'Cu'})).toMatch(/Không có dòng điện/);
    expect(d.tell!({...p, cl: 0.01}, 0, {L: 'Cu', R: 'Cu'})).toMatch(/dung dịch bên trái loãng hơn/);
    expect(d.tell!(p, 0, {L: 'Ag', R: 'Zn'})).toMatch(/zinc bên phải dễ nhường/);
  });
});

describe('điện phân: tính lại theo định luật Faraday', () => {
  it('khối lượng, thể tích khí ở 25 °C, 1 bar; hết Cu²⁺ thì sinh H₂', () => {
    const F = 96485;
    const Vm = (8.314 * 298.15) / 100; // L/mol ở 1 bar
    for (const I of [0.5, 2, 10]) for (const tm of [1, 30, 120]) {
      const ne = (I * tm * 60) / F;
      expect(productMass(CELLS.al2o3, I, tm)).toBeCloseTo((26.982 * I * tm * 60) / (3 * F), 6);
      expect(productMass(CELLS.cuso4, I, tm)).toBeCloseTo(63.546 * Math.min(0.25, ne / 2), 6);
      expect(anodeLitres(CELLS.cuso4, I, tm) / ((ne / 4) * Vm)).toBeCloseTo(1, 3);
      expect(anodeLitres(CELLS.nacl, I, tm) / ((ne / 2) * Vm)).toBeCloseTo(1, 3);
      expect(lateHydrogen(CELLS.cuso4, I, tm)).toBeCloseTo(Math.max(0, ne / 2 - 0.25) * 24.79, 6);
    }
    const d = make('electrolysis');
    const [p, s] = [initialP(d), initialS(d)];
    expect(d.tell!(p, 0, s)).toMatch(/copper bám/);
    expect(d.tell!({...p, I: 10, tm: 120}, 0, s)).toMatch(/Cu²⁺ đã hết.*hydrogen/);
    expect(read('electrolysis', 'Ở cathode', {...p, I: 10, tm: 120}, s, d)).toMatch(/^2H⁺/);
    expect(d.tell!(p, 0, {cell: 'nacl'})).toMatch(/chlorine/);
  });
});

describe('di truyền: đếm lại bằng cách ghép từng allele', () => {
  it('tỉ lệ kiểu hình một, hai gene, gene trên X, nhóm máu', () => {
    const tally = (list: string[]) => Object.fromEntries([...new Set(list)].map((w) => [w, list.filter((q) => q === w).length / list.length]));
    const got = (a: string, b: string, mode: '' | 'x' | 'abo' = '', half = false) => {
      const {pheno} = offspring(a, b, mode, half);
      const n = pheno.reduce((s, q) => s + q[1], 0);
      return Object.fromEntries(pheno.map(([w, k]) => [w, k / n]));
    };
    const two = [0, 1].flatMap((i) => [0, 1].map((j) => [i, j]));
    for (const a of ['AA', 'Aa', 'aa']) for (const b of ['AA', 'Aa', 'aa']) {
      expect(got(a, b)).toEqual(tally(two.map(([i, j]) => (a[i] + b[j] === 'aa' ? 'xanh' : 'vàng'))));
      expect(got(a, b, '', true)).toEqual(tally(two.map(([i, j]) => ['hoa trắng', 'hoa hồng', 'hoa đỏ'][[a[i], b[j]].filter((c) => c === 'A').length])));
      for (const c of ['BB', 'Bb', 'bb']) expect(got(a + 'Bb', b + c)).toEqual(tally(two.flatMap(([i, j]) => two.map(([k, l]) => `${a[i] + b[j] === 'aa' ? 'xanh' : 'vàng'}, ${'Bb'[k] + c[l] === 'bb' ? 'nhăn' : 'trơn'}`))));
    }
    for (const m of ['MM', 'Mm', 'mm']) for (const f of ['MY', 'mY']) expect(got(m, f, 'x')).toEqual(tally(two.map(([i, j]) => `${f[j] === 'Y' ? 'đực' : 'cái'} mắt ${(m[i] + f[j]).includes('M') ? 'đỏ' : 'trắng'}`)));
    const blood = (g: string) => `nhóm máu ${[...'PQ'].filter((c) => g.includes(c)).map((c) => ({P: 'A', Q: 'B'})[c]).join('') || 'O'}`;
    for (const a of ['PP', 'Pi', 'QQ', 'Qi', 'PQ', 'ii']) for (const b of ['Pi', 'PQ', 'ii']) expect(got(a, b, 'abo')).toEqual(tally(two.map(([i, j]) => blood(a[i] + b[j]))));
  });
  it('200 con bốc ngẫu nhiên lệch không quá 3 lần độ lệch chuẩn; lời kể đổi theo chặng', () => {
    const d = make('cross', {pick: {p1: 'Aa', p2: 'Aa'}});
    const [p, s] = [initialP(d), initialS(d)];
    const say = [0, 3, 15, 25].map((t) => d.tell!(p, t, s));
    expect(new Set(say).size).toBe(4);
    const yellow = Number(say[3].match(/(\d+) vàng/)![1]);
    expect(Math.abs(yellow - 150)).toBeLessThan(3 * Math.sqrt(200 * 0.75 * 0.25));
    expect(d.tell!(p, 25, {p1: 'AA', p2: 'aa'})).toMatch(/tất cả đều vàng/);
    expect(read('cross', 'Tỉ lệ kiểu gene', p, s, d)).toBe('1 AA : 2 Aa : 1 aa');
  });
  it('phả hệ: thử mọi cách gán kiểu gene cho bố, mẹ, con rồi so với máy', () => {
    const forms: Record<Mode, (male: boolean, g: string) => boolean | null> = {
      ar: (_m, g) => g === 'aa', ad: (_m, g) => g.includes('A'), xr: (m, g) => (m ? g[0] === 'a' : g === 'aa'), xd: (_m, g) => g.includes('A'), y: (m, g) => m && g[1] === 'a',
    };
    const all = (mode: Mode, male: boolean) => (mode === 'y' ? (male ? ['XA', 'Xa'] : ['XX']) : mode[0] === 'x' && male ? ['AY', 'aY'] : ['AA', 'Aa', 'aA', 'aa']);
    const born = (mode: Mode, dad: string, mom: string, male: boolean) => (mode === 'y' ? [male ? `X${dad[1]}` : 'XX'] : [...mom].flatMap((x) => (mode[0] === 'x' ? [male ? x + 'Y' : x + dad[0]] : [...dad].map((y) => x + y))));
    for (const mode of ['ar', 'ad', 'xr', 'xd', 'y'] as Mode[])
      for (let bits = 0; bits < 16; bits++) {
        const [dad, mom, son, girl] = [1, 2, 4, 8].map((b) => !!(bits & b));
        const can = all(mode, true).filter((g) => !!forms[mode](true, g) === dad).some((D) => all(mode, false).filter((g) => !!forms[mode](false, g) === mom).some((M) => ([[true, son], [false, girl]] as const).every(([male, sick]) => born(mode, D, M, male).some((g) => !!forms[mode](male, g) === sick))));
        const people = [{male: true, sick: dad}, {male: false, sick: mom}, {male: true, sick: son, dad: 0, mom: 1}, {male: false, sick: girl, dad: 0, mom: 1}];
        expect(solvePedigree(people as never, [[0, 1]], mode, 0.05).ok, `${mode} ${bits}`).toBe(can);
      }
  });
  it('phả hệ: giả thuyết sai thì lời kể nói đúng người gây mâu thuẫn', () => {
    const d = KINDS.pedigree.scene(recognizeDrawn(BIO.pedigree(3), {subject: 'BIOLOGY'})[0].fig);
    const [p, s] = [initialP(d), initialS(d)];
    expect(d.tell!(p, 0, {...s, mode: 'xr'})).toMatch(/^Loại giả thuyết .*con gái II\.2 mắc bệnh/);
    expect(d.tell!(p, 0, {...s, mode: 'y'})).toMatch(/II\.2 là nữ mà mắc bệnh/);
    expect(d.tell!(p, 0, {...s, who: '0'})).toMatch(/I\.1 là nam không mắc bệnh.*Aa/);
  });
});

describe('nguyên tử và phân tử', () => {
  it('20 nguyên tố đầu: số lớp là chu kì, electron ngoài cùng là nhóm', () => {
    const group = [1, 8, 1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 7, 8, 1, 2];
    const period = [1, 1, ...Array(8).fill(2), ...Array(8).fill(3), 4, 4];
    for (let z = 1; z <= 20; z++) {
      const sh = shellsOf(z);
      expect(sh.reduce((a, b) => a + b, 0)).toBe(z);
      expect(sh.length).toBe(period[z - 1]);
      expect(sh[sh.length - 1]).toBe(z === 2 ? 2 : group[z - 1]);
    }
    const d = make('bohr', {num: {z: 11, e: 11}, drawn: [2, 8, 1]} as Partial<Fig>);
    expect(d.tell!({z: 11, e: 11}, 0, {})).toMatch(/2, 8, 1.*dễ nhường/);
    expect(d.tell!({z: 11, e: 10}, 0, {})).toMatch(/Thiếu 1 electron.*ion dương.*neon/);
    expect(d.tell!({z: 11, e: 12}, 0, {})).toMatch(/không gặp/);
    expect(d.tell!({z: 17, e: 18}, 0, {})).toMatch(/Thừa 1 electron.*ion âm.*argon/);
  });
  it('chữ ở đầu mạch chưa đọc được thì lời kể nói rõ là đang tạm coi, chọn nhóm rồi thì thôi', () => {
    const d = KINDS.organic.scene(recognizeDrawn(CHEM.phenol(3), {subject: 'CHEMISTRY'})[0].fig);
    const [p, s] = [initialP(d), initialS(d)];
    expect(d.tell!(p, 0, s)).toMatch(/chưa đọc được/);
    expect(d.tell!(p, 0, {...s, g0: 'OH'})).toMatch(/^Phân tử phenol có 6 carbon, 6 hydrogen, 1 oxygen.*bằng nhau\.$/);
  });
  it('hướng liên kết đúng góc, cặp electron đủ octet, hai nguyên tử không dính vào nhau', () => {
    const val: Record<string, number> = {H: 1, C: 4, N: 5, O: 6, S: 6, P: 5, F: 7, Cl: 7, B: 3};
    for (const [k, m] of Object.entries(MOLS)) {
      const {e, lone} = dirsOf(m);
      for (const v of [...e, ...lone]) expect(Math.hypot(...v), k).toBeCloseTo(1, 1);
      if (e.length > 1) expect((Math.acos(e[0].reduce((s, x, i) => s + x * e[1][i], 0)) * 180) / Math.PI, k).toBeCloseTo(m.ang, 0);
      expect(val[m.c] - m.o.reduce((a, b) => a + b, 0), k).toBe(2 * m.lone);
      const d = make('lewis', {mol: k} as Partial<Fig>);
      if (e.length === 1) {
        const big = d.draw({...initialP(d), lone: 0}, 0, initialS(d)).filter((q) => q.t === 'circle' && q.gdir === 'r' && q.r > 12) as {cx: number; cy: number; r: number}[];
        const [a, b] = big.slice(-2);
        expect(Math.hypot(a.cx - b.cx, a.cy - b.cy), k).toBeGreaterThan(a.r + b.r + 6);
      }
    }
  });
});

describe('tuần hoàn', () => {
  it('máu đổi oxygen đúng chỗ, mỗi vòng qua đúng một lá phổi, vòng sau qua lá kia', () => {
    const lap = (n: number) => Array.from({length: 400}, (_, i) => bloodAt(n + i / 400));
    const order = lap(0).map((q) => q.at).filter((w, i, a) => w !== a[i - 1]);
    expect(order.filter((w) => w.startsWith('tâm'))).toEqual(['tâm thất trái', 'tâm nhĩ phải', 'tâm thất phải', 'tâm nhĩ trái', 'tâm thất trái'].slice(0, order.filter((w) => w.startsWith('tâm')).length));
    for (const q of [...lap(0), ...lap(1)]) {
      if (q.at === 'động mạch phổi' || q.at === 'tĩnh mạch chủ') expect(q.o2).toBeLessThan(80);
      if (q.at === 'tĩnh mạch phổi' || q.at === 'động mạch chủ') expect(q.o2).toBeGreaterThan(90);
    }
    const lungs = [0, 1].map((n) => lap(n).filter((q) => q.at === 'mao mạch phổi').map((q) => q.p[0]));
    expect(Math.max(...lungs[0])).toBeLessThan(320);
    expect(Math.min(...lungs[1])).toBeGreaterThan(320);
  });
  it('tâm nhĩ co trước, tâm thất co sau, không bao giờ co cùng lúc; nhịp đúng tần số', () => {
    for (const hr of [40, 75, 180]) {
      const run = Array.from({length: 6000}, (_, i) => heartAt(i / 100, hr));
      expect(run.some((q) => q.atria > 0 && q.ventr > 0)).toBe(false);
      expect(run.filter((q, i) => i && q.ventr > 0 && run[i - 1].ventr === 0).length).toBe(hr);
    }
  });
});

describe('chuỗi và lưới thức ăn', () => {
  const chain = (n: number): Link[] => Array.from({length: n - 1}, (_, i) => [i, i + 1]);
  it('năng lượng mỗi bậc, mất một loài thì ảnh hưởng xen kẽ xuống dưới và mất dần lên trên', () => {
    const names = CHAINS[5];
    const d = make('chain', {names} as Partial<Fig>);
    const [p, s] = [initialP(d), initialS(d)];
    expect(read('chain', 'Năng lượng', {...p, e0: 50000, eff: 20}, s, d)).toBe('80 kcal (0,16%)');
    const v = crowd(names, chain(5), 2, 14);
    expect([v[1] > 1.04, v[0] < 0.96, v[3] < 0.06, v[4] < 0.06]).toEqual([true, true, true, true]);
    // loài ăn ếch mất trước, loài bậc trên nữa mất sau
    const die = (i: number) => Array.from({length: 140}, (_, k) => k / 10).find((t) => crowd(names, chain(5), 2, t)[i] < 0.06)!;
    expect(die(3)).toBeLessThan(die(4));
    expect([0, 3, 14].map((t) => d.tell!(p, t, {cut: '2'}))[0]).toMatch(/chưa kịp đổi/);
    expect(d.tell!(p, 14, {cut: '2'})).toMatch(/châu chấu tăng vì ít bị ăn hơn; rắn mất theo vì hết thức ăn.*cỏ giảm/);
    expect(read('chain', 'Năng lượng', p, {cut: '2'}, d, 14)).toBe('0 kcal');
  });
  it('loài ăn nhiều thứ vẫn trụ; mất sinh vật phân giải thì cây thiếu chất khoáng', () => {
    const names = ['Cỏ', 'Thỏ', 'Chuột', 'Cáo', 'Vi khuẩn'];
    const links: Link[] = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]];
    expect(chainsOf(names, links)).toHaveLength(2);
    const v = crowd(names, links, 1, 14);
    expect(v[3]).toBeGreaterThan(0.3);
    expect(ripple(names, links, 1, v)).toMatch(/cáo chỉ giảm vì còn nguồn thức ăn khác/);
    expect(ripple(names, links, 4, crowd(names, links, 4, 14))).toMatch(/cỏ giảm vì đất thiếu chất khoáng/);
  });
  it('tên loài ra đúng hình', () => {
    const want = {Tảo: 'algae', 'Bọ ngựa': 'insect', Hổ: 'tiger', 'Rắn hổ mang': 'snake', Mèo: 'cat', Cáo: 'fox', 'Chó sói': 'wolf', Nhện: 'spider', 'Chim sâu': 'bird', 'Đại bàng': 'eagle', Ngựa: 'goat', 'Cỏ': 'plant'};
    expect(Object.fromEntries(Object.keys(want).map((q) => [q, artOf(q)]))).toEqual(want);
    for (const c of Object.values(CHAINS)) expect(c.every((q) => artOf(q) && !isDecay(q))).toBe(true);
  });
});

// ------------------------------------------------------------------ mọi mô hình của phần này: chữ, vật cầm, lời kể
const figs: [string, Fig][] = [];
const add = (name: string, ink: Parameters<typeof recognizeDrawn>[0], o: Parameters<typeof recognizeDrawn>[1]) => {
  const fig = recognizeDrawn(ink, o)[0]?.fig;
  if (fig) figs.push([name, fig]);
};
for (const [k, f] of Object.entries(CHEM)) add(k, f(3), {subject: 'CHEMISTRY'});
for (const [k, f] of Object.entries(BIO)) add(k, f(3), {subject: 'BIOLOGY'});
for (const [k, f] of Object.entries(MORE)) if (/^(lewis|electrol|galv|cross|circul|chain)/.test(k)) add(k, f(3), {subject: /^(lewis|electrol|galv)/.test(k) ? 'CHEMISTRY' : 'BIOLOGY'});
for (const [g, set] of Object.entries({MOLECULES, WEBS, GRIDS})) for (const [k, c] of Object.entries(set)) add(k, c.draw(sketchPad(3)), {typed: c.typed, subject: SUBJECT_OF[g as 'WEBS']});
const MINE = ['organic', 'bohr', 'lewis', 'mole', 'electrolysis', 'galvanic', 'pedigree', 'cross', 'circulation', 'chain', 'web'];
const mine = figs.filter(([, f]) => MINE.includes(f.kind));

type Text = Extract<Shape, {t: 'text'}>;
const boxOf = (q: Text) => {
  const size = q.size ?? 12;
  const w = [...q.s].reduce((a, c) => a + (/[₀-₉⁰¹²³⁴-⁹⁺⁻ᴬᴮᵃ]/.test(c) ? 0.34 : /[ilIjtf.,:;'|()\s]/.test(c) ? 0.3 : /[MWmw]/.test(c) ? 0.85 : 0.56), 0) * size;
  const x0 = q.x - (q.anchor === 'start' ? 0 : q.anchor === 'end' ? w : w / 2);
  return {x0, x1: x0 + w, y0: q.y - 0.72 * size, y1: q.y + 0.1 * size};
};
const states = (d: SceneData): [P, S][] => {
  const [p, s] = [initialP(d), initialS(d)];
  return [[p, s], ...(d.sliders ?? []).flatMap((q) => [q.min, (q.min + q.max) / 2, q.max].map((v): [P, S] => [{...p, [q.key]: Math.round(v / q.step) * q.step}, s])), ...(d.toggles ?? []).map((q): [P, S] => [{...p, [q.key]: q.value ? 0 : 1}, s]), ...(d.choices ?? []).flatMap((q) => q.options.map(([v]): [P, S] => [p, {...s, [q.key]: v}]))];
};

describe('mọi mô hình Hóa, Sinh vẽ tay', () => {
  it('đủ các loại', () => expect([...new Set(mine.map(([, f]) => f.kind))].sort()).toEqual([...MINE].sort()));
  it('chữ không ra ngoài khung, không đè nhau, đủ lớn', () => {
    const bad = new Set<string>();
    for (const [name, fig] of mine) {
      const d = KINDS[fig.kind].scene(fig);
      const [W, H] = d.viewBox;
      for (const [p, s] of states(d)) for (const t of [0, 1.7, 0.45 * (d.time?.max ?? 0), d.time?.max ?? 0]) {
        const texts = d.draw(p, t, s).filter((q): q is Text => q.t === 'text' && !!q.s.trim());
        for (const q of texts) {
          const b = boxOf(q);
          if (b.x0 < 0 || b.x1 > W || b.y0 < 0 || b.y1 > H) bad.add(`${name}: "${q.s}" ra ngoài khung`);
          if ((q.size ?? 12) < 11) bad.add(`${name}: "${q.s}" cỡ ${q.size}`);
        }
        // kí hiệu nguyên tử, ion, electron nằm trên quả cầu nên có thể đi ngang nhau
        const words = texts.filter((q) => q.s.length > 3 && !/[⁺⁻]$/.test(q.s)).map((q) => ({q, b: boxOf(q)}));
        words.forEach((a, i) => words.slice(i + 1).forEach((c) => {
          const [ox, oy] = [Math.min(a.b.x1, c.b.x1) - Math.max(a.b.x0, c.b.x0), Math.min(a.b.y1, c.b.y1) - Math.max(a.b.y0, c.b.y0)];
          if (ox > 2 && oy > 2) bad.add(`${name}: "${a.q.s}" đè "${c.q.s}"`);
        }));
      }
    }
    expect([...bad]).toEqual([]);
  });
  it('vật cầm luôn nằm trong khung ở cả hai đầu và khoảng giữa', () => {
    for (const [name, fig] of mine) {
      const d = KINDS[fig.kind].scene(fig);
      expect(d.grip, name).toBeTruthy();
      const [W, H] = d.viewBox;
      for (const [p, s] of states(d)) for (const t of [0, 3]) {
        const mark = d.draw(p, t, s).find((q) => q.t === 'circle' && q.grip) as {cx: number; cy: number} | undefined;
        const at = d.grip!.show?.(p, s, t) ?? (mark ? [mark.cx, mark.cy] : d.grip!.at?.(p, s, t));
        if (at) expect(at[0] >= 0 && at[0] <= W && at[1] >= 0 && at[1] <= H, `${name} ${at}`).toBe(true);
      }
    }
  });
  it('lời kể: có thật, ngắn, không dựa vào màu, đủ lâu để đọc kịp', () => {
    const bad = new Set<string>();
    for (const [name, fig] of mine) {
      const d = KINDS[fig.kind].scene(fig);
      for (const [p, s] of states(d)) {
        const say = d.tell!(p, 0.4 * (d.time?.max ?? 0), s);
        if (say.length < 30 || say.length > 230) bad.add(`${name} (${say.length}): ${say}`);
        if (say.split(/[.!?](?:\s|$)/).filter(Boolean).length > 2) bad.add(`${name} quá 2 câu: ${say}`);
        if (/NaN|undefined|Infinity|—|–|như hình/.test(say)) bad.add(`${name}: ${say}`);
        if (fig.kind !== 'cross' && /(^|\s)(màu|đỏ|xanh|vàng|tím|cam|trắng|đen)(\s|[,.;]|$)/.test(say)) bad.add(`${name} dùng màu: ${say}`);
      }
      const T = d.time?.max ?? 0;
      const [p, s] = [initialP(d), initialS(d)];
      const cut = d.choices?.find((q) => q.key === 'cut') ? {...s, cut: '1'} : s;
      const run = Array.from({length: 400}, (_, i) => d.tell!(p, (i * T) / 400, cut));
      const turns = run.filter((q, i) => i && q !== run[i - 1]).length;
      if (turns > 6) bad.add(`${name}: đổi ${turns} lần trong ${T} s`);
    }
    expect([...bad]).toEqual([]);
  });
});

describe('công thức Lewis: bộ đọc chữ hay đọc O thành C, và người dạy hay vẽ khung thiếu H', () => {
  const read = (ink: {points: {x: number; y: number}[]}[]) => (idx: number[]) => recognizeLocal(idx.map((i) => ink[i]) as never).lines.map((l) => l.latex).join(' ');
  it.each([['lewisWater', 'H2O'], ['lewisCO2', 'CO2'], ['lewisMethane', 'CH4'], ['lewisAmmonia', 'NH3'], ['lewisN2', 'N2']])('%s đọc chữ bằng bộ đọc thật ra đúng %s', (name, mol) => {
    for (let s = 1; s <= 8; s++) {
      const ink = MORE[name](s);
      expect(recognizeDrawn(ink, {subject: 'CHEMISTRY', read: read(ink)})[0].fig, `nét ${s}`).toMatchObject({kind: 'lewis', mol});
    }
  });
  it('khung C, C–O, C≡C thêm H cho đủ hóa trị và trung hòa; CO, CN⁻, CO₃²⁻ giữ nguyên', () => {
    const chain = (els: string[], order: number[]): Mole => ({atoms: els.map((el, i) => ({el, x: 100 * i, y: 0})), bonds: order.map((n, i) => [i, i + 1, n])});
    for (const [m, f] of [[chain(['C', 'C', 'C'], [1, 1]), 'C₃H₈'], [chain(['C', 'C', 'O'], [1, 1]), 'C₂H₆O'], [chain(['C', 'C'], [3]), 'C₂H₂'], [chain(['C', 'C', 'N'], [1, 3]), 'C₂H₃N'], [chain(['C', 'O'], [3]), 'CO'], [chain(['C', 'N'], [3]), 'CN⁻']] as const) expect(formulaOf(fillH(m))).toBe(f);
    const carbonate: Mole = {atoms: [{el: 'C', x: 0, y: 0}, {el: 'O', x: 0, y: -90}, {el: 'O', x: 80, y: 50}, {el: 'O', x: -80, y: 50}], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]]};
    expect(fillH(carbonate)).toBe(carbonate);
    // H thêm vào không chồng lên nguyên tử khác
    const g = fillH(chain(['C', 'C', 'C', 'C'], [1, 1, 1]));
    g.atoms.forEach((a, i) => g.atoms.forEach((b, j) => i < j && expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(45)));
  });
});

describe('vật trên hình phấn đi theo tay, đúng chiều', () => {
  const held = (name: string) => {
    const [hit] = recognizeDrawn(MORE[name](1), {subject: name.startsWith('circulation') ? 'BIOLOGY' : undefined});
    const d = drawnScene(hit.fig);
    const was = {...initialP(d), ...initialS(d)};
    /** đặt tay giữa vật `who` rồi đưa đi (dx, dy) */
    return (who: string, dx: number, dy: number) => {
      const g = hit.grips!(hit.fig.num).find((q) => q.name === who)!;
      const from = {x: (g.box.x0 + g.box.x1) / 2, y: (g.box.y0 + g.box.y1) / 2};
      const out = g.move({x: from.x + dx, y: from.y + dy}, from, was);
      return (k: string) => Number(out[k]) - Number(was[k]);
    };
  };
  it('kéo lên, kéo ra, quay đúng hướng', () => {
    expect(held('fall')('vật rơi', 0, -60)('h')).toBeGreaterThan(0);
    expect(held('throwUp')('mũi tên vận tốc', 0, -60)('a')).toBeGreaterThan(0);
    expect(held('collide')('xe bên trái', 0, -60)('m1')).toBeGreaterThan(0);
    expect(held('collide')('vận tốc xe bên phải', 40, 0)('v2')).toBeGreaterThan(0);
    expect(held('charges')('điện tích bên trái', -60, 0)('d')).toBeGreaterThan(0);
    expect(held('charges')('điện tích bên phải', 60, 0)('d')).toBeGreaterThan(0);
    expect(held('forces')('lực F₂', -60, -20)('a')).toBeGreaterThan(0);
    expect(held('forces')('lực F₁', 60, 0)('F1')).toBeGreaterThan(0);
    expect(held('strings')('đầu dây trái', -60, 0)('al')).toBeGreaterThan(0);
    expect(held('strings')('đầu dây phải', 60, 0)('b')).toBeGreaterThan(0);
    expect(held('orbit')('vật quay', 40, -40)('r')).toBeGreaterThan(0);
  });
  it('hồng cầu tới đúng chỗ tay đặt trên sơ đồ', () => {
    const go = held('circulation');
    // hình mẫu: phổi ở (300, 110), cơ thể ở (300, 480); tim ở giữa
    for (const [dx, dy, at] of [[0, -240, 'mao mạch phổi'], [0, 140, 'mao mạch các cơ quan']] as const) {
      const c = go('tâm thất trái', dx - 30, dy - 27.5)('c');
      expect(bloodAt(c / 100).at).toBe(at);
    }
  });
});
