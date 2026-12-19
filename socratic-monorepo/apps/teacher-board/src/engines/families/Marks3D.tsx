'use client';

import React from 'react';
import type {Shape} from '../../utils/presets/types';
import {marksOf} from '../../utils/formulas';
import type {FCtx} from '../../utils/formulas';
import type {TheoryState} from './TheoryPanel';
import {MarkLayer} from './MarkLayer';

type V3 = [number, number, number];
/** Chiếu của cảnh 3D (cùng kiểu với `Scene` trong AdvancedStemEngines) */
type Project = (v: V3) => V3;

/**
 * Làm nổi trên cảnh 3D xoay được: chiếu các điểm/đường vòng của mô hình bằng phép chiếu HIỆN TẠI của cảnh rồi gọi `marks` như engine 2D.
 * Khoá trong `p`: điểm `X` → `Xx`,`Xy`; đường vòng `R` → `Rn`, `Rx{i}`, `Ry{i}`.
 */
export const Marks3D: React.FC<{p: Project; th: TheoryState; base: Record<string, number>; pts?: Record<string, V3>; rings?: Record<string, V3[]>}> = ({p, th, base, pts = {}, rings = {}}) => {
  if (!th.active) return null;
  const q: Record<string, number> = {...base};
  for (const [k, v] of Object.entries(pts)) { const s = p(v); q[`${k}x`] = s[0]; q[`${k}y`] = s[1]; }
  for (const [k, list] of Object.entries(rings)) { q[`${k}n`] = list.length; list.forEach((v, i) => { const s = p(v); q[`${k}x${i}`] = s[0]; q[`${k}y${i}`] = s[1]; }); }
  const ctx: FCtx = {p: q, s: {}, t: 0};
  return <MarkLayer marks={marksOf<Shape>(th.th as never, th.active, ctx)} />;
};
