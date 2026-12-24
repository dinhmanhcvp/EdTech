/**
 * Gói tiết gửi lên trang quản lý (`PUT /api/v1/board/package`): dàn bài Vi bài giảng (chỉ những gì thật sự đã lên bảng) + số liệu
 * + giáo án đang mở. Máy chủ lưu theo giáo viên dạy tiết (mở lại buổi sau) và suy ra chủ đề cho luyện tập của học sinh lớp đó.
 */
import type {MicroLesson} from './microLesson';
import type {PackageInput} from './boardSession';

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function packageFromLesson(lesson: MicroLesson, opts: {title: string; planId?: string | null; pageCount?: number}): PackageInput {
  return {
    title: clip(opts.title.trim() || lesson.title, 160),
    outline: [...(lesson.focus?.length ? [{title: '★ Trọng tâm', moments: lesson.focus.map((f) => ({kind: 'formula' as const, label: clip(f.title, 200), ...(f.latex ? {detail: clip(f.latex, 400)} : {}), t: Math.round(f.t)}))}] : []), ...lesson.sections.slice(0, 24).map((s) => ({
      title: clip(s.title, 160),
      moments: s.moments.slice(0, 40).map((m) => ({kind: m.kind, label: clip(m.label, 200), ...(m.detail ? {detail: clip(m.detail, 400)} : {}), t: Math.max(0, Math.round(m.t))})),
    }))],
    stats: {
      formulas: lesson.stats.formulas, figures: lesson.stats.figures, sims: lesson.stats.sims, strokes: lesson.stats.strokes,
      ...(lesson.stats.texts ? {texts: lesson.stats.texts} : {}),
      durationMs: Math.max(0, Math.round(lesson.durationMs)),
      ...(opts.pageCount ? {pages: opts.pageCount} : {}),
    },
    ...(opts.planId ? {plan_id: opts.planId} : {}),
  };
}
