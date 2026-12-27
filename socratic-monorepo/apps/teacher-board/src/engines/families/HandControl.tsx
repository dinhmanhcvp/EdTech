'use client';
import React, {useEffect, useRef, useState} from 'react';
import {driveRange, HAND_MOVE_PX, handBus, handFocus, handGrab, loadChalkFrame, type GrabTarget, type HandPos} from '../../utils/chalkFrame';
import type {Grip, P, S, SceneData, Shape} from '../../utils/presets/types';
import type {Grab3} from './Stage3D';
import {chalkHold, gripUnder, inHold, type ChalkHold, type InkGrip} from '../../utils/chalkHold';
import {snapToControl} from '../../utils/voice/useVoiceParams';

export interface HandTarget {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  /** trị số đang đặt kèm đơn vị, hiện ngay trên nút (tab Khung không có thanh trượt) */
  shown?: string;
}

/** thanh trượt (theo data-testid) của đại lượng key: `…-<key>`, con trỏ `…-cursor` cho đích `__…` */
const owns = (id: string, key: string) => id.endsWith(`-${key}`) || (id.endsWith('-cursor') && key.startsWith('__'));
/** thanh trượt của key trong cùng mô phỏng với `me` (không lấn sang mô phỏng khác có ô tay riêng) */
const rangeFor = (me: HTMLElement, key: string): HTMLInputElement | undefined => {
  for (let a = me.parentElement; a && a.querySelectorAll('[data-testid="scene-hand"]').length === 1; a = a.parentElement) {
    const r = Array.from(a.querySelectorAll<HTMLInputElement>('input[type="range"]')).find((x) => owns(x.dataset.testid ?? '', key));
    if (r) return r;
  }
};

/**
 * Vùng tay = khung mô phỏng trên màn (màn khớp 1:1 với bảng sau hiệu chỉnh): lượt tay bắt đầu trong khung mới điều khiển,
 * và chạy theo bề ngang của khung (mép trái khung = nhỏ nhất). Không đo được khung (chưa vẽ) → theo handFocus như cũ.
 */
const zoneRect = (el: Element | null | undefined): DOMRect | null => {
  const r = el?.closest('[data-testid="simulation-widget"]')?.getBoundingClientRect();
  return r && r.width > 0 && r.height > 0 ? r : null;
};
const inZone = (z: DOMRect, h: HandPos) => {
  const x = h.u * window.innerWidth;
  const y = h.v * window.innerHeight;
  return x >= z.left && x <= z.right && y >= z.top && y <= z.bottom;
};
const uIn = (z: DOMRect | null, h: HandPos) => (z ? Math.min(1, Math.max(0, (h.u * window.innerWidth - z.left) / z.width)) : h.u);

/** nhãn đại lượng to cho bảng phấn (thay thanh trượt): chạm giữ để chọn (PICK_SEL trong chalkFrame) */
const Chips: React.FC<{items: {key: string; label: string; shown?: string}[]; cur: string; down: boolean; pick: (k: string) => void}> = ({items, cur, down, pick}) => (
  <div className="flex flex-wrap items-center gap-2 text-sm text-[#4B473D]">
    <span className={`h-3 w-3 shrink-0 rounded-full ${down ? 'bg-[#F59E0B]' : 'bg-[#1D1B16]/20'}`} />
    Tay ↔
    {items.map((q) => (
      <button
        key={q.key}
        type="button"
        data-testid={`hand-pick-${q.key}`}
        aria-pressed={q.key === cur}
        onClick={() => pick(q.key)}
        className={`rounded-full border px-4 py-2 text-base font-semibold ${q.key === cur ? 'border-[#F59E0B] bg-[#F59E0B] text-[#1D1B16]' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}
      >
        {q.label}
        {q.shown && <span className="ml-1.5 font-mono font-medium tabular-nums">{q.shown}</span>}
      </button>
    ))}
  </div>
);

/**
 * Khung cảm ứng trên bảng phấn: tay / vật rê ngang trong khung mô hình → đại lượng đã chọn chạy từ nhỏ nhất (mép trái) tới lớn nhất (mép phải).
 * Chỉ hiện khi bật chế độ bảng phấn (/khung). Giá trị kẹp thang và làm tròn theo bước như khi kéo thanh trượt.
 */
/** Đang dùng khung cảm ứng bảng phấn (theo cài đặt đã lưu). */
export function useChalkOn(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(loadChalkFrame().on), []);
  return on;
}

export const HandControl: React.FC<{targets: HandTarget[]; set: (key: string, v: number) => void; initial?: string; onPick?: (key: string) => void}> = ({targets, set, initial, onPick}) => {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(loadChalkFrame().on), []);
  const [key, setKey] = useState(initial ?? targets[0]?.key ?? '');
  const [down, setDown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef({key, set, targets, onPick});
  ref.current = {key, set, targets, onPick};
  useEffect(() => {
    if (!on) return;
    let saved: {key: string; v: number} | null = null;
    let was = false;
    let own = false;
    // tay đặt lên hình vẽ phấn của mô hình này: chạy theo bề ngang hình vẽ, không cần tìm khung mô hình trên bảng đen
    let ink: ChalkHold | null = null;
    const px = (h: HandPos): [number, number] => [h.u * window.innerWidth, h.v * window.innerHeight];
    const uInk = (q: ChalkHold, h: HandPos) => Math.min(1, Math.max(0, (q.toInk(...px(h)).x - q.box.x0) / (q.box.x1 - q.box.x0 || 1)));
    return handBus.subscribe((h) => {
      if (h.cancel) {
        // hóa ra là tay tì để viết: trả về như trước khi tay đặt xuống
        if (own && saved) ref.current.set(saved.key, saved.v);
        saved = null;
        was = false;
        if (own) setDown(false);
        return;
      }
      const z = zoneRect(box.current);
      if (h.down && !was) {
        // nhiều mô phỏng trên bảng: lượt tay thuộc khung mô hình nó đặt vào (không đo được khung: cái dùng gần nhất)
        const f = handFocus.el;
        const q = chalkHold(box.current?.closest<HTMLElement>('[data-preset]')?.dataset.preset ?? '-');
        ink = q && inHold(q, ...px(h)) ? q : null;
        own = !!ink || (z ? inZone(z, h) : !(f && f.isConnected && box.current && !f.contains(box.current)));
      }
      was = h.down;
      if (!own) return;
      setDown(h.down);
      const t = ref.current.targets.find((q) => q.key === ref.current.key);
      if (!t) return;
      if (h.down && !saved) {
        const r = box.current ? rangeFor(box.current, t.key) : undefined;
        saved = r ? {key: t.key, v: Number(r.value)} : null;
      }
      if (!h.down) saved = null;
      ref.current.set(t.key, snapToControl(t, t.min + (ink ? uInk(ink, h) : uIn(z, h)) * (t.max - t.min)));
    });
  }, [on]);
  useEffect(() => {
    if (!on) return;
    // chạm (hay kéo) một thanh trượt của chính mô phỏng này → tay chuyển sang đại lượng đó
    const pick = (e: Event) => {
      const r = e.target as HTMLInputElement;
      const me = box.current;
      if (r?.type !== 'range' || !me) return;
      let a: HTMLElement | null = me;
      while (a && !a.contains(r)) a = a.parentElement;
      if (!a || a.querySelectorAll('[data-testid="scene-hand"]').length !== 1) return;
      const id = r.dataset.testid ?? '';
      const t = ref.current.targets.find((q) => owns(id, q.key));
      if (t) setKey(t.key), ref.current.onPick?.(t.key);
    };
    document.addEventListener('pointerdown', pick, true);
    document.addEventListener('input', pick, true);
    return () => {
      document.removeEventListener('pointerdown', pick, true);
      document.removeEventListener('input', pick, true);
    };
  }, [on]);
  if (!on || !targets.length) return null;
  return (
    <div ref={box} data-testid="scene-hand" data-key={key}>
      <Chips items={targets} cur={key} down={down} pick={(k) => (setKey(k), onPick?.(k))} />
    </div>
  );
};

/** tên đại lượng của thanh trượt: nhãn label → nút "Giảm …" cạnh thanh → chữ đầu tiên (không phải số) trong ô tham số */
const rangeName = (r: HTMLInputElement): string => {
  const fromLabel = r.closest('label')?.querySelector('span')?.textContent;
  if (fromLabel?.trim()) return fromLabel.trim();
  const minus = r.parentElement?.querySelector('button[aria-label^="Giảm "]')?.getAttribute('aria-label');
  if (minus) return minus.slice(5).trim();
  for (let el = r.parentElement, i = 0; el && i < 3; el = el.parentElement, i++) {
    const s = Array.from(el.querySelectorAll('span')).map((x) => x.textContent?.trim() ?? '').find((t) => t.length > 1 && !/^[-−\d.,\s]+/.test(t));
    if (s) return s;
  }
  return r.getAttribute('aria-label') || 'thanh trượt';
};

/**
 * Mọi mô phỏng có thanh trượt gốc (không có HandControl riêng): tay trên bảng phấn kéo thanh đã chọn (nhãn to, hay thanh vừa chạm), chưa chọn thì thanh đầu.
 * Gắn trong khung mô phỏng; lượt tay đặt vào khung (hay khung dùng gần nhất khi chưa đo được khung) mới nhận tay.
 */
export const HandRangeDriver: React.FC<{root: React.RefObject<HTMLElement | null>}> = ({root}) => {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(loadChalkFrame().on), []);
  const [items, setItems] = useState<{key: string; label: string}[]>([]);
  const [cur, setCur] = useState('0');
  const [down, setDown] = useState(false);
  const pickRef = useRef<(k: string) => void>(() => {});
  useEffect(() => {
    const el = root.current;
    if (!on || !el) return;
    const ranges = () => (el.querySelector('[data-testid="scene-hand"]') ? [] : Array.from(el.querySelectorAll<HTMLInputElement>('input[type="range"]:not(:disabled)')));
    let last: HTMLInputElement | null = null;
    let known: HTMLInputElement[] = [];
    const refresh = () => {
      const rs = ranges();
      known = rs;
      setItems(rs.map((r, i) => ({key: String(i), label: rangeName(r)})));
      setCur(String(Math.max(0, last ? rs.indexOf(last) : 0)));
    };
    pickRef.current = (k) => {
      last = ranges()[Number(k)] ?? last;
      setCur(k);
    };
    // mô hình nạp chậm (3D, engine tải sau) hay đổi chế độ: thanh trượt / HandControl riêng xuất hiện sau → xem lại
    let later: ReturnType<typeof setTimeout> | null = setTimeout(() => ((later = null), refresh()), 300);
    const watch = new MutationObserver(() => {
      later ??= setTimeout(() => {
        later = null;
        const rs = ranges();
        if (rs.length !== known.length || rs.some((r, i) => r !== known[i])) refresh();
      }, 300);
    });
    watch.observe(el, {childList: true, subtree: true});
    handFocus.el = el;
    const focus = (e: Event) => {
      handFocus.el = el;
      const t = e.target as HTMLInputElement;
      if (t?.type === 'range') {
        last = t;
        refresh();
      }
    };
    el.addEventListener('pointerdown', focus, true);
    el.addEventListener('input', focus, true);
    let saved: {r: HTMLInputElement; v: number} | null = null;
    let was = false;
    let own = false;
    const off = handBus.subscribe((h) => {
      if (el.querySelector('[data-testid="scene-hand"]')) return;
      if (h.cancel) {
        // tay tì để viết: thanh về như cũ
        if (own && saved?.r.isConnected) driveRange(saved.r, (saved.v - Number(saved.r.min || 0)) / ((Number(saved.r.max || 100) - Number(saved.r.min || 0)) || 1));
        saved = null;
        was = false;
        if (own) setDown(false);
        return;
      }
      const z = zoneRect(el);
      if (h.down && !was) own = z ? inZone(z, h) : handFocus.el === el;
      was = h.down;
      if (!own) return;
      setDown(h.down);
      const r = last?.isConnected ? last : ranges()[0];
      if (!r) return;
      if (h.down && !saved) saved = {r, v: Number(r.value)};
      if (!h.down) saved = null;
      if (last !== r) {
        last = r;
        refresh();
      }
      driveRange(r, uIn(z, h));
    });
    return () => {
      if (later) clearTimeout(later);
      watch.disconnect();
      off();
      el.removeEventListener('pointerdown', focus, true);
      el.removeEventListener('input', focus, true);
      if (handFocus.el === el) handFocus.el = null;
    };
  }, [on, root]);
  if (!on || !items.length) return null;
  return (
    <div className="px-3 pb-2" data-testid="hand-range">
      <Chips items={items} cur={cur} down={down} pick={(k) => pickRef.current(k)} />
    </div>
  );
};

/**
 * Tay đặt ở (x, y) không trúng vật nào thì vật của mô hình chứa `el` có đi theo tay không: đặt trong khung mô hình nào thì mô hình đó,
 * đặt trên hình phấn của mô hình nào thì mô hình đó, đặt chỗ khác trên bảng thì mô hình dùng gần nhất (không rõ thì cái mở sau cùng).
 */
export function reaches(el: Element | null | undefined, x: number, y: number, id?: string): boolean {
  if (!el) return false;
  const mine = el.closest('[data-testid="simulation-widget"]');
  if (!mine) return true;
  const all = Array.from(document.querySelectorAll('[data-testid="simulation-widget"]'));
  const under = all.filter((w) => {
    const r = w.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
  if (under.length) return under[under.length - 1] === mine;
  const h = chalkHold();
  if (h && id && inHold(h, x, y)) return h.id === id;
  const f = handFocus.el?.isConnected ? handFocus.el.closest('[data-testid="simulation-widget"]') : null;
  return (f ?? all[all.length - 1]) === mine;
}

export interface HoldOpts {
  /** phần tử của mô hình (để biết tay đặt trong khung nào) */
  box: React.RefObject<Element | null>;
  /** vật đang ở đâu trên màn (px); null = không có vật */
  spot: () => [number, number] | null;
  start?: () => void;
  /** đưa vật tới (x, y) px màn hình */
  move: (x: number, y: number) => void;
  end?: () => void;
  cancel: () => void;
  /** false: đặt tay ngoài vật thì không kéo từ xa (thầy đang chọn đại lượng khác) */
  far?: boolean;
}
/** Vật cầm của một mô hình không phải SceneLab: tay đặt gần vật, hoặc đặt chỗ khác rồi kéo, vật đi theo tay (giữ khoảng lệch lúc đặt). */
export function holdTarget(get: () => HoldOpts): GrabTarget {
  let off: [number, number] = [0, 0];
  return {
    hit: (x, y) => {
      const q = get().spot();
      const d = q ? Math.hypot(q[0] - x, q[1] - y) : Infinity;
      return d < GRIP_HIT_PX ? d : null;
    },
    reach: (x, y) => (get().far !== false && reaches(get().box.current, x, y) ? get().spot() : null),
    spot: () => get().spot(),
    start: (x, y) => {
      const q = get().spot();
      off = q ? [q[0] - x, q[1] - y] : [0, 0];
      get().start?.();
    },
    move: (x, y) => get().move(x + off[0], y + off[1]),
    end: () => get().end?.(),
    cancel: () => get().cancel(),
  };
}
export function useHold(o: HoldOpts) {
  const live = useRef(o);
  live.current = o;
  useEffect(() => handGrab.add(holdTarget(() => live.current)), []);
}
/** điểm viewBox của svg → px màn hình, và ngược lại */
export const toScreen = (svg: SVGSVGElement | null | undefined, x: number, y: number): [number, number] | null => {
  const m = svg?.getScreenCTM();
  return m ? [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f] : null;
};
export const toView = (svg: SVGSVGElement | null | undefined, x: number, y: number): [number, number] | null => {
  const m = svg?.getScreenCTM()?.inverse();
  return m ? [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f] : null;
};
/** vòng cam đánh dấu vật cầm trên hình (chỉ vẽ khi bật bảng phấn); `sub` = vật phụ: vòng nhỏ, không chữ (nhiều chữ đè nhau) */
export const GripRing: React.FC<{x: number; y: number; name?: string; r?: number; sub?: boolean}> = ({x, y, name, r = 20, sub}) => sub ? (
  <circle data-testid="scene-grip-sub" pointerEvents="none" cx={x} cy={y} r={11} fill="none" stroke="#F59E0B" strokeWidth={2} strokeDasharray="4 3" />
) : (
  <g data-testid="scene-grip" pointerEvents="none">
    <circle cx={x} cy={y} r={r + 4} fill="#F59E0B" opacity={0.14}>
      <animate attributeName="r" values={`${r};${r + 10};${r}`} dur="1.6s" repeatCount="indefinite" />
    </circle>
    <circle cx={x} cy={y} r={r} fill="none" stroke="#F59E0B" strokeWidth={3} strokeDasharray="7 4" />
    {name !== '' && <text x={x < 60 ? 6 : x > 500 ? Math.max(x + r, 554) : x} y={y - r - 8 < 12 ? y + r + 16 : y - r - 8} textAnchor={x < 60 ? 'start' : x > 500 ? 'end' : 'middle'} fontSize={12} fontWeight={700} fill="#B45309" stroke="#FBF9F4" strokeWidth={3} paintOrder="stroke">
      cầm {name ?? 'ở đây'}
    </text>}
  </g>
);

/** khay thẻ dưới hình (chỉ khi bật bảng phấn): thẻ đang chọn nhấc lên, có vòng cam */
export const Tray: React.FC<{svgRef: React.RefObject<SVGSVGElement>; options: [string, string][]; value: string; name?: string}> = ({svgRef, options, value, name}) => {
  const b = trayBox(options.length);
  return (
    <div data-testid="scene-tray">
      <p className="mb-1 text-xs font-semibold text-[#B45309]">Cầm {name ?? 'thẻ'} đưa sang thẻ khác</p>
      <svg ref={svgRef} viewBox={`0 0 560 ${b.h}`} className="w-full rounded-xl border border-[#1D1B16]/15 bg-[#EEEAE0]">
        {options.map(([v, label], i) => {
          const [x, y] = b.at(i);
          const on = v === value;
          return (
            <g key={v} transform={`translate(${x} ${on ? y - 2 : y})`} data-on={on || undefined}>
              <rect x={-b.w / 2 + 4} y={-18} width={b.w - 8} height={36} rx={8} fill={on ? '#FFF1D6' : '#FBF9F4'} stroke={on ? '#F59E0B' : '#1D1B1640'} strokeWidth={on ? 3 : 1} />
              <text textAnchor="middle" y={4} fontSize={12} fontWeight={on ? 700 : 500} fill="#1D1B16" textLength={label.length * 6.4 > b.w - 16 ? b.w - 16 : undefined} lengthAdjust="spacingAndGlyphs">{label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/** bán kính trúng vòng cầm (px màn hình): bàn tay to, đặt gần vật là cầm được */
export const GRIP_HIT_PX = 90;

/** tâm dấu `gripMark` trong các hình đã vẽ */
export function gripInShapes(shapes: Shape[]): [number, number] | null {
  const m = shapes.find((q) => 'grip' in q && q.grip);
  return m && m.t === 'circle' ? [m.cx, m.cy] : null;
}
/** khay thẻ của một lựa chọn: rộng 560, mỗi hàng tối đa 5 thẻ; trả chỗ của thẻ thứ i và cỡ khay */
export const trayBox = (n: number) => {
  const rows = Math.ceil(n / 5);
  const cols = Math.ceil(n / rows);
  return {w: 560 / cols, h: rows * 44 + 4, at: (i: number): [number, number] => [((i % cols) + 0.5) * (560 / cols), 24 + 44 * Math.floor(i / cols)]};
};
export const trayOptions = (data: Pick<SceneData, 'choices'>, g: Grip): [string, string][] =>
  (data.choices?.find((q) => q.key === g.key)?.options ?? []).filter(([v]) => g.when?.[0] !== g.key || g.when[1].includes(v));
/** vị trí vật cầm (viewBox): `grip.at`, không có thì dấu `gripMark` trong hình vẽ */
export function gripPoint(data: Pick<SceneData, 'grip' | 'draw' | 'choices'>, p: P, s: S, t: number, g: Grip | undefined = data.grip): [number, number] | null {
  if (!g) return null;
  if (g.tray) {
    const opts = trayOptions(data, g);
    const i = opts.findIndex(([v]) => v === s[g.key]);
    return i < 0 ? null : trayBox(opts.length).at(i);
  }
  return g.at ? g.at(p, s, t) : gripInShapes(data.draw(p, t, s));
}
/** các vật cầm của nội dung đang chọn, vật chính đứng đầu */
export const gripsOf = (data: Pick<SceneData, 'grip'>, s: S): Grip[] => (data.grip ? [data.grip, ...(data.grip.alt ?? [])].filter((g) => !g.when || g.when[1].includes(s[g.when[0]])) : []);

/** giá trị trong thang của thanh trượt làm `dist` nhỏ nhất: dò thưa cả thang, rồi dò kĩ quanh chỗ gần nhất */
export function nearestValue(sl: {min: number; max: number; step: number}, from: number, dist: (v: number) => number): number {
  const span = sl.max - sl.min;
  const n = Math.min(61, Math.max(2, Math.round(span / sl.step) + 1));
  let best = from;
  let bd = Infinity;
  for (let i = 0; i < n; i++) {
    const v = sl.min + (span * i) / (n - 1);
    const d = dist(v);
    if (d < bd) [bd, best] = [d, v];
  }
  const h = span / (n - 1);
  const mid = best;
  for (let i = -10; i <= 10; i++) {
    const v = Math.min(sl.max, Math.max(sl.min, mid + (h * i) / 10));
    const d = dist(v);
    if (d < bd) [bd, best] = [d, v];
  }
  return best;
}

/** giá trị của `key` (trong thang thanh trượt) đưa vật cầm tới gần điểm `pt` (toạ độ viewBox) nhất */
export function solveGrip(data: Pick<SceneData, 'sliders' | 'choices' | 'grip' | 'draw'>, p: P, s: S, pt: [number, number], t = 0, g: Grip | undefined = data.grip): number | null {
  const sl = g && data.sliders?.find((q) => q.key === g.key);
  if (!g || !sl) return null;
  return nearestValue(sl, Number(p[g.key]), (v) => {
    const q = gripPoint(data, {...p, [g.key]: v}, s, t, g);
    return q ? (q[0] - pt[0]) ** 2 + (q[1] - pt[1]) ** 2 : Infinity;
  });
}

/** mọi đại lượng / lựa chọn mà vật `g` điều khiển, khi đưa vật tới gần `pt` nhất */
export function solveGripAll(data: Pick<SceneData, 'sliders' | 'choices' | 'grip' | 'draw'>, p: P, s: S, pt: [number, number], t: number, g: Grip): Record<string, number | string> {
  const near = (q: [number, number] | null) => (q ? (q[0] - pt[0]) ** 2 + (q[1] - pt[1]) ** 2 : Infinity);
  const [a, b] = [g.key, g.key2].map((k) => data.sliders?.find((q) => q.key === k));
  if (!a) {
    let best: string | null = null;
    let bd = Infinity;
    for (const [v] of trayOptions(data, g)) {
      const d = near(gripPoint(data, p, {...s, [g.key]: v}, t, g));
      if (d < bd) [bd, best] = [d, v];
    }
    return best === null ? {} : {[g.key]: best};
  }
  if (!b) {
    const v = solveGrip(data, p, s, pt, t, g);
    return v === null ? {} : {[g.key]: v};
  }
  // hai chiều: dò lưới thưa cả hai thang rồi dò kĩ quanh chỗ gần nhất
  let best = [p[a.key], p[b.key]];
  let bd = Infinity;
  const scan = (q: typeof a, mid: number | null, h: number): number[] => {
    if (mid !== null) return Array.from({length: 21}, (_, i) => Math.min(q.max, Math.max(q.min, mid + (h * (i - 10)) / 10)));
    const n = Math.min(41, Math.round((q.max - q.min) / q.step) + 1);
    return Array.from({length: n}, (_, i) => q.min + ((q.max - q.min) * i) / Math.max(1, n - 1));
  };
  const go = (xs: number[], ys: number[]) => {
    for (const x of xs)
      for (const y of ys) {
        const d = near(gripPoint(data, {...p, [a.key]: x, [b.key]: y}, s, t, g));
        if (d < bd) [bd, best] = [d, [x, y]];
      }
  };
  go(scan(a, null, 0), scan(b, null, 0));
  go(scan(a, best[0], (a.max - a.min) / 40), scan(b, best[1], (b.max - b.min) / 40));
  return bd === Infinity ? {} : {[a.key]: best[0], [b.key]: best[1]};
}

/**
 * Bảng phấn, hình chọn bộ phận (sơ đồ cơ thể): bản 2D tay rê = chỉ (bộ phận dưới tay sáng lên), nhấc tay = chọn bộ phận đó;
 * bản 3D tay rê = xoay mô hình, đặt rồi nhấc tại chỗ = chọn bộ phận dưới tay. Tay tì để viết: thôi, không chọn gì.
 */
export const POINT_MOVE_PX = 20;
export type HandPointOpts = {in3d: boolean; box: React.RefObject<Element | null>; grab3: React.MutableRefObject<Grab3 | null>; partAt: (x: number, y: number) => string | null; hover: (id: string | null) => void; pick: (id: string | null) => void};
export function handPointTarget(get: () => HandPointOpts): GrabTarget {
  let from: [number, number] = [0, 0];
  let last: [number, number] = [0, 0];
  let moved = false;
  let spinning = false;
  const inBox = (x: number, y: number) => {
    const r = get().box.current?.getBoundingClientRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const stop = () => {
    if (spinning) get().grab3.current?.end();
    spinning = false;
    get().hover(null);
  };
  return {
    // cả hình là vật cầm, nhưng nhường vật kéo thật (nếu có) ở gần hơn
    hit: (x, y) => (inBox(x, y) ? GRIP_HIT_PX - 1 : null),
    // tay đặt ngoài hình: que chỉ bắt đầu từ giữa hình
    reach: (x, y) => {
      if (!reaches(get().box.current, x, y)) return null;
      const r = get().box.current!.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    },
    spot: () => last,
    start: (x, y) => {
      from = last = [x, y];
      moved = spinning = false;
      if (!get().in3d) get().hover(get().partAt(x, y));
    },
    move: (x, y) => {
      last = [x, y];
      if (!moved && Math.hypot(x - from[0], y - from[1]) > POINT_MOVE_PX) moved = true;
      const {in3d, grab3, partAt, hover} = get();
      if (!in3d) return hover(partAt(x, y));
      if (!moved) return;
      if (!spinning) {
        grab3.current?.start(from[0], from[1], true);
        spinning = true;
      }
      grab3.current?.move(x, y);
    },
    end: () => {
      const {in3d, grab3, partAt, pick} = get();
      // 3D đã xoay thì không chọn; 2D chọn bộ phận dưới chỗ nhấc tay
      const id = in3d ? (moved ? null : grab3.current?.pick(from[0], from[1]) ?? null) : partAt(...(moved ? last : from));
      stop();
      if (id) pick(id);
    },
    cancel: stop,
  };
}
export function useHandPoint(o: HandPointOpts) {
  const live = useRef(o);
  live.current = o;
  useEffect(() => handGrab.add(handPointTarget(() => live.current)), []);
}

/** cầm (on) / buông vật g; `undo`: hóa ra là tay tì để viết, mọi thứ phải về như trước khi cầm */
type OnHold = (g: Grip, on: boolean, undo?: boolean) => void;
/** sổ dùng chung của các tay trên một mô hình: đại lượng đang có tay giữ, và mọi đại lượng tay khác đã giữ kể từ lúc cầm vật 3D */
type Busy = {taken: Set<string>; seen: Set<string>};
const newBusy = (): Busy => ({taken: new Set(), seen: new Set()});
const keep = (b: Busy, keys: string[]) => keys.forEach((k) => (b.taken.add(k), b.seen.add(k)));

/**
 * Vật cầm là HÌNH PHẤN trên bảng (chalkHold): lõi, vật, tia sáng đã vẽ. Tay ở đâu trên hình vẽ thì vật trong mô hình ở đúng chỗ đó.
 * Tay nằm yên thì không đổi gì (có thể đang tì để ghi chú lên hình).
 */
export function chalkHoldTarget(get: () => {id: string; data: Pick<SceneData, 'sliders' | 'grip'>; p: P; s?: S; set: (key: string, v: number | string) => void; onHold?: OnHold}, busy: Busy = newBusy()): GrabTarget {
  const {taken} = busy;
  type Vals = Record<string, number | string>;
  let held: {h: ChalkHold; from: [number, number]; go: (x: number, y: number) => Vals; was: Vals; touched: Set<string>; keys: string[]; g: Grip | undefined; moved: boolean} | null = null;
  /** các đại lượng vật này đổi (vật đứng yên thì `move` trả đúng giá trị đang có) */
  const keysOf = (h: ChalkHold, item: InkGrip, x: number, y: number) => Object.keys(item.move(h.toInk(x, y), h.toInk(x, y), {...get().p, ...get().s}));
  const free = (ks: string[]) => ks.every((k) => held?.keys.includes(k) || !taken.has(k));
  const release = () => {
    held?.keys.forEach((k) => taken.delete(k));
    held = null;
  };
  const find = (x: number, y: number): {h: ChalkHold; item: InkGrip | null} | null => {
    const {id, data} = get();
    const h = chalkHold(id);
    if (!h) return null;
    const item = gripUnder(h, x, y, (g) => free(keysOf(h, g, x, y)));
    return item || (data.grip && h.value && free([data.grip.key]) && inHold(h, x, y)) ? {h, item} : null;
  };
  return {
    onChalk: true,
    fork: () => chalkHoldTarget(get, busy),
    hit: (x, y) => (find(x, y) ? 0 : null),
    start: (x, y) => {
      const f = find(x, y);
      if (!f) return;
      const {h, item} = f;
      const {data, p, s} = get();
      const was: Vals = {...p, ...s};
      const base = {h, was, touched: new Set<string>(), moved: false, from: [x, y] as [number, number]};
      if (item) {
        const a = h.toInk(x, y);
        const keys = keysOf(h, item, x, y);
        // hai vật trên hình phấn: vật phụ không được làm mô hình tưởng là vật chính đang bị cầm
        held = {...base, keys, g: data.grip, go: (u, v) => item.move(h.toInk(u, v), a, was)};
        keep(busy, keys);
        return;
      }
      if (!h.value || !data.grip) return;
      const {value, half = 0} = h;
      const key = data.grip.key;
      const v = value(h.toInk(x, y));
      const drawn = data.sliders?.find((q) => q.key === key)?.value ?? p[key];
      // cầm vào thân vật (chỗ nó đang ở, hoặc chỗ đã vẽ): giữ khoảng lệch; đặt chỗ khác: vật tới ngay dưới tay
      const c = [p[key], drawn].find((q) => half > 0 && Math.abs(q - v) <= half);
      const off = c === undefined ? 0 : c - v;
      held = {...base, keys: [key], g: data.grip, go: (u, w) => ({[key]: value(h.toInk(u, w)) + off})};
      keep(busy, [key]);
    },
    move: (x, y) => {
      if (!held) return;
      if (!held.moved && Math.hypot(x - held.from[0], y - held.from[1]) >= HAND_MOVE_PX) {
        held.moved = true;
        if (held.g) get().onHold?.(held.g, true);
      }
      if (!held.moved) return;
      for (const [k, v] of Object.entries(held.go(x, y))) {
        if (typeof v === 'number' && !Number.isFinite(v)) continue;
        held.touched.add(k);
        get().set(k, v);
      }
    },
    // buông tay: hiện tượng chạy từ chỗ vừa đặt vật
    end: () => {
      const g = held?.moved ? held.g : undefined;
      release();
      if (g) get().onHold?.(g, false);
    },
    cancel: () => {
      if (held?.moved) {
        const {was, g} = held;
        held.touched.forEach((k) => k in was && get().set(k, was[k]));
        release();
        if (g) get().onHold?.(g, false, true);
      } else release();
    },
  };
}

export type SceneGripOpts = {
  id: string;
  data: SceneData;
  p: P;
  s: S;
  t: number;
  in3d: boolean;
  svg: React.RefObject<SVGSVGElement | null>;
  /** khay thẻ dưới hình (`Grip.tray`) */
  tray?: React.RefObject<SVGSVGElement | null>;
  grab3: React.MutableRefObject<Grab3 | null>;
  set: (key: string, v: number | string) => void;
  /** đại lượng thầy đã tự chọn bằng nhãn "Tay ↔" ('' = chưa chọn): khác vật cầm thì tay đặt ngoài vật chạy đại lượng đó như cũ */
  chip?: string;
  /** bắt đầu cầm / đã buông vật g */
  onHold?: OnHold;
};
/**
 * Bàn tay trên bảng phấn cầm vật của mô hình SceneLab: bản 2D cầm vòng cam `data.grip`, bản 3D cầm vật kéo được của cảnh (`grab3`).
 * Tay đặt ngoài vật thì vật vẫn đi theo hướng tay kéo (`reach`); cảnh 3D không có vật kéo riêng thì dời theo đường đi của vật trên hình 2D.
 * Tay tì để viết (cancel) thì mọi đại lượng về như lúc cầm.
 */
export function sceneGripTarget(get: () => SceneGripOpts, busy: Busy = newBusy()): GrabTarget {
  const {taken} = busy;
  let saved: {p: P; s: S} | null = null;
  let held: Grip | null = null;
  /** đại lượng (hay '3d': vật của cảnh 3D) mà tay này đang giữ; tay khác không cầm vào được */
  let mine: string[] = [];
  const free = (k: string | undefined) => !k || mine.includes(k) || !taken.has(k);
  const release = () => {
    mine.forEach((k) => taken.delete(k));
    mine = [];
    saved = held = null;
  };
  /** vật 3D của cảnh · xoay cảnh · vật trên hình 2D (cũng dùng cho cảnh 3D không có vật kéo) */
  let mode: '3d' | 'spin' | 'flat' = 'flat';
  let next = null as '3d' | 'spin' | 'flat' | null;
  // 'flat': chỗ đặt tay (px), chỗ của vật lúc đó (viewBox)
  let from: [number, number] = [0, 0];
  let at0: [number, number] = [0, 0];
  const grips = () => {
    const {data, p, s, t} = get();
    return gripsOf(data, s).filter((g) => free(g.key) && free(g.key2) && gripPoint(data, p, s, t, g));
  };
  /** hình đang vẽ vật g; bản 3D chỉ có khay thẻ là vẽ ra được */
  const sheet = (g: Grip) => (g.tray ? get().tray?.current : get().in3d ? null : get().svg.current) ?? null;
  const screenOf = (g: Grip): [number, number] | null => {
    const {data, p, s, t} = get();
    const q = g.show?.(p, s, t) ?? gripPoint(data, p, s, t, g);
    return q && toScreen(sheet(g), q[0], q[1]);
  };
  const nearest = (x: number, y: number) => {
    let best: {g: Grip; d: number} | null = null;
    for (const g of grips()) {
      const q = screenOf(g);
      const d = q ? Math.hypot(q[0] - x, q[1] - y) : Infinity;
      if (d < (best?.d ?? Infinity)) best = {g, d};
    }
    return best;
  };
  /** vật ưu tiên khi tay đặt ngoài vật: vật của đại lượng thầy chọn, không thì vật chính */
  const main = (): Grip | null => {
    const {chip} = get();
    const gs = grips();
    return (chip ? gs.find((g) => g.key === chip || g.key2 === chip) : gs[0]) ?? null;
  };
  const el = (): Element | null => (get().in3d ? get().grab3.current?.el ?? null : get().svg.current);
  return {
    fork: () => sceneGripTarget(get, busy),
    hit: (x, y) => {
      const {in3d, grab3, data} = get();
      const g = in3d && free('3d') && free(data.grip?.key) ? grab3.current : null;
      const on = g?.hit(x, y);
      if (on != null) return on;
      const d = nearest(x, y)?.d ?? Infinity;
      if (d < GRIP_HIT_PX) return d;
      // không có thanh trượt lẫn vật cầm (tay không lái được gì): đặt tay vào cảnh là xoay mô hình
      return g && !data.sliders?.length && !g.anchor() && !grips().length && g.inside(x, y) ? GRIP_HIT_PX : null;
    },
    reach: (x, y) => {
      const {in3d, grab3, chip, data, id} = get();
      if (!reaches(el(), x, y, id) || !free('3d') || (in3d && !free(data.grip?.key))) return null;
      const g = main();
      if (in3d) {
        // thầy đã chọn một đại lượng khác vật cầm: để tay chạy đại lượng đó như cũ
        if (chip && !g) return null;
        // có khay thẻ thì vật trong cảnh chỉ để chạm (đổi vòng), kéo từ xa là cầm thẻ
        const a = !g?.tray && (!chip || data.grip?.key === chip) && grab3.current?.anchor();
        next = a ? '3d' : g ? 'flat' : data.sliders?.length ? null : 'spin';
        return a || (next ? (g && screenOf(g)) ?? [x, y] : null);
      }
      return g && screenOf(g);
    },
    spot: () => (mode === '3d' ? get().grab3.current?.anchor() ?? null : held && screenOf(held)),
    start: (x, y) => {
      const {in3d, grab3, data, p, s, t, onHold} = get();
      saved = {p: {...p}, s: {...s}};
      const near = nearest(x, y);
      mode = in3d ? next ?? (free('3d') && free(data.grip?.key) && grab3.current?.hit(x, y) != null ? '3d' : near ? 'flat' : 'spin') : 'flat';
      handFocus.el = el()?.closest<HTMLElement>('[data-testid="simulation-widget"]') ?? handFocus.el;
      if (mode !== 'flat') {
        held = data.grip ?? null;
        grab3.current?.start(x, y, mode === 'spin');
      } else {
        held = next ? main() : near?.g ?? null;
        from = [x, y];
        at0 = (held && gripPoint(data, p, s, t, held)) ?? [0, 0];
      }
      next = null;
      mine = mode === 'flat' ? [held?.key, held?.key2].filter((k): k is string => !!k) : ['3d', ...(held ? [held.key] : [])];
      if (mode !== 'flat') busy.seen = new Set(taken);
      keep(busy, mine);
      if (held) onHold?.(held, true);
    },
    move: (x, y) => {
      const {grab3, data, p, s, t, set} = get();
      if (mode !== 'flat') return grab3.current?.move(x, y);
      if (!held) return;
      const k = sheet(held)?.getScreenCTM()?.a ?? (grab3.current?.rect().width ?? 0) / data.viewBox[0];
      if (!k) return;
      if (x === from[0] && y === from[1]) return;
      for (const [key, v] of Object.entries(solveGripAll(data, p, s, [at0[0] + (x - from[0]) / k, at0[1] + (y - from[1]) / k], t, held))) set(key, v);
    },
    end: () => {
      if (mode !== 'flat') get().grab3.current?.end();
      const g = held;
      release();
      if (g) get().onHold?.(g, false);
    },
    cancel: () => {
      if (mode !== 'flat') get().grab3.current?.end();
      const was = saved;
      const g = held;
      // chỉ trả lại phần của tay này: tay khác có thể đang chỉnh đại lượng khác của cùng mô hình
      // vật 3D tự đặt đại lượng của cảnh: trả lại mọi thứ trừ phần tay khác đã cầm trong lúc đó; xoay cảnh thì không đổi số nào
      const keys = new Set(mine);
      const others = busy.seen;
      const own = (k: string) => keys.has(k) || (mode === '3d' && !others.has(k));
      release();
      const {p, s, set} = get();
      if (was) for (const [k, v] of [...Object.entries(was.p), ...Object.entries(was.s)]) if (own(k) && (k in was.p ? p[k] : s[k]) !== v) set(k, v);
      if (g) get().onHold?.(g, false, true);
    },
  };
}
export function useSceneGrip(o: SceneGripOpts) {
  const live = useRef(o);
  live.current = o;
  // hình phấn và hình trên màn là hai chỗ cầm của cùng một mô hình: chung sổ "đại lượng nào đang có tay giữ"
  const taken = useRef(newBusy()).current;
  useEffect(() => handGrab.add(chalkHoldTarget(() => live.current, taken)), [taken]);
  useEffect(() => handGrab.add(sceneGripTarget(() => live.current, taken)), [taken]);
}
