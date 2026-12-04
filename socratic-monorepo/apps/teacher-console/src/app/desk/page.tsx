'use client';

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {AlertCircle, BookMarked, Mail, Camera, ChevronRight, RefreshCw, Send, Target, Users} from 'lucide-react';
import {ErrorNote, Shell, useConsole} from '../../components/Shell';
import {AssignDialog} from '../../components/AssignDialog';
import {PracticePanel} from '../../components/PracticePanel';
import {HubError, hub, type DeskOverview, type ResourceItem} from '../../lib/hub';
import {todos} from '../../lib/desk';

const PHASE: Record<string, string> = {in_class: 'đang nhận bài', homework: 'bài về nhà', closed: 'đã đóng'};
const pct = (v: number) => `${Math.round(v * 100)}%`;

function Desk() {
  const {classes} = useConsole();
  const [ov, setOv] = useState<DeskOverview | null>(null);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [give, setGive] = useState('');
  const [practice, setPractice] = useState<{id: string; name: string} | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<Record<string, string>>({});

  /** Chốt báo cáo tuần cho phụ huynh của cả lớp (mỗi học sinh một báo cáo, phụ huynh xem qua link riêng). */
  const reportClass = async (hubClassId: string) => {
    try {
      const st = await hub.students(hubClassId);
      for (let i = 0; i < st.length; i++) {
        setReports((r) => ({...r, [hubClassId]: `Đang chốt ${i + 1}/${st.length}…`}));
        await hub.reportNow(st[i].id);
      }
      setReports((r) => ({...r, [hubClassId]: `Đã chốt báo cáo tuần cho ${st.length} phụ huynh.`}));
    } catch (e) {
      setReports((r) => ({...r, [hubClassId]: e instanceof HubError ? e.message : 'Chưa chốt xong báo cáo.'}));
    }
  };

  const load = useCallback(async () => {
    setError(null);
    try {
      setOv(await hub.desk());
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tải được tình hình các lớp.');
    }
  }, []);
  // mở thẳng phiếu luyện của một lớp từ "Việc nên làm": /desk?practice=<mã lớp>
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('practice');
    const c = want && ov?.classes.find((x) => x.consoleClassId === want);
    if (c && !practice) setPractice({id: c.consoleClassId, name: c.name});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ov]);
  useEffect(() => {
    void load();
    hub.resources().then(setResources).catch(() => setResources([]));
  }, [load]);

  const assignable = resources.filter((r) => r.kind !== 'slides' && r.currentVersion > 0);
  const giving = assignable.find((r) => r.id === give);
  const list = useMemo(() => todos(ov ?? {classes: [], totals: {classes: 0, students: 0, pending: 0, needsSupport: 0}}), [ov]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex-1 font-serif text-2xl font-medium tracking-tight">Mọi lớp của tôi</h1>
        <button onClick={() => void load()} className="flex items-center gap-1.5 rounded-lg border border-rule bg-white px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50"><RefreshCw className="h-4 w-4" /> Cập nhật</button>
      </div>
      <ErrorNote error={error} />
      {!ov && !error && <p className="text-sm text-stone-500">Đang tổng hợp các lớp…</p>}
      {ov && (
        <>
          <div data-testid="desk-totals" className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {[
              ['Lớp', ov.totals.classes, Users],
              ['Học sinh', ov.totals.students, Users],
              ['Bài chờ chấm', ov.totals.pending, Camera],
              ['Cần hỗ trợ', ov.totals.needsSupport, AlertCircle],
            ].map(([label, n, Icon]) => {
              const I = Icon as typeof Users;
              return (
                <div key={label as string} className="rounded-2xl border border-rule bg-white px-4 py-3 shadow-card">
                  <div className="flex items-center gap-1.5 text-xs text-stone-500"><I className="h-3.5 w-3.5" /> {label as string}</div>
                  <div className="font-serif text-2xl text-stone-900">{n as number}</div>
                </div>
              );
            })}
          </div>

          {list.length > 0 && (
            <section data-testid="desk-todos" className="rounded-2xl border border-rule bg-white p-3 shadow-card">
              <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-stone-500">Việc nên làm</h2>
              <ul className="flex flex-col">
                {list.map((t) => (
                  <li key={t.key}>
                    <Link href={t.href} onClick={() => {
                      const id = t.href.startsWith('/desk?practice=') ? t.href.split('=')[1] : '';
                      const c = ov.classes.find((x) => x.consoleClassId === id);
                      if (c) setPractice({id: c.consoleClassId, name: c.name});
                    }} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-stone-800 hover:bg-stone-50">
                      <ChevronRight className="h-4 w-4 text-brand-600" /> {t.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="flex flex-col gap-2 rounded-2xl border border-rule bg-white p-3 shadow-card">
            <div className="flex flex-wrap items-center gap-2">
              <Send className="h-4 w-4 text-brand-700" />
              <b className="text-sm text-stone-900">Giao một bài cho nhiều lớp</b>
              <select data-testid="desk-give" value={give} onChange={(e) => setGive(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-rule px-2 py-1.5 text-sm">
                <option value="">Chọn bài tập / đề trong kho…</option>
                {assignable.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              </select>
              <Link href="/bank" className="text-xs text-brand-700 underline">Soạn phiếu mới</Link>
            </div>
            {giving && <AssignDialog key={giving.id} assignmentId={giving.id} title={giving.title} classes={classes} onClose={() => setGive('')} onDone={() => void load()} />}
          </section>

          {practice && <div id="practice"><PracticePanel key={practice.id} consoleClassId={practice.id} className={practice.name} onClose={() => (setPractice(null), void load())} /></div>}

          {ov.classes.length === 0 && <p className="text-sm text-stone-500">Chưa có lớp nào. Tạo lớp ở trang <Link href="/classes" className="underline">Lớp & học sinh</Link>.</p>}
          <div id="support" className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {ov.classes.map((c) => (
              <article key={c.consoleClassId} data-testid="desk-class" className="flex flex-col gap-2 rounded-2xl border border-rule bg-white p-4 shadow-card">
                <div className="flex items-baseline gap-2">
                  <h2 className="font-serif text-xl text-stone-900">Lớp {c.name}</h2>
                  <span className="text-xs text-stone-500">{c.studentCount} học sinh · {c.runs} bài đã giao</span>
                  {c.pending > 0 && <Link href="/grading" className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{c.pending} bài chờ chấm</Link>}
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-stone-100" title={`Tiến độ làm bài ${pct(c.progress)}`}>
                  <div className="h-full bg-brand-600" style={{width: pct(Math.min(1, c.progress))}} />
                </div>
                {c.lastRun ? (
                  <p className="text-sm text-stone-700">
                    Bài gần nhất: <b>{c.lastRun.title}</b> ({PHASE[c.lastRun.phase]}) · nộp {pct(c.lastRun.submittedRate)}
                    {c.lastRun.avgScore10 !== null && <> · TB <b>{c.lastRun.avgScore10.toFixed(1).replace('.', ',')}</b></>}
                  </p>
                ) : (
                  <p className="text-sm text-stone-500">Chưa giao bài nào.</p>
                )}
                {c.weakKcs.length > 0 && (
                  <div className="flex flex-wrap gap-1 text-xs">
                    <span className="text-stone-500">Yếu:</span>
                    {c.weakKcs.map((k) => <span key={k.id} className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-800">{k.label} {pct(k.mastery)}</span>)}
                  </div>
                )}
                {c.needsSupport.length > 0 && (
                  <p className="text-xs text-rose-800">Cần hỗ trợ: {c.needsSupport.slice(0, 6).map((s) => s.name).join(', ')}{c.needsSupport.length > 6 ? ` và ${c.needsSupport.length - 6} bạn` : ''}</p>
                )}
                <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                  <Link href={`/gradebook?class=${c.consoleClassId}`} className="flex items-center gap-1 rounded-lg border border-rule px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-50"><BookMarked className="h-3.5 w-3.5" /> Sổ điểm</Link>
                  <button data-testid="desk-practice" onClick={() => setPractice({id: c.consoleClassId, name: c.name})} className="flex items-center gap-1 rounded-lg border border-amber-300 px-2.5 py-1 text-xs text-amber-800 hover:bg-amber-50"><Target className="h-3.5 w-3.5" /> Phiếu luyện lỗ hổng</button>
                  <button data-testid="desk-reports" disabled={!c.studentCount || !!reports[c.hubClassId]?.startsWith('Đang')} onClick={() => void reportClass(c.hubClassId)} className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-stone-600 hover:bg-stone-50 disabled:opacity-40"><Mail className="h-3.5 w-3.5" /> Báo cáo phụ huynh</button>
                  <Link href="/classes" className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-stone-600 hover:bg-stone-50"><Users className="h-3.5 w-3.5" /> Học sinh</Link>
                </div>
                {reports[c.hubClassId] && <p className="text-xs text-stone-600">{reports[c.hubClassId]}</p>}
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Desk />
    </Shell>
  );
}
