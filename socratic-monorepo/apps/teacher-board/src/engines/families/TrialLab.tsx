'use client';

import React, {useMemo, useRef, useState} from 'react';
import {useVoiceParams} from '../../utils/voice/useVoiceParams';
import {GripRing, HandControl, toScreen, toView, useChalkOn, useHold} from './HandControl';
import type {TrialData} from '../../utils/presets/types';
import {CHART_BG} from '../visualKit';
import {ChalkBar, ControlPanel, initialP, initialS, liveControls} from './Controls';
import {useLiveModel} from '../../utils/liveModel';
import {TheoryPanel, TheoryToggle, useTheory} from './TheoryPanel';
import {introOf, paramLines, rangesOf, useNarration} from './Narration';
import {marksOf, type TrialMark} from '../../utils/formulas';

/** Bộ sinh số giả ngẫu nhiên có hạt giống: cùng hạt giống cho cùng chuỗi thử (kiểm thử được). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 560;
const H = 150;
const pct = (v: number) => `${(100 * v).toLocaleString('vi-VN', {maximumFractionDigits: 1})} %`;
const MAX_TRIALS = 20000;
/** khay của cốc xóc (viewBox) và quãng đường cốc phải đi để ra một mẻ SHAKE lần thử */
const TRAY_H = 120;
const SHAKE_PATH = 30;
const SHAKE = 10;

/** Thí nghiệm ngẫu nhiên lặp: tần suất quan sát so với xác suất lí thuyết, luật số lớn. */
export const TrialLab: React.FC<{id: string; data: TrialData}> = ({id, data}) => {
  const [p, setPs] = useState(() => initialP(data));
  const [s, setSs] = useState(() => initialS(data));
  const [run, setRun] = useState<{seq: number[]; rng: () => number; seed: number}>(() => ({seq: [], rng: mulberry32(1), seed: 1}));
  const [pick, setPick] = useState(0);

  const outs = data.outcomes(p, s);
  const theory = data.theory(p, s);
  const counts = useMemo(() => {
    const c = outs.map(() => 0);
    for (const k of run.seq) if (k >= 0 && k < c.length) c[k]++;
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.seq, outs.length]);
  const n = run.seq.length;
  const sel = Math.min(pick, outs.length - 1);

  const reset = (seed = run.seed + 1) => setRun({seq: [], rng: mulberry32(seed), seed});
  const add = (k: number) =>
    setRun((r) => {
      const seq = r.seq.slice();
      for (let i = 0; i < k && seq.length < MAX_TRIALS; i++) seq.push(data.trial(r.rng, p, s));
      return {...r, seq};
    });
  const change = (fn: () => void) => {
    fn();
    reset(run.seed);
  };
  // giọng nói đổi tham số như kéo tay: làm lại chuỗi thử để số liệu cũ không đứng cạnh tham số mới
  useVoiceParams(id, data.sliders, (k, v) => p[k] !== v && change(() => setPs((x) => ({...x, [k]: v}))));

  // tần suất tích lũy của kết quả đang chọn, lấy mẫu ≤ 120 điểm
  const path = useMemo(() => {
    if (n === 0) return '';
    const step = Math.max(1, Math.floor(n / 120));
    let c = 0;
    let d = '';
    for (let i = 1; i <= n; i++) {
      if (run.seq[i - 1] === sel) c++;
      if (i % step === 0 || i === n) d += `${d ? 'L' : 'M'}${(40 + ((i / n) * (W - 56))).toFixed(1)},${(H - 24 - (c / i) * (H - 40)).toFixed(1)}`;
    }
    return d;
  }, [run.seq, n, sel]);
  const ty = H - 24 - (theory[sel] ?? 0) * (H - 40);
  // "Lý thuyết": ctx.t = số lần đã thử; mark chọn thanh / vạch lí thuyết / đường tần suất
  const th = useTheory(id);
  const chalk = useChalkOn(); // bảng phấn: ô chọn thành nút (phấn không mở được danh sách thả)
  useLiveModel(() => ({
    id,
    controls: liveControls(data, p, s),
    readouts: [['Số lần đã thử', String(n)], ...outs.map((o, k): [string, string] => [o.label, `${n ? `tần suất ${pct(counts[k] / n)}, ` : ''}xác suất lí thuyết ${pct(theory[k] ?? 0)}`])],
    set: (k, v) => change(() => (typeof v === 'string' ? setSs((x) => ({...x, [k]: v})) : setPs((x) => ({...x, [k]: v})))),
    run: (on) => on && add(100),
    reset: () => reset(run.seed),
  }));
  useNarration(
    introOf(id, [`Thí nghiệm ngẫu nhiên, mỗi lần thử có thể ra: ${outs.map((o) => o.label).join(', ')}`, rangesOf(data.sliders), data.note]),
    [
      ...paramLines(data.sliders, p, s),
      ['Số lần đã thử', String(n)],
      ...outs.map((o, k): [string, string] => [o.label, `${n ? `ra ${counts[k]} lần, tần suất ${pct(counts[k] / n)}` : 'chưa thử'}, xác suất lí thuyết ${pct(theory[k] ?? 0)}`]),
    ],
  );
  // bảng phấn: cầm cốc mà lắc, cứ đi một quãng thì ra thêm một mẻ
  const trayRef = useRef<SVGSVGElement>(null);
  const [cup, setCup] = useState<[number, number]>([W / 2, TRAY_H / 2]);
  const [chip, setChip] = useState('');
  const shake = useRef({run, at: null as [number, number] | null, far: 0});
  useHold({
    box: trayRef,
    far: !chip,
    spot: () => toScreen(trayRef.current, ...cup),
    start: () => void (shake.current = {run, at: null, far: 0}),
    move: (x, y) => {
      const q = toView(trayRef.current, x, y);
      if (!q) return;
      const k = shake.current;
      if (k.at) k.far += Math.hypot(q[0] - k.at[0], q[1] - k.at[1]);
      k.at = q;
      setCup([Math.min(W - 40, Math.max(40, q[0])), Math.min(TRAY_H - 36, Math.max(36, q[1]))]);
      const batch = Math.floor(k.far / SHAKE_PATH);
      if (batch) {
        k.far -= batch * SHAKE_PATH;
        add(batch * SHAKE);
      }
    },
    end: () => setCup([W / 2, TRAY_H / 2]),
    cancel: () => {
      setRun(shake.current.run);
      setCup([W / 2, TRAY_H / 2]);
    },
  });
  const tctx = {p, s, t: n};
  const setP = (k: string, v: number) => change(() => setPs((x) => ({...x, [k]: v})));
  const setS = (k: string, v: string) => change(() => setSs((x) => ({...x, [k]: v})));
  const marks = th.active ? marksOf<TrialMark>(th.th as never, th.active, tctx) : [];
  const lit = (k: TrialMark['k'], i?: number) => marks.some((m) => m.k === k && (i === undefined || (m as {i?: number}).i === i));

  return (
    <div className="p-4 flex flex-wrap items-start gap-3" data-testid="trial-lab" data-preset={id} data-trials={n}>
      <div className="flex-[3_1_320px] min-w-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {[1, 10, 100, 1000].map((k) => (
          <button key={k} type="button" data-testid={`trial-run-${k}`} onClick={() => add(k)} className="inline-flex items-center justify-center min-h-[32px] rounded-[10px] border border-[#1D1B16]/25 bg-white px-3.5 py-1 text-xs font-medium text-[#1D1B16] font-medium hover:bg-stone-50">
            +{k} {data.unit}
          </button>
        ))}
        <button type="button" data-testid="trial-reset" onClick={() => reset()} className="inline-flex items-center justify-center min-h-[32px] rounded-[10px] border border-[#1D1B16]/25 bg-white px-3.5 py-1 text-xs font-medium text-[#1D1B16] text-stone-600">
          Làm lại
        </button>
        <span className="ml-auto text-xs text-stone-600">
          Đã thử <b data-testid="trial-count" data-lit={lit('count') || undefined} className={`font-mono ${lit('count') ? 'rounded bg-amber-300 px-1 ring-4 ring-amber-400' : ''}`}>{n}</b> {data.unit}
        </span>
      </div>

      {chalk && (
        <svg ref={trayRef} viewBox={`0 0 ${W} ${TRAY_H}`} className="w-full rounded-2xl border border-[#1D1B16]/15 bg-[#EEEAE0]" data-testid="trial-tray">
          <text x={12} y={TRAY_H - 10} fontSize={11} fill="#57534E">Cầm {data.holdName} mà lắc: mỗi quãng lắc thêm {SHAKE} {data.unit}</text>
          <g transform={`translate(${cup[0]} ${cup[1]})`}>
            <path d="M-24,-22 L-18,24 H18 L24,-22 Z" fill="#FFFFFF" fillOpacity={0.75} stroke="#475569" strokeWidth={2} strokeLinejoin="round" />
            {/* trong cốc là 9 kết quả mới nhất, tô màu theo loại */}
            {run.seq.slice(-9).map((k, i) => <circle key={i} cx={-11 + (i % 3) * 11} cy={17 - Math.floor(i / 3) * 11} r={5} fill={outs[k]?.color ?? '#A8A29E'} stroke="#FFFFFF" />)}
          </g>
          <GripRing x={cup[0]} y={cup[1]} name={data.holdName} r={32} />
        </svg>
      )}
      <div className="rounded-2xl border border-[#1D1B16]/15 bg-white p-3 flex flex-col gap-1.5" data-testid="trial-bars">
        {outs.map((o, i) => {
          const f = n ? counts[i] / n : 0;
          return (
            <button key={o.label} type="button" onClick={() => setPick(i)} data-lit={lit('bar', i) || undefined} data-testid={`trial-bar-${i}`} data-count={counts[i]} aria-pressed={i === sel} className={`flex items-center gap-2 text-left text-xs ${i === sel ? 'font-semibold' : ''}`}>
              <span className="w-40 shrink-0 text-stone-700">{o.label}</span>
              <span className={`relative h-4 flex-1 rounded bg-stone-100 ${lit('bar', i) ? 'ring-4 ring-amber-400/80' : ''}`}>
                <span className={`absolute inset-y-0 left-0 rounded ${lit('freq', i) ? 'ring-4 ring-amber-400' : ''}`} style={{width: `${100 * f}%`, background: o.color}} />
                <span className={`absolute inset-y-[-2px] w-0.5 bg-stone-900 ${lit('theory', i) ? 'outline outline-[5px] outline-amber-400' : ''}`} style={{left: `${100 * (theory[i] ?? 0)}%`}} title="xác suất lí thuyết" />
              </span>
              <span className="w-28 shrink-0 font-mono tabular-nums">
                <span data-testid={`trial-freq-${i}`}>{pct(f)}</span> / <span data-testid={`trial-theory-${i}`}>{pct(theory[i] ?? 0)}</span>
              </span>
            </button>
          );
        })}
        <p className="text-[11px] text-stone-500">Thanh màu: tần suất quan sát. Vạch đen: xác suất lí thuyết. Chạm một dòng để theo dõi tần suất tích lũy của nó.</p>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className={`w-full rounded-2xl border border-[#1D1B16]/15 ${CHART_BG}`} data-testid="trial-chart">
        <line x1="40" y1={H - 24} x2={W - 16} y2={H - 24} stroke="#A8A29E" />
        <line x1="40" y1="10" x2="40" y2={H - 24} stroke="#A8A29E" />
        <text x="34" y="14" fontSize="10" textAnchor="end" fill="#78716C">100%</text>
        <text x="34" y={H - 22} fontSize="10" textAnchor="end" fill="#78716C">0</text>
        <text x={(W + 24) / 2} y={H - 6} fontSize="11" textAnchor="middle" fill="#57534E">số lần thử (tần suất tích lũy của “{outs[sel]?.label}”)</text>
        <line x1="40" y1={ty} x2={W - 16} y2={ty} stroke="#18181B" strokeDasharray="5 4" />
        {path && <path d={path} fill="none" stroke={outs[sel]?.color ?? '#2563EB'} strokeWidth="2.2" data-testid="trial-path" />}
      </svg>

      <TheoryPanel state={th} ctx={tctx} />
      </div>
      <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3 flex-[2_1_260px] min-w-0 flex flex-col gap-2">
        <TheoryToggle state={th} />
        {chalk && (
          <ChalkBar c={data} p={p} s={s} setP={setP} setS={setS}>
            <HandControl onPick={setChip} targets={(data.sliders ?? []).filter((q) => !q.when || q.when[1].includes(s[q.when[0]]))} set={(k, v) => p[k] !== v && setP(k, v)} />
          </ChalkBar>
        )}
        <ControlPanel prefix="trial" c={chalk ? {sliders: data.sliders} : data} p={p} s={s} setP={setP} setS={setS} />
        {data.note && <p className="text-[11px] text-stone-500">{data.note}</p>}
      </div>
    </div>
  );
};
