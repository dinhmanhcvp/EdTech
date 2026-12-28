import {viNumber} from '../viNumber';
import type {FCtx, FTerm, FVal, Theory} from './types';

/** Bọc một đại lượng/cụm trong công thức: người dùng chạm hoặc khoanh vào đây thì chọn đúng `id`. Lồng nhau được. */
export const t = (id: string, tex: string): string => `\\htmlData{ft=${id}}{${tex}}`;

/** Số thực kiểu vi-VN, tối đa 4 chữ số có nghĩa (cùng cách với số đọc của các họ engine). */
export const nf = (v: number, digits = 4): string => (Math.abs(v) < 1e-9 ? '0' : viNumber(v, {maximumSignificantDigits: digits}));
/** Số thực kiểu vi-VN cho LaTeX: dấu phẩy thập phân đặt trong `{,}` để không bị thêm khoảng trắng. */
export const nfT = (v: number, digits = 4): string => nf(v, digits).replace(',', '{,}');

/** Khai báo một đại lượng gọn: tên, lời giải thích, id đối tượng làm nổi, hàm tính giá trị (tùy chọn). */
export const ft = (name: string, say: string, hl: string[], val?: FTerm['val']): FTerm => ({name, say, hl, val});

export const V = (n: number | string, unit?: string, sub?: string): FVal => ({n, unit, sub});

/** Chuỗi hiển thị của một giá trị: "15,56 m/s". */
export function fmtVal(v: FVal): string {
  const n = typeof v.n === 'number' ? nf(v.n) : v.n;
  return v.unit ? `${n} ${v.unit}` : n;
}

/** Mọi id đối tượng cần làm nổi cho một đại lượng đã chọn (rỗng nếu id lạ). */
export function hlIds(th: Theory<unknown> | null | undefined, termId: string | null): string[] {
  if (!th || !termId) return [];
  const term = th.terms[termId];
  return term ? term.hl : [];
}

/** Gộp hình làm nổi của một đại lượng; lỗi trong một hàm không làm hỏng cả cảnh. */
export function marksOf<M>(th: Theory<M[]> | null | undefined, termId: string | null, c: FCtx): M[] {
  if (!th || !termId) return [];
  const out: M[] = [];
  for (const id of hlIds(th, termId)) {
    const fn = th.marks[id];
    if (!fn) continue;
    try {
      out.push(...fn(c));
    } catch {
      /* một đối tượng lỗi thì bỏ, các đối tượng khác vẫn hiện */
    }
  }
  return out;
}

export function valueOf(term: FTerm | undefined, c: FCtx): FVal | null {
  if (!term?.val) return null;
  try {
    const v = term.val(c);
    if (!v) return null;
    if (typeof v.n === 'number' && !Number.isFinite(v.n)) return null;
    return v;
  } catch {
    return null;
  }
}

