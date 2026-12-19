'use client';

import React, {useEffect, useState} from 'react';
import Link from 'next/link';
import {ErrorNote, Shell} from '../../components/Shell';
import {HubError, hubFetch} from '../../lib/hub';

type Kind = {kind: string; label: string; total: number; ok: number; okRate: number; actors: number; byVersion: {ver: string; total: number; okRate: number}[]};
type Report = {days: number; kinds: Kind[]; events: number};

const pct = (v: number) => `${Math.round(v * 100)}%`;

/**
 * Chỉ số "càng dùng càng tốt" (đợt Q1): bảng thành công bao nhiêu phần trăm ở từng việc, theo phiên bản.
 * Số liệu chung của mọi bảng góp dữ liệu, chỉ là số đếm (không có chữ của đề, không có tên).
 */
function Quality() {
  const [days, setDays] = useState(30);
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    hubFetch<Report>('GET', `/quality/report?days=${days}`).then(setR).catch((e) => setError(e instanceof HubError ? e.message : 'Không tải được.'));
  }, [days]);
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="font-serif text-2xl font-medium tracking-tight">Chất lượng bảng</h1>
      <p className="text-sm text-stone-600">
        Mỗi lần bảng vẽ hình, đọc chữ viết tay hay chọn mô phỏng, bảng ghi lại việc đó thành công hay chưa (nếu thầy cô để bật “Góp dữ liệu” trong
        hộp Cài đặt AI của bảng). Số liệu dưới đây là của mọi bảng có góp, không có chữ của đề hay tên ai. Đội phát triển dùng chúng để sửa đúng chỗ bảng hay sai.
      </p>
      <label className="flex items-center gap-2 text-sm text-stone-600">
        Khoảng thời gian
        <select data-testid="quality-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-lg border border-rule bg-white px-2 py-1">
          <option value={7}>7 ngày</option>
          <option value={30}>30 ngày</option>
          <option value={90}>90 ngày</option>
        </select>
      </label>
      <ErrorNote error={error} />
      {r && (
        <table data-testid="quality-table" className="rounded-2xl bg-white text-sm shadow-card">
          <thead className="text-xs text-stone-500">
            <tr><th className="p-2 text-left">Việc</th><th>Số lần</th><th>Thành công</th><th>Số bảng</th><th className="p-2 text-left">Theo phiên bản</th></tr>
          </thead>
          <tbody>
            {r.kinds.map((k) => (
              <tr key={k.kind} className="border-t border-rule text-center">
                <td className="p-2 text-left">{k.label}</td>
                <td>{k.total}</td>
                <td className={k.okRate >= 0.9 ? 'text-emerald-700' : k.okRate >= 0.7 ? 'text-amber-700' : 'text-rose-700'}>{pct(k.okRate)}</td>
                <td>{k.actors}</td>
                <td className="p-2 text-left text-xs text-stone-500">{k.byVersion.map((v) => `${v.ver}: ${pct(v.okRate)} (${v.total})`).join(' · ')}</td>
              </tr>
            ))}
            {r.kinds.length === 0 && <tr><td colSpan={5} className="p-3 text-stone-500">Chưa có số liệu.</td></tr>}
          </tbody>
        </table>
      )}
      <p className="text-xs text-stone-500">Xem thêm: <Link href="/pilot" className="underline">số liệu thử nghiệm của tôi</Link>.</p>
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Quality />
    </Shell>
  );
}
