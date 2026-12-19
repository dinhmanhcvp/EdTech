'use client';

import React, {useRef, useState} from 'react';
import {FolderOpen, Library, RefreshCw, X} from 'lucide-react';
import type {Stroke} from '../../utils/lassoGeometry';
import {SessionError, getConsoleLesson, getPackage, listConsoleLessons, listPackages, saveLessonToConsole, updateConsoleLesson, type ConsoleLessonMeta, type PackageMeta} from '../../utils/boardSession';
import {compactPages, foldVi, isEmptyBoard, suggestTitle} from '../../utils/lessonLibrary';

interface Props {
  /** mã bảng của tiết đang ghép */
  token: string;
  /** lớp của tiết: thư mục mặc định khi lưu */
  defaultFolder?: string;
  getPages: () => Stroke[][];
  loadPages: (pages: Stroke[][]) => void;
  /** thay được khi kiểm thử */
  fetchImpl?: typeof fetch;
}

const when = (t: number) => new Date(t * (t < 1e12 ? 1000 : 1)).toLocaleString('vi-VN', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'});
const errText = (e: unknown, fallback: string) => (e instanceof SessionError ? e.message : fallback);

/**
 * "Thư viện bài" khi bảng đã ghép với tiết: đọc / lưu thẳng vào kho Bài soạn của giáo viên dạy tiết trên trang quản lý
 * (không dùng bộ nhớ dùng chung của máy bảng). Bài soạn ở trang quản lý mở được trên bảng và ngược lại.
 */
export function ConsoleLibraryPanel({token, defaultFolder = '', getPages, loadPages, fetchImpl}: Props) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<ConsoleLessonMeta[] | null>(null);
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [current, setCurrent] = useState<{id: string; title: string; folder: string} | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{kind: 'ok' | 'err'; text: string} | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  // "Các tiết đã dạy": gói tiết của chính giáo viên (cùng lớp đứng trước) — mở lại trang bảng của buổi trước
  const [tab, setTab] = useState<'lessons' | 'periods'>('lessons');
  const [pkgs, setPkgs] = useState<PackageMeta[] | null>(null);
  const savedSig = useRef('');
  const f = fetchImpl ?? fetch;

  const refresh = async () => {
    setList(null);
    try {
      setList(await listConsoleLessons(token, f));
    } catch (e) {
      setList([]);
      setMsg({kind: 'err', text: errText(e, 'Không tải được bài soạn.')});
    }
  };

  const refreshPkgs = async () => {
    setPkgs(null);
    try {
      setPkgs(await listPackages(token, f));
    } catch (e) {
      setPkgs([]);
      setMsg({kind: 'err', text: errText(e, 'Không tải được các tiết đã dạy.')});
    }
  };

  const openButton = (
    <button
      data-testid="console-library-open"
      onClick={() => {
        setMsg(null);
        setConfirmId(null);
        setOpen(true);
        void refresh();
      }}
      title="Bài soạn của bạn trên trang quản lý: mở lên bảng hoặc lưu bảng vào"
      className="absolute left-3 bottom-[6.25rem] z-30 pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/95 border border-[#DCD9D0] shadow-md px-3 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
    >
      <Library className="w-3.5 h-3.5" />
      Thư viện bài
    </button>
  );
  if (!open) return openButton;

  const boardNow = getPages();
  const boardHasContent = !isEmptyBoard(boardNow);
  const unsaved = boardHasContent && JSON.stringify(compactPages(boardNow)) !== savedSig.current;
  const q = foldVi(query.trim());
  const shown = (list ?? []).filter((m) => !q || foldVi(`${m.title} ${m.folder}`).includes(q));

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await job();
    } finally {
      setBusy(false);
    }
  };
  const save = (asNew: boolean) =>
    run(async () => {
      const pages = getPages();
      const name = title.trim() || (!asNew && current?.title) || suggestTitle(pages);
      try {
        const r = !asNew && current ? await updateConsoleLesson(token, current.id, name, current.folder, pages, f) : await saveLessonToConsole(token, name, defaultFolder, pages, f);
        setCurrent({id: r.id, title: r.title, folder: !asNew && current ? current.folder : defaultFolder});
        setTitle(r.title);
        savedSig.current = JSON.stringify(compactPages(pages));
        setMsg({kind: 'ok', text: !asNew && current ? `Đã cập nhật “${r.title}” trên trang quản lý.` : `Đã lưu “${r.title}” (${r.page_count} trang) vào Bài soạn.`});
        await refresh();
      } catch (e) {
        setMsg({kind: 'err', text: errText(e, 'Không lưu được.')});
      }
    });
  const openPeriod = (pid: string) =>
    run(async () => {
      try {
        const pk = await getPackage(token, pid, f);
        loadPages(pk.pages.length ? pk.pages : [[]]);
        savedSig.current = JSON.stringify(compactPages(pk.pages));
        setCurrent(null);
        setTitle(pk.title);
        setConfirmId(null);
        setOpen(false);
      } catch (e) {
        setMsg({kind: 'err', text: errText(e, 'Không mở được tiết này.')});
      }
    });
  const openLesson = (id: string) =>
    run(async () => {
      try {
        const les = await getConsoleLesson(token, id, f);
        loadPages(les.pages.length ? les.pages : [[]]);
        savedSig.current = JSON.stringify(compactPages(les.pages));
        setCurrent({id: les.id, title: les.title, folder: les.folder});
        setTitle(les.title);
        setConfirmId(null);
        setOpen(false);
      } catch (e) {
        setMsg({kind: 'err', text: errText(e, 'Không mở được bài này.')});
      }
    });

  return (
    <div data-testid="console-library" data-source="console" className="absolute inset-0 z-40 flex items-center justify-center bg-stone-900/30 p-4 pointer-events-auto">
      <div className="flex max-h-full w-full max-w-2xl flex-col gap-3 overflow-hidden rounded-2xl border border-[#DCD9D0] bg-white p-4 shadow-xl">
        <div className="flex items-center gap-2">
          <Library className="h-4 w-4 text-blue-600" />
          <h2 className="flex-1 text-sm font-semibold text-stone-900">Bài soạn của bạn</h2>
          <button data-testid="clib-refresh" onClick={() => void (tab === 'periods' ? refreshPkgs() : refresh())} className="rounded-full p-1 text-stone-500 hover:bg-stone-100" aria-label="Tải lại" title="Tải lại">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button data-testid="clib-close" onClick={() => setOpen(false)} className="rounded-full p-1 text-stone-500 hover:bg-stone-100" aria-label="Đóng">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-2 rounded-xl bg-stone-50 p-2.5">
          <label className="flex min-w-[10rem] flex-1 flex-col gap-0.5 text-[11px] text-stone-500">
            Tên bài
            <input data-testid="clib-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={boardHasContent ? `Để trống sẽ lưu là “${suggestTitle(boardNow)}”` : 'VD: Hàm số bậc hai – tiết 1'} className="rounded-md border border-stone-300 bg-white px-2 py-1 text-sm text-stone-900" />
          </label>
          <button data-testid="clib-save" onClick={() => void save(false)} disabled={!boardHasContent || busy} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:bg-stone-300">
            {current ? 'Cập nhật bài đang mở' : 'Lưu bảng này'}
          </button>
          {current && (
            <button data-testid="clib-save-new" onClick={() => void save(true)} disabled={!boardHasContent || busy} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50">
              Lưu thành bài mới
            </button>
          )}
        </div>

        {msg && (
          <p data-testid="clib-msg" role={msg.kind === 'err' ? 'alert' : 'status'} className={`rounded-lg px-3 py-1.5 text-xs ${msg.kind === 'err' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {msg.text}
          </p>
        )}

        <div className="flex gap-1.5" role="tablist">
          {([['lessons', 'Bài soạn'], ['periods', 'Các tiết đã dạy']] as const).map(([k, label]) => (
            <button key={k} role="tab" data-testid={`clib-tab-${k}`} aria-selected={tab === k}
              onClick={() => (setTab(k), setConfirmId(null), k === 'periods' && pkgs === null ? void refreshPkgs() : undefined)}
              className="rounded-lg px-3 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100 aria-selected:bg-blue-600 aria-selected:text-white">
              {label}
            </button>
          ))}
        </div>

        {tab === 'periods' ? (
          <ul data-testid="clib-periods" className="min-h-[6rem] flex-1 overflow-auto rounded-xl border border-stone-200">
            {pkgs === null && <li className="px-4 py-6 text-center text-sm text-stone-500">Đang tải…</li>}
            {pkgs?.length === 0 && (
              <li data-testid="clib-periods-empty" className="px-4 py-6 text-center text-sm text-stone-500">Chưa có tiết nào được đóng gói. Hết tiết, bảng tự lưu gói (dàn bài, trang bảng, giáo án); hoặc bấm “Lưu gói tiết” trong Vi bài giảng.</li>
            )}
            {pkgs?.map((pk) => (
              <li key={pk.period_id} data-testid="clib-period" className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-3 py-2 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-stone-900">{pk.title}</div>
                  <div className="text-[11px] text-stone-500">
                    {pk.class_name ? `${pk.class_name} · ` : ''}
                    {when(pk.started_at ?? pk.updated_at)}{pk.sections ? ` · ${pk.sections} phần` : ''}{pk.source === 'auto' ? ' · tự đóng gói' : ''}{pk.stats.durationMs ? ` · ${Math.round(pk.stats.durationMs / 60000)} phút` : ''}{pk.has_pages ? '' : ' · không có trang bảng'}
                  </div>
                  {pk.topics.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {pk.topics.slice(0, 6).map((t) => (
                        <span key={t.id} className={`rounded-full px-1.5 py-0.5 text-[10px] ${t.source === 'plan' ? 'bg-blue-50 text-blue-700' : 'bg-stone-100 text-stone-600'}`}>{t.label}</span>
                      ))}
                    </div>
                  )}
                </div>
                {confirmId === pk.period_id ? (
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-stone-600">Bảng hiện tại có phần chưa lưu sẽ bị thay.</span>
                    <button data-testid="clib-period-confirm" disabled={busy} onClick={() => void openPeriod(pk.period_id)} className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700">Mở lại</button>
                    <button onClick={() => setConfirmId(null)} className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100">Hủy</button>
                  </div>
                ) : (
                  <button data-testid="clib-period-open" disabled={busy || !pk.has_pages} onClick={() => (unsaved ? setConfirmId(pk.period_id) : void openPeriod(pk.period_id))}
                    className="flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50">
                    <FolderOpen className="h-3.5 w-3.5" /> Mở lại
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
        <>
        <input data-testid="clib-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tên hoặc thư mục…" className="rounded-md border border-stone-300 px-2 py-1 text-sm" aria-label="Tìm bài" />

        <ul data-testid="clib-list" className="min-h-[6rem] flex-1 overflow-auto rounded-xl border border-stone-200">
          {list === null && <li className="px-4 py-6 text-center text-sm text-stone-500">Đang tải…</li>}
          {list !== null && shown.length === 0 && (
            <li data-testid="clib-empty" className="px-4 py-6 text-center text-sm text-stone-500">
              {list.length === 0 ? 'Chưa có bài soạn. Soạn ở trang quản lý → Bài soạn, hoặc viết bảng rồi bấm “Lưu bảng này”.' : 'Không có bài khớp từ khóa.'}
            </li>
          )}
          {shown.map((m) => (
            <li key={m.id} data-testid="clib-item" data-id={m.id} className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-3 py-2 last:border-b-0">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-stone-900">
                  {m.title}
                  {m.id === current?.id && <span className="ml-1.5 rounded bg-blue-100 px-1 text-[10px] text-blue-700">đang mở</span>}
                </div>
                <div className="text-[11px] text-stone-500">
                  {m.folder ? `${m.folder} · ` : ''}
                  {m.page_count} trang · {when(m.updated_at)}
                </div>
              </div>
              {confirmId === m.id ? (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-stone-600">Bảng hiện tại có phần chưa lưu sẽ bị thay.</span>
                  <button data-testid="clib-confirm" disabled={busy} onClick={() => void openLesson(m.id)} className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700">
                    Mở bài
                  </button>
                  <button data-testid="clib-cancel" onClick={() => setConfirmId(null)} className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100">
                    Hủy
                  </button>
                </div>
              ) : (
                <button data-testid="clib-open" disabled={busy} onClick={() => (unsaved ? setConfirmId(m.id) : void openLesson(m.id))} className="flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100">
                  <FolderOpen className="h-3.5 w-3.5" />
                  Mở
                </button>
              )}
            </li>
          ))}
        </ul>
        </>
        )}
        <p className="text-[11px] text-stone-400">Bài lưu vào trang quản lý của giáo viên dạy tiết này (Bài soạn), không lưu trên máy bảng. Sửa, xóa, sắp thư mục ở trang quản lý.</p>
      </div>
    </div>
  );
}
