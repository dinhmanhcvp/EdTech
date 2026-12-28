/**
 * Máy nghe đưa nhiều phương án: chọn phương án bảng hiểu được nhất. `score` do nơi gọi chấm (càng cao càng hiểu);
 * ngang điểm thì giữ chữ máy tin nhất.
 */
export {soundKey} from './heardFix';

export function pickHeard(text: string, alts: string[], score: (t: string) => number): string {
  let best = text;
  let top = alts.length ? score(text) : 0;
  for (const a of alts) {
    const s = score(a);
    if (s > top) [best, top] = [a, s];
  }
  return best;
}
