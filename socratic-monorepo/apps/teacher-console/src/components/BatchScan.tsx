'use client';

import React, {useState} from 'react';
import {Camera as Images, FileDown} from 'lucide-react';
import {HubError, fileBlob, hubFetch} from '../lib/hub';

type Result = {files: number; matched: {file: string; studentName: string; page: number; questions: number; cropped: boolean}[]; unmatched: {file: string; reason: string}[]; skipped: number};
const REASON: Record<string, string> = {no_qr: 'không thấy mã QR (chụp rõ, đủ cả trang)', other_run: 'phiếu của bài khác', not_in_class: 'học sinh không thuộc lớp này', duplicate_page: 'trang này đã có ảnh', unreadable: 'ảnh hỏng'};

/**
 * Chấm theo lô: in phiếu riêng từng học sinh (tên + mã QR + bốn ô góc), thu về chụp liên tục mọi trang — hệ thống tự nhận học sinh,
 * nắn ảnh, tách từng câu tự luận thành bài chờ duyệt (đọc chữ + AI chấm chạy nền nếu lớp cho phép). Không phải chọn học sinh, chọn câu.
 */
export function BatchScan({runId, onDone}: {runId: string; onDone?: () => void}) {
  const [busy, setBusy] = useState<'print' | 'upload' | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const print = async () => {
    setBusy('print');
    setError(null);
    try {
      const blob = await fileBlob(`/runs/${runId}/print.pdf`);
      window.open(URL.createObjectURL(blob), '_blank');
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tạo được phiếu in.');
    } finally {
      setBusy(null);
    }
  };
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy('upload');
    setError(null);
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append('files', f));
      setRes(await hubFetch<Result>('POST', `/runs/${runId}/batch-photos`, form));
      onDone?.();
    } catch (e) {
      setError(e instanceof HubError ? e.message : 'Không tải ảnh lên được.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section data-testid="batch-scan" className="flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3 text-sm">
      <b className="text-stone-900">Chấm theo lô (phiếu có mã)</b>
      <ol className="list-decimal pl-5 text-xs text-stone-700">
        <li>In phiếu riêng cho từng học sinh (có tên, mã QR, bốn ô đen ở góc). Học sinh làm bài trong khung từng câu.</li>
        <li>Thu phiếu, chụp liên tục từng trang (đủ bốn ô góc trong ảnh) rồi tải lên một lần, tối đa 60 ảnh mỗi lượt.</li>
        <li>Mỗi câu tự luận thành một bài trong Hộp chấm. Câu trắc nghiệm trên giấy chưa được đọc tự động.</li>
      </ol>
      <div className="flex flex-wrap gap-2">
        <button data-testid="batch-print" disabled={!!busy} onClick={() => void print()} className="flex items-center gap-1.5 rounded-lg border border-emerald-700 px-3 py-2 font-semibold text-emerald-800 disabled:opacity-40">
          <FileDown className="h-4 w-4" /> {busy === 'print' ? 'Đang tạo…' : 'In phiếu có mã (PDF)'}
        </button>
        <label className={`flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 font-semibold text-white ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          <Images className="h-4 w-4" /> {busy === 'upload' ? 'Đang xử lý…' : 'Tải ảnh các trang đã làm'}
          <input data-testid="batch-files" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => (void upload(e.target.files), (e.target.value = ''))} />
        </label>
      </div>
      {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      {res && (
        <div data-testid="batch-result" className="text-xs text-stone-700">
          <p>Đã nhận {res.matched.length}/{res.files} ảnh, tạo {res.matched.reduce((n, m) => n + m.questions, 0)} bài chờ duyệt.{res.skipped ? ` Bỏ qua ${res.skipped} ảnh (quá 60).` : ''}</p>
          {res.matched.some((m) => !m.cropped) && <p className="text-amber-800">Có ảnh không thấy đủ bốn ô góc: giữ nguyên cả trang cho từng câu.</p>}
          {res.unmatched.length > 0 && (
            <ul className="mt-1 text-rose-800">{res.unmatched.map((u, i) => <li key={i}>{u.file}: {REASON[u.reason] ?? u.reason}</li>)}</ul>
          )}
        </div>
      )}
    </section>
  );
}
