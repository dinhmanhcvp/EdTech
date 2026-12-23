'use client';

import React, {useContext, useEffect, useState} from 'react';
import {MANUAL} from '../../utils/lab/hands/manual';
import {benchManual} from '../../utils/lab/hands/benchMoves';
import {keepNotes, notesOf, reportText, submitReport} from '../../utils/lab/hands/report';
import {LabIdContext} from './LabManual';

const BTN = 'rounded-full border px-3.5 font-medium';

/** Phiếu thực hành: xem lại dự đoán và số liệu, in ra; bài mở trong app học sinh thì nộp vào vở ghi. */
export const LabReport: React.FC<{title: string}> = ({title}) => {
  const id = useContext(LabIdContext);
  const [text, setText] = useState('');
  const [sent, setSent] = useState<'' | 'wait' | 'ok' | 'fail'>('');
  const [embedded, setEmbedded] = useState(false);
  useEffect(() => {
    setEmbedded(new URLSearchParams(window.location.search).get('nhung') === '1' && window.parent !== window);
    // vở ghi trả lời đã nhận phiếu hay chưa
    const heard = (e: MessageEvent) => {
      if (e.source === window.parent && e.data?.type === 'lab-report-saved') setSent('ok');
    };
    window.addEventListener('message', heard);
    return () => window.removeEventListener('message', heard);
  }, []);
  useEffect(() => {
    if (sent !== 'wait') return;
    const t = window.setTimeout(() => setSent('fail'), 4000);
    return () => window.clearTimeout(t);
  }, [sent]);
  const make = () => {
    const now = reportText(id, title, (MANUAL[id] ?? benchManual(id))?.steps.map((s) => s.do) ?? []);
    setText(now);
    return now;
  };
  const print = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.title = 'Phiếu thực hành';
    const pre = w.document.createElement('pre');
    pre.style.cssText = 'font:14px/1.6 system-ui,sans-serif;white-space:pre-wrap;margin:2cm';
    pre.textContent = `PHIẾU THỰC HÀNH\nHọ tên: ........................................  Lớp: ..............\n\n${make()}\n\nGiải thích và nhận xét của em:\n${'\n'.repeat(8)}`;
    w.document.body.appendChild(pre);
    w.print();
  };
  return (
    <section data-testid="lab-report" className="flex flex-col gap-2 border-t border-[#1D1B16]/10 pt-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" data-testid="lab-report-show" aria-expanded={!!text} onClick={() => (text ? setText('') : make())} className={`${BTN} border-[#1D1B16]/25 bg-white`}>
          {text ? 'Đóng phiếu' : 'Phiếu thực hành'}
        </button>
        <button type="button" data-testid="lab-report-print" onClick={print} className={`${BTN} border-[#1D1B16]/25 bg-white`}>
          In phiếu
        </button>
        {embedded && (
          <button
            type="button"
            data-testid="lab-report-send"
            onClick={() => {
              setSent('wait');
              // mã bài lấy đúng theo địa chỉ mà app học sinh đã mở (bài gộp có mã cũ)
              submitReport(new URLSearchParams(window.location.search).get('bai') ?? id, make());
            }}
            className={`${BTN} border-[#1F7A4D] bg-[#1F7A4D] text-white`}
          >
            Nộp vào vở ghi
          </button>
        )}
      </div>
      {sent && (
        <p role="status" className={sent === 'fail' ? 'text-[#C4261A]' : 'text-[#1F7A4D]'}>
          {{wait: 'Đang nộp…', ok: 'Đã ghi vào vở của em.', fail: 'Vở ghi chưa nhận được phiếu, hãy bấm nộp lại.'}[sent]}
        </p>
      )}
      {text && <pre data-testid="lab-report-text" className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-[#1D1B16]/15 bg-white px-3 py-2 font-sans leading-relaxed">{text}</pre>}
    </section>
  );
};

/** Ô dự đoán của bài hóa: viết trước khi rót chất đầu tiên, đi kèm phiếu. */
export const GuessBox: React.FC<{id: string}> = ({id}) => {
  const [text, setText] = useState(() => notesOf(id).guess[0] ?? '');
  return (
    <label className="flex flex-col gap-1">
      <b className="font-semibold text-[#2459C9]">Dự đoán trước khi làm: em nghĩ sẽ thấy gì ở từng ống?</b>
      <textarea
        data-testid="lab-guess"
        rows={2}
        value={text}
        onChange={(ev) => {
          setText(ev.target.value);
          keepNotes(id, {at: 0, guess: {0: ev.target.value}, open: {}});
        }}
        placeholder="Viết hoặc nói với cả lớp"
        className="w-full rounded-lg border border-[#1D1B16]/20 bg-white px-2 py-1.5 text-[#1D1B16]"
      />
    </label>
  );
};
