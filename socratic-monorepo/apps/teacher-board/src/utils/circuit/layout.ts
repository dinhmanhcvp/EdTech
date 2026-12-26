/**
 * Xếp chữ quanh linh kiện của mạch điện: mỗi nhãn thử nhiều chỗ (hai phía, trượt dọc, một dòng / hai dòng / chỉ tên) rồi lấy chỗ ít va chạm nhất với
 * thân linh kiện, dây dẫn, nhãn khác và mép hình. Tính theo chữ dài nhất có thể hiện nên số đo đổi thì nhãn vẫn đứng yên.
 */
export type XY = [number, number];
/** khung chữ nhật [trái, trên, phải, dưới] */
export type Box = [number, number, number, number];

/** bề rộng chữ đậm, ước lượng theo phông của bảng (đo bằng trình duyệt, lấy dư một chút) */
export const textWidth = (s: string, size: number): number =>
  size * [...s].reduce((w, ch) => w + (/[ .,:;()[\]|il₀-₉]/.test(ch) ? 0.36 : /[mMWΩ%]/.test(ch) ? 0.92 : /[tr−-]/.test(ch) ? 0.45 : /[A-ZĐ0]/.test(ch) ? 0.72 : 0.62), 0);

/** ngắt câu thành các dòng không rộng quá `max` */
export function wrap(s: string, size: number, max: number): string[] {
  const out: string[] = [];
  for (const word of s.split(' ')) {
    const last = out[out.length - 1];
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= max) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}

export const LINE = 1.22;
/** khung của các dòng chữ quanh tâm (x, y) */
export const textBox = (rows: string[], size: number, [x, y]: XY): Box => {
  const [w, h] = [Math.max(...rows.map((r) => textWidth(r, size))), rows.length * size * LINE];
  return [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
};
export const boxOf = (ps: XY[], pad = 0): Box => [Math.min(...ps.map((q) => q[0])) - pad, Math.min(...ps.map((q) => q[1])) - pad, Math.max(...ps.map((q) => q[0])) + pad, Math.max(...ps.map((q) => q[1])) + pad];
export const overlap = (a: Box, b: Box): number => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** chỗ bám của một nhãn: tâm, phương dọc `u`, phía ưu tiên `n`, nửa chiều dài, tầm với của hình vẽ về hai phía n và −n */
export interface Anchor {
  m: XY;
  u: XY;
  n: XY;
  half: number;
  reach: [number, number];
}
export interface Note extends Anchor {
  /** các cách viết, từ đầy đủ tới gọn; mỗi cách là các dòng (chữ dài nhất có thể hiện) */
  ways: string[][];
  size: number;
  /** số thứ tự thân linh kiện của chính nó trong `bodies` */
  own: number;
}
export interface Spot {
  way: number;
  box: Box;
  /** căn chữ về phía linh kiện */
  anchor: 'start' | 'middle' | 'end';
}

const SIDE: [1 | -1, number][] = [[1, 0], [-1, 22]];
/** các chỗ có thể đặt một khung w × h quanh chỗ bám, kèm mức kém ưu tiên */
function* places(a: Anchor, w: number, h: number, slides: number[], gaps: number[]): Generator<{at: XY; side: XY; cost: number}> {
  for (const [s, c0] of SIDE) {
    const N: XY = [a.n[0] * s, a.n[1] * s];
    const ext = (Math.abs(N[0]) * w + Math.abs(N[1]) * h) / 2;
    const run = a.half + (Math.abs(a.u[0]) * w + Math.abs(a.u[1]) * h) / 2;
    for (const gap of gaps)
      for (const k of slides) {
        const far = a.reach[s > 0 ? 0 : 1] + 9 + gap + ext;
        yield {at: [a.m[0] + N[0] * far + a.u[0] * run * k, a.m[1] + N[1] * far + a.u[1] * run * k], side: N, cost: c0 + Math.abs(gap) * 1.1 + Math.abs(k) * 26};
      }
  }
}

/** `area`: vùng được đặt chữ. Trả về chỗ của từng nhãn, cùng thứ tự với `notes` */
export function arrange(notes: Note[], bodies: Box[], wires: Box[], area: Box): Spot[] {
  const options = notes.map((q) =>
    q.ways.flatMap((rows, way) => {
      const [w, h] = [Math.max(...rows.map((r) => textWidth(r, q.size))), rows.length * q.size * LINE];
      return [...places(q, w, h, [0, 0.3, -0.3, 0.6, -0.6, 0.8, -0.8, 1, -1], [0, -4, 10, 22])].map(({at, side, cost}) => {
        const box: Box = [at[0] - w / 2, at[1] - h / 2, at[0] + w / 2, at[1] + h / 2];
        const out = Math.max(0, area[0] - box[0]) + Math.max(0, area[1] - box[1]) + Math.max(0, box[2] - area[2]) + Math.max(0, box[3] - area[3]);
        let c = cost + way * 34 + (out ? 900 + out * 10 : 0);
        bodies.forEach((b, i) => i !== q.own && (c += ((k) => (k ? 420 + k : 0))(overlap(box, b))));
        for (const b of wires) c += ((k) => (k ? 170 + k : 0))(overlap(box, b));
        return {way, box, cost: c, anchor: (side[0] > 0.6 ? 'start' : side[0] < -0.6 ? 'end' : 'middle') as Spot['anchor']};
      });
    }).sort((x, y) => x.cost - y.cost).slice(0, 60),
  );
  const pick = options.map((o) => o[0]);
  // sửa dần: lần lượt đổi từng nhãn sang chỗ tốt nhất khi các nhãn khác đứng yên
  for (let round = 0; round < 6; round++) {
    let moved = false;
    options.forEach((os, i) => {
      const cost = (o: (typeof os)[number]) => o.cost + pick.reduce((t, x, j) => t + (j !== i && overlap(o.box, x.box) ? 300 + overlap(o.box, x.box) : 0), 0);
      const best = os.reduce((a, b) => (cost(b) < cost(a) - 1e-9 ? b : a), pick[i]);
      if (best !== pick[i]) [pick[i], moved] = [best, true];
    });
    if (!moved) break;
  }
  return pick;
}

/** thanh kéo của linh kiện đang chọn: nằm dọc theo linh kiện, tránh thân linh kiện, nhãn và mép; đè lên dây thì được */
export function track(a: Anchor, own: number, bodies: Box[], labels: Box[], area: Box): {from: XY; to: XY} {
  const up = Math.abs(a.u[0]) > 0.6 ? Math.sign(a.u[0]) : -Math.sign(a.u[1]);
  let best = {from: a.m, to: a.m, cost: Infinity};
  for (const len of [132, 108, 86, 72]) {
    const [w, h] = [Math.abs(a.u[0]) * len + 22, Math.abs(a.u[1]) * len + 22];
    for (const {at, cost} of places(a, w, h, [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1], [0, 12, 26, 44, 66])) {
      const box: Box = [at[0] - w / 2, at[1] - h / 2, at[0] + w / 2, at[1] + h / 2];
      const out = Math.max(0, area[0] - box[0]) + Math.max(0, area[1] - box[1]) + Math.max(0, box[2] - area[2]) + Math.max(0, box[3] - area[3]);
      let c = cost + (132 - len) * 0.9 + (out ? 900 + out * 10 : 0);
      bodies.forEach((b, i) => i !== own && (c += ((k) => (k ? 400 + k : 0))(overlap(box, b))));
      for (const b of labels) c += ((k) => (k ? 400 + k : 0))(overlap(box, b));
      const [dx, dy] = [(a.u[0] * len * up) / 2, (a.u[1] * len * up) / 2];
      if (c < best.cost) best = {from: [at[0] - dx, at[1] - dy], to: [at[0] + dx, at[1] + dy], cost: c};
    }
  }
  return best;
}
