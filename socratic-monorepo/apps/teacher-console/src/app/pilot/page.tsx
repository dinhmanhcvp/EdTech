'use client';

import React, {useEffect, useState} from 'react';
import Link from 'next/link';
import {ErrorNote, Shell} from '../../components/Shell';
import {HubError, hubFetch} from '../../lib/hub';

type Report = {tasks: {task: string; label: string; count: number; abandoned: number; medianS: number | null; p90S: number | null}[]; feedback: {page: string; rating: number | null; text: string; at: number}[]; avgRating: number | null};

/** Số liệu thử nghiệm của chính giáo viên: mỗi việc mất bao lâu (trung vị, chậm nhất 10%), bỏ dở bao nhiêu lần, góp ý đã gửi. */
function Pilot() {
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    hubFetch<Report>('GET', '/pilot/report').then(setR).catch((e) => setError(e instanceof HubError ? e.message : 'Không tải được.'));
  }, []);
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="font-serif text-2xl font-medium tracking-tight">Số liệu thử nghiệm của tôi</h1>
      <p className="text-sm text-stone-600">Hệ thống chỉ ghi thời gian thầy cô làm từng việc (không ghi bài làm hay tên học sinh) để so với cách làm thủ công. Góp ý qua nút "Góp ý" ở góc màn hình.</p>
      <p className="text-xs text-stone-500">Bảng thành công bao nhiêu ở từng việc: <Link href="/chat-luong" className="underline">Chất lượng bảng</Link>.</p>
      <ErrorNote error={error} />
      {r && (
        <table data-testid="pilot-table" className="rounded-2xl bg-white text-sm shadow-card">
          <thead className="text-xs text-stone-500"><tr><th className="p-2 text-left">Việc</th><th>Số lần</th><th>Trung vị</th><th>Chậm nhất 10%</th><th>Bỏ dở</th></tr></thead>
          <tbody>
            {r.tasks.map((t) => (
              <tr key={t.task} className="border-t border-rule text-center">
                <td className="p-2 text-left">{t.label}</td><td>{t.count}</td><td>{t.medianS ?? '—'} s</td><td>{t.p90S ?? '—'} s</td><td>{t.abandoned}</td>
              </tr>
            ))}
            {r.tasks.length === 0 && <tr><td colSpan={5} className="p-3 text-stone-500">Chưa có số liệu.</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Pilot />
    </Shell>
  );
}
