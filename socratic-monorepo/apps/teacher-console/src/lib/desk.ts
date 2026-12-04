// Logic thuần của bàn làm việc nhiều lớp: sổ điểm → CSV (mở bằng Excel), chọn bài để duyệt hàng loạt theo gợi ý AI, việc cần làm hôm nay.
import type {DeskOverview, Gradebook, QueueItem} from './hub';
import {suggestScore} from './bank';

const cell = (v: string | number | null | undefined): string => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const num = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v).replace('.', ','));

/** Sổ điểm một lớp → CSV (dấu ";" và dấu phẩy thập phân như Excel tiếng Việt; có BOM để giữ dấu tiếng Việt). */
export function gradebookCsv(gb: Gradebook): string {
  const head = ['STT', 'Họ và tên', ...gb.runs.map((r) => r.title), 'Điểm trung bình', 'Số bài chưa có điểm'];
  const rows = gb.students.map((s, i) => [String(i + 1), s.name, ...gb.runs.map((r) => num(s.scores[r.runId])), num(s.average), String(s.missing)]);
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n';
}

/**
 * Sổ điểm theo cột Thông tư 22: STT, Mã học sinh, Họ và tên, ĐĐGtx1…n, ĐĐGgk, ĐĐGck, ĐTBmhk, Ghi chú. Dán vào mẫu nhập của sổ điểm
 * điện tử (vnEdu, SMAS…) theo mã học sinh; tên cột của từng hệ thống có thể khác, thứ tự cột giữ như sổ điểm giấy.
 */
export function gradebookTT22Csv(gb: Gradebook): string {
  const n = Math.max(gb.tt22.minTx, ...gb.students.map((s) => s.tt22.tx.length), 1);
  const head = ['STT', 'Mã học sinh', 'Họ và tên', ...Array.from({length: n}, (_, i) => `ĐĐGtx${i + 1}`), 'ĐĐGgk', 'ĐĐGck', 'ĐTBmhk', 'Ghi chú'];
  const rows = gb.students.map((s, i) => [String(i + 1), s.code, s.name, ...Array.from({length: n}, (_, k) => num(s.tt22.tx[k])), num(s.tt22.gk), num(s.tt22.ck), num(s.tt22.tbm), s.tt22.notes.join('; ')]);
  return '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n';
}

/** Tải một tệp văn bản về máy (sổ điểm…). */
export function download(name: string, text: string | Blob, type = 'text/csv;charset=utf-8'): void {
  const url = URL.createObjectURL(typeof text === 'string' ? new Blob([text], {type}) : text);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Tên tệp an toàn: "So-diem-10A1-2026-12-02.csv". */
export function fileName(prefix: string, label: string, now = new Date()): string {
  const slug = label.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `${prefix}-${slug || 'lop'}-${d}.csv`;
}

/** Bài duyệt được bằng một chạm theo AI: AI đã chấm (không phải chỉ máy kiểm) và gợi ý một mức điểm. */
export function aiAcceptable(items: QueueItem[]): {submissionId: string; score: number}[] {
  return items.flatMap((it) => {
    const s = suggestScore(it.grade);
    return s === null ? [] : [{submissionId: it.submissionId, score: s}];
  });
}

/** Việc cần làm hôm nay, xếp theo mức gấp, để giáo viên nhìn một dòng là biết bắt đầu từ đâu. */
export function todos(ov: DeskOverview): {key: string; text: string; href: string}[] {
  const out: {key: string; text: string; href: string}[] = [];
  const pend = ov.classes.filter((c) => c.pending > 0);
  if (pend.length) out.push({key: 'grade', text: `Chấm ${ov.totals.pending} bài ở ${pend.map((c) => c.name).join(', ')}`, href: '/grading?tab=inbox'});
  const weak = ov.classes.filter((c) => c.weakKcs.length);
  if (weak.length) out.push({key: 'practice', text: `Giao phiếu luyện lỗ hổng cho ${weak.map((c) => `${c.name} (${c.weakKcs[0].label})`).join(', ')}`, href: `/desk?practice=${weak[0].consoleClassId}`});
  const support = ov.classes.filter((c) => c.needsSupport.length);
  if (support.length) out.push({key: 'support', text: `${ov.totals.needsSupport} học sinh cần hỗ trợ: ${support.map((c) => `${c.name} ${c.needsSupport.length}`).join(', ')}`, href: '/desk#support'});
  const idle = ov.classes.filter((c) => c.studentCount > 0 && c.runs === 0);
  if (idle.length) out.push({key: 'assign', text: `Chưa giao bài nào cho ${idle.map((c) => c.name).join(', ')}`, href: '/bank'});
  const empty = ov.classes.filter((c) => c.studentCount === 0);
  if (empty.length) out.push({key: 'roster', text: `Nhập danh sách học sinh cho ${empty.map((c) => c.name).join(', ')}`, href: '/classes'});
  return out;
}
