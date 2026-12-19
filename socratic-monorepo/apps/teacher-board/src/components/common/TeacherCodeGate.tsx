'use client';

import React, {useCallback, useEffect, useState} from 'react';
import {Delete, KeyRound, Lock} from 'lucide-react';
import {checkAccess, loadAccess, lockBoard, teacherCodeRequired, unlockBoard, UnlockError, type BoardAccess} from '../../utils/teacherAccess';
import {consoleBase} from '../../utils/boardSession';

const DIGITS = 6;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

/** Bảng chỉ mở khi nhập đúng mã giáo viên (6 chữ số, bấm trên bàn phím số hoặc gõ bàn phím). Bọc trang bảng (`/`) và phòng thực hành (`/lab`); trang học sinh (`/xem`, `/join`) không bọc. */
export function TeacherCodeGate({children}: {children: React.ReactNode}) {
  const required = teacherCodeRequired() && !(typeof process !== 'undefined' && process.env.VITEST && !process.env.GATE_TEST);
  const [access, setAccess] = useState<BoardAccess | null>(null);
  const [state, setState] = useState<'checking' | 'locked' | 'open'>(required ? 'checking' : 'open');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [shake, setShake] = useState(false);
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

  const submit = useCallback(async (value: string) => {
    if (value.length !== DIGITS || busy) return;
    setBusy(true);
    setError(null);
    try {
      const a = await unlockBoard(value);
      setAccess(a);
      setCode('');
      setState('open');
    } catch (e) {
      setError(e instanceof UnlockError ? e.message : 'Không mở được bảng.');
      setCode('');
      setShake(true);
      setTimeout(() => setShake(false), 450);
    } finally {
      setBusy(false);
    }
  }, [busy]);

  // đủ 6 số là tự mở (không cần bấm thêm nút)
  const press = useCallback((k: (typeof KEYS)[number] | string) => {
    if (busy) return;
    if (k === 'back') setCode((c) => c.slice(0, -1));
    else if (k === 'clear') setCode('');
    else if (/^\d$/.test(k))
      setCode((c) => {
        if (c.length >= DIGITS) return c;
        const next = c + k;
        if (next.length === DIGITS) void submit(next);
        return next;
      });
  }, [busy, submit]);

  // bàn phím thật / dán mã: số, Backspace, Delete, Esc
  useEffect(() => {
    if (state !== 'locked') return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('back');
      else if (e.key === 'Delete' || e.key === 'Escape') press('clear');
      else return;
      e.preventDefault();
    };
    const onPaste = (e: ClipboardEvent) => {
      const d = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, DIGITS);
      if (!d) return;
      e.preventDefault();
      setCode(d);
      if (d.length === DIGITS) void submit(d);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('paste', onPaste);
    };
  }, [state, press, submit]);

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
    <main data-testid="teacher-code-gate" className="flex min-h-screen w-screen items-center justify-center bg-[#F8F7F4] p-4 text-[#18181B] select-none">
      <section className="flex w-full max-w-[380px] flex-col gap-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-[0_24px_60px_-30px_rgba(24,24,27,0.45)] sm:p-7">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-stone-800">
            <KeyRound className="h-5 w-5 text-violet-600" />
            <h1 className="font-serif text-2xl font-medium tracking-tight">Mã giáo viên</h1>
          </div>
          <p className="text-sm text-stone-600">Bấm 6 số mã vào bảng của thầy cô.</p>
        </div>
        {state === 'checking' ? (
          <p className="text-sm text-stone-500">Đang kiểm tra…</p>
        ) : (
          <>
            {/* 6 ô số; ô đang chờ có viền tím; sai thì rung nhẹ và xóa */}
            <div
              data-testid="teacher-code-slots"
              aria-label={`Đã nhập ${code.length} trên ${DIGITS} số`}
              className={`flex justify-center gap-2 ${shake ? 'animate-[codeShake_0.4s_ease-in-out]' : ''}`}
            >
              {Array.from({length: DIGITS}, (_, i) => {
                const filled = i < code.length;
                const active = i === code.length && !busy;
                return (
                  <span
                    key={i}
                    data-testid="teacher-code-slot"
                    className={`grid h-14 w-11 place-items-center rounded-xl border text-2xl font-semibold tabular-nums transition ${
                      error && !code.length ? 'border-rose-300 bg-rose-50/60' : filled ? 'border-stone-300 bg-stone-50 text-stone-900' : active ? 'border-violet-500 ring-2 ring-violet-200' : 'border-stone-200'
                    }`}
                  >
                    {filled ? code[i] : ''}
                  </span>
                );
              })}
            </div>
            <p role="alert" data-testid="teacher-code-error" className={`-mt-2 min-h-[1.25rem] text-center text-sm ${error ? 'text-rose-700' : 'text-stone-400'}`}>
              {busy ? 'Đang mở bảng…' : error || ''}
            </p>
            <div className="grid grid-cols-3 gap-2" data-testid="teacher-code-keypad">
              {KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  data-testid={`teacher-code-key-${k}`}
                  disabled={busy || (k !== 'back' && k !== 'clear' && code.length >= DIGITS)}
                  onClick={() => press(k)}
                  aria-label={k === 'back' ? 'Xóa một số' : k === 'clear' ? 'Xóa hết' : k}
                  className={`grid h-14 place-items-center rounded-2xl border transition active:scale-95 disabled:opacity-40 ${
                    k === 'back' || k === 'clear'
                      ? 'border-transparent bg-stone-100 text-sm font-semibold text-stone-600 hover:bg-stone-200'
                      : 'border-stone-200 bg-white text-2xl font-medium tabular-nums text-stone-800 shadow-[0_1px_0_rgba(24,24,27,0.05)] hover:border-violet-300 hover:bg-violet-50/40'
                  }`}
                >
                  {k === 'back' ? <Delete className="h-5 w-5" /> : k === 'clear' ? 'Xóa' : k}
                </button>
              ))}
            </div>
            <p className="text-xs text-stone-500">
              Chưa có mã? Đăng nhập{' '}
              <a href={`${consoleBase()}/pair`} className="underline" target="_blank" rel="noreferrer">
                trang quản lý
              </a>{' '}
              → <b>Nhận bảng</b> → <b>Mã vào bảng</b>. Muốn mở giáo án của một tiết thì vào bảng rồi bấm <b>Ghép tiết</b> như thường lệ.
            </p>
            {demo && (
              <button type="button" data-testid="teacher-code-demo" disabled={busy} onClick={() => void submit(demo.replace(/\D/g, ''))} className="text-sm font-semibold text-violet-700 underline disabled:opacity-50">
                Dùng thử bằng mã demo ({demo})
              </button>
            )}
          </>
        )}
      </section>
      <style>{`@keyframes codeShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}`}</style>
    </main>
  );
}
