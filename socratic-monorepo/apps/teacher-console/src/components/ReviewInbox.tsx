'use client';

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {track} from '../lib/pilot';
import {CheckCheck, Keyboard} from 'lucide-react';
import {HubError, hub, type QueueItem} from '../lib/hub';
import {suggestScore} from '../lib/bank';
import {aiAcceptable} from '../lib/desk';
import type {ClassInfo} from '../lib/types';
import {MathText} from './MathText';
import {StepGradeView} from './StepGradeView';
import {RubricCheck} from './RubricCheck';

const SCORES = [0, 0.25, 0.5, 0.75, 1];
const LABEL = ['0', '¼', '½', '¾', 'Đủ'];
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable);

function Photo({id}: {id: string}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    setSrc(null);
    hub.submissionBlobUrl(id).then(setSrc).catch(() => setSrc(null));
  }, [id]);
  return src ? <img data-testid="inbox-photo" src={src} alt="Ảnh bài làm" className="max-h-80 rounded-lg border border-rule object-contain" /> : null;
}

/**
 * Hộp chấm bài gộp MỌI lớp (bài cũ nhất trước): một hàng chờ duy nhất thay vì mở từng lớp, từng bài. Phím tắt: 1–5 chọn điểm
 * (0, ¼, ½, ¾, đủ), A nhận điểm AI gợi ý, J/K hoặc ↓/↑ chuyển bài. "Duyệt theo gợi ý AI" duyệt một lần mọi bài AI đã chấm
 * (giáo viên xem danh sách và xác nhận trước).
 */
export function ReviewInbox({classes}: {classes: ClassInfo[]}) {
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [filter, setFilter] = useState('');
  const [cur, setCur] = useState('');
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // cổng an toàn: duyệt hàng loạt theo AI chỉ mở khi AI đã được đo trên bài thật và đạt ngưỡng (máy chủ quyết định)
  const [gate, setGate] = useState<{open: boolean; n: number} | null>(null);
  useEffect(() => {
    hub.aiStatus().then((s) => setGate({open: s.batchApprove, n: s.thresholds.n})).catch(() => setGate({open: false, n: 200}));
  }, []);

  const load = useCallback(async () => {
    try {
      const list = await hub.reviewQueue(filter || undefined);
      setItems(list);
      setCur((c) => (list.some((x) => x.submissionId === c) ? c : list[0]?.submissionId ?? ''));
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tải được hộp chấm bài.');
      setItems([]);
    }
  }, [filter]);
  useEffect(() => {
    void load();
    const stop = hub.streamTeacher((e) => {
      if (e.type === 'submission_update') void load();
    });
    return stop;
  }, [load]);

  const list = useMemo(() => items ?? [], [items]);
  const idx = Math.max(0, list.findIndex((x) => x.submissionId === cur));
  const item = list[idx];
  const shownAt = React.useRef(Date.now());
  useEffect(() => {
    shownAt.current = Date.now();
  }, [item?.submissionId]);
  const acceptable = useMemo(() => aiAcceptable(list), [list]);

  const review = useCallback(
    async (score: number) => {
      if (!item || busy) return;
      setBusy(true);
      setError(null);
      try {
        await hub.review(item.submissionId, score);
        track('review_one', Date.now() - shownAt.current, true, {photo: item.hasPhoto, ai: suggestScore(item.grade) === score});
        const next = list[idx + 1] ?? list[idx - 1];
        setItems(list.filter((x) => x.submissionId !== item.submissionId));
        setCur(next?.submissionId ?? '');
      } catch (e) {
        setError(e instanceof HubError ? e.message : 'Không duyệt được.');
      } finally {
        setBusy(false);
      }
    },
    [item, busy, list, idx],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || !item) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 5) (e.preventDefault(), void review(SCORES[n - 1]));
      else if (e.key === 'a' || e.key === 'A') {
        const s = suggestScore(item.grade);
        if (s !== null) (e.preventDefault(), void review(s));
      } else if (e.key === 'j' || e.key === 'ArrowDown') (e.preventDefault(), setCur(list[Math.min(list.length - 1, idx + 1)].submissionId));
      else if (e.key === 'k' || e.key === 'ArrowUp') (e.preventDefault(), setCur(list[Math.max(0, idx - 1)].submissionId));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, list, idx, review]);

  const acceptAll = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await hub.reviewBatch(acceptable, 'ai');
      setMsg(`Đã duyệt ${r.done.length} bài theo gợi ý AI${r.failed.length ? `, ${r.failed.length} bài không duyệt được (đã có người duyệt hoặc đã đổi)` : ''}.`);
      setConfirmAll(false);
      await load();
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không duyệt được.');
    } finally {
      setBusy(false);
    }
  };

  const suggested = item ? suggestScore(item.grade) : null;
  return (
    <div data-testid="review-inbox" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <select data-testid="inbox-class" aria-label="Lọc theo lớp" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-rule bg-white px-2.5 py-1.5 text-sm">
          <option value="">Mọi lớp</option>
          {classes.map((c) => <option key={c.id} value={c.id}>Lớp {c.name}</option>)}
        </select>
        <span data-testid="inbox-count" className="text-sm text-stone-600">{items === null ? 'Đang tải…' : `${list.length} bài chờ duyệt`}</span>
        <span className="hidden items-center gap-1 text-xs text-stone-500 md:flex"><Keyboard className="h-3.5 w-3.5" /> 1–5 chọn điểm · A nhận gợi ý AI · J/K chuyển bài</span>
        {acceptable.length > 0 && gate && !gate.open && (
          <span data-testid="inbox-batch-locked" className="ml-auto max-w-sm text-right text-[12px] text-stone-500" title="Xem docs/pilot/KICH_BAN_THU_NGHIEM.md mục 4">
            Duyệt hàng loạt theo AI đang khóa: AI chưa được đo trên ≥ {gate.n} bài vở thật của trường. Thầy cô vẫn nhận gợi ý từng bài (phím A) sau khi xem.
          </span>
        )}
        {acceptable.length > 0 && gate?.open && !confirmAll && (
          <button data-testid="inbox-accept-all" onClick={() => setConfirmAll(true)} className="ml-auto flex items-center gap-1.5 rounded-lg border border-violet-300 px-3 py-1.5 text-sm font-semibold text-violet-800 hover:bg-violet-50">
            <CheckCheck className="h-4 w-4" /> Duyệt theo gợi ý AI ({acceptable.length})
          </button>
        )}
      </div>
      {confirmAll && (
        <div data-testid="inbox-confirm" className="flex flex-col gap-2 rounded-xl border border-violet-300 bg-violet-50 p-3 text-sm text-violet-950">
          <p>Duyệt {acceptable.length} bài theo điểm AI gợi ý (bài chỉ có máy kiểm hoặc chưa chấm xong giữ lại để thầy cô xem):</p>
          <ul className="max-h-40 overflow-y-auto text-xs">
            {acceptable.map((a) => {
              const it = list.find((x) => x.submissionId === a.submissionId)!;
              return <li key={a.submissionId}>{it.className} · {it.studentName} · {it.label}: <b>{a.score * 100}%</b></li>;
            })}
          </ul>
          <div className="flex gap-2">
            <button data-testid="inbox-confirm-yes" disabled={busy} onClick={() => void acceptAll()} className="rounded-lg bg-violet-700 px-3 py-1.5 font-semibold text-white disabled:opacity-40">Duyệt {acceptable.length} bài</button>
            <button onClick={() => setConfirmAll(false)} className="rounded-lg px-3 py-1.5 text-violet-900 hover:bg-white">Để tôi xem từng bài</button>
          </div>
        </div>
      )}
      {msg && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {items !== null && list.length === 0 && <p data-testid="inbox-empty" className="rounded-2xl border border-rule bg-white p-6 text-center text-sm text-stone-500">Không còn bài nào chờ duyệt. 🎉</p>}
      {item && (
        <div className="grid gap-3 lg:grid-cols-[18rem_1fr]">
          <ul className="flex max-h-[70vh] flex-col gap-1 overflow-y-auto rounded-2xl border border-rule bg-white p-2 shadow-card">
            {list.map((x) => {
              const s = suggestScore(x.grade);
              return (
                <li key={x.submissionId}>
                  <button data-testid="inbox-item" aria-pressed={x.submissionId === item.submissionId} onClick={() => setCur(x.submissionId)} className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-stone-50 aria-[pressed=true]:bg-brand-50">
                    <span className="flex items-center gap-1.5">
                      <span className="rounded bg-stone-100 px-1.5 font-mono text-[10px]">{x.className}</span>
                      <span className="min-w-0 flex-1 truncate">{x.studentName}</span>
                      {s !== null && <span className="text-[10px] text-violet-700">AI {s * 100}%</span>}
                    </span>
                    <span className="block truncate text-[11px] text-stone-500">{x.title} · {x.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <section className="flex flex-col gap-3 rounded-2xl border border-rule bg-white p-4 shadow-card">
            <div>
              <div className="text-xs text-stone-500">Lớp {item.className} · {item.title} · {item.label} · <b className="text-stone-800">{item.studentName}</b>{item.byTeacher ? ' · ảnh giáo viên chụp' : ''}</div>
              <p className="text-sm text-stone-900"><MathText text={item.questionText} /></p>
              {item.key && <p className="text-xs text-stone-500">Đáp án: <span className="font-mono">{item.key}</span></p>}
            </div>
            <div className="grid gap-3 xl:grid-cols-2">
              <div className="flex flex-col gap-2">
                {item.hasPhoto && <Photo id={item.submissionId} />}
                {!item.hasPhoto && item.answer && <p className="rounded-lg bg-stone-50 px-3 py-2 font-mono text-sm">{item.answer}</p>}
              </div>
              <div className="flex flex-col gap-2">
                <StepGradeView grade={item.grade} lines={item.confirmed ?? []} pending={!!item.confirmed?.length && !item.grade} />
                {item.rubric?.length ? <RubricCheck rubric={item.rubric} grade={item.grade} busy={busy} onReview={(score) => void review(score)} /> : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-t border-rule pt-2">
              {SCORES.map((v, i) => (
                <button key={v} data-testid={`inbox-score-${v}`} disabled={busy} onClick={() => void review(v)} title={`Phím ${i + 1}`}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-semibold disabled:opacity-40 ${suggested === v ? 'border-violet-500 bg-violet-50 text-violet-900' : 'border-rule bg-white text-stone-700 hover:bg-stone-50'}`}>
                  <kbd className="mr-1 font-mono text-[10px] text-stone-400">{i + 1}</kbd>{LABEL[i]}
                </button>
              ))}
              {suggested !== null && <span className="text-xs text-violet-700">AI gợi ý {suggested * 100}% (phím A)</span>}
              <span className="ml-auto text-xs text-stone-500">{idx + 1}/{list.length}</span>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
