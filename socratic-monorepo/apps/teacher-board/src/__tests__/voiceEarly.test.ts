/** Lệnh làm ngay từ chữ tạm: máy chép lại khác thì hoàn tác rồi làm lại, không để kết quả cuối sai. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createVoiceBuild} from '../utils/voice/voiceBuild';

const past = vi.hoisted(() => [] as object[]);
vi.mock('../utils/liveModel', async (original) => ({...(await original<typeof import('../utils/liveModel')>()), lastEntry: () => past[past.length - 1]}));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup() {
  const done: string[] = [];
  const vb = createVoiceBuild({
    getOpenId: () => 'X',
    isOrder: (t) => /^(?:hoàn tác|(?:đặt|tăng) .+\d|(?:đặt|tăng) .+(?:bốn|mươi))/iu.test(t),
    order: (t) => (done.push(t), past.push({}), true),
    openTemplate: () => undefined,
    banner: () => undefined,
    deliver: () => undefined,
    finish: () => undefined,
  });
  vb.start();
  return {vb, done};
}

describe('làm ngay từ chữ tạm', () => {
  it('"bốn" rồi "bốn mươi" sau một nhịp ngắt: trả lại rồi làm số đúng', () => {
    const {vb, done} = setup();
    vb.partial('đặt khối lượng là bốn');
    vi.advanceTimersByTime(900);
    vb.partial('đặt khối lượng là bốn mươi');
    vi.advanceTimersByTime(900);
    vb.final('đặt khối lượng là bốn mươi');
    vi.advanceTimersByTime(3000);
    expect(done).toEqual(['đặt khối lượng là bốn', 'hoàn tác', 'đặt khối lượng là bốn mươi']);
  });

  it('chữ chốt trùng chữ tạm thì không làm lần hai', () => {
    const {vb, done} = setup();
    vb.partial('tăng khối lượng lên 4');
    vi.advanceTimersByTime(900);
    vb.final('Tăng khối lượng lên 4.');
    vi.advanceTimersByTime(3000);
    expect(done).toEqual(['tăng khối lượng lên 4']);
  });
});
