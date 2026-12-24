'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { FormulaBlock, MathText } from '../ui/MathText';
import type { Box, GradeResult, GradeStep, Uncertain } from '../../utils/gradeUi';
import { overall, uncertainBoardPos } from '../../utils/gradeUi';

const pct = (v: number, total: number) => `${(v / total) * 100}%`;
const W = 1200;
const H = 675;

/** Thanh chọn ngay dưới từng ký tự AI phân vân (dùng chung cho mọi chức năng nhận diện). */
export const UncertainBars: React.FC<{
  items: Uncertain[];
  bbox: Box;
  gradePending: boolean;
  onPick: (index: number, choice: string) => void;
  onKeepAll: () => void;
  height?: number;
}> = ({ items, bbox, gradePending, onPick, onKeepAll, height = H }) => (
  <>
    {items.map((u, i) => {
      const p = uncertainBoardPos(bbox, u);
      return (
        <div key={`${u.line}-${u.token}-${i}`} data-testid="uncertain-bar" data-index={i} className="absolute pointer-events-none" style={{ left: pct(p.x, W), top: pct(p.y, height) }}>
          <span className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-dashed border-amber-500 bg-amber-300/20" />
          <div className="absolute -translate-x-1/2 mt-4 flex items-center gap-0.5 rounded-full bg-white/95 border border-amber-300 shadow-md px-1 py-0.5 pointer-events-auto whitespace-nowrap">
            {[u.token, ...u.alternatives].map((c, k) => (
              <button
                key={`${c}-${k}`}
                type="button"
                data-testid={`uncertain-pick-${i}-${k}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onPick(i, c)}
                className={`min-w-[24px] px-1.5 py-0.5 rounded-full text-[13px] font-semibold cursor-pointer ${k === 0 ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-400' : 'text-stone-700 hover:bg-stone-100'}`}
                title={k === 0 ? 'AI đang chọn ký tự này' : 'Chọn ký tự này'}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      );
    })}
    <div className="absolute pointer-events-auto flex items-center gap-2 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-[11px] px-2.5 py-1 shadow-sm" style={{ left: pct(bbox.x0, W), top: pct(Math.max(4, bbox.y0 - 34), height) }} data-testid="uncertain-footer">
      <span>{gradePending ? `Chấm bài sau khi chọn: còn ${items.length} ký tự cần xác nhận` : `${items.length} ký tự AI chưa chắc, chạm để chọn`}</span>
      <button type="button" data-testid="uncertain-keep-all" onPointerDown={(e) => e.stopPropagation()} onClick={onKeepAll} className="underline underline-offset-2 cursor-pointer">
        Giữ như AI đọc
      </button>
    </div>
  </>
);

const STYLE: Record<string, { fill: string; border: string; sign: string; say: string }> = {
  error: { fill: 'rgba(239,68,68,0.14)', border: '#DC2626', sign: 'S', say: 'chưa đúng' },
  carry: { fill: 'rgba(249,115,22,0.08)', border: '#EA580C', sign: 'S', say: 'sai do hệ quả' },
  warn: { fill: 'rgba(245,158,11,0.10)', border: '#B45309', sign: '?', say: 'cần bổ sung' },
};
const TONE = { ok: '#047857', error: '#DC2626', carry: '#EA580C', warn: '#B45309', unchecked: '#57534E' } as const;
/** `onOpen(-1)`: mở phần nhận xét cả bài */
export const WHOLE = -1;

/** ✓ ở dòng đúng, nút S ở dòng sai, một nhãn cho mỗi ý và một nhãn cho cả bài. Chạm nút S mới mở hướng dẫn. */
export const GradeMarks: React.FC<{ result: GradeResult; boxes: Box[]; onOpen: (index: number) => void; height?: number; pending?: boolean }> = ({ result, boxes, onOpen, height = H, pending = false }) => {
  const parts = result.parts ?? [];
  const seen = boxes.filter(Boolean);
  if (seen.length === 0) return null;
  const x0 = Math.min(...seen.map((b) => b.x0));
  const x1 = Math.max(...seen.map((b) => b.x1));
  const bottom = Math.max(...seen.map((b) => b.y1));
  // dấu đặt bên TRÁI bài làm khi còn chỗ: bên phải là chỗ của thẻ khoanh và nút AI, đặt đó bị che
  const left = x0 > 64;
  const markX = left ? x0 - 28 : x1 + 28;
  const all = overall(result);
  const stop = (e: React.PointerEvent) => e.stopPropagation();
  return (
    <>
      {result.steps.map((s) => {
        const b = boxes[s.index];
        if (!b) return null;
        const st = STYLE[s.status];
        return (
          <React.Fragment key={s.index}>
            {st && (
              <div
                data-testid={`grade-mark-${s.status}`}
                data-index={s.index}
                className="absolute rounded-md pointer-events-none"
                style={{ left: pct(b.x0 - 6, W), top: pct(b.y0, height), width: pct(b.x1 - b.x0 + 12, W), height: pct(b.y1 - b.y0, height), background: st.fill, borderBottom: `3px ${s.status === 'carry' ? 'dashed' : 'solid'} ${st.border}` }}
              />
            )}
            {s.status === 'ok' && (
              <span role="img" aria-label={`Dòng ${s.index + 1} đúng`} className="absolute -translate-x-1/2 -translate-y-1/2 text-emerald-700 text-3xl font-black pointer-events-none" style={{ left: pct(markX, W), top: pct((b.y0 + b.y1) / 2, height) }} data-testid="grade-mark-ok">
                ✓
              </span>
            )}
            {st && (
              <button
                type="button"
                data-testid={`grade-s-${s.index}`}
                data-side={left ? 'left' : 'right'}
                onPointerDown={stop}
                onClick={() => onOpen(s.index)}
                aria-label={`Dòng ${s.index + 1} ${st.say}, mở hướng dẫn`}
                title={`Dòng ${s.index + 1} ${st.say}: chạm để mở hướng dẫn`}
                className="absolute pointer-events-auto -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full text-xl font-black shadow-md cursor-pointer flex items-center justify-center"
                style={{ left: pct(markX, W), top: pct((b.y0 + b.y1) / 2, height), ...(s.status === 'error' ? { background: st.border, color: '#fff' } : { background: '#fff', color: st.border, border: `3px ${s.status === 'carry' ? 'dashed' : 'solid'} ${st.border}` }) }}
              >
                {st.sign}
              </button>
            )}
          </React.Fragment>
        );
      })}
      {parts.length > 1 &&
        parts.map((p) => {
          const a = boxes[p.from];
          const z = boxes[p.to];
          if (!a || !z) return null;
          const target = p.first_error ?? result.steps.slice(p.from, p.to + 1).find((s) => STYLE[s.status])?.index ?? WHOLE;
          return (
            <React.Fragment key={`${p.label}-${p.from}`}>
              <div className="absolute rounded-full pointer-events-none" style={{ left: pct(x1 + 10, W), top: pct(a.y0 + 4, height), width: 4, height: pct(z.y1 - a.y0 - 8, height), background: TONE[p.status] }} />
              <button
                type="button"
                data-testid={`grade-part-${p.label || 'chung'}`}
                data-status={p.status}
                onPointerDown={stop}
                onClick={() => onOpen(target)}
                title={p.note || undefined}
                className="absolute pointer-events-auto -translate-y-1/2 rounded-full bg-white border-2 px-3 py-1 text-[15px] font-bold shadow-sm whitespace-nowrap cursor-pointer"
                style={{ left: pct(x1 + 20, W), top: pct((a.y0 + z.y1) / 2, height), borderColor: TONE[p.status], color: TONE[p.status] }}
              >
                {p.label ? `Ý ${p.label}` : 'Phần chung'} {p.status === 'ok' ? '✓' : p.status === 'unchecked' ? '' : p.status === 'warn' ? '?' : 'S'}
              </button>
            </React.Fragment>
          );
        })}
      <button
        type="button"
        data-testid="grade-overall"
        data-tone={all.tone}
        onPointerDown={stop}
        onClick={() => onOpen(WHOLE)}
        className="absolute pointer-events-auto rounded-full px-4 py-2 text-[15px] font-bold text-white shadow-md whitespace-nowrap cursor-pointer"
        style={{ left: pct(x0, W), top: pct(Math.min(bottom + 12, height - 44), height), background: TONE[all.tone] }}
      >
        {all.tone === 'ok' ? '✓ ' : ''}
        {all.text}
        {pending ? ' · AI đang xem lập luận…' : ' · Xem nhận xét'}
      </button>
    </>
  );
};

const DOT: Record<string, string> = { ok: 'bg-emerald-600', error: 'bg-red-600', carry: 'bg-orange-600', warn: 'bg-amber-600', unchecked: 'bg-stone-300' };
const Head: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="text-[13px] font-bold text-stone-900 mb-1.5">{children}</div>;

/** Hướng dẫn Socratic cho một bước sai (câu hỏi dẫn dắt, lí thuyết), hoặc nhận xét cả bài khi index = WHOLE. Không hiện dòng đúng để học sinh tự sửa. */
export const StepExplainWindow: React.FC<{ result: GradeResult; index: number; onIndex: (i: number) => void; onClose: () => void }> = ({ result, index, onIndex, onClose }) => {
  const whole = index === WHOLE;
  const s: GradeStep | undefined = result.steps[index];
  React.useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  if (!s && !whole) return null;
  const all = overall(result);
  const bad = result.steps.filter((x) => STYLE[x.status]).map((x) => x.index);
  const at = bad.indexOf(index);
  const go = (d: number) => bad.length > 0 && onIndex(bad[(Math.max(0, at) + d + bad.length) % bad.length]);
  const parts = result.parts ?? [];
  const part = parts.length > 1 && s ? parts.find((p) => p.from <= s.index && s.index <= p.to) : undefined;
  const tone = whole ? all.tone : s!.status;
  const head = whole ? all.text : `${part?.label ? `Ý ${part.label}, dòng` : 'Dòng'} ${s!.index + 1} ${STYLE[s!.status]?.say ?? (s!.status === 'ok' ? 'đúng' : 'chưa kiểm được')}`;
  // đặt ở body với vị trí cố định để luôn nằm trên đĩa AI và các thẻ khác của bảng
  const card = (
    <div role="dialog" aria-label={head} data-testid="step-explain-window" className="fixed right-3 top-14 z-[80] w-[440px] max-w-[calc(100vw-24px)] max-h-[85vh] overflow-auto rounded-2xl bg-white border border-stone-200 shadow-2xl pointer-events-auto text-[15px] text-stone-800" onPointerDown={(e) => e.stopPropagation()}>
      <div className="sticky top-0 z-10 flex items-center gap-2 px-4 py-2.5 rounded-t-2xl text-white" style={{ background: TONE[tone] }}>
        <b className="text-base">{head}</b>
        {!whole && s!.source === 'machine' && <span className="text-[12px] rounded-full bg-white/20 px-2 py-0.5" title="Máy kiểm chứng bằng tính toán, không phải AI đoán">máy kiểm chứng</span>}
        <button type="button" data-testid="explain-close" aria-label="Đóng" className="ml-auto p-1 rounded-full hover:bg-white/20 cursor-pointer" onClick={onClose} title="Đóng">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-4 flex flex-col gap-3.5">
        {whole ? (
          <>
            {result.summary && <p className="leading-relaxed" data-testid="explain-summary"><MathText text={result.summary} /></p>}
            <ul className="flex flex-col gap-2" data-testid="explain-parts">
              {parts.map((p) => (
                <li key={`${p.label}-${p.from}`} className="rounded-lg bg-stone-50 px-3 py-2">
                  <b style={{ color: TONE[p.status] }}>{p.label ? `Ý ${p.label}` : 'Cả bài'}: {p.status === 'ok' ? 'đúng' : p.status === 'error' ? 'có chỗ sai' : p.status === 'carry' ? 'sai theo ý trước' : p.status === 'warn' ? 'cần bổ sung' : 'chưa kiểm hết'}</b>
                  {p.total > 0 && <span className="text-stone-600"> ({p.right}/{p.total} dòng đúng)</span>}
                  {p.note && <div className="leading-relaxed"><MathText text={p.note} /></div>}
                </li>
              ))}
            </ul>
            {bad.length > 0 && <p className="text-stone-600">Chạm nút S ở từng dòng để mở câu hỏi gợi ý sửa.</p>}
          </>
        ) : (
          <>
            <div className="rounded-lg bg-stone-50 border border-stone-200 px-3 py-2 overflow-x-auto" data-testid="explain-step-latex">
              <FormulaBlock latex={s!.latex} />
            </div>
            {(s!.title || s!.explain) && (
              <section data-testid="explain-why">
                {s!.title && <Head>{s!.title}</Head>}
                {s!.explain && <div className="leading-relaxed"><MathText text={s!.explain} /></div>}
              </section>
            )}
            {(s!.ask?.length ?? 0) > 0 && (
              <section data-testid="explain-ask">
                <Head>Em trả lời lần lượt để tự sửa</Head>
                <ol className="flex flex-col gap-2">
                  {s!.ask!.map((q, k) => (
                    <li key={k} className="flex gap-2.5 rounded-lg bg-amber-50 px-3 py-2 leading-relaxed">
                      <b className="text-amber-800" aria-hidden>{k + 1}</b>
                      <span><MathText text={q} /></span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {(s!.theory?.length ?? 0) > 0 && (
              <section data-testid="explain-theory">
                <Head>Lí thuyết và công thức cần nhớ</Head>
                <ul className="flex flex-col gap-1.5 rounded-lg bg-sky-50 px-3 py-2 leading-relaxed">
                  {s!.theory!.map((t, k) => <li key={k}><MathText text={t} /></li>)}
                </ul>
              </section>
            )}
            {STYLE[s!.status] && <p className="text-stone-600">Sửa ngay trên bảng rồi khoanh lại bài và chấm lần nữa để kiểm tra.</p>}
          </>
        )}
        <div className="border-t border-stone-200 pt-2.5 flex items-center gap-1.5 flex-wrap" data-testid="explain-steps">
          {result.steps.map((x) => (
            <button key={x.index} type="button" onClick={() => onIndex(x.index)} aria-label={`Dòng ${x.index + 1}`} title={x.title || `Dòng ${x.index + 1}`} className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[13px] cursor-pointer ${x.index === index ? 'border-stone-800' : 'border-stone-200'}`}>
              <span className={`w-2.5 h-2.5 rounded-full ${DOT[x.status] ?? DOT.unchecked}`} />
              {x.index + 1}
            </button>
          ))}
          {bad.length > 1 && !whole && (
            <span className="ml-auto flex items-center gap-1">
              <button type="button" data-testid="explain-prev" onClick={() => go(-1)} className="p-1.5 rounded hover:bg-stone-100 cursor-pointer" title="Chỗ sai trước" aria-label="Chỗ sai trước"><ChevronLeft className="w-5 h-5" /></button>
              <button type="button" data-testid="explain-next" onClick={() => go(1)} className="p-1.5 rounded hover:bg-stone-100 cursor-pointer" title="Chỗ sai sau" aria-label="Chỗ sai sau"><ChevronRight className="w-5 h-5" /></button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? card : createPortal(card, document.body);
};
