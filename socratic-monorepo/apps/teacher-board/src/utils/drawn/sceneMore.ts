/** Cảnh cho các hình đọc thêm: kéo vật trên mặt ngang, ném vật, pin điện hóa, công thức Lewis; và các bài sẵn có mượn theo số liệu của hình. */
import {PRESETS, withNumbers} from '../presets';
import {C, WOOD, beaker, cylH, f1, f2, f3, gripMark, groundShadow, ln, miniGraph, poly, rad, shadeHex, txt, wheel, kg} from '../presets/sceneKit';
import {CALC} from '../problem/veil';
import type {P, S, SceneData, Shape} from '../presets/types';
import {forceLayer} from './labels';
import {BLUE, ball, body, box3, support, type XY} from './look';
import type {Fig} from './mech';
import {G, W, marble, pace, slider, times} from './sceneMech';
import {EL_NAME, inSight, polarTell, shapeTell} from './vsepr';

/** bài sẵn có, mở đúng số liệu (và phương án) của hình vừa vẽ */
export const borrow = (id: string, pick: S = {}) => (fig: Fig): SceneData => {
  const d = PRESETS[id].data as SceneData;
  return {...withNumbers(d, {...fig.num, ...pick, ...(fig.pick as S | undefined)}), flat: true};
};

// ------------------------------------------------------------------ kéo vật trên mặt ngang
type Pulled = 'box' | 'cart' | 'ball';
/** `ball`: bi đặc kéo ở tâm, ma sát nghỉ làm nó quay (2/7 lực kéo) cho tới khi vượt μN */
export const pushed = (p: P, what: Pulled = 'box') => {
  // lực kéo chếch lên góc `ang`: phần đứng đỡ bớt vật, phần ngang mới kéo vật đi
  const al = rad(p.ang ?? 0);
  const N = Math.max(0, p.m * G - p.F * Math.sin(al));
  const Fx = p.F * Math.cos(al);
  const top = p.mu * N;
  // phần đứng của lực kéo lớn hơn trọng lực: vật rời sàn, không còn là bài kéo trượt
  const lift = p.F * Math.sin(al) > p.m * G + 1e-9;
  if (lift) return {N, top, lift, moves: false, slip: false, fms: 0, a: 0};
  if (what === 'ball' && (2 / 7) * p.F <= top + 1e-9) return {N, top, moves: p.F > 0, slip: false, fms: (2 / 7) * p.F, a: ((5 / 7) * p.F) / p.m};
  const moves = Fx > top + 1e-9;
  return {N, top, moves, slip: moves, fms: moves ? top : Fx, a: moves ? (Fx - top) / p.m : 0};
};
export function pushScene(fig: Fig): SceneData {
  const dir = fig.dir as 1 | -1;
  const what = (fig.body ?? 'box') as Pulled;
  const [cart, round] = [what === 'cart', what === 'ball'];
  const [It, it, go] = cart ? ['Xe', 'xe', 'lăn'] : round ? ['Bi', 'bi', 'lăn'] : ['Vật', 'vật', 'trượt'];
  // ma sát lăn nhỏ và gần như không đổi: đồ thị của nó không cho thấy gì nên xe không vẽ
  const H = cart ? 326 : 416;
  const [ROOM, PX] = [4, 56];
  const left = cart ? 146 : 136; // xe dài hơn khối gỗ, chừa chỗ cho mũi tên ma sát phía sau
  const [y, x0] = [218, dir > 0 ? left : W - left];
  const run = (p: P, t: number) => {
    const q = pushed(p, what);
    const end = q.a > 0 ? Math.sqrt((2 * ROOM) / q.a) : Infinity;
    const tt = Math.min(t, end);
    // bi trượt thì vòng quay không theo kịp quãng đường
    const spun = 0.5 * (round && q.slip ? Math.min(q.a, (2.5 * q.top) / p.m) : q.a) * tt * tt;
    return {...q, spun, x: 0.5 * q.a * tt * tt, v: q.a * tt, done: t >= end};
  };
  const size = (m: number) => 44 + 16 * Math.cbrt(m);
  const half = (m: number) => size(m) * (cart ? 0.62 : 0.5);
  const Fs = slider('F', 'Lực kéo F', 'N', 0, Math.max(30, 3 * fig.num.F), 0.5, fig.num.F);
  const slant = fig.num.ang !== undefined && !round;
  const reach = (p: P) => 48 + 38 * (p.F / Fs.max);
  const hand = (p: P, x: number): XY => [x + dir * (half(p.m) + reach(p) * Math.cos(rad(p.ang ?? 0))), y - size(p.m) / 2 - reach(p) * Math.sin(rad(p.ang ?? 0))];
  return {
    viewBox: [W, H],
    ...(cart ? {theory: 'DRAWN_PUSH_CART'} : round ? {theory: 'DRAWN_PUSH_BALL'} : {}),
    sliders: [Fs, slider('m', `Khối lượng ${it}`, 'kg', 0.5, 20, 0.5, fig.num.m), ...(slant ? [slider('ang', 'Góc của lực kéo với phương ngang', '°', 0, 80, 5, fig.num.ang)] : []), cart ? slider('mu', 'Hệ số ma sát lăn μ', '', 0, 0.2, 0.01, fig.num.mu) : slider('mu', 'Hệ số ma sát μ', '', 0, 0.8, 0.05, fig.num.mu)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}],
    time: {max: 4, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const q = run(p, t);
      const s = size(p.m);
      const r = s * 0.2; // bánh xe
      const low = cart ? r * 1.25 : 0; // thùng xe nằm cao hơn mặt sàn
      const x = x0 + dir * q.x * PX;
      const cy = y - s / 2;
      const h = hand(p, x);
      const out: Shape[] = [...support(20, y, W - 20, y, -1), ...groundShadow(x, y, s * 0.55, 4)];
      // mặt sàn càng nhám hạt càng dày
      for (let i = 0; i < Math.round(p.mu * 150); i++) out.push({t: 'circle', cx: 26 + ((i * 61) % 588), cy: y + 1.4, r: 1.3, fill: '#5E4322', o: 0.75});
      for (let i = 1; i <= 4; i++) {
        const g = q.x * (i / 5) ** 2;
        if (q.x - g > 0.12) out.push(round ? {t: 'circle', cx: x0 + dir * g * PX, cy, r: s / 2, fill: BLUE, o: 0.12} : {t: 'rect', x: x0 + dir * g * PX - half(p.m), y: y - s, w: 2 * half(p.m), h: s - low, rx: 3, fill: WOOD, o: 0.1});
      }
      // xe: thùng gỗ trên hai bánh, bánh quay theo đúng quãng đường đã lăn
      const spin = (dir * q.spun * PX) / (cart ? r : s / 2);
      if (cart) out.push(...box3([x, y - (s + low) / 2], [1, 0], half(p.m), (s - low) / 2, WOOD, {grain: true}), ...[-1, 1].flatMap((k) => wheel(x + k * half(p.m) * 0.6, y - r, r, spin)));
      else if (round) out.push(...marble([x, cy], s / 2, BLUE, spin));
      else out.push(...body([x, cy], s, false, WOOD, undefined, [1, 0], true));
      // khối lượng in ở nửa trên của vật: mũi tên P đi từ giữa vật xuống
      out.push(txt(x, cy - s * 0.16, kg(p.m), {size: 13, bold: true, fill: '#FFFFFF'}));
      // dây, lực kế nằm ngang: lò xo dãn theo lực, tay cầm vòng ở đầu
      const a = x + dir * half(p.m);
      const [ca, sa] = [dir * Math.cos(rad(p.ang ?? 0)), -Math.sin(rad(p.ang ?? 0))];
      // dọc dây d, lệch ngang dây e
      const on = (d: number, e = 0): XY => [a + ca * d - sa * e, cy + sa * d + ca * e];
      const zig: XY[] = Array.from({length: 17}, (_, i) => on(16 + ((reach(p) - 26) * i) / 16, i % 2 ? 5 : -5));
      out.push(ln(a, cy, ...on(16), {stroke: '#5E4322', w: 2.4}), poly(zig, {stroke: '#6F7783', w: 1.8, close: false}), poly([on(16, -13), on(40, -13), on(40, 13), on(16, 13)], {fill: '#F6EFD9', grad: ['#FBF7E8', '#D9CBA0'], stroke: '#7E6A33', w: 1.4, close: true}), {t: 'circle', cx: h[0], cy: h[1], r: 10, stroke: '#4A4F58', w: 4});
      if (p.ang) out.push(ln(a, cy, a + dir * 74, cy, {stroke: C.grey, w: 1.2, dash: '4 4'}), txt(a + dir * 92, cy - 8, `${f1(p.ang)}°`, {size: 13, bold: true, fill: C.grey}));
      const say = p.F === 0 ? 'Cầm vòng lực kế kéo từ từ' : q.lift ? `${It} bị nhấc khỏi sàn: phần đứng của lực kéo lớn hơn trọng lực` : !q.moves ? `${It} đứng yên: ma sát nghỉ lớn đúng bằng lực kéo` : q.done ? `${It} đã đi hết ${ROOM} m, tốc độ ${f2(q.v)} m/s` : `${It} ${!round ? go : !q.slip ? 'lăn không trượt,' : p.mu ? 'vừa lăn vừa trượt,' : 'trượt mà không quay,'} nhanh dần đều`;
      out.push(txt(W / 2, 28, say, {size: 17, bold: true, fill: q.moves ? C.green : '#B45309'}));
      if (!cart) out.push(...miniGraph(150, 320, 340, 76, (F) => Math.min(round ? (2 / 7) * F : F * Math.abs(ca), pushed({...p, F}, what).top), 0, Fs.max, C.purple, `Lực ma sát theo lực kéo F (0 đến ${f1(Fs.max)} N)`, p.F, [0, Math.max(p.mu * p.m * G * 1.3, 10)]));
      out.push(gripMark(h[0], h[1]));
      const L = forceLayer(out, W, H);
      if (p.show === 1) {
        const k = 84 / Fs.max;
        const kv = Math.min(k, 68 / (p.m * G));
        L.force([x, cy], [0, 1], p.m * G * kv, `P = ${f1(p.m * G)} N`, C.red);
        L.force([x, y - s], [0, -1], q.N * kv, `N = ${f1(q.N)} N`, C.blue);
        // F và Fms cùng một tỉ lệ: đứng yên thì dài bằng nhau, trượt thì thấy F dài hơn
        L.force(on(reach(p) + 12), [ca, sa], p.F * k, `F = ${f1(p.F)} N`, C.green);
        L.force([x - dir * (round ? 0 : half(p.m)), y - (round ? 3 : 6)], [-dir, 0], q.fms * k, `Fms = ${f1(q.fms)} N`, C.purple);
      }
      return L.done();
    },
    readouts: [
      {label: 'Phản lực N', value: (p) => `${f1(pushed(p).N)} N`},
      {label: 'Lực ma sát', value: (p) => { const q = pushed(p, what); return `${f1(q.fms)} N (${q.lift ? 'vật không còn chạm sàn' : cart && q.moves ? 'ma sát lăn' : q.slip ? 'ma sát trượt' : round ? 'ma sát nghỉ, giữ cho bi lăn' : 'ma sát nghỉ'})`; }},
      {label: 'Phải kéo hơn', value: (p) => (round ? `${f1(3.5 * pushed(p).top)} N bi mới trượt trên sàn` : `${f1(pushed(p).top)} N ${it} mới ${go}`)},
      {label: 'Gia tốc', value: (p) => `${f2(pushed(p, what).a)} m/s²`},
      {label: 'Tốc độ lúc này', value: (p, t) => `${f2(run(p, t).v)} m/s`},
    ],
    tell: (p, t) => {
      const q = run(p, t);
      if (p.F === 0) return `${It} nằm yên trên sàn. Chưa ai kéo nên cũng chưa có ma sát.`;
      if (q.lift) return `${It} bị nhấc khỏi sàn: phần đứng của lực kéo lớn hơn trọng lực nên mặt sàn không còn đỡ và không còn ma sát. Giảm lực hoặc hạ góc kéo để ${it} nằm lại trên sàn.`;
      if (!q.moves) return `${It} vẫn đứng yên dù đang bị kéo. Ma sát nghỉ ghì ngược lại mạnh đúng bằng tay kéo, ${p.F > 0.85 * q.top ? 'và đã gần hết sức: kéo thêm chút nữa là nó chạy' : 'kéo mạnh thêm thì nó cũng ghì mạnh thêm'}.`;
      if (round && t < 1e-3) return 'Bi đang được giữ. Cho thời gian chạy là bi đi theo tay ngay, kéo nhẹ mấy cũng đi, vì nó lăn được chứ không bị ghì lại như khối hộp.';
      if (t < 1e-3) return `Lực kéo này ${q.top ? 'đã vượt sức ghì của ma sát' : 'không gặp ma sát nào cản'}. Cho thời gian chạy là ${it} ${go} đi ngay.`;
      if (q.done) return `${It} đã ${go} hết đoạn đường của hình, lúc này nhanh nhất, ${pace(q.v)}. Hình dừng ở đúng lúc ấy.`;
      const rate = q.a > 6 ? 'vọt đi rất gấp' : q.a > 1.5 ? 'mỗi lúc một nhanh' : 'nhanh lên từ từ';
      if (round) return !q.slip ? `Bi lăn theo tay, ${rate}. Ma sát nghỉ giữ cho bi lăn mà không trượt, nên một phần sức kéo dùng để làm bi quay.` : `Bi chạy theo tay, ${rate}, ${p.mu ? 'vừa lăn vừa trượt. Tay kéo quá mạnh nên ma sát không kịp làm bi quay khớp với quãng đường' : 'nhưng không hề quay. Sàn trơn, không có ma sát nào làm nó quay'}.`;
      if (cart && q.top) return `Xe lăn theo tay, ${rate}. Bánh xe chỉ chịu ma sát lăn rất nhỏ, nên gần như cả sức kéo đều làm xe nhanh thêm.`;
      return `${It} ${go} theo tay, ${rate}. ${q.top ? `Tay kéo mạnh ${times(p.F / q.top)} ma sát nên luôn còn sức dư; ma sát lúc trượt thì giữ nguyên.` : 'Sàn trơn không có ma sát, bao nhiêu sức kéo đều làm vật nhanh thêm.'}`;
    },
    grip: {key: 'F', name: 'vòng lực kế', release: 'play', at: (p) => [x0 + dir * (110 + (p.F / Fs.max) * 300), y - 30], show: (p, _s, t) => hand(p, x0 + dir * run(p, t).x * PX)},
    tryIt: round ? 'Cầm vòng lực kế kéo mạnh dần và nhìn chấm đỏ trên bi: lúc nào bi bắt đầu vừa lăn vừa trượt?' : `Cầm vòng lực kế kéo tăng dần từ 0, đọc số lúc ${it} vừa ${go}.`,
    see: cart ? 'Ma sát lăn rất nhỏ nên kéo nhẹ xe đã chạy. Cùng một lực kéo, xe nặng hơn thì nhanh lên chậm hơn.' : round ? 'Kéo nhẹ mấy bi cũng lăn. Kéo quá mạnh thì vòng quay không theo kịp, bi vừa lăn vừa trượt.' : 'Khi vật chưa trượt, ma sát nghỉ tăng theo lực kéo. Vật đã trượt thì ma sát không đổi dù kéo mạnh hơn.',
    note: cart ? 'Lấy g = 10 m/s². Lực ma sát lăn bằng μN với μ rất nhỏ, coi như không đổi khi xe chạy; bỏ qua khối lượng của bánh xe.' : round ? 'Lấy g = 10 m/s². Bi là quả cầu đặc, dây kéo ở tâm; coi ma sát nghỉ cực đại bằng ma sát trượt, bỏ qua ma sát lăn.' : `Lấy g = 10 m/s², coi ma sát nghỉ cực đại bằng ma sát trượt. ${slant ? 'Lực kéo chếch lên đỡ bớt vật nên N = P − F·sin α, chỉ phần F·cos α kéo vật đi. ' : ''}Vật quá nặng thì mũi tên P và N được vẽ rút ngắn.`,
  };
}

// ------------------------------------------------------------------ ném vật
export const thrown = (p: P) => {
  const a = rad(p.h > 0 ? p.a : Math.max(0, p.a)); // đứng dưới đất thì không ném chúc xuống được
  const [vx, vy] = [p.v * Math.cos(a), p.v * Math.sin(a)];
  const T = (vy + Math.sqrt(vy * vy + 2 * G * p.h)) / G;
  return {vx, vy, T, R: vx * T, top: p.h + Math.max(0, vy) ** 2 / (2 * G)};
};
export function throwScene(fig: Fig): SceneData {
  const dir = fig.dir as 1 | -1;
  const H = 436;
  const [gy, ox] = [366, dir > 0 ? 84 : W - 84];
  const at = (p: P, t: number) => {
    const q = thrown(p);
    const tt = Math.min(t, q.T);
    return {...q, tt, x: q.vx * tt, y: Math.max(0, p.h + q.vy * tt - (G * tt * tt) / 2), wy: q.vy - G * tt};
  };
  const scale = (p: P) => Math.min(450 / Math.max(thrown(p).R, 1), 264 / Math.max(thrown(p).top, 1), 40);
  const tip = (p: P): XY => {
    const k = scale(p);
    const q = thrown(p);
    const L = (34 + p.v * 2) / p.v;
    return [ox + dir * L * q.vx, gy - 9 - p.h * k - L * q.vy];
  };
  // ném từ trên cao mới ném chúc xuống được
  const sliders = [slider('v', 'Tốc độ ném v₀', 'm/s', 1, 40, 1, fig.num.v), slider('a', 'Góc ném α', '°', fig.num.h > 0 ? -60 : 0, 85, 1, fig.num.a, 89), slider('h', 'Độ cao chỗ ném', 'm', 0, 50, 1, fig.num.h)];
  const most = thrown(Object.fromEntries(sliders.map((q) => [q.key, q.max]))).T;
  return {
    viewBox: [W, H],
    sliders,
    toggles: [{key: 'show', label: 'Tách vận tốc theo hai phương', value: true}, {key: 'twin', label: 'So với vật rơi tự do cùng lúc', value: fig.num.a === 0}],
    time: {max: Math.ceil(most), autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const q = at(p, t);
      const k = scale(p);
      const X = (m: number) => ox + dir * m * k;
      const Y = (m: number) => gy - 9 - m * k;
      const out: Shape[] = [
        {t: 'rect', x: 0, y: 0, w: W, h: gy, fill: '#DCEBF5', grad: ['#BFDDF2', '#EAF4F8', '#FBF6E8'], o: 0.9},
        {t: 'path', d: `M0 ${gy} Q110 ${gy - 74} 230 ${gy - 26} T450 ${gy - 34} T${W} ${gy - 18} V${gy} Z`, fill: '#C9DDB6', o: 0.75},
        {t: 'rect', x: 0, y: gy, w: W, h: H - gy, fill: '#8DB36A', grad: ['#A9C98A', '#6E9450']},
        ln(0, gy, W, gy, {stroke: '#5E8240', w: 2}),
      ];
      if (p.h > 0) {
        const top = Y(p.h) + 9;
        const lx = dir > 0 ? 34 : W - 100;
        out.push({t: 'rect', x: lx, y: top, w: 66, h: gy - top, fill: '#C9A98A', grad: ['#E3C9AC', '#C9A98A', '#9C7C5E'], gdir: 'h', stroke: '#6E5640', sw: 1.2});
        for (let i = 1; i * 15 < gy - top; i++) out.push(ln(lx, top + i * 15, lx + 66, top + i * 15, {stroke: '#8E7054', w: 0.8, o: 0.6}), ln(lx + (i % 2 ? 22 : 44), top + (i - 1) * 15, lx + (i % 2 ? 22 : 44), top + i * 15, {stroke: '#8E7054', w: 0.8, o: 0.6}));
        out.push({t: 'rect', x: lx - 4, y: top - 1, w: 74, h: 7, rx: 2, fill: '#8E7054'});
        // tháp đủ cao thì số đo in ngay trên tường, thấp quá thì ghi dưới chân
        out.push(gy - top > 34 ? txt(ox - dir * 26, (top + gy) / 2 + 8, `${f1(p.h)} m`, {size: 13, bold: true, fill: '#3B2A1B', halo: false}) : txt(lx + 33, gy + 20, `${f1(p.h)} m`, {size: 14, bold: true, halo: true}));
      }
      // đường bay và các vị trí cách đều nhau 1/8 thời gian bay
      out.push(poly(Array.from({length: 61}, (_, i) => {
        const g = at(p, (q.T * i) / 60);
        return [X(g.x), Y(g.y)] as XY;
      }), {stroke: '#7A6428', w: 1.8, dash: '6 6', close: false}));
      for (let i = 0; i <= 8 && (q.T * i) / 8 < q.tt; i++) {
        const g = at(p, (q.T * i) / 8);
        out.push({t: 'circle', cx: X(g.x), cy: Y(g.y), r: 9, fill: '#D9481C', o: 0.2});
        if (p.twin === 1 && Math.abs(p.a) < 1) out.push({t: 'circle', cx: X(0), cy: Y(g.y), r: 9, fill: '#2459C9', o: 0.16}, ln(X(0), Y(g.y), X(g.x), Y(g.y), {stroke: C.grey, w: 1, dash: '3 5'}));
      }
      const c: XY = [X(q.x), Y(q.y)];
      const yTwin = Math.max(0, p.h - (G * q.tt * q.tt) / 2);
      if (p.twin === 1 && p.h > 0) out.push(...ball(X(0), Y(yTwin), 9, '#2459C9'));
      out.push({t: 'path', d: `M${c[0] - 9} ${gy + 2} a9 2.4 0 1 0 18 0 a9 2.4 0 1 0 -18 0`, fill: '#1D1B16', o: 0.22}, ...ball(c[0], c[1], 10, '#D9481C'));
      const [r0, r1] = [X(0), X(q.R)];
      out.push(ln(r0, gy + 32, r1, gy + 32, {stroke: C.ink, w: 1.6}), ln(r0, gy + 26, r0, gy + 38, {stroke: C.ink, w: 1.6}), ln(r1, gy + 26, r1, gy + 38, {stroke: C.ink, w: 1.6}), txt(Math.min(W - 70, Math.max(70, (r0 + r1) / 2)), gy + 56, `Tầm xa ${f1(q.R)} m`, {size: 15, bold: true, halo: true}));
      out.push(txt(W / 2, 26, `Bay ${f2(q.T)} s, lên cao nhất ${CALC}${f1(q.top)} m`, {size: 16, bold: true}), gripMark(...tip(p)));
      const L = forceLayer(out, W, H);
      if (t < 1e-3 || p.show !== 1) {
        L.force([X(0), Y(p.h)], [(dir * q.vx) / p.v, -q.vy / p.v], 34 + p.v * 2, 'v₀', C.green);
      } else {
        // dài nhất là lúc chạm đất, vẫn vừa khung
        const m = 54 / Math.hypot(p.v, Math.sqrt(2 * G * p.h));
        L.force(c, [dir, 0], q.vx * m, 'vₓ', C.blue);
        L.force(c, [0, q.wy > 0 ? -1 : 1], Math.abs(q.wy) * m, 'vᵧ', C.red);
      }
      return L.done();
    },
    readouts: [
      {label: 'Thời gian bay', value: (p) => `${f2(thrown(p).T)} s`},
      {label: 'Tầm xa', value: (p) => `${f1(thrown(p).R)} m`},
      {label: 'Độ cao lớn nhất', value: (p) => `${f1(thrown(p).top)} m`},
      {label: 'Vận tốc ngang vₓ', value: (p) => `${f2(thrown(p).vx)} m/s (không đổi)`},
      {label: 'Vận tốc đứng vᵧ lúc này', value: (p, t) => { const {wy} = at(p, t); return `${f2(Math.abs(wy))} m/s${wy > 0.005 ? ' (hướng lên)' : wy < -0.005 ? ' (hướng xuống)' : ''}`; }},
    ],
    tell: (p, t) => {
      const q = at(p, t);
      const how = p.a > 0 ? 'chếch lên' : p.a < 0 ? 'chúc xuống' : 'theo phương ngang';
      if (q.T < 0.05) return 'Vật nằm sát mặt đất nên vừa ném đã chạm đất. Ném chếch lên hoặc ném từ trên cao thì vật mới bay xa được.';
      if (t < 1e-3) return `Vật sắp được ném ${how} về bên ${dir > 0 ? 'phải' : 'trái'}. Rời tay, nó vẫn lao tới theo đà nhưng bị trọng lực kéo cong dần xuống đất.`;
      if (q.tt >= q.T) return `Vật vừa chạm đất, lúc này nhanh ${pace(Math.hypot(q.vx, q.wy))}. ${p.h > 0 && Math.abs(p.a) < 1 ? 'Một vật thả rơi cùng lúc từ chỗ ném cũng chạm đất đúng lúc này.' : p.h > 0 ? 'Nó nhanh hơn lúc rời tay, vì đã rơi thêm từ chỗ ném xuống đất.' : 'Nó chạm đất nhanh đúng bằng lúc rời tay.'}`;
      if (q.wy > 0) return 'Vật đang bay chếch lên, càng lên càng chậm vì trọng lực kéo xuống. Theo phương ngang nó vẫn đi đều, nên đường bay uốn cong.';
      return `Vật ${p.a > 0 ? 'đã qua chỗ cao nhất, ' : 'vừa lao tới vừa '}rơi xuống mỗi lúc một nhanh vì trọng lực kéo. Theo phương ngang nó vẫn đi đều, nên đường bay càng về cuối càng dốc.`;
    },
    grip: {key: 'a', key2: 'v', name: 'mũi tên vận tốc', release: 'play', at: (p) => [ox + dir * (34 + p.v * 5) * Math.cos(rad(p.a)), 330 - (34 + p.v * 5) * Math.sin(rad(p.a))], show: (p) => tip(p)},
    tryIt: 'Cầm mũi tên vận tốc xoay sang góc khác rồi buông tay. Tìm góc cho tầm xa lớn nhất.',
    see: 'Vận tốc ngang không đổi, vận tốc đứng thay đổi đều. Vật ném ngang chạm đất cùng lúc với vật rơi tự do.',
    note: 'Lấy g = 10 m/s², bỏ qua sức cản không khí.',
  };
}

// ------------------------------------------------------------------ pin điện hóa
interface Metal {e: number; n: number; mass: number; color: string; sol: string; name: string}
export const METALS: Record<string, Metal> = {
  Mg: {e: -2.356, n: 2, mass: 24, color: '#C9CED6', sol: '#DCE8EE', name: 'magnesium'}, Al: {e: -1.676, n: 3, mass: 27, color: '#D5D9DF', sol: '#DCE8EE', name: 'aluminium'},
  Zn: {e: -0.763, n: 2, mass: 65, color: '#A9B4C2', sol: '#DCE8EE', name: 'zinc'}, Fe: {e: -0.44, n: 2, mass: 56, color: '#7F858E', sol: '#CFE3C0', name: 'iron'},
  Ni: {e: -0.257, n: 2, mass: 59, color: '#B7B39E', sol: '#9FD3A4', name: 'nickel'}, Sn: {e: -0.138, n: 2, mass: 119, color: '#C4C8CC', sol: '#DCE8EE', name: 'tin'},
  Pb: {e: -0.126, n: 2, mass: 207, color: '#6B7078', sol: '#DCE8EE', name: 'lead'}, Cu: {e: 0.34, n: 2, mass: 64, color: '#C8743C', sol: '#5FA8E0', name: 'copper'}, Ag: {e: 0.799, n: 1, mass: 108, color: '#E3E6EA', sol: '#E4E8EE', name: 'silver'},
};
const ion = (m: string) => `${m}${['', '⁺', '²⁺', '³⁺'][METALS[m].n]}`;
const eN = (m: string) => `${METALS[m].n > 1 ? METALS[m].n : ''}e`;
export const cell = (p: P, s: S) => {
  const E = (m: string, c: number) => METALS[m].e + (0.0592 / METALS[m].n) * Math.log10(c);
  const [l, r] = [E(s.L, p.cl), E(s.R, p.cr)];
  const emf = Math.abs(l - r);
  const on = p.br < 25 && emf > 5e-4;
  return {l, r, emf, on, anode: l <= r ? 'L' : 'R'} as {l: number; r: number; emf: number; on: boolean; anode: 'L' | 'R'};
};
/** điểm ở phần u (0 đến 1) của đường gấp khúc */
const partWay = (pts: XY[], u: number): XY => {
  const legs = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]));
  let d = u * legs.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < legs.length - 1 && d > legs[k]) d -= legs[k++];
  const w = d / (legs[k] || 1);
  return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * w, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * w];
};
/** khối lượng điện cực đổi khi có 0,1 mol electron đi qua dây */
export const plateChange = (m: string) => (0.1 * METALS[m].mass) / METALS[m].n;
// ba chữ số như bảng thế điện cực, để học sinh trừ ra đúng suất điện động
const volt = (v: number) => `${f3(v).replace('-', '−')} V`;
export function galvanicScene(fig: Fig): SceneData {
  const H = 446;
  const own = (fig.pick ?? {}) as S;
  const options = Object.keys(METALS).map((m): [string, string] => [m, `${m} | ${ion(m)}`]);
  const [cl, cr, top, bh, bw] = [170, 470, 216, 180, 190];
  return {
    viewBox: [W, H],
    choices: [{key: 'L', label: 'Điện cực trái', value: own.L ?? 'Zn', options}, {key: 'R', label: 'Điện cực phải', value: own.R ?? 'Cu', options}],
    sliders: [slider('cl', 'Nồng độ ion bên trái', 'M', 0.01, 2, 0.01, 1), slider('cr', 'Nồng độ ion bên phải', 'M', 0.01, 2, 0.01, 1), slider('br', 'Nhấc cầu muối lên', '%', 0, 100, 1, 0)],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t, s) => {
      const q = cell(p, s);
      const out: Shape[] = [{t: 'rect', x: 20, y: top + bh + 2, w: 600, h: 12, rx: 3, fill: WOOD, grad: [shadeHex(WOOD, 0.35), shadeHex(WOOD, -0.25)]}, ...groundShadow(cl, top + bh + 2, 92, 5), ...groundShadow(cr, top + bh + 2, 92, 5)];
      const wear = q.on ? Math.min(1, t / 60) : 0;
      const [xl, xr] = [cl - 48, cr + 48];
      ([['L', cl, xl], ['R', cr, xr]] as const).forEach(([side, cx, x]) => {
        const m = s[side];
        const M = METALS[m];
        const c = side === 'L' ? p.cl : p.cr;
        const an = q.anode === side;
        const w = 26 + (an ? -10 : 8) * wear;
        const sol = shadeHex(M.sol, m === 'Cu' || m === 'Ni' || m === 'Fe' ? 0.45 * (1 - Math.min(1, c)) : 0);
        out.push({t: 'rect', x: x - w / 2, y: top - 42, w, h: 178, rx: 2, fill: M.color, grad: cylH(M.color), gdir: 'h', stroke: shadeHex(M.color, -0.5), sw: 1.1});
        // cực âm mòn lỗ chỗ, cực dương có lớp kim loại bám
        for (let i = 0; i < 16 * wear; i++) out.push(an ? {t: 'circle', cx: x + (i % 2 ? 1 : -1) * w * 0.5, cy: top + 48 + i * 5.4, r: 3.2, fill: M.sol, o: 0.95} : {t: 'circle', cx: x + (i % 2 ? 1 : -1) * w * 0.52, cy: top + 48 + ((i * 41) % 86), r: 3.4, fill: shadeHex(M.color, 0.15), stroke: shadeHex(M.color, -0.4), w: 0.7, o: 1});
        out.push(...beaker(cx, top, bw, bh, sol, 0.8, 0.62));
        // ion rời điện cực hay tới bám
        for (let i = 0; i < 4; i++) {
          const u = q.on ? (t * 0.22 + i / 4) % 1 : (i + 0.5) / 4;
          const d = (an ? u : 1 - u) * 34 + 28;
          const [ix, iy] = [x + (side === 'L' ? 1 : -1) * d, top + 62 + i * 27 + 4 * Math.sin(t * 2 + i)];
          out.push(...ball(ix, iy, 12, m === 'Cu' ? '#3E86C9' : '#7C8898'), txt(ix, iy + 4, ion(m), {size: 11, bold: true, fill: '#FFFFFF'}));
        }
        const pos = !an;
        const pole = q.emf > 5e-4;
        const [lx, anchor] = side === 'L' ? [x - 20, 'end' as const] : [x + 20, 'start' as const];
        out.push(txt(lx, top - 34, pole ? `${m} (${pos ? '+' : '−'})` : m, {size: 17, bold: true, fill: !pole ? C.grey : pos ? C.red : C.blue, anchor}));
        if (pole) out.push(txt(lx, top - 17, pos ? 'cực dương' : 'cực âm', {size: 12.5, bold: true, fill: pos ? C.red : C.blue, anchor}));
        if (pole) out.push(txt(cx, H - 14, an ? `${m} → ${ion(m)} + ${eN(m)}` : `${ion(m)} + ${eN(m)} → ${m}`, {size: 16, bold: true, fill: pos ? C.red : C.blue}));
      });
      // cầu muối hình chữ U úp, nhấc lên được
      const lift = p.br * 0.76;
      const [bx0, bx1, by0, by1] = [cl + 58, cr - 58, top - 26 - lift, top + 58 - lift];
      const tube = `M${bx0} ${by1} V${by0 + 24} Q${bx0} ${by0} ${bx0 + 24} ${by0} H${bx1 - 24} Q${bx1} ${by0} ${bx1} ${by0 + 24} V${by1}`;
      out.push({t: 'path', d: tube, stroke: '#6E8FB0', w: 46}, {t: 'path', d: tube, stroke: '#F4EFD8', w: 41}, {t: 'path', d: `M${bx0 - 15} ${by1 - 10} V${by0 + 22} Q${bx0 - 14} ${by0 - 14} ${bx0 + 22} ${by0 - 16}`, stroke: '#FFFFFF', w: 3, o: 0.8});
      out.push(...[bx0, bx1].map((x): Shape => ({t: 'rect', x: x - 21, y: by1 - 6, w: 42, h: 8, rx: 3, fill: '#D9CBA0', stroke: '#A8935A', sw: 0.8})), txt(W / 2, by0 + 40, 'cầu muối', {size: 13, bold: true, fill: '#6E5A1E'}), txt(W / 2, by0 + 56, 'KNO₃', {size: 13, bold: true, fill: '#6E5A1E'}));
      // K⁺ về phía cực dương, NO₃⁻ về phía cực âm, mỗi loại một làn trong ống
      for (let i = 0; i < 3; i++) {
        const u = q.on ? (t * 0.13 + i / 3) % 1 : (i + 0.5) / 3;
        const toR = q.anode === 'L';
        const x = bx0 + 6 + (bx1 - bx0 - 12) * u;
        const [k, no] = toR ? [x, bx0 + bx1 - x] : [bx0 + bx1 - x, x];
        out.push({t: 'rect', x: k - 13, y: by0 - 18, w: 26, h: 17, rx: 8.5, fill: '#7A5BC0'}, txt(k, by0 - 5, 'K⁺', {size: 12, bold: true, fill: '#FFFFFF', halo: false}), {t: 'rect', x: no - 17, y: by0 + 1, w: 34, h: 17, rx: 8.5, fill: '#B4650F'}, txt(no, by0 + 14, 'NO₃⁻', {size: 12, bold: true, fill: '#FFFFFF', halo: false}));
      }
      // dây dẫn và vôn kế, electron chạy từ cực âm sang cực dương
      const wy = 46;
      const wire: XY[] = [[xl, top - 46], [xl, wy], [xr, wy], [xr, top - 46]];
      out.push(poly(wire, {stroke: '#3A2E1C', w: 4.5, close: false}), poly(wire, {stroke: '#D9763C', w: 1.8, close: false}));
      // kẹp cá sấu ngậm đầu điện cực
      out.push(...[xl, xr].map((x): Shape => ({t: 'path', d: `M${x - 4} ${top - 66} H${x + 4} L${x + 9} ${top - 38} H${x - 9} Z`, fill: '#5B6470', stroke: '#23272D', w: 1})));
      if (q.on) for (let i = 0; i < 9; i++) {
        const u = (t * 0.12 + i / 9) % 1;
        const [x, y] = partWay(wire, q.anode === 'L' ? u : 1 - u);
        if (Math.abs(x - W / 2) > 68) out.push(...ball(x, y, 8, '#3F6FD8'), txt(x, y + 4, '−', {size: 13, bold: true, fill: '#FFFFFF', halo: false}));
      }
      const v = q.on ? q.emf : 0;
      const a = rad(-150 + 120 * Math.min(1, v / 3.2));
      out.push({t: 'rect', x: W / 2 - 58, y: 6, w: 116, h: 80, rx: 10, fill: '#3E454F', grad: ['#5B6470', '#2B3037'], stroke: '#1D1B16', sw: 1.2}, {t: 'rect', x: W / 2 - 48, y: 13, w: 96, h: 42, rx: 4, fill: '#FBF7E8'});
      for (let i = 0; i <= 8; i++) {
        const b = rad(-150 + 15 * i);
        out.push(ln(W / 2 + 34 * Math.cos(b), 56 + 38 * Math.sin(b), W / 2 + 30 * Math.cos(b), 56 + 33 * Math.sin(b), {stroke: C.ink, w: 1.1}));
      }
      out.push(ln(W / 2, 54, W / 2 + 32 * Math.cos(a), 54 + 34 * Math.sin(a), {stroke: C.red, w: 2.2}), txt(W / 2, 76, `${f2(v)} V`, {size: 16, bold: true, fill: '#FFFFFF', halo: false}), gripMark((bx0 + bx1) / 2, by0));
      if (!q.on) (p.br >= 25 ? ['Mạch hở'] : ['Hai cực', 'như nhau']).forEach((w, i) => out.push(txt(W / 2, top + 100 + 18 * i, w, {size: 15, bold: true, fill: '#B45309', halo: true})));
      return out;
    },
    readouts: [
      {label: 'Suất điện động của pin', value: (p, _t, s) => volt(cell(p, s).emf)},
      {label: 'Thế điện cực trái, phải', value: (p, _t, s) => `${volt(cell(p, s).l)}; ${volt(cell(p, s).r)}`},
      {label: 'Cực âm (bị oxi hóa)', value: (p, _t, s) => { const q = cell(p, s); return q.emf < 5e-4 ? 'không có' : `${s[q.anode]} → ${ion(s[q.anode])} + ${eN(s[q.anode])}`; }},
      {label: 'Cực dương (bị khử)', value: (p, _t, s) => { const q = cell(p, s); const m = s[q.anode === 'L' ? 'R' : 'L']; return q.emf < 5e-4 ? 'không có' : `${ion(m)} + ${eN(m)} → ${m}`; }},
      {label: 'Vôn kế chỉ', value: (p, _t, s) => { const q = cell(p, s); return `${f2(q.on ? q.emf : 0)} V`; }},
      {label: 'Khi 0,1 mol electron đi qua dây', value: (p, _t, s) => { const q = cell(p, s); return q.on ? `${s[q.anode]} giảm ${f2(plateChange(s[q.anode]))} g, ${s[q.anode === 'L' ? 'R' : 'L']} tăng ${f2(plateChange(s[q.anode === 'L' ? 'R' : 'L']))} g` : 'không có electron đi qua'; }},
    ],
    tell: (p, _t, s) => {
      const q = cell(p, s);
      const [an, ca] = q.anode === 'L' ? [s.L, s.R] : [s.R, s.L];
      const [here, there] = q.anode === 'L' ? ['bên trái', 'bên phải'] : ['bên phải', 'bên trái'];
      const [A, B] = [METALS[an].name, METALS[ca].name];
      if (q.emf <= 5e-4) return `Hai bên cùng là ${A}, nồng độ ion bằng nhau nên không bên nào dễ nhường electron hơn. Không có dòng điện, vôn kế chỉ 0.`;
      if (!q.on) return 'Cầu muối đã nhấc lên nên ion không qua lại được giữa hai cốc, mạch hở. Electron ngừng chạy trong dây, vôn kế về 0.';
      const why = an === ca ? `Hai thanh cùng là ${A} nhưng dung dịch ${here} loãng hơn nên thanh ở đó` : `Thanh ${A} ${here} dễ nhường electron hơn nên`;
      return `${why} tan dần; electron theo dây sang ${there}, ion ${B} nhận electron rồi bám vào thanh. Ion đi qua cầu muối khép kín mạch, vôn kế chỉ ${f2(q.emf)} V.`;
    },
    grip: {key: 'br', name: 'cầu muối'},
    tryIt: 'Nhấc cầu muối ra khỏi hai cốc rồi đặt lại, nhìn vôn kế và dòng electron.',
    see: 'Nhấc cầu muối là mất dòng điện ngay. Kim loại có thế điện cực thấp hơn làm cực âm và mòn dần.',
    note: 'Suất điện động tính theo thế điện cực chuẩn ở 25 °C, có hiệu chỉnh theo nồng độ ion.',
  };
}

// ------------------------------------------------------------------ công thức Lewis và hình dạng phân tử
interface Mol {c: string; e: string[]; o: number[]; lone: number; end: number; shape: string; ang: number; name: string; text: string; polar: boolean}
const mol = (text: string, name: string, c: string, e: string[], o: number[], lone: number, end: number, shape: string, ang: number, polar: boolean): Mol => ({text, name, c, e, o, lone, end, shape, ang, polar});
/** `lone`: số cặp electron riêng của nguyên tử trung tâm; `end`: của mỗi nguyên tử xung quanh */
export const MOLS: Record<string, Mol> = {
  H2O: mol('H₂O', 'nước', 'O', ['H', 'H'], [1, 1], 2, 0, 'gấp khúc', 104.5, true),
  NH3: mol('NH₃', 'ammonia', 'N', ['H', 'H', 'H'], [1, 1, 1], 1, 0, 'chóp tam giác', 107, true),
  CH4: mol('CH₄', 'methane', 'C', ['H', 'H', 'H', 'H'], [1, 1, 1, 1], 0, 0, 'tứ diện', 109.5, false),
  CO2: mol('CO₂', 'carbon dioxide', 'C', ['O', 'O'], [2, 2], 0, 2, 'thẳng', 180, false),
  SO2: mol('SO₂', 'sulfur dioxide', 'S', ['O', 'O'], [2, 2], 1, 2, 'gấp khúc', 119.5, true),
  H2S: mol('H₂S', 'hydrogen sulfide', 'S', ['H', 'H'], [1, 1], 2, 0, 'gấp khúc', 92, true),
  PH3: mol('PH₃', 'phosphine', 'P', ['H', 'H', 'H'], [1, 1, 1], 1, 0, 'chóp tam giác', 93.5, true),
  BF3: mol('BF₃', 'boron trifluoride', 'B', ['F', 'F', 'F'], [1, 1, 1], 0, 3, 'tam giác phẳng', 120, false),
  CCl4: mol('CCl₄', 'carbon tetrachloride', 'C', ['Cl', 'Cl', 'Cl', 'Cl'], [1, 1, 1, 1], 0, 3, 'tứ diện', 109.5, false),
  HCN: mol('HCN', 'hydrogen cyanide', 'C', ['H', 'N'], [1, 3], 0, -1, 'thẳng', 180, true),
  HCl: mol('HCl', 'hydrogen chloride', 'Cl', ['H'], [1], 3, 0, 'thẳng', 180, true), HF: mol('HF', 'hydrogen fluoride', 'F', ['H'], [1], 3, 0, 'thẳng', 180, true),
  H2: mol('H₂', 'hydrogen', 'H', ['H'], [1], 0, 0, 'thẳng', 180, false), Cl2: mol('Cl₂', 'chlorine', 'Cl', ['Cl'], [1], 3, 3, 'thẳng', 180, false),
  O2: mol('O₂', 'oxygen', 'O', ['O'], [2], 2, 2, 'thẳng', 180, false), N2: mol('N₂', 'nitrogen', 'N', ['N'], [3], 1, 1, 'thẳng', 180, false),
};
const TONE: Record<string, [string, number]> = {C: ['#4A4F57', 25], H: ['#F1F1EE', 17], O: ['#E2483D', 24], N: ['#3F6FD8', 24], S: ['#E0B92A', 28], P: ['#E08A2A', 28], F: ['#7CCB5A', 22], Cl: ['#3FAE49', 27], B: ['#E3A6A0', 23]};
type V3 = [number, number, number];
/** hướng liên kết (và cặp electron riêng) trong không gian */
export const dirsOf = (m: Mol): {e: V3[]; lone: V3[]} => {
  const n = m.e.length;
  const h = rad(m.ang / 2);
  if (n === 1) return {e: [[1, 0, 0]], lone: m.lone === 0 ? [] : m.lone === 1 ? [[-1, 0, 0]] : Array.from({length: m.lone}, (_, i): V3 => { const a = (2 * Math.PI * i) / m.lone; const [c, w] = m.lone === 2 ? [0.5, 0.866] : [1 / 3, 0.943]; return [-c, w * Math.cos(a), w * Math.sin(a)]; })};
  if (n === 2) return {e: [[Math.sin(h), -Math.cos(h), 0], [-Math.sin(h), -Math.cos(h), 0]], lone: m.lone === 2 ? [[0, 0.58, 0.82], [0, 0.58, -0.82]] : m.lone === 1 ? [[0, 1, 0]] : []};
  if (n === 3) {
    // ba liên kết quanh trục đứng: góc giữa hai liên kết đúng bằng `ang`
    const r = Math.min(1, (2 / Math.sqrt(3)) * Math.sin(h));
    const y = -Math.sqrt(1 - r * r);
    return {e: [0, 1, 2].map((i): V3 => [r * Math.cos((i * 2 * Math.PI) / 3 + 0.5), y, r * Math.sin((i * 2 * Math.PI) / 3 + 0.5)]), lone: m.lone ? [[0, 1, 0]] : []};
  }
  return {e: [[0, 1, 0], ...[0, 1, 2].map((i): V3 => [0.943 * Math.cos((i * 2 * Math.PI) / 3 + 0.5), -1 / 3, 0.943 * Math.sin((i * 2 * Math.PI) / 3 + 0.5)])], lone: []};
};
export function lewisScene(fig: Fig): SceneData {
  const H = 410;
  const id = (fig.mol as string) ?? 'H2O';
  const near = Object.entries(MOLS).filter(([, m]) => m.e.length === MOLS[id].e.length).map(([k]) => k);
  const pick = [id, ...near.filter((k) => k !== id), ...Object.keys(MOLS).filter((k) => !near.includes(k))].slice(0, 8);
  return {
    viewBox: [W, H],
    choices: [{key: 'm', label: 'Chất', value: id, options: pick.map((k): [string, string] => [k, MOLS[k].text])}],
    sliders: [slider('rot', 'Xoay phân tử', '°', -180, 180, 5, 0)],
    toggles: [{key: 'lone', label: 'Hiện cặp electron riêng', value: true}],
    time: {max: 12, loop: true, autoplay: true, label: 'Xoay mô hình', unit: 's'},
    draw: (p, t, s) => {
      const m = MOLS[s.m];
      const out: Shape[] = [txt(160, 28, 'Công thức Lewis', {size: 15, bold: true, fill: C.grey}), txt(470, 28, `Hình dạng: ${m.shape}`, {size: 15, bold: true, fill: C.grey}), ln(312, 44, 312, 340, {stroke: C.light, w: 1.4})];
      // công thức Lewis trên giấy: các nhánh theo hướng quen viết
      const n = m.e.length;
      const [lx, ly] = [n === 1 ? 118 : 160, 190];
      const dirs: XY[] = n === 1 ? [[1, 0]] : n === 2 ? (m.ang > 170 ? [[-1, 0], [1, 0]] : [[-0.79, 0.61], [0.79, 0.61]]) : n === 3 ? [[-0.87, 0.35], [0.87, 0.35], [0, 1]] : [[0, -1], [1, 0], [0, 1], [-1, 0]];
      const L = 88;
      const pair = (x: number, y: number, d: XY): Shape[] => [-1, 1].flatMap((k) => ball(x - d[1] * 6 * k, y + d[0] * 6 * k, 4.2, '#2459C9'));
      const letter = (x: number, y: number, el: string): Shape[] => [txt(x, y + 12, el, {size: 34, bold: true, fill: el === 'H' ? '#44403C' : shadeHex(TONE[el][0], -0.25)})];
      dirs.forEach((d, i) => {
        for (let j = 0; j < m.o[i]; j++) {
          const w = (j - (m.o[i] - 1) / 2) * 8;
          out.push(ln(lx + d[0] * 25 - d[1] * w, ly + d[1] * 25 + d[0] * w, lx + d[0] * (L - 25) - d[1] * w, ly + d[1] * (L - 25) + d[0] * w, {stroke: C.ink, w: 3}));
        }
        out.push(...letter(lx + d[0] * L, ly + d[1] * L, m.e[i]));
        const k = m.end < 0 ? (m.e[i] === 'N' ? 1 : 0) : m.end;
        const back = Math.atan2(d[1], d[0]);
        if (p.lone === 1) [0, Math.PI / 2, -Math.PI / 2].slice(k === 2 ? 1 : 0, k === 2 ? 3 : k).forEach((a) => {
          const e: XY = [Math.cos(back + a), Math.sin(back + a)];
          out.push(...pair(lx + d[0] * L + e[0] * 26, ly + d[1] * L + e[1] * 26, e));
        });
      });
      out.push(...letter(lx, ly, m.c));
      const free: XY[] = n === 1 ? (m.lone === 1 ? [[-1, 0]] : m.lone === 2 ? [[0, -1], [0, 1]] : [[-1, 0], [0, -1], [0, 1]]) : n === 2 && m.lone === 2 ? [[-0.62, -0.78], [0.62, -0.78]] : [[0, -1]];
      if (p.lone === 1) free.slice(0, m.lone).forEach((e) => out.push(...pair(lx + e[0] * 27, ly + e[1] * 27, e)));
      // mô hình không gian
      const D = dirsOf(m);
      const ay = rad(p.rot) + t * (Math.PI / 6);
      const tilt = rad(16);
      const [cx, cy, R] = [470, 188, 96];
      // hai nguyên tử thì quay quanh điểm giữa liên kết
      const mid = n === 1 ? R / 2 : 0;
      const at = (v: V3, r: number) => {
        const [vx, vy, vz] = [v[0] * r - mid, v[1] * r, v[2] * r];
        const [x, z] = [vx * Math.cos(ay) + vz * Math.sin(ay), -vx * Math.sin(ay) + vz * Math.cos(ay)];
        const [y, z2] = [vy * Math.cos(tilt) - z * Math.sin(tilt), (vy * Math.sin(tilt) + z * Math.cos(tilt)) / R];
        return {x: cx + x, y: cy - y, z: z2, s: 1 + 0.14 * z2};
      };
      out.push({t: 'path', d: `M${cx - 84} 326 a84 12 0 1 0 168 0 a84 12 0 1 0 -168 0`, fill: '#1D1B16', o: 0.08});
      const items: {z: number; s: Shape[]}[] = [];
      const c0 = at([0, 0, 0], 0);
      const ends = D.e.map((v) => at(v, R));
      const els = [m.c, ...m.e];
      const bulk = [c0, ...ends].map((c, i) => ({...c, r: TONE[els[i]][1] * c.s}));
      bulk.forEach((c, i) => items.push({z: c.z, s: [...ball(c.x, c.y, c.r, TONE[els[i]][0]), ...(inSight(i, bulk) ? [txt(c.x, c.y + 5, els[i], {size: 15, bold: true, fill: els[i] === 'H' ? C.ink : '#FFFFFF', halo: false})] : [])]}));
      ends.forEach((a, i) => {
        const len = Math.hypot(a.x - c0.x, a.y - c0.y) || 1;
        const nx: XY = [-(a.y - c0.y) / len, (a.x - c0.x) / len];
        const lanes = m.o[i] === 1 ? [0] : m.o[i] === 2 ? [-5, 5] : [-8, 0, 8];
        const w = m.o[i] === 1 ? 10 : 6;
        items.push({z: (a.z + c0.z) / 2 - 0.05, s: lanes.flatMap((d) => [ln(c0.x + nx[0] * d, c0.y + nx[1] * d, a.x + nx[0] * d, a.y + nx[1] * d, {stroke: '#7A746A', w}), ln(c0.x + nx[0] * (d - w * 0.18), c0.y + nx[1] * (d - w * 0.18), a.x + nx[0] * (d - w * 0.18), a.y + nx[1] * (d - w * 0.18), {stroke: '#D6D1C6', w: w * 0.35})])});
      });
      // hai nguyên tử giống nhau thì nguyên tử thứ hai cũng có cặp riêng, đối xứng qua giữa liên kết
      const lobes = [...D.lone.map((v) => ({o: c0, a: at(v, 58)})), ...(n === 1 && m.end > 0 ? D.lone.map((v) => ({o: ends[0], a: at([R / 58 - v[0], v[1], v[2]], 58)})) : [])];
      if (p.lone === 1) lobes.forEach(({o, a}) => {
        const g = Math.atan2(a.y - o.y, a.x - o.x);
        const l = Math.hypot(a.x - o.x, a.y - o.y);
        const side = (k: number): XY => [o.x + Math.cos(g + k) * l * 0.95, o.y + Math.sin(g + k) * l * 0.95];
        const far: XY = [o.x + Math.cos(g) * l * 1.28, o.y + Math.sin(g) * l * 1.28];
        items.push({z: o.z + (a.z - o.z) * 0.6 + (a.z > o.z ? 0.01 : -0.01), s: [{t: 'path', d: `M${o.x} ${o.y} C${side(-0.62).join(' ')} ${far.join(' ')} ${far.join(' ')} C${far.join(' ')} ${side(0.62).join(' ')} ${o.x} ${o.y} Z`, fill: '#8FB4F0', stroke: '#2459C9', w: 1.2, o: 0.55}, ...[-5, 5].flatMap((d) => ball(a.x - Math.sin(g) * d, a.y + Math.cos(g) * d, 4, '#2459C9'))]});
      });
      items.sort((a, b) => a.z - b.z).forEach((q) => out.push(...q.s));
      if (n > 1) {
        // cung góc liên kết giữa hai nguyên tử đầu, đi theo mặt cầu
        const [a, b] = [D.e[0], D.e[1]];
        const w = rad(m.ang);
        const arc = Array.from({length: 17}, (_, i): XY => {
          const u = i / 16;
          const k = Math.sin(w) < 0.02 ? null : [Math.sin((1 - u) * w) / Math.sin(w), Math.sin(u * w) / Math.sin(w)];
          const v: V3 = k ? [a[0] * k[0] + b[0] * k[1], a[1] * k[0] + b[1] * k[1], a[2] * k[0] + b[2] * k[1]] : [Math.cos(u * Math.PI) * a[0], -Math.sin(u * Math.PI), Math.cos(u * Math.PI) * a[2]];
          const q = at(v, 50);
          return [q.x, q.y];
        });
        // số đo đứng yên dưới mô hình: phân tử xoay thì chữ không đè lên nguyên tử
        out.push(poly(arc, {stroke: C.orange, w: 2.6, close: false}), txt(cx, 362, `Góc giữa hai liên kết: ${f1(m.ang)}°`, {size: 14, bold: true, fill: '#8A4B0E'}));
      }
      out.push(txt(W / 2, H - 18, `${m.text}: ${m.name}, phân tử ${m.polar ? 'phân cực' : 'không phân cực'}`, {size: 18, bold: true, fill: '#1F7A4D'}));
      if (fig.guess && s.m === id) out.push(txt(160, 336, 'Chưa đọc rõ chữ, đang hiểu theo số liên kết', {size: 12.5, bold: true, fill: '#B45309'}));
      return out;
    },
    readouts: [
      {label: 'Hình dạng phân tử', value: (_p, _t, s) => MOLS[s.m].shape},
      {label: 'Góc liên kết', value: (_p, _t, s) => (MOLS[s.m].e.length > 1 ? `${f1(MOLS[s.m].ang)}°` : 'chỉ có một liên kết')},
      {label: 'Cặp electron riêng của nguyên tử trung tâm', value: (_p, _t, s) => String(MOLS[s.m].lone)},
      {label: 'Số cặp electron dùng chung', value: (_p, _t, s) => String(MOLS[s.m].o.reduce((a, b) => a + b, 0))},
    ],
    tell: (_p, _t, s) => {
      const m = MOLS[s.m];
      return `${shapeTell(EL_NAME[m.c], m.e, m.o, m.lone, {shape: m.shape, angles: [m.ang]})} ${polarTell(m.polar, m.e.length === 1)}`;
    },
    grip: {key: 'rot', name: 'phân tử', at: (p) => [470 + p.rot * 0.9, 188], show: () => [470, 188], alt: [{key: 'm', name: 'thẻ chất', tray: true}]},
    tryIt: 'Cầm phân tử xoay để nhìn từ phía khác, tìm chỗ các cặp electron riêng.',
    see: 'Các cặp electron quanh nguyên tử trung tâm đẩy nhau ra xa nhất. Cặp electron riêng ép góc liên kết nhỏ lại.',
    note: 'Góc liên kết lấy theo số đo thực nghiệm. Quả cầu và khoảng cách vẽ gần đúng để dễ nhìn.',
  };
}
