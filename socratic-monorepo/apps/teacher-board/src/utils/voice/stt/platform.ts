/** iPhone / iPad: MỌI trình duyệt (kể cả Chrome) chạy trên WebKit, nhận giọng có sẵn là của Apple chứ không phải Google. iPadOS tự xưng là Mac nhưng có cảm ứng. */
export const isIOS = (nav: {userAgent?: string; maxTouchPoints?: number} | undefined = typeof navigator !== 'undefined' ? navigator : undefined): boolean =>
  !!nav && (/iPhone|iPad|iPod/.test(nav.userAgent ?? '') || (/Macintosh/.test(nav.userAgent ?? '') && (nav.maxTouchPoints ?? 0) > 1));
