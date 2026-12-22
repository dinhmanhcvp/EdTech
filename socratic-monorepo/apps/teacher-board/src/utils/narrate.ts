/**
 * Đọc cho học sinh khiếm thị: máy đọc to (giọng tiếng Việt của trình duyệt, không cần mạng) mô tả mô hình
 * và những gì vừa đổi khi thầy thao tác; cùng câu đó vào một vùng `aria-live` ẩn cho máy đọc màn hình.
 * Bật / tắt lưu ở localStorage, dùng chung cho mọi mô hình trên bảng.
 */
export const NARRATE_KEY = 'socratic.narrate';
const listeners = new Set<(on: boolean) => void>();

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
  if (!on && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  listeners.forEach((f) => f(on));
}
export function onNarrate(f: (on: boolean) => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

// đơn vị sau con số → chữ, để giọng tiếng Việt đọc đúng (dài trước ngắn: mT trước T)
const UNITS: [string, string][] = [
  ['m/s²', 'mét trên giây bình phương'], ['m/s', 'mét trên giây'], ['km/h', 'ki-lô-mét trên giờ'], ['mol/L', 'mol trên lít'],
  ['µm', 'mi-crô-mét'], ['nm', 'na-nô-mét'], ['mm', 'mi-li-mét'], ['cm', 'xăng-ti-mét'], ['km', 'ki-lô-mét'],
  ['mT', 'mi-li-tét-la'], ['µT', 'mi-crô-tét-la'], ['mA', 'mi-li-am-pe'], ['kJ', 'ki-lô-jun'], ['kg', 'ki-lô-gam'], ['Hz', 'héc'], ['kPa', 'ki-lô-pát-xcan'],
  ['°C', 'độ C'], ['°', 'độ'], ['%', 'phần trăm'], ['Ω', 'ôm'], ['T', 'tét-la'], ['A', 'am-pe'], ['V', 'vôn'], ['W', 'oát'], ['J', 'jun'], ['N', 'niu-tơn'],
  ['K', 'ken-vin'], ['Pa', 'pát-xcan'], ['s', 'giây'], ['m', 'mét'], ['g', 'gam'], ['L', 'lít'],
];
const esc = (u: string) => u.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const UNIT_RE = new RegExp(`(\\d)\\s*(${UNITS.map(([u]) => esc(u)).join('|')})(?![\\p{L}\\d])`, 'gu');
const UNIT_OF = new Map(UNITS);

const SIGNS: Record<string, string> = {
  '≈': 'xấp xỉ', '×': 'nhân', '→': 'thành', '⇌': 'cân bằng với', '⇔': 'tương đương', '=': 'bằng', '+': 'cộng', '<': 'nhỏ hơn', '>': 'lớn hơn', '≤': 'nhỏ hơn hoặc bằng', '≥': 'lớn hơn hoặc bằng',
  '≫': 'lớn hơn nhiều', '∝': 'tỉ lệ với', '√': 'căn', '∪': 'hợp', '∩': 'giao', '⊥': 'vuông góc', '′': 'phẩy', '|': ',', '▶': '', '\u20d7': '',
};
const SIGN_RE = /[≈×→⇌⇔=+<>≤≥≫∝√∪∩⊥′|▶\u20d7]/g;

/** Chữ hiện trên bảng → câu đọc: đơn vị thành chữ, kí hiệu thành lời. */
export function speechText(s: string): string {
  return s
    .replace(UNIT_RE, (_, d: string, u: string) => `${d} ${UNIT_OF.get(u)}`)
    .replace(/(\d)\s*·\s*(?=10[⁻⁰¹²³⁴-⁹])/g, '$1 nhân ')
    // điện tích ion (Cu²⁺, OH⁻) trước, số mũ (10⁻⁵, m²) sau
    .replace(/([²³⁴-⁹]?)([⁺⁻])(?![⁰¹²³⁴-⁹])/g, (_, n: string, sign: string) => ` ${n ? `${'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(n)} ` : ''}${sign === '⁺' ? 'cộng' : 'trừ'} `)
    .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080))
    .replace(/\s−\s/g, ' trừ ')
    .replace(SIGN_RE, (c) => ` ${SIGNS[c]} `)
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (x) => ` mũ ${[...x].map((c) => (c === '⁻' ? 'âm ' : String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)))).join('')} `)
    .replace(/(\d)\s*[−–-]\s*(?=\d)/g, '$1 đến ')
    .replace(/[−–-](?=\d)/g, 'âm ')
    .replace(/[$\\{}]/g, ' ')
    .replace(/mét\s+mũ 2(?!\d)/g, 'mét vuông')
    .replace(/mét\s+mũ 3(?!\d)/g, 'mét khối')
    .replace(/·/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/\s+(?=[,.;:?!)])/g, '')
    .trim();
}

/** Giọng tiếng Việt của máy / trình duyệt (danh sách giọng nạp muộn: nghe `voiceschanged`). */
export function viVoice(): SpeechSynthesisVoice | undefined {
  if (typeof speechSynthesis === 'undefined') return undefined;
  return speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('vi'));
}

let live: HTMLElement | null = null;
/** Đọc to câu `text`. cut = bỏ câu đang đọc dở (trạng thái mới thay trạng thái cũ). */
export function speak(text: string, cut = false): void {
  const t = speechText(text);
  if (!t || typeof document === 'undefined') return;
  if (!live) {
    live = document.createElement('div');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('data-testid', 'narrate-live');
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    document.body.appendChild(live);
  }
  live.textContent = t;
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return;
  if (cut) speechSynthesis.cancel();
  const vi = viVoice();
  // giọng nước ngoài đọc tiếng Việt thành vô nghĩa: thà im và báo trên nút (NarrateToggle)
  if (!vi && speechSynthesis.getVoices().length) return;
  // từng câu một: trình duyệt hay cắt ngang câu đọc quá dài
  for (const part of t.split(/(?<=[.!?;])\s+/)) {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = 'vi-VN';
    u.rate = 0.95;
    if (vi) u.voice = vi;
    speechSynthesis.speak(u);
  }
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
