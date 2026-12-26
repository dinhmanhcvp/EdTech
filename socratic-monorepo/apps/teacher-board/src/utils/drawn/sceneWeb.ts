/** Lưới thức ăn vừa vẽ: giữ đúng chỗ từng loài, đủ mọi mũi tên; bớt một loài thì cả lưới đổi theo. */
import {C, ln, sig4, txt} from '../presets/sceneKit';
import type {P, SceneData, Shape} from '../presets/types';
import {ball, type XY} from './look';
import type {Fig} from './mech';
import {W} from './sceneMech';
import {artOf, beast} from './sceneLife';
import {DAYS, GONE, chainsOf, changes, crowd, isDecay, levelsOf, phase, ripple, sharedOf, type Link} from './foodWeb';

const TIER = ['#4C8230', '#C9922A', '#C2611A', '#A8342A', '#6B4BC8', '#2459C9', '#2B2823'];

export function webScene(fig: Fig): SceneData {
  const names = fig.names as string[];
  const links = fig.links as Link[];
  const xy = fig.xy as XY[];
  const n = names.length;
  const lv = levelsOf(n, links)!;
  const all = chainsOf(names, links);
  const shared = sharedOf(names, links);
  const H = 520;
  const [fx0, fx1, fy0, fy1] = [70, W - 70, 100, H - 70];
  const [x0, x1, y0, y1] = [Math.min(...xy.map((q) => q[0])), Math.max(...xy.map((q) => q[0])), Math.min(...xy.map((q) => q[1])), Math.max(...xy.map((q) => q[1]))];
  // lưới vẽ gần một hàng thì vẫn giãn vừa khung, không kéo méo quá
  const kx = (fx1 - fx0) / Math.max(1, x1 - x0);
  const ky = (fy1 - fy0) / Math.max(1, y1 - y0);
  const sy = Math.min(ky, 1.9 * kx);
  const sx = Math.min(kx, 1.9 * ky);
  const at = xy.map(([x, y]): XY => [W / 2 + (x - (x0 + x1) / 2) * sx, (fy0 + fy1) / 2 + (y - (y0 + y1) / 2) * sy]);
  // hai loài vẽ sát nhau: đẩy ra cho hình và tên không đè lên nhau
  for (let k = 0; k < 60; k++)
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const [dx, dy] = [at[j][0] - at[i][0], at[j][1] - at[i][1]];
        const [ox, oy] = [100 - Math.abs(dx), 84 - Math.abs(dy)];
        if (ox <= 0 || oy <= 0) continue;
        const a = ox / 100 < oy / 84 ? 0 : 1;
        const d = ((a ? oy : ox) / 2 + 0.5) * ((a ? dy : dx) < 0 ? -1 : 1);
        at[i][a] = Math.max(a ? fy0 : fx0, Math.min(a ? fy1 : fx1, at[i][a] - d));
        at[j][a] = Math.max(a ? fy0 : fx0, Math.min(a ? fy1 : fx1, at[j][a] + d));
      }
  const k = Math.max(0.62, Math.min(0.95, 1.15 - 0.045 * n));
  const role = (i: number) => (isDecay(names[i]) ? 'phân giải' : lv[i][1] === 1 ? 'sản xuất' : lv[i][0] === lv[i][1] ? `tiêu thụ bậc ${lv[i][1] - 1}` : `tiêu thụ bậc ${lv[i][0] - 1}, ${lv[i][1] - 1}`);
  const lower = (i: number) => names[i].toLowerCase();
  const verdict = (cut: number, t: number) => (cut < 0 ? 'Đủ loài thì các quần thể giữ cân bằng. Úp lưới lên một loài để thử bỏ nó' : changes(names, cut, crowd(names, links, cut, t)));
  // lưới úp để ở góc trống nhất cho khỏi che loài nào
  const park = ([[46, H - 44], [W - 46, H - 44], [46, 96], [W - 46, 96], [W / 2, H - 44]] as XY[]).map((q) => ({q, d: Math.min(...at.map((a) => Math.hypot((a[0] - q[0]) * 0.8, a[1] - q[1])))})).reduce((a, b) => (b.d > a.d + 1 ? b : a)).q;
  // một câu dài xếp thành hai dòng
  const wrap = (s: string, max: number): string[] => {
    const out = [''];
    for (const w of s.split(' ')) (out[out.length - 1] + w).length > max && out[out.length - 1] ? out.push(w) : (out[out.length - 1] += (out[out.length - 1] ? ' ' : '') + w);
    return out;
  };
  const chainName = (c: number[]) => c.map((i) => names[i]).join(' → ');
  return {
    viewBox: [W, H],
    choices: [
      {key: 'cut', label: 'Thử bỏ một loài', value: '-1', options: [['-1', 'Đủ các loài'], ...names.map((_, i): [string, string] => [String(i), `Không còn ${lower(i)}`])]},
      ...(all.length > 1 ? [{key: 'way', label: 'Làm nổi một chuỗi', value: '-1', options: [['-1', 'Không'], ...all.slice(0, 12).map((c, i): [string, string] => [String(i), chainName(c)])] as [string, string][]}] : []),
    ],
    time: {max: DAYS, autoplay: true, label: 'Thời gian sau khi đổi'},
    draw: (_p: P, t, s) => {
      const cut = Number(s.cut);
      const way = all[Number(s.way ?? -1)] ?? [];
      const v = crowd(names, links, cut, t);
      const out: Shape[] = [{t: 'rect', x: 0, y: 0, w: W, h: H, fill: '#E8F0E0', grad: ['#D3E6F2', '#EEF3E2', '#CFE0B4']}, {t: 'path', d: `M0 ${H - 150} Q150 ${H - 230} 320 ${H - 176} T${W} ${H - 196} V${H} H0 Z`, fill: '#C3D9AC', o: 0.5}];
      links.forEach(([a, b], e) => {
        const L = Math.hypot(at[b][0] - at[a][0], at[b][1] - at[a][1]) || 1;
        const u: XY = [(at[b][0] - at[a][0]) / L, (at[b][1] - at[a][1]) / L];
        // chừa chỗ cho hình và tên: ô 40 ngang, 30 trên, 34 dưới
        const free = (d: XY) => Math.min(42 / Math.max(1e-6, Math.abs(d[0])), (d[1] > 0 ? 54 : 30) / Math.max(1e-6, Math.abs(d[1])));
        const [g0, g1] = [free(u), free([-u[0], -u[1]])];
        if (L - g0 - g1 < 8) return;
        const [p, q]: XY[] = [[at[a][0] + u[0] * g0, at[a][1] + u[1] * g0], [at[b][0] - u[0] * g1, at[b][1] - u[1] * g1]];
        const live = Math.min(v[a], v[b]) > GONE;
        const hot = way.some((i, j) => i === a && way[j + 1] === b);
        out.push({t: 'line', x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: hot ? '#E0342A' : live ? C.orange : C.grey, w: hot ? 5 : 2.6, arrow: true, o: live ? (way.length && !hot ? 0.35 : 1) : 0.4, ...(live ? {} : {dash: '5 5'})});
        if (live) {
          const w = (t * 0.45 + e * 0.23) % 1;
          out.push({t: 'circle', cx: p[0] + (q[0] - p[0]) * w, cy: p[1] + (q[1] - p[1]) * w, r: hot ? 5 : 3.6, fill: '#FFD75E', stroke: C.orange, w: 1});
        }
      });
      names.forEach((q, i) => {
        const [x, y] = at[i];
        const dead = v[i] < GONE;
        const tone = isDecay(q) ? '#7A6A55' : TIER[Math.min(TIER.length, lv[i][1]) - 1];
        const dim = way.length > 0 && !way.includes(i);
        out.push({t: 'path', d: `M${x - 34} ${y + 14} a34 8 0 1 0 68 0 a34 8 0 1 0 -68 0`, fill: tone, o: dim ? 0.12 : 0.28});
        const a = isDecay(q) ? null : artOf(q);
        if (!dead) {
          const many = v[i] > 1.12 ? 2 : 1;
          for (let j = many - 1; j >= 0; j--) out.push(...(a ? beast(a, x + (j ? 20 : 0), y + 14 - (j ? 7 : 0), 0.72 * k * (j ? 0.7 : 1) * Math.min(1.12, 0.45 + 0.55 * Math.sqrt(v[i])), t + j * 1.7 + i) : isDecay(q) ? [-16, 0, 16].flatMap((d) => ball(x + d, y + 6 - Math.abs(d) * 0.2, 7, '#A9825A')) : ball(x, y - 4, 15 * Math.sqrt(v[i]), '#8E9E6A')));
        } else out.push(ln(x - 16, y - 18, x + 16, y + 12, {stroke: C.red, w: 4}), ln(x + 16, y - 18, x - 16, y + 12, {stroke: C.red, w: 4}));
        out.push(txt(x, y + 34, q, {size: 14.5, bold: true, fill: dead ? C.red : dim ? C.grey : C.ink, halo: true}), txt(x, y + 48, role(i), {size: 11, fill: tone, bold: true, halo: true}));
        // cột số lượng so với lúc đầu
        const h = 34 * Math.min(1.7, v[i]) * 0.55;
        const bx = x + 40;
        out.push({t: 'rect', x: bx, y: y - 22, w: 8, h: 34, rx: 3, fill: '#FBF9F4', stroke: C.grey, sw: 0.7}, {t: 'rect', x: bx, y: y + 12 - h, w: 8, h, rx: 3, fill: v[i] > 1.04 ? '#2E7D32' : v[i] < 0.96 ? '#D9481C' : '#8E9E6A'}, ln(bx - 3, y + 12 - 34 * 0.55, bx + 11, y + 12 - 34 * 0.55, {stroke: C.ink, w: 1}));
        if (cut >= 0 && i !== cut && Math.abs(v[i] - 1) > 0.04 && !dead) out.push(txt(bx + 4, y - 27, v[i] > 1 ? '▲' : '▼', {size: 12, bold: true, fill: v[i] > 1 ? '#2E7D32' : '#D9481C', halo: true}));
      });
      const spot: XY = cut < 0 ? park : [at[cut][0], at[cut][1] - 2];
      out.push({t: 'path', d: `M${spot[0] - 32} ${spot[1] + 24} Q${spot[0] - 32} ${spot[1] - 36} ${spot[0]} ${spot[1] - 36} Q${spot[0] + 32} ${spot[1] - 36} ${spot[0] + 32} ${spot[1] + 24} Z`, fill: '#FFFFFF', stroke: '#6E5640', w: 2.2, o: 0.4}, ...[-18, 0, 18].map((d) => ln(spot[0] + d, spot[1] - 30, spot[0] + d, spot[1] + 24, {stroke: '#6E5640', w: 1, o: 0.5})), ...[-14, 5].map((d) => ln(spot[0] - 30, spot[1] + d, spot[0] + 30, spot[1] + d, {stroke: '#6E5640', w: 1, o: 0.5})));
      const lines = wrap(verdict(cut, t), 74).slice(0, 3);
      out.push({t: 'rect', x: 10, y: 8, w: W - 20, h: 12 + 18 * lines.length, rx: 9, fill: '#FFFDF6', stroke: '#D8CDB2', sw: 1, o: 0.94}, ...lines.map((q, i) => txt(W / 2, 27 + i * 18, q, {size: 14, bold: true, fill: cut < 0 ? C.ink : '#A8481C'})));
      if (fig.guess) out.push(txt(W / 2, H - 8, 'Chưa đọc rõ tên loài, đang dùng tên ví dụ', {size: 12, bold: true, fill: '#B45309', halo: true}));
      return out;
    },
    readouts: [
      {label: 'Số chuỗi thức ăn trong lưới', value: () => sig4(all.length)},
      {label: 'Chuỗi dài nhất', value: () => (all.length ? chainName([...all].sort((a, b) => b.length - a.length)[0]) : 'chưa có')},
      {label: 'Mắt xích chung', value: () => (shared.length ? shared.map((i) => names[i]).join(', ') : 'không có')},
      {label: 'Khi đổi', value: (_p, t, s) => verdict(Number(s.cut), t)},
    ],
    tell: (_p, t, s) => {
      const cut = Number(s.cut);
      if (cut >= 0) return ripple(names, links, cut, crowd(names, links, cut, phase(t)));
      const way = all[Number(s.way ?? -1)];
      if (way) return `Chuỗi đang xem gồm ${way.map(lower).join(', ')}. Năng lượng đi từ loài bị ăn sang loài ăn nó, qua mỗi bậc chỉ còn khoảng một phần mười.`;
      return `Lưới có ${all.length} chuỗi thức ăn, năng lượng đi từ loài bị ăn sang loài ăn nó.${shared.length ? ` Mắt xích chung của nhiều chuỗi là ${shared.slice(0, 3).map(lower).join(', ')}${shared.length > 3 ? ` và ${shared.length - 3} loài khác` : ''}.` : ''}`;
    },
    grip: {key: 'cut', name: 'lưới', release: 'play', at: (_p, s) => (Number(s.cut) < 0 ? park : [at[Number(s.cut)][0], at[Number(s.cut)][1] - 2])},
    tap: (x, y) => {
      const i = at.findIndex((q) => Math.abs(q[0] - x) < 34 && y > q[1] - 34 && y < q[1] + 48);
      return i < 0 ? null : ['cut', String(i)];
    },
    tryIt: 'Úp lưới lên một loài, đoán trước loài nào tăng, loài nào giảm, loài nào có nguồn thức ăn thay thế.',
    see: 'Loài chỉ có một nguồn thức ăn dễ mất theo. Loài ăn được nhiều thứ thì chỉ giảm: lưới càng nhiều mắt xích càng bền.',
    note: 'Cột cạnh mỗi loài so số lượng với lúc đầu (vạch đen). Mô hình coi mọi loài ăn và sinh sản với hệ số như nhau, nên chỉ cho biết chiều tăng giảm, không phải con số thật.',
  };
}
