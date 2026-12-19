/**
 * Các thanh nổi đè lên bảng (trang / thu phóng góc trái trên, tên bảng và tình trạng AI góc phải trên, thông báo giữa trên):
 * phần tử gắn `data-board-chrome`. Nhãn, thanh tiêu đề của hình đặt sát mép trên bảng hay bị chúng che → đo chỗ thật trên màn hình rồi dịch ra.
 */
export const BOARD_CHROME_ATTR = 'data-board-chrome';

export interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** khung (tọa độ màn hình) của các thanh nổi đang hiện */
export function boardChromeRects(): ScreenRect[] {
  if (typeof document === 'undefined') return [];
  return Array.from(document.querySelectorAll(`[${BOARD_CHROME_ATTR}]`))
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
    .map((r) => ({left: r.left, top: r.top, right: r.right, bottom: r.bottom}));
}

const hits = (a: ScreenRect, b: ScreenRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/**
 * Độ dời (px màn hình) nhỏ nhất để khung `r` không còn bị thanh nổi nào che và vẫn nằm trong màn hình rộng `viewW`.
 * `prefer: 'x'`: thử dời ngang trước (sang phải thanh bên trái / sang trái thanh bên phải), không được mới dời xuống; mặc định chọn cách dời ít nhất.
 * Không bị che, hoặc không có chỗ: {dx: 0, dy: 0}.
 */
export function clearOfChrome(r: ScreenRect, chrome: ScreenRect[], viewW: number, prefer?: 'x', gap = 6): {dx: number; dy: number} {
  const hit = chrome.filter((c) => hits(r, c));
  if (!hit.length) return {dx: 0, dy: 0};
  const free = ([dx, dy]: [number, number]) => {
    const q = {left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy};
    return q.left >= 0 && q.right <= viewW && chrome.every((c) => !hits(q, c));
  };
  // dời tiếp qua cả thanh nằm kề (dời sang phải thanh trang lại chạm thanh thu phóng)
  const slide = (dir: 1 | -1, axis: 'x' | 'y'): [number, number] | null => {
    let d = 0;
    for (let k = 0; k < 6; k++) {
      const q = axis === 'x' ? {...r, left: r.left + d, right: r.right + d} : {...r, top: r.top + d, bottom: r.bottom + d};
      const on = chrome.filter((c) => hits(q, c));
      if (!on.length) return axis === 'x' ? [d, 0] : [0, d];
      d = axis === 'x' ? (dir > 0 ? Math.max(...on.map((c) => c.right + gap - r.left)) : Math.min(...on.map((c) => c.left - gap - r.right))) : Math.max(...on.map((c) => c.bottom + gap - r.top));
    }
    return null;
  };
  const xs = [slide(1, 'x'), slide(-1, 'x')].filter((m): m is [number, number] => !!m && free(m));
  const ys = [slide(1, 'y')].filter((m): m is [number, number] => !!m && free(m));
  const size = (m: [number, number]) => Math.abs(m[0]) + Math.abs(m[1]);
  const pick = (ms: [number, number][]) => ms.sort((a, b) => size(a) - size(b))[0];
  const best = prefer === 'x' ? pick(xs) ?? pick(ys) : pick([...xs, ...ys]);
  return best ? {dx: best[0], dy: best[1]} : {dx: 0, dy: 0};
}

/**
 * Độ dời (px bố cục của phần tử, đã tính phóng to / thu nhỏ của bảng) để phần tử `el` ra khỏi thanh nổi.
 * `applied`: độ dời đang áp cho phần tử (để tính từ chỗ gốc, không cộng dồn).
 */
export function chromeShiftFor(el: HTMLElement, applied: {dx: number; dy: number}, prefer?: 'x'): {dx: number; dy: number} {
  if (typeof window === 'undefined' || !el.offsetWidth) return {dx: 0, dy: 0};
  const r = el.getBoundingClientRect();
  const s = r.width / el.offsetWidth || 1;
  const base = {left: r.left - applied.dx * s, right: r.right - applied.dx * s, top: r.top - applied.dy * s, bottom: r.bottom - applied.dy * s};
  const m = clearOfChrome(base, boardChromeRects(), window.innerWidth, prefer);
  return {dx: m.dx / s, dy: m.dy / s};
}
