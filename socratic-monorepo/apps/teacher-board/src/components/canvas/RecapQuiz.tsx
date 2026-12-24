'use client';
/** Bài kiểm tra cuối tiết trên bảng: xem trước đề (đáp án che, vì bảng đang chiếu cho cả lớp), bỏ câu không ưng; sau khi chiếu mã thì xem cả lớp làm tới đâu. */
import React, {useEffect, useState} from 'react';
import {Trash2} from 'lucide-react';
import type {ClassQuiz} from '@socratic/types';
import {fetchQuizResults, type QuizResults} from '../../utils/classroomSnapshot';
import {quizSeconds} from '../../utils/lessonQuiz';
import {modelName} from '../../utils/lessonRecap';
import {MathText} from '../ui/MathText';

const LETTER = 'ABCDE';
const LOWER = 'abcd';

export const QuizPreview: React.FC<{quiz: ClassQuiz; onChange: (q: ClassQuiz) => void}> = ({quiz, onChange}) => {
  const [keys, setKeys] = useState(false);
  const drop = (id: string) => {
    const questions = quiz.questions.filter((q) => q.id !== id);
    onChange({minutes: Math.min(10, Math.max(5, Math.ceil(quizSeconds(questions) / 60))), questions});
  };
  return (
    <div data-testid="quiz-preview" className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-xs text-stone-600">
        <span>{quiz.questions.length} câu, khoảng {quiz.minutes} phút. Học sinh quét mã QR để làm.</span>
        <button data-testid="quiz-keys" aria-pressed={keys} onClick={() => setKeys(!keys)} className="ml-auto rounded-lg border border-stone-300 bg-white px-2.5 py-1 font-semibold text-stone-700 hover:bg-stone-50">
          {keys ? 'Che đáp án' : 'Hiện đáp án'}
        </button>
      </div>
      <ol className="flex flex-col gap-2">
        {quiz.questions.map((q, i) => (
          <li key={q.id} data-testid="quiz-question" className="rounded-lg bg-white px-3 py-2 text-[13px] text-stone-800 ring-1 ring-stone-200">
            <div className="flex items-start gap-2">
              <span className="font-semibold">{i + 1}.</span>
              <div className="min-w-0 flex-1">
                <MathText text={q.q} />
                {(q.topic || q.sim) && <p data-testid="quiz-topic" className="text-[11px] text-stone-500">{[q.topic, q.sim && `Mô hình 2D kèm theo: ${modelName(q.sim)}`].filter(Boolean).join(' · ')}</p>}
              </div>
              {quiz.questions.length > 1 && (
                <button onClick={() => drop(q.id)} aria-label={`Bỏ câu ${i + 1}`} title="Bỏ câu này" className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
              )}
            </div>
            {q.kind === 'tf' ? (
              <ul className="mt-1 flex flex-col gap-0.5 pl-5">
                {q.options.map((o, k) => (
                  <li key={k}>
                    {LOWER[k]}) <MathText text={o} />
                    {keys && <span className={(q.answer >> k) & 1 ? 'text-emerald-700' : 'text-rose-700'}> <b>{(q.answer >> k) & 1 ? 'Đúng.' : 'Sai.'}</b> <MathText text={q.whys?.[k] ?? ''} /></span>}
                  </li>
                ))}
              </ul>
            ) : q.options.length > 0 ? (
              <ul className="mt-1 grid gap-x-4 gap-y-0.5 pl-5 sm:grid-cols-2">
                {q.options.map((o, k) => <li key={k} className={keys && k === q.answer ? 'font-semibold text-emerald-700' : ''}>{LETTER[k]}. <MathText text={o} /></li>)}
              </ul>
            ) : <p className="mt-1 pl-5 text-stone-500">Em tự nói bằng lời.</p>}
            {keys && (
              <div data-testid="quiz-key" className="mt-1.5 border-t border-stone-100 pt-1.5 pl-5 text-[12px] text-stone-600">
                <p>{q.options.length ? 'Khi sai, hỏi thêm' : 'Câu gợi mở'}: <MathText text={q.hint} /></p>
                {q.steps && <ol className="list-decimal pl-5">{q.steps.map((s) => <li key={s}><MathText text={s} /></li>)}</ol>}
                {q.theory && <p>Lý thuyết đưa cho em: <MathText text={q.theory.join(' ')} /></p>}
                {q.key && <p className="text-stone-800">Ý cốt lõi (chỉ thầy cô và em làm đúng thấy): <MathText text={q.key} /></p>}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
};

/** Kết quả cả lớp, chỉ có số đếm. Câu nào dưới một nửa đúng ngay lần đầu thì nhắc thầy cô chữa lại. */
export const QuizLive: React.FC<{code: string; quiz: ClassQuiz; load?: typeof fetchQuizResults; everyMs?: number}> = ({code, quiz, load = fetchQuizResults, everyMs = 5000}) => {
  const [res, setRes] = useState<QuizResults | null>(null);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    let off = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const r = await load(code);
        if (!off) { setRes(r); setLost(false); }
      } catch {
        if (!off) setLost(true);
      }
      if (!off) timer = setTimeout(() => void tick(), everyMs);
    };
    void tick();
    return () => { off = true; clearTimeout(timer); };
  }, [code, load, everyMs]);
  if (lost && !res) return <p data-testid="quiz-live-lost" className="text-[11px] text-stone-500">Chưa lấy được kết quả làm bài của lớp; sẽ tự thử lại.</p>;
  if (!res) return null;
  return (
    <div data-testid="quiz-live" role="status" className="w-full rounded-xl border border-stone-200 bg-white p-2.5 text-xs text-stone-700">
      <p className="mb-1.5 font-semibold">{res.students ? `${res.students} em đã làm bài kiểm tra` : 'Chưa em nào làm bài kiểm tra'}</p>
      {res.students > 0 && (
        <ul className="flex flex-col gap-1">
          {quiz.questions.map((q, i) => {
            const r = res.questions.find((x) => x.id === q.id);
            if (!r?.answered) return <li key={q.id} className="text-stone-400">Câu {i + 1}: chưa em nào trả lời</li>;
            if (r.self) return <li key={q.id}>Câu {i + 1}: {r.answered} em đã tự nói, {r.self[2]} em thấy đủ ý</li>;
            // câu đúng/sai tính theo ý, vì đúng trọn cả bốn ý ngay lần đầu là chuyện khó
            const pct = Math.round((100 * (r.items ? r.items.reduce((a, b) => a + b, 0) / r.items.length : r.first ?? 0)) / r.answered);
            const weak = (r.items ?? []).flatMap((n, k) => (n < r.answered / 2 ? [LOWER[k]] : []));
            return (
              <li key={q.id} className="flex items-center gap-2">
                <span className="w-12 shrink-0">Câu {i + 1}</span>
                <span className="h-2 w-28 shrink-0 overflow-hidden rounded-full bg-stone-100"><span className={`block h-full ${pct < 50 ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{width: `${pct}%`}} /></span>
                <span>{pct}% {r.items ? 'số ý ' : ''}đúng ngay{r.after_hint ? `, thêm ${r.after_hint} em đúng ${r.items ? 'cả bốn ý ' : ''}sau câu gợi mở` : ''}{weak.length ? `. Nên chữa lại ý ${weak.join(', ')}.` : pct < 50 ? '. Nên chữa lại câu này.' : ''}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
