'use client';

import React from 'react';
import {AlertTriangle, CheckCircle2, CircleDashed, XCircle} from 'lucide-react';
import type {GradeStep, StepGrade} from '../lib/hub';
import {Formula} from './Formula';

const STYLE: Record<GradeStep['status'], {cls: string; label: string; Icon: typeof CheckCircle2}> = {
  ok: {cls: 'border-emerald-200 bg-emerald-50 text-emerald-800', label: 'Đúng', Icon: CheckCircle2},
  error: {cls: 'border-rose-300 bg-rose-50 text-rose-800', label: 'Sai', Icon: XCircle},
  carry: {cls: 'border-amber-200 bg-amber-50 text-amber-800', label: 'Sai theo bước trước', Icon: AlertTriangle},
  warn: {cls: 'border-amber-200 bg-amber-50 text-amber-800', label: 'Cần xem', Icon: AlertTriangle},
  unchecked: {cls: 'border-stone-200 bg-stone-50 text-stone-600', label: 'Chưa kiểm', Icon: CircleDashed},
};

/** Dòng bài làm có vẻ là công thức (có dấu =, ^, \…) thì hiện bằng KaTeX, còn lại để nguyên chữ. */
const looksMath = (s: string) => /[=^\\_]/.test(s) && !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s);

/**
 * Kết quả AI chấm từng bước để giáo viên duyệt nhanh: mỗi dòng bài làm một ô màu (đúng / sai / sai theo bước trước / cần xem),
 * bước sai đầu tiên được đánh dấu "lỗi gốc" kèm giải thích và cách sửa. Bước máy đã kiểm chứng ghi rõ "máy kiểm".
 */
export function StepGradeView({grade, lines, pending}: {grade: StepGrade | null | undefined; lines: string[]; pending?: boolean}) {
  if (!grade?.steps?.length) {
    return (
      <div data-testid="step-grade-empty" className="flex flex-col gap-1">
        {lines.map((l, i) => (
          <div key={i} className="rounded-lg border border-stone-200 bg-white px-2 py-1 font-mono text-xs text-stone-700">{l}</div>
        ))}
        {grade?.summary && <p className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs text-violet-900"><b>AI:</b> {grade.summary}</p>}
        <p className="text-xs text-stone-500">{grade?.summary ? '' : pending ? 'AI đang chấm từng bước…' : lines.length ? 'Chưa có kết quả AI chấm từng bước.' : 'Chưa đọc được dòng nào từ ảnh. Gõ lại các dòng bài làm rồi bấm "Chấm lại".'}</p>
      </div>
    );
  }
  return (
    <div data-testid="step-grade" className="flex flex-col gap-1.5">
      {grade.summary && (
        <p className={`rounded-lg px-2.5 py-1.5 text-xs ${grade.status === 'OFFLINE' ? 'bg-stone-100 text-stone-600' : 'bg-violet-50 text-violet-900'}`}>
          <b>{grade.status === 'OFFLINE' ? 'Máy kiểm' : 'AI'}:</b> {grade.summary}
        </p>
      )}
      <ol className="flex flex-col gap-1">
        {grade.steps.map((s) => {
          const st = STYLE[s.status] ?? STYLE.warn;
          const root = grade.first_error === s.index;
          return (
            <li key={s.index} data-testid="step" data-status={s.status} className={`rounded-lg border px-2.5 py-1.5 text-xs ${st.cls} ${root ? 'ring-2 ring-rose-400' : ''}`}>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 w-5 shrink-0 text-right font-mono text-[10px] opacity-70">{s.index + 1}</span>
                <st.Icon aria-label={st.label} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="min-w-0 flex-1 text-stone-900">{looksMath(s.latex) ? <Formula latex={s.latex} /> : s.latex}</span>
                {root && <span className="shrink-0 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">lỗi gốc</span>}
                {s.source === 'machine' && <span className="shrink-0 rounded border border-current px-1 text-[10px]">máy kiểm</span>}
              </div>
              {(s.status !== 'ok' && (s.title || s.explain || s.fix || s.corrected)) && (
                <div className="ml-7 mt-1 flex flex-col gap-0.5">
                  {s.title && <b>{s.title}</b>}
                  {s.explain && <span>{s.explain}</span>}
                  {s.fix && <span><b>Sửa:</b> {s.fix}</span>}
                  {s.corrected && <span className="font-mono"><b className="font-sans">Đúng là:</b> {s.corrected}</span>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
