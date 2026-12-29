/**
 * Lời bộ đọc trên máy chưa hiểu → nhờ AI trên máy chủ viết lại thành câu lệnh chuẩn (services/ai-engine/routers/voice_rephrase.py).
 * AI không điều khiển bảng: câu trả về đi qua đúng bộ đọc của bảng (`voiceBuild`), không hiểu thì bỏ. Mất mạng, không có khóa: trả rỗng.
 */
import {apiBase} from '../apiBase';
import {aiHeaders} from '../boardQa';
import type {GeoScene} from '../geometryProblem';
import type {LiveState} from '../liveModel';

/** những gì AI được biết: mô hình đang mở, hình đang vẽ. Số máy tính hộ (đang che trên hình) không gửi. */
export function boardBrief(st: LiveState | null, scene: GeoScene | null, last?: string) {
  const plain = (s: string) => s.replace(/\\(?:text|mathrm)\{([^{}]*)\}|[$\\]/g, '$1');
  return {
    ...(st && st.controls.length + st.parts.length > 0 && {
      model: {
        title: st.title,
        controls: st.controls.filter((c) => !c.hidden).slice(0, 24).map((c) => ({
          label: plain(c.label),
          ...(c.kind === 'choice' ? {options: (c.options ?? []).map(([, l]) => plain(l)), value: plain(c.options?.find(([k]) => k === c.value)?.[1] ?? '')} : c.kind === 'toggle' ? {on: !!Number(c.value)} : {value: c.value, unit: c.unit}),
        })),
        ...(st.canRun && {canRun: true}),
      },
    }),
    ...(scene && {
      figure: {title: scene.title, points: scene.order, segments: [...scene.edges, ...scene.aux].map((s) => `${s[0]}${s[1]}`).slice(0, 40), ...(scene.circles?.length && {circles: scene.circles.length})},
    }),
    ...(last && {last}),
  };
}

/** bảng trống thì chỉ hỏi khi lời có ý muốn vẽ, muốn mở; kẻo lời nào cũng phải chờ */
export const worthAsking = (text: string, board: ReturnType<typeof boardBrief>): boolean => 'model' in board || 'figure' in board || /(?<!\p{L})(?:vẽ|dựng|kẻ|mở|mô phỏng|trực quan)(?!\p{L})/iu.test(text);

export async function rephrase(text: string, board: ReturnType<typeof boardBrief>, fetchImpl: typeof fetch = fetch): Promise<string[]> {
  if (!worthAsking(text, board)) return [];
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 5000);
  try {
    const res = await fetchImpl(`${apiBase()}/api/v1/canvas/voice-rephrase`, {method: 'POST', headers: aiHeaders(), signal: stop.signal, body: JSON.stringify({text: text.slice(0, 300), board})});
    const out = res.ok ? ((await res.json()) as {commands?: unknown}).commands : null;
    return Array.isArray(out) ? out.filter((c): c is string => typeof c === 'string') : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
