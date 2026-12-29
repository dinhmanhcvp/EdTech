/**
 * GIỌNG NÓI ↔ HÌNH VẼ TRÊN BẢNG: chọn hình đang nói tới, vẽ kết quả của `geoSpeech` lên chính hình đó, xoay / dời / phóng to / hoàn tác theo lời.
 * Nhịp nghe (chờ dứt chữ, im bao lâu thì thôi) ở utils/voice/voiceBuild.ts.
 */
import {useRef} from 'react';
import type {GeoController} from '../components/canvas/GeometryProblemPanel';
import {canUnfold} from '../utils/netUnfold';
import {buildScene, type GeoScene} from '../utils/geometryProblem';
import {layoutGeo, planeTextWithCoords, problemTextForSolid} from '../utils/geoTools';
import type {ShapeMeta, Stroke} from '../utils/lassoGeometry';
import {placeClear} from '../utils/recentBlock';
import {strokeBoxes} from '../utils/boardImage';
import type {GeoAct} from '../utils/voice/geoOrder';
import {geoSpeech, MORE, type GeoHeard} from '../utils/voice/geoSpeech';

export interface VoiceFigureDeps {
  strokes: Stroke[];
  setStrokes: (f: (prev: Stroke[]) => Stroke[]) => void;
  saveToUndo: () => void;
  /** hoàn tác của cả bảng, dùng khi hình không còn bước nào của riêng nó */
  boardUndo: () => void;
  insert: (scene: GeoScene, source: string, at: {x: number; y: number}, replace?: string) => string;
  apply: (id: string, scene: GeoScene) => void;
  /** đang xoay hình này: khung chỉ nới ra, không giật theo từng bước */
  spin: (id: string | null) => void;
  panelId: string | null;
  openPanel: (id: string | null) => void;
  ctl: GeoController | null;
  /** khối 3D đang mở dưới dạng mô hình trực quan */
  solid: {solid: string; dims?: Record<string, number>} | null;
  closeModel: () => void;
  /** phần bảng đang nhìn thấy */
  area: () => {x0: number; y0: number; x1: number; y1: number};
}

/** góc nhìn gần giống hình SGK nhất: xoay bằng lời bắt đầu từ đúng hình đang thấy */
const SGK_VIEW = {yaw: -0.36, pitch: 0.38};
const sceneOf = (text: string | null) => (text ? buildScene(text).scene : null);
const solidScene = (kind: string, dims?: Record<string, number | undefined>) => sceneOf(problemTextForSolid(kind, dims as {a?: number}));
/** hình vẽ tay chưa phải hình dựng → cảnh dựng được, để vẽ thêm bằng lời */
const shapeScene = (sh: ShapeMeta): GeoScene | null =>
  sh.solid ? solidScene(sh.solid.kind, sh.solid.dims) : sh.plane ? sceneOf(planeTextWithCoords(sh.plane.verts.length === 3 ? 'triangle_scalene' : sh.plane.verts.length === 4 ? 'quadrilateral' : '', sh.plane.verts.map((v): [number, number] => [v.x, -v.y]))) : null;

export type VoiceFigure = ReturnType<typeof make>;

function make(d: {current: VoiceFigureDeps}) {
  /** hình đang nói tới; `raw`: hình chưa phải hình dựng, lần vẽ đầu sẽ thay nó */
  let id: string | null = null;
  let raw: {scene: GeoScene; replace?: string; at?: {x: number; y: number}} | null = null;
  let base: GeoScene | null = null;
  /** cảnh đã vẽ theo lời đang nghe và cảnh ngay trước đó (bảng cập nhật chậm một nhịp) */
  let drawn: GeoScene | null = null;
  let before: GeoScene | null = null;
  /** hình mới sinh ra trong lời đang nghe: lời đổi thì sửa hoặc gỡ đúng hình này */
  let freshId: string | null = null;
  let last: {act: GeoAct; say?: string} | null = null;
  /** hình vừa xóa bằng lời */
  let gone: GeoScene | null = null;
  let endTween: (() => void) | null = null;

  const strokeOf = (k: string | null) => (k ? d.current.strokes.find((s) => s.id === k && s.shape?.geo) : undefined);
  const pick = () => {
    const {strokes, panelId, solid} = d.current;
    id = null;
    raw = null;
    if (solid) {
      const scene = solidScene(solid.solid, solid.dims);
      if (scene) return void (raw = {scene});
    }
    const q = strokeOf(panelId) ?? [...strokes].reverse().find((s) => s.shape && s.typeset);
    if (q?.shape?.geo) id = q.id;
    else if (q?.shape) {
      const scene = shapeScene(q.shape);
      if (scene) raw = {scene, replace: q.id, at: q.points[0]};
    }
  };
  const sceneNow = () => {
    endTween?.();
    // hình đang vẽ dở theo lời này không phải hình có sẵn
    if (!freshId && !strokeOf(id) && !raw) pick();
    return (base ??= strokeOf(id)?.shape?.geo?.scene ?? raw?.scene ?? null);
  };
  const put = (scene: GeoScene, source: string, r?: typeof raw) => {
    const {strokes, area, insert, closeModel} = d.current;
    const L = layoutGeo(scene, scene.parts.length - 1, {x: 0, y: 0});
    const at = r?.at ?? placeClear({x: 450 + L.ax, y: 170 + L.ay}, L.w, L.h, 1, strokeBoxes(strokes), area(), 1, 16);
    closeModel();
    return insert(scene, source, at, r?.replace);
  };
  /** đổi thẳng hình trên bảng (dời, phóng to): giữ tâm khung */
  const reshape = (k: string, f: (g: NonNullable<ShapeMeta['geo']>) => {scene: GeoScene; dx: number; dy: number}) => {
    d.current.saveToUndo();
    d.current.setStrokes((prev) =>
      prev.map((q) => {
        if (q.id !== k || !q.shape?.geo) return q;
        const g = q.shape.geo;
        const {scene, dx, dy} = f(g);
        const [cx, cy] = [q.points[0].x + (q.typeset!.w ?? 0) / 2 + dx, q.points[0].y + (q.typeset!.h ?? 0) / 2 + dy];
        const L = layoutGeo(scene, g.upTo, g.origin);
        const a = d.current.area();
        const x = Math.max(a.x0, Math.min(Math.max(a.x0, a.x1 - L.w), cx - L.w / 2));
        const y = Math.max(a.y0, Math.min(Math.max(a.y0, a.y1 - L.h), cy - L.h / 2));
        const origin = {x: g.origin.x + x - L.ax, y: g.origin.y + y - L.ay};
        return {...q, points: [{x, y}], typeset: {...q.typeset!, w: L.w, h: L.h}, shape: {...q.shape, sketch: L.sketch, geo: {...g, scene, origin}}};
      }),
    );
  };
  const turn = (k: string, to: {yaw: number; pitch: number}) => {
    const from = strokeOf(k)!.shape!.geo!.scene.rot ?? SGK_VIEW;
    const at = (u: number) => {
      const rot = {yaw: from.yaw + (to.yaw - from.yaw) * u, pitch: from.pitch + (to.pitch - from.pitch) * u};
      const {ctl, apply} = d.current;
      const sc = strokeOf(k)?.shape?.geo?.scene;
      if (ctl?.figureId === k) ctl.setRot(rot.yaw, rot.pitch);
      else if (sc) apply(k, {...sc, rot});
    };
    d.current.spin(k);
    const t0 = performance.now();
    let raf = 0;
    const stop = () => {
      cancelAnimationFrame(raf);
      endTween = null;
      at(1);
      d.current.spin(null);
    };
    endTween = stop;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return stop();
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / 500);
      if (u >= 1) return stop();
      at(u * u * (3 - 2 * u));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  return {
    start() {
      endTween?.();
      raw = base = drawn = before = null;
      id = freshId = null;
      last = null;
      pick();
    },
    /** hình đang nói tới, kể cả phần vừa vẽ theo lời; null khi bảng chưa có hình */
    scene: (): GeoScene | null => drawn ?? sceneNow(),
    /** `ahead`: đọc trên hình vừa vẽ theo lời đang nghe, chưa chốt */
    hear(text: string, ahead = false): GeoHeard | null {
      const sc = (ahead && drawn) || sceneNow();
      // hình duy nhất vừa bị xóa bằng lời: "hoàn tác" là lấy lại
      if (!sc && gone && /^(?:hoàn tác|quay lại|lấy lại(?: hình)?|trả lại)(?: đi| nhé)?$/iu.test(text.trim())) return {scene: gone, fresh: false, done: [], missed: [], tells: [], act: {do: 'undo'}, actSay: 'Hoàn tác', words: text.trim().split(/\s+/).length};
      // "nữa", "tiếp đi" ngay sau khi xoay, dời, phóng to
      if (sc && last && MORE.test(text.trim())) return {scene: sc, fresh: false, done: [], missed: [], tells: [], act: last.act, actSay: last.say, words: text.trim().split(/\s+/).length};
      // "vẽ thêm hình chữ nhật MNPQ" không dùng điểm nào của hình cũ: là hình khác
      const more = sc && /^(.*(?:vẽ|dựng)) thêm ((?:một |1 )?(?:hình|tam giác|tứ giác|tứ diện|khối) [^.]*?)((?:[A-Z]\.)?[A-Z]{3,}.*)$/iu.exec(text);
      return geoSpeech(more && !(/^[A-Z.]+/.exec(more[3])?.[0].match(/[A-Z]/g) ?? ['']).some((n) => !n || sc!.pts[n]) ? `${more[1]} ${more[2]}${more[3]}` : text, sc);
    },
    /** vẽ cảnh của lời đang nghe; gọi lại với cảnh mới thì sửa chính nét vừa vẽ */
    draw(h: GeoHeard, source: string) {
      endTween?.();
      if (!h.fresh && !drawn && (h.scene === base || h.scene === gone)) return;
      if (drawn && JSON.stringify(drawn) === JSON.stringify(h.scene)) return;
      const cur = d.current;
      if (freshId && !h.fresh) {
        const gone = freshId;
        freshId = null;
        cur.setStrokes((prev) => prev.filter((s) => s.id !== gone));
      }
      before = drawn ?? base;
      drawn = h.scene;
      const k = h.fresh ? freshId : id;
      if (k && strokeOf(k)) {
        if (!h.fresh) cur.saveToUndo();
        cur.apply(k, h.scene);
        // sửa "tam giác cân" thành "tam giác đều" thì tên hình đổi theo
        if (h.fresh || h.scene.title !== before?.title) cur.setStrokes((prev) => prev.map((q) => (q.id === k && q.shape?.geo ? {...q, typeset: {...q.typeset!, text: h.scene.title}, shape: {...q.shape, title: h.scene.title, geo: {...q.shape.geo, source: h.fresh ? source : h.scene.title}}} : q)));
        cur.openPanel(k);
      } else if (h.fresh) freshId = put(h.scene, source);
      else {
        id = put(h.scene, raw?.scene.title ?? h.scene.title, raw);
        raw = null;
      }
    },
    /** lời nghe tiếp hóa ra không phải hình học: trả bảng về như trước khi nói */
    drop() {
      const cur = d.current;
      if (freshId) {
        const gone = freshId;
        cur.setStrokes((prev) => prev.filter((s) => s.id !== gone));
        cur.openPanel(null);
      } else if (drawn && id && base) cur.apply(id, base);
      freshId = null;
      drawn = before = base = null;
    },
    /** phần lời đã làm xong: hình đang có trên bảng thành gốc cho lời sau */
    commit() {
      id = freshId ?? id;
      freshId = null;
      drawn = before = base = null;
    },
    /** thầy cô vừa tự kéo, tự vẽ thêm vào hình trong lúc nói */
    moved: () => {
      const now = strokeOf(freshId ?? id)?.shape?.geo?.scene;
      return !!drawn && !!now && !endTween && now !== drawn && now !== before;
    },
    /** trả câu báo khi không làm được */
    act(a: GeoAct, say?: string): string | null {
      const cur = d.current;
      if (a.do === 'undo' || a.do === 'redo') {
        const own = cur.ctl?.figureId === (freshId ?? id) ? cur.ctl : null;
        if (a.do === 'redo') own?.redo();
        else if (own?.canUndo) own.undo();
        else cur.boardUndo();
        return null;
      }
      last = {act: a, say};
      const run = () => {
        const k = freshId ?? id;
        const g = strokeOf(k)?.shape?.geo;
        if (!k || !g) return 'Trên bảng chưa có hình nào.';
        const {ctl, apply, saveToUndo, setStrokes, openPanel} = d.current;
        const own = ctl?.figureId === k ? ctl : null;
        if (a.do === 'remove') {
          saveToUndo();
          gone = g.scene;
          setStrokes((prev) => prev.filter((s) => s.id !== k));
          openPanel(null);
          id = null;
        } else if (a.do === 'view') apply(k, {...g.scene, rot: undefined, roll: undefined});
        else if (a.do === 'net') {
          if (!canUnfold(g.scene)) return 'Hình này không khai triển được.';
          if (own) own.setNet(a.on ? 1 : 0);
          else apply(k, {...g.scene, net: a.on ? 1 : undefined});
        } else if (a.do === 'turn') {
          if (g.scene.dim !== 3) return 'Hình phẳng thì không xoay góc nhìn được.';
          const r = 'set' in a && a.set ? {yaw: 0, pitch: 0} : (g.scene.rot ?? SGK_VIEW);
          turn(k, {yaw: r.yaw + a.yaw, pitch: Math.max(-1.55, Math.min(1.55, r.pitch + a.pitch))});
        } else if (a.do === 'move') reshape(k, (s) => ({scene: s.scene, dx: a.dx, dy: a.dy}));
        else if (a.do === 'zoom') reshape(k, (s) => ({scene: {...s.scene, view: {...s.scene.view, k: Math.max(8, Math.min(600, (s.scene.view.k || 1) * a.k))}}, dx: 0, dy: 0}));
        return null;
      };
      // khối đang mở dưới dạng mô hình: đưa thành hình trên bảng rồi mới xoay, dời
      if (!strokeOf(freshId ?? id) && raw) {
        id = put(raw.scene, raw.scene.title, raw);
        raw = null;
      }
      if (strokeOf(freshId ?? id)) return run();
      setTimeout(run, 80); // hình vừa đặt, bảng chưa kịp vẽ lại
      return null;
    },
  };
}

export function useVoiceFigure(deps: VoiceFigureDeps): VoiceFigure {
  const d = useRef(deps);
  d.current = deps;
  const api = useRef<VoiceFigure | null>(null);
  return (api.current ??= make(d));
}
