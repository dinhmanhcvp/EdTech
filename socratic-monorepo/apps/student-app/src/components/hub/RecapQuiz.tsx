'use client';

import React, {useEffect, useRef, useState} from 'react';
import {ArrowRight, Volume2} from 'lucide-react';
import {speechText, type ClassQuizQuestion} from '@socratic/types';
import {apiBase, teacherAppUrl} from '../../utils/apiBase';
import {MathText} from '../ui/MathText';

/** Phần giúp khi chưa ra: gợi mở, các bước dẫn dắt, lý thuyết và công thức. Không phần nào có kết quả. */
type Help = Partial<Pick<ClassQuizQuestion, 'hint' | 'steps' | 'theory' | 'terms'>>;
/** Đề công khai: máy chủ không gửi đáp án và ý cốt lõi; phần giúp chỉ có sẵn ở câu tự nói */
export type PublicQuestion = Pick<ClassQuizQuestion, 'id' | 'kind' | 'q' | 'options' | 'sim'> & Help & {focusId?: string};
export interface PublicQuiz {
  minutes: number;
  questions: PublicQuestion[];
}
/** `key`, `whys` chỉ có khi em tự làm đúng */
interface Reply extends Help {
  right?: boolean;
  done: boolean;
  /** còn được thử mấy lần */
  left?: number;
  key?: string;
  /** câu đúng/sai: đúng được mấy ý (máy chủ không nói là ý nào) */
  matched?: number;
  whys?: string[];
}
interface Turn {
  tries: number[];
  reply?: Reply;
  text?: string;
  self?: number;
  /** số ý đúng ở lần xét đầu tiên của câu đúng/sai */
  first?: number;
}
const LETTER = 'ABCDE';
const LOWER = 'abcd';
const bit = (mask: number, k: number) => (mask >> k) & 1;
/** câu tự nói: em tự soi lời mình theo ba điều này, máy không đưa lời giải mẫu */
const CHECK = ['Em đã nói rõ cái gì thay đổi, và thay đổi thế nào chưa?', 'Em đã nói vì sao, dựa vào định luật hay tính chất nào chưa?', 'Lời của em có khớp với điều thấy trên mô hình, hay với một ví dụ thật không?'];
const SELF = ['Em chưa nói được', 'Em nói được một phần', 'Em nói đủ ý'];
const done = (t?: Turn) => !!t?.reply?.done;

const load = <T,>(k: string, or: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(k) ?? 'null') as T) ?? or;
  } catch {
    return or;
  }
};
const save = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* máy chặn lưu: vẫn làm bài được, chỉ là tải lại trang thì mất */
  }
};
/** mã ngẫu nhiên của máy này, không gắn với tên */
const deviceId = (): string => {
  const old = load('recap-sid', '');
  if (old) return old;
  const id = `s${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
  save('recap-sid', id);
  return id;
};
const plain = (s: string) => speechText(s.replace(/\$|\\(?:text|mathrm)\{([^}]*)\}/g, '$1').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 trên $2').replace(/\\sqrt\{([^}]*)\}/g, 'căn bậc hai của $1'));
const speak = (text: string) => {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(plain(text));
  u.lang = 'vi-VN';
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
};

const HEAR = 'flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-rule bg-white';
/** Gợi mở → từng bước nghĩ → lý thuyết, công thức. `theory`: mở sẵn phần lý thuyết (em đã thử lại mà chưa ra). */
function HelpBox({help, theory}: {help: Help; theory: boolean}) {
  const {hint, steps = [], theory: facts = [], terms = []} = help;
  const all = [hint, ...steps.map((s, k) => `Bước ${k + 1}. ${s}`), ...(facts.length ? ['Lý thuyết và công thức cần nhớ.', ...facts] : []), ...terms].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <p className="flex-1"><MathText text={hint ?? ''} /></p>
        <button type="button" onClick={() => speak(all)} aria-label="Đọc phần gợi ý thành tiếng" className={HEAR}><Volume2 className="h-4 w-4" /></button>
      </div>
      {steps.length > 0 && (
        <div data-testid="recap-steps">
          <p className="font-semibold">Nghĩ từng bước:</p>
          <ol className="list-decimal space-y-1 pl-5">{steps.map((s) => <li key={s}><MathText text={s} /></li>)}</ol>
        </div>
      )}
      {(facts.length > 0 || terms.length > 0) && (
        <details key={String(theory)} open={theory} data-testid="recap-theory" className="rounded-lg border border-rule bg-white px-3">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Lý thuyết và công thức cần nhớ</summary>
          <ul className="list-disc space-y-1 pb-3 pl-5">{facts.map((s) => <li key={s}><MathText text={s} /></li>)}</ul>
          {terms.length > 0 && (
            <>
              <p className="font-semibold">Từng đại lượng nghĩa là gì</p>
              <dl className="space-y-1.5 pb-3 pt-1">{terms.map((s) => {
                const at = s.indexOf(': ');
                return <div key={s}><dt className="font-medium"><MathText text={s.slice(0, at)} /></dt><dd className="text-stone-600"><MathText text={s.slice(at + 2)} /></dd></div>;
              })}</dl>
            </>
          )}
        </details>
      )}
    </div>
  );
}

/**
 * Bài kiểm tra cuối tiết: từng câu một, em dự đoán trước. Dự đoán xong được mở mô hình 2D để tự thử; sai thì nhận các bước dẫn dắt, rồi lý thuyết và công thức.
 * Không lúc nào hiện kết quả đúng: em nào tự làm ra thì được xác nhận, chưa ra thì ghi lại để hỏi thầy cô.
 */
export function RecapQuiz({code, quiz, onDoing}: {code: string; quiz: PublicQuiz; onDoing?: (doing: boolean) => void}) {
  const KEY = `recap-quiz-${code}`;
  const [turns, setTurns] = useState<Record<string, Turn>>({});
  const [i, setI] = useState(-1); // -1 = chưa bắt đầu
  const [pick, setPick] = useState<number | null>(null);
  const [marks, setMarks] = useState<(0 | 1 | undefined)[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const [trying, setTrying] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const old = load<Record<string, Turn>>(KEY, {});
    setTurns(old);
    if (Object.keys(old).length) {
      const at = quiz.questions.findIndex((q) => !done(old[q.id]));
      setI(at < 0 ? quiz.questions.length : at);
    }
  }, [KEY, quiz]);
  useEffect(() => {
    setPick(null);
    setMarks([]);
    setText('');
    setError(null);
    setAsked(false);
    setTrying(false);
    if (i >= 0) head.current?.focus();
  }, [i]);

  const q = quiz.questions[i];
  const isTf = q?.kind === 'tf';
  // xét đủ mọi ý mới thành một câu trả lời
  const mask = isTf && q.options.every((_, k) => marks[k] !== undefined) ? q.options.reduce((m, _, k) => m | (marks[k]! << k), 0) : null;
  const doing = !!q;
  const board = teacherAppUrl();
  useEffect(() => onDoing?.(doing), [doing, onDoing]);
  const turn = q ? turns[q.id] : undefined;
  const put = (id: string, t: Turn) => setTurns((old) => {
    const next = {...old, [id]: t};
    save(KEY, next);
    return next;
  });
  const send = async (body: Record<string, unknown>): Promise<Reply | null> => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`${apiBase()}/api/v1/student/recap/${encodeURIComponent(code)}/answer`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({sid: deviceId(), qid: q!.id, ...body})});
      if (!r.ok) throw new Error(r.status === 429 ? 'Bài này đã đủ số máy làm. Em báo thầy cô nhé.' : 'Chưa gửi được câu trả lời. Em thử lại nhé.');
      return (await r.json()) as Reply;
    } catch (e) {
      setError(e instanceof TypeError ? 'Mất mạng. Câu trả lời của em còn đây, có mạng thì gửi lại nhé.' : (e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  };
  const answer = async () => {
    if (!q || busy) return;
    if (q.options.length) {
      const mine = isTf ? mask : pick;
      if (mine === null) return;
      const reply = await send({choice: mine});
      if (reply) {
        put(q.id, {tries: [...(turn?.tries ?? []), mine], reply, first: turn?.first ?? (reply.right ? q.options.length : reply.matched)});
        if (!reply.done) setPick(null);
      }
    } else {
      const reply = await send({done: true});
      if (reply) put(q.id, {tries: [], reply, text: text.trim()});
    }
  };
  const mark = async (self: number) => {
    if (!q || !turn) return;
    put(q.id, {...turn, self});
    await send({self_mark: self});
  };

  const n = quiz.questions.length;
  if (i < 0) {
    return (
      <section data-testid="recap-quiz" className="rounded-xl border border-hint-bd bg-hint-bg p-4">
        <h2 className="text-base font-bold">Kiểm tra cuối tiết</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">{n} câu, khoảng {quiz.minutes} phút. Em dự đoán trước, rồi thử trên mô hình. Nếu chưa đúng, em nhận câu hỏi dẫn dắt từng bước cùng lý thuyết và công thức để tự nghĩ lại. Thầy cô chỉ thấy kết quả chung của cả lớp.</p>
        <button data-testid="recap-quiz-start" onClick={() => setI(0)} className="mt-3 min-h-11 rounded-lg bg-ink px-5 text-sm font-semibold text-white">Bắt đầu làm bài</button>
      </section>
    );
  }
  if (!q) {
    const choice = quiz.questions.filter((x) => x.options.length && x.kind !== 'tf');
    const tf = quiz.questions.filter((x) => x.kind === 'tf' && turns[x.id]?.first !== undefined);
    const first = choice.filter((x) => turns[x.id]?.reply?.right && turns[x.id].tries.length === 1).length;
    const later = choice.filter((x) => turns[x.id]?.reply?.right && turns[x.id].tries.length > 1).length;
    const weak = quiz.questions.filter((x) => (x.options.length ? turns[x.id]?.reply?.right === false : (turns[x.id]?.self ?? 2) < 2));
    return (
      <section data-testid="recap-quiz-done" className="rounded-xl border border-mastery-bd bg-mastery-bg p-4 text-sm leading-relaxed">
        <h2 ref={head} tabIndex={-1} className="text-base font-bold outline-none">Em đã làm xong</h2>
        {choice.length > 0 && <p className="mt-1">{first} trên {choice.length} câu lựa chọn đúng ngay từ lần đầu{later ? `, ${later} câu đúng sau khi nghĩ lại` : ''}.</p>}
        {tf.length > 0 && <p className="mt-1">Câu đúng/sai: lần đầu em xét đúng {tf.reduce((s, x) => s + turns[x.id].first!, 0)} trên {tf.reduce((s, x) => s + x.options.length, 0)} ý.</p>}
        {weak.length > 0 ? (
          <>
            <p className="mt-2 font-semibold">Em ghi lại những câu này để nghĩ tiếp, rồi hỏi thầy cô:</p>
            <ul className="list-disc pl-5">{weak.map((x) => <li key={x.id} className="mt-2"><MathText text={x.q} />{(() => {
              const help: Help = x.options.length ? turns[x.id]?.reply ?? {} : x;
              return help.theory?.length ? <ul className="mt-1 list-[circle] pl-4 text-stone-600">{help.theory.map((s) => <li key={s}><MathText text={s} /></li>)}</ul> : null;
            })()}</li>)}</ul>
          </>
        ) : <p className="mt-1">Em nắm được các ý chính của tiết này.</p>}
      </section>
    );
  }
  const r = turn?.reply;
  const last = turn?.tries[turn.tries.length - 1];
  const wrong = r?.right === false;
  // dự đoán trước, thử sau: có câu trả lời trong đầu rồi mới mở mô hình
  const guessed = !!turn || (isTf ? mask !== null : q.options.length ? pick !== null : text.trim().length >= 12);
  return (
    <section data-testid="recap-quiz" className="flex flex-col gap-3 rounded-xl border border-rule bg-white p-4 shadow-card">
      <div className="flex items-center gap-2 text-xs text-stone-500">
        <span>Câu {i + 1} trên {n}</span>
        <button onClick={() => speak(`${q.q} ${q.options.map((o, k) => `${isTf ? `Ý ${LOWER[k]}` : LETTER[k]}: ${o}.`).join(' ')}`)} aria-label="Đọc câu hỏi thành tiếng" className={`ml-auto ${HEAR}`}><Volume2 className="h-4 w-4" /></button>
      </div>
      <h2 ref={head} tabIndex={-1} className="text-[15px] font-semibold leading-relaxed outline-none"><MathText text={q.q} /></h2>
      {isTf ? (
        <ul className="flex flex-col gap-2">
          {q.options.map((o, k) => {
            const said = r?.done && last !== undefined ? bit(last, k) : marks[k];
            const ok = !!r?.right;
            return (
              <li key={k} data-testid="recap-tf-item" className={`rounded-lg border px-3 py-2.5 text-sm ${ok ? 'border-mastery-bd bg-mastery-bg' : 'border-rule'}`}>
                <p><span className="font-semibold">{LOWER[k]})</span> <MathText text={o} /></p>
                <div role="radiogroup" aria-label={`Ý ${LOWER[k]}`} className="mt-1.5 flex items-center gap-2">
                  {([1, 0] as const).map((v) => (
                    <button key={v} role="radio" aria-checked={said === v} disabled={!!r?.done || busy} onClick={() => setMarks((old) => q.options.map((_, i) => (i === k ? v : old[i])))} className={`min-h-11 min-w-16 rounded-lg border px-3 font-semibold ${said === v ? 'border-ink bg-ink text-white' : 'border-rule bg-white text-stone-700'}`}>{v ? 'Đúng' : 'Sai'}</button>
                  ))}
                </div>
                {ok && r?.whys?.[k] && <p className="mt-1.5 leading-relaxed"><MathText text={r.whys[k]} /></p>}
              </li>
            );
          })}
        </ul>
      ) : q.options.length > 0 ? (
        <div role="radiogroup" aria-label="Các phương án" className="flex flex-col gap-2">
          {q.options.map((o, k) => {
            const used = turn?.tries.includes(k) && !(r?.right && k === last);
            const good = !!r?.right && k === last;
            return (
              <button
                key={k}
                role="radio"
                aria-checked={pick === k || (!!r?.done && last === k)}
                disabled={!!r?.done || used || busy}
                onClick={() => setPick(k)}
                className={`flex min-h-11 items-start gap-2 rounded-lg border px-3 py-2.5 text-left text-sm ${good ? 'border-mastery bg-mastery-bg font-semibold' : used ? 'border-rule text-stone-400' : pick === k ? 'border-ink bg-sunk' : 'border-rule'}`}
              >
                <span className="font-semibold">{LETTER[k]}.</span> <span><MathText text={o} />{used ? <span className="sr-only"> (em đã thử)</span> : null}</span>
              </button>
            );
          })}
        </div>
      ) : !r?.done ? (
        <>
          <textarea
            data-testid="recap-quiz-text"
            data-symbols={({MATH: 'toan', PHYS: 'li', CHEM: 'hoa', BIO: 'sinh'} as Record<string, string>)[q.sim?.split('_')[0] ?? '']}
            aria-label="Câu trả lời bằng lời của em"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            rows={4}
            maxLength={800}
            placeholder="Viết bằng lời của em…"
            className="w-full rounded-lg border border-rule p-3 text-sm"
          />
          {q.hint && (asked ? <div data-testid="recap-quiz-hint" className="rounded-lg border border-hint-bd bg-hint-bg p-3 text-sm leading-relaxed"><HelpBox help={q} theory={false} /></div> : <button onClick={() => setAsked(true)} className="min-h-11 self-start text-sm font-semibold text-hint-fg underline">Em cần gợi ý</button>)}
        </>
      ) : <p className="rounded-lg bg-sunk p-3 text-sm">{turn?.text}</p>}

      {q.sim && /^https?:/.test(board) && (trying ? (
        <div data-testid="recap-sim">
          <iframe title="Mô hình để em tự thử" src={`${board}/xem?id=${encodeURIComponent(q.sim)}&hoc=1&thu=1`} className="h-[70vh] w-full rounded-lg border border-rule" />
          <button onClick={() => setTrying(false)} className="min-h-11 text-sm font-semibold text-stone-600 underline">Cất mô hình</button>
        </div>
      ) : (
        <div>
          <button data-testid="recap-sim-open" disabled={!guessed} onClick={() => setTrying(true)} className="min-h-11 rounded-lg border border-ink px-4 text-sm font-semibold disabled:border-rule disabled:text-stone-400">Thử trên mô hình</button>
          <p className="mt-1 text-xs text-stone-500">{guessed ? 'Mô hình cùng chủ đề: em kéo thử, xem số đo thay đổi thế nào rồi giữ hay đổi câu trả lời.' : 'Em dự đoán trước, rồi nút này mở ra để em tự thử.'}</p>
        </div>
      ))}

      <div aria-live="polite" className="flex flex-col gap-2">
        {r && wrong && (
          <div data-testid="recap-quiz-hint" className="rounded-lg border border-hint-bd bg-hint-bg p-3 text-sm leading-relaxed">
            <p className="font-semibold text-hint-fg">{isTf ? `Em xét đúng ${r.matched ?? 0} trên ${q.options.length} ý. ` : 'Chưa phải. '}{r.done ? 'Em ghi câu này lại để nghĩ tiếp và hỏi thầy cô nhé.' : `Em nghĩ lại nhé, còn ${r.left ?? 1} lần thử.`}</p>
            <HelpBox help={r} theory={r.done || turn!.tries.length > 1} />
          </div>
        )}
        {r?.right && (
          <div data-testid="recap-quiz-key" className="rounded-lg border border-mastery-bd bg-mastery-bg p-3 text-sm leading-relaxed">
            <p className="font-semibold">{isTf ? 'Đúng cả bốn ý.' : 'Đúng rồi.'}</p>
            {r.key && <p><MathText text={r.key} /></p>}
          </div>
        )}
        {r?.done && !q.options.length && (
          <div data-testid="recap-quiz-check" className="rounded-lg border border-hint-bd bg-hint-bg p-3 text-sm leading-relaxed">
            <p className="font-semibold">Em tự soi lại lời của mình:</p>
            <ul className="mb-2 list-disc pl-5">{CHECK.map((c) => <li key={c}>{c}</li>)}</ul>
            <HelpBox help={q} theory />
          </div>
        )}
        {error && <p role="alert" className="text-sm text-brand-700">{error}</p>}
      </div>

      {r?.done && !q.options.length && (
        <div role="radiogroup" aria-label="Em tự đánh giá" className="flex flex-wrap gap-2">
          {SELF.map((s, k) => <button key={s} role="radio" aria-checked={turn?.self === k} disabled={busy} onClick={() => void mark(k)} className={`min-h-11 rounded-lg border px-3 text-sm ${turn?.self === k ? 'border-ink bg-sunk font-semibold' : 'border-rule'}`}>{s}</button>)}
        </div>
      )}
      {r?.done ? (
        <button data-testid="recap-quiz-next" disabled={!q.options.length && turn?.self === undefined} onClick={() => setI(i + 1)} className="flex min-h-11 items-center justify-center gap-1.5 self-start rounded-lg bg-ink px-5 text-sm font-semibold text-white disabled:opacity-40">{i + 1 < n ? 'Câu tiếp theo' : 'Xem kết quả'} <ArrowRight className="h-4 w-4" /></button>
      ) : (
        <button data-testid="recap-quiz-send" disabled={busy || (isTf ? mask === null || mask === last : q.options.length ? pick === null : text.trim().length < 12)} onClick={() => void answer()} className="min-h-11 self-start rounded-lg bg-ink px-5 text-sm font-semibold text-white disabled:opacity-40">{busy ? 'Đang gửi…' : 'Trả lời'}</button>
      )}
    </section>
  );
}
