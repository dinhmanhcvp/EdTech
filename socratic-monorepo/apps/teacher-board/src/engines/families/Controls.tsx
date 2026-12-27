'use client';

import React from 'react';
import type {Controls, P, S} from '../../utils/presets/types';
import {useVeil, veiledKey, type Veil} from '../../utils/problem/veil';
import {Slider} from '../StemModelEngines';
import {QLabel} from '../LabelMode';
import type {LiveControl} from '../../utils/liveModel';

export const initialP = (c: Controls): P => ({
  ...Object.fromEntries((c.sliders ?? []).map((q) => [q.key, q.value])),
  ...Object.fromEntries((c.toggles ?? []).map((q) => [q.key, q.value ? 1 : 0])),
});
export const initialS = (c: Controls): S => ({
  ...Object.fromEntries((c.choices ?? []).map((q) => [q.key, q.value])),
  ...Object.fromEntries((c.texts ?? []).map((q) => [q.key, q.value])),
});

/** Thẻ điều khiển: nền giấy, viền tóc, bo lớn (theo bộ token của bai-giang). */
export const PANEL = 'rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3.5';
/** Nút chính: mực đậm, chữ kem; màu chữ đặt tường minh để không thừa hưởng màu chữ sáng của khung widget ở chế độ tối. */
export const BTN = 'inline-flex items-center justify-center min-h-[44px] rounded-[10px] bg-[#1D1B16] px-4 text-xs font-medium text-[#F3EFE6] hover:brightness-125 active:scale-[.98] transition';
/** Nút phụ: nền trắng, viền tóc. */
export const BTN_GHOST = 'inline-flex items-center justify-center min-h-[44px] rounded-[10px] border border-[#1D1B16]/25 bg-white px-4 text-xs font-medium text-[#1D1B16] hover:bg-[#FBF9F4] active:scale-[.98] transition';

/** Số đọc dạng thẻ nhỏ: nhãn mờ ở trên, giá trị phông đơn cách ở dưới. testid = `${prefix}-readouts`, `${prefix}-readout-${i}`. */
export const Readouts: React.FC<{prefix: string; items: [string, React.ReactNode][]}> = ({prefix, items}) => (
  <ul className="flex flex-wrap gap-1.5" data-testid={`${prefix}-readouts`}>
    {items.map(([label, value], i) => (
      <li key={label} className="rounded-lg border border-[#1D1B16]/10 bg-white px-2.5 py-1.5 text-[11px] leading-tight text-[#5A5548]">
        <QLabel text={label} />
        <b data-testid={`${prefix}-readout-${i}`} className="block font-mono text-xs font-semibold tabular-nums text-[#1D1B16]">{value}</b>
      </li>
    ))}
  </ul>
);

/** Bảng phấn: nút to ngay dưới hình thay cho khung bên (khung bên chỉ để đọc). Ô chọn thành nút vì phấn / tay không mở được danh sách thả. */
export const ChalkBar: React.FC<{c: Controls; p: P; s: S; setP: (k: string, v: number) => void; setS: (k: string, v: string) => void; children?: React.ReactNode}> = ({c, p, s, setP, setS, children}) => {
  const chip = (on: boolean) => `min-h-[44px] rounded-full border px-4 py-1 text-sm font-medium ${on ? 'border-[#1D1B16] bg-[#1D1B16] text-[#F3EFE6]' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`;
  return (
    <div className="flex flex-col gap-2" data-testid="chalk-bar">
      {children}
      {(c.choices ?? []).filter((q) => shown(q.when, s)).map((q) => (
        <div key={q.key} className="flex flex-wrap items-center gap-2 text-xs text-stone-700">
          <span className="font-medium">{q.label}</span>
          {q.options.map(([v, l]) => (
            <button key={v} type="button" data-testid={`chalk-choice-${q.key}-${v}`} aria-pressed={s[q.key] === v} onClick={() => setS(q.key, v)} className={chip(s[q.key] === v)}>{l}</button>
          ))}
        </div>
      ))}
      {(c.toggles ?? []).some((q) => shown(q.when, s)) && (
        <div className="flex flex-wrap gap-2">
          {(c.toggles ?? []).filter((q) => shown(q.when, s)).map((q) => (
            <button key={q.key} type="button" data-testid={`chalk-toggle-${q.key}`} aria-pressed={p[q.key] === 1} onClick={() => setP(q.key, p[q.key] === 1 ? 0 : 1)} className={chip(p[q.key] === 1)}>{q.label}</button>
          ))}
        </div>
      )}
    </div>
  );
};

/** Thanh trượt, công tắc, ô chọn, ô nhập: dùng chung cho các họ engine có điều khiển. testid = `${prefix}-param-${key}`. */
export const shown = (w: [string, string[]] | undefined, s: S) => !w || w[1].includes(s[w[0]]);

/** Điều khiển đang hiện của một họ engine khai bằng dữ liệu → dạng chung cho AI, giọng nói, câu hỏi. */
export const liveControls = (c: Controls, p: P, s: S, veil: Veil | null = null): LiveControl[] => [
  ...(c.choices ?? []).filter((q) => shown(q.when, s)).map((q): LiveControl => ({key: q.key, label: q.label, kind: 'choice', value: s[q.key], options: q.options})),
  ...(c.sliders ?? []).filter((q) => shown(q.when, s)).map((q): LiveControl => ({key: q.key, label: q.label, kind: 'number', value: p[q.key], unit: q.unit, min: q.min, max: q.max, step: q.step, ...(veiledKey(veil, q, p) && {hidden: true})})),
  ...(c.toggles ?? []).filter((q) => shown(q.when, s)).map((q): LiveControl => ({key: q.key, label: q.label, kind: 'toggle', value: p[q.key]})),
];

export const ControlPanel: React.FC<{prefix: string; c: Controls; p: P; s: S; setP: (k: string, v: number) => void; setS: (k: string, v: string) => void}> = ({prefix, c, p, s, setP, setS}) => {
  const veil = useVeil();
  const p0 = initialP(c);
  const s0 = initialS(c);
  const changed = Object.keys(p0).some((k) => p[k] !== p0[k]) || Object.keys(s0).some((k) => s[k] !== s0[k]);
  const reset = () => {
    for (const k of Object.keys(s0)) if (s[k] !== s0[k]) setS(k, s0[k]);
    for (const k of Object.keys(p0)) if (p[k] !== p0[k]) setP(k, p0[k]);
  };
  return (
  <>
    {(c.choices ?? []).filter((q) => shown(q.when, s)).map((q) => (
      <label key={q.key} className="flex items-center gap-3 text-xs text-stone-700">
        <span className="w-28 shrink-0 font-medium">{q.label}</span>
        <select data-testid={`${prefix}-param-${q.key}`} value={s[q.key]} onChange={(e) => setS(q.key, e.target.value)} className="min-h-[40px] min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-2 py-1">
          {q.options.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </label>
    ))}
    {(c.texts ?? []).map((q) => (
      <label key={q.key} className="flex items-center gap-3 text-xs text-stone-700">
        <span className="w-28 shrink-0 font-medium">{q.label}</span>
        <input data-testid={`${prefix}-param-${q.key}`} type="text" value={s[q.key]} maxLength={q.maxLength ?? 60} onChange={(e) => setS(q.key, e.target.value)} className="min-h-[40px] min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-2 py-1 font-mono" />
      </label>
    ))}
    {(c.sliders ?? []).filter((q) => shown(q.when, s)).map((q) => (
      <Slider key={q.key} testid={`${prefix}-param-${q.key}`} label={`${q.label}${q.unit ? ` (${q.unit})` : ''}`} value={p[q.key]} min={q.min} max={q.max} step={q.step} onChange={(v) => setP(q.key, v)} fmt={veiledKey(veil, q, p) ? () => '?' : undefined} />
    ))}
    {(c.toggles ?? []).some((q) => shown(q.when, s)) && (
      <div className="flex flex-wrap gap-2">
        {(c.toggles ?? []).filter((q) => shown(q.when, s)).map((q) => (
          <button
            key={q.key}
            type="button"
            data-testid={`${prefix}-toggle-${q.key}`}
            aria-pressed={p[q.key] === 1}
            onClick={() => setP(q.key, p[q.key] === 1 ? 0 : 1)}
            className={`min-h-[44px] rounded-full border px-4 py-1 text-xs font-medium ${p[q.key] === 1 ? 'border-[#1D1B16] bg-[#1D1B16] text-[#F3EFE6]' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}
          >
            {q.label}
          </button>
        ))}
      </div>
    )}
    {changed && (
      <button type="button" data-testid={`${prefix}-reset`} onClick={reset} className="min-h-[44px] self-start rounded-[10px] border border-[#1D1B16]/25 bg-white px-4 text-xs font-medium text-[#1D1B16] hover:bg-[#FBF9F4]">
        Đặt lại tham số
      </button>
    )}
  </>
  );
};
