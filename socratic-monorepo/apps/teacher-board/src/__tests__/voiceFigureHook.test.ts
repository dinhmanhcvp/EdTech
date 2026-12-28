import {act, renderHook} from '@testing-library/react';
import {useState} from 'react';
import {describe, expect, it, vi} from 'vitest';
import {useVoiceFigure, type VoiceFigureDeps} from '../hooks/useVoiceFigure';
import {layoutGeo} from '../utils/geoTools';
import type {Stroke} from '../utils/lassoGeometry';

const setup = (first: Stroke[], solid: VoiceFigureDeps['solid'] = null) => {
  const closeModel = vi.fn();
  const {result} = renderHook(() => {
    const [strokes, setStrokes] = useState(first);
    const [open, setOpen] = useState(solid);
    let n = strokes.length;
    const fig = useVoiceFigure({
      strokes,
      setStrokes,
      saveToUndo: () => undefined,
      boardUndo: () => undefined,
      insert: (scene, source, at, replace) => {
        const L0 = layoutGeo(scene, scene.parts.length - 1, at);
        const origin = {x: 2 * at.x - L0.ax, y: 2 * at.y - L0.ay}; // `at` = góc trên trái của khung
        const L = layoutGeo(scene, scene.parts.length - 1, origin);
        const id = `g${++n}`;
        setStrokes((p) => [...p.filter((s) => s.id !== replace), {id, points: [{x: L.ax, y: L.ay}], color: '#000', width: 3, typeset: {latex: '', text: scene.title, size: 20, w: L.w, h: L.h}, shape: {kind: 'solid', title: scene.title, sketch: L.sketch, geo: {scene, upTo: scene.parts.length - 1, origin, source}}} as Stroke]);
        return id;
      },
      apply: (id, scene) => setStrokes((p) => p.map((s) => (s.id === id ? {...s, shape: {...s.shape!, geo: {...s.shape!.geo!, scene}}} : s))),
      spin: () => undefined,
      panelId: null,
      openPanel: () => undefined,
      ctl: null,
      solid: open,
      closeModel: () => {
        closeModel();
        setOpen(null);
      },
      area: () => ({x0: 10, y0: 60, x1: 1190, y1: 640}),
    });
    return {fig, strokes};
  });
  const say = (t: string) =>
    act(() => {
      const h = result.current.fig.hear(t);
      if (h) result.current.fig.draw(h, t);
    });
  act(() => result.current.fig.start());
  return {result, say, closeModel};
};

describe('nói với hình đang có trên bảng', () => {
  it('khối 3D đang mở dưới dạng mô hình: lệnh vẽ đầu tiên biến nó thành hình trên bảng', () => {
    const {result, say, closeModel} = setup([], {solid: 'cube'});
    say("nối A với C'");
    expect(closeModel).toHaveBeenCalled();
    expect(result.current.strokes).toHaveLength(1);
    say("nối A với C' M là trung điểm AA'");
    expect(result.current.strokes).toHaveLength(1);
    expect(result.current.strokes[0].shape!.geo!.scene.pts.M).toBeTruthy();
  });

  it('tam giác vẽ tay: thay bằng hình dựng rồi vẽ thêm vào đúng chỗ', () => {
    const tri = {id: 't', points: [{x: 300, y: 200}], color: '#000', width: 3, typeset: {latex: '', text: 'Tam giác', size: 20, w: 200, h: 180}, shape: {kind: 'plane', title: 'Tam giác', plane: {verts: [{x: 60, y: 10}, {x: 10, y: 160}, {x: 190, y: 160}], euler: false}}} as Stroke;
    const {result, say} = setup([tri]);
    say('kẻ đường cao AH');
    expect(result.current.strokes).toHaveLength(1);
    const {A, B, C, H} = result.current.strokes[0].shape!.geo!.scene.pts;
    expect(H).toBeTruthy();
    // giữ dáng người vẽ: A ở trên, B bên trái, C bên phải
    expect(A[1]).toBeGreaterThan(B[1]);
    expect(C[0]).toBeGreaterThan(B[0]);
    expect((A[0] - B[0]) / (C[0] - B[0])).toBeCloseTo(50 / 180, 2);
  });

  it('lời hóa ra không phải hình học: hình cũ trở lại như trước khi nói', () => {
    const {result, say} = setup([], {solid: 'cube'});
    say("nối A với C'");
    act(() => result.current.fig.commit());
    const was = JSON.stringify(result.current.strokes[0].shape!.geo!.scene);
    say("M là trung điểm AA'");
    act(() => result.current.fig.drop());
    expect(JSON.stringify(result.current.strokes[0].shape!.geo!.scene)).toBe(was);
  });

  it('hình thứ hai không đè lên hình thứ nhất', () => {
    const {result, say} = setup([]);
    say('cho hình lập phương');
    act(() => result.current.fig.commit());
    say('cho tam giác MNP');
    const [a, b] = result.current.strokes.map((s) => ({x: s.points[0].x, y: s.points[0].y, w: s.typeset!.w!, h: s.typeset!.h!}));
    const over = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    expect(over).toBeLessThan(1);
  });
});
