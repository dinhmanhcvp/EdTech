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
const pair = (s: string) => (s.match(/[A-Z]'?/g) ?? []) as string[];
const asked = /(?<![\p{L}])(?:chứng minh|cmr|c\/m|tính|tìm|hỏi|so sánh|xác định)(?![\p{L}])/iu;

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

/** Lời đề nói gọn theo tên hình ("ba cạnh lần lượt là 5, 6, 7 cm", "dài 8 cm rộng 5 cm", "cạnh 4 cm", "cạnh huyền 10") → [đoạn, số đo] */
function byShape(t: string, title: string, ring: string[], apex: string | null, tops: string[]): [string, string][] {
  const out: [string, string][] = [];
  const side = (i: number) => ring[i % ring.length] + ring[(i + 1) % ring.length];
  const say = (head: string, n = 1) => {
    const m = new RegExp(`(?<![\\p{L}])(?:${head})(?![\\p{L}])\\s*(?:lần lượt\\s*)?(?:có\\s*)?(?:độ dài\\s*)?(?:lần lượt\\s*)?(?:là|bằng|dài|=|:)?\\s*((?:${VAL}\\s*(?:${UNIT})?\\s*(?:,|;|và|x|×|\\s)\\s*){${n - 1}}${VAL}\\s*(?:${UNIT})?)(?![\\p{L}\\d²³°])`, 'iu').exec(t);
    const v = m ? [...m[1].matchAll(NUMS)].filter((x) => x[1].trim()).map((x) => x[0].trim()) : [];
    return v.length === n ? v : null;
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
  const t = symbols(text);
  const found: [string, string][] = [];
  // "AB = AC = 5 cm", "AB dài 5 cm", "AB 5 cm"
  for (const clause of t.split(/[;\n]|\.(?=\s|$)/)) {
    const stop = asked.exec(clause)?.index ?? Infinity;
    const re = new RegExp(`(?<![\\p{L}'.·]|[+*/\\-]\\s*)((?:${SEG}\\s*=\\s*)*${SEG})(?:\\s*(?:=|bằng|dài|là|có độ dài(?: là| bằng)?)\\s*|\\s+(?=\\d+(?:[.,]\\d+)?\\s*(?:${UNIT})(?![\\p{L}])))${NUM}`, 'gu');
    for (const m of clause.matchAll(re)) if (m.index! < stop && m[2].trim()) for (const s of m[1].split('=')) found.push([s.trim(), `${m[2]} ${m[3] ?? ''}`]);
  }
  if (ring.length) for (const [s, v] of byShape(t.split(/(?:^|[.;,\n]\s*)(?:tính|tìm|chứng minh)(?![\p{L}])/iu)[0], title, ring, apex, tops)) found.push([s, v]);
  const seen = new Set<string>();
  const out: Given[] = [];
  for (const [s, raw] of found) {
    const [a, b, more] = pair(s);
    const m = new RegExp(`^\\s*(${VAL})\\s*(${UNIT})?\\s*$`, 'u').exec(raw);
    const v = m && a && b && !more ? evalLength(m[1]) : null;
    const key = [a, b].sort().join('|');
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
  const mine = given.filter((g) => flat[g.a] && flat[g.b]);
  if (!mine.length || mine.every((g) => Math.abs(dist(g.a, g.b) - g.v) < 1e-6 * g.v)) return null;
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
