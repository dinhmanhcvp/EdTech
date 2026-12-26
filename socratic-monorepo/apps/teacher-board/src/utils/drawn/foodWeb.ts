/** Lưới thức ăn như một đồ thị: bậc dinh dưỡng, các chuỗi, mắt xích chung, và quần thể đổi thế nào khi mất một loài. */
export type Link = [number, number];
const DECAY = /vi sinh|vi khuẩn|nấm|phân giải|phân huỷ|phân hủy|giun đất/i;
export const isDecay = (name: string) => DECAY.test(name);

/** bậc của từng loài theo mọi chuỗi đi qua nó [thấp nhất, cao nhất]; null khi có vòng kín */
export function levelsOf(n: number, links: Link[]): [number, number][] | null {
  const out: ([number, number] | undefined)[] = Array(n).fill(undefined);
  const open = new Set<number>();
  const go = (i: number): [number, number] | null => {
    if (out[i]) return out[i]!;
    if (open.has(i)) return null;
    open.add(i);
    const food = links.filter((q) => q[1] === i).map((q) => go(q[0]));
    if (food.some((q) => !q)) return null;
    open.delete(i);
    return (out[i] = food.length ? [1 + Math.min(...food.map((q) => q![0])), 1 + Math.max(...food.map((q) => q![1]))] : [1, 1]);
  };
  for (let i = 0; i < n; i++) if (!go(i)) return null;
  return out as [number, number][];
}
/** mọi chuỗi thức ăn từ sinh vật sản xuất tới loài không bị loài nào ăn (không kể sinh vật phân giải) */
export function chainsOf(names: string[], links: Link[]): number[][] {
  const real = links.filter((q) => !isDecay(names[q[1]]));
  const out: number[][] = [];
  const go = (path: number[]) => {
    const next = real.filter((q) => q[0] === path[path.length - 1]);
    if (!next.length) path.length > 1 && out.push(path);
    else if (out.length < 200) next.forEach((q) => go([...path, q[1]]));
  };
  names.forEach((q, i) => !isDecay(q) && !real.some((e) => e[1] === i) && go([i]));
  return out;
}
/** loài có mặt trong từ hai chuỗi trở lên */
export const sharedOf = (names: string[], links: Link[]) => {
  const all = chainsOf(names, links);
  return names.map((_, i) => i).filter((i) => all.filter((c) => c.includes(i)).length > 1);
};

const LIB = [['Cỏ', 'Lúa', 'Rau', 'Tảo'], ['Thỏ', 'Châu chấu', 'Chuột', 'Sâu', 'Dê'], ['Ếch', 'Gà', 'Cáo', 'Chim sâu', 'Mèo'], ['Rắn', 'Sói', 'Cú'], ['Đại bàng', 'Hổ'], ['Diều hâu', 'Báo'], ['Đại bàng núi']];
export function guessNames(lv: [number, number][]): string[] {
  const seen = LIB.map(() => 0);
  return lv.map(([, top]) => {
    const k = Math.min(top, LIB.length) - 1;
    const n = seen[k]++;
    return LIB[k][n] ?? `Loài ${top}.${n + 1}`;
  });
}

/** dưới mức này coi như loài đó không còn */
export const GONE = 0.06;
const few = (names: string[], q: number[]) => `${q.slice(0, 3).map((i) => names[i].toLowerCase()).join(', ')}${q.length > 3 ? ` và ${q.length - 3} loài khác` : ''}`;
const sorted = (cut: number, v: number[]) => {
  const ids = v.map((_, i) => i).filter((i) => i !== cut);
  return {up: ids.filter((i) => v[i] > 1.04), low: ids.filter((i) => v[i] < 0.96 && v[i] >= GONE), gone: ids.filter((i) => v[i] < GONE)};
};
const said = (names: string[], rows: [number[], string][]) => rows.filter(([q]) => q.length).map(([q, w]) => `${few(names, q)} ${w}`).join('; ');
/** các loài đang đổi ra sao vào lúc này */
export const changes = (names: string[], cut: number, v: number[]): string => {
  const {up, low, gone} = sorted(cut, v);
  return `Mất ${few(names, [cut])}: ${said(names, [[up, 'tăng'], [low, 'giảm'], [gone, 'mất theo']]) || 'các loài khác chưa đổi rõ'}`;
};
/** lời kể chỉ đổi theo ba chặng (vừa bỏ, sau 3 ngày, ổn định) cho máy đọc kịp */
export const phase = (t: number) => (t < 1.5 ? 0 : t < 6 ? 3 : DAYS);
/** lời kể cho người không nhìn thấy hình: loài nào đổi trước, vì sao, rồi lan tới loài nào */
export function ripple(names: string[], links: Link[], cut: number, v: number[]): string {
  const {up, low, gone} = sorted(cut, v);
  const prey = (i: number) => links.some(([a, b]) => a === i && b === cut);
  const foe = (i: number) => links.some(([a, b]) => a === cut && b === i);
  const spare = (i: number) => links.some(([a, b]) => b === i && a !== cut && v[a] >= GONE);
  const bare = (i: number) => isDecay(names[cut]) && !links.some((q) => q[1] === i);
  const near = said(names, [[up.filter(prey), 'tăng vì ít bị ăn hơn'], [gone.filter(foe), 'mất theo vì hết thức ăn'], [low.filter((i) => foe(i) && spare(i)), 'chỉ giảm vì còn nguồn thức ăn khác'], [low.filter((i) => foe(i) && !spare(i)), 'giảm vì thiếu thức ăn'], [low.filter(bare), 'giảm vì đất thiếu chất khoáng']]);
  const far = said(names, [[up.filter((i) => !prey(i)), 'tăng'], [low.filter((i) => !foe(i) && !bare(i)), 'giảm'], [gone.filter((i) => !foe(i)), 'mất theo']]);
  if (!near && !far) return `Vừa bỏ ${few(names, [cut])}, các loài khác chưa kịp đổi.`;
  return near ? `Mất ${few(names, [cut])}: ${near}.${far ? ` Ảnh hưởng lan tiếp: ${far}.` : ''}` : `Mất ${few(names, [cut])}: ${far}.`;
}

const DT = 0.05;
export const DAYS = 14;
const cache = new Map<string, number[][]>();
/**
 * Số lượng từng loài so với lúc đầu (1 = không đổi) sau khi bớt loài `cut`.
 * Mỗi loài: tốc độ tăng = thức ăn thừa thiếu + tự giới hạn − bị ăn; lúc đủ loài thì mọi loài đứng yên ở mức 1.
 * shortcut: hệ số như nhau cho mọi loài nên chỉ dùng để nói chiều tăng giảm, nâng lên khi có số liệu thật.
 */
export function crowd(names: string[], links: Link[], cut: number, t: number): number[] {
  const key = JSON.stringify([names.map(isDecay), links, cut]);
  let run = cache.get(key);
  if (!run) {
    const n = names.length;
    const food = names.map((_, i) => links.filter((q) => q[1] === i).map((q) => q[0]));
    const foes = names.map((_, i) => links.filter((q) => q[0] === i && !isDecay(names[q[1]])).map((q) => q[1]));
    const dead = names.some((q, i) => i === cut && isDecay(q));
    let v: number[] = names.map(() => 1);
    run = [v];
    for (let k = 1; k * DT <= DAYS; k++) {
      const u = v;
      v = u.map((x, i) => {
        if (i === cut) return Math.max(0, x - DT * 2);
        const eat = food[i].length ? food[i].reduce((s, j) => s + u[j], 0) / food[i].length : 1;
        // mất sạch thức ăn thì chết dần; mất sinh vật phân giải thì cây thiếu chất khoáng
        const g = food[i].length && eat < 0.05 ? -1.2 : 0.8 * (eat - 1) + 0.6 * (1 - x) - (foes[i].length ? 0.35 * (foes[i].reduce((s, j) => s + u[j], 0) / foes[i].length - 1) : 0) - (dead && !food[i].length ? 0.4 * (1 - u[cut]) : 0);
        return Math.max(0, Math.min(3, x + DT * x * g));
      });
      run.push(v);
    }
    if (cache.size > 200) cache.clear();
    cache.set(key, run);
  }
  return run[Math.min(run.length - 1, Math.max(0, Math.round(t / DT)))];
}
