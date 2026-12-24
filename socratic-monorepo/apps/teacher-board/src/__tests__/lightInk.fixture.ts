/** Hình quang học ghép vẽ tay: mỗi hình một cách ghép, kèm điều phải đọc ra. */
import type {Ink} from './circuitInk.fixture';
import {sketchPad} from './drawnInk.fixture';

type Q = ReturnType<typeof sketchPad>;
type V = [number, number];
const conv = (q: Q, x: number, h = 110): Ink[] => [q.line([x, 300 - h], [x, 300 + h]), q.head(x, 300 - h, 0, -1), q.head(x, 300 + h, 0, 1)];
const div = (q: Q, x: number, h = 110): Ink[] => [q.line([x, 300 - h], [x, 300 + h]), q.head(x, 300 - h, 0, 1), q.head(x, 300 + h, 0, -1)];
const oval = (q: Q, x: number, h = 110): Ink => q.curve(...Array.from({length: 61}, (_, i): V => [x + 0.2 * h * Math.cos((i / 60) * 2 * Math.PI), 300 + h * Math.sin((i / 60) * 2 * Math.PI)]));
const axis = (q: Q, x0 = 50, x1 = 720): Ink => q.line([x0, 300], [x1, 300]);
/** gạch chéo ở lưng gương, từ p tới e, chĩa theo (dx, dy) */
const marks = (q: Q, p: V, e: V, dx: number, dy: number): Ink[] => {
  const n = Math.round(Math.hypot(e[0] - p[0], e[1] - p[1]) / 24);
  return Array.from({length: n}, (_, i) => q.small(p[0] + ((e[0] - p[0]) * (i + 0.5)) / n, p[1] + ((e[1] - p[1]) * (i + 0.5)) / n, dx, dy));
};
const bowl = (q: Q, x: number, k: number, h = 120): Ink[] => {
  const at = (v: number): V => [x - k * 34 * v * v, 300 + v * h];
  return [q.curve(...Array.from({length: 31}, (_, i): V => at((i / 30) * 2 - 1))), ...Array.from({length: 9}, (_, i) => q.small(...at(((i + 0.5) / 9) * 2 - 1), 13, -9))];
};
/** tia có mũi tên giữa đường */
const ray = (q: Q, a: V, b: V): Ink[] => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m = 0.55;
  return [q.line(a, b), q.head(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, (b[0] - a[0]) / L, (b[1] - a[1]) / L)];
};

/** [vẽ, dấu hiệu phải đọc ra] */
export const LIGHTS: Record<string, [(q: Q) => Ink[], string]> = {
  'hai thấu kính hội tụ': [(q) => [axis(q), ...conv(q, 280), ...conv(q, 520), ...q.arrow(130, 300, 130, 235)], 'L+ L+ >'],
  'hội tụ rồi phân kì, có tia sáng': [(q) => [axis(q), ...conv(q, 300), ...div(q, 460), ...q.arrow(150, 300, 150, 230), q.line([150, 230], [300, 230], [460, 330], [640, 400]), q.line([150, 230], [460, 370], [640, 440])], 'L+ L- >'],
  'hai kính vẽ dẹt': [(q) => [axis(q), oval(q, 290), oval(q, 500), ...q.arrow(120, 300, 120, 240)], 'L+ L+ >'],
  'ba thấu kính': [(q) => [axis(q), ...conv(q, 230, 90), ...div(q, 390, 90), ...conv(q, 550, 90), ...q.arrow(110, 300, 110, 240)], 'L+ L- L+ >'],
  'thấu kính ghép gương phẳng': [(q) => [axis(q, 50, 600), ...conv(q, 330), q.line([580, 180], [580, 420]), ...marks(q, [580, 180], [580, 420], 13, -9), ...q.arrow(150, 300, 150, 230)], 'L+ G0 >'],
  'gương cầu lõm': [(q) => [axis(q, 60, 600), ...bowl(q, 590, 1), ...q.arrow(200, 300, 200, 220), q.small(430, 293, 0, 14)], 'G+ >'],
  'gương cầu lồi': [(q) => [axis(q, 60, 660), ...bowl(q, 480, -1), ...q.arrow(200, 300, 200, 220)], 'G- >'],
  'lăng kính, tia tới': [(q) => [...q.tri([380, 100], [240, 340], [520, 340]), ...ray(q, [110, 290], [312, 216])], 'tri'],
  'lăng kính đủ tia': [(q) => [...q.tri([380, 100], [240, 340], [520, 340]), ...ray(q, [110, 290], [312, 216]), q.line([312, 216], [440, 206]), ...ray(q, [440, 206], [630, 270])], 'tri'],
  'lăng kính vuông cân, phản xạ toàn phần': [(q) => [...q.tri([240, 120], [240, 400], [520, 400]), ...ray(q, [80, 220], [240, 220]), q.line([240, 220], [340, 220]), ...ray(q, [340, 220], [340, 520])], 'tri'],
  'bản mặt song song': [(q) => [...q.box(360, 290, 420, 130), ...ray(q, [180, 90], [290, 225]), q.line([290, 225], [350, 355]), ...ray(q, [350, 355], [450, 480])], 'box'],
  'bản mặt song song không khép': [(q) => [q.line([120, 220], [600, 220]), q.line([120, 350], [600, 350]), ...ray(q, [180, 90], [290, 220]), q.line([290, 220], [350, 350]), ...ray(q, [350, 350], [460, 480])], 'box'],
  'khối bán trụ': [(q) => [q.curve(...Array.from({length: 41}, (_, i): V => [340 + 140 * Math.cos((i * Math.PI) / 40), 260 + 140 * Math.sin((i * Math.PI) / 40)]), ...Array.from({length: 20}, (_, i): V => [200 + 14 * (i + 1), 260])), ...ray(q, [190, 480], [250, 368]), q.line([250, 368], [340, 260]), ...ray(q, [340, 260], [520, 150])], 'half'],
  'hai gương vuông góc': [(q) => [q.line([160, 420], [560, 420]), ...marks(q, [160, 420], [560, 420], -9, 13), q.line([160, 420], [160, 100]), ...marks(q, [160, 420], [160, 100], -13, 9), ...ray(q, [430, 160], [270, 420]), q.line([270, 420], [160, 240]), ...ray(q, [160, 240], [300, 50])], '2 gương α'],
  'hai gương song song': [(q) => [q.line([120, 400], [580, 400]), ...marks(q, [120, 400], [580, 400], -9, 13), q.line([200, 200], [640, 200]), ...marks(q, [200, 200], [640, 200], 9, -13), ...ray(q, [60, 220], [190, 400]), q.line([190, 400], [335, 200], [480, 400])], '2 gương'],
};
export const lightSign = (f?: {kind: string}): string => {
  const q = f as unknown as {kind: string; pieces: {t: string; sign: number}[]; side: number; shape: string[]; plates: unknown[]; num: Record<string, number>};
  if (q?.kind === 'bench') return `${q.pieces.map((g) => `${g.t === 'lens' ? 'L' : 'G'}${g.sign > 0 ? '+' : g.sign < 0 ? '-' : '0'}`).join(' ')} ${q.side > 0 ? '>' : '<'}`;
  if (q?.kind === 'path') return [...q.shape, ...(q.plates.length ? [`${q.plates.length} gương`] : []), ...('al' in q.num ? ['α'] : [])].join(' ');
  return q?.kind ?? 'không nhận';
};
