/**
 * Chấm theo bước và xác nhận ký tự phân vân: phần thuần (không giao diện) để dùng chung cho mọi chức năng nhận diện.
 */
import type { ConvertResult } from './inkConvert';
import { imagePointToBoard } from './isolatedExporter';
import { apiBase } from './apiBase';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Uncertain {
  line: number;
  token: string;
  alternatives: string[];
  /** vị trí trong ảnh gửi AI, tỉ lệ 0..1 */
  x: number;
  y: number;
}

/** Chọn một phương án cho ký tự phân vân: thay lần xuất hiện đầu tiên của ký tự trong dòng đó (latex và text), rồi bỏ mục này. */
export function applyPick(r: ConvertResult, idx: number, choice: string): ConvertResult {
  const u = r.uncertain?.[idx];
  if (!u) return r;
  const swap = (s: string) => (choice !== u.token && s.includes(u.token) ? s.replace(u.token, choice) : s);
  return {
    ...r,
    lines: r.lines.map((l, i) => (i === u.line ? { ...l, latex: swap(l.latex), text: swap(l.text) } : l)),
    uncertain: (r.uncertain ?? []).filter((_, i) => i !== idx),
  };
}

/** Vị trí (tọa độ bảng) để đặt thanh chọn: ngay dưới ký tự phân vân. */
export const uncertainBoardPos = (bbox: Box, u: Uncertain) => imagePointToBoard(bbox, u.x, u.y);

/** Hộp (tọa độ bảng) của dòng i: theo y0,y1 do AI trả; không có thì chia đều chiều cao vùng quét theo số dòng. */
export function lineBox(bbox: Box, r: ConvertResult, i: number): Box {
  const l = r.lines[i];
  if (l?.bbox) return { x0: bbox.x0, x1: bbox.x1, y0: l.bbox.y0 - 4, y1: l.bbox.y1 + 4 }; // bộ đọc cục bộ: vùng nét thật của dòng
  if (l?.y0 !== undefined && l?.y1 !== undefined) {
    const a = imagePointToBoard(bbox, 0, l.y0);
    const b = imagePointToBoard(bbox, 1, l.y1);
    return { x0: bbox.x0, x1: bbox.x1, y0: Math.max(bbox.y0 - 4, a.y), y1: Math.min(bbox.y1 + 4, b.y) };
  }
  const n = Math.max(1, r.lines.length);
  const h = (bbox.y1 - bbox.y0) / n;
  return { x0: bbox.x0, x1: bbox.x1, y0: bbox.y0 + h * i, y1: bbox.y0 + h * (i + 1) };
}

export type StepStatus = 'ok' | 'error' | 'carry' | 'warn' | 'unchecked';

export interface GradeStep {
  index: number;
  latex: string;
  status: StepStatus;
  kind: string;
  title: string;
  explain: string;
  fix: string;
  /** dòng đúng, chỉ dành cho giáo viên ở trang quản lý; trên bảng không hiện để học sinh tự sửa */
  corrected: string;
  source: 'machine' | 'ai' | 'none';
  /** câu hỏi Socratic dẫn từng bước, không nêu kết quả đúng */
  ask?: string[];
  /** lí thuyết, công thức cần dùng */
  theory?: string[];
  /** dòng chép đề, dòng mở đầu: không tính vào số dòng đúng */
  neutral?: boolean;
}

/** Một ý của bài (a, b, c…); bài không chia ý thì có đúng một phần tử với label rỗng. */
export interface GradePart {
  label: string;
  from: number;
  to: number;
  status: StepStatus;
  right: number;
  total: number;
  first_error: number | null;
  note: string;
}

export interface GradeResult {
  status: 'GRADED' | 'OFFLINE';
  subject: string;
  final_correct: boolean | null;
  summary: string;
  first_error: number | null;
  steps: GradeStep[];
  parts?: GradePart[];
}

/** Kết quả gộp của cả bài để hiện trên một thẻ. */
export function overall(r: GradeResult): { tone: 'ok' | 'error' | 'warn' | 'unchecked'; text: string } {
  const parts = r.parts ?? [];
  const n = parts.length;
  const right = parts.filter((p) => p.status === 'ok').length;
  const count = n > 1 ? `đúng ${right}/${n} ý` : parts[0]?.total ? `đúng ${parts[0].right}/${parts[0].total} dòng` : '';
  const tail = count ? ` · ${count}` : '';
  if (r.first_error !== null || r.final_correct === false) return { tone: 'error', text: `Cả bài chưa đúng${tail}` };
  if (r.steps.some((s) => s.status === 'warn') || parts.some((p) => p.status === 'warn')) return { tone: 'warn', text: `Cả bài cần bổ sung${tail}` };
  if (r.final_correct || (n > 0 && right === n)) return { tone: 'ok', text: `Cả bài đúng${tail}` };
  return { tone: 'unchecked', text: `Chưa thấy chỗ sai${tail}` };
}

const keyOf = (name: string) => (typeof window !== 'undefined' ? window.localStorage.getItem(name) || '' : '').replace(/[\r\n]+/g, ',').replace(/[,;\s]+/g, ',').replace(/^,|,$/g, '').trim();

/** Gửi các dòng bài làm (LaTeX đã xác nhận) cho máy chủ chấm theo từng bước. null nếu không gọi được. */
export async function gradeSteps(lines: string[], subject?: string, doFetch: typeof fetch = fetch, ctx?: { problem?: string; figure?: string; machineOnly?: boolean }): Promise<GradeResult | null> {
  const g = keyOf('gemini_api_key');
  const o = keyOf('openrouter_api_key');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (g) headers['x-gemini-api-key'] = g;
  if (o) headers['x-openrouter-api-key'] = o;
  try {
    const r = await doFetch(`${apiBase()}/api/v1/canvas/grade-steps`, { method: 'POST', headers, body: JSON.stringify({ lines: lines.map((latex) => ({ latex })), subject, problem: ctx?.problem || undefined, figure: ctx?.figure || undefined, machine_only: ctx?.machineOnly || undefined }) });
    return r.ok ? ((await r.json()) as GradeResult) : null;
  } catch {
    return null;
  }
}
