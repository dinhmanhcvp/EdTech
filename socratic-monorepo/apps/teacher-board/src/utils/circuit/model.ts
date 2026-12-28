/**
 * Từ `Circuit` đọc trên bảng tới số đo: đại lượng chỉnh được của từng linh kiện, trạng thái đang có, cách giải hợp với mạch
 * (một chiều, xoay chiều, có diode). Phần vẽ nằm ở `scene.ts`.
 */
import {viNumber} from '../viNumber';
import type {P, PresetParam} from '../presets/types';
import {f1} from '../presets/sceneKit';
import {HIDE} from '../problem/veil';
import {advance, arrangement, cycle, FORWARD, isDiode, isLoad, isSource, keyOf, phasor, read, rest, seenFrom, solve, type Averages, type Circuit, type Part, type PartKind, type PartState, type Phasor, type Solution, type States} from './netlist';

const OHMS = [10, 20, 30, 15, 5, 40];
const LAMP_OHMS = 12;
export const key = (q: Part, k: string) => `${q.id}_${k}`;
/** số có nghĩa cho số đo: 3 chữ số, dấu phẩy thập phân */
export const num = (v: number) => (Math.abs(v) < 5e-7 ? '0' : viNumber(Number(v.toPrecision(3)), {maximumFractionDigits: 6}).replace('-', '−'));
/** số nhỏ viết theo mili / micrô cho dễ đọc */
const scaled = (v: number, unit: string, from: number) => {
  const a = Math.abs(v);
  if (a < 5e-7) return `0 ${unit}`;
  return a < from ? (a < 1e-3 * from ? `${num(v * 1e6)} µ${unit}` : `${num(v * 1e3)} m${unit}`) : `${num(v)} ${unit}`;
};
export const amp = (v: number) => scaled(v, 'A', 0.1);
export const volt = (v: number) => (Math.abs(v) < 1e-3 ? '0 V' : `${num(v)} V`);
export const watt = (v: number) => (Math.abs(v) < 5e-7 ? '0 W' : scaled(v, 'W', 0.1));

/** nhiệt điện trở NTC: điện trở ở 25 °C là R₀, giảm khi nóng lên */
const ntc = (r0: number, celsius: number) => r0 * Math.exp(3500 * (1 / (celsius + 273.15) - 1 / 298.15));
/** quang điện trở: R₀ ở 100 lux, giảm khi sáng lên */
const photo = (r0: number, lux: number) => r0 * (100 / lux) ** 0.7;

export const slidersOf = (c: Circuit): PresetParam[] => {
  let n = 0;
  const leds = c.parts.filter((q) => q.kind === 'led');
  const way = leds.length ? wiringOf(c) : null;
  // điện trở hạn dòng của LED: cái nằm cùng nhánh với nó; nhánh LED không có điện trở nào thì là cái ở đường chung
  const guards = new Set(leds.flatMap((d) => {
    const on = c.parts.filter((q) => q.kind === 'resistor' && way!.behind(q).includes(d));
    const same = on.filter((q) => way!.behind(d).includes(q));
    return (same.length ? same : on).map((q) => q.id);
  }));
  const all = c.parts.flatMap((q): PresetParam[] => {
    const when: [string, string[]] = ['sel', [q.id]];
    /** giá trị ghi trên bảng luôn đặt được: nới thang và bước cho vừa nó */
    const one = (k: string, label: string, unit: string, min: number, max: number, step: number, value: number): PresetParam => {
      const fits = Math.abs(value / step - Math.round(value / step)) < 1e-6;
      return {key: key(q, k), label, unit, min: Math.min(min, value), max: Math.max(max, value * 2), step: fits ? step : value < 0.1 ? 0.001 : 0.01, value, when};
    };
    switch (q.kind) {
      case 'battery':
        return [one('e', `Suất điện động ${q.name}`, 'V', 0.5, 24, 0.5, q.value ?? 12), one('r', `Điện trở trong của ${q.name}`, 'Ω', 0, 10, 0.1, q.r ?? 0)];
      case 'terminals':
        return [one('e', `Hiệu điện thế U giữa ${c.ends?.[0] ?? 'A'} và ${c.ends?.[1] ?? 'B'}`, 'V', 0.5, 36, 0.5, q.value ?? 12)];
      case 'ac':
        return [one('e', `Điện áp hiệu dụng ${q.name}`, 'V', 1, 240, 1, q.value ?? 12), one('f', `Tần số của ${q.name}`, 'Hz', 10, 200, 1, q.f ?? 50)];
      case 'resistor':
        return [one('r', q.name, 'Ω', 1, guards.has(q.id) ? 2000 : 100, 1, q.value ?? (guards.has(q.id) ? 470 : OHMS[n++ % OHMS.length]))];
      case 'rheostat':
        return [one('r', `Biến trở ${q.name}`, 'Ω', 0, 100, 1, q.value ?? 20)];
      case 'pot':
        return [one('x', `Con chạy của ${q.name}, tính từ đầu M`, '%', 0, 100, 1, 50), one('r', `Điện trở toàn phần của ${q.name}`, 'Ω', 1, 200, 1, q.value ?? 40)];
      case 'thermistor':
        return [one('t', `Nhiệt độ của điện trở nhiệt ${q.name}`, '°C', 0, 120, 1, 25), one('r', `${q.name} ở 25 °C`, 'Ω', 1, 200, 1, q.value ?? 50)];
      case 'ldr':
        return [one('x', `Độ rọi sáng vào điện trở quang ${q.name}`, 'lux', 10, 1000, 10, 100), one('r', `${q.name} ở 100 lux`, 'Ω', 1, 500, 1, q.value ?? 50)];
      case 'lamp':
        return [one('r', `Điện trở đèn ${q.name}`, 'Ω', 1, 100, 1, q.value ?? LAMP_OHMS)];
      case 'motor':
        return [one('r', `Điện trở động cơ ${q.name}`, 'Ω', 1, 100, 1, q.value ?? 15)];
      case 'fuse':
        return [one('i', `Dòng định mức của cầu chì ${q.name}`, 'A', 0.1, 20, 0.1, q.value ?? 3)];
      case 'capacitor':
        return [one('c', `Điện dung ${q.name}`, 'µF', 1, 1000, 1, q.value ?? 100)];
      case 'inductor':
        return [one('l', `Độ tự cảm của cuộn ${q.name}`, 'H', 0.01, 2, 0.01, q.value ?? 0.5), one('r', `Điện trở thuần của cuộn ${q.name}`, 'Ω', 0, 50, 0.5, q.r ?? 1)];
      case 'transformer':
        return [one('n', 'Tỉ số vòng dây N₂ : N₁', '', 0.05, 5, 0.05, q.value ?? 0.5)];
      default:
        return [];
    }
  });
  // cầu chì chưa ghi số: chọn cỡ có sẵn lớn hơn dòng lúc mọi khóa đóng, để mạch chạy được ngay khi mở ra
  for (const q of c.parts) {
    if (q.kind !== 'fuse' || q.value) continue;
    const st = statesOf(c, Object.fromEntries([...all.map((x) => [x.key, x.value]), ...c.parts.map((x) => [key(x, 'k'), x.kind === 'spdt' ? 0 : 1])]));
    const i = Math.abs(modeOf(c) === 'ac' ? phasor(c, st, hertz(c, st)).i[q.id] : solve(c, st).i[q.id]);
    all.find((x) => x.key === key(q, 'i'))!.value = [1, 2, 3, 5, 10, 16, 20].find((v) => v >= 1.2 * i) ?? 3;
  }
  return all;
};
/** đại lượng chính của một linh kiện (thanh kéo cạnh nó, vật cầm trên bảng); mạch xoay chiều cộng hưởng được thì nguồn đổi tần số */
export const mainKeyOf = (c: Circuit, sliders: PresetParam[]) => {
  const resonant = modeOf(c) === 'ac' && c.parts.some((q) => q.kind === 'capacitor' || q.kind === 'inductor');
  return (q: Part): string | undefined => (q.kind === 'pot' ? key(q, 'x') : q.kind === 'ac' && resonant ? key(q, 'f') : sliders.find((s) => s.when?.[1][0] === q.id)?.key);
};
/** tần số chung của mạch xoay chiều */
export const hertz = (c: Circuit, st: States) => c.parts.map((q) => st[q.id].f).find((v) => v) ?? 50;

/** điện trở đang có của một linh kiện (Ω) */
export const ohmsOf = (q: Part, p: P): number => (q.kind === 'thermistor' ? ntc(p[key(q, 'r')], p[key(q, 't')] ?? 25) : q.kind === 'ldr' ? photo(p[key(q, 'r')], p[key(q, 'x')] ?? 100) : p[key(q, 'r')]);

export const statesOf = (c: Circuit, p: P): States => {
  const f = p[key(c.parts.find((q) => q.kind === 'ac') ?? c.parts[0], 'f')];
  return Object.fromEntries(
    c.parts.map((q): [string, PartState] => {
      const v = (k: string) => p[key(q, k)];
      const s: PartState = {e: v('e'), r: ohmsOf(q, p), closed: q.kind === 'switch' || q.kind === 'spdt' ? v('k') === 1 : true};
      if (q.kind === 'pot') s.x = v('x') / 100;
      if (q.kind === 'capacitor') s.c = v('c') * 1e-6;
      if (q.kind === 'inductor') s.l = v('l');
      if (q.kind === 'transformer') s.n = v('n');
      if (q.kind === 'ac') s.f = f; // nhiều nguồn xoay chiều: coi như cùng tần số
      return [q.id, s];
    }),
  );
};

/** "R₁ nt (R₂ ∥ R₃)" → lời đọc được cho cả màn hình lẫn giọng đọc */
export const inWords = (s: string) => s.replace(/ nt /g, ' nối tiếp ').replace(/ ∥ /g, ' song song ');

/** dc: một chiều; ac: xoay chiều hình sin; mixed: xoay chiều có diode (chỉnh lưu) hay có thêm nguồn một chiều */
export type Mode = 'dc' | 'ac' | 'mixed';
export const modeOf = (c: Circuit): Mode => {
  const ac = c.parts.some((q) => q.kind === 'ac');
  return !ac ? 'dc' : c.parts.some((q) => isDiode(q) || q.kind === 'battery' || q.kind === 'terminals') ? 'mixed' : 'ac';
};

export interface CircuitState {
  mode: Mode;
  /** một chiều: khi đã ổn định; xoay chiều: giá trị hiệu dụng */
  sol: Pick<Solution, 'i' | 'u' | 'i2' | 'u2'>;
  st: States;
  ph: Phasor | null;
  avg: Averages | null;
  /** nguồn duy nhất (nhiều nguồn: null, chỉ xem số đo từng linh kiện) */
  src: Part | null;
  /** dòng mạch chính và hiệu điện thế hai cực nguồn */
  I: number;
  U: number;
  arr: string | null;
  short: boolean;
  /** tụ nằm trong nhánh chính: đã nạp đầy nên không có dòng */
  blocked: boolean;
  /** tụ đang bị khóa cô lập: giữ nguyên điện tích đang có */
  idle: Set<string>;
  /** cầu chì đã đứt, đèn hay LED đã cháy vì quá mức chịu được: chỗ đó thành hở */
  blown: Part[];
  flows: boolean;
  status: string;
  /** phân tích cách nối, dùng chung cho mọi trạng thái của mạch */
  wiring: Wiring;
  /** hằng số thời gian (s) của mạch một chiều có tụ hay cuộn cảm; null: không có gì phải chờ */
  tau: number | null;
  /** chu kì dao động riêng 2π√(LC) khi có cả tụ và cuộn cảm */
  osc: number | null;
}

/** tên gọi đứng trước kí hiệu khi nói: "khóa K", "đèn Đ₁" */
export const NOUN: Partial<Record<Part['kind'], string>> = {
  switch: 'khóa', spdt: 'khóa hai vị trí', ammeter: 'ampe kế', voltmeter: 'vôn kế', galvanometer: 'điện kế', lamp: 'đèn', motor: 'động cơ', diode: 'diode', led: 'đèn', fuse: 'cầu chì',
  thermistor: 'điện trở nhiệt', ldr: 'điện trở quang', pot: 'biến trở con chạy', rheostat: 'biến trở', transformer: 'máy biến áp', capacitor: 'tụ', inductor: 'cuộn cảm', battery: 'nguồn', terminals: 'nguồn', ac: 'nguồn xoay chiều',
};
export const called = (q: Part) => (NOUN[q.kind] ? `${NOUN[q.kind]} ${q.name}` : q.name);
const Called = (q: Part) => ((s) => s[0].toUpperCase() + s.slice(1))(called(q));

/** đèn cháy khi công suất gấp hai lần số ghi, LED cháy khi dòng quá 0,1 A */
const LAMP_BURN = 2;
const LED_BURN = 0.1;

const names = (qs: Part[]) => qs.map((q) => q.name).sort((a, b) => a.localeCompare(b, 'vi')).join(', ');

/**
 * Cách nối của mạch, không phụ thuộc số liệu: mọi khóa đóng, tụ, cuộn cảm, diode, đèn… đều thay bằng các điện trở khác nhau
 * nên dòng chỉ bằng 0 vì cách mắc chứ không vì trùng số. `sub`: thay riêng một linh kiện bằng chỗ hở hay bằng điện trở.
 */
export function wiringOf(c: Circuit) {
  const memo = new Map<string, Solution>();
  const flow = (id = '', as: 'open' | 'load' = 'open'): Solution => {
    const hit = memo.get(id + as);
    if (hit) return hit;
    const st: States = {};
    const parts = c.parts.flatMap((q, n): Part[] => {
      const as1 = (kind: Part['kind'], a = q.a, b = q.b, s: PartState = {r: 7 + 4.37 * n + 0.13 * n * n, closed: true}, x = ''): Part => ((st[q.id + x] = s), {id: q.id + x, kind, name: '', a, b});
      if (q.id === id) return as === 'open' ? [as1('switch', q.a, q.b, {closed: false})] : [as1('resistor')];
      if (isSource(q)) return [as1('battery', q.a, q.b, {e: 12 + 5 * n, r: 0.01})];
      if (q.kind === 'voltmeter') return [as1('voltmeter')];
      if (['switch', 'ammeter', 'galvanometer', 'fuse'].includes(q.kind)) return [as1('ammeter')];
      if (q.kind === 'spdt') return [as1('ammeter'), as1('ammeter', q.a, q.c, {}, '#2')];
      if (q.kind === 'pot' && q.c) return [as1('resistor', q.a, q.c), as1('resistor', q.c, q.b, {r: 5.1 + 2.9 * n}, '#2')];
      // cuộn thứ cấp là nguồn của phần mạch bên kia
      if (q.kind === 'transformer') return [as1('resistor'), as1('battery', q.c, q.d, {e: 9, r: 0.01}, '#2')];
      return [as1('resistor')];
    });
    const sol = solve({parts, wires: c.wires}, st);
    memo.set(id + as, sol);
    return sol;
  };
  const runs = (s: Solution, q: Part) => Math.abs(s.i[q.id]) > 1e-4;
  const loads = c.parts.filter((q) => isLoad(q) || isDiode(q) || q.kind === 'capacitor' || q.kind === 'inductor');
  const starved = c.parts.filter((q) => q.kind === 'voltmeter').map((q) => ({q, of: loads.filter((x) => !runs(flow(), x) && runs(flow(q.id, 'load'), x))})).filter((x) => x.of.length);
  const robbed = c.parts.filter((q) => q.kind === 'ammeter' || q.kind === 'galvanometer').map((q) => ({q, of: loads.filter((x) => !runs(flow(), x) && runs(flow(q.id), x))})).filter((x) => x.of.length);
  return {
    flow,
    /** linh kiện có nằm trên một vòng kín có nguồn hay không */
    lives: (q: Part) => runs(flow(), q),
    /** những tải ngừng khi chỗ này hở (khóa mở, cầu chì đứt, diode chặn) */
    behind: (q: Part) => loads.filter((x) => x !== q && runs(flow(), x) && !runs(flow(q.id), x)),
    /** vôn kế mắc nối tiếp, cùng những linh kiện vì thế mà mất dòng */
    starved,
    /** ampe kế, điện kế mắc song song: những linh kiện bị nó nối tắt */
    robbed,
    /** ampe kế, điện kế nối thẳng hai cực nguồn */
    shorting: c.parts.filter((q) => (q.kind === 'ammeter' || q.kind === 'galvanometer') && c.parts.some((x) => isSource(x) && Math.abs(flow().i[x.id]) > 200 && Math.abs(flow(q.id).i[x.id]) < 200)),
    /** ampe kế, điện kế nằm ở nhánh giữa của mạch cầu: bỏ nó đi mọi tải vẫn có dòng, mà nó vẫn có dòng khi cầu chưa cân bằng */
    middle: c.parts.filter((q) => (q.kind === 'ammeter' || q.kind === 'galvanometer') && runs(flow(), q) && loads.length > 3 && loads.every((x) => runs(flow(), x) === runs(flow(q.id), x)) && loads.filter((x) => Math.abs(flow().i[x.id] - flow(q.id).i[x.id]) > 1e-3).length > 3),
  };
}
export type Wiring = ReturnType<typeof wiringOf>;

/** mạch có nhiều tụ, cuộn cảm: thời gian (s) để đi được 63% quãng đường từ lúc chưa có gì tới lúc ổn định; bước dài dần nên tính nhanh */
function settling(c: Circuit, st: States, end: Pick<Solution, 'i' | 'u'>): number | null {
  const stores = c.parts.filter((q) => q.kind === 'capacitor' || q.kind === 'inductor').map((q) => ({q, to: (q.kind === 'capacitor' ? end.u : end.i)[q.id]})).filter((x) => Math.abs(x.to) > 1e-3);
  if (!stores.length) return null;
  let m = rest(c);
  for (let dt = 2e-6; m.t < 500; dt *= 1.25) {
    m = advance(c, st, m, dt, dt);
    const now = read(c, m);
    if (stores.every(({q, to}) => Math.abs(to - (q.kind === 'capacitor' ? now.u : now.i)[q.id]) < Math.abs(to) / Math.E)) return m.t;
  }
  return null;
}

export function circuitModel(c: Circuit) {
  const mode = modeOf(c);
  const srcs = c.parts.filter(isSource);
  const src = srcs.length === 1 ? srcs[0] : null;
  const wiring = wiringOf(c);
  const run = (st: States) => {
    const f = hertz(c, st);
    if (mode === 'ac') {
      const ph = phasor(c, st, f);
      return {sol: ph as CircuitState['sol'], ph, avg: null};
    }
    if (mode === 'mixed') {
      const avg = cycle(c, st, f);
      return {sol: {i: avg.i, u: avg.u, i2: {}, u2: {}} as CircuitState['sol'], ph: null, avg};
    }
    return {sol: solve(c, st) as CircuitState['sol'], ph: null, avg: null};
  };
  let last: {p: string; v: CircuitState} | null = null;
  return (p: P): CircuitState => {
    const id = JSON.stringify(p);
    if (last?.p === id) return last.v;
    const st = statesOf(c, p);
    let now = run(st);
    // cầu chì, đèn có số ghi, LED: cái quá mức nhiều nhất hỏng trước (cầu chì sinh ra để đứt trước mọi thứ), rồi tính lại
    const blown: Part[] = [];
    for (;;) {
      const load = (q: Part) => {
        const i = Math.abs(now.sol.i[q.id]);
        if (q.kind === 'fuse') return i / p[key(q, 'i')];
        if (q.kind === 'led') return i / LED_BURN;
        return q.kind === 'lamp' && q.rated ? (now.ph?.p[q.id] ?? now.avg?.p[q.id] ?? i * Math.abs(now.sol.u[q.id])) / (LAMP_BURN * q.rated.p) : 0;
      };
      const over = c.parts.filter((q) => !blown.includes(q)).map((q) => ({q, k: load(q)})).filter(({k}) => k > 1.0001)
        .sort((a, b) => Number(b.q.kind === 'fuse') - Number(a.q.kind === 'fuse') || b.k - a.k)[0];
      if (!over) break;
      blown.push(over.q);
      st[over.q.id].closed = false;
      now = run(st);
    }
    const {sol} = now;
    const I = src ? (mode === 'dc' ? -sol.i[src.id] : sol.i[src.id]) : 0;
    const U = src ? sol.u[src.id] : 0;
    // cộng hưởng nối tiếp không điện trở: dòng khổng lồ đi qua cả cuộn cảm lẫn tụ, không phải dây nối tắt
    const huge = (kind: PartKind) => c.parts.some((q) => q.kind === kind && Math.abs(sol.i[q.id]) > 200);
    const ringing = mode === 'ac' && huge('inductor') && huge('capacitor');
    const short = !ringing && srcs.some((q) => Math.abs(sol.i[q.id]) > 200 || (Math.abs(sol.i[q.id]) > 1e-3 && Math.abs(sol.u[q.id]) < 0.02 * p[key(q, 'e')]));
    const flows = c.parts.some((q) => !isSource(q) && Math.abs(sol.i[q.id]) > 1e-6) || (mode === 'dc' && (sol as Solution).wire.flat().some((i) => i !== 0));
    // tụ nối tiếp với tụ khác cũng nhìn ra điện trở vô cùng lớn, nhưng vẫn được nguồn nạp nên có hiệu điện thế
    const idle = new Set(mode === 'dc' ? c.parts.filter((q) => q.kind === 'capacitor' && Math.abs(sol.u[q.id]) < 1e-3 && seenFrom(c, st, q.id) > 1e6).map((q) => q.id) : []);
    const blocked = mode === 'dc' && !flows && c.parts.some((q) => q.kind === 'capacitor' && !idle.has(q.id) && Math.abs(sol.u[q.id]) > 0.1);
    const off = c.parts.filter((q) => q.kind === 'switch' && !st[q.id].closed);
    const stuck = c.parts.filter((q) => isDiode(q) && mode === 'dc' && !blown.includes(q) && Math.abs(sol.i[q.id]) < 1e-6);
    const reverse = stuck.filter((q) => sol.u[q.id] < -0.05);
    const weak = stuck.filter((q) => sol.u[q.id] > 0.05);
    const zero = c.parts.filter((q) => (q.kind === 'rheostat' || q.kind === 'pot') && (p[key(q, 'r')] < 0.5 || p[key(q, 'x')] === 0 || p[key(q, 'x')] === 100));
    const iron = c.parts.find((q) => q.kind === 'transformer');
    const two = c.parts.filter((q) => q.kind === 'spdt');
    const why = (q: Part) => (q.kind === 'fuse' ? `${Called(q)} đã đứt vì dòng vượt quá mức ghi trên cầu chì` : q.kind === 'led' ? `${Called(q)} đã cháy vì dòng quá lớn: cần một điện trở mắc nối tiếp để hạn dòng` : `${Called(q)} đã cháy vì công suất quá hai lần số ghi trên đèn`);
    const status = !srcs.length
      ? 'Mạch chưa có nguồn: vẽ thêm nguồn điện thì mới có dòng điện'
      : blown.length
        ? why(blown[0])
        : ringing
          ? 'Cộng hưởng: tổng trở gần bằng 0, dòng rất lớn'
          : short
          ? `ĐOẢN MẠCH: ${wiring.shorting.length ? `${called(wiring.shorting[0])} mắc thẳng vào hai cực nguồn` : zero.length ? `${names(zero)} đang ở 0 Ω nên hai cực nguồn như bị nối tắt` : 'hai cực nguồn nối tắt bằng dây dẫn'}, ${srcs.every((q) => p[key(q, 'r')] > 0) ? 'dòng chỉ còn bị điện trở trong cản lại' : 'dòng rất lớn, có thể cháy nguồn'}`
          : wiring.starved.length
            ? `Vôn kế ${names(wiring.starved.map((x) => x.q))} mắc nối tiếp nên gần như chặn hết dòng qua ${names(wiring.starved[0].of)}. Vôn kế phải mắc song song`
            : wiring.robbed.length
              ? `${Called(wiring.robbed[0].q)} mắc song song nên dòng đi tắt qua nó, bỏ qua ${names(wiring.robbed[0].of)}. Ampe kế phải mắc nối tiếp`
              : flows
                ? mode === 'dc' && iron ? 'Dòng không đổi: cuộn thứ cấp không có điện áp, cuộn sơ cấp dễ nóng cháy' : ''
                : off.length
                  ? `${names(off)} đang mở nên không có dòng điện. Chạm vào ${off.length > 1 ? 'khóa' : off[0].name} để đóng`
                  : blocked
                    ? 'Tụ đã nạp đầy: không cho dòng điện một chiều đi qua'
                    : reverse.length
                      ? `${names(reverse)} mắc ngược chiều nên chặn dòng điện`
                      : weak.length
                        ? `Hiệu điện thế chưa đủ mở ${names(weak)}: cần khoảng ${num(FORWARD[weak[0].kind as 'diode' | 'led'])} V`
                        : srcs.length > 1 && c.parts.some((q) => isLoad(q) && wiring.lives(q)) ? 'Các nguồn mắc xung đối và bằng nhau nên không có dòng điện' : two.length ? `${names(two)} chưa khép kín được mạch nên không có dòng điện. Chạm ${two.length > 1 ? 'một khóa' : names(two)} để gạt` : 'Mạch hở: không có dòng điện';
    const store = c.parts.filter((q) => q.kind === 'capacitor' || q.kind === 'inductor');
    let tau: number | null = null;
    let osc: number | null = null;
    if (mode === 'dc' && store.length) {
      // tụ đang bị cô lập có điện trở nhìn vào vô cùng lớn: không phải thời gian nạp của mạch
      const all = store.map((q) => (q.kind === 'capacitor' ? (idle.has(q.id) ? 0 : seenFrom(c, st, q.id) * st[q.id].c!) : st[q.id].l! / seenFrom(c, st, q.id))).filter((v) => Number.isFinite(v) && v > 1e-7);
      tau = store.length === 1 ? all[0] ?? null : all.length ? settling(c, st, sol) : null;
      const [C, L] = [store.find((q) => q.kind === 'capacitor'), store.find((q) => q.kind === 'inductor')];
      if (C && L) osc = 2 * Math.PI * Math.sqrt(st[L.id].l! * st[C.id].c!);
    }
    last = {p: id, v: {mode, ...now, st, src, I, U, arr: arrangement(c, st, (q) => mode !== 'dc' || Math.abs(sol.i[q.id]) > 1e-6), short, blocked, idle, blown, flows, status, tau, osc, wiring}};
    return last.v;
  };
}

/** công suất tiêu thụ (W); xoay chiều là trung bình một chu kì */
export const powerOf = (m: CircuitState, q: Part): number => (m.ph ? m.ph.p[q.id] : m.avg ? m.avg.p[q.id] : q.kind === 'pot' && m.sol.i2[q.id] ? m.sol.i2[q.id].reduce((a, i, k) => a + Math.abs(i * m.sol.u2[q.id][k]), 0) : Math.abs(m.sol.i[q.id] * m.sol.u[q.id]));
/** độ sáng của đèn: 0 tắt, khoảng 1 là sáng bình thường. `now`: số tức thời của mạch một chiều */
export const glowOf = (q: Part, m: CircuitState, now: Pick<Solution, 'i' | 'u'> | null): number => {
  if (m.blown.includes(q)) return 0;
  const w = now ? Math.abs(now.i[q.id] * now.u[q.id]) : powerOf(m, q);
  return q.rated ? Math.min(1.3, w / q.rated.p) : 1 - Math.exp(-w / 2.5);
};

/** mạch một chiều có tụ, cuộn cảm đang ở giai đoạn nào; null: đã ổn định */
export interface Stage {
  kind: 'swing' | 'charge' | 'discharge' | 'rise' | 'fall' | 'empty';
  q: Part;
  say: string;
}
export function stageOf(c: Circuit, st: CircuitState, now: Solution, scale: number): Stage | null {
  const stores = c.parts.filter((q) => q.kind === 'capacitor' || q.kind === 'inductor');
  if (st.mode !== 'dc' || !stores.length || (st.status && st.flows)) return null;
  const cap = stores.find((q) => q.kind === 'capacitor');
  const swing = stores.find((q) => q.kind === 'capacitor' && Math.abs(st.sol.u[q.id]) < 0.01);
  if (st.osc && swing && !st.flows && stores.some((q) => Math.abs(now.i[q.id]) > 0.02 * scale)) return {kind: 'swing', q: swing, say: `Mạch dao động: năng lượng chuyển qua lại giữa tụ ${swing.name} và cuộn cảm`};
  for (const q of stores) {
    const [i, u, end] = [now.i[q.id], now.u[q.id], st.sol.i[q.id]];
    if (q.kind === 'capacitor' && Math.abs(i) > 0.02 * scale)
      return i * u >= 0 ? {kind: 'charge', q, say: `Tụ ${q.name} đang nạp điện: hiệu điện thế tăng dần, dòng giảm dần`} : {kind: 'discharge', q, say: `Tụ ${q.name} đang phóng điện: hiệu điện thế và dòng giảm dần`};
    if (q.kind === 'inductor' && Math.abs(end - i) > 0.03 * Math.max(Math.abs(end), scale))
      return Math.abs(end) > Math.abs(i) ? {kind: 'rise', q, say: `Cuộn cảm ${q.name} chống lại sự tăng của dòng điện: dòng lên từ từ`} : {kind: 'fall', q, say: `Cuộn cảm ${q.name} chống lại sự giảm của dòng điện: dòng tắt dần`};
  }
  const two = c.parts.find((q) => q.kind === 'spdt');
  if (!st.flows && two && cap && Math.abs(now.u[cap.id]) < 0.01) return {kind: 'empty', q: cap, say: `Tụ ${cap.name} chưa có điện: gạt ${two.name} sang chốt kia để nạp trước`};
  return null;
}
const ratedNote = (q: Part, w: number): string => (!q.rated || w < 1e-3 ? '' : w > 1.15 * q.rated.p ? ' (sáng quá mức, dễ cháy)' : w > 0.9 * q.rated.p ? ' (sáng bình thường)' : ' (sáng yếu)');

/** cách mắc viết thành lời; mạch cầu thì nói rõ là mạch cầu */
export function wayOf(c: Circuit, m: CircuitState): string {
  if (m.arr) {
    const way = / (nt|∥) /.test(m.arr) ? inWords(m.arr) : `chỉ có ${m.arr}`;
    const mid = m.wiring.middle;
    return mid.length ? `mạch cầu, ${called(mid[0])} ở nhánh giữa; coi ${called(mid[0])} như dây nối thì ${way}` : way;
  }
  if (!m.src || m.I === 0) return m.blocked ? 'tụ chặn dòng một chiều' : 'mạch hở';
  return c.parts.some((q) => isLoad(q) && Math.abs(m.sol.i[q.id]) > 1e-6) && !m.short && m.mode !== 'mixed' && !c.parts.some((q) => q.kind === 'transformer') ? 'mạch cầu, mạng nhiều nút: không gộp được thành nối tiếp và song song' : '–';
}

/** thang đo nhỏ nhất chứa được số cần đo, theo các cỡ hay gặp */
export const rangeFor = (v: number): number => {
  if (!(v > 1e-9)) return 1e-3;
  const k = 10 ** Math.floor(Math.log10(v) + 1e-9);
  return k * [1, 1.5, 2, 3, 5, 10].find((x) => x * k >= v * (1 - 1e-9))!;
};

/**
 * Số đo đầy đủ của linh kiện đang xem, một dòng dưới hình. `now`: số tức thời của mạch một chiều có tụ, cuộn cảm; `full`: thang của đồng hồ.
 */
export const unsaid = (q: Part, i: number, u: number, text: string): string =>
  q.ask && Math.abs(q.kind === 'voltmeter' ? u : i) < 1e-4 ? text.replace(/(?<![\d,])0(?= [mµ]?[AVW](?![a-zA-Z]))/g, '?') : text;
export function detailOf(c: Circuit, q: Part, m: CircuitState, p: P, now: Pick<Solution, 'i' | 'u'>, full: number): string {
  const v = (k: string) => p[key(q, k)];
  const dc = m.mode === 'dc';
  const [i, u] = dc ? [now.i[q.id], now.u[q.id]] : [m.sol.i[q.id], m.sol.u[q.id]];
  const iu = unsaid(q, i, u, `I = ${amp(Math.abs(i))}; U = ${volt(Math.abs(u))}`);
  const w = dc && q.kind !== 'pot' ? Math.abs(i * u) : powerOf(m, q);
  if (m.blown.includes(q)) return `${q.name}: ${q.kind === 'fuse' ? 'đã đứt' : 'đã cháy'}, chỗ này thành hở nên I = 0`;
  switch (q.kind) {
    case 'pot':
      return `${q.name}: MC = ${num((v('r') * v('x')) / 100)} Ω, CN = ${num(v('r') * (1 - v('x') / 100))} Ω; P = ${watt(w)}`;
    case 'thermistor':
      return `${q.name}: ${num(v('t'))} °C, R = ${num(m.st[q.id].r!)} Ω; ${iu}`;
    case 'ldr':
      return `${q.name}: ${num(v('x'))} lux, R = ${num(m.st[q.id].r!)} Ω; ${iu}`;
    case 'battery':
    case 'terminals':
      if (Math.abs(i) > 200) return `${q.name}: dòng qua nguồn rất lớn, hai cực gần như 0 V`;
      return `${q.name}: ${i > 0 ? 'đang được nạp, ' : ''}I = ${amp(Math.abs(i))}; U hai cực = ${volt(u)}; P = ${watt(Math.abs(i * u))}`;
    case 'ac':
      return `${q.name}: ${num(m.st[q.id].f!)} Hz; ${iu}${m.ph && m.src && m.I > 1e-6 ? `; cosφ = ${num(Math.cos((phase(m, q) * Math.PI) / 180))}` : ''}`;
    case 'ammeter':
    case 'galvanometer':
      return Math.abs(i) > 200 ? `${q.name}: quá tải` : `${unsaid(q, i, u, `${q.name} chỉ ${amp(Math.abs(i))}`)}, thang đo tới ${amp(full)}`;
    case 'voltmeter':
      return `${unsaid(q, i, u, `${q.name} chỉ ${volt(Math.abs(u))}`)}, thang đo tới ${volt(full)}`;
    case 'fuse':
      return `${q.name}: I = ${amp(Math.abs(i))}, chịu được tới ${amp(v('i'))}`;
    case 'capacitor':
      return dc ? `${q.name}: U = ${volt(Math.abs(u))}; q = ${num(Math.abs(u) * v('c'))} µC; I = ${amp(Math.abs(i))}` : `${q.name}: ${iu}${m.ph ? `; dung kháng ${num(1e6 / (2 * Math.PI * hertz(c, m.st) * v('c')))} Ω` : ''}`;
    case 'inductor':
      return dc ? `${q.name}: ${iu}; W = ${scaled(0.5 * v('l') * i * i, 'J', 0.1)}` : `${q.name}: ${iu}${m.ph ? `; cảm kháng ${num(2 * Math.PI * hertz(c, m.st) * v('l'))} Ω` : ''}`;
    case 'transformer':
      return m.sol.i2[q.id] && m.mode === 'ac' ? `${q.name}: U₁ = ${volt(m.sol.u2[q.id][0])}, I₁ = ${amp(m.sol.i2[q.id][0])}; U₂ = ${volt(m.sol.u2[q.id][1])}, I₂ = ${amp(m.sol.i2[q.id][1])}` : `${q.name}: U₁ = ${volt(Math.abs(u))}`;
    case 'diode':
    case 'led':
      return m.avg ? `${q.name}: dòng trung bình ${amp(m.avg.mi[q.id])}, chỉ theo một chiều` : `${q.name}: ${i > 1e-6 ? 'dẫn' : 'chặn'}, ${iu}`;
    default:
      return `${q.name}: ${iu}; ${unsaid(q, i, u, `P = ${watt(w)}`)}${ratedNote(q, w)}`;
  }
}

/** mọi linh kiện nằm trên một vòng duy nhất: dòng như nhau ở mọi chỗ */
export const isSeries = (c: Circuit, arr: string | null) => !!arr && !arr.includes('∥') && !c.parts.some((q) => q.kind === 'pot');

type Row = {label: string; value: (p: P) => string};

/** các dòng số đo theo đúng linh kiện có trong hình */
export function readoutsOf(c: Circuit, model: (p: P) => CircuitState): Row[] {
  const byName = [...c.parts].sort((p, q) => p.name.localeCompare(q.name, 'vi'));
  const of = (...k: Part['kind'][]) => byName.filter((q) => k.includes(q.kind));
  const srcs = c.parts.filter(isSource);
  const mode = modeOf(c);
  /** mạch một chiều có tụ, cuộn cảm: các dòng này là số khi đã ổn định, số lúc này nằm ngay trên hình */
  const calm = mode === 'dc' && c.parts.some((q) => q.kind === 'capacitor' || q.kind === 'inductor') ? ' khi đã ổn định' : '';
  const rows: Row[] = [];
  const iu = (p: P, q: Part): [number, number] => {
    const {sol} = model(p);
    return [Math.abs(sol.i[q.id]), Math.abs(sol.u[q.id])];
  };
  const one = srcs.length === 1 ? srcs[0] : null;
  /** số đo riêng của một linh kiện chỉ hiện khi đang xem linh kiện đó, để bảng số không dài quá mô hình */
  const many = c.parts.filter((q) => q.kind !== 'switch' && q.kind !== 'spdt').length > 1;
  const own = (q: Part): {when?: [string, string[]]} => (many ? {when: ['sel', [q.id]]} : {});

  if (mode === 'dc') {
    // từ hai nguồn trở lên không có "mạch chính": đọc riêng từng nguồn
    if (srcs.length > 1)
      rows.push(
        ...srcs.map((q) => ({
          label: `${q.name}: dòng qua nguồn, hiệu điện thế hai cực`,
          value: (p: P) => {
            const st = model(p);
            const i = -st.sol.i[q.id];
            if (st.short && !(p[key(q, 'r')] > 0) && Math.abs(i) > 200) return 'rất lớn; ≈ 0 V';
            return `${amp(Math.abs(i))}${Math.abs(i) < 5e-4 ? '' : i > 0 ? ' (đang phát điện)' : ' (đang được nạp)'}; ${volt(st.sol.u[q.id])}`;
          },
        })),
      );
    else
      rows.push(
        {label: 'Cách mắc', value: (p) => wayOf(c, model(p))},
        {label: 'Điện trở tương đương mạch ngoài', value: (p) => {
          const st = model(p);
          if (st.I > 0 && c.parts.some((q) => isDiode(q) && st.sol.i[q.id] > 1e-6)) return 'không xác định (có diode, dòng không tỉ lệ với hiệu điện thế)';
          return st.src && st.I > 0 ? `${st.short ? '≈ 0' : num(st.U / st.I)} Ω` : '–';
        }},
        {label: `Dòng mạch chính${calm}`, value: (p) => {
          const st = model(p);
          return st.short && !(one && p[key(one, 'r')] > 0) ? 'rất lớn' : amp(Math.abs(st.I));
        }},
        ...(one?.kind === 'battery' ? [{label: 'Hiệu điện thế hai cực nguồn', value: (p: P) => volt(model(p).U)}] : []),
      );
  } else if (one) {
    const sine = mode === 'ac';
    if (sine && !of('transformer').length) rows.push({label: 'Cách mắc', value: (p) => wayOf(c, model(p))});
    rows.push({label: 'Dòng điện hiệu dụng của mạch chính', value: (p) => amp(model(p).I)});
    if (sine) {
      rows.push(
        {label: 'Tổng trở của mạch', value: (p) => ((m) => (m.I > 1e-6 ? `${num(m.U / m.I)} Ω` : '–'))(model(p))},
        {label: 'Độ lệch pha giữa điện áp và dòng điện', value: (p) => ((m) => {
          if (!(m.I > 1e-6)) return '–';
          const d = phase(m, one);
          return Math.abs(d) < 0.5 ? `0° ${HIDE}(cùng pha)` : `${f1(Math.abs(d), 1)}° ${HIDE}(điện áp ${d > 0 ? 'sớm' : 'trễ'} pha hơn dòng điện)`;
        })(model(p))},
        {label: 'Hệ số công suất, công suất của mạch', value: (p) => ((m) => (m.I > 1e-6 ? `${num(Math.cos((phase(m, one) * Math.PI) / 180))}; ${watt(-m.ph!.p[one.id])}` : '–'))(model(p))},
      );
    }
  }
  const [Ls, Cs] = [of('inductor'), of('capacitor')];
  if (mode === 'ac') {
    for (const q of Ls) rows.push({...own(q), label: `Cảm kháng của cuộn ${q.name}`, value: (p) => `${num(2 * Math.PI * model(p).st[one?.id ?? srcs[0].id].f! * p[key(q, 'l')])} Ω`});
    for (const q of Cs) rows.push({...own(q), label: `Dung kháng của tụ ${q.name}`, value: (p) => `${num(1e6 / (2 * Math.PI * model(p).st[srcs[0].id].f! * p[key(q, 'c')]))} Ω`});
    if (one && Ls.length === 1 && Cs.length === 1)
      rows.push({label: 'Cộng hưởng', value: (p) => {
        const m = model(p);
        if (!isSeries(c, m.arr)) return '–';
        const f0 = 1 / (2 * Math.PI * Math.sqrt(p[key(Ls[0], 'l')] * p[key(Cs[0], 'c')] * 1e-6));
        const f = m.st[one.id].f!;
        return `${HIDE}${Math.abs(f / f0 - 1) < 0.02 ? 'đang cộng hưởng, dòng lớn nhất' : `cần tần số ${num(f0)} Hz`}`;
      }});
  }
  rows.push(
    ...byName.filter(isLoad).map((q) => ({
      ...own(q),
      label: `${q.name}: ${mode === 'dc' ? 'cường độ, hiệu điện thế, công suất' : 'cường độ, điện áp hiệu dụng, công suất'}${calm}`,
      value: (p: P) => {
        const m = model(p);
        const [i, u] = iu(p, q);
        const w = powerOf(m, q);
        if (m.blown.includes(q)) return 'đã cháy, 0 A';
        if (q.kind === 'pot' && m.sol.i2[q.id]) {
          const [x, y] = m.sol.i2[q.id];
          return `phần MC ${num((p[key(q, 'r')] * p[key(q, 'x')]) / 100)} Ω có ${amp(Math.abs(x))}; phần CN ${num(p[key(q, 'r')] * (1 - p[key(q, 'x')] / 100))} Ω có ${amp(Math.abs(y))}`;
        }
        const extra = q.kind === 'thermistor' || q.kind === 'ldr' ? `điện trở ${num(ohmsOf(q, p))} Ω; ` : '';
        return `${extra}${unsaid(q, i, u, `${amp(i)}; ${volt(u)}; ${watt(w)}`)}${ratedNote(q, w)}`;
      },
    })),
    ...of('ammeter', 'galvanometer').map((q) => ({label: `Số chỉ ${q.kind === 'ammeter' ? 'ampe kế' : 'điện kế'} ${q.name}${calm}`, value: (p: P) => (([i, u]) => (i > 200 ? 'quá tải' : unsaid(q, i, u, amp(i))))(iu(p, q))})),
    ...of('voltmeter').map((q) => ({label: `Số chỉ vôn kế ${q.name}${calm}`, value: (p: P) => (([i, u]) => unsaid(q, i, u, volt(u)))(iu(p, q))})),
    ...Cs.map((q) => ({
      ...own(q),
      label: mode === 'dc' ? `Tụ ${q.name}: hiệu điện thế, điện tích khi đã nạp đầy` : `Tụ ${q.name}: cường độ, điện áp hiệu dụng`,
      value: (p: P) => {
        const [i, u] = iu(p, q);
        if (mode === 'dc' && model(p).idle.has(q.id)) return 'đang bị khóa ngắt, giữ nguyên điện tích đang có';
        if (mode === 'dc') return `${volt(u)}; ${num(u * p[key(q, 'c')])} µC`;
        const a = model(p).avg;
        return a ? `${amp(i)}; điện áp từ ${volt(a.lo[q.id])} tới ${volt(a.hi[q.id])}` : `${amp(i)}; ${volt(u)}`;
      },
    })),
    ...Ls.map((q) => ({
      ...own(q),
      label: mode === 'dc' ? `Cuộn cảm ${q.name}: dòng khi ổn định, năng lượng từ trường` : `Cuộn cảm ${q.name}: cường độ, điện áp hiệu dụng`,
      value: (p: P) => {
        const [i, u] = iu(p, q);
        // đoản mạch lí tưởng: dòng tăng mãi, số năng lượng tính ra vô nghĩa
        if (mode === 'dc' && i > 200 && model(p).short) return 'rất lớn; không tính được năng lượng';
        return mode === 'dc' ? `${amp(i)}; ${scaled(0.5 * p[key(q, 'l')] * i * i, 'J', 0.1)}` : `${amp(i)}; ${volt(u)}`;
      },
    })),
    ...(mode === 'dc' && Cs.length + Ls.length
      ? [{label: Cs.length + Ls.length > 1 ? 'Thời gian để đi được 63% tới lúc ổn định' : 'Hằng số thời gian', value: (p: P) => {
          const {tau, osc, short, sol} = model(p);
          if (short && Ls.some((q) => Math.abs(sol.i[q.id]) > 200)) return '–';
          const s = (v: number) => (v < 0.1 ? `${num(v * 1e3)} ms` : `${num(v)} s`);
          return [tau ? s(tau) : '', osc ? `chu kì dao động riêng ${s(osc)}` : ''].filter(Boolean).join('; ') || 'gần như tức thời';
        }}]
      : []),
    ...of('transformer').flatMap((q) => [
      {label: 'Máy biến áp: điện áp hai cuộn', value: (p: P) => ((m) => (mode === 'dc' ? 'dòng một chiều: cuộn thứ cấp không có điện áp' : m.sol.u2[q.id] ? `U₁ = ${volt(m.sol.u2[q.id][0])}; U₂ = ${volt(m.sol.u2[q.id][1])}` : `U₁ = ${volt(m.sol.u[q.id])}`))(model(p))},
      ...(mode === 'ac' ? [{...own(q), label: 'Máy biến áp: dòng hai cuộn', value: (p: P) => ((m) => `I₁ = ${amp(m.sol.i2[q.id][0])}; I₂ = ${amp(m.sol.i2[q.id][1])}`)(model(p))}] : []),
    ]),
    ...of('diode', 'led').map((q) => ({
      ...own(q),
      label: `${q.kind === 'led' ? 'LED' : 'Diode'}${q.name === 'LED' ? '' : ` ${q.name}`}`,
      value: (p: P) => {
        const m = model(p);
        if (m.blown.includes(q)) return 'đã cháy vì quá dòng, mạch hở ở đây';
        if (m.avg) return `dòng trung bình ${amp(m.avg.mi[q.id])}, chỉ theo một chiều`;
        const i = m.sol.i[q.id];
        return i > 1e-6 ? `dẫn điện, ${amp(i)}, giữ lại ${volt(m.sol.u[q.id])}${q.kind === 'led' && i > 0.03 ? ' (quá dòng, LED dễ cháy)' : ''}` : m.sol.u[q.id] < -0.05 ? 'phân cực ngược, chặn dòng' : 'chưa dẫn';
      },
    })),
    ...of('fuse').map((q) => ({...own(q), label: `Cầu chì ${q.name}`, value: (p: P) => (model(p).blown.includes(q) ? 'đã đứt' : `còn nguyên, ${amp(iu(p, q)[0])}`)})),
  );
  if (mode === 'mixed') {
    const load = byName.find(isLoad);
    if (load)
      rows.push({label: `Điện áp trên ${load.name}`, value: (p) => {
        const a = model(p).avg!;
        const [lo, hi] = [a.lo[load.id], a.hi[load.id]];
        const flat = Math.max(Math.abs(lo), Math.abs(hi));
        const kind = flat < 0.01 ? 'không có' : lo * hi < -1e-3 * flat * flat ? 'vẫn đổi chiều' : Math.min(Math.abs(lo), Math.abs(hi)) > 0.8 * flat ? 'một chiều, gần như phẳng' : 'một chiều, nhấp nhô';
        return `${kind}; trung bình ${volt(Math.abs(a.mu[load.id]))}`;
      }});
  }
  return rows;
}

/** điện áp nguồn sớm pha hơn dòng điện bao nhiêu độ (−180…180) */
export function phase(m: CircuitState, src: Part): number {
  // dòng trong nguồn đi từ cực âm sang cực dương: ngược dấu với dòng mạch ngoài
  let d = ((m.ph!.pu[src.id] - m.ph!.pi[src.id] - Math.PI) * 180) / Math.PI;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}
/** hai đầu của mọi linh kiện, kể cả đầu thứ ba, thứ tư */
export const endsOf = (q: Part) => [q.a, q.b, ...(q.c ? [q.c] : []), ...(q.d ? [q.d] : [])];
export {arrangement, isLoad, isSource, keyOf, read};
