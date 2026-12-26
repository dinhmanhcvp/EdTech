/** Quang hệ và đường tia sáng vừa vẽ → mô hình chạy được, mọi góc và khoảng cách tính bằng `light.ts`. */
import {C, dot, f1, f2, gripMark, ln, poly, rad, txt} from '../presets/sceneKit';
import type {P, PresetParam, SceneData, Shape} from '../presets/types';
import {benchRay, images, nOf, passes, placesOf, trace, type Glass, type Image, type Piece, type Plate, type XY} from './light';
import {candle, laser, protractor, support} from './look';
import type {Fig} from './mech';
import {labeler, near, type Spot} from './place';
import {mirrorPts} from './readLight';
import {slider} from './sceneMech';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const W = 640;
const seg = (a: XY, b: XY, col: string, o: {w?: number; dash?: string; o?: number; head?: number} = {}): Shape[] => {
  const {w = 2.4, head = 0.55} = o;
  const m: XY = [a[0] + (b[0] - a[0]) * head, a[1] + (b[1] - a[1]) * head];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [ln(a[0], a[1], b[0], b[1], {stroke: col, w, dash: o.dash, o: o.o}), ...(head && L > 26 && !o.dash ? [ln(a[0], a[1], m[0], m[1], {stroke: col, w, arrow: true, o: o.o})] : [])];
};
/** cắt đoạn từ a theo hướng u tại mép khung */
const toEdge = (a: XY, u: XY, H: number, pad = 10): XY => {
  const k = [u[0] > 1e-9 ? (W - pad - a[0]) / u[0] : u[0] < -1e-9 ? (pad - a[0]) / u[0] : Infinity, u[1] > 1e-9 ? (H - 34 - a[1]) / u[1] : u[1] < -1e-9 ? (pad - a[1]) / u[1] : Infinity];
  const t = Math.max(0, Math.min(...k));
  return [a[0] + u[0] * t, a[1] + u[1] * t];
};
/** đoạn thẳng cắt gọn trong khung, không chạm dòng chữ phía dưới */
const clip = (a: XY, b: XY, H: number): [XY, XY] | null => {
  const inn = (v: XY) => v[0] >= 8 && v[0] <= W - 8 && v[1] >= 8 && v[1] <= H - 34;
  const from = (u: XY, v: XY) => toEdge(u, [v[0] - u[0], v[1] - u[1]], H);
  return inn(a) ? [a, inn(b) ? b : from(a, b)] : inn(b) ? [from(b, a), b] : null;
};

// ------------------------------------------------------------------ quang hệ trên trục
const nameOf = (g: Piece[], i: number) => {
  const same = g.filter((q) => q.t === g[i].t).length;
  const k = g.slice(0, i + 1).filter((q) => q.t === g[i].t).length;
  return `${g[i].t === 'lens' ? 'L' : 'G'}${same > 1 ? SUB[k] : ''}`;
};
const kindOf = (q: Piece) => (q.t === 'lens' ? (q.sign > 0 ? 'thấu kính hội tụ' : 'thấu kính phân kì') : q.sign > 0 ? 'gương cầu lõm' : q.sign < 0 ? 'gương cầu lồi' : 'gương phẳng');

export function benchScene(fig: Fig): SceneData {
  const {pieces: g, side, up, num} = fig as unknown as {pieces: Piece[]; side: 1 | -1; up: 1 | -1; num: P};
  const H = 400;
  const oy = 196;
  const go = passes(g);
  const n = go.length;
  const sub = (i: number) => (n > 1 ? SUB[i + 1] : '′');
  const real = (q: Image) => q.q > 0;
  const nature = (q: Image, h: number) => {
    if (q.far) return 'ở rất xa (chùm tia ra song song)';
    const k = Math.abs(q.y / h);
    return `${real(q) ? 'thật' : 'ảo'}, ${q.y > 0 ? 'cùng chiều' : 'ngược chiều'} với vật, ${Math.abs(k - 1) < 0.005 ? 'bằng vật' : k > 1 ? `lớn gấp ${f2(k)} lần vật` : `nhỏ bằng ${f2(k)} lần vật`}`;
  };
  // tỉ lệ vẽ không phụ thuộc chỗ đặt nến, để cây nến đi đúng theo tay chứ cả hình không tự co giãn
  const dMax = 10 * Math.ceil(Math.min(100, Math.max(1.5 * num.d, g[0].sign ? 2.4 * num.f1 : 0)) / 10);
  const view = (p: P) => {
    const x = placesOf(g.length, p);
    const S = x[x.length - 1];
    const core = num.d + S;
    const im = images(g, p);
    const rest = images(g, {...p, d: num.d}).filter((q) => !q.far && q.z > -dMax && q.z < S + 1.2 * core);
    // gương lõm: chừa chỗ sau gương cho ảnh ảo khi nến vào trong tiêu cự
    const [z0, z1] = [-dMax - 0.04 * core, Math.max(S + 0.35 * core, g.length < 2 && g[0].sign > 0 ? 1.3 * p.f1 : 0, ...rest.map((q) => q.z + 0.12 * core))];
    const kx = (W - 60) / (z1 - z0);
    const ky = Math.max(30 / num.h, Math.min(60 / num.h, 120 / Math.max(num.h, ...rest.map((q) => Math.abs(q.y)))));
    const X = (z: number) => (side > 0 ? 30 + (z - z0) * kx : W - 30 - (z - z0) * kx);
    const Y = (y: number) => oy - up * y * ky;
    const seen = im.filter((q) => !q.far && X(q.z) > 24 && X(q.z) < W - 24 && Math.abs(q.y * ky) < 158);
    return {x, im, seen, X, Y, ky};
  };
  const COL = ['#0E7490', C.purple, '#B45309', C.green, '#9D174D', '#1D4ED8', '#4D7C0F'];
  const sum = (p: P) => {
    const q = images(g, p)[n - 1];
    return q.far ? 'Ảnh cuối ở rất xa: chùm tia ra khỏi hệ song song' : `Ảnh cuối ${nature(q, p.h)}`;
  };
  const sliders: PresetParam[] = [
    slider('d', `Khoảng cách từ vật tới ${nameOf(g, 0)}`, 'cm', Math.ceil(dMax / 25), dMax, 1, num.d),
    ...g.flatMap((q, i) => [...(i ? [slider(`a${i}`, `Khoảng cách ${nameOf(g, i - 1)}${nameOf(g, i)}`, 'cm', Math.ceil(num[`a${i}`] / 8), Math.ceil(2.2 * num[`a${i}`]), 1, num[`a${i}`])] : []), ...(q.sign ? [slider(`f${i + 1}`, `Tiêu cự ${nameOf(g, i)} (${kindOf(q)})`, 'cm', Math.ceil(num[`f${i + 1}`] / 4), 4 * Math.ceil(num[`f${i + 1}`]), 1, num[`f${i + 1}`])] : [])]),
    slider('h', 'Chiều cao vật AB', 'cm', Math.ceil(num.h) / 2, 2 * num.h, 0.5, num.h),
  ];
  return {
    viewBox: [W, H],
    sliders,
    toggles: n > 1 ? [{key: 'mid', label: 'Hiện ảnh trung gian', value: true}] : [],
    time: {max: 20, loop: true, autoplay: true, label: 'Ngọn nến', unit: 's'},
    draw: (p, t) => {
      const {x, im, seen, X, Y, ky} = view(p);
      const out: Shape[] = [ln(12, oy, W - 12, oy, {stroke: C.grey, w: 1.6})];
      const lab = labeler(W, H);
      lab.block(0, H - 30, W, H);
      const focus: [number, string][] = [];
      // kính, gương
      g.forEach((q, i) => {
        const cx = X(x[i]);
        const hh = 142;
        const {sign} = q;
        if (q.t === 'lens') {
          const [m, e] = sign > 0 ? [13, 1.5] : [4, 11];
          const c = 2 * m - e;
          out.push({t: 'path', d: `M${cx - e} ${oy - hh} Q${cx - c} ${oy} ${cx - e} ${oy + hh} L${cx + e} ${oy + hh} Q${cx + c} ${oy} ${cx + e} ${oy - hh} Z`, fill: '#9CCBEA', grad: ['#6FA9D2', '#D8EEFA', '#8FC3E4'], gdir: 'h', stroke: '#3F7CA8', w: 1.8, o: 0.72}, ln(cx, oy - hh, cx, oy + hh, {stroke: '#3F7CA8', w: 1, dash: '4 5', o: 0.7}));
        } else {
          const face = mirrorPts({x: cx, y: oy}, 2 * hh, side, sign * 0.45).map((v): XY => [v.x, v.y]);
          const back = [...face].reverse().map(([a, b]): XY => [a + side * 9, b]);
          out.push(poly([...face, ...back], {fill: '#7D8896', stroke: '#4B5563', w: 1.2, close: true}), poly(face, {stroke: '#DCEBF5', w: 3.4, close: false}));
          for (let k = 1; k < 24; k += 2) out.push(ln(face[k][0] + side * 9, face[k][1], face[k][0] + side * 18, face[k][1] - 7, {stroke: C.grey, w: 1.2}));
        }
        lab.block(cx - 14, oy - hh, cx + 14 + (q.t === 'mirror' ? 8 : 0), oy + hh);
        out.push(lab.put(nameOf(g, i), [[cx, oy - hh - 9], [cx - 7, oy - hh - 9, 'end'], [cx + 7, oy - hh - 9, 'start'], [cx + 24, oy - hh - 9, 'start']], {size: 15, fill: '#24597F'}));
        if (!sign) return;
        const spots: [number, string][] = q.t === 'lens' ? [[-1, 'F'], [1, 'F′']] : [[-sign, 'F']];
        for (const [s, name] of spots) {
          const fx = X(x[i] + s * p[`f${i + 1}`]);
          if (fx < 16 || fx > W - 16) continue;
          out.push(dot(fx, oy, 4, C.orange));
          focus.push([fx, `${name}${g.length > 1 ? SUB[i + 1] : ''}`]);
        }
      });
      // hai tia từ ngọn vật: thường là tia song song trục và tia qua quang tâm kính đầu
      const A: XY = [X(-p.d), oy];
      const B: XY = [X(-p.d), Y(p.h)];
      const last = im[n - 1];
      // tia nào chạm quá mép kính thì ngả vào cho vừa lọt cả hệ (độ cao ở mỗi kính là hàm bậc nhất của độ dốc)
      const [y0, y1] = [benchRay(g, p, 0).pts.slice(1), benchRay(g, p, 1).pts.slice(1)];
      const lim = y0.map(([, a], i) => [-136, 136].map((v) => (v / ky - a) / (y1[i][1] - a || 1e-9)).sort((a1, b1) => a1 - b1));
      const [lo, hi] = [Math.max(...lim.map((v) => v[0])), Math.min(...lim.map((v) => v[1]))];
      const fit = [0, -p.h / p.d].map((k) => (lo < hi ? Math.max(lo, Math.min(hi, k)) : k));
      if (fit[0] === fit[1]) [fit[0], fit[1]] = [hi, lo];
      for (const [k, col] of [[fit[0], C.red], [fit[1], C.green]] as const) {
        const r = benchRay(g, p, k);
        const q = r.pts.map(([z, y]): XY => [X(z), Y(y)]);
        // tia chạm quá mép kính: vẽ nối dài mặt kính để thấy chỗ tia đổi hướng
        for (const [cx, cy] of q.slice(1)) if (Math.abs(cy - oy) > 142) out.push(ln(cx, oy + Math.sign(cy - oy) * 142, cx, Math.max(8, Math.min(H - 34, cy)), {stroke: '#3F7CA8', w: 1.2, dash: '4 5', o: 0.6}));
        const path = (a: XY, b: XY) => {
          const c = clip(a, b, H);
          if (!c) return;
          out.push(...seg(c[0], c[1], col));
          lab.line(c[0], c[1]);
        };
        for (let i = 1; i < q.length; i++) path(q[i - 1], q[i]);
        const e = q[q.length - 1];
        const z = r.pts[r.pts.length - 1];
        const to: XY = [X(z[0] + r.dir), Y(z[1] + r.slope)];
        const u: XY = [(to[0] - e[0]) * 900, (to[1] - e[1]) * 900];
        path(e, [e[0] + u[0], e[1] + u[1]]);
        if (!last.far && !real(last) && seen.includes(last)) out.push(ln(e[0], e[1], X(last.z), Y(last.y), {stroke: col, w: 1.4, dash: '5 5', o: 0.7}));
      }
      // đầu ngọn lửa ghi phía ngoài, chân nến ghi phía bên kia trục chính
      const tag = (px: number, py: number, foot: string, tip: string, fill: string): Shape[] => {
        lab.block(px - 11, oy, px + 11, py);
        const pick = (y: number, r: number, good: (v: number) => boolean): Spot[] => near(px, y, r).sort((a, b) => Number(good(b[1])) - Number(good(a[1])));
        return [lab.put(tip, pick(py, 8, (v) => v > py === py > oy), {fill, size: 13.5}), lab.put(foot, pick(oy, 11, (v) => v > oy !== py > oy), {fill, size: 13.5})];
      };
      out.push(...candle(A[0], A[1], B[1], 1, t), ...tag(A[0], B[1], 'A', 'B', C.ink));
      im.forEach((q, i) => {
        if (q.far || !seen.includes(q) || (i < n - 1 && !p.mid)) return;
        const [ix, iy] = [X(q.z), Y(q.y)];
        const col = i === n - 1 ? C.purple : COL[0];
        // ảnh của kính trước nằm sau kính tiếp theo: chỉ là vật ảo, vẽ mờ
        const ghost = !real(q) || (i < n - 1 && im[i + 1].d < 0);
        out.push(...candle(ix, oy, iy, i === n - 1 ? (ghost ? 0.45 : 0.82) : 0.3, t));
        if (ghost) out.push({t: 'rect', x: ix - 14, y: Math.min(oy, iy) - 5, w: 28, h: Math.abs(iy - oy) + 10, stroke: col, sw: 1.4, rx: 5, o: 0.6});
        // ảnh thật cuối cùng hứng được trên màn
        if (i === n - 1 && !ghost) out.push({t: 'rect', x: ix + im[i].s * side * 12 - 2.5, y: Math.min(oy, iy) - 10, w: 5, h: Math.abs(iy - oy) + 20, fill: '#FBF9F4', stroke: '#8E99A8', sw: 1.2});
        out.push(...tag(ix, iy, `A${sub(i)}`, `B${sub(i)}`, col));
      });
      for (const [fx, name] of focus) out.push(lab.put(name, near(fx, oy, 11), {size: 12.5, fill: C.orange}));
      const s = sum(p);
      out.push(txt(W / 2, H - 12, `${s}${!last.far && !seen.includes(last) ? ' (nằm ngoài khung)' : ''}`, {size: 14, bold: true, fill: C.purple, halo: true}), gripMark(A[0], (oy + B[1]) / 2));
      return out;
    },
    readouts: [
      ...go.map((i, k) => ({
        label: n > 1 ? `Lần ${k + 1}, qua ${nameOf(g, i)}` : `Ảnh qua ${kindOf(g[i])}`,
        value: (p: P) => {
          const q = images(g, p)[k];
          // ảnh trước ở vô cực: phần tử này đón chùm tia song song
          const from = k && images(g, p)[k - 1].far ? 'chùm tia tới song song' : `vật cách ${f2(Math.abs(q.d))} cm${q.d < 0 ? ' (vật ảo)' : ''}`;
          return `${from}, ảnh ${q.far ? 'ở rất xa' : `${real(q) ? 'thật' : 'ảo'} cách ${f2(Math.abs(q.q))} cm`}`;
        },
      })),
      {label: 'Số phóng đại của cả hệ', value: (p: P) => { const q = images(g, p)[n - 1]; return q.far ? 'không xác định, ảnh ở rất xa' : `${f2(q.y / p.h)}`; }},
      {label: 'Chiều cao ảnh cuối', value: (p: P) => { const q = images(g, p)[n - 1]; return q.far ? 'không xác định, ảnh ở rất xa' : `${f2(Math.abs(q.y))} cm`; }},
      {label: 'Tính chất ảnh cuối', value: (p: P) => nature(images(g, p)[n - 1], p.h)},
    ],
    tell: (p) => {
      const im = images(g, p);
      const [a, z] = [im[0], im[n - 1]];
      const who = (k: number) => `${g[go[k]].t === 'lens' ? 'kính' : 'gương'}${g.length > 1 ? ` ${nameOf(g, go[k])}` : ''}`;
      const cap = (v: string) => v[0].toUpperCase() + v.slice(1);
      const big = Math.abs(z.y / p.h);
      const size = Math.abs(big - 1) < 0.02 ? 'bằng' : big > 1 ? 'to hơn' : 'nhỏ hơn';
      if (n === 1) {
        if (!g[0].sign) return 'Gương phẳng cho ảnh ảo cùng chiều, to bằng cây nến và ở sâu sau gương đúng bằng khoảng nến cách gương. Nến lùi ra thì ảnh cũng lùi vào sâu thêm.';
        if (g[0].sign < 0) return 'Mặt gương phồng ra phía cây nến nên tia sáng bật ra xòe rộng. Vì thế ảnh ảo ở sau gương, cùng chiều, nhỏ hơn vật, và nhìn được một vùng rất rộng.';
        if (z.far) return 'Cây nến ở đúng tiêu điểm: lòng gương hắt ánh sáng ra thành chùm song song, như đèn pha, nên không có ảnh ở gần.';
        return z.q < 0 ? 'Cây nến ở sát lòng gương, trong tiêu cự, nên tia bật ra vẫn xòe. Soi vào thấy ảnh ảo sau gương, cùng chiều và to hơn, như gương trang điểm.' : `Lòng gương gom ánh sáng lại phía trước gương thành ảnh thật, lật ngược, ${size} vật. ${big > 1 ? 'Nến càng gần tiêu điểm, ảnh càng to và lùi ra xa.' : 'Nến càng xa, ảnh càng nhỏ và càng về gần tiêu điểm.'}`;
      }
      const first = a.far ? `Tia sáng ra khỏi ${who(0)} chạy song song, ${who(1)} đón như ánh sáng từ rất xa tới.` : im[1].d < 0 ? `${cap(who(0))} đang gom tia lại nhưng chưa kịp thành ảnh thì ${who(1)} đã ${g[go[1]].t === 'lens' ? 'bẻ tiếp' : 'hắt ngược lại'}.` : a.q > 0 ? `${cap(who(0))} gom tia thành ảnh thật nằm trước ${who(1)}, ảnh này thành vật của ${who(1)}.` : `Qua ${who(0)} tia vẫn xòe ra như xuất phát từ ảnh ảo, ảnh ảo ấy là vật của ${who(1)}.`;
      return `${first} ${z.far ? 'Ra khỏi hệ, các tia song song nên không có ảnh ở gần.' : `Sau cùng được ảnh ${z.q > 0 ? 'thật hứng được trên màn' : 'ảo, phải nhìn qua hệ mới thấy'}, ${z.y > 0 ? 'cùng chiều' : 'lật ngược'}, ${size} cây nến.`}`;
    },
    grip: {key: 'd', name: 'cây nến'},
    tryIt: n > 1 ? 'Dời vật rồi theo dõi ảnh qua từng kính: ảnh lần trước chính là vật của lần sau.' : 'Dời vật từ xa lại gần mặt gương và theo dõi ảnh.',
    see: n > 1 ? 'Ảnh tạo bởi phần tử trước nằm quá phần tử sau thì trở thành vật ảo. Số phóng đại của hệ bằng tích các số phóng đại.' : g[0].sign > 0 ? 'Ngoài tiêu cự, gương lõm cho ảnh thật ngược chiều. Trong tiêu cự, ảnh ảo lớn hơn vật.' : 'Gương lồi luôn cho ảnh ảo, cùng chiều, nhỏ hơn vật.',
    note: 'Tia sáng gần trục chính, kính mỏng. Chiều dọc và chiều ngang có thể vẽ theo hai tỉ lệ khác nhau.',
  };
}

// ------------------------------------------------------------------ tia qua khối trong suốt, gương
const SPECTRUM: [number, string][] = [[0.68, '#E11D2A'], [0.62, '#F07A13'], [0.58, '#E3B505'], [0.53, '#2E9E44'], [0.49, '#1593C4'], [0.45, '#2B4FD0'], [0.41, '#7A2BC2']];
const between = (a: XY, b: XY) => (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * 180) / Math.PI;

export function pathScene(raw: Fig): SceneData {
  const fig = raw as unknown as {num: P; glass: Glass[]; plates: Plate[]; shape: string[]; at: XY; n: XY; side: 1 | -1; R: number; top?: number; move?: number; far?: number; px?: number; hinge?: XY; turn?: number};
  const {num, shape} = fig;
  const H = 410;
  const pivotIn = shape[0] === 'half' && fig.glass.some((g) => g.arc && Math.hypot(g.arc.c[0] - fig.at[0], g.arc.c[1] - fig.at[1]) < 1);
  // đưa hình vẽ vào khung, chừa chỗ cho đèn và tia ló
  const body = [...fig.glass.flatMap((g) => g.pts), ...fig.plates.flatMap((m) => [m.a, m.b])];
  const box = (q: XY[]) => [Math.min(...q.map((v) => v[0])), Math.min(...q.map((v) => v[1])), Math.max(...q.map((v) => v[0])), Math.max(...q.map((v) => v[1]))];
  const [x0, y0, x1, y1] = box(body);
  const k = Math.min(400 / (x1 - x0 || 1), (fig.glass.length ? 215 : 255) / (y1 - y0 || 1));
  const put = ([x, y]: XY): XY => [W / 2 + (x - (x0 + x1) / 2) * k, 196 + (y - (y0 + y1) / 2) * k];
  const glass0 = fig.glass.map((g): Glass => ({pts: g.pts.map(put), ...(g.arc ? {arc: {c: put(g.arc.c), r: g.arc.r * k}} : {})}));
  const plates0 = fig.plates.map((m): Plate => ({a: put(m.a), b: put(m.b), n: m.n}));
  const at0 = put(fig.at);
  const nn = fig.n;
  const tt: XY = [-nn[1], nn[0]];
  const tri = num.A !== undefined;
  // chỗ chạm nhích về phía đỉnh để tia vuông góc không đâm đúng cạnh đối diện của lăng kính
  const at: XY = tri ? ((o) => [at0[0] + (o[0] - at0[0]) * 0.06, at0[1] + (o[1] - at0[1]) * 0.06] as XY)(glass0[0].pts[fig.top!]) : at0;
  const slab = num.e !== undefined;
  const cm = slab ? ((fig.px ?? 100) * k) / num.e : 1;

  const built = (p: P): {glass: Glass[]; plates: Plate[]} => {
    let glass = glass0;
    let plates = plates0;
    if (tri) {
      const g = glass0[0].pts;
      const [o, m] = [g[fig.top!], g[fig.move!]];
      const other = g[3 - fig.top! - fig.move!];
      const base = Math.atan2(other[1] - o[1], other[0] - o[0]);
      const turn = Math.sign((other[0] - o[0]) * (m[1] - o[1]) - (other[1] - o[1]) * (m[0] - o[0])) || 1;
      const r = Math.hypot(m[0] - o[0], m[1] - o[1]);
      const a = base + turn * rad(p.A);
      glass = [{pts: g.map((q, i): XY => (i === fig.move ? [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)] : q))}];
    } else if (slab) {
      const g = glass0[0].pts;
      const j = fig.far!;
      // mặt ra dời song song theo pháp tuyến
      const s = p.e * cm;
      const now = Math.abs((g[j][0] + g[(j + 1) % 4][0]) / 2 * nn[0] + ((g[j][1] + g[(j + 1) % 4][1]) / 2) * nn[1] - at[0] * nn[0] - at[1] * nn[1]);
      glass = [{pts: g.map((q, i): XY => (i === j || i === (j + 1) % 4 ? [q[0] - nn[0] * (s - now), q[1] - nn[1] * (s - now)] : q))}];
    }
    if (fig.turn !== undefined) {
      const o = put(fig.hinge!);
      const m = plates0[fig.turn];
      const w = plates0[1 - fig.turn];
      const end = Math.hypot(w.a[0] - o[0], w.a[1] - o[1]) > Math.hypot(w.b[0] - o[0], w.b[1] - o[1]) ? w.a : w.b;
      const tip = Math.hypot(m.a[0] - o[0], m.a[1] - o[1]) > Math.hypot(m.b[0] - o[0], m.b[1] - o[1]) ? m.a : m.b;
      const base = Math.atan2(end[1] - o[1], end[0] - o[0]);
      const turn = Math.sign((end[0] - o[0]) * w.n[1] - (end[1] - o[1]) * w.n[0]) || 1;
      const a = base + turn * rad(p.al);
      const r = Math.hypot(tip[0] - o[0], tip[1] - o[1]);
      const b: XY = [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)];
      plates = plates0.map((q, i) => (i === fig.turn ? {a: o, b, n: [turn * Math.sin(a), -turn * Math.cos(a)]} : q));
    }
    return {glass, plates};
  };
  const source = (p: P): XY => {
    const a = rad(p.i);
    const u: XY = [nn[0] * Math.cos(a) + tt[0] * fig.side * Math.sin(a), nn[1] * Math.cos(a) + tt[1] * fig.side * Math.sin(a)];
    let r = Math.max(120, fig.R * k);
    // đèn luôn nằm trong khung
    while (r > 60 && (at[0] + u[0] * r < 46 || at[0] + u[0] * r > W - 46 || at[1] + u[1] * r < 40 || at[1] + u[1] * r > H - 70)) r -= 4;
    return [at[0] + u[0] * r, at[1] + u[1] * r];
  };
  const run = (p: P, n = p.n ?? 1) => {
    const s = source(p);
    const {glass, plates} = built(p);
    const L = Math.hypot(at[0] - s[0], at[1] - s[1]);
    const u: XY = [(at[0] - s[0]) / L, (at[1] - s[1]) / L];
    return {s, u, glass, plates, ...trace(glass, plates, s, u, n)};
  };
  const turnOf = (p: P) => {
    const q = run(p);
    return between(q.u, q.dir);
  };
  /** góc lệch cực tiểu của lăng kính; null khi không tia nào ló được */
  const least = (p: P) => {
    const s = p.n * Math.sin(rad(p.A) / 2);
    return s < 1 ? (2 * Math.asin(s) * 180) / Math.PI - p.A : null;
  };
  /** góc chiết quang, góc giữa hai gương: chỉ cho những giá trị còn nằm gọn trong khung */
  const range = (key: 'A' | 'al', lo: number, hi: number): [number, number] => {
    const ok = (v: number) => {
      const b = built({...num, [key]: v});
      return [...b.glass.flatMap((g) => g.pts), ...b.plates.flatMap((m) => [m.a, m.b])].every(([x, y]) => x > 14 && x < W - 14 && y > 14 && y < H - 44);
    };
    let [a, b] = [num[key], num[key]];
    while (a > lo && ok(a - 1)) a--;
    while (b < hi && ok(b + 1)) b++;
    return [a, b];
  };
  /** tia ló có ngả từ phía đỉnh về phía đáy không */
  const toBase = (p: P) => {
    const q = run(p);
    const [o, a, b] = [0, 1, 2].map((j) => q.glass[0].pts[(fig.top! + j) % 3]);
    return (q.dir[0] - q.u[0]) * ((a[0] + b[0]) / 2 - o[0]) + (q.dir[1] - q.u[1]) * ((a[1] + b[1]) / 2 - o[1]) > 0;
  };
  const kindName = (q: ReturnType<typeof run>['hits'][number]) => (q.kind === 'mirror' ? 'phản xạ trên gương' : q.kind === 'total' ? 'phản xạ toàn phần' : 'khúc xạ');
  const say = (p: P) => {
    const q = run(p);
    const total = q.hits.filter((h) => h.kind === 'total').length;
    const mirrors = q.hits.filter((h) => h.kind === 'mirror').length;
    if (!fig.glass.length) return `Tia phản xạ ${mirrors} lần rồi ${q.blocked ? 'bị lưng gương chặn' : 'đi ra ngoài'}`;
    if (q.hits.length >= 14) return 'Tia bị nhốt trong khối trong suốt vì phản xạ toàn phần liên tiếp';
    if (total) return `Có ${total} lần phản xạ toàn phần trong khối trong suốt`;
    if (p.n < 1.005) return 'Khối có chiết suất như không khí nên tia đi thẳng';
    if (slab) return p.i < 1 ? 'Tia tới vuông góc nên đi thẳng qua bản' : 'Tia ló song song với tia tới, chỉ bị dời ngang';
    if (tri) return toBase(p) ? 'Tia ló lệch về phía đáy lăng kính' : 'Tia ra khỏi khối ở mặt kề đáy';
    return 'Tia sáng khúc xạ qua từng mặt';
  };
  const [ra, rb] = tri ? range('A', 10, 100) : [0, 0];
  const [la, lb] = num.al !== undefined ? range('al', 20, 170) : [0, 0];
  const most = Math.max(2, Math.min(4, run({...num}).hits.length));
  return {
    viewBox: [W, H],
    sliders: [
      slider('i', pivotIn ? 'Góc tới ở mặt phẳng' : 'Góc tới ở mặt đầu tiên', '°', 0, 85, 1, num.i),
      ...(num.n ? [slider('n', 'Chiết suất của khối', '', 1, 2.5, 0.01, num.n)] : []),
      ...(tri ? [slider('A', 'Góc chiết quang A', '°', ra, rb, 1, num.A)] : []),
      ...(slab ? [slider('e', 'Bề dày e', 'cm', num.e * 0.25, num.e * 1.4, 0.1, num.e)] : []),
      ...(num.al !== undefined ? [slider('al', 'Góc giữa hai gương', '°', la, lb, 1, num.al)] : []),
    ],
    toggles: [...(tri ? [{key: 'white', label: 'Dùng ánh sáng trắng', value: false}] : []), {key: 'nor', label: 'Hiện pháp tuyến và số đo góc', value: true}],
    draw: (p) => {
      const q = run(p);
      const out: Shape[] = [];
      const lab = labeler(W, H);
      lab.block(0, H - 30, W, H);
      q.glass.forEach((g) => out.push(poly(g.pts, {fill: '#BFE0F0', grad: ['#A9D3EA', '#E1F2FB', '#9CCBE6'], stroke: '#3F7CA8', w: 2, close: true, o: 0.72}), poly(g.pts.map(([x, y]): XY => {
        const c = g.pts.reduce((s, v): XY => [s[0] + v[0] / g.pts.length, s[1] + v[1] / g.pts.length], [0, 0] as XY);
        return [c[0] + (x - c[0]) * 0.93, c[1] + (y - c[1]) * 0.93];
      }), {stroke: '#FFFFFF', w: 1.6, close: true, o: 0.65})));
      q.plates.forEach((m) => {
        const side = ((m.b[0] - m.a[0]) * m.n[1] - (m.b[1] - m.a[1]) * m.n[0] > 0 ? 1 : -1) as 1 | -1;
        const b = (v: XY, d: number): XY => [v[0] - m.n[0] * d, v[1] - m.n[1] * d];
        out.push(...support(...b(m.a, 8), ...b(m.b, 8), side), poly([m.a, m.b, b(m.b, 8), b(m.a, 8)], {fill: '#9FB8C8', stroke: '#4F6B80', w: 1.2, close: true}), ln(...m.a, ...m.b, {stroke: '#F3FAFF', w: 2.4}));
      });
      if (p.nor) {
        const first = pivotIn ? {at, n: nn} : q.hits[0];
        if (first) out.push(...protractor(first.at, Math.atan2(first.n[1], first.n[0]), 46));
        q.hits.slice(0, 6).forEach((h) => out.push(ln(h.at[0] - h.n[0] * 52, h.at[1] - h.n[1] * 52, h.at[0] + h.n[0] * 52, h.at[1] + h.n[1] * 52, {stroke: C.grey, w: 1.4, dash: '6 5'})));
      }
      const line = (z: ReturnType<typeof run>, col: string, w: number, from = 0, head = 0.55) => {
        z.hits.forEach((h, j) => j >= from && out.push(...seg(j ? z.hits[j - 1].at : z.s, h.at, col, {w, head})));
        const end = z.blocked || z.hits.length >= 14 ? z.end : toEdge(z.end, z.dir, H);
        out.push(...seg(z.hits.length ? z.hits[z.hits.length - 1].at : z.s, end, col, {w, head}));
        lab.line(z.s, ...z.hits.map((h) => h.at), end);
      };
      if (p.white) {
        out.push(...seg(q.s, q.hits[0]?.at ?? at, '#6B7280', {w: 5, head: 0}), ...seg(q.s, q.hits[0]?.at ?? at, '#FFFFFF', {w: 3.4, head: 0}));
        for (const [um, col] of SPECTRUM) line(run(p, nOf(p.n, um)), col, 2.2, 1, 0);
      } else {
        line(q, C.red, 2.8);
        // tia tới kéo dài để thấy góc lệch, độ dời
        const L = q.hits[0]?.at;
        if (L && (tri || slab) && !q.blocked && turnOf(p) + (slab ? 1 : 0) > 0.5) {
          const e: XY = [L[0] + q.u[0] * 230, L[1] + q.u[1] * 230];
          out.push(ln(L[0], L[1], Math.max(8, Math.min(W - 8, e[0])), Math.max(8, Math.min(H - 34, e[1])), {stroke: C.red, w: 1.3, dash: '4 6', o: 0.55}));
        }
      }
      if (tri) {
        const o = q.glass[0].pts[fig.top!];
        const c = q.glass[0].pts.reduce((s, v): XY => [s[0] + v[0] / 3, s[1] + v[1] / 3], [0, 0] as XY);
        const l = Math.hypot(c[0] - o[0], c[1] - o[1]) || 1;
        const v: XY = [(o[0] - c[0]) / l, (o[1] - c[1]) / l];
        out.push(lab.put(`A = ${f1(p.A)}°`, [[18, 0], [16, 34], [16, -34], [4, 48], [4, -48]].map(([k, z]): Spot => [Math.max(40, Math.min(W - 40, o[0] + v[0] * k - v[1] * z)), Math.max(16, o[1] + v[1] * k + v[0] * z + 4)]), {size: 13.5, fill: C.orange}));
      }
      if (num.al !== undefined) {
        const o = put(fig.hinge!);
        const v: XY = [q.plates[0].n[0] + q.plates[1].n[0], q.plates[0].n[1] + q.plates[1].n[1]];
        const l = Math.hypot(...v) || 1;
        out.push(lab.put(`${f1(p.al)}°`, [42, 30, 56, -26, -40, 74].map((k): Spot => [o[0] + (v[0] / l) * k, o[1] + (v[1] / l) * k + 5]), {size: 13.5, fill: C.orange}));
      }
      // số đo góc: nằm trong góc giữa pháp tuyến và tia, chỗ nào trống nhất
      if (p.nor && q.hits.length <= 5) {
        lab.block(q.s[0] - 20, q.s[1] - 16, q.s[0] + 20, q.s[1] + 16);
        q.hits.forEach((h, j) => {
          const [x, y] = h.at;
          const mark = (to: XY, ax: XY, text: string, col: string) => {
            const L = Math.hypot(to[0] - x, to[1] - y) || 1;
            const [a0, a1] = [Math.atan2(ax[1], ax[0]), Math.atan2(to[1] - y, to[0] - x)];
            const da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
            if (L > 30) out.push(poly(Array.from({length: 9}, (_, z): XY => [x + 28 * Math.cos(a0 + (da * z) / 8), y + 28 * Math.sin(a0 + (da * z) / 8)]), {stroke: col, w: 1.8, close: false}));
            const spots = [0.5, 1.25, 1.6, -0.35, -0.7].flatMap((z) => [50, 66, 84].map((r): Spot => [x + r * Math.cos(a0 + da * z), y + r * Math.sin(a0 + da * z) + 5]));
            out.push(lab.put(text, spots, {size: 12.5, fill: col}));
          };
          if (h.i < 4) return;
          const s = q.hits.length > 1 ? SUB[j + 1] : '';
          mark(j ? q.hits[j - 1].at : q.s, h.n, `i${s} = ${f1(h.i)}°`, C.red);
          if (h.r !== null) mark(q.hits[j + 1]?.at ?? [x + q.dir[0] * 90, y + q.dir[1] * 90], [-h.n[0], -h.n[1]], `r${s} = ${f1(h.r)}°`, C.blue);
        });
      }
      out.push(...laser(q.s, q.hits[0]?.at ?? at, 34), gripMark(q.s[0], q.s[1]), txt(W / 2, H - 12, say(p), {size: 14.5, bold: true, fill: C.purple, halo: true}));
      return out;
    },
    readouts: [
      ...Array.from({length: most}, (_, j) => ({
        label: `Điểm chạm thứ ${j + 1}`,
        value: (p: P) => {
          const h = run(p).hits[j];
          return !h ? 'không có' : `${kindName(h)}, góc tới ${f1(h.i)}°${h.r !== null ? `, góc khúc xạ ${f1(h.r)}°` : `, góc phản xạ ${f1(h.i)}°`}`;
        },
      })),
      ...(tri ? [{label: 'Góc lệch D của tia ló', value: (p: P) => `${f1(turnOf(p))}°`}, {label: 'Góc lệch cực tiểu', value: (p: P) => { const m = least(p); return m === null ? 'không có tia ló qua hai mặt bên' : `${f1(m)}° khi góc tới bằng ${f1((m + p.A) / 2)}°`; }}] : []),
      ...(slab ? [{label: 'Độ dời ngang của tia ló', value: (p: P) => { const a = rad(p.i); const r = Math.asin(Math.sin(a) / p.n); return `${f2((p.e * Math.sin(a - r)) / Math.cos(r))} cm`; }}] : []),
      ...(num.n ? [{label: 'Góc tới hạn khi đi từ khối ra không khí', value: (p: P) => (p.n > 1 ? `${f1((Math.asin(1 / p.n) * 180) / Math.PI)}°` : 'không có')}] : []),
      ...(!fig.glass.length ? [{label: 'Số lần phản xạ', value: (p: P) => `${run(p).hits.length}`}, {label: 'Góc giữa tia tới và tia ra cuối cùng', value: (p: P) => `${f1(turnOf(p))}°`}] : []),
    ],
    tell: (p) => {
      const q = run(p);
      const [a, b] = q.hits;
      const total = q.hits.filter((h) => h.kind === 'total').length;
      if (!a) return 'Tia sáng đi trượt ra ngoài, không chạm vào vật nào nên cứ thẳng một mạch.';
      if (!fig.glass.length) {
        const hit = q.blocked ? 'rồi đập vào lưng gương và tắt ở đó' : 'rồi đi ra ngoài';
        const turns = q.hits.length === 1 ? `Tia sáng chạm gương một lần, bật ra ${hit}.` : `Tia sáng bật qua bật lại giữa các gương ${q.hits.length >= 14 ? 'rất nhiều' : q.hits.length} lần ${hit}.`;
        const back = !q.blocked && q.hits.length === 2 && Math.abs(turnOf(p) - 180) < 0.6;
        return `${turns} ${back ? 'Hai gương vuông góc nên tia ra quay về đúng hướng đã tới, như bóng ném vào góc tường.' : 'Lần nào cũng vậy, tới nghiêng bao nhiêu so với pháp tuyến thì bật ra nghiêng bấy nhiêu.'}`;
      }
      if (p.n < 1.005) return 'Khối này có chiết suất bằng không khí nên tia sáng xuyên thẳng qua, không gãy khúc ở mặt nào.';
      if (pivotIn) {
        const over = b ? b.kind === 'total' : a.kind === 'total';
        const h = [a, b].find((v) => v && !v.item && Math.hypot(v.at[0] - at[0], v.at[1] - at[1]) < 2) ?? a;
        const into = h.r !== null && h.r < h.i;
        return over ? 'Tia sáng đi trong khối tới giữa mặt phẳng quá nghiêng, vượt góc tới hạn. Không tia nào lọt ra, tất cả bật lại vào trong rồi ra ở mặt cong.' : p.i < 1 ? 'Tia sáng tới vuông góc mặt phẳng nên đi thẳng qua khối, không gãy khúc.' : into ? 'Tia sáng xiên vào mặt phẳng, chậm lại nên gãy về gần pháp tuyến. Ra ở mặt cong nó đi dọc bán kính nên không gãy nữa.' : 'Tia sáng đi dọc bán kính nên qua mặt cong không gãy. Ra khỏi mặt phẳng nó chạy nhanh lên nên gãy khúc, choãi ra xa pháp tuyến.';
      }
      const go = a.i < 1 ? 'Tia sáng vào khối vuông góc nên chưa gãy khúc' : 'Tia sáng vào khối thì chậm lại, gãy về gần pháp tuyến';
      if (q.hits.length >= 14) return `${go}. Bên trong, mặt nào nó tới cũng quá nghiêng nên cứ bật qua bật lại, bị nhốt trong khối.`;
      if (total) return `${go}. Bên trong nó gặp mặt kế tiếp quá nghiêng nên bật lại toàn bộ như gặp gương, ${total > 1 ? `${total} lần như thế ` : ''}rồi mới ra ngoài.`;
      if (slab) return a.i < 1 ? `${go}, và cứ thế đi thẳng ra ở mặt kia.` : `${go}. Ra khỏi mặt song song bên kia nó gãy ngược lại đúng bấy nhiêu, nên đi tiếp cùng hướng cũ, chỉ lệch sang bên.`;
      if (!tri) return `${go}. Ra lại không khí nó chạy nhanh lên và gãy ra xa pháp tuyến.`;
      if (p.white) return 'Ánh sáng trắng vào lăng kính thì bị tách ra. Tia tím bị bẻ nhiều nhất, tia đỏ ít nhất, các màu xòe ra như nan quạt ngả về phía đáy.';
      const m = least(p);
      return `${go}; ra khỏi mặt bên kia lại gãy lần nữa, ${toBase(p) ? 'cả hai lần đều ngả về phía đáy' : 'đi ra ở mặt kề đáy'}. ${m !== null && turnOf(p) - m < 0.4 ? 'Lúc này tia đi cân xứng hai bên, lệch ít nhất có thể.' : ''}`.trim();
    },
    grip: {key: 'i', name: 'đèn laser'},
    tryIt: tri ? 'Quay đèn từ góc tới lớn về nhỏ và theo dõi góc lệch D: nó giảm, đứng lại rồi tăng.' : slab ? 'Quay đèn rồi so hướng của tia ló với đường kéo dài của tia tới.' : pivotIn ? 'Tăng dần góc tới cho đến khi tia khúc xạ biến mất.' : fig.glass.length ? 'Quay đèn và đoán xem tia sẽ khúc xạ hay phản xạ ở mặt kế tiếp.' : 'Đổi góc giữa hai gương thành 90° rồi quay đèn.',
    see: tri ? 'Khi góc lệch nhỏ nhất, tia sáng đi đối xứng qua lăng kính. Góc tới nhỏ quá thì tia bị phản xạ toàn phần ở mặt thứ hai.' : slab ? 'Hai mặt song song nên tia ló luôn song song với tia tới. Bản càng dày thì tia dời càng xa.' : fig.glass.length ? 'Chỉ khi đi từ khối ra không khí và góc tới lớn hơn góc tới hạn thì mới có phản xạ toàn phần.' : 'Hai gương vuông góc luôn trả tia sáng về đúng chiều ngược lại.',
    note: `${fig.glass.length ? 'Khối trong suốt đặt trong không khí. Không vẽ phần ánh sáng phản xạ yếu ở mỗi mặt.' : 'Góc tới tính từ pháp tuyến của mặt gương.'}${tri ? ' Ánh sáng trắng: chiết suất tăng từ đỏ tới tím như thủy tinh nặng.' : ''}`,
  };
}
