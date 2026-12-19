'use client';

import React, {useEffect, useState} from 'react';
import {KeyRound} from 'lucide-react';
import {ApiError, api, type BoardCodeInfo} from '../lib/api';

/**
 * Mã vào bảng của giáo viên: bảng web chỉ mở khi nhập đúng mã này. Máy chủ chỉ giữ bản băm nên mã đầy đủ chỉ hiện lúc vừa tạo;
 * quên mã thì tạo mã mới (mã cũ hết hiệu lực, bảng đang mở bằng mã cũ phải nhập lại).
 */
export function BoardCodeCard() {
  const [info, setInfo] = useState<BoardCodeInfo | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.boardCode().then(setInfo).catch((e) => setError(e instanceof ApiError ? e.message : 'Không tải được mã.'));
  }, []);

  const make = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api.newBoardCode();
      setFresh(r.code);
      setInfo(r);
      setConfirm(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Không tạo được mã.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section data-testid="board-code-card" className="flex flex-col gap-2 rounded-2xl border border-rule bg-white p-4 shadow-card">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-800">
        <KeyRound className="h-4 w-4 text-brand-600" /> Mã vào bảng
      </h2>
      <p className="text-xs text-stone-600">Mở bảng ở lớp (trình duyệt) phải bấm 6 số này trên bàn phím số của bảng. Mỗi giáo viên một mã riêng; đổi mã thì các bảng đang mở bằng mã cũ phải nhập lại.</p>
      {fresh ? (
        <div className="flex flex-col items-center gap-1 rounded-xl bg-brand-50 p-3">
          <span data-testid="board-code-fresh" aria-label={fresh} className="font-mono text-4xl font-bold tracking-[0.3em] tabular-nums text-stone-900">{fresh}</span>
          <span className="text-xs text-stone-600">Ghi lại mã này: vì an toàn, trang sẽ không hiện lại đầy đủ.</span>
        </div>
      ) : info?.hasCode ? (
        <p data-testid="board-code-hint" className="text-sm text-stone-700">
          Đã có mã (kết thúc bằng <b className="font-mono">…{info.hint}</b>).
        </p>
      ) : info ? (
        <p className="text-sm text-amber-800">Chưa có mã: tạo mã để mở bảng.</p>
      ) : null}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {info?.hasCode && !confirm && !fresh ? (
        <button type="button" data-testid="board-code-renew" onClick={() => setConfirm(true)} className="self-start rounded-lg border border-rule px-3 py-1.5 text-sm text-stone-700">
          Quên mã? Tạo mã mới
        </button>
      ) : (
        (!info?.hasCode || confirm) && (
          <div className="flex flex-wrap items-center gap-2">
            {confirm && <span className="text-xs text-amber-800">Mã cũ sẽ hết hiệu lực, bảng đang mở bằng mã cũ phải nhập lại.</span>}
            <button type="button" data-testid="board-code-make" disabled={busy} onClick={() => void make()} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? 'Đang tạo…' : info?.hasCode ? 'Tạo mã mới' : 'Tạo mã'}
            </button>
          </div>
        )
      )}
    </section>
  );
}
