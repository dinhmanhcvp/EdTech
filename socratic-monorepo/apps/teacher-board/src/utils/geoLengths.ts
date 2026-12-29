/**
 * ĐỘ DÀI ĐỀ CHO trên hình dựng: đọc từ lời đề (gõ, chữ viết đọc ra, giọng nói đều đi qua `buildScene`), nắn hình phẳng cho đúng tỉ lệ,
 * và cho nhãn "3 cm" ghi trên đúng cạnh. Đề không cho độ dài nào thì không có nhãn nào; không bao giờ ghi độ dài tính ra được.
 */
import {fitCons, inferCons, type Fit, type P2} from './geoConstraints';
import {evalLength, type GeoLength} from './geometryProblem';
import type {V3} from './solids';

const UNIT = 'mm|cm|dm|km|m';
const PER: Record<string, number> = {mm: 1, cm: 10, dm: 100, m: 1000, km: 1e6};
const SEG = "[A-Z]'?[A-Z]'?";
/** số đo: "3", "2,5", "2√3", "a√2", "3a/2", "(a√3)/2" */
const VAL = '(?:\\(?\\s*(?:\\d+(?:[.,]\\d+)?\\s*)?(?:a(?![\\p{L}])\\s*)?(?:√\\s*(?:\\d+|\\(\\s*\\d+\\s*\\))\\s*)?\\)?(?:\\s*\\/\\s*\\(?\\s*\\d+\\s*\\)?)?)';
/** sau số trần: không phải góc, phép tính, bội của đoạn khác ("AB = 2 AD"); "AB = 3 AC = 4" đọc liền thì vẫn nhận */
const BARE = "(?![\\p{L}\\d²³°√(,.]*[\\p{L}\\d²³°√(]|\\s*(?:°|độ(?!\\s*dài)|[+*/\\-·]|[A-Z]'?[A-Z]'?(?![A-Z'])(?!\\s*(?:=|bằng|dài|là|\\d))))";
const NUM = `(${VAL})(?:\\s*(${UNIT})(?![\\p{L}\\d²³/^])|${BARE})`;
const NUMS = new RegExp(NUM, 'gu');
/** độ dài bằng chữ: "2x", "x + 3", "3x - 1", "(x + 1)/2", "2(x + 1)", "b", "R√3" */
const TERM = "(?:\\d+(?:[.,]\\d+)?\\s*)?(?:[a-zR](?![\\p{L}']))?(?:\\s*√\\s*\\d+)?";
const SYM = `((?:\\d+\\s*)?\\(\\s*${TERM}(?:\\s*[+\\-−]\\s*${TERM})+\\s*\\)(?:\\s*\\/\\s*\\d+)?|${TERM}(?:\\s*[+\\-−]\\s*${TERM})*(?:\\s*\\/\\s*\\d+)?)(?:\\s*(${UNIT}))?(?=\\s*(?:$|[,;)]|(?:và|thì|với|sao cho)(?![\\p{L}])|[A-Z]'?[A-Z]'?\\s*=))`;
const pair = (s: string) => (s.match(/[A-Z]'?/g) ?? []) as string[];
const asked = /(?<![\p{L}])(?:chứng minh|cmr|c\/m|tính|tìm|hỏi|so sánh|xác định)(?![\p{L}])/iu;

/** `v` = 0: độ dài bằng chữ không so tỉ lệ được ("x + 3"), chỉ ghi nhãn */
interface Given {a: string; b: string; v: number; num: string; unit: string}

/** "mét", "xen ti mét" viết bằng chữ về kí hiệu */
export const symbols = (t: string) =>
  t
    .replace(/(?<=\d\s*)(?:xăng|xen|sen|xem|cen)[ -]?ti[ -]?(?:mét)?(?![\p{L}])/giu, ' cm')
    .replace(/(?<=\d\s*)(?:mi[ -]?li|mi[ -]?ni)[ -]?mét(?![\p{L}])/giu, ' mm')
    .replace(/(?<=\d\s*)(?:đề|đê)[ -]?xi[ -]?mét(?![\p{L}])/giu, ' dm')
    .replace(/(?<=\d\s*)ki[ -]?lô[ -]?mét(?![\p{L}])/giu, ' km')
    .replace(/(?<=\d\s*)mét(?![\p{L}])/giu, ' m')
    .replace(/(\d) +(?=(?:mm|cm|dm|km|m)(?![\p{L}]))/gu, '$1 ');

/** "Tính BC biết AB = 3 cm": phần sau "biết" là số liệu, phần trước là điều phải tìm */
const known = (t: string) => t.replace(/(?<![\p{L}])(?:chứng minh|tính|tìm|hỏi|xác định)(?![\p{L}])[^.;\n]*?(?<![\p{L}])biết(?: rằng| là)?(?![\p{L}])/giu, ' ');

/** Lời đề nói gọn theo tên hình ("ba cạnh lần lượt là 5, 6, 7 cm", "dài 8 cm rộng 5 cm", "cạnh 4 cm", "cạnh huyền 10") → [đoạn, số đo] */
function byShape(t: string, title: string, ring: string[], apex: string | null, tops: string[]): [string, string][] {
  const out: [string, string][] = [];
  const side = (i: number) => ring[i % ring.length] + ring[(i + 1) % ring.length];
  const say = (head: string, n = 1) => {
    const m = new RegExp(`(?<![\\p{L}])(?:${head})(?![\\p{L}])\\s*(?:lần lượt\\s*)?(?:có\\s*)?(?:độ dài\\s*)?(?:lần lượt\\s*)?(?:là|bằng|dài|=|:)?\\s*((?:${VAL}\\s*(?:${UNIT})?\\s*(?:,|;|và|x|×|\\s)\\s*){${n - 1}}${VAL}\\s*(?:${UNIT})?)(?![\\p{L}\\d²³°])`, 'iu').exec(t);
    const v = m ? [...m[1].matchAll(NUMS)].filter((x) => x[1].trim()).map((x) => x[0].trim()) : [];
    if (v.length === n) return v;
    const s = n === 1 ? new RegExp(`(?<![\\p{L}])(?:${head})(?![\\p{L}])\\s*(?:có\\s*)?(?:độ dài\\s*)?(?:là|bằng|dài|=|:)?\\s*${SYM}`, 'u').exec(t) : null;
    return s?.[1].trim() ? [`${s[1]} ${s[2] ?? ''}`] : null;
  };
  const put = (segs: string[], v: string[] | null) => v?.forEach((x, i) => segs[i] && out.push([segs[i], x]));
  const flat = !apex && !tops.length;
  if (ring.length === 3 && flat) {
    put([side(0), side(1), side(2)], say('(?:ba|các|3) cạnh', 3));
    const right = /vuông(?: cân)? tại ([A-Z]'?)/u.exec(title)?.[1];
    const top = /cân tại ([A-Z]'?)/u.exec(title)?.[1];
    const others = (x: string) => ring.filter((n) => n !== x);
    if (right) {
      put(others(right).map((n) => right + n), say('(?:hai|các|2) cạnh góc vuông', 2));
      put([others(right).join('')], say('cạnh huyền'));
    }
    if (top) {
      put([top + others(top)[0]], say('cạnh bên'));
      put([others(top).join('')], say('cạnh đáy|đáy'));
    }
    if (/đều/u.test(title)) put([side(0)], say('cạnh'));
  }
  if (ring.length === 4) {
    if (/chữ nhật/u.test(title)) {
      put([side(0)], say('chiều dài|dài'));
      put([side(1)], say('chiều rộng|rộng'));
      if (tops.length) put([ring[0] + tops[0]], say('chiều cao|cao'));
      put(tops.length ? [side(0), side(1), ring[0] + tops[0]] : [side(0), side(1)], say('kích thước|(?:các|hai|ba) kích thước', tops.length ? 3 : 2));
    }
    if (flat && /thang/u.test(title)) {
      put([side(0)], say('đáy lớn'));
      put([side(2)], say('đáy (?:nhỏ|bé)'));
    }
    if (flat && /thoi/u.test(title)) put([ring[0] + ring[2], ring[1] + ring[3]], say('(?:hai|các|2) đường chéo', 2));
    if (/vuông|thoi|lập phương/u.test(title) && !/thang/u.test(title)) put([side(0)], say('cạnh'));
    if (flat) put([0, 1, 2, 3].map(side), say('(?:bốn|các|4) cạnh', 4));
  }
  if (!flat) {
    put([side(0)], say(/đáy[^.;]*(?:vuông|đều|thoi)[^.;]*cạnh|đều/iu.test(t) ? 'cạnh đáy|cạnh' : 'cạnh đáy'));
    put([apex ? apex + ring[0] : ring[0] + tops[0]], say('cạnh bên'));
  }
  if (/đoạn thẳng/iu.test(title) && ring.length === 2) put([ring.join('')], say('độ dài|dài'));
  return out;
}

/** Mọi độ dài đề cho, theo thứ tự nhắc tới. `text` đã chuẩn hóa tên điểm. */
export function givenLengths(text: string, title = '', ring: string[] = [], apex: string | null = null, tops: string[] = []): Given[] {
  const t = known(symbols(text));
  const found: [string, string][] = [];
  // "AB = AC = 5 cm", "AB dài 5 cm", "AB 5 cm"
  for (const clause of t.split(/[;\n]|\.(?=\s|$)/)) {
    const stop = asked.exec(clause)?.index ?? Infinity;
    const re = new RegExp(`(?<![\\p{L}'.·]|[+*/\\-]\\s*)((?:${SEG}\\s*=\\s*)*${SEG})(?:\\s*(?:=|bằng|dài|là|có độ dài(?: là| bằng)?)\\s*|\\s+(?=\\d+(?:[.,]\\d+)?\\s*(?:${UNIT})(?![\\p{L}])))${NUM}`, 'gu');
    for (const m of clause.matchAll(re)) if (m.index! < stop && m[2].trim()) for (const s of m[1].split('=')) found.push([s.trim(), `${m[2]} ${m[3] ?? ''}`]);
    const sym = new RegExp(`(?<![\\p{L}'.·]|[+*/\\-]\\s*|ve[ck]\\s*t[oơ]\\s*|(?:∩|giao|cắt)\\s*)((?:${SEG}\\s*=\\s*)*${SEG})\\s*(?:=|bằng|dài)\\s*${SYM}`, 'gu');
    for (const m of clause.matchAll(sym)) if (m.index! < stop && m[2].trim()) for (const s of m[1].split('=')) found.push([s.trim(), `${m[2]} ${m[3] ?? ''}`]);
  }
  if (ring.length) for (const [s, v] of byShape(t.split(/(?:^|[.;,\n]\s*)(?:tính|tìm|chứng minh)(?![\p{L}])/iu)[0], title, ring, apex, tops)) found.push([s, v]);
  const seen = new Set<string>();
  const out: Given[] = [];
  for (const [s, raw] of found) {
    const [a, b, more] = pair(s);
    const m = new RegExp(`^\\s*(${VAL})\\s*(${UNIT})?\\s*$`, 'u').exec(raw);
    const sym = m || !a || !b || more ? null : new RegExp(`^\\s*${SYM}\\s*$`, 'u').exec(raw);
    const key = [a, b].sort().join('|');
    if (sym && a !== b && !seen.has(key) && /[a-zR]/.test(sym[1])) {
      seen.add(key);
      out.push({a, b, v: 0, num: sym[1].trim().replace(/\s*([+−-])\s*/g, ' $1 ').replace(/(?<=[\d(])\s+(?=[a-zR(])|\s+(?=[√/)])/g, ''), unit: sym[2] ?? ''});
      continue;
    }
    const v = m && a && b && !more ? evalLength(m[1]) : null;
    if (!m || a === b || v === null || !(v > 0) || seen.has(key)) continue;
    seen.add(key);
    out.push({a, b, v, num: m[1].trim().replace(/\s+/g, '').replace(/√\((\d+)\)/g, '√$1').replace(/^\(([^()]*)\)/, '$1').replace('.', ','), unit: m[2] ?? ''});
  }
  // "AB = 3, AC = 4 cm": đơn vị nói một lần dùng cho cả các số còn lại
  const units = [...new Set(out.map((x) => x.unit).filter(Boolean))];
  if (units.length === 1) for (const x of out) if (/^[\d,√/]+$/.test(x.num)) x.unit = units[0];
  if (units.length > 1) for (const x of out) x.v *= PER[x.unit || units[0]] / Math.min(...units.map((u) => PER[u]));
  return out;
}

/** Bán kính, đường kính đề cho bằng số của các đường tròn: "(O; 5 cm)", "đường tròn tâm O bán kính 5 cm", "đường kính 10 cm". `text`: lời đề chưa chuẩn hóa. */
export function givenRadii(text: string): {o: string | null; label: string; d?: true; v: number}[] {
  const t = known(symbols(text)).replace(/(?<![\p{L}])(?:tính|tìm|chứng minh)(?![\p{L}])[^.;\n]*/giu, ' ');
  const out: {o: string | null; label: string; d?: true; v: number}[] = [];
  const add = (o: string | null, num: string, unit: string | undefined, d?: true) => {
    const v = evalLength(num);
    if (v && v > 0 && !out.some((x) => x.o === o)) out.push({o, label: lengthLabel({num: num.replace(/\s+/g, '').replace('.', ','), unit: unit ?? ''}), v, ...(d && {d})});
  };
  for (const m of t.matchAll(new RegExp(`(?<![\\p{L}\\d'])\\(\\s*([A-Za-z]'?)\\s*[;,]\\s*(?:[Rr]\\s*=\\s*)?(${VAL})\\s*(${UNIT})?\\s*\\)`, 'gu'))) if (m[2].trim()) add(m[1].toUpperCase(), m[2], m[3]);
  for (const m of t.matchAll(new RegExp(`(?<![\\p{L}])(bán|đường) kính(?: (?:đáy|của nó))?\\s*(?:[Rrd]\\s*(?==))?\\s*(?:=|bằng|là|dài)?\\s*${NUM}`, 'giu'))) {
    if (!m[2]?.trim()) continue;
    const o = [...t.slice(Math.max(0, m.index! - 45), m.index!).matchAll(/(?:tâm\s+|\(\s*)([A-Za-z]'?)(?![\p{L}'])/gu)].pop()?.[1].toUpperCase() ?? null;
    add(o, m[2], m[3], m[1].toLowerCase() === 'đường' ? true : undefined);
  }
  return out;
}

/** Hình nón, trụ, cầu: bán kính đáy, chiều cao, đường sinh, đường kính đề cho → đoạn tương ứng trên hình dựng. `order`: tên điểm theo thứ tự dựng. */
export function roundLengths(text: string, title: string, order: string[]): Given[] {
  const t = known(symbols(text));
  const say = (head: string) => {
    const m = new RegExp(`(?<![\\p{L}])(?:${head})\\s*(?:[RrhHlLd]\\s*(?==))?\\s*(?:=|bằng|là|dài)?\\s*${NUM}`, 'u').exec(t);
    return m?.[1].trim() ? {v: evalLength(m[1]) ?? 0, num: m[1].trim().replace(/\s+/g, '').replace('.', ','), unit: m[2] ?? ''} : null;
  };
  const cone = title === 'Hình nón';
  const [O, top] = cone ? [order[1], order[0]] : [order[0], order[1]];
  const cut = /cụt/u.test(title);
  const out: Given[] = [];
  const put = (a: string, b: string, g: ReturnType<typeof say>) => {
    if (g) out.push({a, b, ...g});
  };
  put(O, 'B', say(cut ? 'đáy lớn' : 'bán kính(?: đáy)?') ?? (cut ? null : say('(?<=[\\s,(])[rR](?=\\s*=)')));
  put('A', 'B', say('đường kính(?: đáy)?'));
  if (/cầu/u.test(title)) return out;
  if (cut) put(top, "B'", say('đáy (?:nhỏ|bé)'));
  put(O, top, say('(?:chiều |đường )?cao') ?? say('(?<=[\\s,(])h(?=\\s*=)'));
  put('B', cone ? top : "B'", say('đường sinh'));
  return out;
}

/** Tam giác `ring` nội tiếp đường tròn bán kính R, cho một hoặc hai cạnh: ba đỉnh trên đường tròn tâm (0; 0), cạnh đầu nằm ngang. null khi không áp dụng được. */
export function circleRing(ring: string[], given: Given[], R: number, title: string): Record<string, V3> | null {
  const side = (i: number) => given.find((g) => g.v > 0 && [g.a, g.b].sort().join() === [ring[i], ring[(i + 1) % 3]].sort().join())?.v;
  const s = [0, 1, 2].map(side);
  const n = s.filter(Boolean).length;
  if (!n || n === 3 || /đều|vuông/u.test(title) || s.some((x) => x && x >= 2 * R)) return null;
  const arc = s.map((x) => (x ? 2 * Math.asin(x / (2 * R)) : 0));
  const top = /cân tại ([A-Z]'?)/u.exec(title)?.[1];
  if (top) {
    // hai cung kề đỉnh cân bằng nhau
    const [p, q] = [ring.indexOf(top), (ring.indexOf(top) + 2) % 3];
    const leg = arc[p] || arc[q];
    if (leg) arc[p] = arc[q] = leg;
    else arc[p] = arc[q] = (2 * Math.PI - arc[(p + 1) % 3]) / 2;
  }
  const rest = 2 * Math.PI - arc[0] - arc[1] - arc[2];
  const free = [0, 1, 2].filter((i) => !arc[i]);
  if (free.length ? rest <= 0.1 : Math.abs(rest) > 1e-9) return null;
  free.forEach((i, k) => (arc[i] = free.length === 1 ? rest : rest * (k ? 0.45 : 0.55)));
  const at = [-Math.PI / 2 - arc[0] / 2, -Math.PI / 2 + arc[0] / 2, -Math.PI / 2 + arc[0] / 2 + arc[1]];
  if (top) at.push(Math.PI / 2 - at[ring.indexOf(top)]); // đỉnh cân ở trên cùng
  return Object.fromEntries(ring.map((x, i) => [x, [R * Math.cos(at[i] + (at[3] ?? 0)), R * Math.sin(at[i] + (at[3] ?? 0)), 0] as V3]));
}

/** Tam giác cho đường cao ("đường cao AH = 4 cm") kèm cạnh đáy hoặc hai cạnh bên: đặt đáy nằm ngang, đỉnh đúng độ cao. null khi không áp dụng được. */
export function altitudeRing(ring: string[], given: Given[], text: string, title: string): Record<string, V3> | null {
  const g = (a: string, b: string) => given.find((x) => x.v > 0 && [x.a, x.b].sort().join() === [a, b].sort().join())?.v;
  const alt = [...text.matchAll(/đường cao\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/gu)].find((m) => ring.includes(m[1]) && !ring.includes(m[2]));
  if (ring.length !== 3 || !alt) return null;
  const [, X, H] = alt;
  const [P, Q] = ring.filter((n) => n !== X);
  // "HB = 9 cm, HC = 16 cm": hình chiếu trên đáy; tam giác vuông thì đường cao theo hai đoạn ấy
  const [hp, hq] = [g(H, P), g(H, Q)];
  const h = g(X, H) ?? (hp && hq && title.includes(`vuông tại ${X}`) ? Math.sqrt(hp * hq) : NaN);
  const base = g(P, Q);
  const leg = (n: string) => {
    const s = g(X, n);
    if (g(H, n)) return g(H, n);
    return s ? Math.sqrt(s * s - h * h) : undefined; // cạnh bên ngắn hơn đường cao: NaN, loại ở dưới
  };
  let [p, q] = [leg(P), leg(Q)];
  if (title.includes(`cân tại ${X}`)) p = q = p ?? q ?? (base ? base / 2 : undefined);
  else if (title.includes(`vuông tại ${X}`)) {
    if (p === undefined && q === undefined && base) p = (base - Math.sqrt(base * base - 4 * h * h)) / 2;
    p ??= q ? (h * h) / q : undefined;
    q ??= p ? (h * h) / p : undefined;
  } else if (/vuông|cân|đều/u.test(title)) return null;
  if (base) {
    if (p === undefined && q === undefined) p = base * 0.38;
    p ??= base - q!;
    q ??= base - p;
  }
  if (!(h > 0) || !p || !q || !(p > 0) || !(q > 0) || (base && Math.abs(p + q - base) > 1e-6 * base)) return null;
  return {[P]: [0, 0, 0], [Q]: [p + q, 0, 0], [X]: [p, h, 0]};
}

const TIMES = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười'];
/** "SA bằng hai lần cạnh AB", "AB gấp đôi BC" → "SA = 2AB"; "đường cao hạ từ A bằng 4" → "đường cao AH = 4" */
export function plainLengths(text: string): string {
  const t = text.replace(
    new RegExp(`(?<![\\p{L}'])([A-Z]'?[A-Z]'?)\\s*(?:(?:=|bằng|dài|là|gấp)\\s*)+(đôi|(?:\\d+(?:[.,]\\d+)?|${TIMES.slice(2).join('|')})\\s*lần)\\s+(?:(?:độ dài|cạnh|đoạn)\\s+)*([A-Z]'?[A-Z]'?)(?![\\p{L}'])`, 'gu'),
    (_m, a: string, k: string, b: string) => `${a} = ${k === 'đôi' ? 2 : /^\d/.test(k) ? k.replace(/\s*lần$/u, '') : TIMES.indexOf(k.replace(/\s*lần$/u, ''))}${b}`,
  );
  if (!/tam giác/iu.test(t) || /(?<!\p{L})[A-Z]?H(?![\p{L}])/u.test(t)) return t;
  return t.replace(/đường cao\s+(?:(?:hạ|kẻ|vẽ|xuất phát)\s+)?từ\s+(?:đỉnh\s+)?([A-Z])\s*(?:(?:=|bằng|là|dài)\s*)+(?=\d)/u, 'đường cao $1H = ');
}

/** Đề chỉ dùng một chữ (khác a, R) cho mọi độ dài, đều là bội của chữ đó: thay bằng a để bộ dựng đọc được. null khi không phải thế. */
export function oneLetter(text: string): {text: string; letter: string} | null {
  const head = '((?:(?<![\\p{L}\'(]|(?:∩|giao|cắt)\\s*)[A-Z]\'?[A-Z]\'?\\s*=|(?<![\\p{L}])(?:bằng|cạnh(?: đáy| bên| huyền)?|dài|rộng|cao|kính(?: đáy)?|sinh))\\s*)';
  const re = new RegExp(`${head}(\\d+(?:[.,]\\d+)?\\s*)?([b-qs-z])(?=(?:\\s*√\\s*\\d+)?(?:\\s*(?:${UNIT}))?\\s*(?:$|[,;.)\\n]|(?:và|thì|với|sao cho)(?![\\p{L}])|[A-Z]'?[A-Z]'?\\s*=))`, 'gu');
  const hits = [...text.matchAll(re)].filter((m) => !(m[2] && m[3] === 'm'));
  const letters = new Set(hits.map((m) => m[3]));
  // có độ dài khác bằng số, theo a hay là tổng ("x + 3") thì không quy về một chữ được
  if (letters.size !== 1 || new RegExp(`${head}(?:\\d+(?:[.,]\\d+)?\\s*(?:(?:${UNIT})(?![\\p{L}])|(?=$|[,;.)\\n]))|\\d*\\s*a(?![\\p{L}])|\\(|[\\d.,]*\\s*[a-z]?\\s*[+\\-−])`, 'u').test(text)) return null;
  const letter = [...letters][0];
  return {letter, text: text.replace(re, (w, h: string, k: string | undefined, x: string) => (k && x === 'm' ? w : `${h}${k ?? ''}a`))};
}

export const lengthLabel = (g: {num: string; unit: string}) => `${g.num}${g.unit ? ` ${g.unit}` : ''}`;

/** Đề lẫn đơn vị ("AB = 3 dm, AC = 40 cm"): đổi mọi độ dài về đơn vị nhỏ nhất để dựng; nhãn vẫn ghi như đề. */
export function oneUnit(text: string): string {
  const t = symbols(text);
  const re = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${UNIT})(?![\\p{L}²³\\d/^])`, 'gu');
  const units = [...new Set([...t.matchAll(re)].map((m) => m[2]))];
  if (units.length < 2) return text;
  const small = units.reduce((a, b) => (PER[a] < PER[b] ? a : b));
  return t.replace(re, (_m, n: string, u: string) => `${String(+((parseFloat(n.replace(',', '.')) * PER[u]) / PER[small]).toFixed(6)).replace('.', ',')} ${small}`);
}

/**
 * Nắn đa giác phẳng cho đúng mọi độ dài đề cho mà giữ tính chất của loại hình (vuông góc, song song, bằng nhau) và góc đã cho.
 * Trả null khi đã đúng sẵn hoặc không có hình nào như thế.
 */
export function fitLengths(pts: Record<string, V3>, ring: string[], given: Given[], text: string, title: string): Record<string, V3> | null {
  const flat: Record<string, P2> = Object.fromEntries(ring.map((n) => [n, [pts[n][0], pts[n][1]] as P2]));
  const dist = (a: string, b: string) => Math.hypot(flat[a][0] - flat[b][0], flat[a][1] - flat[b][1]);
  const mine = given.filter((g) => g.v > 0 && flat[g.a] && flat[g.b]);
  // "AB = 2BC": chỉ để đúng tỉ lệ, không thành nhãn
  for (const m of text.matchAll(/(?<![\p{L}'])([A-Z]'?)([A-Z]'?)\s*=\s*(\d+(?:[.,]\d+)?)\s*([A-Z]'?)([A-Z]'?)(?![\p{L}'\d])/gu)) {
    const [, a, b, times, c, d] = m;
    if (![a, b, c, d].every((n) => flat[n])) continue;
    const by = parseFloat(times.replace(',', '.'));
    const len = (x: string, y: string) => mine.find((g) => [g.a, g.b].sort().join() === [x, y].sort().join())?.v;
    const [p, q] = [len(a, b), len(c, d)];
    if (!by || (p && q) || (!p && !q && mine.length)) continue;
    if (!p) mine.push({a, b, v: by * (q ?? 1), num: '', unit: ''});
    if (!q) mine.push({a: c, b: d, v: p ? p / by : 1, num: '', unit: ''});
  }
  const unit = mine.length && mine.every((g) => !g.num) ? dist(mine[0].a, mine[0].b) / mine[0].v : 1; // chỉ cho tỉ số: cỡ hình tùy ý
  if (!mine.length || mine.every((g) => Math.abs(dist(g.a, g.b) - g.v * unit) < 1e-6 * g.v * unit)) return null;
  const edges = ring.map((n, i) => [n, ring[(i + 1) % ring.length]] as [string, string]);
  // hình thang thường / vuông, tứ giác, tam giác thường: hai cạnh vẽ mặc định bằng nhau là tình cờ, không phải tính chất
  const equal = /vuông [A-Z]{4}$|chữ nhật|bình hành|thoi|cân|đều/u.test(title) && !/thang vuông/u.test(title);
  const cons: Fit[] = inferCons(flat, edges).filter((c) => (c.k === 'eq' ? equal : c.k !== 'perp' || /vuông|chữ nhật/u.test(title)));
  for (const m of text.matchAll(/góc\s*((?:[A-Z]'?){1,3})\s*(?:=|bằng)?\s*(\d+(?:[.,]\d+)?)\s*°/gu)) {
    const ns = pair(m[1]);
    const i = ring.indexOf(ns.length === 1 ? ns[0] : ns[1]);
    if (i < 0 || ns.length === 2) continue;
    const [a, c] = ns.length === 3 ? [ns[0], ns[2]] : [ring[(i + 1) % ring.length], ring[(i + ring.length - 1) % ring.length]];
    if (flat[a] && flat[c]) cons.push({k: 'ang', a, v: ring[i], c, deg: parseFloat(m[2].replace(',', '.'))});
  }
  // đặt cỡ hình theo số đo trước, để bước nắn chỉ còn sửa dáng
  const S = Math.max(...mine.map((g) => g.v));
  const k = mine.reduce((s, g) => s + g.v / S / dist(g.a, g.b), 0) / mine.length;
  for (const n of ring) flat[n] = [flat[n][0] * k, flat[n][1] * k];
  const p = fitCons(flat, [...cons, ...mine.map((g): Fit => ({k: 'len', a: g.a, b: g.b, v: g.v / S}))], ring);
  if (!p) return null;
  for (const n of ring) p[n] = [p[n][0] * S, p[n][1] * S];
  // đỉnh đầu ở gốc, cạnh đầu nằm ngang như mọi hình dựng từ đề
  const [o, x] = [p[ring[0]], p[ring[1]]];
  const back = Math.atan2(pts[ring[1]][1] - pts[ring[0]][1], pts[ring[1]][0] - pts[ring[0]][0]) - Math.atan2(x[1] - o[1], x[0] - o[0]);
  const [cs, sn] = [Math.cos(back), Math.sin(back)];
  return Object.fromEntries(ring.map((n) => {
    const [dx, dy] = [p[n][0] - o[0], p[n][1] - o[1]];
    return [n, [pts[ring[0]][0] + dx * cs - dy * sn, pts[ring[0]][1] + dx * sn + dy * cs, 0] as V3];
  }));
}

/** nhãn độ dài cho những đoạn có thật trên hình */
export const lengthMarks = (given: Given[], has: (n: string) => boolean): GeoLength[] => given.filter((g) => has(g.a) && has(g.b)).map((g) => ({a: g.a, b: g.b, label: lengthLabel(g)}));
