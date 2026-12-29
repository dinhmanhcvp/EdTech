import {viNumber} from './viNumber';
import {toStep} from './voice/viNumber';
import {useEffect, useRef, useSyncExternalStore} from 'react';
import {speechText} from './narrate';

/**
 * ĐẦU NỐI MÔ HÌNH ĐANG MỞ: một chỗ duy nhất để lời mô tả, câu hỏi gợi mở, câu trả lời của AI và giọng nói đọc trạng thái,
 * đổi điều khiển, làm nổi bộ phận của mô hình trực quan trên bảng, bất kể mô hình thuộc họ engine nào.
 * Mỗi thành phần đăng ký phần mình biết (`useLiveModel`): họ engine khai điều khiển và số đo, khung "Lý thuyết" khai các bộ phận làm nổi được,
 * khung mô phỏng đọc thanh trượt trên trang cho những engine tự vẽ điều khiển.
 * shortcut: coi như mỗi lúc chỉ một mô hình mở trên bảng; khi mở nhiều mô hình cùng lúc thì gom theo khung chứa.
 */
export interface LiveControl {
  key: string;
  label: string;
  kind: 'number' | 'choice' | 'toggle';
  value: number | string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: [string, string][];
  /** số do bộ đọc đề tính ra, trên hình đang che bằng "?": không nói ra, không gửi cho AI */
  hidden?: boolean;
}
export interface LivePart {
  id: string;
  label: string;
  say?: string;
}
export interface LiveHandle {
  id: string;
  title?: string;
  /** mã lời mô tả trong kho `story` khi khác `id` (hình vẽ tay mượn mã của mô hình có sẵn) */
  story?: string;
  /** hiện tượng ngay lúc này kể bằng lời (`SceneData.tell`); lời đổi thì gọi `liveChanged` */
  tell?: () => string;
  /** lời "Bản chất" riêng của hình này (`SceneData.why`), thay lời trong kho `story` */
  why?: string;
  /** các câu "tăng … thì …" ở trạng thái đang mở */
  effects?: () => string[];
  controls?: LiveControl[];
  readouts?: [string, string][];
  parts?: LivePart[];
  /** tên các đỉnh để gọi phần tự do (AC', ABC'D') */
  names?: string[];
  /** hình vẽ thẳng trên bảng, không phải mô hình đang mở: chỉ làm nổi được, không tính vào trạng thái mô hình */
  board?: boolean;
  set?: (key: string, v: number | string) => void;
  mark?: (id: string | null) => void;
  /** bộ phận gọi bằng tên tự do, không liệt kê hết được trong `parts` (đoạn AC', thiết diện MNP…) */
  find?: (name: string) => LivePart | null;
  /** xoay góc nhìn, radian cộng thêm: `yaw` > 0 như kéo vật sang phải, `pitch` > 0 như kéo xuống (nhìn từ trên xuống nhiều hơn) */
  turn?: (yaw: number, pitch: number) => void;
  /** dời khung mô hình, đơn vị bảng rộng 1200, `dy` > 0 là xuống */
  move?: (dx: number, dy: number) => void;
  zoom?: (k: number) => void;
  /** chạy (true), dừng (false) */
  run?: (on: boolean) => void;
  /** đang chạy hay không, để lời "chạy chậm lại" biết có phải bật lên không */
  going?: boolean;
  /** `run` là làm ngay một lượt, không có gì để chiếu nhanh, chậm */
  instant?: boolean;
  reset?: () => void;
}
export type ModelAct =
  | {do: 'set'; key: string; value: number | string; by?: number}
  | {do: 'mark'; part: string}
  | {do: 'clear'}
  | {do: 'run'; on: boolean}
  | {do: 'reset'}
  /** chiếu nhanh, chậm gấp `k` lần giờ thật; số liệu của mô hình không đổi */
  | {do: 'pace'; k: number}
  | {do: 'turn'; yaw: number; pitch: number}
  | {do: 'move'; dx: number; dy: number}
  | {do: 'zoom'; k: number}
  /** trả các điều khiển về trước lần đổi gần nhất bằng lời; gọi nhiều lần thì lùi tiếp */
  | {do: 'undo'};
export interface LiveState {
  id: string;
  title: string;
  controls: LiveControl[];
  readouts: [string, string][];
  parts: LivePart[];
  names: string[];
  canRun: boolean;
  canTurn: boolean;
  /** mã để tìm lời mô tả, mã khai riêng đứng trước */
  stories: string[];
  tell?: string;
  why?: string;
}

const handles = new Set<() => LiveHandle>();
/** nhịp chiếu của mô hình đang mở: mọi vòng vẽ theo thời gian nhân `dt` với số này */
let pace = 1;
export const livePace = (): number => pace;
export const PACES = [0.25, 4] as const;
const watchers = new Set<() => void>();
let version = 0;
const changed = () => {
  version++;
  watchers.forEach((f) => f());
};
export function registerLive(get: () => LiveHandle): () => void {
  handles.add(get);
  changed();
  return () => {
    if (get().title !== undefined) (past.length = 0), (pace = 1); // đóng mô hình thì bỏ lịch sử hoàn tác
    handles.delete(get);
    changed();
  };
}
/** báo các khung đang nghe đọc lại trạng thái */
export const liveChanged = changed;
/** Vẽ lại khi có mô hình mở ra, đóng lại (engine nạp chậm nên đăng ký sau khung chứa). */
export const useLiveVersion = (): number =>
  useSyncExternalStore((f) => (watchers.add(f), () => void watchers.delete(f)), () => version, () => 0);
export const liveEffects = (): string[] => [...handles].flatMap((f) => f().effects?.() ?? []);
/** Đăng ký phần mô hình mà thành phần này biết; `get` luôn được đọc ở lần vẽ mới nhất. */
export function useLiveModel(get: () => LiveHandle): void {
  const ref = useRef(get);
  ref.current = get;
  useEffect(() => registerLive(() => ref.current()), []);
}

/**
 * Cảnh xoay được khai `useLiveTurn`: `apply` nhận phần radian cộng thêm mỗi khung hình (dấu như khi kéo tay sang phải, xuống dưới).
 * Xoay mượt nửa giây; máy đặt giảm chuyển động thì tới ngay.
 */
export function useLiveTurn(apply: (yaw: number, pitch: number) => void, on = true): void {
  const ref = useRef(apply);
  ref.current = apply;
  const frames = useRef(new Set<number>());
  useEffect(() => () => frames.current.forEach(cancelAnimationFrame), []);
  const turn = (yaw: number, pitch: number) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return ref.current(yaw, pitch);
    let t0: number | undefined;
    let done = 0;
    const step = (now: number) => {
      t0 ??= now;
      const k = Math.min(1, (now - t0) / 500);
      const e = k * k * (3 - 2 * k);
      ref.current(yaw * (e - done), pitch * (e - done));
      done = e;
      if (k < 1) frame();
    };
    const frame = () => {
      const id = requestAnimationFrame((now) => (frames.current.delete(id), step(now)));
      frames.current.add(id);
    };
    frame();
  };
  useLiveModel(() => ({id: 'turn', board: true, turn: on ? turn : undefined}));
}

const uniq = <T,>(q: T[], key: (v: T) => string) => q.filter((v, i) => q.findIndex((w) => key(w) === key(v)) === i);
export function liveState(): LiveState | null {
  const q = [...handles].map((f) => f()).filter((h) => !h.board);
  if (!q.length) return null;
  const top = q.find((h) => h.title) ?? q[q.length - 1];
  return {
    id: top.id,
    title: top.title ?? top.id,
    controls: uniq(q.flatMap((h) => h.controls ?? []), (c) => c.key),
    readouts: uniq(q.flatMap((h) => h.readouts ?? []), (r) => r[0]),
    parts: uniq(q.flatMap((h) => h.parts ?? []), (x) => x.id),
    names: q.flatMap((h) => h.names ?? []),
    canRun: q.some((h) => h.run),
    canTurn: [...handles].some((f) => f().turn), // khung 3D khai `board` để không tự tính là một mô hình
    stories: [...q.flatMap((h) => h.story ?? []), ...q.map((h) => h.id)],
    tell: q.find((h) => h.tell)?.tell!(),
    why: q.find((h) => h.why)?.why,
  };
}

const viNum = (v: number) => viNumber(v, {maximumFractionDigits: 3});
export const controlText = (c: LiveControl, v: number | string = c.value): string =>
  c.hidden && v === c.value ? 'chưa biết' : coded(c).find(([n]) => n === Number(v))?.[1] ?? (c.kind === 'number' ? `${viNum(Number(v))}${c.unit ? ` ${c.unit}` : ''}` : c.kind === 'toggle' ? (Number(v) ? 'bật' : 'tắt') : c.options?.find(([k]) => k === String(v))?.[1] ?? String(v));
/** thanh số thật ra là lựa chọn: "Loại thấu kính (1 hội tụ · −1 phân kì)" → [[1, "hội tụ"], [-1, "phân kì"]] */
export const coded = (c: LiveControl): [number, string][] =>
  c.kind === 'number' ? (/\(([^()]*·[^()]*)\)/.exec(c.label)?.[1].split('·').map((x) => /^\s*([−-]?\d+)\s+(\p{L}.*?)\s*$/u.exec(x)).filter((m): m is RegExpExecArray => !!m).map((m): [number, string] => [Number(m[1].replace('−', '-')), m[2].normalize('NFC').toLowerCase()]) ?? []) : [];

/** Giá trị hợp lệ gần nhất cho một điều khiển; null = không hiểu / không có lựa chọn đó. */
export function fitControl(c: LiveControl, v: number | string): number | string | null {
  if (c.kind === 'choice') return c.options?.find(([k, l]) => k === String(v) || l === String(v))?.[0] ?? null;
  const n = typeof v === 'number' ? v : v === 'bật' ? 1 : v === 'tắt' ? 0 : Number(v);
  if (!Number.isFinite(n)) return null;
  if (c.kind === 'toggle') return n ? 1 : 0;
  const [lo, hi, st] = [c.min ?? -Infinity, c.max ?? Infinity, c.step || 0];
  const near = toStep(n, st, c.min);
  return Number(Math.min(hi, Math.max(lo, near)).toFixed(6));
}

/** Bộ phận có tên này trên mô hình đang mở hay trên hình vẽ thẳng lên bảng. */
export function liveFind(name: string): LivePart | null {
  for (const f of handles) {
    const h = f();
    const z = h.mark && (h.parts?.find((x) => x.id === name) ?? h.find?.(name));
    if (z) return z;
  }
  return null;
}

// ------------------------------------------------------------------ lịch sử để hoàn tác
/** `acts`: việc làm ngược lại; `bus`: số đến qua `voiceParamBus` (đọc theo từng chữ nên gộp lại) */
const past: {id: string; acts: ModelAct[]; at: number; bus?: boolean}[] = [];
function remember(acts: ModelAct[], group?: ModelAct[]): void {
  if (group) return void group.unshift(...acts);
  const id = liveState()?.id;
  if (id && acts.length) past.push({id, acts, at: Date.now()});
  if (past.length > 50) past.shift();
}
const inverseSet = (c: LiveControl): ModelAct => ({do: 'set', key: c.key, value: c.value});
/** Gọi TRƯỚC khi số nói thành lời đi thẳng vào mô hình (không qua `liveDo`). */
export function rememberValues(next: Record<string, number>): void {
  const st = liveState();
  if (!st) return;
  const was = st.controls.filter((c) => c.key in next && Number(c.value) !== next[c.key]);
  if (!was.length) return;
  const top = past[past.length - 1];
  // "bốn" rồi "bốn mươi": vẫn là một lần đổi, giữ giá trị đầu tiên
  if (top?.bus && Date.now() - top.at < 4000 && was.every((c) => top.acts.some((a) => a.do === 'set' && a.key === c.key))) return void (top.at = Date.now());
  past.push({id: st.id, acts: was.map(inverseSet), at: Date.now(), bus: true});
}
/** điều khiển đổi gần nhất và giá trị trước đó, để hiểu "à không, 40", "nhiều quá" */
export function lastChange(id: string): {key: string; prev: number | string} | null {
  for (let i = past.length - 1; i >= 0; i--) {
    if (past[i].id !== id) continue;
    const a = past[i].acts.find((x) => x.do === 'set'); // việc làm sau cùng đứng đầu
    if (a?.do === 'set') return {key: a.key, prev: a.value};
  }
  return null;
}
/** lần đổi mới nhất trong lịch sử: so trước và sau một lệnh để biết có gì để hoàn tác */
export const lastEntry = (): unknown => past[past.length - 1];
export const clearLiveHistory = (): void => void (past.length = 0);

function undo(): {ok: boolean; say: string} {
  const id = liveState()?.id;
  for (let i = past.length - 1; i >= 0; i--) {
    if (past[i].id !== id) continue;
    const [e] = past.splice(i, 1);
    const said: string[] = [];
    for (const a of e.acts) {
      const c = a.do === 'set' ? liveState()!.controls.find((x) => x.key === a.key) : undefined;
      if (a.do === 'set' && (!c || String(c.value) === String(a.value))) continue;
      const r = liveDo(a, []);
      if (r.ok) said.push(a.do === 'set' ? `${c!.label} về ${controlText(c!, a.value)}` : r.say.replace(/\.$/, ''));
    }
    if (said.length) return {ok: true, say: `Đã hoàn tác: ${said.join(', ')}.`};
  }
  return {ok: false, say: 'Chưa có thay đổi nào để hoàn tác.'};
}

/** Làm một việc trên mô hình đang mở; `say` = câu báo lại (hiện và đọc). `group`: gom nhiều việc thành một lần hoàn tác. */
export function liveDo(a: ModelAct, group?: ModelAct[]): {ok: boolean; say: string} {
  const q = [...handles].map((f) => f());
  if (!q.length) return {ok: false, say: 'Trên bảng chưa có mô hình nào đang mở.'};
  switch (a.do) {
    case 'set': {
      const h = q.find((x) => x.set && x.controls?.some((c) => c.key === a.key));
      const c = h?.controls!.find((x) => x.key === a.key);
      const v = c ? fitControl(c, a.value) : null;
      if (!h || !c || v === null) return {ok: false, say: 'Mô hình này không có điều khiển đó.'};
      if (String(v) !== String(c.value) && !c.hidden) remember([inverseSet(c)], group);
      h.set!(a.key, v);
      const cut = c.kind === 'number' && typeof a.value === 'number' && (a.value > c.max! || a.value < c.min!);
      // nói từ đâu sang đâu; đại lượng đang giấu đáp số thì không nhắc số cũ
      const named = coded(c).length ? c.label.replace(/\s*\([^()]*·[^()]*\)/, '') : c.label;
      const from = c.kind === 'number' && !c.hidden && Number(c.value) !== v ? `${coded(c).length ? controlText(c) : viNum(Number(c.value))} → ` : '';
      return {ok: true, say: `${named}: ${from}${controlText(c, v)}${cut ? ` (thang chỉ từ ${viNum(c.min!)} đến ${viNum(c.max!)})` : ''}`};
    }
    case 'mark': {
      const own = (x: LiveHandle) => x.parts?.find((z) => z.id === a.part) ?? x.find?.(a.part);
      const h = q.find((x) => x.mark && own(x));
      if (!h) return {ok: false, say: 'Trên hình không có phần đó.'};
      const z = own(h)!;
      for (const x of q) if (x !== h) x.mark?.(null);
      h.mark!(z.id);
      return {ok: true, say: `Đang làm nổi: ${z.label}${z.say ? `. ${z.say}` : ''}`};
    }
    case 'clear':
      q.forEach((h) => h.mark?.(null));
      return {ok: true, say: 'Đã bỏ phần làm nổi.'};
    case 'run': {
      const h = q.find((x) => x.run);
      h?.run!(a.on);
      return h ? {ok: true, say: a.on ? 'Mô hình đang chạy.' : 'Mô hình đã dừng.'} : {ok: false, say: 'Mô hình này không có phần chạy theo thời gian.'};
    }
    case 'pace': {
      const h = q.find((x) => x.run && !x.instant);
      if (!h) return {ok: false, say: 'Mô hình này không có phần chạy theo thời gian.'};
      const k = Math.min(PACES[1], Math.max(PACES[0], a.k));
      const edge = k === pace && k !== 1 ? `, đã ${k < 1 ? 'chậm' : 'nhanh'} nhất` : '';
      if (k !== pace) remember([{do: 'pace', k: pace}], group);
      pace = k;
      if (h.going === false) h.run!(true);
      changed();
      return {ok: true, say: k === 1 ? 'Nhịp chiếu bình thường.' : `Nhịp chiếu bằng ${viNum(Number(k.toFixed(2)))} lần bình thường${edge}, số liệu giữ nguyên.`};
    }
    case 'reset': {
      pace = 1;
      const all = q.filter((x) => x.reset);
      if (all.length) remember((liveState()?.controls ?? []).filter((c) => !c.hidden).map(inverseSet), group);
      all.forEach((h) => h.reset!());
      return all.length ? {ok: true, say: 'Đã trả mô hình về lúc đầu.'} : {ok: false, say: 'Mô hình này không có nút đặt lại.'};
    }
    case 'turn': {
      const all = q.filter((x) => x.turn);
      all.forEach((h) => h.turn!(a.yaw, a.pitch));
      if (all.length) remember([{do: 'turn', yaw: -a.yaw, pitch: -a.pitch}], group);
      const way = [a.yaw && `sang ${a.yaw > 0 ? 'phải' : 'trái'}`, a.pitch && `để nhìn từ ${a.pitch > 0 ? 'trên xuống' : 'dưới lên'}`].filter(Boolean).join(', ');
      return all.length ? {ok: true, say: `Đã xoay mô hình ${way}.`} : {ok: false, say: 'Mô hình này đang là hình phẳng, không xoay được.'};
    }
    case 'move': {
      const h = q.find((x) => x.move);
      h?.move!(a.dx, a.dy);
      if (h) remember([{do: 'move', dx: -a.dx, dy: -a.dy}], group);
      const way = [a.dy && (a.dy < 0 ? 'lên trên' : 'xuống dưới'), a.dx && `sang ${a.dx > 0 ? 'phải' : 'trái'}`].filter(Boolean).join(', ');
      return h ? {ok: true, say: `Đã đưa mô hình ${way}.`} : {ok: false, say: 'Mô hình này không dời đi được.'};
    }
    case 'zoom': {
      const h = q.find((x) => x.zoom);
      h?.zoom!(a.k);
      if (h) remember([{do: 'zoom', k: 1 / a.k}], group);
      return h ? {ok: true, say: a.k > 1 ? 'Đã phóng to.' : 'Đã thu nhỏ.'} : {ok: false, say: 'Mô hình này không phóng to, thu nhỏ được.'};
    }
    case 'undo':
      return undo();
  }
}

/** Làm lần lượt; chờ mô hình vẽ lại giữa hai việc vì đổi lựa chọn có thể mở ra thanh trượt mới. */
export async function liveRun(acts: ModelAct[]): Promise<{ok: boolean; say: string}[]> {
  const out: {ok: boolean; say: string}[] = [];
  const group: ModelAct[] = [];
  for (const a of acts) {
    if (out.length) await new Promise((r) => setTimeout(r, 60));
    out.push(liveDo(a, group));
  }
  remember(group);
  return out;
}

// ------------------------------------------------------------------ engine tự vẽ điều khiển: đọc thẳng từ trang
const setNative = (el: HTMLInputElement | HTMLSelectElement, v: string) => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles: true}));
};
const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const nameOfField = (el: HTMLElement): string => {
  const own = clean(el.getAttribute('aria-label'));
  if (own) return own;
  const box = el.closest('label') ?? el.parentElement;
  const first = Array.from(box?.children ?? []).find((c) => c !== el && !c.contains(el));
  return clean(first?.textContent) || clean(el.getAttribute('title')) || el.dataset.testid || '';
};
/**
 * Thanh trượt, ô số có `aria-label`, ô chọn, ô đánh dấu, nút bật tắt đang hiện trong `root` (engine không khai điều khiển bằng dữ liệu). Khóa = `data-testid`.
 * Khung `role="group"` có `aria-label` = một lựa chọn gồm các nút bên trong; nút `data-live="run"` (kèm `data-on`) = chạy, dừng.
 */
export function domHandle(root: HTMLElement): Pick<LiveHandle, 'controls' | 'readouts' | 'set' | 'run'> {
  const area = root.querySelector('[data-testid="engine-canvas-container"]') ?? root;
  const ranges = Array.from(area.querySelectorAll<HTMLInputElement>('input[type="range"]:not(:disabled)'));
  const selects = Array.from(area.querySelectorAll<HTMLSelectElement>('select:not(:disabled)'));
  const typed = Array.from(area.querySelectorAll<HTMLInputElement>('input[type="number"][aria-label]:not(:disabled)'));
  const groups = Array.from(area.querySelectorAll<HTMLElement>('[role="group"][aria-label]')).map((g) => ({g, buttons: Array.from(g.querySelectorAll<HTMLButtonElement>('button:not(:disabled):not([data-live])'))})).filter((x) => x.buttons.length);
  const grouped = new Set<Element>(groups.flatMap((x) => x.buttons));
  const textOf = (b: HTMLElement) => clean(b.dataset.say) || clean(b.getAttribute('aria-label')) || clean(b.textContent); // data-say: nút đổi chữ theo trạng thái, tên gọi thì giữ nguyên
  const presses = [
    ...Array.from(area.querySelectorAll<HTMLButtonElement>('button[aria-pressed]:not(:disabled)')).filter((b) => !grouped.has(b) && !/^(theory|narrate|story|scene-view)/.test(b.dataset.testid ?? '') && textOf(b)),
    ...Array.from(area.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:not(:disabled)')),
  ];
  const on = (b: HTMLElement) => ((b as HTMLInputElement).checked || b.getAttribute('aria-pressed') === 'true' ? 1 : 0);
  const run = area.querySelector<HTMLButtonElement>('button[data-live="run"]');
  const key = (el: HTMLElement, i: number) => el.dataset.testid || `${el.tagName}${i}`;
  const controls: LiveControl[] = [
    ...ranges.map((r, i): LiveControl => ({key: key(r, i), label: nameOfField(r), kind: 'number', value: Number(r.value), min: Number(r.min || 0), max: Number(r.max || 100), step: Number(r.step) || undefined, ...(r.getAttribute('aria-valuetext') === 'chưa biết' && {hidden: true})})),
    ...selects.map((r, i): LiveControl => ({key: key(r, i), label: nameOfField(r), kind: 'choice', value: r.value, options: Array.from(r.options).map((o) => [o.value, clean(o.textContent)])})),
    ...presses.map((b, i): LiveControl => ({key: key(b, i), label: b.tagName === 'INPUT' ? nameOfField(b) : textOf(b), kind: 'toggle', value: on(b)})),
    ...typed.map((r, i): LiveControl => ({key: key(r, i), label: nameOfField(r), kind: 'number', value: Number(r.value)})),
    ...groups.map(({g, buttons}, i): LiveControl => {
      const now = buttons.findIndex(on);
      return {key: key(g, i), label: clean(g.getAttribute('aria-label')), kind: 'choice', value: now < 0 ? '' : key(buttons[now], now), options: buttons.map((b, j) => [key(b, j), textOf(b)])};
    }),
  ];
  return {
    controls,
    readouts: Array.from(area.querySelectorAll('[data-testid$="-readouts"] > li')).map((li): [string, string] => {
      const v = li.querySelector('b');
      return [clean(li.textContent).slice(0, clean(li.textContent).length - clean(v?.textContent).length).trim(), clean(v?.textContent)];
    }).filter(([l, v]) => l && v),
    set: (k, v) => {
      const r = [ranges, selects, typed].flatMap((list) => list.filter((el, i) => key(el, i) === k))[0];
      if (r) return setNative(r, String(v));
      const g = groups.find((x, i) => key(x.g, i) === k);
      if (g) return g.buttons.find((b, j) => key(b, j) === v)?.click();
      const b = presses.find((el, i) => key(el, i) === k);
      if (b && on(b) !== Number(v)) b.click();
    },
    ...(run && {going: run.dataset.on === 'true', run: (go: boolean) => void ((run.dataset.on === 'true') !== go && run.click())}),
  };
}

/** Các số đo hiện tại thành một câu đọc. */
export const readoutsText = (st: LiveState): string => speechText(st.readouts.map(([l, v]) => `${l}: ${v}`).join('. '));
