/** Các hình vẽ tay giả lập (rung, hụt, quá tay) cho bộ đọc hình Vật lí, Hóa học, Sinh học. */
import {pen, type Ink} from './circuitInk.fixture';

type V = [number, number];
const PI = Math.PI;
export function sketchPad(seed: number, k = 1) {
  const p = pen(seed, 1.6 * k, 6 * k);
  const rnd = (() => {
    let s = seed * 104729 + 7;
    return () => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1;
  })();
  const {line, curve, ring, box} = p;
  const small = (x: number, y: number, dx: number, dy: number): Ink => ({points: Array.from({length: 6}, (_, i) => ({x: x + (dx * i) / 5 + rnd() * 0.6, y: y + (dy * i) / 5 + rnd() * 0.6}))});
  const tri = (...v: V[]): Ink[] => (seed % 3 ? [line(...v, v[0])] : v.map((a, i) => line(a, v[(i + 1) % v.length])));
  const hatch = (x0: number, x1: number, y: number): Ink[] => Array.from({length: Math.round((x1 - x0) / 25)}, (_, i) => small(x0 + 8 + i * 25, y, 9, -13));
  const head = (x: number, y: number, dx: number, dy: number, s = 13): Ink => {
    const [nx, ny] = [-dy, dx];
    const q: V[] = [[x - dx * s + nx * s * 0.7, y - dy * s + ny * s * 0.7], [x, y], [x - dx * s - nx * s * 0.7, y - dy * s - ny * s * 0.7]];
    return {points: [0, 1].flatMap((i) => Array.from({length: 5}, (_, j) => ({x: q[i][0] + ((q[i + 1][0] - q[i][0]) * j) / 4, y: q[i][1] + ((q[i + 1][1] - q[i][1]) * j) / 4}))).concat([{x: q[2][0], y: q[2][1]}])};
  };
  const arrow = (x0: number, y0: number, x1: number, y1: number): Ink[] => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    return [line([x0, y0], [x1, y1]), head(x1, y1, (x1 - x0) / L, (y1 - y0) / L)];
  };
  const zig = (x0: number, y0: number, x1: number, y1: number, n = 7, a = 14): Ink => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
    const v: V[] = [[x0, y0]];
    for (let i = 0; i < 2 * n; i++) {
      const t = 0.08 + (0.84 * (i + 0.5)) / (2 * n);
      const s = i % 2 ? a : -a;
      v.push([x0 + ux * L * t - uy * s, y0 + uy * L * t + ux * s]);
    }
    return line(...v, [x1, y1]);
  };
  const loopCoil = (x0: number, y0: number, x1: number, y1: number, n = 6, a = 15): Ink => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
    return curve(...Array.from({length: 121}, (_, i): V => {
      const t = i / 120;
      const w = 2 * PI * n * t;
      const s = L * t + 9 * (1 - Math.cos(w)) * (t < 0.98 ? 1 : 0);
      return [x0 + ux * s - uy * a * Math.sin(w), y0 + uy * s + ux * a * Math.sin(w)];
    }));
  };
  const wave = (x0: number, x1: number, y: number, a = 5): Ink => curve(...Array.from({length: 60}, (_, i): V => [x0 + ((x1 - x0) * i) / 59, y + a * Math.sin((i / 59) * PI * 8)]));
  return {...p, small, tri, hatch, head, arrow, zig, loopCoil, wave, rnd, box, ring};
}

export const MECH: Record<string, (s: number) => Ink[]> = {
  lever: (s) => {
    const q = sketchPad(s);
    return [q.line([100, 300], [600, 300]), ...q.tri([300, 300], [270, 345], [330, 345]), ...q.box(140, 272, 60, 50), ...q.box(560, 265, 80, 66)];
  },
  leverHang: (s) => {
    const q = sketchPad(s);
    return [q.line([100, 200], [620, 200]), ...q.tri([360, 200], [335, 240], [385, 240]), q.line([150, 200], [150, 270]), ...q.box(150, 296, 54, 50), q.line([540, 200], [540, 280]), ...q.box(540, 305, 50, 48)];
  },
  incline: (s) => {
    const q = sketchPad(s);
    // khối đặt trên mặt nghiêng (α ≈ 30°)
    const a = Math.atan2(240, 415);
    const [cx, cy] = [330, 400 - 240 * (1 - (330 - 100) / 415)];
    const at = (u: number, v: number): V => [cx + u * Math.cos(a) + v * Math.sin(a), cy + u * Math.sin(a) - v * Math.cos(a)];
    const o = [...q.tri([100, 160], [100, 400], [515, 400])];
    const c = pen(s + 50, 1.2, 3);
    return [...o, c.line(at(-34, 2), at(-34, 48), at(34, 48), at(34, 2), at(-34, 2))];
  },
  pendulum: (s) => {
    const q = sketchPad(s);
    return [q.line([200, 100], [400, 100]), ...q.hatch(200, 400, 98), q.line([300, 100], [420, 330]), q.ring(434, 354, 26)];
  },
  springFlat: (s) => {
    const q = sketchPad(s);
    return [q.line([100, 200], [100, 330]), s % 2 ? q.zig(100, 280, 330, 280) : q.loopCoil(100, 280, 320, 280), ...q.box(372, 280, 80, 76), q.line([95, 320], [560, 322])];
  },
  springHang: (s) => {
    const q = sketchPad(s);
    return [q.line([200, 90], [380, 90]), ...q.hatch(200, 380, 88), s % 2 ? q.zig(290, 90, 290, 300) : q.loopCoil(290, 90, 290, 290), ...q.box(290, 335, 74, 66)];
  },
  buoyFloat: (s) => {
    const q = sketchPad(s);
    return [q.line([150, 120], [150, 420], [500, 420], [500, 120]), q.wave(155, 495, 220), ...q.box(320, 235, 90, 80)];
  },
  buoyHung: (s) => {
    const q = sketchPad(s);
    return [q.line([150, 120], [150, 420], [500, 420], [500, 120]), q.line([152, 200], [498, 200]), q.line([320, 60], [320, 270]), ...q.box(320, 310, 84, 78)];
  },
  buoySink: (s) => {
    const q = sketchPad(s);
    return [q.line([150, 120], [150, 420]), q.line([150, 420], [500, 420]), q.line([500, 120], [500, 420]), q.line([152, 200], [498, 200]), q.ring(320, 380, 37)];
  },
  pulleyTwo: (s) => {
    const q = sketchPad(s);
    return [q.line([220, 80], [380, 80]), q.line([300, 80], [300, 150]), q.ring(300, 150, 48), q.line([252, 150], [252, 300]), q.line([348, 150], [348, 360]), ...q.box(252, 326, 56, 50), ...q.box(348, 395, 76, 70)];
  },
  pulleyOne: (s) => {
    const q = sketchPad(s);
    return [q.line([220, 80], [380, 80]), q.line([300, 80], [300, 150]), q.ring(300, 150, 48), q.line([252, 150], [252, 330]), ...q.box(252, 360, 66, 60), ...q.arrow(348, 150, 348, 330)];
  },
  pulleyMove: (s) => {
    const q = sketchPad(s);
    return [q.line([180, 80], [330, 80]), q.line([252, 80], [252, 260]), q.ring(300, 260, 48), ...q.arrow(348, 260, 348, 120), q.line([300, 260], [300, 350]), ...q.box(300, 384, 80, 68)];
  },
};

const hexAt = (x: number, y: number, r: number): V[] => Array.from({length: 7}, (_, k): V => [x + r * Math.cos(PI / 6 + (k * PI) / 3), y + r * Math.sin(PI / 6 + (k * PI) / 3)]);
const inner = (x: number, y: number, r: number, k: number): [V, V] => {
  const h = hexAt(x, y, r * 0.74);
  const at = (t: number): V => [h[k][0] + (h[k + 1][0] - h[k][0]) * t, h[k][1] + (h[k + 1][1] - h[k][1]) * t];
  return [at(0.06), at(0.94)];
};
/** chữ nguệch ngoạc cỡ nhỏ thay cho nhãn (O, H…) */
const letter = (q: ReturnType<typeof sketchPad>, x: number, y: number): Ink[] => [q.ring(x, y, 8), q.small(x + 14, y - 9, 0, 18), q.small(x + 26, y - 9, 0, 18), q.small(x + 14, y, 12, 0)];

/** ống dây và lõi sắt: cuộn một nét, cuộn kéo liền dây nối, từng vòng xiên, lõi ngoài / trong ống, ống đứng, ống không lõi có dây nối */
export const COILS: Record<string, (s: number) => Ink[]> = {
  coilCore: (s) => {
    const q = sketchPad(s);
    return [q.loopCoil(300, 300, 520, 300, 8, 45), ...q.box(150, 300, 200, 40)];
  },
  coilCoreIn: (s) => {
    const q = sketchPad(s);
    return [q.loopCoil(300, 300, 520, 300, 8, 48), ...q.box(420, 300, 210, 44), q.line([300, 300], [300, 420], [390, 420]), q.line([530, 300], [530, 420], [420, 420]), q.line([390, 400], [390, 440]), q.line([412, 410], [412, 430])];
  },
  coilTurns: (s) => {
    const q = sketchPad(s);
    return [...Array.from({length: 7}, (_, i) => q.line([300 + i * 30, 255], [318 + i * 30, 345])), ...q.box(170, 300, 190, 46)];
  },
  coilUp: (s) => {
    const q = sketchPad(s);
    return [q.loopCoil(400, 420, 400, 220, 7, 42), ...q.box(400, 110, 40, 170)];
  },
  coilOnly: (s) => {
    const q = sketchPad(s);
    return [q.loopCoil(300, 300, 520, 300, 8, 45), q.line([300, 300], [300, 440]), q.line([528, 300], [528, 440])];
  },
};

export const OPTICS: Record<string, (s: number) => Ink[]> = {
  lens: (s) => {
    const q = sketchPad(s);
    return [q.line([60, 300], [700, 300]), q.line([380, 170], [380, 430]), q.head(380, 170, 0, -1), q.head(380, 430, 0, 1), ...q.arrow(180, 300, 180, 220), q.small(280, 294, 0, 13), q.small(480, 294, 0, 13)];
  },
  lensOval: (s) => {
    const q = sketchPad(s);
    return [q.line([60, 300], [700, 300]), q.curve(...Array.from({length: 61}, (_, i): V => [380 + 26 * Math.cos((i / 60) * 2 * PI), 300 + 130 * Math.sin((i / 60) * 2 * PI)])), ...q.arrow(200, 300, 200, 230)];
  },
  lensDiv: (s) => {
    const q = sketchPad(s);
    return [q.line([60, 300], [700, 300]), q.line([380, 170], [380, 430]), q.head(380, 170, 0, 1), q.head(380, 430, 0, -1), ...q.arrow(180, 300, 180, 210)];
  },
  lensRays: (s) => {
    const q = sketchPad(s);
    return [...OPTICS.lens(s), q.line([180, 220], [380, 220], [580, 380]), q.line([180, 220], [580, 380])];
  },
  mirror: (s) => {
    const q = sketchPad(s);
    return [q.line([100, 400], [560, 400]), ...Array.from({length: 17}, (_, i) => q.small(112 + i * 26, 401, -9, 13)), ...q.arrow(170, 220, 330, 400), ...q.arrow(330, 400, 490, 220)];
  },
  refraction: (s) => {
    const q = sketchPad(s);
    return [q.line([100, 300], [600, 300]), q.line([180, 130], [350, 300]), q.line([350, 300], [440, 470]), ...Array.from({length: 11}, (_, i) => q.small(350, 140 + i * 30, 0, 16))];
  },
};
const axis = (q: ReturnType<typeof sketchPad>): Ink[] => [...q.arrow(100, 420, 600, 420), ...q.arrow(100, 420, 100, 100)];
export const GRAPHS: Record<string, (s: number) => Ink[]> = {
  vt: (s) => {
    const q = sketchPad(s);
    return [...axis(q), q.line([100, 420], [220, 220], [400, 220], [520, 420])];
  },
  vt3: (s) => {
    const q = sketchPad(s);
    return [...axis(q), q.line([100, 420], [220, 220]), q.line([220, 220], [400, 220]), q.line([400, 220], [520, 420])];
  },
  energy: (s) => {
    const q = sketchPad(s);
    return [...axis(q), q.curve(...Array.from({length: 61}, (_, i): V => {
      const u = i / 60;
      const v = 0.4 + 0.45 * Math.exp(-(((u - 0.5) / 0.14) ** 2)) - 0.22 / (1 + Math.exp(-(u - 0.55) * 26));
      return [110 + 430 * u, 420 - 300 * v];
    }))];
  },
  growth: (s) => {
    const q = sketchPad(s);
    return [...axis(q), q.curve(...Array.from({length: 61}, (_, i): V => [102 + 440 * (i / 60), 420 - 260 / (1 + 25 * Math.exp((-7 * i) / 60))]))];
  },
};
export const CHEM: Record<string, (s: number) => Ink[]> = {
  benzeneRing: (s) => {
    const q = sketchPad(s, 0.8);
    return [q.line(...hexAt(300, 300, 110)), q.ring(300, 300, 62)];
  },
  benzeneLines: (s) => {
    const q = sketchPad(s, 0.8);
    return [q.line(...hexAt(300, 300, 110)), ...[0, 2, 4].map((k) => q.line(...inner(300, 300, 110, k)))];
  },
  /** vòng vẽ rời: sáu nét, hoặc hai nét gấp khúc */
  benzeneSix: (s) => {
    const q = sketchPad(s, 0.8);
    const h = hexAt(300, 300, 110);
    return [...[0, 1, 2, 3, 4, 5].map((k) => q.line(h[k], h[k + 1])), s % 2 ? q.ring(300, 300, 62) : q.line(...inner(300, 300, 110, 0)), ...(s % 2 ? [] : [2, 4].map((k) => q.line(...inner(300, 300, 110, k))))];
  },
  benzeneTwo: (s) => {
    const q = sketchPad(s, 0.8);
    const h = hexAt(300, 300, 110);
    return [q.line(...h.slice(0, 4)), q.line(...h.slice(3)), q.ring(300, 300, 62)];
  },
  cyclohexane: (s) => [sketchPad(s, 0.8).line(...hexAt(300, 300, 110)), sketchPad(s + 9, 0.8).line([300, 190], [300, 90])],
  phenol: (s) => {
    const q = sketchPad(s, 0.8);
    return [q.line(...hexAt(300, 340, 100)), q.ring(300, 340, 56), q.line([300, 240], [300, 150]), ...letter(q, 288, 128)];
  },
  toluene: (s) => {
    const q = sketchPad(s, 0.8);
    return [q.line(...hexAt(300, 340, 100)), ...[1, 3, 5].map((k) => q.line(...inner(300, 340, 100, k))), q.line([300, 240], [300, 145])];
  },
  butene: (s) => {
    const q = sketchPad(s, 0.8);
    return [q.line([100, 300], [200, 240], [300, 300], [400, 240]), q.line([206, 263], [288, 312])];
  },
  bohrNa: (s) => {
    const q = sketchPad(s, 0.8);
    const e = (n: number, r: number) => Array.from({length: n}, (_, k) => q.ring(300 + r * Math.cos((2 * PI * k) / n), 300 + r * Math.sin((2 * PI * k) / n), 6));
    return [q.ring(300, 300, 34), q.ring(300, 300, 85), q.ring(300, 300, 140), q.ring(300, 300, 195), ...e(2, 85), ...e(8, 140), ...e(1, 195)];
  },
};
const shade = (q: ReturnType<typeof sketchPad>, x: number, y: number, r: number): Ink => q.line(...Array.from({length: 13}, (_, i): V => [x + (i % 2 ? 1 : -1) * r * 0.62, y - r * 0.7 + (i * 1.4 * r) / 12]));
export const BIO: Record<string, (s: number) => Ink[]> = {
  pedigree: (s) => {
    const q = sketchPad(s, 0.7);
    return [
      ...q.box(200, 120, 44, 44), q.ring(360, 120, 23), q.line([223, 120], [336, 120]), q.line([280, 120], [280, 190]), q.line([160, 190], [400, 190]),
      q.line([160, 190], [160, 237]), q.line([280, 190], [280, 237]), q.line([400, 190], [400, 237]),
      ...q.box(160, 260, 44, 44), q.ring(280, 260, 23), shade(q, 280, 260, 22), ...q.box(400, 260, 44, 44),
    ];
  },
  pedigree3: (s) => {
    const q = sketchPad(s, 0.7);
    return [...BIO.pedigree(s), q.ring(540, 260, 23), q.line([423, 260], [516, 260]), q.line([470, 260], [470, 377]), ...q.box(470, 400, 44, 44), shade(q, 470, 400, 21)];
  },
};
/** hình của phần khác: không bộ đọc mới nào được nhận */
export const DECOYS: Record<string, (s: number) => Ink[]> = {
  triangle: (s) => sketchPad(s).tri([100, 400], [500, 400], [260, 120]),
  rightTriangle: (s) => sketchPad(s).tri([100, 120], [100, 400], [480, 400]),
  triangleHeight: (s) => [...sketchPad(s).tri([100, 400], [500, 400], [260, 120]), sketchPad(s + 9).line([260, 120], [260, 400])],
  circle: (s) => [sketchPad(s).ring(300, 300, 150)],
  concentric: (s) => [sketchPad(s).ring(300, 300, 150), sketchPad(s + 3).ring(300, 300, 80)],
  incircle: (s) => [...sketchPad(s).tri([100, 400], [500, 400], [300, 60]), sketchPad(s + 9).ring(300, 288, 110)],
  inscribed: (s) => [sketchPad(s).ring(300, 300, 160), ...sketchPad(s).tri([300, 140], [161, 380], [439, 380])],
  rectangle: (s) => sketchPad(s).box(300, 300, 360, 220),
  hexagon: (s) => [sketchPad(s).line(...hexAt(300, 300, 140))],
  cube: (s) => {
    const q = sketchPad(s);
    return [...q.box(250, 330, 200, 200), q.line([150, 230], [220, 170], [420, 170], [350, 230]), q.line([420, 170], [420, 370], [350, 430])];
  },
  cone: (s) => {
    const q = sketchPad(s);
    return [q.line([300, 80], [160, 400]), q.line([300, 80], [440, 400]), q.curve(...Array.from({length: 61}, (_, i): V => [300 + 140 * Math.cos((i / 60) * 2 * PI), 400 + 34 * Math.sin((i / 60) * 2 * PI)]))];
  },
  cylinder: (s) => {
    const q = sketchPad(s);
    const e = (y: number) => q.curve(...Array.from({length: 61}, (_, i): V => [300 + 110 * Math.cos((i / 60) * 2 * PI), y + 28 * Math.sin((i / 60) * 2 * PI)]));
    return [e(130), e(420), q.line([190, 130], [190, 420]), q.line([410, 130], [410, 420])];
  },
  angle: (s) => [sketchPad(s).line([480, 400], [120, 400], [420, 180])],
  parallels: (s) => [sketchPad(s).line([100, 200], [520, 200]), sketchPad(s + 5).line([100, 330], [520, 330]), sketchPad(s + 7).line([200, 90], [420, 440])],
};
