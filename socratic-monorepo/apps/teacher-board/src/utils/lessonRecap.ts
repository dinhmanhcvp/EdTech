/**
 * Tổng kết cuối tiết: dàn bài (utils/microLesson.ts) + toàn bộ bản viết tay của tiết + các phần thầy cô khoanh trọng tâm kèm kiến thức đi cùng.
 * Kiến thức lấy từ kho lời mô tả của mô hình ứng với phần đó (utils/story), không bịa: phần nào không ứng với mô hình nào thì chỉ có bản viết của thầy cô.
 */
import type {LessonFocus} from '@socratic/types';
import {buildMicroLesson, fmtClock, templateLabel, type LessonSection, type MicroLesson} from './microLesson';
import {boardScenes, inkPic, readBoards, type BoardRead} from './lessonBoard';
import type {FocusItem} from './lessonFocus';
import type {BoardJournalData} from './vectorJournal';
import {recognizeWithAi} from './inkConvert';
import {PRESETS, makePresetBlueprint, matchPresetId} from './presets';
import {ADVANCED_TEMPLATES} from './advancedStemModels';
import {LEGACY_BLUEPRINTS} from './legacyBlueprints';
import {storyOf} from './story';
import {KINDS} from './drawn';
import {routeLocally} from './localRouter';
import {bankOf} from './quizBank';

const own = <T,>(o: Record<string, T>, k: string): T | undefined => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export const modelName = (id: string): string => own(PRESETS, id)?.title ?? own(ADVANCED_TEMPLATES as Record<string, {title: string}>, id)?.title ?? own(KINDS, id.replace(/^DRAWN_/, '').toLowerCase())?.title.replace(/ vừa vẽ$/, '') ?? templateLabel(id);
const formulaOf = (id: string): string => (own(PRESETS, id) ? makePresetBlueprint(id) : own(LEGACY_BLUEPRINTS as Record<string, (raw: string) => {recognizedLatex: string}>, id)?.(''))?.recognizedLatex ?? '';

/** hình vẽ tay mượn mô hình có sẵn (vật rơi, hai vật va chạm…) thì lời mô tả và câu hỏi cũng là của mô hình ấy */
const source = (id: string): string => (bankOf(id) ? id : own(KINDS, id.replace(/^DRAWN_/, '').toLowerCase())?.as ?? id);

export function focusNote(f: FocusItem): LessonFocus {
  const story = f.sim ? storyOf(source(f.sim)) : null;
  const first = f.text.split('\n').map((l) => l.trim()).find(Boolean) ?? '';
  // công thức thầy cô viết đứng trước công thức của mô hình; dòng chữ đã đủ đọc thì không lặp lại
  const formula = first && /\\(?!text\b|[,;: ])/.test(f.latex) ? f.latex : f.sim ? formulaOf(f.sim) : '';
  return {
    id: clip(f.id, 80), t: Math.max(0, Math.round(f.t)),
    title: clip(first || (f.latex ? `$${f.latex}$` : '') || (f.sim ? modelName(f.sim) : `Phần khoanh lúc ${fmtClock(f.t)}`), 200),
    text: clip(f.text, 600), latex: clip(f.latex, 400), ink: inkPic(f.ink),
    ...(f.sim ? {model: clip(modelName(f.sim), 160)} : {}),
    // nhiều mô hình ghi tên bài vào chỗ công thức: chỉ lấy khi đúng là công thức
    ...(/[=\\]/.test(formula) && !/^\\text\{[^{}]*\}$/.test(formula.trim()) ? {formula: clip(formula, 400)} : {}),
    points: story ? [story.happen, story.feel].filter(Boolean).map((s) => clip(s, 500)) : [],
  };
}

/** Dàn bài đầy đủ của tiết. null khi bảng thật sự trống. */
export function fullLesson(data: BoardJournalData, focus: FocusItem[], boards: BoardRead[]): MicroLesson | null {
  const base = buildMicroLesson(data);
  if (!base && !boards.length && !focus.length) return null;
  const notes = focus.map(focusNote);
  const fromInk = boards.map((b): LessonSection => {
    const at = b.lines.map((l) => ({...l, text: l.text.trim()})).filter((l) => l.text || l.latex);
    return {
      title: clip(at[0]?.text || (at[0]?.latex ? `$${at[0].latex}$` : `Bảng viết lúc ${fmtClock(b.t)}`), 160),
      start: b.t,
      moments: at.slice(0, 40).map((l) => {
        const math = /[=^_\\]|\d\s*[+\-*/]/.test(l.latex) && !/^\\text\{[^{}]*\}$/.test(l.latex.trim());
        return {t: b.t, kind: 'formula' as const, label: clip(l.text || l.latex, 200), ...(math ? {detail: clip(l.latex, 400)} : {plain: true})};
      }),
    };
  });
  const sections = [...(base?.sections ?? []), ...fromInk].sort((a, b) => a.start - b.start);
  if (!sections.length) sections.push({title: 'Phần trọng tâm', start: notes[0].t, moments: []});
  return {
    title: data.header.title?.trim() || sections[0].title,
    subject: data.header.subject,
    durationMs: data.header.durationMs,
    sections,
    stats: base?.stats ?? {formulas: 0, figures: 0, sims: 0, strokes: data.events.filter((e) => e.type === 'STROKE_START').length},
    ...(notes.length ? {focus: notes} : {}),
    ...(boards.length ? {boards: boards.map(({t, ink}) => ({t, ink}))} : {}),
  };
}

/** tên bài thường ghi đầu bảng mà bộ định tuyến công thức không nhận */
const HEADINGS: [RegExp, string][] = [
  [/con lắc đơn/, 'PHYS_PENDULUM'], [/ném (?:ngang|xiên)|chuyển động ném/, 'PHYS_PROJECTILE'], [/lực ma sát|mặt phẳng nghiêng/, 'PHYS_INCLINED'],
  [/giao thoa sóng|giao thoa của hai sóng/, 'PHYS_RIPPLE_TANK'], [/(?<!\p{L})rlc(?!\p{L})|dòng điện xoay chiều/u, 'PHYS_RLC_PHASOR'], [/khí lí tưởng|khí lý tưởng/, 'PHYS_GAS_STATE_PV'],
  [/chuẩn độ/, 'CHEM_EQUILIBRIUM_TITRATION'], [/cân bằng hóa học|cân bằng hoá học/, 'CHEM_EQUILIBRIUM_GENERAL'], [/tốc độ phản ứng/, 'CHEM_REACTION_LAB'],
  [/quang hợp/, 'BIO_PHOTOSYNTHESIS'], [/hai cặp (?:tính trạng|gene?)/, 'BIO_PUNNETT_SQUARE'], [/chu kì tim|chu kỳ tim/, 'BIO_HEART_CYCLE'],
  [/(?:hàm số|phương trình) bậc hai/, 'MATH_QUADRATIC'], [/tích phân|nguyên hàm/, 'MATH_INTEGRAL_AREA'],
];
/** chữ hoặc công thức thầy cô viết → mô hình của đúng bài đó; tra tại máy, không gọi AI */
const modelFor = (text: string): string | undefined => {
  const t = text.trim().toLowerCase();
  if (!t) return undefined;
  const id = HEADINGS.find(([re]) => re.test(t))?.[1] ?? routeLocally(text)?.templateId ?? matchPresetId(text);
  // "x = 2" là một dòng tính, không phải bài đồ thị
  return id && bankOf(id) && (id !== 'MATH_GRAPH' || /đồ thị|hàm số/.test(t)) ? id : undefined;
};
/** Các mô hình của tiết: mô hình của phần trọng tâm, rồi mô hình đã mở, rồi mô hình ứng với những dòng đã viết trên bảng. */
export function lessonModels(data: BoardJournalData, focus: FocusItem[], lesson?: MicroLesson | null): {sim: string; focusId?: string}[] {
  const out: {sim: string; focusId?: string}[] = [];
  const add = (id: string | undefined, focusId?: string) => {
    if (!id) return;
    const sim = source(id);
    if (!out.some((q) => q.sim === sim)) out.push({sim, ...(focusId ? {focusId} : {})});
  };
  focus.forEach((f) => add(f.sim ?? modelFor(f.text) ?? modelFor(f.latex), f.id));
  data.events.forEach((e) => e.type === 'SPAWN_SIM' && add(e.template));
  const written = (lesson?.sections ?? []).flatMap((s) => [s.title, ...s.moments.filter((m) => m.kind === 'formula').flatMap((m) => [m.label, m.detail ?? ''])]);
  for (const line of written) if (out.length < 8) add(modelFor(line));
  return out;
}

/** Đọc cả tiết: nhanh trước (không chữ viết tay), rồi bản đầy đủ khi AI đọc xong. */
export async function readLesson(data: BoardJournalData, focus: FocusItem[], read: Parameters<typeof readBoards>[1] = recognizeWithAi): Promise<MicroLesson | null> {
  const loops = new Set(focus.map((f) => f.id));
  return fullLesson(data, focus, await readBoards(boardScenes(data, loops), read));
}
