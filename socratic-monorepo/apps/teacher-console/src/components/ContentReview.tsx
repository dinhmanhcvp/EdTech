'use client';

import React, {useEffect, useState} from 'react';
import {AlertTriangle, CheckCircle2, Flag} from 'lucide-react';
import {HubError, hub, type ReviewInfo, type ReviewReport} from '../lib/hub';

/**
 * Giáo viên duyệt nội dung kho: "Đã kiểm, đúng" hoặc "Báo sai" (bắt buộc ghi sai ở đâu). Bấm lại nút đang chọn để rút phiếu.
 * Câu bị nhiều giáo viên báo sai hiện cảnh báo đỏ và không được bốc đề / phiếu luyện tự động.
 */
export function ReviewControl({itemId, review, onChange, compact}: {itemId: string; review?: ReviewInfo; onChange?: (r: ReviewInfo) => void; compact?: boolean}) {
  const [state, setState] = useState<ReviewInfo | undefined>(review);
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setState(review), [review]);

  const send = async (verdict: 'ok' | 'error' | null, text = '') => {
    setBusy(true);
    setError(null);
    try {
      const r = await hub.reviewItem(itemId, verdict, text);
      setState(r);
      onChange?.(r);
      setReporting(false);
      setNote('');
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Chưa gửi được.');
    } finally {
      setBusy(false);
    }
  };
  const s = state ?? {ok: 0, error: 0, mine: null, flagged: false};
  return (
    <div data-testid="review-control" className="flex flex-col gap-1 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        {s.flagged ? (
          <span data-testid="review-flagged" className="flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-800">
            <AlertTriangle className="h-3.5 w-3.5" /> {s.error} GV báo sai · không tự bốc
          </span>
        ) : (
          <>
            {s.ok > 0 && <span data-testid="review-ok-count" className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-800">{s.ok} GV đã kiểm</span>}
            {s.error > 0 && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">{s.error} báo sai</span>}
          </>
        )}
        <button data-testid="review-ok" disabled={busy} aria-pressed={s.mine === 'ok'} onClick={() => void send(s.mine === 'ok' ? null : 'ok')} title={s.mine === 'ok' ? 'Bấm để rút xác nhận' : 'Tôi đã kiểm câu này: đúng'}
          className="flex items-center gap-1 rounded-lg border border-emerald-300 px-2 py-0.5 text-emerald-800 disabled:opacity-40 aria-[pressed=true]:bg-emerald-600 aria-[pressed=true]:text-white">
          <CheckCircle2 className="h-3.5 w-3.5" /> {compact ? '' : s.mine === 'ok' ? 'Đã xác nhận' : 'Đúng'}
        </button>
        <button data-testid="review-report" disabled={busy} aria-pressed={s.mine === 'error'} onClick={() => (s.mine === 'error' ? void send(null) : setReporting((v) => !v))} title={s.mine === 'error' ? 'Bấm để rút báo sai' : 'Báo câu này sai'}
          className="flex items-center gap-1 rounded-lg border border-rose-300 px-2 py-0.5 text-rose-700 disabled:opacity-40 aria-[pressed=true]:bg-rose-600 aria-[pressed=true]:text-white">
          <Flag className="h-3.5 w-3.5" /> {compact ? '' : s.mine === 'error' ? 'Đã báo sai' : 'Báo sai'}
        </button>
      </div>
      {reporting && (
        <form className="flex gap-1" onSubmit={(e) => (e.preventDefault(), note.trim().length >= 3 && void send('error', note.trim()))}>
          <input data-testid="review-note" autoFocus value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Sai ở đâu? Ví dụ: ý c đáp án phải là Đúng" className="min-w-0 flex-1 rounded-lg border border-rose-300 px-2 py-1" />
          <button data-testid="review-send" disabled={busy || note.trim().length < 3} className="rounded-lg bg-rose-600 px-2 py-1 font-semibold text-white disabled:opacity-40">Gửi</button>
        </form>
      )}
      {error && <span role="alert" className="text-rose-700">{error}</span>}
    </div>
  );
}

/** Tiến độ duyệt toàn kho + các mục đang bị báo sai (không lộ ai báo), để tổ bộ môn / nhóm nội dung sửa. */
export function ReviewReports({onOpen}: {onOpen?: (bookId: string, lessonId: string) => void}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof hub.libraryReviews>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    hub.libraryReviews().then(setData).catch((e) => setError(e instanceof HubError ? e.message : 'Không tải được.'));
  }, []);
  if (error) return <p className="text-xs text-rose-700">{error}</p>;
  if (!data) return null;
  const c = data.coverage;
  return (
    <details data-testid="review-reports" className="rounded-2xl border border-rule bg-white p-3 text-sm shadow-card">
      <summary className="cursor-pointer text-stone-800">
        <b>Duyệt nội dung kho:</b> {c.checked}/{c.questions} câu đã có giáo viên xác nhận đúng · thầy cô đã duyệt {c.mine} câu
        {c.flagged > 0 && <span className="ml-1 font-semibold text-rose-700">· {c.flagged} câu đang bị báo sai</span>}
      </summary>
      <p className="mt-2 text-xs text-stone-600">
        Kho do nhóm soạn theo chương trình GDPT 2018, chưa phải bản đã thẩm định. Mỗi câu thầy cô bấm "Đúng" hoặc "Báo sai" (kèm ghi chú) giúp đồng nghiệp tin dùng.
        Câu bị từ {data.flagAfter} giáo viên báo sai trở lên (nhiều hơn số xác nhận) không được bốc đề tự động. Khi nhóm nội dung sửa câu, phiếu cũ không còn tính.
      </p>
      {data.reports.length === 0 ? (
        <p className="mt-2 text-xs text-stone-500">Chưa có báo sai nào.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {data.reports.map((r) => (
            <li key={r.id} data-testid="review-report-item" className={`rounded-lg border px-2.5 py-1.5 text-xs ${r.flagged ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-stone-800">{r.lessonTitle}</b>
                <span className="text-stone-500">{r.kind === 'lesson' ? 'Nội dung bài' : r.id}</span>
                <span className="text-rose-700">{r.error} báo sai</span>
                {r.ok > 0 && <span className="text-emerald-700">{r.ok} xác nhận đúng</span>}
                {onOpen && <button onClick={() => onOpen(r.bookId, r.lessonId)} className="ml-auto font-semibold text-brand-700 underline">Mở bài</button>}
              </div>
              {r.text && <p className="mt-0.5 line-clamp-2 text-stone-700">{r.text}</p>}
              <ul className="mt-0.5 list-disc pl-4 text-stone-800">{r.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
