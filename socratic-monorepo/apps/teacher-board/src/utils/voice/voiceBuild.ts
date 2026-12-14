/**
 * Điều phối "nói → dựng mô hình": nhận chữ tạm/chữ chốt từ nhà cung cấp STT, hiểu câu, mở mô hình, đẩy số vào thanh trượt.
 * Tách khỏi giao diện (mọi tác động ra ngoài qua `deps`) nên kiểm thử được bằng đồng hồ giả.
 *
 * - Mỗi lần chữ đổi: chạy lại `interpretSpeech` trên TOÀN BỘ chữ của lần nghe; chỉ đẩy phần SỐ ĐỔI so với lần đẩy trước
 *   (thầy cô kéo tay thanh trượt xong không bị ghi đè lại bởi số cũ).
 * - Chưa nhận ra mô hình nào: giữ lại chữ chốt; im `idleMs` sau chữ chốt cuối mà vẫn không phải mô hình → trả cho đường cũ (hỏi đáp / Trực quan).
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
  const idleMs = deps.idleMs ?? 1200;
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

  const update = () => {
    if (done) return;
    const r = interpretSpeech(buf.text(), deps.getOpenId());
    last = r;
    if (!r) return;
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
    },
    partial(text: string) {
      if (done) return;
      if (text.trim()) {
        // có tiếng nói mới: chờ tiếp (partial rỗng đi kèm chữ chốt không được hủy hẹn giờ)
        if (idle) clearTimeout(idle);
        idle = null;
      }
      buf.setInterim(text);
      update();
    },
    final(text: string) {
      if (done) return;
      buf.addFinal(text);
      update();
      if (!last && buf.finalText()) {
        if (idle) clearTimeout(idle); // mẩu chốt mới: tính lại từ lúc này
        idle = setTimeout(() => {
          if (done || last) return;
          done = true;
          deps.deliver(buf.finalText());
          deps.finish(null);
        }, idleMs);
      }
    },
    /** nhà cung cấp kết thúc/được dừng: nếu còn chữ chốt chưa mô hình nào nhận thì trả đường cũ ngay */
    end() {
      if (done) return;
      const wasModel = !!last;
      clearTimers();
      done = true;
      if (!wasModel && buf.text()) deps.deliver(buf.text());
    },
    dispose() {
      done = true;
      clearTimers();
    },
    text: () => buf.text(),
  };
}
