'use client';

import React, {Suspense, useEffect, useRef, useState} from 'react';
import type {ProcessData, ProcessFrame, ProcessItem} from '../../utils/presets/types';
import {usePrefersReducedMotion} from '../visualKit';
import {StageBackdrop, canWebGL, renderShape} from './SceneLab';
import {TheoryPanel, TheoryToggle, useTheory} from './TheoryPanel';
import {introOf, useNarration} from './Narration';
import {marksOf} from '../../utils/formulas';
import type {FlowMark} from '../../utils/formulas/engines18';

/** Chuỗi bước có bản 3D thật; bản SVG luôn còn làm dự phòng. */
export const PROCESS_3D = new Set(['BIO_MITOSIS']);
const Organ3D = React.lazy(() => import('./Organ3D'));

/** Khung hiệu lực ở bước `step`: khung cuối có at ≤ step; chưa có khung nào thì ẩn. */
export function frameAt(item: ProcessItem, step: number): (ProcessFrame & {o: number}) | null {
  let f: ProcessFrame | null = null;
  for (const fr of item.frames) if (fr.at <= step) f = fr;
  return f ? {...f, o: f.o ?? 1} : null;
}

/** Chuỗi bước/chu trình: các vật xuất hiện, di chuyển, đổi nhãn/màu theo bước; chạy tay hoặc tự động. */
export const ProcessSteps: React.FC<{id: string; data: ProcessData}> = ({id, data}) => {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduced = usePrefersReducedMotion();
  const has3d = PROCESS_3D.has(id);
  const [in3d, setIn3d] = useState(false);
  useEffect(() => {
    if (has3d && canWebGL()) setIn3d(true);
  }, [has3d]);
  const last = data.steps.length - 1;
  // Công thức liên quan: chạm đại lượng thì nhảy tới bước có hình đó và khoanh các vật liên quan
  const thP = useTheory(id);
  useNarration(introOf(id, [`Quá trình có ${data.steps.length} bước: ${data.steps.map((x) => x.title).join('; ')}`, data.note]), [['Bước', `thứ ${step + 1} trên ${data.steps.length}. ${data.steps[step].title}. ${data.steps[step].body}`]]);
  const hl = thP.active && thP.th ? marksOf<FlowMark>(thP.th as never, thP.active, {p: {}, s: {}, t: step}) : [];
  const hlIds = new Set(hl.flatMap((q) => q.ids));
  useEffect(() => {
    const at = hl.find((q) => q.step !== undefined)?.step;
    if (at !== undefined) setStep(at);
  }, [thP.active]); // eslint-disable-line react-hooks/exhaustive-deps
  const swipe = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setStep((s) => (s >= last ? s : s + 1)), 2600);
    return () => clearInterval(t);
  }, [playing, last]);
  useEffect(() => {
    if (step >= last) setPlaying(false);
  }, [step, last]);

  const [vw, vh] = data.viewBox;
  const trans = reduced ? 'none' : 'transform 0.7s ease, opacity 0.5s ease';
  return (
    <div className="p-4 flex flex-wrap items-start gap-3" data-testid="process-steps" data-preset={id} data-step={step}>
      <div className="flex-[3_1_320px] min-w-0 flex flex-col gap-3">
      {has3d && (
        <div className="flex gap-1 self-end" data-testid="process-view-toggle">
          {[true, false].map((on) => (
            <button key={String(on)} type="button" aria-pressed={in3d === on} onClick={() => setIn3d(on)} className={`min-h-[30px] rounded-full border px-3.5 text-xs font-medium ${in3d === on ? 'border-[#1D1B16] bg-[#1D1B16] text-[#F3EFE6]' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}>
              {on ? '3D' : '2D'}
            </button>
          ))}
        </div>
      )}
      {has3d && in3d ? (
        <Suspense fallback={<div className="w-full aspect-[560/340] rounded-2xl border border-[#1D1B16]/15 bg-[#EEEAE0]" />}>
          <Organ3D id={id} p={{step}} s={{}} onFail={() => setIn3d(false)} />
        </Suspense>
      ) : (
      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        data-testid="process-stage"
        className="w-full rounded-2xl border border-[#1D1B16]/15 select-none"
        style={{touchAction: 'pan-y'}}
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          // vuốt ngang trên hình: sang bước kế (vuốt trái) hoặc bước trước (vuốt phải)
          const dx = e.clientX - (swipe.current ?? e.clientX);
          swipe.current = null;
          if (Math.abs(dx) > 48) setStep((s) => Math.min(last, Math.max(0, s + (dx < 0 ? 1 : -1))));
        }}
      >
        <StageBackdrop vw={vw} vh={vh} night={false} id={`ps${id.replace(/\W/g, '')}`} />
        {data.items.map((it) => {
          const f = frameAt(it, step);
          const x = f?.x ?? it.frames[0]?.x ?? 0;
          const y = f?.y ?? it.frames[0]?.y ?? 0;
          const label = f?.label ?? it.label;
          const fill = f?.fill ?? it.fill;
          const w = it.w ?? 0;
          const h = it.h ?? 0;
          const rot = (f ?? it.frames[0])?.rot ?? 0;
          const sc = (f ?? it.frames[0])?.scale ?? 1;
          const shapes = f?.shapes ?? it.shapes;
          const anchor = it.anchor ?? (it.kind === 'text' ? 'start' : 'middle');
          return (
            <g
              key={it.id}
              data-testid={`process-item-${it.id}`}
              data-x={x}
              data-y={y}
              data-o={f ? f.o : 0}
              data-label={label ?? ''}
              data-rot={rot}
              style={{transform: `translate(${x}px, ${y}px)${rot ? ` rotate(${rot}deg)` : ''}${sc !== 1 ? ` scale(${sc})` : ''}`, transformOrigin: '0 0', opacity: f ? f.o : 0, transition: trans}}
              pointerEvents="none"
            >
              {hlIds.has(it.id) && f && <circle r={Math.max(18, (it.r ?? 0) + 8, Math.min(60, Math.max(w, h) / 2 + 8))} cx={it.kind === 'rect' || it.kind === 'pill' ? w / 2 : 0} cy={it.kind === 'rect' || it.kind === 'pill' ? h / 2 : 0} fill="none" stroke="#D9481C" strokeWidth="3" strokeDasharray="6 4" data-testid="process-hl" />}
              {it.kind === 'circle' && <circle r={it.r ?? 10} fill={fill} stroke={it.stroke} strokeWidth="2" style={{filter: 'drop-shadow(0 2px 2px rgba(29,27,22,.18))'}} />}
              {(it.kind === 'rect' || it.kind === 'pill') && <rect width={w} height={h} rx={it.kind === 'pill' ? h / 2.4 : 6} fill={fill} stroke={it.stroke} strokeWidth="2" style={{filter: 'drop-shadow(0 2px 2px rgba(29,27,22,.18))'}} />}
              {it.kind === 'shapes' && shapes?.map((sh, i) => renderShape(sh, i))}
              {label && (
                <text
                  x={it.kind === 'shapes' ? it.lx ?? 0 : it.kind === 'text' ? 0 : it.kind === 'circle' ? 0 : w / 2}
                  y={it.kind === 'shapes' ? it.ly ?? 0 : it.kind === 'text' ? 0 : it.kind === 'circle' ? 4 : h / 2 + 4}
                  textAnchor={anchor}
                  fontSize={it.size ?? 12}
                  fontWeight="600"
                  fill={it.kind === 'text' || it.kind === 'shapes' ? it.fill : '#292524'}
                  stroke={it.kind === 'text' || it.kind === 'shapes' ? '#FBF9F4' : undefined}
                  strokeWidth={it.kind === 'text' || it.kind === 'shapes' ? 3 : undefined}
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button data-testid="process-prev" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} className="inline-flex items-center justify-center min-h-[44px] rounded-[10px] border border-[#1D1B16]/25 bg-white px-3.5 text-xs font-medium text-[#1D1B16] disabled:opacity-40">← Bước trước</button>
        <button data-testid="process-next" disabled={step === last} onClick={() => setStep((s) => Math.min(last, s + 1))} className="inline-flex items-center justify-center min-h-[44px] rounded-[10px] bg-[#1D1B16] px-4 text-xs font-medium text-[#F3EFE6] disabled:opacity-40">Bước tiếp →</button>
        <button data-testid="process-play" onClick={() => { if (step >= last) setStep(0); setPlaying((v) => !v); }} className="inline-flex items-center justify-center min-h-[44px] rounded-[10px] border border-[#1D1B16]/25 bg-white px-3.5 text-xs font-medium text-[#1D1B16] disabled:opacity-40">{playing ? '⏸ Dừng' : '▶ Tự chạy'}</button>
        <span className="text-xs text-stone-500 ml-auto">Bước {step + 1}/{data.steps.length}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1D1B16]/10" role="progressbar" aria-valuemin={1} aria-valuemax={data.steps.length} aria-valuenow={step + 1}>
        <div className="h-full rounded-full bg-[#D9481C]" style={{width: `${((step + 1) / data.steps.length) * 100}%`, transition: reduced ? 'none' : 'width .5s ease'}} />
      </div>

      </div>
      <div className="flex-[2_1_260px] min-w-0 flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5" data-testid="process-list">
        {data.steps.map((s, i) => (
          <li key={s.title}>
            <button
              data-testid={`process-step-${i}`}
              onClick={() => setStep(i)}
              className={`w-full text-left rounded-lg px-3 py-2 border text-xs transition ${i === step ? 'bg-white border-[#1D1B16]/45 shadow-sm' : 'bg-transparent border-[#1D1B16]/10 opacity-75'}`}
            >
              <b className="text-stone-900">{i + 1}. {s.title}</b>
              {i === step && <span className="block mt-1 text-stone-700 leading-relaxed">{s.body}</span>}
            </button>
          </li>
        ))}
      </ol>
      <div className="flex"><TheoryToggle state={thP} /></div>
      <TheoryPanel state={thP} ctx={{p: {}, s: {}, t: step}} />
      {data.note && <p className="text-[11px] text-stone-500">{data.note}</p>}
      </div>
    </div>
  );
};
