import React from 'react';
import {describe, expect, it} from 'vitest';
import {render, screen} from '@testing-library/react';
import {InlineShape} from '../components/canvas/InlineShape';
import type {Stroke} from '../utils/lassoGeometry';
import {buildScene} from '../utils/geometryProblem';
import {layoutGeo} from '../utils/geoTools';

const noop = () => undefined;
const base = {picked: false, onChange: noop, onDelete: noop, onOpenFull: noop, onMoveStart: noop, onMove: noop, onMoveEnd: noop, onInteractStart: noop} as any;
const fig = (measures: {kind: 'angle' | 'dist'; pts: string[]}[], source = 'tam giác ABC vuông tại A'): Stroke => {
  const scene = {...buildScene('tam giác ABC vuông tại A').scene!, measures};
  const origin = {x: 100, y: 100};
  const L = layoutGeo(scene, 0, origin);
  return {
    id: 'g', points: [{x: L.ax, y: L.ay}], color: '#18181B', width: 3,
    typeset: {latex: '', text: scene.title, size: 20, w: L.w, h: L.h},
    shape: {kind: 'solid', title: scene.title, sketch: L.sketch, geo: {scene, upTo: 0, origin, source}},
  };
};

describe('B07: số đo ghim trên hình', () => {
  it('góc vuông và độ dài hiện ngay trên hình, dấu phẩy thập phân', () => {
    render(<InlineShape stroke={fig([{kind: 'angle', pts: ['B', 'A', 'C']}, {kind: 'dist', pts: ['B', 'C']}])} boardScale={1} {...base} />);
    const tags = screen.getAllByTestId('geo-pinned-measure').map((e) => e.textContent);
    expect(tags[0]).toBe('90°');
    expect(tags).toHaveLength(2);
    expect(tags[1]).not.toMatch(/\d\.\d/);
  });
  it('trang dựng tự do có chú thích riêng, không ghi "dựng từ đề"', () => {
    render(<InlineShape stroke={fig([], '')} boardScale={1} {...base} />);
    expect(screen.getByTestId('shape-caption').textContent).toContain('Dựng tự do');
  });
});
