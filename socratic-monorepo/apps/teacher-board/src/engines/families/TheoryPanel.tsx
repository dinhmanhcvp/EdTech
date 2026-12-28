'use client';

import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import katex from 'katex';
import type {FCtx, FLine, Theory} from '../../utils/formulas';
import type {PresetParam} from '../../utils/presets/types';
import {fmtVal, hlIds, theoryOf, valueOf} from '../../utils/formulas';
import {BTN_GHOST} from './Controls';
import {echoOf, useVeil, veilText} from '../../utils/problem/veil';
import {liveState, useLiveModel, useLiveVersion} from '../../utils/liveModel';
import {storyOf} from '../../utils/story';
import {MathText} from '../../components/ui/MathText';
import {quizTrial} from '../../utils/quizTrial';

/**
 * Nút "Lý thuyết" + khung lí thuyết, công thức dùng chung cho mọi họ engine; mở mô hình là thấy ngay, chạm nút để cất.
 * Chạm một đại lượng: chọn đại lượng nhỏ nhất dưới ngón tay; chạm lại: mở rộng ra cụm lớn hơn chứa nó. Khoanh (kéo một vòng): chọn cụm nhỏ nhất bao hết những gì nằm trong vòng.
 * Đại lượng chọn rồi: lời giải thích + giá trị sống (theo thanh trượt) ở đây, đối tượng tương ứng được làm nổi trên hình (họ engine tự vẽ từ `marks`).
 */

export interface TheoryState {
  th: Theory<unknown> | null;
  open: boolean;
  setOpen: (v: boolean) => void;
  active: string | null;
  setActive: (id: string | null) => void;
}

/** Trạng thái "Lý thuyết" của một mô hình: bộ công thức (nếu có), đang mở hay không, đại lượng đang chọn. */
export function useTheory(id: string, own = id): TheoryState {
  const th = useMemo(() => (quizTrial() ? null : theoryOf(own)), [own]);
  const [open, setOpenRaw] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  // đổi mô hình (vd. đổi chế độ của một engine) thì bỏ chọn cũ
  useEffect(() => setActive(null), [own]);
  const setOpen = useCallback((v: boolean) => {
    setOpenRaw(v);
    if (!v) setActive(null);
  }, []);
  // các đại lượng có hình đi kèm = bộ phận mà câu hỏi, AI, giọng nói làm nổi được
  const parts = useMemo(() => Object.entries(th?.terms ?? {}).filter(([, q]) => q.hl.length).map(([k, q]) => ({id: k, label: q.name, say: q.say})), [th]);
  useLiveModel(() => ({id, parts, mark: parts.length ? setActive : undefined}));
  return {th, open, setOpen, active, setActive};
}

/** Lí thuyết của hiện tượng đang mở, một hai câu; đang làm bài kiểm tra thì không nói trước. `key`: chế độ đang chọn. `liveState` quét cả mô hình nên không gọi theo từng khung hình. */
function useAbout(key: string): string {
  const v = useLiveVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => {
    if (quizTrial()) return '';
    const st = liveState();
    const id = st?.stories.find(storyOf);
    return st?.why ?? (id && storyOf(id)?.happen) ?? '';
  }, [v, key]);
}
const AboutLine = React.memo<{text: string}>(({text}) => <p data-testid="theory-about" className="text-[15px] leading-relaxed text-[#2B2823]"><MathText text={text} /></p>);
AboutLine.displayName = 'AboutLine';

/** Nút mở/đóng, đặt trong khu điều khiển; không hiện khi mô hình chưa có lí thuyết lẫn công thức. */
export const TheoryToggle: React.FC<{state: TheoryState; className?: string}> = ({state, className = ''}) => {
  if (!useAbout('') && !state.th) return null;
  return (
    <button type="button" data-testid="theory-toggle" aria-pressed={state.open} onClick={() => state.setOpen(!state.open)} className={`${BTN_GHOST} ${state.open ? '!border-[#B45309] !bg-[#FFF7E0] !text-[#7C3A06]' : ''} self-start ${className}`}>
      <span className="mr-1.5 font-serif text-sm italic">fx</span>Lý thuyết
    </button>
  );
};

const katexCache = new Map<string, string>();
function renderTex(tex: string): string {
  let h = katexCache.get(tex);
  if (h === undefined) {
    h = katex.renderToString(tex, {throwOnError: false, strict: 'ignore', output: 'html', trust: (c) => c.command === '\\htmlData'});
    katexCache.set(tex, h);
  }
  return h;
}
/** Phép thay số nhỏ (LaTeX không có đại lượng bọc). */
/** nhãn là chữ thường (tiếng Việt, có khoảng trắng) thì hiện dạng chú thích, không đưa vào KaTeX */
const plainSub = (sub: string) => !/[\\_^]/.test(sub) && (/\s/.test(sub) || /[^\x00-\x7F]/.test(sub));
const Sub: React.FC<{tex: string}> = ({tex}) => <span className="theory-sub" dangerouslySetInnerHTML={{__html: renderTex(tex.replace(/\\htmlData\{ft=\w+\}/g, ''))}} />;

const CSS = `
.theory-f{position:relative;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:pointer}
.theory-f .katex{font-size:1.32em}
[data-chalk-read] .theory-f .katex{font-size:1.1em}
.theory-lines{display:flex;flex-flow:row wrap;gap:8px}
.theory-lines>div{flex:1 1 auto;max-width:100%}
.theory-f [data-ft]{border-radius:6px;padding:7px 3px;margin:0 -3px;transition:background .12s,box-shadow .12s}
.theory-f [data-ft]:hover{background:rgba(245,158,11,.13)}
.theory-f [data-ft].ft-in{background:rgba(245,158,11,.17)}
.theory-f [data-ft].ft-on{background:rgba(245,158,11,.4);box-shadow:0 0 0 2px #F59E0B}
.theory-f [data-ft]:focus-visible{outline:2px solid #B45309;outline-offset:2px}
.theory-sub .katex{font-size:1em}
`;

const inTerm = (el: Element | null): HTMLElement | null => (el ? (el.closest('[data-ft]') as HTMLElement | null) : null);
/** el và các đại lượng bao quanh nó, từ trong ra ngoài */
const chainOf = (el: HTMLElement | null): HTMLElement[] => {
  const out: HTMLElement[] = [];
  let cur = el;
  while (cur) {
    out.push(cur);
    cur = cur.parentElement ? inTerm(cur.parentElement) : null;
  }
  return out;
};
const area = (r: DOMRect) => Math.max(0, r.width) * Math.max(0, r.height);

/** Một dòng công thức đã vẽ bằng KaTeX; khoanh/chạm xử lý ở đây. Chỉ vẽ lại khi dòng hoặc đại lượng đang chọn đổi (số sống không làm vẽ lại). */
const FormulaLines: React.FC<{lines: FLine[]; active: string | null; onActive: (id: string | null) => void}> = React.memo(({lines, active, onActive}) => {
  const root = useRef<HTMLDivElement>(null);
  const htmls = useMemo(() => lines.map((l) => renderTex(l.tex)), [lines]);
  const drag = useRef<{id: number; x: number; y: number; line: HTMLElement; box: DOMRect; pts: [number, number][]; lasso: boolean} | null>(null);
  const [lasso, setLasso] = useState<{line: number; d: string} | null>(null);

  // đánh dấu đại lượng đang chọn (và các đại lượng con của nó) trên DOM của KaTeX; gắn vai trò để bàn phím/đọc màn hình dùng được
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const els = Array.from(r.querySelectorAll<HTMLElement>('[data-ft]'));
    // cùng một đại lượng có thể xuất hiện ở nhiều dòng: tất cả các chỗ đó cùng sáng
    const sel = active ? els.filter((e) => e.dataset.ft === active) : [];
    for (const e of els) {
      const on = sel.includes(e);
      e.classList.toggle('ft-on', on);
      e.classList.toggle('ft-in', !on && sel.some((q) => q.contains(e)));
      if (!e.hasAttribute('tabindex')) {
        e.tabIndex = 0;
        e.setAttribute('role', 'button');
      }
      e.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }, [active, htmls]);

  // công thức dài thu chữ cho vừa dòng, không để bị cắt
  useLayoutEffect(() => {
    if (!root.current) return;
    for (const f of Array.from(root.current.querySelectorAll<HTMLElement>('.theory-f'))) {
      f.style.fontSize = '';
      if (f.scrollWidth > f.clientWidth) f.style.fontSize = `${Math.max(50, Math.floor((97 * (f.clientWidth - 24)) / (f.scrollWidth - 24)))}%`;
    }
  }, [htmls]);

  /** đại lượng dưới điểm (x, y): ưu tiên phần tử được chạm, nếu hụt thì đại lượng nhỏ nhất có khung (nới 8 px) chứa điểm */
  const pick = (target: EventTarget | null, x: number, y: number): HTMLElement | null => {
    const direct = target instanceof Element ? inTerm(target) : null;
    if (direct) return direct;
    const r = root.current;
    if (!r) return null;
    let best: HTMLElement | null = null;
    let bestA = Infinity;
    for (const e of Array.from(r.querySelectorAll<HTMLElement>('[data-ft]'))) {
      const b = e.getBoundingClientRect();
      if (x >= b.left - 8 && x <= b.right + 8 && y >= b.top - 8 && y <= b.bottom + 8) {
        const a = area(b);
        if (a < bestA) {
          best = e;
          bestA = a;
        }
      }
    }
    return best;
  };

  const tap = (el: HTMLElement | null) => {
    if (!el) return;
    const chain = chainOf(el);
    const at = active ? chain.findIndex((e) => e.dataset.ft === active) : -1;
    if (at < 0) return onActive(chain[0].dataset.ft ?? null);
    const next = chain[at + 1];
    onActive(next ? next.dataset.ft ?? null : null);
  };

  const finishLasso = (d: NonNullable<typeof drag.current>) => {
    const xs = d.pts.map((q) => q[0]);
    const ys = d.pts.map((q) => q[1]);
    const L = Math.min(...xs);
    const Rr = Math.max(...xs);
    const Tt = Math.min(...ys);
    const Bb = Math.max(...ys);
    const cands = Array.from(d.line.querySelectorAll<HTMLElement>('[data-ft]')).filter((e) => {
      const b = e.getBoundingClientRect();
      const a = area(b);
      if (a <= 0) return false;
      const ox = Math.max(0, Math.min(b.right, Rr) - Math.max(b.left, L));
      const oy = Math.max(0, Math.min(b.bottom, Bb) - Math.max(b.top, Tt));
      return (ox * oy) / a >= 0.6;
    });
    if (!cands.length) return;
    // cụm nhỏ nhất bao hết các đại lượng nằm trong vòng; không có thì lấy đại lượng lớn nhất trong vòng
    const all = cands.filter((e) => cands.every((o) => e.contains(o)));
    const pickEl = all.length ? all.reduce((a, b) => (area(a.getBoundingClientRect()) <= area(b.getBoundingClientRect()) ? a : b)) : cands.reduce((a, b) => (area(a.getBoundingClientRect()) >= area(b.getBoundingClientRect()) ? a : b));
    onActive(pickEl.dataset.ft ?? null);
  };

  const onDown = (e: React.PointerEvent, lineEl: HTMLElement) => {
    if (e.button !== undefined && e.button > 0) return;
    drag.current = {id: e.pointerId, x: e.clientX, y: e.clientY, line: lineEl, box: lineEl.getBoundingClientRect(), pts: [[e.clientX, e.clientY]], lasso: false};
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      /* jsdom / trình duyệt cũ */
    }
  };
  const onMove = (e: React.PointerEvent, line: number) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.pts.push([e.clientX, e.clientY]);
    if (!d.lasso && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) d.lasso = true;
    if (d.lasso) setLasso({line, d: d.pts.map((q, i) => `${i ? 'L' : 'M'}${(q[0] - d.box.left).toFixed(1)},${(q[1] - d.box.top).toFixed(1)}`).join('')});
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setLasso(null);
    if (!d || d.id !== e.pointerId) return;
    if (d.lasso) finishLasso(d);
    else tap(pick(e.target, e.clientX, e.clientY));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const el = inTerm(e.target as Element);
      if (el) {
        e.preventDefault();
        tap(el);
      }
    } else if (e.key === 'Escape') onActive(null);
  };

  return (
    <div ref={root} className="theory-lines" onKeyDown={onKey}>
      {lines.map((l, i) => (
        <div key={i} className="flex flex-col gap-0.5">
          {l.title && <span className="text-[11px] font-medium text-[#5A5548]">{l.title}</span>}
          <div
            data-testid={`theory-line-${i}`}
            className="theory-f overflow-x-auto overflow-y-hidden rounded-xl border border-[#1D1B16]/12 bg-white px-3 py-2.5"
            onPointerDown={(e) => onDown(e, e.currentTarget)}
            onPointerMove={(e) => onMove(e, i)}
            onPointerUp={onUp}
            onPointerCancel={() => {
              drag.current = null;
              setLasso(null);
            }}
          >
            <span dangerouslySetInnerHTML={{__html: htmls[i]}} />
            {lasso?.line === i && (
              <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
                <path d={lasso.d} fill="rgba(245,158,11,.12)" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 6" />
              </svg>
            )}
          </div>
        </div>
      ))}
    </div>
  );
});
FormulaLines.displayName = 'FormulaLines';

/** Khung công thức đầy đủ: dòng công thức + thẻ giải thích của đại lượng đang chọn. `note`: lời nhắc thêm (vd. đang xem 3D); `params`: thanh trượt của mô hình, để biết đại lượng nào do đề cho. */
export const TheoryPanel: React.FC<{state: TheoryState; ctx: FCtx; note?: React.ReactNode; params?: PresetParam[]}> = ({state, ctx, note, params}) => {
  const {th, active, setActive} = state;
  const term = th && active ? th.terms[active] : undefined;
  const val0 = valueOf(term, ctx);
  // dựng từ đề: chỉ nêu ý nghĩa và công thức, giá trị phải tính thì để học sinh tính
  const veil = useVeil();
  const val = veil && val0 && veilText(fmtVal(val0), echoOf(term!.name, veil, params, ctx.p), true).includes('?') ? null : val0;
  const ids = th ? hlIds(th, active) : [];
  // dòng có điều kiện (theo chế độ của mô hình): chỉ giữ dòng đang áp dụng; khóa theo chỉ số để khối KaTeX không vẽ lại khi số sống đổi
  const shown = th ? th.lines.map((l, i) => (!l.when || l.when(ctx) ? i : -1)).filter((i) => i >= 0) : [];
  const shownKey = shown.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lines = useMemo(() => (th ? shown.map((i) => th.lines[i]) : []), [th, shownKey]);
  // đại lượng đang chọn mà dòng chứa nó bị ẩn (đổi chế độ) thì bỏ chọn
  useEffect(() => {
    if (active && th && !lines.some((l) => l.tex.includes(`ft=${active}}`))) setActive(null);
  }, [active, lines, th, setActive]);
  const about = useAbout(JSON.stringify(ctx.s));
  if ((!th && !about) || !state.open) return null;
  return (
    <section data-testid="theory-panel" data-active={active ?? ''} aria-label="Lí thuyết và công thức" className="flex flex-col gap-2.5 rounded-2xl border border-[#B45309]/30 bg-[#FFFBF0] p-3.5 text-[#1D1B16]">
      <style>{CSS}</style>
      <header className="flex items-center gap-2">
        <b className="text-sm text-[#7C3A06]">{lines.length ? 'Lí thuyết và công thức' : 'Lí thuyết'}</b>
        {active && (
          <button type="button" data-testid="theory-clear" onClick={() => setActive(null)} className="ml-auto min-h-[36px] rounded-lg border border-[#1D1B16]/20 bg-white px-3 text-xs font-medium text-[#1D1B16]">
            Bỏ chọn
          </button>
        )}
      </header>
      {about && <AboutLine text={about} />}
      {term ? (
        <div data-testid="theory-explain" aria-live="polite" className="rounded-xl border border-[#B45309]/35 bg-white px-3.5 py-3 text-[13px] leading-relaxed text-[#2B2823] shadow-sm">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <b data-testid="theory-name" className="text-[14px] text-[#7C3A06]">{term.name}</b>
            {val && (
              <span data-testid="theory-value" className="flex flex-wrap items-baseline gap-x-1.5 font-mono text-[13px] tabular-nums">
                {val.sub && !plainSub(val.sub) && <Sub tex={`= ${val.sub}`} />}
                <span>=</span>
                <b className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[#7C3A06]">{fmtVal(val)}</b>
                {val.sub && plainSub(val.sub) && <span className="font-sans text-[12px] text-[#78716C]">({val.sub})</span>}
              </span>
            )}
          </div>
          <p data-testid="theory-say" className="mt-1">{term.say}</p>
          <p className="mt-1.5 text-[11px] text-[#5A5548]" data-testid="theory-hint">
            {ids.length ? 'Đã làm nổi trên hình (viền vàng). ' : 'Đây là hệ số, không có vật riêng trên hình. '}
            {note}
          </p>
        </div>
      ) : th && (
        <p data-testid="theory-explain" className="text-[12px] leading-snug text-[#5A5548]">
          {th.intro ?? 'Chạm hoặc khoanh (kéo một vòng) vào một đại lượng trong công thức để xem ý nghĩa và thấy nó trên hình. Chạm lần nữa để chọn cả cụm chứa nó.'}
        </p>
      )}
      {lines.length > 0 && <FormulaLines lines={lines} active={active} onActive={setActive} />}
    </section>
  );
};
