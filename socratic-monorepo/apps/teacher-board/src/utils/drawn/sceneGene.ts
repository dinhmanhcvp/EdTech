/** Các dạng di truyền không vừa một khung lai: cộng gộp, nhiều cặp gene, giao tử, quần thể qua các thế hệ, đa bội, xác suất trong nhiều người con. */
import {C, f1, gripMark, ln, poly, seeded, shadeHex, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import {CALC} from '../problem/veil';
import {ball} from './look';
import type {Fig} from './mech';
import {art, drop, flower, person, TINT, type Look, type Trait} from './sceneCross';
import {arm, cellAt} from './sceneLink';
import {W, slider} from './sceneMech';

const ROSE = '#C2476A';
const NAVY = '#3566B8';
const BAR = '#E6E2D8';
/** số tính ra: mô hình dựng từ đề thì che */
export const veiled = (fig: Fig) => (v: number | string) => (fig.calc ? CALC + v : `${v}`);
/** xác suất chọn k trong n với xác suất mỗi lần p */
export const binom = (n: number, k: number, p: number) => {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c * p ** k * (1 - p) ** (n - k);
};
const draws = (n: number, seed: number) => {
  const r = seeded(seed);
  return Array.from({length: n}, () => r());
};
/** xác suất dồn: số ngẫu nhiên u rơi vào ngăn nào */
export const slot = (share: number[], u: number) => {
  let s = 0;
  for (let i = 0; i < share.length; i++) if ((s += share[i]) > u) return i;
  return share.length - 1;
};
const panel = (x: number, y: number, w: number, h: number, fill = '#FBF7EC'): Shape => ({t: 'rect', x, y, w, h, rx: 11, fill, stroke: '#D8CDB2', sw: 1.1});
const own = <T>(v: T | undefined, d: T): T => (v === undefined ? d : v);

// ------------------------------------------------------------------ tương tác cộng gộp
type Line = 'het' | 'top' | 'low' | 'own';
/** số allele trội trong giao tử: `d` cặp đồng hợp trội góp chắc chắn, `h` cặp dị hợp góp ngẫu nhiên */
interface Dose {h: number; d: number}
const doseOf = (kind: string, n: number, said?: Dose): Dose => (kind === 'top' ? {h: 0, d: n} : kind === 'low' ? {h: 0, d: 0} : kind === 'own' && said ? {h: Math.min(said.h, n), d: Math.min(said.d, n - Math.min(said.h, n))} : {h: n, d: 0});
/** phần của đời con mang k allele trội, k từ 0 đến 2n */
export function doses(a: Dose, b: Dose, n: number): number[] {
  return Array.from({length: 2 * n + 1}, (_, k) => {
    const free = k - a.d - b.d;
    return free < 0 || free > a.h + b.h ? 0 : binom(a.h + b.h, free, 0.5);
  });
}
const LETTERS = 'ABDEGH';
const genoOf = (q: Dose, n: number) => Array.from({length: n}, (_, i) => (i < q.h ? LETTERS[i] + LETTERS[i].toLowerCase() : i < q.h + q.d ? LETTERS[i].repeat(2) : LETTERS[i].toLowerCase().repeat(2))).join('');
/** 2n hạt nhỏ, k hạt đậm là allele trội */
const pips = (x: number, y: number, n: number, k: number, r = 3.4): Shape[] => Array.from({length: 2 * n}, (_, i): Shape => {
  const [cx, cy] = [x + (Math.floor(i / 2) - (n - 1) / 2) * r * 2.5, y + (i % 2 ? r * 1.25 : -r * 1.25)];
  return {t: 'circle', cx, cy, r, fill: i < k ? '#2F7D3B' : '#FBF7EC', stroke: '#2F6B34', w: 1};
});
const maize = (x: number, base: number, h: number, sway: number, k: number): Shape[] => {
  const top = base - h;
  const leaf = (y: number, d: number, l: number): Shape => ({t: 'path', d: `M${x} ${y} q${d * l * 0.45} ${-l * 0.55} ${d * l} ${-l * 0.05 + sway} q${-d * l * 0.45} ${-l * 0.12} ${-d * l} ${l * 0.2} Z`, fill: '#6FAE3F', grad: ['#A6D07C', '#4C8230'], stroke: '#3C6A26', w: 0.8});
  return [
    {t: 'path', d: `M${x - 13 * k} ${base + 2} q${13 * k} -9 ${26 * k} 0 Z`, fill: '#8E6A45'},
    ln(x, base, x, top + 6, {stroke: '#5E9A3C', w: 3.6 * k}),
    ...[0.24, 0.42, 0.6, 0.78].flatMap((u, i) => [leaf(base - h * u, i % 2 ? 1 : -1, 20 * k), leaf(base - h * (u + 0.05), i % 2 ? -1 : 1, 17 * k)]),
    ...[-1, 0, 1].map((d): Shape => ({t: 'path', d: `M${x} ${top + 8} q${d * 2} -8 ${d * 6 * k} -13`, stroke: '#C9A03A', w: 1.8})),
  ];
};
/** nửa thân người với màu da cho trước */
const folk = (x: number, y: number, r: number, skin: string): Shape[] => [
  {t: 'path', d: `M${x - r * 0.8} ${y + r} Q${x - r * 0.75} ${y + r * 0.2} ${x} ${y + r * 0.2} Q${x + r * 0.75} ${y + r * 0.2} ${x + r * 0.8} ${y + r} Z`, fill: '#6FA89C', grad: ['#94C4B9', '#4F8579'], stroke: '#3C675E', w: 1},
  {t: 'rect', x: x - r * 0.14, y: y - r * 0.02, w: r * 0.28, h: r * 0.36, rx: r * 0.1, fill: shadeHex(skin, -0.18)},
  {t: 'circle', cx: x, cy: y - r * 0.36, r: r * 0.42, fill: skin, grad: [shadeHex(skin, 0.22), skin, shadeHex(skin, -0.2)], stroke: shadeHex(skin, -0.4), w: 1},
  {t: 'path', d: `M${x - r * 0.43} ${y - r * 0.4} A${r * 0.43} ${r * 0.43} 0 0 1 ${x + r * 0.43} ${y - r * 0.4} Q${x + r * 0.1} ${y - r * 0.66} ${x - r * 0.43} ${y - r * 0.4} Z`, fill: '#2B211B'},
];
export function polygeneScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const {num} = fig;
  const tall = fig.look !== 'color' && fig.look !== 'weight';
  const noun = own(fig.noun as string | undefined, 'cây');
  const unit = own(fig.unit as string | undefined, 'cm');
  const said = [fig.g1 as Dose | undefined, fig.g2 as Dose | undefined];
  const pick = (fig.pick ?? {}) as Record<string, Line>;
  const opts = (i: number): [string, string][] => [['het', 'dị hợp mọi cặp'], ['top', 'toàn allele trội'], ['low', 'toàn allele lặn'], ...(said[i] ? [['own', genoOf(said[i]!, num.n)] as [string, string]] : [])];
  const luck = draws(200, 77031);
  const share = (p: P, s: S) => doses(doseOf(s.p1, p.n, said[0]), doseOf(s.p2, p.n, said[1]), p.n);
  const at = (p: P, k: number) => p.base + k * p.step;
  const wide = (p: P) => 556 / (2 * p.n + 1);
  const H = 500;
  const given = (v: number, p: P) => (v === p.base ? f1(v, 2) : n(f1(v, 2)));
  return {
    viewBox: [W, H],
    sliders: [slider('n', 'Số cặp gene cộng gộp', 'cặp', 1, 5, 1, own(num.n, 3), 5), ...(tall || num.step ? [slider('step', 'Mỗi allele trội thêm', unit, 1, 20, 1, own(num.step, 5)), slider('base', `${noun[0].toUpperCase()}${noun.slice(1)} không có allele trội`, unit, 50, 200, 5, own(num.base, 100))] : [])],
    choices: [{key: 'p1', label: 'Kiểu gene cây mẹ', value: own(pick.p1, 'het'), options: opts(0)}, {key: 'p2', label: 'Kiểu gene cây bố', value: own(pick.p2, 'het'), options: opts(1)}],
    time: {max: 25, autoplay: true, label: 'Gieo đời con'},
    draw: (p, t, s) => {
      const [a, b] = [doseOf(s.p1, p.n, said[0]), doseOf(s.p2, p.n, said[1])];
      const v = share(p, s);
      const got = Math.min(200, Math.floor(t * 8));
      const tally = v.map(() => 0);
      luck.slice(0, got).forEach((u) => tally[slot(v, u)]++);
      const w = wide(p);
      const X = (k: number) => 58 + w * (k + 0.5);
      const top = Math.max(...v);
      const out: Shape[] = [panel(10, 10, 620, 52), txt(26, 42, '♀', {size: 22, bold: true, fill: C.rose, anchor: 'start'}), txt(52, 41, genoOf(a, p.n), {size: 17, bold: true, anchor: 'start'}), ...pips(230, 36, p.n, 2 * a.d + a.h, 4.6), txt(316, 43, '×', {size: 22, bold: true}), txt(342, 42, '♂', {size: 22, bold: true, fill: C.blue, anchor: 'start'}), txt(368, 41, genoOf(b, p.n), {size: 17, bold: true, anchor: 'start'}), ...pips(550, 36, p.n, 2 * b.d + b.h, 4.6)];
      // số con của từng nhóm
      out.push(ln(52, 216, 622, 216, {stroke: '#8A8478', w: 1.4}));
      v.forEach((q, k) => {
        const h = got ? (tally[k] / got / top) * 110 : 0;
        const bw = Math.min(58, w * 0.72);
        if (q > 0) out.push({t: 'rect', x: X(k) - bw / 2, y: 216 - Math.min(132, h), w: bw, h: Math.min(132, h), rx: 4, fill: '#D98B2A', grad: ['#F1B45C', '#C9761C']}, ln(X(k) - bw / 2 - 3, 216 - (q / top) * 110, X(k) + bw / 2 + 3, 216 - (q / top) * 110, {stroke: C.red, w: 2.4}));
        if (tally[k]) out.push(h > 24 ? txt(X(k), 210, n(tally[k]), {size: 13, bold: true, fill: '#FFFFFF', halo: false}) : txt(X(k), 208 - Math.max(h, (q / top) * 110), n(tally[k]), {size: 13, bold: true}));
      });
      out.push(txt(56, 80, `số ${noun} mỗi nhóm trong ${got} ${noun} con (vạch đỏ là lí thuyết)`, {size: 12.5, bold: true, fill: C.grey, anchor: 'start'}));
      const hi = at(p, 2 * p.n);
      const scale = 158 / hi;
      const soil = 418;
      if (tall) {
        out.push({t: 'rect', x: 10, y: 236, w: 620, h: 186, rx: 10, fill: '#E4EFD6', grad: ['#EAF3F8', '#E4EFD6', '#CFE0B8']}, {t: 'rect', x: 10, y: soil, w: 620, h: 14, rx: 4, fill: '#9A7650', grad: ['#B48C62', '#7E5D3C']});
        out.push(ln(48, soil, 48, soil - hi * scale, {stroke: '#6B5B45', w: 3}));
        for (let y = 0; y <= hi; y += hi > 160 ? 40 : 20) out.push(ln(42, soil - y * scale, 48, soil - y * scale, {stroke: '#6B5B45', w: 1.6}));
        if (num.want) out.push(ln(48, soil - num.want * scale, 624, soil - num.want * scale, {stroke: C.blue, w: 1.8, dash: '7 5'}), txt(622, 232, `đường xanh: ${f1(num.want, 2)} ${unit} đề hỏi`, {size: 13, bold: true, fill: C.blue, anchor: 'end'}));
      }
      if (!tall) out.push(panel(10, 244, 620, 176, '#F3F6EA'));
      v.forEach((q, k) => {
        const o = q > 0 ? 1 : 0.25;
        const thing = tall ? maize(X(k), soil, at(p, k) * scale, Math.sin(t * 1.5 + k) * 1.4, Math.min(1, w / 62))
          : noun === 'người' ? folk(X(k), 332, Math.min(46, w * 0.42), shadeHex('#5A3420', 0.78 * (1 - k / (2 * p.n)))) : fig.look === 'weight' ? ball(X(k), 332, Math.min(w * 0.44, 46) * Math.cbrt(at(p, k) / hi), '#D2552F') : fig.part === 'hoa' ? flower(X(k), 332, Math.min(46, w * 0.42), shadeHex('#C9302C', 0.92 * (1 - k / (2 * p.n)))) : ball(X(k), 332, Math.min(44, w * 0.4), shadeHex('#A52A20', 0.9 * (1 - k / (2 * p.n))));
        out.push(...thing.map((h) => (o < 1 ? {...h, o: 0.18} : h)), ...pips(X(k), 446, p.n, k, Math.min(4, w / (p.n * 2.8))));
        if (tall || num.step) out.push(txt(X(k), 482, given(at(p, k), p), {size: Math.min(15, w * 0.32), bold: true}));
      });
      out.push(txt(50, 482, tall || num.step ? unit : '', {size: 13, bold: true, fill: C.grey, anchor: 'end'}));
      return out;
    },
    readouts: [
      {label: 'Số nhóm kiểu hình có thể có', value: (p) => n(2 * p.n + 1)},
      ...(tall || num.step ? [{label: 'Nhóm nhiều allele trội nhất', value: (p: P) => `${n(f1(at(p, 2 * p.n), 2))} ${unit}`}] : []),
      {label: 'Nhóm đông nhất ở đời con', value: (p, _t, s) => {
        const v = share(p, s);
        return `${n(v.indexOf(Math.max(...v)))} allele trội, chiếm ${n(f1(100 * Math.max(...v), 2))}%`;
      }},
    ],
    tell: (p, t, s) => {
      const v = share(p, s);
      const [lo, hi] = [v.findIndex((q) => q > 0), v.length - 1 - [...v].reverse().findIndex((q) => q > 0)];
      const small = t < 3;
      if (lo === hi) return `Mọi giao tử của mỗi bên giống hệt nhau nên các ${noun} con đều mang cùng số allele trội, cùng một kiểu hình.`;
      return `Các ${noun} con đứng thành dãy từ ít đến nhiều allele trội, mỗi bậc hơn bậc trước đúng một phần như nhau. ${small ? 'Mới gieo ít hạt nên các cột còn lô nhô.' : 'Nhóm ở giữa dãy đông nhất, hai đầu dãy rất hiếm, vì có nhiều cách gom được một nửa số allele trội nhưng chỉ có một cách gom đủ hết hoặc không có cái nào.'}`;
    },
    grip: {key: 'n', name: 'số cặp gene', at: (p) => [60 + p.n * 100, 36], alt: [{key: 'p1', name: 'thẻ cây mẹ', tray: true}, {key: 'p2', name: 'thẻ cây bố', tray: true}]},
    tryIt: 'Tăng số cặp gene, đoán số bậc và bậc nào đông nhất trước khi gieo.',
    see: 'Càng nhiều cặp gene, các bậc càng sít nhau và cột càng giống hình chuông.',
    note: `Hạt đậm là allele trội. Gene nào cũng góp phần như nhau, không quan trọng allele trội nằm ở cặp nào.`,
  };
}

// ------------------------------------------------------------------ nhiều cặp gene phân li độc lập: nhân từng cặp
const CELLS = (a: string, b: string) => [a[0] + b[0], a[0] + b[1], a[1] + b[0], a[1] + b[1]].map((g) => (g[0] > g[1] ? g[1] + g[0] : g));
/** kiểu đang tìm của một cặp gene: 'any', 'D' (trội), 'r' (lặn), 'AA', 'Aa' */
export const fits = (g: string, want: string) => want === 'any' || (want === 'D' ? g !== 'aa' : want === 'r' ? g === 'aa' : g === want);
export const partOf = (a: string, b: string, want: string) => CELLS(a, b).filter((g) => fits(g, want)).length / 4;
export function pairsScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const [a, b] = [fig.a as string[], fig.b as string[]];
  const L = fig.letters as string[];
  const want = own(fig.want as string[] | undefined, a.map(() => 'D'));
  const k = a.length;
  const say = (g: string, i: number) => [...g].map((c) => (c === 'A' ? L[i] : c === 'a' ? L[i].toLowerCase() : c)).join('');
  const label = (w: string, i: number) => (w === 'any' ? 'bất kì' : w === 'D' ? `${L[i]}-` : w === 'r' ? say('aa', i) : say(w, i));
  const luck = draws(200 * k, 40127);
  const side = Math.min(104, 596 / k - 26);
  const X = (i: number) => 22 + (596 / k) * i + (596 / k - side) / 2 + 8;
  const kinds = (i: number) => new Set(CELLS(a[i], b[i])).size;
  const looks = (i: number) => new Set(CELLS(a[i], b[i]).map((g) => g === 'aa')).size;
  const Y = 58;
  const y1 = Y + side + 44;
  const H = y1 + k * 21 + 132;
  return {
    viewBox: [W, H],
    sliders: [],
    choices: a.map((_, i) => ({key: `w${i}`, label: `Cặp ${L[i]} tìm kiểu`, value: want[i], options: (['any', 'D', 'r', 'AA', 'Aa'] as const).map((w): [string, string] => [w, label(w, i)])})),
    time: {max: 25, autoplay: true, label: 'Sinh các con'},
    draw: (_p, t, s) => {
      const got = Math.min(200, Math.floor(t * 8));
      const cell = (j: number, i: number) => Math.floor(luck[j * k + i] * 4);
      const out: Shape[] = [panel(10, 10, 620, side + 74)];
      a.forEach((_, i) => {
        const [x, half] = [X(i), side / 2];
        out.push(txt(x + half, 30, `${say(a[i], i)} × ${say(b[i], i)}`, {size: 16, bold: true}));
        [0, 1].forEach((j) => out.push(txt(x + half * (j + 0.5), Y - 6, say(b[i][j], i), {size: 13, bold: true, fill: C.blue}), txt(x - 9, Y + half * (j + 0.5) + 5, say(a[i][j], i), {size: 13, bold: true, fill: C.rose})));
        CELLS(a[i], b[i]).forEach((g, c) => {
          const [cx, cy] = [x + (c % 2) * half, Y + Math.floor(c / 2) * half];
          const hot = got > 0 && got < 200 && cell(got - 1, i) === c;
          const ok = fits(g, s[`w${i}`]);
          out.push({t: 'rect', x: cx + 1.5, y: cy + 1.5, w: half - 3, h: half - 3, rx: 6, fill: ok ? '#CFE6B4' : '#EFEADD', grad: ok ? ['#DDF0C6', '#B9D898'] : ['#F6F2E7', '#E6DFCD'], stroke: hot ? '#E0982A' : ok ? '#6FAE3F' : '#CFC4A6', sw: hot ? 3.2 : 1.2}, txt(cx + half / 2, cy + half / 2 + 5, say(g, i), {size: Math.min(17, half * 0.42), bold: true, fill: ok ? C.ink : '#9A9282'}));
        });
        out.push(txt(x + half, Y + side + 17, `tìm ${label(s[`w${i}`], i)}`, {size: 13, bold: true, fill: C.green}));
      });
      // mỗi cặp gene là một lần sàng: giữ lại đúng phần của cặp ấy
      let left = 1;
      out.push(txt(22, y1 + 14, 'Tất cả đời con', {size: 13, bold: true, anchor: 'start'}), {t: 'rect', x: 150, y: y1 + 3, w: 470, h: 14, rx: 4, fill: '#B9D898'});
      a.forEach((_, i) => {
        const y = y1 + 24 + i * 21;
        const f = partOf(a[i], b[i], s[`w${i}`]);
        const keep = left * f;
        out.push(txt(22, y + 12, `giữ lại ${label(s[`w${i}`], i)}`, {size: 13, bold: true, anchor: 'start'}), {t: 'rect', x: 150, y: y + 1, w: 470, h: 14, rx: 4, fill: '#F1EDE1'}, {t: 'rect', x: 150, y: y + 1, w: 470 * left, h: 14, rx: 4, fill: '#DDD5BF'});
        if (keep) out.push({t: 'rect', x: 150, y: y + 1, w: Math.max(1.5, 470 * keep), h: 14, rx: 4, fill: '#6FAE3F', grad: ['#94C966', '#5A9434']});
        left = keep;
      });
      // 200 con: chấm sáng là con đúng kiểu ở mọi cặp gene
      const y2 = y1 + 24 + k * 21 + 14;
      let hit = 0;
      for (let j = 0; j < 200; j++) {
        const ok = j < got && a.every((_, i) => fits(CELLS(a[i], b[i])[cell(j, i)], s[`w${i}`]));
        if (ok) hit++;
        out.push({t: 'circle', cx: 27 + (j % 50) * 11.96, cy: y2 + 8 + Math.floor(j / 50) * 13, r: ok ? 5.2 : 3.8, fill: j >= got ? '#F1EDE1' : ok ? '#E0982A' : '#CFC4A6', ...(ok ? {stroke: '#8C5210', w: 1} : {})});
      }
      out.push(txt(W / 2, y2 + 74, `Đã sinh ${got} con, ${n(hit)} con đúng kiểu đang tìm ở cả ${k} cặp gene`, {size: 15, bold: true, fill: C.green}));
      return out;
    },
    readouts: [
      {label: 'Phần đúng kiểu ở từng cặp', value: (_p, _t, s) => a.map((_, i) => `${label(s[`w${i}`], i)}: ${n(partOf(a[i], b[i], s[`w${i}`]) * 4)}/4`).join(', ')},
      {label: 'Phần đúng kiểu ở mọi cặp', value: (_p, _t, s) => `${n(a.reduce((m, _, i) => m * partOf(a[i], b[i], s[`w${i}`]) * 4, 1))}/${n(4 ** k)}`},
      {label: 'Số loại kiểu gene ở đời con', value: () => n(a.reduce((m, _, i) => m * kinds(i), 1))},
      {label: 'Số loại kiểu hình ở đời con', value: () => n(a.reduce((m, _, i) => m * looks(i), 1))},
    ],
    tell: (_p, t, s) => {
      const parts = a.map((_, i) => partOf(a[i], b[i], s[`w${i}`]));
      const none = parts.indexOf(0);
      if (none >= 0) return `Ở cặp gene ${L[none]}, không ô nào cho kiểu ${label(s[`w${none}`], none)}. Chỉ một cặp không có thì cả đời con cũng không có con nào đúng kiểu.`;
      const hard = parts.indexOf(Math.min(...parts));
      return `Mỗi cặp gene có một khung lai riêng và bốc độc lập với các cặp khác. Qua mỗi cặp, số con còn đúng kiểu lại vơi đi một phần, vơi nhiều nhất ở cặp ${L[hard]}. ${t < 3 ? 'Mới sinh ít con nên có thể chưa gặp con nào đúng kiểu.' : 'Con đúng kiểu ở mọi cặp nằm rải rác, hiếm hơn hẳn con đúng kiểu ở một cặp.'}`;
    },
    grip: {key: 'w0', name: `thẻ cặp ${L[0]}`, tray: true, alt: a.slice(1).map((_, i) => ({key: `w${i + 1}`, name: `thẻ cặp ${L[i + 1]}`, tray: true}))},
    tryIt: 'Đổi kiểu cần tìm ở một cặp gene, đoán thanh nào ngắn đi trước khi xem.',
    see: 'Mỗi cặp gene là một lần sàng. Phần còn lại sau mọi lần sàng là tích các phần.',
    note: 'Các cặp gene nằm trên các cặp nhiễm sắc thể khác nhau nên phân li độc lập: xét riêng từng cặp rồi nhân.',
  };
}

// ------------------------------------------------------------------ giao tử: cả cơ thể hay chỉ một tế bào
export const treeOf = (g: string[]): string[] => g.reduce<string[]>((v, q) => v.flatMap((x) => [...new Set(q)].map((c) => x + c)), ['']);
/** nhiễm sắc thể kép hoặc đơn mang một gene, chữ nằm cạnh */
const chrom = (x: number, y: number, k: number, color: string, ch: string, twin: boolean, right = true): Shape[] => [
  ...(twin ? [-1, 1] : [0]).flatMap((d) => [...arm(x + d * 3.6 * k, y, 12 * k, true, d * 3 * k, 6.6 * k, color), ...arm(x + d * 3.6 * k, y, 15 * k, false, d * 3.4 * k, 6.6 * k, color)]),
  {t: 'circle', cx: x, cy: y, r: (twin ? 3.4 : 2.4) * k, fill: '#2B2823'}, txt(x + (right ? 1 : -1) * (twin ? 15 : 11) * k, y + 4.5 * k, ch, {size: 13.5 * k + 1, bold: true, fill: color, anchor: right ? 'start' : 'end'}),
];
export function gameteScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const g = fig.g as string[];
  const L = fig.letters as string[];
  const want = fig.want as string | undefined;
  const all = treeOf(g);
  const het = g.map((q, i) => (q[0] !== q[1] ? i : -1)).filter((i) => i >= 0);
  const sign = (c: string, i: number) => (c === 'A' ? L[i] : L[i].toLowerCase());
  const say = (h: string) => [...h].map(sign).join('');
  const luck = draws(200, 5519);
  const H = 470;
  const turned = (p: P, i: number) => p[`o${i}`] === 1;
  /** hai loại giao tử của một tế bào: nửa trên nhận nhiễm sắc thể phía trên mặt phẳng */
  const two = (p: P) => [0, 1].map((side) => g.map((q, i) => (turned(p, i) ? q[1 - side] : q[side])).join(''));
  const body = (t: number): Shape[] => {
    const got = Math.min(200, Math.floor(t * 8));
    const tally = all.map(() => 0);
    luck.slice(0, got).forEach((u) => tally[Math.floor(u * all.length)]++);
    const last = got > 0 && got < 200 ? Math.floor(luck[got - 1] * all.length) : -1;
    const gap = Math.min(64, 400 / all.length);
    const Y = (i: number) => 232 + (i - (all.length - 1) / 2) * gap;
    const X = (d: number) => 96 + (d * 300) / g.length;
    const out: Shape[] = [panel(10, 10, 620, 448), ...cellAt(56, 232, 40, 34), txt(56, 238, g.map((q, i) => [...q].map((c) => sign(c, i)).join('')).join(''), {size: Math.min(17, 78 / g.length), bold: true})];
    // cây rẽ nhánh: mỗi tầng là một cặp gene, nút nằm giữa các lá của nó
    const paths = new Map<string, number>();
    for (let d = 0; d <= g.length; d++) for (const h of new Set(all.map((q) => q.slice(0, d)))) {
      const kids = all.map((q, i) => (q.startsWith(h) ? i : -1)).filter((i) => i >= 0);
      paths.set(h, Y((kids[0] + kids[kids.length - 1]) / 2));
    }
    for (const [h, y] of paths) {
      if (!h) continue;
      const d = h.length;
      const [from, on] = [paths.get(h.slice(0, -1))!, last >= 0 && all[last].startsWith(h)];
      const col = h[d - 1] === 'A' ? ROSE : NAVY;
      out.push(ln(X(d - 1) + (d > 1 ? 13 : 0), from, X(d) - 13, y, {stroke: on ? '#E0982A' : '#B9AE94', w: on ? 4 : 2}), {t: 'circle', cx: X(d), cy: y, r: Math.min(13, gap * 0.46 + (d < g.length ? 4 : 0)), fill: '#FFFDF7', stroke: col, w: 2}, txt(X(d), y + 5, sign(h[d - 1], d - 1), {size: Math.min(15, gap * 0.6 + 4), bold: true, fill: col}));
    }
    all.forEach((h, i) => {
      const [y, r] = [Y(i), Math.min(17, gap * 0.45)];
      const mine = h === want;
      const word = say(h);
      out.push(ln(X(g.length) + 14, y, 430, y, {stroke: '#CFC4A6', w: 1.4, dash: '3 4'}), {t: 'rect', x: 432, y: y - r, w: 62, h: 2 * r, rx: r, fill: mine ? '#FFE7A8' : '#FFF6E2', grad: mine ? ['#FFF3CF', '#FFD978'] : ['#FFFDF7', '#F3DDB4'], stroke: mine ? '#E0982A' : '#B98A4B', sw: mine ? 2.6 : 1.3}, txt(463, y + 5, word, {size: Math.min(15, gap * 0.62 + 2), bold: true}), {t: 'rect', x: 502, y: y - Math.min(6, r * 0.7), w: 116, h: 2 * Math.min(6, r * 0.7), rx: 4, fill: BAR}, {t: 'rect', x: 502, y: y - Math.min(6, r * 0.7), w: got ? Math.min(116, (58 * tally[i] * all.length) / got) : 0, h: 2 * Math.min(6, r * 0.7), rx: 4, fill: '#D98B2A'}, ln(560, y - r * 0.8, 560, y + r * 0.8, {stroke: C.red, w: 2}));
    });
    out.push(txt(W / 2, 450, `Đã đếm ${got} giao tử, vạch đỏ là phần chia đều cho mọi loại`, {size: 14, bold: true, fill: C.green}), txt(463, 26, 'giao tử', {size: 12.5, bold: true, fill: C.grey}));
    return out;
  };
  const one = (p: P, t: number, egg: boolean): Shape[] => {
    const out: Shape[] = [panel(10, 10, 620, 448)];
    const k = g.length;
    const size = k > 3 ? 0.72 : k > 2 ? 0.88 : 1.05;
    const gap = Math.min(66, 190 / k);
    const mid = 232;
    // kì giữa I: hai chiếc của mỗi cặp đứng hai bên mặt phẳng xích đạo
    const slide = Math.min(1, Math.max(0, (t - 2) / 2));
    out.push(...cellAt(112, mid, 90, 40 + (gap * k) / 1.7), ln(112, mid - 30 - (gap * k) / 2, 112, mid + 30 + (gap * k) / 2, {stroke: '#B98A4B', w: 1.4, dash: '5 5'}), txt(112, 34, 'Kì giữa I', {size: 14, bold: true}));
    g.forEach((q, i) => {
      const y = mid + (i - (k - 1) / 2) * gap;
      const [l, r] = turned(p, i) ? [1, 0] : [0, 1];
      out.push(...chrom(90 - slide * 14, y, size, l ? NAVY : ROSE, sign(q[l], i), true, false), ...chrom(134 + slide * 14, y, size, r ? NAVY : ROSE, sign(q[r], i), true, true));
    });
    const [h1, h2] = two(p);
    const second = t > 4;
    const third = t > 7.5;
    const small = Math.min(0.82, 2.1 / k);
    const row = (x: number, y: number, h: string, side: 0 | 1, twin: boolean, s: number): Shape[] => [...h].flatMap((c, i) => chrom(x + (i - (k - 1) / 2) * 34 * s * (twin ? 1.25 : 1.1) - 5 * s, y, s, (turned(p, i) ? 1 - side : side) ? NAVY : ROSE, sign(c, i), twin));
    if (second) {
      out.push(txt(316, 34, 'Sau giảm phân I', {size: 14, bold: true}));
      ([[h1, 134, 0], [h2, 330, 1]] as const).forEach(([h, y, side]) => out.push(ln(206, mid + (y - mid) * 0.3, 240, y, {stroke: '#8A8478', w: 2, arrow: true}), ...cellAt(316, y, egg && side ? 52 : 72, egg && side ? 40 : 56), ...row(316, y, h, side, true, small * (egg && side ? 0.72 : 1))));
    }
    if (third) {
      out.push(txt(500, 34, egg ? 'Trứng và ba thể cực' : 'Bốn tinh trùng', {size: 14, bold: true}));
      [h1, h1, h2, h2].forEach((h, i) => {
        const y = 84 + i * 98;
        const big = egg && i === 0;
        out.push(ln(i > 1 && egg ? 370 : 390, i < 2 ? 134 : 330, 432, y, {stroke: '#8A8478', w: 2, arrow: true}), ...cellAt(490, y, egg ? (big ? 52 : 30) : 44, egg ? (big ? 44 : 26) : 32), ...row(490, y, h, i < 2 ? 0 : 1, false, small * (egg && !big ? 0.62 : 0.95)), txt(egg && !big ? 526 : 552, y + 5, `${say(h)}${egg && !big ? ' (thể cực)' : ''}`, {size: egg && !big ? 12 : 17, bold: true, anchor: 'start', fill: egg && !big ? C.grey : C.ink}));
        if (!egg) out.push({t: 'path', d: `M534 ${y} q8 -7 16 0`, stroke: '#B98A4B', w: 2, o: 0.9});
      });
    }
    out.push(txt(W / 2, 450, t < 2 ? 'Mỗi cặp nhiễm sắc thể kép xếp thành hai hàng' : t < 4 ? 'Hai chiếc của mỗi cặp đang tách về hai phía' : t < 7.5 ? 'Mỗi tế bào nhận một chiếc của mỗi cặp' : 'Hai chromatid của mỗi chiếc tách nhau', {size: 14, bold: true, fill: C.green}));
    return out;
  };
  return {
    viewBox: [W, H],
    sliders: [],
    choices: [{key: 'who', label: 'Xét', value: own(fig.who as string | undefined, 'body'), options: [['body', 'cả cơ thể (rất nhiều tế bào)'], ['sperm', 'một tế bào sinh tinh'], ['egg', 'một tế bào sinh trứng']]}],
    toggles: g.map((_, i) => ({key: `o${i}`, label: `Cặp ${L[i]} xếp ngược lại`, value: false, when: ['who', ['sperm', 'egg']] as [string, string[]]})),
    time: {max: 25, autoplay: true, label: 'Giảm phân'},
    draw: (p, t, s) => (s.who === 'body' ? body(t) : one(p, t, s.who === 'egg')),
    readouts: [
      {label: 'Số cặp gene dị hợp', value: () => `${het.length}`},
      {label: 'Số loại giao tử', value: (p, _t, s) => n(s.who === 'body' ? all.length : s.who === 'egg' ? 1 : new Set(two(p)).size)},
      {label: 'Các loại giao tử', when: ['who', ['sperm', 'egg']], value: (p, t, s) => (t < 7.5 ? 'chạy tiếp để xem' : s.who === 'egg' ? say(two(p)[0]) : [...new Set(two(p))].map(say).join(', '))},
      {label: 'Phần của mỗi loại', when: ['who', ['body']], value: () => `1/${n(all.length)}`},
    ],
    tell: (p, t, s) => {
      if (s.who === 'body') return het.length ? `Cứ gặp một cặp gene dị hợp, đường đi của giao tử lại rẽ làm hai ngả bằng nhau; cặp đồng hợp thì đi thẳng. ${t < 3 ? 'Mới đếm ít giao tử nên các loại còn chênh nhau.' : 'Đếm nhiều giao tử thì các loại gần đều nhau.'}` : 'Mọi cặp gene đều đồng hợp nên không có chỗ rẽ, giao tử nào cũng như nhau.';
      if (t < 4) return 'Trong một tế bào, các cặp nhiễm sắc thể kép xếp hai hàng ở giữa rồi mỗi cặp tách về hai phía. Lần xếp này quyết định allele nào đi cùng nhau.';
      if (t < 7.5) return 'Tế bào đã chia đôi. Mỗi tế bào con giữ một chiếc nhiễm sắc thể kép của từng cặp, nên hai tế bào mang hai tổ hợp allele bù nhau.';
      return s.who === 'egg' ? 'Bốn tế bào được tạo ra nhưng chỉ một tế bào lớn thành trứng, ba tế bào nhỏ là thể cực và tiêu biến.' : `Bốn tinh trùng đi thành từng đôi giống nhau, vì hai chromatid của một nhiễm sắc thể kép mang cùng allele khi không có trao đổi chéo. ${turned(p, 0) || turned(p, 1) ? 'Xếp ngược một cặp thì tổ hợp allele đổi, nhưng một tế bào vẫn chỉ xếp được một cách.' : ''}`;
    },
    grip: {key: 'who', name: 'thẻ đang xét', tray: true},
    tryIt: 'Đổi giữa cả cơ thể và một tế bào, đoán số loại giao tử trước khi chạy.',
    see: 'Một tế bào chỉ xếp được một cách, còn cả cơ thể có rất nhiều tế bào xếp đủ mọi cách.',
    note: 'Các gene nằm trên các cặp nhiễm sắc thể khác nhau, giảm phân bình thường và không có trao đổi chéo.',
  };
}

// ------------------------------------------------------------------ quần thể qua các thế hệ
export type Pool = [number, number, number];
export type Way = 'self' | 'random' | 'cull' | 'selfcull';
/** một thế hệ: tự thụ thì Aa còn một nửa; ngẫu phối thì về p², 2pq, q²; loại aa thì chỉ AA, Aa góp giao tử */
export function nextGen([x, y, z]: Pool, way: Way): Pool {
  const all = x + y + z || 1;
  if (way === 'self') return [(x + y / 4) / all, y / 2 / all, (z + y / 4) / all];
  const live = way === 'random' ? all : x + y || 1;
  if (way === 'selfcull') return [(x + y / 4) / live, y / 2 / live, y / 4 / live];
  const p = (x + y / 2) / live;
  return [p * p, 2 * p * (1 - p), (1 - p) ** 2];
}
const share40 = (v: Pool): number[] => {
  const raw = v.map((q) => q * 40);
  const base = raw.map(Math.floor);
  const order = raw.map((q, i) => [q - base[i], i]).sort((a, b) => b[0] - a[0]);
  for (let i = 0; base.reduce((a, q) => a + q, 0) < 40; i++) base[order[i % 3][1]]++;
  return base;
};
export function poolScene(fig: Fig): SceneData {
  if (fig.abo) return bloodScene(fig);
  const n = veiled(fig);
  const {num} = fig;
  const L = own(fig.letter as string | undefined, 'A');
  const l = L.toLowerCase();
  const q = (fig.traits as Trait[] | undefined)?.[0];
  const [cd, cr] = [q && TINT[q.d] ? TINT[q.d] : '#C9302C', q && TINT[q.r] ? TINT[q.r] : '#F6EFD8'];
  const names = [`${L}${L}`, `${L}${l}`, `${l}${l}`];
  const start = (p: P): Pool => {
    const rest = Math.max(0, 1 - p.x - p.y);
    const all = p.x + p.y + rest;
    return [p.x / all, p.y / all, rest / all];
  };
  const run = (p: P, s: S) => {
    const v = [start(p)];
    for (let i = 0; i < p.g; i++) v.push(nextGen(v[i], s.way as Way));
    return v;
  };
  const upto = (p: P, t: number) => Math.min(p.g, Math.floor(t / 1.6));
  const H = 486;
  const row = (p: P) => Math.min(76, 420 / (p.g + 1));
  const dotOf = (x: number, y: number, r: number, k: number, gone: boolean): Shape[] => [
    {t: 'circle', cx: x, cy: y, r, fill: k === 2 ? cr : cd, grad: k === 2 ? [shadeHex(cr, 0.3), cr, shadeHex(cr, -0.12)] : [shadeHex(cd, 0.4), cd, shadeHex(cd, -0.25)], gdir: 'r', stroke: shadeHex(k === 2 ? cr : cd, -0.45), w: 0.9},
    ...(k === 1 ? [{t: 'path', d: `M${x} ${y - r} a${r} ${r} 0 0 1 0 ${2 * r} Z`, fill: cr, stroke: shadeHex(cd, -0.4), w: 0.8} as Shape] : []),
    ...(gone ? [ln(x - r * 0.8, y - r * 0.8, x + r * 0.8, y + r * 0.8, {stroke: '#3A3532', w: 1.6})] : []),
  ];
  return {
    viewBox: [W, H],
    sliders: [slider('x', 'Phần đồng hợp trội lúc đầu', '', 0, 1, 0.05, own(num.x, 0.2), 1), slider('y', 'Phần dị hợp lúc đầu', '', 0, 1, 0.05, own(num.y, 0.8), 1), slider('g', 'Số thế hệ', 'thế hệ', 1, 6, 1, own(num.g, 3), 6)],
    choices: [{key: 'way', label: 'Cách sinh sản', value: own(fig.way as string | undefined, 'self'), options: [['self', 'tự thụ phấn'], ['random', 'giao phối ngẫu nhiên'], ['cull', `ngẫu phối, ${names[2]} không sinh con`], ['selfcull', `tự thụ, ${names[2]} không sinh con`]]}],
    time: {max: 12, autoplay: true, label: 'Qua các thế hệ'},
    draw: (p, t, s) => {
      const v = run(p, s);
      const show = upto(p, t);
      const rh = row(p);
      const cull = s.way === 'cull' || s.way === 'selfcull';
      const out: Shape[] = [panel(10, 10, 620, 440)];
      v.slice(0, show + 1).forEach((q0, i) => {
        const y = 16 + i * rh;
        const c = share40(q0);
        const r = Math.min(6.2, rh * 0.15);
        out.push(txt(24, y + rh * 0.36, i ? `Thế hệ ${i}` : 'Lúc đầu', {size: 14, bold: true, anchor: 'start'}));
        let j = 0;
        c.forEach((m, k) => {
          for (let a = 0; a < m; a++, j++) out.push(...dotOf(112 + j * 12.9, y + rh * 0.3, r, k, cull && k === 2));
        });
        const by = y + rh * 0.52;
        const bh = Math.min(20, rh * 0.3);
        let bx = 105;
        q0.forEach((m, k) => {
          const w = 516 * m;
          if (w > 0.5) out.push({t: 'rect', x: bx, y: by, w, h: bh, fill: k === 0 ? cd : k === 1 ? '#EBA58E' : cr, stroke: '#6B5B45', sw: 0.8});
          if (w > (i ? 44 : 60)) out.push(txt(bx + w / 2, by + bh * 0.75, `${names[k]} ${i ? n(f1(m, 3)) : f1(m, 3)}`, {size: Math.min(13, bh * 0.72), bold: true, fill: k === 0 && !['#E8BE3A', '#FBF7EC'].includes(cd) ? '#FFFFFF' : C.ink, halo: false}));
          bx += w;
        });
        // vạch xanh: tần số allele trội
        const pa = q0[0] + q0[1] / 2;
        out.push(poly([[105 + 516 * pa, by + bh], [100 + 516 * pa, by + bh + 7], [110 + 516 * pa, by + bh + 7]], {fill: C.blue, close: true}));
        if (i) out.push(ln(60, y - rh * 0.42, 60, y + rh * 0.08, {stroke: '#8A8478', w: 2, arrow: true}));
      });
      out.push(poly([[26, 463], [20, 473], [32, 473]], {fill: C.blue, close: true}), txt(38, 473, `tần số allele ${L} (tính từ mép trái thanh)`, {size: 13, bold: true, fill: C.blue, anchor: 'start'}), ...[0, 1, 2].flatMap((k) => [...dotOf(410 + k * 74, 468, 6.4, k, false), txt(422 + k * 74, 473, names[k], {size: 13, bold: true, anchor: 'start'})]));
      return out;
    },
    readouts: [
      {label: 'Đang xem', value: (p, t) => (upto(p, t) ? `thế hệ ${upto(p, t)}` : 'lúc đầu')},
      {label: 'Cấu trúc di truyền', value: (p, t, s) => run(p, s)[upto(p, t)].map((m, k) => `${upto(p, t) ? n(f1(m, 4)) : f1(m, 4)} ${names[k]}`).join(' : ')},
      {label: `Tần số allele ${L}, ${l}`, value: (p, t, s) => {
        const [x, y] = run(p, s)[upto(p, t)];
        return `${n(f1(x + y / 2, 4))} và ${n(f1(1 - x - y / 2, 4))}`;
      }},
    ],
    tell: (p, t, s) => {
      const g = upto(p, t);
      const v = run(p, s);
      const pa = v[0][0] + v[0][1] / 2;
      if (!g) return `Quần thể lúc đầu xếp thành hàng theo ba kiểu gene. ${v[0][1] > 0 ? 'Mỗi cá thể dị hợp giữ cả hai loại allele.' : 'Chưa có cá thể dị hợp nào.'}`;
      if (s.way === 'self') return v[0][1] > 0 ? 'Mỗi thế hệ tự thụ, nhóm dị hợp chỉ còn một nửa, nửa kia tách đều sang hai nhóm đồng hợp. Mốc tần số allele đứng yên: allele không mất đi, chỉ xếp lại chỗ.' : 'Không có cá thể dị hợp nên tự thụ bao nhiêu thế hệ thì các nhóm vẫn giữ nguyên.';
      if (s.way === 'random') return Math.abs(v[0][1] - 2 * pa * (1 - pa)) < 1e-6 ? 'Các nhóm không đổi từ thế hệ này sang thế hệ khác: quần thể đang ở trạng thái cân bằng.' : 'Chỉ sau một thế hệ giao phối ngẫu nhiên, ba nhóm đổi hẳn rồi giữ nguyên mãi. Mốc tần số allele không nhúc nhích.';
      return `Cá thể đồng hợp lặn không để lại con nên mỗi thế hệ mất bớt allele lặn, mốc tần số allele trội nhích dần sang phải. ${g > 2 ? 'Càng về sau nhích càng chậm, vì allele lặn còn lại trốn trong cá thể dị hợp.' : ''}`;
    },
    grip: {key: 'g', name: 'số thế hệ', at: (p) => [62, 16 + p.g * row(p) + row(p) * 0.3], alt: [{key: 'way', name: 'thẻ cách sinh sản', tray: true}]},
    tryIt: 'Đổi cách sinh sản, đoán nhóm dị hợp và mốc allele thay đổi thế nào.',
    see: 'Tự thụ và ngẫu phối làm đổi tỉ lệ kiểu gene nhưng không làm đổi tần số allele.',
    note: `Mỗi hàng vẽ 40 cá thể đại diện. Nửa đậm, nửa nhạt là dị hợp.${q ? ` ${L} quy định ${q.noun} ${q.d}, ${l} quy định ${q.noun} ${q.r}.` : ''}`,
  };
}
const BLOOD: [string, string][] = [['A', '#E9A29B'], ['B', '#9FBCE6'], ['AB', '#CDB2E0'], ['O', '#F2E3BC']];
/** nhóm máu ABO trong quần thể cân bằng: hình vuông đơn vị chia theo tần số ba allele */
export const bloodShare = (p: number, q: number): number[] => {
  const r = 1 - p - q;
  return [p * p + 2 * p * r, q * q + 2 * q * r, 2 * p * q, r * r];
};
function bloodScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const read = (p: P) => {
    const b = Math.min(p.b, 1 - p.a);
    return [p.a, b, Math.max(0, 1 - p.a - b)];
  };
  const names = ['Iᴬ', 'Iᴮ', 'Iᴼ'];
  const group = (i: number, j: number) => (i === 2 && j === 2 ? 3 : (i === 0 && j === 1) || (i === 1 && j === 0) ? 2 : i === 0 || j === 0 ? 0 : 1);
  const luck = draws(400, 90121);
  const side = 330;
  const [gx, gy] = [58, 60];
  return {
    viewBox: [W, 440],
    sliders: [slider('a', 'Tần số allele Iᴬ', '', 0, 1, 0.05, own(fig.num.a, 0.3), 1), slider('b', 'Tần số allele Iᴮ', '', 0, 1, 0.05, own(fig.num.b, 0.2), 1)],
    time: {max: 25, autoplay: true, label: 'Sinh các con'},
    draw: (p, t) => {
      const v = read(p);
      const from = [0, v[0], v[0] + v[1]];
      const out: Shape[] = [panel(12, 12, 392, 410), txt(gx + side / 2, 30, 'giao tử của bố', {size: 13, bold: true, fill: C.blue}), {t: 'text', x: 26, y: gy + side / 2, s: 'giao tử của mẹ', size: 13, bold: true, fill: C.rose, rot: -90}];
      v.forEach((w, j) => w > 0.03 && out.push(txt(gx + side * (from[j] + w / 2), 52, names[j], {size: 15, bold: true, fill: C.blue}), txt(gx - 12, gy + side * (from[j] + w / 2) + 5, names[j], {size: 15, bold: true, fill: C.rose})));
      v.forEach((h, i) => v.forEach((w, j) => {
        if (w * h <= 0) return;
        const k = group(i, j);
        const [x, y, cw, ch] = [gx + side * from[j], gy + side * from[i], side * w, side * h];
        out.push({t: 'rect', x, y, w: cw, h: ch, fill: BLOOD[k][1], grad: [shadeHex(BLOOD[k][1], 0.3), BLOOD[k][1]], stroke: '#FFFFFF', sw: 2});
        if (Math.min(cw, ch) > 34) out.push(...drop(x + cw / 2, y + ch / 2, Math.min(20, Math.min(cw, ch) * 0.32), BLOOD[k][0]));
      }));
      const got = Math.min(200, Math.floor(t * 8));
      const tally = [0, 0, 0, 0];
      for (let j = 0; j < got; j++) {
        const [a, b] = [luck[2 * j], luck[2 * j + 1]];
        tally[group(slot(v, b), slot(v, a))]++;
        out.push({t: 'circle', cx: gx + side * a, cy: gy + side * b, r: 3, fill: '#3A3532', o: 0.7});
      }
      BLOOD.forEach(([w, col], k) => {
        const y = 52 + k * 88;
        const part = bloodShare(v[0], v[1])[k];
        out.push(...drop(440, y + 14, 21, w), txt(470, y + 8, `Nhóm ${w}: ${n(tally[k])} người`, {size: 15, bold: true, anchor: 'start'}), {t: 'rect', x: 470, y: y + 18, w: 150, h: 14, rx: 6, fill: BAR}, {t: 'rect', x: 470, y: y + 18, w: got ? (150 * tally[k]) / got : 0, h: 14, rx: 6, fill: shadeHex(col, -0.25)}, ln(470 + 150 * part, y + 14, 470 + 150 * part, y + 36, {stroke: C.red, w: 2.4}));
      });
      out.push(txt(516, 412, `${got} người, vạch đỏ là lí thuyết`, {size: 13, bold: true, fill: C.green}));
      return out;
    },
    readouts: [{label: 'Tần số Iᴼ', value: (p) => (fig.r || fig.seek ? f1(read(p)[2], 4) : n(f1(read(p)[2], 4)))}, {label: 'Tỉ lệ các nhóm máu', value: (p) => bloodShare(read(p)[0], read(p)[1]).map((m, k) => `${BLOOD[k][0]}: ${fig.seek ? f1(100 * m, 2) : n(f1(100 * m, 2))}%`).join(', ')}],
    tell: (p, t) => {
      const v = read(p);
      return `Mỗi người con là một chấm rơi ngẫu nhiên vào hình vuông: chỗ rơi theo chiều ngang cho biết allele nhận từ bố, theo chiều dọc cho biết allele nhận từ mẹ. ${v[2] > 0 && v[0] > 0 ? 'Nhóm A gồm ba mảnh: một mảnh nhận allele A từ cả hai bên và hai mảnh chỉ nhận từ một bên.' : 'Thiếu một loại allele nên vài mảnh biến mất.'} ${t < 3 ? 'Mới có ít chấm nên chưa thấy rõ mảnh nào đông.' : 'Mảnh nào rộng thì đông chấm hơn.'}`;
    },
    grip: {key: 'a', name: 'ranh giới allele Iᴬ', at: (p) => [gx + side * p.a, gy + side + 14]},
    tryIt: 'Kéo ranh giới allele Iᴬ, đoán nhóm máu nào đông lên.',
    see: 'Nhóm máu A gồm cả Iᴬ Iᴬ và Iᴬ Iᴼ nên phải cộng ba mảnh.',
    note: 'Quần thể cân bằng di truyền: cạnh hình vuông chia theo tần số ba allele, diện tích mỗi mảnh là tỉ lệ một kiểu gene.',
  };
}

// ------------------------------------------------------------------ đa bội, thể ba: giao tử không đều nhau
/** `a` là số allele trội trong `m` nhiễm sắc thể tương đồng; giao tử lấy 2 trong 4; thể ba cho cả giao tử n và n + 1; lưỡng bội lấy 1 trong 2 */
export function polyGametes(g: string): string[] {
  const c = [...g];
  if (c.length === 2) return c;
  const two = c.flatMap((x, i) => c.slice(i + 1).map((y) => x + y));
  return c.length === 3 ? [...c, ...two] : two;
}
const PAIRS4 = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const PAIRS3 = [[0], [1], [2], [0, 1], [0, 2], [1, 2]];
const sortA = (g: string) => [...g].sort((a, b) => (a < b ? -1 : 1)).join('');
const tallyOf = (v: string[]) => [...v.reduce((m, g) => m.set(g, (m.get(g) ?? 0) + 1), new Map<string, number>())];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
export const shrink = (v: [string, number][]): [string, number][] => {
  const d = v.reduce((s, q) => gcd(s, q[1]), 0) || 1;
  return v.map(([g, k]) => [g, k / d]);
};
export function polyScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const L = own(fig.letter as string | undefined, 'A');
  const say = (g: string) => [...g].map((c) => (c === 'A' ? L : L.toLowerCase())).join('');
  const [p1, p2] = [fig.p1 as string, fig.p2 as string | undefined];
  const traits = fig.traits as Trait[] | undefined;
  const look: Look = traits ? {traits: traits.slice(0, 1)} : {};
  const list = (g: string) => (g.length === 3 ? ['AAA', 'AAa', 'Aaa', 'aaa'] : g.length === 2 ? ['AA', 'Aa', 'aa'] : ['AAAA', 'AAAa', 'AAaa', 'Aaaa', 'aaaa']);
  const picks = draws(400, 6607);
  const mate = (s: S) => (p2 ? s.p2 : s.p1);
  const word = (up: boolean) => (traits?.[0] ? `${traits[0].noun} ${up ? traits[0].d : traits[0].r}` : up ? 'trội' : 'lặn');
  /** bốn (ba, hai) nhiễm sắc thể đứng cạnh nhau, hai chiếc đang được chọn nhô lên */
  const set = (x: number, y: number, g: string, on: number[]): Shape[] => [...g].flatMap((c, i) => {
    const cx = x + (i - (g.length - 1) / 2) * 27;
    const lift = on.includes(i) ? -13 : 0;
    const col = c === 'A' ? ROSE : NAVY;
    return [...arm(cx, y + lift, 17, true, 0, 10, col), ...arm(cx, y + lift, 21, false, 0, 10, col), {t: 'circle', cx, cy: y + lift, r: 2.8, fill: '#2B2823'} as Shape, txt(cx, y + 42, c === 'A' ? L : L.toLowerCase(), {size: 15, bold: true, fill: col}), ...(on.includes(i) ? [{t: 'rect', x: cx - 11, y: y - 40, w: 22, h: 60, rx: 9, stroke: '#E0982A', sw: 2.4} as Shape] : [])];
  });
  const which = (g: string) => (g.length === 4 ? PAIRS4 : g.length === 3 ? PAIRS3 : [[0], [1]]);
  const token = (x: number, y: number, g: string, hot: boolean, r: number): Shape[] => [{t: 'circle', cx: x, cy: y, r, fill: hot ? '#FFE7A8' : '#FFF6E2', grad: hot ? ['#FFF3CF', '#FFD978'] : ['#FFFDF7', '#F3DDB4'], stroke: hot ? '#E0982A' : '#B98A4B', w: hot ? 2.6 : 1.3}, txt(x, y + 4.6, say(g), {size: r * 0.82, bold: true})];
  const H = p2 ? 476 : 400;
  const single = (t: number, s: S): Shape[] => {
    const g = s.p1;
    const v = polyGametes(g);
    const now = Math.floor(t / 1.2) % v.length;
    const shown = Math.min(v.length, Math.floor(t / 1.2) + 1);
    const out: Shape[] = [panel(12, 12, 616, 376), ...cellAt(140, 180, 112, 100), ...set(140, 176, g, which(g)[now]), txt(140, 40, `cơ thể ${say(g)}`, {size: 17, bold: true}), txt(140, 312, g.length === 3 ? 'một cực nhận một chiếc,' : 'mỗi giao tử nhận', {size: 13, bold: true, fill: C.grey}), txt(140, 330, g.length === 3 ? 'cực kia nhận hai chiếc' : 'hai trong bốn chiếc', {size: 13, bold: true, fill: C.grey})];
    v.slice(0, shown).forEach((h, i) => out.push(...token(330 + (i % 3) * 104, 130 + Math.floor(i / 3) * 104, h, i === now, 34)));
    out.push(txt(434, 60, g.length === 3 ? 'Các cách tách nhau, khả năng như nhau' : 'Các cách rút hai chiếc, khả năng như nhau', {size: 14, bold: true}), txt(434, 330, `Gộp lại: ${shrink(tallyOf(v.map(sortA))).map(([h, k]) => `${n(k)} ${say(h)}`).join(' : ')}`, {size: 17, bold: true, fill: C.green}));
    return out;
  };
  return {
    viewBox: [W, H],
    sliders: [],
    choices: [{key: 'p1', label: p2 ? 'Kiểu gene cây mẹ' : 'Kiểu gene', value: p1, options: list(p1).map((g): [string, string] => [g, say(g)])}, ...(p2 ? [{key: 'p2', label: 'Kiểu gene cây bố', value: p2, options: list(p2).map((g): [string, string] => [g, say(g)])}] : [])],
    time: {max: p2 ? 25 : 14, autoplay: true, label: p2 ? 'Gieo đời con' : 'Rút nhiễm sắc thể'},
    draw: (_p, t, s) => {
      if (!p2) return single(t, s);
      const [a, b] = [polyGametes(s.p1), polyGametes(s.p2)];
      const got = Math.min(200, Math.floor(t * 8));
      const at = (j: number) => [Math.floor(picks[2 * j] * a.length), Math.floor(picks[2 * j + 1] * b.length)];
      const last = got > 0 && got < 200 ? at(got - 1) : null;
      const [gx, gy, side] = [262, 62, 306];
      const [cx, cy] = [side / b.length, side / a.length];
      const out: Shape[] = [{t: 'rect', x: 12, y: 12, w: 180, h: 366, rx: 12, fill: '#E4EFD6', grad: ['#EAF3F8', '#E4EFD6', '#C9DDB0'], stroke: '#B7CC9A', sw: 1}, panel(gx - 42, 20, side + 52, side + 52)];
      ([['♀', s.p1, 104, C.rose, last?.[0]], ['♂', s.p2, 290, C.blue, last?.[1]]] as const).forEach(([sex, g, y, col, on]) => out.push(...set(100, y, g, on === undefined ? [] : which(g)[on]), txt(30, y - 58, sex, {size: 22, bold: true, fill: col}), txt(104, y + 68, say(g), {size: 18, bold: true})));
      b.forEach((g, i) => out.push(...token(gx + cx * (i + 0.5), gy - 21, g, last?.[1] === i, 17)));
      a.forEach((g, j) => out.push(...token(gx - 21, gy + cy * (j + 0.5), g, last?.[0] === j, 17)));
      a.forEach((x, j) => b.forEach((y, i) => {
        const g = sortA(x + y);
        const up = g.includes('A');
        const hot = last && last[0] === j && last[1] === i;
        const [px, py] = [gx + i * cx, gy + j * cy];
        out.push({t: 'rect', x: px + 1, y: py + 1, w: cx - 2, h: cy - 2, rx: 5, fill: hot ? '#FFE7A8' : up ? '#FDF3CF' : '#CFE0F6', stroke: hot ? '#E0982A' : '#CFC4A6', sw: hot ? 2.6 : 1}, ...art(px + cx / 2, py + cy * 0.36, Math.min(12, cy * 0.24), up ? 'AA' : 'aa', '', false, look), txt(px + cx / 2, py + cy - 6, say(g), {size: Math.min(13, 9.6 + (cx - 51) * 0.03), bold: true}));
      }));
      const tally = [0, 0];
      for (let j = 0; j < got; j++) {
        const [q, r] = at(j);
        tally[(a[q] + b[r]).includes('A') ? 0 : 1]++;
      }
      const lo = (a.filter((g) => !g.includes('A')).length * b.filter((g) => !g.includes('A')).length) / (a.length * b.length);
      [1 - lo, lo].forEach((m, k) => {
        const x = 30 + k * 300;
        out.push(...art(x + 4, 408, 11, k ? 'aa' : 'AA', '', false, look), txt(x + 22, 413, `${word(!k)}: ${n(tally[k])}`, {size: 15, bold: true, anchor: 'start'}), {t: 'rect', x: x - 8, y: 422, w: 280, h: 11, rx: 5, fill: BAR}, {t: 'rect', x: x - 8, y: 422, w: got ? (280 * tally[k]) / got : 0, h: 11, rx: 5, fill: k ? '#6E9AD6' : '#E8BE3A'}, ln(x - 8 + 280 * m, 419, x - 8 + 280 * m, 436, {stroke: C.red, w: 2.4}));
      });
      out.push(txt(W / 2, 462, `Đã gieo ${got} cây (vạch đỏ là tỉ lệ lí thuyết)`, {size: 14, bold: true, fill: C.green}));
      return out;
    },
    readouts: [
      {label: p2 ? 'Giao tử cây mẹ' : 'Giao tử', value: (_p, _t, s) => shrink(tallyOf(polyGametes(s.p1).map(sortA))).map(([g, k]) => `${n(k)} ${say(g)}`).join(' : ')},
      ...(p2 ? [{label: 'Giao tử cây bố', value: (_p: P, _t: number, s: S) => shrink(tallyOf(polyGametes(s.p2).map(sortA))).map(([g, k]) => `${n(k)} ${say(g)}`).join(' : ')},
        {label: 'Tỉ lệ kiểu gene', value: (_p: P, _t: number, s: S) => shrink(tallyOf(polyGametes(s.p1).flatMap((a) => polyGametes(s.p2).map((b) => sortA(a + b)))).sort((a, b) => (a[0] < b[0] ? -1 : 1))).map(([g, k]) => `${n(k)} ${say(g)}`).join(' : ')},
        {label: 'Tỉ lệ kiểu hình', value: (_p: P, _t: number, s: S) => {
          const v = polyGametes(s.p1).flatMap((a) => polyGametes(s.p2).map((b) => ((a + b).includes('A') ? word(true) : word(false))));
          return shrink(tallyOf(v)).map(([g, k]) => `${n(k)} ${g}`).join(' : ');
        }}] : []),
    ],
    tell: (_p, t, s) => {
      const kinds = new Set(polyGametes(s.p1).map(sortA)).size;
      if (!p2) return s.p1.length === 3 ? 'Ba nhiễm sắc thể tương đồng không chia đều được: một cực nhận một chiếc, cực kia nhận hai chiếc. Vì thế có hai nhóm giao tử, một nhóm bình thường và một nhóm thừa một chiếc.' : kinds === 1 ? 'Bốn chiếc mang cùng một loại allele nên rút hai chiếc nào cũng được giao tử như nhau.' : 'Mỗi giao tử rút hai trong bốn chiếc. Rút được một chiếc trội kèm một chiếc lặn có nhiều cách hơn rút hai chiếc cùng loại, nên các loại giao tử không đều nhau.';
      return `Mỗi giao tử nhận hai trong bốn nhiễm sắc thể tương đồng, nên các loại giao tử không đều nhau. ${polyGametes(s.p1).concat(polyGametes(mate(s))).every((g) => g.includes('A')) ? 'Không giao tử nào chỉ mang allele lặn nên không có cây mang tính trạng lặn.' : t < 3 ? 'Mới gieo ít cây nên có thể chưa gặp cây mang tính trạng lặn.' : 'Muốn có cây mang tính trạng lặn thì cả hai giao tử đều phải toàn allele lặn, nên cây ấy hiếm.'}`;
    },
    grip: {key: 'p1', name: p2 ? 'thẻ cây mẹ' : 'thẻ kiểu gene', tray: true, ...(p2 ? {alt: [{key: 'p2', name: 'thẻ cây bố', tray: true}]} : {})},
    tryIt: 'Đổi thẻ kiểu gene, đếm số cách rút cho từng loại giao tử trước khi chạy.',
    see: 'Các cách rút có khả năng như nhau, nhưng loại giao tử nào có nhiều cách rút hơn thì nhiều hơn.',
    note: p1.length === 3 ? 'Thể ba: cặp này có ba chiếc. Mô hình coi mọi cách tách đều như nhau.' : 'Cây tứ bội: bốn chiếc tương đồng, giao tử lưỡng bội nhận hai chiếc bất kì.',
  };
}

// ------------------------------------------------------------------ k trong n người con
export const MATES: Record<string, {name: string; p: number}> = {
  hh: {name: 'Aa × Aa', p: 0.25}, hr: {name: 'Aa × aa', p: 0.5}, rr: {name: 'aa × aa', p: 1}, HH: {name: 'AA × Aa', p: 0}, xh: {name: 'XᴬXᵃ × XᴬY', p: 0.25}, dom: {name: 'Aa × Aa, bệnh trội', p: 0.75}, sex: {name: 'con trai, con gái', p: 0.5},
};
export function kidsScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const mate = own(fig.mate as string | undefined, 'hh');
  const sick = own(fig.sick as string | undefined, 'mắc bệnh');
  const luck = draws(1000, 31033);
  const H = 476;
  const say = (s: S) => (s.mate === 'sex' ? 'con trai' : sick);
  const seats = (p: P) => 2 ** p.n;
  // "ít nhất k người": khung và cột từ k trở lên đều đúng yêu cầu
  const least = !!fig.least;
  const fits1 = (c: number, k: number) => (least ? c >= k : c === k);
  const count = (m: number) => m.toString(2).replace(/0/g, '').length;
  return {
    viewBox: [W, H],
    sliders: [slider('n', 'Số người con', 'người', 1, 5, 1, own(fig.num.n, 3), 5), slider('k', 'Số con muốn xét', 'người', 0, 5, 1, own(fig.num.k, 1), 5)],
    choices: [{key: 'mate', label: 'Bố mẹ', value: mate, options: Object.entries(MATES).filter(([k]) => k === mate || ['hh', 'hr', 'sex', 'dom'].includes(k)).map(([k, q]): [string, string] => [k, q.name])}],
    time: {max: 25, autoplay: true, label: 'Hỏi nhiều gia đình'},
    draw: (p, t, s) => {
      const chance = MATES[s.mate].p;
      const boys = s.mate === 'sex';
      const got = Math.min(200, Math.floor(t * 8));
      const out: Shape[] = [panel(10, 10, 620, 262), txt(24, 32, `Mọi thứ tự sinh ${p.n} người con (viền cam: ${least ? 'ít nhất' : 'đúng'} ${p.k} người ${say(s)})`, {size: 14, bold: true, anchor: 'start'})];
      const cols = p.n === 5 ? 8 : p.n === 4 ? 4 : p.n === 3 ? 4 : seats(p);
      const rows = seats(p) / cols;
      const [cw, ch] = [Math.min(150, 604 / cols), Math.min(100, 226 / rows)];
      const x0 = W / 2 - (cw * cols) / 2;
      const r = Math.min(20, ch * 0.3, (cw - 10) / (p.n * 2.1));
      // sắp theo số con mang tính trạng để thấy từng nhóm
      const order = Array.from({length: seats(p)}, (_, m) => m).sort((a, b) => count(a) - count(b) || b - a);
      order.forEach((m, i) => {
        const [x, y] = [x0 + (i % cols) * cw, 42 + Math.floor(i / cols) * ch];
        const on = fits1(count(m), p.k);
        out.push({t: 'rect', x: x + 3, y: y + 3, w: cw - 6, h: ch - 6, rx: 9, fill: on ? '#FFF1CC' : '#FFFFFF', stroke: on ? '#E0982A' : '#DDD3BB', sw: on ? 2.6 : 1});
        for (let j = 0; j < p.n; j++) {
          const yes = !!((m >> (p.n - 1 - j)) & 1);
          out.push(...person(x + cw / 2 + (j - (p.n - 1) / 2) * r * 2, y + ch / 2 - r * 0.02, r, boys ? yes : j % 2 === 0, boys ? false : yes));
        }
      });
      // 200 gia đình xếp vào các ngăn theo số con mang tính trạng
      const tally = Array.from({length: p.n + 1}, () => 0);
      for (let f = 0; f < got; f++) tally[Array.from({length: p.n}, (_, j) => luck[f * 5 + j]).filter((u) => u < chance).length]++;
      const w = 600 / (p.n + 1);
      const best = Math.max(...tally.map((_, k) => binom(p.n, k, chance)));
      tally.forEach((c, k) => {
        const [x, on, part] = [20 + k * w, fits1(k, p.k), binom(p.n, k, chance)];
        const h = got ? Math.min(118, (c / got / best) * 96) : 0;
        out.push({t: 'rect', x: x + w * 0.18, y: 424 - h, w: w * 0.64, h, rx: 4, fill: on ? '#E0982A' : '#9FBCE6', grad: on ? ['#F5C063', '#D98B2A'] : ['#BFD3F0', '#7FA3D8']}, ln(x + w * 0.12, 424 - (part / best) * 96, x + w * 0.88, 424 - (part / best) * 96, {stroke: C.red, w: 2.4}), txt(x + w / 2, 442, `${k} ${say(s)}`, {size: p.n > 3 ? 12 : 13.5, bold: true, fill: on ? '#A85A10' : C.ink}));
        if (c) out.push(txt(x + w / 2, 419 - h, n(c), {size: 13, bold: true}));
      });
      out.push(ln(20, 424, 620, 424, {stroke: '#8A8478', w: 1.4}), txt(W / 2, 466, `${got} gia đình có ${p.n} con, vạch đỏ là lí thuyết`, {size: 14, bold: true, fill: C.green}));
      return out;
    },
    readouts: [
      {label: `Mỗi lần sinh, xác suất ${mate === 'sex' ? 'con trai' : sick}`, value: (_p, _t, s) => n(f1(MATES[s.mate].p, 3))},
      {label: 'Số thứ tự sinh đúng yêu cầu', value: (p) => n(order(p))},
      {label: 'Xác suất đúng số con muốn xét', value: (p, _t, s) => (p.k > p.n ? '0' : n(f1(Array.from({length: least ? p.n - p.k + 1 : 1}, (_, i) => binom(p.n, p.k + i, MATES[s.mate].p)).reduce((a, q) => a + q, 0), 4)))},
    ],
    tell: (p, t, s) => {
      if (p.k > p.n) return 'Số con muốn xét nhiều hơn số con của gia đình nên không có thứ tự sinh nào phù hợp.';
      const many = order(p) > 1;
      return `Mỗi lần sinh là một lần bốc mới, không phụ thuộc các anh chị đã sinh. ${many ? 'Người con cần xét có thể là con đầu, con giữa hay con út, nên có nhiều thứ tự sinh cùng thỏa mãn và phải cộng cả lại.' : 'Chỉ có một thứ tự sinh thỏa mãn.'} ${t < 3 ? 'Mới hỏi ít gia đình nên các cột chưa ổn định.' : MATES[s.mate].p < 0.5 ? `Đa số gia đình rơi vào các ngăn có ít con ${say(s)}.` : ''}`;
    },
    grip: {key: 'k', name: 'số con muốn xét', at: (p) => [20 + (600 / (p.n + 1)) * (Math.min(p.k, p.n) + 0.5), 436], alt: [{key: 'mate', name: 'thẻ bố mẹ', tray: true}]},
    tryIt: 'Đổi số con muốn xét, đếm số khung viền cam trước khi đọc cột.',
    see: 'Các thứ tự sinh khác nhau cùng thỏa mãn thì phải cộng lại.',
    note: mate === 'sex' ? 'Mỗi lần sinh, khả năng con trai và con gái như nhau.' : `Áo sậm: người ${sick}. Khung trên liệt kê thứ tự sinh, cột dưới đếm số gia đình.`,
  };
  function order(p: P) {
    return p.k > p.n ? 0 : Array.from({length: least ? p.n - p.k + 1 : 1}, (_, i) => Math.round(binom(p.n, p.k + i, 0.5) * 2 ** p.n)).reduce((a, q) => a + q, 0);
  }
}
