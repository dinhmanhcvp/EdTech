// Đóng vai thầy đứng trước bảng phấn: viết bằng phấn (nét tay tự nhiên), đặt tay, nhấc tay, lau. Không bấm nút nào trên màn hình.
import React from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {CHALK_CMD, installChalkFrame} from '../utils/chalkFrame';
import {AUTO_INK_SCENES} from '../utils/autoInkPresets';
import {BIO, CHEM, DECOYS, GRAPHS, MECH, MORE, OPTICS, sketchPad, write as words} from './drawnInk.fixture';
import {asHand} from './handInk.fixture';
import {CASES, pen, type Ink} from './circuitInk.fixture';

// hàng trăm nét tay mỗi bài: chạy cả bộ cùng lúc thì chậm gấp nhiều lần chạy riêng
vi.setConfig({testTimeout: 120_000});

type P = {x: number; y: number};
let off = () => {};
let clock = 0;
let id = 100;
/** từng nhịp 200 ms: React chỉ chạy effect khi hết một nhịp act */
const wait = async (ms: number) => {
  for (let k = 0; k < ms; k += 200) await act(async () => {
    await new Promise((r) => setTimeout(r, Math.min(200, ms - k)));
    clock += Math.min(200, ms - k);
  });
};
const send = (type: string, pointerId: number, p: P, w: number) => {
  const e = Object.assign(new Event(type, {bubbles: true, cancelable: true}), {pointerId, pointerType: 'touch', clientX: p.x, clientY: p.y, width: w, height: w});
  Object.defineProperty(e, 'timeStamp', {value: (clock += 8)});
  screen.getByTestId('chalkboard-canvas').dispatchEvent(e);
};
/** phấn 1 px viết các nét, đưa hình về nửa trái bảng */
const write = async (ink: Ink[], k = 1, of = ink) => {
  const all = of.flatMap((s) => s.points);
  const [x0, y0] = [Math.min(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y))];
  for (const s of ink) {
    const q = s.points.map((p) => ({x: (p.x - x0) * k + 80, y: (p.y - y0) * k + 140}));
    await act(async () => {
      const i = ++id;
      send('pointerdown', i, q[0], 1);
      q.slice(1).forEach((p) => send('pointermove', i, p, 1));
      send('pointerup', i, q.at(-1)!, 1);
    });
  }
  return {x: (Math.max(...all.map((p) => p.x)) - x0) * k / 2 + 80, y: (Math.max(...all.map((p) => p.y)) - y0) * k / 2 + 140};
};
/** vết tay 50 px trên màn 1024 px: chưa tới mức xòe tay (xòe tay là xóa) */
const down = (p: P) => act(async () => send('pointerdown', ++id, p, 50));
const move = (p: P) => act(async () => send('pointermove', id, p, 50));
const up = (p: P) => act(async () => send('pointerup', id, p, 50));
/** đặt tay yên trên hình rồi nhấc: một thao tác */
const rest = async (p: P) => {
  await down(p);
  await wait(1900);
  await up(p);
};
const model = () => screen.queryByTestId('scene-lab')?.getAttribute('data-preset') ?? null;
const opened = async () => {
  await screen.findByTestId('scene-lab', undefined, {timeout: 4000});
  return model();
};

beforeEach(() => {
  // không gọi AI thật: AI Engine đang chạy trên máy thì bài khoanh chữ phải chờ nó và tốn hạn mức
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
  clock = 1000;
  document.elementFromPoint = () => screen.queryByTestId('chalkboard-canvas');
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({left: 0, top: 0, right: 1200, bottom: 800, width: 1200, height: 800, x: 0, y: 0, toJSON: () => ''});
  // jsdom không dàn trang: hình SVG của mô hình coi như nằm bên phải bảng
  const m = {a: 0.6, d: 0.6, e: 700, f: 100, b: 0, c: 0};
  Object.assign(SVGElement.prototype, {getScreenCTM: () => ({...m, inverse: () => ({a: 1 / m.a, d: 1 / m.d, e: -m.e / m.a, f: -m.f / m.d, b: 0, c: 0})})});
  off = installChalkFrame({on: true, handPx: 40});
  render(<SmartboardCanvas />);
});
afterEach(() => {
  cleanup();
  off();
  delete (SVGElement.prototype as unknown as Record<string, unknown>).getScreenCTM;
  vi.restoreAllMocks();
});

describe('bảng phấn: vẽ, đặt tay, lau', () => {
  it.each([
    ['DRAWN_PENDULUM', MECH.pendulum], ['DRAWN_LENS', OPTICS.lens], ['DRAWN_PEDIGREE', BIO.pedigree],
    ['PHYS_CIRCUIT_SKETCH', () => CASES['hộp vẽ bốn nét'][0](pen(3))],
  ] as const)('%s: vẽ bằng tay rồi đặt tay lên hình là mở, không chạm nút', async (name, make) => {
    const mid = await write(asHand(5, () => make(5)));
    await wait(200);
    expect(model()).toBeNull();
    await rest(mid);
    expect(await opened()).toBe(name);
    expect(screen.queryByTestId('sketch-alts')).toBeNull();
  });

  it('đóng mô hình rồi đặt tay lại lên đúng hình đó: mở lại được', async () => {
    const mid = await write(MECH.pendulum(3));
    await rest(mid);
    await opened();
    await act(async () => fireEvent.click(screen.getByTestId('holo-ctx-close-btn')));
    await wait(300);
    expect(model()).toBeNull();
    await rest(mid);
    expect(await opened()).toBe('DRAWN_PENDULUM');
  });

  it('viên bi vẽ cách xa mặt đất vẫn là một hình', async () => {
    await rest(await write(MORE.fall(3), 1.6));
    expect(await opened()).toBe('PHYS_FREE_FALL');
  });

  it('cầm vật trên hình phấn: mô hình dừng chờ, buông tay là chạy', async () => {
    const mid = await write(MECH.pendulum(3));
    await rest(mid);
    await opened();
    await wait(300);
    const running = () => screen.getAllByRole('button').some((b) => b.textContent?.trim() === 'Dừng');
    await down(mid);
    await wait(700);
    for (let k = 1; k <= 6; k++) await move({x: mid.x + 10 * k, y: mid.y});
    expect(running()).toBe(false);
    await up({x: mid.x + 60, y: mid.y});
    expect(running()).toBe(true);
  });

  it('vẽ thêm một nét vào vòng benzene: mô hình đổi sang toluene, không chạm gì thêm', async () => {
    const full = CHEM.toluene(3);
    const mid = await write(full.slice(0, -1), 1, full);
    await rest(mid);
    await opened();
    expect(screen.getByTestId('scene-lab').textContent).not.toMatch(/tolu/i);
    await write(full.slice(-1), 1, full);
    await wait(2200);
    expect(screen.getByTestId('scene-lab').textContent).toMatch(/tolu/i);
  });

  it('dòng chữ, tam giác: đặt tay lên không mở gì', async () => {
    await rest(await write(asHand(4, () => DECOYS.triangle(4))));
    await wait(600);
    expect(model()).toBeNull();
    const words = AUTO_INK_SCENES.find((q) => q.id === 'SCENE_2_CHEMISTRY')!.strokes as Ink[];
    await rest(await write(words.slice(0, 12)));
    await wait(600);
    expect(model()).toBeNull();
  });

  it('lau hết hình thì mô hình tự cất', async () => {
    const mid = await write(OPTICS.lens(3));
    await rest(mid);
    await opened();
    const at = (k: number) => ({x: 80 + 700 * Math.abs(((k / 14) % 2) - 1), y: 100 + k * 2.2});
    await act(async () => send('pointerdown', ++id, at(0), 160));
    for (let k = 1; k < 230; k++) await act(async () => send('pointermove', id, at(k), 160));
    await act(async () => send('pointerup', id, at(229), 160));
    await wait(1600);
    expect(model()).toBeNull();
  });

  it('đồ thị chưa rõ môn: mở cách khả dĩ nhất, chạm Trực quan lần nữa là đổi cách hiểu', async () => {
    await rest(await write(GRAPHS.energy(3)));
    const first = await opened();
    await act(async () => window.dispatchEvent(new CustomEvent(CHALK_CMD, {detail: 'visualize'})));
    await wait(300);
    expect(model()).not.toBe(first);
    expect(screen.queryByTestId('sketch-alts')).toBeNull();
  });
});

describe('khoanh phấn: một lần là trực quan, hai lần là trọng tâm', () => {
  /** vòng khoanh tay quanh phần vừa viết */
  const circle = async (ink: Ink[], turns = 1, k = 1, ms = 1400) => {
    const all = ink.flatMap((s) => s.points);
    const [w, h] = [(Math.max(...all.map((p) => p.x)) - Math.min(...all.map((p) => p.x))) * k, (Math.max(...all.map((p) => p.y)) - Math.min(...all.map((p) => p.y))) * k];
    const n = 64 * turns;
    const q = Array.from({length: n + 1}, (_, i) => {
      const a = -1.4 + (i / n) * 2 * Math.PI * turns;
      const fat = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
      const r = 1 + 0.04 * Math.sin(3 * a);
      return {x: 80 + w / 2 + (w / 2 + 34) * r * fat(Math.cos(a)), y: 140 + h / 2 + (h / 2 + 30) * r * fat(Math.sin(a))};
    });
    await act(async () => {
      const i = ++id;
      send('pointerdown', i, q[0], 1);
      q.slice(1).forEach((p) => send('pointermove', i, p, 1));
      send('pointerup', i, q.at(-1)!, 1);
    });
    await wait(ms);
  };
  const said = () => document.body.textContent ?? '';

  it('khoanh hình con lắc: mở mô hình; khoanh lại lần nữa: thành trọng tâm, mô hình giữ nguyên', async () => {
    const ink = MECH.pendulum(3);
    await write(ink);
    expect(model()).toBeNull();
    await circle(ink);
    expect(said()).toMatch(/Trực quan phần vừa khoanh/);
    expect(await opened()).toBe('DRAWN_PENDULUM');
    await circle(ink);
    expect(said()).toMatch(/Đã đánh dấu trọng tâm/);
    expect(model()).toBe('DRAWN_PENDULUM');
  });

  it('khoanh hai vòng quanh hình chưa dựng: chỉ nhấn trọng tâm, không mở gì', async () => {
    const ink = MECH.pendulum(3);
    await write(ink);
    await circle(ink, 2);
    expect(said()).toMatch(/Đã đánh dấu trọng tâm/);
    await wait(800);
    expect(model()).toBeNull();
  });

  it('vẽ tiếp ngay vào trong vòng thì không phải khoanh', async () => {
    const ink = words(sketchPad(2), 100, 200, 40, 'SOSO');
    await write(ink);
    await circle(ink, 1, 1, 200);
    await write(ink.slice(0, 1));
    await wait(1400);
    expect(said()).not.toMatch(/Đã đánh dấu trọng tâm/);
  });

  it('khoanh dòng chữ: một lần thì trực quan, không thành trọng tâm; khoanh thêm lần nữa thì thành trọng tâm', async () => {
    const ink = words(sketchPad(2), 100, 200, 40, 'SOSO');
    await write(ink);
    await circle(ink);
    expect(said()).toMatch(/Trực quan phần vừa khoanh|cơ sở dữ liệu chưa có mô hình|không mở mô hình nào/);
    expect(said()).not.toMatch(/Đã đánh dấu trọng tâm/);
    await circle(ink);
    expect(said()).toMatch(/Đã đánh dấu trọng tâm/);
  });

  it('khoanh hai vòng rời, liền tay nhau: trọng tâm, không mở gì', async () => {
    const ink = MECH.pendulum(3);
    await write(ink);
    await circle(ink, 1, 1, 200);
    await circle(ink);
    expect(said()).toMatch(/Đã đánh dấu trọng tâm/);
    expect(model()).toBeNull();
  });
});
