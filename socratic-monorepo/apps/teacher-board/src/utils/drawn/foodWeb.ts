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
