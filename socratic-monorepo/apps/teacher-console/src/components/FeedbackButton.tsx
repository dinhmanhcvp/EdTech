'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {MessageSquarePlus, X} from 'lucide-react';
import {usePathname} from 'next/navigation';
import {HubError, hubFetch} from '../lib/hub';

/** Góp ý nhanh trong đợt thử nghiệm: chấm 1–5 sao + vài dòng, gắn với trang đang mở. */
export function FeedbackButton() {
  const path = usePathname() || '';
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const send = async () => {
    try {
      await hubFetch('POST', '/pilot/feedback', {page: path, rating, text});
      setMsg('Cảm ơn thầy cô! Góp ý đã được ghi lại.');
      setText('');
      setRating(null);
    } catch (e) {
      setMsg(e instanceof HubError ? e.message : 'Chưa gửi được.');
    }
  };
  if (!open)
    return (
      <button data-testid="feedback-open" aria-label="Góp ý" onClick={() => (setOpen(true), setMsg(null))} className="no-print fixed bottom-24 right-3 z-40 flex items-center gap-1.5 rounded-full bg-stone-900/90 p-3 text-sm font-semibold text-white shadow-lg md:bottom-4 md:right-4 md:px-4 md:py-2.5">
        <MessageSquarePlus className="h-4 w-4" /> <span className="hidden md:inline">Góp ý</span>
      </button>
    );
  return (
    <div role="dialog" aria-label="Góp ý" className="no-print fixed bottom-4 right-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-rule bg-white p-3 shadow-xl">
      <div className="flex items-center gap-2">
        <b className="flex-1 text-sm">Góp ý cho trang này</b>
        <button aria-label="Đóng" onClick={() => setOpen(false)} className="rounded p-1 text-stone-500 hover:bg-stone-100"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} data-testid={`feedback-star-${n}`} aria-pressed={rating === n} onClick={() => setRating(n)} className="h-9 w-9 rounded-lg border border-rule text-lg aria-[pressed=true]:border-amber-500 aria-[pressed=true]:bg-amber-50">{n <= (rating ?? 0) ? '★' : '☆'}</button>
        ))}
      </div>
      <textarea data-testid="feedback-text" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} placeholder="Việc gì mất thời gian? Chỗ nào khó hiểu?" className="rounded-lg border border-[#DCD9D0] px-2 py-1.5 text-sm" />
      <div className="flex items-center gap-2">
        <button data-testid="feedback-send" disabled={!text.trim() && rating === null} onClick={() => void send()} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">Gửi</button>
        <Link href="/pilot" className="text-xs text-stone-600 underline">Số liệu thời gian của tôi</Link>
      </div>
      {msg && <p role="status" className="text-xs text-stone-700">{msg}</p>}
    </div>
  );
}
