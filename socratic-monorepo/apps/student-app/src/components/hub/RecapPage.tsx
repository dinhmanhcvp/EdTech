'use client';

import React, {useEffect, useState} from 'react';
import {apiBase} from '../../utils/apiBase';
import {MathView} from '../common/MathView';
import {MathText} from '../ui/MathText';
import {InkView} from '@socratic/ui';
import type {InkPic, LessonFocus} from '@socratic/types';
import {RecapQuiz, type PublicQuiz} from './RecapQuiz';

interface Section {id: string; title: string; latex?: string; note?: string}
interface Recap {
  className?: string;
  lessonTitle?: string;
  summary?: string;
  keyPoints?: string[];
  reviewQuestions?: string[];
  boardSnapshots: Section[];
  focus?: LessonFocus[];
  boards?: {t: number; ink: InkPic}[];
  quiz?: PublicQuiz;
}

/** Trang xem lại cả tiết học qua QR của thầy cô: công khai theo mã, chỉ đọc. */
export function RecapPage({code}: {code: string}) {
  const [recap, setRecap] = useState<Recap | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** đang làm bài thì cất phần ôn: trong đó có sẵn câu trả lời */
  const [doing, setDoing] = useState(false);
  useEffect(() => {
    fetch(`${apiBase()}/api/v1/student/recap/${encodeURIComponent(code)}`, {cache: 'no-store'})
      .then(async (r) => {
        if (r.status === 404) throw new Error('Mã xem lại không còn hiệu lực. Hãy quét lại mã thầy cô vừa chiếu.');
        if (!r.ok) throw new Error('Chưa tải được bài học. Thử lại sau nhé.');
        return (await r.json()) as {snapshot: Recap};
      })
      .then((d) => setRecap(d.snapshot))
      .catch((e: Error) => setError(e.message));
  }, [code]);

  if (error) return <main className="p-6 text-center text-sm text-brand-700">{error}</main>;
  if (!recap) return <main className="p-6 text-center text-sm text-stone-500">Đang tải bài học…</main>;
  return (
    <main data-testid="recap-page" className="mx-auto flex max-w-xl flex-col gap-3 p-4 text-stone-800">
      <p className="text-xs font-medium text-stone-500">Xem lại tiết học{recap.className ? ` · ${recap.className}` : ''}</p>
      <h1 className="text-xl font-bold"><MathText text={recap.lessonTitle || 'Bài học hôm nay'} /></h1>
      {!doing && recap.summary && <p className="rounded-xl bg-mastery-bg p-3 text-sm leading-relaxed"><MathText text={recap.summary} /></p>}
      {recap.quiz && recap.quiz.questions.length > 0 && <RecapQuiz code={code} quiz={recap.quiz} onDoing={setDoing} />}
      {doing && <p data-testid="recap-hidden" className="text-center text-xs text-stone-500">Phần xem lại bài sẽ hiện ra khi em làm xong.</p>}
      {!doing && <>
      {recap.focus && recap.focus.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">Trọng tâm thầy cô đã khoanh</h2>
          {recap.focus.map((f, i) => (
            <article key={f.id} data-testid="recap-focus" className="rounded-xl border border-hint-bd bg-white p-3">
              <h3 className="text-sm font-semibold">{i + 1}. <MathText text={f.title} /></h3>
              <InkView ink={f.ink} label={`Bản viết tay của thầy cô${f.text ? `: ${f.text}` : ''}`} className="my-2 max-h-36 w-full rounded-lg bg-hint-bg p-2 text-ink" />
              {f.formula && <div className="my-1 overflow-x-auto text-sm"><MathView latex={f.formula} displayMode={false} /></div>}
              {f.points.map((p) => <p key={p} className="mt-1 text-[13px] leading-relaxed text-stone-700">{p}</p>)}
            </article>
          ))}
        </section>
      )}
      {!recap.focus?.length && recap.keyPoints && recap.keyPoints.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold">Ý cần nhớ</h2>
          <ul className="list-disc pl-5 text-sm leading-relaxed">{recap.keyPoints.map((k) => <li key={k}><MathText text={k} /></li>)}</ul>
        </section>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">Diễn biến trên bảng</h2>
        {recap.boardSnapshots.map((s, i) => (
          <article key={s.id} className="rounded-xl border border-rule bg-white p-3">
            <h3 className="text-sm font-semibold">{i + 1}. <MathText text={s.title} /></h3>
            {s.latex && <div className="my-1 overflow-x-auto text-sm"><MathView latex={s.latex} displayMode={false} /></div>}
            {s.note && <p className="text-[13px] leading-relaxed text-stone-600"><MathText text={s.note} /></p>}
          </article>
        ))}
      </section>
      {recap.boards && recap.boards.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">Bản viết tay trên bảng</h2>
          {recap.boards.map((b, i) => <InkView key={b.t} ink={b.ink} label={`Bản viết tay, lượt bảng ${i + 1}`} className="w-full rounded-xl border border-rule bg-white p-2 text-ink" />)}
        </section>
      )}
      {recap.reviewQuestions && recap.reviewQuestions.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold">Câu hỏi ôn</h2>
          <ol className="list-decimal pl-5 text-sm leading-relaxed">{recap.reviewQuestions.map((q) => <li key={q}><MathText text={q} /></li>)}</ol>
        </section>
      )}
      </>}
    </main>
  );
}
