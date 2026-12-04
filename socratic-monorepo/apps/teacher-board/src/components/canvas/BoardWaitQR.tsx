'use client';

import React, {useEffect, useRef, useState} from 'react';
import {Smartphone} from 'lucide-react';
import {boardHello, claimUrl, pollHello, type Hello, type PairResult} from '../../utils/boardSession';

const QRCode = {toDataURL: async (text: string, options?: import('qrcode').QRCodeToDataURLOptions): Promise<string> => (await import('qrcode')).default.toDataURL(text, options)};
const POLL_MS = 2000;

/**
 * Bảng chưa ghép tự hiện mã chờ + QR: giáo viên quét bằng điện thoại (đã đăng nhập trang quản lý), chọn tiết là bảng tự nạp toàn bộ
 * chuẩn bị của tiết. Không cần gõ gì trên bảng, không cần laptop. Mã hết hạn thì tự xin mã mới; mạng chập chờn thì hỏi lại.
 */
export function BoardWaitQR({previous, onPaired, size = 260}: {previous: string | null; onPaired: (r: PairResult) => void; size?: number}) {
  const [hello, setHello] = useState<Hello | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const paired = useRef(onPaired);
  paired.current = onPaired;

  useEffect(() => {
    let alive = true;
    setError(null);
    boardHello(previous)
      .then((h) => alive && setHello(h))
      .catch((e) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : 'Không xin được mã.');
        setTimeout(() => alive && setRound((n) => n + 1), 5000); // thử lại khi máy chủ/mạng trở lại
      });
    return () => {
      alive = false;
    };
  }, [previous, round]);

  useEffect(() => {
    if (!hello) return;
    let alive = true;
    QRCode.toDataURL(claimUrl(hello.code), {margin: 1, width: size * 2, color: {dark: '#18181B', light: '#FFFFFF'}})
      .then((u) => alive && setQr(u))
      .catch(() => alive && setQr(null));
    const id = window.setInterval(async () => {
      const r = await pollHello(hello);
      if (!alive) return;
      if (r === 'expired') setRound((n) => n + 1);
      else if (r !== 'waiting' && r !== 'error') {
        alive = false;
        window.clearInterval(id);
        paired.current(r);
      }
    }, POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [hello, size]);

  return (
    <div data-testid="board-wait-qr" className="flex flex-col items-center gap-2 text-center">
      <div className="grid place-items-center rounded-2xl border border-stone-200 bg-white p-2" style={{width: size + 16, height: size + 16}}>
        {qr ? <img src={qr} alt="Mã QR để nhận bảng bằng điện thoại" width={size} height={size} /> : <span className="text-xs text-stone-400">{error ?? 'Đang lấy mã…'}</span>}
      </div>
      <div data-testid="board-wait-code" className="font-mono text-4xl font-bold tracking-[0.3em] text-stone-900">{hello?.code ?? '······'}</div>
      <p className="flex max-w-xs items-start gap-1.5 text-left text-sm text-stone-600">
        <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <span>Quét mã bằng điện thoại (đã đăng nhập trang quản lý) rồi chọn tiết. Hoặc trên điện thoại mở <b>Nhận bảng</b> và nhập mã trên.</span>
      </p>
      {error && hello === null && <p role="alert" className="text-xs text-rose-700">{error} Đang thử lại…</p>}
    </div>
  );
}
