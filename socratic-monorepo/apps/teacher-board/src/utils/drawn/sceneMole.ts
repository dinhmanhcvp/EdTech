/** Phân tử bất kì vừa vẽ: công thức Lewis theo đúng chỗ đã vẽ, hình dạng không gian tính theo thuyết đẩy cặp electron. */
import {C, f1, ln, poly, rad, shadeHex, txt} from '../presets/sceneKit';
import type {SceneData, Shape} from '../presets/types';
import {ball, type XY} from './look';
import type {Fig} from './mech';
import {slider} from './sceneMech';
import {EL_NAME, around, centreOf, chargeOf, formalCharge, formulaOf, heart, inSight, loneOf, nameOf, polar, polarTell, shapeTell, spaceOf, type Mole, type V3} from './vsepr';

const TONE: Record<string, [string, number]> = {C: ['#4A4F57', 25], H: ['#F1F1EE', 17], O: ['#E2483D', 24], N: ['#3F6FD8', 24], S: ['#E0B92A', 28], P: ['#E08A2A', 28], F: ['#7CCB5A', 22], Cl: ['#3FAE49', 27], B: ['#E3A6A0', 23], Br: ['#A4452C', 29], I: ['#7A3FA0', 31], Si: ['#C9A06A', 28], Xe: ['#3F9FB0', 30], Be: ['#9BBF3B', 24], Al: ['#B9A6A6', 28]};
const sign = (q: number) => (q ? `${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}` : '');

export function moleScene(fig: Fig): SceneData {
  const m = fig.g as Mole;
  const [W, H] = [640, 420];
  const root = heart(m);
  const S = spaceOf(m, root);
  const mids = m.atoms.map((_, i) => i).filter((i) => around(m, i).length > 1);
  const all = mids.length ? mids : [root];
  const shapeAt = (i: number) => centreOf(m, i);
  const tag = (i: number) => {
    const same = m.atoms.map((_, k) => k).filter((k) => m.atoms[k].el === m.atoms[i].el && mids.includes(k));
    return `${m.atoms[i].el}${same.length > 1 ? ` thứ ${same.indexOf(i) + 1}` : ''}`;
  };
  // khung bên trái: giữ đúng bố cục đã vẽ
  const xs = m.atoms.map((a) => a.x);
  const ys = m.atoms.map((a) => a.y);
  const [cx0, cy0] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const k2 = Math.min(200 / Math.max(1, Math.max(...xs) - Math.min(...xs)), 220 / Math.max(1, Math.max(...ys) - Math.min(...ys)));
  const flat = m.atoms.map((a): XY => [158 + (a.x - cx0) * k2, 198 + (a.y - cy0) * k2]);
  const step = Math.min(...m.bonds.map(([a, b]) => Math.hypot(flat[a][0] - flat[b][0], flat[a][1] - flat[b][1])));
  const size = Math.max(15, Math.min(32, step * 0.4));
  const reach = Math.max(...S.at.map((v) => Math.hypot(...v)));
  const R = Math.min(100, 118 / (reach || 1));
  const bead = Math.min(1, R / 88);
  const q = chargeOf(m);
  const dipole = polar(m);
  const title = `${formulaOf(m)}${nameOf(m) ? `: ${nameOf(m)}` : ''}`;
  const sharp = (i: number) => {
    const c = shapeAt(i);
    return `${c.shape}${c.angles.length ? `, góc ${c.angles.map((a) => `${f1(a)}°`).join(' và ')}` : ''}`;
  };
  return {
    viewBox: [W, H],
    sliders: [slider('rot', 'Xoay phân tử', '°', -180, 180, 5, 0)],
    toggles: [{key: 'lone', label: 'Hiện cặp electron riêng', value: true}],
    choices: all.length > 1 ? [{key: 'at', label: 'Xem quanh nguyên tử', value: String(root), options: all.map((i): [string, string] => [String(i), tag(i)])}] : [],
    time: {max: 12, loop: true, autoplay: true, label: 'Xoay mô hình', unit: 's'},
    draw: (p, t, s) => {
      const at0 = Number(s.at ?? root);
      const out: Shape[] = [txt(158, 28, 'Công thức Lewis', {size: 15, bold: true, fill: C.grey}), txt(474, 28, `Quanh ${tag(at0)}: ${shapeAt(at0).shape}`, {size: 15, bold: true, fill: C.grey}), ln(314, 44, 314, 344, {stroke: C.light, w: 1.4})];
      for (const [a, b, n] of m.bonds) {
        const [p1, p2] = [flat[a], flat[b]];
        const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
        const u: XY = [(p2[0] - p1[0]) / L, (p2[1] - p1[1]) / L];
        const g = size * 0.72;
        for (let j = 0; j < n; j++) {
          const w = (j - (n - 1) / 2) * Math.max(4.5, size * 0.24);
          out.push(ln(p1[0] + u[0] * g - u[1] * w, p1[1] + u[1] * g + u[0] * w, p2[0] - u[0] * g - u[1] * w, p2[1] - u[1] * g + u[0] * w, {stroke: C.ink, w: 2.8}));
        }
      }
      m.atoms.forEach((a, i) => {
        const [x, y] = flat[i];
        const f = formalCharge(m, i);
        out.push(txt(x, y + size * 0.36, a.el, {size, bold: true, fill: a.el === 'H' ? '#44403C' : shadeHex(TONE[a.el][0], -0.25)}));
        // cặp electron riêng, dấu điện tích đặt vào những phía còn trống nhất
        const busy = around(m, i).map((v) => Math.atan2(flat[v.to][1] - y, flat[v.to][0] - x));
        const free = () => {
          const room = (w: number) => Math.min(...busy.map((v) => Math.abs(Math.atan2(Math.sin(w - v), Math.cos(w - v)))));
          const w = Array.from({length: 24}, (_, z) => (z * Math.PI) / 12).reduce((z, v) => (room(v) > room(z) + 1e-6 ? v : z));
          busy.push(w);
          return w;
        };
        const pairs = p.lone === 1 ? Array.from({length: loneOf(m, i)}, free) : [];
        if (f) {
          const w = free();
          out.push(txt(x + Math.cos(w) * size * 0.98, y + Math.sin(w) * size * 0.98 + size * 0.18, sign(f), {size: Math.max(13, size * 0.55), bold: true, fill: C.red, halo: true}));
        }
        for (const w of pairs) {
          for (const d of [-1, 1]) out.push(...ball(x + Math.cos(w) * size * 0.84 - Math.sin(w) * 0.17 * size * d, y + Math.sin(w) * size * 0.84 + Math.cos(w) * 0.17 * size * d, Math.max(2.4, size * 0.12), '#2459C9'));
        }
      });
      const ay = rad(p.rot) + t * (Math.PI / 6);
      const tilt = rad(16);
      const put = (v: V3) => {
        const [x, z] = [v[0] * Math.cos(ay) + v[2] * Math.sin(ay), -v[0] * Math.sin(ay) + v[2] * Math.cos(ay)];
        const [y, z2] = [v[1] * Math.cos(tilt) - z * Math.sin(tilt), v[1] * Math.sin(tilt) + z * Math.cos(tilt)];
        return {x: 474 + x * R, y: 194 - y * R, z: z2, s: 1 + 0.12 * z2};
      };
      out.push({t: 'path', d: 'M390 342 a84 12 0 1 0 168 0 a84 12 0 1 0 -168 0', fill: '#1D1B16', o: 0.08});
      const items: {z: number; s: Shape[]}[] = [];
      const pts = S.at.map(put);
      const bulk = pts.map((c, i) => ({...c, r: TONE[m.atoms[i].el][1] * bead * c.s}));
      m.bonds.forEach(([a, b, n]) => {
        const [c0, c1] = [pts[a], pts[b]];
        const L = Math.hypot(c1.x - c0.x, c1.y - c0.y) || 1;
        const nx: XY = [-(c1.y - c0.y) / L, (c1.x - c0.x) / L];
        const w = (n === 1 ? 10 : 6) * bead;
        const lanes = n === 1 ? [0] : n === 2 ? [-5, 5] : [-8, 0, 8];
        items.push({z: (c0.z + c1.z) / 2 - 0.05, s: lanes.map((d) => d * bead).flatMap((d) => [ln(c0.x + nx[0] * d, c0.y + nx[1] * d, c1.x + nx[0] * d, c1.y + nx[1] * d, {stroke: '#7A746A', w}), ln(c0.x + nx[0] * (d - w * 0.18), c0.y + nx[1] * (d - w * 0.18), c1.x + nx[0] * (d - w * 0.18), c1.y + nx[1] * (d - w * 0.18), {stroke: '#D6D1C6', w: w * 0.35})])});
      });
      m.atoms.forEach((a, i) => {
        const c = pts[i];
        const {r} = bulk[i];
        items.push({z: c.z, s: [...(i === at0 && all.length > 1 ? [{t: 'circle', cx: c.x, cy: c.y, r: r + 5, stroke: C.orange, w: 2.6} as Shape] : []), ...ball(c.x, c.y, r, TONE[a.el][0]), ...(inSight(i, bulk) ? [txt(c.x, c.y + 5 * bead, a.el, {size: Math.max(11, 15 * bead), bold: true, fill: a.el === 'H' ? C.ink : '#FFFFFF', halo: false})] : [])]});
      });
      if (p.lone === 1) S.lone.forEach(({i, v}) => {
        const c = pts[i];
        const e = put([S.at[i][0] + v[0] * 0.6, S.at[i][1] + v[1] * 0.6, S.at[i][2] + v[2] * 0.6]);
        const g = Math.atan2(e.y - c.y, e.x - c.x);
        const l = Math.hypot(e.x - c.x, e.y - c.y);
        const side = (z: number) => `${c.x + Math.cos(g + z) * l * 0.95} ${c.y + Math.sin(g + z) * l * 0.95}`;
        const far = `${c.x + Math.cos(g) * l * 1.28} ${c.y + Math.sin(g) * l * 1.28}`;
        items.push({z: (c.z + e.z) / 2 + (e.z > c.z ? 0.01 : -0.01), s: [{t: 'path', d: `M${c.x} ${c.y} C${side(-0.62)} ${far} ${far} C${far} ${side(0.62)} ${c.x} ${c.y} Z`, fill: '#8FB4F0', stroke: '#2459C9', w: 1.2, o: 0.55}, ...[-5, 5].map((d) => d * bead).flatMap((d) => ball(e.x - Math.sin(g) * d, e.y + Math.cos(g) * d, 4 * bead, '#2459C9'))]});
      });
      items.sort((a, b) => a.z - b.z).forEach((v) => out.push(...v.s));
      // cung góc giữa hai liên kết đầu của nguyên tử đang xem
      const near = around(m, at0).map((v) => S.at[v.to]);
      if (near.length > 1) {
        const o = S.at[at0];
        const unit = (v: V3): V3 => { const d: V3 = [v[0] - o[0], v[1] - o[1], v[2] - o[2]]; const l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };
        const U = near.map(unit);
        const deg = (a: V3, b: V3) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
        const want = rad(shapeAt(at0).angles[0]);
        const pair = U.flatMap((a, i) => U.slice(i + 1).map((b) => [a, b] as const)).sort((a, b) => Math.abs(deg(...a) - want) - Math.abs(deg(...b) - want))[0];
        const w = deg(...pair);
        if (w < 3.1) {
          const arc = Array.from({length: 17}, (_, i): XY => {
            const [a, b] = [Math.sin((1 - i / 16) * w) / Math.sin(w), Math.sin((i / 16) * w) / Math.sin(w)];
            const e = put([o[0] + (pair[0][0] * a + pair[1][0] * b) * 0.5, o[1] + (pair[0][1] * a + pair[1][1] * b) * 0.5, o[2] + (pair[0][2] * a + pair[1][2] * b) * 0.5]);
            return [e.x, e.y];
          });
          out.push(poly(arc, {stroke: C.orange, w: 2.6, close: false}));
        }
        // số đo đứng yên dưới mô hình: phân tử xoay thì chữ không đè lên nguyên tử
        out.push(txt(474, 374, `Góc giữa hai liên kết: ${f1((w * 180) / Math.PI)}°`, {size: 14, bold: true, fill: '#8A4B0E'}));
      }
      out.push(txt(W / 2, H - 18, q ? title : `${title}${nameOf(m) ? ', ' : ': '}phân tử ${dipole ? 'phân cực' : 'không phân cực'}`, {size: 17, bold: true, fill: '#1F7A4D'}));
      if (fig.guess) out.push(txt(158, 350, 'Chưa đọc rõ chữ, đang đoán theo số liên kết', {size: 12, bold: true, fill: '#B45309'}));
      return out;
    },
    readouts: [
      {label: 'Công thức phân tử', value: () => title},
      ...all.slice(0, 4).map((i) => ({label: `Quanh ${tag(i)}`, value: () => `${around(m, i).length} nguyên tử, ${loneOf(m, i)} cặp electron riêng, ${sharp(i)}`})),
      {label: 'Tổng số cặp electron dùng chung', value: () => String(m.bonds.reduce((a, b) => a + b[2], 0))},
      ...(q ? [{label: 'Điện tích của ion', value: () => sign(q)}] : []),
    ],
    tell: (_p, _t, s) => {
      const i = Number(s.at ?? root);
      const near = around(m, i);
      const who = tag(i).replace(m.atoms[i].el, EL_NAME[m.atoms[i].el]);
      return `${shapeTell(who, near.map((v) => m.atoms[v.to].el), near.map((v) => v.n), loneOf(m, i), shapeAt(i))} ${q ? `Cả nhóm nguyên tử mang điện tích ${Math.abs(q)} ${q > 0 ? 'dương' : 'âm'}.` : polarTell(dipole, m.atoms.length === 2)}`;
    },
    grip: {key: 'rot', name: 'phân tử', at: (p) => [474 + p.rot * 0.9, 194], show: () => [474, 194]},
    tryIt: all.length > 1 ? 'Chọn từng nguyên tử trung tâm và so hình dạng quanh nó.' : 'Cầm phân tử xoay, đếm số nhóm electron quanh nguyên tử trung tâm.',
    see: 'Các nhóm electron quanh một nguyên tử đẩy nhau ra xa nhất. Cặp electron riêng chiếm chỗ nhưng không tính vào hình dạng.',
    note: 'Hình dạng suy ra từ thuyết đẩy cặp electron; góc khi có cặp electron riêng là giá trị thường gặp, có thể lệch vài độ so với số đo.',
  };
}
