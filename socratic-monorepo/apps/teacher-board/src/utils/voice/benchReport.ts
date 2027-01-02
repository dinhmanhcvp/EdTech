/** Tổng hợp và bản chữ kết quả của trang đo nhận giọng nói (`/voice-bench`). Thuần hàm để kiểm thử. */
import {BENCH_SENTENCES, GENERAL_SENTENCES, type BenchSentence} from './benchScore';

export type Which = 'chrome' | 'server';
export type SetId = 'general' | 'lever';
export interface BenchRow {
  which: Which;
  set: SetId;
  i: number;
  heard: string;
  /** tỉ lệ lỗi từ có dấu / bỏ dấu */
  wer: number;
  werNoTone: number;
  words: number;
  /** câu đòn bẩy: mọi số hiểu đúng (null: câu không chấm số) */
  numbersOk: boolean | null;
  detail: string;
  firstMs: number | null;
  totalMs: number;
  error?: string;
  /** nhật ký sự kiện của bộ nhận giọng: "ms sự kiện" */
  trace?: string;
}

export const SETS: Record<SetId, {label: string; list: BenchSentence[]}> = {
  general: {label: 'Câu trên lớp', list: GENERAL_SENTENCES},
  lever: {label: 'Đòn bẩy (số)', list: BENCH_SENTENCES},
};
export const BENCH_STORE = 'voice_bench_rows';
/** ngừng nói chừng này (chữ không đổi) thì tự chốt câu */
export const BENCH_QUIET_MS = 2500;
export const BENCH_MAX_MS = 30000;

const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);
export const pct = (x: number) => `${Math.round(100 * x)}%`;

export function benchSummary(rows: BenchRow[], which: Which) {
  const rs = rows.filter((r) => r.which === which);
  const words = rs.reduce((s, r) => s + r.words, 0) || 1;
  const nums = rs.filter((r) => r.numbersOk !== null);
  return {
    n: rs.length,
    wer: rs.length ? rs.reduce((s, r) => s + r.wer * r.words, 0) / words : null,
    werNoTone: rs.length ? rs.reduce((s, r) => s + r.werNoTone * r.words, 0) / words : null,
    numbers: nums.length ? {ok: nums.filter((r) => r.numbersOk).length, n: nums.length} : null,
    first: median(rs.map((r) => r.firstMs).filter((x): x is number => x !== null)),
    errors: rs.filter((r) => r.error).length,
  };
}

/** bản chữ để thầy cô chép / chia sẻ cho người phân tích */
export function benchReport(rows: BenchRow[], env: {ua: string; server: string}): string {
  const lines = [`Đo nhận giọng nói — ${new Date().toLocaleString('vi-VN')}`, `Thiết bị: ${env.ua}`, `Máy chủ: ${env.server}`, ''];
  for (const w of ['chrome', 'server'] as Which[]) {
    const s = benchSummary(rows, w);
    if (!s.n) continue;
    lines.push(`[${w === 'chrome' ? 'Trình duyệt' : 'Máy chủ (AI Engine)'}] ${s.n} câu · lỗi từ ${pct(s.wer!)} (bỏ dấu ${pct(s.werNoTone!)})${s.numbers ? ` · đúng số ${s.numbers.ok}/${s.numbers.n}` : ''}${s.first !== null ? ` · chữ đầu ${s.first} ms` : ''}${s.errors ? ` · ${s.errors} lần lỗi` : ''}`);
  }
  lines.push('');
  for (const r of rows) {
    const ref = SETS[r.set].list[r.i]?.text ?? '';
    lines.push(`${r.which === 'chrome' ? 'TD' : 'SV'} ${r.set === 'general' ? 'C' : 'Đ'}${r.i + 1} · lỗi ${pct(r.wer)} (bỏ dấu ${pct(r.werNoTone)})${r.numbersOk === null ? '' : r.numbersOk ? ' · số đúng' : ` · số sai: ${r.detail}`}${r.error ? ` · lỗi ${r.error}` : ''}`);
    lines.push(`  mẫu: ${ref}`);
    lines.push(`  nghe: ${r.heard || '(không có)'}`);
    if (r.trace && (!r.heard || r.error)) lines.push(`  nhật ký: ${r.trace}`);
  }
  return lines.join('\n');
}
