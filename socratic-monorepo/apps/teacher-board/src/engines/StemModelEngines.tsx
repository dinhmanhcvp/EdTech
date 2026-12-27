'use client';

import React, {useMemo, useState} from 'react';
import {SimulationBlueprint, CurriculumLevel} from '@socratic/types';
import {fmtNum, compileExpr} from '../utils/mathExpr';
import {defaultParam, niceStep} from '../utils/graphModel';
import {CHART_BG, CurvePath, RANGE_CLASS, rangeFill} from './visualKit';
import {QLabel} from './LabelMode';
import {TheoryPanel, TheoryToggle, useTheory} from './families/TheoryPanel';
import {MarkLayer} from './families/MarkLayer';
import {marksOf} from '../utils/formulas';
import type {Shape} from '../utils/presets/types';
import {useVeil} from '../utils/problem/veil';
import {punnett, hardyWeinberg, parseLP, solveLP, cobweb, parseRecurrence, type GenotypeFreqs} from '../utils/stemModels';

interface Props {
  blueprint: SimulationBlueprint;
  params?: Record<string, number>;
  curriculumLevel?: CurriculumLevel;
}

const PALETTE = ['#2459C9', '#E11D48', '#059669', '#D97706', '#6B4BC8', '#0891B2', '#DB2777', '#4D7C0F'];
const pct = (v: number) => `${fmtNum(v * 100, 3)}%`;

export const Slider: React.FC<{label: React.ReactNode; value: number; min: number; max: number; step: number; onChange: (v: number) => void; testid: string; fmt?: (v: number) => string}> = ({label, value, min, max, step, onChange, testid, fmt}) => (
  <label className="flex items-center gap-3 text-xs text-stone-700">
    <span className="w-28 shrink-0 font-medium">{typeof label === 'string' ? <QLabel text={label} /> : label}</span>
    <input data-testid={testid} type="range" min={min} max={max} step={step} value={value} aria-valuetext={fmt?.(value).startsWith('?') ? 'chưa biết' : undefined} onChange={(e) => onChange(parseFloat(e.target.value))} className={`min-w-0 flex-1 ${RANGE_CLASS}`} style={rangeFill(value, min, max)} />
    <span className="w-16 shrink-0 text-right font-mono tabular-nums text-[#1D1B16] font-semibold">{fmt ? fmt(value) : fmtNum(value, 3)}</span>
  </label>
);

// ====================================================================== PUNNETT
export const PunnettEngine: React.FC<Props> = ({blueprint}) => {
  const cross = (blueprint.meta?.cross as {p1: string; p2: string}) ?? {p1: 'AaBb', p2: 'AaBb'};
  const [f, setF] = useState(0.5);
  const [pick, setPick] = useState<string | null>(null);
  const res = useMemo(() => punnett(cross.p1, cross.p2, f), [cross.p1, cross.p2, f]);
  const th = useTheory('ENGINE_PUNNETT');
  const tctx = {p: {n1: res?.gametes1.length ?? 1, n2: res?.gametes2.length ?? 1, cells: res?.cells.flat().length ?? 1, f}, s: {}, t: 0};
  if (!res) return <div className="p-4 text-xs text-rose-600">Không đọc được phép lai.</div>;
  const colorOf = new Map(res.phenotypes.map((x, i) => [x.phenotype, PALETTE[i % PALETTE.length]]));
  const big = res.cells.length > 4;
  const cell = big ? 'px-1 py-1 text-[10px]' : 'px-3 py-2 text-xs';
  return (
    <div className="p-4 flex flex-col gap-3" data-testid="punnett-engine" data-ratio={res.ratio ?? ''} data-cells={res.cells.flat().length}>
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-mono text-sm font-bold text-stone-900">P: {cross.p1} × {cross.p2}</span>
        <span className="text-xs text-stone-500">{res.gametes1.length} loại giao tử × {res.gametes2.length} loại giao tử → {res.cells.flat().length} ô</span>
        <span data-testid="punnett-ratio" className="ml-auto font-mono text-sm font-bold text-[#1D1B16]">Tỉ lệ kiểu hình {res.ratio ?? res.phenotypes.map((x) => pct(x.p)).join(' : ')}</span>
      </div>

      <div className="overflow-auto rounded-2xl border border-[#1D1B16]/15 bg-white">
        <table className="border-collapse w-full text-center font-mono" data-testid="punnett-table">
          <thead>
            <tr>
              <th className={`${cell} bg-stone-100 text-stone-400`}>♀＼♂</th>
              {res.gametes1.map((g, i) => (
                <th key={i} className={`${cell} bg-stone-100 text-stone-800 font-bold`}>
                  {g.alleles}
                  {Math.abs(g.p - 1 / res.gametes1.length) > 1e-9 && <span className="block text-[9px] text-stone-500">{pct(g.p)}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {res.cells.map((row, r) => (
              <tr key={r}>
                <th className={`${cell} bg-stone-100 text-stone-800 font-bold`}>
                  {res.gametes2[r].alleles}
                  {Math.abs(res.gametes2[r].p - 1 / res.gametes2.length) > 1e-9 && <span className="block text-[9px] text-stone-500">{pct(res.gametes2[r].p)}</span>}
                </th>
                {row.map((c, k) => {
                  const on = !pick || pick === c.phenotype;
                  return (
                    <td
                      key={k}
                      data-phenotype={c.phenotype}
                      onClick={() => setPick(pick === c.phenotype ? null : c.phenotype)}
                      className={`${cell} border border-white cursor-pointer transition-opacity ${on ? 'opacity-100' : 'opacity-20'}`}
                      style={{background: `${colorOf.get(c.phenotype)}22`, color: colorOf.get(c.phenotype)}}
                      title={`${c.genotype} · ${pct(c.p)}`}
                    >
                      <span className="font-bold">{c.genotype}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2" data-testid="punnett-phenotypes">
        {res.phenotypes.map((x) => (
          <button
            key={x.phenotype}
            onClick={() => setPick(pick === x.phenotype ? null : x.phenotype)}
            className={`px-2.5 py-1 rounded-lg border text-xs font-mono transition ${pick === x.phenotype ? 'ring-2 ring-offset-1' : ''}`}
            style={{borderColor: colorOf.get(x.phenotype), color: colorOf.get(x.phenotype), background: `${colorOf.get(x.phenotype)}14`}}
          >
            <b>{x.phenotype}</b> · {pct(x.p)}
          </button>
        ))}
        <span className="text-[11px] text-stone-500 self-center">Chạm một kiểu hình để gộp các ô đồng kiểu hình.</span>
      </div>

      <div className="text-[11px] text-stone-600 font-mono" data-testid="punnett-genotypes">
        Kiểu gen: {res.genotypes.map((x) => `${x.genotype} ${pct(x.p)}`).join(' · ')}
      </div>

      <div className="flex"><TheoryToggle state={th} /></div>
      <TheoryPanel state={th} ctx={tctx} />
      {res.linkageAdjustable && (
        <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3">
          <Slider testid="punnett-f" label="Tần số hoán vị f" value={f} min={0} max={0.5} step={0.01} onChange={setF} fmt={(v) => `${Math.round(v * 100)}%`} />
          <p className="text-[11px] text-stone-500 mt-1">f = 50%: phân li độc lập (9:3:3:1). f = 0%: liên kết gen hoàn toàn. Giữa hai giá trị: hoán vị gen.</p>
        </div>
      )}
    </div>
  );
};

// ====================================================================== HARDY–WEINBERG
export const HardyWeinbergEngine: React.FC<Props> = ({blueprint}) => {
  const obs = (blueprint.meta?.freqs as GenotypeFreqs) ?? {AA: 0.04, Aa: 0.32, aa: 0.64};
  const hw = useMemo(() => hardyWeinberg(obs), [obs]);
  const [p, setP] = useState(hw.p);
  const veil = useVeil();
  // đề cho tần số allele, hay cho tần số kiểu gene? mỗi số của đề chỉ mở đúng một ô, ô trùng số (p = 0,5 thì 2pq cũng 0,5) vẫn che
  const told = useMemo(() => {
    if (!veil) return null;
    const pool = veil.given.filter(([f]) => f === '').map(([, v]) => v);
    const take = (v: number) => { const i = pool.findIndex((x) => Math.abs(x - v) < 0.006 * v); return i >= 0 && !!pool.splice(i, 1); };
    const has = (v: number) => pool.some((x) => Math.abs(x - v) < 0.006 * v);
    const alleles = !(has(obs.AA) && has(obs.Aa) && has(obs.aa)) && (has(hw.p) || has(hw.q));
    return new Set((alleles ? [['p', hw.p], ['q', hw.q]] as const : [['aa', obs.aa], ['Aa', obs.Aa], ['AA', obs.AA]] as const).filter(([, v]) => take(v)).map(([k]) => k as string));
  }, [veil, obs, hw]);
  const n3 = (v: number, k = '') => (told && !told.has(k) ? '?' : fmtNum(v, 3));
  /** số ghi trên hai trục: dựng từ đề thì chỉ 0, 1 và số đề cho */
  const [px, fy] = [told ? [0, ...(told.has('p') ? [hw.p] : told.has('q') ? [1 - hw.q] : []), 1] : [0, 0.25, 0.5, 0.75, 1], told ? [0, ...(['aa', 'Aa', 'AA'] as const).filter((k) => told.has(k)).map((k) => obs[k]), 1] : [0, 0.25, 0.5, 0.75, 1]].map((a) => [...new Set(a)]);
  const rule = (t: number) => (told ? {stroke: t === 1 ? 'none' : '#A8A29E', strokeDasharray: t === 0 ? undefined : '3 5'} : {stroke: '#EFECE6'});
  const W = 560;
  const H = 300;
  const L = 44;
  const B = 34;
  const T = 14;
  const R = 16;
  const sx = (x: number) => L + x * (W - L - R);
  const sy = (y: number) => H - B - y * (H - B - T);
  const curve = (fn: (x: number) => number) => Array.from({length: 101}, (_, i) => `${i ? 'L' : 'M'}${sx(i / 100).toFixed(1)},${sy(fn(i / 100)).toFixed(1)}`).join(' ');
  const q = 1 - p;
  const cur = {AA: p * p, Aa: 2 * p * q, aa: q * q};
  const cols = {AA: '#2459C9', Aa: '#6B4BC8', aa: '#E11D48'};
  const rows: [keyof GenotypeFreqs, string][] = [['AA', 'p²'], ['Aa', '2pq'], ['aa', 'q²']];
  const th = useTheory('ENGINE_HARDY_WEINBERG');
  const tctx = {p: {p, oAA: obs.AA, oAa: obs.Aa, oaa: obs.aa, op: hw.p, eq: hw.equilibrium ? 1 : 0}, s: {}, t: 0};
  const tmarks = th.active ? marksOf<Shape>(th.th as never, th.active, tctx) : [];
  return (
    <div className="p-4 flex flex-col gap-3" data-testid="hw-engine" data-p={fmtNum(hw.p, 4)} data-equilibrium={hw.equilibrium}>
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-mono text-sm font-bold text-stone-900">p(A) = {n3(hw.p, 'p')} · q(a) = {n3(hw.q, 'q')}</span>
        <span data-testid="hw-verdict" className={`ml-auto px-2.5 py-1 rounded-lg text-xs font-semibold ${hw.equilibrium ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
          {veil ? 'So các ◆ với đường cong cùng màu: quần thể đã cân bằng chưa?' : hw.equilibrium ? 'Quần thể đang cân bằng Hardy–Weinberg' : `Chưa cân bằng (lệch tối đa ${pct(hw.maxDev)}) — sau 1 thế hệ ngẫu phối sẽ về p², 2pq, q²`}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={`w-full rounded-2xl border border-[#1D1B16]/15 ${CHART_BG}`} data-testid="hw-chart">
        {px.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} y1={sy(0)} x2={sx(t)} y2={sy(1)} {...rule(t)} />
            <text x={sx(t)} y={H - 14} fontSize="10" textAnchor="middle" fill="#78716C">{fmtNum(t, told ? 3 : 2)}</text>
          </g>
        ))}
        {fy.map((t) => (
          <g key={`y${t}`}>
            <line x1={sx(0)} y1={sy(t)} x2={sx(1)} y2={sy(t)} {...rule(t)} />
            <text x={L - 6} y={sy(t) + 3} fontSize="10" textAnchor="end" fill="#78716C">{fmtNum(t, told ? 3 : 2)}</text>
          </g>
        ))}
        <text x={sx(0.5)} y={H - 2} fontSize="11" textAnchor="middle" fill="#57534E">tần số alen p(A)</text>
        <CurvePath d={curve((x) => x * x)} color={cols.AA} />
        <CurvePath d={curve((x) => 2 * x * (1 - x))} color={cols.Aa} />
        <CurvePath d={curve((x) => (1 - x) * (1 - x))} color={cols.aa} />
        <text x={sx(0.9)} y={sy(0.82) - 6} fontSize="11" fill={cols.AA} fontWeight="700">AA = p²</text>
        <text x={sx(0.5) + 6} y={sy(0.5) - 8} fontSize="11" fill={cols.Aa} fontWeight="700">Aa = 2pq</text>
        <text x={sx(0.02)} y={sy(0.97)} fontSize="11" fill={cols.aa} fontWeight="700">aa = q²</text>
        <line x1={sx(p)} y1={sy(0)} x2={sx(p)} y2={sy(1)} stroke="#1D1B16" strokeDasharray="4 3" />
        {rows.map(([k]) => (
          <circle key={k} cx={sx(p)} cy={sy(cur[k])} r="5" fill="#fff" stroke={cols[k]} strokeWidth="2.5" />
        ))}
        {rows.map(([k]) => (
          <rect key={`o${k}`} x={sx(hw.p) - 5} y={sy(obs[k]) - 5} width="10" height="10" transform={`rotate(45 ${sx(hw.p)} ${sy(obs[k])})`} fill={cols[k]} opacity="0.85" />
        ))}
        <MarkLayer marks={tmarks} />
      </svg>
      <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3 flex flex-col gap-2">
        <Slider testid="hw-p" label="Tần số alen p(A)" value={p} min={0} max={1} step={0.01} onChange={setP} fmt={p === hw.p ? (v) => n3(v, 'p') : undefined} />
        <table className="w-full text-xs font-mono text-center" data-testid="hw-table">
          <thead>
            <tr className="text-stone-500">
              <th className="text-left">Kiểu gen</th>
              <th>Quan sát (◆)</th>
              <th>Kỳ vọng tại p (○)</th>
              <th>Kỳ vọng tại p quan sát</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, f]) => (
              <tr key={k}>
                <td className="text-left font-bold" style={{color: cols[k]}}>{k} = {f}</td>
                <td>{n3(obs[k], k)}</td>
                <td>{n3(cur[k])}</td>
                <td>{n3(hw.exp[k])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] text-stone-500">◆ là số liệu giáo viên viết; ○ chạy theo thanh trượt. Cân bằng khi ◆ nằm trên đường cong tương ứng.</p>
        <div className="flex"><TheoryToggle state={th} /></div>
        <TheoryPanel state={th} ctx={tctx} />
      </div>
    </div>
  );
};

// ====================================================================== QUY HOẠCH TUYẾN TÍNH
const coef = (v: number, name: string, first: boolean) => {
  if (Math.abs(v) < 1e-12) return '';
  const mag = Math.abs(v) === 1 ? '' : fmtNum(Math.abs(v), 3);
  return `${v < 0 ? (first ? '−' : ' − ') : first ? '' : ' + '}${mag}${name}`;
};
const linear = (a: number, b: number) => coef(a, 'x', true) + coef(b, 'y', !coef(a, 'x', true));
const fmtConstraint = (k: {a: number; b: number; c: number; op: string; strict?: boolean}) =>
  `${linear(k.a, k.b)} ${k.op === '<=' ? (k.strict ? '<' : '≤') : k.op === '>=' ? (k.strict ? '>' : '≥') : '='} ${fmtNum(k.c, 3)}`;
export const LinearProgrammingEngine: React.FC<Props> = ({blueprint}) => {
  const text = blueprint.expressions?.[0] ?? '';
  const pb = useMemo(() => parseLP(text), [text]);
  const sol = useMemo(() => (pb ? solveLP(pb) : null), [pb]);
  const [level, setLevel] = useState<number | null>(null);
  const thLP = useTheory('ENGINE_LP');
  if (!pb || !sol) return <div className="p-4 text-xs text-rose-600">Không đọc được hệ bất phương trình.</div>;
  const obj = pb.objective;
  const W = 600;
  const H = 400;
  const {xMin, xMax, yMin, yMax} = sol.bounds;
  const sx = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
  const sy = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;
  /** cắt đường thẳng ax+by=c bởi khung nhìn */
  const segment = (a: number, b: number, c: number) => {
    const pts: [number, number][] = [];
    if (Math.abs(b) > 1e-12) {
      for (const x of [xMin, xMax]) {
        const y = (c - a * x) / b;
        if (y >= yMin - 1e-9 && y <= yMax + 1e-9) pts.push([x, y]);
      }
    }
    if (Math.abs(a) > 1e-12) {
      for (const y of [yMin, yMax]) {
        const x = (c - b * y) / a;
        if (x >= xMin - 1e-9 && x <= xMax + 1e-9) pts.push([x, y]);
      }
    }
    return pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null;
  };
  const vals = sol.vertices.map((v) => v.value).filter((v): v is number => v !== null);
  const vmin = vals.length ? Math.min(...vals) : 0;
  const vmax = vals.length ? Math.max(...vals) : 1;
  const span = Math.max(vmax - vmin, 1);
  const c0 = level ?? sol.best?.value ?? (vmin + vmax) / 2;
  const polyPts = sol.region;
  const tick = (lo: number, hi: number) => {
    const raw = (hi - lo) / 8;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? mag * 10;
    const out: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(+v.toFixed(10));
    return out;
  };
  const lvl = obj ? segment(obj.a, obj.b, c0 - obj.c0) : null;
  const lpP: Record<string, number> = {rn: polyPts.length, vn: sol.vertices.length, has: obj ? 1 : 0, F0: c0, lv: lvl ? 1 : 0, best: sol.best ? 1 : 0};
  polyPts.forEach((v, i) => { lpP[`rx${i}`] = sx(v.x); lpP[`ry${i}`] = sy(v.y); });
  sol.vertices.forEach((v, i) => { lpP[`vx${i}`] = sx(v.x); lpP[`vy${i}`] = sy(v.y); });
  if (lvl) { lpP.l1x = sx(lvl[0][0]); lpP.l1y = sy(lvl[0][1]); lpP.l2x = sx(lvl[1][0]); lpP.l2y = sy(lvl[1][1]); }
  if (sol.best) { lpP.bx = sx(sol.best.x); lpP.by = sy(sol.best.y); lpP.bF = sol.best.value; }
  const lpCtx = {p: lpP, s: {}, t: 0};
  const lpMarks = thLP.active ? marksOf<Shape>(thLP.th as never, thLP.active, lpCtx) : [];
  return (
    <div className="p-4 flex flex-col gap-3" data-testid="lp-engine" data-feasible={sol.feasible} data-unbounded={sol.unbounded} data-best={sol.best ? `${fmtNum(sol.best.x, 3)},${fmtNum(sol.best.y, 3)},${fmtNum(sol.best.value, 3)}` : ''} data-vertices={sol.vertices.length}>
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-mono text-sm font-bold text-stone-900">Quy hoạch tuyến tính · {pb.constraints.length} ràng buộc</span>
        <span data-testid="lp-verdict" className="ml-auto text-xs font-semibold text-stone-800">
          {!sol.feasible
            ? 'Miền nghiệm rỗng (hệ vô nghiệm)'
            : obj && sol.best
              ? `${obj.sense === 'max' ? 'Giá trị lớn nhất' : 'Giá trị nhỏ nhất'} F = ${fmtNum(sol.best.value, 3)} tại ${sol.alsoBest ? 'mọi điểm của cạnh nối ' : ''}(${fmtNum(sol.best.x, 3)} ; ${fmtNum(sol.best.y, 3)})${sol.alsoBest ? ` và (${fmtNum(sol.alsoBest.x, 3)} ; ${fmtNum(sol.alsoBest.y, 3)})` : ''}`
              : obj && sol.unbounded
                ? `Miền không bị chặn: F không có ${obj.sense === 'max' ? 'giá trị lớn nhất' : 'giá trị nhỏ nhất'}`
                : sol.unbounded
                  ? 'Miền nghiệm không bị chặn'
                  : 'Miền nghiệm là đa giác lồi'}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={`w-full rounded-2xl border border-[#1D1B16]/15 ${CHART_BG}`} data-testid="lp-chart">
        {tick(xMin, xMax).map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} y1={0} x2={sx(v)} y2={H} stroke={v === 0 ? '#57534E' : '#EFECE6'} strokeWidth={v === 0 ? 1.5 : 1} />
            <text x={sx(v) + 2} y={Math.min(H - 3, Math.max(11, sy(0) + 12))} fontSize="10" fill="#78716C">{fmtNum(v)}</text>
          </g>
        ))}
        {tick(yMin, yMax).map((v) => (
          <g key={`y${v}`}>
            <line x1={0} y1={sy(v)} x2={W} y2={sy(v)} stroke={v === 0 ? '#57534E' : '#EFECE6'} strokeWidth={v === 0 ? 1.5 : 1} />
            {v !== 0 && <text x={Math.min(W - 24, Math.max(2, sx(0) + 3))} y={sy(v) - 2} fontSize="10" fill="#78716C">{fmtNum(v)}</text>}
          </g>
        ))}
        {polyPts.length >= 3 && <polygon data-testid="lp-region" points={polyPts.map((v) => `${sx(v.x)},${sy(v.y)}`).join(' ')} fill="#2459C9" fillOpacity="0.16" stroke="#2459C9" strokeWidth="1.8" strokeLinejoin="round" />}
        {pb.constraints.map((k, i) => {
          const s = segment(k.a, k.b, k.c);
          return s ? <line key={i} x1={sx(s[0][0])} y1={sy(s[0][1])} x2={sx(s[1][0])} y2={sy(s[1][1])} stroke={PALETTE[i % PALETTE.length]} strokeWidth="1.8" opacity="0.8" strokeDasharray={k.strict ? '7 4' : undefined} /> : null;
        })}
        {lvl && <line data-testid="lp-level" x1={sx(lvl[0][0])} y1={sy(lvl[0][1])} x2={sx(lvl[1][0])} y2={sy(lvl[1][1])} stroke="#E11D48" strokeWidth="2.4" strokeDasharray="6 4" />}
        {sol.vertices.map((v, i) => {
          const best = [sol.best, sol.alsoBest].some((q) => q && Math.abs(v.x - q.x) < 1e-6 && Math.abs(v.y - q.y) < 1e-6);
          return (
            <g key={i}>
              <circle cx={sx(v.x)} cy={sy(v.y)} r={best ? 7 : 4.5} fill={best ? '#E11D48' : '#fff'} stroke={best ? '#E11D48' : '#1D4ED8'} strokeWidth="2" />
              <text x={sx(v.x) + 8} y={sy(v.y) - 8} fontSize="10.5" fill="#1D1B16" fontWeight={best ? 700 : 500}>
                ({fmtNum(v.x, 2)} ; {fmtNum(v.y, 2)}){v.value !== null ? ` F=${fmtNum(v.value, 2)}` : ''}
              </text>
            </g>
          );
        })}
        <MarkLayer marks={lpMarks} />
      </svg>
      <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3 flex flex-col gap-2">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-stone-700">
          {pb.constraints.map((k, i) => (
            <span key={i} style={{color: PALETTE[i % PALETTE.length]}}>
              {fmtConstraint(k)}
            </span>
          ))}
        </div>
        {obj && (
          <Slider
            testid="lp-level-slider"
            label={`Đường mức F = ${linear(obj.a, obj.b)}${obj.c0 ? ` ${obj.c0 < 0 ? '−' : '+'} ${fmtNum(Math.abs(obj.c0), 3)}` : ''}`}
            value={c0}
            min={vmin - span * 0.4}
            max={vmax + span * 0.4}
            step={span / 200}
            onChange={setLevel}
            fmt={(v) => fmtNum(v, 3)}
          />
        )}
        {obj && <p className="text-[11px] text-stone-500">Kéo đường mức: giá trị tối ưu đạt tại đỉnh cuối cùng mà đường mức còn chạm miền nghiệm.</p>}
      </div>
      <div className="flex"><TheoryToggle state={thLP} /></div>
      <TheoryPanel state={thLP} ctx={lpCtx} />
    </div>
  );
};

// ====================================================================== MẠNG NHỆN
export const CobwebEngine: React.FC<Props> = ({blueprint}) => {
  const rec = (blueprint.meta?.recurrence as {expr: string; params: string[]; name?: string}) ?? (parseRecurrence(blueprint.expressions?.[0] ?? '') ?? {expr: 'x', params: []});
  const [pv, setPv] = useState<Record<string, number>>(() => {
    const o: Record<string, number> = {};
    for (const k of rec.params) o[k] = k === 'r' ? 2.8 : defaultParam(k).value;
    return o;
  });
  const [x0, setX0] = useState(0.2);
  const thCW = useTheory('ENGINE_COBWEB');
  const res = useMemo(() => cobweb(rec.expr, pv, x0, 60), [rec.expr, pv, x0]);
  const W = 460;
  const H = 400;
  // khung nhìn: [0,1] nếu hàm giữ [0,1] trong [0,1]; ngược lại bám quỹ đạo
  const {lo, hi, evalF, unit} = useMemo(() => {
    const ev = (x: number) => cobwebEval(rec.expr, pv, x);
    const ys = Array.from({length: 51}, (_, i) => ev(i / 50));
    const inUnit = ys.every((y) => Number.isFinite(y) && y >= -0.05 && y <= 1.05);
    if (inUnit && x0 >= 0 && x0 <= 1) return {lo: 0, hi: 1, evalF: ev, unit: true};
    const pts = [...res.orbit.slice(0, 30).filter((v) => Math.abs(v) < 1e6), ...res.fixedPoints.map((p) => p.x), x0, 0];
    const a = Math.min(...pts);
    const b = Math.max(...pts);
    const pad = Math.max(0.2, (b - a) * 0.15);
    return {lo: a - pad, hi: b + pad, evalF: ev, unit: false};
  }, [rec.expr, pv, res, x0]);
  const nm = rec.name ?? 'x';
  const sx = (x: number) => 36 + ((x - lo) / (hi - lo)) * (W - 48);
  const sy = (y: number) => H - 30 - ((y - lo) / (hi - lo)) * (H - 44);
  let pen = false;
  const curve = Array.from({length: 401}, (_, i) => {
    const x = lo + ((hi - lo) * i) / 400;
    const y = evalF(x);
    const inside = Number.isFinite(y) && y >= lo && y <= hi;
    const cmd = pen ? 'L' : 'M';
    pen = inside;
    return inside ? `${cmd}${sx(x).toFixed(1)},${sy(y).toFixed(1)}` : '';
  }).join(' ');
  const step = niceStep(hi - lo, 5);
  const ticks = Array.from({length: Math.floor((hi - lo) / step + 1e-9) + 1}, (_, i) => (Math.ceil(lo / step - 1e-9) + i) * step).filter((v) => v <= hi + 1e-9);
  const label: Record<string, string> = {
    converges: `Hội tụ về ${res.limit !== null ? fmtNum(res.limit, 5) : ''}`,
    periodic: `Dao động chu kỳ ${res.period}`,
    chaotic: 'Hỗn loạn: không hội tụ, không có chu kỳ',
    diverges: 'Phân kỳ ra vô cực',
  };
  const tone = res.behavior === 'converges' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : res.behavior === 'periodic' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200';
  const tail = res.orbit.slice(0, 40);
  const cwP: Record<string, number> = {dx1: sx(lo), dy1: sy(lo), dx2: sx(hi), dy2: sy(hi), fn: res.fixedPoints.length, pn: Math.min(res.path.length, 120), x0x: sx(x0), x0y: sy(0), behav: ['converges', 'periodic', 'chaotic', 'diverges'].indexOf(res.behavior) + 1, period: res.period ?? 0};
  res.fixedPoints.forEach((q, i) => { cwP[`fx${i}`] = sx(q.x); cwP[`fy${i}`] = sy(q.x); });
  res.path.slice(0, 120).forEach((q, i) => { cwP[`px${i}`] = sx(q.x); cwP[`py${i}`] = sy(q.y); });
  const cwCtx = {p: cwP, s: {}, t: 0};
  const cwMarks = thCW.active ? marksOf<Shape>(thCW.th as never, thCW.active, cwCtx) : [];
  const tmin = Math.min(...tail.filter(Number.isFinite), lo);
  const tmax = Math.max(...tail.filter(Number.isFinite), hi);
  return (
    <div className="p-4 flex flex-col gap-3" data-testid="cobweb-engine" data-behavior={res.behavior} data-period={res.period ?? ''} data-limit={res.limit !== null ? fmtNum(res.limit, 5) : ''}>
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-mono text-sm font-bold text-stone-900">{nm}ₙ₊₁ = f({nm}ₙ)</span>
        <span data-testid="cobweb-verdict" className={`ml-auto px-2.5 py-1 rounded-lg text-xs font-semibold border ${tone}`}>{label[res.behavior]}</span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-3">
        <svg viewBox={`0 0 ${W} ${H}`} className={`w-full rounded-2xl border border-[#1D1B16]/15 ${CHART_BG}`} data-testid="cobweb-chart">
          <line x1={sx(lo)} y1={sy(lo)} x2={sx(hi)} y2={sy(hi)} stroke="#A8A29E" strokeDasharray="5 4" />
          {/* trục đi qua gốc toạ độ: khung luôn chứa 0 */}
          <line x1={sx(lo)} y1={sy(0)} x2={sx(hi)} y2={sy(0)} stroke="#57534E" />
          <line x1={sx(0)} y1={sy(lo)} x2={sx(0)} y2={sy(hi)} stroke="#57534E" />
          {ticks.map((v) => (
            <g key={v} fontSize="10" fill="#78716C">
              <text x={sx(v)} y={sy(0) + 13} textAnchor="middle">{fmtNum(v)}</text>
              {Math.abs(v) > 1e-9 && <text x={sx(0) - 5} y={sy(v) + 3} textAnchor="end">{fmtNum(v)}</text>}
            </g>
          ))}
          <text x={sx(hi) - 4} y={sy(hi) + 12} fontSize="10" textAnchor="end" fill="#78716C">y = x</text>
          <path d={curve} fill="none" stroke="#2459C9" strokeWidth="2.4" />
          <polyline data-testid="cobweb-path" points={res.path.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')} fill="none" stroke="#E11D48" strokeWidth="1.3" opacity="0.85" />
          {res.fixedPoints.map((p, i) => (
            <circle key={i} cx={sx(p.x)} cy={sy(p.x)} r="5.5" fill={p.stable ? '#059669' : '#fff'} stroke={p.stable ? '#059669' : '#E11D48'} strokeWidth="2.2">
              <title>{`x* = ${fmtNum(p.x, 4)} (${p.stable ? 'ổn định' : 'không ổn định'}, f′ = ${fmtNum(p.slope, 3)})`}</title>
            </circle>
          ))}
          <circle cx={sx(x0)} cy={sy(0)} r="4" fill="#1D1B16" />
          <MarkLayer marks={cwMarks} />
        </svg>
        <svg viewBox="0 0 300 240" className={`w-full rounded-2xl border border-[#1D1B16]/15 ${CHART_BG}`} data-testid="cobweb-series">
          <text x="8" y="14" fontSize="10" fill="#78716C">{nm}ₙ theo n</text>
          {tail.map((v, i) => {
            const y = 220 - ((Math.max(tmin, Math.min(tmax, v)) - tmin) / Math.max(tmax - tmin, 1e-9)) * 190;
            const x = 12 + (i / (tail.length - 1)) * 276;
            const prev = i ? 220 - ((Math.max(tmin, Math.min(tmax, tail[i - 1])) - tmin) / Math.max(tmax - tmin, 1e-9)) * 190 : y;
            const px = 12 + ((i - 1) / (tail.length - 1)) * 276;
            return (
              <g key={i}>
                {i > 0 && <line x1={px} y1={prev} x2={x} y2={y} stroke="#2459C9" strokeWidth="1.2" />}
                <circle cx={x} cy={y} r="2.4" fill="#2459C9" />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="rounded-2xl bg-[#FBF9F4] border border-[#1D1B16]/15 p-3 flex flex-col gap-2">
        {rec.params.map((k) => {
          const d = defaultParam(k);
          const rng = k === 'r' ? {min: 0, max: 4, step: 0.01} : {min: d.min, max: d.max, step: d.step};
          return <Slider key={k} testid={`cobweb-param-${k}`} label={k} value={pv[k] ?? d.value} min={rng.min} max={rng.max} step={rng.step} onChange={(v) => setPv((s) => ({...s, [k]: v}))} />;
        })}
        <Slider testid="cobweb-x0" label={`Giá trị đầu ${nm}₀`} value={x0} min={unit ? 0 : -5} max={unit ? 1 : 5} step={unit ? 0.005 : 0.05} onChange={setX0} />
        <p className="text-[11px] text-stone-500">Chấm xanh đặc: điểm bất động ổn định (|f′| &lt; 1). Chấm rỗng: không ổn định. Với hàm logistic, thử r = 2,8 → 3,2 → 3,5 → 3,9.</p>
      </div>
      <div className="flex"><TheoryToggle state={thCW} /></div>
      <TheoryPanel state={thCW} ctx={cwCtx} />
    </div>
  );
};

const evalCache = new Map<string, ReturnType<typeof compileExpr>>();
function cobwebEval(expr: string, params: Record<string, number>, x: number): number {
  let c = evalCache.get(expr);
  if (!c) {
    c = compileExpr(expr);
    evalCache.set(expr, c);
  }
  return c.eval(x, params);
}
