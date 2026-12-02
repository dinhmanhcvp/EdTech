'use client';

import React, {useEffect, useState} from 'react';
import {startTask} from '../lib/pilot';
import Link from 'next/link';
import {Presentation, X} from 'lucide-react';
import {HubError, hub, type Slide} from '../lib/hub';
import {useConsole} from './Shell';
import {AttachToPeriod} from './AttachToPeriod';

function SlideThumb({id, page, title}: {id: string; page: number; title: string}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    hub.pageBlobUrl(id, page).then(setSrc).catch(() => setSrc(null));
  }, [id, page]);
  return (
    <figure className="flex flex-col gap-1">
      <div className="aspect-video overflow-hidden rounded-lg border border-rule bg-stone-100">{src && <img src={src} alt={title} className="h-full w-full object-cover" />}</div>
      <figcaption className="truncate text-[11px] text-stone-500">{page + 1}. {title}</figcaption>
    </figure>
  );
}

/**
 * Giáo án đã lưu → slide trình chiếu 16:9 (tài nguyên "Slide" trong kho): trang tiêu đề, mục tiêu, ý chính + công thức từng phần,
 * mỗi bài tập / câu hỏi nhanh một slide (không có đáp án). Gắn vào tiết để mở trên bảng, phóng to và viết đè như slide tải lên.
 */
export function PlanSlides({planId, onClose}: {planId: string; onClose: () => void}) {
  const {periods, classes, reload} = useConsole();
  const [useAi, setUseAi] = useState(true);
  const [grade, setGrade] = useState('');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{id: string; slides: Slide[]; note?: string} | null>(null);
  const [error, setError] = useState<string | null>(null);

  const make = async () => {
    const end = startTask('slides_make');
    setBusy(true);
    setError(null);
    try {
      const r = await hub.planSlides(planId, useAi, grade);
      setOut({id: r.id, slides: r.slides, note: r.note});
      end(true, {slides: r.slides.length, ai: useAi});
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tạo được slide.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section data-testid="plan-slides" className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50/40 p-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Presentation className="h-4 w-4 text-brand-700" />
        <b className="text-stone-900">Làm slide trình chiếu từ giáo án</b>
        <label className="flex items-center gap-1 text-xs text-stone-700">
          <input data-testid="plan-slides-ai" type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> AI viết thêm ý chính cho từng phần
        </label>
        <select aria-label="Khối lớp" value={grade} onChange={(e) => setGrade(e.target.value)} className="rounded-lg border border-[#DCD9D0] bg-white px-2 py-1 text-xs">
          <option value="">Khối lớp…</option>
          {['10', '11', '12'].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
        </select>
        <button data-testid="plan-slides-make" disabled={busy} onClick={() => void make()} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">
          {busy ? 'Đang dựng slide…' : out ? 'Làm lại' : 'Tạo slide'}
        </button>
        <button aria-label="Đóng" onClick={onClose} className="ml-auto rounded-lg p-1 text-stone-500 hover:bg-white"><X className="h-4 w-4" /></button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">{error}</p>}
      {out && (
        <>
          {out.note && <p className="text-xs text-amber-800">{out.note}</p>}
          <p data-testid="plan-slides-done" className="text-xs text-stone-700">
            Đã lưu {out.slides.length} slide vào Kho tài nguyên. <Link href={`/resources/${out.id}`} className="font-semibold text-brand-700 underline">Mở slide</Link> · gắn vào tiết ở trang soạn tiết để chiếu trên bảng.
          </p>
          <AttachToPeriod resourceId={out.id} periods={periods} classes={classes} onAttached={reload} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {out.slides.map((s, i) => <SlideThumb key={i} id={out.id} page={i} title={s.title} />)}
          </div>
        </>
      )}
    </section>
  );
}
