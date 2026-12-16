/**
 * Bộ hiểu câu TỔNG QUÁT: với mọi mô hình có thanh trượt, tự suy ra cách gán số từ chính nhãn + đơn vị của thanh trượt.
 *
 * Mỗi "lời nhắc số" = số (chữ hoặc chữ số) + đơn vị đứng ngay sau (hoặc không có đơn vị). Gán vào thanh trượt theo thứ tự ưu tiên:
 *  1. NHÃN: các từ nhãn thanh trượt (hoặc khóa như "R1") xuất hiện ngay trước số ("khối lượng treo 2 kg", "điện trở R1 20 ôm");
 *     nhắc lại cùng một thanh trượt thì lời SAU thắng (thầy cô tự sửa).
 *  2. ĐƠN VỊ: số có đơn vị cùng họ với đúng một thanh trượt còn trống; nhiều thanh trượt cùng họ thì theo thứ tự nói
 *     (lấy các số nói sau cùng), như "hai vật 10 kg và 50 kg".
 *  Số không đơn vị chỉ được nhận khi có nhãn. Không gán được thì BỎ và báo, không đoán.
 * Thuần hàm của chữ vào; mô hình có ngoại lệ riêng (đòn bẩy: từ chỉ bên) nằm ở speechModels.ts.
 */
import {PRESETS} from '../presets';
import {fold, metreFraction, parseNumberAt, tokenize} from './viNumber';
import {canonSliderUnit, convert, matchUnitAt, modelUnit, unitFamily} from './units';
import {applyCorrections} from './corrections';

export interface Control {
  key: string;
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
}

export interface GenericResult {
  templateId: string;
  params: Record<string, number>;
  heard: string[];
  warnings: string[];
  complete: boolean;
}

/** thanh trượt (hoặc tham số đường cong) của một mô hình */
export function controlsOf(id: string): Control[] {
  const d = PRESETS[id]?.data as {sliders?: Control[]; params?: Control[]} | undefined;
  return (d?.sliders ?? d?.params ?? []).filter((c) => typeof c.min === 'number' && typeof c.max === 'number');
}

const SUB: Record<string, string> = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '²': '2', '³': '3'};
const GREEK: Record<string, string> = {'λ': 'lam', 'μ': 'mu', 'ρ': 'rho', 'α': 'alpha', 'φ': 'phi', 'ε': 'epsilon', 'ω': 'omega', 'θ': 'theta', 'β': 'beta', 'γ': 'gamma', 'Δ': 'delta', 'δ': 'delta'};
const STOP = new Set(['cua', 'va', 'hoac', 'khi', 'la', 'voi', 'tu', 'trong', 'ngoai', 'cho', 'theo', 'mot', 'cac', 'so', 'tren', 'duoi', 'o', 'tai', 'ban', 'dau', 'toi', 'den', 'sau', 'truoc']);

/** chữ Hy Lạp đọc thành lời ("lambda", "lăm đa", "an pha", "ô mê ga") → cùng mã với ký hiệu trong nhãn */
const SPOKEN_GREEK: [string[], string][] = [
  [['lambda'], 'lam'], [['lamda'], 'lam'], [['lam', 'da'], 'lam'], [['lam', 'bda'], 'lam'],
  [['anpha'], 'alpha'], [['an', 'pha'], 'alpha'], [['omega'], 'omega'], [['o', 'me', 'ga'], 'omega'],
  [['denta'], 'delta'], [['den', 'ta'], 'delta'], [['be', 'ta'], 'beta'], [['gam', 'ma'], 'gamma'], [['ga', 'ma'], 'gamma'],
  [['muy'], 'mu'], [['te', 'ta'], 'theta'], [['teta'], 'theta'], [['ep', 'xi', 'lon'], 'epsilon'],
];
const spokenGreek = (t: string[]): string[] => {
  const out: string[] = [];
  for (let i = 0; i < t.length; ) {
    const hit = SPOKEN_GREEK.find(([p]) => p.every((w, k) => t[i + k] === w));
    if (hit) {
      out.push(hit[1]);
      i += hit[0].length;
    } else out.push(t[i++]);
  }
  return out;
};

const normalize = (s: string) =>
  s
    .replace(/[µμ]C/g, ' uc ')
    .replace(/[µμ]F/g, ' uf ')
    .replace(/[µμ]m/g, ' micro met ')
    .replace(/°/g, ' do ')
    .replace(/Ω/g, ' om ')
    .replace(/%/g, ' phan tram ')
    .replace(/[₀-₉²³]+/g, (m) => ' ' + [...m].map((c) => SUB[c]).join(''))
    .replace(/[λμρφεωθβγαΔδ]/g, (c) => ' ' + GREEK[c] + ' ')
    .replace(/(^|[\s(,;:=])[-−–](?=\d)/g, '$1 am ')
    .replace(/\//g, ' tren ');

/** từ khóa nhận ra thanh trượt trong lời nói: từ của nhãn (≥ 2 chữ, bỏ từ nối) + khóa */
export function labelWords(c: Control): {words: string[]; keyTok: string; seq: string[]} {
  const stripped = tokenize(normalize(c.label.replace(/\([^)]*\)/g, ' ')));
  // nhãn ngắn mà phần phân biệt nằm trong ngoặc: "n(A)", "n(A ∩ B)" → giữ cả phần trong ngoặc
  const seq = stripped.join('').length < 4 ? tokenize(normalize(c.label.replace(/[()]/g, ' '))) : stripped;
  const raw = seq.filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));
  return {words: [...new Set(raw)], keyTok: fold(normalize(c.key)).replace(/[^a-z0-9]/g, ''), seq};
}

const SPELLED = ['khong', 'mot', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin'];
/** dãy nhãn với chữ số nói thành lời ("bước 2" → "buoc hai") */
const spelled = (seq: string[]) => seq.map((t) => (/^\d$/.test(t) ? SPELLED[Number(t)] : t));

/** "R" "1" rời → "r1" khi đúng là khóa/ký hiệu có chỉ số của mô hình này (không ghép bừa: "cạnh x 9" giữ nguyên số 9) */
function mergeKeys(toks: string[], keys: Set<string>): string[] {
  const out: string[] = [];
  toks.forEach((t, i) => {
    const last = out[out.length - 1];
    // chữ số đứng ngay trước đơn vị ("r 2 ôm") là giá trị, không phải chỉ số ("R 2 bằng 6 ôm")
    if (last && /^[a-z]{1,3}$/.test(last) && /^\d+$/.test(t) && keys.has(last + t) && !matchUnitAt(toks, i + 1)) out[out.length - 1] = last + t;
    else out.push(t);
  });
  return out;
}

/** tên mô hình nói trong lời (từ khóa của preset, đã bỏ dấu) và chữ đã khớp */
/** chữ có dấu mà bỏ dấu thì trùng từ khóa tên mô hình: "giảm xuống còn 2" ≠ "xương con", "tại giữa" ≠ "tai giữa" */
const NOT_NAME = new Set(['xuống', 'tại', 'tải']);

export function detectPresetMatch(text: string): {id: string; match: string} | null {
  // NFC: mỗi chữ có dấu là MỘT ký tự, bỏ dấu không đổi độ dài → vị trí khớp trên chữ bỏ dấu dùng được cho chữ gốc
  const raw = text.normalize('NFC').toLowerCase();
  const t = fold(raw);
  const sameLen = t.length === raw.length;
  let best: {id: string; match: string} | null = null;
  let at = Infinity;
  for (const [id, spec] of Object.entries(PRESETS)) {
    const m = spec.keywords.exec(t);
    if (m && sameLen && raw.slice(m.index, m.index + m[0].length).split(/[^\p{L}]+/u).some((w) => NOT_NAME.has(w))) continue;
    if (m && m.index < at) {
      at = m.index;
      best = {id, match: m[0]};
    }
  }
  return best;
}

export const detectPreset = (text: string): string | null => detectPresetMatch(text)?.id ?? null;

/** chữ khớp tên mô hình khác thực ra là nhãn thanh trượt của mô hình đang mở ("bước sóng" khi đang mở giao thoa Young) */
export function isOwnLabel(id: string, match: string): boolean {
  const m = fold(match).trim();
  return m.length >= 3 && controlsOf(id).some((c) => fold(c.label).includes(m));
}

interface Mention {
  value: number;
  unit: string | null; // mã chuẩn
  at: number;
  end: number;
  numEnd: number;
}

/** một lời nhắc số tại i (null: không có số); đơn vị chỉ nhận khi thuộc họ đơn vị của mô hình */
function mentionAt(tokens: string[], i: number, families: Set<string>): Mention | null {
  const num = parseNumberAt(tokens, i);
  if (!num) return null;
  let value = num.value;
  if (i > 0 && (tokens[i - 1] === 'am' || tokens[i - 1] === 'tru')) value = -value; // "âm 10", "trừ 10"
  let end = num.end;
  // chỉ xét đơn vị thuộc họ mô hình này có thanh trượt; đơn vị khác coi là chữ thường ("bậc hai a")
  const allow = (c: string) => families.has(unitFamily(modelUnit(c, families)) ?? '');
  let u = matchUnitAt(tokens, end, allow);
  if (u) u = {...u, canon: modelUnit(u.canon, families)};
  if (u) end += u.len;
  if (u && tokens[end] === 'ruoi') {
    value += 0.5;
    end++;
  } else if (u && u.canon === 'm') {
    const fr = metreFraction(tokens, end, (j) => !!matchUnitAt(tokens, j, allow));
    if (fr) {
      value += fr.add;
      end = fr.end;
    }
  }
  return {value, unit: u ? u.canon : null, at: i, end, numEnd: num.end};
}

function mentionsOf(tokens: string[], families: Set<string>): Mention[] {
  const out: Mention[] = [];
  let i = 0;
  while (i < tokens.length) {
    const m = mentionAt(tokens, i, families);
    if (!m) {
      i++;
      continue;
    }
    out.push(m);
    i = Math.max(m.end, i + 1);
  }
  return out;
}

const f = (n: number) => String(Number(n.toPrecision(6))).replace('.', ',');
const shortLabel = (c: Control) => c.label.replace(/\([^)]*\)/g, '').trim().replace(/\s+/g, ' ');

/** từ trái nghĩa trong nhãn: lời nói có từ kia thì không phải nhãn này */
const OPPOSITE: Record<string, string> = {trong: 'ngoai', ngoai: 'trong', trai: 'phai', phai: 'trai', tren: 'duoi', duoi: 'tren'};

export function interpretGeneric(transcript: string, id: string): GenericResult | null {
  const ctls = controlsOf(id);
  if (!ctls.length) return null;
  const raws = ctls.map(labelWords);
  const keys = new Set(raws.map((w) => w.keyTok));
  for (const w of raws)
    w.seq.forEach((t, i) => {
      if (/^[a-z]{1,3}$/.test(t) && /^\d+$/.test(w.seq[i + 1] ?? '')) keys.add(t + w.seq[i + 1]);
    });
  const words = raws.map((w) => ({...w, seq: mergeKeys(w.seq, keys)}));
  const families = new Set(ctls.map((c) => unitFamily(canonSliderUnit(c.unit) ?? '') ?? '').filter(Boolean));
  // lời tự sửa ("khối lượng 10 kg à nhầm 12 kg"): số mới thế chỗ số cũ trước khi gán (corrections.ts)
  const tokens = applyCorrections(mergeKeys(spokenGreek(tokenize(normalize(transcript))), keys), (t, i) => {
    const m = mentionAt(t, i, families);
    return m && {numEnd: m.numEnd, end: m.end, fam: m.unit ? unitFamily(m.unit) : null};
  });
  // "năm" (5) trong "Ngày trong năm", "sâu" (6) trong "cắm sâu": một từ số đơn lẻ, không đơn vị, trùng chữ của nhãn thì là chữ của nhãn, không phải số
  const labelVocab = new Set(words.flatMap((w) => w.seq)); // gồm cả từ nối như "sau": "cắm sâu" không phải số 6
  // số thứ tự nằm trong nhãn ("bước 2", "bước hai") là chữ của nhãn, giá trị là số đứng sau nó
  const isLabelDigit = (m: Mention) =>
    !m.unit &&
    m.end - m.at === 1 &&
    words.some((w) => {
      const n = w.seq.length;
      const last = w.seq[n - 1];
      if (!/^\d$/.test(last) || (tokens[m.at] !== last && tokens[m.at] !== SPELLED[Number(last)])) return false;
      return n >= 2 && spelled(w.seq.slice(0, -1)).join(' ') === spelled(tokens.slice(Math.max(0, m.at - n + 1), m.at)).join(' ');
    });
  const ms = mentionsOf(tokens, families).filter((m) => !isLabelDigit(m) && (m.unit || m.end - m.at !== 1 || /\d/.test(tokens[m.at]) || !labelVocab.has(tokens[m.at])));
  if (!ms.length) return null;

  const assigned = new Map<string, Mention>(); // khóa thanh trượt → lời nhắc
  const leftover: Mention[] = [];
  const warnings: string[] = [];

  const vetoed = new Map<Mention, Set<string>>();
  // 1) theo nhãn
  ms.forEach((m, i) => {
    const prevEnd = i ? ms[i - 1].end : 0;
    let win = tokens.slice(Math.max(prevEnd, m.at - 6), m.at);
    if (win[win.length - 1] === 'am' || win[win.length - 1] === 'tru') win = win.slice(0, -1); // dấu âm đứng giữa ký hiệu và số: "C âm 2"
    let best = -1;
    let bestScore = 0;
    ctls.forEach((c, k) => {
      const w = words[k];
      // nhãn có "trong" mà lời nói "ngoài" (hoặc trái/phải …): không phải thanh này
      if (w.seq.some((x) => OPPOSITE[x] && win.includes(OPPOSITE[x]) && !win.includes(x))) {
        vetoed.set(m, new Set([...(vetoed.get(m) ?? []), c.key]));
        return;
      }
      let s = w.words.filter((x) => win.includes(x)).length;
      if (w.keyTok.length >= 1 && win.includes(w.keyTok)) s += 3;
      // cả cụm nhãn nói liền ("a hoành độ", "a x") là bằng chứng mạnh nhất, nhất là khi nhãn chỉ có chữ đơn
      const joined = win.join(' ');
      if (w.seq.length >= 2 && (joined.includes(w.seq.join(' ')) || joined.includes(spelled(w.seq).join(' ')))) s += w.seq.length + 2;
      // nhãn chỉ là một ký hiệu ("C", "p"): ký hiệu đó đứng ngay trước số
      if (w.seq.length === 1 && w.seq[0].length <= 3 && win[win.length - 1] === w.seq[0]) s += 3;
      if (s > bestScore) {
        bestScore = s;
        best = k;
      }
    });
    if (best < 0) return leftover.push(m);
    const c = ctls[best];
    const cu = canonSliderUnit(c.unit);
    if (m.unit && cu && !unitFamily(m.unit)) return leftover.push(m);
    if (m.unit && cu && convert(1, m.unit, cu) === null) {
      // chỉ trùng MỘT chữ của nhãn ("điện trở ngoài 4 Ω" chạm chữ "điện" của "Suất điện động"): chưa phải nói nhãn, xét theo đơn vị
      if (bestScore <= 1) return leftover.push(m);
      warnings.push(`${shortLabel(c)}: đơn vị ${m.unit} không khớp ${c.unit}, bỏ qua.`);
      return;
    }
    assigned.set(c.key, m);
  });

  // 2) theo đơn vị: nhóm theo họ đơn vị, lấy các số nói sau cùng cho các thanh trượt còn trống
  const byFam = new Map<string, Mention[]>();
  const byUnit = new Set<Mention>(); // gán chỉ nhờ đơn vị, không nghe nhãn
  for (const m of leftover) {
    const fam = m.unit ? unitFamily(m.unit) : null;
    if (fam) byFam.set(fam, [...(byFam.get(fam) ?? []), m]);
  }
  for (const [fam, list] of byFam) {
    const free = ctls.filter((c) => !assigned.has(c.key) && canonSliderUnit(c.unit) && unitFamily(canonSliderUnit(c.unit)!) === fam);
    if (!free.length) continue;
    const take = list.slice(-free.length);
    if (list.length > free.length) warnings.push(`Nghe thấy ${list.length} số cùng loại, chỉ lấy ${free.length} số nói sau cùng.`);
    for (const m of take) {
      // "điện trở NGOÀI 4 Ω": không rơi vào thanh "Điện trở TRONG"
      const c = free.find((x) => !assigned.has(x.key) && !vetoed.get(m)?.has(x.key)) ?? free.find((x) => !assigned.has(x.key));
      if (!c) continue;
      assigned.set(c.key, m);
      byUnit.add(m);
    }
  }

  // 3) đổi đơn vị, kiểm thang, làm tròn
  const params: Record<string, number> = {};
  const heard: string[] = [];
  for (const c of ctls) {
    const m = assigned.get(c.key);
    if (!m) continue;
    const cu = canonSliderUnit(c.unit);
    let v = m.value;
    if (m.unit && cu) {
      const cv = convert(m.value, m.unit, cu);
      if (cv === null) continue;
      v = cv;
    }
    // ghi số ĐÃ đổi về đơn vị thanh trượt (số được áp), không ghép số nói với đơn vị của thanh trượt ("500 nm" ≠ "500 m")
    const label = `${shortLabel(c)} = ${f(v)}${c.unit ? ' ' + c.unit : ''}`.trim();
    if (v < c.min - 1e-9 || v > c.max + 1e-9) {
      // không nghe nhãn mà số lại ngoài thang: thường là chuyện ngoài lề ("tầm 3 giờ chiều mình nghỉ"), bỏ qua im lặng
      if (byUnit.has(m)) continue;
      warnings.push(`${label} nằm ngoài thang ${f(c.min)}–${f(c.max)}${c.unit ? ' ' + c.unit : ''} của mô hình nên chưa áp.`);
      continue;
    }
    const snapped = Math.round((v - c.min) / c.step) * c.step + c.min;
    if (Math.abs(snapped - v) > 1e-9) warnings.push(`${label} làm tròn thành ${f(Number(snapped.toFixed(6)))}${c.unit ? ' ' + c.unit : ''} theo bước thanh trượt.`);
    params[c.key] = v;
    heard.push(label);
  }
  if (!heard.length && !warnings.length) return null;
  return {templateId: id, params, heard, warnings, complete: ctls.every((c) => c.key in params)};
}

