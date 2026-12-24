/** Nét vẽ tay giả lập cho sơ đồ mạch: đường rung nhẹ, đầu dây hụt / quá tay, hộp không khép kín hẳn. */
import type {Pt} from '../utils/circuit/netlist';
import {HAND, handBox, handCurve, handLine, handRing} from './handInk.fixture';

export type Ink = {points: Pt[]};
type V = [number, number];

export function pen(seed: number, wobble = 1.6, slop = 6) {
  let s = seed * 7919 + 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const jig = (k: number) => rnd() * k;
  /** đường gấp khúc vẽ một nét, hai đầu lệch tối đa `slop` */
  const line = (...v: V[]): Ink => {
    if (HAND.now) return handLine(HAND.now, v, slop, wobble);
    const pts = v.map(([x, y], i): V => (i === 0 || i === v.length - 1 ? [x + jig(slop), y + jig(slop)] : [x + jig(slop * 0.6), y + jig(slop * 0.6)]));
    const out: Pt[] = [];
    let [px, py] = [0, 0];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        px = px * 0.8 + jig(wobble) * 0.5;
        py = py * 0.8 + jig(wobble) * 0.5;
        out.push({x: a[0] + ((b[0] - a[0]) * k) / n + px, y: a[1] + ((b[1] - a[1]) * k) / n + py});
      }
    }
    return {points: out};
  };
  /** đường cong trơn vẽ một nét: tay lệch chậm vài px chứ không gãy khúc */
  const curve = (...v: V[]): Ink => {
    if (HAND.now) return handCurve(HAND.now, v, slop, wobble);
    const [ax, ay, bx, by] = [jig(slop * 0.5), jig(slop * 0.5), jig(slop * 0.5), jig(slop * 0.5)];
    let [px, py] = [0, 0];
    return {points: v.map(([x, y], i) => {
      const t = i / (v.length - 1);
      px = px * 0.85 + jig(wobble) * 0.35;
      py = py * 0.85 + jig(wobble) * 0.35;
      return {x: x + ax * (1 - t) + bx * t + px, y: y + ay * (1 - t) + by * t + py};
    })};
  };
  const ring = (x: number, y: number, r: number): Ink => {
    if (HAND.now) return handRing(HAND.now, x, y, r);
    const a0 = rnd() * 3;
    const sweep = 2 * Math.PI + jig(0.25);
    const [ex, ey] = [1 + jig(0.08), 1 + jig(0.08)];
    return {points: Array.from({length: 46}, (_, k) => ({x: x + r * ex * Math.cos(a0 + (sweep * k) / 45) + jig(0.7), y: y + r * ey * Math.sin(a0 + (sweep * k) / 45) + jig(0.7)}))};
  };
  const small = (k: number) => {
    const keep = slop;
    slop = Math.min(slop, k);
    return () => void (slop = keep);
  };
  const box = (x: number, y: number, w: number, h: number): Ink[] => {
    if (HAND.now) return handBox(HAND.now, x, y, w, h);
    const done = small(3);
    const o = [line([x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2])];
    done();
    return o;
  };
  const box4 = (x: number, y: number, w: number, h: number): Ink[] => {
    const done = small(2.5);
    const [l, r, t, b] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
    const o = [line([l, t], [r, t]), line([r, t], [r, b]), line([l, b], [r, b]), line([l, t], [l, b])];
    done();
    return o;
  };
  /** nguồn nằm trên dây dọc (v) hoặc ngang; vạch dài phía `plus` = -1 trên / trái, 1 dưới / phải */
  const battery = (x: number, y: number, vertical: boolean, plus: 1 | -1 = -1, cells = 1): Ink[] => {
    const done = small(2);
    const o: Ink[] = [];
    const n = cells * 2;
    for (let k = 0; k < n; k++) {
      const d = plus * ((n - 1) / 2 - k) * 13;
      const h = k % 2 ? 11 : 22;
      o.push(vertical ? line([x - h, y + d], [x + h, y + d]) : line([x + d, y - h], [x + d, y + h]));
    }
    done();
    return o;
  };
  const capacitor = (x: number, y: number, vertical = false): Ink[] => {
    const done = small(2);
    const o = [-7, 7].map((d) => (vertical ? line([x - 20, y + d], [x + 20, y + d]) : line([x + d, y - 20], [x + d, y + 20])));
    done();
    return o;
  };
  const lamp = (x: number, y: number, r = 22): Ink[] => {
    const done = small(2);
    const k = r * 0.7;
    const o = [ring(x, y, r), line([x - k, y - k], [x + k, y + k]), line([x + k, y - k], [x - k, y + k])];
    done();
    return o;
  };
  const meter = (x: number, y: number, ch: 'A' | 'V', r = 23): Ink[] => {
    const done = small(1.5);
    const k = r * 0.45;
    const o = ch === 'V' ? [ring(x, y, r), line([x - k, y - k], [x, y + k], [x + k, y - k])] : [ring(x, y, r), line([x, y - k], [x - k, y + k]), line([x, y - k], [x + k, y + k]), line([x - k * 0.6, y + k * 0.2], [x + k * 0.6, y + k * 0.2])];
    done();
    return o;
  };
  /** xoay hình vẽ quanh (x, y) 90° khi linh kiện nằm dọc */
  const turn = (x: number, y: number, vertical: boolean | number) => (...v: V[]): V[] => {
    const a = typeof vertical === 'number' ? vertical : vertical ? Math.PI / 2 : 0;
    return v.map(([dx, dy]) => [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)]);
  };
  /** cuộn cảm dài w: 'cung' các nửa vòng liền một nét, 'rời' từng cung một nét, 'xoắn' vòng xoắn */
  const coil = (x: number, y: number, w: number, how: 'cung' | 'rời' | 'xoắn' = 'cung', vertical = false, n = 4, side: 1 | -1 = -1): Ink[] => {
    const at = turn(x, y, vertical);
    const done = small(2);
    const r = w / (2 * n);
    const arc = (i: number) => at(...Array.from({length: 13}, (_, k): V => [-w / 2 + r * (2 * i + 1) - r * Math.cos((k * Math.PI) / 12), side * 1.2 * r * Math.sin((k * Math.PI) / 12)]));
    const o = how === 'rời' ? Array.from({length: n}, (_, i) => curve(...arc(i)))
      : how === 'cung' ? [curve(...Array.from({length: n}, (_, i) => arc(i)).flatMap((q, i) => (i ? q.slice(1) : q)))]
        : [curve(...at(...Array.from({length: (n + 1) * 20 + 1}, (_, k): V => { const t = (k * Math.PI) / 10; return [-w / 2 + (w * k) / ((n + 1) * 20) - 0.95 * r * Math.sin(t), side * 1.5 * r * (1 - Math.cos(t))]; })))];
    done();
    return o;
  };
  const diode = (x: number, y: number, vertical: boolean | number = false, back = false, led = false): Ink[] => {
    const at = turn(x, y, vertical);
    const done = small(2);
    const k = back ? -1 : 1;
    const o = [line(...at([-13 * k, -14], [13 * k, 0], [-13 * k, 14], [-13 * k, -14])), line(...at([14 * k, -15], [14 * k, 15]))];
    if (led) for (const s of [-6, 10]) o.push(line(...at([s, -20], [s + 15, -40])), line(...at([s + 6, -37], [s + 15, -40], [s + 14, -30])));
    done();
    return o;
  };
  const marked = (x: number, y: number, what: 'cầu chì' | 'nhiệt' | 'quang'): Ink[] => {
    const done = small(2);
    const o = box(x, y, 84, 30);
    if (what === 'cầu chì') o.push(line([x - 41, y], [x + 41, y]));
    if (what === 'nhiệt') o.push(line([x - 40, y + 28], [x - 20, y + 28], [x + 26, y - 30]));
    if (what === 'quang') for (const s of [-16, 10]) o.push(line([x + s - 18, y - 52], [x + s, y - 24]), line([x + s - 10, y - 28], [x + s, y - 24], [x + s, y - 35]));
    done();
    return o;
  };
  /** nguồn ~, điện kế G, động cơ M: chữ trong vòng tròn */
  const round = (x: number, y: number, ch: '~' | 'G' | 'M', r = 23): Ink[] => {
    const done = small(1.5);
    const k = r * 0.45;
    const o = [ring(x, y, r), ch === '~' ? curve(...Array.from({length: 17}, (_, i): V => [x - 1.25 * k + (2.5 * k * i) / 16, y - 0.55 * k * Math.sin((i * Math.PI) / 8)]))
      : ch === 'M' ? line([x - k, y + k], [x - k, y - k], [x, y + 0.4 * k], [x + k, y - k], [x + k, y + k])
        : curve(...Array.from({length: 15}, (_, i): V => [x + k * Math.cos(-0.9 - (i * 4.9) / 14), y + k * Math.sin(-0.9 - (i * 4.9) / 14)]), [x + k, y + 0.1 * k], [x + 0.2 * k, y + 0.1 * k])];
    done();
    return o;
  };
  /** chữ viết tay cao h, góc trên trái (x, y) */
  const word = (x: number, y: number, h: number, t: string): Ink[] => {
    const done = small(1);
    const o: Ink[] = [];
    for (const ch of t) {
      const sub = '₁₂'.includes(ch);
      const k = sub ? h * 0.55 : h;
      const y0 = sub ? y + h * 0.55 : y;
      const at = (...v: V[]) => o.push(line(...v.map(([a, b]): V => [x + a * k, y0 + b * k])));
      if (ch === 'R') { at([0, 1], [0, 0]); at([0, 0], [0.45, 0.08], [0.45, 0.4], [0, 0.5], [0.5, 1]); }
      if (ch === 'K') { at([0, 0], [0, 1]); at([0.5, 0], [0, 0.55]); at([0.1, 0.5], [0.5, 1]); }
      if (ch === 'E') { at([0.45, 0], [0, 0], [0, 1], [0.5, 1]); at([0, 0.5], [0.4, 0.5]); }
      if (ch === 'V') at([0, 0], [0.25, 1], [0.5, 0]);
      if (ch === '=') { at([0, 0.35], [0.5, 0.35]); at([0, 0.65], [0.5, 0.65]); }
      if (ch === '1' || ch === '₁') at([0, 0], [0, 1]);
      if (ch === '2' || ch === '₂') at([0, 0.2], [0.2, 0], [0.45, 0.2], [0, 1], [0.5, 1]);
      if (ch === '0') o.push(ring(x + k * 0.27, y0 + k / 2, k * 0.35));
      if (ch === 'Ω') at([0, 1], [0.2, 1], [0.05, 0.6], [0.1, 0.15], [0.35, 0], [0.6, 0.15], [0.65, 0.6], [0.5, 1], [0.7, 1]);
      x += k * ('1₁'.includes(ch) ? 0.25 : 0.72) + 4;
    }
    done();
    return o;
  };
  return {word, line, curve, ring, box, box4, battery, capacitor, lamp, meter, coil, diode, marked, round};
}

type Pen = ReturnType<typeof pen>;
/** tên → [cách vẽ, linh kiện, dòng mạch chính khi R = 10 Ω, E = 12 V, dạng mắc] */
export const CASES: Record<string, [(p: Pen) => Ink[], string, number, string | null]> = {
  'nguồn + 2 điện trở nối tiếp, dây từng đoạn': [(p) => [p.line([100, 215], [100, 100], [180, 100]), ...p.box(220, 100, 80, 32), p.line([260, 100], [340, 100]), ...p.box(380, 100, 80, 32), p.line([420, 100], [500, 100], [500, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true)], 'battery resistor resistor', 0.6, 'R nt R'],
  'khung dây một nét, linh kiện vẽ đè lên': [(p) => [p.line([100, 100], [500, 100], [500, 340], [100, 340], [100, 100]), ...p.box(220, 100, 80, 32), ...p.lamp(390, 100), ...p.battery(300, 340, false)], 'battery lamp resistor', 0.6, 'R nt Đ'],
  'hộp vẽ bốn nét': [(p) => [p.line([100, 200], [100, 100], [210, 100]), ...p.box4(250, 100, 80, 34), p.line([290, 100], [420, 100], [420, 330], [100, 330], [100, 213]), ...p.battery(100, 206, true, 1)], 'battery resistor', 1.2, 'R'],
  'R₁ nt (R₂ ∥ R₃)': [(p) => [p.line([90, 230], [90, 120], [140, 120]), ...p.box(180, 120, 76, 30), p.line([218, 120], [280, 120]), p.line([340, 70], [280, 70], [280, 180], [340, 180]), ...p.box(380, 70, 76, 30), ...p.box(380, 180, 76, 30), p.line([418, 70], [480, 70], [480, 180], [418, 180]), p.line([480, 120], [560, 120], [560, 350], [90, 350], [90, 243]), ...p.battery(90, 236, true)], 'battery resistor resistor resistor', 0.8, 'R nt (R ∥ R)'],
  'hai đèn song song, nhánh dọc': [(p) => [p.line([100, 210], [100, 100], [500, 100], [500, 190]), ...p.lamp(500, 214), p.line([500, 238], [500, 340], [100, 340], [100, 223]), ...p.battery(100, 216, true), p.line([300, 100], [300, 190]), ...p.lamp(300, 214), p.line([300, 238], [300, 340])], 'battery lamp lamp', 2.4, 'Đ ∥ Đ'],
  'khóa K mở, ampe kế, vôn kế đo hai đầu đèn': [(p) => [p.line([100, 210], [100, 120], [150, 120]), p.line([150, 120], [198, 90]), p.line([208, 120], [260, 120]), ...p.meter(284, 120, 'A'), p.line([308, 120], [400, 120]), ...p.lamp(424, 120), p.line([448, 120], [540, 120], [540, 340], [100, 340], [100, 223]), ...p.battery(100, 216, true), p.line([370, 120], [370, 50], [400, 50]), ...p.meter(424, 50, 'V'), p.line([448, 50], [480, 50], [480, 120])], 'ammeter battery lamp switch voltmeter', 1.2, 'Đ'],
  'khóa K là đoạn cuối của nét dây': [(p) => [p.line([100, 210], [100, 120], [200, 120], [252, 86]), p.line([262, 120], [400, 120], [400, 200]), ...p.box(400, 240, 32, 80), p.line([400, 280], [400, 340], [100, 340], [100, 223]), ...p.battery(100, 216, true)], 'battery resistor switch', 1.2, 'R'],
  'điện trở zigzag liền dây': [(p) => [p.line([100, 215], [100, 100], [220, 100], [228, 84], [244, 116], [260, 84], [276, 116], [292, 84], [308, 116], [316, 100], [460, 100], [460, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true)], 'battery resistor', 1.2, 'R'],
  'tụ song song với điện trở': [(p) => [p.line([100, 215], [100, 100], [460, 100], [460, 180]), ...p.box(460, 220, 32, 80), p.line([460, 260], [460, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true), p.line([280, 100], [280, 160], [320, 160]), ...p.capacitor(327, 160), p.line([334, 160], [380, 160], [380, 340])], 'battery capacitor resistor', 1.2, 'R'],
  'biến trở có mũi tên chéo': [(p) => [p.line([100, 215], [100, 100], [240, 100]), ...p.box(285, 100, 90, 32), p.line([250, 140], [322, 58]), p.line([330, 100], [460, 100], [460, 340], [100, 340], [100, 228]), ...p.battery(100, 222, true)], 'battery rheostat', 1.2, 'R'],
  'bộ hai pin': [(p) => [p.line([100, 100], [500, 100], [500, 340], [100, 340], [100, 100]), ...p.box(300, 100, 90, 34), ...p.battery(300, 340, false, 1, 2)], 'battery resistor', 1.2, 'R'],
  'không nguồn, hai đầu A B': [(p) => [p.line([60, 200], [140, 200]), ...p.box(180, 200, 80, 32), p.line([220, 200], [280, 200]), p.line([330, 140], [280, 140], [280, 260], [330, 260]), ...p.box(370, 140, 80, 32), ...p.lamp(370, 260), p.line([410, 140], [470, 140], [470, 260], [393, 260]), p.line([470, 200], [560, 200])], 'lamp resistor resistor terminals', 0.8, 'R nt (R ∥ Đ)'],
};

/** khung mạch: dây vòng quanh, chừa chỗ cho linh kiện nằm giữa cạnh trên (hai chỗ), cạnh phải, cạnh dưới, cạnh trái */
const frame = (p: Pen, gaps: {t1?: number; t2?: number; r?: number; b?: number; l?: number}): Ink[] => {
  const {t1, t2, r, b, l} = gaps;
  // đi vòng theo chiều kim đồng hồ từ góc trên trái, cắt nét tại các chỗ chừa
  const stops: V[][] = [[[100, 100]]];
  const go = (v: V) => stops[stops.length - 1].push(v);
  const cut = (a: V, z: V) => (go(a), stops.push([z]));
  if (t1) cut([210 - t1 / 2, 100], [210 + t1 / 2, 100]);
  if (t2) cut([390 - t2 / 2, 100], [390 + t2 / 2, 100]);
  go([500, 100]);
  if (r) cut([500, 220 - r / 2], [500, 220 + r / 2]);
  go([500, 340]);
  if (b) cut([300 + b / 2, 340], [300 - b / 2, 340]);
  go([100, 340]);
  if (l) cut([100, 220 + l / 2], [100, 220 - l / 2]);
  go([100, 100]);
  return stops.map((v) => p.line(...v));
};
/** đủ loại linh kiện: tên → [cách vẽ, các linh kiện, cách mắc theo tên (bỏ số thứ tự) hoặc null] */
export const PARTS: Record<string, [(p: Pen) => Ink[], string]> = {
  'nguồn ~, R, L, C nối tiếp': [(p) => [...frame(p, {t1: 80, t2: 90, r: 14, l: 46}), ...p.box(210, 100, 80, 30), ...p.coil(390, 100, 90), ...p.capacitor(500, 220, true), ...p.round(100, 220, '~')], 'ac capacitor inductor resistor'],
  'cuộn cảm vẽ từng cung rời, có pin và khóa': [(p) => [...frame(p, {t1: 90, r: 80, l: 13}), ...p.coil(210, 100, 90, 'rời'), ...p.box(500, 220, 30, 80), ...p.battery(100, 220, true)], 'battery inductor resistor'],
  'cuộn cảm vòng xoắn': [(p) => [...frame(p, {t1: 96, t2: 44, l: 13}), ...p.coil(210, 100, 96, 'xoắn'), ...p.lamp(390, 100), ...p.battery(100, 220, true)], 'battery inductor lamp'],
  'cuộn cảm liền dây một nét': [(p) => [p.line([100, 213], [100, 100], [160, 100]), p.curve(...Array.from({length: 40}, (_, k): V => { const i = Math.min(3, Math.floor(k / 10)); const t = ((k - i * 10) * Math.PI) / 9.75; return [160 + 11 * (2 * i + 1) - 11 * Math.cos(t), 100 - 13 * Math.sin(t)]; })), p.line([248, 100], [500, 100], [500, 180]), ...p.box(500, 220, 30, 80), p.line([500, 260], [500, 340], [100, 340], [100, 227]), ...p.battery(100, 220, true)], 'battery inductor resistor'],
  'cuộn cảm có lõi sắt': [(p) => [...frame(p, {t1: 90, r: 46, l: 13}), ...p.coil(210, 100, 90), p.line([168, 78], [252, 78]), ...p.lamp(500, 220), ...p.battery(100, 220, true)], 'battery inductor lamp'],
  'điốt và điện trở': [(p) => [...frame(p, {t1: 27, r: 80, l: 13}), ...p.diode(210, 100), ...p.box(500, 220, 30, 80), ...p.battery(100, 220, true)], 'battery diode resistor'],
  'LED và điện trở bảo vệ': [(p) => [...frame(p, {t1: 27, t2: 80, l: 13}), ...p.diode(210, 100, false, false, true), ...p.box(390, 100, 80, 30), ...p.battery(100, 220, true)], 'battery led resistor'],
  'cầu chì, đèn': [(p) => [...frame(p, {t1: 84, r: 46, l: 13}), ...p.marked(210, 100, 'cầu chì'), ...p.lamp(500, 220), ...p.battery(100, 220, true)], 'battery fuse lamp'],
  'nhiệt điện trở, ampe kế': [(p) => [...frame(p, {t1: 84, r: 46, l: 13}), ...p.marked(210, 100, 'nhiệt'), ...p.meter(500, 220, 'A'), ...p.battery(100, 220, true)], 'ammeter battery thermistor'],
  'quang điện trở, ampe kế': [(p) => [...frame(p, {t1: 84, r: 46, l: 13}), ...p.marked(210, 100, 'quang'), ...p.meter(500, 220, 'A'), ...p.battery(100, 220, true)], 'ammeter battery ldr'],
  'biến trở con chạy, đèn': [(p) => [p.line([100, 213], [100, 100], [250, 100]), ...p.box(300, 100, 100, 30), p.line([290, 60], [290, 84]), p.line([283, 74], [290, 84], [297, 74]), p.line([290, 60], [500, 60], [500, 198]), ...p.lamp(500, 220), p.line([500, 242], [500, 340], [100, 340], [100, 227]), ...p.battery(100, 220, true)], 'battery lamp pot'],
  'biến trở chia áp ba đầu': [(p) => [p.line([100, 213], [100, 100], [250, 100]), ...p.box(300, 100, 100, 30), p.line([350, 100], [420, 100], [420, 340], [100, 340], [100, 227]), ...p.battery(100, 220, true), p.line([300, 200], [300, 116]), p.line([293, 126], [300, 116], [307, 126]), ...p.lamp(300, 222), p.line([300, 244], [300, 340])], 'battery lamp pot'],
  'khóa hai vị trí, tụ, cuộn cảm': [(p) => [p.line([100, 213], [100, 100], [220, 100]), p.line([270, 160], [226, 104]), p.line([270, 160], [270, 213]), ...p.capacitor(270, 220, true), p.line([270, 227], [270, 340]), p.line([320, 100], [460, 100], [460, 175]), ...p.coil(460, 220, 90, 'cung', true), p.line([460, 265], [460, 340], [100, 340], [100, 227]), ...p.battery(100, 220, true)], 'battery capacitor inductor spdt'],
  'máy biến áp, đèn': [(p) => [...p.coil(260, 220, 110, 'cung', true, 6, -1), ...p.coil(330, 220, 110, 'cung', true, 4, 1), p.line([291, 160], [291, 280]), p.line([299, 160], [299, 280]), p.line([260, 165], [260, 100], [120, 100], [120, 197]), ...p.round(120, 220, '~'), p.line([120, 243], [120, 340], [260, 340], [260, 275]), p.line([330, 165], [330, 100], [470, 100], [470, 198]), ...p.lamp(470, 220), p.line([470, 242], [470, 340], [330, 340], [330, 275])], 'ac lamp transformer'],
  'chỉnh lưu cầu, bốn điốt xếp hai cột': [(p) => [p.line([90, 197], [90, 160], [220, 160]), ...p.round(90, 220, '~'), p.line([90, 243], [90, 370], [400, 370], [400, 160], [320, 160]), p.line([220, 113], [220, 207]), p.line([320, 113], [320, 207]), ...[[220, 100], [320, 100], [220, 220], [320, 220]].flatMap(([x, y]) => p.diode(x, y, true, true)), p.line([220, 87], [220, 60], [320, 60], [320, 87]), p.line([220, 233], [220, 310], [320, 310], [320, 233]), p.line([320, 60], [480, 60], [480, 150]), ...p.box(480, 190, 30, 80), p.line([480, 230], [480, 310], [320, 310])], 'ac diode diode diode diode resistor'],
  'chỉnh lưu cầu hình thoi, có tụ lọc': [(p) => [...[[180, 180, 300, 60], [180, 180, 300, 300], [300, 60, 420, 180], [300, 300, 420, 180]].flatMap(([x0, y0, x1, y1]) => { const [mx, my, a] = [(x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, x1 - x0)]; const [c, s] = [13 * Math.cos(a), 13 * Math.sin(a)]; return [p.line([x0, y0], [mx - c, my - s]), ...p.diode(mx, my, a), p.line([mx + c, my + s], [x1, y1])]; }), p.line([300, 60], [300, 30], [80, 30], [80, 157]), ...p.round(80, 180, '~'), p.line([80, 203], [80, 330], [300, 330], [300, 300]), p.line([420, 180], [500, 180], [500, 223]), ...p.capacitor(500, 230, true), p.line([500, 237], [500, 380], [180, 380], [180, 180]), p.line([500, 180], [600, 180], [600, 240]), ...p.box(600, 280, 30, 80), p.line([600, 320], [600, 380], [500, 380])], 'ac capacitor diode diode diode diode resistor'],
  'điện kế, động cơ': [(p) => [...frame(p, {t1: 46, t2: 46, l: 13}), ...p.round(210, 100, 'G'), ...p.round(390, 100, 'M'), ...p.battery(100, 220, true)], 'battery galvanometer motor'],
  'hai đầu ~, đèn và tụ': [(p) => [p.line([80, 140], [180, 140]), ...p.lamp(202, 140), p.line([224, 140], [320, 140], [320, 213]), ...p.capacitor(320, 220, true), p.line([320, 227], [320, 300], [80, 300]), p.curve(...Array.from({length: 17}, (_, i): V => [66 + 1.75 * i, 220 - 6 * Math.sin((i * Math.PI) / 8)]))], 'ac capacitor lamp'],
};
