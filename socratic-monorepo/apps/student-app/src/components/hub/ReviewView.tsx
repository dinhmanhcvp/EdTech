'use client';

import React, {useState} from 'react';
import {CheckCircle2, CircleDashed, Clock, GraduationCap, Image as ImageIcon, XCircle} from 'lucide-react';
import type {RunReview} from '@socratic/types/src/assignments';
import {LessonChat} from '../companion/LessonChat';
import type {HubStudent} from '../../utils/hubApi';
import {ASSESSMENT_LABEL, countdown, dueLabel, fmtScore} from '../../utils/hubFormat';
import {QText} from './QText';
import {SubmissionModal} from './SubmissionModal';

type Q = RunReview['questions'][number];
interface Step {index: number; latex?: string; status?: string; title?: string; explain?: string; fix?: string; corrected?: string}
interface Grade {status?: string; summary?: string; first_error?: number | null; steps?: Step[]; rubric?: {step: string; points: number; met: boolean | null; note?: string}[]}

const LETTER = 'ABCDEF';
const TF = (v: string | undefined) => (v === '1' ? 'Đúng' : v === '0' ? 'Sai' : '—');

/** Nhãn kết quả một câu (chữ để đọc được cả khi không phân biệt màu). */
function Verdict({q, hidden}: {q: Q; hidden: boolean}) {
  const m = q.mine;
  if (!m) return <span className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-600">Chưa làm</span>;
  if (hidden) return <span className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-700">Đã lưu</span>;
  if (m.status === 'pending_teacher' || m.score === null) return <span className="flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800"><Clock className="h-3 w-3" /> Chờ thầy cô chấm</span>;
  if (m.score >= 1) return <span className="flex items-center gap-1 rounded bg-mastery-bg px-1.5 py-0.5 text-xs font-semibold text-mastery"><CheckCircle2 className="h-3 w-3" /> Đúng</span>;
  if (m.score <= 0) return <span className="flex items-center gap-1 rounded bg-brand-100 px-1.5 py-0.5 text-xs font-semibold text-brand-800"><XCircle className="h-3 w-3" /> Sai</span>;
  return <span className="rounded bg-sky-100 px-1.5 py-0.5 text-xs font-semibold text-sky-800">Đúng {Math.round(m.score * 100)}%</span>;
}

function ReviewQuestion({q, review, onPhoto}: {q: Q; review: RunReview; onPhoto: (id: string) => void}) {
  const m = q.mine;
  const grade = (m?.grade ?? null) as Grade | null;
  const mineChoice = m?.answer != null && /^\d+$/.test(m.answer) ? Number(m.answer) : null;
  return (
    <li data-testid={`rq-${q.id}`} className="flex flex-col gap-2 rounded-xl border border-rule bg-white p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-ink">{q.label}</b>
        <Verdict q={q} hidden={review.hidden} />
        {q.points !== 1 && <span className="text-xs text-mute">{fmtScore(q.points)} điểm</span>}
        {typeof q.classCorrectRate === 'number' && <span className="ml-auto text-xs text-mute">Cả lớp đúng {Math.round(q.classCorrectRate * 100)}%</span>}
      </div>
      <p className="whitespace-pre-wrap leading-relaxed text-stone-800"><QText text={q.text} /></p>

      {q.type === 'choice' && q.options && (
        <ol className="flex flex-col gap-1">
          {q.options.map((o, i) => {
            const isKey = q.key === String(i);
            const isMine = mineChoice === i;
            const mineTone = review.hidden || m?.score == null ? 'border-ink bg-sunk' : m.score >= 1 ? 'border-mastery bg-mastery-bg' : 'border-brand-300 bg-brand-50';
            const tone = isMine ? mineTone : isKey ? 'border-mastery bg-mastery-bg' : 'border-rule';
            return (
              <li key={i} className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 ${tone}`}>
                <b>{LETTER[i]}.</b>
                <span className="min-w-0 flex-1"><QText text={o} /></span>
                {isMine && <span className="shrink-0 text-xs font-semibold text-stone-700">Em chọn</span>}
                {isKey && <span className="shrink-0 text-xs font-semibold text-mastery">Đáp án</span>}
              </li>
            );
          })}
        </ol>
      )}

      {q.type === 'truefalse' && q.options && (
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-mute"><tr><th className="font-normal">Ý</th><th className="w-14 text-center font-normal">Em chọn</th>{q.key && <th className="w-14 text-center font-normal">Đáp án</th>}</tr></thead>
          <tbody>
            {q.options.map((o, i) => {
              const mine = m?.answer?.[i];
              const right = q.key ? mine === q.key[i] : null;
              return (
                <tr key={i} className="border-t border-hair align-top">
                  <td className="py-1 pr-2">{'abcdef'[i]}) <QText text={o} /></td>
                  <td className={`py-1 text-center ${right === true ? 'font-semibold text-mastery' : right === false ? 'font-semibold text-brand-700' : ''}`}>{TF(mine)}</td>
                  {q.key && <td className="py-1 text-center font-semibold text-mastery">{TF(q.key[i])}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {q.type === 'short' && (
        <p className="text-sm">
          Em trả lời: <b className="font-mono">{m?.answer ?? '—'}</b>
          {q.key && <> · Đáp án: <b className="font-mono text-mastery">{q.key}</b></>}
        </p>
      )}

      {(q.type === 'essay' || q.type === 'open') && (
        <div className="flex flex-col gap-1.5">
          {m?.confirmed && m.confirmed.length > 0 && (
            <ol className="list-decimal rounded-lg bg-sunk p-2 pl-7 font-mono text-sm text-stone-800">
              {m.confirmed.map((l, i) => <li key={i} className={grade?.first_error === i ? 'font-bold text-brand-700' : ''}>{l}{grade?.first_error === i ? '  ← bước sai đầu tiên' : ''}</li>)}
            </ol>
          )}
          {grade?.summary && grade.status !== 'DISABLED' && <p className="rounded-lg bg-hint-bg px-2.5 py-1.5 text-sm text-stone-800"><b>Nhận xét:</b> {grade.summary}</p>}
          {review.closed && (grade?.steps ?? []).filter((s) => s.status && s.status !== 'ok' && (s.explain || s.fix || s.corrected)).map((s) => (
            <div key={s.index} className="rounded-lg border border-hint-bd bg-hint-bg px-2.5 py-1.5 text-sm">
              <b>Bước {s.index + 1}{s.title ? `: ${s.title}` : ''}</b>
              {s.explain && <p>{s.explain}</p>}
              {s.fix && <p><b>Sửa:</b> {s.fix}</p>}
              {s.corrected && <p className="font-mono">Đúng là: {s.corrected}</p>}
            </div>
          ))}
          {(grade?.rubric?.length || q.rubric?.length) ? (
            <div>
              <p className="text-xs font-semibold text-mute">Biểu điểm</p>
              <ul className="flex flex-col gap-0.5">
                {(grade?.rubric ?? q.rubric?.map((r) => ({...r, met: null as boolean | null, note: ''})) ?? []).map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-sm">
                    {r.met === true ? <CheckCircle2 aria-label="đạt" className="mt-0.5 h-4 w-4 shrink-0 text-mastery" /> : r.met === false ? <XCircle aria-label="chưa đạt" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-mute" />}
                    <span className="min-w-0 flex-1">{r.step} <span className="text-mute">({fmtScore(r.points)} đ)</span>{r.note ? <span className="text-mute"> · {r.note}</span> : null}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {q.key && <p className="text-sm">Đáp số: <b className="font-mono text-mastery">{q.key}</b></p>}
          {m?.hasPhoto && (
            <button onClick={() => onPhoto(m.submissionId)} className="flex items-center gap-1.5 self-start rounded-lg border border-rule px-2.5 py-1.5 text-sm text-stone-700">
              <ImageIcon className="h-4 w-4" /> {m.corrected ? 'Xem ảnh bài làm và phần thầy cô chữa' : 'Xem ảnh bài làm'}
            </button>
          )}
        </div>
      )}
      {!m && <p className="text-sm text-mute">Em chưa làm câu này.</p>}
    </li>
  );
}

/** Kiến thức của các câu em làm sai / chưa làm (không phải đề chưa thu bài): mỗi kiến thức một nút "Luyện thêm". */
function practiceKcs(review: RunReview): {id: string; label: string}[] {
  if (review.hidden) return [];
  const out = new Map<string, string>();
  review.questions.forEach((q) => {
    const wrong = !q.mine || (q.mine.score !== null && q.mine.score < 1);
    if (wrong && q.type !== 'open') (q.kcIds ?? []).forEach((id, i) => out.set(id, q.kcs[i] ?? id));
  });
  return [...out].slice(0, 3).map(([id, label]) => ({id, label}));
}

/**
 * Xem lại một bài được giao: điểm, câu trả lời của em; khi đã thu bài thì thêm đáp án, lời chấm từng bước, biểu điểm, tỉ lệ cả lớp,
 * và "Học lại câu sai với gia sư" (gia sư Socratic không đưa đáp án, chỉ gợi mở).
 */
export function ReviewView({review, student}: {review: RunReview; student: HubStudent}) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [tutor, setTutor] = useState(false);
  const right = review.questions.filter((q) => q.mine && q.mine.score !== null && q.mine.score >= 1).length;
  const tag = ASSESSMENT_LABEL[review.assessment] || (review.examMode ? 'Đề kiểm tra' : '');
  return (
    <section data-testid="review-view" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 rounded-2xl border border-rule bg-white p-4 shadow-card">
        {tag && <span className="self-start rounded bg-ink px-2 py-0.5 text-xs font-semibold text-white">{tag}</span>}
        <div className="flex flex-wrap items-end gap-3">
          {review.score10 !== null ? (
            <span data-testid="review-score" className="font-serif text-4xl text-ink">{fmtScore(review.score10)}<span className="text-lg text-mute"> /10</span></span>
          ) : (
            <span className="font-serif text-2xl text-mute">{review.hidden ? 'Điểm hiện sau khi thu bài' : 'Chưa có điểm'}</span>
          )}
          <span className="pb-1 text-sm text-stone-700">
            {review.hidden ? `Đã làm ${review.answered}/${review.total} câu` : `Đúng ${right}/${review.total} câu`}
            {review.pending > 0 && !review.hidden ? ` · ${review.pending} câu chờ thầy cô chấm` : ''}
          </span>
        </div>
        <p className="text-sm text-mute">
          {review.closed ? (review.keyRevealed === false ? 'Đã thu bài. Thầy cô chưa công bố đáp án; em xem được câu nào đúng, câu nào sai.' : 'Đã thu bài. Đáp án và lời giải ở từng câu bên dưới.')
            : review.phase === 'homework' && review.dueAt ? `Bài về nhà, hạn ${dueLabel(review.dueAt)} (${countdown(review.dueAt).text}). Đáp án hiện sau hạn nộp.`
            : 'Đang làm trên lớp. Đáp án hiện sau khi thầy cô thu bài.'}
        </p>
        {practiceKcs(review).length > 0 && (
          <div data-testid="review-practice" className="mt-1 flex flex-wrap gap-2">
            {practiceKcs(review).map((k) => (
              <a key={k.id} href={`/?tab=MY_CLASS&practice=${encodeURIComponent(k.id)}`} className="rounded-lg border border-ink px-3 py-1.5 text-sm font-semibold text-ink">
                Luyện thêm: {k.label}
              </a>
            ))}
          </div>
        )}
        {review.lessonAvailable && !tutor && (
          <button data-testid="review-tutor" onClick={() => setTutor(true)} className="mt-1 flex items-center justify-center gap-2 self-start rounded-lg bg-mastery px-3 py-2 text-sm font-semibold text-white">
            <GraduationCap className="h-4 w-4" /> Học lại câu sai với gia sư
          </button>
        )}
      </div>
      {tutor && (
        <div className="flex flex-col gap-2 rounded-2xl border border-mastery-bd bg-white p-3">
          <button onClick={() => setTutor(false)} className="self-start text-xs text-mute">← Đóng gia sư</button>
          <LessonChat source={{studentId: student.student.id, token: student.token, runId: review.runId}} />
        </div>
      )}
      <ol className="flex flex-col gap-2">
        {review.questions.map((q) => <ReviewQuestion key={q.id} q={q} review={review} onPhoto={setPhoto} />)}
      </ol>
      {photo && <SubmissionModal id={photo} example={false} onClose={() => setPhoto(null)} />}
    </section>
  );
}
