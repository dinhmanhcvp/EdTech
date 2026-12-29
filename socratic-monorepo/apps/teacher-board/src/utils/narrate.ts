/**
 * Đọc cho học sinh khiếm thị: máy đọc to bằng giọng tiếng Việt (của trình duyệt, không có thì qua máy chủ) mô tả mô hình
 * và những gì vừa đổi khi thầy thao tác; cùng câu đó vào một vùng `aria-live` ẩn cho máy đọc màn hình.
 * Bật / tắt lưu ở localStorage, dùng chung cho mọi mô hình trên bảng.
 */
import {sayVi, setViRate, speechText, stopVi, viRate} from '@socratic/types';
import {apiBase} from './apiBase';
export {speechText};

export const NARRATE_KEY = 'socratic.narrate';
/** thầy cô chạm nút đọc: micro đang mở thì tắt để nhường loa */
export const ASK_ALOUD = 'narrate:ask-aloud';
export const readAloud = (text: string): void => {
  window.dispatchEvent(new Event(ASK_ALOUD));
  speak(text, true);
};
const listeners = new Set<(on: boolean) => void>();

const RATES = [1, 1.25, 1.5, 1.75, 2];
/** sang tốc độ đọc kế tiếp, hết thì về mức đầu */
export const nextNarrateRate = (): number => setViRate(RATES[(RATES.indexOf(viRate()) + 1) % RATES.length]);

export const narrateOn = (): boolean => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(NARRATE_KEY) === '1';
  } catch {
    return false;
  }
};
export function setNarrate(on: boolean): void {
  try {
    localStorage.setItem(NARRATE_KEY, on ? '1' : '0');
  } catch {
    /* chế độ riêng tư: chỉ giữ trong phiên */
  }
  if (!on) {
    waiting = '';
    stopVi();
  }
  if (on) window.dispatchEvent(new Event(ASK_ALOUD));
  listeners.forEach((f) => f(on));
}
export function onNarrate(f: (on: boolean) => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

let live: HTMLElement | null = null;
/** Đọc to câu `text`. cut = bỏ câu đang đọc dở (trạng thái mới thay trạng thái cũ). */
export function speak(text: string, cut = false): void {
  const t = speechText(text);
  if (!t || typeof document === 'undefined') return;
  if (!live) {
    live = document.createElement('div');
    live.lang = 'vi';
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('data-testid', 'narrate-live');
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    document.body.appendChild(live);
  }
  live.textContent = t;
  if (held) waiting = t;
  else read(t, cut);
}
/** Câu máy đang đọc, hoặc vừa đọc xong độ 2 giây ('' = không đọc): để micro không coi tiếng máy là lời thầy cô. */
export const speakingText = (): string => (Date.now() < saidUntil ? said : '');
let said = '';
let saidUntil = 0;
function read(t: string, cut: boolean): void {
  const now = Date.now();
  if (cut || now >= saidUntil) [said, saidUntil] = ['', now + 2000];
  said += ` ${t}`;
  // shortcut: ước theo độ dài (độ 14 chữ cái mỗi giây) chứ không theo lúc loa thật sự im, đủ cho việc lọc tiếng vọng
  saidUntil += (t.length * 70) / viRate();
  sayVi(t, apiBase(), cut);
}

let held = false;
let waiting = '';
/** Thầy cô đang nói vào micro: ngừng đọc để micro không nghe chính tiếng máy; nói xong thì đọc lời mới nhất. */
export function holdSpeech(on: boolean): void {
  if (on === held) return;
  held = on;
  if (on) {
    stopVi();
    saidUntil = Math.min(saidUntil, Date.now() + 2000); // chữ micro nghe được tới chậm hơn tiếng
  } else if (waiting) read(waiting, true);
  waiting = '';
}

/** Những dòng [nhãn, giá trị] đã đổi so với lần đọc trước (dòng mới cũng tính là đổi). */
export function changedLines(prev: Map<string, string>, now: [string, string][]): [string, string][] {
  return now.filter(([l, v]) => prev.get(l) !== v);
}

/** "12,6 mT" → [12.6, "mT"] (số viết kiểu Việt: chấm ngăn nghìn, phẩy thập phân) */
const numUnit = (v: string): [number, string] | null => {
  const m = /^([−-]?)(\d[\d.\s]*(?:,\d+)?)(\D.*)?$/.exec(v.trim());
  return m ? [Number(m[2].replace(/[.\s]/g, '').replace(',', '.')) * (m[1] ? -1 : 1), (m[3] ?? '').trim()] : null;
};
/** Câu đọc cho một dòng vừa đổi: số cùng đơn vị thì nói tăng / giảm từ đâu tới đâu. */
export function changePhrase(label: string, prev: string | undefined, now: string): string {
  const a = prev === undefined ? null : numUnit(prev);
  const b = numUnit(now);
  if (a && b && a[1] === b[1] && a[0] !== b[0]) return `${label} ${b[0] > a[0] ? 'tăng' : 'giảm'} từ ${prev} ${b[0] > a[0] ? 'lên' : 'xuống'} ${now}`;
  if (a && b && prev !== now) return `${label} đổi từ ${prev} thành ${now}`;
  return `${label}: ${now}`;
}

/** Dáng một đường đồ thị thành lời, từ các điểm mẫu [x, y] (bỏ điểm không xác định). */
export function curveWords(pts: [number, number][], fmt: (v: number) => string): string {
  const q = pts.filter(([, y]) => Number.isFinite(y));
  if (q.length < 2) return 'không có giá trị trong khoảng đang xem';
  const [a, z] = [q[0], q[q.length - 1]];
  const hi = q.reduce((m, c) => (c[1] > m[1] ? c : m));
  const lo = q.reduce((m, c) => (c[1] < m[1] ? c : m));
  const eps = (hi[1] - lo[1]) * 0.01;
  if (hi[1] - lo[1] <= Math.abs(hi[1]) * 1e-6) return `nằm ngang ở mức ${fmt(a[1])}`;
  if (q.every((c, i) => !i || c[1] >= q[i - 1][1] - eps)) return `đi lên từ ${fmt(a[1])} tới ${fmt(z[1])}`;
  if (q.every((c, i) => !i || c[1] <= q[i - 1][1] + eps)) return `đi xuống từ ${fmt(a[1])} tới ${fmt(z[1])}`;
  return `bắt đầu ở ${fmt(a[1])}, cao nhất ${fmt(hi[1])} tại hoành độ ${fmt(hi[0])}, thấp nhất ${fmt(lo[1])} tại hoành độ ${fmt(lo[0])}, kết thúc ở ${fmt(z[1])}`;
}
