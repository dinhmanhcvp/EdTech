/**
 * Chữ gõ bằng công cụ "Chèn chữ": phần lớn là chú thích, nhưng giáo viên cũng gõ công thức (x^2 + y^2 = 9, Fe + O2 -> Fe2O3)
 * hoặc câu lẫn cả hai ("thấu kính hội tụ f = 100", "Mg + HCl 40°C"). Công thức phải hiện như công thức,
 * chữ thường phải hiện như chữ, không dính liền và không ra `\text{x\^{}2}`.
 */

const REACTION = /->|→|<=>|⇌|⇄/;
const MATHY = /[\^_=+*/<>°]|->|→|⇌|⇄|\\[a-zA-Z]/;
const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'log', 'ln', 'exp', 'lim', 'max', 'min']);

/** Có dấu hiệu công thức (mũ, bằng, cộng, mũi tên phản ứng, độ, lệnh LaTeX) thay vì chữ thường. */
export function looksMathy(text: string): boolean {
  return MATHY.test(text);
}

/** Một "từ" cần chữ thẳng: có dấu tiếng Việt, hoặc ≥ 3 chữ cái có chữ thường (từ, tên chất như HCl, NaOH). */
const isWord = (run: string) => /[^\u0000-\u007f]/.test(run) || (run.length >= 3 && /[a-z]/.test(run) && !FUNCS.has(run));

/** Chuyển cách gõ thường sang LaTeX: mũ/chỉ số, mũi tên phản ứng, độ, chữ tiếng Việt xen giữa công thức. */
export function typedToLatex(text: string): string {
  let s = text.trim();
  const chem = REACTION.test(s);
  s = s.replace(/<=>|⇌|⇄/g, ' \\rightleftharpoons ').replace(/->|→/g, ' \\to ');
  s = s.replace(/(\d)\s*°\s*([CFK])?/g, (_m, d: string, u?: string) => `${d}^{\\circ}${u ? '\\text{' + u + '}' : ''}`);
  s = s.replace(/sqrt\s*\(([^()]*)\)/g, '\\sqrt{$1}');
  if (chem) s = s.replace(/([A-Za-z)])(\d+)/g, '$1_{$2}');
  s = s.replace(/\^\s*(\([^)]*\)|-?[A-Za-z0-9.]+)/g, (_m, g: string) => `^{${g.replace(/^\(|\)$/g, '')}}`);
  s = s.replace(/_(?!\{)\s*(\([^)]*\)|[A-Za-z0-9]+)/g, (_m, g: string) => `_{${g.replace(/^\(|\)$/g, '')}}`);
  s = s.replace(/<=/g, '\\le ').replace(/>=/g, '\\ge ').replace(/\*/g, '\\cdot ');
  // đại lượng có số thứ tự gõ liền (v0, t1, x2 trong vật lí): chỉ số dưới — trừ phương trình hóa học (đã xử lí ở trên)
  if (!chem) s = s.replace(/(?<![A-Za-z\\{_^])([A-Za-z])(\d{1,2})(?![\d.]|[A-Za-z])/g, '$1_{$2}');
  // đơn vị trong ngoặc (m/s), (kg), (N): chữ đứng như đơn vị, không in nghiêng như biến
  s = s.replace(/\(\s*((?:k?m|c?m|mm|s|h|kg|g|N|J|W|V|A|Pa|Hz|mol|l|Ω|°C)(?:\s*\/\s*(?:s|h|kg|m|mol)(?:\^\{?2\}?)?)?)\s*\)/g, '\\text{($1)}');

  // chữ xen giữa: hàm toán học thành \sin…, từ thành \text{…} (bỏ qua phần đã là lệnh LaTeX hoặc nằm trong \text{…})
  let hasWord = false;
  s = s.replace(/\\text\{[^{}]*\}|\\[a-zA-Z]+|(?<![\\A-Za-z])([\p{L}]{2,})(?![\p{L}])/gu, (m, run?: string) => {
    if (!run) return m;
    if (FUNCS.has(run)) return `\\${run} `;
    if (isWord(run)) {
      hasWord = true;
      return `\\text{${run}}`;
    }
    return m;
  });
  // nhãn tiếng Việt + dấu hai chấm ("Ghi nhớ: …"): dấu ":" là chữ, không giãn như quan hệ toán
  s = s.replace(/\\text\{([^{}]*)\}\s*:/g, '\\text{$1:}');
  // trong chế độ toán, dấu cách bị nuốt: chỉ chèn khoảng trắng cố định cạnh chữ; giữa các phần công thức để toán tự giãn
  if (hasWord) {
    const src = s;
    s = src.replace(/\s+/g, (m: string, off: number) =>
      /\\text\{[^{}]*\}$/.test(src.slice(0, off)) || /^\\text\{/.test(src.slice(off + m.length)) ? '\\ ' : ' ');
  }
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}
