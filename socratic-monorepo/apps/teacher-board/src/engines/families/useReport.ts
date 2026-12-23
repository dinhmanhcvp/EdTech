import {useEffect, useRef} from 'react';
import {setReportSource} from '../../utils/lab/hands/report';

/** Bảng điều khiển của một bài đưa số liệu của mình vào phiếu thực hành. */
export function useReport(title: string | undefined, lines: () => string[]): void {
  const f = useRef(lines);
  f.current = lines;
  useEffect(() => (title === undefined ? undefined : setReportSource(title, () => f.current())), [title]);
}
