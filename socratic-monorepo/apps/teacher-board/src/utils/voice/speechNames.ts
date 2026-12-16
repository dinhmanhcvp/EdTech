/**
 * Khớp TÊN nói trong lời với tên các mục của mô hình (tiêu đề bước, bộ phận giải phẫu, ô bảng tra…). Thuần hàm.
 * Mỗi mục có thể có nhiều tên (nhãn, tiêu đề, tên khác); lấy đoạn liền dài nhất trùng một tên, đủ mạnh:
 * khớp trọn tên (có ≥ 1 từ có nghĩa) hoặc ≥ 2 từ có nghĩa và ≥ nửa tên. Đoạn chồng nhau giữa các mục: giữ mục khớp tốt hơn.
 * Tên chỉ gồm ký hiệu ngắn ("H", "Na", "Cr 3") dễ trùng tiếng nói thường ("có", "ba", "cá") nên CHỈ nhận khi có từ dẫn
 * ngay trước ("nguyên tố Na", "kí hiệu H", "ion Cr 3+", "ô UUU").
 */
import {fold} from './viNumber';

const SUB: Record<string, string> = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '', '⁻': ''};

/**
 * chữ → dãy từ: bỏ dấu, tách chữ và số dính nhau ("SO₂" → "so 2", "so2" → "so 2").
 * "sau" (không dấu: phía sau) khác "sáu" (số 6) — tách TRƯỚC khi bỏ dấu, kẻo "bước sau" thành "bước 6".
 */
export const words = (s: string): string[] =>
  fold(s.replace(/[₀-₉⁰¹²³⁴-⁹⁺⁻]/g, (c) => SUB[c] ?? '').replace(/(^|[^\p{L}])sau(?=$|[^\p{L}])/giu, '$1 sauu '))
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/[^a-z0-9,\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^,+|,+$/g, ''))
    .filter(Boolean);

/** từ quá chung, không đủ để nhận ra một mục */
export const WEAK = new Set(['va', 'cua', 'la', 'cac', 'mot', 'thanh', 'bang', 'tu', 'voi', 'cho', 'trong', 'o', 'tao', 'buoc', 'de', 'khi', 'hai', 'he', 'co', 'cap']);

/** từ dẫn trước tên ký hiệu */
const CUE = new Set(['to', 'hieu', 'ion', 'o', 'chon', 'chi', 'cap', 'bo', 'ba', 'codon', 'xem', 'vao']);

export interface NameHit {
  /** chỉ số mục */
  idx: number;
  at: number;
  end: number;
  score: number;
  /** tên đã khớp (để báo lại) */
  name: string;
}

/**
 * tên cần từ dẫn: kí hiệu viết hoa ("He", "K⁺/K", "Cr³⁺", "UUU"), hoặc tên chỉ gồm từ ngắn / từ yếu ("Lá" = "là", "Đe")
 */
const SYM_TOKEN = /^(?:[A-Z][a-z]?[0-9⁰-⁹₀-₉]*[⁺⁻]?|[A-Z]{2,4}|\d+[⁺⁻]?)$/;
const needsCue = (raw: string, tt: string[]) =>
  raw.trim().split(/[\s/·]+/).filter(Boolean).every((w) => SYM_TOKEN.test(w)) || (tt.length <= 2 && tt.every((w) => w.length <= 2 || WEAK.has(w) || /^\d+$/.test(w)));

/**
 * Ghép các chữ cái rời mà máy nghe tách ra ("u u u" → "uuu", "c r" → "cr") khi chúng ghép thành đúng một tên ký hiệu trong `known`.
 */
export function joinLetters(t: string[], known: Set<string>): string[] {
  const out: string[] = [];
  for (let i = 0; i < t.length; ) {
    let took = 0;
    for (let n = 4; n >= 2 && !took; n--) {
      const run = t.slice(i, i + n);
      if (run.length === n && run.every((w) => /^[a-z]$/.test(w)) && known.has(run.join(''))) took = n;
    }
    if (took) {
      out.push(t.slice(i, i + took).join(''));
      i += took;
    } else out.push(t[i++]);
  }
  return out;
}

/** từ dẫn ngay trước tên ký hiệu, cho phép "là/bằng" xen giữa: "ký hiệu là Fe" */
const cueBefore = (t: string[], i: number) => CUE.has(t[i - 1] ?? '') || ((t[i - 1] === 'la' || t[i - 1] === 'bang') && CUE.has(t[i - 2] ?? ''));

/** `cued`: từ coi như đã có từ dẫn (mã viết HOA 3–4 chữ mà máy nghe trả nguyên dạng: "UGA") */
export function nameHits(t: string[], items: string[][], cued?: Set<string>): NameHit[] {
  const out: NameHit[] = [];
  items.forEach((names, idx) => {
    let best: NameHit | null = null;
    for (const name of names) {
      const tt = words(name);
      if (!tt.length) continue;
      const sym = needsCue(name, tt);
      const strong = tt.filter((w) => !WEAK.has(w) && !/^\d+$/.test(w)).length;
      if (!strong && !sym) continue;
      let bestLen = 0;
      let bestAt = -1;
      for (let i = 0; i < t.length; i++)
        for (let j = 0; j < tt.length; j++) {
          let k = 0;
          while (t[i + k] !== undefined && t[i + k] === tt[j + k]) k++;
          // tên ký hiệu chỉ nhận khi khớp TRỌN và có từ dẫn ngay trước
          if (sym && (k !== tt.length || j !== 0 || !(cueBefore(t, i) || cued?.has(t[i])))) continue;
          if (k > bestLen) {
            bestLen = k;
            bestAt = i;
          }
        }
      if (bestAt < 0) continue;
      const run = t.slice(bestAt, bestAt + bestLen);
      const runStrong = run.filter((w) => !WEAK.has(w) && !/^\d+$/.test(w)).length;
      const ok = sym || (bestLen === tt.length ? runStrong >= 1 : runStrong >= 2 && bestLen * 2 >= tt.length);
      if (!ok) continue;
      const score = (bestLen / tt.length) * 10 + bestLen;
      if (!best || score > best.score) best = {idx, at: bestAt, end: bestAt + bestLen, score, name};
    }
    if (best) out.push(best);
  });
  // "Trứng" và "Ấu trùng (sâu)" cùng khớp chữ "trung": đoạn chồng nhau thì chỉ giữ mục khớp trọn vẹn / dài hơn (bằng nhau: mục đứng trước)
  return out.filter((a) => !out.some((b) => b !== a && b.at < a.end && a.at < b.end && (b.score > a.score || (b.score === a.score && b.idx < a.idx))));
}

/** khớp một cụm lệnh cố định tại i; trả số từ đã dùng */
export const phraseAt = (t: string[], i: number, list: string[][]): number => {
  for (const p of list) if (p.every((w, k) => t[i + k] === w)) return p.length;
  return 0;
};

/** chữ có dấu tiếng Việt: máy nghe trả câu có dấu (phân biệt được "có" với "Co", "tìm" với "tim") */
export const MARKED = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
