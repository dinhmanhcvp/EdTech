'use client';

import React, {useEffect, useState} from 'react';
import Link from 'next/link';
import {Target, X} from 'lucide-react';
import {HubError, hub, type AssignedRun, type Practice} from '../lib/hub';
import {addToCart, loadCart, saveCart, LEVEL_LABEL} from '../lib/bank';
import {defaultDue} from './AssignDialog';
import {MathText} from './MathText';

/**
 * Phiếu luyện tập theo lỗ hổng của MỘT lớp: kiến thức yếu nhất (từ kết quả học thật của lớp) → câu cùng bài trong kho học liệu.
 * Một chạm "Tạo phiếu & giao về nhà" = ghép phiếu có trang in sẵn + giao cho lớp hạn 3 ngày.
 */
export function PracticePanel({consoleClassId, className, onClose}: {consoleClassId: string; className: string; onClose: () => void}) {
  const [p, setP] = useState<Practice | null>(null);
  const [skip, setSkip] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<AssignedRun | null>(null);

  useEffect(() => {
    hub.practice(consoleClassId).then(setP).catch((e) => setError(e instanceof HubError ? e.message : 'Không tải được.'));
  }, [consoleClassId]);

  const qs = (p?.questions ?? []).filter((q) => !skip.includes(q.id));
  const make = async () => {
    if (!p?.subject || !qs.length) return;
    setBusy(true);
    setError(null);
    try {
      const title = `Luyện tập: ${p.chosen.map((k) => k.label).join(', ')} · ${className}`.slice(0, 160);
      const made = await hub.compose({title, subject: p.subject, kind: 'exercise', questions: qs, showLevel: true});
      const r = await hub.assignMany(made.id, [consoleClassId], defaultDue());
      setRun(r.runs[0]);
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tạo được phiếu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section data-testid="practice-panel" className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50/50 p-4">
      <div className="flex items-center gap-2">
        <Target className="h-4 w-4 text-amber-700" />
        <b className="flex-1 text-stone-900">Phiếu luyện lỗ hổng · lớp {className}</b>
        <button aria-label="Đóng" onClick={onClose} className="rounded-lg p-1 text-stone-500 hover:bg-white"><X className="h-4 w-4" /></button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">{error}</p>}
      {!p && !error && <p className="text-sm text-stone-500">Đang tìm kiến thức yếu của lớp…</p>}
      {p && p.chosen.length === 0 && <p data-testid="practice-none" className="text-sm text-stone-600">Lớp chưa có kiến thức nào dưới mức vững (hoặc chưa đủ bài làm để đánh giá). Giao thêm bài rồi quay lại.</p>}
      {p && p.chosen.length > 0 && (
        <>
          <p className="text-sm text-stone-700">
            Kiến thức yếu nhất: {p.weakKcs.slice(0, 3).map((k) => <span key={k.id} className="mr-1 rounded bg-white px-1.5 py-0.5">{k.label} ({Math.round(k.mastery * 100)}%)</span>)}
          </p>
          {p.unmatched.length > 0 && <p data-testid="practice-unmatched" className="text-xs text-amber-800">Kho không còn câu mới (lớp đã làm hết) cho: {p.unmatched.join(', ')}. Khi máy chủ có khóa AI, AI tự soạn câu tương tự; hoặc dùng "AI soạn câu" ở Kho bài tập.</p>}
          {p.aiUsed && <p className="text-xs text-violet-800">Có câu do AI soạn (đánh dấu AI): đọc lại trước khi giao.</p>}
          <ol className="flex flex-col gap-1">
            {p.questions.map((q, i) => (
              <li key={q.id} data-testid="practice-q" className={`flex gap-2 rounded-lg bg-white px-2 py-1.5 text-sm ${skip.includes(q.id) ? 'opacity-40' : ''}`}>
                <span className="w-5 shrink-0 text-stone-500">{i + 1}.</span>
                <span className="min-w-0 flex-1"><MathText text={q.text} /> <span className="text-[11px] text-stone-500">· {q.level ? LEVEL_LABEL[q.level] : ''}</span>{q.ai && <span className="ml-1 rounded bg-violet-100 px-1 text-[10px] text-violet-800">AI</span>}</span>
                <button onClick={() => setSkip(skip.includes(q.id) ? skip.filter((x) => x !== q.id) : [...skip, q.id])} className="shrink-0 text-xs text-stone-500 hover:underline">{skip.includes(q.id) ? 'Lấy lại' : 'Bỏ'}</button>
              </li>
            ))}
          </ol>
          {run ? (
            <p data-testid="practice-done" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Đã giao về nhà cho lớp {className}, mã <b className="font-mono">{run.code}</b>. Kết quả vào sổ điểm và hộp chấm bài.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button data-testid="practice-make" disabled={busy || !qs.length} onClick={() => void make()} className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
                {busy ? 'Đang tạo…' : `Tạo phiếu ${qs.length} câu & giao về nhà (hạn 3 ngày)`}
              </button>
              <Link href="/bank" onClick={() => saveCart(addToCart(loadCart(), qs))} className="rounded-lg border border-rule bg-white px-3 py-1.5 text-sm text-stone-700">Đưa vào giỏ đề để sửa thêm</Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}
