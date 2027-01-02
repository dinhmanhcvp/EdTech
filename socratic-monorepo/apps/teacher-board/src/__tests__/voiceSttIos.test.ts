import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {chromeProvider, IOS_AUDIO_MS, IOS_CLOSE_WAIT_MS, IOS_SETTLE_MS, IOS_SILENT_MS, resetIosSession} from '../utils/voice/stt/chromeProvider';
import {MIC_SILENT_MS, serverProvider} from '../utils/voice/stt/serverProvider';
import {startStt} from '../utils/voice/stt/manager';
import {isIOS} from '../utils/voice/stt/platform';
import {benchReport, type BenchRow} from '../utils/voice/benchReport';
import type {SttHandlers} from '../utils/voice/stt/types';

/**
 * Người dùng đo trên iPhone thật (2/1/2027): đoạn nói đầu đúng 100%, từ đoạn sau không nghe được gì, không báo lỗi.
 * Mô phỏng WebKit: chỉ một phiên giữ được micro; start() khi phiên cũ chưa nhả thì êm nhưng CÂM (không audiostart, không chữ).
 */
class WebKitRec {
  static all: WebKitRec[] = [];
  static holder: WebKitRec | null = null;
  /** thời gian hệ thống nhả micro sau stop/abort; Infinity = không bao giờ báo onend */
  static releaseMs = 700;
  mute = false;
  used = false;
  onresult: any;
  onerror: any;
  onend: any;
  onaudiostart: any;
  constructor() {
    WebKitRec.all.push(this);
  }
  start() {
    this.mute = WebKitRec.holder !== null || this.used;
    this.used = true;
    if (this.mute) return;
    WebKitRec.holder = this;
    setTimeout(() => this.onaudiostart?.(), 100);
  }
  private release() {
    if (WebKitRec.releaseMs === Infinity) return;
    setTimeout(() => {
      if (WebKitRec.holder === this) WebKitRec.holder = null;
      this.onend?.();
    }, WebKitRec.releaseMs);
  }
  stop() {
    this.release();
  }
  abort() {
    this.release();
  }
  say(t: string) {
    if (!this.mute) this.onresult?.({resultIndex: 0, results: [Object.assign([{transcript: t}], {isFinal: true})]});
  }
}
const win = {webkitSpeechRecognition: WebKitRec};
const last = () => WebKitRec.all[WebKitRec.all.length - 1];
function recorder() {
  const log: string[] = [];
  const trace: string[] = [];
  const h: SttHandlers = {
    onPartial: () => undefined,
    onFinal: (t) => log.push(`f:${t}`),
    onError: (c) => log.push(`e:${c}`),
    onEnd: () => log.push('end'),
    onFallback: (to, why) => log.push(`fb:${to}:${why}`),
    onTrace: (e) => trace.push(e),
  };
  return {log, trace, h};
}
beforeEach(() => {
  vi.useFakeTimers();
  WebKitRec.all = [];
  WebKitRec.holder = null;
  WebKitRec.releaseMs = 700;
  resetIosSession();
});
afterEach(() => vi.useRealTimers());

describe('iPhone: nói nhiều đoạn liên tiếp', () => {
  it('năm đoạn nối nhau ngay sau khi chốt: đoạn nào cũng nghe được', () => {
    for (let k = 1; k <= 5; k++) {
      const {log, h} = recorder();
      const s = chromeProvider(win, true).start(h);
      vi.advanceTimersByTime(1500);
      last().say(`đoạn ${k}`);
      expect(log).toEqual([`f:đoạn ${k}`]);
      s.finish!();
      vi.advanceTimersByTime(700);
      expect(log).toEqual([`f:đoạn ${k}`, 'end']);
    }
  });

  it('dừng ngay (stop) rồi chạm mic lại tức thì, phiên cũ chưa nhả micro: chờ nhả rồi mới mở, vẫn nghe được', () => {
    const a = chromeProvider(win, true).start(recorder().h);
    vi.advanceTimersByTime(200);
    a.stop();
    const {log, trace, h} = recorder();
    chromeProvider(win, true).start(h);
    expect(trace).toEqual(['chờ phiên cũ']);
    vi.advanceTimersByTime(700 + IOS_SETTLE_MS + 100);
    last().say('đoạn hai');
    expect(log).toEqual(['f:đoạn hai']);
  });

  it('cách mở cũ (không chờ) thì phiên hai câm — xác nhận bộ giả lập tái hiện đúng lỗi', () => {
    const a = chromeProvider(win, false).start(recorder().h);
    a.stop();
    const {log, h} = recorder();
    chromeProvider(win, false).start(h);
    vi.advanceTimersByTime(3000);
    last().say('đoạn hai');
    expect(log).toEqual([]);
  });

  it('trình duyệt tự ngắt giữa chừng: mở lại bằng bộ mới, nghe tiếp được', () => {
    const {log, h} = recorder();
    chromeProvider(win, true).start(h);
    vi.advanceTimersByTime(1000);
    last().say('một');
    last().stop();
    vi.advanceTimersByTime(700 + IOS_SETTLE_MS + 100);
    last().say('hai');
    expect(log).toEqual(['f:một', 'f:hai']);
    expect(WebKitRec.holder).toBe(last());
  });

  it('micro bị giữ mãi: báo silent trong thời gian có hạn, có máy chủ thì tự chuyển sang', () => {
    WebKitRec.holder = new WebKitRec();
    WebKitRec.releaseMs = Infinity;
    const {log, h} = recorder();
    const srv = vi.fn(() => ({stop: vi.fn()}));
    startStt([chromeProvider(win, true), {id: 'server', start: srv}], h);
    vi.advanceTimersByTime(2 * IOS_AUDIO_MS + IOS_CLOSE_WAIT_MS + IOS_SETTLE_MS + 50);
    expect(log).toEqual(['fb:server:silent']);
    expect(srv).toHaveBeenCalledTimes(1);
  });

  it('có audiostart mà không có chữ nào: báo silent sau 8 giây; đã có chữ thì im lâu vẫn nghe tiếp', () => {
    const a = recorder();
    const s = chromeProvider(win, true).start(a.h);
    vi.advanceTimersByTime(IOS_SILENT_MS + 1);
    expect(a.log).toEqual(['e:silent']);
    s.stop();
    vi.advanceTimersByTime(1000);
    const b = recorder();
    chromeProvider(win, true).start(b.h);
    vi.advanceTimersByTime(1000);
    last().say('một');
    vi.advanceTimersByTime(60_000);
    expect(b.log).toEqual(['f:một']);
  });
});

describe('máy chủ: micro câm và nhật ký', () => {
  it('micro chỉ trả toàn số 0 thì báo silent; có tiếng thì không', async () => {
    class Ws {
      readyState = 1;
      send() {}
      close() {}
    }
    for (const [v, want] of [[0, ['e:silent']], [5, []]] as const) {
      const {log, h} = recorder();
      let emit: (p: Int16Array) => void = () => undefined;
      const s = serverProvider({base: 'https://x', WebSocketCtor: Ws as any, status: async () => ({available: true}), capture: async (cb) => ((emit = cb), {stop() {}})}).start(h);
      await vi.advanceTimersByTimeAsync(10);
      emit(new Int16Array([v, v]));
      await vi.advanceTimersByTimeAsync(MIC_SILENT_MS + 10);
      expect(log).toEqual(want);
      s.stop();
    }
  });

  it('bản kết quả kèm nhật ký khi không nghe được', () => {
    const row: BenchRow = {which: 'chrome', set: 'general', i: 1, heard: '', wer: 1, werNoTone: 1, words: 15, numbersOk: null, detail: '', firstMs: null, totalMs: 1, trace: '3 chrome:start'};
    expect(benchReport([row], {ua: '', server: ''})).toContain('nhật ký: 3 chrome:start');
    expect(benchReport([{...row, heard: 'x'}], {ua: '', server: ''})).not.toContain('nhật ký');
  });

  it('nhận ra iPhone, iPad (kể cả iPadOS tự xưng Mac), không nhầm Android/Mac', () => {
    expect(isIOS({userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) CriOS/130 Safari'})).toBe(true);
    expect(isIOS({userAgent: 'Mozilla/5.0 (Macintosh) Safari', maxTouchPoints: 5})).toBe(true);
    expect(isIOS({userAgent: 'Mozilla/5.0 (Macintosh) Safari', maxTouchPoints: 0})).toBe(false);
    expect(isIOS({userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130'})).toBe(false);
  });
});
