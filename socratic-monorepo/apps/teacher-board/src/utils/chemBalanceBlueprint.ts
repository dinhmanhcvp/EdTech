/**
 * Từ chữ có phương trình hóa học (gõ hoặc viết tay đã nhận dạng, một hoặc hai vế) → bản thiết kế "cân bằng phương trình":
 * mỗi chất của phương trình có MỘT thanh trượt hệ số riêng (cùng thứ tự, cùng tên với phần trực quan), nên hình và thanh điều chỉnh luôn nói về cùng các chất.
 * Có một vế: máy dự đoán sản phẩm (nếu có luật) và nói rõ đó là dự đoán + loại phản ứng.
 */
import {planEquation, parseEquation, parseFormula, normalizeEquation, type Atoms} from './chemEquation';
import {bareSubstance, completeReaction, normalizeStructural, parseQuery, type ReactionResult} from './chemReact/complete';
import {showName} from './chemReact/substances';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** "Al2(SO4)3" → "Al₂(SO₄)₃" */
export const prettyFormula = (f: string) => f.replace(/\d+/g, (m) => [...m].map((d) => SUB[Number(d)]).join(''));

export interface SpeciesMeta {
  formula: string;
  side: 'L' | 'R';
  atoms: Atoms;
}
/** một lượng chất đề cho, gắn với đúng chất của phản ứng (`utils/problem/chemText.ts`); chỉ giữ số đúng như đề viết */
export interface ChemAmount {
  formula: string;
  /** dạng chất lúc đong đo: rắn, khí, lỏng, dung dịch */
  form: 'solid' | 'gas' | 'liquid' | 'solution';
  /** không có = đề chỉ nói "dư" */
  fam?: 'mass' | 'volume' | 'mol' | 'conc' | 'percent';
  value?: number;
  unit?: string;
  /** chữ của đề: "5,6 g" */
  text: string;
  role: 'reactant' | 'product';
  /** đề tính thể tích khí theo đktc cũ (22,4 L/mol) */
  dktc?: boolean;
}
export interface EquationMeta {
  /** lượng chất đề cho (chỉ có khi mô hình dựng từ đề) */
  amounts?: ChemAmount[];
  species: SpeciesMeta[];
  /** sản phẩm do máy dự đoán */
  predicted: boolean;
  kind: string;
  note: string;
  /** hệ số đúng (theo thứ tự species); null = không cân bằng được / chưa dự đoán */
  solution: number[] | null;
  /** không xảy ra phản ứng */
  none: boolean;
  /** phản ứng hoàn chỉnh: điều kiện, hiện tượng, thí nghiệm mô phỏng, ΔH, phương án khác (bộ hoàn thành phương trình) */
  reaction?: ReactionResult;
  /** tên chỉ cả nhóm chất: bảng hỏi lại; `text` = câu đã thay tên bằng công thức được chọn */
  choose?: {word: string; options: {label: string; text: string}[]};
  /** cả câu chỉ là một chất: hiện thẻ chất và các phản ứng của nó để chọn */
  substance?: string;
}

export interface ChemEquationMatch {
  templateId: 'CHEM_BALANCE_SCALE';
  title: string;
  recognizedLatex: string;
  meta: EquationMeta;
  parameters: {key: string; label: string; unit: string; defaultValue: number; min: number; max: number; step: number}[];
  question: string;
}

const TOKEN = String.raw`\d*n?(?:[A-Z]|[\[(](?=[A-Z\[(]))[A-Za-z0-9()\[\]]*`;
const SIDE = String.raw`${TOKEN}(?:\s*\+\s*${TOKEN})*`;
const CANDIDATE = new RegExp(String.raw`(${SIDE})(?:\s*→\s*(${SIDE}))?`, 'g');

/** Tìm phương trình trong một câu ("Cân bằng Fe + O2 → Fe3O4", "Cho Zn + HCl"); null nếu không có. */
export function extractEquation(raw: string): string | null {
  // "=" viết giữa hai vế cũng là mũi tên (trừ <=>, >=)
  const t = normalizeEquation(raw).replace(/(?<![<>⇌])=(?!>)/g, '→');
  let best: string | null = null;
  for (const m of t.matchAll(CANDIDATE)) {
    const text = m[0].trim();
    const species = text.split(/\+|→/).length;
    if (species < 2 && !text.includes('→')) continue;
    if (!parseEquation(text)) continue;
    if (!best || text.length > best.length) best = text;
  }
  return best;
}

const latexOf = (sp: {formula: string; coef: number | null}[]) => sp.map((s) => `${s.coef && s.coef > 1 ? s.coef : ''}${s.formula.replace(/(\d+)/g, '_{$1}')}`).join(' + ');

/** Câu chữ thường (không có "+"/"→") chỉ được coi là phương trình khi có động từ phản ứng và không phải bài thực hành/chuẩn độ. */
const NOT_NATURAL = /thực hành|thí nghiệm|chuẩn độ|titration|tốc độ|toc do/iu;
/** chủ đề do mô hình chuyên đề có sẵn của mô-đun Hóa lo (polymer, amino acid/protein, xà phòng, Markovnikov…): câu chữ thường không mở Phòng phản ứng */
const TOPIC = /trùng hợp|trùng ngưng|polime|polymer|peptit|peptide|protein|amino acid|amino axit|đẳng điện|điện di|micelle|markovnikov|carbocation|cơ chế|mắt xích|nylon|nilon/iu;

/** Từ chữ → kế hoạch hiển thị: ưu tiên bộ hoàn thành phương trình (danh mục + luật), sau đó luật cũ. */
function planFromText(raw0: string): {plan: ReturnType<typeof planEquation>; reaction?: ReactionResult} | null {
  const raw = normalizeStructural(raw0);
  const text = extractEquation(raw);
  const openForm = /(?:→|->|=>|=|\\rightarrow|⟶)/.test(raw) && /\?|…|\.\.\./.test(raw);
  const q = parseQuery(raw);
  // "Gly + Ala", "glyxin + HCl": tên chất nối bằng dấu "+" / mũi tên cũng là phương trình
  const nameForm = !!q && /\+|→|->|=>|⟶/.test(raw) && q.left.length + q.right.length >= 2 && !NOT_NATURAL.test(raw);
  // "nC2H4", "nH2N[CH2]5COOH": phản ứng polymer viết hệ số n
  const polyForm = !!q && /(?:^|\s)\d*n(?:[A-Z]|[[(][A-Z])/.test(raw) && !NOT_NATURAL.test(raw);
  const formulaForm = !!text || polyForm || nameForm || (openForm && !!q && q.left.length + q.right.length > 0);
  // câu chữ thường: cần động từ phản ứng và ít nhất hai chất; một chất chỉ khi là nhiệt phân / đốt / lên men / thủy phân
  // ("điện phân dung dịch NaCl", "phản ứng cộng HBr vào alkene", "trùng hợp ethylene" để mô hình chuyên đề lo)
  const singleOk = /nhiệt phân|nung|đốt|cháy|lên men|thủy phân|thuỷ phân|tráng bạc/iu.test(raw);
  // mô hình Faraday có sẵn chỉ có ba hệ (CuSO₄, NaCl dung dịch, Al₂O₃): điện phân chất khác thì phải ra đúng chất đó
  const otherCell = !!q && q.left.length === 1 && /điện phân/iu.test(raw) && !/^(?:CuSO4|Al2O3)$/.test(q.left[0]) && !(q.left[0] === 'NaCl' && !/nóng chảy/iu.test(raw));
  if (!formulaForm && !(q && q.verb && !NOT_NATURAL.test(raw) && !TOPIC.test(raw) && (q.left.length >= 2 || (q.left.length === 1 && singleOk))) && !otherCell) return null;
  const r = q && !q.choose && !q.unknown.length ? completeReaction(raw) : null;
  if (r) {
    const sp = (fs: string[], coefs: (number | null)[]) => fs.map((f, i) => ({formula: f, coef: coefs[i] ?? null, atoms: parseFormula(f)!}));
    const nL = r.left.length;
    const written = r.written.length ? r.written : [];
    return {
      plan: {
        left: sp(r.left, written.slice(0, nL)),
        right: r.right.length ? sp(r.right, written.slice(nL)) : null,
        predicted: r.predicted,
        kind: r.kind,
        note: r.note,
        solution: r.coefs,
        none: r.none || undefined,
      },
      reaction: r,
    };
  }
  if (!text) return null;
  const plan = planEquation(text);
  return plan ? {plan} : null;
}

const speciesOf = (fs: string[]): SpeciesMeta[] => fs.map((formula) => ({formula, side: 'L' as const, atoms: parseFormula(formula)!}));

/** Bản thiết kế chưa có phương trình: thẻ một chất, hỏi lại tên nhóm, hoặc nói rõ chữ chưa hiểu. */
function openStudio(title: string, latex: string, meta: Partial<EquationMeta> & {species: SpeciesMeta[]}, question: string): ChemEquationMatch {
  return {templateId: 'CHEM_BALANCE_SCALE', title, recognizedLatex: latex, meta: {predicted: false, kind: '', note: '', solution: null, none: false, ...meta}, parameters: [], question};
}

/** Cả câu chỉ là một chất ("ethanol", "dầu ăn") → thẻ chất + các phản ứng để chọn. */
export function matchChemSubstance(raw: string): ChemEquationMatch | null {
  const got = bareSubstance(raw);
  if (!got) return null;
  if (got.choose) {
    const c = got.choose;
    return openStudio('Chọn chất', `\\text{${c.word}}`, {species: speciesOf(c.options.map((o) => o.formula)), choose: {word: c.word, options: c.options.map((o) => ({label: o.label, text: o.formula}))}, note: `“${c.word}” có thể là nhiều chất. Thầy/cô chọn một:`}, `“${c.word}” gồm những chất nào?`);
  }
  const name = showName(got.formula);
  return openStudio(`Chất: ${name}`, latexOf([{formula: got.formula, coef: null}]), {species: speciesOf([got.formula]), substance: got.formula, note: got.note}, `Em biết ${name} tham gia những phản ứng nào? Hãy dự đoán hiện tượng trước khi bấm xem.`);
}

/** Câu có "+" hay mũi tên nhưng còn tên chưa rõ. */
function matchUnclear(raw: string): ChemEquationMatch | null {
  if (!/\+|→|->|=>|⟶/.test(raw) || NOT_NATURAL.test(raw)) return null;
  const q = parseQuery(normalizeStructural(raw));
  if (!q || (!q.choose && !q.unknown.length)) return null;
  const species = speciesOf([...q.left, ...q.right]);
  const latex = `\\text{${raw.trim().replace(/[\\{}$^_#%&]/g, ' ')}}`;
  if (q.unknown.length) {
    // không có chất nào đọc được thì đây không phải câu hóa học
    if (!species.length && !q.choose) return null;
    return openStudio('Chưa hiểu hết câu đã viết', latex, {species, note: `Chưa nhận ra ${q.unknown.map((u) => `“${u}”`).join(', ')}. Hãy viết lại bằng tên chất hoặc công thức (ví dụ “dầu ăn + NaOH”, “C2H5OH + Na”).`}, 'Chất nào trong câu chưa rõ? Công thức của nó là gì?');
  }
  const c = q.choose!;
  const options = c.options.map((o) => ({label: o.label, text: raw.replace(c.word, o.formula)}));
  return openStudio('Chọn chất', latex, {species, choose: {word: c.word, options}, note: `“${c.word}” có thể là nhiều chất. Thầy/cô chọn một:`}, `“${c.word}” có thể là chất nào? Mỗi chất phản ứng khác nhau ra sao?`);
}

export function matchChemEquation(text: string): ChemEquationMatch | null {
  // "hydrochloric acid nồng độ 0,5 mol/l": nồng độ, lượng chất không phải tên chất
  const raw = text.replace(/\s*(?:có\s+)?nồng độ\s+\d+(?:[.,]\d+)?\s*(?:mol\s*\/\s*l(?:ít)?|M|%)?(?!\p{L})/giu, '');
  const unclear = matchUnclear(raw);
  if (unclear) return unclear;
  const got = planFromText(raw);
  if (!got || !got.plan) return null;
  const plan = got.plan;
  const right = plan.right ?? [];
  const species: SpeciesMeta[] = [...plan.left.map((s) => ({formula: s.formula, side: 'L' as const, atoms: s.atoms})), ...right.map((s) => ({formula: s.formula, side: 'R' as const, atoms: s.atoms}))];
  const written = [...plan.left, ...right].map((s) => s.coef);
  const maxSol = Math.max(9, ...(plan.solution ?? [0]).map((v) => v + 2));
  const meta: EquationMeta = {species, predicted: plan.predicted, kind: plan.kind, note: plan.note, solution: plan.solution, none: !!plan.none, reaction: got.reaction};
  const hasProducts = right.length > 0;
  return {
    templateId: 'CHEM_BALANCE_SCALE',
    title: plan.predicted ? `Phản ứng của ${plan.left.map((s) => prettyFormula(s.formula)).join(' + ')}` : 'Cân bằng phương trình hóa học',
    recognizedLatex: `${latexOf(plan.left)}${hasProducts ? ` \\rightarrow ${latexOf(right)}` : ''}`,
    meta,
    parameters: hasProducts
      ? species.map((s, i) => ({key: `c${i + 1}`, label: `Hệ số ${prettyFormula(s.formula)}`, unit: '', defaultValue: written[i] ?? 1, min: 1, max: maxSol, step: 1}))
      : [],
    question: plan.solution
      ? 'Với mỗi nguyên tố, số nguyên tử ở hai vế đã bằng nhau chưa? Em sẽ điều chỉnh hệ số của chất nào trước, vì sao?'
      : plan.kind === 'hòa tan'
        ? 'Chất tan vào nước có tạo ra chất mới không? Dựa vào đâu để phân biệt hòa tan với phản ứng hóa học?'
        : plan.none
        ? 'Vì sao phản ứng này không xảy ra? Cần đổi chất hay điều kiện nào để có phản ứng?'
        : 'Em hãy nêu loại phản ứng này và viết thêm vế phải để kiểm tra cân bằng.',
  };
}
