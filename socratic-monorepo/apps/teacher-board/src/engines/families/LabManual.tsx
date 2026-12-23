'use client';

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {BASICS, MANUAL, toolsOf} from '../../utils/lab/hands/manual';
import {SUBJECT_OF} from '../../utils/lab/hands/sims/catalog';
import {BENCH_ACTION, BENCH_SETUP, actHow, benchManual, benchOf, doHow} from '../../utils/lab/hands/benchMoves';
import {getProgress, onProgress} from '../../utils/lab/hands/progress';
import {keepNotes, notesOf} from '../../utils/lab/hands/report';

/** id của bài đang mở: khung chung của mọi bài đọc để hiện đúng hướng dẫn */
export const LabIdContext = React.createContext('');

/** Việc cần làm trên bàn, tự đánh dấu theo cảnh 3D: xong việc nào tích việc đó, việc đang làm mở cách làm. */
const BenchNow: React.FC<{id: string}> = ({id}) => {
  const p = useSyncExternalStore(onProgress, getProgress, () => null);
  const e = benchOf(id)?.e;
  const live = p?.id === (e?.id ?? id) ? p : null;
  const setup = (e && BENCH_SETUP[e.id]) ?? [];
  const items = !e ? (live?.tasks ?? []).map((s, i) => ({...s, ok: !!live?.done[i]})) : [...setup.map((s, i) => ({t: s.label, how: actHow(e.id, i), ok: !!live?.done[i]})), ...(e.columns.length ? [{t: `${BENCH_ACTION[e.id] ?? 'Đo'}${live?.rows ? ` (đã đo ${live.rows} lần)` : ''}`, how: doHow(e.id), ok: false}] : [])];
  const at = live ? live.at : 0;
  if (!items.length) return null;
  return (
    <ol data-testid="lab-now" aria-label="Việc cần làm trên bàn" className="flex flex-col gap-1.5 rounded-xl border border-[#D9481C]/40 bg-white px-3 py-2.5">
      {items.map((q, i) => (
        <li key={q.t} data-ok={q.ok} aria-current={i === at ? 'step' : undefined} className="flex items-start gap-2">
          <span aria-hidden className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${q.ok ? 'bg-[#1F7A4D] text-white' : i === at ? 'bg-[#D9481C] text-white' : 'bg-[#1D1B16]/10 text-[#4B473D]'}`}>{q.ok ? '✓' : i + 1}</span>
          <span className={q.ok ? 'text-[#4B473D]' : 'text-[#1D1B16]'}>
            <span className={i === at ? 'font-semibold' : ''}>{q.t}</span>
            {i === at && <span className="mt-0.5 block text-[#4B473D]">{q.how[0].toUpperCase() + q.how.slice(1)}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
};

/**
 * Tab "Hướng dẫn": mục tiêu, từng bước (làm gì + vì sao) và kết luận. Bài HÓA chỉ hiện thao tác từng bước: tính chất của chất, hiện tượng và phương trình
 * hiện ngay trên chất và trên chính phản ứng trong cảnh 3D (thẻ trên chai, thẻ trên ống), không nằm trong tab này. Bước đang làm mở rộng, các bước khác thu gọn còn một dòng. */
export const LabManual: React.FC<{id: string}> = ({id}) => {
  const m = MANUAL[id] ?? benchManual(id);
  const [at, setAt] = useState(() => notesOf(id).at);
  // dự đoán → làm → đối chiếu: kết quả và lời giải thích của từng bước chỉ mở khi người làm đã thử xong
  const [guess, setGuess] = useState<Record<number, string>>(() => notesOf(id).guess);
  const [open, setOpen] = useState<Record<number, boolean>>(() => notesOf(id).open);
  useEffect(() => keepNotes(id, {at, guess, open}), [id, at, guess, open]);
  if (!m) return <p className="text-[#4B473D]">Bài này chưa có hướng dẫn.</p>;
  const last = at >= m.steps.length - 1;
  const tools = m.tools ?? toolsOf(id);
  const inScene = SUBJECT_OF[id] === 'hoa';
  // bài SGK trên bàn (hướng dẫn sinh từ dữ liệu, bước không có mục Quan sát): một dự đoán cho cả bài, đứng ở khoá -1
  const whole = !inScene && !m.steps.some((s) => s.see);
  const predict = (i: number, label: string) =>
    !open[i] ? (
      <div className="flex flex-col gap-1.5">
        <label className="flex flex-col gap-1">
          <b className="font-semibold text-[#2459C9]">{label}</b>
          <textarea data-testid="lab-step-guess" rows={2} value={guess[i] ?? ''} onChange={(ev) => setGuess({...guess, [i]: ev.target.value})} placeholder="Viết hoặc nói với cả lớp" className="w-full rounded-lg border border-[#1D1B16]/20 bg-white px-2 py-1.5 text-[#1D1B16]" />
        </label>
        <button type="button" data-testid="lab-step-check" onClick={() => setOpen({...open, [i]: true})} className="self-start rounded-full border border-[#1F7A4D] bg-white px-4 font-medium text-[#1F7A4D]">
          Đã làm xong, đối chiếu
        </button>
      </div>
    ) : guess[i]?.trim() ? (
      <p data-testid="lab-step-guessed">
        <b className="font-semibold text-[#2459C9]">Em đã dự đoán: </b>
        {guess[i]}
      </p>
    ) : null;
  return (
    <div data-testid="lab-manual" className="flex flex-col gap-2 leading-relaxed">
      <p className="rounded-xl bg-[#2459C9]/[.08] px-3 py-2 text-[#1D1B16]">
        <b className="block text-[11px] font-semibold uppercase tracking-wide text-[#2459C9]">Mục tiêu</b>
        {m.goal}
      </p>
      {whole && predict(-1, 'Dự đoán trước khi làm: kết quả sẽ thế nào, vì sao?')}
      <BenchNow id={id} />
      {inScene && (
        <p data-testid="lab-in-scene" className="rounded-xl bg-[#0E7C66]/[.08] px-3 py-2 text-[#1D1B16]">
          Tính chất của chất, hiện tượng và phương trình phản ứng hiện ngay trên chất và trên dụng cụ trong cảnh 3D: trỏ vào chai, nhìn thẻ trên ống đang phản ứng.
        </p>
      )}
      <details data-testid="lab-basics" className="rounded-xl border border-[#1D1B16]/10 bg-white/60 px-3 py-2">
        <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-wide text-[#4B473D]">Trước khi làm: cách dùng tay</summary>
        <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[#4B473D]">
          {BASICS.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ol>
      </details>
      {tools.length > 0 && (
        <details open data-testid="lab-tools" className="rounded-xl border border-[#1D1B16]/10 bg-white/60 px-3 py-2">
          <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-wide text-[#4B473D]">Dụng cụ trên bàn và cách điều khiển</summary>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#4B473D]">
            {tools.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>
      )}
      <ol className="flex flex-col gap-1.5">
        {m.steps.map((s, i) => (
          <li key={i} data-testid={`lab-step-${i}`} data-open={i === at} className={`rounded-xl border px-3 py-2 ${i === at ? 'border-[#D9481C]/50 bg-white' : 'border-[#1D1B16]/10 bg-white/50'}`}>
            <button type="button" aria-expanded={i === at} onClick={() => setAt(i)} className="flex w-full items-start gap-2 text-left">
              <span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${i < at ? 'bg-[#1F7A4D] text-white' : i === at ? 'bg-[#D9481C] text-white' : 'bg-[#1D1B16]/10 text-[#4B473D]'}`}>{i < at ? '✓' : i + 1}</span>
              <span className={i === at ? 'font-semibold text-[#1D1B16]' : 'text-[#4B473D]'}>
                <span className="mr-1 font-mono text-[10px] uppercase tracking-wide opacity-60">
                  Bước {i + 1}/{m.steps.length}
                </span>
                {s.do}
              </span>
            </button>
            {i === at && (
              <div className="mt-1.5 flex flex-col gap-1.5 border-l-2 border-[#D9481C]/40 pl-2.5 text-[#4B473D]">
                {s.how && (
                  <ol data-testid="lab-step-how" className="list-[lower-alpha] space-y-1 pl-4 text-[#1D1B16]">
                    {s.how.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ol>
                )}
                {!inScene && s.see && predict(i, 'Dự đoán trước khi làm: em nghĩ sẽ thấy gì?')}
                {!inScene && s.see && open[i] && (
                  <p data-testid="lab-step-see">
                    <b className="font-semibold text-[#1F7A4D]">Quan sát: </b>
                    {s.see}
                  </p>
                )}
                {!inScene && s.why && (open[i] || !s.see) && (
                  <p>
                    <b className="font-semibold text-[#D9481C]">Giải thích: </b>
                    {s.why}
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="flex gap-1.5">
        <button type="button" data-testid="lab-step-prev" disabled={at === 0} onClick={() => setAt(at - 1)} className="rounded-full border border-[#1D1B16]/20 bg-white px-4 font-medium disabled:opacity-40">
          ← Bước trước
        </button>
        <button type="button" data-testid="lab-step-next" disabled={last} onClick={() => setAt(at + 1)} className="rounded-full border border-[#1D1B16] bg-[#1D1B16] px-4 font-medium text-[#F3EFE6] disabled:opacity-40">
          Bước tiếp →
        </button>
      </div>
      {!inScene && (whole ? open[-1] : last && (open[at] || !m.steps[at].see)) && (
        <p data-testid="lab-conclude" className="rounded-xl bg-[#1F7A4D]/[.09] px-3 py-2 text-[#1D1B16]">
          <b className="block text-[11px] font-semibold uppercase tracking-wide text-[#1F7A4D]">Kết luận</b>
          {m.conclude}
        </p>
      )}
    </div>
  );
};
