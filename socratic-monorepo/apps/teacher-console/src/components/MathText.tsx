'use client';

import React, {useMemo} from 'react';
import katex from 'katex';

/** Tách câu có công thức xen giữa ($...$, $$...$$, \(...\)) thành đoạn chữ và đoạn công thức. */
export function splitMath(text: string): {math: boolean; s: string}[] {
  const out: {math: boolean; s: string}[] = [];
  const re = /\$\$([^$]+)\$\$|\$([^$]+)\$|\\\((.+?)\\\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({math: false, s: text.slice(last, m.index)});
    out.push({math: true, s: (m[1] ?? m[2] ?? m[3]).trim()});
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({math: false, s: text.slice(last)});
  return out;
}

/** Chữ có công thức xen giữa: phần công thức vẽ bằng KaTeX (cùng cách bảng vẽ), gõ sai thì hiện nguyên văn. */
export function MathText({text}: {text: string}) {
  const parts = useMemo(() => splitMath(text || ''), [text]);
  return (
    <>
      {parts.map((p, i) => {
        if (!p.math) return <React.Fragment key={i}>{p.s}</React.Fragment>;
        let html = '';
        try {
          html = katex.renderToString(p.s, {throwOnError: false, strict: false, errorColor: '#be123c'});
        } catch {
          html = '';
        }
        return html ? <span key={i} data-testid="math-inline" dangerouslySetInnerHTML={{__html: html}} /> : <code key={i}>{p.s}</code>;
      })}
    </>
  );
}
