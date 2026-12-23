'use client';
import React, {useEffect, useRef, useState} from 'react';
import {driveRange, HAND_MOVE_PX, handBus, handFocus, handGrab, loadChalkFrame, type GrabTarget, type HandPos} from '../../utils/chalkFrame';
import type {P, S, SceneData, Shape} from '../../utils/presets/types';
import type {Grab3} from './Stage3D';
import {chalkHold, inHold, type ChalkHold} from '../../utils/chalkHold';
import {snapToControl} from '../../utils/voice/useVoiceParams';

export interface HandTarget {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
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
const Chips: React.FC<{items: {key: string; label: string}[]; cur: string; down: boolean; pick: (k: string) => void}> = ({items, cur, down, pick}) => (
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

export const HandControl: React.FC<{targets: HandTarget[]; set: (key: string, v: number) => void; initial?: string}> = ({targets, set, initial}) => {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(loadChalkFrame().on), []);
  const [key, setKey] = useState(initial ?? targets[0]?.key ?? '');
  const [down, setDown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef({key, set, targets});
  ref.current = {key, set, targets};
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
      if (t) setKey(t.key);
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
      <Chips items={targets} cur={key} down={down} pick={setKey} />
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

/** bán kính trúng vòng cầm (px màn hình): bàn tay to, đặt gần vật là cầm được */
export const GRIP_HIT_PX = 90;

/** tâm dấu `gripMark` trong các hình đã vẽ */
export function gripInShapes(shapes: Shape[]): [number, number] | null {
  const m = shapes.find((q) => 'grip' in q && q.grip);
  return m && m.t === 'circle' ? [m.cx, m.cy] : null;
}
/** vị trí vật cầm (viewBox): `grip.at`, không có thì dấu `gripMark` trong hình vẽ */
export function gripPoint(data: Pick<SceneData, 'grip' | 'draw'>, p: P, s: S, t: number): [number, number] | null {
  if (!data.grip) return null;
  return data.grip.at ? data.grip.at(p, s, t) : gripInShapes(data.draw(p, t, s));
}

/** giá trị của `key` (trong thang thanh trượt) đưa vật cầm tới gần điểm `pt` (toạ độ viewBox) nhất: dò thưa cả thang, rồi dò kĩ quanh chỗ gần nhất */
export function solveGrip(data: Pick<SceneData, 'sliders' | 'grip' | 'draw'>, p: P, s: S, pt: [number, number], t = 0): number | null {
  const g = data.grip;
  const sl = g && data.sliders?.find((q) => q.key === g.key);
  if (!g || !sl) return null;
  const dist = (v: number) => {
    const q = gripPoint(data, {...p, [g.key]: v}, s, t);
    return q ? (q[0] - pt[0]) ** 2 + (q[1] - pt[1]) ** 2 : Infinity;
  };
  const span = sl.max - sl.min;
  const n = Math.min(61, Math.max(2, Math.round(span / sl.step) + 1));
  let best = Number(p[g.key]);
  let bd = Infinity;
  for (let i = 0; i < n; i++) {
    const v = sl.min + (span * i) / (n - 1);
    const d = dist(v);
    if (d < bd) [bd, best] = [d, v];
  }
  const h = span / (n - 1);
  for (let i = -10; i <= 10; i++) {
    const v = Math.min(sl.max, Math.max(sl.min, best + (h * i) / 10));
    const d = dist(v);
    if (d < bd) [bd, best] = [d, v];
  }
  return best;
}

/**
 * Bàn tay trên bảng phấn cầm vật của mô hình SceneLab: bản 2D cầm vòng cam `data.grip`, bản 3D cầm vật kéo được của cảnh (`grab3`).
 * Tay tì để viết (cancel) thì mọi đại lượng về như lúc cầm.
 */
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

/**
 * Vật cầm là HÌNH PHẤN trên bảng (chalkHold): lõi, vật, tia sáng đã vẽ. Tay ở đâu trên hình vẽ thì vật trong mô hình ở đúng chỗ đó.
 * Tay nằm yên thì không đổi gì (có thể đang tì để ghi chú lên hình).
 */
export function chalkHoldTarget(get: () => {id: string; data: Pick<SceneData, 'sliders' | 'grip'>; p: P; set: (key: string, v: number) => void}): GrabTarget {
  let held: {h: ChalkHold; key: string; from: [number, number]; off: number; was: number; moved: boolean} | null = null;
  const find = (x: number, y: number) => {
    const {id, data} = get();
    const h = data.grip ? chalkHold(id) : null;
    return h?.value && inHold(h, x, y) ? h : null;
  };
  return {
    onChalk: true,
    hit: (x, y) => (find(x, y) ? 0 : null),
    start: (x, y) => {
      const h = find(x, y);
      const {data, p} = get();
      if (!h?.value || !data.grip) return;
      const key = data.grip.key;
      const v = h.value(h.toInk(x, y));
      const half = h.half ?? 0;
      const drawn = data.sliders?.find((q) => q.key === key)?.value ?? p[key];
      // cầm vào thân vật (chỗ nó đang ở, hoặc chỗ đã vẽ): giữ khoảng lệch; đặt chỗ khác: vật tới ngay dưới tay
      const c = [p[key], drawn].find((q) => half > 0 && Math.abs(q - v) <= half);
      held = {h, key, from: [x, y], off: c === undefined ? 0 : c - v, was: p[key], moved: false};
    },
    move: (x, y) => {
      if (!held?.h.value) return;
      held.moved ||= Math.hypot(x - held.from[0], y - held.from[1]) >= HAND_MOVE_PX;
      if (held.moved) get().set(held.key, held.h.value(held.h.toInk(x, y)) + held.off);
    },
    end: () => (held = null),
    cancel: () => {
      if (held?.moved) get().set(held.key, held.was);
      held = null;
    },
  };
}

export function useSceneGrip(o: {id: string; data: SceneData; p: P; s: S; t: number; in3d: boolean; svg: React.RefObject<SVGSVGElement | null>; grab3: React.MutableRefObject<Grab3 | null>; set: (key: string, v: number) => void}) {
  const live = useRef(o);
  live.current = o;
  useEffect(() => handGrab.add(chalkHoldTarget(() => live.current)), []);
  useEffect(() => {
    let saved: P | null = null;
    // độ lệch vật − chỗ đặt tay (px màn hình): vật đi theo tay, không nhảy về dưới lòng bàn tay
    let off: [number, number] = [0, 0];
    const spinOnly = () => !live.current.data.sliders?.length;
    const screenOfGrip = (): [number, number] | null => {
      const {data, p, s, t, svg} = live.current;
      const m = data.grip && svg.current?.getScreenCTM();
      const g = m && gripPoint(data, p, s, t);
      if (!m || !g) return null;
      const [x, y] = g;
      return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
    };
    return handGrab.add({
      hit: (x, y) => {
        if (live.current.in3d) {
          const g = live.current.grab3.current;
          if (!g) return null;
          // không có thanh trượt (tay không lái được gì theo cách cũ): đặt tay vào cảnh là xoay mô hình
          return g.hit(x, y) ?? (spinOnly() && g.inside(x, y) ? GRIP_HIT_PX : null);
        }
        const q = screenOfGrip();
        const d = q ? Math.hypot(q[0] - x, q[1] - y) : Infinity;
        return d < GRIP_HIT_PX ? d : null;
      },
      start: (x, y) => {
        saved = {...live.current.p};
        if (live.current.in3d) return live.current.grab3.current?.start(x, y, spinOnly());
        const q = screenOfGrip();
        off = q ? [q[0] - x, q[1] - y] : [0, 0];
      },
      move: (x, y) => {
        const {in3d, grab3, svg, data, p, s, t, set} = live.current;
        if (in3d) return grab3.current?.move(x, y);
        x += off[0];
        y += off[1];
        const m = svg.current?.getScreenCTM()?.inverse();
        if (!m || !data.grip) return;
        const v = solveGrip(data, p, s, [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f], t);
        if (v !== null) set(data.grip.key, v);
      },
      end: () => {
        if (live.current.in3d) live.current.grab3.current?.end();
        saved = null;
      },
      cancel: () => {
        if (live.current.in3d) live.current.grab3.current?.end();
        const was = saved;
        saved = null;
        if (was) for (const [k, v] of Object.entries(was)) if (live.current.p[k] !== v) live.current.set(k, v);
      },
    });
  }, []);
}
