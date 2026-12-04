'use client';

import React, {useCallback, useEffect, useState} from 'react';
import {Download, ShieldCheck, Trash2} from 'lucide-react';
import {ErrorNote, SectionTabs, Shell, useConsole} from '../../components/Shell';
import {HubError, hub, type ClassPrivacy, type HubStudent} from '../../lib/hub';
import {download} from '../../lib/desk';

const ACTION: Record<string, string> = {
  privacy_ack: 'Xác nhận thông báo xử lý dữ liệu', class_ai_on: 'Bật AI cho lớp', class_ai_off: 'Tắt AI cho lớp',
  student_export: 'Xuất dữ liệu học sinh', student_delete: 'Xóa học sinh', purge_photos: 'Xóa ảnh vở cũ',
};

/** Quyền riêng tư: thông báo xử lý dữ liệu (xác nhận), bật/tắt AI theo lớp kèm căn cứ đồng ý, xuất / xóa dữ liệu học sinh, nhật ký. */
function Privacy() {
  const {classes, classId, setClassId} = useConsole();
  const [notice, setNotice] = useState<{version: string; title: string; items: string[]; retentionDays: number; acked: boolean} | null>(null);
  const [hubClass, setHubClass] = useState('');
  const [setting, setSetting] = useState<ClassPrivacy | null>(null);
  const [note, setNote] = useState('');
  const [students, setStudents] = useState<HubStudent[]>([]);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [audit, setAudit] = useState<{action: string; target: string; detail: string; at: number}[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fail = (e: unknown, t: string) => setError(e instanceof HubError ? e.message : t);

  const loadAudit = useCallback(() => hub.auditLog().then(setAudit).catch(() => setAudit([])), []);
  useEffect(() => {
    hub.privacyNotice().then(setNotice).catch((e) => fail(e, 'Không tải được thông báo.'));
    void loadAudit();
  }, [loadAudit]);
  useEffect(() => {
    if (!classId) return;
    hub.linkClass(classId)
      .then(async ({hubClassId}) => {
        setHubClass(hubClassId);
        const [s, st] = await Promise.all([hub.classPrivacy(hubClassId), hub.students(hubClassId)]);
        setSetting(s);
        setNote(s.consentNote);
        setStudents(st);
      })
      .catch((e) => fail(e, 'Không tải được lớp.'));
  }, [classId]);

  const save = async (allowed: boolean) => {
    setError(null);
    setMsg(null);
    try {
      setSetting(await hub.setClassPrivacy(hubClass, allowed, note));
      setMsg(allowed ? 'Đã bật AI đọc bài làm cho lớp.' : 'Đã tắt: ảnh và bài làm của lớp không còn gửi cho AI.');
      void loadAudit();
    } catch (e) {
      fail(e, 'Không lưu được.');
    }
  };

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="flex items-center gap-2 font-serif text-2xl font-medium tracking-tight"><ShieldCheck className="h-6 w-6 text-emerald-700" /> Quyền riêng tư</h1>
      <ErrorNote error={error} />
      {msg && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}

      {notice && (
        <section data-testid="privacy-notice" className="rounded-2xl border border-rule bg-white p-4 shadow-card">
          <h2 className="font-semibold text-stone-900">{notice.title} <span className="text-xs font-normal text-stone-500">(bản {notice.version})</span></h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-700">{notice.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
          {notice.acked ? (
            <p className="mt-3 text-sm text-emerald-700">Bạn đã xác nhận đọc thông báo này.</p>
          ) : (
            <button data-testid="privacy-ack" onClick={() => hub.privacyAck().then(() => (setNotice({...notice, acked: true}), void loadAudit())).catch((e) => fail(e, 'Không lưu được.'))} className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
              Tôi đã đọc và sẽ làm đúng thông báo này
            </button>
          )}
        </section>
      )}

      <section className="flex flex-col gap-3 rounded-2xl border border-rule bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex-1 font-semibold text-stone-900">Theo lớp</h2>
          <select data-testid="privacy-class" value={classId} onChange={(e) => setClassId(e.target.value)} className="rounded-lg border border-rule px-2 py-1.5 text-sm">
            {classes.map((c) => <option key={c.id} value={c.id}>Lớp {c.name}</option>)}
          </select>
        </div>
        {setting && (
          <div className="flex flex-col gap-2 text-sm">
            <p data-testid="privacy-state" className={setting.aiAllowed ? 'text-emerald-800' : 'text-amber-800'}>
              {setting.aiAllowed ? 'AI đang được phép đọc ảnh vở và lời giải của lớp này.' : 'AI KHÔNG được đọc bài làm của lớp này: ảnh chỉ lưu trên máy chủ, thầy cô tự chấm.'}
              {setting.isDefault ? ' (mặc định của máy chủ)' : ''}
            </p>
            <label className="flex flex-col gap-1">
              Căn cứ đồng ý (bắt buộc khi bật)
              <input data-testid="privacy-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Ví dụ: Phiếu đồng ý của phụ huynh thu ngày 01/12/2026; Quyết định số … của nhà trường" className="rounded-lg border border-[#DCD9D0] px-3 py-2" />
            </label>
            <div className="flex gap-2">
              <button data-testid="privacy-on" disabled={!notice?.acked} onClick={() => void save(true)} className="rounded-lg bg-brand-600 px-3 py-1.5 font-semibold text-white disabled:opacity-40" title={notice?.acked ? '' : 'Xác nhận thông báo ở trên trước'}>Cho phép AI đọc bài làm</button>
              <button data-testid="privacy-off" onClick={() => void save(false)} className="rounded-lg border border-rule px-3 py-1.5">Tắt AI cho lớp</button>
            </div>
          </div>
        )}
        <div className="border-t border-rule pt-3">
          <h3 className="mb-1 text-sm font-semibold text-stone-800">Dữ liệu từng học sinh (xin xem / xin xóa)</h3>
          <ul className="flex flex-col divide-y divide-rule text-sm">
            {students.map((s) => (
              <li key={s.id} data-testid="privacy-student" className="flex items-center gap-2 py-1.5">
                <span className="flex-1">{s.name}</span>
                <button onClick={() => hub.exportStudent(s.id).then((d) => (download(`du-lieu-${s.name}.json`, JSON.stringify(d, null, 2), 'application/json'), void loadAudit())).catch((e) => fail(e, 'Không xuất được.'))} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-stone-700 hover:bg-stone-100"><Download className="h-3.5 w-3.5" /> Xuất</button>
                {confirmDel === s.id ? (
                  <span className="flex items-center gap-1 text-xs">
                    Xóa hẳn mọi bài làm, điểm, ảnh của {s.name}?
                    <button data-testid="privacy-delete-confirm" onClick={() => hub.deleteStudent(s.id).then(() => (setStudents(students.filter((x) => x.id !== s.id)), setConfirmDel(null), setMsg(`Đã xóa dữ liệu của ${s.name}.`), void loadAudit())).catch((e) => fail(e, 'Không xóa được.'))} className="rounded bg-rose-600 px-2 py-1 font-semibold text-white">Xóa hẳn</button>
                    <button onClick={() => setConfirmDel(null)} className="rounded px-2 py-1 hover:bg-stone-100">Hủy</button>
                  </span>
                ) : (
                  <button data-testid="privacy-delete" onClick={() => setConfirmDel(s.id)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /> Xóa</button>
                )}
              </li>
            ))}
            {students.length === 0 && <li className="py-1.5 text-stone-500">Lớp chưa có học sinh.</li>}
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-2xl border border-rule bg-white p-4 text-sm shadow-card">
        <h2 className="font-semibold text-stone-900">Lưu trữ và nhật ký</h2>
        <p className="text-stone-600">Ảnh vở tự xóa sau {notice?.retentionDays ?? 180} ngày (điểm và lời giải đã xác nhận vẫn giữ).</p>
        <button onClick={() => hub.purgePhotos(30).then((r) => (setMsg(`Đã xóa ${r.removed} ảnh vở cũ hơn 30 ngày.`), void loadAudit())).catch((e) => fail(e, 'Không xóa được.'))} className="self-start rounded-lg border border-rule px-3 py-1.5">Xóa ngay ảnh vở cũ hơn 30 ngày</button>
        <ul data-testid="privacy-audit" className="mt-2 max-h-60 overflow-y-auto text-xs text-stone-600">
          {audit.map((a, i) => <li key={i}>{new Date(a.at * 1000).toLocaleString('vi-VN')} · {ACTION[a.action] ?? a.action}{a.detail ? ` · ${a.detail}` : ''}</li>)}
        </ul>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <Shell>
      <SectionTabs section="people" />
      <Privacy />
    </Shell>
  );
}
