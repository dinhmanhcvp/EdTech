/** Phân tử và tế bào: gene với số nucleotide, liên kết hydrogen, đột biến một cặp; nhân đôi nhiều lần; không phân li nhiễm sắc thể. */
import {C, f1, ln, seeded, shadeHex, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import type {Fig} from './mech';
import {veiled} from './sceneGene';
import {arm, cellAt} from './sceneLink';
import {W, slider} from './sceneMech';

const panel = (x: number, y: number, w: number, h: number, fill = '#FBF7EC'): Shape => ({t: 'rect', x, y, w, h, rx: 11, fill, stroke: '#D8CDB2', sw: 1.1});
const own = <T>(v: T | undefined, d: T): T => (v === undefined ? d : v);
const vi = (v: number) => f1(v, 2);

// ------------------------------------------------------------------ gene: nucleotide, chiều dài, liên kết hydrogen, đột biến một cặp
const BASE: Record<string, string> = {A: '#D9574A', T: '#E9B53C', G: '#3F8F5B', C: '#3F74C2'};
const MATE: Record<string, string> = {A: 'T', T: 'A', G: 'C', C: 'G'};
const MUTS: [string, string][] = [['none', 'chưa đột biến'], ['AG', 'thay một cặp A-T bằng G-C'], ['GA', 'thay một cặp G-C bằng A-T'], ['AT', 'thay một cặp A-T bằng T-A'], ['-A', 'mất một cặp A-T'], ['-G', 'mất một cặp G-C'], ['+A', 'thêm một cặp A-T'], ['+G', 'thêm một cặp G-C']];
/** số nucleotide sau đột biến: [N, A, G] */
export function mutate(N: number, A: number, mut: string): [number, number, number] {
  const G = N / 2 - A;
  const [da, dg] = ({AG: [-1, 1], GA: [1, -1], '-A': [-1, 0], '-G': [0, -1], '+A': [1, 0], '+G': [0, 1]} as Record<string, number[]>)[mut] ?? [0, 0];
  return [N + 2 * (da + dg), A + da, G + dg];
}
/** một cặp nucleotide: khung đường, base khớp nhau, 2 hoặc 3 liên kết hydrogen */
const pairAt = (x: number, y: number, b: string, w: number, hot = false): Shape[] => {
  const m = MATE[b];
  const [h, gap] = [26, 15];
  const block = (c: string, up: boolean): Shape[] => {
    const y0 = up ? y - gap / 2 - h : y + gap / 2;
    const big = c === 'A' || c === 'G';
    const tip = up ? y0 + h : y0;
    const d = up ? 1 : -1;
    const mid = tip + d * (big ? 4 : -4);
    return [{t: 'path', d: `M${x - w / 2 + 1.5} ${up ? y0 : y0 + h} H${x + w / 2 - 1.5} V${tip} L${x} ${mid} L${x - w / 2 + 1.5} ${tip} Z`, fill: BASE[c], grad: up ? [shadeHex(BASE[c], 0.32), BASE[c]] : [BASE[c], shadeHex(BASE[c], 0.32)], stroke: shadeHex(BASE[c], -0.4), w: 1}, txt(x, up ? y0 + 18 : y0 + h - 8, c, {size: Math.min(16, w * 0.62), bold: true, fill: '#FFFFFF', halo: false})];
  };
  const bonds = b === 'A' || b === 'T' ? [-1, 1] : [-1.4, 0, 1.4];
  return [...(hot ? [{t: 'rect', x: x - w / 2 - 3, y: y - 46, w: w + 6, h: 92, rx: 8, fill: '#FFE7A8', stroke: '#E0982A', sw: 2.4} as Shape] : []), ...block(b, true), ...block(m, false), ...bonds.map((k) => ln(x + k * w * 0.2, y - gap / 2 + 1, x + k * w * 0.2, y + gap / 2 - 1, {stroke: '#2B2823', w: 1.8, dash: '2.4 2.4'}))];
};
const ribbon = (x1: number, x2: number, y: number, up: boolean): Shape[] => {
  const yy = up ? y - 37 : y + 37;
  return [ln(x1, yy, x2, yy, {stroke: '#A98A5E', w: 7}), ln(x1, yy - 1.4, x2, yy - 1.4, {stroke: '#E8D4AE', w: 2.2}), txt(x1 - 11, yy + 5, up ? "5'" : "3'", {size: 13, bold: true, fill: '#7A5A2E'}), txt(x2 + 11, yy + 5, up ? "3'" : "5'", {size: 13, bold: true, fill: '#7A5A2E'})];
};
export function dnaScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const given = new Set((fig.known as string[] | undefined) ?? []);
  const show = (k: string, v: number) => (given.has(k) ? vi(v) : n(vi(v)));
  const COUNT = 18;
  const HOT = 8;
  const seq = (pa: number) => {
    const r = seeded(4021);
    const at = Math.round(COUNT * 2 * pa);
    const v = Array.from({length: COUNT}, (_, i): string => (i < at ? 'A' : 'G'));
    for (let i = COUNT - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [v[i], v[j]] = [v[j], v[i]];
    }
    return v.map((b, i) => (i % 2 ? MATE[b] : b));
  };
  const H = 470;
  const [k1, k2] = (fig.by as [string, string] | undefined) ?? ['N', 'pa'];
  const N0 = own(fig.num.N, 3000);
  const BAR: Record<string, () => ReturnType<typeof slider>> = {
    C: () => slider('C', 'Số chu kì xoắn', 'vòng', 30, 240, 1, own(fig.num.C, N0 / 20)),
    N: () => slider('N', 'Tổng số nucleotide của gene', '', 600, 4800, 2, N0),
    L: () => slider('L', 'Chiều dài gene', 'Å', 1020, 8160, 3.4, own(fig.num.L, (N0 / 2) * 3.4)),
    pa: () => slider('pa', 'Loại A chiếm', '%', 5, 45, 1, own(fig.num.pa, 25), 50),
    pg: () => slider('pg', 'Loại G chiếm', '%', 5, 45, 1, own(fig.num.pg, 25), 50),
    A: () => slider('A', 'Số nucleotide loại A', '', 50, 2300, 1, own(fig.num.A, 750)),
    G: () => slider('G', 'Số nucleotide loại G', '', 50, 2300, 1, own(fig.num.G, 750)),
  };
  /** [tổng số, A, G] từ hai thanh đang có */
  const counts = (p: P): [number, number, number] => {
    if (k1 === 'A') return [2 * (p.A + p.G), p.A, p.G];
    const N = k1 === 'L' ? 2 * Math.round(p.L / 3.4) : k1 === 'C' ? 20 * p.C : p.N;
    const A = Math.min(N / 2, k2 === 'pa' ? Math.round((N * p.pa) / 100) : k2 === 'pg' ? N / 2 - Math.round((N * p.pg) / 100) : k2 === 'A' ? p.A : Math.max(0, N / 2 - p.G));
    return [N, A, N / 2 - A];
  };
  const changed = (p: P, mut: string) => mutate(counts(p)[0], counts(p)[1], mut);
  /** số trước → số sau đột biến: số đề cho cho gene ban đầu vẫn hiện để đối chiếu */
  const pair = (k: string, mut: string, v: number, w: number, unit = '') => (mut === 'none' ? `${show(k, v)}${unit}` : `${show(k, v)}${unit} → ${n(vi(w))}${unit}`);
  const bondsOf = ([, A, G]: [number, number, number]) => 2 * A + 3 * G;
  return {
    viewBox: [W, H],
    sliders: [BAR[k1](), BAR[k2]()],
    choices: [{key: 'mut', label: 'Đột biến ở một cặp', value: own(fig.mut as string | undefined, 'none'), options: MUTS}],
    draw: (p, _t, s) => {
      const before = counts(p);
      const base = seq(before[1] / before[0]);
      const need = {AG: 'A', AT: 'A', '-A': 'A', GA: 'G', '-G': 'G'}[s.mut];
      if (need) base[HOT] = need;
      const mutant = s.mut !== 'none';
      const after = mutate(before[0], before[1], s.mut);
      const w = 30;
      const X = (i: number) => 50 + w * (i + 0.5);
      const out: Shape[] = [panel(10, 10, 620, mutant ? 268 : 196)];
      const y1 = mutant ? 82 : 112;
      out.push(txt(24, 30, `Một đoạn của gene${mutant ? ' ban đầu' : ''}`, {size: 13.5, bold: true, anchor: 'start'}), ...ribbon(50, 50 + w * COUNT, y1, true), ...ribbon(50, 50 + w * COUNT, y1, false), ...base.flatMap((b, i) => pairAt(X(i), y1, b, w - 3, mutant && i === HOT && s.mut[0] !== '+')));
      if (mutant) {
        const y2 = 212;
        const next = s.mut === '-A' || s.mut === '-G' ? [...base.slice(0, HOT), ...base.slice(HOT + 1)] : s.mut[0] === '+' ? [...base.slice(0, HOT), s.mut[1], ...base.slice(HOT)] : [...base.slice(0, HOT), {AG: 'G', GA: 'A', AT: 'T'}[s.mut]!, ...base.slice(HOT + 1)];
        const cut = next.slice(0, COUNT + (s.mut[0] === '+' ? 1 : 0));
        const w2 = s.mut[0] === '+' ? (w * COUNT) / (COUNT + 1) : w;
        const lost = s.mut[0] === '-';
        out.push(txt(24, 156, 'Sau đột biến', {size: 13.5, bold: true, anchor: 'start', fill: C.red}), ln(X(HOT), 130, X(HOT), 160, {stroke: '#E0982A', w: 2.6, arrow: true}), ...ribbon(50, 50 + w2 * cut.length, y2, true), ...ribbon(50, 50 + w2 * cut.length, y2, false), ...cut.flatMap((b, i) => pairAt(50 + w2 * (i + 0.5), y2, b, w2 - 3, !lost && i === HOT)));
        if (lost) out.push(ln(50 + w * HOT, y2 - 48, 50 + w * HOT, y2 + 48, {stroke: C.red, w: 2.4, dash: '5 4'}), txt(50 + w * HOT, y2 + 60, 'chỗ mất', {size: 12.5, bold: true, fill: C.red}));
      }
      // thước chiều dài và số nucleotide từng loại
      const y0 = mutant ? 300 : 238;
      const now = mutant ? after : before;
      out.push(ln(50, y0, 590, y0, {stroke: '#6B5B45', w: 2}), ln(50, y0 - 6, 50, y0 + 6, {stroke: '#6B5B45', w: 2}), ln(590, y0 - 6, 590, y0 + 6, {stroke: '#6B5B45', w: 2}), txt(320, y0 + 19, `cả gene dài ${mutant ? n(vi((now[0] / 2) * 3.4)) : show('L', (counts(p)[0] / 2) * 3.4)} Å, mỗi cặp dài 3,4 Å`, {size: 14, bold: true}));
      const top = Math.max(before[1], before[2]) * 1.02;
      const gap = mutant ? 27 : 38;
      ['A', 'T', 'G', 'C'].forEach((b, i) => {
        const y = y0 + 36 + i * gap;
        const v = b === 'A' || b === 'T' ? now[1] : now[2];
        const old = b === 'A' || b === 'T' ? before[1] : before[2];
        out.push({t: 'circle', cx: 40, cy: y + 9, r: 11, fill: BASE[b], stroke: shadeHex(BASE[b], -0.4), w: 1}, txt(40, y + 14, b, {size: 14, bold: true, fill: '#FFFFFF', halo: false}), {t: 'rect', x: 60, y, w: 420, h: 18, rx: 6, fill: '#E6E2D8'}, {t: 'rect', x: 60, y, w: (420 * v) / top, h: 18, rx: 6, fill: BASE[b], grad: [shadeHex(BASE[b], 0.3), BASE[b]]}, txt(492, y + 14, `${mutant ? n(vi(v)) : show(b === 'A' || b === 'T' ? 'A' : 'G', v)}${v > old ? ' (tăng)' : v < old ? ' (giảm)' : ''}`, {size: 15, bold: true, anchor: 'start', fill: v === old ? C.ink : C.red}));
      });
      out.push(txt(W / 2, H - 12, 'A nối T bằng hai liên kết hydrogen, G nối C bằng ba liên kết', {size: 14, bold: true, fill: C.green}));
      return out;
    },
    readouts: [
      {label: 'Chiều dài gene', value: (p, _t, s) => pair('L', s.mut, (counts(p)[0] / 2) * 3.4, (changed(p, s.mut)[0] / 2) * 3.4, ' Å')},
      {label: 'Số chu kì xoắn', value: (p) => show('C', Math.floor(counts(p)[0] / 20))},
      {label: 'A = T', value: (p, _t, s) => pair('A', s.mut, counts(p)[1], changed(p, s.mut)[1])},
      {label: 'G = C', value: (p, _t, s) => pair('G', s.mut, counts(p)[2], changed(p, s.mut)[2])},
      {label: 'Số liên kết hydrogen', value: (p, _t, s) => pair('H', s.mut, bondsOf(counts(p)), bondsOf(changed(p, s.mut)))},
    ],
    tell: (p, _t, s) => {
      const [, A, G] = counts(p);
      const more = A < G ? 'Cặp G-C nhiều hơn cặp A-T nên hai mạch bám nhau chắc hơn.' : A > G ? 'Cặp A-T nhiều hơn cặp G-C nên hai mạch dễ tách hơn.' : 'Hai loại cặp nhiều bằng nhau.';
      const what: Record<string, string> = {AG: 'Một cặp A-T được thay bằng cặp G-C: gene vẫn dài như cũ nhưng chỗ ấy có thêm một liên kết hydrogen.', GA: 'Một cặp G-C được thay bằng cặp A-T: gene vẫn dài như cũ nhưng chỗ ấy bớt một liên kết hydrogen.', AT: 'Cặp A-T bị đảo thành T-A: số nucleotide từng loại và số liên kết hydrogen đều không đổi, chỉ trình tự đổi.', '-A': 'Mất một cặp A-T: gene ngắn đi một nấc và mọi bộ ba phía sau bị đọc lệch.', '-G': 'Mất một cặp G-C: gene ngắn đi một nấc và mọi bộ ba phía sau bị đọc lệch.', '+A': 'Chen thêm một cặp A-T: gene dài thêm một nấc và mọi bộ ba phía sau bị đọc lệch.', '+G': 'Chen thêm một cặp G-C: gene dài thêm một nấc và mọi bộ ba phía sau bị đọc lệch.'};
      return `Hai mạch của gene chạy ngược chiều nhau, A luôn đối diện T, G luôn đối diện C. ${what[s.mut] ?? more}`;
    },
    grip: {key: 'mut', name: 'thẻ đột biến', tray: true, alt: [{key: k2, name: k2 === 'G' || k2 === 'pg' ? 'phần của loại G' : 'phần của loại A', at: (p, s) => { const [, A, G] = counts(p); return [60 + (420 * A) / (Math.max(A, G) * 1.02), (s.mut === 'none' ? 238 : 300) + 45]; }}]},
    tryIt: 'Đổi thẻ đột biến, đoán chiều dài và số liên kết hydrogen đổi thế nào trước khi xem.',
    see: 'Thay cặp thì gene không đổi chiều dài. Mất hoặc thêm cặp thì đổi cả chiều dài lẫn cách đọc phía sau.',
    note: 'Đoạn trên hình chỉ là một phần rất nhỏ của gene, tỉ lệ các loại cặp vẽ gần đúng theo đề.',
  };
}

// ------------------------------------------------------------------ nhân đôi, nguyên phân nhiều lần
const OLD = '#D9822B';
const NEW = '#3F74C2';
const duplex = (x: number, y: number, h: number, left: string, right: string, k: number): Shape[] => {
  const turns = Math.max(1, Math.round(h / (18 * k)));
  const step = h / turns;
  const a = 5.2 * k;
  const wave = (d: number) => `M${x + d * a} ${y - h / 2} ${Array.from({length: turns}, (_, i) => `C${x + d * a * (i % 2 ? -1 : 1)} ${y - h / 2 + step * (i + 0.5)} ${x - d * a * (i % 2 ? -1 : 1)} ${y - h / 2 + step * (i + 0.5)} ${x - d * a * (i % 2 ? -1 : 1)} ${y - h / 2 + step * (i + 1)}`).join(' ')}`;
  return [...Array.from({length: turns}, (_, i) => ln(x - a * 0.85, y - h / 2 + step * (i + 0.12), x + a * 0.85, y - h / 2 + step * (i + 0.12), {stroke: '#B9AE94', w: 1.3 * k})), {t: 'path', d: wave(-1), stroke: left, w: 3.2 * k}, {t: 'path', d: wave(1), stroke: right, w: 3.2 * k}];
};
export function doubleScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const cells = fig.what === 'cell';
  // đề hỏi số lần và cho số lượng cuối: số đếm phải hiện thì mới đối chiếu được với đề
  const cnt = fig.seek ? (v: string) => v : n;
  const many = own(fig.num.m, 1);
  const chr = own(fig.num.c, 8);
  const H = 470;
  const at = (p: P, t: number) => Math.min(p.k, Math.floor(t / 1.8));
  const word = cells ? 'tế bào' : 'phân tử DNA';
  return {
    viewBox: [W, H],
    sliders: [slider('k', cells ? 'Số lần nguyên phân' : 'Số lần nhân đôi', 'lần', 1, 6, 1, own(fig.num.k, 3), 12), ...(cells ? [slider('c', 'Bộ nhiễm sắc thể 2n', 'chiếc', 4, 48, 2, chr)] : [])],
    time: {max: 14, autoplay: true, label: cells ? 'Qua các lần nguyên phân' : 'Qua các lần nhân đôi'},
    draw: (p, t) => {
      const g = at(p, t);
      const rows = Math.min(5, p.k);
      const rh = Math.min(104, 410 / (rows + 1));
      const out: Shape[] = [panel(10, 10, 620, 416)];
      if (cells && p.c > 8) out.push(txt(622, 26, `2n = ${p.c}, mỗi tế bào vẽ 8 chiếc làm ví dụ`, {size: 12, bold: true, anchor: 'end', fill: C.grey}));
      for (let i = 0; i <= Math.min(g, rows); i++) {
        // quá năm lần thì hàng cuối vẽ 32 đại diện của lần đang xem
        const gen = i === rows ? Math.max(i, g) : i;
        const c = 2 ** Math.min(gen, 5);
        const y = 14 + rh * (i + 0.5);
        const w = 540 / c;
        const X = (j: number, m: number) => 84 + (540 / m) * (j + 0.5);
        out.push(txt(20, y + 5, gen ? `Lần ${gen}` : 'Ban đầu', {size: 13, bold: true, anchor: 'start', fill: C.grey}));
        if (i) for (let j = 0; j < c; j++) out.push(ln(X(Math.floor(j / 2), c / 2), y - rh + rh * 0.36, X(j, c), y - rh * 0.4, {stroke: '#CFC4A6', w: 1.5}));
        for (let j = 0; j < c; j++) {
          const x = X(j, c);
          if (cells) {
            const [rx, ry] = [Math.min(46, w * 0.46), Math.min(rh * 0.38, w * 0.46, 36)];
            out.push(...cellAt(x, y, rx, ry));
            if (rx > 13) {
              const m = Math.min(p.c, 8);
              const k = Math.min(1, rx / 46);
              for (let a = 0; a < m; a++) {
                const [cx, cy] = [x + ((a % 4) - 1.5) * 16 * k, y + (Math.floor(a / 4) - (m > 4 ? 0.5 : 0)) * 25 * k * (ry / 36 + 0.1)];
                const col = a % 2 ? '#3566B8' : '#C2476A';
                const len = [9, 9, 7, 7, 10, 10, 6, 6][a] * k;
                out.push(...arm(cx, cy, len, true, 0, 5.4 * k, col), ...arm(cx, cy, len, false, 0, 5.4 * k, col));
              }
            } else out.push({t: 'circle', cx: x, cy: y, r: rx * 0.42, fill: '#A77BB5', stroke: '#6D4A7A', w: 0.8});
          } else {
            // hai mạch cũ luôn nằm ở phân tử đầu và phân tử cuối của hàng
            const [l, r] = gen === 0 ? [OLD, OLD] : j === 0 ? [OLD, NEW] : j === c - 1 ? [NEW, OLD] : [NEW, NEW];
            out.push(...duplex(x, y, Math.min(rh * 0.66, 62), l, r, Math.min(1.15, Math.max(0.55, w / 34))));
            if (gen && (j === 0 || j === c - 1)) out.push({t: 'rect', x: x - Math.min(15, w * 0.48), y: y - rh * 0.38, w: Math.min(30, w * 0.96), h: rh * 0.76, rx: 7, stroke: '#E0982A', sw: 1.8});
          }
        }
      }
      if (p.k > 5 && g > 5) out.push(txt(W / 2, 422, `hàng cuối chỉ vẽ một phần, ${word} quá nhiều`, {size: 12.5, bold: true, fill: C.grey}));
      if (cells) out.push(txt(W / 2, 452, g ? `Sau ${g} lần: ${cnt(vi(2 ** g))} tế bào từ mỗi tế bào ban đầu` : 'Một tế bào mẹ', {size: 15, bold: true, fill: C.green}));
      else out.push(ln(120, 448, 150, 448, {stroke: OLD, w: 5}), txt(158, 453, 'mạch cũ', {size: 14, bold: true, anchor: 'start'}), ln(248, 448, 278, 448, {stroke: NEW, w: 5}), txt(286, 453, 'mạch mới tổng hợp', {size: 14, bold: true, anchor: 'start'}), {t: 'rect', x: 440, y: 438, w: 20, h: 20, rx: 5, stroke: '#E0982A', sw: 2}, txt(468, 453, 'còn mạch cũ', {size: 14, bold: true, anchor: 'start'}));
      return out;
    },
    readouts: cells ? [
      {label: 'Đang xem', value: (p, t) => (at(p, t) ? `sau ${at(p, t)} lần nguyên phân` : 'tế bào ban đầu')},
      {label: 'Số tế bào con', value: (p, t) => cnt(vi(many * 2 ** at(p, t)))},
      {label: 'Số nhiễm sắc thể trong mỗi tế bào con', value: (p) => (fig.calc ? n(p.c) : `${p.c}`)},
      {label: 'Tổng nhiễm sắc thể trong các tế bào con', value: (p, t) => n(vi(many * p.c * 2 ** at(p, t)))},
    ] : [
      {label: 'Đang xem', value: (p, t) => (at(p, t) ? `sau ${at(p, t)} lần nhân đôi` : 'phân tử ban đầu')},
      {label: 'Số phân tử DNA', value: (p, t) => cnt(vi(many * 2 ** at(p, t)))},
      {label: 'Số phân tử còn mạch cũ', value: (p, t) => n(vi(many * (at(p, t) ? 2 : 1)))},
      {label: 'Số phân tử toàn mạch mới', value: (p, t) => n(vi(many * Math.max(0, 2 ** at(p, t) - 2)))},
    ],
    tell: (p, t) => {
      const g = at(p, t);
      if (cells) return !g ? 'Một tế bào mẹ mang đủ bộ nhiễm sắc thể của loài.' : `Cứ mỗi lần nguyên phân, mọi tế bào đều chia đôi nên số tế bào gấp đôi. Nhiễm sắc thể đã nhân đôi trước khi chia nên tế bào con nào cũng giữ nguyên bộ như tế bào mẹ. ${g < p.k ? 'Các tế bào còn tiếp tục chia.' : ''}`;
      return !g ? 'Một phân tử DNA có hai mạch cũ xoắn quanh nhau.' : `Hai mạch cũ tách ra, mỗi mạch làm khuôn cho một mạch mới. ${g === 1 ? 'Cả hai phân tử con đều có một mạch cũ, một mạch mới.' : 'Hai mạch cũ vẫn nguyên vẹn, nằm ở hai phân tử khác nhau; các phân tử còn lại toàn mạch mới.'}`;
    },
    grip: {key: 'k', name: cells ? 'số lần nguyên phân' : 'số lần nhân đôi', at: (p) => [40, 14 + Math.min(104, 410 / (Math.min(5, p.k) + 1)) * (Math.min(5, p.k) + 0.5)]},
    tryIt: cells ? 'Tăng số lần nguyên phân, đoán số tế bào trước khi chạy.' : 'Tăng số lần nhân đôi, đoán còn mấy phân tử giữ mạch cũ.',
    see: cells ? 'Số tế bào gấp đôi sau mỗi lần, còn bộ nhiễm sắc thể trong mỗi tế bào không đổi.' : 'Nhân đôi bao nhiêu lần thì hai mạch cũ vẫn chỉ nằm ở hai phân tử.',
    note: cells ? 'Tế bào vẽ tối đa tám nhiễm sắc thể làm đại diện.' : own(fig.iso as string | undefined, '') ? `Mạch cũ chứa ${fig.iso}, mạch mới lấy nguyên liệu từ môi trường.` : 'Nhân đôi theo nguyên tắc bổ sung và bán bảo toàn.',
  };
}

// ------------------------------------------------------------------ không phân li một cặp nhiễm sắc thể
/** bốn giao tử của một tế bào: số chiếc của cặp đang xét, hoặc chữ X, Y */
export function splitOf(pair: string, fail: string): string[] {
  const [a, b] = pair === 'XY' ? ['X', 'Y'] : pair === 'XX' ? ['X', 'X'] : ['1', '1'];
  if (fail === 'I') return [a + b, a + b, '', ''];
  if (fail === 'II') return [a + a, '', b, b];
  return [a, a, b, b];
}
export function nondisScene(fig: Fig): SceneData {
  const n = veiled(fig);
  const pair = own(fig.pair as string | undefined, '21');
  const sexy = pair === 'XY' || pair === 'XX';
  const base = own(fig.num.n2, 46);
  const who = pair === 'XY' ? 'bố' : own(fig.who as string | undefined, 'mẹ');
  const other = who === 'bố' ? 'mẹ' : 'bố';
  const H = 480;
  /** một chiếc của cặp: Y ngắn, còn lại dài */
  const one = (x: number, y: number, ch: string, col: string, twin: boolean, k = 1): Shape[] => {
    const l = ch === 'Y' ? 9 : 15;
    return [...(twin ? [-1, 1] : [0]).flatMap((d) => [...arm(x + d * 3.8 * k, y, l * 0.8 * k, true, d * 3 * k, 7 * k, col), ...arm(x + d * 3.8 * k, y, l * k, false, d * 3.4 * k, 7 * k, col)]), {t: 'circle', cx: x, cy: y, r: (twin ? 3.4 : 2.4) * k, fill: '#2B2823'}, ...(sexy ? [txt(x + (twin ? 0 : 0), y + (l + 15) * k, ch, {size: 13 * k + 1, bold: true, fill: col})] : [])];
  };
  const [ca, cb] = ['#C2476A', '#3566B8'];
  const [a, b] = pair === 'XY' ? ['X', 'Y'] : pair === 'XX' ? ['X', 'X'] : ['1', '1'];
  const mateOf = other === 'bố' && sexy ? ['X', 'Y'] : ['X'];
  const plain = base / 2;
  return {
    viewBox: [W, H],
    sliders: [],
    choices: [{key: 'fail', label: 'Cặp này không phân li ở', value: own(fig.fail as string | undefined, 'I'), options: [['I', 'giảm phân I'], ['II', 'giảm phân II, ở một tế bào'], ['none', 'không có sai sót']]}, ...(mateOf.length > 1 ? [{key: 'mate', label: `Giao tử của ${other}`, value: 'X', options: mateOf.map((x): [string, string] => [x, `mang ${x}`])}] : [])],
    time: {max: 14, autoplay: true, label: 'Giảm phân rồi thụ tinh'},
    draw: (_p, t, s) => {
      const out: Shape[] = [panel(10, 10, 620, 424)];
      const g = splitOf(pair, s.fail);
      const mid = 222;
      const Y4 = [84, 172, 272, 360];
      const e = Math.min(1, Math.max(0, (t - 1.5) / 1.5));
      out.push(txt(76, 34, `tế bào của ${who}`, {size: 13.5, bold: true}), ...cellAt(76, mid, 58, 52), ...one(76 - 15, mid - (s.fail === 'I' ? 0 : e * 13), a, ca, true), ...one(76 + 15, mid + (s.fail === 'I' ? 0 : e * 13), b, cb, true));
      if (t > 3) {
        out.push(txt(236, 34, 'sau giảm phân I', {size: 13.5, bold: true}));
        ([[116, 0], [316, 1]] as const).forEach(([y, i]) => {
          const inside = s.fail === 'I' ? (i ? [] : [[a, ca], [b, cb]]) : [i ? [b, cb] : [a, ca]];
          out.push(ln(132, mid + (y - mid) * 0.2, 180, y, {stroke: s.fail === 'I' ? C.red : '#8A8478', w: 2.2, arrow: true}), ...cellAt(236, y, 50, 44), ...inside.flatMap(([ch, col], j) => one(236 + (inside.length > 1 ? (j - 0.5) * 32 : 0), y, ch, col, true)));
          if (!inside.length) out.push(txt(236, y + 5, 'thiếu cặp này', {size: 12.5, bold: true, fill: C.red}));
        });
        if (s.fail === 'I') out.push(txt(176, mid + 5, 'dính nhau', {size: 13, bold: true, fill: C.red}));
      }
      const colour = (i: number, j: number) => (s.fail === 'I' ? (j ? cb : ca) : i < 2 ? ca : cb);
      if (t > 6) {
        out.push(txt(388, 34, 'giao tử', {size: 13.5, bold: true}));
        g.forEach((h, i) => {
          const wrong = h.length !== 1;
          out.push(ln(288, i < 2 ? 116 : 316, 342, Y4[i], {stroke: s.fail === 'II' && i < 2 ? C.red : '#8A8478', w: 2.2, arrow: true}), ...cellAt(388, Y4[i], 40, 35, wrong ? C.red : '#B98A4B'), ...[...h].flatMap((ch, j) => one(388 + (h.length > 1 ? (j - 0.5) * 24 : 0), Y4[i] - (sexy ? 4 : 0), ch, colour(i, j), false, 0.92)));
          if (!h) out.push(txt(388, Y4[i] + 5, 'không có', {size: 12.5, bold: true, fill: C.red}));
        });
      }
      if (t > 9) {
        const m = s.mate ?? (sexy ? 'X' : '1');
        out.push(txt(540, 34, `gặp giao tử của ${other}`, {size: 13.5, bold: true}));
        g.forEach((h, i) => {
          const extra = h.length - 1;
          out.push(ln(430, Y4[i], 484, Y4[i], {stroke: '#8A8478', w: 2.2, arrow: true}), ...cellAt(534, Y4[i], 46, 37, extra ? C.red : '#4C8230'));
          const all = [...[...h].map((ch, j) => [ch, colour(i, j)]), [m, '#4C8A57']];
          all.forEach(([ch, col], j) => out.push(...one(534 + (j - (all.length - 1) / 2) * 22, Y4[i] - (sexy ? 4 : 0), ch, col, false, 0.88)));
          out.push(txt(588, Y4[i] + 5, extra ? (extra > 0 ? 'thừa' : 'thiếu') : 'đủ', {size: 13.5, bold: true, anchor: 'start', fill: extra ? C.red : C.green}));
        });
      }
      out.push(txt(W / 2, 460, t < 3 ? `Đang xét riêng cặp ${sexy ? pair : `số ${pair}`}, các cặp khác phân li bình thường` : s.fail === 'I' ? 'Cả cặp đi về một phía từ giảm phân I' : s.fail === 'II' ? 'Hai chromatid không tách nhau ở giảm phân II' : 'Mỗi giao tử nhận đúng một chiếc', {size: 14, bold: true, fill: C.green}));
      return out;
    },
    readouts: [
      {label: `Bộ nhiễm sắc thể của loài`, value: () => `2n = ${base}`},
      {label: 'Số nhiễm sắc thể trong từng giao tử', value: (_p, t, s) => (t > 6 ? splitOf(pair, s.fail).map((h) => n(plain - 1 + h.length)).join(', ') : 'chạy tiếp để xem')},
      {label: 'Số nhiễm sắc thể trong từng hợp tử', value: (_p, t, s) => (t > 9 ? splitOf(pair, s.fail).map((h) => n(base - 1 + h.length)).join(', ') : 'chạy tiếp để xem')},
    ],
    tell: (_p, t, s) => {
      if (t < 3) return `Tế bào của ${who} đang giảm phân. Hai chiếc của cặp đang xét đã nhân đôi, đứng cạnh nhau ở giữa tế bào.`;
      if (s.fail === 'none') return 'Hai chiếc tách về hai phía, rồi hai chromatid của mỗi chiếc cũng tách nhau. Giao tử nào cũng nhận đúng một chiếc nên hợp tử đủ cặp.';
      if (s.fail === 'I') return `Hai chiếc không rời nhau, cùng về một phía. Một tế bào giữ cả hai, tế bào kia không có chiếc nào. ${t > 6 ? 'Vì thế mọi giao tử đều sai: một nửa thừa, một nửa thiếu.' : ''}`;
      return `Giảm phân I bình thường. ${t > 6 ? 'Đến giảm phân II, ở một tế bào hai chromatid không tách nhau: một giao tử thừa, một giao tử thiếu, hai giao tử của tế bào kia vẫn bình thường.' : 'Mỗi tế bào con có một chiếc của cặp.'}`;
    },
    grip: {key: 'fail', name: 'thẻ chỗ sai sót', tray: true, ...(mateOf.length > 1 ? {alt: [{key: 'mate', name: `giao tử của ${other}`, tray: true}]} : {})},
    tryIt: 'Đổi chỗ xảy ra sai sót, đoán bốn giao tử trước khi chạy tiếp.',
    see: 'Sai ở giảm phân I thì cả bốn giao tử đều hỏng, sai ở giảm phân II của một tế bào thì vẫn còn giao tử bình thường.',
    note: 'Viền đỏ là giao tử, hợp tử thừa hoặc thiếu một nhiễm sắc thể.',
  };
}
