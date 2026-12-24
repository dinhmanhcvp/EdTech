/**
 * Từ `Circuit` đọc trên bảng tới số đo: đại lượng chỉnh được của từng linh kiện, trạng thái đang có, cách giải hợp với mạch
 * (một chiều, xoay chiều, có điốt). Phần vẽ nằm ở `scene.ts`.
 */
import type {P, PresetParam} from '../presets/types';
import {f1} from '../presets/sceneKit';
import {arrangement, cycle, isDiode, isLoad, isSource, keyOf, phasor, read, seenFrom, solve, type Averages, type Circuit, type Part, type PartState, type Phasor, type Solution, type States} from './netlist';

const OHMS = [10, 20, 30, 15, 5, 40];
const LAMP_OHMS = 12;
export const key = (q: Part, k: string) => `${q.id}_${k}`;
/** số có nghĩa cho số đo: 3 chữ số, dấu phẩy thập phân */
export const num = (v: number) => (Math.abs(v) < 5e-7 ? '0' : Number(v.toPrecision(3)).toLocaleString('vi-VN', {maximumFractionDigits: 6}));
/** số nhỏ viết theo mili / micrô cho dễ đọc */
const scaled = (v: number, unit: string, from: number) => {
  const a = Math.abs(v);
  if (a < 5e-7) return `0 ${unit}`;
  return a < from ? (a < 1e-3 * from ? `${num(v * 1e6)} µ${unit}` : `${num(v * 1e3)} m${unit}`) : `${num(v)} ${unit}`;
};
export const amp = (v: number) => scaled(v, 'A', 0.1);
export const volt = (v: number) => (Math.abs(v) < 5e-4 ? '0 V' : `${num(v)} V`);
export const watt = (v: number) => (Math.abs(v) < 5e-7 ? '0 W' : scaled(v, 'W', 0.1));

/** nhiệt điện trở NTC: điện trở ở 25 °C là R₀, giảm khi nóng lên */
const ntc = (r0: number, celsius: number) => r0 * Math.exp(3500 * (1 / (celsius + 273.15) - 1 / 298.15));
/** quang điện trở: R₀ ở 100 lux, giảm khi sáng lên */
const photo = (r0: number, lux: number) => r0 * (100 / lux) ** 0.7;

export const slidersOf = (c: Circuit): PresetParam[] => {
  let n = 0;
  const led = c.parts.some((q) => q.kind === 'led');
  return c.parts.flatMap((q): PresetParam[] => {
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
        return [one('e', 'Hiệu điện thế U giữa A và B', 'V', 0.5, 36, 0.5, q.value ?? 12)];
      case 'ac':
        return [one('e', `Điện áp hiệu dụng ${q.name}`, 'V', 1, 240, 1, q.value ?? 12), one('f', `Tần số của ${q.name}`, 'Hz', 10, 200, 1, q.f ?? 50)];
      case 'resistor':
        return [one('r', q.name, 'Ω', 1, led ? 2000 : 100, 1, q.value ?? (led ? 470 : OHMS[n++ % OHMS.length]))];
      case 'rheostat':
        return [one('r', `Biến trở ${q.name}`, 'Ω', 0, 100, 1, q.value ?? 20)];
      case 'pot':
        return [one('x', `Con chạy của ${q.name}, tính từ đầu M`, '%', 0, 100, 1, 50), one('r', `Điện trở toàn phần của ${q.name}`, 'Ω', 1, 200, 1, q.value ?? 40)];
      case 'thermistor':
        return [one('t', `Nhiệt độ của ${q.name}`, '°C', 0, 120, 1, 25), one('r', `${q.name} ở 25 °C`, 'Ω', 1, 200, 1, q.value ?? 50)];
      case 'ldr':
        return [one('x', `Độ rọi sáng vào ${q.name}`, 'lux', 10, 1000, 10, 100), one('r', `${q.name} ở 100 lux`, 'Ω', 1, 500, 1, q.value ?? 50)];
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
};

/** điện trở đang có của một linh kiện (Ω) */
export const ohmsOf = (q: Part, p: P): number => (q.kind === 'thermistor' ? ntc(p[key(q, 'r')], p[key(q, 't')] ?? 25) : q.kind === 'ldr' ? photo(p[key(q, 'r')], p[key(q, 'x')] ?? 100) : p[key(q, 'r')]);

export const statesOf = (c: Circuit, p: P): States => {
  const f = p[key(c.parts.find((q) => q.kind === 'ac') ?? c.parts[0], 'f')];
  return Object.fromEntries(
    c.parts.map((q): [string, PartState] => {
      const v = (k: string) => p[key(q, k)];
      const s: PartState = {e: v('e'), r: ohmsOf(q, p), closed: q.kind === 'fuse' ? true : v('k') === 1};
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

/** dc: một chiều; ac: xoay chiều hình sin; mixed: xoay chiều có điốt (chỉnh lưu) hay có thêm nguồn một chiều */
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
  /** cầu chì đã đứt vì quá dòng định mức */
  blown: Part[];
  flows: boolean;
  status: string;
  /** hằng số thời gian (s) của mạch một chiều có tụ hay cuộn cảm; null: không có gì phải chờ */
  tau: number | null;
  /** chu kì dao động riêng 2π√(LC) khi có cả tụ và cuộn cảm */
  osc: number | null;
}

export function circuitModel(c: Circuit) {
  const mode = modeOf(c);
  const srcs = c.parts.filter(isSource);
  const src = srcs.length === 1 ? srcs[0] : null;
  const run = (st: States) => {
    const f = c.parts.map((q) => st[q.id].f).find((v) => v) ?? 50;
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
    // cầu chì: cái quá tải nhiều nhất đứt trước, rồi tính lại
    const blown: Part[] = [];
    for (;;) {
      const over = c.parts
        .filter((q) => q.kind === 'fuse' && !blown.includes(q))
        .map((q) => ({q, k: Math.abs(now.sol.i[q.id]) / p[key(q, 'i')]}))
        .sort((a, b) => b.k - a.k)[0];
      if (!over || !(over.k > 1.0001)) break;
      blown.push(over.q);
      st[over.q.id].closed = false;
      now = run(st);
    }
    const {sol} = now;
    const I = src ? (mode === 'dc' ? -sol.i[src.id] : sol.i[src.id]) : 0;
    const U = src ? sol.u[src.id] : 0;
    const short = srcs.some((q) => Math.abs(sol.i[q.id]) > 200 || (Math.abs(sol.i[q.id]) > 1e-3 && Math.abs(sol.u[q.id]) < 0.02 * p[key(q, 'e')]));
    const flows = c.parts.some((q) => !isSource(q) && Math.abs(sol.i[q.id]) > 1e-6) || (mode === 'dc' && (sol as Solution).wire.flat().some((i) => i !== 0));
    const idle = new Set(mode === 'dc' ? c.parts.filter((q) => q.kind === 'capacitor' && seenFrom(c, st, q.id) > 1e6).map((q) => q.id) : []);
    const blocked = mode === 'dc' && !flows && c.parts.some((q) => q.kind === 'capacitor' && !idle.has(q.id) && Math.abs(sol.u[q.id]) > 0.01);
    const off = c.parts.filter((q) => q.kind === 'switch' && !st[q.id].closed).map((q) => q.name);
    const reverse = c.parts.filter((q) => isDiode(q) && mode === 'dc' && sol.u[q.id] < -0.05);
    const status = !srcs.length
      ? 'Mạch chưa có nguồn: vẽ thêm nguồn điện rồi trực quan lại'
      : blown.length
        ? `${blown.map((q) => q.name).join(', ')} đã đứt: dòng điện vượt quá dòng định mức nên mạch bị ngắt`
        : short
          ? `ĐOẢN MẠCH: hai cực nguồn nối tắt bằng dây dẫn${srcs.every((q) => p[key(q, 'r')] > 0) ? ', dòng điện chỉ còn bị điện trở trong cản lại' : ', dòng qua nguồn rất lớn, có thể cháy nguồn'}`
          : flows
            ? ''
            : off.length
              ? `${off.join(', ')} đang mở nên không có dòng điện. Chạm vào ${off.length > 1 ? 'khóa' : off[0]} để đóng`
              : reverse.length
                ? `${reverse.map((q) => q.name).join(', ')} mắc ngược chiều nên chặn dòng điện`
                : blocked
                  ? 'Tụ đã nạp đầy: không cho dòng điện một chiều đi qua'
                  : 'Mạch hở: không có dòng điện';
    const store = c.parts.filter((q) => q.kind === 'capacitor' || q.kind === 'inductor');
    let tau: number | null = null;
    let osc: number | null = null;
    if (mode === 'dc' && store.length) {
      const all = store.map((q) => (q.kind === 'capacitor' ? seenFrom(c, st, q.id) * st[q.id].c! : st[q.id].l! / seenFrom(c, st, q.id))).filter((v) => Number.isFinite(v) && v > 1e-7);
      // tụ đang bị cô lập (khóa mở) có điện trở nhìn vào cỡ trăm triệu ôm: không phải thời gian nạp của mạch
      const real = all.filter((v) => v < 500);
      tau = real.length ? Math.max(...real) : null;
      const [C, L] = [store.find((q) => q.kind === 'capacitor'), store.find((q) => q.kind === 'inductor')];
      if (C && L) osc = 2 * Math.PI * Math.sqrt(st[L.id].l! * st[C.id].c!);
    }
    last = {p: id, v: {mode, ...now, st, src, I, U, arr: arrangement(c, st, (q) => mode !== 'dc' || Math.abs(sol.i[q.id]) > 1e-6), short, blocked, idle, blown, flows, status, tau, osc}};
    return last.v;
  };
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
  const hasLoad = c.parts.some(isLoad);
  const rows: Row[] = [];
  const iu = (p: P, q: Part): [number, number] => {
    const {sol} = model(p);
    return [Math.abs(sol.i[q.id]), Math.abs(sol.u[q.id])];
  };
  const one = srcs.length === 1 ? srcs[0] : null;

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
        {label: 'Cách mắc', value: (p) => {
          const st = model(p);
          return st.arr ? (/ (nt|∥) /.test(st.arr) ? inWords(st.arr) : `chỉ có ${st.arr}`) : !st.src || st.I === 0 ? (st.blocked ? 'tụ chặn dòng một chiều' : 'mạch hở') : hasLoad && !st.short ? 'mạch cầu (không gộp được bằng nối tiếp, song song)' : '–';
        }},
        {label: 'Điện trở tương đương mạch ngoài', value: (p) => {
          const st = model(p);
          return st.src && st.I > 0 ? `${st.short ? '≈ 0' : num(st.U / st.I)} Ω` : '–';
        }},
        {label: 'Dòng mạch chính', value: (p) => {
          const st = model(p);
          return st.short && !(one && p[key(one, 'r')] > 0) ? 'rất lớn' : amp(Math.abs(st.I));
        }},
        ...(one?.kind === 'battery' ? [{label: 'Hiệu điện thế hai cực nguồn', value: (p: P) => volt(model(p).U)}] : []),
      );
  } else if (one) {
    const sine = mode === 'ac';
    if (sine && !of('transformer').length) rows.push({label: 'Cách mắc', value: (p) => ((a) => (a ? inWords(a) : '–'))(model(p).arr)});
    rows.push({label: 'Dòng điện hiệu dụng của mạch chính', value: (p) => amp(model(p).I)});
    if (sine) {
      rows.push(
        {label: 'Tổng trở của mạch', value: (p) => ((m) => (m.I > 1e-6 ? `${num(m.U / m.I)} Ω` : '–'))(model(p))},
        {label: 'Độ lệch pha giữa điện áp và dòng điện', value: (p) => ((m) => {
          if (!(m.I > 1e-6)) return '–';
          const d = phase(m, one);
          return Math.abs(d) < 0.5 ? '0° (cùng pha)' : `${f1(Math.abs(d), 1)}° (điện áp ${d > 0 ? 'sớm' : 'trễ'} pha hơn dòng điện)`;
        })(model(p))},
        {label: 'Hệ số công suất, công suất của mạch', value: (p) => ((m) => (m.I > 1e-6 ? `${num(Math.cos((phase(m, one) * Math.PI) / 180))}; ${watt(-m.ph!.p[one.id])}` : '–'))(model(p))},
      );
    }
  }
  const [Ls, Cs] = [of('inductor'), of('capacitor')];
  if (mode === 'ac') {
    for (const q of Ls) rows.push({label: `Cảm kháng của cuộn ${q.name}`, value: (p) => `${num(2 * Math.PI * model(p).st[one?.id ?? srcs[0].id].f! * p[key(q, 'l')])} Ω`});
    for (const q of Cs) rows.push({label: `Dung kháng của tụ ${q.name}`, value: (p) => `${num(1e6 / (2 * Math.PI * model(p).st[srcs[0].id].f! * p[key(q, 'c')]))} Ω`});
    if (one && Ls.length === 1 && Cs.length === 1)
      rows.push({label: 'Cộng hưởng', value: (p) => {
        const m = model(p);
        if (!isSeries(c, m.arr)) return '–';
        const f0 = 1 / (2 * Math.PI * Math.sqrt(p[key(Ls[0], 'l')] * p[key(Cs[0], 'c')] * 1e-6));
        const f = m.st[one.id].f!;
        return `${Math.abs(f / f0 - 1) < 0.02 ? 'đang cộng hưởng, dòng lớn nhất' : `cần tần số ${num(f0)} Hz`}`;
      }});
  }
  rows.push(
    ...byName.filter(isLoad).slice(0, 8).map((q) => ({
      label: `${q.name}: ${mode === 'dc' ? 'cường độ, hiệu điện thế, công suất' : 'cường độ, điện áp hiệu dụng, công suất'}`,
      value: (p: P) => {
        const m = model(p);
        const [i, u] = iu(p, q);
        const w = m.ph ? m.ph.p[q.id] : m.avg ? m.avg.p[q.id] : i * u;
        if (q.kind === 'pot' && m.sol.i2[q.id]) {
          const [x, y] = m.sol.i2[q.id];
          return `phần MC ${num((p[key(q, 'r')] * p[key(q, 'x')]) / 100)} Ω có ${amp(Math.abs(x))}; phần CN ${num(p[key(q, 'r')] * (1 - p[key(q, 'x')] / 100))} Ω có ${amp(Math.abs(y))}`;
        }
        const over = q.rated && w > 1.15 * q.rated.p ? ' (sáng quá mức, dễ cháy)' : q.rated && w > 0.9 * q.rated.p ? ' (sáng bình thường)' : q.rated && w > 1e-3 ? ' (sáng yếu)' : '';
        const extra = q.kind === 'thermistor' || q.kind === 'ldr' ? `điện trở ${num(ohmsOf(q, p))} Ω; ` : '';
        return `${extra}${amp(i)}; ${volt(u)}; ${watt(w)}${over}`;
      },
    })),
    ...of('ammeter', 'galvanometer').map((q) => ({label: `Số chỉ ${q.kind === 'ammeter' ? 'ampe kế' : 'điện kế'} ${q.name}`, value: (p: P) => ((i) => (i > 200 ? 'quá tải' : amp(i)))(iu(p, q)[0])})),
    ...of('voltmeter').map((q) => ({label: `Số chỉ vôn kế ${q.name}`, value: (p: P) => volt(iu(p, q)[1])})),
    ...Cs.map((q) => ({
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
      label: mode === 'dc' ? `Cuộn cảm ${q.name}: dòng khi ổn định, năng lượng từ trường` : `Cuộn cảm ${q.name}: cường độ, điện áp hiệu dụng`,
      value: (p: P) => {
        const [i, u] = iu(p, q);
        return mode === 'dc' ? `${amp(i)}; ${scaled(0.5 * p[key(q, 'l')] * i * i, 'J', 0.1)}` : `${amp(i)}; ${volt(u)}`;
      },
    })),
    ...(mode === 'dc' && Cs.length + Ls.length
      ? [{label: 'Hằng số thời gian', value: (p: P) => {
          const {tau, osc} = model(p);
          const s = (v: number) => (v < 0.1 ? `${num(v * 1e3)} ms` : `${num(v)} s`);
          return [tau ? s(tau) : '', osc ? `chu kì dao động riêng ${s(osc)}` : ''].filter(Boolean).join('; ') || 'gần như tức thời';
        }}]
      : []),
    ...of('transformer').flatMap((q) => [
      {label: 'Máy biến áp: điện áp hai cuộn', value: (p: P) => ((m) => (mode === 'dc' ? 'dòng một chiều: cuộn thứ cấp không có điện áp' : m.sol.u2[q.id] ? `U₁ = ${volt(m.sol.u2[q.id][0])}; U₂ = ${volt(m.sol.u2[q.id][1])}` : `U₁ = ${volt(m.sol.u[q.id])}`))(model(p))},
      ...(mode === 'ac' ? [{label: 'Máy biến áp: dòng hai cuộn', value: (p: P) => ((m) => `I₁ = ${amp(m.sol.i2[q.id][0])}; I₂ = ${amp(m.sol.i2[q.id][1])}`)(model(p))}] : []),
    ]),
    ...of('diode', 'led').slice(0, 4).map((q) => ({
      label: `${q.kind === 'led' ? 'Điốt phát quang' : 'Điốt'} ${q.name}`,
      value: (p: P) => {
        const m = model(p);
        if (m.avg) return `dòng trung bình ${amp(m.avg.mi[q.id])}, chỉ theo một chiều`;
        const i = m.sol.i[q.id];
        return i > 1e-6 ? `dẫn điện, ${amp(i)}, giữ lại ${volt(m.sol.u[q.id])}${q.kind === 'led' && i > 0.03 ? ' (quá dòng, LED dễ cháy)' : ''}` : m.sol.u[q.id] < -0.05 ? 'phân cực ngược, chặn dòng' : 'chưa dẫn';
      },
    })),
    ...of('fuse').map((q) => ({label: `Cầu chì ${q.name}`, value: (p: P) => (model(p).blown.includes(q) ? 'đã đứt' : `còn nguyên, ${amp(iu(p, q)[0])}`)})),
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
