/** Cảnh Sinh học cho các hình đọc thêm: sơ đồ lai (khung Punnett), sơ đồ tuần hoàn, chuỗi thức ăn. */
import {C, arrow, f1, gripMark, ln, poly, shadeHex, sig4, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import {ball, rabbit, type XY} from './look';
import type {Fig} from './mech';
import {W, slider} from './sceneMech';

// ------------------------------------------------------------------ sơ đồ lai
/** giao tử theo thứ tự viết quen dùng: 1 gene → 2, 2 gene → 4 (giữ cả giao tử trùng để khung đủ ô) */
export const gametes = (g: string): string[] => (g.length === 2 ? [g[0], g[1]] : [0, 1].flatMap((i) => [2, 3].map((j) => g[i] + g[j])));
const join = (a: string, b: string) => [...a].map((x, i) => (x < b[i] ? x + b[i] : b[i] + x)).join('');
/** hạt vàng (A) hay xanh (a), vỏ trơn (B) hay nhăn (b) */
const look = (g: string) => ({yellow: g.includes('A'), smooth: g.length < 4 || g.includes('B')});
const word = (g: string) => {
  const q = look(g);
  return `${q.yellow ? 'vàng' : 'xanh'}${g.length === 4 ? (q.smooth ? ', trơn' : ', nhăn') : ''}`;
};
export const offspring = (a: string, b: string) => {
  const all = gametes(a).flatMap((x) => gametes(b).map((y) => join(x, y)));
  const count = (f: (g: string) => string) => {
    const m = new Map<string, number>();
    all.forEach((g) => m.set(f(g), (m.get(f(g)) ?? 0) + 1));
    return [...m.entries()].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1));
  };
  const k = (v: [string, number][]) => {
    const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
    const d = v.reduce((s, q) => gcd(s, q[1]), 0) || 1;
    return v.map(([g, n]): [string, number] => [g, n / d]);
  };
  return {all, geno: k(count((g) => g)), pheno: k(count(word))};
};
const pea = (x: number, y: number, r: number, g: string): Shape[] => {
  const q = look(g);
  const col = q.yellow ? '#E8BE3A' : '#6FAE3F';
  if (q.smooth) return ball(x, y, r, col);
  const pts = Array.from({length: 25}, (_, i): XY => {
    const a = (i * Math.PI) / 12;
    const k = r * (1 + 0.13 * Math.sin(a * 6));
    return [x + k * Math.cos(a), y + k * Math.sin(a)];
  });
  return [poly(pts, {fill: col, grad: [shadeHex(col, 0.35), col, shadeHex(col, -0.35)], stroke: shadeHex(col, -0.5), w: 1.1, close: true}), ...[-0.4, 0.15, 0.5].map((k): Shape => ({t: 'path', d: `M${x - r * 0.55} ${y + r * k} q${r * 0.5} ${-r * 0.35} ${r * 1.05} 0`, stroke: shadeHex(col, -0.4), w: 1}))];
};
/** cây đậu mang quả mở cho thấy hạt */
const plant = (x: number, y: number, g: string, sway: number): Shape[] => {
  const s = sway * 3;
  const leaf = (lx: number, ly: number, d: 1 | -1): Shape => ({t: 'path', d: `M${lx} ${ly} q${d * 12} -15 ${d * 30} -9 q${-d * 8} 17 ${-d * 30} 9 Z`, fill: '#5E9A3C', grad: ['#9CCB72', '#4C8230'], stroke: '#3C6A26', w: 0.9});
  const pod = [-2, -1, 0, 1, 2].flatMap((i) => pea(x + 8 + i * 13, y - 40, 6.4, g));
  return [
    {t: 'path', d: `M${x - 34} ${y} l6 26 h56 l6 -26 Z`, fill: '#B8734F', grad: ['#D9966F', '#8E5236'], stroke: '#6E3E28', w: 1.1},
    {t: 'path', d: `M${x} ${y} Q${x - 6} ${y - 40} ${x + s} ${y - 96}`, stroke: '#4C8230', w: 4.2},
    leaf(x - 1, y - 18, -1), leaf(x - 2, y - 58, -1), leaf(x + s * 0.7, y - 76, 1),
    {t: 'path', d: `M${x + s} ${y - 96} c-15 -13 -8 -26 0 -21 c8 -5 15 8 0 21`, fill: '#F4EEF8', stroke: '#A58CC0', w: 1.1},
    {t: 'path', d: `M${x - 28} ${y - 40} q36 -21 74 0 q-36 21 -74 0 Z`, fill: '#8DBB5C', grad: ['#B9D98C', '#7FAE4E'], stroke: '#4C8230', w: 1.3}, ...pod,
  ];
};
const rng = (seed: number) => {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
export function crossScene(fig: Fig): SceneData {
  const two = fig.genes === 2;
  const own = (fig.pick ?? {}) as S;
  const options = (two ? ['AABB', 'AaBb', 'Aabb', 'aaBb', 'aabb'] : ['AA', 'Aa', 'aa']).map((g): [string, string] => [g, g]);
  const H = 470;
  const n = two ? 4 : 2;
  const [gx, gy, side] = [300, 62, 296];
  const c = side / n;
  /** mẫu 200 hạt: mỗi hạt bốc ngẫu nhiên một giao tử mỗi bên */
  const picks = (() => {
    const r = rng(20231);
    return Array.from({length: 200}, () => [Math.floor(r() * n), Math.floor(r() * n)]);
  })();
  const upto = (t: number) => Math.min(200, Math.floor(t * 8));
  return {
    viewBox: [W, H],
    choices: [{key: 'p1', label: 'Kiểu gene cây mẹ', value: own.p1 ?? options[1][0], options}, {key: 'p2', label: 'Kiểu gene cây bố', value: own.p2 ?? options[1][0], options}],
    time: {max: 25, autoplay: true, label: 'Thu hoạch hạt'},
    draw: (_p, t, s) => {
      const [m, f] = [gametes(s.p1), gametes(s.p2)];
      const O = offspring(s.p1, s.p2);
      const got = upto(t);
      const now = got > 0 && got < 200 ? picks[got - 1] : null;
      const out: Shape[] = [{t: 'rect', x: 12, y: 12, w: 196, h: 346, rx: 12, fill: '#E4EFD6', grad: ['#EAF3F8', '#E4EFD6', '#C9DDB0'], stroke: '#B7CC9A', sw: 1}];
      ([['♀', s.p1, 142, C.rose], ['♂', s.p2, 314, C.blue]] as const).forEach(([sex, g, y, col], i) => out.push(...plant(92, y, g, Math.sin(t * 1.4 + i * 2)), txt(178, y - 66, sex, {size: 24, bold: true, fill: col}), txt(178, y - 40 + 10, g, {size: two ? 16 : 20, bold: true}), txt(178, y + 2, word(g).replace(', ', ' '), {size: 12, bold: true, fill: C.grey})));
      // khung Punnett: giao tử bố trên hàng ngang, giao tử mẹ ở cột dọc
      out.push({t: 'rect', x: gx - 46, y: gy - 38, w: side + 52, h: side + 44, rx: 10, fill: '#FBF7EC', stroke: '#D8CDB2', sw: 1.1});
      f.forEach((g, i) => out.push({t: 'circle', cx: gx + c * (i + 0.5), cy: gy - 18, r: 16, fill: '#DCE8FA', stroke: C.blue, w: 1.5, o: 1}, txt(gx + c * (i + 0.5), gy - 12.5, g, {size: two ? 14 : 17, bold: true, fill: C.blue, halo: false})));
      m.forEach((g, j) => out.push({t: 'circle', cx: gx - 23, cy: gy + c * (j + 0.5), r: 16, fill: '#F9DCE6', stroke: C.rose, w: 1.5, o: 1}, txt(gx - 23, gy + c * (j + 0.5) + 5.5, g, {size: two ? 14 : 17, bold: true, fill: C.rose, halo: false})));
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const g = join(m[j], f[i]);
          const hot = now && now[0] === j && now[1] === i;
          const [x, y] = [gx + i * c, gy + j * c];
          out.push({t: 'rect', x: x + 1.5, y: y + 1.5, w: c - 3, h: c - 3, rx: 6, fill: hot ? '#FFE7A8' : look(g).yellow ? '#FDF3CF' : '#E3F0D3', stroke: hot ? '#E0982A' : '#CFC4A6', sw: hot ? 2.6 : 1});
          out.push(...pea(x + c / 2, y + c * 0.4, two ? 15 : 34, g), txt(x + c / 2, y + c * 0.88, g, {size: two ? 14 : 20, bold: true}));
        }
      // hạt thu được thật so với tỉ lệ lí thuyết
      const tally = new Map(O.pheno.map(([w]) => [w, 0]));
      for (let k = 0; k < got; k++) {
        const w = word(join(m[picks[k][0]], f[picks[k][1]]));
        tally.set(w, (tally.get(w) ?? 0) + 1);
      }
      const total = O.pheno.reduce((a, q) => a + q[1], 0);
      const bw = Math.min(280, 596 / O.pheno.length);
      O.pheno.forEach(([w, k], i) => {
        const x = 22 + i * bw;
        const share = got ? tally.get(w)! / got : 0;
        const eg = O.all.find((g) => word(g) === w)!;
        out.push(...pea(x + 14, 396, 11, eg), txt(x + 32, 401, `${w}: ${tally.get(w)} hạt`, {size: two ? 13 : 15, bold: true, anchor: 'start'}), {t: 'rect', x: x + 4, y: 414, w: bw - 22, h: 13, rx: 6, fill: '#E6E2D8'}, {t: 'rect', x: x + 4, y: 414, w: (bw - 22) * share, h: 13, rx: 6, fill: look(eg).yellow ? '#E8BE3A' : '#6FAE3F'}, ln(x + 4 + ((bw - 22) * k) / total, 410, x + 4 + ((bw - 22) * k) / total, 431, {stroke: C.red, w: 2.2}));
      });
      out.push(txt(W / 2, 456, `Kiểu hình ${O.pheno.map((q) => q[1]).join(' : ')} (vạch đỏ là tỉ lệ lí thuyết, đã thu ${got} hạt)`, {size: 15, bold: true, fill: C.green}));
      return out;
    },
    readouts: [
      {label: 'Giao tử của cây mẹ', value: (_p, _t, s) => [...new Set(gametes(s.p1))].join(', ')},
      {label: 'Giao tử của cây bố', value: (_p, _t, s) => [...new Set(gametes(s.p2))].join(', ')},
      {label: 'Tỉ lệ kiểu gene', value: (_p, _t, s) => offspring(s.p1, s.p2).geno.map(([g, k]) => `${k} ${g}`).join(' : ')},
      {label: 'Tỉ lệ kiểu hình', value: (_p, _t, s) => offspring(s.p1, s.p2).pheno.map(([g, k]) => `${k} ${g}`).join(' : ')},
    ],
    grip: {key: 'p2', name: 'thẻ cây bố', tray: true},
    tryIt: 'Đổi thẻ cây bố, đoán tỉ lệ hạt trước khi thu hoạch.',
    see: 'Thu ít hạt thì tỉ lệ thật lệch nhiều. Thu càng nhiều hạt càng gần tỉ lệ lí thuyết.',
    note: `Đậu Hà Lan: A hạt vàng trội hoàn toàn so với a hạt xanh${two ? ', B vỏ trơn trội hoàn toàn so với b vỏ nhăn, hai gene phân li độc lập' : ''}.`,
  };
}

// ------------------------------------------------------------------ sơ đồ tuần hoàn
/** đường đi của máu: tâm thất trái → cơ thể → tâm nhĩ phải → tâm thất phải → phổi → tâm nhĩ trái → tâm thất trái */
const ROUTE: {p: XY; at: string; o2: number; mmHg: string}[] = [
  {p: [352, 272], at: 'tâm thất trái', o2: 98, mmHg: '120/8'}, {p: [362, 196], at: 'động mạch chủ', o2: 98, mmHg: '120/80'}, {p: [470, 172], at: 'động mạch chủ', o2: 98, mmHg: '120/80'}, {p: [544, 230], at: 'động mạch chủ', o2: 98, mmHg: '100/75'}, {p: [544, 356], at: 'động mạch', o2: 98, mmHg: '85/70'},
  {p: [470, 414], at: 'mao mạch các cơ quan', o2: 95, mmHg: '35'}, {p: [320, 420], at: 'mao mạch các cơ quan', o2: 85, mmHg: '25'}, {p: [170, 414], at: 'tĩnh mạch', o2: 75, mmHg: '15'}, {p: [96, 356], at: 'tĩnh mạch chủ', o2: 75, mmHg: '8'}, {p: [96, 236], at: 'tĩnh mạch chủ', o2: 75, mmHg: '4'}, {p: [180, 206], at: 'tĩnh mạch chủ', o2: 75, mmHg: '3'},
  {p: [280, 222], at: 'tâm nhĩ phải', o2: 75, mmHg: '3'}, {p: [290, 272], at: 'tâm thất phải', o2: 75, mmHg: '25/4'}, {p: [300, 190], at: 'động mạch phổi', o2: 75, mmHg: '25/10'}, {p: [214, 146], at: 'động mạch phổi', o2: 75, mmHg: '25/10'}, {p: [206, 88], at: 'mao mạch phổi', o2: 80, mmHg: '12'},
  {p: [320, 62], at: 'mao mạch phổi', o2: 90, mmHg: '10'}, {p: [434, 88], at: 'mao mạch phổi', o2: 98, mmHg: '9'}, {p: [424, 146], at: 'tĩnh mạch phổi', o2: 98, mmHg: '8'}, {p: [360, 220], at: 'tâm nhĩ trái', o2: 98, mmHg: '8'},
];
/** đường cong trơn khép kín qua các điểm, lấy mẫu đều theo độ dài */
const LOOP = (() => {
  const n = ROUTE.length;
  const fine: {p: XY; k: number}[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => ROUTE[(i + j + n) % n].p);
    for (let j = 0; j < 14; j++) {
      const u = j / 14;
      const q = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3);
      fine.push({p: [q(0), q(1)], k: i + u});
    }
  }
  const s = [0];
  fine.forEach((q, i) => s.push(s[i] + Math.hypot(fine[(i + 1) % fine.length].p[0] - q.p[0], fine[(i + 1) % fine.length].p[1] - q.p[1])));
  return Array.from({length: 401}, (_, i) => {
    const d = ((i % 400) / 400) * s[fine.length];
    let j = 0;
    while (s[j + 1] < d) j++;
    return fine[j];
  });
})();
export const bloodAt = (u: number) => {
  const q = LOOP[Math.floor((((u % 1) + 1) % 1) * 400)];
  const i = Math.floor(q.k) % ROUTE.length;
  const [a, b] = [ROUTE[i], ROUTE[(i + 1) % ROUTE.length]];
  const near = q.k - Math.floor(q.k) < 0.5 ? a : b;
  return {p: q.p, o2: a.o2 + (b.o2 - a.o2) * (q.k - Math.floor(q.k)), at: near.at, mmHg: near.mmHg};
};
const RED = '#C9302C';
const BLUE2 = '#3B5FA8';
const hue = (o2: number) => {
  const k = Math.max(0, Math.min(1, (o2 - 75) / 22));
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(BLUE2.slice(i, i + 2), 16) * (1 - k) + parseInt(RED.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
};
export function circulationScene(_fig: Fig): SceneData {
  const H = 480;
  const uOf = (p: P, t: number) => p.c / 100 + (t * p.hr) / 75 / 24;
  return {
    viewBox: [W, H],
    sliders: [slider('hr', 'Nhịp tim', 'lần/phút', 40, 180, 1, 75), slider('c', 'Chỗ hồng cầu bắt đầu đi', '% vòng', 0, 100, 1, 0)],
    time: {max: 24, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const out: Shape[] = [];
      const beat = Math.max(0, Math.sin((t * p.hr * 2 * Math.PI) / 60));
      const breath = 1 + 0.025 * Math.sin(t * 1.5);
      // phổi: hai lá, phế quản
      out.push({t: 'path', d: 'M320 14 V46 M320 46 Q300 58 272 66 M320 46 Q340 58 368 66', stroke: '#C9A08C', w: 9}, {t: 'path', d: 'M320 14 V46', stroke: '#F0D9CC', w: 3, dash: '3 5'});
      for (const d of [-1, 1]) {
        const X = (v: number) => 320 + d * v * breath;
        out.push({t: 'path', d: `M${X(26)} 44 C${X(60)} 6 ${X(140)} 26 ${X(158)} 92 C${X(166)} 132 ${X(130)} 146 ${X(94)} 132 C${X(52)} 122 ${X(30)} 104 ${X(26)} 44 Z`, fill: '#E8A29A', grad: ['#F6CFC8', '#E39A92', '#C9746C'], stroke: '#A85850', w: 1.6, o: 0.95});
        for (let i = 0; i < 4; i++) out.push({t: 'path', d: `M${X(48)} ${66 + i * 4} Q${X(82 + i * 8)} ${52 + i * 22} ${X(108 + (i % 2) * 22)} ${50 + i * 22}`, stroke: '#B8655C', w: 1.4, o: 0.6});
      }
      // các cơ quan: khối mô có lưới mao mạch
      out.push({t: 'rect', x: 150, y: 372, w: 340, h: 92, rx: 34, fill: '#EFC9A8', grad: ['#F8E0CB', '#E5B58E'], stroke: '#B98358', sw: 1.6});
      for (let i = 0; i < 9; i++) {
        const o = 95 - (i * 20) / 8;
        const x = 470 - i * 37;
        out.push({t: 'path', d: `M${x} 414 q-18 ${i % 2 ? 34 : -34} -37 0 M${x} 414 q-18 ${i % 2 ? -18 : 18} -37 0`, stroke: hue(o), w: 2.4, o: 0.8});
      }
      // mạch máu: ống có thành, màu theo lượng oxygen
      for (let i = 0; i < 400; i += 8) {
        const seg = LOOP.slice(i, i + 9).map((q) => q.p);
        out.push(poly(seg, {stroke: shadeHex(hue(bloodAt(i / 400).o2), -0.35), w: 15, close: false}));
      }
      for (let i = 0; i < 400; i += 8) out.push(poly(LOOP.slice(i, i + 9).map((q) => q.p), {stroke: shadeHex(hue(bloodAt(i / 400).o2), 0.3), w: 10.5, close: false}));
      // tim bốn ngăn
      const k = 1 - 0.045 * beat;
      const hx = (v: number) => 320 + v * k;
      const hy = (v: number) => 248 + v * k;
      out.push({t: 'path', d: `M${hx(0)} ${hy(-52)} C${hx(30)} ${hy(-82)} ${hx(84)} ${hy(-66)} ${hx(80)} ${hy(-16)} C${hx(76)} ${hy(34)} ${hx(36)} ${hy(66)} ${hx(6)} ${hy(80)} C${hx(-32)} ${hy(62)} ${hx(-76)} ${hy(30)} ${hx(-78)} ${hy(-16)} C${hx(-82)} ${hy(-66)} ${hx(-30)} ${hy(-82)} ${hx(0)} ${hy(-52)} Z`, fill: '#B8453E', grad: ['#D9766C', '#B8453E', '#7E241F'], stroke: '#5E1814', w: 2});
      const room = (d: string, c: string): Shape => ({t: 'path', d, fill: c, grad: [shadeHex(c, 0.3), shadeHex(c, -0.2)], stroke: '#5E1814', w: 1.2});
      out.push(
        room(`M${hx(-10)} ${hy(-42)} C${hx(-40)} ${hy(-62)} ${hx(-68)} ${hy(-46)} ${hx(-64)} ${hy(-12)} L${hx(-10)} ${hy(-10)} Z`, BLUE2), room(`M${hx(10)} ${hy(-42)} C${hx(40)} ${hy(-62)} ${hx(68)} ${hy(-46)} ${hx(64)} ${hy(-12)} L${hx(10)} ${hy(-10)} Z`, RED),
        room(`M${hx(-10)} ${hy(-4)} L${hx(-62)} ${hy(-4)} C${hx(-56)} ${hy(26)} ${hx(-32)} ${hy(46)} ${hx(-8)} ${hy(58)} Z`, BLUE2), room(`M${hx(14)} ${hy(-4)} L${hx(56)} ${hy(-4)} C${hx(50)} ${hy(24)} ${hx(32)} ${hy(42)} ${hx(12)} ${hy(56)} Z`, RED),
      );
      // van hai lá, ba lá: mở lúc giãn, đóng lúc co
      for (const d of [-1, 1]) out.push(ln(hx(d * 18), hy(-7), hx(d * (32 - 4 * beat)), hy(-7 + 11 * (1 - beat)), {stroke: '#F6E7C8', w: 3}), ln(hx(d * 54), hy(-7), hx(d * (40 + 4 * beat)), hy(-7 + 11 * (1 - beat)), {stroke: '#F6E7C8', w: 3}));
      for (const [x, y, s] of [[-38, -26, 'NP'], [38, -26, 'NT'], [-34, 20, 'TP'], [34, 20, 'TT']] as const) out.push(txt(hx(x), hy(y) + 5, s, {size: 14, bold: true, fill: '#FFFFFF'}));
      // hồng cầu trôi theo dòng
      for (let i = 0; i < 26; i++) {
        const q = bloodAt(uOf(p, t) + (i + 0.5) / 26);
        out.push({t: 'circle', cx: q.p[0], cy: q.p[1], r: 4.4, fill: shadeHex(hue(q.o2), -0.12), stroke: '#FFFFFF', w: 0.8, o: 0.95});
      }
      const me = bloodAt(uOf(p, t));
      out.push({t: 'circle', cx: me.p[0], cy: me.p[1], r: 17, stroke: '#F59E0B', w: 2.4}, ...ball(me.p[0], me.p[1], 12, hue(me.o2)), {t: 'circle', cx: me.p[0], cy: me.p[1], r: 4.6, fill: shadeHex(hue(me.o2), -0.35), o: 0.7});
      out.push(txt(576, 120, 'Vòng nhỏ', {size: 15, bold: true}), txt(576, 138, '(tim, phổi)', {size: 12, fill: C.grey}), txt(588, 296, 'Vòng', {size: 15, bold: true}), txt(588, 314, 'lớn', {size: 15, bold: true}), txt(320, 456, 'Các cơ quan', {size: 14, bold: true, fill: '#6E4526'}));
      out.push({t: 'rect', x: 12, y: 12, w: 146, h: 66, rx: 10, fill: '#FBF9F4', stroke: C.light, sw: 1, o: 0.96}, txt(22, 32, 'Hồng cầu đang ở', {size: 12, fill: C.grey, anchor: 'start'}), txt(22, 50, me.at, {size: 14, bold: true, anchor: 'start'}), txt(22, 69, `Oxygen ${f1(me.o2, 0)}%`, {size: 14, bold: true, anchor: 'start', fill: hue(me.o2)}), gripMark(me.p[0], me.p[1]));
      return out;
    },
    readouts: [
      {label: 'Hồng cầu đang ở', value: (p, t) => bloodAt(uOf(p, t)).at},
      {label: 'Hemoglobin gắn oxygen', value: (p, t) => `${f1(bloodAt(uOf(p, t)).o2, 0)}%`},
      {label: 'Huyết áp ở đó', value: (p, t) => `khoảng ${bloodAt(uOf(p, t)).mmHg} mmHg`},
      {label: 'Lượng máu tim bơm', value: (p) => `${f1(p.hr * 0.07)} lít/phút (70 mL mỗi nhịp)`},
    ],
    grip: {key: 'c', name: 'hồng cầu', release: 'play'},
    tryIt: 'Cầm hồng cầu dẫn đi hết hai vòng tuần hoàn, xem chỗ nào máu đổi màu.',
    see: 'Máu nhận oxygen ở mao mạch phổi, nhả oxygen ở mao mạch các cơ quan. Mỗi hồng cầu qua tim hai lần trong một vòng.',
    note: 'NP, NT: tâm nhĩ phải, trái. TP, TT: tâm thất phải, trái. Nhìn từ phía trước nên bên phải của người ở bên trái hình. Màu xanh chỉ để phân biệt, máu ít oxygen thật ra đỏ thẫm. Tốc độ vẽ chậm hơn thật ở mạch lớn.',
  };
}

// ------------------------------------------------------------------ chuỗi thức ăn
type Art = 'plant' | 'insect' | 'rabbit' | 'frog' | 'snake' | 'eagle' | 'mouse' | 'fish' | 'cat';
const KNOWN: [RegExp, Art][] = [
  [/cỏ|lúa|cây|ngô|rau|tảo|lá|thực vật|co\b|lua/i, 'plant'], [/châu chấu|sâu|cào cào|bọ|côn trùng|chau chau|sau\b/i, 'insect'], [/thỏ|tho\b|nai|hươu|dê|bò/i, 'rabbit'], [/ếch|nhái|cóc|ech/i, 'frog'], [/rắn|ran\b/i, 'snake'],
  [/đại bàng|diều|cú|chim|gà|dai bang|ga\b/i, 'eagle'], [/chuột|chuot/i, 'mouse'], [/cá(?!o)|tôm|ca\b/i, 'fish'], [/mèo|cáo|hổ|sói|báo|cao\b|ho\b|meo/i, 'cat'],
];
export const artOf = (name: string): Art | null => KNOWN.find(([r]) => r.test(name))?.[1] ?? null;
export const CHAINS: Record<number, string[]> = {3: ['Cỏ', 'Thỏ', 'Cáo'], 4: ['Cỏ', 'Châu chấu', 'Ếch', 'Rắn'], 5: ['Cỏ', 'Châu chấu', 'Ếch', 'Rắn', 'Đại bàng'], 6: ['Cỏ', 'Châu chấu', 'Chuột', 'Ếch', 'Rắn', 'Đại bàng']};
/** hình con vật cao khoảng 60·k, chân ở y */
function beast(a: Art, x: number, y: number, k: number, t: number): Shape[] {
  const path = (d: (X: (v: number) => number, Y: (v: number) => number) => string, col: string, w = 1.1): Shape => ({t: 'path', d: d((v) => Math.round((x + v * k) * 10) / 10, (v) => Math.round((y + v * k) * 10) / 10), fill: col, grad: [shadeHex(col, 0.35), col, shadeHex(col, -0.25)], stroke: shadeHex(col, -0.5), w});
  const line = (d: (X: (v: number) => number, Y: (v: number) => number) => string, col: string, w: number): Shape => ({t: 'path', d: d((v) => x + v * k, (v) => y + v * k), stroke: col, w});
  const eye = (dx: number, dy: number): Shape[] => [{t: 'circle', cx: x + dx * k, cy: y + dy * k, r: 2.6 * k, fill: '#FFFFFF', o: 1}, {t: 'circle', cx: x + (dx + 0.6) * k, cy: y + dy * k, r: 1.4 * k, fill: '#1D1B16', o: 1}];
  const s = Math.sin(t * 2);
  switch (a) {
    case 'plant': return Array.from({length: 11}, (_, i) => { const d = (i - 5) * 5.4; const h = 34 + ((i * 17) % 22); return line((X, Y) => `M${X(d * 0.5)} ${Y(0)} Q${X(d * 0.6)} ${Y(-h * 0.6)} ${X(d * 1.25 + s * 2)} ${Y(-h)}`, ['#5E9A3C', '#7FB554', '#4C8230'][i % 3], 4 * k); });
    case 'insect': return [line((X, Y) => `M${X(8)} ${Y(-14)} L${X(-14)} ${Y(-38)} L${X(-26)} ${Y(0)} M${X(12)} ${Y(-12)} L${X(8)} ${Y(0)} M${X(20)} ${Y(-14)} L${X(24)} ${Y(0)}`, '#5E7A2C', 3 * k), path((X, Y) => `M${X(-34)} ${Y(-14)} Q${X(-4)} ${Y(-30)} ${X(22)} ${Y(-26)} Q${X(36)} ${Y(-24)} ${X(34)} ${Y(-14)} Q${X(10)} ${Y(-6)} ${X(-34)} ${Y(-14)} Z`, '#8DAF3C'), line((X, Y) => `M${X(30)} ${Y(-26)} q${6 * k} ${-14 * k} ${18 * k} ${(-16 + s * 2) * k}`, '#5E7A2C', 1.6 * k), ...eye(28, -20)];
    case 'rabbit': return rabbit(x, y, 1, 2.7 * k, '#B08A63');
    case 'frog': return [path((X, Y) => `M${X(-32)} ${Y(0)} Q${X(-38)} ${Y(-22)} ${X(-16)} ${Y(-22)} Q${X(-4)} ${Y(-44)} ${X(16)} ${Y(-40)} Q${X(38)} ${Y(-34)} ${X(30)} ${Y(-20)} Q${X(22)} ${Y(-10)} ${X(10)} ${Y(-6)} L${X(18)} ${Y(0)} Z`, '#6FAE3F'), line((X, Y) => `M${X(10)} ${Y(-18)} Q${X(26)} ${Y(-18)} ${X(32)} ${Y(-26)}`, '#3C6A26', 1.5 * k), ...eye(18, -38)];
    case 'snake': return [line((X, Y) => `M${X(-40)} ${Y(-4)} q${10 * k} ${-16 * k} ${20 * k} 0 t${20 * k} 0 t${18 * k} ${(-6 + s) * k} q${6 * k} ${-16 * k} ${2 * k} ${-28 * k}`, '#6E5A1E', 11 * k), line((X, Y) => `M${X(-40)} ${Y(-4)} q${10 * k} ${-16 * k} ${20 * k} 0 t${20 * k} 0 t${18 * k} ${(-6 + s) * k} q${6 * k} ${-16 * k} ${2 * k} ${-28 * k}`, '#C9A84A', 6.5 * k), path((X, Y) => `M${X(14)} ${Y(-38)} q${10 * k} ${-12 * k} ${24 * k} ${2 * k} q${-6 * k} ${9 * k} ${-24 * k} ${-2 * k} Z`, '#B8942F'), line((X, Y) => `M${X(38)} ${Y(-36)} l${8 * k} ${1 * k}`, '#C9302C', 1.6 * k), ...eye(26, -40)];
    case 'eagle': return [path((X, Y) => `M${X(0)} ${Y(-26)} Q${X(-20)} ${Y(-60 - s * 5)} ${X(-52)} ${Y(-52 - s * 8)} Q${X(-34)} ${Y(-26)} ${X(-4)} ${Y(-14)} Z`, '#7A5636'), path((X, Y) => `M${X(4)} ${Y(-26)} Q${X(22)} ${Y(-60 - s * 5)} ${X(52)} ${Y(-52 - s * 8)} Q${X(36)} ${Y(-26)} ${X(8)} ${Y(-14)} Z`, '#7A5636'), path((X, Y) => `M${X(-12)} ${Y(0)} Q${X(-10)} ${Y(-30)} ${X(4)} ${Y(-34)} Q${X(16)} ${Y(-28)} ${X(12)} ${Y(0)} Z`, '#5E3F26'), path((X, Y) => `M${X(-6)} ${Y(-32)} Q${X(4)} ${Y(-50)} ${X(15)} ${Y(-38)} L${X(26)} ${Y(-33)} L${X(14)} ${Y(-30)} Q${X(4)} ${Y(-24)} ${X(-6)} ${Y(-32)} Z`, '#F1EADB'), ...eye(8, -38)];
    case 'mouse': return [line((X, Y) => `M${X(-26)} ${Y(-6)} q${-16 * k} ${-2 * k} ${-20 * k} ${(-14 + s * 2) * k}`, '#C98F86', 2.4 * k), path((X, Y) => `M${X(-30)} ${Y(0)} Q${X(-34)} ${Y(-28)} ${X(-4)} ${Y(-28)} Q${X(20)} ${Y(-28)} ${X(36)} ${Y(-6)} Q${X(30)} ${Y(0)} ${X(-30)} ${Y(0)} Z`, '#8E8780'), path((X, Y) => `M${X(6)} ${Y(-26)} a${8 * k} ${9 * k} 0 1 1 ${15 * k} ${5 * k} Z`, '#C9A79E'), ...eye(23, -14)];
    case 'fish': return [path((X, Y) => `M${X(-22)} ${Y(-20)} L${X(-44)} ${Y(-36 - s * 2)} L${X(-42)} ${Y(-4 + s * 2)} Z`, '#D98B2A'), path((X, Y) => `M${X(-26)} ${Y(-20)} Q${X(2)} ${Y(-46)} ${X(38)} ${Y(-20)} Q${X(2)} ${Y(4)} ${X(-26)} ${Y(-20)} Z`, '#E2A63D'), ...eye(24, -23)];
    case 'cat': return [line((X, Y) => `M${X(-30)} ${Y(-20)} q${-22 * k} ${-6 * k} ${-16 * k} ${(-28 + s * 3) * k}`, '#C9702E', 9 * k), line((X, Y) => `M${X(-22)} ${Y(-14)} V${Y(0)} M${X(12)} ${Y(-14)} V${Y(0)}`, '#A8551C', 6 * k), path((X, Y) => `M${X(-32)} ${Y(-8)} Q${X(-34)} ${Y(-32)} ${X(-6)} ${Y(-30)} L${X(16)} ${Y(-32)} Q${X(24)} ${Y(-10)} ${X(14)} ${Y(-7)} Z`, '#D9813A'), path((X, Y) => `M${X(8)} ${Y(-30)} L${X(9)} ${Y(-52)} L${X(18)} ${Y(-43)} L${X(28)} ${Y(-52)} L${X(31)} ${Y(-34)} L${X(44)} ${Y(-25)} Q${X(24)} ${Y(-14)} ${X(8)} ${Y(-30)} Z`, '#D9813A'), ...eye(26, -33)];
  }
}
/** mất một loài: loài ngay dưới tăng, loài dưới nữa giảm…; mọi loài phía trên mất nguồn thức ăn */
export const cascade = (n: number, cut: number, t: number) => Array.from({length: n}, (_, i) => {
  if (cut < 0) return 1;
  const k = 1 - Math.exp(-t / 2.5);
  if (i >= cut) return i === cut ? Math.max(0, 1 - t * 2) : Math.max(0, 1 - k * 1.02);
  const d = cut - i;
  return 1 + ((d % 2 ? 1.1 : -0.55) * k) / d;
});
export function chainScene(fig: Fig): SceneData {
  const names = fig.names as string[];
  const n = names.length;
  const H = 440;
  const gy = 250;
  const x = (i: number) => 74 + (i * 492) / (n - 1);
  const k = Math.min(1.15, 4.4 / n);
  const said = (p: P, t: number, cut: number) => {
    if (cut < 0) return 'Cầm lưới úp lên một loài để thử bỏ loài đó';
    const v = cascade(n, cut, Math.max(t, 6));
    const up = names.filter((_, i) => v[i] > 1.05);
    const low = names.filter((_, i) => i !== cut && v[i] < 0.95);
    return `Mất ${names[cut].toLowerCase()}: ${[up.length ? `${up.join(', ').toLowerCase()} tăng` : '', low.length ? `${low.join(', ').toLowerCase()} giảm` : ''].filter(Boolean).join('; ')}`;
  };
  return {
    viewBox: [W, H],
    choices: [{key: 'cut', label: 'Thử bỏ một loài', value: '-1', options: [['-1', 'Đủ các loài'], ...names.map((q, i): [string, string] => [String(i), `Không còn ${q.toLowerCase()}`])]}],
    sliders: [slider('e0', 'Năng lượng ở sinh vật sản xuất', 'kcal', 1000, 100000, 1000, 10000), slider('eff', 'Hiệu suất sinh thái', '%', 5, 20, 1, 10)],
    time: {max: 12, autoplay: true, label: 'Thời gian sau khi đổi'},
    draw: (p, t, s) => {
      const cut = Number(s.cut);
      const v = cascade(n, cut, t);
      const out: Shape[] = [
        {t: 'rect', x: 0, y: 0, w: W, h: gy, fill: '#DCEBF5', grad: ['#BFDDF2', '#F3F6EC'], o: 0.9}, {t: 'path', d: `M0 ${gy - 22} Q140 ${gy - 80} 300 ${gy - 34} T${W} ${gy - 46} V${gy} H0 Z`, fill: '#C3D9AC', o: 0.8},
        {t: 'rect', x: 0, y: gy - 14, w: W, h: 48, fill: '#9CC07A', grad: ['#B9D694', '#7FA85E']},
        {t: 'circle', cx: 42, cy: 46, r: 21, fill: '#FFD75E', grad: ['#FFF3B8', '#FFC93C'], gdir: 'r'}, ...Array.from({length: 10}, (_, i) => ln(42 + 27 * Math.cos((i * Math.PI) / 5 + t * 0.2), 46 + 27 * Math.sin((i * Math.PI) / 5 + t * 0.2), 42 + 35 * Math.cos((i * Math.PI) / 5 + t * 0.2), 46 + 35 * Math.sin((i * Math.PI) / 5 + t * 0.2), {stroke: '#F0B429', w: 2.6})),
      ];
      const e = (i: number) => p.e0 * (p.eff / 100) ** i;
      names.forEach((q, i) => {
        const a = artOf(q);
        const dead = v[i] < 0.06;
        // cỡ nhóm theo số lượng: 1 con chính, thêm bạn khi tăng
        const many = dead ? 0 : v[i] > 1.35 ? 3 : 1;
        for (let j = many - 1; j >= 0; j--) {
          const [bx, by, bk] = [x(i) + [0, -26, 27][j] * k, gy + [14, -4, -6][j], k * [1, 0.66, 0.66][j]];
          if (a) out.push(...beast(a, bx, by, bk, t + j * 1.7 + i));
          else out.push(...ball(bx, by - 26 * bk, 22 * bk, '#8E9E6A'));
        }
        out.push(txt(x(i), gy + 56, q, {size: n > 5 ? 13 : 16, bold: true, fill: dead ? C.red : C.ink}), txt(x(i), gy + 74, i === 0 ? 'sinh vật sản xuất' : `tiêu thụ bậc ${i}`, {size: 11, fill: C.grey}));
        // mũi tên dòng năng lượng sang bậc sau, hạt chạy dọc, nhiệt mất đi bay lên
        if (i < n - 1 && v[i] > 0.06 && v[i + 1] > 0.06) {
          const [a0, a1] = [x(i) + 40 * k, x(i + 1) - 42 * k];
          out.push(arrow(a0, gy - 74, a1, gy - 74, C.orange, Math.max(2.4, 10 - i * 2.6)), {t: 'circle', cx: a0 + (a1 - a0) * ((t * 0.7) % 1), cy: gy - 74, r: 5, fill: '#FFD75E', stroke: C.orange, w: 1.2, o: 1}, txt((a0 + a1) / 2, gy - 90, `${sig4(p.eff)}%`, {size: 13, bold: true, fill: '#8A4B0E', halo: true}));
        }
        if (!dead) for (let j = 0; j < 2; j++) {
          const u = (t * 0.5 + j / 2 + i * 0.17) % 1;
          out.push({t: 'path', d: `M${x(i) + (j ? 9 : -9)} ${gy - 82 - u * 34} q5 -7 0 -13 t0 -13`, stroke: '#D9481C', w: 2, o: 0.55 * (1 - u)});
        }
        // cột số lượng so với lúc đầu và năng lượng của bậc
        const h = 44 * Math.min(2.1, v[i]) * 0.48;
        out.push({t: 'rect', x: x(i) - 22, y: 400 - 46, w: 44, h: 46, rx: 4, fill: '#ECE7DA'}, {t: 'rect', x: x(i) - 22, y: 400 - h, w: 44, h, rx: 4, fill: v[i] > 1.05 ? '#5E9A3C' : v[i] < 0.95 ? '#D9481C' : '#8E9E6A'}, ln(x(i) - 27, 400 - 21, x(i) + 27, 400 - 21, {stroke: C.ink, w: 1, dash: '3 3'}), txt(x(i), 417, `${sig4(e(i))} kcal`, {size: 12.5, bold: true}));
      });
      const spot = cut < 0 ? [x(0), 120] : [x(cut), gy - 24];
      out.push({t: 'path', d: `M${spot[0] - 34} ${spot[1] + 34} Q${spot[0] - 34} ${spot[1] - 34} ${spot[0]} ${spot[1] - 34} Q${spot[0] + 34} ${spot[1] - 34} ${spot[0] + 34} ${spot[1] + 34} Z`, fill: '#FFFFFF', stroke: '#6E5640', w: 2.2, o: 0.42}, ...[-20, 0, 20].map((d) => ln(spot[0] + d, spot[1] - 28, spot[0] + d, spot[1] + 34, {stroke: '#6E5640', w: 1, o: 0.6})), ...[-12, 10].map((d) => ln(spot[0] - 32, spot[1] + d, spot[0] + 32, spot[1] + d, {stroke: '#6E5640', w: 1, o: 0.6})));
      out.push(txt(W / 2 + 30, 34, said(p, t, cut), {size: n > 5 ? 14 : 16, bold: true, fill: cut < 0 ? C.ink : '#A8481C', halo: true}));
      return out;
    },
    readouts: [
      {label: 'Năng lượng tới bậc cuối', value: (p) => `${sig4(p.e0 * (p.eff / 100) ** (n - 1))} kcal (${sig4(100 * (p.eff / 100) ** (n - 1))}%)`},
      {label: 'Số bậc dinh dưỡng', value: () => String(n)},
      {label: 'Khi đổi', value: (p, t, s) => said(p, t, Number(s.cut))},
    ],
    grip: {key: 'cut', name: 'lưới', release: 'play', at: (_p, s) => (Number(s.cut) < 0 ? [x(0), 120] : [x(Number(s.cut)), gy - 24])},
    tryIt: 'Úp lưới lên một loài, đoán trước loài nào tăng, loài nào giảm.',
    see: 'Bỏ một loài thì loài nó ăn tăng lên, loài ăn nó giảm đi. Mỗi bậc chỉ còn khoảng 10% năng lượng của bậc trước.',
    note: 'Cột bên dưới so số lượng với lúc đầu (vạch đứt). Mức tăng giảm chỉ minh hoạ chiều thay đổi, xét một chuỗi thức ăn đứng riêng; lưới thức ăn thật còn nguồn thay thế.',
  };
}
