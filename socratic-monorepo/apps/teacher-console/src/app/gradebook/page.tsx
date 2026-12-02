'use client';

import React, {useEffect, useState} from 'react';
import {track} from '../../lib/pilot';
import {Download} from 'lucide-react';
import {ErrorNote, Shell, useConsole} from '../../components/Shell';
import {HubError, hub, type Assessment, type Reveal, type Gradebook} from '../../lib/hub';
import {download, fileName, gradebookCsv, gradebookTT22Csv} from '../../lib/desk';

const fmt = (v: number | null | undefined) => (v === null || v === undefined ? '' : v.toFixed(1).replace('.', ','));
const tone = (v: number | null | undefined) => (v === null || v === undefined ? 'text-stone-300' : v < 5 ? 'bg-rose-50 text-rose-800' : v >= 8 ? 'bg-emerald-50 text-emerald-800' : 'text-stone-800');

function Book() {
  const {classes, classId, setClassId} = useConsole();
  const [gb, setGb] = useState<Gradebook | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [view, setView] = useState<'tt22' | 'all'>('tt22');
  const [ppy, setPpy] = useState(105); // số tiết/năm của môn (quyết định số ĐĐGtx tối thiểu)
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('class');
    if (q) setClassId(q);
  }, [setClassId]);
  useEffect(() => {
    if (!classId) return;
    let alive = true;
    setGb(null);
    hub.gradebook(classId, ppy).then((g) => alive && setGb(g)).catch((e) => alive && setError(e instanceof HubError ? e.message : 'Không tải được sổ điểm.'));
    return () => {
      alive = false;
    };
  }, [classId, ppy, reload]);

  const setRevealOf = async (runId: string, v: Reveal) => {
    try {
      await hub.setReveal(runId, v);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không đổi được.');
    }
  };
  const setKind = async (runId: string, a: Assessment) => {
    try {
      await hub.setAssessment(runId, a);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không đổi được.');
    }
  };

  const exportAll = async () => {
    setBusyAll(true);
    try {
      for (const c of classes) download(fileName('So-diem-TT22', c.name), gradebookTT22Csv(await hub.gradebook(c.id, ppy)));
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
        <select aria-label="Số tiết/năm" data-testid="gradebook-ppy" value={ppy} onChange={(e) => setPpy(Number(e.target.value))} className="rounded-lg border border-rule bg-white px-2 py-1.5 text-sm">
          {[35, 52, 70, 105, 140].map((n) => <option key={n} value={n}>{n} tiết/năm</option>)}
        </select>
        <div role="tablist" className="flex gap-1">
          <button role="tab" aria-selected={view === 'tt22'} onClick={() => setView('tt22')} className="rounded-lg border border-rule bg-white px-2.5 py-1.5 text-sm aria-selected:border-brand-500 aria-selected:bg-brand-50">Theo Thông tư 22</button>
          <button role="tab" aria-selected={view === 'all'} onClick={() => setView('all')} className="rounded-lg border border-rule bg-white px-2.5 py-1.5 text-sm aria-selected:border-brand-500 aria-selected:bg-brand-50">Mọi bài</button>
        </div>
        <button data-testid="gradebook-csv" disabled={!gb} onClick={() => gb && (download(fileName(view === 'tt22' ? 'So-diem-TT22' : 'So-diem', gb.className), view === 'tt22' ? gradebookTT22Csv(gb) : gradebookCsv(gb)), track('gradebook_export', 0, true, {students: gb.students.length}))} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
          <Download className="h-4 w-4" /> Xuất Excel (CSV)
        </button>
        {classes.length > 1 && (
          <button disabled={busyAll} onClick={() => void exportAll()} className="rounded-lg border border-rule bg-white px-3 py-1.5 text-sm text-stone-700 disabled:opacity-40">{busyAll ? 'Đang xuất…' : `Xuất cả ${classes.length} lớp`}</button>
        )}
      </div>
      {!gb && !error && <p className="text-sm text-stone-500">Đang tải…</p>}
      {gb && gb.runs.length > 0 && view === 'tt22' && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-stone-600">
            ĐTBmhk = (Tổng ĐĐGtx + 2 × ĐĐGgk + 3 × ĐĐGck) / (Số ĐĐGtx + 5); cần tối thiểu {gb.tt22.minTx} ĐĐGtx mỗi học kỳ. Đổi loại đánh giá của từng bài ở bảng "Mọi bài".
            {!gb.tt22.gkRun || !gb.tt22.ckRun ? ' Chưa có bài giữa kỳ / cuối kỳ nên chưa tính được điểm trung bình môn.' : ''}
          </p>
          <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-card">
            <table data-testid="tt22-table" className="min-w-full text-sm">
              <thead className="bg-stone-50 text-xs text-stone-600">
                <tr><th className="px-2 py-2 text-left">Mã HS</th><th className="px-2 text-left">Học sinh</th>
                  {Array.from({length: Math.max(gb.tt22.minTx, ...gb.students.map((x) => x.tt22.tx.length))}, (_, i) => <th key={i} className="px-2">TX{i + 1}</th>)}
                  <th className="px-2">GK</th><th className="px-2">CK</th><th className="px-2">ĐTBmhk</th><th className="px-2 text-left">Ghi chú</th></tr>
              </thead>
              <tbody>
                {gb.students.map((st) => (
                  <tr key={st.studentId} className="border-t border-rule">
                    <td className="px-2 py-1"><input data-testid="student-code" defaultValue={st.code} placeholder="Mã" maxLength={40} onBlur={(e) => e.target.value !== st.code && hub.setStudentCode(st.studentId, e.target.value).catch(() => setError('Không lưu được mã học sinh.'))} className="w-24 rounded border border-rule px-1.5 py-0.5 text-xs" /></td>
                    <td className="px-2 font-medium text-stone-800">{st.name}</td>
                    {Array.from({length: Math.max(gb.tt22.minTx, ...gb.students.map((x) => x.tt22.tx.length))}, (_, i) => <td key={i} className={`px-2 text-center ${tone(st.tt22.tx[i])}`}>{fmt(st.tt22.tx[i]) || '·'}</td>)}
                    <td className={`px-2 text-center ${tone(st.tt22.gk)}`}>{fmt(st.tt22.gk) || '·'}</td>
                    <td className={`px-2 text-center ${tone(st.tt22.ck)}`}>{fmt(st.tt22.ck) || '·'}</td>
                    <td data-testid="tbm" className={`px-2 text-center font-semibold ${tone(st.tt22.tbm)}`}>{fmt(st.tt22.tbm) || '—'}</td>
                    <td className="px-2 text-xs text-amber-800">{st.tt22.notes.join('; ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {gb && view === 'all' && (gb.runs.length === 0 ? (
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
                    <select data-testid="run-assessment" aria-label="Loại đánh giá" value={r.assessment} onChange={(e) => void setKind(r.runId, e.target.value as Assessment)} className="mt-0.5 rounded border border-rule px-1 text-xs">
                      <option value="tx">Thường xuyên</option><option value="gk">Giữa kỳ</option><option value="ck">Cuối kỳ</option><option value="none">Không tính</option>
                    </select>
                    <select data-testid="run-reveal" aria-label="Học sinh xem đáp án" value={r.reveal ?? 'auto'} onChange={(e) => void setRevealOf(r.runId, e.target.value as Reveal)} className="mt-0.5 block w-full rounded border border-rule px-1 text-xs">
                      <option value="auto">Đáp án: tự động</option><option value="yes">Đáp án: công bố</option><option value="no">Đáp án: giữ kín</option>
                    </select>
                    {r.phase === 'closed' && <span className={`block text-xs ${r.keyRevealed ? 'text-emerald-700' : 'text-stone-500'}`}>{r.keyRevealed ? 'HS đang xem đáp án' : 'HS chưa xem đáp án'}</span>}
                    {r.pending > 0 && <span className="block text-xs text-amber-700">{r.pending} chờ duyệt</span>}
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
