'use client';

import React, {Suspense, useEffect, useMemo, useRef, useState} from 'react';
import type {AnatomyData} from '../../utils/presets/types';
import {PRESETS} from '../../utils/presets';
import {DETAIL_OF, SYSTEM_OF} from '../../utils/presets/organAtlas';
import {ORGAN_DETAIL} from '../../utils/presets/organDetail';
import {usePrefersReducedMotion} from '../visualKit';
import {StageBackdrop, canWebGL} from './SceneLab';
import {TheoryPanel, TheoryToggle, useTheory} from './TheoryPanel';
import {quizTrial} from '../../utils/quizTrial';
import {useLiveModel} from '../../utils/liveModel';
import {introOf, useNarration} from './Narration';
import {marksOf} from '../../utils/formulas';
import {useHandPoint} from './HandControl';
import type {Grab3} from './Stage3D';
import type {FlowMark} from '../../utils/formulas/engines18';

/** Sơ đồ có bản 3D thật (chạm chọn bộ phận); bản SVG luôn còn làm dự phòng. */
export const ANATOMY_3D = new Set(['BIO_HEART_CIRCULATION', 'BIO_EUKARYOTE_CELL', 'BIO_FLOWER_STRUCTURE', 'BIO_DIGESTIVE_SYSTEM', 'BIO_RESPIRATORY_SYSTEM', 'BIO_EAR_HEARING', 'BIO_NEPHRON', 'BIO_SENSE_ORGANS', 'BIO_SKELETON', 'BIO_BRAIN', 'BIO_HUMAN_BODY', 'BIO_MUSCLES', 'BIO_CIRCULATION_BODY', 'BIO_NERVOUS_BODY', 'BIO_NERVOUS_SYSTEM', 'BIO_BODY_SYSTEMS']);
const Organ3D = React.lazy(() => import('./Organ3D'));

/** cơ quan / hệ được nhắc trên bảng: bộ phận tô nổi sẵn, khung chi tiết mở sẵn (organAtlas.matchOrgan → blueprint.meta.focus) */
export interface AnatomyFocus {
  part?: string;
  detail?: string;
  sub?: string;
}
/** một khung trong atlas: sơ đồ cả hệ (preset) hoặc khung chi tiết một cơ quan */
export type AtlasView = {kind: 'sys'; id: string; sel?: string} | {kind: 'detail'; organ: string; sub?: string};

/** phần nhỏ được chọn sẵn khi mở khung chi tiết từ một bộ phận của hệ (túi mật → gan, phần "Túi mật"; tiểu não → não, phần "Tiểu não") */
const SUB_FOR: Record<string, string> = {thalamus: 'diencephalon', frontal: 'frontal', parietal: 'parietal', temporal: 'temporal', occipital: 'occipital', midbrain: 'brainstem', pons: 'brainstem', medulla: 'brainstem', ureter: 'ureter', gallbladder: 'gall', cerebellum: 'cerebellum', brainstem: 'brainstem', nerves: 'nerve', alveoli: 'alveoli', bronchi: 'bronchi', trachea: 'trachea', pelvis: 'pelvis', collecting: 'medulla'};

/** Chạm (lần nữa) vào bộ phận `part` của sơ đồ `id` thì mở khung nào: hệ con (cơ thể người → hệ tiêu hóa) hoặc khung chi tiết cơ quan; null nếu không có. */
export function openTarget(id: string, part: string): {views: AtlasView[]; label: string} | null {
  if (id === 'BIO_BODY_SYSTEMS') {
    const t = SYSTEM_OF[part];
    if (!t?.preset || !Object.prototype.hasOwnProperty.call(PRESETS, t.preset)) return null;
    const views: AtlasView[] = [{kind: 'sys', id: t.preset}];
    if (t.detail && ORGAN_DETAIL[t.detail]) views.push({kind: 'detail', organ: t.detail});
    const spec = PRESETS[t.preset];
    return {views, label: `Mở ${(t.detail ? ORGAN_DETAIL[t.detail].title : spec.title).replace(/ ở người$/, '')} ›`};
  }
  const organ = DETAIL_OF[id]?.[part];
  if (!organ || !ORGAN_DETAIL[organ]) return null;
  return {views: [{kind: 'detail', organ, sub: SUB_FOR[part]}], label: `Xem chi tiết: ${ORGAN_DETAIL[organ].title} ›`};
}
/** "Đường đi của thức ăn" → "thức ăn": chỉ hạ chữ cái đầu, giữ kí hiệu hóa học (CO) */
const flowName = (label: string) => (label.charAt(0).toLowerCase() + label.slice(1)).replace('đường đi của ', '');
/** nhãn bộ phận trên hình 2D: không để tràn khỏi khung (cỡ chữ 11 ≈ 5,9 đơn vị mỗi kí tự) */
const labelX = (x: number, label: string, vw: number) => Math.max(4, Math.min(x, vw - 6 - label.length * 5.9));
const viewTitle = (v: AtlasView) => (v.kind === 'detail' ? ORGAN_DETAIL[v.organ]?.title ?? v.organ : (PRESETS[v.id]?.title ?? v.id).replace(/ ở người$/, '').replace(/: các hệ cơ quan$/, ''));

/**
 * Atlas giải phẫu: sơ đồ cả hệ → chạm một cơ quan (lần nữa) thì khung chỉ còn cơ quan đó, xem từng phần nhỏ; cơ thể người → chạm một hệ thì mở hệ đó.
 * Đường dẫn (cơ thể › hệ › cơ quan) để quay lại.
 */
export const AnatomyFlow: React.FC<{id: string; data: AnatomyData; focus?: AnatomyFocus}> = ({id, data, focus}) => {
  const init = (): AtlasView[] => {
    const v: AtlasView[] = [{kind: 'sys', id, sel: focus?.part}];
    if (focus?.detail && ORGAN_DETAIL[focus.detail]) v.push({kind: 'detail', organ: focus.detail, sub: focus.sub});
    return v;
  };
  const key = `${id}|${focus?.part ?? ''}|${focus?.detail ?? ''}|${focus?.sub ?? ''}`;
  const [stack, setStack] = useState<AtlasView[]>(init);
  const [shown, setShown] = useState(key);
  if (shown !== key) {
    // bảng mở mô phỏng khác (chữ khác): bắt đầu lại từ khung mới
    setShown(key);
    setStack(init());
  }
  const top = stack[stack.length - 1];
  const open = (views: AtlasView[], curSel: string | null) =>
    setStack((s) => [...s.slice(0, -1), s[s.length - 1].kind === 'sys' ? {...s[s.length - 1], sel: curSel ?? undefined} : s[s.length - 1], ...views] as AtlasView[]);
  const crumbs =
    stack.length > 1 ? (
      <nav aria-label="Đường dẫn giải phẫu" data-testid="anatomy-crumbs" className="flex min-w-0 flex-wrap items-center gap-1 text-xs">
        <button type="button" data-testid="anatomy-back" onClick={() => setStack((s) => s.slice(0, -1))} className="inline-flex min-h-[36px] items-center rounded-full border border-[#1D1B16]/25 bg-white px-3 font-medium text-[#1D1B16]">‹ Quay lại</button>
        {stack.map((v, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="text-stone-400">›</span>}
            {i < stack.length - 1 ? (
              <button type="button" data-testid={`anatomy-crumb-${i}`} onClick={() => setStack((s) => s.slice(0, i + 1))} className="min-h-[36px] rounded px-1 text-stone-600 underline-offset-2 hover:underline">{viewTitle(v)}</button>
            ) : (
              <span className="px-1 font-semibold text-[#1D1B16]" aria-current="page">{viewTitle(v)}</span>
            )}
          </React.Fragment>
        ))}
      </nav>
    ) : null;
  if (top.kind === 'detail') return <OrganDetailView key={`d-${stack.length}-${top.organ}`} organ={top.organ} initialSub={top.sub} crumbs={crumbs} />;
  const spec = top.id === id ? null : PRESETS[top.id];
  const sysData = spec && spec.family === 'ANATOMY_FLOW' ? spec.data : data;
  return <SystemView key={`s-${stack.length}-${top.id}`} id={top.id} data={sysData} initialSel={top.sel ?? null} onOpen={open} crumbs={crumbs} />;
};

const partWords = (x: {title: string; body: string; facts?: [string, string][]}) => [x.title, x.body, ...(x.facts ?? []).map(([k, v]) => `${k}: ${v}`)].join('. ');

/** bộ phận 2D dưới điểm màn hình (x, y): chính các nhóm `anatomy-part-*` mà chuột bấm */
const partUnder = (x: number, y: number): string | null =>
  (document.elementFromPoint(x, y)?.closest('[data-testid^="anatomy-part-"]') as HTMLElement | null)?.dataset.testid?.slice('anatomy-part-'.length) ?? null;

/** Hình giải phẫu/sơ đồ phân lớp: chạm bộ phận xem chú giải, "đi theo" lần lượt, hạt chuyển động dọc đường chảy. */
const SystemView: React.FC<{id: string; data: AnatomyData; initialSel: string | null; onOpen: (v: AtlasView[], sel: string | null) => void; crumbs: React.ReactNode}> = ({id, data, initialSel, onOpen, crumbs}) => {
  const [sel, setSel] = useState<string | null>(initialSel);
  const selRef = useRef(sel);
  selRef.current = sel;
  const [hov, setHov] = useState<string | null>(null);
  const [tour, setTour] = useState<number | null>(null);
  const [flowOn, setFlowOn] = useState(true);
  const reduced = usePrefersReducedMotion();
  const atlas = data.atlas;
  const has3d = !quizTrial() && (ANATOMY_3D.has(id) || !!atlas);
  const [in3d, setIn3d] = useState(false);
  /** tim: xem mặt ngoài (mạch vành, cơ tim) hay bổ dọc (buồng, van, dòng máu) */
  const [heartView, setHeartView] = useState<'cut' | 'ext'>('cut');
  const hasExt = id === 'BIO_HEART_CIRCULATION';
  useEffect(() => {
    if (has3d && canWebGL()) setIn3d(true);
  }, [has3d]);
  // ---- tập bản đồ giải phẫu (data.atlas): ẩn nhóm, tách rời, hướng nhìn, chế độ xem, tìm tên, trò "chỉ đúng bộ phận"
  const [hide, setHide] = useState<string[]>(() => atlas?.hidden ?? []);
  const [explode, setExplode] = useState(0);
  const [view, setView] = useState(atlas?.views?.[0]?.[0] ?? '');
  const [mode, setMode] = useState(atlas?.modes?.[0]?.id ?? '');
  const [find, setFind] = useState('');
  const [quiz, setQuiz] = useState<{ask: string; ok: number; miss: number; last: '' | 'ok' | 'miss'; wrong: string} | null>(null);
  const pickable = useMemo(() => {
    if (!atlas) return [] as string[];
    const m = atlas.modes?.find((x) => x.id === mode);
    return atlas.groups.filter((g) => !hide.includes(g.id) && !atlas.ghost?.includes(g.id)).flatMap((g) => g.ids).filter((x) => !m?.hideIds?.includes(x));
  }, [atlas, hide, mode]);
  const nextAsk = (not?: string) => {
    const pool = pickable.filter((x) => x !== not);
    return pool[Math.floor(Math.random() * pool.length)] ?? '';
  };
  const nameOf = (pid: string) => data.parts.find((x) => x.id === pid)?.label ?? pid;
  const onPart = (pid: string | null) => {
    if (quiz && pid) {
      if (pid === quiz.ask) {
        setSel(pid);
        setQuiz({ask: nextAsk(pid), ok: quiz.ok + 1, miss: quiz.miss, last: 'ok', wrong: ''});
      } else setQuiz({...quiz, miss: quiz.miss + 1, last: 'miss', wrong: pid});
      return;
    }
    setSel((cur) => (pid && pid !== cur ? pid : null));
  };
  const [vw, vh] = data.viewBox;
  const part = data.parts.find((x) => x.id === sel) ?? null;
  useNarration(
    introOf(id, [`Hình gồm: ${data.parts.map((x) => x.label).join(', ')}`, data.flow && `Có dòng chảy: ${data.flow.label}`, data.tour?.length && `Thứ tự đi theo: ${data.tour.map((x) => data.parts.find((q) => q.id === x)?.label ?? x).join(', rồi ')}`, data.note]),
    [...(quiz ? [['Hãy tìm', nameOf(quiz.ask)] as [string, string]] : []), ...(part ? [['Đang chỉ vào', partWords(part)] as [string, string]] : [])],
  );
  // câu hỏi, AI, giọng nói gọi tên bộ phận → chọn đúng bộ phận ấy (mở lại nhóm đang ẩn nếu cần)
  useLiveModel(() => ({
    id,
    parts: data.parts.filter((x) => x.label).map((x) => ({id: x.id, label: x.label, say: x.body})),
    readouts: part ? [['Đang chỉ vào', part.label]] : [],
    mark: (k) => {
      const g = k && atlas?.groups.find((x) => x.ids.includes(k));
      if (g && hide.includes(g.id)) setHide(hide.filter((x) => x !== g.id));
      setSel(k);
    },
  }));
  // Công thức liên quan: chạm một đại lượng thì chọn bộ phận tương ứng (tô nổi, thẻ chú giải) như khi chạm vào hình
  const thA = useTheory(id);
  useEffect(() => {
    if (!thA.active || !thA.th) return;
    const ids = marksOf<FlowMark>(thA.th as never, thA.active, {p: {}, s: {}, t: 0}).flatMap((q) => q.ids);
    const hit = ids.find((x) => data.parts.some((q) => q.id === x));
    if (hit) setSel(hit);
  }, [thA.active]); // eslint-disable-line react-hooks/exhaustive-deps
  const flowId = `${id}-flow`;
  // trạng thái cho cảnh 3D: tên ngắn (L:), tên đủ (T:), mô tả (B:) và bảng (F:) của từng bộ phận để cảnh dựng thẻ chú giải nổi
  const state3d = React.useMemo(
    () => ({sel: sel ?? '', flow: flowOn ? '1' : '0', view: atlas ? view : heartView, hov: atlas && !quiz ? hov ?? '' : '', hide: hide.join(','), mode, ...Object.fromEntries(data.parts.flatMap((x) => [[`L:${x.id}`, x.label], [`T:${x.id}`, x.title], [`B:${x.id}`, x.body ?? ''], [`F:${x.id}`, x.facts ? JSON.stringify(x.facts) : ''], [`A:${x.id}`, openTarget(id, x.id)?.label ?? '']]))}),
    [sel, flowOn, heartView, data.parts, id, atlas, view, hov, quiz, hide, mode],
  );
  const target = sel ? openTarget(id, sel) : null;
  /** chạm một bộ phận: chọn (tô nổi, thẻ chú giải); chạm lại đúng bộ phận đang chọn: mở khung chi tiết nếu có, không thì bỏ chọn */
  const tap = (pid: string | null) => {
    if (quiz) return onPart(pid);
    const cur = selRef.current;
    if (pid && pid === cur) {
      const t = openTarget(id, pid);
      if (t) return onOpen(t.views, pid);
    }
    setSel(pid && pid !== cur ? pid : null);
  };
  // bảng phấn: bàn tay chỉ vào hình (2D: rê = tô bộ phận dưới tay, nhấc = chọn; 3D: rê = xoay, nhấc tại chỗ = chọn)
  const box = useRef<Element | null>(null);
  const setBox = (e: Element | null) => void (box.current = e);
  const grab3 = useRef<Grab3 | null>(null);
  useHandPoint({in3d: has3d && in3d, box, grab3, partAt: partUnder, hover: setHov, pick: tap});
  const openBtn = target && (
    <button type="button" data-testid="anatomy-open-detail" onClick={() => onOpen(target.views, sel)} className="inline-flex min-h-[36px] items-center justify-center rounded-full bg-[#A8481C] px-3.5 text-xs font-semibold text-white shadow-sm">
      🔍 {target.label}
    </button>
  );

  const startTour = () => {
    if (!data.tour?.length) return;
    setTour(0);
    setSel(data.tour[0]);
  };
  const nextTour = () => {
    if (!data.tour?.length) return;
    const n = tour === null ? 0 : (tour + 1) % data.tour.length;
    setTour(n);
    setSel(data.tour[n]);
  };

  const tourLabel = `▶ Đi theo ${data.flow ? flowName(data.flow.label) : 'từng bộ phận'}`;
  const viewToggles = has3d && (
    <div className="flex gap-1" data-testid="anatomy-view-toggle">
      {hasExt && in3d &&
        (['ext', 'cut'] as const).map((v) => (
          <button key={v} type="button" data-testid={`heart-view-${v}`} aria-pressed={heartView === v} onClick={() => setHeartView(v)} className={`min-h-[36px] rounded-full border px-3.5 text-xs font-medium ${heartView === v ? 'border-[#A8481C] bg-[#A8481C] text-white' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}>
            {v === 'ext' ? 'Mặt ngoài' : 'Bổ dọc'}
          </button>
        ))}
      {[true, false].map((on) => (
        <button key={String(on)} type="button" aria-pressed={in3d === on} onClick={() => setIn3d(on)} className={`min-h-[36px] rounded-full border px-3.5 text-xs font-medium ${in3d === on ? 'border-[#1D1B16] bg-[#1D1B16] text-[#F3EFE6]' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}>
          {on ? '3D' : '2D'}
        </button>
      ))}
    </div>
  );

  if (has3d && in3d && !atlas)
    // 3D: mô hình chiếm cả bề ngang, nút gom một hàng gọn phía trên, chú giải bộ phận nổi ngay cạnh bộ phận trên mô hình (không còn cột thông tin bên phải)
    return (
      <div className="flex flex-col gap-2 p-3 sm:p-4" data-testid="anatomy-flow" data-preset={id} data-selected={sel ?? ''} data-mode="3d">
        {crumbs}
        <div className="flex flex-wrap items-center gap-1.5" data-testid="anatomy-toolbar">
          {openBtn}
          {data.tour && (
            <>
              <button data-testid="anatomy-tour-start" onClick={startTour} className="inline-flex min-h-[36px] items-center justify-center rounded-full bg-[#1D1B16] px-3.5 text-xs font-medium text-[#F3EFE6]">{tourLabel}</button>
              <button data-testid="anatomy-tour-next" onClick={nextTour} className="inline-flex min-h-[36px] items-center justify-center rounded-full border border-[#1D1B16]/25 bg-white px-3.5 text-xs font-medium text-[#1D1B16]">Bộ phận tiếp ›</button>
            </>
          )}
          {data.flow && (
            <button data-testid="anatomy-flow-toggle" aria-pressed={flowOn} onClick={() => setFlowOn((v) => !v)} className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-[#1D1B16]/25 bg-white px-3.5 text-xs font-medium text-[#1D1B16]">
              <i className="inline-block h-2 w-2 rounded-full" style={{background: flowOn ? data.flow.color : '#C9C3B6'}} />
              {flowOn ? 'Ẩn' : 'Hiện'} đường chảy
            </button>
          )}
          <span className="flex-1" />
          {viewToggles}
        </div>
        {/* nút "Xem chi tiết" trong thẻ nổi (DOM của cảnh) báo lên bằng sự kiện click thường */}
        <div ref={setBox} onClick={(e) => (e.target as Element).closest?.('[data-callout-action]') && target && onOpen(target.views, sel)}>
          <Suspense fallback={<div className="h-[min(68vh,620px)] min-h-[340px] w-full rounded-2xl border border-[#1D1B16]/15 bg-[#EEEAE0]" />}>
            <Organ3D id={id} p={{}} s={state3d} frameClass="h-[min(68vh,620px)] min-h-[340px]" onPick={tap} onFail={() => setIn3d(false)} grab={grab3} />
          </Suspense>
        </div>
        {/* thẻ nổi trên mô hình là hình vẽ (DOM của cảnh): bản chữ cho trình đọc màn hình */}
        <p className="sr-only" aria-live="polite" data-testid="anatomy-info">
          {part ? `${part.title}. ${part.body}` : ''}
        </p>
        <div className="flex"><TheoryToggle state={thA} /></div>
        <TheoryPanel state={thA} ctx={{p: {}, s: {sel: sel ?? ''}, t: 0}} />
        {data.note && <p className="text-[11px] text-stone-500">{data.note}</p>}
      </div>
    );

  return (
    <div className="p-4 flex flex-col gap-3" data-testid="anatomy-flow" data-preset={id} data-selected={sel ?? ''}>
      {crumbs}
      <div className="flex flex-wrap gap-3">
      <div className="flex min-w-[min(100%,300px)] flex-1 basis-[300px] flex-col gap-2">
        {has3d && <div className="self-end">{viewToggles}</div>}
        {has3d && in3d ? (
          <div ref={setBox} onClick={(e) => (e.target as Element).closest?.('[data-callout-action]') && target && onOpen(target.views, sel)}>
            <Suspense fallback={<div className="w-full aspect-[560/340] rounded-2xl border border-[#1D1B16]/15 bg-[#EEEAE0]" />}>
              <Organ3D id={id} p={{explode}} s={state3d} onPick={tap} onHover={atlas ? setHov : undefined} tall={!!atlas?.tall} onFail={() => setIn3d(false)} grab={grab3} />
            </Suspense>
          </div>
        ) : (
      <svg ref={setBox} viewBox={`0 0 ${vw} ${vh}`} className="w-full max-h-[460px] rounded-2xl border border-[#1D1B16]/15">
        <StageBackdrop vw={vw} vh={vh} night={false} id={`af${id.replace(/\W/g, '')}`} />
        {data.flow && <path id={flowId} d={data.flow.d} fill="none" stroke={flowOn ? data.flow.color : 'none'} strokeOpacity="0.18" strokeWidth="3" strokeDasharray="2 5" />}
        {data.parts.map((p) => {
          const on = sel === p.id;
          const hot = on || hov === p.id;
          return (
            <g key={p.id} data-testid={`anatomy-part-${p.id}`} data-on={on} onClick={() => tap(p.id)} display={atlas && !pickable.includes(p.id) ? 'none' : undefined} onPointerEnter={() => setHov(p.id)} onPointerLeave={() => setHov((h) => (h === p.id ? null : h))} className="cursor-pointer" opacity={sel && !on ? 0.5 : 1} style={{transition: 'opacity .3s ease'}}>
              {/* vùng chạm rộng (ngón tay trên bảng cảm ứng không cần trúng nét mảnh) và quầng sáng khi chọn */}
              <path d={p.d} fill="none" stroke="transparent" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" pointerEvents="stroke" />
              {on && <path d={p.d} fill="none" stroke="#D9481C" strokeOpacity=".22" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />}
              <path
                d={p.d}
                fill={p.fill ?? 'none'}
                stroke={on ? '#A8481C' : p.stroke ?? '#78716C'}
                style={{filter: hot ? 'drop-shadow(0 0 5px rgba(217,72,28,.5))' : p.fill ? 'drop-shadow(0 2px 2px rgba(29,27,22,.16))' : undefined, transition: 'stroke .2s ease, stroke-width .2s ease, filter .25s ease'}}
                strokeWidth={(p.strokeWidth ?? 1.6) + (on ? 2.5 : hot ? 1.2 : 0)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
        {/* nhãn vẽ sau cùng để bộ phận khác không che chữ */}
        {data.parts.map((p) => {
          const on = sel === p.id;
          if (atlas && (!pickable.includes(p.id) || !((hov === p.id && !quiz) || on))) return null;
          return (
            <text key={p.id} x={labelX(p.labelAt[0], p.label, vw)} y={p.labelAt[1]} fontSize="11" fontWeight={on ? 700 : 500} fill={on ? '#A8481C' : '#2B2823'} opacity={sel && !on ? 0.5 : 1} stroke="#FBF9F4" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke" pointerEvents="none">
              {p.label}
            </text>
          );
        })}
        {data.flow && flowOn && !reduced &&
          [0, 1, 2, 3].map((k) => (
            <circle key={k} r="5" fill={data.flow!.color} pointerEvents="none" data-testid="anatomy-flow-dot">
              <animateMotion dur="14s" begin={`${-k * 3.5}s`} repeatCount="indefinite">
                <mpath href={`#${flowId}`} />
              </animateMotion>
            </circle>
          ))}
      </svg>
        )}
      </div>

      <div className="flex min-w-[min(100%,260px)] flex-1 basis-[260px] flex-col gap-2">
        {atlas && (
          <div className="flex flex-col gap-2 rounded-2xl border border-[#1D1B16]/15 bg-white p-3" data-testid="atlas-panel">
            <div className="flex flex-wrap items-center gap-1.5">
              {in3d && atlas.views && atlas.views.length > 1 && atlas.views.map(([v]) => (
                <button key={v} type="button" data-testid={`atlas-view-${v}`} aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-[32px] rounded-full border px-3 text-xs font-medium ${view === v ? 'border-[#1D1B16] bg-[#1D1B16] text-[#F3EFE6]' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}>{v}</button>
              ))}
              {atlas.modes?.map((m) => (
                <button key={m.id} type="button" data-testid={`atlas-mode-${m.id}`} aria-pressed={mode === m.id} onClick={() => setMode(m.id)} className={`min-h-[32px] rounded-full border px-3 text-xs font-medium ${mode === m.id ? 'border-[#A8481C] bg-[#A8481C] text-white' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}>{m.label}</button>
              ))}
              <button type="button" data-testid="atlas-quiz" aria-pressed={!!quiz} onClick={() => { setSel(null); setQuiz(quiz ? null : {ask: nextAsk(), ok: 0, miss: 0, last: '', wrong: ''}); }} className={`ml-auto min-h-[32px] rounded-full border px-3 text-xs font-semibold ${quiz ? 'border-[#2E7D32] bg-[#2E7D32] text-white' : 'border-[#2E7D32] bg-white text-[#2E7D32]'}`}>{quiz ? 'Thôi đố' : 'Đố: chỉ đúng bộ phận'}</button>
            </div>
            {in3d && (
              <label className="flex items-center gap-2 text-xs text-stone-700">
                <span className="whitespace-nowrap">Tách rời</span>
                <input type="range" min={0} max={1} step={0.05} value={explode} data-testid="atlas-explode" onChange={(e) => setExplode(Number(e.target.value))} className="flex-1 accent-[#A8481C]" />
              </label>
            )}
            {quiz ? (
              <div className={`rounded-xl border p-3 ${quiz.last === 'miss' ? 'border-[#C4261A]/50 bg-[#FDECEA]' : quiz.last === 'ok' ? 'border-[#2E7D32]/50 bg-[#EAF5EA]' : 'border-[#1D1B16]/15 bg-[#FBF9F4]'}`} data-testid="atlas-quiz-box">
                <p className="text-xs text-stone-600">Hãy chạm vào đúng bộ phận trên mô hình:</p>
                <p className="text-lg font-bold text-stone-900" data-testid="atlas-quiz-ask" data-ask={quiz.ask}>{nameOf(quiz.ask)}</p>
                <p className="mt-1 text-xs text-stone-700">
                  {quiz.last === 'miss' ? `Chưa đúng: em vừa chạm ${nameOf(quiz.wrong)}. Thử lại.` : quiz.last === 'ok' ? 'Đúng rồi! Bộ phận vừa chọn đang sáng trên mô hình.' : 'Xoay, phóng to mô hình để tìm.'} · Đúng {quiz.ok} · Sai {quiz.miss}
                </p>
                <button type="button" data-testid="atlas-quiz-reveal" onClick={() => { setSel(quiz.ask); setQuiz({...quiz, ask: nextAsk(quiz.ask), last: '', wrong: ''}); }} className="mt-2 min-h-[32px] rounded-full border border-[#1D1B16]/25 bg-white px-3 text-xs font-medium text-[#1D1B16]">Chỉ giúp em rồi sang câu khác</button>
              </div>
            ) : (
              <>
                <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Tìm bộ phận…" data-testid="atlas-find" className="min-h-[36px] rounded-[10px] border border-[#1D1B16]/20 px-3 text-sm" />
                <div className="max-h-[230px] overflow-y-auto pr-1" data-testid="atlas-list">
                  {atlas.groups.filter((g) => !atlas.ghost?.includes(g.id) || true).map((g) => {
                    const off = hide.includes(g.id);
                    const q = find.trim().toLowerCase();
                    const rows = data.parts.filter((x) => g.ids.includes(x.id) && (!q || x.label.toLowerCase().includes(q)));
                    if (q && !rows.length) return null;
                    return (
                      <div key={g.id} className="mb-1.5">
                        <button type="button" data-testid={`atlas-group-${g.id}`} aria-pressed={!off} onClick={() => setHide((h) => (h.includes(g.id) ? h.filter((x) => x !== g.id) : [...h, g.id]))} className="flex w-full items-center gap-2 py-1 text-left text-xs font-semibold text-stone-800">
                          <span className={`inline-block h-3.5 w-3.5 rounded border ${off ? 'border-stone-400 bg-white' : 'border-[#A8481C] bg-[#A8481C]'}`} />
                          {g.label} <span className="font-normal text-stone-500">({g.ids.length}{off ? ' · đang ẩn' : ''})</span>
                        </button>
                        {!off && !atlas.ghost?.includes(g.id) && (
                          <div className="flex flex-wrap gap-1">
                            {rows.map((x) => (
                              <button key={x.id} type="button" data-testid={`atlas-item-${x.id}`} onClick={() => setSel(sel === x.id ? null : x.id)} onPointerEnter={() => setHov(x.id)} onPointerLeave={() => setHov((h) => (h === x.id ? null : h))} className={`min-h-[28px] rounded-full border px-2.5 text-[11px] ${sel === x.id ? 'border-[#A8481C] bg-[#A8481C] text-white' : 'border-[#1D1B16]/20 bg-[#FBF9F4] text-[#1D1B16]'}`}>{x.label}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {data.tour && (
            <>
              <button data-testid="anatomy-tour-start" onClick={startTour} className="inline-flex items-center justify-center min-h-[44px] rounded-[10px] bg-[#1D1B16] px-4 text-xs font-medium text-[#F3EFE6] disabled:opacity-40">▶ Đi theo {data.flow ? flowName(data.flow.label) : 'từng bộ phận'}</button>
              <button data-testid="anatomy-tour-next" onClick={nextTour} className="inline-flex items-center justify-center min-h-[44px] rounded-[10px] border border-[#1D1B16]/25 bg-white px-3.5 text-xs font-medium text-[#1D1B16] disabled:opacity-40">Bộ phận tiếp</button>
            </>
          )}
          {(data.flow || atlas?.flows) && (
            <button data-testid="anatomy-flow-toggle" onClick={() => setFlowOn((v) => !v)} className="inline-flex items-center justify-center min-h-[44px] rounded-[10px] border border-[#1D1B16]/25 bg-white px-3.5 text-xs font-medium text-[#1D1B16] disabled:opacity-40">
              {flowOn ? 'Ẩn' : 'Hiện'} {atlas?.flowLabel ?? 'đường chảy'}
            </button>
          )}
        </div>
        <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3 min-h-[120px]" data-testid="anatomy-info">
          {part ? (
            <>
              <h4 className="text-sm font-bold text-stone-900">{part.title}</h4>
              <p className="text-xs text-stone-700 mt-1 leading-relaxed">{part.body}</p>
              {part.facts && (
                <table className="mt-2 w-full text-xs">
                  <tbody>
                    {part.facts.map(([k, v]) => (
                      <tr key={k} className="border-t border-stone-200">
                        <td className="py-1 pr-2 font-semibold text-stone-600 align-top whitespace-nowrap">{k}</td>
                        <td className="py-1 text-stone-800">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {openBtn && <div className="mt-2">{openBtn}</div>}
            </>
          ) : (
            <p className="text-xs text-stone-500">Chạm một bộ phận trên hình để xem chi tiết.</p>
          )}
        </div>
        <div className="flex"><TheoryToggle state={thA} /></div>
        <TheoryPanel state={thA} ctx={{p: {}, s: {sel: sel ?? ''}, t: 0}} />
        {data.note && <p className="text-[11px] text-stone-500">{data.note}</p>}
      </div>
      </div>
    </div>
  );
};

/** Khung chi tiết một cơ quan: chỉ còn cơ quan đó, to, bổ ra; chạm từng phần nhỏ (hoặc nút tên phần) để xem cấu tạo, chức năng. */
const OrganDetailView: React.FC<{organ: string; initialSub?: string; crumbs: React.ReactNode}> = ({organ, initialSub, crumbs}) => {
  const d = ORGAN_DETAIL[organ];
  const [sel, setSel] = useState<string | null>(initialSub && d.parts.some((x) => x.id === initialSub) ? initialSub : null);
  const [tour, setTour] = useState<number | null>(null);
  const [in3d, setIn3d] = useState(false);
  useEffect(() => {
    if (!quizTrial() && canWebGL()) setIn3d(true);
  }, []);
  const part = d.parts.find((x) => x.id === sel) ?? null;
  useNarration(`Cấu tạo chi tiết, gồm: ${d.parts.map((x) => x.label).join(', ')}${d.note ? `. ${d.note}` : ''}`, part ? [['Đang chỉ vào', partWords(part)]] : []);
  useLiveModel(() => ({id: organ, title: d.title, parts: d.parts.map((x) => ({id: x.id, label: x.label, say: x.body})), mark: setSel}));
  const state3d = React.useMemo(
    () => ({sel: sel ?? '', flow: '1', ...Object.fromEntries(d.parts.flatMap((x) => [[`L:${x.id}`, x.label], [`T:${x.id}`, x.title], [`B:${x.id}`, x.body], [`F:${x.id}`, x.facts ? JSON.stringify(x.facts) : '']]))}),
    [sel, d.parts],
  );
  const step = (n: number) => {
    setTour(n);
    setSel(d.tour[n]);
  };
  const pickSub = (pid: string | null) => setSel((cur) => (pid && pid !== cur ? pid : null));
  const box = useRef<Element | null>(null);
  const grab3 = useRef<Grab3 | null>(null);
  useHandPoint({in3d: true, box, grab3, partAt: () => null, hover: () => {}, pick: pickSub});
  return (
    <div className="flex flex-col gap-2 p-3 sm:p-4" data-testid="organ-detail" data-organ={organ} data-selected={sel ?? ''} data-mode={in3d ? '3d' : '2d'}>
      {crumbs}
      <div className="flex flex-wrap items-center gap-1.5" data-testid="organ-detail-toolbar">
        <h3 className="mr-1 text-sm font-bold text-[#1D1B16]">{d.title}</h3>
        <button type="button" data-testid="organ-tour-start" onClick={() => step(0)} className="inline-flex min-h-[36px] items-center justify-center rounded-full bg-[#1D1B16] px-3.5 text-xs font-medium text-[#F3EFE6]">▶ Lần lượt từng phần</button>
        <button type="button" data-testid="organ-tour-next" onClick={() => step(tour === null ? 0 : (tour + 1) % d.tour.length)} className="inline-flex min-h-[36px] items-center justify-center rounded-full border border-[#1D1B16]/25 bg-white px-3.5 text-xs font-medium text-[#1D1B16]">Phần tiếp ›</button>
      </div>
      <p className="text-xs leading-relaxed text-stone-600">{d.lead}</p>
      {in3d && (
        <div ref={(e) => void (box.current = e)}>
        <Suspense fallback={<div className="h-[min(64vh,600px)] min-h-[340px] w-full rounded-2xl border border-[#1D1B16]/15 bg-[#EEEAE0]" />}>
          <Organ3D id={`DETAIL_${organ}`} p={{}} s={state3d} frameClass="h-[min(64vh,600px)] min-h-[340px]" onPick={pickSub} onFail={() => setIn3d(false)} grab={grab3} />
        </Suspense>
        </div>
      )}
      {/* tên các phần: chọn nhanh bằng ngón tay (phần nhỏ, nằm sâu bên trong khó chạm trúng trên mô hình) */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Các phần của ${d.title}`}>
        {d.parts.map((x) => (
          <button key={x.id} type="button" data-testid={`organ-chip-${x.id}`} aria-pressed={sel === x.id} onClick={() => setSel((c) => (c === x.id ? null : x.id))} className={`min-h-[34px] rounded-full border px-3 text-xs font-medium ${sel === x.id ? 'border-[#A8481C] bg-[#A8481C] text-white' : 'border-[#1D1B16]/20 bg-white text-[#1D1B16]'}`}>
            {x.label}
          </button>
        ))}
      </div>
      {in3d ? (
        <p className="sr-only" aria-live="polite" data-testid="organ-info">{part ? `${part.title}. ${part.body}` : ''}</p>
      ) : (
        <div className="min-h-[120px] rounded-2xl border border-[#1D1B16]/15 bg-[#FBF9F4] p-3" data-testid="organ-info">
          {part ? (
            <>
              <h4 className="text-sm font-bold text-stone-900">{part.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-stone-700">{part.body}</p>
              {part.facts && (
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-stone-200 pt-2 text-xs">
                  {part.facts.map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt className="font-semibold text-stone-600">{k}</dt>
                      <dd className="text-stone-800">{v}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              )}
            </>
          ) : (
            <p className="text-xs text-stone-500">Chọn một phần để xem cấu tạo và chức năng.</p>
          )}
        </div>
      )}
      {d.note && <p className="text-[11px] text-stone-500">{d.note}</p>}
    </div>
  );
};
