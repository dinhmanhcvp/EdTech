/** Câu nói tự nhiên của thầy cô, viết bằng chữ như máy chép đúng, qua trọn đường nghe → bảng. SHOW=<tệp> ghi các câu làm sai. PART=i/n chạy một phần. */
import {afterAll, beforeAll, expect, it, vi} from 'vitest';
import {preloadEngines} from '../engines/lazyEngines';
import {diff, play} from './voiceBoard.harness';
import {TALK} from './voiceTalk.cases';

beforeAll(async () => {
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 30));
  await preloadEngines();
  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance']});
});
afterAll(() => void vi.useRealTimers());

const [k, n] = (process.env.PART ?? '0/1').split('/').map(Number);
const all = Object.entries(TALK).flatMap(([group, list]) => list.map((t) => [group, ...t] as const)).filter((_, i) => i % n === k);
it.each(all.map((t) => [`${t[0]}: ${t[1].setup?.length ? `[${t[1].setup.join(' / ').slice(0, 60)}] ` : ''}${t[2]}`, t] as const))('%s', async (_name, [, ctx, say, want]) => {
  const r = await play(ctx, {text: say, alts: [], partials: [[700, say]], finalMs: 1300, endMs: 1000});
  expect(want(JSON.parse(r.after), JSON.parse(r.before)), diff(r.before, r.after)).toBe(true);
}, 30000);
