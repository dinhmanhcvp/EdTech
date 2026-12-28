/**
 * Điều phối "nói → dựng mô hình": nhận chữ tạm/chữ chốt từ nhà cung cấp STT, hiểu câu, mở mô hình, đẩy số vào thanh trượt.
 * Tách khỏi giao diện (mọi tác động ra ngoài qua `deps`) nên kiểm thử được bằng đồng hồ giả.
 *
 * - Mỗi lần chữ đổi: chạy lại `interpretSpeech` trên TOÀN BỘ chữ của lần nghe; chỉ đẩy phần SỐ ĐỔI so với lần đẩy trước
 *   (thầy cô kéo tay thanh trượt xong không bị ghi đè lại bởi số cũ).
 * - Chưa nhận ra mô hình nào: chữ không ĐỔI trong `idleMs` (tính cả chữ tạm, không chỉ chữ chốt) mà vẫn không phải mô hình → trả TOÀN BỘ chữ cho
 *   đường cũ (hỏi đáp / Trực quan). Trước đây chỉ tính từ chữ chốt: nhận giọng qua máy chủ (chỉ gửi chữ tạm tới lúc dừng) không bao giờ tự chốt,
 *   còn Chrome thì cắt câu sau 1,2 giây ngắt nghỉ.
 * - Đọc cả một đề (`problem`): dựng tình huống trong đề và cập nhật khi nghe thêm số. Đề dùng nhiều số hơn câu tả một mô hình thì theo đề.
 * - Đề mới đọc được một đoạn (`live`): nói tới vật, dụng cụ nào thì vật ấy hiện ngay; đủ biết tình huống thì các vật ghép thành mô hình, số chưa
 *   đọc để dấu hỏi. Đã thành mô hình thì không lùi về các vật rời.
 * - Đã dựng mô hình: im `quietMs` thì tự kết thúc lần nghe, kèm lời báo những gì đã hiểu.
 */
import type {SimulationBlueprint} from '@socratic/types';
import {PRESETS} from '../presets';
import type {ProblemModel} from '../problem';
import {fixHeard} from './heardFix';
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
  /** cả câu là một đề Lí, Hóa, Sinh */
  problem?(text: string): ProblemModel | null;
  /** đề đang đọc dở */
  live?(text: string): ProblemModel | null;
  /** `bp.meta.voice` không đổi trong một lần nghe: bảng cập nhật tại chỗ, không dựng lại từ đầu */
  openProblem?(bp: SimulationBlueprint): void;
  publish?: (id: string, params: Record<string, number>) => void;
  /** im bao lâu thì tự kết thúc khi đã đủ mọi số của mô hình */
  quietMs?: number;
  /** im bao lâu thì tự kết thúc khi còn thiếu số (cho thầy cô thời gian nghĩ) */
  patientMs?: number;
  idleMs?: number;
}

/** câu hỏi cuối đề: thầy cô đã đọc xong phần dữ kiện */
const ASKED = /(?:hỏi|tính|xác định|tìm|viết|vẽ|nêu|giải thích|bao nhiêu)(?!\p{L})[^.]*$/iu;
/** số cuối câu có thể còn đọc tiếp ("5" → "50", "10 m" → "10 m/s"): bỏ ra, chờ một nhịp */
const TAIL = /(?:^|\s)(?:(?:bằng|là|=)\s+)?-?\d[\d.,/^]*\s*(?:km|m|mét|ki ?lô ?mét|n|niu ?tơn|kg|ki ?lô ?gam|g|gam|k|ki ?lô|độ|c|j|v|w)?$/iu;
let sessions = 0;
const clip = (s: string, n = 90) => (s.length > n ? '…' + s.slice(-n) : s);

export function createVoiceBuild(deps: VoiceBuildDeps) {
  const buf = new TranscriptBuffer();
  /** chữ đã sửa chỗ máy nghe nhầm: hiện ra, đọc đề và giao cho hỏi đáp đều dùng bản này */
  const said = () => fixHeard(buf.text());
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
  let told: ProblemModel | null = null;
  let toldKey = '';
  let settle: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (quiet) clearTimeout(quiet);
    if (idle) clearTimeout(idle);
    if (settle) clearTimeout(settle);
    quiet = idle = settle = null;
  };

  const showTold = (m = told) => {
    if (!m) return;
    const key = JSON.stringify([m.bp.templateId, m.bp.meta]);
    if (key === toldKey) return;
    toldKey = key;
    deps.openProblem?.({...m.bp, meta: {...m.bp.meta, voice: session}});
  };
  let session = 0;
  /** hiểu tới đâu hiện tới đó; đã thành mô hình thì không lùi về các vật rời */
  const readUp = (text: string) => {
    const m = deps.problem?.(text) ?? deps.live?.(text);
    return m && !(m.bp.meta?.props && told && !told.bp.meta?.props) ? m : null;
  };
  const summary = () => {
    if (told) return told.bp.meta?.told as string;
    if (!last) return '';
    const title = PRESETS[last.templateId]?.title ?? last.templateId;
    return `Đã dựng: ${title}${last.heard.length ? ' — ' + last.heard.join(' · ') : ''}`;
  };

  let seen = '';
  /** chữ đổi mà chưa thành mô hình: đếm lại thời gian im từ lúc này */
  const armIdle = (ms = idleMs) => {
    if (last || told || !said()) return;
    if (idle) clearTimeout(idle);
    idle = setTimeout(() => {
      if (done || last || told) return;
      done = true;
      deps.deliver(said());
      deps.finish(null);
    }, ms);
  };

  const update = () => {
    if (done) return;
    const text = said();
    const changed = text !== seen;
    seen = text;
    const order = !requestedId && !!text && !!deps.isOrder?.(text);
    const r = order ? null : interpretSpeech(text, deps.getOpenId());
    const pm = order ? null : (readUp(text) ?? told); // một chữ nghe nhầm giữa chừng không làm mất đề đang dựng
    if (pm && (told || !r || pm.lead || pm.asks || pm.heard.length > Object.keys(r.params).length)) {
      told = pm;
      last = null;
      if (!changed) return;
      clearTimers();
      deps.banner(`Đang nghe đề: “${clip(text)}”${pm.heard.length ? ' → ' + pm.heard.join(' · ') : ''}`);
      // phần đã chắc hiện ngay theo lời; riêng số cuối câu ("5" rồi "50") chờ chữ đứng yên một nhịp
      const sure = text.replace(TAIL, '');
      if (sure === text) showTold();
      else {
        showTold(readUp(sure));
        settle = setTimeout(() => showTold(), 450);
      }
      quiet = setTimeout(() => {
        if (done) return;
        done = true;
        if (told?.bp.meta?.props) deps.deliver(said());
        deps.finish(summary());
      }, ASKED.test(text) ? quietMs : patientMs);
      return;
    }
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
    deps.banner(`Đang nghe: “${clip(said())}”${r.heard.length ? ' → ' + r.heard.join(' · ') : ''}${r.warnings.length ? ' ⚠ ' + r.warnings.join(' ⚠ ') : ''}`);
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
      session = ++sessions;
      told = null;
      toldKey = '';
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
      if (told) {
        showTold();
        // mới bày được các vật, chưa ra tình huống nào: giữ hình, giao lời cho đường cũ đọc tiếp
        if (told.bp.meta?.props) deps.deliver(said());
        return deps.finish(summary());
      }
      if (!wasModel && said()) deps.deliver(said());
      else if (wasModel) deps.finish(summary() + (last!.warnings.length ? ' — ' + last!.warnings.join(' ') : ''));
    },
    dispose() {
      done = true;
      clearTimers();
    },
    text: () => said(),
  };
}
