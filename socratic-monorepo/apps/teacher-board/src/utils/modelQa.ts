/**
 * HỎI ĐÁP ĐI LIỀN VỚI MÔ HÌNH ĐANG MỞ: gửi trạng thái và câu hỏi mẫu của mô hình cho AI, đổi "việc cần làm" trong câu trả lời thành thao tác thật
 * trên hình, và trả lời bằng kho câu hỏi khi chưa bật AI hoặc mất mạng.
 */
import type {BoardQaAction, BoardQaAnswer} from './boardQa';
import {liveRun, type LiveState, type ModelAct} from './liveModel';
import {narrateOn, speak} from './narrate';
import {givenOf} from './problem';
import {parseProblem} from './problem/text';
import {veilText, type Given} from './problem/veil';
import {storyOf, type Ask} from './story';
import type {StoryCmd} from './voice/modelVoice';
import {fold} from './voice/viNumber';

const clip = (s: string, n: number) => s.replace(/\s+/g, ' ').trim().slice(0, n);

export interface ModelContext {
  title: string;
  see?: string;
  happen?: string;
  controls: {key: string; label: string; kind: string; value: number | string; unit?: string; min?: number; max?: number; options?: [string, string][]}[];
  readouts: [string, string][];
  parts: {id: string; label: string; say?: string}[];
  names?: string[];
  can_run: boolean;
  asks: {q: string; hint: string; key: string}[];
}
/** `given`: mô hình dựng từ đề, chữ gửi đi chỉ giữ số đề cho */
export function modelContext(st: LiveState, given?: Given[]): ModelContext {
  const shut = (s: string) => (given ? veilText(s, given) : s);
  const story = st.stories.map(storyOf).find(Boolean);
  return {
    title: clip(shut(st.title), 120),
    ...(story ? {see: clip(story.see, 400), happen: clip(shut(st.why ?? story.happen), 500)} : {}),
    controls: st.controls.slice(0, 16).map((c) => ({key: c.key, label: clip(c.label, 60), kind: c.kind, value: c.hidden ? '?' : c.value, unit: c.unit, min: c.min, max: c.max, options: c.options?.slice(0, 24)})),
    readouts: st.readouts.slice(0, 16).map(([l, v]) => [clip(l, 60), clip(given ? veilText(v, given, true) : v, 120)]),
    parts: st.parts.slice(0, 30).map((x) => ({id: x.id, label: clip(x.label, 80), say: x.say && clip(shut(x.say), 180)})),
    ...(st.names.length ? {names: st.names.slice(0, 30)} : {}),
    can_run: st.canRun,
    asks: (story?.asks ?? []).map(({q, hint, key}) => ({q, hint, key})),
  };
}

const isModel = (a: BoardQaAction): a is Extract<BoardQaAction, {type: 'set_param' | 'highlight' | 'run'}> => a.type === 'set_param' || a.type === 'highlight' || a.type === 'run';
export const modelActs = (q: BoardQaAction[]): ModelAct[] =>
  q.filter(isModel).map((a) => (a.type === 'set_param' ? {do: 'set', key: a.key, value: a.value} : a.type === 'highlight' ? {do: 'mark', part: a.part} : {do: 'run', on: a.on}));

/** lời của phần làm nổi nối sau bộ đọc của mô hình (nó đọc số mới khi mô hình đứng yên), không cắt ngang */
export const SETTLE_MS = 1250;
export function sayAfter(acts: ModelAct[], text: string): void {
  if (text) setTimeout(() => narrateOn() && speak(text, false), acts.some((a) => a.do === 'set') ? SETTLE_MS : 0);
}
/** Giọng nói điều khiển khung câu hỏi gợi mở (StoryPanel). */
export const STORY_CMD = 'socratic-story-cmd';
export interface StoryCmdEvent {
  cmd: StoryCmd;
  tell: (t: string) => void;
}

/** Làm lần lượt trên hình; `fresh`: bỏ phần nổi cũ trước. Trả về các câu báo đã làm được gì. */
export async function showOnModel(acts: ModelAct[], fresh = true): Promise<{ok: boolean; say: string}[]> {
  if (!acts.length) return [];
  if (!fresh) return liveRun(acts);
  return (await liveRun([{do: 'clear'}, ...acts])).slice(1);
}

/** hằng số vật lí, hóa học hay viết trong lời giải: e, h, R, Nₐ, thể tích mol; điều kiện chuẩn 25 °C, 1 bar */
const KNOWN: Given[] = [...[1.6, 1.602, 6.625, 6.626, 8.31, 6.02, 24.79, 22.4].map((v): Given => ['=', v]), ...givenOf(parseProblem('25 °C và 1 bar'))];
/** Câu trả lời của AI trên mô hình dựng từ đề: số nào đề không cho thì hiện "?", kể cả khi AI tự tính ra. */
export function veilAnswer(a: BoardQaAnswer, given: Given[] | undefined): BoardQaAnswer {
  if (!given) return a;
  const g = [...given, ...KNOWN];
  // "2\pi\sqrt{…}", "2\cdot 5": hệ số trong công thức LaTeX, giữ (dấu √ là cách `veilText` nhận ra hệ số)
  const shut = (s: string) => veilText(s.replace(/(\d)\{,\}(?=\d)/g, '$1,').replace(/(\d)(?=\s*\\(?!,|;|:|!| |text|mathrm|circ|Omega|%|(?:cdot|times)\s*10\s*\^))|(?<=[{(+*/-]\d)(?=[a-zA-Z])/g, '$1√\u2060'), g).replace(/√\u2060/g, '');
  return {...a, headline: shut(a.headline), steps: a.steps.map(shut), formula_latex: shut(a.formula_latex), think: a.think && shut(a.think), clarify: shut(a.clarify), follow_ups: a.follow_ups.map(shut), highlights: a.highlights.map(shut), actions: a.actions.map((x) => ('label' in x ? {...x, label: shut(x.label)} : x))};
}

// ------------------------------------------------------------------ trả lời bằng kho câu hỏi
const STOP = new Set('la va thi co khong nao gi sao vi cua cho khi o trong tren duoi mot cac nhung bao nhieu the nay do ta em hay neu den tu ra vao duoc voi hinh mo'.split(' '));
const words = (s: string) => new Set(fold(s).split(/[^a-z0-9']+/).filter((w) => w.length > 1 && !STOP.has(w)));
/** Câu trong kho gần câu hỏi nhất; null khi không đủ giống (thà nói chưa trả lời được còn hơn trả lời câu khác). */
export function matchAsk(question: string, asks: Ask[]): Ask | null {
  const same = asks.find((a) => fold(a.q) === fold(question.trim()));
  if (same) return same;
  const q = words(question);
  if (!q.size) return null;
  const score = (a: Ask) => {
    const w = words(a.q);
    const hit = [...q].filter((x) => w.has(x)).length;
    return hit >= 2 ? hit / Math.min(q.size, w.size) : 0;
  };
  const best = asks.map((a) => [score(a), a] as const).sort((x, y) => y[0] - x[0])[0];
  return best && best[0] >= 0.6 ? best[1] : null;
}
export function answerFromStory(question: string, st: LiveState | null): BoardQaAnswer | null {
  const story = st?.stories.map(storyOf).find(Boolean);
  const a = story && matchAsk(question, story.asks);
  if (!a) return null;
  const label = (x: ModelAct) => (x.do === 'mark' ? st!.parts.find((z) => z.id === x.part)?.label ?? x.part : x.do === 'set' ? st!.controls.find((c) => c.key === x.key)?.label ?? x.key : '');
  const actions = a.show.flatMap((x): BoardQaAction[] =>
    x.do === 'set' ? [{type: 'set_param', key: x.key, value: x.value, label: label(x)}] : x.do === 'mark' ? [{type: 'highlight', part: x.part, label: label(x)}] : x.do === 'run' ? [{type: 'run', on: x.on, label: 'Chạy mô hình'}] : []);
  return {headline: a.key, steps: [], formula_latex: '', highlights: [], follow_ups: story!.asks.filter((x) => x !== a).slice(0, 2).map((x) => x.q), actions, clarify: '', used: ['Kho câu hỏi của mô hình'], think: a.hint};
}
