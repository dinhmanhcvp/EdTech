/**
 * `Circuit` đọc từ nét vẽ → `SceneData` cho `SceneLab`: giữ bố cục đã vẽ, dòng điện chạy thật trên từng đoạn dây,
 * chạm linh kiện để xem và chỉnh số của nó, chạm khóa để đóng / mở. Không có mạch mẫu: mọi số đo tính từ đúng hình đã vẽ (`model.ts`),
 * chỗ đặt chữ do `layout.ts` chọn, lời kể ở `tell.ts`. Mạch có tụ, cuộn cảm hay nguồn xoay chiều được chiếu chậm lại vừa mắt nhìn, kèm đồ thị theo thời gian.
 */
import type {SimulationBlueprint} from '@socratic/types';
import type {Grip, P, S, SceneData, Shape} from '../presets/types';
import {C, dot, f1, ln, poly, shadeHex, txt, farad} from '../presets/sceneKit';
import {CALC} from '../problem/veil';
import {advance, isDiode, rest, type Circuit, type Mem, type Part, type Pt, type Solution} from './netlist';
import {amp, arrangement, circuitModel, detailOf, endsOf, glowOf, hertz, inWords, isLoad, isSeries, isSource, key, keyOf, mainKeyOf, modeOf, NOUN, num, phase, rangeFor, read, readoutsOf, slidersOf, stageOf, unsaid, volt, wayOf, type CircuitState} from './model';
import {arrange, boxOf, LINE, textWidth, track, wrap, type Anchor, type Box, type Note, type Spot, type XY} from './layout';
import {coilLine} from './sketchCircuit';
import {sourceTell, tellOf, whyOf} from './tell';

export {circuitModel} from './model';
export const CIRCUIT_ID = 'PHYS_CIRCUIT_SKETCH';

const W = 640;
const PAD = 58;
/** chỗ chừa dưới mạch cho ba dòng chữ: số đo của linh kiện đang xem, rồi cách mắc hay lời nhắc */
const FOOT = 74;
/** bề cao của dải đồ thị dưới mạch */
const SCOPE = 150;
/** thanh trượt của con chạy nằm cách thân biến trở một quãng: dây nối vào thanh chứ không đè lên thân */
const RAIL = 15;
const AMBER = '#F59E0B';
const ROUND: Part['kind'][] = ['lamp', 'motor', 'ammeter', 'voltmeter', 'galvanometer', 'ac'];
/** chiều dài nhỏ nhất của kí hiệu: mạch lớn thu nhỏ lại thì linh kiện vẫn đủ to để nhìn rõ */
const LEAST: Partial<Record<Part['kind'], number>> = {resistor: 50, rheostat: 54, thermistor: 54, ldr: 54, fuse: 50, inductor: 62, switch: 36, battery: 10, capacitor: 13, diode: 24, led: 24, lamp: 40, motor: 40, ammeter: 40, voltmeter: 40, galvanometer: 40, ac: 40};

/** bốn vòng màu của điện trở: hai chữ số, số mũ, sai số */
const BAND = ['#1F2937', '#7C3F12', '#C62828', '#E8731A', '#E8C21A', '#2E7D32', '#2459C9', '#7B3FB8', '#8B9099', '#F5F5F4'];
const bandsOf = (r: number): string[] => {
  const e = Math.floor(Math.log10(Math.max(r, 0.1)) + 1e-9) - 1;
  const n = Math.min(99, Math.round(Math.max(r, 0.1) / 10 ** e));
  return [BAND[Math.floor(n / 10)], BAND[n % 10], e < 0 ? '#B8860B' : BAND[Math.min(9, e)], '#B8860B'];
};

/** chữ cạnh linh kiện: tên, dấu nối, số; `more`: dòng thêm; `like`: các số dài nhất có thể hiện để chừa chỗ */
interface Caption {
  name: string;
  sep: string;
  value: string;
  more?: string;
  like: [string, string?];
  fill: string;
}
const waysOf = (name: string, sep: string, value: string, more?: string): string[][] => {
  const tail = more ? [more] : [];
  return name && value ? [[`${name}${sep}${value}`, ...tail], [name, value, ...tail], [name]] : [[name || value, ...tail]];
};

export function circuitScene(c: Circuit): SceneData {
  const pts = [...c.parts.flatMap(endsOf), ...c.wires.flat()];
  const [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  const [y0, y1] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
  // linh kiện nằm dọc ở mép: chừa chỗ cho nhãn quay ra ngoài ("E = 12 V"); mạch đông thì nhãn ấy viết hai dòng để cả mạch to hơn
  const side = (x: number) => (c.parts.some((q) => Math.abs(q.a.y - q.b.y) > Math.abs(q.a.x - q.b.x) && Math.abs((q.a.x + q.b.x) / 2 - x) < 0.15 * (x1 - x0)) ? (c.parts.length > 9 ? 88 : 116) : PAD);
  const [padL, padR] = [side(x0), side(x1)];
  const mode = modeOf(c);
  const stores = c.parts.filter((q) => q.kind === 'capacitor' || q.kind === 'inductor');
  /** mạch có gì thay đổi theo thời gian để vẽ đồ thị */
  const scoped = mode !== 'dc' || stores.length > 0;
  const k = Math.min((W - padL - padR) / (x1 - x0 || 1), (scoped ? 280 : 330) / (y1 - y0 || 1), 2);
  // linh kiện tròn to nằm ở mép trên: chừa thêm chỗ cho nhãn phía trên nó
  const padT = Math.max(PAD, ...c.parts.filter((q) => ROUND.includes(q.kind) && Math.abs(q.a.y - q.b.y) < 0.3 * Math.abs(q.a.x - q.b.x)).map((q) => Math.min(40, (Math.hypot(q.a.x - q.b.x, q.a.y - q.b.y) * k) / 2) + 37 - ((q.a.y + q.b.y) / 2 - y0) * k));
  const H0 = Math.max(250, Math.round((y1 - y0) * k + PAD + padT + FOOT - 8));
  const H = H0 + (scoped ? SCOPE : 0);
  const ox = padL + (W - padL - padR - (x1 - x0) * k) / 2;
  const oy = (H0 - FOOT + 8 - (y1 - y0) * k + padT - PAD) / 2;
  const at = (p: Pt): XY => [ox + (p.x - x0) * k, oy + (p.y - y0) * k];
  const wires = c.wires.map((w) => w.map(at));
  /** các đầu dây nối vào điểm p của mạch */
  const tips = (p: Pt) => c.wires.flatMap((w, i) => (w.length > 1 ? [0, w.length - 1].filter((j) => keyOf(w[j]) === keyOf(p)).map((j) => ({i, j})) : []));
  const center = at({x: (x0 + x1) / 2, y: (y0 + y1) / 2});
  const marks = (c.marks ?? []).map((q) => ({...q, at: at(q.at)}));
  const model = circuitModel(c);
  const parts = c.parts.map((q) => {
    let [a, b] = [at(q.a), at(q.b)];
    let L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u: XY = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    // mạch lớn bị thu nhỏ: kéo dài linh kiện vào phần dây thẳng hai bên, mỗi bên không quá nửa đoạn dây
    const spare = (end: Pt, out: number) =>
      c.parts.some((o) => o !== q && endsOf(o).some((e) => keyOf(e) === keyOf(end))) ? 0 : Math.min(...tips(end).map(({i, j}) => {
        const [p0, p1] = [wires[i][j], wires[i][j ? j - 1 : 1]];
        const run = ((p1[0] - p0[0]) * u[0] + (p1[1] - p0[1]) * u[1]) * out;
        return Math.abs((p1[0] - p0[0]) * -u[1] + (p1[1] - p0[1]) * u[0]) < 1 ? run / 2 - 5 : 0;
      }), 40);
    const grow = Math.min(((LEAST[q.kind] ?? 0) * (q.kind === 'battery' ? 2 * (q.cells ?? 1) - 1 : 1) - L) / 2, spare(q.a, -1), spare(q.b, 1));
    if (grow > 0.5) {
      [a, b, L] = [[a[0] - u[0] * grow, a[1] - u[1] * grow], [b[0] + u[0] * grow, b[1] + u[1] * grow], L + 2 * grow];
      for (const [end, to] of [[q.a, a], [q.b, b]] as const) for (const {i, j} of tips(end)) wires[i][j] = [...to];
    }
    const [cc, dd] = [q.c && at(q.c), q.d && at(q.d)];
    const m: XY = cc && dd ? [(a[0] + b[0] + cc[0] + dd[0]) / 4, (a[1] + b[1] + cc[1] + dd[1]) / 4] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // `n`: phía ngoài mạch; linh kiện giữa mạch thì lấy phía trên / bên phải
    let n: XY = [-u[1], u[0]];
    const out = (m[0] - center[0]) * n[0] + (m[1] - center[1]) * n[1];
    if (Math.abs(out) < 12 ? n[1] > 0.3 || (Math.abs(n[1]) <= 0.3 && n[0] < 0) : out < 0) n = [-n[0], -n[1]];
    // con chạy ở phía nào thì nhãn quay sang phía kia
    const cs = cc ? Math.sign((cc[0] - a[0]) * n[0] + (cc[1] - a[1]) * n[1]) || 1 : 1;
    if (q.kind === 'pot' && cs > 0) n = [-n[0], -n[1]];
    /** điểm cách đầu a một đoạn s dọc theo linh kiện, lệch t về phía n */
    const loc = (s: number, t: number): XY => [a[0] + u[0] * s + n[0] * t, a[1] + u[1] * s + n[1] * t];
    return {q, a, b, c: cc, d: dd, L, u, n, m, loc, half: Math.max(8, Math.min(L * 0.24, 13)), r: ROUND.includes(q.kind) ? Math.max(13, Math.min(L / 2, q.kind === 'ac' ? 24 : 40)) : 0};
  });
  type D = (typeof parts)[number];
  for (const d of parts)
    if (d.q.kind === 'pot' && d.q.c) {
      const s = (d.c![0] - d.a[0]) * d.u[0] + (d.c![1] - d.a[1]) * d.u[1];
      const to = d.loc(s, -(d.half + RAIL));
      for (const {i, j} of tips(d.q.c)) wires[i][j] = to;
      d.c = to;
    }

  /** bộ pin nhiều dãy: nửa khoảng cách giữa dãy ngoài cùng */
  const rowGap = (q: Part) => Math.min(22, 80 / ((q.rows ?? 2) - 1));
  const rowsHalf = (q: Part) => (((q.rows ?? 1) - 1) * rowGap(q)) / 2;

  // ---- khung thân linh kiện: tầm với về phía n, về phía −n, và phần thừa ra ngoài hai đầu
  const plate = (d: D) => Math.max(17, Math.min(d.L * 1.4, 24));
  const reachOf = (d: D): [number, number, number] => {
    const {half, r, L} = d;
    switch (d.q.kind) {
      case 'rheostat': return [half * 2, half * 2, 0];
      case 'pot': return [half + 15, half + RAIL + 15, 15];
      case 'thermistor': return [half * 1.9 + 2, half * 1.9 + 2, 0];
      case 'ldr': return [half + 26, half + 1, 2];
      case 'fuse': case 'resistor': return [half + 1, half + 1, 0];
      case 'switch': return [Math.max(8, L * 0.52 + 3), 7, 5];
      case 'spdt': return [0, 0, 7];
      case 'battery': return (d.q.rows ?? 1) > 1 ? [rowsHalf(d.q) + 9, rowsHalf(d.q) + 9, 6] : [plate(d), plate(d), 15];
      case 'capacitor': return [plate(d), plate(d), 13];
      case 'inductor': return [half * 2.2, half * 2.2, 2];
      case 'diode': return [Math.max(10, Math.min(L * 0.62, 15)), Math.max(10, Math.min(L * 0.62, 15)), 0];
      case 'led': return [Math.max(10, Math.min(L * 0.62, 15)) + 20, Math.max(10, Math.min(L * 0.62, 15)), 6];
      case 'terminals': return [7, 7, 7];
      case 'transformer': return [0, 0, 12];
      // chừa chỗ cho các tia sáng
      case 'lamp': return [r * 1.55, r * 1.55, 0];
      // dấu cực nằm chếch ở phía −n
      case 'ac': return [r, L > 60 ? r : r + 14, 6];
      default: return [r, r, 0];
    }
  };
  const bodies: Box[] = parts.map((d) => {
    const [t1, t2, e] = reachOf(d);
    if (d.q.kind === 'transformer' || d.q.kind === 'spdt') return boxOf([d.a, d.b, d.c, d.d].filter((x): x is XY => !!x), e);
    if (d.r) return boxOf([d.m], d.r + 1);
    // hai đầu A, B cách xa nhau, giữa chúng là cả mạch: thân chỉ là chốt A
    if (d.q.kind === 'terminals') return boxOf([d.a], 8);
    return boxOf([d.loc(-e, t1), d.loc(d.L + e, t1), d.loc(-e, -t2), d.loc(d.L + e, -t2)]);
  });
  const rails: Box[] = wires.flatMap((w) => w.slice(1).map((q, j) => boxOf([w[j], q], 4.5)));

  const sliders = slidersOf(c);
  // danh sách bên cạnh hình: E, R₁, R₂… theo tên, không theo thứ tự nét vẽ
  const byName = [...c.parts].sort((p, q) => p.name.localeCompare(q.name, 'vi'));
  /** linh kiện chạm vào thì xem số đo của nó; khóa thì chạm là đóng, mở */
  const seen = parts.filter(({q}) => q.kind !== 'switch' && q.kind !== 'spdt');
  const has = (...ks: Part['kind'][]) => c.parts.some((q) => ks.includes(q.kind));
  const firstSel = ((scoped && stores[0]) || byName.find((q) => q.kind === 'pot') || byName.find(isLoad) || seen[0]?.q)?.id ?? '';
  const toggles = c.parts.flatMap((q) => (q.kind === 'switch' ? [{key: key(q, 'k'), label: `Đóng ${q.name}`, value: false}] : q.kind === 'spdt' ? [{key: key(q, 'k'), label: `Gạt ${q.name} sang chốt 2`, value: false}] : []));

  /** trạng thái mở đầu khi mọi khóa đóng: cỡ dòng của chính mạch này, chiều dương và thang đo của từng linh kiện */
  const startP: P = Object.fromEntries([...sliders.map((q) => [q.key, q.value]), ...c.parts.filter((q) => q.kind === 'switch' || q.kind === 'spdt').map((q) => [key(q, 'k'), q.kind === 'switch' ? 1 : 0])]);
  const first = model(startP);
  const scale = ((top) => Math.min(0.7, Math.max(0.7 * (top > 100 ? 1 : top), 0.004)))(Math.max(...Object.values(first.sol.i).map(Math.abs)));
  /** 1 hoặc −1: chiều đi từ cực dương về cực âm của linh kiện, để số đo và đồ thị không đảo dấu chỉ vì đầu nào vẽ trước */
  const sense = new Map(c.parts.map((q) => {
    const by = first.wiring.flow();
    const v = isDiode(q) || isSource(q) ? 1 : mode === 'dc' && !stores.length && Math.abs(first.sol.i[q.id]) > 1e-6 ? first.sol.i[q.id] : first.avg && Math.abs(first.avg.mu[q.id]) > 0.05 ? first.avg.mu[q.id] : by.i[q.id] || by.u[q.id];
    return [q.id, v < 0 ? -1 : 1];
  }));
  const base = new Map(c.parts.map((q) => [q.id, rangeFor(1.1 * Math.min(200, Math.abs(q.kind === 'voltmeter' ? first.sol.u[q.id] : first.sol.i[q.id])) || (q.kind === 'voltmeter' ? 15 : scale))]));

  // ---- phần chạy theo thời gian: hạt cộng dồn quãng đường (kéo thanh trượt chỉ đổi tốc độ chứ hạt không nhảy chỗ), mạch một chiều có tụ / cuộn cảm giải từng bước
  const run = wires.map((w) => w.map(() => 0));
  const spin = new Map<string, number>();
  let lastT = 0;
  let mem: Mem = rest(c);
  /** thời điểm (trên màn hình) mà `mem` đang có: gọi lại cùng thời điểm thì mạch không chạy thêm */
  let memT = 0;
  let lastP = '';
  let trace: {t: number; u: Record<string, number>; i: Record<string, number>}[] = [];
  /** một giây trên màn hình ứng với bao nhiêu giây thật của mạch */
  const rateOf = (st: CircuitState): number => {
    if (mode !== 'dc') return 1 / (hertz(c, st.st) * 2.4);
    return st.tau || st.osc ? Math.min(1, Math.max((st.tau ?? 0) / 1.4, (st.osc ?? 0) / 3, 1e-5)) : 1;
  };
  const slow = (r: number) => (r > 0.8 ? '' : `chậm ${f1(Number((1 / r).toPrecision(2)), 0)} lần`);
  /** số tức thời của mọi linh kiện, mọi đoạn dây tại thời điểm đang chiếu */
  const live = (p: P, t: number, st: CircuitState): Solution => {
    if (!scoped) return st.sol as Solution;
    if (mode !== 'dc') return read(c, (st.ph ?? st.avg)!.at(t * rateOf(st)));
    const id = JSON.stringify(p);
    const back = t < memT || t === 0;
    if (back) {
      mem = rest(c);
      trace = [];
    }
    if (id !== lastP) mem = {...mem, soft: Math.max(mem.soft, 3)};
    lastP = id;
    const r = rateOf(st);
    const dt = back ? t : t - memT;
    memT = t;
    // bước đầu rất nhỏ ngay sau khi đổi trạng thái, để thấy đúng dòng lúc vừa đóng khóa
    if (mem.soft > 0) mem = advance(c, st.st, mem, 1e-6 * r, 1e-6 * r);
    if (dt > 0) mem = advance(c, st.st, mem, dt * r, Math.max(r / 60, (dt * r) / 4000));
    const now = read(c, mem);
    if (dt > 0 || !trace.length) trace.push({t, u: now.u, i: now.i});
    while (trace.length > 2 && trace[0].t < t - 9) trace.shift();
    return now;
  };
  /** số đồng hồ chỉ: xoay chiều là giá trị hiệu dụng, một chiều là lúc này; âm khi dòng chạy ngược chiều mắc ban đầu */
  const shows = (q: Part, st: CircuitState, now: Solution): number => {
    const of = mode === 'dc' ? now : st.sol;
    return (q.kind === 'voltmeter' ? of.u : of.i)[q.id] * (mode === 'dc' ? sense.get(q.id)! : 1);
  };

  // ---- nhãn
  const captionOf = ({q}: D, p: P, st: CircuitState, now: Solution): Caption => {
    const v = (x: string) => p[key(q, x)];
    const gone = st.blown.includes(q);
    const top = (x: string, unit: string, d = 2) => {
      const s = sliders.find((o) => o.key === key(q, x));
      return s ? [s.min + s.step, s.max, s.value].map((n) => `${f1(n, d)} ${unit}`).sort((a, b) => b.length - a.length)[0] : '';
    };
    const cap = (value: string, like: string, more: Partial<Caption> = {}): Caption => ({name: q.name, sep: ' = ', value, like: [like], fill: C.ink, ...more});
    switch (q.kind) {
      case 'pot':
        return cap(`MC = ${f1((v('r') * v('x')) / 100, 1)} Ω`, 'MC = 88,8 Ω', {sep: ': '});
      case 'thermistor':
        return cap(`${f1(v('t'), 0)} °C`, '120 °C', {sep: ': '});
      case 'ldr':
        return cap(`${f1(v('x'), 0)} lux`, '1.000 lux', {sep: ': '});
      case 'lamp':
        return gone ? cap('đã cháy', 'đã cháy', {sep: ' ', fill: C.red}) : q.rated ? cap(`${f1(q.rated.u, 1)} V – ${f1(q.rated.p, 1)} W`, `${f1(q.rated.u, 1)} V – ${f1(q.rated.p, 1)} W`, {sep: ': '}) : cap(`${f1(v('r'), 2)} Ω`, top('r', 'Ω'));
      case 'motor': {
        const turning = glowOf(q, st, mode === 'dc' ? now : null) > 0.02;
        return cap(turning ? 'quay' : 'đứng yên', 'đứng yên', {sep: ' '});
      }
      case 'fuse':
        return cap(gone ? 'đã đứt' : `${f1(v('i'), 1)} A`, 'đã đứt', {sep: gone ? ' ' : ': ', fill: gone ? C.red : C.ink});
      case 'ammeter':
      case 'galvanometer':
      case 'voltmeter': {
        const x = shows(q, st, now);
        const volts = q.kind === 'voltmeter';
        return cap(Math.abs(x) > 200 && !volts ? 'quá tải' : unsaid(q, x, x, volts ? volt(x) : amp(q.kind === 'galvanometer' ? Math.abs(x) : x)), volts ? '88,8 V' : '88,8 mA', {name: '', fill: volts ? C.blue : q.kind === 'ammeter' ? C.red : C.green});
      }
      case 'switch':
        return cap(v('k') === 1 ? 'đóng' : 'mở', 'đóng', {sep: ' ', fill: v('k') === 1 ? C.green : C.red});
      case 'spdt':
        return cap(`chốt ${v('k') === 1 ? 2 : 1}`, 'chốt 2', {sep: ': ', fill: C.green});
      case 'terminals':
        return cap(`${f1(v('e'), 2)} V`, top('e', 'V'));
      case 'battery':
        // bộ pin nhiều dãy: chỉ ghi số của từng pin (số đề cho), số của cả bộ để học sinh tự ghép
        if ((q.rows ?? 1) > 1) {
          const [m, n] = [q.cells ?? 1, q.rows!];
          return cap(`mỗi ${q.each ?? 'pin'} ${f1(v('e') / m, 2)} V${v('r') > 0 ? ` – ${f1((v('r') * n) / m, 2)} Ω` : ''}`, 'mỗi pin 8,88 V – 8,88 Ω', {sep: ': '});
        }
        return cap(`${f1(v('e'), 2)} V`, top('e', 'V'), v('r') > 0 ? {more: `r = ${f1(v('r'), 2)} Ω`, like: [top('e', 'V'), 'r = 8,8 Ω']} : {});
      case 'ac':
        return cap(`${f1(v('e'), 1)} V`, '240 V', {more: `${f1(st.st[q.id].f!, 0)} Hz`, like: ['240 V', '200 Hz']});
      case 'capacitor':
        return cap(farad(v('c')), top('c', 'µF'));
      case 'inductor':
        return cap(`${f1(v('l'), 3)} H`, top('l', 'H', 3));
      case 'transformer':
        return cap(`N₂ : N₁ = ${f1(v('n'), 2)}`, 'N₂ : N₁ = 0,05', {sep: ': '});
      case 'diode':
      case 'led': {
        const on = now.i[q.id] > 1e-3 * scale;
        const led = q.kind === 'led';
        if (gone) return cap('đã cháy', 'đã cháy', {sep: ' ', fill: C.red});
        return mode === 'dc' ? cap(led ? (on ? 'sáng' : 'tắt') : on ? 'dẫn' : 'chặn', led ? 'sáng' : 'chặn', {sep: led ? ' ' : ': ', fill: on ? (led ? C.red : C.green) : C.ink}) : cap('', '');
      }
      default:
        return cap(q.hide && v('r') === q.value ? '? Ω' : `${f1(v('r'), 2)} Ω`, top('r', 'Ω'));
    }
  };
  const SIZE = c.parts.length > 9 ? 15 : 16;
  /** chỗ bám của nhãn chính, kèm hai nhãn U₁, U₂ của máy biến áp, tên hai đầu A, B và tên các điểm */
  const anchorOf = (d: D): Anchor => {
    const [t1, t2, e] = reachOf(d);
    if (d.q.kind === 'spdt') {
      const mid: XY = [(d.b[0] + d.c![0]) / 2, (d.b[1] + d.c![1]) / 2];
      const l = Math.hypot(d.a[0] - mid[0], d.a[1] - mid[1]) || 1;
      const n: XY = [(d.a[0] - mid[0]) / l, (d.a[1] - mid[1]) / l];
      return {m: d.a, u: [-n[1], n[0]], n, half: 7, reach: [7, 7]};
    }
    if (d.q.kind === 'transformer') {
      const b = bodies[parts.indexOf(d)];
      return {m: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], u: [1, 0], n: [0, -1], half: (b[2] - b[0]) / 2, reach: [(b[3] - b[1]) / 2, (b[3] - b[1]) / 2]};
    }
    return {m: d.m, u: d.u, n: d.n, half: d.L / 2 + e, reach: [t1, t2]};
  };
  const area: Box = [6, 6, W - 6, H0 - FOOT + 4];
  /** nhãn phụ: chữ tự tính theo trạng thái */
  const extras: {d?: D; a: Anchor; like: string; text: (st: CircuitState, now: Solution) => string; fill: string}[] = parts.flatMap((d) => {
    if (d.q.kind === 'terminals')
      // đề đặt tên điểm riêng thì hai chốt nguồn chỉ ghi cực, khỏi lẫn với tên điểm
      return ([[c.marks?.length ? '(+)' : 'A (+)', d.a, -1, C.red], [c.marks?.length ? '(−)' : 'B (−)', d.b, 1, C.blue]] as const).map(([s, m, w, fill]) => ({d, a: {m, u: d.n, n: [d.u[0] * w, d.u[1] * w] as XY, half: 7, reach: [8, 8] as [number, number]}, like: s, text: () => s, fill}));
    if (d.q.kind !== 'transformer') return [];
    return ([[0, d.a, d.b, d.c!], [1, d.c!, d.d!, d.a]] as const).map(([j, e, f, other]) => {
      const m: XY = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2];
      const n: XY = Math.abs(d.u[1]) > 0.6 ? [Math.sign(m[0] - other[0]) || 1, 0] : [0, Math.sign(m[1] - other[1]) || 1];
      return {
        d, a: {m, u: d.u, n, half: d.L / 2, reach: [14, 14] as [number, number]}, like: `U${'₁₂'[j]} = 88,8 V`, fill: C.blue,
        text: (st: CircuitState, now: Solution) => `U${'₁₂'[j]} = ${volt(Math.abs((st.sol.u2[d.q.id] ?? now.u2[d.q.id] ?? [0, 0])[j]))}`,
      };
    });
  });
  for (const q of marks) extras.push({a: {m: q.at, u: [-q.n[1], q.n[0]], n: q.n, half: 4, reach: [6, 6]}, like: q.name, text: () => q.name, fill: C.ink});
  // chữ đứng yên khi số đo đổi: chỉ xếp lại khi có thêm hay bớt dòng (điện trở trong của nguồn từ 0 thành khác 0)
  const layouts = new Map<string, Spot[]>();
  const spotsOf = (caps: Caption[]): Spot[] => {
    const id = caps.map((q) => (q.more ? 1 : 0)).join('');
    const hit = layouts.get(id);
    if (hit) return hit;
    const notes: Note[] = [
      ...parts.map((d, i) => ({...anchorOf(d), own: d.q.kind === 'spdt' ? -1 : i, size: SIZE, ways: waysOf(caps[i].name, caps[i].sep, caps[i].like[0], caps[i].like[1])})),
      ...extras.map((x) => ({...x.a, own: x.d ? parts.indexOf(x.d) : -1, size: SIZE - 1, ways: [[x.like]]})),
    ];
    const got = arrange(notes, bodies, rails, area);
    layouts.set(id, got);
    return got;
  };
  const say = (rows: string[], {box: [l, t, r, b], anchor}: Spot, size: number, fill: string): Shape[] =>
    rows.map((s, j) => txt(anchor === 'start' ? l : anchor === 'end' ? r : (l + r) / 2, (t + b) / 2 + (j - (rows.length - 1) / 2) * size * LINE + size * 0.35, s, {size, bold: true, fill, anchor}));

  // ---- vật cầm: thanh kéo nằm cạnh linh kiện đang chọn (biến trở con chạy thì cầm chính con chạy)
  const mainKey = mainKeyOf(c, sliders);
  const tracks = new Map(parts.flatMap((d, i): [string, {from: XY; to: XY}][] => {
    const s = d.q.kind !== 'pot' && mainKey(d.q);
    return s ? [[d.q.id, track(anchorOf(d), i, bodies, spotsOf(parts.map((o) => captionOf(o, startP, first, first.sol as Solution))).map((x) => x.box), area)]] : [];
  }));

  const drawPart = (d: D, p: P, st: CircuitState, now: Solution, sel: boolean): Shape[] => {
    const {q, L, loc, m, n, u, half, r} = d;
    const seg = (s1: number, t1: number, s2: number, t2: number, o = {}) => {
      const [[ax, ay], [bx, by]] = [loc(s1, t1), loc(s2, t2)];
      return ln(ax, ay, bx, by, {stroke: C.ink, w: 2.2, ...o});
    };
    const at4 = (a: number, b: number, o: object) => poly([loc(a, -b), loc(L - a, -b), loc(L - a, b), loc(a, b)], {close: true, ...o});
    const v = (x: string) => p[key(q, x)];
    const i = mode === 'dc' ? now.i[q.id] : st.sol.i[q.id];
    const out: Shape[] = [];
    if (sel) {
      // quầng ôm sát thân linh kiện, dừng ở mép hình; đèn và LED chỉ viền để khỏi lẫn với ánh sáng của chính nó
      const a = q.kind === 'terminals' ? {m: d.a, u, n, half: 8, reach: [8, 8]} : anchorOf(d);
      const [ra, rb] = [a.half + 5, (a.reach[0] + a.reach[1]) / 2 + 5];
      const shift = (a.reach[0] - a.reach[1]) / 2;
      const round = Math.min(ra, rb, d.r ? 99 : 12);
      // chữ nhật bo góc, bốn cung nối nhau
      const rim = Array.from({length: 28}, (_, j): XY => {
        const [w, side] = [((Math.floor(j / 7) + (j % 7) / 6) * Math.PI) / 2, Math.floor(j / 7)];
        const [c1, s1] = [(side === 0 || side === 3 ? 1 : -1) * (ra - round) + round * Math.cos(w), shift + (side < 2 ? 1 : -1) * (rb - round) + round * Math.sin(w)];
        return [Math.min(W - 3, Math.max(3, a.m[0] + a.u[0] * c1 + a.n[0] * s1)), Math.min(H0 - FOOT + 6, Math.max(3, a.m[1] + a.u[1] * c1 + a.n[1] * s1))];
      });
      if (q.kind !== 'lamp' && q.kind !== 'led') out.push(poly(rim, {fill: AMBER, o: 0.13}));
      out.push(poly(rim, {stroke: AMBER, w: 1.8, dash: '6 4'}));
    }
    /** thân điện trở gốm: nền kem, hai mũ kim loại */
    const ceramic = (tint = '#E3CFA4') => {
      out.push(at4(0, half, {fill: tint, grad: [shadeHex(tint, 0.35), tint, shadeHex(tint, -0.25)], gdir: Math.abs(u[0]) > 0.6 ? 'v' : 'h', stroke: '#6E5A2E', w: 1.6}));
      for (const s of [0, L - 5]) out.push(poly([loc(s, -half - 1), loc(s + 5, -half - 1), loc(s + 5, half + 1), loc(s, half + 1)], {fill: '#AEB4BD', stroke: '#6B7280', w: 1, close: true}));
    };
    /** mặt đồng hồ: cung chia vạch đều, kim quay theo số chỉ trên thang đang dùng (0…1; điện kế: −1…1, số 0 ở giữa), tên ở dưới */
    const dial = (color: string, turn: number, both = false) => {
      const ang = (x: number) => -Math.PI / 2 + (both ? x : 2 * x - 1) * 0.95;
      const tip = (x: number, s: number): XY => [m[0] + Math.cos(ang(x)) * r * s, m[1] + Math.sin(ang(x)) * r * s + r * 0.18];
      out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: '#FFFFFF', grad: ['#FFFFFF', '#F1EEE4'], gdir: 'v', stroke: color, w: 2.6, o: 1});
      for (let j = 0; j <= 10; j++) {
        const x = both ? j / 5 - 1 : j / 10;
        out.push(ln(...tip(x, 0.98), ...tip(x, j % 5 ? 0.86 : 0.74), {stroke: C.ink, w: j % 5 ? 0.8 : 1.4}));
      }
      out.push(ln(m[0], m[1] + r * 0.18, ...tip(turn, 0.9), {stroke: C.red, w: 1.8}), dot(m[0], m[1] + r * 0.18, 1.8, C.ink), txt(m[0], m[1] + r * 0.8, q.name, {size: Math.max(12, Math.min(16, r * 0.6)), bold: true, fill: color}));
    };
    switch (q.kind) {
      case 'resistor':
      case 'rheostat':
        ceramic();
        // bốn vòng màu đúng theo giá trị điện trở
        bandsOf(v('r')).forEach((tint, j) => out.push(seg(L * [0.24, 0.38, 0.52, 0.76][j], -half + 0.8, L * [0.24, 0.38, 0.52, 0.76][j], half - 0.8, {stroke: tint, w: 3, o: 0.9})));
        if (q.kind === 'rheostat') out.push(ln(...loc(L * 0.2, -half * 2), ...loc(L * 0.8, half * 2), {stroke: C.red, w: 2.2, arrow: true}));
        break;
      case 'pot': {
        // lõi sứ quấn dây, con chạy trượt trên thanh kim loại
        const s = 7 + ((L - 14) * v('x')) / 100;
        out.push(at4(0, half, {fill: '#E8E2D2', stroke: '#6E5A2E', w: 1.6}));
        for (let x = 6; x < L - 4; x += 4) out.push(seg(x, -half, x + 2, half, {stroke: x < s ? '#B45309' : '#C9A27A', w: 1.8}));
        const y = -(half + RAIL);
        out.push(seg(0, y, L, y, {stroke: '#9AA3AE', w: 4}), seg(0, y - 1, L, y - 1, {stroke: '#E5E7EB', w: 1}));
        out.push(poly([loc(s - 6, y - 4), loc(s + 6, y - 4), loc(s + 6, y + 5), loc(s, -half), loc(s - 6, y + 5)], {fill: C.red, stroke: shadeHex(C.red, -0.4), w: 1.2, close: true}));
        const [[mx, my], [nx, ny], [kx, ky]] = [loc(-9, half + 7), loc(L + 9, half + 7), loc(s + (s > L / 2 ? -14 : 14), y - 9)];
        out.push(txt(mx, my + 4, 'M', {size: 13, bold: true, fill: C.grey}), txt(nx, ny + 4, 'N', {size: 13, bold: true, fill: C.grey}), txt(kx, ky + 4, 'C', {size: 13, bold: true, fill: C.red}));
        break;
      }
      case 'thermistor': {
        const hot = Math.max(0, Math.min(1, v('t') / 120));
        ceramic(hot > 0.5 ? '#E8A07A' : hot > 0.28 ? '#E3CFA4' : '#B9CDE0');
        out.push(ln(...loc(L * 0.04, half * 1.9), ...loc(L * 0.26, half * 1.9), {stroke: C.red, w: 2}), ln(...loc(L * 0.26, half * 1.9), ...loc(L * 0.84, -half * 1.9), {stroke: C.red, w: 2}));
        break;
      }
      case 'ldr': {
        const lit = Math.log10(v('x') / 10) / 2;
        ceramic('#D9C9A6');
        out.push(poly(Array.from({length: 9}, (_, j) => loc(L * (0.16 + 0.085 * j), j % 2 ? half * 0.6 : -half * 0.6)), {stroke: '#8A3B12', w: 1.8, close: false}));
        for (const f of [0.42, 0.72]) out.push(ln(...loc(L * f - 14, half + 24), ...loc(L * f, half + 4), {stroke: '#E0A100', w: 1.4 + 2 * lit, arrow: true, o: 0.35 + 0.65 * lit}));
        break;
      }
      case 'lamp': {
        const glow = glowOf(q, st, mode === 'dc' ? now : null);
        const dead = st.blown.includes(q);
        const ball = (k: number, fill: string, o: number) => out.push({t: 'circle', cx: m[0], cy: m[1], r: r * k, fill, o});
        if (glow > 0.02) {
          ball(1.4 + 0.5 * Math.min(glow, 1.3), '#FFC93C', Math.min(0.5, 0.4 * glow));
          ball(1.3, '#FFE28A', Math.min(0.8, 0.6 * glow));
          // tia sáng dài dần theo độ sáng: nhìn từ cuối lớp vẫn phân biệt được đèn nào sáng hơn
          for (let j = 0; j < 8; j++) {
            const [cx, cy] = [Math.cos((j * Math.PI) / 4 + Math.PI / 8), Math.sin((j * Math.PI) / 4 + Math.PI / 8)];
            if (glow > 0.12) out.push(ln(m[0] + cx * r * 1.25, m[1] + cy * r * 1.25, m[0] + cx * r * (1.28 + 0.2 * Math.min(glow, 1.3)), m[1] + cy * r * (1.28 + 0.2 * Math.min(glow, 1.3)), {stroke: '#E09A00', w: 2, o: 0.85}));
          }
        }
        const glass = dead ? ['#8D8983', '#4A4742'] : glow > 0.02 ? ['#FFFDF0', '#FFE79A'] : ['#FFFFFF', '#E4E7EA'];
        out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: glass[1], grad: glass, gdir: 'r', stroke: C.ink, w: 2.2, o: 1});
        const e = r * Math.SQRT1_2;
        const wire = {stroke: glow > 0.3 ? '#B45309' : C.ink, w: 2};
        out.push(ln(m[0] - e, m[1] - e, m[0] + e, m[1] + e, wire));
        // dây tóc đứt: một nét bị ngắt ở giữa
        if (dead) out.push(ln(m[0] - e, m[1] + e, m[0] - e * 0.35, m[1] + e * 0.35, wire), ln(m[0] + e * 0.35, m[1] - e * 0.35, m[0] + e, m[1] - e, wire));
        else out.push(ln(m[0] - e, m[1] + e, m[0] + e, m[1] - e, wire));
        out.push(poly(Array.from({length: 7}, (_, j): XY => [m[0] + r * 0.78 * Math.cos(-2.5 + j * 0.13), m[1] + r * 0.78 * Math.sin(-2.5 + j * 0.13)]), {stroke: '#FFFFFF', w: 2, close: false, o: 0.85}));
        break;
      }
      case 'motor': {
        out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: '#7C8794', grad: ['#D7DCE2', '#7C8794'], gdir: 'r', stroke: C.ink, w: 2.2, o: 1});
        const a0 = spin.get(q.id) ?? 0;
        for (let j = 0; j < 3; j++) {
          const a = a0 + (j * 2 * Math.PI) / 3;
          const pt = (s: number, w: number): XY => [m[0] + Math.cos(a + w) * r * s, m[1] + Math.sin(a + w) * r * s];
          out.push(poly([pt(0.18, -0.9), pt(0.84, -0.3), pt(0.84, 0.3), pt(0.18, 0.9)], {fill: '#C2410C', stroke: '#7C2D12', w: 1, close: true}));
        }
        out.push(dot(m[0], m[1], r * 0.42, '#F8FAFC'), txt(m[0], m[1] + 4.5, 'M', {size: 13, bold: true}));
        break;
      }
      case 'fuse': {
        const gone = st.blown.includes(q);
        out.push(at4(0, half * 0.9, {fill: '#EAF3F7', stroke: '#64748B', w: 1.6, o: 0.95}));
        for (const s of [0, L - 8]) out.push(poly([loc(s, -half), loc(s + 8, -half), loc(s + 8, half), loc(s, half)], {fill: '#B7BDC6', stroke: '#64748B', w: 1, close: true}));
        if (gone) out.push(seg(8, 0, L * 0.4, 3, {stroke: '#3F3F46', w: 1.6}), seg(L * 0.62, -3, L - 8, 0, {stroke: '#3F3F46', w: 1.6}), {t: 'circle', cx: m[0], cy: m[1], r: 6, fill: '#3F3F46', o: 0.35});
        else out.push(seg(8, 0, L - 8, 0, {stroke: Math.abs(i) > 0.8 * v('i') ? C.red : '#8A6D3B', w: 1.8}));
        break;
      }
      case 'ammeter':
        dial(C.red, Math.max(-0.06, Math.min(1.04, shows(q, st, now) / fullOf(q, st, now))));
        break;
      case 'galvanometer': {
        // kim lệch về phía dòng điện chạy tới (sang phải, xuống dưới là bên phải); xoay chiều chiếu chậm thì kim đu qua đu lại
        const way = Math.sign(Math.abs(u[0]) > 0.6 ? u[0] : u[1]) || 1;
        dial(C.green, Math.max(-1.04, Math.min(1.04, (now.i[q.id] * way) / fullOf(q, st, now) / (mode === 'dc' ? 1 : Math.SQRT2))), true);
        break;
      }
      case 'voltmeter':
        dial(C.blue, Math.max(-0.06, Math.min(1.04, shows(q, st, now) / fullOf(q, st, now))));
        break;
      case 'switch': {
        const on = v('k') === 1;
        const ang = on ? 0 : 0.55;
        out.push(seg(0, 0, L * Math.cos(ang) * 0.98, L * Math.sin(ang), {stroke: '#6B7280', w: 6}), seg(0, 0, L * Math.cos(ang) * 0.98, L * Math.sin(ang), {stroke: on ? C.green : C.red, w: 3.4}), dot(...loc(0, 0), 5, C.ink), dot(...loc(L, 0), 5, C.ink));
        break;
      }
      case 'spdt': {
        const to = v('k') === 1 ? d.c! : d.b;
        const far: XY = [d.a[0] + (to[0] - d.a[0]) * 0.97, d.a[1] + (to[1] - d.a[1]) * 0.97];
        out.push(ln(...d.a, ...far, {stroke: '#6B7280', w: 6}), ln(...d.a, ...far, {stroke: C.green, w: 3.4}), dot(...d.a, 5.5, C.ink));
        const mid: XY = [(d.b[0] + d.c![0]) / 2, (d.b[1] + d.c![1]) / 2];
        for (const [e, s, on] of [[d.b, '1', to === d.b], [d.c!, '2', to !== d.b]] as const) {
          out.push(dot(e[0], e[1], 5, on ? C.green : C.ink), txt(e[0] + (mid[0] - e[0]) * 0.42, e[1] + (mid[1] - e[1]) * 0.42 + 4, s, {size: 14, bold: true, fill: on ? C.green : C.grey}));
        }
        break;
      }
      case 'battery': {
        const cells = q.cells ?? 1;
        if ((q.rows ?? 1) > 1) {
          // mỗi dãy một hàng pin nối tiếp, hai thanh dọc nối các dãy song song
          const half = rowsHalf(q);
          const inset = Math.min(8, L * 0.12);
          const step = (L - 2 * inset) / cells;
          const h = Math.min(8, rowGap(q) * 0.4);
          const wire = {stroke: '#8A5A33', w: 3};
          out.push(seg(0, -half, 0, half, wire), seg(L, -half, L, half, wire));
          for (let row = 0; row < q.rows!; row++) {
            const t = row * rowGap(q) - half;
            let from = 0;
            for (let j = 0; j < cells; j++) {
              const s = inset + step * (j + 0.5);
              const g = Math.min(3.5, step * 0.18);
              out.push(seg(from, t, s - g, t, wire), seg(s - g, t - h, s - g, t + h, {stroke: C.red, w: 2.4}), seg(s + g, t - h * 0.55, s + g, t + h * 0.55, {stroke: C.blue, w: 4.4}));
              from = s + g;
            }
            out.push(seg(from, t, L, t, wire));
          }
          const [px, py] = loc(-9, -half - 4);
          const [mx, my] = loc(L + 9, -half - 4);
          out.push(txt(px, py + 5, '+', {size: 17, bold: true, fill: C.red}), txt(mx, my + 5, '−', {size: 17, bold: true, fill: C.blue}));
          break;
        }
        const w = plate(d);
        // đủ chỗ thì vẽ viên pin thật nằm giữa hai cực; hẹp như kí hiệu vẽ tay thì giữ hai vạch dài, ngắn
        if (L / cells >= 34) {
          const flat = Math.abs(d.a[1] - d.b[1]) < Math.abs(d.a[0] - d.b[0]);
          const gdir = flat ? 'v' as const : 'h' as const;
          const h = Math.min(17, L / cells / 3);
          const slab = (s0: number, s1: number, k: number, grad: string[], stroke: string): Shape => poly([loc(s0, -k), loc(s1, -k), loc(s1, k), loc(s0, k)], {fill: grad[1], grad, gdir, stroke, w: 1, close: true});
          for (let j = 0; j < cells; j++) {
            const s0 = (L * j) / cells;
            const s1 = (L * (j + 1)) / cells;
            const cap = 5;
            out.push(slab(s0, s0 + cap + 1, h * 0.4, ['#7D8591', '#F4F6F8', '#6F7783'], '#454B54'), slab(s0 + cap, s1, h, ['#0F0E0C', '#6B645A', '#2B2823', '#0F0E0C'], '#0F0E0C'), slab(s0 + cap, s0 + cap + (s1 - s0) * 0.34, h, ['#8A4B08', '#FCD98A', '#E08A1E', '#7C3A06'], '#5B2E05'),
              txt(...((q0: XY): XY => [q0[0], q0[1] + 5.5])(loc(s0 + cap + (s1 - s0) * 0.17, 0)), '+', {size: 16, bold: true, fill: '#FFFFFF', halo: false}), txt(...((q0: XY): XY => [q0[0], q0[1] + 5.5])(loc(s1 - 11, 0)), '−', {size: 16, bold: true, fill: '#FFFFFF', halo: false}));
          }
          break;
        }
        for (let j = 0; j < 2 * cells; j++) {
          const s = (L * j) / (2 * cells - 1);
          const h = j % 2 ? w * 0.5 : w;
          out.push(seg(s, -h, s, h, {stroke: j % 2 ? C.blue : C.red, w: j % 2 ? 5 : 2.6}));
        }
        const [px, py] = loc(-8, -w * 0.75);
        const [mx, my] = loc(L + 8, -w * 0.75);
        out.push(txt(px, py + 5, '+', {size: 17, bold: true, fill: C.red}), txt(mx, my + 5, '−', {size: 17, bold: true, fill: C.blue}));
        break;
      }
      case 'ac': {
        if (L > 60) for (const e of [d.a, d.b]) out.push({t: 'circle', cx: e[0], cy: e[1], r: 6, fill: '#FFFFFF', stroke: C.purple, w: 2.4, o: 1});
        else out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: '#FFFFFF', grad: ['#FFFFFF', '#ECE7FB'], gdir: 'v', stroke: C.purple, w: 2.6, o: 1});
        out.push(poly(Array.from({length: 25}, (_, j): XY => [m[0] - r * 0.62 + (r * 1.24 * j) / 24, m[1] - r * 0.34 * Math.sin((j * Math.PI) / 12)]), {stroke: C.purple, w: 2.4, close: false}));
        // cực đang dương hơn ở thời điểm này
        const plus = now.u[q.id] >= 0;
        if (Math.abs(now.u[q.id]) > 0.03 * v('e')) out.push(txt(...loc(L > 60 ? 16 : L / 2 - r * 0.75, -(L > 60 ? 0 : r * 0.75 + 9)), plus ? '+' : '−', {size: 16, bold: true, fill: plus ? C.red : C.blue}), txt(...loc(L > 60 ? L - 16 : L / 2 + r * 0.75, -(L > 60 ? 0 : r * 0.75 + 9)), plus ? '−' : '+', {size: 16, bold: true, fill: plus ? C.blue : C.red}));
        break;
      }
      case 'terminals': {
        const [[ax, ay], [bx, by]] = [loc(0, 0), loc(L, 0)];
        out.push({t: 'circle', cx: ax, cy: ay, r: 6, fill: '#FFFFFF', stroke: C.red, w: 2.4, o: 1}, {t: 'circle', cx: bx, cy: by, r: 6, fill: '#FFFFFF', stroke: C.blue, w: 2.4, o: 1});
        break;
      }
      case 'capacitor': {
        const w = plate(d);
        const x = now.u[q.id];
        const top = Math.max(...c.parts.filter(isSource).map((s) => p[key(s, 'e')]), 1) * (mode === 'dc' ? 1 : Math.SQRT2);
        // điện trường giữa hai bản và điện tích trên bản: càng nạp nhiều càng đậm, càng nhiều dấu
        const full = Math.min(1, Math.abs(x) / top);
        if (full > 0.02) out.push(at4(0, w * 0.96, {fill: x > 0 ? '#F9A8A8' : '#A8C5F9', o: 0.45 * full}));
        out.push(seg(0, -w, 0, w, {stroke: full > 0.02 ? (x > 0 ? C.red : C.blue) : '#4B5563', w: 3.8}), seg(L, -w, L, w, {stroke: full > 0.02 ? (x > 0 ? C.blue : C.red) : '#4B5563', w: 3.8}));
        const marks = full < 0.02 ? 0 : Math.max(1, Math.round(full * 5));
        for (let j = 0; j < marks; j++) {
          const f = marks === 1 ? 0 : -0.8 + (1.6 * j) / (marks - 1);
          const [[ax, ay], [bx, by]] = [loc(-7, w * f), loc(L + 7, w * f)];
          out.push(txt(ax, ay + 4, x > 0 ? '+' : '−', {size: 12, bold: true, fill: x > 0 ? C.red : C.blue}), txt(bx, by + 4, x > 0 ? '−' : '+', {size: 12, bold: true, fill: x > 0 ? C.blue : C.red}));
        }
        break;
      }
      case 'inductor': {
        const turns = Math.max(4, Math.min(9, Math.round(L / 13)));
        const flux = Math.abs(now.i[q.id]) / (Math.abs(now.i[q.id]) + scale);
        // đường sức từ ôm quanh cuộn: dòng càng lớn càng đậm
        if (flux > 0.03)
          for (const s of [1, -1])
            for (const h of [1.6, 2.2]) out.push(poly(Array.from({length: 15}, (_, j) => loc(L / 2 - (L * 0.62) * Math.cos((j * Math.PI) / 14), s * half * h * Math.sin((j * Math.PI) / 14))), {stroke: C.teal, w: 1.4, dash: '4 4', close: false, o: Math.min(0.9, 0.15 + flux)}));
        const sideways = n[0] * -u[1] + n[1] * u[0] > 0 ? 1 : -1;
        const curl = coilLine({x: d.a[0], y: d.a[1]}, {x: d.b[0], y: d.b[1]}, turns, sideways).map(({x, y}): XY => [x, y]);
        out.push(poly(curl, {stroke: '#6B3410', w: 5.4, close: false}), poly(curl, {stroke: '#C98645', w: 3, close: false}));
        break;
      }
      case 'transformer': {
        const [r1, r2] = [v('n') > 1 ? Math.max(3, Math.round(9 / v('n'))) : 9, v('n') > 1 ? 9 : Math.max(2, Math.round(9 * v('n')))];
        const far = (o: XY, e: XY, r: XY) => ((e[0] - o[0]) * (r[1] - o[1]) - (e[1] - o[1]) * (r[0] - o[0]) > 0 ? 1 : -1);
        const [g1, g2]: XY[] = [[(d.a[0] + d.c![0]) / 2, (d.a[1] + d.c![1]) / 2], [(d.b[0] + d.d![0]) / 2, (d.b[1] + d.d![1]) / 2]];
        const gap = Math.hypot(d.c![0] - d.a[0], d.c![1] - d.a[1]) || 1;
        const w = Math.min(9, gap * 0.13);
        const [wx, wy] = [((d.c![0] - d.a[0]) / gap) * w, ((d.c![1] - d.a[1]) / gap) * w];
        const [ex, ey] = [u[0] * 8, u[1] * 8];
        out.push(poly([[g1[0] - wx - ex, g1[1] - wy - ey], [g1[0] + wx - ex, g1[1] + wy - ey], [g2[0] + wx + ex, g2[1] + wy + ey], [g2[0] - wx + ex, g2[1] - wy + ey]], {fill: '#8E96A3', grad: ['#C7CCD4', '#7B8492', '#C7CCD4'], gdir: Math.abs(u[1]) > 0.6 ? 'h' : 'v', stroke: '#4B5563', w: 1.2, close: true}));
        for (const f of [-0.4, 0.2, 0.7]) out.push(ln(g1[0] + wx * f - ex, g1[1] + wy * f - ey, g2[0] + wx * f + ex, g2[1] + wy * f + ey, {stroke: '#4B5563', w: 0.7, o: 0.6}));
        for (const [e, f, turns, o] of [[d.a, d.b, r1, d.c!], [d.c!, d.d!, r2, d.a]] as const) {
          const curl = coilLine({x: e[0], y: e[1]}, {x: f[0], y: f[1]}, turns, far(e, f, o)).map(({x, y}): XY => [x, y]);
          out.push(poly(curl, {stroke: '#6B3410', w: 4.6, close: false}), poly(curl, {stroke: '#C98645', w: 2.6, close: false}));
        }
        break;
      }
      case 'diode':
      case 'led': {
        const w = Math.max(10, Math.min(L * 0.62, 15));
        const on = now.i[q.id] > 1e-3 * scale;
        const led = q.kind === 'led';
        if (led) {
          const glow = Math.min(1, Math.abs(mode === 'dc' ? now.i[q.id] : st.avg?.mi[q.id] ?? 0) / 0.02);
          if (glow > 0.02) out.push({t: 'circle', cx: m[0], cy: m[1], r: 28, fill: '#EF4444', o: 0.3 * glow}, {t: 'circle', cx: m[0], cy: m[1], r: 19, fill: '#FCA5A5', o: 0.5 * glow});
          for (const s of [0.3, 0.75]) out.push(ln(...loc(L * s, w + 3), ...loc(L * s + 12, w + 18), {stroke: glow > 0.02 ? C.red : C.grey, w: 1.8, arrow: true}));
        }
        const tint = st.blown.includes(q) ? '#1F1D1A' : on ? (led ? '#EF4444' : '#34A853') : '#4B5563';
        out.push(poly([loc(0, -w), loc(L, 0), loc(0, w)], {fill: tint, grad: [shadeHex(tint, 0.35), tint], gdir: 'v', stroke: C.ink, w: 1.6, close: true}), seg(L, -w, L, w, {w: 3.4}));
        break;
      }
    }
    return out;
  };
  /** thang đồng hồ đang dùng: thang của mạch này, tự chuyển lên thang lớn hơn khi số đo vượt quá */
  const fullOf = (q: Part, st: CircuitState, now: Solution): number => Math.max(base.get(q.id)!, rangeFor(Math.min(200, Math.abs(shows(q, st, now)))));

  // ---- dải đồ thị dưới mạch
  const one = c.parts.filter(isSource).length === 1 ? c.parts.find(isSource)! : null;
  /** linh kiện đang xem trên đồ thị: cái đang chọn, nếu là nguồn hay cầu chì thì lấy tụ / cuộn cảm / tải đầu tiên */
  const watched = (s: S): Part => {
    const q = c.parts.find((x) => x.id === s.sel);
    return q && !isSource(q) && q.kind !== 'fuse' ? q : stores[0] ?? byName.find(isLoad) ?? c.parts[0];
  };
  /** hai chu kì của mọi linh kiện khi xoay chiều: chỉ tính lại khi số của mạch đổi */
  let waves: {st: CircuitState; all: Solution[]} | null = null;
  const scope = (t: number, s: S, p: P, st: CircuitState, now: Solution): Shape[] => {
    const q = watched(s);
    const sg = sense.get(q.id)!;
    const vectors = one && st.ph && isSeries(c, st.arr);
    const [X, Y, w, h] = [62, H0 + 14, W - 62 - (vectors ? 188 : 66), SCOPE - 50];
    const out: Shape[] = [{t: 'rect', x: X, y: Y, w, h, fill: '#FFFFFF', stroke: '#CFC9BB'}];
    for (let j = 1; j < 8; j++) out.push(ln(X + (w * j) / 8, Y, X + (w * j) / 8, Y + h, {stroke: '#EEEAE0', w: 1}));
    const r = rateOf(st);
    let us: XY[] = [];
    let is: XY[] = [];
    let u0: XY[] = [];
    let cur: number;
    const signed = mode !== 'dc' || trace.some((e) => sg * e.i[q.id] < -1e-3 * scale || sg * e.u[q.id] < -0.05);
    if (mode === 'dc') {
      const from = Math.max(0, t - 8);
      const kept = trace.filter((e) => e.t >= from);
      us = kept.map((e) => [(e.t - from) / 8, sg * e.u[q.id]]);
      is = kept.map((e) => [(e.t - from) / 8, sg * e.i[q.id]]);
      cur = (t - from) / 8;
    } else {
      // hai chu kì đứng yên, vạch dọc chạy theo thời điểm đang chiếu
      const T = 1 / hertz(c, st.st);
      const n = 96;
      if (waves?.st !== st) waves = {st, all: Array.from({length: n + 1}, (_, j) => read(c, (st.ph ?? st.avg)!.at((2 * T * j) / n), false))};
      us = waves.all.map((e, j) => [j / n, sg * e.u[q.id]]);
      is = waves.all.map((e, j) => [j / n, sg * e.i[q.id]]);
      if (one) u0 = waves.all.map((e, j) => [j / n, e.u[one.id]]);
      cur = ((t * r) / (2 * T)) % 1;
    }
    const top = (v: XY[], least: number) => Math.max(...v.map(([, y]) => Math.abs(y)), least);
    const uMax = mode === 'dc' ? Math.max(top(us, 0.1), one ? p[key(one, 'e')] : 0.1) : Math.max(top(us, 0.1), top(u0, 0.1));
    const iMax = 1.25 * top(is, 0.01 * scale);
    const zero = signed ? Y + h / 2 : Y + h - 4;
    const tall = signed ? h / 2 - 5 : h - 12;
    const line = (v: XY[], max: number, stroke: string, o = {}) => v.length > 1 && out.push(poly(v.map(([x, y]): XY => [X + x * w, zero - Math.max(-1.05, Math.min(1.05, y / max)) * tall]), {stroke, w: 2.4, close: false, ...o}));
    out.push(ln(X, zero, X + w, zero, {stroke: C.grey, w: 1}));
    if (u0.length && one && q.id !== one.id) line(u0, uMax, '#9CA3AF', {dash: '5 4', w: 1.6});
    line(us, uMax, C.blue);
    line(is, iMax, C.red);
    out.push(ln(X + cur * w, Y, X + cur * w, Y + h, {stroke: C.ink, w: 1, dash: '3 3'}));
    out.push(txt(X - 5, Y + 12, volt(uMax), {size: 13, bold: true, fill: C.blue, anchor: 'end'}));
    if (top(is, 0) > 1e-3 * scale) out.push(vectors ? txt(X + w - 4, Y + 12, amp(iMax), {size: 13, bold: true, fill: C.red, anchor: 'end'}) : txt(Math.min(X + w + 5, W - 4 - textWidth(amp(iMax), 13)), Y + 12, amp(iMax), {size: 13, bold: true, fill: C.red, anchor: 'start'}));
    const low = Y + h + 21;
    const slowly = slow(r);
    out.push(txt(X, low, `u của ${q.name}: ${volt(sg * now.u[q.id])}`, {size: 14, bold: true, fill: C.blue, anchor: 'start'}), txt(X + 158, low, `i: ${amp(sg * now.i[q.id])}`, {size: 14, bold: true, fill: C.red, anchor: 'start'}));
    if (slowly && !vectors) out.push(txt(X + w, low, `Chiếu ${slowly}`, {size: 13, fill: '#6B665C', anchor: 'end'}));
    // giản đồ vectơ cho mạch nối tiếp xoay chiều hình sin
    if (vectors && st.I > 1e-6) {
      const [cx, cy] = [W - 138, Y + h / 2];
      const sum = (qs: Part[], f: (x: Part) => number) => qs.reduce((a, x) => a + f(x), 0);
      const coils = c.parts.filter((x) => x.kind === 'inductor');
      const uR = sum(c.parts.filter(isLoad), (x) => st.sol.u[x.id]) + sum(coils, (x) => st.I * p[key(x, 'r')]);
      const uL = sum(coils, (x) => st.I * 2 * Math.PI * hertz(c, st.st) * p[key(x, 'l')]);
      const uC = sum(c.parts.filter((x) => x.kind === 'capacitor'), (x) => st.sol.u[x.id]);
      const g = Math.min(84 / Math.max(uR, 1e-6), (h / 2 - 2) / Math.max(uL, uC, 1e-6));
      /** "U" kèm chỉ số R, L, C đặt ngoài đầu mũi tên */
      const vec = (xe: number, ye: number, stroke: string, sub: string, dx: number, dy: number) => {
        if (Math.hypot(xe, ye) * g < 4) return;
        const [x, y] = [cx + xe * g, cy - ye * g];
        out.push(ln(cx, cy, x, y, {stroke, w: 2.6, arrow: true, vec: 'o'}), txt(x + dx, y + dy, 'U', {size: 14, bold: true, fill: stroke, anchor: 'start'}));
        if (sub) out.push(txt(x + dx + 10, y + dy + 4, sub, {size: 11, bold: true, fill: stroke, anchor: 'start'}));
      };
      const tilt = uL - uC;
      vec(uR, 0, C.red, 'R', 5, Math.abs(tilt) * g < 14 ? (tilt > 0 ? 16 : -4) : 5);
      vec(0, uL, C.teal, 'L', -26, 8);
      vec(0, -uC, C.purple, 'C', -26, 2);
      vec(uR, tilt, C.blue, '', 5, tilt * g > 10 ? 5 : tilt > 0 ? -3 : 14);
      out.push(txt(cx + 30, tilt < 0 ? Y + 8 : low, `φ = ${CALC}${f1(phase(st, one), 0).replace('-', '−')}°`, {size: 14, bold: true, fill: C.blue}));
    }
    return out;
  };

  const draw = (p: P, t: number, s: S): Shape[] => {
    const st = model(p);
    const dt = t - lastT;
    const now = live(p, t, st);
    lastT = t;
    const out: Shape[] = [];
    wires.forEach((w) => out.push(poly(w, {stroke: '#8A5A33', w: 6.4, close: false}), poly(w, {stroke: '#F6E3CB', w: 4.2, close: false})));
    // hạt cách đều nhau, tốc độ mỗi nhánh tỉ lệ với dòng của nhánh đó: tới chỗ rẽ, số hạt đi vào bằng số hạt đi ra
    const top = Math.max(...now.wire.flat().map(Math.abs), 0);
    /** động cơ quay nhanh chậm theo công suất nhận được, đổi chiều khi dòng đổi chiều; quá yếu thì đứng yên */
    const turnOf = (q: Part, m: CircuitState, at: Solution) => ((g) => (g > 0.02 ? 14 * g * (mode === 'dc' && at.i[q.id] < 0 ? -1 : 1) : 0))(glowOf(q, m, mode === 'dc' ? at : null));
    const speed = (i: number) => (Math.abs(i) < 1e-3 * scale ? 0 : (130 * i) / (top + scale));
    wires.forEach((w, a) => {
      let s0 = 0;
      for (let j = 1; j < w.length; j++) {
        const [q, r] = [w[j - 1], w[j]];
        const len = Math.hypot(r[0] - q[0], r[1] - q[1]);
        const v = speed(now.wire[a][j - 1]);
        if (dt > 0 && dt < 1) run[a][j] += v * dt;
        const moving = v !== 0 || (mode !== 'dc' && st.flows && Math.abs(peak(st, a, j - 1)) > 1e-3 * scale);
        for (let x = ((((run[a][j] - s0) % 24) + 24) % 24); x < len; x += 24) out.push(dot(q[0] + ((r[0] - q[0]) * x) / len, q[1] + ((r[1] - q[1]) * x) / len, moving ? 3.4 : 2.4, moving ? C.red : '#C4B6A0'));
        s0 += len;
      }
    });
    for (const [x, y] of joints) out.push(dot(x, y, 4.4, '#5A2C0C'));
    for (const q of marks) out.push(dot(...q.at, 4.4, '#5A2C0C'));
    for (const d of parts) {
      if (d.q.kind === 'motor' && dt > 0 && dt < 1) spin.set(d.q.id, (spin.get(d.q.id) ?? 0) + turnOf(d.q, st, now) * dt);
      out.push(...drawPart(d, p, st, now, s.sel === d.q.id));
    }
    const caps = parts.map((d) => captionOf(d, p, st, now));
    spotsOf(caps).forEach((spot, i) => {
      const cap = caps[i];
      if (cap) out.push(...say(waysOf(cap.name, cap.sep, cap.value, cap.more)[spot.way], spot, SIZE, cap.fill));
      else out.push(...say([extras[i - parts.length].text(st, now)], spot, SIZE - 1, extras[i - parts.length].fill));
    });
    const hold = tracks.get(s.sel);
    if (hold) {
      const q = c.parts.find((x) => x.id === s.sel)!;
      const [kx, ky] = knobOf(q, p)!;
      out.push(ln(...hold.from, ...hold.to, {stroke: '#7C5A1E', w: 9}), ln(...hold.from, ...hold.to, {stroke: '#F4E8CC', w: 6.5}), ln(...hold.from, kx, ky, {stroke: AMBER, w: 6.5}), {t: 'circle', cx: kx, cy: ky, r: 10, fill: AMBER, stroke: '#7C5A1E', w: 1.6});
    }
    // ba dòng dưới mạch: số đo của linh kiện đang xem, rồi lời nhắc hay cách mắc
    const q = c.parts.find((x) => x.id === s.sel);
    if (q) {
      const s1 = detailOf(c, q, st, p, now, ['ammeter', 'voltmeter', 'galvanometer'].includes(q.kind) ? fullOf(q, st, now) : 0);
      out.push(txt(W / 2, H0 - FOOT + 24, s1, {size: Math.min(16, (16 * (W - 24)) / textWidth(s1, 16)), bold: true, fill: '#92400E'}));
    }
    const stage = stageOf(c, st, now, scale);
    const alert = st.short || st.blown.length > 0 || st.wiring.starved.length > 0 || st.wiring.robbed.length > 0;
    const words = (!alert && stage?.say) || st.status;
    const line = words || (st.src ? wayOf(c, st).replace(/^–$/, '') : st.flows && mode === 'dc' ? sourceTell(c.parts.filter(isSource), now, scale) : '') || (!st.flows ? '' : mode === 'mixed' ? 'diode chỉ cho dòng điện đi qua theo một chiều' : has('transformer') ? ((n) => (n < 1 ? 'máy hạ áp: U₂ nhỏ hơn U₁' : n > 1 ? 'máy tăng áp: U₂ lớn hơn U₁' : 'hai cuộn cùng số vòng: U₂ bằng U₁'))(p[key(c.parts.find((x) => x.kind === 'transformer')!, 'n')]) : '');
    let rows = wrap(line && line[0].toUpperCase() + line.slice(1), 15, W - 24);
    if (rows.length > 2) rows = wrap(st.arr ?? line, 15, W - 24).slice(0, 2);
    rows.forEach((x, j) => x && out.push(txt(W / 2, H0 - FOOT + 46 + j * 19, x, {size: 15, bold: true, fill: alert ? C.red : words ? '#B45309' : '#1F7A4D'})));
    if (scoped) out.push(...scope(t, s, p, st, now));
    return out;
  };
  // chỗ rẽ nhánh: từ ba đầu dây / linh kiện trở lên
  const joints: XY[] = (() => {
    const deg = new Map<string, {n: number; p: XY}>();
    const inc = (q: XY, by = 1) => {
      const id = `${Math.round(q[0])},${Math.round(q[1])}`;
      deg.set(id, {n: (deg.get(id)?.n ?? 0) + by, p: q});
    };
    wires.forEach((w) => w.forEach((q, j) => inc(q, j && j < w.length - 1 ? 2 : 1)));
    parts.forEach(({a, b, c: e, d}) => [a, b, e, d].forEach((x) => x && inc(x)));
    return [...deg.values()].filter(({n}) => n > 2).map(({p}) => p);
  })();
  /** dòng lớn nhất trong một chu kì của một đoạn dây (xoay chiều): hạt của nhánh có dòng vẫn hiện lúc dòng đi qua 0 */
  let peaks: {st: CircuitState; at: number[][]} | null = null;
  const peak = (st: CircuitState, a: number, j: number): number => {
    if (peaks?.st !== st) {
      const T = 1 / hertz(c, st.st);
      const all = [0, 1, 2, 3, 4, 5].map((n) => read(c, (st.ph ?? st.avg)!.at((T * n) / 6)).wire);
      peaks = {st, at: all[0].map((w, x) => w.map((_, y) => Math.max(...all.map((q) => Math.abs(q[x][y])))))};
    }
    return peaks.at[a][j];
  };

  /** núm của thanh kéo ứng với giá trị đang có */
  function knobOf(q: Part, p: P): XY | null {
    const [hold, s] = [tracks.get(q.id), sliders.find((x) => x.key === mainKey(q))];
    if (!hold || !s) return null;
    const f = Math.max(0, Math.min(1, (p[s.key] - s.min) / (s.max - s.min)));
    return [hold.from[0] + (hold.to[0] - hold.from[0]) * f, hold.from[1] + (hold.to[1] - hold.from[1]) * f];
  }
  const pots = parts.filter((d) => d.q.kind === 'pot');
  const slide = (d: D) => (p: P): XY => d.loc(7 + ((d.L - 14) * p[key(d.q, 'x')]) / 100, -(d.half + RAIL));
  const potGrip = (d: D, when: string[]): Grip => ({key: key(d.q, 'x'), name: `con chạy ${d.q.name}`, at: slide(d), when: ['sel', when]});
  // vật cầm đi theo linh kiện đang chọn; con chạy lúc nào cũng cầm được, đang chọn nó thì nó là vật chính
  const grips: Grip[] = [
    ...parts.filter(({q}) => tracks.has(q.id)).map(({q}): Grip => ({key: mainKey(q)!, name: '', at: (p) => knobOf(q, p), when: ['sel', [q.id]]})),
    ...pots.map((d) => potGrip(d, [d.q.id])),
    ...pots.map((d) => potGrip(d, seen.map(({q}) => q.id).filter((x) => x !== d.q.id))),
  ];
  return {
    viewBox: [W, H],
    choices: seen.length > 1 ? [{key: 'sel', label: 'Đang xem', value: firstSel, options: byName.filter((q) => seen.some((a) => a.q === q)).map((q) => [q.id, q.name])}] : undefined,
    // con chạy là vật cầm được trên hình nên luôn có thanh trượt, không cần chọn biến trở trước
    sliders: seen.length > 1 ? sliders.map((q) => (pots.some((d) => q.key === key(d.q, 'x')) ? {...q, when: undefined} : q)) : sliders.map(({when: _, ...q}) => q),
    toggles: [...toggles].sort((a, b) => a.label.localeCompare(b.label, 'vi', {numeric: true})),
    tapAll: true,
    ...(grips.length ? {grip: {...grips[0], alt: grips.slice(1)}} : {}),
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    tap: (x, y, p, s) => {
      // chạm lên thanh kéo: số nhảy tới chỗ chạm
      const [hold, q0] = [tracks.get(s.sel), c.parts.find((q) => q.id === s.sel)];
      const sl = hold && q0 && sliders.find((q) => q.key === mainKey(q0));
      if (hold && sl) {
        const [dx, dy] = [hold.to[0] - hold.from[0], hold.to[1] - hold.from[1]];
        const f = ((x - hold.from[0]) * dx + (y - hold.from[1]) * dy) / (dx * dx + dy * dy);
        if (f > -0.08 && f < 1.08 && Math.hypot(x - hold.from[0] - dx * f, y - hold.from[1] - dy * f) < 13) return [sl.key, Number((sl.min + Math.round((Math.max(0, Math.min(1, f)) * (sl.max - sl.min)) / sl.step) * sl.step).toFixed(6))];
      }
      let best: {q: Part; d: number} | null = null;
      parts.forEach(({q}, i) => {
        const [l, t, r, b] = bodies[i];
        const d = Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b)) + 0.05 * Math.hypot((l + r) / 2 - x, (t + b) / 2 - y);
        if (d < 22 && (!best || d < best.d)) best = {q, d};
      });
      const hit = (best as {q: Part} | null)?.q;
      if (!hit) return null;
      return hit.kind === 'switch' || hit.kind === 'spdt' ? [key(hit, 'k'), p[key(hit, 'k')] === 1 ? 0 : 1] : ['sel', hit.id];
    },
    draw,
    why: whyOf(c, mode),
    ...(mode === 'ac' ? {theory: 'DRAWN_CIRCUIT_AC'} : {}),
    tell: (p, t) => {
      const st = model(p);
      const now = live(p, t, st);
      return tellOf(c, st, p, now, stageOf(c, st, now, scale), scale);
    },
    readouts: readoutsOf(c, model),
    tryIt: [
      has('switch') ? 'Chạm khóa để đóng, mở.' : '',
      has('spdt') ? 'Chạm khóa hai vị trí để gạt sang chốt kia.' : '',
      pots.length ? 'Kéo con chạy của biến trở.' : '',
      sliders.length ? 'Chạm một linh kiện để xem số đo của nó, rồi kéo thanh cạnh nó để đổi số.' : 'Chạm một linh kiện để xem số đo của nó.',
    ].filter(Boolean).join(' '),
    see: mode === 'dc'
      ? stores.length
        ? `Đồ thị dưới mạch ghi hiệu điện thế (xanh) và dòng điện (đỏ) của linh kiện đang xem theo thời gian. Mạch cần một lúc mới ổn định.`
        : 'Hạt đỏ chạy theo chiều dòng điện quy ước, nhanh hơn ở nhánh có dòng lớn hơn; hạt nhạt màu đứng yên là chỗ không có dòng. Ở chỗ rẽ nhánh, dòng chia ra rồi nhập lại.'
      : c.parts.some(isDiode)
        ? 'Hạt đỏ chỉ đi qua diode theo một chiều. So đường xanh (điện áp trên linh kiện) với đường đứt xám (điện áp nguồn).'
        : 'Hạt đỏ chạy tới rồi chạy lui vì dòng điện đổi chiều liên tục. Trên đồ thị, điện áp và dòng điện có thể không lên đỉnh cùng lúc.',
    note: [
      'Nối tiếp: dòng qua mọi linh kiện bằng nhau, hiệu điện thế cộng lại. Song song: hiệu điện thế bằng nhau, dòng cộng lại.',
      mode === 'ac' && stores.length ? 'Với dòng xoay chiều, điện áp hiệu dụng trên R, L, C không cộng thẳng mà cộng như vectơ vì chúng lệch pha nhau.' : '',
      has('transformer') ? 'Máy biến áp đổi điện áp theo tỉ số vòng dây và chỉ làm việc với dòng xoay chiều.' : '',
      c.parts.some(isDiode) ? 'Diode chỉ cho dòng đi từ anode (đáy tam giác) sang cathode (vạch chặn); coi như giữ lại 0,7 V, LED giữ lại 2 V.' : '',
      has('capacitor') && mode === 'dc' ? 'Tụ đã nạp đầy không cho dòng một chiều đi qua.' : '',
      has('inductor') && mode === 'dc' ? 'Cuộn cảm chỉ chống lại sự thay đổi của dòng; khi dòng đã ổn định nó như một đoạn dây có điện trở nhỏ.' : '',
      'Dây, ampe kế coi như không có điện trở; vôn kế coi như không cho dòng đi qua.',
    ].filter(Boolean).join(' '),
  };
}

const latexName = (s: string) => s.replace(/[{}]/g, '\\$&').replace(/Đ/g, '\\text{Đ}').replace(/[₀-₉]+/g, (d) => `_{${[...d].map((x) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(x)).join('')}}`);

/** câu hỏi mở đầu theo đúng linh kiện có trong mạch */
function firstQuestion(c: Circuit, arr: string | null): string {
  const has = (...k: Part['kind'][]) => c.parts.some((q) => k.includes(q.kind));
  const mode = modeOf(c);
  if (has('transformer')) return 'Nếu thay nguồn xoay chiều bằng một viên pin, em đoán cuộn thứ cấp còn có điện áp không? Vì sao?';
  if (mode === 'mixed') return 'Che đồ thị lại: em đoán điện áp trên tải có đổi chiều nữa không? Phần nào của nguồn không tới được tải?';
  if (mode === 'ac' && has('capacitor') && has('inductor')) return 'Khi tăng dần tần số, em đoán dòng điện chỉ tăng, chỉ giảm, hay tăng rồi giảm? Vì sao?';
  if (mode === 'ac' && has('capacitor', 'inductor')) return 'Em đoán điện áp và dòng điện có lên đỉnh cùng lúc không? Linh kiện nào làm chúng lệch nhau?';
  if (has('capacitor') && has('inductor')) return 'Sau khi tụ phóng hết điện, em đoán dòng điện dừng ngay hay còn chạy tiếp? Vì sao?';
  if (has('capacitor')) return 'Ngay lúc đóng khóa và rất lâu sau đó, dòng qua tụ khác nhau thế nào? Em đoán trước rồi xem đồ thị.';
  if (has('inductor')) return 'Khi đóng khóa, em đoán dòng điện đạt giá trị cuối ngay lập tức hay từ từ? Cái gì cản nó?';
  if (has('diode', 'led')) return 'Nếu đảo chiều diode, em đoán dòng điện thay đổi thế nào? Dấu hiệu nào trên kí hiệu diode cho em biết?';
  if (has('thermistor', 'ldr')) return 'Khi cảm biến nóng lên hay được chiếu sáng hơn, em đoán dòng điện trong mạch tăng hay giảm? Vì sao?';
  if (has('pot')) return 'Đẩy con chạy về phía M, em đoán phần điện trở có dòng đi qua dài ra hay ngắn lại? Dòng điện đổi theo thế nào?';
  return arr?.includes('∥')
    ? 'Nếu tháo một nhánh song song ra, em đoán dòng mạch chính tăng hay giảm? Thử tăng điện trở nhánh đó lên lớn nhất để kiểm tra.'
    : 'Nếu tăng một điện trở, em đoán dòng điện và hiệu điện thế trên các linh kiện còn lại thay đổi thế nào? Thử rồi giải thích.';
}

export function makeCircuitBlueprint(c: Circuit): SimulationBlueprint {
  const p = Object.fromEntries(slidersOf(c).map((q) => [q.key, q.value]));
  const arr = arrangement(c, Object.fromEntries(c.parts.map((q) => [q.id, {closed: q.kind !== 'spdt'}])));
  const listed = c.parts.map((q) => {
    const v = (k: string) => p[key(q, k)];
    if (q.kind === 'battery') return `${q.name} = ${v('e')} V`;
    if (q.kind === 'terminals') return `U = ${v('e')} V`;
    if (q.kind === 'ac') return `nguồn xoay chiều ${q.name} = ${v('e')} V, ${v('f')} Hz`;
    if (q.kind === 'capacitor') return `tụ ${q.name} = ${v('c')} µF`;
    if (q.kind === 'inductor') return `cuộn cảm ${q.name} = ${v('l')} H`;
    if (q.kind === 'resistor') return `${q.name} = ${v('r')} Ω`;
    return `${NOUN[q.kind] ?? ''} ${q.name}${isLoad(q) ? ` = ${v('r')} Ω` : ''}`.trim();
  });
  return {
    engine: 'PHYSICS',
    templateId: CIRCUIT_ID,
    recognizedLatex: arr ? latexName(arr).replace(/ nt /g, '\\ \\text{nt}\\ ').replace(/ ∥ /g, ' \\parallel ') : '\\text{Mạch điện vẽ tay}',
    ocrAlternatives: [],
    parameters: [],
    // `mo_ta`: chữ cho AI của bảng (ngữ cảnh chỉ gửi giá trị đơn, không gửi `circuit`)
    meta: {preset: 'SCENE_LAB', circuit: c, mo_ta: `Mạch điện: ${listed.join(', ')}${arr ? `; cách mắc ${inWords(arr)}` : ''}`},
    socraticQuestion: firstQuestion(c, arr),
    curriculumLevel: 'THPT_STANDARD',
  };
}
