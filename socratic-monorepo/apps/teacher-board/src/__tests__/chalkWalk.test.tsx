// Đóng vai thầy cô ở tab Khung, không bấm nút nào: vẽ → dừng tay → mô hình mở → nắm tay đặt lên MỘT VẬT đã vẽ, đưa đi → mô hình đổi đúng vật đó → buông.
// Mặc định chạy vài hình tiêu biểu; WALK=<i>/<n> chạy phần thứ i trong n phần của mọi mẫu.
import React from 'react';
import {act, cleanup, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {installChalkFrame} from '../utils/chalkFrame';
import {chalkHold} from '../utils/chalkHold';
import {liveState} from '../utils/liveModel';
import {BIO, CHEM, GRAPHS, MECH, MORE, OPTICS} from './drawnInk.fixture';
import {CASES, pen, type Ink} from './circuitInk.fixture';

vi.mock('../utils/inkConvert', async (orig) => ({...(await orig<typeof import('../utils/inkConvert')>()), recognizeWithAi: async () => null}));
vi.setConfig({testTimeout: 60_000});

type P = {x: number; y: number};
let off = () => {};
let clock = 1000;
let id = 100;
const wait = async (ms: number) => {
  for (let k = 0; k < ms; k += 100) await act(async () => {
    await new Promise((r) => setTimeout(r, 100));
    clock += 100;
  });
};
const send = (type: string, pointerId: number, p: P, w: number) => {
  const e = Object.assign(new Event(type, {bubbles: true, cancelable: true}), {pointerId, pointerType: 'touch', clientX: p.x, clientY: p.y, width: w, height: w});
  Object.defineProperty(e, 'timeStamp', {value: (clock += 8)});
  document.elementFromPoint(p.x, p.y)!.dispatchEvent(e);
};
const write = async (ink: Ink[]) => {
  const all = ink.flatMap((s) => s.points);
  const [x0, y0] = [Math.min(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y))];
  for (const s of ink) await act(async () => {
    const q = s.points.map((p) => ({x: p.x - x0 + 80, y: p.y - y0 + 140}));
    const i = ++id;
    send('pointerdown', i, q[0], 1);
    q.slice(1).forEach((p) => send('pointermove', i, p, 1));
    send('pointerup', i, q.at(-1)!, 1);
  });
};
/** khung ô trống chưa ghi chữ có thể là bảng số liệu: chỉ tự mở khi biết đang dạy Sinh */
const teachBiology = async () => {
  const btn = () => screen.getByTestId('ai-fab-subject');
  for (let k = 0; k < 4 && !/Sinh/.test(btn().textContent ?? ''); k++) await act(async () => btn().click());
};
const state = () => JSON.stringify(liveState()?.controls.map((c) => c.value));

beforeEach(() => {
  Object.assign(window, {innerWidth: 1200, innerHeight: 800});
  document.elementFromPoint = () => screen.queryByTestId('chalkboard-canvas');
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({left: 0, top: 0, right: 1200, bottom: 800, width: 1200, height: 800, x: 0, y: 0, toJSON: () => ''});
  const m = {a: 0.6, d: 0.6, e: 700, f: 100, b: 0, c: 0};
  Object.assign(SVGElement.prototype, {getScreenCTM: () => ({...m, inverse: () => ({a: 1 / m.a, d: 1 / m.d, e: -m.e / m.a, f: -m.f / m.d, b: 0, c: 0})})});
  off = installChalkFrame({on: true, handPx: 40});
});
afterEach(() => {
  cleanup();
  off();
  delete (SVGElement.prototype as unknown as Record<string, unknown>).getScreenCTM;
  vi.restoreAllMocks();
});

// lục giác trơn, không ở môn Hóa thì có thể chỉ là hình học: cố ý không tự mở, phải khoanh
const ALL: Record<string, () => Ink[]> = {
  ...Object.fromEntries(Object.entries({...MECH, ...OPTICS, ...GRAPHS, ...CHEM, ...BIO, ...MORE}).filter(([k]) => k !== 'cyclohexane').map(([k, f]) => [k, () => f(3)])),
  ...Object.fromEntries(Object.entries(CASES).map(([k, [f]]) => [`mạch ${k}`, () => f(pen(3))])),
};
const [part, parts] = (process.env.WALK ?? '').split('/').map(Number);
const names = parts ? Object.keys(ALL).filter((_, i) => i % parts === part) : ['lever', 'mạch hộp vẽ bốn nét'];
for (const name of names)
  it(name, async () => {
    render(<SmartboardCanvas frameMode />);
    if (name === 'cross4') await teachBiology();
    await write(ALL[name]());
    for (let k = 0; k < 60 && !chalkHold(); k++) await wait(100);
    const h = chalkHold();
    expect(h, 'dừng tay mà mô hình không tự mở').not.toBeNull();
    expect(h!.grips?.length, 'không có vật cầm').toBeGreaterThan(0);
    const dead: string[] = [];
    for (const g of h!.grips!.slice(0, 4)) {
      const c = {x: (g.box.x0 + g.box.x1) / 2, y: (g.box.y0 + g.box.y1) / 2};
      let ok = false;
      for (const [dx, dy] of [[0, -90], [90, 0], [0, 90], [-90, 0]]) {
        const was = state();
        const i = ++id;
        await act(async () => send('pointerdown', i, c, 60));
        await wait(100);
        const rest = state();
        for (let k = 1; k <= 6; k++) await act(async () => send('pointermove', i, {x: c.x + (dx * k) / 6, y: c.y + (dy * k) / 6}, 60));
        await wait(100);
        ok ||= state() !== was;
        await act(async () => send('pointerup', i, {x: c.x + dx, y: c.y + dy}, 60));
        expect(rest, `${g.name}: mới đặt tay đã đổi`).toBe(was);
        await wait(100);
        if (ok) break;
      }
      if (!ok) dead.push(g.name);
    }
    expect(dead, 'nắm vật đã vẽ rồi kéo mà mô hình không đổi').toEqual([]);
  });
