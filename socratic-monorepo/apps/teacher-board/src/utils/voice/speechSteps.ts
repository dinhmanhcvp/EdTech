/**
 * Nói điều khiển mô hình CHUỖI BƯỚC (họ PROCESS_STEPS: quy trình sản xuất, cơ chế phản ứng, nguyên phân…):
 *  - tuyệt đối: "bước 3", "bước thứ ba", "bước đầu tiên", "về đầu", "bước cuối";
 *  - theo tên bước: "oxi hóa SO2" → bước có tiêu đề "Oxi hóa SO₂ thành SO₃";
 *  - tương đối: "bước tiếp (theo)", "tiếp theo", "sang bước sau" (+1); "bước trước", "lùi lại", "quay lại" (−1);
 *  - tự chạy: "tự chạy", "chạy", "phát" / "dừng", "tạm dừng".
 * Thuần hàm của toàn bộ chữ (như speechModels): lệnh đọc theo thứ tự nói, kết quả là trạng thái CUỐI:
 *   `step` = bước tuyệt đối nói sau cùng (chỉ số từ 0, không có thì vắng), `stepRel` = tổng lệnh tương đối nói SAU lệnh tuyệt đối đó,
 *   `play` = 1/0 theo lệnh chạy/dừng sau cùng. Bên nhận (ProcessSteps) tính bước = (step ?? bước lúc bắt đầu nghe) + stepRel.
 */
import {PRESETS} from '../presets';
import {fold, parseNumberAt} from './viNumber';

export interface StepsResult {
  templateId: string;
  params: Record<string, number>;
  heard: string[];
  warnings: string[];
  complete: boolean;
}

/** các bước của mô hình chuỗi bước; null nếu không phải họ này */
export function stepsOf(id: string): {title: string}[] | null {
  const p = PRESETS[id];
  return p?.family === 'PROCESS_STEPS' ? (p.data as {steps: {title: string}[]}).steps : null;
}

const SUB: Record<string, string> = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '⁺': '', '⁻': ''};
/** chữ → dãy từ: bỏ dấu, tách chữ và số dính nhau ("SO₂" → "so 2", "so2" → "so 2") */
// "sau" (không dấu: phía sau) khác "sáu" (số 6) — phải tách TRƯỚC khi bỏ dấu, kẻo "bước sau" thành "bước 6"
const words = (s: string): string[] =>
  fold(s.replace(/[₀-₉⁺⁻]/g, (c) => SUB[c] ?? '').replace(/(^|[^\p{L}])sau(?=$|[^\p{L}])/giu, '$1 sauu '))
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/[^a-z0-9,\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^,+|,+$/g, ''))
    .filter(Boolean);

/** từ quá chung, không đủ để nhận ra một bước */
const WEAK = new Set(['va', 'cua', 'la', 'cac', 'mot', 'thanh', 'bang', 'tu', 'voi', 'cho', 'trong', 'o', 'tao', 'buoc', 'de', 'khi', 'hai']);

interface Cmd {
  at: number;
  /** hết lệnh (chỉ số từ) */
  end?: number;
  /** độ khớp tên bước: đoạn chồng nhau thì giữ tên khớp tốt nhất */
  score?: number;
  kind: 'abs' | 'rel' | 'play';
  v: number;
  say: string;
}

const PREV = [['buoc', 'truoc'], ['lui', 'lai'], ['lui'], ['quay', 'lai'], ['tro', 'lai']];
const NEXT = [['buoc', 'tiep', 'theo'], ['buoc', 'tiep'], ['buoc', 'sauu'], ['buoc', 'ke', 'tiep'], ['tiep', 'theo'], ['sang', 'buoc'], ['qua', 'buoc'], ['tiep', 'di']];
// không có "phát" (phát triển, phát sinh) và "dừng" đơn lẻ (= "dùng" khi bỏ dấu)
const PLAY = [['tu', 'chay'], ['chay', 'tu', 'dong'], ['cho', 'chay'], ['phat', 'tu', 'dong'], ['chay']];
const STOP = [['tam', 'dung'], ['dung', 'lai'], ['dung', 'chay'], ['ngung', 'chay'], ['ngung']];
const FIRST = [['buoc', 'dau', 'tien'], ['buoc', 'dau'], ['ve', 'dau'], ['tu', 'dau'], ['lam', 'lai', 'tu', 'dau']];
const LAST = [['buoc', 'cuoi', 'cung'], ['buoc', 'cuoi']];

const MOVE_VERB = new Set(['lui lai', 'lui', 'quay lai', 'tro lai', 'sang buoc', 'qua buoc']);

const at = (t: string[], i: number, list: string[][]): number => {
  for (const p of list) if (p.every((w, k) => t[i + k] === w)) return p.length;
  return 0;
};

/** lệnh theo tên bước: đoạn liền dài nhất trùng tiêu đề, đủ mạnh (≥ 2 từ có nghĩa và ≥ nửa tiêu đề, hoặc cả tiêu đề) */
function titleHits(t: string[], steps: {title: string}[]): Cmd[] {
  const out: Cmd[] = [];
  steps.forEach((s, idx) => {
    const tt = words(s.title);
    const strong = tt.filter((w) => !WEAK.has(w)).length;
    if (!strong) return;
    let bestLen = 0;
    let bestAt = -1;
    for (let i = 0; i < t.length; i++)
      for (let j = 0; j < tt.length; j++) {
        let k = 0;
        while (t[i + k] !== undefined && t[i + k] === tt[j + k]) k++;
        if (k > bestLen) {
          bestLen = k;
          bestAt = i;
        }
      }
    if (bestAt < 0) return;
    const run = t.slice(bestAt, bestAt + bestLen);
    const runStrong = run.filter((w) => !WEAK.has(w) && !/^\d+$/.test(w)).length;
    if (bestLen === tt.length ? runStrong >= 1 : runStrong >= 2 && bestLen * 2 >= tt.length)
      out.push({at: bestAt, end: bestAt + bestLen, kind: 'abs', v: idx, say: s.title, score: (bestLen / tt.length) * 10 + bestLen});
  });
  // "Trứng" và "Ấu trùng (sâu)" cùng khớp chữ "trung": đoạn chồng nhau thì chỉ giữ tiêu đề khớp trọn vẹn / dài hơn
  return out.filter((a) => !out.some((b) => b !== a && b.at < a.end! && a.at < b.end! && (b.score! > a.score! || (b.score === a.score && b.v < a.v))));
}

export function interpretSteps(transcript: string, id: string): StepsResult | null {
  const steps = stepsOf(id);
  if (!steps) return null;
  const last = steps.length - 1;
  const t = words(transcript);
  const cmds: Cmd[] = [];
  const warnings: string[] = [];
  for (let i = 0; i < t.length; ) {
    let n: number;
    if ((n = at(t, i, FIRST))) cmds.push({at: i, kind: 'abs', v: 0, say: 'bước 1'});
    else if ((n = at(t, i, LAST))) cmds.push({at: i, kind: 'abs', v: last, say: `bước ${last + 1}`});
    else if (t[i] === 'buoc' && (parseNumberAt(t, i + 1) || (t[i + 1] === 'thu' && parseNumberAt(t, i + 2)))) {
      const k = t[i + 1] === 'thu' ? i + 2 : i + 1;
      const num = parseNumberAt(t, k)!;
      n = num.end - i;
      if (Number.isInteger(num.value) && num.value >= 1 && num.value <= steps.length) cmds.push({at: i, kind: 'abs', v: num.value - 1, say: `bước ${num.value}`});
      else warnings.push(`Mô hình chỉ có ${steps.length} bước, không có bước ${String(num.value).replace('.', ',')}.`);
    } else if ((t[i] === 'sang' || t[i] === 'qua' || t[i] === 'toi' || t[i] === 'den') && t[i + 1] === 'buoc' && (parseNumberAt(t, i + 2) || t[i + 2] === 'thu')) {
      n = 1; // "sang bước 3": để "bước 3" đọc ở vòng sau
    } else if ((n = at(t, i, PREV))) cmds.push({at: i, kind: 'rel', v: -1, say: 'lùi một bước'});
    else if ((n = at(t, i, NEXT))) cmds.push({at: i, kind: 'rel', v: 1, say: 'bước tiếp'});
    else if ((n = at(t, i, STOP))) cmds.push({at: i, kind: 'play', v: 0, say: 'dừng'});
    else if ((n = at(t, i, PLAY))) cmds.push({at: i, kind: 'play', v: 1, say: 'tự chạy'});
    // "quay lại bước trước", "sang bước tiếp theo" là MỘT lệnh: động từ dời bước + cụm chỉ bước nói liền nhau gộp làm một
    // (còn "tiếp theo, tiếp theo" là hai lệnh)
    const c = cmds[cmds.length - 1];
    const p = cmds[cmds.length - 2];
    if (n && c?.at === i && c.kind === 'rel' && p?.kind === 'rel' && p.v === c.v && p.end === i && MOVE_VERB.has(t.slice(p.at, i).join(' '))) cmds.pop();
    if (n && c?.at === i) c.end = i + n;
    i += n || 1;
  }
  // tên bước chỉ tính khi không chồng lên một lệnh khác
  for (const h of titleHits(t, steps)) if (!cmds.some((c) => c.at === h.at)) cmds.push(h);
  cmds.sort((a, b) => a.at - b.at);
  if (!cmds.length && !warnings.length) return null;

  const params: Record<string, number> = {};
  let rel = 0;
  let abs: Cmd | null = null;
  let play: Cmd | null = null;
  for (const c of cmds) {
    if (c.kind === 'abs') {
      abs = c;
      rel = 0;
    } else if (c.kind === 'rel') rel += c.v;
    else play = c;
  }
  if (abs) params.step = abs.v;
  if (abs || rel) params.stepRel = rel;
  if (play) params.play = play.v;
  const heard: string[] = [];
  if (abs) heard.push(abs.say.startsWith('bước') ? abs.say : `bước ${abs.v + 1}: ${abs.say}`);
  if (rel) heard.push(rel > 0 ? `tiến ${rel} bước` : `lùi ${-rel} bước`);
  if (play) heard.push(play.say);
  return {templateId: id, params, heard, warnings, complete: false};
}
