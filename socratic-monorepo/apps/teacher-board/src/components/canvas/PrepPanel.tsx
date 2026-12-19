'use client';

import React, {useState} from 'react';
import {ArrowUpToLine, ClipboardList, LayoutTemplate, X} from 'lucide-react';
import {SessionError, getPlanPrep, listPlans, type BoardPrep, type PlanMeta, type PrepPlanItem} from '../../utils/boardSession';
import {MathView} from '../common/MathView';
import {MathText} from '../ui/MathText';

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
  /** trang bảng đang mang đầu mục của từng phần (null = phần đó chưa có trên bảng) */
  sectionPages?: (number | null)[];
  /** phần đang dạy (theo trang đang mở), -1 nếu không xác định */
  current?: number;
  onGoPage?: (page: number) => void;
  /** mã bảng của tiết: có thì mở được mọi giáo án của giáo viên trên trang quản lý */
  token?: string;
  /** giáo viên chọn giáo án khác trên bảng: thay giáo án của phần chuẩn bị */
  onChoosePlan?: (p: Pick<BoardPrep, 'plan' | 'simTitles'>) => void;
  fetchImpl?: typeof fetch;
}

export function PrepPanel({prep, onOpenResource, onOpenSim, onPlaceItem, onBuildPages, sectionPages = [], current = -1, onGoPage, token, onChoosePlan, fetchImpl}: Props) {
  const [open, setOpen] = useState(false);
  // giáo án trên trang quản lý (tải khi mở ngăn)
  const [plans, setPlans] = useState<PlanMeta[] | null>(null);
  const [planErr, setPlanErr] = useState<string | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const canChoose = !!token && !!onChoosePlan;
  const loadPlans = () => {
    if (!canChoose) return;
    setPlanErr(null);
    listPlans(token!, fetchImpl ?? fetch)
      .then((r) => setPlans(r.plans))
      .catch((e) => (setPlans([]), setPlanErr(e instanceof SessionError ? e.message : 'Không tải được giáo án.')));
  };
  const choosePlan = (id: string) => {
    setLoadingPlan(id);
    setPlanErr(null);
    getPlanPrep(token!, id, fetchImpl ?? fetch)
      .then((p) => onChoosePlan!(p))
      .catch((e) => setPlanErr(e instanceof SessionError ? e.message : 'Không mở được giáo án.'))
      .finally(() => setLoadingPlan(null));
  };
  // giáo án đã dựng (tự dựng khi ghép): bấm "dựng" lần nữa là nhân đôi trang, nên phải bấm hai lần mới dựng thêm bản mới
  const [confirmBuild, setConfirmBuild] = useState(false);
  const onBoard = sectionPages.filter((p): p is number => p !== null);
  const built = onBoard.length > 0;
  const plan = prep.plan?.body;
  const sims = new Map([...Object.entries(prep.simTitles), ...prep.sims.map((s): [string, string] => [s.id, s.title])]);
  return (
    <>
      <button data-testid="prep-toggle" onClick={() => (open ? setOpen(false) : (setOpen(true), loadPlans()))}
        className="absolute left-3 bottom-[16.25rem] z-30 pointer-events-auto flex items-center gap-1.5 rounded-full border border-blue-300 bg-blue-50/95 px-3 py-1.5 text-[11px] font-medium text-blue-800 shadow-md hover:bg-blue-100">
        <ClipboardList className="h-3.5 w-3.5" /> Chuẩn bị bài giảng
      </button>
      {open && (
        <div data-testid="prep-panel" className="absolute left-3 bottom-[18.75rem] z-40 pointer-events-auto flex max-h-[60vh] w-96 max-w-[calc(100vw-1.5rem)] flex-col gap-2 overflow-y-auto rounded-xl border border-stone-200 bg-white p-3 text-sm shadow-xl">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-stone-800">Chuẩn bị bài giảng</span>
            <button aria-label="Đóng" onClick={() => setOpen(false)} className="rounded p-1 text-stone-500 hover:bg-stone-100"><X className="h-4 w-4" /></button>
          </div>
          {canChoose && (
            <div data-testid="prep-plans">
              <div className="text-[11px] font-semibold uppercase text-stone-500">Giáo án trên trang quản lý</div>
              {planErr && <p className="text-xs text-rose-600">{planErr}</p>}
              {plans === null && !planErr && <p className="px-2 py-1 text-xs text-stone-500">Đang tải…</p>}
              {plans?.length === 0 && !planErr && <p className="px-2 py-1 text-xs text-stone-500">Chưa có giáo án. Soạn ở trang quản lý → Giáo án.</p>}
              <ul className="flex max-h-36 flex-col overflow-y-auto">
                {plans?.map((pl) => (
                  <li key={pl.id}>
                    <button data-testid="prep-plan-choice" disabled={!!loadingPlan} onClick={() => choosePlan(pl.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-stone-100 disabled:opacity-60">
                      <span className="min-w-0 flex-1 truncate">{pl.title || 'Giáo án chưa đặt tên'}</span>
                      {prep.plan?.id === pl.id ? <span className="shrink-0 rounded bg-blue-600 px-1.5 text-[10px] text-white">đang mở</span> : loadingPlan === pl.id ? <span className="shrink-0 text-[10px] text-stone-500">đang mở…</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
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
              {built && (
                <div data-testid="prep-built-note" className="my-1 rounded-lg bg-emerald-50 px-2 py-1.5 text-xs text-emerald-900">
                  Giáo án đã ở trên bảng (trang {Math.min(...onBoard) + 1}–{Math.max(...onBoard) + 1}). Chạm tên phần để tới trang đó.
                </div>
              )}
              {onBuildPages && !built && (
                <button data-testid="prep-build-pages" onClick={() => (onBuildPages(), setOpen(false))} className="my-1 flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                  <LayoutTemplate className="h-4 w-4" /> Dựng cả giáo án thành trang bảng
                </button>
              )}
              <ol className="flex flex-col gap-2">
                {plan.sections.map((sec, i) => (
                  <li key={sec.id} data-testid="prep-section" data-current={i === current ? 'true' : undefined} className={`rounded-lg p-2 ${i === current ? 'bg-blue-50 ring-1 ring-blue-300' : 'bg-stone-50'}`}>
                    <div className="flex items-baseline gap-2 font-semibold text-stone-800">
                      {sectionPages[i] != null && onGoPage ? (
                        <button data-testid="prep-goto" title={`Tới trang ${(sectionPages[i] as number) + 1}`} onClick={() => (onGoPage(sectionPages[i] as number), setOpen(false))} className="min-w-0 flex-1 text-left hover:text-blue-700 hover:underline">
                          {i + 1}. {sec.title}
                        </button>
                      ) : (
                        <span className="min-w-0 flex-1">{i + 1}. {sec.title}</span>
                      )}
                      {i === current && <span className="shrink-0 rounded bg-blue-600 px-1.5 text-[10px] font-medium text-white">đang dạy</span>}
                      {sectionPages[i] != null && <span className="shrink-0 text-[11px] font-normal text-stone-500">tr. {(sectionPages[i] as number) + 1}</span>}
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
                            {it.type === 'problem' && (
                              <span className="text-stone-700" data-testid="prep-problem">
                                Bài: <MathText text={it.text} />
                                {it.latex ? <span className="block text-sm text-stone-800"><MathView latex={it.latex} fallbackText={it.latex} /></span> : null}
                              </span>
                            )}
                            {it.type === 'poll' && (
                              <span className="text-stone-700">
                                Hỏi nhanh: <MathText text={it.question} /> ({it.options.map((o, k) => <React.Fragment key={k}>{k ? ' / ' : ''}<MathText text={o} /></React.Fragment>)})
                                <span className="block text-[10px] text-stone-500">Gửi cho lớp bình chọn: từ điện thoại (trang quản lý → Lớp)</span>
                              </span>
                            )}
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
              {onBuildPages && built && (
                <button
                  data-testid="prep-build-pages"
                  onClick={() => (confirmBuild ? (onBuildPages(), setConfirmBuild(false), setOpen(false)) : setConfirmBuild(true))}
                  className={`mt-2 w-full rounded-lg border px-3 py-1.5 text-xs ${confirmBuild ? 'border-amber-400 bg-amber-50 font-semibold text-amber-900' : 'border-stone-300 text-stone-600 hover:bg-stone-50'}`}
                >
                  {confirmBuild ? 'Bấm lần nữa để thêm một bản giáo án mới vào cuối bảng' : 'Dựng thêm một bản mới (nối sau các trang đang có)'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
