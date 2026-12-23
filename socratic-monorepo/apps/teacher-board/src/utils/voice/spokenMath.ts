/**
 * Lời đọc hàm số → công thức: "vẽ đồ thị y bằng x bình phương trừ 3x" → "y = x^2 - 3*x".
 * Chữ nhận giọng giữ nguyên "bình phương", "căn bậc hai của"… nên bộ đọc công thức (viết tay / gõ) không hiểu và rơi về đồ thị mẫu.
 * Không chắc thì trả null để lời nói đi đường cũ.
 */
import {fold, parseNumberAt} from './viNumber';

const CUE = /do thi|ham so|parabol|duong thang|(?:^|\s)y\s*(?:=|bang\b)|f\s*\(?\s*x\s*\)?\s*(?:=|bang\b)/;
const FN = new Set(['sin', 'cos', 'tan', 'cot', 'ln', 'log', 'sqrt', 'cbrt', 'abs']);
const FILLER = new Set(['cua', 'ham', 'so', 'do', 'thi', 'duong', 'thang', 'parabol', 'co', 'phuong', 'trinh', 'la', 'cho', 've']);
/** số viết bằng chữ; "một", "năm"… chỉ là số khi đứng trong biểu thức (sau phần dẫn) */
const NUM = /^(?:khong|mot|hai|ba|bon|tu|nam|lam|sau|bay|tam|chin|muoi)$/;

const tokensOf = (s: string) => fold(s.replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, ' sqrt ').replace(/π/g, ' pi ')).match(/\d+(?:[.,]\d+)?|[a-z]+|[=+\-*/^()|;]/g) ?? [];
const seq = (t: string[], i: number, words: string) => words.split(' ').every((w, k) => t[i + k] === w);
const isOp = (s: string | undefined) => !!s && /^[=+\-*/^;]$/.test(s);

/** một vế hàm số từ vị trí i; dừng ở từ lạ */
function readExpr(t: string[], i: number): string {
  const out: string[] = [];
  const open: number[] = []; // ngoặc tự mở cho sin / căn / số mũ: đóng ở phép cộng, trừ, bằng kế tiếp
  const closeAuto = () => {
    while (open.length) {
      out.push(')');
      open.pop();
    }
  };
  const PHRASES: [string, () => void][] = [
    ['binh phuong', () => out.push('^2')],
    ['lap phuong', () => out.push('^3')],
    ['can bac hai', () => out.push('sqrt')],
    ['can bac ba', () => out.push('cbrt')],
    ['gia tri tuyet doi', () => out.push('abs')],
    ['tri tuyet doi', () => out.push('abs')],
    ['mo ngoac', () => out.push('(')],
    ['dong ngoac', () => (closeAuto(), out.push(')'))],
    ['chia cho', () => out.push('/')],
    ['bang', () => (closeAuto(), out.push('='))],
    ['cong', () => (closeAuto(), out.push('+'))],
    ['tru', () => (closeAuto(), out.push('-'))],
    ['am', () => out.push('-')],
    ['nhan', () => out.push('*')],
    ['chia', () => out.push('/')],
    ['tren', () => out.push('/')],
    ['phan', () => out.push('/')],
    ['mu', () => out.push('^')],
    ['binh', () => out.push('^2')],
    ['can', () => out.push('sqrt')],
    ['ich', () => out.push('x')],
    ['cua', () => undefined],
  ];
  while (i < t.length) {
    const w = t[i];
    // sau sin / căn / mũ: gom cả cụm nhân ("sin 2x", "e mũ 2x") vào một ngoặc
    const last = out[out.length - 1];
    if (last && (FN.has(last) || last === '^') && w !== '(' && w !== 'cua') {
      const base = out[out.length - 2];
      if (last !== '^' || (base !== 'x' && base !== ')')) {
        out.push('(');
        open.push(1);
      }
    }
    const ph = PHRASES.find(([p]) => seq(t, i, p));
    if (ph) {
      ph[1]();
      i += ph[0].split(' ').length;
      continue;
    }
    if (/^\d/.test(w)) out.push(w.replace(',', '.'));
    else if (NUM.test(w)) {
      const n = parseNumberAt(t, i)!;
      out.push(String(n.value));
      i = n.end;
      continue;
    } else if (/^[=+\-*/^();|]$/.test(w)) {
      if (/[=+\-;]/.test(w) && !(last === '^' || last === '(' || last === undefined)) closeAuto();
      out.push(w);
    } else if (/^[a-z]$/.test(w) || w === 'pi' || FN.has(w)) out.push(w);
    else break;
    i++;
  }
  closeAuto();
  while (isOp(out[out.length - 1])) out.pop();
  // "một phần hai x" = (1/2)·x
  return out.join(' ').replace(/(^|[=+\-(] ?)(\d+) \/ (\d+) (?=[a-z(])/g, '$1($2/$3) ').replace(/\s+/g, ' ').replace(/ ?\^ ?/g, '^').replace(/\b(sin|cos|tan|cot|ln|log|sqrt|cbrt|abs) \(/g, '$1(').trim();
}

/** null: không phải lời đọc hàm số */
export function spokenFunctions(text: string): string | null {
  if (!CUE.test(fold(text))) return null;
  const made: string[] = [];
  for (const part of text.split(/[;.!?](?=\s|$)|,(?=\s)|\s+(?:và|với|cùng với)\s+/iu)) {
    const t = tokensOf(part);
    // phần dẫn: đi tới "y =", "f(x) =" hoặc ngay sau "đồ thị (của) (hàm số)"
    let i = t.findIndex((w, k) => (w === 'y' && (t[k + 1] === '=' || t[k + 1] === 'bang')) || (w === 'f' && (t[k + 1] === '(' || t[k + 1] === 'x')));
    const named = i >= 0;
    if (!named) {
      const cue = t.findIndex((w, k) => seq(t, k, 'do thi') || seq(t, k, 'ham so') || w === 'parabol');
      if (cue < 0) continue;
      i = cue;
      while (i < t.length && FILLER.has(t[i])) i++;
    }
    let e = readExpr(t, i).replace(/^f (?:\( x \)|x) =/, 'y =');
    if (!/=/.test(e)) e = `y = ${e}`;
    // vế phải phải có thật và chứa x, hoặc là một hằng số nói rõ "y bằng 3" ("đồ thị nam châm" không phải y = 5)
    if (/^y = \S/.test(e) && (/\bx\b/.test(e.slice(3)) || (named && /^y = -? ?\d+(?:\.\d+)?$/.test(e))) && !/= *[+*/^]/.test(e)) made.push(e);
  }
  return made.length ? made.join(' ; ') : null;
}
