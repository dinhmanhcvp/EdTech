/** Sinh học ghép tự do: khung lai mọi cỡ và lưới thức ăn (nhiều chuỗi chung mắt xích, vẽ hướng nào cũng được). */
import {boxOf, dist, mid, type Pt} from './ink';
import {P, boxPts, type Fig, type Found} from './mech';
import {arrowsOf, type Subj} from './more';
import {artOf} from './sceneLife';
import {crossCards} from './sceneCross';
import type {InkGrip} from '../chalkHold';
import {around} from './grips';
import {guessNames, levelsOf} from './foodWeb';
import {leftover, type Look, type Note, type Seg} from './shapes';

const plain = (s: string) => s.replace(/\\(?:text|mathrm|mathbf)|[{}\s$\\^_]/g, '');
const SIZES = [1, 2, 4, 8];

/** giao tử đọc trên một cạnh → kiểu gene của bên đó, viết theo kí hiệu chuẩn (A, B, D; M/m/Y; P/Q/i) */
export function parentOf(tokens: string[]): {mode: string; geno: string; genes: number; letters: string[]} | null {
  const t = tokens.map((s) => s.replace(/[^A-Za-z]/g, '')).filter(Boolean);
  if (!t.length) return null;
  const two = (v: string[], rank: string) => {
    const u = [...new Set(v)].sort((a, b) => rank.indexOf(a) - rank.indexOf(b));
    return u.length === 1 ? u[0] + u[0] : u.length === 2 ? u.join('') : null;
  };
  if (t.every((q) => /^(X[A-Za-z]|Y)$/.test(q)) && t.some((q) => q[0] === 'X')) {
    const g = two(t.map((q) => (q === 'Y' ? 'Y' : q[1] === q[1].toUpperCase() ? 'M' : 'm')), 'MmY');
    return !g ? null : {mode: 'x', geno: g, genes: 1, letters: []};
  }
  if (t.every((q) => /^(I[ABO]|[iO]|Io)$/.test(q)) && t.some((q) => /^(I[ABO]?|i)$/.test(q))) {
    const g = two(t.map((q) => ({IA: 'P', IB: 'Q'})[q] ?? 'i'), 'PQi');
    return !g ? null : {mode: 'abo', geno: g, genes: 1, letters: []};
  }
  const n = t[0].length;
  if (n > 3 || t.some((q) => q.length !== n)) return null;
  let geno = '';
  const letters: string[] = [];
  for (let i = 0; i < n; i++) {
    const v = [...new Set(t.map((q) => q[i]))];
    if (new Set(v.map((c) => c.toUpperCase())).size > 1) return null;
    const std = 'ABD'[i];
    letters.push(v[0].toUpperCase());
    const has = (up: boolean) => v.some((c) => (c === c.toUpperCase()) === up);
    geno += has(true) && has(false) ? std + std.toLowerCase() : has(true) ? std + std : std.toLowerCase().repeat(2);
  }
  return {mode: '', geno, genes: n, letters};
}

/** khung lai bất kì cỡ nào: 1, 2, 4, 8 loại giao tử mỗi bên, có hay không có hàng tiêu đề */
export function punnett(L: Look, subject: Subj): Found | null {
  if (subject && subject !== 'BIOLOGY') return null;
  const {span, tol, segs, loops} = L;
  const rows = segs.filter((s) => s.tilt < 9 && s.len > 0.14 * span);
  const cols = segs.filter((s) => s.tilt > 81 && s.len > 0.14 * span);
  // bảng gộp nét kẻ trùng nhau: khung một nét và vạch kẻ thêm
  const lines = (ss: Seg[], at: (s: Seg) => number) => {
    const out: {v: number; ids: number[]; len: number}[] = [];
    ss.map((s) => ({v: at(s), i: s.i, len: s.len})).sort((p, q) => p.v - q.v).forEach((q) => {
      const last = out[out.length - 1];
      if (last && q.v - last.v < 1.1 * tol) (last.ids.push(q.i), (last.len = Math.max(last.len, q.len)));
      else out.push({v: q.v, ids: [q.i], len: q.len});
    });
    const top = Math.max(0, ...out.map((q) => q.len));
    return out.filter((q) => q.len > 0.75 * top);
  };
  const [H, V] = [lines(rows, (s) => mid(s.a, s.b).y), lines(cols, (s) => mid(s.a, s.b).x)];
  // không kẻ viền ngoài: hai vạch chéo nhau hay lưới bên trong vẫn là bảng, nhưng cần biết đang dạy Sinh
  if (H.length < 2 || V.length < 2 || H.length > 10 || V.length > 10) return null;
  const even = (q: {v: number}[]) => {
    const d = q.slice(1).map((p, i) => p.v - q[i].v);
    return Math.max(...d) < 2 * Math.min(...d);
  };
  if (!even(H) || !even(V)) return null;
  const [r, c] = [H.length - 1, V.length - 1];
  const ok = (a: number, b: number) => SIZES.includes(a) && SIZES.includes(b) && a * b > 1;
  const headed = !ok(r, c) && ok(r - 1, c - 1);
  if (!headed && !ok(r, c)) return null;
  const [m, f] = headed ? [r - 1, c - 1] : [r, c];
  const [x0, x1, y0, y1] = [V[0].v, V[c].v, H[0].v, H[r].v];
  // các vạch phải trùm hết bảng, nếu không thì chỉ là hai hình chữ nhật cạnh nhau
  if (H.some((q) => q.len < 0.8 * (x1 - x0)) || V.some((q) => q.len < 0.8 * (y1 - y0))) return null;
  const used = new Set([...H, ...V].flatMap((q) => q.ids));
  const {big: rest, labels} = leftover(L, used);
  if (rest.length || (subject !== 'BIOLOGY' && labels.length < 4) || loops.some((b) => b.size > 0.6 * span && b.kind !== 'box')) return null;
  // bảng dẹt chỉ nhận khi đang dạy Sinh: bảng số liệu cũng kẻ như vậy
  if (m !== f && subject !== 'BIOLOGY') return null;
  const genes = Math.max(1, Math.round(Math.log2(Math.max(m, f))));
  const letters = ['A', 'B', 'D'];
  /** n loại giao tử trên `genes` gene: log2(n) gene đầu dị hợp, còn lại đồng hợp lặn */
  const guess = (n: number) => letters.slice(0, genes).map((g, i) => (i < Math.log2(n) ? g + g.toLowerCase() : g.toLowerCase().repeat(2))).join('');
  const [sx, sy] = [(x1 - x0) / c, (y1 - y0) / r];
  // chữ đọc sau (`refine`) đổi bộ thẻ: vật cầm theo bản mới nhất
  let shown: Fig = {kind: 'cross', num: {}, genes, pick: {p1: guess(m), p2: guess(f)}, ...(m !== f || (headed && m < 2) ? {slim: true} : {})};
  /** ô kiểu gene bố (hàng trên), mẹ (cột trái): đưa tay sang là đổi thẻ */
  const card = (name: string, box: InkGrip['box'], key: 'p1' | 'p2'): InkGrip => ({
    name, box,
    move: (to, from, was) => {
      const v = crossCards(shown)[key];
      return {[key]: v[Math.max(0, Math.min(v.length - 1, v.indexOf(String(was[key])) + Math.round((to.x - from.x) / 60)))]};
    },
  });
  const grips = () => [
    card('kiểu gene bố', {x0: headed ? x0 + sx : x0, x1, y0: headed ? y0 : y0 - 0.7 * sy, y1: headed ? y0 + sy : y0}, 'p2'),
    card('kiểu gene mẹ', {x0: headed ? x0 : x0 - 0.7 * sx, x1: headed ? x0 + sx : x0, y0: headed ? y0 + sy : y0, y1}, 'p1'),
  ];
  return {
    grips,
    label: 'Khung lai (Punnett)', sure: subject === 'BIOLOGY', used, slots: [],
    fig: shown,
    tidy: [boxPts(x0, y0, x1, y1), ...Array.from({length: r - 1}, (_, i) => [P(x0, y0 + sy * (i + 1)), P(x1, y0 + sy * (i + 1))]), ...Array.from({length: c - 1}, (_, i) => [P(x0 + sx * (i + 1), y0), P(x0 + sx * (i + 1), y1)])],
    // giao tử bố ở hàng trên, giao tử mẹ ở cột trái
    refine: (fig, notes) => {
      const [hx, hy] = headed ? [x0 + sx, y0 + sy] : [x0, y0];
      const read = (own: Note[]) => parentOf(own.flatMap((q) => q.text.split(/[,;\s]+/)).map(plain));
      let top = read(notes.filter((q) => q.c.y < hy && q.c.x > hx).sort((p, q) => p.c.x - q.c.x));
      let side = read(notes.filter((q) => q.c.x < hx && q.c.y > hy).sort((p, q) => p.c.y - q.c.y));
      shown = fig;
      if (!top && !side) return fig;
      if (top && side && (top.mode !== side.mode || top.genes !== side.genes)) return fig;
      // bên có Y là con đực: cảnh luôn để đực ở hàng ngang
      if (side?.geno.includes('Y')) [top, side] = [side, top];
      const any = (top ?? side)!;
      const pick = {...(any.genes === genes && !any.mode ? (fig.pick as Record<string, string>) : {}), ...(side ? {p1: side.geno} : {}), ...(top ? {p2: top.geno} : {})};
      return (shown = {...fig, pick, genes: any.genes, ...(any.mode ? {mode: any.mode} : {letters: any.letters}), guess: false});
    },
  };
}

/** lưới thức ăn: tên loài (có hay không khoanh vòng) và các mũi tên nối bất kì hướng nào */
export function web(L: Look, subject: Subj): Found | null {
  if (subject && subject !== 'BIOLOGY') return null;
  const {span, D, loops} = L;
  const ringed = loops.filter((b) => b.size > 0.07 * span && b.size < 0.42 * span && b.kind !== 'triangle');
  const arrows = arrowsOf(L, new Set(ringed.flatMap((b) => b.strokes)), 0.07).filter((q) => q.len < 0.75 * span);
  if (arrows.length < 2 || arrows.length > 24) return null;
  const used = new Set(arrows.flatMap((q) => q.strokes));
  // gom nét còn lại thành tên: vòng khoanh gom mọi thứ bên trong; chữ đứng gần nhau theo hàng ngang là một tên
  type Node = {ids: number[]; b: ReturnType<typeof boxOf>};
  const nodes: Node[] = [];
  const left = new Set(D.map((_, i) => i).filter((i) => !used.has(i)));
  const take = (ids: number[]) => {
    ids.forEach((i) => left.delete(i));
    nodes.push({ids, b: boxOf(ids.flatMap((i) => D[i]))});
  };
  for (const r of ringed.sort((p, q) => q.size - p.size)) {
    const ids = [...left].filter((i) => r.strokes.includes(i) || (boxOf(D[i]).c.x > r.x0 && boxOf(D[i]).c.x < r.x1 && boxOf(D[i]).c.y > r.y0 && boxOf(D[i]).c.y < r.y1));
    if (ids.length > 1 && r.strokes.every((i) => left.has(i))) take(ids);
  }
  const hs = [...left].map((i) => boxOf(D[i])).map((b) => b.y1 - b.y0).filter((h) => h > 0.01 * span).sort((p, q) => p - q);
  const h = hs[Math.floor(hs.length * 0.7)] ?? 0.04 * span;
  while (left.size) {
    const g = [[...left][0]];
    left.delete(g[0]);
    for (let k = 0; k < g.length; k++) {
      const p = boxOf(D[g[k]]);
      for (const j of [...left]) {
        const q = boxOf(D[j]);
        if (q.x0 < p.x1 + 0.95 * h && q.x1 > p.x0 - 0.95 * h && q.y0 < p.y1 + 0.3 * h && q.y1 > p.y0 - 0.3 * h) (g.push(j), left.delete(j));
      }
    }
    take(g);
  }
  const gap = (p: Pt, b: Node['b']) => Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1));
  const near = (p: Pt) => nodes.map((q, i) => ({i, d: gap(p, q.b)})).sort((a, b) => a.d - b.d)[0];
  const links: [number, number][] = [];
  for (const q of arrows) {
    const [a, b] = [near(q.a), near(q.b)];
    if (!a || a.i === b.i || Math.max(a.d, b.d) > 0.1 * span) return null;
    if (links.some(([u, v]) => u === a.i && v === b.i)) continue;
    links.push([a.i, b.i]);
  }
  const on = nodes.map((_, i) => i).filter((i) => links.some((q) => q.includes(i)));
  if (on.length < 3 || on.length > 14 || links.length < on.length - 1) return null;
  // cụm chữ không có mũi tên nào: chỉ được là ghi chú nhỏ
  if (nodes.some((q, i) => !on.includes(i) && (q.b.size > 0.3 * span || q.ids.length > 14)) || nodes.length - on.length > 3) return null;
  const edges = links.map(([a, b]): [number, number] => [on.indexOf(a), on.indexOf(b)]);
  const seen = new Set([0]);
  for (const k of seen) edges.forEach(([a, b]) => (a === k ? seen.add(b) : b === k && seen.add(a)));
  const lv = levelsOf(on.length, edges);
  if (seen.size < on.length || !lv) return null;
  const boxes = on.map((i) => nodes[i].b);
  // khối chữ to nhỏ quá khác nhau là hình vẽ chứ không phải tên loài
  const tall = boxes.map((b) => b.y1 - b.y0).sort((p, q) => p - q);
  if (tall[tall.length - 1] > 0.3 * span || tall[tall.length - 1] > 4.5 * Math.max(tall[0], 0.5 * tall[tall.length >> 1])) return null;
  const fig: Fig = {kind: 'web', num: {}, names: guessNames(lv), xy: boxes.map((b) => [Math.round(b.c.x), Math.round(b.c.y)]), links: edges, guess: true};
  /** đặt tay lên loài nào rồi nhấc ra: bớt loài đó; nhấc loài đang bị bớt thì trả lại */
  const grips = () => boxes.map((b, k): InkGrip => ({
    name: `loài thứ ${k + 1}`, box: around([P(b.x0, b.y0), P(b.x1, b.y1)], 6),
    move: (to, from, was) => ({cut: dist(to, from) < 40 ? String(was.cut) : String(was.cut) === String(k) ? '-1' : String(k)}),
  }));
  return {
    label: 'Lưới thức ăn', sure: false, used, slots: [], fig, grips,
    tidy: arrows.flatMap((q) => {
      const d = dist(q.a, q.b) || 1;
      const [ux, uy] = [(q.b.x - q.a.x) / d, (q.b.y - q.a.y) / d];
      return [[q.a, q.b], [P(q.b.x - ux * 12 - uy * 7, q.b.y - uy * 12 + ux * 7), q.b, P(q.b.x - ux * 12 + uy * 7, q.b.y - uy * 12 - ux * 7)]];
    }),
    refine: (f, notes) => {
      const names = boxes.map((b, k) => notes.filter((q) => gap(q.c, b) < 0.06 * span && boxes.every((o) => gap(q.c, o) >= gap(q.c, b) || o === boxes[k])).sort((p, q) => p.c.x - q.c.x).map((q) => q.text.replace(/\\(?:text|mathrm)|[{}\\$]/g, '').trim()).join(' ').trim());
      const good = names.filter((q) => artOf(q)).length;
      return good >= Math.max(2, 0.5 * names.length) && names.every((q) => q.length > 1) ? {...f, names: names.map((q) => q[0].toUpperCase() + q.slice(1)), guess: false} : f;
    },
  };
}
