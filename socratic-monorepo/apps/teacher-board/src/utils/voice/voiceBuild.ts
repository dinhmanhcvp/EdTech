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
 * - Lời về hình học (`geo`): vẽ thẳng thành hình trên bảng, chữ đứng yên một nhịp là vẽ; đọc tiếp thì hình vẽ tiếp.
 * - Lệnh cho mô hình đang mở (`order`): làm xong thì phần lời ấy coi như đã đọc hết (`skip`), micro nghe tiếp lệnh sau.
 */
import type {SimulationBlueprint} from '@socratic/types';
import {PRESETS} from '../presets';
import type {ProblemModel} from '../problem';
import type {GeoAct} from './geoOrder';
import {ASKS, geoSummary, type GeoHeard} from './geoSpeech';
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
  /** làm lệnh ngay, micro vẫn nghe tiếp; false = không nhận, giao cho `deliver` */
  order?(text: string): boolean;
  /** "mở <tên mô hình>": mở mà micro vẫn nghe tiếp */
  openNamed?(text: string): void;
  /** hình học: vẽ thẳng lên bảng (hooks/useVoiceFigure) */
  geo?: {
    hear(text: string): GeoHeard | null;
    draw(h: GeoHeard, source: string): void;
    act(a: GeoAct, say?: string): string | null;
    drop(): void;
    commit(): void;
    moved(): boolean;
  };
  /** câu hỏi đi kèm hình vừa vẽ ("tính BC") */
  ask?(text: string): void;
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
/** lời mở việc mới, khác lời nói với lớp */
const OPENS = /(?<!\p{L})(?:vẽ|dựng|mở|mô phỏng|trực quan|đồ thị)(?!\p{L})/iu;
/** mở đầu bằng động từ sai khiến: lệnh, không phải dữ kiện đọc tiếp của đề */
const COMMAND = /^(?:(?:rồi|bây giờ|giờ|hãy|và|sau đó|tiếp theo|xong)\s+)*(?:tăng|giảm|cho|đặt|chọn|chuyển|đổi|bật|tắt|chạy|dừng|xoay|quay|nâng|hạ|đưa|đẩy|kéo|phóng|thu|ẩn|hiện|làm|chỉ|thêm|bớt|đóng|mở|trở|quay)(?!\p{L})/iu;
const NAMED = /^(?:(?:bây giờ|giờ|nào|các em|cô|thầy|em|hãy|ta|chúng ta|và|rồi|sẽ|cho)\s+)*(?:mở|chiếu)(?:\s+(?:cho|cô|thầy|em|xem|mô hình|thí nghiệm|mô phỏng|bài|phần|về|hiện tượng|cơ chế|quá trình))*\s+(?=\p{L})/iu;
/** lệnh đầu tiên sau tên mô hình ("giảm phân", "tăng trưởng" là tên) */
const FIRST_ORDER = /(?<=\S\s+\S+\s+)(?:rồi\s+)?(?=(?:tăng(?! trưởng| tiết)|giảm(?! phân| tiết)|xoay|quay|nâng|hạ|phóng to|thu nhỏ|dừng lại|chạy|chọn|cho|đặt|bật|tắt|nặng hơn|nhẹ hơn)(?!\p{L}))/iu;
let sessions = 0;
const clip = (s: string, n = 90) => (s.length > n ? '…' + s.slice(-n) : s);

export function createVoiceBuild(deps: VoiceBuildDeps) {
  const buf = new TranscriptBuffer();
  /** chữ đã sửa chỗ máy nghe nhầm: hiện ra, đọc đề và giao cho hỏi đáp đều dùng bản này */
  const said = (from = skip) => fixHeard(words().slice(from).join(' '));
  const words = () => buf.text().split(/\s+/).filter(Boolean);
  /** số từ đầu lần nghe đã làm xong, không đọc lại */
  let skip = 0;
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
  /** lời đang là hình học; `drawnAt` = số từ lúc vẽ gần nhất */
  let geo: GeoHeard | null = null;
  let drawnAt = 0;
  let drew: GeoHeard | null = null;
  /** lúc chữ đứng yên gần nhất đã nghe bao nhiêu từ: lời sau đó có thể là một lệnh mới */
  let still = 0;
  let pause: ReturnType<typeof setTimeout> | null = null;
  /** đã làm xong ít nhất một lệnh trong lần nghe này, kèm lời báo của lệnh cuối */
  let went: string | null = null;

  const clearTimers = () => {
    if (quiet) clearTimeout(quiet);
    if (idle) clearTimeout(idle);
    if (settle) clearTimeout(settle);
    if (pause) clearTimeout(pause);
    quiet = idle = settle = pause = null;
  };
  /** `n` từ đầu đã làm xong: phần sau đọc như một lời mới */
  const consume = (n: number, notice: string) => {
    clearTimers();
    skip = still = n;
    went = notice;
    geo = last = told = null;
    requestedId = null;
    published = {};
    toldKey = seen = '';
    quiet = setTimeout(() => close(went), quietMs);
  };
  const close = (notice: string | null) => {
    if (done) return;
    done = true;
    clearTimers();
    deps.finish(notice);
  };
  /** đọc cả một đề dài: người nói còn muốn chỉnh hình, nên chờ lâu và không tự bật Hỏi đáp che hình; câu ngắn "tam giác ABC, tính BC" thì hỏi luôn */
  const whole = () => words().length - skip > 20;
  const closeGeo = () => {
    const h = geo;
    if (done || !h) return;
    runGeo();
    if (!geo) return close(went); // việc cuối là xoay, hoàn tác…
    done = true;
    clearTimers();
    if (h.ask && deps.ask && !whole()) deps.ask(said());
    else deps.finish(geoSummary(h) || null);
  };
  /** vẽ những gì đang nghe được, rồi làm việc `act` nếu có */
  const runGeo = () => {
    const h = geo;
    if (done || !h || !deps.geo) return;
    drawnAt = words().length;
    if (h !== drew) deps.geo.draw(h, said());
    drew = h;
    if (!h.act) return;
    const rest = said().split(/\s+/).length - (h.words ?? 0);
    const no = deps.geo.act(h.act, h.actSay);
    deps.geo.commit();
    const notice = no ?? geoSummary(h);
    consume(rest > 0 ? drawnAt - rest : drawnAt, notice);
    deps.banner(`${notice}. Mời nói tiếp…`);
    if (rest > 0) update();
  };

  /**
   * "mở con lắc lò xo tăng biên độ dừng lại" nói liền một hơi: mô hình đã mở thì phần đuôi là lệnh cho nó.
   * Chỉ tách khi phần đầu vẫn đọc ra đúng ngần ấy số liệu.
   */
  const tailOrder = (): boolean => {
    if (done || !deps.order || !(last || told)) return false;
    const all = words();
    for (let i = skip + 2; i < all.length; i++) {
      const rest = said(i);
      if (!COMMAND.test(rest) || !deps.isOrder?.(rest)) continue;
      const head = fixHeard(all.slice(skip, i).join(' '));
      const same = told
        ? (deps.problem?.(head) ?? deps.live?.(head))?.heard.length === told.heard.length
        : JSON.stringify(interpretSpeech(head, deps.getOpenId())?.params) === JSON.stringify(last!.params);
      if (!same) continue;
      const opened = summary();
      if (!deps.order(rest)) continue;
      consume(all.length, opened);
      return true;
    }
    return false;
  };
  /** chữ đứng yên một nhịp */
  const rested = () => {
    if (!tailOrder()) still = words().length;
  };

  let openedAt = -Infinity;
  /** mô hình tải mất một lúc: giữ lệnh lại, mở xong thì làm */
  const whenOpen = (text: string, was: string | undefined, left = 25) => {
    const mine = session;
    setTimeout(() => {
      if (mine !== sessions) return;
      // chưa đổi mô hình thì có thể vẫn là mô hình cũ, chờ thêm 2 giây
      if ((deps.getOpenId() !== was || left < 20) && deps.isOrder?.(text) && deps.order?.(text)) return;
      if (left) return whenOpen(text, was, left - 1);
      if (!done) deps.banner(`Chưa hiểu: “${clip(text)}”. Mời nói tiếp…`);
    }, 400);
    if (!done) {
      if (quiet) clearTimeout(quiet);
      quiet = setTimeout(() => close(went), quietMs);
    }
  };
  /** "mở mặt phẳng nghiêng tăng góc nghiêng" */
  const openNamed = (): boolean => {
    const text = said();
    const lead = NAMED.exec(text)?.[0];
    if (!deps.openNamed || !lead || ASKS.test(text)) return false;
    const name = text.slice(lead.length);
    const cut = FIRST_ORDER.exec(name)?.index ?? name.length;
    const was = deps.getOpenId();
    deps.openNamed((lead + name.slice(0, cut)).trim());
    openedAt = Date.now();
    consume(words().length, '');
    deps.banner(`Đang mở ${name.slice(0, cut).trim()}. Mời nói tiếp…`);
    const rest = name.slice(cut).replace(/^\s*rồi\s+/iu, '').trim();
    if (rest) whenOpen(rest, was);
    return true;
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
      const text = said();
      if (deps.order && deps.isOrder?.(text) && deps.order(text)) return consume(words().length, '');
      if (openNamed()) return;
      if (went !== null && COMMAND.test(text) && Date.now() - openedAt < 8000) {
        consume(words().length, went);
        return whenOpen(text, undefined);
      }
      // đang ra lệnh liên tục mà nghe lẫn một câu nói với lớp: bỏ qua, không mở mô hình khác
      if (went !== null && !ASKS.test(text) && !OPENS.test(text)) {
        deps.banner(`Chưa hiểu: “${clip(text)}”. Mời nói tiếp…`);
        return consume(words().length, went);
      }
      done = true;
      deps.deliver(said());
      deps.finish(null);
    }, ms);
  };

  const update = () => {
    if (done) return;
    // thầy cô vừa tay kéo hình: phần lời trước đó coi như xong, không vẽ đè lại
    if (geo && deps.geo?.moved()) {
      deps.geo.commit();
      consume(drawnAt, geoSummary(geo));
    }
    let text = said();
    if (!text) return;
    const changed = text !== seen;
    seen = text;
    const h = deps.geo?.hear(text) ?? null;
    if (h) {
      if (!changed) return;
      const first = !geo;
      geo = h;
      last = told = null;
      clearTimers();
      const got = geoSummary(h);
      deps.banner(`“${clip(text, 60)}”${got ? ' → ' + got : ''}`);
      // việc ở cuối lời có thể còn nói tiếp ("xoay" → "xoay sang trái"): chờ lâu hơn
      const tail = !!h.act && (h.words ?? 0) >= text.split(/\s+/).length;
      settle = setTimeout(runGeo, tail ? 900 : first ? 450 : 350);
      pause = setTimeout(() => (still = words().length), orderMs);
      quiet = setTimeout(closeGeo, whole() ? patientMs : h.ask ? idleMs : quietMs);
      return;
    }
    if (geo?.sure && still > skip && still < words().length) {
      // hình đã vẽ xong rồi mới có câu nói với lớp: giữ hình, đọc riêng câu sau
      const kept = geoSummary(geo);
      deps.geo!.commit();
      consume(still, kept);
      return update();
    }
    if (geo) {
      deps.geo!.drop();
      geo = null;
      clearTimers();
    }
    // đang chỉnh mô hình mà nghe tiếp một lệnh nữa: lời trước coi như đã xong
    if ((last || told) && still > skip && words().length > still) {
      const next = said(still);
      const grown = told && deps.problem?.(text);
      if (COMMAND.test(next) && deps.isOrder?.(next) && !(grown && grown.heard.length > told!.heard.length)) {
        consume(still, told || last ? summary() : '');
        text = seen = next;
      }
    }
    if (changed) {
      if (pause) clearTimeout(pause);
      pause = setTimeout(rested, orderMs);
    }
    const order = !requestedId && !!text && !!deps.isOrder?.(text);
    const r = order ? null : interpretSpeech(text, deps.getOpenId());
    const pm = order ? null : (readUp(text) ?? told); // một chữ nghe nhầm giữa chừng không làm mất đề đang dựng
    if (pm && (told || !r || pm.lead || pm.asks || pm.heard.length > Object.keys(r.params).length)) {
      told = pm;
      last = null;
      if (!changed) return;
      clearTimers();
      pause = setTimeout(rested, orderMs);
      deps.banner(`Đang nghe đề: “${clip(text)}”${pm.heard.length ? ' → ' + pm.heard.join(' · ') : ''}`);
      // phần đã chắc hiện ngay theo lời; riêng số cuối câu ("5" rồi "50") chờ chữ đứng yên một nhịp
      const sure = text.replace(TAIL, '');
      if (sure === text) showTold();
      else {
        showTold(readUp(sure));
        settle = setTimeout(() => showTold(), 450);
      }
      quiet = setTimeout(() => {
        if (done || tailOrder()) return;
        done = true;
        if (told?.bp.meta?.props) deps.deliver(said());
        deps.finish(summary());
      }, ASKED.test(text) ? quietMs : patientMs);
      return;
    }
    last = r;
    if (!r) {
      if (changed) {
        armIdle(order || (deps.openNamed && NAMED.test(text)) ? orderMs : idleMs);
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
      if (done || tailOrder()) return;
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
      skip = still = drawnAt = 0;
      geo = went = null;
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
      if (geo) return closeGeo();
      const text = said();
      if (went !== null && (!text || (!last && !told && !ASKS.test(text) && !OPENS.test(text)))) {
        if (text && deps.isOrder?.(text)) deps.order?.(text);
        return close(went);
      }
      if (tailOrder() || (!last && !told && openNamed())) return close(went);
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
