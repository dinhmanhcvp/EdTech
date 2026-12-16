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
import {parseNumberAt} from './viNumber';
import {nameHits, phraseAt, words} from './speechNames';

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
/** "lùi xuống bàn dưới", "lùi ra sau": đi lại trong lớp, không phải lệnh bước */
const NOT_STEP_AFTER = new Set(['xuong', 'ra', 'vao', 'sauu', 'ghe', 'ban']);
const NEXT = [['buoc', 'tiep', 'theo'], ['buoc', 'tiep'], ['buoc', 'sauu'], ['buoc', 'ke', 'tiep'], ['tiep', 'theo'], ['sang', 'buoc'], ['qua', 'buoc'], ['tiep', 'di']];
// không có "phát" (phát triển, phát sinh) và "dừng" đơn lẻ (= "dùng" khi bỏ dấu)
const PLAY = [['tu', 'chay'], ['chay', 'tu', 'dong'], ['cho', 'chay'], ['phat', 'tu', 'dong'], ['chay']];
const STOP = [['tam', 'dung'], ['dung', 'lai'], ['dung', 'chay'], ['ngung', 'chay'], ['ngung']];
const FIRST = [['buoc', 'dau', 'tien'], ['buoc', 'dau'], ['ve', 'dau'], ['tu', 'dau'], ['lam', 'lai', 'tu', 'dau']];
const LAST = [['buoc', 'cuoi', 'cung'], ['buoc', 'cuoi']];

const MOVE_VERB = new Set(['lui lai', 'lui', 'quay lai', 'tro lai', 'sang buoc', 'qua buoc']);

const at = phraseAt;

/** lệnh theo tên bước (speechNames.ts) */
const titleHits = (t: string[], steps: {title: string}[]): Cmd[] =>
  nameHits(t, steps.map((s) => [s.title])).map((h) => ({at: h.at, end: h.end, kind: 'abs', v: h.idx, say: steps[h.idx].title, score: h.score}));

/** "bước 3", "bước thứ 3", "bước số 3", "bước thứ số 3": vị trí của con số */
const numAfter = (t: string[], k: number) => {
  while ((t[k] === 'thu' || t[k] === 'so') && k < t.length) k++;
  return k;
};

/** "lùi (lại) 2 bước", "tiến (thêm/lên) hai bước (nữa)", "đi tiếp 2 bước": ±N bước (`n`: số từ đã dùng) */
const moveBy = (t: string[], i: number): {n: number; v: number} | null => {
  const sign = t[i] === 'lui' ? -1 : t[i] === 'tien' || (t[i] === 'di' && t[i + 1] === 'tiep') ? 1 : 0;
  if (!sign) return null;
  let k = i + 1;
  while (['lai', 'them', 'len', 'tiep', 've'].includes(t[k]) && k < i + 3) k++;
  const num = parseNumberAt(t, k);
  // số lớn hơn số bước: vẫn đi (bên nhận chặn ở bước đầu/cuối)
  if (!num || t[num.end] !== 'buoc' || !Number.isInteger(num.value) || num.value < 1 || num.value > 99) return null;
  return {n: num.end + 1 + (t[num.end + 1] === 'nua' ? 1 : 0) - i, v: sign * num.value};
};

export function interpretSteps(transcript: string, id: string): StepsResult | null {
  const steps = stepsOf(id);
  if (!steps) return null;
  const last = steps.length - 1;
  const t = words(transcript);
  const cmds: Cmd[] = [];
  const warnings: string[] = [];
  for (let i = 0; i < t.length; ) {
    let n: number;
    const mv = moveBy(t, i);
    if (mv) {
      n = mv.n;
      cmds.push({at: i, kind: 'rel', v: mv.v, say: mv.v < 0 ? `lùi ${-mv.v} bước` : `tiến ${mv.v} bước`});
    } else if ((n = at(t, i, FIRST))) cmds.push({at: i, kind: 'abs', v: 0, say: 'bước 1'});
    else if ((n = at(t, i, LAST))) cmds.push({at: i, kind: 'abs', v: last, say: `bước ${last + 1}`});
    else if (t[i] === 'buoc' && parseNumberAt(t, numAfter(t, i + 1))) {
      const num = parseNumberAt(t, numAfter(t, i + 1))!;
      n = num.end - i;
      if (Number.isInteger(num.value) && num.value >= 1 && num.value <= steps.length) cmds.push({at: i, kind: 'abs', v: num.value - 1, say: `bước ${num.value}`});
      else warnings.push(`Mô hình chỉ có ${steps.length} bước, không có bước ${String(num.value).replace('.', ',')}.`);
    } else if ((t[i] === 'sang' || t[i] === 'qua' || t[i] === 'toi' || t[i] === 'den') && t[i + 1] === 'buoc' && parseNumberAt(t, numAfter(t, i + 2))) {
      n = 1; // "sang bước 3": để "bước 3" đọc ở vòng sau
    } else if ((n = at(t, i, PREV))) {
      if (!NOT_STEP_AFTER.has(t[i + n] ?? '')) cmds.push({at: i, kind: 'rel', v: -1, say: 'lùi một bước'});
    } else if ((n = at(t, i, NEXT))) cmds.push({at: i, kind: 'rel', v: 1, say: 'bước tiếp'});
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
