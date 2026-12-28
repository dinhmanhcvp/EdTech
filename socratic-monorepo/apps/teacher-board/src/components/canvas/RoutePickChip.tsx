'use client';

import React, {useMemo, useState} from 'react';
import {Search, Shuffle, X} from 'lucide-react';
import {PRESETS, fold} from '../../utils/presets';
import {templateLabel} from '../../utils/microLesson';
import {covers} from '../../utils/userModels/compile';
import {requestModel} from '../../utils/userModels/request';

/** Xếp mô hình gần với câu giáo viên đã viết: số từ trùng trong tên + câu mẫu của mô hình. */
export function rankModels(query: string, exclude?: string, limit = 6): {id: string; title: string}[] {
  const words = fold(query).split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  if (!words.length) return [];
  return Object.entries(PRESETS)
    .filter(([id]) => id !== exclude)
    .map(([id, p]) => {
      const hay = ` ${fold(`${p.title} ${p.examples.join(' ')}`)} `;
      const score = words.reduce((n, w) => n + (hay.includes(` ${w} `) ? 2 : hay.includes(w) ? 1 : 0), 0);
      return {id, title: p.title, score};
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map(({id, title}) => ({id, title}));
}

/**
 * "Không phải mô hình này?": hiện cạnh mô phỏng vừa được bảng tự chọn. Giáo viên chọn mô hình khác → bảng mở mô hình đó và
 * nhớ cho lần sau (utils/personalLearning.ts), đồng thời ghi một sự kiện chất lượng để đội phát triển sửa bộ chọn.
 */
/** `from` rỗng: không mô hình nào khớp nên bảng chưa mở gì. */
export function RoutePickChip({query, from, onPick, onDismiss}: {query: string; from: string; onPick: (id: string) => void; onDismiss: () => void}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [wanted, setWanted] = useState(() => query.slice(0, 40));
  const [reply, setReply] = useState('');
  const suggested = useMemo(() => rankModels(query, from), [query, from]);
  const found = useMemo(() => (q.trim().length >= 2 ? rankModels(q, from, 8) : []), [q, from]);
  const list = q.trim().length >= 2 ? found : suggested;
  // câu là một cái tên (không phải công thức) mà mô hình đang mở không mang tên đó: bảng chưa có, cho nhờ dựng bằng một lần chạm
  const missing = useMemo(
    () => /^[\p{L}\d\s-]{3,40}$/u.test(query) && /\s/.test(query) && !covers(query, PRESETS[from]?.title ?? templateLabel(from), PRESETS[from]?.examples),
    [query, from],
  );
  const at = from ? 'top-3' : 'top-16'; // chưa mở gì: nằm dưới dòng báo "chưa có mô hình"
  const send = (text: string) => {
    setReply('Đang gửi…');
    void requestModel(text).then(setReply);
  };

  if (!open) {
    return (
      <div data-testid="route-pick-chip" className={`${at} pointer-events-auto fixed left-1/2 z-[70] flex -translate-x-1/2 items-center gap-1 rounded-full border border-stone-200 bg-white/90 py-1 pl-3 pr-1 text-xs text-stone-600 shadow-sm backdrop-blur`}>
        <button type="button" data-testid="route-pick-open" onClick={() => setOpen(true)} className="flex items-center gap-1.5 font-semibold text-violet-700 hover:underline">
          <Shuffle className="h-3.5 w-3.5" /> {from ? 'Không phải mô hình này?' : 'Chọn mô hình khác'}
        </button>
        {missing && !reply && (
          <button type="button" data-testid="model-ask-direct" onClick={() => send(query)} className="ml-1 rounded-full bg-violet-700 px-2.5 py-1 font-semibold text-white">
            Nhờ dựng “{query}”
          </button>
        )}
        {reply && <span role="status" data-testid="model-ask-reply" className="ml-1">{reply}</span>}
        <button type="button" aria-label="Ẩn" onClick={onDismiss} className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }
  return (
    <div data-testid="route-pick-panel" className={`${at} pointer-events-auto fixed left-1/2 z-[70] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-3 shadow-[0_18px_45px_-20px_rgba(24,24,27,0.45)]`}>
      <div className="flex items-center justify-between">
        <b className="text-sm text-stone-800">Chọn mô hình đúng</b>
        <button type="button" aria-label="Đóng" onClick={() => setOpen(false)} className="rounded-full p-1 text-stone-400 hover:bg-stone-100">
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="text-[11px] text-stone-500">Bảng sẽ nhớ: lần sau viết “{query.slice(0, 60)}” là mở luôn mô hình thầy cô chọn.</p>
      <label className="flex items-center gap-2 rounded-xl border border-stone-200 px-2.5 py-1.5 focus-within:border-violet-400">
        <Search className="h-4 w-4 text-stone-400" />
        <input data-testid="route-pick-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mô hình (VD: con lắc lò xo)" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
        {list.map((m) => (
          <li key={m.id}>
            <button type="button" data-testid="route-pick-item" data-id={m.id} onClick={() => onPick(m.id)} className="w-full rounded-xl px-2.5 py-2 text-left text-sm text-stone-700 hover:bg-violet-50 hover:text-violet-800">
              {m.title}
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="px-2.5 py-2 text-sm text-stone-500">Chưa thấy mô hình gần giống. Gõ tên mô hình vào ô tìm.</li>}
      </ul>
      <form
        className="flex flex-col gap-1.5 border-t border-stone-100 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(wanted.trim());
        }}
      >
        <p className="text-[11px] text-stone-500">Chưa có mô hình cần tìm? Nhờ dựng mới. Chỉ đoạn chữ trong ô này được gửi đi.</p>
        <div className="flex gap-2">
          <input data-testid="model-ask-text" aria-label="Tên mô hình cần dựng" maxLength={40} value={wanted} onChange={(e) => setWanted(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-stone-200 px-2.5 py-1.5 text-sm outline-none focus:border-violet-400" />
          <button data-testid="model-ask-send" type="submit" disabled={wanted.trim().length < 3} className="rounded-xl bg-violet-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">Nhờ dựng</button>
        </div>
        {reply && <p data-testid="model-ask-reply" role="status" className="text-xs text-stone-600">{reply}</p>}
      </form>
    </div>
  );
}
