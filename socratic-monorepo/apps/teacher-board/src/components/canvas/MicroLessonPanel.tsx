'use client';

import React, {useEffect, useMemo, useRef, useState} from 'react';
// thư viện mã QR (~70 kB) chỉ nạp khi thật sự cần tạo mã, không nằm trong gói tải lần đầu
const QRCode = {toDataURL: async (text: string, options?: import('qrcode').QRCodeToDataURLOptions): Promise<string> => (await import('qrcode')).default.toDataURL(text, options)};
import {Archive, BookOpen, Copy, Download, QrCode, Send, Sparkles, X} from 'lucide-react';
import type {ClassQuiz} from '@socratic/types';
import type {BoardJournalData} from '../../utils/vectorJournal';
import {fmtClock, lessonMindMap, lessonToMarkdown, type LessonNotes, type MicroLesson, type MomentKind} from '../../utils/microLesson';
import {askLessonNotes} from '../../utils/lessonNotes';
import {buildClassroomSnapshot, publishClassroomSnapshot, publishRecap} from '../../utils/classroomSnapshot';
import {studentAppUrl} from '../../utils/apiBase';
import {fullLesson} from '../../utils/lessonRecap';
import {prepareRecap} from '../../utils/lessonQuiz';
import type {FocusItem} from '../../utils/lessonFocus';
import {InkView} from '@socratic/ui';
import {QuizLive, QuizPreview} from './RecapQuiz';
import {MathView} from '../common/MathView';
import {MathText} from '../ui/MathText';

interface Props {
  /** lấy nhật ký tiết học hiện tại (cùng nguồn với thanh tua lại) */
  getJournal: () => BoardJournalData;
  /** các phần thầy cô khoanh trọng tâm trong tiết */
  getFocus?: () => FocusItem[];
  /** đọc cả bảng và dựng bài kiểm tra; thay được khi kiểm thử */
  prepareFn?: typeof prepareRecap;
  /** thay được khi kiểm thử */
  askFn?: typeof askLessonNotes;
  /** gửi dàn bài sang học sinh (Mode 2); thay được khi kiểm thử */
  publishFn?: typeof publishClassroomSnapshot;
  /** đóng gói cả tiết để học sinh quét QR xem lại; thay được khi kiểm thử */
  recapFn?: typeof publishRecap;
  /** bảng đã ghép tiết: lưu gói tiết vào trang quản lý của giáo viên (mở lại buổi sau, dữ liệu luyện tập của lớp) */
  onSavePackage?: (title: string, lesson: MicroLesson) => Promise<{ok: boolean; text: string}>;
}

const ICON: Record<MomentKind, string> = {formula: 'ƒ', plane: '△', solid: '⬡', sim: '▶'};
const COLOR: Record<MomentKind, string> = {formula: '#2563EB', plane: '#059669', solid: '#7C3AED', sim: '#D97706'};

/**
 * Vi bài giảng: dàn bài có mốc giờ + sơ đồ tư duy dựng từ những gì đã hiện trên bảng trong tiết học,
 * tải về Markdown để gửi học sinh. Dàn bài và sơ đồ chỉ liệt kê đúng những gì có thật trong nhật ký; lời giảng chỉ có khi người dùng
 * bấm "AI viết lời giảng" (AI diễn đạt lại dàn bài, không có AI thì không bịa).
 */
type Tab = 'focus' | 'outline' | 'boards' | 'quiz' | 'map';
const NO_FOCUS = (): FocusItem[] => [];

export const MicroLessonPanel: React.FC<Props> = ({getJournal, getFocus = NO_FOCUS, prepareFn = prepareRecap, askFn = askLessonNotes, publishFn = publishClassroomSnapshot, recapFn = publishRecap, onSavePackage}) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [notes, setNotes] = useState<LessonNotes | null>(null);
  const [ai, setAi] = useState<{state: 'idle' | 'loading' | 'error'; msg?: string; source?: string}>({state: 'idle'});
  const [pub, setPub] = useState<{state: 'idle' | 'loading' | 'ok' | 'error'; msg?: string}>({state: 'idle'});
  const [recap, setRecap] = useState<{state: 'idle' | 'loading' | 'ok' | 'error'; msg?: string; link?: string; qr?: string; code?: string; quiz?: ClassQuiz | null}>({state: 'idle'});
  const [pkg, setPkg] = useState<{state: 'idle' | 'loading' | 'ok' | 'error'; msg?: string}>({state: 'idle'});

  // lấy bản ghi mới mỗi lần mở (bảng vẫn đang ghi tiếp)
  const quick = useMemo(() => (open ? fullLesson(getJournal(), getFocus(), []) : null), [open, getJournal, getFocus]);
  // vừa mở là tự đọc chữ viết tay cả tiết và dựng bài kiểm tra; trong lúc chờ vẫn xem được dàn bài
  const [full, setFull] = useState<MicroLesson | null>(null);
  const [reading, setReading] = useState(false);
  const ready = useRef<Promise<MicroLesson | null>>(Promise.resolve(null));
  useEffect(() => {
    if (!open) return;
    let off = false;
    setFull(null);
    setReading(true);
    ready.current = prepareFn(getJournal(), getFocus()).catch(() => null);
    void ready.current.then((l) => {
      if (off) return;
      setFull(l);
      setReading(false);
    });
    return () => { off = true; };
  }, [open, getJournal, getFocus, prepareFn]);
  const lesson = full ?? quick;
  const map = useMemo(() => (lesson ? lessonMindMap({...lesson, title: title.trim() || lesson.title}) : null), [lesson, title]);

  if (!open) {
    return (
      <button
        data-testid="micro-lesson-open"
        onClick={() => {
          setTitle('');
          setTab(null);
          setNote(null);
          setNotes(null);
          setAi({state: 'idle'});
          setPub({state: 'idle'});
          setRecap({state: 'idle'});
          setPkg({state: 'idle'});
          setOpen(true);
        }}
        title="Tóm tắt tiết học thành vi bài giảng"
        className="absolute left-3 bottom-14 z-30 pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/95 border border-[#DCD9D0] shadow-md px-3 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
      >
        <BookOpen className="w-3.5 h-3.5" />
        Vi bài giảng
      </button>
    );
  }

  const view: Tab = tab ?? (lesson?.focus?.length ? 'focus' : 'outline');
  const tabs: [Tab, string][] = lesson ? [
    ...(lesson.focus?.length ? [['focus', `Trọng tâm (${lesson.focus.length})`] as [Tab, string]] : []),
    ['outline', 'Dàn bài'],
    ...(lesson.boards?.length ? [['boards', 'Bảng viết'] as [Tab, string]] : []),
    ...(lesson.quiz ? [['quiz', `Kiểm tra ${lesson.quiz.minutes} phút`] as [Tab, string]] : []),
    ['map', 'Sơ đồ tư duy'],
  ] : [];
  const finalTitle = lesson ? title.trim() || lesson.title : '';
  const markdown = lesson ? lessonToMarkdown({...lesson, title: finalTitle}, notes) : '';

  const download = () => {
    const url = URL.createObjectURL(new Blob([markdown], {type: 'text/markdown;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = `vi-bai-giang-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const writeNotes = async () => {
    if (!lesson) return;
    setAi({state: 'loading'});
    try {
      const r = await askFn({...lesson, title: finalTitle});
      if (!r.notes) setAi({state: 'error', msg: `${r.note ?? 'AI không trả được lời giảng.'} Dàn bài vẫn dùng được.`});
      else {
        setNotes(r.notes);
        setAi({state: 'idle', source: r.source});
      }
    } catch (e) {
      setAi({state: 'error', msg: e instanceof Error ? e.message : 'Không gọi được AI.'});
    }
  };
  const publish = async () => {
    if (!lesson) return;
    setPub({state: 'loading'});
    try {
      const r = await publishFn(buildClassroomSnapshot({...lesson, title: finalTitle}, notes));
      setPub({state: 'ok', msg: `Đã gửi ${r.sections} phần cho học sinh. Các em mở "Bài học từ bảng hôm nay" trong ứng dụng học sinh.`});
    } catch (e) {
      setPub({state: 'error', msg: e instanceof Error ? e.message : 'Không gửi được cho học sinh.'});
    }
  };
  const makeRecap = async () => {
    if (!lesson) return;
    setRecap({state: 'loading'});
    try {
      // chưa đọc xong bảng thì chờ, để mã QR có đủ trọng tâm và bài kiểm tra
      const all = full ?? (await ready.current) ?? lesson;
      const r = await recapFn(buildClassroomSnapshot({...all, title: title.trim() || all.title}, notes));
      const link = studentAppUrl(`r/${r.code}`);
      const qr = await QRCode.toDataURL(link, {margin: 1, width: 320, color: {dark: '#18181B', light: '#FFFFFF'}});
      setRecap({state: 'ok', link, qr, code: r.code, quiz: all.quiz, msg: all.quiz ? `Học sinh quét mã để làm bài kiểm tra ${all.quiz.minutes} phút và xem lại cả tiết (${r.sections} phần).` : `Đã đóng gói ${r.sections} phần. Học sinh quét mã để xem lại cả tiết.`});
    } catch (e) {
      setRecap({state: 'error', msg: e instanceof Error ? e.message : 'Không đóng gói được tiết học.'});
    }
  };
  const savePkg = async () => {
    if (!lesson || !onSavePackage) return;
    setPkg({state: 'loading'});
    const r = await onSavePackage(finalTitle, lesson);
    setPkg({state: r.ok ? 'ok' : 'error', msg: r.text});
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setNote('Đã sao chép Markdown.');
    } catch {
      setNote('Trình duyệt không cho sao chép; hãy dùng nút Tải về.');
    }
  };

  return (
    <div data-testid="micro-lesson" className="absolute inset-0 z-40 pointer-events-auto flex items-center justify-center bg-stone-900/30 p-4">
      <div className="flex max-h-full w-full max-w-3xl flex-col gap-3 overflow-hidden rounded-2xl border border-[#DCD9D0] bg-white p-4 shadow-xl">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-blue-600" />
          <input
            data-testid="micro-lesson-title"
            value={title}
            placeholder={lesson?.title ?? 'Vi bài giảng'}
            onChange={(e) => setTitle(e.target.value)}
            className="min-w-0 flex-1 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-semibold text-stone-900 outline-none hover:border-stone-200 focus:border-blue-400"
            aria-label="Tên bài giảng"
          />
          <button data-testid="micro-lesson-close" onClick={() => setOpen(false)} className="rounded-full p-1 text-stone-500 hover:bg-stone-100" aria-label="Đóng">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!lesson ? (
          <p data-testid="micro-lesson-empty" className="rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-600">
            Bảng chưa có nội dung đọc được để tóm tắt (công thức, chữ gõ, hình, mô phỏng). Nét viết tay: khoanh lại rồi chạm AI → Chuyển LaTeX để thành công thức; hoặc dùng công cụ Chữ, vẽ hình, mở mô phỏng rồi quay lại.
          </p>
        ) : (
          <>
            <div data-testid="micro-lesson-stats" className="flex flex-wrap gap-1.5 text-[11px] text-stone-600">
              {[`${fmtClock(lesson.durationMs)} phút`, `${lesson.stats.formulas} công thức`, ...(lesson.stats.texts ? [`${lesson.stats.texts} dòng chữ`] : []), `${lesson.stats.figures} hình`, `${lesson.stats.sims} mô phỏng`].map((t) => (
                <span key={t} className="rounded-full bg-stone-100 px-2 py-0.5">
                  {t}
                </span>
              ))}
            </div>
            {notes?.summary && (
              <p data-testid="micro-lesson-summary" className="rounded-lg bg-blue-50 px-3 py-2 text-[13px] text-stone-800">
                <MathText text={notes.summary} />
              </p>
            )}
            <div className="flex gap-1.5" role="tablist">
              {tabs.map(([k, name]) => (
                <button
                  key={k}
                  role="tab"
                  data-testid={`micro-lesson-tab-${k}`}
                  aria-selected={view === k}
                  onClick={() => setTab(k)}
                  className="rounded-lg px-3 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100 aria-selected:bg-blue-600 aria-selected:text-white"
                >
                  {name}
                </button>
              ))}
              {reading && <span data-testid="micro-lesson-reading" role="status" className="self-center text-[11px] text-stone-500">Đang đọc bảng và soạn bài kiểm tra…</span>}
            </div>

            <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-stone-200 bg-stone-50/60 p-3">
              {view === 'quiz' && lesson.quiz ? (
                <QuizPreview quiz={lesson.quiz} onChange={(quiz) => setFull({...lesson, quiz})} />
              ) : view === 'boards' ? (
                <ul className="flex flex-col gap-3">
                  {(lesson.boards ?? []).map((b, i) => (
                    <li key={b.t} data-testid="micro-lesson-board">
                      <p className="mb-1 text-xs font-semibold text-stone-700">Lượt bảng {i + 1} <span className="font-mono text-[11px] font-normal text-stone-500">{fmtClock(b.t)}</span></p>
                      <InkView ink={b.ink} label={`Bản viết tay lượt bảng ${i + 1}`} className="max-h-72 w-full rounded-lg bg-white p-2 text-stone-800 ring-1 ring-stone-200" />
                    </li>
                  ))}
                </ul>
              ) : view === 'focus' ? (
                <ol className="flex flex-col gap-3">
                  {(lesson.focus ?? []).map((f, i) => (
                    <li key={f.id} data-testid="micro-lesson-focus" className="rounded-lg bg-white p-3 ring-1 ring-amber-300">
                      <div className="text-sm font-semibold text-stone-900">{i + 1}. <MathText text={f.title} /> <span className="font-mono text-[11px] font-normal text-stone-500">{fmtClock(f.t)}</span></div>
                      <InkView ink={f.ink} label={`Bản viết tay phần trọng tâm ${i + 1}`} className="my-2 max-h-32 w-full rounded bg-amber-50 p-2 text-stone-800" />
                      {f.formula && <div className="text-[13px]"><MathView latex={f.formula} /></div>}
                      {f.model && <p className="text-[11px] text-stone-500">Kiến thức từ mô hình: {f.model}</p>}
                      {f.points.map((p) => <p key={p} className="mt-1 text-[13px] leading-snug text-stone-700">{p}</p>)}
                    </li>
                  ))}
                </ol>
              ) : view === 'outline' ? (
                <ol data-testid="micro-lesson-outline" className="flex flex-col gap-3">
                  {lesson.sections.map((s, i) => (
                    <li key={`${s.start}-${i}`} data-testid="micro-lesson-section">
                      <div className="text-sm font-semibold text-stone-900">
                        {i + 1}. {s.title} <span className="font-mono text-[11px] font-normal text-stone-500">{fmtClock(s.start)}</span>
                      </div>
                      {notes?.narrations[i] && (
                        <p data-testid="micro-lesson-narration" className="mt-0.5 text-[13px] leading-snug text-stone-700">
                          <MathText text={notes.narrations[i]} />
                        </p>
                      )}
                      <ul className="mt-1 flex flex-col gap-1 pl-4">
                        {s.moments.map((m, k) => (
                          <li key={k} data-testid="micro-lesson-moment" data-kind={m.kind} className="text-[13px] text-stone-700">
                            <span style={{color: COLOR[m.kind]}} className="mr-1 font-bold">
                              {m.plain ? '¶' : ICON[m.kind]}
                            </span>
                            {/* công thức: chỉ hiện bản KaTeX (trước đây hiện cả chữ thô lẫn KaTeX, mỗi dòng lặp hai lần) */}
                            {m.kind === 'formula' && m.detail ? null : m.label}
                            <span className="ml-1.5 font-mono text-[10px] text-stone-400">{fmtClock(m.t)}</span>
                            {m.kind === 'formula' && m.detail ? (
                              <span className="inline-block align-middle">
                                <MathView latex={m.detail} />
                              </span>
                            ) : m.detail ? (
                              <div className="pl-5 font-mono text-[11px] text-stone-500">{m.detail}</div>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                  {notes && (notes.key_points.length > 0 || notes.review_questions.length > 0) && (
                    <li data-testid="micro-lesson-review" className="rounded-lg bg-white px-3 py-2 text-[13px] text-stone-800 ring-1 ring-stone-200">
                      {notes.key_points.length > 0 && (
                        <>
                          <div className="font-semibold">Ý cần nhớ</div>
                          <ul className="mb-2 list-disc pl-5">
                            {notes.key_points.map((k, i) => (
                              <li key={i}>
                                <MathText text={k} />
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      {notes.review_questions.length > 0 && (
                        <>
                          <div className="font-semibold">Câu hỏi ôn tập</div>
                          <ol className="list-decimal pl-5">
                            {notes.review_questions.map((q, i) => (
                              <li key={i}>
                                <MathText text={q} />
                              </li>
                            ))}
                          </ol>
                        </>
                      )}
                    </li>
                  )}
                </ol>
              ) : (
                map && (
                  <svg data-testid="micro-lesson-map" viewBox={`0 0 ${map.width} ${map.height}`} className="w-full" style={{minWidth: 560}}>
                    {map.edges.map((e) => {
                      const a = map.nodes.find((n) => n.id === e.from)!;
                      const b = map.nodes.find((n) => n.id === e.to)!;
                      const mx = (a.x + b.x) / 2;
                      return <path key={`${e.from}-${e.to}`} d={`M ${a.x + 6} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x - 6} ${b.y}`} fill="none" stroke="#CBD5E1" strokeWidth={1.5} />;
                    })}
                    {map.nodes.map((n) => (
                      <g key={n.id} data-testid={`mind-node-${n.level}`}>
                        <circle cx={n.x} cy={n.y} r={n.level === 0 ? 6 : n.level === 1 ? 5 : 3.5} fill={n.kind ? COLOR[n.kind] : n.level === 0 ? '#1D4ED8' : '#64748B'} />
                        <text x={n.x + 10} y={n.y + 4} fontSize={n.level === 0 ? 14 : 12} fontWeight={n.level < 2 ? 700 : 400} fill="#1C1917">
                          {n.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                data-testid="micro-lesson-ai"
                disabled={ai.state === 'loading'}
                onClick={() => void writeNotes()}
                className="flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {ai.state === 'loading' ? 'AI đang viết…' : notes ? 'Viết lại lời giảng' : 'AI viết lời giảng'}
              </button>
              <button data-testid="micro-lesson-download" onClick={download} className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">
                <Download className="h-3.5 w-3.5" />
                Tải về (Markdown)
              </button>
              <button
                data-testid="micro-lesson-publish"
                disabled={pub.state === 'loading'}
                onClick={() => void publish()}
                title="Gửi bài học này sang ứng dụng học sinh (Mode 2)"
                className="flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {pub.state === 'loading' ? 'Đang gửi…' : 'Gửi cho học sinh'}
              </button>
              <button
                data-testid="micro-lesson-recap"
                disabled={recap.state === 'loading'}
                onClick={() => void makeRecap()}
                title="Đóng gói cả tiết thành một trang xem lại; học sinh quét QR để mở"
                className="flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 disabled:opacity-60"
              >
                <QrCode className="h-3.5 w-3.5" />
                {recap.state === 'loading' ? 'Đang đóng gói…' : 'Đóng gói + QR'}
              </button>
              {onSavePackage && (
                <button
                  data-testid="micro-lesson-package"
                  disabled={pkg.state === 'loading'}
                  onClick={() => void savePkg()}
                  title="Lưu dàn bài, trang bảng và giáo án của tiết vào trang quản lý: mở lại buổi sau, làm dữ liệu luyện tập cho lớp"
                  className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                >
                  <Archive className="h-3.5 w-3.5" />
                  {pkg.state === 'loading' ? 'Đang lưu…' : 'Lưu gói tiết'}
                </button>
              )}
              {pkg.state === 'ok' && (
                <span data-testid="micro-lesson-package-ok" role="status" className="text-[11px] text-emerald-700">{pkg.msg}</span>
              )}
              {pkg.state === 'error' && (
                <span data-testid="micro-lesson-package-error" role="alert" className="text-[11px] text-rose-600">{pkg.msg}</span>
              )}
              <button data-testid="micro-lesson-copy" onClick={() => void copy()} className="flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
                <Copy className="h-3.5 w-3.5" />
                Sao chép
              </button>
              {ai.state === 'error' && (
                <span data-testid="micro-lesson-ai-error" role="alert" className="text-[11px] text-rose-600">
                  {ai.msg}
                </span>
              )}
              {notes && ai.source && (
                <span data-testid="micro-lesson-ai-source" className="text-[11px] text-stone-500">
                  Lời giảng do AI viết từ dàn bài; hãy đọc lại trước khi dùng.
                </span>
              )}
              {recap.state === 'error' && (
                <span data-testid="micro-lesson-recap-error" role="alert" className="text-[11px] text-rose-600">
                  {recap.msg}
                </span>
              )}
              {recap.state === 'ok' && recap.qr && (
                <div data-testid="micro-lesson-recap-qr" role="status" className="flex w-full items-center gap-3 rounded-xl border border-violet-200 bg-violet-50/60 p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={recap.qr} alt="Mã QR xem lại tiết học" className="h-36 w-36 rounded-lg border border-[#E6E4DD] bg-white" />
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-semibold text-violet-800">{recap.msg}</span>
                    <span className="break-all font-mono text-[11px] text-stone-600">{recap.link}</span>
                  </div>
                </div>
              )}
              {recap.state === 'ok' && recap.code && recap.quiz && <QuizLive code={recap.code} quiz={recap.quiz} />}
              {pub.state === 'ok' && (
                <span data-testid="micro-lesson-published" role="status" className="text-[11px] text-emerald-700">
                  {pub.msg}
                </span>
              )}
              {pub.state === 'error' && (
                <span data-testid="micro-lesson-publish-error" role="alert" className="text-[11px] text-rose-600">
                  {pub.msg}
                </span>
              )}
              {note && (
                <span data-testid="micro-lesson-note" className="text-[11px] text-stone-500">
                  {note}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
