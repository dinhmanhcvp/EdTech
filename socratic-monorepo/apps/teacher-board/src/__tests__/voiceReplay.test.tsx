/**
 * Phát lại tiếng thật (chữ tạm, chữ chốt, phương án của Chrome) qua bảng và đếm bảng LÀM đúng bao nhiêu.
 * Chỉ chạy khi đặt VOICE_REPLAY=<thư mục có heard_short.json>; kết quả ghi vào đó (replay.txt).
 * Đáp án (`WANT`) viết theo ý câu nói; câu chuẩn bằng chữ mà bảng làm sai thì kê riêng. Một phần ba số câu (chỉ số chia 3 dư 2) là bộ để dành: không in lỗi.
 */
import React, {useState} from 'react';
import {act, cleanup, render} from '@testing-library/react';
import {describe, it, vi} from 'vitest';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {preloadEngines} from '../engines/lazyEngines';
import {useVoiceFigure, type VoiceFigure} from '../hooks/useVoiceFigure';
import {layoutGeo} from '../utils/geoTools';
import type {Stroke} from '../utils/lassoGeometry';
import {clearLiveHistory, liveFind, liveState, useLiveModel, type ModelAct} from '../utils/liveModel';
import {showOnModel} from '../utils/modelQa';
import {makePresetBlueprint} from '../utils/presets';
import {liveProblem, problemModel} from '../utils/problem';
import {trialBlueprint} from '../utils/trialModel';
import {clearVoicePending, isOrder, suggestOrders, voiceOrders} from '../utils/voice/modelVoice';
import {createVoiceBuild} from '../utils/voice/voiceBuild';

type Run = {id: string; say: string; variant: string; text: string; alts: string[]; partials: [number, string][]; finalMs: number | null; endMs: number};
type Ctx = {model?: string; setup?: string[]};

const M = (model: string, ...setup: string[]): Ctx => ({model, setup});
const G = (...setup: string[]): Ctx => ({setup});
const TG = 'vẽ tam giác ABC';
const TRON = 'vẽ đường tròn tâm O bán kính 3';
const CHOP = 'vẽ hình chóp S.ABCD đáy là hình vuông';
const CN = 'vẽ hình chữ nhật ABCD';
const DC = [TG, 'kẻ đường cao AH'];
const NEM = 'một vật được ném theo phương ngang từ độ cao 20 m với vận tốc đầu 15 m/s';
const NGHIENG = 'một vật khối lượng 2 kg trượt trên mặt phẳng nghiêng góc 30 độ, hệ số ma sát 0,2, tính gia tốc';
const LOXO = 'con lắc lò xo gồm vật nhỏ khối lượng 200 g và lò xo độ cứng 50 N/m dao động điều hòa với biên độ 5 cm';
const [INC, LENS, FALL, NX] = ['PHYS_INCLINED', 'PHYS_OPTICS_LENS', 'PHYS_FREE_FALL', 'PHYS_PROJECTILE'];
const up = 'tăng góc nghiêng lên 45 độ';

const CTX: Record<string, Ctx> = {
  m01: M(INC), m02: M(INC), m03: M(LENS), m04: M(INC, up), m05: M(INC, 'tăng góc nghiêng lên 35 độ'), m06: M(INC, 'tăng góc nghiêng lên 60 độ'), m07: M(NX), m08: M(INC), m09: M(INC), m10: M(INC),
  m11: M(FALL), m12: M('PHYS_PENDULUM'), m13: M('PHYS_SPRING_HOOKE'), m14: M('PHYS_SHM'), m15: M('PHYS_WAVE_MECH'), m16: M(LENS, 'chọn thấu kính phân kì'), m17: M(LENS), m18: M(LENS, 'đưa vật ra xa thấu kính'), m19: M(LENS), m20: M('PHYS_RLC_PHASOR'),
  m21: M('PHYS_RLC_PHASOR'), m22: M('PHYS_DC_CIRCUIT'), m23: M('PHYS_DC_CIRCUIT'), m24: M(FALL), m25: M(FALL, 'chạy đi'), m26: M(FALL, 'chạy đi'), m27: M(FALL), m28: M(FALL), m29: M(INC, up), m30: M(INC, up),
  m31: M(INC, 'tăng góc nghiêng'), m32: M(INC, 'tăng góc nghiêng lên 40 độ'), m33: M(INC, 'tăng khối lượng'), m34: M(INC, 'tăng góc nghiêng'), m35: M(INC, 'giảm góc nghiêng'), m36: M(INC, 'tăng góc nghiêng lên 60 độ'), m37: M(INC, up), m38: M(INC), m39: M('CHEM_REACTION_LAB'), m40: M('CHEM_REACTION_LAB'),
  m41: M('PHYS_MOMENT_LEVER'), m42: M('PHYS_DC_CIRCUIT'), m43: M(LENS), m44: M('PHYS_EM_WAVE_3D'), m45: M(INC),

  g01: G(TG, 'gọi M là trung điểm AB'), g02: G(TG), g03: G('vẽ tam giác ABC có AB bằng 3'), g04: G(TG, 'gọi M là trung điểm AB'), g05: G(TG, 'gọi N là trung điểm BC'), g06: G(), g07: G(TG), g08: G(TG), g09: G(TG), g10: G(),
  g11: G('vẽ hình vuông ABCD tâm O'), g12: G(TRON, 'lấy điểm A trên đường tròn'), g13: G(TG, 'gọi M là trung điểm AC'), g14: G(TG, 'gọi D là trung điểm AB'), g15: G(TG, 'gọi M là trung điểm BC', 'gọi D là trung điểm AC'), g16: G(TG), g17: G(TG), g18: G(TG), g19: G(TG), g20: G(TG),
  g21: G(TG), g22: G(TG), g23: G(), g24: G(), g25: G(TG, 'gọi D là trung điểm AB', 'gọi E là trung điểm AC'), g26: G(TG, 'gọi M là trung điểm AB', 'nối M với C'), g27: G(...DC), g28: G(...DC), g29: G(...DC), g30: G(TG, 'gọi D là trung điểm AB'),
  g31: G(CN, 'nối C với D'), g32: G(...DC), g33: G(...DC), g34: G(TRON), g35: G(CN), g36: G(CHOP, 'gọi O là tâm của đáy'), g37: G(CHOP, 'gọi O là tâm của đáy'), g38: G(TG), g39: G(CHOP), g40: G(TG),
  g41: G(TG), g42: G(TRON, 'lấy điểm A trên đường tròn'), g43: G(TRON), g44: G(CHOP), g45: G(TG),

  s01: G(NEM), s02: G(NGHIENG), s03: G(NGHIENG), s04: G(NEM), s05: G('thả rơi tự do một vật từ độ cao 45 m so với mặt đất'), s06: G(NGHIENG), s07: G(NEM), s08: G(LOXO), s09: G(LOXO), s10: G('con lắc đơn có chiều dài 1 m dao động tại nơi có g = 9,8 m/s²'),
  s11: G('vật sáng AB cao 2 cm đặt trước thấu kính hội tụ tiêu cự 10 cm và cách thấu kính 30 cm'), s12: G('mạch điện gồm R1 = 10 ôm mắc nối tiếp với R2 = 20 ôm vào hiệu điện thế 12 V'), s13: G('một ô tô chuyển động nhanh dần đều từ trạng thái nghỉ với gia tốc 2 m/s² trong 10 giây'), s14: G('kéo một vật khối lượng 5 kg trên mặt sàn nằm ngang bằng lực 15 N, hệ số ma sát 0,2'), s15: G('thả rơi tự do một vật từ độ cao 45 m, lấy g = 10 m/s²'), s16: G('một ô tô đi quãng đường 1 km với vận tốc 36 km/h'), s17: G('hai điện tích q1 = 4 µC và q2 = -3 µC đặt cách nhau 10 cm trong chân không'), s18: G('một khối khí ở nhiệt độ 17 độ C thể tích 10 lít được nung nóng đẳng tích đến 127 độ C'), s19: G('một đu quay đường kính 10 m quay đều mỗi vòng hết 8 giây'), s20: G('hòa tan 5,85 g NaCl vào nước thành 500 ml dung dịch'),
};

/** câu chuẩn viết như máy chép đúng: tên điểm đọc rời thì viết liền */
const written = (s: string) => s.replace(/(?<![\p{L}])(\p{Lu}) (?=\p{Lu}(?![\p{L}]))/gu, '$1');

// ------------------------------------------------------------------ bảng thu nhỏ: nối như SmartboardCanvas
type Board = {figure: VoiceFigure; strokes: Stroke[]; open(bp: unknown): void; bp: {templateId?: string; meta?: Record<string, unknown>} | null; undo(): void; zoom: number};
let board: Board;
const Harness: React.FC = () => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [past, setPast] = useState<Stroke[][]>([]);
  const [bp, open] = useState<Board['bp']>(null);
  const [zoom, setZoom] = useState(1);
  const [panel, setPanel] = useState<string | null>(null);
  let n = strokes.length;
  const boardUndo = () => {
    if (!past.length) return;
    setStrokes(past[past.length - 1]);
    setPast((u) => u.slice(0, -1));
  };
  const figure = useVoiceFigure({
    strokes,
    setStrokes,
    saveToUndo: () => setPast((u) => [...u, strokes]),
    boardUndo,
    insert: (scene, source, at, replace) => {
      setPast((u) => [...u, strokes]);
      const L0 = layoutGeo(scene, scene.parts.length - 1, at);
      const origin = {x: 2 * at.x - L0.ax, y: 2 * at.y - L0.ay};
      const L = layoutGeo(scene, scene.parts.length - 1, origin);
      const id = `g${++n}-${Math.random().toString(36).slice(2, 6)}`;
      setStrokes((p) => [...p.filter((s) => s.id !== replace), {id, points: [{x: L.ax, y: L.ay}], color: '#000', width: 3, typeset: {latex: '', text: scene.title, size: 20, w: L.w, h: L.h}, shape: {kind: 'solid', title: scene.title, sketch: L.sketch, geo: {scene, upTo: scene.parts.length - 1, origin, source}}} as Stroke]);
      return id;
    },
    apply: (id, scene) => setStrokes((p) => p.map((s) => (s.id === id ? {...s, shape: {...s.shape!, geo: {...s.shape!.geo!, scene}}} : s))),
    spin: () => undefined,
    panelId: panel,
    openPanel: setPanel,
    ctl: null,
    solid: bp?.templateId === 'GEO_SOLID' ? (bp.meta as {solid: string}) : null,
    closeModel: () => open(null),
    area: () => ({x0: 10, y0: 60, x1: 1190, y1: 640}),
  });
  useLiveModel(() => ({id: 'khung-bang', board: true, ...(bp && {move: () => undefined, zoom: (k: number) => setZoom((z) => Number((z * k).toFixed(2)))})}));
  board = {figure, strokes, open: (b) => open(b as Board['bp']), bp, undo: boardUndo, zoom};
  return bp ? <SimulationWidget key={`${bp.templateId}-${String(bp.meta?.voice ?? '')}`} blueprint={bp as never} /> : null;
}// ------------------------------------------------------------------ đáp án: viết theo ý câu nói, không theo mã
type Fig = {title: string; pts: Record<string, number[]>; edges: string[][]; aux: unknown[][]; marks: unknown; circles: {r: number}[]};
type Snap = {model: string | null; told: string | null; controls: string[]; figures: Fig[]; zoom: number; extra: string[]};
type Want = (a: Snap, b: Snap) => boolean;
const val = (s: Snap, label: string) => Number(s.controls.find((c) => c.slice(0, c.lastIndexOf('=')).includes(label))?.split('=').pop() ?? NaN);
const ctl = (label: string, ok: (now: number, was: number) => boolean): Want => (a, b) => ok(val(a, label), val(b, label));
const is = (label: string, v: number) => ctl(label, (x) => Math.abs(x - v) < 0.011);
const more = (label: string) => ctl(label, (x, w) => x > w);
const less = (label: string) => ctl(label, (x, w) => x < w);
const ran = (on: boolean): Want => (a) => a.extra.includes(JSON.stringify({do: 'run', on}));

const fig = (s: Snap) => s.figures[s.figures.length - 1];
const sub = (p: number[], q: number[]) => p.map((x, i) => x - q[i]);
const dot = (p: number[], q: number[]) => p.reduce((t, x, i) => t + x * q[i], 0);
const len = (p: number[]) => Math.sqrt(dot(p, p));
const near = (x: number, y: number) => Math.abs(x - y) < 0.05;
/** hình cuối cùng thỏa `ok`, đủ các điểm `names` */
const geo = (names: string, ok: (p: Record<string, number[]>, f: Fig, d: (x: string, y: string) => number, was?: Fig) => boolean): Want => (a, b) => {
  const f = fig(a);
  return !!f && [...names].every((n) => f.pts[n]) && ok(f.pts, f, (x, y) => len(sub(f.pts[x], f.pts[y])), fig(b));
};
const segs = (f: Fig) => [...f.edges, ...f.aux] as string[][];
const seg = (f: Fig, x: string, y: string) => segs(f).some(([u, v]) => (u === x && v === y) || (u === y && v === x));
const perp = (p: number[], q: number[]) => Math.abs(dot(p, q)) < 0.05 * len(p) * len(q) + 1e-9;
const para = (p: number[], q: number[]) => near(Math.abs(dot(p, q)), len(p) * len(q));
const angle = (p: Record<string, number[]>, a: string, b: string, c: string) => (Math.acos(dot(sub(p[a], p[b]), sub(p[c], p[b])) / len(sub(p[a], p[b])) / len(sub(p[c], p[b]))) * 180) / Math.PI;
const on = (p: number[], a: number[], b: number[]) => para(sub(p, a), sub(b, a));
/** đoạn vẽ thêm song song / vuông góc với hướng `v`, đường của nó đi qua `at` */
const lineAt = (f: Fig, at: number[], v: number[], how: typeof perp) => segs(f).some(([x, y]) => how(sub(f.pts[x], f.pts[y]), v) && on(at, f.pts[x], f.pts[y]));
const added = (f: Fig, was: Fig) => Object.keys(f.pts).filter((n) => !was?.pts[n]);
const told = (yes: string[], no: string[] = []): Want => (a) => {
  const t = (a.told ?? '').split('Mô hình không dùng')[0];
  const has = (v: string) => new RegExp(`(?<![\\d,])${v}(?![\\d,\\p{L}/])`, 'u').test(t);
  return yes.every(has) && !no.some(has);
};

/** null = mô hình không có điều khiển ấy, không chấm */
const WANT: Record<string, Want | null> = {
  m01: is('Góc nghiêng', 40), m02: less('Khối lượng'), m03: is('Loại thấu kính', -1), m04: is('Góc nghiêng', 30), m05: is('Góc nghiêng', 40), m06: ctl('Góc nghiêng', (x, w) => x < w && x > 30), m07: is('Vận tốc đầu', 20), m08: is('Khối lượng', 5), m09: is('ma sát', 0.3), m10: is('ma sát', 0),
  m11: is('Độ cao thả', 10), m12: is('Chiều dài dây', 4), m13: is('k₁', 50), m14: more('Biên độ A'), m15: less('Tần số'), m16: is('Loại thấu kính', 1), m17: less('Khoảng cách vật'), m18: more('Khoảng cách vật'), m19: is('Tiêu cự', 180), m20: is('Điện trở (R)', 100),
  m21: is('Điện áp', 20), m22: null, m23: null, m24: ran(true), m25: ran(false), m26: ran(true), m27: null, m28: null, m29: is('Góc nghiêng', 30), m30: is('Góc nghiêng', 30),
  m31: ctl('Góc nghiêng', (x) => x < 30), m32: is('Góc nghiêng', 45), m33: null, m34: more('Góc nghiêng'), m35: less('Góc nghiêng'), m36: less('Góc nghiêng'), m37: is('Góc nghiêng', 30), m38: is('Góc nghiêng', 60), m39: is('Nhiệt độ', 80), m40: more('Nồng độ'),
  m41: null, m42: null, m43: null, m44: null, m45: (a) => a.zoom > 1,

  g01: geo('MC', (_p, f) => seg(f, 'M', 'C')), g02: geo('AH', (p, f) => seg(f, 'A', 'H') && perp(sub(p.A, p.H), sub(p.B, p.C))), g03: geo('AB', (_p, _f, d) => near(d('A', 'B'), 5)), g04: geo('ABN', (p, _f, d) => !p.M && near(d('A', 'N'), d('N', 'B'))), g05: geo('ABC', (p) => !p.N), g06: geo('ABC', (_p, f) => seg(f, 'A', 'B') && seg(f, 'B', 'C')), g07: geo('AM', (_p, f, d) => seg(f, 'A', 'M') && near(d('B', 'M'), d('M', 'C'))),
  g08: geo('ABC', (p, f, _d, w) => added(f, w!).some((n) => seg(f, 'B', n) && near(angle(p, 'A', 'B', n) / 10, angle(p, n, 'B', 'C') / 10))), g09: geo('M', (_p, _f, d) => near(d('B', 'M'), d('M', 'C')) && near(d('B', 'M') * 2, d('B', 'C'))), g10: geo('O', (_p, f) => f.circles.some((c) => near(c.r, 3))),
  g11: geo('AO', (_p, f) => seg(f, 'A', 'O')), g12: geo('AO', (p, f) => lineAt(f, p.A, sub(p.A, p.O), perp)), g13: geo('ABM', (p, f) => segs(f).some(([x, y]) => (x === 'M' || y === 'M') && perp(sub(p[x], p[y]), sub(p.A, p.B)) && on(p[x === 'M' ? y : x], p.A, p.B))), g14: geo('BCD', (p, f) => lineAt(f, p.D, sub(p.B, p.C), para)),
  g15: geo('AMBDI', (p) => on(p.I, p.A, p.M) && on(p.I, p.B, p.D)), g16: geo('AB', (p, f) => segs(f).some(([x, y]) => [x, y].every((n) => on(p[n], p.A, p.B)) && [x, y].some((n) => len(sub(p[n], p.A)) > len(sub(p.B, p.A)) + 0.05))), g17: geo('E', (p, _f, d) => on(p.E, p.A, p.C) && near(d('A', 'E') + d('E', 'C'), d('A', 'C'))), g18: geo('ABC', (p) => near(angle(p, 'B', 'A', 'C') / 10, 6)), g19: geo('BC', (_p, _f, d) => near(d('B', 'C'), 8)), g20: geo('ABC', (p) => near(angle(p, 'B', 'A', 'C') / 10, 9)),
  g21: geo('ABC', (_p, _f, d) => near(d('A', 'B'), d('A', 'C'))), g22: geo('ABC', (_p, _f, d) => near(d('A', 'B'), d('A', 'C')) && near(d('A', 'B'), d('B', 'C'))), g23: geo('ABCD', (p) => near(angle(p, 'D', 'A', 'B') / 10, 9) && near(angle(p, 'A', 'B', 'C') / 10, 9)), g24: geo('ABCD', (_p, _f, d) => near(d('A', 'B'), d('B', 'C')) && near(d('C', 'D'), d('D', 'A')) && near(d('A', 'B'), d('C', 'D'))), g25: geo('DE', (_p, f) => seg(f, 'D', 'E')),
  g26: geo('MC', (_p, f) => !seg(f, 'M', 'C')), g27: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g28: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g29: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g30: geo('E', (p) => !p.D), g31: geo('BD', (_p, f) => seg(f, 'B', 'D')), g32: geo('ABC', (_p, f) => !seg(f, 'A', 'H')), g33: geo('AK', (p, f) => !p.H && seg(f, 'A', 'K')), g34: geo('O', (_p, f) => f.circles.some((c) => near(c.r, 4))), g35: geo('AC', (_p, f) => seg(f, 'A', 'C')),
  g36: geo('SO', (_p, f) => seg(f, 'S', 'O')), g37: geo('OHSC', (p, f) => seg(f, 'O', 'H') && on(p.H, p.S, p.C) && perp(sub(p.O, p.H), sub(p.S, p.C))), g38: geo('ABC', (_p, f, _d, w) => JSON.stringify(f) !== JSON.stringify(w)), g39: geo('SBC', (_p, f, _d, w) => JSON.stringify(f) !== JSON.stringify(w)), g40: geo('AB', (p, f) => lineAt(f, p.A.map((x, i) => (x + p.B[i]) / 2), sub(p.A, p.B), perp)),
  g41: geo('ABN', (p, _f, d) => on(p.N, p.A, p.B) && near(d('A', 'N'), 2 * d('N', 'B'))), g42: geo('ADO', (_p, f, d) => seg(f, 'A', 'D') && near(d('A', 'D'), 2 * d('A', 'O'))), g43: geo('BEO', (_p, f, d) => seg(f, 'B', 'E') && near(d('B', 'O'), d('E', 'O'))), g44: geo('SABC', (p, f) => segs(f).some(([x, y]) => (x === 'S' || y === 'S') && perp(sub(p[x], p[y]), sub(p.A, p.B)) && perp(sub(p[x], p[y]), sub(p.B, p.C)))), g45: (a) => !a.figures.length,

  s01: told(['20 m/s'], ['15 m/s']), s02: told(['3 kg'], ['2 kg']), s03: told(['45°'], ['30°']), s04: told(['20 m/s'], ['15 m/s']), s05: told(['25 m'], ['45 m']), s06: told(['0,1'], ['0,2']), s07: told(['12 m/s']), s08: told(['100 N/m'], ['50 N/m']), s09: told(['4 cm'], ['5 cm']), s10: told(['1,5 m']),
  s11: told(['15 cm', '30 cm'], ['10 cm']), s12: told(['30 Ω', '10 Ω'], ['20 Ω']), s13: told(['5 s'], ['10 s']), s14: (a, b) => told(['50 N'], ['15 N'])(a, b) && val(a, 'ma sát') !== 0, s15: told(['9,8 m/s²'], ['10 m/s²']), s16: told(['2 km'], ['1 km']), s17: told(['2 µC', '10 cm'], ['4 µC']), s18: told(['27 °C'], ['17 °C']), s19: told(['6 m'], ['10 m']), s20: told(['250 ml'], ['500 ml']),
};

;

const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 100) / 100 : Array.isArray(v) ? v.map(round) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, round(x)])) : v);

let extra: string[] = [];
/** ảnh chụp mọi thứ trên bảng mà thầy cô nhìn thấy */
function snapshot(): string {
  const st = liveState();
  const meta = board.bp?.meta;
  return JSON.stringify(round({
    model: board.bp?.templateId ?? null,
    told: meta?.told ?? null,
    controls: st?.controls.map((c) => `${c.label}=${c.value}`) ?? [],
    figures: board.strokes.map((s) => {
      const c = s.shape?.geo?.scene;
      return c && {title: c.title, pts: c.pts, edges: c.edges, aux: c.aux, marks: c.marks, faces: c.faces, polys: c.polys, circles: c.circles, sections: c.sections, rot: c.rot, net: c.net};
    }),
    zoom: board.zoom,
    extra,
  }));
}

const tick = async (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** một lần chạm mic; trả về vb và cờ đã tắt */
function session() {
  let stopped = false;
  let lastActs: ModelAct[] = [];
  const stop = () => {
    stopped = true;
    vb.dispose();
  };
  const run = (text: string): boolean => {
    const o = voiceOrders(text, liveState(), liveFind, lastActs);
    if (process.env.TRACE) (globalThis as any).__log?.(`order «${text}» ${JSON.stringify(o)} @${Date.now()}`);
    if (!o) return false;
    if ('say' in o) (extra.push(`đọc:${o.say}`), stop());
    else if ('story' in o) (extra.push(`story:${o.story}`), stop());
    else {
      lastActs = o.acts;
      // việc không đổi điều khiển nào thì ghi lại để so (chạy, dừng, đặt lại, làm nổi)
      for (const a of o.acts) if (a.do === 'run' || a.do === 'mark' || a.do === 'turn') extra.push(JSON.stringify(a));
      void showOnModel(o.acts, false);
    }
    return true;
  };
  const vb = createVoiceBuild({
    getOpenId: () => board.bp?.templateId,
    hint: (t) => {
      const st = liveState();
      return st ? suggestOrders(t, st) : [];
    },
    isOrder: (t) => isOrder(t, liveState(), liveFind, lastActs),
    order: run,
    geo: {
      hear: (t) => (board.bp && board.bp.templateId !== 'GEO_SOLID' && isOrder(t, liveState(), liveFind, lastActs) ? null : board.figure.hear(t)),
      draw: (h, t) => board.figure.draw(h, t),
      act: (a, s) => board.figure.act(a, s),
      drop: () => board.figure.drop(),
      commit: () => board.figure.commit(),
      moved: () => board.figure.moved(),
    },
    ask: (t) => (extra.push(`hỏi:${t}`), stop()),
    openTemplate: (id) => board.open(makePresetBlueprint(id)),
    openNamed: (t) => void extra.push(`mở:${t}`),
    problem: problemModel,
    live: liveProblem,
    openProblem: (bp) => board.open(bp),
    banner: (m: string) => void (process.env.TRACE && (globalThis as any).__log?.(`banner ${m}`)),
    deliver: (t) => {
      if (!stopped && !run(t)) (extra.push(`giao:${t}`), stop());
    },
    finish: (n) => n !== null && !stopped && stop(),
  });
  vb.start();
  board.figure.start();
  return {vb, stopped: () => stopped};
}

/** dựng cảnh cho một câu rồi phát; trả chuỗi ảnh chụp theo thời gian (ms tính từ lúc dứt tiếng) */
async function play(ctx: Ctx, heard: Pick<Run, 'text' | 'alts' | 'partials' | 'finalMs' | 'endMs'>) {
  cleanup();
  clearLiveHistory();
  clearVoicePending();
  extra = [];
  render(<Harness />);
  if (ctx.model) await act(async () => board.open(trialBlueprint(ctx.model!)));
  await tick(100);
  const s = session();
  for (const line of ctx.setup ?? []) {
    await act(async () => s.vb.partial(line));
    await tick(300);
    await act(async () => s.vb.final(line));
    await tick(3000);
  }
  extra = [];
  const before = snapshot();
  if (process.env.TRACE) (globalThis as any).__log = (m: string) => require('node:fs').appendFileSync(`${process.env.VOICE_REPLAY}/trace.txt`, `   ${m} rel=${Date.now()}\n`);
  const events: [number, () => void][] = heard.partials.filter(([ms]) => heard.finalMs === null || ms < heard.finalMs).map(([ms, t]) => [ms, () => s.vb.partial(t)]);
  if (heard.finalMs !== null) events.push([heard.finalMs, () => s.vb.final(heard.text, heard.alts)]);
  let now = events[0]?.[0] ?? 0;
  const seen: [number, string][] = [];
  const look = () => {
    const x = snapshot();
    if (x !== (seen[seen.length - 1]?.[1] ?? before)) seen.push([now - heard.endMs, x]);
  };
  const to = async (ms: number) => {
    while (now < ms) {
      const d = Math.min(100, ms - now);
      await tick(d);
      now += d;
      look();
    }
  };
  for (const [ms, f] of events) {
    await to(ms);
    if (s.stopped()) break;
    await act(async () => f());
    look();
  }
  await to((heard.finalMs ?? heard.endMs + 3000) + 9000);
  s.vb.dispose();
  return {before, after: seen[seen.length - 1]?.[1] ?? before, seen};
}

const diff = (a: string, b: string) => {
  const x = JSON.parse(a);
  const y = JSON.parse(b);
  const out: string[] = [];
  for (const k of Object.keys(y)) {
    if (JSON.stringify(x[k]) === JSON.stringify(y[k])) continue;
    if (k === 'controls') out.push(...(y[k] as string[]).filter((c) => !x[k].includes(c)));
    else if (k === 'figures') out.push(`hình: ${(y[k] as Fig[]).map((f) => f && `${f.title} ${Object.keys(f.pts).join('')} thêm=${JSON.stringify(f.aux)}`)}`);
    else out.push(`${k}=${JSON.stringify(y[k]).slice(0, 160)}`);
  }
  return out.join('; ') || 'KHÔNG ĐỔI';
};
const dir = process.env.VOICE_REPLAY;
describe('phát lại tiếng thật', () => {
  it.skipIf(!dir)('đo', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('node:fs');
    const only = process.env.ONLY?.split(',');
    const runs = (JSON.parse(fs.readFileSync(`${dir}/heard_short.json`, 'utf8')) as Run[]).filter((r) => !only || only.includes(r.id));
    // đo từng phần cho mỗi lượt chạy ngắn (SHARD=k/n), rồi gộp (MERGE=1)
    const [shard, of] = (process.env.SHARD ?? '0/1').split('/').map(Number);
    const mine = process.env.MERGE ? [] : runs.filter((r) => Object.keys(CTX).indexOf(r.id) % of === shard);
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 30));
    await preloadEngines();
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance']});
    const ids = [...new Set(runs.map((r) => r.id))];
    const all = Object.keys(CTX);
    const held = (id: string) => all.indexOf(id) % 3 === 2;
    const good = (id: string, after: string, before: string) => WANT[id]!(JSON.parse(after), JSON.parse(before));
    const truth = new Map<string, {note: string; ok: boolean}>();
    for (const id of new Set(mine.map((r) => r.id))) {
      if (!WANT[id]) continue;
      const say = written(runs.find((r) => r.id === id)!.say);
      const r = await play(CTX[id], {text: say, alts: [], partials: [[700, say]], finalMs: 1300, endMs: 1000});
      truth.set(id, {note: `${id} «${say}» ${diff(r.before, r.after)}`, ok: good(id, r.after, r.before)});
    }
    type Row = {r: Run; good: boolean; ms: number | null; got: string};
    const rows: Row[] = [];
    for (const r of mine) {
      if (!WANT[r.id]) continue;
      const p = await play(CTX[r.id], r);
      let from = p.seen.length;
      while (from > 0 && good(r.id, p.seen[from - 1][1], p.before)) from--;
      const ok = good(r.id, p.after, p.before);
      if (process.env.TRACE) fs.appendFileSync(`${dir}/trace.txt`, `${r.id} ${r.variant} ${JSON.stringify(r.partials)} final ${r.finalMs}\n${p.seen.map(([at, x]) => `  ${at}: ${diff(p.before, x)}`).join('\n')}\n`);
      rows.push({r, good: ok, ms: ok && from < p.seen.length ? p.seen[from][0] : null, got: diff(p.before, p.after)});
    }
    if (process.env.SHARD) return fs.writeFileSync(`${dir}/rows_${shard}.json`, JSON.stringify({rows, truth: [...truth]}));
    if (process.env.MERGE) {
      for (const f of (fs.readdirSync(dir) as string[]).filter((n) => /^rows_\d+\.json$/.test(n))) {
        const part = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
        rows.push(...part.rows);
        for (const [id, t] of part.truth) truth.set(id, t);
      }
    }
    const table = (set: Row[], name: string) => {
      const line = (label: string, list: Row[]) => {
        const times = list.flatMap((x) => (x.ms === null ? [] : [x.ms])).sort((a, b) => a - b);
        const at = (p: number) => times[Math.min(times.length - 1, Math.floor(p * times.length))];
        return `${label}: ${list.filter((x) => x.good).length}/${list.length}${times.length ? ` · làm sau dứt tiếng giữa ${at(0.5)} ms, p90 ${at(0.9)} ms` : ''}`;
      };
      const q = set.filter((x) => truth.get(x.r.id)!.ok);
      return [`== ${name}`, line('TỔNG', set), line('khi câu chuẩn làm được', q), ...['clean', 'fast', 'noise'].map((v) => line(v, set.filter((x) => x.r.variant === v))), ...['m', 'g', 's'].map((k) => line(k, set.filter((x) => x.r.id[0] === k)))];
    };
    const dev = rows.filter((x) => !held(x.r.id));
    const wrong = [...truth].filter(([, t]) => !t.ok);
    fs.writeFileSync(`${dir}/replay.txt`, [
      ...table(dev, 'BỘ SỬA'), ...table(rows.filter((x) => held(x.r.id)), 'BỘ ĐỂ DÀNH'),
      `== không chấm (mô hình không có điều khiển): ${ids.filter((id) => !WANT[id]).join(' ')}`,
      `== câu chuẩn bảng làm sai: ${wrong.length} (để dành ${wrong.filter(([id]) => held(id)).length})`, ...wrong.filter(([id]) => !held(id)).map(([, t]) => t.note),
      '== SAI bộ sửa', ...dev.filter((x) => !x.good && truth.get(x.r.id)!.ok).map((x) => `${x.r.id} ${x.r.variant} «${x.r.text}» → ${x.got}`),
    ].join('\n'));
    vi.useRealTimers();
  }, 1200000);
});
