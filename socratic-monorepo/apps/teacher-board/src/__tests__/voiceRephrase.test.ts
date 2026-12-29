/** Lời bảng chưa hiểu → AI viết lại thành câu lệnh → bảng tự đọc câu ấy. AI chậm, hỏng hay bảo "không phải lệnh" thì mọi thứ như cũ. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {LiveState} from '../utils/liveModel';
import {isUnsure, voiceOrders} from '../utils/voice/modelVoice';
import {boardBrief, rephrase} from '../utils/voice/rephrase';
import {createVoiceBuild} from '../utils/voice/voiceBuild';

const later = <T,>(v: T, ms: number) => new Promise<T>((r) => setTimeout(() => r(v), ms));
function setup(reply: (t: string) => Promise<string[]>) {
  const log: string[] = [];
  const asked: string[] = [];
  const known = /^(?:tăng góc|chạy)$/;
  const vb = createVoiceBuild({
    getOpenId: () => 'X',
    openTemplate: () => undefined,
    banner: () => undefined,
    deliver: (t) => log.push(`giao:${t}`),
    finish: (n) => log.push(`tắt:${n}`),
    isOrder: (t) => known.test(t),
    order: (t) => known.test(t) && !!log.push(`làm:${t}`),
    rephrase: (t) => (asked.push(t), reply(t)),
  });
  vb.start();
  return {vb, log, asked};
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('nhờ AI viết lại lời chưa hiểu', () => {
  it('làm lần lượt từng câu lệnh, micro vẫn nghe; chữ chốt tới sau không làm lại', async () => {
    const {vb, log, asked} = setup(() => later(['tăng góc', 'chạy'], 800));
    vb.partial('dốc hơn xíu rồi thả coi');
    await wait(3500);
    expect(log).toEqual(['làm:tăng góc', 'làm:chạy']);
    vb.final('dốc hơn xíu rồi thả coi');
    await wait(4000);
    expect(log).toEqual(['làm:tăng góc', 'làm:chạy']);
    expect(asked).toHaveLength(1);
    vb.partial('tăng góc');
    await wait(1500);
    expect(log.at(-1)).toBe('làm:tăng góc');
  });
  it('AI bảo không phải lệnh, hoặc trả câu bảng không làm được: đi đường cũ', async () => {
    for (const r of [[], ['bay lên trời']]) {
      const {vb, log} = setup(() => later(r, 300));
      vb.partial('hôm nay trời đẹp ghê ta');
      await wait(3500);
      expect(log).toEqual(['giao:hôm nay trời đẹp ghê ta', 'tắt:null']);
    }
  });
  it('thầy cô nói tiếp trong lúc chờ: bỏ câu trả lời cũ', async () => {
    const {vb, log} = setup(() => later(['tăng góc'], 1500));
    vb.partial('dốc hơn xíu coi');
    await wait(2500);
    vb.partial('dốc hơn xíu coi mà thôi các em mở sách ra');
    await wait(1500);
    expect(log).toEqual([]);
  });
  it('đang chờ xử lí thì giờ nghỉ của lệnh trước không nuốt mất lời', async () => {
    const {vb, log} = setup(() => later(['chạy'], 500));
    vb.final('tăng góc');
    await wait(4500);
    vb.partial('cho nó trôi xuống xem nào');
    await wait(4000);
    expect(log).toEqual(['làm:tăng góc', 'làm:chạy']);
  });
  it('chạm mic để dừng: chờ AI rồi mới đóng', async () => {
    const {vb, log} = setup(() => later(['tăng góc'], 700));
    vb.final('dốc hơn xíu coi');
    vb.end();
    expect(vb.busy()).toBe(true);
    await wait(1000);
    expect(log).toEqual(['làm:tăng góc', 'tắt:']);
    expect(vb.busy()).toBe(false);
  });
  it('câu hỏi thì không gửi', async () => {
    const {vb, asked} = setup(() => later([], 100));
    vb.partial('vì sao vật trượt nhanh hơn');
    await wait(3500);
    expect(asked).toEqual([]);
  });
});

const ST = {
  id: 'T', title: 'Thử', parts: [], stories: [],
  controls: [
    {key: 'c', label: 'Nồng độ acid (C_M)', kind: 'number', value: 1.5, unit: 'M', min: 0.2, max: 5, step: 0.2},
    {key: 'e', label: 'Hệ số phục hồi e (0 mềm, 1 đàn hồi)', kind: 'number', value: 1, min: 0, max: 1, step: 0.05},
    {key: 'v1', label: 'Vận tốc xe 1', kind: 'number', value: 40, unit: 'km/h', min: 0, max: 90, step: 1},
    {key: 'v2', label: 'Vận tốc xe 2', kind: 'number', value: 60, unit: 'km/h', min: 0, max: 90, step: 1},
    {key: 'x', label: 'Đáp số', kind: 'number', value: 7, hidden: true},
    {key: 'm', label: 'Môi trường', kind: 'choice', value: 'a', options: [['a', 'Chân không'], ['b', 'Trong không khí']]},
    {key: 't', label: 'Giao điểm', kind: 'toggle', value: 1},
  ],
} as unknown as LiveState;
describe('câu gọi đúng nguyên nhãn', () => {
  it.each([
    ['đặt Nồng độ acid (C_M) bằng 2,5 M', 'c', 2.5],
    ['đặt Hệ số phục hồi e (0 mềm, 1 đàn hồi) bằng 0', 'e', 0],
    ['đặt Vận tốc xe 2 bằng 10 m/s', 'v2', 36],
    ['chọn Trong không khí', 'm', 'b'],
    ['tắt Giao điểm', 't', 0],
  ])('%s', (t, key, value) => expect(voiceOrders(t, ST, () => null)).toEqual({acts: [{do: 'set', key, value}]}));
  it('gọi chung chung hai đại lượng: chưa rõ', () => expect(isUnsure('đặt vận tốc xe bằng 50', ST, () => null)).toBe(true));
});
describe('gửi máy chủ', () => {
  it('không gửi số máy tính hộ', () => expect(JSON.stringify(boardBrief(ST, null))).not.toContain('Đáp số'));
  it('bảng trống, lỗi mạng, trả lời lạ: rỗng', async () => {
    vi.useRealTimers();
    const brief = boardBrief(ST, null);
    const never = vi.fn();
    expect(await rephrase('a b c', boardBrief(null, null), never)).toEqual([]);
    expect(never).not.toHaveBeenCalled();
    expect(await rephrase('a b c', brief, () => Promise.reject(new Error('mạng')))).toEqual([]);
    expect(await rephrase('a b c', brief, async () => new Response('{"commands":["chạy",3]}'))).toEqual(['chạy']);
    expect(await rephrase('a b c', brief, async () => new Response('x', {status: 500}))).toEqual([]);
  });
});
