/** Quang hệ và đường tia sáng vừa vẽ → mô hình chạy được, mọi góc và khoảng cách tính bằng `light.ts`. */
import {C, dot, f1, f2, gripMark, ln, poly, rad, txt} from '../presets/sceneKit';
import type {P, PresetParam, SceneData, Shape} from '../presets/types';
import {benchRay, images, nOf, passes, placesOf, trace, type Glass, type Image, type Piece, type Plate, type XY} from './light';
import {candle, laser, protractor, support} from './look';
import type {Fig} from './mech';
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
  const view = (p: P) => {
    const x = placesOf(g.length, p);
    const im = images(g, p);
    const core = p.d + x[x.length - 1];
    const seen = im.filter((q) => !q.far && q.z > -p.d - 1.1 * core && q.z < x[x.length - 1] + 1.3 * core);
    const zs = [-p.d, ...x, ...seen.map((q) => q.z)];
    const [z0, z1] = [Math.min(...zs) - 0.07 * core, Math.max(...zs, g[g.length - 1].t === 'mirror' ? 0 : x[x.length - 1] + 0.35 * core) + 0.07 * core];
    const kx = (W - 60) / (z1 - z0);
    const rays = [0, -p.h / p.d].flatMap((k) => benchRay(g, p, k).pts.map((q) => Math.abs(q[1])));
    const tall = Math.max(p.h, ...seen.map((q) => Math.abs(q.y)));
    const ky = Math.min(140 / tall, Math.max(26 / p.h, Math.min(kx * 2, 128 / Math.max(tall, ...rays))));
    const X = (z: number) => (side > 0 ? 30 + (z - z0) * kx : W - 30 - (z - z0) * kx);
    return {x, im, seen, X, Y: (y: number) => oy - up * y * ky, kx, ky};
  };
  const COL = ['#0E7490', C.purple, '#B45309', C.green, '#9D174D', '#1D4ED8', '#4D7C0F'];
  const sum = (p: P) => {
    const q = images(g, p)[n - 1];
    return q.far ? 'Ảnh cuối ở rất xa: chùm tia ra khỏi hệ song song' : `Ảnh cuối ${nature(q, p.h)}`;
  };
  const sliders: PresetParam[] = [
    slider('d', `Khoảng cách từ vật tới ${nameOf(g, 0)}`, 'cm', 2, 100, 1, num.d),
    ...g.flatMap((q, i) => [...(i ? [slider(`a${i}`, `Khoảng cách ${nameOf(g, i - 1)}${nameOf(g, i)}`, 'cm', 1, 100, 1, num[`a${i}`])] : []), ...(q.sign ? [slider(`f${i + 1}`, `Tiêu cự ${nameOf(g, i)} (${kindOf(q)})`, 'cm', 2, 80, 1, num[`f${i + 1}`])] : [])]),
    slider('h', 'Chiều cao vật AB', 'cm', 1, 15, 0.5, num.h),
  ];
  return {
    viewBox: [W, H],
    sliders,
    toggles: n > 1 ? [{key: 'mid', label: 'Hiện ảnh trung gian', value: true}] : [],
    time: {max: 20, loop: true, autoplay: true, label: 'Ngọn nến', unit: 's'},
    draw: (p, t) => {
      const {x, im, seen, X, Y} = view(p);
      const out: Shape[] = [ln(12, oy, W - 12, oy, {stroke: C.grey, w: 1.6})];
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
        out.push(txt(cx, oy - hh - 9, nameOf(g, i), {size: 15, bold: true, fill: '#24597F', halo: true}));
        if (!sign) return;
        const spots: [number, string][] = q.t === 'lens' ? [[-1, 'F'], [1, 'F′']] : [[-sign, 'F']];
        for (const [s, name] of spots) {
          const fx = X(x[i] + s * p[`f${i + 1}`]);
          if (fx > 12 && fx < W - 12) out.push(dot(fx, oy, 4, C.orange), txt(fx, oy + (i % 2 ? -10 : 19), `${name}${g.length > 1 ? SUB[i + 1] : ''}`, {size: 12.5, bold: true, fill: C.orange, halo: true}));
        }
      });
      // hai tia từ ngọn vật: song song trục và qua quang tâm kính đầu
      const A: XY = [X(-p.d), oy];
      const B: XY = [X(-p.d), Y(p.h)];
      const last = im[n - 1];
      for (const [k, col] of [[0, C.red], [-p.h / p.d, C.green]] as const) {
        const r = benchRay(g, p, k);
        const q = r.pts.map(([z, y]): XY => [X(z), Y(y)]);
        for (let i = 1; i < q.length; i++) out.push(...seg(q[i - 1], q[i], col));
        const e = q[q.length - 1];
        const z = r.pts[r.pts.length - 1];
        const to: XY = [X(z[0] + r.dir), Y(z[1] + r.slope)];
        const edge = toEdge(e, [to[0] - e[0], to[1] - e[1]], H);
        out.push(...seg(e, edge, col));
        if (!last.far && !real(last) && seen.includes(last)) out.push(ln(e[0], e[1], X(last.z), Y(last.y), {stroke: col, w: 1.4, dash: '5 5', o: 0.7}));
      }
      out.push(...candle(A[0], A[1], B[1], 1, t), txt(A[0], oy + (up > 0 ? 19 : -9), 'A', {size: 14, bold: true, halo: true}), txt(B[0] - side * 11, B[1] + (up > 0 ? -4 : 14), 'B', {size: 14, bold: true, halo: true}));
      im.forEach((q, i) => {
        if (q.far || !seen.includes(q) || (i < n - 1 && !p.mid)) return;
        const [ix, iy] = [X(q.z), Y(q.y)];
        const col = i === n - 1 ? C.purple : COL[0];
        // ảnh của kính trước nằm sau kính tiếp theo: chỉ là vật ảo, vẽ mờ
        const ghost = !real(q) || (i < n - 1 && im[i + 1].d < 0);
        out.push(...candle(ix, oy, iy, i === n - 1 ? (ghost ? 0.45 : 0.82) : 0.3, t));
        if (ghost) out.push({t: 'rect', x: ix - 14, y: Math.min(oy, iy) - 5, w: 28, h: Math.abs(iy - oy) + 10, stroke: col, sw: 1.4, rx: 5, o: 0.6});
        const below = iy > oy ? 1 : -1;
        out.push(txt(ix, oy - below * 9 + (below < 0 ? 10 : 0), `A${sub(i)}`, {size: 13, bold: true, fill: col, halo: true}), txt(ix + side * 13, Math.max(14, Math.min(H - 40, iy + (below > 0 ? 14 : -4))), `B${sub(i)}`, {size: 13, bold: true, fill: col, halo: true}));
      });
      const s = sum(p);
      out.push(txt(W / 2, H - 12, `${s}${!last.far && !seen.includes(last) ? ' (nằm ngoài khung)' : ''}`, {size: 14, bold: true, fill: C.purple, halo: true}), gripMark(A[0], (oy + B[1]) / 2));
      return out;
    },
    readouts: [
      ...go.map((i, k) => ({
        label: n > 1 ? `Lần ${k + 1}, qua ${nameOf(g, i)}` : `Ảnh qua ${kindOf(g[i])}`,
        value: (p: P) => {
          const q = images(g, p)[k];
          return `vật cách ${f2(Math.abs(q.d))} cm${q.d < 0 ? ' (vật ảo)' : ''}, ảnh ${q.far ? 'ở rất xa' : `${real(q) ? 'thật' : 'ảo'} cách ${f2(Math.abs(q.q))} cm`}`;
        },
      })),
      {label: 'Số phóng đại của cả hệ', value: (p: P) => { const q = images(g, p)[n - 1]; return q.far ? 'không xác định, ảnh ở rất xa' : `${f2(q.y / p.h)}`; }},
      {label: 'Chiều cao ảnh cuối', value: (p: P) => { const q = images(g, p)[n - 1]; return q.far ? 'không xác định, ảnh ở rất xa' : `${f2(Math.abs(q.y))} cm`; }},
      {label: 'Tính chất ảnh cuối', value: (p: P) => nature(images(g, p)[n - 1], p.h)},
    ],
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
  const at = put(fig.at);
  const nn = fig.n;
  const tt: XY = [-nn[1], nn[0]];
  const tri = num.A !== undefined;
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
  const kindName = (q: ReturnType<typeof run>['hits'][number]) => (q.kind === 'mirror' ? 'phản xạ trên gương' : q.kind === 'total' ? 'phản xạ toàn phần' : 'khúc xạ');
  const say = (p: P) => {
    const q = run(p);
    const total = q.hits.filter((h) => h.kind === 'total').length;
    const mirrors = q.hits.filter((h) => h.kind === 'mirror').length;
    if (!fig.glass.length) return `Tia phản xạ ${mirrors} lần rồi ${q.blocked ? 'bị lưng gương chặn' : 'đi ra ngoài'}`;
    if (q.hits.length >= 14) return 'Tia bị nhốt trong khối trong suốt vì phản xạ toàn phần liên tiếp';
    if (total) return `Có ${total} lần phản xạ toàn phần trong khối trong suốt`;
    if (slab) return 'Tia ló song song với tia tới, chỉ bị dời ngang';
    if (tri) return 'Tia ló lệch về phía đáy lăng kính';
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
      q.glass.forEach((g) => out.push(poly(g.pts, {fill: '#BFE0F0', stroke: '#3F7CA8', w: 2, close: true, o: 0.72}), poly(g.pts.map(([x, y]): XY => {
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
        const seen = new Map<string, number>();
        q.hits.slice(0, 6).forEach((h, j) => {
          const [x, y] = h.at;
          out.push(ln(x - h.n[0] * 52, y - h.n[1] * 52, x + h.n[0] * 52, y + h.n[1] * 52, {stroke: C.grey, w: 1.4, dash: '6 5'}));
          const before = j ? q.hits[j - 1].at : q.s;
          const after = q.hits[j + 1]?.at ?? [q.end[0] + q.dir[0] * 90, q.end[1] + q.dir[1] * 90];
          const label = (to: XY, ax: XY, text: string, col: string) => {
            const L = Math.hypot(to[0] - x, to[1] - y) || 1;
            const v: XY = [(to[0] - x) / L, (to[1] - y) / L];
            // nhãn đứng ngoài góc, bên kia tia so với pháp tuyến, để không đè lên tia
            const out1 = Math.sign(v[0] * -ax[1] + v[1] * ax[0]) || 1;
            let at2: XY = [x + v[0] * 40 - ax[1] * out1 * 40, y + v[1] * 40 + ax[0] * out1 * 40];
            // hai nhãn sát nhau thì đẩy cái sau xuống một dòng
            const key = () => `${Math.round(at2[0] / 44)},${Math.round(at2[1] / 16)}`;
            for (let z = 0; seen.has(key()) && z < 4; z++) at2 = [at2[0], at2[1] + 16];
            seen.set(key(), 1);
            out.push(txt(Math.max(34, Math.min(W - 34, at2[0])), Math.max(16, Math.min(H - 40, at2[1] + 5)), text, {size: 12.5, bold: true, fill: col, halo: true}));
          };
          const s = q.hits.length > 1 ? SUB[j + 1] : '';
          if (h.i >= 4 && q.hits.length <= 5) {
            label(before, h.n, `i${s} = ${f1(h.i)}°`, C.red);
            if (h.r !== null) label(after as XY, [-h.n[0], -h.n[1]], `r${s} = ${f1(h.r)}°`, C.blue);
          }
        });
      }
      const line = (z: ReturnType<typeof run>, col: string, w: number, from = 0, head = 0.55) => {
        z.hits.forEach((h, j) => j >= from && out.push(...seg(j ? z.hits[j - 1].at : z.s, h.at, col, {w, head})));
        if (!z.blocked && z.hits.length < 14) out.push(...seg(z.end, toEdge(z.end, z.dir, H), col, {w, head}));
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
        out.push(txt(Math.max(40, Math.min(W - 40, o[0] - ((c[0] - o[0]) / l) * 14)), Math.max(15, o[1] - ((c[1] - o[1]) / l) * 14 + 5), `A = ${f1(p.A)}°`, {size: 13.5, bold: true, fill: C.orange, halo: true}));
      }
      if (num.al !== undefined) {
        const o = put(fig.hinge!);
        const v: XY = [q.plates[0].n[0] + q.plates[1].n[0], q.plates[0].n[1] + q.plates[1].n[1]];
        const l = Math.hypot(...v) || 1;
        out.push(txt(o[0] + (v[0] / l) * 42, o[1] + (v[1] / l) * 42 + 5, `${f1(p.al)}°`, {size: 13.5, bold: true, fill: C.orange, halo: true}));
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
    grip: {key: 'i', name: 'đèn laser'},
    tryIt: tri ? 'Quay đèn từ góc tới lớn về nhỏ và theo dõi góc lệch D: nó giảm, đứng lại rồi tăng.' : slab ? 'Quay đèn rồi so hướng của tia ló với đường kéo dài của tia tới.' : pivotIn ? 'Tăng dần góc tới cho đến khi tia khúc xạ biến mất.' : fig.glass.length ? 'Quay đèn và đoán xem tia sẽ khúc xạ hay phản xạ ở mặt kế tiếp.' : 'Đổi góc giữa hai gương thành 90° rồi quay đèn.',
    see: tri ? 'Khi góc lệch nhỏ nhất, tia sáng đi đối xứng qua lăng kính. Góc tới nhỏ quá thì tia bị phản xạ toàn phần ở mặt thứ hai.' : slab ? 'Hai mặt song song nên tia ló luôn song song với tia tới. Bản càng dày thì tia dời càng xa.' : fig.glass.length ? 'Chỉ khi đi từ khối ra không khí và góc tới lớn hơn góc tới hạn thì mới có phản xạ toàn phần.' : 'Hai gương vuông góc luôn trả tia sáng về đúng chiều ngược lại.',
    note: `${fig.glass.length ? 'Khối trong suốt đặt trong không khí. Không vẽ phần ánh sáng phản xạ yếu ở mỗi mặt.' : 'Góc tới tính từ pháp tuyến của mặt gương.'}${tri ? ' Ánh sáng trắng: chiết suất tăng từ đỏ tới tím như thủy tinh nặng.' : ''}`,
  };
}
