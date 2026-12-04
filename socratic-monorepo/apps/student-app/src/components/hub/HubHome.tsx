'use client';

import React, {useEffect, useMemo, useState} from 'react';
import type {MyAssignment, MyResource, PeriodPackage} from '@socratic/types/src/assignments';
import {LessonChat} from '../companion/LessonChat';
import {HubApiError, hubApi, loadStudent, saveStudent, type HubStudent} from '../../utils/hubApi';
import {ASSESSMENT_LABEL, countdown, dueLabel, fmtScore} from '../../utils/hubFormat';
import {LoginForm, PrivacyNote, StatusBadge} from './AssignmentPage';
import {PageViewer} from './PageViewer';
import {PracticePanel} from './PracticePanel';
import {SubmissionModal} from './SubmissionModal';

type Tab = 'assignments' | 'practice' | 'resources' | 'periods';
type Run = MyAssignment & {lessonAvailable?: boolean};
const PHASE: Record<string, string> = {in_class: 'Đang làm trên lớp', homework: 'Bài về nhà', closed: 'Đã thu bài'};
const SEEN = 'hub_seen';

/** Dấu "đã xem" của từng bài đã thu (đổi khi có điểm mới / phần chữa mới) — để gắn nhãn "Mới". */
const signature = (a: Run) => `${a.closedAt ?? ''}|${a.score10 ?? ''}|${a.corrections.length}|${a.questions.filter((q) => q.status === 'pending_teacher').length}`;
function loadSeen(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SEEN) || '{}') || {};
  } catch {
    return {};
  }
}
function markSeen(a: Run) {
  try {
    localStorage.setItem(SEEN, JSON.stringify({...loadSeen(), [a.runId]: signature(a)}));
  } catch {
    /* bỏ qua */
  }
}

function RunCard({a, now, isNew, onOpen, onLesson}: {a: Run; now: number; isNew?: boolean; onOpen: (id: string, example: boolean) => void; onLesson?: () => void}) {
  const done = a.questions.filter((q) => q.status).length;
  const pending = a.questions.filter((q) => q.status === 'pending_teacher').length;
  const due = a.phase === 'homework' && a.dueAt ? countdown(a.dueAt, now) : null;
  const tag = ASSESSMENT_LABEL[a.assessment ?? 'tx'] || (a.examMode ? 'Đề kiểm tra' : '');
  return (
    <div id={`run-card-${a.runId}`} data-testid="run-card" className="scroll-mt-20 rounded-xl border border-rule bg-white p-3 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">{a.title}</span>
        {tag && <span className="rounded bg-ink px-1.5 py-0.5 text-xs font-semibold text-white">{tag}</span>}
        {isNew && <span data-testid="run-new" className="rounded bg-brand-600 px-1.5 py-0.5 text-xs font-semibold text-white">Mới</span>}
        {/* bài còn mở và chưa làm hết: không hiện điểm tạm (tính trên vài câu đã làm dễ hiểu nhầm) */}
        {a.score10 !== null && (a.phase === 'closed' || done === a.questions.length) && <span className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-semibold">{fmtScore(a.score10)}/10</span>}
      </div>
      <p className={`mt-0.5 text-sm ${due?.urgent ? 'font-semibold text-brand-700' : 'text-stone-600'}`}>
        {PHASE[a.phase]}{due && a.dueAt ? ` · hạn ${dueLabel(a.dueAt, now)} (${due.text})` : ''}
      </p>
      <p className="text-sm text-stone-600">
        Đã làm {done}/{a.questions.length} câu{pending ? ` · ${pending} câu chờ thầy cô chấm` : ''}{a.hidden ? ' · điểm hiện sau khi thu bài' : ''}
      </p>
      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs">
        {a.questions.map((q) => <span key={q.questionId} className="flex items-center gap-1">{q.label} {q.status ? <StatusBadge mine={{status: q.status, score: q.score, hidden: a.hidden}} /> : <span className="text-stone-500">chưa làm</span>}</span>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        {a.phase !== 'closed'
          ? <a data-testid="run-open" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/a/${a.code}`} className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-white">{done ? 'Làm tiếp' : 'Làm bài'}</a>
          : <a data-testid="run-review" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/a/${a.code}`} onClick={() => markSeen(a)} className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-white">Xem lại bài</a>}
        {a.corrections.map((c) => <button key={c.submissionId} onClick={() => onOpen(c.submissionId, false)} className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-brand-700">Thầy cô chữa bài em ({c.questionId})</button>)}
        {a.classExamples.map((c) => <button key={c.submissionId} onClick={() => onOpen(c.submissionId, true)} className="rounded-lg border border-stone-200 px-2.5 py-1.5">Chữa trên lớp: {c.label}</button>)}
        {onLesson && <button onClick={onLesson} className="rounded-lg bg-mastery px-3 py-1.5 font-semibold text-white">Học lại với gia sư</button>}
      </div>
    </div>
  );
}

/** Bài đang mở xếp theo độ gấp: đang làm trên lớp trước, rồi bài về nhà hạn gần nhất. */
const urgency = (a: Run) => (a.phase === 'in_class' ? 0 : a.dueAt ?? Number.MAX_SAFE_INTEGER);

/** Tab "Bài tập": việc hôm nay của em — cần làm (theo hạn), đã làm xong đang chờ thu bài, kết quả (có nhãn Mới). */
function Today({assignments, now, due, onOpen, onPractice}: {assignments: Run[]; now: number; due: number; onOpen: (id: string, example: boolean) => void; onPractice: () => void}) {
  const [seen, setSeen] = useState<Record<string, string>>({});
  useEffect(() => setSeen(loadSeen()), []);
  const open = assignments.filter((a) => a.phase !== 'closed');
  const todo = open.filter((a) => a.questions.some((q) => !q.status)).sort((x, y) => urgency(x) - urgency(y));
  const waiting = open.filter((a) => a.questions.length > 0 && a.questions.every((q) => q.status));
  const results = assignments.filter((a) => a.phase === 'closed');
  const soon = todo.filter((a) => a.phase === 'homework' && a.dueAt && countdown(a.dueAt, now).urgent).length;
  const fresh = results.filter((a) => seen[a.runId] !== signature(a)).length;
  const section = (title: string, list: Run[], testId: string, newOf?: (a: Run) => boolean) => list.length > 0 && (
    <section data-testid={testId} className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{title} ({list.length})</h2>
      {list.map((a) => <RunCard key={a.runId} a={a} now={now} isNew={newOf?.(a)} onOpen={onOpen} />)}
    </section>
  );
  const reviewNote = due > 0 && (
    <button data-testid="today-review" onClick={onPractice} className="flex items-center gap-2 rounded-xl border border-hint-bd bg-hint-bg px-3 py-2 text-left text-sm text-stone-800">
      <span className="flex-1">Hôm nay có <b>{due} câu</b> cần ôn lại để nhớ lâu.</span><span className="font-semibold underline">Ôn ngay</span>
    </button>
  );
  if (!assignments.length) {
    return <div className="flex flex-col gap-3">{reviewNote}<p className="text-sm text-stone-500">Chưa có bài nào được giao. Khi thầy cô giao bài, bài sẽ hiện ở đây.</p></div>;
  }
  return (
    <div className="flex flex-col gap-4">
      <p data-testid="today-summary" className="rounded-xl bg-white px-3 py-2 text-sm text-stone-700 shadow-card">
        {todo.length ? `Em có ${todo.length} bài cần làm${soon ? `, ${soon} bài hết hạn trong hôm nay` : ''}.` : 'Em đã làm hết bài được giao.'}
        {fresh ? ` ${fresh} bài có kết quả mới.` : ''}
      </p>
      {reviewNote}
      {section('Cần làm', todo, 'today-todo')}
      {section('Đã làm xong, chờ thu bài', waiting, 'today-waiting')}
      {section('Kết quả', results, 'today-results', (a) => seen[a.runId] !== signature(a))}
    </div>
  );
}

const SCENE_STYLE: Record<string, string> = {slides: 'bg-ink', exercise: 'bg-hint', exam: 'bg-mastery'};
const KIND_LABEL: Record<string, string> = {slides: 'Slide', exercise: 'Bài tập', exam: 'Đề'};

/**
 * Một tiết đã học: dải thẻ cảnh ngang (tài liệu thầy cô mở trên bảng, rồi các bài tập), chạm thẻ để mở đúng thứ đó;
 * bên dưới là chi tiết từng bài tập (điểm, phần chữa, học lại với gia sư).
 */
function PeriodDeck({p, now, onOpen, onLesson, onResource}: {p: PeriodPackage; now: number; onOpen: (id: string, example: boolean) => void; onLesson: (runId: string) => void; onResource: (r: MyResource) => void}) {
  const scenes = [
    ...p.resources.map((r) => ({key: `r-${r.assignmentId}`, kind: r.kind, title: r.title, meta: `${KIND_LABEL[r.kind] ?? r.kind} · ${r.pages.length} trang`, open: () => onResource(r)})),
    ...p.runs.map((r) => ({key: `x-${r.runId}`, kind: r.kind, title: r.title, meta: `${KIND_LABEL[r.kind] ?? r.kind} · ${PHASE[r.phase]}`, open: () => document.getElementById(`run-card-${r.runId}`)?.scrollIntoView({behavior: 'smooth', block: 'center'})})),
  ];
  return (
    <section data-testid="period-deck" className="flex flex-col gap-3 rounded-2xl border border-rule bg-white/80 p-4 shadow-card">
      <h3 className="flex items-baseline gap-2 font-serif text-lg text-ink">
        {p.title}
        {p.endedAt ? <span className="font-mono text-xs text-mute">{new Date(p.endedAt * 1000).toLocaleDateString('vi-VN')}</span> : null}
      </h3>
      {scenes.length > 0 && (
        <ol data-testid="scene-deck" className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
          {scenes.map((sc, i) => (
            <li key={sc.key} className="snap-start">
              <button data-testid="scene-card" onClick={sc.open} className="relative flex h-28 w-44 flex-col justify-between overflow-hidden rounded-xl border border-rule bg-paper p-3 text-left transition hover:-translate-y-0.5 hover:shadow-card">
                <span aria-hidden className={`absolute inset-x-0 top-0 h-1 ${SCENE_STYLE[sc.kind] ?? 'bg-ink'}`} />
                <span className="font-mono text-xs uppercase tracking-wider text-mute">Cảnh {i + 1}</span>
                <span className="line-clamp-2 font-serif text-base leading-snug text-ink">{sc.title}</span>
                <span className="truncate text-xs text-mute">{sc.meta}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {p.runs.map((r) => <RunCard key={r.runId} a={r} now={now} onOpen={onOpen} onLesson={r.lessonAvailable ? () => onLesson(r.runId) : undefined} />)}
    </section>
  );
}

/** Tab "Lớp của em": bài được giao (việc hôm nay), tài liệu các tiết, gói cuối tiết (phần chữa, học lại với gia sư Socratic). */
export function HubHome() {
  const [student, setStudent] = useState<HubStudent | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('assignments');
  const [assignments, setAssignments] = useState<Run[] | null>(null);
  const [resources, setResources] = useState<MyResource[] | null>(null);
  const [periods, setPeriods] = useState<PeriodPackage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<MyResource | null>(null);
  const [opened, setOpened] = useState<{id: string; example: boolean} | null>(null);
  const [lessonRun, setLessonRun] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [due, setDue] = useState(0);
  const [autoKc, setAutoKc] = useState<string | null>(null);

  useEffect(() => {
    setStudent(loadStudent());
    setReady(true);
    // "/?tab=MY_CLASS&practice=<mã kiến thức>" (nút "Luyện thêm" ở trang xem lại bài): mở thẳng một lượt luyện
    const kc = new URLSearchParams(window.location.search).get('practice');
    if (kc) {
      setTab('practice');
      setAutoKc(kc);
    }
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!student) return;
    const fail = (e: unknown) => {
      if (e instanceof HubApiError && e.status === 401) setStudent(null);
      setError(e instanceof HubApiError ? e.message : 'Không tải được dữ liệu lớp. Kiểm tra mạng rồi thử lại.');
    };
    hubApi.myAssignments().then(setAssignments).catch(fail);
    hubApi.myResources().then(setResources).catch(fail);
    hubApi.myPeriods().then(setPeriods).catch(fail);
    // số câu đến hạn ôn cho nút tab (máy chủ cũ chưa có luyện tập thì bỏ qua)
    Promise.resolve(hubApi.practice?.()).then((o) => o && setDue(o.due)).catch(() => undefined);
  }, [student]);

  const todoCount = useMemo(() => (assignments ?? []).filter((a) => a.phase !== 'closed' && a.questions.some((q) => !q.status)).length, [assignments]);

  if (!ready) return null;
  if (!student) return <LoginForm onLogin={setStudent} />;
  if (lessonRun) {
    return (
      <div className="flex w-full max-w-3xl flex-col gap-2">
        <button onClick={() => setLessonRun(null)} className="self-start text-sm text-stone-600">← Về Lớp của em</button>
        <LessonChat source={{studentId: student.student.id, token: student.token, runId: lessonRun}} />
      </div>
    );
  }

  const tabBtn = (t: Tab, label: string, count?: number) => (
    <button data-testid={`htab-${t}`} aria-pressed={tab === t} onClick={() => setTab(t)} className="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm text-stone-600 aria-[pressed=true]:bg-white aria-[pressed=true]:font-semibold aria-[pressed=true]:text-ink aria-[pressed=true]:shadow-sm">
      {label}{count ? <span className="rounded-full bg-brand-600 px-1.5 text-xs font-semibold text-white">{count}</span> : null}
    </button>
  );
  const empty = (text: string) => <p className="text-sm text-stone-500">{text}</p>;
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-stone-800">{student.student.name} · {student.student.className}</span>
        <button onClick={() => { saveStudent(null); setStudent(null); }} className="ml-auto text-sm text-stone-500 underline">Đổi học sinh</button>
      </div>
      <div className="flex max-w-full gap-1 self-start overflow-x-auto rounded-lg bg-stone-100 p-1">
        {tabBtn('assignments', 'Bài tập', todoCount)}
        {tabBtn('practice', 'Luyện tập', due)}
        {tabBtn('resources', 'Tài liệu')}
        {tabBtn('periods', 'Tiết học')}
      </div>
      {error && <p role="alert" className="text-sm text-brand-700">{error}</p>}
      {tab === 'assignments' && (assignments === null ? empty('Đang tải…') : <Today assignments={assignments} now={now} due={due} onOpen={(id, example) => setOpened({id, example})} onPractice={() => setTab('practice')} />)}
      {tab === 'practice' && <PracticePanel autoKc={autoKc} onDue={setDue} />}
      {tab === 'resources' && (viewing ? (
        <div className="flex flex-col gap-2">
          <button onClick={() => setViewing(null)} className="self-start text-sm text-stone-600">← Danh sách tài liệu</button>
          <h3 className="font-semibold">{viewing.title}</h3>
          <PageViewer assignmentId={viewing.assignmentId} pages={viewing.pages} />
        </div>
      ) : resources?.length === 0 ? empty('Chưa có tài liệu nào thầy cô mở trên lớp.') : resources?.map((r) => (
        <button key={`${r.periodId}-${r.assignmentId}`} onClick={() => setViewing(r)} className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 text-left">
          <span className="font-semibold text-stone-900">{r.title}</span>
          <span className="shrink-0 text-xs text-stone-500">{r.periodTitle} · {r.pages.length} trang</span>
        </button>
      )))}
      {tab === 'periods' && (periods?.length === 0 ? empty('Chưa có tiết nào kết thúc.') : periods?.map((p) => <PeriodDeck key={p.periodId} p={p} now={now} onOpen={(id, example) => setOpened({id, example})} onLesson={(runId) => setLessonRun(runId)} onResource={(r) => { setViewing(r); setTab('resources'); }} />))}
      {opened && <SubmissionModal id={opened.id} example={opened.example} onClose={() => setOpened(null)} />}
      <div className="mt-2"><PrivacyNote /></div>
    </section>
  );
}
