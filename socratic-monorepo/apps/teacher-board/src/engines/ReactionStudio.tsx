'use client';
/**
 * "Phòng phản ứng" cho mọi phương trình hóa học trên bảng (CHEM_BALANCE_SCALE):
 *  - Thí nghiệm: hoạt ảnh thí nghiệm mô phỏng (màu dung dịch, kết tủa, khí, kim loại bám, lửa, nhiệt kế) + hiện tượng + sản phẩm;
 *  - Cân bằng: cân đĩa đếm nguyên tử theo thanh trượt hệ số (như trước);
 *  - Tính chất: tính chất vật lí, hóa học của từng chất và các phản ứng khác của chất đó (bấm để xem).
 * Phương án điều kiện khác (đặc/loãng, dư/thiếu…) hiện thành nút để chuyển ngay.
 */
import React, {Suspense, useEffect, useMemo, useRef, useState} from 'react';
import {Play, RotateCcw, FlaskConical, Scale, BookOpen, Flame, Thermometer, Box, ExternalLink} from 'lucide-react';
import type {SimulationBlueprint} from '@socratic/types';
import {setupHiDpiCanvas} from './visualKit';
import {drawEquationScale} from './chemEquationDraw';
import {drawExperiment} from './reactionExperimentDraw';
import type {EquationMeta} from '../utils/chemBalanceBlueprint';
import {condLabel, entriesWith, fromEntry, reactionFromEntryId, type ReactionResult} from '../utils/chemReact/complete';
import {pretty} from '../utils/chemReact/visual';
import {substance} from '../utils/chemReact/substances';
import {hexOf} from '../utils/chemReact/colors';
import {propertyCard} from '../utils/chemReact/properties';
import {parseFormula, sideCounts} from '../utils/chemEquation';

interface Props {
  blueprint: SimulationBlueprint;
  params: Record<string, number>;
}

type Tab = 'exp' | 'bal' | 'prop';
/** three.js chỉ tải khi bật 3D */
const ReactionScene3D = React.lazy(() => import('./families/ReactionScene3D'));
/** mô hình chuyên đề có sẵn: bài thực hành mở ở /lab, còn lại /xem */
const modelHref = (id: string) => (id === 'CHEM_EQUILIBRIUM_TITRATION' ? `/lab?bai=${id}` : `/xem?id=${id}`);
const W = 620;
const H = 300;

function Formula({f, coef}: {f: string; coef?: number | string | null}) {
  const show = typeof coef === 'string' ? coef : coef && coef > 1 ? String(coef) : '';
  return (
    <span className="whitespace-nowrap">
      {show ? <b className="mr-0.5 text-[#C2410C]">{show}</b> : null}
      {pretty(f)}
    </span>
  );
}

function Equation({r, showCoefs}: {r: ReactionResult; showCoefs: boolean}) {
  // polime: hệ số chữ "n", "2n" luôn hiện (là một phần cách viết); còn lại theo nút "hiện hệ số"
  const c = (i: number) => (r.coefText ? r.coefText[i] : showCoefs && r.coefs ? r.coefs[i] : undefined);
  const nL = r.left.length;
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[17px] font-semibold text-[#2B2823]">
      {r.left.map((f, i) => (
        <React.Fragment key={`l${f}`}>
          {i > 0 && <span className="text-stone-400">+</span>}
          <Formula f={f} coef={c(i)} />
        </React.Fragment>
      ))}
      <span className="mx-1 inline-flex flex-col items-center leading-none">
        <span className="text-[10px] font-medium text-stone-500">{condLabel(r.cond) || '\u00a0'}</span>
        <span className="text-stone-500">{r.none ? '↛' : '⟶'}</span>
      </span>
      {r.none ? (
        <span className="text-[14px] font-medium text-amber-700">không phản ứng</span>
      ) : r.test ? (
        <span className="text-[14px] font-medium text-violet-700">hiện tượng màu (phản ứng nhận biết)</span>
      ) : (
        r.right.map((f, i) => (
          <React.Fragment key={`r${f}`}>
            {i > 0 && <span className="text-stone-400">+</span>}
            <Formula f={f} coef={c(nL + i)} />
            {substance(f)?.state === 'g' && f !== 'H2O' && <span className="-ml-1 text-sky-600">↑</span>}
            {r.visual.ppt?.formula === f && <span className="-ml-1 text-amber-700">↓</span>}
          </React.Fragment>
        ))
      )}
    </div>
  );
}

const stateTag = (r: ReactionResult, f: string) => {
  const s = substance(f);
  if (r.visual.ppt?.formula === f) return 'kết tủa';
  if (r.visual.deposit?.formula === f) return 'kim loại bám';
  if (!s) return '';
  if (s.state === 'g') return 'khí';
  if ((r.visual.setup === 'heat' || r.visual.setup === 'burn') && s.state !== 'l') return 'rắn';
  if (s.state === 'aq' || s.soluble === 'tan') return 'tan (dung dịch)';
  if (s.state === 'l') return 'lỏng';
  return 'rắn';
};

function Swatch({f}: {f: string}) {
  const s = substance(f);
  const name = s ? (s.state === 'aq' ? (s.aqColor ?? s.color) : s.color) : 'không màu';
  const hex = hexOf(name);
  return <span title={name} className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-stone-300" style={{background: hex ?? 'repeating-linear-gradient(45deg,#fff,#fff 2px,#E7E5E4 2px,#E7E5E4 4px)'}} />;
}

function AtomTable({r}: {r: ReactionResult}) {
  if (!r.coefs || r.none) return null;
  const nL = r.left.length;
  const L = sideCounts(r.left.map((f) => parseFormula(f)!), r.coefs.slice(0, nL));
  const R = sideCounts(r.right.map((f) => parseFormula(f)!), r.coefs.slice(nL));
  const els = [...new Set([...Object.keys(L), ...Object.keys(R)])];
  return (
    <table className="mt-2 text-[12px]">
      <thead>
        <tr className="text-stone-500">
          <th className="pr-4 text-left font-medium">Nguyên tố</th>
          <th className="pr-4 text-left font-medium">Vế trái</th>
          <th className="text-left font-medium">Vế phải</th>
        </tr>
      </thead>
      <tbody>
        {els.map((e) => (
          <tr key={e}>
            <td className="pr-4 font-semibold">{e}</td>
            <td className="pr-4">{L[e] ?? 0}</td>
            <td>{R[e] ?? 0}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const ReactionStudio: React.FC<Props> = ({blueprint, params}) => {
  const meta = blueprint.meta as unknown as EquationMeta;
  const base = meta.reaction ?? null;
  const [override, setOverride] = useState<ReactionResult | null>(null);
  const r = override ?? base;
  const givenEq = !!base && !base.predicted && !override;
  const [tab, setTab] = useState<Tab>(base && (base.predicted || base.none) ? 'exp' : 'bal');
  const [showCoefs, setShowCoefs] = useState(!givenEq);
  const [openProp, setOpenProp] = useState<string | null>(null);
  const expRef = useRef<HTMLCanvasElement | null>(null);
  const balRef = useRef<HTMLCanvasElement | null>(null);
  const startRef = useRef<number>(0);
  const [runKey, setRunKey] = useState(0);
  const [in3d, setIn3d] = useState(false);

  useEffect(() => setOverride(null), [blueprint]);

  const expLabels = useMemo(() => {
    if (!r) return {start: '', added: undefined as string | undefined};
    const start = r.visual.setup === 'burn' ? (r.left.filter((f) => f !== 'O2' && f !== 'Cl2').map(pretty).join(' + ') || pretty(r.left[0])) : r.left.filter((f) => f !== r.visual.solid?.formula && f !== r.visual.gasIn?.formula).slice(0, 1).map((f) => (substance(f)?.state === 'aq' ? `dd ${pretty(f)}` : pretty(f)))[0] ?? (r.visual.solid ? pretty(r.visual.solid.formula) : '');
    const added = r.visual.setup === 'burn' ? `bình khí ${pretty(r.left.find((f) => f === 'O2' || f === 'Cl2') ?? 'O2')}` : r.visual.drop ? `dd ${pretty(r.visual.drop.formula)}` : undefined;
    return {start, added};
  }, [r]);

  // hoạt ảnh thí nghiệm
  useEffect(() => {
    if (tab !== 'exp' || !r || in3d) return;
    const canvas = expRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setupHiDpiCanvas(canvas, ctx, W, H);
    startRef.current = performance.now();
    let id = 0;
    const loop = () => {
      const t = (performance.now() - startRef.current) / 1000;
      drawExperiment(ctx, W, H, r.visual, t, {start: expLabels.start, added: expLabels.added}, r.none);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [tab, r, runKey, in3d, expLabels]);

  // cân đĩa
  useEffect(() => {
    if (tab !== 'bal' || override) return;
    const canvas = balRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setupHiDpiCanvas(canvas, ctx, 620, 340);
    ctx.fillStyle = '#FCFBF9';
    ctx.fillRect(0, 0, 620, 340);
    drawEquationScale(ctx, 620, 340, meta, params);
  }, [tab, override, meta, params]);

  const substances = useMemo(() => (r ? [...new Set([...r.left, ...r.right])] : meta.species.map((s) => s.formula)), [r, meta]);

  const tabBtn = (id: Tab, icon: React.ReactNode, text: string) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] transition ${tab === id ? 'border-[#1D1B16]/40 bg-[#FBF9F4] font-semibold text-[#1D1B16] shadow-xs' : 'border-[#E6E4DD] bg-white text-stone-600 hover:bg-stone-50'}`}
    >
      {icon}
      {text}
    </button>
  );

  const pick = (res: ReactionResult | null) => {
    if (!res) return;
    setOverride(res);
    setShowCoefs(true);
    setTab('exp');
    setRunKey((k) => k + 1);
  };

  return (
    <div className="flex w-full flex-col gap-2" data-testid="reaction-studio">
      {r ? (
        <div className="flex flex-col gap-1 px-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Equation r={r} showCoefs={showCoefs} />
            {!r.none && r.coefs && (
              <label className="flex items-center gap-1 text-[11px] text-stone-500">
                <input type="checkbox" checked={showCoefs} onChange={(e) => setShowCoefs(e.target.checked)} /> hiện hệ số cân bằng
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="rounded-full bg-[#F2F0EA] px-2 py-0.5 font-medium text-stone-700">{r.kind}</span>
            {r.predicted && !r.none && <span className="rounded-full bg-orange-50 px-2 py-0.5 text-orange-800">sản phẩm do bảng hoàn thành{r.source === 'rule' ? ' theo quy luật' : ''}</span>}
            {r.added.length > 0 && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-800">thêm {r.added.map(pretty).join(', ')} cho đủ phương trình</span>}
            {r.dH != null && !r.none && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${r.dH < 0 ? 'bg-red-50 text-red-800' : 'bg-blue-50 text-blue-800'}`}>
                {r.dH < 0 ? <Flame className="h-3 w-3" /> : <Thermometer className="h-3 w-3" />}ΔH ≈ {r.dH.toLocaleString('vi-VN')} kJ
              </span>
            )}
            {override && (
              <button type="button" className="underline text-stone-600" onClick={() => setOverride(null)}>
                ← về phản ứng đã viết
              </button>
            )}
          </div>
          {r.note && r.none && <div className="text-[12px] text-amber-800">{r.note}</div>}
          {r.show && <div className="text-[13px] text-stone-700">Công thức cấu tạo: <span className="font-medium">{r.show}</span></div>}
          {r.legacy && <div className="text-[11px] text-stone-500">Cách viết cũ (trước SGK 2018): {r.legacy}</div>}
          {r.ionic && (showCoefs || !givenEq) && (
            <div className="rounded-lg border border-[#E6E4DD] bg-[#FBF9F4] px-2.5 py-1.5 text-[12px] text-stone-700" data-testid="ionic-eq">
              <div>
                <span className="font-semibold">Ion đầy đủ: </span>
                {r.ionic.full}
              </div>
              <div>
                <span className="font-semibold">Ion thu gọn: </span>
                <span className="text-[13px] font-semibold text-[#2B2823]">{r.ionic.net}</span>
              </div>
              {r.ionic.spectators.length > 0 && <div className="text-[11px] text-stone-500">Ion không tham gia (lược bỏ): {r.ionic.spectators.join(', ')}</div>}
            </div>
          )}
          {r.related && (
            <a href={modelHref(r.related.id)} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 text-[11px] text-[#9A3412] underline">
              <ExternalLink className="h-3 w-3" /> Xem thêm: {r.related.label}
            </a>
          )}
        </div>
      ) : (
        <div className="px-1 text-[13px] text-amber-800">{meta.note || 'Chưa dự đoán chắc sản phẩm.'}</div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 px-1">
        {r && tabBtn('exp', <FlaskConical className="h-3.5 w-3.5" />, 'Thí nghiệm')}
        {tabBtn('bal', <Scale className="h-3.5 w-3.5" />, 'Cân bằng')}
        {tabBtn('prop', <BookOpen className="h-3.5 w-3.5" />, 'Tính chất')}
        {tab === 'exp' && r && (
          <button type="button" onClick={() => setIn3d((x) => !x)} className={`ml-auto inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[12px] ${in3d ? 'border-[#1D1B16]/40 bg-[#FBF9F4] font-semibold text-[#1D1B16]' : 'border-[#E6E4DD] bg-white text-stone-700 hover:bg-stone-50'}`}>
            <Box className="h-3.5 w-3.5" /> {in3d ? '3D' : '2D'}
          </button>
        )}
        {tab === 'exp' && r && (
          <button type="button" onClick={() => setRunKey((k) => k + 1)} className=" inline-flex items-center gap-1 rounded-md border border-[#E6E4DD] bg-white px-2 py-1 text-[12px] text-stone-700 hover:bg-stone-50">
            {runKey ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} Làm lại thí nghiệm
          </button>
        )}
      </div>

      {tab === 'exp' && r && (
        <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_220px]">
          {in3d ? (
            <div className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-[#E6E4DD]" data-testid="reaction-3d">
              <Suspense fallback={<div className="p-4 text-[12px] text-stone-500">Đang tải mô hình 3D…</div>}>
                <ReactionScene3D key={`${runKey}-${r.entryId ?? r.right.join('+')}`} visual={r.visual} none={r.none} start={expLabels.start} added={expLabels.added} onFail={() => setIn3d(false)} />
              </Suspense>
            </div>
          ) : (
            <canvas ref={expRef} width={W} height={H} aria-label="Thí nghiệm mô phỏng" className="w-full rounded-2xl border border-[#E6E4DD] bg-[#FCFBF9] shadow-[0_4px_24px_-4px_rgba(20,20,19,0.06)]" />
          )}
          <div className="flex flex-col gap-2 text-[12px] text-stone-700">
            <div>
              <div className="mb-1 font-semibold text-stone-900">Hiện tượng</div>
              <ul className="list-disc space-y-0.5 pl-4">
                {r.observations.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
            {!r.none && !r.test && (
              <div>
                <div className="mb-1 font-semibold text-stone-900">Sản phẩm</div>
                <ul className="space-y-1">
                  {r.right.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <span className="mt-0.5"><Swatch f={f} /></span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <b>{pretty(f)}</b> <span className="text-stone-600">{substance(f)?.name ?? ''}</span>
                        {substance(f)?.viName && substance(f)?.viName !== substance(f)?.name && <span className="block text-[11px] text-stone-400">{substance(f)?.viName}</span>}
                      </span>
                      <span className="shrink-0 rounded bg-stone-100 px-1 text-[10px] text-stone-600">{stateTag(r, f)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'bal' &&
        (override ? (
          <div className="rounded-2xl border border-[#E6E4DD] bg-[#FCFBF9] p-3 text-[13px]">
            <Equation r={override} showCoefs />
            <AtomTable r={override} />
            <div className="mt-2 text-[11px] text-stone-500">Thanh trượt hệ số bên cạnh vẫn dành cho phương trình đã viết ban đầu.</div>
          </div>
        ) : (
          <canvas ref={balRef} width={620} height={340} className="w-full rounded-2xl border border-[#E6E4DD] bg-[#FCFBF9]" />
        ))}

      {tab === 'prop' && (
        <div className="flex flex-col gap-1.5">
          {substances.map((f) => {
            const s = substance(f);
            const open = openProp === f;
            const card = s ? propertyCard(s) : null;
            const rel = entriesWith(f, 8);
            return (
              <div key={f} className="rounded-xl border border-[#E6E4DD] bg-white">
                <button type="button" onClick={() => setOpenProp(open ? null : f)} className="flex w-full items-center gap-2 px-3 py-2 text-left">
                  <Swatch f={f} />
                  <b className="text-[14px]">{pretty(f)}</b>
                  <span className="truncate text-[12px] text-stone-600">{card?.title ?? 'chưa có trong dữ liệu chất'}</span>
                  <span className="ml-auto text-[11px] text-stone-400">{open ? 'thu gọn' : 'xem'}</span>
                </button>
                {open && card && (
                  <div className="space-y-1.5 border-t border-[#F0EEE8] px-3 py-2 text-[12px] text-stone-700">
                    <div>
                      <span className="font-semibold">Tính chất vật lí: </span>
                      {card.physical.join('; ')}.
                    </div>
                    {card.chemical.length > 0 && (
                      <div>
                        <div className="font-semibold">Tính chất hóa học:</div>
                        <ul className="list-disc pl-4">
                          {card.chemical.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {card.hazard && <div className="text-red-700">⚠ {card.hazard}</div>}
                    {rel.length > 0 && (
                      <div>
                        <div className="mb-1 font-semibold">Phản ứng của {pretty(f)} (bấm để xem thí nghiệm):</div>
                        <div className="flex flex-wrap gap-1">
                          {rel.map((e) => (
                            <button key={e.id} type="button" onClick={() => pick(fromEntry(e))} className="rounded-md border border-[#E6E4DD] bg-[#FBF9F4] px-2 py-0.5 text-[11px] hover:bg-white">
                              {e.left.map(pretty).join(' + ')} → {e.right.map(pretty).join(' + ')}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {base && base.alternatives.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-[11px]">
          <span className="text-stone-500">Điều kiện / chất khác:</span>
          {base.alternatives.map((a) => (
            <button key={a.entryId} type="button" onClick={() => pick(reactionFromEntryId(a.entryId))} className={`rounded-md border px-2 py-0.5 hover:bg-stone-50 ${override?.entryId === a.entryId ? 'border-[#1D1B16]/40 bg-[#FBF9F4] font-semibold text-[#1D1B16]' : 'border-[#E6E4DD] bg-white text-stone-700'}`}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
