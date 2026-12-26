/** Bố cục và thao tác của mô hình mạch: nhãn không đè nhau, không đè linh kiện, không bị mép cắt; mọi linh kiện chọn được, kéo được tới hai đầu; lời kể ngắn và đổi theo hiện tượng */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {gripsOf, solveGripAll} from '../engines/families/HandControl';
import {overlap, textWidth, type Box} from '../utils/circuit/layout';
import type {Circuit, Pt} from '../utils/circuit/netlist';
import {circuitModel} from '../utils/circuit/model';
import {circuitScene} from '../utils/circuit/scene';
import {nameParts, recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {speechText} from '../utils/narrate';
import type {Shape} from '../utils/presets/types';
import {CASES, PARTS, pen} from './circuitInk.fixture';
import {COMPLEX, truth} from './complexInk.fixture';

const all: [string, Circuit][] = [
  ...Object.entries(COMPLEX).map(([k, v]): [string, Circuit] => ((c) => (nameParts(c, []), [k, c]))(truth(v))),
  ...Object.entries({...CASES, ...PARTS}).flatMap(([k, v]): [string, Circuit][] => ((c) => (c ? [[k, c]] : []))(recognizeCircuit(v[0](pen(3)))?.circuit)),
];
const scenes = all.map(([name, c]) => ({name, c, d: circuitScene(c)}));
const partOf = (c: Circuit, id: string) => c.parts.find((q) => q.id === id)!;
type Text = Extract<Shape, {t: 'text'}>;
/** khung nét chữ: cao bằng chữ hoa, không tính khoảng trống trên dưới dòng */
const inkOf = (q: Text): Box => {
  const [w, s] = [textWidth(q.s, q.size ?? 12), q.size ?? 12];
  const l = q.anchor === 'start' ? q.x : q.anchor === 'end' ? q.x - w : q.x - w / 2;
  return [l, q.y - s * 0.74, l + w, q.y + s * 0.12];
};
const solidOf = (q: Shape): Box[] => {
  // hình tròn: lấy hình vuông nội tiếp, góc của hình vuông ngoại tiếp là chỗ trống
  if (q.t === 'circle' && q.r >= 12 && (q.o ?? 1) === 1) return [[q.cx - q.r * 0.72, q.cy - q.r * 0.72, q.cx + q.r * 0.72, q.cy + q.r * 0.72]];
  if (q.t !== 'poly' || !q.close || !q.fill || (q.o ?? 1) < 1) return [];
  const [xs, ys] = [q.pts.map((p) => p[0]), q.pts.map((p) => p[1])];
  return [[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]];
};
const on = (d: ReturnType<typeof circuitScene>, k: number) => ({...initialP(d), ...Object.fromEntries((d.toggles ?? []).map((q) => [q.key, k]))});

describe('chữ trên hình', () => {
  it('không đè nhau, không đè linh kiện, không bị mép cắt, với mọi linh kiện đang xem và mọi trạng thái khóa', () => {
    const wrong = new Set<string>();
    let seen = 0;
    for (const {name, c, d} of scenes)
      for (const [sel] of d.choices?.[0].options ?? [['', '']])
        for (const k of [1, 0]) {
          const shapes = d.draw(on(d, k), 1, {...initialS(d), sel});
          const texts = shapes.filter((q): q is Text => q.t === 'text' && !!q.s.trim());
          const boxes = texts.map(inkOf);
          const solids = shapes.flatMap(solidOf);
          // dây dẫn và thanh kéo: từng đoạn thẳng thành một khung mảnh
          const bars = shapes.flatMap((q): [string, Box][] => {
            const flat = (what: string, x: [number, number], y: [number, number], r: number): [string, Box] => [what, [Math.min(x[0], y[0]) - r, Math.min(x[1], y[1]) - r, Math.max(x[0], y[0]) + r, Math.max(x[1], y[1]) + r]];
            if (q.t === 'poly' && q.stroke === '#8A5A33') return q.pts.slice(1).map((e, j) => flat('dây', q.pts[j], e, 2));
            return q.t === 'line' && q.stroke === '#7C5A1E' ? [flat('thanh kéo', [q.x1, q.y1], [q.x2, q.y2], 5)] : [];
          });
          texts.forEach((q, i) => {
            const b = boxes[i];
            if ((q.size ?? 0) >= 14) for (const [what, s] of bars) if (Math.min(b[2] - 2, s[2]) > Math.max(b[0] + 2, s[0]) && Math.min(b[3] - 1, s[3]) > Math.max(b[1] + 1, s[1]) && !c.parts.some((x) => x.name === q.s)) wrong.add(`${name}/${sel}: "${q.s}" đè ${what}`);
            if (b[0] < 0 || b[1] < 0 || b[2] > d.viewBox[0] || b[3] > d.viewBox[1]) wrong.add(`${name}: "${q.s}" ra ngoài mép (${b.map(Math.round)})`);
            for (let j = 0; j < i; j++) if (overlap(b, boxes[j]) > 6) wrong.add(`${name}: "${q.s}" đè "${texts[j].s}"`);
            // tên viết trong mặt đồng hồ là phần của chính linh kiện
            if ((q.size ?? 0) >= 14 && !c.parts.some((x) => x.name === q.s)) for (const s of solids) if (overlap(b, s) > 12) wrong.add(`${name}: "${q.s}" đè linh kiện (${s.map(Math.round)})`);
            seen++;
          });
        }
    expect([...wrong]).toEqual([]);
    expect(seen).toBeGreaterThan(3000);
  }, 60000);
});

describe('thao tác', () => {
  it('chạm được từng linh kiện: khóa thì đóng, mở; linh kiện khác thì được chọn', () => {
    for (const {name, c, d} of scenes) {
      const p = initialP(d);
      const s = {...initialS(d), sel: ''};
      const hits = new Set<string>();
      for (let x = 0; x < d.viewBox[0]; x += 5) for (let y = 0; y < d.viewBox[1]; y += 5) ((h) => h && hits.add(String(h[0] === 'sel' ? h[1] : h[0])))(d.tap!(x, y, p, s));
      for (const q of c.parts) expect(hits.has(q.kind === 'switch' || q.kind === 'spdt' ? `${q.id}_k` : q.id), `${name}/${q.name}`).toBe(true);
      const K = c.parts.find((q) => q.kind === 'switch');
      if (K) {
        const at = (v: number) => {
          for (let x = 0; x < d.viewBox[0]; x += 5) for (let y = 0; y < d.viewBox[1]; y += 5) ((h) => h?.[0] === `${K.id}_k` && expect(h[1]).toBe(1 - v))(d.tap!(x, y, {...p, [`${K.id}_k`]: v}, s));
        };
        at(0);
        at(1);
      }
    }
  }, 60000);

  it('tay đặt lên vật của linh kiện đang xem kéo đúng đại lượng của nó, đi một chiều và tới được hai đầu', () => {
    let held = 0;
    for (const {name, c, d} of scenes) {
      const p = initialP(d);
      for (const [sel] of d.choices?.[0].options ?? []) {
        const s = {...initialS(d), sel};
        const g = gripsOf(d, s)[0];
        const mine = d.sliders!.filter((q) => q.key.startsWith(`${sel}_`));
        if (!mine.length) continue;
        expect(g.key.startsWith(`${sel}_`), `${name}/${sel}: cầm ${g.key}`).toBe(true);
        const sl = d.sliders!.find((q) => q.key === g.key)!;
        const at = (f: number) => (g.at as (p: Record<string, number>, s: Record<string, string>, t: number) => [number, number])({...p, [g.key]: sl.min + (sl.max - sl.min) * f}, s, 0);
        const [a, b] = [at(0), at(1)];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        expect(L, `${name}/${sel}: quãng kéo`).toBeGreaterThan(30);
        for (const q of [a, b]) expect(q[0] > 0 && q[0] < d.viewBox[0] && q[1] > 0 && q[1] < d.viewBox[1], `${name}/${sel} ra ngoài hình`).toBe(true);
        let last = -1;
        for (let f = 0; f <= 1.001; f += 0.1) {
          const q = at(Math.min(1, f));
          const along = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L;
          expect(along, `${name}/${sel}`).toBeGreaterThan(last);
          last = along;
        }
        // kéo quá đầu một chút thì vẫn dừng đúng ở giá trị nhỏ nhất, lớn nhất
        const past = (e: [number, number], k: number): [number, number] => [e[0] + ((b[0] - a[0]) / L) * k, e[1] + ((b[1] - a[1]) / L) * k];
        expect(solveGripAll(d, p, s, past(a, -6), 0, g)[g.key], `${name}/${sel} đầu nhỏ`).toBeCloseTo(sl.min, 3);
        expect(solveGripAll(d, p, s, past(b, 6), 0, g)[g.key], `${name}/${sel} đầu lớn`).toBeCloseTo(sl.max, 3);
        held++;
      }
      // con chạy lúc nào cũng cầm được, dù đang xem linh kiện khác
      const pot = c.parts.find((q) => q.kind === 'pot');
      if (pot) for (const [sel] of d.choices![0].options) expect(gripsOf(d, {...initialS(d), sel}).some((g) => g.key === `${pot.id}_x`), `${name}/${sel}`).toBe(true);
    }
    expect(held).toBeGreaterThan(100);
  }, 60000);

  it('bảng số chỉ hiện số đo riêng của linh kiện đang xem, đồng hồ và mạch chính thì luôn hiện', () => {
    for (const {name, c, d} of scenes)
      for (const [sel] of d.choices?.[0].options ?? []) {
        const rows = d.readouts!.filter((r) => !r.when || r.when[1].includes(sel)).map((r) => r.label);
        const extra = c.parts.filter((q) => ['ammeter', 'voltmeter', 'galvanometer'].includes(q.kind)).length + 4 * c.parts.filter((q) => q.kind === 'transformer').length;
        expect(rows.length - extra, `${name}/${partOf(c, sel).name}: ${rows.join(' | ')}`).toBeLessThanOrEqual(8);
      }
  });
});

describe('hạt mang điện', () => {
  const P = (x: number, y: number) => ({x, y});
  // cực dương ở phía trên bên trái: ngoài nguồn, dòng đi sang phải ở dây trên; R₁ ∥ R₂ ở bên phải
  const c: Circuit = {
    parts: [{id: 'E', kind: 'battery', name: 'E', a: P(0, 80), b: P(0, 100)}, {id: 'R1', kind: 'resistor', name: 'R₁', a: P(200, 60), b: P(200, 120)}, {id: 'R2', kind: 'resistor', name: 'R₂', a: P(320, 60), b: P(320, 120)}, {id: 'K', kind: 'switch', name: 'K', a: P(230, 0), b: P(270, 0)}],
    wires: [[P(0, 80), P(0, 0), P(200, 0)], [P(200, 0), P(200, 60)], [P(200, 0), P(230, 0)], [P(270, 0), P(320, 0), P(320, 60)], [P(320, 120), P(320, 180), P(200, 180)], [P(200, 120), P(200, 180)], [P(200, 180), P(0, 180), P(0, 100)]],
  };
  const d = circuitScene(c);
  const p = {...initialP(d), R1_r: 20, R2_r: 20, K_k: 1};
  const dots = (q: Record<string, number>, t: number) => d.draw(q, t, initialS(d)).filter((x): x is Extract<Shape, {t: 'circle'}> => x.t === 'circle' && x.r === 3.4);
  const top = Math.min(...dots(p, 0).map((q) => q.cy));
  /** quãng đường hạt đi được trong 0,02 s ở dây trên (y nhỏ nhất), dương khi sang phải; `lo`, `hi`: khoảng x đang nhìn */
  const move = (q: Record<string, number>, lo: number, hi: number) => {
    const row = (t: number) => dots(q, t).filter((x) => Math.abs(x.cy - top) < 1 && x.cx > lo && x.cx < hi).map((x) => x.cx);
    d.draw(q, 0, initialS(d));
    const a = row(0.5);
    const b = row(0.52);
    return Math.min(...a.map((x) => Math.min(...b.map((y) => (y > x - 0.01 ? y - x : 99)))));
  };
  it('chạy từ cực dương ra mạch ngoài, nhanh theo dòng của từng nhánh; nhánh hở thì đứng yên', () => {
    const xs = d.draw(p, 0, initialS(d)).filter((q): q is Extract<Shape, {t: 'poly'}> => q.t === 'poly' && q.stroke === '#8A5A33').map((q) => q.pts);
    const [left, mid] = [xs[0][1][0], xs[0][2][0]];
    const main = move(p, left + 5, mid - 30);
    const branch = move(p, xs[3][0][0] + 2, xs[3][1][0] - 2);
    expect(main).toBeGreaterThan(0.2);
    expect(branch / main).toBeCloseTo(0.5, 1);
    const open = {...p, K_k: 0};
    expect(move(open, left + 5, mid - 30)).toBeGreaterThan(0.2);
    expect(dots(open, 1).filter((q) => q.cx > mid + 10 && Math.abs(q.cy - top) < 1)).toHaveLength(0);
  });
});

describe('lời kể cho học sinh khiếm thị', () => {
  const says = (d: ReturnType<typeof circuitScene>, k: number, t = 12) => d.tell!(on(d, k), t, initialS(d));
  it('nhiều nhất hai câu, dưới 180 kí tự, không dựa vào màu hay hình, đọc lên không còn kí hiệu lạ', () => {
    for (const {name, d} of scenes)
      for (const k of [0, 1])
        for (const t of [0, 0.5, 12]) {
          const s = says(d, k, t);
          expect(s.length, `${name}: ${s}`).toBeGreaterThan(30);
          expect(s.length, `${name}: ${s}`).toBeLessThan(180);
          expect(s.match(/[.!?](?= |$)/g)!.length, `${name}: ${s}`).toBeLessThanOrEqual(2);
          expect(s, name).not.toMatch(/như hình|hình bên|màu|NaN|undefined|\d+ ?(A|V|W|Ω)\b/);
          expect(speechText(s), name).not.toMatch(/[Ωµ∥₀-₉]/);
        }
  });
  it('đổi khi gạt khóa, đứng yên khi mạch đã ổn định', () => {
    for (const {name, c, d} of scenes) {
      if (c.parts.some((q) => q.kind === 'switch')) expect(says(d, 0), name).not.toBe(says(d, 1));
      expect(says(d, 1, 12), name).toBe(says(d, 1, 12.5));
    }
  });
  it('kể đường đi đúng thứ tự dòng điện gặp từng linh kiện, đảo cực nguồn thì thứ tự đảo theo', () => {
    const P = (x: number, y: number) => ({x, y});
    const loop = (flip: boolean): Circuit => ({
      parts: [{id: 'E', kind: 'battery', name: 'E', ...(flip ? {a: P(0, 60), b: P(0, 40)} : {a: P(0, 40), b: P(0, 60)})}, {id: 'A', kind: 'ammeter', name: 'A', a: P(40, 0), b: P(80, 0)}, {id: 'R1', kind: 'resistor', name: 'R₁', a: P(200, 30), b: P(200, 70)}, {id: 'R2', kind: 'resistor', name: 'R₂', a: P(80, 100), b: P(40, 100)}],
      wires: [[P(0, 40), P(0, 0), P(40, 0)], [P(80, 0), P(200, 0), P(200, 30)], [P(200, 70), P(200, 100), P(80, 100)], [P(40, 100), P(0, 100), P(0, 60)]],
    });
    const say = (flip: boolean) => ((d) => d.tell!(initialP(d), 0, initialS(d)))(circuitScene(loop(flip)));
    expect(say(false)).toContain('qua ampe kế A, R₁ và R₂, về cực âm');
    expect(say(true)).toContain('qua R₂, R₁ và ampe kế A, về cực âm');
  });
  it('nói đúng hiện tượng: đèn nào sáng hơn vì sao, linh kiện nào ngừng, tụ đang nạp', () => {
    const P = (x: number, y: number) => ({x, y});
    const lamps: Circuit = {parts: [{id: 'E', kind: 'battery', name: 'E', a: P(0, 40), b: P(0, 60)}, {id: 'a', kind: 'lamp', name: 'Đ₁', a: P(40, 0), b: P(80, 0)}, {id: 'b', kind: 'lamp', name: 'Đ₂', a: P(120, 0), b: P(160, 0)}], wires: [[P(0, 40), P(0, 0), P(40, 0)], [P(80, 0), P(120, 0)], [P(160, 0), P(200, 0), P(200, 100), P(0, 100), P(0, 60)]]};
    const d = circuitScene(lamps);
    const say = (a: number, b: number) => d.tell!({...initialP(d), a_r: a, b_r: b}, 0, initialS(d));
    expect(say(6, 18)).toContain('Đèn Đ₂ sáng hơn đèn Đ₁ vì hai đèn có cùng dòng mà Đ₂ có điện trở lớn hơn');
    expect(say(12, 12)).toContain('sáng như nhau');
    const store = scenes.find((q) => q.name.startsWith('nạp phóng tụ'))!.d;
    expect(says(store, 1, 0)).toContain('đang nạp');
    // ba nhánh đèn, LED, động cơ, mỗi nhánh một khóa: khóa mở là lí do tắt, không đổ cho LED; điện trở 470 Ω chỉ ở nhánh LED
    const forks = scenes.find((q) => q.name.startsWith('ba nhánh song song'))!;
    const s0 = initialS(forks.d);
    const only = (...open: string[]) => ({...on(forks.d, 1), ...Object.fromEntries(open.map((n) => [`${forks.c.parts.find((q) => q.name === n)!.id}_k`, 0]))});
    const [kLed, kMotor] = ['led', 'motor'].map((kind) => forks.c.parts.filter((q) => q.kind === 'switch').find((k) => circuitModel(forks.c)(on(forks.d, 1)).wiring.behind(k).some((x) => x.kind === kind))!.name);
    const shut = forks.d.tell!(only(kLed, kMotor), 0, s0);
    expect(shut).toMatch(/đang mở, vì thế .*LED.* không có dòng/);
    expect(shut).not.toMatch(/chưa đủ hiệu điện thế|ngược chiều/);
    expect(shut).toMatch(/[Đđ]èn Đ .*sáng/);
    expect(forks.d.tell!(on(forks.d, 1), 0, s0)).toMatch(/quay (nhanh|chậm)/);
    expect((forks.d.sliders ?? []).filter((q) => q.unit === 'Ω' && q.value === 470)).toHaveLength(1);
    const three = scenes.find((q) => q.name.startsWith('mười hai'))!;
    const k2 = three.c.parts.find((q) => q.name === 'K₂')!;
    expect(three.d.tell!({...on(three.d, 1), [`${k2.id}_k`]: 0}, 0, initialS(three.d))).toMatch(/Khóa K₂ đang mở, vì thế .*Đ₂.* không có dòng/);
  });
});

it('một khung hình của mạch mười sáu linh kiện tính dưới 6 ms', () => {
  const {d} = scenes.find((q) => q.name.startsWith('mười sáu'))!;
  const s = initialS(d);
  const ms: number[] = [];
  for (let k = 0; k < 120; k++) {
    const a = performance.now();
    d.tell!(on(d, 1), k / 60, s);
    d.draw(on(d, 1), k / 60, s);
    ms.push(performance.now() - a);
  }
  expect(ms.sort((x, y) => x - y)[60]).toBeLessThan(6);
});
