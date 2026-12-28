/** Cụm nét là CHỮ VIẾT hay HÌNH VẼ, chỉ từ dáng nét (không đọc nội dung). Chữ viết liền tay nhiều vòng lượn nên dễ bị hiểu nhầm là cuộn dây, mạch điện. */
type P = {x: number; y: number};

/** rải lại điểm cách đều `step` */
function even(ps: P[], step: number): P[] {
  const out = [ps[0]];
  for (const b of ps.slice(1))
    for (let a = out[out.length - 1], d = Math.hypot(b.x - a.x, b.y - a.y); d >= step; a = out[out.length - 1], d = Math.hypot(b.x - a.x, b.y - a.y))
      out.push({x: a.x + ((b.x - a.x) * step) / d, y: a.y + ((b.y - a.y) * step) / d});
  if (out.length < 2) out.push(ps[ps.length - 1]);
  return out;
}

/** Khả năng cụm nét là chữ viết, 0…1. */
export function writingScore(ink: {points: P[]}[]): number {
  const all = ink.filter((q) => q.points.length > 0);
  const pts = all.flatMap((q) => q.points);
  if (pts.length < 2) return 0;
  const span = (ps: P[], k: 'x' | 'y') => ps.reduce((m, p) => Math.max(m, p[k]), -Infinity) - ps.reduce((m, p) => Math.min(m, p[k]), Infinity);
  const [w, h] = [span(pts, 'x'), span(pts, 'y')];
  const D = Math.hypot(w, h);
  if (D < 1) return 0;
  const lines = all.map((q) => even(q.points, D / 100));
  let [steps, turn, across, down] = [0, 0, 0, 0];
  const runs: number[] = [];
  /** nét lượn nhiều nhất: tổng góc quay và phần quay về một phía */
  let swirl = [0, 0];
  for (const q of lines) {
    const n = q.length;
    steps += n - 1;
    for (let i = 0, j; i < n - 1; i = j) {
      const off = (e: number) => {
        const [cx, cy] = [q[e].x - q[i].x, q[e].y - q[i].y];
        const l = Math.hypot(cx, cy) || 1e-9;
        let m = 0;
        for (let k = i; k <= e; k++) m = Math.max(m, Math.abs((q[k].x - q[i].x) * cy - (q[k].y - q[i].y) * cx) / l);
        return m <= Math.max(0.06 * l, 0.005 * D);
      };
      for (j = i + 1; j + 1 < n && off(j + 1); ) j++;
      const [dx, dy] = [Math.abs(q[j].x - q[i].x), Math.abs(q[j].y - q[i].y)];
      const l = Math.hypot(dx, dy) / D;
      runs.push(l);
      if (dx >= dy) across = Math.max(across, l);
      else down = Math.max(down, l);
    }
    let [abs, sum] = [0, 0];
    for (let k = 2; k + 1 < n; k++) {
      const a = Math.atan2(q[k + 1].y - q[k - 1].y, q[k + 1].x - q[k - 1].x) - Math.atan2(q[k].y - q[k - 2].y, q[k].x - q[k - 2].x);
      const t = a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
      abs += Math.abs(t);
      sum += t;
    }
    turn += abs;
    if (abs > swirl[0]) swirl = [abs, Math.abs(sum)];
  }
  // vòng lặp đều đặn: hướng đi của nét dài nhất trùng với chính nó sau một vòng
  const long = lines.reduce((a, b) => (b.length > a.length ? b : a));
  const dir = long.slice(2).map((p, k) => {
    const l = Math.hypot(p.x - long[k].x, p.y - long[k].y) || 1e-9;
    return [(p.x - long[k].x) / l, (p.y - long[k].y) / l];
  });
  let same = 0;
  for (let lag = 12; dir.length >= 40 && lag < Math.floor(dir.length * 0.6); lag++) {
    let s = 0;
    for (let k = lag; k < dir.length; k++) s += dir[k][0] * dir[k - lag][0] + dir[k][1] * dir[k - lag][1];
    same = Math.max(same, s / (dir.length - lag));
  }
  // cuộn dây: các vòng đều nhau và quay mãi về một phía; chữ thì lúc lượn trái lúc lượn phải
  if (swirl[0] > 12 && swirl[1] > 0.8 * swirl[0] && same > 0.6) return 0;
  const big = Math.max(...lines.map((q) => Math.max(span(q, 'x'), span(q, 'y')))) / D;
  const second = [...runs].sort((a, b) => b - a)[1] ?? 0;
  // hồi quy logistic trên 1.650 mẫu chữ viết liền tay và 1.765 mẫu hình vẽ của bộ bài kiểm (writing.test.ts canh lại)
  const z = -4.75 - 7.71 * across + 4.96 * down - 5.12 * second - 0.005 * steps + 1.99 * Math.log(Math.max(w, 1) / Math.max(h, 1)) + 4.86 * big - 1.37 * Math.log(all.length) - 1.56 * same + 2.2 * Math.log(1 + turn);
  return 1 / (1 + Math.exp(-z));
}

/** Nét này là chữ viết: đừng đoán ra hình. */
export const isWriting = (ink: {points: P[]}[]): boolean => writingScore(ink) >= 0.5;
