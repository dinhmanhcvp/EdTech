// Tab Khung: vẽ xong dừng tay thì nét tay thành sơ đồ chuẩn rồi mô hình nổi lên bên cạnh, chạm vào mô hình là cầm vật. Không bấm nút nào.
import React from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {handBus, handGrab, GRAB_ATTR, installChalkFrame, type GrabTarget} from '../utils/chalkFrame';
import {MECH, sketchPad, write as words} from './drawnInk.fixture';
import {CASES, pen, type Ink} from './circuitInk.fixture';

const ai = vi.hoisted(() => ({text: '', calls: 0}));
vi.mock('../utils/inkConvert', async (orig) => ({
  ...(await orig<typeof import('../utils/inkConvert')>()),
  recognizeWithAi: async () => {
    ai.calls++;
    return ai.text ? {lines: [{text: ai.text, latex: ai.text}], ms: 1} : null;
  },
}));
const tidy = vi.hoisted(() => ({calls: 0}));
vi.mock('../utils/circuit/sketchCircuit', async (orig) => {
  const m = await orig<typeof import('../utils/circuit/sketchCircuit')>();
  return {...m, tidyStrokes: (c: Parameters<typeof m.tidyStrokes>[0]) => (tidy.calls++, m.tidyStrokes(c))};
});
vi.setConfig({testTimeout: 60_000});

type P = {x: number; y: number};
let off = () => {};
let clock = 1000;
let id = 100;
const wait = async (ms: number) => {
  for (let k = 0; k < ms; k += 200) await act(async () => {
    await new Promise((r) => setTimeout(r, 200));
    clock += 200;
  });
};
const send = (type: string, pointerId: number, p: P, w = 1) => {
  const e = Object.assign(new Event(type, {bubbles: true, cancelable: true}), {pointerId, pointerType: 'touch', clientX: p.x, clientY: p.y, width: w, height: w});
  Object.defineProperty(e, 'timeStamp', {value: (clock += 8)});
  document.elementFromPoint(p.x, p.y)!.dispatchEvent(e);
};
/** phấn viết các nét, góc trên trái của hình ở (x, y) */
const write = async (ink: Ink[], x = 80, y = 140) => {
  const all = ink.flatMap((s) => s.points);
  const [x0, y0] = [Math.min(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y))];
  for (const s of ink) await act(async () => {
    const q = s.points.map((p) => ({x: p.x - x0 + x, y: p.y - y0 + y}));
    const i = ++id;
    send('pointerdown', i, q[0]);
    q.slice(1).forEach((p) => send('pointermove', i, p));
    send('pointerup', i, q.at(-1)!);
  });
};
const model = () => screen.queryByTestId('scene-lab')?.getAttribute('data-preset') ?? null;
const overlay = () => screen.queryByTestId('hologram-simulation-overlay');
const circuit = () => CASES['hộp vẽ bốn nét'][0](pen(3));
const text = () => words(sketchPad(2), 100, 200, 40, 'SOSO');

describe('tab Khung trên bảng', () => {
  beforeEach(() => {
    ai.text = '';
    ai.calls = 0;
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

  it('vẽ xong mạch điện, dừng tay: nét tay thành sơ đồ chuẩn trước, mô hình nổi lên sau, không khung', async () => {
    render(<SmartboardCanvas frameMode />);
    const before = tidy.calls;
    await write(circuit());
    await wait(600);
    expect(tidy.calls).toBe(before); // còn đang vẽ
    await wait(1400);
    expect(tidy.calls).toBe(before + 1);
    expect(model()).toBeNull();
    await wait(1200);
    expect(model()).toBe('PHYS_CIRCUIT_SKETCH');
    expect(overlay()!.hasAttribute(GRAB_ATTR)).toBe(true);
    expect(overlay()!.className).toContain('holo-float');
    expect(screen.queryByTestId('btn-split-view-toggle')).toBeNull();
    // đã nắn xong thì đứng yên, không tự nắn đi nắn lại
    await wait(3000);
    expect(tidy.calls).toBe(before + 1);
  });

  it('bảng thường (không ở tab Khung) không tự mở', async () => {
    render(<SmartboardCanvas />);
    await write(circuit());
    await wait(3400);
    expect(model()).toBeNull();
  });

  it('chữ viết tay, công thức: dừng tay không tự mở, không gọi AI; khoanh một vòng mới trực quan', async () => {
    ai.text = 'y = x^2 - 4x + 3';
    for (const w of ['x=2', 'F=ma', 'SOSO']) {
      render(<SmartboardCanvas frameMode />);
      await write(words(sketchPad(2), 100, 200, 40, w));
      await wait(3600);
      expect([w, ai.calls, model(), screen.queryByTestId('simulation-widget')]).toEqual([w, 0, null, null]);
      if (w !== 'SOSO') cleanup();
    }
    const all = words(sketchPad(2), 100, 200, 40, 'SOSO').flatMap((s) => s.points);
    const [w, h] = [Math.max(...all.map((p) => p.x)) - Math.min(...all.map((p) => p.x)) + 68, Math.max(...all.map((p) => p.y)) - Math.min(...all.map((p) => p.y)) + 60];
    const fat = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
    await write([{points: Array.from({length: 65}, (_, i) => ({x: (w / 2) * fat(Math.cos(i / 10.2 - 1.4)), y: (h / 2) * fat(Math.sin(i / 10.2 - 1.4))}))}], 46, 110);
    await wait(3000);
    expect(screen.queryByTestId('simulation-widget')).not.toBeNull();
  });

  it('đang có mô hình, viết lời giải chỗ khác: mô hình giữ nguyên, không gọi AI đọc', async () => {
    render(<SmartboardCanvas frameMode />);
    await write(MECH.pendulum(3));
    await wait(3000);
    const before = ai.calls;
    ai.text = 'y = x^2 - 4x + 3';
    await write(text().map((s) => ({...s, points: s.points.map((p) => ({x: p.x, y: p.y}))})), 420);
    await wait(3400);
    expect(model()).toBe('DRAWN_PENDULUM');
    expect(ai.calls).toBe(before);
  });
});

describe('chạm trên mô hình nổi', () => {
  let ink: HTMLDivElement;
  let panel: HTMLDivElement;
  let got: string[];
  let un = () => {};
  const orig = document.elementFromPoint;
  beforeEach(() => {
    Object.assign(window, {innerWidth: 1200, innerHeight: 800});
    ink = document.createElement('div');
    ink.setAttribute('data-testid', 'chalkboard-canvas');
    panel = document.createElement('div');
    panel.setAttribute(GRAB_ATTR, '');
    document.body.append(ink, panel);
    document.elementFromPoint = (x) => (x > 600 ? panel : ink);
    got = [];
    ink.addEventListener('pointerdown', () => got.push('nét'));
    panel.addEventListener('click', () => got.push('bấm'));
    const t: GrabTarget = {hit: (x, y) => (Math.hypot(x - 800, y - 300) < 50 ? 1 : null), start: () => got.push('cầm'), move: (x) => got.push(`kéo ${Math.round(x)}`), end: () => got.push('buông'), cancel: () => got.push('trả')};
    un = handGrab.add(t);
    off = installChalkFrame({on: true, handPx: 40});
  });
  afterEach(() => {
    un();
    off();
    ink.remove();
    panel.remove();
    document.elementFromPoint = orig;
  });
  const drag = (n: number, w: number, x: number) => {
    send('pointerdown', n, {x, y: 300}, w);
    for (let k = 1; k <= 6; k++) send('pointermove', n, {x: x + 20 * k, y: 300}, w);
    send('pointerup', n, {x: x + 120, y: 300}, w);
  };
  it.each([['đầu bút', 1], ['cả bàn tay', 60]])('%s rê trên vật: cầm ngay, không thành nét, không phải chờ', (_, w) => {
    drag(1, w, 800);
    expect(got[0]).toBe('cầm');
    expect(got.at(-1)).toBe('buông');
    expect(got).not.toContain('nét');
    expect(Number(got.filter((s) => s.startsWith('kéo')).at(-1)!.split(' ')[1])).toBeGreaterThan(890);
  });
  it('chạm nhanh vẫn là bấm; ngoài mô hình vẫn là viết', () => {
    send('pointerdown', 2, {x: 900, y: 500});
    send('pointerup', 2, {x: 900, y: 500});
    expect(got).toEqual(['bấm']);
    drag(3, 1, 100);
    expect(got).toEqual(['bấm', 'nét']);
  });
  it('tay kia đang cầm vật thì viết chỗ khác không làm buông vật', () => {
    send('pointerdown', 4, {x: 800, y: 300}, 60);
    send('pointermove', 4, {x: 830, y: 300}, 60);
    drag(5, 1, 100);
    expect(got).toContain('cầm');
    expect(got).toContain('nét');
    expect(got).not.toContain('trả');
    send('pointerup', 4, {x: 830, y: 300}, 60);
    expect(got.at(-1)).toBe('buông');
    expect(handBus.listening).toBe(false);
  });
});
