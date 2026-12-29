/** Nói thêm một câu để sửa: hoàn tác, tự sửa, hỏi lại rồi trả lời, câu gợi ý. */
import React, {useState} from 'react';
import {act, cleanup, render} from '@testing-library/react';
import {afterEach, describe, expect, it} from 'vitest';
import {liveFind, liveRun, liveState, useLiveModel, type LiveControl, type LiveState, type ModelAct} from '../utils/liveModel';
import {clearVoicePending, suggestOrders, voiceOrders} from '../utils/voice/modelVoice';
import {voiceParamBus} from '../utils/voice/voiceParamBus';
import {useVoiceParams} from '../utils/voice/useVoiceParams';

afterEach(() => {
  cleanup();
  clearVoicePending();
});

const n = (key: string, label: string, value: number, min: number, max: number, step: number, unit = ''): LiveControl => ({key, label, kind: 'number', value, min, max, step, unit});
const BASE = [n('a', 'Góc nghiêng α', 30, 0, 60, 1, '°'), n('m', 'Khối lượng vật m', 2, 0.5, 10, 0.5, 'kg'), n('R1', 'Điện trở R₁', 4, 1, 50, 1, 'Ω'), n('R2', 'Điện trở R₂', 6, 1, 50, 1, 'Ω')];
const Model: React.FC = () => {
  const [v, setV] = useState<Record<string, number | string>>(() => Object.fromEntries(BASE.map((c) => [c.key, c.value])));
  useVoiceParams('UNDO', BASE as never, (k, x) => setV((q) => ({...q, [k]: x})));
  useLiveModel(() => ({id: 'UNDO', title: 'Thử', controls: BASE.map((c) => ({...c, value: v[c.key]})), set: (k, x) => setV((q) => ({...q, [k]: x}))}));
  return null;
};
const value = (k: string) => liveState()!.controls.find((c) => c.key === k)!.value;
let last: ModelAct[] = [];
async function say(t: string) {
  const o = voiceOrders(t, liveState(), liveFind, last);
  let said = o && 'say' in o ? o.say : '';
  if (o && 'acts' in o) {
    last = o.acts;
    await act(async () => void (said = (await liveRun(o.acts)).map((r) => r.say).join(' ')));
  }
  return said;
}

describe('nói thêm một câu để sửa', () => {
  it('hoàn tác, lùi nhiều lần, kể cả số đặt thẳng theo lời', async () => {
    render(<Model />);
    await say('tăng góc nghiêng lên 40 độ');
    await act(async () => void voiceParamBus.publish('UNDO', {m: 5}));
    expect([value('a'), value('m')]).toEqual([40, 5]);
    expect(await say('sai rồi, quay lại')).toBe('Đã hoàn tác: Khối lượng vật m về 2 kg.');
    expect(await say('hoàn tác')).toBe('Đã hoàn tác: Góc nghiêng α về 30 °.');
    expect(await say('bỏ cái vừa rồi')).toBe('Chưa có thay đổi nào để hoàn tác.');
  });

  it('tự sửa ngay sau lệnh', async () => {
    render(<Model />);
    await say('góc nghiêng 40 độ');
    await say('à không, 35');
    expect(value('a')).toBe(35);
    await say('nhiều quá');
    expect(Number(value('a'))).toBeGreaterThan(35); // bớt lại một nửa lần đổi 40 → 35
    expect(Number(value('a'))).toBeLessThan(40);
    await say('tăng góc nghiêng lên 50');
    await say('không phải góc, khối lượng cơ');
    expect(Number(value('a'))).toBeLessThan(50);
    expect(Number(value('m'))).toBeGreaterThan(2);
    const m = Number(value('m'));
    await say('tăng nó lên');
    expect(Number(value('m'))).toBeGreaterThan(m);
    await say('quay lại như cũ');
    expect(value('m')).toBe(m);
  });

  it('mơ hồ thì hỏi, câu trả lời ngắn làm nốt', async () => {
    render(<Model />);
    expect(await say('tăng điện trở lên 20 ôm')).toBe('Thầy cô muốn đổi Điện trở R₁ hay Điện trở R₂?');
    await say('điện trở hai');
    expect([value('R1'), value('R2')]).toEqual([4, 20]);
    await say('giảm điện trở');
    await say('cái đầu');
    expect(Number(value('R1'))).toBeLessThan(4);
  });

  it('câu gợi ý nào nói lại cũng hiểu được', () => {
    const st: LiveState = {id: 'X', title: 'Thử', controls: BASE, readouts: [], parts: [], names: [], canRun: false, canTurn: false, stories: []};
    for (const t of ['cái nghiêng nghiếc gì đó 40', 'khối lượng ấy', 'blabla']) {
      const got = suggestOrders(t, st);
      expect(got.length).toBe(3);
      for (const line of got) expect([line, voiceOrders(line, st, () => null)]).toEqual([line, expect.objectContaining({acts: expect.anything()})]);
    }
    expect(suggestOrders('khối lượng ấy', st)[0]).toContain('khối lượng');
    expect(suggestOrders('điện trở R₁ là 70 kg', st)[0]).toBe('cho điện trở R₁ bằng … Ω'); // nghe sai đơn vị: nhắc đơn vị, không gợi số 70
  });
});

describe('lời giảng, quản lớp: không động vào mô hình', () => {
  const st: LiveState = {id: 'Q', title: 'Mặt phẳng nghiêng', controls: BASE, readouts: [], parts: [], names: [], canRun: true, canTurn: false, stories: []};
  const last: ModelAct[] = [{do: 'set', key: 'a', value: 30}];
  it.each([
    'các em thấy góc nghiêng tăng thì gia tốc tăng', 'khối lượng của vật không ảnh hưởng đến chu kì', 'góc nghiêng ở đây là 30 độ các em nhé', 'à không, ý cô là các em đọc đề trước', 'cái đó để sau',
    'quay lại chỗ ngồi', 'sai rồi em ơi', 'không phải bạn nào cũng làm được', 'lộn xộn quá', 'thêm chút thời gian cho các em', 'bớt nói chuyện lại đi', 'bốn mươi học sinh', 'chiều dài của cái bàn này khoảng một mét',
  ])('%s', (t) => expect(voiceOrders(t, st, () => null, last)).toBeNull());
});
