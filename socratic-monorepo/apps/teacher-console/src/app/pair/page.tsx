'use client';

import React, {useEffect, useMemo, useState} from 'react';
import {startTask} from '../../lib/pilot';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {CheckCircle2, Circle, MonitorSmartphone, Plus} from 'lucide-react';
import {ErrorNote, Shell, useConsole} from '../../components/Shell';
import {BoardCodeCard} from '../../components/BoardCodeCard';
import {ApiError, api} from '../../lib/api';
import {readiness, scheduleLabel, teachable} from '../../lib/periods';

/**
 * Nhận bảng bằng điện thoại: quét QR đang hiện trên bảng (mở /pair?b=<mã>) hoặc nhập mã trên bảng, chọn tiết → tiết bắt đầu,
 * bảng tự nạp giáo án, slide, bài tập, mô phỏng đã chuẩn bị; điện thoại chuyển sang màn hình điều khiển tiết.
 */
function Pair() {
  const router = useRouter();
  const {periods, classes, reload} = useConsole();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quickClass, setQuickClass] = useState('');

  useEffect(() => {
    const b = new URLSearchParams(window.location.search).get('b');
    if (b) setCode(b.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
  }, []);
  const list = useMemo(() => teachable(periods), [periods]);
  const className = (id: string | null) => classes.find((c) => c.id === id)?.name;

  const pairTimer = React.useRef(startTask('pair_board'));
  const claim = async (periodId: string) => {
    setBusy(periodId);
    setError(null);
    try {
      await api.claimBoard(code, periodId);
      pairTimer.current(true);
      reload();
      router.push(`/periods/${periodId}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Không nhận được bảng.');
      setBusy(null);
    }
  };
  /** Chưa soạn tiết nào: dạy nhanh với lớp đã chọn, bảng trắng (vẫn có lớp học, thu bài, bình chọn). */
  const quick = async () => {
    setBusy('quick');
    setError(null);
    try {
      const p = await api.createPeriod({title: `Tiết dạy ${new Date().toLocaleDateString('vi-VN')}`, class_id: quickClass || null, lesson_id: null, goals: '', notes: '', prompts: []});
      await claim(p.id);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Không tạo được tiết.');
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <h1 className="flex items-center gap-2 font-serif text-2xl font-medium tracking-tight"><MonitorSmartphone className="h-6 w-6 text-brand-600" /> Nhận bảng</h1>
      <label className="flex flex-col gap-1 text-sm text-stone-700">
        Mã đang hiện trên bảng
        <input data-testid="claim-code" inputMode="text" autoCapitalize="characters" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="______" className="rounded-xl border border-[#DCD9D0] bg-white px-3 py-3 text-center font-mono text-3xl font-bold tracking-[0.35em]" />
      </label>
      <ErrorNote error={error} />
      <h2 className="text-sm font-semibold text-stone-800">Chọn tiết để dạy trên bảng này</h2>
      {list.length === 0 && <p className="text-sm text-stone-500">Chưa có tiết nào đã soạn. Dạy nhanh bên dưới, hoặc <Link href="/periods" className="underline">soạn tiết</Link>.</p>}
      <ul className="flex flex-col gap-2">
        {list.map((p) => {
          const checks = readiness(p);
          return (
            <li key={p.id} data-testid="claim-period" className="rounded-2xl border border-rule bg-white p-3 shadow-card">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-stone-500">
                    {p.status === 'live' ? <b className="text-emerald-700">Đang dạy</b> : scheduleLabel(p.scheduled_at) || 'Chưa hẹn giờ'} · {className(p.class_id) ? `Lớp ${className(p.class_id)}` : 'Chưa chọn lớp'}
                  </div>
                  <div className="font-semibold text-stone-900">{p.title}</div>
                </div>
                <button data-testid="claim-btn" disabled={code.length !== 6 || !!busy} onClick={() => void claim(p.id)} className="shrink-0 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">
                  {busy === p.id ? 'Đang nhận…' : 'Dạy trên bảng này'}
                </button>
              </div>
              <ul className="mt-2 grid gap-0.5 text-xs">
                {checks.map((c) => (
                  <li key={c.key} className={`flex items-center gap-1.5 ${c.ok ? 'text-stone-600' : 'text-amber-800'}`}>
                    {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Circle className="h-3.5 w-3.5" />} {c.text}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <section className="flex flex-col gap-2 rounded-2xl border border-dashed border-rule p-3 text-sm">
        <b className="text-stone-800">Dạy nhanh (chưa soạn trước)</b>
        <div className="flex gap-2">
          <select data-testid="claim-quick-class" value={quickClass} onChange={(e) => setQuickClass(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-rule bg-white px-2 py-2">
            <option value="">Chọn lớp…</option>
            {classes.map((c) => <option key={c.id} value={c.id}>Lớp {c.name}</option>)}
          </select>
          <button data-testid="claim-quick" disabled={code.length !== 6 || !!busy} onClick={() => void quick()} className="flex items-center gap-1 rounded-lg border border-brand-300 px-3 py-2 font-semibold text-brand-700 disabled:opacity-40"><Plus className="h-4 w-4" /> Bắt đầu</button>
        </div>
      </section>
      <BoardCodeCard />
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <Pair />
    </Shell>
  );
}
