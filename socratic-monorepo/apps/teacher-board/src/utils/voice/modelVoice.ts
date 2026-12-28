/**
 * ĐIỀU KHIỂN MÔ HÌNH ĐANG MỞ BẰNG LỜI NÓI, không cần AI: "tăng góc nghiêng lên 30 độ", "giảm bớt khối lượng", "chọn thấu kính phân kì",
 * "bật vectơ lực", "làm nổi thiết diện lớn nhất", "chạy", "dừng", "đặt lại", "mô tả hình", "đọc số đo", "đọc câu hỏi", "gợi ý".
 * Đọc nhãn điều khiển của chính mô hình nên mô hình nào cũng dùng được, không có danh sách riêng từng bài. Câu hỏi thì trả null để đi đường Hỏi đáp AI.
 */
import {controlText, readoutsText, type LiveControl, type LivePart, type LiveState, type ModelAct} from '../liveModel';
import {storyOf} from '../story';
import {detectPreset, interpretControls, labelWords, type Control} from './speechGeneric';
import {canonSliderUnit, convert, matchUnitAt} from './units';
import {fold, parseNumberAt, tokenize} from './viNumber';

export type StoryCmd = 'ask' | 'next' | 'hint' | 'show' | 'key';
export type VoiceOrder = {acts: ModelAct[]} | {say: string} | {story: StoryCmd};

const POLITE = /^(?:(?:bay gio|nao|hay|em|cac em|co|thay|giup|may|minh|ta|chung ta|xin|vui long|cho (?:co|thay|em|minh)(?: xem)?|roi|thi|sau do|tiep theo)[\s,]+)+/;
const ASKING = /\?|bao nhieu|tai sao|vi sao|la gi|the nao(?! nao)|(?<!\w)neu (?!nhu)|thi sao|giai thich|chung minh|co phai|dung khong/;
const NOISE = new Set('cai phan chiec con hinh mo phong thi nghiem len xuong di nao lai them bot cho mot chut it ti nua gium giup voi nhe a day kia nay cua va the hien gia tri muc do'.split(' '));
const digits = (s: string) => s.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
const content = (s: string) => fold(digits(s)).replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9']+/).filter((w) => w && !NOISE.has(w));

/** mức giống giữa lời nói và một nhãn: phần chữ của nhãn được nhắc tới, cộng thêm khi cả cụm nói liền */
function like(said: string[], label: string): number {
  const w = [...new Set(content(label))];
  if (!w.length || !said.length) return 0;
  const hit = w.filter((x) => said.includes(x)).length;
  // chữ đơn ("a", "b") chỉ tính khi nhãn chỉ có chữ đơn
  if (!w.some((x) => said.includes(x) && (x.length > 1 || w.length === 1))) return 0;
  const joined = said.join(' ');
  return Math.max(hit / w.length, hit / said.length >= 1 ? 0.75 : 0) + (joined.includes(w.join(' ')) ? 0.5 : 0) + hit * 0.01;
}
function best<T>(list: T[], score: (x: T) => number, floor = 0.5): T | null {
  const q = list.map((x) => [score(x), x] as const).filter(([s]) => s >= floor).sort((a, b) => b[0] - a[0]);
  return q.length && (q.length === 1 || q[0][0] > q[1][0] + 1e-9) ? q[0][1] : null; // hai nhãn giống ngang nhau: không đoán bừa
}
const asControl = (c: LiveControl): Control => ({key: c.key, label: c.label, unit: c.unit, min: c.min ?? -Infinity, max: c.max ?? Infinity, step: c.step || 0.01});

// ------------------------------------------------------------------ tên đỉnh đọc thành lời: "a bê xê phẩy đê phẩy" → ABC'D'
const LETTER: Record<string, string> = {be: 'B', bo: 'B', xe: 'C', ce: 'C', co: 'C', de: 'D', do: 'D', e: 'E', ep: 'F', ge: 'G', gie: 'G', go: 'G', hat: 'H', ho: 'H', i: 'I', ca: 'K', ka: 'K', lo: 'L', mo: 'M', em: 'M', no: 'N', en: 'N', o: 'O', pe: 'P', po: 'P', quy: 'Q', cu: 'Q', ro: 'R', et: 'S', so: 'S', te: 'T', to: 'T', u: 'U', ve: 'V', a: 'A'};
export function spokenVertices(s: string): string | null {
  const t = s.replace(/[₁’′]/g, "'").trim();
  const written = t.replace(/\s*(?:phẩy|phảy)/giu, "'").replace(/\s+/g, '');
  if (/^(?:[A-Z]'?)+$/.test(written)) return written;
  const out = fold(t).split(/\s+/).map((w): string | null => (w === 'phay' ? "'" : /^[a-z]'?$/.test(w) ? w.toUpperCase() : /^[a-z]{2,4}'?$/.test(w) && /^[A-Z]/.test(t) && t === t.toUpperCase() ? w.toUpperCase() : LETTER[w] ?? null));
  if (out.includes(null)) return null;
  const name = out.join('');
  return /^(?:[A-Z]'?)+$/.test(name) ? name : null;
}

function amount(tokens: string[], unit?: string): number | null {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 'mot' && /^(?:chut|it|ti|nua)$/.test(tokens[i + 1] ?? '')) continue; // "một chút" không phải số 1
    const n = parseNumberAt(tokens, i);
    if (!n) continue;
    const u = matchUnitAt(tokens, n.end);
    const to = canonSliderUnit(unit);
    return u && to ? convert(n.value, u.canon, to) ?? n.value : n.value;
  }
  return null;
}

const UP = /(?<!\w)(?:tang|nang|them|keo dai|phong to|mo rong|day len|cao len|lon len|manh len|nhanh len|dai ra|to len)(?!\w)/;
const DOWN = /(?<!\w)(?:giam|ha|bot|rut ngan|thu nho|ngan lai|nho lai|nho di|yeu di|cham lai|thap xuong)(?!\w)/;
const SET = /^(?:dat|de|chinh|doi|dieu chinh|cho|keo|dua|thay)(?!\w)/;

export function voiceOrder(text: string, st: LiveState | null, find: (name: string) => LivePart | null): VoiceOrder | null {
  const f = fold(text).replace(/[“”".!]/g, ' ').replace(/\s+/g, ' ').trim();
  // "R hai" là R₂ khi mô hình có đúng kí hiệu đó
  const signs = new Set((st?.controls ?? []).flatMap((c) => content(`${c.label} ${c.key}`)));
  const s = f.replace(POLITE, '').replace(/(?<!\w)([a-z]) (mot|hai|ba|bon|\d)(?!\w)/g, (m, a: string, n: string) => {
    const k = a + ({mot: '1', hai: '2', ba: '3', bon: '4'}[n] ?? n);
    return signs.has(k) ? k : m;
  });
  const bare = content(s.replace(/^(?:chay|bat dau|phat|tiep tuc|dung|tam dung|ngung|dat lai|lam lai|tu dau|ve ban dau|ve luc dau|tra ve)+/g, ''));
  const story = st?.stories.map(storyOf).find(Boolean) ?? null;

  if (story && /^(?:doc|dat|cho|hoi|ra)?\s*(?:mot )?cau hoi(?: goi mo)?(?: di| nao)?$/.test(s)) return {story: 'ask'};
  if (story && /^(?:doc |cho |sang )?cau (?:hoi )?(?:khac|tiep|tiep theo|ke tiep)$/.test(s)) return {story: 'next'};
  if (story && /^(?:cho |xin |doc )?(?:mot )?goi y(?: di| nua| nao)?$/.test(s)) return {story: 'hint'};
  if (story && /^(?:xem|chi|hien|minh hoa)(?: dap an| ket qua| cau tra loi)? tren (?:hinh|mo hinh)$/.test(s)) return {story: 'show'};
  if (story && /^(?:doc |xem |cho )?(?:y chinh|dap an|ket luan)$/.test(s)) return {story: 'key'};
  if (st && /^(?:doc|cho biet|bao)? ?(?:cac |lai )?(?:so do|so lieu|ket qua|gia tri)(?: hien tai| luc nay| tren hinh)?$/.test(s)) return {say: readoutsText(st) || 'Mô hình này chưa có số đo để đọc.'};
  if (st && /^(?:doc |hay )?(?:mo ta|ta|dien ta)(?: lai| hinh| mo hinh| hien tuong| thi nghiem| nay| tren bang| dang mo| di| cho (?:cac )?(?:em|ban|lop))*$/.test(s))
    return {say: [st.title, story?.see, st.tell && `Đang diễn ra: ${st.tell}`, st.why ?? story?.happen, `Lúc này: ${st.controls.map((c) => `${c.label} ${controlText(c)}`).join(', ')}`, readoutsText(st)].filter(Boolean).join('. ')};
  if (ASKING.test(f)) return null;

  if (/^(?:bo|tat|thoi|xoa)(?: phan)? ?(?:lam noi|danh dau|to mau|to sang|highlight)/.test(s)) return {acts: [{do: 'clear'}]};
  if (st?.canRun && /^(?:cho )?(?:mo hinh |thi nghiem )?(?:chay|bat dau|phat|tiep tuc)(?!\w)/.test(s) && !bare.length) return {acts: [{do: 'run', on: true}]};
  if (st?.canRun && /^(?:cho )?(?:mo hinh |thi nghiem )?(?:dung|tam dung|ngung)(?!\w)/.test(s) && !bare.length) return {acts: [{do: 'run', on: false}]};
  if (st && /^(?:dat lai|lam lai|tra ve|dua ve|ve)(?: mo hinh| tu dau| ban dau| luc dau| nhu cu| nhu ban dau| nhu luc dau)*$/.test(s) && s !== 've') return {acts: [{do: 'reset'}]};

  // ---- làm nổi một phần
  const mk = s.match(/^(?:lam noi(?: bat)?|to (?:dam|sang|mau|do)|chi (?:ra|vao|cho)|danh dau|highlight|nhan manh|cho (?:thay|xem))\s+(.+)$/);
  if (mk) {
    const raw = text.trim().split(/\s+/).slice(-mk[1].split(' ').length).join(' ').replace(/[.!]+$/, '');
    const noun = /^(?:(?:cho (?:cô|thầy|em) )?(?:điểm|đoạn(?: thẳng)?|cạnh|đường(?: thẳng| chéo)?|tam giác|tứ giác|mặt phẳng|mặt|thiết diện|góc)\s+)/iu;
    const angle = /^góc\s/iu.test(raw) ? 'góc ' : '';
    const name = spokenVertices(raw.replace(noun, ''));
    const got = name ? find(angle + name) : /lon nhat/.test(mk[1]) ? find(raw) : null;
    if (got) return {acts: [{do: 'mark', part: got.id}]};
    const said = content(mk[1]);
    const part = st && best(st.parts, (x) => like(said, x.label));
    return part ? {acts: [{do: 'mark', part: part.id}]} : null;
  }
  if (!st) return null;

  // ---- bật tắt
  const sw = s.match(/^(bat|hien|mo|tat|an|giau)\s+(.+)$/);
  if (sw) {
    const said = content(sw[2]);
    const c = best(st.controls.filter((q) => q.kind === 'toggle'), (q) => like(said, q.label));
    if (c) return {acts: [{do: 'set', key: c.key, value: /^(?:bat|hien|mo)$/.test(sw[1]) ? 1 : 0}]};
  }

  // ---- tăng, giảm, đặt số
  const nums = st.controls.filter((q) => q.kind === 'number');
  const [up, down] = [UP.test(s), DOWN.test(s)];
  if ((up || down || SET.test(s)) && nums.length) {
    const said = [...content(s.replace(UP, ' ').replace(DOWN, ' ').replace(SET, ' ')), ...tokenize(s)];
    const words = [...new Set(said)];
    let c = best(nums, (q) => like(words, q.label) || (words.includes(labelWords(asControl(q)).keyTok) ? 0.6 : 0));
    if (!c && nums.length === 1 && !content(s.replace(UP, ' ').replace(DOWN, ' ').replace(/\d.*$/, '')).length) c = nums[0];
    if (c) {
      const [lo, hi, v] = [c.min ?? 0, c.max ?? 1, Number(c.value)];
      const to = (value: number): VoiceOrder => ({acts: [{do: 'set', key: c!.key, value: Number(value.toFixed(6))}]});
      if (/toi da|het co|lon nhat|cao nhat/.test(s)) return to(hi);
      if (/toi thieu|nho nhat|thap nhat/.test(s)) return to(lo);
      if (/gap doi|len hai lan|len 2 lan/.test(s)) return to(v * 2);
      if (/gap ba|len ba lan|len 3 lan/.test(s)) return to(v * 3);
      if (/mot nua|con nua|di hai lan|xuong hai lan|di 2 lan/.test(s)) return to(v / 2);
      const abs = interpretControls(s === f.replace(POLITE, '') ? text : s, [asControl(c)], st.id)?.params[c.key];
      const exact = !(up || down) || /(?<!\w)(?:len|den|toi|bang|thanh|xuong|con)(?: den| toi| con)?\s+(?:am )?(?:\d|khong|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)/.test(s);
      if (exact && abs !== undefined) return to(abs);
      const n = amount(tokenize(s), c.unit);
      if (exact && n !== null) return to(n); // ngoài thang: để mô hình báo thang từ đâu tới đâu
      if (!(up || down)) return null;
      const d = n ?? Math.max(c.step ?? 0, (hi - lo) * (/mot chut|mot ti|mot it|nhe/.test(s) ? 0.05 : 0.15));
      return to(v + (down ? -d : d));
    }
  }

  // ---- chọn một trường hợp
  const pick = s.match(/^(?:chon|chuyen(?: sang)?|doi(?: sang| thanh)?|xem|sang|che do|dung|lay|mo)\s+(.+)$/);
  if (pick) {
    const said = content(pick[1].replace(/^(?:sang|thanh|truong hop|che do|loai)\s+/, ''));
    const opts = st.controls.filter((q) => q.kind === 'choice').flatMap((q) => (q.options ?? []).map(([k, l]) => ({key: q.key, k, l})));
    const o = best(opts, (x) => like(said, x.l), 0.6);
    if (o) return {acts: [{do: 'set', key: o.key, value: o.k}]};
  }
  return null;
}

/**
 * Lời đang nói có phải lệnh cho mô hình đang mở không (hỏi ngay trong lúc nghe). Đặt số tuyệt đối thì để đường cũ, nó chỉnh theo từng chữ đang nói;
 * gọi tên một mô hình khác ("mở con lắc đơn") cũng để đường cũ.
 */
export function isOrder(text: string, st: LiveState | null, find: (name: string) => LivePart | null): boolean {
  const o = voiceOrders(text, st, find);
  if (!o) return false;
  if (!('acts' in o)) return true;
  const s = fold(text);
  if (/(?<!\w)(?:mo|xem|hien|dung|ve|cho)(?!\w)/.test(s) && o.acts.some((a) => a.do === 'set') && detectPreset(text) && !UP.test(s) && !DOWN.test(s)) return false;
  return o.acts.some((a) => a.do !== 'set' || typeof a.value === 'string') || UP.test(s) || DOWN.test(s) || /(?<!\w)(?:bat|tat|an|hien)(?!\w)/.test(s);
}

/** Nhiều việc trong một câu: "chọn thấu kính phân kì rồi tăng tiêu cự"; thiếu một việc hiểu được thì coi như chưa hiểu cả câu. */
export function voiceOrders(text: string, st: LiveState | null, find: (name: string) => LivePart | null): VoiceOrder | null {
  const one = voiceOrder(text, st, find);
  const parts = text.split(/\s*(?:[,;]|(?<!\p{L})(?:rồi|sau đó|đồng thời|và)(?!\p{L}))\s*/iu).filter((x) => x.trim());
  if (parts.length < 2) return one;
  const each = parts.map((x) => voiceOrder(x, st, find));
  if (each.every((x): x is {acts: ModelAct[]} => !!x && 'acts' in x)) return {acts: each.flatMap((x) => x.acts)};
  return one;
}
