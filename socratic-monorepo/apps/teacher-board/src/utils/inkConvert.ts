// apps/teacher-board/src/utils/inkConvert.ts
/**
 * "Chữ viết tay → văn bản & công thức chuẩn".
 *  - Bước 1 (tức thì, cục bộ): inkRecognizer → hiện kết quả ngay (vài chục ms, không cần mạng/khóa).
 *  - Bước 2 (nền, tùy chọn): gửi ảnh nét viết tới /api/v1/canvas/recognize-ink (Gemini Vision) — đọc được tiếng Việt có dấu,
 *    chữ nối, công thức phức tạp. Có kết quả thì giao diện nâng cấp; lỗi/hết giờ thì giữ bản cục bộ.
 */
import { recognizeInk, type InkRecognition, type RecognizedLine } from './inkRecognizer';
import { exportIsolatedWebp } from './isolatedExporter';
import { routeLocally } from './localRouter';
import { normalizeMathInput } from './mathExpr';
import type { Stroke, TypesetMeta } from './lassoGeometry';
import type { SimulationBlueprint } from '@socratic/types';
import { apiBase } from './apiBase';
import type { Uncertain } from './gradeUi';

export interface ConvertLine {
  text: string;
  latex: string;
  confidence: number;
  valid?: boolean;
  /** vùng nét viết gốc (đơn vị canvas); chỉ có với bộ nhận dạng cục bộ */
  bbox?: { x0: number; y0: number; x1: number; y1: number };
  alternatives: { latex: string; text: string; confidence: number }[];
  /** vị trí trên-dưới của dòng trong ảnh gửi AI (tỉ lệ 0..1), nếu AI trả */
  y0?: number;
  y1?: number;
  /** bộ nhận dạng cục bộ, dòng phẳng: từng ký hiệu + nét của nó (học mẫu nét riêng khi giáo viên sửa) */
  symbols?: { ch: string; strokes: { x: number; y: number }[][] }[];
}

export interface ConvertResult {
  engine: 'local' | 'gemini';
  lines: ConvertLine[];
  confidence: number;
  ms: number;
  model?: string;
  /** ký tự AI phân vân: người dùng chọn ngay dưới ký tự đó */
  uncertain?: Uncertain[];
  /** AI thấy trong vùng có hình vẽ (true) hay chỉ có chữ (false); không có = AI không nói */
  drawing?: boolean;
}

/** Màu nét dạ quang (cũng nhận ra nét dạ quang lưu trước khi có cờ `highlight`). */
export const HIGHLIGHT_COLOR = 'rgba(250, 204, 21, 0.4)';
export const isHighlight = (s: Pick<Stroke, 'highlight' | 'color'>) => !!s.highlight || s.color === HIGHLIGHT_COLOR;
/** Nét mực để nhận dạng / chấm / trực quan: bỏ công thức đã chuẩn hóa và nét dạ quang (tô đánh dấu không phải chữ). */
export const sourceStrokes = (strokes: Stroke[]) => strokes.filter((s) => !s.typeset && s.points.length > 0 && !isHighlight(s));

export function bboxOfStrokes(strokes: Stroke[]) {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const s of strokes) {
    for (const p of s.points) {
      if (p.x < x0) x0 = p.x;
      if (p.x > x1) x1 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.y > y1) y1 = p.y;
    }
  }
  return { x0, y0, x1, y1 };
}

const fromLocal = (r: InkRecognition): ConvertResult => ({
  engine: 'local',
  confidence: r.confidence,
  ms: r.ms,
  lines: r.lines.map((l: RecognizedLine) => ({ text: l.text, latex: l.latex, confidence: l.confidence, valid: l.valid, bbox: l.bbox, alternatives: l.alternatives, ...(l.symbols ? { symbols: l.symbols } : {}) })),
});

/** Nhận dạng cục bộ, chạy đồng bộ. */
export function recognizeLocal(strokes: Stroke[]): ConvertResult {
  return fromLocal(recognizeInk(sourceStrokes(strokes).map((s) => ({ points: s.points }))));
}

interface AiOptions {
  fetchImpl?: typeof fetch;
  apiKey?: string;
  openrouterKey?: string;
  hint?: string;
  timeoutMs?: number;
  endpoint?: string;
  preferOffline?: boolean;
  /** cho phép kiểm thử thay phần xuất ảnh (jsdom không có canvas thật) */
  exportImage?: (strokes: Stroke[]) => Promise<string>;
}

/** Giảm nét gửi lên máy chủ: tối đa ~48 điểm mỗi nét, làm tròn 0,1 — chỉ để máy chủ dựng lại ảnh khi phải dùng mô hình cục bộ dự phòng. */
export function thinStrokesForUpload(strokes: Stroke[], maxPts = 48) {
  return strokes.map((s) => {
    const n = s.points.length;
    const step = Math.max(1, Math.ceil(n / maxPts));
    const pts = [] as { x: number; y: number }[];
    for (let i = 0; i < n; i += step) pts.push({ x: Math.round(s.points[i].x * 10) / 10, y: Math.round(s.points[i].y * 10) / 10 });
    const last = s.points[n - 1];
    const lx = last ? Math.round(last.x * 10) / 10 : 0;
    const ly = last ? Math.round(last.y * 10) / 10 : 0;
    if (last && (pts.length === 0 || pts[pts.length - 1].x !== lx || pts[pts.length - 1].y !== ly)) pts.push({ x: lx, y: ly });
    return { points: pts };
  });
}

/** Chữ ký của một cụm nét (để nhớ kết quả và dùng chung một lần gọi khi nhiều nơi cùng hỏi). */
function inkSignature(strokes: Stroke[], hint: string): string {
  let h = 2166136261;
  for (const s of strokes) {
    for (const p of s.points) {
      h = Math.imul(h ^ Math.round(p.x * 4), 16777619);
      h = Math.imul(h ^ Math.round(p.y * 4), 16777619);
    }
    h = Math.imul(h ^ 7919, 16777619);
  }
  return `${strokes.length}:${strokes.reduce((n, s) => n + s.points.length, 0)}:${(h >>> 0).toString(36)}:${hint}`;
}
const aiCache = new Map<string, ConvertResult>();
const aiInflight = new Map<string, Promise<ConvertResult | null>>();

/**
 * Nhận dạng bằng Vision (Gemini → OpenRouter) qua máy chủ; mô hình cục bộ chỉ là dự phòng ở phía máy chủ khi Vision hỏng.
 * Cùng một cụm nét: trả ngay kết quả đã nhớ, hoặc dùng chung lần gọi đang chạy. Trả null nếu không có kết quả — khi đó giao diện dùng bản cục bộ ở trình duyệt.
 */
export async function recognizeWithAi(strokes: Stroke[], opts: AiOptions = {}): Promise<ConvertResult | null> {
  const src = sourceStrokes(strokes);
  if (!src.length) return null;
  if (!opts.fetchImpl && !opts.exportImage) {
    const sig = inkSignature(src, opts.hint ?? '');
    const hit = aiCache.get(sig);
    if (hit) return { ...hit, ms: 0 };
    const flying = aiInflight.get(sig);
    if (flying) return flying;
    const p = recognizeWithAiUncached(strokes, opts)
      .then((r) => {
        if (r) {
          aiCache.set(sig, r);
          if (aiCache.size > 40) aiCache.delete(aiCache.keys().next().value as string);
        }
        return r;
      })
      .finally(() => aiInflight.delete(sig));
    aiInflight.set(sig, p);
    return p;
  }
  return recognizeWithAiUncached(strokes, opts);
}

/** Lý do lần gọi Vision gần nhất thất bại ('' nếu thành công) — để giao diện nói rõ vì sao đang dùng bản đọc cục bộ. */
export let lastAiFailure = '';

async function recognizeWithAiUncached(strokes: Stroke[], opts: AiOptions = {}): Promise<ConvertResult | null> {
  const src = sourceStrokes(strokes);
  if (!src.length) return null;
  const doFetch = opts.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  if (!doFetch) return null;
  const rawKey = opts.apiKey ?? (typeof window !== 'undefined' ? window.localStorage.getItem('gemini_api_key') || '' : '');
  const rawOrKey = opts.openrouterKey ?? (typeof window !== 'undefined' ? window.localStorage.getItem('openrouter_api_key') || '' : '');
  const key = rawKey.replace(/[\r\n]+/g, ',').replace(/[,;\s]+/g, ',').replace(/^,|,$/g, '').trim();
  const openrouterKey = rawOrKey.replace(/[\r\n]+/g, ',').replace(/[,;\s]+/g, ',').replace(/^,|,$/g, '').trim();
  const endpoint = opts.endpoint ?? '/api/v1/canvas/recognize-ink';
  const t0 = Date.now();
  let image: string;
  try {
    image = opts.exportImage ? await opts.exportImage(src) : (await exportIsolatedWebp(src)).dataUrl;
  } catch {
    return null;
  }
  const bodyPayload: Record<string, unknown> = {
    image_base64: image,
    raw_strokes_json: JSON.stringify(thinStrokesForUpload(src)),
    prefer_offline: opts.preferOffline ?? false,
    hint: opts.hint ?? '',
    gemini_api_key: key,
  };
  if (openrouterKey) {
    bodyPayload.openrouter_api_key = openrouterKey;
  }
  const body = JSON.stringify(bodyPayload);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (key) headers['x-gemini-api-key'] = key;
  if (openrouterKey) headers['x-openrouter-api-key'] = openrouterKey;

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 35000) : null;
  try {
    let resp: Response;
    const customBackend = (typeof window !== 'undefined' ? window.localStorage.getItem('backend_url') : '') || (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_BACKEND_URL : '') || '';
    const cleanCustom = customBackend.replace(/\/+$/, '');
    const isHosted = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
    const targetUrl = isHosted && cleanCustom && endpoint.startsWith('/') ? `${cleanCustom}${endpoint}` : endpoint;

    try {
      resp = await doFetch(targetUrl, { method: 'POST', headers, body, signal: ctrl?.signal });
    } catch (e) {
      if (!endpoint.startsWith('/')) throw e;
      if (cleanCustom && targetUrl !== `${cleanCustom}${endpoint}`) {
        resp = await doFetch(`${cleanCustom}${endpoint}`, { method: 'POST', headers, body, signal: ctrl?.signal });
      } else {
        resp = await doFetch(`${apiBase()}${endpoint}`, { method: 'POST', headers, body, signal: ctrl?.signal });
      }
    }
    if (!resp.ok && endpoint.startsWith('/') && cleanCustom && targetUrl !== `${cleanCustom}${endpoint}`) {
      try {
        const directResp = await doFetch(`${cleanCustom}${endpoint}`, { method: 'POST', headers, body, signal: ctrl?.signal });
        if (directResp.ok) resp = directResp;
      } catch { }
    }
    if (!resp.ok) {
      // 503 = chưa có khóa / mô hình không phản hồi: ghi lý do để giao diện báo thay vì im lặng dùng bản cục bộ
      let detail = '';
      try { const e = await resp.json(); detail = String(e?.detail ?? ''); } catch { /* không có thân JSON */ }
      lastAiFailure = detail === 'no_key' ? 'AI đọc chữ chưa bật trên máy chủ này — bảng đang tự đọc nét viết; chữ khó có thể sai, chạm "Sửa chữ" để chỉnh.' : `Máy chủ AI trả lỗi ${resp.status}${detail ? ': ' + detail.slice(0, 160) : ''}.`;
      return null;
    }
    lastAiFailure = '';

    const j = await resp.json();
    const lines: ConvertLine[] = (j.lines || []).map((l: { text?: string; latex?: string; confidence?: number; y0?: number; y1?: number }) => ({
      y0: typeof l.y0 === 'number' ? l.y0 : undefined,
      y1: typeof l.y1 === 'number' ? l.y1 : undefined,
      text: String(l.text ?? l.latex ?? ''),
      latex: String(l.latex ?? l.text ?? ''),
      confidence: typeof l.confidence === 'number' ? l.confidence : 0.8,
      alternatives: [],
    }));
    const drawing = typeof j.drawing === 'boolean' ? j.drawing : undefined;
    if (!lines.length) return drawing ? { engine: 'gemini', lines, confidence: 0, ms: Date.now() - t0, model: j.model, drawing } : null;
    const alts = ((j.alternatives || []) as string[]).map((a) => ({ latex: a, text: a, confidence: 0.5 }));
    if (alts.length) lines[0].alternatives = alts;
    const uncertain: Uncertain[] = Array.isArray(j.uncertain) ? j.uncertain : [];
    return { engine: 'gemini', lines, confidence: typeof j.confidence === 'number' ? j.confidence : 0.8, ms: Date.now() - t0, model: j.model, uncertain, ...(drawing === undefined ? {} : { drawing }) };
  } catch {
    lastAiFailure = `Không kết nối được máy chủ AI (${apiBase() || 'cùng tên miền'}). Hãy chạy máy chủ AI cổng 8000 hoặc đặt địa chỉ trong hộp thoại Kết nối AI.`;
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// ------------------------------------------------------------------ đặt công thức chuẩn lên bảng
export interface Placement {
  x: number;
  y: number;
  meta: TypesetMeta;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const estWidth = (latex: string, size: number) => Math.max(size * 0.8, latex.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}^_]/g, '').length * size * 0.56);

/** Mỗi dòng thành một đối tượng công thức, đặt đúng chỗ nét viết cũ (hoặc bên phải nếu `mode` là chèn). */
export function layoutTypeset(lines: ConvertLine[], source: Stroke[], mode: 'replace' | 'insert'): Placement[] {
  const live = lines.filter((l) => l.latex.trim());
  if (!live.length) return [];
  const sb = bboxOfStrokes(source);
  const srcH = Math.max(sb.y1 - sb.y0, 20);
  const out: Placement[] = [];
  // các dòng chuyển CÙNG lúc dùng chung một cỡ chữ (trung vị): trước đây cỡ theo chiều cao nét từng dòng,
  // dòng có chữ đuôi dài (y, g, p) to hẳn dòng bên dưới
  const isTall = (l: ConvertLine) => /\\frac|\\sqrt/.test(l.latex);
  const flatSizes = live.filter((l) => l.bbox && !isTall(l)).map((l) => clamp(Math.max(l.bbox!.y1 - l.bbox!.y0, 12) * 0.8, 22, 64)).sort((p, q) => p - q);
  const shared = flatSizes.length > 1 ? flatSizes[Math.floor((flatSizes.length - 1) / 2)] : null;
  live.forEach((l, i) => {
    let x: number;
    let y: number;
    let size: number;
    if (l.bbox) {
      const h = Math.max(l.bbox.y1 - l.bbox.y0, 12);
      const tall = isTall(l);
      size = !tall && shared ? shared : clamp(h * (tall ? 0.46 : 0.8), 22, 64);
      x = l.bbox.x0;
      y = l.bbox.y0 - (tall ? 0 : size * 0.12);
    } else {
      const lineH = srcH / live.length;
      size = clamp(lineH * 0.7, 22, 52);
      x = sb.x0;
      y = sb.y0 + i * lineH + (lineH - size * 1.3) / 2;
    }
    if (mode === 'insert') {
      x = sb.x1 + 28;
    }
    const w = estWidth(l.latex, size);
    out.push({ x, y, meta: { latex: l.latex, text: l.text, size, w, h: size * 1.5 } });
  });
  return out;
}

export const typesetStroke = (p: Placement, color: string): Stroke => ({
  id: `typeset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
  points: [{ x: p.x, y: p.y }],
  color,
  width: 0,
  typeset: p.meta,
});

/** Công thức đã nhận dạng có dựng được ngay (đồ thị / khối 3D) mà không cần AI không? */
export function localVisualization(latexOrText: string): SimulationBlueprint | null {
  const plain = normalizeMathInput(latexOrText.replace(/\\\\/g, '\n'));
  return routeLocally(plain, { explicitGraph: true }) ?? routeLocally(latexOrText, { explicitGraph: true });
}

export { latexToPlain } from './latexPlain';
