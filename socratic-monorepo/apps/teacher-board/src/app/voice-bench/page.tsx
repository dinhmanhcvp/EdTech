'use client';

import React, {useRef, useState} from 'react';
import {BENCH_SENTENCES, scoreSpeech} from '../../utils/voice/benchScore';
import {startStt} from '../../utils/voice/stt/manager';
import {chromeProvider} from '../../utils/voice/stt/chromeProvider';
import {serverProvider} from '../../utils/voice/stt/serverProvider';
import {TranscriptBuffer} from '../../utils/voice/stt/transcript';
import type {SttErrorCode, SttSession} from '../../utils/voice/stt/types';

type Which = 'chrome' | 'server';
interface Row {
  which: Which;
  i: number;
  heard: string;
  ok: boolean;
  detail: string;
  firstMs: number | null;
  correctMs: number | null;
  error?: string;
}

const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);

/**
 * So sánh nhận giọng nói trên chính bảng và giọng của thầy cô: đọc từng câu mẫu, trang chấm theo SỐ và ĐƠN VỊ hiểu được
 * (điều quyết định mô hình vẽ đúng), đo thời gian tới chữ đầu và tới khi đủ số đúng. Dùng để chọn nhà cung cấp chính.
 */
export default function VoiceBenchPage() {
  const [which, setWhich] = useState<Which>('chrome');
  const [idx, setIdx] = useState(0);
  const [live, setLive] = useState('');
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const sess = useRef<SttSession | null>(null);

  const stop = () => {
    sess.current?.stop();
    sess.current = null;
    setRunning(false);
  };

  const run = () => {
    stop();
    const sentence = BENCH_SENTENCES[idx];
    const buf = new TranscriptBuffer();
    const t0 = performance.now();
    let firstMs: number | null = null;
    let correctMs: number | null = null;
    let done = false;
    const finish = (error?: SttErrorCode) => {
      if (done) return;
      done = true;
      const text = buf.text();
      const sc = scoreSpeech(text, sentence.expect);
      setRows((r) => [...r, {which, i: idx, heard: text, ok: sc.ok, detail: [...sc.wrong, ...sc.missing.map((k) => `${k}: thiếu`)].join('; '), firstMs, correctMs, error}]);
      stop();
    };
    const onText = () => {
      const now = performance.now() - t0;
      if (firstMs === null && buf.text()) firstMs = Math.round(now);
      setLive(buf.text());
      if (correctMs === null && scoreSpeech(buf.text(), sentence.expect).ok) {
        correctMs = Math.round(now);
        setTimeout(finish, 800); // chờ thêm một nhịp để bắt số thừa
      }
    };
    setLive('');
    setRunning(true);
    sess.current = startStt(which === 'server' ? [serverProvider()] : [chromeProvider()], {
      onPartial: (t) => (buf.setInterim(t), onText()),
      onFinal: (t) => (buf.addFinal(t), onText()),
      onError: (c) => finish(c),
      onEnd: () => finish(),
    });
    setTimeout(() => !done && finish(), 15000);
  };

  const mine = rows.filter((r) => r.which === which);
  const summary = (w: Which) => {
    const rs = rows.filter((r) => r.which === w);
    return {n: rs.length, ok: rs.filter((r) => r.ok).length, first: median(rs.map((r) => r.firstMs).filter((x): x is number => x !== null)), correct: median(rs.filter((r) => r.ok).map((r) => r.correctMs as number))};
  };

  return (
    <main className="mx-auto max-w-3xl p-6 text-[#1D1B16]" data-testid="voice-bench">
      <h1 className="text-xl font-semibold">So sánh nhận giọng nói (đòn bẩy)</h1>
      <p className="mt-1 text-sm text-neutral-600">Chọn nhà cung cấp, bấm “Nói”, đọc to câu mẫu. Trang chấm theo số và đơn vị hiểu được. Đổi nhà cung cấp rồi đọc lại đúng các câu đó.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(['chrome', 'server'] as Which[]).map((w) => (
          <button key={w} type="button" aria-pressed={which === w} onClick={() => setWhich(w)} className={`min-h-[44px] rounded-full border px-4 text-sm ${which === w ? 'bg-[#1D1B16] text-white' : 'bg-white'}`}>
            {w === 'chrome' ? 'Chrome (miễn phí)' : 'Máy chủ (Soniox)'}
          </button>
        ))}
        <select value={idx} onChange={(e) => setIdx(Number(e.target.value))} className="min-h-[44px] rounded border px-2 text-sm" aria-label="Câu mẫu">
          {BENCH_SENTENCES.map((_, i) => (
            <option key={i} value={i}>
              Câu {i + 1}
              {rows.some((r) => r.i === i && r.which === which) ? ' ✓' : ''}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-4 rounded-xl border bg-[#F8F7F4] p-4 text-lg leading-relaxed">{BENCH_SENTENCES[idx].text}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={running ? stop : run} className="min-h-[48px] rounded-full bg-[#C4261A] px-6 text-white">
          {running ? 'Dừng' : 'Nói'}
        </button>
        <button type="button" onClick={() => setIdx((i) => Math.min(BENCH_SENTENCES.length - 1, i + 1))} className="min-h-[48px] rounded-full border px-5">
          Câu tiếp
        </button>
      </div>
      <p className="mt-3 min-h-[2.5rem] text-sm text-neutral-700" data-testid="bench-live">{live || (running ? 'Đang nghe…' : '')}</p>

      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-left text-neutral-500">
            <th>Nhà cung cấp</th>
            <th>Số câu</th>
            <th>Đúng</th>
            <th>Tới chữ đầu</th>
            <th>Tới đủ số đúng</th>
          </tr>
        </thead>
        <tbody>
          {(['chrome', 'server'] as Which[]).map((w) => {
            const s = summary(w);
            return (
              <tr key={w} className="border-t">
                <td>{w === 'chrome' ? 'Chrome' : 'Soniox'}</td>
                <td>{s.n}</td>
                <td>{s.n ? `${s.ok}/${s.n} (${Math.round((100 * s.ok) / s.n)}%)` : '—'}</td>
                <td>{s.first !== null ? `${s.first} ms` : '—'}</td>
                <td>{s.correct !== null ? `${s.correct} ms` : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ul className="mt-3 space-y-1 text-sm">
        {mine.map((r, k) => (
          <li key={k} className={r.ok ? 'text-green-700' : 'text-red-700'}>
            Câu {r.i + 1}: {r.ok ? 'đúng' : r.error ? `lỗi ${r.error}` : `sai — ${r.detail}`}
            <span className="block text-neutral-500">nghe được: {r.heard || '(không có)'}</span>
          </li>
        ))}
      </ul>
      {!!rows.length && (
        <button type="button" className="mt-3 min-h-[44px] rounded-full border px-4 text-sm" onClick={() => navigator.clipboard?.writeText(JSON.stringify(rows, null, 2))}>
          Chép kết quả (JSON)
        </button>
      )}
    </main>
  );
}
