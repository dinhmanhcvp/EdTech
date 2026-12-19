import {afterEach, describe, expect, it, vi} from 'vitest';
import {Resampler, resampleTo16k} from '../utils/voice/stt/pcm';
import {chromeProvider, FINISH_WAIT_MS} from '../utils/voice/stt/chromeProvider';
import {serverProvider} from '../utils/voice/stt/serverProvider';
import {startStt} from '../utils/voice/stt/manager';
import {TranscriptBuffer} from '../utils/voice/stt/transcript';
import {captureMic, MIC_CONSTRAINTS} from '../utils/voice/stt/micCapture';
import type {SttHandlers} from '../utils/voice/stt/types';

/**
 * Thử trên điện thoại: "không nghe được mấy". Các lỗi tìm ra ở phía bảng (không phải do nhà cung cấp): chạm dừng vứt lời vừa nói; Chrome trên
 * điện thoại dừng hẳn khi chưa kịp nói (no-speech) và gửi lặp kết quả cũ; micro gửi máy chủ bật khử vọng/khử ồn, AudioContext ngủ trên iPhone,
 * hạ tần số kiểu trung bình ô (răng cưa, khung rời nhau).
 */
const flush = () => new Promise((r) => setTimeout(r, 0));
function recorder() {
  const log: string[] = [];
  const h: SttHandlers = {
    onPartial: (t) => log.push(`p:${t}`),
    onFinal: (t) => log.push(`f:${t}`),
    onError: (c) => log.push(`e:${c}`),
    onEnd: () => log.push('end'),
  };
  return {log, h};
}
const tone = (hz: number, rate: number, n: number, phase0 = 0) => Float32Array.from({length: n}, (_, i) => 0.5 * Math.sin(2 * Math.PI * hz * ((i + phase0) / rate)));
const rms = (a: Float32Array, skip = 200) => Math.sqrt(a.slice(skip, a.length - skip).reduce((s, x) => s + x * x, 0) / Math.max(1, a.length - 2 * skip));

describe('hạ tần số 48 / 44,1 kHz → 16 kHz', () => {
  it('giọng nói (1 kHz) đi qua nguyên vẹn; tiếng cao 12 kHz (sẽ gập thành 4 kHz) bị chặn — trung bình ô cũ để lọt', () => {
    const r1 = new Resampler(48000);
    const pass = r1.push(tone(1000, 48000, 48000));
    expect(rms(pass) / (0.5 / Math.SQRT2)).toBeGreaterThan(0.97);
    const r2 = new Resampler(48000);
    const alias = r2.push(tone(12000, 48000, 48000));
    expect(rms(alias)).toBeLessThan(0.01 * (0.5 / Math.SQRT2));
  });

  it('chia khung 128 mẫu (như AudioWorklet) cho kết quả liền mạch như hạ một lần (không vấp ở chỗ nối khung)', () => {
    for (const rate of [48000, 44100]) {
      const sig = tone(440, rate, rate);
      const whole = new Resampler(rate).push(sig);
      const r = new Resampler(rate);
      const parts: number[] = [];
      for (let i = 0; i < sig.length; i += 128) parts.push(...r.push(sig.subarray(i, i + 128)));
      expect(Math.abs(parts.length - whole.length)).toBeLessThanOrEqual(1);
      let maxErr = 0;
      for (let i = 0; i < Math.min(parts.length, whole.length); i++) maxErr = Math.max(maxErr, Math.abs(parts[i] - whole[i]));
      expect(maxErr).toBeLessThan(1e-5);
      // 1 giây vào → ~16 000 mẫu ra (không trôi nhịp)
      expect(Math.abs(parts.length - 16000)).toBeLessThan(40);
    }
  });

  it('resampleTo16k (một đoạn rời) giữ đúng số mẫu; 16 kHz thì trả nguyên', () => {
    expect(resampleTo16k(new Float32Array(4800), 48000).length).toBe(1600);
    expect(resampleTo16k(new Float32Array(4410), 44100).length).toBe(1600);
    const same = new Float32Array([1, 2]);
    expect(resampleTo16k(same, 16000)).toBe(same);
  });
});

class FakeRec {
  static all: FakeRec[] = [];
  starts = 0;
  aborts = 0;
  stops = 0;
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
  stop() {
    this.stops++;
  }
}
const res = (t: string, isFinal: boolean) => Object.assign([{transcript: t}], {isFinal});

describe('Chrome / Safari trên điện thoại', () => {
  afterEach(() => {
    FakeRec.all = [];
    vi.useRealTimers();
  });

  it('chưa kịp nói mà trình duyệt báo "no-speech": nghe tiếp (trước đây dừng hẳn và báo lỗi)', () => {
    const {log, h} = recorder();
    chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    const r = FakeRec.all[0];
    r.onerror({error: 'no-speech'});
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 6000);
    r.onend();
    expect(r.starts).toBe(2);
    r.onresult({resultIndex: 0, results: [res('đòn bẩy', false)]});
    expect(log).toEqual(['p:đòn bẩy']);
  });

  it('Android gửi lại các kết quả đã chốt (resultIndex = 0): mỗi đoạn chốt báo đúng một lần', () => {
    const {log, h} = recorder();
    chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    const r = FakeRec.all[0];
    r.onresult({resultIndex: 0, results: [res('đòn bẩy', true)]});
    r.onresult({resultIndex: 0, results: [res('đòn bẩy', true), res('50 cm', true), res('và', false)]});
    r.onresult({resultIndex: 0, results: [res('đòn bẩy', true), res('50 cm', true), res(' và 80 cm', false)]});
    expect(log.filter((l) => l.startsWith('f:'))).toEqual(['f:đòn bẩy', 'f:50 cm']);
    expect(log[log.length - 1]).toBe('p: và 80 cm');
  });

  it('chữ tạm lặp lại cả đoạn vừa chốt (Android): ghép không lặp chữ', () => {
    const b = new TranscriptBuffer();
    b.addFinal('đòn bẩy');
    b.setInterim('đòn bẩy có cánh tay đòn 50 cm');
    expect(b.text()).toBe('đòn bẩy có cánh tay đòn 50 cm');
  });

  it('finish(): gọi stop() (chốt nốt) chứ không abort(); chữ chốt tới rồi kết thúc êm', () => {
    const {log, h} = recorder();
    const s = chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    const r = FakeRec.all[0];
    r.onresult({resultIndex: 0, results: [res('tính cạnh', false)]});
    s.finish!();
    expect(r.stops).toBe(1);
    expect(r.aborts).toBe(0);
    r.onresult({resultIndex: 0, results: [res('tính cạnh BC', true)]});
    r.onend();
    expect(log).toEqual(['p:tính cạnh', 'f:tính cạnh BC', 'p:', 'end']);
    expect(r.starts).toBe(1); // không tự mở lại
  });

  it('finish() mà trình duyệt im: sau FINISH_WAIT_MS vẫn kết thúc (không treo "Đang nghe")', () => {
    vi.useFakeTimers();
    const {log, h} = recorder();
    const s = chromeProvider({webkitSpeechRecognition: FakeRec}).start(h);
    s.finish!();
    vi.advanceTimersByTime(FINISH_WAIT_MS + 1);
    expect(log).toEqual(['end']);
    expect(FakeRec.all[0].aborts).toBe(1);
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

describe('nhận giọng qua máy chủ: chạm dừng = chốt nốt', () => {
  let capStopped = 0;
  let emit: (p: Int16Array) => void = () => undefined;
  const capture = async (cb: (p: Int16Array) => void) => {
    emit = cb;
    return {stop: () => void capStopped++};
  };
  const mk = (over: object = {}) => serverProvider({base: 'https://api.test', WebSocketCtor: FakeWs as any, capture, status: async () => ({available: true}), ...over});
  afterEach(() => {
    capStopped = 0;
    vi.useRealTimers();
  });

  it('finish(): tắt micro, gửi stop, GIỮ kết nối tới khi máy chủ trả chữ chốt + end (trước đây đóng ngay, chữ chốt bị vứt)', async () => {
    const {log, h} = recorder();
    const s = mk().start(h);
    await flush();
    FakeWs.last.say({type: 'ready'});
    FakeWs.last.say({type: 'partial', text: 'vẽ đồ thị y bằng sin'});
    s.finish!();
    expect(capStopped).toBe(1);
    expect(FakeWs.last.sent).toContain(JSON.stringify({type: 'stop'}));
    expect(FakeWs.last.closed).toBe(false);
    emit(new Int16Array([1])); // âm thanh sau khi dừng không gửi nữa
    expect(FakeWs.last.sent.filter((x: any) => typeof x !== 'string')).toHaveLength(0);
    FakeWs.last.say({type: 'final', text: 'vẽ đồ thị y bằng sin x'});
    FakeWs.last.say({type: 'end'});
    expect(log).toEqual(['p:vẽ đồ thị y bằng sin', 'f:vẽ đồ thị y bằng sin x', 'end']);
    expect(FakeWs.last.closed).toBe(true);
  });

  it('finish() mà máy chủ không trả: hết giờ chờ thì kết thúc êm; đường truyền rớt lúc đang chốt cũng kết thúc êm (không báo lỗi mạng)', async () => {
    vi.useFakeTimers();
    const a = recorder();
    const s = mk({finishWaitMs: 1000}).start(a.h);
    await vi.advanceTimersByTimeAsync(1);
    FakeWs.last.say({type: 'ready'});
    s.finish!();
    await vi.advanceTimersByTimeAsync(1001);
    expect(a.log).toEqual(['end']);

    const b = recorder();
    const s2 = mk().start(b.h);
    await vi.advanceTimersByTimeAsync(1);
    FakeWs.last.say({type: 'ready'});
    s2.finish!();
    FakeWs.last.onclose();
    expect(b.log).toEqual(['end']);
  });

  it('startStt chuyển finish() tới nhà cung cấp đang chạy', () => {
    const fin = vi.fn();
    const sess = startStt([{id: 'chrome', start: () => ({stop: vi.fn(), finish: fin})}], recorder().h);
    sess.finish!();
    expect(fin).toHaveBeenCalledTimes(1);
  });
});

describe('micro cho nhận giọng', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tắt khử vọng / khử ồn (Android chuyển sang chế độ gọi điện, cắt phụ âm cuối), bật tự chỉnh âm lượng; đánh thức AudioContext đang ngủ', async () => {
    const getUserMedia = vi.fn(async () => ({getTracks: () => [{stop: vi.fn()}]}));
    const resume = vi.fn(async () => undefined);
    let port: any;
    class AC {
      state = 'suspended';
      sampleRate = 48000; // Safari bỏ qua tham số sampleRate
      audioWorklet = {addModule: vi.fn(async () => undefined)};
      resume = resume;
      close = vi.fn(async () => undefined);
      createMediaStreamSource = () => ({connect: vi.fn(), disconnect: vi.fn()});
      constructor(opts?: {sampleRate?: number}) {
        if (opts?.sampleRate) throw new Error('NotSupportedError'); // trình duyệt cũ không nhận tham số
      }
    }
    class Node {
      port = {onmessage: null as any};
      constructor() {
        port = this.port;
      }
    }
    vi.stubGlobal('navigator', {mediaDevices: {getUserMedia}});
    vi.stubGlobal('AudioContext', AC);
    vi.stubGlobal('AudioWorkletNode', Node);
    (window as any).AudioContext = AC;
    vi.stubGlobal('URL', Object.assign(URL, {createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined}));
    const frames: Int16Array[] = [];
    const cap = await captureMic((f) => frames.push(f));
    expect(getUserMedia).toHaveBeenCalledWith({audio: MIC_CONSTRAINTS});
    expect(MIC_CONSTRAINTS).toMatchObject({echoCancellation: false, noiseSuppression: false, autoGainControl: true});
    expect(resume).toHaveBeenCalled();
    // 48 kHz (tham số 16 kHz bị từ chối): tự hạ về khung 1600 mẫu
    for (let i = 0; i < 4800 / 128 + 2; i++) port.onmessage({data: tone(500, 48000, 128, i * 128)});
    expect(frames.length).toBe(1);
    expect(frames[0].length).toBe(1600);
    cap.stop();
    delete (window as any).AudioContext;
  });
});
