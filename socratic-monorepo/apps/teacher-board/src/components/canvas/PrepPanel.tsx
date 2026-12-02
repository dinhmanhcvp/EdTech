'use client';

import React, {useState} from 'react';
import {ArrowUpToLine, ClipboardList, LayoutTemplate, X} from 'lucide-react';
import type {BoardPrep, PrepPlanItem} from '../../utils/boardSession';
import {MathView} from '../common/MathView';

const KIND: Record<string, string> = {slides: 'Slide', exercise: 'Bài tập', exam: 'Đề'};

/**
 * "Chuẩn bị của tiết": những gì giáo viên soạn trước ở trang quản lý (tài nguyên, mô phỏng định mở, giáo án theo mục).
 * Một chạm mở tài nguyên hoặc mô phỏng; giáo án dựng thành trang bảng (cả bài hoặc từng mục). Đáp án không bao giờ tới bảng;
 * câu hỏi nhanh gửi cho lớp từ trang quản lý (phòng do trang quản lý điều khiển).
 */
interface Props {
  prep: BoardPrep;
  onOpenResource: (id: string) => void;
  onOpenSim: (templateId: string) => void;
  /** đặt một mục (công thức, đề bài, câu hỏi) lên trang đang mở */
  onPlaceItem?: (item: PrepPlanItem) => void;
  /** dựng cả giáo án thành các trang bảng, nối sau các trang đang có */
  onBuildPages?: () => void;
}

export function PrepPanel({prep, onOpenResource, onOpenSim, onPlaceItem, onBuildPages}: Props) {
  const [open, setOpen] = useState(false);
  const plan = prep.plan?.body;
  const sims = new Map([...Object.entries(prep.simTitles), ...prep.sims.map((s): [string, string] => [s.id, s.title])]);
  return (
    <>
      <button data-testid="prep-toggle" onClick={() => setOpen((v) => !v)}
        className="absolute left-3 bottom-[16.25rem] z-30 pointer-events-auto flex items-center gap-1.5 rounded-full border border-blue-300 bg-blue-50/95 px-3 py-1.5 text-[11px] font-medium text-blue-800 shadow-md hover:bg-blue-100">
        <ClipboardList className="h-3.5 w-3.5" /> Chuẩn bị của tiết
      </button>
      {open && (
        <div data-testid="prep-panel" className="absolute left-3 bottom-[18.75rem] z-40 pointer-events-auto flex max-h-[60vh] w-96 max-w-[calc(100vw-1.5rem)] flex-col gap-2 overflow-y-auto rounded-xl border border-stone-200 bg-white p-3 text-sm shadow-xl">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-stone-800">Chuẩn bị của tiết</span>
            <button aria-label="Đóng" onClick={() => setOpen(false)} className="rounded p-1 text-stone-500 hover:bg-stone-100"><X className="h-4 w-4" /></button>
          </div>
          {prep.resources.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase text-stone-500">Tài nguyên</div>
              {prep.resources.map((r) => (
                <button key={r.id} data-testid="prep-resource" onClick={() => (onOpenResource(r.id), setOpen(false))} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-stone-100">
                  <span className="rounded bg-stone-100 px-1.5 text-[10px] text-stone-600">{KIND[r.kind] ?? r.kind}</span>
                  <span className="truncate">{r.title}</span>
                </button>
              ))}
            </div>
          )}
          {prep.sims.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase text-stone-500">Mô phỏng</div>
              {prep.sims.map((s) => (
                <button key={s.id} data-testid="prep-sim" onClick={() => (onOpenSim(s.id), setOpen(false))} className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-stone-100">{s.title}</button>
              ))}
            </div>
          )}
          {plan && (
            <div data-testid="prep-plan">
              <div className="text-[11px] font-semibold uppercase text-stone-500">Giáo án: {plan.title}</div>
              {onBuildPages && (
                <button data-testid="prep-build-pages" onClick={() => (onBuildPages(), setOpen(false))} className="my-1 flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                  <LayoutTemplate className="h-4 w-4" /> Dựng cả giáo án thành trang bảng
                </button>
              )}
              <ol className="flex flex-col gap-2">
                {plan.sections.map((sec, i) => (
                  <li key={sec.id} className="rounded-lg bg-stone-50 p-2">
                    <div className="flex items-baseline gap-2 font-semibold text-stone-800">
                      <span className="min-w-0 flex-1">{i + 1}. {sec.title}</span>
                      {sec.minutes ? <span data-testid="prep-minutes" className="shrink-0 text-[11px] font-normal text-stone-500">{sec.minutes} phút</span> : null}
                    </div>
                    {sec.objective && <div className="text-xs text-stone-500">{sec.objective}</div>}
                    <ul className="mt-1 flex flex-col gap-1 text-xs">
                      {sec.items.map((it) => (
                        <li key={it.id} className="flex items-start gap-1.5">
                          <div className="min-w-0 flex-1 overflow-x-auto">
                            {it.type === 'formula' && (
                              <span className="text-sm text-stone-800">
                                <MathView latex={it.latex} fallbackText={it.latex} />
                                {it.caption ? <span className="ml-1 text-xs text-stone-500">— {it.caption}</span> : null}
                              </span>
                            )}
                            {it.type === 'problem' && <span className="text-stone-700">Bài: {it.text}</span>}
                            {it.type === 'poll' && <span className="text-stone-700">Hỏi nhanh: {it.question} ({it.options.join(' / ')})</span>}
                            {it.type === 'sim' && (
                              <button data-testid="prep-plan-sim" onClick={() => (onOpenSim(it.templateId), setOpen(false))} className="rounded border border-blue-200 px-1.5 py-0.5 text-blue-800 hover:bg-blue-50">
                                ▶ {sims.get(it.templateId) ?? 'Mở mô phỏng'}
                              </button>
                            )}
                          </div>
                          {it.type !== 'sim' && onPlaceItem && (
                            <button data-testid="prep-place" title="Đưa mục này lên trang bảng đang mở" onClick={() => onPlaceItem(it)} className="flex shrink-0 items-center gap-1 rounded border border-stone-300 px-1.5 py-0.5 text-stone-700 hover:bg-stone-100">
                              <ArrowUpToLine className="h-3 w-3" /> Lên bảng
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </>
  );
}
