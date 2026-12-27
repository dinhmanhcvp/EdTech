// Khung cảm ứng trên bảng phấn: vết nhỏ là nét phấn, vết to là tay / vật điều khiển mô hình
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createElement} from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import KhungPage from '../app/khung/page';
import {applyMap, CHALK_CMD, CHALK_STATS_KEY, CHALK_TOUCH, CHALK_WIPE, type ChalkWipe, INK_STALE_MS, REST_MS, TOUCH_MS, loadChalkFrame, CHALK_FRAME_KEY, cornerFromHold, GROUP_MS, HAND_MODE_IDLE_MS, HAND_WAIT_MS, handBus, handGrab, homography, installChalkFrame, loadChalkStats, thresholdBetween, type HandPos, chalkInk, GRAB_ATTR, poseLimits, poseOf} from '../utils/chalkFrame';

// khung lắp xoay 90° như khung thật đo ngày 21/12: viết ngang trên bảng ra nét dọc trên màn
const ROT: [number, number][] = [[1, 0], [1, 1], [0, 1], [0, 0]]; // toạ độ khung báo khi chạm góc TT, TP, DP, DT
const SCREEN: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];

describe('Hiệu chỉnh 4 góc', () => {
  it('đưa đúng 4 góc và điểm giữa về màn chiếu, kể cả khung xoay / lệch', () => {
    const h = homography(ROT, SCREEN)!;
    ROT.forEach((p, i) => applyMap(h, p[0], p[1]).forEach((v, k) => expect(v).toBeCloseTo(SCREEN[i][k], 6)));
    const skew = homography([[0.1, 0.05], [0.92, 0.1], [0.95, 0.9], [0.05, 0.97]], SCREEN)!;
    applyMap(skew, 0.95, 0.9).forEach((v, k) => expect(v).toBeCloseTo([1, 1][k], 6));
  });
  it('góc phải giữ đủ lâu và không trùng góc đã chốt', () => {
    expect(cornerFromHold([], [[0.9, 0.1]], 120)).toHaveProperty('err');
    expect(cornerFromHold([[0.96, 0.02]], [[0.963, 0.019]], 900)).toHaveProperty('err');
    expect(cornerFromHold([[0.96, 0.02]], [[0.96, 0.95], [0.97, 0.97]], 900)).toEqual({ok: [0.965, 0.96]});
  });
  it('chạm trùng chỗ → không tính được', () => {
    expect(homography([[0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], SCREEN)).toBeNull();
  });
});

const ptr = (type: string, o: {id: number; x: number; y: number; w: number}) =>
  Object.assign(new Event(type, {bubbles: true, cancelable: true}), {pointerId: o.id, pointerType: 'touch', clientX: o.x, clientY: o.y, width: o.w, height: o.w});

describe('Dáng tay', () => {
  it('nắm tay và xòe tay phân biệt được trên bảng 2,4 m và 3,6 m khi chưa đo', () => {
    for (const m of [2.4, 3.6]) {
      const px = (cm: number) => (cm / 100 / m) * 1920;
      expect(poseOf(px(8), {}, 1920), `${m}`).toBe('fist');
      expect(poseOf(px(20), {}, 1920), `${m}`).toBe('open');
    }
  });
  it('mức đo ở /khung: chia khoảng giữa làm ba; hai dáng báo rộng như nhau thì không đặt được', () => {
    expect(poseLimits([50, 55, 60], [120, 130, 140])).toEqual({fistPx: 80, openPx: 100});
    expect(poseLimits([50, 60], [62, 70])).toBeNull();
    expect(poseLimits([], [90])).toBeNull();
  });
});

describe('Ngưỡng cỡ vết chạm', () => {
  it('đặt giữa vết phấn và vết tay', () => {
    expect(thresholdBetween([6, 8, 9, 10], [70, 90, 120])).toBe(40);
  });
  it('khung báo cùng một cỡ cho mọi vết → không phân biệt được', () => {
    expect(thresholdBetween([1, 1, 1], [1, 1])).toBeNull();
    expect(thresholdBetween([], [80])).toBeNull();
  });
});

describe('Chế độ bảng phấn', () => {
  /** mức đo khiến mọi vết ở đây đều chưa rõ nắm hay xòe: các bài dưới kiểm luật chung; dáng tay có bài riêng */
  const ANY = {fistPx: 2, openPx: 900};
  let off = () => {};
  let board: HTMLDivElement;
  const orig = document.elementFromPoint;
  beforeEach(() => {
    vi.useFakeTimers();
    board = document.createElement('div');
    document.body.appendChild(board);
    document.elementFromPoint = () => board;
  });
  afterEach(() => {
    off();
    vi.useRealTimers();
    document.elementFromPoint = orig;
    board.remove();
  });
  const watch = () => {
    const got: string[] = [];
    for (const t of ['pointerdown', 'pointermove', 'pointerup'])
      board.addEventListener(t, (e) => {
        if (!e.isTrusted && e instanceof PointerEvent) got.push(`${t[7]} ${e.pointerId} ${Math.round(e.clientX)},${Math.round(e.clientY)}`);
      });
    return got;
  };
  const hands = () => {
    const got: HandPos[] = [];
    return {got, unsub: handBus.subscribe((h) => got.push(h))};
  };

  it('nét phấn tới bảng ngay, đủ, đúng thứ tự; vết cỡ ngón tay thì chờ xem có phải bàn tay; sự kiện gốc không tới bảng', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const got = watch();
    board.dispatchEvent(ptr('pointerdown', {id: 1, x: 10, y: 10, w: 1}));
    board.dispatchEvent(ptr('pointermove', {id: 1, x: 20, y: 10, w: 1}));
    expect(got).toEqual(['d 1 10,10', 'm 1 20,10']);
    board.dispatchEvent(ptr('pointerdown', {id: 2, x: 900, y: 600, w: 6}));
    expect(got).toHaveLength(2);
    board.dispatchEvent(ptr('pointermove', {id: 1, x: 30, y: 10, w: 1}));
    board.dispatchEvent(ptr('pointerup', {id: 1, x: 30, y: 10, w: 1}));
    expect(got).toEqual(['d 1 10,10', 'm 1 20,10', 'm 1 30,10', 'u 1 30,10']);
  });

  it('phấn đi thành nét trên hình mô hình: viết lên bảng, không tới mô hình; chạm nhanh vẫn tới mô hình', () => {
    const widget = document.createElement('div');
    widget.dataset.testid = 'simulation-widget';
    const cv = document.createElement('canvas');
    widget.appendChild(cv);
    const ink = document.createElement('canvas');
    ink.dataset.testid = 'chalkboard-canvas';
    document.body.append(widget, ink);
    document.elementFromPoint = () => cv;
    const log = (el: Element) => {
      const got: string[] = [];
      for (const t of ['pointerdown', 'pointermove', 'pointerup']) el.addEventListener(t, (e) => !e.isTrusted && got.push(t[7]));
      return got;
    };
    const onModel = log(cv);
    const onInk = log(ink);
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    board.dispatchEvent(ptr('pointerdown', {id: 5, x: 100, y: 100, w: 1}));
    vi.advanceTimersByTime(GROUP_MS + 5);
    board.dispatchEvent(ptr('pointermove', {id: 5, x: 104, y: 100, w: 1}));
    expect(onModel.concat(onInk)).toEqual([]); // chưa biết là nét hay chạm: giữ lại
    board.dispatchEvent(ptr('pointermove', {id: 5, x: 140, y: 100, w: 1}));
    board.dispatchEvent(ptr('pointerup', {id: 5, x: 140, y: 100, w: 1}));
    expect(onInk).toEqual(['d', 'm', 'm', 'u']);
    expect(onModel).toEqual([]);
    // chạm nhanh tại chỗ (ngón tay chọn bộ phận): vẫn giao cho mô hình
    board.dispatchEvent(ptr('pointerdown', {id: 6, x: 100, y: 100, w: 1}));
    vi.advanceTimersByTime(GROUP_MS + 5);
    board.dispatchEvent(ptr('pointerup', {id: 6, x: 101, y: 100, w: 1}));
    expect(onModel).toEqual(['d', 'u']);
    widget.remove();
    ink.remove();
  });

  it('vết to: không thành nét, phát vị trí tay; cỡ dao động khi rê vẫn là tay', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {got, unsub} = hands();
    const ink = watch();
    const W = window.innerWidth;
    const dot = () => document.querySelector('[data-testid="chalk-hand-dot"]')?.getAttribute('data-state') ?? null;
    board.dispatchEvent(ptr('pointerdown', {id: 2, x: W / 4, y: 0, w: 90}));
    expect(dot()).toBe('wait'); // màn chiếu: vòng chờ tại chỗ tay
    vi.advanceTimersByTime(HAND_WAIT_MS); // đặt yên thì vẫn có thể là tay tì: chưa đổi gì
    expect(dot()).toBe('wait');
    expect(got).toEqual([]);
    board.dispatchEvent(ptr('pointermove', {id: 2, x: W / 2, y: 0, w: 20}));
    expect((document.querySelector('[data-testid="chalk-hand-dot"]') as HTMLElement).style.transform).toBe(`translate(${W / 2}px, 0px)`);
    expect(dot()).toBe('on');
    board.dispatchEvent(ptr('pointerup', {id: 2, x: W / 2, y: 0, w: 20}));
    expect(dot()).toBeNull();
    vi.advanceTimersByTime(500);
    expect(ink).toEqual([]);
    expect(got.map((h) => [h.u, h.down])).toEqual([[0.5, true], [0.5, false]]);
    unsub();
  });

  it('bàn tay báo thành vài điểm nhỏ gần nhau cùng lúc → tay, không vẽ nét nào', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {got, unsub} = hands();
    const ink = watch();
    board.dispatchEvent(ptr('pointerdown', {id: 7, x: 100, y: 100, w: 5}));
    vi.advanceTimersByTime(40);
    board.dispatchEvent(ptr('pointerdown', {id: 8, x: 130, y: 110, w: 6}));
    board.dispatchEvent(ptr('pointerdown', {id: 9, x: 150, y: 90, w: 4}));
    vi.advanceTimersByTime(HAND_WAIT_MS + 100);
    board.dispatchEvent(ptr('pointermove', {id: 7, x: 200, y: 100, w: 5}));
    ['7', '8', '9'].forEach((id) => board.dispatchEvent(ptr('pointerup', {id: +id, x: 200, y: 100, w: 5})));
    vi.advanceTimersByTime(300);
    expect(ink).toEqual([]);
    expect(got.length).toBeGreaterThan(2);
    expect(got.at(-1)?.down).toBe(false);
    unsub();
  });

  it('nút Trực quan: chạm nhanh trong vùng nút = lệnh, không thành nét; chạm lâu / ngoài nút thì không', () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    off = installChalkFrame({...ANY, on: true, handPx: 40, buttons: {visualize: [0.9, 0.9]}});
    const ink = watch();
    let cmds = 0;
    const on = () => cmds++;
    window.addEventListener(CHALK_CMD, on);
    const bx = 0.9 * W;
    const by = 0.9 * H;
    board.dispatchEvent(ptr('pointerdown', {id: 11, x: bx, y: by, w: 4}));
    board.dispatchEvent(ptr('pointerdown', {id: 12, x: bx + 5, y: by + 3, w: 4})); // ngón báo thành 2 điểm: vẫn là bấm nút
    vi.advanceTimersByTime(200);
    board.dispatchEvent(ptr('pointerup', {id: 11, x: bx, y: by, w: 4}));
    board.dispatchEvent(ptr('pointerup', {id: 12, x: bx + 5, y: by + 3, w: 4}));
    expect(cmds).toBe(1); // 2 điểm của một ngón: một lệnh
    const once = cmds;
    // giữ lâu trên nút: không phải bấm
    board.dispatchEvent(ptr('pointerdown', {id: 13, x: bx, y: by, w: 4}));
    vi.advanceTimersByTime(2000);
    board.dispatchEvent(ptr('pointerup', {id: 13, x: bx, y: by, w: 4}));
    expect(cmds).toBe(once);
    vi.advanceTimersByTime(300);
    expect(ink).toEqual([]);
    window.removeEventListener(CHALK_CMD, on);
  });

  it('dải 5 ô: chạm ô nào ra lệnh ô đó; chạm lại sau 0,5 s thì tính lần nữa', () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const buttons = {visualize: [0.3, 0.95], undo: [0.4, 0.95], erase: [0.5, 0.95], ask: [0.6, 0.95], page: [0.7, 0.95]} as const;
    off = installChalkFrame({...ANY, on: true, handPx: 40, buttons: buttons as never});
    const got: string[] = [];
    const on = (e: Event) => got.push((e as CustomEvent).detail);
    window.addEventListener(CHALK_CMD, on);
    let id = 60;
    const tap = (u: number, ms: number) => {
      const o = {id: id++, x: u * W + 8, y: 0.95 * H - 5, w: 4};
      board.dispatchEvent(Object.defineProperty(ptr('pointerdown', o), 'timeStamp', {value: ms}));
      board.dispatchEvent(Object.defineProperty(ptr('pointerup', o), 'timeStamp', {value: ms + 120}));
    };
    tap(0.3, 1000);
    tap(0.4, 2000);
    tap(0.5, 3000);
    tap(0.6, 4000);
    tap(0.7, 5000);
    tap(0.4, 6000);
    tap(0.4, 6200); // lặp trong 0,5 s: bỏ
    tap(0.4, 7000);
    expect(got).toEqual(['visualize', 'undo', 'erase', 'ask', 'page', 'undo', 'undo']);
    window.removeEventListener(CHALK_CMD, on);
  });

  it('cấu hình cũ chỉ có một nút Trực quan vẫn chạy', () => {
    localStorage.setItem(CHALK_FRAME_KEY, JSON.stringify({...ANY, on: true, handPx: 40, button: [0.9, 0.9]}));
    expect(loadChalkFrame().buttons).toEqual({visualize: [0.9, 0.9]});
    localStorage.setItem(CHALK_FRAME_KEY, JSON.stringify({...ANY, on: true, handPx: 40, buttons: {undo: [0.2, 0.9], bad: [1, 1], ask: ['x', 1]}}));
    expect(loadChalkFrame().buttons).toEqual({undo: [0.2, 0.9]});
    localStorage.removeItem(CHALK_FRAME_KEY);
  });

  it('trượt từ nút đi: nút dời theo (nam châm), không ra lệnh, không thành nét', () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const cfg: Parameters<typeof installChalkFrame>[0] = {...ANY, on: true, handPx: 40, buttons: {visualize: [0.9, 0.9], undo: [0.8, 0.9]}};
    off = installChalkFrame(cfg);
    const ink = watch();
    let cmds = 0;
    const on = () => cmds++;
    window.addEventListener(CHALK_CMD, on);
    board.dispatchEvent(ptr('pointerdown', {id: 21, x: 0.9 * W, y: 0.9 * H, w: 30}));
    for (let i = 1; i <= 10; i++) board.dispatchEvent(ptr('pointermove', {id: 21, x: (0.9 - 0.04 * i) * W, y: 0.7 * H, w: 30}));
    board.dispatchEvent(ptr('pointerup', {id: 21, x: 0.5 * W, y: 0.7 * H, w: 30}));
    expect(cfg.buttons!.visualize![0]).toBeCloseTo(0.5, 2);
    expect(cfg.buttons!.undo).toEqual([0.8, 0.9]); // ô khác đứng yên
    expect(cmds).toBe(0);
    // chạm nhanh vào chỗ mới = lệnh
    board.dispatchEvent(ptr('pointerdown', {id: 22, x: 0.5 * W, y: 0.7 * H, w: 4}));
    board.dispatchEvent(ptr('pointerup', {id: 22, x: 0.5 * W, y: 0.7 * H, w: 4}));
    expect(cmds).toBe(1);
    vi.advanceTimersByTime(300);
    expect(ink).toEqual([]);
    window.removeEventListener(CHALK_CMD, on);
  });

  // sự kiện có mốc thời gian định trước (điểm kẹt cần thời gian trôi)
  const ptrT = (type: string, o: {id: number; x: number; y: number; w: number}, ms: number) => Object.defineProperty(ptr(type, o), 'timeStamp', {value: ms});

  it('tì tay khi đang viết phấn: nét vẫn vẽ, mô hình không bị kéo', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const ink = watch();
    const seen: HandPos[] = [];
    const un = handBus.subscribe((h) => seen.push(h));
    board.dispatchEvent(ptr('pointerdown', {id: 31, x: 300, y: 300, w: 1}));
    vi.advanceTimersByTime(GROUP_MS + 10);
    board.dispatchEvent(ptr('pointermove', {id: 31, x: 320, y: 305, w: 1}));
    // cạnh bàn tay chạm bảng (vết to) trong lúc phấn chưa nhấc
    board.dispatchEvent(ptr('pointerdown', {id: 32, x: 380, y: 360, w: 70}));
    board.dispatchEvent(ptr('pointermove', {id: 32, x: 390, y: 362, w: 70}));
    board.dispatchEvent(ptr('pointermove', {id: 31, x: 340, y: 310, w: 1}));
    board.dispatchEvent(ptr('pointerup', {id: 32, x: 390, y: 362, w: 70}));
    board.dispatchEvent(ptr('pointerup', {id: 31, x: 340, y: 310, w: 1}));
    expect(seen).toEqual([]);
    expect(ink.filter((t) => t.startsWith('m 31')).length).toBe(2);
    un();
  });

  it('thêm / nhấc ngón không làm vị trí tay nhảy; rê thì về đúng tâm', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const seen: HandPos[] = [];
    const un = handBus.subscribe((h) => seen.push(h));
    const W = window.innerWidth;
    board.dispatchEvent(ptr('pointerdown', {id: 41, x: 0.2 * W, y: 300, w: 70}));
    vi.advanceTimersByTime(HAND_WAIT_MS);
    board.dispatchEvent(ptr('pointermove', {id: 41, x: 0.22 * W, y: 300, w: 70}));
    board.dispatchEvent(ptr('pointermove', {id: 41, x: 0.2 * W, y: 300, w: 70}));
    seen.length = 0;
    board.dispatchEvent(ptr('pointerdown', {id: 42, x: 0.4 * W, y: 300, w: 6})); // tâm thô nhảy 0,2 → 0,3
    expect(seen[0].u).toBeCloseTo(0.2, 3); // không nhảy
    // rê cả bàn tay: phần bù nhỏ dần, về đúng tâm thật
    for (let i = 1; i <= 8; i++) {
      board.dispatchEvent(ptr('pointermove', {id: 41, x: (0.2 + 0.01 * i) * W, y: 300, w: 70}));
      board.dispatchEvent(ptr('pointermove', {id: 42, x: (0.4 + 0.01 * i) * W, y: 300, w: 6}));
    }
    expect(seen.at(-1)!.u).toBeCloseTo(0.38, 2);
    board.dispatchEvent(ptr('pointerup', {id: 42, x: 0.4 * W, y: 300, w: 6}));
    board.dispatchEvent(ptr('pointerup', {id: 41, x: 0.2 * W, y: 300, w: 70}));
    expect(seen.at(-1)!.down).toBe(false);
    un();
  });

  it('điểm kẹt của khung (không bao giờ nhấc) bị bỏ sau HAND_STALE_MS: không kéo lệch tay, không nuốt nét phấn', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const ink = watch();
    const seen: HandPos[] = [];
    const un = handBus.subscribe((h) => seen.push(h));
    const W = window.innerWidth;
    board.dispatchEvent(ptrT('pointerdown', {id: 51, x: 0.1 * W, y: 300, w: 70}, 1000)); // kẹt ở mép trái
    // 5 s sau: viết phấn ngay gần chỗ kẹt → vẫn là nét
    board.dispatchEvent(ptrT('pointerdown', {id: 52, x: 0.1 * W + 30, y: 320, w: 1}, 6000));
    vi.advanceTimersByTime(GROUP_MS + 10);
    board.dispatchEvent(ptrT('pointerup', {id: 52, x: 0.1 * W + 60, y: 320, w: 1}, 6200));
    expect(ink.some((t) => t.startsWith('d 52'))).toBe(true);
    // bàn tay mới ở bên phải: vị trí là của bàn tay đó, không bị điểm kẹt kéo về trái
    board.dispatchEvent(ptrT('pointerdown', {id: 53, x: 0.8 * W, y: 300, w: 70}, 7000));
    board.dispatchEvent(ptrT('pointermove', {id: 53, x: 0.8 * W, y: 330, w: 70}, 7000 + HAND_WAIT_MS));
    expect(seen.at(-1)!.u).toBeCloseTo(0.8, 2);
    un();
  });

  it('đã hiệu chỉnh: nét phấn được phát lại ở vị trí đã sửa', () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    off = installChalkFrame({...ANY, on: true, handPx: 40, map: homography(ROT, SCREEN)!});
    const got = watch();
    // khung báo (u=1, v=0) = góc trên-trái bảng; (u=1, v=1) = góc trên-phải
    board.dispatchEvent(ptr('pointerdown', {id: 5, x: W, y: 0, w: 1}));
    board.dispatchEvent(ptr('pointermove', {id: 5, x: W, y: H, w: 1}));
    board.dispatchEvent(ptr('pointerup', {id: 5, x: W, y: H, w: 1}));
    expect(got).toEqual(['d 5 0,0', `m 5 ${W},0`, `u 5 ${W},0`]);
  });

  it('tì tay TRƯỚC rồi mới đặt phấn: nét vẫn vẽ, mô hình không chạy, kể cả tay trượt theo dòng và nét thứ hai', () => {
    localStorage.removeItem(CHALK_STATS_KEY);
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const ink = watch();
    const seen: HandPos[] = [];
    const un = handBus.subscribe((h) => seen.push(h));
    board.dispatchEvent(ptr('pointerdown', {id: 71, x: 400, y: 360, w: 60})); // cạnh bàn tay tì
    vi.advanceTimersByTime(200);
    board.dispatchEvent(ptr('pointerdown', {id: 72, x: 360, y: 300, w: 1})); // đầu phấn ngay cạnh
    vi.advanceTimersByTime(GROUP_MS + 10);
    board.dispatchEvent(ptr('pointermove', {id: 71, x: 450, y: 362, w: 60})); // tay trượt theo dòng chữ
    board.dispatchEvent(ptr('pointerup', {id: 72, x: 410, y: 300, w: 1}));
    vi.advanceTimersByTime(800); // giữa hai nét: tay vẫn tì, vẫn trượt
    board.dispatchEvent(ptr('pointermove', {id: 71, x: 520, y: 362, w: 60}));
    board.dispatchEvent(ptr('pointerdown', {id: 73, x: 480, y: 300, w: 1}));
    vi.advanceTimersByTime(GROUP_MS + 10);
    board.dispatchEvent(ptr('pointerup', {id: 73, x: 500, y: 300, w: 1}));
    board.dispatchEvent(ptr('pointerup', {id: 71, x: 520, y: 362, w: 60}));
    expect(seen).toEqual([]);
    expect(document.querySelector('[data-testid="chalk-hand-dot"]')?.hasAttribute('data-state')).toBe(false); // tay tì: không hiện dấu
    expect(ink.some((t) => t.startsWith('d 72'))).toBe(true);
    expect(ink.some((t) => t.startsWith('d 73'))).toBe(true);
    // số đo cho /khung: phấn chạm sau tay 200 ms, vết tay tì 60 px
    expect(loadChalkStats()).toEqual({restDelayMs: [200], restPx: [60]});
    un();
  });

  it('phấn chạm trễ sau khi tay đã điều khiển: báo trả đại lượng về như cũ, rồi thôi điều khiển', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const seen: HandPos[] = [];
    const un = handBus.subscribe((h) => seen.push(h));
    board.dispatchEvent(ptr('pointerdown', {id: 81, x: 400, y: 360, w: 60}));
    vi.advanceTimersByTime(HAND_WAIT_MS + 50);
    board.dispatchEvent(ptr('pointermove', {id: 81, x: 420, y: 360, w: 60}));
    expect(seen.length).toBe(1);
    board.dispatchEvent(ptr('pointerdown', {id: 82, x: 360, y: 300, w: 1}));
    expect(seen.at(-1)?.cancel).toBe(true);
    board.dispatchEvent(ptr('pointermove', {id: 81, x: 500, y: 360, w: 60}));
    board.dispatchEvent(ptr('pointerup', {id: 81, x: 500, y: 360, w: 60}));
    expect(seen.length).toBe(2);
    un();
  });

  it('phấn viết đè lên thanh công cụ (thầy không nhìn thấy): thành nét, không bấm nút; ngón tay vẫn bấm được', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    board.dataset.testid = 'chalkboard-canvas';
    const bar = document.createElement('button');
    let clicks = 0;
    bar.addEventListener('click', () => clicks++);
    document.body.appendChild(bar);
    document.elementFromPoint = () => bar;
    const got = watch();
    board.dispatchEvent(ptr('pointerdown', {id: 3, x: 10, y: 10, w: 1}));
    board.dispatchEvent(ptr('pointerup', {id: 3, x: 10, y: 10, w: 1}));
    expect(got).toEqual(['d 3 10,10', 'u 3 10,10']); // dấu chấm
    expect(clicks).toBe(0);
    board.dispatchEvent(ptr('pointerdown', {id: 4, x: 10, y: 10, w: 6}));
    board.dispatchEvent(ptr('pointerup', {id: 4, x: 10, y: 10, w: 6}));
    expect(clicks).toBe(1);
    board.dispatchEvent(ptr('pointerdown', {id: 5, x: 10, y: 10, w: 6}));
    board.dispatchEvent(ptr('pointermove', {id: 5, x: 80, y: 10, w: 6}));
    board.dispatchEvent(ptr('pointerup', {id: 5, x: 80, y: 10, w: 6}));
    expect(clicks).toBe(1);
    expect(got.slice(2)).toEqual(['d 5 10,10', 'm 5 80,10', 'u 5 80,10']);
    bar.remove();
  });

  it('khung quên báo nhấc phấn: nét mới vẫn viết được, nét cũ được kết thúc', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const got = watch();
    board.dispatchEvent(ptrT('pointerdown', {id: 6, x: 10, y: 10, w: 1}, 1000));
    board.dispatchEvent(ptrT('pointermove', {id: 6, x: 50, y: 10, w: 1}, 1050));
    board.dispatchEvent(ptrT('pointerdown', {id: 7, x: 200, y: 10, w: 1}, 1060 + INK_STALE_MS));
    expect(got).toEqual(['d 6 10,10', 'm 6 50,10', 'u 6 50,10', 'd 7 200,10']);
  });

  /** ghi lại lệnh mở mô hình và lệnh lau */
  const signals = () => {
    const touch: [number, number][] = [];
    const wipe: ChalkWipe[] = [];
    const a = (e: Event) => touch.push((e as CustomEvent).detail);
    const b = (e: Event) => wipe.push((e as CustomEvent).detail);
    window.addEventListener(CHALK_TOUCH, a);
    window.addEventListener(CHALK_WIPE, b);
    return {touch, wipe, un: () => (window.removeEventListener(CHALK_TOUCH, a), window.removeEventListener(CHALK_WIPE, b))};
  };

  it('đặt tay rồi kéo một chiều: báo chỗ đặt, rồi báo dọc đường đi; tay tì để viết thì không', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {touch, wipe, un} = signals();
    const T = (type: string, id: number, x: number, w: number, t: number) => board.dispatchEvent(ptrT(type, {id, x, y: 300, w}, t));
    T('pointerdown', 151, 300, 60, 1000);
    for (let i = 1; i <= 20; i++) T('pointermove', 151, 300 + (i % 2), 60, 1000 + i * 100);
    expect(touch).toEqual([]);
    for (let i = 1; i <= 10; i++) T('pointermove', 151, 300 + i * 20, 60, 3000 + i * 50);
    expect(touch[0]).toEqual([300, 300]);
    expect(touch.at(-1)![0]).toBeGreaterThan(400);
    const n = touch.length;
    expect(n).toBeLessThan(6);
    T('pointerup', 151, 500, 60, 3600);
    // tì tay viết: phấn chạm gần
    T('pointerdown', 152, 300, 60, 9000);
    T('pointerdown', 153, 250, 1, 9200);
    T('pointermove', 152, 360, 60, 9000 + 2 * TOUCH_MS);
    expect(touch).toHaveLength(n);
    expect(wipe).toEqual([]);
    un();
  });

  it('đặt tay yên trên hình đủ lâu là mở, không phải kéo; tì tay viết hoặc nhấc sớm thì không', () => {
    vi.useFakeTimers();
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {touch, un} = signals();
    const T = (type: string, id: number, x: number, w: number, t: number) => board.dispatchEvent(ptrT(type, {id, x, y: 300, w}, t));
    T('pointerdown', 154, 300, 60, 1000);
    vi.advanceTimersByTime(REST_MS - 50);
    expect(touch).toEqual([]);
    vi.advanceTimersByTime(100);
    expect(touch).toEqual([[300, 300]]);
    vi.advanceTimersByTime(5000);
    expect(touch).toHaveLength(1);
    T('pointerup', 154, 300, 60, 8000);
    T('pointerdown', 155, 300, 60, 20000);
    vi.advanceTimersByTime(600);
    T('pointerup', 155, 300, 60, 20600);
    vi.advanceTimersByTime(3000);
    T('pointerdown', 156, 300, 60, 30000);
    vi.advanceTimersByTime(200);
    T('pointerdown', 157, 250, 1, 30200);
    vi.advanceTimersByTime(3000);
    expect(touch).toHaveLength(1);
    un();
    vi.useRealTimers();
  });

  it('đưa khăn qua lại ngoài vật cầm: xóa từ chỗ đặt, không mở mô hình; lắc vật trên hình vẽ thì vẫn là cầm', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {log, un} = drawnThing();
    const s = signals();
    const T = (type: string, id: number, x: number, y: number, t: number) => board.dispatchEvent(ptrT(type, {id, x, y, w: 80}, t));
    T('pointerdown', 161, 200, 600, 1000);
    const rub = [250, 300, 350, 300, 250, 200, 250, 300, 350];
    rub.forEach((x, i) => T('pointermove', 161, x, 600, 1050 + i * 50));
    expect(s.wipe[0]).toMatchObject({x0: 160, x1: 240, y0: 560, y1: 640, first: true});
    expect(s.wipe.filter((z) => z.first)).toHaveLength(1);
    expect(s.wipe.at(-1)!.x1).toBe(390);
    expect(s.touch).toEqual([]);
    T('pointerup', 161, 350, 600, 1600);
    const n = s.wipe.length;
    T('pointerdown', 162, 500, 300, 5000);
    [550, 500, 450, 500, 550, 500, 450].forEach((x, i) => T('pointermove', 162, x, 300, 5600 + i * 60));
    expect(s.wipe).toHaveLength(n);
    expect(log.at(-1)).toBe('tới 450');
    T('pointerup', 162, 450, 300, 6200);
    s.un();
    un();
  });

  it('cầm vật từ xa đưa zíc zắc: chỗ bảng trống thì vẫn là cầm, chỗ có nét phấn thì là lau (vật trả về)', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const T = (type: string, id: number, x: number, t: number) => board.dispatchEvent(ptrT(type, {id, x, y: 600, w: 80}, t));
    const run = (id: number, t0: number, ink: boolean) => {
      chalkInk.under = () => ink;
      const log: string[] = [];
      const un = handGrab.add({hit: () => null, reach: () => [500, 300], start: () => log.push('cầm'), move: () => log.push('tới'), end: () => log.push('buông'), cancel: () => log.push('trả về')});
      const s = signals();
      T('pointerdown', id, 200, t0);
      T('pointermove', id, 240, t0 + HAND_WAIT_MS + 20);
      [300, 350, 300, 250, 200, 250, 300, 350, 300, 250].forEach((x, i) => T('pointermove', id, x, t0 + HAND_WAIT_MS + 60 + i * 50));
      T('pointerup', id, 250, t0 + HAND_WAIT_MS + 700);
      s.un();
      un();
      chalkInk.under = null;
      return {log, wiped: s.wipe.length};
    };
    const blank = run(181, 1000, false);
    expect(blank.wiped).toBe(0);
    expect(blank.log[0]).toBe('cầm');
    expect(blank.log.at(-1)).toBe('buông');
    const inked = run(182, 9000, true);
    expect(inked.wiped).toBeGreaterThan(0);
    expect(inked.log.at(-1)).toBe('trả về');
  });

  it('mô hình mở ra khi tay đang đặt trên hình phấn: cầm được luôn, không phải nhấc tay đặt lại', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const T = (type: string, x: number, t: number) => board.dispatchEvent(ptrT(type, {id: 171, x, y: 300, w: 60}, t));
    T('pointerdown', 480, 1000);
    T('pointermove', 500, 1000 + HAND_WAIT_MS);
    const {log, un} = drawnThing();
    T('pointermove', 520, 1100 + HAND_WAIT_MS);
    expect(log[0]).toMatch(/^cầm/);
    T('pointerup', 520, 1200 + HAND_WAIT_MS);
    un();
  });

  /** vật vẽ bằng phấn ở (500, 300), bán kính 60 */
  const drawnThing = () => {
    const log: string[] = [];
    const un = handGrab.add({
      onChalk: true,
      hit: (x, y) => (Math.hypot(x - 500, y - 300) < 60 ? 0 : null),
      start: (x) => log.push(`cầm ${Math.round(x)}`),
      move: (x) => log.push(`tới ${Math.round(x)}`),
      end: () => log.push('buông'),
      cancel: () => log.push('trả về'),
    });
    return {log, un};
  };
  const send = (type: string, id: number, x: number, y: number, w: number) => board.dispatchEvent(ptr(type, {id, x, y, w}));

  it('đặt tay lên vật đã vẽ rồi kéo ngay: cầm ở chỗ đặt, không đợi hết giờ và không bị coi là trượt', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {log, un} = drawnThing();
    const ink = watch();
    send('pointerdown', 101, 500, 300, 60);
    for (let i = 1; i <= 8; i++) send('pointermove', 101, 500 + i * 20, 300, 60);
    expect(log.slice(0, 2)).toEqual(['cầm 500', 'tới 500']);
    expect(log.at(-1)).toBe('tới 660');
    send('pointerup', 101, 660, 300, 60);
    expect(log.at(-1)).toBe('buông');
    expect(ink).toEqual([]);
    un();
  });

  it('một ngón (5 px) đặt lên vật đã vẽ: cầm vật, không thành nét; chỗ khác trên bảng thì vẫn như cũ', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {log, un} = drawnThing();
    const ink = watch();
    send('pointerdown', 102, 500, 300, 5);
    vi.advanceTimersByTime(HAND_WAIT_MS + 10);
    send('pointermove', 102, 540, 300, 5);
    send('pointerup', 102, 540, 300, 5);
    expect(log[0]).toBe('cầm 500');
    expect(ink).toEqual([]);
    send('pointerdown', 103, 100, 300, 5);
    vi.advanceTimersByTime(GROUP_MS + 10);
    send('pointerup', 103, 160, 300, 5);
    expect(ink[0]).toBe('d 103 100,300');
    // đầu phấn ghi chú lên chính vật đó vẫn là nét
    send('pointerdown', 104, 500, 300, 1);
    vi.advanceTimersByTime(GROUP_MS + 10);
    send('pointerup', 104, 520, 300, 1);
    expect(ink).toContain('d 104 500,300');
    un();
  });

  it('tì tay lên vật đã vẽ để ghi chú: phấn mòn (6 px) đi một mình cạnh bàn tay đứng yên là nét, vật trả về', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {log, un} = drawnThing();
    const ink = watch();
    send('pointerdown', 111, 500, 300, 60);
    vi.advanceTimersByTime(HAND_WAIT_MS + 10);
    send('pointerdown', 112, 480, 280, 6); // ngay trên vật đã vẽ
    for (let i = 1; i <= 6; i++) {
      send('pointermove', 112, 480 + i * 8, 280, 6);
      send('pointermove', 111, 500 + (i % 2), 300, 60); // bàn tay chỉ rung
    }
    expect(log.at(-1)).toBe('trả về');
    expect(ink[0]).toBe('d 112 480,280');
    expect(ink.filter((q) => q.startsWith('m')).length).toBe(6);
    // sau đó bàn tay trượt theo dòng vẫn là tay tì
    const n = log.length;
    send('pointermove', 111, 620, 300, 60);
    expect(log.length).toBe(n);
    un();
  });

  it('ngón chạm muộn đi cùng bàn tay là thêm ngón, không phải phấn', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {log, un} = drawnThing();
    const ink = watch();
    send('pointerdown', 121, 500, 300, 60);
    vi.advanceTimersByTime(HAND_WAIT_MS + 10);
    send('pointerdown', 122, 420, 240, 6);
    for (let i = 1; i <= 6; i++) {
      send('pointermove', 121, 500 + i * 8, 300, 60);
      send('pointermove', 122, 420 + i * 8, 240, 6);
    }
    send('pointerup', 122, 468, 240, 6);
    send('pointerup', 121, 548, 300, 60);
    expect(log.at(-1)).toBe('buông');
    expect(ink).toEqual([]);
    un();
  });

  it('cầm vật giữ yên lâu để giảng rồi kéo tiếp: vẫn đang cầm; nhấc tay thì buông', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {log, un} = drawnThing();
    const T = (type: string, x: number, t: number, id = 131) => board.dispatchEvent(ptrT(type, {id, x, y: 300, w: 60}, t));
    T('pointerdown', 500, 1000);
    T('pointermove', 520, 1000 + HAND_WAIT_MS);
    // khung im 9 s, trong lúc đó có một chạm khác làm hệ thống xét lại các điểm lâu không cập nhật
    board.dispatchEvent(ptrT('pointerdown', {id: 132, x: 40, y: 40, w: 1}, 8000));
    board.dispatchEvent(ptrT('pointerup', {id: 132, x: 40, y: 40, w: 1}, 8050));
    T('pointermove', 600, 10000);
    T('pointermove', 640, 10020);
    T('pointermove', 680, 10040);
    expect(log.filter((q) => q.startsWith('cầm'))).toHaveLength(1);
    expect(Number(log.at(-1)!.split(' ')[1])).toBeGreaterThan(640);
    T('pointerup', 680, 10060);
    expect(log.at(-1)).toBe('buông');
    un();
  });

  it('vừa viết xong gần đó: tay đặt xuống được chờ lâu gấp đôi trước khi điều khiển', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    const {got, unsub} = hands();
    const T = (type: string, id: number, x: number, w: number, t: number) => board.dispatchEvent(ptrT(type, {id, x, y: 300, w}, t));
    T('pointerdown', 141, 200, 1, 1000);
    vi.advanceTimersByTime(GROUP_MS + 10);
    T('pointermove', 141, 260, 1, 1200);
    T('pointerup', 141, 260, 1, 1300);
    T('pointerdown', 142, 300, 60, 1600);
    T('pointermove', 142, 330, 60, 1600 + HAND_WAIT_MS + 50);
    expect(got).toEqual([]);
    T('pointermove', 142, 340, 60, 1600 + 2 * HAND_WAIT_MS + 50);
    expect(got.length).toBeGreaterThan(0);
    unsub();
  });

  it('ô Tay trên dải nút: mọi chạm (kể cả vật nhỏ cỡ phấn) là tương tác, không chờ, không thành nét; chạm lại / để lâu thì về viết', () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    off = installChalkFrame({...ANY, on: true, handPx: 40, buttons: {hand: [0.95, 0.95]}});
    const ink = watch();
    const seen: HandPos[] = [];
    const un = handBus.subscribe((h) => seen.push(h));
    let id = 90;
    const tapHand = () => {
      const o = {id: id++, x: 0.95 * W, y: 0.95 * H, w: 4};
      board.dispatchEvent(ptr('pointerdown', o));
      board.dispatchEvent(ptr('pointerup', o));
      vi.advanceTimersByTime(600); // chạm lại ô cùng lệnh phải cách CMD_REPEAT_MS
    };
    tapHand();
    expect(document.documentElement.hasAttribute('data-chalk-hand')).toBe(true);
    board.dispatchEvent(ptr('pointerdown', {id: 99, x: 0.3 * W, y: 200, w: 1}));
    expect(seen.at(-1)).toMatchObject({u: 0.3, down: true});
    board.dispatchEvent(ptr('pointerup', {id: 99, x: 0.3 * W, y: 200, w: 1}));
    vi.advanceTimersByTime(300);
    expect(ink).toEqual([]);
    tapHand();
    expect(document.documentElement.hasAttribute('data-chalk-hand')).toBe(false);
    tapHand();
    vi.advanceTimersByTime(HAND_MODE_IDLE_MS + 10);
    expect(document.documentElement.hasAttribute('data-chalk-hand')).toBe(false);
    un();
  });

  it('ô lựa chọn của AI: chạm lướt không chọn, giữ đủ lâu mới chọn; nút thường chạm nhanh vẫn bấm; vùng lựa chọn phóng to', () => {
    off = installChalkFrame({...ANY, on: true, handPx: 40});
    expect(document.documentElement.hasAttribute('data-chalk')).toBe(true);
    expect(document.head.textContent).toContain('route-pick-panel');
    const pick = document.createElement('button');
    pick.dataset.testid = 'route-pick-item';
    const plain = document.createElement('button');
    let picked = 0;
    let pressed = 0;
    pick.onclick = () => picked++;
    plain.onclick = () => pressed++;
    document.body.append(pick, plain);
    const tap = (el: HTMLElement, id: number, ms: number) => {
      document.elementFromPoint = () => el;
      board.dispatchEvent(ptr('pointerdown', {id, x: 50, y: 50, w: 1}));
      vi.advanceTimersByTime(GROUP_MS + 5);
      vi.advanceTimersByTime(ms);
      if (el === pick) expect(pick.hasAttribute('data-chalk-holding')).toBe(true);
      board.dispatchEvent(ptr('pointerup', {id, x: 50, y: 50, w: 1}));
    };
    tap(pick, 11, 100);
    expect(picked).toBe(0);
    tap(pick, 12, 600);
    expect(picked).toBe(1);
    expect(pick.hasAttribute('data-chalk-holding')).toBe(false);
    tap(plain, 13, 100);
    expect(pressed).toBe(1);
    off();
    off = () => {};
    expect(document.documentElement.hasAttribute('data-chalk')).toBe(false);
    pick.remove();
    plain.remove();
  });

  it('nắm tay là tương tác: kéo, đưa zíc zắc qua nét phấn vẫn là cầm, không xóa', () => {
    off = installChalkFrame({on: true, handPx: 20});
    chalkInk.under = () => true;
    const {log, un} = drawnThing();
    const s = signals();
    const T = (type: string, x: number, t: number) => board.dispatchEvent(ptrT(type, {id: 301, x, y: 300, w: 30}, t));
    T('pointerdown', 500, 1000);
    [560, 620, 680, 600, 500, 400, 500, 600, 500, 400].forEach((x, i) => T('pointermove', x, 1040 + i * 60));
    expect(log[0]).toBe('cầm 500');
    expect(log.at(-1)).toBe('tới 400');
    T('pointerup', 400, 1700);
    expect(s.wipe).toEqual([]);
    s.un();
    un();
    chalkInk.under = null;
  });

  it('xòe tay xoa là xóa: năm ngón rải rộng đưa đi là xóa ngay, kể cả khi đặt trúng vật; để yên thì không xóa', () => {
    off = installChalkFrame({on: true, handPx: 40});
    const {log, un} = drawnThing();
    const s = signals();
    const fingers = [[-70, 20], [-40, -30], [0, -45], [40, -30], [60, 30]];
    const all = (type: string, x: number, t: number) => fingers.forEach(([dx, dy], i) => board.dispatchEvent(ptrT(type, {id: 311 + i, x: x + dx, y: 300 + dy, w: 6}, t + i * 8)));
    all('pointerdown', 500, 1000);
    vi.advanceTimersByTime(600);
    all('pointermove', 505, 1700);
    expect(s.wipe).toEqual([]);
    all('pointermove', 560, 1760);
    expect(s.wipe.length).toBeGreaterThan(0);
    expect(s.wipe[0].first).toBe(true);
    expect(s.wipe.at(-1)!.x1 - s.wipe.at(-1)!.x0).toBeGreaterThan(130);
    expect(document.querySelector('[data-chalk-dot]')!.getAttribute('data-state')).toBe('wipe');
    all('pointerup', 560, 1900);
    expect(log.filter((q) => q.startsWith('tới'))).toEqual([]);
    s.un();
    un();
  });

  it('ngón đầu của bàn tay xòe lỡ cầm vật nổi: các ngón sau chạm xuống thì trả vật về rồi xóa', () => {
    const lab = document.createElement('div');
    lab.setAttribute(GRAB_ATTR, '');
    board.appendChild(lab);
    document.elementFromPoint = () => lab;
    off = installChalkFrame({on: true, handPx: 20});
    const log: string[] = [];
    const un = handGrab.add({hit: () => 0, start: () => log.push('cầm'), move: () => log.push('tới'), end: () => log.push('buông'), cancel: () => log.push('trả về')});
    const s = signals();
    const T = (type: string, id: number, x: number, t: number) => board.dispatchEvent(ptrT(type, {id, x, y: 300, w: 24}, t));
    T('pointerdown', 321, 400, 1000);
    expect(log[0]).toBe('cầm');
    T('pointerdown', 322, 460, 1030);
    T('pointerdown', 323, 520, 1060);
    expect(log.at(-1)).toBe('trả về');
    [321, 322, 323].forEach((id, i) => T('pointermove', id, 460 + i * 60, 1200 + i));
    expect(s.wipe.length).toBeGreaterThan(0);
    [321, 322, 323].forEach((id, i) => T('pointerup', id, 460 + i * 60, 1300 + i));
    s.un();
    un();
  });

  it('đang nắm tay cầm vật thì cổ tay, ống tay áo chạm thêm không biến thành xòe tay', () => {
    off = installChalkFrame({on: true, handPx: 20});
    const {log, un} = drawnThing();
    const s = signals();
    const T = (type: string, id: number, x: number, t: number) => board.dispatchEvent(ptrT(type, {id, x, y: 300, w: 30}, t));
    T('pointerdown', 331, 500, 1000);
    T('pointermove', 331, 570, 1300);
    T('pointerdown', 332, 680, 1500);
    T('pointermove', 331, 620, 1600);
    T('pointermove', 332, 740, 1610);
    expect(s.wipe).toEqual([]);
    expect(log.at(-1)).toMatch(/^tới/);
    T('pointerup', 331, 620, 1700);
    T('pointerup', 332, 740, 1710);
    s.un();
    un();
  });
});

describe('Sự cố ở bảng', () => {
  let off = () => {};
  let board: HTMLDivElement;
  const orig = document.elementFromPoint;
  beforeEach(() => {
    vi.useFakeTimers();
    board = document.createElement('div');
    document.body.appendChild(board);
    document.elementFromPoint = () => board;
    off = installChalkFrame({on: true, handPx: 40, fistPx: 2, openPx: 900});
  });
  afterEach(() => {
    off();
    vi.useRealTimers();
    document.elementFromPoint = orig;
    board.remove();
  });
  const T = (type: string, id: number, x: number, y: number, w: number, t: number) =>
    board.dispatchEvent(Object.defineProperty(ptr(type, {id, x, y, w}), 'timeStamp', {value: t}));
  const watch = () => {
    const got: HandPos[] = [];
    const wipe: ChalkWipe[] = [];
    const onWipe = (e: Event) => wipe.push((e as CustomEvent<ChalkWipe>).detail);
    window.addEventListener(CHALK_WIPE, onWipe);
    const unsub = handBus.subscribe((h) => got.push(h));
    return {got, wipe, un: () => (unsub(), window.removeEventListener(CHALK_WIPE, onWipe))};
  };

  it('khung quên báo nhấc phấn: vài giây sau đặt tay vẫn điều khiển được', () => {
    const s = watch();
    T('pointerdown', 401, 100, 100, 1, 1000);
    T('pointermove', 401, 120, 100, 1, 1010);
    T('pointerdown', 402, 160, 120, 90, 9000);
    T('pointermove', 402, 300, 120, 90, 9600);
    expect(s.got.length).toBeGreaterThan(0);
    T('pointerup', 402, 300, 120, 90, 9700);
    s.un();
  });

  it('một người đang viết, người khác đặt tay ở đầu kia bảng: vẫn điều khiển được', () => {
    const s = watch();
    T('pointerdown', 411, 50, 100, 1, 1000);
    T('pointerdown', 412, 700, 400, 90, 1100);
    T('pointermove', 411, 60, 100, 1, 1200);
    T('pointermove', 412, 850, 400, 90, 1700);
    expect(s.got.length).toBeGreaterThan(0);
    T('pointerup', 412, 850, 400, 90, 1800);
    T('pointerup', 411, 60, 100, 1, 1900);
    s.un();
  });

  it('lau bằng một tay khi có tay khác để yên đầu kia bảng: không xóa khoảng giữa hai tay', () => {
    const s = watch();
    T('pointerdown', 421, 50, 100, 90, 1000);
    T('pointerdown', 422, 800, 400, 90, 1010);
    [880, 790, 880, 790, 880].forEach((x, i) => T('pointermove', 422, x, 400, 90, 1100 + i * 50));
    expect(s.wipe.length).toBeGreaterThan(0);
    expect(s.wipe.filter((z) => z.x0 < 500)).toEqual([]);
    T('pointerup', 421, 50, 100, 90, 1500);
    T('pointerup', 422, 880, 400, 90, 1510);
    s.un();
  });

  it('tắt chế độ khi đang cầm: buông vật, lần bật sau không còn dính', () => {
    const s = watch();
    T('pointerdown', 431, 300, 300, 90, 1000);
    T('pointermove', 431, 420, 300, 90, 1600);
    expect(s.got.at(-1)?.down).toBe(true);
    off();
    expect(s.got.at(-1)?.down).toBe(false);
    s.un();
  });

  it('chạm bốn góc sai thứ tự (hai góc đổi chỗ): không nhận', () => {
    expect(homography([[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]], [[0, 0], [1, 0], [1, 1], [0, 1]])).toBeNull();
  });
});

describe('Hai người cầm hai vật cùng lúc', () => {
  let board: HTMLDivElement;
  let off = () => {};
  const uns: (() => void)[] = [];
  const orig = document.elementFromPoint;
  beforeEach(() => {
    vi.useFakeTimers();
    board = document.createElement('div');
    document.body.appendChild(board);
    document.elementFromPoint = () => board;
    off = installChalkFrame({on: true, handPx: 20});
  });
  afterEach(() => {
    off();
    uns.splice(0).forEach((f) => f());
    vi.useRealTimers();
    document.elementFromPoint = orig;
    board.remove();
  });
  const T = (type: string, id: number, x: number, w: number, t: number, y = 300) => board.dispatchEvent(Object.defineProperty(ptr(type, {id, x, y, w}), 'timeStamp', {value: t}));
  const thing = (cx: number) => {
    const log: string[] = [];
    uns.push(handGrab.add({
      onChalk: true,
      hit: (x, y) => (Math.hypot(x - cx, y - 300) < 60 ? 0 : null),
      start: (x) => log.push(`cầm ${Math.round(x)}`),
      move: (x) => log.push(`tới ${Math.round(x)}`),
      end: () => log.push('buông'),
      cancel: () => log.push('trả về'),
    }));
    return log;
  };

  it('mỗi tay kéo vật của mình, tay này không làm lệch tay kia, buông riêng', () => {
    const a = thing(200);
    const b = thing(700);
    T('pointerdown', 1, 200, 30, 1000);
    T('pointermove', 1, 290, 30, 1300);
    T('pointerdown', 2, 700, 30, 1500);
    T('pointermove', 2, 790, 30, 1700);
    expect(a.at(-1)).toBe('tới 290');
    expect(b[0]).toBe('cầm 700');
    expect(b.at(-1)).toBe('tới 790');
    expect(document.querySelectorAll('[data-chalk-dot]').length).toBe(2);
    T('pointermove', 1, 330, 30, 1750);
    expect(Number(a.at(-1)!.split(' ')[1])).toBeGreaterThan(300);
    expect(Number(a.at(-1)!.split(' ')[1])).toBeLessThanOrEqual(330);
    expect(b.at(-1)).toBe('tới 790');
    T('pointerup', 1, 330, 30, 1800);
    expect(a.at(-1)).toBe('buông');
    expect(b).not.toContain('buông');
    T('pointermove', 2, 850, 30, 1900);
    expect(b.at(-1)).toMatch(/^tới 8/);
    T('pointerup', 2, 850, 30, 2000);
    expect(b.at(-1)).toBe('buông');
    expect(document.querySelectorAll('[data-chalk-dot]').length).toBeLessThanOrEqual(1);
  });

  it('tay đầu buông rồi đặt lên vật thứ ba: vẫn cầm được, tay kia không bị giật', () => {
    thing(200);
    const b = thing(700);
    const c = thing(450);
    T('pointerdown', 1, 200, 30, 1000);
    T('pointermove', 1, 290, 30, 1300);
    T('pointerdown', 2, 700, 30, 1500);
    T('pointermove', 2, 790, 30, 1700);
    T('pointerup', 1, 290, 30, 1800);
    T('pointerdown', 3, 450, 30, 2500);
    T('pointermove', 3, 380, 30, 2800);
    expect(c[0]).toBe('cầm 450');
    expect(b.at(-1)).toBe('tới 790');
    T('pointerup', 3, 380, 30, 2900);
    T('pointerup', 2, 790, 30, 2950);
  });

  it('tay thứ hai tì cạnh phấn để ghi chú: vật của tay ấy trả về, tay đầu vẫn cầm', () => {
    const a = thing(200);
    const b = thing(700);
    T('pointerdown', 1, 200, 30, 1000);
    T('pointermove', 1, 290, 30, 1300);
    T('pointerdown', 2, 700, 30, 1500);
    T('pointermove', 2, 790, 30, 1700);
    T('pointerdown', 3, 760, 1, 1750, 260);
    expect(b.at(-1)).toBe('trả về');
    expect(a.at(-1)).toMatch(/^tới/);
    T('pointerup', 3, 760, 1, 1800, 260);
    T('pointerup', 2, 790, 30, 1850);
    T('pointerup', 1, 290, 30, 1900);
    expect(a.at(-1)).toBe('buông');
  });

  it('hai người đặt tay gần như cùng lúc: mỗi người cầm vật của mình', () => {
    const a = thing(200);
    const b = thing(700);
    T('pointerdown', 1, 200, 30, 1000);
    T('pointerdown', 2, 700, 30, 1050);
    T('pointermove', 1, 290, 30, 1300);
    T('pointermove', 2, 790, 30, 1310);
    expect([a[0], b[0]]).toEqual(['cầm 200', 'cầm 700']);
    T('pointerup', 1, 290, 30, 1400);
    T('pointerup', 2, 790, 30, 1410);
  });

  it('tay thứ hai: đang viết cạnh vật rồi tì tay thì không cầm; xòe tay để yên rồi đưa cũng không cầm', () => {
    thing(200);
    const b = thing(700);
    T('pointerdown', 1, 200, 30, 1000);
    T('pointermove', 1, 290, 30, 1300);
    T('pointerdown', 9, 760, 1, 1400, 250);
    T('pointermove', 9, 770, 1, 1450, 250);
    T('pointerdown', 2, 700, 30, 1500);
    T('pointermove', 2, 790, 30, 2200);
    expect(b).toEqual([]);
    T('pointerup', 9, 770, 1, 2250, 250);
    T('pointerup', 2, 790, 30, 2300);
    T('pointerdown', 3, 700, 200, 6000);
    T('pointermove', 3, 790, 200, 6400);
    expect(b).toEqual([]);
    T('pointerup', 3, 790, 200, 6500);
    T('pointerup', 1, 290, 30, 6600);
  });

  it('tay thứ hai giữ yên lâu để giảng, tay đầu thêm ngón: vẫn cầm, kéo tiếp được', () => {
    thing(200);
    const b = thing(700);
    T('pointerdown', 1, 200, 30, 1000);
    T('pointermove', 1, 290, 30, 1300);
    T('pointerdown', 2, 700, 30, 1500);
    T('pointermove', 2, 790, 30, 1700);
    T('pointerdown', 3, 310, 30, 5500);
    expect(b).not.toContain('buông');
    T('pointermove', 2, 850, 30, 5600);
    expect(Number(b.at(-1)!.split(' ')[1])).toBeGreaterThan(790);
    [1, 3, 2].forEach((id) => T('pointerup', id, 300, 30, 5700));
    expect(b.at(-1)).toBe('buông');
  });

  it('tắt chế độ khi hai tay đang cầm: buông cả hai', () => {
    const a = thing(200);
    const b = thing(700);
    T('pointerdown', 1, 200, 30, 1000);
    T('pointermove', 1, 290, 30, 1300);
    T('pointerdown', 2, 700, 30, 1500);
    T('pointermove', 2, 790, 30, 1700);
    off();
    expect([a.at(-1), b.at(-1)]).toEqual(['buông', 'buông']);
  });
});

describe('Trang /khung', () => {
  it('khung quên báo nhấc lúc hiệu chỉnh: chạm lại vẫn chốt được góc', async () => {
    vi.stubGlobal('fetch', async () => ({}));
    const {container} = render(createElement(KhungPage));
    fireEvent.click(screen.getByText('Hiệu chỉnh 4 góc'));
    const T = (type: string, id: number, t: number) =>
      act(async () => void window.dispatchEvent(Object.defineProperty(ptr(type, {id, x: 10, y: 10, w: 1}), 'timeStamp', {value: t})));
    await T('pointerdown', 1, 1000);
    await T('pointerdown', 2, 8000);
    await T('pointerup', 2, 8700);
    expect(container.textContent).toContain('(2/4)');
    cleanup();
    vi.unstubAllGlobals();
  });
});
