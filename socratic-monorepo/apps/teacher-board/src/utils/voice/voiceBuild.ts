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
 *   Chữ tạm là lệnh trọn vẹn và đứng yên một nhịp ngắn thì làm ngay; máy sửa lại đoạn ấy ("bốn" → "bốn mươi") thì hoàn tác rồi đọc lại.
 * - Lời tự sửa ("à nhầm 3 kg", "sửa vận tốc thành 20") được áp vào phần nói trước (`selfCorrect`), mô hình đổi tại chỗ.
 * - Dựng xong hay làm xong lệnh: micro còn nghe thêm `standbyMs` để sửa. Lúc này chỉ nhận lời sửa, lệnh, hình học; lời khác bỏ qua.
 *   `onStandby` báo cho bảng biết đang ở lúc chờ ấy; `echo` để bỏ qua tiếng máy đang đọc lọt vào micro.
 */
import type {SimulationBlueprint} from '@socratic/types';
import {lastEntry} from '../liveModel';
import {PRESETS} from '../presets';
import type {ProblemModel} from '../problem';
import type {GeoAct} from './geoOrder';
import {ASKS, geoSummary, type GeoHeard} from './geoSpeech';
import {fixHeard} from './heardFix';
import {pickHeard} from './pickHeard';
import {restated, selfCorrect} from './selfCorrect';
import {spokenFunctions} from './spokenMath';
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
  /** là lệnh nhưng chưa rõ đổi đại lượng nào, bảng sẽ phải hỏi lại */
  unsure?(text: string): boolean;
  /** làm lệnh ngay, micro vẫn nghe tiếp; false = không nhận, giao cho `deliver` */
  /** trả chuỗi = đã nhận, và đang hỏi lại thầy cô câu ấy */
  order?(text: string): boolean | string;
  /** "mở <tên mô hình>": mở mà micro vẫn nghe tiếp */
  openNamed?(text: string): void;
  /** hình học: vẽ thẳng lên bảng (hooks/useVoiceFigure) */
  geo?: {
    hear(text: string, ahead?: boolean): GeoHeard | null;
    draw(h: GeoHeard, source: string): void;
    act(a: GeoAct, say?: string): string | null;
    drop(): void;
    commit(): void;
    moved(): boolean;
  };
  /** tối đa 3 câu lệnh mẫu gần lời vừa nói, hiện ra khi chưa hiểu */
  hint?(text: string): string[];
  /** lời chưa hiểu → câu lệnh chuẩn do AI viết lại; rỗng = không phải lệnh hoặc AI không dùng được */
  rephrase?(text: string): Promise<string[]>;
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
  /** dựng xong còn nghe thêm bao lâu để sửa; 0 = tắt micro luôn */
  standbyMs?: number;
  /** vào (true) hay rời (false) lúc chờ lời sửa */
  onStandby?(on: boolean): void;
  /** câu máy đang hoặc vừa đọc to; rỗng nếu không đọc */
  echo?(): string;
}

/** câu hỏi cuối đề: thầy cô đã đọc xong phần dữ kiện */
const ASKED = /(?:hỏi|tính|xác định|tìm|viết|vẽ|nêu|giải thích|bao nhiêu)(?!\p{L})[^.]*$/iu;
/** số cuối câu có thể còn đọc tiếp ("5" → "50", "10 m" → "10 m/s"): bỏ ra, chờ một nhịp */
const TAIL = /(?:^|\s)(?:(?:bằng|là|=)\s+)?-?\d[\d.,/^]*\s*(?:km|m|mét|ki ?lô ?mét|n|niu ?tơn|kg|ki ?lô ?gam|g|gam|k|ki ?lô|độ|c|j|v|w)?$/iu;
/** lời mở việc mới, khác lời nói với lớp */
/** đang giảng, đang hỏi lớp về mô hình trên bảng */
const EXPLAINS = /(?<!\p{L})(?:cho (?:cô|thầy|cả lớp|các em) biết|cho biết|vì sao|tại sao|ghi vào vở|nghĩa là|(?:được )?gọi là|là (?:hiệu|tổng|tích|thương) (?:của|giữa))(?!\p{L})/iu;
const OPENS = /(?<!\p{L})(?:vẽ|dựng|mở|mô phỏng|trực quan|đồ thị)(?!\p{L})/iu;
/** mở đầu bằng động từ sai khiến: lệnh, không phải dữ kiện đọc tiếp của đề */
const COMMAND = /^(?:(?:rồi|bây giờ|giờ|hãy|và|sau đó|tiếp theo|xong)\s+)*(?:tăng|giảm|cho|đặt|chọn|chuyển(?! động)|đổi|bật|tắt|chạy|dừng|xoay|quay|nâng|hạ|đưa|đẩy|kéo|phóng|thu|ẩn|hiện|làm|chỉ|thêm|bớt|đóng|mở|trở|quay)(?!\p{L})/iu;
const NAMED = /^(?:(?:bây giờ|giờ|nào|các em|cô|thầy|em|hãy|ta|chúng ta|và|rồi|sẽ|cho)\s+)*(?:mở|chiếu)(?:\s+(?:cho|cô|thầy|em|xem|mô hình|thí nghiệm|mô phỏng|bài|phần|về|hiện tượng|cơ chế|quá trình))*\s+(?!(?:sách|vở|trang|cửa|mic|máy|bài tập|ngoặc)(?!\p{L}))(?=\p{L})/iu;
/** lời quản lớp, dặn dò: không phải đề, không phải lệnh */
const CLASS = /(?<!\p{L})(?:(?:các em|các bạn|cả lớp|lớp mình) (?:nhìn|chú ý|trật tự|im lặng|chép|ghi|làm bài|ngồi|đứng|nghỉ|giữ|nhớ)|bạn nào|em nào|giơ tay|lên bảng|phút nữa (?:mình|ta|chúng ta|cô|thầy|lớp|các em|là hết|hết giờ)|chữa bài|(?:mở|giở|lật) (?:sách|vở|trang)|vào vở|về nhà)(?!\p{L})|^(?:chú ý|lưu ý|nhớ (?:là|rằng)|nhắc lại|(?:thôi )?(?:bỏ|gác|khoan) (?:bài|câu))(?!\p{L})/iu;
/** "bài tiếp theo…", "thôi đổi sang bài khác…": hết đề cũ */
const NEXT = /^(?:(?:thôi|rồi|nào|giờ|bây giờ|tiếp|ta|mình)\s+)*(?:(?:đổi|chuyển|qua|sang|làm|đến|tới)\s+){0,2}(?:bài|câu|đề)(?:\s+(?:tiếp theo|khác|mới|sau|kế tiếp|số \d+|\d+))+(?:\s+(?:nhé|nha|này|là))*(?:[ ,:.]+|$)/iu;
/** "đổi góc nghiêng thành…": chưa tới số, có thể là sửa số của đề */
const HALF_EDIT = /^(?:(?:thôi|giờ|bây giờ) )*(?:đổi|sửa|thay)(?: \p{L}+){0,5}$/iu;
/** chỉ ậm ừ, chưa nói gì */
const HUMMING = /^(?:(?:ơ|ờ|à|ừ|ừm|ờm|hừm|ấy|thì|là|nào|thế|vậy|ok|rồi|được rồi)(?:[ ,.]+|$))+$/iu;
/** "tắt mic đi", kể cả nói nối sau câu khác */
const MIC_OFF = /(?:^|\s)(?:(?:thôi|rồi|được rồi)\s+)*(?:tắt|ngắt|đóng|dừng)\s+(?:cái\s+)?(?:mic|míc|mích|mi ?cờ ?rô|mi ?crô|micro|micrô|microphone)(?:\s+(?:đi|lại|nhé|nha|cho (?:cô|thầy)))*[.!]?$/iu;
/** câu hỏi dành cho Hỏi đáp, không kèm số liệu nên không phải đề */
export const isQuestion = (t: string): boolean =>
  !/\d/.test(t) && (/^(?:tính|tìm|so sánh|[Cc]hứng minh) (?:\p{Ll}+ ){0,5}[A-Z]{1,4}(?!\p{L})/u.test(t) || /^(?:hãy )?(?:tính|tìm) (?:thể tích|diện tích|chu vi)(?!\p{L})|(?<!\p{L})ở đâu(?:$| thì| vậy| nhỉ)|^(?:vậy |thế )?(?:vì|tại) sao (?!lại (?:thế|vậy|như)|thế|vậy)(?:\p{L}+ ){2}\p{L}|^làm (?:thế nào|cách nào|sao) (?:để )?(?:tính|tìm|giải|chứng minh|biết)|(?<!\p{L})(?:câu|bài|hình|chỗ) (?:này|đó|trên)(?: \p{L}+){0,3} (?:sao|thế nào|như nào)(?!\p{L})|(?<!\p{L})cho (?:tôi|cô|thầy|mình|em) hỏi(?!\p{L})/iu.test(t));
/** câu lệnh còn dang dở, chờ nói nốt */
const HANGING = /(?<!\p{L})(?:lên|xuống|thành|là|bằng|sang|thêm|bớt|và|rồi)$/iu;
/** lời có ý sửa: chưa hiểu thì phải báo, không im lặng */
const FIXING = /(?<!\p{L})(?:nhầm|sai rồi|không phải (?:thế|vậy|như thế|như vậy)|không đúng|sửa|(?<!không |thay |biến )đổi|ý (?:tôi|thầy|cô|mình) là)(?!\p{L})/iu;
/** phần nói nốt của một lệnh vừa làm: "lên 30 độ", "bằng 30", "30 độ" */
const REST_OF_ORDER = /^(?=.)(?:(?:lên|xuống|thành|bằng|là|còn|đến)(?: đến)?(?: |$))?(?:(?:-?\d+(?:[.,]\d+)?|(?:(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|mốt|tư|lăm|trăm|phẩy|rưỡi)(?: |$))+) ?(?:độ|kg|ki ?lô(?: ?gam)?|cm|m\/s|m|mét|n|niu ?tơn|ôm|vôn|v|giây|s)?)?[.]?$/iu;
/** câu cụt ở chỗ phải có số hay tên điểm ("hình trụ bán kính đáy", "AC bằng", "nối A với"): câu hỏi lại phần thiếu */
export function owes(text: string): {ask: string; point?: true} | null {
  const t = text.replace(/[ ,.]+$/, '');
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const join = /(?<!\p{L})nối (?:điểm |đỉnh )?([A-Z]'?) (?:với|và|tới|đến)(?: điểm| đỉnh)?$/iu.exec(t);
  if (join) return {ask: `Nối ${join[1].toUpperCase()} với điểm nào?`, point: true};
  const line = /(?<!\p{L})(đường cao|(?:đường )?trung tuyến|(?:đường |tia )?phân giác)(?: kẻ| hạ| xuất phát)? từ(?: điểm| đỉnh)?$/iu.exec(t);
  if (line) return {ask: `${cap(line[1])} kẻ từ đỉnh nào?`, point: true};
  const side = /(?<![\p{L}'])([A-Z]'? ?[A-Z]'?) (?:có độ )?(?:bằng|dài)(?: là| bằng)?$/iu.exec(t);
  if (side) return {ask: `${side[1].replace(' ', '').toUpperCase()} bằng bao nhiêu?`};
  // "có AB là đường kính", "vẽ bán kính": không phải số đo
  const size = /(?<!(?:là|vẽ|kẻ|nối|dựng|theo|một|hai|bỏ|xóa|xoá|đo|với|tính|tìm|thấy|xem|nhìn|rõ|hiểu|của|về) )(?<!\p{L})((?:bán|đường) kính(?: đáy)?|chiều (?:cao|dài|rộng)|đường sinh|cạnh (?:đáy|bên))(?: (?:là|bằng|dài))*$/iu.exec(t);
  return size ? {ask: `${cap(size[1].toLowerCase())} bằng bao nhiêu?`} : null;
}
/** "đặt cách 35" đã làm, một nhịp sau mới nói "cm" */
const LATE_UNIT = /^(?:độ|kg|ki ?lô(?: ?gam)?|g|gam|mm|cm|dm|m|km|mi ?li ?mét|xen ti mét|xăng ti mét|phân|mét|m\/s|n|niu ?tơn|ôm|vôn|v|a|am pe|giây|phút|s|hz|héc|lít|ml|mi ?li ?lít|w|oát|j|jun)[.]?$/iu;
const ENDS_IN_NUMBER = /(?<!\p{L})(?:\d+(?:[.,]\d+)?|một|hai|ba|bốn|tư|năm|lăm|sáu|bảy|tám|chín|mười|mươi|mốt|trăm|rưỡi)$/iu;
/** lời sửa nói sau khi hình đã vẽ xong */
const REDO = /^(?:(?:à|ơ|ấy|ôi)[ ,]+)*(?:không phải|đổi(?! nữa)|sửa(?! lại$)|cho(?= [A-Z]{2} (?:dài|bằng) \d))(?!\p{L})/iu;
/** "không phải 4…" chưa nói vế đúng: số còn đang đọc dở, chờ lâu hơn */
const DENIAL = /^(?:à[ ,]+)?không phải(?!.*(?:mà|chứ|,))/iu;
/** phần nối thêm cho thấy đó là lời giảng chứ không phải lệnh */
const LECTURE = /^(?:thì|sẽ)(?!\p{L})/iu;
const ASKED_NOTE = 'Đã chuyển câu hỏi sang Hỏi đáp';
const plain = (s: string) => s.toLowerCase().replace(/[.,;?!]+(?!\d)/g, '').trim();
const spoken = (s: string) => s.normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
/** lệnh đầu tiên sau tên mô hình ("giảm phân", "tăng trưởng" là tên) */
const FIRST_ORDER = /(?<=\S\s+\S+\s+)(?:rồi\s+)?(?=(?:tăng(?! trưởng| tiết)|giảm(?! phân| tiết)|xoay|quay|nâng|hạ|phóng to|thu nhỏ|dừng lại|chạy|chọn|cho|đặt|bật|tắt|nặng hơn|nhẹ hơn)(?!\p{L}))/iu;
let sessions = 0;
const clip = (s: string, n = 90) => (s.length > n ? '…' + s.slice(-n) : s);

export function createVoiceBuild(deps: VoiceBuildDeps) {
  const buf = new TranscriptBuffer();
  /** chữ đã sửa chỗ máy nghe nhầm, chưa áp lời tự sửa */
  const raw = (from = skip, to?: number) => fixHeard(words().slice(from, to).join(' '));
  /** hiện ra, đọc đề và giao cho hỏi đáp đều dùng bản đã áp lời tự sửa */
  const said = (from = skip, to = words().length) => {
    let out = '';
    let at = from;
    for (const j of [...joints.filter((x) => x > from && x < to), to]) {
      const next = raw(at, j);
      out = out ? (restated(out, next, unused) ?? selfCorrect(`${out} ${next}`)) : selfCorrect(next);
      at = j;
    }
    return out;
  };
  /** đọc đề tốn thời gian, một lần chữ đổi hỏi lại cùng đoạn nhiều lượt: nhớ mấy đoạn gần nhất */
  const recalled = new Map<string, ProblemModel | null>();
  const readAll = (t: string): ProblemModel | null => {
    if (!recalled.has(t)) {
      if (recalled.size > 40) recalled.clear();
      recalled.set(t, deps.problem?.(t) ?? deps.live?.(t) ?? null);
    }
    return recalled.get(t)!;
  };
  /** chỗ thầy cô dừng rồi nói lại một số liệu của đề (số từ) */
  let joints: number[] = [];
  const unused = (t: string) => {
    const m = readAll(t);
    return m && !m.bp.meta?.props ? m.left.length : null;
  };
  /** lời sau chỗ dừng `at` là nói lại số liệu của đề đang dựng: đánh dấu để đọc như câu sửa */
  const rejoin = (at: number): boolean => {
    joints = joints.filter((x) => x !== at);
    if (!told || told.bp.meta?.props || at <= skip || at >= words().length) return false;
    const yes = restated(said(skip, at), raw(at), unused) !== null;
    // "vận tốc ném là 18 mét" … "trên giây": nói nốt chính câu sửa trước đó
    const prev = joints.filter((x) => x < at).pop();
    if (!yes && prev !== undefined && restated(said(skip, prev), raw(prev), unused) !== null) return true;
    // đã có chỗ nói lại ở trước thì chỗ dừng này vẫn phải ngăn hai câu
    if (yes || joints.some((x) => x < at)) joints.push(at);
    return yes;
  };
  const words = () => buf.text().split(/\s+/).filter(Boolean);
  /** số từ đầu lần nghe đã làm xong, không đọc lại */
  let skip = 0;
  const publish = deps.publish ?? ((id, p) => voiceParamBus.publish(id, p));
  const quietMs = deps.quietMs ?? 5000;
  const patientMs = deps.patientMs ?? 15000;
  const idleMs = deps.idleMs ?? 2200;
  const orderMs = Math.min(idleMs, 1300); // lệnh ngắn: dứt lời là làm
  const standbyMs = deps.standbyMs ?? 25000;
  const readyMs = Math.min(idleMs, 800);
  /** lệnh đã làm khi đoạn nói còn là chữ tạm: nhớ chỗ bắt đầu để làm lại nếu máy chép khác đi */
  let early: {from: number; heard: string; went: string | null; entry: unknown} | null = null;
  /** đang chờ lời sửa: lời báo sẽ hiện khi tắt micro; `mark` = số từ đã nghe lúc bắt đầu chờ */
  let waiting: string | null = null;
  let mark = 0;
  /** lệnh vừa làm: "à nhầm 45 độ" nói sau đó sửa vào câu này */
  let lastOrder = '';
  let orderedAt = 0;
  let standing = false;
  const standby = (on: boolean) => {
    if (on !== standing) deps.onStandby?.((standing = on));
  };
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
  /** chỗ bắt đầu câu nói gần nhất đã xét */
  let spoke = 0;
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
    joints = [];
    skip = still = n;
    went = notice;
    waiting = null;
    standby(false);
    geo = last = told = null;
    requestedId = null;
    published = {};
    toldKey = seen = '';
    quiet = setTimeout(() => rest(went), quietMs);
  };
  const close = (notice: string | null) => {
    if (done) return;
    done = true;
    clearTimers();
    standby(false);
    deps.finish(notice);
  };
  /** hết lời nhưng chưa tắt micro: thầy cô nhìn hình rồi nói câu sửa. Lời bỏ qua không gia hạn thời gian này. */
  const rest = (notice: string | null) => {
    if (done) return;
    if (!standbyMs || notice === null) return close(notice);
    clearTimers();
    waiting = notice;
    mark = words().length;
    deps.banner(`${notice ? notice.replace(/\.$/, '').replace(/(?<!\?)$/, '.') + ' ' : ''}Mic còn nghe: nói câu sửa, hoặc chạm mic để tắt.`);
    quiet = setTimeout(() => close(notice), standbyMs);
    standby(true);
  };
  /** xong cả lời đang nghe, vào chờ luôn */
  const settleOn = (notice: string) => {
    consume(words().length, notice);
    rest(notice);
  };
  const lost = (text: string) => {
    if (/^(?:à |ơ |ấy )*(?:nhầm|sai|không phải|không đúng)(?: rồi| thế| vậy| như thế| như vậy)?$/iu.test(text)) return deps.banner('Sai chỗ nào ạ? Mời nói câu sửa, hoặc nói “hoàn tác”.');
    const tips = deps.hint?.(text).slice(0, 3) ?? [];
    deps.banner(`Chưa hiểu: “${clip(text, 160)}”. ${tips.length ? `Thử nói: ${tips.map((t) => `“${t}”`).join(', ')}.` : 'Mời nói tiếp…'}`);
  };
  /** lượt nhờ AI đang chờ; đang chờ để kết thúc phiên nghe */
  let asking = 0;
  let ending = false;
  /** câu vừa làm nhờ AI còn là chữ tạm: chữ chốt tới sau không đọc lại */
  let settled = false;
  const forGeo = (cmd: string) => cmd.replace(/^đặt (?=bán kính|cạnh|góc|[A-Z]{2})/u, 'cho ');
  /** làm một câu lệnh chuẩn trên những gì đang có trên bảng */
  const perform = (cmd: string): boolean => {
    const h = deps.geo?.hear(forGeo(cmd));
    if (h && !h.missed.length && (h.fresh || h.done.length || h.act)) {
      deps.geo!.draw(h, cmd);
      if (h.act) deps.geo!.act(h.act, h.actSay);
      deps.geo!.commit();
      return true;
    }
    if (deps.isOrder?.(cmd)) return order(cmd);
    if (!deps.openNamed || !NAMED.test(cmd)) return false;
    deps.openNamed(cmd);
    openedAt = Date.now();
    return true;
  };
  const doable = (cmd: string) => {
    const h = deps.geo?.hear(forGeo(cmd), true);
    return !!(h && !h.missed.length && (h.fresh || h.done.length || h.act)) || !!deps.isOrder?.(cmd) || (!!deps.openNamed && NAMED.test(cmd));
  };
  /** lời từ chữ thứ `from` chưa hiểu: nhờ AI viết lại thành câu lệnh rồi tự đọc câu ấy; không được thì `otherwise` */
  const rescue = (from: number, otherwise: () => void) => {
    const text = raw(from);
    const n = words().length;
    const size = n - from;
    if (!deps.rephrase || size < 2 || size > 28 || ASKS.test(text)) return otherwise();
    const mine = ++asking;
    void deps.rephrase(text).then((cmds) => {
      // thầy cô đã nói tiếp, hoặc đã tắt micro: câu trả lời này cũ rồi
      if (done || mine !== asking || words().length !== n) return;
      if (!cmds.length || !doable(cmds[0])) return otherwise();
      const kept = geo ? geoSummary(geo) : told || last ? `Đã chỉnh: ${cmds.join(', ')}.` : (went ?? '');
      if (geo) deps.geo!.commit();
      settled = buf.text() !== buf.finalText();
      consume(n, kept);
      const run = (k: number) => {
        if (done || mine !== asking) return;
        perform(cmds[k]);
        if (k + 1 < cmds.length) return void setTimeout(() => run(k + 1), 150); // bảng vẽ lại xong mới làm câu sau
        deps.banner(`Hiểu là: “${cmds.join(', ')}”. Mời nói tiếp…`);
        if (ending) close(went);
      };
      run(0);
    });
  };
  /** câu bảng vừa hỏi lại: giữ trên dải tới khi thầy cô trả lời */
  let note = '';
  const order = (text: string): boolean => {
    const r = deps.order?.(text);
    const ok = !!r;
    note = typeof r === 'string' ? r : '';
    if (ok) [lastOrder, orderedAt] = [text, Date.now()];
    return ok;
  };
  /** "à nhầm 45 độ" sau một lệnh đã làm: sửa vào lệnh ấy rồi làm lại */
  const fixOrder = (text: string): boolean => {
    if (!lastOrder || last || told || geo) return false;
    const joined = `${lastOrder} ${text}`;
    const fixed = selfCorrect(joined);
    if (fixed === joined || fixed === lastOrder || !deps.isOrder?.(fixed)) return false;
    // lệnh cộng trừ thì trả lại trước, không cộng dồn
    if (/(?<!\p{L})(?:thêm|bớt)(?!\p{L})/iu.test(lastOrder) && deps.isOrder('hoàn tác')) deps.order?.('hoàn tác');
    return order(fixed);
  };
  /** "tăng góc nghiêng" đã làm, giờ mới nói nốt "lên 30 độ": trả nấc vừa làm rồi làm lại cả câu */
  const joinOrder = (rest: string) => {
    if (done) return;
    const joined = `${lastOrder} ${rest.replace(/\.$/, '')}`;
    if (!/\d|mươi|mười|một|hai|ba|bốn|năm|sáu|bảy|tám|chín/iu.test(joined) || !deps.isOrder?.(joined)) return;
    if (deps.isOrder('hoàn tác')) deps.order?.('hoàn tác');
    if (order(joined)) consume(words().length, went ?? '');
  };
  /** chữ chốt mà là lệnh trọn vẹn: làm ngay, không chờ */
  const now = () => {
    if (done) return;
    if (geo) {
      if (settle) clearTimeout(settle);
      return runGeo();
    }
    if (last || told) return;
    const text = said();
    if (!text || HANGING.test(text) || !deps.isOrder?.(text) || deps.unsure?.(text) || !order(text)) return;
    consume(words().length, note);
  };
  /** đọc cả một đề dài: người nói còn muốn chỉnh hình, nên chờ lâu và không tự bật Hỏi đáp che hình; câu ngắn "tam giác ABC, tính BC" thì hỏi luôn */
  const whole = () => words().length - skip > 20;
  const closeGeo = (then: (notice: string | null) => void) => {
    const h = geo;
    if (done || !h) return;
    runGeo();
    if (!geo) return then(went); // việc cuối là xoay, hoàn tác…
    clearTimers();
    if (h.ask && deps.ask && !whole()) {
      deps.ask(said());
      then(ASKED_NOTE);
    } else then(owes(said())?.ask ?? (geoSummary(h) || null));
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
    for (let i = Math.max(skip + 2, still); i < all.length; i++) {
      const tail = said(i);
      // "hãm phanh… thì dừng lại" là lời của đề
      if (told && /^(?:rồi )?(?:dừng|chạy)/iu.test(tail) && (/^rồi/iu.test(tail) || /^(?:thì|rồi)$/iu.test(all[i - 1]))) continue;
      if (!COMMAND.test(tail) || !deps.isOrder?.(tail) || deps.unsure?.(tail)) continue;
      const head = fixHeard(all.slice(skip, i).join(' '));
      const same = told
        ? (deps.problem?.(head) ?? deps.live?.(head))?.heard.length === told.heard.length
        : JSON.stringify(interpretSpeech(head, deps.getOpenId())?.params) === JSON.stringify(last!.params);
      if (!same) continue;
      const opened = summary();
      if (!order(tail)) continue;
      consume(all.length, opened);
      return true;
    }
    return false;
  };
  /** chữ đứng yên một nhịp */
  const rested = () => {
    if (tailOrder()) return;
    // chỉ nhận ra tên mô hình đang mở sẵn, chưa hiểu phải làm gì với nó ("cho va chạm mềm hoàn toàn nhé")
    if (last && !told && atHome && !Object.keys(last.params).length) rescue(skip, () => {});
    const was = still;
    still = words().length;
    if (still > was) spoke = was;
    // vừa mở mô hình, câu lệnh nói tiếp không làm được gì: báo, đừng im
    const more = raw(was);
    if (last && !told && was > skip && still > was && COMMAND.test(more) && !Object.keys(interpretSpeech(more, deps.getOpenId())?.params ?? {}).length)
      return rescue(was, () => {
        consume(words().length, went ?? '');
        lost(more);
      });
    // câu nói thêm sau khi đề đã dựng xong mà không số liệu nào đổi, hoặc số vừa nói không dùng được
    if (told && !told.bp.meta?.props && was > skip && still > was) {
      const before = readAll(said(skip, was));
      if (before && (before.heard.join() === told.heard.join() || told.left.length > before.left.length)) rescue(was, () => {});
    }
  };
  /** lời sang một đề khác: trả số chữ của câu dẫn ("bài tiếp theo"), -1 = không phải */
  const turns = (next: string): number => {
    const lead = NEXT.exec(next)?.[0] ?? '';
    const rest = next.slice(lead.length);
    if (lead) return lead.trim().split(/\s+/).length;
    const m = CLASS.test(next) ? null : deps.problem?.(rest);
    return m && m.heard.length > 1 && deps.live?.(rest)?.lead ? 0 : -1;
  };
  /** hình ở chỗ thầy cô dừng (`still`) */
  let paused = '';
  const shapeOf = (h: GeoHeard | null) => (h ? JSON.stringify([h.scene.pts, h.scene.aux, h.scene.circles, h.scene.tints]) : '');
  /** đọc nối câu mới mà mất thứ đã vẽ: điểm, đoạn, hay bán kính đã cho */
  const dropped = (was: GeoHeard, h: GeoHeard) =>
    was.scene.order.some((n) => !h.scene.pts[n]) ||
    (raw() === selfCorrect(raw()) &&
      (was.scene.aux.some(([a, b]) => ![...h.scene.aux, ...h.scene.edges].some(([x, y]) => (x === a && y === b) || (x === b && y === a))) ||
        (was.scene.circles ?? []).some((c) => c.own && !(h.scene.circles ?? []).some((k) => k.own && Math.abs(k.r - c.r) < 1e-6))));
  const headOf = (h: GeoHeard) => (h.scene as {told?: {head: string | null}}).told?.head;

  /** lời đang đọc nhắc đúng mô hình đã mở sẵn */
  let atHome = false;
  let openedAt = -Infinity;
  /** mô hình tải mất một lúc: giữ lệnh lại, mở xong thì làm */
  const whenOpen = (text: string, was: string | undefined, left = 25) => {
    const mine = session;
    setTimeout(() => {
      if (mine !== sessions) return;
      // chưa đổi mô hình thì có thể vẫn là mô hình cũ, chờ thêm 2 giây
      if ((deps.getOpenId() !== was || left < 20) && deps.isOrder?.(text) && order(text)) return;
      // mô hình đã lên từ lâu mà vẫn không làm được thì báo ngay, đừng để câu báo tới muộn
      if (left && !(deps.getOpenId() && Date.now() - openedAt > 8000)) return whenOpen(text, was, left - 1);
      if (!done) lost(text);
    }, 400);
    if (!done) {
      if (quiet) clearTimeout(quiet);
      quiet = setTimeout(() => rest(went), quietMs);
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
    const m = readAll(text);
    // mô hình đang mở: câu ngắn nhắc tới vài vật ("cho vật chạy đi", "nguồn 9 vôn") không được thay nó bằng các vật rời
    const few = !told && !!deps.getOpenId() && text.split(/\s+/).length < 10;
    return m && !(m.bp.meta?.props && (few || (told && !told.bp.meta?.props))) ? m : null;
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
    if (quiet) clearTimeout(quiet); // lời đang chờ hiểu: chưa phải lúc nghỉ
    idle = setTimeout(() => {
      if (done || last || told) return;
      const text = said();
      // "cạnh AB bằng…" trên hình đang có: hỏi số rồi chờ, câu sau đọc nối vào
      const owed = owes(text);
      if (owed && !owed.point && deps.geo?.hear(`${text} 5`, true)?.done.length) {
        deps.banner(`${owed.ask} Mời nói tiếp…`);
        quiet = setTimeout(() => consume(words().length, went ?? ''), patientMs);
        return;
      }
      if (HUMMING.test(text)) return consume(words().length, went ?? '');
      // "vẽ hàm số y bằng x bình trừ 4x": mở đồ thị mà mic vẫn nghe câu chỉnh
      if (deps.openNamed && (OPENS.test(text) || (deps.getOpenId() && /^(?:đổi|sửa|thay|chuyển) (?:lại )?(?:hàm số |đồ thị )?(?:thành|sang|lại) /iu.test(text))) && !ASKS.test(text) && spokenFunctions(text)) {
        deps.openNamed(text);
        openedAt = Date.now();
        return settleOn('Đã vẽ đồ thị');
      }
      const obey = () => {
        order(text);
        consume(words().length, note);
      };
      if (deps.unsure?.(text)) return rescue(skip, obey);
      const was = {from: skip, heard: raw(), went, entry: lastEntry()};
      if (deps.order && deps.isOrder?.(text) && order(text)) {
        if (buf.text() !== buf.finalText()) early = was;
        return consume(words().length, note);
      }
      if (openNamed()) return;
      if (deps.ask && isQuestion(text)) {
        deps.ask(text);
        return settleOn(ASKED_NOTE);
      }
      if (went !== null && COMMAND.test(text) && Date.now() - openedAt < 8000) {
        consume(words().length, went);
        return whenOpen(text, undefined);
      }
      // đang ra lệnh liên tục mà nghe lẫn một câu nói với lớp: bỏ qua, không mở mô hình khác
      if (went !== null && !ASKS.test(text) && !OPENS.test(text)) {
        return rescue(skip, () => {
          // lời giảng thì im; chỉ báo khi có vẻ là lệnh
          const size = text.split(/\s+/).length;
          if (COMMAND.test(text) || FIXING.test(text) || (size < 7 && !!deps.hint?.(text).length)) lost(text);
          consume(words().length, went ?? '');
        });
      }
      // mô hình đang mở mà câu còn cụt ("cái góc", "đổi nó đi"): hỏi lại, đừng tắt micro
      if (deps.getOpenId() && deps.hint && !ASKS.test(text) && !OPENS.test(text) && text.split(/\s+/).length < 7) {
        return rescue(skip, () => {
          lost(text);
          consume(words().length, '');
        });
      }
      rescue(skip, () => {
        done = true;
        deps.deliver(said());
        deps.finish(null);
      });
    }, ms);
  };

  /** đoạn vừa làm lệnh bị máy chép lại khác: trả mô hình về rồi đọc lại đoạn ấy như mới */
  const recheck = (final: boolean) => {
    if (!early) return;
    const {from, heard, went: prior, entry} = early;
    const next = raw(from);
    const more = plain(next).startsWith(`${plain(heard)} `) ? plain(next).slice(plain(heard).length + 1) : null;
    if (plain(next) === plain(heard) || (more !== null && !REST_OF_ORDER.test(more) && !LECTURE.test(more))) {
      if (final) early = null;
      return;
    }
    early = null;
    if (lastEntry() !== entry && deps.isOrder?.('hoàn tác')) deps.order?.('hoàn tác');
    clearTimers();
    skip = still = from;
    went = prior;
    waiting = null;
    lastOrder = seen = '';
    standby(false);
  };

  const update = (final = false) => {
    if (done) return;
    const off = MIC_OFF.exec(words().slice(skip).join(' '));
    if (off) {
      clearTimers();
      standby(false);
      if (geo) deps.geo!.commit();
      done = true;
      return deps.finish('');
    }
    recheck(final);
    // riêng một chữ đơn vị thì không thể là việc khác: chờ được lâu hơn
    const late = lastOrder && ENDS_IN_NUMBER.test(lastOrder) && LATE_UNIT.test(raw(waiting !== null ? mark : skip));
    if (lastOrder && !last && !told && !geo && Date.now() - orderedAt < (late ? 10000 : 3000)) {
      const next = raw(waiting !== null ? mark : skip);
      if (next && (/\d/.test(lastOrder) || ENDS_IN_NUMBER.test(lastOrder) ? ENDS_IN_NUMBER.test(lastOrder) && LATE_UNIT.test(next) : REST_OF_ORDER.test(next))) {
        // chữ tạm còn có thể đọc tiếp ("3" → "30"): chờ đứng yên
        if (pause) clearTimeout(pause);
        if (idle) clearTimeout(idle);
        if (final) joinOrder(next);
        else pause = setTimeout(() => joinOrder(next), orderMs);
        return;
      }
    }
    if (went !== null || waiting !== null) {
      // lời sửa cho lệnh vừa làm
      const next = raw(waiting !== null ? mark : skip);
      if (next && fixOrder(next)) return consume(words().length, went ?? '');
    }
    if (waiting !== null) {
      const next = raw(mark);
      if (!next) return;
      if (told && !final && HALF_EDIT.test(next)) return;
      if (pause) clearTimeout(pause);
      // vài chữ trùng câu máy đang đọc: chưa chắc là thầy cô nói, đừng bắt máy ngừng đọc
      const read = new Set(spoken(deps.echo?.() ?? ''));
      if (!spoken(next).every((w) => read.has(w))) standby(false);
      const all = raw();
      const fixed = selfCorrect(all);
      const owed = geo && owes(raw(skip, mark));
      const answered = !!owed && (owed.point ? next.split(' ').length < 4 : REST_OF_ORDER.test(next));
      if (answered || rejoin(mark) || (fixed !== all && fixed !== selfCorrect(raw(skip, mark)))) {
        // sửa vào đề, mô hình đang dựng: đọc tiếp như chưa hề dừng
        clearTimers();
        waiting = null;
        standby(false);
      } else if (deps.isOrder?.(next) || deps.geo?.hear(next, true) || NAMED.test(next) || COMMAND.test(next) || isQuestion(next) || turns(next) >= 0) {
        if (geo) deps.geo!.commit();
        consume(mark + Math.max(0, turns(next)), waiting);
      } else {
        pause = setTimeout(
          () =>
            rescue(mark, () => {
              if (FIXING.test(next)) lost(next);
              mark = words().length;
              standby(true);
            }),
          orderMs,
        );
        return;
      }
    }
    // thầy cô vừa tay kéo hình: phần lời trước đó coi như xong, không vẽ đè lại
    if (geo && deps.geo?.moved()) {
      deps.geo.commit();
      consume(drawnAt, geoSummary(geo));
    }
    // hình đã vẽ xong rồi mới nói câu sửa: giữ hình làm gốc, đọc riêng câu sửa
    if (geo?.sure && still > skip && still < words().length && (REDO.test(raw(still)) || isQuestion(raw(still)))) {
      const kept = geoSummary(geo);
      deps.geo!.commit();
      consume(still, kept);
    }
    // chữ chốt khác chữ tạm ("năm phân" → "5 phân"): xét lại chính câu vừa nói
    if (still < words().length) rejoin(still);
    else if (spoke > skip && spoke < still) rejoin(spoke);
    let text = said();
    if (!text) return;
    const changed = text !== seen;
    seen = text;
    let h = deps.geo?.hear(text) ?? null;
    // hình đã vẽ xong, thầy cô dừng rồi nói tiếp: đọc nối vào lời cũ mà hỏng thì đọc riêng câu mới trên hình đang có
    if (h && changed && geo && still > skip && still < words().length && shapeOf(geo) === paused) {
      const was = geo;
      const lost = dropped(was, h);
      const idleRead = !h.act && !h.tells.length && !h.ask && shapeOf(h) === paused;
      const solo = deps.geo!.hear(raw(still), true);
      // "cho bán kính lớn lên thành 4": sửa số đo đã cho thì phải sửa trên hình đang có
      const revised = !!solo?.done.length && !solo.missed.length && !!headOf(was) && headOf(solo) !== headOf(was);
      // "hoàn tác" nói nối thì lùi đúng bước cuối của lời đang nghe; đọc riêng sẽ gỡ cả hình
      // "vẽ thêm hình chữ nhật MNPQ": hình khác hẳn, để hình cũ yên
      const kind = (x: GeoHeard) => x.scene.title.split(' ').slice(0, 2).join(' ');
      const corners = solo?.fresh ? solo.scene.order.filter((n) => !n.startsWith('#')) : [];
      const another = corners.length > 2 && !REDO.test(raw(still)) && (corners.every((n) => !was.scene.pts[n]) || (/^(?:rồi |giờ |bây giờ )?(?:vẽ|dựng)/iu.test(raw(still)) && kind(solo!) !== kind(was)));
      if (another) {
        const kept = geoSummary(was);
        deps.geo!.commit();
        consume(still, kept);
        return update();
      }
      if (solo?.act?.do !== 'undo' && (revised || (was.sure && (lost || idleRead || h.missed.length > was.missed.length)))) {
        if (solo && (lost || !solo.missed.length) && (solo.done.length || solo.act || solo.tells.length || solo.missed.length)) {
          const kept = geoSummary(was);
          deps.geo!.commit();
          consume(still, kept);
          return update();
        }
        if (lost) h = was;
      }
    }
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
      pause = setTimeout(() => {
        const [was, old] = [still, paused];
        still = words().length;
        paused = shapeOf(geo);
        const owed = owes(said());
        if (geo && owed) return deps.banner(`${owed.ask} Mời nói tiếp…`);
        // câu nói thêm mà hình không đổi gì
        if (geo && !geo.fresh && was <= skip ? !geo.done.length && !geo.act && !geo.tells.length : geo && was > skip && still > was && !geo.act && paused === old) rescue(Math.max(was, skip), () => {});
      }, orderMs);
      quiet = setTimeout(() => closeGeo(rest), whole() || owes(text) ? patientMs : h.ask ? idleMs : quietMs);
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
      if (told && !final && HALF_EDIT.test(next)) return;
      const grown = told && deps.problem?.(text);
      const kept = told ? readAll(said(skip, still)) : null;
      const lead = turns(next);
      const other = lead > 0 || (lead === 0 && !!kept && (readAll(text)?.heard.length ?? 0) <= kept.heard.length);
      const leave = CLASS.test(next) || isQuestion(next) || (last && !told && (/^(?:tại|vì) sao(?!\p{L})/iu.test(next) || (!/^-?\d/.test(next) && !REST_OF_ORDER.test(next) && !!deps.isOrder?.(next)) || (requestedId === deps.getOpenId() && !!Object.keys(interpretSpeech(next, requestedId ?? undefined)?.params ?? {}).length))) || (told && (NAMED.test(next) || other));
      if (leave || (COMMAND.test(next) && deps.isOrder?.(next) && !(grown && grown.heard.length > told!.heard.length))) {
        // chữ tạm của câu mới có thể đã lọt vào đề: trả đề về như lúc dừng
        if (leave && kept) showTold((told = kept));
        consume(still + Math.max(0, told ? lead : 0), told || last ? summary() : '');
        text = seen = said();
        if (!text) return;
      }
    }
    if (changed) {
      if (pause) clearTimeout(pause);
      pause = setTimeout(rested, orderMs);
    }
    if (!last && !told && CLASS.test(text) && !OPENS.test(text.replace(CLASS, '')) && !deps.isOrder?.(text)) {
      if (!changed) return;
      clearTimers();
      idle = setTimeout(() => settleOn(went ?? ''), idleMs);
      return;
    }
    const question = !last && !told && isQuestion(text);
    // mô hình đang mở, câu ngắn chỉ nêu đại lượng ("R2 bằng 30 ôm", "công suất 2 kW"): không đổi sang mô hình khác
    const stay = !last && !told && !!deps.getOpenId() && text.split(/\s+/).length < 10 && !OPENS.test(text) && (!deps.live?.(text) || (COMMAND.test(text) && /(?<!\p{L})(?:bằng|lên|xuống|thành|=)(?!\p{L})/iu.test(text)));
    const teaching = !!deps.getOpenId() && !/\d/.test(text.replace(/^(?:tổ|nhóm|bàn|dãy) \d/iu, '')) && EXPLAINS.test(text);
    // đang dựng một đề, hay vừa mở lời một đề mới, thì cả câu không phải lệnh
    const order = !requestedId && !!text && !teaching && !(told && !told.bp.meta?.props) && !!deps.isOrder?.(text) && turns(text) < 0;
    // mô hình đang mở, câu ngắn không có số ("hai lò xo mắc song song vào"): là lời chỉnh nó, không phải một đề mới
    const tweak = !told && !!deps.getOpenId() && !!deps.rephrase && (teaching || (!/\d/.test(text) && text.split(/\s+/).length < 12)) && !OPENS.test(text);
    // chữ tạm dừng ở "năm": có thể là "năm phút", chờ chữ sau
    const cut = buf.text() !== buf.finalText() && /(?<!\p{L})năm$/iu.test(text);
    const near = order || teaching || cut || question ? null : interpretSpeech(text, deps.getOpenId());
    const r = (tweak || stay) && near?.templateId !== deps.getOpenId() ? null : near;
    const pm = order || tweak || stay || question ? null : (readUp(text) ?? told); // một chữ nghe nhầm giữa chừng không làm mất đề đang dựng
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
        if (!told?.bp.meta?.props) return rest(summary());
        done = true;
        deps.deliver(said());
        deps.finish(summary());
      }, ASKED.test(text) ? quietMs : patientMs);
      return;
    }
    last = r;
    if (!r) {
      if (changed) {
        armIdle(order && DENIAL.test(text) ? idleMs : order && !HANGING.test(text) ? readyMs : order || (deps.openNamed && NAMED.test(text)) || owes(text) ? orderMs : idleMs);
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
      atHome = deps.getOpenId() === r.templateId;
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
      rest(summary() + (r.warnings.length ? ' — ' + r.warnings.join(' ') : ''));
    }, r.complete ? quietMs : patientMs);
  };

  /** bảng hiểu lời này tới đâu: lệnh > hình học > đề, mô hình, câu hỏi > không hiểu */
  const score = (heard: string): number => {
    const part = fixHeard(heard);
    if (deps.isOrder?.(part)) return 3;
    if (deps.geo?.hear(part)) return 2;
    const before = raw(skip);
    const all = selfCorrect(`${before} ${part}`.trim());
    if (before && all !== `${before} ${part}`) return 1;
    const n = (t: string) => (t ? (deps.problem?.(t)?.heard.length ?? 0) + (deps.live?.(t)?.heard.length ?? 0) + Object.keys(interpretSpeech(t, deps.getOpenId())?.params ?? {}).length : 0);
    if (n(all) > n(selfCorrect(before)) || deps.problem?.(part) || deps.live?.(part) || interpretSpeech(part, deps.getOpenId())) return 1;
    return ASKS.test(part) || OPENS.test(part) ? 1 : 0;
  };
  /** micro nghe lại chính tiếng máy đang đọc: từ 4 chữ, ít nhất 70% nằm trong câu ấy */
  const isEcho = (text: string) => {
    const heard = spoken(text);
    if (heard.length < 4) return false;
    const read = new Set(spoken(deps.echo?.() ?? ''));
    return heard.filter((w) => read.has(w)).length >= heard.length * 0.7;
  };
  /** chỉ xét phương án khác khi bản đầu không hiểu được, để chữ hiện ra không nhảy */
  const best = (text: string, alts?: string[]) => (!alts?.length || !text.trim() || score(text) ? text : pickHeard(text, alts, score));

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
      geo = went = waiting = null;
      mark = 0;
      lastOrder = '';
      early = null;
      joints = [];
      asking++;
      ending = settled = false;
      standby(false);
    },
    partial(text: string, alts?: string[]) {
      if (done) return;
      if (isEcho(text)) return buf.setInterim('');
      buf.setInterim(best(text, alts));
      update();
    },
    final(text: string, alts?: string[]) {
      if (done) return;
      if (isEcho(text)) return buf.setInterim('');
      buf.addFinal(best(text, alts));
      if (settled) {
        settled = false;
        skip = still = words().length;
        if (waiting !== null) mark = skip;
        return;
      }
      const before = orderedAt;
      update(true);
      if (orderedAt === before) now();
    },
    /**
     * nhà cung cấp kết thúc / thầy cô chạm dừng: lời chưa mô hình nào nhận thì trả đường cũ NGAY (không vứt);
     * đã dựng mô hình thì kết thúc kèm lời báo đã hiểu gì.
     */
    end() {
      if (done) return;
      const left = said();
      if (deps.rephrase && !ending && waiting === null && !geo && !last && !told && left && !deps.isOrder?.(left) && !NAMED.test(left)) {
        ending = true;
        clearTimers();
        return rescue(skip, () => this.end());
      }
      if (waiting !== null) return close(waiting);
      if (geo) return closeGeo(close);
      const text = said();
      if (went !== null && (!text || (!last && !told && !ASKS.test(text) && !OPENS.test(text)))) {
        if (text && deps.isOrder?.(text)) order(text);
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
      standby(false);
    },
    /** đã hết lời nhưng còn chờ AI hiểu câu cuối: nơi gọi khoan đóng phiên nghe */
    busy: () => ending && !done,
    text: () => said(),
  };
}
