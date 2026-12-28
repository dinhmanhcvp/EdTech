import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {TranscriptBuffer} from '../utils/voice/stt/transcript';
import {FrameChunker, resampleTo16k, toPcm16} from '../utils/voice/stt/pcm';
import {chromeProvider} from '../utils/voice/stt/chromeProvider';
import {serverProvider, fetchSttStatus, resetSttStatusCache} from '../utils/voice/stt/serverProvider';
import {startStt} from '../utils/voice/stt/manager';
import type {SttHandlers, SttProvider} from '../utils/voice/stt/types';
import {MicError} from '../utils/voice/stt/micCapture';

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('TranscriptBuffer', () => {
  it('chốt + tạm; chốt sau chứa chốt trước thì thay (lỗi lặp của Chrome Android)', () => {
    const b = new TranscriptBuffer();
    b.addFinal('đòn bẩy');
    b.addFinal('đòn bẩy có cánh tay đòn');
    b.setInterim('50 cm');
    expect(b.text()).toBe('đòn bẩy có cánh tay đòn 50 cm');
    b.addFinal('50 cm');
    expect(b.text()).toBe('đòn bẩy có cánh tay đòn 50 cm');
    expect(b.finalText()).toBe('đòn bẩy có cánh tay đòn 50 cm');
    b.clear();
    expect(b.text()).toBe('');
  });
});

describe('pcm', () => {
  it('toPcm16 kẹp và đúng biên', () => {
    expect(Array.from(toPcm16(new Float32Array([0, 1, -1, 2, -2, 0.5])))).toEqual([0, 32767, -32768, 32767, -32768, 16384]);
  });
  it('resample 48k → 16k giữ đúng số mẫu và giá trị trung bình', () => {
    const out = resampleTo16k(new Float32Array(4800).fill(0.3), 48000);
    expect(out.length).toBe(1600);
    expect(out[10]).toBeCloseTo(0.3, 6);
    const same = new Float32Array([1, 2]);
    expect(resampleTo16k(same, 16000)).toBe(same);
  });
  it('44,1 kHz: khung 100 ms ra đúng 1600 mẫu', () => {
    expect(resampleTo16k(new Float32Array(4410), 44100).length).toBe(1600);
  });
  it('FrameChunker giữ phần dư, không mất mẫu', () => {
    const c = new FrameChunker(4);
    expect(c.push(new Float32Array([1, 2, 3])).length).toBe(0);
    const f = c.push(new Float32Array([4, 5, 6, 7, 8, 9]));
    expect(f.map((x) => Array.from(x))).toEqual([[1, 2, 3, 4], [5, 6, 7, 8]]);
    expect(c.push(new Float32Array([10, 11, 12])).map((x) => Array.from(x))).toEqual([[9, 10, 11, 12]]);
  });
});

function recorder() {
  const log: string[] = [];
  const h: SttHandlers = {
    onPartial: (t) => log.push(`p:${t}`),
    onFinal: (t) => log.push(`f:${t}`),
    onError: (c) => log.push(`e:${c}`),
    onEnd: () => log.push('end'),
    onFallback: (to, why) => log.push(`fb:${to}:${why}`),
  };
  return {log, h};
}

describe('chromeProvider', () => {
  class FakeRec {
    static all: FakeRec[] = [];
    starts = 0;
    aborts = 0;
    onresult: any;
    onerror: any;
    onend: any;
    constructor() {
      FakeRec.all.push(this);
    }
    start() {
      this.starts++;
    }
    abort() {
      this.aborts++;
    }
  }
  beforeEach(() => {
    FakeRec.all = [];
  });

  it('không có SpeechRecognition → not-supported ngay (đồng bộ)', () => {
    const {log, h} = recorder();
    chromeProvider({}).start(h);
    expect(log).toEqual(['e:not-supported']);
  });

  it('chữ tạm và chữ chốt đi đúng đường, bắt đầu từ resultIndex', () => {
    const {log, h} = recorder();
    chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    const r = FakeRec.all[0];
    expect(r.starts).toBe(1);
    const res = (t: string, isFinal: boolean) => Object.assign([{transcript: t}], {isFinal});
    r.onresult({resultIndex: 0, results: [res('đòn bẩy', false)]});
    r.onresult({resultIndex: 0, results: [res('đòn bẩy 50', true), res('cm', false)]});
    r.onresult({resultIndex: 1, results: [res('đòn bẩy 50', true), res('cm và 80', false)]});
    expect(log).toEqual(['p:đòn bẩy', 'f:đòn bẩy 50', 'p:cm', 'p:cm và 80']);
  });

  it('Chrome tự ngắt thì nghe tiếp; ngắt dồn dập ngay sau khi mở thì báo lỗi', () => {
    const {log, h} = recorder();
    chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    const r = FakeRec.all[0];
    vi.useFakeTimers();
    try {
      vi.setSystemTime(10_000);
      r.onend();
      expect(r.starts).toBe(2);
      vi.setSystemTime(10_000 + 5000);
      r.onend(); // ngắt sau khi chạy lâu: bình thường
      expect(r.starts).toBe(3);
      r.onend();
      r.onend();
      r.onend();
      expect(log).toEqual(['e:other']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('Chrome ngắt giữa câu khi chữ còn tạm: chốt chữ đó rồi mới nghe tiếp, không mất nửa đề', () => {
    const {log, h} = recorder();
    chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    const r = FakeRec.all[0];
    const res = (t: string, isFinal: boolean) => Object.assign([{transcript: t}], {isFinal});
    r.onresult({resultIndex: 0, results: [res('một vật khối lượng 2 kg', false)]});
    r.onend();
    r.onresult({resultIndex: 0, results: [res('trượt trên mặt phẳng nghiêng', true)]});
    r.onend();
    expect(log).toEqual(['p:một vật khối lượng 2 kg', 'f:một vật khối lượng 2 kg', 'f:trượt trên mặt phẳng nghiêng', 'p:']);
  });

  it('stop() dừng thật và bỏ chữ muộn', () => {
    const {log, h} = recorder();
    const s = chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    const r = FakeRec.all[0];
    s.stop();
    expect(r.aborts).toBe(1);
    r.onresult({resultIndex: 0, results: [Object.assign([{transcript: 'muộn'}], {isFinal: true})]});
    r.onend();
    expect(log).toEqual([]);
    expect(r.starts).toBe(1);
  });

  it('lỗi quyền micro; no-speech sau khi đã có chữ thì bỏ qua; aborted bỏ qua', () => {
    const a = recorder();
    chromeProvider({webkitSpeechRecognition: FakeRec}).start(a.h);
    FakeRec.all[0].onerror({error: 'not-allowed'});
    expect(a.log).toEqual(['e:not-allowed']);

    const b = recorder();
    chromeProvider({webkitSpeechRecognition: FakeRec}).start(b.h);
    const r = FakeRec.all[1];
    r.onerror({error: 'aborted'});
    r.onresult({resultIndex: 0, results: [Object.assign([{transcript: 'a'}], {isFinal: false})]});
    r.onerror({error: 'no-speech'});
    expect(b.log).toEqual(['p:a']);
  });
});

class FakeWs {
  static last: FakeWs;
  readyState = 1;
  binaryType = '';
  sent: any[] = [];
  onmessage: any;
  onerror: any;
  onclose: any;
  closed = false;
  constructor(public url: string) {
    FakeWs.last = this;
  }
  send(d: any) {
    this.sent.push(d);
  }
  close() {
    this.closed = true;
  }
  say(m: object) {
    this.onmessage?.({data: JSON.stringify(m)});
  }
}

describe('serverProvider', () => {
  let capStopped = 0;
  let emit: (p: Int16Array) => void = () => undefined;
  const capture = async (cb: (p: Int16Array) => void) => {
    emit = cb;
    return {stop: () => void capStopped++};
  };
  const mk = (over: object = {}) => serverProvider({base: 'https://api.test', WebSocketCtor: FakeWs as any, capture, status: async () => ({available: true}), ...over});
  beforeEach(() => {
    capStopped = 0;
  });

  it('mở ws.../ws/stt, xếp hàng âm thanh tới khi máy chủ sẵn sàng rồi gửi theo thứ tự', async () => {
    const {log, h} = recorder();
    mk().start(h);
    await flush();
    expect(FakeWs.last.url).toBe('wss://api.test/ws/stt');
    emit(new Int16Array([1, 2]));
    emit(new Int16Array([3]));
    expect(FakeWs.last.sent).toEqual([]);
    FakeWs.last.say({type: 'ready'});
    expect(FakeWs.last.sent.map((b: ArrayBuffer) => Array.from(new Int16Array(b)))).toEqual([[1, 2], [3]]);
    emit(new Int16Array([4]));
    expect(FakeWs.last.sent.length).toBe(3);
    FakeWs.last.say({type: 'partial', text: 'đòn bẩy 50'});
    FakeWs.last.say({type: 'final', text: 'đòn bẩy 50 cm'});
    expect(log).toEqual(['p:đòn bẩy 50', 'f:đòn bẩy 50 cm']);
  });

  it('stop(): tắt micro, gửi stop, đóng ws, bỏ chữ muộn', async () => {
    const {log, h} = recorder();
    const s = mk().start(h);
    await flush();
    FakeWs.last.say({type: 'ready'});
    s.stop();
    expect(capStopped).toBe(1);
    expect(FakeWs.last.sent).toContain(JSON.stringify({type: 'stop'}));
    expect(FakeWs.last.closed).toBe(true);
    FakeWs.last.say({type: 'partial', text: 'muộn'});
    expect(log).toEqual([]);
  });

  it('máy chủ chưa bật STT → server-unavailable, không mở ws, không mở micro', async () => {
    const {log, h} = recorder();
    const cap = vi.fn(capture);
    mk({status: async () => ({available: false}), capture: cap}).start(h);
    await flush();
    expect(log).toEqual(['e:server-unavailable']);
    expect(cap).not.toHaveBeenCalled();
  });

  it('máy chủ báo lỗi / ws rớt trước khi sẵn sàng → server-unavailable; rớt giữa chừng → network', async () => {
    const a = recorder();
    mk().start(a.h);
    await flush();
    FakeWs.last.say({type: 'error', code: 'busy'});
    expect(a.log).toEqual(['e:server-unavailable']);
    expect(capStopped).toBe(1);

    const b = recorder();
    mk().start(b.h);
    await flush();
    FakeWs.last.say({type: 'ready'});
    FakeWs.last.onclose();
    expect(b.log).toEqual(['e:network']);
  });

  it('quá hạn chờ sẵn sàng → server-unavailable', async () => {
    vi.useFakeTimers();
    try {
      const {log, h} = recorder();
      mk({readyTimeoutMs: 500}).start(h);
      await vi.advanceTimersByTimeAsync(10);
      await vi.advanceTimersByTimeAsync(600);
      expect(log).toEqual(['e:server-unavailable']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('lỗi micro chuyển đúng mã (từ chối quyền không bị đổi thành lỗi máy chủ)', async () => {
    const {log, h} = recorder();
    mk({capture: async () => Promise.reject(new MicError('not-allowed'))}).start(h);
    await flush();
    expect(log).toEqual(['e:not-allowed']);
  });

  it('stop() trong lúc đang khởi tạo: không rò micro/ws', async () => {
    const {log, h} = recorder();
    let release: () => void = () => undefined;
    const slowStatus = () => new Promise<{available: boolean}>((r) => (release = () => r({available: true})));
    const s = mk({status: slowStatus}).start(h);
    s.stop();
    release();
    await flush();
    expect(log).toEqual([]);
    expect(capStopped).toBe(0);
  });
});

describe('fetchSttStatus', () => {
  afterEach(resetSttStatusCache);
  it('đọc available, nhớ kết quả, lỗi mạng = không có', async () => {
    const f = vi.fn(async () => ({ok: true, json: async () => ({available: true, provider: 'gemini'})}) as any);
    expect(await fetchSttStatus('https://x', 0, f as any)).toEqual({available: true, provider: 'gemini'});
    await fetchSttStatus('https://x', 1000, f as any);
    expect(f).toHaveBeenCalledTimes(1);
    resetSttStatusCache();
    const bad = vi.fn(async () => Promise.reject(new Error('net')));
    expect(await fetchSttStatus('https://x', 0, bad as any)).toEqual({available: false});
    expect(await fetchSttStatus('', 0, f as any)).toEqual({available: false});
  });
});

describe('startStt (đường lui)', () => {
  const fake = (id: 'server' | 'chrome', script: (h: SttHandlers) => void): SttProvider => ({
    id,
    start(h) {
      const stop = vi.fn();
      script(h);
      return {stop};
    },
  });

  it('server hỏng đồng bộ → chạy chrome, báo fallback một lần, chữ của chrome tới nơi', () => {
    const {log, h} = recorder();
    startStt(
      [fake('server', (x) => x.onError('server-unavailable')), fake('chrome', (x) => x.onPartial('xin chào'))],
      h,
    );
    expect(log).toEqual(['fb:chrome:server-unavailable', 'p:xin chào']);
  });

  it('server hỏng bất đồng bộ giữa chừng → chrome; lời gọi muộn của server bị bỏ; stop() dừng phiên chrome', () => {
    const {log, h} = recorder();
    let srv!: SttHandlers;
    const chromeStop = vi.fn();
    const sess = startStt(
      [
        {id: 'server', start: (x) => ((srv = x), {stop: vi.fn()})},
        {id: 'chrome', start: () => ({stop: chromeStop})},
      ],
      h,
    );
    srv.onPartial('a');
    srv.onError('network');
    srv.onPartial('muộn');
    sess.stop();
    expect(log).toEqual(['p:a', 'fb:chrome:network']);
    expect(chromeStop).toHaveBeenCalledTimes(1);
  });

  it('lỗi của người dùng (quyền micro) không chuyển nhà mà báo thẳng', () => {
    const {log, h} = recorder();
    startStt([fake('server', (x) => x.onError('not-allowed')), fake('chrome', (x) => x.onPartial('không được tới'))], h);
    expect(log).toEqual(['e:not-allowed']);
  });

  it('hết nhà cung cấp thì báo lỗi cuối', () => {
    const {log, h} = recorder();
    startStt([fake('server', (x) => x.onError('server-unavailable')), fake('chrome', (x) => x.onError('not-supported'))], h);
    expect(log).toEqual(['fb:chrome:server-unavailable', 'e:not-supported']);
  });

  it('stop() ngay sau khi tạo thì mọi thứ về sau bị bỏ', () => {
    const {log, h} = recorder();
    let srv!: SttHandlers;
    const s = startStt([{id: 'server', start: (x) => ((srv = x), {stop: vi.fn()})}], h);
    s.stop();
    srv.onPartial('x');
    srv.onError('network');
    expect(log).toEqual([]);
  });
});
