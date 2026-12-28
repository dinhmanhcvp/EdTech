'use client';

import React, {Suspense, useContext, useEffect, useId, useMemo, useRef, useState} from 'react';
import {useVoiceParams} from '../../utils/voice/useVoiceParams';
import {GripRing, gripPoint, gripsOf, HandControl, solveGripAll, toView, Tray, trayOptions, useChalkOn, useSceneGrip} from './HandControl';
import {loadChalkFrame} from '../../utils/chalkFrame';
import type {Grab3} from './Stage3D';
import type {Grip, SceneData, Shape} from '../../utils/presets/types';
import {allow, useVeil, VeilContext, veilScene, veilText} from '../../utils/problem/veil';
import {BTN, ChalkBar, ControlPanel, PANEL, Readouts, initialP, initialS, liveControls, shown} from './Controls';
import {liveChanged, useLiveModel, type LiveControl} from '../../utils/liveModel';
import {sceneEffects} from '../../utils/story';
import {LabelFooter, LabelSet} from '../LabelMode';
import {TheoryPanel, TheoryToggle, useTheory} from './TheoryPanel';
import {quizTrial} from '../../utils/quizTrial';
import {DescribePanel, FloatContext} from '../../components/canvas/DescribePanel';
import {introOf, paramLines, useNarration} from './Narration';
import {chalkHold} from '../../utils/chalkHold';
import {marksOf} from '../../utils/formulas';
import {sig4} from '../../utils/presets/sceneKit';

/** mọi nhãn đại lượng của một mô phỏng (thanh trượt kèm đơn vị, số đọc): rút gọn cùng nhau để không trùng kí hiệu */
const labelsOf = (d: {sliders?: {label: string; unit?: string}[]; readouts?: {label: string}[]; time?: {label?: string}}): string[] => [
  ...(d.sliders ?? []).map((q) => `${q.label}${q.unit ? ` (${q.unit})` : ''}`),
  ...(d.readouts ?? []).map((r) => r.label),
  ...(d.time?.label ? [d.time.label] : []),
];
import {Slider} from '../StemModelEngines';

const INK = '#2B2823';
/** Dấu vectơ (U+20D7) thiếu trong phông của bảng nên hiện thành kí tự lạ: vẽ mũi tên nhỏ trên chữ cái đứng trước. */
const vecText = (s: string): React.ReactNode =>
  !s.includes('\u20d7')
    ? s
    : s.split(/(.\u20d7)/u).map((q, i) =>
        q.endsWith('\u20d7') ? (
          <React.Fragment key={i}>
            <tspan>{q[0]}</tspan>
            <tspan dx="-0.95em" dy="-0.95em" fontSize="0.7em">→</tspan>
            {/* trả về đường chữ: dy của tspan tính theo cỡ chữ của chính nó (0,95 × 0,7) */}
            <tspan dx="-0.05em" dy="0.665em">{'\u200b'}</tspan>
          </React.Fragment>
        ) : (
          q
        ),
      );
const fmt = sig4;
/** thời gian luôn hai chữ số thập phân: độ rộng ô số không đổi khi chạy (0,8796 → 0,88) */
const fmtT = (v: number) => v.toLocaleString('vi-VN', {minimumFractionDigits: 2, maximumFractionDigits: 2});

/** Màu mực mặc định và nét chữ trên nền tối: ánh sáng lạnh thay cho mực. */
const NIGHT_MAP: Record<string, string> = {'#2B2823': '#E8E6F5', '#44403C': '#E8E6F5', '#A39E93': '#8F8CB0', '#A8A29E': '#8F8CB0', '#E6E2D8': '#2C2F63', '#E7E5E4': '#2C2F63', '#1D1B16': '#05071A'};
const tone = (c: string | undefined, night: boolean) => (night && c && NIGHT_MAP[c.toUpperCase()] ? NIGHT_MAP[c.toUpperCase()] : c);
/** Trộn màu #RRGGBB về trắng (to = 255) hoặc đen (to = 0) theo tỉ lệ k: sắc độ sáng, tối của khối cầu. */
const mix = (hex: string, to: number, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('');
const isInk = (c: string | undefined) => !c || c.toUpperCase() === '#2B2823' || c.toUpperCase() === '#44403C';
/** Chuyển sắc của một khối (`grad`): trả [định nghĩa, giá trị fill]. Mã định danh theo dãy màu nên các khối cùng chuyển sắc dùng chung một định nghĩa. */
function paintOf(sh: {grad?: string[]; gdir?: 'v' | 'h' | 'r'}): [React.ReactNode, string] | null {
  if (!sh.grad || sh.grad.length < 2) return null;
  const dir = sh.gdir ?? 'v';
  const id = `g${dir}${sh.grad.map((c) => c.replace(/[^0-9a-z]/gi, '')).join('_')}`;
  const stops = sh.grad.map((c, i) => <stop key={i} offset={i / (sh.grad!.length - 1)} stopColor={c} />);
  const def =
    dir === 'r' ? (
      <radialGradient id={id} cx="50%" cy="50%" r="50%">{stops}</radialGradient>
    ) : (
      <linearGradient id={id} x1="0" y1="0" x2={dir === 'h' ? 1 : 0} y2={dir === 'h' ? 0 : 1}>{stops}</linearGradient>
    );
  return [<defs key="d">{def}</defs>, `url(#${id})`];
}

/**
 * Vẽ một hình của cảnh. Thẩm mỹ chung (học từ các bài trực quan của bai-giang): nét màu có quầng mờ như phát sáng nhẹ, khối cầu có điểm sáng cho có khối,
 * chữ có viền nền để luôn đọc được trên đường kẻ. `night` = sân khấu tối: mực đổi sang ánh sáng lạnh.
 */
/** chữ trắng hoặc gần trắng: viền sáng quanh chữ sẽ nuốt mất nét chữ, phải dùng viền sẫm */
export function paleInk(fill?: string): boolean {
  if (/^#f{3}$/i.test(fill ?? '')) return true;
  const c = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(fill ?? '');
  return !!c && 0.299 * parseInt(c[1], 16) + 0.587 * parseInt(c[2], 16) + 0.114 * parseInt(c[3], 16) > 205;
}

export function renderShape(sh: Shape, i: number, night = false): React.ReactNode {
  const ink = night ? '#E8E6F5' : INK;
  switch (sh.t) {
    case 'line': {
      const col = tone(sh.stroke, night) ?? ink;
      const w = sh.w ?? 1.5;
      const L = Math.hypot(sh.x2 - sh.x1, sh.y2 - sh.y1);
      const glow = !isInk(sh.stroke) && w >= 2.2 && !sh.dash;
      const halo = glow ? <line x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} stroke={col} strokeWidth={w + 5} strokeLinecap="round" opacity={night ? 0.22 : 0.12} pointerEvents="none" /> : null;
      if (!sh.arrow || L < 1) return <g key={i} opacity={sh.o}>{halo}<line x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} stroke={col} strokeWidth={w} strokeDasharray={sh.dash} strokeLinecap="round" /></g>;
      const ux = (sh.x2 - sh.x1) / L;
      const uy = (sh.y2 - sh.y1) / L;
      const hl = Math.min(10 + w * 2, L * 0.6);
      const bx = sh.x2 - ux * hl;
      const by = sh.y2 - uy * hl;
      return (
        <g key={i} opacity={sh.o}>
          {halo}
          <line x1={sh.x1} y1={sh.y1} x2={bx} y2={by} stroke={col} strokeWidth={w} strokeDasharray={sh.dash} strokeLinecap="round" />
          <polygon points={`${sh.x2},${sh.y2} ${bx - uy * hl * 0.38},${by + ux * hl * 0.38} ${bx + uy * hl * 0.38},${by - ux * hl * 0.38}`} fill={col} />
        </g>
      );
    }
    case 'circle': {
      const paint = paintOf(sh);
      if (paint) return <g key={i}>{paint[0]}<circle cx={sh.cx} cy={sh.cy} r={sh.r} fill={paint[1]} stroke={tone(sh.stroke, night) ?? 'none'} strokeWidth={sh.w ?? 1.5} opacity={sh.o} /></g>;
      const fill = tone(sh.fill, night);
      const solid = !!fill && sh.o === undefined && /^#[0-9a-f]{6}$/i.test(fill) && sh.r >= 7 && sh.r <= 40;
      const gid = solid ? `sph${fill!.slice(1)}` : '';
      return (
        <g key={i}>
          {solid && (
            <defs>
              <radialGradient id={gid} cx="35%" cy="30%" r="78%">
                <stop offset="0" stopColor={mix(fill!, 255, 0.6)} />
                <stop offset="0.45" stopColor={fill} />
                <stop offset="1" stopColor={mix(fill!, 0, 0.38)} />
              </radialGradient>
            </defs>
          )}
          <circle cx={sh.cx} cy={sh.cy} r={sh.r} fill={solid ? `url(#${gid})` : fill ?? 'none'} stroke={tone(sh.stroke, night) ?? (sh.fill ? 'none' : ink)} strokeWidth={sh.w ?? 1.5} opacity={sh.o} />
          {solid && <circle cx={sh.cx - sh.r * 0.34} cy={sh.cy - sh.r * 0.38} r={sh.r * 0.15} fill="#FFFFFF" opacity={0.6} pointerEvents="none" />}
        </g>
      );
    }
    case 'rect': {
      // chiều rộng/cao âm (thanh đo co về 0, số vượt thang) không hợp lệ với SVG: vẽ 0 thay vì để trình duyệt báo lỗi
      const paint = paintOf(sh);
      const rect = <rect key={i} x={sh.x} y={sh.y} width={Math.max(0, sh.w)} height={Math.max(0, sh.h)} rx={sh.rx} fill={paint ? paint[1] : tone(sh.fill, night) ?? 'none'} stroke={tone(sh.stroke, night) ?? (sh.fill || paint ? 'none' : ink)} strokeWidth={sh.sw ?? 1.3} opacity={sh.o} />;
      return paint ? <g key={i}>{paint[0]}{rect}</g> : rect;
    }
    case 'poly': {
      const pts = sh.pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
      const stroke = tone(sh.stroke, night);
      const glow = sh.close === false && !sh.fill && !isInk(sh.stroke) && (sh.w ?? 1.8) >= 2.2 && !sh.dash;
      return sh.close === false && !sh.fill ? (
        <g key={i}>
          {glow && <polyline points={pts} fill="none" stroke={stroke} strokeWidth={(sh.w ?? 1.8) + 5} strokeLinejoin="round" strokeLinecap="round" opacity={night ? 0.22 : 0.12} pointerEvents="none" />}
          <polyline points={pts} fill="none" stroke={stroke ?? ink} strokeWidth={sh.w ?? 1.7} strokeDasharray={sh.dash} strokeLinejoin="round" strokeLinecap="round" opacity={sh.o} />
        </g>
      ) : paintOf(sh) ? (
        <g key={i}>{paintOf(sh)![0]}<polygon points={pts} fill={paintOf(sh)![1]} stroke={stroke ?? 'none'} strokeWidth={sh.w ?? 1.5} strokeDasharray={sh.dash} strokeLinejoin="round" opacity={sh.o} /></g>
      ) : (
        <polygon key={i} points={pts} fill={tone(sh.fill, night) ?? 'none'} stroke={stroke ?? (sh.fill ? 'none' : ink)} strokeWidth={sh.w ?? 1.5} strokeDasharray={sh.dash} strokeLinejoin="round" opacity={sh.o} />
      );
    }
    case 'path': {
      const paint = paintOf(sh);
      const path = <path key={i} d={sh.d} fill={paint ? paint[1] : tone(sh.fill, night) ?? 'none'} stroke={tone(sh.stroke, night) ?? (sh.fill || paint ? 'none' : ink)} strokeWidth={sh.w ?? 1.7} strokeDasharray={sh.dash} strokeLinecap="round" strokeLinejoin="round" opacity={sh.o} />;
      return paint ? <g key={i}>{paint[0]}{path}</g> : path;
    }
    case 'text': {
      // chữ trắng nằm trên thân vật màu (nhãn "5 kg" trên xe): viền sáng làm chữ nhòe thành mảng trắng, nên chữ trắng dùng viền sẫm mảnh
      const white = night ? /^#f{3}(f{3})?$/i.test(sh.fill ?? '') : paleInk(sh.fill);
      return (
        <text
          key={i}
          x={sh.x}
          y={sh.y}
          fontSize={Math.max(sh.size ?? 12, 11)}
          fill={tone(sh.fill, night) ?? ink}
          textAnchor={sh.anchor ?? 'middle'}
          fontWeight={sh.bold ? 600 : 400}
          stroke={sh.halo === false ? 'none' : white ? '#1D1B16' : night ? '#080B24' : '#FBF9F4'}
          strokeOpacity={white ? 0.35 : 1}
          strokeWidth={white ? 1.6 : 3}
          strokeLinejoin="round"
          paintOrder="stroke"
          transform={sh.rot ? `rotate(${sh.rot} ${sh.x} ${sh.y})` : undefined}
        >
          {vecText(sh.s)}
        </text>
      );
    }
  }
}

/** Mọi hình của cảnh: khối và nét nằm trong một lớp có bóng đổ mềm (nền sáng) hoặc quầng sáng (nền tối); chữ ở lớp trên, không qua bộ lọc nên luôn nét. */
export const SceneShapes: React.FC<{shapes: Shape[]; id: string; vw: number; vh: number; night?: boolean}> = ({shapes, id, vw, vh, night = false}) => (
  <>
    <defs>
      <filter id={`${id}-fx`} filterUnits="userSpaceOnUse" x={0} y={0} width={vw} height={vh}>
        {night ? (
          <>
            <feGaussianBlur stdDeviation="3.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </>
        ) : (
          <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#1D1B16" floodOpacity="0.16" />
        )}
      </filter>
    </defs>
    <g filter={`url(#${id}-fx)`}>{shapes.map((sh, i) => (sh.t === 'text' ? null : renderShape(sh, i, night)))}</g>
    <g>{shapes.map((sh, i) => (sh.t === 'text' ? renderShape(sh, i, night) : null))}</g>
  </>
);

/** Sao nền cho sân khấu tối: vị trí cố định (cùng hạt giống) để hình không nhấp nháy khi kéo thanh trượt. */
const STARS: [number, number, number][] = Array.from({length: 46}, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  return [(a - Math.floor(a)), (b - Math.floor(b)), 0.5 + ((i * 7) % 5) * 0.25] as [number, number, number];
});

/** Nền sân khấu: studio (xám kem, vầng sáng giữa, lưới sàn mờ dần ra rìa) hoặc night (chàm sâu, vầng tím, sao). */
export const StageBackdrop: React.FC<{vw: number; vh: number; night: boolean; glass?: boolean; id: string}> = ({vw, vh, night, glass = false, id}) => (
  <g pointerEvents="none" data-testid="scene-stage" data-stage={night ? 'night' : glass ? 'glass' : 'studio'}>
    <defs>
      <radialGradient id={`${id}-bg`} cx="50%" cy="46%" r="75%">
        {night ? (
          <>
            <stop offset="0" stopColor="#262A66" />
            <stop offset="0.55" stopColor="#11143A" />
            <stop offset="1" stopColor="#070918" />
          </>
        ) : glass ? (
          <>
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.5" stopColor="#E8F1FC" />
            <stop offset="1" stopColor="#E3DDF6" />
          </>
        ) : (
          <>
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.6" stopColor="#F4F1EA" />
            <stop offset="1" stopColor="#E7E3D9" />
          </>
        )}
      </radialGradient>
      <pattern id={`${id}-grid`} width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M28 0H0V28" fill="none" stroke={night ? '#8F8CB0' : '#1D1B16'} strokeWidth="0.6" opacity={night ? 0.14 : 0.07} />
      </pattern>
      <radialGradient id={`${id}-fade`} cx="50%" cy="55%" r="62%">
        <stop offset="0.35" stopColor="#fff" />
        <stop offset="1" stopColor="#000" />
      </radialGradient>
      <mask id={`${id}-m`}>
        <rect width={vw} height={vh} fill={`url(#${id}-fade)`} />
      </mask>
    </defs>
    <rect width={vw} height={vh} rx="12" fill={`url(#${id}-bg)`} />
    <rect width={vw} height={vh} fill={`url(#${id}-grid)`} mask={`url(#${id}-m)`} />
    {glass && [[0.12, 0.22, 46], [0.86, 0.3, 34], [0.7, 0.78, 54], [0.2, 0.8, 30]].map(([x, y, r], i) => <circle key={i} cx={x * vw} cy={y * vh} r={r} fill="#FFFFFF" opacity={0.28} />)}
    {night && STARS.map(([x, y, r], i) => <circle key={i} cx={x * vw} cy={y * vh} r={r} fill="#E8E6F5" opacity={0.25 + ((i * 3) % 5) * 0.12} />)}
  </g>
);

/** Template có thêm bản 3D thật (three.js), tải khi cần để three không nằm trong gói chính. Bản SVG luôn còn làm dự phòng. */
export const HAS_3D = new Set(['PHYS_FREE_FALL', 'PHYS_NEWTON_CRADLE', 'PHYS_EM_WAVE_3D', 'PHYS_EARTH_SEASONS', 'MATH_VECTOR_3D', 'MATH_SPACE_RELATIONS', 'MATH_QUADRIC_SURFACES', 'PHYS_MAGNETIC_FIELD', 'PHYS_EM_INDUCTION', 'PHYS_CIRCULAR_MOTION', 'PHYS_KINETIC_GAS_PARTICLES', 'PHYS_STATES_OF_MATTER', 'CHEM_BONDING', 'CHEM_LIPID_SOAP', 'BIO_BIOMOLECULES', 'BIO_MEMBRANE_TRANSPORT', 'BIO_SCALE_CELL_TYPES', 'CHEM_ATOM_STRUCTURE', 'CHEM_ORGANIC_STRUCTURE', 'PHYS_ELECTRIC_FIELD', 'PHYS_ALPHA_SCATTERING', 'BIO_CHROMOSOME', 'PHYS_MOMENT_LEVER', 'PHYS_FLUID_PRESSURE', 'CHEM_ELECTROLYSIS', 'PHYS_FISSION_REACTOR', 'PHYS_KINEMATICS_1D', 'PHYS_NEWTON_LAWS', 'PHYS_COLLISION_1D', 'PHYS_SHM', 'PHYS_SPRING_HOOKE', 'PHYS_WORK_ENERGY', 'PHYS_DC_CIRCUIT', 'CHEM_VIRTUAL_TESTTUBE', 'CHEM_HALOGEN_LAB', 'CHEM_ALKALI_EARTH', 'CHEM_REDOX', 'BIO_TRANSCRIPTION_TRANSLATION', 'BIO_PLANT_TROPISM', 'BIO_PEDIGREE', 'BIO_FOOD_WEB_ENERGY', 'BIO_POPULATION_ECOLOGY', 'BIO_POPULATION_EVOLUTION', 'CHEM_CARBOHYDRATE', 'CHEM_POLYMER', 'CHEM_SPECTRA', 'PHYS_ELECTROMAGNET', 'PHYS_FORCE_COMPOSITION', 'PHYS_RELATIVE_VELOCITY', 'PHYS_WAVE_MECH', 'PHYS_OSCILLOSCOPE', 'PHYS_MEASUREMENT_ERROR', 'PHYS_HEAT_MIX', 'PHYS_KETTLE', 'CHEM_SOLUTION_MIX', 'DRAWN_LINKAGE', 'DRAWN_LINKAGE3']);
const Scene3D = React.lazy(() => import('./Scenes3D'));
const UserScene3D = React.lazy(() => import('../../utils/userModels/UserScene3D'));
export const canWebGL = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    // trả ngay ngữ cảnh vừa tạo để thử: mỗi lần mở một bài mà để ngữ cảnh treo thì chỉ vài lần đổi bài là trình duyệt hết chỗ (khoảng 16) và báo "không dựng được 3D"
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
};

const merged = <T,>(cur: Record<string, T>, old: Record<string, T>, now: Record<string, T>): Record<string, T> => ({...cur, ...Object.fromEntries(Object.entries(now).filter(([k, v]) => !(k in cur) || old[k] !== v))});

/** Cảnh SVG sinh từ hàm thuần của (tham số, thời gian): dùng cho hình học, cơ–điện–nhiệt, cấu trúc phân tử, ống nghiệm ảo... */
/** `story`: mã lời mô tả khi khác `id` (hình vẽ tay mượn mã của mô hình có sẵn nhưng bố cục khác). */
export const SceneLab: React.FC<{id: string; data: SceneData; story?: string; heard?: (c: LiveControl) => LiveControl}> = ({id, data: full, story = id, heard}) => {
  // dựng từ đề bài: che số tính ra (không giải hộ); câu "tăng … thì …" không có số nên lấy từ bản đủ
  const veil = useVeil();
  const data = useMemo(() => (veil ? veilScene(full, veil) : full), [full, veil]);
  const [p0, setPs] = useState(() => initialP(data));
  const [s0, setSs] = useState(() => initialS(data));
  // cùng một mô hình mà dữ liệu đổi (đề đang đọc, nghe thêm số): chỉ đại lượng vừa đổi nhận số mới, chỗ thầy đã chỉnh và thời gian giữ nguyên
  const [was, setWas] = useState(data);
  const p = was === data ? p0 : merged(p0, initialP(was), initialP(data));
  const s = was === data ? s0 : merged(s0, initialS(was), initialS(data));
  if (was !== data) setWas(data), setPs(p), setSs(s);
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  tRef.current = t;
  /** số vòng đã chạy của cảnh tuần hoàn: draw nhận t + lap × max nên hình không giật khi thanh thời gian quay về 0 */
  const [lap, setLap] = useState(0);
  const [playing, setPlaying] = useState(!!data.time?.autoplay);
  const tm = data.time;
  const night = data.stage === 'night';
  const glass = data.stage === 'glass';
  const [showNote, setShowNote] = useState(false);
  const uid = useId().replace(/:/g, '');
  const View3D = !quizTrial() && data.flat !== 'only' && (HAS_3D.has(id) || (!!data.view3d && !data.view3d.only2d));
  const [in3d, setIn3d] = useState(false);
  useEffect(() => {
    if (View3D && !data.flat && canWebGL()) setIn3d(true);
  }, [View3D, data.flat]);

  // mô hình mở ra từ hình phấn: đứng yên một nhịp cho cả lớp thấy lúc đầu rồi tự chạy, thầy không phải tìm nút Chạy
  const auto = useRef(0);
  useEffect(() => {
    if (!tm || tm.autoplay || !chalkHold(id)) return;
    auto.current = window.setTimeout(() => ((auto.current = 0), setPlaying(true)), 1200);
    return () => clearTimeout(auto.current);
  }, [id, tm]);
  useEffect(() => {
    if (!playing || !tm) return;
    // theo nhịp vẽ của màn hình (60 khung/giây) và giờ thật, không dùng bộ đếm 50 ms (20 khung/giây) làm chuyển động giật
    let raf = 0;
    let last = performance.now();
    let cur = tRef.current; // bộ cộng riêng: không phụ thuộc lúc React vẽ lại
    const loop = (now: number) => {
      const dt = Math.min(Math.max(0, now - last) / 1000, 0.1); // giờ của khung hình đầu có thể sớm hơn lúc bấm chạy
      last = now;
      cur += dt;
      const n = cur;
      if (n < tm.max) setT(n);
      else if (tm.loop) {
        // giữ phần dư để vòng mới nối đúng vào vòng cũ (không mất vài mili giây mỗi vòng)
        cur = n % tm.max;
        setT(cur);
        setLap((k) => k + 1);
      } else {
        setT(tm.max);
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, tm]);

  /** thao tác kéo trong cảnh 3D: số được chặn theo thanh trượt cùng khóa (min, max, bước), chuỗi vào lựa chọn */
  const onSet = (key: string, v: number | string) => {
    if (typeof v === 'string') return setSs((x) => (x[key] === v ? x : {...x, [key]: v}));
    const sl = data.sliders?.find((q) => q.key === key);
    const n = sl ? Math.min(sl.max, Math.max(sl.min, Math.round((v - sl.min) / sl.step) * sl.step + sl.min)) : v;
    setPs((x) => (x[key] === n ? x : {...x, [key]: Number(n.toFixed(6))}));
  };
  /** thời gian đưa cho hình và số đọc: liên tục qua các vòng lặp */
  const tt = tm?.loop ? t + lap * tm.max : t;
  const float = useContext(FloatContext);
  const chalk = useChalkOn(); // bảng phấn: lý thuyết hiện sẵn cho HS đọc; kết luận vẫn chờ thầy mở (HS dự đoán trước)
  const tell = data.tell?.(p, tt, s) ?? '';
  useEffect(() => liveChanged(), [tell]);
  // đọc cho HS khiếm thị: hiện tượng lúc này, đại lượng thầy chỉnh, và số đo (đang chạy thì bỏ số đo đổi theo thời gian, đọc không kịp)
  useNarration(
    introOf(id, [!quizTrial() && data.see], story, data.why),
    [
      ...(tell && !quizTrial() ? [['Đang diễn ra', tell] as [string, string]] : []),
      ...(data.choices ?? []).filter((q) => shown(q.when, s)).map((q): [string, string] => [q.label, q.options.find(([v]) => v === s[q.key])?.[1] ?? s[q.key]]),
      ...paramLines(data.sliders, p, s, veil),
      ...(data.toggles ?? []).filter((q) => shown(q.when, s)).map((q): [string, string] => [q.label, p[q.key] === 1 ? 'bật' : 'tắt']),
      ...(tm ? [['Mô hình', playing ? 'đang chạy' : veil ? 'đang dừng' : `đang dừng ở ${tm.label ?? 'thời gian'} ${fmtT(t)}${tm.unit ? ` ${tm.unit}` : ''}`] as [string, string]] : []),
      ...(data.readouts ?? []).filter((r) => shown(r.when, s)).filter((r) => !playing || !tm || [0.31, 0.77].every((f) => r.value(p, f * tm.max, s) === r.value(p, 0, s))).map((r): [string, string] => [r.label, r.value(p, tt, s)]),
      ...(showNote && data.note ? [['Kết luận', data.note] as [string, string]] : []),
    ],
  );
  // giọng nói đặt số: cùng đường kẹp thang như thao tác kéo trong cảnh
  useVoiceParams(id, undefined, onSet);
  const shapes = useMemo(() => data.draw(p, tt, s), [data, p, tt, s]);
  // bảng phấn: bàn tay cầm vật của mô hình (vòng cam 2D / vật kéo được 3D)
  const svgRef = useRef<SVGSVGElement>(null);
  const grab3 = useRef<Grab3 | null>(null);
  const resume = useRef(false);
  /** số tay đang cầm vật, và cảnh lúc tay đầu tiên cầm */
  const inHand = useRef({n: 0, playing: false, t: 0, lap: 0});
  const [chalkOn, setChalkOn] = useState(false);
  useEffect(() => setChalkOn(loadChalkFrame().on), []);
  const trayRef = useRef<SVGSVGElement>(null);
  const [chip, setChip] = useState('');
  const grips = gripsOf(data, s);
  useSceneGrip({
    id, data, p, s, t: tt, in3d: View3D && in3d, svg: svgRef, tray: trayRef, grab3, set: onSet, chip,
    onHold: (g, on, undo) => {
      // cầm khi mô hình chưa kịp tự chạy: buông tay mới chạy
      const waiting = !!auto.current;
      clearTimeout(auto.current);
      auto.current = 0;
      const h = inHand.current;
      if (on && !h.n) Object.assign(h, {playing: playing || waiting, t, lap});
      h.n = Math.max(0, h.n + (on ? 1 : -1));
      // còn tay khác đang cầm vật khác: đứng yên, tay cuối cùng buông ra mới chạy
      if (!on && h.n) return void (resume.current ||= !undo && g.release === 'play');
      // tay tì để viết: cảnh về đúng như trước khi tay đặt xuống
      if (undo && !resume.current) return void (setT(h.t), setLap(h.lap), setPlaying(h.playing));
      if (g.release !== 'play') {
        // vật tự chạy theo thời gian (vệ tinh, vật buộc dây): cầm thì đứng lại dưới tay, buông thì chạy tiếp
        const at = (x: number) => String(gripPoint(data, p, s, x, g));
        const moves = on && !!tm && !g.tray && at(tt) !== at(tt + 0.05 * tm.max);
        if (on) resume.current ||= waiting || (moves && playing);
        if (moves) setPlaying(false);
        if (!on && resume.current) setPlaying(true), (resume.current = false);
        return;
      }
      // cầm viên bi: về lúc chưa thả; buông tay: rơi
      if (on) setT(0), setLap(0);
      else resume.current = false;
      setPlaying(!on);
    },
  });
  // mô hình khai báo bằng dữ liệu: vòng cầm luôn hiện, chuột / bút / ngón tay kéo được ngay trên hình 2D
  const rings = chalkOn || data.view3d ? grips.filter((g) => !g.tray).map((g) => ({g, q: g.show?.(p, s, tt) ?? gripPoint(data, p, s, tt, g)})) : [];
  // "Lý thuyết": đại lượng đang chọn trong công thức → hình làm nổi vẽ chồng lên cảnh SVG (không có ở bản 3D)
  const theory = useTheory(id, data.theory);
  // chạm một đại lượng trong công thức khi đang xem 3D: tự về 2D để thấy lớp làm nổi (lớp này chỉ vẽ trên hình 2D)
  useEffect(() => {
    if (theory.active && View3D) setIn3d(false);
  }, [theory.active, View3D]);
  const marks = useMemo(() => {
    const all = theory.active ? marksOf<Shape>(theory.th as never, theory.active, {p, s, t: tt, shapes}) : [];
    return veil ? all.map((h) => (h.t === 'text' ? {...h, s: veilText(h.s, allow(veil, data.sliders, p))} : h)) : all;
  }, [theory.th, theory.active, p, s, tt, shapes, veil, data.sliders]);
  const [vw, vh] = data.viewBox;
  const readouts = data.readouts?.filter((r) => shown(r.when, s));

  const setP = (k: string, v: number) => setPs((x) => ({...x, [k]: v}));
  const play = (on: boolean) => {
    if (on && tm && t >= tm.max) setT(0);
    setPlaying(on);
  };
  useLiveModel(() => ({
    id,
    story,
    tell: data.tell && (() => tell),
    why: data.why,
    effects: () => sceneEffects(full, liveControls(data, p, s), p, s),
    // thanh trượt chỉ hiện khi chọn đúng linh kiện vẫn gọi được bằng tên; đặt nó thì chuyển "Đang xem" sang linh kiện đó
    controls: [
      ...liveControls({...data, sliders: data.sliders?.map((q) => (q.when?.[0] === 'sel' ? {...q, when: undefined} : q))}, p, s, veil).map((c) => heard?.(c) ?? c),
      ...(View3D ? [{key: 'view', label: 'Kiểu xem', kind: 'choice' as const, value: in3d ? '3d' : '2d', options: [['3d', '3D'], ['2d', '2D']] as [string, string][]}] : []),
    ],
    readouts: (readouts ?? []).map((r) => [r.label, r.value(p, tt, s)]),
    set: (k, v) => {
      if (View3D && k === 'view') return setIn3d(v === '3d');
      const q = data.sliders?.find((x) => x.key === k);
      if (q?.when?.[0] === 'sel' && !shown(q.when, s)) onSet('sel', q.when[1][0]);
      onSet(k, data.toggles?.some((x) => x.key === k) ? Number(v) : v); // khóa khai cho lời nói là lựa chọn '1' / '0'
    },
    run: tm && play,
    reset: () => (setPs(initialP(data)), setSs(initialS(data)), setT(0), setLap(0)),
  }));
  const setS = (k: string, v: string) => setSs((x) => ({...x, [k]: v}));
  const onTap = (e: React.MouseEvent<SVGSVGElement>) => {
    const m = data.tap && svgRef.current?.getScreenCTM()?.inverse();
    const hit = m && data.tap!(m.a * e.clientX + m.c * e.clientY + m.e, m.b * e.clientX + m.d * e.clientY + m.f, p, s);
    if (!hit) return;
    if (typeof hit[1] === 'string') setS(hit[0], hit[1]);
    else setP(hit[0], hit[1]);
  };
  const held = useRef<{g: Grip; dx: number; dy: number} | null>(null);
  const drag2d = data.view3d && grips.length ? {
    onPointerDown: (e: React.PointerEvent<SVGSVGElement>) => {
      const q = toView(svgRef.current, e.clientX, e.clientY);
      if (!q) return;
      const near = rings.flatMap(({g, q: at}) => (at ? [{g, dx: at[0] - q[0], dy: at[1] - q[1]}] : [])).sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))[0];
      if (!near || Math.hypot(near.dx, near.dy) > 45) return;
      held.current = near;
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => {
      const h = held.current;
      const q = h && toView(svgRef.current, e.clientX, e.clientY);
      if (h && q) for (const [k, v] of Object.entries(solveGripAll(data, p, s, [q[0] + h.dx, q[1] + h.dy], tt, h.g))) onSet(k, v);
    },
    onPointerUp: () => void (held.current = null),
    onPointerCancel: () => void (held.current = null),
    style: {touchAction: 'none'},
  } : undefined;
  const sliders = (data.sliders ?? []).filter((q) => shown(q.when, s));
  const playBtn = tm && (
    <button type="button" data-testid="scene-play" onClick={() => play(!playing)} className={`${BTN} w-16 shrink-0`}>
      {playing ? 'Dừng' : 'Chạy'}
    </button>
  );
  const bar = chalk && (
    <ChalkBar c={data} p={p} s={s} setP={setP} setS={setS}>
      {playBtn}
      <HandControl targets={float ? sliders.map((q) => ({...q, shown: paramLines([q], p, s, veil)[0][1]})) : sliders} set={onSet} initial={sliders.some((q) => q.key === grips[0]?.key) ? grips[0].key : undefined} onPick={setChip} />
      {float && <TheoryToggle state={theory} />}
    </ChalkBar>
  );
  const guide = (
    <>
      {(data.tryIt || data.see) && (
        <div className="grid gap-2 sm:grid-cols-2 text-xs leading-relaxed text-[#4B473D]" data-testid="scene-try" data-chalk-read={chalk || undefined}>
          {data.tryIt && (
            <p className="rounded-xl bg-[#A8481C]/[.07] px-3 py-2">
              <b className="block font-semibold text-[#A8481C]">Tự tay thử</b>
              {data.tryIt}
            </p>
          )}
          {data.see && (
            <p className="rounded-xl bg-[#1F7A4D]/[.07] px-3 py-2">
              <b className="block font-semibold text-[#1F7A4D]">Em sẽ thấy</b>
              {data.see}
            </p>
          )}
        </div>
      )}
      {data.note &&
        (showNote ? (
          <p data-testid="scene-note" className="rounded-xl border border-[#1D1B16]/15 bg-white px-3 py-2 text-xs leading-relaxed text-[#4B473D]">
            <b className="block font-semibold text-[#1D1B16]">Kết luận</b>
            {data.note}
          </p>
        ) : (
          <button type="button" data-testid="scene-note-toggle" onClick={() => setShowNote(true)} className={`${BTN} self-start`}>
            Xem kết luận
          </button>
        ))}
    </>
  );
  return (
    // bề rộng cố định theo khung (không co theo nội dung): số đọc đổi độ dài khi chạy làm cả khối co giãn từng nhịp, khung 3D đổi cỡ liên tục (bị xoá trắng)
    // tab Khung: cảnh to bên trái, số đo (hoặc công thức) bên phải, lời mô tả và nút trải ngang bên dưới để mô hình thấp, đặt vừa cạnh hình vẽ;
    // chỗ trống hẹp thì xếp một cột (.scene-float trong globals.css, SmartboardCanvas chọn bề rộng)
    <div className={float ? 'scene-float w-full min-w-0 items-start gap-x-4 gap-y-2.5' : 'p-4 flex w-full min-w-0 max-w-[1120px] flex-wrap items-start gap-3'} data-testid="scene-lab" data-preset={id} data-tap-all={data.tapAll}>
      <div className="flex-[3_1_320px] min-w-0 flex flex-col gap-3">
      {View3D && (
        <div className="flex gap-1 self-end" data-testid="scene-view-toggle">
          {[true, false].map((on) => (
            <button key={String(on)} type="button" aria-pressed={in3d === on} onClick={() => setIn3d(on)} className={`min-h-[30px] rounded-full border px-3.5 text-xs font-medium ${in3d === on ? 'border-[#1D1B16] bg-[#1D1B16] text-[#F3EFE6]' : 'border-[#1D1B16]/25 bg-white text-[#1D1B16]'}`}>
              {on ? '3D' : '2D'}
            </button>
          ))}
        </div>
      )}
      {View3D && in3d ? (
        <Suspense fallback={<div className={`w-full aspect-[560/340] rounded-2xl border border-[#1D1B16]/15 ${night ? 'bg-[#0B0E2A]' : 'bg-[#EEEAE0]'}`} />}>
          <VeilContext.Provider value={veil && {...veil, given: allow(veil, data.sliders, p)}}>
            {data.view3d ? <UserScene3D spec={data.view3d} p={p} t={tt} s={s} onFail={() => setIn3d(false)} onSet={onSet} grab={grab3} /> : <Scene3D id={id} p={p} t={tt} s={data.s3 ? {...s, ...data.s3} : s} onFail={() => setIn3d(false)} onSet={onSet} grab={grab3} />}
          </VeilContext.Provider>
        </Suspense>
      ) : (
      <svg ref={svgRef} {...drag2d} onClick={data.tap && onTap} data-interactive={data.tap || drag2d ? 'true' : undefined} viewBox={`0 0 ${vw} ${vh}`} className={`w-full ${data.tap ? 'cursor-pointer' : ''} rounded-2xl border ${night ? 'border-[#1B1B4B]' : 'border-[#1D1B16]/15'}`} data-testid="scene-svg" data-shapes={shapes.length} data-stage={night ? 'night' : glass ? 'glass' : 'studio'}>
        <StageBackdrop vw={vw} vh={vh} night={night} glass={glass} id={uid} />
        <g opacity={marks.length ? 0.38 : 1} style={{transition: 'opacity .15s'}}>
          <SceneShapes shapes={shapes} id={uid} vw={vw} vh={vh} night={night} />
        </g>
        {marks.length > 0 && (
          <g data-testid="theory-marks" data-count={marks.length}>
            <SceneShapes shapes={marks} id={`${uid}m`} vw={vw} vh={vh} night={night} />
          </g>
        )}
        {rings.map(({g, q}, i) => q && <GripRing key={`${g.key}${i}`} x={q[0]} y={q[1]} name={g.name} sub={i > 0} />)}
      </svg>
      )}
        {chalkOn && grips.filter((g) => g.tray).map((g) => <Tray key={g.key} svgRef={trayRef} options={trayOptions(data, g)} value={s[g.key]} name={g.name} />)}
        {theory.open && in3d && View3D && (
          <p className="rounded-xl bg-[#FFF7E0] px-3 py-2 text-xs text-[#7C3A06]" data-testid="theory-3d-note">
            Lớp làm nổi chỉ vẽ trên hình 2D, nên chạm vào đại lượng sẽ tự về 2D.{' '}
            <button type="button" className="font-semibold underline" onClick={() => setIn3d(false)}>Chuyển sang 2D</button>
          </p>
        )}
        {!float && bar}
        {!float && <DescribePanel />}
        {!chalk && <TheoryPanel state={theory} ctx={{p, s, t: tt, shapes}} params={data.sliders} />}
        {!float && guide}
      </div>

      {(tm || data.sliders?.length || data.toggles?.length || data.choices?.length || data.texts?.length || readouts?.length) && <div data-chalk-read={chalk || undefined} className={`${PANEL} flex-[2_1_260px] min-w-0 flex flex-col gap-2.5`}>
        {tm && (
          <div className="flex items-center gap-2">
            {!chalk && playBtn}
            <div className="flex-1 min-w-0">
              <Slider testid="scene-time" label={tm.label ?? 'Thời gian'} value={t} min={0} max={tm.max} step={0.05} onChange={(v) => { setPlaying(false); setLap(0); setT(v); }} fmt={(v) => (veil ? '' : `${fmtT(v)}${tm.unit ? ` ${tm.unit}` : ''}`)} />
            </div>
          </div>
        )}
        <LabelSet labels={labelsOf(data)}>
          <ControlPanel prefix="scene" c={chalk ? {sliders: data.sliders} : data} p={p} s={s} setP={setP} setS={setS} />
          {chalk && !float && sliders.length > 0 && <Readouts prefix="scene-set" items={paramLines(sliders, p, {}, veil)} />}
          {readouts && !(float && theory.open) && <Readouts prefix="scene" items={readouts.map((r) => [r.label, r.value(p, tt, s)])} />}
          <LabelFooter labels={labelsOf(data)} />
        </LabelSet>
        {!float && <TheoryToggle state={theory} />}
        {chalk && <TheoryPanel state={{...theory, open: !float || theory.open}} ctx={{p, s, t: tt, shapes}} params={data.sliders} />}
      </div>}
      {float && (
        <div className="col-span-full flex min-w-0 flex-col gap-2.5">
          <DescribePanel />
          {bar}
          {theory.open && guide}
        </div>
      )}
    </div>
  );
};
