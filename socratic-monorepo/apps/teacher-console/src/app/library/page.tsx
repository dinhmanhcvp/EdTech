'use client';

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {BookOpen, ClipboardList, FlaskConical, ListChecks, Printer, ShoppingBasket} from 'lucide-react';
import {ErrorNote, SectionTabs, Shell} from '../../components/Shell';
import {BookShelf, SUBJECT_LABEL} from '../../components/BookShelf';
import {shelfBooks} from '../../lib/library';
import {Formula} from '../../components/Formula';
import {MathText} from '../../components/MathText';
import {ReviewControl, ReviewReports} from '../../components/ContentReview';
import {api} from '../../lib/api';
import {HubError, hub, type LibraryBook, type LibraryBookRef, type LibraryLesson, type Subject} from '../../lib/hub';
import {LEVEL_LABEL, TYPE_LABEL, addToCart, loadCart, saveCart} from '../../lib/bank';
import type {SimEntry} from '../../lib/types';

const SUBJECTS: Subject[] = ['MATH', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY'];

function LessonView({lesson, sims, onAdd}: {lesson: LibraryLesson; sims: Record<string, string>; onAdd: (ids: string[]) => void}) {
  const [answers, setAnswers] = useState(false);
  return (
    <article data-testid="library-lesson" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-2">
        <h2 className="flex-1 font-serif text-xl text-stone-900">{lesson.title}</h2>
        {lesson.review && <div title="Duyệt phần kiến thức, công thức, lỗi hay gặp của bài"><ReviewControl itemId={lesson.id} review={lesson.review} /></div>}
      </div>
      <section>
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-stone-500">Kiến thức trọng tâm</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-stone-800">{lesson.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </section>
      {lesson.formulas.length > 0 && (
        <section>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-stone-500">Công thức</h3>
          <div className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
            {lesson.formulas.map((f, i) => (
              <div key={i} className="flex flex-wrap items-baseline gap-3">
                <Formula latex={f.latex} block />
                {f.caption && <span className="text-xs text-stone-500">{f.caption}</span>}
              </div>
            ))}
          </div>
        </section>
      )}
      {lesson.mistakes.length > 0 && (
        <section>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-stone-500">Lỗi học sinh hay gặp</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900">{lesson.mistakes.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </section>
      )}
      {(lesson.sims.length > 0 || lesson.templates.length > 0) && (
        <section className="flex flex-wrap gap-2 text-xs">
          {lesson.sims.map((id) => (
            <span key={id} className="flex items-center gap-1 rounded-full border border-rule bg-white px-2.5 py-1 text-stone-700" title={id}>
              <FlaskConical className="h-3.5 w-3.5 text-brand-600" /> {sims[id] ?? id}
            </span>
          ))}
          {lesson.templates.map((id) => (
            <Link key={id} href={`/plans?template=${id}`} data-testid="library-template" className="flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 font-semibold text-white">
              <ClipboardList className="h-3.5 w-3.5" /> Mở giáo án mẫu của bài
            </Link>
          ))}
        </section>
      )}
      <section>
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">Bài tập ({lesson.questions.length})</h3>
          <label className="ml-auto flex items-center gap-1 text-xs text-stone-600">
            <input type="checkbox" checked={answers} onChange={(e) => setAnswers(e.target.checked)} /> Hiện đáp án
          </label>
          <button data-testid="library-add-all" onClick={() => onAdd(lesson.questions.map((q) => q.id))} className="flex items-center gap-1 rounded-lg border border-brand-300 px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
            <ShoppingBasket className="h-3.5 w-3.5" /> Đưa cả bài vào giỏ đề
          </button>
        </div>
        <ol className="flex flex-col gap-2">
          {lesson.questions.map((q, i) => (
            <li key={q.id} data-testid="library-question" className={`rounded-xl border bg-white p-3 text-sm ${q.review?.flagged ? 'border-rose-300' : 'border-rule'}`}>
              <div className="mb-1 flex flex-wrap gap-1.5 text-xs text-stone-500">
                <b className="text-stone-700">Câu {i + 1}</b>
                <span>{TYPE_LABEL[q.type]}</span>
                {q.level && <span className="rounded bg-stone-100 px-1.5">{LEVEL_LABEL[q.level]}</span>}
              </div>
              <p className="text-stone-900"><MathText text={q.text} /></p>
              {q.options && <ol className="mt-1 grid gap-x-4 text-stone-700 sm:grid-cols-2">{q.options.map((o, k) => <li key={k} className={answers && q.type === 'choice' && String(k) === q.answer ? 'font-semibold text-emerald-700' : ''}>{q.type === 'truefalse' ? `${String.fromCharCode(97 + k)}) ` : `${String.fromCharCode(65 + k)}. `}<MathText text={o} />{answers && q.type === 'truefalse' && q.answer ? <b className="ml-1 text-emerald-700">{q.answer[k] === '1' ? '(Đ)' : '(S)'}</b> : null}</li>)}</ol>}
              {answers && q.answer && q.type !== 'choice' && q.type !== 'truefalse' && <p className="mt-1 text-xs text-emerald-700">Đáp án: <span className="font-mono">{q.answer}</span></p>}
              {answers && q.rubric?.length ? <ul className="mt-1 text-xs text-stone-600">{q.rubric.map((r, k) => <li key={k}>• {r.step} <b>({String(r.points).replace('.', ',')} đ)</b></li>)}</ul> : null}
              {q.review && <div className="mt-2"><ReviewControl itemId={q.id} review={q.review} /></div>}
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}

/** Sổ tay công thức của cả cuốn: in ra hoặc lưu PDF để phát cho học sinh / dùng khi soạn. */
function FormulaSheet({book}: {book: LibraryBook}) {
  return (
    <div data-testid="formula-sheet" className="print-sheet flex flex-col gap-4">
      <h2 className="font-serif text-xl">Sổ tay công thức · {book.title}</h2>
      {book.chapters.map((c) => {
        const fs = c.lessons.flatMap((l) => l.formulas.map((f) => ({...f, lesson: l.title})));
        if (!fs.length) return null;
        return (
          <section key={c.title} className="break-inside-avoid">
            <h3 className="mb-1 border-b border-rule pb-1 text-sm font-semibold text-stone-800">{c.title}</h3>
            <div className="flex flex-col gap-1.5">
              {fs.map((f, i) => (
                <div key={i} className="flex flex-wrap items-baseline gap-3">
                  <Formula latex={f.latex} />
                  <span className="text-xs text-stone-500">{f.caption ? `${f.caption} · ` : ''}{f.lesson}</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Library() {
  const [books, setBooks] = useState<LibraryBookRef[] | null>(null);
  const [mine, setMine] = useState<Subject[]>([]);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState<LibraryBook | null>(null);
  const [lessonId, setLessonId] = useState('');
  const [view, setView] = useState<'lesson' | 'formulas'>('lesson');
  const [sims, setSims] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    hub
      .library()
      .then((r) => (setBooks(r.books), setMine(r.mySubjects), setNote(r.note)))
      .catch((e) => (setError(e instanceof HubError ? e.message : 'Không tải được thư viện.'), setBooks([])));
    api.simCatalog().then((c: SimEntry[]) => setSims(Object.fromEntries(c.map((s) => [s.id, s.title])))).catch(() => setSims({}));
  }, []);

  // môn giáo viên đang dạy (theo lớp) đứng đầu kệ
  const shelf = useMemo(() => {
    if (!books) return null;
    const rank = (s: string) => (mine.includes(s as Subject) ? 0 : 1);
    return shelfBooks([...books].sort((a, b) => rank(a.subject) - rank(b.subject) || SUBJECTS.indexOf(a.subject) - SUBJECTS.indexOf(b.subject) || a.grade.localeCompare(b.grade)));
  }, [books, mine]);

  const openBook = useCallback(async (id: string) => {
    setError(null);
    try {
      const b = await hub.libraryBook(id);
      setOpen(b);
      setLessonId(b.chapters[0]?.lessons[0]?.id ?? '');
      setView('lesson');
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không mở được sách.');
    }
  }, []);

  const lesson = open?.chapters.flatMap((c) => c.lessons).find((l) => l.id === lessonId) ?? null;
  const addToBasket = (ids: string[]) => {
    if (!open || !lesson) return;
    const items = lesson.questions.filter((q) => ids.includes(q.id) && !q.review?.flagged).map((q) => ({...q, subject: open.subject, grade: open.grade, bookId: open.id, lessonId: lesson.id, lessonTitle: lesson.title}));
    saveCart(addToCart(loadCart(), items));
    const skipped = ids.length - items.length;
    setToast(`Đã đưa ${items.length} câu vào giỏ đề.${skipped ? ` Bỏ qua ${skipped} câu đang bị giáo viên báo sai.` : ''}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap items-center gap-3">
        <h1 className="flex-1 font-serif text-2xl font-medium tracking-tight">Thư viện học liệu</h1>
        <Link href="/bank" className="flex items-center gap-1.5 rounded-lg border border-rule bg-white px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50">
          <ListChecks className="h-4 w-4" /> Kho bài tập & đề
        </Link>
      </div>
      <p className="no-print text-sm text-stone-600">
        Kiến thức trọng tâm, công thức, lỗi học sinh hay gặp, mô phỏng và bài tập có đáp án cho từng bài, xếp theo môn và khối lớp 10–12. {note}
        {mine.length > 0 && <> Môn thầy cô đang dạy ({mine.map((s) => SUBJECT_LABEL[s]).join(', ')}) xếp đầu kệ.</>}
      </p>
      <ErrorNote error={error} />
      <div className="no-print"><ReviewReports onOpen={(bookId, lid) => void openBook(bookId).then(() => setLessonId(lid))} /></div>
      {toast && <p role="status" className="no-print rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{toast} <Link href="/bank" className="font-semibold underline">Mở giỏ đề</Link></p>}
      <div className="no-print">
        <BookShelf
          testId="library-shelf"
          books={shelf}
          tabs={SUBJECTS.map((s) => ({key: s, label: SUBJECT_LABEL[s], testId: `library-tab-${s}`}))}
          searchPlaceholder="Tìm bài, chương…"
          emptyAll="Thư viện chưa có sách."
          marked={open ? [open.id] : []}
          actions={(b) => (
            <button data-testid="library-open" onClick={() => void openBook(b.id)} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700">
              <BookOpen className="h-3.5 w-3.5" /> Mở sách
            </button>
          )}
        />
      </div>

      {open && (
        <div data-testid="library-book" className="grid gap-4 lg:grid-cols-[17rem_1fr]">
          <nav aria-label="Mục lục" className="no-print flex max-h-[75vh] flex-col gap-3 overflow-y-auto rounded-2xl border border-rule bg-white p-3 shadow-card">
            <div className="flex items-center gap-2">
              <strong className="flex-1 font-serif text-lg">{open.title}</strong>
            </div>
            <div className="flex gap-1 text-xs">
              <button aria-pressed={view === 'lesson'} onClick={() => setView('lesson')} className="rounded-lg border border-rule px-2 py-1 aria-[pressed=true]:bg-brand-50 aria-[pressed=true]:font-semibold">Theo bài</button>
              <button data-testid="library-formulas" aria-pressed={view === 'formulas'} onClick={() => setView('formulas')} className="rounded-lg border border-rule px-2 py-1 aria-[pressed=true]:bg-brand-50 aria-[pressed=true]:font-semibold">Sổ tay công thức</button>
            </div>
            {open.chapters.map((c) => (
              <div key={c.title}>
                <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">{c.title}</div>
                <ul className="mt-1 flex flex-col">
                  {c.lessons.map((l) => (
                    <li key={l.id}>
                      <button data-testid="library-lesson-link" aria-current={view === 'lesson' && l.id === lessonId ? 'true' : undefined} onClick={() => (setLessonId(l.id), setView('lesson'))} className="w-full rounded-lg px-2 py-1 text-left text-sm text-stone-700 hover:bg-stone-50 aria-[current=true]:bg-brand-50 aria-[current=true]:font-semibold aria-[current=true]:text-stone-900">
                        {l.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="rounded-2xl border border-rule bg-white p-4 shadow-card">
            {view === 'formulas' ? (
              <>
                <button onClick={() => window.print()} className="no-print mb-3 flex items-center gap-1.5 rounded-lg border border-rule px-2.5 py-1.5 text-xs text-stone-700 hover:bg-stone-50">
                  <Printer className="h-3.5 w-3.5" /> In / lưu PDF
                </button>
                <FormulaSheet book={open} />
              </>
            ) : lesson ? (
              <LessonView lesson={lesson} sims={sims} onAdd={addToBasket} />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <SectionTabs section="content" />
      <Library />
    </Shell>
  );
}
