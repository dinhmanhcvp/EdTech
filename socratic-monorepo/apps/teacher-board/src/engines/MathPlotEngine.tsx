// apps/teacher-board/src/engines/MathPlotEngine.tsx
'use client';

import {stageFill} from '../utils/canvasKit';
import {TheoryPanel, TheoryToggle, useTheory} from './families/TheoryPanel';
import {marksOf} from '../utils/formulas';
import type {CanvasMark} from '../utils/formulas';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { setupHiDpiCanvas } from './visualKit';
import { SimulationBlueprint, CurriculumLevel } from '@socratic/types';
import { Activity, RefreshCw } from 'lucide-react';
import { formatCanvasMath } from '../utils/canvasMath';
import { apiBase } from '../utils/apiBase';

interface Props {
  blueprint: SimulationBlueprint;
  params: Record<string, number>;
  curriculumLevel?: CurriculumLevel;
  isHologram?: boolean;
}

export interface EvaluatedFunction {
  evalFn: (val: number) => number;
  evalSlope: (val: number) => number;
  isIntegral: boolean;
  varSymbol: 't' | 'x';
  xMin: number;
  xMax: number;
  xLabel: string;
  yLabel: string;
  curveTitle: string;
  shaded?: boolean;
  /** số đo cho "Lý thuyết": kind 1 dao động, 2 hàm lượng giác, 3 đa thức, 4 nguyên hàm */
  info?: Record<string, number>;
}

/**
 * High-performance, deterministic mathematical function compiler.
 * Translates raw LaTeX formulas (integrals, harmonic physics, polynomials, trig)
 * into real executable mathematical functions for 60FPS Canvas rendering.
 */
export function compileFormulaToFunction(
  rawFormula: string,
  params: Record<string, number>
): EvaluatedFunction {
  const raw = (rawFormula || '').trim();
  const fLower = raw.toLowerCase();

  // 0. RIEMANN INTEGRAL & CUBIC PARAMETRIC: \int_a^b (x^3 - 3x + m) dx or f(x) = x^3 - 3x + m
  if (fLower.includes('x^3 - 3x') || fLower.includes('riemann') || raw.includes('\\int_a^b')) {
    const a = params.a ?? 1.0;
    const b = params.b ?? 0.0;
    const c = params.c ?? -3.0;
    const d = params.d ?? 1.0;

    return {
      evalFn: (x: number) => a * Math.pow(x, 3) + b * Math.pow(x, 2) + c * x + d,
      evalSlope: (x: number) => 3 * a * Math.pow(x, 2) + 2 * b * x + c,
      isIntegral: false,
      varSymbol: 'x',
      xMin: -3.5,
      xMax: 3.5,
      xLabel: 'x',
      yLabel: 'y = f(x)',
      curveTitle: `f(x) = ${a !== 1 ? a : ''}x³ ${c !== 0 ? (c > 0 ? `+ ${c}x` : `- ${Math.abs(c)}x`) : ''} ${d !== 0 ? (d > 0 ? `+ ${d}` : `- ${Math.abs(d)}`) : ''}`,
      shaded: false,
    };
  }

  // 1. INTEGRAL EQUATIONS: \int x^3 dx, \int x^2 dx, \int x dx, etc.
  const intMatch = raw.match(/\\?int\s*(.*?)(?:\s*[\.,]?\s*d([xXtT])|\s*$)/i);
  if (intMatch || fLower.includes('int')) {
    const inner = (intMatch ? intMatch[1] : raw.replace(/.*int/i, '')).trim();
    let power = 3;
    const pMatch = inner.match(/([xXtT])\^?([0-9]+)/);
    if (pMatch) {
      power = parseInt(pMatch[2], 10);
    } else if (inner.includes('x') || inner.includes('t')) {
      power = 1;
    }

    const antiderivativePower = power + 1;
    const denominator = antiderivativePower;
    const C = params.d ?? params.C ?? 0;

    return {
      evalFn: (x: number) => Math.pow(x, antiderivativePower) / denominator + C,
      evalSlope: (x: number) => Math.pow(x, power),
      isIntegral: true,
      varSymbol: 'x',
      xMin: -4,
      xMax: 4,
      xLabel: 'x',
      yLabel: 'y = ∫ f(x) dx',
      curveTitle: `F(x) = x^${antiderivativePower}/${denominator} + C`,
      info: {kind: 4, C},
      shaded: true,
    };
  }

  // 2. HARMONIC OSCILLATIONS / PHYSICS WITH VARIABLE t:
  // e.g. x = 5\cos(2\pi t + \pi/2) or x(t) = A*cos(omega*t + phi)
  if (fLower.includes('t') && (fLower.includes('cos') || fLower.includes('sin') || fLower.includes('dao động'))) {
    let parsedA = 5;
    const aMatch = raw.match(/(?:=\s*|^)([0-9\.]+)\s*(?:\\?cos|\\?sin)/i);
    if (aMatch) parsedA = parseFloat(aMatch[1]);
    const A = params.A ?? params.v0 ?? parsedA;

    let parsedOmega = 2 * Math.PI;
    const omegaMatch = raw.match(/(?:\\?cos|\\?sin)\s*\(\s*([0-9\.]*)\s*(?:\\?pi)?\s*\*?\s*t/i);
    if (omegaMatch && omegaMatch[1]) {
      const mult = parseFloat(omegaMatch[1]);
      parsedOmega = mult * (raw.includes('\\pi') || raw.includes('pi') ? Math.PI : 1);
    }
    const omega = params.omega ?? parsedOmega;

    let parsedPhi = Math.PI / 2;
    if (raw.includes('\\frac{\\pi}{2}') || raw.includes('pi/2')) parsedPhi = Math.PI / 2;
    else if (raw.includes('\\pi') || raw.includes('pi')) parsedPhi = Math.PI;
    const phi = params.phi ?? parsedPhi;
    const isSin = fLower.includes('sin');

    return {
      evalFn: (t: number) => (isSin ? A * Math.sin(omega * t + phi) : A * Math.cos(omega * t + phi)),
      evalSlope: (t: number) =>
        isSin ? A * omega * Math.cos(omega * t + phi) : -A * omega * Math.sin(omega * t + phi),
      isIntegral: false,
      varSymbol: 't',
      xMin: 0,
      xMax: 4,
      xLabel: 't (giây)',
      yLabel: 'x (cm)',
      info: {kind: 1, A, w: omega, phi, cos: isSin ? 0 : 1},
      curveTitle: `x(t) = ${A} ${isSin ? 'sin' : 'cos'}(${Number((omega / Math.PI).toFixed(1))}π t + ${Number((phi / Math.PI).toFixed(2))}π)`,
      shaded: false,
    };
  }

  // 3. SINE / COSINE WAVES WITH VARIABLE x
  if (fLower.includes('sin') || fLower.includes('cos')) {
    const isCos = fLower.includes('cos');
    let parsedA = 2;
    const aMatch = raw.match(/(?:=\s*|^)([0-9\.]+)\s*(?:\\?cos|\\?sin)/i);
    if (aMatch) parsedA = parseFloat(aMatch[1]);
    const A = params.A ?? parsedA;

    let parsedOmega = 3;
    const wMatch = raw.match(/(?:\\?cos|\\?sin)\s*\(\s*([0-9\.]+)\s*x/i);
    if (wMatch) parsedOmega = parseFloat(wMatch[1]);
    const omega = params.omega ?? parsedOmega;
    const phi = params.phi ?? 0;
    const D = params.D ?? 0;

    return {
      evalFn: (x: number) =>
        (isCos ? A * Math.cos(omega * x + phi) + D : A * Math.sin(omega * x + phi) + D),
      evalSlope: (x: number) =>
        isCos ? -A * omega * Math.sin(omega * x + phi) : A * omega * Math.cos(omega * x + phi),
      isIntegral: false,
      varSymbol: 'x',
      xMin: -2 * Math.PI,
      xMax: 2 * Math.PI,
      xLabel: 'x (rad)',
      yLabel: 'y',
      curveTitle: `y = ${A} ${isCos ? 'cos' : 'sin'}(${omega}x)`,
      info: {kind: 2, A, w: omega, phi, D, cos: isCos ? 1 : 0},
      shaded: true,
    };
  }

  // 4. POLYNOMIALS (QUADRATIC x^2 - 4, CUBIC x^3 - 3x, LINEAR 2x + 1)
  let a = params.a ?? 0;
  let b = params.b ?? 0;
  let c = params.c ?? 0;
  let d = params.d ?? 0;

  const clean = raw.toLowerCase().replace(/\s+/g, '').replace(/^[vy]=/, '');
  const m3 = clean.match(/([+-]?[0-9\.]*)x\^?3/);
  if (m3 && params.a === undefined) a = m3[1] === '' || m3[1] === '+' ? 1 : (m3[1] === '-' ? -1 : parseFloat(m3[1]));
  const m2 = clean.match(/([+-]?[0-9\.]*)x\^?2/);
  if (m2 && params.b === undefined) b = m2[1] === '' || m2[1] === '+' ? 1 : (m2[1] === '-' ? -1 : parseFloat(m2[1]));
  const m1 = clean.match(/([+-]?[0-9\.]*)x(?!\^)/);
  if (m1 && params.c === undefined) c = m1[1] === '' || m1[1] === '+' ? 1 : (m1[1] === '-' ? -1 : parseFloat(m1[1]));
  const md = clean.replace(/x\^?[0-9]*/g, '').match(/([+-]?[0-9\.]+)/);
  if (md && params.d === undefined) {
    try {
      d = parseFloat(md[1]);
    } catch {}
  }

  if (a === 0 && b === 0 && c === 0 && d === 0) {
    c = params.c ?? 2;
    d = params.d ?? 1;
  }

  return {
    evalFn: (x: number) => a * Math.pow(x, 3) + b * Math.pow(x, 2) + c * x + d,
    evalSlope: (x: number) => 3 * a * Math.pow(x, 2) + 2 * b * x + c,
    isIntegral: false,
    varSymbol: 'x',
    xMin: -6,
    xMax: 6,
    xLabel: 'x',
    yLabel: 'y',
    info: {kind: 3},
    curveTitle:
      a !== 0
        ? `y = ${a}x³ + ${b}x² + ${c}x + ${d}`
        : b !== 0
        ? `y = ${b}x² + ${c}x + ${d}`
        : `y = ${c}x + ${d}`,
    shaded: false,
  };
}

export const MathPlotEngine: React.FC<Props> = ({
  blueprint,
  params,
  curriculumLevel = blueprint.curriculumLevel ?? 'THPT_STANDARD',
  isHologram = false,
}: Props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // "Lý thuyết" (chỉ ở chế độ tổng Riemann): số đo của khung hình hiện tại do vòng vẽ công bố
  const [riem, setRiem] = useState<Record<string, number> | null>(null);
  const [mp, setMp] = useState<Record<string, number> | null>(null);
  const theory = useTheory(riem ? 'ENGINE_RIEMANN' : 'ENGINE_MATHPLOT');
  const theoryRef = useRef(theory);
  theoryRef.current = theory;

  // 60FPS Canvas is ALWAYS the default: slider drags must repaint locally with 0 network calls.
  // Python Neon (SymPy/Matplotlib) is an opt-in snapshot, fetched only when the user selects it,
  // changes the formula while in that mode, or presses the refresh button — never on slider drags.
  const [viewMode, setViewMode] = useState<'PYTHON_SVG' | 'CANVAS'>('CANVAS');

  const [svgData, setSvgData] = useState<string | null>(null);
  const [svgLoading, setSvgLoading] = useState(false);
  const [svgError, setSvgError] = useState<string | null>(null);
  const [svgSnapshotInfo, setSvgSnapshotInfo] = useState<string>('');
  const [svgRefreshTick, setSvgRefreshTick] = useState(0);

  // Always read the freshest slider values without making them an effect dependency.
  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Fetch dynamic dark-neon SVG from Python FastAPI backend (opt-in only)
  useEffect(() => {
    if (viewMode !== 'PYTHON_SVG') return;
    let isCancelled = false;

    const fetchPythonPlot = async () => {
      setSvgLoading(true);
      setSvgError(null);

      const p = paramsRef.current;
      const a = p.a ?? p.A ?? 1;
      const b = p.b ?? 0;
      const c = p.c ?? p.omega ?? 0;
      const d = p.d ?? p.phi ?? 0;
      const eq = blueprint.recognizedLatex || 'A * sin(x)';
      setSvgSnapshotInfo(`a=${a}, b=${b}, c=${Number(Number(c).toFixed(2))}, d=${Number(Number(d).toFixed(2))}`);

      let res: Response | null = null;
      try {
        res = await fetch(`/api/v1/plot?equation=${encodeURIComponent(eq)}&a=${a}&b=${b}&c=${c}&d=${d}&format=json`);
      } catch (errProxy) {
        try {
          res = await fetch(`${apiBase()}/api/v1/plot?equation=${encodeURIComponent(eq)}&a=${a}&b=${b}&c=${c}&d=${d}&format=json`);
        } catch (errDirect) {
          console.warn('[MathPlotEngine] Fetch error:', errDirect);
        }
      }

      if (!isCancelled) {
        if (res && res.ok) {
          try {
            const rawText = await res.text();
            let svgStr = '';
            try {
              const data = JSON.parse(rawText);
              svgStr = data.svg || '';
            } catch {
              svgStr = rawText;
            }

            if (svgStr && svgStr.includes('<svg') && !svgStr.includes('Lỗi phân tích đồ thị:')) {
              setSvgData(svgStr);
              setSvgError(null);
            } else if (svgStr.includes('Lỗi phân tích đồ thị:')) {
              setSvgError('SymPy không phân tích được - Đã chuyển sang 60FPS Canvas');
              setViewMode('CANVAS');
            } else {
              setSvgError('Chuyển sang 60FPS Canvas');
              setViewMode('CANVAS');
            }
          } catch (parseErr) {
            setSvgError('Lỗi đọc dữ liệu SVG');
            setViewMode('CANVAS');
          }
        } else {
          setSvgError('Không kết nối được Python Backend - Đang dùng 60FPS Local Canvas');
          setViewMode('CANVAS');
        }
        setSvgLoading(false);
      }
    };

    fetchPythonPlot();

    return () => {
      isCancelled = true;
    };
  }, [viewMode, blueprint.recognizedLatex, svgRefreshTick]);

  // A new formula invalidates the previous Python snapshot.
  useEffect(() => {
    setSvgData(null);
    setSvgError(null);
  }, [blueprint.recognizedLatex]);

  // REAL, HIGH-FIDELITY 60FPS HTML5 CANVAS DRAWING (Zero Mock)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 620; // kích thước logic; nền được nâng độ phân giải trong setupHiDpiCanvas
    const height = 340;
    setupHiDpiCanvas(canvas, ctx, width, height);
    const originX = width / 2;
    const originY = height / 2;
    const scale = 36; // 36px = 1 unit

    // 0. Daylight Technical Graph Paper Background vs Zero-Background Chalkboard
    if (isHologram) {
      ctx.clearRect(0, 0, width, height);

      // Subtle chalk grid directly on chalkboard
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      for (let x = originX % scale; x < width; x += scale) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = originY % scale; y < height; y += scale) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    } else {
      stageFill(ctx, width, height);

      // 1. Fine Millimeter Grid
      ctx.strokeStyle = '#EFECE6';
      ctx.lineWidth = 1;
      for (let x = originX % scale; x < width; x += scale) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = originY % scale; y < height; y += scale) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    // 2. Axes Ox, Oy
    ctx.strokeStyle = isHologram ? '#475569' : '#94A3B8';
    ctx.lineWidth = isHologram ? 1.75 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();

    // 3. Compile Real Math Function (Zero Mock)
    const compiled = compileFormulaToFunction(blueprint.recognizedLatex, params);

    // Compute Baseline (defaultValue) parameters for Ghost Trail comparison
    const baselineParams: Record<string, number> = {};
    if (blueprint.parameters && Array.isArray(blueprint.parameters)) {
      blueprint.parameters.forEach((p) => {
        baselineParams[p.key] = p.defaultValue;
      });
    }
    const baselineCompiled = compileFormulaToFunction(blueprint.recognizedLatex, baselineParams);
    const hasParamDelta = Object.keys(baselineParams).some(
      (k) => params[k] !== undefined && params[k] !== baselineParams[k]
    );

    // Axis tick labels
    ctx.fillStyle = '#64748B';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(formatCanvasMath(compiled.xLabel), width - 24, originY - 8);
    ctx.fillText(formatCanvasMath(compiled.yLabel), originX + 8, 16);
    ctx.fillText('O', originX - 14, originY + 16);

    // 4. Ghost Trail: Baseline Curve (Subtle dashed slate line)
    if (hasParamDelta) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      let baseFirst = true;

      for (let px = 0; px <= width; px += 3) {
        const mx = (px - originX) / scale;
        const my = baselineCompiled.evalFn(mx);
        const py = originY - my * scale;

        if (!isNaN(py) && isFinite(py) && py >= -400 && py <= height + 400) {
          if (baseFirst) {
            ctx.moveTo(px, py);
            baseFirst = false;
          } else {
            ctx.lineTo(px, py);
          }
        } else {
          baseFirst = true;
        }
      }
      ctx.stroke();

      // Label Ghost Baseline
      ctx.fillStyle = '#64748B';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText('--- Trạng thái gốc', width - 128, 24);
      ctx.restore();
    }

    // 5. Riemann Integral Rectangles (Scene 4 / Calculus partitions)
    const isRiemannMode =
      params.n !== undefined ||
      (blueprint.recognizedLatex || '').toLowerCase().includes('riemann') ||
      (blueprint.recognizedLatex || '').includes('\\int_a^b');

    if (isRiemannMode && compiled.varSymbol === 'x') {
      const N = Math.max(4, Math.min(80, Math.round(params.n ?? 16)));
      const xA = -1.8;
      const xB = 1.8;
      const dx = (xB - xA) / N;
      let riemannSum = 0;

      for (let i = 0; i < N; i++) {
        const xi = xA + i * dx;
        const xMid = xi + 0.5 * dx;
        const yi = compiled.evalFn(xMid);
        riemannSum += yi * dx;

        const pixLeft = originX + xi * scale;
        const pixWidth = dx * scale;
        const pixBottom = originY;
        const pixTop = originY - yi * scale;

        ctx.save();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(37, 99, 235, 0.16)' : 'rgba(37, 99, 235, 0.22)';
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
        ctx.lineWidth = 1;

        if (yi >= 0) {
          ctx.fillRect(pixLeft, pixTop, pixWidth, pixBottom - pixTop);
          ctx.strokeRect(pixLeft, pixTop, pixWidth, pixBottom - pixTop);
        } else {
          ctx.fillRect(pixLeft, pixBottom, pixWidth, pixTop - pixBottom);
          ctx.strokeRect(pixLeft, pixBottom, pixWidth, pixTop - pixBottom);
        }

        // Center sample node marker
        ctx.fillStyle = '#2459C9';
        ctx.beginPath();
        ctx.arc(originX + xMid * scale, originY - yi * scale, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Exact analytical definite integral of ax^3 + bx^2 + cx + d
      const aCoeff = params.a ?? 1.0;
      const bCoeff = params.b ?? 0.0;
      const cCoeff = params.c ?? -3.0;
      const dCoeff = params.d ?? 1.0;
      const antiDeriv = (val: number) =>
        (aCoeff * Math.pow(val, 4)) / 4 +
        (bCoeff * Math.pow(val, 3)) / 3 +
        (cCoeff * Math.pow(val, 2)) / 2 +
        dCoeff * val;
      const exactIntegral = antiDeriv(xB) - antiDeriv(xA);
      const absError = Math.abs(riemannSum - exactIntegral);

      const live: Record<string, number> = {n: N, A: xA, B: xB, dx, S: riemannSum, I: exactIntegral, err: absError};
      for (let i = 0; i < N; i++) live[`y${i}`] = compiled.evalFn(xA + (i + 0.5) * dx);
      setRiem((prev) => (prev && Object.keys(live).every((k) => prev[k] === live[k]) && Object.keys(prev).length === Object.keys(live).length ? prev : live));
      const th = theoryRef.current;
      if (th.active) {
        for (const m of marksOf<CanvasMark>(th.th as never, th.active, {p: live, s: {}, t: 0})) m(ctx, {ox: originX, oy: originY, sc: scale, w: width, h: height});
      }

      // Floating Riemann Telemetry Glass Badge
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = '#DCD9D0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(16, 16, 350, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1D1B16';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText(
        formatCanvasMath(`Riemann N=${N}  |  S_N=${riemannSum.toFixed(3)}  |  I=${exactIntegral.toFixed(3)}  |  Δ=${absError.toFixed(4)}`),
        24,
        33
      );
      ctx.restore();
    } else if (compiled.shaded) {
      ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
      ctx.beginPath();
      const startX = compiled.varSymbol === 't' ? originX : originX - 2 * scale;
      const endX = compiled.varSymbol === 't' ? originX + 3.14 * scale : originX + 2 * scale;
      ctx.moveTo(startX, originY);

      for (let px = startX; px <= endX; px += 2) {
        const mx = (px - originX) / scale;
        const my = compiled.evalFn(mx);
        ctx.lineTo(px, originY - my * scale);
      }
      ctx.lineTo(endX, originY);
      ctx.closePath();
      ctx.fill();
    }

    // 6. Active Curve: Crisp Cobalt Blue anti-aliased stroke
    ctx.save();
    ctx.strokeStyle = '#2459C9';
    ctx.lineWidth = 2.75;
    ctx.beginPath();
    let first = true;

    for (let px = 0; px <= width; px += 2) {
      const mx = (px - originX) / scale;
      const my = compiled.evalFn(mx);
      const py = originY - my * scale;

      if (!isNaN(py) && isFinite(py) && py >= -400 && py <= height + 400) {
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        first = true;
      }
    }
    ctx.stroke();
    ctx.restore();

    // 7. Tangent line at x0 (if polynomial)
    const x0 = params.x0 ?? 1.0;
    if (compiled.evalSlope && !compiled.isIntegral && compiled.varSymbol === 'x') {
      const y0 = compiled.evalFn(x0);
      const slope = compiled.evalSlope(x0);
      const ptX = originX + x0 * scale;
      const ptY = originY - y0 * scale;

      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const span = 80;
      ctx.moveTo(ptX - span, ptY + span * slope);
      ctx.lineTo(ptX + span, ptY - span * slope);
      ctx.stroke();

      // Tangent point marker
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.arc(ptX, ptY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // ==============================================================
    // 7. OLYMPIAD UPGRADE: Parameter m Intersection Line (y = m) & Root Solver
    // ==============================================================
    const hasParamM = params.m !== undefined || curriculumLevel === 'OLYMPIAD_ADVANCED';
    const paramM = params.m ?? 0.0;
    let foundRoots: number[] = [];

    if (hasParamM && compiled.varSymbol === 'x' && !compiled.isIntegral) {
      const myPix = originY - paramM * scale;

      // Draw horizontal scanning line y = m in Vermilion Rose
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, myPix);
      ctx.lineTo(width, myPix);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#E11D48';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(formatCanvasMath(`y = m (${paramM.toFixed(1)})`), width - 110, myPix - 6);

      // Numerical Root Finding for f(x) - m = 0 on [-5, 5]
      const scanStep = 0.04;
      for (let rx = -5; rx <= 5; rx += scanStep) {
        const y1 = compiled.evalFn(rx) - paramM;
        const y2 = compiled.evalFn(rx + scanStep) - paramM;
        if (y1 * y2 <= 0) {
          // Bisection 6 iterations
          let low = rx, high = rx + scanStep;
          for (let it = 0; it < 6; it++) {
            const mid = (low + high) / 2;
            if ((compiled.evalFn(low) - paramM) * (compiled.evalFn(mid) - paramM) <= 0) {
              high = mid;
            } else {
              low = mid;
            }
          }
          const root = (low + high) / 2;
          // Avoid duplicates
          if (!foundRoots.some((r) => Math.abs(r - root) < 0.15)) {
            foundRoots.push(root);
          }
        }
      }

      // Draw crisp porcelain intersection points
      foundRoots.forEach((root, idx) => {
        const rPixX = originX + root * scale;
        const rPixY = originY - paramM * scale;
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rPixX, rPixY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // White callout badge
        ctx.fillStyle = '#1D1B16';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(formatCanvasMath(`x${idx + 1}=${root.toFixed(2)}`), rPixX - 18, rPixY - 10);
      });
    }

    // ==============================================================
    // 8. OLYMPIAD UPGRADE: Taylor Series Approximation P_n(x)
    // ==============================================================
    const taylorN = params.n ?? (curriculumLevel === 'OLYMPIAD_ADVANCED' ? 5 : 0);
    if (taylorN > 0 && (blueprint.templateId === 'MATH_TRIG_WAVE' || compiled.varSymbol === 'x')) {
      const isSin = (blueprint.recognizedLatex || '').toLowerCase().includes('sin');
      const A = params.A ?? 2.0;

      // Taylor expansion for sin or cos around x=0
      const evalTaylor = (xVal: number) => {
        let sum = 0;
        if (isSin) {
          for (let k = 0; k < Math.min(7, Math.ceil(taylorN / 2)); k++) {
            let term = Math.pow(-1, k) * Math.pow(xVal, 2 * k + 1);
            let fact = 1;
            for (let f = 1; f <= 2 * k + 1; f++) fact *= f;
            sum += term / fact;
          }
          return A * sum;
        } else {
          for (let k = 0; k < Math.min(7, Math.ceil(taylorN / 2)); k++) {
            let term = Math.pow(-1, k) * Math.pow(xVal, 2 * k);
            let fact = 1;
            for (let f = 1; f <= 2 * k; f++) fact *= f;
            sum += term / fact;
          }
          return A * sum;
        }
      };

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      let firstT = true;
      for (let px = originX - 3.5 * scale; px <= originX + 3.5 * scale; px += 3) {
        const mx = (px - originX) / scale;
        const my = evalTaylor(mx);
        const py = originY - my * scale;
        if (py >= -200 && py <= height + 200) {
          if (firstT) {
            ctx.moveTo(px, py);
            firstT = false;
          } else {
            ctx.lineTo(px, py);
          }
        }
      }
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#059669';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(formatCanvasMath(`Taylor bậc ${taylorN}`), width - 110, 45);
    }

    // "Lý thuyết" cho các chế độ không phải tổng Riemann: công bố số đo và vẽ hình làm nổi
    if (compiled.info && !isRiemannMode) {
      const kind = compiled.info.kind;
      const live2: Record<string, number> = {...compiled.info, x0, y0: compiled.evalFn(x0), k: compiled.evalSlope(x0)};
      if (!Number.isFinite(live2.y0) || !Number.isFinite(live2.k)) { live2.y0 = 0; live2.k = 0; }
      setMp((prev) => (prev && Object.keys(live2).length === Object.keys(prev).length && Object.keys(live2).every((q) => prev[q] === live2[q]) ? prev : live2));
      const th2 = theoryRef.current;
      if (th2.active && kind) for (const m of marksOf<CanvasMark>(th2.th as never, th2.active, {p: live2, s: {}, t: 0})) m(ctx, {ox: originX, oy: originY, sc: scale, w: width, h: height});
    } else if (!isRiemannMode) setMp(null);
    if (isRiemannMode) setMp(null);
    else setRiem(null);

    // 7. Curve Label Badge with Real-Time Delta (Porcelain Daylight Card)
    const badgeW = hasParamDelta ? 320 : 270;
    const badgeH = hasParamDelta ? 62 : 48;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillRect(15, 15, badgeW, badgeH);
    ctx.strokeStyle = '#E6E4DD';
    ctx.lineWidth = 1;
    ctx.strokeRect(15, 15, badgeW, badgeH);

    ctx.fillStyle = '#2459C9';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(formatCanvasMath(compiled.curveTitle), 25, 34);

    ctx.fillStyle = '#57534E';
    ctx.font = '10px sans-serif';
    ctx.fillText(
      formatCanvasMath(
        foundRoots.length > 0
          ? `Biện luận y = m (${paramM.toFixed(1)}): ${foundRoots.length} nghiệm thực (${foundRoots.map((r) => r.toFixed(2)).join(', ')})`
          : compiled.isIntegral
          ? 'Tích phân xác thực (Đã tính nguyên hàm)'
          : compiled.varSymbol === 't'
          ? 'Dao động điều hòa xác thực theo thời gian t'
          : `Hệ số góc tại x₀ = ${x0}: k = ${Number(compiled.evalSlope(x0).toFixed(2))}`
      ),
      25,
      50
    );

    // Delta Badge Line
    if (hasParamDelta) {
      let deltaSummary = '';
      if (params.A !== undefined && baselineParams.A !== undefined) {
        const dA = params.A - baselineParams.A;
        deltaSummary += `ΔBiên độ A: ${dA >= 0 ? '+' : ''}${dA.toFixed(1)}  `;
      }
      if (params.omega !== undefined && baselineParams.omega !== undefined) {
        const dW = params.omega - baselineParams.omega;
        deltaSummary += `Δω: ${dW >= 0 ? '+' : ''}${dW.toFixed(1)} rad/s  `;
      }
      if (params.d !== undefined && baselineParams.d !== undefined) {
        const dD = params.d - baselineParams.d;
        deltaSummary += `ΔC: ${dD >= 0 ? '+' : ''}${dD.toFixed(1)}  `;
      }
      if (!deltaSummary && compiled.evalSlope) {
        const dk = compiled.evalSlope(x0) - baselineCompiled.evalSlope(x0);
        deltaSummary = `Δk: ${dk >= 0 ? '+' : ''}${dk.toFixed(2)}`;
      }

      ctx.fillStyle = '#D97706';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(formatCanvasMath(`${deltaSummary || 'Đã hiệu chỉnh thông số'}`), 25, 66);
    }
    ctx.restore();
  }, [blueprint, params, theory.active]);

  return (
    <div className="flex flex-col items-center w-full max-w-[620px] gap-2">
      {/* Top Engine Mode Switcher */}
      <div className="flex items-center justify-between w-full px-2">
        <span className="text-[11px] font-mono text-stone-500 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-[#1D1B16]" />
          <span>{viewMode === 'PYTHON_SVG' ? 'Python SymPy Matplotlib (Chính xác 100%)' : '60FPS HTML5 Canvas (Thời gian thực)'}</span>
        </span>
        <div className="flex items-center gap-1 bg-[#F2F0EA] p-1 rounded-lg border border-[#E6E4DD]">
          {viewMode === 'PYTHON_SVG' && (
            <button
              type="button"
              onClick={() => setSvgRefreshTick((t) => t + 1)}
              title="Đồng bộ lại tham số hiện tại vào Python SymPy"
              className="px-2 py-0.5 rounded text-[10px] font-mono text-stone-600 hover:text-stone-900 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${svgLoading ? 'animate-spin' : ''}`} />
              <span>Đồng bộ ({svgSnapshotInfo || 'mới'})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode('PYTHON_SVG')}
            className={`px-2 py-0.5 rounded text-[10px] font-mono transition cursor-pointer font-medium ${
              viewMode === 'PYTHON_SVG'
                ? 'bg-white shadow-sm text-stone-900 font-semibold'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Python SymPy
          </button>
          <button
            type="button"
            onClick={() => setViewMode('CANVAS')}
            className={`px-2 py-0.5 rounded text-[10px] font-mono transition cursor-pointer font-medium ${
              viewMode === 'CANVAS'
                ? 'bg-white shadow-sm text-stone-900 font-semibold'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            60FPS Canvas
          </button>
        </div>
      </div>

      {/* RENDER VIEW AREA */}
      <div className="relative w-full aspect-[620/340] rounded-2xl bg-[#FCFBF9] border border-[#E6E4DD] shadow-[0_4px_24px_-4px_rgba(20,20,19,0.06)] overflow-hidden flex items-center justify-center">
        {/* Python Neon SVG View */}
        {viewMode === 'PYTHON_SVG' && (
          <div className="w-full h-full flex items-center justify-center p-1">
            {svgLoading && !svgData && (
              <div className="flex items-center gap-2 text-[#1D1B16] text-xs font-mono">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Đang render đồ thị SymPy Python...</span>
              </div>
            )}
            {svgData ? (
              <div
                className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:object-contain"
                dangerouslySetInnerHTML={{ __html: svgData }}
              />
            ) : svgError ? (
              <div className="flex flex-col items-center gap-1 text-xs text-rose-600 p-4 text-center">
                <span>{svgError}</span>
                <button
                  onClick={() => setViewMode('CANVAS')}
                  className="mt-2 px-3 py-1 rounded-lg bg-stone-100 border border-stone-200 text-stone-700 text-[11px] hover:bg-stone-200"
                >
                  Chuyển sang 60FPS Canvas
                </button>
              </div>
            ) : null}
          </div>
        )}

        {(riem || mp) && (
          <div className="absolute right-2 top-2 z-10"><TheoryToggle state={theory} /></div>
        )}
        {/* HTML5 Canvas View (Always kept in DOM for high performance & unit tests) */}
        <canvas
          ref={canvasRef}
          width={620}
          height={340}
          className={`w-full h-full object-contain ${
            viewMode === 'CANVAS' ? 'block' : 'hidden'
          }`}
        />
      </div>
      {(riem || mp) && <TheoryPanel state={theory} ctx={{p: (riem ?? mp)!, s: {}, t: 0}} />}
    </div>
  );
};
