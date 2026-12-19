/**
 * ĐƯỜNG THẲNG ĐẶT TÊN BẰNG CHỮ THƯỜNG ("d", "d'", "Δ" đã thành chữ) và TIA "Ax", "By": bộ dựng chỉ hiểu đường qua hai điểm tên hoa,
 * nên mỗi đường có tên được thay bằng một điểm phụ W (chữ hoa chưa dùng) trên đường đó:
 *   "d qua A ∥ BC", "qua A kẻ d ⊥ BC", "d ∥ BC, d qua A", "Ax ⊥ AB", "tia Ax ∥ BC", "d ⊥ AB tại A", "d là tiếp tuyến tại A của (O)"
 *   → "đường phụ W qua A song song BC"; mọi chỗ nhắc tới d sau đó → "AW" ("d ∩ AC = N" → "AW giao AC = N", "BM ⊥ d tại M", "E ∈ d").
 * Điểm phụ đổi thành điểm ẩn tên ở cuối (`hideLineHelpers`), nhãn "d" / "x" vẽ ở đầu đường.
 * Chạy trong normalizeProblem SAU khi kí hiệu đã thành chữ, TRƯỚC khi tên điểm chữ thường thành chữ hoa (để "d" không thành điểm D).
 */

/** ngữ cảnh dùng chung cho mọi phần của một đề (đường d định nghĩa ở đề, phần b nhắc lại d) */
export interface LineCtx {
  /** tên đường → chữ điểm phụ và điểm đi qua */
  lines: Map<string, {w: string; p: string}>;
  /** chữ điểm phụ → nhãn hiển thị ("d", "x") */
  helpers: Record<string, string>;
  /** tia của GÓC / tia đứng riêng do angleRays đặt (không có quan hệ): điểm "thuộc" nó là điểm trên tia */
  rays?: Set<string>;
}
export const newLineCtx = (): LineCtx => ({lines: new Map(), helpers: {}, rays: new Set()});

const P = "[A-Za-z]'?";
const SEG = "[A-Za-z]'?[A-Za-z]'?";
/** tên đường: một chữ thường (có thể kèm ') hoặc tia "Ax" (chữ hoa + x, y, z, t, m, n) */
const LN = "(?:[A-Z][xyztmn]|[a-z])'?";
const NB = "(?<![\\p{L}'])(?<!(?:qua|tại|điểm|ở|từ|của|thuộc)\\s*)";
const NA = "(?![\\p{L}'])";
const REL = '(song song|vuông góc)';
const POOL = 'WVUTQKJZYXGF';

interface Def {
  p?: string;
  rel?: string;
  xy?: string;
  /** đường là tiếp tuyến tại p của đường tròn tâm o */
  o?: string;
  side?: string;
  at: number;
}

const isLengthCtx = (t: string, at: number, len: number) => /(?:=|bằng|cạnh|bên|kính|đáy|[+\-*/·√\d(;])\s*$/u.test(t.slice(Math.max(0, at - 10), at)) || /^\s*[√²\d]/u.test(t.slice(at + len, at + len + 3));

export function namedLines(t0: string, ctx: LineCtx): string {
  let t = t0;
  const defs = new Map<string, Def>();
  const def = (n: string, at: number) => defs.get(n) ?? (defs.set(n, {at}), defs.get(n)!);
  const ray = (n: string) => /^[A-Z][xyztmn]'?$/.test(n);
  const re = (s: string) => new RegExp(s, 'gu');
  const DEF_MARK = (n: string) => `\u0001${n}\u0001`;
  const drops: string[] = [];
  const consumed: [number, number, string][] = []; // khoảng đã đọc làm định nghĩa → chỗ thay
  const take = (m: RegExpMatchArray, repl: string) => consumed.push([m.index!, m.index! + m[0].length, repl]);
  const free = (m: RegExpMatchArray) => !consumed.some(([a, b]) => m.index! < b && m.index! + m[0].length > a);
  const tail = (n: string, m: RegExpMatchArray) => (/^\s*,?\s*(?:cắt|giao)/u.test(t.slice(m.index! + m[0].length)) ? `; ${n} ` : '');

  // "qua A kẻ (đường thẳng / tia) d ∥ BC"
  for (const m of t.matchAll(re(`${NB}[Qq]ua\\s*(?:điểm\\s*)?(${P})\\s*,?\\s*(?:kẻ|vẽ|dựng)\\s*(?:đường thẳng\\s*|tia\\s*)?(${LN})\\s*(?:,\\s*)?${REL}\\s*(?:với\\s*)?(?:đường thẳng\\s*)?(${SEG}|${LN})${NA}`))) {
    if (!free(m)) continue;
    Object.assign(def(m[2], m.index!), {p: m[1], rel: m[3], xy: m[4]});
    take(m, DEF_MARK(m[2]) + tail(m[2], m));
  }
  // "(đường thẳng / tia) d (đi) qua A (và) ∥ BC"
  for (const m of t.matchAll(re(`(?:(?:đường thẳng|tia)\\s*)?${NB}(${LN})\\s*(?:đi\\s*)?qua\\s*(?:điểm\\s*)?(${P})${NA}(?:\\s*(?:,|và)?\\s*${REL}\\s*(?:với\\s*)?(?:đường thẳng\\s*)?(${SEG}|${LN})${NA})?`))) {
    if (!free(m)) continue;
    const d = def(m[1], m.index!);
    d.p = m[2];
    if (m[3]) Object.assign(d, {rel: m[3], xy: m[4]});
    take(m, DEF_MARK(m[1]) + tail(m[1], m));
  }
  // "d là tiếp tuyến (của (O)) tại A", "tiếp tuyến d của (O) tại A"
  for (const m of t.matchAll(re(`(?:${NB}(${LN})\\s*là\\s*(?:một\\s*)?tiếp tuyến|tiếp tuyến\\s*(${LN}))\\s*(?:của\\s*|với\\s*)?(?:(?:đường tròn\\s*)?\\(\\s*([A-Z]'?)\\s*(?:[;,][^()]*)?\\)\\s*)?tại\\s*(?:điểm\\s*)?(${P})${NA}(?:\\s*(?:của\\s*)?(?:đường tròn\\s*)?\\(\\s*([A-Z]'?)\\s*(?:[;,][^()]*)?\\))?`))) {
    const n = m[1] ?? m[2];
    const o = m[3] ?? m[5];
    if (!free(m) || !o) continue;
    Object.assign(def(n, m.index!), {p: m[4], o});
    take(m, DEF_MARK(n) + tail(n, m));
  }
  // "(tia / đường thẳng) d ∥ BC (tại A)", "Ax ⊥ AB"
  for (const m of t.matchAll(re(`(?:(?:đường thẳng|tia)\\s*)?${NB}(${LN})\\s*${REL}\\s*(?:với\\s*)?(?:đường thẳng\\s*)?(${SEG}|${LN})${NA}(?:\\s*tại\\s*(?:điểm\\s*)?(${P})${NA})?`))) {
    if (!free(m) || (m[1].length === 1 && isLengthCtx(t, m.index!, 1))) continue;
    const d = def(m[1], m.index!);
    Object.assign(d, {rel: m[2], xy: m[3]});
    if (m[4]) d.p = m[4];
    take(m, DEF_MARK(m[1]) + tail(m[1], m));
  }
  // tia Ax: đi qua A; "(Ax, C cùng phía (đối với AB))", "Ax, C cùng phía": phía của tia
  for (const [n, d] of defs) {
    if (ray(n)) d.p ??= n[0];
    const side = re(`${n}\\s*(?:,|và)\\s*(${P})\\s*(?:nằm\\s*)?(?:(cùng|khác)|thuộc cùng)\\s*(?:một\\s*)?(?:nửa mặt phẳng|phía)`).exec(t) ?? re(`${n}\\s*(?:nằm\\s*)?(?:(cùng|khác) phía|thuộc nửa mặt phẳng chứa)\\s*(?:với\\s*)?(?:điểm\\s*)?(${P})`).exec(t);
    if (side) {
      const [pt, kind] = /^[A-Za-z]'?$/.test(side[1] ?? '') ? [side[1], side[2]] : [side[2], side[1]];
      d.side = `${kind === 'khác' ? 'khác ' : ''}phía ${pt}`;
      drops.push(side[0]);
    }
  }
  if (!defs.size && !ctx.lines.size) return objectLines(t);
  // định nghĩa chưa đủ (thiếu điểm qua hoặc phương): trả lại nguyên văn để bộ dựng báo chưa hiểu
  // tia tiếp tuyến của nửa đường tròn ("Ax, By là tt", "tiếp tuyến Ax"): bộ đường tròn đã dựng riêng (giao với tiếp tuyến tại A)
  const tangentRay = (n: string) => ray(n) && (re(`tiếp tuyến\\s*(?:[A-Z][a-z]'?\\s*(?:,|và)\\s*)*${n}${NA}`).test(t) || re(`${NB}${n}(?:\\s*(?:,|và)\\s*[A-Z][a-z]'?)*\\s*(?:là|:)\\s*(?:(?:hai|các|2)\\s*)?(?:tia\\s*)?tiếp tuyến`).test(t));
  const done = new Map<string, Def>([...defs].filter(([n, d]) => d.p && (d.o || (d.rel && d.xy)) && !tangentRay(n)));
  let out = '';
  let pos = 0;
  for (const [a, b, r] of consumed.sort((x, y) => x[0] - y[0])) {
    out += t.slice(pos, a);
    const n = /^\u0001(.+?)\u0001/.exec(r)?.[1];
    out += n && !done.has(n) ? t.slice(a, b) : r;
    pos = b;
  }
  t = out + t.slice(pos);
  // bỏ lời chỉ phía (kể cả ngoặc bao quanh): đã dùng khi dựng
  for (const d0 of drops) {
    const at = t.indexOf(d0);
    if (at < 0) continue;
    const close = d0.length + t.slice(at + d0.length).search(/[);,.\n]|$/u);
    const open = t.slice(0, at).trimEnd().endsWith('(');
    const end = at + close + (open && t[at + close] === ')' ? 1 : 0);
    t = `${open ? t.slice(0, t.slice(0, at).lastIndexOf('(')) : t.slice(0, at)} ${t.slice(end)}`;
  }
  // chữ điểm phụ: chưa xuất hiện trong đề (cả chữ thường đứng riêng như tên điểm gõ thường)
  const used = new Set([...(t.match(/[A-Z]/g) ?? []), ...[...t.matchAll(/(?<![\p{L}])([a-z]{1,4})(?![\p{L}])/gu)].flatMap((k) => k[1].toUpperCase().split('')), ...Object.keys(ctx.helpers)]);
  for (const [n, d] of done) {
    if (ctx.lines.has(n)) continue;
    const w = [...POOL].find((c) => !used.has(c));
    if (!w) break;
    used.add(w);
    ctx.lines.set(n, {w, p: d.p!.toUpperCase()});
    ctx.helpers[w] = ray(n) ? n.slice(1) : n;
  }
  // mệnh đề dựng đường phụ ở chỗ định nghĩa đầu tiên; định nghĩa lặp lại bỏ đi
  const seen = new Set<string>();
  t = t.replace(/\u0001(.+?)\u0001/g, (_w, n: string) => {
    const L = ctx.lines.get(n);
    const d = done.get(n);
    if (!L || !d || seen.has(n)) return ' ';
    seen.add(n);
    const what = d.o ? `tiếp tuyến tâm ${d.o}` : `${d.rel} ${ctx.lines.get(d.xy!) ? `${ctx.lines.get(d.xy!)!.p}${ctx.lines.get(d.xy!)!.w}` : d.xy}`;
    return `đường phụ ${L.w} qua ${L.p} ${what}${d.side ? ` ${d.side}` : ''}${ray(n) ? ' tia' : ''}`;
  });
  // mọi chỗ còn nhắc tên đường → đoạn qua điểm và điểm phụ
  for (const [n, L] of ctx.lines) {
    const esc = n;
    t = t.replace(re(`(?<![\\p{L}'])${esc}(?![\\p{L}'])`), (w: string, at: number, all: string) => {
      // "= a", "cạnh a" là độ dài; nhưng "D = d giao d'", "BM vuông góc d" là tên đường
      const lineCtx = /^\s*(?:giao|cắt|song song|vuông góc)/u.test(all.slice(at + w.length)) || /(?:giao|cắt|song song|vuông góc|thuộc|với|tia)\s*$/u.test(all.slice(Math.max(0, at - 14), at));
      if (n.length === 1 && !lineCtx && isLengthCtx(all, at, w.length)) return w;
      // "phía C", "qua A" của chính mệnh đề dựng: không phải nhắc tên đường
      if (/đường phụ\s*[A-Z]\s*qua\s*$/u.test(all.slice(Math.max(0, at - 20), at))) return w;
      const isRay = /^[A-Z][xyztmn]/.test(n);
      return isRay && /thuộc\s*(?:tia\s*)?$/u.test(all.slice(Math.max(0, at - 12), at)) && !/tia\s*$/u.test(all.slice(Math.max(0, at - 6), at)) ? `tia ${L.p}${L.w}` : `${L.p}${L.w}`;
    });
  }
  return objectLines(t);
}

/** Đường không tên làm BỔ NGỮ: "XY cắt đường thẳng qua P ∥ UV tại E" → "P kẻ song song UV cắt XY tại E" (dạng bộ đường tròn đã hiểu). */
function objectLines(t: string): string {
  // "tiếp tuyến chung ngoài BC (B ∈ (O), C ∈ (O'))": tiếp điểm do tiếp tuyến chung xác định, lời trong ngoặc bỏ đi
  t = t.replace(/([Tt]iếp tuyến chung\s*(?:ngoài|trong)?(?:\s*[A-Z]'?[A-Z]'?)?)\s*\((?:[^()]|\([^()]*\))*\)/gu, '$1');
  // … hoặc viết thành mệnh đề riêng ngay sau: "tiếp tuyến chung ngoài BC, B ∈ (O), C ∈ (O')"
  for (const k of [...t.matchAll(/(?:[Tt]iếp tuyến chung\s*(?:ngoài|trong)?\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])|(?<![A-Za-z'])([A-Z]'?)([A-Z]'?)\s*là\s*(?:một\s*)?[Tt]iếp tuyến chung)/gu)]) {
    for (const p of [k[1] ?? k[3], k[2] ?? k[4]]) t = t.replace(new RegExp(`[,;.]\\s*${p}\\s*thuộc\\s*(?:đường tròn\\s*)?\\(\\s*[A-Z]'?\\s*(?:[;,][^()]*)?\\)(?=\\s*(?:[,;.\\n]|$))`, 'u'), '');
  }
  // "tiếp tuyến chung (trong) tại A" của hai đường tròn tiếp xúc = tiếp tuyến tại A của một trong hai
  t = t.replace(/([Tt])iếp tuyến chung\s*(?:trong\s*)?tại/gu, "$1iếp tuyến tại");
  // "D ∈ tia AW; AD = AB" (đẳng thức nói về chính điểm ấy viết thành mệnh đề riêng) → "D thuộc tia AW sao cho AD = AB"
  t = t.replace(new RegExp(`(?<![\\p{L}'])(${P})\\s*thuộc\\s*((?:tia\\s*)?${SEG})\\s*[;,]\\s*((?:\\1${P}|${P}\\1)\\s*=\\s*[^;,.\\n]+)`, 'gu'), '$1 thuộc $2 sao cho $3');
  return t.replace(
    new RegExp(`(?<![\\p{L}'])(${SEG})\\s*(?:cắt|giao)\\s*(?:đường thẳng|đường)\\s*(?:đi\\s*)?qua\\s*(?:điểm\\s*)?(${P})\\s*(?:và\\s*)?${REL}\\s*(?:với\\s*)?(${SEG})\\s*(?:tại|ở|=)\\s*(?:điểm\\s*)?(${P})${NA}`, 'gu'),
    '$2 kẻ $3 $4 cắt $1 tại $5',
  );
}

/**
 * GÓC / TIA tên chữ thường (lớp 6–7): "góc xOy", "góc nhọn xOy", "tia Ox, Oy", "Oz là tia phân giác", "A ∈ Ox".
 * Mỗi tia Ox, Oy, Oz… thay bằng điểm phụ (chữ hoa chưa dùng) ở đầu tia, nhãn x / y / z vẽ ở đó: "góc xOy" → "góc WOV", "Ox" → "OW".
 * Phải chạy TRƯỚC namedLines (đường có quan hệ: "Ax ⊥ AB") và trước khi tên điểm gõ thường thành chữ hoa.
 */
export function angleRays(t: string, ctx: LineCtx): string {
  const ang = /(?<![\p{L}])góc\s+(?:(?:nhọn|tù|vuông|bẹt)\s+)?([a-z]'?)([A-Z])([a-z]'?)(?![\p{L}'])/u.exec(t);
  // tia là hình gốc chỉ khi đề không có hình nào khác (không đụng "tam giác ABC, tia Ax ⊥ AB", tiếp tuyến Ax của nửa đường tròn…)
  const bare = !/tam giác|tứ giác|hình|đường tròn|\(|đoạn|chóp|lăng trụ|tứ diện|tiếp tuyến|[△Δ∆]/u.test(t);
  const tia = ang || !bare ? null : /(?<![\p{L}])tia\s+(?:đối nhau\s+)?([A-Z])([a-z]'?)\s*(?:,|và)\s*(?:tia\s+)?\1([a-z]'?)(?![\p{L}'])/u.exec(t);
  // một tia đứng riêng ("Trên tia Ox lấy hai điểm A, B")
  const one = ang || tia || !bare ? null : /(?<![\p{L}])tia\s+([A-Z])([a-z]'?)(?![\p{L}'])/u.exec(t);
  const O = ang?.[2] ?? tia?.[1] ?? one?.[1];
  if (!O) return t;
  const first = ang ? [ang[1], ang[3]] : tia ? [tia[2], tia[3]] : [one![2]];
  const RAY = new RegExp(`(?<![\\p{L}'])${O}([a-z]'?)(?![\\p{L}'])`, 'gu');
  const rays = [...new Set([...first, ...[...t.matchAll(RAY)].map((m) => m[1])])];
  const used = new Set([...(t.match(/[A-Z]/g) ?? []), ...Object.keys(ctx.helpers)]);
  const w = new Map<string, string>();
  // tia có quan hệ ("Ox ⊥ AB", "Ox là tiếp tuyến"): để namedLines dựng
  if (rays.some((r) => new RegExp(`(?<![\\p{L}'])${O}${r}\\s*(?:vuông góc|song song|là\\s*(?:một\\s*)?tiếp tuyến)`, 'u').test(t))) return t;
  for (const r of rays) {
    const have = ctx.lines.get(`${O}${r}`);
    const c = have?.w ?? [...POOL].find((k) => !used.has(k));
    if (!c) return t;
    used.add(c);
    w.set(r, c);
    if (!have) {
      ctx.lines.set(`${O}${r}`, {w: c, p: O});
      ctx.helpers[c] = r;
    }
    (ctx.rays ??= new Set()).add(`${O}${c}`);
  }
  // tên góc ghép từ hai tia ("xOy", "yOz") rồi đến từng tia ("Ox")
  t = t.replace(new RegExp(`(?<![\\p{L}'])([a-z]'?)${O}([a-z]'?)(?![\\p{L}'])`, 'gu'), (m, a: string, b: string) => (w.has(a) && w.has(b) ? `${w.get(a)}${O}${w.get(b)}` : m));
  return t.replace(RAY, (m, r: string) => (w.has(r) ? `${O}${w.get(r)}` : m));
}
