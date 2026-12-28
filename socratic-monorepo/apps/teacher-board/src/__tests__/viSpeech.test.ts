import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {onViMissing, sayVi, setViRate, speechPieces, stopVi} from '@socratic/types';
import {holdSpeech, setNarrate, speak} from '../utils/narrate';

/** Lỗi 28/12/2026: Chrome trên Windows chỉ có giọng Anh, lời tiếng Việt bị đọc bằng giọng nước ngoài. */
const EN = {lang: 'en-US', name: 'Microsoft David'};
const VI = {lang: 'vi-VN', name: 'Microsoft An'};
const local: {text: string; rate?: number; voice?: {lang: string}}[] = [];
let audio: {playbackRate: number} | null = null;
const played: number[] = [];
let asked: string[] = [];
let hang = false;
let missing = false;
let off = () => {};
const voices = (list: unknown[]) => vi.stubGlobal('speechSynthesis', {getVoices: () => list, speak: (u: {text: string}) => local.push(u), cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {}});
const server = (ok: boolean) => vi.stubGlobal('fetch', vi.fn(async (_: string, o: {body: string}) => (asked.push(JSON.parse(o.body).text), {ok, blob: async () => new Blob(['mp3'])})));
beforeEach(() => {
  local.length = played.length = 0;
  asked = [];
  hang = false;
  audio = null;
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  vi.stubGlobal('Audio', class {
    onended?: () => void;
    pause() {}
    playbackRate = 1;
    async play() {
      audio = this;
      played.push(1);
      if (!hang) setTimeout(() => this.onended?.(), 0);
    }
  });
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = () => {};
  off = onViMissing((m) => (missing = m));
});
afterEach(() => {
  holdSpeech(false);
  setNarrate(false);
  stopVi();
  off();
  vi.unstubAllGlobals();
});

describe('đọc to luôn bằng giọng Việt', () => {
  it('máy chỉ có giọng Anh: không dùng giọng Anh, lấy giọng Việt qua máy chủ, đọc đủ theo thứ tự', async () => {
    voices([EN]);
    server(true);
    sayVi('Câu một. Câu hai. Câu ba.', 'http://may-chu', true);
    await vi.waitFor(() => expect(played).toHaveLength(2));
    expect(asked).toEqual(['Câu một.', 'Câu hai. Câu ba.']);
    expect(local).toEqual([]);
    expect(missing).toBe(false);
  });
  it('máy có giọng Việt: dùng giọng đó, không gọi máy chủ', () => {
    voices([EN, VI]);
    server(true);
    sayVi('Vật nặng.', '', true);
    expect(local[0].voice?.lang).toBe('vi-VN');
    expect(asked).toEqual([]);
  });
  it('máy chủ cũng không đọc được: im và báo, không rơi về giọng Anh', async () => {
    voices([EN]);
    server(false);
    sayVi('Vật nặng.', '', true);
    await vi.waitFor(() => expect(missing).toBe(true));
    expect(local).toEqual([]);
    expect(played).toEqual([]);
  });
  it('lời mới cắt lời cũ đang đọc dở', async () => {
    voices([EN]);
    server(true);
    hang = true;
    sayVi('Lời cũ.', '', true);
    await vi.waitFor(() => expect(played).toHaveLength(1));
    sayVi('Lời mới.', '', true);
    await vi.waitFor(() => expect(played).toHaveLength(2));
    expect(asked).toEqual(['Lời cũ.', 'Lời mới.']);
  });
  it('tốc độ: mặc định nhanh hơn giọng gốc, đổi thì đoạn đang phát đổi ngay và được nhớ', async () => {
    voices([EN]);
    server(true);
    hang = true;
    sayVi('Vật nặng.', '', true);
    await vi.waitFor(() => expect(audio?.playbackRate).toBe(1.25));
    setViRate(1.5);
    expect(audio!.playbackRate).toBe(1.5);
    expect(localStorage.getItem('socratic.narrate.rate')).toBe('1.5');
    voices([VI]);
    sayVi('Vật nhẹ.', '', true);
    expect(local[0].rate).toBe(1.5);
    setViRate(1.25);
  });
  it('đang nghe thầy cô nói thì chưa đọc; nói xong chỉ đọc lời mới nhất', () => {
    voices([VI]);
    holdSpeech(true);
    speak('Lời một.', true);
    speak('Lời hai.', true);
    expect(local).toEqual([]);
    holdSpeech(false);
    expect(local.map((u) => u.text)).toEqual(['Lời hai.']);
  });
  it('chia đoạn: không đoạn nào quá giới hạn, không mất chữ', () => {
    const long = `${'vật nặng kéo dây chùng xuống, '.repeat(20)}hết. Câu sau. ${'a'.repeat(400)}`;
    const parts = speechPieces(long);
    expect(Math.max(...parts.map((s) => s.length))).toBeLessThanOrEqual(180);
    expect(parts.join('').replace(/\s/g, '')).toBe(long.replace(/\s/g, ''));
  });
});
