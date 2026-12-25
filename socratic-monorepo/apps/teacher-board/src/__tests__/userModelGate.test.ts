/**
 * Cổng máy cho tiến trình dựng (tools/lab-models/model_worker.py): chạy đúng bộ kiểm, bộ định tuyến và engine của bảng trên một tệp.
 * `MODEL_SPEC=<tệp.json> npx vitest run src/__tests__/userModelGate.test.ts` → ghi `<tệp.json>.gate.json`:
 * - {keyword}: bảng đã có đúng mô hình tên này chưa → {errors};
 * - {near: [mã…]}: trích dữ liệu các mô hình có sẵn để agent học cách dựng → {errors: [], near: [...]}, kèm `.2d.html` = hình của chúng, làm chuẩn đẹp lúc soi ảnh;
 * - một mô hình: {errors, pose} và khi đạt thì thêm `<tệp.json>.2d.html` = các hình 2D engine vẽ thật, để chụp ảnh cho lượt soi.
 * Không đặt MODEL_SPEC thì bỏ qua.
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {cleanup, fireEvent, render} from '@testing-library/react';
import {createElement} from 'react';
import {describe, expect, it} from 'vitest';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {PresetEngine} from '../engines/families';
import {PRESETS, makePresetBlueprint} from '../utils/presets';
import {templateLabel} from '../utils/microLesson';
import {frameAt} from '../engines/families/ProcessSteps';
import type {Shape} from '../utils/presets/types';
import {checkModel, compileModel, covers, filled, presetIdOf, startPose, unclear} from '../utils/userModels/compile';
import {registerUserModel} from '../utils/userModels';
import curveSample from '../utils/userModels/mauDoThi.json';
import type {AnyUserModel, UserModelSpec, UserProcessSpec} from '../utils/userModels/types';

const file = process.env.MODEL_SPEC;
const NEAR_CHARS = 7000;

/** một mô hình có sẵn dưới dạng dữ liệu: đại lượng, số đo, vật cầm và chính các hình nó vẽ lúc mở */
export function sampleOf(id: string): string {
  const spec = Object.prototype.hasOwnProperty.call(PRESETS, id) ? PRESETS[id] : undefined;
  if (!spec) return '';
  const head: Record<string, unknown> = {id, title: spec.title, family: spec.family, question: spec.question, note: (spec.data as {note?: string}).note};
  if (spec.family === 'SCENE_LAB') {
    const d = spec.data;
    const p = Object.fromEntries([...(d.sliders ?? []).map((q) => [q.key, q.value]), ...(d.toggles ?? []).map((q) => [q.key, q.value ? 1 : 0])]);
    const s = Object.fromEntries((d.choices ?? []).map((q) => [q.key, q.value]));
    Object.assign(head, {viewBox: d.viewBox, params: d.sliders, time: d.time, tryIt: d.tryIt, see: d.see, grip: d.grip && {key: d.grip.key, name: d.grip.name},
      readouts: (d.readouts ?? []).map((r) => [r.label, r.value(p, 0, s)]), shapes: d.draw(p, 0, s)});
  } else if (spec.family === 'CURVE_LAB') {
    const d = spec.data;
    const p = Object.fromEntries(d.params.map((q) => [q.key, q.value]));
    Object.assign(head, {xLabel: d.xLabel, yLabel: d.yLabel, params: d.params, curves: d.curves.map((c) => ({label: c.label, color: c.color})), readouts: (d.readouts ?? []).map((r) => [r.label, r.value(p)])});
  } else if (spec.family === 'PROCESS_STEPS') Object.assign(head, {process: spec.data});
  // số lẻ dài chỉ tốn chữ của AI
  return JSON.stringify(head, (_k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)).slice(0, NEAR_CHARS);
}

/** Hình 2D còn sơ sài: ít nét hoặc ít chuyển sắc. Quy trình tính ở bước có ít nét nhất. */
const MIN_STROKES = 60;
const MIN_SHADED = 8;
const MIN_FILLED = 0.3;
export function plain(data: AnyUserModel): string[] {
  if (data.family === 'CURVE_LAB') return [];
  const part = filled(data);
  if (part < MIN_FILLED) return [`vật chính quá nhỏ, khung trống: các hình (không kể nền) chỉ chiếm ${Math.round(part * 100)}% khung, cần từ ${MIN_FILLED * 100}%: phóng to vật chính, dàn các bộ phận ra hai bên`];
  if (data.family === 'PROCESS_STEPS' && unclear(data).length) return unclear(data);
  const made = compileModel(data);
  const scenes: [string, Shape[]][] =
    made.family === 'PROCESS_STEPS' ? made.data.steps.map((_, i) => [`bước ${i + 1}`, made.data.items.flatMap((it) => {
      const f = frameAt(it, i);
      return !f?.o ? [] : it.kind === 'shapes' ? f.shapes ?? it.shapes ?? [] : [{t: 'circle', cx: 0, cy: 0, r: 1} as Shape];
    })])
    : made.family === 'SCENE_LAB' ? [['hình 2D', made.data.draw(Object.fromEntries((made.data.sliders ?? []).map((q) => [q.key, q.value])), 0, {})]] : [];
  const [where, least] = scenes.sort((a, b) => a[1].length - b[1].length)[0];
  const shaded = least.filter((s) => 'grad' in s && s.grad).length;
  return least.length >= MIN_STROKES && shaded >= MIN_SHADED ? []
    : [`${where} còn sơ sài: ${least.length} nét, ${shaded} mảng chuyển sắc (cần từ ${MIN_STROKES} nét, ${MIN_SHADED} mảng): ghép thêm hình có sẵn trong kho ({"t":"art",...}), vẽ đủ bối cảnh và chi tiết thật`];
}

export function gate(data: AnyUserModel & {keyword?: string}): string[] {
  if (data.keyword) {
    // bộ định tuyến ghép tạm mô hình gần nghĩa thì vẫn dựng: thầy cô nhờ dựng chính vì mô hình đó không đúng
    const hit = matchInstantStemBlueprint(data.keyword)?.templateId;
    const p = hit ? PRESETS[hit] : undefined;
    return hit && covers(data.keyword, p?.title ?? templateLabel(hit), p?.examples) ? [`bảng đã có mô phỏng ${hit} cho "${data.keyword}"`] : [];
  }
  try {
    const errors = checkModel(data);
    // chỉ đòi ở bản mới: bản đã duyệt từ trước mà chưa có vật cầm thì bảng vẫn nhận
    if ((data.family ?? 'SCENE_LAB') === 'SCENE_LAB' && !('grips' in data && data.grips?.length)) errors.push('thiếu vật cầm: grips cần ít nhất một vật để người học rê');
    if (!errors.length) errors.push(...plain(data));
    if (errors.length) return errors;
    registerUserModel(data);
    return data.examples.flatMap((q) => {
      const hit = matchInstantStemBlueprint(q)?.templateId;
      return hit === presetIdOf(data) ? [] : [`gõ "${q}" trên bảng mở ${hit ?? 'không gì cả'}`];
    });
  } catch (e) {
    return [`dữ liệu mô hình hỏng: ${e instanceof Error ? e.message : String(e)}`];
  }
}

/** hình 2D do engine của bảng vẽ: lúc mở, giữa chừng, thanh trượt thấp nhất và cao nhất; quy trình thì từng bước */
export function pictures(id: string): [string, string][] {
  const {container} = render(createElement(PresetEngine, {blueprint: makePresetBlueprint(id)}));
  const out: [string, string][] = [];
  const shot = (name: string) => out.push([name, container.querySelector('[data-testid="scene-svg"],[data-testid="curve-chart"],[data-testid="process-stage"]')?.outerHTML ?? '']);
  const next = container.querySelector<HTMLButtonElement>('[data-testid="process-next"]');
  if (next) {
    for (let i = 1; i <= 12; i++) {
      shot(`bước ${i}`);
      if (next.disabled) break;
      fireEvent.click(next);
    }
  } else {
    shot('lúc mở');
    const ranges = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]'));
    const time = ranges.find((q) => q.dataset.testid === 'scene-time');
    if (time) {
      fireEvent.change(time, {target: {value: String(Number(time.max) * 0.35)}});
      shot('giữa chừng');
    }
    for (const [name, end] of [['mọi thanh trượt thấp nhất', 'min'], ['mọi thanh trượt cao nhất', 'max']] as const) {
      for (const q of ranges) if (q !== time) fireEvent.change(q, {target: {value: q[end]}});
      shot(name);
    }
  }
  cleanup();
  return out;
}

const page = (pics: [string, string][]) =>
  `<!doctype html><meta charset="utf-8"><style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;font:14px sans-serif;background:#fff}figure{margin:0}svg{width:100%;height:auto;display:block;border:1px solid #ccc}*{animation:none!important;transition:none!important}</style>${pics.map(([n, svg]) => `<figure><figcaption>${n}</figcaption>${svg}</figure>`).join('')}`;

it.skipIf(!file)('cổng máy', () => {
  const data = JSON.parse(readFileSync(file!, 'utf-8'));
  if (data.near) {
    const ids = (data.near as string[]).filter((id) => Object.prototype.hasOwnProperty.call(PRESETS, id)).slice(0, 2);
    writeFileSync(`${file}.2d.html`, page(ids.flatMap((id) => pictures(id).slice(0, 2).map(([n, svg]): [string, string] => [`${PRESETS[id].title}: ${n}`, svg]))));
    return writeFileSync(`${file}.gate.json`, JSON.stringify({errors: [], near: ids.map(sampleOf)}));
  }
  const errors = gate(data);
  let pose = {};
  if (!errors.length && !data.keyword) writeFileSync(`${file}.2d.html`, page(pictures(presetIdOf(data))));
  try {
    if (data.view3d && !data.only2d) pose = startPose(data);
  } catch {
    /* biểu thức hỏng: đã có trong errors */
  }
  writeFileSync(`${file}.gate.json`, JSON.stringify({errors, pose}));
});

describe('cổng máy chạy được trên mẫu', () => {
  it('chụp đủ hình của cả ba họ và trích được mô hình có sẵn', async () => {
    const count = async (name: string) => {
      const spec = (await import(`../utils/userModels/${name}.json`)).default as AnyUserModel;
      const pics = pictures(registerUserModel(spec));
      delete PRESETS[presetIdOf(spec)];
      expect(pics.every(([, svg]) => svg.startsWith('<svg'))).toBe(true);
      expect(new Set(pics.map(([, svg]) => svg)).size).toBe(pics.length);
      return pics.length;
    };
    expect(await count('mayEpThuyLuc')).toBe(3);
    expect(await count('mauDoThi')).toBe(3);
    expect(await count('mauQuyTrinh')).toBe(6);
    const scene = Object.keys(PRESETS).find((id) => PRESETS[id].family === 'SCENE_LAB')!;
    expect(sampleOf(scene)).toContain('"shapes"');
    expect(sampleOf('KHONG_CO')).toBe('');
  });

  it('hai mẫu đủ chi tiết; hình vài nét thì bị trả lại', async () => {
    for (const name of ['mayEpThuyLuc', 'mauQuyTrinh']) {
      const spec = (await import(`../utils/userModels/${name}.json`)).default as AnyUserModel;
      expect(checkModel(spec), name).toEqual([]);
      expect(plain(spec), name).toEqual([]);
    }
    const scene = (await import('../utils/userModels/mayEpThuyLuc.json')).default as unknown as UserModelSpec;
    const bare = (shapes: Record<string, unknown>[]) => ({...scene, view2d: {...scene.view2d, shapes}});
    expect(plain(bare([{t: 'rect', x: 0, y: 0, w: 9, h: 9}])).join()).toContain('khung trống');
    expect(plain(bare([{t: 'rect', x: 20, y: 20, w: 500, h: 300}])).join()).toContain('sơ sài');
    expect(checkModel(bare([...scene.view2d.shapes, {t: 'art', art: 'tree', x: 30, y: 60}])).join()).toContain('bị cắt ở mép khung');
    const flow = (await import('../utils/userModels/mauQuyTrinh.json')).default as unknown as UserProcessSpec;
    const spin = (rot: number) => checkModel({...flow, process: {...flow.process, items: [...flow.process.items, {id: 'que', kind: 'shapes', fill: '#333333', shapes: [{t: 'line', x1: 0, y1: 0, x2: 100, y2: 0}], frames: [{at: 0, x: 300, y: 60, rot}]}]}} as never).join();
    expect(unclear(flow)).toEqual([]);
    const items = flow.process.items.map((it) => ({...it, label: undefined, frames: it.frames.map((f) => ({...f, label: undefined}))}));
    const hidden = unclear({...flow, process: {...flow.process, items: [...items.slice(1), items[0]]}}).join();
    expect(hidden).toMatch(/vật cầm spoon bị nền "table" che.*bước 1 .*không có chữ/);
    const drop = {...flow.process.items.find((it) => it.id === flow.process.hold!.item)!, kind: 'shapes', shapes: [{t: 'art', art: 'drop', x: 0, y: 0, r: 12}]};
    drop.frames = drop.frames.map((f) => ({...f, shapes: undefined}));
    expect(checkModel({...flow, process: {...flow.process, items: flow.process.items.map((it) => (it.id === drop.id ? drop : it))}} as never).join()).not.toContain('vẽ quanh (0, 0)');
    expect(checkModel(bare([{t: 'arrow', x: 0, y: 0}] as never)).join()).toMatch(/loại hình 2D lạ "arrow"; chỉ có: line/);
    expect(spin(0)).toBe('');
    expect(spin(-90)).toContain('bị cắt ở mép khung');
    expect(checkModel(bare([{t: 'art', art: 'robot', x: 30, y: 60}])).join()).toContain('không có hình "robot"');
  });

  it('bảng ghép tạm mô hình gần nghĩa thì vẫn dựng được, và câu đó từ nay mở mô hình mới; đã có đúng tên thì từ chối', () => {
    const ask = (keyword: string) => gate({keyword} as never);
    expect(matchInstantStemBlueprint('con lắc xoắn')?.templateId).toBe('PHYS_PENDULUM');
    expect(ask('con lắc xoắn')).toEqual([]);
    expect(ask('con lắc đơn').join()).toContain('PHYS_PENDULUM');
    const spec = {...(curveSample as unknown as AnyUserModel), id: 'con-lac-xoan', keywords: ['con lac xoan'], examples: ['con lắc xoắn']} as AnyUserModel;
    expect(gate(spec)).toEqual([]);
    expect(matchInstantStemBlueprint('mô phỏng con lắc xoắn')?.templateId).toBe('USER_CON_LAC_XOAN');
    expect(matchInstantStemBlueprint('con lắc đơn')?.templateId).toBe('PHYS_PENDULUM');
    delete PRESETS.USER_CON_LAC_XOAN;
  });
});
