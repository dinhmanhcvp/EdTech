'use client';

import React from 'react';
import type {PlanBody, PlanItem} from '../lib/hub';
import type {SimEntry} from '../lib/types';
import {Formula} from './Formula';

const SUBJECT: Record<string, string> = {MATH: 'Toán', PHYSICS: 'Vật lí', CHEMISTRY: 'Hóa học', BIOLOGY: 'Sinh học'};
const LETTERS = 'ABCDEF';

function Item({it, catalog}: {it: PlanItem; catalog: SimEntry[]}) {
  if (it.type === 'formula')
    return (
      <li>
        <Formula latex={it.latex} />
        {it.caption ? ` — ${it.caption}` : ''}
      </li>
    );
  if (it.type === 'problem')
    return (
      <li>
        <b>Bài tập.</b> {it.text}
        {it.answer ? <i> (Đáp số: {it.answer})</i> : null}
      </li>
    );
  if (it.type === 'sim') return <li><b>Mô phỏng:</b> {catalog.find((c) => c.id === it.templateId)?.title ?? it.templateId}</li>;
  return (
    <li>
      <b>Câu hỏi nhanh.</b> {it.question}
      <ol className="ml-5 list-none">
        {it.options.map((o, k) => (
          <li key={k}>
            {LETTERS[k]}. {o}
            {it.correct === k ? ' ✓' : ''}
          </li>
        ))}
      </ol>
    </li>
  );
}

/**
 * Bản in của giáo án (kế hoạch bài dạy): chỉ hiện khi in (`.print-sheet` trong globals.css), có đáp án và ghi chú riêng vì là bản của
 * giáo viên. Trình bày theo tiến trình từng hoạt động: thời lượng, mục tiêu, nội dung, ghi chú.
 */
export function PlanPrint({body, catalog}: {body: PlanBody; catalog: SimEntry[]}) {
  const total = body.sections.reduce((n, s) => n + (s.minutes ?? 0), 0);
  const kcs = [...new Map(body.sections.flatMap((s) => s.kcs).map((k) => [k.id, k.label])).values()];
  return (
    <article data-testid="plan-print" className="print-sheet font-serif text-[12pt] leading-relaxed text-black">
      <h1 className="text-center text-[16pt] font-bold uppercase">Kế hoạch bài dạy</h1>
      <h2 className="text-center text-[14pt] font-bold">{body.title}</h2>
      <p className="text-center">
        Môn: {SUBJECT[body.subject] ?? body.subject}
        {total ? ` · Thời lượng: ${total} phút` : ''}
      </p>
      <h3 className="mt-4 font-bold">I. Mục tiêu</h3>
      <p className="font-bold">1. Về kiến thức</p>
      <ul className="ml-5 list-disc">
        {(body.objectives?.knowledge.trim() ? body.objectives.knowledge.split('\n').filter((l) => l.trim()) : body.sections.filter((s) => s.objective.trim()).map((s) => s.objective)).map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      {kcs.length > 0 && !body.objectives?.knowledge.trim() && <p>Kiến thức trọng tâm: {kcs.join('; ')}.</p>}
      <p className="font-bold">2. Về năng lực</p>
      <p className="whitespace-pre-wrap">{body.objectives?.competencies || '…'}</p>
      <p className="font-bold">3. Về phẩm chất</p>
      <p className="whitespace-pre-wrap">{body.objectives?.qualities || '…'}</p>
      <h3 className="mt-4 font-bold">II. Thiết bị dạy học và học liệu</h3>
      <p className="whitespace-pre-wrap">{body.equipment || `Bảng tương tác (trang bảng dựng sẵn từ giáo án)${body.sections.some((s) => s.items.some((i) => i.type === 'sim')) ? ', mô phỏng và thí nghiệm ảo' : ''}; thiết bị của học sinh để trả lời câu hỏi nhanh và nộp bài.`}</p>
      <h3 className="mt-4 font-bold">III. Tiến trình dạy học</h3>
      {body.sections.map((s, i) => (
        <section key={s.id} className="mt-2 break-inside-avoid">
          <h4 className="font-bold">
            Hoạt động {i + 1}: {s.title}
            {s.minutes ? ` (${s.minutes} phút)` : ''}
          </h4>
          <p><b>a) Mục tiêu:</b> {s.objective || '…'}</p>
          <p><b>b) Nội dung:</b> <span className="whitespace-pre-wrap">{s.content || ''}</span></p>
          {s.items.length > 0 && (
            <ul className="ml-5 list-disc">
              {s.items.map((it) => (
                <Item key={it.id} it={it} catalog={catalog} />
              ))}
            </ul>
          )}
          <p><b>c) Sản phẩm:</b> <span className="whitespace-pre-wrap">{s.product || 'Câu trả lời, bài làm của học sinh.'}</span></p>
          <p><b>d) Tổ chức thực hiện:</b></p>
          <ul className="ml-5 list-disc">
            {([['assign', 'Bước 1. Chuyển giao nhiệm vụ'], ['perform', 'Bước 2. Thực hiện nhiệm vụ'], ['report', 'Bước 3. Báo cáo, thảo luận'], ['conclude', 'Bước 4. Kết luận, nhận định']] as const).map(([k, label]) => (
              <li key={k}>{label}: {s.steps?.[k] || '…'}</li>
            ))}
          </ul>
          {s.note && <p className="whitespace-pre-wrap"><i>Ghi chú khi dạy:</i> {s.note}</p>}
        </section>
      ))}
    </article>
  );
}
