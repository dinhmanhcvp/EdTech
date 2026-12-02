'use client';

import React, {useState} from 'react';
import {CalendarPlus} from 'lucide-react';
import {ApiError, api} from '../lib/api';
import {periodInput, scheduleLabel, teachable} from '../lib/periods';
import type {ClassInfo, Period} from '../lib/types';

const MAX_RESOURCES = 20;

/**
 * Gắn một tài nguyên (slide, phiếu, đề) vào tiết sắp dạy ngay từ nơi vừa tạo ra nó: khi ghép bảng, tài nguyên nằm sẵn trong
 * "Chuẩn bị của tiết" và trên điện thoại (Điều khiển bảng) — tới lớp không phải tìm hay mang theo gì.
 */
export function AttachToPeriod({resourceId, periods, classes, onAttached}: {resourceId: string; periods: Period[]; classes: ClassInfo[]; onAttached?: (p: Period) => void}) {
  const list = teachable(periods);
  const [pid, setPid] = useState(list[0]?.id ?? '');
  const [msg, setMsg] = useState<{ok: boolean; text: string} | null>(null);
  const cur = list.find((p) => p.id === pid);
  const has = !!cur?.resource_ids?.includes(resourceId);

  const attach = async () => {
    if (!cur) return;
    if ((cur.resource_ids?.length ?? 0) >= MAX_RESOURCES) return setMsg({ok: false, text: 'Tiết đã đủ 20 tài nguyên.'});
    try {
      const p = await api.updatePeriod(cur.id, periodInput(cur, {resource_ids: [...(cur.resource_ids ?? []), resourceId]}));
      setMsg({ok: true, text: `Đã gắn vào "${p.title}". Ghép bảng là có sẵn trong Chuẩn bị của tiết.`});
      onAttached?.(p);
    } catch (e) {
      setMsg({ok: false, text: e instanceof ApiError ? e.message : 'Không gắn được.'});
    }
  };

  if (!list.length) return <p className="text-xs text-stone-500">Chưa có tiết nào đã soạn để gắn. Soạn tiết ở Hồ sơ tiết học.</p>;
  return (
    <div data-testid="attach-period" className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <CalendarPlus className="h-3.5 w-3.5 text-brand-700" />
        <span>Gắn vào tiết</span>
        <select data-testid="attach-select" value={pid} onChange={(e) => (setPid(e.target.value), setMsg(null))} className="min-w-0 max-w-[16rem] flex-1 rounded border border-rule bg-white px-1.5 py-1">
          {list.map((p) => (
            <option key={p.id} value={p.id}>
              {p.status === 'live' ? 'Đang dạy · ' : scheduleLabel(p.scheduled_at) ? `${scheduleLabel(p.scheduled_at)} · ` : ''}{classes.find((c) => c.id === p.class_id)?.name ?? ''} {p.title}
            </option>
          ))}
        </select>
        <button data-testid="attach-btn" disabled={has} onClick={() => void attach()} className="rounded bg-brand-600 px-2 py-1 font-semibold text-white disabled:opacity-40">{has ? 'Đã gắn' : 'Gắn'}</button>
      </div>
      {msg && <p className={`text-xs ${msg.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{msg.text}</p>}
    </div>
  );
}
