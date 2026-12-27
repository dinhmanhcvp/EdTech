// @vitest-environment jsdom
import React from 'react';
import {act, cleanup, render} from '@testing-library/react';
import {afterEach, describe, expect, it} from 'vitest';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {buildBoardContext} from '../utils/boardContext';
import {liveState} from '../utils/liveModel';
import {veilAnswer} from '../utils/modelQa';
import {speechText} from '../utils/narrate';
import {givenOf, problemModel} from '../utils/problem';
import {parseProblem} from '../utils/problem/text';
import {voiceOrder} from '../utils/voice/modelVoice';

afterEach(cleanup);
const open = async (say: string) => {
  const bp = problemModel(say)!.bp;
  await act(async () => void render(<SimulationWidget blueprint={bp} />));
  await act(async () => void (await new Promise((r) => setTimeout(r, 400))));
  return {bp, ctx: buildBoardContext({strokes: [], blueprint: bp, live: liveState()})};
};

describe('hỏi đáp AI không nói ra số mô hình đang che', () => {
  // λ = v/f do bộ đọc đề tính rồi đặt lên thanh trượt: đáp số
  it.each([
    ['Một sóng cơ có tần số 50 Hz truyền trên mặt nước với tốc độ 2 m/s. Tính bước sóng.', /(?<![\d,.])(?:0[.,]04|4 ?cm)/],
    ['Thả một vật rơi tự do từ độ cao 45 m, lấy g = 10 m/s². Tính thời gian rơi và vận tốc khi chạm đất.', /(?<![\d,.])30 ?m\/s|(?<![\d,.])3 ?s(?!\p{L})/u],
  ])('%s', async (say, answer) => {
    const {ctx} = await open(say);
    const sent = JSON.stringify({...ctx.simulation, controls: ctx.simulation!.controls?.map(({min, max, ...c}) => c), given: undefined, parameters: undefined});
    expect(ctx.simulation!.given!.length).toBeGreaterThan(0);
    expect(sent).not.toMatch(answer);
    const said = voiceOrder('mô tả hình', liveState(), () => null) as {say?: string};
    expect(said.say ?? '').not.toMatch(answer);
  });

  it('thanh trượt giữ số tính ra: gửi "?", thầy kéo rồi thì gửi số', async () => {
    const {bp, ctx} = await open('Một sóng cơ có tần số 50 Hz truyền trên mặt nước với tốc độ 2 m/s. Tính bước sóng.');
    const hid = liveState()!.controls.filter((c) => c.hidden);
    expect(hid.length).toBeGreaterThan(0);
    expect(ctx.simulation!.controls!.find((c) => c.key === hid[0].key)!.value).toBe('?');
  });

  it('câu trả lời: che đáp số, giữ công thức, số của đề và số trong câu hỏi', () => {
    const given = givenOf(parseProblem('Vật rơi từ độ cao 45 m, g = 10 m/s²'));
    const a = veilAnswer({headline: 'Vật rơi trong 3 s, chạm đất với 30 m/s.', steps: ['Từ độ cao 45 m: $t = \\sqrt{2h/g} = 3\\,\\text{s}$', 'Con lắc: $T = 2\\pi\\sqrt{l/g}$'], formula_latex: 'v = \\sqrt{2gh}', highlights: [], follow_ups: [], actions: [], clarify: '', used: []}, given);
    expect(a.headline).toBe('Vật rơi trong ? s, chạm đất với ? m/s.');
    expect(a.steps[0]).toBe('Từ độ cao 45 m: $t = \\sqrt{2h/g} = ?\\,\\text{s}$');
    expect(a.steps[1]).toBe('Con lắc: $T = 2\\pi\\sqrt{l/g}$');
    expect(a.formula_latex).toBe('v = \\sqrt{2gh}');
    expect(veilAnswer({...a, headline: '3 s'}, undefined).headline).toBe('3 s');
  });

  it('dấu phẩy thập phân của LaTeX, thẻ liên quan, nhãn nút: cũng che', () => {
    const given = givenOf(parseProblem('Vật rơi từ độ cao 45 m, g = 10 m/s²'));
    const a = veilAnswer({headline: '$T = 0{,}5$ s', steps: ['$I = 1{,}8$ A', 'Đáp số: 3', 'H = 2A + 3G', 'p² + 2pq + q² = 1', 'ở 25 °C và 1 bar'], formula_latex: '', highlights: ['v = 30 m/s'], follow_ups: [], actions: [{type: 'set_param', key: 'v', value: 30, label: 'Đặt v = 30 m/s'}], clarify: '', used: []}, given);
    expect(a.headline).toBe('$T = ?$ s');
    expect(a.steps).toEqual(['$I = ?$ A', 'Đáp số: ?', 'H = 2A + 3G', 'p² + 2pq + q² = 1', 'ở 25 °C và 1 bar']);
    expect(a.highlights).toEqual(['v = ? m/s']);
    expect((a.actions[0] as {label: string}).label).toBe('Đặt v = ? m/s');
  });

  it('số mol khí tính ra: không đọc được từ thanh trượt', async () => {
    const {ctx} = await open('Một khối khí có thể tích 6 lít, áp suất 2 atm, nén đẳng nhiệt đến thể tích 4 lít. Tính áp suất sau khi nén.');
    expect(JSON.stringify(ctx.simulation!.controls!.map((c) => c.value))).not.toMatch(/0\.48/);
    expect((voiceOrder('mô tả hình', liveState(), () => null) as {say?: string}).say ?? '').not.toMatch(/0,48/);
  });

  it('đọc thành tiếng số đang che: có đơn vị, không đánh vần "mm"', () => {
    expect(speechText('Vân sáng bậc 3: ? mm')).toBe('Vân sáng bậc 3: bao nhiêu mi-li-mét');
    expect(speechText('v = ? m/s')).toBe('v bằng bao nhiêu mét trên giây');
    expect(speechText('Sau 1T, 2T chất phóng xạ còn')).toContain('1T');
    expect(speechText('B = 2 T')).toBe('B bằng 2 tét-la');
  });

  it('mô hình mở bình thường (không từ đề): gửi đủ số như trước', () => {
    const c = buildBoardContext({strokes: [], blueprint: {templateId: 'X', engine: 'PHYSICS', recognizedLatex: 'v = 20 m/s', parameters: [{key: 'v', label: 'v', unit: 'm/s', min: 0, max: 50, step: 1, defaultValue: 20}], meta: {n: 3}} as never});
    expect(c.simulation).toMatchObject({params: {v: 20}, meta: {n: 3}, latex: 'v = 20 m/s'});
    expect(c.simulation!.given).toBeUndefined();
  });
});
