import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

/**
 * Chế độ Trực quan hình học (dừng tay là cụm nét vừa vẽ tự thành hình): trước đây CHỮ VIẾT cũng bị nắn — viết đề "AH ⊥ BC", hay chỉ một chữ cái
 * (nhãn "A" ghi thêm cạnh hình) đều thành "Hình vẽ tay" gồm các đoạn thẳng của nét chữ; chữ O thành elip, D thành nửa đường tròn.
 * Nay tự chuyển chỉ khi là hình: chữ viết, nét hở không có đa giác kín hay đường tròn, cụm nét cỡ một chữ thì giữ nguyên; bấm "Thành hình"
 * (yêu cầu rõ ràng) vẫn chuyển.
 */
vi.mock('../utils/sketchSolid', async (orig) => ({...(await orig<typeof import('../utils/sketchSolid')>()), GEO_LIVE_IDLE_MS: 40}));
const {SmartboardCanvas} = await import('../components/canvas/SmartboardCanvas');

type XY = [number, number];
// nét chữ viết tay theo ảnh lỗi (tọa độ ảnh × 0,6)
const K = 0.6;
const LETTER: Record<string, XY[][]> = {
  A: [[[330, 335], [405, 125], [455, 270]], [[320, 250], [410, 255], [478, 232]]],
  C: [[[765, 170], [745, 148], [690, 190], [683, 302], [790, 300]]],
  // dòng hai "AH ⊥ BC"
  'AH ⊥ BC': [
    [[125, 428], [82, 655]], [[137, 400], [245, 595]], [[105, 550], [245, 552]],
    [[345, 410], [343, 600]], [[483, 432], [483, 600]], [[312, 550], [480, 548]],
    [[685, 405], [697, 600]], [[600, 640], [790, 640]],
    [[985, 450], [955, 660]], [[930, 488], [950, 432], [1045, 430], [1010, 505], [1075, 540], [1060, 620], [1000, 675], [950, 680]],
    [[1215, 470], [1215, 430], [1140, 425], [1108, 500], [1125, 590], [1150, 605], [1190, 585]],
  ],
};

let cv: HTMLElement;
const draw = (ps: XY[]) => {
  const ev = (x: number, y: number) => ({pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: y});
  fireEvent.pointerDown(cv, ev(...ps[0]));
  for (let k = 1; k < ps.length; k++) for (let j = 1; j <= 8; j++) fireEvent.pointerMove(cv, ev(ps[k - 1][0] + ((ps[k][0] - ps[k - 1][0]) * j) / 8, ps[k - 1][1] + ((ps[k][1] - ps[k - 1][1]) * j) / 8));
  fireEvent.pointerUp(cv, ev(...ps[ps.length - 1]));
};
/** vẽ các nét bằng bút rồi dừng tay (quá thời gian chờ của chế độ Trực quan) */
const drawThenPause = async (strokes: XY[][], scale = 1) => {
  await act(async () => {
    for (const st of strokes) draw(st.map(([x, y]) => [x * scale, y * scale] as XY));
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 200));
  });
};
const figures = () => screen.queryAllByTestId('inline-shape').map((e) => e.getAttribute('data-title'));

describe('Trực quan hình học: chữ viết không bị nắn thành hình', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({left: 0, top: 0, right: 1200, bottom: 800, width: 1200, height: 800, x: 0, y: 0, toJSON: () => undefined} as DOMRect);
    render(<SmartboardCanvas initialGeometryLiveMode />);
    cv = screen.getByTestId('chalkboard-canvas');
  });
  afterEach(() => vi.restoreAllMocks());

  it('viết đề "AH ⊥ BC" rồi dừng tay: giữ nguyên nét chữ', async () => {
    await drawThenPause(LETTER['AH ⊥ BC'], K);
    expect(figures()).toEqual([]);
    expect(screen.queryByTestId('recognition-chip')).toBeNull();
  });

  it.each(['A', 'C'])('viết một chữ cái "%s" (nhãn ghi thêm) rồi dừng tay: giữ nguyên, không thành "Hình vẽ tay"', async (ch) => {
    await drawThenPause(LETTER[ch], K);
    expect(figures()).toEqual([]);
  });

  // chữ có nét khép kín cỡ chữ viết: O / số 0 (trước đây thành elip), D (thành nửa đường tròn), △ (thành tam giác)
  const ell = (cx: number, cy: number, rx: number, ry: number): XY[] => Array.from({length: 24}, (_, i) => [cx + rx * Math.cos(-1.6 + (6.2 * i) / 23), cy + ry * Math.sin(-1.6 + (6.2 * i) / 23)] as XY);
  it.each([
    ['O', [ell(400, 300, 30, 42)]],
    ['D', [[[380, 250], [380, 340]], [[380, 250], [420, 262], [440, 295], [420, 330], [380, 340]]]],
    ['△', [[[400, 250], [360, 320], [440, 320], [400, 250]]]],
  ] as [string, XY[][]][])('viết "%s" (nét khép kín cỡ chữ) rồi dừng tay: giữ nguyên', async (_c, st) => {
    await drawThenPause(st);
    expect(figures()).toEqual([]);
    expect(screen.queryByTestId('recognition-chip')).toBeNull();
  });

  it('tam giác, đường tròn có đường kính cỡ hình: vẫn tự thành hình', async () => {
    await drawThenPause([[[400, 150], [300, 320], [520, 320], [400, 150]]]);
    expect(figures()).toEqual(['Tam giác ABC cân tại A']);
    await drawThenPause([ell(800, 300, 130, 130), [[670, 300], [930, 300]]]);
    expect(figures()).toHaveLength(2);
    expect(figures()[1]).toMatch(/^Đường tròn/);
  });

  it('vẽ tam giác kèm nhãn đỉnh, đường cao: vẫn tự thành hình', async () => {
    const lab = (x: number, y: number): XY[][] => [[[x, y + 18], [x + 8, y], [x + 16, y + 18]]];
    await drawThenPause([[[300, 100], [120, 420]], [[120, 420], [560, 420]], [[560, 420], [300, 100]], ...lab(292, 70), ...lab(96, 430), ...lab(568, 430), [[300, 100], [300, 420]]]);
    expect(figures()).toEqual(['Tam giác ABC']);
  });

  it('hai đường thẳng cắt nhau (nét hở, không đa giác kín): không tự chuyển; bấm "Thành hình" thì chuyển', async () => {
    await drawThenPause([[[150, 120], [550, 420]], [[150, 420], [550, 120]]]);
    expect(figures()).toEqual([]);
    await act(async () => {
      fireEvent.click(screen.getByTestId('geo-live-convert-now'));
    });
    expect(figures()).toHaveLength(1);
  });
});
