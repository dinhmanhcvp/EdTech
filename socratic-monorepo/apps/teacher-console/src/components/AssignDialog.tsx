'use client';

import React, {useState} from 'react';
import {startTask} from '../lib/pilot';
import {Send, X} from 'lucide-react';
import {HubError, hub, type AssignedRun} from '../lib/hub';
import {fromLocalInput, toLocalInput} from '../lib/periods';
import type {ClassInfo} from '../lib/types';

/** Hạn mặc định: 21:00 sau `days` ngày (giờ máy giáo viên). */
export function defaultDue(days = 3, now = new Date()): number {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  d.setHours(21, 0, 0, 0);
  return Math.round(d.getTime() / 1000);
}

/**
 * Giao một bài cho nhiều lớp một lần: tích các lớp, chọn làm ngay trên lớp hoặc bài về nhà có hạn. Mỗi lớp nhận mã riêng
 * (học sinh nhập mã / quét QR), kết quả từng lớp vào sổ điểm và hộp chấm bài.
 */
export function AssignDialog({assignmentId, title, classes, onClose, onDone}: {assignmentId: string; title: string; classes: ClassInfo[]; onClose: () => void; onDone?: (runs: AssignedRun[]) => void}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [homework, setHomework] = useState(true);
  const [assessment, setAssessment] = useState<'tx' | 'gk' | 'ck' | 'none'>('tx');
  const [reveal, setReveal] = useState<'auto' | 'yes' | 'no'>('auto');
  const [copied, setCopied] = useState<string | null>(null);
  /** Lời nhắn dán vào nhóm Zalo / Messenger của lớp: tên bài, hạn, link làm bài, mã. */
  const copyMessage = async (r: AssignedRun) => {
    const due = r.dueAt ? `, hạn ${new Date(r.dueAt * 1000).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', weekday: 'long', day: 'numeric', month: 'numeric'})}` : '';
    const text = `Lớp ${r.className}: bài "${title}"${due}. Các em làm tại ${r.url} (đăng nhập bằng mã học sinh). Mã bài: ${r.code}.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(r.runId);
    } catch {
      window.prompt('Chép lời nhắn này gửi lớp:', text);
    }
  };
  const [due, setDue] = useState(toLocalInput(defaultDue()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<AssignedRun[] | null>(null);
  const timer = React.useRef(startTask('assign_many'));

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await hub.assignMany(assignmentId, picked, homework ? fromLocalInput(due) : null, assessment, reveal);
      setDone(r.runs);
      timer.current(true, {classes: r.runs.length, homework});
      onDone?.(r.runs);
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không giao được bài.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-label={`Giao bài ${title}`} data-testid="assign-dialog" className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-white p-4 shadow-card">
      <div className="flex items-center gap-2">
        <Send className="h-4 w-4 text-brand-700" />
        <b className="min-w-0 flex-1 truncate text-stone-900">Giao "{title}" cho nhiều lớp</b>
        <button aria-label="Đóng" onClick={onClose} className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"><X className="h-4 w-4" /></button>
      </div>
      {done ? (
        <div data-testid="assign-done" className="flex flex-col gap-1 text-sm">
          <p className="text-emerald-800">Đã giao cho {done.length} lớp. Mã cho học sinh:</p>
          <ul className="grid gap-1 sm:grid-cols-2">
            {done.map((r) => (
              <li key={r.runId} className="rounded-lg bg-stone-50 px-2 py-1">
                <b>{r.className}</b>: <span className="font-mono">{r.code}</span>
                {!r.classHasStudents && <span className="ml-1 text-xs text-amber-700">(lớp chưa có học sinh)</span>}
                <button data-testid="assign-copy" onClick={() => void copyMessage(r)} className="ml-2 rounded border border-emerald-600 px-1.5 text-xs text-emerald-800">
                  {copied === r.runId ? 'Đã chép' : 'Chép lời nhắn gửi lớp'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setPicked(picked.length === classes.length ? [] : classes.map((c) => c.id))} className="rounded-lg border border-rule px-2 py-1 text-xs">
              {picked.length === classes.length ? 'Bỏ chọn hết' : 'Chọn mọi lớp'}
            </button>
            {classes.map((c) => (
              <label key={c.id} className="flex items-center gap-1 rounded-lg border border-rule px-2 py-1 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                <input data-testid="assign-class" type="checkbox" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} /> {c.name}
              </label>
            ))}
            {classes.length === 0 && <span className="text-sm text-stone-500">Chưa có lớp nào.</span>}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-1"><input type="radio" checked={!homework} onChange={() => setHomework(false)} /> Làm ngay trên lớp</label>
            <label className="flex items-center gap-1"><input data-testid="assign-homework" type="radio" checked={homework} onChange={() => setHomework(true)} /> Bài về nhà, hạn</label>
            <select data-testid="assign-assessment" aria-label="Tính vào sổ điểm" value={assessment} onChange={(e) => setAssessment(e.target.value as typeof assessment)} className="rounded-lg border border-[#DCD9D0] px-2 py-1">
              <option value="tx">Sổ điểm: thường xuyên</option><option value="gk">Sổ điểm: giữa kỳ</option><option value="ck">Sổ điểm: cuối kỳ</option><option value="none">Không tính điểm (luyện tập)</option>
            </select>
            <input data-testid="assign-due" type="datetime-local" disabled={!homework} value={due} onChange={(e) => setDue(e.target.value)} className="rounded-lg border border-[#DCD9D0] px-2 py-1 disabled:opacity-40" />
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            Học sinh xem đáp án sau khi thu bài:
            <select data-testid="assign-reveal" value={reveal} onChange={(e) => setReveal(e.target.value as typeof reveal)} className="rounded-lg border border-[#DCD9D0] px-2 py-1">
              <option value="auto">Tự động (phiếu: có; đề, giữa kỳ, cuối kỳ: chờ thầy cô công bố)</option>
              <option value="yes">Có, ngay khi thu bài</option>
              <option value="no">Chờ thầy cô công bố (còn giao cho lớp khác)</option>
            </select>
          </label>
          <p data-testid="assign-feedback-note" className="text-xs text-stone-500">
            {assessment === 'gk' || assessment === 'ck'
              ? 'Kiểm tra giữa kỳ / cuối kỳ: học sinh không biết đúng sai tới khi thu bài, được đổi câu trả lời tới lúc đó, gia sư AI không hỗ trợ.'
              : 'Phiếu bài tập: học sinh biết đúng sai ngay, trắc nghiệm và Đúng/Sai được thử 2 lần, trả lời ngắn 3 lần. Tài nguyên loại "Đề kiểm tra" luôn ẩn kết quả tới khi thu bài.'}
          </p>
          {error &&<p role="alert" className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">{error}</p>}
          <button data-testid="assign-submit" disabled={busy || !picked.length || (homework && !fromLocalInput(due))} onClick={() => void submit()} className="self-start rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
            {busy ? 'Đang giao…' : `Giao cho ${picked.length || ''} lớp`}
          </button>
        </>
      )}
    </div>
  );
}
