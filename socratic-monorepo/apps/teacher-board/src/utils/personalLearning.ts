/**
 * Học theo từng giáo viên ngay trên máy (đợt Q2 của "càng dùng càng tốt", docs/ideas/VONG_QUAY_SU_DUNG.md):
 *  - V2 nét viết: mỗi lần giáo viên bấm "Sửa chữ" và gõ lại đúng, ký hiệu nào bộ đọc trên máy đọc sai được lưu thành MẪU NÉT RIÊNG
 *    (đám điểm chuẩn hóa + ký tự đúng). Lần sau bộ đọc ưu tiên mẫu của chính người đó.
 *  - V4 chọn mô phỏng: giáo viên bấm "Không phải mô hình này?" và chọn mô hình khác → lần sau cùng câu đó mở thẳng mô hình đã chọn.
 * Dữ liệu chỉ nằm trên máy (localStorage), tách theo giáo viên đang mở bảng (mã giáo viên); không gửi nét bút đi đâu.
 */
import {glyphCloud, setPersonalGlyphs, type PersonalGlyph, type Pt} from './inkRecognizer';
import {fold} from './presets';
import {loadAccess} from './teacherAccess';

const MAX_GLYPHS = 150;
const MAX_PER_CHAR = 4;
const MAX_ROUTES = 200;

interface Store {
  glyphs: (PersonalGlyph & {at: number})[];
  routes: Record<string, {tpl: string; n: number; at: number}>;
}

const who = () => loadAccess()?.teacher.id || 'local';
const key = () => `personal_learning:${who()}`;

function read(): Store {
  try {
    const v = JSON.parse((typeof window !== 'undefined' && window.localStorage.getItem(key())) || 'null');
    if (v && Array.isArray(v.glyphs) && v.routes && typeof v.routes === 'object') return v as Store;
  } catch {
    /* hỏng hoặc bị chặn */
  }
  return {glyphs: [], routes: {}};
}
function write(s: Store): void {
  try {
    window.localStorage.setItem(key(), JSON.stringify(s));
  } catch {
    /* hết chỗ / bị chặn: bỏ qua, bảng vẫn chạy */
  }
}

/** Nạp mẫu nét riêng của giáo viên đang mở bảng vào bộ đọc (gọi khi mở bảng, đổi giáo viên, sau khi học thêm). */
export function syncPersonalGlyphs(): number {
  const g = read().glyphs;
  setPersonalGlyphs(g);
  return g.length;
}

/**
 * Giáo viên sửa chữ: so từng ký hiệu bộ đọc đã chọn với chữ gõ lại (bỏ khoảng trắng). Chỉ học khi khớp được từng vị trí
 * (cùng số ký tự); ký hiệu đọc đúng thì thôi, đọc sai thì lưu nét của nó với ký tự đúng. Trả số mẫu mới học.
 */
export function learnFromCorrection(symbols: {ch: string; strokes: Pt[][]}[] | undefined, typed: string): number {
  if (!symbols?.length) return 0;
  const target = typed.replace(/\s+/g, '');
  if (!target || target.length > 60) return 0;
  const total = symbols.reduce((n, s) => n + s.ch.length, 0);
  if (total !== target.length) return 0;
  const learned: (PersonalGlyph & {at: number})[] = [];
  let i = 0;
  for (const s of symbols) {
    const want = target.slice(i, i + s.ch.length);
    i += s.ch.length;
    if (want === s.ch) continue;
    // ký hiệu gộp nhiều ký tự (vd "//") mà chữ sửa khác hẳn: không biết nét nào ứng với ký tự nào → không học
    if (s.ch.length !== 1 || !s.strokes.length) return 0;
    learned.push({c: want, pts: glyphCloud(s.strokes), at: Date.now()});
  }
  if (!learned.length) return 0;
  const st = read();
  for (const g of learned) {
    const same = st.glyphs.filter((x) => x.c === g.c);
    if (same.length >= MAX_PER_CHAR) st.glyphs.splice(st.glyphs.indexOf(same[0]), 1);
    st.glyphs.push(g);
  }
  if (st.glyphs.length > MAX_GLYPHS) st.glyphs.splice(0, st.glyphs.length - MAX_GLYPHS);
  write(st);
  setPersonalGlyphs(st.glyphs);
  return learned.length;
}

/** Khóa của một câu yêu cầu: bỏ dấu, chữ thường, bỏ lệnh LaTeX và khoảng trắng thừa. */
export const routeKey = (q: string): string =>
  fold(q.replace(/\\(?:text|mathrm)\s*\{([^{}]*)\}/g, '$1').replace(/\\[a-zA-Z]+/g, ' '))
    .replace(/[{}$]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

/** Lần trước giáo viên này đã chọn lại mô hình nào cho câu này (nếu có). */
export function preferredRoute(q: string): string | null {
  const k = routeKey(q);
  return (k && read().routes[k]?.tpl) || null;
}

export function rememberRoute(q: string, tpl: string): void {
  const k = routeKey(q);
  if (!k) return;
  const st = read();
  const cur = st.routes[k];
  st.routes[k] = {tpl, n: cur?.tpl === tpl ? cur.n + 1 : 1, at: Date.now()};
  const keys = Object.keys(st.routes);
  if (keys.length > MAX_ROUTES) {
    keys.sort((a, b) => st.routes[a].at - st.routes[b].at).slice(0, keys.length - MAX_ROUTES).forEach((x) => delete st.routes[x]);
  }
  write(st);
}

/** Xóa mọi thứ bảng đã học của giáo viên này (nút ở hộp Cài đặt AI). */
export function forgetPersonal(): void {
  write({glyphs: [], routes: {}});
  setPersonalGlyphs([]);
}

export function personalStats(): {glyphs: number; routes: number} {
  const st = read();
  return {glyphs: st.glyphs.length, routes: Object.keys(st.routes).length};
}
