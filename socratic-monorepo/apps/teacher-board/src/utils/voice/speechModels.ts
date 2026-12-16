/**
 * Câu nói → mô hình + tham số. THUẦN HÀM của toàn bộ chữ đang có: cùng chữ vào luôn cùng kết quả ra (không giữ trạng thái giữa các lần gọi),
 * nên chữ tạm (interim) đổi liên tục hay chữ chốt (final) ghi đè đều không để lại dấu vết cũ.
 *
 * Quy tắc gán vai (đòn bẩy): d₁/m₁ là bên TRÁI, d₂/m₂ bên PHẢI.
 *  - từ chỉ bên đứng ngay trước đại lượng ("bên trái", "vật thứ hai", "vật B"…) quyết định vai;
 *  - còn lại gán theo thứ tự nói, vào ô còn trống của đúng loại (độ dài / khối lượng);
 *  - nhiều hơn 2 số cùng loại → lấy 2 số nói SAU CÙNG (đề mới thay đề cũ trong cùng một lần bật mic);
 *  - số vượt thang hoặc không chia hết bước thanh trượt KHÔNG bị cắt lặng lẽ: có cảnh báo, số vượt thang không được áp.
 */
import {PRESETS} from '../presets';
import {fold, scanQuantities, type Dim, type Quantity} from './viNumber';
import {controlsOf, detectPresetMatch, interpretGeneric, isOwnLabel} from './speechGeneric';
import {interpretSteps, stepsOf} from './speechSteps';
import {anatomyOf, interpretAnatomy, interpretTable, ownsPhrase, tableOf} from './speechPick';
import {MARKED} from './speechNames';

/** bộ hiểu lệnh của mô hình không có thanh trượt mà nghe lệnh được; null nếu không phải */
export function commandInterpreter(id: string): ((t: string, id: string) => SpeechResult | null) | null {
  if (stepsOf(id)) return interpretSteps;
  if (anatomyOf(id)) return interpretAnatomy;
  if (tableOf(id)) return interpretTable;
  return null;
}
const ownsName = (id: string, match: string) =>
  (stepsOf(id) ?? []).some((st) => fold(st.title).includes(match.trim())) || ownsPhrase(id, match);

export interface SpeechResult {
  templateId: string;
  /** khóa thanh trượt → giá trị đã đổi về đơn vị của mô hình */
  params: Record<string, number>;
  /** các số đã hiểu, để hiện cho người nói kiểm: "m₁ = 10 kg" */
  heard: string[];
  /** điều thầy cô cần biết: số bị bỏ, vượt thang, làm tròn */
  warnings: string[];
  /** đã đủ mọi tham số của mô hình */
  complete: boolean;
}

interface Slot {
  key: string;
  dim: Dim;
  /** vai: 1 = trái, 2 = phải */
  side: 1 | 2;
  sym: string;
  unit: string;
}

interface SpeechModel {
  id: string;
  /** chữ đã bỏ dấu có nhắc tên mô hình không */
  detect: (folded: string) => boolean;
  slots: Slot[];
}

const LEVER: SpeechModel = {
  id: 'PHYS_MOMENT_LEVER',
  detect: (f) => /don bay|don bai|moment luc|canh tay don|dieu kien can bang cua vat (?:co )?truc quay/.test(f),
  slots: [
    {key: 'd1', dim: 'length', side: 1, sym: 'd₁', unit: 'm'},
    {key: 'd2', dim: 'length', side: 2, sym: 'd₂', unit: 'm'},
    {key: 'm1', dim: 'mass', side: 1, sym: 'm₁', unit: 'kg'},
    {key: 'm2', dim: 'mass', side: 2, sym: 'm₂', unit: 'kg'},
  ],
};

export const SPEECH_MODELS: SpeechModel[] = [LEVER];

/** từ chỉ bên trong khoảng ngắn ngay trước đại lượng (không vượt qua đại lượng đứng trước): 1 = trái, 2 = phải */
function sideOf(tokens: string[], from: number, to: number): 1 | 2 | null {
  const w = tokens.slice(Math.max(from, to - 6), to);
  let side: 1 | 2 | null = null;
  w.forEach((t, i) => {
    const prev = w[i - 1] ?? '';
    if (t === 'trai' || (t === 'dau' && w[i + 1] === 'tien') || (t === 'nhat' && prev === 'thu') || (t === 'a' && /^(?:vat|ben|dau)$/.test(prev))) side = 1;
    else if (t === 'phai' || (t === 'hai' && prev === 'thu') || (t === 'b' && /^(?:vat|ben|dau)$/.test(prev))) side = 2;
  });
  return side;
}

/** chữ mở một mệnh đề mới: đại lượng đứng sau chúng không thừa hưởng bên của đại lượng trước */
const CLAUSE_BREAK = new Set(['va', 'con', 'roi', 'ben', 'dau', 'thu', 'trai', 'phai']); // không có 'vat': "bên phải 80 cm vật 50 kg" vẫn cùng một bên

const f = (n: number) => String(Number(n.toPrecision(6))).replace('.', ',');

function sliderSpec(templateId: string, key: string): {min: number; max: number; step: number} | null {
  const sl = (PRESETS[templateId]?.data as {sliders?: {key: string; min: number; max: number; step: number}[]} | undefined)?.sliders?.find((s) => s.key === key);
  return sl ? {min: sl.min, max: sl.max, step: sl.step} : null;
}

/** câu hỏi / yêu cầu tính: khi chỉ dựa vào mô hình đang mở (không nghe tên mô hình) thì để đường Hỏi đáp xử lý, không nuốt thành tham số */
/** có biểu thức hàm số cụ thể ("y = x² − 4x + 3", "f(x)", "x bình", "2x"): thuộc đường vẽ đồ thị, không phải mô hình mẫu có thanh trượt */
const FUNCTION_EXPR = /\by\s*(?:=|bang\b)|\bf\s*\(\s*x|x\s*(?:²|\^|binh\b|mu\b)|\d\s*x\b/;
const QUESTION_BASE = /\?|bao nhieu|tai sao|vi sao|la gi|nhu the nao|giai thich|chung minh|(?:phai|dung) khong\s*$|(?:phai|dung) khong (?:cac em|em|nhi|nao)/;
/** "5 cm hay 6 cm nhỉ": chữ "nhỉ" chỉ nhận được khi có dấu (bỏ dấu trùng "nhĩ" của tâm nhĩ) */
const ASK_TAIL = /(?<![\p{L}])nhỉ(?![\p{L}])/u;
/** "tính"/"tìm" khi chữ KHÔNG dấu: không phân biệt được với "tĩnh", "tinh", "tim", "tím" nên dùng luật cũ */
const ASK_FOLDED = /(?<!ve |hoat |thuoc |dac |ban |co |bien )tinh(?! chat| the| dien| nang| toan| tien| huong| cam)|tim /;
/** chữ CÓ dấu (máy nhận giọng trả về có dấu): chỉ "tính" (không phải "tĩnh mạch", "thủy tinh", "tinh tinh") và "tìm" (không phải "tim", "tím") */
const ASK_RAW =
  /(?<![\p{L}])(?<!(?:hoạt|thuộc|đặc|bản|cơ|biến|giới|cá|độc|dẻo|đàn|quán|tuyến|lưỡng|khả|trung|thuần|chủ|ác|cảm|dương|nhạy|kiềm|từ) )tính(?![\p{L}])(?! (?:chất|thể|điện|năng|toán|tiền|hướng|cảm|khử|oxi|dẫn|trạng|cách|từ|kiềm))|(?<![\p{L}])tìm(?![\p{L}])/iu;
/** câu hỏi / yêu cầu tính: để đường Hỏi đáp xử lý */
const isQuestion = (raw: string, folded: string): boolean => {
  if (QUESTION_BASE.test(folded)) return true;
  const r = raw.normalize('NFC').toLowerCase();
  if (ASK_TAIL.test(r)) return true;
  return MARKED.test(r) ? ASK_RAW.test(r) : ASK_FOLDED.test(folded);
};
/** câu chỉ "hỏi" vì chữ "tìm" ("các em tìm cho cô natri"): với mô hình chọn mục (bộ phận, ô) đó là lệnh chọn, không phải câu hỏi */
const onlyFind = (raw: string, folded: string): boolean => {
  const r = raw.normalize('NFC').toLowerCase();
  if (QUESTION_BASE.test(folded) || ASK_TAIL.test(r)) return false;
  const marked = MARKED.test(r);
  const noFind = marked ? r.replace(/(?<![\p{L}])tìm(?![\p{L}])/gu, ' ') : folded.replace(/\btim\b/g, ' ');
  return !(marked ? ASK_RAW.test(noFind) : ASK_FOLDED.test(noFind + ' '));
};
const PICKED = ['part', 'cell'];

/**
 * `assumeId`: mô hình đang mở trên bảng. Chưa nghe tên mô hình mà trên bảng đang mở đúng mô hình đó thì vẫn hiểu các số mới
 * ("vật bên phải 20 kg" sau khi bật mic lại) — nhưng phải hiểu được ít nhất một số và câu không phải câu hỏi.
 */
export function interpretSpeech(transcript: string, assumeId?: string): SpeechResult | null {
  const folded = fold(transcript);
  let model = SPEECH_MODELS.find((m) => m.detect(folded));
  const detectedByName = !!model;
  if (!model && assumeId && !isQuestion(transcript, folded)) model = SPEECH_MODELS.find((m) => m.id === assumeId);
  if (!model) {
    // mô hình khác: suy ra từ nhãn + đơn vị của thanh trượt (speechGeneric.ts); câu hỏi thì để đường Hỏi đáp
    const asking = isQuestion(transcript, folded);
    if ((asking && !onlyFind(transcript, folded)) || FUNCTION_EXPR.test(folded.replace(/²/g, '^'))) return null;
    const hit = detectPresetMatch(transcript);
    // mô hình nghe LỆNH (chuỗi bước, giải phẫu, bảng tra): nói tên mô hình hoặc đang mở
    const openCmd = assumeId ? commandInterpreter(assumeId) : null;
    // chữ trùng tên mô hình khác nhưng là tên một mục (bước, bộ phận, ô) của mô hình đang mở: là tên mục, không đổi mô hình
    const ownStep = !!hit && !!openCmd && hit.id !== assumeId && ownsName(assumeId!, hit.match);
    const cmdId = hit && !ownStep && commandInterpreter(hit.id) ? hit.id : (!hit || ownStep) && openCmd ? assumeId! : null;
    if (cmdId) {
      const r = commandInterpreter(cmdId)!(transcript, cmdId);
      // "tìm …": chỉ nhận khi đúng là chọn một mục
      if (asking) return r && PICKED.some((k) => k in r.params) ? r : null;
      return r ?? (hit && !ownStep ? {templateId: cmdId, params: {}, heard: [], warnings: [], complete: false} : null);
    }
    if (asking) return null;
    const openHasSliders = !!assumeId && controlsOf(assumeId).length > 0;
    // tên mô hình khác trùng nhãn thanh trượt của mô hình đang mở: đó là nhãn, không phải lệnh đổi mô hình
    const named = hit && !ownStep && !(openHasSliders && hit.id !== assumeId && isOwnLabel(assumeId!, hit.match)) ? hit.id : null;
    const id = named ?? (openHasSliders ? assumeId! : null);
    if (!id) return null;
    // vừa nói tên mô hình có thanh trượt, chưa có số: mở ngay để thầy cô thấy mô hình xuất hiện trước khi đọc số
    const g = interpretGeneric(transcript, id);
    if (g && (Object.keys(g.params).length || g.warnings.length || !named)) return g;
    if (!named || !controlsOf(named).length) return g;
    // nói tên mô hình kèm số mà không số nào khớp thanh trượt ("khối lượng 200 gam, độ cứng 50 N/m" với con lắc chỉ có A, T): nói rõ chỉnh được gì
    const hint = /\d/.test(transcript) ? [`Mô hình này chỉnh được: ${controlsOf(named).map((c) => c.label + (c.unit ? ` (${c.unit})` : '')).join(', ')}.`] : [];
    return {templateId: named, params: {}, heard: [], warnings: hint, complete: false};
  }

  const {tokens, quantities} = scanQuantities(transcript);
  const warnings: string[] = [];
  const params: Record<string, number> = {};
  const heard: string[] = [];

  // bên của từng đại lượng: từ chỉ bên ngay trước nó, hoặc thừa hưởng từ đại lượng liền trước cùng mệnh đề ("bên phải vật 50 kg cách 80 cm")
  const sideFor = new Map<Quantity, 1 | 2 | null>();
  quantities.forEach((q, i) => {
    const prev = quantities[i - 1];
    let side = sideOf(tokens, prev ? prev.end : 0, q.at);
    if (!side && prev) {
      const gap = tokens.slice(prev.end, q.at);
      if (gap.length <= 4 && !gap.some((t) => CLAUSE_BREAK.has(t))) side = sideFor.get(prev) ?? null;
    }
    sideFor.set(q, side);
  });

  const byDim = new Map<Dim, Quantity[]>();
  for (const q of quantities) byDim.set(q.dim, [...(byDim.get(q.dim) ?? []), q]);

  for (const dim of ['length', 'mass'] as Dim[]) {
    const all = byDim.get(dim) ?? [];
    const slots = model.slots.filter((s) => s.dim === dim);
    const qs = all.slice(-slots.length); // đề mới thay đề cũ: chỉ giữ các số nói sau cùng
    if (all.length > slots.length) warnings.push(`Nghe thấy ${all.length} số ${dim === 'length' ? 'độ dài' : 'khối lượng'}, chỉ lấy ${slots.length} số nói sau cùng.`);

    const taken = new Map<Slot, Quantity>();
    const free: Quantity[] = [];
    // "mỗi bên 5 kg", "hai bên đều cách điểm tựa 40 cm": một số cho cả hai bên ("hai vật lần lượt là 10 kg …" thì không)
    const both = (q: Quantity) => {
      const w = ` ${tokens.slice(Math.max(0, q.at - 6), q.at).join(' ')} `;
      return / moi (?:ben|vat) /.test(w) || (/ (?:hai|ca hai) (?:ben|vat) /.test(w) && / deu /.test(w));
    };
    if (qs.length === 1 && slots.length > 1 && both(qs[0])) for (const s of slots) taken.set(s, qs[0]);
    else for (const q of qs) {
      const side = sideFor.get(q);
      const slot = side ? slots.find((s) => s.side === side && !taken.has(s)) : undefined;
      if (slot) taken.set(slot, q);
      else free.push(q);
    }
    for (const q of free) {
      const slot = slots.find((s) => !taken.has(s));
      if (slot) taken.set(slot, q);
    }

    for (const [slot, q] of taken) {
      const spec = sliderSpec(model.id, slot.key);
      const v = q.si;
      const label = `${slot.sym} = ${f(q.value)} ${q.unit}`;
      if (spec && (v < spec.min - 1e-9 || v > spec.max + 1e-9)) {
        warnings.push(`${label} nằm ngoài thang ${f(spec.min)}–${f(spec.max)} ${slot.unit} của mô hình nên chưa áp.`);
        continue;
      }
      if (spec) {
        const snapped = Math.round((v - spec.min) / spec.step) * spec.step + spec.min;
        if (Math.abs(snapped - v) > 1e-9) warnings.push(`${label} làm tròn thành ${f(Number(snapped.toFixed(6)))} ${slot.unit} theo bước thanh trượt.`);
      }
      params[slot.key] = v;
      heard.push(label);
    }
  }

  if (!detectedByName && !heard.length) return null; // chỉ dựa vào mô hình đang mở mà không hiểu được số nào: không phải lời đặt số
  heard.sort();
  return {templateId: model.id, params, heard, warnings, complete: model.slots.every((s) => s.key in params)};
}
