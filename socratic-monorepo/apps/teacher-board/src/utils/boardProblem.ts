/**
 * Đề bài dạng chữ lẫn công thức ("Tìm $a, b$ để $y = ax + b$ …", như AI sinh đề trả về) → các dòng công thức chuẩn của bảng.
 * Mỗi dòng là một đối tượng `typeset` (KaTeX: chữ trong \text{}, công thức giữ nguyên) nên kéo, sửa, tẩy như mọi nội dung khác.
 * Tự xuống dòng theo bề rộng ước lượng; không cắt ngang một công thức.
 */
import type {Stroke} from './lassoGeometry';

const escapeText = (t: string) => t.replace(/\\/g, '\\textbackslash{}').replace(/([{}%#&_$^~])/g, (m) => (m === '^' || m === '~' ? `\\${m}{}` : `\\${m}`));

type Tok = {math: boolean; s: string};

/** Tách "chữ $toán$ chữ" thành từ (chữ) và khối (toán), giữ khoảng trắng sau mỗi từ. */
export function tokens(statement: string): Tok[] {
  const out: Tok[] = [];
  statement
    .replace(/\s+/g, ' ')
    .split(/(\$[^$]+\$)/)
    .forEach((part) => {
      if (!part) return;
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) out.push({math: true, s: part.slice(1, -1).trim()});
      else part.split(/(?<= )/).forEach((w) => w && out.push({math: false, s: w}));
    });
  return out;
}

/**
 * độ rộng ước lượng của một mẩu (đơn vị = cỡ chữ). Đo trên bảng (E2): chữ dùng phông của bảng ở cỡ 1em ≈ 0,50/ký tự,
 * công thức KaTeX (đã bỏ hệ số phóng 1,21) ≈ 0,42/ký tự sau khi gộp lệnh; lấy dư một chút để không tràn lề.
 */
export const widthOf = (t: Tok) => (t.math ? t.s.replace(/\\[a-zA-Z]+/g, 'X').replace(/[{}^_]/g, '').length * 0.5 : t.s.length * 0.52);

/** Chia đề thành các dòng LaTeX vừa bề rộng `w` (px bảng) ở cỡ chữ `size`. */
export function wrapStatement(statement: string, size: number, w: number): string[] {
  const lines: Tok[][] = [[]];
  let used = 0;
  for (const t of tokens(statement)) {
    const tw = widthOf(t) * size;
    if (used + tw > w && lines[lines.length - 1].length) {
      lines.push([]);
      used = 0;
    }
    lines[lines.length - 1].push(t);
    used += tw;
  }
  return lines
    .map((ln) =>
      ln
        .map((t, i, arr) => {
          if (t.math) return t.s;
          // khoảng trắng trong \text sát công thức bị KaTeX nuốt ("b để" thành "bđể"): đưa ra ngoài thành "\ "
          const lead = /^\s/.test(t.s) && i > 0 ? '\\ ' : '';
          const trail = /\s$/.test(t.s) && i < arr.length - 1 ? '\\ ' : '';
          const core = t.s.trim();
          return `${lead}${core ? `\\text{${escapeText(core)}}` : ''}${core ? trail : ''}`;
        })
        .join('')
        .trim(),
    )
    .filter(Boolean);
}

let seq = 0;
/** tiền tố id của các dòng đề bài: lớp hiển thị nhận ra để dùng phông chữ của bảng cho phần chữ */
export const PROB_PREFIX = 'tex-prob-';

/** "Câu N. <đề>" thành các dòng công thức xếp từ (x, y); trả nét và đáy của khối để đặt câu kế tiếp. */
export function problemStrokes(statement: string, label: string, x: number, y: number, size = 30, w = 1060): {strokes: Stroke[]; bottom: number} {
  const lines = wrapStatement(`${label} ${statement}`.trim(), size, w);
  // KaTeX vẽ to hơn cỡ chữ danh nghĩa (~1.6×) và có thanh kéo/sửa phía trên mỗi dòng: chừa đủ để không đè nhau
  const lineH = size * 2.4;
  const strokes = lines.map((latex, i): Stroke => {
    const tall = /\\(d?frac|sqrt|sum|int|binom)/.test(latex);
    return {
      id: `${PROB_PREFIX}${Date.now().toString(36)}-${(seq++).toString(36)}`,
      points: [{x, y: y + i * lineH}],
      color: '#18181B',
      width: 0,
      typeset: {latex, text: latex, size, w, h: size * (tall ? 2.3 : 1.5)},
    };
  });
  return {strokes, bottom: y + lines.length * lineH};
}
