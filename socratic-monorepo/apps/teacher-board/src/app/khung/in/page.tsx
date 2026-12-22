'use client';
import React from 'react';
import {CHALK_CMD_LABEL, CHALK_CMDS} from '../../../utils/chalkFrame';

const ICON: Record<string, string> = {visualize: '✦', undo: '↶', erase: '⌫', ask: '?', page: '＋', hand: '✋'};

/** Trang in dải nút dán mép bảng phấn: mỗi ô 13,5 × 9 cm, in A4 ngang (4 ô một trang, ô 5–6 sang trang sau), cắt rồi dán nối nhau. */
export default function InDaiNut() {
  return (
    <main className="p-6 print:p-0" data-testid="khung-in">
      <style>{'@page { size: A4 landscape; margin: 8mm; } @media print { .no-print { display: none } }'}</style>
      <div className="no-print mb-4 flex items-center gap-3 text-sm text-[#4B473D]">
        <button type="button" onClick={() => window.print()} className="rounded-full bg-[#1D1B16] px-4 py-2 text-[#F3EFE6]">
          In
        </button>
        In khổ A4 ngang, cắt theo viền, dán sát mép dưới vùng viết theo thứ tự này rồi vào /khung → “Đặt dải nút”.
      </div>
      <div className="flex flex-wrap gap-0">
        {CHALK_CMDS.map((c) => (
          <div
            key={c}
            data-testid={`in-${c}`}
            className="flex flex-col items-center justify-center border-2 border-dashed border-[#1D1B16] text-[#1D1B16]"
            style={{width: '13.5cm', height: '9cm', breakInside: 'avoid'}}
          >
            <span style={{fontSize: '3.2cm', lineHeight: 1}}>{ICON[c]}</span>
            <span style={{fontSize: '1.1cm', fontWeight: 700}}>{CHALK_CMD_LABEL[c]}</span>
            <span style={{fontSize: '0.45cm'}} className="mt-2 text-[#4B473D]">
              chạm nhanh
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
