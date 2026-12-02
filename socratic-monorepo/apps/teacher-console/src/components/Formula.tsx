'use client';

import React, {useMemo} from 'react';
import katex from 'katex';

/** Công thức LaTeX hiển thị đúng dạng (như sẽ hiện trên bảng). Gõ sai thì hiện nguyên văn màu đỏ thay vì làm hỏng trang. */
export function Formula({latex, block = false}: {latex: string; block?: boolean}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {displayMode: block, throwOnError: false, strict: false, errorColor: '#be123c'});
    } catch {
      return '';
    }
  }, [latex, block]);
  if (!latex.trim()) return null;
  return html ? <span data-testid="formula" dangerouslySetInnerHTML={{__html: html}} /> : <code data-testid="formula">{latex}</code>;
}
