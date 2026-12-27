/**
 * Hoàn thành phương trình hóa học từ chữ người dùng viết:
 *  - chỉ vế trái ("Cu + HNO3 đặc"), vế trái có chỗ trống ("Fe + ? → FeCl3"), thiếu sản phẩm ("Fe + HCl → FeCl2 + ?"),
 *    chỉ các chất chính ("KMnO4 + HCl" → máy thêm H₂O… nếu cần), câu tiếng Việt ("cho sắt tác dụng với hydrochloric acid", "nhiệt phân thuốc tím");
 *  - tra danh mục phản ứng (có điều kiện đặc/loãng/t°/dư…), không có thì dùng luật tổng quát;
 *  - cân bằng, suy ra thí nghiệm mô phỏng, hiện tượng, ΔH, và các phương án điều kiện khác để giáo viên chuyển.
 * Không đoán bừa: không khớp danh mục hay luật thì trả kết quả "chưa dự đoán chắc".
 */
import {balance, normalizeEquation, parseFormula} from '../chemEquation';
import {CATALOG_LINES} from './catalog';
import {ruleProducts} from './rules';
import {SUBSTANCES, substance} from './substances';
import {EXTRA_NAMES, GROUPS, JOIN, LOWER_OK, REPRESENTS} from './names';
import {autoObservations, deriveVisual, pretty, type ReactionCore, type Visual} from './visual';
import {ionicEquation, type IonicEquation} from './ionic';

// ---------------------------------------------------------------- danh mục (đọc lười để tránh vòng import với chemEquation)
export interface CatalogEntry {
  id: number;
  line: string;
  left: string[];
  right: string[];
  /** hệ số ghi sẵn trong dòng (null = máy cân bằng) */
  written: number[] | null;
  /** hệ số dạng chữ của phản ứng polymer ("n", "2n"), cùng thứ tự trái rồi phải; null nếu không phải polymer */
  coefText: (string | null)[] | null;
  coefs: number[] | null;
  cond: string[];
  kind: string;
  obs: string;
  hints: Record<string, string>;
  none: boolean;
  /** phản ứng nhận biết (màu) không viết được sản phẩm cụ thể */
  test: boolean;
}

const splitSide = (t: string) =>
  t
    .split(/\s\+\s/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      // hệ số "n", "2n" của phản ứng polymer: cân bằng theo một mắt xích (n = 1), hiển thị giữ chữ n
      const m = /^(\d*n|\d+)?((?:[A-Z]|[[(]).*)$/.exec(x);
      if (!m) return {f: x, c: null, t: null};
      const raw = m[1];
      const isN = !!raw && raw.endsWith('n');
      return {f: m[2], c: raw ? (isN ? Number(raw.slice(0, -1) || 1) : Number(raw)) : null, t: isN ? raw : null};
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
      const at = h.indexOf('=');
      if (at < 0) hints[h.trim()] = '';
      else hints[h.slice(0, at).trim()] = h.slice(at + 1).trim();
    }
    const anyWritten = [...L, ...R].some((s) => s.c != null);
    const coefText = [...L, ...R].some((s) => s.t) ? [...L, ...R].map((s) => s.t ?? (s.c && s.c > 1 ? String(s.c) : null)) : null;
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
      coefText,
      coefs,
      cond: cond.split(',').map((s) => s.trim()).filter(Boolean),
      kind,
      obs,
      hints,
      none: R.length === 0 && !/nhận biết/.test(kind),
      test: R.length === 0 && /nhận biết/.test(kind),
    };
  });
  return CACHE;
}

// ---------------------------------------------------------------- công thức cấu tạo hay gặp → công thức phân tử
const STRUCT: [RegExp, string][] = [
  [/CH2=C\(CH3\)-?COOCH3/g, 'C5H8O2'],
  [/CH2=C\(CH3\)-?CH=CH2/g, 'C5H8'],
  [/CH2=CH-?CH=CH2/g, 'C4H6'],
  [/CH2=CH-?C6H5|C6H5-?CH=CH2/g, 'C8H8'],
  [/CH2=CH-?CN/g, 'C3H3N'],
  [/CH2=CH-?OOCCH3|CH3COOCH=CH2/g, 'C4H6O2'],
  [/CH2=CH-?Cl|CH2=CHCl/g, 'C2H3Cl'],
  [/CH2=CH-?CH3|CH3-?CH=CH2/g, 'C3H6'],
  [/CF2=CF2/g, 'C2F4'],
  [/CH2=CH2/g, 'C2H4'],
  [/CH≡CH|HC≡CH/g, 'C2H2'],
];
/** Thay công thức cấu tạo có liên kết đôi/ba ("nCH2=CH2") bằng công thức phân tử để "=" không bị hiểu thành mũi tên. */
export function normalizeStructural(raw: string): string {
  let t = raw;
  for (const [re, f] of STRUCT) t = t.replace(re, f);
  return t;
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

/** `f` rỗng = tên chỉ cả nhóm chất (phải hỏi lại); `vi` = tên đặt riêng (names.ts), phải khớp dấu */
type Alias = {words: string[]; f: string; group?: string; vi?: string};
let ALIASES: Alias[] | null = null;

/**
 * Tên đặt riêng ngắn dễ lẫn khi bỏ dấu ("với" ≠ "vôi", "giảm" ≠ "giấm"): người viết CÓ dấu thì phải đúng dấu;
 * viết không dấu thì nhận, trừ tên nhóm và "mỡ" (chữ không dấu quá mơ hồ).
 */
function accentOk(a: Alias, said: string): boolean {
  if (!a.vi) return true;
  const t = said.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, '');
  if (t === a.vi.normalize('NFC')) return true;
  return !a.group && a.vi !== 'mỡ' && foldVi(t) === t;
}
const SKIP_ALIAS = new Set(['nuoc', 'dong', 'clo', 'brom', 'iot', 'than']);
function aliasList() {
  if (ALIASES) return ALIASES;
  const seen = new Set<string>();
  const out: Alias[] = [];
  const push = (a: string, f: string, group?: string, vi?: string) => {
    const k = foldVi(a).replace(/[(),]/g, (c) => (c === ',' ? ' ' : c));
    if ((k.length < 3 && a !== 'mỡ') || seen.has(k)) return;
    seen.add(k);
    out.push({words: k.split(' '), f, group, vi});
  };
  // tên đặt riêng đi trước: "đường ăn", "mỡ lợn" không bị bảng chất ghi đè
  for (const [a, f] of Object.entries(EXTRA_NAMES)) push(a, f, undefined, a);
  for (const g of Object.keys(GROUPS)) push(g, '', g, g);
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
  // tên loại phản ứng người viết nói ra: ưu tiên dòng danh mục cùng loại (xem scoreEntry)
  [/(?<!\p{L})(?:thủy phân|thuỷ phân)(?!\p{L})/iu, 'thủy phân'],
  [/(?<!\p{L})tráng bạc(?!\p{L})/iu, 'tráng bạc'],
  [/(?<!\p{L})(?:xà phòng hóa|xà phòng hoá)(?!\p{L})/iu, 'xà phòng hóa'],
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
  /** chất viết lặp ("Gly + Gly") */
  repeat: Set<string>;
  /** viết kiểu polymer (hệ số n) hoặc nói "trùng hợp / trùng ngưng" */
  poly: boolean;
  /** tên chỉ cả nhóm chất ("đường", "acid"): cần hỏi lại */
  choose?: Choose;
  /** đoạn không đọc ra chất nào */
  unknown: string[];
  /** ghi chú khi lấy chất đại diện ("dầu ăn" → triolein) */
  notes: string[];
}

export interface Choose {
  /** đúng chữ người dùng viết */
  word: string;
  options: {formula: string; label: string}[];
}

const VERB = /(?<!\p{L})(?:tác dụng|phản ứng|cho .{1,60}?(?:vào|tác dụng|với)|nhỏ .{1,40}?vào|sục .{1,40}?vào|đốt|nhiệt phân|điện phân|nung|hòa tan|ngâm|thả|dẫn .{1,40}?qua|hấp thụ|khử|trộn|lên men|thủy phân|xà phòng hóa|este hóa|ester hóa|tráng bạc|hoàn thành|viết phương trình|sản phẩm)(?!\p{L})/iu;
const OPEN_TOKEN = /^(?:\?+|…|\.{2,}|x|y|z|\(\?\))$/i;
const ROMAN = /^[IVX]+$/;

let LOWER: Map<string, string> | null = null;
/** "nh3", "h2so4", "naoh" gõ chữ thường */
const lowerFormula = (w: string): string | null => {
  if (!/^[a-z0-9()]+$/.test(w) || (!/\d/.test(w) && !LOWER_OK.includes(w))) return null;
  if (!LOWER) {
    LOWER = new Map();
    const dup = new Set<string>();
    for (const s of SUBSTANCES) {
      const k = s.formula.toLowerCase();
      if (LOWER.has(k)) dup.add(k);
      else LOWER.set(k, s.formula);
    }
    for (const k of dup) LOWER.delete(k);
  }
  return LOWER.get(w) ?? null;
};
const isFormulaWord = (w: string): string | null => {
  const m = /^(\d*n?)((?:[A-Z]|[[(](?=[A-Z[(]))[A-Za-z0-9()[\]]*)$/.exec(w);
  if (!m || ROMAN.test(m[2])) return null;
  const f = m[2];
  const at = parseFormula(f);
  if (!at) return null;
  const caps = (f.match(/[A-Z]/g) ?? []).length;
  if (!substance(f) && !/\d/.test(f) && caps < 2) return null;
  return f;
};

/** Đọc một vế: công thức, tên chất tiếng Việt, chỗ trống. */
function readSide(text: string, cond: Set<string>, repeat: Set<string> = new Set()): {species: string[]; coefs: (number | null)[]; open: boolean; byName: boolean; choose?: Choose; notes: string[]} {
  let choose: Choose | undefined;
  const notes: string[] = [];
  const species: string[] = [];
  const coefs: (number | null)[] = [];
  let open = false;
  let byName = false;
  const raw = text.replace(/[;:.]+(?=\s|$)/g, ' ');
  const words = raw.split(/[\s,+]+/).filter(Boolean);
  const folded = words.map((w) => foldVi(w).replace(/[^a-z0-9()]/g, ''));
  const alias = aliasList();
  /** vị trí ngay sau chất vừa đọc: "NaOH dư, CO2" thì chữ "dư" là của NaOH */
  let taken = -1;
  const duBefore = (i: number) => folded[i - 1] === 'du' && taken !== i - 1;
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/^[("']+|[)"']+$/g, (s) => (s.includes('(') && words[i].includes(')') ? s : ''));
    if (OPEN_TOKEN.test(words[i])) {
      open = true;
      continue;
    }
    const cm = /^(\d+)([A-Z(].*)$/.exec(words[i]);
    const f = isFormulaWord(words[i]) ?? isFormulaWord(w) ?? lowerFormula(words[i]);
    if (f) {
      if (!species.includes(f)) {
        species.push(f);
        coefs.push(cm ? Number(cm[1]) : null);
      } else repeat.add(f);
      // "NaOH dư", "dư NaOH"
      if (folded[i + 1] === 'du') cond.add(`dư:${f}`);
      if (duBefore(i)) cond.add(`dư:${f}`);
      taken = i + 1;
      if (folded[i + 1] === 'thieu') cond.add(`thiếu:${f}`);
      continue;
    }
    // "tráng bạc" là tên phản ứng, không phải kim loại bạc
    if (folded[i] === 'bac' && folded[i - 1] === 'trang') continue;
    // tên chất (dài nhất trước)
    let hit: Alias | undefined;
    for (const a of alias) {
      const n = a.words.length;
      if (i + n > words.length) continue;
      let ok = true;
      for (let k = 0; k < n; k++) if (folded[i + k] !== a.words[k].replace(/[^a-z0-9()]/g, '')) ok = false;
      if (!ok || !accentOk(a, words.slice(i, i + n).join(' '))) continue;
      // "lên men rượu", "men giấm": tên quá trình lên men, không phải chất tham gia
      if (folded[i - 1] === 'men' && (a.f === 'C2H5OH' || a.f === 'CH3COOH')) continue;
      // "đồng phân", "đồng thời"…: không phải kim loại đồng
      if (a.words.join(' ') === 'dong' && /^(phan|vi|thoi|dang|deu|nghia|ho|bo|loat)$/.test(folded[i + 1] ?? '')) continue;
      hit = a;
      break;
    }
    if (hit) {
      const said = words.slice(i, i + hit.words.length).join(' ');
      if (hit.group) {
        choose ??= {word: said, options: GROUPS[hit.group].map(([formula, label]) => ({formula, label}))};
        i += hit.words.length - 1;
        continue;
      }
      const rn = Object.keys(REPRESENTS).find((k) => foldVi(k) === hit!.words.join(' '));
      if (rn) notes.push(REPRESENTS[rn]);
      if (!species.includes(hit.f)) {
        species.push(hit.f);
        coefs.push(null);
      } else repeat.add(hit.f);
      byName = true;
      const after = folded[i + hit.words.length];
      if (after === 'du' || duBefore(i)) cond.add(`dư:${hit.f}`);
      taken = i + hit.words.length;
      i += hit.words.length - 1;
    }
  }
  return {species, coefs, open, byName, choose, notes};
}

/** các đoạn nối bằng "+" mà bảng không đọc ra chất nào: phải nói cho người viết biết, không bỏ lặng lẽ */
function unknownParts(side: string): string[] {
  const parts = side.split(/\+/);
  if (parts.length < 2) return [];
  return parts
    .map((p) => p.replace(/[;:.?…]+/g, ' ').trim())
    .filter((p) => {
      if (!/\p{L}{2,}/u.test(p)) return false;
      const r = readSide(p, new Set());
      if (r.species.length || r.open || r.choose) return false;
      let rest = p;
      for (const [re] of COND_WORDS) rest = rest.replace(new RegExp(re.source, 'giu'), ' ');
      return /\p{L}{2,}/u.test(rest.replace(/(?<!\p{L})(?:dư|thiếu|xt|dung dịch|dd|khí|rắn|lỏng)(?!\p{L})/giu, ' '));
    });
}

/** Phân tích chữ người dùng thành câu hỏi phản ứng; null nếu không thấy chất nào. */
export function parseQuery(raw: string): Query | null {
  if (!raw || !raw.trim()) return null;
  const cond = new Set<string>();
  let t = JOIN.reduce((s, [re, w]) => s.replace(re, w), normalizeStructural(raw.normalize('NFC')));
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
  const repeat = new Set<string>();
  const left = readSide(sides[0], cond, repeat);
  const right = sides.length === 2 ? readSide(sides[1], cond) : {species: [], coefs: [], open: true, byName: false, choose: undefined, notes: [] as string[]};
  const choose = left.choose ?? right.choose;
  const unknown = sides.flatMap(unknownParts);
  if (sides.length === 2 && !right.species.length) right.open = true;
  if (!left.species.length && !right.species.length && !choose) return null;
  // phức chất viết kiểu SGK 2018 (Na[Al(OH)4]…): tra danh mục theo cách viết cũ, kết quả đổi lại cách viết mới
  left.species = left.species.map((f) => LEGACY[f] ?? f);
  right.species = right.species.map((f) => LEGACY[f] ?? f);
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
    repeat,
    choose,
    unknown,
    notes: [...left.notes, ...right.notes],
    poly: /(?:^|\s)\d*n(?:[A-Z]|[[(][A-Z])|trùng hợp|trùng ngưng|polime|polymer/iu.test(t),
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
  // polymer chỉ khi người viết hệ số n / nói trùng hợp; chất viết lặp ("Gly + Gly") hợp với dòng có hệ số 2
  if (e.coefText && !q.poly) s -= 2;
  if (q.poly && !e.coefText && !e.none) s -= 3;
  for (const f of q.repeat) if (e.written && (e.written[e.left.indexOf(f)] ?? 1) >= 2) s += 2;
  const ec = new Set(e.cond.map((c) => c.split(':')[0] === 'dư' || c.split(':')[0] === 'thiếu' ? c : c));
  const uConc = CONC.find((c) => q.cond.has(c));
  const eConc = CONC.find((c) => ec.has(c));
  if (uConc && eConc && uConc !== eConc) return null;
  if (uConc && !eConc && e.left.some((f) => f === 'HNO3' || f === 'H2SO4')) {
    if (uConc === 'đặc' && e.left.includes('H2SO4')) return null; // H₂SO₄ đặc không theo luật acid loãng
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
  for (const k of ['thủy phân', 'tráng bạc', 'xà phòng hóa']) if (q.cond.has(k)) s += e.kind.includes(k) ? 8 : -2;
  for (const c of e.cond) {
    const [k, v] = c.split(':');
    if ((k === 'dư' || k === 'thiếu') && v) {
      if (q.cond.has(c)) s += 4;
      else s -= q.left.includes(v) ? 1.5 : 2.5; // chất "dư" là chất người viết: phương án dư hay gặp (AgNO₃ + NH₃ → Tollens)
    }
    if (/hướng 2|tỉ lệ/.test(c) && !q.cond.has(c)) s -= 2.5;
    if (/trên 570|không có không khí|1500|hơi nước/.test(c)) s -= 1.5;
  }
  for (const c of q.cond) {
    const [k] = c.split(':');
    if ((k === 'dư' || k === 'thiếu') && !e.cond.includes(c)) s -= 1;
  }
  if (q.cond.has('t°') && !eHot && !eDp && !e.cond.some((c) => /°|tia lửa|cracking/.test(c))) s -= 0.5;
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
  /** phản ứng nhận biết bằng màu (không có sản phẩm viết được) */
  test?: boolean;
  /** chất đại diện cho hỗn hợp người viết gọi tên ("dầu ăn") */
  nameNote?: string;
  /** hệ số dạng chữ của phản ứng polymer ("n", "2n"), cùng thứ tự left rồi right */
  coefText?: (string | null)[];
  /** phương trình viết theo công thức cấu tạo (polymer, peptide) */
  show?: string;
  /** phương trình ion đầy đủ / thu gọn (phản ứng trong dung dịch) */
  ionic?: IonicEquation;
  /** cách viết cũ khi bảng đã đổi sang phức chất ngoặc vuông của SGK 2018 (NaAlO₂ → Na[Al(OH)₄]) */
  legacy?: string;
  /** mô hình chuyên đề có sẵn của bảng nói kĩ hơn về phản ứng này */
  related?: {id: string; label: string};
}

export const condLabel = (cond: string[]) =>
  cond
    .map((c) => (c.startsWith('xt:') ? `xt: ${pretty(c.slice(3))}` : c.startsWith('dư:') ? `${pretty(c.slice(3))} dư` : c.startsWith('thiếu:') ? `thiếu ${pretty(c.slice(6))}` : c))
    .join(', ');

// ---------------------------------------------------------------- cách viết phức chất SGK 2018
export const MODERN: Record<string, string> = {NaAlO2: 'Na[Al(OH)4]', KAlO2: 'K[Al(OH)4]', 'Ba(AlO2)2': 'Ba[Al(OH)4]2', Na2ZnO2: 'Na2[Zn(OH)4]', NaCrO2: 'Na[Cr(OH)4]'};
export const LEGACY: Record<string, string> = Object.fromEntries(Object.entries(MODERN).map(([a, b]) => [b, a]));

const eqText = (L: string[], R: string[], c: number[]) => `${L.map((f, i) => `${c[i] > 1 ? c[i] : ''}${pretty(f)}`).join(' + ')} → ${R.map((f, i) => `${c[L.length + i] > 1 ? c[L.length + i] : ''}${pretty(f)}`).join(' + ')}`;

/** Thay chất bằng cách viết phức chất rồi cân bằng lại (nước có thể chuyển vế hoặc biến mất). */
function modernize(core: ReactionCore): {core: ReactionCore; legacy?: string} {
  if (core.none || !core.coefs || ![...core.left, ...core.right].some((f) => f in MODERN)) return {core};
  const L0 = core.left.map((f) => MODERN[f] ?? f);
  const R0 = core.right.map((f) => MODERN[f] ?? f);
  const variants: [string[], string[]][] = [
    [L0, R0],
    [L0, R0.filter((f) => f !== 'H2O')],
    [L0.includes('H2O') ? L0 : [...L0, 'H2O'], R0],
    [L0.includes('H2O') ? L0 : [...L0, 'H2O'], R0.filter((f) => f !== 'H2O')],
    [L0.filter((f) => f !== 'H2O'), R0],
  ];
  for (const [L, R] of variants) {
    if (!R.length) continue;
    const la = L.map((f) => parseFormula(f));
    const ra = R.map((f) => parseFormula(f));
    if (!la.every(Boolean) || !ra.every(Boolean)) continue;
    const c = balance(la as never, ra as never);
    if (c) return {core: {...core, left: L, right: R, coefs: c}, legacy: eqText(core.left, core.right, core.coefs)};
  }
  return {core};
}

/** Mô hình chuyên đề có sẵn của bảng liên quan tới phản ứng (để mở xem kĩ hơn, không thay thế). */
export function relatedModel(core: ReactionCore, coefText?: (string | null)[] | null): {id: string; label: string} | undefined {
  const all = [...core.left, ...core.right];
  const cls = all.map((f) => substance(f)?.cls);
  if (coefText || /trùng hợp|trùng ngưng/.test(core.kind)) return {id: 'CHEM_POLYMER', label: 'Mô hình polymer: trùng hợp và trùng ngưng'};
  if (/peptide|biuret/.test(core.kind) || cls.includes('amino acid')) return {id: 'CHEM_AMINO_PROTEIN', label: 'Mô hình amino acid, peptide, điểm đẳng điện'};
  if (/điện phân/.test(core.kind)) return {id: 'CHEM_ELECTROLYSIS', label: 'Mô hình điện phân và định luật Faraday'};
  if (/xà phòng hóa/.test(core.kind) && cls.includes('chất béo')) return {id: 'CHEM_LIPID_SOAP', label: 'Mô hình chất béo, xà phòng, micelle'};
  if (core.left.includes('C3H6') && core.left.some((f) => f === 'HBr' || f === 'HCl' || f === 'H2O')) return {id: 'CHEM_ORGANIC_REACTIONS', label: 'Mô hình cơ chế cộng theo quy tắc Markovnikov'};
  if (all.some((f) => f === 'C6H12O6' || f === 'C12H22O11')) return {id: 'CHEM_CARBOHYDRATE', label: 'Mô hình cấu tạo glucose mạch hở, mạch vòng'};
  if (all.some((f) => f.includes('[') && /Cu|Zn|Ag|Cr|Fe|Ni|Co/.test(f))) return {id: 'CHEM_TRANSITION_COMPLEX', label: 'Mô hình phức chất và màu của ion kim loại chuyển tiếp'};
  if (/nhiệt nhôm/.test(core.kind) || (core.left.includes('CO') && core.left.some((f) => /^Fe\d*O\d*$/.test(f)))) return {id: 'CHEM_METALLURGY', label: 'Mô hình lò cao luyện gang'};
  if (core.left.includes('SO2') && core.left.includes('O2')) return {id: 'CHEM_INDUSTRIAL_PROCESS', label: 'Mô hình sản xuất sulfuric acid'};
  if (/kim loại \+ muối/.test(core.kind)) return {id: 'CHEM_ELECTROCHEM_SERIES', label: 'Mô hình dãy điện hóa của kim loại'};
  if (/trung hòa/.test(core.kind) && core.left.some((f) => f === 'HCl' || f === 'H2SO4' || f === 'HNO3') && core.left.some((f) => f === 'NaOH' || f === 'KOH')) return {id: 'CHEM_EQUILIBRIUM_TITRATION', label: 'Chuẩn độ acid – base (phòng thực hành)'};
  return undefined;
}

function finish(core0: ReactionCore, extra: {written?: (number | null)[]; note: string; obs?: string; predicted: boolean; added: string[]; source: ReactionResult['source']; entryId?: number; alternatives?: Alternative[]; userLeft?: string[]; test?: boolean; coefText?: (string | null)[] | null}): ReactionResult {
  // phương trình đủ hai vế do người viết: giữ nguyên cách viết của họ
  const {core, legacy} = extra.source === 'given' || (extra.written && extra.written.length) ? {core: core0, legacy: undefined} : modernize(core0);
  const {visual, dH} = deriveVisual(core);
  const obs = extra.obs ? [extra.obs] : autoObservations(core, visual);
  if (!core.none && !extra.test && dH != null) obs.push(`${dH < 0 ? 'Phản ứng tỏa nhiệt' : 'Phản ứng thu nhiệt'}: ΔH ≈ ${dH.toLocaleString('vi-VN')} kJ (ước tính từ nhiệt tạo thành chuẩn)`);
  else if (!core.none && !extra.test && visual.heat !== 'none' && !/nhiệt/.test(extra.obs ?? '')) obs.push(visual.heat === 'exo' ? 'Phản ứng tỏa nhiệt' : 'Phản ứng cần cung cấp năng lượng (thu nhiệt)');
  const aqueous = (visual.setup === 'tube' || visual.setup === 'beaker') && core.left.some((f) => {
    const st = substance(f)?.state;
    return st === 'aq' || f === 'H2O' || (st === 'l' && substance(f)?.cls !== 'chất béo');
  });
  const ionic =
    core.none || extra.test || extra.coefText
      ? null
      : ionicEquation(core.left, core.right, core.coefs, {
          aqueous,
          concH2SO4: core.cond.includes('đặc'),
          ppt: new Set(core.right.filter((f) => f === visual.ppt?.formula || (substance(f)?.state === 's' && f !== visual.deposit?.formula && !/^[A-Z][a-z]?$/.test(f)))),
          gas: new Set(visual.gases.map((g) => g.formula)),
        });
  const added = extra.userLeft ? core.left.filter((f) => !extra.userLeft!.includes(f) && !extra.userLeft!.includes(LEGACY[f] ?? '')) : extra.added;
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
    added,
    source: extra.source,
    entryId: extra.entryId,
    visual,
    dH: extra.test ? undefined : dH,
    alternatives: extra.alternatives ?? [],
    test: extra.test || undefined,
    coefText: extra.coefText ?? undefined,
    show: core.hints.show || undefined,
    ionic: ionic ?? undefined,
    legacy,
    related: relatedModel(core, extra.coefText),
  };
}

/** Kết quả từ một dòng danh mục (giữ thứ tự chất người dùng viết trước). */
export function fromEntry(e: CatalogEntry, userLeft: string[] = [], alternatives: Alternative[] = []): ReactionResult {
  const order = [...userLeft.filter((f) => e.left.includes(f)), ...e.left.filter((f) => !userLeft.includes(f))];
  const idx = order.map((f) => e.left.indexOf(f));
  const coefs = e.coefs ? [...idx.map((i) => e.coefs![i]), ...e.coefs.slice(e.left.length)] : null;
  const coefText = e.coefText ? [...idx.map((i) => e.coefText![i]), ...e.coefText.slice(e.left.length)] : null;
  return finish(
    {left: order, right: e.right, coefs, cond: e.cond, kind: e.kind || 'phản ứng', hints: e.hints, none: e.none},
    {note: e.none ? e.obs : '', obs: e.obs || undefined, predicted: true, added: order.filter((f) => !userLeft.includes(f)), source: 'catalog', entryId: e.id, alternatives, userLeft, test: e.test, coefText},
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
    // không có trong danh mục: đối chiếu luật; bỏ qua chỗ luật không đủ sức (đun, đặc, điện phân, HNO3, chất lưỡng tính + base)
    const unsure = ['đặc', 't°', 'đp'].some((c) => q.cond.has(c)) || q.left.includes('HNO3') || (q.left.some((f) => /Al|Zn|Cr|Pb/.test(f)) && q.left.some((f) => /^(?:NaOH|KOH|Ba\(OH\)2|Ca\(OH\)2)$/.test(f)));
    const rr = same || unsure ? null : ruleProducts(q.left, q.cond);
    if (rr && 'none' in rr) return finish({left: q.left, right: [], coefs: null, cond: [], kind: rr.kind, hints: {}, none: true}, {note: `Phương trình đã viết không xảy ra: ${rr.note}.`, obs: rr.note, predicted: false, added: [], source: 'rule'});
    const warn = rr && !q.right.every((f) => rr.products.includes(f)) ? `Hãy kiểm lại vế phải: theo quy tắc chung, sản phẩm thường là ${rr.products.map(pretty).join(', ')}.` : '';
    const la = q.left.map((f) => parseFormula(f));
    const ra = q.right.map((f) => parseFormula(f));
    const coefs = la.every(Boolean) && ra.every(Boolean) ? balance(la as never, ra as never) : null;
    return finish(
      {left: q.left, right: q.right, coefs, cond: same?.cond ?? [...q.cond].filter((c) => !c.startsWith('dư')), kind: same?.kind || 'phản ứng đã cho', hints: same?.hints ?? {}, none: false},
      {written: q.written, note: warn, obs: same?.obs || undefined, predicted: false, added: [], source: same ? 'catalog' : 'given', entryId: same?.id},
    );
  }
  const scored: Scored[] = [];
  for (const e of catalog()) {
    const s = scoreEntry(q, e);
    if (s != null) scored.push({e, score: s});
  }
  scored.sort((a, b) => b.score - a.score || a.e.left.length - b.e.left.length || a.e.id - b.e.id);
  // "NaOH + H2O", "NaCl + H2O": tan ra, không phải thiếu một chất nữa để thành phản ứng khác, cũng không tự điện phân
  if (q.left.length === 2 && q.left.includes('H2O') && !q.right.length && !['đp', 'đpdd', 't°'].some((c) => q.cond.has(c))) {
    const f = q.left.find((x) => x !== 'H2O');
    // acid, alcohol tan vô hạn nhưng bảng tính chất không ghi độ tan
    const dis = f && (substance(f)?.soluble ?? (/^(?:HCl|HBr|HI|HNO3|H2SO4|H3PO4|CH3COOH|C2H5OH|CH3OH|C3H5\(OH\)3)$/.test(f) ? 'tan' : undefined));
    const real = scored.some(({e}) => e.left.length === 2 && q.left.every((x) => e.left.includes(x)) && !e.cond.some((c) => c.startsWith('đp')));
    if (f && !real && !ruleProducts(q.left, q.cond) && dis) {
      const note = dis === 'tan' ? `${pretty(f)} tan trong nước tạo thành dung dịch, không có phản ứng tạo chất mới` : `${pretty(f)} hầu như không tan trong nước và không tác dụng với nước`;
      const el = scored.filter(({e}) => e.left.length === 2 && q.left.every((x) => e.left.includes(x))).map(({e}) => ({entryId: e.id, label: entryLabel(e)}));
      return finish({left: q.left, right: [], coefs: null, cond: [], kind: dis === 'tan' ? 'hòa tan' : 'không phản ứng', hints: {}, none: true}, {note, obs: note, predicted: false, added: [], source: 'rule', alternatives: el});
    }
  }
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
      if (!!s.e.coefText !== !!best.e.coefText) continue; // polymer chỉ gợi ý phản ứng polymer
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
  return finish({left: q.left, right: rr.products, coefs, cond, kind: rr.kind, hints: {}, none: false}, {note: rr.note, predicted: true, added: [], source: 'rule', alternatives, userLeft: q.left});
}

/** Từ chữ → phản ứng hoàn chỉnh; null nếu không đọc được chất nào hoặc không có luật. */
export function completeReaction(raw: string): ReactionResult | null {
  const q = parseQuery(raw);
  // còn tên chưa rõ (nhóm chất, chữ lạ) thì không đoán phản ứng từ phần còn lại
  if (!q || q.choose || q.unknown.length) return null;
  const r = resolveQuery(q);
  // đề nói chất rắn dư: hình giữ lại phần còn thừa rõ rệt
  if (r?.visual.solid && q.cond.has(`dư:${r.visual.solid.formula}`)) r.visual.solid.excess = true;
  return r && q.notes.length ? {...r, note: [...q.notes, r.note].filter(Boolean).join(' '), nameNote: q.notes.join(' ')} : r;
}

/** "tin" là môn Tin học, không phải thiếc */
const NOT_BARE = new Set(['tin']);

/**
 * Cả câu chỉ là MỘT chất ("ethanol", "tính chất của dầu ăn", "C2H4") → công thức + ghi chú đại diện;
 * chỉ là tên một nhóm chất ("acid", "đường") → `choose`; null nếu không phải.
 */
export function bareSubstance(raw: string): {formula: string; note: string; choose?: Choose} | null {
  const t = raw
    .trim()
    .replace(/^(?:(?:phản ứng|tính chất|thí nghiệm)(?:\s+(?:hóa học|hoá học))?(?:\s+(?:của|với))?\s+|chất\s+(?!béo))/iu, '')
    .replace(/[.?!]+$/, '')
    .trim();
  if (!t || /[+→=>]/.test(t) || NOT_BARE.has(t.toLowerCase())) return null;
  const words = t.split(/\s+/);
  if (words.length === 1) {
    const f = (substance(t) ? t : null) ?? lowerFormula(t);
    if (f) return {formula: f, note: ''};
  }
  const k = words.map((w) => foldVi(w).replace(/[^a-z0-9()]/g, '')).join(' ');
  const hit = aliasList().find((a) => a.words.map((w) => w.replace(/[^a-z0-9()]/g, '')).join(' ') === k);
  if (!hit || !accentOk(hit, t)) return null;
  if (hit.group) return {formula: '', note: '', choose: {word: t, options: GROUPS[hit.group].map(([formula, label]) => ({formula, label}))}};
  if (!substance(hit.f)) return null;
  const rn = Object.keys(REPRESENTS).find((x) => foldVi(x) === k);
  return {formula: hit.f, note: rn ? REPRESENTS[rn] : ''};
}

export function reactionFromEntryId(id: number): ReactionResult | null {
  const e = catalog()[id];
  return e ? fromEntry(e) : null;
}
