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
  const capacitor = (x: number, y: number): Ink[] => {
    const done = small(2);
    const o = [line([x - 7, y - 20], [x - 7, y + 20]), line([x + 7, y - 20], [x + 7, y + 20])];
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
  return {word, line, curve, ring, box, box4, battery, capacitor, lamp, meter};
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
