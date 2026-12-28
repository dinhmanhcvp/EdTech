const made = new Map<string, Intl.NumberFormat>();
/** Số kiểu Việt. Giữ lại bộ định dạng: `toLocaleString` có tùy chọn tạo bộ mới mỗi lần, mô hình đang chạy viết hàng trăm số mỗi giây. */
export function viNumber(v: number, o: Intl.NumberFormatOptions): string {
  const k = `${o.maximumFractionDigits}|${o.minimumFractionDigits}|${o.maximumSignificantDigits}`;
  let f = made.get(k);
  if (!f) made.set(k, (f = new Intl.NumberFormat('vi-VN', o)));
  return f.format(v);
}
