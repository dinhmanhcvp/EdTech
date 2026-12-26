/**
 * Kiểm vật lí của mạch vẽ tay bằng một phép giải viết riêng ở đây: ẩn là điện thế mọi nút và dòng mọi nhánh, linh kiện lí tưởng (ampe kế 0 Ω, vôn kế hở),
 * số phức cho xoay chiều, diode thì thử mọi trạng thái đóng, mở. Không dùng chung gì với `netlist.ts` ngoài dữ liệu mạch.
 */
import {describe, expect, it} from 'vitest';
import {circuitModel, modeOf, phase, slidersOf, wayOf, type CircuitState} from '../utils/circuit/model';
import {isDiode, isLoad, isSource, read, type Circuit, type Part, type PartKind, type Pt, type Solution} from '../utils/circuit/netlist';
import {nameParts, recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {CASES, PARTS, pen} from './circuitInk.fixture';
import {COMPLEX, truth} from './complexInk.fixture';
import {sourceTell, whyOf} from '../utils/circuit/tell';

type P = Record<string, number>;
type Z = [number, number];
const mul = (a: Z, b: Z): Z => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const sub = (a: Z, b: Z): Z => [a[0] - b[0], a[1] - b[1]];
const div = (a: Z, b: Z): Z => ((d): Z => [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d])(b[0] ** 2 + b[1] ** 2);
const abs = (a: Z) => Math.hypot(a[0], a[1]);

/** khử Gauss chọn trụ toàn phần; cột không có trụ (mảnh mạch rời) lấy bằng 0 */
function gauss(rows: Z[][], n: number): Z[] {
  const at: number[] = [];
  const used = new Set<number>();
  for (let k = 0; k < rows.length; k++) {
    let [pr, pc, top] = [-1, -1, 1e-9];
    for (let r = k; r < rows.length; r++) for (let c = 0; c < n; c++) if (!used.has(c) && abs(rows[r][c]) > top) [pr, pc, top] = [r, c, abs(rows[r][c])];
    if (pr < 0) break;
    [rows[k], rows[pr]] = [rows[pr], rows[k]];
    used.add(pc);
    at.push(pc);
    for (let r = 0; r < rows.length; r++) {
      if (r === k || !abs(rows[r][pc])) continue;
      const f = div(rows[r][pc], rows[k][pc]);
      for (let c = 0; c <= n; c++) if (abs(rows[k][c])) rows[r][c] = sub(rows[r][c], mul(f, rows[k][c]));
    }
  }
  const x: Z[] = Array.from({length: n}, () => [0, 0]);
  at.forEach((c, k) => (x[c] = div(rows[k][n], rows[k][c])));
  return x;
}

const spot = (p: Pt) => `${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;
/** nút điện: các điểm nối bằng dây là một nút */
function nodes(c: Circuit): (p: Pt) => string {
  const up = new Map<string, string>();
  const root = (k: string): string => (up.has(k) && up.get(k) !== k ? root(up.get(k)!) : k);
  for (const w of c.wires) w.forEach((p) => up.set(root(spot(p)), root(spot(w[0]))));
  return (p) => root(spot(p));
}
/** nhánh lí tưởng V(a) − V(b) − z·i = e; `tie`: nhánh thứ cấp gắn với nhánh sơ cấp ngay trước nó */
interface Branch {
  q: Part;
  a: string;
  b: string;
  z: Z;
  e: number;
  tie?: number;
}
function branches(c: Circuit, st: CircuitState, w: number, on: (q: Part) => boolean): Branch[] {
  const N = nodes(c);
  return c.parts.flatMap((q): Branch[] => {
    const s = st.st[q.id];
    const [a, b, x, y] = [N(q.a), N(q.b), q.c && N(q.c), q.d && N(q.d)];
    const one = (z: Z, e = 0): Branch[] => [{q, a, b, z, e}];
    switch (q.kind) {
      case 'voltmeter': return [];
      case 'battery': case 'terminals': case 'ac': return one([s.r ?? 0, 0], s.e!);
      case 'switch': return s.closed ? one([0, 0]) : [];
      case 'spdt': return [{q, a, b: s.closed ? x! : b, z: [0, 0], e: 0}];
      case 'ammeter': case 'galvanometer': case 'fuse': return one([0, 0]);
      case 'capacitor': return w ? one([0, -1 / (w * s.c!)]) : [];
      case 'inductor': return one([s.r ?? 0, w * s.l!]);
      case 'pot': return [{q, a, b: x!, z: [s.r! * s.x!, 0], e: 0}, {q, a: x!, b, z: [s.r! * (1 - s.x!), 0], e: 0}];
      case 'transformer': return [{q, a, b, z: [0, 0], e: 0}, {q, a: x!, b: y!, z: [0, 0], e: 0, tie: s.n}];
      case 'diode': case 'led': return on(q) ? one([0.05, 0], q.kind === 'led' ? 2 : 0.7) : [];
      default: return one([s.r!, 0]);
    }
  });
}
function own(c: Circuit, st: CircuitState, w = 0) {
  const N = nodes(c);
  const names = [...new Set(c.parts.flatMap((q) => [q.a, q.b, q.c, q.d].filter((p): p is Pt => !!p).map(N)))];
  const V = (k: string) => names.indexOf(k);
  const diodes = c.parts.filter(isDiode);
  for (let mask = 0; mask < 1 << diodes.length; mask++) {
    const on = (q: Part) => !!(mask & (1 << diodes.indexOf(q)));
    const bs = branches(c, st, w, on);
    const n = names.length + bs.length;
    const row = (): Z[] => Array.from({length: n + 1}, (): Z => [0, 0]);
    const add = (r: Z[], k: number, v: Z) => (r[k] = [r[k][0] + v[0], r[k][1] + v[1]]);
    const rows = names.map((name) => ((r) => (bs.forEach((b, j) => (b.a === name && add(r, names.length + j, [1, 0]), b.b === name && add(r, names.length + j, [-1, 0]))), r))(row()));
    bs.forEach((b, j) => {
      const r = row();
      if (b.tie !== undefined) {
        // V₂ = n·V₁ và I₁ = −n·I₂
        const p = bs[j - 1];
        for (const [k, v] of [[b.a, 1], [b.b, -1], [p.a, -b.tie], [p.b, b.tie]] as const) add(r, V(k), [v, 0]);
        const t = row();
        add(t, names.length + j - 1, [1, 0]);
        add(t, names.length + j, [b.tie, 0]);
        rows.push(r, t);
        return;
      }
      if (bs[j + 1]?.tie !== undefined) return;
      add(r, V(b.a), [1, 0]);
      add(r, V(b.b), [-1, 0]);
      add(r, names.length + j, [-b.z[0], -b.z[1]]);
      r[n] = [b.e, 0];
      rows.push(r);
    });
    const x = gauss(rows, n);
    const u = (q: Part) => sub(x[V(N(q.a))], x[V(N(q.b))]);
    if (diodes.some((q) => (on(q) ? x[names.length + bs.findIndex((b) => b.q === q)][0] < -1e-9 : u(q)[0] > (q.kind === 'led' ? 2 : 0.7) + 1e-6))) continue;
    // hai đầu có nối dẫn điện với nhau không: không thì hiệu điện thế giữa chúng không xác định
    const up = new Map(names.map((k) => [k, k]));
    const root = (k: string): string => (up.get(k) === k ? k : root(up.get(k)!));
    bs.forEach((b) => up.set(root(b.a), root(b.b)));
    return {i: (q: Part) => ((j) => (j < 0 ? ([0, 0] as Z) : x[names.length + j]))(bs.findIndex((b) => b.q === q)), i2: (q: Part) => bs.flatMap((b, j) => (b.q === q ? [abs(x[names.length + j])] : [])), u, joined: (q: Part) => root(N(q.a)) === root(N(q.b))};
  }
  return null;
}

/** mọi mạch của hai bộ nét mẫu, đặt tên như khi dùng thật */
const all: [string, Circuit][] = [
  ...Object.entries(COMPLEX).map(([k, v]): [string, Circuit] => ((c) => (nameParts(c, []), [k, c]))(truth(v))),
  ...Object.entries({...CASES, ...PARTS}).flatMap(([k, v]): [string, Circuit][] => ((c) => (c ? [[k, c]] : []))(recognizeCircuit(v[0](pen(3)))?.circuit)),
];
const random = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** đặt mọi thanh trượt và khóa ngẫu nhiên */
const shake = (c: Circuit, rnd: () => number): P => ({
  ...Object.fromEntries(slidersOf(c).map((s) => [s.key, s.key.startsWith('fuse') ? s.max : s.min + Math.round((rnd() * (s.max - s.min)) / s.step) * s.step])),
  ...Object.fromEntries(c.parts.filter((q) => q.kind === 'switch' || q.kind === 'spdt').map((q) => [`${q.id}_k`, rnd() < (q.kind === 'spdt' ? 0.5 : 0.8) ? 1 : 0])),
});
const near = (x: number, y: number, rel: number, eps: number) => Math.abs(x - y) <= rel * Math.max(Math.abs(x), Math.abs(y)) + eps;

/** mạch viết theo tên nút */
const net = (...rows: [string, PartKind, ...string[]][]): Circuit => {
  const at = (n: string): Pt => ({x: 50 * n.charCodeAt(0), y: 50 * (n.charCodeAt(1) || 0)});
  return {wires: [], parts: rows.map(([id, kind, a, b, c, d]): Part => ({id, kind, name: id, a: at(a), b: at(b), ...(c ? {c: at(c)} : {}), ...(d ? {d: at(d)} : {})}))};
};
const start = (c: Circuit, more: P = {}): P => ({...Object.fromEntries(slidersOf(c).map((s) => [s.key, s.value])), ...Object.fromEntries(c.parts.filter((q) => q.kind === 'switch').map((q) => [`${q.id}_k`, 1])), ...more});

describe('so với phép giải riêng, thanh trượt và khóa đặt ngẫu nhiên', () => {
  it('dòng qua mọi linh kiện và số chỉ mọi vôn kế đều khớp', () => {
    const wrong: string[] = [];
    let compared = 0;
    all.forEach(([name, c], n) => {
      const model = circuitModel(c);
      const rnd = random(1000 + n);
      for (let k = 0; k < 8; k++) {
        const p = shake(c, rnd);
        const st = model(p);
        if (st.mode === 'mixed' || st.short || st.blown.length) continue;
        const w = st.mode === 'ac' ? 2 * Math.PI * Object.values(st.st).find((s) => s.f)!.f! : 0;
        const mine = own(c, st, w);
        if (!mine) {
          wrong.push(`${name}: phép giải riêng không có nghiệm`);
          continue;
        }
        const iron = c.parts.some((q) => q.kind === 'transformer');
        for (const q of c.parts) {
          const [i, u] = [st.sol.i[q.id], st.sol.u[q.id]];
          if (!Number.isFinite(i) || !Number.isFinite(u)) wrong.push(`${name}/${q.name}: không hữu hạn`);
          if (q.kind === 'voltmeter') {
            if (mine.joined(q) && !st.wiring.starved.length && !near(Math.abs(u), abs(mine.u(q)), 0.01, 0.01)) wrong.push(`${name}/${q.name}: U ${u} thay vì ${mine.u(q)}`);
            continue;
          }
          // máy biến áp thật có dòng từ hóa ở cuộn sơ cấp: chỉ so phần thứ cấp
          if (iron && !isLoad(q)) continue;
          const [x, y] = q.kind === 'pot' ? [Math.max(...st.sol.i2[q.id].map(Math.abs)), Math.max(...mine.i2(q))] : [Math.abs(i), abs(mine.i(q))];
          if (!near(x, y, 0.01, 2e-5)) wrong.push(`${name}/${q.name}: I ${x} thay vì ${y}`);
          compared++;
        }
        if (st.mode === 'ac' && st.src && !iron && st.I > 1e-6) {
          const i = mine.i(st.src);
          const want = (Math.atan2(-i[1], -i[0]) * -180) / Math.PI;
          if (Math.abs(((phase(st, st.src) - want + 540) % 360) - 180) > 1) wrong.push(`${name}: φ ${phase(st, st.src)} thay vì ${want}`);
        }
      }
    });
    expect(wrong).toEqual([]);
    expect(compared).toBeGreaterThan(1500);
  }, 60000);

  it('định luật nút tại từng điểm dây (số hạt vào bằng số hạt ra) và công suất phát bằng công suất tiêu thụ', () => {
    const wrong: string[] = [];
    all.forEach(([name, c], n) => {
      const model = circuitModel(c);
      const rnd = random(77 + n);
      for (let k = 0; k < 4; k++) {
        const st = model(shake(c, rnd));
        if (st.short || st.blown.length) continue;
        const nows: Pick<Solution, 'i' | 'u' | 'i2' | 'u2' | 'wire'>[] = st.mode === 'dc' ? [st.sol as Solution] : [0.001, 0.0063].map((t) => read(c, (st.ph ?? st.avg)!.at(t)));
        for (const s of nows) {
          const sum = new Map<string, number>();
          const out = (p: Pt, v: number) => sum.set(spot(p), (sum.get(spot(p)) ?? 0) + v);
          c.wires.forEach((w, a) => w.slice(1).forEach((q, j) => (out(w[j], s.wire[a][j]), out(q, -s.wire[a][j]))));
          for (const q of c.parts) {
            const [x, y] = s.i2[q.id] ?? [s.i[q.id], 0];
            if (q.kind === 'pot') (out(q.a, x), out(q.c!, y - x), out(q.b, -y));
            else if (q.kind === 'spdt') (out(q.a, x + y), out(q.b, -x), out(q.c!, -y));
            else if (q.kind === 'transformer') (out(q.a, x), out(q.b, -x), out(q.c!, y), out(q.d!, -y));
            else (out(q.a, s.i[q.id]), out(q.b, -s.i[q.id]));
          }
          const top = Math.max(1e-3, ...Object.values(s.i).map(Math.abs));
          for (const [at, v] of sum) if (Math.abs(v) > 2e-3 * top) wrong.push(`${name}: nút ${at} lệch ${v} A`);
        }
        const pw = (q: Part) => (st.ph ? st.ph.p[q.id] : st.avg ? st.avg.p[q.id] : st.sol.i2[q.id] ? st.sol.i2[q.id].reduce((t, i, j) => t + i * st.sol.u2[q.id][j], 0) : st.sol.i[q.id] * st.sol.u[q.id]);
        const total = c.parts.reduce((t, q) => t + pw(q), 0);
        const made = c.parts.filter(isSource).reduce((t, q) => t + Math.abs(pw(q)), 0);
        if (Math.abs(total) > 0.02 * made + 1e-4) wrong.push(`${name}: công suất lệch ${total} W trên ${made} W`);
      }
    });
    expect(wrong).toEqual([]);
  }, 60000);
});

describe('cách mắc và điện trở tương đương', () => {
  /** gộp nối tiếp, song song trên đồ thị của phép giải riêng; null: mạng không gộp được */
  const merge = (bs: Branch[], src: Branch): number | null => {
    let es = bs.filter((b) => b !== src && b.a !== b.b).map((b) => ({a: b.a, b: b.b, r: b.z[0]}));
    const same = (x: string, y: string) => (es = es.map((e) => ({...e, a: e.a === x ? y : e.a, b: e.b === x ? y : e.b})).filter((e) => e.a !== e.b));
    let [A, B] = [src.a, src.b];
    for (let e; (e = es.find((x) => x.r === 0)); ) {
      const [x, y] = [e.a, e.b];
      es.splice(es.indexOf(e), 1);
      if (A === x) A = y;
      if (B === x) B = y;
      same(x, y);
    }
    for (let go = true; go; ) {
      go = false;
      for (const n of new Set(es.flatMap((e) => [e.a, e.b]))) {
        if (n === A || n === B) continue;
        const at = es.filter((e) => e.a === n || e.b === n);
        if (at.length > 2) continue;
        es = es.filter((e) => !at.includes(e));
        if (at.length === 2) {
          const [x, y] = at.map((e) => (e.a === n ? e.b : e.a));
          if (x !== y) es.push({a: x, b: y, r: at[0].r + at[1].r});
        }
        go = true;
        break;
      }
      for (const e of es) {
        const f = es.find((x) => x !== e && ((x.a === e.a && x.b === e.b) || (x.a === e.b && x.b === e.a)));
        if (!f) continue;
        es = [...es.filter((x) => x !== e && x !== f), {...e, r: (e.r * f.r) / (e.r + f.r)}];
        go = true;
        break;
      }
    }
    return es.length === 1 ? es[0].r : null;
  };
  /** tính điện trở theo đúng dòng chữ hiện ra: "R₁ nt [R₂ ∥ (R₃ nt R₄)]" */
  const evaluate = (s: string, ohm: (name: string) => number): number => {
    const words = s.match(/[^\s()[\]{}]+(?:\((?:MC|CN)\))?|[()[\]{}]/g)!;
    const group = (): number => {
      const xs = [atom()];
      let op = '';
      while (words[0] === 'nt' || words[0] === '∥') {
        const got = words.shift()!;
        if (op && op !== got) throw new Error(`lẫn nt và ∥ trong một ngoặc: ${s}`);
        op = got;
        xs.push(atom());
      }
      return op === '∥' ? 1 / xs.reduce((t, x) => t + 1 / x, 0) : xs.reduce((t, x) => t + x, 0);
    };
    const atom = (): number => {
      const w = words.shift()!;
      if (!'([{'.includes(w)) return ohm(w);
      const v = group();
      words.shift();
      return v;
    };
    const v = group();
    if (words.length) throw new Error(`thừa ngoặc: ${s}`);
    return v;
  };

  it('dòng chữ cách mắc tính ra đúng điện trở tương đương; chỉ nói mạch cầu khi thật sự không gộp được', () => {
    const wrong: string[] = [];
    const bridges = new Set<string>();
    let compared = 0;
    all.forEach(([name, c], n) => {
      const srcs = c.parts.filter(isSource);
      if (srcs.length !== 1 || c.parts.some((q) => isDiode(q) || q.kind === 'ac' || q.kind === 'transformer')) return;
      const model = circuitModel(c);
      const rnd = random(5 + n);
      for (let k = 0; k < 6; k++) {
        const st = model(shake(c, rnd));
        if (st.short || st.blown.length || st.wiring.starved.length || st.wiring.robbed.length || !(st.I > 1e-6)) continue;
        const bs = branches(c, st, 0, () => false);
        const want = merge(bs, bs.find((b) => b.q === srcs[0])!);
        if (st.arr === null || st.wiring.middle.length) {
          if (st.arr === null && want !== null) wrong.push(`${name}: gộp được (${want} Ω) mà không ghi cách mắc`);
          if (!wayOf(c, st).includes('mạch cầu')) wrong.push(`${name}: không nói là mạch cầu: ${wayOf(c, st)}`);
          bridges.add(name);
          continue;
        }
        const got = evaluate(st.arr, (id) => {
          const [, base, end] = id.match(/^(.*?)(?:\((MC|CN)\))?$/)!;
          const q = c.parts.find((x) => x.name === base)!;
          const s = st.st[q.id];
          return end === 'MC' ? s.r! * s.x! : end === 'CN' ? s.r! * (1 - s.x!) : s.r ?? 0;
        });
        if (want === null || !near(got, want, 0.01, 0.01)) wrong.push(`${name}: ${st.arr} = ${got} Ω, đúng là ${want} Ω`);
        if (!near(st.U / st.I, got, 0.01, 0.02)) wrong.push(`${name}: U/I = ${st.U / st.I}, cách mắc cho ${got}`);
        compared++;
      }
    });
    expect(wrong).toEqual([]);
    expect(compared).toBeGreaterThan(60);
    expect([...bridges].some((x) => x.includes('Wheatstone') || x.includes('cầu năm'))).toBe(true);
  });
});

describe('các trường hợp phải báo đúng nguyên nhân', () => {
  const see = (c: Circuit, more: P = {}) => circuitModel(c)(start(c, more));
  it('vôn kế mắc nối tiếp, ampe kế mắc song song', () => {
    const v = see(net(['E', 'battery', 'A', 'G'], ['V', 'voltmeter', 'A', 'B'], ['Đ', 'lamp', 'B', 'G']));
    expect(v.sol.u.V).toBeCloseTo(12, 2);
    expect(Math.abs(v.sol.i.Đ)).toBeLessThan(1e-6);
    expect(v.wiring.starved.length).toBe(1);
    expect(v.status).toMatch(/[Vv]ôn kế.*nối tiếp/);
    const a = see(net(['E', 'battery', 'A', 'G'], ['R', 'resistor', 'A', 'B'], ['Đ', 'lamp', 'B', 'G'], ['A₁', 'ammeter', 'B', 'G']), {R_r: 24});
    expect(a.sol.i['A₁']).toBeCloseTo(0.5, 3);
    expect(Math.abs(a.sol.i.Đ)).toBeLessThan(1e-4);
    expect(a.status).toMatch(/[Aa]mpe kế.*song song/);
  });
  it('ampe kế mắc thẳng vào hai cực là đoản mạch; khóa mở nhánh ấy ra thì hết', () => {
    const c = net(['E', 'battery', 'A', 'G'], ['R', 'resistor', 'A', 'G'], ['K', 'switch', 'A', 'B'], ['A₁', 'ammeter', 'B', 'G']);
    expect(see(c).short).toBe(true);
    const open = see(c, {K_k: 0});
    expect(open.short).toBe(false);
    expect(open.sol.i.R).toBeCloseTo(1.2, 3);
  });
  it('hai nguồn ngược nhau: nguồn mạnh nạp cho nguồn yếu; bằng nhau thì không có dòng', () => {
    const c = net(['E₁', 'battery', 'A', 'G'], ['R', 'resistor', 'A', 'B'], ['E₂', 'battery', 'B', 'G']);
    const st = see(c, {'E₁_e': 12, 'E₂_e': 4, R_r: 16});
    expect(st.sol.i.R).toBeCloseTo(0.5, 3);
    expect(st.sol.i['E₂']).toBeCloseTo(0.5, 3);
    const calm = see(c, {'E₁_e': 9, 'E₂_e': 9});
    expect(Math.abs(calm.sol.i.R)).toBeLessThan(1e-9);
    expect(calm.status).not.toContain('Mạch hở');
    // lời kể: nguồn được nạp, nguồn cùng đẩy, nguồn hở không có dòng là ba chuyện khác nhau
    const srcs = c.parts.filter((q) => q.kind === 'battery');
    const say = (e1: number, e2: number) => sourceTell(srcs, {i: {'E₁': e1, 'E₂': e2}} as unknown as Solution, 1);
    expect(say(-0.5, 0.5)).toMatch(/E₁ mạnh hơn .* E₂ được nạp/);
    expect(say(-0.5, -0.5)).toMatch(/E₁ và nguồn E₂ cùng đẩy/);
    expect(say(-0.4, 0)).toBe('Chỉ nguồn E₁ đẩy dòng vào mạch, nguồn E₂ không có dòng chạy qua');
  });
  it('lời "Bản chất" chỉ nói tới thứ có trong mạch', () => {
    const ring = (...kinds: PartKind[]) => kinds.map((k, i): [string, PartKind, string, string] => [`${k}${i}`, k, 'ABCDEF'[i], 'ABCDEF'[(i + 1) % kinds.length]]);
    const why = (...kinds: PartKind[]) => ((c) => whyOf(c, modeOf(c)))(net(...ring(...kinds)));
    expect(why('battery', 'lamp')).toBe('Mạch khép kín thì dòng điện đi từ cực dương của nguồn, qua các linh kiện rồi về cực âm.');
    expect(why('battery', 'switch', 'lamp')).toContain('Khóa mở');
    expect(why('battery', 'resistor', 'lamp')).toContain('Chỉ có một đường đi');
    expect(why('battery', 'resistor', 'capacitor')).toContain('nạp hoặc phóng');
    for (const w of [why('ac', 'lamp', 'capacitor'), why('ac', 'resistor', 'inductor'), why('ac', 'lamp')]) expect(w).not.toMatch(/cực dương|Khóa|khóa/);
    expect(why('battery', 'resistor', 'led')).toContain('LED chỉ cho dòng');
    expect(why('ac', 'lamp', 'switch')).toContain('Khóa mở');
    expect(why('ac', 'diode', 'lamp')).toContain('nhánh có diode chỉ có dòng một chiều');
    expect(((c) => whyOf(c, 'dc'))(net(['E', 'battery', 'A', 'G'], ['R₁', 'resistor', 'A', 'G'], ['R₂', 'resistor', 'A', 'G']))).toContain('Gặp chỗ rẽ');
    expect(why('battery', 'battery', 'lamp', 'voltmeter')).not.toContain('Gặp chỗ rẽ');
  });
  it('hai tụ nối tiếp chia hiệu điện thế theo 1/C; tụ song song với đèn thì đèn vẫn sáng', () => {
    const st = see(net(['E', 'battery', 'A', 'G'], ['R', 'resistor', 'A', 'B'], ['C₁', 'capacitor', 'B', 'C'], ['C₂', 'capacitor', 'C', 'G']), {'C₁_c': 100, 'C₂_c': 300});
    expect(st.sol.u['C₁']).toBeCloseTo(9, 1);
    expect(st.sol.u['C₂']).toBeCloseTo(3, 1);
    expect(st.blocked).toBe(true);
    const on = see(net(['E', 'battery', 'A', 'G'], ['R', 'resistor', 'A', 'B'], ['C', 'capacitor', 'B', 'G'], ['Đ', 'lamp', 'B', 'G']), {R_r: 12, Đ_r: 12});
    expect(on.sol.i.Đ).toBeCloseTo(0.5, 3);
    expect(on.sol.u.C).toBeCloseTo(6, 2);
  });
  it('cầu cân bằng: điện kế chỉ 0; lệch thì đúng dòng tính bằng tay', () => {
    const c = net(['E', 'battery', 'A', 'G'], ['R₁', 'resistor', 'A', 'B'], ['R₂', 'resistor', 'B', 'G'], ['R₃', 'resistor', 'A', 'C'], ['R₄', 'resistor', 'C', 'G'], ['G', 'galvanometer', 'B', 'C']);
    const r = {E_e: 12, 'R₁_r': 10, 'R₂_r': 20, 'R₃_r': 30};
    expect(Math.abs(see(c, {...r, 'R₄_r': 60}).sol.i.G)).toBeLessThan(1e-6);
    // điện kế 0 Ω: (10 ∥ 30) nt (20 ∥ 20) = 7,5 + 10; I = 12/17,5; I_G = I·30/40 − I/2
    expect(see(c, {...r, 'R₄_r': 20}).sol.i.G).toBeCloseTo((12 / 17.5) * 0.25, 3);
  });
  it('ở hai đầu mọi thanh trượt, khi mọi khóa mở và khi có linh kiện rời khỏi mạch: số luôn hữu hạn', () => {
    for (const [name, c0] of all) {
      const c: Circuit = {parts: [...c0.parts, {id: 'xa', kind: 'lamp', name: 'Đx', a: {x: 9000, y: 9000}, b: {x: 9100, y: 9000}}], wires: c0.wires};
      const model = circuitModel(c);
      const ss = slidersOf(c);
      for (const f of ['min', 'max'] as const)
        for (const k of [0, 1]) {
          const st = model({...Object.fromEntries(ss.map((s) => [s.key, s[f]])), ...Object.fromEntries(c.parts.map((q) => [`${q.id}_k`, k]))});
          for (const q of c.parts) expect(Number.isFinite(st.sol.i[q.id]) && Number.isFinite(st.sol.u[q.id]), `${name}/${q.name} ${f}`).toBe(true);
          expect(st.sol.i.xa).toBeCloseTo(0, 9);
        }
    }
  }, 60000);
});
