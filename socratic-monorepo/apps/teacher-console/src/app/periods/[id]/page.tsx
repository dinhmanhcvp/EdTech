'use client';

import React, {useCallback, useEffect, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowLeft, Copy, Trash2} from 'lucide-react';
import {ApiError, api, type PeriodInput} from '../../../lib/api';
import {useLiveRoom} from '../../../lib/live';
import type {ClassInfo, LessonMeta, Period, PeriodPackage, PeriodRecord, SimEntry} from '../../../lib/types';
import {hub, type PlanListItem, type ResourceItem} from '../../../lib/hub';
import {periodInput} from '../../../lib/periods';
import {ErrorNote, Shell} from '../../../components/Shell';
import {PeriodPrep} from '../../../components/PeriodPrep';
import {LiveControl} from '../../../components/LiveControl';
import {BoardRemote} from '../../../components/BoardRemote';
import {Thumb} from '../../../components/Thumb';
import {AssignmentLive} from '../../../components/AssignmentLive';

const when = (t: number | null) => (t ? new Date(t * 1000).toLocaleString('vi-VN', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) : '');

function PeriodPage({id}: {id: string}) {
  const router = useRouter();
  const [period, setPeriod] = useState<Period | null>(null);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [lessons, setLessons] = useState<LessonMeta[]>([]);
  const [extras, setExtras] = useState<{resources: ResourceItem[]; plans: PlanListItem[]; catalog: SimEntry[]}>({resources: [], plans: [], catalog: []});
  const [creds, setCreds] = useState<{roomId: string; token: string} | null>(null);
  const [pairCode, setPairCode] = useState<string | null>(null);
  const [record, setRecord] = useState<PeriodRecord | null>(null);
  const [pkg, setPkg] = useState<PeriodPackage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [planPolls, setPlanPolls] = useState<{question: string; options: string[]}[]>([]);
  const [copyTo, setCopyTo] = useState<string[] | null>(null); // null = chưa mở hộp "dạy lại"; mảng = các lớp đã tích
  const [copied, setCopied] = useState<number | null>(null)
  const [mtab, setMtab] = useState<'board' | 'class' | 'work' | 'prep'>('board')
  const {state: live, send} = useLiveRoom(creds);

  const fail = (e: unknown, fallback: string) => setError(e instanceof ApiError ? e.message : fallback);

  const load = useCallback(async () => {
    try {
      const [p, c, l] = await Promise.all([api.period(id), api.classes(), api.lessons()]);
      setPeriod(p);
      setClasses(c);
      setLessons(l);
      if (p.status === 'live') {
        try {
          setCreds(await api.live(id));
        } catch {
          setCreds(null); // phòng đã mất (máy chủ khởi động lại): giáo viên bấm "Mở lại phòng"
        }
      } else if (p.status === 'ended') {
        setRecord(await api.record(id));
        setPkg(await api.periodPackage(id).catch(() => null));
      }
    } catch (e) {
      fail(e, 'Không tải được tiết học.');
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  // phần chuẩn bị thêm: lỗi ở đây không chặn việc soạn tiết
  useEffect(() => {
    let alive = true;
    const safe = async <T,>(f: () => Promise<T>, fallback: T): Promise<T> => {
      try {
        return await f();
      } catch {
        return fallback;
      }
    };
    void Promise.all([safe(() => hub.resources(), [] as ResourceItem[]), safe(() => hub.plans(), [] as PlanListItem[]), safe(() => api.simCatalog(), [] as SimEntry[])]).then(
      ([resources, plans, catalog]) => alive && setExtras({resources, plans, catalog}),
    );
    return () => {
      alive = false;
    };
  }, []);

  // câu hỏi nhanh của giáo án: lúc dạy bấm một lần là gửi cho lớp
  const planId = period?.status === 'live' ? period.plan_id ?? null : null;
  useEffect(() => {
    let alive = true;
    setPlanPolls([]);
    if (!planId) return;
    hub
      .plan(planId)
      .then((p) => alive && setPlanPolls(p.body.sections.flatMap((s) => s.items.flatMap((it) => (it.type === 'poll' ? [{question: it.question, options: it.options}] : [])))))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [planId]);

  /** Dạy lại cho lớp khác: mỗi lớp được tích một tiết mới với cùng chuẩn bị (giáo án, bài soạn, tài nguyên, mô phỏng, đề thu bài), chưa hẹn giờ. */
  const duplicate = async () => {
    if (!period || copyTo === null || !copyTo.length) return;
    setError(null);
    try {
      const made = [];
      for (const cid of copyTo) made.push(await api.createPeriod(periodInput(period, {class_id: cid, scheduled_at: null})));
      setCopyTo(null);
      if (made.length === 1) router.push(`/periods/${made[0].id}`);
      else setCopied(made.length);
    } catch (e) {
      fail(e, 'Không tạo được tiết mới.');
    }
  };

  const save = async (input: PeriodInput) => {
    setError(null);
    try {
      setPeriod(await api.updatePeriod(id, input));
    } catch (e) {
      fail(e, 'Không lưu được.');
    }
  };

  const start = async (input?: PeriodInput) => {
    setError(null);
    try {
      if (input) await api.updatePeriod(id, input);
      const r = await api.startPeriod(id);
      setPairCode(r.pairCode);
      setPeriod(r.period);
      setCreds(await api.live(id));
    } catch (e) {
      fail(e, 'Không bắt đầu được tiết.');
    }
  };

  const end = async () => {
    setError(null);
    try {
      await api.endPeriod(id);
      setCreds(null);
      setPairCode(null);
      await load();
    } catch (e) {
      fail(e, 'Không kết thúc được tiết.');
    }
  };

  if (!period) return error ? <ErrorNote error={error} /> : <p className="text-sm text-stone-500">Đang tải…</p>;
  const cls = classes.find((c) => c.id === period.class_id);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/" className="flex items-center gap-1 text-sm text-stone-600 hover:text-stone-900">
          <ArrowLeft className="h-4 w-4" /> Tiết học
        </Link>
        <h1 data-testid="period-heading" className="min-w-0 flex-1 truncate text-lg font-semibold">
          {period.title}
        </h1>
        <span data-testid="period-status" data-status={period.status} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${period.status === 'live' ? 'bg-emerald-100 text-emerald-700' : period.status === 'ended' ? 'bg-stone-100 text-stone-600' : 'bg-brand-50 text-brand-700'}`}>
          {period.status === 'live' ? 'Đang dạy' : period.status === 'ended' ? 'Đã dạy' : 'Đã soạn'}
        </span>
      </div>
      <ErrorNote error={error} />

      {period.status !== 'live' && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {copyTo === null ? (
            <button data-testid="period-copy" onClick={() => (setCopied(null), setCopyTo(classes.filter((c) => c.id !== period.class_id).slice(0, 1).map((c) => c.id)))} className="flex items-center gap-1.5 rounded-lg border border-rule bg-white px-3 py-1.5 text-stone-700 hover:bg-stone-50">
              <Copy className="h-4 w-4" /> Dạy lại cho lớp khác
            </button>
          ) : (
            <span data-testid="period-copy-form" className="flex flex-wrap items-center gap-2 rounded-lg border border-rule bg-white px-3 py-1.5">
              Tạo tiết mới cùng chuẩn bị cho các lớp
              {classes.filter((c) => c.id !== period.class_id).map((c) => (
                <label key={c.id} className="flex items-center gap-1 rounded border border-rule px-1.5 py-0.5">
                  <input data-testid="period-copy-class" type="checkbox" value={c.id} checked={copyTo.includes(c.id)} onChange={() => setCopyTo(copyTo.includes(c.id) ? copyTo.filter((x) => x !== c.id) : [...copyTo, c.id])} /> {c.name}
                </label>
              ))}
              <button data-testid="period-copy-confirm" disabled={!copyTo.length} onClick={() => void duplicate()} className="rounded-lg bg-brand-600 px-3 py-1 font-semibold text-white hover:bg-brand-700 disabled:opacity-40">
                Tạo {copyTo.length > 1 ? `${copyTo.length} tiết` : 'tiết'}
              </button>
              <button onClick={() => setCopyTo(null)} className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100">
                Hủy
              </button>
            </span>
          )}
          {copied !== null && <span data-testid="period-copy-done" className="text-emerald-700">Đã tạo {copied} tiết mới cùng chuẩn bị; xem ở Hồ sơ tiết học để hẹn giờ.</span>}
        </div>
      )}

      {period.status === 'planned' && (
        <>
          <PeriodPrep period={period} classes={classes} lessons={lessons} onSave={save} onStart={start} {...extras} />
          <div className="flex justify-end">
            {confirmDelete ? (
              <span className="flex items-center gap-2 text-sm">
                Xóa tiết này?
                <button
                  data-testid="delete-confirm"
                  onClick={async () => {
                    try {
                      await api.deletePeriod(id);
                      router.replace('/');
                    } catch (e) {
                      fail(e, 'Không xóa được.');
                    }
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white"
                >
                  Xóa
                </button>
                <button onClick={() => setConfirmDelete(false)} className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100">
                  Hủy
                </button>
              </span>
            ) : (
              <button data-testid="delete-period" onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-rose-700 hover:bg-rose-50">
                <Trash2 className="h-4 w-4" /> Xóa tiết
              </button>
            )}
          </div>
        </>
      )}

      {period.status === 'live' && (
        <>
          {/* chế độ đứng lớp trên điện thoại: một phần mỗi lần, mặc định là điều khiển bảng; màn hình rộng hiện tất cả */}
          <div role="tablist" aria-label="Phần đang xem" data-testid="live-tabs" className="-mx-4 flex gap-1 border-b border-rule bg-paper px-4 py-1.5 md:hidden">
            {([['board', 'Bảng'], ['class', `Lớp (${live.studentCount})`], ['work', 'Bài tập'], ['prep', 'Chuẩn bị']] as const).map(([k, label]) => (
              <button key={k} role="tab" data-testid={`live-tab-${k}`} aria-selected={mtab === k} onClick={() => setMtab(k)} className="flex-1 rounded-lg px-2 py-2 text-sm text-mute aria-selected:bg-white aria-selected:font-semibold aria-selected:text-ink aria-selected:shadow-card">{label}</button>
            ))}
          </div>
          <details className={`${mtab === 'prep' ? '' : 'hidden'} rounded-2xl border border-rule bg-white shadow-card p-3 text-sm md:block`} data-testid="live-prep-summary" open={mtab === 'prep' ? true : undefined}>
            <summary className="cursor-pointer font-medium text-stone-700">
              Chuẩn bị của tiết {cls ? `· ${cls.name}` : ''}
            </summary>
            {period.goals && <p className="mt-2 text-stone-600"><b>Mục tiêu:</b> {period.goals}</p>}
            {period.notes && <p className="mt-1 whitespace-pre-wrap text-stone-600"><b>Ghi chú:</b> {period.notes}</p>}
            {cls?.notes && <p className="mt-1 text-stone-600"><b>Về lớp:</b> {cls.notes}</p>}
            {!period.goals && !period.notes && !cls?.notes && <p className="mt-2 text-stone-400">Chưa có ghi chú.</p>}
            {(period.resource_ids?.length || period.sims?.length || period.plan_id) ? (
              <p className="mt-1 text-stone-600">
                <b>Trên bảng:</b>{' '}
                {[
                  period.resource_ids?.length ? `${period.resource_ids.length} tài nguyên` : '',
                  period.sims?.length ? `${period.sims.length} mô phỏng` : '',
                  period.plan_id ? `giáo án "${extras.plans.find((p) => p.id === period.plan_id)?.title ?? '…'}"` : '',
                ].filter(Boolean).join(' · ')}{' '}
                (mở ở nút "Chuẩn bị của tiết" trên bảng)
              </p>
            ) : null}
          </details>
          {creds && <div className={`${mtab === 'board' ? '' : 'hidden'} md:block`}><BoardRemote period={period} live={live} send={send} onClaimed={() => setPairCode(null)} /></div>}
          {creds ? (
            <div className={`${mtab === 'class' ? '' : 'hidden'} md:block`}><LiveControl roomId={creds.roomId} live={live} send={send} prompts={period.prompts} pairCode={pairCode} onRepair={() => void start()} onEnd={() => void end()} planPolls={planPolls} /></div>
          ) : (
            <div data-testid="room-lost" className="flex flex-col items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              Phòng học của tiết này không còn (máy chủ có thể đã khởi động lại). Mở lại phòng để tiếp tục; học sinh cần vào lại bằng mã mới.
              <div className="flex gap-2">
                <button data-testid="reopen-room" onClick={() => void start()} className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white">
                  Mở lại phòng
                </button>
                <button onClick={() => void end()} className="rounded-lg border border-amber-300 px-3 py-1.5">
                  Kết thúc tiết
                </button>
              </div>
            </div>
          )}
          <div className={`${mtab === 'work' ? '' : 'hidden'} md:block`}><AssignmentLive periodId={period.id} live /></div>
          {/* lật trang luôn trong tầm ngón cái khi đứng lớp (chỉ điện thoại, khi bảng đã ghép) */}
          {creds && live.boardOnline && mtab !== 'board' && (
            <div data-testid="live-thumb-bar" className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-rule bg-white/95 p-2 backdrop-blur md:hidden">
              <button onClick={() => send({type: 'REMOTE', cmd: 'page_prev'})} className="flex-1 rounded-xl border border-rule py-3 text-base font-semibold">‹ Trước</button>
              <button onClick={() => send({type: 'REMOTE', cmd: 'page_next'})} className="flex-1 rounded-xl bg-brand-600 py-3 text-base font-semibold text-white">Sau ›</button>
            </div>
          )}
        </>
      )}

      {period.status === 'ended' && (
        <section data-testid="period-record" className="flex flex-col gap-3 rounded-2xl border border-rule bg-white shadow-card p-4">
          <p className="text-sm text-stone-600">
            Dạy từ {when(period.started_at)} đến {when(period.ended_at)}
            {cls ? ` · ${cls.name}` : ''}.
          </p>
          {period.goals && <p className="text-sm text-stone-600"><b>Mục tiêu:</b> {period.goals}</p>}
          <p data-testid="record-board" className="text-sm text-stone-600">
            {record?.pages ? `Bảng cuối tiết đã được lưu (${record.pages.length} trang, ${record.pages.reduce((n, p) => n + p.length, 0)} đối tượng).` : 'Tiết này không lưu ảnh chụp bảng.'}
          </p>
          {pkg && (
            <div data-testid="period-package" className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
              <h2 className="text-sm font-semibold text-stone-800">Gói tiết: {pkg.title}</h2>
              <p className="text-xs text-stone-600">
                {pkg.source === 'auto' ? 'Tự đóng gói lúc kết thúc tiết' : 'Bảng đã đóng gói'}
                {pkg.stats.durationMs ? ` · ${Math.round(pkg.stats.durationMs / 60000)} phút` : ''}
                {pkg.stats.formulas ? ` · ${pkg.stats.formulas} công thức` : ''}
                {pkg.stats.sims ? ` · ${pkg.stats.sims} mô phỏng` : ''}. Mở lại trên bảng: Thư viện bài → Các tiết đã dạy.
              </p>
              {pkg.topics.length > 0 && (
                <div>
                  <p className="text-xs text-stone-600">Chủ đề lớp được gợi ý luyện (app học sinh → Luyện tập → “Theo tiết vừa học”, 21 ngày):</p>
                  <div className="mt-1 flex flex-wrap gap-1" data-testid="package-topics">
                    {pkg.topics.map((t) => (
                      <span key={t.id} className={`rounded-full px-2 py-0.5 text-xs ${t.source === 'plan' ? 'bg-brand-50 text-brand-700' : 'bg-white text-stone-700 ring-1 ring-rule'}`} title={t.source === 'plan' ? 'Kiến thức trong giáo án' : 'Từ nội dung trên bảng'}>{t.label}</span>
                    ))}
                  </div>
                </div>
              )}
              {pkg.outline.length > 0 && (
                <ol className="list-decimal pl-5 text-sm text-stone-700" data-testid="package-outline">
                  {pkg.outline.map((sec, i) => (
                    <li key={i}>{sec.title} <span className="text-xs text-stone-500">({sec.moments.length} mục)</span></li>
                  ))}
                </ol>
              )}
            </div>
          )}
          <h2 className="text-sm font-semibold text-stone-800">Bài học sinh đã nộp ({record?.submissions.length ?? 0})</h2>
          {record && record.submissions.length > 0 ? (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" data-testid="record-submissions">
              {record.submissions.map((s, i) => (
                <li key={i} className="flex flex-col gap-1 rounded-lg border border-rule p-1.5">
                  <Thumb strokes={s.strokes} label={`Bài của ${s.name}`} />
                  <span className="truncate text-xs font-semibold text-stone-800">{s.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-stone-400">Không có bài nộp trong tiết này.</p>
          )}
          <AssignmentLive periodId={period.id} live={false} />
        </section>
      )}
    </div>
  );
}

export default function Page({params}: {params: {id: string}}) {
  return (
    <Shell>
      <PeriodPage id={params.id} />
    </Shell>
  );
}
