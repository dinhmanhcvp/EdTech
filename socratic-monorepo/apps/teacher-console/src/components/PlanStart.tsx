'use client';

import React, {useEffect, useState} from 'react';
import {BookCopy, FilePlus2, Sparkles} from 'lucide-react';
import {HubError, hub, type PlanBody, type PlanTemplate, type Subject} from '../lib/hub';

const SUBJECTS: [Subject, string][] = [['MATH', 'Toán'], ['PHYSICS', 'Vật lí'], ['CHEMISTRY', 'Hóa học'], ['BIOLOGY', 'Sinh học']];
const SUBJECT: Record<string, string> = Object.fromEntries(SUBJECTS);
const card = 'flex flex-col gap-2 rounded-2xl border border-rule bg-white p-4 shadow-card';
const field = 'rounded-lg border border-[#DCD9D0] bg-white px-3 py-2 text-sm';

/**
 * Ba cách bắt đầu một giáo án: AI soạn nháp từ tên bài, lấy một giáo án mẫu soạn sẵn, hoặc trang trắng.
 * Cả nháp AI lẫn mẫu đều chỉ mở trong trình soạn (chưa lưu): giáo viên đọc, sửa rồi mới bấm "Tạo giáo án".
 */
export function PlanStart({onStart}: {onStart: (body: PlanBody | null, origin: 'ai' | 'template' | null) => void}) {
  const [templates, setTemplates] = useState<PlanTemplate[] | null>(null);
  const [filter, setFilter] = useState<Subject | ''>('');
  const [f, setF] = useState({title: '', subject: 'MATH' as Subject, grade: '10', minutes: 45, request: ''});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hub.planTemplates().then(setTemplates).catch(() => setTemplates([]));
  }, []);

  const draft = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    setError(null);
    try {
      const r = await hub.draftPlan({...f, title: f.title.trim(), request: f.request.trim()});
      if (r.body) onStart(r.body, 'ai');
      else setNote(r.note ?? 'AI chưa soạn được bản nháp.');
    } catch (err) {
      setError(err instanceof HubError ? err.message : 'Không gọi được AI.');
    } finally {
      setBusy(false);
    }
  };

  const use = async (id: string) => {
    setError(null);
    try {
      onStart(await hub.planTemplate(id), 'template');
    } catch (err) {
      setError(err instanceof HubError ? err.message : 'Không mở được giáo án mẫu.');
    }
  };

  const shown = (templates ?? []).filter((t) => !filter || t.subject === filter);
  return (
    <div data-testid="plan-start" className="no-print grid gap-3 lg:grid-cols-2">
      <form onSubmit={draft} data-testid="draft-form" className={card}>
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-violet-800">
          <Sparkles className="h-4 w-4" /> AI soạn nháp từ tên bài
        </h2>
        <p className="text-xs text-stone-500">AI dựng khung 3–5 phần (khởi động, hình thành kiến thức, luyện tập, vận dụng) kèm công thức, bài tập, câu hỏi nhanh và mô phỏng phù hợp. Đây là bản nháp: bạn đọc, sửa rồi mới lưu.</p>
        <input data-testid="draft-title" className={field} value={f.title} onChange={(e) => setF({...f, title: e.target.value})} placeholder="Tên bài, ví dụ: Định luật bảo toàn động lượng" maxLength={160} required />
        <div className="grid grid-cols-3 gap-2">
          <select data-testid="draft-subject" aria-label="Môn" className={field} value={f.subject} onChange={(e) => setF({...f, subject: e.target.value as Subject})}>
            {SUBJECTS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select data-testid="draft-grade" aria-label="Lớp" className={field} value={f.grade} onChange={(e) => setF({...f, grade: e.target.value})}>
            {['10', '11', '12'].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
          </select>
          <select data-testid="draft-minutes" aria-label="Thời lượng" className={field} value={f.minutes} onChange={(e) => setF({...f, minutes: Number(e.target.value)})}>
            {[45, 90].map((m) => <option key={m} value={m}>{m} phút</option>)}
          </select>
        </div>
        <textarea data-testid="draft-request" className={field} rows={2} value={f.request} onChange={(e) => setF({...f, request: e.target.value})} placeholder="Yêu cầu thêm (không bắt buộc): lớp còn yếu phần nào, muốn nhiều bài tập thực tế…" maxLength={600} />
        <button data-testid="draft-submit" disabled={busy || !f.title.trim()} className="flex items-center gap-1.5 self-start rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-40">
          <Sparkles className="h-4 w-4" /> {busy ? 'AI đang soạn (khoảng nửa phút)…' : 'Soạn nháp'}
        </button>
        {note && <p data-testid="draft-note" role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{note}</p>}
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
        <button type="button" data-testid="start-blank" onClick={() => onStart(null, null)} className="mt-auto flex items-center gap-1.5 self-start rounded-lg border border-rule px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50">
          <FilePlus2 className="h-4 w-4" /> Hoặc soạn từ trang trắng
        </button>
      </form>

      <section className={card}>
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-stone-800">
          <BookCopy className="h-4 w-4" /> Thư viện giáo án mẫu
        </h2>
        <p className="text-xs text-stone-500">Giáo án soạn sẵn theo chương trình, đủ mục tiêu, công thức, bài tập có đáp số, câu hỏi nhanh và mô phỏng. Lấy về là bản của riêng bạn, sửa tùy ý.</p>
        <div className="flex flex-wrap gap-1">
          {([['', 'Tất cả'], ...SUBJECTS] as [Subject | '', string][]).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className="rounded-full border border-rule px-2.5 py-0.5 text-xs text-stone-600 aria-[pressed=true]:border-ink aria-[pressed=true]:bg-ink aria-[pressed=true]:text-white">
              {v}
            </button>
          ))}
        </div>
        <ul data-testid="template-list" className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
          {templates === null && <li className="text-xs text-stone-500">Đang tải…</li>}
          {templates && shown.length === 0 && <li className="text-xs text-stone-500">Chưa có giáo án mẫu cho môn này.</li>}
          {shown.map((t) => (
            <li key={t.id} data-testid="template-item" className="flex items-center gap-2 rounded-lg border border-rule px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-stone-900">{t.title}</div>
                <div className="text-[11px] text-stone-500">{SUBJECT[t.subject] ?? t.subject} {t.grade} · {t.sections} phần · {t.minutes} phút</div>
              </div>
              <button type="button" data-testid="template-use" onClick={() => void use(t.id)} className="shrink-0 rounded-lg border border-brand-600 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                Dùng mẫu
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
