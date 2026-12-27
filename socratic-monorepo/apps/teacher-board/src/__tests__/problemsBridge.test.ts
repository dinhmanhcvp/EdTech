/** Đề mạch cầu, mạch kể theo điểm, bộ pin ghép: dựng đúng mạch (đối chiếu lời giải điện thế nút viết riêng ở đây), không lộ đáp số. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {overlap, textWidth, type Box} from '../utils/circuit/layout';
import {slidersOf, statesOf} from '../utils/circuit/model';
import {solve, type Circuit} from '../utils/circuit/netlist';
import {circuitScene} from '../utils/circuit/scene';
import {problemModel} from '../utils/problem';
import {veilScene, type Given} from '../utils/problem/veil';

/** [điểm, điểm, Ω] của từng điện trở; nguồn E, r nối vào P (+) và N (−, mốc điện thế). Trả dòng qua từng cái và dòng qua nguồn. */
function byHand(rs: Record<string, [string, string, number]>, P: string, N: string, E: number, r = 1e-6) {
  const nodes = [...new Set([P, ...Object.values(rs).flatMap(([a, b]) => [a, b])])].filter((k) => k !== N);
  const A = nodes.map(() => nodes.map(() => 0));
  const z = nodes.map(() => 0);
  const add = (a: string, b: string, g: number) => {
    const [i, j] = [nodes.indexOf(a), nodes.indexOf(b)];
    if (i >= 0) A[i][i] += g;
    if (j >= 0) A[j][j] += g;
    if (i >= 0 && j >= 0) [A[i][j], A[j][i]] = [A[i][j] - g, A[j][i] - g];
  };
  for (const [a, b, R] of Object.values(rs)) add(a, b, 1 / R);
  add(P, N, 1 / r);
  z[nodes.indexOf(P)] += E / r;
  for (let c = 0; c < nodes.length; c++)
    for (let k = c + 1; k < nodes.length; k++) {
      const f = A[k][c] / A[c][c];
      A[k] = A[k].map((v, j) => v - f * A[c][j]);
      z[k] -= f * z[c];
    }
  const v = nodes.map(() => 0);
  for (let k = nodes.length - 1; k >= 0; k--) v[k] = (z[k] - A[k].reduce((s, a, j) => (j > k ? s + a * v[j] : s), 0)) / A[k][k];
  const at = (k: string) => (k === N ? 0 : v[nodes.indexOf(k)]);
  return {i: Object.fromEntries(Object.entries(rs).map(([name, [a, b, R]]) => [name, (at(a) - at(b)) / R])), main: (E - at(P)) / r};
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const plain = (s: string) => [...s].map((c) => (SUB.includes(c) ? String(SUB.indexOf(c)) : c)).join('');
const open = (say: string) => {
  const m = problemModel(say);
  expect(m, say).not.toBeNull();
  const meta = m!.bp.meta as {circuit: Circuit; told: string; given: Given[]};
  const c = meta.circuit;
  expect(c, say).toBeTruthy();
  const d = circuitScene(c);
  const p = {...initialP(d)};
  const sol = solve(c, statesOf(c, p));
  const src = c.parts.find((q) => q.id === 'src')!;
  const i = Object.fromEntries(c.parts.map((q) => [plain(q.name), Math.abs(sol.i[q.id])]));
  return {m: m!, c, d, p, sol, src, i, told: meta.told, given: meta.given};
};
/** dòng của mô hình khớp lời giải tay */
const match = (got: Record<string, number>, want: ReturnType<typeof byHand>) => {
  for (const [name, v] of Object.entries(want.i)) expect(got[name], name).toBeCloseTo(Math.abs(v), 3);
};

interface Case {say: string; rs: Record<string, [string, string, number]>; ends: [string, string]; E: number; r?: number; bank?: [number, number]; how?: string}
const CASES: Case[] = [
  // cầu cân bằng
  {say: 'Cho mạch cầu gồm R1 = 2 Ω, R2 = 4 Ω, R3 = 3 Ω, R4 = 6 Ω, R5 = 5 Ω, trong đó R5 mắc giữa C và D, hiệu điện thế giữa A và B là 12 V. Tính dòng điện qua R5.',
    rs: {R1: ['A', 'C', 2], R2: ['C', 'B', 4], R3: ['A', 'D', 3], R4: ['D', 'B', 6], R5: ['C', 'D', 5]}, ends: ['A', 'B'], E: 12},
  // "hai điểm A, B" đứng trước "hiệu điện thế" là chỗ nối nguồn, không phải chỗ của R1
  {say: 'Đặt vào hai điểm A, B hiệu điện thế 12 V. Mạch cầu có R1 = 2 Ω, R2 = 4 Ω, R3 = 3 Ω, R4 = 6 Ω, R5 = 5 Ω. Tính cường độ dòng điện qua R5.',
    rs: {R1: ['A', 'M', 2], R2: ['M', 'B', 4], R3: ['A', 'N', 3], R4: ['N', 'B', 6], R5: ['M', 'N', 5]}, ends: ['A', 'B'], E: 12},
  // cầu lệch
  {say: 'R1 = 2 ôm nối tiếp R2 = 4 ôm, R3 = 6 ôm nối tiếp R4 = 3 ôm, hai nhánh mắc song song, giữa M và N có R5 = 1 ôm, hiệu điện thế 9 V. Tính cường độ dòng điện qua R5.',
    rs: {R1: ['A', 'M', 2], R2: ['M', 'B', 4], R3: ['A', 'N', 6], R4: ['N', 'B', 3], R5: ['M', 'N', 1]}, ends: ['A', 'B'], E: 9},
  {say: 'Cho mạch cầu Wheatstone R1 = 1 ôm R2 = 2 ôm R3 = 3 ôm R4 = 4 ôm, ampe kế mắc giữa M và N, nguồn 10 V, hỏi số chỉ ampe kế',
    rs: {R1: ['A', 'M', 1], R2: ['M', 'B', 2], R3: ['A', 'N', 3], R4: ['N', 'B', 4], A: ['M', 'N', 1e-6]}, ends: ['A', 'B'], E: 10},
  {say: 'Mạch cầu cân bằng có R1 = 4 Ω, R2 = 8 Ω, R3 = 5 Ω, R4 = 10 Ω, giữa hai điểm C, D mắc điện kế, UAB = 18 V. Tính dòng điện mạch chính.',
    rs: {R1: ['A', 'C', 4], R2: ['C', 'B', 8], R3: ['A', 'D', 5], R4: ['D', 'B', 10], G: ['C', 'D', 1e-6]}, ends: ['A', 'B'], E: 18},
  // theo điểm
  {say: 'Giữa A và B mắc R1 = 2 Ω, giữa B và C mắc R2 = 3 Ω, giữa A và C mắc R3 = 6 Ω, nguồn 12 V nối vào A và C. Tính điện trở tương đương.',
    rs: {R1: ['A', 'B', 2], R2: ['B', 'C', 3], R3: ['A', 'C', 6]}, ends: ['A', 'C'], E: 12},
  {say: 'R1 mắc giữa hai điểm A, M; R2 giữa M, B; R3 giữa A, N; R4 giữa N, B; vôn kế giữa M và N. R1 = 3 Ω, R2 = 6 Ω, R3 = 4 Ω, R4 = 4 Ω, UAB = 12 V. Tính số chỉ vôn kế.',
    rs: {R1: ['A', 'M', 3], R2: ['M', 'B', 6], R3: ['A', 'N', 4], R4: ['N', 'B', 4]}, ends: ['A', 'B'], E: 12},
  {say: 'giữa A và M mắc R một bằng 4 ôm giữa M và B mắc R hai bằng 6 ôm song song R ba bằng 3 ôm hiệu điện thế giữa A và B là 12 vôn tính dòng điện qua R hai',
    rs: {R1: ['A', 'M', 4], R2: ['M', 'B', 6], R3: ['M', 'B', 3]}, ends: ['A', 'B'], E: 12},
  {say: 'Giữa A và B mắc R0 = 1 Ω, giữa B và M mắc R1 = 2 Ω, giữa M và D mắc R2 = 4 Ω, giữa B và N mắc R3 = 3 Ω, giữa N và D mắc R4 = 6 Ω, giữa M và N mắc R5 = 5 Ω. Nguồn 12 V nối vào A và D. Tính dòng điện mạch chính.',
    rs: {R0: ['A', 'B', 1], R1: ['B', 'M', 2], R2: ['M', 'D', 4], R3: ['B', 'N', 3], R4: ['N', 'D', 6], R5: ['M', 'N', 5]}, ends: ['A', 'D'], E: 12},
  // bộ pin
  {say: 'Một bộ nguồn gồm 3 pin mắc song song, mỗi pin 1,5 V – 0,6 Ω, mạch ngoài có điện trở R = 2 Ω. Tính cường độ dòng điện.',
    rs: {R: ['A', 'B', 2]}, ends: ['A', 'B'], E: 1.5, r: 0.2, bank: [3, 1]},
  {say: 'Có 12 pin giống nhau, mỗi pin có suất điện động 1,5 V và điện trở trong 0,5 ôm, mắc thành 3 dãy song song, mỗi dãy 4 pin nối tiếp, thắp sáng đèn ghi 6 V - 6 W. Đèn sáng thế nào?',
    rs: {Đ: ['A', 'B', 6]}, ends: ['A', 'B'], E: 6, r: 2 / 3, bank: [3, 4]},
  {say: 'bộ nguồn gồm hai dãy song song mỗi dãy ba pin nối tiếp mỗi pin có suất điện động hai vôn điện trở trong một ôm mạch ngoài là điện trở sáu ôm tính cường độ dòng điện',
    rs: {R1: ['A', 'B', 6]}, ends: ['A', 'B'], E: 6, r: 1.5, bank: [2, 3]},
  {say: 'Nguồn gồm 2 dãy pin mắc song song, mỗi dãy 5 pin nối tiếp, mỗi pin 1,5 V, r = 1 Ω, mạch ngoài R1 = 5 Ω nối tiếp R2 = 10 Ω. Tính công suất.',
    rs: {R1: ['A', 'M', 5], R2: ['M', 'B', 10]}, ends: ['A', 'B'], E: 7.5, r: 2.5, bank: [2, 5]},
  {say: 'Bốn pin giống nhau mắc song song, mỗi pin có suất điện động 9 V, điện trở trong 2 ôm, mắc với hai điện trở R1 = 6 Ω và R2 = 3 Ω mắc song song. Tính dòng điện qua R1.',
    rs: {R1: ['A', 'B', 6], R2: ['A', 'B', 3]}, ends: ['A', 'B'], E: 9, r: 0.5, bank: [4, 1]},
  // nối tiếp, song song thường: vẫn đọc theo cây
  {say: 'Cho mạch điện gồm R1 nối tiếp với R2 song song R3, R1 = 4 ôm, R2 = 6 ôm, R3 = 12 ôm, hiệu điện thế 16 vôn. Tính dòng điện qua R2.',
    rs: {R1: ['A', 'M', 4], R2: ['M', 'B', 6], R3: ['M', 'B', 12]}, ends: ['A', 'B'], E: 16, how: 'tree'},
  {say: 'Mạch gồm R1 = 4 ôm nối tiếp R2 = 8 ôm, vôn kế mắc giữa hai điểm M và B, nguồn 24 V. Tính số chỉ vôn kế.',
    rs: {R1: ['A', 'M', 4], R2: ['M', 'B', 8]}, ends: ['A', 'B'], E: 24, how: 'tree'},
  {say: 'Đoạn mạch AB gồm (R1 // R2) nt (R3 // R4), R1 = 6 Ω, R2 = 3 Ω, R3 = 4 Ω, R4 = 12 Ω, UAB = 10 V. Tính điện trở tương đương.',
    rs: {R1: ['A', 'M', 6], R2: ['A', 'M', 3], R3: ['M', 'B', 4], R4: ['M', 'B', 12]}, ends: ['A', 'B'], E: 10, how: 'tree'},
];

describe('mạch cầu, mạch theo điểm, bộ pin ghép', () => {
  it.each(CASES.map((q) => [q.say, q] as const))('%s', (_, q) => {
    const got = open(q.say);
    match(got.i, byHand(q.rs, q.ends[0], q.ends[1], q.E, q.r));
    expect(got.src.value).toBeCloseTo(q.E, 4);
    if (q.r !== undefined) expect(got.src.r).toBeCloseTo(q.r, 4);
    if (q.bank) expect([got.src.rows, got.src.cells]).toEqual(q.bank);
    if (q.how === 'tree') expect(got.c.marks ?? []).toEqual([]);
  });

  it('chiều dòng qua R5 của cầu lệch đúng như lời giải tay', () => {
    const q = CASES[2];
    const {c, sol} = open(q.say);
    const r5 = c.parts.find((x) => x.name === 'R₅')!;
    // đầu a của nhánh giữa ở điểm M (hàng trên)
    expect(sol.i[r5.id]).toBeCloseTo(byHand(q.rs, 'A', 'B', 9).i.R5, 3);
  });

  it('số chưa cho: đặt tạm một số khác mọi số của đề, che trên hình, đề nói cân bằng thì đặt đúng số rồi che', () => {
    const got = open('Cho R1 = 10 Ω, R2 = 20 Ω, R3 = 30 Ω. Tính Rx để cầu cân bằng, điện kế mắc giữa M và N, nguồn 6 V.');
    const rx = got.c.parts.find((x) => x.name === 'Rx')!;
    expect(rx.value).toBe(60);
    expect(got.told).toMatch(/Đề chưa cho Rx/);
    const words = veilScene(got.d, {given: got.given}).draw(got.p, 0, initialS(got.d)).flatMap((h) => (h.t === 'text' ? [h.s] : [])).join(' | ');
    expect(words).toContain('Rx = ?');
    expect(words).toContain('10 Ω');
    expect(slidersOf(got.c).some((s) => s.key === `${rx.id}_r`)).toBe(true);
  });

  it('bộ pin: hình đủ từng pin, ghi số mỗi pin đề cho, số của cả bộ bị che', () => {
    const got = open(CASES[12].say);
    const shapes = veilScene(got.d, {given: got.given}).draw(got.p, 0, initialS(got.d));
    const words = shapes.flatMap((h) => (h.t === 'text' ? [h.s] : [])).join(' | ');
    expect(words).toContain('mỗi pin 1,5 V – 1 Ω');
    expect(words).not.toContain('E = ');
    // bản âm của mỗi pin là một nét xanh dày
    expect(shapes.filter((h) => h.t === 'line' && h.w === 4.4)).toHaveLength(10);
  });

  it('chữ trên hình không đè nhau, không đè dây, không ra ngoài khung; có đủ tên điểm', () => {
    const wrong: string[] = [];
    for (const q of CASES) {
      const {c, d, p} = open(q.say);
      const shapes = d.draw(p, 0, {...initialS(d), sel: ''});
      const texts = shapes.flatMap((h) => (h.t === 'text' && h.s ? [h] : []));
      for (const m of c.marks ?? []) expect(texts.map((t) => t.s), q.say).toContain(m.name);
      const boxes = texts.map((h): Box => {
        const [w, s] = [textWidth(h.s, h.size ?? 12), h.size ?? 12];
        const l = h.anchor === 'start' ? h.x : h.anchor === 'end' ? h.x - w : h.x - w / 2;
        return [l, h.y - s * 0.74, l + w, h.y + s * 0.12];
      });
      const bars = shapes.flatMap((h) => (h.t === 'poly' && h.stroke === '#8A5A33' ? h.pts.slice(1).map((e, j): Box => [Math.min(e[0], h.pts[j][0]) - 2, Math.min(e[1], h.pts[j][1]) - 2, Math.max(e[0], h.pts[j][0]) + 2, Math.max(e[1], h.pts[j][1]) + 2]) : []));
      boxes.forEach((b, i) => {
        if (b[0] < 0 || b[1] < 0 || b[2] > d.viewBox[0] || b[3] > d.viewBox[1]) wrong.push(`${q.say.slice(0, 30)}: "${texts[i].s}" ra ngoài`);
        for (let j = 0; j < i; j++) if (overlap(b, boxes[j]) > 6) wrong.push(`${q.say.slice(0, 30)}: "${texts[i].s}" đè "${texts[j].s}"`);
        if ((texts[i].size ?? 0) >= 14 && !c.parts.some((x) => x.name === texts[i].s) && bars.some((s) => Math.min(b[2] - 2, s[2]) > Math.max(b[0] + 2, s[0]) && Math.min(b[3] - 1, s[3]) > Math.max(b[1] + 1, s[1]))) wrong.push(`${q.say.slice(0, 30)}: "${texts[i].s}" đè dây`);
      });
    }
    expect(wrong).toEqual([]);
  });
});

/** mô hình dựng được (nếu được) kèm chữ trên hình và lời kể, đã che đáp số */
const show = (say: string) => {
  const got = open(say);
  const d = veilScene(got.d, {given: got.given});
  const value = (name: string) => got.c.parts.find((q) => plain(q.name) === name)?.value;
  return {
    ...got,
    value,
    words: d.draw(got.p, 0, initialS(d)).flatMap((h) => (h.t === 'text' ? [h.s] : [])).join(' | '),
    rows: (d.readouts ?? []).map((r) => `${r.label}: ${r.value(got.p, 0, initialS(d))}`).join(' | '),
    tell: d.tell?.(got.p, 1, initialS(d)) ?? '',
  };
};
const cells = (say: string) => show(say).c.parts.find((q) => q.id === 'src')!;
const BALANCED = 'Mạch cầu cân bằng R1 = 15 Ω, R2 = 30 Ω, R3 = 45 Ω và R4. Tính R4.';

describe('lỗi đã dò lại', () => {
  it('cực nguồn không lấy nhầm chỗ mắc của linh kiện', () => {
    for (const say of [
      'Nguồn 12 V, R1 = 4 Ω mắc giữa A và C, R2 = 6 Ω mắc giữa C và B. Tính dòng điện.',
      'Hiệu điện thế nguồn là 12 V, R1 = 2 Ω mắc giữa A và C, R2 = 3 Ω mắc giữa C và B, R3 = 6 Ω mắc giữa A và B. Tính dòng.',
    ]) expect(show(say).told, say).toContain('nguồn nối vào A và B');
    expect(show('Đặt vào hai đầu C và D hiệu điện thế 12 V. Mạch cầu có R1 = 2 Ω, R2 = 4 Ω, R3 = 3 Ω, R4 = 6 Ω, R5 = 5 Ω, R5 mắc giữa M và N. Tính dòng qua R5.').told).toContain('C – R₁ – M – R₂ – D');
  });

  it('"Giữa A và B có hiệu điện thế" là chỗ nối nguồn', () => {
    for (const verb of ['có', 'đặt'])
      expect(show(`Giữa A và B ${verb} hiệu điện thế 12 V, R1 = 2 Ω giữa A và C, R2 = 4 Ω giữa C và B. Tính dòng.`).told).toContain('R₁ giữa A và C, R₂ giữa C và B; nguồn nối vào A và B');
  });

  it('cả cụm song song đứng trước một chỗ mắc', () => {
    for (const say of [
      'R1 = 2 Ω giữa A và M, R2 = 3 Ω và R3 = 6 Ω mắc song song giữa M và B, nguồn 12 V nối vào A và B. Tính dòng.',
      'R1 = 2 Ω giữa A và M, R2 song song R3 giữa M và B, R2 = 3 Ω, R3 = 6 Ω, UAB = 12 V. Tính dòng.',
    ]) expect(show(say).i.R1, say).toBeCloseTo(3, 3);
  });

  it('bộ pin kể bằng dãy, hàng, nhánh; không vẽ được thì không dựng thành nối tiếp', () => {
    expect(cells('8 pin mắc thành hai dãy, mỗi dãy 4 pin nối tiếp, mỗi pin e = 2 V, r = 1 Ω, mạch ngoài R = 6 Ω. Tính dòng.')).toMatchObject({value: 8, r: 2, rows: 2, cells: 4});
    expect(cells('9 pin mắc hỗn hợp đối xứng thành 3 hàng, mỗi pin 1,5 V, 0,5 Ω, mạch ngoài R = 6 Ω. Tính dòng.')).toMatchObject({rows: 3, cells: 3});
    expect(cells('Bộ nguồn gồm 2 nhánh, mỗi nhánh 3 pin, mỗi pin 1,5 V, 0,5 Ω, các nhánh mắc song song, mạch ngoài R = 6 Ω. Tính dòng.')).toMatchObject({rows: 2, cells: 3});
    expect(problemModel('18 pin giống nhau, mỗi pin 1,5 V, 0,5 Ω, mắc thành chín dãy song song, mạch ngoài R = 6 Ω. Tính dòng.')).toBeNull();
  });

  it('số pin viết bằng chữ', () => {
    expect(cells('Mười pin giống nhau mắc thành hai dãy song song, mỗi pin 1,5 V, 1 Ω, mạch ngoài R = 6 Ω. Tính dòng.')).toMatchObject({rows: 2, cells: 5});
  });

  it('ắc quy mắc nối tiếp cũng đếm như pin', () => {
    const src = cells('6 ắc quy mắc nối tiếp, mỗi ắc quy 2 V, 0,1 Ω, mạch ngoài R = 5 Ω. Tính dòng.');
    expect(src.value).toBe(12);
    expect(src.r).toBeCloseTo(0.6, 6);
  });

  it('hiệu điện thế trên một điện trở không phải nguồn', () => {
    const got = show('Cho R1 = 4 Ω nối tiếp R2 = 6 Ω. Hiệu điện thế giữa hai đầu R1 là 8 V. Tính cường độ dòng điện.');
    expect(got.i.R1).toBeCloseTo(2, 3);
    expect(got.words).toContain('U = ? V');
  });

  it('linh kiện không đánh số vẫn có tên trong lời báo', () => {
    const {told} = show('Đèn 6 V - 6 W giữa A và M, biến trở giữa M và B, nguồn 12 V nối vào A và B. Tính điện trở biến trở để đèn sáng bình thường.');
    expect(told).not.toMatch(/undefined|cho :/);
    expect(told).toContain('Rb giữa M và B');
  });

  it('lời kể lấy tên hai cực thật', () => {
    expect(show('Giữa A và B mắc R1 = 2 Ω, giữa B và C mắc R2 = 3 Ω, giữa A và C mắc R3 = 6 Ω, nguồn 12 V nối vào A và C. Tính điện trở tương đương.').tell).toMatch(/từ đầu A .*về đầu C/);
  });

  it('nhắc lại vôn kế không thêm cái thứ hai', () => {
    expect(show('Cho R1 = 4 Ω nối tiếp R2 = 6 Ω, hiệu điện thế 12 V. Mắc vôn kế vào giữa hai đầu R2 thì vôn kế chỉ bao nhiêu?').c.parts.filter((q) => q.kind === 'voltmeter')).toHaveLength(1);
  });

  it('cầu cân bằng: nhánh thiếu lấy đúng số nhưng che, không nói hộ', () => {
    const got = show(BALANCED);
    expect(got.value('R4')).toBe(90);
    expect(got.words).toContain('R₄ = ? Ω');
    expect(got.tell).not.toMatch(/chưa cân bằng|đi ngang qua|90/);
  });

  it('đề hỏi nhánh giữa mà đáp số là 0 thì che; đề đã cho số 0 thì ghi', () => {
    const got = show('Mạch cầu R1 = 2 Ω, R2 = 4 Ω, R3 = 3 Ω, R4 = 6 Ω, R5 = 5 Ω, UAB = 12 V. Tính I5.');
    expect(got.rows).toContain('R₅: cường độ, hiệu điện thế, công suất: ? A; ? V; ? W');
    expect(got.tell).not.toMatch(/cân bằng/);
    expect(show(BALANCED).rows).toContain('Số chỉ điện kế G: ? A');
    expect(show('Mạch cầu R1 = 15 Ω, R2 = 30 Ω, R3 = 45 Ω, điện kế chỉ số 0, nguồn 6 V. Tính R4.').tell).toContain('cân bằng');
  });

  it('một số dùng chung cho nhiều điện trở', () => {
    const all = show('R1 = R2 = R3 = 6 Ω mắc song song, hiệu điện thế 12 V. Tính dòng.');
    expect(['R1', 'R2', 'R3'].map(all.value)).toEqual([6, 6, 6]);
    const two = show('R1 = 5, R2 = 10 Ω mắc nối tiếp, hiệu điện thế 12 V. Tính dòng.');
    expect(['R1', 'R2'].map(two.value)).toEqual([5, 10]);
  });

  it('đồng hồ ở nhánh giữa được gọi đủ tên', () => {
    expect(show('Mạch cầu R1 = 1 Ω, R2 = 2 Ω, R3 = 3 Ω, R4 = 4 Ω, ampe kế mắc giữa M và N, nguồn 10 V. Tính số chỉ.').rows).toContain('mạch cầu, ampe kế A ở nhánh giữa');
  });

  it('lời kể và hình cùng một thang sáng của đèn', () => {
    const got = show('Đèn ghi 6 V - 12 W mắc nối tiếp với điện trở 5 Ω vào nguồn 12 V. Đèn sáng thế nào?');
    expect(got.words).toContain('sáng yếu');
    expect(got.tell).toContain('sáng yếu');
  });

  it('"R1 nt R2, song song với R3"', () => {
    expect(show('R1 nt R2, song song với R3 giữa A và B, R1 = 2 Ω, R2 = 4 Ω, R3 = 6 Ω, UAB = 12 V. Tính dòng.').rows).toContain('(R₁ nối tiếp R₂) song song R₃');
  });
});

/** dòng qua tải của mô hình đề dựng được */
const through = (say: string, name = 'R') => show(say).i[name];

describe('từ hai nguồn trở lên', () => {
  it('giống nhau mắc song song, gọi là "nguồn": mỗi nguồn một dãy', () => {
    for (const say of [
      'Hai nguồn giống nhau E = 6 V, r = 1 Ω mắc song song, nối với điện trở R = 2,5 Ω. Tính cường độ dòng điện qua R.',
      'Hai nguồn điện giống nhau, mỗi nguồn có suất điện động 6 V, điện trở trong 1 Ω, mắc song song rồi nối với điện trở R = 2,5 Ω. Tính dòng điện qua R.',
      'Bộ nguồn gồm hai nguồn mắc song song, mỗi nguồn suất điện động 6 V, điện trở trong 1 Ω, mạch ngoài R = 2,5 Ω. Tính I.',
    ]) {
      expect(cells(say), say).toMatchObject({rows: 2, value: 6, r: 0.5});
      expect(through(say), say).toBeCloseTo(6 / (2.5 + 1 / 2), 3);
      expect(show(say).words, say).toContain('mỗi nguồn 6 V – 1 Ω');
    }
  });

  it('ba nguồn song song với bóng đèn 5 Ω: một đèn, không thêm điện trở', () => {
    const say = 'Ba nguồn giống nhau E = 6 V, r = 1,5 Ω mắc song song, nối với bóng đèn 5 Ω. Tính dòng điện qua đèn.';
    expect(show(say).c.parts.filter((q) => q.id !== 'src').map((q) => [q.kind, q.value])).toEqual([['lamp', 5]]);
    expect(through(say, 'Đ')).toBeCloseTo(6 / (5 + 1.5 / 3), 3);
  });

  it('giống nhau mắc nối tiếp', () => {
    const say = 'Ba nguồn giống nhau E = 1,5 V, r = 0,5 Ω mắc nối tiếp, mạch ngoài R = 3 Ω. Tính I.';
    expect(cells(say)).toMatchObject({cells: 3, value: 4.5, r: 1.5});
    expect(through(say)).toBeCloseTo(4.5 / (3 + 1.5), 3);
  });

  it('đặt tên E1, E2 nối tiếp: r1, r2 là điện trở trong, kể cả đề gõ toàn chữ thường', () => {
    for (const say of [
      'Hai nguồn E1 = 6 V, r1 = 1 Ω và E2 = 6 V, r2 = 1 Ω mắc nối tiếp, mạch ngoài R = 4 Ω. Tính I.',
      'hai nguồn e1 = 6 v, r1 = 1 ôm và e2 = 6 v, r2 = 1 ôm mắc nối tiếp, mạch ngoài r = 4 ôm. tính i',
    ]) {
      const got = show(say);
      expect(got.c.parts.filter((q) => q.kind === 'resistor').map((q) => q.value), say).toEqual([4]);
      expect(got.i.E1, say).toBeCloseTo(12 / 6, 3);
      expect(got.m.left, say).toEqual([]);
    }
  });

  it('khác nhau mắc song song cùng cực: hai nhánh nguồn', () => {
    const got = show('Hai nguồn E1 = 12 V, r1 = 1 Ω và E2 = 6 V, r2 = 2 Ω mắc song song cùng cực, mạch ngoài R = 4 Ω. Tính dòng điện qua R.');
    // (12 − U)/1 + (6 − U)/2 = U/4
    const U = (12 + 3) / (1 + 0.5 + 0.25);
    expect(got.i.R).toBeCloseTo(U / 4, 3);
    expect(got.i.E1).toBeCloseTo(12 - U, 3);
  });

  it('mắc xung đối: nguồn thứ hai quay đầu', () => {
    const got = show('Hai nguồn E1 = 12 V, r1 = 1 Ω và E2 = 6 V, r2 = 1 Ω mắc nối tiếp xung đối, mạch ngoài R = 4 Ω. Tính I.');
    expect(got.i.R).toBeCloseTo((12 - 6) / (4 + 2), 3);
  });

  it('không dựng được thì thôi, không bao giờ vẽ một nguồn', () => {
    for (const say of [
      'Hai nguồn giống nhau E = 6 V, r = 1 Ω nối với điện trở R = 2 Ω. Tính I.',
      'Hai nguồn E1 = 6 V và E2 = 3 V mắc song song, mạch ngoài R = 4 Ω. Tính I.',
      'Hai nguồn giống nhau mắc xung đối, E = 6 V, r = 1 Ω, mạch ngoài R = 2 Ω. Tính I.',
    ]) expect((problemModel(say)?.bp.meta as {circuit?: Circuit} | undefined)?.circuit, say).toBeUndefined();
  });

  it('dòng "Đã dựng theo đề" kể đủ các tên dùng chung một số', () => {
    expect(show('R1 = R2 = R3 = 6 Ω mắc song song, hiệu điện thế 12 V. Tính dòng.').told).toContain('R₁ = R₂ = R₃ = 6 Ω');
  });
});
