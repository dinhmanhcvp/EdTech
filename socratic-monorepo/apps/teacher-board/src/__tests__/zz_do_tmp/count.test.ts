import {readFileSync, writeFileSync} from 'node:fs';
import {it} from 'vitest';
import {PRESETS} from '../../utils/presets';
import {DRAWN_IDS} from '../../utils/drawn';
import {ADVANCED_TEMPLATES} from '../../utils/advancedStemModels';
import {BANK, bankOf} from '../../utils/quizBank';
import {STORIES, storyOf} from '../../utils/story';
import {LESSONS} from '../../engines/families/labLessons';

const by = <T,>(a: T[], f: (x: T) => string) => a.reduce<Record<string, number>>((o, x) => ((o[f(x)] = (o[f(x)] ?? 0) + 1), o), {});
it('count', () => {
  const S = process.env.DO!;
  const core: {id: string; engine: string}[] = JSON.parse(readFileSync(`${S}/core.json`, 'utf8'));
  const all = new Map<string, string>();
  for (const [id, p] of Object.entries(PRESETS)) all.set(id, p.engine);
  for (const c of core) if (!all.has(c.id)) all.set(c.id, c.engine);
  for (const [id, p] of Object.entries(ADVANCED_TEMPLATES)) if (!all.has(id)) all.set(id, p.engine);
  const ids = [...all.keys()];
  const uniq = <T,>(o: Record<string, T>) => [...new Set(Object.values(o))];
  const controls = Object.values(PRESETS).map((p) => {
    const d = p.data as {params?: unknown[]; choices?: unknown[]; toggles?: unknown[]; sliders?: unknown[]};
    return (d.params?.length ?? 0) + (d.sliders?.length ?? 0) + (d.choices?.length ?? 0) + (d.toggles?.length ?? 0);
  });
  const bank = uniq(BANK), stories = uniq(STORIES);
  const out = {
    presets: ids.length && Object.keys(PRESETS).length,
    presetsByEngine: by(Object.values(PRESETS), (p) => p.engine),
    presetsByFamily: by(Object.values(PRESETS), (p) => p.family),
    coreRegistry: core.length,
    coreNotPreset: core.filter((c) => !(c.id in PRESETS)).length,
    advanced: Object.keys(ADVANCED_TEMPLATES).length,
    drawnKinds: DRAWN_IDS.length,
    catalogUnion: ids.length,
    catalogByEngine: by([...all.values()], (x) => x),
    bankBlocks: bank.length,
    bankQuestions: bank.length * 3,
    bankTfStatements: bank.reduce((s, b) => s + b.tf.items.length, 0),
    bankStepQuestions: bank.reduce((s, b) => s + b.critical.steps.length + b.deep.steps.length, 0),
    bankMissing: ids.filter((i) => !bankOf(i)),
    bankCovered: ids.filter((i) => bankOf(i)).length,
    storyBlocks: stories.length,
    storyAsks: stories.reduce((s, x) => s + x.asks.length, 0),
    storyCovered: ids.filter((i) => storyOf(i)).length,
    storyMissing: ids.filter((i) => !storyOf(i)),
    drawnStory: DRAWN_IDS.filter((i) => storyOf(i)).length,
    drawnBank: DRAWN_IDS.filter((i) => bankOf(i)).length,
    presetControls: controls.reduce((a, b) => a + b, 0),
    presetsWithControls: controls.filter(Boolean).length,
    lessons: LESSONS.length,
    lessonsBy: by(LESSONS, (l) => `${l.subject}/${l.kind}`),
  };
  writeFileSync(`${S}/count.json`, JSON.stringify(out, null, 1));
});
