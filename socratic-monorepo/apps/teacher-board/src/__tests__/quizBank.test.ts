import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {ClassQuizSchema} from '@socratic/types';
import {BANK, bankOf} from '../utils/quizBank';
import {lessonQuiz} from '../utils/lessonQuiz';
import {trialBlueprint, trialOf} from '../utils/trialModel';
import {lessonModels, modelName} from '../utils/lessonRecap';
import {ADVANCED_TEMPLATES} from '../utils/advancedStemModels';
import {DRAWN_IDS, KINDS} from '../utils/drawn';
import {LEGACY_BLUEPRINTS} from '../utils/legacyBlueprints';
import {PRESETS, isLabTemplate} from '../utils/presets';
import {STORIES} from '../utils/story';

const files = (dir: string): string[] => readdirSync(dir, {withFileTypes: true}).flatMap((f) => (f.name === '__tests__' ? [] : f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [join(dir, f.name)] : []));
/** mọi mã mẫu mà mã nguồn của bảng có thể mở ra */
const opened = files(join(__dirname, '..')).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/templateId: '((?:MATH|PHYS|CHEM|BIO|GEO)_\w+)'/g)].map((m) => m[1]));
const entries = [...new Set(Object.values(BANK))];
const nameOf = (e: unknown) => Object.keys(BANK).find((k) => BANK[k] === e)!;

describe('ngân hàng câu hỏi của mô hình trực quan', () => {
  it('mô hình nào mở được trên bảng cũng có câu hỏi: preset, bộ dựng riêng, hình vẽ tay', () => {
    const presets = Object.entries(PRESETS).filter(([id, d]) => !(d as {userModel?: unknown}).userModel && !isLabTemplate(id)).map(([id]) => id);
    const ids = [...presets, ...Object.keys(STORIES), ...Object.keys(LEGACY_BLUEPRINTS), ...Object.keys(ADVANCED_TEMPLATES), ...opened.filter((id) => !isLabTemplate(id))];
    expect([...new Set(ids)].filter((id) => !bankOf(id))).toEqual([]);
    expect([...new Set(opened)].map(modelName).filter((n) => /^(Toán|Vật lí|Hóa học|Sinh học|Hình học): [a-z]/.test(n))).toEqual([]);
    expect(DRAWN_IDS.filter((id) => !bankOf(id) && !bankOf(KINDS[id.slice(6).toLowerCase()].as ?? ''))).toEqual([]);
  });

  it('mỗi mô hình đủ bộ: chủ đề chương trình, bốn ý có cả đúng lẫn sai, câu phản biện, câu sâu', () => {
    const bad: string[] = [];
    for (const e of entries) {
      const id = nameOf(e);
      if (!/(Toán|Vật lí|Hóa học|Sinh học|Khoa học tự nhiên|Địa lí) \d+/.test(e.topic) || !e.topic.includes('·')) bad.push(`${id}: chủ đề "${e.topic}"`);
      const right = e.tf.items.filter((x) => x.right).length;
      if (e.tf.items.length !== 4 || right < 1 || right > 3 || !e.tf.q || !e.tf.hint || e.tf.items.some((x) => !x.text || x.why.length < 5)) bad.push(`${id}: đúng/sai`);
      for (const [name, c, n] of [['phản biện', e.critical, 3], ['sâu', e.deep, 4]] as const) {
        if (c.options.length !== n || new Set(c.options.map((o) => o.toLowerCase())).size !== n) bad.push(`${id}: ${name}, phương án`);
        if (!c.q || !c.hint || c.key.length < 15) bad.push(`${id}: ${name}, thiếu phần`);
        if (c.steps.length !== 3 || c.steps.some((s) => s.length < 15 || s.length > 300)) bad.push(`${id}: ${name}, cần ba bước dẫn dắt`);
        // đáp án một hai chữ có thể trùng tình cờ với chữ trong câu gợi mở
        if (c.options[0].length > 4 && [c.hint, ...c.steps, ...e.theory].some((s) => s.toLowerCase().includes(c.options[0].toLowerCase()))) bad.push(`${id}: ${name}, phần giúp lộ đáp án`);
      }
      if (e.theory.length < 2 || e.theory.some((s) => s.length > 400)) bad.push(`${id}: lý thuyết`);
      if (/undefined|\$\{|GeoGebra|PhET|Desmos/i.test(JSON.stringify(e))) bad.push(`${id}: chữ lạ`);
    }
    expect(bad).toEqual([]);
  });

  it('đơn vị và phép tính viết bằng kí hiệu, không viết thành chữ', () => {
    const spelled = /\d\s*(?:mét|ki-?lô|xăng|giây bình phương|niu-?tơn|vôn|ampe|ôm|oát|jun|héc|lít|độ C|phần trăm)(?!\p{L})|g = 10(?! m\/s²)(?![\d,.])|căn (?:bậc hai )?của \d|\d mũ (?:âm )?\d|mét trên giây/iu;
    expect(files(join(__dirname, '../utils/quizBank')).flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => (spelled.test(l) ? [`${f.split(/[\\/]/).pop()}:${i + 1} ${spelled.exec(l)![0]}`] : [])))).toEqual([]);
  });

  it('câu nào cũng kèm mô hình 2D mở được, trừ vài hình chưa có mô hình cùng kiến thức', () => {
    const ids = [...new Set([...Object.keys(PRESETS), ...Object.keys(STORIES), ...Object.keys(LEGACY_BLUEPRINTS), ...Object.keys(ADVANCED_TEMPLATES), ...opened, ...DRAWN_IDS])].filter((id) => !/^(ENGINE_|USER_)/.test(id) && bankOf(id));
    const none = ids.filter((id) => !trialOf(id)).sort();
    expect(none).toEqual(['CHEM_HALOGEN_LAB', 'CHEM_VIRTUAL_TESTTUBE', 'DRAWN_MIRROR', 'DRAWN_PATH', 'DRAWN_REFRACTION']);
    expect(ids.map(trialOf).filter((t) => t && trialBlueprint(t)?.templateId !== t)).toEqual([]);
    const q = lessonQuiz([], [{sim: 'DRAWN_LEVER'}])!.questions[0];
    expect(q.sim).toBe('PHYS_MOMENT_LEVER');
  });

  it('không đoán mò được: ý đúng và ý sai cân nhau, phương án đúng không hay dài nhất', () => {
    const items = entries.flatMap((e) => e.tf.items);
    expect(Math.abs(items.filter((x) => x.right).length / items.length - 0.5)).toBeLessThan(0.05);
    const cs = entries.flatMap((e) => [e.critical, e.deep]);
    expect(cs.filter((c) => c.options.slice(1).every((o) => o.length < c.options[0].length)).length / cs.length).toBeLessThan(0.4);
    expect(entries.length).toBeGreaterThan(200);
  });

  it('đề dựng ra từ mô hình nào cũng đúng hợp đồng, 5 đến 10 phút; trọng tâm hỏi câu sâu trước; xáo vẫn trỏ đúng đáp án', () => {
    const at = {right: [] as number[], masks: new Set<number>()};
    for (const e of entries) {
      const sim = nameOf(e);
      for (const focusId of ['loop', undefined]) {
        const quiz = lessonQuiz([], [{sim, ...(focusId ? {focusId} : {})}], 7)!;
        const ok = ClassQuizSchema.safeParse(quiz);
        expect(ok.success ? [] : [sim, ok.error.issues]).toEqual([]);
        const first = quiz.questions[0];
        expect(first.q, sim).toBe(focusId ? e.deep.q : e.critical.q);
        expect(first.options[first.answer], sim).toBe((focusId ? e.deep : e.critical).options[0]);
        expect(quiz.questions.some((q) => q.q === e.deep.q), sim).toBe(!!focusId);
        const tf = quiz.questions.find((q) => q.kind === 'tf')!;
        tf.options.forEach((o, i) => {
          const x = e.tf.items.find((y) => y.text === o)!;
          expect([(tf.answer >> i) & 1, tf.whys![i]], sim).toEqual([x.right ? 1 : 0, x.why]);
        });
        at.right.push(first.answer);
        at.masks.add(tf.answer);
      }
    }
    // xáo thật: không phương án nào chiếm quá nửa, câu đúng/sai có nhiều kiểu xếp
    expect(Math.max(...[0, 1, 2, 3].map((k) => at.right.filter((x) => x === k).length)) / at.right.length).toBeLessThan(0.45);
    expect(at.masks.size).toBeGreaterThan(5);
    const [a, b, c] = [1, 1, 2].map((seed) => JSON.stringify(lessonQuiz([], [{sim: 'PHYS_FREE_FALL'}, {sim: 'PHYS_SHM'}], seed)));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it('tiết chỉ viết bảng, không mở mô hình: tìm mô hình ứng với chữ đã viết, tại máy', () => {
    const data = {header: {version: '1' as const, createdAt: 0, durationMs: 1, eventCount: 0}, events: []};
    const wrote = (...labels: string[]) => lessonModels(data, [], {title: '', durationMs: 1, stats: {formulas: 0, figures: 0, sims: 0, strokes: 0}, sections: labels.map((l) => ({title: l, start: 0, moments: []}))}).map((m) => m.sim);
    expect(wrote('i = \\frac{\\lambda D}{a}')).toEqual(['PHYS_YOUNG_INTERFERENCE']);
    expect(wrote('Bài 3: Con lắc đơn', 'Quang hợp ở thực vật', 'Nguyên phân')).toEqual(['PHYS_PENDULUM', 'BIO_PHOTOSYNTHESIS', 'BIO_MITOSIS']);
    expect(wrote('Chào các em', 'Bài tập về nhà', 'x = 2')).toEqual([]);
    const focus = {id: 'f', t: 0, text: 'F = ma', latex: 'F = ma', ink: []};
    expect(lessonModels(data, [focus])).toEqual([{sim: 'PHYS_NEWTON_LAWS', focusId: 'f'}]);
  });
});
