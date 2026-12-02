'use client';

import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {track} from '../lib/pilot';
import {Camera, ChevronRight, RefreshCw, Sparkles} from 'lucide-react';
import {HubError, hub, type GridRow, type Question, type RunMetrics} from '../lib/hub';
import {suggestScore} from '../lib/bank';
import {StepGradeView} from './StepGradeView';
import {MathText} from './MathText';
import {RubricCheck} from './RubricCheck';

const SCORES: [number, string][] = [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, 'Đủ điểm']];

function Photo({submissionId}: {submissionId: string}) {
  const [src, setSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    setSrc(null);
    hub.submissionBlobUrl(submissionId).then(setSrc).catch(() => setSrc(null));
  }, [submissionId]);
  if (!src) return null;
  return (
    <button type="button" onClick={() => setZoom(!zoom)} title={zoom ? 'Thu nhỏ' : 'Phóng to'} className="block">
      <img data-testid="grader-photo" src={src} alt="Ảnh bài trong vở" className={`rounded-lg border border-rule object-contain ${zoom ? 'max-h-[80vh] w-full' : 'max-h-72'}`} />
    </button>
  );
}

/** Trạng thái một ô (học sinh × câu) để giáo viên biết còn bài nào cần chụp / duyệt. */
export function cellState(row: GridRow | undefined): 'none' | 'grading' | 'pending' | 'done' {
  if (!row) return 'none';
  if (row.status === 'pending_teacher') return row.confirmed?.length && !row.grade ? 'grading' : 'pending';
  return 'done';
}
const CELL: Record<ReturnType<typeof cellState>, {cls: string; text: string}> = {
  none: {cls: 'bg-stone-100 text-stone-500', text: 'chưa có'},
  grading: {cls: 'bg-violet-100 text-violet-800', text: 'AI đang chấm'},
  pending: {cls: 'bg-amber-100 text-amber-800', text: 'chờ duyệt'},
  done: {cls: 'bg-emerald-100 text-emerald-800', text: 'đã duyệt'},
};

/**
 * Chấm bài trong vở: chọn câu → chọn học sinh → chụp ảnh vở (camera sau của điện thoại/máy tính bảng) → máy đọc chữ (OCR) →
 * AI chấm từng bước, chỉ ra lỗi gốc → giáo viên sửa dòng đọc sai nếu cần, chọn điểm, duyệt và sang bạn kế tiếp.
 */
export function NotebookGrader({runId, assignmentId}: {runId: string; assignmentId: string}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [metrics, setMetrics] = useState<RunMetrics | null>(null);
  const [rows, setRows] = useState<GridRow[]>([]);
  const [qid, setQid] = useState('');
  const [sid, setSid] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadRows = useCallback(async () => {
    try {
      setRows(await hub.runSubmissions(runId));
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tải được bài nộp.');
    }
  }, [runId]);

  useEffect(() => {
    let alive = true;
    setError(null);
    Promise.all([hub.resource(assignmentId), hub.runMetrics(runId)])
      .then(([res, m]) => {
        if (!alive) return;
        const qs = (res.body?.questions ?? []).filter((q) => q.type !== 'choice');
        setQuestions(qs);
        setMetrics(m);
        setQid((cur) => cur || qs[0]?.id || '');
        setSid((cur) => cur || m.students[0]?.studentId || '');
      })
      .catch((e) => alive && setError(e instanceof HubError ? e.message : 'Không tải được bài tập.'));
    void loadRows();
    const stop = hub.streamTeacher((e) => {
      if (e.type === 'submission_update' && e.runId === runId) void loadRows();
    });
    return () => {
      alive = false;
      stop();
    };
  }, [runId, assignmentId, loadRows]);

  const byCell = useMemo(() => new Map(rows.map((r) => [`${r.studentId}:${r.questionId}`, r])), [rows]);
  const row = byCell.get(`${sid}:${qid}`);
  const state = cellState(row);
  const lines = useMemo(() => row?.confirmed ?? (row?.answer ? [row.answer] : []), [row]);
  const linesKey = lines.join('\n');
  const openedAt = React.useRef(Date.now());
  useEffect(() => {
    openedAt.current = Date.now();
  }, [sid, qid]);
  // chỉ nạp lại ô sửa khi nội dung máy chủ đổi (không xóa chữ giáo viên đang gõ mỗi lần danh sách tải lại)
  useEffect(() => setDraft(linesKey), [linesKey, row?.submissionId]);

  // luồng sự kiện có thể rớt: khi AI còn đang chấm thì hỏi lại định kì
  useEffect(() => {
    if (state !== 'grading') return;
    const t = setInterval(() => void loadRows(), 4000);
    return () => clearInterval(t);
  }, [state, loadRows]);

  const students = metrics?.students ?? [];
  const question = questions.find((q) => q.id === qid);
  const suggested = suggestScore(row?.grade);
  const nextStudent = () => {
    const i = students.findIndex((s) => s.studentId === sid);
    const after = [...students.slice(i + 1), ...students.slice(0, i + 1)];
    const todo = after.find((s) => cellState(byCell.get(`${s.studentId}:${qid}`)) !== 'done' && s.studentId !== sid);
    if (todo) setSid(todo.studentId);
  };

  const act = async (label: string, fn: () => Promise<unknown>, after?: () => void) => {
    setBusy(label);
    setError(null);
    setInfo(null);
    try {
      await fn();
      await loadRows();
      after?.();
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Thao tác chưa thành công.');
    } finally {
      setBusy(null);
    }
  };

  const onPhoto = (f: File | undefined) => {
    if (!f || !sid || !qid) return;
    void act('photo', async () => {
      const r = await hub.teacherPhoto(runId, sid, qid, f);
      setInfo(r.aiDisabled ? 'Lớp này chưa cho phép AI đọc bài làm (trang Quyền riêng tư): ảnh chỉ lưu trên máy chủ. Gõ các dòng bài làm nếu muốn máy kiểm, hoặc chấm thẳng bằng điểm.' : r.ocr ? `Đã đọc ${r.lines.length} dòng từ ảnh. AI đang chấm từng bước…` : 'Máy chưa đọc được chữ trong ảnh (hoặc chưa có AI). Gõ các dòng bài làm bên dưới rồi bấm "Chấm lại", hoặc chấm thẳng bằng điểm.');
    });
    if (fileRef.current) fileRef.current.value = '';
  };
  const draftLines = draft.split('\n').map((l) => l.trim()).filter(Boolean);

  if (error && !metrics) return <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>;
  if (!metrics) return <p className="text-sm text-stone-500">Đang tải…</p>;
  if (!questions.length) return <p data-testid="grader-no-essay" className="text-sm text-stone-500">Bài này chỉ có câu trắc nghiệm: máy đã tự chấm, không cần chụp vở.</p>;

  return (
    <div data-testid="notebook-grader" className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Câu cần chấm">
        {questions.map((q) => (
          <button key={q.id} role="tab" aria-selected={q.id === qid} data-testid="grader-question" onClick={() => setQid(q.id)} className="rounded-lg border border-rule bg-white px-2.5 py-1 text-xs aria-selected:border-brand-500 aria-selected:bg-brand-50 aria-selected:font-semibold">
            {q.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-[15rem_1fr]">
        <ul data-testid="grader-students" className="flex max-h-[70vh] flex-col gap-1 overflow-y-auto rounded-2xl border border-rule bg-white p-2 shadow-card">
          {students.map((s) => {
            const c = CELL[cellState(byCell.get(`${s.studentId}:${qid}`))];
            const r = byCell.get(`${s.studentId}:${qid}`);
            return (
              <li key={s.studentId}>
                <button data-testid="grader-student" aria-pressed={s.studentId === sid} onClick={() => setSid(s.studentId)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-stone-50 aria-[pressed=true]:bg-brand-50">
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${c.cls}`}>{r?.status === 'teacher_confirmed' || r?.status === 'graded' ? `${(r.score ?? 0) * 100}%` : c.text}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <section className="flex flex-col gap-3 rounded-2xl border border-rule bg-white p-4 shadow-card">
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-stone-500">{question?.label} · {students.find((s) => s.studentId === sid)?.name}</div>
              <p className="text-sm text-stone-900"><MathText text={question?.text ?? ''} /></p>
              {question?.answer && <p className="text-xs text-stone-500">Đáp án: <span className="font-mono">{question.answer}</span></p>}
            </div>
            <label className={`flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
              <Camera className="h-4 w-4" /> {busy === 'photo' ? 'Đang đọc ảnh…' : row ? 'Chụp lại' : 'Chụp vở'}
              <input ref={fileRef} data-testid="grader-file" type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
          </div>
          {info && <p role="status" className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs text-brand-800">{info}</p>}
          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">{error}</p>}
          {!row && <p className="text-sm text-stone-500">Chưa có bài. Chụp trang vở có lời giải câu này (rõ, đủ sáng, chụp thẳng).</p>}
          {row && (
            <div className="grid gap-3 xl:grid-cols-2">
              <div className="flex flex-col gap-2">
                {row.hasPhoto && <Photo submissionId={row.submissionId} />}
                <label className="text-xs font-semibold text-stone-700">
                  Các dòng máy đọc được (sửa nếu đọc sai, mỗi dòng một bước)
                  <textarea data-testid="grader-lines" value={draft} onChange={(e) => setDraft(e.target.value)} rows={Math.min(10, Math.max(3, draftLines.length + 1))} className="mt-1 w-full rounded-lg border border-[#DCD9D0] px-2 py-1.5 font-mono text-xs font-normal" />
                </label>
                <button data-testid="grader-regrade" disabled={!!busy || !draftLines.length} onClick={() => void act('regrade', () => hub.regrade(row.submissionId, draftLines))} className="flex items-center justify-center gap-1.5 self-start rounded-lg border border-violet-300 px-3 py-1.5 text-xs font-semibold text-violet-800 hover:bg-violet-50 disabled:opacity-40">
                  {busy === 'regrade' ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Chấm lại từng bước
                </button>
              </div>
              <div className="flex flex-col gap-2">
                <StepGradeView grade={row.grade} lines={lines} pending={state === 'grading'} />
                {question?.rubric?.length ? (
                  <RubricCheck rubric={question.rubric} grade={row.grade} busy={!!busy} onReview={(score) => void act('review', async () => (await hub.reviewLines(row.submissionId, score, draftLines.join('\n') !== linesKey ? draftLines : undefined), track('grade_one', Date.now() - openedAt.current, true, {rubric: true})), nextStudent)} />
                ) : null}
                <div className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-rule pt-2">
                  <span className="text-xs text-stone-600">Điểm:</span>
                  {SCORES.map(([v, label]) => (
                    <button key={v} data-testid={`grader-score-${v}`} disabled={!!busy}
                      onClick={() => void act('review', async () => (await hub.reviewLines(row.submissionId, v, draftLines.join('\n') !== linesKey ? draftLines : undefined), track('grade_one', Date.now() - openedAt.current, true, {edited: draftLines.join('\n') !== linesKey, ai: suggested === v})), nextStudent)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold disabled:opacity-40 ${row.status !== 'pending_teacher' && row.score === v ? 'border-emerald-600 bg-emerald-600 text-white' : suggested === v ? 'border-violet-500 bg-violet-50 text-violet-900' : 'border-rule bg-white text-stone-700 hover:bg-stone-50'}`}
                      title={suggested === v ? 'AI gợi ý mức này' : undefined}>
                      {label}
                    </button>
                  ))}
                  {suggested !== null && <span className="text-[11px] text-violet-700">AI gợi ý: {suggested * 100}%</span>}
                  <button onClick={nextStudent} className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-stone-600 hover:bg-stone-100">
                    Bạn tiếp <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-stone-500">Bấm một mức điểm là duyệt bài (ghi vào kết quả học của học sinh) và chuyển sang bạn chưa duyệt kế tiếp.</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
