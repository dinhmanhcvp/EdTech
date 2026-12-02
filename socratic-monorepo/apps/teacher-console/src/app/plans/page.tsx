'use client';

import React, {useCallback, useEffect, useState} from 'react';
import {Plus} from 'lucide-react';
import {api} from '../../lib/api';
import {HubError, hub, type PlanBody, type PlanListItem} from '../../lib/hub';
import type {ClassInfo, SimEntry} from '../../lib/types';
import {ErrorNote, SectionTabs, Shell} from '../../components/Shell';
import {PlanEditor} from '../../components/PlanEditor';
import {PlanStart} from '../../components/PlanStart';

const SUBJECT: Record<string, string> = {MATH: 'Toán', PHYSICS: 'Vật lí', CHEMISTRY: 'Hóa học', BIOLOGY: 'Sinh học'};

function Plans() {
  const [plans, setPlans] = useState<PlanListItem[] | null>(null);
  const [current, setCurrent] = useState<string | null | undefined>(undefined); // undefined = chưa mở; null = giáo án mới
  // giáo án mới: đang chọn cách bắt đầu (starting) → mở trình soạn với bản nháp AI / mẫu / trang trắng (seed)
  const [starting, setStarting] = useState(false);
  const [seed, setSeed] = useState<{body: PlanBody | null; origin: 'ai' | 'template' | null; n: number}>({body: null, origin: null, n: 0});
  const [catalog, setCatalog] = useState<SimEntry[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPlans(await hub.plans());
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tải được giáo án.');
      setPlans([]);
    }
  }, []);
  useEffect(() => {
    // mở thẳng một giáo án từ trang soạn tiết / tổng quan: /plans?id=<mã>
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id) setCurrent(id);
    // mở giáo án mẫu từ Thư viện học liệu: /plans?template=<mã mẫu> → trình soạn với bản sao chưa lưu
    const template = params.get('template');
    if (!id && template)
      hub
        .planTemplate(template)
        .then((body) => (setSeed((s) => ({body, origin: 'template', n: s.n + 1})), setStarting(false), setCurrent(null)))
        .catch((e) => setError(e instanceof HubError ? e.message : 'Không mở được giáo án mẫu.'));
    void load();
    api.simCatalog().then(setCatalog).catch(() => setCatalog([]));
    api.classes().then(setClasses).catch(() => setClasses([]));
  }, [load]);

  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex items-center gap-3">
        <h1 className="flex-1 font-serif text-2xl font-medium tracking-tight">Giáo án theo mục</h1>
        <button data-testid="plan-new" onClick={() => (setCurrent(undefined), setStarting(true))} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700">
          <Plus className="h-4 w-4" /> Giáo án mới
        </button>
      </div>
      <p className="no-print text-sm text-stone-600">
        Mỗi giáo án chia thành phần: mục tiêu, kiến thức, công thức, bài tập, mô phỏng, câu hỏi nhanh. Gắn giáo án vào tiết ở trang soạn tiết: khi ghép bảng, mỗi phần thành một trang bảng dựng sẵn (đáp án và ghi chú riêng không lên bảng), câu hỏi nhanh gửi cho lớp bằng một chạm ở màn hình Đang dạy. Sau khi lớp học, AI đọc kết quả của lớp và gợi ý sửa từng phần.
      </p>
      <ErrorNote error={error} />
      <ul data-testid="plan-list" className="no-print flex flex-wrap gap-2">
        {plans === null && <li className="text-sm text-stone-500">Đang tải…</li>}
        {plans?.length === 0 && current === undefined && <li className="text-sm text-stone-500">Chưa có giáo án nào. Chọn một cách bắt đầu bên dưới.</li>}
        {plans?.map((p) => (
          <li key={p.id}>
            <button data-testid="plan-open" aria-pressed={current === p.id} onClick={() => (setStarting(false), setCurrent(p.id))} className="rounded-xl border border-rule bg-white px-3 py-2 text-left text-sm hover:bg-stone-50 aria-[pressed=true]:border-brand-500 aria-[pressed=true]:bg-brand-50">
              <span className="block font-semibold text-stone-900">{p.title}</span>
              <span className="text-xs text-stone-500">{SUBJECT[p.subject] ?? p.subject} · phiên bản {p.currentVersion}</span>
            </button>
          </li>
        ))}
      </ul>
      {(starting || (plans?.length === 0 && current === undefined)) && (
        <PlanStart
          onStart={(body, origin) => {
            setSeed((s) => ({body, origin, n: s.n + 1}));
            setStarting(false);
            setCurrent(null);
          }}
        />
      )}
      {current !== undefined && !starting && (
        <PlanEditor
          key={current ?? `new-${seed.n}`}
          planId={current}
          initial={current === null ? seed.body ?? undefined : undefined}
          origin={current === null ? seed.origin ?? undefined : undefined}
          catalog={catalog}
          classes={classes}
          onSaved={(id) => {
            setCurrent(id);
            void load();
          }}
          onDuplicated={(id) => {
            setCurrent(id);
            void load();
          }}
          onDeleted={() => {
            setCurrent(undefined);
            void load();
          }}
        />
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <SectionTabs section="teach" />
      <Plans />
    </Shell>
  );
}
