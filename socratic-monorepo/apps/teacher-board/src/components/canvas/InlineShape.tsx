'use client';

import {inferCons, solveDragNatural, type Cons, type P2 as P2g} from '../../utils/geoConstraints';
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {chromeShiftFor} from '../../utils/boardChrome';
import type {ShapeMeta, Stroke} from '../../utils/lassoGeometry';
import {VERTEX_LABELS, planeStats, solidWire, triangleCenters, type P2} from '../../utils/inlineShape';
import type {SolidKind} from '../../utils/localRouter';
import {DEFAULT_ORBIT} from '../../utils/geometryProblem';
import {LABEL_R, clampLabelOffset, defaultLabelOffset} from '../../utils/geoLabels';
import {BUNDLES, KIND_COLOR, KIND_LABEL, addConstructs, arcPath, distToPolygon, evalConstructs, hasConstruct, nearestSide, polygonBundles, toggleConstruct, type ConstructKind, type PlaneConstruct} from '../../utils/planeConstruct';
import {spanPath} from '../../utils/geoMarks';
import {measureAngle, measureDistance} from '../../utils/geoTools';
import {figureOf, figureSections, markOf} from '../../utils/figureMark';
import {useLiveModel} from '../../utils/liveModel';

interface Props {
  stroke: Stroke;
  boardScale: number;
  picked: boolean;
  onChange: (shape: ShapeMeta) => void;
  onDelete: () => void;
  onOpenFull: () => void;
  onMoveStart: (e: React.PointerEvent<HTMLElement>) => void;
  onMove: (e: React.PointerEvent<HTMLElement>) => void;
  onMoveEnd: () => void;
  onInteractStart: () => void;
  /** hình dựng từ đề: đang chọn điểm ('point') hoặc cạnh ('edge') bằng chạm */
  pickMode?: 'point' | 'edge' | 'place' | null;
  onPlace?: (dx: number, dy: number, anchor: string) => void;
  pickedNames?: string[];
  onPickPoint?: (name: string) => void;
  onPickEdge?: (a: string, b: string, t: number) => void;
  onOpenTools?: () => void;
  /** hình khối đang chọn: kéo ngón tay trên hình để xoay 3D (yaw/pitch tuyệt đối) */
  onRotate?: (yaw: number, pitch: number) => void;
  /** nhả tay sau khi kéo xoay: bảng thu khung về vừa hình (trong lúc kéo khung chỉ nới ra để không giật) */
  onRotateEnd?: () => void;
  rotation?: {yaw: number; pitch: number} | null;
  /** nút a, b, c… của hình dựng từ đề: bật/tắt từng phần ngay trên bảng */
  partChips?: {index: number; label: string; text: string; shown: boolean}[];
  /** `single` = bật/tắt riêng phần đó (giữ Shift); mặc định: vẽ hình tới phần đó */
  onTogglePart?: (index: number, single?: boolean) => void;
  /** mở gợi ý Socratic (câu hỏi dẫn, đường phụ cần kẻ) của hình dựng từ đề */
  onCoach?: () => void;
  /** chữ tên đỉnh kéo được (trong bán kính nhỏ quanh đỉnh): độ lệch đã lưu và hàm lưu (null = về chỗ mặc định) */
  labelOff?: Record<string, {x: number; y: number}>;
  onMoveLabel?: (name: string, off: {x: number; y: number} | null) => void;
  /** điểm kéo trượt được trên cạnh (hình động): tên điểm và hai đầu cạnh */
  dragPoints?: {name: string; a: string; b: string}[];
  onDragPoint?: (name: string, t: number, done: boolean) => void;
  /** đỉnh kéo TỰ DO (hình phẳng, giữ tính chất): dx, dy = độ dời con trỏ so với lúc bắt đầu kéo (px cục bộ) */
  freePts?: string[];
  onDragFree?: (name: string, dx: number, dy: number, done: boolean, start: boolean) => void;
  /** chế độ Trực quan hình học + bút: nét bút đi XUYÊN tay cầm điểm để vẽ thêm lên hình (đường cao, trung tuyến…); kéo đỉnh bằng dụng cụ Chọn */
  penThrough?: boolean;
}

const fmt = (v: number) => v.toFixed(1).replace('.', ',');
const midOf = (a: P2, b: P2): P2 => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});

/** Hình học vẽ thẳng lên bảng: không khung, không nền; chỉ có nét hình, nhãn đỉnh và tay cầm nhỏ. */
const planePts = (vs: {x: number; y: number}[]): Record<string, P2g> => Object.fromEntries(vs.map((v, i) => [`v${i}`, [v.x, v.y] as P2g]));
const ringEdges = (n: number): [string, string][] => Array.from({length: n}, (_, i) => [`v${i}`, `v${(i + 1) % n}`]);

export const InlineShape: React.FC<Props> = ({stroke, boardScale, picked, onChange, onDelete, onOpenFull, onMoveStart, onMove, onMoveEnd, onInteractStart, pickMode, pickedNames, onPickPoint, onPickEdge, onPlace, onOpenTools, onRotate, onRotateEnd, rotation, partChips, onTogglePart, onCoach, labelOff, onMoveLabel, dragPoints, onDragPoint, freePts, onDragFree, penThrough}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const s = stroke.shape!;
  const t = stroke.typeset!;
  const w = t.w;
  const h = t.h;
  const ink = stroke.color;
  const ptDrag = useRef<{name: string; a: number; b: number; t: number} | null>(null);
  const freeDrag = useRef<{name: string; x: number; y: number; dx: number; dy: number} | null>(null);
  const labelDrag = useRef<{name: string; sx: number; sy: number; base: {x: number; y: number}} | null>(null);
  const [labelLive, setLabelLive] = useState<{name: string; off: {x: number; y: number}} | null>(null);
  const labelLiveRef = useRef<{name: string; off: {x: number; y: number}} | null>(null);
  const rotDrag = useRef<{sx: number; sy: number; yaw: number; pitch: number; started: boolean} | null>(null);
  const rotNext = useRef<{yaw: number; pitch: number} | null>(null);
  const rotRaf = useRef<number | null>(null);
  const onRotateRef = useRef(onRotate);
  onRotateRef.current = onRotate;
  const flushRot = () => {
    rotRaf.current = null;
    const r = rotNext.current;
    rotNext.current = null;
    if (r) onRotateRef.current?.(r.yaw, r.pitch);
  };
  // nhả tay: áp ngay góc cuối cùng (không để khung hình chờ làm lệch góc dừng)
  const endRot = () => {
    const was = rotDrag.current?.started;
    rotDrag.current = null;
    if (rotRaf.current !== null) cancelAnimationFrame(rotRaf.current);
    flushRot();
    if (was) onRotateEnd?.();
  };
  useEffect(() => () => {
    if (rotRaf.current !== null) cancelAnimationFrame(rotRaf.current);
  }, []);
  const drag = useRef<{kind: 'vertex' | 'rotate'; i: number; sx: number; sy: number; ox: number; oy: number; started: boolean; cons?: Cons[]} | null>(null);

  const wire = useMemo(
    () => (s.kind === 'solid' && s.solid && !s.sketch ? solidWire(s.solid.kind as SolidKind, s.solid.dims, s.solid.yaw, s.solid.pitch, w, h) : null),
    [s.kind, s.solid, s.sketch, w, h],
  );
  const sk = s.sketch;
  const verts = s.plane?.verts ?? [];
  const stats = useMemo(() => (s.kind === 'plane' ? planeStats(verts) : null), [s.kind, verts]);
  const centers = s.plane?.euler && verts.length === 3 ? triangleCenters(verts) : null;
  // dựng hình động: lưu theo loại + chỉ số đỉnh/cạnh nên tự cập nhật khi kéo đỉnh
  const constructs = s.plane?.constructs;
  const drawn = useMemo(() => (s.kind === 'plane' ? evalConstructs(verts, constructs) : null), [s.kind, verts, constructs]);
  const [build, setBuild] = useState(false);
  // làm nổi một phần của hình theo tên (AI trả lời, giọng nói); chỉ lưu tên nên kéo hay xoay hình thì phần nổi chạy theo
  const [marked, setMarked] = useState<string | null>(null);
  const figure = useMemo(() => figureOf(s, w, h), [s, w, h]);
  const glow = useMemo(() => (marked && figure ? markOf(figure, marked) : null), [marked, figure]);
  useLiveModel(() => ({
    id: stroke.id,
    board: true,
    find: (name) => {
      if (!figure) return null;
      const big = /thiết diện.*lớn nhất/i.test(name) ? figureSections(figure, 1)[0] : undefined;
      const m = markOf(figure, big?.id ?? name);
      return m && (big ? {...m, say: `${m.say} Diện tích lớn nhất trong các thiết diện đi qua các đỉnh.`} : m);
    },
    mark: setMarked,
  }));
  const [menu, setMenu] = useState<{kind: 'v' | 's'; i: number} | null>(null);
  // kéo từ cạnh này sang cạnh khác (chế độ dựng hình) = cắt hình; cutLine là đường đang kéo
  const cutDrag = useRef<{i: number; t: number; sx: number; sy: number; moved: boolean; last: P2 | null} | null>(null);
  const finishCut = (at: P2 | null) => {
    const c = cutDrag.current;
    cutDrag.current = null;
    setCutLine(null);
    if (!c?.moved || !at) return;
    const end = nearestSide(verts, at, 24, c.i);
    if (!end) return;
    setMenu(null);
    applyConstructs(toggleConstruct(constructs, {k: 'cut', i: c.i, j: end.i, ta: Math.round(c.t * 100) / 100, tb: Math.round(Math.max(0.05, Math.min(0.95, end.t)) * 100) / 100}));
  };
  const [cutLine, setCutLine] = useState<{a: P2; b: P2} | null>(null);
  const toLocal = (e: React.PointerEvent<Element>): P2 => {
    const r = svgRef.current?.getBoundingClientRect();
    return {x: (e.clientX - (r?.left ?? 0)) / boardScale, y: (e.clientY - (r?.top ?? 0)) / boardScale};
  };
  useEffect(() => {
    if (!build) setMenu(null);
  }, [build]);
  const applyConstructs = (next: PlaneConstruct[]) => {
    if (!s.plane) return;
    onInteractStart();
    onChange({...s, plane: {...s.plane, constructs: next}});
  };
  const polyCx = verts.length ? verts.reduce((a, b) => a + b.x, 0) / verts.length : 0;
  const polyCy = verts.length ? verts.reduce((a, b) => a + b.y, 0) / verts.length : 0;

  const down = (kind: 'vertex' | 'rotate', i: number, e: React.PointerEvent<Element>) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const o = kind === 'vertex' ? (sk ? sk.verts[i] : verts[i]) : {x: s.solid?.yaw ?? 0, y: s.solid?.pitch ?? 0};
    // hình phẳng vẽ tay: ghi lại tính chất đang có (vuông góc, bằng nhau, song song) để kéo đỉnh mà giữ nguyên chúng
    const cons = kind === 'vertex' && !sk && s.plane && verts.length >= 3 ? inferCons(planePts(verts), ringEdges(verts.length), 0.02) : undefined;
    drag.current = {kind, i, sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, started: false, cons};
  };
  const move = (e: React.PointerEvent<Element>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.started) {
      if (Math.hypot(dx, dy) < 2) return;
      d.started = true;
      onInteractStart();
    }
    if (d.kind === 'vertex' && sk) {
      const nv = sk.verts.map((p, k) => (k === d.i ? {x: d.ox + dx / boardScale, y: d.oy + dy / boardScale} : p));
      onChange({...s, sketch: {...sk, verts: nv}});
    } else if (d.kind === 'vertex' && s.plane) {
      const target = {x: d.ox + dx / boardScale, y: d.oy + dy / boardScale};
      let nv = verts.map((p, k) => (k === d.i ? target : p));
      if (d.cons && d.cons.length > 0) {
        // giữ tính chất: các đỉnh còn lại tự điều chỉnh; không giữ được (hình lật/suy biến) thì đứng yên
        const solved = solveDragNatural(planePts(verts), d.cons, `v${d.i}`, [target.x, target.y], verts.map((_, k) => `v${k}`));
        if (!solved) return;
        nv = verts.map((_, k) => ({x: solved[`v${k}`][0], y: solved[`v${k}`][1]}));
      }
      onChange({...s, plane: {...s.plane, verts: nv}});
    } else if (d.kind === 'rotate' && s.solid) {
      const pitch = Math.max(-1.45, Math.min(1.45, d.oy + dy * 0.012));
      onChange({...s, solid: {...s.solid, yaw: d.ox + dx * 0.012, pitch}});
    }
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    // chạm nhẹ (không kéo) vào đỉnh khi đang ở chế độ dựng hình → hiện các phép dựng từ đỉnh đó
    if (d && !d.started && d.kind === 'vertex' && build && s.kind === 'plane') setMenu({kind: 'v', i: d.i});
  };

  // thanh tiêu đề (kéo, tên hình, dụng cụ, xóa) nằm trên hình: hình sát mép trên bảng thì thanh nổi (trang / thu phóng…) che mất → dời sang bên
  const headRef = useRef<HTMLDivElement>(null);
  const [head, setHead] = useState({dx: 0, dy: 0});
  useLayoutEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const m = chromeShiftFor(el, head, 'x');
    if (Math.abs(m.dx - head.dx) > 0.5 || Math.abs(m.dy - head.dy) > 0.5) setHead(m);
  });

  const sw = Math.max(2.2, stroke.width || 3);
  return (
    <div
      data-testid="inline-shape"
      data-kind={s.kind}
      data-title={s.title}
      className="absolute"
      style={{left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none'}}
    >
      {/* tọa độ bảng × tỉ lệ (dọc = ngang): bảng dài thêm xuống thì chiều cao không còn là 675, đặt theo % chiều cao sẽ lệch hình khỏi chỗ nét vẽ */}
      <div className="absolute" style={{left: stroke.points[0].x * boardScale, top: stroke.points[0].y * boardScale, width: w * boardScale, height: h * boardScale}}>
        {picked && <div className="absolute -inset-1.5 rounded-md border-2 border-blue-500/80 pointer-events-none" />}
        {((partChips && partChips.length > 0 && onTogglePart) || onCoach) && (
          <div data-testid="geo-part-chips" className="absolute left-0 flex items-center gap-1.5" style={{top: '100%', marginTop: 8, pointerEvents: 'auto', whiteSpace: 'nowrap'}}>
            {partChips && partChips.length > 0 && onTogglePart && <span className="text-[11px] text-stone-500 select-none">Vẽ từng phần:</span>}
            {onCoach && (
              <button
                type="button"
                data-testid="geo-coach-open"
                title="Gợi ý Socratic: câu hỏi dẫn dắt, đường phụ cần kẻ"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onCoach}
                className="px-2.5 py-1 rounded-full text-[12px] font-semibold border border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100 cursor-pointer select-none"
              >
                💡 Gợi ý đường phụ
              </button>
            )}
            {(onTogglePart ? partChips ?? [] : []).map((c) => (
              <button
                key={c.index}
                type="button"
                data-testid={`geo-part-${c.index}`}
                aria-pressed={c.shown}
                title={`Vẽ hình tới phần ${c.label} (giữ Shift: bật/tắt riêng) ${c.text.slice(0, 80)}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => onTogglePart?.(c.index, e.shiftKey)}
                className={`min-w-[30px] px-2.5 py-1 rounded-full text-[12px] font-semibold border transition-all duration-150 cursor-pointer select-none ${
                  c.shown ? 'bg-blue-600 border-blue-600 text-white shadow-sm' : 'bg-white/60 border-dashed border-stone-400 text-stone-500 opacity-60 hover:opacity-100 hover:text-stone-800'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} width={w * boardScale} height={h * boardScale} style={{overflow: 'visible'}}>
          {s.kind === 'plane' && stats && (
            <g>
              <polygon points={verts.map((p) => `${p.x},${p.y}`).join(' ')} fill={ink} fillOpacity={0.06} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
              {verts.map((p, i) => {
                const n = verts.length;
                const q = verts[(i + 1) % n];
                const m = midOf(p, q);
                const cx = verts.reduce((a, b) => a + b.x, 0) / n;
                const cy = verts.reduce((a, b) => a + b.y, 0) / n;
                const ox = m.x - cx;
                const oy = m.y - cy;
                const L = Math.hypot(ox, oy) || 1;
                return (
                  <text key={`s${i}`} data-testid="side-label" x={m.x + (ox / L) * 14} y={m.y + (oy / L) * 14 + 4} fontSize={13} textAnchor="middle" fill="#0369A1" fontFamily="JetBrains Mono, monospace">
                    {fmt(stats.sides[i])}
                  </text>
                );
              })}
              {verts.map((p, i) => {
                const n = verts.length;
                const cx = verts.reduce((a, b) => a + b.x, 0) / n;
                const cy = verts.reduce((a, b) => a + b.y, 0) / n;
                const ox = p.x - cx;
                const oy = p.y - cy;
                const L = Math.hypot(ox, oy) || 1;
                return (
                  <g key={`v${i}`}>
                    <text x={p.x + (ox / L) * 18} y={p.y + (oy / L) * 18 + 5} fontSize={17} fontWeight={700} textAnchor="middle" fill={ink} fontFamily="'Times New Roman', serif" fontStyle="italic">
                      {VERTEX_LABELS[i]}
                    </text>
                    <text data-testid="angle-label" x={p.x - (ox / L) * 26} y={p.y - (oy / L) * 26 + 4} fontSize={11} textAnchor="middle" fill="#B45309" fontFamily="JetBrains Mono, monospace">
                      {Math.round(stats.angles[i])}°
                    </text>
                  </g>
                );
              })}
              {drawn && (
                <g data-testid="construct-draw" data-count={(constructs ?? []).length} style={{pointerEvents: 'none'}}>
                  {drawn.fills.map((f, k) => (
                    <polygon key={`cf${k}`} data-testid={f.dashed ? 'cut-ghost' : 'cut-fill'} points={f.pts.map((q) => `${q.x},${q.y}`).join(' ')} fill={f.dashed ? 'none' : f.color} fillOpacity={f.opacity} stroke={f.color} strokeWidth={f.dashed ? 1.4 : 0} strokeDasharray={f.dashed ? '6 5' : undefined} strokeLinejoin="round" />
                  ))}
                  {drawn.circles.map((c, k) => (
                    <circle key={`cc${k}`} data-testid="construct-circle" cx={c.c.x} cy={c.c.y} r={c.r} fill="none" stroke={c.color} strokeWidth={1.8} strokeDasharray={c.dashed ? '6 5' : undefined} />
                  ))}
                  {drawn.segs.map((g, k) => (
                    <line key={`cs${k}`} data-testid="construct-seg" x1={g.a.x} y1={g.a.y} x2={g.b.x} y2={g.b.y} stroke={g.color} strokeWidth={g.thin ? 1.2 : 2.2} strokeLinecap="round" strokeDasharray={g.dashed ? '6 5' : undefined} />
                  ))}
                  {drawn.arcs.flatMap((a, k) =>
                    Array.from({length: a.n}, (_, j) => <path key={`ca${k}-${j}`} d={arcPath(a.at, a.a1, a.a2, a.r + j * 4)} fill="none" stroke={a.color} strokeWidth={1.4} />),
                  )}
                  {drawn.rights.map((r, k) => (
                    <path
                      key={`cr${k}`}
                      d={`M ${r.at.x + r.u.x * r.size} ${r.at.y + r.u.y * r.size} L ${r.at.x + (r.u.x + r.v.x) * r.size} ${r.at.y + (r.u.y + r.v.y) * r.size} L ${r.at.x + r.v.x * r.size} ${r.at.y + r.v.y * r.size}`}
                      fill="none"
                      stroke={r.color}
                      strokeWidth={1.4}
                    />
                  ))}
                  {drawn.ticks.flatMap((tk, k) =>
                    Array.from({length: tk.n}, (_, j) => {
                      const off = (j - (tk.n - 1) / 2) * 4;
                      const cx = tk.at.x + tk.dir.x * off;
                      const cy = tk.at.y + tk.dir.y * off;
                      return <line key={`ct${k}-${j}`} x1={cx + tk.dir.y * 5} y1={cy - tk.dir.x * 5} x2={cx - tk.dir.y * 5} y2={cy + tk.dir.x * 5} stroke={tk.color} strokeWidth={1.6} strokeLinecap="round" />;
                    }),
                  )}
                  {drawn.points.map((p, k) => {
                    // nhãn điểm nằm TRÊN cạnh thì đặt phía trong (nhãn độ dài cạnh ở phía ngoài); điểm ở giữa hình thì đặt chếch lên phải
                    const ox = p.x - polyCx;
                    const oy = p.y - polyCy;
                    const L = Math.hypot(ox, oy);
                    const onEdge = distToPolygon(p, verts) < 3;
                    const dirx = L < 9 ? 0.75 : onEdge ? -ox / L : ox / L;
                    const diry = L < 9 ? -0.65 : onEdge ? -oy / L : oy / L;
                    return (
                      <g key={`cp${k}`} data-testid={p.minor ? undefined : 'construct-point'} data-label={p.label || undefined}>
                        <circle cx={p.x} cy={p.y} r={p.minor ? 2.2 : 3.8} fill={p.color} />
                        {p.label && (
                          <text x={p.x + dirx * 13} y={p.y + diry * 13 + 5} fontSize={15} fontWeight={700} textAnchor="middle" fill={p.color} fontFamily="'Times New Roman', serif" fontStyle="italic">
                            {p.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}
              {build && verts.map((p, i) => {
                const q = verts[(i + 1) % verts.length];
                const on = menu?.kind === 's' && menu.i === i;
                return (
                  <g key={`sd${i}`}>
                    {on && <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#2563EB" strokeWidth={sw + 3} strokeLinecap="round" opacity={0.35} />}
                    <line
                      data-testid="side-hit"
                      x1={p.x}
                      y1={p.y}
                      x2={q.x}
                      y2={q.y}
                      stroke="transparent"
                      strokeWidth={22}
                      style={{pointerEvents: 'auto', cursor: 'pointer', touchAction: 'none'}}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        try {
                          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                        } catch {}
                        const a = p;
                        const d = {x: q.x - a.x, y: q.y - a.y};
                        const at = toLocal(e);
                        const t = Math.max(0.05, Math.min(0.95, ((at.x - a.x) * d.x + (at.y - a.y) * d.y) / (d.x * d.x + d.y * d.y || 1)));
                        cutDrag.current = {i, t, sx: e.clientX, sy: e.clientY, moved: false, last: null};
                        setMenu({kind: 's', i});
                      }}
                      onPointerMove={(e) => {
                        const c = cutDrag.current;
                        if (!c) return;
                        if (!c.moved && Math.hypot(e.clientX - c.sx, e.clientY - c.sy) < 10) return;
                        c.moved = true;
                        const a = verts[c.i];
                        const b = verts[(c.i + 1) % verts.length];
                        c.last = toLocal(e);
                        setCutLine({a: {x: a.x + (b.x - a.x) * c.t, y: a.y + (b.y - a.y) * c.t}, b: c.last});
                      }}
                      onDragStart={(e) => e.preventDefault()}
                      onPointerUp={(e) => finishCut(toLocal(e))}
                      // trình duyệt có thể hủy con trỏ giữa chừng (nhận là kéo-thả): dùng điểm cuối đã biết
                      onPointerCancel={() => finishCut(cutDrag.current?.last ?? null)}
                    />
                  </g>
                );
              })}
              {cutLine && <line data-testid="cut-preview" x1={cutLine.a.x} y1={cutLine.a.y} x2={cutLine.b.x} y2={cutLine.b.y} stroke="#DC2626" strokeWidth={2.2} strokeDasharray="5 4" strokeLinecap="round" style={{pointerEvents: 'none'}} />}
              {build && menu?.kind === 'v' && verts[menu.i] && <circle cx={verts[menu.i].x} cy={verts[menu.i].y} r={17} fill="none" stroke="#2563EB" strokeWidth={2.4} opacity={0.6} />}
              {centers && (
                <g data-testid="euler-overlay">
                  <circle cx={centers.O.x} cy={centers.O.y} r={centers.R} fill="none" stroke="#7C3AED" strokeWidth={1.2} strokeDasharray="5 4" opacity={0.7} />
                  <line x1={centers.O.x} y1={centers.O.y} x2={centers.H.x} y2={centers.H.y} stroke="#DC2626" strokeWidth={1.8} />
                  {([['G', centers.G, '#16A34A'], ['O', centers.O, '#7C3AED'], ['H', centers.H, '#DC2626']] as [string, P2, string][]).map(([k, p, c]) => (
                    <g key={k}>
                      <circle cx={p.x} cy={p.y} r={4} fill={c} />
                      <text x={p.x + 7} y={p.y - 6} fontSize={13} fontWeight={700} fill={c}>{k}</text>
                    </g>
                  ))}
                </g>
              )}
              {verts.map((p, i) => (
                <circle
                  key={`h${i}`}
                  data-testid="shape-vertex-handle"
                  cx={p.x}
                  cy={p.y}
                  r={11}
                  fill={ink}
                  fillOpacity={0.12}
                  stroke={ink}
                  strokeWidth={1.4}
                  style={{pointerEvents: 'auto', cursor: 'grab', touchAction: 'none'}}
                  onPointerDown={(e) => down('vertex', i, e)}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={up}
                />
              ))}
            </g>
          )}
          {glow && (
            <g data-testid="figure-glow" data-name={glow.id} style={{pointerEvents: 'none'}} stroke="#D97757" strokeLinejoin="round" strokeLinecap="round">
              {glow.pts.length > 1 && <polyline points={[...glow.pts, ...(glow.open || glow.pts.length < 3 ? [] : [glow.pts[0]])].map((p) => `${p.x},${p.y}`).join(' ')} fill={glow.open || glow.pts.length < 3 ? 'none' : '#D97757'} fillOpacity={0.32} strokeWidth={5} />}
              {(glow.pts.length < 3 || glow.open) && glow.pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={7} fill="#D97757" />)}
            </g>
          )}
          {s.kind === 'solid' && sk && (
            <g data-testid="sketch-wire" data-fitted={sk.labels.length > 0 ? 'true' : 'false'} data-geo={sk.fixed ? 'true' : 'false'}>
              {onRotate && (
                <rect
                  data-testid="geo-rotate-surface"
                  x={-30}
                  y={-30}
                  width={w + 60}
                  height={h + 60}
                  fill="transparent"
                  style={{pointerEvents: 'auto', cursor: 'grab', touchAction: 'none'}}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                    const r0 = rotation ?? DEFAULT_ORBIT;
                    rotDrag.current = {sx: e.clientX, sy: e.clientY, yaw: r0.yaw, pitch: r0.pitch, started: false};
                  }}
                  onPointerMove={(e) => {
                    const d = rotDrag.current;
                    if (!d) return;
                    const dx = e.clientX - d.sx;
                    const dy = e.clientY - d.sy;
                    if (!d.started) {
                      if (Math.hypot(dx, dy) < 3) return;
                      d.started = true;
                      onInteractStart();
                    }
                    // bút/ngón tay trên bảng báo 120–240 lần/giây: gộp về một lần xoay mỗi khung hình (mỗi lần xoay là dựng lại cả hình)
                    rotNext.current = {yaw: d.yaw + dx * 0.01, pitch: Math.max(-1.5, Math.min(1.5, d.pitch + dy * 0.01))};
                    if (rotRaf.current === null) rotRaf.current = requestAnimationFrame(flushRot);
                  }}
                  onPointerUp={endRot}
                  onPointerCancel={endRot}
                />
              )}
              {(sk.faces ?? [])
                .filter((f) => f.visible)
                .map((f, i) => (
                  <polygon key={`face${i}`} data-testid="geo-face" points={f.poly.map((k) => `${sk.verts[k].x},${sk.verts[k].y}`).join(' ')} fill={f.color} fillOpacity={0.3} stroke="none" style={{pointerEvents: 'none'}} />
                ))}
              {(sk.polys ?? []).map((poly, i) => (
                <polygon key={`poly${i}`} data-testid="geo-section" points={poly.map((k) => `${sk.verts[k].x},${sk.verts[k].y}`).join(' ')} fill="#2563EB" fillOpacity={0.14} stroke="#2563EB" strokeWidth={1.5} strokeDasharray="4 3" />
              ))}
              {pickMode === null || pickMode === undefined
                ? (dragPoints ?? []).map((dp) => {
                    const ip = sk.names?.indexOf(dp.name) ?? -1;
                    const ia = sk.names?.indexOf(dp.a) ?? -1;
                    const ib = sk.names?.indexOf(dp.b) ?? -1;
                    if (!onDragPoint || ip < 0 || ia < 0 || ib < 0 || !sk.verts[ip] || !sk.verts[ia] || !sk.verts[ib]) return null;
                    const P0 = sk.verts[ip];
                    const tFromPointer = (e: React.PointerEvent<Element>) => {
                      const r = svgRef.current?.getBoundingClientRect();
                      if (!r) return null;
                      const px = (e.clientX - r.left) / boardScale;
                      const py = (e.clientY - r.top) / boardScale;
                      const A = sk.verts[ia];
                      const B = sk.verts[ib];
                      const dx = B.x - A.x;
                      const dy = B.y - A.y;
                      return ((px - A.x) * dx + (py - A.y) * dy) / (dx * dx + dy * dy || 1);
                    };
                    return (
                      <g key={`drag-${dp.name}`}>
                        <circle cx={P0.x} cy={P0.y} r={9} fill="#2563EB" fillOpacity={0.12} stroke="#2563EB" strokeWidth={1.2} strokeDasharray="2 2" style={{pointerEvents: 'none'}} />
                        <circle
                          data-testid="geo-drag-point"
                          data-name={dp.name}
                          cx={P0.x}
                          cy={P0.y}
                          r={15}
                          fill="transparent"
                          style={{pointerEvents: penThrough ? 'none' : 'auto', cursor: 'grab', touchAction: 'none'}}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                            onInteractStart();
                            ptDrag.current = {name: dp.name, a: ia, b: ib, t: tFromPointer(e) ?? 0.5};
                          }}
                          onPointerMove={(e) => {
                            const d = ptDrag.current;
                            if (!d) return;
                            const t = tFromPointer(e);
                            if (t === null) return;
                            d.t = t;
                            onDragPoint(d.name, t, false);
                          }}
                          onPointerUp={() => {
                            const d = ptDrag.current;
                            ptDrag.current = null;
                            if (d) onDragPoint(d.name, d.t, true);
                          }}
                          onPointerCancel={() => (ptDrag.current = null)}
                        />
                      </g>
                    );
                  })
                : null}
              {pickMode === null || pickMode === undefined
                ? (freePts ?? []).map((nm) => {
                    const ip = sk.names?.indexOf(nm) ?? -1;
                    if (!onDragFree || ip < 0 || !sk.verts[ip]) return null;
                    const P0 = sk.verts[ip];
                    // toạ độ MÀN HÌNH (không phải của khung hình): khung hình đổi cỡ và dời liên tục khi kéo, đo theo nó sẽ giật
                    const local = (e: React.PointerEvent<Element>) => ({x: e.clientX / boardScale, y: e.clientY / boardScale});
                    return (
                      <g key={`free-${nm}`}>
                        <circle cx={P0.x} cy={P0.y} r={9} fill="#16A34A" fillOpacity={0.12} stroke="#16A34A" strokeWidth={1.2} style={{pointerEvents: 'none'}} />
                        <circle
                          data-testid="geo-free-point"
                          data-name={nm}
                          cx={P0.x}
                          cy={P0.y}
                          r={15}
                          fill="transparent"
                          style={{pointerEvents: penThrough ? 'none' : 'auto', cursor: 'grab', touchAction: 'none'}}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                            onInteractStart();
                            const q = local(e);
                            if (!q) return;
                            freeDrag.current = {name: nm, x: q.x, y: q.y, dx: 0, dy: 0};
                            onDragFree(nm, 0, 0, false, true);
                          }}
                          onPointerMove={(e) => {
                            const d = freeDrag.current;
                            const q = local(e);
                            if (!d || !q) return;
                            d.dx = q.x - d.x;
                            d.dy = q.y - d.y;
                            onDragFree(d.name, d.dx, d.dy, false, false);
                          }}
                          onPointerUp={() => {
                            const d = freeDrag.current;
                            freeDrag.current = null;
                            if (d) onDragFree(d.name, d.dx, d.dy, true, false);
                          }}
                          onPointerCancel={() => (freeDrag.current = null)}
                        />
                      </g>
                    );
                  })
                : null}
              {(sk.curves ?? []).map((c, i) => (
                <path
                  key={`curve${i}`}
                  data-testid={c.own ? 'geo-solid-curve' : 'geo-circle'}
                  data-label={c.label}
                  data-hidden={c.dashed ? 'true' : undefined}
                  d={c.pts.map((p, k) => `${k === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke={c.own ? ink : '#7C3AED'}
                  strokeWidth={c.own ? (c.dashed ? sw * 0.7 : sw) : Math.max(1.8, sw * 0.8)}
                  strokeDasharray={c.dashed ? '7 6' : undefined}
                  opacity={c.dashed ? 0.8 : 1}
                  strokeLinejoin="round"
                />
              ))}
              {sk.edges.map((e, i) => (
                <line
                  key={i}
                  data-testid={e.hidden ? 'edge-hidden' : 'edge-visible'}
                  data-aux={e.aux ? 'true' : undefined}
                  x1={sk.verts[e.a].x}
                  y1={sk.verts[e.a].y}
                  x2={sk.verts[e.b].x}
                  y2={sk.verts[e.b].y}
                  stroke={e.tint ?? (e.aux ? '#2563EB' : ink)}
                  strokeWidth={e.tint ? sw * 1.35 : e.aux ? Math.max(1.8, sw * 0.8) : e.hidden ? sw * 0.7 : sw}
                  strokeDasharray={e.hidden ? '7 6' : undefined}
                  strokeLinecap="round"
                  opacity={e.hidden ? 0.8 : 1}
                />
              ))}
              {sk.decor && (
                // kí hiệu tự động của hình dựng từ đề: góc vuông, vạch đoạn bằng nhau, cung góc bằng nhau
                <g data-testid="geo-decor" stroke={ink} fill="none" strokeWidth={1.4} opacity={0.85} style={{pointerEvents: 'none'}}>
                  {sk.decor.rights.map((r, k) => (
                    <path
                      key={`dr${k}`}
                      data-testid="geo-right-angle"
                      d={`M ${r.at.x + r.u.x * r.size} ${r.at.y + r.u.y * r.size} L ${r.at.x + (r.u.x + r.v.x) * r.size} ${r.at.y + (r.u.y + r.v.y) * r.size} L ${r.at.x + r.v.x * r.size} ${r.at.y + r.v.y * r.size}`}
                    />
                  ))}
                  {sk.decor.ticks.flatMap((tk, k) =>
                    Array.from({length: tk.n}, (_, j) => {
                      const o = (j - (tk.n - 1) / 2) * 4;
                      const cx = tk.at.x + tk.dir.x * o;
                      const cy = tk.at.y + tk.dir.y * o;
                      return <line key={`dt${k}-${j}`} data-testid={j === 0 ? 'geo-equal-tick' : undefined} x1={cx + tk.dir.y * 5} y1={cy - tk.dir.x * 5} x2={cx - tk.dir.y * 5} y2={cy + tk.dir.x * 5} strokeLinecap="round" />;
                    }),
                  )}
                  {sk.decor.arcs.flatMap((a, k) => Array.from({length: a.n}, (_, j) => <path key={`da${k}-${j}`} data-testid={j === 0 ? 'geo-equal-arc' : undefined} d={arcPath(a.at, a.a1, a.a2, a.r + j * 4)} />))}
                </g>
              )}
              {/* độ dài đề cho, ghi trên đúng cạnh */}
              {sk.decor?.lens?.map((l) => (
                <g key={`dl${l.a}${l.b}`} style={{pointerEvents: 'none'}}>
                  {l.line && <line data-testid="geo-given-radius" x1={l.line[0].x} y1={l.line[0].y} x2={l.line[1].x} y2={l.line[1].y} stroke="#B45309" strokeWidth={1.6} />}
                  {l.span && <path d={spanPath(l.span)} stroke="#B45309" strokeWidth={1.2} fill="none" opacity={0.75} />}
                  <text data-testid="geo-given-length" x={l.at.x} y={l.at.y} textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={700} fill="#B45309" stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
                    {l.text}
                  </text>
                </g>
              ))}
              {pickMode === 'place' && sk.names?.[0] && sk.verts[0] && (
                <rect
                  data-testid="geo-place-area"
                  x={-4000}
                  y={-4000}
                  width={9000}
                  height={9000}
                  fill="transparent"
                  style={{pointerEvents: 'auto', cursor: 'crosshair', touchAction: 'none'}}
                  onPointerDown={(ev) => {
                    ev.stopPropagation();
                    const r = svgRef.current?.getBoundingClientRect();
                    if (!r) return;
                    onPlace?.((ev.clientX - r.left) / boardScale - sk.verts[0].x, (ev.clientY - r.top) / boardScale - sk.verts[0].y, sk.names![0]);
                  }}
                />
              )}
              {pickMode === 'edge' &&
                sk.edges.map((e, i) => (
                  <line
                    key={`pk${i}`}
                    data-testid="geo-edge-pick"
                    x1={sk.verts[e.a].x}
                    y1={sk.verts[e.a].y}
                    x2={sk.verts[e.b].x}
                    y2={sk.verts[e.b].y}
                    stroke="transparent"
                    strokeWidth={18}
                    style={{pointerEvents: 'auto', cursor: 'crosshair'}}
                    onPointerDown={(ev) => {
                      ev.stopPropagation();
                      const r = svgRef.current?.getBoundingClientRect();
                      if (!r || !sk.names) return;
                      const px = (ev.clientX - r.left) / boardScale;
                      const py = (ev.clientY - r.top) / boardScale;
                      const A = sk.verts[e.a];
                      const B = sk.verts[e.b];
                      const dx = B.x - A.x;
                      const dy = B.y - A.y;
                      const t = ((px - A.x) * dx + (py - A.y) * dy) / (dx * dx + dy * dy || 1);
                      onPickEdge?.(sk.names[e.a], sk.names[e.b], Math.min(0.95, Math.max(0.05, t)));
                    }}
                  />
                ))}
              {(sk.marks ?? []).map((k) => (
                <circle key={`mk${k}`} cx={sk.verts[k].x} cy={sk.verts[k].y} r={3.6} fill="#2563EB" />
              ))}
              {sk.fixed && s.geo && (s.geo.scene.measures ?? []).map((m, mi) => {
                const at = (n: string) => {
                  const i = sk.names?.indexOf(n) ?? -1;
                  return i >= 0 ? sk.verts[i] : null;
                };
                const P = m.pts.map(at);
                if (P.some((q) => !q)) return null;
                if (m.kind === 'dist' && sk.decor?.lens?.some((l) => m.pts.includes(l.a) && m.pts.includes(l.b))) return null; // đã ghi số đo đề cho
                const sc = s.geo!.scene;
                const val = (m.kind === 'dist' ? measureDistance(sc, m.pts[0], m.pts[1]).split(' (')[0] : measureAngle(sc, m.pts[0], m.pts[1], m.pts[2])).split('= ')[1]?.replace(/(\d)\.(\d)/g, '$1,$2'); // dấu phẩy thập phân như sách giáo khoa
                if (!val) return null;
                const tag = {fontSize: 14, fontWeight: 700, fill: '#B45309', stroke: '#FFFFFF', strokeWidth: 4, paintOrder: 'stroke' as const, style: {pointerEvents: 'none' as const}};
                if (m.kind === 'dist') {
                  const [A, B] = P as {x: number; y: number}[];
                  const L = Math.hypot(B.x - A.x, B.y - A.y) || 1;
                  const nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L;
                  return <text key={`ms${mi}`} data-testid="geo-pinned-measure" x={(A.x + B.x) / 2 + nx * 16} y={(A.y + B.y) / 2 + ny * 16} textAnchor="middle" dominantBaseline="central" {...tag}>{val}</text>;
                }
                const [A, V, C] = P as {x: number; y: number}[];
                const a1 = Math.atan2(A.y - V.y, A.x - V.x);
                let d = Math.atan2(C.y - V.y, C.x - V.x) - a1;
                while (d > Math.PI) d -= 2 * Math.PI;
                while (d < -Math.PI) d += 2 * Math.PI;
                const r = 24;
                const a2 = a1 + d;
                const mid = a1 + d / 2;
                // góc hẹp: đẩy số ra xa đỉnh để không đè lên hai cạnh
                const lr = Math.min(80, Math.max(r + 22, 20 / Math.max(0.05, Math.sin(Math.abs(d) / 2))));
                return (
                  <g key={`ms${mi}`} data-testid="geo-pinned-measure" style={{pointerEvents: 'none'}}>
                    <path d={`M ${V.x + r * Math.cos(a1)} ${V.y + r * Math.sin(a1)} A ${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${V.x + r * Math.cos(a2)} ${V.y + r * Math.sin(a2)}`} fill="none" stroke="#D97706" strokeWidth={2} />
                    {!m.bare && <text x={V.x + lr * Math.cos(mid)} y={V.y + lr * Math.sin(mid)} textAnchor="middle" dominantBaseline="central" {...tag}>{val}</text>}
                  </g>
                );
              })}
              {sk.verts.map((p, i) => {
                // hình dựng từ đề: chữ đặt vào khe trống giữa các nét (không đè lên cạnh), kéo được trong bán kính nhỏ quanh đỉnh
                const nm = sk.fixed ? sk.names?.[i] : undefined;
                const off = nm && sk.labels[i] ? (labelLive?.name === nm ? labelLive.off : labelOff?.[nm]) ?? defaultLabelOffset(sk.verts, sk.edges, i, sk.curves ?? []) : null;
                return (
                <g key={i}>
                  {off && Math.hypot(off.x, off.y) > LABEL_R * 1.7 && <line x1={p.x} y1={p.y} x2={p.x + off.x * 0.7} y2={p.y + off.y * 0.7} stroke={ink} strokeWidth={0.8} strokeDasharray="2 2" opacity={0.6} style={{pointerEvents: 'none'}} />}
                  <text
                    x={off ? p.x + off.x : p.x + 7}
                    y={off ? p.y + off.y : p.y - 6}
                    textAnchor={off ? 'middle' : undefined}
                    dominantBaseline={off ? 'central' : undefined}
                    fontSize={15}
                    fontWeight={700}
                    fill={(sk.marks ?? []).includes(i) ? '#1D4ED8' : ink}
                    fontFamily="'Times New Roman', serif"
                    fontStyle="italic"
                    style={{pointerEvents: 'none'}}
                  >
                    {sk.labels[i] ?? ''}
                  </text>
                  {off && nm && onMoveLabel && (pickMode === null || pickMode === undefined) && (
                    <circle
                      data-testid="geo-label-drag"
                      data-name={nm}
                      cx={p.x + off.x}
                      cy={p.y + off.y}
                      r={10}
                      fill="transparent"
                      style={{pointerEvents: penThrough ? 'none' : 'auto', cursor: 'move', touchAction: 'none'}}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                        onInteractStart();
                        labelDrag.current = {name: nm, sx: e.clientX, sy: e.clientY, base: off};
                      }}
                      onPointerMove={(e) => {
                        const d = labelDrag.current;
                        if (!d) return;
                        labelLiveRef.current = {name: d.name, off: clampLabelOffset({x: d.base.x + (e.clientX - d.sx) / boardScale, y: d.base.y + (e.clientY - d.sy) / boardScale})};
                        setLabelLive(labelLiveRef.current);
                      }}
                      onPointerUp={() => {
                        const d = labelDrag.current;
                        labelDrag.current = null;
                        const live = labelLiveRef.current;
                        if (d && live?.name === d.name) onMoveLabel(d.name, live.off);
                        labelLiveRef.current = null;
                        setLabelLive(null);
                      }}
                      onPointerCancel={() => {
                        labelDrag.current = null;
                        labelLiveRef.current = null;
                        setLabelLive(null);
                      }}
                      onDoubleClick={() => onMoveLabel(nm, null)}
                    >
                      <title>Kéo để dời chữ (gần đỉnh thôi); bấm đúp để về chỗ cũ</title>
                    </circle>
                  )}
                  {sk.fixed ? (
                    pickMode === 'point' && (
                      <circle
                        data-testid="geo-point-pick"
                        data-name={sk.names?.[i]}
                        cx={p.x}
                        cy={p.y}
                        r={12}
                        fill={pickedNames?.includes(sk.names?.[i] ?? '') ? '#2563EB' : 'transparent'}
                        fillOpacity={0.35}
                        stroke="#2563EB"
                        strokeWidth={1.4}
                        style={{pointerEvents: 'auto', cursor: 'pointer', touchAction: 'none'}}
                        onPointerDown={(ev) => {
                          ev.stopPropagation();
                          if (sk.names?.[i]) onPickPoint?.(sk.names[i]);
                        }}
                      />
                    )
                  ) : (
                    <circle
                      data-testid="shape-vertex-handle"
                      cx={p.x}
                      cy={p.y}
                      r={10}
                      fill={ink}
                      fillOpacity={0.1}
                      stroke={ink}
                      strokeWidth={1.2}
                      style={{pointerEvents: 'auto', cursor: 'grab', touchAction: 'none'}}
                      onPointerDown={(e) => down('vertex', i, e)}
                      onPointerMove={move}
                      onPointerUp={up}
                      onPointerCancel={up}
                    />
                  )}
                </g>
                );
              })}
            </g>
          )}
          {s.kind === 'solid' && wire && (
            <g>
              {wire.edges.map((e, i) => (
                <line
                  key={i}
                  data-testid={e.hidden ? 'edge-hidden' : 'edge-visible'}
                  x1={wire.pts[e.a].x}
                  y1={wire.pts[e.a].y}
                  x2={wire.pts[e.b].x}
                  y2={wire.pts[e.b].y}
                  stroke={ink}
                  strokeWidth={e.hidden ? sw * 0.7 : sw}
                  strokeDasharray={e.hidden ? '7 6' : undefined}
                  strokeLinecap="round"
                  opacity={e.hidden ? 0.75 : 1}
                />
              ))}
              {wire.pts.map((p, i) => (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r={3} fill={ink} />
                  <text x={p.x + 7} y={p.y - 6} fontSize={15} fontWeight={700} fill={ink} fontFamily="'Times New Roman', serif" fontStyle="italic">
                    {wire.labels[i] ?? ''}
                  </text>
                </g>
              ))}
              <g
                data-testid="shape-rotate-handle"
                transform={`translate(${w - 4}, ${h - 4})`}
                style={{pointerEvents: 'auto', cursor: 'grab', touchAction: 'none'}}
                onPointerDown={(e) => down('rotate', 0, e)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
              >
                <circle r={17} fill="#fff" fillOpacity={0.9} stroke="#2563EB" strokeWidth={1.6} />
                <path d="M -7 -2 A 7.5 7.5 0 1 1 -3 6" fill="none" stroke="#2563EB" strokeWidth={2} strokeLinecap="round" />
                <path d="M -10 -5 L -7 -2 L -3.5 -5.5" fill="none" stroke="#2563EB" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
          )}
        </svg>
        <div
          ref={headRef}
          data-testid="shape-header"
          className="pointer-events-auto absolute flex items-center gap-px rounded-md bg-white/90 border border-[#DCD9D0] shadow-sm opacity-40 hover:opacity-100 transition-opacity"
          style={{left: head.dx, top: -26 + head.dy, fontSize: 11, whiteSpace: 'nowrap'}}
        >
          <span
            data-testid="shape-grip"
            title="Kéo để di chuyển"
            onPointerDown={onMoveStart}
            onPointerMove={onMove}
            onPointerUp={onMoveEnd}
            className="px-1.5 cursor-grab active:cursor-grabbing select-none touch-none text-stone-500"
          >
            ⠿
          </span>
          <span className="px-1 text-stone-700 font-medium max-w-[220px] truncate">{s.title}</span>
          {s.kind === 'plane' && verts.length === 3 && (
            <button
              data-testid="shape-euler-toggle"
              title="Hiện tâm ngoại tiếp O, trọng tâm G, trực tâm H và đường thẳng Euler"
              onClick={() => s.plane && onChange({...s, plane: {...s.plane, euler: !s.plane.euler}})}
              className={`px-1.5 py-0.5 hover:bg-stone-100 ${s.plane?.euler ? 'text-violet-700 font-bold' : 'text-stone-600'}`}
            >
              Euler
            </button>
          )}
          {s.kind === 'plane' && verts.length >= 3 && (
            <button
              data-testid="shape-build-toggle"
              title="Dựng hình: chạm đỉnh hoặc cạnh để dựng trung tuyến, đường cao, phân giác, trung trực…"
              onClick={() => setBuild((b) => !b)}
              className={`px-1.5 py-0.5 hover:bg-blue-50 ${build ? 'text-blue-700 font-bold bg-blue-50' : 'text-stone-600'}`}
            >
              📐 Dựng hình
            </button>
          )}
          {s.geo && onOpenTools && (
            <button data-testid="shape-geo-tools" title="Mở dụng cụ vẽ thêm trên hình" onClick={onOpenTools} className="px-1.5 py-0.5 hover:bg-blue-50 text-blue-700 font-semibold">
              ✎ Dụng cụ
            </button>
          )}
          <button data-testid="shape-open-full" title="Mở mô phỏng đầy đủ (khai triển, thông số)" onClick={onOpenFull} className="px-1.5 py-0.5 hover:bg-stone-100 text-stone-600">
            ⤢
          </button>
          <button data-testid="shape-delete" title="Xóa hình" onClick={onDelete} className="px-1.5 py-0.5 hover:bg-rose-50 text-stone-600 hover:text-rose-600">
            ✕
          </button>
        </div>
        {s.kind === 'plane' && verts.length >= 3 && build && menu && verts[menu.i] && (() => {
          const n = verts.length;
          const anchor = menu.kind === 'v' ? verts[menu.i] : midOf(verts[menu.i], verts[(menu.i + 1) % n]);
          const items: ConstructKind[] = menu.kind === 'v' ? (n === 3 ? ['median', 'altitude', 'bisector', 'midline', 'parallel'] : ['bisector', 'midline']) : ['midpoint', 'perpBisector'];
          const title = menu.kind === 'v' ? `Đỉnh ${VERTEX_LABELS[menu.i]}` : `Cạnh ${VERTEX_LABELS[menu.i]}${VERTEX_LABELS[(menu.i + 1) % n]}`;
          return (
            <div
              data-testid="construct-menu"
              className="pointer-events-auto absolute z-20 flex flex-col gap-1 rounded-xl border border-[#DCD9D0] bg-white/95 p-1.5 shadow-lg"
              style={{left: anchor.x * boardScale + 18, top: anchor.y * boardScale + 6, minWidth: 168, touchAction: 'manipulation'}}
            >
              <div className="px-1.5 text-[11px] font-semibold text-stone-500">{title}</div>
              {items.map((k) => {
                const on = hasConstruct(constructs, {k, i: menu.i});
                return (
                  <button
                    key={k}
                    data-testid={`construct-${k}`}
                    data-on={on}
                    onClick={() => applyConstructs(toggleConstruct(constructs, {k, i: menu.i}))}
                    className={`rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition ${on ? 'text-white' : 'bg-stone-50 text-stone-800 hover:bg-stone-100'}`}
                    style={on ? {background: KIND_COLOR[k]} : undefined}
                  >
                    {on ? '✓ ' : ''}
                    {KIND_LABEL[k]}
                  </button>
                );
              })}
              <button data-testid="construct-menu-close" onClick={() => setMenu(null)} className="rounded-lg px-3 py-1.5 text-center text-[12px] text-stone-500 hover:bg-stone-100">
                Xong
              </button>
            </div>
          );
        })()}
        {s.kind === 'plane' && verts.length >= 3 && (build || (drawn && drawn.facts.length > 0)) && (
          <div className="absolute left-0 flex flex-col gap-1" style={{top: h * boardScale + 30, width: Math.max(w * boardScale, 380)}}>
            {build && (
              <div data-testid="construct-palette" className="pointer-events-auto flex flex-wrap gap-1" style={{touchAction: 'manipulation'}}>
                {(verts.length === 3 ? BUNDLES : polygonBundles(verts.length)).map((b) => (
                  <button
                    key={b.id}
                    data-testid={`bundle-${b.id}`}
                    onClick={() => applyConstructs(addConstructs(constructs, b.items))}
                    className="rounded-lg border border-[#DCD9D0] bg-white/95 px-2.5 py-1.5 text-[12px] font-semibold text-stone-800 shadow-sm hover:bg-blue-50"
                  >
                    {b.label}
                  </button>
                ))}
                {(constructs ?? []).some((c) => c.k === 'cut') && (
                  <button
                    data-testid="cut-separate"
                    aria-pressed={(constructs ?? []).some((c) => c.k === 'cut' && c.sep)}
                    onClick={() => {
                      const on = !(constructs ?? []).some((c) => c.k === 'cut' && c.sep);
                      applyConstructs((constructs ?? []).map((c) => (c.k === 'cut' ? {...c, sep: on} : c)));
                    }}
                    className="rounded-lg border border-rose-300 bg-white/95 px-2.5 py-1.5 text-[12px] font-semibold text-rose-700 shadow-sm hover:bg-rose-50 aria-pressed:bg-rose-600 aria-pressed:text-white"
                  >
                    ⇱ Tách mảnh
                  </button>
                )}
                <button data-testid="construct-clear" onClick={() => applyConstructs([])} className="rounded-lg border border-rose-200 bg-white/95 px-2.5 py-1.5 text-[12px] font-semibold text-rose-600 shadow-sm hover:bg-rose-50">
                  Xóa dựng
                </button>
              </div>
            )}
            {build && !menu && <div className="pointer-events-none text-[11px] text-stone-500">Chạm vào một đỉnh hoặc một cạnh để dựng; kéo từ cạnh này sang cạnh khác để cắt hình; kéo đỉnh để xem các đường dựng thay đổi.</div>}
            {drawn && drawn.facts.length > 0 && (
              <div data-testid="construct-facts" className="pointer-events-none rounded-md bg-white/85 px-2 py-1 font-mono text-[11px] leading-snug text-slate-700">
                {drawn.facts.slice(-6).map((f, k) => (
                  <div key={k}>{f}</div>
                ))}
              </div>
            )}
          </div>
        )}
        {s.kind === 'plane' && (
          <div className="absolute left-0 text-[10px] font-mono text-stone-500 pointer-events-none" style={{top: h * boardScale + 6, whiteSpace: 'nowrap'}} data-testid="shape-area">
            {stats && `S = ${fmt(stats.area)} đvdt · ${verts.length === 3 ? 'tam giác' : `${verts.length} cạnh`} · kéo đỉnh để biến đổi`}
          </div>
        )}
        {s.kind === 'solid' && (
          <div data-testid="shape-caption" className="absolute left-0 text-[11px] leading-snug text-stone-500 pointer-events-none" style={{top: h * boardScale + ((partChips && partChips.length > 0) || onCoach ? 46 : 26), width: Math.max(w * boardScale, 200)}}>
            {sk?.fixed ? (pickMode ? (pickMode === 'edge' ? 'Chạm vào cạnh để đặt điểm' : pickMode === 'place' ? 'Chạm vào chỗ trống để đặt điểm' : 'Chạm vào điểm để chọn') : penThrough && s.geo?.scene.dim === 2 ? 'Vẽ thêm bằng bút: nét nối vào hình (đường cao, trung tuyến, đường tròn…) · dụng cụ Chọn: kéo đỉnh' : (s.geo?.fromInk ? 'Kéo đỉnh để chỉnh · ✎ Dụng cụ: thêm điểm, đoạn' : !s.geo?.source ? 'Dựng tự do · chạm AI → Dựng để chọn dụng cụ · Esc: thôi dụng cụ' : (s.geo.scene.dim === 3 ? 'Hình dựng từ đề · ✎ Dụng cụ: thêm điểm, đoạn, thiết diện' : 'Hình dựng từ đề · ✎ Dụng cụ: thêm điểm, đoạn, đường tròn'))) : sk ? 'Hình giữ đúng nét bạn vẽ · nét đứt: cạnh khuất · kéo đỉnh để chỉnh · ⤢ mở mô hình 3D để xoay' : 'Nét liền: cạnh thấy · nét đứt: cạnh khuất · kéo vòng xoay để xoay khối'}
          </div>
        )}
      </div>
    </div>
  );
};

