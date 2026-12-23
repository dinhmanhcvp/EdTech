// apps/teacher-board/src/engines/MathPlotEngine.tsx
'use client';

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {RefreshCw} from 'lucide-react';
import type {CurriculumLevel, SimulationBlueprint} from '@socratic/types';
import {roundRectPath, stageFill} from '../utils/canvasKit';
import {formatCanvasMath} from '../utils/canvasMath';
import {apiBase} from '../utils/apiBase';
import {niceStep} from '../utils/graphModel';
import {findRoots, fmtNum, integrate} from '../utils/mathExpr';
import {piText, polyFn, readPlane, taylor} from '../utils/planeFunction';
import {marksOf, type CanvasMark} from '../utils/formulas';
import {TheoryPanel, TheoryToggle, useTheory} from './families/TheoryPanel';
import {setupHiDpiCanvas} from './visualKit';

interface Props {
  blueprint: SimulationBlueprint;
  params: Record<string, number>;
  curriculumLevel?: CurriculumLevel;
  isHologram?: boolean;
}

const W = 620;
const H = 340;
const TOP = 62; // dải trên dành cho thẻ công thức
const n2 = (v: number) => fmtNum(v, 2).replace('-', '−');

/**
 * Đồ thị một hàm viết trên bảng: sóng lượng giác, dao động theo t, đa thức, nguyên hàm, tổng Riemann.
 * Công thức được đọc ở `utils/planeFunction`; ở đây chỉ chọn khung nhìn và vẽ.
 */
export const MathPlotEngine: React.FC<Props> = ({blueprint, params, isHologram = false}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const plane = useMemo(() => readPlane(blueprint.recognizedLatex, blueprint.parameters ?? []) ?? polyFn([0, 0, 2, 1]), [blueprint.recognizedLatex, blueprint.parameters]);
  const curve = useMemo(() => plane.at(params), [plane, params]);

  // "Lý thuyết": số đo của khung hình hiện tại do phần vẽ công bố
  const [live, setLive] = useState<Record<string, number> | null>(null);
  const theory = useTheory(plane.kind === 'riemann' ? 'ENGINE_RIEMANN' : 'ENGINE_MATHPLOT');

  // Ảnh đồ thị dựng ở máy chủ: chỉ lấy khi được chọn, với đúng giá trị đang có trên thanh trượt
  const [viewMode, setViewMode] = useState<'SERVER' | 'CANVAS'>('CANVAS');
  const [svg, setSvg] = useState<string | null>(null);
  const [svgError, setSvgError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const src = curve.src;
  const srcRef = useRef(src);
  srcRef.current = src;
  useEffect(() => {
    if (viewMode !== 'SERVER' || !srcRef.current) return;
    let off = false;
    setSvg(null);
    setSvgError(null);
    void (async () => {
      const q = `/api/v1/plot?equation=${encodeURIComponent(srcRef.current!)}&format=json`;
      const res = await fetch(q).catch(() => fetch(`${apiBase()}${q}`)).catch(() => null);
      const text = res?.ok ? await res.text() : '';
      if (off) return;
      let out = text;
      try {
        out = JSON.parse(text).svg ?? '';
      } catch {
        /* máy chủ trả thẳng SVG */
      }
      if (out.includes('<svg') && !out.includes('Lỗi phân tích đồ thị:')) setSvg(out);
      else setSvgError('Chưa lấy được ảnh từ máy chủ. Đồ thị vẽ trên máy vẫn dùng bình thường.');
    })();
    return () => {
      off = true;
    };
  }, [viewMode, tick, blueprint.recognizedLatex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setupHiDpiCanvas(canvas, ctx, W, H);
    const {f, df, info} = curve;
    const time = plane.v === 't' && plane.view.x0 === 0;

    // ---- khung nhìn: giấy kẻ tỉ lệ 1 : 1 khi hàm vừa mắt, còn không thì mỗi trục một tỉ lệ
    const half = (H - TOP) / 2 - 10;
    const yMax = info.A === undefined ? plane.view.y : Math.max(plane.view.y, 1.08 * (Math.abs(info.A) + Math.abs(info.D)));
    const sy = half / yMax;
    const span = plane.view.x1 - plane.view.x0;
    const square = !time && yMax <= 5 && span * sy <= W && (info.w === undefined || ((2 * Math.PI) / info.w) * sy > 40);
    const sx = square ? sy : (W - 80) / span;
    const ox = time ? 52 : square ? W / 2 : 40 - plane.view.x0 * sx;
    const oy = TOP + (H - TOP) / 2;
    const X = (x: number) => ox + x * sx;
    const Y = (y: number) => oy - y * sy;
    const xLo = time ? 0 : -ox / sx;
    const xHi = (W - ox) / sx;

    // ---- nền, lưới theo vạch chia, trục và số
    if (isHologram) ctx.clearRect(0, 0, W, H);
    else stageFill(ctx, W, H);
    const trig = info.kind === 2 && square;
    const stepX = trig ? Math.PI / 2 : niceStep(xHi - xLo, 10);
    const stepY = niceStep((H - TOP) / sy, 6);
    const line = (x1: number, y1: number, x2: number, y2: number, color: string, w: number, dash: number[] = []) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };
    const text = (s: string, x: number, y: number, color: string, font: string, align: CanvasTextAlign = 'left') => {
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.textAlign = align;
      ctx.fillText(formatCanvasMath(s), x, y);
      ctx.textAlign = 'left';
    };
    const dot = (x: number, y: number, r: number, fill: string, stroke = '#FFFFFF') => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    const GRID = isHologram ? 'rgba(148, 163, 184, 0.18)' : '#E9E5DC';
    const TICK = '#64748B';
    const small = '10px ui-sans-serif, system-ui, sans-serif';
    for (let i = Math.ceil(xLo / stepX); i * stepX <= xHi; i++) {
      const x = X(i * stepX);
      line(x, TOP, x, H, GRID, 1);
      if (i && x > 14 && x < W - 30) text(trig ? piText(i * stepX) ?? '' : fmtNum(i * stepX, 4), x, oy + 13, TICK, small, 'center');
    }
    for (let i = Math.ceil(-(H - oy) / sy / stepY); i * stepY <= (oy - TOP) / sy; i++) {
      const y = Y(i * stepY);
      line(0, y, W, y, GRID, 1);
      if (i && y > TOP + 8 && y < H - 4) text(fmtNum(i * stepY, 4), ox - 5, y + 3.5, TICK, small, 'right');
    }
    const AXIS = isHologram ? '#475569' : '#94A3B8';
    line(0, oy, W, oy, AXIS, 1.6);
    line(ox, TOP, ox, H, AXIS, 1.6);
    text('O', ox - 5, oy + 13, TICK, small, 'right');
    text(plane.xLabel, W - 6, oy - 7, TICK, `italic ${small}`, 'right');
    text(plane.yLabel, ox + 6, TOP + 11, TICK, `italic ${small}`);

    ctx.save();
    roundRectPath(ctx, 0, TOP, W, H - TOP, 0);
    ctx.clip?.();

    /** nét đồ thị: ngắt ở chỗ không xác định và ở tiệm cận đứng */
    const plot = (g: (x: number) => number, color: string, w: number, dash: number[] = [], from = Math.max(xLo, time ? 0 : -Infinity), to = xHi) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dash);
      ctx.beginPath();
      let prev: number | null = null;
      for (let px = X(from); px <= X(to); px += 0.5) {
        const y = Y(g((px - ox) / sx));
        if (!Number.isFinite(y) || Math.abs(y - oy) > 4000) {
          prev = null;
          continue;
        }
        if (prev === null || Math.abs(y - prev) > H) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
        prev = y;
      }
      ctx.stroke();
      ctx.restore();
    };

    // ---- lúc đầu (theo đúng công thức đã viết) để so với khi kéo thanh trượt
    const start = Object.fromEntries(plane.configs.map((q) => [q.key, q.defaultValue]));
    const moved = plane.configs.some((q) => !['x0', 'm', 'n'].includes(q.key) && params[q.key] !== undefined && Math.abs(params[q.key] - q.defaultValue) > 1e-9);
    if (moved) plot(plane.at(start).f, '#94A3B8', 1.7, [5, 5]);

    const pub: Record<string, number> = {...info, ...(curve.g && Number.isFinite(f(0)) && {F0: f(0)})};
    let sub = '';
    if (plane.kind === 'riemann' && plane.range) {
      const [a, b] = plane.range;
      const N = Math.max(1, Math.min(80, Math.round(params.n ?? 8)));
      const dx = (b - a) / N;
      let S = 0;
      for (let i = 0; i < N; i++) {
        const mid = a + (i + 0.5) * dx;
        const y = f(mid);
        S += y * dx;
        pub[`y${i}`] = y;
        ctx.fillStyle = y * dx >= 0 ? 'rgba(37, 99, 235, 0.18)' : 'rgba(225, 29, 72, 0.15)';
        ctx.strokeStyle = y * dx >= 0 ? 'rgba(37, 99, 235, 0.5)' : 'rgba(225, 29, 72, 0.5)';
        ctx.lineWidth = 1;
        ctx.fillRect(X(a + i * dx), Y(y), dx * sx, oy - Y(y));
        ctx.strokeRect(X(a + i * dx), Y(y), dx * sx, oy - Y(y));
        if (N <= 40) dot(X(mid), Y(y), 2.4, '#2459C9', '#2459C9');
      }
      const I = integrate(f, a, b, 1000);
      Object.assign(pub, {n: N, A: a, B: b, dx, S, I, err: Math.abs(S - I)});
      sub = `${N} hình chữ nhật: S = ${fmtNum(S, 4)} · tích phân I = ${fmtNum(I, 4)} · sai số ${fmtNum(Math.abs(S - I), 4)}`;
    }

    plot(f, '#2459C9', 2.75);

    const x0 = params.x0;
    if (x0 !== undefined && plane.configs.some((q) => q.key === 'x0')) {
      const y0 = f(x0);
      const k = df(x0);
      if (Number.isFinite(y0) && Number.isFinite(k) && Math.abs(k) < 1e6) {
        Object.assign(pub, {x0, y0, k});
        if (curve.g) {
          // F′(x₀) = f(x₀): độ dốc của F tại x₀ bằng chiều cao của f tại x₀
          plot(curve.g, '#059669', 1.8, [6, 4]);
          line(X(x0), Y(y0), X(x0), Y(k), '#94A3B8', 1.2, [2, 3]);
          dot(X(x0), Y(k), 4, '#059669');
        }
        const r = 80 / Math.hypot(sx, k * sy);
        line(X(x0 - r), Y(y0 - r * k), X(x0 + r), Y(y0 + r * k), '#D97706', 2);
        dot(X(x0), Y(y0), 4.5, '#D97706');
        sub = curve.g ? `Tại x₀ = ${n2(x0)}: độ dốc F′(x₀) = f(x₀) = ${n2(k)} · f(x) là nét đứt xanh lá` : `Tiếp tuyến tại x₀ = ${n2(x0)}: hệ số góc k = f′(x₀) = ${n2(k)}`;
      } else sub = `Tại x₀ = ${n2(x0)} hàm số không xác định`;
    }
    if (info.w !== undefined) {
      const T = (2 * Math.PI) / info.w;
      sub = time ? `Chu kì T = 2π/ω = ${fmtNum(T, 4)} s · tần số f = ${fmtNum(1 / T, 3)} Hz` : `Chu kì ${piText(T) ?? n2(T)} · giá trị từ ${n2(info.D - Math.abs(info.A))} đến ${n2(info.D + Math.abs(info.A))}`;
    }

    // ---- Nâng cao: đa thức Taylor quanh 0 của sóng, và đường y = m
    const bậc = Math.round(params.n ?? 0);
    if (plane.kind === 'wave' && !time && bậc > 0) {
      plot(taylor(info, bậc), '#059669', 2, [4, 4]);
      text(`Taylor bậc ${bậc} quanh x = 0`, W - 8, H - 8, '#047857', 'bold 11px ui-sans-serif, system-ui, sans-serif', 'right');
    }
    if (params.m !== undefined && plane.v === 'x' && plane.kind !== 'integral') {
      const m = params.m;
      line(0, Y(m), W, Y(m), '#E11D48', 2, [5, 4]);
      text(`y = m = ${n2(m)}`, W - 8, Y(m) - 6, '#BE123C', 'bold 11px ui-sans-serif, system-ui, sans-serif', 'right');
      const roots = findRoots((x) => f(x) - m, xLo, xHi);
      roots.forEach((r, i) => {
        dot(X(r), Y(m), 4.8, '#FFFFFF', '#E11D48');
        if (roots.length <= 5) text(`x${'₁₂₃₄₅'[i]} = ${n2(r)}`, X(r), Y(m) + (i % 2 ? 18 : -10), '#1D1B16', 'bold 10px ui-sans-serif, system-ui, sans-serif', 'center');
      });
      sub = `Phương trình f(x) = m: ${roots.length ? `${roots.length} nghiệm trong khung hình` : 'không có nghiệm trong khung hình'}${sub && plane.kind === 'riemann' ? ` · S = ${fmtNum(pub.S, 3)}, I = ${fmtNum(pub.I, 3)}` : ''}`;
    }

    if (theory.active) for (const mk of marksOf<CanvasMark>(theory.th as never, theory.active, {p: pub, s: {}, t: 0})) mk(ctx, {ox, oy, sx, sy, w: W, h: H});
    ctx.restore();
    setLive((prev) => (prev && Object.keys(prev).length === Object.keys(pub).length && Object.keys(pub).every((q) => prev[q] === pub[q]) ? prev : pub));

    // ---- thẻ công thức
    text(curve.title, 12, 22, '#2459C9', 'bold 15px ui-sans-serif, system-ui, sans-serif');
    text(sub, 12, 39, isHologram ? '#475569' : '#57534E', '12px ui-sans-serif, system-ui, sans-serif');
    if (moved) text(`Nét đứt xám: lúc đầu ${plane.at(start).title}`, 12, 54, '#78716C', '11px ui-sans-serif, system-ui, sans-serif');
  }, [plane, curve, params, isHologram, theory.active, theory.th]);

  const tab = (on: boolean) => `px-2 py-0.5 rounded text-[11px] transition cursor-pointer ${on ? 'bg-white shadow-sm text-stone-900 font-semibold' : 'text-stone-600 hover:text-stone-900'}`;
  return (
    <div className="flex flex-col items-center w-full max-w-[620px] gap-2">
      <div className={`${isHologram ? 'hidden' : 'flex'} items-center justify-end w-full px-2 gap-2`}>
        {src && (
          <div className="flex items-center gap-1 bg-[#F2F0EA] p-1 rounded-lg border border-[#E6E4DD]">
            {viewMode === 'SERVER' && (
              <button type="button" onClick={() => setTick((t) => t + 1)} title="Vẽ lại với giá trị thanh trượt hiện tại" className={`${tab(false)} flex items-center gap-1`}>
                <RefreshCw className="w-3 h-3" />
                <span>Vẽ lại</span>
              </button>
            )}
            <button type="button" onClick={() => setViewMode('CANVAS')} className={tab(viewMode === 'CANVAS')}>Vẽ trên máy</button>
            <button type="button" onClick={() => setViewMode('SERVER')} className={tab(viewMode === 'SERVER')}>Ảnh từ máy chủ</button>
          </div>
        )}
        {live && <TheoryToggle state={theory} />}
      </div>
      <div className={`relative w-full aspect-[620/340] rounded-2xl overflow-hidden flex items-center justify-center ${isHologram ? '' : 'bg-[#FCFBF9] border border-[#E6E4DD] shadow-[0_4px_24px_-4px_rgba(20,20,19,0.06)]'}`}>
        {viewMode === 'SERVER' && (svg
          ? <div className="w-full h-full flex items-center justify-center p-1 [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{__html: svg}} />
          : <p className="p-4 text-center text-xs text-stone-600">{svgError ?? 'Đang lấy ảnh từ máy chủ…'}</p>)}
        <canvas ref={canvasRef} width={W} height={H} className={`w-full h-full object-contain ${viewMode === 'CANVAS' ? 'block' : 'hidden'}`} />
      </div>
      {live && !isHologram && <TheoryPanel state={theory} ctx={{p: live, s: {}, t: 0}} />}
    </div>
  );
};
