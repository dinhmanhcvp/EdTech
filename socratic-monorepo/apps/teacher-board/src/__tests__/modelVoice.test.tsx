import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {BoardAskCard} from '../components/canvas/BoardAskCard';
import {InlineShape} from '../components/canvas/InlineShape';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {buildBoardContext} from '../utils/boardContext';
import {BoardQaError, type BoardQaResponse} from '../utils/boardQa';
import {figureOf, figureSections, markOf} from '../utils/figureMark';
import {parseGeometryProblem} from '../utils/geometryProblem';
import {layoutGeo} from '../utils/geoTools';
import {shapeFromBlueprint} from '../utils/inlineShape';
import type {Stroke} from '../utils/lassoGeometry';
import {liveFind, liveState, type LiveControl, type LiveState} from '../utils/liveModel';
import {makeSolidBlueprint} from '../utils/localRouter';
import {matchAsk} from '../utils/modelQa';
import {makePresetBlueprint} from '../utils/presets';
import {STORIES} from '../utils/story';
import {isOrder, spokenVertices, voiceOrders} from '../utils/voice/modelVoice';
import {createVoiceBuild} from '../utils/voice/voiceBuild';
import {voiceParamBus} from '../utils/voice/voiceParamBus';

afterEach(cleanup);

const num = (key: string, label: string, value: number, min: number, max: number, step: number, unit = ''): LiveControl => ({key, label, kind: 'number', value, min, max, step, unit});
const ST: LiveState = {
  id: 'X', title: 'Mặt phẳng nghiêng', readouts: [['Gia tốc', '3,1 m/s²']], names: [], canRun: true, canTurn: false, stories: ['PHYS_FREE_FALL'],
  parts: [{id: 'P', label: 'Trọng lực'}, {id: 'N', label: 'Phản lực của mặt phẳng'}, {id: 'Fms', label: 'Lực ma sát'}],
  controls: [
    num('alpha', 'Góc nghiêng (α)', 30, 5, 75, 5, 'độ'), num('mu', 'Hệ số ma sát (μ)', 0.15, 0, 0.8, 0.05), num('m', 'Khối lượng vật (m)', 2, 0.5, 10, 0.5, 'kg'), num('R1', 'Điện trở R₁', 4, 1, 50, 1, 'Ω'), num('R2', 'Điện trở R₂', 6, 1, 50, 1, 'Ω'),
    {key: 'kind', label: 'Bề mặt', kind: 'choice', value: 'go', options: [['go', 'Mặt gỗ'], ['bang', 'Mặt băng'], ['cao', 'Thảm cao su']]}, {key: 'vec', label: 'Vectơ lực', kind: 'toggle', value: 0},
  ],
};
const none = () => null;
const run = (t: string) => voiceOrders(t, ST, none);
const set = (key: string, value: number | string) => ({acts: [{do: 'set', key, value}]});

describe('lời nói điều khiển mô hình', () => {
  it.each([
    ['tăng góc nghiêng lên 45 độ', 'alpha', 45], ['cô muốn tăng góc nghiêng thêm mười độ', 'alpha', 40], ['giảm khối lượng đi 1 kg', 'm', 1], ['giảm khối lượng còn 500 gam', 'm', 0.5],
    ['đặt hệ số ma sát bằng 0,4', 'mu', 0.4], ['tăng khối lượng gấp đôi', 'm', 4], ['cho góc nghiêng lớn nhất', 'alpha', 75], ['tăng điện trở R2 lên 20 ôm', 'R2', 20], ['tăng điện trở R hai lên 20 ôm', 'R2', 20],
    ['chọn mặt băng', 'kind', 'bang'], ['chuyển sang thảm cao su', 'kind', 'cao'], ['bật vectơ lực', 'vec', 1], ['tắt vectơ lực đi', 'vec', 0],
  ] as const)('%s', (t, key, v) => expect(run(t.replace('cô muốn ', 'cô '))).toEqual(set(key, v)));

  it('không nói số: đổi một nấc vừa mắt thấy, đúng chiều', () => {
    const v = (t: string) => ((run(t) as {acts: {value: number}[]}).acts[0].value);
    expect(v('tăng góc nghiêng')).toBeGreaterThan(35);
    expect(v('giảm góc nghiêng một chút')).toBeLessThan(30);
    expect(v('giảm góc nghiêng một chút')).toBeGreaterThan(20);
  });

  it.each([
    ['làm nổi lực ma sát', [{do: 'mark', part: 'Fms'}]], ['chỉ ra trọng lực', [{do: 'mark', part: 'P'}]], ['bỏ làm nổi', [{do: 'clear'}]], ['chạy mô hình đi', [{do: 'run', on: true}]], ['dừng lại', [{do: 'run', on: false}]], ['đặt lại từ đầu', [{do: 'reset'}]],
    ['chọn mặt băng rồi tăng góc nghiêng lên 60 độ', [{do: 'set', key: 'kind', value: 'bang'}, {do: 'set', key: 'alpha', value: 60}]],
  ])('%s', (t, acts) => expect(run(t)).toEqual({acts}));

  it('mô tả, đọc số đo, câu hỏi gợi mở', () => {
    expect(JSON.stringify(run('mô tả lại hình cho các em'))).toContain('Mặt phẳng nghiêng');
    expect(JSON.stringify(run('đọc số đo'))).toContain('Gia tốc');
    expect([run('đọc câu hỏi'), run('gợi ý'), run('câu tiếp theo'), run('ý chính')]).toEqual([{story: 'ask'}, {story: 'hint'}, {story: 'next'}, {story: 'key'}]);
  });

  it('câu hỏi, câu mở mô hình khác, câu mơ hồ: không động vào mô hình', () => {
    for (const t of ['tại sao tăng góc nghiêng thì vật trượt nhanh hơn', 'nếu tăng khối lượng thì sao', 'vẽ đồ thị sin 2x', 'cho tam giác ABC vuông tại A', 'chạy mô phỏng con lắc đơn', 'làm nổi cái bàn', 'hôm nay chúng ta học bài mới']) expect([t, run(t)]).toEqual([t, null]);
    expect(run('tăng điện trở')).toEqual({say: 'Thầy cô muốn đổi Điện trở R₁ hay Điện trở R₂?'}); // hai tên ngang nhau: hỏi lại
    expect(isOrder('đặt góc nghiêng 45 độ', ST, none)).toBe(true); // không ai nhận số đẩy thẳng: phải làm như lệnh
    const off = voiceParamBus.subscribe(ST.id, () => undefined);
    expect(isOrder('đặt góc nghiêng 45 độ', ST, none)).toBe(false); // đường cũ chỉnh theo từng chữ đang nói
    off();
    expect(isOrder('tăng góc nghiêng thêm 5 độ', ST, none)).toBe(true);
  });

  it('tên đỉnh đọc thành lời', () => {
    expect(['ABC\'D\'', 'A B C phẩy D phẩy', 'a bê xê phẩy đê phẩy', 'AC₁', 'lực ma sát'].map(spokenVertices)).toEqual(["ABC'D'", "ABC'D'", "ABC'D'", "AC'", null]);
  });

  it('đang nghe: lệnh thì chờ dứt câu rồi giao đi, không bị đọc thành số liệu mới', () => {
    vi.useFakeTimers();
    const got: string[] = [];
    const publish = vi.fn();
    const vb = createVoiceBuild({getOpenId: () => 'PHYS_FREE_FALL', openTemplate: vi.fn(), banner: vi.fn(), deliver: (t) => got.push(t), finish: vi.fn(), publish, isOrder: (t) => isOrder(t, ST, none)});
    vb.start();
    vb.partial('tăng góc nghiêng');
    vi.advanceTimersByTime(600);
    vb.partial('tăng góc nghiêng thêm 10 độ');
    vi.advanceTimersByTime(1400);
    expect(got).toEqual(['tăng góc nghiêng thêm 10 độ']);
    expect(publish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});

// ------------------------------------------------------------------ hình vẽ thẳng trên bảng
const boxStroke = (): Stroke => ({id: 'k1', points: [{x: 100, y: 100}], color: '#111', width: 3, typeset: {latex: '', text: 'hộp', size: 20, w: 300, h: 260}, shape: shapeFromBlueprint(makeSolidBlueprint('box', {a: 4, b: 3, c: 2}), 300, 260)!});
const sceneStroke = (text: string): Stroke => {
  const scene = parseGeometryProblem(text).scene!;
  const L = layoutGeo(scene, scene.parts.length - 1, {x: 100, y: 100});
  return {id: 'g1', points: [{x: L.ax, y: L.ay}], color: '#111', width: 3, typeset: {latex: '', text: scene.title, size: 20, w: L.w, h: L.h}, shape: {kind: 'solid', title: scene.title, sketch: L.sketch, geo: {scene, upTo: scene.parts.length - 1, origin: {x: 100, y: 100}, source: text}}};
};
const show = (s: Stroke) => {
  const f = vi.fn();
  return render(<InlineShape stroke={s} boardScale={1} picked={false} onChange={f} onDelete={f} onOpenFull={f} onMoveStart={f} onMove={f} onMoveEnd={f} onInteractStart={f} />);
};

describe('làm nổi trên hình vẽ thẳng lên bảng', () => {
  it('hình hộp: thiết diện lớn nhất là mặt chéo chứa hai cạnh dài nhất, và nổi đúng bốn đỉnh', async () => {
    const s = boxStroke();
    const fig = figureOf(s.shape!, 300, 260)!;
    const top = figureSections(fig)[0];
    expect(top.say).toContain('lớn nhất');
    expect(markOf(fig, top.id)!.pts).toHaveLength(4);
    show(s);
    const o = voiceOrders('làm nổi thiết diện lớn nhất', null, liveFind) as {acts: {part: string}[]};
    expect(o.acts[0].part).toBe(top.id);
    const {showOnModel} = await import('../utils/modelQa');
    await act(async () => void (await showOnModel(o.acts as never)));
    expect(screen.getByTestId('figure-glow').getAttribute('data-name')).toBe(top.id);
    expect(liveState()).toBeNull(); // hình trên bảng không bị coi là mô hình đang mở
    const item = buildBoardContext({strokes: [s]}).items[0];
    expect(item.sections![0]).toContain(top.id);
    expect(item.names).toContain('A');
  });

  it('hình chóp có trung điểm M, N: thiết diện qua điểm phụ tính cả đỉnh cắt trên cạnh; điểm lạ thì không', () => {
    const s = sceneStroke('Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M, N lần lượt là trung điểm của SA, SB.');
    const fig = figureOf(s.shape!, s.typeset!.w, s.typeset!.h)!;
    expect(fig.solid).toBeTruthy();
    expect(markOf(fig, 'SAC')!.label).toBe('thiết diện SAC');
    expect(markOf(fig, 'mặt SAB')!.label).toBe('mặt SAB');
    expect(markOf(fig, 'MNC')!.pts).toHaveLength(4); // (MNC) chứa CD vì MN ∥ AB ∥ CD
    expect(markOf(fig, 'SAX')).toBeNull();
  });

  it('tam giác: góc là đường gấp khúc hở, không tô miền', () => {
    const fig = figureOf(sceneStroke('Cho tam giác ABC vuông tại A').shape!, 300, 260)!;
    expect(markOf(fig, 'góc BAC')).toMatchObject({open: true, label: 'góc BAC'});
    expect(markOf(fig, 'ABC')!.label).toBe('tam giác ABC');
  });
});

// ------------------------------------------------------------------ hỏi đáp
describe('câu trả lời đổi mô hình', () => {
  const card = (askFn: unknown) => render(<BoardAskCard isOpen onClose={vi.fn()} onVisualize={vi.fn()} askFn={askFn as never} getContext={() => buildBoardContext({strokes: [], blueprint: makeSolidBlueprint('box'), live: liveState()})} />);
  const send = (q: string) => {
    fireEvent.change(screen.getByTestId('board-ask-input'), {target: {value: q}});
    fireEvent.click(screen.getByTestId('board-ask-send'));
  };
  it('hỏi thiết diện lớn nhất: hình tự làm nổi, câu hỏi gợi nghĩ hiện trước, lời giải đáp mở sau', async () => {
    render(<SimulationWidget blueprint={makeSolidBlueprint('box', {a: 4, b: 3, c: 2})} displayMode="DOCK" />);
    await waitFor(() => expect(liveState()?.names.length).toBe(8));
    const askFn = vi.fn().mockResolvedValue({source: 'gemini', answer: {headline: "Thiết diện ABC'D' lớn nhất", steps: ['So các cạnh'], formula_latex: '', highlights: [], follow_ups: [], actions: [{type: 'highlight', part: "ABC'D'", label: "Thiết diện ABC'D'"}], clarify: '', used: [], think: 'Vì sao mặt này lớn hơn mặt đáy?'}} satisfies BoardQaResponse);
    card(askFn);
    send('thiết diện nào lớn nhất?');
    await waitFor(() => expect(screen.getByTestId('board-ask-did').textContent).toContain("ABC'D'"));
    const sim = askFn.mock.calls[0][0].context.simulation;
    expect(sim.names).toContain("C'");
    expect(sim.asks.length).toBeGreaterThan(2);
    expect(document.querySelector('[data-section-mode]')!.getAttribute('data-section-mode')).toBe('true');
    expect(screen.queryByTestId('board-ask-headline')).toBeNull();
    fireEvent.click(screen.getByTestId('board-ask-open'));
    expect(screen.getByTestId('board-ask-headline').textContent).toContain('lớn nhất');
  });

  it('mất mạng: câu hỏi soạn sẵn của mô hình vẫn trả lời được và vẫn đổi hình', async () => {
    render(<SimulationWidget blueprint={makePresetBlueprint('PHYS_FREE_FALL')} displayMode="DOCK" />);
    await waitFor(() => expect(liveState()?.controls.length).toBeGreaterThan(0));
    const a = STORIES.PHYS_FREE_FALL.asks.find((x) => x.show.length)!;
    card(vi.fn().mockRejectedValue(new BoardQaError('mất mạng')));
    send(a.q);
    await waitFor(() => expect(screen.getByTestId('board-ask-did')).toBeInTheDocument());
    // câu soạn sẵn hiện gợi ý (không phải ý kết luận), không cần bấm mở
    expect(screen.getByTestId('board-ask-headline').textContent).not.toContain(a.key);
    expect(screen.getByTestId('board-ask-headline').textContent!.length).toBeGreaterThan(10);
    send('Quang hợp cần những chất gì?');
    await waitFor(() => expect(screen.getByTestId('board-ask-error')).toBeInTheDocument());
  });

  it('kho câu hỏi: hỏi đúng câu nào trả đúng câu đó, ở mọi mô hình', () => {
    const wrong = Object.entries(STORIES).flatMap(([id, s]) => s.asks.filter((a) => matchAsk(a.q, s.asks)?.q !== a.q).map((a) => `${id}: ${a.q}`));
    expect(wrong).toEqual([]);
  });
});
