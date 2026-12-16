/**
 * Lời TỰ SỬA khi đọc đề: "10 kg à nhầm, 12 kg", "10 kg, xin lỗi, 12", "12 kg chứ không phải 10 kg".
 * Viết lại dãy từ (thuần hàm) để số bị sửa biến mất và số mới đứng đúng chỗ số cũ: mọi chữ đứng trước số cũ
 * (nhãn "khối lượng", từ chỉ bên "bên trái"…) nay đứng ngay trước số mới, nên lớp trên gán vai như thể thầy cô nói đúng từ đầu.
 *
 * Chỉ sửa khi CHẮC: có từ sửa lời nằm sát giữa hai số (cách nhau tối đa vài tiếng đệm), hai số cùng loại đơn vị
 * (hoặc số mới không có đơn vị: mượn đơn vị số cũ). Không chắc thì để nguyên dãy từ.
 */

/** số + đơn vị (nếu có) bắt đầu tại i: `numEnd` hết phần số, `end` hết cả đơn vị; `fam` họ đơn vị (null: không đơn vị) */
export interface QtySpan {
  numEnd: number;
  end: number;
  fam: string | null;
}

/** từ sửa lời đứng giữa số cũ và số mới: số SAU thay số TRƯỚC */
const FORWARD: string[][] = [
  ['noi', 'nham'], ['nham'], ['xin', 'loi'], ['sua', 'lai'], ['noi', 'lai'], ['dinh', 'chinh'],
  ['a', 'khong', 'phai'], ['a', 'khong'], ['o', 'khong'], ['u', 'khong'], ['ay', 'khong'], ['khong', 'phai'], ['y', 'la'],
];
/** "12 kg chứ không phải 10 kg": số TRƯỚC đúng, bỏ số sau */
const BACKWARD: string[][] = [['chu', 'khong', 'phai', 'la'], ['chu', 'khong', 'phai'], ['chu', 'dau', 'phai'], ['chu', 'khong']];
/** tiếng đệm được phép chen giữa số và từ sửa lời */
const FILL = new Set(['a', 'o', 'u', 'ay', 'thi', 'la', 'em', 'toi', 'minh', 'thay', 'co', 'nhe', 'de', 'dung', 'roi', 'ma', 'thanh', 'phai']);
/** "không" ngay trước các chữ này là con số ("a không phẩy năm"), không phải lời sửa */
const NUMBERISH = new Set(['phay', 'cham', 'khong', 'mot', 'hai', 'ba', 'bon', 'tu', 'nam', 'lam', 'sau', 'bay', 'tam', 'chin', 'muoi', 'tram']);

const matchAt = (tokens: string[], i: number, list: string[][]): number => {
  for (const p of list) if (p.every((w, k) => tokens[i + k] === w)) return p.length;
  return 0;
};

interface Marker {
  at: number;
  end: number;
  back: boolean;
}

function markersOf(tokens: string[]): Marker[] {
  const out: Marker[] = [];
  for (let i = 0; i < tokens.length; ) {
    const b = matchAt(tokens, i, BACKWARD);
    const fw = b ? 0 : matchAt(tokens, i, FORWARD);
    const n = b || fw;
    // "à không" / "chứ không" mà ngay sau là chữ số đọc thành lời ("không phẩy năm") thì "không" là số 0
    if (n && tokens[i + n - 1] === 'khong' && NUMBERISH.has(tokens[i + n] ?? '')) {
      i++;
      continue;
    }
    if (n) {
      out.push({at: i, end: i + n, back: !!b});
      i += n;
    } else i++;
  }
  return out;
}

/**
 * `qtyAt(tokens, i)`: đọc số (+ đơn vị) tại i theo đúng cách của lớp gọi; null nếu không có số.
 * Trả dãy từ mới (hoặc chính dãy cũ nếu không có lời tự sửa nào chắc chắn).
 */
export function applyCorrections(tokens: string[], qtyAt: (tokens: string[], i: number) => QtySpan | null): string[] {
  let cur = tokens;
  // mỗi vòng xử lý một lời sửa rồi quét lại: chuỗi sửa liên tiếp ("10, à nhầm 12, à nhầm 15") ra số cuối
  for (let guard = 0; guard < 8; guard++) {
    const marks = markersOf(cur);
    if (!marks.length) return cur;
    const inMark = new Set(marks.flatMap((m) => Array.from({length: m.end - m.at}, (_, k) => m.at + k)));
    // các số theo thứ tự, không bắt đầu số tại từ sửa lời ("không" của "à không")
    const qs: (QtySpan & {at: number})[] = [];
    for (let i = 0; i < cur.length; ) {
      const q = inMark.has(i) ? null : qtyAt(cur, i);
      if (q && q.numEnd > i) {
        qs.push({...q, at: i});
        i = Math.max(q.end, i + 1);
      } else i++;
    }
    let next: string[] | null = null;
    for (const m of marks) {
      const before = [...qs].reverse().find((q) => q.end <= m.at);
      const after = qs.find((q) => q.at >= m.end);
      if (!before || !after) continue;
      const gap1 = cur.slice(before.end, m.at);
      const gap2 = cur.slice(m.end, after.at);
      if (gap1.length > 3 || gap2.length > 3 || ![...gap1, ...gap2].every((t) => FILL.has(t))) continue;
      if (before.fam && after.fam && before.fam !== after.fam) continue; // khác loại: hai đại lượng khác nhau, không phải sửa
      if (m.back) {
        // giữ số trước, bỏ lời sửa và số sau
        next = [...cur.slice(0, before.end), ...cur.slice(after.end)];
      } else {
        // số mới thế chỗ số cũ; số mới thiếu đơn vị thì mượn đơn vị số cũ
        const unit = !after.fam && before.fam ? cur.slice(before.numEnd, before.end) : [];
        next = [...cur.slice(0, before.at), ...cur.slice(after.at, after.numEnd), ...unit, ...cur.slice(after.numEnd)];
      }
      break;
    }
    if (!next) return cur;
    cur = next;
  }
  return cur;
}
