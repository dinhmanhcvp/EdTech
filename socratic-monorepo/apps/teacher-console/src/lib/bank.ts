// Logic thuần của kho bài tập: bốc đề theo ma trận mức độ, giỏ câu đã chọn, gợi ý điểm từ kết quả AI chấm từng bước.
import type {BankQuestion, Level, StepGrade} from './hub';

export const LEVEL_LABEL: Record<Level, string> = {nb: 'Nhận biết', th: 'Thông hiểu', vd: 'Vận dụng'};
export const TYPE_LABEL: Record<string, string> = {choice: 'Trắc nghiệm', truefalse: 'Đúng/Sai', short: 'Trả lời ngắn', essay: 'Tự luận', open: 'Tự luận mở'};

/** Bảng đặc tả xem trước từ giỏ đề: nội dung (bài) × mức độ → số câu (mỗi câu 1 điểm nếu chưa đặt điểm). */
export function specPreview(cart: BankQuestion[]): {topic: string; nb: number; th: number; vd: number; total: number}[] {
  const rows = new Map<string, {topic: string; nb: number; th: number; vd: number; total: number}>();
  cart.forEach((q) => {
    const topic = q.kcLabel || q.lessonTitle || 'Khác';
    const r = rows.get(topic) ?? {topic, nb: 0, th: 0, vd: 0, total: 0};
    r[q.level ?? 'th'] += 1;
    r.total += 1;
    rows.set(topic, r);
  });
  return [...rows.values()];
}

/** Bộ sinh số giả ngẫu nhiên có hạt giống (bốc lại cùng hạt → cùng đề, để "Đổi đề" có thể quay lại). */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/**
 * Bốc câu theo ma trận {nb, th, vd} từ kho (đã lọc theo môn/lớp/bài), không trùng câu đang có trong giỏ.
 * Câu bị nhiều giáo viên báo sai (`review.flagged`) không được bốc tự động.
 * Thiếu câu ở một mức thì lấy hết câu của mức đó và báo `short` để giáo viên biết (không bù bằng mức khác).
 */
export function pickMatrix(pool: BankQuestion[], counts: Record<Level, number>, seed: number, exclude: string[] = []): {picked: BankQuestion[]; short: Partial<Record<Level, number>>} {
  const rand = rng(seed);
  const taken = new Set(exclude);
  const picked: BankQuestion[] = [];
  const short: Partial<Record<Level, number>> = {};
  (Object.keys(counts) as Level[]).forEach((lv) => {
    const want = Math.max(0, Math.floor(counts[lv] || 0));
    const cands = pool.filter((q) => (q.level ?? 'th') === lv && !taken.has(q.id) && !q.review?.flagged); // câu bị nhiều GV báo sai: không tự bốc
    for (let i = cands.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [cands[i], cands[j]] = [cands[j], cands[i]];
    }
    const got = cands.slice(0, want);
    got.forEach((q) => taken.add(q.id));
    picked.push(...got);
    if (got.length < want) short[lv] = want - got.length;
  });
  return {picked, short};
}

/** Thêm câu vào giỏ (bỏ câu trùng id), giữ thứ tự chọn. */
export const addToCart = (cart: BankQuestion[], items: BankQuestion[]): BankQuestion[] => [...cart, ...items.filter((q) => !cart.some((c) => c.id === q.id))];

export function moveInCart(cart: BankQuestion[], id: string, d: -1 | 1): BankQuestion[] {
  const i = cart.findIndex((q) => q.id === id);
  const j = i + d;
  if (i < 0 || j < 0 || j >= cart.length) return cart;
  const next = cart.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function levelCounts(cart: BankQuestion[]): Record<Level, number> {
  const out: Record<Level, number> = {nb: 0, th: 0, vd: 0};
  cart.forEach((q) => (out[q.level ?? 'th'] += 1));
  return out;
}

const CART_KEY = 'console_bank_cart';
export function loadCart(): BankQuestion[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(v) ? v.filter((q) => q && typeof q.id === 'string' && typeof q.text === 'string') : [];
  } catch {
    return [];
  }
}
export function saveCart(cart: BankQuestion[]): void {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    /* trình duyệt chặn lưu trữ: giỏ chỉ sống trong phiên */
  }
}

/**
 * Điểm gợi ý (0–1) từ kết quả AI chấm từng bước: đáp số cuối đúng và không bước sai → 1; có bước sai → tỉ lệ bước đúng trước
 * bước sai đầu tiên, làm tròn về 0 / 0,25 / 0,5 / 0,75. Chưa có kết quả hoặc chỉ máy kiểm → null (giáo viên tự quyết).
 */
export function suggestScore(g: StepGrade | null | undefined): number | null {
  const steps = g?.steps ?? [];
  if (!g || !steps.length || g.status !== 'GRADED') return null;
  if (typeof g.rubric_score === 'number') return Math.round(Math.max(0, Math.min(1, g.rubric_score)) * 10000) / 10000; // theo biểu điểm: giải trình được từng ý
  const first = g.first_error ?? null;
  if (first === null) return g.final_correct === false ? 0.5 : 1;
  const ratio = first / steps.length;
  return Math.round(ratio * 4) / 4;
}
