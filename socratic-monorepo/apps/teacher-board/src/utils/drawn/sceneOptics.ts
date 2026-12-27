/** Hình quang học và đồ thị đọc từ nét vẽ → mô hình chạy được. */
import {C, arrow, deg, dot, f1, f2, gripMark, ln, poly, rad, sci, sig4, txt, vec} from '../presets/sceneKit';
import type {P, SceneData, Shape} from '../presets/types';
import {HIDE} from '../problem/veil';
import type {UV} from './graph';
import type {Fig} from './mech';
import {ball, candle, car, laser, protractor, rabbit, support} from './look';
import {labeler, near, type Spot} from './place';
import {W, slider} from './sceneMech';

type XY = [number, number];
/** mũi tên giữa tia, chỉ chiều truyền */
const ray = (a: XY, b: XY, col: string, w = 2.4, o = 1): Shape[] => {
  const m: XY = [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55];
  return [ln(a[0], a[1], b[0], b[1], {stroke: col, w, o}), ln(a[0], a[1], m[0], m[1], {stroke: col, w, arrow: true, o})];
};

// ------------------------------------------------------------------ thấu kính
export const image = (p: P, sign: number) => {
  const f = sign * p.f;
  const far = Math.abs(p.d - f) < 1e-6;
  const q = far ? Infinity : (p.d * f) / (p.d - f);
  return {q, k: far ? Infinity : -q / p.d, far};
};
export function lensScene(fig: Fig): SceneData {
  const {sign, side, up} = fig as unknown as {sign: 1 | -1; side: 1 | -1; up: 1 | -1};
  const H = 390;
  const [ox, oy, hh] = [W / 2, 184, 142];
  const {d: d0, f: f0, h: h0} = fig.num;
  // tỉ lệ vẽ lấy theo hình của thầy và giữ nguyên khi dời vật: cây nến đi đúng theo tay, không tự co giãn cả hình
  const dMax = 10 * Math.ceil(Math.max(2 * d0, Math.min(4 * f0, Math.max(100, 2.2 * f0))) / 10);
  const [kx, ky] = [290 / dMax, 54 / h0];
  const nature = (p: P) => {
    const {q, k, far} = image(p, sign);
    if (far) return 'ảnh ở rất xa (vật đặt tại tiêu điểm)';
    const size = Math.abs(Math.abs(k) - 1) < 1e-3 ? 'bằng vật' : Math.abs(k) > 1 ? 'lớn hơn vật' : 'nhỏ hơn vật';
    return `${q > 0 ? 'ảnh thật, ngược chiều' : 'ảnh ảo, cùng chiều'}, ${size}`;
  };
  return {
    viewBox: [W, H],
    sliders: [slider('d', 'Khoảng cách từ vật tới kính d', 'cm', Math.ceil(26 / kx), dMax, 1, d0), slider('f', 'Tiêu cự f', 'cm', Math.ceil(24 / kx), Math.floor(dMax / 2.2), 1, f0), slider('h', 'Chiều cao vật AB', 'cm', Math.ceil(h0) / 2, 2 * h0, 0.5, h0)],
    time: {max: 20, loop: true, autoplay: true, label: 'Ngọn nến', unit: 's'},
    draw: (p, t) => {
      const {q, k, far} = image(p, sign);
      const X = (s: number) => ox + side * s * kx;
      const Y = (v: number) => oy - up * v * ky;
      const A: XY = [X(-p.d), oy];
      const B: XY = [A[0], Y(p.h)];
      const I: XY | null = far ? null : [X(q), Y(k * p.h)];
      const seen = !!I && Math.abs(I[0] - ox) < 300 && I[1] > 18 && I[1] < H - 38;
      const edge = side > 0 ? W - 12 : 12;
      /** đi tiếp từ `a` theo hệ số góc m tới mép hình, không chạm dòng chữ phía dưới */
      const go = (a: XY, m: number): XY => {
        const y = a[1] + m * (edge - a[0]);
        const lim = Math.min(H - 36, Math.max(12, y));
        return lim === y ? [edge, y] : [a[0] + (lim - a[1]) / m, lim];
      };
      // ba tia đặc biệt: song song với trục chính, qua quang tâm, qua tiêu điểm (tia thứ ba bỏ khi chạm kính ngoài mép)
      const rays = [{y: B[1], col: C.red}, {y: oy, col: C.green}, ...(I && Math.abs(I[1] - oy) < hh - 6 ? [{y: I[1], col: C.blue}] : [])].map(({y, col}) => {
        const hit: XY = [ox, y];
        const m = I ? (I[1] - y) / (I[0] - ox) : (oy - B[1]) / (ox - B[0]);
        return {hit, col, end: go(hit, m), out: [edge, y + m * (edge - ox)] as XY};
      });
      const [hi, lo] = [rays.reduce((a, r) => (r.hit[1] < a.hit[1] ? r : a)), rays.reduce((a, r) => (r.hit[1] > a.hit[1] ? r : a))];
      const out: Shape[] = [ln(12, oy, W - 12, oy, {stroke: C.grey, w: 1.6})];
      // chùm sáng từ ngọn lửa: đậm nhất ở chỗ các tia gom lại
      out.push(poly([B, hi.hit, lo.hit], {fill: '#FFE08A', close: true, o: 0.3}), poly(I && seen && q > 0 ? [hi.hit, I, lo.hit] : [hi.hit, hi.out, lo.out, lo.hit], {fill: '#FFE08A', close: true, o: 0.3}));
      // thân kính thủy tinh: hội tụ dày ở giữa, phân kì dày ở mép
      const g = sign > 0 ? 17 : 5;
      const e = sign > 0 ? 1.5 : 15;
      out.push({t: 'path', d: `M${ox - e} ${oy - hh} Q${ox - (sign > 0 ? 2 * g : 2 * g - e)} ${oy} ${ox - e} ${oy + hh} L${ox + e} ${oy + hh} Q${ox + (sign > 0 ? 2 * g : 2 * g - e)} ${oy} ${ox + e} ${oy - hh} Z`, fill: '#9CCBEA', grad: ['#6FA9D2', '#D8EEFA', '#8FC3E4'], gdir: 'h', stroke: '#3F7CA8', w: 1.8, o: 0.72});
      out.push({t: 'path', d: `M${ox - e - (sign > 0 ? 6 : -5)} ${oy - hh * 0.62} Q${ox - g * 0.75} ${oy} ${ox - e - (sign > 0 ? 6 : -5)} ${oy + hh * 0.5}`, stroke: '#FFFFFF', w: 2.6, o: 0.8}, ln(ox, oy - hh, ox, oy + hh, {stroke: '#3F7CA8', w: 1, dash: '4 5', o: 0.7}));
      const lab = labeler(W, H);
      lab.block(0, H - 30, W, H);
      lab.block(ox - 16, oy - hh, ox + 16, oy + hh);
      rays.forEach((r) => {
        out.push(...ray(B, r.hit, r.col), ...ray(r.hit, r.end, r.col));
        lab.line(B, r.hit, r.end);
        // ảnh ảo: kéo dài ngược tia ló, gặp nhau tại B′
        if (I && q < 0) out.push(ln(r.hit[0], r.hit[1], I[0], I[1], {stroke: r.col, w: 1.4, dash: '5 5', o: 0.7}));
      });
      // phần kéo dài của tia qua tiêu điểm khi F không nằm trên chính tia sáng
      if (rays[2] && (sign < 0 || p.d < p.f)) out.push(ln(...(sign < 0 ? rays[2].hit : B), X(-sign * p.f), oy, {stroke: C.blue, w: 1.3, dash: '3 5', o: 0.55}));
      if (sign < 0) out.push(ln(ox, B[1], X(-p.f), oy, {stroke: C.red, w: 1.3, dash: '3 5', o: 0.55}));
      const wick = (x: number, y: number) => lab.block(x - 13, oy, x + 13, y);
      out.push(...candle(A[0], oy, B[1], 1, t));
      wick(A[0], B[1]);
      if (I && seen) {
        // ảnh thật hứng được trên màn; ảnh ảo chỉ có khung nét mảnh, không có màn
        out.push(q > 0 ? {t: 'rect', x: I[0] + side * 12 - 2.5, y: Math.min(oy, I[1]) - 10, w: 5, h: Math.abs(I[1] - oy) + 20, fill: '#FBF9F4', stroke: '#8E99A8', sw: 1.2} : {t: 'rect', x: I[0] - 15, y: Math.min(oy, I[1]) - 5, w: 30, h: Math.abs(I[1] - oy) + 10, stroke: C.purple, sw: 1.4, rx: 5, o: 0.6});
        out.push(...candle(I[0], oy, I[1], q > 0 ? 0.8 : 0.42, t));
        wick(I[0], I[1]);
      }
      for (const s of [-2, 2]) if (Math.abs(s * p.f * kx) < 300) out.push(ln(X(s * p.f), oy - 5, X(s * p.f), oy + 5, {stroke: C.orange, w: 1.6}));
      out.push(dot(X(-p.f), oy, 4, C.orange), dot(X(p.f), oy, 4, C.orange));
      // đầu ngọn lửa ghi phía ngoài, chân nến ghi phía bên kia trục chính
      const first = (spots: Spot[], good: (y: number) => boolean) => [...spots.filter((q) => good(q[1])), ...spots.filter((q) => !good(q[1]))];
      const tag = (x: number, y: number, foot: string, tip: string, fill: string) => out.push(lab.put(tip, first(near(x, y, 8), (v) => v > y === y > oy), {fill}), lab.put(foot, first(near(x, oy, 11), (v) => v > oy !== y > oy), {fill}));
      tag(A[0], B[1], 'A', 'B', C.ink);
      if (I && seen) tag(I[0], I[1], 'A′', 'B′', C.purple);
      out.push(lab.put('F', near(X(-p.f), oy, 12), {fill: C.orange}), lab.put('F′', near(X(p.f), oy, 12), {fill: C.orange}), lab.put('O', near(ox, oy, 22).slice(4), {size: 13}));
      for (const s of [-2, 2]) if (Math.abs(s * p.f * kx) < 300) out.push(lab.put('2f', near(X(s * p.f), oy, 12), {size: 12, bold: false, fill: C.orange}));
      const say = nature(p);
      out.push(txt(W / 2, H - 11, `${say[0].toUpperCase()}${say.slice(1)}${I && !seen ? ` (cách kính ${f1(Math.abs(q))} cm, cao ${f1(Math.abs(k) * p.h)} cm, ngoài khung)` : ''}`, {size: 14.5, bold: true, fill: C.purple, halo: true}), gripMark(A[0], (oy + B[1]) / 2));
      return out;
    },
    readouts: [
      {label: 'Vị trí ảnh d′', value: (p) => (image(p, sign).far ? 'vô cực' : `${f2(image(p, sign).q)} cm`)},
      {label: 'Số phóng đại k', value: (p) => (image(p, sign).far ? '–' : f2(image(p, sign).k))},
      {label: 'Chiều cao ảnh A′B′', value: (p) => (image(p, sign).far ? '–' : `${f2(Math.abs(image(p, sign).k) * p.h)} cm`)},
      {label: 'Tính chất ảnh', value: nature},
      {label: 'Độ tụ', value: (p) => `${f2((sign * 100) / p.f)} dp`},
    ],
    ...(sign < 0 ? {why: 'Kính phân kì làm chùm tia xòe rộng hơn nên các tia ló không gặp nhau. Kéo dài chúng ngược lại thì gặp nhau ở cùng phía với vật, vì vậy ảnh của vật thật luôn là ảnh ảo, cùng chiều và nhỏ hơn vật.'} : {}),
    tell: (p) => {
      const [here, there] = side > 0 ? ['bên trái', 'bên phải'] : ['bên phải', 'bên trái'];
      const x = p.d / p.f;
      if (sign < 0) return x > 1 ? `Cây nến đứng ${here} kính. Kính mỏng ở giữa bẻ các tia xòe rộng ra, nên nhìn qua kính chỉ thấy ảnh ảo cùng chiều, nhỏ hơn hẳn và ở gần kính hơn.` : x >= 0.3 ? `Cây nến đứng ${here} kính, trong khoảng tiêu cự. Ảnh vẫn là ảnh ảo, cùng chiều và nhỏ hơn cây nến thật.` : 'Cây nến đã sát kính. Tia sáng vẫn bị bẻ xòe ra nên ảnh vẫn ảo và cùng chiều, nhưng giờ chỉ nhỏ hơn cây nến thật một chút.';
      if (image(p, sign).far) return 'Cây nến đứng đúng tiêu điểm. Các tia đi qua kính rồi chạy song song như hai thanh ray, không gặp nhau, nên không hứng được ảnh ở đâu cả.';
      if (x < 1) return 'Cây nến đã vào trong tiêu cự nên tia ló vẫn xòe ra, không hứng được ảnh trên màn. Nhìn qua kính thấy ảnh ảo cùng chiều, to hơn vật, như khi soi kính lúp.';
      if (Math.abs(x - 2) < 0.01) return `Cây nến cách kính đúng hai lần tiêu cự. Kính gom ánh sáng lại ở ${there}, cho ảnh thật lật ngược, to bằng vật và cũng cách kính hai lần tiêu cự.`;
      return x > 2 ? `Cây nến đứng xa kính. Kính dày ở giữa gom ánh sáng lại ở ${there}, gần tiêu điểm, cho ảnh thật lật ngược và nhỏ hơn vật; nến càng xa, ảnh càng nhỏ.` : `Cây nến đã gần tiêu điểm. Kính vẫn gom được ánh sáng nhưng phải ra xa ở ${there} các tia mới gặp nhau, nên ảnh thật lật ngược và to hơn vật.`;
    },
    grip: {key: 'd', name: 'cây nến'},
    tryIt: sign > 0 ? 'Dời vật từ xa lại gần: dừng ở 2f, ở f, rồi vào trong tiêu cự.' : 'Dời vật ra xa rồi lại gần kính và theo dõi ảnh.',
    see: sign > 0 ? 'Ngoài f có ảnh thật ngược chiều; vào trong f ảnh thành ảo và lớn hơn vật.' : 'Ảnh luôn là ảnh ảo, cùng chiều, nhỏ hơn vật và nằm trong khoảng tiêu cự.',
    note: 'Thấu kính mỏng, tia sáng gần trục. d′ dương là ảnh thật, âm là ảnh ảo. Chiều dọc và chiều ngang vẽ theo hai tỉ lệ khác nhau.',
  };
}

// ------------------------------------------------------------------ gương phẳng
/** Gương quay thêm m quanh điểm tới, tia tới đứng yên: góc tới thật là i + m (dấu âm: tia tới nằm bên kia pháp tuyến). Chặn ở 85° để tia không chui ra sau gương. */
export const mirrorTurn = (p: P) => Math.max(-85 - p.i, Math.min(85 - p.i, p.m ?? 0));
export const incidence = (p: P) => Math.abs(p.i + mirrorTurn(p));
export function mirrorScene(fig: Fig): SceneData {
  const {phi, dir} = fig as unknown as {phi: number; dir: 1 | -1};
  const [H, R, half] = [420, 160, 186];
  const n: XY = [Math.cos(rad(phi)), Math.sin(rad(phi))];
  const u: XY = [n[1], -n[0]];
  // phía trước gương còn chỗ cho đèn, phía sau còn chỗ cho ảnh S′
  const o: XY = [W / 2 - n[0] * 22, H / 2 - n[1] * 22];
  /** điểm cách I một khoảng r, lệch góc a (độ) so với pháp tuyến lúc đầu, dương về phía đèn */
  const at = (a: number, r: number): XY => {
    const x = rad(a) * dir;
    return [o[0] + (u[0] * Math.sin(x) + n[0] * Math.cos(x)) * r, o[1] + (u[1] * Math.sin(x) + n[1] * Math.cos(x)) * r];
  };
  return {
    viewBox: [W, H],
    sliders: [slider('i', 'Góc tới i khi gương chưa quay', '°', 0, 85, 1, fig.num.i), slider('m', 'Quay gương thêm, giữ nguyên tia tới', '°', -20, 20, 1, 0)],
    toggles: [{key: 'img', label: 'Hiện ảnh của nguồn sáng S', value: false}],
    draw: (p) => {
      const m = mirrorTurn(p);
      const inc = incidence(p);
      const same = inc < 1;
      const A = at(p.i, R);
      const back = -p.i - 2 * m;
      const [m0, m1] = [at(-90 - m, half), at(90 - m, half)];
      const nn: XY = [(at(-m, 1)[0] - o[0]), (at(-m, 1)[1] - o[1])];
      const deep = (q: XY, d: number): XY => [q[0] - nn[0] * d, q[1] - nn[1] * d];
      const side = (m1[0] - m0[0]) * nn[1] - (m1[1] - m0[1]) * nn[0] > 0 ? 1 : -1;
      // chiếu vuông góc: tia phản xạ trùng tia tới, vẽ lệch 6 px để thấy cả hai chiều
      const slip = same ? 6 : 0;
      const off = (q: XY): XY => [q[0] + ((m0[0] - m1[0]) / (2 * half)) * slip, q[1] + ((m0[1] - m1[1]) / (2 * half)) * slip];
      const B = off(at(back, R));
      const N = at(-m, R + 14);
      const lab = labeler(W, H);
      const out: Shape[] = [];
      if (Math.abs(m) >= 1) out.push(ln(...at(-90, half), ...at(90, half), {stroke: '#7D8896', w: 2, dash: '7 6', o: 0.6}), ln(...o, ...at(-p.i, R), {stroke: C.orange, w: 1.8, dash: '6 6', o: 0.6}));
      out.push(...support(...deep(m0, 11), ...deep(m1, 11), side),
        // tấm gương: lớp bạc phía sau, mặt kính sáng phía trước
        poly([m0, m1, deep(m1, 11), deep(m0, 11)], {fill: '#BFD9E8', stroke: '#5C7F9E', w: 1.4, close: true}), poly([deep(m0, 7), deep(m1, 7), deep(m1, 11), deep(m0, 11)], {fill: '#7D8896', close: true}), ln(...m0, ...m1, {stroke: '#FFFFFF', w: 2, o: 0.8}),
        ...protractor(o, Math.atan2(nn[1], nn[0]), 62), ln(...o, ...N, {stroke: C.grey, w: 1.6, dash: '6 5'}), ...ray(A, o, C.red, 3), ...ray(off(o), B, C.orange, 3), ...laser(A, o), dot(...o, 4));
      lab.line(at(p.i, R + 44), o, B);
      lab.block(at(p.i, R + 20)[0] - 18, at(p.i, R + 20)[1] - 18, at(p.i, R + 20)[0] + 18, at(p.i, R + 20)[1] + 18);
      lab.line(m0, m1);
      lab.line(deep(m0, 9), deep(m1, 9));
      lab.line(deep(m0, 18), deep(m1, 18));
      lab.line(o, N);
      if (p.img === 1) {
        // ảnh nằm trên đường kéo dài của tia phản xạ, cách I đúng bằng nguồn S
        const S2: XY = at(back + 180, R);
        const foot: XY = [(A[0] + S2[0]) / 2, (A[1] + S2[1]) / 2];
        out.push(ln(...o, ...S2, {stroke: C.orange, w: 1.6, dash: '6 5'}), ln(...A, ...S2, {stroke: C.purple, w: 1.4, dash: '3 5'}), dot(...S2, 5, C.purple));
        lab.line(o, S2, A);
        out.push(lab.put('S′', near(...S2, 10), {fill: C.purple}));
        if (inc > 12) out.push(dot(...foot, 3, C.purple), lab.put('H', near(...foot, 10), {fill: C.purple, size: 13}));
      }
      const arc = (a: number, b: number, r: number, col: string) => out.push(poly(Array.from({length: 13}, (_, k) => at(a + ((b - a) * k) / 12, r)), {stroke: col, w: 2, close: false}));
      if (!same) arc(-m, p.i, 40, C.red), arc(-m, back, 46, C.orange);
      out.push(lab.put('S', near(...A, 13), {fill: C.red}), lab.put('N', near(...N, 8), {fill: C.grey}), lab.put('I', near(...deep(o, 30), 0).slice(0, 4)));
      // góc hẹp quá thì chữ dời ra ngoài hai tia
      const spots = (a: number): Spot[] => [[(a - m) / 2, 84], [(a - m) / 2, 104], [(a - m) / 2, 126], [a + 18 * Math.sign(a + m), 100], [a + 24 * Math.sign(a + m), 118], [a + 30 * Math.sign(a + m), 90]].map(([q, r]) => [at(q, r)[0], at(q, r)[1] + 5]);
      if (same) out.push(lab.put('i = i′ = 0°', [[...at(28 - m, 105)], [...at(-28 - m, 105)]] as Spot[], {fill: C.red}));
      else out.push(lab.put(`i = ${f1(inc)}°`, spots(p.i), {fill: C.red}), lab.put(`i′ = ${f1(inc)}°`, spots(back), {fill: C.orange}));
      out.push(gripMark(...A));
      return out;
    },
    readouts: [
      {label: 'Góc tới i', value: (p) => `${f1(incidence(p))}°`},
      {label: 'Góc phản xạ i′', value: (p) => `${f1(incidence(p))}°`},
      {label: 'Góc giữa tia tới và tia phản xạ', value: (p) => `${f1(2 * incidence(p))}°`},
      {label: 'Góc giữa tia tới và mặt gương', value: (p) => `${f1(90 - incidence(p))}°`},
      {label: 'Tia phản xạ đã quay', value: (p) => (Math.abs(mirrorTurn(p)) < 0.5 ? 'gương chưa quay' : `${f1(2 * Math.abs(mirrorTurn(p)))}° khi gương quay ${f1(Math.abs(mirrorTurn(p)))}°`)},
    ],
    tell: (p) => {
      const inc = incidence(p);
      const hit = inc < 1 ? 'Đèn chiếu vuông góc vào gương nên tia sáng bật ngược lại đúng đường cũ' : inc < 25 ? 'Tia sáng đi gần dọc pháp tuyến, chạm gương rồi bật ra phía bên kia, hai tia khép góc hẹp' : inc < 65 ? 'Tia sáng đi chéo tới gương rồi bật chéo ra phía bên kia pháp tuyến' : 'Tia sáng đi là là mặt gương rồi lướt tiếp gần như thẳng, như viên sỏi ném thia lia';
      const more = Math.abs(mirrorTurn(p)) >= 0.5 ? 'Đèn đứng yên, chỉ gương quay, mà tia phản xạ quay nhiều gấp đôi gương.' : p.img === 1 ? 'Kéo dài tia phản xạ ra sau gương thì gặp ảnh S′, xa gương đúng bằng đèn thật.' : inc < 1 ? 'Giống quả bóng thả rơi thẳng xuống nền thì nảy thẳng lên.' : 'Tới nghiêng bao nhiêu thì bật ra nghiêng bấy nhiêu, như bóng đập xuống nền.';
      return `${hit}. ${more}`;
    },
    grip: {key: 'i', name: 'đèn laser', alt: [{key: 'm', name: 'mép gương', at: (p) => at(-90 - mirrorTurn(p), half - 26)}]},
    tryIt: 'Quay tia tới lại gần rồi ra xa pháp tuyến. Sau đó giữ yên đèn, chỉ quay gương và xem tia phản xạ quay bao nhiêu.',
    see: 'Góc phản xạ luôn bằng góc tới. Tia phản xạ như đi ra từ S′, đối xứng với S qua gương.',
    note: 'Góc tới tính từ pháp tuyến IN, không tính từ mặt gương. Gương quay một góc thì pháp tuyến quay theo góc đó, nên tia phản xạ quay gấp đôi.',
  };
}

// ------------------------------------------------------------------ khúc xạ
export const snell = (p: P) => {
  const s = (p.n1 * Math.sin(rad(p.i))) / p.n2;
  const crit = p.n1 > p.n2 ? deg(Math.asin(p.n2 / p.n1)) : null;
  return {r: s <= 1 ? deg(Math.asin(s)) : null, crit};
};
/** phần năng lượng sáng bị phản xạ ở mặt phân cách (ánh sáng thường, công thức Fresnel); 1 khi phản xạ toàn phần */
export const reflectedPart = (p: P) => {
  const {r} = snell(p);
  if (r === null) return 1;
  const [a, b] = [Math.cos(rad(p.i)), Math.cos(rad(r))];
  return (((p.n1 * a - p.n2 * b) / (p.n1 * a + p.n2 * b)) ** 2 + ((p.n1 * b - p.n2 * a) / (p.n1 * b + p.n2 * a)) ** 2) / 2;
};
export function refractionScene(fig: Fig): SceneData {
  const side = fig.side as 1 | -1;
  const H = 390;
  const [ox, oy, R] = [W / 2, 195, 142];
  /** màu và tên môi trường theo chiết suất */
  const medium = (n: number): [string[], string] => (n < 1.05 ? [['#F4F8FA', '#E6EFF4'], 'không khí'] : n < 1.42 ? [['#B8DDF2', '#6FB2DB'], n > 1.3 && n < 1.36 ? 'nước' : 'chất trong suốt'] : n < 1.95 ? [['#C4E6DC', '#86C2B2'], 'thủy tinh'] : [['#D9D3EE', '#A99BD6'], n < 2.35 ? 'tinh thể' : 'kim cương']);
  /** vân của môi trường: gợn sáng trong chất lỏng, vệt bóng chéo trong chất rắn, không khí để trống */
  const grain = (n: number, y0: number): Shape[] => (n < 1.05 ? [] : [0, 1, 2, 3, 4, 5].map((i): Shape => {
    const [x, y] = [30 + i * 108, y0 + 58 + ((i * 47) % 96)];
    return n < 1.42 ? {t: 'path', d: `M${x} ${y} q14 -7 28 0 t28 0`, stroke: '#FFFFFF', w: 1.8, o: 0.5} : ln(x, y + 26, x + 34, y - 8, {stroke: '#FFFFFF', w: i % 2 ? 2.4 : 5, o: 0.28});
  }));
  return {
    viewBox: [W, H],
    sliders: [slider('i', 'Góc tới i', '°', 0, 89, 1, fig.num.i), slider('n1', 'Chiết suất môi trường trên n₁', '', 1, 2.5, 0.01, fig.num.n1), slider('n2', 'Chiết suất môi trường dưới n₂', '', 1, 2.5, 0.01, fig.num.n2)],
    draw: (p) => {
      const {r, crit} = snell(p);
      const part = reflectedPart(p);
      const a = rad(p.i);
      const A: XY = [ox + side * R * Math.sin(a), oy - R * Math.cos(a)];
      const B: XY = [ox - side * (R + 20) * Math.sin(a), oy - (R + 20) * Math.cos(a)];
      const lab = labeler(W, H);
      lab.block(0, H - 30, W, H);
      const out: Shape[] = [{t: 'rect', x: 0, y: 0, w: W, h: oy, fill: medium(p.n1)[0][0], grad: medium(p.n1)[0], o: 0.9}, {t: 'rect', x: 0, y: oy, w: W, h: H - oy, fill: medium(p.n2)[0][1], grad: medium(p.n2)[0], o: 0.9}, ...grain(p.n1, 0), ...grain(p.n2, oy), ln(0, oy + 2, W, oy + 2, {stroke: '#FFFFFF', w: 2, o: 0.7}), ln(0, oy, W, oy, {stroke: '#3F6E8E', w: 2}), ...protractor([ox, oy], -Math.PI / 2, 66, true), ln(ox, 14, ox, H - 36, {stroke: C.grey, w: 1.6, dash: '6 5'})];
      // tia phản xạ sáng dần theo đúng phần năng lượng nó mang; chiếu vuông góc thì trùng tia tới nên vẽ lệch một chút
      const slip = p.i < 1.5 ? -side * 6 : 0;
      if (part > 1e-4) out.push(...ray([ox + slip, oy], [B[0] + slip, B[1]], C.orange, 1.4 + 1.6 * part, 0.25 + 0.75 * Math.sqrt(part)));
      out.push(...ray(A, [ox, oy], C.red, 3), ...laser(A, [ox, oy]));
      lab.line([ox + side * (R + 44) * Math.sin(a), oy - (R + 44) * Math.cos(a)], [ox, oy], B);
      lab.line([ox, 14], [ox, H - 36]);
      const arc = (from: number, to: number, col: string) => out.push(poly(Array.from({length: 13}, (_, k): XY => {
        const x = from + ((to - from) * k) / 12;
        return [ox + 44 * Math.sin(x), oy - 44 * Math.cos(x)];
      }), {stroke: col, w: 2, close: false}));
      const b = r === null ? 0 : rad(r);
      if (r !== null) {
        const E: XY = [ox - side * (R + 16) * Math.sin(b), oy + (R + 16) * Math.cos(b)];
        out.push(...ray([ox, oy], E, C.blue, 1.6 + 1.6 * (1 - part), 0.35 + 0.65 * (1 - part)));
        lab.line([ox, oy], E);
      }
      out.push(dot(ox, oy, 4));
      const name = (y: number, n: number, s: string) => {
        out.push(txt(16, y, `${s} = ${f2(n)} (${medium(n)[1]})`, {size: 14.5, bold: true, anchor: 'start'}));
        lab.block(12, y - 14, 190, y + 6);
      };
      name(26, p.n1, 'n₁');
      name(oy + 30, p.n2, 'n₂');
      // chữ số góc nằm giữa tia và pháp tuyến, hẹp quá thì sang ngoài tia
      const spots = (x: number, dn: 1 | -1, way: 1 | -1): Spot[] => [[x / 2, 84], [x / 2, 108], [x / 2, 130], [x + 0.32, 96], [x + 0.42, 118], [-0.35, 100]].map(([q, k]) => [ox + way * side * k * Math.sin(q), oy + dn * k * Math.cos(q) + 5]);
      if (p.i >= 1) arc(0, side * a, C.red);
      out.push(lab.put(`i = ${f1(p.i)}°`, spots(a, -1, 1), {fill: C.red}));
      if (r !== null) {
        if (r >= 1) arc(Math.PI, Math.PI + side * b, C.blue);
        out.push(lab.put(`r = ${f1(r)}°`, spots(b, 1, -1), {fill: C.blue}));
      }
      const same = Math.abs(p.n1 - p.n2) < 1e-9;
      out.push(txt(W / 2, H - 12, r === null ? 'Phản xạ toàn phần: không còn tia khúc xạ' : same || p.i === 0 ? 'Tia sáng truyền thẳng' : p.n2 > p.n1 ? 'Tia khúc xạ lại gần pháp tuyến' : `Tia khúc xạ ra xa pháp tuyến${crit ? ` (góc tới hạn ${f1(crit)}°)` : ''}`, {size: 14.5, bold: true, fill: r === null ? C.red : C.green, halo: true}), gripMark(A[0], A[1]));
      return out;
    },
    readouts: [
      {label: 'Góc khúc xạ r', value: (p) => (snell(p).r === null ? 'không có (phản xạ toàn phần)' : `${f2(snell(p).r!)}°`)},
      {label: 'n₁ sin i', value: (p) => f2(p.n1 * Math.sin(rad(p.i)))},
      {label: 'Góc tới hạn', value: (p) => (snell(p).crit === null ? `${HIDE}không có (n₁ không lớn hơn n₂)` : `${f1(snell(p).crit!)}°`)},
      {label: 'Phần ánh sáng bị phản xạ', value: (p) => `${f1(100 * reflectedPart(p))} %`},
      {label: 'Tốc độ ánh sáng phía trên và phía dưới', value: (p) => `${sci(3e8 / p.n1)} m/s; ${sci(3e8 / p.n2)} m/s`},
    ],
    tell: (p) => {
      const {r, crit} = snell(p);
      const [up, dn] = [medium(p.n1)[1], medium(p.n2)[1]];
      if (Math.abs(p.n1 - p.n2) < 1e-9) return 'Hai môi trường cùng chiết suất nên tia sáng đi thẳng một mạch, không đổi tốc độ, không đổi hướng, như không có ranh giới nào.';
      if (r === null) return `Tia sáng trong ${up} tới mặt phân cách quá nghiêng, vượt góc tới hạn. Không chút ánh sáng nào lọt sang ${dn}, tất cả bật lại như gặp một tấm gương.`;
      if (p.i < 1) return `Tia sáng đi vuông góc từ ${up} xuống ${dn} nên cứ thế đi thẳng, chỉ đổi tốc độ chứ không đổi hướng.`;
      if (p.n2 > p.n1) return `Tia sáng đi xiên từ ${up} xuống ${dn} và chậm lại nên gãy khúc, chúc về gần pháp tuyến. Một phần ${p.i > 70 ? 'khá lớn' : 'nhỏ'} ánh sáng bật ngược lên trên.`;
      return crit! - p.i < 6 ? `Góc tới đã sát góc tới hạn: tia sang ${dn} nằm gần rạp xuống mặt phân cách và yếu đi, tia bật lại mạnh lên. Nghiêng thêm chút nữa là tia khúc xạ mất hẳn.` : `Tia sáng đi xiên từ ${up} xuống ${dn} và chạy nhanh hơn nên gãy khúc, choãi ra xa pháp tuyến. Một phần nhỏ ánh sáng bật ngược lên trên.`;
    },
    grip: {key: 'i', name: 'đèn laser'},
    tryIt: 'Đặt n₁ lớn hơn n₂ rồi tăng dần góc tới.',
    see: 'Qua góc tới hạn thì tia khúc xạ biến mất, toàn bộ ánh sáng bị phản xạ.',
    note: 'Chiết suất tham khảo: không khí 1,00; nước 1,33; thủy tinh khoảng 1,5. Tia phản xạ mờ luôn có khi còn khúc xạ, trừ khi hai chiết suất bằng nhau; độ sáng của nó vẽ theo phần ánh sáng thật sự bị phản xạ.',
  };
}

// ------------------------------------------------------------------ đồ thị chuyển động
export const valueAt = (pts: UV[], u: number) => {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (u - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0] || 1);
  return pts[pts.length - 1][1];
};
/** diện tích có dấu và tổng độ lớn dưới đồ thị từ đầu tới u (từng đoạn thẳng, tách ở chỗ đổi dấu) */
export const areaTo = (pts: UV[], u: number) => {
  let [sum, abs] = [0, 0];
  for (let i = 1; i < pts.length && pts[i - 1][0] < u; i++) {
    const [a, ya] = pts[i - 1];
    const b = Math.min(u, pts[i][0]);
    const yb = valueAt(pts, b);
    sum += ((ya + yb) / 2) * (b - a);
    abs += ya * yb >= 0 ? (Math.abs(ya + yb) / 2) * (b - a) : ((ya * ya + yb * yb) / (2 * Math.abs(ya - yb))) * (b - a);
  }
  return {sum, abs};
};
export const slopeAt = (pts: UV[], u: number, poly: boolean) => {
  const [lo, hi] = [pts[0][0], pts[pts.length - 1][0]];
  if (poly) {
    const i = Math.min(pts.length - 1, Math.max(1, pts.findIndex((p) => p[0] > u + 1e-9) === -1 ? pts.length - 1 : pts.findIndex((p) => p[0] > u + 1e-9)));
    return (pts[i][1] - pts[i - 1][1]) / (pts[i][0] - pts[i - 1][0] || 1);
  }
  const h = (hi - lo) / 24;
  const [a, b] = [Math.max(lo, u - h), Math.min(hi, u + h)];
  return (valueAt(pts, b) - valueAt(pts, a)) / (b - a || 1);
};
const niceStep = (span: number) => {
  const e = 10 ** Math.floor(Math.log10(span / 5));
  return [1, 2, 5, 10].map((k) => k * e).find((s) => span / s <= 6.5) ?? 10 * e;
};
/** hệ trục có vạch số */
const frame = (ox: number, oy: number, w: number, h: number, X: number, Y: number, neg: boolean, xl: string, yl: string): Shape[] => {
  const low = neg ? oy + h : oy;
  const out: Shape[] = [];
  const [sx, sy] = [niceStep(X), niceStep(Y)];
  const word: Shape[] = [];
  const unit = (l: string) => /\(([^()]*)\)$/.exec(l)?.[1] ?? '';
  for (let x = sx; x <= X * 1.0001; x += sx) out.push(ln(ox + (x / X) * w, low, ox + (x / X) * w, oy - h, {stroke: C.light, w: 1, aid: true})), word.push(ln(ox + (x / X) * w, oy - 3, ox + (x / X) * w, oy + 3, {stroke: C.ink, w: 1.2, aid: true}), txt(ox + (x / X) * w, oy + 16, sig4(x), {size: 12, tick: [unit(xl), x]}));
  for (let y = neg ? -Math.floor(Y / sy) * sy : sy; y <= Y * 1.0001; y += sy) if (Math.abs(y) > 1e-9) out.push(ln(ox, oy - (y / Y) * h, ox + w, oy - (y / Y) * h, {stroke: C.light, w: 1, aid: true})), word.push(ln(ox - 3, oy - (y / Y) * h, ox + 3, oy - (y / Y) * h, {stroke: C.ink, w: 1.2, aid: true}), txt(ox - 7, oy - (y / Y) * h + 4, sig4(y), {size: 12, anchor: 'end', tick: [unit(yl), y]}));
  return [...out, arrow(ox, oy, ox + w + 22, oy, C.ink, 1.8), arrow(ox, low, ox, oy - h - 20, C.ink, 1.8), ...word, txt(ox + w + 24, oy + 33, xl, {size: 13, bold: true, anchor: 'end'}), txt(ox + 9, oy - h - 12, yl, {size: 13, bold: true, anchor: 'start'}), txt(ox - 8, oy + 16, 'O', {size: 12, anchor: 'end'})];
};
export function motionScene(fig: Fig): SceneData {
  const pts = fig.pts as UV[];
  const poly1 = fig.poly as boolean;
  const [u0, u1] = [pts[0][0], pts[pts.length - 1][0]];
  const neg = pts.some((p) => p[1] < -0.02);
  const H = 440;
  const PLAY = 8;
  const uOf = (p: P, t: number) => u0 + (u1 - u0) * Math.min(1, t / PLAY + p.c / 100);
  const [ox, w] = [64, 520];
  const [h, oy] = neg ? [120, 165] : [240, 282];
  const at = ([u, v]: UV): XY => [ox + u * w, oy - v * h];
  // đề đi đường dài đọc theo km và giờ, không đổi ra mét và giây
  const [ut, ux] = fig.unit === 'km' ? ['h', 'km'] : ['s', 'm'];
  const [uv, ua] = [`${ux}/${ut}`, `${ux}/${ut}²`];
  const unitOf: Record<string, string> = {v: uv, x: ux, a: ua};
  const now = (p: P, t: number) => {
    const u = uOf(p, t);
    const A = areaTo(pts, u);
    return {u, time: u * p.X, y: valueAt(pts, u) * p.Y, slope: (slopeAt(pts, u, poly1) * p.Y) / p.X, area: A.sum * p.X * p.Y, path: A.abs * p.X * p.Y};
  };
  // xe chạy trên đường thẳng phía dưới: vị trí, vận tốc, gia tốc đều tính từ chính đồ thị (đơn vị theo trục)
  const posAt = (q: string, u: number) => (q === 'x' ? valueAt(pts, u) : q === 'v' ? areaTo(pts, u).sum : twice(pts, u));
  const velAt = (q: string, u: number) => (q === 'x' ? slopeAt(pts, u, poly1) : q === 'v' ? valueAt(pts, u) : areaTo(pts, u).sum);
  const bend = (u1 - u0) / 12;
  const accAt = (q: string, u: number) => (q === 'a' ? valueAt(pts, u) : q === 'v' ? slopeAt(pts, u, poly1) : poly1 ? 0 : (slopeAt(pts, Math.min(u1, u + bend), false) - slopeAt(pts, Math.max(u0, u - bend), false)) / (2 * bend));
  const scan = (f: (q: string, u: number) => number) => Object.fromEntries(['x', 'v', 'a'].map((q) => [q, Array.from({length: 61}, (_, i) => f(q, u0 + ((u1 - u0) * i) / 60))]));
  const [where, fast, push] = [scan(posAt), scan(velAt), scan(accAt)];
  const top = (v: number[]) => Math.max(1e-9, ...v.map(Math.abs));
  /** xe đang làm gì: đứng yên, đều, nhanh dần, chậm dần, và về phía nào */
  const phase = (q: string, u: number) => {
    const v = velAt(q, u) / top(fast[q]);
    const a = accAt(q, u) / top(push[q]);
    const still = Math.abs(v) < 0.02;
    const even = Math.abs(a) < (poly1 ? 0.02 : 0.12);
    return {dir: Math.sign(still ? a : v) || 1, do: still ? (even || u > u1 - 1e-6 ? 'dừng' : 'nhanh') : even ? 'đều' : a * v > 0 ? 'nhanh' : 'chậm'};
  };
  const q0 = ['v', 'x', 'a'].includes(fig.q as string) ? (fig.q as string) : 'v';
  return {
    viewBox: [W, H],
    choices: [{key: 'q', label: 'Trục tung là', value: q0, options: [['v', 'Vận tốc v'], ['x', 'Toạ độ x'], ['a', 'Gia tốc a']]}],
    sliders: [slider('X', 'Thời gian ở đầu trục hoành', ut, 1, 60, 1, fig.num.X), slider('Y', 'Giá trị ở đầu trục tung', '', 1, 100, 1, fig.num.Y), slider('c', 'Bắt đầu chạy từ', '% đồ thị', 0, 95, 1, 0)],
    grip: {key: 'c', name: 'điểm trên đồ thị', release: 'play', at: (p, _s, t) => [ox + uOf(p, t) * w, oy], show: (p, _s, t) => at([uOf(p, t), valueAt(pts, uOf(p, t))])},
    time: {max: PLAY, autoplay: true, label: 'Chạy theo đồ thị'},
    draw: (p, t, s) => {
      const n = now(p, t);
      const cur = at([n.u, n.y / p.Y]);
      const fill = [...pts.filter((q) => q[0] < n.u), [n.u, n.y / p.Y] as UV];
      const out: Shape[] = [...frame(ox, oy, w, h, p.X, p.Y, neg, `t (${ut})`, `${s.q} (${unitOf[s.q]})`)];
      if (s.q !== 'x' && n.u > u0) out.push(poly([[ox + u0 * w, oy], ...fill.map(at), [cur[0], oy]], {fill: '#3B82F6', grad: ['#7FB0F5', '#DCE9FC'], o: 0.55, close: true}));
      out.push(poly(pts.map(at), {stroke: C.blue, w: 3.4, close: false}));
      // tiếp tuyến: độ dốc là đại lượng cần đọc; không vẽ ra ngoài đoạn đã có đồ thị
      const k = slopeAt(pts, n.u, poly1) * (h / w);
      const L = 46 / Math.hypot(1, k);
      const [l, r] = [Math.min(L, cur[0] - ox - u0 * w), Math.min(L, ox + u1 * w - cur[0])];
      out.push(ln(cur[0] - l, cur[1] + k * l, cur[0] + r, cur[1] - k * r, {stroke: C.orange, w: 2.6}), ln(cur[0], cur[1], cur[0], oy, {stroke: C.grey, w: 1.2, dash: '4 4'}), dot(cur[0], cur[1], 6, C.red));
      const [lo, hi] = [Math.min(0, ...where[s.q]), Math.max(0, ...where[s.q])];
      const X = (v: number) => 90 + (440 * (v - lo)) / (hi - lo || 1);
      const c = X(posAt(s.q, n.u));
      const v = velAt(s.q, n.u) / top(fast[s.q]);
      const back = phase(s.q, n.u).dir < 0 ? -1 : 1;
      const gy = 386;
      // đường nhựa có vạch, cờ mốc, chấm sơn rơi xuống sau những khoảng thời gian bằng nhau
      out.push({t: 'rect', x: 36, y: gy - 3, w: 568, h: 22, rx: 4, fill: '#6B6A68', grad: ['#7F7E7B', '#55534F']}, ln(48, gy + 8, 592, gy + 8, {stroke: '#F5E9C8', w: 1.8, dash: '14 12'}));
      out.push(ln(X(0), gy - 44, X(0), gy - 2, {stroke: '#5B616B', w: 2.4}), {t: 'path', d: `M${X(0)} ${gy - 44} h20 l-5 6 l5 6 h-20 Z`, fill: '#2E7D32'}, txt(X(0), gy - 50, 'mốc', {size: 12.5, bold: true}));
      for (let j = 0; j <= 16; j++) {
        const u = u0 + ((u1 - u0) * j) / 16;
        if (u <= n.u + 1e-9) out.push(dot(X(posAt(s.q, u)), gy + (velAt(s.q, u) < -1e-9 ? 33 : 26), 2.6, C.orange));
      }
      out.push(...car(c, gy + 4, back, c - X(0)), ...(Math.abs(v) > 0.01 ? [vec(c + back * 44, gy - 14, c + back * (56 + 24 * Math.min(1, Math.abs(v))), gy - 14, C.green, 3.2)] : []), txt(W / 2, H - 5, 'Các chấm: chỗ xe đi qua sau những khoảng thời gian bằng nhau', {size: 12, fill: '#6F6A60'}), gripMark(cur[0], cur[1]));
      return out;
    },
    readouts: [
      {label: 'Thời điểm', value: (p, t) => `${f2(now(p, t).time)} ${ut}`},
      {label: 'Vận tốc lúc này', value: (p, t) => `${f2(now(p, t).y)} ${uv}`, when: ['q', ['v']]},
      {label: 'Gia tốc (độ dốc đồ thị)', value: (p, t) => `${f2(now(p, t).slope)} ${ua}`, when: ['q', ['v']]},
      {label: 'Độ dịch chuyển (diện tích có dấu)', value: (p, t) => `${f2(now(p, t).area)} ${ux}`, when: ['q', ['v']]},
      {label: 'Quãng đường đã đi', value: (p, t) => `${f2(now(p, t).path)} ${ux}`, when: ['q', ['v']]},
      {label: 'Toạ độ lúc này', value: (p, t) => `${f2(now(p, t).y)} ${ux}`, when: ['q', ['x']]},
      {label: 'Vận tốc (độ dốc đồ thị)', value: (p, t) => `${f2(now(p, t).slope)} ${uv}`, when: ['q', ['x']]},
      {label: 'Gia tốc lúc này', value: (p, t) => `${f2(now(p, t).y)} ${ua}`, when: ['q', ['a']]},
      {label: 'Vận tốc tăng thêm (diện tích có dấu)', value: (p, t) => `${f2(now(p, t).area)} ${uv}`, when: ['q', ['a']]},
    ],
    tell: (p, t, s) => {
      const k = phase(s.q, uOf(p, t));
      const [way, rise, fall] = k.dir > 0 ? ['sang phải', 'lên', 'xuống'] : ['sang trái', 'xuống', 'lên'];
      const does: Record<string, string> = {dừng: 'Xe đang đứng yên', đều: `Xe chạy đều ${way}, các chấm cách đều như nhịp đồng hồ`, nhanh: `Xe chạy nhanh dần ${way}, các chấm giãn ra`, chậm: `Xe chạy chậm dần ${way}, các chấm sít lại`};
      const why: Record<string, Record<string, string>> = {
        v: {dừng: 'vì đường v–t chạm trục thời gian, vận tốc bằng 0', đều: 'vì đường v–t nằm ngang', nhanh: `vì đường v–t dốc ${rise}, rời xa trục thời gian`, chậm: `vì đường v–t dốc ${fall}, tiến về trục thời gian`},
        x: {dừng: 'vì đường x–t nằm ngang, thời gian trôi mà toạ độ không đổi', đều: `vì đường x–t là đoạn thẳng dốc ${rise}`, nhanh: 'vì đường x–t mỗi lúc một dốc hơn', chậm: 'vì đường x–t thoải dần'},
        a: {dừng: 'vì vận tốc đang bằng 0', đều: 'vì gia tốc bằng 0 nên vận tốc giữ nguyên', nhanh: 'vì gia tốc cùng chiều vận tốc', chậm: 'vì gia tốc ngược chiều vận tốc, như đang đạp phanh'},
      };
      return `${does[k.do]}, ${why[s.q][k.do]}.${s.q === 'v' && k.do !== 'dừng' ? (k.dir > 0 ? ' Diện tích dưới đồ thị lớn dần chính là độ dịch chuyển.' : ' Phần đồ thị dưới trục mang dấu âm, trừ bớt vào độ dịch chuyển.') : ''}`;
    },
    tryIt: 'Trước khi bấm chạy, đoán xem đoạn nào xe chạy nhanh dần, chạy đều, chậm dần.',
    see: 'Đồ thị v–t: độ dốc là gia tốc, diện tích phía dưới là độ dịch chuyển. Đồ thị x–t: độ dốc là vận tốc.',
    note: 'Đồ thị lấy đúng đường đã vẽ. Với đồ thị v–t và a–t, xe xuất phát từ mốc; với đồ thị a–t coi vận tốc ban đầu bằng 0.',
  };
}
/** độ dịch chuyển khi trục tung là gia tốc, v₀ = 0 (đơn vị theo trục) */
const twice = (pts: UV[], u: number) => {
  const n = 40;
  const a = pts[0][0];
  let s = 0;
  for (let i = 0; i < n; i++) s += (areaTo(pts, a + ((u - a) * (i + 0.5)) / n).sum * (u - a)) / n;
  return s;
};

// ------------------------------------------------------------------ năng lượng phản ứng
/** vạch số trên trục năng lượng, số 0 đặt tại mức chất đầu */
export const energyTicks = (ox: number, x1: number, lo: number, hi: number, Y: (e: number) => number): Shape[] => {
  const step = niceStep(hi - lo);
  const out: Shape[] = [];
  for (let e = Math.ceil(lo / step) * step; e < hi; e += step) out.push(ln(ox, Y(e), x1, Y(e), {stroke: C.light, w: 1, aid: true}), ln(ox - 3, Y(e), ox + 3, Y(e), {stroke: C.ink, w: 1.2, aid: true}), txt(ox - 7, Y(e) + 4, sig4(e), {size: 12, anchor: 'end', tick: ['kJ/mol', e]}));
  return out;
};
/** hệ phản ứng A–B + C → A + B–C: k = 0 chất đầu, 1 trạng thái ở đỉnh, 2 sản phẩm */
const mix3 = (x: number, y: number, k: number): Shape[] => {
  const gap = [[-15, 0, 24], [-17, 0, 17], [-24, 0, 15]][k];
  return [...(k !== 2 ? [ln(x + gap[0], y, x, y, {stroke: '#6F6A60', w: 5, dash: k === 1 ? '4 3' : undefined})] : []), ...(k !== 0 ? [ln(x, y, x + gap[2], y, {stroke: '#6F6A60', w: 5, dash: k === 1 ? '4 3' : undefined})] : []), ...ball(x + gap[0], y, 9, '#3F6FD8'), ...ball(x, y, 9, '#E2A63D'), ...ball(x + gap[2], y, 9, '#C4452E')];
};
export function energyScene(fig: Fig): SceneData {
  const pts = fig.pts as UV[];
  const v = pts.map((p) => p[1]);
  const top = Math.max(...v);
  const kt = v.indexOf(top);
  const [a, b] = [v[0], v[v.length - 1]];
  const H = 400;
  const PLAY = 6;
  const [ox, w, oy, h] = [70, 510, 340, 270];
  const n = pts.length - 1;
  const cat = (p: P) => (p.cat === 1 ? Math.max(Math.max(0, p.dH) + 0.35 * (p.Ea - Math.max(0, p.dH)), 0) : p.Ea);
  /** giữ dáng đường đã vẽ, chỉ kéo giãn hai sườn cho khớp Ea và ΔH */
  const E = (p: P, i: number, Ea: number) => (i <= kt ? ((v[i] - a) / (top - a || 1)) * Ea : p.dH + ((v[i] - b) / (top - b || 1)) * (Ea - p.dH));
  const legal = (p: P): P => ({...p, Ea: Math.max(p.Ea, p.dH + 5)});
  // trần hình không đổi theo Eₐ: cầm đỉnh đồi kéo lên xuống thì đỉnh theo đúng tay
  const EaMax = Math.max(fig.num.Ea + 20, 10 * Math.ceil(0.15 * fig.num.Ea));
  /** 0 đang leo, 1 ở đỉnh, 2 đã sang bên kia */
  const stage = (t: number) => {
    const f = Math.min(1, t / PLAY) * n;
    return f < kt * 0.88 ? 0 : f > kt + (n - kt) * 0.14 ? 2 : 1;
  };
  return {
    viewBox: [W, H],
    sliders: [slider('Ea', 'Năng lượng hoạt hóa Eₐ', 'kJ/mol', 5, EaMax, 5, fig.num.Ea), slider('dH', 'Biến thiên enthalpy ΔH', 'kJ/mol', -200, 200, 5, fig.num.dH)],
    toggles: [{key: 'cat', label: 'Thêm chất xúc tác', value: false}],
    time: {max: PLAY, autoplay: true, label: 'Tiến trình phản ứng'},
    draw: (p0, t) => {
      const p = legal(p0);
      const Ea = cat(p);
      const [lo, hi] = [Math.min(0, p.dH) - 25, Math.max(EaMax, p.Ea) * 1.06 + 4];
      const Y = (e: number) => oy - 18 - ((e - lo) / (hi - lo)) * (h - 18);
      const X = (i: number) => ox + 34 + ((pts[i][0] - pts[0][0]) / (pts[n][0] - pts[0][0])) * (w - 60);
      const line = (e: number) => pts.map((_, i): XY => [X(i), Y(E(p, i, e))]);
      const f = Math.min(1, t / PLAY) * n;
      const i = Math.min(n - 1, Math.floor(f));
      const path = line(Ea);
      const here: XY = [path[i][0] + (path[i + 1][0] - path[i][0]) * (f - i), path[i][1] + (path[i + 1][1] - path[i][1]) * (f - i)];
      const xt = X(kt);
      const xe = X(n) - 34;
      const lab = labeler(W, H);
      const out: Shape[] = [...energyTicks(ox, ox + w, lo, hi, Y), arrow(ox, oy, ox + w + 20, oy, C.ink, 1.8), arrow(ox, oy, ox, oy - h - 24, C.ink, 1.8), txt(ox + w + 20, oy + 20, 'tiến trình phản ứng', {size: 13, bold: true, anchor: 'end'}), txt(ox + 10, oy - h - 14, 'năng lượng (kJ/mol)', {size: 13, bold: true, anchor: 'start'})];
      lab.block(ox, oy - h - 28, ox + 160, oy - h - 8);
      if (p.cat === 1) out.push(poly(line(p.Ea), {stroke: C.grey, w: 2, dash: '6 5', close: false}));
      out.push(poly([...path, [path[n][0], oy - 1], [path[0][0], oy - 1]], {fill: '#C9D8B6', grad: ['#E8C9A0', '#D9DDB4', '#A9C08C'], close: true, o: 0.75}), poly(path, {stroke: '#5E7A3C', w: 3.4, close: false}));
      lab.line(...path);
      out.push(ln(X(0), Y(0), X(n), Y(0), {stroke: C.grey, w: 1.2, dash: '4 4'}), ln(xt, Y(0), xt, Y(Ea), {stroke: C.red, w: 2.6, arrow: true}));
      lab.line([X(0), Y(0)], [X(n), Y(0)]);
      lab.line([xt, Y(0)], [xt, Y(Ea)]);
      if (p.dH !== 0) {
        out.push(ln(xe, Y(0), xe, Y(p.dH), {stroke: C.green, w: 2.6, arrow: true}));
        lab.line([xe, Y(0)], [xe, Y(p.dH)]);
      }
      const mid = (x: number, y0: number, y1: number): Spot[] => [0.5, 0.25, 0.75].flatMap((k): Spot[] => [[x + 9, y0 + (y1 - y0) * k + 5, 'start'], [x - 9, y0 + (y1 - y0) * k + 5, 'end']]);
      out.push(lab.put(`Eₐ = ${f1(Ea)}`, [...mid(xt, Y(0), Y(Ea)), [xt, Y(0) + 18], [xt, Y(0) + 32]], {fill: C.red}));
      if (p.dH !== 0) out.push(lab.put(`ΔH = ${f1(p.dH)}`, [...mid(xe, Y(0), Y(p.dH)).sort((q, r) => q[0] - r[0]), [xe - 9, Y(0) - 8, 'end'], [xe - 9, Y(p.dH) + 18, 'end']], {fill: C.green}));
      out.push(lab.put('chất đầu', [[X(0) + 2, Y(0) + 19, 'start'], [X(0) + 2, Y(0) + 34, 'start']], {size: 13}), lab.put('sản phẩm', [[X(n), Y(p.dH) + 19, 'end'], [xe - 9, Y(p.dH) + 19, 'end'], [X(n), Y(p.dH) + 34, 'end'], [xe - 9, Y(p.dH) + 34, 'end']], {size: 13}));
      lab.block(here[0] - 20, here[1] - 34, here[0] + 20, here[1]);
      if (p.cat === 1) out.push(lab.put('khi không có xúc tác', [[xt + 16, Y(p.Ea) - 4, 'start'], [xt, Y(p.Ea) - 9], [xt - 16, Y(p.Ea) - 4, 'end'], [xt, Y(p.Ea) - 24], [xt, Y(p.Ea) - 44]], {size: 12.5, bold: false, fill: '#6F6A60'}));
      out.push(...mix3(here[0], here[1] - 15, stage(t)), gripMark(xt, Y(Ea)));
      return out;
    },
    readouts: [
      {label: 'Phản ứng', value: (p) => (p.dH < 0 ? 'tỏa nhiệt (ΔH < 0)' : p.dH > 0 ? 'thu nhiệt (ΔH > 0)' : 'không toả, không thu nhiệt')},
      {label: 'Eₐ chiều thuận', value: (p) => `${f1(cat(legal(p)))} kJ/mol`},
      {label: 'Eₐ chiều nghịch', value: (p) => `${f1(cat(legal(p)) - p.dH)} kJ/mol`},
      {label: 'Tốc độ tăng khi có xúc tác (298 K)', value: (p) => (p.cat === 1 ? `khoảng ${sci(Math.exp(((legal(p).Ea - cat(legal(p))) * 1000) / (8.314 * 298)), 1)} lần` : 'chưa thêm xúc tác')},
    ],
    tell: (p0, t) => {
      const p = legal(p0);
      const [end, why] = p.dH < 0 ? ['thấp hơn', 'đoạn xuống dài hơn đoạn leo nên phản ứng tỏa nhiệt'] : p.dH > 0 ? ['cao hơn', 'đoạn xuống ngắn hơn đoạn leo nên phản ứng thu nhiệt'] : ['ngang', 'đoạn xuống bằng đoạn leo nên không toả, không thu nhiệt'];
      const now = [`Chất đầu đang leo đèo năng lượng; bên kia đèo, sản phẩm nằm ${end} chỗ xuất phát.`, 'Các phân tử ở đỉnh đèo: liên kết cũ sắp đứt, liên kết mới sắp thành, lúc này kém bền nhất.', `Các phân tử đã qua đèo, thành sản phẩm; ${why}.`][stage(t)];
      const pass = p.cat === 1 ? ' Chất xúc tác mở đường đèo thấp hơn, hai chân đèo giữ nguyên nên ΔH không đổi.' : p.Ea > 100 ? ' Đèo cao nên ít phân tử vượt nổi, phản ứng chậm.' : p.Ea < 40 ? ' Đèo thấp nên nhiều phân tử vượt được, phản ứng nhanh.' : '';
      return now + pass;
    },
    grip: {key: 'Ea', name: 'đỉnh đồi'},
    tryIt: 'Cầm đỉnh đồi hạ thấp xuống như khi có chất xúc tác, so Eₐ và ΔH trước, sau.',
    see: 'Chất xúc tác hạ đỉnh năng lượng nên phản ứng nhanh hơn. ΔH giữ nguyên.',
    note: 'Dáng đường theo nét đã vẽ, số Eₐ và ΔH chỉnh được; số 0 trên trục đặt ở mức chất đầu. Phần xúc tác hạ Eₐ chỉ là ví dụ minh hoạ. Eₐ luôn lớn hơn ΔH.',
  };
}

// ------------------------------------------------------------------ tăng trưởng quần thể
/** khớp đường đã vẽ với N(t) logistic; không thấy mức chững thì là hàm mũ (chữ J) */
export const fitGrowth = (pts: UV[]) => {
  const q = pts.map(([u, v]) => [u, Math.max(v, 0.004)] as UV);
  const top = Math.max(...q.map((p) => p[1]));
  const line = (y: number[]) => {
    const n = q.length;
    const [mx, my] = [q.reduce((s, p) => s + p[0], 0) / n, y.reduce((s, v) => s + v, 0) / n];
    const k = q.reduce((s, p, i) => s + (p[0] - mx) * (y[i] - my), 0) / (q.reduce((s, p) => s + (p[0] - mx) ** 2, 0) || 1);
    return {k, c: my - k * mx};
  };
  const err = (f: (u: number) => number) => Math.sqrt(q.reduce((s, p) => s + (f(p[0]) - p[1]) ** 2, 0) / q.length);
  let best = {K: 1, N0: 0.05, r: 5, e: Infinity};
  for (let i = 1; i <= 60; i++) {
    const K = top * (1 + 0.004 * i * i * 0.1 + 0.002);
    const {k, c} = line(q.map((p) => Math.log(p[1] / Math.max(K - p[1], 1e-3 * K))));
    const f = (u: number) => K / (1 + Math.exp(-(c + k * u)));
    const e = err(f);
    if (e < best.e) best = {K, N0: f(0), r: k, e};
  }
  const J = line(q.map((p) => Math.log(p[1])));
  const eJ = err((u) => Math.exp(J.c + J.k * u));
  const n = q.length;
  // cuối đường còn dốc hơn giữa: chưa có dấu hiệu chững
  const steep = q[n - 1][1] - q[n - 1 - Math.floor(n / 5)][1] > 1.15 * (q[Math.floor(n * 0.6)][1] - q[Math.floor(n * 0.4)][1]);
  return {...best, J: steep && eJ < 0.12, NJ: Math.exp(J.c), rJ: J.k};
};
export const logistic = (p: P, t: number) => (p.K * p.N0) / (p.N0 + (p.K - p.N0) * Math.exp(-p.r * t));
/** vi khuẩn hình que, khẽ lắc */
const bacillus = (x: number, y: number, deg: number, ph: number): Shape[] => {
  const a = ((deg + 6 * Math.sin(ph)) * Math.PI) / 180;
  const [dx, dy] = [7 * Math.cos(a), 7 * Math.sin(a)];
  return [ln(x - dx, y - dy, x + dx, y + dy, {stroke: '#3F6B4F', w: 9.5}), ln(x - dx, y - dy, x + dx, y + dy, {stroke: '#7FB48E', w: 7}), ln(x - dx * 0.8, y - dy * 0.8 - 1.4, x + dx * 0.7, y + dy * 0.7 - 1.4, {stroke: '#CBE6D2', w: 1.6})];
};
export function growthScene(fig: Fig): SceneData {
  const pts = fig.pts as UV[];
  const [X, Y] = [fig.num.X, fig.num.Y];
  const fit = fitGrowth(pts);
  const H = 446;
  const PLAY = 8;
  // đề về vi khuẩn: mỗi đơn vị thời gian là một thế hệ, vẽ tế bào trên đĩa thạch thay cho đàn thỏ
  const cell = fig.cell as string | undefined;
  const u1 = pts[pts.length - 1][0];
  const grow = (p: P, t: number, s: Record<string, string>) => (s.kind === 'J' ? p.N0 * Math.exp(p.r * t) : logistic(p, t));
  const tOf = (t: number) => u1 * X * Math.min(1, t / PLAY);
  const round3 = (v: number) => Number(v.toPrecision(2));
  // vẽ chữ J: để sẵn một sức chứa nằm trong khung, chuyển sang chữ S là thấy ngay đường oằn lại
  const K = round3((fit.J ? 0.9 : fit.K) * Y);
  const N0 = Math.max(1, round3((fit.J ? fit.NJ : fit.N0) * Y));
  const r = Math.max(0.01, round3((fit.J ? fit.rJ : fit.r) / X));
  const [ox, w, oy, h] = [70, 500, 300, 240];
  const stepOf = (v: number) => 10 ** Math.floor(Math.log10(Math.max(v, 1)) - 1);
  return {
    viewBox: [W, H],
    choices: [{key: 'kind', label: 'Kiểu tăng trưởng', value: fit.J ? 'J' : 'S', options: [['S', 'Chữ S (môi trường có giới hạn)'], ['J', 'Chữ J (môi trường lí tưởng)']]}],
    sliders: [slider('N0', 'Số cá thể ban đầu N₀', 'cá thể', 1, Math.max(50, N0 * 4), Math.max(1, stepOf(N0)), N0), slider('r', 'Tốc độ tăng trưởng r', 'mỗi đơn vị thời gian', 0.01, Math.max(1, r * 3), 0.01, r), {...slider('K', 'Sức chứa môi trường K', 'cá thể', stepOf(K), Math.max(K, Math.floor((1.05 * Y) / stepOf(K)) * stepOf(K)), stepOf(K), K), when: ['kind', ['S']]}],
    time: {max: PLAY, autoplay: true, label: 'Chạy theo thời gian'},
    draw: (p, t, s) => {
      const at = (u: number, n: number): XY => [ox + u * w, oy - Math.min(1.08, n / Y) * h];
      const now = tOf(t);
      const out: Shape[] = [...frame(ox, oy, w, h, X, Y, false, cell ? `thời gian (thế hệ, mỗi thế hệ ${cell})` : 'thời gian (đơn vị tùy loài)', cell ? 'số tế bào' : 'số cá thể')];
      out.push(poly(pts.map(([u, v]) => at(u, v * Y)), {stroke: C.grey, w: 2.4, dash: '7 5', close: false}));
      const curve: XY[] = [];
      for (let i = 0; i <= 120; i++) {
        const u = (u1 * i) / 120;
        const n = grow(p, u * X, s);
        if (n > 1.08 * Y) break;
        curve.push(at(u, n));
      }
      if (curve.length > 1) out.push(poly(curve, {stroke: C.green, w: 3.4, close: false}));
      if (s.kind === 'S' && p.K > 1.08 * Y) out.push(arrow(ox + w - 12, oy - h + 14, ox + w - 12, oy - h - 12, C.red, 2), txt(ox + w - 22, oy - h - 14, `K = ${f1(p.K, 0)}, cao hơn khung`, {size: 13, bold: true, fill: C.red, anchor: 'end', halo: true}));
      if (s.kind === 'S' && p.K <= 1.08 * Y) out.push(ln(ox, at(0, p.K)[1], ox + w, at(0, p.K)[1], {stroke: C.red, w: 1.8, dash: '6 4'}), txt(ox + w, at(0, p.K)[1] - 7, `K = ${f1(p.K, 0)}`, {size: 13, bold: true, fill: C.red, anchor: 'end', halo: true}));
      const n = grow(p, now, s);
      // qua chỗ dốc nhất của chữ S thì đánh dấu lại
      const tMid = s.kind === 'S' && p.N0 < p.K / 2 ? Math.log(p.K / p.N0 - 1) / p.r : Infinity;
      if (now >= tMid && p.K / 2 <= Y) {
        const M = at(tMid / X, p.K / 2);
        out.push(ln(ox, M[1], M[0], M[1], {stroke: C.purple, w: 1.4, dash: '4 4'}), ln(M[0], M[1], M[0], oy, {stroke: C.purple, w: 1.4, dash: '4 4'}), dot(M[0], M[1], 5, C.purple), txt(M[0] + 10, M[1] + (M[1] > oy - 26 ? -12 : 16), 'dốc nhất, N = K/2', {size: 13, bold: true, fill: C.purple, anchor: 'start', halo: true}));
      }
      if (n <= 1.08 * Y) out.push(dot(...at(now / X, n), 6, C.red));
      else if (curve.length) out.push(txt(Math.max(ox + 96, Math.min(ox + w - 90, curve[curve.length - 1][0] + 10)), oy - h * 1.02, `N = ${sig4(Math.round(n))}, vượt khung`, {size: 13, bold: true, fill: C.red, anchor: 'start', halo: true}));
      // đàn thỏ trên đồng cỏ: mỗi con là một phần bằng nhau của đầu trục tung
      const k = Math.min(48, Math.round((n / Y) * 40));
      const [gx, gy, gw, gh] = [30, oy + 40, 580, 80];
      out.push({t: 'rect', x: gx, y: gy, w: gw, h: gh, rx: 10, fill: '#A9C98A', grad: cell ? ['#FBF0CF', '#F1DDA4', '#E3C67F'] : ['#D6E6B8', '#9CC07A', '#7FA85E'], stroke: cell ? '#B99A55' : '#6D8F4E', sw: 1});
      for (let i = 0; i < (cell ? 0 : 26); i++) out.push({t: 'path', d: `M${gx + 14 + ((i * 97) % (gw - 28))} ${gy + 16 + ((i * 53) % (gh - 24))} l-3 -7 m3 7 l1 -9 m-1 9 l4 -6`, stroke: '#5E8240', w: 1.1, o: 0.7});
      // cỏ thưa dần khi đàn gần tới sức chứa
      if (s.kind === 'S') out.push({t: 'rect', x: gx, y: gy, w: gw, h: gh, rx: 10, fill: '#C9A56A', o: 0.5 * Math.min(1, n / p.K) ** 3});
      for (let i = 0; cell && i < k; i++) out.push(...bacillus(gx + 24 + ((i * 43) % 24) * 22.6 + (i % 3) * 3, gy + 18 + ((i * 29) % 3) * 23, (i * 71) % 180, t * 3 + i));
      for (let i = 0; !cell && i < k; i++) out.push(...rabbit(gx + 24 + ((i * 43) % 24) * 22.6 + (i % 3) * 3, gy + 24 + ((i * 29) % 3) * 23 + 2 * Math.abs(Math.sin(t * 3 + i)), i % 2 ? 1 : -1, 1.05, ['#B08A63', '#8C7A68', '#C9B296'][i % 3]));
      out.push(txt(ox, H - 7, cell ? `Mỗi hình que ứng với ${sig4(Y / 40)} tế bào.` : `Mỗi con thỏ ứng với ${sig4(Y / 40)} cá thể. Đường xám là nét đã vẽ.`, {size: 12, anchor: 'start', fill: C.grey}));
      out.push(s.kind === 'S' ? gripMark(ox + w * 0.5, at(0, Math.min(p.K, 1.08 * Y))[1]) : gripMark(at(0, p.N0)[0], at(0, p.N0)[1]));
      return out;
    },
    readouts: [
      {label: 'Số cá thể lúc này', value: (p, t, s) => sig4(Math.round(grow(p, tOf(t), s)))},
      {label: 'Tốc độ tăng lúc này', value: (p, t, s) => {
        const n = grow(p, tOf(t), s);
        return `${f1(s.kind === 'J' ? p.r * n : p.r * n * (1 - n / p.K))} cá thể mỗi đơn vị thời gian`;
      }},
      // đề không cho sức chứa (vi khuẩn nhân đôi) thì không có mốc K/2
      ...(fig.num.K === undefined ? [] : [{label: 'Tăng nhanh nhất khi', value: (p: P) => `N = K/2 = ${f1(p.K / 2, 0)} cá thể`, when: ['kind', ['S']] as [string, string[]]}]),
      {label: 'Thời gian tăng gấp đôi', value: (p) => `${f2(Math.LN2 / p.r)} đơn vị thời gian`, when: ['kind', ['J']]},
    ],
    tell: (p, t, s) => {
      const now = tOf(t);
      if (cell) return s.kind === 'J' ? `Cứ một thế hệ, mỗi tế bào tách thành hai nên cả quần thể gấp đôi. ${now < 2 ? 'Lúc đầu còn ít tế bào nên số tăng thêm nhỏ.' : 'Càng về sau số tăng thêm mỗi thế hệ càng lớn, đồ thị dốc dần lên.'}` : 'Chất dinh dưỡng có hạn: quần thể vi khuẩn tăng nhanh ở giữa rồi chậm dần khi gần tới sức chứa.';
      if (s.kind === 'J') {
        const x = (now * p.r) / Math.LN2;
        return `${x < 1 ? 'Đàn thỏ còn thưa nên mỗi đợt sinh thêm chưa nhiều.' : x < 3 ? 'Thỏ mẹ đông lên nên mỗi đợt sinh nhiều hơn đợt trước, đồ thị dốc dần.' : 'Đàn thỏ tăng dồn dập, đồ thị gần như dựng đứng.'} Thức ăn coi như không thiếu nên cứ sau những khoảng thời gian bằng nhau, đàn lại đông gấp đôi.`;
      }
      const x = logistic(p, now) / p.K;
      if (x > 1.03) return 'Đàn thỏ đông hơn sức chứa của đồng cỏ, thức ăn và chỗ ở không đủ. Số chết nhiều hơn số sinh nên đàn giảm dần về mức sức chứa.';
      if (x > 0.95) return 'Đồ thị gần như nằm ngang sát vạch sức chứa. Đàn thỏ sinh ra bao nhiêu thì mất đi bấy nhiêu, cỏ chỉ còn vừa đủ ăn.';
      if (x > 0.62) return 'Đồng cỏ bắt đầu chật, thỏ phải tranh nhau thức ăn và chỗ ở. Đàn vẫn đông thêm nhưng chậm dần, đồ thị oằn về nằm ngang.';
      if (x > 0.38) return 'Đàn thỏ đang tăng nhanh nhất, đồ thị dốc nhất ở quãng này. Đàn đông chừng nửa sức chứa: nhiều thỏ mẹ mà thức ăn chưa thiếu.';
      return 'Đàn thỏ còn thưa, thức ăn dư thừa. Càng thêm thỏ mẹ thì mỗi đợt càng nhiều thỏ con, nên đồ thị đi lên dốc dần.';
    },
    grip: {key: 'K', name: 'vạch sức chứa', when: ['kind', ['S']], alt: [{key: 'N0', name: 'số cá thể ban đầu', when: ['kind', ['J']]}]},
    tryIt: 'Giảm sức chứa K một nửa rồi xem quần thể dừng lại ở đâu.',
    see: 'Ban đầu hai kiểu gần giống nhau. Chữ S chậm dần khi gần tới K, chữ J tăng mãi.',
    note: 'Thông số được khớp từ đường đã vẽ theo hàm logistic hoặc hàm mũ. Ngoài tự nhiên số cá thể còn dao động quanh K.',
  };
}
