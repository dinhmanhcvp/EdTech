/** Liên kết gene và hoán vị gene: cặp nhiễm sắc thể tương đồng, bắt chéo, giao tử, khung lai, kiểu hình. */
import {C, f1, gripMark, ln, shadeHex, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import type {Fig} from './mech';
import {W, slider} from './sceneMech';
import {art, type Trait} from './sceneCross';
import {CALC} from '../problem/veil';

/** kiểu gene viết theo hai nhiễm sắc thể, "AB/ab"; A, B là hai gene theo chữ chuẩn */
export interface Gamete {h: string; share: number; swap: boolean}
/** dị hợp cả hai cặp thì bắt chéo mới tạo giao tử mới; gene trên X thì con đực viết "AB/Y", không có gì để đổi */
export const doubleHet = (g: string) => g[3] !== 'Y' && g[0] !== g[3] && g[1] !== g[4];
/** f từ 0 đến 0,5: giao tử liên kết mỗi loại (1 − f)/2, giao tử hoán vị mỗi loại f/2; loại trùng nhau thì gộp */
export function linkGametes(g: string, f: number): Gamete[] {
  const [a, b] = g.split('/');
  if (b === 'Y') return [{h: a, share: 0.5, swap: false}, {h: 'Y', share: 0.5, swap: false}];
  const out: Gamete[] = [];
  for (const [h, share] of [[a, (1 - f) / 2], [b, (1 - f) / 2], [a[0] + b[1], f / 2], [b[0] + a[1], f / 2]] as const) {
    const old = out.find((q) => q.h === h);
    if (old) old.share += share;
    else if (share > 0) out.push({h, share, swap: h !== a && h !== b});
  }
  return out;
}
/** nhiễm sắc thể mang allele trội đứng trước, để AB/ab và ab/AB là một kiểu gene */
const zygote = (x: string, y: string) => (y !== 'Y' && x <= y ? `${x}/${y}` : y === 'Y' ? `${x}/Y` : `${y}/${x}`);
/** 0: trội cả hai, 1: trội A lặn b, 2: lặn a trội B, 3: lặn cả hai */
export const phenoOf = (g: string) => (g[0] === 'A' || g[3] === 'A' ? 0 : 2) + (g[1] === 'B' || g[4] === 'B' ? 0 : 1);
export function linkCross(mom: string, dad: string, fm: number, fd: number) {
  const geno = new Map<string, number>();
  const pheno = [0, 0, 0, 0];
  /** gene trên X: con cái ở 0–3, con đực ở 4–7 */
  const sexed = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const x of linkGametes(mom, fm))
    for (const y of linkGametes(dad, fd)) {
      const g = zygote(x.h, y.h);
      geno.set(g, (geno.get(g) ?? 0) + x.share * y.share);
      pheno[phenoOf(g)] += x.share * y.share;
      sexed[phenoOf(g) + (y.h === 'Y' ? 4 : 0)] += x.share * y.share;
    }
  return {geno: [...geno.entries()], pheno, sexed};
}

/** màu thứ ba là nhiễm sắc thể Y */
const HUE = ['#C2476A', '#3566B8', '#8C9A6B'];
const SUP: Record<string, string> = {a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', m: 'ᵐ', n: 'ⁿ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', v: 'ᵛ', w: 'ʷ', A: 'ᴬ', B: 'ᴮ', D: 'ᴰ', E: 'ᴱ', G: 'ᴳ', H: 'ᴴ', M: 'ᴹ', N: 'ᴺ', P: 'ᴾ', R: 'ᴿ', T: 'ᵀ', V: 'ⱽ', W: 'ᵂ'};
const FILL = ['#FCEBB6', '#D9EBCB', '#D6E6F7', '#EADDF3'];
// số tính ra: mô hình dựng từ đề che luôn, kể cả khi trùng một số đề cho
const pct = (v: number) => `${CALC}${f1(v * 100, 2)}%`;
/** một nửa chromatid (cánh trên hoặc cánh dưới) thuôn về tâm động; `lean` là độ ngả của đầu cánh so với tâm động */
function arm(cx: number, cen: number, len: number, up: boolean, lean: number, w: number, color: string): Shape[] {
  const d = up ? -1 : 1;
  const [tx, ty] = [cx + lean, cen + d * len];
  const h = w / 2;
  const q = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return [
    {t: 'path', d: `M${q(cx - h * 0.55, cen)} C${q(cx - h, cen + d * len * 0.25)} ${q(tx - h * 1.05, ty - d * len * 0.45)} ${q(tx - h, ty - d * h)} C${q(tx - h, ty + d * h * 0.35)} ${q(tx + h, ty + d * h * 0.35)} ${q(tx + h, ty - d * h)} C${q(tx + h * 1.05, ty - d * len * 0.45)} ${q(cx + h, cen + d * len * 0.25)} ${q(cx + h * 0.55, cen)} Z`, fill: color, grad: [shadeHex(color, -0.28), shadeHex(color, 0.42), color, shadeHex(color, -0.32)], gdir: 'h', stroke: shadeHex(color, -0.55), w: 1},
    {t: 'path', d: `M${q(tx - h * 0.4, ty - d * h * 0.9)} C${q(tx - h * 0.45, ty - d * len * 0.4)} ${q(cx - h * 0.35, cen + d * len * 0.35)} ${q(cx - h * 0.2, cen + d * 5)}`, stroke: '#FFFFFF', w: w * 0.13, o: 0.6},
  ];
}
/** nhiễm sắc thể đơn thu nhỏ của giao tử và hợp tử: màu cánh trên, cánh dưới cho biết đoạn đến từ đâu */
const mini = (x: number, y: number, up: number, low: number, k = 1): Shape[] => [...arm(x, y, 13 * k, true, 0, 8 * k, HUE[up]), ...arm(x, y, 13 * k, false, 0, 8 * k, HUE[low]), {t: 'circle', cx: x, cy: y, r: 2 * k, fill: '#2B2823'}];
/** tế bào: màng, bào tương, có thể có nhân */
const cellAt = (x: number, y: number, rx: number, ry: number, edge = '#B98A4B', o = 1): Shape[] => {
  const e = (a: number, b: number) => `M${x - a} ${y} a${a} ${b} 0 1 0 ${2 * a} 0 a${a} ${b} 0 1 0 ${-2 * a} 0 Z`;
  return [{t: 'path', d: e(rx, ry), fill: '#FFF6E2', grad: ['#FFFDF7', '#FBEBCB', '#F0D5A4'], gdir: 'r', stroke: edge, w: 2, o}, {t: 'path', d: e(rx - 3.5, ry - 3.5), stroke: '#FFFFFF', w: 1.4, o: 0.8}];
};
const CARDS = ['AB/ab', 'Ab/aB', 'AB/AB', 'Ab/ab', 'aB/ab', 'ab/ab'];
const MALE_X = ['AB/Y', 'Ab/Y', 'aB/Y', 'ab/Y'];

export function linkageScene(fig: Fig): SceneData {
  const p1 = fig.p1 as string;
  const p2 = fig.p2 as string | undefined;
  const L = (fig.letters as string[]) ?? ['A', 'B'];
  const sex = (fig.sex as string[]) ?? ['cái', 'đực'];
  const traits = fig.traits as Trait[] | undefined;
  const counts = (fig.counts as string[]) ?? [];
  const fly = !!fig.fly;
  /** hai gene ở vùng không tương đồng của X: con đực XY chỉ có một allele mỗi gene */
  const onX = !!fig.onX;
  /** bệnh ở người: [bình thường, bệnh] của từng gene */
  const ills = fig.ills as [string, string][] | undefined;
  /** bên không bao giờ trao đổi chéo (ruồi giấm đực, tằm cái) */
  const never = (fig.never as string) ?? '';
  const keys = p2 ? ['p1', 'p2'] : ['p1'];
  const plain = (g: string) => [...g].map((c) => (c === '/' || c === 'Y' ? c : c.toUpperCase() === 'A' ? (c === 'A' ? L[0] : L[0].toLowerCase()) : c === 'B' ? L[1] : L[1].toLowerCase())).join('');
  const onOneX = (h: string) => (h === 'Y' ? 'Y' : `X${[...plain(h)].map((c) => SUP[c] ?? c).join('')}`);
  const show = (g: string) => (onX ? g.split('/').map(onOneX).join('') : plain(g));
  const who = sex.map((s) => (fly ? `ruồi ${s}` : s === 'cái' ? 'cơ thể mẹ' : 'cơ thể bố'));
  const Who = who.map((s) => s[0].toUpperCase() + s.slice(1));
  const names = [0, 1, 2, 3].map((k) => (ills ? `${ills[0][k < 2 ? 0 : 1]}, ${ills[1][k % 2]}` : traits && traits.length > 1
    ? `${traits[0].noun} ${k < 2 ? traits[0].d : traits[0].r}, ${traits[1].noun} ${k % 2 ? traits[1].r : traits[1].d}`
    : `${k < 2 ? `${L[0]}-` : L[0].toLowerCase().repeat(2)}${k % 2 ? L[1].toLowerCase().repeat(2) : `${L[1]}-`}`));
  /** đề chỉ nói một tế bào: cho hai loại (không trao đổi) hoặc bốn loại (có), không có tỉ lệ của cả cơ thể */
  const one = !!fig.cell;
  const canSwap = !one && keys.some((k) => k !== never);
  /** tần số bắt chéo của từng bên theo thanh trượt và lựa chọn */
  const freq = (p: P, s: S) => ['p1', 'p2'].map((k) => (one ? (s.xo === 'yes' && k !== never ? 0.3 : 0) : k === never || (s.side && s.side !== 'both' && s.side !== k) ? 0 : (p.f ?? 0) / 100));
  const gam = (p: P, s: S, i: number) => linkGametes(s[keys[i]], freq(p, s)[i]);
  const H = p2 ? 710 + (counts.length ? 40 : 0) + (onX ? 24 : 0) : 330 + (counts.length ? 40 : 0);
  const cards = (g: string): [string, string][] => [...new Set([g, ...(g.endsWith('Y') ? MALE_X : CARDS)])].map((v) => [v, show(v)]);
  const knob = (f: number): [number, number] => [236 + f * 3.6, 300];
  /** cá thể vẽ đúng tính trạng của đề; đề không nói tính trạng thì không bịa hình */
  const body = (x: number, y: number, r: number, g: string): Shape[] => {
    if (onX) {
      if (!fly && !ills) return [];
      const k = traits?.findIndex((q) => q.noun === 'mắt') ?? -1;
      // người: mắc một trong hai bệnh thì tô sậm; ruồi: màu mắt theo gene quy định mắt
      const bad = ills ? phenoOf(g) > 0 : k >= 0 && (k ? phenoOf(g) % 2 === 1 : phenoOf(g) >= 2);
      return art(x, y, r, (g.endsWith('Y') ? 'Y' : '') + (bad ? 'mm' : 'MM'), 'x', false, ills ? {sick: 'bệnh'} : {});
    }
    return traits && traits.length > 1 && !fly ? art(x, y, r, ['AaBb', 'Aabb', 'aaBb', 'aabb'][phenoOf(g)], '', false, {traits}) : [];
  };
  const say = (p: P, s: S, i: number) => {
    const g = s[keys[i]];
    if (g.endsWith('Y')) return `${Who[i]} ${show(g)} chỉ có một nhiễm sắc thể X mang allele của cả hai gene; Y không mang gene tương ứng nên giao tử là X đó hoặc Y, không có hoán vị.`;
    if (keys[i] === never) return `${Who[i]} ${show(g)} không trao đổi chéo nên hai gene trên cùng một nhiễm sắc thể luôn đi cùng nhau vào giao tử.`;
    if (!freq(p, s)[i]) return `Ở ${who[i]} ${show(g)} không có trao đổi chéo, hai gene trên cùng một nhiễm sắc thể đi cùng nhau.`;
    if (!doubleHet(g)) return `${Who[i]} ${show(g)} không dị hợp cả hai cặp gene nên trao đổi chéo cũng không tạo thêm loại giao tử mới.`;
    return `Ở ${who[i]} ${show(g)}, một phần tế bào trao đổi đoạn giữa hai chromatid khác nguồn nên ngoài giao tử liên kết còn có giao tử hoán vị.`;
  };
  return {
    viewBox: [W, H],
    choices: [
      ...keys.map((k, i) => ({key: k, label: `Kiểu gene ${who[i]}`, value: fig[k] as string, options: cards(fig[k] as string)})),
      ...(one && never !== 'p1' ? [{key: 'xo', label: 'Trao đổi chéo ở tế bào này', value: fig.swapped ? 'yes' : 'no', options: [['no', 'không xảy ra'], ['yes', 'có xảy ra']] as [string, string][]}] : []),
      ...(p2 && !never ? [{key: 'side', label: 'Trao đổi chéo xảy ra ở', value: (fig.side as string) ?? 'both', options: [['both', 'cả hai bên'], ['p1', `chỉ ${who[0]}`], ['p2', `chỉ ${who[1]}`]] as [string, string][]}] : []),
    ],
    sliders: canSwap ? [slider('f', 'Tần số hoán vị gene f', '%', 0, 50, 0.5, fig.num.f)] : [],
    draw: (p, _t, s) => {
      const f = freq(p, s);
      const out: Shape[] = [];
      keys.forEach((k, i) => {
        const x = p2 ? 12 + i * 314 : 169;
        const cx = x + 151;
        const g = s[k];
        const [a, b] = g.split('/');
        const cross = f[i] > 0 && doubleHet(g);
        const tone = i ? C.blue : C.rose;
        out.push({t: 'rect', x, y: 12, w: 302, h: 268, rx: 14, fill: '#F7F4EC', grad: ['#FFFFFF', '#F4EFE3'], stroke: '#D8CDB2', sw: 1.1},
          {t: 'rect', x, y: 12, w: 302, h: 30, rx: 14, fill: tone, o: 0.1},
          txt(cx, 33, `${Who[i]} ${show(g)}`, {size: 16, bold: true, fill: tone}));
        const has = body(0, 0, 1, g).length > 0;
        const mx = has ? cx + 34 : cx;
        if (has) out.push(...body(x + 40, 104, 24, g));
        // tế bào sinh giao tử: hai nhiễm sắc thể kép tương đồng nằm cạnh nhau
        out.push(...cellAt(mx, 112, 104, 60));
        const cen = 112;
        const pull = cross ? 5 : 0;
        // bốn chromatid; hai chromatid trong đổi đoạn dưới cho nhau khi bắt chéo
        [[-46, -7], [-25, 7], [25, -7], [46, 7]].forEach(([dx, lean], c) => {
          const isY = c >= 2 && b === 'Y';
          const own = isY ? 2 : c < 2 ? 0 : 1;
          const inner = c === 1 || c === 2;
          const low = cross && inner ? 1 - own : own;
          const px = mx + (c < 2 ? -31 : 31) + (lean > 0 ? 4 : -4);
          const toward = inner ? (c === 1 ? pull : -pull) : 0;
          if (isY) {
            out.push(...arm(px, cen, 24, true, lean * 0.6, 14, HUE[2]), ...arm(px, cen, 24, false, lean * 0.6, 14, HUE[2]));
            return;
          }
          out.push(...arm(px, cen, 42, true, lean, 15, HUE[own]), ...arm(px, cen, 42, false, lean + toward, 15, HUE[low]));
          ([[own, -25], [low, 27]] as const).forEach(([h, dy], part) => {
            const allele = (h ? b : a)[part];
            const lx = px + lean * 0.62 + (part ? toward * 0.6 : 0);
            out.push({t: 'circle', cx: lx, cy: cen + dy, r: 7, fill: '#FFFFFF', o: 0.94}, txt(lx, cen + dy + 4.4, plain(allele === allele.toUpperCase() ? 'AB'[part] : 'ab'[part]), {size: 12, bold: true, fill: shadeHex(HUE[h], -0.3), halo: false}));
          });
        });
        for (const d of [-31, 31]) out.push({t: 'circle', cx: mx + d, cy: cen, r: 6, fill: '#3A3530', grad: ['#8B8378', '#2B2823'], gdir: 'r', stroke: '#1D1B16', w: 0.8});
        // chỗ bắt chéo giữa hai chromatid khác nguồn
        if (cross) out.push({t: 'path', d: `M${mx - 17} ${cen + 1} C${mx - 6} ${cen + 3} ${mx + 6} ${cen + 13} ${mx + 17} ${cen + 15}`, stroke: HUE[0], w: 4}, {t: 'path', d: `M${mx + 17} ${cen + 1} C${mx + 6} ${cen + 3} ${mx - 6} ${cen + 13} ${mx - 17} ${cen + 15}`, stroke: HUE[1], w: 4}, {t: 'circle', cx: mx, cy: cen + 8, r: 15, stroke: C.orange, w: 1.8, dash: '3 3'} as Shape);
        out.push(txt(cx, 188, cross ? 'tế bào có trao đổi chéo tạo giao tử' : 'không trao đổi chéo', {size: 12, fill: '#6B6459'}));
        const list = gam(p, s, i);
        list.forEach((q, j) => {
          const gx = cx + (j - (list.length - 1) / 2) * 72;
          const from = q.h === 'Y' ? [2, 2] : q.swap ? (q.h[0] === a[0] ? [0, 1] : [1, 0]) : q.h === a ? [0, 0] : [1, 1];
          out.push(...cellAt(gx, 219, 22, 22, q.swap ? C.orange : '#8A8478'), ...mini(gx, 219, from[0], from[1], 1.05),
            txt(gx, 257, one ? show(q.h) : `${show(q.h)} ${pct(q.share)}`, {size: 13, bold: true}),
            txt(gx, 272, q.h === 'Y' ? 'mang Y' : q.swap ? 'hoán vị' : 'liên kết', {size: 11.5, fill: q.swap ? C.orange : '#6B6459'}));
        });
      });
      if (canSwap) {
        const [kx, ky] = knob(p.f);
        out.push(txt(220, 305, 'Tần số hoán vị f', {size: 13, bold: true, anchor: 'end'}), {t: 'rect', x: 232, y: 296, w: 188, h: 8, rx: 4, fill: '#E6E2D8', grad: ['#D5CFBF', '#F4F1EA'], stroke: '#B9B1A0', sw: 0.8}, {t: 'rect', x: 232, y: 296, w: 4 + p.f * 3.6, h: 8, rx: 4, fill: C.orange, o: 0.8},
          {t: 'circle', cx: kx, cy: ky, r: 10, fill: '#FFFFFF', grad: ['#FFFFFF', '#CFC8B8'], stroke: C.ink, w: 1.4}, gripMark(kx, ky), txt(434, 305, `${f1(p.f, 2)}%`, {size: 14, bold: true, anchor: 'start'}));
      }
      let y = 326;
      if (p2) {
        const [m, d] = [gam(p, s, 0), gam(p, s, 1)];
        const cw = Math.min(150, 508 / d.length);
        const rh = 46;
        const x0 = (W + 84 - cw * d.length) / 2;
        const source = (g: string, h: string) => { const [a, b] = g.split('/'); return h === 'Y' ? [2, 2] : h === a ? [0, 0] : h === b ? [1, 1] : h[0] === a[0] ? [0, 1] : [1, 0]; };
        out.push({t: 'rect', x: x0 - 96, y: y - 8, w: cw * d.length + 106, h: 34 + m.length * rh + 10, rx: 14, fill: '#FFFFFF', grad: ['#FFFFFF', '#FBF7EC'], stroke: '#D8CDB2', sw: 1.1});
        d.forEach((q, i) => out.push(...mini(x0 + cw * (i + 0.5) - 40, y + 12, ...(source(s.p2, q.h) as [number, number]), 0.85), txt(x0 + cw * (i + 0.5) + 8, y + 17, `${show(q.h)} ${pct(q.share)}`, {size: 13, bold: true, fill: C.blue})));
        m.forEach((q, j) => {
          const cy = y + 28 + j * rh;
          out.push(...mini(x0 - 78, cy + rh / 2, ...(source(s.p1, q.h) as [number, number]), 0.95), txt(x0 - 10, cy + rh / 2 + 5, `${show(q.h)} ${pct(q.share)}`, {size: 12.5, bold: true, fill: C.rose, anchor: 'end'}));
          d.forEach((v, i) => {
            const g = zygote(q.h, v.h);
            const k = phenoOf(g);
            const bx = x0 + cw * i;
            out.push({t: 'rect', x: bx + 2, y: cy + 2, w: cw - 4, h: rh - 4, rx: 9, fill: FILL[k], grad: ['#FFFFFF', FILL[k], shadeHex(FILL[k], -0.08)], stroke: shadeHex(FILL[k], -0.3), sw: 1.1},
              ...mini(bx + 17, cy + rh / 2, ...(source(s.p1, q.h) as [number, number]), 0.95), ...mini(bx + 29, cy + rh / 2, ...(source(s.p2, v.h) as [number, number]), 0.95),
              txt(bx + 38 + (cw - 42) / 2, cy + rh / 2 - 2, show(g), {size: 13, bold: true}), txt(bx + 38 + (cw - 42) / 2, cy + rh / 2 + 14, pct(q.share * v.share), {size: 12, fill: '#4A453D'}));
          });
        });
        y = Math.max(y + 34 + m.length * rh + 34, H - (counts.length ? 40 : 0) - (onX ? 148 : 124));
        const {pheno, sexed} = linkCross(s.p1, s.p2, f[0], f[1]);
        /** một thanh tỉ lệ; đề đang hỏi tỉ lệ thì để trống, không cho đo ra đáp số */
        const meter = (x: number, w: number, v: number, k: number): Shape[] => [{t: 'rect', x, y: y - 12, w, h: 15, rx: 7.5, fill: '#E6E2D8', grad: ['#D9D3C4', '#F1EDE3']},
          ...(fig.calc ? [] : [{t: 'rect', x, y: y - 12, w: Math.max(8, w * v), h: 15, rx: 7.5, fill: shadeHex(FILL[k], -0.25), grad: [shadeHex(FILL[k], -0.08), shadeHex(FILL[k], -0.38)], stroke: shadeHex(FILL[k], -0.5), sw: 0.8} as Shape]), txt(x + w + 12, y, pct(v), {size: 14, bold: true, anchor: 'start'})];
        if (onX) {
          out.push(txt(388, y, 'con cái', {size: 12.5, bold: true, fill: C.rose}), txt(522, y, 'con đực', {size: 12.5, bold: true, fill: C.blue}));
          y += 24;
        }
        pheno.forEach((v, k) => {
          if (!v) return;
          const g = ['AB/ab', 'Ab/ab', 'aB/ab', 'ab/ab'][k];
          const pic = body(34, y - 5, 9.5, onX ? ['AB/Y', 'Ab/Y', 'aB/Y', 'ab/Y'][k] : g);
          out.push(...(pic.length ? pic : [{t: 'rect', x: 26, y: y - 13, w: 17, h: 17, rx: 5, fill: FILL[k], stroke: shadeHex(FILL[k], -0.45), sw: 1.2} as Shape]),
            txt(56, y, names[k], {size: ills ? 12 : 13.5, bold: true, anchor: 'start'}),
            ...(onX ? [...meter(342, 74, sexed[k], k), ...meter(478, 74, sexed[k + 4], k)] : meter(280, 262, v, k)));
          y += 28;
        });
      }
      if (counts.length) {
        const top = H - 34;
        out.push(txt(W / 2, top, `Đề cho đời con: ${counts.slice(0, 2).join('; ')}`, {size: 13, bold: true, fill: '#A8481C'}),
          ...(counts.length > 2 ? [txt(W / 2, top + 20, counts.slice(2).join('; '), {size: 13, bold: true, fill: '#A8481C'})] : []));
      }
      return out;
    },
    readouts: [
      ...keys.map((_, i) => ({label: `Giao tử của ${who[i]}`, value: (p: P, _t: number, s: S) => gam(p, s, i).map((q) => (one ? show(q.h) : `${show(q.h)} ${pct(q.share)}`)).join(' · ')})),
      ...(p2 ? [
        {label: 'Tỉ lệ kiểu gene', value: (p: P, _t: number, s: S) => linkCross(s.p1, s.p2, freq(p, s)[0], freq(p, s)[1]).geno.map(([g, v]) => `${show(g)} ${pct(v)}`).join(' · ')},
        {label: 'Tỉ lệ kiểu hình', value: (p: P, _t: number, s: S) => {
          const r = linkCross(s.p1, s.p2, freq(p, s)[0], freq(p, s)[1]);
          return (onX ? r.sexed : r.pheno).flatMap((v, k) => (v ? [`${onX ? `con ${k < 4 ? 'cái' : 'đực'} ` : ''}${names[k % 4]}: ${pct(v)}`] : [])).join(' · ');
        }},
      ] : []),
    ],
    tell: (p, _t, s) => {
      const list = (i: number) => gam(p, s, i).map((q) => `${show(q.h)}${q.swap ? ' (hoán vị)' : ''}`).join(', ');
      if (one) return `${freq(p, s)[0] ? `Tế bào này có trao đổi chéo nên cho bốn loại giao tử, mỗi loại mang một tổ hợp allele.` : `Tế bào này không trao đổi chéo nên chỉ cho hai loại giao tử, giữ nguyên hai tổ hợp ban đầu.`} Các loại: ${list(0)}.${sex[0] === 'cái' ? ' Một tế bào sinh trứng chỉ tạo một trứng, mang một trong các loại này.' : ''}`;
      return `${keys.map((_, i) => `${say(p, s, i)} Giao tử: ${list(i)}.`).join(' ')}${p2 ? ' Khung lai ghép mỗi giao tử của bên này với mỗi giao tử của bên kia.' : ''}`;
    },
    grip: canSwap ? {key: 'f', name: 'chỗ bắt chéo', at: (p) => knob(p.f), alt: [{key: 'p1', name: `thẻ ${who[0]}`, tray: true}]} : {key: 'p1', name: `thẻ ${who[0]}`, tray: true},
    tryIt: canSwap ? 'Đổi kiểu gene dị hợp đều sang dị hợp chéo, đoán trước loại giao tử nào chiếm nhiều hơn rồi mới xem.' : 'Đổi thẻ kiểu gene, đoán trước các loại giao tử rồi mới xem.',
    see: 'Giao tử liên kết giống hai nhiễm sắc thể ban đầu; giao tử hoán vị mang tổ hợp mới và không bao giờ nhiều hơn giao tử liên kết.',
    note: `Hai gene ${L[0]} và ${L[1]} cùng nằm trên ${onX ? 'nhiễm sắc thể X, ở vùng không tương đồng với Y. Con đực XY chỉ có một allele mỗi gene nên kiểu hình con đực cho biết ngay giao tử của mẹ' : 'một nhiễm sắc thể'}. Trao đổi chéo giữa hai chromatid khác nguồn ở kì đầu giảm phân I tạo giao tử hoán vị, mỗi loại f/2; giao tử liên kết mỗi loại (1 − f)/2. Tần số f không vượt quá một nửa.${fly && !onX ? ' Ruồi giấm đực không trao đổi chéo.' : ''}`,
  };
}
