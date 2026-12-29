/** Đề Lí, Hóa, Sinh đọc bằng lời (hoặc gõ, khoanh) → mô hình đúng tình huống và đúng số liệu của đề. Thuần tính toán, không gọi mạng. */
import type {SimulationBlueprint} from '@socratic/types';
import {makeDrawnBlueprint} from '../drawn';
import type {Fig} from '../drawn/mech';
import {matchPresetId, PRESETS, makePresetBlueprint, isLabTemplate} from '../presets';
import {interpretGeneric} from '../voice/speechGeneric';
import {interpretSpeech} from '../voice/speechModels';
import {chemLife} from './chemLife';
import {electric} from './electric';
import {heatAtom} from './heatAtom';
import {mechanics} from './mechanics';
import {physMore} from './physMore';
import {parseProblem, symbolOf, type Num, type Problem} from './text';
import {propsBlueprint, propsOf} from './props';
import {solution} from './solution';
import type {Given} from './veil';

export interface Reading {
  bp: SimulationBlueprint;
  /** các số của đề đã đưa vào mô hình */
  used: Set<Num>;
  /** lời dặn thêm cho thầy cô ("hình là ví dụ, chưa phải X") */
  tell?: string;
  /** hình là một ví dụ khác với thứ đề hỏi: không có gì phải che */
  open?: boolean;
  /** độ chắc của tình huống: 2 = chỉ có thể là nó, 1 = mặc định của nhóm từ này */
  sure?: number;
}
export type Reader = (p: Problem) => Reading | null;
/** mô hình dựng từ số liệu có cấu trúc (cùng kho với hình vẽ tay); thêm `said` để người đọc kiểm lại */
export const drawn = (fig: Fig, used: Set<Num>, sure = 2): Reading => {
  const bp = makeDrawnBlueprint(fig);
  // hình này từ đề, không phải nét vẽ
  const said = (s?: string) => s?.replace(/ (?:em |thầy cô )?(?:vừa|đã) vẽ/g, '');
  return {bp: {...bp, recognizedLatex: said(bp.recognizedLatex)!, socraticQuestion: said(bp.socraticQuestion)} as SimulationBlueprint, used, sure};
};
/** bài có sẵn trong kho, đặt sẵn số của đề lên thanh trượt */
export function preset(id: string, params: Record<string, number | string | undefined>, used: Set<Num>, sure = 2): Reading | null {
  if (!PRESETS[id] || isLabTemplate(id)) return null;
  const set = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, number | string>;
  const bp = makePresetBlueprint(id);
  return {bp: {...bp, meta: {...bp.meta, set}}, used, sure};
}

/** tên mô hình có sẵn nằm ngay trong đề, số gán theo nhãn và đơn vị của thanh trượt */
const named: Reader = (p) => {
  const id = matchPresetId(p.raw);
  if (!id || id.startsWith('MATH_')) return null;
  const r = interpretGeneric(p.raw, id);
  const n = Object.keys(r?.params ?? {}).length;
  return preset(id, r?.params ?? {}, new Set(p.nums.filter((q) => q.fam).slice(0, n)), 0);
};

const READERS: Reader[] = [physMore, mechanics, electric, heatAtom, solution, chemLife, named];
export interface ProblemModel {
  bp: SimulationBlueprint;
  /** "2 kg · 30° · 0,2" */
  heard: string[];
  /** số có đơn vị trong đề mà mô hình không dùng tới */
  left: string[];
  /** 2 = chỉ có thể là mô hình này, 1 = cách hiểu hợp lí nhất, 0 = chỉ trùng tên bài */
  sure: number;
  /** mở đầu đúng lối một đề ("một vật…", "cho mạch…"), không phải gọi tên mô hình */
  lead?: boolean;
  /** có câu hỏi ("tính…", "hỏi…"): chắc chắn là đề, không phải lời gọi một mô hình có sẵn */
  asks?: boolean;
}
/** đề Toán: phần dựng hình, đồ thị, hỏi đáp lo */
const MATHS = /giai (?:bat |he )?phuong trinh|phuong trinh (?:bac|luong giac|duong|mat phang|tiep tuyen)|ham so|nguyen ham|tich phan|xuc xac|hinh chop|hinh lang tru|chung minh rang/;
/** báo lại đã đọc được gì để thầy cô soát, và số nào của đề mô hình không dùng */
export const tellRead = (heard: string[], left: string[]) => `Đã dựng theo đề${heard.length ? `: ${heard.join(' · ')}` : ''}.${left.length ? ` Mô hình không dùng: ${left.join(' · ')}.` : ''}`;
export function readProblem(text: string, live = false): ProblemModel | null {
  const p = parseProblem(text, live);
  if (p.t.split(' ').length < (live ? 2 : 4) || MATHS.test(p.t)) return null;
  const all = READERS.map((f) => f(p)).filter((r): r is Reading => !!r);
  if (!all.length) return null;
  const score = (r: Reading) => 10 * (r.sure ?? 1) + r.used.size;
  const best = all.reduce((a, b) => (score(b) > score(a) ? b : a));
  // hình tự vẽ tính với g = 10; đề cho 9,8 thì nói ra thay vì báo là đã dùng
  const g = best.bp.meta?.drawn && p.nums.find((n) => n.fam === 'accel' && n.sym === 'g' && n.si !== 10 && !(n.si === 9.8 && (best.bp.meta!.drawn as Fig).kind === 'fall') && !Object.values((best.bp.meta!.drawn as Fig).num ?? {}).includes(n.si));
  if (g) best.used.delete(g);
  const heard = p.nums.filter((n) => best.used.has(n)).map((n) => [symbolOf(p.raw, n), n.text].filter(Boolean).join(' = '));
  const left = p.nums.filter((n) => n.fam && n.fam !== 'clock' && n !== g && !best.used.has(n)).map((n) => n.text);
  const given = givenOf(p);
  return {bp: {...best.bp, meta: {...best.bp.meta, ...(best.open ? {} : {given}), fromProblem: true, said: heard, told: tellRead(heard, left) + (g ? ' Mô hình lấy g = 10 m/s².' : '') + (best.tell ? ` ${best.tell}` : '')}}, heard, left, sure: best.sure ?? 1};
}

const ASKS = /\?|(?<!\p{L})(?:tính(?! (?:chất|từ|cảm|dẫn))|hỏi|tìm|xác định|bao nhiêu|viết|nêu|giải thích|cho biết|vẽ (?:đồ thị|ảnh|sơ đồ|giản đồ|lưới|công thức|hình))(?!\p{L})/u;
/** có câu hỏi; đề gõ không dấu cũng nhận ra */
export const asksIn = (s: string) => ASKS.test(s) || (!/[à-ỹđ]/u.test(s) && /(?:^|[^a-z])(?:tinh|hoi|tim|xac dinh|bao nhieu|giai thich|cho biet)(?![a-z])/.test(s));
/** mọi số đề cho: mô hình chỉ được hiện những số này, số tính ra thì che (`veil.ts`) */
export const givenOf = (p: Problem): Given[] => p.nums.flatMap((n): Given[] => [[n.fam, n.si], ['=', n.value], ...(n.fam === 'percent' ? [['', n.si / 100] as Given] : [])]);
/** cả một đề (từ hai số liệu, hoặc tình huống dài), không phải tên mô hình kèm một số ("ném xiên v0 = 22 m/s") hay câu hỏi ngắn */
export function problemModel(text: string): ProblemModel | null {
  const r = readProblem(text);
  if (!r || !r.sure || !(r.heard.length > 1 || text.trim().split(/\s+/).length >= 8)) return null;
  const {t} = parseProblem(text);
  // tên bài thực hành, tên công thức dài: mở đúng bài đó, không phải đề
  if (r.heard.length < 2 && /^(?:bai )?(?:thi nghiem|thuc hanh|cong thuc)/.test(t)) return null;
  if (asksIn(text.toLowerCase())) return {...r, asks: true};
  // không hỏi gì: lời gọi mô hình có sẵn ("ném xiên v0 = 20 m/s, góc 30 độ") vẫn mở mô hình đó nếu nó nghe đủ số
  if (!r.heard.length && /→|->|\^/.test(text)) return null;
  const old = interpretSpeech(text);
  // tình huống kể đủ bằng lời (phép lai, chuỗi thức ăn), không có số nào để so
  // không số, không câu hỏi ("các em nhớ lại, con lắc đơn phụ thuộc vào đâu"): lời giảng, không phải đề
  // đã kể tên từ ba sinh vật của một chuỗi thức ăn: vẽ đúng các loài đó
  if (((r.bp.meta?.drawn as Fig | undefined)?.names as string[] ?? []).length > 2 && r.sure > 1) return r;
  if (!r.heard.length) return r.sure > 1 && /[.;] ?\p{L}/u.test(text) ? r : null;
  return old && Object.keys(old.params).length >= r.heard.length ? null : r;
}

/** lời ra lệnh, hỏi han: không phải đang đọc đề */
const TALK = /^(?:(?:bây giờ|nào|các em|cô|thầy|hãy|em|chúng ta|ta|giờ|xem|rồi|và) )*(?:vẽ|dựng|dừng|mở|mô phỏng|chiếu lên|trực quan|xóa|xoá|tăng|giảm|đóng|chạy|phương trình|đồ thị|hàm số)(?!\p{L})|^cho (?:cô|thầy|em|tôi|mình|lớp|các)(?!\p{L})|(?:các em|cả lớp|lớp mình)(?!\p{L})[^.]*(?:quan sát|nhìn|chú ý|trật tự)|^[^.,?]*(?:là gì|thế nào|tại sao|vì sao|phụ thuộc)/u;
/** câu mở đầu của một đề: vật được giới thiệu ("một…", "cho…", "đặt…"), hoặc cảnh ("trong…", "từ độ cao…") */
const INTRO = '^(?:(?:bay gio|nao|cac em|de bai|bai toan|cau|bai|vi du|nghe|doc|de|chep|co|nhe|\\d+)[ ,:.]+)*';
const LEAD = new RegExp(`${INTRO}(?:mot|hai|ba|bon|cho|nguoi ta|trong|tren|tai|tu|dat|treo|tha|nem|keo|day|mac|dun|nung|nhung|chieu|hoa tan|dot|ngam|nho|dan|o|khi|biet|vat|xe|o to|vien|qua|hon|khoi|lai|bo|me|quan the|\\d+)(?![a-z])`);
/** mở đầu bằng tên vật, tên hiện tượng: chỉ hiện hình khi không mô hình có sẵn nào nhận */
const THING = new RegExp(`${INTRO}(?:mach|nguon|con lac|tia|tu dien|may|rong roc|dung|nguyen tu|phan|dien|trung hoa|benh|chat|dia|tong hop|pin|ong|cuon|thau kinh|guong|than|hoa|ca|la|te bao|sung|tau|thanh|bong|den|cap|dung dich)(?![a-z])`);
/**
 * Đề đang đọc dở: nghe tới vật, dụng cụ nào thì hiện ngay vật ấy. Đủ để biết tình huống thì mở mô hình (số chưa nghe để dấu hỏi),
 * chưa đủ thì bày từng vật lên bàn. Lời dặn, lời hỏi, tên mô hình thì trả null.
 */
export function liveProblem(text: string): ProblemModel | null {
  const p = parseProblem(text, true);
  const lead = LEAD.test(p.t);
  if (MATHS.test(p.t) || TALK.test(p.s) || !(lead || THING.test(p.t))) return null;
  const r = p.t.split(' ').length > 3 ? readProblem(text, true) : null;
  if (r && (r.sure > 1 || (r.sure && /CIRCUIT|WEB|CHAIN|CROSS/.test(r.bp.templateId)))) return {...r, lead};
  const props = propsOf(p);
  if (!props.length) return null;
  const heard = props.flatMap((q) => [q.name, ...q.nums]);
  const bp = propsBlueprint(props);
  return {bp: {...bp, meta: {...bp.meta, said: heard, told: `Đề đã nhắc tới: ${heard.join(' · ')}.`}}, heard, left: [], sure: 0, lead};
}
