/** Nhiều điện tích (đường sức, lực, điện trường tại điểm M), nhiều lực đồng quy, giản đồ năng lượng nhiều bước. */
import {C, arrow, f1, gripMark, ln, poly, sig4, txt} from '../presets/sceneKit';
import type {P, SceneData, Shape} from '../presets/types';
import {ball, body, type XY} from './look';
import type {UV} from './graph';
import type {Fig} from './mech';
import {W, slider} from './sceneMech';

const V2 = (r: number, a: number): XY => [r * Math.cos((a * Math.PI) / 180), -r * Math.sin((a * Math.PI) / 180)];
const angOf = (x: number, y: number) => (Math.atan2(-y, x) * 180) / Math.PI;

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
  const at0: XY = [Math.max(1, Math.min(31, probe[0] / cell)), Math.max(1, Math.min(21, probe[1] / cell))].map((v) => Math.round(v * 2) / 2) as XY;
  const qs = (p: P) => raw.map((_, i) => p[`q${i + 1}`]);
  const cm = (p: P) => px.map(([x, y]): XY => [(x * p.d) / near, (y * p.d) / near]);
  let memo: {key: string; lines: XY[][]} = {key: '', lines: []};
  /** chữ ở ngọn mũi tên không được ra khỏi khung */
  const inside = (x: number, y: number): XY => [Math.max(14, Math.min(W - 14, x)), Math.max(56, Math.min(H - 10, y))];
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
  const atM = (p: P) => fieldAt(qs(p), cm(p), (p.mx * cell * p.d) / near, (p.my * cell * p.d) / near);
  const names = raw.map((_, i) => `q${'₁₂₃₄₅₆₇₈'[i]}`);
  return {
    viewBox: [W, H],
    choices: [{key: 'on', label: 'Xem lực lên điện tích', value: '0', options: names.map((q, i): [string, string] => [String(i), q])}],
    sliders: [...raw.map((_, i) => slider(`q${i + 1}`, `Điện tích ${names[i]}`, 'µC', -10, 10, 0.5, fig.num[`q${i + 1}`])), slider('d', 'Khoảng cách hai điện tích gần nhau nhất', 'cm', 2, 50, 1, fig.num.d), slider('mx', 'Điểm M theo phương ngang', 'ô', 1, 31, 0.5, at0[0]), slider('my', 'Điểm M theo phương dọc', 'ô', 3, 21, 0.5, Math.max(3, at0[1]))],
    toggles: [{key: 'line', label: 'Hiện đường sức', value: true}],
    time: {max: 12, loop: true, autoplay: true, label: 'Dòng chấm theo chiều điện trường', unit: 's'},
    draw: (p, t, s) => {
      const q = qs(p);
      const out: Shape[] = [];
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
        if (L < 1.02 * near && L >= near - 1e-6) out.push(txt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6, `${f1(p.d)} cm`, {size: 12, bold: true, fill: C.grey, halo: true}));
      }));
      px.forEach((c, i) => out.push(...ball(c[0], c[1], 17, q[i] > 0 ? '#D9481C' : q[i] < 0 ? '#2459C9' : '#A39E93'), txt(c[0], c[1] + 8, q[i] > 0 ? '+' : q[i] < 0 ? '−' : '0', {size: 24, bold: true, fill: '#FFFFFF', halo: false}), txt(c[0] + (c[0] > W / 2 ? 26 : -26), c[1] - 20, `${names[i]} = ${f1(q[i])} µC`, {size: 13, bold: true, halo: true, anchor: c[0] > W / 2 ? 'start' : 'end'})));
      // lực lên điện tích đang xem: từng lực thành phần rồi hợp lực, dài theo tỉ lệ giữa chúng
      const i = Number(s.on);
      const r = net(p, i);
      const top = Math.max(r.F, ...r.parts.map((f) => (f ? Math.hypot(...f) : 0)));
      if (top > 0) {
        const z = 74 / top;
        r.parts.forEach((f, j) => {
          if (!f) return;
          const e: XY = [px[i][0] + f[0] * z, px[i][1] + f[1] * z];
          out.push(arrow(px[i][0], px[i][1], e[0], e[1], C.green, 2.4));
          if (Math.hypot(...f) * z > 24) out.push(txt(...inside(e[0] + f[0] * z * 0.08 + (13 * f[1]) / Math.hypot(...f), e[1] + f[1] * z * 0.08 - (13 * f[0]) / Math.hypot(...f) + 4), `F${'₁₂₃₄₅₆₇₈'[j]}`, {size: 12, bold: true, fill: C.green, halo: true}));
        });
        if (r.F * z > 3) out.push(arrow(px[i][0], px[i][1], px[i][0] + r.sum[0] * z, px[i][1] + r.sum[1] * z, C.red, 4.2), txt(...inside(px[i][0] + r.sum[0] * z * 1.16, px[i][1] + r.sum[1] * z * 1.16 + 5), 'F', {size: 16, bold: true, fill: C.red, halo: true}));
      }
      const [mx, my] = [p.mx * cell, p.my * cell];
      const m = atM(p);
      out.push(...ball(mx, my, 6, '#6B4BC8'), txt(mx + 10, my + 18, 'M', {size: 15, bold: true, fill: '#6B4BC8', halo: true}), gripMark(mx, my));
      if (m.e > 1 && onCharge(p) < 0) out.push(arrow(mx, my, mx + (m.ex / m.e) * 54, my + (m.ey / m.e) * 54, '#6B4BC8', 3), txt(...inside(mx + (m.ex / m.e) * 68, my + (m.ey / m.e) * 68 + 5), 'E', {size: 14, bold: true, fill: '#6B4BC8', halo: true}));
      out.push({t: 'rect', x: 10, y: 8, w: W - 20, h: 32, rx: 9, fill: '#FFFDF6', stroke: '#D8CDB2', sw: 1, o: 0.94}, txt(W / 2, 30, r.F < 1e-3 * (top || 1) ? `Các lực lên ${names[i]} cân bằng nhau` : `Hợp lực lên ${names[i]}: ${sig4(r.F)} N`, {size: 16, bold: true, fill: C.red}));
      return out;
    },
    readouts: [
      {label: 'Lực lên điện tích đang xem', value: (p, _t, s) => `${sig4(net(p, Number(s.on)).F)} N`},
      {label: 'Từng lực thành phần', value: (p, _t, s) => net(p, Number(s.on)).parts.flatMap((f, j) => (f ? [`do ${names[j]}: ${sig4(Math.hypot(...f))} N`] : [])).join('; ')},
      {label: 'Cường độ điện trường tại M', value: (p) => (onCharge(p) < 0 ? `${sig4(atM(p).e / 1000)} kV/m` : `M đang nằm trên ${names[onCharge(p)]}, hãy dời ra`)},
      {label: 'Điện thế tại M', value: (p) => (onCharge(p) < 0 ? `${sig4(atM(p).v / 1000)} kV` : 'chưa xác định')},
    ],
    grip: {key: 'mx', key2: 'my', name: 'điểm M', at: (p) => [p.mx * cell, p.my * cell]},
    tryIt: 'Dời điểm M tìm chỗ điện trường bằng 0, rồi đổi dấu một điện tích và tìm lại.',
    see: 'Lực và điện trường do nhiều điện tích gây ra cộng lại như véctơ: có chỗ mạnh lên, có chỗ triệt tiêu.',
    note: 'Điện tích điểm đặt trong chân không và được giữ đứng yên. Mũi tên lực chỉ so được với nhau trong cùng một hình.',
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
  const kOf = (p: P) => 128 / Math.max(start, ...ids.map((i) => p[`F${i + 1}`]), Math.hypot(...resultant(p, n)));
  const dirWord = (x: number, y: number) => {
    const a = (angOf(x, y) + 360) % 360;
    return ['sang phải', 'lên trên bên phải', 'lên trên', 'lên trên bên trái', 'sang trái', 'xuống dưới bên trái', 'xuống dưới', 'xuống dưới bên phải'][Math.round(a / 45) % 8];
  };
  const calm = (r: XY) => Math.hypot(...r) < 0.05;
  return {
    viewBox: [W, H],
    sliders: ids.flatMap((i) => [slider(`F${i + 1}`, `Độ lớn ${low(names[i])}`, 'N', 0, 20, 0.5, fig.num[`F${i + 1}`]), slider(`a${i + 1}`, `Hướng ${low(names[i])} so với phương ngang`, '°', -180, 180, 5, fig.num[`a${i + 1}`])]),
    toggles: [{key: 'bal', label: 'Thêm lực để vật cân bằng', value: false}],
    time: {max: 6, autoplay: true, label: 'Nối đuôi các véctơ'},
    draw: (p, t) => {
      const k = kOf(p);
      const r = resultant(p, n);
      const R = Math.hypot(...r);
      const v = ids.map((i) => V2(p[`F${i + 1}`], p[`a${i + 1}`]));
      const out: Shape[] = [txt(O[0], 26, 'Các lực đặt vào vật', {size: 15, bold: true, fill: C.grey}), txt(480, 26, 'Nối đuôi véctơ', {size: 15, bold: true, fill: C.grey}), ln(334, 40, 334, 372, {stroke: C.light, w: 1.4})];
      // chưa có lực cân bằng thì vật nhích dần theo hợp lực
      const go = p.bal === 1 || calm(r) ? 0 : Math.min(26, 0.7 * t * t);
      const c: XY = [O[0] + (go * r[0]) / (R || 1), O[1] + (go * r[1]) / (R || 1)];
      out.push(...body(c, 44, !fig.box, '#5B84B5'));
      const tag = (o: XY, d: XY, s: string, col: string, w: number) => {
        const L = Math.hypot(...d);
        if (L < 9) return;
        out.push(arrow(o[0], o[1], o[0] + d[0], o[1] + d[1], col, w), txt(o[0] + d[0] * (1 + 15 / L), o[1] + d[1] * (1 + 15 / L) + 5, s, {size: 15, bold: true, fill: col, halo: true}));
      };
      v.forEach((d, i) => tag(c, [d[0] * k, d[1] * k], low(names[i]), TONE[i], 3.2));
      if (!calm(r)) tag(c, [r[0] * k, r[1] * k], 'F', C.red, 5);
      if (p.bal === 1 && !calm(r)) tag(c, [-r[0] * k, -r[1] * k], 'F cân bằng', '#44403C', 4);
      // đường gấp khúc: từng véctơ trượt tới nối vào ngọn véctơ trước
      const pts: XY[] = [[0, 0]];
      v.forEach((d) => pts.push([pts[pts.length - 1][0] + d[0], pts[pts.length - 1][1] + d[1]]));
      const [ax, bx, ay, by] = [Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[1]))];
      const z = Math.min(k, 236 / Math.max(1e-6, bx - ax), 280 / Math.max(1e-6, by - ay));
      const at = (q: XY): XY => [486 + (q[0] - (ax + bx) / 2) * z, 206 + (q[1] - (ay + by) / 2) * z];
      const done = t <= 0 ? n : Math.min(n, (t / 4) * n);
      v.forEach((d, i) => {
        const u = Math.max(0, Math.min(1, done - i));
        if (!u) return;
        const e = at(pts[i]);
        const home = at([0, 0]);
        const o: XY = [home[0] + (e[0] - home[0]) * u, home[1] + (e[1] - home[1]) * u];
        out.push(arrow(o[0], o[1], o[0] + d[0] * z, o[1] + d[1] * z, TONE[i], 3));
        if (u === 1 && Math.hypot(...d) * z > 26) out.push(txt(o[0] + (d[0] * z) / 2 - (d[1] / Math.hypot(...d)) * 14, o[1] + (d[1] * z) / 2 + (d[0] / Math.hypot(...d)) * 14 + 5, low(names[i]), {size: 13, bold: true, fill: TONE[i], halo: true}));
      });
      if (done >= n) {
        const [a, b] = [at([0, 0]), at(pts[n])];
        if (calm(r)) out.push({t: 'circle', cx: a[0], cy: a[1], r: 8, stroke: C.red, w: 3});
        else out.push(arrow(a[0], a[1], b[0], b[1], C.red, 5));
      }
      out.push(txt(W / 2, H - 16, calm(r) ? 'Đường gấp khúc khép kín: hợp lực bằng 0, vật cân bằng' : `Hợp lực ${f1(R, 2)} N, hướng ${dirWord(...r)}`, {size: 18, bold: true, fill: calm(r) ? '#1F7A4D' : C.red}));
      return out;
    },
    readouts: [
      {label: 'Hợp lực', value: (p) => `${f1(Math.hypot(...resultant(p, n)), 2)} N`},
      {label: 'Hướng hợp lực', value: (p) => { const r = resultant(p, n); return calm(r) ? 'không có, vì hợp lực bằng 0' : `${dirWord(...r)}, hợp với phương ngang ${f1(angOf(...r))}°`; }},
      {label: 'Thành phần ngang, dọc', value: (p) => { const r = resultant(p, n); return `${f1(r[0], 2)} N; ${f1(-r[1], 2)} N`; }},
      {label: 'Trạng thái của vật', value: (p) => (p.bal === 1 || calm(resultant(p, n)) ? 'cân bằng: đứng yên hoặc chuyển động thẳng đều' : 'có gia tốc theo hướng hợp lực')},
    ],
    grip: (() => {
      const g = ids.map((i) => ({key: `a${i + 1}`, key2: `F${i + 1}`, name: `ngọn lực ${low(names[i])}`, at: (p: P): XY => { const d = V2(p[`F${i + 1}`], p[`a${i + 1}`]); const k = 128 / Math.max(start, 1); return [O[0] + d[0] * k, O[1] + d[1] * k]; }, show: (p: P): XY => { const d = V2(p[`F${i + 1}`], p[`a${i + 1}`]); return [O[0] + d[0] * kOf(p), O[1] + d[1] * kOf(p)]; }}));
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
  const slow = (p: P) => { const a = Ea(p); return a.indexOf(Math.max(...a)); };
  const first = levels(Object.fromEntries(turns.map((_, j) => [key(j), fig.num[key(j)] ?? 0])));
  const [lo, hi] = [Math.min(0, ...first) - 30, Math.max(...first) * 1.25 + 10];
  const X = (i: number) => ox + 12 + ((pts[i][0] - pts[0][0]) / (pts[pts.length - 1][0] - pts[0][0])) * (w - 24);
  const line = (p: P): {xy: XY[]; Y: (e: number) => number} => {
    const e = levels(p);
    const [l, u] = [Math.min(lo, ...e.map((q) => q - 25)), Math.max(hi, ...e.map((q) => q + 10))];
    const Y = (q: number) => oy - 14 - ((q - l) / (u - l)) * (h - 14);
    const xy = pts.map((q, i): XY => {
      const j = Math.max(0, turns.findIndex((z) => z >= i) - 1);
      const [a, b] = [turns[j], turns[j + 1]];
      const f = Math.abs(pts[b][1] - pts[a][1]) < 1e-6 ? (i - a) / (b - a) : (q[1] - pts[a][1]) / (pts[b][1] - pts[a][1]);
      return [X(i), Y(e[j] + Math.max(0, Math.min(1, f)) * (e[j + 1] - e[j]))];
    });
    return {xy, Y};
  };
  const PLAY = 3 * peaks + 2;
  return {
    viewBox: [W, H],
    sliders: turns.slice(1).map((_, k) => { const j = k + 1; return slider(key(j), label(j), 'kJ/mol', -250, 400, 5, fig.num[key(j)]); }),
    time: {max: PLAY, autoplay: true, label: 'Tiến trình phản ứng'},
    draw: (p, t) => {
      const {xy, Y} = line(p);
      const e = levels(p);
      const a = Ea(p);
      const s = slow(p);
      const N = pts.length - 1;
      // qua mỗi đỉnh lâu hay mau theo Eₐ của bước đó
      const cost = a.map((q) => 0.5 + q / Math.max(...a));
      const sum = cost.reduce((x, y) => x + y, 0);
      let rest = Math.min(1, t / PLAY) * sum;
      let b = 0;
      while (b < peaks - 1 && rest > cost[b]) rest -= cost[b++];
      const f = turns[2 * b] + Math.min(1, rest / cost[b]) * (turns[2 * b + 2] - turns[2 * b]);
      const i = Math.min(N - 1, Math.floor(f));
      const me: XY = [xy[i][0] + (xy[i + 1][0] - xy[i][0]) * (f - i), xy[i][1] + (xy[i + 1][1] - xy[i][1]) * (f - i)];
      const out: Shape[] = [arrow(ox, oy, ox + w + 20, oy, C.ink, 1.8), arrow(ox, oy, ox, oy - h - 24, C.ink, 1.8), txt(ox + w + 20, oy + 20, 'tiến trình phản ứng', {size: 13, anchor: 'end'}), txt(ox + 10, oy - h - 12, 'năng lượng (kJ/mol)', {size: 13, anchor: 'start'})];
      out.push(poly([...xy, [xy[N][0], oy - 1], [xy[0][0], oy - 1]], {fill: '#C9D8B6', grad: ['#E8C9A0', '#D9DDB4', '#A9C08C'], close: true, o: 0.75}));
      const slowPts = xy.slice(turns[2 * s], turns[2 * s + 1] + 1);
      out.push(poly(xy, {stroke: '#5E7A3C', w: 3.4, close: false}), poly(slowPts, {stroke: C.red, w: 5, close: false, o: 0.8}));
      out.push(ln(xy[0][0], Y(0), xy[N][0], Y(0), {stroke: C.grey, w: 1.1, dash: '4 4'}));
      a.forEach((q, k) => {
        const [x, y0, y1] = [X(turns[2 * k + 1]), Y(e[2 * k]), Y(e[2 * k + 1])];
        const col = k === s ? C.red : C.orange;
        out.push(ln(X(turns[2 * k]), y0, x, y0, {stroke: C.grey, w: 1, dash: '3 4'}), ln(x, y0, x, y1, {stroke: col, w: 2.4, arrow: true}), txt(x, y1 - 12, `Eₐ${sub(k + 1)} = ${f1(q)}`, {size: 13.5, bold: true, fill: col, halo: true}));
      });
      turns.forEach((z, j) => {
        if (!j || j === turns.length - 1 || j % 2) return;
        out.push(txt(X(z), Y(e[j]) + 20, `trung gian ${j / 2}`, {size: 12, bold: true, halo: true}));
      });
      const xe = xy[N][0] - 8;
      if (Math.abs(e[e.length - 1]) > 1) out.push(ln(xe, Y(0), xe, Y(e[e.length - 1]), {stroke: C.green, w: 2.4, arrow: true}), txt(xe + 10, (Y(0) + Y(e[e.length - 1])) / 2 + 4, `ΔH = ${f1(e[e.length - 1])}`, {size: 13.5, bold: true, fill: C.green, anchor: 'start', halo: true}));
      out.push(txt(xy[0][0] + 4, Y(0) + 20, 'chất đầu', {size: 12.5, bold: true, anchor: 'start', halo: true}), txt(xy[N][0], Y(e[e.length - 1]) + 20, 'sản phẩm', {size: 12.5, bold: true, anchor: 'end', halo: true}), ...ball(me[0], me[1] - 9, 9, '#D98B2A'));
      out.push(txt(W / 2, H - 14, `Bước ${s + 1} có năng lượng hoạt hoá lớn nhất nên chậm nhất, quyết định tốc độ`, {size: 15.5, bold: true, fill: C.red}));
      return out;
    },
    readouts: [
      {label: 'Số bước phản ứng', value: () => `${peaks} bước, ${peaks - 1} chất trung gian`},
      {label: 'Năng lượng hoạt hoá từng bước', value: (p) => Ea(p).map((q, i) => `bước ${i + 1}: ${f1(q)} kJ/mol`).join('; ')},
      {label: 'Bước quyết định tốc độ', value: (p) => `bước ${slow(p) + 1}`},
      {label: 'Biến thiên enthalpy cả phản ứng', value: (p) => { const d = levels(p)[turns.length - 1]; return `${f1(d)} kJ/mol, ${d < 0 ? 'toả nhiệt' : d > 0 ? 'thu nhiệt' : 'không toả, không thu nhiệt'}`; }},
    ],
    grip: (() => {
      const g = turns.slice(1).map((z, q) => ({key: key(q + 1), name: q % 2 ? (q + 2 === turns.length ? 'mức sản phẩm' : `hố trung gian ${(q + 1) / 2}`) : `đỉnh đồi ${q / 2 + 1}`, at: (p: P): XY => { const l = line(p); return [X(z), l.Y(levels(p)[q + 1])]; }}));
      return {...g[0], alt: g.slice(1)};
    })(),
    tryIt: 'Hạ thấp đỉnh đang tô đỏ như khi có chất xúc tác, xem bước nào trở thành bước chậm nhất.',
    see: 'Phản ứng nhanh hay chậm do bước có năng lượng hoạt hoá lớn nhất. ΔH chỉ tính từ đầu tới cuối, không phụ thuộc các bước.',
    note: 'Mỗi đỉnh là một trạng thái chuyển tiếp, mỗi hố là một chất trung gian. Số ban đầu lấy theo tỉ lệ nét vẽ. Coi bước có Eₐ lớn nhất là bước chậm nhất, đúng khi hệ số tần số của các bước gần nhau.',
  };
}
