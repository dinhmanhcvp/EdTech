'use client';

import React, {useEffect, useRef, useState} from 'react';
import {KeyRound, Lock} from 'lucide-react';
import {checkAccess, loadAccess, lockBoard, teacherCodeRequired, unlockBoard, UnlockError, type BoardAccess} from '../../utils/teacherAccess';
import {consoleBase} from '../../utils/boardSession';

/** Bảng chỉ mở khi nhập đúng mã giáo viên. Bọc trang bảng (`/`) và phòng thực hành (`/lab`); trang học sinh (`/xem`, `/join`) không bọc. */
export function TeacherCodeGate({children}: {children: React.ReactNode}) {
  const required = teacherCodeRequired() && !(typeof process !== 'undefined' && process.env.VITEST && !process.env.GATE_TEST);
  const [access, setAccess] = useState<BoardAccess | null>(null);
  const [state, setState] = useState<'checking' | 'locked' | 'open'>(required ? 'checking' : 'open');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);
  const demo = (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_DEMO_BOARD_CODE) || '';

  useEffect(() => {
    if (!required) return;
    const saved = loadAccess();
    if (!saved) {
      setState('locked');
      return;
    }
    setAccess(saved);
    setState('open'); // mở ngay bằng phiên đã lưu, kiểm với máy chủ ở nền (không bắt chờ mạng)
    void checkAccess().then((r) => {
      if (r === 'invalid') {
        setAccess(null);
        setState('locked');
        setError('Phiên của bảng đã hết hiệu lực (mã đã đổi hoặc bảng đã khóa). Nhập lại mã.');
      } else setOffline(r === 'offline');
    });
  }, [required]);

  useEffect(() => {
    if (state === 'locked') input.current?.focus();
  }, [state]);

  const submit = async (value = code) => {
    if (!value.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const a = await unlockBoard(value);
      setAccess(a);
      setCode('');
      setState('open');
    } catch (e) {
      setError(e instanceof UnlockError ? e.message : 'Không mở được bảng.');
    } finally {
      setBusy(false);
    }
  };

  if (state === 'open') {
    return (
      <>
        {children}
        {required && access && (
          <button
            type="button"
            data-testid="board-lock"
            onClick={() => {
              void lockBoard();
              setAccess(null);
              setState('locked');
            }}
            title={`Đang mở bằng mã của ${access.teacher.display_name}${offline ? ' (đang mất mạng, dùng phiên đã lưu)' : ''}. Bấm để khóa bảng / đổi giáo viên.`}
            className="fixed bottom-3 right-3 z-[60] flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/85 px-2.5 py-1 text-[11px] text-stone-600 shadow-sm backdrop-blur hover:bg-white"
          >
            <Lock className="h-3 w-3" />
            <span className="max-w-[160px] truncate">{access.teacher.display_name}</span>
          </button>
        )}
      </>
    );
  }

  return (
    <main data-testid="teacher-code-gate" className="flex min-h-screen w-screen items-center justify-center bg-[#F8F7F4] p-4 text-[#18181B]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="flex w-full max-w-md flex-col gap-4 rounded-3xl border border-stone-200 bg-white p-7 shadow-[0_24px_60px_-30px_rgba(24,24,27,0.45)]"
      >
        <div className="flex items-center gap-2 text-stone-800">
          <KeyRound className="h-5 w-5 text-violet-600" />
          <h1 className="font-serif text-2xl font-medium tracking-tight">Mã giáo viên</h1>
        </div>
        {state === 'checking' ? (
          <p className="text-sm text-stone-500">Đang kiểm tra…</p>
        ) : (
          <>
            <p className="text-sm text-stone-600">Nhập mã vào bảng của thầy cô để dùng bảng. Muốn mở giáo án, tài nguyên của một tiết thì vào bảng rồi bấm <b>Ghép tiết</b> như thường lệ.</p>
            <input
              ref={input}
              data-testid="teacher-code-input"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VD: AB3K-29QM"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={24}
              className="rounded-2xl border border-stone-300 px-4 py-3 text-center font-mono text-2xl tracking-[0.25em] outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
            />
            {error && (
              <p role="alert" data-testid="teacher-code-error" className="text-sm text-rose-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              data-testid="teacher-code-submit"
              disabled={busy || !code.trim()}
              className="rounded-2xl bg-violet-600 py-3 text-base font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
            >
              {busy ? 'Đang mở…' : 'Vào bảng'}
            </button>
            <p className="text-xs text-stone-500">
              Chưa có mã? Đăng nhập{' '}
              <a href={`${consoleBase()}/`} className="underline" target="_blank" rel="noreferrer">
                trang quản lý
              </a>{' '}
              → <b>Mã vào bảng</b>. Đổi mã ở đó thì các bảng đang mở bằng mã cũ phải nhập lại.
            </p>
            {demo && (
              <button type="button" data-testid="teacher-code-demo" onClick={() => void submit(demo)} className="text-sm font-semibold text-violet-700 underline">
                Dùng thử bằng mã demo ({demo})
              </button>
            )}
          </>
        )}
      </form>
    </main>
  );
}
