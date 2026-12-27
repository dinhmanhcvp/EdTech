/** Nhiều điện tích (đường sức, lực, điện trường tại điểm M), nhiều lực đồng quy, giản đồ năng lượng nhiều bước. */
import {C, arrow, f1, gripMark, ln, poly, sci, sig4, txt, vec, coulomb as micro} from '../presets/sceneKit';
import type {P, SceneData, Shape} from '../presets/types';
import {HIDE} from '../problem/veil';
import {ball, body, type XY} from './look';
import type {UV} from './graph';
import type {Fig} from './mech';
import {labeler, near as around, type Spot} from './place';
import {W, slider} from './sceneMech';
import {energyTicks} from './sceneOptics';

const V2 = (r: number, a: number): XY => [r * Math.cos((a * Math.PI) / 180), -r * Math.sin((a * Math.PI) / 180)];
const angOf = (x: number, y: number) => (Math.atan2(-y, x) * 180) / Math.PI;
/** hướng của véctơ trên màn hình (trục y hướng xuống) nói bằng lời */
const dirWord = (x: number, y: number) => ['sang phải', 'lên trên bên phải', 'lên trên', 'lên trên bên trái', 'sang trái', 'xuống dưới bên trái', 'xuống dưới', 'xuống dưới bên phải'][Math.round(((angOf(x, y) + 360) % 360) / 45) % 8];

// ------------------------------------------------------------------ nhiều điện tích
/** điện trường (V/m, trục y hướng xuống như màn hình) và điện thế (V) tại (x, y) cm; q tính bằng µC */
export function fieldAt(q: number[], at: XY[], x: number, y: number) {
  let [ex, ey, v] = [0, 0, 0];
  q.forEach((k, i) => {
    const [dx, dy] = [x - at[i][0], y - at[i][1]];
    const r = Math.max(1e-6, Math.hypot(dx, dy));
    ex += (9e7 * k * dx) / r ** 3;
    ey += (9e7 * k * dy) / r ** 3;
    v += (9e5 * k) / r;
  });
  return {ex, ey, e: Math.hypot(ex, ey), v};
}
/** lực (N) điện tích j tác dụng lên i */
export const coulomb = (q: number[], at: XY[], i: number, j: number): XY => {
  const [dx, dy] = [at[i][0] - at[j][0], at[i][1] - at[j][1]];
  const r = Math.hypot(dx, dy);
  const f = (90 * q[i] * q[j]) / r ** 3;
  return [f * dx, f * dy];
};
export function fieldScene(fig: Fig): SceneData {
  const raw = fig.at as XY[];
  const n = raw.length;
  const H = 460;
  const [fx, fy, fw, fh] = [110, 122, 420, 232];
  const [x0, x1, y0, y1] = [Math.min(...raw.map((q) => q[0])), Math.max(...raw.map((q) => q[0])), Math.min(...raw.map((q) => q[1])), Math.max(...raw.map((q) => q[1]))];
  const k = Math.min(fw / Math.max(1, x1 - x0), fh / Math.max(1, y1 - y0), 2.6);
  const put = (p: XY): XY => [fx + fw / 2 + (p[0] - (x0 + x1) / 2) * k, fy + fh / 2 + (p[1] - (y0 + y1) / 2) * k];
  const px = raw.map(put);
  const near = Math.min(...px.flatMap((a, i) => px.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
  const cell = 20;
  const probe = put((fig.probe as XY) ?? [(x0 + x1) / 2, (y0 + y1) / 2]);
  // điểm M không đặt đè lên điện tích
  for (let i = 0; i < 40 && px.some((c) => Math.hypot(c[0] - probe[0], c[1] - probe[1]) < 40); i++) probe[1] -= 10;
  const at0: XY = [Math.max(2.5, Math.min(29.5, probe[0] / cell)), Math.max(4.5, Math.min(20, probe[1] / cell))].map((v) => Math.round(v * 10) / 10) as XY;
  const qs = (p: P) => raw.map((_, i) => p[`q${i + 1}`]);
  const cm = (p: P) => px.map(([x, y]): XY => [(x * p.d) / near, (y * p.d) / near]);
  let memo: {key: string; lines: XY[][]} = {key: '', lines: []};
  /** rút ngắn mũi tên để ngọn không chui ra ngoài khung hay sau dòng chữ trên cùng */
  const fit = (x: number, y: number, dx: number, dy: number) => Math.max(0.55, Math.min(1, dx > 0 ? (W - 22 - x) / dx : dx < 0 ? (22 - x) / dx : 1, dy > 0 ? (H - 14 - y) / dy : dy < 0 ? (56 - y) / dy : 1));
  const lines = (q: number[]) => {
    const key = q.join();
    if (memo.key === key) return memo.lines;
    const out: XY[][] = [];
    const big = Math.max(...q.map(Math.abs)) || 1;
    // đi từ điện tích dương; chỉ có điện tích âm thì đi ngược từ điện tích âm
    const sgn = q.some((v) => v > 0) ? 1 : -1;
    q.forEach((v, i) => {
      if (v * sgn <= 0) return;
      const m = Math.max(4, Math.round((14 * Math.abs(v)) / big));
      for (let j = 0; j < m; j++) {
        const a = ((j + 0.5) * 2 * Math.PI) / m;
        let [x, y] = [px[i][0] + 19 * Math.cos(a), px[i][1] + 19 * Math.sin(a)];
        const path: XY[] = [[x, y]];
        for (let s = 0; s < 260; s++) {
          const f = fieldAt(q, px, x, y);
          if (!f.e) break;
          x += (sgn * f.ex * 5) / f.e;
          y += (sgn * f.ey * 5) / f.e;
          path.push([x, y]);
          if (x < 4 || x > W - 4 || y < 44 || y > H - 34 || px.some((c, z) => q[z] * sgn < 0 && Math.hypot(x - c[0], y - c[1]) < 17)) break;
        }
        out.push(sgn > 0 ? path : path.reverse());
      }
    });
    memo = {key, lines: out};
    return out;
  };
  const net = (p: P, i: number) => {
    const [q, c] = [qs(p), cm(p)];
    const parts = raw.map((_, j) => (j === i ? null : coulomb(q, c, i, j)));
    const sum = parts.reduce<XY>((s, f) => (f ? [s[0] + f[0], s[1] + f[1]] : s), [0, 0]);
    return {parts, sum, F: Math.hypot(...sum)};
  };
  const onCharge = (p: P) => px.findIndex((c) => Math.hypot(c[0] - p.mx * cell, c[1] - p.my * cell) < 17);
  const mCm = (p: P): XY => [(p.mx * cell * p.d) / near, (p.my * cell * p.d) / near];
  const atM = (p: P) => fieldAt(qs(p), cm(p), ...mCm(p));
  /** điện trường tại M do riêng từng điện tích, và độ lớn lớn nhất trong đó */
  const eachM = (p: P) => cm(p).map((c, i) => fieldAt([qs(p)[i]], [c], ...mCm(p)));
  const topM = (p: P) => Math.max(...eachM(p).map((f) => f.e));
  /** các điện trường thành phần triệt tiêu nhau (điểm M đặt bằng tay nên cho lệch vài phần trăm) */
  const zeroM = (p: P) => topM(p) > 0 && atM(p).e < 0.06 * topM(p);
  const names = raw.map((_, i) => `q${'₁₂₃₄₅₆₇₈'[i]}`);
  return {
    viewBox: [W, H],
    choices: [{key: 'on', label: 'Xem lực lên điện tích', value: '0', options: names.map((q, i): [string, string] => [String(i), q])}],
    sliders: [...raw.map((_, i) => slider(`q${i + 1}`, `Điện tích ${names[i]}`, 'µC', -10, 10, 0.5, fig.num[`q${i + 1}`])), slider('d', 'Khoảng cách hai điện tích gần nhau nhất', 'cm', 2, 50, 1, fig.num.d), slider('mx', 'Điểm M theo phương ngang', 'ô', 2.5, 29.5, 0.1, at0[0]), slider('my', 'Điểm M theo phương dọc', 'ô', 4.5, 20, 0.1, at0[1])],
    toggles: [{key: 'line', label: 'Hiện đường sức', value: true}],
    time: {max: 12, loop: true, autoplay: true, label: 'Dòng chấm theo chiều điện trường', unit: 's'},
    draw: (p, t, s) => {
      const q = qs(p);
      const out: Shape[] = [];
      const lab = labeler(W, H);
      lab.block(0, 0, W, 44);
      px.forEach((c) => lab.block(c[0] - 18, c[1] - 18, c[0] + 18, c[1] + 18));
      if (p.line === 1) lines(q).forEach((path, z) => {
        out.push(poly(path, {stroke: '#C98A4A', w: 1.3, close: false, o: 0.75}));
        if (path.length > 12) {
          const u = Math.floor(((t * 0.16 + z * 0.381) % 1) * (path.length - 1));
          out.push({t: 'circle', cx: path[u][0], cy: path[u][1], r: 2.8, fill: C.orange});
          const m = Math.min(path.length - 2, 14);
          out.push(arrow(path[m][0], path[m][1], path[m + 1][0] + (path[m + 1][0] - path[m][0]) * 0.4, path[m + 1][1] + (path[m + 1][1] - path[m][1]) * 0.4, '#C98A4A', 1.4));
        }
      });
      px.forEach((a, i) => px.slice(i + 1).forEach((b) => {
        const L = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (n < 5 || L < 1.05 * near) out.push(ln(a[0], a[1], b[0], b[1], {stroke: C.grey, w: 1, dash: '4 5'}));
        if (L < 1.02 * near && L >= near - 1e-6) out.push(lab.put(`${f1(p.d)} cm`, [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 16]], {size: 12, fill: '#7A756A'}));
      }));
      px.forEach((c, i) => out.push(...ball(c[0], c[1], 17, q[i] > 0 ? '#D9481C' : q[i] < 0 ? '#2459C9' : '#A39E93'), txt(c[0], c[1] + 8, q[i] > 0 ? '+' : q[i] < 0 ? '−' : '0', {size: 24, bold: true, fill: '#FFFFFF', halo: false})));
      // lực lên điện tích đang xem: từng lực thành phần rồi hợp lực, dài theo tỉ lệ giữa chúng
      const i = Number(s.on);
      const r = net(p, i);
      const top = Math.max(r.F, ...r.parts.map((f) => (f ? Math.hypot(...f) : 0)));
      const tips: {at: XY; d: XY; s: string; col: string; w: number; size: number}[] = [];
      if (top > 0) {
        const z = 66 / top;
        // mũi tên mọc từ mặt quả cầu để không che dấu điện tích
        const skin = (f: XY): XY => { const L = Math.hypot(...f) || 1; return [px[i][0] + (f[0] / L) * 16, px[i][1] + (f[1] / L) * 16]; };
        r.parts.forEach((f, j) => {
          if (!f) return;
          tips.push({at: skin(f), d: [f[0] * z, f[1] * z], s: `F${'₁₂₃₄₅₆₇₈'[j]}`, col: C.green, w: 2.4, size: 13});
        });
        if (r.F * z > 3) tips.push({at: skin(r.sum), d: [r.sum[0] * z, r.sum[1] * z], s: 'F', col: C.red, w: 4.2, size: 16});
      }
      const [mx, my] = [p.mx * cell, p.my * cell];
      const m = atM(p);
      const best = topM(p);
      if (best > 1 && onCharge(p) < 0) {
        // mũi tên lớn nhất dài hay ngắn theo độ mạnh tại M; các mũi tên khác theo đúng tỉ lệ với nó
        const ref = (9e7 * Math.max(...q.map(Math.abs))) / p.d ** 2;
        const all = [...(n < 5 ? eachM(p) : []), m];
        const big = Math.max(...all.map((f) => f.e));
        const z = ((26 + 46 * (big / (big + ref))) / big) * Math.min(...all.map((f) => fit(mx, my, (f.ex / big) * 72, (f.ey / big) * 72)));
        if (n < 5) eachM(p).forEach((f, j) => f.e * z > 6 && tips.push({at: [mx, my], d: [f.ex * z, f.ey * z], s: `E${'₁₂₃₄₅₆₇₈'[j]}`, col: '#A08BE0', w: 2, size: 12}));
        if (!zeroM(p)) tips.push({at: [mx, my], d: [m.ex * z, m.ey * z], s: 'E', col: '#6B4BC8', w: 3.6, size: 15});
      }
      tips.forEach((g) => {
        out.push(vec(g.at[0], g.at[1], g.at[0] + g.d[0], g.at[1] + g.d[1], g.col, g.w));
        lab.line(g.at, [g.at[0] + g.d[0], g.at[1] + g.d[1]]);
      });
      out.push(...ball(mx, my, 6, '#6B4BC8'), gripMark(mx, my));
      lab.block(mx - 7, my - 7, mx + 7, my + 7);
      // nhãn điện tích trước, rồi tới ngọn các mũi tên từ to tới nhỏ
      px.forEach((c, j) => out.push(lab.put(`${names[j]} = ${micro(q[j])}`, c[0] > W / 2 ? [[c[0] + 24, c[1] - 18, 'start'], [c[0] + 24, c[1] + 26, 'start'], [c[0], c[1] - 26], [c[0], c[1] + 34], [c[0] - 24, c[1] - 18, 'end'], [c[0] - 24, c[1] + 26, 'end']] : [[c[0] - 24, c[1] - 18, 'end'], [c[0] - 24, c[1] + 26, 'end'], [c[0], c[1] - 26], [c[0], c[1] + 34], [c[0] + 24, c[1] - 18, 'start'], [c[0] + 24, c[1] + 26, 'start']], {size: 13})));
      out.push(lab.put('M', around(mx, my, 11), {size: 15, fill: '#6B4BC8'}));
      if (zeroM(p) && onCharge(p) < 0) out.push(lab.put('E ≈ 0', around(mx, my, 24), {size: 15, fill: '#6B4BC8'}));
      [...tips].sort((a, b) => b.w - a.w).forEach((g) => {
        const L = Math.hypot(...g.d);
        const fill = g.col === '#A08BE0' ? '#7E63D6' : g.col;
        // mũi tên quá ngắn thì không ghi tên; lúc che, nó dài bằng các mũi tên khác nên phải có tên
        if (L < 14) return void out.push({...txt(g.at[0] + g.d[0], g.at[1] + g.d[1], '', {size: g.size, fill, bold: true}), aid: g.s} as Shape);
        const e: XY = [g.at[0] + (g.d[0] * (L + 13)) / L, g.at[1] + (g.d[1] * (L + 13)) / L];
        const side: XY = [(13 * g.d[1]) / L, (-13 * g.d[0]) / L];
        const tip: XY = [g.at[0] + g.d[0], g.at[1] + g.d[1]];
        out.push(lab.put(g.s, [[e[0], e[1] + 5], [tip[0] + side[0], tip[1] + side[1] + 5], [tip[0] - side[0], tip[1] - side[1] + 5], [e[0] + side[0], e[1] + side[1] + 5], [e[0] - side[0], e[1] - side[1] + 5], [tip[0] - g.d[0] * 0.4 + side[0], tip[1] - g.d[1] * 0.4 + side[1] + 5], [tip[0] - g.d[0] * 0.4 - side[0], tip[1] - g.d[1] * 0.4 - side[1] + 5]] as Spot[], {size: g.size, fill}));
      });
      out.push({t: 'rect', x: 10, y: 8, w: W - 20, h: 32, rx: 9, fill: '#FFFDF6', stroke: '#D8CDB2', sw: 1, o: 0.94}, txt(W / 2, 30, !q[i] ? `${names[i]} không mang điện nên không chịu lực điện` : !top ? `Không có điện tích nào khác tác dụng lên ${names[i]}` : r.F < 1e-3 * top ? `Các lực lên ${names[i]} cân bằng nhau` : `Hợp lực lên ${names[i]}: ${sig4(r.F)} N`, {size: 16, bold: true, fill: C.red}));
      return out;
    },
    readouts: [
      {label: 'Lực lên điện tích đang xem', value: (p, _t, s) => `${sig4(net(p, Number(s.on)).F)} N`},
      {label: 'Từng lực thành phần', value: (p, _t, s) => net(p, Number(s.on)).parts.flatMap((f, j) => (f ? [`do ${names[j]}: ${sig4(Math.hypot(...f))} N`] : [])).join('; ')},
      {label: 'Cường độ điện trường tại M', value: (p) => (onCharge(p) < 0 ? `${zeroM(p) ? `${HIDE}gần bằng 0, ` : ''}${sci(atM(p).e)} V/m` : `M đang nằm trên ${names[onCharge(p)]}, hãy dời ra`)},
      {label: 'Điện thế tại M', value: (p) => (onCharge(p) < 0 ? `${sci(atM(p).v)} V` : 'chưa xác định')},
    ],
    tell: (p, _t, s) => {
      const [q, i] = [qs(p), Number(s.on)];
      const r = net(p, i);
      const push = raw.flatMap((_, j) => (j !== i && q[j] * q[i] ? [`${names[j]} ${q[j] * q[i] > 0 ? 'đẩy' : 'hút'}`] : []));
      const top = Math.max(0, ...r.parts.map((f) => (f ? Math.hypot(...f) : 0)));
      const force = !q[i] ? `${names[i]} không mang điện nên không bị hút hay đẩy.` : !push.length ? `Quanh ${names[i]} không có điện tích nào khác tác dụng.` : `${names[i]} bị ${n < 5 ? push.join(', bị ') : 'các điện tích khác hút, đẩy'}; ${r.F < 1e-3 * top ? 'các lực giằng nhau vừa đúng nên nó không bị kéo về đâu.' : `gộp lại, nó bị kéo ${dirWord(...r.sum)}.`}`;
      const on = onCharge(p);
      if (on >= 0) return `${force} Điểm M đang nằm trên ${names[on]}, dời ra mới xét được điện trường.`;
      const m = atM(p);
      const far = Math.min(...px.map((c) => Math.hypot(c[0] - p.mx * cell, c[1] - p.my * cell))) / near;
      return `${force} ${!topM(p) ? 'Không có điện tích nào nên cũng không có điện trường.' : zeroM(p) ? HIDE + 'Tại M các điện trường triệt tiêu nhau, hạt mang điện đặt ở đó không bị đẩy đi đâu.' : `Tại M điện trường ${far < 0.4 ? 'rất mạnh, ' : far > 1.1 ? 'yếu, ' : ''}hướng ${dirWord(m.ex, m.ey)}: hạt dương đặt ở đó bị đẩy về phía ấy.`}`;
    },
    grip: {key: 'mx', key2: 'my', name: 'điểm M', at: (p) => [p.mx * cell, p.my * cell]},
    tryIt: 'Dời điểm M tìm chỗ điện trường bằng 0, rồi đổi dấu một điện tích và tìm lại.',
    see: 'Lực và điện trường do nhiều điện tích gây ra cộng lại như véctơ: có chỗ mạnh lên, có chỗ triệt tiêu.',
    note: 'Điện tích điểm đặt trong chân không và được giữ đứng yên. Mũi tên lực chỉ so được với nhau trong cùng một hình. Đường sức đi ra từ điện tích dương, đi vào điện tích âm; chỗ dày là chỗ điện trường mạnh.',
  };
}

// ------------------------------------------------------------------ nhiều lực đồng quy
export const resultant = (p: P, n: number): XY => Array.from({length: n}, (_, i) => V2(p[`F${i + 1}`], p[`a${i + 1}`])).reduce<XY>((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]);
export function sumScene(fig: Fig): SceneData {
  const n = fig.n as number;
  const names = (fig.names as string[]) ?? Array.from({length: n}, (_, i) => `F${i + 1}`);
  const H = 430;
  const O: XY = [178, 228];
  const TONE = [C.blue, C.green, C.orange, '#6B4BC8', '#0E7C66', '#B26A1A', '#C2184A', '#44403C'];
  const ids = names.map((_, i) => i);
  const low = (s: string) => s.replace(/^F(\d)$/, (_, d) => `F${'₀₁₂₃₄₅₆₇₈'[Number(d)]}`);
  const start = Math.max(...ids.map((i) => fig.num[`F${i + 1}`]));
  // tỉ lệ mũi tên giữ nguyên khi kéo một lực; chỉ thu nhỏ khi hợp lực dài quá khung
  const Fmax = Math.max(1, Math.ceil(1.5 * start));
  const k0 = 148 / Fmax;
  const kOf = (p: P) => Math.min(k0, 148 / Math.max(1e-6, Math.hypot(...resultant(p, n))));
  const calm = (r: XY) => Math.hypot(...r) < 0.05;
  /** chưa có lực cân bằng thì vật nhích nhanh dần theo hợp lực */
  const bodyAt = (p: P, t: number): XY => {
    const r = resultant(p, n);
    const go = p.bal === 1 || calm(r) ? 0 : Math.min(26, 0.7 * t * t) / Math.hypot(...r);
    return [O[0] + go * r[0], O[1] + go * r[1]];
  };
  return {
    viewBox: [W, H],
    sliders: ids.flatMap((i) => [slider(`F${i + 1}`, `Độ lớn ${low(names[i])}`, 'N', 0, Fmax, 0.5, fig.num[`F${i + 1}`]), slider(`a${i + 1}`, `Hướng ${low(names[i])} so với phương ngang`, '°', -180, 180, 5, fig.num[`a${i + 1}`])]),
    toggles: [{key: 'bal', label: 'Thêm lực để vật cân bằng', value: false}],
    time: {max: 6, autoplay: true, label: 'Nối đuôi các véctơ'},
    draw: (p, t) => {
      const k = kOf(p);
      const r = resultant(p, n);
      const R = Math.hypot(...r);
      const v = ids.map((i) => V2(p[`F${i + 1}`], p[`a${i + 1}`]));
      const out: Shape[] = [txt(O[0], 26, 'Các lực đặt vào vật', {size: 15, bold: true, fill: C.grey}), txt(480, 26, 'Nối đuôi véctơ', {size: 15, bold: true, fill: C.grey, aid: 'Em thử nối đuôi các véctơ ra giấy'}), ln(334, 40, 334, 372, {stroke: C.light, w: 1.4})];
      const lab = labeler(W, H);
      lab.block(334, 0, W, H);
      lab.block(0, 0, 334, 34);
      lab.block(0, H - 36, W, H);
      const c = bodyAt(p, t);
      out.push(...body(c, 44, !fig.box, '#5B84B5'));
      lab.block(c[0] - 23, c[1] - 23, c[0] + 30, c[1] + 23);
      // hợp lực vẽ trước và to hơn; lực cùng hướng đặt lệch nhau vài px để đếm được đủ mũi tên
      const tags: {d: XY; s: string; col: string; w: number; o: XY}[] = calm(r) ? [] : [{d: [r[0] * k, r[1] * k], s: 'F', col: C.red, w: 6, o: c}];
      if (p.bal === 1 && !calm(r)) tags.push({d: [-r[0] * k, -r[1] * k], s: 'F cân bằng', col: '#44403C', w: 6, o: c});
      v.forEach((d, i) => {
        const L = Math.hypot(...d) || 1;
        const twin = v.slice(0, i).filter((q) => (q[0] * d[0] + q[1] * d[1]) / ((Math.hypot(...q) || 1) * L) > 0.996).length;
        const gap = (twin % 2 ? 1 : -1) * Math.ceil(twin / 2) * 7;
        tags.push({d: [d[0] * k, d[1] * k], s: low(names[i]), col: TONE[i], w: 3, o: [c[0] - (d[1] / L) * gap, c[1] + (d[0] / L) * gap]});
      });
      const shown = tags.filter((g) => Math.hypot(...g.d) >= 9);
      shown.forEach((g) => {
        const e: XY = [g.o[0] + g.d[0], g.o[1] + g.d[1]];
        out.push(vec(...g.o, ...e, g.col, g.w));
        lab.line(g.o, e);
      });
      shown.forEach((g) => {
        const L = Math.hypot(...g.d);
        const [dx, dy] = [g.d[0] / L, g.d[1] / L];
        const e: XY = [g.o[0] + g.d[0], g.o[1] + g.d[1]];
        const at = (a: number, b: number): Spot => [e[0] + dx * a - dy * b, e[1] + dy * a + dx * b + 5];
        out.push(lab.put(g.s, [at(14, 0), at(-4, 16), at(-4, -16), at(-L * 0.4, 18), at(-L * 0.4, -18), at(12, 14), at(12, -14), at(28, 0), ...(g.s.length > 4 ? [at(-L * 0.4, 48), at(-L * 0.4, -48)] : [])], {size: 15, fill: g.col}));
      });
      // đường gấp khúc: từng véctơ trượt tới nối vào ngọn véctơ trước
      const pts: XY[] = [[0, 0]];
      v.forEach((d) => pts.push([pts[pts.length - 1][0] + d[0], pts[pts.length - 1][1] + d[1]]));
      const [ax, bx, ay, by] = [Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[1]))];
      const z = Math.min(1.25 * k, 236 / Math.max(1e-6, bx - ax), 280 / Math.max(1e-6, by - ay));
      const lab2 = labeler(W, H);
      lab2.block(0, 0, 336, H);
      lab2.block(0, 0, W, 34);
      lab2.block(0, H - 36, W, H);
      const at = (q: XY): XY => [486 + (q[0] - (ax + bx) / 2) * z, 206 + (q[1] - (ay + by) / 2) * z];
      const done = t <= 0 ? n : Math.min(n, (t / 4) * n);
      const says: (() => Shape)[] = [];
      v.forEach((d, i) => {
        const u = Math.max(0, Math.min(1, done - i));
        if (!u) return;
        const e = at(pts[i]);
        const home = at([0, 0]);
        const o: XY = [home[0] + (e[0] - home[0]) * u, home[1] + (e[1] - home[1]) * u];
        out.push({...arrow(o[0], o[1], o[0] + d[0] * z, o[1] + d[1] * z, TONE[i], 3), aid: true} as Shape);
        lab2.line(o, [o[0] + d[0] * z, o[1] + d[1] * z]);
        const L = Math.hypot(...d) || 1;
        if (u === 1 && L * z > 20) says.push(() => lab2.put(low(names[i]), [[0.5, 14], [0.5, -14], [0.3, 14], [0.3, -14], [0.7, 14], [0.7, -14], [0.5, 24], [0.5, -24]].map(([q, b]): Spot => [o[0] + d[0] * z * q - (d[1] / L) * b, o[1] + d[1] * z * q + (d[0] / L) * b + 5]), {size: 13, fill: TONE[i]}));
      });
      if (done >= n) {
        const [a, b] = [at([0, 0]), at(pts[n])];
        if (calm(r)) out.push({t: 'circle', cx: a[0], cy: a[1], r: 8, stroke: C.red, w: 3, aid: true} as Shape);
        else {
          // có lực cân bằng thì nó đi từ ngọn cuối về gốc, đường gấp khúc khép lại
          out.push({...(p.bal === 1 ? arrow(b[0], b[1], a[0], a[1], '#44403C', 4.5) : arrow(a[0], a[1], b[0], b[1], C.red, 5)), aid: true} as Shape);
          lab2.line(a, b);
          if (R * z > 24) says.push(() => lab2.put(p.bal === 1 ? 'F cân bằng' : 'F', [16, -16, 34, -34, 50, -50].map((q): Spot => [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / (R * z)) * q, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / (R * z)) * q + 5]), {size: 14, fill: p.bal === 1 ? '#44403C' : C.red}));
        }
      }
      out.push(...says.map((f) => ({...f(), aid: ''}) as Shape));
      out.push(txt(W / 2, H - 16, calm(r) ? HIDE + 'Đường gấp khúc khép kín: hợp lực bằng 0, vật cân bằng' : p.bal === 1 ? `Thêm lực ${f1(R, 2)} N hướng ${dirWord(-r[0], -r[1])}: vật cân bằng` : `Hợp lực ${f1(R, 2)} N, hướng ${dirWord(...r)}`, {size: 17, bold: true, fill: calm(r) || p.bal === 1 ? '#1F7A4D' : C.red}));
      return out;
    },
    readouts: [
      {label: 'Hợp lực', value: (p) => `${f1(Math.hypot(...resultant(p, n)), 2)} N`},
      {label: 'Hướng hợp lực', value: (p) => { const r = resultant(p, n); return calm(r) ? HIDE + 'không có, vì hợp lực bằng 0' : `${dirWord(...r)}, tạo với phương ngang góc ${f1(Math.min(Math.abs(angOf(...r)), 180 - Math.abs(angOf(...r))))}°`; }},
      {label: 'Thành phần ngang (dương: sang phải), dọc (dương: lên trên)', value: (p) => { const r = resultant(p, n); return `${f1(r[0], 2)} N; ${f1(-r[1], 2)} N`; }},
      {label: 'Trạng thái của vật', value: (p) => (p.bal === 1 || calm(resultant(p, n)) ? 'cân bằng: đứng yên hoặc chuyển động thẳng đều' : 'có gia tốc theo hướng hợp lực')},
    ],
    tell: (p) => {
      const r = resultant(p, n);
      const live = ids.filter((i) => p[`F${i + 1}`] > 0);
      if (!live.length) return 'Chưa có lực nào tác dụng nên vật đứng yên.';
      const pull = (i: number) => `${low(names[i])} kéo ${dirWord(...V2(1, p[`a${i + 1}`]))}`;
      const each = live.length < 4 ? live.map(pull).join(', ') : `${live.length} lực kéo về nhiều phía, trong đó ${pull(live.reduce((a, b) => (p[`F${b + 1}`] > p[`F${a + 1}`] ? b : a)))}`;
      if (calm(r)) return `${each}. ${HIDE}Nối đuôi các mũi tên thì về đúng chỗ xuất phát: hợp lực bằng 0, vật đứng yên.`;
      if (p.bal === 1) return `${each}. Lực thêm vào kéo ${dirWord(-r[0], -r[1])}, mạnh đúng bằng hợp lực của chúng, nên vật đứng yên như kéo co ngang sức.`;
      return `${each}. Gộp lại, vật bị kéo ${dirWord(...r)}${Math.hypot(...r) < 0.08 * Math.max(...live.map((i) => p[`F${i + 1}`])) ? ' rất nhẹ, gần cân bằng' : ' và nhích nhanh dần theo hướng đó'}.`;
    },
    grip: (() => {
      const g = ids.map((i) => ({key: `a${i + 1}`, key2: `F${i + 1}`, name: `ngọn lực ${low(names[i])}`, at: (p: P): XY => { const d = V2(p[`F${i + 1}`], p[`a${i + 1}`]); return [O[0] + d[0] * k0, O[1] + d[1] * k0]; }, show: (p: P, _s: unknown, t: number): XY => { const [d, c] = [V2(p[`F${i + 1}`], p[`a${i + 1}`]), bodyAt(p, t)]; return [c[0] + d[0] * kOf(p), c[1] + d[1] * kOf(p)]; }}));
      return {...g[0], alt: g.slice(1)};
    })(),
    tryIt: 'Cầm ngọn một lực xoay và kéo dài ra tới khi đường gấp khúc khép kín.',
    see: 'Cộng nhiều lực là nối đuôi các véctơ, theo thứ tự nào cũng ra cùng một hợp lực. Khép kín nghĩa là cân bằng.',
    note: 'Coi mọi lực cùng đặt vào trọng tâm nên vật không quay. Số đo ban đầu lấy theo độ dài và hướng mũi tên đã vẽ.',
  };
}

// ------------------------------------------------------------------ giản đồ năng lượng nhiều bước
/** chỉ số các mốc: đầu, đỉnh, hố, đỉnh, …, cuối; bỏ các gợn nhỏ do run tay */
export function turnsOf(pts: UV[], min = 0.06): number[] {
  const v = pts.map((p) => p[1]);
  const out = [0];
  let dir = 0;
  let best = 0;
  for (let i = 1; i < v.length; i++) {
    if (dir >= 0 ? v[i] > v[best] : v[i] < v[best]) best = i;
    else if (Math.abs(v[i] - v[best]) > min) {
      if (best !== out[out.length - 1]) out.push(best);
      dir = dir >= 0 ? -1 : 1;
      best = i;
    }
  }
  if (out[out.length - 1] !== v.length - 1) out.push(v.length - 1);
  return out;
}
export function stepsScene(fig: Fig): SceneData {
  const pts = fig.pts as UV[];
  const turns = fig.turns as number[];
  const peaks = (turns.length - 1) / 2;
  const H = 420;
  const [ox, w, oy, h] = [66, 486, 344, 268];
  const key = (j: number) => (j === turns.length - 1 ? 'dH' : j % 2 ? `T${(j + 1) / 2}` : `I${j / 2}`);
  const sub = (d: number) => '₀₁₂₃₄₅₆₇₈₉'[d];
  const label = (j: number) => (j === turns.length - 1 ? 'Sản phẩm so với chất đầu (ΔH)' : j % 2 ? `Trạng thái chuyển tiếp ${(j + 1) / 2}` : `Chất trung gian ${j / 2}`);
  /** năng lượng từng mốc; đỉnh luôn cao hơn hai bên */
  const levels = (p: P) => {
    const e = turns.map((_, j) => (j ? p[key(j)] : 0));
    for (let j = 1; j < e.length; j += 2) e[j] = Math.max(e[j], e[j - 1] + 5, e[j + 1] + 5);
    return e;
  };
  const Ea = (p: P) => { const e = levels(p); return Array.from({length: peaks}, (_, i) => e[2 * i + 1] - e[2 * i]); };
  /** mức thấp nhất đứng trước mỗi đỉnh, và độ cao phải vượt tính từ mức đó: đỉnh cao nhất theo cách tính này quyết định tốc độ */
  const climb = (p: P) => {
    const e = levels(p);
    return Array.from({length: peaks}, (_, i) => {
      const from = Array.from({length: i + 1}, (_z, j) => e[2 * j]).reduce((m, v, j, all) => (v < all[m] ? j : m), 0);
      return {from, up: e[2 * i + 1] - e[2 * from]};
    });
  };
  const slow = (p: P) => { const a = climb(p).map((q) => q.up); return a.indexOf(Math.max(...a)); };
  const verdict = (p: P) => {
    const [s, a] = [slow(p), Ea(p)];
    if (a[s] === Math.max(...a)) return `Bước ${s + 1} có năng lượng hoạt hóa lớn nhất nên chậm nhất, quyết định tốc độ`;
    const {from} = climb(p)[s];
    return `Đỉnh ${s + 1} cao nhất tính từ ${from ? `trung gian ${from}` : 'chất đầu'} nên bước ${s + 1} quyết định tốc độ`;
  };
  const first = levels(Object.fromEntries(turns.map((_, j) => [key(j), fig.num[key(j)] ?? 0])));
  // thang năng lượng giữ nguyên khi kéo một đỉnh hay một hố: vật cầm đi đúng theo tay
  const span = Math.max(...first) - Math.min(0, ...first);
  const [lo, hi] = [5 * Math.floor((Math.min(0, ...first) - 0.35 * span) / 5), 5 * Math.ceil((Math.max(...first) + 0.45 * span) / 5)];
  const X = (i: number) => ox + 12 + ((pts[i][0] - pts[0][0]) / (pts[pts.length - 1][0] - pts[0][0])) * (w - 24);
  const line = (p: P): {xy: XY[]; Y: (e: number) => number} => {
    const e = levels(p);
    const Y = (q: number) => oy - 26 - ((q - lo) / (hi + 10 - lo)) * (h - 26);
    const xy = pts.map((q, i): XY => {
      const j = Math.max(0, turns.findIndex((z) => z >= i) - 1);
      const [a, b] = [turns[j], turns[j + 1]];
      const f = Math.abs(pts[b][1] - pts[a][1]) < 1e-6 ? (i - a) / (b - a) : (q[1] - pts[a][1]) / (pts[b][1] - pts[a][1]);
      return [X(i), Y(e[j] + Math.max(0, Math.min(1, f)) * (e[j + 1] - e[j]))];
    });
    return {xy, Y};
  };
  const PLAY = 3 * peaks + 2;
  /** chỗ của viên bi trên đường cong (chỉ số điểm, có phần lẻ) */
  const where = (p: P, t: number) => {
    const c = climb(p).map((q) => q.up);
    const cost = c.map((q) => 0.5 + q / Math.max(...c));
    let rest = Math.min(1, t / PLAY) * cost.reduce((x, y) => x + y, 0);
    let b = 0;
    while (b < peaks - 1 && rest > cost[b]) rest -= cost[b++];
    return turns[2 * b] + Math.min(1, rest / cost[b]) * (turns[2 * b + 2] - turns[2 * b]);
  };
  return {
    viewBox: [W, H],
    sliders: turns.slice(1).map((_, k) => { const j = k + 1; return slider(key(j), label(j), 'kJ/mol', lo, hi, 5, fig.num[key(j)]); }),
    time: {max: PLAY, autoplay: true, label: 'Tiến trình phản ứng'},
    draw: (p, t) => {
      const {xy, Y} = line(p);
      const e = levels(p);
      const a = Ea(p);
      const s = slow(p);
      const N = pts.length - 1;
      // qua mỗi đỉnh lâu hay mau theo Eₐ của bước đó
      const f = where(p, t);
      const i = Math.min(N - 1, Math.floor(f));
      const me: XY = [xy[i][0] + (xy[i + 1][0] - xy[i][0]) * (f - i), xy[i][1] + (xy[i + 1][1] - xy[i][1]) * (f - i)];
      const out: Shape[] = [...energyTicks(ox, ox + w, lo, hi, Y), arrow(ox, oy, ox + w + 20, oy, C.ink, 1.8), arrow(ox, oy, ox, oy - h - 24, C.ink, 1.8), txt(ox + w + 20, oy + 20, 'tiến trình phản ứng', {size: 13, bold: true, anchor: 'end'}), txt(ox + 10, oy - h - 12, 'năng lượng (kJ/mol)', {size: 13, bold: true, anchor: 'start'})];
      const lab = labeler(W, H);
      lab.block(0, 0, 220, oy - h - 6);
      lab.block(0, oy + 2, W, H);
      lab.line(...xy);
      const says: (() => Shape)[] = [];
      out.push(poly([...xy, [xy[N][0], oy - 1], [xy[0][0], oy - 1]], {fill: '#C9D8B6', grad: ['#E8C9A0', '#D9DDB4', '#A9C08C'], close: true, o: 0.75}));
      const slowPts = xy.slice(turns[2 * s], turns[2 * s + 1] + 1);
      out.push(poly(xy, {stroke: '#5E7A3C', w: 3.4, close: false}), poly(slowPts, {stroke: C.red, w: 5, close: false, o: 0.8}));
      out.push(ln(xy[0][0], Y(0), xy[N][0], Y(0), {stroke: C.grey, w: 1.1, dash: '4 4'}));
      a.forEach((q, k) => {
        const [x, y0, y1] = [X(turns[2 * k + 1]), Y(e[2 * k]), Y(e[2 * k + 1])];
        const col = k === s ? C.red : C.orange;
        out.push(ln(X(turns[2 * k]), y0, x, y0, {stroke: C.grey, w: 1, dash: '3 4'}), ln(x, y0, x, y1, {stroke: col, w: 2.4, arrow: true}));
        lab.line([x, y0], [x, y1]);
        // nhãn nằm trên đỉnh, chừa chỗ cho viên bi đi qua
        says.push(() => lab.put(`Eₐ${sub(k + 1)} = ${f1(q)}`, [[x, y1 - 24], [x + 8, (y0 + y1) / 2 + 5, 'start'], [x - 8, (y0 + y1) / 2 + 5, 'end'], [x, y1 - 38]], {size: 13.5, fill: col}));
      });
      turns.forEach((z, j) => {
        if (!j || j === turns.length - 1 || j % 2) return;
        says.push(() => lab.put(`trung gian ${j / 2}`, [[X(z), Y(e[j]) + 19], [X(z), Y(e[j]) - 24]], {size: 12.5}));
      });
      const xe = xy[N][0] - 8;
      if (Math.abs(e[e.length - 1]) > 1) {
        out.push(ln(xe, Y(0), xe, Y(e[e.length - 1]), {stroke: C.green, w: 2.4, arrow: true}));
        lab.line([xe, Y(0)], [xe, Y(e[e.length - 1])]);
        says.unshift(() => lab.put(`ΔH = ${f1(e[e.length - 1])}`, [[xe + 10, (Y(0) + Y(e[e.length - 1])) / 2 + 4, 'start'], [xe + 10, Y(0) - 8, 'start'], [xe + 10, Y(0) + 20, 'start']], {size: 13.5, fill: C.green}));
      }
      says.push(() => lab.put('chất đầu', [[xy[0][0] + 4, Y(0) + 19, 'start'], [xy[0][0] + 4, Y(0) + 33, 'start']], {size: 12.5}), () => lab.put('sản phẩm', [[xy[N][0] - 16, Y(e[e.length - 1]) + 19, 'end'], [xy[N][0] + 6, Y(e[e.length - 1]) - 10, 'start'], [xy[N][0] - 16, Y(e[e.length - 1]) + 33, 'end']], {size: 12.5}));
      out.push(...says.map((f) => f()), ...ball(me[0], me[1] - 9, 9, '#D98B2A'));
      out.push(txt(W / 2, H - 14, verdict(p), {size: 15.5, bold: true, fill: C.red}));
      return out;
    },
    readouts: [
      {label: 'Số bước phản ứng', value: () => `${peaks} bước, ${peaks - 1} chất trung gian`},
      {label: 'Năng lượng hoạt hóa từng bước', value: (p) => Ea(p).map((q, i) => `bước ${i + 1}: ${f1(q)} kJ/mol`).join('; ')},
      {label: 'Bước quyết định tốc độ', value: (p) => `bước ${slow(p) + 1}`},
      {label: 'Biến thiên enthalpy cả phản ứng', value: (p) => { const d = levels(p)[turns.length - 1]; return `${f1(d)} kJ/mol, ${d < 0 ? 'toả nhiệt' : d > 0 ? 'thu nhiệt' : 'không toả, không thu nhiệt'}`; }},
    ],
    tell: (p, t) => {
      const [f, s, d] = [where(p, t), slow(p), levels(p)[turns.length - 1]];
      const j = Math.min(turns.length - 2, Math.max(0, turns.findIndex((z) => z > f) - 1));
      const k = Math.floor(j / 2) + 1;
      const now = f < 0.5 ? 'Các phân tử ở mức chất đầu, sắp leo dốc.' : f > pts.length - 1.5 ? `Các phân tử đã thành sản phẩm, nằm ${d < 0 ? 'thấp hơn chất đầu nên phản ứng toả nhiệt' : d > 0 ? 'cao hơn chất đầu nên phản ứng thu nhiệt' : 'ngang chất đầu'}.` : j % 2 === 0 ? `Các phân tử đang leo đèo thứ ${k}${k > 1 ? `, từ chất trung gian ${k - 1}` : ''}.` : `Các phân tử vừa qua đỉnh đèo thứ ${k}, đang trượt xuống ${k < peaks ? `chất trung gian ${k}` : 'sản phẩm'}.`;
      return `${now} Đèo thứ ${s + 1} khó vượt nhất, phân tử ùn lại trước nó như xe trước nút cổ chai, nên nó quyết định tốc độ.`;
    },
    grip: (() => {
      const g = turns.slice(1).map((z, q) => ({key: key(q + 1), name: q % 2 ? (q + 2 === turns.length ? 'mức sản phẩm' : `hố trung gian ${(q + 1) / 2}`) : `đỉnh đồi ${q / 2 + 1}`, at: (p: P): XY => { const l = line(p); return [X(z), l.Y(levels(p)[q + 1])]; }}));
      return {...g[0], alt: g.slice(1)};
    })(),
    tryIt: 'Hạ thấp đỉnh đang tô đỏ như khi có chất xúc tác, xem bước nào trở thành bước chậm nhất.',
    see: 'Phản ứng nhanh hay chậm do bước khó vượt nhất. ΔH chỉ tính từ đầu tới cuối, không phụ thuộc các bước.',
    note: 'Mỗi đỉnh là một trạng thái chuyển tiếp, mỗi hố là một chất trung gian. Số ban đầu lấy theo tỉ lệ nét vẽ. Bước quyết định tốc độ là bước có đỉnh cao nhất tính từ mức thấp nhất đứng trước nó, thường cũng là bước có Eₐ lớn nhất (coi hệ số tần số của các bước gần nhau).',
  };
}
