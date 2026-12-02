'use client';

import React, {useEffect, useMemo, useState} from 'react';
import {ErrorNote, Shell, useConsole} from '../../components/Shell';
import {NotebookGrader} from '../../components/NotebookGrader';
import {ReviewInbox} from '../../components/ReviewInbox';
import {BatchScan} from '../../components/BatchScan';
import {HubError, hub, type ClassRun, type ResourceItem} from '../../lib/hub';

const PHASE: Record<ClassRun['phase'], string> = {in_class: 'đang nhận bài', homework: 'bài về nhà', closed: 'đã đóng'};
const day = (t: number) => new Date(t * 1000).toLocaleDateString('vi-VN', {day: '2-digit', month: '2-digit'});

function Grading() {
  const {classes, classId, setClassId} = useConsole();
  const [runs, setRuns] = useState<ClassRun[] | null>(null);
  const [titles, setTitles] = useState<Record<string, ResourceItem>>({});
  const [runId, setRunId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hubClass, setHubClass] = useState('');
  const [give, setGive] = useState('');
  const [given, setGiven] = useState<{code: string; url: string} | null>(null);
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<'inbox' | 'notebook'>('inbox');
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'notebook') setTab('notebook');
  }, []);

  useEffect(() => {
    hub.resources().then((items) => setTitles(Object.fromEntries(items.map((r) => [r.id, r])))).catch(() => setTitles({}));
  }, []);
  useEffect(() => {
    if (!classId) return;
    let alive = true;
    setRuns(null);
    setError(null);
    hub
      .linkClass(classId)
      .then(({hubClassId}) => (setHubClass(hubClassId), hub.classRuns(hubClassId)))
      .then((r) => {
        if (!alive) return;
        const sorted = [...r].sort((a, b) => b.openedAt - a.openedAt);
        setRuns(sorted);
        setRunId((cur) => (sorted.some((x) => x.runId === cur) ? cur : sorted[0]?.runId ?? ''));
      })
      .catch((e) => alive && (setError(e instanceof HubError ? e.message : 'Không tải được bài đã giao.'), setRuns([])));
    return () => {
      alive = false;
    };
  }, [classId, reload]);

  const assignable = Object.values(titles).filter((r) => r.kind !== 'slides' && r.currentVersion > 0);
  const giveNow = async () => {
    if (!give || !hubClass) return;
    setError(null);
    try {
      const r = await hub.openRun(give, hubClass);
      setGiven({code: r.code, url: r.url});
      setRunId(r.runId);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không giao được bài.');
    }
  };

  const run = useMemo(() => runs?.find((r) => r.runId === runId), [runs, runId]);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-serif text-2xl font-medium tracking-tight">Chấm bài trong vở</h1>
      <p className="text-sm text-stone-600">
        Chụp bài làm trong vở của từng học sinh: máy đọc chữ viết tay, AI chấm theo từng bước và chỉ ra bước sai đầu tiên. Thầy cô xem lại, sửa dòng máy đọc nhầm nếu cần, chọn điểm. Điểm đã duyệt đi vào kết quả học của học sinh và báo cáo phụ huynh. Học sinh tự chụp nộp qua mã QR cũng hiện ở đây.
      </p>
      <div role="tablist" aria-label="Cách chấm" className="flex gap-1">
        <button role="tab" data-testid="tab-inbox" aria-selected={tab === 'inbox'} onClick={() => setTab('inbox')} className="rounded-lg border border-rule bg-white px-3 py-1.5 text-sm aria-selected:border-brand-500 aria-selected:bg-brand-50 aria-selected:font-semibold">Hộp chấm mọi lớp</button>
        <button role="tab" data-testid="tab-notebook" aria-selected={tab === 'notebook'} onClick={() => setTab('notebook')} className="rounded-lg border border-rule bg-white px-3 py-1.5 text-sm aria-selected:border-brand-500 aria-selected:bg-brand-50 aria-selected:font-semibold">Chụp vở theo bài</button>
      </div>
      {tab === 'inbox' && <ReviewInbox classes={classes} />}
      {tab === 'notebook' && (<>
      <ErrorNote error={error} />
      <div className="flex flex-wrap items-center gap-2">
        <select data-testid="grading-class" value={classId} onChange={(e) => setClassId(e.target.value)} className="rounded-lg border border-rule bg-white px-2.5 py-1.5 text-sm">
          {classes.length === 0 && <option value="">Chưa có lớp</option>}
          {classes.map((c) => <option key={c.id} value={c.id}>Lớp {c.name}</option>)}
        </select>
        <select data-testid="grading-run" value={runId} onChange={(e) => setRunId(e.target.value)} disabled={!runs?.length} className="min-w-0 flex-1 rounded-lg border border-rule bg-white px-2.5 py-1.5 text-sm">
          {runs?.length === 0 && <option value="">Lớp chưa được giao bài nào</option>}
          {runs?.map((r) => (
            <option key={r.runId} value={r.runId}>
              {titles[r.assignmentId]?.title ?? 'Bài tập'} · giao {day(r.openedAt)} · {PHASE[r.phase]}
            </option>
          ))}
        </select>
      </div>
      <details data-testid="grading-give" className="rounded-2xl border border-rule bg-white px-3 py-2 text-sm shadow-card">
        <summary className="cursor-pointer text-stone-700">Giao bài cho lớp (bài trên giấy, thu vở về chấm, hoặc học sinh làm qua mã)</summary>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select data-testid="grading-give-select" value={give} onChange={(e) => setGive(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-rule px-2 py-1.5">
            <option value="">Chọn bài tập / đề trong kho…</option>
            {assignable.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
          <button data-testid="grading-give-btn" disabled={!give || !hubClass} onClick={() => void giveNow()} className="rounded-lg bg-brand-600 px-3 py-1.5 font-semibold text-white disabled:opacity-40">Giao</button>
        </div>
        {given && <p className="mt-2 text-xs text-stone-600">Đã giao. Mã cho học sinh: <b className="font-mono">{given.code}</b>{given.url ? <> · {given.url}</> : null}</p>}
      </details>
      {runs?.length === 0 && (
        <p className="text-sm text-stone-500">Giao bài cho lớp trước (trên bảng bằng mã QR, hoặc ở trang tiết học), rồi quay lại đây để chụp vở và chấm.</p>
      )}
      {run && <BatchScan key={`b-${run.runId}`} runId={run.runId} />}
      {run && <NotebookGrader key={run.runId} runId={run.runId} assignmentId={run.assignmentId} />}
      </>)}
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Grading />
    </Shell>
  );
}
