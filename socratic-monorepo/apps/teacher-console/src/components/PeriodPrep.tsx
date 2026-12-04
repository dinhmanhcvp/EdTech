'use client';

import React, {useEffect, useMemo, useState} from 'react';
import {Save, X} from 'lucide-react';
import Link from 'next/link';
import type {PeriodInput} from '../lib/api';
import {fromLocalInput, periodInput, toLocalInput} from '../lib/periods';
import type {PlanListItem, ResourceItem} from '../lib/hub';
import type {ClassInfo, LessonMeta, Period, SimEntry} from '../lib/types';
import {BookShelf, SUBJECT_HUE, SUBJECT_LABEL, subjectFromText, type Book} from './BookShelf';

interface Props {
  period: Period;
  classes: ClassInfo[];
  lessons: LessonMeta[];
  disabled?: boolean;
  onSave: (input: PeriodInput) => Promise<void> | void;
  /** lưu các chỉnh sửa hiện có rồi bắt đầu tiết (chỉ hiện khi tiết chưa diễn ra) */
  onStart?: (input: PeriodInput) => Promise<void> | void;
  /** ngân hàng tài nguyên, giáo án và danh mục mô phỏng (không tải được thì để trống, phần còn lại vẫn soạn được) */
  resources?: ResourceItem[];
  plans?: PlanListItem[];
  catalog?: SimEntry[];
}

const toInput = (p: Period): PeriodInput => periodInput(p);
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const KIND: Record<string, string> = {slides: 'Slide', exercise: 'Bài tập', exam: 'Đề'};
const MAX_SIMS = 12;
const SHELF_TABS = [{key: 'lesson', label: 'Bài soạn', testId: 'prep-shelf-tab-lesson'}, {key: 'slides', label: 'Slide'}, {key: 'exercise', label: 'Bài tập'}, {key: 'exam', label: 'Đề'}];

/**
 * Chuẩn bị tiết: tên, lớp, bài soạn sẽ nạp lên bảng, mục tiêu, ghi chú riêng của giáo viên, và các đề thu bài đã chuẩn bị sẵn
 * (mỗi dòng một đề; trong lúc dạy bấm một lần là gửi cho cả lớp).
 */
export function PeriodPrep({period, classes, lessons, disabled, onSave, onStart, resources = [], plans = [], catalog = []}: Props) {
  const [f, setF] = useState<PeriodInput>(toInput(period));
  const [promptText, setPromptText] = useState(period.prompts.join('\n'));
  const [saved, setSaved] = useState(false);
  const [simQuery, setSimQuery] = useState('');
  const books = useMemo<Book[]>(
    () => [
      ...lessons.map((l): Book => ({id: l.id, title: l.title, tag: `Bài soạn · ${l.folder || 'Chưa xếp thư mục'}`, meta: `${l.page_count} trang`, hue: SUBJECT_HUE[subjectFromText(l.folder)], group: 'lesson', search: `${l.title} ${l.folder}`.toLowerCase()})),
      ...resources.map((r): Book => ({id: r.id, title: r.title, tag: `${KIND[r.kind] ?? r.kind} · ${SUBJECT_LABEL[r.subject] ?? r.subject}`, meta: `${r.pageCount} trang`, hue: SUBJECT_HUE[r.subject] ?? SUBJECT_HUE.OTHER, group: r.kind, search: r.title.toLowerCase()})),
    ],
    [lessons, resources],
  );

  useEffect(() => {
    setF(toInput(period));
    setPromptText(period.prompts.join('\n'));
  }, [period]);

  const cls = classes.find((c) => c.id === f.class_id);
  const field = 'rounded-lg border border-[#DCD9D0] bg-white px-3 py-2 text-sm text-stone-900 disabled:bg-stone-50';
  const label = 'flex flex-col gap-0.5 text-xs text-stone-500';
  const build = (): PeriodInput => ({...f, prompts: promptText.split('\n').map((s) => s.trim()).filter(Boolean)});

  return (
    <form
      data-testid="period-prep"
      onSubmit={async (e) => {
        e.preventDefault();
        await onSave(build());
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }}
      className="grid gap-3 rounded-2xl border border-rule bg-white shadow-card p-4 sm:grid-cols-2"
    >
      <label className={`${label} sm:col-span-2`}>
        Tên tiết
        <input data-testid="prep-title" className={field} value={f.title} onChange={(e) => setF({...f, title: e.target.value})} maxLength={160} required disabled={disabled} />
      </label>
      <label className={label}>
        Lớp
        <select data-testid="prep-class" className={field} value={f.class_id ?? ''} onChange={(e) => setF({...f, class_id: e.target.value || null})} disabled={disabled}>
          <option value="">(chưa chọn)</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Giờ dạy dự kiến (để xếp tiết kế tiếp)
        <input data-testid="prep-when" type="datetime-local" className={field} value={toLocalInput(f.scheduled_at)} onChange={(e) => setF({...f, scheduled_at: fromLocalInput(e.target.value)})} disabled={disabled} />
      </label>
      {cls && (cls.notes || cls.size > 0) && (
        <div data-testid="prep-class-context" className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600 sm:col-span-2">
          <b>{cls.name}</b>
          {cls.size ? ` · ${cls.size} học sinh` : ''}
          {cls.notes ? ` — ${cls.notes}` : ''}
        </div>
      )}
      <label className={`${label} sm:col-span-2`}>
        Mục tiêu tiết học
        <textarea data-testid="prep-goals" className={field} rows={2} value={f.goals} onChange={(e) => setF({...f, goals: e.target.value})} maxLength={3000} disabled={disabled} placeholder="Học sinh cần hiểu/làm được gì sau tiết này?" />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Đề thu bài chuẩn bị sẵn (mỗi dòng một đề)
        <textarea data-testid="prep-prompts" className={`${field} font-mono`} rows={3} value={promptText} onChange={(e) => setPromptText(e.target.value)} disabled={disabled} placeholder={'Giải phương trình x² − 5x + 6 = 0\nVẽ đồ thị y = x² − 4'} />
      </label>
      <fieldset data-testid="prep-resources" className="flex flex-col gap-1 sm:col-span-2" disabled={disabled}>
        <legend className="mb-1 text-xs text-stone-500">Chọn từ kệ: bài soạn nạp lên bảng (chọn một) và tài nguyên mở sẵn (chọn nhiều)</legend>
        <BookShelf
          testId="prep-shelf"
          books={books}
          tabs={SHELF_TABS}
          searchPlaceholder="Tìm bài, slide, đề…"
          emptyAll="Chưa có bài soạn hay tài nguyên. Tải lên ở mục Tài nguyên."
          marked={[...(f.lesson_id ? [f.lesson_id] : []), ...(f.resource_ids ?? [])]}
          actions={(b) => {
            const on = b.id === f.lesson_id || (f.resource_ids ?? []).includes(b.id);
            const lesson = b.group === 'lesson';
            const toggle = () => (lesson ? setF({...f, lesson_id: on ? null : b.id}) : setF({...f, resource_ids: on ? (f.resource_ids ?? []).filter((x) => x !== b.id) : [...(f.resource_ids ?? []), b.id]}));
            return (
              <button type="button" data-testid={`prep-pick-${b.id}`} aria-pressed={on} disabled={disabled} onClick={toggle} className="rounded-lg border border-brand-600 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 aria-[pressed=true]:bg-brand-600 aria-[pressed=true]:text-white disabled:opacity-40">
                {on ? 'Bỏ khỏi tiết' : lesson ? 'Nạp lên bảng' : 'Mở sẵn trên bảng'}
              </button>
            );
          }}
        />
      </fieldset>
      <div data-testid="prep-sims" className="flex flex-col gap-1 sm:col-span-2">
        <span className="text-xs text-stone-500">Mô phỏng định mở (bảng mở bằng một chạm)</span>
        {(f.sims ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1">
            {(f.sims ?? []).map((id) => (
              <span key={id} data-testid="prep-sim-chip" className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-800">
                {catalog.find((c) => c.id === id)?.title ?? id}
                {!disabled && (
                  <button type="button" aria-label="Bỏ mô phỏng" onClick={() => setF({...f, sims: (f.sims ?? []).filter((x) => x !== id)})} className="rounded-full hover:bg-brand-100">
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
        {!disabled && catalog.length > 0 && (f.sims ?? []).length < MAX_SIMS && (
          <>
            <input data-testid="prep-sim-search" className={field} value={simQuery} onChange={(e) => setSimQuery(e.target.value)} placeholder="Tìm mô phỏng: con lắc, quang hợp, thí nghiệm…" />
            {fold(simQuery.trim()).length >= 2 && (
              <ul className="max-h-48 overflow-y-auto rounded-lg border border-[#DCD9D0] bg-white">
                {catalog
                  .filter((c) => !(f.sims ?? []).includes(c.id) && fold(c.title).includes(fold(simQuery.trim())))
                  .slice(0, 8)
                  .map((c) => (
                    <li key={c.id}>
                      <button type="button" data-testid={`prep-sim-add-${c.id}`} onClick={() => (setF({...f, sims: [...(f.sims ?? []), c.id]}), setSimQuery(''))} className="w-full px-3 py-1.5 text-left text-sm hover:bg-stone-50">
                        {c.title}
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </>
        )}
      </div>
      <label className={`${label} sm:col-span-2`}>
        <span>
          Giáo án theo mục: khi ghép, mỗi phần của giáo án thành một trang bảng dựng sẵn (không gắn bài soạn thì bảng mở đúng các trang này)
          {f.plan_id && (
            <Link data-testid="prep-plan-open" href={`/plans?id=${f.plan_id}`} className="ml-2 font-medium text-brand-600 underline">
              Mở giáo án
            </Link>
          )}
        </span>
        <select data-testid="prep-plan" className={field} value={f.plan_id ?? ''} onChange={(e) => setF({...f, plan_id: e.target.value || null})} disabled={disabled}>
          <option value="">(không dùng giáo án)</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
      <label className={`${label} sm:col-span-2`}>
        Ghi chú riêng (chỉ bạn thấy)
        <textarea data-testid="prep-notes" className={field} rows={3} value={f.notes} onChange={(e) => setF({...f, notes: e.target.value})} maxLength={6000} disabled={disabled} placeholder="Lưu ý khi dạy, câu hỏi gợi mở, lỗi sai thường gặp…" />
      </label>
      {!disabled && (
        <div className="flex items-center gap-2 sm:col-span-2">
          <button data-testid="prep-save" disabled={!f.title.trim()} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-40">
            <Save className="h-4 w-4" /> Lưu chuẩn bị
          </button>
          {onStart && (
            <button type="button" data-testid="prep-start" disabled={!f.title.trim()} onClick={() => void onStart(build())} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">
              Bắt đầu tiết
            </button>
          )}
          {onStart && (
            <a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/pair`} data-testid="prep-pair" className="text-xs text-brand-700 underline" title="Bảng ở lớp đang hiện mã chờ + QR: quét bằng điện thoại để nhận bảng cho tiết này">
              Bảng đang hiện QR? Nhận bảng
            </a>
          )}
          {saved && (
            <span data-testid="prep-saved" role="status" className="text-xs text-emerald-700">
              Đã lưu.
            </span>
          )}
        </div>
      )}
    </form>
  );
}
