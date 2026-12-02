'use client';

import React, {useEffect, useState} from 'react';
import {track} from '../../lib/pilot';
import {Download} from 'lucide-react';
import {ErrorNote, Shell, useConsole} from '../../components/Shell';
import {HubError, hub, type Gradebook} from '../../lib/hub';
import {download, fileName, gradebookCsv} from '../../lib/desk';

const fmt = (v: number | null | undefined) => (v === null || v === undefined ? '' : v.toFixed(1).replace('.', ','));
const tone = (v: number | null | undefined) => (v === null || v === undefined ? 'text-stone-300' : v < 5 ? 'bg-rose-50 text-rose-800' : v >= 8 ? 'bg-emerald-50 text-emerald-800' : 'text-stone-800');

function Book() {
  const {classes, classId, setClassId} = useConsole();
  const [gb, setGb] = useState<Gradebook | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('class');
    if (q) setClassId(q);
  }, [setClassId]);
  useEffect(() => {
    if (!classId) return;
    let alive = true;
    setGb(null);
    hub.gradebook(classId).then((g) => alive && setGb(g)).catch((e) => alive && setError(e instanceof HubError ? e.message : 'Không tải được sổ điểm.'));
    return () => {
      alive = false;
    };
  }, [classId]);

  const exportAll = async () => {
    setBusyAll(true);
    try {
      for (const c of classes) download(fileName('So-diem', c.name), gradebookCsv(await hub.gradebook(c.id)));
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không xuất được sổ điểm.');
    } finally {
      setBusyAll(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-serif text-2xl font-medium tracking-tight">Sổ điểm</h1>
      <p className="text-sm text-stone-600">Điểm thang 10 của từng bài đã giao (câu đang chờ duyệt chưa tính). Xuất ra Excel để nhập sổ điểm điện tử của trường.</p>
      <ErrorNote error={error} />
      <div className="flex flex-wrap items-center gap-2">
        <select data-testid="gradebook-class" value={classId} onChange={(e) => setClassId(e.target.value)} className="rounded-lg border border-rule bg-white px-2.5 py-1.5 text-sm">
          {classes.map((c) => <option key={c.id} value={c.id}>Lớp {c.name}</option>)}
        </select>
        <button data-testid="gradebook-csv" disabled={!gb} onClick={() => gb && (download(fileName('So-diem', gb.className), gradebookCsv(gb)), track('gradebook_export', 0, true, {students: gb.students.length}))} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
          <Download className="h-4 w-4" /> Xuất Excel (CSV)
        </button>
        {classes.length > 1 && (
          <button disabled={busyAll} onClick={() => void exportAll()} className="rounded-lg border border-rule bg-white px-3 py-1.5 text-sm text-stone-700 disabled:opacity-40">{busyAll ? 'Đang xuất…' : `Xuất cả ${classes.length} lớp`}</button>
        )}
      </div>
      {!gb && !error && <p className="text-sm text-stone-500">Đang tải…</p>}
      {gb && (gb.runs.length === 0 ? (
        <p className="text-sm text-stone-500">Lớp {gb.className} chưa có bài nào được giao.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-card">
          <table data-testid="gradebook-table" className="min-w-full text-sm">
            <thead className="bg-stone-50 text-xs text-stone-600">
              <tr>
                <th className="sticky left-0 bg-stone-50 px-3 py-2 text-left">Học sinh</th>
                {gb.runs.map((r) => (
                  <th key={r.runId} className="max-w-[9rem] px-2 py-2 text-center font-medium" title={r.title}>
                    <span className="line-clamp-2">{r.title}</span>
                    {r.pending > 0 && <span className="block text-[10px] text-amber-700">{r.pending} chờ duyệt</span>}
                  </th>
                ))}
                <th className="px-3 py-2 text-center">TB</th>
              </tr>
            </thead>
            <tbody>
              {gb.students.map((s) => (
                <tr key={s.studentId} className="border-t border-rule">
                  <td className="sticky left-0 bg-white px-3 py-1.5 font-medium text-stone-800">{s.name}</td>
                  {gb.runs.map((r) => <td key={r.runId} className={`px-2 py-1.5 text-center ${tone(s.scores[r.runId])}`}>{fmt(s.scores[r.runId]) || '·'}</td>)}
                  <td className={`px-3 py-1.5 text-center font-semibold ${tone(s.average)}`}>{fmt(s.average)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Book />
    </Shell>
  );
}
