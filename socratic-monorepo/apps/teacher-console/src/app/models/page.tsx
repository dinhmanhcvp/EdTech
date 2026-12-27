'use client';

import React, {useState} from 'react';
import {ErrorNote, SectionTabs, Shell} from '../../components/Shell';
import {backendBase} from '../../lib/api';

type Source = {origin: 'ask' | 'say' | 'auto' | ''; say: string; baseVersion: number | null};
type Row = {id: string; version: number; state: 'draft' | 'approved' | 'rejected' | 'replaced'; key: string; note: string; createdAt: number; spec: {title?: string; subject?: string; examples?: string[]};
  source?: Source | null; reports?: {kind: string; note: string; at: number}[]};

type Job = {id: string; keyword: string; state: 'queued' | 'building' | 'submitted' | 'failed'; error: string; asks: number; calls: number; origin?: Source['origin']; say?: string; baseVersion?: number};
const JOB: Record<Job['state'], string> = {queued: 'Đang chờ máy dựng', building: 'Đang dựng', submitted: 'Đã thành bản nháp', failed: 'Cần người xem'};

const ORIGIN = {ask: 'Nhờ dựng mới', say: 'Sửa theo lời giáo viên', auto: 'Tự sửa theo báo cáo'};
const KIND: Record<string, string> = {knowledge: 'Sai kiến thức', picture: 'Hình sai hoặc khó nhận ra', text: 'Chữ hoặc số sai', action: 'Thao tác không chạy', other: 'Khác'};
const STATE: Record<Row['state'], string> = {draft: 'Chờ duyệt', approved: 'Đang dùng', rejected: 'Đã trả lại', replaced: 'Đã có bản mới'};

/** Địa chỉ bảng để mở xem thử: biến build > cổng 3001 khi chạy cục bộ > cùng tên miền (link chung). */
function boardUrl(): string {
  const env = process.env.NEXT_PUBLIC_XEM_URL || '';
  const local = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname) ? 'http://localhost:3001' : '';
  return (env || local).replace(/\/+$/, '');
}

/** Duyệt mô hình mới trước khi bảng nào dùng được. Chỉ người giữ mã quản trị (ADMIN_TOKEN của máy chủ). */
function Models() {
  const [token, setToken] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const call = async (path: string, body?: unknown) => {
    const res = await fetch(`${backendBase()}/api/v1/hub/models${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {'X-Admin-Token': token, ...(body ? {'Content-Type': 'application/json'} : {})},
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(res.status === 403 ? 'Mã quản trị không đúng.' : ((await res.json().catch(() => null))?.detail === 'note_required' ? 'Ghi lý do khi trả lại.' : `Máy chủ trả lỗi ${res.status}.`));
    return res.json();
  };
  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      setRows(((await call('/all')) as {models: Row[]}).models);
      setJobs(((await call('/jobs')) as {jobs: Job[]}).jobs);
    } catch (e) {
      setError(e instanceof TypeError ? 'Không kết nối được máy chủ.' : (e as Error).message);
    }
  };
  const review = (r: Row, action: 'approve' | 'reject') => run(() => call(`/${r.id}/${r.version}/review`, {action, note: notes[`${r.id}/${r.version}`] ?? ''}));

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <SectionTabs section="content" />
      <h1 className="font-serif text-2xl font-medium tracking-tight">Mô hình mới chờ duyệt</h1>
      <p className="text-sm text-stone-600">Mô hình chỉ vào bảng sau khi được duyệt. Bấm “Xem thử”, kiểm cả 2D lẫn 3D, kéo hết các thanh trượt rồi mới duyệt.</p>
      <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={(e) => {e.preventDefault(); void run(async () => {});}}>
        <label className="flex items-center gap-2 text-stone-600">
          Mã quản trị
          <input data-testid="models-token" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} className="rounded-lg border border-rule bg-white px-2 py-1" />
        </label>
        <button data-testid="models-load" type="submit" className="rounded-lg bg-stone-900 px-3 py-1.5 text-white">Tải danh sách</button>
      </form>
      <ErrorNote error={error} />
      {jobs.length > 0 && (
        <section data-testid="model-jobs" className="rounded-2xl bg-white p-4 text-sm shadow-card">
          <h2 className="mb-1 font-medium">Yêu cầu dựng từ bảng</h2>
          {jobs.map((j) => (
            <p key={j.id} className="border-t border-rule py-1 first-of-type:border-0">
              {j.keyword} <span className="text-stone-500">· {JOB[j.state]} · hỏi {j.asks} lần · {j.calls} lượt AI</span>
              {j.origin && <span className="block whitespace-pre-wrap text-stone-600">{ORIGIN[j.origin]} (từ bản {j.baseVersion}): {j.say}</span>}
              {j.error && <span className="block text-rose-700">{j.error}</span>}
            </p>
          ))}
        </section>
      )}
      {rows?.length === 0 && <p className="text-sm text-stone-500">Chưa có mô hình nào được nộp.</p>}
      {rows?.map((r) => {
        const k = `${r.id}/${r.version}`;
        return (
          <article key={k} data-testid="model-row" className="flex flex-col gap-2 rounded-2xl bg-white p-4 text-sm shadow-card">
            <p className="font-medium">{r.spec.title ?? r.id} <span className="text-stone-500">· bản {r.version} · {r.spec.subject} · {STATE[r.state]}</span></p>
            {r.spec.examples?.length ? <p className="text-stone-600">Gõ trên bảng: {r.spec.examples.join(' · ')}</p> : null}
            {r.source && <p data-testid="model-source" className="text-stone-600">{ORIGIN[r.source.origin || 'ask']}{r.source.baseVersion ? ` (từ bản ${r.source.baseVersion})` : ''}: {r.source.say}</p>}
            {r.reports?.length ? (
              <div data-testid="model-reports" className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
                <p className="font-medium">{r.reports.length} báo cáo</p>
                <ul className="list-disc pl-5">{r.reports.map((x, i) => <li key={i}>{KIND[x.kind] ?? x.kind}{x.note ? `: ${x.note}` : ''}</li>)}</ul>
              </div>
            ) : null}
            {r.note && <p className="text-rose-700">Lý do trả lại: {r.note}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <a data-testid="model-view" className="underline" target="_blank" rel="noreferrer" href={`${boardUrl()}/xem?model=${r.id}&v=${r.version}&key=${encodeURIComponent(r.key)}`}>Xem thử</a>
              {r.state === 'draft' && <button data-testid="model-approve" type="button" onClick={() => void review(r, 'approve')} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-white">Duyệt</button>}
              {(r.state === 'draft' || r.state === 'approved') && (
                <>
                  <input aria-label="Lý do trả lại" placeholder="Lý do (khi trả lại)" value={notes[k] ?? ''} onChange={(e) => setNotes({...notes, [k]: e.target.value})} className="min-w-48 flex-1 rounded-lg border border-rule px-2 py-1" />
                  <button data-testid="model-reject" type="button" onClick={() => void review(r, 'reject')} className="rounded-lg border border-rose-300 px-3 py-1.5 text-rose-700">{r.state === 'approved' ? 'Gỡ khỏi bảng' : 'Trả lại'}</button>
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Models />
    </Shell>
  );
}
