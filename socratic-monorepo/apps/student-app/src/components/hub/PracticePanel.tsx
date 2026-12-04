'use client';

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowRight, BookOpen, CheckCircle2, RotateCcw, Target, X} from 'lucide-react';
import type {PracticeItem, PracticeOverview} from '@socratic/types/src/practice';
import {HubApiError, hubApi} from '../../utils/hubApi';
import {QText} from './QText';

const LETTER = 'ABCDEF';
const errText = (e: unknown, fallback: string) => (e instanceof HubApiError ? e.message : fallback);

/** Đáp án viết cho học sinh đọc: "B. 2 m/s", "a) Đúng, b) Sai…", hay đáp số. */
export function keyText(item: PracticeItem): string {
  if (item.key === undefined) return '';
  if (item.type === 'choice') {
    const k = Number(item.key);
    return `${LETTER[k] ?? '?'}. ${item.options?.[k] ?? ''}`;
  }
  if (item.type === 'truefalse') return item.key.split('').map((c, i) => `${'abcdef'[i]}) ${c === '1' ? 'Đúng' : 'Sai'}`).join(', ');
  return item.key;
}

const firstTry = (x: PracticeItem) => x.done && x.attempts === 1 && (x.score ?? 0) >= 1;

/** Một lượt luyện: từng câu một, chấm ngay, đáp án hiện khi đúng hoặc hết lượt, tổng kết cuối lượt. */
function PracticeRunner({title, items: initial, onExit}: {title: string; items: PracticeItem[]; onExit: () => void}) {
  const [items, setItems] = useState(initial);
  const [i, setI] = useState(() => Math.max(0, initial.findIndex((x) => !x.done)));
  const [text, setText] = useState('');
  const [tf, setTf] = useState<Record<number, '1' | '0'>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wrongOnce, setWrongOnce] = useState(false);
  const item = items[i];
  const finished = items.every((x) => x.done);

  useEffect(() => {
    setText('');
    setTf({});
    setError(null);
    setWrongOnce(false);
  }, [i]);

  const submit = async (body: {choice?: number; text?: string}) => {
    if (!item || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await hubApi.practiceAnswer(item.itemId, body);
      setItems((xs) => xs.map((x) => (x.itemId === r.itemId ? r : x)));
      setWrongOnce(!r.correct && !r.done);
    } catch (e) {
      setError(errText(e, 'Chưa gửi được, thử lại.'));
    } finally {
      setBusy(false);
    }
  };

  const options = item?.options || [];
  const tfValue = options.map((_, k) => tf[k] ?? '').join('');
  const right = items.filter(firstTry).length;
  const reviewLater = items.filter((x) => x.done && !firstTry(x)).length;

  return (
    <section data-testid="practice-runner" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button aria-label="Thoát luyện tập" onClick={onExit} className="rounded-lg border border-rule bg-white p-1.5 text-stone-600"><X className="h-4 w-4" /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{title}</p>
          <p data-testid="practice-progress" className="text-xs text-mute">Câu {i + 1}/{items.length}</p>
        </div>
        <ol aria-label="Tiến độ" className="flex gap-1">
          {items.map((x, k) => (
            <li key={x.itemId}>
              <button aria-label={`Câu ${k + 1}`} onClick={() => setI(k)}
                className={`block h-2.5 w-5 rounded-full ${k === i ? 'ring-2 ring-ink/30' : ''} ${!x.done ? 'bg-stone-200' : firstTry(x) ? 'bg-mastery' : (x.score ?? 0) >= 1 ? 'bg-hint' : 'bg-brand-400'}`} />
            </li>
          ))}
        </ol>
      </div>

      {item && (
        <div data-testid="practice-item" className={`rounded-xl border bg-white p-3 ${item.done && (item.score ?? 0) >= 1 ? 'border-mastery-bd' : 'border-rule'}`}>
          <div className="mb-1 flex flex-wrap gap-1.5 text-xs text-mute">
            {item.round > 0 && <span className="rounded bg-hint-bg px-1.5 text-hint-fg">Ôn lại</span>}
            {item.source === 'ai' && <span className="rounded bg-violet-50 px-1.5 text-violet-800">Câu AI soạn</span>}
            <span>{item.kcLabel}</span>
          </div>
          <p className="whitespace-pre-wrap text-base leading-relaxed text-stone-900"><QText text={item.text} /></p>
          {item.type === 'choice' && (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {options.map((o, k) => {
                const isKey = item.done && item.key === String(k);
                return (
                  <button key={k} disabled={busy || item.done} onClick={() => void submit({choice: k})}
                    className={`min-h-11 rounded-lg border px-3 py-2 text-left text-base disabled:cursor-default ${isKey ? 'border-mastery bg-mastery-bg text-mastery' : 'border-stone-300 hover:bg-stone-50'} ${item.done && !isKey ? 'opacity-60' : ''}`}>
                    {`${LETTER[k]}. `}<QText text={o} />
                  </button>
                );
              })}
            </div>
          )}
          {item.type === 'truefalse' && (
            <div className="mt-2 flex flex-col gap-1.5">
              {options.map((o, k) => (
                <div key={k} className="flex items-center gap-2 text-base">
                  <span className="min-w-0 flex-1">{`${'abcdef'[k]}) `}<QText text={o} /></span>
                  {(['1', '0'] as const).map((v) => (
                    <button key={v} data-testid={`ptf-${k}-${v === '1' ? 'd' : 's'}`} aria-pressed={tf[k] === v} disabled={busy || item.done} onClick={() => setTf((x) => ({...x, [k]: v}))}
                      className="h-11 w-14 shrink-0 rounded-lg border border-stone-300 font-semibold aria-[pressed=true]:border-ink aria-[pressed=true]:bg-ink aria-[pressed=true]:text-white disabled:opacity-60">{v === '1' ? 'Đúng' : 'Sai'}</button>
                  ))}
                </div>
              ))}
              {!item.done && (
                <button data-testid="ptf-submit" disabled={busy || tfValue.length !== options.length} onClick={() => void submit({text: tfValue})}
                  className="self-start rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Gửi</button>
              )}
            </div>
          )}
          {item.type === 'short' && !item.done && (
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void submit({text: text.trim()}); }}>
              <input data-testid="pshort-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send"
                placeholder="Đáp số, ví dụ 19,6" className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-base" />
              <button data-testid="pshort-submit" type="submit" disabled={busy || !text.trim()} className="rounded-lg bg-ink px-4 text-sm font-semibold text-white disabled:opacity-50">Gửi</button>
            </form>
          )}
          <div className="mt-2 text-sm" data-testid="practice-feedback">
            {error ? <p role="alert" className="text-brand-700">{error}</p>
              : item.done ? (
                (item.score ?? 0) >= 1 ? (
                  <p className="flex items-center gap-1 font-semibold text-mastery"><CheckCircle2 className="h-4 w-4" /> {firstTry(item) ? 'Đúng ngay lần đầu!' : 'Đúng rồi!'}</p>
                ) : (
                  <div className="rounded-lg bg-sunk px-2.5 py-1.5 text-stone-800">
                    <p>Đáp án: <b>{keyText(item)}</b></p>
                    {item.reviewInDays ? <p className="text-mute">Câu này sẽ được nhắc ôn lại sau {item.reviewInDays} ngày.</p> : null}
                  </div>
                )
              ) : wrongOnce ? <p className="text-brand-700">Chưa đúng. Em còn {item.attemptsLeft} lần — đọc lại đề, thử cách khác.</p>
              : <p className="text-mute">Được trả lời {item.attemptsLeft} lần.</p>}
          </div>
        </div>
      )}

      {item?.done && i < items.length - 1 && (
        <button data-testid="practice-next" onClick={() => setI(i + 1)} className="flex items-center justify-center gap-1.5 self-end rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white">
          Câu tiếp <ArrowRight className="h-4 w-4" />
        </button>
      )}
      {finished && (
        <div data-testid="practice-summary" className="rounded-xl border border-mastery-bd bg-mastery-bg p-3 text-sm text-stone-800">
          <p className="font-semibold">Xong lượt luyện: đúng ngay lần đầu {right}/{items.length} câu.</p>
          {reviewLater > 0 && <p>{reviewLater} câu em làm chưa ngay sẽ được nhắc ôn lại để nhớ lâu.</p>}
          <button onClick={onExit} className="mt-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white">Xong</button>
        </div>
      )}
    </section>
  );
}

/**
 * Tab "Luyện tập" của Lớp của em: câu cần ôn hôm nay, phần em nắm chưa chắc (từ bài thầy cô giao), luyện theo bài của kho.
 * Câu luyện không tính điểm; lần trả lời đầu là bằng chứng học tập giúp thầy cô thấy em tiến bộ.
 */
export function PracticePanel({autoKc, onDue}: {autoKc?: string | null; onDue?: (n: number) => void}) {
  const [ov, setOv] = useState<PracticeOverview | null>(null);
  const [run, setRun] = useState<{title: string; items: PracticeItem[]} | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [lesson, setLesson] = useState('');
  const auto = useRef(false);

  const load = useCallback(() => {
    hubApi.practice().then((o) => {
      setOv(o);
      onDue?.(o.due);
    }).catch((e) => setError(errText(e, 'Không tải được phần luyện tập.')));
  }, [onDue]);
  useEffect(() => load(), [load]);

  const start = useCallback(async (body: {kcId?: string; lessonId?: string}) => {
    setBusy(true);
    setNote(null);
    setError(null);
    try {
      const s = await hubApi.practiceStart({...body, count: 5});
      if (!s.questions.length) setNote(s.note ?? 'Chưa có câu luyện cho phần này.');
      else setRun({title: s.kcLabel, items: s.questions});
    } catch (e) {
      setError(errText(e, 'Chưa mở được lượt luyện.'));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (autoKc && ov && !auto.current) {
      auto.current = true;
      void start({kcId: autoKc});
    }
  }, [autoKc, ov, start]);

  const review = async () => {
    setBusy(true);
    try {
      const r = await hubApi.practiceReview();
      if (r.questions.length) setRun({title: 'Ôn lại câu đã sai', items: r.questions});
      else load();
    } catch (e) {
      setError(errText(e, 'Chưa mở được phần ôn.'));
    } finally {
      setBusy(false);
    }
  };

  if (run) return <PracticeRunner title={run.title} items={run.items} onExit={() => { setRun(null); load(); }} />;
  if (!ov) return <p className="text-sm text-stone-500">{error ?? 'Đang tải…'}</p>;
  const chapters = Array.from(new Set(ov.lessons.map((l) => l.chapter)));
  return (
    <div data-testid="practice-panel" className="flex flex-col gap-3">
      {error && <p role="alert" className="text-sm text-brand-700">{error}</p>}
      {ov.due > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hint-bd bg-hint-bg p-3 text-sm">
          <RotateCcw className="h-4 w-4 text-hint-fg" />
          <span className="min-w-0 flex-1">Hôm nay có <b>{ov.due} câu</b> cần ôn lại{ov.dueKcs.length ? ` (${ov.dueKcs.join(', ')})` : ''}.</span>
          <button data-testid="practice-review" disabled={busy} onClick={() => void review()} className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-white disabled:opacity-50">Ôn ngay</button>
        </div>
      )}
      {ov.current.length > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-rule bg-white p-3 text-sm">
          <span className="flex-1">Em còn {ov.current.length} câu đang luyện dở.</span>
          <button data-testid="practice-resume" onClick={() => setRun({title: 'Làm tiếp', items: ov.current})} className="rounded-lg border border-ink px-3 py-1.5 font-semibold">Làm tiếp</button>
        </div>
      )}
      {(ov.classFocus?.length ?? 0) > 0 && (
        <section data-testid="practice-focus" className="flex flex-col gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-mute"><BookOpen className="h-4 w-4" /> Theo tiết vừa học</h2>
          {ov.classFocus!.map((f) => (
            <div key={f.kcId} data-testid="practice-focus-item" className="flex items-center gap-3 rounded-xl border border-rule bg-white p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{f.label}</p>
                <p className="mt-0.5 text-xs text-mute">
                  Tiết “{f.periodTitle}” · {new Date(f.at * 1000).toLocaleDateString('vi-VN', {day: '2-digit', month: '2-digit'})}
                  {f.mastery !== null ? ` · em nắm khoảng ${Math.round(f.mastery * 100)}%` : ''}
                </p>
              </div>
              <button disabled={busy} onClick={() => void start({kcId: f.kcId})} className="shrink-0 rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Luyện 5 câu</button>
            </div>
          ))}
        </section>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-mute"><Target className="h-4 w-4" /> Phần em nắm chưa chắc</h2>
        {ov.weak.length === 0 ? (
          <p className="text-sm text-stone-600">Chưa đủ dữ liệu về phần em còn yếu. Làm bài thầy cô giao, hoặc chọn một bài bên dưới để luyện.</p>
        ) : ov.weak.map((w) => (
          <div key={w.kcId} data-testid="practice-weak" className="flex items-center gap-3 rounded-xl border border-rule bg-white p-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{w.label}</p>
              <div className="mt-1 flex items-center gap-2 text-xs text-mute">
                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-stone-200"><span className="block h-full rounded-full bg-hint" style={{width: `${Math.round(w.mastery * 100)}%`}} /></span>
                Nắm được khoảng {Math.round(w.mastery * 100)}%
              </div>
              {w.fresh === 0 && <p data-testid="practice-weak-held" className="mt-1 text-xs text-stone-600">Câu soạn sẵn của phần này đang nằm trong bài thầy cô giao: làm bài đó trước, hoặc nhờ AI soạn câu mới.</p>}
            </div>
            <button disabled={busy} onClick={() => void start({kcId: w.kcId})} className="shrink-0 rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{w.fresh === 0 ? 'Nhờ AI soạn câu' : 'Luyện 5 câu'}</button>
          </div>
        ))}
      </section>
      {ov.lessons.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">Luyện theo bài</h2>
          <div className="flex gap-2">
            <select data-testid="practice-lesson" aria-label="Chọn bài" value={lesson} onChange={(e) => setLesson(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2 py-2 text-sm">
              <option value="">Chọn bài…</option>
              {chapters.map((c) => (
                <optgroup key={c} label={c}>
                  {ov.lessons.filter((l) => l.chapter === c).map((l) => <option key={l.lessonId} value={l.lessonId}>{l.title}</option>)}
                </optgroup>
              ))}
            </select>
            <button data-testid="practice-lesson-start" disabled={busy || !lesson} onClick={() => void start({lessonId: lesson})} className="rounded-lg border border-ink px-3 text-sm font-semibold disabled:opacity-40">Luyện</button>
          </div>
        </section>
      )}
      {note && <p data-testid="practice-note" role="status" className="rounded-lg bg-sunk px-3 py-2 text-sm text-stone-700">{note}</p>}
      {ov.recent.length > 0 && (
        <section className="text-sm text-stone-600">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">Các lượt gần đây</h2>
          <ul className="mt-1 flex flex-col gap-0.5">
            {ov.recent.map((r) => <li key={r.sessionId}>{r.kcLabel}: đúng ngay {r.firstTry}/{r.total} câu</li>)}
          </ul>
        </section>
      )}
      <p className="text-xs text-mute">Luyện tập không tính vào điểm. Lần trả lời đầu tiên của mỗi câu giúp thầy cô biết em đã tiến bộ ở phần nào.</p>
    </div>
  );
}
