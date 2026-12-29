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
import type {SimulationBlueprint} from '@socratic/types';
import {keywordAt, PRESETS} from '../presets';
import {fold, metreFraction, parseNumberAt, tokenize, toStep} from './viNumber';
import {canonSliderUnit, convert, matchUnitAt, unitFamily} from './units';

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

const NUMBER_WORD = /^(?:không|một|mốt|hai|ba|bốn|tư|năm|lăm|sáu|bảy|bẩy|tám|chín|mười|mươi|trăm|nghìn|ngàn|từ)$/iu; // "từ trường" cần giữ nguyên để tra tên
const normalize = (s: string) =>
  s
    .replace(/hội tụ/giu, 'hội tuj') // không phải số "tư"
    .replace(/một (?=chiều)/giu, 'motq ')
    .replace(/[µμ]C/g, ' uc ')
    .replace(/[µμ]m/g, ' micro met ')
    .replace(/[µμ]F/g, ' uf ')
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

/** tên mô hình nói trong lời (từ khóa của preset, đã bỏ dấu) */
export function detectPreset(text: string): string | null {
  const t = fold(text);
  let best: string | null = null;
  let at = Infinity;
  for (const [id, spec] of Object.entries(PRESETS)) {
    const i = keywordAt(spec, t);
    if (i >= 0 && i < at) {
      at = i;
      best = id;
    }
  }
  return best;
}

interface Mention {
  value: number;
  unit: string | null; // mã chuẩn
  at: number;
  end: number;
}

function mentionsOf(tokens: string[], families: Set<string>): Mention[] {
  const out: Mention[] = [];
  let i = 0;
  while (i < tokens.length) {
    const num = parseNumberAt(tokens, i);
    if (!num) {
      i++;
      continue;
    }
    let value = num.value;
    if (i > 0 && (tokens[i - 1] === 'am' || tokens[i - 1] === 'tru')) value = -value; // "âm 10", "trừ 10"
    let end = num.end;
    let u = matchUnitAt(tokens, end);
    // "lâu năm phút" khi mô hình không có thời gian: số của chuyện khác
    if (u && !families.has(unitFamily(u.canon) ?? '') && /^(?:giay|phut|gio)$/.test(tokens[end])) {
      i = end + u.len;
      continue;
    }
    if (u && !families.has(unitFamily(u.canon) ?? '')) u = null; // đơn vị mô hình này không có thanh trượt nào dùng: coi là chữ thường ("bậc hai a")
    if (u) end += u.len;
    if (u && tokens[end] === 'ruoi') {
      value += 0.5;
      end++;
    } else if (u && u.canon === 'm') {
      const fr = metreFraction(tokens, end, (j) => !!matchUnitAt(tokens, j));
      if (fr) {
        value += fr.add;
        end = fr.end;
      }
    }
    out.push({value, unit: u ? u.canon : null, at: i, end});
    i = Math.max(end, i + 1);
  }
  return out;
}

const f = (n: number) => String(Number(n.toPrecision(6))).replace('.', ',');
const f3 = (n: number) => String(Number(n.toPrecision(3))).replace('.', ',');

/** mọi họ đơn vị nhận ra được (để thấy cả số mà mô hình không có thanh trượt) */
const ALL_FAMILIES = new Set(['length', 'mass', 'time', 'speed', 'accel', 'force', 'springk', 'freq', 'volt', 'amp', 'ohm', 'angle', 'kelvin', 'charge', 'mT', 'tesla', 'MeV', 'kcal', 'percent', 'density']);
const FAMILY_NAME: Record<string, string> = {length: 'độ dài', mass: 'khối lượng', time: 'thời gian', speed: 'vận tốc', accel: 'gia tốc', force: 'lực', springk: 'độ cứng lò xo', freq: 'tần số', volt: 'hiệu điện thế', amp: 'cường độ dòng điện', ohm: 'điện trở', angle: 'góc', kelvin: 'nhiệt độ', charge: 'điện tích', mT: 'cảm ứng từ', tesla: 'cảm ứng từ', percent: 'phần trăm', density: 'khối lượng riêng'};
const SI: Record<string, string> = {length: 'm', mass: 'kg', time: 's', speed: 'mps', freq: 'Hz', springk: 'npm'};
const GRAV = 9.8;
const SHOW_UNIT: Record<string, string> = {npm: 'N/m', mps: 'm/s', kmh: 'km/h', mps2: 'm/s²', deg: '°', ohm: 'Ω', um: 'µm', uC: 'µC', kgm3: 'kg/m³', pct: '%', min: 'phút', hour: 'giờ', day: 'ngày'};

/**
 * Số có đơn vị mà mô hình không có thanh trượt cùng loại: dùng công thức vật lí để điền thanh trượt còn trống (chu kì / tần số),
 * số không dùng được thì báo (trước đây bị bỏ lặng lẽ: "con lắc lò xo 200 g, k = 50 N/m" giữ nguyên T = 2 s mặc định).
 */
function deriveFromOthers(transcript: string, tokens: string[], ctls: Control[], assigned: Map<string, Mention>, families: Set<string>) {
  const set: {key: string; mention: Mention}[] = [];
  const notes = new Map<string, string>();
  const warnings: string[] = [];
  // chỉ số đọc ra chữ số ("200 g"): từ số đơn lẻ dễ trùng chữ thường ("tự do" = "tư độ" → 4°)
  const foreign = mentionsOf(tokens, ALL_FAMILIES).filter((m) => m.unit && /\d/.test(tokens[m.at]) && !families.has(unitFamily(m.unit) ?? '') && unitFamily(m.unit));
  if (!foreign.length) return {set, notes, warnings};
  const folded = fold(transcript);
  const si = (fam: string): number | null => {
    const m = [...foreign].reverse().find((x) => unitFamily(x.unit!) === fam);
    return m ? convert(m.value, m.unit!, SI[fam]) : null;
  };
  const used = new Set<string>();
  const slot = (re: RegExp, unit: string) => ctls.find((c) => !assigned.has(c.key) && canonSliderUnit(c.unit) === unit && re.test(fold(c.label)));
  const put = (c: Control, valueInSliderUnit: number, why: string, fams: string[]) => {
    set.push({key: c.key, mention: {value: valueInSliderUnit, unit: canonSliderUnit(c.unit), at: -1, end: -1}});
    notes.set(c.key, why);
    fams.forEach((x) => used.add(x));
  };
  // chu kì còn trống
  const Tc = slot(/chu ki|\bt\b/, 's');
  if (Tc) {
    const m = si('mass');
    const k = si('springk');
    const fq = si('freq');
    const l = si('length');
    const v = si('speed');
    const r = ctls.find((c) => canonSliderUnit(c.unit) && unitFamily(canonSliderUnit(c.unit)!) === 'length' && assigned.has(c.key) && /ban kinh|\br\b/.test(fold(c.label)));
    const rVal = r ? convert(assigned.get(r.key)!.value, assigned.get(r.key)!.unit ?? canonSliderUnit(r.unit)!, 'm') : null;
    if (m && k && m > 0 && k > 0) put(Tc, 2 * Math.PI * Math.sqrt(m / k), `từ m = ${f3(m)} kg, k = ${f3(k)} N/m: T = 2π√(m/k)`, ['mass', 'springk']);
    else if (fq && fq > 0) put(Tc, 1 / fq, `từ f = ${f3(fq)} Hz: T = 1/f`, ['freq']);
    else if (l && l > 0 && /con lac don|day treo|chieu dai day/.test(folded) && !families.has('length')) put(Tc, 2 * Math.PI * Math.sqrt(l / GRAV), `từ l = ${f3(l)} m: T = 2π√(l/g)`, ['length']);
    else if (v && v > 0 && rVal && rVal > 0) put(Tc, (2 * Math.PI * rVal) / v, `từ r = ${f3(rVal)} m, v = ${f3(v)} m/s: T = 2πr/v`, ['speed']);
  }
  // tần số còn trống, nói chu kì
  const Fc = slot(/tan so|\bf\b/, 'Hz');
  if (Fc) {
    const T = si('time');
    if (T && T > 0) put(Fc, 1 / T, `từ T = ${f3(T)} s: f = 1/T`, ['time']);
  }
  const ignored = foreign.filter((m) => !used.has(unitFamily(m.unit!)!));
  const fams = [...new Set(ignored.map((m) => unitFamily(m.unit!)!))];
  if (fams.length) warnings.push(`Mô hình này không có ${fams.map((x) => FAMILY_NAME[x] ?? x).join(', ')}: bỏ qua ${ignored.map((m) => `${f(m.value)} ${SHOW_UNIT[m.unit!] ?? m.unit}`).join(', ')}.`);
  return {set, notes, warnings};
}
const shortLabel = (c: Control) => c.label.replace(/\([^)]*\)/g, '').trim().replace(/\s+/g, ' ');

/**
 * Mô hình mở bằng câu chữ (con lắc đơn, ném xiên, thấu kính…): điền số trong câu vào thông số của nó.
 * Trước đây câu "con lắc đơn dài 1,2 m, góc lệch 10 độ" mở đúng mô hình nhưng chạy với số mặc định.
 */
export function fillFromText(bp: SimulationBlueprint, text: string): SimulationBlueprint {
  const ctls = (bp.parameters ?? []) as Control[];
  // công thức (phân số, căn, số mũ) không phải số liệu; hệ số phản ứng có bộ đọc riêng
  if (!ctls.length || bp.engine === 'MATH' || bp.templateId === 'CHEM_BALANCE_SCALE' || /\\(?:frac|sqrt)|√|[a-zA-Z]\s*[²³^]|\d\s*\/\s*[a-zA-Z]|\/\s*[a-zA-Z]\s*[=+]/.test(text)) return bp;
  const plain = text.replace(/\\text\{([^}]*)\}/g, ' $1 ').replace(/\^\{?\\circ\}?/g, '°').replace(/[_\\{}]/g, ' ');
  const r = interpretControls(plain, ctls, bp.templateId);
  if (!r) return bp;
  const parameters = bp.parameters.map((p) => (p.key in r.params ? {...p, defaultValue: r.params[p.key]} : p));
  return {...bp, parameters, meta: {...bp.meta, said: r.heard, saidWarnings: r.warnings}};
}

export function interpretGeneric(transcript: string, id: string): GenericResult | null {
  return interpretControls(transcript, controlsOf(id), id);
}

export function interpretControls(transcript: string, ctls: Control[], id: string): GenericResult | null {
  if (!ctls.length) return null;
  const raws = ctls.map(labelWords);
  const keys = new Set(raws.map((w) => w.keyTok));
  for (const w of raws)
    w.seq.forEach((t, i) => {
      if (/^[a-z]{1,3}$/.test(t) && /^\d+$/.test(w.seq[i + 1] ?? '')) keys.add(t + w.seq[i + 1]);
    });
  const words = raws.map((w) => ({...w, seq: mergeKeys(w.seq, keys)}));
  // "nước muối" (mười), "con tụ" (tư): khác dấu thì không phải số
  const own = new Set(ctls.flatMap((c) => tokenize(normalize(c.label))));
  const said = transcript.normalize('NFC').replace(/\p{L}+/gu, (w) => (fold(w) !== w.toLowerCase() && !NUMBER_WORD.test(w) && parseNumberAt([fold(w)], 0) && !own.has(fold(w)) ? `${fold(w)}q` : w));
  const tokens = mergeKeys(tokenize(normalize(said)), keys);
  // "năm" (5) trong "Ngày trong năm", "sâu" (6) trong "cắm sâu": một từ số đơn lẻ, không đơn vị, trùng chữ của nhãn thì là chữ của nhãn, không phải số
  const labelVocab = new Set(words.flatMap((w) => w.seq)); // gồm cả từ nối như "sau": "cắm sâu" không phải số 6
  const families = new Set(ctls.map((c) => unitFamily(canonSliderUnit(c.unit) ?? '') ?? '').filter(Boolean));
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
  const isotope = (m: Mention) => !m.unit && /^(?:c|u|cacbon|carbon|urani|uranium|iot|iodine|coban|cobalt|radi|radium|poloni|polonium|heli|helium)$/.test(tokens[m.at - 1] ?? ''); // "carbon 14" là tên đồng vị
  const ms = mentionsOf(tokens, families).filter((m) => !isLabelDigit(m) && !(isotope(m) && !keys.has(tokens[m.at - 1])) && (m.unit || m.end - m.at !== 1 || /\d/.test(tokens[m.at]) || !labelVocab.has(tokens[m.at])));
  if (!ms.length) return null;

  const assigned = new Map<string, Mention>(); // khóa thanh trượt → lời nhắc
  const leftover: Mention[] = [];
  const warnings: string[] = [];

  // 1) theo nhãn
  ms.forEach((m, i) => {
    const prevEnd = i ? ms[i - 1].end : 0;
    let win = tokens.slice(Math.max(prevEnd, m.at - 6), m.at);
    if (win[win.length - 1] === 'am' || win[win.length - 1] === 'tru') win = win.slice(0, -1); // dấu âm đứng giữa ký hiệu và số: "C âm 2"
    let best = -1;
    let bestScore = 0;
    ctls.forEach((c, k) => {
      const w = words[k];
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
      warnings.push(`${shortLabel(c)}: đơn vị ${m.unit} không khớp ${c.unit}, bỏ qua.`);
      return;
    }
    assigned.set(c.key, m);
  });

  // 2) theo đơn vị: nhóm theo họ đơn vị, lấy các số nói sau cùng cho các thanh trượt còn trống
  const byFam = new Map<string, Mention[]>();
  for (const m of leftover) {
    const fam = m.unit ? unitFamily(m.unit) : null;
    if (fam) byFam.set(fam, [...(byFam.get(fam) ?? []), m]);
  }
  for (const [fam, list] of byFam) {
    const free = ctls.filter((c) => !assigned.has(c.key) && canonSliderUnit(c.unit) && unitFamily(canonSliderUnit(c.unit)!) === fam);
    if (!free.length) continue;
    const take = list.slice(-free.length);
    if (list.length > free.length) warnings.push(`Nghe thấy ${list.length} số cùng loại, chỉ lấy ${free.length} số nói sau cùng.`);
    take.forEach((m, k) => assigned.set(free[k].key, m));
  }

  // 2b) đại lượng mô hình KHÔNG có thanh trượt (khối lượng, độ cứng, tần số…) không được bỏ lặng lẽ: suy ra thanh trượt còn trống
  //     bằng công thức vật lí (T = 2π√(m/k), T = 2π√(l/g), T = 1/f, T = 2πr/v), còn lại thì báo rõ là mô hình không dùng
  const derived = deriveFromOthers(transcript, tokens, ctls, assigned, families);
  for (const d of derived.set) assigned.set(d.key, d.mention);
  warnings.push(...derived.warnings);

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
    const why = derived.notes.get(c.key);
    const label = `${shortLabel(c)} = ${f(Number(v.toFixed(6)))}${m.unit ? ' ' + (c.unit ?? '') : c.unit ? ' ' + c.unit : ''}${why ? ` (${why})` : ''}`.trim();
    if (v < c.min - 1e-9 || v > c.max + 1e-9) {
      warnings.push(`${label} nằm ngoài thang ${f(c.min)}–${f(c.max)}${c.unit ? ' ' + c.unit : ''} của mô hình nên chưa áp.`);
      continue;
    }
    const snapped = toStep(v, c.step, c.min);
    if (Math.abs(snapped - v) > 1e-9) warnings.push(`${label} làm tròn thành ${f(Number(snapped.toFixed(6)))}${c.unit ? ' ' + c.unit : ''} theo bước thanh trượt.`);
    params[c.key] = v;
    heard.push(label);
  }
  if (!heard.length && !warnings.length) return null;
  return {templateId: id, params, heard, warnings, complete: ctls.every((c) => c.key in params)};
}

