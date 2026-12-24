'use client';

import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import type {TableData} from '../../utils/presets/types';
import {useChalkOn, useHold} from './HandControl';
import {TheoryPanel, TheoryToggle, useTheory} from './TheoryPanel';
import {useLiveModel} from '../../utils/liveModel';
import {introOf, useNarration, viNum} from './Narration';
import {marksOf} from '../../utils/formulas';
import type {FlowMark} from '../../utils/formulas/engines18';

const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
/** Thang màu trắng ấm → xanh đậm */
const ramp = (t: number) => `rgb(${lerp(250, 37, t)},${lerp(244, 99, t)},${lerp(230, 235, t)})`;

/** Độ chói tương đối (WCAG) của nền ô, để chọn chữ trắng hay đen. */
const luminance = (color: string): number => {
  const v = color.startsWith('#') ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : (color.match(/\d+/g) ?? []).map(Number);
  const [r, g, b] = v.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Bảng ô tương tác: tô theo nhóm hoặc theo một thuộc tính số, chạm ô xem chi tiết (bảng tuần hoàn, bảng mã di truyền...). */
export const TableLab: React.FC<{id: string; data: TableData}> = ({id, data}) => {
  const [colorBy, setColorBy] = useState('group');
  const [sel, setSel] = useState<string | null>(null);
  const groupColor = useMemo(() => new Map(data.groups.map((g) => [g.id, g.color])), [data.groups]);
  const numeric = data.propDefs.filter((d) => d.numeric);
  const range = useMemo(() => {
    if (colorBy === 'group') return null;
    const vals = data.cells.map((c) => Number(c.props?.[colorBy])).filter((v) => Number.isFinite(v));
    return vals.length ? ([Math.min(...vals), Math.max(...vals)] as const) : null;
  }, [colorBy, data.cells]);
  const cell = data.cells.find((c) => c.id === sel) ?? null;
  // bảng phấn: cầm kính lúp rê trên bảng, dưới kính là ô nào thì hiện ô đó
  const chalk = useChalkOn();
  const frame = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<[number, number] | null>(null); // giữa kính, px trong khung bảng
  const held = useRef(false);
  const before = useRef<string | null>(null);
  const boxOf = (cid: string | null) => frame.current?.querySelector(`[data-testid="table-cell-${cid}"]`)?.getBoundingClientRect();
  useLayoutEffect(() => {
    const f = frame.current?.getBoundingClientRect();
    if (!chalk || held.current || !f) return;
    const r = boxOf(sel) ?? f;
    setLens([r.left + r.width / 2 - f.left, r.top + r.height / 2 - f.top]);
  }, [chalk, sel]); // eslint-disable-line react-hooks/exhaustive-deps
  useHold({
    box: frame,
    spot: () => {
      const f = frame.current?.getBoundingClientRect();
      return f && lens ? [f.left + lens[0], f.top + lens[1]] : null;
    },
    start: () => {
      held.current = true;
      before.current = sel;
    },
    move: (x, y) => {
      const f = frame.current?.getBoundingClientRect();
      if (!f) return;
      const lx = Math.min(f.width, Math.max(0, x - f.left));
      const ly = Math.min(f.height, Math.max(0, y - f.top));
      setLens([lx, ly]);
      const pane = frame.current!.firstElementChild!;
      if (lx < 30) pane.scrollLeft -= 14; // bảng rộng hơn khung: đưa kính tới mép thì bảng tự cuộn
      if (lx > f.width - 30) pane.scrollLeft += 14;
      let best = sel;
      let bd = Infinity;
      for (const c of data.cells) {
        const r = boxOf(c.id);
        if (!r) continue;
        const d = Math.hypot(r.left + r.width / 2 - f.left - lx, r.top + r.height / 2 - f.top - ly);
        if (d < bd) (bd = d), (best = c.id);
      }
      setSel(best);
    },
    end: () => void (held.current = false),
    cancel: () => {
      held.current = false;
      setSel(before.current);
    },
  });
  // Công thức liên quan: chạm đại lượng thì khoanh các ô liên quan
  const thT = useTheory(id);
  useLiveModel(() => ({id, parts: data.cells.map((c) => ({id: c.id, label: c.title, say: c.body})), mark: (k) => k && setSel(k)}));
  useNarration(
    introOf(id, [`Bảng ${data.rows} hàng, ${data.cols} cột, ${data.cells.length} ô, chia thành các nhóm: ${data.groups.map((g) => g.label).join(', ')}`, data.note]),
    cell
      ? [['Ô đang chọn', [`${cell.title}, hàng ${cell.row + 1}, cột ${cell.col + 1}`, data.groups.find((g) => g.id === cell.group)?.label, cell.body, ...data.propDefs.filter((d) => cell.props?.[d.key] !== undefined).map((d) => `${d.label}: ${typeof cell.props![d.key] === 'number' ? viNum(cell.props![d.key] as number) : cell.props![d.key]}${d.unit ? ` ${d.unit}` : ''}`)].filter(Boolean).join('. ')]]
      : [],
  );
  const hlSet = useMemo(() => new Set(thT.active && thT.th ? marksOf<FlowMark>(thT.th as never, thT.active, {p: {}, s: {}, t: 0}).flatMap((q) => q.ids) : []), [thT.active, thT.th]);
  const fill = (id: string): string => {
    const c = data.cells.find((x) => x.id === id)!;
    if (colorBy === 'group' || !range) return groupColor.get(c.group) ?? '#F5F5F4';
    const v = Number(c.props?.[colorBy]);
    return Number.isFinite(v) ? ramp(range[1] === range[0] ? 0.5 : (v - range[0]) / (range[1] - range[0])) : '#F5F5F4';
  };

  return (
    <div className="p-4 flex flex-col gap-3" data-testid="table-lab" data-preset={id} data-selected={sel ?? ''} data-colorby={colorBy}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" data-testid="table-colorby-group" aria-pressed={colorBy === 'group'} onClick={() => setColorBy('group')} className={`rounded-full border px-3 py-1 ${colorBy === 'group' ? 'border-[#1D1B16] bg-[#1D1B16] text-white' : 'border-stone-300 bg-white text-stone-800'}`}>
          Theo nhóm
        </button>
        {numeric.map((d) => (
          <button key={d.key} type="button" data-testid={`table-colorby-${d.key}`} aria-pressed={colorBy === d.key} onClick={() => setColorBy(d.key)} className={`rounded-full border px-3 py-1 ${colorBy === d.key ? 'border-[#1D1B16] bg-[#1D1B16] text-white' : 'border-stone-300 bg-white text-stone-800'}`}>
            {d.label}
          </button>
        ))}
      </div>

      <div ref={frame} className="relative">
      <div className="overflow-auto rounded-2xl border border-[#1D1B16]/15 bg-white p-2">
        <div className="grid gap-[3px]" style={{gridTemplateColumns: `repeat(${data.cols}, minmax(${data.dense ? 44 : 30}px, 1fr))`, gridTemplateRows: `repeat(${data.rows}, auto)`}}>
          {data.cells.map((c) => (
            <button
              key={c.id}
              type="button"
              data-testid={`table-cell-${c.id}`}
              data-group={c.group}
              aria-pressed={sel === c.id}
              onClick={() => setSel((x) => (x === c.id ? null : c.id))}
              style={{gridRow: c.row + 1, gridColumn: c.col + 1, background: fill(c.id)}}
              data-hl={hlSet.has(c.id) ? '1' : undefined}
              className={`rounded-md border px-0.5 py-1 text-center leading-tight ${sel === c.id ? 'border-stone-900 ring-2 ring-stone-900' : hlSet.has(c.id) ? 'border-[#D9481C] ring-2 ring-[#D9481C]' : 'border-stone-200'}`}
              title={c.title}
            >
              <span className={`block font-bold ${luminance(fill(c.id)) < 0.18 ? 'text-white' : 'text-stone-900'} ${data.dense ? 'text-[11px]' : 'text-sm'}`}>{c.label}</span>
              {c.sub && <span className={`block text-[9px] ${luminance(fill(c.id)) < 0.18 ? 'text-white' : luminance(fill(c.id)) < 0.5 ? 'text-stone-900' : 'text-stone-600'}`}>{c.sub}</span>}
            </button>
          ))}
        </div>
      </div>
      {chalk && lens && (
        <div data-testid="table-lens" className="pointer-events-none absolute z-10" style={{left: lens[0], top: lens[1], transform: 'translate(-50%, -50%)'}}>
          <span className="absolute left-[78%] top-[78%] h-4 w-16 origin-left rotate-45 rounded-full bg-[#7C4A1E]" />
          <span className="relative flex h-24 w-24 flex-col items-center justify-center overflow-hidden rounded-full border-[6px] border-[#F59E0B] bg-white text-center leading-tight shadow-xl" style={{background: cell ? fill(cell.id) : '#FFFFFFB0'}}>
            {cell ? (
              <>
                <b className={`text-2xl ${luminance(fill(cell.id)) < 0.18 ? 'text-white' : 'text-stone-900'}`}>{cell.label}</b>
                {cell.sub && <span className={`text-[11px] ${luminance(fill(cell.id)) < 0.18 ? 'text-white' : 'text-stone-900'}`}>{cell.sub}</span>}
              </>
            ) : (
              <b className="px-1 text-[11px] text-[#B45309]">cầm kính lúp</b>
            )}
          </span>
        </div>
      )}
      </div>

      <div className="flex"><TheoryToggle state={thT} /></div>
      <TheoryPanel state={thT} ctx={{p: {}, s: {}, t: 0}} />

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-stone-600" data-testid="table-legend">
        {data.groups.map((g) => (
          <span key={g.id} className="flex items-center gap-1">
            <i className="inline-block h-3 w-3 rounded-sm border border-stone-300" style={{background: g.color}} />
            {g.label}
          </span>
        ))}
      </div>

      <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3 text-xs text-stone-700" data-testid="table-detail">
        {cell ? (
          <>
            <b className="text-sm text-stone-900">{cell.title}</b>
            {cell.body && <p className="mt-1">{cell.body}</p>}
            <ul className="mt-1 space-y-0.5">
              {data.propDefs.filter((d) => cell.props?.[d.key] !== undefined).map((d) => (
                <li key={d.key}>
                  {d.label}: <b className="font-mono">{typeof cell.props![d.key] === 'number' ? (cell.props![d.key] as number).toLocaleString('vi-VN', {maximumFractionDigits: 3}) : String(cell.props![d.key])}{d.unit ? ` ${d.unit}` : ''}</b>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <span>{chalk ? 'Cầm kính lúp đưa tới ô nào thì chi tiết ô đó hiện ở đây.' : 'Chạm một ô để xem chi tiết.'}</span>
        )}
        {data.note && <p className="mt-2 text-[11px] text-stone-500">{data.note}</p>}
      </div>
    </div>
  );
};
