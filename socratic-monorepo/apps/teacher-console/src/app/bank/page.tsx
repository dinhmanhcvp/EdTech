'use client';

import React, {useEffect, useMemo, useState} from 'react';
import {startTask} from '../../lib/pilot';
import Link from 'next/link';
import {ArrowDown, ArrowUp, Dices, FileText, Plus, Sparkles, Trash2, X} from 'lucide-react';
import {ErrorNote, SectionTabs, Shell, useConsole} from '../../components/Shell';
import {AssignDialog} from '../../components/AssignDialog';
import {AttachToPeriod} from '../../components/AttachToPeriod';
import {SUBJECT_LABEL} from '../../components/BookShelf';
import {MathText} from '../../components/MathText';
import {ReviewControl} from '../../components/ContentReview';
import {HubError, hub, type BankQuestion, type Level, type LibraryBookRef, type Subject} from '../../lib/hub';
import {LEVEL_LABEL, TYPE_LABEL, addToCart, levelCounts, loadCart, moveInCart, pickMatrix, saveCart, specPreview} from '../../lib/bank';
import {download} from '../../lib/desk';

const SUBJECTS: Subject[] = ['MATH', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY'];
const LEVELS: Level[] = ['nb', 'th', 'vd'];
const field = 'rounded-lg border border-[#DCD9D0] bg-white px-2.5 py-1.5 text-sm';

function QuestionCard({q, n, actions, onReview}: {q: BankQuestion; n?: number; actions: React.ReactNode; onReview?: (r: NonNullable<BankQuestion['review']>) => void}) {
  return (
    <li data-testid="bank-question" className={`flex gap-3 rounded-xl border bg-white p-3 text-sm ${q.ai ? 'border-violet-200' : q.review?.flagged ? 'border-rose-300' : 'border-rule'}`}>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap gap-1.5 text-xs text-stone-500">
          {n !== undefined && <b className="text-stone-700">Câu {n}</b>}
          <span>{TYPE_LABEL[q.type]}</span>
          {q.level && <span className="rounded bg-stone-100 px-1.5">{LEVEL_LABEL[q.level]}</span>}
          {q.lessonTitle && <span className="truncate">{q.grade ? `Lớp ${q.grade} · ` : ''}{q.lessonTitle}</span>}
          {q.ai && <span className="rounded bg-violet-100 px-1.5 text-violet-800">AI soạn · kiểm tra trước khi dùng</span>}
        </div>
        <p className="text-stone-900"><MathText text={q.text} /></p>
        {q.options && <ol className="mt-1 grid gap-x-4 text-stone-700 sm:grid-cols-2">{q.options.map((o, k) => <li key={k} className={q.type === 'choice' && String(k) === q.answer ? 'font-semibold text-emerald-700' : ''}>{q.type === 'truefalse' ? `${String.fromCharCode(97 + k)}) ` : `${String.fromCharCode(65 + k)}. `}<MathText text={o} />{q.type === 'truefalse' && q.answer ? <b className="ml-1 text-emerald-700">{q.answer[k] === '1' ? '(Đ)' : '(S)'}</b> : null}</li>)}</ol>}
        {q.answer && q.type !== 'choice' && q.type !== 'truefalse' && <p className="mt-1 text-xs text-emerald-700">Đáp án: <span className="font-mono">{q.answer}</span></p>}
        {!q.ai && q.review && <div className="mt-2"><ReviewControl itemId={q.id} review={q.review} onChange={onReview} /></div>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">{actions}</div>
    </li>
  );
}

function Bank() {
  const {classes, periods, reload} = useConsole();
  const composeTimer = React.useRef(startTask('compose_sheet')); // từ lúc mở trang (hoặc phiếu trước) tới khi tạo xong phiếu
  const [assigning, setAssigning] = useState(false);
  const [books, setBooks] = useState<LibraryBookRef[]>([]);
  const [filter, setFilter] = useState<{subject: Subject; grade: string; level: string; q: string; lessonId: string}>({subject: 'MATH', grade: '', level: '', q: '', lessonId: ''});
  const [pool, setPool] = useState<BankQuestion[] | null>(null);
  const [cart, setCartState] = useState<BankQuestion[]>([]);
  const [matrix, setMatrix] = useState<Record<Level, number>>({nb: 4, th: 4, vd: 2});
  const [ai, setAi] = useState<{topic: string; count: number; level: '' | Level; items: BankQuestion[]; busy: boolean; note: string | null}>({topic: '', count: 5, level: '', items: [], busy: false, note: null});
  const [form, setForm] = useState<{title: string; kind: 'exercise' | 'exam'; showLevel: boolean}>({title: '', kind: 'exercise', showLevel: false});
  const [made, setMade] = useState<{id: string; pages: number; questions: number} | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const setCart = (next: BankQuestion[]) => (setCartState(next), saveCart(next));
  useEffect(() => {
    setCartState(loadCart());
    hub
      .library()
      .then((r) => {
        setBooks(r.books);
        const params = new URLSearchParams(window.location.search);
        const lessonId = params.get('lesson') || '';
        const owner = r.books.find((b) => b.chapters.some((c) => c.lessons.some((l) => l.id === lessonId)));
        setFilter((f) => ({...f, subject: owner?.subject ?? r.mySubjects[0] ?? f.subject, grade: owner?.grade ?? '', lessonId: owner ? lessonId : ''}));
      })
      .catch((e) => setError(e instanceof HubError ? e.message : 'Không tải được thư viện.'));
  }, []);

  useEffect(() => {
    let alive = true;
    setPool(null);
    hub
      .bank({subject: filter.subject, grade: filter.grade, level: filter.level, q: filter.q.trim(), lessonId: filter.lessonId})
      .then((qs) => alive && setPool(qs))
      .catch((e) => alive && (setError(e instanceof HubError ? e.message : 'Không tải được kho bài tập.'), setPool([])));
    return () => {
      alive = false;
    };
  }, [filter]);

  const lessons = useMemo(
    () => books.filter((b) => b.subject === filter.subject && (!filter.grade || b.grade === filter.grade)).flatMap((b) => b.chapters.flatMap((c) => c.lessons.map((l) => ({...l, grade: b.grade})))),
    [books, filter.subject, filter.grade],
  );
  const lessonTitle = lessons.find((l) => l.id === filter.lessonId)?.title ?? '';
  const inCart = new Set(cart.map((q) => q.id));
  const counts = levelCounts(cart);
  const cartSubject = cart[0]?.subject ?? filter.subject;
  const mixed = cart.some((q) => q.subject && q.subject !== cartSubject);

  const runAi = async (seed?: BankQuestion) => {
    const topic = seed?.lessonTitle || ai.topic.trim() || lessonTitle;
    if (!topic) return setInfo('Nhập chủ đề (hoặc chọn một bài) để AI soạn câu.');
    setAi((a) => ({...a, busy: true, note: null}));
    try {
      const r = await hub.generate({subject: seed?.subject ?? filter.subject, grade: seed?.grade ?? filter.grade, topic, count: seed ? 3 : ai.count, level: seed?.level ?? ai.level, seed: seed?.text});
      const items = r.questions.map((q) => ({...q, ai: true, subject: seed?.subject ?? filter.subject, grade: seed?.grade ?? filter.grade, lessonTitle: q.kcLabel ?? topic}));
      setAi((a) => ({...a, busy: false, items: [...items, ...a.items].slice(0, 30), note: r.note ?? null}));
    } catch (e) {
      setAi((a) => ({...a, busy: false, note: e instanceof HubError ? e.message : 'AI chưa trả lời được.'}));
    }
  };

  const compose = async () => {
    if (!cart.length || mixed) return;
    setBusy(true);
    setError(null);
    setMade(null);
    try {
      const title = form.title.trim() || `${form.kind === 'exam' ? 'Đề' : 'Phiếu bài tập'} ${SUBJECT_LABEL[cartSubject]}${lessonTitle ? `: ${lessonTitle}` : ''}`.slice(0, 160);
      setAssigning(false);
      setMade(await hub.compose({title, subject: cartSubject, kind: form.kind, questions: cart, showLevel: form.showLevel}));
      composeTimer.current(true, {questions: cart.length, ai: cart.filter((q) => q.ai).length});
      composeTimer.current = startTask('compose_sheet');
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tạo được phiếu.');
    } finally {
      setBusy(false);
    }
  };

  const add = (q: BankQuestion) => setCart(addToCart(cart, [q]));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-serif text-2xl font-medium tracking-tight">Kho bài tập & đề</h1>
      <p className="text-sm text-stone-600">
        Chọn câu từ kho soạn sẵn theo bài (có đáp án, máy chấm được), bốc đề theo ma trận mức độ, hoặc nhờ AI soạn thêm câu mới / câu tương tự. Giỏ đề thành phiếu bài tập hoặc đề kiểm tra có trang in sẵn: mở trên bảng để chữa, giao cho lớp bằng mã QR, chụp vở để AI chấm từng bước.
      </p>
      <p data-testid="bank-practice-note" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
        Học sinh tự luyện được các câu kho chung (trừ câu trong đề kiểm tra của thầy cô và trong bài đang giao). Đề kiểm tra nên dùng nút "Tương tự" để AI đổi số liệu, tránh trùng câu học sinh đã luyện.
      </p>
      <ErrorNote error={error} />
      {info && <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{info}</p>}
      <div className="grid gap-4 xl:grid-cols-[1fr_24rem]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-rule bg-white p-3 shadow-card">
            <select data-testid="bank-subject" aria-label="Môn" className={field} value={filter.subject} onChange={(e) => setFilter({...filter, subject: e.target.value as Subject, lessonId: ''})}>
              {SUBJECTS.map((s) => <option key={s} value={s}>{SUBJECT_LABEL[s]}</option>)}
            </select>
            <select data-testid="bank-grade" aria-label="Lớp" className={field} value={filter.grade} onChange={(e) => setFilter({...filter, grade: e.target.value, lessonId: ''})}>
              <option value="">Mọi khối</option>
              {['10', '11', '12'].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
            </select>
            <select data-testid="bank-lesson" aria-label="Bài" className={`${field} min-w-0 flex-1`} value={filter.lessonId} onChange={(e) => setFilter({...filter, lessonId: e.target.value})}>
              <option value="">Mọi bài</option>
              {lessons.map((l) => <option key={l.id} value={l.id}>Lớp {l.grade} · {l.title}</option>)}
            </select>
            <select data-testid="bank-level" aria-label="Mức độ" className={field} value={filter.level} onChange={(e) => setFilter({...filter, level: e.target.value})}>
              <option value="">Mọi mức độ</option>
              {LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
            </select>
            <input data-testid="bank-search" aria-label="Tìm" className={`${field} w-48`} placeholder="Tìm trong đề…" value={filter.q} onChange={(e) => setFilter({...filter, q: e.target.value})} />
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-rule bg-white p-3 text-sm shadow-card">
            <Dices className="h-4 w-4 text-brand-600" />
            <b className="text-stone-800">Bốc đề theo ma trận</b>
            {LEVELS.map((l) => (
              <label key={l} className="flex items-center gap-1 text-xs text-stone-600">
                {LEVEL_LABEL[l]}
                <input data-testid={`matrix-${l}`} type="number" min={0} max={20} value={matrix[l]} onChange={(e) => setMatrix({...matrix, [l]: Math.max(0, Math.min(20, Number(e.target.value) || 0))})} className="w-14 rounded border border-[#DCD9D0] px-1.5 py-0.5" />
              </label>
            ))}
            <button data-testid="matrix-pick" disabled={!pool?.length} onClick={() => {
              const {picked, short} = pickMatrix(pool ?? [], matrix, Date.now(), cart.map((q) => q.id));
              setCart(addToCart(cart, picked));
              const lack = (Object.keys(short) as Level[]).map((l) => `${LEVEL_LABEL[l]} thiếu ${short[l]}`);
              setInfo(`Đã bốc ${picked.length} câu từ ${pool?.length ?? 0} câu đang lọc.${lack.length ? ` ${lack.join(', ')}: lọc rộng hơn hoặc nhờ AI soạn thêm.` : ''}`);
            }} className="ml-auto rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Bốc vào giỏ</button>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-violet-200 bg-violet-50/40 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-700" />
              <b className="text-violet-900">AI soạn câu mới</b>
              <input data-testid="ai-topic" className={`${field} min-w-0 flex-1`} placeholder={lessonTitle || 'Chủ đề, ví dụ: Định luật Ohm cho toàn mạch'} value={ai.topic} onChange={(e) => setAi({...ai, topic: e.target.value})} maxLength={200} />
              <select aria-label="Số câu" className={field} value={ai.count} onChange={(e) => setAi({...ai, count: Number(e.target.value)})}>
                {[3, 5, 8, 10].map((n) => <option key={n} value={n}>{n} câu</option>)}
              </select>
              <select aria-label="Mức độ AI" className={field} value={ai.level} onChange={(e) => setAi({...ai, level: e.target.value as '' | Level})}>
                <option value="">Trộn mức độ</option>
                {LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
              </select>
              <button data-testid="ai-generate" disabled={ai.busy} onClick={() => void runAi()} className="rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">{ai.busy ? 'Đang soạn…' : 'Soạn'}</button>
            </div>
            {ai.note && <p data-testid="ai-note" className="text-xs text-violet-900">{ai.note}</p>}
            {ai.items.length > 0 && (
              <ul className="flex flex-col gap-2">
                {ai.items.map((q) => (
                  <QuestionCard key={q.id} q={q} actions={
                    <>
                      <button disabled={inCart.has(q.id)} onClick={() => add(q)} className="flex items-center gap-1 rounded-lg border border-brand-300 px-2 py-1 text-xs text-brand-700 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /> {inCart.has(q.id) ? 'Đã chọn' : 'Thêm'}</button>
                      <button aria-label="Bỏ câu AI" onClick={() => setAi((a) => ({...a, items: a.items.filter((x) => x.id !== q.id)}))} className="rounded-lg p-1 text-stone-400 hover:bg-white"><X className="h-3.5 w-3.5" /></button>
                    </>
                  } />
                ))}
              </ul>
            )}
          </div>

          <ul data-testid="bank-list" className="flex flex-col gap-2">
            {pool === null && <li className="text-sm text-stone-500">Đang tải…</li>}
            {pool?.length === 0 && <li className="text-sm text-stone-500">Không có câu nào khớp bộ lọc.</li>}
            {pool?.map((q) => (
              <QuestionCard key={q.id} q={q} onReview={(r) => setPool((p) => p?.map((x) => (x.id === q.id ? {...x, review: r} : x)) ?? p)} actions={
                <>
                  <button data-testid="bank-add" disabled={inCart.has(q.id)} onClick={() => add(q)} className="flex items-center gap-1 rounded-lg border border-brand-300 px-2 py-1 text-xs text-brand-700 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /> {inCart.has(q.id) ? 'Đã chọn' : 'Thêm'}</button>
                  <button data-testid="bank-similar" disabled={ai.busy} onClick={() => void runAi(q)} title="AI soạn 3 câu cùng dạng, khác số liệu" className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-violet-700 hover:bg-violet-50 disabled:opacity-40"><Sparkles className="h-3.5 w-3.5" /> Tương tự</button>
                </>
              } />
            ))}
          </ul>
        </div>

        <aside data-testid="bank-cart" className="flex h-fit flex-col gap-3 rounded-2xl border border-rule bg-white p-3 shadow-card xl:sticky xl:top-[72px]">
          <div className="flex items-center gap-2">
            <b className="flex-1 text-stone-900">Giỏ đề ({cart.length} câu)</b>
            {cart.length > 0 && <button onClick={() => setCart([])} className="text-xs text-rose-600 hover:underline">Xóa hết</button>}
          </div>
          <p className="text-xs text-stone-500">{LEVELS.map((l) => `${LEVEL_LABEL[l]} ${counts[l]}`).join(' · ')}</p>
          {mixed && <p className="rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800">Giỏ có câu của nhiều môn. Một phiếu chỉ được một môn: bỏ bớt câu khác môn.</p>}
          <ol className="flex max-h-[45vh] flex-col gap-1 overflow-y-auto">
            {cart.map((q, i) => (
              <li key={q.id} data-testid="cart-item" className="flex items-start gap-1 rounded-lg bg-stone-50 px-2 py-1 text-xs">
                <span className="w-6 shrink-0 font-semibold text-stone-600">{i + 1}.</span>
                <span className="min-w-0 flex-1 text-stone-800"><MathText text={q.text} />{q.ai ? ' (AI)' : ''}</span>
                <button aria-label="Lên" onClick={() => setCart(moveInCart(cart, q.id, -1))} className="text-stone-400 hover:text-stone-700"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button aria-label="Xuống" onClick={() => setCart(moveInCart(cart, q.id, 1))} className="text-stone-400 hover:text-stone-700"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button aria-label="Bỏ" onClick={() => setCart(cart.filter((x) => x.id !== q.id))} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ol>
          {cart.length > 0 && (
            <details data-testid="spec-preview" className="rounded-lg bg-stone-50 px-2 py-1.5 text-xs">
              <summary className="cursor-pointer font-semibold text-stone-700">Bảng đặc tả (nội dung × mức độ)</summary>
              <table className="mt-1 w-full text-center">
                <thead className="text-stone-500"><tr><th className="text-left">Nội dung</th><th>NB</th><th>TH</th><th>VD</th><th>Tổng</th></tr></thead>
                <tbody>
                  {specPreview(cart).map((r) => (
                    <tr key={r.topic} className="border-t border-rule"><td className="py-0.5 text-left">{r.topic}</td><td>{r.nb || ''}</td><td>{r.th || ''}</td><td>{r.vd || ''}</td><td className="font-semibold">{r.total}</td></tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          <input data-testid="compose-title" className={field} placeholder="Tên phiếu / đề" value={form.title} maxLength={160} onChange={(e) => setForm({...form, title: e.target.value})} />
          <div className="flex gap-3 text-sm">
            <label className="flex items-center gap-1"><input type="radio" checked={form.kind === 'exercise'} onChange={() => setForm({...form, kind: 'exercise'})} /> Phiếu bài tập</label>
            <label className="flex items-center gap-1"><input data-testid="compose-exam" type="radio" checked={form.kind === 'exam'} onChange={() => setForm({...form, kind: 'exam'})} /> Đề kiểm tra</label>
          </div>
          <label className="flex items-center gap-1 text-xs text-stone-600"><input type="checkbox" checked={form.showLevel} onChange={(e) => setForm({...form, showLevel: e.target.checked})} /> Ghi mức độ bên cạnh số câu</label>
          <button data-testid="compose-submit" disabled={busy || !cart.length || mixed} onClick={() => void compose()} className="flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40">
            <FileText className="h-4 w-4" /> {busy ? 'Đang dựng trang…' : form.kind === 'exam' ? 'Tạo đề' : 'Tạo phiếu'}
          </button>
          {made && (
            <div data-testid="compose-done" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              Đã tạo {made.questions} câu, {made.pages} trang trong Kho tài nguyên. <Link href={`/resources/${made.id}`} className="font-semibold underline">Xem trang & sửa câu</Link>
              <p className="mt-1">Để chiếu lên bảng: gắn vào tiết ở trang soạn tiết.</p>
              <AttachToPeriod resourceId={made.id} periods={periods} classes={classes} onAttached={reload} />
              <button data-testid="compose-docx" onClick={() => hub.assignmentDocx(made.id).then((b) => download(`${form.title || 'De'}.docx`, b)).catch((e) => setError(e instanceof HubError ? e.message : 'Không xuất được Word.'))} className="mr-1 mt-1 rounded-lg border border-emerald-700 px-2.5 py-1 font-semibold text-emerald-800">Xuất Word (đề + đáp án + đặc tả)</button>
              <button data-testid="compose-assign" onClick={() => setAssigning(true)} className="mt-1 rounded-lg bg-emerald-700 px-2.5 py-1 font-semibold text-white">Giao cho các lớp…</button>
            </div>
          )}
          {made && assigning && <AssignDialog assignmentId={made.id} title={form.title || 'Phiếu vừa tạo'} classes={classes} onClose={() => setAssigning(false)} />}
        </aside>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <SectionTabs section="content" />
      <Bank />
    </Shell>
  );
}
