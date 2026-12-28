// apps/teacher-board/src/engines/BioSystemEngine.tsx
'use client';

import {domHandle, useLiveModel, useLiveTurn} from '../utils/liveModel';
import React, { useEffect, useRef, useState } from 'react';
import { setupHiDpiCanvas } from './visualKit';
import {hudCard, stageFill} from '../utils/canvasKit';
import { SimulationBlueprint, CurriculumLevel } from '@socratic/types';
import { Dna, Leaf, Heart, GitBranch, Rotate3d } from 'lucide-react';
import { formatCanvasMath } from '../utils/canvasMath';
import { TheoryPanel, TheoryToggle, useTheory } from './families/TheoryPanel';
import { marksOf } from '../utils/formulas';
import type { CanvasMark } from '../utils/formulas';

interface Props {
  blueprint: SimulationBlueprint;
  params: Record<string, number>;
  curriculumLevel?: CurriculumLevel;
}

interface GasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'CO2' | 'O2' | 'H2O';
  opacity: number;
}

type BioMode = 'AUTO' | 'DNA_HELIX' | 'LEAF_ANATOMY' | 'HEART_WIGGERS' | 'POPULATION_GENETICS';

// Color palette for DNA Nucleotides
const BASE_COLORS = {
  A: { bg: '#0284C7', text: '#FFFFFF', name: 'Adenine (A)' },
  T: { bg: '#E11D48', text: '#FFFFFF', name: 'Thymine (T)' },
  G: { bg: '#D97706', text: '#FFFFFF', name: 'Guanine (G)' },
  C: { bg: '#059669', text: '#FFFFFF', name: 'Cytosine (C)' },
};

const DNA_SEQUENCE: [keyof typeof BASE_COLORS, keyof typeof BASE_COLORS][] = [
          ['A', 'T'], ['G', 'C'], ['C', 'G'], ['T', 'A'],
          ['A', 'T'], ['C', 'G'], ['G', 'C'], ['T', 'A'],
          ['A', 'T'], ['G', 'C'], ['T', 'A'], ['C', 'G'],
          ['G', 'C'], ['A', 'T'], ['T', 'A'], ['C', 'G'],
          ['A', 'T'], ['G', 'C'], ['C', 'G'], ['T', 'A'],
];

// ---- chu kì tim 0,8 s: nhĩ co 0,1 s, thất co 0,3 s, dãn chung 0,4 s; ph = 0..1 tính từ lúc nhĩ bắt đầu co
const PH_VENT = 0.125;
const PH_REST = 0.5;
const bell = (x: number, mu: number, w: number) => Math.exp(-(((x - mu) / w) ** 2));
/** Áp suất tâm thất trái (mmHg). */
export const ventricularPressure = (ph: number) => {
  const s = (ph - PH_VENT) / (PH_REST - PH_VENT);
  return 6 + 6 * bell(ph, 0.07, 0.04) + (s > 0 && s < 1 ? 114 * Math.sin(Math.PI * s) ** 0.6 : 0);
};
const VALVE_OPEN = 0.1875; // áp suất thất vượt 80 mmHg: van động mạch chủ mở
const VALVE_CLOSE = 0.42; // áp suất thất xuống dưới áp suất động mạch: van đóng
/** Áp suất động mạch chủ (mmHg): theo thất khi van mở, hạ dần về 80 khi van đóng. */
export const aorticPressure = (ph: number) => {
  const lv = ventricularPressure(ph);
  if (ph >= VALVE_OPEN && ph <= VALVE_CLOSE) return Math.max(80, lv);
  const u = (ph > VALVE_CLOSE ? ph - VALVE_CLOSE : ph + 1 - VALVE_CLOSE) / (1 - VALVE_CLOSE + VALVE_OPEN);
  return 80 + (ventricularPressure(VALVE_CLOSE) - 80) * (1 - u) ** 1.5;
};
/** Điện tâm đồ: sóng P trước khi nhĩ co, phức bộ QRS ngay trước khi thất co, sóng T khi thất dãn. */
const ecg = (ph: number) => {
  const w = (mu: number, s: number) => bell(ph, mu, s) + bell(ph, mu + 1, s) + bell(ph, mu - 1, s);
  return 0.16 * w(-0.01, 0.022) - 0.14 * w(0.095, 0.007) + w(0.112, 0.009) - 0.25 * w(0.13, 0.008) + 0.28 * w(0.4, 0.035);
};

/** Tần số alen A qua các thế hệ khi chọn lọc chống kiểu gen aa (cùng công thức với đồ thị trong engine). */
const popTrajectory = (p0: number, s: number, gens = 50): number[] => {
  let p = p0;
  const out = [p];
  for (let i = 0; i < gens; i++) {
    const q = 1 - p;
    p = Math.max(0, Math.min(1, (p * p + p * q) / Math.max(0.001, 1 - s * q * q)));
    out.push(p);
  }
  return out;
};

export const BioSystemEngine: React.FC<Props> = ({
  blueprint,
  params,
  curriculumLevel = blueprint.curriculumLevel ?? 'THPT_STANDARD',
}: Props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tickRef = useRef<number>(0);
  const particlesRef = useRef<GasParticle[]>([]);

  // 3D Orbit Controls for DNA
  const [rotX, setRotX] = useState<number>(0.2);
  const [rotY, setRotY] = useState<number>(0.0);
  const isDraggingRef = useRef<boolean>(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // View Mode
  const [activeMode, setActiveMode] = useState<BioMode>('AUTO');

  const isOlympiad = curriculumLevel === 'OLYMPIAD_ADVANCED';

  // Initialize gas diffusion particles for leaf anatomy
  useEffect(() => {
    const list: GasParticle[] = [];
    for (let i = 0; i < 35; i++) {
      list.push({
        x: 40 + Math.random() * 220,
        y: 120 + Math.random() * 140,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        type: Math.random() > 0.5 ? 'CO2' : Math.random() > 0.5 ? 'O2' : 'H2O',
        opacity: 0.3 + Math.random() * 0.6,
      });
    }
    particlesRef.current = list;
  }, []);

  // Determine current active mode
  const currentMode = React.useMemo<BioMode>(() => {
    if (activeMode !== 'AUTO') return activeMode;
    if (blueprint.templateId === 'BIO_DNA_HELIX') return 'DNA_HELIX';
    if (blueprint.templateId === 'BIO_HEART_CYCLE') return 'HEART_WIGGERS';
    if (blueprint.templateId === 'BIO_PHOTOSYNTHESIS') return 'LEAF_ANATOMY';
    return 'DNA_HELIX';
  }, [activeMode, blueprint.templateId]);
  const liveRef = useRef<HTMLDivElement>(null);
  useLiveModel(() => ({id: blueprint.templateId, ...(liveRef.current ? domHandle(liveRef.current) : {})}));
  useLiveTurn((yaw, pitch) => {
    setRotY((y) => y + yaw);
    setRotX((x) => Math.max(-1.2, Math.min(1.2, x + pitch)));
  }, currentMode === 'DNA_HELIX');

  const bioId = { AUTO: 'ENGINE_BIO_DNA', DNA_HELIX: 'ENGINE_BIO_DNA', LEAF_ANATOMY: 'ENGINE_BIO_LEAF', HEART_WIGGERS: 'ENGINE_BIO_HEART', POPULATION_GENETICS: 'ENGINE_BIO_POP' }[currentMode];
  const thB = useTheory(bioId);
  const bioMarksRef = useRef<{ marks: CanvasMark[]; L: Record<string, number> }>({ marks: [], L: {} });
  const bioCtx = React.useMemo(() => {
    const pct = Math.max(0, Math.min(100, params.unzipProgress ?? params.unzip ?? 20));
    const temp = params.temperature ?? params.T ?? 25;
    const light = params.light ?? params.I ?? 70;
    const tf = Math.max(0, 1 - Math.pow((temp - 30) / 20, 2));
    const bpm = params.BPM ?? 75;
    const p0 = params.p ?? 0.6;
    const sel = params.s ?? 0.25;
    const q0 = 1 - p0;
    const hist = popTrajectory(p0, sel);
    const gc = DNA_SEQUENCE.filter(([a]) => a === 'G' || a === 'C').length;
    const L: Record<string, number> = { gl: 370, gr: 600, gt: 50, gb: 265, cx: 370 + (temp / 60) * 230, cy: 265 - Math.round(tf * (light / 100) * 100) / 100 * 215 * 0.92, scx: 175, scy: 240, wl: 300, wr: 600, wt: 45, wb: 265, hx: 145, hy: 160 };
    const popL: Record<string, number> = { gl: 285, gr: 595, gt: 45, gb: 305, sx: 30, sy: 55 };
    hist.forEach((v, i) => { popL[`h${i}`] = v; });
    const P: Record<string, Record<string, number>> = {
      ENGINE_BIO_DNA: { unzip: pct, pairs: DNA_SEQUENCE.length, gc, at: DNA_SEQUENCE.length - gc, sep: Math.floor((pct / 100) * DNA_SEQUENCE.length) },
      ENGINE_BIO_LEAF: { T: temp, I: light, R: Math.round(tf * (light / 100) * 100), f: tf },
      ENGINE_BIO_HEART: { bpm, period: 60 / bpm },
      ENGINE_BIO_POP: { p: p0, q: q0, s: sel, p2: p0 * p0, pq2: 2 * p0 * q0, q2: q0 * q0, p50: hist[50] },
    };
    return { ctx: { p: P[bioId] ?? {}, s: {}, t: 0 }, L: bioId === 'ENGINE_BIO_POP' ? popL : L };
  }, [params, bioId]);
  bioMarksRef.current = { marks: thB.active ? marksOf<CanvasMark>(thB.th as never, thB.active, bioCtx.ctx) : [], L: bioCtx.L };

  // Pointer drag to orbit 3D DNA
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastMouseRef.current.x;
    const dy = e.clientY - lastMouseRef.current.y;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };

    setRotY((prev) => prev + dx * 0.012);
    setRotX((prev) => Math.max(-1.2, Math.min(1.2, prev + dy * 0.012)));
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const LW = 620; // kích thước logic của canvas; nền được nâng độ phân giải trong setupHiDpiCanvas
    const LH = 340;
    setupHiDpiCanvas(canvas, ctx, LW, LH);

    let animId: number;

    const render = () => {
      tickRef.current += 0.025;
      const t = tickRef.current;

      ctx.clearRect(0, 0, LW, LH);

      // Editorial Warm Paper Background
      stageFill(ctx, LW, LH);

      // Fine architectural millimeter grid
      ctx.strokeStyle = '#EFECE6';
      ctx.lineWidth = 1;
      for (let x = 0; x < LW; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LH);
        ctx.stroke();
      }
      for (let y = 0; y < LH; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LW, y);
        ctx.stroke();
      }

      // =========================================================================
      // MODE 1: 3D DNA DOUBLE HELIX & HELICASE REPLICATION FORK
      // =========================================================================
      if (currentMode === 'DNA_HELIX') {
        const unzipProgress = Math.max(0, Math.min(1, (params.unzipProgress ?? params.unzip ?? 20) / 100));
        const autoSpin = !isDraggingRef.current ? t * 0.4 : 0;
        const currentRotY = rotY + autoSpin;
        const currentRotX = rotX;

        // Sequence of base pairs (A-T, G-C, T-A, C-G...)
        const sequence = DNA_SEQUENCE;

        const fov = 340;
        const centerX = 290;
        const centerY = 165;
        const stepY = 12.5;
        const helixRadius = 52;
        const totalPairs = sequence.length;

        interface RenderItem {
          z: number;
          type: 'backbone_segment' | 'base_pair' | 'helicase_wedge';
          draw: () => void;
        }

        const renderList: RenderItem[] = [];

        // Project 3D point
        const project = (x3d: number, y3d: number, z3d: number) => {
          // Rotate around X
          const y1 = y3d * Math.cos(currentRotX) - z3d * Math.sin(currentRotX);
          const z1 = y3d * Math.sin(currentRotX) + z3d * Math.cos(currentRotX);

          // Rotate around Y
          const x2 = x3d * Math.cos(currentRotY) + z1 * Math.sin(currentRotY);
          const z2 = -x3d * Math.sin(currentRotY) + z1 * Math.cos(currentRotY);

          const scale = fov / (fov + z2 + 80);
          return {
            x: centerX + x2 * scale,
            y: centerY + y1 * scale,
            scale,
            depth: z2,
          };
        };

        // Unzip cutoff index
        const unzippedIndex = Math.floor(unzipProgress * totalPairs);

        // Calculate strand positions
        const strandA: { x: number; y: number; scale: number; depth: number }[] = [];
        const strandB: { x: number; y: number; scale: number; depth: number }[] = [];

        for (let i = 0; i < totalPairs; i++) {
          const rawY = (i - totalPairs / 2) * stepY;
          const theta = (i * 2 * Math.PI) / 10; // 10 cặp base mỗi vòng xoắn

          // Separation factor if unzipped
          let separation = 0;
          if (i < unzippedIndex) {
            const peelFactor = (unzippedIndex - i) / unzippedIndex;
            separation = Math.min(85, peelFactor * 90);
          }

          const xA = Math.cos(theta) * helixRadius - separation;
          const zA = -Math.sin(theta) * helixRadius; // dấu trừ: xoắn phải (ADN dạng B)
          const xB = Math.cos(theta + Math.PI) * helixRadius + separation;
          const zB = -Math.sin(theta + Math.PI) * helixRadius;

          const pA = project(xA, rawY, zA);
          const pB = project(xB, rawY, zB);

          strandA.push(pA);
          strandB.push(pB);

          // Add base pair rungs
          const isSevered = i < unzippedIndex;
          const avgZ = (pA.depth + pB.depth) / 2;
          const [baseA, baseB] = sequence[i];

          renderList.push({
            z: avgZ,
            type: 'base_pair',
            draw: () => {
              if (isSevered) {
                // Severed hydrogen bonds: strand A base
                const midAx = pA.x + (pB.x - pA.x) * 0.35;
                const midAy = pA.y + (pB.y - pA.y) * 0.35;

                ctx.strokeStyle = BASE_COLORS[baseA].bg;
                ctx.lineWidth = 4 * pA.scale;
                ctx.beginPath();
                ctx.moveTo(pA.x, pA.y);
                ctx.lineTo(midAx, midAy);
                ctx.stroke();

                // Severed strand B base
                const midBx = pB.x + (pA.x - pB.x) * 0.35;
                const midBy = pB.y + (pA.y - pB.y) * 0.35;

                ctx.strokeStyle = BASE_COLORS[baseB].bg;
                ctx.lineWidth = 4 * pB.scale;
                ctx.beginPath();
                ctx.moveTo(pB.x, pB.y);
                ctx.lineTo(midBx, midBy);
                ctx.stroke();

                // Sparkles at broken bond
                ctx.fillStyle = '#F59E0B';
                ctx.beginPath();
                ctx.arc((midAx + midBx) / 2, (midAy + midBy) / 2, 2 * pA.scale, 0, Math.PI * 2);
                ctx.fill();
              } else {
                // Intact base pair connected with hydrogen bonds
                const midX = (pA.x + pB.x) / 2;
                const midY = (pA.y + pB.y) / 2;

                // Base A half
                ctx.strokeStyle = BASE_COLORS[baseA].bg;
                ctx.lineWidth = 4 * pA.scale;
                ctx.beginPath();
                ctx.moveTo(pA.x, pA.y);
                ctx.lineTo(midX - 3 * pA.scale, midY);
                ctx.stroke();

                // Base B half
                ctx.strokeStyle = BASE_COLORS[baseB].bg;
                ctx.lineWidth = 4 * pB.scale;
                ctx.beginPath();
                ctx.moveTo(pB.x, pB.y);
                ctx.lineTo(midX + 3 * pB.scale, midY);
                ctx.stroke();

                // Hydrogen bonds (2 bonds for A-T, 3 bonds for G-C)
                const numH = (baseA === 'A' || baseA === 'T') ? 2 : 3;
                ctx.save();
                ctx.strokeStyle = '#78716C';
                ctx.setLineDash([2, 2]);
                ctx.lineWidth = 1.5;
                for (let h = 0; h < numH; h++) {
                  const offset = (h - (numH - 1) / 2) * 3;
                  ctx.beginPath();
                  ctx.moveTo(midX - 3, midY + offset);
                  ctx.lineTo(midX + 3, midY + offset);
                  ctx.stroke();
                }
                ctx.restore();
              }

              // Sugar-phosphate backbone nodes (Spheres with PBR glint)
              [
                { pt: pA, col: '#0284C7' },
                { pt: pB, col: '#E11D48' },
              ].forEach(({ pt, col }) => {
                const r = 5.5 * pt.scale;
                const grad = ctx.createRadialGradient(
                  pt.x - r * 0.35,
                  pt.y - r * 0.35,
                  r * 0.1,
                  pt.x,
                  pt.y,
                  r
                );
                grad.addColorStop(0, '#FFFFFF');
                grad.addColorStop(0.3, col);
                grad.addColorStop(1, '#0F172A');

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
                ctx.fill();
              });
            },
          });
        }

        // Draw backbone ribbon segments
        for (let i = 0; i < totalPairs - 1; i++) {
          const pA1 = strandA[i];
          const pA2 = strandA[i + 1];
          const pB1 = strandB[i];
          const pB2 = strandB[i + 1];

          renderList.push({
            z: (pA1.depth + pA2.depth) / 2,
            type: 'backbone_segment',
            draw: () => {
              ctx.strokeStyle = '#0284C7';
              ctx.lineWidth = 2.8 * pA1.scale;
              ctx.beginPath();
              ctx.moveTo(pA1.x, pA1.y);
              ctx.lineTo(pA2.x, pA2.y);
              ctx.stroke();
            },
          });

          renderList.push({
            z: (pB1.depth + pB2.depth) / 2,
            type: 'backbone_segment',
            draw: () => {
              ctx.strokeStyle = '#E11D48';
              ctx.lineWidth = 2.8 * pB1.scale;
              ctx.beginPath();
              ctx.moveTo(pB1.x, pB1.y);
              ctx.lineTo(pB2.x, pB2.y);
              ctx.stroke();
            },
          });
        }

        // Helicase Enzyme Wedge at the replication fork boundary
        if (unzipProgress > 0.05 && unzippedIndex < totalPairs) {
          const forkY = (unzippedIndex - totalPairs / 2) * stepY;
          const forkPt = project(0, forkY, 0);

          renderList.push({
            z: forkPt.depth - 20, // Keep in front of local bonds
            type: 'helicase_wedge',
            draw: () => {
              const hw = 22 * forkPt.scale;
              const hh = 16 * forkPt.scale;

              // Glowing golden enzyme ring
              ctx.save();
              ctx.shadowColor = 'rgba(245, 158, 11, 0.4)';
              ctx.shadowBlur = 10;

              const wedgeGrad = ctx.createRadialGradient(
                forkPt.x - hw * 0.3,
                forkPt.y - hh * 0.3,
                2,
                forkPt.x,
                forkPt.y,
                hw
              );
              wedgeGrad.addColorStop(0, '#FEF08A');
              wedgeGrad.addColorStop(0.5, '#F59E0B');
              wedgeGrad.addColorStop(1, '#B45309');

              ctx.fillStyle = wedgeGrad;
              ctx.beginPath();
              ctx.ellipse(forkPt.x, forkPt.y, hw, hh, 0, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = '#78350F';
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.restore();

              // Label
              ctx.fillStyle = '#78350F';
              ctx.font = 'bold 9px monospace';
              ctx.textAlign = 'center';
              ctx.fillText('HELICASE', forkPt.x, forkPt.y + 3);
            },
          });
        }

        // Z-sort all 3D items back-to-front
        renderList.sort((a, b) => b.z - a.z);
        renderList.forEach((item) => item.draw());

        // Header & HUD Telemetry
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('ADN XOẮN KÉP VÀ CHẠC SAO CHÉP', 18, 25);

        ctx.fillStyle = '#57534E';
        ctx.font = '10px monospace';
        ctx.fillText('Kéo hình để xoay · thanh trượt: mức tách mạch của helicase', 18, 40);

        // Nucleotide Legend (Top-right chips)
        const legX = LW - 205;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E6E4DD';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(legX, 12, 190, 72, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('CẶP BASE BỔ SUNG:', legX + 8, 28);

        // A-T (2 H-bonds)
        ctx.fillStyle = BASE_COLORS.A.bg;
        ctx.fillRect(legX + 8, 36, 12, 12);
        ctx.fillStyle = BASE_COLORS.T.bg;
        ctx.fillRect(legX + 22, 36, 12, 12);
        ctx.fillStyle = '#334155';
        ctx.font = '10px monospace';
        ctx.fillText('A = T (2 liên kết H)', legX + 40, 46);

        // G-C (3 H-bonds)
        ctx.fillStyle = BASE_COLORS.G.bg;
        ctx.fillRect(legX + 8, 54, 12, 12);
        ctx.fillStyle = BASE_COLORS.C.bg;
        ctx.fillRect(legX + 22, 54, 12, 12);
        ctx.fillStyle = '#334155';
        ctx.font = '10px monospace';
        ctx.fillText('G ≡ C (3 liên kết H)', legX + 40, 64);

        // Replication Fork Status Badge (Bottom-left)
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E6E4DD';
        ctx.beginPath();
        ctx.roundRect(18, LH - 48, 270, 36, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`TIẾN ĐỘ THÁO XOẮN: ${(unzipProgress * 100).toFixed(0)}%`, 26, LH - 32);
        ctx.fillStyle = unzipProgress > 0 ? '#059669' : '#57534E';
        ctx.font = '9px sans-serif';
        ctx.fillText(
          unzippedIndex === 0
            ? 'Enzyme helicase chưa tách mạch kép'
            : unzippedIndex < totalPairs
              ? `Helicase đã cắt liên kết hydrogen của ${unzippedIndex}/${totalPairs} cặp base`
              : 'Hai mạch đã tách hoàn toàn: mỗi mạch là một khuôn',
          26,
          LH - 18
        );

      // =========================================================================
      // MODE 2: MULTI-LAYERED LEAF ANATOMY & STOMATAL GUARD CELLS
      // =========================================================================
      } else if (currentMode === 'LEAF_ANATOMY') {
        const temp = params.temperature ?? params.T ?? 25;
        const light = params.light ?? params.I ?? 70;

        // Photosynthesis Rate Calculation (Bell Curve with peak at 30°C)
        const tempFactor = Math.max(0, 1 - Math.pow((temp - 30) / 20, 2));
        const photosynthesisRate = Math.round(tempFactor * (light / 100) * 100);

        // Stomatal aperture: swollen/open at 25°C, tightly closed at >45°C
        const isStomataClosed = temp > 45 || light <= 0; // nóng quá thì mất nước; không có ánh sáng thì không bơm K⁺ vào tế bào hạt đậu
        const stomataOpen = isStomataClosed ? 2 : Math.max(3, tempFactor * 26 * Math.min(1, light / 40));

        // Split Layout: Left is Leaf Anatomy (0..340), Right is Bell Curve (350..610)
        const splitX = 345;
        ctx.strokeStyle = '#E6E4DD';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(splitX, 10);
        ctx.lineTo(splitX, LH - 10);
        ctx.stroke();

        // ----------------- LEFT PANEL: LEAF CROSS SECTION -----------------
        ctx.fillStyle = '#059669';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('GIẢI PHẪU LÁ CẮT NGANG & KHÍ KHỔNG', 16, 22);

        // 1. Incoming Sunlight Photon Beams (Golden Shimmering rays)
        const photonCount = light <= 0 ? 0 : Math.floor((light / 100) * 7) + 1;
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
        ctx.lineWidth = 2.5;
        for (let p = 0; p < photonCount; p++) {
          const rayX = 35 + p * 38;
          const rayOffset = (t * 25 + p * 15) % 45;
          ctx.beginPath();
          ctx.moveTo(rayX, 32);
          ctx.lineTo(rayX + 15, 65 + rayOffset);
          ctx.stroke();
        }
        ctx.restore();

        // 2. Upper Cuticle Layer (Translucent waxy barrier)
        ctx.fillStyle = '#E0F2FE';
        ctx.strokeStyle = '#BAE6FD';
        ctx.lineWidth = 1.5;
        ctx.fillRect(25, 68, 300, 6);
        ctx.strokeRect(25, 68, 300, 6);

        // 3. Upper Epidermis Cells (Single layer of clear cells)
        ctx.fillStyle = '#F0FDF4';
        ctx.strokeStyle = '#86EFAC';
        ctx.lineWidth = 1;
        for (let c = 0; c < 10; c++) {
          const cellX = 25 + c * 30;
          ctx.fillRect(cellX, 74, 30, 20);
          ctx.strokeRect(cellX, 74, 30, 20);
          // Nucleus
          ctx.fillStyle = '#BBF7D0';
          ctx.beginPath();
          ctx.arc(cellX + 15, 84, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F0FDF4';
        }

        // 4. Palisade Mesophyll (Vertical columnar cells with Chloroplasts)
        for (let col = 0; col < 10; col++) {
          const pCellX = 25 + col * 30;
          const pCellY = 94;
          const pCellW = 30;
          const pCellH = 75;

          ctx.fillStyle = '#DCFCE7';
          ctx.strokeStyle = '#4ADE80';
          ctx.lineWidth = 1;
          ctx.fillRect(pCellX, pCellY, pCellW, pCellH);
          ctx.strokeRect(pCellX, pCellY, pCellW, pCellH);

          // Chloroplasts packed inside (Green discs)
          for (let chl = 0; chl < 5; chl++) {
            const chlX = pCellX + 7 + (chl % 2) * 15;
            const chlY = pCellY + 12 + chl * 12;
            ctx.fillStyle = '#16A34A';
            ctx.beginPath();
            ctx.ellipse(chlX, chlY, 5, 3.5, 0.2, 0, Math.PI * 2);
            ctx.fill();

            // Thylakoid grana lines
            ctx.strokeStyle = '#14532D';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chlX - 3, chlY);
            ctx.lineTo(chlX + 3, chlY);
            ctx.stroke();
          }
        }

        // 5. Spongy Mesophyll & Air Spaces (Loose cells)
        for (let s = 0; s < 14; s++) {
          const sX = 35 + (s % 7) * 42 + (s > 6 ? 15 : 0);
          const sY = 175 + (s > 6 ? 26 : 0);
          ctx.fillStyle = '#86EFAC';
          ctx.strokeStyle = '#22C55E';
          ctx.beginPath();
          ctx.ellipse(sX, sY, 14, 11, s * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // 6. Lower Epidermis & Stomatal Guard Cells
        ctx.fillStyle = '#F0FDF4';
        ctx.strokeStyle = '#86EFAC';
        // Left lower epidermis
        for (let c = 0; c < 3; c++) {
          const cellX = 25 + c * 30;
          ctx.fillRect(cellX, 230, 30, 20);
          ctx.strokeRect(cellX, 230, 30, 20);
        }
        // Right lower epidermis
        for (let c = 0; c < 3; c++) {
          const cellX = 235 + c * 30;
          ctx.fillRect(cellX, 230, 30, 20);
          ctx.strokeRect(cellX, 230, 30, 20);
        }

        // Stomatal Guard Cells (Kidney-shaped pair centered at x=175, y=240)
        const scCenter = 175;
        const scY = 240;

        // Left Guard Cell
        ctx.save();
        ctx.translate(scCenter - stomataOpen / 2 - 8, scY);
        ctx.rotate(-0.15);
        ctx.fillStyle = isStomataClosed ? '#A1A1AA' : '#15803D';
        ctx.strokeStyle = '#14532D';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Turgor Vacuole inside
        ctx.fillStyle = isStomataClosed ? '#D4D4D8' : '#86EFAC';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Right Guard Cell
        ctx.save();
        ctx.translate(scCenter + stomataOpen / 2 + 8, scY);
        ctx.rotate(0.15);
        ctx.fillStyle = isStomataClosed ? '#A1A1AA' : '#15803D';
        ctx.strokeStyle = '#14532D';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Turgor Vacuole inside
        ctx.fillStyle = isStomataClosed ? '#D4D4D8' : '#86EFAC';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Stomatal Pore Aperture opening
        if (!isStomataClosed) {
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.ellipse(scCenter, scY, stomataOpen / 2, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Gas Particles diffusion stream
        particlesRef.current.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 30 || p.x > 320) p.vx *= -1;
          if (p.y < 130 || p.y > 230) p.vy *= -1;

          ctx.fillStyle = p.type === 'CO2' ? '#64748B' : p.type === 'O2' ? '#0284C7' : '#0D9488';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });

        // Annotation labels
        ctx.fillStyle = '#0F172A';
        ctx.font = '9px monospace';
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(26, 97, 44, 12);
        ctx.restore();
        ctx.fillText('Lục lạp', 28, 106);
        ctx.fillText('Tế bào hạt đậu (Khí khổng)', 115, 275);
        ctx.fillStyle = isStomataClosed ? '#E11D48' : '#059669';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(
          !isStomataClosed ? 'KHÍ KHỔNG MỞ (trao đổi khí CO₂/O₂)' : temp > 45 ? 'KHÍ KHỔNG ĐÓNG (trên 45 °C: giữ nước)' : 'KHÍ KHỔNG ĐÓNG (không có ánh sáng)',
          115,
          288
        );

        // ----------------- RIGHT PANEL: PHOTOSYNTHESIS RATE BELL CURVE -----------------
        const gLeft = 370;
        const gRight = 600;
        const gTop = 50;
        const gBottom = 265;
        const gW = gRight - gLeft;
        const gH = gBottom - gTop;

        ctx.fillStyle = '#0284C7';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('ĐỒ THỊ TỐC ĐỘ QUANG HỢP', gLeft, 22);

        // Grid & Axes
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gLeft, gBottom);
        ctx.lineTo(gRight, gBottom);
        ctx.moveTo(gLeft, gTop);
        ctx.lineTo(gLeft, gBottom);
        ctx.stroke();

        ctx.fillStyle = '#57534E';
        ctx.font = '10px monospace';
        ctx.fillText('Nhiệt độ T (°C)', gRight - 75, gBottom + 27); // dưới hàng số 0°/15°/30° để không đè lên
        ctx.fillText('Hiệu suất (%)', gLeft + 6, gTop - 6);

        // Temperature tick marks: 0, 15, 30 (peak), 45, 60
        [0, 15, 30, 45, 60].forEach((tVal) => {
          const gx = gLeft + (tVal / 60) * gW;
          ctx.fillStyle = '#64748B';
          ctx.font = '9px monospace';
          ctx.fillText(`${tVal}°`, gx - 6, gBottom + 14);

          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx, gTop);
          ctx.lineTo(gx, gBottom);
          ctx.stroke();
        });

        // Draw Bell Curve R(T) = I * exp(-(T-30)^2 / (2*sigma^2))
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let tStep = 0; tStep <= 60; tStep += 1) {
          const tFactor = Math.max(0, 1 - Math.pow((tStep - 30) / 20, 2));
          const r = tFactor * (light / 100);
          const gx = gLeft + (tStep / 60) * gW;
          const gy = gBottom - r * gH * 0.92;
          if (tStep === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();

        // Fill area under curve
        ctx.fillStyle = 'rgba(5, 150, 105, 0.08)';
        ctx.lineTo(gRight, gBottom);
        ctx.lineTo(gLeft, gBottom);
        ctx.closePath();
        ctx.fill();

        // Current operating temperature point
        const curX = gLeft + (temp / 60) * gW;
        const curY = gBottom - (photosynthesisRate / 100) * gH * 0.92;

        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(curX, gBottom);
        ctx.lineTo(curX, curY);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(curX, curY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rate Badge
        hudCard(
          ctx,
          [
            { text: `CƯỜNG ĐỘ QUANG HỢP: ${photosynthesisRate}%`, bold: true, color: '#0F172A' },
            { text: `T = ${temp}°C (Tối ưu: 30°C) | Ánh sáng = ${light}%`, color: '#57534E' },
          ],
          12,
          LH - 52,
        );

      // =========================================================================
      // MODE 3: CARDIAC WIGGERS CYCLE & 3D PULSE
      // =========================================================================
      } else if (currentMode === 'HEART_WIGGERS') {
        const bpm = params.BPM ?? 75;
        const period = 60 / bpm;
        const phase = ((performance.now() / 1000) % period) / period; // giây thật, để nhịp trên hình đúng bằng nhịp/phút

        // thất co thì tim nhỏ lại (tống máu đi), dãn thì phồng ra (nhận máu)
        const scaleFactor = 1.08 - 0.16 * ((ventricularPressure(phase) - 6) / 114);
        const stage = phase < PH_VENT ? 'PHA NHĨ CO' : phase < PH_REST ? 'PHA THẤT CO (TÂM THU)' : 'PHA DÃN CHUNG (TÂM TRƯƠNG)';

        const leftX = 145;
        const leftY = 160;

        // Split view divider
        ctx.strokeStyle = '#E6E4DD';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(280, 10);
        ctx.lineTo(280, LH - 10);
        ctx.stroke();

        ctx.fillStyle = '#E11D48';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('NHỊP CO BÓP CỦA TIM', 16, 22);

        // 3D Heart Muscle Model
        ctx.save();
        ctx.translate(leftX, leftY);
        ctx.scale(scaleFactor, scaleFactor);

        // Heart Shadow
        ctx.fillStyle = 'rgba(225, 29, 72, 0.15)';
        ctx.beginPath();
        ctx.arc(0, 10, 68, 0, Math.PI * 2);
        ctx.fill();

        // 3D Heart Gradient
        const heartGrad = ctx.createRadialGradient(-20, -15, 10, 0, 20, 80);
        heartGrad.addColorStop(0, '#FB7185');
        heartGrad.addColorStop(0.5, '#E11D48');
        heartGrad.addColorStop(1, '#881337');

        ctx.fillStyle = heartGrad;
        ctx.beginPath();
        ctx.moveTo(0, 25);
        ctx.bezierCurveTo(-55, -35, -95, 35, 0, 95);
        ctx.bezierCurveTo(95, 35, 55, -35, 0, 25);
        ctx.fill();

        // Aorta & Pulmonary Artery Arches
        ctx.strokeStyle = '#BE123C';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-15, 10);
        ctx.bezierCurveTo(-20, -35, 15, -45, 25, -25);
        ctx.stroke();

        ctx.restore();

        // Cardiac state readout
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(stage, 16, LH - 35);
        ctx.fillStyle = '#57534E';
        ctx.font = '10px monospace';
        ctx.fillText(`Nhịp tim: ${bpm} nhịp/phút (T = ${period.toFixed(2).replace('.', ',')} s)`, 16, LH - 20);

        // Right Panel: Live Wiggers Pressure Graph & ECG
        const wLeft = 300;
        const wRight = 600;
        const wTop = 45;
        const wBottom = 265;
        const wW = wRight - wLeft;
        const wH = wBottom - wTop;

        ctx.fillStyle = '#2563EB';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('ÁP SUẤT VÀ ĐIỆN TÂM ĐỒ (ECG)', wLeft, 22);

        // Axes
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(wLeft, wBottom);
        ctx.lineTo(wRight, wBottom);
        ctx.moveTo(wLeft, wTop);
        ctx.lineTo(wLeft, wBottom);
        ctx.stroke();

        ctx.fillStyle = '#57534E';
        ctx.font = '9px monospace';
        ctx.fillText('Áp suất (mmHg)', wLeft + 6, wTop - 6);
        const toY = (mmHg: number) => wBottom - (mmHg / 140) * wH * 0.9;
        ctx.textAlign = 'right';
        for (const v of [40, 80, 120]) {
          ctx.fillText(String(v), wLeft - 3, toY(v) + 3);
          ctx.beginPath();
          ctx.moveTo(wLeft, toY(v));
          ctx.lineTo(wLeft + 5, toY(v));
          ctx.stroke();
        }
        ctx.textAlign = 'left';
        // mép phải là hiện tại: pha đúng bằng pha của quả tim bên trái
        const phaseAt = (x: number) => (((phase - (1 - x / wW) * 1.5) % 1) + 1) % 1;

        // Draw Left Ventricular Pressure Curve (Red)
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= wW; x += 2) {
          const py = toY(ventricularPressure(phaseAt(x)));
          x === 0 ? ctx.moveTo(wLeft + x, py) : ctx.lineTo(wLeft + x, py);
        }
        ctx.stroke();

        // Draw Aortic Pressure Curve (Orange dashed)
        ctx.save();
        ctx.strokeStyle = '#D97706';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= wW; x += 2) {
          const py = toY(aorticPressure(phaseAt(x)));
          x === 0 ? ctx.moveTo(wLeft + x, py) : ctx.lineTo(wLeft + x, py);
        }
        ctx.stroke();
        ctx.restore();

        // Điện tâm đồ dưới đồ thị áp suất, cùng trục thời gian
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let x = 0; x <= wW; x += 1) {
          const py = 316 - ecg(phaseAt(x)) * 34;
          x === 0 ? ctx.moveTo(wLeft + x, py) : ctx.lineTo(wLeft + x, py);
        }
        ctx.stroke();
        ctx.fillStyle = '#2563EB';
        ctx.fillText('ECG', wLeft - 18, 319);
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.arc(wRight, toY(ventricularPressure(phase)), 4, 0, Math.PI * 2);
        ctx.fill();

        // Legend
        ctx.fillStyle = '#E11D48';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('— Áp suất tâm thất trái', wLeft + 15, wTop + 6);
        ctx.fillStyle = '#D97706';
        ctx.fillText('--- Áp suất động mạch chủ', wLeft + 155, wTop + 6);

      // =========================================================================
      // MODE 4: POPULATION GENETICS (HARDY-WEINBERG UNDER SELECTION)
      // =========================================================================
      } else {
        const pAllel = params.p ?? 0.6;
        const selCoeff = params.s ?? 0.25;
        const qAllel = 1 - pAllel;
        const p2 = pAllel * pAllel;
        const twoPq = 2 * pAllel * qAllel;
        const q2 = qAllel * qAllel;

        const divX = 260;
        ctx.strokeStyle = '#E6E4DD';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(divX, 10);
        ctx.lineTo(divX, LH - 10);
        ctx.stroke();

        ctx.fillStyle = '#059669';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('QUẦN THỂ SINH VẬT', 16, 25);

        // Organisms Grid
        const startX = 30;
        const startY = 55;
        let count = 0;
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col < 6; col++) {
            count++;
            const isDominant = (count / 30) <= (p2 + twoPq);
            const ox = startX + col * 35;
            const oy = startY + row * 38;

            ctx.fillStyle = isDominant ? '#059669' : '#E11D48';
            ctx.beginPath();
            ctx.arc(ox, oy, 11, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.fillStyle = '#18181B';
        ctx.font = '10px monospace';
        ctx.fillText(formatCanvasMath(`Alen A (p): ${pAllel.toFixed(2).replace('.', ',')} | Alen a (q): ${qAllel.toFixed(2).replace('.', ',')}`), 16, LH - 40);
        ctx.fillStyle = '#57534E';
        ctx.fillText(formatCanvasMath(`AA: ${p2.toFixed(2).replace('.', ',')} | Aa: ${twoPq.toFixed(2).replace('.', ',')} | aa: ${q2.toFixed(2).replace('.', ',')}`), 16, LH - 22);

        // Right Panel: 50 Generations Analytical Trajectory Graph
        const gLeft = 285;
        const gRight = 595;
        const gTop = 45;
        const gBottom = LH - 35;
        const gW = gRight - gLeft;
        const gH = gBottom - gTop;

        ctx.fillStyle = '#2563EB';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(formatCanvasMath('DI TRUYỀN QUẦN THỂ QUA 50 THẾ HỆ'), gLeft, 25);

        // Axes
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gLeft, gBottom);
        ctx.lineTo(gRight, gBottom);
        ctx.moveTo(gLeft, gTop);
        ctx.lineTo(gLeft, gBottom);
        ctx.stroke();

        let currP = pAllel;
        const pHistory: number[] = [currP];
        for (let gen = 1; gen <= 50; gen++) {
          const currQ = 1 - currP;
          const num = currP * currP + currP * currQ; // AA và Aa cùng độ thích nghi 1; chỉ aa bị giảm còn 1 − s
          const den = 1 - selCoeff * currQ * currQ;
          currP = Math.max(0, Math.min(1, num / Math.max(0.001, den)));
          pHistory.push(currP);
        }

        // Draw p(t) trajectory curve (Emerald)
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        pHistory.forEach((val, gen) => {
          const gx = gLeft + (gen / 50) * gW;
          const gy = gBottom - val * gH;
          if (gen === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        });
        ctx.stroke();

        // Draw q(t) trajectory curve (Vermilion Rose dashed)
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2;
        ctx.beginPath();
        pHistory.forEach((val, gen) => {
          const gx = gLeft + (gen / 50) * gW;
          const gy = gBottom - (1 - val) * gH;
          if (gen === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        });
        ctx.stroke();
        ctx.restore();

        // Legend
        ctx.fillStyle = '#059669';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(formatCanvasMath('— Tần số p (Alen A)'), gLeft + 20, gTop + 16);
        ctx.fillStyle = '#E11D48';
        ctx.fillText(formatCanvasMath('--- Tần số q (Alen a)'), gLeft + 160, gTop + 16);
      }

      for (const m of bioMarksRef.current.marks) m(ctx, bioMarksRef.current.L);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [currentMode, params, rotX, rotY, isOlympiad]);

  return (
    <div ref={liveRef} className="relative w-full max-w-[620px] flex flex-col items-center">
      {/* Subject Mode Switcher Ribbon */}
      <div className="w-full flex items-center justify-between px-3 py-1.5 mb-2 bg-white/95 backdrop-blur-md rounded-2xl border border-[#1D1B16]/15 shadow-[0_2px_12px_-2px_rgba(20,20,19,0.04)] flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-stone-500 font-semibold">Chế độ Sinh học:</span>
        </div>

        <div role="group" aria-label="Chế độ xem" className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            aria-pressed={currentMode === 'DNA_HELIX'}
            onClick={() => setActiveMode('DNA_HELIX')}
            className={`flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition active:scale-[0.97] cursor-pointer ${
              currentMode === 'DNA_HELIX'
                ? 'bg-[#FBF9F4] text-[#1D1B16] border border-[#1D1B16]/40 shadow-sm font-semibold'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
            }`}
          >
            <Dna className="w-3.5 h-3.5 text-[#1D1B16]" />
            <span>ADN 3D</span>
          </button>

          <button
            type="button"
            aria-pressed={currentMode === 'LEAF_ANATOMY'}
            onClick={() => setActiveMode('LEAF_ANATOMY')}
            className={`flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition active:scale-[0.97] cursor-pointer ${
              currentMode === 'LEAF_ANATOMY'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm font-semibold'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
            }`}
          >
            <Leaf className="w-3.5 h-3.5 text-emerald-600" />
            <span>Lá và khí khổng</span>
          </button>

          <button
            type="button"
            aria-pressed={currentMode === 'HEART_WIGGERS'}
            onClick={() => setActiveMode('HEART_WIGGERS')}
            className={`flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition active:scale-[0.97] cursor-pointer ${
              currentMode === 'HEART_WIGGERS'
                ? 'bg-rose-50 text-rose-700 border border-rose-200 shadow-sm font-semibold'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-rose-600" />
            <span>Chu kì tim</span>
          </button>

          <button
            type="button"
            aria-pressed={currentMode === 'POPULATION_GENETICS'}
            onClick={() => setActiveMode('POPULATION_GENETICS')}
            className={`flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition active:scale-[0.97] cursor-pointer ${
              currentMode === 'POPULATION_GENETICS'
                ? 'bg-purple-50 text-purple-700 border border-purple-200 shadow-sm font-semibold'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5 text-purple-600" />
            <span>Di truyền quần thể</span>
          </button>
        </div>
      </div>

      {/* Main Interactive 60FPS Canvas */}
      <canvas
        ref={canvasRef}
        width={620}
        height={340}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="rounded-2xl bg-[#FCFBF9] border border-[#E6E4DD] shadow-[0_4px_24px_-4px_rgba(20,20,19,0.06)] w-full object-contain cursor-grab active:cursor-grabbing touch-none"
      />
      <div className="w-full flex flex-col gap-2 mt-2">
        <div className="flex"><TheoryToggle state={thB} /></div>
        <TheoryPanel state={thB} ctx={bioCtx.ctx} />
      </div>
    </div>
  );
};
