import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

/**
 * Chế độ Trực quan hình học: hình đã chuyển từ nét vẽ trước đây là "hình tĩnh" — vẽ thêm bằng bút (đường cao, trung tuyến) thì nét bắt đầu ở đỉnh
 * bị tay cầm đỉnh nuốt (kéo méo hình), còn nét khác chỉ là mực rời. Nay nét vẽ thêm thành một phần của chính hình đó (điểm mới có tên, giữ tính
 * chất khi kéo), bút đi xuyên tay cầm đỉnh.
 */
vi.mock('../utils/sketchSolid', async (orig) => ({...(await orig<typeof import('../utils/sketchSolid')>()), GEO_LIVE_IDLE_MS: 40}));
const {SmartboardCanvas} = await import('../components/canvas/SmartboardCanvas');

type XY = [number, number];
let cv: HTMLElement;
const draw = (ps: XY[]) => {
  const ev = (x: number, y: number) => ({pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: y});
  fireEvent.pointerDown(cv, ev(...ps[0]));
  for (let k = 1; k < ps.length; k++) for (let j = 1; j <= 8; j++) fireEvent.pointerMove(cv, ev(ps[k - 1][0] + ((ps[k][0] - ps[k - 1][0]) * j) / 8, ps[k - 1][1] + ((ps[k][1] - ps[k - 1][1]) * j) / 8));
  fireEvent.pointerUp(cv, ev(...ps[ps.length - 1]));
};
const drawThenPause = async (strokes: XY[][]) => {
  await act(async () => {
    for (const st of strokes) draw(st);
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 200));
  });
};
const figures = () => screen.queryAllByTestId('inline-shape').map((e) => e.getAttribute('data-title'));
/** tên các điểm đang hiện trên hình (chữ trong khung hình) */
const names = () => {
  const el = screen.getAllByTestId('inline-shape')[0];
  return Array.from(el.querySelectorAll('text')).map((t) => t.textContent ?? '').filter((t) => /^[A-Z]'?$/.test(t)).sort();
};
const edges = () => screen.getAllByTestId('inline-shape')[0].querySelectorAll('[data-testid="edge-visible"]').length;

describe('Trực quan hình học: vẽ thêm bằng bút lên hình đã chuyển', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({left: 0, top: 0, right: 1200, bottom: 800, width: 1200, height: 800, x: 0, y: 0, toJSON: () => undefined} as DOMRect);
    render(<SmartboardCanvas initialGeometryLiveMode />);
    cv = screen.getByTestId('chalkboard-canvas');
  });
  afterEach(() => vi.restoreAllMocks());

  it('tam giác rồi đường cao từ đỉnh trên xuống cạnh đáy: thêm chân đường cao H vào chính hình, không thành hình riêng', async () => {
    // tam giác vẽ gần cân (AB ≈ AC, lệch 5%): nắn thành tam giác cân và tên nói đúng như vậy
    await drawThenPause([[[400, 150], [300, 320], [520, 320], [400, 150]]]);
    expect(figures()).toEqual(['Tam giác ABC cân tại A']);
    expect(names()).toEqual(['A', 'B', 'C']);
    expect(edges()).toBe(3);
    // bút đi xuyên tay cầm đỉnh (không kéo méo hình khi nét bắt đầu ở đỉnh)
    for (const h of screen.queryAllByTestId('geo-free-point')) expect((h as HTMLElement).style.pointerEvents).toBe('none');
    await drawThenPause([[[401, 152], [400, 319]]]);
    expect(figures()).toEqual(['Tam giác ABC cân tại A']);
    expect(names()).toEqual(['A', 'B', 'C', 'H']);
    expect(edges()).toBe(4);
    expect(screen.getByText(/Đã thêm vào hình: đường cao AH/)).toBeTruthy();
  });

  it('trung tuyến từ B tới giữa AC rồi trung tuyến từ C tới giữa AB: trung điểm M, N và trọng tâm là điểm của hình', async () => {
    await drawThenPause([[[400, 150], [300, 320], [520, 320], [400, 150]]]);
    expect(figures()).toEqual(['Tam giác ABC cân tại A']);
    await drawThenPause([[[302, 318], [460, 235]]]);
    expect(names()).toEqual(['A', 'B', 'C', 'M']);
    await drawThenPause([[[518, 318], [350, 235]]]);
    expect(figures()).toEqual(['Tam giác ABC cân tại A']);
    expect(names()).toEqual(['A', 'B', 'C', 'I', 'M', 'N']);
  });

  it('Ctrl+Z ngay sau khi vẽ thêm: hình trở về như trước (bỏ điểm vừa thêm)', async () => {
    await drawThenPause([[[400, 150], [300, 320], [520, 320], [400, 150]]]);
    await drawThenPause([[[401, 152], [400, 319]]]);
    expect(names()).toEqual(['A', 'B', 'C', 'H']);
    await act(async () => {
      fireEvent.keyDown(window, {key: 'z', ctrlKey: true});
    });
    expect(names()).toEqual(['A', 'B', 'C']);
  });

  it('hoàn tác của bảng rồi kéo đỉnh (dụng cụ Chọn): hình dựng tiếp từ cảnh đã hoàn tác, nét vừa bỏ không hiện lại', async () => {
    await drawThenPause([[[400, 150], [300, 320], [520, 320], [400, 150]]]);
    await drawThenPause([[[401, 152], [400, 319]]]);
    expect(names()).toEqual(['A', 'B', 'C', 'H']);
    await act(async () => {
      fireEvent.keyDown(window, {key: 'z', ctrlKey: true});
    });
    expect(names()).toEqual(['A', 'B', 'C']);
    await act(async () => {
      fireEvent.click(screen.getByTestId('tool-lasso'));
    });
    const h = screen.getAllByTestId('geo-free-point').find((e) => e.getAttribute('data-name') === 'B')!;
    expect((h as HTMLElement).style.pointerEvents).toBe('auto'); // không phải bút: kéo đỉnh được
    const ev = (x: number, y: number) => ({pointerId: 2, pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: y});
    await act(async () => {
      fireEvent.pointerDown(h, ev(300, 320));
      fireEvent.pointerMove(h, ev(290, 330));
      fireEvent.pointerMove(h, ev(280, 340));
      fireEvent.pointerUp(h, ev(280, 340));
    });
    expect(names()).toEqual(['A', 'B', 'C']);
  });
});
