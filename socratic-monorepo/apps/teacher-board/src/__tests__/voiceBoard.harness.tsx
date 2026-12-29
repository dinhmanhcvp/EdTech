/** Bảng thu nhỏ cho bài kiểm giọng nói: nối mic → voiceBuild → mô hình, hình vẽ như `SmartboardCanvas`; chụp lại những gì thầy cô nhìn thấy để chấm. */
import React, {useState} from 'react';
import {act, cleanup, render} from '@testing-library/react';
import {vi} from 'vitest';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {useVoiceFigure, type VoiceFigure} from '../hooks/useVoiceFigure';
import {layoutGeo} from '../utils/geoTools';
import type {Stroke} from '../utils/lassoGeometry';
import {clearLiveHistory, liveFind, liveState, useLiveModel, type ModelAct} from '../utils/liveModel';
import {showOnModel} from '../utils/modelQa';
import {makePresetBlueprint} from '../utils/presets';
import {liveProblem, problemModel} from '../utils/problem';
import {trialBlueprint} from '../utils/trialModel';
import {clearVoicePending, isOrder, isUnsure, suggestOrders, voiceOrders} from '../utils/voice/modelVoice';
import {boardBrief, worthAsking} from '../utils/voice/rephrase';
import {createVoiceBuild} from '../utils/voice/voiceBuild';

export type Run = {id: string; say: string; variant: string; text: string; alts: string[]; partials: [number, string][]; finalMs: number | null; endMs: number};
export type Ctx = {model?: string; setup?: string[]};

export const M = (model: string, ...setup: string[]): Ctx => ({model, setup});
export const G = (...setup: string[]): Ctx => ({setup});
export const TG = 'vẽ tam giác ABC';
export const TRON = 'vẽ đường tròn tâm O bán kính 3';
export const CHOP = 'vẽ hình chóp S.ABCD đáy là hình vuông';
export const CN = 'vẽ hình chữ nhật ABCD';
export const DC = [TG, 'kẻ đường cao AH'];
export const NEM = 'một vật được ném theo phương ngang từ độ cao 20 m với vận tốc đầu 15 m/s';
export const NGHIENG = 'một vật khối lượng 2 kg trượt trên mặt phẳng nghiêng góc 30 độ, hệ số ma sát 0,2, tính gia tốc';
export const LOXO = 'con lắc lò xo gồm vật nhỏ khối lượng 200 g và lò xo độ cứng 50 N/m dao động điều hòa với biên độ 5 cm';
export const [INC, LENS, FALL, NX] = ['PHYS_INCLINED', 'PHYS_OPTICS_LENS', 'PHYS_FREE_FALL', 'PHYS_PROJECTILE'];
export const up = 'tăng góc nghiêng lên 45 độ';

/** câu chuẩn viết như máy chép đúng: tên điểm đọc rời thì viết liền */
export const written = (s: string) => s.replace(/(?<![\p{L}])(\p{Lu}) (?=\p{Lu}(?![\p{L}]))/gu, '$1');

// ------------------------------------------------------------------ bảng thu nhỏ: nối như SmartboardCanvas
export type Board = {figure: VoiceFigure; strokes: Stroke[]; open(bp: unknown): void; bp: {templateId?: string; meta?: Record<string, unknown>} | null; undo(): void; zoom: number};
export let board: Board;
export const Harness: React.FC = () => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [past, setPast] = useState<Stroke[][]>([]);
  const [bp, open] = useState<Board['bp']>(null);
  const [zoom, setZoom] = useState(1);
  const [panel, setPanel] = useState<string | null>(null);
  let n = strokes.length;
  const boardUndo = () => {
    if (!past.length) return;
    setStrokes(past[past.length - 1]);
    setPast((u) => u.slice(0, -1));
  };
  const figure = useVoiceFigure({
    strokes,
    setStrokes,
    saveToUndo: () => setPast((u) => [...u, strokes]),
    boardUndo,
    insert: (scene, source, at, replace) => {
      setPast((u) => [...u, strokes]);
      const L0 = layoutGeo(scene, scene.parts.length - 1, at);
      const origin = {x: 2 * at.x - L0.ax, y: 2 * at.y - L0.ay};
      const L = layoutGeo(scene, scene.parts.length - 1, origin);
      const id = `g${++n}-${Math.random().toString(36).slice(2, 6)}`;
      setStrokes((p) => [...p.filter((s) => s.id !== replace), {id, points: [{x: L.ax, y: L.ay}], color: '#000', width: 3, typeset: {latex: '', text: scene.title, size: 20, w: L.w, h: L.h}, shape: {kind: 'solid', title: scene.title, sketch: L.sketch, geo: {scene, upTo: scene.parts.length - 1, origin, source}}} as Stroke]);
      return id;
    },
    apply: (id, scene) => setStrokes((p) => p.map((s) => (s.id === id ? {...s, shape: {...s.shape!, geo: {...s.shape!.geo!, scene}}} : s))),
    spin: () => undefined,
    panelId: panel,
    openPanel: setPanel,
    ctl: null,
    solid: bp?.templateId === 'GEO_SOLID' ? (bp.meta as {solid: string}) : null,
    closeModel: () => open(null),
    area: () => ({x0: 10, y0: 60, x1: 1190, y1: 640}),
  });
  useLiveModel(() => ({id: 'khung-bang', board: true, ...(bp && {move: () => undefined, zoom: (k: number) => setZoom((z) => Number((z * k).toFixed(2)))})}));
  board = {figure, strokes, open: (b) => open(b as Board['bp']), bp, undo: boardUndo, zoom};
  return bp ? <SimulationWidget key={`${bp.templateId}-${String(bp.meta?.voice ?? '')}`} blueprint={bp as never} /> : null;
}

// ------------------------------------------------------------------ đáp án: viết theo ý câu nói, không theo mã
export type Fig = {title: string; pts: Record<string, number[]>; edges: string[][]; aux: unknown[][]; marks: unknown; lengths?: {a: string; b: string; label: string}[]; measures?: unknown; circles: {r: number}[]};
export type Snap = {model: string | null; told: string | null; controls: string[]; figures: Fig[]; zoom: number; extra: string[]};
export type Want = (a: Snap, b: Snap) => boolean;
export const val = (s: Snap, label: string) => Number(s.controls.find((c) => c.slice(0, c.lastIndexOf('=')).includes(label))?.split('=').pop() ?? NaN);
export const ctl = (label: string, ok: (now: number, was: number) => boolean): Want => (a, b) => ok(val(a, label), val(b, label));
export const is = (label: string, v: number) => ctl(label, (x) => Math.abs(x - v) < 0.011);
export const more = (label: string) => ctl(label, (x, w) => x > w);
export const less = (label: string) => ctl(label, (x, w) => x < w);
export const ran = (on: boolean): Want => (a) => a.extra.includes(JSON.stringify({do: 'run', on}));

export const fig = (s: Snap) => s.figures[s.figures.length - 1];
export const sub = (p: number[], q: number[]) => p.map((x, i) => x - q[i]);
export const dot = (p: number[], q: number[]) => p.reduce((t, x, i) => t + x * q[i], 0);
export const len = (p: number[]) => Math.sqrt(dot(p, p));
export const near = (x: number, y: number) => Math.abs(x - y) < 0.05;
/** hình cuối cùng thỏa `ok`, đủ các điểm `names` */
export const geo = (names: string, ok: (p: Record<string, number[]>, f: Fig, d: (x: string, y: string) => number, was?: Fig) => boolean): Want => (a, b) => {
  const f = fig(a);
  return !!f && [...names].every((n) => f.pts[n]) && ok(f.pts, f, (x, y) => len(sub(f.pts[x], f.pts[y])), fig(b));
};
export const segs = (f: Fig) => [...f.edges, ...f.aux] as string[][];
export const seg = (f: Fig, x: string, y: string) => segs(f).some(([u, v]) => (u === x && v === y) || (u === y && v === x));
export const perp = (p: number[], q: number[]) => Math.abs(dot(p, q)) < 0.05 * len(p) * len(q) + 1e-9;
export const para = (p: number[], q: number[]) => near(Math.abs(dot(p, q)), len(p) * len(q));
export const angle = (p: Record<string, number[]>, a: string, b: string, c: string) => (Math.acos(dot(sub(p[a], p[b]), sub(p[c], p[b])) / len(sub(p[a], p[b])) / len(sub(p[c], p[b]))) * 180) / Math.PI;
export const on = (p: number[], a: number[], b: number[]) => para(sub(p, a), sub(b, a));
/** đoạn vẽ thêm song song / vuông góc với hướng `v`, đường của nó đi qua `at` */
export const lineAt = (f: Fig, at: number[], v: number[], how: typeof perp) => segs(f).some(([x, y]) => how(sub(f.pts[x], f.pts[y]), v) && on(at, f.pts[x], f.pts[y]));
export const added = (f: Fig, was: Fig) => Object.keys(f.pts).filter((n) => !was?.pts[n]);
export const told = (yes: string[], no: string[] = []): Want => (a) => {
  const t = (a.told ?? '').split('Mô hình không dùng')[0];
  const has = (v: string) => new RegExp(`(?<![\\d,])${v}(?![\\d,\\p{L}/])`, 'u').test(t);
  return yes.every(has) && !no.some(has);
};

export const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 100) / 100 : Array.isArray(v) ? v.map(round) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, round(x)])) : v);

/**
 * Câu lệnh AI viết lại, phát lại từ tệp để lần đo nào cũng như nhau: REPHRASE=<thư mục> có cache.json {khóa: câu lệnh}.
 * Lời chưa có trong tệp thì ghi vào missing.jsonl (gửi máy chủ thật rồi chạy lại). Bài kiểm có thể đặt thẳng `ai.reply`.
 */
export const ai: {reply: ((text: string, board: unknown) => string[]) | null} = {reply: null};
if (process.env.REPHRASE) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('node:fs');
  const dir = process.env.REPHRASE;
  const cache = JSON.parse(fs.readFileSync(`${dir}/cache.json`, 'utf8')) as Record<string, string[]>;
  ai.reply = (text, brief) => {
    const key = JSON.stringify({text, board: brief});
    if (!cache[key]) fs.appendFileSync(`${dir}/missing.jsonl`, `${key}\n`);
    return cache[key] ?? [];
  };
}

let extra: string[] = [];
/** ảnh chụp mọi thứ trên bảng mà thầy cô nhìn thấy */
export function snapshot(): string {
  const st = liveState();
  const meta = board.bp?.meta;
  return JSON.stringify(round({
    model: board.bp?.templateId ?? null,
    told: meta?.told ?? null,
    drawn: meta?.drawn ?? null,
    controls: st?.controls.map((c) => `${c.label}=${c.value}`) ?? [],
    figures: board.strokes.map((s) => {
      const c = s.shape?.geo?.scene;
      return c && {title: c.title, pts: c.pts, edges: c.edges, aux: c.aux, marks: c.marks, lengths: c.lengths, measures: c.measures, faces: c.faces, polys: c.polys, circles: c.circles, sections: c.sections, rot: c.rot, net: c.net};
    }),
    zoom: board.zoom,
    extra,
  }));
}

export const tick = async (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** một lần chạm mic; trả về vb và cờ đã tắt */
export function session() {
  let stopped = false;
  let lastActs: ModelAct[] = [];
  const stop = () => {
    stopped = true;
    vb.dispose();
  };
  const run = (text: string): boolean => {
    const o = voiceOrders(text, liveState(), liveFind, lastActs);
    if (process.env.TRACE) (globalThis as any).__log?.(`order «${text}» ${JSON.stringify(o)} @${Date.now()}`);
    if (!o) return false;
    if ('say' in o) (extra.push(`đọc:${o.say}`), stop());
    else if ('story' in o) (extra.push(`story:${o.story}`), stop());
    else {
      lastActs = o.acts;
      // việc không đổi điều khiển nào thì ghi lại để so (chạy, dừng, đặt lại, làm nổi)
      for (const a of o.acts) if (a.do === 'run' || a.do === 'mark' || a.do === 'turn') extra.push(JSON.stringify(a));
      void showOnModel(o.acts, false);
    }
    return true;
  };
  const vb = createVoiceBuild({
    getOpenId: () => board.bp?.templateId,
    hint: (t) => {
      const st = liveState();
      return st ? suggestOrders(t, st) : [];
    },
    isOrder: (t) => isOrder(t, liveState(), liveFind, lastActs),
    unsure: (t) => isUnsure(t, liveState(), liveFind, lastActs),
    rephrase: ai.reply
      ? (t) => {
          const brief = boardBrief(board.bp?.templateId === 'GEO_SOLID' ? null : liveState(), board.figure.scene());
          const out = worthAsking(t, brief) ? ai.reply!(t, brief) : [];
          return new Promise((r) => setTimeout(() => r(out), 1200));
        }
      : undefined,
    order: run,
    geo: {
      hear: (t, ahead) => (board.bp && board.bp.templateId !== 'GEO_SOLID' && isOrder(t, liveState(), liveFind, lastActs) ? null : board.figure.hear(t, ahead)),
      draw: (h, t) => board.figure.draw(h, t),
      act: (a, s) => board.figure.act(a, s),
      drop: () => board.figure.drop(),
      commit: () => board.figure.commit(),
      moved: () => board.figure.moved(),
    },
    ask: (t) => (extra.push(`hỏi:${t}`), stop()),
    openTemplate: (id) => board.open(makePresetBlueprint(id)),
    openNamed: (t) => void extra.push(`mở:${t}`),
    problem: problemModel,
    live: liveProblem,
    openProblem: (bp) => board.open(bp),
    banner: (m: string) => void (process.env.TRACE && (globalThis as any).__log?.(`banner ${m}`)),
    deliver: (t) => {
      if (!stopped && !run(t)) (extra.push(`giao:${t}`), stop());
    },
    finish: (n) => n !== null && !stopped && stop(),
  });
  vb.start();
  board.figure.start();
  return {vb, stopped: () => stopped};
}

/** dựng cảnh cho một câu rồi phát; trả chuỗi ảnh chụp theo thời gian (ms tính từ lúc dứt tiếng) */
export async function play(ctx: Ctx, heard: Pick<Run, 'text' | 'alts' | 'partials' | 'finalMs' | 'endMs'>) {
  cleanup();
  clearLiveHistory();
  clearVoicePending();
  extra = [];
  render(<Harness />);
  if (ctx.model) await act(async () => board.open(trialBlueprint(ctx.model!)));
  await tick(100);
  const s = session();
  for (const line of ctx.setup ?? []) {
    await act(async () => s.vb.partial(line));
    await tick(300);
    await act(async () => s.vb.final(line));
    await tick(3000);
  }
  extra = [];
  const before = snapshot();
  if (process.env.TRACE) (globalThis as any).__log = (m: string) => require('node:fs').appendFileSync(`${process.env.VOICE_REPLAY}/trace.txt`, `   ${m} rel=${Date.now()}\n`);
  const events: [number, () => void][] = heard.partials.filter(([ms]) => heard.finalMs === null || ms < heard.finalMs).map(([ms, t]) => [ms, () => s.vb.partial(t)]);
  if (heard.finalMs !== null) events.push([heard.finalMs, () => s.vb.final(heard.text, heard.alts)]);
  let now = events[0]?.[0] ?? 0;
  const seen: [number, string][] = [];
  const look = () => {
    const x = snapshot();
    if (x !== (seen[seen.length - 1]?.[1] ?? before)) seen.push([now - heard.endMs, x]);
  };
  const to = async (ms: number) => {
    while (now < ms) {
      const d = Math.min(100, ms - now);
      await tick(d);
      now += d;
      look();
    }
  };
  for (const [ms, f] of events) {
    await to(ms);
    if (s.stopped()) break;
    await act(async () => f());
    look();
  }
  await to((heard.finalMs ?? heard.endMs + 3000) + 9000);
  s.vb.dispose();
  return {before, after: seen[seen.length - 1]?.[1] ?? before, seen};
}

export const diff = (a: string, b: string) => {
  const x = JSON.parse(a);
  const y = JSON.parse(b);
  const out: string[] = [];
  for (const k of Object.keys(y)) {
    if (JSON.stringify(x[k]) === JSON.stringify(y[k])) continue;
    if (k === 'controls') out.push(...(y[k] as string[]).filter((c) => !x[k].includes(c)));
    else if (k === 'figures') out.push(`hình: ${(y[k] as Fig[]).map((f) => f && `${f.title} ${Object.keys(f.pts).join('')} thêm=${JSON.stringify(f.aux)}`)}`);
    else out.push(`${k}=${JSON.stringify(y[k]).slice(0, 160)}`);
  }
  return out.join('; ') || 'KHÔNG ĐỔI';
};
