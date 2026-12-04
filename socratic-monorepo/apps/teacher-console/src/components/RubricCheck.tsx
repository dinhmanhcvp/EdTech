'use client';

import React, {useEffect, useState} from 'react';
import {Check} from 'lucide-react';
import type {RubricItem, StepGrade} from '../lib/hub';

const fmt = (x: number) => (Math.round(x * 100) / 100).toString().replace('.', ',');

/** Điểm đạt theo các ý đã tích, quy về thang 0–1 của câu. */
export const rubricScore = (rubric: RubricItem[], met: boolean[]) => {
  const total = rubric.reduce((n, r) => n + r.points, 0);
  return total ? Math.round((rubric.reduce((n, r, i) => n + (met[i] ? r.points : 0), 0) / total) * 10000) / 10000 : 0;
};

/**
 * Chấm theo biểu điểm: mỗi ý một ô tích kèm điểm; AI đã đánh dấu sẵn (kèm ghi chú) nhưng giáo viên quyết. Điểm duyệt = tổng ý đạt,
 * nên phụ huynh hỏi lại là chỉ ra được ý nào thiếu.
 */
export function RubricCheck({rubric, grade, busy, onReview}: {rubric: RubricItem[]; grade?: StepGrade | null; busy?: boolean; onReview: (score: number) => void}) {
  const fromAi = () => rubric.map((_, i) => grade?.rubric?.[i]?.met === true);
  const [met, setMet] = useState<boolean[]>(fromAi);
  useEffect(() => setMet(fromAi()), [grade]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = rubric.reduce((n, r) => n + r.points, 0);
  const got = rubric.reduce((n, r, i) => n + (met[i] ? r.points : 0), 0);
  return (
    <div data-testid="rubric-check" className="flex flex-col gap-1 rounded-xl border border-rule bg-white p-2 text-xs">
      <b className="text-stone-800">Biểu điểm {grade?.rubric ? '(AI đã đánh dấu, thầy cô sửa nếu cần)' : ''}</b>
      {rubric.map((r, i) => (
        <label key={i} className="flex items-start gap-2 rounded-lg px-1 py-1 hover:bg-stone-50">
          <input data-testid="rubric-item" type="checkbox" checked={!!met[i]} onChange={() => setMet(met.map((v, k) => (k === i ? !v : v)))} className="mt-0.5 h-4 w-4" />
          <span className="min-w-0 flex-1 text-stone-800">
            {r.step}
            {grade?.rubric?.[i]?.note && <span className="block text-stone-500">AI: {grade.rubric[i].note}</span>}
          </span>
          <span className="shrink-0 font-mono text-stone-600">{fmt(r.points)} đ</span>
        </label>
      ))}
      <button data-testid="rubric-review" disabled={busy} onClick={() => onReview(rubricScore(rubric, met))} className="mt-1 flex items-center justify-center gap-1 self-start rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white disabled:opacity-40">
        <Check className="h-3.5 w-3.5" /> Duyệt theo biểu điểm: {fmt(got)}/{fmt(total)} đ
      </button>
    </div>
  );
}
