'use client';

import React from 'react';
import type {CareState, Mishap} from '../../utils/lab/hands/mishap';
import {IncidentFigure} from './incidentFigures';

/**
 * Thẻ sự cố: HÌNH động so cách làm sai với cách làm đúng, rồi các việc phải làm NGAY (học sinh tự tay làm trên bàn, thẻ tự đánh dấu khi xong).
 * Lời giải thích dài để trong mục mở ra. Là một dải thấp ở khoảng tường trống phía trên, không che dụng cụ và chỗ đang xử lí.
 */
export const IncidentCard: React.FC<{m: Mishap | null; onClose: () => void; onReset?: () => void; care?: CareState | null; onReplay?: () => void}> = ({m, onClose, onReset, care, onReplay}) => {
  if (!m) return null;
  const danger = m.level === 'danger';
  const steps = care?.id === m.id ? care.steps : [];
  const cur = care && steps.length ? steps[care.done] : undefined;
  const over = steps.length > 0 && !cur;
  return (
    <aside data-avoid-labels role="alertdialog" aria-labelledby="incident-title" data-testid="incident" data-id={m.id} data-level={m.level} className={`absolute inset-x-4 top-[60px] z-20 max-h-[calc(100%-6rem)] overflow-auto rounded-2xl border-2 bg-[#FBF9F4]/95 text-xs leading-snug text-[#1D1B16] shadow-2xl backdrop-blur lg:left-[min(27rem,34%)] lg:right-[160px] ${over ? 'border-[#1F7A4D]' : danger ? 'border-[#C4261A]' : 'border-[#E3B341]'}`}>
      <div className="flex flex-wrap items-stretch gap-3 p-2.5">
        <div className="w-full shrink-0 sm:w-[290px]">
          <IncidentFigure id={m.id} />
        </div>
        <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
          <b id="incident-title" className={`flex items-center gap-1.5 text-sm font-bold ${over ? 'text-[#1F7A4D]' : danger ? 'text-[#C4261A]' : 'text-[#7A5600]'}`}>
            <span aria-hidden>{over ? '✓' : '⚠'}</span>
            {over ? 'Đã xử lí' : danger ? 'Sự cố' : 'Sai quy trình'}: {m.title}
          </b>
          {steps.length > 0 && (
            <ol data-testid="incident-steps" className="flex flex-wrap gap-1">
              {steps.map((s, i) => (
                <li key={s.t} aria-current={i === care!.done ? 'step' : undefined} className={`rounded-full px-2.5 py-0.5 font-semibold ${i < care!.done ? 'bg-[#1F7A4D]/[.12] text-[#1F7A4D]' : i === care!.done ? 'bg-[#C4261A] text-white' : 'bg-[#1D1B16]/[.07] text-[#4B473D]'}`}>
                  {i < care!.done ? '✓' : `${i + 1}.`} {s.t}
                </li>
              ))}
            </ol>
          )}
          {cur && <p>{cur.how}</p>}
          {cur && (
            <span aria-hidden className="block h-1.5 shrink-0 overflow-hidden rounded-full bg-[#1D1B16]/10">
              <span className="block h-full rounded-full bg-[#1F7A4D]" style={{width: `${Math.round(care!.part * 100)}%`}} />
            </span>
          )}
          {!!care?.note && steps.length > 0 && (
            <p role="status" data-testid="incident-note" className={`font-semibold ${over ? 'text-[#1F7A4D]' : 'text-[#C4261A]'}`}>
              {care.note}
            </p>
          )}
          <details>
            <summary className="cursor-pointer py-0.5 font-semibold underline decoration-dotted">Vì sao và cách phòng tránh</summary>
            <p data-testid="incident-what">{m.what}</p>
            <p data-testid="incident-real" className="mt-1">
              <b>Ngoài đời: </b>
              {m.real}
            </p>
            <p data-testid="incident-avoid" className="mt-1">
              <b>Phòng tránh: </b>
              {m.avoid}
            </p>
          </details>
        </div>
        <div className="flex shrink-0 flex-wrap content-start gap-1.5 sm:w-[112px] sm:flex-col">
          <button type="button" data-testid="incident-ok" onClick={onClose} className="min-h-[44px] rounded-full border border-[#1D1B16] bg-[#1D1B16] px-3 font-semibold text-[#F3EFE6]">
            Đã hiểu
          </button>
          {onReplay && (
            <button type="button" data-testid="incident-replay" onClick={onReplay} className="min-h-[44px] rounded-full border border-[#1D1B16]/25 bg-white px-3 font-semibold">
              Xem lại chậm
            </button>
          )}
          {onReset && (
            <button type="button" data-testid="incident-reset" onClick={() => { onReset(); onClose(); }} className="min-h-[44px] rounded-full border border-[#1D1B16]/25 bg-white px-3 font-semibold">
              Làm lại
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};

/** vị trí các giọt trên tầm nhìn (phần trăm khung), cố định để không nhảy khi vẽ lại */
const DROPS = Array.from({length: 22}, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {x: 6 + r(1) * 88, y: 4 + r(2) * 74, s: 10 + r(3) * 30, d: 2.5 + r(4) * 5, run: 20 + r(5) * 90};
});
/**
 * Tầm nhìn của chính người làm thí nghiệm sau khi hóa chất bắn lên: đeo kính thì giọt dính và chảy trên mặt kính, mắt không sao;
 * không đeo thì nhìn nhòe, đỏ, tối dần ở rìa cho tới khi rửa mắt đủ lâu.
 */
export const EyeView: React.FC<{care: CareState | null}> = ({care}) => {
  if (!care || care.eye === 'ok') return null;
  const hit = care.eye === 'hit';
  const left = hit ? 1 - care.part : 1;
  return (
    <div data-testid="eye-view" data-eye={care.eye} aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <style>{'@keyframes eyerun{from{transform:translateY(0) scaleY(1)}to{transform:translateY(var(--run)) scaleY(1.5)}}@keyframes eyein{from{opacity:0}}@keyframes eyesting{50%{filter:brightness(.72)}}@keyframes rinse{from{background-position:0 0}to{background-position:0 160px}}'}</style>
      {hit && (
        <>
          {/* chậm 0,9 giây: kịp nhìn thấy acid phụt lên rồi mới trúng mắt */}
          <div className="absolute inset-0" style={{animation: 'eyein .35s .9s both', backdropFilter: `blur(${(9 * left).toFixed(1)}px) saturate(${1 - 0.3 * left})`}} />
          <div className="absolute inset-0" style={{opacity: left, animation: 'eyein .35s .9s both, eyesting 1.1s 1.3s ease-in-out infinite', background: 'radial-gradient(ellipse at 50% 45%, rgba(214,60,40,.16) 0%, rgba(196,38,26,.42) 60%, rgba(60,6,4,.86) 100%)'}} />
          {care.part > 0 && <div className="absolute inset-0" style={{opacity: 0.55, animation: 'rinse .5s linear infinite', backgroundSize: '100% 160px', background: 'repeating-linear-gradient(178deg, rgba(190,225,245,.0) 0 26px, rgba(214,238,250,.55) 34px, rgba(190,225,245,0) 52px)'}} />}
          <p className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-[#1D1B16]/85 px-5 py-2 text-sm font-semibold text-white">{care.part > 0 ? `Đang rửa mắt: ${Math.round(care.part * 15)} / 15 phút` : 'Hóa chất trúng mắt! Lấy bình rửa mắt'}</p>
        </>
      )}
      {!hit && (
        <>
          <div className="absolute inset-0" style={{boxShadow: 'inset 0 0 90px 46px rgba(30,60,120,.38)', borderRadius: '9% / 14%'}} />
          {DROPS.map((d, i) => (
            <span key={i} className="absolute rounded-[50%_50%_48%_48%]" style={{left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s * 1.15, ['--run' as string]: `${d.run}px`, animation: `eyerun ${d.d}s ease-in forwards`, background: 'radial-gradient(circle at 34% 28%, rgba(255,255,255,.9) 0 7%, rgba(255,255,255,.08) 24%, rgba(214,204,130,.14) 64%, rgba(50,46,16,.4) 100%)', boxShadow: '0 1px 3px rgba(0,0,0,.18)', backdropFilter: 'blur(2px)'}} />
          ))}
          <p className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-[#1F7A4D]/90 px-5 py-2 text-sm font-semibold text-white">Kính bảo hộ đã chặn các giọt bắn: mắt an toàn</p>
        </>
      )}
    </div>
  );
};
