'use client';

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useVoiceParams} from '../../utils/voice/useVoiceParams';
import {GripRing, HandControl, toScreen, toView, useChalkOn, useHold} from './HandControl';
import {fmtNum} from '../../utils/mathExpr';
import type {FeedbackData, P, Phase} from '../../utils/presets/types';
import {CHART_BG, CurvePath} from '../visualKit';
import {Slider} from '../StemModelEngines';
import {liveControls} from './Controls';
import {liveChanged, useLiveModel, type LiveControl} from '../../utils/liveModel';
import {quizTrial} from '../../utils/quizTrial';
import {TheoryPanel, TheoryToggle, useTheory} from './TheoryPanel';
import {introOf, paramLines, useNarration} from './Narration';
import {ChartMarkLayer} from './ChartMarks';
import {marksOf, type ChartMark} from '../../utils/formulas';

const W = 560;
const H = 250;
const L = 46;
const B = 36;
const T = 12;
const R = 14;

export function phaseOf(x: number, band: [number, number]): Phase {
  return x > band[1] ? 'high' : x < band[0] ? 'low' : 'ok';
}

const PHASE_STYLE: Record<Phase, string> = {
  high: 'bg-rose-50 border-rose-300 text-rose-900',
  low: 'bg-sky-50 border-sky-300 text-sky-900',
  ok: 'bg-emerald-50 border-emerald-300 text-emerald-900',
};
const PHASE_NAME: Record<Phase, string> = {high: 'Cao hơn bình thường', low: 'Thấp hơn bình thường', ok: 'Trong khoảng bình thường'};

/** điều làm phản ứng tự điều hòa chậm lại, theo khóa công tắc; rượu bia chỉ chặn chiều giữ nước (khi đang cao) */
const SLOWED: Record<string, {why: string; only?: Phase}> = {alcohol: {why: 'rượu bia ức chế hormone giữ nước', only: 'high'}, weak: {why: 'mạch máu kém đàn hồi'}};
/** Hiện tượng tại thời điểm thứ i, kể cho HS không nhìn thấy hình: cao hay thấp, đang đi về đâu, vì sao. */
export function feedbackTell(data: FeedbackData, series: number[], i: number, on: Record<string, boolean>): string {
  const {label, band} = data.variable;
  const phase = phaseOf(series[i], band);
  if (i * data.dt < data.eventAt) return `Chưa có tác động nào, ${label.toLowerCase()} giữ ở mức bình thường.`;
  const k = Math.min(series.length - 1, i + 3);
  const d = (series[k] - series[Math.max(0, k - 3)]) / (band[1] - band[0]);
  const move = Math.abs(d) < 0.01 ? 'gần như đứng yên' : `đang ${d > 0 ? 'tăng' : 'giảm'}${Math.abs(d) > 0.3 ? ' rất nhanh' : Math.abs(d) < 0.05 ? ' chậm' : ''}`;
  if (phase === 'ok') return `${label} ${move} trong khoảng bình thường.`;
  const back = move.startsWith('đang') && d > 0 === (phase === 'low');
  const slow = data.toggles.map((q) => on[q.key] && SLOWED[q.key]).find((x) => x && (!x.only || x.only === phase));
  const why = !on.loop ? 'Điều hòa ngược đang tắt nên không có gì kéo nó về mức bình thường.' : !back ? 'Cơ thể đã bắt đầu phản ứng nhưng chưa kéo nó về kịp.' : slow ? `Cơ thể đang kéo nó về nhưng yếu, vì ${slow.why}.` : 'Cơ thể đang tự điều chỉnh kéo nó về mức bình thường.';
  return `${label} ${phase === 'high' ? 'cao hơn' : 'thấp hơn'} bình thường và ${move}. ${why}`;
}

/** Vật cầm vẽ quanh gốc (0, 0): viên đường, cốc nước, giọt máu */
const ICON: Record<FeedbackData['hold']['icon'], React.ReactNode> = {
  sugar: (
    <g stroke="#78716C" strokeWidth={1.5} strokeLinejoin="round">
      <path d="M-13,-6 L0,-13 L13,-6 L0,1 Z" fill="#FFFFFF" />
      <path d="M-13,-6 L0,1 V15 L-13,8 Z" fill="#EFEBE1" />
      <path d="M13,-6 L0,1 V15 L13,8 Z" fill="#DDD6C6" />
    </g>
  ),
  water: (
    <g strokeLinejoin="round">
      <path d="M-10,-3 L-8,14 H8 L10,-3 Z" fill="#60A5FA" />
      <path d="M-12,-14 L-8,14 H8 L12,-14" fill="none" stroke="#475569" strokeWidth={2} />
    </g>
  ),
  blood: <path d="M0,-15 C6,-5 11,0 11,6 A11,11 0 0 1 -11,6 C-11,0 -6,-5 0,-15 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth={1.5} />,
};

/** Hệ điều hòa ngược: biến được điều hòa theo thời gian + sơ đồ tiếp nhận → điều khiển → thực hiện → kết quả. */
export const FeedbackSystem: React.FC<{id: string; data: FeedbackData}> = ({id, data}) => {
  const [vals, setVals] = useState<P>(() => Object.fromEntries(data.params.map((q) => [q.key, q.value])));
  useVoiceParams(id, data.params, (k, v) => setVals((x) => (x[k] === v ? x : {...x, [k]: v})));
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(data.toggles.map((q) => [q.key, q.value])));
  const [ti, setTi] = useState(Math.round(data.eventAt / data.dt) + 20);
  const series = useMemo(() => data.simulate(vals, on), [data, vals, on]);
  const v = data.variable;
  const n = series.length - 1;
  const i = Math.min(ti, n);
  const sx = (k: number) => L + (k / n) * (W - L - R);
  const sy = (y: number) => H - B - ((Math.min(v.yRange[1], Math.max(v.yRange[0], y)) - v.yRange[0]) / (v.yRange[1] - v.yRange[0])) * (H - B - T);
  const d = series.map((y, k) => `${k ? 'L' : 'M'}${sx(k).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');
  const phase = phaseOf(series[i], v.band);
  // "Lý thuyết": ctx.t = thời điểm con trỏ (theo đơn vị thời gian của mô hình); mark dùng x theo thời gian
  const theory = useTheory(id);
  const fctx = {p: vals, s: Object.fromEntries(Object.entries(on).map(([k, b]) => [k, b ? '1' : '0'])), t: i * data.dt};
  const marks = theory.active ? marksOf<ChartMark>(theory.th as never, theory.active, fctx) : [];
  const st = data.states[phase];
  // lệch xa mức chuẩn nhất: có thể là đỉnh (tăng) hoặc đáy (giảm)
  const peak = series.reduce((a, b) => (Math.abs(b - v.setpoint) > Math.abs(a - v.setpoint) ? b : a), v.setpoint);
  const peakName = peak < v.setpoint ? 'Đáy' : 'Đỉnh';
  const fin = series[n];
  const tick = (f: number) => Math.round(f * data.tMax);
  const boxes: [string, string][] = [
    ['Tiếp nhận', data.sense],
    ['Điều khiển', st.control],
    ['Thực hiện', st.effect],
    ['Kết quả', st.result],
  ];

  // bảng phấn: kéo vật (viên đường…) lên / xuống ở vạch sự kiện = đổi mức tác động; cầm điểm trên đường cong = đi theo thời gian
  const chalk = useChalkOn();
  const svgRef = useRef<SVGSVGElement>(null);
  const q0 = data.params[0];
  const [chip, setChip] = useState(q0.key);
  const [yBot, yTop] = data.hold.flip ? [T + 40, H - B - 22] : [H - B - 22, T + 40]; // chỗ của giá trị nhỏ nhất, lớn nhất
  const dose: [number, number] = [sx(data.eventAt / data.dt), yBot + ((vals[q0.key] - q0.min) / (q0.max - q0.min)) * (yTop - yBot)];
  const point: [number, number] = [sx(i), sy(series[i])];
  const saved = useRef({vals, ti});
  const start = () => void (saved.current = {vals, ti});
  const cancel = () => {
    setVals(saved.current.vals);
    setTi(saved.current.ti);
  };
  useHold({
    box: svgRef, start, cancel, far: chip === q0.key, spot: () => toScreen(svgRef.current, ...dose),
    move: (x, y) => {
      const w = toView(svgRef.current, x, y);
      if (!w) return;
      const raw = q0.min + ((yBot - w[1]) / (yBot - yTop)) * (q0.max - q0.min);
      const v = Math.min(q0.max, Math.max(q0.min, Number((q0.min + Math.round((raw - q0.min) / q0.step) * q0.step).toFixed(6))));
      setVals((s) => (s[q0.key] === v ? s : {...s, [q0.key]: v}));
    },
  });
  useHold({
    box: svgRef, start, cancel, far: chip === '__t', spot: () => toScreen(svgRef.current, ...point),
    move: (x, y) => {
      const w = toView(svgRef.current, x, y);
      if (w) setTi(Math.min(n, Math.max(0, Math.round(((w[0] - L) / (W - L - R)) * n))));
    },
  });

  const tell = feedbackTell(data, series, i, on);
  useEffect(() => liveChanged(), [tell]);
  useLiveModel(() => ({
    id,
    tell: () => tell,
    controls: [...liveControls({sliders: data.params}, vals, {}), ...data.toggles.map((q): LiveControl => ({key: q.key, label: q.label, kind: 'toggle', value: on[q.key] ? 1 : 0}))],
    readouts: [[v.label, `${fmtNum(series[i], 3)} ${v.unit}`], ['Mức hiện tại', PHASE_NAME[phase]], ...boxes],
    set: (k, x) => (data.toggles.some((q) => q.key === k) ? setOn((o) => ({...o, [k]: !!Number(x)})) : setVals((o) => ({...o, [k]: Number(x)}))),
    reset: () => (setVals(Object.fromEntries(data.params.map((q) => [q.key, q.value]))), setOn(Object.fromEntries(data.toggles.map((q) => [q.key, q.value])))),
  }));
  useNarration(
    introOf(id, [`Đại lượng được điều hòa là ${v.label}, mức chuẩn ${fmtNum(v.setpoint, 3)} ${v.unit}, khoảng bình thường từ ${fmtNum(v.band[0], 3)} đến ${fmtNum(v.band[1], 3)}`, `Tác động: ${data.eventLabel}`, data.note]),
    [
      ...(quizTrial() ? [] : [['Đang diễn ra', tell] as [string, string]]),
      ...paramLines(data.params, vals),
      ...data.toggles.map((q): [string, string] => [q.label, on[q.key] ? 'bật' : 'tắt']),
      ['Thời điểm', `${fmtNum(i * data.dt, 3)} ${data.timeUnit}`],
      [v.label, `${fmtNum(series[i], 3)} ${v.unit}`],
      ['Mức hiện tại', PHASE_NAME[phase]],
      ...boxes,
      [peak < v.setpoint ? 'Giá trị thấp nhất' : 'Giá trị cao nhất', `${fmtNum(peak, 3)} ${v.unit}`],
      ['Giá trị cuối', `${fmtNum(fin, 3)} ${v.unit}`],
    ],
  );

  return (
    <div className="p-4 flex flex-wrap items-start gap-3" data-testid="feedback-system" data-preset={id} data-phase={phase}>
      <div className="flex-[3_1_320px] min-w-0 flex flex-col gap-3">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className={`w-full rounded-2xl border border-[#1D1B16]/15 ${CHART_BG}`} data-testid="feedback-chart">
        <rect x={L} y={sy(v.band[1])} width={W - L - R} height={sy(v.band[0]) - sy(v.band[1])} fill="#10B981" opacity="0.12" />
        <line x1={L} y1={sy(v.setpoint)} x2={W - R} y2={sy(v.setpoint)} stroke="#059669" strokeDasharray="5 4" />
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <text x={sx(f * n)} y={H - B + 14} fontSize="10" textAnchor="middle" fill="#78716C">{tick(f)}</text>
            <text x={L - 6} y={sy(v.yRange[0] + f * (v.yRange[1] - v.yRange[0])) + 3} fontSize="10" textAnchor="end" fill="#78716C">{fmtNum(v.yRange[0] + f * (v.yRange[1] - v.yRange[0]), 3)}</text>
          </g>
        ))}
        <text x={(L + W - R) / 2} y={H - 6} fontSize="11" textAnchor="middle" fill="#57534E">thời gian ({data.timeUnit})</text>
        <text x={sx(data.eventAt / data.dt) + 4} y={T + 10} fontSize="10" fill="#B45309">{data.eventLabel}</text>
        <line x1={sx(data.eventAt / data.dt)} y1={T} x2={sx(data.eventAt / data.dt)} y2={H - B} stroke="#D97706" strokeDasharray="2 3" />
        <g opacity={marks.length ? 0.4 : 1}>
          <CurvePath d={d} color="#2563EB" testid="feedback-curve" />
        </g>
        <line x1={sx(i)} y1={T} x2={sx(i)} y2={H - B} stroke="#18181B" strokeDasharray="4 3" />
        <circle cx={sx(i)} cy={sy(series[i])} r="5" fill="#fff" stroke="#2563EB" strokeWidth="2.5" />
        {marks.length > 0 && (
          <ChartMarkLayer marks={marks} sx={(x) => sx(x / data.dt)} sy={sy} x0={0} x1={data.tMax} y0={v.yRange[0]} y1={v.yRange[1]} pathOf={() => d} fn={(_cid, x) => series[Math.max(0, Math.min(n, Math.round(x / data.dt)))]} />
        )}
        {chalk && (
          <>
            <GripRing x={point[0]} y={point[1]} sub />
            <g transform={`translate(${dose[0]} ${dose[1]})`} data-testid="feedback-hold">{ICON[data.hold.icon]}</g>
            <GripRing x={dose[0]} y={dose[1]} name={data.hold.name} />
          </>
        )}
      </svg>
      <TheoryPanel state={theory} ctx={fctx} />

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-stone-700">
        <span>{v.label} lúc {i * data.dt} {data.timeUnit}: <b data-testid="feedback-now" className="font-mono text-[#1D1B16]">{fmtNum(series[i], 3)} {v.unit}</b></span>
        <span>{peakName}: <b data-testid="feedback-peak" data-value={peak.toFixed(3)} className="font-mono">{fmtNum(peak, 3)}</b></span>
        <span>Cuối: <b data-testid="feedback-final" data-value={fin.toFixed(3)} className="font-mono">{fmtNum(fin, 3)}</b></span>
        <span className={`ml-auto px-2 py-0.5 rounded-md border font-semibold ${PHASE_STYLE[phase]}`} data-testid="feedback-phase-label">{PHASE_NAME[phase]}</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2" data-testid="feedback-nodes">
        {boxes.map(([k, text], idx) => (
          <div key={k} className={`rounded-lg border p-2 text-xs ${PHASE_STYLE[phase]}`}>
            <div className="text-[10px] uppercase tracking-wide opacity-70">{idx + 1}. {k}</div>
            <div className="font-medium mt-0.5 leading-snug">{text}</div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-stone-500 -mt-1">Kết quả tác động ngược trở lại bộ phận tiếp nhận (liên hệ ngược).</p>

      </div>
      <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3 flex-[2_1_260px] min-w-0 flex flex-col gap-2">
        <HandControl
          initial={q0.key}
          onPick={setChip}
          targets={[...data.params, {key: '__t', label: `Thời điểm (${data.timeUnit})`, min: 0, max: n, step: 1}]}
          set={(k, x) => (k === '__t' ? setTi(x) : setVals((s) => (s[k] === x ? s : {...s, [k]: x})))}
        />
        <Slider testid="feedback-cursor" label={`Thời điểm (${data.timeUnit})`} value={i} min={0} max={n} step={1} onChange={setTi} fmt={(x) => String(x * data.dt)} />
        {data.params.map((q) => (
          <Slider
            key={q.key}
            testid={`feedback-param-${q.key}`}
            label={`${q.label}${q.unit ? ` (${q.unit})` : ''}`}
            value={vals[q.key]}
            min={q.min}
            max={q.max}
            step={q.step}
            onChange={(x) => setVals((s) => ({...s, [q.key]: x}))}
          />
        ))}
        <div className="flex flex-wrap gap-3">
          {data.toggles.map((q) => (
            <label key={q.key} className="flex min-h-[44px] items-center gap-2 text-xs text-stone-700 cursor-pointer">
              <input data-testid={`feedback-toggle-${q.key}`} type="checkbox" className="h-5 w-5 shrink-0" checked={on[q.key]} onChange={(e) => setOn((s) => ({...s, [q.key]: e.target.checked}))} />
              {q.label}
            </label>
          ))}
        </div>
        <TheoryToggle state={theory} />
        {data.note && <p className="text-[11px] text-stone-500">{data.note}</p>}
      </div>
    </div>
  );
};
