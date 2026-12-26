/** Các hình vẽ tay giả lập (rung, hụt, quá tay) cho bộ đọc hình Vật lí, Hóa học, Sinh học. */
import {pen, type Ink} from './circuitInk.fixture';
import {HAND, handArrow, handHead, handLine} from './handInk.fixture';

type V = [number, number];
const PI = Math.PI;
export function sketchPad(seed: number, k = 1) {
  const p = pen(seed, 1.6 * k, 6 * k);
  const rnd = (() => {
    let s = seed * 104729 + 7;
    return () => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1;
  })();
  const {line, curve, ring, box} = p;
  const small = (x: number, y: number, dx: number, dy: number): Ink => (HAND.now ? handLine(HAND.now, [[x, y], [x + dx, y + dy]], 2.5, 0.8) : {points: Array.from({length: 6}, (_, i) => ({x: x + (dx * i) / 5 + rnd() * 0.6, y: y + (dy * i) / 5 + rnd() * 0.6}))});
  const tri = (...v: V[]): Ink[] => (seed % 3 ? [line(...v, v[0])] : v.map((a, i) => line(a, v[(i + 1) % v.length])));
  const hatch = (x0: number, x1: number, y: number): Ink[] => Array.from({length: Math.round((x1 - x0) / 25)}, (_, i) => small(x0 + 8 + i * 25, y, 9, -13));
  const head = (x: number, y: number, dx: number, dy: number, s = 13): Ink => {
    if (HAND.now) return handHead(HAND.now, x, y, dx, dy, s);
    const [nx, ny] = [-dy, dx];
    const q: V[] = [[x - dx * s + nx * s * 0.7, y - dy * s + ny * s * 0.7], [x, y], [x - dx * s - nx * s * 0.7, y - dy * s - ny * s * 0.7]];
    return {points: [0, 1].flatMap((i) => Array.from({length: 5}, (_, j) => ({x: q[i][0] + ((q[i + 1][0] - q[i][0]) * j) / 4, y: q[i][1] + ((q[i + 1][1] - q[i][1]) * j) / 4}))).concat([{x: q[2][0], y: q[2][1]}])};
  };
  const arrow = (x0: number, y0: number, x1: number, y1: number): Ink[] => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (HAND.now) return handArrow(HAND.now, x0, y0, x1, y1, 6 * k);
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
  /** nét ngắn viết cẩn thận: chữ, dấu, vạch liên kết */
  const tiny = pen(seed + 31, 0.9 * k, 2.5 * k);
  return {...p, small, tri, hatch, head, arrow, zig, loopCoil, wave, rnd, box, ring, tiny};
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
  leverPress: (s) => {
    const q = sketchPad(s);
    // tay ấn đầu trái từ trên xuống, bẩy vật bên phải
    return [q.line([100, 300], [600, 300]), ...q.tri([400, 300], [372, 345], [428, 345]), ...q.box(540, 265, 80, 66), ...q.arrow(130, 210, 130, 294)];
  },
  leverEnd: (s) => {
    const q = sketchPad(s);
    // điểm tựa ở đầu thanh, vật ở giữa, tay nâng đầu kia (xe cút kít)
    return [q.line([100, 300], [600, 300]), ...q.tri([104, 300], [78, 345], [132, 345]), ...q.box(280, 268, 78, 60), ...q.arrow(570, 298, 570, 200)];
  },
  leverThree: (s) => {
    const q = sketchPad(s);
    return [q.line([80, 300], [620, 300]), ...q.tri([350, 300], [320, 345], [380, 345]), ...q.box(130, 272, 56, 50), ...q.box(250, 274, 52, 46), ...q.box(560, 265, 78, 66)];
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
  inclineGround: (s) => {
    const q = sketchPad(s);
    // mặt đất kéo dài quá chân dốc, bi trên dốc có mũi tên vận tốc
    return [q.line([150, 200], [500, 420]), q.line([100, 420], [560, 420]), ...q.hatch(100, 560, 440), q.line([150, 200], [150, 420]), q.ring(264, 251, 17), ...q.arrow(281, 262, 336, 296)];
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

/** ống dây và lõi sắt: cuộn một nét, cuộn kéo liền dây nối, từng vòng xiên, lõi ngoài / trong ống, ống đứng, ống không lõi có dây nối, lõi vẽ hai vạch */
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
  coilLines: (s) => {
    const q = sketchPad(s);
    return [q.loopCoil(300, 300, 520, 300, 8, 45), q.line([250, 288], [575, 288]), q.line([250, 312], [575, 312]), q.line([300, 300], [300, 440]), q.line([528, 300], [528, 440])];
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
  /** nhiều vòng: hai vòng chung cạnh, hai vòng nối nhau, ba vòng thẳng hàng */
  naphthalene: (s) => {
    const q = sketchPad(s, 0.8);
    const [a, b] = [hexAt(250, 300, 90), hexAt(250 + 90 * Math.sqrt(3), 300, 90)];
    return [q.line(...a), q.ring(250, 300, 50), s % 2 ? q.line(...b) : q.line(b[5], b[0], b[1], b[2], b[3], b[4]), q.ring(250 + 90 * Math.sqrt(3), 300, 50)];
  },
  biphenyl: (s) => {
    const q = sketchPad(s, 0.8);
    const h = (x: number) => hexAt(x, 300, 80).map(([u, v]): [number, number] => [x + (v - 300), 300 + (u - x)]);
    return [q.line(...h(220)), q.ring(220, 300, 45), q.line([300, 300], [380, 300]), q.line(...h(460)), q.ring(460, 300, 45)];
  },
  anthracene: (s) => {
    const q = sketchPad(s, 0.8);
    return [0, 1, 2].flatMap((k) => [q.line(...hexAt(200 + k * 70 * Math.sqrt(3), 300, 70)), q.ring(200 + k * 70 * Math.sqrt(3), 300, 38)]);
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
/** chữ in viết tay cao h, góc trên trái (x, y); mỗi dòng con là một nét trên ô 1×1 */
const GLYPH: Record<string, V[][]> = {
  H: [[[0, 0], [0, 1]], [[0.62, 0], [0.62, 1]], [[0, 0.5], [0.62, 0.5]]], N: [[[0, 1], [0, 0], [0.6, 1], [0.6, 0]]], l: [[[0.1, 0], [0.1, 1]]], I: [[[0.1, 0], [0.1, 1]]],
  P: [[[0, 1], [0, 0], [0.4, 0.03], [0.55, 0.25], [0.4, 0.48], [0, 0.5]]],
  A: [[[0, 1], [0.32, 0], [0.64, 1]], [[0.12, 0.62], [0.52, 0.62]]], F: [[[0.5, 0], [0, 0], [0, 1]], [[0, 0.48], [0.42, 0.48]]], Z: [[[0, 0], [0.6, 0], [0, 1], [0.6, 1]]], n: [[[0, 1], [0, 0.45], [0.4, 0.5], [0.4, 1]]], u: [[[0, 0.45], [0.05, 1], [0.4, 1], [0.4, 0.45]]],
};
const arc = (a: number, b: number, rx = 0.36, cx = 0.36): V[] => Array.from({length: 19}, (_, i): V => [cx + rx * Math.cos(a + ((b - a) * i) / 18), 0.5 + 0.5 * Math.sin(a + ((b - a) * i) / 18)]);
export function write(q: ReturnType<typeof sketchPad>, x: number, y: number, h: number, text: string): Ink[] {
  const p = q.tiny;
  const out: Ink[] = [];
  for (const ch of text) {
    const at = (v: V[]): V[] => v.map(([a, b]): V => [x + a * h, y + b * h]);
    if (ch === 'O') out.push(p.ring(x + 0.38 * h, y + h / 2, h * 0.45));
    else if (ch === 'C') out.push(p.curve(...at(arc(-0.8, -5.5))));
    else if (ch === 'S') out.push(p.curve(...at([[0.6, 0.12], [0.4, 0], [0.12, 0.08], [0.08, 0.3], [0.3, 0.48], [0.56, 0.64], [0.55, 0.9], [0.3, 1], [0.02, 0.88]])));
    else if (ch === 'a') out.push(p.curve(...at([[0.5, 0.45], [0.2, 0.42], [0.02, 0.65], [0.1, 0.95], [0.35, 0.95], [0.5, 0.6], [0.5, 1]])));
    else GLYPH[ch]?.forEach((v) => out.push(p.line(...at(v))));
    x += h * ('lI'.includes(ch) ? 0.34 : 0.86);
  }
  return out;
}
const ground = (q: ReturnType<typeof sketchPad>, x0: number, x1: number, y: number): Ink[] => [q.line([x0, y], [x1, y]), ...Array.from({length: Math.round((x1 - x0) / 28)}, (_, i) => q.small(x0 + 16 + i * 28, y + 2, -10, 13))];
const arcOf = (x0: number, y0: number, v: number, up: number, g: number, n = 60): V[] => Array.from({length: n + 1}, (_, i): V => [x0 + v * (i / n), y0 - up * (i / n) + g * (i / n) ** 2]);
const beakerOf = (q: ReturnType<typeof sketchPad>, x: number, y: number, w: number, h: number): Ink[] => [q.line([x, y], [x, y + h], [x + w, y + h], [x + w, y]), q.wave(x + 5, x + w - 5, y + h * 0.28, 3)];
/** các hình đọc thêm (utils/drawn/more.ts) */
export const MORE: Record<string, (s: number) => Ink[]> = {
  fall: (s) => {
    const q = sketchPad(s);
    return [q.ring(300, 100, 24), ...ground(q, 140, 460, 440), ...q.arrow(300, 128, 300, 220)];
  },
  fallH: (s) => {
    const q = sketchPad(s);
    return [...q.box(280, 110, 46, 44), ...ground(q, 140, 460, 440), ...q.arrow(390, 440, 390, 110), q.small(382, 110, 18, 0)];
  },
  throwUp: (s) => {
    const q = sketchPad(s);
    return [q.curve(...arcOf(100, 400, 440, 760, 760)), q.ring(100, 400, 13), ...ground(q, 60, 600, 402), ...q.arrow(100, 400, 160, 296)];
  },
  throwFlat: (s) => {
    const q = sketchPad(s);
    return [q.line([60, 160], [150, 160], [150, 420]), q.curve(...arcOf(150, 160, 330, 0, 260)), q.ring(150, 148, 12), ...ground(q, 150, 600, 420), ...q.arrow(162, 146, 250, 146)];
  },
  throwDown: (s) => {
    const q = sketchPad(s);
    // ném chúc xuống từ mái nhà
    return [q.line([60, 140], [150, 140], [150, 420]), q.curve(...Array.from({length: 40}, (_, i): V => [150 + 6 * i, 128 + 0.9 * 6 * i + 0.0013 * (6 * i) ** 2])), q.ring(150, 128, 12), ...ground(q, 150, 600, 420), ...q.arrow(160, 138, 214, 188)];
  },
  throwDash: (s) => {
    const q = sketchPad(s);
    const a = arcOf(110, 400, 420, 700, 700, 72);
    return [...Array.from({length: 12}, (_, i) => q.tiny.curve(...a.slice(i * 6, i * 6 + 5))), q.ring(110, 400, 14), ...ground(q, 60, 600, 404)];
  },
  push: (s) => {
    const q = sketchPad(s);
    return [...q.box(260, 270, 110, 80), ...ground(q, 80, 580, 310), ...q.arrow(315, 270, 440, 270)];
  },
  pushAll: (s) => {
    const q = sketchPad(s);
    return [...q.box(300, 270, 110, 80), ...ground(q, 80, 580, 310), ...q.arrow(355, 270, 480, 270), ...q.arrow(245, 296, 180, 296), ...q.arrow(300, 270, 300, 390), ...q.arrow(300, 230, 300, 130)];
  },
  cart: (s) => {
    const q = sketchPad(s);
    return [...q.box(300, 250, 150, 70), q.ring(255, 300, 15), q.ring(345, 300, 15), ...ground(q, 80, 580, 316), ...q.arrow(375, 250, 490, 250)];
  },
  collide: (s) => {
    const q = sketchPad(s);
    return [...q.box(180, 270, 90, 80), ...q.box(440, 272, 84, 76), ...ground(q, 60, 580, 310), ...q.arrow(225, 250, 310, 250), ...q.arrow(398, 250, 335, 250)];
  },
  collideStill: (s) => {
    const q = sketchPad(s);
    return [q.ring(170, 280, 30), q.ring(420, 280, 30), ...ground(q, 60, 580, 310), ...q.arrow(200, 276, 300, 276)];
  },
  forces: (s) => {
    const q = sketchPad(s);
    return [...q.arrow(150, 380, 430, 380), ...q.arrow(150, 380, 290, 170)];
  },
  forcesSum: (s) => {
    const q = sketchPad(s);
    return [...q.arrow(150, 380, 380, 380), ...q.arrow(150, 380, 260, 200), ...q.arrow(150, 380, 490, 200), q.line([380, 380], [490, 200]), q.line([260, 200], [490, 200])];
  },
  strings: (s) => {
    const q = sketchPad(s);
    return [q.line([100, 100], [520, 100]), ...q.hatch(100, 520, 98), q.line([160, 100], [310, 260]), q.line([480, 100], [310, 260]), q.line([310, 260], [310, 330]), ...q.box(310, 362, 70, 62)];
  },
  stringsBall: (s) => {
    const q = sketchPad(s);
    return [q.line([110, 100], [510, 100]), q.line([170, 100], [300, 280], [460, 100]), q.ring(302, 312, 30)];
  },
  charges: (s) => {
    const q = sketchPad(s);
    return [q.ring(160, 260, 34), q.ring(460, 260, 34), q.tiny.line([145, 260], [176, 260]), q.tiny.line([160, 245], [160, 276]), q.tiny.line([446, 260], [476, 260])];
  },
  chargesLine: (s) => {
    const q = sketchPad(s);
    return [q.ring(160, 260, 34), q.ring(460, 260, 34), q.tiny.line([145, 260], [176, 260]), q.tiny.line([446, 260], [476, 260]), q.line([196, 260], [424, 260])];
  },
  orbit: (s) => {
    const q = sketchPad(s);
    return [q.ring(300, 300, 170), q.ring(420, 180, 18), q.line([300, 300], [410, 192]), ...q.arrow(408, 168, 330, 90)];
  },
  orbitSpoke: (s) => {
    const q = sketchPad(s);
    return [q.ring(300, 300, 170), q.ring(470, 300, 20), q.ring(300, 300, 5), ...q.arrow(470, 280, 470, 170)];
  },
  electrolysis: (s) => {
    const q = sketchPad(s);
    return [...beakerOf(q, 180, 260, 240, 200), q.line([250, 400], [250, 130], [288, 130]), q.line([350, 400], [350, 130], [306, 130]), q.tiny.line([290, 104], [290, 156]), q.tiny.line([304, 116], [304, 144])];
  },
  electrolysisBars: (s) => {
    const q = sketchPad(s);
    return [...beakerOf(q, 180, 260, 240, 200), ...q.box(250, 320, 26, 160), ...q.box(350, 320, 26, 160), q.line([250, 240], [250, 140], [280, 140]), q.line([350, 240], [350, 140], [320, 140]), q.ring(300, 140, 20)];
  },
  galvanic: (s) => {
    const q = sketchPad(s);
    return [...beakerOf(q, 100, 260, 180, 180), ...beakerOf(q, 400, 260, 180, 180), ...q.box(145, 310, 24, 160), ...q.box(535, 310, 24, 160), q.line([240, 370], [240, 220], [440, 220], [440, 370]), q.line([145, 230], [145, 120], [315, 120]), q.line([535, 230], [535, 120], [365, 120]), q.ring(340, 120, 25)];
  },
  galvanicTube: (s) => {
    const q = sketchPad(s);
    return [...beakerOf(q, 100, 260, 180, 180), ...beakerOf(q, 400, 260, 180, 180), q.line([150, 400], [150, 120], [530, 120], [530, 400]), q.line([232, 380], [232, 215], [448, 215], [448, 380]), q.line([256, 380], [256, 238], [424, 238], [424, 380])];
  },
  lewisWater: (s) => {
    const q = sketchPad(s);
    return [...write(q, 280, 140, 60, 'O'), q.tiny.line([266, 212], [214, 262]), q.tiny.line([336, 212], [388, 262]), ...write(q, 160, 270, 60, 'H'), ...write(q, 400, 270, 60, 'H')];
  },
  lewisAmmonia: (s) => {
    const q = sketchPad(s);
    return [...write(q, 280, 180, 56, 'N'), q.tiny.line([262, 208], [196, 208]), q.tiny.line([330, 208], [396, 208]), q.tiny.line([298, 250], [298, 312]), ...write(q, 146, 180, 56, 'H'), ...write(q, 410, 180, 56, 'H'), ...write(q, 280, 326, 56, 'H')];
  },
  lewisMethane: (s) => {
    const q = sketchPad(s);
    return [...write(q, 280, 220, 54, 'C'), q.tiny.line([264, 246], [204, 246]), q.tiny.line([332, 246], [392, 246]), q.tiny.line([300, 288], [300, 342]), q.tiny.line([300, 206], [300, 152]), ...write(q, 158, 220, 54, 'H'), ...write(q, 406, 220, 54, 'H'), ...write(q, 282, 356, 54, 'H'), ...write(q, 282, 84, 54, 'H')];
  },
  lewisCO2: (s) => {
    const q = sketchPad(s);
    return [...write(q, 280, 220, 60, 'C'), ...[-6, 7].flatMap((d) => [q.tiny.line([264, 250 + d], [200, 250 + d]), q.tiny.line([340, 250 + d], [402, 250 + d])]), ...write(q, 136, 220, 60, 'O'), ...write(q, 418, 220, 60, 'O')];
  },
  lewisN2: (s) => {
    const q = sketchPad(s);
    return [...write(q, 160, 220, 60, 'N'), ...write(q, 330, 220, 60, 'N'), ...[-13, 0, 13].map((d) => q.tiny.line([214, 250 + d], [312, 250 + d]))];
  },
  cross: (s) => {
    const q = sketchPad(s);
    return [...q.box(320, 320, 280, 280), q.line([320, 180], [320, 460]), q.line([180, 320], [460, 320]), ...write(q, 235, 130, 34, 'A'), ...write(q, 375, 130, 34, 'a'), ...write(q, 130, 230, 34, 'A'), ...write(q, 130, 370, 34, 'a')];
  },
  crossHead: (s) => {
    const q = sketchPad(s);
    return [...[120, 220, 320, 420].map((y) => q.line([120, y], [420, y])), ...[120, 220, 320, 420].map((x) => q.line([x, 120], [x, 420])), ...write(q, 255, 150, 36, 'A'), ...write(q, 355, 150, 36, 'a'), ...write(q, 155, 250, 36, 'A'), ...write(q, 155, 350, 36, 'a')];
  },
  cross4: (s) => {
    const q = sketchPad(s, 0.8);
    return [...q.box(320, 320, 360, 360), ...[1, 2, 3].map((k) => q.line([140 + 90 * k, 140], [140 + 90 * k, 500])), ...[1, 2, 3].map((k) => q.line([140, 140 + 90 * k], [500, 140 + 90 * k]))];
  },
  circulation: (s) => {
    const q = sketchPad(s);
    return [q.ring(300, 110, 60), ...q.box(300, 290, 120, 110), ...q.box(300, 480, 170, 80), q.line([242, 120], [180, 130], [180, 270], [240, 270]), q.line([358, 120], [420, 130], [420, 270], [360, 270]), q.line([240, 320], [170, 320], [170, 480], [215, 480]), q.line([360, 320], [430, 320], [430, 480], [385, 480])];
  },
  circulation4: (s) => {
    const q = sketchPad(s);
    return [...MORE.circulation(s), q.line([300, 238], [300, 342]), q.line([244, 290], [356, 290])];
  },
  chain: (s) => {
    const q = sketchPad(s);
    return [...write(q, 60, 280, 40, 'CO'), ...q.arrow(150, 300, 220, 300), ...write(q, 240, 280, 40, 'HN'), ...q.arrow(330, 300, 400, 300), ...write(q, 420, 280, 40, 'CA'), ...q.arrow(510, 300, 580, 300), ...write(q, 600, 280, 40, 'HO')];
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
  window: (s) => [...sketchPad(s).box(300, 300, 300, 300), sketchPad(s + 5).line([300, 150], [300, 450]), sketchPad(s + 7).line([150, 300], [450, 300])],
  parabola: (s) => [...sketchPad(s).arrow(100, 420, 600, 420), ...sketchPad(s + 5).arrow(300, 520, 300, 80), sketchPad(s + 7).curve(...arcOf(160, 440, 280, 1100, 1100))],
  secant: (s) => [sketchPad(s).ring(300, 300, 150), sketchPad(s + 5).line([90, 260], [520, 380]), sketchPad(s + 7).line([300, 300], [440, 250])],
  parallels: (s) => [sketchPad(s).line([100, 200], [520, 200]), sketchPad(s + 5).line([100, 330], [520, 330]), sketchPad(s + 7).line([200, 90], [420, 440])],
};
