'use client';

import React, {useEffect, useId, useMemo, useRef, useState} from 'react';
import {useVoiceParams} from '../../utils/voice/useVoiceParams';
import {GRIP_HIT_PX, HandControl, reaches, useChalkOn} from './HandControl';
import {handGrab} from '../../utils/chalkFrame';

import type {CurveData, P} from '../../utils/presets/types';
import {allow, axisMarks, useVeil, veilCurve, veiledKey, veilSpoken, veilText} from '../../utils/problem/veil';
import {CHART_BG, CurvePath} from '../visualKit';
import {Slider} from '../StemModelEngines';
import {Readouts, liveControls} from './Controls';
import {liveChanged, useLiveModel} from '../../utils/liveModel';
import {quizTrial} from '../../utils/quizTrial';
import {effects} from '../../utils/story';
import {LabelFooter, LabelSet} from '../LabelMode';
import {niceTicks} from '../../utils/presets/physKit';
import {sig4} from '../../utils/presets/sceneKit';
import {TheoryPanel, TheoryToggle, useTheory} from './TheoryPanel';
import {ChartMarkLayer} from './ChartMarks';
import {marksOf, type ChartMark} from '../../utils/formulas';
import {introOf, paramLines, useNarration} from './Narration';
import {curveWords} from '../../utils/narrate';

const W = 560;
const H = 300;
const L = 52;
const B = 40;
const T = 14;
const R = 16;
const N = 200;
const fmt = (v: number, _digits?: number) => sig4(v);

const resolve = <V,>(v: V | ((p: P) => V), p: P): V => (typeof v === 'function' ? (v as (p: P) => V)(p) : v);

// ---------------------------------------------------------------- bảng phấn: tay cầm đồ thị
// Mọi toạ độ ở đây là toạ độ hình SVG (W × H). Gần vạch con trỏ → kéo con trỏ; gần một đường → kéo đường lên xuống.
// fx = vị trí cột màn hình (0…1 bề rộng vùng vẽ): tay giữ một cột, vì trục x có thể co giãn theo tham số
const screenY = (data: CurveData, p: P, curve: string, fx: number) => {
  const [x0, x1] = resolve(data.xRange, p);
  const x = x0 + fx * (x1 - x0);
  const [y0, y1] = resolve(data.yRange, p);
  const y = data.curves.find((c) => c.id === curve)!.fn(x, p);
  return Number.isFinite(y) ? H - B - ((Math.max(y0, Math.min(y1, y)) - y0) / (y1 - y0)) * (H - B - T) : NaN;
};
const valuesOf = (q: CurveData['params'][number], n: number) =>
  Array.from({length: n + 1}, (_, i) => {
    const v = q.min + ((q.max - q.min) * i) / n;
    return q.step > 0 ? Math.min(q.max, q.min + Math.round((v - q.min) / q.step) * q.step) : v;
  });
/** Tham số làm đường `curve` dịch nhiều nhất (theo màn hình) tại cột fx — null nếu không tham số nào dịch nổi 10 px. */
export function curveParamAt(data: CurveData, p: P, curve: string, fx: number): string | null {
  let best: string | null = null;
  let most = 10;
  for (const q of data.params) {
    const ys = valuesOf(q, 24).map((v) => screenY(data, {...p, [q.key]: v}, curve, fx)).filter(Number.isFinite);
    const sweep = ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
    if (sweep > most) (most = sweep), (best = q.key);
  }
  return best;
}
/** Giá trị của `key` để đường `curve` đi qua tung độ màn hình Y tại cột fx (gần nhất; hoà thì lấy giá trị gần giá trị đang có). */
export function solveCurveParam(data: CurveData, p: P, key: string, curve: string, fx: number, Y: number): number {
  const q = data.params.find((k) => k.key === key)!;
  let best = p[key];
  let bd = Infinity;
  for (const v of valuesOf(q, 240)) {
    const d = Math.abs(screenY(data, {...p, [key]: v}, curve, fx) - Y);
    if (d < bd - 0.5 || (Math.abs(d - bd) <= 0.5 && Math.abs(v - p[key]) < Math.abs(best - p[key]))) (bd = d), (best = v);
  }
  return best;
}
/** Vật tay chạm tại (X, Y) hình SVG: con trỏ hay đường nào, cách bao xa (đơn vị hình). */
export function curveGripAt(data: CurveData, p: P, cur: number, X: number, Y: number, reach: number) {
  if (X < L - reach / 2 || X > W - R + reach / 2 || Y < T - reach / 2 || Y > H - B + reach / 2) return null;
  const sxc = L + cur * (W - L - R);
  if (Math.abs(X - sxc) < reach * 0.4) return {kind: 'cur' as const, d: Math.abs(X - sxc), off: sxc - X};
  const fx = Math.max(0, Math.min(1, (X - L) / (W - L - R)));
  let hit: {kind: 'curve'; d: number; off: number; curve: string; key: string; fx: number} | null = null;
  for (const c of data.curves) {
    const y = screenY(data, p, c.id, fx);
    const d = Math.abs(y - Y);
    if (!(d < reach) || (hit && d >= hit.d)) continue;
    const key = curveParamAt(data, p, c.id, fx);
    if (key) hit = {kind: 'curve', d, off: y - Y, curve: c.id, key, fx};
  }
  return hit;
}

/** Đồ thị đáp ứng có thanh trượt tham số, con trỏ x và bảng giá trị: dùng chung cho nhiều mô phỏng. */
export const CurveLab: React.FC<{id: string; data: CurveData}> = ({id, data: full}) => {
  // dựng từ đề bài: che số tính ra, dáng đồ thị giữ nguyên
  const veil = useVeil();
  const data = useMemo(() => (veil ? veilCurve(full, veil) : full), [full, veil]);
  const [vals, setVals] = useState<P>(() => Object.fromEntries(data.params.map((q) => [q.key, q.value])));
  const [cur, setCur] = useState(0.35);
  useVoiceParams(id, data.params, (k, v) => setVals((x) => (x[k] === v ? x : {...x, [k]: v})));
  const [x0, x1] = resolve(data.xRange, vals);
  const [y0, y1] = resolve(data.yRange, vals);
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y: number) => H - B - ((y - y0) / (y1 - y0)) * (H - B - T);
  const xc = x0 + cur * (x1 - x0);
  // "Lý thuyết": đại lượng chọn trong công thức → hình làm nổi trên đồ thị; ctx.t = giá trị x của con trỏ
  const theory = useTheory(id);
  const chalk = useChalkOn(); // bảng phấn: lý thuyết hiện sẵn cho HS đọc
  const told = data.tell?.(vals, xc) ?? '';
  const tell = veil ? veilSpoken(told, veil.given, true) : told;
  useEffect(() => liveChanged(), [tell]);
  // đọc cho HS khiếm thị: hiện tượng lúc này, rồi dáng từng đường thành lời, đọc lại khi tham số làm đường đổi
  useNarration(
    introOf(id, [`Đồ thị có trục ngang là ${data.xLabel}, trục đứng là ${data.yLabel}`, `Gồm ${data.curves.length} đường: ${data.curves.map((c) => c.label).join('; ')}`, data.note]),
    [
      ...(tell && !quizTrial() ? [['Đang diễn ra', tell] as [string, string]] : []),
      ...paramLines(data.params, vals, {}, veil),
      ...data.curves.map((c): [string, string] => [`Đường ${c.label}`, curveWords(Array.from({length: 81}, (_, i) => x0 + ((x1 - x0) * i) / 80).map((x) => [x, c.fn(x, vals)]), (v) => fmt(v))]).map(([l, w]): [string, string] => [l, veil ? veilSpoken(w, veil.given, true) : w]),
      ...(veil ? [] : [[`Con trỏ ở ${data.xLabel}`, fmt(xc)] as [string, string]]),
      ...(veil ? [] : data.curves).map((c): [string, string] => [`Tại con trỏ, ${c.label}`, Number.isFinite(c.fn(xc, vals)) ? fmt(c.fn(xc, vals)) : 'không xác định']),
      ...(data.readouts ?? []).map((r): [string, string] => [r.label, r.value(vals)]),
    ],
  );
  useLiveModel(() => ({
    id,
    tell: data.tell && (() => tell),
    effects: () => effects(liveControls({sliders: data.params}, vals, {}), vals, (q) => (full.readouts ?? []).map((r) => [r.label, r.value(q)])),
    controls: liveControls({sliders: data.params}, vals, {}, veil),
    readouts: (data.readouts ?? []).map((r) => [r.label, r.value(vals)]),
    set: (k, v) => setVals((x) => ({...x, [k]: Number(v)})),
    reset: () => setVals(Object.fromEntries(data.params.map((q) => [q.key, q.value]))),
  }));
  // bảng phấn: tay đặt lên vạch con trỏ hoặc lên một đường thì cầm nó (chuột, thanh trượt giữ nguyên)
  const svgRef = useRef<SVGSVGElement>(null);
  const [chip, setChip] = useState('__cur');
  const live = useRef({vals, cur, chip});
  live.current = {vals, cur, chip};
  useEffect(() => {
    let g: ReturnType<typeof curveGripAt> = null;
    let saved: {vals: P; cur: number} | null = null;
    /** con trỏ (giữa chiều cao hình) hoặc điểm đang cầm trên đường, px màn hình */
    const spot = (): [number, number] | null => {
      const m = svgRef.current?.getScreenCTM();
      if (!m) return null;
      const {vals: p, cur: c} = live.current;
      const X = L + (g?.kind === 'curve' ? g.fx : c) * (W - L - R);
      const Y = g?.kind === 'curve' ? screenY(data, p, g.curve, g.fx) : (T + H - B) / 2;
      return [m.a * X + m.e, m.d * Y + m.f];
    };
    const toSvg = (x: number, y: number) => {
      const m = svgRef.current?.getScreenCTM();
      if (!m) return null;
      const i = m.inverse();
      return {X: i.a * x + i.c * y + i.e, Y: i.b * x + i.d * y + i.f, k: m.a};
    };
    const at = (x: number, y: number) => {
      const q = toSvg(x, y);
      return q ? {q, g: curveGripAt(data, live.current.vals, live.current.cur, q.X, q.Y, GRIP_HIT_PX / q.k)} : null;
    };
    return handGrab.add({
      hit: (x, y) => {
        const h = at(x, y);
        return h?.g ? h.g.d * h.q.k : null;
      },
      // tay đặt chỗ khác: cầm vạch con trỏ (đang chọn một tham số thì để tay chỉnh tham số đó như cũ)
      reach: (x, y) => (live.current.chip === '__cur' && reaches(svgRef.current, x, y) ? spot() : null),
      spot,
      start: (x, y) => {
        g = at(x, y)?.g ?? null;
        saved = {...live.current};
      },
      move: (x, y) => {
        const q = toSvg(x, y);
        if (!q || !g) return;
        if (g.kind === 'cur') setCur(Math.max(0, Math.min(1, (q.X + g.off - L) / (W - L - R))));
        else {
          const {key, curve, fx, off} = g;
          setVals((v) => {
            const nv = solveCurveParam(data, v, key, curve, fx, q.Y + off);
            return v[key] === nv ? v : {...v, [key]: nv};
          });
        }
      },
      end: () => ((g = null), (saved = null)),
      cancel: () => {
        if (saved) setVals(saved.vals), setCur(saved.cur);
        g = saved = null;
      },
    });
  }, [data]);
  const marks = theory.active ? marksOf<ChartMark>(theory.th as never, theory.active, {p: vals, s: {}, t: xc}) : [];

  const clipId = `cv${useId().replace(/\W/g, '')}`;
  const paths = useMemo(
    () =>
      data.curves.map((c) => {
        let d = '';
        let pen = false;
        for (let i = 0; i <= N; i++) {
          const x = x0 + ((x1 - x0) * i) / N;
          const y = c.fn(x, vals);
          if (!Number.isFinite(y)) {
            pen = false;
            continue;
          }
          // ngoài khung thì để khung cắt (clipPath), không kẹp vào mép: kẹp sẽ vẽ ra một đoạn nằm ngang không có thật
          const yy = Math.max(2 * y0 - y1, Math.min(2 * y1 - y0, y));
          d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(yy).toFixed(1)}`;
          pen = true;
        }
        return d;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, vals, x0, x1, y0, y1],
  );
  // vạch chia tròn số (0 · 25 · 50…) thay cho chia tư khoảng (26,25 · 78,75): nhãn trục đọc được ngay
  // dựng từ đề: lưới và số trên trục đọc ra được đáp số nên chỉ đánh dấu số đề cho
  const g = veil && allow(veil, data.params, vals);
  const unitOf = (l: string) => /\(([^()]*)\)$/.exec(l)?.[1] ?? '';
  const xt = g ? axisMarks(unitOf(data.xLabel), x0, x1, g) : niceTicks(x0, x1, 5);
  const yt = g ? axisMarks(unitOf(data.yLabel), y0, y1, g) : niceTicks(y0, y1, 5);

  const hand = (
    <HandControl
      initial="__cur"
      onPick={setChip}
      targets={[{key: '__cur', label: `${data.xLabel} (con trỏ)`, min: 0, max: 1, step: 0.005}, ...data.params]}
      set={(k, v) => (k === '__cur' ? setCur(v) : setVals((x) => (x[k] === v ? x : {...x, [k]: v})))}
    />
  );
  return (
    <div className="p-4 flex flex-wrap items-start gap-3" data-testid="curve-lab" data-preset={id}>
      <div className="flex-[3_1_320px] min-w-0 flex flex-col gap-3">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className={`w-full rounded-2xl border border-[#1D1B16]/15 ${CHART_BG}`} data-testid="curve-chart">
        <rect x={sx(x0)} y={sy(y1)} width={sx(x1) - sx(x0)} height={sy(y0) - sy(y1)} fill="none" stroke="#D9D3C4" />
        {xt.map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} y1={sy(y0)} x2={sx(v)} y2={sy(y1)} stroke={veil ? '#A8A29E' : '#E9E4D8'} strokeDasharray={veil ? '3 5' : undefined} />
            <text x={sx(v)} y={H - B + 14} fontSize="10" textAnchor="middle" fill="#78716C">{fmt(v, 3)}</text>
          </g>
        ))}
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={sx(x0)} y1={sy(v)} x2={sx(x1)} y2={sy(v)} stroke={veil ? '#A8A29E' : v === 0 && y0 < 0 ? '#B8B1A0' : '#E9E4D8'} strokeDasharray={veil ? '3 5' : undefined} />
            <text x={L - 6} y={sy(v) + 3} fontSize="10" textAnchor="end" fill="#78716C">{fmt(v, 3)}</text>
          </g>
        ))}
        {/* không còn lưới: hai trục có mũi tên để vẫn ra dáng một đồ thị */}
        {veil && <path d={`M${L} ${T - 6} V${H - B} H${W - R + 8} M${L - 4} ${T + 2} L${L} ${T - 7} L${L + 4} ${T + 2} M${W - R} ${H - B - 4} L${W - R + 9} ${H - B} L${W - R} ${H - B + 4}`} fill="none" stroke="#57534E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
        <text x={(L + W - R) / 2} y={H - 6} fontSize="11" textAnchor="middle" fill="#57534E">{data.xLabel}</text>
        <text x={12} y={(T + H - B) / 2} fontSize="11" textAnchor="middle" fill="#57534E" transform={`rotate(-90 12 ${(T + H - B) / 2})`}>{data.yLabel}</text>
        <clipPath id={clipId}><rect x={sx(x0)} y={sy(y1) - 2} width={sx(x1) - sx(x0)} height={sy(y0) - sy(y1) + 4} /></clipPath>
        <g opacity={marks.length ? 0.4 : 1} clipPath={`url(#${clipId})`}>
        {data.curves.map((c, i) => (
          <CurvePath key={c.id} d={paths[i]} color={c.color} dashed={c.dashed ? '6 4' : undefined} testid={`curve-path-${c.id}`} />
        ))}
        </g>
        <line x1={sx(xc)} y1={sy(y0)} x2={sx(xc)} y2={sy(y1)} stroke="#18181B" strokeDasharray="4 3" />
        {data.curves.map((c) => {
          const y = c.fn(xc, vals);
          return y >= y0 && y <= y1 ? <circle key={c.id} cx={sx(xc)} cy={sy(y)} r="5" fill="#fff" stroke={c.color} strokeWidth="2.5" /> : null;
        })}
        {marks.length > 0 && (
          <ChartMarkLayer marks={g ? marks.map((m) => ('label' in m && m.label ? {...m, label: veilText(m.label, g)} : m)) : marks} sx={sx} sy={sy} x0={x0} x1={x1} y0={y0} y1={y1} pathOf={(cid) => paths[data.curves.findIndex((c) => c.id === cid)]} fn={(cid, x) => data.curves.find((c) => c.id === cid)?.fn(x, vals) ?? NaN} />
        )}
      </svg>
      {chalk && hand}
      {!chalk && <TheoryPanel state={theory} ctx={{p: vals, s: {}, t: xc}} params={data.params} />}

      {data.strip && (
        <svg viewBox={`0 0 ${W} 46`} className="w-full" data-testid="curve-strip">
          <rect x={sx(x0)} y={2} width={sx(x1) - sx(x0)} height={28} rx={3} fill="#0B0B0F" />
          {Array.from({length: 240}, (_, i) => {
            const x = x0 + ((x1 - x0) * (i + 0.5)) / 240;
            const lv = Math.max(0, Math.min(1, data.strip!.level(x, vals)));
            return <rect key={i} x={sx(x0) + ((sx(x1) - sx(x0)) * i) / 240} y={2} width={(sx(x1) - sx(x0)) / 240 + 0.4} height={28} fill={data.strip!.color(x, vals)} opacity={Number.isFinite(lv) ? lv : 0} />;
          })}
          <line x1={sx(xc)} y1={0} x2={sx(xc)} y2={32} stroke="#FFFFFF" strokeDasharray="3 3" />
          <text x={(L + W - R) / 2} y={43} fontSize="10.5" textAnchor="middle" fill="#57534E">{data.strip.label}</text>
        </svg>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" data-testid="curve-legend">
        {data.curves.map((c) => (
          <span key={c.id} className="flex items-center gap-1.5">
            <i className="inline-block w-5 h-0.5" style={{background: c.color}} />
            <span className="text-stone-700">{c.label}</span>
            <b data-testid={`curve-value-${c.id}`} className="font-mono tabular-nums" style={{color: c.color}}>{veil ? '' : Number.isFinite(c.fn(xc, vals)) ? fmt(c.fn(xc, vals), 3) : '—'}</b>
          </span>
        ))}
      </div>

      </div>

      <div data-chalk-read={chalk || undefined} className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3.5 flex-[2_1_260px] min-w-0 flex flex-col gap-2.5">
        <LabelSet labels={[data.xLabel, ...data.params.map((q) => `${q.label}${q.unit ? ` (${q.unit})` : ''}`), ...(data.readouts ?? []).map((r) => r.label)]}>
        <Slider testid="curve-cursor" label={data.xLabel} value={cur} min={0} max={1} step={0.005} onChange={setCur} fmt={() => (veil ? '' : fmt(xc, 4))} />
        {data.params.map((q) => (
          <Slider
            key={q.key}
            testid={`curve-param-${q.key}`}
            label={`${q.label}${q.unit ? ` (${q.unit})` : ''}`}
            value={vals[q.key]}
            min={q.min}
            max={q.max}
            step={q.step}
            fmt={veiledKey(veil, q, vals) ? () => '?' : undefined}
            onChange={(v) => setVals((s) => ({...s, [q.key]: v}))}
          />
        ))}
        {chalk && data.params.length > 0 && <Readouts prefix="curve-set" items={paramLines(data.params, vals, {}, veil)} />}
        {data.readouts && <Readouts prefix="curve" items={data.readouts.map((r) => [r.label, r.value(vals)])} />}
        <LabelFooter labels={[data.xLabel, ...data.params.map((q) => `${q.label}${q.unit ? ` (${q.unit})` : ''}`), ...(data.readouts ?? []).map((r) => r.label)]} />
        </LabelSet>
        <TheoryToggle state={theory} />
        {chalk && <TheoryPanel state={{...theory, open: true}} ctx={{p: vals, s: {}, t: xc}} params={data.params} />}
        {data.note && <p className="text-[11px] leading-relaxed text-[#5A5548]">{data.note}</p>}
      </div>
    </div>
  );
};
