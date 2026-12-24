import {describe, expect, it, vi} from 'vitest';
import {ClassroomSnapshotSchema} from '@socratic/types';
import {boardScenes, inkPic, readBoards} from '../utils/lessonBoard';
import {focusNote, fullLesson, lessonModels, modelName} from '../utils/lessonRecap';
import {DRAWN_IDS} from '../utils/drawn';
import {PREDICT, lessonQuiz, predictions, prepareRecap, quizSeconds} from '../utils/lessonQuiz';
import {buildClassroomSnapshot} from '../utils/classroomSnapshot';
import {lessonToMarkdown} from '../utils/microLesson';
import {diffStrokesToEvents} from '../utils/journalDiff';
import {eraseInZone} from '../utils/eraser';
import {PRESETS} from '../utils/presets';
import {bankOf} from '../utils/quizBank';
import type {FocusItem} from '../utils/lessonFocus';
import type {Stroke} from '../utils/lassoGeometry';
import type {BoardJournalData, BoardJournalEvent} from '../utils/vectorJournal';

const line = (id: string, x: number, y: number): Stroke => ({id, color: '#111', width: 3, points: Array.from({length: 12}, (_, i) => ({x: x + i * 5, y: y + (i % 2) * 6}))});
/** viết và lau như thật: mỗi bước là trạng thái bảng tại một thời điểm (giây) */
const record = (steps: [number, Stroke[]][], extra: BoardJournalEvent[] = []): BoardJournalData => {
  const events: BoardJournalEvent[] = [];
  let prev: Stroke[] = [];
  for (const [s, next] of steps) {
    events.push(...(diffStrokesToEvents(prev, next, s * 1000 - 400, s * 1000) as BoardJournalEvent[]));
    prev = next;
  }
  events.push(...extra);
  events.sort((a, b) => a.t - b.t);
  return {header: {version: '1', createdAt: 0, durationMs: 60_000 * 40, eventCount: events.length}, events};
};
const block = (tag: string, y: number) => Array.from({length: 6}, (_, i) => line(`${tag}${i}`, 100 + i * 80, y));

describe('giữ toàn bộ nội dung viết trong tiết', () => {
  it('lau sạch rồi viết tiếp: hai lượt bảng; nét viết nhầm xóa ngay không tính', () => {
    const [a, b] = [block('a', 100), block('b', 100)];
    const slip = line('slip', 700, 300);
    const q = boardScenes(record([[10, a], [20, [...a, slip]], [24, a], [600, []], [620, b]]));
    expect(q.map((s) => s.strokes.map((x) => x.id))).toEqual([a.map((s) => s.id), b.map((s) => s.id)]);
  });

  it('khăn lau dần từng khúc: nét gốc còn nguyên trong bản lưu', () => {
    const a = block('a', 100);
    const steps: [number, Stroke[]][] = [[10, a]];
    let cur = a;
    for (let x = 90; x < 640; x += 40) {
      cur = eraseInZone(cur, {x0: x - 40, x1: x + 20, y0: 60, y1: 160}, false);
      steps.push([600 + x / 100, cur]);
    }
    const b = block('b', 100);
    const q = boardScenes(record([...steps, [640, [...cur, ...b]]]));
    expect(q).toHaveLength(2);
    expect(q[0].strokes.map((s) => s.points.length)).toEqual(a.map((s) => s.points.length));
    expect(q[1].strokes).toHaveLength(6);
  });

  it('lau nửa bảng viết đè lên: phần cũ còn ở lượt trước; sửa một chữ thì vẫn một lượt', () => {
    const [a, c, b] = [block('a', 100), block('c', 400), block('b', 100)];
    expect(boardScenes(record([[10, a], [40, [...a, ...c]], [600, c], [610, [...c, ...b]]])).map((s) => s.strokes.length)).toEqual([12, 6]);
    const fix = line('fix', 100, 100);
    expect(boardScenes(record([[10, a], [40, a.slice(1)], [45, [...a.slice(1), fix]]])).map((s) => s.strokes.map((x) => x.id))).toEqual([['a1', 'a2', 'a3', 'a4', 'a5', 'fix']]);
  });

  it('thu gọn nét giữ hình dạng, đọc chữ hỏng thì vẫn còn ảnh nét', async () => {
    const pic = inkPic(block('a', 100));
    expect(pic.p).toHaveLength(6);
    expect(Math.max(...pic.p.flatMap((p) => p.filter((_, i) => i % 2 === 0)))).toBeLessThanOrEqual(pic.w);
    const q = await readBoards([{t: 0, strokes: block('a', 100)}, {t: 9, strokes: block('b', 100)}], async () => { throw new Error('hết hạn mức'); });
    expect(q.map((b) => [b.lines.length, b.ink.p.length])).toEqual([[0, 6], [0, 6]]);
  });
});

const FOCUS: FocusItem[] = [
  {id: 'loop-1', t: 65_000, text: 'Chu kì con lắc đơn', latex: 'T = 2\\pi\\sqrt{\\frac{l}{g}}', sim: 'PHYS_FREE_FALL', ink: block('a', 100)},
  {id: 'loop-2', t: 125_000, text: '', latex: '', ink: block('b', 100)},
];
const DATA = record([[10, block('a', 100)], [40, block('a', 100).slice(0, 5)]], [{t: 30_000, type: 'SPAWN_SIM', id: 's', template: 'PHYS_NEWTON_LAWS', x: 0, y: 0, scale: 1}]);

describe('tổng kết: trọng tâm đứng đầu, kèm kiến thức', () => {
  const lesson = fullLesson(DATA, FOCUS, [{t: 9600, ink: inkPic(block('a', 100)), lines: [{text: 'Bài 3: Con lắc đơn', latex: '\\text{Bài 3: Con lắc đơn}'}, {text: 'T = 2π√(l/g)', latex: 'T = 2\\pi\\sqrt{l/g}'}]}])!;

  it('chữ viết tay AI đọc được vào dàn bài; phần trọng tâm có mô hình thì kèm hiện tượng, không đọc được thì giữ nét tay', () => {
    expect(lesson.title).toBe('Bài 3: Con lắc đơn');
    expect(lesson.sections.map((s) => s.title)).toEqual(['Bài 3: Con lắc đơn', expect.stringMatching(/newton/i)]);
    const [a, b] = lesson.focus!;
    expect(a).toMatchObject({title: 'Chu kì con lắc đơn', model: PRESETS.PHYS_FREE_FALL?.title ?? a.model});
    expect(a.points.length).toBeGreaterThan(0);
    expect(b).toMatchObject({title: 'Phần khoanh lúc 2:05', points: []});
    expect(b.ink.p).toHaveLength(6);
    const md = lessonToMarkdown(lesson);
    expect(md.indexOf('★ Trọng tâm')).toBeLessThan(md.indexOf('## 1.'));
    expect(focusNote({...FOCUS[0], sim: 'KHONG_CO'}).points).toEqual([]);
    expect(a.formula).toBe(FOCUS[0].latex);
    expect(focusNote({...FOCUS[1], text: 'T = 2 s', latex: 'T = 2\\,s'}).formula).toBeUndefined();
    // mô hình vẽ tay cũng phải có tên tiếng Việt
    expect(DRAWN_IDS.map(modelName).filter((n) => /drawn/i.test(n) || / vừa vẽ$/.test(n))).toEqual([]);
  });

  it('gói gửi học sinh đúng hợp đồng chung', () => {
    const quiz = lessonQuiz(lesson.focus!, lessonModels(DATA, FOCUS));
    const snap = buildClassroomSnapshot({...lesson, quiz}, null);
    const ok = ClassroomSnapshotSchema.safeParse(snap);
    expect(ok.success ? [] : ok.error.issues).toEqual([]);
    expect(snap.focus).toHaveLength(2);
    expect(snap.quiz!.questions.length).toBeGreaterThan(3);
    expect(snap.keyPoints![0]).toBe('Chu kì con lắc đơn');
  });
});

describe('bài kiểm tra 5 đến 10 phút', () => {
  const focus = FOCUS.map(focusNote);
  const models = lessonModels(DATA, FOCUS);

  it('phần trọng tâm nào cũng có câu, đứng trước; tổng thời gian trong 5 đến 10 phút', () => {
    const quiz = lessonQuiz(focus, models)!;
    expect(models).toEqual([{sim: 'PHYS_FREE_FALL', focusId: 'loop-1'}, {sim: 'PHYS_NEWTON_LAWS'}]);
    expect(quiz.questions.slice(0, 2).map((q) => q.focusId)).toEqual(['loop-1', 'loop-2']);
    expect(quizSeconds(quiz.questions)).toBeGreaterThanOrEqual(300);
    expect(quizSeconds(quiz.questions)).toBeLessThanOrEqual(600);
    expect(lessonQuiz([], [])).toBeNull();
  });

  it('câu dự đoán của mọi mô hình: đáp án nằm trong phương án, gợi ý là câu hỏi, không lộ đáp án, không hỏi vòng tròn', () => {
    const bad: string[] = [];
    // cặp nào đã duyệt cũng phải tính ra được đáp án: đổi tên số đo trong mô hình là test báo ngay
    for (const [id, pairs] of Object.entries(PREDICT)) if (predictions(id).length !== pairs.length) bad.push(`${id}: ${predictions(id).length}/${pairs.length}`);
    for (const id of Object.keys(PRESETS))
      for (const q of predictions(id)) {
        if (!q.options[q.answer] || !q.hint.includes('?') || q.hint.includes(q.key) || /undefined|NaN|\$\{/.test(q.q + q.key) || q.q.length > 500) bad.push(`${id}: ${q.q}`);
      }
    expect(bad).toEqual([]);
    const ans = (id: string, i: number) => predictions(id)[i].options[predictions(id)[i].answer];
    expect([ans('PHYS_FREE_FALL', 0), ans('PHYS_RELATIVE_VELOCITY', 0), ans('PHYS_SHM', 1), ans('PHYS_DC_CIRCUIT', 1), ans('PHYS_YOUNG_INTERFERENCE', 1), ans('PHYS_CIRCULAR_MOTION', 1)]).toEqual(['PHYS_FREE_FALL', 'PHYS_RELATIVE_VELOCITY', 'PHYS_SHM', 'PHYS_DC_CIRCUIT', 'PHYS_YOUNG_INTERFERENCE', 'PHYS_CIRCULAR_MOTION'].map((id, k) => {
      const i = [0, 0, 1, 1, 1, 1][k];
      const up = ['Tăng', 'Không đổi', 'Giảm', 'Tăng', 'Tăng', 'Giảm'][k];
      return predictions(id)[i].q.includes('nếu giảm') && up !== 'Không đổi' ? (up === 'Tăng' ? 'Giảm' : 'Tăng') : up;
    }));
    const all = Object.keys(PREDICT).flatMap((id) => predictions(id));
    expect(all.filter((q) => q.options[q.answer] === 'Tăng').length).toBeLessThan(0.6 * all.length);
  });

  it('kết thúc tiết: đề lấy từ ngân hàng, không gọi mạng; đọc chữ hỏng vẫn có đề; mô hình đang mượn thì lấy câu của mô hình gốc', async () => {
    const net = vi.spyOn(globalThis, 'fetch');
    const lesson = (await prepareRecap(DATA, FOCUS, {read: async () => { throw new Error('hết hạn mức'); }}))!;
    expect(net).not.toHaveBeenCalled();
    net.mockRestore();
    expect(lesson.quiz!.questions[0]).toMatchObject({focusId: 'loop-1', q: bankOf('PHYS_FREE_FALL')!.deep.q});
    expect(lesson.quiz!.questions.map((q) => q.kind)).toContain('tf');
    expect(new Set(lesson.quiz!.questions.map((q) => q.id)).size).toBe(lesson.quiz!.questions.length);
    expect(lessonModels(DATA, [{...FOCUS[0], sim: 'DRAWN_FALL'}])[0]).toEqual({sim: 'PHYS_FREE_FALL', focusId: 'loop-1'});
    expect(focusNote({...FOCUS[0], sim: 'DRAWN_FALL'}).points.length).toBeGreaterThan(0);
    expect(focusNote({...FOCUS[0], sim: 'CHEM_GALVANIC_DANIELL'}).points.length).toBeGreaterThan(0);
  });
});
