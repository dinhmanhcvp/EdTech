/** Ba gene liên kết: cặp nhiễm sắc thể ba locus theo khoảng cách bản đồ, trao đổi chéo đơn đoạn I, II, kép; 8 loại giao tử. */
import {C, f1, gripMark, shadeHex, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import {CALC} from '../problem/veil';
import type {Fig} from './mech';
import {W, slider} from './sceneMech';
import {art, type Trait} from './sceneCross';

/** mã giao tử: bit k bật = giao tử mang allele trội của gene thứ k (theo `letters`); `mid`: gene nằm giữa */
export interface Gamete3 {code: number; kind: 0 | 1 | 2 | 3; share: number}
const ends = (mid: number) => [0, 1, 2].filter((k) => k !== mid) as [number, number];
/** r₁, r₂: tần số trao đổi chéo từng đoạn (0–0,5); c: hệ số trùng hợp; hap: một trong hai nhiễm sắc thể của cơ thể dị hợp */
export function gametes3(hap: number, mid: number, r1: number, r2: number, c: number): Gamete3[] {
  const dco = c * r1 * r2;
  const [a, b] = ends(mid);
  return ([[0, 1 - r1 - r2 + dco], [1 << a, r1 - dco], [1 << b, r2 - dco], [1 << mid, dco]] as const)
    .flatMap(([flip, share], kind) => [hap ^ flip, hap ^ 7 ^ flip].map((code) => ({code, kind: kind as Gamete3['kind'], share: share / 2})));
}
/**
 * Phép lai phân tích ba điểm: số con từng mã kiểu hình → kiểu liên kết, gene giữa, d₁, d₂ (cM), hệ số trùng hợp.
 * Hai lớp đông nhất là liên kết, hai lớp ít nhất là trao đổi chéo kép; không ra ba gene liên kết thì null.
 */
export function threePoint(counts: number[]) {
  const n = counts.reduce((a, v) => a + v, 0);
  const pair = [0, 1, 2, 3].map((c) => ({c, v: counts[c] + counts[7 ^ c]})).sort((a, b) => b.v - a.v);
  let diff = pair[0].c ^ pair[3].c;
  if ([3, 5, 6].includes(diff) || diff === 7) diff ^= 7;
  const mid = [1, 2, 4].indexOf(diff);
  if (!n || mid < 0 || pair[0].v === pair[1].v) return null;
  const hap = pair[0].c & 1 ? pair[0].c : 7 ^ pair[0].c;
  const link = (code: number, e: number) => ((code >> e) ^ (code >> mid)) & 1;
  const [r1, r2] = ends(mid).map((e) => counts.reduce((s, v, code) => s + (link(code, e) !== link(hap, e) ? v : 0), 0) / n);
  // gần 50% là phân li độc lập, không phải cùng một nhiễm sắc thể
  if (!(r1 > 0 && r2 > 0 && r1 < 0.45 && r2 < 0.45)) return null;
  const round = (v: number) => Number(v.toFixed(2));
  return {n, mid, hap, d1: round(r1 * 100), d2: round(r2 * 100), c: round(pair[3].v / n / (r1 * r2))};
}

const HUE = ['#C2476A', '#3566B8'];
const KIND = ['Không trao đổi chéo', 'Đơn đoạn I', 'Đơn đoạn II', 'Trao đổi chéo kép'];
const pct = (v: number) => `${CALC}${f1(v * 100, 2)}%`;
/** một đoạn chromatid nằm ngang, tròn đầu, có bóng */
const bar = (x: number, y: number, w: number, h: number, col: string, rx = h / 2): Shape => ({t: 'rect', x, y: y - h / 2, w, h, rx, fill: col, grad: [shadeHex(col, 0.45), col, shadeHex(col, -0.3)], stroke: shadeHex(col, -0.55), sw: 0.9});
/** nửa thuôn của chromatid ở hai bên tâm động: hai chromatid chị em chụm lại ở đó */
function chroma(x0: number, x1: number, y: number, yc: number, col: string): Shape[] {
  const [h, m] = [8, CEN];
  const d = x0 <= m
    ? `M${m} ${yc - 4} C${m - 8} ${yc - 4} ${m - 12} ${y - h} ${m - 24} ${y - h} H${x0 + h - 4} C${x0 - 6} ${y - h} ${x0 - 6} ${y + h} ${x0 + h - 4} ${y + h} H${m - 24} C${m - 12} ${y + h} ${m - 8} ${yc + 4} ${m} ${yc + 4} C${m + 8} ${yc + 4} ${m + 12} ${y + h} ${m + 24} ${y + h} H${x1} V${y - h} H${m + 24} C${m + 12} ${y - h} ${m + 8} ${yc - 4} ${m} ${yc - 4} Z`
    : `M${x0} ${y - h} H${x1} V${y + h} H${x0} Z`;
  return [{t: 'path', d, fill: col, grad: [shadeHex(col, 0.45), col, shadeHex(col, -0.34)], stroke: shadeHex(col, -0.55), w: 1},
    {t: 'path', d: `M${x0 <= m ? m + 24 : x0 + 2} ${y - 4} H${x1 - 2}`, stroke: '#FFFFFF', w: 2.2, o: 0.45}];
}
/** vân co xoắn của sợi nhiễm sắc */
const coil = (x0: number, x1: number, y: number, col: string): Shape => ({t: 'path', d: Array.from({length: Math.max(0, Math.floor((x1 - x0 - 6) / 7))}, (_, i) => `M${x0 + 4 + i * 7} ${y - 6.5}q6 6.5 0 13`).join(''), stroke: shadeHex(col, -0.42), w: 1.6, o: 0.5});
/** đầu mút tròn */
const tip = (x: number, y: number, col: string): Shape[] => [{t: 'path', d: `M${x} ${y - 8} C${x + 11} ${y - 8} ${x + 11} ${y + 8} ${x} ${y + 8} Z`, fill: col, grad: [shadeHex(col, 0.45), col, shadeHex(col, -0.34)], stroke: shadeHex(col, -0.55), w: 1}];
const CEN = 106;
const centro = (x: number, y: number, r: number): Shape => ({t: 'circle', cx: x, cy: y, r, fill: '#3A3530', grad: ['#8B8378', '#2B2823'], gdir: 'r', stroke: '#1D1B16', w: 0.8});
const locus = (x: number, y: number, s: string, col: string, r = 7): Shape[] => [{t: 'circle', cx: x, cy: y, r, fill: '#FFFFFF', stroke: shadeHex(col, -0.4), w: 0.8}, txt(x, y + r * 0.62, s, {size: r * 1.7, bold: true, fill: shadeHex(col, -0.35), halo: false})];

export function linkage3Scene(fig: Fig): SceneData {
  const L = (fig.letters as string[]) ?? ['A', 'B', 'D'];
  const traits = fig.traits as Trait[] | undefined;
  const counts = fig.counts as number[] | undefined;
  const total = counts?.reduce((a, v) => a + v, 0) ?? 0;
  /** chữ của một gene trên giao tử mã `code` */
  const al = (code: number, k: number) => ((code >> k) & 1 ? L[k] : L[k].toLowerCase());
  const order = (mid: number) => [ends(mid)[0], mid, ends(mid)[1]];
  const name = (code: number, mid: number) => order(mid).map((k) => al(code, k)).join('');
  const geno = (hap: number, mid: number) => `${name(hap, mid)}/${name(hap ^ 7, mid)}`;
  const mids = ([1, 0, 2] as const).map((m): [string, string] => [String(m), order(m).map((k) => L[k]).join(' – ')]);
  const haps = [7, 3, 5, 1].map((h): [string, string] => [String(h), `${L.map((_, k) => al(h, k)).join('')} / ${L.map((_, k) => al(h ^ 7, k)).join('')}`]);
  const list = (p: P, s: S) => gametes3(Number(s.hap), Number(s.mid), p.d1 / 100, p.d2 / 100, p.c);
  /** chiều cao một giao tử: tế bào và tỉ lệ, thêm dòng số đếm, thêm cá thể */
  const step = 72 + (total ? 18 : 0) + (traits ? 46 : 0);
  const colH = 34 + 2 * step;
  const H = 252 + colH + 92;
  /** thang thật 4,4 đơn vị hình cho 1 cM, bản đồ nằm giữa khung; đoạn quá ngắn vẫn chừa chỗ cho chữ allele khỏi chồng nhau */
  const len = (d: number) => Math.max(34, 4.4 * d);
  const mid1 = (d1: number, d2: number) => 344 + (len(d1) - len(d2)) / 2;
  const knob = (k: number, v: number): [number, number] => [250 + v * (k < 2 ? 5 : 220), H - 62 + k * 22];
  const has = (xo: string, i: 1 | 2) => xo === '12' || xo === String(i);
  return {
    viewBox: [W, H],
    choices: [
      {key: 'mid', label: 'Gene nằm giữa (trật tự)', value: String(fig.mid ?? 1), options: mids},
      {key: 'hap', label: 'Cơ thể dị hợp mang', value: String(fig.hap ?? 7), options: haps},
      {key: 'xo', label: 'Trao đổi chéo đang xem', value: '12', options: [['0', 'không xảy ra'], ['1', 'đơn đoạn I'], ['2', 'đơn đoạn II'], ['12', 'kép (cả hai đoạn)']]},
    ],
    sliders: [
      slider('d1', 'Khoảng cách đoạn I', 'cM', 1, 45, 0.5, fig.num.d1, 50),
      slider('d2', 'Khoảng cách đoạn II', 'cM', 1, 45, 0.5, fig.num.d2, 50),
      slider('c', 'Hệ số trùng hợp C', '', 0, 1, 0.05, fig.num.c),
    ],
    draw: (p, t, s) => {
      const [mid, hap, xo] = [Number(s.mid), Number(s.hap), s.xo];
      const ord = order(mid);
      // đoạn quá ngắn vẫn chừa chỗ cho chữ allele khỏi chồng nhau
      const xm = mid1(p.d1, p.d2);
      const at = [xm - len(p.d1), xm, xm + len(p.d2)];
      const right = 592;
      const cut = [(at[0] + at[1]) / 2, (at[1] + at[2]) / 2];
      const out: Shape[] = [{t: 'rect', x: 12, y: 12, w: 616, h: 228, rx: 14, fill: '#F7F4EC', grad: ['#FFFFFF', '#F4EFE3'], stroke: '#D8CDB2', sw: 1.1},
        txt(W / 2, 36, `Cơ thể dị hợp ${geno(hap, mid)} lai phân tích với ${name(0, mid)}/${name(0, mid)}`, {size: 15, bold: true, fill: C.rose}),
        txt(W / 2, 56, 'một cặp nhiễm sắc thể kép tương đồng ở kì đầu giảm phân I', {size: 11.5, fill: '#6B6459'})];
      // bốn chromatid; hai chromatid trong đổi phần sau mỗi chỗ bắt chéo
      [80, 100, 140, 160].forEach((y, row) => {
        const own = row < 2 ? 0 : 1;
        const inner = row === 1 || row === 2;
        const marks = inner ? cut.filter((_, i) => has(xo, (i + 1) as 1 | 2)) : [];
        const stops = [60, ...marks, right];
        const col = (i: number) => HUE[i % 2 ? 1 - own : own];
        out.push({t: 'rect', x: CEN + 20, y: y - 3, w: right - CEN - 16, h: 15, rx: 7.5, fill: '#4A3F30', o: 0.13});
        stops.slice(1).forEach((x1, i) => out.push(...chroma(stops[i], x1, y, row < 2 ? 90 : 150, col(i)), coil(i ? stops[i] : CEN + 24, x1, y, col(i))));
        out.push(...tip(right, y, col(stops.length - 2)));
        ord.forEach((k, pos) => {
          const src = marks.filter((m) => m < at[pos]).length % 2 ? 1 - own : own;
          out.push(...locus(at[pos], y, al(src ? hap ^ 7 : hap, k), HUE[src]));
        });
      });
      for (const y of [90, 150]) out.push(centro(CEN, y, 11), {t: 'circle', cx: CEN - 3, cy: y - 3, r: 3, fill: '#FFFFFF', o: 0.45});
      const wave = 1.5 * Math.sin(t * 2);
      cut.forEach((x, i) => {
        if (!has(xo, (i + 1) as 1 | 2)) return;
        // đoạn ngắn thì vòng bắt chéo hẹp lại để không đè chữ allele
        const half = Math.min(13, len(i ? p.d2 : p.d1) / 2 - 8);
        const k = half / 4;
        out.push({t: 'path', d: `M${x - half} 101 C${x - k} ${103 + wave} ${x + k} ${137 - wave} ${x + half} 139`, stroke: HUE[0], w: 4.5},
          {t: 'path', d: `M${x - half} 139 C${x - k} ${137 - wave} ${x + k} ${103 + wave} ${x + half} 101`, stroke: HUE[1], w: 4.5},
          {t: 'circle', cx: x, cy: 120, r: half + 2, stroke: C.orange, w: 1.8, dash: '3 3'} as Shape);
      });
      // thước bản đồ: khoảng cách giữa các locus
      [[0, 1, p.d1, 'I'], [1, 2, p.d2, 'II']].forEach(([a, b, d, n]) => {
        const [xa, xb] = [at[a as number], at[b as number]];
        const lx = a === 0 ? Math.min((xa + xb) / 2, at[1] - 28) : Math.max((xa + xb) / 2, at[1] + 28);
        out.push({t: 'path', d: `M${xa} 180 V192 M${xa} 186 H${xb} M${xb} 180 V192`, stroke: C.ink, w: 1.2},
          txt(lx, 208, `${f1(d as number, 2)} cM`, {size: 13, bold: true}), txt(lx, 224, `đoạn ${n}`, {size: 11, fill: '#6B6459'}));
      });
      out.push(...gripMarkAt(xm, 186), txt(Math.min(cut[1] + 24, 540), 125, `C = ${f1(p.c, 2)}`, {size: 14, bold: true, anchor: 'start', fill: C.green}));
      // bốn nhóm giao tử, mỗi nhóm hai loại đối nhau
      const all = list(p, s);
      KIND.forEach((label, kind) => {
        const x = 14 + kind * 154;
        const cx = x + 74;
        const lit = (xo === '0' && kind === 0) || (xo === '1' && kind === 1) || (xo === '2' && kind === 2) || (xo === '12' && kind === 3);
        out.push({t: 'rect', x, y: 252, w: 148, h: colH, rx: 12, fill: lit ? '#FFF3D6' : '#FBF9F3', stroke: lit ? C.orange : '#D8CDB2', sw: lit ? 2 : 1},
          txt(cx, 270, label, {size: 12, bold: true, fill: lit ? '#A8481C' : C.ink}));
        all.filter((g) => g.kind === kind).forEach((g, j) => {
          const y = 302 + j * step;
          const e = (a: number, b: number) => `M${cx - a} ${y} a${a} ${b} 0 1 0 ${2 * a} 0 a${a} ${b} 0 1 0 ${-2 * a} 0 Z`;
          out.push({t: 'path', d: e(68, 23), fill: '#FFF6E2', grad: ['#FFFDF7', '#FBEBCB', '#F0D5A4'], gdir: 'r', stroke: kind ? C.orange : '#8A8478', w: 1.8}, {t: 'path', d: e(64, 19.5), stroke: '#FFFFFF', w: 1.2, o: 0.8});
          // ba đoạn mang màu của nhiễm sắc thể cho allele đó
          ord.forEach((k, pos) => {
            const src = ((g.code ^ hap) >> k) & 1;
            out.push(bar(cx - 54 + pos * 36, y, 36, 13, HUE[src], 4), ...locus(cx - 36 + pos * 36, y, al(g.code, k), HUE[src], 7.5));
          });
          out.push(centro(cx - 55, y, 5), txt(cx, y + 40, `${name(g.code, mid)} ${pct(g.share)}`, {size: 13, bold: true}));
          if (total) out.push(txt(cx, y + 56, `đề ${counts![g.code]} · thử ${Math.round(total * g.share)}`, {size: 11.5, fill: '#A8481C'}));
          if (traits) {
            // cây đã mang hoa thì quả hay hạt vẽ riêng bên cạnh, để đủ cả ba tính trạng
            const dna = traits.map((_, k) => ((g.code >> k) & 1 ? 'ABD'[k] + 'abd'[k] : 'abd'[k] + 'abd'[k]));
            const side = traits.some((q) => q.noun === 'hoa') ? traits.findIndex((q) => q.noun === 'quả' || q.noun === 'hạt') : -1;
            const rest = [0, 1, 2].filter((k) => k !== side);
            const yy = y + (total ? 88 : 72);
            out.push(...art(cx - (side < 0 ? 0 : 20), yy, 15, rest.map((k) => dna[k]).join(''), '', false, {traits: rest.map((k) => traits[k])}));
            // chữ A đứng đầu kiểu gene nên hình riêng mượn đúng cặp chữ đầu
            if (side >= 0) out.push(...art(cx + 24, yy + 4, 14, (g.code >> side) & 1 ? 'Aa' : 'aa', '', false, {traits: [traits[side]]}));
          }
        });
      });
      (['d1', 'd2', 'c'] as const).forEach((key, k) => {
        const [kx, ky] = knob(k, p[key]);
        const wide = k < 2 ? 250 : 220;
        out.push(txt(236, ky + 4, ['Đoạn I', 'Đoạn II', 'Hệ số trùng hợp C'][k], {size: 12, bold: true, anchor: 'end'}), {t: 'rect', x: 250, y: ky - 3, w: wide, h: 6, rx: 3, fill: '#E6E2D8', grad: ['#D5CFBF', '#F4F1EA'], stroke: '#B9B1A0', sw: 0.8},
          {t: 'rect', x: 250, y: ky - 3, w: kx - 246, h: 6, rx: 3, fill: C.orange, o: 0.8}, {t: 'circle', cx: kx, cy: ky, r: 8, fill: '#FFFFFF', grad: ['#FFFFFF', '#CFC8B8'], stroke: C.ink, w: 1.4},
          txt(k < 2 ? 510 : 482, ky + 4, k < 2 ? `${f1(p[key], 2)} cM` : `C = ${f1(p[key], 2)}`, {size: 12, bold: true, anchor: 'start'}));
      });
      return out;
    },
    readouts: [
      {label: 'Tỉ lệ giao tử', value: (p, _t, s) => list(p, s).map((g) => `${name(g.code, Number(s.mid))} ${pct(g.share)}`).join(' · ')},
      {label: 'Trao đổi chéo kép', value: (p) => pct((p.c * p.d1 * p.d2) / 10000)},
      {label: 'Nhiễu I = 1 − C', value: (p) => `${CALC}${f1(1 - p.c, 2)}`},
    ],
    tell: (_p, _t, s) => {
      const [mid, hap] = [Number(s.mid), Number(s.hap)];
      const flip = {'0': 0, '1': 1 << ends(mid)[0], '2': 1 << ends(mid)[1], '12': 1 << mid}[s.xo] ?? 0;
      const what = {'0': 'Không có trao đổi chéo, ba gene giữ nguyên cách xếp ban đầu', '1': 'Trao đổi chéo một chỗ ở đoạn I đổi gene đầu mút bên này', '2': 'Trao đổi chéo một chỗ ở đoạn II đổi gene đầu mút bên kia', '12': 'Trao đổi chéo cùng lúc ở hai đoạn chỉ đổi gene nằm giữa'}[s.xo];
      return `Một cặp nhiễm sắc thể của cơ thể ${geno(hap, mid)} mang ba gene theo trật tự ${order(mid).map((k) => L[k]).join(', ')}. ${what}, nên được hai loại giao tử ${name(hap ^ flip, mid)} và ${name(hap ^ 7 ^ flip, mid)}. Đủ cả bốn trường hợp thì có tám loại giao tử.`;
    },
    grip: {key: 'd1', name: 'gene nằm giữa', at: (p) => [mid1(p.d1, p.d2), 186], alt: [{key: 'mid', name: 'thẻ trật tự gene', tray: true}]},
    tryIt: 'Đoán hai lớp đông nhất và hai lớp ít nhất, rồi đổi gene nằm giữa và kéo khoảng cách cho tới khi đời con khớp điều đề cho.',
    see: 'Hai loại liên kết nhiều nhất, hai loại trao đổi chéo kép ít nhất; kép chỉ đổi chỗ gene nằm giữa.',
    note: 'Ba gene cùng nằm trên một nhiễm sắc thể. 1 cM ứng với tần số trao đổi chéo 1%. Trao đổi chéo kép = C × f₁ × f₂; nhiễu I = 1 − C. Lai phân tích thì tỉ lệ kiểu hình đời con đúng bằng tỉ lệ giao tử của cơ thể dị hợp.',
  };
}
const gripMarkAt = (x: number, y: number): Shape[] => [{t: 'circle', cx: x, cy: y, r: 9, fill: '#FFFFFF', grad: ['#FFFFFF', '#CFC8B8'], stroke: C.ink, w: 1.4}, gripMark(x, y)];
