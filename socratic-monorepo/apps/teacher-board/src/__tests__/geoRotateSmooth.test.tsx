// H4 — Xoay hình không gian (vẽ tay rồi Vẽ hình, hoặc dựng từ đề) phải mượt:
// bật xoay không làm hình nhảy chỗ / co lại, khung không co giãn theo từng bước kéo, mỗi khung hình chỉ dựng lại hình một lần.
import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import {InlineShape} from '../components/canvas/InlineShape';
import {buildScene, makeProjector, modelFromScene, renderScene} from '../utils/geometryProblem';
import {layoutGeo} from '../utils/geoTools';
import type {Stroke} from '../utils/lassoGeometry';

const pyramid = () => buildScene('Cho hình chóp S.ABCD có đáy ABCD là hình vuông, SA vuông góc với đáy').scene!;

describe('khung xoay tự do cùng tâm, cùng cỡ với hình chiếu SGK', () => {
  it('bật xoay: tâm hình giữ nguyên chỗ, cỡ hình gần như không đổi', () => {
    const sc = pyramid();
    const ob = makeProjector(sc);
    const ro = makeProjector({...sc, rot: {yaw: 0.6, pitch: 0.4}});
    const c0 = ob.pv(ob.cen0);
    const c1 = ro.pv(ro.cen0);
    expect(Math.hypot(c0.x - c1.x, c0.y - c1.y)).toBeLessThan(0.5);
    const spread = (pv: (p: [number, number, number]) => {x: number; y: number}, c: {x: number; y: number}) =>
      Math.max(...ob.basePts.map((p) => {
        const q = pv(p as [number, number, number]);
        return Math.hypot(q.x - c.x, q.y - c.y);
      }));
    const r0 = spread(ob.pv, c0);
    const r1 = spread(ro.pv, c1);
    // xoay không vượt vòng tròn quét của hình SGK, và không co lại đột ngột (trước đây về khung 300 px cố định)
    expect(r1).toBeLessThanOrEqual(r0 + 0.5);
    expect(r1).toBeGreaterThan(r0 * 0.6);
  });

  it('hình vẽ tay to (đã khớp cỡ nét) không bị thu nhỏ khi bắt đầu xoay', () => {
    const sc0 = pyramid();
    const m = modelFromScene(sc0);
    const big = {...sc0, view: {...(sc0.view ?? {k: 1, bx: 0, by: 0}), k: (sc0.view?.k ?? 1) * 2}};
    const w = (s: typeof sc0) => {
      const f = renderScene(s);
      const xs = f.verts.map((v) => v.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(m.dim).toBe(3);
    const wOb = w(big);
    const wRot = w({...big, rot: {yaw: 0.6, pitch: 0.4}});
    expect(wRot).toBeGreaterThan(wOb * 0.6);
  });

  it('xoay liên tục: hình chiếu đổi đều, không nhảy (bước nhỏ góc → bước nhỏ điểm)', () => {
    const sc = pyramid();
    let prev = renderScene({...sc, rot: {yaw: 0.6, pitch: 0.4}}).verts;
    for (let i = 1; i <= 60; i++) {
      const cur = renderScene({...sc, rot: {yaw: 0.6 + i * 0.02, pitch: 0.4 + Math.sin(i / 9) * 0.01}}).verts;
      const jump = Math.max(...cur.map((v, k) => Math.hypot(v.x - prev[k].x, v.y - prev[k].y)));
      expect(jump).toBeLessThan(12);
      prev = cur;
    }
  });
});

describe('khung bao khi đang kéo xoay', () => {
  it('có khung cũ (keep) thì chỉ nới ra, không co lại; bỏ keep thì vừa khít hình', () => {
    const sc = {...pyramid(), rot: {yaw: 0.6, pitch: 0.4}};
    const origin = {x: 400, y: 200};
    const a = layoutGeo(sc, sc.parts.length - 1, origin);
    const keep = {x: a.ax - 40, y: a.ay - 40, w: a.w + 80, h: a.h + 80};
    const b = layoutGeo({...sc, rot: {yaw: 1.4, pitch: 0.2}}, sc.parts.length - 1, origin, keep);
    expect(b.ax).toBeLessThanOrEqual(keep.x);
    expect(b.ay).toBeLessThanOrEqual(keep.y);
    expect(b.ax + b.w).toBeGreaterThanOrEqual(keep.x + keep.w);
    expect(b.ay + b.h).toBeGreaterThanOrEqual(keep.y + keep.h);
    // điểm tuyệt đối trên bảng không phụ thuộc khung
    const c = layoutGeo({...sc, rot: {yaw: 1.4, pitch: 0.2}}, sc.parts.length - 1, origin);
    expect(b.sketch.verts[0].x + b.ax).toBeCloseTo(c.sketch.verts[0].x + c.ax, 6);
    expect(c.w).toBeLessThan(b.w);
  });
});

describe('InlineShape: gộp các lần kéo xoay về một lần mỗi khung hình', () => {
  const stroke = (): Stroke => {
    const sc = {...pyramid(), rot: {yaw: 0.6, pitch: 0.4}};
    const L = layoutGeo(sc, sc.parts.length - 1, {x: 100, y: 100});
    return {id: 'g1', points: [{x: L.ax, y: L.ay}], color: '#111', width: 3, typeset: {latex: '', text: sc.title, size: 20, w: L.w, h: L.h}, shape: {kind: 'solid', title: sc.title, sketch: L.sketch, geo: {scene: sc, upTo: sc.parts.length - 1, origin: {x: 100, y: 100}, source: ''}}};
  };
  it('nhiều sự kiện con trỏ trong một khung → một lần onRotate với góc cuối; nhả tay áp ngay góc cuối rồi báo onRotateEnd', () => {
    const frames: FrameRequestCallback[] = [];
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const onRotate = vi.fn();
    const onRotateEnd = vi.fn();
    render(
      <InlineShape stroke={stroke()} boardScale={1} picked onChange={vi.fn()} onDelete={vi.fn()} onOpenFull={vi.fn()} onMoveStart={vi.fn()} onMove={vi.fn()} onMoveEnd={vi.fn()} onInteractStart={vi.fn()}
        onRotate={onRotate} onRotateEnd={onRotateEnd} rotation={{yaw: 0.6, pitch: 0.4}} />,
    );
    const surf = screen.getByTestId('geo-rotate-surface');
    fireEvent.pointerDown(surf, {clientX: 100, clientY: 100, pointerId: 1});
    for (let i = 1; i <= 8; i++) fireEvent.pointerMove(surf, {clientX: 100 + i * 5, clientY: 100, pointerId: 1});
    expect(onRotate).not.toHaveBeenCalled();
    expect(frames).toHaveLength(1);
    act(() => frames[0](performance.now()));
    expect(onRotate).toHaveBeenCalledTimes(1);
    expect(onRotate.mock.calls[0][0]).toBeCloseTo(0.6 + 40 * 0.01, 6);
    fireEvent.pointerMove(surf, {clientX: 160, clientY: 110, pointerId: 1});
    fireEvent.pointerUp(surf, {clientX: 160, clientY: 110, pointerId: 1});
    expect(onRotate).toHaveBeenCalledTimes(2);
    expect(onRotate.mock.calls[1][0]).toBeCloseTo(0.6 + 60 * 0.01, 6);
    expect(onRotate.mock.calls[1][1]).toBeCloseTo(0.4 + 10 * 0.01, 6);
    expect(onRotateEnd).toHaveBeenCalledTimes(1);
    raf.mockRestore();
    caf.mockRestore();
  });
  it('chạm không kéo: không xoay, không báo kết thúc xoay', () => {
    const onRotate = vi.fn();
    const onRotateEnd = vi.fn();
    render(
      <InlineShape stroke={stroke()} boardScale={1} picked onChange={vi.fn()} onDelete={vi.fn()} onOpenFull={vi.fn()} onMoveStart={vi.fn()} onMove={vi.fn()} onMoveEnd={vi.fn()} onInteractStart={vi.fn()}
        onRotate={onRotate} onRotateEnd={onRotateEnd} rotation={{yaw: 0.6, pitch: 0.4}} />,
    );
    const surf = screen.getByTestId('geo-rotate-surface');
    fireEvent.pointerDown(surf, {clientX: 100, clientY: 100, pointerId: 1});
    fireEvent.pointerUp(surf, {clientX: 101, clientY: 100, pointerId: 1});
    expect(onRotate).not.toHaveBeenCalled();
    expect(onRotateEnd).not.toHaveBeenCalled();
  });
});
