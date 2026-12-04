/**
 * Giáo án soạn ở trang quản lý → trang bảng dựng sẵn: mỗi phần của giáo án thành một trang (dài quá thì nối trang "tiếp"),
 * gồm tên phần, mục tiêu, công thức (KaTeX), đề bài, câu hỏi nhanh. Giáo viên ghép bảng là có nội dung để dạy, không phải chép lại.
 * Mọi thứ là đối tượng chữ/công thức chuẩn của bảng (`Stroke.typeset`) nên kéo, sửa, tẩy, lưu như nội dung viết tay.
 * Đáp án và ghi chú riêng không có ở đây: máy chủ đã bỏ trước khi gửi cho bảng.
 */
import {problemStrokes} from './boardProblem';
import type {BoardPrep, PrepPlanItem} from './boardSession';
import type {Stroke} from './lassoGeometry';
import {MAX_PAGES} from './lessonLibrary';

type PlanBody = NonNullable<BoardPrep['plan']>['body'];
type Section = PlanBody['sections'][number];

const LEFT = 60;
const WIDTH = 1080;
/** chừa thanh lật trang / thu phóng ở mép trên */
const TOP = 84;
/** đáy vùng chiếu 1200×675 trừ thanh công cụ; quá mức này thì sang trang nối */
const BOTTOM = 610;
const INK = '#18181B';
const SOFT = '#57534E';
const HEAD = '#1D4ED8';
const LETTERS = 'ABCDEF';

let seq = 0;
const uid = (prefix: string) => `${prefix}-plan-${Date.now().toString(36)}-${(seq++).toString(36)}`;
const escapeTex = (t: string) => t.replace(/\\/g, '\\textbackslash{}').replace(/([{}%#&_$^~])/g, (m) => (m === '^' || m === '~' ? `\\${m}{}` : `\\${m}`));

/** Một khối đặt tại (x, y); `h` là chiều cao ước lượng để xếp khối kế tiếp. */
interface Block {
  stroke: Stroke;
  h: number;
}

/**
 * Chữ thường: id `text-plan-…` để bảng vẽ bằng chữ thường (không qua KaTeX, giữ nguyên dấu câu tiếng Việt) và tự xuống dòng
 * trong bề rộng `w`. `PLAN_TEXT` là tiền tố mà SmartboardCanvas nhận ra.
 */
export const PLAN_TEXT = 'text-plan-';
function textBlock(text: string, x: number, y: number, size: number, color: string, w = WIDTH - (x - LEFT)): Block {
  const natural = text.length * size * 0.55;
  const lines = natural > w * 1.05 ? Math.ceil(natural / w) + 1 : 1;
  const h = lines * size * 1.35;
  return {
    stroke: {id: uid('text'), points: [{x, y}], color, width: 0, typeset: {latex: `\\text{${escapeTex(text)}}`, text, size, w, h}},
    h,
  };
}

function formulaBlock(latex: string, x: number, y: number, size: number): Block {
  // phân số, căn, tổng… cao hơn một dòng chữ
  const tall = /\\(d?frac|sqrt|sum|int|prod|binom|begin)/.test(latex);
  const h = size * (tall ? 2.3 : 1.5);
  return {stroke: {id: uid('tex'), points: [{x, y}], color: INK, width: 0, typeset: {latex, text: latex, size, w: Math.max(size, Math.min(WIDTH, latex.length * size * 0.5)), h}}, h};
}

/** Các khối của một mục giáo án, xếp dọc từ `y`. `n` = số thứ tự bài tập trong giáo án. Mô phỏng không thành chữ trên bảng (mở bằng nút). */
export function itemBlocks(item: PrepPlanItem, y: number, n = 0): Block[] {
  const out: Block[] = [];
  const push = (b: Block) => {
    out.push(b);
    y += b.h;
  };
  if (item.type === 'formula') {
    push(formulaBlock(item.latex, LEFT + 40, y, 34));
    if (item.caption) push(textBlock(item.caption, LEFT + 40, y, 20, SOFT));
  } else if (item.type === 'problem') {
    if (item.text.includes('$')) {
      // đề có công thức trong $…$: dựng từng dòng bằng KaTeX như "Bài tương tự", không để lộ dấu $
      const {strokes} = problemStrokes(item.text, n ? `$\\textbf{Bài ${n}.}$` : '', LEFT, y, 24, WIDTH);
      for (const st of strokes) push({stroke: st, h: 24 * 2.4});
    } else push(textBlock(`${n ? `Bài ${n}. ` : ''}${item.text}`, LEFT, y, 24, INK));
    if (item.latex) push(formulaBlock(item.latex, LEFT + 40, y + 6, 30));
  } else if (item.type === 'poll') {
    // câu hỏi / phương án có công thức $…$ (vd "Nếu tăng $h$ lên 4 lần thì $L$…"): dựng bằng KaTeX như đề bài, không lộ dấu $
    const tex = (text: string, label: string, x: number, size: number) => {
      if (!text.includes('$')) return push(textBlock(`${label} ${text}`, x, y, size, INK));
      const {strokes, bottom} = problemStrokes(text, `$\\text{${label}}$`, x, y, size, WIDTH - (x - LEFT));
      const each = (bottom - y) / strokes.length;
      for (const st of strokes) push({stroke: st, h: each});
    };
    tex(item.question, 'Câu hỏi:', LEFT, 24);
    item.options.forEach((o, i) => tex(o, `${LETTERS[i] ?? i + 1}.`, LEFT + 40, 22));
  }
  return out;
}

const height = (blocks: Block[]) => blocks.reduce((s, b) => s + b.h, 0);

/** Khoảng trống để giáo viên viết lời giải / ghi chú ngay dưới mục. */
const GAP: Record<PrepPlanItem['type'], number> = {formula: 18, problem: 70, poll: 24, sim: 0};

function sectionPages(sec: Section, index: number, counter: {problem: number}): Stroke[][] {
  const pages: Stroke[][] = [];
  let page: Stroke[] = [];
  let y = TOP;
  const head = (suffix = '') => {
    const minutes = sec.minutes ? ` · ${sec.minutes} phút` : '';
    const b = textBlock(`${index + 1}. ${sec.title}${suffix}${suffix ? '' : minutes}`, LEFT, y, 36, HEAD);
    page.push(b.stroke);
    y += b.h + 10;
  };
  head();
  if (sec.objective) {
    const b = textBlock(`Mục tiêu: ${sec.objective}`, LEFT, y, 21, SOFT);
    page.push(b.stroke);
    y += b.h + 16;
  }
  for (const item of sec.items) {
    if (item.type === 'sim') continue;
    if (item.type === 'problem') counter.problem += 1;
    const need = height(itemBlocks(item, 0, counter.problem));
    if (y + need > BOTTOM && page.length > 1) {
      pages.push(page);
      page = [];
      y = TOP;
      head(' (tiếp)');
    }
    const blocks = itemBlocks(item, y, item.type === 'problem' ? counter.problem : 0);
    page.push(...blocks.map((b) => b.stroke));
    y += height(blocks) + GAP[item.type];
  }
  pages.push(page);
  return pages;
}

/** Cả giáo án thành các trang bảng (trang đầu của mỗi phần mang tên phần). Luôn trả ít nhất một trang. */
export function planToPages(plan: PlanBody): Stroke[][] {
  const counter = {problem: 0};
  const pages = plan.sections.flatMap((s, i) => sectionPages(s, i, counter)).slice(0, MAX_PAGES);
  return pages.length ? pages : [[]];
}

/** Đưa một mục lên trang đang mở: đặt ngay dưới nội dung thấp nhất hiện có (`bottom`, đơn vị bảng). */
export function itemStrokes(item: PrepPlanItem, bottom: number): Stroke[] {
  return itemBlocks(item, Math.max(TOP, bottom + 24)).map((b) => b.stroke);
}

/** Đáy của nội dung trên một trang (để đặt mục mới bên dưới). */
export function contentBottom(strokes: Stroke[]): number {
  let max = 0;
  for (const s of strokes) {
    for (const p of s.points) max = Math.max(max, p.y + (s.typeset?.h ?? 0));
  }
  return max;
}

export const pageHasContent = (pages: Stroke[][]) => pages.some((p) => p.length > 0);

/**
 * Trang bảng đang mang đầu mục của từng phần giáo án (tìm theo dòng tên phần "N. Tên phần", không tính trang "(tiếp)"),
 * `null` nếu phần đó chưa có trên bảng. Tìm theo nội dung nên vẫn đúng khi giáo viên chèn/xóa trang khác.
 */
export function planSectionPages(pages: Stroke[][], plan: PlanBody): (number | null)[] {
  return plan.sections.map((sec, i) => {
    const head = `${i + 1}. ${sec.title}`;
    const at = pages.findIndex((p) =>
      p.some((s) => s.id.startsWith(PLAN_TEXT) && !!s.typeset?.text && s.typeset.text.startsWith(head) && !s.typeset.text.startsWith(`${head} (tiếp)`)),
    );
    return at < 0 ? null : at;
  });
}

/** Phần giáo án đang dạy = phần có trang đầu gần nhất phía trước (hoặc đúng) trang đang mở. */
export function currentSection(starts: (number | null)[], pageIdx: number): number {
  let best = -1;
  starts.forEach((p, i) => {
    if (p !== null && p <= pageIdx && (best < 0 || p >= (starts[best] as number))) best = i;
  });
  return best;
}
