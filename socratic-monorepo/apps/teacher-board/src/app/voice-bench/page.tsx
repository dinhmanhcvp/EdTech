'use client';

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {scoreSpeech, wordScore} from '../../utils/voice/benchScore';
import {BENCH_MAX_MS, BENCH_QUIET_MS, BENCH_STORE, benchReport, benchSummary, pct, SETS, type BenchRow, type SetId, type Which} from '../../utils/voice/benchReport';
import {startStt} from '../../utils/voice/stt/manager';
import {chromeProvider, chromeSupported} from '../../utils/voice/stt/chromeProvider';
import {fetchSttStatus, serverProvider, type SttStatus} from '../../utils/voice/stt/serverProvider';
import {TranscriptBuffer} from '../../utils/voice/stt/transcript';
import type {SttErrorCode, SttSession} from '../../utils/voice/stt/types';

const deviceLabel = () => {
  if (typeof navigator === 'undefined') return '';
  const ua = navigator.userAgent;
  const os = /iPhone|iPad|iPod/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'máy khác';
  const br = /CriOS|Chrome\//.test(ua) && !/Edg/.test(ua) ? 'Chrome' : /Edg/.test(ua) ? 'Edge' : /Safari\//.test(ua) ? 'Safari' : /Firefox/.test(ua) ? 'Firefox' : 'trình duyệt khác';
  return `${os} · ${br}`;
};

/**
 * Đo nhận giọng nói trên CHÍNH thiết bị và giọng của thầy cô (điện thoại, bảng): đọc từng câu mẫu → tỉ lệ lỗi từ (có dấu và bỏ dấu),
 * câu đòn bẩy chấm thêm số hiểu được, thời gian tới chữ đầu. Ngừng nói 2,5 giây hoặc bấm "Xong" là chốt câu (không vứt chữ vừa nói).
 * Kết quả lưu trên máy (tải lại không mất); "Chép kết quả" / "Gửi kết quả" để gửi cho người phân tích.
 */
export default function VoiceBenchPage() {
  const [which, setWhich] = useState<Which>('chrome');
  const [set, setSet] = useState<SetId>('general');
  const [idx, setIdx] = useState(0);
  const [live, setLive] = useState('');
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<BenchRow[]>([]);
  const [status, setStatus] = useState<SttStatus | null>(null);
  const [copied, setCopied] = useState('');
  const [device, setDevice] = useState('');
  const [browserOk, setBrowserOk] = useState(true);
  const sess = useRef<SttSession | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const list = SETS[set].list;

  useEffect(() => {
    setDevice(deviceLabel());
    setBrowserOk(chromeSupported());
    try {
      const saved = JSON.parse(localStorage.getItem(BENCH_STORE) || '[]');
      if (Array.isArray(saved)) setRows(saved);
    } catch {
      /* bỏ qua dữ liệu hỏng */
    }
    void fetchSttStatus().then(setStatus);
    return () => {
      sess.current?.stop();
      timers.current.forEach(clearTimeout);
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(BENCH_STORE, JSON.stringify(rows));
    } catch {
      /* hết chỗ / bị chặn */
    }
  }, [rows]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const doneHere = useMemo(() => new Set(rows.filter((r) => r.which === which && r.set === set).map((r) => r.i)), [rows, which, set]);

  const run = () => {
    sess.current?.stop();
    clearTimers();
    const i = idx;
    const sentence = list[i];
    const buf = new TranscriptBuffer();
    const t0 = performance.now();
    let firstMs: number | null = null;
    const trace: string[] = [];
    const note = (e: string) => trace.length < 40 && trace.push(`${Math.round(performance.now() - t0)} ${e}`);
    let done = false;
    let quiet: ReturnType<typeof setTimeout> | null = null;
    const record = (error?: SttErrorCode) => {
      if (done) return;
      done = true;
      clearTimers();
      if (quiet) clearTimeout(quiet);
      sess.current?.stop();
      sess.current = null;
      setRunning(false);
      const heard = buf.text();
      setLive(''); // chữ của câu vừa chấm không còn hiện dưới câu kế tiếp
      const ws = wordScore(sentence.text, heard);
      const sc = sentence.expect ? scoreSpeech(heard, sentence.expect) : null;
      const row: BenchRow = {
        which,
        set,
        i,
        heard,
        wer: ws.wer,
        werNoTone: ws.werNoTone,
        words: ws.refWords,
        numbersOk: sc ? sc.ok : null,
        detail: sc ? [...sc.wrong, ...sc.missing.map((k) => `${k}: thiếu`)].join('; ') : '',
        firstMs,
        totalMs: Math.round(performance.now() - t0),
        ...(error ? {error} : {}),
        trace: trace.join(' · '),
      };
      // đọc lại một câu thì thay kết quả cũ của câu đó
      setRows((rs) => [...rs.filter((r) => !(r.which === which && r.set === set && r.i === i)), row]);
      // sang câu chưa đọc kế tiếp
      const next = list.findIndex((_, k) => k > i && !doneHere.has(k));
      if (next >= 0) setIdx(next);
    };
    const onText = () => {
      const text = buf.text();
      if (firstMs === null && text) firstMs = Math.round(performance.now() - t0);
      setLive(text);
      if (!text) return;
      if (quiet) clearTimeout(quiet);
      quiet = setTimeout(() => (sess.current?.finish ? sess.current.finish() : record()), BENCH_QUIET_MS);
    };
    setLive('');
    setRunning(true);
    sess.current = startStt(which === 'server' ? [serverProvider()] : [chromeProvider()], {
      onPartial: (t) => (buf.setInterim(t), onText()),
      onFinal: (t) => (buf.addFinal(t), onText()),
      onError: (c) => record(c),
      onEnd: () => record(),
      onTrace: note,
    });
    timers.current.push(setTimeout(() => (sess.current?.finish ? sess.current.finish() : record()), BENCH_MAX_MS));
  };
  /** "Xong": chốt nốt chữ vừa nói (không vứt) */
  const finishNow = () => (sess.current?.finish ? sess.current.finish() : sess.current?.stop());

  const env = {ua: device, server: status === null ? 'đang hỏi' : status.available ? `có (${status.provider ?? '?'})` : 'chưa bật'};
  const report = () => benchReport(rows, env);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report());
      setCopied('Đã chép — dán vào tin nhắn gửi cho người phân tích.');
    } catch {
      setCopied('Không chép được tự động: bấm giữ vào ô kết quả bên dưới để chép.');
    }
  };
  const share = async () => {
    try {
      await (navigator as any).share({title: 'Kết quả đo nhận giọng nói', text: report()});
    } catch {
      /* người dùng hủy */
    }
  };
  const serverOk = status?.available === true;

  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6 text-[#1D1B16]" data-testid="voice-bench">
      <h1 className="text-xl font-semibold">Đo nhận giọng nói</h1>
      <p className="mt-1 text-sm text-neutral-600">
        Bấm <b>Nói</b>, đọc to câu mẫu như khi giảng bài. Ngừng nói 2,5 giây hoặc bấm <b>Xong</b> là chốt câu, trang tự sang câu sau. Đọc hết rồi bấm <b>Chép kết quả</b> gửi lại.
      </p>
      <p className="mt-1 text-xs text-neutral-500" data-testid="bench-env">
        {device} · nhận giọng máy chủ: {env.server}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(['chrome', 'server'] as Which[]).map((w) => (
          <button
            key={w}
            type="button"
            data-testid={`bench-provider-${w}`}
            aria-pressed={which === w}
            disabled={running || (w === 'server' && !serverOk)}
            onClick={() => setWhich(w)}
            className={`min-h-[44px] rounded-full border px-4 text-sm disabled:opacity-40 ${which === w ? 'bg-[#1D1B16] text-white' : 'bg-white'}`}
          >
            {w === 'chrome' ? `Trình duyệt${device ? ` (${device.split(' · ')[1]})` : ''}` : 'Máy chủ (AI Engine)'}
          </button>
        ))}
      </div>
      {!browserOk && which === 'chrome' && <p className="mt-2 text-sm text-red-700">Trình duyệt này không có nhận giọng nói. Dùng Chrome (Android) hoặc Safari (iPhone).</p>}
      {status && !serverOk && <p className="mt-2 text-xs text-neutral-500">Máy chủ chưa bật nhận giọng chuyên dụng (chưa có khóa Gemini hoặc bảng chưa nối máy chủ): bảng đang dùng nhận giọng của trình duyệt.</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {(Object.keys(SETS) as SetId[]).map((k) => (
          <button key={k} type="button" disabled={running} aria-pressed={set === k} onClick={() => (setSet(k), setIdx(0))} className={`min-h-[40px] rounded-full border px-3 text-sm ${set === k ? 'border-[#1D1B16] font-semibold' : ''}`}>
            {SETS[k].label} ({SETS[k].list.length})
          </button>
        ))}
        <select value={idx} disabled={running} onChange={(e) => setIdx(Number(e.target.value))} className="min-h-[40px] rounded border px-2 text-sm" aria-label="Câu mẫu">
          {list.map((_, i) => (
            <option key={i} value={i}>
              Câu {i + 1}
              {doneHere.has(i) ? ' ✓' : ''}
            </option>
          ))}
        </select>
        <span className="text-xs text-neutral-500">
          đã đọc {doneHere.size}/{list.length}
        </span>
      </div>

      <p className="mt-4 rounded-xl border bg-[#F8F7F4] p-4 text-lg leading-relaxed" data-testid="bench-sentence">
        {list[idx].text}
      </p>
      <div className="mt-3 flex gap-2">
        {running ? (
          <button type="button" data-testid="bench-finish" onClick={finishNow} className="min-h-[52px] flex-1 rounded-full bg-[#1D1B16] px-6 text-white sm:flex-none">
            Xong
          </button>
        ) : (
          <button type="button" data-testid="bench-start" onClick={run} className="min-h-[52px] flex-1 rounded-full bg-[#C4261A] px-6 text-white sm:flex-none">
            {doneHere.has(idx) ? 'Đọc lại' : 'Nói'}
          </button>
        )}
        <button type="button" disabled={running} onClick={() => setIdx((i) => Math.min(list.length - 1, i + 1))} className="min-h-[52px] rounded-full border px-5">
          Câu tiếp
        </button>
      </div>
      <p className="mt-3 min-h-[2.5rem] text-sm text-neutral-700" data-testid="bench-live">
        {live || (running ? 'Đang nghe…' : '')}
      </p>

      <table className="mt-4 w-full text-sm" data-testid="bench-summary">
        <thead>
          <tr className="text-left text-neutral-500">
            <th>Nhận giọng</th>
            <th>Câu</th>
            <th>Lỗi từ</th>
            <th>Bỏ dấu</th>
            <th>Đúng số</th>
            <th>Chữ đầu</th>
          </tr>
        </thead>
        <tbody>
          {(['chrome', 'server'] as Which[]).map((w) => {
            const s = benchSummary(rows, w);
            return (
              <tr key={w} className="border-t">
                <td>{w === 'chrome' ? 'Trình duyệt' : 'AI Engine'}</td>
                <td>{s.n || '—'}</td>
                <td>{s.wer !== null ? pct(s.wer) : '—'}</td>
                <td>{s.werNoTone !== null ? pct(s.werNoTone) : '—'}</td>
                <td>{s.numbers ? `${s.numbers.ok}/${s.numbers.n}` : '—'}</td>
                <td>{s.first !== null ? `${s.first} ms` : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-neutral-500">Lỗi từ: số từ nghe sai/thiếu/thừa so với câu mẫu (số đọc hay viết, "cm" hay "xăng-ti-mét" coi như nhau). "Bỏ dấu" thấp hơn nhiều nghĩa là sai chủ yếu ở dấu thanh.</p>

      {!!rows.length && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" data-testid="bench-copy" className="min-h-[44px] rounded-full border px-4 text-sm" onClick={() => void copy()}>
            Chép kết quả
          </button>
          {typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function' && (
            <button type="button" className="min-h-[44px] rounded-full border px-4 text-sm" onClick={() => void share()}>
              Gửi kết quả
            </button>
          )}
          <button type="button" className="min-h-[44px] rounded-full border px-4 text-sm text-red-700" onClick={() => window.confirm('Xóa mọi kết quả đã đo trên máy này?') && setRows([])}>
            Xóa kết quả
          </button>
        </div>
      )}
      {copied && <p className="mt-2 text-sm text-green-800">{copied}</p>}

      <ul className="mt-3 space-y-2 text-sm" data-testid="bench-rows">
        {rows
          .filter((r) => r.which === which && r.set === set)
          .sort((a, b) => a.i - b.i)
          .map((r) => (
            <li key={`${r.which}-${r.set}-${r.i}`} className={r.error || r.wer > 0.2 || r.numbersOk === false ? 'text-red-700' : 'text-green-800'}>
              Câu {r.i + 1}: lỗi từ {pct(r.wer)} (bỏ dấu {pct(r.werNoTone)}){r.numbersOk === null ? '' : r.numbersOk ? ' · số đúng' : ` · số sai — ${r.detail}`}
              {r.error ? ` · lỗi ${r.error}` : ''}
              <span className="block text-neutral-500">nghe được: {r.heard || '(không có)'}</span>
            </li>
          ))}
      </ul>
      {!!rows.length && <textarea readOnly className="mt-4 h-40 w-full rounded border p-2 font-mono text-xs" value={report()} aria-label="Kết quả dạng chữ" data-testid="bench-report" />}
    </main>
  );
}
