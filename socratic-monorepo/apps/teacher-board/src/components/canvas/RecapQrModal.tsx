'use client';
/**
 * QR cuối tiết (nút "QR Notes" trên dock): đóng gói những gì THẬT SỰ có trên bảng (nhật ký bảng → vi bài giảng) thành bản xem
 * lại có mã riêng, rồi hiện mã QR thật trỏ tới /r/<mã> của ứng dụng học sinh. Không có nội dung / không gọi được máy chủ thì
 * nói thẳng, không hiện mã giả.
 */
import React, {useEffect, useState} from 'react';
import {Check, ExternalLink, QrCode, Share2, X} from 'lucide-react';
import type {BoardJournalData} from '../../utils/vectorJournal';
import type {ClassQuiz} from '@socratic/types';
import {prepareRecap} from '../../utils/lessonQuiz';
import type {FocusItem} from '../../utils/lessonFocus';
import {QuizLive} from './RecapQuiz';
import {buildClassroomSnapshot, publishRecap} from '../../utils/classroomSnapshot';
import {studentAppUrl} from '../../utils/apiBase';

const toQr = async (text: string) => (await import('qrcode')).default.toDataURL(text, {margin: 1, width: 360, color: {dark: '#18181B', light: '#FFFFFF'}});

interface Props {
  getJournal: () => BoardJournalData;
  getFocus?: () => FocusItem[];
  prepareFn?: typeof prepareRecap;
  /** tên lớp của tiết đã ghép (nếu có) — không có thì để trống, không tự điền lớp mẫu */
  className?: string;
  /** tên tiết đã ghép (nếu có), làm tiêu đề mặc định */
  lessonTitle?: string;
  onClose: () => void;
  recapFn?: typeof publishRecap;
  qrFn?: (text: string) => Promise<string>;
}

type State =
  | {s: 'loading'}
  | {s: 'empty'}
  | {s: 'error'; msg: string}
  | {s: 'ok'; link: string; qr: string; sections: number; title: string; code: string; focus: number; quiz?: ClassQuiz | null};

export const RecapQrModal: React.FC<Props> = ({getJournal, getFocus, prepareFn = prepareRecap, className, lessonTitle, onClose, recapFn = publishRecap, qrFn = toQr}) => {
  const [st, setSt] = useState<State>({s: 'loading'});
  const [copied, setCopied] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let off = false;
    (async () => {
      setSt({s: 'loading'});
      const lesson = await prepareFn(getJournal(), getFocus?.() ?? []);
      if (off) return;
      if (!lesson || lesson.sections.length === 0) {
        if (!off) setSt({s: 'empty'});
        return;
      }
      const title = lessonTitle?.trim() || lesson.title;
      try {
        const r = await recapFn(buildClassroomSnapshot({...lesson, title}, null, {className: className ?? ''}));
        const link = studentAppUrl(`r/${r.code}`);
        const qr = await qrFn(link);
        if (!off) setSt({s: 'ok', link, qr, sections: r.sections, title, code: r.code, focus: lesson.focus?.length ?? 0, quiz: lesson.quiz});
      } catch (e) {
        if (!off) setSt({s: 'error', msg: e instanceof Error ? e.message : 'Không đóng gói được tiết học.'});
      }
    })();
    return () => {
      off = true;
    };
  }, [run]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  return (
    <div data-testid="smart-notes-qr-modal" onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-white border border-[#E6E4DD] rounded-2xl p-5 shadow-2xl flex flex-col gap-3.5 text-stone-900">
        <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-2.5">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-emerald-600" />
            <h3 className="font-semibold text-sm">QR xem lại tiết học</h3>
          </div>
          <button type="button" data-testid="recap-qr-close" onClick={onClose} title="Đóng (Esc)" className="p-1 rounded-md hover:bg-stone-100 text-stone-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {st.s === 'loading' && <p data-testid="recap-qr-loading" className="py-10 text-center text-sm text-stone-500">Đang đọc bảng, tổng hợp trọng tâm và soạn bài kiểm tra…</p>}

        {st.s === 'empty' && (
          <p data-testid="recap-qr-empty" className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900 leading-relaxed">
            Bảng chưa có nội dung đọc được để gửi (công thức, hình, mô phỏng, chữ gõ). Nét viết tay cần khoanh rồi chạm AI → Chuyển
            LaTeX để thành công thức; hoặc dùng "Xuất ảnh" để gửi ảnh bảng. Mã QR chỉ chứa đúng những gì đã có trên bảng.
          </p>
        )}

        {st.s === 'error' && (
          <div data-testid="recap-qr-error" className="flex flex-col gap-2">
            <p className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-900 leading-relaxed">{st.msg}</p>
            <button type="button" onClick={() => setRun((n) => n + 1)} className="self-start rounded-lg border border-[#DCD9D0] px-3 py-1.5 text-xs font-medium hover:bg-stone-50">
              Thử lại
            </button>
          </div>
        )}

        {st.s === 'ok' && (
          <>
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-[#E6E4DD] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img data-testid="recap-qr-img" src={st.qr} alt="Mã QR xem lại tiết học" className="w-56 h-56" />
              <span data-testid="recap-qr-link" className="text-[11px] font-mono text-stone-700 break-all text-center">{st.link}</span>
            </div>
            <div className="rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] p-3 text-xs text-stone-700 flex flex-col gap-1">
              <div><span className="text-stone-500">Bài:</span> <b>{st.title}</b>{className ? ` · ${className}` : ''}</div>
              <div data-testid="recap-scenes-count"><span className="text-stone-500">Gồm:</span> {st.sections} phần lấy từ bảng (công thức, hình, mô phỏng, chữ){st.focus ? `, ${st.focus} phần trọng tâm` : ''}</div>
              {st.quiz && <div data-testid="recap-quiz-info"><span className="text-stone-500">Kiểm tra:</span> {st.quiz.questions.length} câu, khoảng {st.quiz.minutes} phút, mở ngay trên trang này</div>}
              <div className="text-stone-500">Học sinh quét mã bằng camera điện thoại, không cần đăng nhập. Muốn kèm lời giảng/câu ôn tập do AI viết: mở "Vi bài giảng".</div>
            </div>
            {st.quiz && <QuizLive code={st.code} quiz={st.quiz} />}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(st.link);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {
                    /* trình duyệt chặn sao chép: link vẫn hiện để chép tay */
                  }
                }}
                className="flex-1 py-2 rounded-xl bg-[#F2F0EA] hover:bg-[#EAE7DF] border border-[#E6E4DD] text-xs font-medium text-stone-700 flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                {copied ? 'Đã sao chép link' : 'Sao chép link'}
              </button>
              <button
                type="button"
                data-testid="btn-preview-student-view"
                onClick={() => window.open(st.link, '_blank')}
                className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Xem như học sinh
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
