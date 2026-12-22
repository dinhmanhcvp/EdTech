'use client';
import React, {useEffect, useRef, useState} from 'react';
import {driveRange, handBus, handFocus, loadChalkFrame} from '../../utils/chalkFrame';
import {snapToControl} from '../../utils/voice/useVoiceParams';

export interface HandTarget {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
}

/**
 * Khung cảm ứng trên bảng phấn: tay / vật rê ngang bảng → đại lượng đã chọn chạy từ nhỏ nhất (mép trái) tới lớn nhất (mép phải).
 * Chỉ hiện khi bật chế độ bảng phấn (/khung). Giá trị kẹp thang và làm tròn theo bước như khi kéo thanh trượt.
 */
export const HandControl: React.FC<{targets: HandTarget[]; set: (key: string, v: number) => void; initial?: string}> = ({targets, set, initial}) => {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(loadChalkFrame().on), []);
  const [key, setKey] = useState(initial ?? targets[0]?.key ?? '');
  const [down, setDown] = useState(false);
  const box = useRef<HTMLLabelElement>(null);
  const ref = useRef({key, set, targets});
  ref.current = {key, set, targets};
  useEffect(() => {
    if (!on) return;
    return handBus.subscribe((h) => {
      // nhiều mô phỏng trên bảng: chỉ cái đang nhận tay
      const f = handFocus.el;
      if (f && f.isConnected && box.current && !f.contains(box.current)) return;
      setDown(h.down);
      const t = ref.current.targets.find((q) => q.key === ref.current.key);
      if (t) ref.current.set(t.key, snapToControl(t, t.min + h.u * (t.max - t.min)));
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
      const t = ref.current.targets.find((q) => id.endsWith(`-${q.key}`) || (id.endsWith('-cursor') && q.key.startsWith('__')));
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
    <label ref={box} className="flex items-center gap-2 text-xs text-[#4B473D]" data-testid="scene-hand">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${down ? 'bg-[#F59E0B]' : 'bg-[#1D1B16]/20'}`} />
      Tay trên bảng phấn điều khiển
      <select value={key} onChange={(e) => setKey(e.target.value)} className="min-h-[30px] min-w-0 flex-1 rounded-full border border-[#1D1B16]/25 bg-white px-2 text-xs">
        {targets.map((q) => (
          <option key={q.key} value={q.key}>
            {q.label}
          </option>
        ))}
        <option value="">Không</option>
      </select>
    </label>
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
 * Mọi mô phỏng có thanh trượt gốc (không có HandControl riêng): tay trên bảng phấn kéo thanh vừa dùng gần nhất, chưa dùng thì thanh đầu.
 * Gắn trong khung mô phỏng; khung chạm / dùng gần nhất mới nhận tay (handFocus).
 */
export const HandRangeDriver: React.FC<{root: React.RefObject<HTMLElement | null>}> = ({root}) => {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(loadChalkFrame().on), []);
  const [name, setName] = useState('');
  useEffect(() => {
    const el = root.current;
    if (!on || !el) return;
    let last: HTMLInputElement | null = null;
    handFocus.el = el;
    const focus = (e: Event) => {
      handFocus.el = el;
      const t = e.target as HTMLInputElement;
      if (t?.type === 'range') last = t;
    };
    el.addEventListener('pointerdown', focus, true);
    el.addEventListener('input', focus, true);
    const off = handBus.subscribe((h) => {
      if (handFocus.el !== el || el.querySelector('[data-testid="scene-hand"]')) return;
      const r = last?.isConnected ? last : el.querySelector<HTMLInputElement>('input[type="range"]:not(:disabled)');
      if (!r) return;
      last = r;
      setName(rangeName(r));
      driveRange(r, h.u);
    });
    return () => {
      off();
      el.removeEventListener('pointerdown', focus, true);
      el.removeEventListener('input', focus, true);
      if (handFocus.el === el) handFocus.el = null;
    };
  }, [on, root]);
  if (!on || !name) return null;
  return (
    <div className="px-3 pb-2 text-[11px] text-[#4B473D]" data-testid="hand-range">
      Tay trên bảng phấn đang kéo: <b>{name}</b> — muốn đổi, chạm vào thanh khác.
    </div>
  );
};
