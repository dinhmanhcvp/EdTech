/** Phương án nghe khác, khe hở khi phiên nhận giọng mở lại, khóa gần âm, lệnh ngắn bị nghe nhầm. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {fixHeard} from '../utils/voice/heardFix';
import {pickHeard, soundKey} from '../utils/voice/pickHeard';
import {chromeProvider, RETRY_MS} from '../utils/voice/stt/chromeProvider';
import {startStt} from '../utils/voice/stt/manager';
import type {SttHandlers} from '../utils/voice/stt/types';

class Rec {
  static last: Rec;
  static throws = 0;
  starts = 0;
  stops = 0;
  maxAlternatives = 0;
  onresult: any;
  onerror: any;
  onend: any;
  constructor() {
    Rec.last = this;
  }
  start() {
    if (Rec.throws-- > 0) throw new Error('InvalidStateError');
    this.starts++;
  }
  stop() {
    this.stops++;
  }
  abort() {}
}
const res = (isFinal: boolean, ...alts: string[]) => Object.assign(alts.map((transcript) => ({transcript})), {isFinal});
const open = (over: Partial<SttHandlers> = {}) => {
  const log: unknown[][] = [];
  const h: SttHandlers = {onPartial: (...a) => log.push(['p', ...a]), onFinal: (...a) => log.push(['f', ...a]), onError: (c) => log.push(['e', c]), onEnd: () => log.push(['end']), ...over};
  const s = startStt([chromeProvider({webkitSpeechRecognition: Rec})], h);
  return {log, s, r: Rec.last};
};

describe('chromeProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
    Rec.throws = 0;
  });
  afterEach(() => vi.useRealTimers());

  it('xin 5 phương án, chuyển cả phương án khác qua manager; phiên tự ngắt thì chốt chữ tạm kèm phương án, đúng một lần', () => {
    const {log, r} = open();
    expect(r.maxAlternatives).toBe(5);
    r.onresult({results: [res(true, 'tan góc', 'tăng góc'), res(false, 'lên 40', 'lên bốn mươi')]});
    vi.advanceTimersByTime(1000);
    r.onend();
    r.onend();
    expect(log).toEqual([['f', 'tan góc', ['tăng góc']], ['p', 'lên 40', ['lên bốn mươi']], ['f', 'lên 40', ['lên bốn mươi']]]);
  });

  it('nơi nhận chữ dừng phiên ngay trong lúc chốt nốt: không mở lại micro', () => {
    let stop = () => {};
    const {s, r} = open({onFinal: () => stop()});
    stop = () => s.stop();
    r.onresult({results: [res(false, 'xoay trái')]});
    vi.advanceTimersByTime(1000);
    r.onend();
    expect(r.starts).toBe(1);
  });

  it('lỗi mạng thoáng qua: nghe lại hai lần rồi mới báo; nghe được chữ thì đếm lại', () => {
    const {log, r} = open();
    const drop = () => {
      r.onerror({error: 'network'});
      r.onend();
      vi.advanceTimersByTime(RETRY_MS * 2);
    };
    drop();
    drop();
    expect(r.starts).toBe(3);
    r.onresult({results: [res(true, 'a')]});
    drop();
    drop();
    expect(log).toEqual([['f', 'a', undefined], ['p', '', undefined]]);
    drop();
    expect(log[log.length - 1]).toEqual(['e', 'network']);
    expect(r.starts).toBe(5);
  });

  it('start() ném lỗi khi phiên cũ chưa đóng: thử lại; mãi không được thì báo', () => {
    Rec.throws = 2;
    const a = open();
    expect(a.r.starts).toBe(0);
    vi.advanceTimersByTime(600);
    expect(a.r.starts).toBe(1);
    expect(a.log).toEqual([]);

    Rec.throws = 100;
    const b = open();
    vi.advanceTimersByTime(3000);
    expect(b.log).toEqual([['e', 'other']]);
  });

  it('chạm dừng lúc đang chờ mở lại: kết thúc ngay', () => {
    const {log, s, r} = open();
    r.onerror({error: 'network'});
    r.onend();
    s.finish!();
    expect(log).toEqual([['end']]);
    vi.advanceTimersByTime(5000);
    expect(r.starts).toBe(1);
  });
});

describe('pickHeard, soundKey', () => {
  it('chọn phương án điểm cao nhất, ngang điểm giữ chữ đầu', () => {
    const score = (t: string) => (t.includes('tăng') ? 1 : 0);
    expect(pickHeard('tan góc', ['than góc', 'tăng góc', 'tăng gốc'], score)).toBe('tăng góc');
    expect(pickHeard('a', ['b'], score)).toBe('a');
  });
  it('nghe giống thì cùng khóa', () => {
    for (const [a, b] of [['xoay', 'soai'], ['ma sát', 'ma xát'], ['Góc nghiêng.', 'góc nghiên'], ['hoàn tác', 'hoàn tắc'], ['thấu kính', 'thấu kín'], ['giảm', 'dảm']]) expect(soundKey(a)).toBe(soundKey(b));
    expect(soundKey('đá')).not.toBe(soundKey('da'));
    expect(soundKey('lực 40')).toBe('lut 40');
  });
});

describe('lệnh ngắn bị nghe nhầm', () => {
  it.each([
    ['tan khối lượng lên 5 kg', 'tăng khối lượng lên 5 kg'],
    ['Tăn vận tốc', 'Tăng vận tốc'],
    ['than lực kéo thêm 10 N', 'tăng lực kéo thêm 10 N'],
    ['tan góc nghiên lên 40 độ', 'tăng góc nghiêng lên 40 độ'],
    ['rồi giãm biên độ', 'rồi giảm biên độ'],
    ['bây giờ dảm xuống 2 m', 'bây giờ giảm xuống 2 m'],
    ['giảng ma xát', 'giảm ma sát'],
    ['cho xoai sang trái', 'cho xoay sang trái'],
    ['soay 90 độ', 'xoay 90 độ'],
    ['hoàn tắc', 'hoàn tác'],
    ['đổi sang thấu kín phân kì', 'đổi sang thấu kính phân kì'],
  ])('%s → %s', (heard, want) => expect(fixHeard(heard)).toBe(want));
  it.each([
    'than đá là nhiên liệu hóa thạch',
    'chất này tan trong nước',
    'tan góc nghiêng bằng hệ số ma sát',
    'ta có tan 30 độ',
    'các em than phiền lực học yếu',
    'hôm nay thầy giảng bài mới',
    'quả xoài nặng 2 kg',
    'mà sắt thì dẫn điện',
    'bài này đã hoàn tất',
    'vận tốc đạt cực đại ở vị trí cân bằng',
    'đường tan hết trong cốc',
  ])('giữ nguyên: %s', (s) => expect(fixHeard(s)).toBe(s));
});
