'use client';

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowLeft, Camera, CloudOff, FileText, ImagePlus, ShieldCheck} from 'lucide-react';
import type {MyAnswer, OcrResult, QuestionPublic, RunForStudent, RunReview, SubmissionResult} from '@socratic/types/src/assignments';
import {HubApiError, hubApi, loadStudent, requestId, type HubStudent} from '../../utils/hubApi';
import {addPending, clearDraft, isRetryable, loadDraft, pendingAnswers, removePending, saveDraft, type PendingAnswer} from '../../utils/outbox';
import {ASSESSMENT_LABEL, countdown, dueLabel} from '../../utils/hubFormat';
import {PageViewer} from './PageViewer';
import {QText} from './QText';
import {ReviewView} from './ReviewView';
import {LessonChat} from '../companion/LessonChat';

type Mine = MyAnswer;
type Body = {choice?: number; text?: string};
const errText = (e: unknown, fallback: string) => (e instanceof HubApiError ? e.message : fallback);
const LETTER = 'ABCDEF';

/** Dữ liệu của em được dùng thế nào: ngắn gọn, đúng với cách máy chủ làm (trang Quyền riêng tư của thầy cô). */
export function PrivacyNote() {
  return (
    <details data-testid="privacy-note" className="text-xs text-mute">
      <summary className="flex cursor-pointer items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Dữ liệu của em được dùng thế nào?</summary>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        <li>Ứng dụng lưu tên, lớp, câu trả lời, ảnh vở em nộp và điểm, để thầy cô chấm và em xem lại.</li>
        <li>AI chỉ đọc ảnh vở và tin nhắn gia sư của em khi nhà trường, phụ huynh đã đồng ý cho lớp em. Tên em không được gửi cho AI.</li>
        <li>Ảnh vở tự xóa sau một thời gian; điểm và lời giải được giữ lại.</li>
        <li>Muốn xem hoặc xóa dữ liệu của em: nhờ thầy cô chủ nhiệm hoặc thầy cô bộ môn.</li>
      </ul>
    </details>
  );
}

/** Nhập mã học sinh một lần, nhớ trên máy. */
export function LoginForm({onLogin}: {onLogin: (s: HubStudent) => void}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      onLogin(await hubApi.login(code.trim()));
    } catch (err) {
      setError(errText(err, 'Chưa đăng nhập được. Kiểm tra mạng rồi thử lại.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4">
      <label className="text-sm font-semibold text-stone-800" htmlFor="login-code">Mã học sinh</label>
      <input id="login-code" data-no-symbols data-testid="login-code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters"
        autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={12}
        className="rounded-lg border border-stone-300 px-3 py-2.5 font-mono text-lg uppercase tracking-widest placeholder:font-sans placeholder:text-base placeholder:normal-case placeholder:tracking-normal" placeholder="Mã thầy cô phát" />
      <p className="text-xs text-mute">Mã gồm 6 chữ và số, thầy cô phát cho từng em. Chưa có mã thì hỏi thầy cô.</p>
      {error && <p role="alert" className="text-sm text-brand-700">{error}</p>}
      <button data-testid="login-submit" type="submit" disabled={!code.trim() || busy} className="rounded-lg bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Đang vào…' : 'Vào lớp'}</button>
      <PrivacyNote />
    </form>
  );
}

export function StatusBadge({mine}: {mine?: {status: Mine['status'] | null; score: number | null; hidden?: boolean} | null}) {
  if (!mine?.status) return null;
  if (mine.hidden) return <span className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-700">Đã lưu</span>;
  if (mine.status === 'pending_teacher') return <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Chờ thầy cô chấm</span>;
  return mine.score === 1 ? <span className="rounded bg-mastery-bg px-1.5 py-0.5 text-xs text-mastery">Đúng</span>
    : mine.score === 0 ? <span className="rounded bg-brand-100 px-1.5 py-0.5 text-xs text-brand-800">Sai</span>
    : <span className="rounded bg-sky-100 px-1.5 py-0.5 text-xs text-sky-800">Đúng {Math.round((mine.score ?? 0) * 100)}%</span>;
}

/** Thay chữ máy chưa chắc: lấy lần xuất hiện gần vị trí x (0–1 theo dòng) nhất. */
function replaceNear(line: string, from: string, to: string, x?: number) {
  const hits: number[] = [];
  for (let k = line.indexOf(from); k >= 0; k = line.indexOf(from, k + 1)) hits.push(k);
  if (!hits.length) return line;
  const target = (x ?? 0) * line.length;
  const at = hits.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
  return line.slice(0, at) + to + line.slice(at + from.length);
}

/**
 * Màn xác nhận sau khi chụp vở: em sửa dòng máy đọc, chọn lại mọi chữ máy chưa chắc rồi mới nộp.
 * Máy không đọc được (lớp chưa bật AI đọc vở, hoặc ảnh mờ): em gõ lại các bước nếu muốn, hoặc chỉ nộp ảnh để thầy cô chấm.
 */
function ConfirmBox({ocr, onSubmit, onCancel}: {ocr: OcrResult; onSubmit: (b: {lines: string[]; resolved: number[]; photoOnly: boolean}) => void; onCancel: () => void}) {
  const [lines, setLines] = useState(() => ocr.lines.map((l) => l.latex ?? l.text ?? ''));
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [typed, setTyped] = useState('');
  if (!ocr.lines.length) {
    const own = typed.split('\n').map((l) => l.trim()).filter(Boolean);
    return (
      <div data-testid="confirm-box" className="mt-2 flex flex-col gap-2 rounded-lg border border-rule bg-sunk p-2">
        <p data-testid="ocr-empty" className="text-sm text-stone-700">
          {ocr.aiDisabled ? 'Lớp em chưa bật AI đọc vở, nên ảnh được gửi để thầy cô chấm.' : 'Máy chưa đọc được chữ trong ảnh.'}{' '}
          Em có thể gõ lại các bước (mỗi bước một dòng, dòng cuối là đáp số) để được chấm nhanh hơn, hoặc chỉ nộp ảnh.
        </p>
        <textarea data-testid="typed-lines" rows={4} value={typed} onChange={(e) => setTyped(e.target.value)} spellCheck={false}
          placeholder={'x + 3 = 5\nx = 2'} className="rounded border border-stone-300 bg-white px-2 py-1.5 font-mono text-sm" />
        <div className="flex flex-wrap gap-2">
          <button data-testid="confirm-submit" onClick={() => onSubmit({lines: own, resolved: [], photoOnly: own.length === 0})} className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white">
            {own.length ? 'Nộp ảnh và bài gõ' : 'Nộp ảnh'}
          </button>
          <button onClick={onCancel} className="ml-auto text-sm text-stone-600 underline">Chụp lại</button>
        </div>
      </div>
    );
  }
  const pick = (i: number, value: string) => {
    const u = ocr.uncertain[i];
    const current = picked[i] ?? u.token;
    setLines((ls) => ls.map((l, n) => (n === u.line ? replaceNear(l, current, value, u.x) : l)));
    setPicked((p) => ({...p, [i]: value}));
  };
  const resolved = Object.keys(picked).map(Number).sort((a, b) => a - b);
  const ready = resolved.length === ocr.uncertain.length;
  return (
    <div data-testid="confirm-box" className="mt-2 flex flex-col gap-2 rounded-lg border border-rule bg-sunk p-2">
      <p className="text-sm text-stone-700">Máy đọc vở của em như sau. Sửa nếu sai, chọn lại các chữ được tô vàng.</p>
      {lines.map((l, n) => (
        <input key={n} value={l} onChange={(e) => setLines((ls) => ls.map((x, k) => (k === n ? e.target.value : x)))} spellCheck={false}
          className="rounded border border-stone-300 bg-white px-2 py-1.5 font-mono text-sm" />
      ))}
      {ocr.uncertain.map((u, i) => (
        <div key={i} className="flex flex-wrap items-center gap-1 text-sm">
          <span className="text-stone-600">Dòng {u.line + 1}, chữ “{u.token}” là:</span>
          {[u.token, ...u.alternatives.filter((a) => a !== u.token)].map((v) => (
            <button key={v} type="button" onClick={() => pick(i, v)}
              className={`min-w-9 rounded px-2 py-1 font-mono ${picked[i] === v ? 'bg-ink text-white' : 'bg-amber-200 text-stone-900'}`}>{v}</button>
          ))}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button data-testid="confirm-submit" disabled={!ready} onClick={() => onSubmit({lines, resolved, photoOnly: false})} className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Nộp bài</button>
        <button onClick={() => onSubmit({lines: [], resolved: [], photoOnly: true})} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">Máy đọc sai nhiều — chỉ nộp ảnh</button>
        <button onClick={onCancel} className="ml-auto text-sm text-stone-600 underline">Chụp lại</button>
      </div>
    </div>
  );
}

/** Câu trả lời đang hiện: ý định chưa gửi (hàng chờ) đứng trước câu đã gửi gần nhất. */
const shownAnswer = (mine?: Mine, queued?: PendingAnswer): string | null =>
  queued ? (queued.choice !== undefined ? String(queued.choice) : queued.text ?? null) : mine?.answer ?? null;

function tfFrom(value: string | null): Record<number, '1' | '0'> {
  const out: Record<number, '1' | '0'> = {};
  (value || '').split('').forEach((c, i) => (c === '1' || c === '0') && (out[i] = c));
  return out;
}

function Feedback({run, q, mine, queued}: {run: RunForStudent; q: QuestionPublic; mine?: Mine; queued?: PendingAnswer}) {
  const limit = run.attemptLimits?.[q.type];
  if (queued) return <p data-testid="q-queued" className="text-sm text-amber-800">Chưa gửi được vì mất mạng — máy sẽ tự gửi lại khi có mạng.</p>;
  if (!mine) {
    return run.examMode || !limit ? null : <p className="text-xs text-mute">Em được trả lời câu này {limit} lần.</p>;
  }
  if (mine.hidden || run.examMode) return <p className="text-sm text-stone-600">Đã lưu câu trả lời. Em có thể đổi tới khi thầy cô thu bài.</p>;
  if (mine.status === 'pending_teacher' || mine.score === null) {
    return <p className="text-sm text-amber-800">{q.type === 'short' ? 'Máy chưa chắc cách em viết, thầy cô sẽ chấm câu này.' : 'Thầy cô sẽ chấm câu này.'}</p>;
  }
  if (mine.score >= 1) return <p className="text-sm font-semibold text-mastery">Chính xác!</p>;
  if (mine.attemptsLeft === 0) return <p className="text-sm text-stone-700">Đã hết lượt thử. Đáp án và lời giải hiện khi thầy cô thu bài.</p>;
  if (typeof mine.attemptsLeft === 'number') {
    return <p className="text-sm text-brand-700">{mine.score > 0 ? 'Đúng một phần.' : 'Chưa đúng.'} Em còn {mine.attemptsLeft} lần thử — đọc lại đề rồi làm lại{run.phase === 'homework' ? ', hoặc hỏi gia sư ở cuối trang' : ''}.</p>;
  }
  return null;
}

function QuestionCard({run, q, mine, queued, onSend, onPhotoResult, onAuthLost}: {
  run: RunForStudent; q: QuestionPublic; mine?: Mine; queued?: PendingAnswer;
  onSend: (q: QuestionPublic, body: Body) => Promise<'sent' | 'queued'>; onPhotoResult: (r: SubmissionResult, answer: string | null) => void; onAuthLost: () => void;
}) {
  const current = shownAnswer(mine, queued);
  const [text, setText] = useState(() => (q.type === 'short' ? loadDraft(run.runId, q.id) ?? current ?? '' : ''));
  const [tf, setTf] = useState<Record<number, '1' | '0'>>(() => (q.type === 'truefalse' ? tfFrom(loadDraft(run.runId, q.id) ?? current) : {}));
  const [ocr, setOcr] = useState<OcrResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locked = !run.examMode && mine?.attemptsLeft === 0;
  const verdict = mine && !mine.hidden && !queued && mine.score !== null ? (mine.score >= 1 ? 'ok' : 'bad') : null;

  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      if (e instanceof HubApiError && e.status === 401) return onAuthLost();
      setError(errText(e, 'Chưa gửi được, thử lại.'));
    } finally {
      setBusy(false);
    }
  };
  const answer = (body: Body) => act(async () => {
    await onSend(q, body);
  });
  const options = q.options || [];
  const tfValue = options.map((_, i) => tf[i] ?? '').join('');
  const chosen = current !== null && /^\d+$/.test(current) ? Number(current) : null;

  return (
    <div data-testid={`q-${q.id}`} className={`rounded-xl border bg-white p-3 ${verdict === 'ok' ? 'border-mastery-bd' : 'border-stone-200'}`}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-stone-900">{q.label}</span>
        {!queued && <StatusBadge mine={mine} />}
      </div>
      {q.text && <p className="mt-1 whitespace-pre-wrap text-base leading-relaxed text-stone-800"><QText text={q.text} /></p>}
      {q.type === 'choice' && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {options.map((o, i) => {
            const mineHere = chosen === i;
            const tone = mineHere ? (verdict === 'ok' ? 'border-mastery bg-mastery-bg text-mastery' : verdict === 'bad' ? 'border-brand-300 bg-brand-50 text-brand-800' : 'border-ink bg-sunk') : 'border-stone-300 hover:bg-stone-50';
            return (
              <button key={i} aria-pressed={mineHere} disabled={busy || locked} onClick={() => !mineHere && answer({choice: i})}
                className={`min-h-11 rounded-lg border px-3 py-2 text-left text-base disabled:cursor-not-allowed ${tone} ${locked && !mineHere ? 'opacity-50' : ''}`}>
                {`${LETTER[i]}. `}<QText text={o} />
              </button>
            );
          })}
        </div>
      )}
      {q.type === 'truefalse' && (
        <div data-testid="tf-box" className="mt-2 flex flex-col gap-1.5">
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2 text-base">
              <span className="min-w-0 flex-1 text-stone-800">{`${'abcdef'[i]}) `}<QText text={o} /></span>
              {(['1', '0'] as const).map((v) => (
                <button key={v} data-testid={`tf-${i}-${v === '1' ? 'd' : 's'}`} aria-pressed={tf[i] === v} disabled={busy || locked}
                  onClick={() => setTf((x) => {
                    const next = {...x, [i]: v};
                    saveDraft(run.runId, q.id, options.map((_, k) => next[k] ?? '-').join(''));
                    return next;
                  })}
                  className="h-11 w-14 shrink-0 rounded-lg border border-stone-300 font-semibold aria-[pressed=true]:border-ink aria-[pressed=true]:bg-ink aria-[pressed=true]:text-white disabled:opacity-60">{v === '1' ? 'Đúng' : 'Sai'}</button>
              ))}
            </div>
          ))}
          {!locked && (
            <button data-testid="tf-submit" disabled={busy || tfValue.length !== options.length || tfValue === current}
              onClick={() => answer({text: tfValue})}
              className="self-start rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{mine ? 'Gửi lại' : 'Gửi'}</button>
          )}
        </div>
      )}
      {q.type === 'short' && (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim() && text.trim() !== current) void answer({text: text.trim()}); }}>
          <input data-testid="short-input" value={text} disabled={locked} maxLength={200} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send"
            onChange={(e) => { setText(e.target.value); saveDraft(run.runId, q.id, e.target.value); }}
            className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-base disabled:bg-stone-50" placeholder="Đáp số, ví dụ 19,6" />
          <button data-testid="short-submit" type="submit" disabled={busy || locked || !text.trim() || text.trim() === current} className="rounded-lg bg-ink px-4 text-sm font-semibold text-white disabled:opacity-50">Gửi</button>
        </form>
      )}
      {(q.type === 'essay' || q.type === 'open') && !ocr && (
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-stone-800 px-3 py-2 text-sm font-semibold text-white">
            <Camera className="h-4 w-4" /> {busy ? 'Đang gửi ảnh…' : mine ? 'Chụp lại bài mới' : 'Chụp vở'}
            <input data-testid="photo-input" type="file" accept="image/*" capture="environment" className="hidden" disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void act(async () => setOcr(await hubApi.uploadPhoto(run.runId, q.id, run.version, f)));
              }} />
          </label>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700">
            <ImagePlus className="h-4 w-4" /> Chọn ảnh có sẵn
            <input data-testid="photo-pick" type="file" accept="image/*" className="hidden" disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void act(async () => setOcr(await hubApi.uploadPhoto(run.runId, q.id, run.version, f)));
              }} />
          </label>
        </div>
      )}
      {ocr && (
        <ConfirmBox ocr={ocr} onCancel={() => setOcr(null)} onSubmit={(body) => void act(async () => {
          const r = await hubApi.confirm(run.runId, ocr.photoId, body);
          onPhotoResult(r, body.lines.length ? body.lines[body.lines.length - 1] : null);
          setOcr(null);
        })} />
      )}
      <div className="mt-1.5">
        {error ? <p role="alert" className="text-sm text-brand-700">{error}</p> : <Feedback run={run} q={q} mine={mine} queued={queued} />}
      </div>
    </div>
  );
}

/** Trang làm bài khi quét QR trên bảng: `/a/<mã>`. Đã hết hạn thì mở trang xem lại bài. */
export function AssignmentPage({code}: {code: string}) {
  const [student, setStudent] = useState<HubStudent | null>(null);
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState<RunForStudent | null>(null);
  const [review, setReview] = useState<RunReview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [queue, setQueue] = useState<PendingAnswer[]>([]);
  const [online, setOnline] = useState(true);
  const [showPages, setShowPages] = useState<boolean | null>(null);
  const [tutor, setTutor] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const runRef = useRef<RunForStudent | null>(null);
  runRef.current = run;
  const flushing = useRef(false);

  useEffect(() => {
    setStudent(loadStudent());
    setReady(true);
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const authLost = useCallback(() => {
    setRun(null);
    setReview(null);
    setStudent(null);
  }, []);

  const load = useCallback(() => {
    hubApi.byCode(code).then((r) => {
      setRun(r);
      setReview(null);
    }).catch((e) => {
      if (e instanceof HubApiError && e.status === 401) return setStudent(null);
      if (e instanceof HubApiError && e.status === 410) { // đã hết hạn nhận bài: xem lại bài, đáp án, lời chấm
        return hubApi.review(code).then(setReview).catch((e2) => setError(errText(e2, 'Không mở được bài.')));
      }
      setError(errText(e, 'Không mở được bài. Kiểm tra mạng rồi tải lại trang.'));
    });
  }, [code]);

  useEffect(() => {
    if (student) load();
  }, [student, load]);

  const apply = useCallback((qid: string, r: SubmissionResult, answer: string | null) => {
    setRun((cur) => cur && {...cur, mine: {...cur.mine, [qid]: {status: r.status, score: r.score, attempt: r.attempt, answer,
      attemptsLeft: r.attemptsLeft ?? null, ...(r.hidden ? {hidden: true} : {})}}});
  }, []);

  const refreshQueue = useCallback(() => setQueue(runRef.current ? pendingAnswers(runRef.current.runId) : []), []);

  /** Gửi lại các câu trong hàng chờ, theo thứ tự, với requestId cũ (máy chủ không ghi trùng). */
  const flush = useCallback(async () => {
    const cur = runRef.current;
    if (!cur || flushing.current) return;
    flushing.current = true;
    try {
      for (const p of pendingAnswers(cur.runId)) {
        const body: Body = p.choice !== undefined ? {choice: p.choice} : {text: p.text};
        try {
          const r = await hubApi.answer(p.runId, {questionId: p.questionId, version: p.version, requestId: p.requestId, ...body});
          removePending(p.requestId);
          apply(p.questionId, r, p.choice !== undefined ? String(p.choice) : p.text ?? null);
          clearDraft(p.runId, p.questionId);
          setOnline(true);
        } catch (e) {
          if (isRetryable(e)) {
            setOnline(false);
            break;
          }
          removePending(p.requestId);
          if (e instanceof HubApiError && e.status === 401) {
            authLost();
            break;
          }
          setNotice(`${p.questionId}: ${errText(e, 'Một câu trả lời không gửi được.')}`);
        }
      }
    } finally {
      flushing.current = false;
      refreshQueue();
    }
  }, [apply, authLost, refreshQueue]);

  useEffect(() => {
    if (!run?.runId) return;
    refreshQueue();
    void flush();
  }, [run?.runId, flush, refreshQueue]);

  useEffect(() => {
    const on = () => {
      setOnline(true);
      void flush();
    };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, [flush]);

  useEffect(() => {
    if (!queue.length) return;
    const t = setInterval(() => void flush(), 15_000);
    return () => clearInterval(t);
  }, [queue.length, flush]);

  const send = useCallback(async (q: QuestionPublic, body: Body): Promise<'sent' | 'queued'> => {
    const cur = runRef.current;
    if (!cur) throw new Error('no_run');
    const p: PendingAnswer = {runId: cur.runId, questionId: q.id, version: cur.version, requestId: requestId(), ...body, at: Date.now()};
    addPending(p);
    refreshQueue();
    try {
      const r = await hubApi.answer(cur.runId, {questionId: q.id, version: cur.version, requestId: p.requestId, ...body});
      removePending(p.requestId);
      refreshQueue();
      apply(q.id, r, body.choice !== undefined ? String(body.choice) : body.text ?? null);
      clearDraft(cur.runId, q.id);
      setOnline(true);
      return 'sent';
    } catch (e) {
      if (isRetryable(e)) {
        setOnline(false);
        return 'queued';
      }
      removePending(p.requestId);
      refreshQueue();
      throw e;
    }
  }, [apply, refreshQueue]);

  if (!ready) return null;
  const back = (
    <a href="/?tab=MY_CLASS" className="flex items-center gap-1 self-start py-1 text-sm text-stone-600"><ArrowLeft className="h-4 w-4" /> Lớp của em</a>
  );
  if (!student) return <main className="flex flex-col gap-3 p-4">{back}<LoginForm onLogin={(s) => { setError(null); setStudent(s); }} /></main>;
  if (review) return <main className="mx-auto flex max-w-2xl flex-col gap-3 p-3">{back}<h1 className="text-lg font-bold text-stone-900">{review.title}</h1><ReviewView review={review} student={student} /></main>;
  if (error) return <main className="flex flex-col items-center gap-3 p-4 text-center">{back}<p className="text-sm text-brand-700">{error}</p></main>;
  if (!run) return <main className="p-4 text-center text-sm text-stone-500">Đang mở bài…</main>;

  const questions = run.body.questions;
  const answered = questions.filter((q) => run.mine[q.id] || queue.some((p) => p.questionId === q.id)).length;
  // đề chỉ có "Câu 1", "Câu 2"… (tệp PDF tải lên): trang đề là nội dung chính, mở sẵn; đề có chữ đầy đủ thì gập lại cho gọn
  const pagesNeeded = questions.some((q) => q.text.replace(/^\s*Câu\s*\d+\s*[.:]?/i, '').trim().length < 15);
  const pagesOpen = showPages ?? pagesNeeded;
  const due = run.phase === 'homework' && run.dueAt ? countdown(run.dueAt, now) : null;
  const tag = ASSESSMENT_LABEL[run.assessment ?? 'tx'] || (run.examMode ? 'Đề kiểm tra' : '');
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-3 pb-24">
      <header className="flex flex-col gap-1">
        {back}
        {tag && <span className="self-start rounded bg-ink px-2 py-0.5 text-xs font-semibold text-white">{tag}</span>}
        <h1 className="text-lg font-bold text-stone-900">{run.title}</h1>
        <p className="text-sm text-stone-600">{student.student.name} · {student.student.className}</p>
        {run.phase === 'in_class' && <p className="text-sm text-stone-600">Đang làm trên lớp.</p>}
        {due && run.dueAt && (
          <p data-testid="due-line" className={`text-sm ${due.urgent ? 'font-semibold text-brand-700' : 'text-stone-600'}`}>Hạn nộp {dueLabel(run.dueAt, now)} · {due.text}</p>
        )}
        <p data-testid="mode-note" className="rounded-lg bg-sunk px-2.5 py-1.5 text-sm text-stone-700">
          {run.examMode ? 'Đề kiểm tra: kết quả hiện sau khi thầy cô thu bài. Em được đổi câu trả lời tới lúc đó.'
            : 'Phiếu bài tập: biết đúng sai ngay sau khi gửi. Trắc nghiệm và Đúng/Sai được trả lời 2 lần, đáp số 3 lần.'}
        </p>
        <div className="mt-1 flex items-center gap-2 text-sm text-stone-700">
          <span data-testid="progress">Đã làm {answered}/{questions.length} câu</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200"><span className="block h-full rounded-full bg-mastery transition-all" style={{width: `${questions.length ? (answered / questions.length) * 100 : 0}%`}} /></span>
        </div>
      </header>
      {(!online || queue.length > 0) && (
        <div data-testid="offline-banner" role="status" className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <CloudOff className="h-4 w-4 shrink-0" />
          {queue.length ? `${queue.length} câu trả lời chưa gửi được. Máy sẽ tự gửi lại khi có mạng, em cứ làm tiếp.` : 'Mất kết nối. Câu trả lời sẽ được giữ trên máy và gửi khi có mạng.'}
        </div>
      )}
      {notice && <p role="alert" className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{notice}</p>}
      {run.pages.length > 0 && (
        pagesOpen ? (
          <div className="flex flex-col gap-1">
            {!pagesNeeded && <button onClick={() => setShowPages(false)} className="self-start text-sm text-stone-600 underline">Ẩn đề gốc</button>}
            <PageViewer assignmentId={run.id} pages={run.pages} />
          </div>
        ) : (
          <button data-testid="show-pages" onClick={() => setShowPages(true)} className="flex items-center gap-1.5 self-start rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700">
            <FileText className="h-4 w-4" /> Xem đề gốc ({run.pages.length} trang)
          </button>
        )
      )}
      {questions.map((q) => (
        <QuestionCard key={q.id} run={run} q={q} mine={run.mine[q.id]} queued={queue.find((p) => p.questionId === q.id)}
          onSend={send} onPhotoResult={(r, answer) => apply(q.id, r, answer)} onAuthLost={authLost} />
      ))}
      {run.phase === 'homework' && !run.examMode && (
        tutor ? (
          <div data-testid="hw-tutor" className="flex flex-col gap-2 rounded-xl border border-mastery-bd bg-white p-3">
            <button onClick={() => setTutor(false)} className="self-start text-sm text-stone-600">← Đóng gia sư</button>
            <LessonChat source={{studentId: student.student.id, token: student.token, runId: run.runId}} />
          </div>
        ) : (
          <button data-testid="hw-tutor-open" onClick={() => setTutor(true)} className="rounded-xl border border-mastery-bd bg-mastery-bg px-3 py-2 text-left text-sm text-stone-800">
            <b>Bí ở câu nào?</b> Hỏi gia sư: gia sư gợi ý từng bước cho các câu em sai hoặc chưa làm, không cho đáp án.
          </button>
        )
      )}
      {answered === questions.length && questions.length > 0 && (
        <div data-testid="all-done" className="rounded-xl border border-mastery-bd bg-mastery-bg px-3 py-2 text-sm text-stone-800">
          Em đã làm đủ {questions.length} câu.{run.examMode ? ' Kết quả hiện sau khi thầy cô thu bài.' : ''} <a href="/?tab=MY_CLASS" className="font-semibold underline">Về Lớp của em</a>
        </div>
      )}
    </main>
  );
}
