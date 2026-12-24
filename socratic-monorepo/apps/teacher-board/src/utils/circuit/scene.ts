/**
 * `Circuit` đọc từ nét vẽ → `SceneData` cho `SceneLab`: giữ bố cục đã vẽ, dòng điện chạy thật trên từng đoạn dây,
 * chạm linh kiện để chỉnh số của nó, chạm khóa để đóng / mở. Không có mạch mẫu: mọi số đo tính từ đúng hình đã vẽ (`model.ts`).
 * Mạch có tụ, cuộn cảm hay nguồn xoay chiều được chiếu chậm lại vừa mắt nhìn, kèm đồ thị theo thời gian.
 */
import type {SimulationBlueprint} from '@socratic/types';
import type {P, S, SceneData, Shape} from '../presets/types';
import {C, box, dot, f1, ln, poly, shadeHex, txt} from '../presets/sceneKit';
import {advance, isDiode, rest, type Circuit, type Mem, type Part, type Pt, type Solution} from './netlist';
import {amp, arrangement, circuitModel, endsOf, inWords, isLoad, isSeries, isSource, key, keyOf, modeOf, num, phase, read, readoutsOf, slidersOf, volt, type CircuitState} from './model';
import {coilLine} from './sketchCircuit';

export {circuitModel} from './model';
export const CIRCUIT_ID = 'PHYS_CIRCUIT_SKETCH';

type XY = [number, number];
const W = 640;
const PAD = 62;
/** bề cao của dải đồ thị dưới mạch */
const SCOPE = 132;

export function circuitScene(c: Circuit): SceneData {
  const pts = [...c.parts.flatMap(endsOf), ...c.wires.flat()];
  const [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  const [y0, y1] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
  // linh kiện nằm dọc ở mép: chừa chỗ cho nhãn quay ra ngoài ("E = 12 V")
  const side = (x: number) => (c.parts.some((q) => Math.abs(q.a.y - q.b.y) > Math.abs(q.a.x - q.b.x) && Math.abs((q.a.x + q.b.x) / 2 - x) < 0.15 * (x1 - x0)) ? 116 : PAD);
  const [padL, padR] = [side(x0), side(x1)];
  const k = Math.min((W - padL - padR) / (x1 - x0 || 1), 330 / (y1 - y0 || 1), 2);
  const mode = modeOf(c);
  const stores = c.parts.filter((q) => q.kind === 'capacitor' || q.kind === 'inductor');
  /** mạch có gì thay đổi theo thời gian để vẽ đồ thị */
  const scoped = mode !== 'dc' || stores.length > 0;
  const H0 = Math.max(250, Math.round((y1 - y0) * k + 2 * PAD + 16));
  const H = H0 + (scoped ? SCOPE : 0);
  const ox = padL + (W - padL - padR - (x1 - x0) * k) / 2;
  const oy = (H0 - 16 - (y1 - y0) * k) / 2;
  const at = (p: Pt): XY => [ox + (p.x - x0) * k, oy + (p.y - y0) * k];
  const wires = c.wires.map((w) => w.map(at));
  const center = at({x: (x0 + x1) / 2, y: (y0 + y1) / 2});
  const model = circuitModel(c);
  const parts = c.parts.map((q) => {
    const [a, b] = [at(q.a), at(q.b)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u: XY = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const [cc, dd] = [q.c && at(q.c), q.d && at(q.d)];
    const m: XY = cc && dd ? [(a[0] + b[0] + cc[0] + dd[0]) / 4, (a[1] + b[1] + cc[1] + dd[1]) / 4] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // nhãn quay ra phía ngoài mạch; linh kiện giữa mạch thì đặt phía trên / bên phải
    let n: XY = [-u[1], u[0]];
    const out = (m[0] - center[0]) * n[0] + (m[1] - center[1]) * n[1];
    if (Math.abs(out) < 12 ? n[1] > 0.3 || (Math.abs(n[1]) <= 0.3 && n[0] < 0) : out < 0) n = [-n[0], -n[1]];
    // con chạy ở phía nào thì nhãn quay sang phía kia
    const cs = cc ? Math.sign((cc[0] - a[0]) * n[0] + (cc[1] - a[1]) * n[1]) || 1 : 1;
    if (q.kind === 'pot' && cs > 0) n = [-n[0], -n[1]];
    /** điểm cách đầu a một đoạn s dọc theo linh kiện, lệch t về phía nhãn */
    const loc = (s: number, t: number): XY => [a[0] + u[0] * s + n[0] * t, a[1] + u[1] * s + n[1] * t];
    return {q, a, b, c: cc, d: dd, L, u, n, m, loc, half: Math.max(8, Math.min(L * 0.24, 13))};
  });
  type D = (typeof parts)[number];
  // nhãn đè lên linh kiện khác thì quay sang phía bên kia nếu bên đó trống
  const crowd = (d: D, n: XY) => {
    const [x, y] = [d.m[0] + n[0] * (Math.abs(n[0]) > 0.6 ? d.half + 48 : 0), d.m[1] + n[1] * (d.half + 16)];
    const out = x < 40 || x > W - 40 || y < 10 ? 1 : 0;
    return out + parts.filter((o) => o !== d && Math.abs(o.m[0] - x) < 38 + (Math.abs(o.u[0]) * o.L) / 2 + 12 && Math.abs(o.m[1] - y) < 8 + (Math.abs(o.u[1]) * o.L) / 2 + 10).length;
  };
  for (const d of parts) {
    const back: XY = [-d.n[0], -d.n[1]];
    if (d.q.kind !== 'pot' && d.q.kind !== 'transformer' && crowd(d, back) < crowd(d, d.n)) [d.n[0], d.n[1]] = back;
  }
  // thanh trượt của con chạy nằm cách thân biến trở một quãng: dây nối vào thanh chứ không đè lên thân
  const RAIL = 15;
  for (const d of parts)
    if (d.q.kind === 'pot' && d.q.c) {
      const s = (d.c![0] - d.a[0]) * d.u[0] + (d.c![1] - d.a[1]) * d.u[1];
      const to = d.loc(s, -(d.half + RAIL));
      wires.forEach((w, i) => [0, w.length - 1].forEach((j) => {
        if (keyOf(c.wires[i][j]) === keyOf(d.q.c!) && w.length > 1) w[j] = to;
      }));
      d.c = to;
    }
  const sliders = slidersOf(c);
  // danh sách bên cạnh hình: E, R₁, R₂… theo tên, không theo thứ tự nét vẽ
  const byName = [...c.parts].sort((p, q) => p.name.localeCompare(q.name, 'vi'));
  const adjustable = parts.filter(({q}) => sliders.some((s) => s.when?.[1][0] === q.id));
  const firstSel = ((scoped && stores[0]) || byName.find(isLoad) || adjustable[0]?.q)?.id ?? '';
  const toggles = c.parts.flatMap((q) => (q.kind === 'switch' ? [{key: key(q, 'k'), label: `Đóng ${q.name}`, value: false}] : q.kind === 'spdt' ? [{key: key(q, 'k'), label: `Gạt ${q.name} sang chốt 2`, value: false}] : []));

  /** cỡ dòng của chính mạch này khi mọi khóa đóng: để hạt chạy vừa mắt cả khi dòng chỉ vài mili ampe */
  const scale = (() => {
    const p = Object.fromEntries([...sliders.map((q) => [q.key, q.value]), ...toggles.map((q) => [q.key, 1])]);
    const top = Math.max(...Object.values(model(p).sol.i).map(Math.abs));
    return Math.min(0.7, Math.max(0.7 * (top > 100 ? 1 : top), 0.004));
  })();
  const speed = (i: number) => (Math.abs(i) < 1e-3 * scale ? 0 : (Math.sign(i) * 100 * Math.abs(i)) / (Math.abs(i) + scale));

  // ---- phần chạy theo thời gian: hạt cộng dồn quãng đường (kéo thanh trượt chỉ đổi tốc độ chứ hạt không nhảy chỗ), mạch một chiều có tụ / cuộn cảm giải từng bước
  const run = wires.map((w) => w.map(() => 0));
  const spin = new Map<string, number>();
  let lastT = 0;
  let mem: Mem = rest(c);
  let lastP = '';
  let trace: {t: number; u: Record<string, number>; i: Record<string, number>}[] = [];
  /** một giây trên màn hình ứng với bao nhiêu giây thật của mạch */
  const rateOf = (st: CircuitState): number => {
    if (mode !== 'dc') return 1 / ((c.parts.map((q) => st.st[q.id].f).find((f) => f) ?? 50) * 2.4);
    return Math.min(1, Math.max((st.tau ?? 0) / 1.4, (st.osc ?? 0) / 3, 1e-5));
  };
  const slow = (r: number) => (r > 0.8 ? '' : `chậm ${f1(Number((1 / r).toPrecision(2)), 0)} lần`);
  /** số tức thời của mọi linh kiện, mọi đoạn dây tại thời điểm đang chiếu */
  const live = (p: P, t: number, st: CircuitState): Solution => {
    const id = JSON.stringify(p);
    const back = t < lastT || t === 0;
    if (!scoped) return st.sol as Solution;
    if (mode !== 'dc') return read(c, (st.ph ?? st.avg)!.at(t * rateOf(st)));
    if (back) {
      mem = rest(c);
      trace = [];
    }
    if (id !== lastP) mem = {...mem, soft: Math.max(mem.soft, 3)};
    lastP = id;
    const r = rateOf(st);
    const dt = back ? t : t - lastT;
    // bước đầu rất nhỏ ngay sau khi đổi trạng thái, để thấy đúng dòng lúc vừa đóng khóa
    if (mem.soft > 0) mem = advance(c, st.st, mem, 1e-6 * r, 1e-6 * r);
    if (dt > 0) mem = advance(c, st.st, mem, dt * r, Math.max(r / 60, (dt * r) / 4000));
    const now = read(c, mem);
    if (dt > 0 || !trace.length) trace.push({t, u: now.u, i: now.i});
    while (trace.length > 2 && trace[0].t < t - 9) trace.shift();
    return now;
  };

  const drawPart = (d: D, p: P, st: CircuitState, now: Solution, sel: boolean): Shape[] => {
    const {q, L, loc, m, n, u, half} = d;
    const seg = (s1: number, t1: number, s2: number, t2: number, o = {}) => {
      const [[ax, ay], [bx, by]] = [loc(s1, t1), loc(s2, t2)];
      return ln(ax, ay, bx, by, {stroke: C.ink, w: 2.2, ...o});
    };
    const at4 = (a: number, b: number, o: object) => poly([loc(a, -b), loc(L - a, -b), loc(L - a, b), loc(a, b)], {close: true, ...o});
    const v = (x: string) => p[key(q, x)];
    /** số đọc trên đồng hồ: xoay chiều là hiệu dụng, một chiều là lúc này */
    const [i, V] = mode === 'dc' ? [now.i[q.id], now.u[q.id]] : [st.sol.i[q.id], st.sol.u[q.id]];
    const power = st.ph ? st.ph.p[q.id] : st.avg ? st.avg.p[q.id] : Math.abs(i * V);
    const out: Shape[] = [];
    const label = (s: string, t: number, size = 13, fill: string = C.ink, along = 0) => {
      const [x, y] = [m[0] + n[0] * t + u[0] * along, m[1] + n[1] * t + u[1] * along];
      out.push(txt(x, y + 4.5, s, {size, bold: true, fill, anchor: Math.abs(n[0]) > 0.6 ? (n[0] > 0 ? 'start' : 'end') : 'middle'}));
    };
    const halo = Math.max(L / 2, d.d ? Math.hypot(d.d[0] - d.a[0], d.d[1] - d.a[1]) / 2 : 0, 20) + 9;
    if (sel) out.push({t: 'circle', cx: m[0], cy: m[1], r: halo, fill: '#F59E0B', o: 0.14}, {t: 'circle', cx: m[0], cy: m[1], r: halo, stroke: '#F59E0B', w: 1.8});
    /** thân điện trở gốm: nền kem, vạch màu, hai mũ kim loại */
    const ceramic = (tint = '#E3CFA4') => {
      out.push(at4(0, half, {fill: tint, grad: [shadeHex(tint, 0.35), tint, shadeHex(tint, -0.25)], gdir: Math.abs(u[0]) > 0.6 ? 'v' : 'h', stroke: '#6E5A2E', w: 1.6}));
      for (const s of [0, L - 5]) out.push(poly([loc(s, -half - 1), loc(s + 5, -half - 1), loc(s + 5, half + 1), loc(s, half + 1)], {fill: '#AEB4BD', stroke: '#6B7280', w: 1, close: true}));
    };
    const bulb = (r: number, glow: number, tint: string, letter?: () => void) => {
      if (glow > 0.02) out.push({t: 'circle', cx: m[0], cy: m[1], r: r * (1.5 + 0.9 * Math.min(glow, 1.3)), fill: tint, o: Math.min(0.55, 0.42 * glow)}, {t: 'circle', cx: m[0], cy: m[1], r: r * 1.35, fill: '#FFE28A', o: Math.min(0.8, 0.6 * glow)});
      out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: glow > 0.02 ? '#FFF1B8' : '#FBF9F4', stroke: C.ink, w: 2.2, o: 1});
      letter?.();
    };
    /** mặt đồng hồ: cung chia vạch, kim quay theo số chỉ (0…1; điện kế: −1…1), chữ ở dưới */
    const dial = (letter: string, color: string, turn: number, both = false) => {
      const r = Math.max(L / 2, 16);
      const ang = (x: number) => -Math.PI / 2 + (both ? x : 2 * x - 1) * 0.95;
      const tip = (x: number, s: number): XY => [m[0] + Math.cos(ang(x)) * r * s, m[1] + Math.sin(ang(x)) * r * s + r * 0.18];
      out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: '#FFFFFF', grad: ['#FFFFFF', '#F1EEE4'], gdir: 'v', stroke: color, w: 2.6, o: 1});
      for (let j = 0; j <= 8; j++) {
        const x = both ? j / 4 - 1 : j / 8;
        out.push(ln(...tip(x, 0.98), ...tip(x, j % 4 ? 0.86 : 0.76), {stroke: C.ink, w: j % 4 ? 0.8 : 1.3}));
      }
      out.push(ln(m[0], m[1] + r * 0.18, ...tip(turn, 0.9), {stroke: C.red, w: 1.8}), dot(m[0], m[1] + r * 0.18, 1.8, C.ink), txt(m[0], m[1] + r * 0.78, letter, {size: Math.max(11, r * 0.62), bold: true, fill: color}));
      return r;
    };
    switch (q.kind) {
      case 'resistor':
      case 'rheostat':
        ceramic();
        for (const [f, tint] of [[0.26, '#8A3B12'], [0.42, '#1F2937'], [0.58, '#B91C1C'], [0.76, '#B8860B']] as const) out.push(seg(L * f, -half + 0.8, L * f, half - 0.8, {stroke: tint, w: 3, o: 0.85}));
        if (q.kind === 'rheostat') out.push(ln(...loc(L * 0.2, -half * 2), ...loc(L * 0.8, half * 2), {stroke: C.red, w: 2.2, arrow: true}));
        label(`${q.name} = ${f1(v('r'), 2)} Ω`, half + (q.kind === 'rheostat' ? 22 : 14));
        break;
      case 'pot': {
        // lõi sứ quấn dây, con chạy trượt trên thanh kim loại
        const s = 7 + ((L - 14) * v('x')) / 100;
        out.push(at4(0, half, {fill: '#E8E2D2', stroke: '#6E5A2E', w: 1.6}));
        for (let x = 6; x < L - 4; x += 4) out.push(seg(x, -half, x + 2, half, {stroke: x < s ? '#B45309' : '#C9A27A', w: 1.8}));
        const y = -(half + RAIL);
        out.push(seg(0, y, L, y, {stroke: '#9AA3AE', w: 4}), seg(0, y - 1, L, y - 1, {stroke: '#E5E7EB', w: 1}));
        out.push(poly([loc(s - 6, y - 4), loc(s + 6, y - 4), loc(s + 6, y + 5), loc(s, -half), loc(s - 6, y + 5)], {fill: C.red, stroke: shadeHex(C.red, -0.4), w: 1.2, close: true}));
        const [[mx, my], [nx, ny], [kx, ky]] = [loc(-9, half + 9), loc(L + 9, half + 9), loc(s + 14, y - 9)];
        out.push(txt(mx, my + 4, 'M', {size: 11, bold: true, fill: C.grey}), txt(nx, ny + 4, 'N', {size: 11, bold: true, fill: C.grey}), txt(kx, ky + 4, 'C', {size: 12, bold: true, fill: C.red}));
        label(`${q.name}: MC = ${f1((v('r') * v('x')) / 100, 1)} Ω`, half + 22);
        break;
      }
      case 'thermistor': {
        const hot = Math.max(0, Math.min(1, v('t') / 120));
        ceramic(hot > 0.5 ? '#E8A07A' : hot > 0.28 ? '#E3CFA4' : '#B9CDE0');
        out.push(ln(...loc(L * 0.04, half * 1.9), ...loc(L * 0.26, half * 1.9), {stroke: C.red, w: 2}), ln(...loc(L * 0.26, half * 1.9), ...loc(L * 0.84, -half * 1.9), {stroke: C.red, w: 2}));
        label(`${q.name}: ${f1(v('t'), 0)} °C, ${num(st.st[q.id].r!)} Ω`, half * 2 + 14);
        break;
      }
      case 'ldr': {
        const lit = Math.log10(v('x') / 10) / 2;
        ceramic('#D9C9A6');
        out.push(poly(Array.from({length: 9}, (_, j) => loc(L * (0.16 + 0.085 * j), j % 2 ? half * 0.6 : -half * 0.6)), {stroke: '#8A3B12', w: 1.8, close: false}));
        for (const f of [0.3, 0.55]) out.push(ln(...loc(L * f - 15, half + 25), ...loc(L * f, half + 4), {stroke: '#E0A100', w: 1.4 + 2 * lit, arrow: true, o: 0.35 + 0.65 * lit}));
        label(`${q.name}: ${num(st.st[q.id].r!)} Ω`, half + 38);
        break;
      }
      case 'lamp': {
        const r = Math.max(L / 2, 13);
        bulb(r, q.rated ? Math.min(1.3, power / q.rated.p) : 1 - Math.exp(-power / 2.5), '#FFC93C');
        const e = r * Math.SQRT1_2;
        out.push(ln(m[0] - e, m[1] - e, m[0] + e, m[1] + e, {stroke: C.ink, w: 2}), ln(m[0] - e, m[1] + e, m[0] + e, m[1] - e, {stroke: C.ink, w: 2}));
        label(q.rated ? `${q.name} (${f1(q.rated.u, 1)} V – ${f1(q.rated.p, 1)} W)` : `${q.name} = ${f1(v('r'), 2)} Ω`, r + 15);
        break;
      }
      case 'motor': {
        const r = Math.max(L / 2, 15);
        out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: '#7C8794', grad: ['#D7DCE2', '#7C8794'], gdir: 'r', stroke: C.ink, w: 2.2, o: 1});
        const a0 = spin.get(q.id) ?? 0;
        for (let j = 0; j < 3; j++) {
          const a = a0 + (j * 2 * Math.PI) / 3;
          const pt = (s: number, w: number): XY => [m[0] + Math.cos(a + w) * r * s, m[1] + Math.sin(a + w) * r * s];
          out.push(poly([pt(0.18, -0.9), pt(0.84, -0.3), pt(0.84, 0.3), pt(0.18, 0.9)], {fill: '#C2410C', stroke: '#7C2D12', w: 1, close: true}));
        }
        out.push(dot(m[0], m[1], r * 0.4, '#F8FAFC'), txt(m[0], m[1] + 4, 'M', {size: 11, bold: true}));
        label(`${q.name}: ${Math.abs(i) > 0.02 * scale ? 'đang quay' : 'đứng yên'}`, r + 15);
        break;
      }
      case 'fuse': {
        const gone = st.blown.includes(q);
        out.push(at4(0, half * 0.9, {fill: '#EAF3F7', stroke: '#64748B', w: 1.6, o: 0.95}));
        for (const s of [0, L - 8]) out.push(poly([loc(s, -half), loc(s + 8, -half), loc(s + 8, half), loc(s, half)], {fill: '#B7BDC6', stroke: '#64748B', w: 1, close: true}));
        if (gone) out.push(seg(8, 0, L * 0.4, 3, {stroke: '#3F3F46', w: 1.6}), seg(L * 0.62, -3, L - 8, 0, {stroke: '#3F3F46', w: 1.6}), {t: 'circle', cx: m[0], cy: m[1], r: 6, fill: '#3F3F46', o: 0.35});
        else out.push(seg(8, 0, L - 8, 0, {stroke: Math.abs(i) > 0.8 * v('i') ? C.red : '#8A6D3B', w: 1.8}));
        label(gone ? `${q.name} đã đứt` : `${q.name} (${f1(v('i'), 1)} A)`, half + 14, 13, gone ? C.red : C.ink);
        break;
      }
      case 'ammeter':
      case 'galvanometer': {
        const g = q.kind === 'galvanometer';
        const color = g ? C.green : C.red;
        const over = Math.abs(i) > 200;
        const r = dial(g ? 'G' : 'A', color, over ? 1 : i / (Math.abs(i) + 1.4 * scale) * (g || i > 0 ? 1 : -1), g);
        label(over ? 'quá tải' : amp(Math.abs(i)), r + 15, 14, color);
        break;
      }
      case 'voltmeter': {
        const top = Math.max(...c.parts.filter(isSource).map((s) => p[key(s, 'e')]), 1);
        const r = dial('V', C.blue, Math.min(1, Math.abs(V) / (1.25 * top)));
        label(volt(Math.abs(V)), r + 15, 14, C.blue);
        break;
      }
      case 'switch': {
        const on = v('k') === 1;
        const col = on ? C.green : C.red;
        const ang = on ? 0 : 0.55;
        out.push(seg(0, 0, L * Math.cos(ang) * 0.98, L * Math.sin(ang), {stroke: '#6B7280', w: 6}), seg(0, 0, L * Math.cos(ang) * 0.98, L * Math.sin(ang), {stroke: col, w: 3.4}), dot(...loc(0, 0), 5, C.ink), dot(...loc(L, 0), 5, C.ink));
        label(`${q.name} ${on ? 'đóng' : 'mở'}`, on ? 20 : Math.max(24, L * 0.55 + 12), 13, col);
        break;
      }
      case 'spdt': {
        const to = v('k') === 1 ? d.c! : d.b;
        const far: XY = [d.a[0] + (to[0] - d.a[0]) * 0.97, d.a[1] + (to[1] - d.a[1]) * 0.97];
        out.push(ln(...d.a, ...far, {stroke: '#6B7280', w: 6}), ln(...d.a, ...far, {stroke: C.green, w: 3.4}), dot(...d.a, 5.5, C.ink));
        const mid: XY = [(d.b[0] + d.c![0]) / 2, (d.b[1] + d.c![1]) / 2];
        for (const [e, s, on] of [[d.b, '1', to === d.b], [d.c!, '2', to !== d.b]] as const) {
          out.push(dot(e[0], e[1], 5, on ? C.green : C.ink), txt(e[0] + (mid[0] - e[0]) * 0.42, e[1] + (mid[1] - e[1]) * 0.42 + 4, s, {size: 13, bold: true, fill: on ? C.green : C.grey}));
        }
        const back: XY = [d.a[0] - mid[0], d.a[1] - mid[1]];
        const bl = Math.hypot(...back) || 1;
        const flat = Math.abs(back[0]) > Math.abs(back[1]);
        out.push(txt(d.a[0] + (flat ? (back[0] / bl) * 26 : 12), d.a[1] + (flat ? -14 : 5), `${q.name}: chốt ${v('k') === 1 ? 2 : 1}`, {size: 13, bold: true, fill: C.green, anchor: flat ? 'middle' : 'start'}));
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
        const r = v('r');
        const upright = Math.abs(n[0]) > 0.6;
        label(`${q.name} = ${f1(v('e'), 2)} V${r > 0 && !upright ? `, r = ${f1(r, 2)} Ω` : ''}`, w + 13);
        if (r > 0 && upright) out.push(txt(m[0] + n[0] * (w + 13), m[1] + 21, `r = ${f1(r, 2)} Ω`, {size: 13, bold: true, fill: C.ink, anchor: n[0] > 0 ? 'start' : 'end'}));
        break;
      }
      case 'ac': {
        const r = Math.min(Math.max(L / 2, 15), 24);
        if (L > 60) for (const e of [d.a, d.b]) out.push({t: 'circle', cx: e[0], cy: e[1], r: 6, fill: '#FFFFFF', stroke: C.purple, w: 2.4, o: 1});
        else out.push({t: 'circle', cx: m[0], cy: m[1], r, fill: '#FFFFFF', grad: ['#FFFFFF', '#ECE7FB'], gdir: 'v', stroke: C.purple, w: 2.6, o: 1});
        out.push(poly(Array.from({length: 25}, (_, j): XY => [m[0] - r * 0.62 + (r * 1.24 * j) / 24, m[1] - r * 0.34 * Math.sin((j * Math.PI) / 12)]), {stroke: C.purple, w: 2.4, close: false}));
        // cực đang dương hơn ở thời điểm này
        const plus = now.u[q.id] >= 0;
        if (Math.abs(now.u[q.id]) > 0.03 * v('e')) out.push(txt(...loc(L > 60 ? 16 : -9, -(L > 60 ? 0 : r * 0.62)), plus ? '+' : '−', {size: 15, bold: true, fill: plus ? C.red : C.blue}), txt(...loc(L > 60 ? L - 16 : L + 9, -(L > 60 ? 0 : r * 0.62)), plus ? '−' : '+', {size: 15, bold: true, fill: plus ? C.blue : C.red}));
        label(`${q.name} = ${f1(v('e'), 1)} V`, r + 15);
        out.push(txt(m[0] + n[0] * (r + 15), m[1] + n[1] * (r + 15) + (n[1] < -0.6 ? -11 : 21), `${f1(st.st[q.id].f!, 0)} Hz`, {size: 12, bold: true, fill: C.purple, anchor: Math.abs(n[0]) > 0.6 ? (n[0] > 0 ? 'start' : 'end') : 'middle'}));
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
          out.push(txt(ax, ay + 4, x > 0 ? '+' : '−', {size: 11, bold: true, fill: x > 0 ? C.red : C.blue}), txt(bx, by + 4, x > 0 ? '−' : '+', {size: 11, bold: true, fill: x > 0 ? C.blue : C.red}));
        }
        label(`${q.name} = ${f1(v('c'), 2)} µF`, w + 13);
        break;
      }
      case 'inductor': {
        const turns = Math.max(4, Math.min(9, Math.round(L / 13)));
        const flux = Math.abs(now.i[q.id]) / (Math.abs(now.i[q.id]) + scale);
        // đường sức từ ôm quanh cuộn: dòng càng lớn càng đậm
        if (flux > 0.03)
          for (const s of [1, -1])
            for (const h of [1.9, 2.9]) out.push(poly(Array.from({length: 15}, (_, j) => loc(L / 2 - (L * 0.62) * Math.cos((j * Math.PI) / 14), s * half * h * Math.sin((j * Math.PI) / 14))), {stroke: C.teal, w: 1.4, dash: '4 4', close: false, o: Math.min(0.9, 0.15 + flux)}));
        const sideways = n[0] * -u[1] + n[1] * u[0] > 0 ? 1 : -1;
        const curl = coilLine({x: d.a[0], y: d.a[1]}, {x: d.b[0], y: d.b[1]}, turns, sideways).map(({x, y}): XY => [x, y]);
        out.push(poly(curl, {stroke: '#6B3410', w: 5.4, close: false}), poly(curl, {stroke: '#C98645', w: 3, close: false}));
        label(`${q.name} = ${f1(v('l'), 3)} H`, half + (flux > 0.03 ? 32 : 18));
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
        for (const [e, f, r, o] of [[d.a, d.b, r1, d.c!], [d.c!, d.d!, r2, d.a]] as const) {
          const curl = coilLine({x: e[0], y: e[1]}, {x: f[0], y: f[1]}, r, far(e, f, o)).map(({x, y}): XY => [x, y]);
          out.push(poly(curl, {stroke: '#6B3410', w: 4.6, close: false}), poly(curl, {stroke: '#C98645', w: 2.6, close: false}));
        }
        const [tx, ty] = [(d.a[0] + d.c![0]) / 2, Math.min(d.a[1], d.b[1], d.c![1], d.d![1]) - 18];
        out.push(txt(tx, ty - 7, 'N₂ : N₁', {size: 12, bold: true}), txt(tx, ty + 8, `= ${f1(v('n'), 2)}`, {size: 12, bold: true}));
        const u2 = st.sol.u2[q.id] ?? now.u2[q.id];
        if (u2) {
          const low = Math.max(d.a[1], d.b[1], d.c![1], d.d![1]) + 22;
          out.push(txt(d.a[0] - 9, low, `U₁ = ${volt(Math.abs(u2[0]))}`, {size: 12, bold: true, fill: C.blue, anchor: 'end'}), txt(d.c![0] + 9, low, `U₂ = ${volt(Math.abs(u2[1]))}`, {size: 12, bold: true, fill: C.blue, anchor: 'start'}));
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
          if (glow > 0.02) out.push({t: 'circle', cx: m[0], cy: m[1], r: 30, fill: '#EF4444', o: 0.3 * glow}, {t: 'circle', cx: m[0], cy: m[1], r: 20, fill: '#FCA5A5', o: 0.5 * glow});
          for (const s of [0.35, 0.85]) out.push(ln(...loc(L * s, w + 4), ...loc(L * s + 13, w + 19), {stroke: glow > 0.02 ? C.red : C.grey, w: 1.8, arrow: true}));
        }
        const tint = on ? (led ? '#EF4444' : '#34A853') : '#4B5563';
        out.push(poly([loc(0, -w), loc(L, 0), loc(0, w)], {fill: tint, grad: [shadeHex(tint, 0.35), tint], gdir: 'v', stroke: C.ink, w: 1.6, close: true}), seg(L, -w, L, w, {w: 3.4}));
        label(`${q.name}${mode === 'dc' ? (on ? ': dẫn' : ': chặn') : ''}`, w + (led ? 30 : 15), 13, on ? (led ? C.red : C.green) : C.ink);
        break;
      }
    }
    return out;
  };

  // ---- dải đồ thị dưới mạch
  const one = c.parts.filter(isSource).length === 1 ? c.parts.find(isSource)! : null;
  /** linh kiện đang xem trên đồ thị: cái đang chọn, nếu là nguồn hay khóa thì lấy tụ / cuộn cảm / tải đầu tiên */
  const watched = (s: S): Part => {
    const q = c.parts.find((x) => x.id === s.sel);
    return q && !isSource(q) && q.kind !== 'fuse' ? q : stores[0] ?? byName.find(isLoad) ?? c.parts[0];
  };
  const scope = (p: P, t: number, s: S, st: CircuitState, now: Solution): Shape[] => {
    const q = watched(s);
    const [X, Y, w, h] = [58, H0 + 16, one && st.ph && isSeries(c, st.arr) ? W - 58 - 176 : W - 58 - 58, SCOPE - 46];
    const out: Shape[] = [box(X, Y, w, h, '#FFFFFF', '#CFC9BB')];
    for (let j = 1; j < 8; j++) out.push(ln(X + (w * j) / 8, Y, X + (w * j) / 8, Y + h, {stroke: '#EEEAE0', w: 1}));
    const mid = Y + h / 2;
    const r = rateOf(st);
    let us: [number, number][] = [];
    let is: [number, number][] = [];
    let u0: [number, number][] = [];
    let cur: number;
    const signed = mode !== 'dc' || trace.some((e) => e.i[q.id] < -1e-3 * scale || e.u[q.id] < -0.05);
    if (mode === 'dc') {
      const from = Math.max(0, t - 8);
      us = trace.filter((e) => e.t >= from).map((e) => [(e.t - from) / 8, e.u[q.id]]);
      is = trace.filter((e) => e.t >= from).map((e) => [(e.t - from) / 8, e.i[q.id]]);
      cur = (t - from) / 8;
    } else {
      // hai chu kì đứng yên, vạch dọc chạy theo thời điểm đang chiếu
      const T = 1 / (r * 2.4 * 50 > 0 ? c.parts.map((x) => st.st[x.id].f).find((f) => f) ?? 50 : 50);
      const n = 96;
      const all = Array.from({length: n + 1}, (_, j) => read(c, (st.ph ?? st.avg)!.at((2 * T * j) / n)));
      us = all.map((e, j) => [j / n, e.u[q.id]]);
      is = all.map((e, j) => [j / n, e.i[q.id]]);
      if (one) u0 = all.map((e, j) => [j / n, e.u[one.id]]);
      cur = ((t * r) / (2 * T)) % 1;
    }
    const top = (v: [number, number][], least: number) => Math.max(...v.map(([, y]) => Math.abs(y)), least);
    const uMax = mode === 'dc' ? Math.max(top(us, 0.1), one ? p[key(one, 'e')] : 0.1) : Math.max(top(us, 0.1), top(u0, 0.1));
    const iMax = top(is, 1e-6);
    const base = signed ? mid : Y + h - 4;
    const amp1 = signed ? h / 2 - 5 : h - 12;
    const line = (v: [number, number][], max: number, stroke: string, o = {}) => v.length > 1 && out.push(poly(v.map(([x, y]): XY => [X + x * w, base - (Math.max(-1.05, Math.min(1.05, y / max)) * amp1)]), {stroke, w: 2.2, close: false, ...o}));
    out.push(ln(X, base, X + w, base, {stroke: C.grey, w: 1}));
    if (u0.length && one && q.id !== one.id) line(u0, uMax, '#9CA3AF', {dash: '5 4', w: 1.6});
    line(us, uMax, C.blue);
    line(is, iMax * 1.25, C.red);
    out.push(ln(X + cur * w, Y, X + cur * w, Y + h, {stroke: C.ink, w: 1, dash: '3 3'}));
    out.push(txt(X - 6, Y + 11, volt(uMax), {size: 10.5, fill: C.blue, anchor: 'end'}), txt(X + w + 5, Y + 11, amp(iMax * 1.25), {size: 10.5, fill: C.red, anchor: 'start'}));
    const slowly = slow(r);
    out.push(txt(X, Y + h + 15, `— u của ${q.name}: ${volt(now.u[q.id])}`, {size: 11.5, bold: true, fill: C.blue, anchor: 'start'}), txt(X + 170, Y + h + 15, `— i: ${amp(now.i[q.id])}`, {size: 11.5, bold: true, fill: C.red, anchor: 'start'}));
    if (slowly) out.push(txt(X + w, Y + h + 15, `Chiếu ${slowly}`, {size: 11, fill: C.grey, anchor: 'end'}));
    // giản đồ vectơ cho mạch nối tiếp xoay chiều hình sin
    if (one && st.ph && isSeries(c, st.arr) && st.I > 1e-6) {
      const [cx, cy] = [W - 122, mid];
      const load = c.parts.filter((x) => isLoad(x));
      const uR = load.reduce((a, x) => a + st.sol.u[x.id], 0) + c.parts.filter((x) => x.kind === 'inductor').reduce((a, x) => a + st.I * p[key(x, 'r')], 0);
      const uL = c.parts.filter((x) => x.kind === 'inductor').reduce((a, x) => a + st.I * 2 * Math.PI * st.st[one.id].f! * p[key(x, 'l')], 0);
      const uC = c.parts.filter((x) => x.kind === 'capacitor').reduce((a, x) => a + st.sol.u[x.id], 0);
      const g = Math.min(76 / Math.max(uR, 1e-6), (h / 2 + 4) / Math.max(uL, uC, 1e-6));
      const vec = (x: number, y: number, xe: number, ye: number, stroke: string, name: string) => {
        if (Math.hypot(xe - x, ye - y) * g < 3) return;
        out.push(ln(cx + x * g, cy - y * g, cx + xe * g, cy - ye * g, {stroke, w: 2.4, arrow: true}), txt(cx + xe * g + 9, cy - ye * g + 4, name, {size: 10.5, bold: true, fill: stroke, anchor: 'start'}));
      };
      vec(0, 0, uR, 0, C.red, 'UR');
      vec(0, 0, 0, uL, C.teal, 'UL');
      vec(0, 0, 0, -uC, C.purple, 'UC');
      vec(0, 0, uR, uL - uC, C.blue, uR * g < 14 ? '' : 'U');
      if (uR * g < 14) out.push(txt(cx - 8, cy - (uL - uC) * g + 4, 'U', {size: 10.5, bold: true, fill: C.blue, anchor: 'end'}));
      out.push(txt(cx + 24, Y + h + 15, `φ = ${f1(phase(st, one), 0)}°`, {size: 11.5, bold: true, fill: C.blue}));
    }
    return out;
  };

  /** lời nhắc dưới mạch: đang nạp, đang phóng… theo đúng lúc này */
  const happening = (st: CircuitState, now: Solution): string => {
    if (mode !== 'dc' || !stores.length || (st.status && st.flows)) return st.status;
    const swing = stores.find((q) => q.kind === 'capacitor' && Math.abs(st.sol.u[q.id]) < 0.01);
    if (st.osc && swing && !st.flows && stores.some((q) => Math.abs(now.i[q.id]) > 0.02 * scale)) return `Mạch dao động: năng lượng chuyển qua lại giữa tụ ${swing.name} và cuộn cảm`;
    for (const q of stores) {
      const [i, u] = [now.i[q.id], now.u[q.id]];
      if (q.kind === 'capacitor' && Math.abs(i) > 0.02 * scale) return i * u >= 0 ? `Tụ ${q.name} đang nạp điện: hiệu điện thế tăng dần, dòng giảm dần` : `Tụ ${q.name} đang phóng điện: hiệu điện thế và dòng giảm dần`;
      if (q.kind === 'inductor' && Math.abs(st.sol.i[q.id] - i) > 0.03 * Math.max(Math.abs(st.sol.i[q.id]), scale)) return Math.abs(st.sol.i[q.id]) > Math.abs(i) ? `Cuộn cảm ${q.name} chống lại sự tăng của dòng điện: dòng lên từ từ` : `Cuộn cảm ${q.name} chống lại sự giảm của dòng điện: dòng tắt dần`;
    }
    const two = c.parts.find((q) => q.kind === 'spdt');
    const cap = stores.find((q) => q.kind === 'capacitor');
    if (!st.flows && two && cap && Math.abs(now.u[cap.id]) < 0.01) return `Tụ ${cap.name} chưa có điện: gạt ${two.name} sang chốt kia để nạp trước`;
    return st.status;
  };

  const draw = (p: P, t: number, s: S): Shape[] => {
    const st = model(p);
    const dt = t - lastT;
    const now = live(p, t, st);
    lastT = t;
    const out: Shape[] = [];
    wires.forEach((w) => out.push(poly(w, {stroke: '#8A5A33', w: 6.4, close: false}), poly(w, {stroke: '#F6E3CB', w: 4.2, close: false})));
    // chỗ rẽ nhánh: từ ba đầu dây / linh kiện trở lên
    const deg = new Map<string, {n: number; p: XY}>();
    const inc = (q: XY, by = 1) => {
      const id = `${Math.round(q[0])},${Math.round(q[1])}`;
      deg.set(id, {n: (deg.get(id)?.n ?? 0) + by, p: q});
    };
    wires.forEach((w) => w.forEach((q, j) => inc(q, j && j < w.length - 1 ? 2 : 1)));
    parts.forEach(({a, b, c: e, d}) => [a, b, e, d].forEach((x) => x && inc(x)));
    for (const {n, p: q} of deg.values()) if (n > 2) out.push(dot(q[0], q[1], 4.4, '#5A2C0C'));
    wires.forEach((w, a) => {
      let s0 = 0;
      for (let j = 1; j < w.length; j++) {
        const [q, r] = [w[j - 1], w[j]];
        const len = Math.hypot(r[0] - q[0], r[1] - q[1]);
        const v = speed(now.wire[a][j - 1]);
        if (dt > 0 && dt < 1) run[a][j] += v * dt;
        if (v || (mode !== 'dc' && st.flows))
          for (let x = ((((run[a][j] - s0) % 24) + 24) % 24); x < len; x += 24) out.push(dot(q[0] + ((r[0] - q[0]) * x) / len, q[1] + ((r[1] - q[1]) * x) / len, 3.4, C.red));
        s0 += len;
      }
    });
    for (const d of parts) {
      if (d.q.kind === 'motor' && dt > 0 && dt < 1) spin.set(d.q.id, (spin.get(d.q.id) ?? 0) + speed(mode === 'dc' ? now.i[d.q.id] : st.sol.i[d.q.id]) * 0.12 * dt);
      out.push(...drawPart(d, p, st, now, s.sel === d.q.id && adjustable.includes(d)));
    }
    if (scoped) out.push(...scope(p, t, s, st, now));
    const status = happening(st, now);
    if (status) out.push(txt(W / 2, H0 - 12, status, {size: 14, bold: true, fill: st.short || st.blown.length ? C.red : '#B45309'}));
    else if (st.arr) out.push(txt(W / 2, H0 - 12, inWords(st.arr), {size: 14, bold: true, fill: '#1F7A4D'}));
    return out;
  };

  const has = (...k: Part['kind'][]) => c.parts.some((q) => k.includes(q.kind));
  const pots = parts.filter((d) => d.q.kind === 'pot');
  const knob = (d: D) => (p: P): XY => d.loc(7 + ((d.L - 14) * p[key(d.q, 'x')]) / 100, -(d.half + RAIL));
  const grips = pots.map((d) => ({key: key(d.q, 'x'), name: `con chạy ${d.q.name}`, at: knob(d)}));
  const store = has('capacitor') ? 'tụ điện' : 'cuộn cảm';
  return {
    viewBox: [W, H],
    choices: adjustable.length > 1 ? [{key: 'sel', label: 'Đang chỉnh', value: firstSel, options: byName.filter((q) => adjustable.some((a) => a.q === q)).map((q) => [q.id, q.name])}] : undefined,
    // con chạy là vật cầm được trên hình nên luôn có thanh trượt, không cần chọn biến trở trước
    sliders: adjustable.length > 1 ? sliders.map((q) => (grips.some((g) => g.key === q.key) ? {...q, when: undefined} : q)) : sliders.map(({when: _, ...q}) => q),
    toggles,
    ...(grips.length ? {grip: {...grips[0], alt: grips.slice(1)}} : {}),
    time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    tap: (x, y, p) => {
      let best: {q: Part; d: number} | null = null;
      for (const {q, m, L} of parts) {
        const turns = q.kind === 'switch' || q.kind === 'spdt';
        if (!turns && !adjustable.some((a) => a.q === q)) continue;
        const d = Math.hypot(m[0] - x, m[1] - y) - (q.kind === 'terminals' ? 0 : L / 2);
        if (d < 24 && (!best || d < best.d)) best = {q, d};
      }
      if (!best) return null;
      return best.q.kind === 'switch' || best.q.kind === 'spdt' ? [key(best.q, 'k'), p[key(best.q, 'k')] === 1 ? 0 : 1] : ['sel', best.q.id];
    },
    draw,
    readouts: readoutsOf(c, model),
    tryIt: [
      has('switch') ? 'Chạm khóa để đóng, mở.' : '',
      has('spdt') ? 'Chạm khóa hai vị trí để gạt sang chốt kia.' : '',
      pots.length ? 'Kéo con chạy của biến trở.' : '',
      'Chạm một linh kiện rồi kéo thanh trượt để đổi số của nó.',
    ].filter(Boolean).join(' '),
    see: mode === 'dc'
      ? stores.length
        ? `Đồ thị dưới mạch ghi hiệu điện thế (xanh) và dòng điện (đỏ) của ${store} theo thời gian. Mạch cần một lúc mới ổn định.`
        : 'Hạt đỏ là chiều dòng điện quy ước, chạy nhanh hơn khi dòng lớn hơn. Ở chỗ rẽ nhánh, dòng chia ra rồi nhập lại.'
      : c.parts.some(isDiode)
        ? 'Hạt đỏ chỉ đi qua điốt theo một chiều. So đường xanh (điện áp trên linh kiện) với đường đứt xám (điện áp nguồn).'
        : 'Hạt đỏ chạy tới rồi chạy lui vì dòng điện đổi chiều liên tục. Trên đồ thị, điện áp và dòng điện có thể không lên đỉnh cùng lúc.',
    note: [
      'Nối tiếp: dòng qua mọi linh kiện bằng nhau, hiệu điện thế cộng lại. Song song: hiệu điện thế bằng nhau, dòng cộng lại.',
      mode === 'ac' && stores.length ? 'Với dòng xoay chiều, điện áp hiệu dụng trên R, L, C không cộng thẳng mà cộng như vectơ vì chúng lệch pha nhau.' : '',
      has('transformer') ? 'Máy biến áp đổi điện áp theo tỉ số vòng dây và chỉ làm việc với dòng xoay chiều.' : '',
      c.parts.some(isDiode) ? 'Điốt chỉ cho dòng đi từ anôt (đáy tam giác) sang catôt (vạch chặn); coi như giữ lại 0,7 V, LED giữ lại 2 V.' : '',
      has('capacitor') && mode === 'dc' ? 'Tụ đã nạp đầy không cho dòng một chiều đi qua.' : '',
      has('inductor') && mode === 'dc' ? 'Cuộn cảm chỉ chống lại sự thay đổi của dòng; khi dòng đã ổn định nó như một đoạn dây có điện trở nhỏ.' : '',
      'Dây, ampe kế coi như không có điện trở; vôn kế coi như không cho dòng đi qua.',
    ].filter(Boolean).join(' '),
  };
}

const latexName = (s: string) => s.replace(/Đ/g, '\\text{Đ}').replace(/[₀-₉]+/g, (d) => `_{${[...d].map((x) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(x)).join('')}}`);

const NAME: Partial<Record<Part['kind'], string>> = {
  switch: 'khóa', spdt: 'khóa hai vị trí', ammeter: 'ampe kế', voltmeter: 'vôn kế', galvanometer: 'điện kế', lamp: 'đèn', motor: 'động cơ', diode: 'điốt', led: 'điốt phát quang', fuse: 'cầu chì',
  thermistor: 'nhiệt điện trở', ldr: 'quang điện trở', pot: 'biến trở con chạy', rheostat: 'biến trở', transformer: 'máy biến áp',
};

/** câu hỏi mở đầu theo đúng linh kiện có trong mạch */
function firstQuestion(c: Circuit, arr: string | null): string {
  const has = (...k: Part['kind'][]) => c.parts.some((q) => k.includes(q.kind));
  const mode = modeOf(c);
  if (has('transformer')) return 'Nếu thay nguồn xoay chiều bằng một viên pin, em đoán đèn ở cuộn thứ cấp có sáng không? Vì sao?';
  if (mode === 'mixed') return 'Che đồ thị lại: em đoán điện áp trên tải có đổi chiều nữa không? Phần nào của nguồn không tới được tải?';
  if (mode === 'ac' && has('capacitor') && has('inductor')) return 'Khi tăng dần tần số, em đoán dòng điện chỉ tăng, chỉ giảm, hay tăng rồi giảm? Vì sao?';
  if (mode === 'ac' && has('capacitor', 'inductor')) return 'Em đoán điện áp và dòng điện có lên đỉnh cùng lúc không? Linh kiện nào làm chúng lệch nhau?';
  if (has('capacitor') && has('inductor')) return 'Sau khi tụ phóng hết điện, em đoán dòng điện dừng ngay hay còn chạy tiếp? Vì sao?';
  if (has('capacitor')) return 'Ngay lúc đóng khóa và rất lâu sau đó, dòng qua tụ khác nhau thế nào? Em đoán trước rồi xem đồ thị.';
  if (has('inductor')) return 'Khi đóng khóa, em đoán dòng điện đạt giá trị cuối ngay lập tức hay từ từ? Cái gì cản nó?';
  if (has('diode', 'led')) return 'Nếu đảo chiều điốt, em đoán dòng điện thay đổi thế nào? Dấu hiệu nào trên kí hiệu điốt cho em biết?';
  if (has('thermistor', 'ldr')) return 'Khi cảm biến nóng lên hay được chiếu sáng hơn, em đoán số chỉ ampe kế tăng hay giảm? Vì sao?';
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
    return `${NAME[q.kind] ?? ''} ${q.name}${isLoad(q) ? ` = ${v('r')} Ω` : ''}`.trim();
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
