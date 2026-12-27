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
  /** chạy (true), dừng (false) */
  run?: (on: boolean) => void;
  reset?: () => void;
}
export type ModelAct = {do: 'set'; key: string; value: number | string} | {do: 'mark'; part: string} | {do: 'clear'} | {do: 'run'; on: boolean} | {do: 'reset'};
export interface LiveState {
  id: string;
  title: string;
  controls: LiveControl[];
  readouts: [string, string][];
  parts: LivePart[];
  names: string[];
  canRun: boolean;
  /** mã để tìm lời mô tả, mã khai riêng đứng trước */
  stories: string[];
  tell?: string;
  why?: string;
}

const handles = new Set<() => LiveHandle>();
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
    stories: [...q.flatMap((h) => h.story ?? []), ...q.map((h) => h.id)],
    tell: q.find((h) => h.tell)?.tell!(),
    why: q.find((h) => h.why)?.why,
  };
}

const viNum = (v: number) => v.toLocaleString('vi-VN', {maximumFractionDigits: 3});
export const controlText = (c: LiveControl, v: number | string = c.value): string =>
  c.hidden && v === c.value ? 'chưa biết' : c.kind === 'number' ? `${viNum(Number(v))}${c.unit ? ` ${c.unit}` : ''}` : c.kind === 'toggle' ? (Number(v) ? 'bật' : 'tắt') : c.options?.find(([k]) => k === String(v))?.[1] ?? String(v);

/** Giá trị hợp lệ gần nhất cho một điều khiển; null = không hiểu / không có lựa chọn đó. */
export function fitControl(c: LiveControl, v: number | string): number | string | null {
  if (c.kind === 'choice') return c.options?.find(([k, l]) => k === String(v) || l === String(v))?.[0] ?? null;
  const n = typeof v === 'number' ? v : v === 'bật' ? 1 : v === 'tắt' ? 0 : Number(v);
  if (!Number.isFinite(n)) return null;
  if (c.kind === 'toggle') return n ? 1 : 0;
  const [lo, hi, st] = [c.min ?? -Infinity, c.max ?? Infinity, c.step || 0];
  const near = st ? Math.round((n - (c.min ?? 0)) / st) * st + (c.min ?? 0) : n;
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

/** Làm một việc trên mô hình đang mở; `say` = câu báo lại (hiện và đọc). */
export function liveDo(a: ModelAct): {ok: boolean; say: string} {
  const q = [...handles].map((f) => f());
  if (!q.length) return {ok: false, say: 'Trên bảng chưa có mô hình nào đang mở.'};
  switch (a.do) {
    case 'set': {
      const h = q.find((x) => x.set && x.controls?.some((c) => c.key === a.key));
      const c = h?.controls!.find((x) => x.key === a.key);
      const v = c ? fitControl(c, a.value) : null;
      if (!h || !c || v === null) return {ok: false, say: 'Mô hình này không có điều khiển đó.'};
      h.set!(a.key, v);
      const cut = c.kind === 'number' && typeof a.value === 'number' && (a.value > c.max! || a.value < c.min!);
      return {ok: true, say: `${c.label}: ${controlText(c, v)}${cut ? ` (thang chỉ từ ${viNum(c.min!)} đến ${viNum(c.max!)})` : ''}`};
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
    case 'reset': {
      const all = q.filter((x) => x.reset);
      all.forEach((h) => h.reset!());
      return all.length ? {ok: true, say: 'Đã trả mô hình về lúc đầu.'} : {ok: false, say: 'Mô hình này không có nút đặt lại.'};
    }
  }
}

/** Làm lần lượt; chờ mô hình vẽ lại giữa hai việc vì đổi lựa chọn có thể mở ra thanh trượt mới. */
export async function liveRun(acts: ModelAct[]): Promise<{ok: boolean; say: string}[]> {
  const out: {ok: boolean; say: string}[] = [];
  for (const a of acts) {
    if (out.length) await new Promise((r) => setTimeout(r, 60));
    out.push(liveDo(a));
  }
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
/** Thanh trượt, ô chọn, nút bật tắt đang hiện trong `root` (engine không khai điều khiển bằng dữ liệu). Khóa = `data-testid`. */
export function domHandle(root: HTMLElement): Pick<LiveHandle, 'controls' | 'readouts' | 'set'> {
  const area = root.querySelector('[data-testid="engine-canvas-container"]') ?? root;
  const ranges = Array.from(area.querySelectorAll<HTMLInputElement>('input[type="range"]:not(:disabled)'));
  const selects = Array.from(area.querySelectorAll<HTMLSelectElement>('select:not(:disabled)'));
  const presses = Array.from(area.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')).filter((b) => !/^(theory|narrate|story|scene-view)/.test(b.dataset.testid ?? '') && clean(b.textContent));
  const key = (el: HTMLElement, i: number) => el.dataset.testid || `${el.tagName}${i}`;
  const controls: LiveControl[] = [
    ...ranges.map((r, i): LiveControl => ({key: key(r, i), label: nameOfField(r), kind: 'number', value: Number(r.value), min: Number(r.min || 0), max: Number(r.max || 100), step: Number(r.step) || undefined, ...(r.getAttribute('aria-valuetext') === 'chưa biết' && {hidden: true})})),
    ...selects.map((r, i): LiveControl => ({key: key(r, i), label: nameOfField(r), kind: 'choice', value: r.value, options: Array.from(r.options).map((o) => [o.value, clean(o.textContent)])})),
    ...presses.map((b, i): LiveControl => ({key: key(b, i), label: clean(b.textContent), kind: 'toggle', value: b.getAttribute('aria-pressed') === 'true' ? 1 : 0})),
  ];
  return {
    controls,
    readouts: Array.from(area.querySelectorAll('[data-testid$="-readouts"] > li')).map((li): [string, string] => {
      const v = li.querySelector('b');
      return [clean(li.textContent).slice(0, clean(li.textContent).length - clean(v?.textContent).length).trim(), clean(v?.textContent)];
    }).filter(([l, v]) => l && v),
    set: (k, v) => {
      const r = [...ranges, ...selects].find((el, i) => key(el, el.tagName === 'SELECT' ? i - ranges.length : i) === k);
      if (r) return setNative(r, String(v));
      const b = presses.find((el, i) => key(el, i) === k);
      if (b && (b.getAttribute('aria-pressed') === 'true' ? 1 : 0) !== Number(v)) b.click();
    },
  };
}

/** Các số đo hiện tại thành một câu đọc. */
export const readoutsText = (st: LiveState): string => speechText(st.readouts.map(([l, v]) => `${l}: ${v}`).join('. '));
