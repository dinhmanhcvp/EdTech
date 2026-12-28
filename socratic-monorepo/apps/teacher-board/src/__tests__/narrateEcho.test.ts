import {afterEach, expect, it, vi} from 'vitest';
import {holdSpeech, speak, speakingText} from '../utils/narrate';

afterEach(() => vi.useRealTimers());
it('biết máy đang đọc câu gì, đọc xong độ 2 giây thì quên', () => {
  vi.useFakeTimers();
  expect(speakingText()).toBe('');
  speak('Lực đẩy tăng, vật nổi lên', true);
  expect(speakingText()).toContain('vật nổi lên');
  vi.advanceTimersByTime(1500);
  speak('Vật đứng yên');
  expect(speakingText()).toMatch(/nổi lên.*đứng yên/);
  holdSpeech(true);
  vi.advanceTimersByTime(2100);
  expect(speakingText()).toBe('');
  speak('Lời đến lúc đang nói vào micro');
  expect(speakingText()).toBe('');
  holdSpeech(false);
  expect(speakingText()).toContain('Lời đến lúc');
  vi.advanceTimersByTime(20000);
  expect(speakingText()).toBe('');
});
