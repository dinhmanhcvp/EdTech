'use client';

import React, {useEffect, useState} from 'react';
import {ChevronLeft, ChevronRight, FlaskConical, LayoutTemplate, MonitorUp, X} from 'lucide-react';
import {ApiError, api} from '../lib/api';
import {hub, type PlanBody} from '../lib/hub';
import type {LiveState} from '../lib/live';
import type {Period} from '../lib/types';
import {Formula} from './Formula';

const KIND: Record<string, string> = {slides: 'Slide', exercise: 'Bài tập', exam: 'Đề'};

/**
 * Điều khiển bảng từ điện thoại khi đang dạy: lật trang bảng / trang slide, mở tài liệu, mô phỏng, dựng giáo án, đưa từng mục lên bảng.
 * Bảng báo lại trang đang mở nên điện thoại luôn biết bảng đang chiếu gì. Bảng chưa ghép: nhập mã chờ đang hiện trên bảng để nhận bảng.
 */
export function BoardRemote({period, live, send, onClaimed}: {period: Period; live: LiveState; send: (m: Record<string, unknown>) => boolean; onClaimed?: () => void}) {
  const [titles, setTitles] = useState<Record<string, {title: string; kind: string}>>({});
  const [sims, setSims] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<PlanBody | null>(null);
  const [code, setCode] = useState('');
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    // tên hiển thị chỉ để dễ nhìn: lỗi tải không được làm hỏng màn hình đang dạy
    Promise.resolve().then(() => hub.resources()).then((rs) => setTitles(Object.fromEntries(rs.map((r) => [r.id, {title: r.title, kind: r.kind}])))).catch(() => setTitles({}));
    Promise.resolve().then(() => api.simCatalog()).then((c) => setSims(Object.fromEntries(c.map((s) => [s.id, s.title])))).catch(() => setSims({}));
  }, []);
  useEffect(() => {
    if (!period.plan_id) return setPlan(null);
    const id = period.plan_id;
    Promise.resolve().then(() => hub.plan(id)).then((p) => setPlan(p.body)).catch(() => setPlan(null));
  }, [period.plan_id]);

  const cmd = (m: Record<string, unknown>, done?: string) => {
    const ok = send({type: 'REMOTE', ...m});
    setNote(ok ? done ?? null : 'Mất kết nối phòng học, đang nối lại…');
  };
  const claim = async () => {
    setNote(null);
    try {
      await api.claimBoard(code, period.id);
      setCode('');
      setNote('Đã nhận bảng. Bảng đang nạp chuẩn bị của tiết.');
      onClaimed?.();
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : 'Không nhận được bảng.');
    }
  };

  const b = live.board;
  const viewer = b?.viewer;
  const big = 'flex flex-1 items-center justify-center gap-1 rounded-xl border border-rule bg-white py-4 text-base font-semibold text-stone-800 active:bg-stone-100 disabled:opacity-40';
  const chip = 'flex items-center gap-1.5 rounded-lg border border-rule bg-white px-3 py-2 text-left text-sm text-stone-800 active:bg-stone-100 disabled:opacity-40';
  const off = !live.boardOnline;

  return (
    <section data-testid="board-remote" className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50/30 p-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <MonitorUp className="h-4 w-4 text-brand-700" />
        <h3 className="whitespace-nowrap text-sm font-semibold text-stone-900">Điều khiển bảng</h3>
        <span data-testid="remote-status" className="w-full text-xs text-stone-600 sm:ml-auto sm:w-auto">
          {off ? 'Bảng chưa ghép' : viewer ? `Đang chiếu: ${titles[viewer.id]?.title ?? 'tài liệu'} · trang ${viewer.page + 1}/${viewer.pages || '…'}` : b ? `Trang bảng ${b.page + 1}/${b.pages}` : 'Bảng đã ghép'}
          {b?.sim ? ` · mô phỏng ${sims[b.sim] ?? ''}` : ''}
        </span>
      </div>

      {off && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-white p-2.5 text-sm">
          <span className="text-stone-700">Bảng đang hiện mã chờ ghép? Nhập mã trên bảng (hoặc quét QR trên bảng bằng camera điện thoại):</span>
          <div className="flex gap-2">
            <input data-testid="remote-claim-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="______" className="min-w-0 flex-1 rounded-lg border border-[#DCD9D0] px-2 py-2 text-center font-mono text-xl tracking-[0.3em]" />
            <button data-testid="remote-claim" disabled={code.length !== 6} onClick={() => void claim()} className="rounded-lg bg-brand-600 px-3 font-semibold text-white disabled:opacity-40">Nhận bảng</button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button data-testid="remote-prev" disabled={off} onClick={() => cmd({cmd: 'page_prev'})} className={big}><ChevronLeft className="h-5 w-5" /> Trước</button>
        <button data-testid="remote-next" disabled={off} onClick={() => cmd({cmd: 'page_next'})} className={big}>Sau <ChevronRight className="h-5 w-5" /></button>
      </div>
      {(viewer || b?.sim) && (
        <div className="flex gap-2">
          {viewer && <button data-testid="remote-close-resource" onClick={() => cmd({cmd: 'close_resource'})} className={chip}><X className="h-4 w-4" /> Đóng tài liệu, về bảng viết</button>}
          {b?.sim && <button data-testid="remote-close-sim" onClick={() => cmd({cmd: 'close_sim'})} className={chip}><X className="h-4 w-4" /> Đóng mô phỏng</button>}
        </div>
      )}

      {(period.resource_ids?.length ?? 0) > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Tài liệu của tiết</span>
          {period.resource_ids!.map((id) => (
            <button key={id} data-testid="remote-open-resource" disabled={off} aria-pressed={viewer?.id === id} onClick={() => cmd({cmd: 'open_resource', id})} className={`${chip} aria-[pressed=true]:border-brand-500 aria-[pressed=true]:bg-brand-50`}>
              <span className="rounded bg-stone-100 px-1.5 text-[10px] text-stone-600">{KIND[titles[id]?.kind ?? ''] ?? 'Tài liệu'}</span>
              <span className="truncate">{titles[id]?.title ?? 'Tài liệu đã xóa'}</span>
            </button>
          ))}
        </div>
      )}
      {(period.sims?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {period.sims!.map((id) => (
            <button key={id} data-testid="remote-open-sim" disabled={off} onClick={() => cmd({cmd: 'open_sim', id})} className={chip}><FlaskConical className="h-4 w-4 text-brand-600" /> {sims[id] ?? id}</button>
          ))}
        </div>
      )}
      {plan && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="flex-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500">Giáo án: {plan.title}</span>
            <button data-testid="remote-build-plan" disabled={off} onClick={() => cmd({cmd: 'build_plan'}, 'Bảng đang dựng các trang từ giáo án.')} className="flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"><LayoutTemplate className="h-3.5 w-3.5" /> Dựng thành trang bảng</button>
          </div>
          {plan.sections.map((s, i) => (
            <details key={s.id} className="rounded-xl bg-white px-2.5 py-1.5 text-sm">
              <summary className="cursor-pointer font-medium text-stone-800">{i + 1}. {s.title}{s.minutes ? <span className="ml-1 text-xs font-normal text-stone-500">· {s.minutes} phút</span> : null}</summary>
              <ul className="mt-1 flex flex-col gap-1">
                {s.items.map((it) => (
                  <li key={it.id} className="flex items-center gap-2 text-xs">
                    <span className="min-w-0 flex-1 truncate text-stone-700">
                      {it.type === 'formula' ? <Formula latex={it.latex} /> : it.type === 'problem' ? `Bài: ${it.text}` : it.type === 'poll' ? `Hỏi nhanh: ${it.question}` : `Mô phỏng: ${sims[it.templateId] ?? it.templateId}`}
                    </span>
                    {it.type === 'sim' ? (
                      <button disabled={off} onClick={() => cmd({cmd: 'open_sim', id: it.templateId})} className="shrink-0 rounded-lg border border-rule px-2 py-1 disabled:opacity-40">Mở</button>
                    ) : (
                      <button data-testid="remote-place" disabled={off} onClick={() => cmd({cmd: 'place_item', sectionId: s.id, itemId: it.id}, 'Đã đưa lên trang bảng đang mở.')} className="shrink-0 rounded-lg border border-rule px-2 py-1 disabled:opacity-40">Lên bảng</button>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
      {note && <p role="status" className="text-xs text-stone-600">{note}</p>}
    </section>
  );
}
