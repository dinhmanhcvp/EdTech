/**
 * Mạch phức tạp vẽ tay: mỗi mạch là vài ĐƯỜNG DÂY (gấp khúc, tọa độ theo ô) có linh kiện nằm trên đường. Từ cùng một bản mô tả sinh ra nét vẽ
 * và mạch đúng (`truth`), nên kiểm được bằng dòng điện của từng linh kiện chứ không chỉ đếm linh kiện.
 */
import {solve, type Circuit, type Part, type PartKind, type Pt, type States} from '../utils/circuit/netlist';
import {pen, type Ink} from './circuitInk.fixture';

type G = [number, number];
/** linh kiện đặt tại (x, y) trên đường dây; `back`: cực dương (nguồn), anôt (điốt) ở phía cuối đường; `n`: số pin */
type On = {k: PartKind; at: G; back?: boolean; n?: number};
type Path = {v: G[]; on?: On[]};
/** linh kiện ba, bốn đầu đứng riêng, đường dây kéo tới đúng các đầu của nó (`LEGS`, đo bằng px); `flip`: khóa có hai chốt bên trái; `down`: cần gạt chạm chốt dưới */
type Odd = {k: 'pot' | 'spdt' | 'transformer'; at: G; flip?: boolean; down?: boolean};
export interface Spec {
  cell: [number, number];
  paths: Path[];
  odd?: Odd[];
  words?: [number, number, string][];
}
const LEGS: Record<Odd['k'], G[]> = {pot: [[-50, 0], [50, 0], [0, -16]], spdt: [[0, 0], [48, -28], [48, 28]], transformer: [[-35, -55], [-35, 55], [35, -55], [35, 55]]};
const legs = (q: Odd, at: (g: G) => G): G[] => {
  const [x, y] = at(q.at);
  const l = LEGS[q.k].map(([dx, dy]): G => [x + (q.flip ? -dx : dx), y + dy]);
  return q.down ? [l[0], l[2], l[1]] : l;
};

const on = (k: PartKind, x: number, y: number, back = false, n = 1): On => ({k, at: [x, y], back, n});
const path = (v: G[], ...q: On[]): Path => ({v, on: q});

export const COMPLEX: Record<string, Spec> = {
  'cầu Wheatstone có điện kế': {cell: [170, 150], paths: [
    path([[0, 1], [0, 0], [4, 0], [4, 1]], on('battery', 2, 0)),
    path([[0, 1], [0, 3], [2, 3]], on('resistor', 1, 3)), path([[2, 3], [4, 3], [4, 1]], on('resistor', 3, 3)),
    path([[0, 1], [2, 1]], on('resistor', 1, 1)), path([[2, 1], [4, 1]], on('resistor', 3, 1)),
    path([[2, 1], [2, 3]], on('galvanometer', 2, 2)),
  ]},
  'thang ba tầng, sáu điện trở': {cell: [170, 160], paths: [
    path([[0, 2], [0, 0], [4.5, 0], [4.5, 2], [0, 2]], on('battery', 0, 1), on('resistor', 0.8, 0), on('resistor', 2.3, 0), on('resistor', 3.8, 0), on('resistor', 4.5, 1)),
    path([[1.5, 0], [1.5, 2]], on('resistor', 1.5, 1)), path([[3, 0], [3, 2]], on('resistor', 3, 1)),
  ]},
  'hai nguồn, ba nhánh': {cell: [180, 170], paths: [
    path([[2, 0], [0, 0], [0, 2], [2, 2]], on('battery', 0, 0.6), on('resistor', 0, 1.4), on('ammeter', 1, 0)),
    path([[2, 0], [2, 2]], on('resistor', 2, 1)),
    path([[2, 0], [4, 0], [4, 2], [2, 2]], on('battery', 4, 0.6), on('resistor', 4, 1.4), on('ammeter', 3, 0)),
  ]},
  'mạng điện nhà: cầu chì, ba đèn, ba khóa': {cell: [160, 150], paths: [
    path([[5, 3], [0, 3], [0, 0], [5, 0], [5, 3]], on('ac', 0, 1.5), on('fuse', 0.8, 0), on('switch', 5, 0.8), on('lamp', 5, 2)),
    path([[2, 0], [2, 3]], on('switch', 2, 0.8), on('lamp', 2, 2)), path([[3.5, 0], [3.5, 3]], on('switch', 3.5, 0.8), on('lamp', 3.5, 2)),
  ]},
  'khóa, ampe kế, biến trở, đèn, hai vôn kế': {cell: [170, 160], paths: [
    path([[0, 0.8], [4.6, 0.8], [4.6, 2.6], [0, 2.6], [0, 0.8]], on('battery', 0, 1.7), on('switch', 0.7, 0.8), on('ammeter', 1.5, 0.8), on('resistor', 2.6, 0.8), on('lamp', 3.8, 0.8), on('resistor', 2.3, 2.6)),
    path([[2, 0.8], [2, 0], [3.2, 0], [3.2, 0.8]], on('voltmeter', 2.6, 0)),
    path([[1.4, 2.6], [1.4, 1.9], [3.2, 1.9], [3.2, 2.6]], on('voltmeter', 2.3, 1.9)),
  ]},
  'R₁ nt [R₂ ∥ (R₃ nt R₄)] nt (Đ₁ ∥ Đ₂), khóa, ampe kế': {cell: [170, 150], paths: [
    path([[0, 0], [1.8, 0]], on('switch', 0.5, 0), on('resistor', 1.25, 0)),
    path([[1.8, 0], [1.8, -0.5], [4, -0.5], [4, 0]], on('resistor', 2.9, -0.5)),
    path([[1.8, 0], [1.8, 0.5], [4, 0.5], [4, 0]], on('resistor', 2.4, 0.5), on('resistor', 3.4, 0.5)),
    path([[4, 0], [4.7, 0]]),
    path([[4.7, 0], [4.7, -0.5], [6, -0.5], [6, 0]], on('lamp', 5.4, -0.5)), path([[4.7, 0], [4.7, 0.5], [6, 0.5], [6, 0]], on('lamp', 5.4, 0.5)),
    path([[6, 0], [6.6, 0], [6.6, 2.4], [0, 2.4], [0, 0]], on('ammeter', 3.3, 2.4), on('battery', 0, 1.2)),
  ]},
  'ba nhánh song song: khóa, điện trở, đèn / LED / động cơ': {cell: [170, 165], paths: [
    path([[0, 0], [4.8, 0], [4.8, 3], [0, 3], [0, 0]], on('battery', 0, 1.6), on('ammeter', 0.8, 0), on('switch', 4.8, 0.6), on('resistor', 4.8, 1.4), on('motor', 4.8, 2.4)),
    path([[1.6, 0], [1.6, 3]], on('switch', 1.6, 0.6), on('resistor', 1.6, 1.4), on('lamp', 1.6, 2.4)),
    path([[3.2, 0], [3.2, 3]], on('switch', 3.2, 0.6), on('resistor', 3.2, 1.4), on('led', 3.2, 2.4)),
  ]},
  'xoay chiều: R nt (L ∥ C), hai ampe kế': {cell: [175, 160], paths: [
    path([[0, 0], [2, 0], [2, 3], [0, 3], [0, 0]], on('ac', 0, 1.5), on('resistor', 1, 0), on('ammeter', 2, 0.6), on('inductor', 2, 1.8)),
    path([[2, 0], [3.6, 0], [3.6, 3], [2, 3]], on('ammeter', 3.6, 0.6), on('capacitor', 3.6, 1.8)),
  ]},
  'sáu đèn mắc hỗn hợp': {cell: [160, 150], paths: [
    path([[0, 0], [5, 0], [5, 2.5], [0, 2.5], [0, 0]], on('battery', 0, 1.2), on('switch', 0.7, 0), on('lamp', 2.2, 0), on('lamp', 3.8, 0), on('lamp', 5, 1.2)),
    path([[1.4, 0], [1.4, 1.2], [3, 1.2], [3, 0]], on('lamp', 2.2, 1.2)),
    path([[3, 1.2], [4.5, 1.2], [4.5, 0]], on('lamp', 3.8, 1.2)),
    path([[3, 1.2], [3, 2.5]], on('lamp', 3, 1.9)),
  ]},
  'nạp phóng tụ: hai khóa, LED, vôn kế': {cell: [170, 160], paths: [
    path([[0, 0], [2.4, 0], [2.4, 3], [0, 3], [0, 0]], on('battery', 0, 1.5), on('switch', 0.7, 0), on('resistor', 1.6, 0), on('capacitor', 2.4, 1.6)),
    path([[2.4, 0], [3.6, 0], [3.6, 3], [2.4, 3]], on('voltmeter', 3.6, 1.5)),
    path([[3.6, 0], [5, 0], [5, 3], [3.6, 3]], on('switch', 4.3, 0), on('resistor', 5, 1), on('led', 5, 2.1)),
  ]},
  'mười hai linh kiện: hai khóa, ba ampe kế, hai vôn kế': {cell: [165, 160], paths: [
    path([[0, 0], [6, 0], [6, 3], [0, 3], [0, 0]], on('battery', 0, 1.5), on('switch', 0.7, 0), on('ammeter', 1.5, 0), on('resistor', 2.6, 0), on('resistor', 6, 1.6)),
    path([[2, 0], [2, -0.9], [3.2, -0.9], [3.2, 0]], on('voltmeter', 2.6, -0.9)),
    path([[3.6, 0], [3.6, 3]], on('ammeter', 3.6, 0.5), on('resistor', 3.6, 1.3), on('lamp', 3.6, 2.3)),
    path([[4.8, 0], [4.8, 3]], on('switch', 4.8, 0.6), on('ammeter', 4.8, 1.4), on('lamp', 4.8, 2.3)),
    path([[3.6, 1.75], [2.5, 1.75], [2.5, 3]], on('voltmeter', 2.5, 2.35)),
  ]},
  'mạch cầu đèn, khóa ở đường chéo': {cell: [175, 160], paths: [
    path([[0, 1], [0, 2.6], [4, 2.6], [4, 1]], on('battery', 2, 2.6)),
    path([[0, 1], [0, 0], [2, 0]], on('resistor', 1, 0)), path([[2, 0], [4, 0], [4, 1]], on('lamp', 3, 0)),
    path([[0, 1], [0, 1.7], [2, 1.7]], on('lamp', 1, 1.7)), path([[2, 1.7], [4, 1.7], [4, 1]], on('resistor', 3, 1.7)),
    path([[2, 0], [2, 1.7]], on('switch', 2, 0.85)),
  ]},
  'có chữ ghi cạnh linh kiện': {cell: [175, 160], paths: [
    path([[0, 0], [4.4, 0], [4.4, 2.6], [0, 2.6], [0, 0]], on('battery', 0, 1.4), on('resistor', 1, 0), on('resistor', 2.9, 0), on('resistor', 4.4, 1.3)),
    path([[2, 0], [2, 2.6]], on('lamp', 2, 1.3)),
  ], words: [[0.85, -0.42, 'R₁'], [2.75, -0.42, 'R₂'], [3.75, 1.2, 'R'], [0.3, 1.2, 'E'], [2.3, 1.2, 'K']]},
  'biến trở con chạy chỉnh độ sáng đèn, ampe kế, vôn kế': {cell: [100, 100], paths: [
    path([[0, 3], [0, 0], [2.7, 0]], on('battery', 0, 1.6), on('switch', 0.7, 0), on('ammeter', 1.8, 0)),
    path([[3.2, -0.16], [3.2, -0.75], [5.6, -0.75], [5.6, 3], [0, 3]], on('lamp', 5.6, 1.2)),
    path([[5.6, 0.4], [6.8, 0.4], [6.8, 2], [5.6, 2]], on('voltmeter', 6.8, 1.2)),
  ], odd: [{k: 'pot', at: [3.2, 0]}], words: [[2.95, 0.35, 'R'], [0.35, 1.4, 'E'], [0.5, 0.25, 'K']]},
  'đèn cầu thang: hai khóa hai vị trí': {cell: [100, 100], paths: [
    path([[0, 3], [0, 0], [2, 0]], on('ac', 0, 1.5), on('fuse', 1, 0)),
    path([[2.48, -0.28], [4.52, -0.28]]), path([[2.48, 0.28], [4.52, 0.28]]),
    path([[5, 0], [6.4, 0], [6.4, 3], [0, 3]], on('lamp', 6.4, 1.5)),
  ], odd: [{k: 'spdt', at: [2, 0]}, {k: 'spdt', at: [5, 0], flip: true, down: true}], words: [[2, 0.55, 'K₁'], [4.6, 0.55, 'K₂']]},
  'mạch cầu năm điện trở, ampe kế, khóa': {cell: [170, 150], paths: [
    path([[0, 1], [0, 0], [2, 0]], on('resistor', 1, 0)), path([[2, 0], [4, 0], [4, 1]], on('resistor', 3, 0)),
    path([[0, 1], [0, 2], [2, 2]], on('resistor', 1, 2)), path([[2, 2], [4, 2], [4, 1]], on('resistor', 3, 2)),
    path([[2, 0], [2, 2]], on('resistor', 2, 1)),
    path([[0, 1], [-0.7, 1], [-0.7, 3.2], [4.7, 3.2], [4.7, 1], [4, 1]], on('switch', 0.5, 3.2), on('battery', 2, 3.2), on('ammeter', 3.5, 3.2)),
  ], words: [[0.85, -0.45, 'R₁'], [2.85, -0.45, 'R₂'], [2.2, 0.9, 'R'], [1.85, 2.65, 'E'], [0.3, 3.3, 'K']]},
  'ba mắt lưới, ba nguồn, sáu điện trở': {cell: [165, 165], paths: [
    path([[0, 0], [4.5, 0], [4.5, 2.4], [0, 2.4], [0, 0]], on('battery', 0, 0.7), on('resistor', 0, 1.6), on('resistor', 0.75, 0), on('resistor', 2.25, 0), on('battery', 4.5, 0.7, true), on('resistor', 4.5, 1.6)),
    path([[1.5, 0], [1.5, 2.4]], on('battery', 1.5, 0.7), on('resistor', 1.5, 1.6)), path([[3, 0], [3, 2.4]], on('resistor', 3, 1.2)),
  ], words: [[0.6, -0.4, 'R₁'], [2.1, -0.4, 'R₂'], [0.25, 0.6, 'E'], [1.75, 0.6, 'E']]},
  'chỉnh lưu cầu bốn điốt, tụ lọc, tải, ampe kế, vôn kế': {cell: [160, 150], paths: [
    path([[1.2, 1.5], [1.2, 0], [4.2, 0], [4.2, 3], [1.2, 3], [1.2, 1.5]], on('diode', 1.2, 0.7), on('ammeter', 3.6, 0), on('capacitor', 4.2, 1.5), on('diode', 1.2, 2.3)),
    path([[3, 1.5], [3, 0]], on('diode', 3, 0.7)), path([[3, 3], [3, 1.5]], on('diode', 3, 2.3)), path([[1.2, 1.5], [3, 1.5]], on('ac', 2.1, 1.5)),
    path([[4.2, 0], [5.6, 0], [5.6, 3], [4.2, 3]], on('resistor', 5.6, 1.5)), path([[5.6, 0.6], [6.7, 0.6], [6.7, 2.4], [5.6, 2.4]], on('voltmeter', 6.7, 1.5)),
  ], words: [[5.1, 1.35, 'R'], [4.45, 0.75, 'V']]},
  'máy biến áp, tải ba nhánh: đèn, đèn có khóa, động cơ': {cell: [100, 100], paths: [
    path([[2.65, 0.95], [2.65, 0], [0, 0], [0, 3], [2.65, 3], [2.65, 2.05]], on('ac', 0, 1.5), on('switch', 1.3, 0)),
    path([[3.35, 0.95], [3.35, 0], [8, 0], [8, 3], [3.35, 3], [3.35, 2.05]], on('ammeter', 4.2, 0), on('motor', 8, 1.5)),
    path([[5.3, 0], [5.3, 3]], on('lamp', 5.3, 1.5)), path([[6.7, 0], [6.7, 3]], on('switch', 6.7, 0.8), on('lamp', 6.7, 1.9)),
  ], odd: [{k: 'transformer', at: [3, 1.5]}], words: [[1.1, 0.2, 'K₁'], [7.1, 0.7, 'K₂']]},
  'quang trở, nhiệt điện trở, LED, đèn, vôn kế': {cell: [170, 160], paths: [
    path([[0, 0], [5, 0], [5, 2.8], [0, 2.8], [0, 0]], on('battery', 0, 1.4), on('switch', 0.7, 0), on('ldr', 1.9, 0), on('ammeter', 3, 0), on('resistor', 5, 0.8), on('led', 5, 2), on('thermistor', 1.8, 2.8)),
    path([[1.4, 0], [1.4, -0.95], [2.45, -0.95], [2.45, 0]], on('voltmeter', 1.9, -0.95)), path([[3.7, 0], [3.7, 2.8]], on('lamp', 3.7, 1.4)),
  ], words: [[0.25, 1.2, 'E'], [5.2, 0.7, 'R'], [0.6, 0.15, 'K']]},
  'mười sáu linh kiện: hai pin, bốn nhánh, ba khóa': {cell: [160, 165], paths: [
    path([[0, 0], [6.4, 0], [6.4, 3], [0, 3], [0, 0]], on('battery', 0, 1), on('battery', 0, 2), on('switch', 0.7, 0), on('ammeter', 1.6, 0), on('resistor', 6.4, 0.9), on('motor', 6.4, 2)),
    path([[2.4, 0], [2.4, 3]], on('switch', 2.4, 0.55), on('resistor', 2.4, 1.35), on('lamp', 2.4, 2.3)), path([[3.7, 0], [3.7, 3]], on('ammeter', 3.7, 0.5), on('resistor', 3.7, 1.4), on('led', 3.7, 2.3)),
    path([[5, 0], [5, 3]], on('switch', 5, 0.55), on('lamp', 5, 1.4), on('capacitor', 5, 2.3)), path([[0, 0.6], [-1, 0.6], [-1, 2.4], [0, 2.4]], on('voltmeter', -1, 1.5)),
  ], words: [[0.5, 0.2, 'K₁'], [2.75, 1.25, 'R₁'], [4.05, 1.25, 'R₂'], [0.25, 0.9, 'E']]},
  'R, L, C nối tiếp, ba vôn kế': {cell: [170, 160], paths: [
    path([[0, 0], [5.2, 0], [5.2, 2.4], [0, 2.4], [0, 0]], on('ac', 0, 1.2), on('ammeter', 0.6, 0), on('resistor', 1.7, 0), on('inductor', 3.1, 0), on('capacitor', 4.5, 0), on('switch', 2.6, 2.4)),
    path([[1.2, 0], [1.2, -0.9], [2.2, -0.9], [2.2, 0]], on('voltmeter', 1.7, -0.9)), path([[2.6, 0], [2.6, -0.9], [3.7, -0.9], [3.7, 0]], on('voltmeter', 3.1, -0.9)), path([[4.1, 0], [4.1, -0.9], [4.9, -0.9], [4.9, 0]], on('voltmeter', 4.5, -0.9)),
  ], words: [[1.6, 0.2, 'R'], [2.4, 2.5, 'K']]},
  'bộ hai pin, cầu chì, động cơ song song đèn, vôn kế': {cell: [165, 160], paths: [
    path([[0, 0], [4.6, 0], [4.6, 2.6], [0, 2.6], [0, 0]], on('fuse', 1.2, 0), on('switch', 4.6, 0.7), on('motor', 4.6, 1.7), on('battery', 1.3, 2.6, false, 2)),
    path([[2.6, 0], [2.6, 2.6]], on('switch', 2.6, 0.7), on('lamp', 2.6, 1.7)), path([[0.6, 2.6], [0.6, 3.5], [2, 3.5], [2, 2.6]], on('voltmeter', 1.3, 3.5)),
  ], words: [[1.15, 2.05, 'E'], [2.95, 0.6, 'K₁'], [4.95, 0.6, 'K₂']]},
  'đo suất điện động và điện trở trong của pin': {cell: [175, 165], paths: [
    path([[0, 0], [3.6, 0], [3.6, 2.4], [0, 2.4], [0, 0]], on('battery', 0, 0.8), on('resistor', 0, 1.6), on('switch', 0.8, 0), on('ammeter', 2.2, 0), on('rheostat', 1.8, 2.4)),
    path([[0, 0.35], [-1, 0.35], [-1, 2.1], [0, 2.1]], on('voltmeter', -1, 1.2)),
  ], words: [[0.25, 0.65, 'E'], [0.25, 1.5, 'R'], [0.7, 0.2, 'K']]},
};

const cm = (s: Spec) => ([x, y]: G): G => [160 + x * s.cell[0], 190 + y * s.cell[1]];
const gapOf = (q: On) => (q.k === 'battery' ? 26 * q.n! - 13 : GAP[q.k]!);
const GAP: Partial<Record<PartKind, number>> = {battery: 13, capacitor: 14, lamp: 44, ammeter: 46, voltmeter: 46, galvanometer: 46, motor: 46, ac: 46, resistor: 76, rheostat: 90, fuse: 80, thermistor: 84, ldr: 84, diode: 27, led: 27, inductor: 90, switch: 52};

/** nét vẽ của cả mạch, theo thứ tự người vẽ: từng đường dây, tới linh kiện nào thì vẽ linh kiện ấy */
export function drawComplex(s: Spec, p: ReturnType<typeof pen>): Ink[] {
  const at = cm(s);
  const out: Ink[] = [];
  for (const {v, on: parts = []} of s.paths) {
    let run: G[] = [at(v[0])];
    for (let i = 1; i < v.length; i++) {
      const [a, b] = [at(v[i - 1]), at(v[i])];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u: G = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const vert = Math.abs(u[1]) > 0.7;
      const here = parts.map((q) => ({q, c: at(q.at)})).map(({q, c}) => ({q, c, s: (c[0] - a[0]) * u[0] + (c[1] - a[1]) * u[1], d: Math.abs((c[0] - a[0]) * -u[1] + (c[1] - a[1]) * u[0])}))
        .filter((q) => q.d < 1 && q.s > 0 && q.s < L).sort((m, n) => m.s - n.s);
      for (const {q, c, s: t} of here) {
        const g = gapOf(q) / 2;
        const spot = (k: number): G => [a[0] + u[0] * k, a[1] + u[1] * k];
        run.push(spot(t - g));
        if (run.length > 1 && Math.hypot(run[0][0] - run[run.length - 1][0], run[0][1] - run[run.length - 1][1]) + run.length > 4) out.push(p.line(...run));
        run = [spot(t + g)];
        const [x, y] = c;
        // chiều đi của đường: sang phải / xuống dưới là +1
        const way = (vert ? u[1] : u[0]) > 0 ? 1 : -1;
        if (q.k === 'battery') out.push(...p.battery(x, y, vert, (q.back ? way : -way) as 1 | -1, q.n));
        else if (q.k === 'capacitor') out.push(...p.capacitor(x, y, vert));
        else if (q.k === 'lamp') out.push(...p.lamp(x, y));
        else if (q.k === 'ammeter' || q.k === 'voltmeter') out.push(...p.meter(x, y, q.k === 'ammeter' ? 'A' : 'V'));
        else if (q.k === 'galvanometer' || q.k === 'motor' || q.k === 'ac') out.push(...p.round(x, y, q.k === 'ac' ? '~' : q.k === 'motor' ? 'M' : 'G'));
        else if (q.k === 'resistor') out.push(...(vert ? p.box(x, y, 30, 76) : p.box(x, y, 76, 30)));
        else if (q.k === 'rheostat') out.push(...p.box(x, y, 90, 32), p.line([x - 35, y + 40], [x + 37, y - 42]));
        else if (q.k === 'thermistor' || q.k === 'ldr') out.push(...p.marked(x, y, q.k === 'ldr' ? 'quang' : 'nhiệt'));
        else if (q.k === 'fuse') out.push(...p.box(x, y, 80, 28), p.line([x - 39, y], [x + 39, y]));
        else if (q.k === 'inductor') out.push(...p.coil(x, y, 90, 'cung', vert));
        else if (q.k === 'led' || q.k === 'diode') out.push(...p.diode(x, y, vert, (way < 0) !== !!q.back, q.k === 'led'));
        else if (q.k === 'switch') out.push(vert ? p.line([x, y - 26 * way], [x + 26, y + 18 * way]) : p.line([x - 26 * way, y], [x + 18 * way, y - 26]));
      }
      run.push(b);
    }
    if (run.length > 1) out.push(p.line(...run));
  }
  for (const q of s.odd ?? []) {
    const [x, y] = at(q.at);
    if (q.k === 'pot') out.push(...p.box(x, y, 100, 30), p.line([x - 7, y - 26], [x, y - 16], [x + 7, y - 26]));
    else if (q.k === 'spdt') out.push(p.line([x, y], [x + (q.flip ? -44 : 44), y + (q.down ? 26 : -26)]));
    else out.push(...p.coil(x - 35, y, 110, 'cung', true, 6, -1), ...p.coil(x + 35, y, 110, 'cung', true, 4, 1), p.line([x - 4, y - 60], [x - 4, y + 60]), p.line([x + 4, y - 60], [x + 4, y + 60]));
  }
  for (const [x, y, t] of s.words ?? []) out.push(...p.word(...at([x, y]), 26, t));
  return out;
}

/** mạch đúng: điểm đầu đường dây nằm trên đường khác là chỗ rẽ nhánh */
export function truth(s: Spec): Circuit {
  const at = cm(s);
  const pt = (g: G): Pt => ({x: g[0], y: g[1]});
  const tips = s.paths.flatMap(({v}) => [at(v[0]), at(v[v.length - 1])]);
  const parts: Part[] = [];
  const wires: Pt[][] = [];
  for (const {v, on: list = []} of s.paths) {
    let run: G[] = [at(v[0])];
    for (let i = 1; i < v.length; i++) {
      const [a, b] = [at(v[i - 1]), at(v[i])];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u: G = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const spot = (k: number): G => [a[0] + u[0] * k, a[1] + u[1] * k];
      const where = (c: G) => ({s: (c[0] - a[0]) * u[0] + (c[1] - a[1]) * u[1], d: Math.abs((c[0] - a[0]) * -u[1] + (c[1] - a[1]) * u[0])});
      const marks = [...list.map((q) => ({q, ...where(at(q.at))})), ...tips.map((c) => ({q: null, ...where(c)}))].filter((m) => m.d < 1 && m.s > 0.5 && m.s < L - 0.5).sort((m, n) => m.s - n.s);
      for (const m of marks) {
        if (!m.q) {
          run.push(spot(m.s));
          continue;
        }
        const g = gapOf(m.q) / 2;
        const [p0, p1] = [spot(m.s - g), spot(m.s + g)];
        run.push(p0);
        wires.push(run.map(pt));
        run = [p1];
        const [x, y] = m.q.back ? [p1, p0] : [p0, p1];
        parts.push({id: `${m.q.k}${parts.length}`, kind: m.q.k, name: '', a: pt(x), b: pt(y)});
      }
      run.push(b);
    }
    wires.push(run.map(pt));
  }
  for (const q of s.odd ?? []) {
    const [a, b, c, d] = legs(q, at).map(pt);
    parts.push({id: `${q.k}${parts.length}`, kind: q.k, name: '', a, b, c, ...(d && {d})});
  }
  return {parts, wires};
}

const center = (q: Part): Pt => ((ps) => ({x: ps.reduce((m, p) => m + p.x, 0) / ps.length, y: ps.reduce((m, p) => m + p.y, 0) / ps.length}))(q.kind === 'spdt' || q.kind === 'transformer' ? [q.a, q.b, q.c, q.d].filter((p) => !!p) : [q.a, q.b]);
/** thay linh kiện bằng nguồn và điện trở để chỉ kiểm cách nối; linh kiện nhiều đầu thành hai linh kiện hai đầu */
function plain(q: Part): Part[] {
  if (q.kind === 'spdt') return [{...q, kind: 'resistor'}, {...q, id: `${q.id}#`, kind: 'resistor', b: q.c!}];
  if (q.kind === 'pot') return [{...q, kind: 'resistor', b: q.c!}, {...q, id: `${q.id}#`, kind: 'resistor', a: q.c!}];
  if (q.kind === 'transformer') return [{...q, kind: 'resistor'}, {...q, id: `${q.id}#`, kind: 'battery', a: q.c!, b: q.d!}];
  return [{...q, kind: q.kind === 'ac' || q.kind === 'battery' ? 'battery' : q.kind === 'diode' || q.kind === 'led' || q.kind === 'lamp' ? q.kind : 'resistor'}];
}
const OHM = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];
/** null = đúng; không thì nói rõ sai ở đâu: thiếu / thừa linh kiện, hay dòng qua linh kiện nào khác mạch đúng */
export function wrongIn(got: Circuit | undefined | null, want: Circuit): string | null {
  if (!got) return 'không nhận ra mạch';
  const left = new Set(got.parts);
  const pair = new Map<Part, Part>();
  // hình vẽ bằng tay người bị phóng to, nghiêng: so vị trí trong khung bao của từng mạch
  const box = (c: Circuit) => {
    const ps = [...c.wires.flat(), ...c.parts.flatMap((q) => [q.a, q.b])];
    const [x, y] = [Math.min(...ps.map((p) => p.x)), Math.min(...ps.map((p) => p.y))];
    return {x, y, w: Math.max(...ps.map((p) => p.x)) - x || 1, h: Math.max(...ps.map((p) => p.y)) - y || 1};
  };
  const [bw, bg] = [box(want), box(got)];
  const place = (p: Pt): Pt => ({x: bw.x + ((p.x - bg.x) * bw.w) / bg.w, y: bw.y + ((p.y - bg.y) * bw.h) / bg.h});
  const seat = (k: Part) => place(center(k));
  for (const q of want.parts) {
    const c = center(q);
    const hit = [...left].filter((k) => k.kind === q.kind).sort((m, n) => Math.hypot(seat(m).x - c.x, seat(m).y - c.y) - Math.hypot(seat(n).x - c.x, seat(n).y - c.y))[0];
    if (hit && Math.hypot(seat(hit).x - c.x, seat(hit).y - c.y) < 60) (pair.set(q, hit), left.delete(hit));
  }
  const miss = want.parts.filter((q) => !pair.has(q)).map((q) => q.kind);
  if (miss.length || left.size) return `thiếu [${miss.join(' ')}] thừa [${[...left].map((q) => q.kind).join(' ')}]`;
  const near = (p: Pt, q: Pt) => Math.hypot(place(p).x - q.x, place(p).y - q.y);
  /** hai chốt của khóa, hai đầu của biến trở đọc ra theo thứ tự nào cũng đúng: xếp lại theo mạch gốc */
  const lined = (k: Part, q: Part): Part =>
    q.kind === 'spdt' && near(k.b, q.b) > near(k.c!, q.b) ? {...k, b: k.c!, c: k.b} : q.kind === 'pot' && near(k.a, q.a) > near(k.b, q.a) ? {...k, a: k.b, b: k.a} : k;
  const rows = [...pair].flatMap(([q, k]) => plain(q).map((m, i) => ({kind: q.kind, m, g: plain(lined(k, q))[i]})));
  const [A, B]: States[] = [{}, {}];
  let [n, e] = [0, 0];
  for (const {m, g} of rows) A[m.id] = B[g.id] = m.kind === 'battery' ? {e: 12 + 5 * e++, r: 1} : {r: OHM[n++ % OHM.length]};
  const [x, y] = [solve({...want, parts: rows.map((r) => r.m)}, A), solve({...got, parts: rows.map((r) => r.g)}, B)];
  const off = rows.filter(({m, g}) => Math.abs(Math.abs(x.i[m.id]) - Math.abs(y.i[g.id])) > 0.01 * Math.max(0.05, Math.abs(x.i[m.id])));
  return off.length ? `nối sai: ${off.map(({kind, m, g}) => `${kind} ${Math.abs(x.i[m.id]).toFixed(2)}≠${Math.abs(y.i[g.id]).toFixed(2)}`).join(', ')}` : null;
}
