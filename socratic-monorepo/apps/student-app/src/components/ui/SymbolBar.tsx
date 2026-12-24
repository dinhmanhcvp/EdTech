'use client';

import React, {useEffect, useRef, useState} from 'react';

/** `|` = chỗ đặt con trỏ sau khi chèn (√(|) thì gõ tiếp được ngay bên trong) */
export const SYMBOLS: {id: string; name: string; keys: string[]}[] = [
  {id: 'toan', name: 'Toán', keys: ['√(|)', '²', '³', '/', '(|)', '=', '≠', '≤', '≥', '<', '>', '±', '×', '÷', 'π', '∞', '°', '⇒', '⇔', '→', '∈', '∉', '⊂', '∪', '∩', '∅', 'ℝ', '∀', '∃', '⊥', '∥', '△', '|x|', '∛(|)', '∫', '∑', '′', 'Δ', 'α', 'β', 'φ']},
  {id: 'li', name: 'Lí', keys: ['√(|)', '²', '³', '⁻¹', '₀', '₁', '₂', '/', '·', '=', '≈', 'Δ', 'α', 'φ', 'ω', 'λ', 'ρ', 'μ', 'ε', 'η', 'θ', 'Φ', 'Ω', 'π', '½', 'm/s', 'm/s²', 'kg/m³', '°C', '·10', '⇒', '~']},
  {id: 'hoa', name: 'Hóa', keys: ['→', '⇌', '₂', '₃', '₄', '₅', '₆', '⁺', '⁻', '²⁺', '³⁺', '²⁻', '+', '↑', '↓', 't°', 'Δ', '=', '≡', '−', '(|)', 'mol/L', 'g/mol', 'kJ/mol', '°C']},
  {id: 'sinh', name: 'Sinh', keys: ['×', '→', '♂', '♀', 'P: ', 'F₁: ', 'F₂: ', '%', ' : ', 'Iᴬ', 'Iᴮ', 'Xᴬ', 'Xᵃ', 'Y', '₂', '⁺', '⁻', 'CO₂', 'O₂', 'H₂O', '½', '¼', '¾', "5'", "3'", '↑', '↓']},
  {id: 'mu', name: 'Số mũ xⁿ', keys: [...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ']},
  {id: 'chiso', name: 'Chỉ số x₂', keys: [...'₀₁₂₃₄₅₆₇₈₉ₙₓ']},
];
const NAMES: Record<string, string> = {
  '√(|)': 'căn bậc hai', '∛(|)': 'căn bậc ba', '²': 'bình phương', '³': 'lập phương', '(|)': 'cặp ngoặc', '|x|': 'giá trị tuyệt đối', '→': 'mũi tên', '⇌': 'thuận nghịch', '↑': 'khí bay lên, tăng', '↓': 'kết tủa, giảm',
  '♂': 'giống đực', '♀': 'giống cái', '⇒': 'suy ra', '⇔': 'tương đương', '∈': 'thuộc', '∉': 'không thuộc', '∅': 'tập rỗng', '∥': 'song song', '⊥': 'vuông góc', '′': 'dấu phẩy đạo hàm',
};
type Box = HTMLInputElement | HTMLTextAreaElement;
/** ô chữ học sinh trả lời; ô mã, ô tìm kiếm ghi `data-no-symbols` */
const isAnswerBox = (t: EventTarget | null): t is Box =>
  (t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && t.type === 'text')) && !t.readOnly && !t.disabled && !t.closest('[data-no-symbols]');

/** Chèn tại con trỏ như người dùng gõ: đi qua sự kiện input nên ô nào của React cũng nhận. */
export function insertAt(el: Box, key: string): void {
  const [a, b] = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length];
  // |x| và (|): bôi đen chữ rồi bấm thì chữ nằm vào trong
  const picked = el.value.slice(a, b);
  const at = key === '|x|' ? 1 : key.indexOf('|');
  const put = key === '|x|' ? `|${picked}|` : at < 0 ? key : key.slice(0, at) + picked + key.slice(at + 1);
  const next = el.value.slice(0, a) + put + el.value.slice(b);
  if (el.maxLength > 0 && next.length > el.maxLength) return;
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, next);
  el.dispatchEvent(new Event('input', {bubbles: true}));
  const caret = a + (at < 0 ? put.length : at + picked.length);
  el.setSelectionRange(caret, caret);
}

const LAST = 'symbol-group';
/**
 * Hàng phím kí hiệu nằm ngay trên bàn phím điện thoại (điện thoại không có sẵn √, x², →, ₂…). Gắn một lần cho cả app: chạm vào ô trả lời nào thì hiện cho ô đó.
 * `data-symbols="hoa"` trên ô chữ: mở sẵn nhóm của môn; không có thì nhớ nhóm dùng lần trước.
 */
export function SymbolBar() {
  const [box, setBox] = useState<Box | null>(null);
  const [group, setGroup] = useState('toan');
  const [bottom, setBottom] = useState(0);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const focus = (e: FocusEvent) => {
      if (bar.current?.contains(e.target as Node)) return;
      if (!isAnswerBox(e.target)) return setBox(null);
      setBox(e.target);
      setGroup((g) => (e.target as Box).dataset.symbols ?? window.sessionStorage.getItem(LAST) ?? g);
    };
    const blur = (e: FocusEvent) => {
      if (!bar.current?.contains(e.relatedTarget as Node)) setBox(null);
    };
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', blur);
    return () => {
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', blur);
    };
  }, []);
  useEffect(() => {
    if (!box) return;
    // bàn phím ảo che phần dưới trang: nâng hàng phím lên đúng mép trên của nó
    const vv = window.visualViewport;
    const lift = () => setBottom(vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0);
    lift();
    vv?.addEventListener('resize', lift);
    vv?.addEventListener('scroll', lift);
    document.body.style.paddingBottom = '112px';
    return () => {
      vv?.removeEventListener('resize', lift);
      vv?.removeEventListener('scroll', lift);
      document.body.style.paddingBottom = '';
    };
  }, [box]);
  if (!box) return null;
  const keys = SYMBOLS.find((g) => g.id === group)?.keys ?? SYMBOLS[0].keys;
  return (
    <div ref={bar} data-testid="symbol-bar" role="toolbar" aria-label="Phím kí hiệu" style={{bottom}} onMouseDown={(e) => e.preventDefault()} className="fixed inset-x-0 z-50 border-t border-rule bg-sunk shadow-card">
      <div className="mx-auto max-w-xl">
        <div className="flex gap-1 overflow-x-auto px-2 pt-1.5">
          {SYMBOLS.map((g) => (
            <button key={g.id} type="button" aria-pressed={g.id === group} onClick={() => { setGroup(g.id); window.sessionStorage.setItem(LAST, g.id); }}
              className={`h-9 shrink-0 rounded-lg px-3 text-sm font-semibold ${g.id === group ? 'bg-ink text-white' : 'text-stone-600'}`}>{g.name}</button>
          ))}
        </div>
        <div key={group} className="flex gap-1.5 overflow-x-auto px-2 py-1.5">
          {keys.map((k) => (
            <button key={k} type="button" aria-label={NAMES[k]} onClick={() => insertAt(box, k)}
              className="h-11 min-w-11 shrink-0 rounded-lg border border-rule bg-white px-2.5 text-lg text-ink active:bg-sunk">{k === '|x|' ? k : k.replace('|', '').trim()}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
