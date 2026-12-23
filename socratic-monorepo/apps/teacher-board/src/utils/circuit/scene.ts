/**
 * `Circuit` đọc từ nét vẽ → `SceneData` cho `SceneLab`: giữ bố cục đã vẽ, dòng điện chạy thật trên từng đoạn dây,
 * chạm linh kiện để chỉnh số của nó, chạm khóa để đóng / mở.
 */
import type {SimulationBlueprint} from '@socratic/types';
import type {PresetParam, P, S, SceneData, Shape} from '../presets/types';
import {C, dot, f1, ln, poly, ring, txt} from '../presets/sceneKit';
import {arrangement, solve, type Circuit, type Part, type PartState, type Pt, type Solution} from './netlist';

export const CIRCUIT_ID = 'PHYS_CIRCUIT_SKETCH';
const OHMS = [10, 20, 30, 15, 5, 40];
const LAMP_OHMS = 12;
const isSource = (q: Part) => q.kind === 'battery' || q.kind === 'terminals';
const isLoad = (q: Part) => q.kind === 'resistor' || q.kind === 'rheostat' || q.kind === 'lamp';
const key = (q: Part, k: string) => `${q.id}_${k}`;
/** số có nghĩa cho số đo: 3 chữ số, dấu phẩy thập phân */
const num = (v: number) => (Math.abs(v) < 5e-4 ? '0' : Number(v.toPrecision(3)).toLocaleString('vi-VN', {maximumFractionDigits: 6}));

const slidersOf = (c: Circuit): PresetParam[] => {
  let n = 0;
  return c.parts.flatMap((q): PresetParam[] => {
    const when: [string, string[]] = ['sel', [q.id]];
    /** giá trị ghi trên bảng luôn đặt được: nới thang và bước cho vừa nó */
    const one = (k: string, label: string, unit: string, min: number, max: number, step: number, value: number): PresetParam => {
      const fits = Math.abs(value / step - Math.round(value / step)) < 1e-6;
      return {key: key(q, k), label, unit, min: Math.min(min, value), max: Math.max(max, value * 2), step: fits ? step : 0.01, value, when};
    };
    switch (q.kind) {
      case 'battery':
        return [one('e', `Suất điện động ${q.name}`, 'V', 0.5, 24, 0.5, q.value ?? 12), one('r', `Điện trở trong của ${q.name}`, 'Ω', 0, 10, 0.1, q.r ?? 0)];
      case 'terminals':
        return [one('e', 'Hiệu điện thế U giữa A và B', 'V', 0.5, 36, 0.5, q.value ?? 12)];
      case 'resistor':
        return [one('r', q.name, 'Ω', 1, 100, 1, q.value ?? OHMS[n++ % OHMS.length])];
      case 'rheostat':
        return [one('r', `Biến trở ${q.name}`, 'Ω', 0, 100, 1, q.value ?? 20)];
      case 'lamp':
        return [one('r', `Điện trở đèn ${q.name}`, 'Ω', 1, 100, 1, q.value ?? LAMP_OHMS)];
      case 'capacitor':
        return [one('c', `Điện dung ${q.name}`, 'µF', 1, 1000, 1, q.value ?? 100)];
      default:
        return [];
    }
  });
};

/** "R₁ nt (R₂ ∥ R₃)" → lời đọc được cho cả màn hình lẫn giọng đọc */
const inWords = (s: string) => s.replace(/ nt /g, ' nối tiếp ').replace(/ ∥ /g, ' song song ');

export interface CircuitState {
  sol: Solution;
  /** nguồn duy nhất (nhiều nguồn: null, chỉ xem số đo từng linh kiện) */
  src: Part | null;
  /** dòng mạch chính và hiệu điện thế hai cực nguồn */
  I: number;
  U: number;
  arr: string | null;
  short: boolean;
  /** tụ nằm trong nhánh chính: đã nạp đầy nên không có dòng */
  blocked: boolean;
  status: string;
}

export function circuitModel(c: Circuit) {
  const stateOf = (p: P): Record<string, PartState> => Object.fromEntries(c.parts.map((q) => [q.id, {e: p[key(q, 'e')], r: p[key(q, 'r')], closed: p[key(q, 'k')] === 1}]));
  let last: {p: string; v: CircuitState} | null = null;
  return (p: P): CircuitState => {
    const id = JSON.stringify(p);
    if (last?.p === id) return last.v;
    const st = stateOf(p);
    const sol = solve(c, st);
    const srcs = c.parts.filter(isSource);
    const src = srcs.length === 1 ? srcs[0] : null;
    const I = src ? -sol.i[src.id] : 0;
    const U = src ? sol.u[src.id] : 0;
    const short = srcs.some((q) => Math.abs(sol.i[q.id]) > 200 || (Math.abs(sol.i[q.id]) > 1e-3 && Math.abs(sol.u[q.id]) < 0.02 * p[key(q, 'e')]));
    const flows = c.parts.some((q) => !isSource(q) && sol.i[q.id] !== 0) || sol.wire.flat().some((i) => i !== 0);
    const blocked = !flows && c.parts.some((q) => q.kind === 'capacitor' && Math.abs(sol.u[q.id]) > 0.01);
    const off = c.parts.filter((q) => q.kind === 'switch' && !st[q.id].closed).map((q) => q.name);
    const status = !srcs.length
      ? 'Mạch chưa có nguồn: vẽ thêm nguồn điện rồi trực quan lại'
      : short
        ? `ĐOẢN MẠCH: hai cực nguồn nối tắt bằng dây dẫn${srcs.every((q) => p[key(q, 'r')] > 0) ? ', dòng điện chỉ còn bị điện trở trong cản lại' : ', dòng qua nguồn rất lớn, có thể cháy nguồn'}`
        : flows
          ? ''
          : off.length
            ? `${off.join(', ')} đang mở nên không có dòng điện. Chạm vào ${off.length > 1 ? 'khóa' : off[0]} để đóng`
            : blocked
              ? 'Tụ đã nạp đầy: không cho dòng điện một chiều đi qua'
              : 'Mạch hở: không có dòng điện';
    last = {p: id, v: {sol, src, I, U, arr: arrangement(c, st), short, blocked, status}};
    return last.v;
  };
}

const W = 640;
const PAD = 62;

export function circuitScene(c: Circuit): SceneData {
  const pts = [...c.parts.flatMap((q) => [q.a, q.b]), ...c.wires.flat()];
  const [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  const [y0, y1] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
  // linh kiện nằm dọc ở mép: chừa chỗ cho nhãn quay ra ngoài ("E = 12 V")
  const side = (x: number) => (c.parts.some((q) => Math.abs(q.a.y - q.b.y) > Math.abs(q.a.x - q.b.x) && Math.abs((q.a.x + q.b.x) / 2 - x) < 0.15 * (x1 - x0)) ? 116 : PAD);
  const [padL, padR] = [side(x0), side(x1)];
  const k = Math.min((W - padL - padR) / (x1 - x0 || 1), 330 / (y1 - y0 || 1), 2);
  const H = Math.max(250, Math.round((y1 - y0) * k + 2 * PAD + 16));
  const ox = padL + (W - padL - padR - (x1 - x0) * k) / 2;
  const oy = (H - 16 - (y1 - y0) * k) / 2;
  const at = (p: Pt): [number, number] => [ox + (p.x - x0) * k, oy + (p.y - y0) * k];
  const wires = c.wires.map((w) => w.map(at));
  const center = at({x: (x0 + x1) / 2, y: (y0 + y1) / 2});
  const model = circuitModel(c);
  const parts = c.parts.map((q) => {
    const [a, b] = [at(q.a), at(q.b)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u: [number, number] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // nhãn quay ra phía ngoài mạch; linh kiện giữa mạch thì đặt phía trên / bên phải
    let n: [number, number] = [-u[1], u[0]];
    const out = (m[0] - center[0]) * n[0] + (m[1] - center[1]) * n[1];
    if (Math.abs(out) < 12 ? n[1] > 0.3 || (Math.abs(n[1]) <= 0.3 && n[0] < 0) : out < 0) n = [-n[0], -n[1]];
    /** điểm cách đầu a một đoạn s dọc theo linh kiện, lệch t về phía nhãn */
    const loc = (s: number, t: number): [number, number] => [a[0] + u[0] * s + n[0] * t, a[1] + u[1] * s + n[1] * t];
    return {q, a, b, L, u, n, m, loc};
  });
  const sliders = slidersOf(c);
  // danh sách bên cạnh hình: E, R₁, R₂… theo tên, không theo thứ tự nét vẽ
  const byName = [...c.parts].sort((p, q) => p.name.localeCompare(q.name, 'vi'));
  const adjustable = parts.filter(({q}) => sliders.some((s) => s.when?.[1][0] === q.id));
  const firstSel = (byName.find(isLoad) ?? adjustable[0]?.q)?.id ?? '';

  // hạt chạy: cộng dồn quãng đường theo thời gian, để kéo thanh trượt chỉ đổi tốc độ chứ hạt không nhảy chỗ
  const run = wires.map((w) => w.map(() => 0));
  let lastT = 0;
  const speed = (i: number) => (Math.abs(i) < 1e-4 ? 0 : (Math.sign(i) * 100 * Math.abs(i)) / (Math.abs(i) + 0.7));

  const drawPart = (d: (typeof parts)[number], p: P, st: CircuitState, sel: boolean): Shape[] => {
    const {q, L, loc, m, n, u} = d;
    const seg = (s1: number, t1: number, s2: number, t2: number, o = {}) => {
      const [[ax, ay], [bx, by]] = [loc(s1, t1), loc(s2, t2)];
      return ln(ax, ay, bx, by, {stroke: C.ink, w: 2.2, ...o});
    };
    const i = st.sol.i[q.id];
    const v = st.sol.u[q.id];
    const out: Shape[] = [];
    const label = (s: string, t: number, size = 13, fill: string = C.ink, along = 0) => {
      const [x, y] = [m[0] + n[0] * t + u[0] * along, m[1] + n[1] * t + u[1] * along];
      out.push(txt(x, y + 4.5, s, {size, bold: true, fill, anchor: Math.abs(n[0]) > 0.6 ? (n[0] > 0 ? 'start' : 'end') : 'middle'}));
    };
    const half = Math.max(8, Math.min(L * 0.24, 13));
    if (sel) out.push({t: 'circle', cx: m[0], cy: m[1], r: Math.max(L / 2, 20) + 9, fill: '#F59E0B', o: 0.14}, {t: 'circle', cx: m[0], cy: m[1], r: Math.max(L / 2, 20) + 9, stroke: '#F59E0B', w: 1.8});
    switch (q.kind) {
      case 'resistor':
      case 'rheostat': {
        out.push(poly([loc(0, -half), loc(L, -half), loc(L, half), loc(0, half)], {fill: '#E3CFA4', stroke: '#6E5A2E', w: 1.8, close: true}));
        for (const f of [0.26, 0.42, 0.58]) out.push(seg(L * f, -half, L * f, half, {stroke: '#5B4636', w: 3, o: 0.6}));
        if (q.kind === 'rheostat') {
          const [[ax, ay], [bx, by]] = [loc(L * 0.2, -half * 2), loc(L * 0.8, half * 2)];
          out.push(ln(ax, ay, bx, by, {stroke: C.red, w: 2.2, arrow: true}));
        }
        label(`${q.name} = ${f1(p[key(q, 'r')], 2)} Ω`, half + (q.kind === 'rheostat' ? 22 : 14));
        break;
      }
      case 'lamp': {
        const r = Math.max(L / 2, 13);
        const glow = 1 - Math.exp(-Math.abs(i * v) / 2.5);
        if (glow > 0.02) out.push({t: 'circle', cx: m[0], cy: m[1], r: r * (1.5 + 0.9 * glow), fill: '#FFC93C', o: 0.42 * glow}, {t: 'circle', cx: m[0], cy: m[1], r: r * 1.35, fill: '#FFE28A', o: 0.6 * glow});
        out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: glow > 0.02 ? '#FFF1B8' : '#FBF9F4', stroke: C.ink, w: 2.2, o: 1});
        const e = r * Math.SQRT1_2;
        out.push(ln(m[0] - e, m[1] - e, m[0] + e, m[1] + e, {stroke: C.ink, w: 2}), ln(m[0] - e, m[1] + e, m[0] + e, m[1] - e, {stroke: C.ink, w: 2}));
        label(`${q.name} = ${f1(p[key(q, 'r')], 2)} Ω`, r + 15);
        break;
      }
      case 'ammeter':
      case 'voltmeter': {
        const r = Math.max(L / 2, 14);
        const amp = q.kind === 'ammeter';
        out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: '#FFFFFF', stroke: amp ? C.red : C.blue, w: 2.4, o: 1}, txt(m[0], m[1] + 6, amp ? 'A' : 'V', {size: 17, bold: true, fill: amp ? C.red : C.blue}));
        label(amp ? (Math.abs(i) > 200 ? 'quá tải' : `${num(Math.abs(i))} A`) : `${num(Math.abs(v))} V`, r + 15, 14, amp ? C.red : C.blue);
        break;
      }
      case 'switch': {
        const on = p[key(q, 'k')] === 1;
        const col = on ? C.green : C.red;
        const ang = on ? 0 : 0.55;
        out.push(seg(0, 0, L * Math.cos(ang) * 0.98, L * Math.sin(ang), {stroke: col, w: 4}), dot(...loc(0, 0), 5, C.ink), dot(...loc(L, 0), 5, C.ink));
        label(`${q.name} ${on ? 'đóng' : 'mở'}`, on ? 20 : Math.max(24, L * 0.55 + 12), 13, col);
        break;
      }
      case 'battery': {
        const cells = q.cells ?? 1;
        const w = Math.max(17, Math.min(L * 1.4, 24));
        for (let j = 0; j < 2 * cells; j++) {
          const s = (L * j) / (2 * cells - 1);
          const h = j % 2 ? w * 0.5 : w;
          out.push(seg(s, -h, s, h, {stroke: j % 2 ? C.blue : C.red, w: j % 2 ? 5 : 2.6}));
        }
        const [px, py] = loc(-8, -w * 0.75);
        const [mx, my] = loc(L + 8, -w * 0.75);
        out.push(txt(px, py + 5, '+', {size: 16, bold: true, fill: C.red}), txt(mx, my + 5, '−', {size: 16, bold: true, fill: C.blue}));
        const r = p[key(q, 'r')];
        const upright = Math.abs(n[0]) > 0.6;
        label(`${q.name} = ${f1(p[key(q, 'e')], 2)} V${r > 0 && !upright ? `, r = ${f1(r, 2)} Ω` : ''}`, w + 13);
        if (r > 0 && upright) out.push(txt(m[0] + n[0] * (w + 13), m[1] + 21, `r = ${f1(r, 2)} Ω`, {size: 13, bold: true, fill: C.ink, anchor: n[0] > 0 ? 'start' : 'end'}));
        break;
      }
      case 'terminals': {
        const [[ax, ay], [bx, by]] = [loc(0, 0), loc(L, 0)];
        out.push({t: 'circle', cx: ax, cy: ay, r: 6, fill: '#FFFFFF', stroke: C.red, w: 2.4, o: 1}, {t: 'circle', cx: bx, cy: by, r: 6, fill: '#FFFFFF', stroke: C.blue, w: 2.4, o: 1});
        out.push(txt(ax, ay - 12, 'A (+)', {size: 13, bold: true, fill: C.red}), txt(bx, by - 12, 'B (−)', {size: 13, bold: true, fill: C.blue}));
        break;
      }
      case 'capacitor': {
        const w = Math.max(17, Math.min(L * 1.4, 24));
        out.push(seg(0, -w, 0, w, {w: 3.4}), seg(L, -w, L, w, {w: 3.4}));
        if (Math.abs(v) > 0.01) {
          const s = v > 0 ? 1 : -1;
          for (const f of [-0.6, 0, 0.6]) {
            const [[ax, ay], [bx, by]] = [loc(-7, w * f), loc(L + 7, w * f)];
            out.push(txt(ax, ay + 4, s > 0 ? '+' : '−', {size: 12, bold: true, fill: s > 0 ? C.red : C.blue}), txt(bx, by + 4, s > 0 ? '−' : '+', {size: 12, bold: true, fill: s > 0 ? C.blue : C.red}));
          }
        }
        label(`${q.name} = ${f1(p[key(q, 'c')], 2)} µF`, w + 13);
        break;
      }
    }
    return out;
  };

  const draw = (p: P, t: number, s: S): Shape[] => {
    const st = model(p);
    const dt = t - lastT;
    lastT = t;
    const out: Shape[] = [];
    wires.forEach((w) => out.push(poly(w, {stroke: '#A8622A', w: 2.8, close: false})));
    // chỗ rẽ nhánh: từ ba đầu dây / linh kiện trở lên
    const deg = new Map<string, {n: number; p: [number, number]}>();
    const inc = (q: [number, number], by = 1) => {
      const id = `${Math.round(q[0])},${Math.round(q[1])}`;
      deg.set(id, {n: (deg.get(id)?.n ?? 0) + by, p: q});
    };
    wires.forEach((w) => w.forEach((q, j) => inc(q, j && j < w.length - 1 ? 2 : 1)));
    parts.forEach(({a, b}) => {
      inc(a);
      inc(b);
    });
    for (const {n, p: q} of deg.values()) if (n > 2) out.push(dot(q[0], q[1], 4, '#7A431A'));
    wires.forEach((w, a) => {
      let s0 = 0;
      for (let j = 1; j < w.length; j++) {
        const [q, r] = [w[j - 1], w[j]];
        const len = Math.hypot(r[0] - q[0], r[1] - q[1]);
        const v = speed(st.sol.wire[a][j - 1]);
        if (dt > 0 && dt < 1) run[a][j] += v * dt;
        if (v)
          for (let x = ((((run[a][j] - s0) % 24) + 24) % 24); x < len; x += 24) out.push(dot(q[0] + ((r[0] - q[0]) * x) / len, q[1] + ((r[1] - q[1]) * x) / len, 3.4, C.red));
        s0 += len;
      }
    });
    for (const d of parts) out.push(...drawPart(d, p, st, s.sel === d.q.id && adjustable.includes(d)));
    if (st.status) out.push(txt(W / 2, H - 12, st.status, {size: 14, bold: true, fill: st.short ? C.red : '#B45309'}));
    else if (st.arr) out.push(txt(W / 2, H - 12, inWords(st.arr), {size: 14, bold: true, fill: '#1F7A4D'}));
    return out;
  };

  const hasLoad = c.parts.some(isLoad);
  const srcs = c.parts.filter(isSource);
  return {
    viewBox: [W, H],
    choices: adjustable.length > 1 ? [{key: 'sel', label: 'Đang chỉnh', value: firstSel, options: byName.filter((q) => adjustable.some((a) => a.q === q)).map((q) => [q.id, q.name])}] : undefined,
    sliders: adjustable.length > 1 ? sliders : sliders.map(({when: _, ...q}) => q),
    toggles: c.parts.filter((q) => q.kind === 'switch').map((q) => ({key: key(q, 'k'), label: `Đóng ${q.name}`, value: false})),
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    tap: (x, y, p) => {
      let best: {q: Part; d: number} | null = null;
      for (const {q, m, L} of parts) {
        if (q.kind !== 'switch' && !adjustable.some((a) => a.q === q)) continue;
        const d = Math.hypot(m[0] - x, m[1] - y) - (q.kind === 'terminals' ? 0 : L / 2);
        if (d < 24 && (!best || d < best.d)) best = {q, d};
      }
      if (!best) return null;
      return best.q.kind === 'switch' ? [key(best.q, 'k'), p[key(best.q, 'k')] === 1 ? 0 : 1] : ['sel', best.q.id];
    },
    draw,
    readouts: [
      // từ hai nguồn trở lên không có "mạch chính": đọc riêng từng nguồn
      ...(srcs.length > 1
        ? srcs.map((q) => ({
            label: `${q.name}: dòng qua nguồn, hiệu điện thế hai cực`,
            value: (p: P) => {
              const st = model(p);
              const i = -st.sol.i[q.id];
              if (st.short && !(p[key(q, 'r')] > 0) && Math.abs(i) > 200) return 'rất lớn; ≈ 0 V';
              return `${num(Math.abs(i))} A${Math.abs(i) < 5e-4 ? '' : i > 0 ? ' (đang phát điện)' : ' (đang được nạp)'}; ${num(st.sol.u[q.id])} V`;
            },
          }))
        : [
            {label: 'Cách mắc', value: (p: P) => {
              const st = model(p);
              return st.arr ? inWords(st.arr) : !st.src || st.I === 0 ? (st.blocked ? 'tụ chặn dòng một chiều' : 'mạch hở') : hasLoad && !st.short ? 'mạch cầu (không gộp được bằng nối tiếp, song song)' : '–';
            }},
            {label: 'Điện trở tương đương mạch ngoài', value: (p: P) => {
              const st = model(p);
              return st.src && st.I > 0 ? `${st.short ? '≈ 0' : num(st.U / st.I)} Ω` : '–';
            }},
            {label: 'Dòng mạch chính', value: (p: P) => {
              const st = model(p);
              return st.short && !(p[key(srcs[0], 'r')] > 0) ? 'rất lớn' : `${num(Math.abs(st.I))} A`;
            }},
            ...(srcs[0]?.kind === 'battery' ? [{label: 'Hiệu điện thế hai cực nguồn', value: (p: P) => `${num(model(p).U)} V`}] : []),
          ]),
      ...byName.filter(isLoad).slice(0, 8).map((q) => ({
        label: `${q.name}: cường độ, hiệu điện thế, công suất`,
        value: (p: P) => {
          const {i, u} = model(p).sol;
          return `${num(Math.abs(i[q.id]))} A; ${num(Math.abs(u[q.id]))} V; ${num(Math.abs(i[q.id] * u[q.id]))} W`;
        },
      })),
      ...c.parts.filter((q) => q.kind === 'capacitor').map((q) => ({
        label: `${q.name}: hiệu điện thế, điện tích khi đã nạp đầy`,
        value: (p: P) => `${num(Math.abs(model(p).sol.u[q.id]))} V; ${num(Math.abs(model(p).sol.u[q.id]) * p[key(q, 'c')])} µC`,
      })),
    ],
    tryIt: c.parts.some((q) => q.kind === 'switch') ? 'Chạm khóa để đóng, mở. Chạm một linh kiện rồi kéo thanh trượt để đổi số của nó.' : 'Chạm một linh kiện rồi kéo thanh trượt để đổi số của nó.',
    see: 'Hạt đỏ là chiều dòng điện quy ước, chạy nhanh hơn khi dòng lớn hơn. Ở chỗ rẽ nhánh, dòng chia ra rồi nhập lại.',
    note: 'Nối tiếp: dòng qua mọi linh kiện bằng nhau, hiệu điện thế cộng lại. Song song: hiệu điện thế bằng nhau, dòng cộng lại. Dây, ampe kế coi như không có điện trở; vôn kế và tụ đã nạp đầy không cho dòng một chiều đi qua.',
  };
}

const latexName = (s: string) => s.replace(/Đ/g, '\\text{Đ}').replace(/[₀-₉]+/g, (d) => `_{${[...d].map((x) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(x)).join('')}}`);

export function makeCircuitBlueprint(c: Circuit): SimulationBlueprint {
  const p = Object.fromEntries(slidersOf(c).map((q) => [q.key, q.value]));
  const arr = arrangement(c, Object.fromEntries(c.parts.map((q) => [q.id, {closed: true}])));
  const listed = c.parts.map((q) => {
    const e = p[key(q, 'e')];
    return e !== undefined ? `${q.kind === 'terminals' ? 'U' : q.name} = ${e} V` : isLoad(q) ? `${q.name} = ${p[key(q, 'r')]} Ω` : q.name;
  });
  return {
    engine: 'PHYSICS',
    templateId: CIRCUIT_ID,
    recognizedLatex: arr ? latexName(arr).replace(/ nt /g, '\\ \\text{nt}\\ ').replace(/ ∥ /g, ' \\parallel ') : '\\text{Mạch điện vẽ tay}',
    ocrAlternatives: [],
    parameters: [],
    // `mo_ta`: chữ cho AI của bảng (ngữ cảnh chỉ gửi giá trị đơn, không gửi `circuit`)
    meta: {preset: 'SCENE_LAB', circuit: c, mo_ta: `Mạch điện: ${listed.join(', ')}${arr ? `; cách mắc ${inWords(arr)}` : ''}`},
    socraticQuestion: arr?.includes('∥')
      ? 'Nếu tháo một nhánh song song ra, em đoán dòng mạch chính tăng hay giảm? Thử tăng điện trở nhánh đó lên lớn nhất để kiểm tra.'
      : 'Nếu tăng một điện trở, em đoán dòng điện và hiệu điện thế trên các linh kiện còn lại thay đổi thế nào? Thử rồi giải thích.',
    curriculumLevel: 'THPT_STANDARD',
  };
}
