'use client';

import React from 'react';
import katex from 'katex';

const SPLIT = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

/**
 * Đề bài / lựa chọn của thầy cô: chỉ phần nằm trong `$…$` (hoặc `$$…$$`) là công thức, vẽ bằng KaTeX; phần còn lại là chữ thường
 * (nút văn bản trơn, không bọc thẻ) — không tự đoán công thức trong câu tiếng Việt như "g = 10 m/s²".
 */
export function QText({text}: {text: string}) {
  const parts = (text || '').split(SPLIT);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const display = part.startsWith('$$');
        const tex = part.slice(display ? 2 : 1, display ? -2 : -1);
        let html: string;
        try {
          html = katex.renderToString(tex, {throwOnError: false, strict: false, displayMode: display, output: 'html'});
        } catch {
          return part;
        }
        return <span key={i} data-testid="qtext-math" className={display ? 'block overflow-x-auto py-1' : ''} dangerouslySetInnerHTML={{__html: html}} />;
      })}
    </>
  );
}
