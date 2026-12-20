/**
 * Hoàn thành phương trình hóa học từ chữ người dùng viết:
 *  - chỉ vế trái ("Cu + HNO3 đặc"), vế trái có chỗ trống ("Fe + ? → FeCl3"), thiếu sản phẩm ("Fe + HCl → FeCl2 + ?"),
 *    chỉ các chất chính ("KMnO4 + HCl" → máy thêm H₂O… nếu cần), câu tiếng Việt ("cho sắt tác dụng với axit clohiđric", "nhiệt phân thuốc tím");
 *  - tra danh mục phản ứng (có điều kiện đặc/loãng/t°/dư…), không có thì dùng luật tổng quát;
 *  - cân bằng, suy ra thí nghiệm mô phỏng, hiện tượng, ΔH, và các phương án điều kiện khác để giáo viên chuyển.
 * Không đoán bừa: không khớp danh mục hay luật thì trả kết quả "chưa dự đoán chắc".
 */
import {balance, normalizeEquation, parseFormula} from '../chemEquation';
import {CATALOG_LINES} from './catalog';
import {ruleProducts} from './rules';
import {SUBSTANCES, substance} from './substances';
import {autoObservations, deriveVisual, pretty, type ReactionCore, type Visual} from './visual';

// ---------------------------------------------------------------- danh mục (đọc lười để tránh vòng import với chemEquation)
export interface CatalogEntry {
  id: number;
  line: string;
  left: string[];
  right: string[];
  /** hệ số ghi sẵn trong dòng (null = máy cân bằng) */
  written: number[] | null;
  coefs: number[] | null;
  cond: string[];
  kind: string;
  obs: string;
  hints: Record<string, string>;
  none: boolean;
}

const splitSide = (t: string) =>
  t
    .split(/\s\+\s/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = /^(\d+)?([A-Z(].*)$/.exec(x);
      return m ? {f: m[2], c: m[1] ? Number(m[1]) : null} : {f: x, c: null};
    });

let CACHE: CatalogEntry[] | null = null;
export function catalog(): CatalogEntry[] {
  if (CACHE) return CACHE;
  CACHE = CATALOG_LINES.map((line, id) => {
    const [eq, cond = '', kind = '', obs = '', hintStr = ''] = line.split('|').map((s) => s.trim());
    const [l, r = ''] = eq.split('->').map((s) => s.trim());
    const L = splitSide(l);
    const R = splitSide(r);
    const hints: Record<string, string> = {};
    for (const h of hintStr.split(',').map((s) => s.trim()).filter(Boolean)) {
      const [k, v] = h.split('=');
      hints[k.trim()] = (v ?? '').trim();
    }
    const anyWritten = [...L, ...R].some((s) => s.c != null);
    const written = anyWritten ? [...L, ...R].map((s) => s.c ?? 1) : null;
    let coefs: number[] | null = written;
    if (!coefs && R.length) {
      const la = L.map((s) => parseFormula(s.f));
      const ra = R.map((s) => parseFormula(s.f));
      coefs = la.every(Boolean) && ra.every(Boolean) ? balance(la as never, ra as never) : null;
    }
    return {
      id,
      line,
      left: L.map((s) => s.f),
      right: R.map((s) => s.f),
      written,
      coefs,
      cond: cond.split(',').map((s) => s.trim()).filter(Boolean),
      kind,
      obs,
      hints,
      none: R.length === 0,
    };
  });
  return CACHE;
}

// ---------------------------------------------------------------- đọc chữ người dùng
export const foldVi = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();

let ALIASES: {words: string[]; f: string}[] | null = null;
const SKIP_ALIAS = new Set(['nuoc', 'dong', 'clo', 'brom', 'iot', 'than']);
function aliasList() {
  if (ALIASES) return ALIASES;
  const seen = new Set<string>();
  const out: {words: string[]; f: string}[] = [];
  const push = (a: string, f: string) => {
    const k = foldVi(a).replace(/[(),]/g, (c) => (c === ',' ? ' ' : c));
    if (k.length < 3 || seen.has(k)) return;
    seen.add(k);
    out.push({words: k.split(' '), f});
  };
  for (const s of SUBSTANCES) for (const a of s.aliases) push(a, s.formula);
  // cách gọi theo ngữ cảnh thí nghiệm
  push('không khí', 'O2');
  push('khí oxi', 'O2');
  push('nước', 'H2O');
  push('đồng', 'Cu');
  push('khí clo', 'Cl2');
  push('clo', 'Cl2');
  push('brom', 'Br2');
  push('iot', 'I2');
  push('dung dịch iot', 'I2');
  push('hồ tinh bột', 'C6H10O5');
  out.sort((a, b) => b.words.length - a.words.length || b.words.join(' ').length - a.words.join(' ').length);
  void SKIP_ALIAS;
  return (ALIASES = out);
}

const COND_WORDS: [RegExp, string][] = [
  [/(?<!\p{L})rất loãng(?!\p{L})/iu, 'rất loãng'],
  [/(?<!\p{L})(?:đặc|đậm đặc|dac)(?!\s*(?:trưng|điểm|biệt|tính|truong|diem|biet))(?!\p{L})/iu, 'đặc'],
  [/(?<!\p{L})(?:loãng|loang)(?!\p{L})/iu, 'loãng'],
  [/(?<!\p{L})(?:nguội|nguoi)(?!\p{L})/iu, 'nguội'],
  [/(?<!\p{L})(?:nóng|đun nóng|đun|nung|nhiệt độ cao|t°|t\^o|t0|to)(?!\p{L})(?!\s*chảy)/iu, 't°'],
  [/(?<!\p{L})(?:nhiệt phân|nung nóng)(?!\p{L})/iu, 't°'],
  [/(?<!\p{L})(?:ánh sáng|chiếu sáng|as)(?!\p{L})/iu, 'as'],
  [/(?<!\p{L})điện phân(?!\p{L})/iu, 'đp'],
  [/(?<!\p{L})(?:lên men|men rượu|men giấm)(?!\p{L})/iu, 'men'],
  [/(?<!\p{L})không có màng ngăn|không màng ngăn(?!\p{L})/iu, 'không màng ngăn'],
];

export interface Query {
  left: string[];
  right: string[];
  /** vế trái có chỗ trống ("?") */
  leftOpen: boolean;
  /** cần máy tìm sản phẩm (không có vế phải hoặc có "?") */
  rightOpen: boolean;
  hasArrow: boolean;
  cond: Set<string>;
  /** hệ số người dùng viết (cùng thứ tự left rồi right) */
  written: (number | null)[];
  /** chất do chữ tiếng Việt (không phải công thức) */
  byName: boolean;
  /** có động từ phản ứng ("tác dụng", "cho … vào", "đốt", "nhiệt phân"…) */
  verb: boolean;
}

const VERB = /(?<!\p{L})(?:tác dụng|phản ứng|cho .{1,60}?(?:vào|tác dụng|với)|nhỏ .{1,40}?vào|sục .{1,40}?vào|đốt|nhiệt phân|điện phân|nung|hòa tan|ngâm|thả|dẫn .{1,40}?qua|lên men|thủy phân|xà phòng hóa|este hóa|tráng bạc|hoàn thành|viết phương trình|sản phẩm)(?!\p{L})/iu;
const OPEN_TOKEN = /^(?:\?+|…|\.{2,}|x|y|z|\(\?\))$/i;
const ROMAN = /^[IVX]+$/;

const isFormulaWord = (w: string): string | null => {
  const m = /^(\d*)([A-Z][A-Za-z0-9()]*)$/.exec(w);
  if (!m || ROMAN.test(m[2])) return null;
  const f = m[2];
  const at = parseFormula(f);
  if (!at) return null;
  const caps = (f.match(/[A-Z]/g) ?? []).length;
  if (!substance(f) && !/\d/.test(f) && caps < 2) return null;
  return f;
};

/** Đọc một vế: công thức, tên chất tiếng Việt, chỗ trống. */
function readSide(text: string, cond: Set<string>): {species: string[]; coefs: (number | null)[]; open: boolean; byName: boolean} {
  const species: string[] = [];
  const coefs: (number | null)[] = [];
  let open = false;
  let byName = false;
  const raw = text.replace(/[;:.]+(?=\s|$)/g, ' ');
  const words = raw.split(/[\s,+]+/).filter(Boolean);
  const folded = words.map((w) => foldVi(w).replace(/[^a-z0-9()]/g, ''));
  const alias = aliasList();
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/^[("']+|[)"']+$/g, (s) => (s.includes('(') && words[i].includes(')') ? s : ''));
    if (OPEN_TOKEN.test(words[i])) {
      open = true;
      continue;
    }
    const cm = /^(\d+)([A-Z(].*)$/.exec(words[i]);
    const f = isFormulaWord(words[i]) ?? isFormulaWord(w);
    if (f) {
      if (!species.includes(f)) {
        species.push(f);
        coefs.push(cm ? Number(cm[1]) : null);
      }
      // "NaOH dư", "dư NaOH"
      if (folded[i + 1] === 'du') cond.add(`dư:${f}`);
      if (folded[i - 1] === 'du') cond.add(`dư:${f}`);
      if (folded[i + 1] === 'thieu') cond.add(`thiếu:${f}`);
      continue;
    }
    // tên chất (dài nhất trước)
    let hit: {words: string[]; f: string} | undefined;
    for (const a of alias) {
      const n = a.words.length;
      if (i + n > words.length) continue;
      let ok = true;
      for (let k = 0; k < n; k++) if (folded[i + k] !== a.words[k].replace(/[^a-z0-9()]/g, '')) ok = false;
      if (!ok) continue;
      // "đồng phân", "đồng thời"…: không phải kim loại đồng
      if (a.words.join(' ') === 'dong' && /^(phan|vi|thoi|dang|deu|nghia|ho|bo|loat)$/.test(folded[i + 1] ?? '')) continue;
      hit = a;
      break;
    }
    if (hit) {
      if (!species.includes(hit.f)) {
        species.push(hit.f);
        coefs.push(null);
      }
      byName = true;
      const after = folded[i + hit.words.length];
      if (after === 'du') cond.add(`dư:${hit.f}`);
      i += hit.words.length - 1;
    }
  }
  return {species, coefs, open, byName};
}

/** Phân tích chữ người dùng thành câu hỏi phản ứng; null nếu không thấy chất nào. */
export function parseQuery(raw: string): Query | null {
  if (!raw || !raw.trim()) return null;
  const cond = new Set<string>();
  let t = raw;
  // điều kiện trong ngoặc "(đặc, nóng)", "(dư)"
  t = t.replace(/\(([^()]*(?:đặc|loãng|nóng|nguội|t°|to|xt|as|dư|đp|men|nóng chảy)[^()]*)\)/giu, (_, inner: string) => ` ${inner} `);
  for (const [re, c] of COND_WORDS) if (re.test(t)) cond.add(c);
  if (cond.has('đp')) {
    if (/nóng chảy|đpnc/iu.test(t)) cond.add('đpnc');
    else if (/dung dịch|đpdd/iu.test(t)) cond.add('đpdd');
    if (/màng ngăn/iu.test(t) && !cond.has('không màng ngăn')) cond.add('màng ngăn');
  }
  if (/(?<!\p{L})đpnc(?!\p{L})/iu.test(t)) cond.add('đp').add('đpnc');
  if (/(?<!\p{L})đpdd(?!\p{L})/iu.test(t)) cond.add('đp').add('đpdd');
  if (/(?<!\p{L})nóng(?!\p{L})/iu.test(t) && !/nóng chảy/iu.test(t)) cond.add('nóng');
  const verb = VERB.test(t);
  const burn = /(?<!\p{L})(?:đốt|đốt cháy|cháy)(?!\p{L})/iu.test(t);

  t = normalizeEquation(t);
  if (!t.includes('→') && /(?<![<>=])=(?![>=])/.test(t)) t = t.replace(/(?<![<>=])=(?![>=])/, '→');
  const sides = t.split('→');
  if (sides.length > 2) return null;
  const left = readSide(sides[0], cond);
  const right = sides.length === 2 ? readSide(sides[1], cond) : {species: [], coefs: [], open: true, byName: false};
  if (sides.length === 2 && !right.species.length) right.open = true;
  if (!left.species.length && !right.species.length) return null;
  const L = left.species;
  if (burn && !L.some((f) => ['O2', 'Cl2', 'Br2', 'F2'].includes(f)) && sides.length === 1) L.push('O2');
  if (burn) cond.add('t°');
  return {
    left: L,
    right: right.species,
    leftOpen: left.open || (sides.length === 2 && !L.length),
    rightOpen: right.open,
    hasArrow: sides.length === 2,
    cond,
    written: [...left.coefs, ...(L.length > left.coefs.length ? [null] : []), ...right.coefs],
    byName: left.byName || right.byName,
    verb,
  };
}

// ---------------------------------------------------------------- chọn phản ứng
const CONC = ['đặc', 'loãng', 'rất loãng'];
const IMPLICIT = new Set(['H2O', 'O2', 'NH3', 'H2SO4', 'NaOH', 'HCl', 'CO2']);

interface Scored {
  e: CatalogEntry;
  score: number;
}

function scoreEntry(q: Query, e: CatalogEntry): number | null {
  const L = new Set(e.left);
  const R = new Set(e.right);
  for (const f of q.left) if (!L.has(f)) return null;
  for (const f of q.right) if (!R.has(f)) return null;
  if (!q.left.length && !q.right.length) return null;
  let s = 0;
  const extra = e.left.filter((f) => !q.left.includes(f));
  if (!q.left.length) s -= 0; // chỉ biết sản phẩm: mọi chất tham gia đều "thêm"
  else for (const f of extra) s -= IMPLICIT.has(f) ? 1.5 : 4;
  if (q.left.length && extra.length && !q.leftOpen && q.left.length < 2 && e.left.length > 1 && !q.cond.has('t°') && !q.cond.has('đp')) s -= 1;
  s += q.right.length * 2;
  const ec = new Set(e.cond.map((c) => c.split(':')[0] === 'dư' || c.split(':')[0] === 'thiếu' ? c : c));
  const uConc = CONC.find((c) => q.cond.has(c));
  const eConc = CONC.find((c) => ec.has(c));
  if (uConc && eConc && uConc !== eConc) return null;
  if (uConc && !eConc && e.left.some((f) => f === 'HNO3' || f === 'H2SO4')) {
    if (uConc === 'đặc' && e.left.includes('H2SO4')) return null; // H₂SO₄ đặc không theo luật axit loãng
    s -= 1;
  }
  if (uConc && eConc === uConc) s += 3;
  if (!uConc && eConc) s -= eConc === 'loãng' ? 0.5 : eConc === 'rất loãng' ? 4 : 2;
  const uCold = q.cond.has('nguội');
  const eCold = ec.has('nguội');
  const eHot = ec.has('nóng') || ec.has('t°');
  if (uCold && eHot && !eCold) return null;
  if (uCold && eCold) s += 4;
  if (!uCold && eCold) s -= 5;
  if (q.cond.has('nóng') && ec.has('nóng')) s += 1;
  const eDp = e.cond.some((c) => c.startsWith('đp'));
  if (q.cond.has('đp') && !eDp) s -= 6;
  if (!q.cond.has('đp') && eDp) s -= 3;
  if (q.cond.has('đpnc') && e.cond.includes('đpdd')) return null;
  if (q.cond.has('đpdd') && e.cond.includes('đpnc')) return null;
  if (q.cond.has('không màng ngăn') && e.cond.includes('màng ngăn')) return null;
  if (q.cond.has('màng ngăn') && e.cond.includes('không màng ngăn')) return null;
  if (q.cond.has('as') && e.cond.includes('as')) s += 1;
  if (q.cond.has('men') && e.cond.some((c) => c.includes('men'))) s += 2;
  for (const c of e.cond) {
    const [k, v] = c.split(':');
    if ((k === 'dư' || k === 'thiếu') && v) {
      if (q.cond.has(c)) s += 4;
      else s -= 2.5;
    }
    if (/hướng 2|tỉ lệ/.test(c) && !q.cond.has(c)) s -= 2.5;
    if (/trên 570|không có không khí|1500|hơi nước/.test(c)) s -= 1.5;
  }
  for (const c of q.cond) {
    const [k] = c.split(':');
    if ((k === 'dư' || k === 'thiếu') && !e.cond.includes(c)) s -= 1;
  }
  if (q.cond.has('t°') && !eHot && !eDp && !e.cond.some((c) => /°|tia lửa|crackinh/.test(c))) s -= 0.5;
  if (q.cond.has('t°') && eHot) s += 0.5;
  if (e.none && !uConc && !uCold) s -= 0.2;
  return s;
}

export interface Alternative {
  entryId: number;
  label: string;
}

export interface ReactionResult {
  left: string[];
  right: string[];
  coefs: number[] | null;
  /** hệ số người dùng đã viết (phương trình hai vế) */
  written: (number | null)[];
  cond: string[];
  kind: string;
  note: string;
  observations: string[];
  none: boolean;
  /** sản phẩm do máy tìm */
  predicted: boolean;
  /** chất tham gia máy thêm vào (H₂O, O₂…) */
  added: string[];
  source: 'catalog' | 'rule' | 'given';
  entryId?: number;
  visual: Visual;
  dH?: number;
  alternatives: Alternative[];
}

export const condLabel = (cond: string[]) =>
  cond
    .map((c) => (c.startsWith('xt:') ? `xt: ${pretty(c.slice(3))}` : c.startsWith('dư:') ? `${pretty(c.slice(3))} dư` : c.startsWith('thiếu:') ? `thiếu ${pretty(c.slice(6))}` : c))
    .join(', ');

function finish(core: ReactionCore, extra: {written?: (number | null)[]; note: string; obs?: string; predicted: boolean; added: string[]; source: ReactionResult['source']; entryId?: number; alternatives?: Alternative[]}): ReactionResult {
  const {visual, dH} = deriveVisual(core);
  const obs = extra.obs ? [extra.obs] : autoObservations(core, visual);
  if (!core.none && dH != null) obs.push(`${dH < 0 ? 'Phản ứng tỏa nhiệt' : 'Phản ứng thu nhiệt'}: ΔH ≈ ${dH.toLocaleString('vi-VN')} kJ (ước tính từ nhiệt tạo thành chuẩn)`);
  else if (!core.none && visual.heat !== 'none' && !/nhiệt/.test(extra.obs ?? '')) obs.push(visual.heat === 'exo' ? 'Phản ứng tỏa nhiệt' : 'Phản ứng cần cung cấp năng lượng (thu nhiệt)');
  return {
    left: core.left,
    right: core.right,
    coefs: core.coefs,
    written: extra.written ?? [],
    cond: core.cond,
    kind: core.kind,
    note: extra.note,
    observations: obs,
    none: core.none,
    predicted: extra.predicted,
    added: extra.added,
    source: extra.source,
    entryId: extra.entryId,
    visual,
    dH,
    alternatives: extra.alternatives ?? [],
  };
}

/** Kết quả từ một dòng danh mục (giữ thứ tự chất người dùng viết trước). */
export function fromEntry(e: CatalogEntry, userLeft: string[] = [], alternatives: Alternative[] = []): ReactionResult {
  const order = [...userLeft.filter((f) => e.left.includes(f)), ...e.left.filter((f) => !userLeft.includes(f))];
  const idx = order.map((f) => e.left.indexOf(f));
  const coefs = e.coefs ? [...idx.map((i) => e.coefs![i]), ...e.coefs.slice(e.left.length)] : null;
  return finish(
    {left: order, right: e.right, coefs, cond: e.cond, kind: e.kind || 'phản ứng', hints: e.hints, none: e.none},
    {note: e.none ? e.obs : '', obs: e.obs || undefined, predicted: true, added: order.filter((f) => !userLeft.includes(f)), source: 'catalog', entryId: e.id, alternatives},
  );
}

export const entryLabel = (e: CatalogEntry) => `${e.left.map(pretty).join(' + ')}${e.cond.length ? ` (${condLabel(e.cond)})` : ''} → ${e.none ? 'không phản ứng' : e.right.map(pretty).join(' + ')}`;

/** Các dòng danh mục có chất này (để xem "phản ứng khác của chất"). */
export function entriesWith(formula: string, limit = 12): CatalogEntry[] {
  return catalog()
    .filter((e) => !e.none && (e.left.includes(formula) || e.right.includes(formula)))
    .sort((a, b) => Number(b.left.includes(formula)) - Number(a.left.includes(formula)))
    .slice(0, limit);
}

/** Hoàn thành phản ứng theo câu hỏi đã phân tích. null = không có chất nào. */
export function resolveQuery(q: Query): ReactionResult | null {
  // phương trình đủ hai vế: giữ nguyên chất người viết, tra danh mục để lấy hiện tượng
  if (q.hasArrow && !q.rightOpen && !q.leftOpen && q.left.length && q.right.length) {
    const same = catalog().find((e) => e.left.length === q.left.length && e.right.length === q.right.length && q.left.every((f) => e.left.includes(f)) && q.right.every((f) => e.right.includes(f)));
    const la = q.left.map((f) => parseFormula(f));
    const ra = q.right.map((f) => parseFormula(f));
    const coefs = la.every(Boolean) && ra.every(Boolean) ? balance(la as never, ra as never) : null;
    return finish(
      {left: q.left, right: q.right, coefs, cond: same?.cond ?? [...q.cond].filter((c) => !c.startsWith('dư')), kind: same?.kind || 'phản ứng đã cho', hints: same?.hints ?? {}, none: false},
      {written: q.written, note: '', obs: same?.obs || undefined, predicted: false, added: [], source: same ? 'catalog' : 'given', entryId: same?.id},
    );
  }
  const scored: Scored[] = [];
  for (const e of catalog()) {
    const s = scoreEntry(q, e);
    if (s != null) scored.push({e, score: s});
  }
  scored.sort((a, b) => b.score - a.score || a.e.left.length - b.e.left.length || a.e.id - b.e.id);
  if (scored.length) {
    const best = scored[0];
    const seen = new Set<string>([entryLabel(best.e)]);
    const alts: Alternative[] = [];
    for (const s of scored.slice(1)) {
      if (s.score < best.score - 12) break;
      const lab = entryLabel(s.e);
      if (seen.has(lab)) continue;
      // phương án khác: cùng chất tham gia với phản ứng được chọn (chỉ được khác nhau ở H₂O, O₂)
      const diff = [...s.e.left.filter((f) => !best.e.left.includes(f)), ...best.e.left.filter((f) => !s.e.left.includes(f))];
      if (diff.some((f) => f !== 'H2O' && f !== 'O2')) continue;
      seen.add(lab);
      alts.push({entryId: s.e.id, label: lab});
      if (alts.length >= 6) break;
    }
    // ưu tiên luật tổng quát khi danh mục chỉ khớp nhờ thêm nhiều chất mà luật làm được với đúng các chất đã cho
    if (best.score < -3.5 && q.left.length >= 2 && !q.right.length) {
      const rr = ruleProducts(q.left, q.cond);
      if (rr && !('none' in rr)) return fromRule(q, rr, alts.length ? [{entryId: best.e.id, label: entryLabel(best.e)}, ...alts] : [{entryId: best.e.id, label: entryLabel(best.e)}]);
    }
    return fromEntry(best.e, q.left, alts);
  }
  if (!q.left.length) return null;
  const rr = ruleProducts(q.left, q.cond);
  if (!rr) return null;
  if ('none' in rr) {
    return finish({left: q.left, right: [], coefs: null, cond: [...q.cond].filter((c) => CONC.includes(c) || c === 'nguội'), kind: rr.kind, hints: {}, none: true}, {note: rr.note, obs: rr.note, predicted: false, added: [], source: 'rule'});
  }
  if (q.right.length && !q.right.every((f) => rr.products.includes(f))) return null;
  return fromRule(q, rr, []);
}

function fromRule(q: Query, rr: {products: string[]; kind: string; note: string; cond?: string[]}, alternatives: Alternative[]): ReactionResult | null {
  const la = q.left.map((f) => parseFormula(f));
  const ra = rr.products.map((f) => parseFormula(f));
  if (!la.every(Boolean) || !ra.every(Boolean)) return null;
  const coefs = balance(la as never, ra as never);
  if (!coefs) return null;
  const cond = [...new Set([...(rr.cond ?? []), ...[...q.cond].filter((c) => CONC.includes(c) || c === 't°' || c === 'as')])];
  return finish({left: q.left, right: rr.products, coefs, cond, kind: rr.kind, hints: {}, none: false}, {note: rr.note, predicted: true, added: [], source: 'rule', alternatives});
}

/** Từ chữ → phản ứng hoàn chỉnh; null nếu không đọc được chất nào hoặc không có luật. */
export function completeReaction(raw: string): ReactionResult | null {
  const q = parseQuery(raw);
  return q ? resolveQuery(q) : null;
}

export function reactionFromEntryId(id: number): ReactionResult | null {
  const e = catalog()[id];
  return e ? fromEntry(e) : null;
}
