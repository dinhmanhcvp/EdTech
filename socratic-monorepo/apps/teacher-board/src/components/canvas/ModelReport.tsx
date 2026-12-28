'use client';

import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Flag, Mic, Square, X} from 'lucide-react';
import {PRESETS} from '../../utils/presets';
import {REPORT_KINDS, hubModels, reportModel, reviseModel} from '../../utils/userModels/request';
import {chromeProvider, chromeSupported} from '../../utils/voice/stt/chromeProvider';
import type {SttSession} from '../../utils/voice/stt/types';

const FIELD = 'w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800';
const SEND = 'min-h-[40px] self-end rounded-xl px-4 text-sm font-semibold disabled:opacity-40';

/** Nút "Báo sai" trên mô hình do AI dựng: báo lỗi cho người phụ trách, hoặc nói cần sửa gì để dựng bản mới. */
export function ModelReport({templateId, small}: {templateId: string; small?: boolean}) {
  const src = hubModels.get(templateId);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('knowledge');
  const [note, setNote] = useState('');
  const [say, setSay] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const mic = useRef<SttSession | null>(null);
  const stop = () => {
    mic.current?.stop();
    mic.current = null;
    setListening(false);
  };
  useEffect(() => () => mic.current?.stop(), []);
  if (!src) return null;

  const dictate = () => {
    if (listening) return mic.current?.finish ? mic.current.finish() : stop();
    setListening(true);
    mic.current = chromeProvider().start({
      onPartial: () => {},
      onFinal: (t) => setSay((s) => `${s} ${t}`.trim().slice(0, 300)),
      onError: () => {
        stop();
        setNotice('Không nghe được. Thầy cô gõ giúp.');
      },
      onEnd: stop,
    });
  };
  const run = async (action: () => Promise<string>, clear: () => void) => {
    stop();
    setBusy(true);
    const got = await action();
    setBusy(false);
    setNotice(got);
    if (got.startsWith('Đã gửi')) clear();
  };
  const close = () => {
    stop();
    setOpen(false);
    setNotice('');
  };
  return (
    <>
      <button type="button" data-testid="model-report-btn" onClick={() => setOpen(true)} title="Báo mô hình sai hoặc nhờ sửa" aria-label="Báo sai"
        className={small ? 'flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-stone-700 hover:bg-stone-100' : 'flex cursor-pointer items-center gap-1 rounded-lg border border-[#DCD9D0] bg-white px-2.5 py-1 text-xs font-medium text-stone-700 shadow-sm hover:bg-stone-50'}>
        <Flag className="h-3.5 w-3.5" />
        {!small && <span>Báo sai</span>}
      </button>
      {open && createPortal(
        // chặn sự kiện lan về khung mô hình (kéo dời) và phím tắt của bảng
        <div data-testid="model-report" data-chalk-tab="" role="dialog" aria-modal="true" aria-label="Báo sai mô hình" onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {e.stopPropagation(); if (e.key === 'Escape') close();}} className="fixed inset-0 z-[90] flex items-center justify-center bg-stone-900/30 p-3">
          <div className="flex max-h-full w-[min(100%,380px)] flex-col gap-2 overflow-y-auto rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <b className="text-sm text-stone-800">Mô hình này sai ở đâu?</b>
              <button type="button" autoFocus aria-label="Đóng" onClick={close} className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"><X className="h-4 w-4" /></button>
            </div>
            <select aria-label="Loại lỗi" data-testid="report-kind" value={kind} onChange={(e) => setKind(e.target.value)} className={FIELD}>
              {Object.entries(REPORT_KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
            <input aria-label="Ghi thêm" data-testid="report-note" maxLength={300} placeholder="Ghi thêm (không bắt buộc)" value={note} onChange={(e) => setNote(e.target.value)} className={FIELD} />
            <button type="button" data-testid="report-send" disabled={busy} onClick={() => void run(() => reportModel(src, kind, note), () => setNote(''))} className={`${SEND} border border-rose-300 text-rose-700`}>Gửi báo sai</button>
            <label className="mt-1 border-t border-stone-200 pt-2 text-sm font-semibold text-stone-800" htmlFor="model-say">Nói cần sửa gì</label>
            <textarea id="model-say" data-testid="revise-say" rows={3} maxLength={300} placeholder="Ví dụ: ghi đơn vị trên trục, cho pít-tông to hơn" value={say} onChange={(e) => setSay(e.target.value)} className={FIELD} />
            <div className="flex items-center justify-between gap-2">
              {chromeSupported() ? (
                <button type="button" data-testid="revise-mic" aria-pressed={listening} aria-label={listening ? 'Dừng nghe' : 'Đọc bằng giọng nói'} onClick={dictate} className={`rounded-full border p-2 ${listening ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-stone-300 text-stone-600'}`}>
                  {listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              ) : <span />}
              <button type="button" data-testid="revise-send" disabled={busy || say.trim().length < 3} onClick={() => void run(() => reviseModel(src, say.trim(), PRESETS[templateId]?.title ?? src.mid), () => setSay(''))} className={`${SEND} bg-violet-700 text-white`}>Nhờ sửa</button>
            </div>
            {notice && <p role="status" data-testid="report-notice" className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-900">{notice}</p>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
