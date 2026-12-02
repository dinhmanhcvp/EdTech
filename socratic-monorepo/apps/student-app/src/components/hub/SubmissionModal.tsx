'use client';

import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import type {StudentSubmissionView} from '@socratic/types/src/assignments';
import {HubApiError, hubApi} from '../../utils/hubApi';

/** Bài của em / bài mẫu cả lớp đã chữa: ảnh vở, nét chữa của thầy cô, dòng sai đầu tiên. */
export function SubmissionModal({id, example, onClose}: {id: string; example: boolean; onClose: () => void}) {
  const [sub, setSub] = useState<StudentSubmissionView | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    (example ? hubApi.example(id) : hubApi.mySubmission(id)).then((s) => {
      setSub(s);
      if (s.photo) hubApi.submissionUrl(id).then(setUrl).catch(() => setError('Không tải được ảnh bài.'));
    }).catch((e) => setError(e instanceof HubApiError ? e.message : 'Không mở được bài.'));
  }, [id, example]);
  const first = (sub?.grade as {first_error?: number | null} | null)?.first_error ?? null;
  const strokes = (sub?.correction?.strokes || []) as {p: [number, number][]; c: string; w: number}[];
  return (
    <div role="dialog" aria-modal="true" aria-label={example ? 'Bài mẫu đã chữa' : 'Bài của em'} className="fixed inset-0 z-[60] flex flex-col bg-stone-900/90 p-3">
      <div className="flex items-center gap-2 text-white">
        <span className="text-sm font-semibold">{example ? `Bài mẫu ${sub?.label ?? ''}` : 'Bài của em'}</span>
        <button aria-label="Đóng" onClick={onClose} className="ml-auto rounded bg-white/90 p-1.5 text-stone-800"><X className="h-5 w-5" /></button>
      </div>
      {error && <p className="text-xs text-brand-300">{error}</p>}
      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-auto md:flex-row">
        {url && (
          <div className="relative self-start">
            <img src={url} alt="Bài làm" className="block max-w-full bg-white md:max-w-xl" />
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
              {strokes.map((s, i) => <polyline key={i} points={s.p.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke={s.c} strokeWidth={s.w / 600} />)}
            </svg>
          </div>
        )}
        {sub?.confirmed && (
          <ol className="list-decimal rounded bg-white p-3 pl-7 font-mono text-sm text-stone-800">
            {sub.confirmed.map((l, i) => <li key={i} className={i === first ? 'font-bold text-brand-700' : ''}>{l}</li>)}
          </ol>
        )}
      </div>
    </div>
  );
}
