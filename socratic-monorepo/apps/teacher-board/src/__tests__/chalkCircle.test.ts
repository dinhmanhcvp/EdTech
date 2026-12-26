import {describe, expect, it} from 'vitest';
import {circledInk, circleTo, joinedCircles, keepCircles, readText, turnsOf} from '../utils/chalkCircle';
import type {Stroke} from '../utils/lassoGeometry';
import {eraseInZone} from '../utils/eraser';
import {syncFocus} from '../utils/lessonFocus';
import {BIO, CHEM, COILS, DECOYS, GRAPHS, MECH, MORE, OPTICS, sketchPad, write} from './drawnInk.fixture';
import {CASES, pen, type Ink} from './circuitInk.fixture';
import {asHand} from './handInk.fixture';

const ink = (q: Ink[], tag = 's'): Stroke[] => q.map((s, i) => ({id: `${tag}${i}`, points: s.points, color: '#111', width: 3}));
const box = (q: Stroke[]) => {
  const p = q.flatMap((s) => s.points);
  const [x0, x1, y0, y1] = [Math.min(...p.map((a) => a.x)), Math.max(...p.map((a) => a.x)), Math.min(...p.map((a) => a.y)), Math.max(...p.map((a) => a.y))];
  return {cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0};
};
/** vòng khoanh tay: bầu dục méo, hở hoặc chồng đầu, có khi hai vòng */
const lasso = (q: Stroke[], seed: number, turns = 1): Stroke => {
  const b = box(q);
  const r = (k: number) => Math.sin(seed * 12.9898 + k * 78.233);
  const n = 70 * turns;
  const [rx, ry] = [(b.w / 2) * 1.12 + 26, (b.h / 2) * 1.12 + 24];
  const fat = (v: number) => Math.sign(v) * Math.abs(v) ** 0.5; // khoanh hình rộng thì tay đi vuông vức, không cắt vào góc
  const a0 = -Math.PI / 2 + r(1);
  const span = 2 * Math.PI * turns + 0.35 * r(2);
  return {id: 'loop', color: '#111', width: 3, points: Array.from({length: n + 1}, (_, i) => {
    const t = i / n;
    const a = a0 + (seed % 2 ? 1 : -1) * span * t;
    const wob = 1 + 0.05 * Math.sin(3 * a + seed) + 0.04 * r(3) * t;
    return {x: b.cx + rx * wob * fat(Math.cos(a)), y: b.cy + ry * wob * fat(Math.sin(a))};
  })};
};
const FIGS: [string, (s: number) => Ink[]][] = [MECH, COILS, OPTICS, GRAPHS, CHEM, BIO, MORE, DECOYS].flatMap((g) => Object.entries(g));

describe('vòng khoanh hay một phần của hình', () => {
  it('không nét nào của các hình vẽ tay bị coi là vòng khoanh', () => {
    const wrong: string[] = [];
    for (const [name, make] of FIGS)
      for (const s of [1, 2, 3, 5]) {
        const q = ink(s % 2 ? make(s) : asHand(s, () => make(s)));
        q.forEach((one, i) => circledInk(one, q.slice(0, i)) && wrong.push(`${name}/${s}#${i}`));
      }
    for (const [name, [make]] of Object.entries(CASES)) {
      const q = ink(make(pen(3)));
      q.forEach((one, i) => circledInk(one, q.slice(0, i)) && wrong.push(`${name}#${i}`));
    }
    expect(wrong).toEqual([]);
  });

  it('khoanh quanh mọi hình và mọi dòng chữ đều nhận ra, lấy đủ nét bên trong', () => {
    const miss: string[] = [];
    for (const [name, make] of [...FIGS, ['chữ', (s: number) => write(sketchPad(s), 200, 200, 40, 'SOC')] as [string, (s: number) => Ink[]]])
      for (const s of [1, 2, 3, 4]) {
        const q = ink(make(s));
        // hình tự nó là đường tròn thì một vòng tròn bên ngoài trông y như vỏ, quỹ đạo: phải khoanh hai vòng
        const round = /^(?:bohrNa|orbit|orbitSpoke|circle|concentric|inscribed)$/.test(name);
        const hit = circledInk(lasso(q, s, round ? 2 : 1), q);
        if (!hit || hit.inside.length < q.length) miss.push(`${name}/${s}:${hit?.inside.length ?? 0}/${q.length}`);
      }
    expect(miss).toEqual([]);
  });

  it('nội dung khác nằm ngoài không bị kéo vào; khoanh hai vòng đếm được', () => {
    const q = ink(write(sketchPad(2), 200, 200, 40, 'SOC'));
    const far = ink(write(sketchPad(3), 700, 210, 40, 'SO'), 'f');
    expect(circledInk(lasso(q, 1), [...far, ...q])!.inside.map((s) => s.id)).toEqual(q.map((s) => s.id));
    expect(turnsOf(lasso(q, 1, 2).points)).toBeGreaterThan(1.7);
  });

  it('nối hai vòng bằng mũi tên thì đó là sơ đồ; lau hết ruột thì vòng mất theo', () => {
    const a = ink(write(sketchPad(2), 200, 200, 40, 'SO'), 'a');
    const b = ink(write(sketchPad(2), 500, 200, 40, 'SO'), 'b');
    const [la, lb] = [{...lasso(a, 1), id: 'la'}, {...lasso(b, 2), id: 'lb'}];
    const right = la.points.reduce((m, p) => (p.x > m.x ? p : m));
    const left = lb.points.reduce((m, p) => (p.x < m.x ? p : m));
    expect(joinedCircles({id: 'z', color: '', width: 3, points: [right, left]}, [la, lb])).toEqual(['la', 'lb']);
    expect(joinedCircles({id: 'z', color: '', width: 3, points: [right, {x: right.x + 30, y: right.y}]}, [la, lb])).toEqual([]);
    expect(keepCircles([la, lb], b)).toEqual([lb]);
  });
});

it('khoanh một lần là trực quan; hai vòng liền tay hoặc khoanh thêm lần nữa là trọng tâm', () => {
  const q = ink(write(sketchPad(2), 200, 200, 40, 'SO'));
  for (const s of [1, 2, 3, 4]) {
    expect(circleTo(turnsOf(lasso(q, s).points), false)).toBe('visualize');
    expect(circleTo(turnsOf(lasso(q, s, 2).points), false)).toBe('focus');
  }
  expect(circleTo(1, true)).toBe('focus');
});

describe('đọc chữ trong vòng khoanh; giữ trọng tâm khi lau bảng', () => {
  const q = ink(write(sketchPad(2), 200, 200, 40, 'SO'));
  const deps = {local: () => 'y = x^2', ai: async () => null};
  it('không có AI thì tin công thức đọc tại chỗ; AI đọc được thì theo AI', async () => {
    expect((await readText(q, deps)).latex).toBe('y = x^2');
    const ai = async () => ({text: 'Kết luận: hàm số đồng biến', latex: ''});
    expect((await readText(q, {...deps, ai})).text).toBe('Kết luận: hàm số đồng biến');
    expect((await readText(q, {...deps, ai: async () => { throw new Error('mạng'); }})).latex).toBe('y = x^2');
  });

  it('lau sượt qua không mất vòng; lau quá 40% vòng là bỏ khoanh; lau cả nội dung thì vẫn giữ để tổng kết', () => {
    const loop: Stroke = {...lasso(q, 1), highlight: true, circle: {ids: q.map((s) => s.id), t: 5000, text: 'SO'}};
    const board = [...q, loop];
    const list = syncFocus([], board);
    expect(list).toMatchObject([{id: 'loop', t: 5000, text: 'SO'}]);
    expect(list[0].ink).toHaveLength(q.length);
    const b = box([loop]);
    const top = eraseInZone(board, {x0: 0, x1: 999, y0: 0, y1: b.cy - b.h / 2 + 8}, false);
    expect(top.filter((s) => s.circle)).toHaveLength(1);
    expect(syncFocus(list, top)).toHaveLength(1);
    // lau hai bên vòng, chữ ở giữa còn nguyên
    let off = board;
    for (const [x0, x1] of [[0, b.cx - b.w / 2 + 22], [b.cx + b.w / 2 - 22, 999]]) off = eraseInZone(off, {x0, x1, y0: 0, y1: 999}, false);
    expect(off.filter((s) => s.circle)).toHaveLength(0);
    expect(syncFocus(list, off)).toHaveLength(0);
    const all = eraseInZone(board, {x0: 0, x1: 999, y0: 0, y1: 999}, false);
    expect(all).toHaveLength(0);
    expect(syncFocus(list, all)).toHaveLength(1);
  });
});
