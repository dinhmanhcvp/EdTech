'use client';

import React, {useCallback, useEffect, useState} from 'react';
import {Loader2, Sparkles, X} from 'lucide-react';
import {JOBS_CHANGED, forgetJob, jobStatus, sentJobs, type JobStatus} from '../../utils/userModels/request';
import {loadPreview} from '../../utils/userModels/remote';

const ASK_EVERY_MS = 20_000;
const done = (j: JobStatus) => j.state === 'failed' || (j.state === 'submitted' && !!j.model);

/** Thẻ theo dõi mô hình đã nhờ dựng: đang dựng → mở thử ngay trên bảng này (kho chung vẫn chờ người duyệt). */
export function ModelJobsChip({onOpen}: {onOpen: (id: string) => void}) {
  const [jobs, setJobs] = useState<JobStatus[]>([]);
  const [problem, setProblem] = useState('');
  const refresh = useCallback(async () => {
    const sent = sentJobs();
    const got = await Promise.all(sent.map((j) => jobStatus(j.id)));
    setJobs((old) => sent.map((j, i) => got[i] ?? old.find((o) => o.id === j.id) ?? {...j, state: 'queued', model: null}));
  }, []);
  useEffect(() => {
    void refresh();
    const again = () => void refresh();
    window.addEventListener(JOBS_CHANGED, again);
    return () => window.removeEventListener(JOBS_CHANGED, again);
  }, [refresh]);
  const waiting = jobs.some((j) => !done(j));
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => void refresh(), ASK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [waiting, refresh]);

  const open = async (j: JobStatus) => {
    setProblem('');
    const m = j.model!;
    const p = await loadPreview(m.id, String(m.version), m.key);
    if (p?.id && !p.errors.length) onOpen(p.id);
    else setProblem(p ? 'Mô hình này không qua được bước kiểm nên không mở.' : 'Chưa tải được mô hình. Thử lại sau.');
  };
  if (!jobs.length) return null;
  return (
    <div data-testid="model-jobs" data-chalk-tab="" className="pointer-events-auto fixed bottom-24 left-3 z-[70] flex w-[min(92vw,300px)] flex-col gap-1.5">
      {jobs.map((j) => (
        <div key={j.id} data-testid="model-job" data-state={j.state} role="status" className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white/95 py-2 pl-3 pr-1.5 text-xs text-stone-700 shadow-sm">
          {done(j) ? <Sparkles className="h-4 w-4 shrink-0 text-violet-700" /> : <Loader2 className="h-4 w-4 shrink-0 animate-spin text-violet-700 motion-reduce:animate-none" />}
          <span className="min-w-0 flex-1">
            <b className="block truncate text-stone-800">{j.keyword}</b>
            {j.state === 'failed' ? 'Chưa dựng được, đã báo người phụ trách' : done(j) ? (j.model!.state === 'approved' ? 'Đã dựng xong, đã duyệt' : 'AI đã dựng xong, chưa duyệt') : j.state === 'queued' ? 'Đang chờ đến lượt dựng' : 'Đang dựng mô hình'}
          </span>
          {j.state === 'submitted' && j.model && (
            <button type="button" data-testid="model-job-open" onClick={() => void open(j)} className="min-h-[36px] shrink-0 rounded-xl bg-violet-700 px-3 font-semibold text-white">Mở thử</button>
          )}
          <button type="button" aria-label={`Bỏ thẻ ${j.keyword}`} onClick={() => forgetJob(j.id)} className="shrink-0 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {problem && <p role="alert" className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-900">{problem}</p>}
    </div>
  );
}
