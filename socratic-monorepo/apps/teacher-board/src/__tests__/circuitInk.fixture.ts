/** Nét vẽ tay giả lập cho sơ đồ mạch: đường rung nhẹ, đầu dây hụt / quá tay, hộp không khép kín hẳn. */
import type {Pt} from '../utils/circuit/netlist';

export type Ink = {points: Pt[]};
type V = [number, number];

export function pen(seed: number, wobble = 1.6, slop = 6) {
  let s = seed * 7919 + 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const jig = (k: number) => rnd() * k;
  /** đường gấp khúc vẽ một nét, hai đầu lệch tối đa `slop` */
  const line = (...v: V[]): Ink => {
    const pts = v.map(([x, y], i): V => (i === 0 || i === v.length - 1 ? [x + jig(slop), y + jig(slop)] : [x + jig(slop * 0.6), y + jig(slop * 0.6)]));
    const out: Pt[] = [];
    let [px, py] = [0, 0];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        px = px * 0.8 + jig(wobble) * 0.5;
        py = py * 0.8 + jig(wobble) * 0.5;
        out.push({x: a[0] + ((b[0] - a[0]) * k) / n + px, y: a[1] + ((b[1] - a[1]) * k) / n + py});
      }
    }
    return {points: out};
  };
  const ring = (x: number, y: number, r: number): Ink => {
    const a0 = rnd() * 3;
    const sweep = 2 * Math.PI + jig(0.25);
    const [ex, ey] = [1 + jig(0.08), 1 + jig(0.08)];
    return {points: Array.from({length: 46}, (_, k) => ({x: x + r * ex * Math.cos(a0 + (sweep * k) / 45) + jig(0.7), y: y + r * ey * Math.sin(a0 + (sweep * k) / 45) + jig(0.7)}))};
  };
  const small = (k: number) => {
    const keep = slop;
    slop = Math.min(slop, k);
    return () => void (slop = keep);
  };
  const box = (x: number, y: number, w: number, h: number): Ink[] => {
    const done = small(3);
    const o = [line([x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2])];
    done();
    return o;
  };
  const box4 = (x: number, y: number, w: number, h: number): Ink[] => {
    const done = small(2.5);
    const [l, r, t, b] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
    const o = [line([l, t], [r, t]), line([r, t], [r, b]), line([l, b], [r, b]), line([l, t], [l, b])];
    done();
    return o;
  };
  /** nguồn nằm trên dây dọc (v) hoặc ngang; vạch dài phía `plus` = -1 trên / trái, 1 dưới / phải */
  const battery = (x: number, y: number, vertical: boolean, plus: 1 | -1 = -1, cells = 1): Ink[] => {
    const done = small(2);
    const o: Ink[] = [];
    const n = cells * 2;
    for (let k = 0; k < n; k++) {
      const d = plus * ((n - 1) / 2 - k) * 13;
      const h = k % 2 ? 11 : 22;
      o.push(vertical ? line([x - h, y + d], [x + h, y + d]) : line([x + d, y - h], [x + d, y + h]));
    }
    done();
    return o;
  };
  const capacitor = (x: number, y: number): Ink[] => {
    const done = small(2);
    const o = [line([x - 7, y - 20], [x - 7, y + 20]), line([x + 7, y - 20], [x + 7, y + 20])];
    done();
    return o;
  };
  const lamp = (x: number, y: number, r = 22): Ink[] => {
    const done = small(2);
    const k = r * 0.7;
    const o = [ring(x, y, r), line([x - k, y - k], [x + k, y + k]), line([x + k, y - k], [x - k, y + k])];
    done();
    return o;
  };
  const meter = (x: number, y: number, ch: 'A' | 'V', r = 23): Ink[] => {
    const done = small(1.5);
    const k = r * 0.45;
    const o = ch === 'V' ? [ring(x, y, r), line([x - k, y - k], [x, y + k], [x + k, y - k])] : [ring(x, y, r), line([x, y - k], [x - k, y + k]), line([x, y - k], [x + k, y + k]), line([x - k * 0.6, y + k * 0.2], [x + k * 0.6, y + k * 0.2])];
    done();
    return o;
  };
  /** chữ viết tay cao h, góc trên trái (x, y) */
  const word = (x: number, y: number, h: number, t: string): Ink[] => {
    const done = small(1);
    const o: Ink[] = [];
    for (const ch of t) {
      const sub = '₁₂'.includes(ch);
      const k = sub ? h * 0.55 : h;
      const y0 = sub ? y + h * 0.55 : y;
      const at = (...v: V[]) => o.push(line(...v.map(([a, b]): V => [x + a * k, y0 + b * k])));
      if (ch === 'R') { at([0, 1], [0, 0]); at([0, 0], [0.45, 0.08], [0.45, 0.4], [0, 0.5], [0.5, 1]); }
      if (ch === 'K') { at([0, 0], [0, 1]); at([0.5, 0], [0, 0.55]); at([0.1, 0.5], [0.5, 1]); }
      if (ch === 'E') { at([0.45, 0], [0, 0], [0, 1], [0.5, 1]); at([0, 0.5], [0.4, 0.5]); }
      if (ch === 'V') at([0, 0], [0.25, 1], [0.5, 0]);
      if (ch === '=') { at([0, 0.35], [0.5, 0.35]); at([0, 0.65], [0.5, 0.65]); }
      if (ch === '1' || ch === '₁') at([0, 0], [0, 1]);
      if (ch === '2' || ch === '₂') at([0, 0.2], [0.2, 0], [0.45, 0.2], [0, 1], [0.5, 1]);
      if (ch === '0') o.push(ring(x + k * 0.27, y0 + k / 2, k * 0.35));
      if (ch === 'Ω') at([0, 1], [0.2, 1], [0.05, 0.6], [0.1, 0.15], [0.35, 0], [0.6, 0.15], [0.65, 0.6], [0.5, 1], [0.7, 1]);
      x += k * ('1₁'.includes(ch) ? 0.25 : 0.72) + 4;
    }
    done();
    return o;
  };
  return {word, line, ring, box, box4, battery, capacitor, lamp, meter};
}
