/** Hình cơ học đọc từ nét vẽ → mô hình chạy được, giữ bố cục đã vẽ. Lấy g = 10 m/s² (con lắc đơn: g chỉnh được). */
import {BRASS, C, WOOD, arrow, coil, dot, f1, f2, gripMark, groundShadow, ln, mass, poly, pulley, rad, sig4, txt, vec, kg} from '../presets/sceneKit';
import type {P, PresetParam, SceneData, Shape} from '../presets/types';
import {forceLayer, textBox} from './labels';
import {BLUE, RUST, ball, body, box3, bubbles, forceMeter, plank, support, tank, wedge, type XY} from './look';
import type {Fig} from './mech';

export const G = 10;
export const W = 640;
/** thanh trượt luôn chứa được giá trị ghi trên bảng: nới thang và bước cho vừa nó; `cap`: quá mức này thì mô hình không còn nghĩa (góc dốc 90°) */
export const slider = (key: string, label: string, unit: string, min: number, max: number, step: number, value: number, cap = Infinity): PresetParam => {
  const v = Math.min(value, cap);
  const fits = Math.abs(v / step - Math.round(v / step)) < 1e-6;
  const fine = [step, step / 10, step / 100].find((s) => Math.abs(v / s - Math.round(v / s)) < 1e-6) ?? step / 100;
  return {key, label, unit, min: Math.min(min, v), max: Math.min(cap, Math.max(max, v > max ? v * 1.5 : max)), step: fits ? step : fine, value: v};
};
const size = (m: number, top: number) => 26 + 30 * Math.cbrt(Math.max(0, m) / (top || 1));
/** tốc độ so với thứ quen thuộc, cho lời kể hiện tượng */
export const pace = (v: number) => (v < 0.3 ? 'chậm như ốc bò' : v < 1.6 ? 'cỡ người đi bộ' : v < 4 ? 'cỡ người chạy' : v < 8 ? 'cỡ xe đạp' : v < 16 ? 'cỡ xe máy trong phố' : 'cỡ ô tô trên đường lớn');
/** "gấp 1,5 lần" cho lời kể: số tròn, dễ nghe */
export const times = (r: number) => (r > 20 ? 'gấp hơn 20 lần' : `gấp khoảng ${f1(r, r < 3 ? 1 : 0)} lần`);

/** viên bi có vạch sơn và một chấm đỏ: nhìn là thấy nó quay; `spin` (rad) dương là quay theo chiều kim đồng hồ */
export const marble = (c: XY, r: number, color: string, spin: number, label?: string): Shape[] => {
  const at = (a: number, k: number): XY => [c[0] + Math.cos(spin + a) * r * k, c[1] + Math.sin(spin + a) * r * k];
  return [...ball(c[0], c[1], r, color), ...[0, Math.PI / 2].map((a) => ln(...at(a, 0.92), ...at(a + Math.PI, 0.92), {stroke: '#FFFFFF', w: 2.2, o: 0.5})), {t: 'circle', cx: at(-Math.PI / 4, 0.66)[0], cy: at(-Math.PI / 4, 0.66)[1], r: r * 0.15, fill: C.red, o: 1}, ...(label ? [txt(c[0], c[1] + 4.5, label, {size: 12, bold: true, fill: '#FFFFFF'})] : [])];
};

// ------------------------------------------------------------------ đòn bẩy
interface Load {side: 1 | -1; hang: boolean; force: boolean; round: boolean; up?: boolean; /** ngọn mũi tên chạm thanh */ press?: boolean}
const pull = (q: Load, i: number, p: P) => (q.force ? p[`F${i}`] : p[`m${i}`] * G);
/** moment của lực i quanh điểm tựa; dương: làm đầu bên phải hạ xuống */
const turn = (loads: Load[], i: number, p: P) => loads[i].side * (loads[i].up ? -1 : 1) * pull(loads[i], i, p) * p[`d${i}`];
export const torque = (loads: Load[], p: P) => loads.reduce((s, _, i) => s + turn(loads, i, p), 0);
export function leverScene(fig: Fig): SceneData {
  const loads = fig.loads as Load[];
  const [bl, br] = fig.bar as [number, number];
  const n = loads.length;
  const k = 500 / (bl + br);
  const hangs = loads.some((q) => q.hang && !q.force);
  const ups = loads.some((q) => q.up);
  const [ox, oy] = [70 + bl * k, loads.some((q) => !q.hang) ? 196 : ups ? 170 : 132];
  const floor = oy + (hangs ? 205 : 112);
  const H = floor + 56;
  const word = (i: number) => (n === 2 && loads[0].side !== loads[1].side ? (loads[i].side < 0 ? 'bên trái' : 'bên phải') : n === 1 || (n === 2 && loads[0].force !== loads[1].force) ? '' : `số ${i + 1}`);
  const thing = (i: number) => `${loads[i].force ? (loads[i].up ? 'lực nâng' : loads[i].press ? 'lực ấn' : 'lực kéo') : 'vật'} ${word(i)}`.trim();
  const sum = (p: P) => loads.reduce((s, _, i) => s + Math.abs(turn(loads, i, p)), 0);
  const even = (p: P) => Math.abs(torque(loads, p)) < 1e-6 * (sum(p) || 1);
  const angleOf = (p: P) => (even(p) ? 0 : Math.sign(torque(loads, p)) * (3 + 6 * Math.min(1, Math.abs(torque(loads, p)) / sum(p))));
  /** chỗ của từng vật; vật cùng chỗ thì xếp chồng hoặc treo nối tiếp nhau */
  const lay = (p: P) => {
    const a = rad(angleOf(p));
    const [u, up]: XY[] = [[Math.cos(a), Math.sin(a)], [Math.sin(a), -Math.cos(a)]];
    const top = Math.max(...loads.map((q, i) => (q.force ? 0 : p[`m${i}`])));
    const x = loads.map((q, i) => q.side * p[`d${i}`] * k);
    const raw = loads.map((q, i) => (q.force ? 0 : size(p[`m${i}`], top) * 1.12));
    const near = (i: number, j: number) => i !== j && raw[i] > 0 && raw[j] > 0 && loads[i].hang === loads[j].hang && Math.abs(x[i] - x[j]) < (raw[i] + raw[j]) / 2 + 3;
    const mates = loads.map((_, i) => loads.filter((_, j) => near(i, j)).length);
    const s = raw.map((v, i) => v / (1 + mates[i]) ** 0.7);
    const at = loads.map((q, i) => {
      const foot: XY = [ox + x[i] * u[0], oy + x[i] * u[1]];
      const off = loads.reduce((z, _, j) => z + (j < i && near(i, j) ? s[j] + (q.hang ? 12 : 1) : 0), 0);
      const c: XY = q.force ? [foot[0], foot[1] + (!!q.up === !!q.press ? 30 : -30)] : q.hang ? [foot[0], foot[1] + 44 + off + s[i] / 2] : [foot[0] + up[0] * (6.5 + off + s[i] / 2), foot[1] + up[1] * (6.5 + off + s[i] / 2)];
      return {foot, c, off, s: s[i], mates: mates[i]};
    });
    return {u, up, at};
  };
  // điểm tựa ở ngay một đầu thanh: đầu ấy tựa trên giá, chỉ đầu kia lên xuống
  const tip = bl < 0.01 ? 1 : br < 0.01 ? -1 : 0;
  const [free, fixed] = tip > 0 ? ['phải', 'trái'] : ['trái', 'phải'];
  const motion = (p: P) => (tip ? `đầu bên ${free} ${torque(loads, p) * tip > 0 ? 'hạ xuống' : 'được nâng lên'}` : `đầu bên ${torque(loads, p) > 0 ? 'phải' : 'trái'} hạ xuống`);
  const last = n - 1;
  const M = (p: P, side: number) => loads.reduce((s, _, i) => s + Math.max(0, side * turn(loads, i, p)), 0);
  const sideTop = (sd: number) => Math.floor((sd < 0 ? bl : br) * 20 + 1e-6) / 20;
  const grips = loads.map((_, i) => ({key: `d${i}`, name: thing(i), at: (p: P) => lay(p).at[i].c}));
  return {
    viewBox: [W, H],
    sliders: loads.flatMap((q, i) => [
      q.force ? slider(`F${i}`, `Độ lớn ${thing(i)}`, 'N', 5, 100, 5, fig.num[`m${i}`] * G) : slider(`m${i}`, `Khối lượng ${thing(i)}`, 'kg', 0.5, 10, 0.5, fig.num[`m${i}`]),
      {...slider(`d${i}`, `Cánh tay đòn ${word(i)}`.trim(), 'm', 0, 1, 0.05, fig.num[`d${i}`]), max: Math.max(sideTop(q.side), fig.num[`d${i}`])},
    ]),
    toggles: [{key: 'show', label: 'Hiện trọng lực và cánh tay đòn', value: true}],
    draw: (p) => {
      const {u, up, at} = lay(p);
      const end = (s: number): XY => [ox + s * u[0], oy + s * u[1]];
      const foot = hangs ? 46 : 40;
      const out: Shape[] = [
        ...support(Math.max(20, ox - 210), floor, Math.min(W - 20, ox + 210), floor, -1), ...groundShadow(ox, floor, foot + 14, 5),
        // giá đỡ: nêm thép, đỉnh là trục quay
        poly([[ox, oy + 4], [ox + 8, oy - 1], [ox + foot + 8, floor - 7], [ox + foot, floor - 1]], {fill: '#66707D', stroke: '#3D424A', w: 1, close: true}),
        poly([[ox, oy + 4], [ox - foot, floor - 1], [ox + foot, floor - 1]], {fill: '#8E99A8', grad: ['#C3CBD6', '#8E99A8', '#66707D'], stroke: '#3D424A', w: 1.3, close: true}),
        ...plank(end(-bl * k - 12), end(br * k + 12), 13, WOOD),
        // vạch chia mỗi 0,1 m tính từ trục quay
        ...[-1, 1].flatMap((sd) => Array.from({length: Math.floor((sd < 0 ? bl : br) * 10 + 1e-6)}, (_, i) => {
          const [x, y] = end((sd * (i + 1) * k) / 10);
          const h = (i + 1) % 5 ? 3 : 6;
          return ln(x + up[0] * 6, y + up[1] * 6, x + up[0] * (6 - h), y + up[1] * (6 - h), {stroke: '#4A3416', w: 1.1});
        })),
        dot(ox, oy, 6, '#5B616B'), dot(ox, oy, 2.4, '#E8E6E0'),
      ];
      if (p.show === 1) loads.forEach((q, i) => {
        const row = loads.slice(0, i).filter((r) => r.side === q.side).length;
        const y0 = 22 + row * 22;
        const [x, y] = at[i].foot;
        const col = q.side < 0 ? C.blue : C.red;
        const say = txt(0, y0 - 6, `d${n > 2 ? '₁₂₃₄₅₆'[i] : ''} = ${f2(p[`d${i}`])} m`, {size: 12, bold: true, fill: col, halo: true}) as Extract<Shape, {t: 'text'}>;
        const w = textBox(say)[2] - textBox(say)[0];
        // nhãn luôn nằm về phía của vật ấy, kể cả khi cánh tay đòn ngắn hơn chữ
        out.push(ln(x, y0, x, y - 8, {stroke: col, w: 1, dash: '3 4', o: 0.6}), ln(ox, y0, x, y0, {stroke: col, w: 1.8}), ln(ox, y0 - 5, ox, y0 + 5, {stroke: col, w: 1.8}), ln(x, y0 - 5, x, y0 + 5, {stroke: col, w: 1.8}), {...say, x: ox + q.side * Math.max(Math.abs(x - ox) / 2, w / 2 + 6)});
      });
      const most = Math.max(...loads.map((q, i) => pull(q, i, p)));
      const late: ((L: ReturnType<typeof forceLayer>) => void)[] = [];
      // vật treo thấp vẽ trước để dây của nó đi sau vật ở trên
      loads.map((q, i) => ({q, i})).sort((a, b) => at[b.i].off - at[a.i].off).forEach(({q, i}) => {
        const {foot: [x, y], c, s, off, mates} = at[i];
        const F = pull(q, i, p);
        const col = q.side < 0 ? C.blue : C.red;
        const len = 22 + 30 * (F / most);
        if (q.force) {
          out.push({t: 'circle', cx: x, cy: y, r: 5, stroke: '#4A4F58', w: 2});
          const way = q.up ? -1 : 1;
          // đúng chỗ ấy đã có vật (đứng trên thanh hay treo dưới thanh) thì mũi tên nằm ở phía còn trống
          const block = (hang: boolean) => loads.some((z, k) => !z.force && z.hang === hang && Math.abs(at[k].foot[0] - x) < at[k].s / 2 + 12);
          const below = q.press ? q.up : !q.up;
          const press = block(!!below) && !block(!below) ? !q.press : q.press;
          late.push((L) => L.force([x, press ? y - way * (len + 20) : y], [0, way], len + 14, `F${n > 2 ? '₁₂₃₄₅₆'[i] : ''} = ${f1(F)} N`, col, q.side, Math.abs(x - ox) < 30 ? 46 : 20, press ? 'e' : 'o')); // sát điểm tựa: nhãn né giá đỡ
          return;
        }
        const label = kg(p[`m${i}`]);
        const inner = s > 34 ? label : undefined;
        if (q.hang) {
          out.push(ln(x, y, x, c[1] - s / 2 - (q.round ? 0 : 10), {stroke: '#6B5B45', w: 2}));
          out.push(...(q.round ? ball(c[0], c[1], s / 2, q.side < 0 ? BLUE : RUST, inner) : [...mass(x, c[1] - s / 2 - 10, s * 0.95, s * 0.9, BRASS), txt(x, c[1] + 6, inner ?? '', {size: 11, bold: true, fill: '#1D1B16', halo: false})]));
        } else out.push(...body(c, s, q.round, q.side < 0 ? BLUE : RUST, inner, u));
        if (!inner) late.push((L) => L.note(label, [[c[0] + q.side * (s / 2 + 24), c[1]], [c[0] - q.side * (s / 2 + 24), c[1]], [c[0] + q.side * (s / 2 + 30), c[1] + 14], [c[0] + q.side * 74, c[1]], [c[0] - q.side * 74, c[1]]], col, 12));
        if (p.show === 1) late.push((L) => L.force(mates ? [c[0] + q.side * (s / 2 + 7), c[1]] : [c[0], c[1] + s / 2 + (q.hang ? 3 : 0)], [0, 1], len, `${f1(F)} N`, col, q.side, q.hang ? 56 : 0));
      });
      out.push(txt(W / 2, H - 12, even(p) ? 'Đòn bẩy cân bằng' : `Chưa cân bằng: ${motion(p)}`, {size: 15, bold: true, fill: even(p) ? C.green : '#B45309'}), gripMark(...at[last].c));
      const L = forceLayer(out, W, H);
      late.forEach((go) => go(L));
      return L.done();
    },
    readouts: [
      {label: tip ? `Moment làm thanh quay ${tip > 0 ? 'lên' : 'xuống'}` : 'Moment làm quay sang trái', value: (p) => `${f2(M(p, -1))} N·m`},
      {label: tip ? `Moment làm thanh quay ${tip > 0 ? 'xuống' : 'lên'}` : 'Moment làm quay sang phải', value: (p) => `${f2(M(p, 1))} N·m`},
      ...(n > 1 ? [{label: `Để cân bằng, ${thing(last)} cần`, value: (p: P) => {
        const own = turn(loads, last, p);
        const need = -(torque(loads, p) - own) / (loads[last].side * (loads[last].up ? -1 : 1) * p[`d${last}`]);
        if (p[`d${last}`] === 0) return 'dời khỏi điểm tựa: ở đúng điểm tựa thì không làm thanh quay';
        if (Math.abs(need) < 1e-9) return 'bằng 0: không có gì ở phía kia để cân';
        return need < 0 ? (tip ? 'đổi chiều: lúc này nó cùng làm thanh quay về một phía với các lực kia' : 'chuyển sang phía bên kia điểm tựa') : `${loads[last].force ? `${sig4(need)} N` : `${sig4(need / G)} kg`} (giữ nguyên cánh tay đòn)`;
      }}] : []),
      {label: 'Lực của giá đỡ lên thanh (bỏ qua khối lượng thanh)', value: (p) => { if (!even(p)) return 'chỉ tính được khi thanh cân bằng'; const R = loads.reduce((s, q, i) => s + (q.up ? -1 : 1) * pull(q, i, p), 0); return `${f1(Math.abs(R))} N${R < 0 ? ' (giữ thanh xuống)' : ''}`; }},
    ],
    tell: (p) => {
      const one = (sd: 1 | -1) => {
        const own = loads.map((q, i) => ({q, i})).filter(({i}) => sd * turn(loads, i, p) > 0);
        const F = own.reduce((s, {q, i}) => s + pull(q, i, p), 0);
        return {F, M: M(p, sd), d: F ? M(p, sd) / F : 0, name: sd < 0 ? 'trái' : 'phải'};
      };
      const [l, r] = [one(-1), one(1)];
      if (!l.M && !r.M) return 'Thanh nằm ngang và đứng yên. Mọi vật ở đúng điểm tựa, không có cánh tay đòn, nên nặng mấy cũng không làm thanh quay.';
      const [big, low] = l.M > r.M ? [l, r] : [r, l];
      if (tip) {
        const [raise, drop] = tip > 0 ? [l, r] : [r, l];
        const far = raise.F < drop.F && raise.M ? 'Lực nâng nhỏ hơn trọng lượng nhưng đặt xa điểm tựa hơn' : '';
        if (even(p)) return `Thanh nằm ngang và đứng yên, đầu bên ${fixed} tựa trên giá. ${far ? `${far} nên vẫn đỡ được, như nâng càng xe cút kít` : 'Lực nâng làm thanh quay lên vừa đúng bằng vật làm thanh quay xuống'}.`;
        const go = `Đầu bên ${free} ${big === drop ? 'hạ xuống' : 'được nâng lên'}, đầu bên ${fixed} tựa trên giá nên ở nguyên chỗ.`;
        return `${go} ${!low.M ? 'Không có lực nào làm thanh quay ngược lại' : big === drop ? `Vật làm thanh quay xuống mạnh ${times(big.M / low.M)} lực nâng` : `${far || 'Lực nâng thắng'}, làm thanh quay lên mạnh ${times(big.M / low.M)} vật kéo xuống`}.`;
      }
      if (!low.M) return `Đầu bên ${big.name} hạ xuống, đầu kia nhấc lên. Chỉ có lực làm thanh quay về bên ấy, phía kia không có gì giữ lại.`;
      const near = (a: number, b: number) => Math.abs(a - b) < 0.02 * Math.max(a, b);
      if (ups) return even(p) ? 'Thanh nằm ngang và đứng yên: tác dụng làm quay của lực nâng vừa đủ bù cho các lực kéo xuống.' : `Đầu bên ${big.name} hạ xuống. Các lực làm thanh quay về phía ấy có tác dụng ${times(big.M / low.M)} các lực làm quay ngược lại.`;
      if (even(p)) return near(l.F, r.F) ? 'Thanh nằm ngang và đứng yên. Hai bên nặng bằng nhau và cách điểm tựa bằng nhau, như hai bạn cùng cân nặng ngồi hai đầu bập bênh.' : `Thanh nằm ngang và đứng yên. Bên ${l.F < r.F ? 'trái' : 'phải'} nhẹ hơn nhưng ở xa điểm tựa hơn, nên tác dụng làm quay vừa bằng bên kia nặng mà ở gần.`;
      const why = near(big.F, low.F) ? 'Hai bên nặng như nhau, nhưng bên ấy ở xa điểm tựa hơn' : near(big.d, low.d) ? 'Hai bên cách điểm tựa như nhau, nhưng bên ấy nặng hơn' : big.F > low.F ? (big.d > low.d ? 'Bên ấy vừa nặng hơn vừa ở xa điểm tựa hơn' : 'Bên ấy ở gần điểm tựa hơn nhưng nặng hơn nhiều') : 'Bên ấy nhẹ hơn, nhưng ở xa điểm tựa hơn nhiều';
      return `Đầu bên ${big.name} hạ xuống, đầu bên ${low.name} nhấc lên. ${why}, nên tác dụng làm quay của nó ${big.M / low.M < 1.15 ? 'nhỉnh hơn một chút' : `mạnh ${times(big.M / low.M)}`}.`;
    },
    grip: {...grips[last], ...(n > 1 ? {alt: grips.slice(0, -1)} : {})},
    tryIt: tip ? 'Dời lực nâng lại gần rồi ra xa điểm tựa, xem lúc nào thanh hạ xuống, lúc nào được nâng lên.' : 'Dời một vật lại gần hoặc ra xa điểm tựa cho tới khi thanh nằm ngang.',
    see: tip ? 'Thanh nằm ngang đúng lúc moment nâng lên bằng moment kéo xuống. Đặt tay càng xa điểm tựa thì càng đỡ tốn sức.' : 'Thanh nằm ngang đúng lúc hai moment bằng nhau. Vật nhẹ vẫn giữ được vật nặng nếu cánh tay đòn dài hơn.',
    note: 'Lấy g = 10 m/s², bỏ qua khối lượng của thanh. Thanh thật khi lệch sẽ quay tới lúc một đầu chạm chỗ chặn; ở đây thanh dừng ở góc nhỏ, chênh lệch moment càng lớn thì vẽ nghiêng càng nhiều.',
  };
}

// ------------------------------------------------------------------ mặt phẳng nghiêng
/** `round`: bi đặc. Ma sát nghỉ làm bi quay (2/7 phần kéo xuống) chừng nào tan α ≤ 3,5μ; dốc hơn thì vừa lăn vừa trượt */
export const slide = (p: P, round = false) => {
  const a = rad(p.al);
  const [px, n] = [p.m * G * Math.sin(a), p.m * G * Math.cos(a)];
  const slip = Math.tan(a) > (round ? 3.5 : 1) * p.mu + 1e-9;
  if (round && !slip) return {px, n, moves: true, slip, fms: (2 / 7) * px, a: (5 / 7) * G * Math.sin(a)};
  const moves = slip;
  return {px, n, moves, slip, fms: moves ? p.mu * n : px, a: moves ? G * (Math.sin(a) - p.mu * Math.cos(a)) : 0};
};
export function inclineScene(fig: Fig): SceneData {
  const dir = fig.dir as 1 | -1;
  const round = !!fig.round;
  const [it, It, go] = round ? ['bi', 'Bi', 'lăn'] : ['vật', 'Vật', 'trượt'];
  const at0 = fig.at as number;
  const num = fig.num;
  const [H, y1] = [410, 330];
  const long = (al: number) => Math.min(500 / Math.cos(rad(al)), 250 / Math.sin(rad(al)));
  const [HW, HH] = [30, 25];
  /** chỗ thả vật, tính từ đỉnh theo phần chiều dài mặt nghiêng; vật luôn nằm trọn trên mặt nghiêng */
  const edge = (p: P) => (HW + 4) / long(p.al);
  const from = (p: P) => Math.min(1 - edge(p), Math.max(edge(p), p.x0 / 100));
  type Way = 'lên' | 'đỉnh' | 'yên' | 'thả' | 'xuống' | 'chân';
  /** x: đã xuống dốc bao nhiêu mét kể từ chỗ thả; v dương: đang xuống. Tới chân dốc hay đỉnh dốc thì hình dừng ở đúng lúc ấy */
  const place = (p: P, t: number) => {
    const s = slide(p, round);
    const v0 = p.v0 ?? 0;
    // bi được đẩy cho lăn lên: ma sát vẫn hướng lên dốc (nó hãm vòng quay), nên cả lúc lên lẫn lúc xuống chung một gia tốc
    const brake = round ? s.a : G * (Math.sin(rad(p.al)) + p.mu * Math.cos(rad(p.al)));
    const [above, below] = [p.len * (from(p) - edge(p)), p.len * (1 - edge(p) - from(p))];
    const crest = v0 * v0 > 2 * brake * above;
    const v1 = crest ? Math.sqrt(v0 * v0 - 2 * brake * above) : 0;
    const t1 = (v0 - v1) / brake;
    const rise = crest ? above : (v0 * v0) / (2 * brake);
    const t2 = s.a > 0 && !crest ? Math.sqrt((2 * (rise + below)) / s.a) : Infinity;
    const up = round ? {fms: s.fms, rub: -1} : {fms: p.mu * s.n, rub: 1};
    // quãng đường tính theo vòng quay của bi; bi trượt thì vòng quay không theo kịp quãng đường
    const spun = (z: number) => -v0 * z + (Math.min(s.a, 2.5 * p.mu * G * Math.cos(rad(p.al))) * z * z) / 2;
    if (v0 > 0 && t < t1) return {...s, way: 'lên' as Way, x: -(v0 * t - (brake * t * t) / 2), v: -(v0 - brake * t), a: brake, ...up, below, t2, spun: spun(t)};
    if (crest) return {...s, way: 'đỉnh' as Way, x: -rise, v: -v1, a: brake, ...up, below, t2, spun: spun(t1)};
    if (!s.moves) return {...s, way: 'yên' as Way, x: -rise, v: 0, rub: -1, below, t2, spun: 0};
    const tt = Math.min(t - t1, t2);
    return {...s, way: (tt >= t2 ? 'chân' : tt < 1e-3 && !rise ? 'thả' : 'xuống') as Way, x: -rise + (s.a * tt * tt) / 2, v: s.a * tt, rub: -1, below, t2, spun: spun(t1 + tt)};
  };
  return {
    viewBox: [W, H],
    ...(round ? {theory: 'DRAWN_INCLINE_BALL'} : {}),
    sliders: [slider('al', 'Góc nghiêng α', '°', 5, 60, 1, num.al, 80), slider('m', 'Khối lượng m', 'kg', 0.5, 10, 0.5, num.m), slider('mu', 'Hệ số ma sát trượt μ', '', 0, 1, 0.05, num.mu), slider('len', 'Chiều dài mặt nghiêng', 'm', 0.5, 10, 0.5, num.len), slider('x0', `Chỗ thả ${it} tính từ đỉnh`, '%', 8, 90, 1, Math.round(Math.min(0.9, Math.max(0.08, at0)) * 100)), slider('v0', `Đẩy ${it} lên dốc với tốc độ đầu`, 'm/s', 0, 6, 0.5, num.v0 ?? 0)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}, {key: 'split', label: 'Tách trọng lực theo hai phương', value: false}],
    time: {max: 6, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const a = rad(p.al);
      const L = long(p.al);
      const [w, h] = [L * Math.cos(a), L * Math.sin(a)];
      const x0 = (W - w) / 2;
      const [top, toe]: XY[] = dir > 0 ? [[x0, y1 - h], [x0 + w, y1]] : [[x0 + w, y1 - h], [x0, y1]];
      const u: XY = [(toe[0] - top[0]) / L, (toe[1] - top[1]) / L];
      const n: XY = [dir * u[1], -Math.abs(u[0])];
      const q = place(p, t);
      const along = (s: number, dn: number): XY => [top[0] + u[0] * s + n[0] * dn, top[1] + u[1] * s + n[1] * dn];
      const spot = (x: number): XY => along((from(p) + x / p.len) * L, HH);
      const c = spot(q.x);
      const rot = (du: number, dn: number): XY => [c[0] + u[0] * du + n[0] * dn, c[1] + u[1] * du + n[1] * dn];
      const flat: XY = u[0] < 0 ? [-u[0], -u[1]] : u;
      const out: Shape[] = [...support(30, y1, W - 30, y1, -1), ...groundShadow((top[0] + toe[0]) / 2, y1, w * 0.46, 4), ...wedge(top, toe, [top[0], y1])];
      // mặt trên: lớp ván sẫm, thước dọc theo dốc; mặt càng nhám thì hạt càng dày
      out.push(poly([along(0, 0), along(L, 0), along(L - 6 / Math.tan(a), -6), along(0, -6)], {fill: '#8A6236', stroke: '#5E4322', w: 1, close: true}));
      for (let i = 1; i < 10; i++) out.push(ln(...along((L * i) / 10, 0), ...along((L * i) / 10, i === 5 ? -14 : -10), {stroke: '#4A3416', w: 1.1}));
      for (let i = 0; i < Math.round(p.mu * 90); i++) {
        const g = along((L * ((i * 37) % 97)) / 97, 1.2);
        out.push({t: 'circle', cx: g[0], cy: g[1], r: 1.3, fill: '#5E4322', o: 0.8});
      }
      const arc = 46;
      out.push({t: 'path', d: `M${toe[0]} ${y1} L${toe[0] - dir * arc} ${y1} A${arc} ${arc} 0 0 ${dir > 0 ? 1 : 0} ${toe[0] - u[0] * arc} ${y1 - u[1] * arc} Z`, fill: C.orange, stroke: C.orange, w: 1.6, o: 0.35});
      // vết các vị trí đã qua khi trượt xuống, cách đều thời gian: càng xuống càng thưa
      const ghost = (x: number) => {
        const g = spot(x);
        out.push(round ? {t: 'circle', cx: g[0], cy: g[1], r: HH, fill: BLUE, o: 0.14} : poly([[-HW, -HH], [-HW, HH], [HW, HH], [HW, -HH]].map(([du, dn]): XY => [g[0] + u[0] * du + n[0] * dn, g[1] + u[1] * du + n[1] * dn]), {fill: BLUE, close: true, o: 0.14}));
      };
      const step = Number.isFinite(q.t2) ? Math.max(0.12, q.t2 / 6) : 0.25;
      for (let i = 0; i * step < Math.min(t, 6) - step * 0.4 && i < 8; i++) {
        const g = place(p, i * step);
        if (Math.abs(g.x - q.x) * (L / p.len) > 8) ghost(g.x);
      }
      const show = p.show === 1;
      const label = kg(p.m);
      out.push(...(round ? marble(c, HH, BLUE, (dir * q.spun * L) / p.len / HH, show ? undefined : label) : box3(c, flat, HW, HH, BLUE, {label: show ? undefined : label})));
      out.push(txt(W / 2 + dir * 130, 24, {lên: `${It} ${round ? go : 'chạy'} lên dốc và chậm dần`, đỉnh: `${It} vừa lên tới đỉnh dốc`, yên: 'Vật đứng yên: ma sát nghỉ đủ giữ vật', thả: `Thả tay là ${it} ${round && !p.mu ? 'trượt' : go} xuống`, xuống: !round ? 'Vật trượt nhanh dần đều xuống' : !q.slip ? 'Bi lăn không trượt, nhanh dần đều' : p.mu ? 'Bi vừa lăn vừa trượt, nhanh dần đều' : 'Mặt dốc trơn: bi trượt mà không quay', chân: `${It} vừa tới chân dốc, tốc độ ${f2(q.v)} m/s`}[q.way], {size: 15, bold: true, fill: q.way === 'yên' ? '#B45309' : C.green}), gripMark(c[0], c[1]));
      const F = forceLayer(out, W, H);
      if (show) {
        const k = 84 / (p.m * G);
        F.force(c, [0, 1], p.m * G * k, 'P', C.red);
        F.force(c, n, q.n * k, 'N', C.blue);
        // ma sát đặt ở mặt tiếp xúc, vẽ từ mép vật cho khỏi khuất
        F.force(rot(q.rub * HW, 3 - HH), [q.rub * u[0], q.rub * u[1]], q.fms * k, 'Fms', C.purple);
        if (p.split === 1) {
          F.force(c, u, q.px * k, 'P sin α', '#B0443A');
          F.force(c, [-n[0], -n[1]], q.n * k, 'P cos α', '#B0443A');
          for (const [e, z] of [[u, q.px], [[-n[0], -n[1]], q.n]] as [XY, number][]) out.push(ln(c[0] + e[0] * z * k, c[1] + e[1] * z * k, c[0], c[1] + 84, {stroke: '#B0443A', w: 1, dash: '3 4', aid: true}));
        }
        F.note(label, [rot(-HW - 6, HH + 12), rot(HW + 6, HH + 12), rot(-HW - 30, HH + 4), rot(HW + 30, HH + 4), rot(-HW - 34, 8), rot(HW + 34, 8), rot(0, HH + 52)], '#33588A', 13);
      }
      if (Math.abs(q.v) > 0.05) {
        const s = Math.sign(q.v);
        F.force(rot(s * (HW + 5), 9), [s * u[0], s * u[1]], Math.min(46, 12 + 8 * Math.abs(q.v)), 'v', C.green);
      }
      F.note(`α = ${f1(p.al)}°`, [[toe[0] - dir * 50, y1 + 30], [toe[0] - dir * 130, y1 + 30], [toe[0] - dir * 50, y1 + 66]], '#8A4B0E', 15);
      return F.done();
    },
    grip: {key: 'x0', name: it, release: 'play'},
    readouts: [
      ...(round ? [{label: 'Bi đang', value: (p: P) => (slide(p, true).slip ? (p.mu ? `vừa lăn vừa trượt (tan α = ${f2(Math.tan(rad(p.al)))} lớn hơn 3,5μ = ${f2(3.5 * p.mu)})` : 'trượt mà không quay (μ = 0)') : `lăn không trượt (tan α = ${f2(Math.tan(rad(p.al)))}, chưa quá 3,5μ = ${f2(3.5 * p.mu)})`)}] : []),
      {label: 'Thành phần trọng lực kéo xuống P sin α', value: (p) => `${f2(slide(p).px)} N`},
      {label: 'Phản lực N = P cos α', value: (p) => `${f2(slide(p).n)} N`},
      {label: 'Lực ma sát', value: (p, t) => { const q = place(p, t); if (round) return `${f2(q.fms)} N${p.mu ? ` (${q.slip ? 'ma sát trượt' : 'ma sát nghỉ, giữ cho bi lăn'}, hướng lên dốc)` : ''}`; return `${f2(q.fms)} N (${q.way === 'lên' || q.way === 'đỉnh' ? 'ma sát trượt, hướng xuống dốc' : q.moves ? 'ma sát trượt, hướng lên dốc' : 'ma sát nghỉ, hướng lên dốc'})`; }},
      {label: 'Gia tốc', value: (p, t) => { const q = place(p, t); return `${f2(q.a)} m/s²${q.way === 'lên' || q.way === 'đỉnh' ? ' (chậm dần, hướng xuống dốc)' : ''}`; }},
      {label: 'Tốc độ lúc này', value: (p, t) => `${f2(Math.abs(place(p, t).v))} m/s`},
      {label: `${round ? 'Lăn' : 'Trượt'} từ chỗ thả tới chân dốc`, value: (p) => {
        const q = place({...p, v0: 0}, 0);
        return q.moves ? `${f2(q.below)} m trong ${f2(q.t2)} s` : 'không trượt';
      }},
    ],
    tell: (p, t) => {
      const q = place(p, t);
      const rub = p.mu > 0;
      const gain = q.px / (p.mu * q.n || 1e-9);
      const why = !rub ? 'Mặt dốc trơn, không có gì giữ lại' : `Phần trọng lực kéo dọc dốc mạnh ${times(gain)} ma sát`;
      const rate = q.a > 6 ? 'nhanh lên rất gấp' : q.a > 2 ? 'mỗi lúc một nhanh' : 'nhanh lên từ từ';
      if (round && q.way !== 'đỉnh') {
        if (q.way === 'lên') return `Bi đang lăn lên dốc và chậm dần vì phần trọng lực dọc dốc kéo ngược về chân dốc. ${!q.slip ? 'Ma sát nghỉ giữ cho bi lăn khớp với mặt dốc, không trượt.' : rub ? 'Dốc quá đứng so với độ nhám nên bi vừa lăn vừa trượt.' : 'Mặt dốc trơn nên không có gì hãm vòng quay của bi.'}`;
        if (q.way === 'chân') return `Bi vừa tới chân dốc, lúc này nhanh nhất, ${pace(q.v)}. Hình dừng ở đúng lúc ấy.`;
        const see = q.way === 'thả' ? `Bi đang được giữ trên dốc, buông tay là ${rub ? 'lăn' : 'trượt'} xuống ngay` : `Bi đang ${!q.slip ? 'lăn xuống dốc' : rub ? 'vừa lăn vừa trượt xuống dốc' : 'trượt xuống dốc mà không hề quay'}, ${rate}`;
        return `${see}. ${!q.slip ? 'Ma sát nghỉ giữ cho bi lăn mà không trượt; một phần sức kéo dùng để làm bi quay nên nó xuống chậm hơn vật trượt trên dốc trơn' : rub ? 'Dốc quá đứng so với độ nhám, ma sát không kịp làm bi quay khớp với quãng đường' : 'Mặt dốc trơn, không có ma sát thì không có gì làm bi quay'}.`;
      }
      if (q.way === 'lên') return `Vật đang lao lên dốc và chậm dần. ${rub ? 'Trọng lực kéo dọc dốc và ma sát cùng kéo ngược về chân dốc, nên nó hãm gấp hơn lúc trượt xuống.' : 'Mặt dốc trơn, chỉ có phần trọng lực dọc dốc kéo ngược về chân dốc.'}`;
      if (q.way === 'đỉnh') return `${It} còn đà nên lên tới tận đỉnh dốc. Hình dừng lại ở đây.`;
      if (q.way === 'yên') return `Vật ${q.x < 0 ? 'lên tới đây thì dừng hẳn, không trượt xuống lại' : 'nằm yên trên dốc'}. Ma sát giữ lại mạnh đúng bằng phần trọng lực kéo xuống, và ${gain > 0.8 ? 'đã gần hết sức: nghiêng thêm chút nữa là trượt' : 'còn dư sức, như cục tẩy trên quyển sách kê hơi nghiêng'}.`;
      if (q.way === 'thả') return `Vật đang được giữ trên dốc, buông tay là trượt xuống. ${why}.`;
      if (q.way === 'chân') return `Vật vừa trượt tới chân dốc, lúc này nhanh nhất, ${pace(q.v)}. Hình dừng ở đúng lúc ấy.`;
      return `Vật đang trượt xuống dốc, ${rate}. ${why}, nên lúc nào cũng còn sức kéo dư làm nó nhanh thêm.`;
    },
    tryIt: round ? 'Giữ nguyên góc nghiêng, giảm dần hệ số ma sát và nhìn chấm đỏ trên bi: lúc nào bi bắt đầu vừa lăn vừa trượt?' : 'Tăng dần góc nghiêng từ 5° và tìm góc mà vật bắt đầu trượt.',
    see: round ? 'Dốc thoải mấy bi cũng lăn xuống. Đủ nhám thì bi lăn không trượt và gia tốc không phụ thuộc hệ số ma sát; ít nhám quá thì bi vừa lăn vừa trượt.' : 'Vật bắt đầu trượt khi tan α lớn hơn hệ số ma sát, dù khối lượng là bao nhiêu.',
    note: round ? 'Lấy g = 10 m/s². Bi là quả cầu đặc, coi ma sát nghỉ cực đại bằng ma sát trượt, bỏ qua ma sát lăn. Bi lăn không trượt khi tan α không quá 3,5μ.' : 'Lấy g = 10 m/s², coi ma sát nghỉ cực đại bằng ma sát trượt. Ma sát luôn chống lại chiều trượt: vật đi lên thì ma sát hướng xuống dốc.',
  };
}

// ------------------------------------------------------------------ con lắc đơn
const agm = (a: number, b: number): number => {
  for (let i = 0; i < 12; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return a;
};
/** chu kì đúng với mọi biên độ (hội tụ về 2π√(l/g) khi biên độ nhỏ) */
export const pendulumT = (l: number, g: number, a0: number) => (2 * Math.PI * Math.sqrt(l / g)) / agm(1, Math.cos(rad(a0) / 2));
let swing: {id: string; th: number[]} = {id: '', th: []};
/** li độ góc (rad) ở phần f ∈ [0,1) của chu kì, giải số phương trình không gần đúng */
export const theta = (a0: number, f: number) => {
  const N = 400;
  if (swing.id !== String(a0)) {
    const h = pendulumT(1, 1, a0) / N;
    let [x, v] = [rad(a0), 0];
    const th = [x];
    const acc = (y: number) => -Math.sin(y);
    for (let i = 0; i < N; i++) {
      const [k1x, k1v] = [v, acc(x)];
      const [k2x, k2v] = [v + (h / 2) * k1v, acc(x + (h / 2) * k1x)];
      const [k3x, k3v] = [v + (h / 2) * k2v, acc(x + (h / 2) * k2x)];
      const [k4x, k4v] = [v + h * k3v, acc(x + h * k3x)];
      x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      th.push(x);
    }
    swing = {id: String(a0), th};
  }
  const u = (((f % 1) + 1) % 1) * N;
  const i = Math.min(N - 1, Math.floor(u));
  return swing.th[i] + (swing.th[i + 1] - swing.th[i]) * (u - i);
};
export function pendulumScene(fig: Fig): SceneData {
  const side = fig.side as 1 | -1;
  const H = 440;
  const at = (p: P, t: number) => {
    const T = pendulumT(p.l, p.g, p.a0);
    const th = theta(p.a0, t / T);
    const v = Math.sqrt(Math.max(0, 2 * p.g * p.l * (Math.cos(th) - Math.cos(rad(p.a0)))));
    return {T, th: side * th, v, F: p.m * (p.g * Math.cos(th) + (v * v) / p.l)};
  };
  const R = (p: P) => 130 + 160 * Math.min(1, p.l / 2.5);
  return {
    viewBox: [W, H],
    sliders: [slider('l', 'Chiều dài dây l', 'm', 0.1, 2.5, 0.05, fig.num.l), slider('a0', 'Góc lệch ban đầu α₀', '°', 1, 80, 1, fig.num.a0, 90), slider('m', 'Khối lượng m', 'kg', 0.05, 1, 0.05, fig.num.m), slider('g', 'Gia tốc rơi tự do g', 'm/s²', 1.6, 25, 0.1, fig.num.g)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const q = at(p, t);
      const [ox, oy] = [W / 2, 42];
      const r = R(p);
      const x = ox + r * Math.sin(q.th);
      const y = oy + r * Math.cos(q.th);
      const A = rad(p.a0);
      const b = 15 + 9 * Math.cbrt(p.m);
      const out: Shape[] = [...support(ox - 120, oy, ox + 120, oy, 1)];
      // thước đo góc gắn ở điểm treo
      const pr = 74;
      out.push({t: 'path', d: `M${ox - pr} ${oy} A${pr} ${pr} 0 0 0 ${ox + pr} ${oy} Z`, fill: '#F2E3B3', stroke: '#B79E55', w: 1, o: 0.75});
      for (let d = -80; d <= 80; d += 10) {
        const a = rad(d);
        const h = d % 30 ? 6 : 11;
        out.push(ln(ox + pr * Math.sin(a), oy + pr * Math.cos(a), ox + (pr - h) * Math.sin(a), oy + (pr - h) * Math.cos(a), {stroke: '#7A6428', w: d % 30 ? 0.8 : 1.3}));
      }
      out.push(ln(ox, oy, ox, oy + r + 34, {stroke: C.grey, w: 1.2, dash: '5 5'}), {t: 'path', d: `M${ox - r * Math.sin(A)} ${oy + r * Math.cos(A)} A${r} ${r} 0 0 0 ${ox + r * Math.sin(A)} ${oy + r * Math.cos(A)}`, stroke: C.orange, w: 1.6, dash: '4 5'});
      for (const e of [-1, 1]) out.push({t: 'circle', cx: ox + e * r * Math.sin(A), cy: oy + r * Math.cos(A), r: b, fill: BRASS, stroke: '#7A6428', w: 1, o: 0.16});
      // vệt vị trí vừa qua: dày ở hai biên, thưa ở giữa vì qua giữa nhanh nhất
      for (let i = 1; i <= 6; i++) {
        const g = at(p, t - i * 0.022 * q.T).th;
        out.push({t: 'circle', cx: ox + r * Math.sin(g), cy: oy + r * Math.cos(g), r: b * (1 - i * 0.05), fill: BRASS, o: 0.16 - i * 0.02});
      }
      const len = Math.min(70, 26 * Math.abs(q.v));
      const vs = at(p, t + 0.004 * q.T).th > q.th ? 1 : -1;
      out.push(ln(ox, oy, x, y, {stroke: '#5E5342', w: 2.2}), {t: 'circle', cx: ox, cy: oy + 2, r: 6, fill: '#8E99A8', stroke: '#3D424A', w: 1.4, o: 1}, ...ball(x, y, b, BRASS));
      out.push(txt(ox + side * 134, oy - 3, `α₀ = ${f1(p.a0)}°`, {size: 14, bold: true, fill: '#8A4B0E', anchor: side > 0 ? 'start' : 'end', halo: true}));
      out.push(gripMark(x, y));
      const F = forceLayer(out, W, H);
      if (len > 5) F.force([x, y], [vs * Math.cos(q.th), -vs * Math.sin(q.th)], len, 'v', C.green, undefined, b);
      if (p.show === 1) {
        // cùng một tỉ lệ cho hai lực, dây căng nhất lúc qua đáy vẫn vừa khung
        const k = 84 / (p.m * p.g * (3 - 2 * Math.cos(A)));
        F.force([x, y], [0, 1], p.m * p.g * k, 'P', C.red, undefined, b);
        F.force([x, y], [-Math.sin(q.th), -Math.cos(q.th)], q.F * k, 'T', C.purple, undefined, b);
      }
      F.note(`l = ${f2(p.l)} m`, [...[0.62, 0.8, 0.45].map((z): XY => [ox - side * (r * z * Math.sin(A) + 40), oy + r * z * Math.cos(A)]), [ox - side * 60, oy + r + 50]], C.ink);
      return F.done();
    },
    readouts: [
      {label: 'Chu kì dao động', value: (p) => `${f3s(pendulumT(p.l, p.g, p.a0))} s`},
      {label: 'Theo công thức góc nhỏ T = 2π√(l/g)', value: (p) => {
        const t0 = 2 * Math.PI * Math.sqrt(p.l / p.g);
        return `${f3s(t0)} s (lệch ${f1((1 - t0 / pendulumT(p.l, p.g, p.a0)) * 100, 2)}%)`;
      }},
      {label: 'Tốc độ khi qua vị trí thấp nhất', value: (p) => `${f2(Math.sqrt(2 * p.g * p.l * (1 - Math.cos(rad(p.a0)))))} m/s`},
      {label: 'Tốc độ lúc này', value: (p, t) => `${f2(at(p, t).v)} m/s`},
      {label: 'Lực căng dây lúc này', value: (p, t) => `${f2(at(p, t).F)} N`},
      {label: 'Lực căng dây khi qua vị trí thấp nhất · ở biên', value: (p) => `${f2(p.m * p.g * (3 - 2 * Math.cos(rad(p.a0))))} N · ${f2(p.m * p.g * Math.cos(rad(p.a0)))} N`},
    ],
    tell: (p, t) => {
      const T = pendulumT(p.l, p.g, p.a0);
      const [where, back] = side > 0 ? ['phải', 'trái'] : ['trái', 'phải'];
      if (t < 1e-3) return `Quả nặng đang được giữ lệch sang ${where}, dây căng thẳng. Buông tay, trọng lực kéo nó về chỗ thấp nhất rồi nó theo đà lên bên ${back}.`;
      const hard = 3 - 2 * Math.cos(rad(p.a0));
      return `Quả nặng đung đưa, mỗi lượt đi và về ${T < 1 ? 'chưa đầy một giây' : `khoảng ${f1(T)} giây`}: đổ xuống thì nhanh dần, lên thì chậm dần, dừng một thoáng ở biên. ${hard < 1.1 ? 'Dây lúc nào cũng căng gần bằng trọng lượng quả nặng.' : `Qua đáy là lúc dây căng nhất, ${times(hard)} trọng lượng.`}`;
    },
    grip: {key: 'a0', name: 'quả nặng', release: 'play'},
    tryIt: 'Đổi khối lượng rồi đổi chiều dài dây, mỗi lần chỉ đổi một thứ và đọc chu kì.',
    see: 'Khối lượng không làm đổi chu kì. Dây dài gấp 4 thì chu kì gấp đôi.',
    note: 'Bỏ qua lực cản không khí. Góc lệch dưới khoảng 10° thì công thức góc nhỏ gần đúng; góc lớn thì chu kì thật dài hơn.',
  };
}
const f3s = (v: number) => f1(v, 3);

// ------------------------------------------------------------------ con lắc lò xo
export function springScene(fig: Fig): SceneData {
  const {flat, dir, n, round} = fig as unknown as {flat: boolean; dir: 1 | -1; n: number; round: boolean};
  const H = flat ? 280 : 420;
  const om = (p: P) => Math.sqrt(p.k / p.m);
  /** độ biến dạng khi cân bằng (cm) */
  const d0 = (p: P) => (flat ? 0 : ((p.m * G) / p.k) * 100);
  const x = (p: P, t: number) => p.A * Math.cos(om(p) * t);
  /** lực đàn hồi lên vật (N). Nằm ngang: dương là đẩy ra xa tường. Thẳng đứng: dương là hướng lên */
  const Fe = (p: P, t: number) => ((flat ? -x(p, t) : d0(p) + x(p, t)) / 100) * p.k;
  return {
    viewBox: [W, H],
    sliders: [slider('k', 'Độ cứng k', 'N/m', 10, 200, 5, fig.num.k), slider('m', 'Khối lượng m', 'kg', 0.1, 2, 0.05, fig.num.m), slider('A', 'Biên độ A', 'cm', 1, 10, 0.5, fig.num.A)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const show = p.show === 1;
      const label = kg(p.m);
      // tỉ lệ vẽ không đổi theo A, kẻo vật cầm đi ngược tay khi kéo biên độ
      const s = Math.min(8, 60 / Math.max(10, fig.num.A));
      const b = 40 + 18 * Math.cbrt(p.m);
      const out: Shape[] = [];
      if (flat) {
        const [wx, y] = [dir > 0 ? 70 : W - 70, 190];
        const eq = wx + dir * 240;
        const m = eq + dir * x(p, t) * s;
        const mid = m + (dir * b) / 2;
        const o0 = eq + (dir * b) / 2;
        out.push(...support(wx, y - 96, wx, y, dir > 0 ? -1 : 1), ...support(Math.min(wx, wx + dir * 500), y, Math.max(wx, wx + dir * 500), y, -1), ...groundShadow(mid, y, b * 0.55, 3.5));
        for (const e of [-1, 1]) out.push({t: 'rect', x: o0 + e * p.A * s - b / 2, y: y - b, w: b, h: b, rx: 3, fill: WOOD, o: 0.13});
        out.push({t: 'rect', x: Math.min(wx, wx + dir * 7), y: y - b / 2 - 12, w: 7, h: 24, fill: '#8E99A8', stroke: '#3D424A', sw: 1}, ...coil(wx + dir * 7, y - b / 2, m, y - b / 2, n, 13), ...body([mid, y - b / 2], b, round, WOOD, undefined, [1, 0], true), txt(mid, y - 6, label, {size: 12, bold: true, fill: '#FFFFFF'}));
        const v = -Math.sin(om(p) * t) * dir;
        if (Math.abs(v) > 0.12) out.push(vec(mid, y - b - 16, mid + v * 58, y - b - 16, C.green, 3.2), txt(mid + v * 58 + Math.sign(v) * 12, y - b - 11, 'v', {size: 15, bold: true, fill: C.green}));
        const o = eq + (dir * b) / 2;
        out.push(ln(o, y + 20, o, y - 108, {stroke: C.grey, w: 1.2, dash: '4 4'}), txt(o, y + 36, 'O', {size: 15, bold: true}), ln(o - p.A * s, y + 48, o + p.A * s, y + 48, {stroke: C.orange, w: 2}), ...[-1, 1].map((k) => ln(o + k * p.A * s, y + 42, o + k * p.A * s, y + 54, {stroke: C.orange, w: 2})), txt(o - p.A * s, y + 72, '−A', {size: 13, bold: true, fill: C.orange}), txt(o + p.A * s, y + 72, 'A', {size: 13, bold: true, fill: C.orange}), gripMark(m + (dir * b) / 2, y - b / 2));
        const F = forceLayer(out, W, H);
        const e = Fe(p, t) / ((p.k * p.A) / 100);
        if (show) F.force([mid, y - b / 2 - 3], [Math.sign(e * dir) || 1, 0], Math.abs(e) * (b / 2 + 40), 'Fđh', C.purple, undefined, b / 2);
        return F.done();
      }
      const cx = 250;
      const wy = dir > 0 ? 34 : H - 34;
      const nat = wy + dir * (dir > 0 ? 120 : 190);
      // độ biến dạng lúc cân bằng quá dài so với khung (lò xo mềm, vật nặng) thì vẽ rút ngắn, chữ vẫn ghi số thật
      const gap = Math.min(d0(p) * s, 70);
      const eq = nat + gap;
      const m = eq + x(p, t) * s;
      const mid = m + (dir * b) / 2;
      out.push(...support(cx - 90, wy, cx + 90, wy, dir > 0 ? 1 : -1));
      // thước đứng cạnh lò xo và kim gắn vào vật: đọc li độ ngay trên hình (mỗi vạch 1 cm, số 0 ở vị trí cân bằng)
      const rx = cx - 118;
      const span = Math.max(4, Math.ceil(p.A) + 1);
      out.push({t: 'rect', x: rx - 16, y: eq - span * s - 6, w: 26, h: 2 * span * s + 12, rx: 3, fill: '#F2E3B3', grad: ['#E3CF91', '#F8EDC8', '#E3CF91'], gdir: 'h', stroke: '#B79E55', sw: 1});
      for (let i = -span; i <= span; i++) out.push(ln(rx + 10, eq + i * s, rx + (i % 5 ? 4 : -1), eq + i * s, {stroke: '#5A4A1E', w: i % 5 ? 0.8 : 1.4}), ...(i % 5 ? [] : [txt(rx - 3, eq + i * s + 4, String(Math.abs(i)), {tick: ['cm', i], size: 11, anchor: 'end', fill: '#5A4A1E', halo: false})]));
      out.push(poly([[rx + 11, m], [rx + 24, m - 5], [rx + 24, m + 5]], {fill: C.red, close: true}), ln(rx + 22, m, cx - b / 2, m, {stroke: C.red, w: 1.4}));
      for (const e of [-1, 1]) out.push({t: 'rect', x: cx - b / 2, y: eq + e * p.A * s + (dir > 0 ? 0 : -b), w: b, h: b, rx: 3, fill: WOOD, o: 0.12});
      out.push(...coil(cx, wy, cx, m, n, 14), ...(round || dir < 0 ? body([cx, mid], b, round, WOOD, show ? undefined : label, [1, 0], true) : mass(cx, m - 6, b * 0.95, b * 0.9, BRASS, show ? undefined : label)));
      const v = -Math.sin(om(p) * t);
      if (Math.abs(v) > 0.12) out.push(vec(cx + b / 2 + 18, mid, cx + b / 2 + 18, mid + v * 52, C.green, 3.2), txt(cx + b / 2 + 32, mid + v * 52 + 5, 'v', {size: 15, bold: true, fill: C.green}));
      const line = (yy: number, label: string, col: string) => out.push(ln(cx - 96, yy, cx + 130, yy, {stroke: col, w: 1.4, dash: '5 4'}), txt(cx + 138, yy + 5, label, {size: 12.5, bold: true, fill: col, anchor: 'start'}));
      if (gap > 14) line(nat, `lò xo không biến dạng${gap < d0(p) * s ? ' (vẽ rút ngắn)' : ''}`, C.grey);
      line(eq, `cân bằng: ${dir > 0 ? 'dãn' : 'nén'} ${f2(d0(p))} cm`, C.orange);
      out.push(gripMark(cx, m + (dir * b) / 2));
      const F = forceLayer(out, W, H);
      if (show) {
        const [w, fe] = [p.m * G, Fe(p, t)];
        const q = 74 / (w + (p.k * p.A) / 100);
        F.force([cx, mid], [0, 1], w * q, 'P', C.red, -1, b / 2);
        F.force([cx, mid], [0, -Math.sign(fe) || 1], Math.abs(fe) * q, 'Fđh', C.purple, -1, b / 2);
        F.note(label, [[cx - b / 2 - 26, mid + 4], [cx - b / 2 - 26, mid + 20], [cx - b / 2 - 26, mid - 14]], '#6B4A1E', 12);
      }
      return F.done();
    },
    readouts: [
      {label: 'Chu kì T = 2π√(m/k)', value: (p) => `${f3s((2 * Math.PI) / om(p))} s`},
      {label: 'Tần số', value: (p) => `${f2(om(p) / (2 * Math.PI))} Hz`},
      ...(flat ? [] : [{label: `Độ ${dir > 0 ? 'dãn' : 'nén'} của lò xo ở vị trí cân bằng`, value: (p: P) => `${f2(d0(p))} cm`}]),
      {label: 'Li độ lúc này', value: (p, t) => `${f2(x(p, t))} cm`},
      {label: 'Tốc độ lúc này', value: (p, t) => `${f1(Math.abs(p.A * om(p) * Math.sin(om(p) * t)), 1)} cm/s`},
      {label: 'Lực đàn hồi lúc này', value: (p, t) => `${f2(Math.abs(Fe(p, t)))} N`},
      {label: 'Cơ năng', value: (p) => `${f1(0.5 * p.k * (p.A / 100) ** 2 * 1000, 1)} mJ`},
    ],
    tell: (p, t) => {
      const T = (2 * Math.PI) / om(p);
      const [out, back] = flat ? ['ra xa tường, lò xo bị dãn', 'về phía tường'] : dir > 0 ? ['xuống thấp, lò xo bị dãn thêm', 'lên'] : ['xuống thấp, lò xo bị nén thêm', 'lên'];
      if (t < 1e-3) return `Vật đang được giữ lệch ${out}. Buông tay, lò xo ${flat || dir > 0 ? 'kéo' : 'đẩy'} vật ${back}.`;
      const pace = T < 0.5 ? 'rất nhanh, như rung' : T < 1.2 ? 'nhanh, mỗi giây chừng một hai lượt' : `chậm rãi, mỗi lượt khoảng ${f1(T)} giây`;
      return flat
        ? `Vật chạy qua chạy lại ${pace}. Càng xa chỗ cân bằng lò xo kéo về càng mạnh và vật càng chậm; qua chỗ cân bằng thì nhanh nhất nên vượt sang phía kia.`
        : `Vật nhún lên nhún xuống ${pace}. Ở dưới chỗ cân bằng lực lò xo thắng, ở trên thì trọng lực thắng, nên nó luôn bị kéo về rồi lại theo đà vượt qua.`;
    },
    grip: {key: 'A', name: 'vật', release: 'play'},
    tryIt: 'Tăng khối lượng gấp 4 rồi đọc chu kì. Sau đó chỉ đổi biên độ.',
    see: 'Khối lượng gấp 4 thì chu kì gấp đôi. Biên độ không làm đổi chu kì.',
    note: flat ? 'Bỏ qua ma sát và khối lượng lò xo.' : 'Lấy g = 10 m/s², bỏ qua lực cản và khối lượng lò xo. Li độ tính từ vị trí cân bằng, chiều dương hướng xuống.',
  };
}

// ------------------------------------------------------------------ vật trong chất lỏng
/** z (%): vật treo lực kế: phần vật nhúng vào nước; vật thả tự do: tay ấn vật nổi xuống hoặc nhấc vật chìm khỏi đáy */
export const floatState = (p: P, hung: boolean) => {
  const P0 = p.rho * p.V * 1e-6 * G;
  const z = (p.z ?? (hung ? 100 : 0)) / 100;
  const rest = Math.min(1, p.rho / p.rhoL);
  const sub = hung ? Math.min(z, rest) : p.rho < p.rhoL ? rest + (1 - rest) * z : 1;
  const F = p.rhoL * p.V * 1e-6 * G * sub;
  const net = P0 - F;
  const held = !hung && z > 0;
  const state = p.rho < p.rhoL && (hung ? z >= rest : !held) ? 'nổi' : hung ? 'treo' : held && p.rho !== p.rhoL ? (net < 0 ? 'ấn' : 'nâng') : p.rho === p.rhoL ? 'lơ lửng' : 'chìm';
  return {P: P0, F, sub, T: hung ? Math.max(0, net) : 0, N: !hung && !held ? Math.max(0, net) : 0, hand: held ? net : 0, state};
};
/** phần chiều cao chìm ứng với phần thể tích chìm (quả cầu: giải phương trình chỏm cầu) */
export const depthOf = (sub: number, round: boolean) => {
  if (!round || sub >= 1) return sub;
  let [a, b] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (m * m * (3 - 2 * m) < sub) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
export function buoyScene(fig: Fig): SceneData {
  const {hung, round, size: rel, level} = fig as unknown as {hung: boolean; round: boolean; size: number; level: number};
  const H = 430; // chừa chỗ cho mũi tên P khi vật nằm đáy
  const [x0, x1, y0, y1] = [150, 450, 80, 372];
  const wy = y1 - level * (y1 - y0) * 0.92;
  const s0 = Math.max(52, Math.min(112, rel * (x1 - x0)));
  const V0 = fig.num.V;
  return {
    viewBox: [W, H],
    sliders: [slider('rho', 'Khối lượng riêng của vật', 'kg/m³', 100, 8000, 50, fig.num.rho), slider('rhoL', 'Khối lượng riêng của chất lỏng', 'kg/m³', 600, 1400, 50, fig.num.rhoL), slider('V', 'Thể tích vật', 'cm³', 50, 500, 10, V0), slider('z', hung ? 'Phần vật nhúng vào chất lỏng' : 'Tay ấn hoặc nhấc vật', '%', 0, 100, 1, hung ? 100 : 0)],
    toggles: [{key: 'show', label: 'Hiện các lực', value: true}],
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const q = floatState(p, hung);
      const s = Math.min(130, s0 * Math.cbrt(p.V / V0));
      const cx = (x0 + x1) / 2;
      const d = depthOf(q.sub, round) * s;
      const low = y1 - 4 - s / 2;
      const rise = Math.max(0, low - (wy + s / 2 + 8));
      const cy = q.state === 'nổi' || q.state === 'ấn' ? wy + d - s / 2 + (q.state === 'nổi' ? 1.4 * Math.sin(t * 2) : 0) : q.state === 'lơ lửng' && !hung ? low - 6 - (Math.max(0, rise - 6) * (100 - p.z)) / 100 : hung ? (q.sub < 1 ? wy + d - s / 2 : Math.min(low - 20, wy + s / 2 + 26)) : low - (rise * p.z) / 100;
      const heavy = p.rho >= 2000;
      const T = tank(x0, x1, y0, y1, wy, p.rhoL > 1100 ? '#7FB9A8' : p.rhoL < 900 ? '#E3C46A' : '#79B4DC', t);
      const out: Shape[] = [...support(x0 - 50, y1 + 12, x1 + 50, y1 + 12, -1), ...T.back];
      if (q.state === 'chìm') out.push(...groundShadow(cx, y1 - 4, s * 0.5, 4));
      if (heavy && q.sub >= 1) out.push(...bubbles(cx, s * 0.6, wy, cy, t));
      out.push(...body([cx, cy], s, round, heavy ? '#7D8896' : WOOD, undefined, [1, 0], !heavy), ...T.front);
      if (hung) {
        const slack = q.state === 'nổi';
        const topOf = cy - s / 2;
        const my = Math.min(topOf - 76, 14);
        // lực kế nằm trên cốc, đi xuống cùng vật
        out.push(ln(cx, 0, cx, my, {stroke: '#4A4F58', w: 2}), ...forceMeter(cx, my, 62, q.T, Math.max(q.P, 1e-6) * 1.15), slack ? {t: 'path', d: `M${cx} ${my + 70} Q${cx + 40} ${(my + 70 + topOf) / 2} ${cx} ${topOf}`, stroke: '#5E5342', w: 2} : ln(cx, my + 70, cx, topOf, {stroke: '#5E5342', w: 2}), txt(cx + 24, Math.max(18, my + 34), `Lực kế: ${f2(q.T)} N`, {size: 15, bold: true, anchor: 'start', fill: C.purple}));
      }
      out.push(txt(545, 200, {nổi: 'Vật nổi', chìm: 'Vật chìm', 'lơ lửng': 'Vật lơ lửng', treo: q.sub <= 0 ? 'Vật ở ngoài không khí' : q.sub < 1 ? 'Vật nhúng một phần' : 'Vật nhúng hết', ấn: 'Tay ấn vật xuống', nâng: 'Tay nhấc vật lên'}[q.state as 'nổi'] ?? '', {size: 17, bold: true, fill: C.green}), gripMark(cx, cy));
      const L = forceLayer(out, W, H);
      if (p.show === 1) {
        const k = Math.min((s / 2 + 30) / Math.max(q.P, q.F, 1e-9), (cy - s / 2 - 8) / (q.T || 1e-9));
        const c = s / 2 + 12;
        const l = hung ? Math.min(22, s * 0.3) : 9; // treo lực kế: P và T cùng một đường, lệch ra khỏi thân lực kế
        L.force([cx - l, cy], [0, 1], q.P * k, `P = ${f2(q.P)} N`, C.red, -1, c);
        L.force([cx + 9, cy], [0, -1], q.F * k, `FA = ${f2(q.F)} N`, C.blue, 1, c);
        L.force([cx + s * 0.3, cy + s / 2], [0, -1], q.N * k, `N = ${f2(q.N)} N`, C.orange, 1, c);
        L.force([cx - l, cy - s / 2], [0, -1], q.T * k, `T = ${f2(q.T)} N`, C.purple, -1, c);
      }
      // tay ấn từ trên xuống, nhấc từ trên lên: mũi tên dài theo lực, chạm mặt trên của vật
      const f = Math.abs(q.hand) > 1e-6 ? 26 + 34 * Math.min(1, Math.abs(q.hand) / Math.max(q.P, q.F)) : 0;
      L.force([cx + s * 0.3, cy - s / 2 - (q.hand < 0 ? f : 0)], [0, q.hand < 0 ? 1 : -1], f, `F tay = ${f2(Math.abs(q.hand))} N`, C.green, 1, s * 0.2 + 12);
      return L.done();
    },
    readouts: [
      {label: 'Trọng lượng của vật', value: (p) => `${f2(floatState(p, hung).P)} N`},
      {label: 'Lực đẩy Archimedes', value: (p) => `${f2(floatState(p, hung).F)} N`},
      {label: 'Phần thể tích chìm', value: (p) => `${f1(floatState(p, hung).sub * 100, 1)}% (${f1(floatState(p, hung).sub * p.V, 1)} cm³)`},
      {label: hung ? 'Số chỉ lực kế' : 'Đáy bình đỡ vật', value: (p) => `${f2(hung ? floatState(p, hung).T : floatState(p, hung).N)} N`},
    ],
    tell: (p) => {
      const q = floatState(p, hung);
      const tenth = (v: number) => (v > 0.95 ? 'gần như cả vật' : v < 0.08 ? 'một chút xíu' : `chừng ${Math.max(1, Math.round(v * 10))} phần 10 vật`);
      if (q.state === 'nổi') return `Vật nổi yên trên mặt chất lỏng, ${hung ? 'dây chùng, ' : ''}${tenth(q.sub)} chìm bên dưới. Phần chìm chiếm chỗ chất lỏng nên bị đẩy lên, sức đẩy vừa bằng trọng lượng của vật.`;
      if (q.state === 'lơ lửng') return 'Vật lơ lửng: đặt ở độ sâu nào nó nằm yên ở đó. Nó nặng đúng bằng phần chất lỏng nó chiếm chỗ, nên sức đẩy lên vừa bằng trọng lượng.';
      if (q.state === 'chìm') return `Vật chìm, nằm dưới đáy bình. Chất lỏng vẫn đẩy vật lên, nhưng sức đẩy ${q.F / q.P > 0.8 ? 'kém trọng lượng một chút' : q.F / q.P > 0.4 ? 'chỉ cỡ một nửa trọng lượng' : 'nhỏ hơn trọng lượng nhiều'}, phần còn thiếu do đáy bình đỡ.`;
      if (q.state === 'ấn') return q.sub >= 1 ? 'Tay đang ấn vật ngập hết. Sức đẩy lên lúc này lớn nhất và hơn trọng lượng, nên tay thấy bị đội lên như khi ấn quả bóng xuống chậu nước.' : 'Tay đang ấn vật xuống sâu hơn chỗ nó tự nổi. Nó chiếm chỗ nhiều chất lỏng hơn nên bị đẩy lên mạnh hơn, bỏ tay ra là trồi lên.';
      if (q.state === 'nâng') return `Tay đang nhấc vật khỏi đáy, vật vẫn ngập trong chất lỏng. Tay thấy nhẹ hơn ở ngoài không khí, vì chất lỏng đỡ hộ ${q.F / q.P > 0.5 ? 'hơn nửa' : 'một phần'} trọng lượng.`;
      if (q.sub <= 0) return 'Vật treo ngoài không khí, chưa chạm chất lỏng. Lực kế chỉ đúng trọng lượng của vật.';
      return q.sub < 1 ? `Vật treo ở lực kế, ${tenth(q.sub)} đã nhúng xuống. Nhúng càng sâu chất lỏng đẩy lên càng mạnh, nên lực kế chỉ càng ít.` : 'Vật treo ở lực kế và đã ngập hẳn. Sức đẩy không tăng nữa, nên hạ sâu thêm lực kế vẫn chỉ như cũ, hụt đúng bằng phần chất lỏng đỡ hộ.';
    },
    grip: {key: 'z', name: 'vật'},
    tryIt: hung ? 'Nhấc vật ra khỏi nước rồi nhúng dần xuống, đọc số chỉ lực kế.' : 'Ấn vật nổi xuống hoặc nhấc vật chìm lên và xem tay phải dùng lực bao nhiêu.',
    see: hung ? 'Nhúng càng sâu lực kế chỉ càng nhỏ, tới khi chìm hết thì thôi giảm. Phần giảm đi đúng bằng lực đẩy Archimedes.' : 'Vật nổi khi khối lượng riêng nhỏ hơn chất lỏng. Phần chìm bằng tỉ số hai khối lượng riêng.',
    note: 'Lấy g = 10 m/s². Lực đẩy Archimedes bằng trọng lượng phần chất lỏng bị vật chiếm chỗ.',
  };
}

// ------------------------------------------------------------------ ròng rọc
export function pulleyScene(fig: Fig): SceneData {
  const {type, two, load, hang} = fig as unknown as {type: 'fixed' | 'movable'; two: boolean; load: 1 | -1; hang?: [number, number]};
  const H = two ? 500 : 410;
  const r = 44;
  const wheel = (x: number, y: number, a: number): Shape[] => pulley(x, y, r, undefined, a);
  const ROPE = '#8A6236';
  const rope = (x: number, a: number, b: number): Shape[] => [ln(x, a, x, b, {stroke: '#5E4322', w: 4}), ln(x, a, x, b, {stroke: '#D9B382', w: 1.6, dash: '4 4'})];
  const over = (x: number, y: number): Shape => ({t: 'path', d: `M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r} ${y}`, stroke: ROPE, w: 4});
  const load3 = (x: number, y: number, m: number, top: number, name: string): Shape[] => {
    const s = size(m, top);
    return [...mass(x, y - 3, s * 1.1, s, name === 'm₂' ? '#B8734F' : BRASS, kg(m)), ...(name ? [txt(x, y + s + 28, name, {size: 14, bold: true, fill: C.grey})] : [])];
  };
  const cx = W / 2;
  if (two) {
    const q = (p: P) => ({a: ((p.m2 - p.m1) / (p.m1 + p.m2)) * G, T: ((2 * p.m1 * p.m2) / (p.m1 + p.m2)) * G});
    const at = (p: P, t: number) => {
      const {a} = q(p);
      // vật nặng xuống tới mức thấp hơn chỗ đã vẽ 1 m thì hình dừng, vật nhẹ vẫn còn dưới ròng rọc
      const room = 1 - Math.sign(a) * p.y0;
      const s = Math.min(room, 0.5 * Math.abs(a) * t * t);
      return {s: Math.sign(a) * s, v: s < room ? Math.abs(a) * t : Math.sqrt(2 * Math.abs(a) * room), done: s >= room};
    };
    return {
      viewBox: [W, H],
      sliders: [slider('m1', 'Vật bên trái m₁', 'kg', 0.5, 10, 0.5, fig.num.m1), slider('m2', 'Vật bên phải m₂', 'kg', 0.5, 10, 0.5, fig.num.m2), slider('y0', 'Tay giữ m₁ cao hơn lúc đầu', 'm', -0.5, 0.5, 0.05, 0)],
      time: {max: 4, label: 'Thời gian', unit: 's'},
      draw: (p, t) => {
        const {s, done} = at(p, t);
        const top = Math.max(p.m1, p.m2);
        const y = 90;
        // độ dài hai nhánh dây lúc đầu theo đúng hình vẽ
        const [h1, h2] = (hang ?? [3, 3]).map((v) => Math.min(275, Math.max(210, y + v * r)));
        const [yl, yr] = [h1 - (s + p.y0) * 65, h2 + (s + p.y0) * 65];
        const {a, T} = q(p);
        const out: Shape[] = [...support(cx - 100, 18, cx + 100, 18, 1), ln(cx, 18, cx, y, {stroke: '#66707D', w: 7}), ...wheel(cx, y, ((s + p.y0) * 65) / r), over(cx, y), ...rope(cx - r, y, yl), ...rope(cx + r, y, yr), ...load3(cx - r, yl, p.m1, top, ''), ...load3(cx + r, yr, p.m2, top, '')];
        out.push(txt(cx, H - 10, Math.abs(a) < 1e-9 ? 'Hai vật nặng bằng nhau: hệ đứng yên' : done ? `${a > 0 ? 'm₂' : 'm₁'} đã xuống hết đường, hình dừng ở đây` : `${a > 0 ? 'm₂' : 'm₁'} đi xuống nhanh dần đều`, {size: 15, bold: true, fill: Math.abs(a) < 1e-9 ? '#B45309' : C.green}), gripMark(cx - r, yl + 24));
        const F = forceLayer(out, W, H);
        const k = 56 / (top * G);
        [{x: cx - r, y: yl, m: p.m1, z: -1 as const, name: '₁'}, {x: cx + r, y: yr, m: p.m2, z: 1 as const, name: '₂'}].forEach((o) => {
          const h = size(o.m, top);
          F.force([o.x, o.y + 6], [0, -1], T * k, `T = ${f2(T)} N`, C.purple, o.z, h * 0.5 + 6);
          F.force([o.x, o.y + h + 12], [0, 1], o.m * G * k, `P${o.name} = ${f1(o.m * G)} N`, C.red, o.z);
          F.note(`m${o.name}`, [[o.x + o.z * (h * 0.55 + 16), o.y + h / 2 + 8], [o.x + o.z * (h * 0.55 + 16), o.y + h / 2 + 26]], '#5B5F66');
        });
        return F.done();
      },
      grip: {key: 'y0', name: 'vật m₁', release: 'play'},
      readouts: [{label: 'Gia tốc của hệ', value: (p) => `${f2(Math.abs(q(p).a))} m/s²`}, {label: 'Lực căng dây', value: (p) => `${f2(q(p).T)} N`}, {label: 'Tốc độ lúc này', value: (p, t) => `${f2(at(p, t).v)} m/s`}],
      tell: (p, t) => {
        const {a, T} = q(p);
        if (Math.abs(a) < 1e-9) return 'Hai vật nặng bằng nhau, dây hai bên kéo như nhau nên hệ đứng yên ở bất cứ chỗ nào đặt tay.';
        const [big, low] = a > 0 ? ['bên phải', 'bên trái'] : ['bên trái', 'bên phải'];
        const rate = Math.abs(a) > 6 ? 'nhanh gần như rơi' : Math.abs(a) > 2 ? 'mỗi lúc một nhanh' : 'nhanh lên từ từ';
        if (t < 1e-3) return `Vật ${big} nặng hơn. Tay đang giữ cho hệ đứng yên; buông ra thì vật ${big} đi xuống và dây kéo vật ${low} đi lên.`;
        if (at(p, t).done) return `Vật ${big} đã xuống hết đường, vật ${low} được kéo lên gần ròng rọc. Hình dừng ở đúng lúc ấy.`;
        return `Vật ${big} đi xuống, kéo vật ${low} lên cùng tốc độ, ${rate}. Dây căng kém trọng lượng vật nặng nhưng hơn trọng lượng vật nhẹ, nên bên nặng xuống, bên nhẹ lên.`;
      },
      tryIt: 'Cầm vật m₁ rồi buông tay. Sau đó đặt hai vật bằng nhau và thử lại.',
      see: 'Chênh lệch càng lớn, hệ chạy càng nhanh. Lực căng luôn nằm giữa hai trọng lượng.',
      note: 'Lấy g = 10 m/s². Dây không dãn, bỏ qua khối lượng dây, ròng rọc và ma sát.',
    };
  }
  const half = type === 'movable';
  /** tay kéo đầu dây đi bao nhiêu thì vật lên bấy nhiêu (ròng rọc động: một nửa) */
  const h = (p: P) => p.s / (half ? 2 : 1);
  const handle = (x: number, y: number): Shape[] => [{t: 'circle', cx: x, cy: y, r: 9, stroke: '#5E4322', w: 4.5}, {t: 'circle', cx: x, cy: y, r: 9, stroke: '#D9B382', w: 1.6}];
  /** thước đo đoạn vật đã lên */
  const rise = (x: number, y: number, px: number, s: number): Shape[] => (px < 4 ? [] : [ln(x - 7, y, x + 7, y, {stroke: C.green, w: 2}), ln(x - 7, y + px, x + 7, y + px, {stroke: C.green, w: 2}), arrow(x, y + px, x, y, C.green, 2.4), txt(x + (x < cx ? -10 : 10), y + px / 2 + 5, `${f2(s)} m`, {size: 14, bold: true, fill: C.green, anchor: x < cx ? 'end' : 'start', halo: true})]);
  return {
    viewBox: [W, H],
    sliders: [slider('m1', 'Khối lượng vật', 'kg', 0.5, 20, 0.5, fig.num.m1), slider('s', 'Đoạn dây đã kéo', 'm', 0, half ? 1 : 0.5, 0.01, 0)],
    draw: (p) => {
      const F = (p.m1 * G) / (half ? 2 : 1);
      const s = h(p);
      const k = 160;
      const col = C.red;
      if (!half) {
        const y = 90;
        const [xl, xf] = [cx + load * r, cx - load * r];
        const yb = 270 - s * k;
        const yf = 190 + s * k;
        return [...support(cx - 100, 18, cx + 100, 18, 1), ln(cx, 18, cx, y, {stroke: '#66707D', w: 7}), ...wheel(cx, y, (load * -s * k) / r), over(cx, y), ...rope(xl, y, yb), ...rope(xf, y, yf), ...handle(xf, yf), ...load3(xl, yb, p.m1, p.m1, ''), ...rise(xl + load * 52, yb + size(p.m1, p.m1) + 12, s * k, s), gripMark(xf, yf), vec(xf, yf, xf, yf + 62, col, 4), txt(xf - load * 12, yf + 44, `F = ${f1(F)} N`, {size: 14, bold: true, fill: col, anchor: load > 0 ? 'end' : 'start'}), txt(xl + load * 40, yb + 34, `P = ${f1(p.m1 * G)} N`, {size: 14, bold: true, fill: C.blue, anchor: load > 0 ? 'start' : 'end'})];
      }
      // đầu dây lên gấp đôi ròng rọc, vẽ đúng tỉ lệ ấy
      const y = 240 - s * 70;
      const [xp, xw] = [cx + load * r, cx - load * r];
      const yf = 130 - 2 * s * 70;
      return [...support(xw - 60, 24, xw + 60, 24, 1), ...rope(xw, 24, y), ...rope(xp, y, yf), ...wheel(cx, y, (load * -s * 70) / r), {t: 'path', d: `M${cx - r} ${y} A${r} ${r} 0 0 0 ${cx + r} ${y}`, stroke: ROPE, w: 4}, ln(cx, y, cx, y + r + 24, {stroke: '#66707D', w: 6}), ...handle(xp, yf), ...load3(cx, y + r + 24, p.m1, p.m1, ''), ...rise(cx - load * 78, y + r + 36 + size(p.m1, p.m1), s * 70, s), gripMark(xp, yf), vec(xp, yf, xp, yf - 34, col, 4), txt(xp + load * 14, yf - 10, `F = ${f1(F)} N`, {size: 14, bold: true, fill: col, anchor: load > 0 ? 'start' : 'end'}), txt(cx - load * 52, y + r + 56, `P = ${f1(p.m1 * G)} N`, {size: 14, bold: true, fill: C.blue, anchor: load > 0 ? 'end' : 'start'})];
    },
    readouts: [
      {label: 'Trọng lượng của vật', value: (p) => `${f1(p.m1 * G)} N`},
      {label: 'Lực kéo cần dùng', value: (p) => `${f1((p.m1 * G) / (half ? 2 : 1))} N`},
      {label: 'Vật lên cao', value: (p) => `${f2(h(p))} m`},
      {label: 'Đầu dây phải kéo', value: (p) => `${f2(p.s)} m`},
      {label: 'Công đã kéo', value: (p) => `${f1(p.m1 * G * h(p))} J`},
    ],
    tell: (p) => half
      ? `${p.s < 0.005 ? 'Vật treo yên dưới ròng rọc động, tay giữ đầu dây.' : 'Tay kéo đầu dây lên, vật lên theo nhưng chỉ được nửa đoạn tay đi.'} Vật treo trên hai nhánh dây, một nhánh buộc vào trần, nên tay chỉ chịu một nửa trọng lượng.`
      : `${p.s < 0.005 ? 'Vật treo yên một bên ròng rọc, tay giữ đầu dây bên kia.' : 'Tay kéo đầu dây xuống, vật bên kia lên đúng bằng đoạn tay kéo.'} Ròng rọc chỉ đổi hướng kéo, tay vẫn phải dùng lực bằng cả trọng lượng của vật.`,
    grip: {key: 's', name: 'đầu dây'},
    tryIt: 'Cầm đầu dây kéo, so quãng đường đầu dây với độ cao vật lên.',
    see: half ? 'Lực kéo chỉ bằng nửa trọng lượng, nhưng phải kéo dây dài gấp đôi. Công không đổi.' : 'Lực kéo bằng trọng lượng của vật. Ròng rọc cố định chỉ đổi hướng kéo, không lợi về lực.',
    note: `Lấy g = 10 m/s², kéo đều, bỏ qua ma sát và khối lượng ${half ? 'ròng rọc, dây' : 'dây'}.`,
  };
}
