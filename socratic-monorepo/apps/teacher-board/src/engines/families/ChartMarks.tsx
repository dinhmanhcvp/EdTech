'use client';

import React from 'react';
import type {ChartMark} from '../../utils/formulas';
import {HL, HL_DARK} from '../../utils/formulas/hl';

/**
 * Lớp làm nổi trên đồ thị (CURVE_LAB, FEEDBACK_SYSTEM): vẽ chồng lên hình các `ChartMark` do công thức chọn.
 * Tọa độ của mark là ĐƠN VỊ DỮ LIỆU; `sx`, `sy` đổi sang pixel; `pathOf(id)` trả đường đã vẽ của một đường cong; `fn(id, x)` giá trị đường cong tại x.
 */
export const ChartMarkLayer: React.FC<{
  marks: ChartMark[];
  sx: (x: number) => number;
  sy: (y: number) => number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  pathOf: (id: string) => string | undefined;
  fn: (id: string, x: number) => number;
}> = ({marks, sx, sy, x0, x1, y0, y1, pathOf, fn}) => {
  const cy = (y: number) => sy(Math.max(Math.min(y0, y1), Math.min(Math.max(y0, y1), y)));
  const cx = (x: number) => sx(Math.max(Math.min(x0, x1), Math.min(Math.max(x0, x1), x)));
  const tag = (x: number, y: number, s: string, key: string, anchor: 'start' | 'middle' | 'end' = 'middle') => {
    const w = Math.max(20, s.length * 6.6 + 10);
    const rx = anchor === 'start' ? x - 4 : anchor === 'end' ? x - w + 4 : x - w / 2;
    return (
      <g key={key} pointerEvents="none">
        <rect x={rx} y={y - 12} width={w} height={17} rx={6} fill="#FFF7E0" stroke={HL} strokeWidth="1.4" opacity="0.97" />
        <text x={x} y={y} fontSize="11.5" fontWeight="700" textAnchor={anchor} fill={HL_DARK}>{s}</text>
      </g>
    );
  };
  return (
    <g data-testid="theory-marks" data-count={marks.length} pointerEvents="none">
      {marks.map((m, i) => {
        const key = `m${i}`;
        switch (m.k) {
          case 'curve': {
            const d = pathOf(m.id);
            return d ? (
              <g key={key}>
                <path d={d} fill="none" stroke={HL} strokeWidth="11" opacity="0.28" strokeLinecap="round" strokeLinejoin="round" />
                <path d={d} fill="none" stroke={HL} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ) : null;
          }
          case 'vline':
            return (
              <g key={key}>
                <line x1={cx(m.x)} y1={sy(y0)} x2={cx(m.x)} y2={sy(y1)} stroke={HL} strokeWidth="8" opacity="0.28" />
                <line x1={cx(m.x)} y1={sy(y0)} x2={cx(m.x)} y2={sy(y1)} stroke={HL} strokeWidth="3" strokeDasharray="7 5" />
                {m.label && tag(cx(m.x), Math.min(sy(y0), sy(y1)) + 16, m.label, `${key}t`)}
              </g>
            );
          case 'hline':
            return (
              <g key={key}>
                <line x1={sx(x0)} y1={cy(m.y)} x2={sx(x1)} y2={cy(m.y)} stroke={HL} strokeWidth="8" opacity="0.28" />
                <line x1={sx(x0)} y1={cy(m.y)} x2={sx(x1)} y2={cy(m.y)} stroke={HL} strokeWidth="3" strokeDasharray="7 5" />
                {m.label && tag(Math.max(sx(x0), sx(x1)) - 6, cy(m.y) - 7, m.label, `${key}t`, 'end')}
              </g>
            );
          case 'pt':
            return (
              <g key={key}>
                <circle cx={cx(m.x)} cy={cy(m.y)} r="14" fill={HL} opacity="0.3" />
                <circle cx={cx(m.x)} cy={cy(m.y)} r="7" fill="#fff" stroke={HL} strokeWidth="3.4" />
                {m.label && tag(cx(m.x), cy(m.y) - 20, m.label, `${key}t`)}
              </g>
            );
          case 'seg': {
            const a = [cx(m.x0), cy(m.y0)];
            const b = [cx(m.x1), cy(m.y1)];
            const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            const ux = (b[0] - a[0]) / L;
            const uy = (b[1] - a[1]) / L;
            return (
              <g key={key}>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={HL} strokeWidth="10" opacity="0.28" strokeLinecap="round" />
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={HL} strokeWidth="3.6" strokeLinecap="round" strokeDasharray={m.dash ? '6 4' : undefined} />
                {m.arrow && <polygon points={`${b[0]},${b[1]} ${b[0] - ux * 11 - uy * 5},${b[1] - uy * 11 + ux * 5} ${b[0] - ux * 11 + uy * 5},${b[1] - uy * 11 - ux * 5}`} fill={HL} />}
                {m.label && tag((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 9, m.label, `${key}t`)}
              </g>
            );
          }
          case 'band': {
            const xa = cx(m.x0 ?? Math.min(x0, x1));
            const xb = cx(m.x1 ?? Math.max(x0, x1));
            const ya = cy(m.y1 ?? Math.max(y0, y1));
            const yb = cy(m.y0 ?? Math.min(y0, y1));
            return (
              <g key={key}>
                <rect x={Math.min(xa, xb)} y={Math.min(ya, yb)} width={Math.abs(xb - xa)} height={Math.abs(yb - ya)} fill={HL} opacity="0.2" stroke={HL} strokeWidth="2" strokeDasharray="6 4" />
                {m.label && tag((xa + xb) / 2, Math.min(ya, yb) + 16, m.label, `${key}t`)}
              </g>
            );
          }
          case 'area': {
            const base = cy(m.to ?? 0);
            const n = 60;
            const pts: string[] = [];
            const lo = Math.max(m.x0, Math.min(x0, x1));
            const hi = Math.min(m.x1, Math.max(x0, x1));
            for (let k = 0; k <= n; k++) {
              const x = lo + ((hi - lo) * k) / n;
              const y = fn(m.id, x);
              if (Number.isFinite(y)) pts.push(`${cx(x).toFixed(1)},${cy(y).toFixed(1)}`);
            }
            if (pts.length < 2) return null;
            const first = pts[0].split(',')[0];
            const last = pts[pts.length - 1].split(',')[0];
            return <polygon key={key} points={`${first},${base} ${pts.join(' ')} ${last},${base}`} fill={HL} opacity="0.32" stroke={HL} strokeWidth="2" />;
          }
        }
      })}
    </g>
  );
};
