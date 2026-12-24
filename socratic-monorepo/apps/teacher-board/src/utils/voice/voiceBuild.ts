/**
 * Điều phối "nói → dựng mô hình": nhận chữ tạm/chữ chốt từ nhà cung cấp STT, hiểu câu, mở mô hình, đẩy số vào thanh trượt.
 * Tách khỏi giao diện (mọi tác động ra ngoài qua `deps`) nên kiểm thử được bằng đồng hồ giả.
 *
 * - Mỗi lần chữ đổi: chạy lại `interpretSpeech` trên TOÀN BỘ chữ của lần nghe; chỉ đẩy phần SỐ ĐỔI so với lần đẩy trước
 *   (thầy cô kéo tay thanh trượt xong không bị ghi đè lại bởi số cũ).
 * - Chưa nhận ra mô hình nào: chữ không ĐỔI trong `idleMs` (tính cả chữ tạm, không chỉ chữ chốt) mà vẫn không phải mô hình → trả TOÀN BỘ chữ cho
 *   đường cũ (hỏi đáp / Trực quan). Trước đây chỉ tính từ chữ chốt: nhận giọng qua máy chủ (chỉ gửi chữ tạm tới lúc dừng) không bao giờ tự chốt,
 *   còn Chrome thì cắt câu sau 1,2 giây ngắt nghỉ.
 * - Đã dựng mô hình: im `quietMs` thì tự kết thúc lần nghe, kèm lời báo những gì đã hiểu.
 */
import {PRESETS} from '../presets';
import {interpretSpeech} from './speechModels';
import {TranscriptBuffer} from './stt/transcript';
import {voiceParamBus} from './voiceParamBus';

export interface VoiceBuildDeps {
  getOpenId(): string | undefined;
  openTemplate(id: string): void;
  /** dải thông báo trực tiếp (không tự tắt) */
  banner(text: string): void;
  /** lời không phải mô hình: giao cho đường cũ (hỏi đáp / Trực quan); xong controller tự yêu cầu `finish(null)` */
  deliver(text: string): void;
  /** yêu cầu canvas dừng phiên nghe và hiện lời báo */
  finish(notice: string | null): void;
  /** lời này là lệnh cho mô hình đang mở (tăng, giảm, chọn, làm nổi, chạy…): chờ dứt câu rồi giao đi, không đọc như số liệu mới */
  isOrder?(text: string): boolean;
  publish?: (id: string, params: Record<string, number>) => void;
  /** im bao lâu thì tự kết thúc khi đã đủ mọi số của mô hình */
  quietMs?: number;
  /** im bao lâu thì tự kết thúc khi còn thiếu số (cho thầy cô thời gian nghĩ) */
  patientMs?: number;
  idleMs?: number;
}

const clip = (s: string, n = 90) => (s.length > n ? '…' + s.slice(-n) : s);

export function createVoiceBuild(deps: VoiceBuildDeps) {
  const buf = new TranscriptBuffer();
  const publish = deps.publish ?? ((id, p) => voiceParamBus.publish(id, p));
  const quietMs = deps.quietMs ?? 5000;
  const patientMs = deps.patientMs ?? 15000;
  const idleMs = deps.idleMs ?? 2200;
  const orderMs = Math.min(idleMs, 1300); // lệnh ngắn: dứt lời là làm
  let published: Record<string, number> = {};
  let requestedId: string | null = null;
  let last: ReturnType<typeof interpretSpeech> = null;
  let quiet: ReturnType<typeof setTimeout> | null = null;
  let idle: ReturnType<typeof setTimeout> | null = null;
  let done = false;

  const clearTimers = () => {
    if (quiet) clearTimeout(quiet);
    if (idle) clearTimeout(idle);
    quiet = idle = null;
  };

  const summary = () => {
    if (!last) return '';
    const title = PRESETS[last.templateId]?.title ?? last.templateId;
    return `Đã dựng: ${title}${last.heard.length ? ' — ' + last.heard.join(' · ') : ''}`;
  };

  let seen = '';
  /** chữ đổi mà chưa thành mô hình: đếm lại thời gian im từ lúc này */
  const armIdle = (ms = idleMs) => {
    if (last || !buf.text()) return;
    if (idle) clearTimeout(idle);
    idle = setTimeout(() => {
      if (done || last) return;
      done = true;
      deps.deliver(buf.text());
      deps.finish(null);
    }, ms);
  };

  const update = () => {
    if (done) return;
    const text = buf.text();
    const changed = text !== seen;
    seen = text;
    const order = !requestedId && !!text && !!deps.isOrder?.(text);
    const r = order ? null : interpretSpeech(text, deps.getOpenId());
    last = r;
    if (!r) {
      if (changed) {
        armIdle(order ? orderMs : idleMs);
        // lời thường cũng hiện chữ đang nghe (trước đây im lặng tới lúc giao đi: trên điện thoại tưởng mic không nghe)
        if (text) deps.banner(`Đang nghe: “${clip(text)}”`);
      }
      return;
    }
    if (idle) clearTimeout(idle);
    idle = null;
    if (requestedId !== r.templateId) {
      requestedId = r.templateId;
      published = {};
      if (deps.getOpenId() !== r.templateId) deps.openTemplate(r.templateId);
    }
    const diff: Record<string, number> = {};
    for (const [k, v] of Object.entries(r.params)) if (published[k] !== v) diff[k] = v;
    if (Object.keys(diff).length) {
      publish(r.templateId, diff);
      published = {...published, ...diff};
    }
    deps.banner(`Đang nghe: “${clip(buf.text())}”${r.heard.length ? ' → ' + r.heard.join(' · ') : ''}${r.warnings.length ? ' ⚠ ' + r.warnings.join(' ⚠ ') : ''}`);
    if (quiet) clearTimeout(quiet);
    quiet = setTimeout(() => {
      if (done) return;
      done = true;
      deps.finish(summary() + (r.warnings.length ? ' — ' + r.warnings.join(' ') : ''));
    }, r.complete ? quietMs : patientMs);
  };

  return {
    /** bắt đầu một lần nghe mới: xóa sạch dấu vết lần trước */
    start() {
      clearTimers();
      buf.clear();
      voiceParamBus.reset();
      published = {};
      requestedId = null;
      last = null;
      done = false;
      seen = '';
    },
    partial(text: string) {
      if (done) return;
      buf.setInterim(text);
      update();
    },
    final(text: string) {
      if (done) return;
      buf.addFinal(text);
      update();
    },
    /**
     * nhà cung cấp kết thúc / thầy cô chạm dừng: lời chưa mô hình nào nhận thì trả đường cũ NGAY (không vứt);
     * đã dựng mô hình thì kết thúc kèm lời báo đã hiểu gì.
     */
    end() {
      if (done) return;
      const wasModel = !!last;
      clearTimers();
      done = true;
      if (!wasModel && buf.text()) deps.deliver(buf.text());
      else if (wasModel) deps.finish(summary() + (last!.warnings.length ? ' — ' + last!.warnings.join(' ') : ''));
    },
    dispose() {
      done = true;
      clearTimers();
    },
    text: () => buf.text(),
  };
}
