/**
 * Vẽ hình từ ĐỀ BÀI hình học (offline, không dùng AI): đọc đề tiếng Việt viết đầy đủ hoặc viết tóm tắt (GT/KL),
 * hiểu ký hiệu hình học (⊥ ∥ ∩ ≡ ∈ ∠ △), dựng tọa độ rồi chiếu xuống bảng.
 *
 * Hình hỗ trợ: tam giác (thường, vuông, cân, đều), hình vuông / chữ nhật / bình hành / thoi / thang,
 * hình chóp, tứ diện, lăng trụ, hình hộp, hình lập phương.
 * Điểm và đường phụ: trung điểm, điểm thuộc cạnh, trọng tâm, tâm đáy, hình chiếu (chân đường cao), giao của hai đường,
 * giao của đường với mặt phẳng, giao tuyến hai mặt phẳng, thiết diện, điểm trùng nhau, đoạn nối hai điểm.
 * Phần nào không hiểu được thì trả về trong `ignored` để người dùng biết, không bịa.
 */
import {add, cross, dot, len, mul, norm, sub, type V3} from './solids';
import {faceOnView, sliceSection, unfoldNet} from './netUnfold';
import {expandLore, newLoreState, runCircleLore, type LoreApi} from './geoCircleLore';
import {expandTangentLore} from './geoTangentLore';
import {angleRays, namedLines, newLineCtx, type LineCtx} from './geoLines';
import {applyDefs} from './geoTools';
import {altitudeRing, circleRing, fitLengths, givenLengths, givenRadii, lengthMarks, oneLetter, oneUnit, plainLengths, roundLengths} from './geoLengths';
import {expandPhrasing} from './geoPhrasing';
import {figureMarks, type FigureDecor} from './geoMarks';
import {aliasSubscripts, expandSymbols, shownName, shownText} from './geoSymbols';

export interface DrawnFigure {
  title: string;
  dim: 2 | 3;
  verts: {x: number; y: number}[];
  labels: string[];
  edges: {a: number; b: number; hidden: boolean; aux: boolean; /** màu thầy cô chọn riêng cho đoạn này */ tint?: string}[];
  /** chỉ số đỉnh vẽ chấm (điểm phụ) */
  marks: number[];
  /** đa giác tô nhạt (thiết diện), chỉ số đỉnh theo thứ tự */
  polys: number[][];
  /** đường cong (đường tròn ngoại/nội tiếp…) đã chiếu xuống bảng, tọa độ cùng hệ với verts */
  curves: {pts: {x: number; y: number}[]; label: string; dashed?: boolean; own?: boolean}[];
  /** mặt của khối đã chiếu (khi bật tô màu): chỉ số đỉnh, màu, mặt nhìn thấy hay bị che */
  faces: {poly: number[]; color: string; visible: boolean}[];
  /** kí hiệu tự động: góc vuông, vạch đoạn bằng nhau, cung góc bằng nhau (cùng hệ tọa độ với verts) */
  decor?: FigureDecor;
}

/** bảng màu các mặt (tô nhạt, dễ phân biệt mặt nào là mặt nào) */
export const FACE_COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

/** góc nhìn khởi đầu khi chuyển từ góc chuẩn SGK sang xoay tự do */
export const DEFAULT_ORBIT = {yaw: 0.6, pitch: 0.4};

export interface GeometryParse {
  figure: DrawnFigure | null;
  /** đề có điều kiện/điểm phụ cụ thể hay chỉ là tên hình (để không giành mất câu "hình chóp S.ABCD" trần) */
  isProblem: boolean;
  notes: string[];
  ignored: string[];
}

// ------------------------------------------------------------------ chuẩn hóa chữ
const KEYWORDS = [
  'hình chóp', 'hình lập phương', 'hình hộp chữ nhật', 'hình hộp', 'hình vuông', 'hình chữ nhật', 'hình bình hành', 'hình thoi', 'hình thang vuông',
  'hình thang cân', 'hình thang', 'tứ diện', 'lăng trụ', 'tam giác', 'chóp đều', 'đôi một', 'vuông góc', 'song song', 'trung điểm', 'trọng tâm',
  'đường cao', 'chiều cao', 'giao tuyến', 'giao điểm', 'thiết diện', 'hình chiếu', 'mặt phẳng', 'đường thẳng', 'đường chéo', 'cạnh', 'đáy', 'vuông', 'cân',
  'đều', 'tâm', 'thuộc', 'giao', 'trùng', 'là', 'tại', 'cắt', 'bằng', 'góc', 'giữa', 'qua', 'kẻ', 'nối', 'đoạn', 'lên', 'trên', 'với', 'của', 'và', 'đứng',
  'tính', 'cho', 'gọi', 'chân', 'đường tròn', 'đường kính', 'ngoại tiếp', 'nội tiếp', 'trực tâm', 'trung tuyến', 'phân giác', 'lần lượt', 'sao cho', 'hình nón', 'hình trụ', 'hình cầu', 'khối nón', 'khối trụ', 'khối cầu', 'mặt cầu', 'bán kính', 'đường sinh',
];
KEYWORDS.push('đường trung bình', 'trung trực', 'ngoài'); // "trung trực" không có trong danh sách thì bị khôi phục dấu thành "trùng trực"
// đề GÕ KHÔNG DẤU (bộ gõ tiếng Việt tắt): các cụm hay gặp của đề hình THCS/THPT. Không đưa từ 2 chữ dễ trùng tên đoạn (ve, co → VE, CO): so khớp không phân biệt hoa thường
KEYWORDS.push(
  'tiếp tuyến', 'tiếp điểm', 'tiếp xúc', 'cát tuyến', 'dây cung', 'dây', 'cung lớn', 'cung nhỏ', 'cung', 'nửa đường tròn', 'điểm chính giữa', 'điểm', 'đối xứng', 'tia đối',
  'nằm ngoài', 'nằm trong', 'nằm giữa', 'nằm trên', 'khác', 'lấy', 'dựng', 'cố định', 'di động', 'không đi qua', 'đi qua', 'không', 'bên ngoài', 'cùng phía', 'tìm', 'cạnh bên', 'mặt bên', 'mặt đáy', 'cạnh đáy', 'lập phương', 'hộp chữ nhật', 'lăng trụ đứng', 'chóp tứ giác đều', 'chóp tam giác đều', 'lăng trụ tam giác đều', 'các', 'hai', 'nhọn', 'nửa', 'lớn', 'nhỏ',
  'tương ứng', 'theo thứ tự', 'trên tia đối', 'tia đối của tia', 'hình chiếu vuông góc', 'đường trung tuyến', 'đường phân giác', 'tia phân giác', 'đường trung trực', 'điểm thứ hai', 'tứ giác', 'đỉnh', 'chứng minh',
  'bất kì', 'bất kỳ', 'tùy ý', 'một', 'thứ hai', 'điểm thứ hai là', 'trùng với', 'ba góc nhọn', 'góc nhọn', 'góc vuông', 'góc tù', 'tam giác đều', 'hình chiếu của', 'giao điểm của', 'đường vuông góc', 'trên tia', 'trên cạnh', 'trên đoạn', 'đoạn thẳng',
);
const KW_RE = new RegExp(`(?<!\\p{L})(?:${KEYWORDS.map((k) => k.replace(/ /g, '\\s+')).join('|')})(?!\\p{L})`, 'giu');

const stripAccent = (w: string) => w.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
/** Từ khóa gõ không dấu ("tam giac vuong tai A") → có dấu. Dài trước để "tam giac" thắng "tam". */
const NO_ACCENT = new Map(KEYWORDS.map((k) => [stripAccent(k), k] as const).filter(([a, k]) => a !== k));
const NO_ACCENT_MULTI_RE = new RegExp(`(?<!\\p{L})(?:${[...NO_ACCENT.keys()].filter((k) => k.includes(' ')).sort((a, b) => b.length - a.length).map((k) => k.replace(/ /g, '\\s+')).join('|')})(?!\\p{L})`, 'giu');
const NO_ACCENT_RE = new RegExp(`(?<!\\p{L})(?:${[...NO_ACCENT.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/ /g, '\\s+')).join('|')})(?!\\p{L})`, 'giu');

/** Viết tắt hay gặp khi tóm tắt đề (gõ nhanh, chữ viết tay): tđ, pg, đcao, nt, ngt, đtnt, đtngt, đk, bk, tt, tg, hbh, hcn, hv, ht… */
export function expandAbbrev(t0: string): string {
  const W = (s: string) => new RegExp(`(?<![\\p{L}\\d])(?:${s})(?![\\p{L}])`, 'gu'); // chữ thường: chữ hoa (BK, TT, NT) là tên điểm
  // "đtr", "đg tròn", "nửa đtr tâm O" cũng là có đường tròn (trước: "kẻ các tt Ax, By với nửa đtr" thành trung tuyến)
  const hasCircle = /\(\s*[A-Za-z]'?\s*[;,)]|đường tròn|duong tron|đtr|dtr|đg\s?tròn|dg\s?tron|đ[.\/]\s?tròn|tiếp điểm|tiep diem|tâm\s+[A-Z](?![\p{L}])/iu.test(t0);
  let t = t0;
  // đường tròn, đối xứng, mặt phẳng, chứng minh; tên hình không gian viết hoa (LT, HLP, HHCN) và "h.thoi", "h.vuông"…
  t = t.replace(W('đtr|đ\\.\\s?tròn|đg\\s?tròn|đ\\/tròn|dtr|dg\\s?tron|duong\\s?tron'), 'đường tròn').replace(W('đx|dx'), 'đối xứng').replace(/(?<![\p{L}\d])mp(?=\s*\()/gu, 'mặt phẳng');
  t = t.replace(/(?<=^|[.;,\n]\s*)(?:cmr|CMR|c\/m|C\/m|C\/M|cm|CM)\s*[:：]\s*|(?<=^|[.;,\n]\s*)(?:cmr|CMR|c\/m|C\/m|C\/M)\s+/gu, 'chứng minh ');
  t = t.replace(/(?<![\p{L}])[Hh]\s*\.\s*(?=(?:thoi|vuông|thang|bình hành|chữ nhật|hộp|chóp|lập phương|trụ|nón|cầu)(?![\p{L}]))/gu, 'hình ').replace(/(?<![\p{L}])hthoi(?![\p{L}])/gu, 'hình thoi');
  t = t.replace(/(?<![\p{L}A-Z'])(?:HHCN|hhcn)(?=\s*(?:[A-Za-z]'?){4}\s*\.)/gu, 'hình hộp chữ nhật ').replace(/(?<![\p{L}A-Z'])(?:HLP|hlp)(?=\s*(?:[A-Za-z]'?){4}\s*\.)/gu, 'hình lập phương ').replace(/(?<![\p{L}A-Z'])(?:LT|lt)(?=\s*(?:đứng|đều|xiên|tam giác|tứ giác)?\s*(?:[A-Z]'?|[a-z]'?){3,4}\s*\.)/gu, 'lăng trụ ');
  // "AB vg CD", "AB ss CD" (viết tay nhanh)
  t = t.replace(/(?<=[A-Za-z'\d)]\s+)vg(?:\s*góc)?(?=\s+(?:với\s+)?[A-Za-z(])/gu, 'vuông góc').replace(/(?<=[A-Za-z'\d)]\s+)ss(?=\s+(?:với\s+)?[A-Za-z(])/gu, 'song song');
  t = t.replace(W('sđ|số đo'), 'số đo').replace(W('tx'), 'tiếp xúc').replace(W('đtnt|dtnt'), 'đường tròn nội tiếp').replace(W('đtngt|dtngt'), 'đường tròn ngoại tiếp');
  t = t.replace(W('tđ'), 'trung điểm').replace(W('pg'), 'phân giác').replace(W('đ\\.?\\s?cao|đg cao|dcao|dg cao'), 'đường cao').replace(W('đk'), 'đường kính').replace(W('bk'), 'bán kính');
  // viết tắt gõ KHÔNG DẤU: "td" (trung điểm), "dk" (đường kính) chỉ khi đứng sau dấu hai chấm / "là" / "kẻ" hoặc trước tên đoạn, để không nuốt tên đoạn TD, DK
  t = t.replace(/(?<=(?::|\blà|\bkẻ|\bvẽ|\bcó)\s*)td(?=\s+(?:(?:dây|day|đoạn|doan|cạnh|canh)\s+)?[A-Za-z]'?[A-Za-z]'?(?![\p{L}]))/gu, 'trung điểm').replace(/(?<=(?::|\blà|\bkẻ|\bvẽ|\bcó|đường tròn\s*(?:\([^()]*\)|tâm\s*[A-Za-z])?)\s*)dk(?=\s+[A-Za-z]'?[A-Za-z]'?(?![\p{L}]))/gu, 'đường kính');
  // "AB: dk" (vai trò sau dấu hai chấm, không có tên theo sau)
  if (hasCircle) t = t.replace(/(?<=:\s*)dk(?=\s*(?:$|[,.;]))/gu, 'đường kính');
  if (hasCircle) t = t.replace(/(?<=(?:^|[,.;:)\d]|\bco|\bcó|\bhai|\bke|\bkẻ|\bva|\bvà|\blà|\bla)\s*)dk(?=\s+[A-Za-z]'?[A-Za-z]'?(?![\p{L}]))/gu, 'đường kính');
  t = t.replace(W('ttuyến|ttuyen'), hasCircle ? 'tiếp tuyến' : 'trung tuyến').replace(W('tt'), hasCircle ? 'tiếp tuyến' : 'trung tuyến');
  // "nt (O)", "tứ giác ABCD nt", "ngt (O)"
  t = t.replace(/(?<![\p{L}])ngt(?=\s*(?:$|[,.;(△Δ∆]|đường tròn|tam giác|tứ giác|\\triangle|\\Delta))/gu, 'ngoại tiếp').replace(/(?<![\p{L}])nt(?=\s*(?:$|[,.;(△Δ∆]|đường tròn|tam giác|tứ giác|\\triangle|\\Delta))/gu, 'nội tiếp');
  // tên hình viết tắt (cả chữ thường): tg abc, hbh abcd, hcn, hv, ht, htc, htv
  const shapes: [string, string][] = [['htc', 'hình thang cân'], ['htv', 'hình thang vuông'], ['hbh', 'hình bình hành'], ['hcn', 'hình chữ nhật'], ['hv', 'hình vuông'], ['ht', 'hình thang']];
  for (const [ab, full] of shapes) {
    t = t.replace(new RegExp(`(?<![\\p{L}])${ab}\\s*(?=[A-Za-z]{4}(?![\\p{L}]))`, 'gu'), `${full} `);
    t = t.replace(new RegExp(`(?<=(?:đáy|là|:)\\s*)${ab}(?![\\p{L}])`, 'gu'), full); // "đáy là hv cạnh a"
  }
  t = t.replace(/(?<![\p{L}])tg\s*(?=(?:(?:đều|vuông cân|vuông|cân|nhọn|tù|vuong can|vuong|can|deu|nhon)\s+)?[A-Za-z]{3}(?![\p{L}]))/giu, 'tam giác ');
  // "kẻ 2 tiếp tuyến", "3 đường cao"
  t = t.replace(/(?<![\d.,])([23])\s+(?=tiếp tuyến|đường cao|đường trung tuyến|trung tuyến|đường phân giác|phân giác|đường chéo)/gu, (_m, d: string) => (d === '2' ? 'hai ' : 'ba '));
  return t;
}

/** Từ không dấu gõ được bằng chữ thường nhưng KHÔNG phải tên điểm (từ trong từ khóa, đơn vị, hàm). */
const NOT_POINT = new Set([
  ...KEYWORDS.flatMap((k) => k.split(' ')).filter((w) => /^[a-z]+$/.test(w)),
  ...'cho va voi la co ke ve ta em thi khi neu sao ba hai tia nhau cm mm dm km sin cos tan cot tg cotg log ln lim max min gt kl x y z'.split(' '),
  // từ tiếng Việt không mang dấu (hoặc gõ không dấu) có các chữ cái khác nhau: không phải tên điểm ghép
  ...'cung trong minh theo sau hay ra do to xa no nay kia sang tam cao trung song qua tren duoi giua lay noi dung goi tai cat bang canh day dinh mat duong thang tron kinh tuyen tiep truc phan giac doi xung chieu hinh chop lang tru hop lap phuong deu can vuong nhon tu dien tich diem doan cac nhung moi tinh tim biet rang chung bon nam bay chin muoi mot goc so khac ngoai nua tia'.split(' '),
]);
/** Từ hai chữ trong danh sách trên vẫn là TÊN ĐOẠN khi đứng ở chỗ của một đoạn: "bd cắt cm tại f", "tia đối của tia ba lấy điểm c". */
const SEG_BEFORE = /(?:cắt|giao|nối|đoạn|thẳng|tia|cạnh|dây|kính|cao|tuyến|giác|điểm|của|góc|song|với|và|trên|qua|[,;(])\s*$/u;
const SEG_AFTER = /^\s*(?:$|[,.;)=<>]|(?:cắt|giao|tại|ở|lấy|vuông|song|lần lượt)(?![\p{L}])|là\s+(?:đường|tiếp|trung|phân|dây|bán|cát)|và\s+[a-z]{2}(?![\p{L}]))/u;

/**
 * Đề gõ/viết toàn chữ thường ("tam giác abc, ab=ac, am là trung tuyến", "s.abcd", "nội tiếp (o)", "abc.a'b'c'") → tên điểm thành chữ hoa.
 * Chỉ chạy khi tên HÌNH trong đề viết thường; giữ chữ thường cho độ dài/biến ("cạnh a", "SA = a√2", "(O; r)", "2a").
 * Từ dài từ ba chữ trở lên chỉ là tên ghép khi MỌI chữ của nó là điểm đã gặp (tên hình, điểm đứng riêng, tên đoạn hai chữ) hoặc đứng ngay sau
 * chữ chỉ hình/góc/mặt phẳng — nên từ tiếng Việt không dấu ("cung", "trong", "minh") không bị đọc thành tên điểm.
 */
export function upperPointNames(t: string): string {
  const FIG = /(?<![\p{L}])(?:tam giác|tứ giác|ngũ giác|lục giác|tứ diện|lăng trụ|hình [\p{L} ]{2,16}?)\s+(?:(?:đều|vuông cân|vuông|cân|nhọn|tù|đứng)\s+)?([a-z]{3,8})(?![\p{L}'])/gu;
  const lowerFigure =
    new RegExp(FIG.source, 'u').test(t) ||
    /(?<![\p{L}])[a-z]\.[a-z]{3,4}(?![\p{L}])/u.test(t) ||
    // "abcd: hình bình hành" (tên hình viết sau dấu hai chấm)
    /(?<![\p{L}])[a-z]{3,8}\s*[:：]\s*(?:hình|tam giác|tứ giác)(?![\p{L}])/u.test(t) ||
    /(?<![\p{L}])[a-z]{3,4}\.(?:[a-z]'){3,4}/u.test(t) ||
    /\(\s*[a-z]\s*[;)]/.test(t) ||
    // đề toàn chữ thường bắt đầu bằng đường tròn: "nửa đường tròn tâm o đường kính ab"
    /(?<![\p{L}])(?:tâm|đường kính)\s+[a-z]{1,2}(?![\p{L}'])/u.test(t);
  if (!lowerFigure) return t;
  const TOKEN = /(?<![\p{L}'√\\])((?:[a-z]'?){1,8})(?![\p{L}])/gu;
  /** đứng liền sau chữ số ("2a", "3cm", "AM = 2ma'"): chỉ là tên đoạn khi có dấu phẩy trên hoặc là hai điểm đã biết */
  const afterDigit = (at: number) => /\d$/.test(t.slice(0, at));
  const lettersOf = (w: string) => w.match(/[a-z]'?/g) ?? [];
  const isLength = (w: string, at: number) => {
    const before = t.slice(Math.max(0, at - 14), at);
    const after = t.slice(at + w.length, at + w.length + 3);
    // giao điểm viết tắt "ac ∩ bd = i": vế phải là tên điểm
    if (/(?:giao|cắt)\s*(?:[a-zA-Z]{2}|\(\s*[a-zA-Z]'?\s*(?:[;,][^()]*)?\))\s*=\s*$/u.test(before)) return false;
    // giao của HAI MẶT PHẲNG là đường thẳng: "(sab) ∩ (scd) = d" giữ chữ thường (tên đường)
    if (/\(\s*[a-z']{3,5}\s*\)\s*giao\s*\(\s*[a-z']{3,5}\s*\)\s*=\s*$/u.test(t.slice(Math.max(0, at - 40), at))) return true;
    // vế phải của một phép giao trong cùng mệnh đề: "aa' ∩ bb' = g", "tt tại c ∩ tt tại a = d"
    if (/giao[^;,=]*=\s*$/u.test(t.slice(Math.max(0, at - 40), at))) return false;
    // độ dài/biến: "cạnh a", "cạnh đáy a", "= a", "bằng a", "(O; r)", "bán kính r", "a√2", "a²". Dấu ";" chỉ là độ dài trong "(o; r)":
    // ngoài ngoặc nó ngăn hai mệnh đề ("…; m: td bc", "…; g = am ∩ bn")
    const wide = t.slice(Math.max(0, at - 24), at);
    return /(?:=|bằng|cạnh|bên|kính|đáy|[+\-*/·<>])\s*$/u.test(before) || (/\(\s*[a-zA-Z]'?\s*[;,]\s*[^()]*$/u.test(wide) && /^\s*\)/.test(after)) || /^\s*[√²\d]/.test(after);
  };
  const stop2 = (w: string, at: number) => {
    if (!NOT_POINT.has(w)) return false;
    // giao tuyến hai mặt phẳng ghi bằng tên đoạn: "(sac) ∩ (sbd) = so"
    if (w.length === 2 && w[0] !== w[1] && /\(\s*[a-z']{3,5}\s*\)\s*giao\s*\(\s*[a-z']{3,5}\s*\)\s*=\s*$/u.test(t.slice(Math.max(0, at - 40), at))) return false;
    if (w.length !== 2 || w[0] === w[1]) return true;
    const before = t.slice(Math.max(0, at - 16), at);
    return /\d\s*$/.test(before) || !(SEG_BEFORE.test(before) && SEG_AFTER.test(t.slice(at + w.length, at + w.length + 24)));
  };
  // các chữ chắc chắn là tên điểm
  const known = new Set<string>();
  for (const f of t.matchAll(FIG)) lettersOf(f[1]).forEach((c) => known.add(c));
  for (const f of t.matchAll(/(?<![\p{L}])([a-z]{3,8})\s*[:：]\s*(?:hình|tam giác|tứ giác)(?![\p{L}])/gu)) lettersOf(f[1]).forEach((c) => known.add(c));
  for (const f of t.matchAll(/(?<![\p{L}])(?:góc|cung|cát tuyến|mặt phẳng|đáy)\s+([a-z]{2,5})(?![\p{L}'])|\(\s*([a-z]{3,5})\s*\)|(?<![\p{L}])([a-z])\.([a-z]{3,4})(?![\p{L}])/gu)) lettersOf(f[1] ?? f[2] ?? `${f[3]}${f[4]}`).forEach((c) => known.add(c));
  for (const k of t.matchAll(TOKEN)) {
    const [w, at] = [k[1], k.index ?? 0];
    const ls = lettersOf(w);
    if (afterDigit(at)) continue;
    if (w.includes("'")) ls.forEach((c) => known.add(c.replace("'", '')));
    else if (ls.length === 1 && !NOT_POINT.has(w) && !isLength(w, at)) known.add(w);
    else if (ls.length === 2 && ls[0] !== ls[1] && !stop2(w, at)) ls.forEach((c) => known.add(c));
  }
  const afterFigure = (at: number) => /(?:tam giác|tứ giác|ngũ giác|lục giác|tứ diện|lăng trụ|góc|cung|cát tuyến|mặt phẳng|đáy|hình [\p{L} ]{2,16}?|\(|\.)\s*$/u.test(t.slice(Math.max(0, at - 24), at));
  return t.replace(TOKEN, (m: string, w: string, at: number) => {
    const ls = lettersOf(w);
    if (afterDigit(at) && !(ls.length === 2 && ls[0] !== ls[1] && (w.includes("'") || (!NOT_POINT.has(w) && ls.every((c) => known.has(c)))))) return m;
    if (w.includes("'")) return /^(?:[a-z]'?)+$/.test(w) && new Set(ls).size === ls.length ? w.toUpperCase() : m;
    if (ls.length === 2 ? stop2(w, at) : NOT_POINT.has(w)) return m;
    if (ls.length > 1 && new Set(ls).size !== ls.length) return m; // tên điểm ghép không lặp chữ ("ab", "abcd")
    if (ls.length === 1 && isLength(w, at)) return m;
    if (ls.length >= 3 && !ls.every((c) => known.has(c)) && !afterFigure(at)) return m;
    return w.toUpperCase();
  });
}

export function normalizeProblem(raw: string, lineCtx: LineCtx = newLineCtx()): string {
  let t = raw || '';
  // LaTeX của bộ nhận dạng chữ viết tay: "\mathrm{tam\ giác}", "\triangle{ABC}", khoảng trắng "\ ", "\,", "\;", "\quad"
  t = t.replace(/\\(?:mathrm|textrm|mathit|textit|mbox|operatorname)\s*\{([^{}]*)\}/g, ' $1 ').replace(/\\(?:triangle|Delta)\s*\{\s*([^{}]*?)\s*\}/g, '\\triangle $1');
  t = t.replace(/\\(?:quad|qquad)(?![a-z])|(?<!\\)\\[ ,;:!](?!\\)/g, ' ');
  // "vuông góc vs BC", "song song vs BC": "vs" viết tắt của "với"
  t = t.replace(/(?<=(?:góc|goc|song|vg|ss|⊥|\/\/|∥)\s*)vs(?=\s+[A-Za-z])/giu, 'với');
  // tóm tắt thiếu chữ "tam giác": "ABC AH vuông góc BC", "ABC, đường cao AH" — tên ba chữ đứng đầu và có quan hệ trên cạnh của nó
  {
    const m0 = /^\s*([A-Z])([A-Z])([A-Z])(?=[\s,.;:]|$)/.exec(t);
    if (m0 && !/tam gi[aá]c|\btg\b|[△Δ∆]|\\triangle|\\Delta|t[uứ] gi[aá]c|h[iì]nh|đường tròn|duong tron|\(\s*[A-Z]/iu.test(t) &&
      /vuông góc|vuong goc|⊥|\\perp|song song|\/\/|∥|\\parallel|đường cao|duong cao|trung tuyến|trung tuyen|phân giác|phan giac|trung điểm|trung diem|đcao|ttuyến|tđ/iu.test(t))
      t = t.replace(/^\s*/, 'tam giác ');
  }
  // chỉ khôi phục dấu ở đoạn KHÔNG thuộc cụm từ khóa đã có dấu ("trung điểm" không được thành "trùng điểm")
  // "tu a ke hai tiep tuyen" = "từ A kẻ…" (không đưa "tu" vào danh sách chung: "tam giac abc tu" là tam giác tù)
  t = t.replace(/(?<![\p{L}])tu(?=\s+(?:diem\s+)?[A-Za-z]'?\s+(?:ke|ve|dung)(?![\p{L}]))/giu, 'từ');
  // "di qua": "qua" là từ khóa không dấu sẵn nên cắt đôi cụm, khôi phục trước
  // "dung" không dấu sau tên lăng trụ là "đứng" (ngoài ra là "dựng")
  t = t.replace(/(?<![\p{L}])(lang\s+tru|lăng trụ|lt|LT)\s+dung(?![\p{L}])/gu, (_m, a: string) => `${/^l[aă]ng/i.test(a) ? 'lăng trụ' : a} đứng`);
  // "day" không dấu: "đáy" của hình không gian, "dây" của đường tròn (cả hai bỏ dấu đều là "day")
  if (/(?<![\p{L}])(?:chop|chóp|lang\s+tru|lăng trụ|hinh\s+hop|hình hộp|lap\s+phuong|lập phương|tu\s+dien|tứ diện|lt|hhcn|hlp)(?![\p{L}])|(?<![\p{L}])[A-Za-z]\.[A-Za-z]{3,4}(?![\p{L}])|[A-Za-z]{3,4}\.[A-Za-z]'/iu.test(t))
    t = t.replace(/(?<![\p{L}])day(?![\p{L}])/giu, 'đáy');
  // cụm có đuôi là từ khóa không dấu sẵn ("hai", "giữa"…) bị cắt đôi khi khôi phục: khôi phục trước
  t = t.replace(/(?<![\p{L}])(diem\s+)?thu\s+hai(?![\p{L}])/giu, (_m, d: string | undefined) => (d ? 'điểm thứ hai' : 'thứ hai')).replace(/(?<![\p{L}])co\s+dinh(?![\p{L}])/giu, 'cố định');
  t = t.replace(/(?<![\p{L}])(?:o\s+)?ben\s+ngoai(?![\p{L}])/giu, (m) => (/^o\s/i.test(m) ? 'ở bên ngoài' : 'bên ngoài')).replace(/(?<![\p{L}])cung\s+phia(?![\p{L}])/giu, 'cùng phía');
  t = t.replace(/(?<![\p{L}])tu(?=\s+(?:mot\s+)?diem(?![\p{L}]))/giu, 'từ');
  t = t.replace(/(?<![\p{L}])(khong\s+)?di\s+qua(?![\p{L}])/giu, (_m, k: string | undefined) => (k ? 'không đi qua' : 'đi qua'));
  // "co" chữ THƯỜNG đứng trước một từ ("co duong kinh", "co ba goc nhon", "co truc tam") = "có"; "CO" hoa là tên đoạn
  t = t.replace(/(?<![\p{L}])(?<!(?:kinh|kính|tia|doan|đoạn|day|dây|canh|cạnh|thang|thẳng)\s+)co(?=\s+(?:[a-zđ]{3,}|[A-Za-z]\s*\())/gu, 'có');
  // "cat ab o e", "tai a o d": "ở" (o đứng giữa hai tên điểm sau "tại / cắt / tia")
  t = t.replace(/(?<=(?:tai|tại|cat|cắt|tia)\s+[A-Za-z]{1,2})\s+o\s+(?=(?:diem\s+)?[A-Za-z]'?(?![\p{L}]))/gu, ' ở ');
  t = t.replace(/(?<=(?:lần lượt|lan luot))\s+o\s+(?=[A-Za-z]'?(?![\p{L}]))/giu, ' ở ');
  // "AD, BE, CF cat nhau o H"
  t = t.replace(/(?<=(?:cat|cắt|giao)\s+nhau)\s+o\s+(?=(?:diem\s+|điểm\s+)?[A-Za-z]'?(?![\p{L}]))/giu, ' ở ');
  // "60 do" = 60°
  t = t.replace(/(\d)\s*do(?![\p{L}])/gu, '$1°');
  const restore = (x: string) => x.replace(NO_ACCENT_RE, (m) => NO_ACCENT.get(m.toLowerCase().replace(/\s+/g, ' ')) ?? m);
  // cụm NHIỀU chữ gõ không dấu ("giao tuyen", "diem thu hai") khôi phục trước: nếu không, từ khóa không dấu sẵn ("giao", "hai") cắt đôi cụm.
  // An toàn với cụm đã có dấu một phần ("trung điểm"): dạng không dấu chỉ khớp chữ không dấu
  // cụm nhiều chữ gõ / nhận dạng SAI DẤU ("trung điêm", "đường cáo", "tiêp tuyến"): bỏ dấu thì đúng một từ khóa nhiều chữ → từ khóa
  {
    t = t.normalize('NFC');
    const bare = stripAccent(t).toLowerCase();
    if (bare.length === t.length) {
      let out = '';
      let pos = 0;
      for (const k of bare.matchAll(NO_ACCENT_MULTI_RE)) {
        const kw = NO_ACCENT.get(k[0].replace(/\s+/g, ' '));
        const at = k.index ?? 0;
        const orig = t.slice(at, at + k[0].length);
        if (!kw || orig.toLowerCase().replace(/\s+/g, ' ') === kw || /^[\x00-\x7f]*$/.test(orig)) continue;
        out += t.slice(pos, at) + kw;
        pos = at + k[0].length;
      }
      t = out + t.slice(pos);
    }
  }
  t = t.replace(NO_ACCENT_MULTI_RE, (m) => NO_ACCENT.get(m.toLowerCase().replace(/\s+/g, ' ')) ?? m);
  let fixed = '';
  let last = 0;
  for (const k of t.matchAll(KW_RE)) {
    fixed += restore(t.slice(last, k.index)) + k[0];
    last = (k.index ?? 0) + k[0].length;
  }
  t = fixed + restore(t.slice(last));
  t = t.replace(/[’′`´]/g, "'");
  t = t.replace(/\\sqrt\s*\{([^}]*)\}/g, '√($1)').replace(/\\frac\s*\{([^}]*)\}\s*\{([^}]*)\}/g, '(($1)/($2))');
  // "ΔABC ⊥ cân tại A" = vuông cân; "▱ABCD" = hình bình hành
  t = t.replace(/(?:⊥|⟂|┴|\\perp|\\bot)\s*(?=cân(?![\p{L}]))/gu, ' vuông ').replace(/[▱⏥]\s*/g, ' hình bình hành ');
  t = t.replace(/⊥|⟂|┴|\\perp|\\bot/g, ' vuông góc ').replace(/∥|\\parallel|\/\//g, ' song song ').replace(/∩|\\cap/g, ' giao ');
  // "AD, BE ∩ tại I": ∩ đứng ngay trước "tại" là "cắt nhau tại"
  t = t.replace(/(?<![\p{L}])giao\s+(?=(?:tại|tai)(?![\p{L}]))/gu, 'cắt nhau ');
  t = t.replace(/(\d)\s*\^\s*\{?\s*(?:\\circ|°|0|o)\s*\}?/g, '$1°'); // 90^\circ, 90^0 (trước khi ^ bị coi là "góc")
  t = t.replace(/∉|\\notin/g, ' không thuộc ').replace(/≡|\\equiv/g, ' trùng ').replace(/∈|\\in(?![a-z])/g, ' thuộc ').replace(/∠|\\widehat|\\angle|\^/g, ' góc ');
  t = t.replace(/[△Δ∆]|\\triangle|\\Delta/g, ' tam giác ').replace(/[⇒⟹→⟶]/g, ';').replace(/\\circ|°/g, '°').replace(/(\d)\s*độ(?![\p{L}])/gu, '$1°');
  // đường thẳng tên chữ thường (d, d') và tia Ax: thay bằng điểm phụ trước khi tên điểm gõ thường thành chữ hoa
  t = expandAbbrev(t);
  // tia gõ chữ thường "ke cac tiep tuyen ax, by": khai báo sau "tiếp tuyến / tia" thì mọi chỗ "ax" sau đó là tia Ax (không phải đoạn AX)
  const rays = new Set<string>();
  for (const m of t.matchAll(/(?<=(?:tiếp tuyến|tia)(?:\s+(?:các|hai))?\s+(?:[A-Za-z][xy]'?\s*(?:,|và)\s*)*)([a-z][xy])(?![\p{L}'])/gu)) rays.add(m[1]);
  // "ax, by: tt", "(ax, by là tiếp tuyến)"
  for (const m of t.matchAll(/(?<![\p{L}'])((?:[a-z][xy]\s*(?:,|và)\s*)*[a-z][xy])\s*(?:[:：]|là)\s*(?:hai\s+|các\s+)?(?:tiếp tuyến|tia)/gu)) for (const r of m[1].match(/[a-z][xy]/g) ?? []) rays.add(r);
  for (const r of rays) t = t.replace(new RegExp(`(?<![\\p{L}'])${r}(?![\\p{L}'])`, 'gu'), r[0].toUpperCase() + r[1]);
  t = upperPointNames(namedLines(angleRays(t, lineCtx), lineCtx));
  t = t.replace(/góc\s*\{\s*((?:[A-Z]'?){1,3})\s*\}/g, 'góc $1 ');
  // "AB dài 6cm", "AB có độ dài 6 cm", "AB bằng 6cm" → "AB = 6cm" (độ dài bằng số)
  t = t.replace(/(?<![A-Za-z'])([A-Z]'?[A-Z]'?)\s+(?:dài|có độ dài|có độ dài là|bằng)\s+(?=\d)/gu, '$1 = ');
  // "M N P lần lượt là trung điểm…" (tên cách nhau bằng dấu cách)
  t = t.replace(/(?<![\p{L}A-Z'])([A-Z]'?(?:\s+[A-Z]'?)+)(?=\s+lần lượt\s+(?:là|thuộc))/gu, (m) => m.trim().split(/\s+/).join(', '));
  // gõ nhanh thiếu chữ "là": "M trung điểm BC", "M, N trung điểm AB, AC", "H hình chiếu của A trên BC", "G trọng tâm"
  t = t.replace(/(^|[,;.:\n]\s*|(?<![\p{L}])(?:[Gg]ọi|[Cc]ho|và)\s+)((?:[A-Z]'?\s*(?:,|và)\s*)*[A-Z]'?)\s+(lần lượt\s+)?(?=(?:trung điểm|trọng tâm|trực tâm|hình chiếu|giao điểm|chân đường|tâm đường tròn)(?![\p{L}]))/gu, (_m, pre: string, ns: string, ll: string | undefined) => `${pre}${ns} ${ll ?? ''}là `);
  // "tam giác đều ABC tâm O", "ΔABC đều, tâm O": tâm của tam giác đều là trọng tâm
  t = t.replace(/(tam giác\s+(?:đều\s+)?((?:[A-Z]'?){3})(?:\s+đều)?)\s*(?:,\s*|có\s+)?tâm\s+(?:là\s+)?([A-Z]'?)(?![\p{L}A-Z'])/gu, (m, head: string, tri: string, o: string) => (/đều/u.test(head) ? `${head}; ${o} là trọng tâm tam giác ${tri}` : m));
  // "O là tâm", "O là tâm của hình vuông ABCD" (không nói tâm gì): tâm hình bình hành / chữ nhật / thoi / vuông = giao hai đường chéo; tam giác đều = trọng tâm
  t = t.replace(/(^|[,;.\n]\s*|(?<![\p{L}])có\s+)([A-Z]'?)\s+là\s+tâm(?:\s+của)?(?:\s+(?:tam giác|hình (?:vuông|chữ nhật|bình hành|thoi)|tứ giác))?(?:\s+((?:[A-Z]'?){3,4}))?(?=\s*(?:$|[,;.\n]))/gu, (m, pre0: string, o: string, named: string | undefined, at: number, all: string) => {
    const pre = /có/u.test(pre0) ? '; ' : pre0;
    const figs = [...all.slice(0, at).matchAll(/(tam giác(?:\s+đều)?|hình (?:vuông|chữ nhật|bình hành|thoi))\s+((?:[A-Z]'?){3,4})(?![A-Za-z'])|(hình (?:vuông|chữ nhật|bình hành|thoi))/gu)];
    const last = figs.pop();
    const solid = /(?<![A-Za-z'])[A-Z]\.((?:[A-Z]'?){3,4})(?![A-Za-z'])/u.exec(all)?.[1];
    const name = named ?? last?.[2] ?? (last?.[3] ? solid : undefined);
    const ns = name?.match(/[A-Z]'?/g) ?? [];
    if (ns.length === 4 && (named || last)) return `${pre}${o} là giao điểm của ${ns[0]}${ns[2]} và ${ns[1]}${ns[3]}`;
    if (ns.length === 3 && new RegExp(`tam giác\\s+đều\\s+${name}|${name}\\s+đều`, 'u').test(all)) return `${pre}${o} là trọng tâm tam giác ${name}`;
    return m;
  });
  // "điểm chính giữa của nửa đường tròn" (đường kính AB): là điểm chính giữa cung AB
  {
    const dk = /nửa đường tròn[^.;]*?đường kính\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(t);
    if (dk) t = t.replace(/điểm chính giữa\s*(?:của\s*)?(?:nửa đường tròn|cung)(?:\s*\(\s*[A-Z]'?\s*\))?(?!\s*(?:nhỏ\s*|lớn\s*)?[A-Z])/gu, `điểm chính giữa cung ${dk[1]}${dk[2]}`);
  }
  // "(I) nội tiếp, tiếp xúc BC, CA, AB tại D, E, F" (không ghi nội tiếp hình nào): tam giác gần nhất, luật bên dưới điền tên
  t = t.replace(/(?:đường tròn\s*)?\(\s*([A-Z]'?)\s*\)\s*nội tiếp(?=\s*(?:[,;.\n]|tiếp xúc|$))/gu, 'đường tròn ($1) nội tiếp tam giác');
  // "Qua điểm M thuộc nửa đường tròn kẻ tiếp tuyến (thứ ba) cắt Ax, By…": tiếp tuyến TẠI M (chỉ khi M nằm trên đường tròn)
  t = t.replace(/(?<![\p{L}])[Qq]ua\s+(?:điểm\s+)?([A-Z]'?)(\s+(?:thuộc|nằm trên)\s+(?:nửa\s+)?(?:đường tròn|cung)[^,;.\n]*?)?\s*,?\s*(?:kẻ|vẽ|dựng)\s+(?:một\s+)?(?:đường\s+)?tiếp tuyến(?:\s+thứ\s+(?:ba|hai))?(?:\s+(?:với|của)\s+(?:nửa\s+)?(?:đường tròn\s*)?(?:\(\s*[A-Z]'?\s*\)|tâm\s+[A-Z]'?)?)?(?=\s*(?:cắt|,|;|\.|$))/gu, (m, p: string, on: string | undefined, _at: number, all: string) =>
    on || new RegExp(`(?<![A-Za-z'])${p}\\s*(?:thuộc|nằm trên|di động trên|chạy trên)\\s*(?:nửa\\s*)?(?:đường tròn|cung|\\()`, 'u').test(all) ? `${on ? `${p}${on}; ` : ''}tiếp tuyến tại ${p}` : m);
  // góc vuông viết bằng ký hiệu: "Â = 90°", "∠A = 90°", "góc BAC = 90°", "A = 90°" → "vuông tại A"
  t = t.replace(/[ÂĈÊĜĤÎĴÔŜÛŴŶẐ]|[A-Z]̂/g, (m) => ` góc ${m.normalize('NFD')[0]} `);
  // "góc A = góc D = 90°" (hai góc vuông viết dồn, hình thang vuông) → "vuông tại A và D"
  t = t.replace(/góc\s*\{?\s*([A-Z])\s*\}?\s*=\s*góc\s*\{?\s*([A-Z])\s*\}?\s*=\s*90\s*°/g, ' vuông tại $1 và $2 ');
  t = t.replace(/góc\s*\{?\s*([A-Z])([A-Z])([A-Z])\s*\}?\s*=\s*90\s*°/g, ' vuông tại $2 ');
  t = t.replace(/góc\s*\{?\s*([A-Z])\s*\}?\s*=\s*90\s*°/g, ' vuông tại $1 ');
  t = t.replace(/(?<![\p{L}A-Z'])([A-Z])\s*=\s*90\s*°/gu, ' vuông tại $1 ');
  t = t.replace(/(?<!\p{L})(?:GT|KL|Giả thiết|Kết luận|Tóm tắt|Đề bài)\s*[:：]/giu, ';');
  // "S . ABCD", "ABC . A'B'C'" là tên hình; "CF ⊥ AB. AD ∩ BE = H" là hai câu (dấu chấm + khoảng trắng giữa hai TÊN ĐOẠN): giữ ranh giới câu
  t = t.replace(/(?<![\p{L}'])((?:[A-Z]'?)+)\s*\.(\s*)((?:[A-Z]'?)+)(?![\p{L}])/gu, (w: string, a: string, sp: string, b: string) => {
    const [na, nb] = [a.replace(/'/g, '').length, b.replace(/'/g, '').length];
    const solid = (na === 1 && nb >= 3) || (na >= 3 && nb === na && /'/.test(b) && !/'/.test(a));
    return solid || !sp ? `${a}.${b}` : `${a}; ${b}`;
  });
  t = t.replace(KW_RE, (m) => m.toLowerCase().replace(/\s+/g, ' '));
  // "tam giác ABC có M, N là trung điểm…": danh sách chủ ngữ mở mệnh đề riêng (trước khi dấu phẩy được tách thành ranh giới mệnh đề)
  t = t.replace(/(?<![A-Za-z'])((?:[A-Z]'?){3,6})\s*,?\s*(?:có|co)\s+((?:[A-Z]'?\s*(?:,|và)\s*)+[A-Z]'?)\s*(?=(?:lần lượt\s+)?là\s)/gu, '$1; $2 ');
  t = expandSymbols(t);
  // tên điểm gõ chữ thường ("tam giác abc, ab vuông bc, ab = 3") → chữ hoa; chỉ ở chỗ chắc chắn là tên điểm
  t = t.replace(/(?<=(?:tam giác|tứ giác|hình (?:vuông|chữ nhật|bình hành|thoi|thang(?: cân| vuông)?|chóp(?: tam giác| tứ giác)?(?: đều)?|lăng trụ(?: đứng| đều)?(?: tam giác| tứ giác)?(?: đều)?|hộp chữ nhật|lập phương))\s)([a-z]{3,4})(?![\p{L}'])/gu, (m) => m.toUpperCase());
  t = t.replace(/(?<![\p{L}'])([a-z]{2})(\s*(?:vuông(?: góc)?|song song)\s*(?:với\s*)?)([a-z]{2})(?![\p{L}'])/gu, (_m, a: string, mid: string, b: string) => `${a.toUpperCase()}${mid}${b.toUpperCase()}`);
  t = t.replace(/(?<![\p{L}'])([a-z]{2})(?=\s*=\s*[\d√(])/gu, (m) => m.toUpperCase());
  // "hình bình hành ABCD có O là giao điểm…" → mệnh đề riêng "; O là giao điểm…"
  t = t.replace(/(?<![A-Za-z'])((?:[A-Z]'?){3,6})\s*,?\s*(?:có|co)\s+((?:[A-Z]'?\s*(?:,|và)\s*)*(?:[A-Z]'?){1,2})\s*(?=(?:lần lượt\s+)?là\s)/gu, '$1; $2 ');
  // "(I) nội tiếp tam giác tiếp xúc…" (không ghi tên): là tam giác gần nhất đã nêu
  t = t.replace(/(nội tiếp|ngoại tiếp)\s*(tam giác|tứ giác)(?!\s*(?:[A-Z]'?){3})/gu, (m, k: string, f: string, at: number) => {
    const named = [...t.slice(0, at).matchAll(new RegExp(`${f}\\s*((?:[A-Z]'?){${f === 'tam giác' ? 3 : 4}})(?![A-Za-z'])`, 'gu'))].pop();
    return named ? `${k} ${f} ${named[1]}` : m;
  });
  // "AH vuông BC" (thiếu chữ góc) = AH vuông góc BC
  t = t.replace(/(?<![\p{L}A-Z'])([A-Z]'?[A-Z]'?)\s+vuông\s+(?!góc|tại|ở|cân)(?:với\s+)?(?=[A-Z]'?[A-Z]'?(?![A-Za-z']))/gu, '$1 vuông góc ');
  // điểm trên cạnh nói nhiều kiểu → "M thuộc cạnh XY": "Trên cạnh AB lấy điểm M", "lấy điểm M trên cạnh AB", "Gọi M là điểm trên AB", "M nằm trên AB", "M nằm giữa A và B"
  t = t.replace(/(?<![\p{L}])[Tt]rên\s*(?:cạnh|đoạn(?: thẳng)?)?\s*([A-Z]'?[A-Z]'?)\s*(?:lấy|chọn|lấy ra)\s*(?:điểm\s*)?([A-Z]'?)(?![\p{L}'])/gu, '$2 thuộc cạnh $1');
  t = t.replace(/(?<![\p{L}A-Z'])([A-Z]'?)\s*là\s*(?:một\s*)?điểm\s*(?:nằm\s*)?(?:trên|thuộc)\s*(?:cạnh|đoạn(?: thẳng)?)?\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'])/gu, '$1 thuộc cạnh $2');
  t = t.replace(/(?<![\p{L}])(?:[Ll]ấy|[Cc]họn)\s*(?:điểm\s*)?([A-Z]'?)\s*(?:trên|thuộc)\s*(?:cạnh|đoạn(?: thẳng)?)?\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'])/gu, '$1 thuộc cạnh $2');
  t = t.replace(/(?<![\p{L}])(?:[Gg]ọi|[Cc]ho)\s*([A-Z]'?)\s*(?:là\s*)?(?:một\s*)?điểm\s*(?:nằm\s*)?(?:trên|thuộc)\s*(?:cạnh|đoạn(?: thẳng)?)?\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'])/gu, '$1 thuộc cạnh $2');
  // "…, điểm E trên cạnh AB sao cho…" (thiếu "lấy"): ở đầu mệnh đề
  t = t.replace(/(^|[,;.\n:]\s*)[Đđ]iểm\s*([A-Z]'?)\s*(?:nằm\s*)?(?:trên|thuộc)\s*(cạnh|đoạn(?: thẳng)?|tia)\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'])/gu, (_m, pre: string, x: string, k: string, xy: string) => `${pre}${x} thuộc ${k === 'tia' ? 'tia' : 'cạnh'} ${xy}`);
  // điểm trên một TIA tên chữ thường (Ox → OW, xem angleRays): luôn là "thuộc tia" (có thể xa hơn đầu tia vẽ sẵn)
  const rayW = [...(lineCtx.rays ?? [])];
  if (rayW.length) t = t.replace(new RegExp(`thuộc\\s*(?:cạnh\\s*|đoạn(?: thẳng)?\\s*|tia\\s*)?(${rayW.join('|')})(?![A-Za-z'])`, 'gu'), 'thuộc tia $1');
  t = t.replace(/(?<![\p{L}A-Z'])([A-Z]'?)\s*nằm\s*trên\s*(?:cạnh|đoạn(?: thẳng)?)?\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'])/gu, '$1 thuộc cạnh $2');
  t = t.replace(/(?<![\p{L}A-Z'])([A-Z]'?)\s*nằm\s*giữa\s*([A-Z]'?)\s*(?:và|,)\s*([A-Z]'?)(?![A-Za-z'])/gu, '$1 thuộc cạnh $2$3');
  // viết tắt: tg ABC, HV ABCD, HCN ABCD, HBH ABCD
  t = t.replace(/(?<![\p{L}])(?:tg|TG)\s*(?=[A-Z]{3}(?![A-Z]))/gu, 'tam giác ');
  t = t.replace(/(?<![\p{L}])HV\s*(?=[A-Z]{4})/gu, 'hình vuông ').replace(/(?<![\p{L}])HCN\s*(?=[A-Z]{4})/gu, 'hình chữ nhật ').replace(/(?<![\p{L}])HBH\s*(?=[A-Z]{4})/gu, 'hình bình hành ');
  // "tứ giác ABCD là hình chữ nhật" / "ABCD là hình thoi" → "hình chữ nhật ABCD" (không đụng "đáy ABCD là hình vuông")
  t = t.replace(/(?:tứ giác\s*)?(?<![\p{L}A-Z'])(?<!đáy\s*)([A-Z]{4})\s*(?:là|:)\s*(hình\s+(?:vuông|chữ nhật|bình hành|thoi|thang\s+vuông|thang\s+cân|thang))(?![\p{L}])/gu, '$2 $1');
  // thiếu chữ "tam giác": "ABC vuông tại A", "AB ⊥ AC"
  if (!/tam giác|tứ giác|hình|chóp|lăng trụ|tứ diện|đường tròn|[A-Z]\.[A-Z]/.test(t)) {
    t = t.replace(/(^|[;,\n]\s*)([A-Z]{3})(?=\s+(?:vuông|cân|đều|có)(?![\p{L}]))/u, '$1tam giác $2');
    t = t.replace(/^\s*([A-Z]{3})(?=\s*[,;])/, 'tam giác $1');
    t = t.replace(/^\s*([A-Z])([A-Z])\s+vuông góc\s+(?:với\s+)?\1([A-Z])\s*$/, 'tam giác $2$1$3 vuông tại $1');
  }
  return equalSidesToShape(t).replace(/[ \t]+/g, ' ');
}

/**
 * Tóm tắt bằng đẳng thức → lời: "tam giác ABC, AB = AC" → "tam giác ABC cân tại A" (đã "vuông tại A" thì "vuông cân tại A");
 * "AB = AC = BC" → đều; "M thuộc BC, MB = MC" → "M là trung điểm BC".
 */
export function equalSidesToShape(t0: string): string {
  let t = t0;
  // chỉ đẳng thức của GIẢ THIẾT: "Chứng minh AB = AC" là điều phải chứng minh, không được vẽ thành tam giác cân
  const gtText = t.split(/chứng minh|cmr|c\/m/iu)[0];
  const eqs = [...gtText.matchAll(/(?<![A-Z'])([A-Z]{2})\s*=\s*([A-Z]{2})(?:\s*=\s*([A-Z]{2}))?(?![A-Z'(\d])/g)].map((m) => m.slice(1).filter(Boolean).map((s) => s.split('').sort().join('')));
  const tri = /tam giác\s*((?:[\p{Ll}]+\s+)*?)([A-Z])([A-Z])([A-Z])(?![A-Z'.])/u.exec(t);
  if (tri) {
    const vs = tri.slice(2, 5);
    const end = tri.index + tri[0].length;
    for (const sides of eqs) {
      const ok = new Set(sides).size === sides.length && sides.every((s) => [...s].every((c) => vs.includes(c)));
      if (!ok) continue;
      if (sides.length === 3 && !/đều/.test(t)) {
        t = `${t.slice(0, end)} đều${t.slice(end)}`;
        break;
      }
      const P = [...sides[0]].find((c) => sides[1].includes(c));
      if (!P || /cân|đều/.test(t)) continue;
      const right = new RegExp(`vuông\\s*(?:tại|ở)\\s*${P}(?![A-Z'])`).exec(t);
      t = right ? `${t.slice(0, right.index)}vuông cân tại ${P}${t.slice(right.index + right[0].length)}` : `${t.slice(0, end)} cân tại ${P}${t.slice(end)}`;
      break;
    }
  }
  // "AD là (đường) phân giác" → "phân giác AD" (đường cao/trung tuyến viết kiểu này đã hiểu)
  // (không đụng câu cần chứng minh: "Chứng minh IK là phân giác của góc EIQ")
  t = t.replace(/(?<![A-Z'])([A-Z]{2})\s*là\s*(?:đường\s*|tia\s*)?phân giác(?:\s*(?:trong\s*)?(?:của\s*)?(?:góc\s*)?[A-Z]{1,3})?(?![\p{L}A-Z])/gu, (w: string, xy: string, at: number) =>
    /chứng minh|cm\b/i.test(t.slice(0, at).split(/[.;\n]/).pop() ?? '') ? w : `phân giác ${xy}`,
  );
  // "AB là đường kính": tam giác nội tiếp → vuông tại đỉnh còn lại; chỉ có đường tròn "(O; R)" → "(O) đường kính AB"
  const dia = /(?<![A-Z'])([A-Z])([A-Z])\s*là\s*(?:một\s*)?đường kính(?:\s*của\s*(?:đường tròn\s*)?\(\s*[A-Z]\s*(?:;[^)]*)?\))?/u.exec(t);
  if (dia) {
    const third = tri ? tri.slice(2, 5).find((v) => v !== dia[1] && v !== dia[2]) : undefined;
    if (tri && third && tri.slice(2, 5).includes(dia[1]) && tri.slice(2, 5).includes(dia[2]) && /nội tiếp/.test(t) && !/vuông/.test(t)) {
      const end = tri.index + tri[0].length;
      t = `${t.slice(0, end)} vuông tại ${third}${t.slice(end)}`;
    } else if (!tri) {
      const circ = /(?:đường tròn\s*)?\(\s*([A-Z])\s*(?:;[^)]*)?\)/u.exec(t);
      // hai đầu đã được nhắc trước đó ("AB, AC: tt … BD: đk" — B là tiếp điểm) thì đường kính là đường dựng thêm, không phải của hình gốc
      const used = circ ? new RegExp(`(?<![\\p{L}'])(?:[A-Z]'?)*[${dia[1]}${dia[2]}](?:[A-Z]'?)*(?![\\p{L}])`, 'u').test(t.slice(circ.index + circ[0].length, dia.index)) : true;
      if (circ && circ.index < dia.index && !used) t = `${t.slice(0, circ.index)}đường tròn (${circ[1]}) đường kính ${dia[1]}${dia[2]}${t.slice(circ.index + circ[0].length, dia.index)}${t.slice(dia.index + dia[0].length)}`;
    }
  }
  // "M thuộc (cạnh) BC" + "MB = MC" (viết kiểu nào cũng được) → trung điểm
  t = t.replace(/(?<![A-Z'])([A-Z])\s*thuộc\s*(?:cạnh\s*|đoạn(?: thẳng)?\s*)?([A-Z])([A-Z])(?![A-Z'])/g, (w: string, p: string, x: string, y: string) =>
    eqs.some((e) => e.length === 2 && e.includes([p, x].sort().join('')) && e.includes([p, y].sort().join(''))) ? `${p} là trung điểm ${x}${y}` : w,
  );
  return t;
}

// ------------------------------------------------------------------ biểu thức độ dài (a = 1)
export function evalLength(src: string): number | null {
  const s = src
    .replace(/\\sqrt\s*\{([^}]*)\}/g, 'sqrt($1)')
    .replace(/\s+/g, '')
    .replace(/√/g, 'sqrt')
    .replace(/[{}]/g, '')
    .replace(/,/g, '.')
    .replace(/sqrt(\d+(?:\.\d+)?)/g, 'sqrt($1)');
  let i = 0;
  const peek = () => s[i];
  const num = (): number | null => {
    const m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const factor = (): number | null => {
    if (peek() === '-') {
      i++;
      const f = factor();
      return f === null ? null : -f;
    }
    if (peek() === '(') {
      i++;
      const e = expr();
      if (peek() !== ')') return null;
      i++;
      return e;
    }
    if (s.startsWith('sqrt', i)) {
      i += 4;
      if (peek() !== '(') return null;
      i++;
      const e = expr();
      if (e === null || peek() !== ')' || e < 0) return null;
      i++;
      return Math.sqrt(e);
    }
    if (peek() === 'a') {
      i++;
      return 1;
    }
    return num();
  };
  const startsFactor = () => /[\d(a]/.test(peek() ?? '') || s.startsWith('sqrt', i);
  const term = (): number | null => {
    let v = factor();
    while (v !== null && i < s.length) {
      if (peek() === '*') {
        i++;
        const f = factor();
        v = f === null ? null : v * f;
      } else if (peek() === '/') {
        i++;
        const f = factor();
        v = f === null || f === 0 ? null : v / f;
      } else if (startsFactor()) {
        const f = factor(); // nhân ngầm: 2a, a√2
        v = f === null ? null : v * f;
      } else break;
    }
    return v;
  };
  function expr(): number | null {
    let v = term();
    while (v !== null && (peek() === '+' || peek() === '-')) {
      const op = s[i++];
      const t = term();
      v = t === null ? null : op === '+' ? v + t : v - t;
    }
    return v;
  }
  const r = expr();
  return r !== null && i === s.length && Number.isFinite(r) && r > 0 ? r : null;
}

// ------------------------------------------------------------------ tên điểm/đoạn
const PT = "[A-Z]'?";
const SEG = new RegExp(`^(${PT})(${PT})$`);
const segOf = (name: string): [string, string] | null => {
  const m = SEG.exec(name);
  return m ? [m[1], m[2]] : null;
};
const pointsIn = (s: string): string[] => s.match(/[A-Z]'?/g) ?? [];
const key2 = (a: string, b: string) => (a < b ? `${a}${b}` : `${b}${a}`);

// ------------------------------------------------------------------ hình đáy (hệ tọa độ phẳng, y hướng lên)
/** "tam giác tù ABC", "ΔABC tù tại B", "tam giác ABC có góc A tù", "góc B tù" → đỉnh có góc tù (mặc định đỉnh đầu); null nếu đề không nói tù */
function obtuseAt(text: string, tri: string): string | null {
  const ns: string[] = tri.match(/[A-Z]'?/g) ?? [];
  const v = new RegExp(`(?:góc\\s*(${PT})\\s*tù|tù\\s*(?:tại|ở)\\s*(${PT}))`).exec(text);
  if (v && ns.includes(v[1] ?? v[2])) return v[1] ?? v[2];
  if (new RegExp(`tam giác\\s*tù|tam giác\\s*${tri.replace(/'/g, "'")}\\s*(?:là tam giác\\s*)?(?:tù|tu)(?![\\p{L}])`, 'u').test(text)) return ns[0] ?? null;
  return null;
}
type BaseKind = 'tri' | 'tri_obtuse' | 'tri_right' | 'tri_iso' | 'tri_eq' | 'square' | 'rect' | 'para' | 'rhombus' | 'trap' | 'trap_right' | 'trap_iso';
interface BaseDesc {
  kind: BaseKind;
  at?: string;
  /** lời đề (hình thang vuông: đọc "vuông tại A và B") */
  text?: string;
  /** tam giác vuông cân: hai cạnh góc vuông bằng nhau */
  iso?: boolean;
}
type P2 = [number, number];

/** Tên tam giác nói đúng loại đã dựng (trước đây luôn là "Tam giác ABC", kể cả tam giác vuông / cân / đều vẽ tay hay gõ đề). */
function triangleTitle(nm: string, desc: BaseDesc): string {
  const at = desc.at && nm.includes(desc.at) ? desc.at : nm[0];
  if (desc.kind === 'tri_eq') return `Tam giác đều ${nm}`;
  if (desc.kind === 'tri_right') return `Tam giác ${nm} vuông${desc.iso ? ' cân' : ''} tại ${at}`;
  if (desc.kind === 'tri_iso') return `Tam giác ${nm} cân tại ${at}`;
  return `Tam giác ${nm}`;
}

function describeBase(text: string, names: string[]): BaseDesc {
  const n = names.length;
  const nm = names.join('');
  const near = new RegExp(`(?:đáy\\s*(?:${nm})?|${nm}|tam giác\\s*${nm})\\s*(?:là|:)?\\s*(?:một\\s*)?(?:hình\\s*)?(vuông cân|vuông|chữ nhật|bình hành|thoi|thang vuông|thang cân|thang|tam giác đều|đều|cân)(?:\\s*tại\\s*(${PT}))?`).exec(text);
  // tên hình đứng TRƯỚC tên đỉnh ("S.ABCD; hình thoi ABCD", "hình thang vuông ABCD tại A và B")
  const pre = n === 4 ? new RegExp(`hình\\s*(vuông|chữ nhật|bình hành|thoi|thang vuông|thang cân|thang)\\s*${nm}(?![A-Za-z'])`).exec(text) : null;
  const word = near?.[1] ?? pre?.[1] ?? '';
  const at = near?.[2];
  if (n === 4) {
    if (word.startsWith('vuông')) return {kind: 'square'};
    if (word === 'chữ nhật') return {kind: 'rect'};
    if (word === 'bình hành') return {kind: 'para'};
    if (word === 'thoi') return {kind: 'rhombus'};
    if (word === 'thang vuông') return {kind: 'trap_right', text};
    if (word === 'thang cân') return {kind: 'trap_iso', text};
    if (word === 'thang') return {kind: 'trap', text};
    return {kind: /hình vuông/.test(text) ? 'square' : /hình chữ nhật/.test(text) ? 'rect' : 'para'};
  }
  if (word === 'tam giác đều' || word === 'đều') return {kind: 'tri_eq'};
  // "vuông cân tại A", "vuông ở A", "vuông cân ABC tại C"
  const r = new RegExp(`vuông\\s*(cân\\s*)?(?:${nm}\\s*)?(?:tại|ở)\\s*(${PT})`).exec(text);
  const iso = word === 'vuông cân' || !!r?.[1];
  // "AB vuông BC" / "AB vuông góc BC" (không ghi "tại"): vuông tại đỉnh chung của hai cạnh
  const pp = new RegExp(`(${PT})(${PT})\\s*vuông(?:\\s*góc)?\\s*(?:với\\s*)?(${PT})(${PT})(?![A-Za-z'])`).exec(text);
  const common = pp ? [pp[1], pp[2]].filter((x) => x === pp[3] || x === pp[4]) : [];
  const rightAt = !r && pp && common.length === 1 && [pp[1], pp[2], pp[3], pp[4]].every((x) => names.includes(x)) ? common[0] : undefined;
  if (word.startsWith('vuông') || r || rightAt) return {kind: 'tri_right', at: at ?? r?.[2] ?? rightAt ?? names[0], iso};
  if (word === 'cân') return {kind: 'tri_iso', at: at ?? names[0]};
  const c = new RegExp(`cân\\s*tại\\s*(${PT})`).exec(text);
  if (c) return {kind: 'tri_iso', at: c[1]};
  if (/tam giác[^;,]*đều|đều/.test(text) && !/chóp đều|lăng trụ đều/.test(text)) return {kind: 'tri_eq'};
  return {kind: 'tri'};
}

/**
 * Tam giác có số đo GÓC trong đề ("góc B = 60°, góc C = 45°", "vuông tại A, góc B = 30°", "cân tại A, góc A = 120°", "góc A = 60°, AB = 4, AC = 6"):
 * dựng đúng các góc đó, cạnh theo độ dài đã cho (hoặc mặc định). null khi đề không cho góc nào của tam giác.
 */
function triangleByAngles(text: string, names: string[], desc: BaseDesc, L: (a: string, b: string) => number | undefined): Record<string, P2> | null {
  const ang: Record<string, number> = {};
  const num = '(\\d+(?:[.,]\\d+)?)\\s*°';
  for (const m of text.matchAll(new RegExp(`góc\\s*(${PT})\\s*(?:=|bằng)\\s*${num}`, 'g'))) if (names.includes(m[1])) ang[m[1]] = parseFloat(m[2].replace(',', '.'));
  for (const m of text.matchAll(new RegExp(`góc\\s*(${PT})(${PT})(${PT})\\s*(?:=|bằng)\\s*${num}`, 'g')))
    if ([m[1], m[2], m[3]].every((n) => names.includes(n)) && new Set([m[1], m[2], m[3]]).size === 3) ang[m[2]] = parseFloat(m[4].replace(',', '.'));
  if (Object.keys(ang).length === 0) return null;
  if (desc.kind === 'tri_right') ang[desc.at ?? names[0]] = 90;
  if (desc.kind === 'tri_eq') return null;
  if (desc.kind === 'tri_iso' || (desc.kind === 'tri_right' && desc.iso)) {
    const apex = desc.at ?? names[0];
    const [b1, b2] = names.filter((n) => n !== apex);
    if (ang[apex] !== undefined) ang[b1] = ang[b2] = (180 - ang[apex]) / 2;
    else if (ang[b1] !== undefined || ang[b2] !== undefined) {
      ang[b1] = ang[b2] = ang[b1] ?? ang[b2];
      ang[apex] = 180 - 2 * ang[b1];
    }
  }
  const known = names.filter((n) => ang[n] !== undefined);
  if (known.length === 2) ang[names.find((n) => ang[n] === undefined)!] = 180 - ang[known[0]] - ang[known[1]];
  if (names.some((n) => ang[n] !== undefined && !(ang[n] > 0 && ang[n] < 180)) || (known.length >= 2 && names.some((n) => !(ang[n] > 0)))) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const [A, B, C] = names;
  // đặt đỉnh V ở gốc, cạnh Vv1 trên trục hoành, v2 theo góc tại V
  const place = (V: string, a: number, l1: number, l2: number): Record<string, P2> => {
    const i = names.indexOf(V);
    const [v1, v2] = [names[(i + 1) % 3], names[(i + 2) % 3]];
    return {[V]: [0, 0], [v1]: [l1, 0], [v2]: [l2 * Math.cos(rad(a)), l2 * Math.sin(rad(a))]};
  };
  if (names.every((n) => ang[n] !== undefined)) {
    // đủ ba góc: tỉ lệ theo định lí sin, lấy một cạnh đã biết làm thước (không có thì cạnh lớn nhất = 2,4)
    const opp = (n: string) => names.filter((x) => x !== n);
    const sideOf = (n: string) => L(opp(n)[0], opp(n)[1]);
    const ref = names.find((n) => sideOf(n) !== undefined);
    const k = ref ? sideOf(ref)! / Math.sin(rad(ang[ref])) : 2.4 / Math.max(...names.map((n) => Math.sin(rad(ang[n]))));
    // cạnh AB = k·sin C, AC = k·sin B, góc tại A
    return place(A, ang[A], k * Math.sin(rad(ang[C])), k * Math.sin(rad(ang[B])));
  }
  // một góc: hai cạnh kề lấy theo đề (thiếu thì mặc định)
  const V = known[0];
  const i = names.indexOf(V);
  const [v1, v2] = [names[(i + 1) % 3], names[(i + 2) % 3]];
  const l1 = L(V, v1) ?? 2;
  const l2 = L(V, v2) ?? (L(V, v1) !== undefined ? l1 * 0.8 : 1.6);
  return place(V, ang[V], l1, l2);
}

/** Tam giác thường có so sánh cạnh trong đề ("(AB < AC)", "AB > BC"): chọn hình mặc định đúng thứ tự đó (vẫn nhọn). null nếu đề không so sánh. */
function triangleByOrder(text: string, names: string[]): Record<string, P2> | null {
  const sides = new Set([0, 1, 2].map((i) => [names[i], names[(i + 1) % 3]].sort().join('')));
  const rel: [string, string][] = []; // [nhỏ, lớn]
  for (const m of text.matchAll(/(?<![A-Z'])([A-Z]{2})\s*([<>])\s*(?=([A-Z]{2})(?![A-Z']))/g)) {
    const [a, b] = [m[1], m[3]].map((s) => s.split('').sort().join(''));
    if (sides.has(a) && sides.has(b) && a !== b) rel.push(m[2] === '<' ? [a, b] : [b, a]);
  }
  if (!rel.length) return null;
  const [A, B, C] = names;
  for (const [cx, cy] of [[0.7, 1.4], [0.6, 2.1], [1.35, 1.7], [0.45, 1.6], [1.5, 2.3], [0.9, 2.5], [1.2, 1.1]]) {
    const pts: Record<string, P2> = {[A]: [0, 0], [B]: [2, 0], [C]: [cx, cy]};
    const len = (s: string) => Math.hypot(pts[s[0]][0] - pts[s[1]][0], pts[s[0]][1] - pts[s[1]][1]);
    if (rel.every(([lo, hi]) => len(lo) < len(hi) - 0.05)) return pts;
  }
  return null;
}

/** Tọa độ phẳng của đa giác đáy theo loại, kích thước lấy từ L (độ dài các cạnh đã biết). */
/**
 * Hình thang ABCD: thứ tự đỉnh [p0, p1, p2, p3] để đặt đáy LỚN p0p1 nằm dưới, đáy nhỏ p2p3 ở trên (p1p2, p3p0 là cạnh bên).
 * Đọc cặp đáy ("AB // CD" hay "AD // BC", "hai đáy AD, BC", vuông tại A và B → đáy AD, BC), đáy nào lớn ("AB < CD", "đáy nhỏ AB",
 * độ dài đã cho), hình thang vuông: hai góc vuông ở p0, p3. Mặc định [A, B, C, D] (đáy lớn AB) như trước.
 */
function trapezoidOrder(desc: BaseDesc, V: string[], L: (a: string, b: string) => number | undefined): string[] {
  const t = desc.text ?? '';
  const sideOf = (x: string, y: string) => [0, 1, 2, 3].find((i) => [V[i], V[(i + 1) % 4]].sort().join() === [x, y].sort().join()) ?? -1;
  const S2 = `(?<![A-Za-z'])(${PT})(${PT})(?![A-Za-z'])`;
  // cặp đáy: 0 = AB & CD, 1 = BC & DA
  let pair: number | undefined;
  for (const m of t.matchAll(new RegExp(`${S2}\\s*(?:song song|//|∥)\\s*(?:với\\s*)?${S2}`, 'g'))) {
    const i = sideOf(m[1], m[2]);
    const j = sideOf(m[3], m[4]);
    if (i >= 0 && j >= 0 && (i - j + 4) % 4 === 2) {
      pair = i % 2;
      break;
    }
  }
  // góc vuông (hình thang vuông): "vuông tại A và D", "góc A = 90°"
  const ra = new Set<string>();
  if (desc.kind === 'trap_right') {
    for (const m of t.matchAll(new RegExp(`vuông\\s*(?:${V.join('')}\\s*)?(?:tại|ở)\\s*(${PT})(?:\\s*(?:và|,)\\s*(${PT}))?`, 'g'))) [m[1], m[2]].forEach((x) => x && V.includes(x) && ra.add(x));
    for (const m of t.matchAll(new RegExp(`góc\\s*(${PT})\\s*=\\s*90`, 'g'))) if (V.includes(m[1])) ra.add(m[1]);
    const r2 = [...ra];
    // hai góc vuông là hai đầu một cạnh → cạnh đó là cạnh bên, hai đáy là hai cạnh kề nó
    if (pair === undefined && r2.length === 2 && sideOf(r2[0], r2[1]) >= 0) pair = (sideOf(r2[0], r2[1]) + 1) % 2;
  }
  if (pair === undefined) {
    const d = new RegExp(`đáy\\s*(?:lớn\\s*|nhỏ\\s*|bé\\s*)?(?:là\\s*)?${S2}`).exec(t);
    const i = d ? sideOf(d[1], d[2]) : -1;
    pair = i >= 0 ? i % 2 : 0;
  }
  const bases = pair === 0 ? [0, 2] : [1, 3];
  const len = (i: number) => L(V[i], V[(i + 1) % 4]);
  // đáy lớn: độ dài cả hai đáy > "AB < CD" > "đáy lớn/nhỏ AB" > mặc định (AB; với AD // BC: AD)
  let big = pair === 0 ? 0 : 3;
  const l0 = len(bases[0]);
  const l1 = len(bases[1]);
  const cmp = new RegExp(`${S2}\\s*([<>])\\s*${S2}`).exec(t);
  const ci = cmp ? sideOf(cmp[1], cmp[2]) : -1;
  const cj = cmp ? sideOf(cmp[4], cmp[5]) : -1;
  const dl = new RegExp(`đáy\\s*(lớn|nhỏ|bé)\\s*(?:là\\s*)?${S2}`).exec(t);
  const di = dl ? sideOf(dl[2], dl[3]) : -1;
  if (l0 !== undefined && l1 !== undefined && l0 !== l1) big = l0 > l1 ? bases[0] : bases[1];
  else if (cmp && bases.includes(ci) && bases.includes(cj) && ci !== cj) big = cmp[3] === '<' ? cj : ci;
  else if (dl && bases.includes(di)) big = dl[1] === 'lớn' ? di : bases.find((b) => b !== di)!;
  const at = (k: number) => V[(big + k) % 4];
  const v1 = [at(0), at(1), at(2), at(3)];
  const v2 = [at(1), at(0), at(3), at(2)];
  const fits = (v: string[]) => (ra.size ? [...ra].every((x) => x === v[0] || x === v[3]) : v[0] === V[0] || v[3] === V[0]);
  return fits(v1) || !fits(v2) ? v1 : v2;
}

function baseCoords(desc: BaseDesc, names: string[], L: (a: string, b: string) => number | undefined, side?: number, angleDeg?: number): Record<string, P2> {
  const out: Record<string, P2> = {};
  const [A, B, C, D] = names;
  if (['rect', 'para'].includes(desc.kind)) {
    // hai cạnh đối bằng nhau: đề cho BC, CD thay cho AD, AB
    const given = L;
    L = (a, b) => given(a, b) ?? (key2(a, b) === key2(A, B) ? given(C, D) : key2(a, b) === key2(A, D) ? given(B, C) : undefined);
  }
  if (names.length === 3) {
    if (desc.kind === 'tri_eq') {
      const s = side ?? L(A, B) ?? L(B, C) ?? L(A, C) ?? 1.6;
      out[A] = [0, 0];
      out[B] = [s, 0];
      out[C] = [s / 2, (s * Math.sqrt(3)) / 2];
      return out;
    }
    if (desc.kind === 'tri_right') {
      const r = desc.at && names.includes(desc.at) ? desc.at : A;
      const i = names.indexOf(r);
      const v1 = names[(i + 1) % 3];
      const v2 = names[(i + 2) % 3];
      let l1 = L(r, v1);
      let l2 = L(r, v2);
      const hyp = L(v1, v2);
      if (hyp !== undefined) {
        if (l1 !== undefined && l2 === undefined && hyp > l1) l2 = Math.sqrt(hyp * hyp - l1 * l1);
        if (l2 !== undefined && l1 === undefined && hyp > l2) l1 = Math.sqrt(hyp * hyp - l2 * l2);
      }
      if (side !== undefined) l1 = l2 = side;
      if (hyp !== undefined && l1 === undefined && l2 === undefined && !desc.iso) [l1, l2] = [hyp * 0.8, hyp * 0.6];
      if (desc.iso) l1 = l2 = l1 ?? l2 ?? (hyp !== undefined ? hyp / Math.SQRT2 : 1.6);
      out[r] = [0, 0];
      out[v1] = [l1 ?? 1.6, 0];
      out[v2] = [0, l2 ?? (l1 ?? 1.6) * 0.75];
      return out;
    }
    if (desc.kind === 'tri_iso') {
      const apex = desc.at && names.includes(desc.at) ? desc.at : A;
      const i = names.indexOf(apex);
      const b1 = names[(i + 1) % 3];
      const b2 = names[(i + 2) % 3];
      const eq = L(apex, b1) ?? L(apex, b2);
      const base = L(b1, b2) ?? (eq ? eq * 0.8 : 1.6);
      // không cho số đo: cao 1,15 × đáy (góc ở đỉnh ≈ 47°). Trước đây 0,85 × đáy cho tam giác gần như ĐỀU, học sinh dễ hiểu nhầm cân là đều
      const h = eq !== undefined && eq > base / 2 ? Math.sqrt(eq * eq - (base * base) / 4) : base * 1.15;
      out[b1] = [-base / 2, 0];
      out[b2] = [base / 2, 0];
      out[apex] = [0, h];
      return out;
    }
    if (desc.kind === 'tri_obtuse') {
      // góc tù ở đỉnh desc.at (mặc định đỉnh đầu): hai đỉnh còn lại theo thứ tự vòng
      const o = desc.at && names.includes(desc.at) ? desc.at : A;
      const i = names.indexOf(o);
      out[o] = [0, 0];
      out[names[(i + 1) % 3]] = [2, 0];
      // góc tù ≈ 113°, hai góc còn lại 23° và 44°: rõ là tù mà không có cạnh quá ngắn
      out[names[(i + 2) % 3]] = [-0.5, 1.2];
      return out;
    }
    const ab = L(A, B);
    const bc = L(B, C);
    const ac = L(A, C);
    if (ab && bc && ac && ab + bc > ac && ab + ac > bc && bc + ac > ab) {
      out[A] = [0, 0];
      out[B] = [ab, 0];
      const cx = (ab * ab + ac * ac - bc * bc) / (2 * ab);
      out[C] = [cx, Math.sqrt(Math.max(0, ac * ac - cx * cx))];
      return out;
    }
    out[A] = [0, 0];
    out[B] = [ab ?? 2, 0];
    out[C] = [0.35 * (ab ?? 2), ac ? Math.sqrt(Math.max(0.1, ac * ac - (0.35 * (ab ?? 2)) ** 2)) : 0.7 * (ab ?? 2)];
    return out;
  }
  if (names.length === 4) {
    const ab = side ?? L(A, B);
    const ad = side ?? L(A, D);
    const phi = ((angleDeg ?? 60) * Math.PI) / 180;
    switch (desc.kind) {
      case 'square': {
        const s = ab ?? ad ?? 1.6;
        Object.assign(out, {[A]: [0, 0], [B]: [s, 0], [C]: [s, s], [D]: [0, s]});
        return out;
      }
      case 'rect': {
        const w = ab ?? 2;
        const h = ad ?? w * 0.6;
        Object.assign(out, {[A]: [0, 0], [B]: [w, 0], [C]: [w, h], [D]: [0, h]});
        return out;
      }
      case 'rhombus': {
        const s = ab ?? ad ?? 1.6;
        // không cho góc: 70° (60° làm đường chéo ngắn bằng cạnh, thành hai tam giác đều)
        const phi = ((angleDeg ?? 70) * Math.PI) / 180;
        Object.assign(out, {[A]: [0, 0], [B]: [s, 0], [D]: [s * Math.cos(phi), s * Math.sin(phi)], [C]: [s + s * Math.cos(phi), s * Math.sin(phi)]});
        return out;
      }
      case 'trap':
      case 'trap_right':
      case 'trap_iso': {
        // "hình thang vuông tại A và B": hai đáy là AD, BC (vuông góc AB), chiều cao AB
        const rr = new RegExp(`vuông\\s*(?:${names.join('')}\\s*)?tại\\s*(${PT})\\s*(?:và|,)\\s*(${PT})`).exec(desc.text ?? '');
        if (desc.kind === 'trap_right' && rr && [rr[1], rr[2]].sort().join() === [A, B].sort().join()) {
          const hgt = ab ?? 1.4;
          Object.assign(out, {[A]: [0, 0], [B]: [hgt, 0], [C]: [hgt, L(B, C) ?? 1.2], [D]: [0, ad ?? 2.4]});
          return out;
        }
        // hai đáy & đáy lớn theo lời đề: "AD // BC", "AB < CD", "đáy nhỏ AB", "vuông tại A và D"; đáy lớn nằm dưới (p0p1), đáy nhỏ trên (p2p3)
        const [p0, p1, p2, p3] = trapezoidOrder(desc, names, L);
        // 0,42 (không phải 0,5): đáy lớn gấp đúng 2 lần đáy nhỏ làm giao điểm với đường trung bình rơi đúng trung điểm (quan hệ "ăn may")
        const ratio = desc.kind === 'trap' ? 0.42 : 0.5;
        const told = (w: string) => {
          const v = new RegExp(`đáy\\s*(?:${w})\\s*(?:bằng|=|là|dài)?\\s*(\\d+(?:[.,]\\d+)?)`, 'u').exec(desc.text ?? '');
          return v ? evalLength(v[1]) ?? undefined : undefined;
        };
        const bigL = L(p0, p1) ?? (p0 === A && p1 === B ? ab : undefined) ?? told('lớn');
        const smallL = L(p2, p3) ?? told('nhỏ|bé');
        const big = bigL ?? (smallL !== undefined ? smallL / ratio : 2.4);
        const small = smallL ?? big * ratio;
        // hình thang cân cho cạnh bên: chiều cao theo cạnh bên
        const leg = desc.kind === 'trap_iso' ? L(p0, p3) ?? L(p1, p2) : undefined;
        const legH = leg !== undefined && leg > Math.abs(big - small) / 2 ? Math.sqrt(leg * leg - ((big - small) / 2) ** 2) : undefined;
        const tall = /(?:chiều cao|đường cao)\s*(?:[A-Z]'?[A-Z]'?\s*)?(?:bằng|=|là|dài)?\s*(\d+(?:[.,]\d+)?)/u.exec(desc.text ?? '');
        const h = (desc.kind === 'trap_right' ? L(p0, p3) : legH) ?? (tall ? evalLength(tall[1]) : null) ?? big * 0.5;
        // hình thang thường KHÔNG được cân: đáy nhỏ lệch về một phía (trước đặt giữa → hai cạnh bên bằng nhau)
        const x0 = desc.kind === 'trap_right' ? 0 : desc.kind === 'trap_iso' ? (big - small) / 2 : (big - small) * 0.22;
        Object.assign(out, {[p0]: [0, 0], [p1]: [big, 0], [p2]: [x0 + small, h], [p3]: [x0, h]});
        return out;
      }
      default: {
        // hình bình hành
        const w = ab ?? 2;
        const s = ad ?? w * 0.55;
        // đề cho độ dài AD ("AB = 2AD"): giữ đúng độ dài, chỉ lấy hướng nghiêng mặc định
        const tilt = ad && !angleDeg ? Math.atan2(Math.sin(phi), 0.7 * Math.cos(phi)) : null;
        const dx = tilt !== null ? s * Math.cos(tilt) : s * Math.cos(phi) * (angleDeg ? 1 : 0.7);
        const dy = tilt !== null ? s * Math.sin(tilt) : s * Math.sin(phi);
        Object.assign(out, {[A]: [0, 0], [B]: [w, 0], [D]: [dx, dy], [C]: [w + dx, dy]});
        return out;
      }
    }
  }
  // đa giác đều n đỉnh (n ≥ 5)
  const n = names.length;
  const R = (side ?? 1.6) / (2 * Math.sin(Math.PI / n));
  names.forEach((nme, i) => (out[nme] = [R * Math.cos(Math.PI / 2 + (2 * Math.PI * i) / n), R * Math.sin(Math.PI / 2 + (2 * Math.PI * i) / n)]));
  return out;
}

// ------------------------------------------------------------------ mô hình hình học
/** Điểm xác định theo điểm khác (kéo được / tự cập nhật khi điểm gốc đổi). */
export type GeoDef =
  /** điểm trên đoạn ab ở vị trí t; fix = tỉ lệ do đề quy định (trung điểm, AM = 2MB): không cho trượt khi kéo */
  | {k: 'seg'; a: string; b: string; t: number; fix?: true}
  | {k: 'foot'; p: string; a: string; b: string}
  /** điểm tính từ các điểm gốc: trọng tâm/ngoại tâm/nội tâm/trực tâm của tam giác n, chân phân giác (n = [A,B,D]), trung điểm (n = [B,D]) */
  | {k: 'calc'; f: 'centroid' | 'circum' | 'in' | 'ortho' | 'bis' | 'mid'; n: string[]}
  | {k: 'inter'; a: string; b: string; c: string; d: string}
  /** X = P + s·v, v = vectơ AB (r = 'par': song song) hoặc AB quay 90° (r = 'perp': vuông góc); dùng để vẽ đường song song/vuông góc/trung trực/tiếp tuyến */
  | {k: 'off'; p: string; a: string; b: string; r: 'par' | 'perp'; s: number}
  /** đối xứng của P qua đường thẳng AB (refl) hoặc qua điểm O (refp: a = O) */
  | {k: 'refl'; p: string; a: string; b: string}
  | {k: 'refp'; p: string; o: string}
  /** P quay quanh O góc deg (độ, ngược chiều kim đồng hồ); tịnh tiến P theo vectơ AB; vị tự tâm O tỉ số f */
  | {k: 'rot'; p: string; o: string; deg: number}
  | {k: 'trans'; p: string; a: string; b: string}
  | {k: 'dil'; p: string; o: string; f: number}
  /** tiếp điểm của tiếp tuyến kẻ từ P tới đường tròn tâm O đi qua q (w = ±1: hai tiếp điểm) */
  | {k: 'tan'; p: string; o: string; q: string; w: 1 | -1; r?: number}
  /** X = P + (dx, dy): đoạn thẳng có độ dài cố định theo trục ngang */
  | {k: 'vec'; p: string; dx: number; dy: number}
  /** giao của hai đường: đường qua p song song/vuông góc ab, và đường qua q song song/vuông góc cd (điểm xác định bởi hai điều kiện song song/vuông góc của đề) */
  | {k: 'll'; p: string; a: string; b: string; r: 'par' | 'perp'; q: string; c: string; d: string; s: 'par' | 'perp'}
  /** giao của tiếp tuyến tại điểm t của đường tròn tâm o với đường thẳng cd */
  | {k: 'tanx'; o: string; t: string; c: string; d: string}
  /** các điểm của đề đường tròn tâm o: bán kính = |oq| (q rỗng thì dùng r cố định) */
  /** X = o + f·R·hướng: 'to' = hướng oa; 'perp' = hướng vuông góc ab; 'mid' = hướng từ o tới trung điểm ab (đầu mút đường kính, điểm chính giữa cung);
   *  'away' = vuông góc ab, về phía KHÔNG chứa p: điểm chính giữa cung ab không chứa p (giao thứ hai của phân giác góc p với đường tròn ngoại tiếp), đúng cả khi góc p tù */
  | {k: 'rad'; o: string; q: string; r?: number; mode: 'to' | 'perp' | 'mid' | 'away'; a: string; b: string; f: number; p?: string}
  /** đầu mút (f = ±1) hoặc chân (f = 0) của dây vuông góc đường thẳng ab (đi qua tâm), cách tâm d·R dọc theo ab */
  | {k: 'chd'; o: string; q: string; r?: number; a: string; b: string; d: number; f: number}
  /** giao của đường tròn (o, |oq|) với đường thẳng qua a theo hướng ab quay `deg` độ; w = 1: giao điểm gần a, 2: xa a (cát tuyến) */
  | {k: 'lcint'; o: string; q: string; r?: number; a: string; b: string; deg: number; w: 1 | 2}
  /** giao điểm thứ hai của đường thẳng ab với đường tròn (o, |oq|); ex = điểm đã biết nằm trên cả hai (loại ra) */
  | {k: 'lcx'; o: string; q: string; r?: number; a: string; b: string; ex: string}
  /** giao của phân giác góc a-v-c với đường thẳng pq */
  | {k: 'bisx'; v: string; a: string; c: string; p: string; q: string}
  /** giao của hai tiếp tuyến tại t và u của đường tròn tâm o */
  | {k: 'tt'; o: string; t: string; u: string}
  /** điểm trên tiếp tuyến tại t, cách t một đoạn f·R */
  | {k: 'tanpt'; o: string; t: string; f: number; q: string; r?: number}
  /** X = a + (c − a)/|ac| · |rs| (điểm trên tia ac cách a đoạn bằng rs) */
  | {k: 'pdist'; a: string; c: string; r: string; s: string}
  /** hình không gian: X = o + s·(a − o) + t·(b − o) + h·|a − o|·n, n = pháp tuyến đơn vị của mặt (o, a, b) — đỉnh chóp, đỉnh trên lăng trụ theo đáy (chiều cao tỉ lệ cạnh đáy) */
  | {k: 'aff'; o: string; a: string; b: string; s: number; t: number; h: number; lock?: true}
  /** hình chiếu vuông góc của p lên mặt phẳng (abc) */
  | {k: 'fpl'; p: string; a: string; b: string; c: string}
  /** giao của đường thẳng ab với mặt phẳng (cde) */
  | {k: 'lpl'; a: string; b: string; c: string; d: string; e: string}
  /** đầu mút vẽ của giao tuyến hai mặt phẳng (a), (b): cách điểm gần trọng tâm các đỉnh một đoạn w·|a₁ − a₀| dọc giao tuyến */
  | {k: 'pp'; a: string[]; b: string[]; w: number}
  /** điểm trên đường tròn tâm o đi qua q, ở góc `ang` (radian, đo từ trục Ox) — kéo được trượt trên đường tròn */
  | {k: 'onc'; o: string; q: string; ang: number}
  /** giao điểm của hai đường tròn (o1, |o1q1|) và (o2, |o2q2|) (q rỗng thì bán kính r cố định); w = ±1: bên trái / phải của hướng o1→o2 */
  | {k: 'ccx'; o1: string; q1: string; r1?: number; o2: string; q2: string; r2?: number; w: 1 | -1}
  /** tiếp điểm của tiếp tuyến chung hai đường tròn (o1 qua q1), (o2 qua q2): ngoài / trong (inner), w = ±1 phía, s = 1 trên (o1), 2 trên (o2) */
  | {k: 'ctan'; o1: string; q1: string; o2: string; q2: string; w: 1 | -1; s: 1 | 2; inner?: true};

/** Công thức `aff` của điểm P theo mặt (o, a, b): để P đi theo khi kéo các đỉnh đáy. */
const SOLID_DEFS = new Set<GeoDef['k']>(['seg', 'foot', 'inter', 'calc', 'trans', 'refp', 'dil', 'aff', 'fpl', 'lpl', 'pp']);

export function affDef(o: string, a: string, b: string, O: V3, A: V3, B: V3, P: V3): GeoDef {
  const u = sub(A, O);
  const w = sub(B, O);
  const n = norm(cross(u, w));
  const r = sub(P, O);
  const hn = dot(r, n);
  const q = sub(r, mul(n, hn));
  const [uu, uw, ww, qu, qw] = [dot(u, u), dot(u, w), dot(w, w), dot(q, u), dot(q, w)];
  const det = uu * ww - uw * uw;
  return {k: 'aff', o, a, b, s: (qu * ww - qw * uw) / det, t: (qw * uu - qu * uw) / det, h: hn / len(u)};
}


/** Thiết diện cắt bởi mặt phẳng qua ba điểm: tính lại lúc vẽ nên theo kịp khi kéo điểm. */
export interface GeoSection {
  plane: string[];
  part: number;
}

export interface GeoCircle {
  center: V3;
  normal: V3;
  r: number;
  /** phần của đề đã thêm đường tròn này */
  part: number;
  label: string;
  /** đường tròn tự tính lại khi kéo điểm gốc (hình phẳng): ngoại/nội tiếp tam giác n, hoặc đường kính n[0]n[1] */
  of?: {f: 'circum' | 'in' | 'diam' | 'cp' | 'comp' | 'cr' | 'semi' | 'sector'; n: string[]};
  /** chỉ vẽ một cung: từ hướng `from` (trong mặt phẳng đường tròn) quay ngược chiều kim đồng hồ `span` radian (nửa đường tròn, hình quạt) */
  arc?: {from: V3; span: number};
  /** 'sphere': đường viền của mặt cầu (hình tròn có tâm và bán kính bằng của cầu, không nằm trong một mặt phẳng cố định) */
  kind?: 'circle' | 'sphere';
  /** mặt cầu: chỉ vẽ nửa TRÊN của đường viền (nửa hình cầu) */
  upper?: boolean;
  /** thuộc về chính khối (nón, trụ, cầu): vẽ cùng màu nét, không phải đường tròn thêm */
  own?: boolean;
  /** nửa xa người xem bị che: vẽ nét đứt (đường tròn đáy dưới của nón, trụ; xích đạo cầu) */
  hideBack?: boolean;
}

interface Model {
  pts: Map<string, V3>;
  order: string[];
  edges: [string, string][];
  aux: [string, string][];
  faces: string[][];
  marks: Set<string>;
  polys: string[][];
  merged: Map<string, string[]>; // tên gốc → các tên trùng cùng điểm
  /** phần của đề (0 = hình gốc, 1.. = các phần sau) đang được xử lý, và phần của từng điểm/đường/thiết diện */
  cur: number;
  ptPart: Map<string, number>;
  auxPart: number[];
  polyPart: number[];
  mergedPart: Map<string, number>;
  circles: GeoCircle[];
  sections: GeoSection[];
  defs: Map<string, GeoDef>;
  /** điểm đặt tự do (vd. điểm trên cung): kéo được, được giữ trên đường tròn bằng ràng buộc */
  loose?: string[];
  /** khung chiếu cố định theo hình gốc: thêm phần sau không làm hình dịch chuyển hay đổi tỉ lệ; `sx: -1`: hình không gian vẽ lùi sang trái */
  view?: {k: number; bx: number; by: number; sx?: -1};
  dim: 2 | 3;
  title: string;
  notes: string[];
  ignored: string[];
  /** tên có chỉ số: chữ thay → tên hiển thị ("Z" → "A₁") */
  alias?: Record<string, string>;
}

const near = (a: V3, b: V3) => len(sub(a, b)) < 1e-6;
const centroid = (ps: V3[]): V3 => mul(ps.reduce((s, p) => add(s, p), [0, 0, 0] as V3), 1 / Math.max(1, ps.length));

function baseTo3D(c: Record<string, P2>): Record<string, V3> {
  const o: Record<string, V3> = {};
  for (const [k, [x, y]] of Object.entries(c)) o[k] = [x, 0, -y];
  return o;
}

/** Số đo đề cho mà không hình nào có được (bất đẳng thức tam giác, cạnh huyền, điểm trên đoạn): lời báo cho thầy cô. */
function impossibleLengths(text: string): string[] {
  // lẫn đơn vị hay lẫn bán kính R thì các số không so thẳng được
  if (new Set(text.match(/(?<=\d\s*)(?:mm|cm|dm|m)(?![\p{L}])/gu)).size > 1 || /=\s*[\d√\s]*R(?![\p{L}])/u.test(text)) return [];
  const {get} = lenTable(text);
  const say = (a: string, b: string) => `${a}${b} = ${String(+get(a, b)!.toFixed(3)).replace('.', ',')}`;
  const bad = (why: string) => `Số đo vô lí: ${why}. Hình chỉ để minh họa, không theo đúng các số này; thầy cô kiểm lại đề`;
  const out: string[] = [];
  const names = [...new Set(pointsIn(text))].sort();
  names.forEach((a, i) => names.slice(i + 1).forEach((b, j) => names.slice(i + j + 2).forEach((c) => {
    const sides = [[a, b], [a, c], [b, c]];
    const v = sides.map(([p, q]) => get(p, q) ?? 0);
    if (!v.every((x) => x > 0)) return;
    const max = Math.max(...v);
    const rest = v[0] + v[1] + v[2] - max;
    // bằng đúng tổng: ba điểm thẳng hàng là hợp lệ, trừ khi đề gọi là tam giác
    const tri = [...text.matchAll(/tam giác\s+((?:[A-Z]'?){3})/gu)].some((m) => pointsIn(m[1]).sort().join('') === a + b + c);
    if (max > rest * (1 + 1e-9) || (tri && max > rest * (1 - 1e-9))) out.push(bad(`${sides.map(([p, q]) => say(p, q)).join(', ')} không lập được tam giác ${a}${b}${c}`));
  })));
  for (const m of text.matchAll(/tam giác\s+((?:[A-Z]'?){3})\s*vuông(?:\s*cân)?\s*(?:tại|ở)\s*([A-Z]'?)/gu)) {
    const [p, q] = pointsIn(m[1]).filter((n) => n !== m[2]);
    const hyp = p && q ? get(p, q) : undefined;
    for (const leg of [p, q]) {
      const l = hyp ? get(m[2], leg) : undefined;
      if (l && l >= hyp!) out.push(bad(`cạnh huyền ${say(p, q)} không dài hơn cạnh góc vuông ${say(m[2], leg)}`));
    }
  }
  for (const m of text.matchAll(/(?<![\p{L}'])([A-Z]'?)\s*thuộc\s*(?:cạnh\s*|đoạn(?: thẳng)?\s*)?([A-Z]'?)([A-Z]'?)(?![\p{L}'])/gu)) {
    const [, x, a, b] = m;
    const whole = get(a, b);
    for (const end of [a, b]) {
      const part = whole ? get(end, x) : undefined;
      if (part && part > whole!) out.push(bad(`${x} nằm trên đoạn ${a}${b} mà ${say(end, x)} dài hơn ${say(a, b)}`));
    }
  }
  return out;
}

function lenTable(text0: string): {get: (a: string, b: string) => number | undefined; all: number | undefined; angle?: number; side?: number} {
  const m = new Map<string, number>();
  // "AB = AC = AD = a" → AB = a, AC = a, AD = a
  const text = text0.replace(/((?:[A-Z]'?[A-Z]'?\s*=\s*){2,})([^;,=<>]+?)(?=$|[;,]|\.(?:\s|$)|\s+và)/gu, (_w: string, segs: string, v: string) => (segs.match(/[A-Z]'?[A-Z]'?/g) ?? []).map((sg) => `${sg} = ${v}`).join(', '));
  const re = /([A-Z]'?[A-Z]'?)\s*=\s*([^;,=<>\n]+?)(?=$|[;,\n]|\.(?:\s|$)|\s+(?:và|,)|\s+[A-Z]'?[A-Z]'?\s*=)/g;
  let r: RegExpExecArray | null;
  while ((r = re.exec(text))) {
    const sg = segOf(r[1]);
    // ngoặc đóng thừa ở cuối ("(AB = a, AD = 2a)") không thuộc giá trị
    // lời nói không có dấu phẩy: "AB = 3 AC = 4 góc A…", "SA = 3 vuông góc đáy" → giá trị dừng trước chữ đầu tiên
    const raw = r[2].replace(/\s*(?:đơn vị|cm|m)\b.*$/, '').replace(/\s+(?!sqrt|căn)(?=\p{L}{2,}).*$/u, '');
    const v = evalLength((raw.match(/\)/g)?.length ?? 0) > (raw.match(/\(/g)?.length ?? 0) ? raw.replace(/\)\s*$/, '') : raw);
    if (sg && v !== null && !/°/.test(raw)) m.set(key2(sg[0], sg[1]), v);
  }
  // tỉ lệ giữa hai cạnh không kèm số đo ("hình bình hành ABCD có AB = 2AD", "AD = 3/2 AB"): cạnh này theo cạnh kia; chưa cạnh nào có số thì lấy cạnh sau dài 2
  for (let pass = 0; pass < 2; pass++)
    for (const q of text.matchAll(/(?<![A-Za-z'])([A-Z]'?[A-Z]'?)\s*=\s*(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)\s*\*?\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'√\d])/gu)) {
      const [sa, sb] = [segOf(q[1]), segOf(q[3])];
      const k = q[2].includes('/') ? q[2].split('/').map((x) => parseFloat(x.replace(',', '.'))).reduce((x, y) => x / y) : parseFloat(q[2].replace(',', '.'));
      if (!sa || !sb || !(k > 0) || k === 1) continue;
      const [ka, kb] = [key2(sa[0], sa[1]), key2(sb[0], sb[1])];
      if (m.has(kb) && !m.has(ka)) m.set(ka, k * m.get(kb)!);
      else if (m.has(ka) && !m.has(kb)) m.set(kb, m.get(ka)! / k);
      else if (pass === 1 && !m.has(ka) && !m.has(kb)) {
        m.set(kb, 2);
        m.set(ka, 2 * k);
      }
    }
  const allM = /cạnh\s*(?:đáy\s*)?(?:bằng|=)?\s*([a0-9√][^;,\s]*(?:\s*[√/*]\s*[0-9a()]+)*)/.exec(text);
  const all = allM ? evalLength(allM[1].replace(/[.,;:]+$/, '')) ?? undefined : undefined;
  const ang = /góc\s*(?:[A-Z]{1,3}\s*)?(?:=|bằng)\s*(\d+(?:[.,]\d+)?)\s*°/.exec(text);
  // "cạnh bên bằng a√2" (chóp đều, lăng trụ): độ dài cạnh bên
  const sideM = /cạnh bên\s*(?:đều\s*)?(?:bằng|=)?\s*([a0-9√][^;,\s]*(?:\s*[√/*]\s*[0-9a()]+)*)/u.exec(text);
  const side = sideM ? evalLength(sideM[1].replace(/[.,;:]+$/, '')) ?? undefined : undefined;
  return {get: (a, b) => m.get(key2(a, b)), all, angle: ang ? parseFloat(ang[1].replace(',', '.')) : undefined, side};
}

/**
 * Vị trí của điểm X trong mặt đáy theo định nghĩa của nó ở mệnh đề khác: "X là trung điểm BC", "trung điểm X của BC", "X là trọng tâm (tam giác ABC)",
 * "tâm X", "X là tâm / giao điểm hai đường chéo", "AC giao BD = X", "X là giao điểm của AC và BD". null nếu đề không định nghĩa X như vậy.
 * Dùng để đặt chân đường cao của chóp / lăng trụ xiên khi đề viết "SH ⊥ (ABCD), H: tđ AB".
 */
function pointByDefinition(text: string, x: string, base: string[], c3: Record<string, V3>): V3 | null {
  const X = x.replace(/'/g, "'");
  const NB = "(?<![A-Za-z'])";
  const NA = "(?![A-Za-z'])";
  let r: RegExpExecArray | null;
  const at = (ns: string[]) => (ns.length && ns.every((n) => c3[n]) ? ns.map((n) => c3[n]) : null);
  if ((r = new RegExp(`${NB}${X}\\s*là\\s*trung điểm\\s*(?:của\\s*)?(?:cạnh\\s*|đoạn(?: thẳng)?\\s*)?(${PT})(${PT})${NA}|trung điểm\\s*${X}\\s*của\\s*(?:cạnh\\s*|đoạn(?: thẳng)?\\s*)?(${PT})(${PT})${NA}`).exec(text))) {
    const ps = at([r[1] ?? r[3], r[2] ?? r[4]]);
    if (ps) return mul(add(ps[0], ps[1]), 0.5);
  }
  if ((r = new RegExp(`${NB}${X}\\s*là\\s*trọng tâm\\s*(?:của\\s*)?(?:tam giác\\s*)?((?:${PT}){3})?|trọng tâm\\s*${X}\\s*(?:của\\s*)?(?:tam giác\\s*)?((?:${PT}){3})?`).exec(text))) {
    const ps = at(pointsIn(r[1] ?? r[2] ?? '').length === 3 ? pointsIn(r[1] ?? r[2] ?? '') : base.length === 3 ? base : []);
    if (ps) return centroid(ps);
  }
  const lines = new RegExp(`(${PT})(${PT})\\s*(?:giao|cắt)\\s*(${PT})(${PT})\\s*(?:=|tại|ở|là)\\s*${X}${NA}|${NB}${X}\\s*(?:=|là)\\s*(?:giao điểm\\s*(?:của\\s*)?)?(${PT})(${PT})\\s*(?:giao|và|với|cắt)\\s*(${PT})(${PT})${NA}`).exec(text);
  if (lines) {
    const ns = lines[1] ? [lines[1], lines[2], lines[3], lines[4]] : [lines[5], lines[6], lines[7], lines[8]];
    const ps = at(ns);
    const hit = ps ? lineIntersect(ps[0], ps[1], ps[2], ps[3]) : null;
    if (hit) return hit;
  }
  if (new RegExp(`(?:${NB}${X}\\s*là\\s*(?:tâm|giao điểm\\s*(?:của\\s*)?(?:hai\\s*)?đường chéo)|tâm\\s*(?:là\\s*)?${X}${NA})`).test(text)) {
    const ps = at(base);
    if (ps && ps.length === 4) return lineIntersect(ps[0], ps[2], ps[1], ps[3]) ?? centroid(ps);
    if (ps) return centroid(ps);
  }
  return null;
}

function buildFigure(text: string, notes: string[]): Model | null {
  const T = lenTable(text);
  const L = (a: string, b: string) => T.get(a, b);
  const model = (title: string, dim: 2 | 3): Model => ({pts: new Map(), order: [], edges: [], aux: [], faces: [], marks: new Set(), polys: [], merged: new Map(), cur: 0, ptPart: new Map(), auxPart: [], polyPart: [], mergedPart: new Map(), circles: [], sections: [], defs: new Map(), dim, title, notes, ignored: []});
  const put = (m: Model, name: string, p: V3) => {
    if (!m.pts.has(name)) m.order.push(name);
    m.pts.set(name, p);
    m.ptPart.set(name, 0);
  };
  const cycle = (names: string[]): [string, string][] => names.map((n, i) => [n, names[(i + 1) % names.length]]);
  // công thức cho các đỉnh không thuộc mặt đáy: kéo đỉnh đáy thì đỉnh chóp / mặt trên đi theo, giữ chân đường cao và tỉ lệ chiều cao
  const lift = (m: Model, base: string[], n: string) => {
    const [o, a, b] = [base[0], base[1], base[base.length - 1]];
    m.defs.set(n, affDef(o, a, b, m.pts.get(o)!, m.pts.get(a)!, m.pts.get(b)!, m.pts.get(n)!));
  };
  const liftTops = (m: Model, base: string[], top: string[], lock = false) => {
    lift(m, base, top[0]);
    if (lock) m.defs.set(top[0], {...(m.defs.get(top[0]) as Extract<GeoDef, {k: 'aff'}>), lock: true}); // lập phương: chiều cao = cạnh, không kéo riêng
    top.slice(1).forEach((t, i) => m.defs.set(t, {k: 'trans', p: base[i + 1], a: base[0], b: top[0]}));
  };

  // ---- hình nón, hình trụ, hình cầu (khối tròn xoay): dựng bằng điểm, đường sinh và các đường tròn
  const roundKind = /(?:hình|khối|mặt)\s*(nón|trụ|cầu)(?![\p{L}])/u.exec(text);
  if (roundKind) {
    const val = (re: RegExp): number | null => {
      const mm = re.exec(text);
      return mm ? evalLength(mm[1].replace(/[.,]+$/, '')) : null;
    };
    const NUM = '((?=[\\d√a(])[\\d.,√a/()*+\\-]+)(?![\\p{L}])';
    const IS = '(?:=|bằng|là|dài)?';
    const dd = val(new RegExp(`đường kính(?: đáy)?\\s*(?:d\\s*)?${IS}\\s*${NUM}`, 'u'));
    const rr = val(new RegExp(`bán kính(?: đáy)?\\s*(?:[rR]\\s*)?${IS}\\s*${NUM}`, 'u')) ?? val(new RegExp(`(?<![A-Za-z])[rR]\\s*=\\s*${NUM}`, 'u')) ?? (dd ? dd / 2 : null);
    const hh = val(new RegExp(`(?<!\\p{L})(?:(?:chiều |đường )?cao)\\s*(?:[hH]\\s*)?${IS}\\s*${NUM}`, 'u')) ?? val(new RegExp(`(?<![A-Za-z])h\\s*=\\s*${NUM}`, 'u'));
    const ll = val(new RegExp(`đường sinh\\s*(?:[lL]\\s*)?${IS}\\s*${NUM}`, 'u'));
    const kind = roundKind[1];
    const mk = (title: string): Model => model(title, 3);
    const addPt = (m: Model, n: string, p: V3, mark = false) => {
      put(m, n, p);
      if (mark) m.marks.add(n);
    };
    const nameOf = (re: RegExp, dflt: string) => re.exec(text)?.[1] ?? dflt;
    if (kind === 'cầu' && /(?:nửa\s*(?:hình|khối|mặt)\s*cầu|bán cầu)/u.test(text)) {
      // nửa hình cầu: nửa trên của mặt cầu + đường tròn đáy (nửa sau nét đứt)
      const R = rr ?? val(new RegExp(`bán kính\\s*(?:[rR]\\s*)?=\\s*${NUM}`)) ?? 1;
      const O = nameOf(/(?:tâm)\s*(?:là\s*)?([A-Z]'?)(?![A-Za-z'])/u, 'O');
      const m = mk('Nửa hình cầu');
      addPt(m, O, [0, 0, 0], true);
      addPt(m, 'A', [-R, 0, 0]);
      addPt(m, 'B', [R, 0, 0]);
      addPt(m, 'S', [0, R, 0]);
      m.aux.push([O, 'B'], [O, 'S']);
      m.auxPart.push(0, 0);
      m.circles.push({center: [0, 0, 0], normal: [0, 1, 0], r: R, part: 0, label: 'nửa mặt cầu', kind: 'sphere', upper: true, own: true});
      m.circles.push({center: [0, 0, 0], normal: [0, 1, 0], r: R, part: 0, label: 'đường tròn đáy', own: true, hideBack: true});
      m.notes.push(`nửa hình cầu tâm ${O}, bán kính ${+R.toFixed(3)}`);
      return m;
    }
    if (kind === 'cầu') {
      const R = rr ?? 1;
      const O = nameOf(/(?:tâm|cầu)\s*(?:là\s*)?([A-Z]'?)(?![A-Za-z'])/u, 'O');
      const m = mk('Hình cầu');
      addPt(m, O, [0, 0, 0], true);
      addPt(m, 'A', [-R, 0, 0]);
      addPt(m, 'B', [R, 0, 0]);
      m.aux.push(['A', 'B']);
      m.auxPart.push(0);
      m.circles.push({center: [0, 0, 0], normal: [0, 1, 0], r: R, part: 0, label: 'mặt cầu', kind: 'sphere', own: true});
      m.circles.push({center: [0, 0, 0], normal: [0, 1, 0], r: R, part: 0, label: 'đường xích đạo', own: true, hideBack: true});
      m.notes.push(`mặt cầu tâm ${O}, bán kính ${+R.toFixed(3)}`);
      return m;
    }
    let r = rr ?? 1;
    // chỉ cho một số đo: số còn lại lấy theo dáng mặc định cùng cỡ
    let h = hh ?? (kind === 'trụ' ? ll : null) ?? 1.5 * r;
    if (hh !== null && rr === null) r = hh / 1.5;
    if (ll !== null && kind === 'nón' && !/nón\s*cụt/u.test(text)) {
      if (rr !== null && hh === null) h = Math.sqrt(Math.max(1e-6, ll * ll - r * r));
      else if (hh !== null && rr === null) r = Math.sqrt(Math.max(1e-6, ll * ll - h * h));
      else if (rr === null && hh === null) {
        r = ll * 0.6;
        h = ll * 0.8;
      }
    }
    if (kind === 'nón' && !/nón\s*cụt/u.test(text)) {
      const S = nameOf(/đỉnh\s*([A-Z]'?)(?![A-Za-z'])/u, 'S');
      const O = nameOf(/tâm(?: đáy)?\s*([A-Z]'?)(?![A-Za-z'])/u, 'O');
      const m = mk('Hình nón');
      addPt(m, S, [0, h, 0], true);
      addPt(m, O, [0, 0, 0], true);
      addPt(m, 'A', [-r, 0, 0]);
      addPt(m, 'B', [r, 0, 0]);
      m.edges.push([S, 'A'], [S, 'B']);
      m.aux.push([S, O], [O, 'B']);
      m.auxPart.push(0, 0);
      m.circles.push({center: [0, 0, 0], normal: [0, 1, 0], r, part: 0, label: 'đường tròn đáy', own: true, hideBack: true});
      m.notes.push(`hình nón đỉnh ${S}, bán kính đáy ${+r.toFixed(3)}, chiều cao ${+h.toFixed(3)}, đường sinh ${+Math.hypot(r, h).toFixed(3)}`);
      return m;
    }
    const O = nameOf(/tâm(?: đáy)?\s*([A-Z]'?)(?![A-Za-z'])/u, 'O');
    const O2 = `${O}'`;
    if (/nón\s*cụt/u.test(text)) {
      // hình nón cụt: đáy lớn bán kính R (dưới), đáy nhỏ bán kính r (trên)
      const big = val(new RegExp(`đáy lớn\\s*(?:R\\s*)?${IS}\\s*${NUM}`, 'u')) ?? r;
      const small = val(new RegExp(`đáy (?:nhỏ|bé)\\s*(?:r\\s*)?${IS}\\s*${NUM}`, 'u')) ?? big / 2;
      if (hh === null) h = ll !== null && ll > Math.abs(big - small) ? Math.sqrt(ll * ll - (big - small) ** 2) : 1.5 * big;
      const m = mk('Hình nón cụt');
      addPt(m, O, [0, 0, 0], true);
      addPt(m, O2, [0, h, 0], true);
      addPt(m, 'A', [-big, 0, 0]);
      addPt(m, 'B', [big, 0, 0]);
      addPt(m, "A'", [-small, h, 0]);
      addPt(m, "B'", [small, h, 0]);
      m.edges.push(['A', "A'"], ['B', "B'"]);
      m.aux.push([O, O2], [O, 'B'], [O2, "B'"]);
      m.auxPart.push(0, 0, 0);
      m.circles.push({center: [0, 0, 0], normal: [0, 1, 0], r: big, part: 0, label: 'đường tròn đáy lớn', own: true, hideBack: true});
      m.circles.push({center: [0, h, 0], normal: [0, 1, 0], r: small, part: 0, label: 'đường tròn đáy nhỏ', own: true});
      m.notes.push(`hình nón cụt bán kính đáy ${+big.toFixed(3)} và ${+small.toFixed(3)}, chiều cao ${+h.toFixed(3)}`);
      return m;
    }
    const m = mk('Hình trụ');
    addPt(m, O, [0, 0, 0], true);
    addPt(m, O2, [0, h, 0], true);
    addPt(m, 'A', [-r, 0, 0]);
    addPt(m, 'B', [r, 0, 0]);
    addPt(m, "A'", [-r, h, 0]);
    addPt(m, "B'", [r, h, 0]);
    m.edges.push(['A', "A'"], ['B', "B'"]);
    m.aux.push([O, O2], [O, 'B']);
    m.auxPart.push(0, 0);
    m.circles.push({center: [0, 0, 0], normal: [0, 1, 0], r, part: 0, label: 'đường tròn đáy', own: true, hideBack: true});
    m.circles.push({center: [0, h, 0], normal: [0, 1, 0], r, part: 0, label: 'đường tròn đáy trên', own: true});
    m.notes.push(`hình trụ bán kính ${+r.toFixed(3)}, chiều cao ${+h.toFixed(3)}`);
    return m;
  }

  // ---- hình lập phương / hình hộp
  const box =
    /(hình lập phương|hình hộp chữ nhật|hình hộp đứng|hình hộp)\s*([A-Z]{4})\.([A-Z]'[A-Z]'[A-Z]'[A-Z]')/.exec(text) ??
    /(hình lập phương|hình hộp chữ nhật|hình hộp đứng|hình hộp)\s*([A-Z]{4})\.([A-Z]{4})/.exec(text) ??
    (() => {
      const bare = /(?<![A-Za-z'.])([A-Z]{4})\.([A-Z]'[A-Z]'[A-Z]'[A-Z]')(?![A-Za-z'])/.exec(text);
      // "lăng trụ (đứng / tứ giác đều) ABCD.A'B'C'D'": đáy là tứ giác bất kì theo đề (hình thang, hình thoi, hình vuông…), để nhánh lăng trụ dựng
      if (!bare || (/lăng trụ/.test(text) && !/hộp|lập phương/.test(text))) return null;
      const kind = /lập phương/.test(text) ? 'hình lập phương' : /chữ nhật/.test(text) ? 'hình hộp chữ nhật' : /hộp đứng/.test(text) ? 'hình hộp đứng' : 'hình hộp';
      return [bare[0], kind, bare[1], bare[2]] as unknown as RegExpExecArray;
    })();
  if (box) {
    const base = pointsIn(box[2]);
    const top = pointsIn(box[3]).length === 4 ? pointsIn(box[3]) : base.map((n) => `${n}'`);
    const isCube = box[1] === 'hình lập phương';
    const isRect = isCube || box[1] === 'hình hộp chữ nhật';
    const upright = isRect || box[1] === 'hình hộp đứng';
    // hình hộp (đứng): đáy theo đề nếu là hình bình hành / thoi / chữ nhật / vuông, mặc định hình bình hành
    const bd = isRect ? null : describeBase(text, base).kind;
    const baseKind: BaseKind = isRect ? 'rect' : bd === 'rhombus' || bd === 'rect' || bd === 'square' ? bd : 'para';
    const side = T.all;
    const w = isCube ? side ?? 1.6 : L(base[0], base[1]) ?? L(base[2], base[3]) ?? side ?? 1.8;
    const d = isCube ? w : L(base[0], base[3]) ?? L(base[1], base[2]) ?? side ?? w * 0.7;
    const h = isCube ? w : L(base[0], top[0]) ?? side ?? w * 0.9;
    const m = model(`${box[1][0].toUpperCase()}${box[1].slice(1)} ${base.join('')}.${top.join('')}`, 3);
    const c = baseCoords({kind: baseKind}, base, (a, b) => (key2(a, b) === key2(base[0], base[1]) ? w : key2(a, b) === key2(base[0], base[3]) ? d : undefined), undefined, T.angle);
    const c3 = baseTo3D(c);
    base.forEach((n, i) => {
      put(m, n, c3[n]);
      put(m, top[i], add(c3[n], upright ? [0, h, 0] : [0.45 * w, h, -0.1 * w]));
    });
    m.edges.push(...cycle(base), ...cycle(top), ...base.map((n, i) => [n, top[i]] as [string, string]));
    m.faces.push(base, top, ...base.map((n, i) => [n, base[(i + 1) % 4], top[(i + 1) % 4], top[i]]));
    liftTops(m, base, top, isCube);
    return m;
  }

  // ---- lăng trụ
  const pr = /lăng trụ[^A-Z]*([A-Z]{3,4})\.([A-Z]'(?:[A-Z]')+)/.exec(text) ?? (/(?<![A-Za-z'.])([A-Z]{3,4})\.([A-Z]'[A-Z]'[A-Z]'(?:[A-Z]')?)(?![A-Za-z'])/.exec(text) as RegExpExecArray | null);
  if (pr) {
    const base = pointsIn(pr[1]);
    const top = pointsIn(pr[2]);
    if (base.length === top.length && base.length >= 3) {
      // "lăng trụ (tam giác/tứ giác) đều": đáy là đa giác đều
      const regPrism = /lăng trụ\s*(?:tam giác\s*|tứ giác\s*)?đều/.test(text);
      const desc: BaseDesc = regPrism ? {kind: base.length === 3 ? 'tri_eq' : 'square'} : describeBase(text, base);
      const c = baseCoords(desc, base, L, T.all, T.angle);
      const c3 = baseTo3D(c);
      const ext = Math.max(...Object.values(c).map((p) => Math.hypot(p[0], p[1])), 1);
      const h = L(base[0], top[0]) ?? (/chiều cao\s*(?:bằng|=)\s*([^;,]+)/.exec(text) ? evalLength(/chiều cao\s*(?:bằng|=)\s*([^;,]+)/.exec(text)![1]) ?? undefined : undefined) ?? T.side ?? ext * 1.1;
      // lăng trụ xiên: "hình chiếu (vuông góc) của A' lên (ABC) là trung điểm (H của) BC / trọng tâm tam giác ABC / điểm X"
      const pj = new RegExp(`hình chiếu(?:\\s*vuông góc)?\\s*của\\s*(${PT})\\s*(?:lên|trên|xuống)\\s*(?:mặt phẳng\\s*)?(?:\\(?\\s*[A-Z]{3,4}\\s*\\)?|đáy)\\s*(?:là|trùng với)\\s*(?:trung điểm\\s*(?:${PT}\\s*)?(?:của\\s*)?(${PT}${PT})|trọng tâm\\s*(?:${PT}\\s*)?(?:của\\s*)?(?:tam giác\\s*)?((?:${PT}){3})|(?:điểm\\s*)?(${PT})(?![\\p{L}A-Z']))`, 'u').exec(text);
      const ti = pj ? top.indexOf(pj[1]) : -1;
      let shift: V3 | null = null;
      if (pj && ti >= 0) {
        const ns = pj[2] ? pointsIn(pj[2]) : pj[3] ? pointsIn(pj[3]) : pj[4] && c3[pj[4]] ? [pj[4]] : [];
        if (ns.length && ns.every((n) => c3[n])) {
          const foot = centroid(ns.map((n) => c3[n]));
          const off = sub(foot, c3[base[ti]]);
          const lat = L(base[ti], top[ti]) ?? T.side;
          const hh = lat !== undefined && lat > len(off) + 1e-9 ? Math.sqrt(lat * lat - dot(off, off)) : ext * 1.1;
          shift = add(off, [0, hh, 0]);
        }
      }
      // cùng điều đó ghi bằng kí hiệu: "A'H ⊥ (ABC), H là trung điểm BC" (H được định nghĩa ở mệnh đề khác)
      if (!shift) {
        for (const pm of text.matchAll(new RegExp(`(?<![A-Za-z'])(${PT})(${PT})\\s*vuông góc\\s*(?:với\\s*)?(?:mặt phẳng\\s*)?(?:\\(\\s*${base.join('')}\\s*\\)|đáy)`, 'g'))) {
          const [tp, x] = top.includes(pm[1]) ? [pm[1], pm[2]] : top.includes(pm[2]) ? [pm[2], pm[1]] : ['', ''];
          const k = top.indexOf(tp);
          const f = tp && !base.includes(x) && !top.includes(x) ? pointByDefinition(text, x, base, c3) : null;
          if (!f || k < 0) continue;
          const off = sub(f, c3[base[k]]);
          const lat = L(base[k], top[k]) ?? T.side;
          const hh = L(tp, x) ?? (lat !== undefined && lat > len(off) + 1e-9 ? Math.sqrt(lat * lat - dot(off, off)) : ext * 1.1);
          shift = add(off, [0, hh, 0]);
          break;
        }
      }
      const upright = !shift && (/lăng trụ\s*(?:tam giác\s*|tứ giác\s*)?(?:đứng|đều)|vuông góc\s*(?:với\s*)?(?:\(?\s*[A-Z]{3,4}\s*\)?|đáy)/.test(text) || /đều/.test(text));
      const m = model(`Lăng trụ ${base.join('')}.${top.join('')}`, 3);
      base.forEach((n, i) => {
        put(m, n, c3[n]);
        put(m, top[i], add(c3[n], shift ?? (upright ? [0, h, 0] : [0.5, h, -0.2])));
      });
      m.edges.push(...cycle(base), ...cycle(top), ...base.map((n, i) => [n, top[i]] as [string, string]));
      m.faces.push(base, top, ...base.map((n, i) => [n, base[(i + 1) % base.length], top[(i + 1) % base.length], top[i]]));
      liftTops(m, base, top);
      return m;
    }
  }

  // ---- hình chóp / tứ diện
  const py = /hình chóp[^A-Z.]*([A-Z]'?)\.([A-Z]'?(?:[A-Z]'?){2,5})/.exec(text) ?? (/(?<![A-Za-z'.])([A-Z])\.([A-Z]{3,5})(?![A-Za-z'.])/.exec(text) as RegExpExecArray | null);
  const td = /tứ diện\s*(?:đều\s*)?([A-Z]{4})/.exec(text);
  if (py || td) {
    let apex: string;
    let base: string[];
    if (py) {
      apex = py[1];
      base = pointsIn(py[2]);
    } else {
      const ns = pointsIn(td![1]);
      apex = ns[0];
      base = ns.slice(1);
    }
    const perpAt = (a: string, b: string) => new RegExp(`(?:${apex}${a}|${a}${apex})\\s*vuông góc\\s*(?:với\\s*)?(?:${apex}${b}|${b}${apex})(?![A-Za-z'])`).test(text) || new RegExp(`(?:${apex}${b}|${b}${apex})\\s*vuông góc\\s*(?:với\\s*)?(?:${apex}${a}|${a}${apex})(?![A-Za-z'])`).test(text);
    // "OA, OB, OC đôi một vuông góc" hoặc ghi đủ ba cặp "OA ⊥ OB, OB ⊥ OC, OC ⊥ OA"
    const orth = base.length === 3 && (/đôi một vuông góc/.test(text) || [[0, 1], [1, 2], [0, 2]].every(([i, j]) => perpAt(base[i], base[j])));
    const regularTetra = !!td && /đều/.test(text.slice(td.index, td.index + 20) + (/tứ diện đều/.test(text) ? 'đều' : ''));
    const m = model(py ? `Hình chóp ${apex}.${base.join('')}` : `Tứ diện ${apex}${base.join('')}`, 3);
    if (orth) {
      const la = L(apex, base[0]) ?? 1.6;
      const lb = L(apex, base[1]) ?? 1.3;
      const lc = L(apex, base[2]) ?? 1.6;
      put(m, apex, [0, 0, 0]);
      put(m, base[0], [la, 0, 0]);
      put(m, base[1], [0, 0, -lb]);
      put(m, base[2], [0, lc, 0]);
      m.edges.push(...base.map((n) => [apex, n] as [string, string]), ...cycle(base));
      m.faces.push(...cycle(base).map(([p, q]) => [apex, p, q]), base);
      lift(m, [apex, base[0], base[1]], base[2]); // cạnh thứ ba luôn vuông góc mặt (apex, b0, b1)
      return m;
    }
    const regPy = !!py && (/chóp\s*(?:tam giác\s*|tứ giác\s*)?đều/.test(text) || new RegExp(`${apex}\\.${base.join('')}\\s*(?:là\\s*(?:hình\\s*)?chóp\\s*)?đều`).test(text));
    // tứ diện đều: mọi cạnh bằng nhau, đề cho cạnh nào cũng là cạnh chung
    const tetSide = regularTetra ? T.all ?? [apex, ...base].flatMap((a, i, all) => all.slice(i + 1).map((b) => L(a, b))).find((x) => x !== undefined) : undefined;
    // chóp tứ giác đều: đáy là hình vuông (đề thường không nhắc lại)
    const desc = regularTetra || (regPy && base.length === 3) ? {kind: 'tri_eq' as BaseKind} : regPy && base.length === 4 ? {kind: 'square' as BaseKind} : describeBase(text, base);
    const c = baseCoords(desc, base, L, regularTetra ? tetSide : T.all, T.angle);
    const c3 = baseTo3D(c);
    base.forEach((n) => put(m, n, c3[n]));
    const cen = centroid(base.map((n) => c3[n]));
    const baseSize = Math.max(...base.map((n) => len(sub(c3[n], cen))), 1);

    // chân đường cao
    let foot: V3 = cen;
    const perp = [...text.matchAll(/([A-Z]'?[A-Z]'?)\s*vuông góc\s*(?:với\s*)?(?:mặt phẳng\s*)?(\(?\s*(?:đáy|[A-Z]{3,5})\s*\)?|[A-Z]'?[A-Z]'?)?/g)];
    const sTo = (nm: string): string | null => {
      const sg = segOf(nm);
      return sg && sg[0] === apex && base.includes(sg[1]) ? sg[1] : sg && sg[1] === apex && base.includes(sg[0]) ? sg[0] : null;
    };
    let hit: string | null = null;
    const toBaseLines = new Set<string>();
    for (const p of perp) {
      const v = sTo(p[1]);
      if (!v) continue;
      const tgt = (p[2] ?? '').replace(/[()\s]/g, '');
      if (tgt === 'đáy' || (tgt.length >= 3 && base.every((b) => tgt.includes(b[0])) )) hit = v;
      else if (tgt.length === 2 && tgt.includes(v)) toBaseLines.add(v);
    }
    for (const v of toBaseLines) {
      // SA ⊥ AB và SA ⊥ AD: cạnh vuông với hai cạnh đáy đi qua A
      const cnt = [...text.matchAll(new RegExp(`${apex}${v}\\s*vuông góc\\s*(?:với\\s*)?[A-Z]'?[A-Z]'?`, 'g'))].length;
      if (cnt >= 2) hit = v;
    }
    const proj = /hình chiếu(?:\s*vuông góc)?\s*của\s*([A-Z]'?)\s*(?:lên|trên|xuống)\s*(?:mặt phẳng\s*)?(?:\(?\s*[A-Z]{3,5}\s*\)?|đáy)\s*(?:là|trùng với)\s*(?:trung điểm\s*(?:của\s*)?([A-Z]'?[A-Z]'?)|trọng tâm\s*(?:tam giác\s*)?([A-Z]{3})|tâm|([A-Z]'?))/.exec(text);
    // "SH ⊥ (ABCD)" với H KHÔNG phải đỉnh đáy: chân đường cao là H, vị trí theo định nghĩa của H ở mệnh đề khác ("H: tđ AB", "tâm O", "O = AC ∩ BD")
    let footName: string | null = null;
    for (const p of perp) {
      const sg = segOf(p[1]);
      const tgt = (p[2] ?? '').replace(/[()\s]/g, '');
      const other = sg ? (sg[0] === apex ? sg[1] : sg[1] === apex ? sg[0] : null) : null;
      if (other && !base.includes(other) && (tgt === 'đáy' || (tgt.length >= 3 && base.every((b) => tgt.includes(b[0]))))) footName = other;
    }
    // mặt bên nằm trong mặt phẳng vuông góc với đáy: "(SAB) ⊥ (ABCD)", "tam giác SAB đều và nằm trong mặt phẳng vuông góc với đáy"
    const BASE_PL = `(?:mặt phẳng\\s*)?(?:\\(\\s*(?:${PT}){3,5}\\s*\\)|mặt\\s*đáy|đáy)`;
    const sideM = new RegExp(`\\(\\s*((?:${PT}){3})\\s*\\)\\s*vuông góc\\s*(?:với\\s*)?${BASE_PL}`).exec(text) ?? new RegExp(`(?:tam giác|mặt bên)\\s*((?:${PT}){3})(?![A-Za-z'])[^.;]*?nằm trong mặt phẳng vuông góc\\s*(?:với\\s*)?${BASE_PL}`).exec(text);
    const sideNs = sideM ? pointsIn(sideM[1]) : [];
    const sideOn = sideNs.filter((n) => base.includes(n));
    let sideH: number | undefined;
    let sideFoot: V3 | null = null;
    if (!hit && !footName && sideNs.includes(apex) && sideOn.length === 2) {
      const [x, y] = sideOn;
      const lxy = len(sub(c3[y], c3[x]));
      const perms = [`${apex}${x}${y}`, `${apex}${y}${x}`, `${x}${apex}${y}`, `${x}${y}${apex}`, `${y}${apex}${x}`, `${y}${x}${apex}`].join('|');
      const kindOf = (w: string) => new RegExp(`(?:tam giác|mặt bên)\\s*(?:${perms})\\s*(?:là\\s*(?:một\\s*)?(?:tam giác\\s*)?)?${w}|tam giác\\s*${w}\\s*(?:${perms})`).test(text);
      const [la, lb] = [L(apex, x), L(apex, y)];
      if (kindOf('đều')) {
        sideFoot = mul(add(c3[x], c3[y]), 0.5);
        sideH = (lxy * Math.sqrt(3)) / 2;
      } else if (kindOf(`vuông cân\\s*(?:tại|ở)\\s*${apex}`)) {
        sideFoot = mul(add(c3[x], c3[y]), 0.5);
        sideH = lxy / 2;
      } else if (kindOf(`vuông\\s*(?:tại|ở)\\s*${apex}`) && la !== undefined && la < lxy) {
        // vuông tại đỉnh chóp, biết một cạnh bên: chân đường cao chia cạnh đáy theo SA² : SB²
        sideFoot = add(c3[x], mul(sub(c3[y], c3[x]), (la * la) / (lxy * lxy)));
        sideH = (la * Math.sqrt(lxy * lxy - la * la)) / lxy;
      } else if (la !== undefined && lb !== undefined && la + lb > lxy) {
        const t = (la * la - lb * lb + lxy * lxy) / (2 * lxy * lxy);
        sideFoot = add(c3[x], mul(sub(c3[y], c3[x]), t));
        sideH = Math.sqrt(Math.max(0, la * la - t * t * lxy * lxy));
      } else sideFoot = mul(add(c3[x], c3[y]), 0.5); // cân tại đỉnh chóp (hoặc không nói rõ): chân đường cao là trung điểm cạnh đáy
    }
    if (hit) {
      foot = c3[hit];
      notes.push(`${apex}${hit} vuông góc với đáy`);
    } else if (footName && pointByDefinition(text, footName, base, c3)) {
      foot = pointByDefinition(text, footName, base, c3)!;
      notes.push(`${apex}${footName} vuông góc với đáy`);
    } else if (sideFoot) {
      foot = sideFoot;
      notes.push(`mặt bên (${sideNs.join('')}) vuông góc với đáy`);
    } else if (proj && proj[1] === apex) {
      if (proj[2]) {
        const sg = segOf(proj[2]);
        if (sg && c3[sg[0]] && c3[sg[1]]) foot = mul(add(c3[sg[0]], c3[sg[1]]), 0.5);
      } else if (proj[3]) {
        foot = centroid(pointsIn(proj[3]).map((n) => c3[n]).filter(Boolean));
      } else if (proj[4] && c3[proj[4]]) foot = c3[proj[4]];
    }

    // chiều cao
    let h: number | undefined;
    const hm = /(?:chiều cao|đường cao)\s*(?:[A-Z]{2}\s*)?(?:bằng|=)\s*([^;,]+)/.exec(text);
    if (hm) h = evalLength(hm[1]) ?? undefined;
    if (h === undefined && footName) h = L(apex, footName); // "SO ⊥ (ABCD), SO = a"
    if (h === undefined && sideH !== undefined && sideH > 0) h = sideH;
    if (h === undefined && regularTetra) h = Math.sqrt(2 / 3) * (tetSide ?? 1.6);
    if (h === undefined) {
      for (const n of base) {
        const l = L(apex, n) ?? T.side;
        if (l !== undefined) {
          const dd = len(sub(foot, c3[n]));
          if (l > dd + 1e-6) {
            h = Math.sqrt(l * l - dd * dd);
            break;
          }
        }
      }
    }
    if (h === undefined) {
      const ang = /góc giữa\s*(?:cạnh\s*|đường thẳng\s*)?([A-Z]'?[A-Z]'?)\s*và\s*(?:mặt phẳng\s*)?(?:đáy|\(?[A-Z]{3,5}\)?)\s*(?:bằng|=)\s*(\d+(?:[.,]\d+)?)\s*°/.exec(text);
      const sg = ang ? segOf(ang[1]) : null;
      const v = sg ? (sg[0] === apex ? sg[1] : sg[1] === apex ? sg[0] : null) : null;
      if (ang && v && c3[v]) h = Math.tan((parseFloat(ang[2].replace(',', '.')) * Math.PI) / 180) * len(sub(foot, c3[v]));
    }
    if (h === undefined) {
      // góc giữa mặt bên (SBC) và đáy: chiều cao = khoảng cách từ chân đường cao tới BC × tan góc
      const ap = new RegExp(`góc giữa\\s*(?:hai mặt phẳng\\s*)?(?:mặt phẳng\\s*|mặt bên\\s*)?\\(\\s*((?:${PT}){3})\\s*\\)\\s*và\\s*(?:mặt phẳng\\s*)?(?:\\(\\s*(?:${PT}){3,5}\\s*\\)|mặt\\s*đáy|đáy)\\s*(?:bằng|=)\\s*(\\d+(?:[.,]\\d+)?)\\s*°`).exec(text);
      const on = ap ? pointsIn(ap[1]).filter((n) => base.includes(n)) : [];
      if (ap && pointsIn(ap[1]).includes(apex) && on.length === 2) {
        const [X, Y] = [c3[on[0]], c3[on[1]]];
        const dist = len(cross(sub(Y, X), sub(foot, X))) / len(sub(Y, X));
        if (dist > 1e-9) h = Math.tan((parseFloat(ap[2].replace(',', '.')) * Math.PI) / 180) * dist;
      }
    }
    const hh = Math.min(Math.max(h ?? baseSize * 1.35, 0.3), baseSize * 4);
    put(m, apex, add(foot, [0, hh, 0]));
    m.edges.push(...cycle(base), ...base.map((n) => [apex, n] as [string, string]));
    m.faces.push(base, ...cycle(base).map(([p, q]) => [apex, p, q]));
    lift(m, base, apex);
    if (regularTetra) m.defs.set(apex, {...(m.defs.get(apex) as Extract<GeoDef, {k: 'aff'}>), lock: true}); // tứ diện đều: chiều cao theo cạnh
    // mặt bên ⊥ đáy / hình chiếu của đỉnh là trung điểm…: kẻ luôn đường cao SH (H chưa có trong đề thì đặt tên H, có rồi thì chữ khác chưa dùng)
    if (!hit && !footName && (sideFoot || (proj && proj[1] === apex)) && !base.some((n) => near(c3[n], foot))) {
      // tên đề đã đặt cho đúng điểm ấy ("H: tđ AB", "hình chiếu của S … là H")
      const byDef = [...new Set(text.match(/(?<![\p{L}'])[A-Z](?![\p{L}'])/gu) ?? [])].find((c) => c !== apex && !base.includes(c) && near(pointByDefinition(expandRespectively(text), c, base, c3) ?? [NaN, NaN, NaN], foot));
      const named = byDef ?? (proj?.[4] && proj[1] === apex && !base.includes(proj[4]) ? proj[4] : null);
      const hn = named ?? [...'HKIJ'].find((c) => !new RegExp(`(?<![\\p{L}])${c}(?![\\p{L}])|(?<![\\p{L}'])(?:[A-Z]'?)*${c}(?:[A-Z]'?)*(?![\\p{L}'])`, 'u').test(text));
      if (hn) {
        put(m, hn, foot);
        m.marks.add(hn);
        m.defs.set(hn, {k: 'fpl', p: apex, a: base[0], b: base[1], c: base[2]});
        m.aux.push([apex, hn]);
        m.auxPart.push(0);
        // chân đường cao nằm trên cạnh đáy (mặt bên ⊥ đáy): nối hai đầu cạnh đó qua H là cạnh có sẵn; nằm trong đáy thì không cần thêm
        notes.push(`đường cao ${apex}${hn}`);
      }
    }
    return m;
  }

  // ---- tứ giác nội tiếp: "Cho tứ giác ABCD nội tiếp đường tròn (O)"
  const cyc = /[Tt]ứ giác\s*([A-Z]{4})\s*nội tiếp/.exec(text);
  // chỉ khi tứ giác nội tiếp là hình gốc: "Chứng minh tứ giác BCEF nội tiếp" sau một tam giác là điều cần chứng minh
  if (cyc && !/chứng minh|cm rằng|tam giác\s*[A-Z]{3}/i.test(text.slice(0, cyc.index))) {
    const names = pointsIn(cyc[1]);
    const O = /đường tròn\s*\(\s*([A-Z]'?)/u.exec(text)?.[1] ?? 'O';
    const R = 3.2;
    // cung AB = 40°, BC = 70°, CD = 200°, DA = 50°: ∠ADC = 55° > ∠DCB = 45° (đề hay gặp), ∠A = 135°, ∠B = 125° nên điểm trong tứ giác (P…) còn chỗ rộng
    const arcs = [40, 70, 200, 50];
    const m = model(`Tứ giác ${names.join('')} nội tiếp đường tròn (${O})`, 2);
    let a = 60;
    // đề cho đường kính (vd. "nội tiếp đường tròn tâm O đường kính AD"): hai đầu đường kính đối nhau, các đỉnh còn lại đặt hợp lí
    const diaM = /đường kính\s*([A-Z])([A-Z])(?![A-Za-z'])/u.exec(text);
    const di = diaM ? [names.indexOf(diaM[1]), names.indexOf(diaM[2])] : [-1, -1];
    let ang4: number[] | null = null;
    if (di[0] >= 0 && di[1] >= 0) {
      ang4 = [0, 0, 0, 0];
      const [a1, a2] = (di[1] - di[0] + 4) % 4 === 1 ? [di[0], di[1]] : (di[0] - di[1] + 4) % 4 === 1 ? [di[1], di[0]] : [-1, -1];
      if (a1 >= 0) {
        // hai đầu kề nhau (là một cạnh): a1 ở 0°, a2 ở 180°, hai đỉnh còn lại ở nửa trên
        ang4[a1] = 0;
        ang4[a2] = 180;
        ang4[(a2 + 1) % 4] = 148;
        ang4[(a2 + 2) % 4] = 62;
      } else {
        ang4[di[0]] = 180;
        ang4[di[1]] = 0;
        const rest = [0, 1, 2, 3].filter((i) => i !== di[0] && i !== di[1]);
        ang4[rest[0]] = 235;
        ang4[rest[1]] = 100;
      }
    }
    names.forEach((n, i) => {
      const th = ang4 ? ang4[i] : a;
      put(m, n, [R * Math.cos((th * Math.PI) / 180), R * Math.sin((th * Math.PI) / 180), 0]);
      a += arcs[i];
    });
    m.edges.push(...cycle(names));
    put(m, O, [0, 0, 0]);
    m.marks.add(O);
    m.defs.set(O, {k: 'calc', f: 'circum', n: names.slice(0, 3)});
    m.circles.push({center: [0, 0, 0], normal: [0, 0, 1], r: R, part: 0, label: `đường tròn (${O})`, of: {f: 'circum', n: names.slice(0, 3)}});
    return m;
  }

  // ---- tam giác / tứ giác phẳng
  const quad = /(hình vuông|hình chữ nhật|hình bình hành|hình thoi|hình thang(?: vuông| cân)?)\s*([A-Z]{4})/.exec(text);
  const tri = /tam giác\s*(?:nhọn|tù|thường|bất kỳ|đều|cân|vuông cân|vuông)?\s*([A-Z]{3})(?![A-Z])/.exec(text);
  const circFirst = (() => {
    const c0 = /(?:^|[.;]\s*)(?:[Cc]ho\s*)?(?:nửa\s*)?(?:đường tròn|\(\s*[A-Z]'?\s*[;,)])/u.exec(text);
    const qi = quad?.index ?? Infinity;
    const ti = tri?.index ?? Infinity;
    return !!c0 && c0.index < Math.min(qi, ti) && (c0.index < 3 || (!tri && /(?:Vẽ|vẽ|Dựng|dựng)\s*$/u.test(text.slice(0, qi))));
  })();
  if ((quad || tri) && !circFirst) {
    // đề nhắc cả tam giác lẫn tứ giác: hình ĐẦU TIÊN trong đề là hình chính ("Cho tam giác ABC … Cho hình vuông ABCD" thì vẽ tam giác)
    const useQuad = !!quad && (!tri || quad.index <= tri.index);
    const names = pointsIn(useQuad ? quad![2] : tri![1]);
    const desc: BaseDesc = useQuad
      ? {kind: ({'hình vuông': 'square', 'hình chữ nhật': 'rect', 'hình bình hành': 'para', 'hình thoi': 'rhombus', 'hình thang': 'trap', 'hình thang vuông': 'trap_right', 'hình thang cân': 'trap_iso'} as Record<string, BaseKind>)[quad![1]], text}
      : obtuseAt(text, tri![1])
        ? {kind: 'tri_obtuse', at: obtuseAt(text, tri![1])!}
        : describeBase(text, names);
    const noLengths = [0, 1, 2].every((i) => L(names[i], names[(i + 1) % 3]) === undefined);
    const c =
      (!useQuad && triangleByAngles(text, names, desc, L)) ||
      (!useQuad && desc.kind === 'tri' && noLengths && triangleByOrder(text, names)) ||
      baseCoords(desc, names, L, T.all, T.angle);
    // tam giác vuông, đề so sánh hai cạnh góc vuông ("vuông tại A (AB < AC)") mà hình mặc định ngược thứ tự: đổi độ dài hai cạnh ấy
    if (!useQuad && desc.kind === 'tri_right' && !desc.iso && noLengths) {
      const r0 = desc.at && names.includes(desc.at) ? desc.at : names[0];
      const [v1, v2] = names.filter((n) => n !== r0);
      const d2 = (a: string, b: string) => Math.hypot(c[a][0] - c[b][0], c[a][1] - c[b][1]);
      for (const mm of text.matchAll(/(?<![A-Z'])([A-Z]{2})\s*([<>])\s*(?=([A-Z]{2})(?![A-Z']))/g)) {
        const [lo, hi] = mm[2] === '<' ? [mm[1], mm[3]] : [mm[3], mm[1]];
        const leg = (sg: string) => (sg.includes(r0) ? [v1, v2].find((v) => sg.includes(v)) : undefined);
        const [a, b] = [leg(lo), leg(hi)];
        if (a && b && a !== b && d2(r0, a) >= d2(r0, b)) [c[a], c[b]] = [[c[a][0] ? d2(r0, b) : 0, c[a][1] ? d2(r0, b) : 0], [c[b][0] ? d2(r0, a) : 0, c[b][1] ? d2(r0, a) : 0]];
      }
    }
    const m = model(useQuad ? `${quad![1][0].toUpperCase()}${quad![1].slice(1)} ${names.join('')}` : triangleTitle(names.join(''), desc), 2);
    names.forEach((n) => put(m, n, [c[n][0], c[n][1], 0]));
    m.edges.push(...cycle(names));
    return m;
  }
  // ---- tứ giác thường, ngũ/lục/thất/bát giác (đều hoặc không): "ngũ giác ABCDE" (nét vẽ tay kèm tọa độ), "lục giác đều ABCDEF"
  const pg = /(tứ giác|ngũ giác|lục giác|thất giác|bát giác|đa giác)(\s*đều)?\s*((?:[A-Z]){4,8})(?![A-Z'])/u.exec(text);
  if (pg && !circFirst && !/nội tiếp/.test(text.slice(pg.index, pg.index + 40))) {
    const names = pointsIn(pg[3]);
    const m = model(`${pg[1][0].toUpperCase()}${pg[1].slice(1)}${pg[2] ?? ''} ${names.join('')}`, 2);
    // tứ giác thường: lồi, không có cạnh song song; n ≥ 5: đa giác đều (tọa độ người vẽ, nếu có, sẽ đặt lại sau)
    const c: Record<string, P2> =
      names.length === 4
        ? Object.fromEntries(names.map((n, i) => [n, ([[0, 0], [3.2, -0.3], [3.6, 2.1], [0.6, 2.5]] as P2[])[i]]))
        : Object.fromEntries(names.map((n, i) => [n, [2 * Math.cos(-Math.PI / 2 - Math.PI / names.length + (2 * Math.PI * i) / names.length), 2 * Math.sin(-Math.PI / 2 - Math.PI / names.length + (2 * Math.PI * i) / names.length)] as P2]));
    names.forEach((n) => put(m, n, [c[n][0], c[n][1], 0]));
    m.edges.push(...cycle(names));
    return m;
  }

  // ---- đề chỉ có đường tròn hoặc đoạn thẳng: "Cho đường tròn (O; R)", "nửa đường tròn tâm O đường kính AB", "Cho đoạn thẳng AB = 6 cm"
  const circ =
    /(?:đường tròn|nửa)\s*(?:tâm\s*(?:\(\s*([A-Z]'?)\s*[^)]*\)|([A-Z]'?)(?![A-Za-z']))|\(\s*([A-Z]'?)\s*(?:[;,]\s*(?:R\s*=\s*)?[\dR.,√a/*+-]*\s*)?\))/u.exec(text) ??
    (/đường tròn|cát tuyến|tiếp tuyến|dây|đường kính|bán kính/.test(text) || /^\s*(?:cho\s*)?\(\s*[A-Z]'?\s*[;,)]/iu.test(text) ? /(?<![A-Za-z'])\(\s*([A-Z])\s*(?:[;,]\s*(?:[Rr]\s*=\s*)?[\dRr.,√a/*+-]*\s*)?\)/u.exec(text) : null);
  const seg = /đoạn(?: thẳng)?\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(text);
  const hasCoords = parseCoords(text).size >= 2; // có tọa độ thì để nhánh tọa độ xử lý
  /** độ dài vẽ một tia gốc O: đủ dài cho mọi điểm cho bằng số trên nó ("OA = 3cm, OB = 5cm") */
  const rayLen = (o: string) => Math.max(4, 1.3 * Math.max(0, ...[...text.matchAll(new RegExp(`(?<![A-Za-z'])(?:${o}[A-Z]'?|[A-Z]'?${o})\\s*=\\s*(\\d+(?:[.,]\\d+)?)`, 'gu'))].map((k) => parseFloat(k[1].replace(',', '.')))));
  // ---- GÓC (lớp 6–7) là hình gốc khi đề mở đầu bằng nó: "Cho góc xOy" (tia chữ thường đã thành điểm phụ, xem angleRays), "góc nhọn BAC", "góc xOy = 50°"
  const ang = /(?<![\p{L}])góc\s+(nhọn\s+|tù\s+|vuông\s+)?([A-Z]'?)([A-Z]'?)([A-Z]'?)(?![A-Za-z'])(?:\s*(?:=|bằng)\s*(\d+(?:[.,]\d+)?)\s*°)?/u.exec(text);
  if (ang && ang.index <= 24 && !hasCoords && (!circ || ang.index < circ.index) && (!seg || ang.index < seg.index)) {
    const [, kind, a, o, b, deg0] = ang;
    const deg = deg0 ? parseFloat(deg0.replace(',', '.')) : /tù/u.test(kind ?? '') ? 125 : /vuông/u.test(kind ?? '') ? 90 : 62;
    const th = (Math.min(Math.max(deg, 5), 175) * Math.PI) / 180;
    const m = model(`Góc ${a}${o}${b}`, 2);
    const R = rayLen(o);
    put(m, o, [0, 0, 0]);
    put(m, a, [R, 0, 0]);
    put(m, b, [R * Math.cos(th), R * Math.sin(th), 0]);
    m.edges.push([o, a], [o, b]);
    return m;
  }
  // ---- TIA (lớp 6): "Trên tia Ox lấy hai điểm A, B", "Cho hai tia đối nhau Ox, Ox'", "Cho hai tia Ox, Oy"
  const rays = /^\s*(?:cho\s+)?(?:trên\s+)?(?:hai\s+)?tia\s+(đối nhau\s+)?([A-Z]'?)([A-Z]'?)(?![A-Za-z'])(?:\s*(?:,|và)\s*(?:tia\s+)?\2([A-Z]'?)(?![A-Za-z'])(\s*(?:là hai tia\s*)?đối nhau)?)?/iu.exec(text);
  if (rays && !hasCoords && !circ && !seg) {
    const [, opp1, o, a, b, opp2] = rays;
    const R = rayLen(o);
    const m = model(`Tia ${o}${a}${b ? `, ${o}${b}` : ''}`, 2);
    put(m, o, b ? [0, 0, 0] : [-R * 0.1, 0, 0]);
    put(m, a, [R, 0, 0]);
    m.edges.push([o, a]);
    if (b) {
      const th = opp1 || opp2 ? Math.PI : (62 * Math.PI) / 180;
      put(m, b, [R * Math.cos(th), R * Math.sin(th), 0]);
      m.edges.push([o, b]);
    }
    return m;
  }
  if (circ && !hasCoords && (!seg || circ.index < seg.index)) {
    // "đường tròn (C) tâm I(1;2)": (C) là tên đường tròn, tâm là I
    const O0 = circ[1] ?? circ[2] ?? circ[3];
    const O = new RegExp(`\\(\\s*${O0}\\s*\\)\\s*,?\\s*(?:có\\s*)?tâm\\s*(?:là\\s*)?([A-Z]'?)(?![A-Za-z'])`, 'u').exec(text)?.[1] ?? O0;
    // đường kính của CHÍNH đường tròn đề cho ("(O) đường kính AB", "nửa đường tròn tâm O đường kính AB"); "kẻ đường kính AK" về sau là điểm dựng thêm
    const dia =
      /(?:đường tròn|nửa)\s*(?:tâm\s*)?(?:\(\s*[A-Z]'?\s*(?:[;,][^)]*)?\)|[A-Z]'?)\s*,?\s*(?:có\s*)?(?:bán kính\s*[^,.;]*?\s*)?đường kính\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(text) ??
      /(?:đường tròn|nửa)\s*(?:tâm\s*)?(?:\(\s*[A-Z]'?\s*(?:[;,][^)]*)?\)|[A-Z]'?)\s*,?\s*bán kính\s*([A-Z]'?)([A-Z]'?)\s*=\s*2\s*[Rr](?![\p{L}])/u.exec(text) ??
      /(?:^|[:.;]\s*)(?:[Cc]ho\s*)?\(\s*[A-Z]'?\s*(?:[;,][^)]*)?\)\s*,?\s*đường kính\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(text);
    const rm = /(?:(?:bán kính|(?<![A-Za-z])R)\s*(?:=|bằng)\s*|bán kính\s+(?=\d))([\d.,√a/()*+-]+)/u.exec(text) ?? new RegExp(`\\(\\s*${O}\\s*[;,]\\s*(\\d+(?:[.,]\\d+)?)\\s*\\)`, 'u').exec(text);
    const dk = dia ? null : /đường kính\s*(?:=|bằng|là|dài)?\s*(\d+(?:[.,]\d+)?)/u.exec(text);
    const R = (rm ? evalLength(rm[1].replace(/[.,]+$/, '')) : null) ?? (dk ? evalLength(dk[1])! / 2 : null) ?? (dia ? (L(dia[1], dia[2]) ?? 2) / 2 : 1);
    const m = model(`Đường tròn tâm ${O}`, 2);
    put(m, O, [0, 0, 0]);
    m.marks.add(O);
    if (dia) {
      put(m, dia[1], [-R, 0, 0]);
      put(m, dia[2], [R, 0, 0]);
      m.edges.push([dia[1], dia[2]]);
    }
    if (dia) {
      // tâm là trung điểm đường kính, đường tròn theo đường kính: kéo đầu mút thì cả hình theo
      m.defs.set(O, {k: 'calc', f: 'mid', n: [dia[1], dia[2]]});
      const semi = /nửa\s*(?:đường tròn)?/.test(text);
      m.circles.push({center: [0, 0, 0], normal: [0, 0, 1], r: R, part: 0, label: `${semi ? 'nửa ' : ''}đường tròn tâm ${O}`, own: true, of: {f: semi ? 'semi' : 'diam', n: semi ? [dia[2], dia[1]] : [dia[1], dia[2]]}, ...(semi ? {arc: {from: [R, 0, 0] as V3, span: Math.PI}} : {})});
    } else m.circles.push({center: [0, 0, 0], normal: [0, 0, 1], r: R, part: 0, label: `đường tròn tâm ${O}`, own: true});
    const out = /(?:(?:[Tt]ừ|[Qq]ua)\s*(?:một\s*)?(?:điểm\s*)?|(?<![A-Za-z'])(?:điểm\s*)?)([A-Z]'?)\s*(?:là một điểm\s*)?(?:cố định\s*)?(?:nằm\s*|ở\s*)?(?:bên\s*)?ngoài/u.exec(text);
    if (out && !m.pts.has(out[1])) {
      // "OA = 2R": đúng khoảng cách tới tâm (mặc định ≈ 2,42R)
      const kd = new RegExp(`(?:${O}${out[1]}|${out[1]}${O})\\s*=\\s*(\\d+(?:[.,]\\d+)?)?\\s*[Rr](?![A-Za-z'])`).exec(text);
      const f = kd ? parseFloat((kd[1] ?? '1').replace(',', '.')) / Math.hypot(2.1, 1.2) : 1;
      put(m, out[1], [2.1 * R * f, 1.2 * R * f, 0]);
      m.marks.add(out[1]);
    }
    return m;
  }
  if (seg && !hasCoords) {
    const m = model(`Đoạn thẳng ${seg[1]}${seg[2]}`, 2);
    put(m, seg[1], [0, 0, 0]);
    put(m, seg[2], [L(seg[1], seg[2]) ?? T.all ?? 4, 0, 0]);
    m.edges.push([seg[1], seg[2]]);
    return m;
  }
  return null;
}

// ------------------------------------------------------------------ điểm phụ, đường phụ
export const lineIntersect = (p1: V3, p2: V3, p3: V3, p4: V3): V3 | null => {
  const d1 = sub(p2, p1);
  const d2 = sub(p4, p3);
  const n = cross(d1, d2);
  const nn = dot(n, n);
  if (nn < 1e-12) return null;
  const w = sub(p3, p1);
  if (Math.abs(dot(w, n)) > 1e-6 * Math.sqrt(nn) * Math.max(1, len(w))) return null; // chéo nhau
  const t = dot(cross(w, d2), n) / nn;
  return add(p1, mul(d1, t));
};
const planeOf = (a: V3, b: V3, c: V3): {n: V3; d: number} | null => {
  const n = cross(sub(b, a), sub(c, a));
  const l = len(n);
  if (l < 1e-9) return null;
  const nn = mul(n, 1 / l);
  return {n: nn, d: dot(nn, a)};
};
const footOnLine = (p: V3, a: V3, b: V3): V3 => {
  const d = sub(b, a);
  return add(a, mul(d, dot(sub(p, a), d) / dot(d, d)));
};
const footOnPlane = (p: V3, pl: {n: V3; d: number}): V3 => sub(p, mul(pl.n, dot(pl.n, p) - pl.d));

/**
 * "Gọi M, N lần lượt là trung điểm của AB và CC'" → "M là trung điểm AB; N là trung điểm CC'"
 * ", sao cho" được gộp vào câu trước (không bị tách ở dấu phẩy).
 */
export function expandRespectively(text: string): string {
  // "các đường cao AD, BE, CF cắt nhau tại H" → từng đường cao + "H là trực tâm" (dấu phẩy sẽ tách mất danh sách)
  const t = text
    .replace(/,\s*(?=sao cho)/g, ' ')
    .replace(/(tiếp tuyến\s*[A-Z]'?[A-Z]'?)\s*(?:,|và)\s*(?=[A-Z]'?[A-Z]'?)/gu, '$1 ')
    .replace(/(?:các\s*)?(đường cao|trung tuyến)\s*((?:[A-Z]'?[A-Z]'?\s*(?:,|và)\s*)+[A-Z]'?[A-Z]'?)(?:\s*cắt nhau\s*(?:tại|ở)\s*([A-Z]'?))?/gu, (_w, kind: string, list: string, pt: string | undefined) => {
      const segs = list.match(/[A-Z]'?[A-Z]'?/g) ?? [];
      return [...segs.map((s) => `${kind} ${s}`), ...(pt ? [`${pt} là ${kind === 'đường cao' ? 'trực tâm' : 'trọng tâm'}`] : [])].join('; ');
    });
  const re =/(?<![A-Za-z'\d])((?:[A-Z]'?\s*(?:,|và)\s*)+[A-Z]'?)\s*(?:lần lượt\s*)?(là|thuộc)\s*(trung điểm|trọng tâm|các cạnh|cạnh|đoạn thẳng|đoạn)?\s*(?:của\s*)?([^;.\n]*)/gu;
  return t.replace(re, (whole, namesRaw: string, rel: string, what: string | undefined, rest: string) => {
    const names = namesRaw.match(/[A-Z]'?/g) ?? [];
    if (rel === 'là' && !what) return whole;
    const objs = rest.replace(/^(?:hai|các)?\s*(?:đoạn thẳng|đoạn|cạnh|dây cung|dây)?\s*/, '').split(/\s*(?:,|và)\s*/).map((s) => s.replace(/^(?:đoạn thẳng|đoạn|cạnh|dây cung|dây)\s*/, '').trim()).filter(Boolean);
    if (names.length < 2 || objs.length !== names.length) return whole;
    const relation = rel === 'thuộc' ? 'thuộc' : what === 'trọng tâm' ? 'là trọng tâm' : 'là trung điểm';
    return names.map((n, i) => `${n} ${relation} ${objs[i]}`).join('; ');
  });
}

/** Vị trí t ∈ (0,1) của điểm M trên đoạn XY (từ X) theo "sao cho SM = 2MA", "AM = 2/3 AB"…; null nếu không có/không hiểu. */
export function ratioOnSegment(clause: string, X: string, Y: string, M: string, anywhere = false): number | null {
  if (anywhere) {
    // đẳng thức đứng riêng ("M ∈ AA'; AM = 2MA'"): xét mọi đẳng thức giữa hai đoạn, chỉ nhận cái nói về chính M trên XY
    for (const eq of clause.matchAll(/(?<![A-Za-z'])[A-Z]'?[A-Z]'?\s*=\s*(?:\(?\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)?\s*\)?)?\s*\*?\s*[A-Z]'?[A-Z]'?(?![A-Za-z'])/g)) {
      const t = ratioOnSegment(`sao cho ${eq[0]}`, X, Y, M);
      if (t !== null) return t;
    }
    return null;
  }
  const mm = /sao cho\s*([A-Z]'?[A-Z]'?)\s*=\s*(\(?\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)?\s*\)?)?\s*\*?\s*([A-Z]'?[A-Z]'?)/.exec(clause);
  if (!mm) return null;
  let c = 1;
  if (mm[2]) {
    const raw = mm[2].replace(/[()\s]/g, '').replace(/,/g, '.');
    const parts = raw.split('/').map(parseFloat);
    c = parts.length === 2 ? parts[0] / parts[1] : parts[0];
  }
  if (!(c > 0) || !Number.isFinite(c)) return null;
  const kind = (tok: string): 'whole' | 'p1' | 'p2' | null => {
    const ns = pointsIn(tok);
    if (ns.length !== 2) return null;
    const has2 = (a: string, b: string) => (ns[0] === a && ns[1] === b) || (ns[0] === b && ns[1] === a);
    if (has2(X, Y)) return 'whole';
    if (has2(X, M)) return 'p1';
    if (has2(M, Y)) return 'p2';
    return null;
  };
  const L = kind(mm[1]);
  const R = kind(mm[3]);
  if (!L || !R || L === R) return null;
  let t: number | null = null;
  if (R === 'whole') t = L === 'p1' ? c : 1 - c;
  else if (L === 'whole') t = R === 'p1' ? 1 / c : 1 - 1 / c;
  else if (L === 'p1' && R === 'p2') t = c / (1 + c);
  else if (L === 'p2' && R === 'p1') t = 1 / (1 + c);
  return t !== null && t > 0.01 && t < 0.99 ? t : null;
}

/** Các giao điểm của mặt phẳng qua ba điểm `plane` với các cạnh, đã sắp theo vòng quanh tâm; null nếu không cắt thành đa giác. */
export function sectionHits(edges: [string, string][], P: (n: string) => V3 | undefined, plane: string[]): V3[] | null {
  const [a, b, c] = plane.slice(0, 3).map(P);
  if (!a || !b || !c) return null;
  const pl = planeOf(a, b, c);
  if (!pl) return null;
  const hits: V3[] = [];
  const push = (p: V3) => {
    if (!hits.some((q) => near(p, q))) hits.push(p);
  };
  for (const [u, v] of edges) {
    const pu = P(u);
    const pv2 = P(v);
    if (!pu || !pv2) continue;
    const du = dot(pl.n, pu) - pl.d;
    const dv = dot(pl.n, pv2) - pl.d;
    if (Math.abs(du) < 1e-7) push(pu);
    if (Math.abs(dv) < 1e-7) push(pv2);
    if (du * dv < -1e-12) push(add(pu, mul(sub(pv2, pu), du / (du - dv))));
  }
  if (hits.length < 3) return null;
  const cen = centroid(hits);
  const e1 = norm(sub(hits[0], cen));
  const e2 = cross(pl.n, e1);
  return hits.sort((p, q) => Math.atan2(dot(sub(p, cen), e2), dot(sub(p, cen), e1)) - Math.atan2(dot(sub(q, cen), e2), dot(sub(q, cen), e1)));
}

/**
 * Câu nói về tiếp tuyến bị tách sai ở dấu phẩy và chữ "và" → đưa về dạng một mệnh đề:
 * "tiếp tuyến … tại B và C cắt AD lần lượt tại E và G" → "E là giao tiếp tuyến tại B với AD; G là …";
 */
export function expandCircleTalk(t: string): string {
  return t
    .replace(/\(\s*[A-Z]'?\s*khác[^)]*\)/gu, ' ')
    // "đường tròn (O) đi qua (ba điểm) A, B, C": đường tròn ngoại tiếp ABC, tâm O
    .replace(/đường tròn\s*\(\s*([A-Z]'?)\s*\)\s*(?:đi\s*)?qua\s*(?:ba\s*điểm\s*)?([A-Z]'?)\s*,\s*([A-Z]'?)\s*(?:,|và)\s*([A-Z]'?)(?![A-Za-z'(])/gu, '$1 là tâm đường tròn ngoại tiếp tam giác $2$3$4')
    .replace(/(?:[Cc]ác\s*)?tiếp tuyến\s*(?:với|của)?\s*(?:đường tròn\s*\(\s*[A-Z]'?\s*\)\s*)?tại\s*(?:các\s*)?(?:điểm\s*)?([A-Z]'?)\s*(?:,|và)\s*([A-Z]'?)\s*cắt\s*(?:đường thẳng\s*)?([A-Z]'?[A-Z]'?)\s*(?:theo thứ tự|lần lượt)?\s*tại\s*([A-Z]'?)\s*(?:,|và)\s*([A-Z]'?)(?![A-Za-z'])/gu, '$4 là giao tiếp tuyến tại $1 với $3; $5 là giao tiếp tuyến tại $2 với $3')
    .replace(/tiếp tuyến\s*(?:với|của)?\s*(?:đường tròn\s*\(\s*[A-Z]'?\s*\)\s*)?tại\s*(?:điểm\s*)?([A-Z]'?)\s*cắt\s*(?:đường thẳng\s*)?([A-Z]'?[A-Z]'?)\s*tại\s*([A-Z]'?)(?![A-Za-z'])/gu, '$3 là giao tiếp tuyến tại $1 với $2');
}

/**
 * "Tam giác ABC, MN // BC" (thói quen tóm tắt đề Ta-lét) không nói M, N nằm đâu: hiểu như sách, M ∈ AB, N ∈ AC (điểm đứng trước ứng với đầu
 * đứng trước của cạnh song song). Một điểm đã có chỗ trên một cạnh ("M là trung điểm AB, MN // BC") thì điểm kia nằm cạnh còn lại.
 * Không đụng tới đoạn có đầu mút là đỉnh tam giác ("AD // BC") hay điểm đã được đặt chỗ khác (giao điểm, chân đường cao…).
 */
export function inferParallelSides(t: string): string {
  const tris = [...t.matchAll(/tam giác\s*([A-Z]'?)([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/g)].map((x) => [x[1], x[2], x[3]]);
  if (!tris.length) return t;
  const extra: string[] = [];
  const placed = (p: string) =>
    new RegExp(`(?<![A-Za-z'])${p}(?![A-Za-z'])\\s*(?:thuộc|là|nằm|:|=)|(?:tại|=|là)\\s*\\{?${p}\\}?(?![A-Za-z'])|(?:lấy|cho|có)\\s*(?:điểm\\s*)?${p}(?![A-Za-z'])`).test(t) ||
    extra.some((e) => e.startsWith(`${p} `));
  const onSide = (p: string, a: string, b: string) => new RegExp(`(?<![A-Za-z'])${p}\\s*(?:thuộc|là trung điểm(?: của)?|nằm trên)\\s*(?:cạnh\\s*|đoạn(?: thẳng)?\\s*)?(?:${a}${b}|${b}${a})(?![A-Za-z'])`).test(t);
  for (const mm of t.matchAll(/(?<![A-Za-z'])([A-Z]'?)([A-Z]'?)\s*song song\s*(?:với\s*)?([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/g)) {
    const [, x, y, z, w] = mm;
    const tri = tris.find((v) => v.includes(z) && v.includes(w));
    if (!tri || x === y || tri.includes(x) || tri.includes(y)) continue;
    const v = tri.find((q) => q !== z && q !== w)!;
    // điểm đã dùng trong đoạn khác của đề (VD "BD ⊥ AC" rồi KL "DE // BC") là đã có chỗ: không đặt lại lên cạnh
    const inOther = (p: string) => [...t.matchAll(/(?<![A-Za-z'])((?:[A-Z]'?){2,4})(?![A-Za-z'])/g)].some((q) => q[1] !== x + y && q[1] !== y + x && !tris.some((v) => v.join('') === q[1]) && q[1].replace(/'/g, '').includes(p.replace(/'/g, '')) && (p.endsWith("'") || !q[1].includes(p + "'")));
    const px = placed(x) || inOther(x);
    const py = placed(y) || inOther(y);
    if (!px && !py) extra.push(`${x} thuộc ${v}${z}`, `${y} thuộc ${v}${w}`);
    else if (px && !py) {
      if (onSide(x, v, z)) extra.push(`${y} thuộc ${v}${w}`);
      else if (onSide(x, v, w)) extra.push(`${y} thuộc ${v}${z}`);
    } else if (py && !px) {
      if (onSide(y, v, w)) extra.push(`${x} thuộc ${v}${z}`);
      else if (onSide(y, v, z)) extra.push(`${x} thuộc ${v}${w}`);
    }
  }
  return extra.length ? `${t}; ${extra.join('; ')}` : t;
}

function addExtras(m: Model, text0: string): void {
  // câu mới bắt đầu bằng chữ hoa ngay sau dấu chấm ("…CC'.Tìm giao điểm…") phải tách câu; "S.ABCD" (chữ hoa liền chữ hoa) thì giữ nguyên
  const text0b = expandRespectively(expandCircleTalk(expandLore(expandTangentLore(expandPhrasing(text0)))).replace(/([A-Za-z0-9')])\.([A-ZĐ][a-zà-ỹ])/g, '$1; $2').replace(/giao điểm của\s+hai\s+đường\s+thẳng\s*([A-Z]'?[A-Z]'?)\s+và\s+([A-Z]'?[A-Z]'?)/g, '$1 giao $2'));
  const text = inferParallelSides(text0b);
  const P = (n: string) => m.pts.get(n);
  const has = (n: string) => m.pts.has(n);
  // dấu ";" trong ngoặc ("đường tròn (O; 2)", tọa độ "M(4;0)") không tách mệnh đề: đổi thành "," liền số (dấu phẩy trước chữ số không tách)
  const clauses = text
    .replace(/\([^()]*\)/g, (g) => g.replace(/\s*;\s*/g, ','))
    .split(/[;\n]|,(?!\d)|\.(?![A-Z]|\d)|\s+và\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const addAux = (a: string, b: string) => {
    if (a === b || !has(a) || !has(b)) return;
    const k = key2(a, b);
    if (m.edges.some(([p, q]) => key2(p, q) === k) || m.aux.some(([p, q]) => key2(p, q) === k)) return;
    m.aux.push([a, b]);
    m.auxPart.push(m.cur);
  };
  const define = (name: string, p: V3, note: string) => {
    if (has(name)) return;
    for (const [other, q] of m.pts) {
      // điểm ẩn tên (trung điểm phụ của đường trung trực "#mBC", tâm phụ…) không nuốt mất điểm có tên đặt đúng chỗ đó
      if (other.startsWith('#')) continue;
      if (near(p, q)) {
        if (!(m.merged.get(other) ?? []).includes(name)) m.merged.set(other, [...(m.merged.get(other) ?? []), name]);
        m.mergedPart.set(name, m.cur);
        m.notes.push(`${name} trùng ${other}`);
        return;
      }
    }
    m.pts.set(name, p);
    m.order.push(name);
    m.marks.add(name);
    m.ptPart.set(name, m.cur);
    m.notes.push(note);
  };
  /** gắn công thức cho điểm vừa tạo (không gắn nếu điểm bị gộp vào điểm có sẵn) để nó tự theo khi kéo điểm gốc */
  const setDef = (name: string, d: GeoDef) => {
    // hình không gian: chỉ các công thức đúng trong 3D (các công thức đường tròn/quay tính trong mặt phẳng Oxy)
    if ((m.dim === 2 || SOLID_DEFS.has(d.k)) && m.pts.has(name) && !m.defs.has(name)) m.defs.set(name, d);
  };

  // ---- yêu cầu bằng lời trên hình đang có: đường tròn ngoại/nội tiếp, đường tròn đường kính, tâm, trực tâm, trung tuyến, phân giác
  const basePoly = (): string[] | null => {
    if (m.faces.length > 0) return m.faces[0].length === 3 || m.faces[0].length === 4 ? m.faces[0] : null;
    const base = new Set(m.edges.flat());
    const ns = m.order.filter((n) => base.has(n));
    return ns.length === 3 || ns.length === 4 ? ns : null;
  };
  const polyFor = (c: string): string[] | null => {
    const tri = /tam giác\s*((?:[A-Z]'?){3})(?![A-Za-z'])/.exec(c);
    if (tri) return pointsIn(tri[1]);
    const par = /\(\s*((?:[A-Z]'?){3,4})\s*\)/.exec(c);
    if (par) return pointsIn(par[1]);
    const quad = /(?:hình\s*[\p{L}\s]*?|đáy|tứ giác)\s*((?:[A-Z]'?){4})(?![A-Za-z'])/u.exec(c);
    if (quad) return pointsIn(quad[1]);
    return basePoly();
  };
  const normalOf = (ns: string[]): V3 => {
    const pl = ns.length >= 3 && ns.every(has) ? planeOf(P(ns[0])!, P(ns[1])!, P(ns[2])!) : null;
    return pl ? pl.n : ([0, 0, 1] as V3);
  };
  const addCircle = (center: V3, normal: V3, r: number, label: string, of?: GeoCircle['of']) => {
    if (!(r > 1e-9)) return;
    if (m.circles.some((q) => near(q.center, center) && Math.abs(q.r - r) < 1e-6)) return;
    m.circles.push({center, normal: norm(normal), r, part: m.cur, label, ...(m.dim === 2 && of ? {of} : {})});
    m.notes.push(label);
  };
  const circumOf = (ns: string[]): {center: V3; r: number; normal: V3} | null => {
    if (ns.length < 3 || !ns.every(has)) return null;
    const [A, B, C] = [P(ns[0])!, P(ns[1])!, P(ns[2])!];
    const ca = sub(A, C);
    const cb = sub(B, C);
    const n0 = cross(ca, cb);
    const nn = dot(n0, n0);
    if (nn < 1e-12) return null;
    const center = add(C, mul(cross(sub(mul(cb, dot(ca, ca)), mul(ca, dot(cb, cb))), n0), 1 / (2 * nn)));
    const r = len(sub(center, A));
    if (ns.length === 4 && Math.abs(len(sub(P(ns[3])!, center)) - r) > 1e-5) return null;
    return {center, r, normal: n0};
  };
  /** Đường thẳng XY cắt đường tròn vừa vẽ tại Z: lấy giao điểm chưa có tên (điểm kia thường là đầu mút đã có). */
  const cutLines = (c: string) => {
    const circ = m.circles[m.circles.length - 1];
    if (!circ || circ.kind === 'sphere') return;
    for (const mm of c.matchAll(/cắt\s*(?:cạnh\s*|đường thẳng\s*)?([A-Z]'?[A-Z]'?)\s*(?:tại|ở)\s*([A-Z]'?)/gu)) {
      const s = segOf(mm[1]);
      if (!s || !has(s[0]) || !has(s[1]) || has(mm[2])) continue;
      const A0 = P(s[0])!;
      const d = sub(P(s[1])!, A0);
      const f = sub(A0, circ.center);
      const a = dot(d, d);
      const b = 2 * dot(f, d);
      const disc = b * b - 4 * a * (dot(f, f) - circ.r * circ.r);
      if (a < 1e-12 || disc < 0) continue;
      const roots = [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)];
      const pts = roots.map((t) => add(A0, mul(d, t)));
      const fresh = pts.find((p) => ![...m.pts.values()].some((q) => near(p, q)));
      if (fresh) {
        define(mm[2], fresh, `${mm[2]} là giao điểm của ${mm[1]} với đường tròn`);
        // công thức: giao điểm thứ hai của đường thẳng với đường tròn (tâm ẩn nếu đường tròn chưa có tâm đặt tên), để kéo đỉnh thì điểm này theo
        const of = circ.of;
        const ex = s.find((n) => Math.abs(len(sub(P(n)!, circ.center)) - circ.r) < 1e-6) ?? '';
        let o = '';
        let q = '';
        if (of?.f === 'cp') [o, q] = of.n;
        else if (of?.f === 'diam' || of?.f === 'circum') {
          o = m.order.find((n) => !n.startsWith('#') && has(n) && near(P(n)!, circ.center)) ?? `#c${of.n.join('')}`;
          q = of.n[0];
          if (!has(o)) {
            m.pts.set(o, circ.center);
            setDef(o, of.f === 'diam' ? {k: 'calc', f: 'mid', n: of.n} : {k: 'calc', f: 'circum', n: of.n});
            if (!m.defs.has(o)) m.pts.delete(o);
          }
        }
        if (o && q && has(o) && ex) setDef(mm[2], {k: 'lcx', o, q, a: s[0], b: s[1], ex});
      }
    }
  };
  // ---- đường tròn, điểm trên cung, giao với tiếp tuyến (cần có trước các giao điểm của vòng dựng bên dưới)
  const inscribedDone = new Set<string>();
  const circleOf = (...names: string[]) => m.circles.find((q) => q.kind !== 'sphere' && names.every((n) => has(n) && Math.abs(len(sub(P(n)!, q.center)) - q.r) < 1e-6));
  const centerName = (q: GeoCircle) => m.order.find((n) => !n.startsWith('#') && near(P(n)!, q.center));
  /** các điểm nằm trên đường thẳng cd, nối liền theo thứ tự (A, D, E, G trên một đường: vẽ đủ A–D, D–E, E–G) */
  const chainLine = (c0: string, d0: string) => {
    if (!has(c0) || !has(d0)) return;
    const [C0, D0] = [P(c0)!, P(d0)!];
    const dir = sub(D0, C0);
    const dd = dot(dir, dir);
    if (dd < 1e-12) return;
    const on = m.order
      .filter((n) => !n.startsWith('#') && len(cross(dir, sub(P(n)!, C0))) < 1e-6 * Math.sqrt(dd))
      .map((n) => ({n, t: dot(sub(P(n)!, C0), dir) / dd}))
      .sort((x, y) => x.t - y.t);
    for (let q = 0; q + 1 < on.length; q++) addAux(on[q].n, on[q + 1].n);
  };
  const early = (final: boolean): void => {
    if (m.dim !== 2) return;
    for (const c of sentences) {
      let r: RegExpExecArray | null;
      // "đường tròn tâm O đi qua Q" (vd. đường tròn tiếp xúc hai cạnh: Q là tiếp điểm): bán kính |OQ| tính lại theo O, Q khi kéo
      if ((r = /đường tròn\s*tâm\s*([A-Z]'?)\s*đi qua\s*(?:điểm\s*)?([A-Z]'?)(?![A-Za-z'])/u.exec(c)) && has(r[1]) && has(r[2])) {
        addCircle(P(r[1])!, [0, 0, 1], len(sub(P(r[2])!, P(r[1])!)), `đường tròn tâm ${r[1]} qua ${r[2]}`, {f: 'cp', n: [r[1], r[2]]});
      }
      // "tam giác ABC nội tiếp đường tròn (O)": ĐA GIÁC nội tiếp đường tròn = đường tròn NGOẠI tiếp đa giác (khác "đường tròn nội tiếp tam giác ABC")
      if ((r = /(?:tam giác(?:\s*(?:đều|cân|vuông|nhọn|tù))?|[Tt]ứ giác)\s*((?:[A-Z]'?){3,4})(?:\s*(?:cân|vuông|nhọn)\s*(?:tại\s*[A-Z]'?)?)?(?:\s*\([^()]*\))?(?:\s+(?:(?!đường tròn)[^.;]){0,34}?)?\s*nội tiếp\s*(?:trong\s*)?(?:đường tròn\s*)?(?:tâm\s*)?(?:\(\s*([A-Z]'?)\s*(?:[;,][^()]*)?\)|(?<![A-Za-z'])([A-Z])(?![A-Za-z']))?/u.exec(c)) && !/đường tròn\s*(?:ngoại|nội)/.test(c) && !/chứng minh|cm rằng|c\/m/i.test(c)) {
        const ns = pointsIn(r[1]);
        const ci = circumOf(ns);
        if (ci) {
          addCircle(ci.center, ci.normal, ci.r, `đường tròn ngoại tiếp ${ns.join('')}`, ns.length === 3 ? {f: 'circum', n: ns} : undefined);
          const cn = r[2] ?? r[3];
          if (cn && !has(cn)) {
            define(cn, ci.center, `${cn} là tâm đường tròn ngoại tiếp ${ns.join('')}`);
            if (ns.length === 3) setDef(cn, {k: 'calc', f: 'circum', n: ns});
          }
          // "tứ giác ABCD nội tiếp đường tròn tâm O đường kính AD": D là điểm đối xứng của A qua O, O là tâm đường tròn qua A, B, C
          // (trước: kéo đỉnh thì AD hết là đường kính, mất các góc vuông ABD, ACD)
          const dk = /đường kính\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(c);
          if (cn && dk && ns.length >= 3 && ns.includes(dk[1]) && ns.includes(dk[2]) && !(m.defs.get(dk[2]) || m.defs.get(dk[1]))?.k?.startsWith('x')) {
            const rest = ns.filter((x) => x !== dk[2]).slice(0, 3);
            if (rest.length === 3) {
              setDef(cn, {k: 'calc', f: 'circum', n: rest});
              setDef(dk[2], {k: 'refp', p: dk[1], o: cn});
              const last = m.circles[m.circles.length - 1];
              if (last) last.of = {f: 'circum', n: rest};
            }
          }
          inscribedDone.add(c);
        }
      }
      // "hai đường tròn (O) và (O') cắt nhau tại A và B": tâm thứ hai đặt bên phải (kéo được), A, B là hai giao điểm (tính lại khi kéo tâm)
      if ((r = /(?:đường tròn\s*)?\(\s*([A-Z]'?)\s*(?:[;,]\s*([^()]*))?\)\s*(?:và|,)\s*(?:đường tròn\s*)?\(\s*([A-Z]'?)\s*(?:[;,]\s*([^()]*))?\)\s*cắt nhau\s*(?:tại|ở)\s*(?:hai\s*điểm\s*)?(?:phân biệt\s*)?([A-Z]'?)\s*(?:,|và)\s*([A-Z]'?)(?![A-Za-z'])/u.exec(c)) && has(r[1]) && !has(r[3]) && !has(r[5]) && !has(r[6])) {
        const c1 = m.circles.find((q) => q.kind !== 'sphere' && near(q.center, P(r![1])!));
        if (c1) {
          const [n1, n2] = [r[2] ? evalLength(r[2].replace(/\s*(?:cm|dm|mm|m)\s*$/, '')) : null, r[4] ? evalLength(r[4].replace(/\s*(?:cm|dm|mm|m)\s*$/, '')) : null];
          const r2 = n1 && n2 && n1 !== n2 ? (c1.r * n2) / n1 : c1.r * 0.8;
          const dd = 0.72 * (c1.r + r2);
          const O1 = P(r[1])!;
          const O2: V3 = [O1[0] + dd, O1[1], O1[2]];
          define(r[3], O2, `${r[3]} là tâm đường tròn thứ hai`);
          if (has(r[3])) {
            m.loose = [...(m.loose ?? []), r[3]];
            addCircle(O2, [0, 0, 1], r2, `đường tròn (${r[3]})`, {f: 'cr', n: [r[3]]});
            const a = (dd * dd + c1.r * c1.r - r2 * r2) / (2 * dd);
            const hh = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
            for (const [name, w] of [[r[5], 1], [r[6], -1]] as [string, 1 | -1][]) {
              define(name, [O1[0] + a, O1[1] + hh * w, O1[2]], `${name} là giao điểm của hai đường tròn`);
              setDef(name, {k: 'ccx', o1: r[1], q1: '', r1: c1.r, o2: r[3], q2: '', r2, w});
            }
          }
        }
      }
      // "(O) và (O') tiếp xúc ngoài / trong tại A": A là điểm trượt trên (O); O' nằm trên đường OA (vị tự tâm A) nên kéo A, O vẫn tiếp xúc
      if ((r = /(?:hai\s*đường tròn\s*)?(?:đường tròn\s*)?\(\s*([A-Z]'?)\s*(?:[;,]\s*([^()]*))?\)\s*(?:và|,)?\s*(?:đường tròn\s*)?(?:\(\s*([A-Z]'?)\s*(?:[;,]\s*([^()]*))?\)\s*)?tiếp xúc\s*(ngoài|trong)?\s*(?:nhau\s*)?(?:với\s*(?:đường tròn\s*)?\(\s*([A-Z]'?)\s*(?:[;,]\s*([^()]*))?\)\s*)?(ngoài|trong)?\s*(?:nhau\s*)?(?:tại|ở)\s*(?:điểm\s*)?([A-Z]'?)(?![A-Za-z'])/u.exec(c)) && has(r[1]) && (r[3] || r[6]) && !has(r[9])) {
        const o2 = (r[3] ?? r[6])!;
        const kind = r[5] ?? r[8] ?? 'ngoài';
        const c1 = m.circles.find((q) => q.kind !== 'sphere' && near(q.center, P(r![1])!));
        if (c1 && !has(o2)) {
          const raw2 = r[4] ?? r[7];
          const [n1, n2] = [r[2] ? evalLength(r[2].replace(/\s*(?:cm|dm|mm|m)\s*$/, '')) : null, raw2 ? evalLength(raw2.replace(/\s*(?:cm|dm|mm|m)\s*$/, '')) : null];
          const k = n1 && n2 && n1 !== n2 ? n2 / n1 : 0.55;
          const O1 = P(r[1])!;
          const ang = Math.PI * 0.12;
          const dir: V3 = [Math.cos(ang), Math.sin(ang), 0];
          const a = r[9];
          // O' kéo được; A = giao của tia OO' với (O); (O') đi qua A nên luôn tiếp xúc (ngoài: OO' = R + r', trong: O' bên trong (O))
          define(o2, add(O1, mul(dir, c1.r * (kind === 'trong' ? 1 - k : 1 + k))), `${o2} là tâm đường tròn tiếp xúc ${kind}`);
          if (has(o2)) {
            m.loose = [...(m.loose ?? []), o2];
            define(a, add(O1, mul(dir, c1.r)), `${a} là tiếp điểm của (${r[1]}) và (${o2})`);
            setDef(a, {k: 'rad', o: r[1], q: '', r: c1.r, mode: 'to', a: o2, b: '', f: 1});
            addCircle(P(o2)!, [0, 0, 1], c1.r * k, `đường tròn (${o2})`, {f: 'cp', n: [o2, a]});
            addAux(r[1], o2);
            if (kind === 'trong') addAux(r[1], a);
          }
        }
      }
      // "BC là tiếp tuyến chung ngoài / trong (B ∈ (O), C ∈ (O'))": hai tiếp điểm theo công thức
      if ((r = /([A-Z]'?)([A-Z]'?)\s*là\s*(?:một\s*)?tiếp tuyến chung\s*(ngoài|trong)?/u.exec(c) ?? /[Tt]iếp tuyến chung\s*(?:ngoài|trong)?\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(c)) && !has(r[1]) && !has(r[2])) {
        const inner = /chung\s*trong/u.test(c);
        const cs = m.circles.filter((q) => q.kind !== 'sphere' && centerName(q));
        if (cs.length >= 2) {
          const [k1, k2] = [cs[0], cs[1]];
          const [o1, o2] = [centerName(k1)!, centerName(k2)!];
          const q1 = m.order.find((n) => !n.startsWith('#') && n !== o1 && Math.abs(len(sub(P(n)!, k1.center)) - k1.r) < 1e-6);
          const q2 = m.order.find((n) => !n.startsWith('#') && n !== o2 && Math.abs(len(sub(P(n)!, k2.center)) - k2.r) < 1e-6);
          if (q1 && q2) {
            const ok = [r[1], r[2]].map((nm, i) => {
              const d: GeoDef = {k: 'ctan', o1, q1, o2, q2, w: 1, s: (i + 1) as 1 | 2, ...(inner ? {inner: true as const} : {})};
              const [O1, O2] = [P(o1)!, P(o2)!];
              const [r1, r2] = [k1.r, k2.r];
              const dd = len(sub(O2, O1));
              const cc = (inner ? r1 + r2 : r1 - r2) / dd;
              if (Math.abs(cc) > 1) return false;
              const u = mul(sub(O2, O1), 1 / dd);
              const sn = Math.sqrt(1 - cc * cc);
              const n: V3 = [u[0] * cc - u[1] * sn, u[1] * cc + u[0] * sn, 0];
              define(nm, i === 0 ? add(O1, mul(n, r1)) : add(O2, mul(n, inner ? -r2 : r2)), `${nm} là tiếp điểm của tiếp tuyến chung`);
              setDef(nm, d);
              return has(nm);
            });
            if (ok.every(Boolean)) addAux(r[1], r[2]);
          } else if (final) m.ignored.push(`tiếp tuyến chung ${r[1]}${r[2]}: cần hai đường tròn có tâm đặt tên`);
        }
      }
      // "D thuộc cung nhỏ AB": điểm trên cung của đường tròn đi qua A, B (nhỏ: cung ngắn; lớn: cung dài)
      if ((r = /(?<![\p{L}A-Z'])([A-Z]'?)\s*thuộc\s*cung\s*(nhỏ|lớn)?\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(c)) && !has(r[1]) && has(r[3]) && has(r[4]) && !new RegExp(`đường kính\\s*(?:${r[1]}[A-Z]|[A-Z]${r[1]})`).test(text)) {
        const q = circleOf(r[3], r[4]);
        if (!q) {
          if (final) m.ignored.push(`${r[1]} thuộc cung ${r[3]}${r[4]}: chưa có đường tròn đi qua ${r[3]}, ${r[4]}`);
        }
        else {
          const a0 = Math.atan2(P(r[3])![1] - q.center[1], P(r[3])![0] - q.center[0]);
          let delta = Math.atan2(P(r[4])![1] - q.center[1], P(r[4])![0] - q.center[0]) - a0;
          delta = Math.atan2(Math.sin(delta), Math.cos(delta));
          if (r[2] === 'lớn') delta -= Math.sign(delta || 1) * 2 * Math.PI;
          const t = a0 + delta * 0.38;
          define(r[1], [q.center[0] + q.r * Math.cos(t), q.center[1] + q.r * Math.sin(t), P(r[3])![2]], `${r[1]} thuộc cung ${r[2] ?? 'nhỏ'} ${r[3]}${r[4]}`);
          if (has(r[1])) m.loose = [...(m.loose ?? []), r[1]];
        }
      }
      // "E là giao tiếp tuyến tại B với AD": tiếp tuyến của đường tròn tại B cắt đường thẳng AD
      if ((r = /([A-Z]'?)\s*là giao tiếp tuyến tại\s*([A-Z]'?)\s*với\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(c)) && !has(r[1]) && has(r[2]) && has(r[3]) && has(r[4])) {
        const q = circleOf(r[2]);
        const O = q && centerName(q);
        if (!q || !O) {
          if (final) m.ignored.push(`tiếp tuyến tại ${r[2]}: chưa có đường tròn (ghi rõ "đường tròn (O)" và O là tâm)`);
        }
        else {
          const T = P(r[2])!;
          const X = lineIntersect(T, [T[0] - (T[1] - q.center[1]), T[1] + (T[0] - q.center[0]), T[2]], P(r[3])!, P(r[4])!);
          if (!X) {
            if (final) m.ignored.push(`tiếp tuyến tại ${r[2]} song song ${r[3]}${r[4]}, không có giao điểm`);
          }
          else {
            define(r[1], X, `${r[1]} là giao của tiếp tuyến tại ${r[2]} với ${r[3]}${r[4]}`);
            setDef(r[1], {k: 'tanx', o: O, t: r[2], c: r[3], d: r[4]});
            addAux(r[2], r[1]);
            chainLine(r[3], r[4]);
          }
        }
      }
    }
  }

  /** "X ∈ YZ" nêu ở bất kì đâu trong đề (kể cả trong ngoặc sau một mệnh đề khác: "DE ∥ AB (E ∈ AC)") */
  const memberOf = new Map<string, [string, string]>();
  for (const mm of text.matchAll(/(?<![\p{L}A-Z'])([A-Z]'?)\s*thuộc\s*(?:cạnh\s*|đoạn(?: thẳng)?\s*|đường thẳng\s*)?([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/gu)) if (!memberOf.has(mm[1])) memberOf.set(mm[1], [mm[2], mm[3]]);
  /** điểm là đầu mút của một đoạn bị buộc song song / vuông góc với đoạn khác ("DE ∥ AB", "MD ⊥ AB"): vị trí do điều kiện ấy quyết định */
  const constrained = new Set<string>();
  for (const c of text.split(/[;\n]|,(?!\d)|\.(?![A-Z]|\d)|\s+và\s+/)) {
    if (/chứng minh|cm rằng|c\/m/i.test(c)) continue;
    for (const mm of c.matchAll(/(?<![A-Za-z'])([A-Z]'?)([A-Z]'?)\s*(?:vuông góc|song song)\s*(?:với\s*)?[A-Z]'?[A-Z]'?(?![A-Za-z'])/g)) constrained.add(mm[1]).add(mm[2]);
  }
  let lastRound = false;
  const lore = newLoreState();
  lore.slot = m.loose?.length ?? 0;
  const sentences = text.replace(/\([^()]*\)/g, (g) => g.replace(/;/g, ',')).split(/[;\n]|\.(?![A-Z]|\d)/).map((x) => x.trim()).filter(Boolean);
  const loreApi: LoreApi = {
    P,
    has,
    define,
    setDef,
    addAux,
    markLoose: (n) => {
      // đường tròn tính lại theo điểm gốc thì điểm trên nó kéo được (có ràng buộc đồng viên); đường tròn cố định thì điểm đứng yên
      if (m.circles[0]?.of && has(n)) m.loose = [...(m.loose ?? []), n];
    },
    circle: () => m.circles.find((q) => q.kind !== 'sphere'),
    circleOf: (o: string) => m.circles.find((q) => q.kind !== 'sphere' && centerName(q) === o),
    centerName,
    onCircle: (q) => m.order.find((n) => !n.startsWith('#') && Math.abs(len(sub(P(n)!, q.center)) - q.r) < 1e-6) ?? '',
    bind: () => undefined,
    notes: m.notes,
    ignored: m.ignored,
  };
  const passLoop = (): void => {
  for (let pass = 0; pass < 4; pass++) {
    early(pass === 3);
    if (m.dim === 2) runCircleLore(loreApi, sentences, lore);
    // điểm chưa có, xác định bởi hai điều kiện "XY vuông góc/song song ZW" (X chưa có; Y, Z, W đã có): giao của hai đường thẳng
    // vd. "PA ⊥ AD và PB ⊥ BC" → P; "DR // AH và CR // BH" → R
    if (m.dim === 2) {
      const lineCons = new Map<string, {y: string; dir: V3; z: string; w: string; rel: 'par' | 'perp'}[]>();
      for (const c of clauses) {
        for (const mm of c.matchAll(/(?<![A-Za-z'])([A-Z]'?)([A-Z]'?)\s*(vuông góc|song song)\s*(?:với\s*)?([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/g)) {
          const [, a, b, rel, z, w] = mm;
          const [x, y] = has(a) && !has(b) ? [b, a] : has(b) && !has(a) ? [a, b] : ['', ''];
          if (!x || !has(z) || !has(w)) continue;
          const d = sub(P(w)!, P(z)!);
          (lineCons.get(x) ?? lineCons.set(x, []).get(x)!).push({y, dir: rel === 'song song' ? d : [-d[1], d[0], 0], z, w, rel: rel === 'song song' ? 'par' : 'perp'});
        }
      }
      // "DE ∥ AB (E ∈ AC)": điều kiện thứ hai là "E nằm trên AC" (đường thẳng qua A cùng phương AC). Vuông góc với chính đường chứa điểm
      // ("AH ⊥ BC, H ∈ BC") là chân đường vuông góc, để luật riêng bên dưới dựng.
      for (const [x, cs] of lineCons) {
        const on = memberOf.get(x);
        if (cs.length !== 1 || !on || !has(on[0]) || !has(on[1]) || has(x)) continue;
        const d = sub(P(on[1])!, P(on[0])!);
        const same = Math.abs(cross(d, sub(P(cs[0].w)!, P(cs[0].z)!))[2]) < 1e-9 && Math.abs(cross(d, sub(P(cs[0].z)!, P(on[0])!))[2]) < 1e-9;
        if (cs[0].rel === 'perp' && same) continue;
        cs.push({y: on[0], dir: d, z: on[0], w: on[1], rel: 'par'});
      }
      for (const [x, cs] of lineCons) {
        if (cs.length < 2 || has(x)) continue;
        const [c1, c2] = cs;
        const X = lineIntersect(P(c1.y)!, add(P(c1.y)!, c1.dir), P(c2.y)!, add(P(c2.y)!, c2.dir));
        if (!X) continue;
        define(x, X, `${x} là giao của hai đường thẳng theo điều kiện đề`);
        setDef(x, {k: 'll', p: c1.y, a: c1.z, b: c1.w, r: c1.rel, q: c2.y, c: c2.z, d: c2.w, s: c2.rel});
        for (const {y} of cs) addAux(x, y);
      }
      // "N là giao trung trực CE với AH" / "K là giao trung trực CE với đường qua A song song BC" (câu do expandPhrasing viết lại)
      for (const c of sentences) {
        const r = /([A-Z]'?)\s*là giao trung trực\s*([A-Z]'?)([A-Z]'?)\s*với\s*(?:đường qua\s*([A-Z]'?)\s*(song song|vuông góc)\s*([A-Z]'?)([A-Z]'?)|([A-Z]'?)([A-Z]'?))(?![A-Za-z'])/u.exec(c);
        if (!r || has(r[1]) || !has(r[2]) || !has(r[3])) continue;
        const [x, y] = [r[2], r[3]];
        const [q, cc, dd, s] = r[4] ? [r[4], r[6], r[7], r[5] === 'song song' ? ('par' as const) : ('perp' as const)] : [r[8], r[8], r[9], 'par' as const];
        if (![q, cc, dd].every(has)) continue;
        const mn = `#m${x}${y}`; // trung điểm ẩn tên: đường trung trực đi qua nó
        if (!has(mn)) {
          m.pts.set(mn, mul(add(P(x)!, P(y)!), 0.5));
          m.order.push(mn);
          m.ptPart.set(mn, m.cur);
          m.defs.set(mn, {k: 'calc', f: 'mid', n: [x, y]});
        }
        const M = P(mn)!;
        const v = sub(P(y)!, P(x)!);
        const dir = (u: V3, w: V3): V3 => (s === 'par' ? sub(w, u) : [-(w[1] - u[1]), w[0] - u[0], 0]);
        const X = lineIntersect(M, add(M, [-v[1], v[0], 0]), P(q)!, add(P(q)!, dir(P(cc)!, P(dd)!)));
        if (!X) {
          if (pass === 3) m.ignored.push(`trung trực ${x}${y} không cắt đường còn lại`);
          continue;
        }
        define(r[1], X, `${r[1]} là giao của trung trực ${x}${y} với ${r[4] ? `đường qua ${q} ${r[5]} ${cc}${dd}` : `${cc}${dd}`}`);
        setDef(r[1], {k: 'll', p: mn, a: x, b: y, r: 'perp', q, c: cc, d: dd, s});
        addAux(x, y);
        if (r[4]) addAux(q, r[1]);
        else chainLine(cc, dd);
        // vẽ đường trung trực qua mọi điểm đã có trên nó (trung điểm ẩn, N, K…), nối liền theo thứ tự
        const on = m.order
          .filter((n) => has(n) && Math.abs(dot(sub(P(n)!, M), v)) < 1e-6 * len(v) * Math.max(1, len(sub(P(n)!, M))))
          .map((n) => ({n, t: dot(sub(P(n)!, M), [-v[1], v[0], 0])}))
          .sort((a, b) => a.t - b.t);
        for (let k = 0; k + 1 < on.length; k++) addAux(on[k].n, on[k + 1].n);
      }
    }
    for (const c of clauses) {
      let r: RegExpExecArray | null;
      // đường thẳng có tên (d, tia Ax) do namedLines viết lại: điểm phụ W trên đường qua A song song / vuông góc XY, hoặc tiếp tuyến tại A
      if ((r = /đường phụ\s*([A-Z])\s*qua\s*([A-Z]'?)\s*(?:(song song|vuông góc)\s*([A-Z]'?)([A-Z]'?)|tiếp tuyến tâm\s*([A-Z]'?))(?:\s*(khác\s*)?phía\s*([A-Z]'?))?/u.exec(c))) {
        const [w, a] = [r[1], r[2]];
        if (has(w) || !has(a) || m.dim !== 2) continue;
        const [x, y, rel] = r[6] ? [r[6], a, 'vuông góc'] : [r[4], r[5], r[3]];
        if (!has(x) || !has(y)) continue;
        const u = sub(P(y)!, P(x)!);
        const v: V3 = rel === 'song song' ? u : [-u[1], u[0], 0];
        const side = r[8] && has(r[8]) ? mul(sub(P(r[8])!, P(a)!), r[7] ? -1 : 1) : null;
        // đường dài cỡ hình: |v| = |XY|; có điểm chỉ phía (cùng / khác phía) thì quay về phía đó
        const sgn = side && dot(side, v) < 0 ? -1 : 1;
        define(w, add(P(a)!, mul(v, 1.37 * sgn)), `đường qua ${a} ${rel} ${x}${y}`);
        setDef(w, {k: 'off', p: a, a: x, b: y, r: rel === 'song song' ? 'par' : 'perp', s: 1.37 * sgn});
        addAux(a, w);
        continue;
      }
      // phân giác NGOÀI tại đỉnh A của tam giác: vuông góc phân giác trong (chân trong ẩn tên). "phân giác ngoài AD": D trên đường thẳng cạnh đối;
      // "phân giác ngoài tại A cắt PQ tại D": giao với đường PQ bất kì; "phân giác ngoài tại A": chỉ kẻ đường qua A
      if ((r = /phân giác ngoài\s*(?:tại\s*)?([A-Z]'?)([A-Z]'?)?(?:\s*cắt\s*(?:([A-Z]'?)([A-Z]'?)|\(\s*([A-Z]'?)\s*(?:[;,][^()]*)?\))\s*tại\s*([A-Z]'?))?(?![A-Za-z'])/u.exec(c)) && has(r[1]) && m.dim === 2) {
        const v = r[1];
        const tri = polyFor(c.replace(r[0], ''));
        const t3 = tri && tri.length === 3 && tri.includes(v) ? tri : basePoly()?.length === 3 && basePoly()!.includes(v) ? basePoly()! : null;
        const d = r[2] ?? r[6];
        if (!t3) {
          if (pass === 3) m.ignored.push(`phân giác ngoài tại ${v}: chưa xác định được tam giác (ghi rõ "tam giác ABC")`);
          continue;
        }
        const [b, cc] = t3.filter((n) => n !== v);
        const [p, q] = r[3] ? [r[3], r[4]] : [b, cc]; // r[5]: tâm đường tròn
        if (!has(p) || !has(q)) continue;
        const bi = `#bi${v}`; // chân phân giác trong (ẩn tên)
        const ex = `#be${v}`; // điểm thứ hai trên phân giác ngoài
        if (!has(bi)) {
          const [ab, ac] = [len(sub(P(v)!, P(b)!)), len(sub(P(v)!, P(cc)!))];
          m.pts.set(bi, add(P(b)!, mul(sub(P(cc)!, P(b)!), ab / (ab + ac))));
          m.defs.set(bi, {k: 'calc', f: 'bis', n: [v, b, cc]});
          const u = sub(P(bi)!, P(v)!);
          m.pts.set(ex, add(P(v)!, [-u[1], u[0], 0]));
          m.defs.set(ex, {k: 'off', p: v, a: v, b: bi, r: 'perp', s: 1});
        }
        if (d && !has(d) && r[5]) {
          // giao thứ hai với đường tròn tâm r[5] (đường tròn đi qua đỉnh v: ngoại tiếp)
          const q0 = m.circles.find((k) => k.kind !== 'sphere' && has(r![5]) && near(k.center, P(r![5])!));
          const A0 = P(v)!;
          const dir = sub(P(ex)!, A0);
          if (!q0 || Math.abs(len(sub(A0, q0.center)) - q0.r) > 1e-6) {
            if (pass === 3) m.ignored.push(`phân giác ngoài tại ${v} cắt (${r[5]}): ${v} không nằm trên đường tròn (${r[5]})`);
            continue;
          }
          const tt = (-2 * dot(sub(A0, q0.center), dir)) / dot(dir, dir);
          define(d, add(A0, mul(dir, tt)), `${d} là giao của phân giác ngoài tại ${v} với đường tròn (${r[5]})`);
          setDef(d, {k: 'lcx', o: r[5], q: v, a: v, b: ex, ex: v});
          addAux(v, d);
        } else if (d && !has(d)) {
          const X = lineIntersect(P(v)!, P(ex)!, P(p)!, P(q)!);
          if (!X) {
            if (pass === 3) m.ignored.push(`phân giác ngoài tại ${v} song song ${p}${q} (tam giác cân tại ${v}), không có giao điểm`);
            continue;
          }
          define(d, X, `${d} là giao của phân giác ngoài tại ${v} với ${p}${q}`);
          setDef(d, {k: 'inter', a: v, b: ex, c: p, d: q});
          addAux(v, d);
          chainLine(p, q);
        } else if (!d) {
          // chỉ kẻ đường: hai đầu ẩn tên đối xứng qua A, dài cỡ cạnh tam giác
          const [e1, e2] = [`#ea${v}`, `#eb${v}`];
          if (!has(e1)) {
            const sc0 = (len(sub(P(v)!, P(b)!)) + len(sub(P(v)!, P(cc)!))) / 2 / Math.max(1e-9, len(sub(P(ex)!, P(v)!)));
            for (const [nm, s] of [[e1, 0.6 * sc0], [e2, -0.6 * sc0]] as [string, number][]) {
              const u = sub(P(bi)!, P(v)!);
              m.pts.set(nm, add(P(v)!, mul([-u[1], u[0], 0], s)));
              m.order.push(nm);
              m.ptPart.set(nm, m.cur);
              m.defs.set(nm, {k: 'off', p: v, a: v, b: bi, r: 'perp', s});
            }
            m.notes.push(`phân giác ngoài tại ${v}`);
          }
          addAux(e1, v);
          addAux(v, e2);
        }
        continue;
      }
      // hình bình hành PAQB khi biết ba đỉnh: đỉnh còn lại = tổng hai đỉnh kề − đỉnh đối
      if ((r = /hình (?:bình hành|vuông|chữ nhật|thoi)\s*([A-Z]'?)([A-Z]'?)([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/.exec(c)) && m.dim === 2) {
        const v = [r[1], r[2], r[3], r[4]];
        const unk = v.filter((n) => !has(n));
        if (unk.length === 1) {
          const i = v.indexOf(unk[0]);
          const prev = P(v[(i + 3) % 4])!, next = P(v[(i + 1) % 4])!, opp = P(v[(i + 2) % 4])!;
          define(unk[0], sub(add(prev, next), opp), `${v.join('')} là hình bình hành`);
          setDef(unk[0], {k: 'trans', p: v[(i + 3) % 4], a: v[(i + 2) % 4], b: v[(i + 1) % 4]});
        }
        if (v.every(has)) for (let i = 0; i < 4; i++) addAux(v[i], v[(i + 1) % 4]);
        continue;
      }
      // trung điểm
      if ((r = /([A-Z]'?)\s*là\s*trung điểm\s*(?:của\s*)?(?:cạnh\s*|đoạn(?: thẳng)?\s*|dây(?: cung)?\s*)?([A-Z]'?[A-Z]'?)/.exec(c))) {
        const s = segOf(r[2]);
        if (s && P(s[0]) && P(s[1])) {
          const fresh = !has(r[1]);
          define(r[1], mul(add(P(s[0])!, P(s[1])!), 0.5), `${r[1]} là trung điểm ${r[2]}`);
          if (fresh && has(r[1])) m.defs.set(r[1], {k: 'seg', a: s[0], b: s[1], t: 0.5, fix: true});
          continue;
        }
      }
      // trọng tâm
      if ((r = /([A-Z]'?)\s*là\s*trọng tâm\s*(?:của\s*)?(?:tam giác\s*)?((?:[A-Z]'?){3})?/.exec(c))) {
        const baseTri = m.order.filter((n) => m.edges.some((e) => e.includes(n)));
        const tn = r[2] ? pointsIn(r[2]) : baseTri.length === 3 ? baseTri : [];
        const ps = tn.map((n) => P(n));
        if (ps.length === 3 && ps.every(Boolean)) {
          define(r[1], centroid(ps as V3[]), `${r[1]} là trọng tâm tam giác ${tn.join('')}`);
          setDef(r[1], {k: 'calc', f: 'centroid', n: tn});
          continue;
        }
      }
      // tâm đáy / giao điểm hai đường chéo
      // "O là tâm ĐƯỜNG TRÒN ngoại tiếp ABCD" không phải tâm hình (giao hai đường chéo): với hình thang cân hai điểm này khác nhau
      if ((r = /([A-Z]'?)\s*là\s*(?:tâm(?!\s*(?:của\s*)?đường tròn)|giao điểm(?: của)?\s*(?:hai\s*)?đường chéo)/.exec(c)) && /(?:đáy|đường chéo|hình (?:vuông|chữ nhật|bình hành|thoi)|[A-Z]{4})/.test(c)) {
        const quadNames = pointsIn((/(?:hình [a-zA-Zà-ỹ ]+|đáy)\s*([A-Z]{4})/.exec(c) ?? [])[1] ?? '');
        const baseNames = quadNames.length === 4 ? quadNames : m.faces[0]?.length === 4 ? m.faces[0] : m.order.slice(0, 4);
        if (baseNames.length === 4 && baseNames.every(has)) {
          define(r[1], mul(add(P(baseNames[0])!, P(baseNames[2])!), 0.5), `${r[1]} là tâm ${baseNames.join('')}`);
          setDef(r[1], {k: 'calc', f: 'mid', n: [baseNames[0], baseNames[2]]});
          addAux(baseNames[0], baseNames[2]);
          addAux(baseNames[1], baseNames[3]);
          continue;
        }
      }
      // điểm thuộc cạnh
      if ((r = /([A-Z]'?)\s*thuộc\s*(?:cạnh\s*|đoạn(?: thẳng)?\s*|dây(?: cung)?\s*)?([A-Z]'?[A-Z]'?)/.exec(c)) && !has(r[1]) && !new RegExp(`[A-Z]'?${r[1]}\\s*vuông góc`).test(c) && !(constrained.has(r[1]) && !(lastRound && pass === 3)) && !new RegExp(`(?:đường cao|phân giác|trung tuyến)(?:\\s*(?:trong|ngoài))?\\s*[A-Z]'?${r[1]}`).test(text)) {
        const s = segOf(r[2]);
        // "N thuộc CD sao cho góc MAN = 45°": N = giao của CD với tia AM quay 45° (công thức quay + giao nên kéo M thì góc vẫn đúng)
        const ag = s && m.dim === 2 ? new RegExp(`góc\\s*(?:${r[1]}([A-Z]'?)([A-Z]'?)|([A-Z]'?)([A-Z]'?)${r[1]})\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:°|độ|o\\b)?`, 'u').exec(c) : null;
        if (s && ag && P(s[0]) && P(s[1])) {
          const [v, o] = ag[1] ? [ag[1], ag[2]] : [ag[4], ag[3]];
          const deg0 = parseFloat(ag[5].replace(',', '.'));
          if (has(v) && has(o) && deg0 > 0 && deg0 < 180) {
            for (const sg of [1, -1]) {
              const u = sub(P(o)!, P(v)!);
              const t0 = (sg * deg0 * Math.PI) / 180;
              const rp: V3 = [P(v)![0] + u[0] * Math.cos(t0) - u[1] * Math.sin(t0), P(v)![1] + u[0] * Math.sin(t0) + u[1] * Math.cos(t0), 0];
              const X = lineIntersect(P(v)!, rp, P(s[0])!, P(s[1])!);
              const d = sub(P(s[1])!, P(s[0])!);
              const tt = X ? dot(sub(X, P(s[0])!), d) / dot(d, d) : -1;
              // giao phải nằm trong đoạn và cùng phía tia (không lấy giao của đường thẳng phía sau đỉnh góc)
              if (!X || tt < 0 || tt > 1 || dot(sub(X, P(v)!), sub(rp, P(v)!)) <= 0) continue;
              const hid = `#r${r[1]}`;
              m.pts.set(hid, rp);
              m.defs.set(hid, {k: 'rot', p: o, o: v, deg: sg * deg0});
              define(r[1], X, `${r[1]} thuộc ${r[2]}, góc ${v} = ${deg0}°`);
              if (m.order.includes(r[1])) m.defs.set(r[1], {k: 'inter', a: v, b: hid, c: s[0], d: s[1]});
              addAux(v, r[1]);
              addAux(v, o);
              break;
            }
            if (has(r[1])) continue;
          }
        }
        if (s && P(s[0]) && P(s[1])) {
          const ratio = ratioOnSegment(c, s[0], s[1], r[1]) ?? ratioOnSegment(text, s[0], s[1], r[1], true);
          let tt = ratio ?? 1 / 3;
          // "E thuộc AB sao cho AE lớn hơn AT": chọn vị trí thỏa bất đẳng thức (đợi các điểm khác của điều kiện được dựng xong)
          const cmp = ratio === null ? /sao cho\s*([A-Z]'?)([A-Z]'?)\s*(lớn|nhỏ|bé|dài|ngắn)\s*hơn\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z'])/u.exec(c) : null;
          const me = r[1];
          if (cmp && !has(me)) {
            const others = [cmp[1], cmp[2], cmp[4], cmp[5]].filter((n) => n !== me);
            if (!others.every(has)) {
              if (pass < 3) continue;
            } else {
              const at = (t: number) => add(P(s[0])!, mul(sub(P(s[1])!, P(s[0])!), t));
              const dist = (a: string, b: string, X: V3) => len(sub(a === me ? X : P(a)!, b === me ? X : P(b)!));
              const ok = (t: number) => {
                const X = at(t);
                const [d1, d2] = [dist(cmp[1], cmp[2], X), dist(cmp[4], cmp[5], X)];
                return /lớn|dài/.test(cmp[3]) ? d1 > d2 * 1.05 : d1 < d2 * 0.95;
              };
              tt = [1 / 3, 2 / 3, 0.5, 0.25, 0.75, 0.15, 0.85].find(ok) ?? tt;
            }
          }
          const fresh2 = !has(r[1]);
          if (fresh2) m.defs.set(r[1], ratio === null ? {k: 'seg', a: s[0], b: s[1], t: tt} : {k: 'seg', a: s[0], b: s[1], t: tt, fix: true});
          define(r[1], add(P(s[0])!, mul(sub(P(s[1])!, P(s[0])!), tt)), `${r[1]} thuộc ${r[2]}${tt !== 1 / 3 ? ` (tỉ lệ ${+tt.toFixed(3)})` : ''}`);
          if (!has(r[1])) m.defs.delete(r[1]);
          continue;
        }
      }
      // hình chiếu / chân đường cao
      if ((r = /([A-Z]'?)\s*là\s*(?:hình chiếu(?: vuông góc)?|chân đường cao)\s*(?:của\s*|kẻ từ\s*)(?:điểm\s*)?([A-Z]'?)\s*(?:lên|trên|xuống)\s*(?:đường thẳng\s*|mặt phẳng\s*)?\(?\s*([A-Z]'?[A-Z]'?(?:[A-Z]'?)*)\s*\)?/.exec(c))) {
        const tgt = pointsIn(r[3]);
        const src = P(r[2]);
        if (src && tgt.length === 2 && P(tgt[0]) && P(tgt[1])) {
          define(r[1], footOnLine(src, P(tgt[0])!, P(tgt[1])!), `${r[1]} là hình chiếu của ${r[2]} lên ${tgt.join('')}`);
          setDef(r[1], {k: 'foot', p: r[2], a: tgt[0], b: tgt[1]});
          addAux(r[2], r[1]);
          addAux(tgt[0], tgt[1]); // "hình chiếu của A trên SM": vẽ cả SM
          continue;
        }
        if (src && tgt.length >= 3 && tgt.every(has)) {
          const pl = planeOf(P(tgt[0])!, P(tgt[1])!, P(tgt[2])!);
          if (pl) {
            define(r[1], footOnPlane(src, pl), `${r[1]} là hình chiếu của ${r[2]} lên (${tgt.join('')})`);
            setDef(r[1], {k: 'fpl', p: r[2], a: tgt[0], b: tgt[1], c: tgt[2]});
            addAux(r[2], r[1]);
            continue;
          }
        }
      }
      // "OH ⊥ (ABC)" (một đầu chưa có): đầu ấy là hình chiếu của đầu kia lên mặt phẳng
      if (m.dim === 3 && (r = /(?<![A-Za-z'])([A-Z]'?)([A-Z]'?)\s*vuông góc\s*(?:với\s*)?(?:mặt phẳng\s*)?\(\s*((?:[A-Z]'?){3,5})\s*\)/.exec(c)) && !/chứng minh|cm rằng|c\/m/i.test(c)) {
        const pn = pointsIn(r[3]);
        const [from, h] = has(r[1]) && !has(r[2]) ? [r[1], r[2]] : has(r[2]) && !has(r[1]) ? [r[2], r[1]] : ['', ''];
        const pl = from && pn.every(has) ? planeOf(P(pn[0])!, P(pn[1])!, P(pn[2])!) : null;
        if (pl) {
          define(h, footOnPlane(P(from)!, pl), `${h} là hình chiếu của ${from} lên (${pn.join('')})`);
          setDef(h, {k: 'fpl', p: from, a: pn[0], b: pn[1], c: pn[2]});
          addAux(from, h);
          continue;
        }
      }
      // AH vuông góc BC (H chưa có): chân đường vuông góc
      if ((r = /([A-Z]'?)([A-Z]'?)\s*vuông góc\s*(?:với\s*)?([A-Z]'?)([A-Z]'?)(?![A-Z'])/.exec(c)) && !/chứng minh|cm rằng|c\/m/i.test(c)) {
        const [a, h, b, d] = [r[1], r[2], r[3], r[4]];
        if (has(a) && !has(h) && P(b) && P(d)) {
          define(h, footOnLine(P(a)!, P(b)!, P(d)!), `${a}${h} vuông góc ${b}${d} tại ${h}`);
          setDef(h, {k: 'foot', p: a, a: b, b: d});
          addAux(a, h);
          continue;
        }
      }
      // đường cao AH
      if ((r = /đường cao\s*([A-Z]'?)([A-Z]'?)/.exec(c)) && has(r[1]) && !has(r[2])) {
        const baseNs = m.order.filter((n) => m.edges.some((e) => e.includes(n)));
        // tam giác không phải hình gốc (vd. A là điểm trên cung, BC là dây): lấy tam giác được nêu trong đề, chứa đỉnh r[1]
        const named = [...text.matchAll(/tam giác\s*([A-Z]'?[A-Z]'?[A-Z]'?)(?![A-Za-z'])/gu)].map((x) => pointsIn(x[1])).find((t3) => t3.length === 3 && t3.includes(r![1]) && t3.every(has));
        const tri = m.faces.length === 0 && baseNs.length === 3 ? baseNs : named ?? null;
        if (tri) {
          const opp = tri.filter((n) => n !== r![1]);
          define(r[2], footOnLine(P(r[1])!, P(opp[0])!, P(opp[1])!), `đường cao ${r[1]}${r[2]}`);
          setDef(r[2], {k: 'foot', p: r[1], a: opp[0], b: opp[1]});
          addAux(r[1], r[2]);
          continue;
        }
        // hình thang / hình bình hành (hình gốc bốn đỉnh): đường cao AH hạ xuống cạnh đáy song song với cạnh kề A ("hình thang ABCD, AB // CD, đường cao AH, BK")
        if (m.faces.length === 0 && baseNs.length === 4 && baseNs.includes(r[1])) {
          const i = baseNs.indexOf(r[1]);
          const [n1, op, n3] = [baseNs[(i + 1) % 4], baseNs[(i + 2) % 4], baseNs[(i + 3) % 4]];
          const par = (a: string, b: string, c0: string, d0: string) => {
            const [u, v] = [sub(P(b)!, P(a)!), sub(P(d0)!, P(c0)!)];
            return len(cross(u, v)) < 1e-6 * len(u) * len(v);
          };
          const side = par(r[1], n1, op, n3) ? [op, n3] : par(r[1], n3, op, n1) ? [op, n1] : null;
          if (side) {
            define(r[2], footOnLine(P(r[1])!, P(side[0])!, P(side[1])!), `đường cao ${r[1]}${r[2]}`);
            setDef(r[2], {k: 'foot', p: r[1], a: side[0], b: side[1]});
            addAux(r[1], r[2]);
            continue;
          }
        }
      }
      // giao của hai đường: "AC giao BD = O", "giao điểm của AC và BD là O"
      const rev = /(?<![A-Za-z'])([A-Z]'?)\s*(?:=|là)\s*\{?\s*([A-Z]'?[A-Z]'?)\s*giao\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'])/.exec(c);
      const gi: RegExpExecArray | null = rev
        ? ([rev[0], rev[2], rev[3], rev[1]] as unknown as RegExpExecArray)
        : /([A-Z]'?[A-Z]'?)\s*giao\s*([A-Z]'?[A-Z]'?)\s*(?:=|tại|là)\s*\{?\s*([A-Z]'?)\s*\}?/.exec(c) ?? /giao điểm\s*(?:của\s*)?([A-Z]'?[A-Z]'?)\s*(?:và|với)\s*([A-Z]'?[A-Z]'?)\s*(?:là|tại|=)\s*([A-Z]'?)/.exec(c);
      if (gi) {
        const s1 = segOf(gi[1]);
        const s2 = segOf(gi[2]);
        if (s1 && s2 && [s1[0], s1[1], s2[0], s2[1]].every(has)) {
          const X = lineIntersect(P(s1[0])!, P(s1[1])!, P(s2[0])!, P(s2[1])!);
          if (X) {
            define(gi[3], X, `${gi[3]} là giao điểm ${gi[1]} và ${gi[2]}`);
            setDef(gi[3], {k: 'inter', a: s1[0], b: s1[1], c: s2[0], d: s2[1]});
            for (const [u, v] of [s1, s2]) {
              const t = dot(sub(X, P(u)!), sub(P(v)!, P(u)!)) / dot(sub(P(v)!, P(u)!), sub(P(v)!, P(u)!));
              if (t >= -1e-6 && t <= 1 + 1e-6) {
                addAux(u, gi[3]);
                addAux(gi[3], v);
              } else addAux(t < 0 ? u : v, gi[3]);
            }
            continue;
          }
          m.ignored.push(`${gi[1]} và ${gi[2]} chéo nhau, không có giao điểm`);
          continue;
        }
      }
      // đường thẳng giao mặt phẳng: "MN giao (ABCD) = K"
      const lp = /([A-Z]'?[A-Z]'?)\s*giao\s*\(\s*((?:[A-Z]'?){3,5})\s*\)\s*(?:=|tại|là)\s*\{?\s*([A-Z]'?)\s*\}?/.exec(c);
      if (lp) {
        const s1 = segOf(lp[1]);
        const pn = pointsIn(lp[2]);
        if (s1 && has(s1[0]) && has(s1[1]) && pn.length >= 3 && pn.every(has)) {
          const pl = planeOf(P(pn[0])!, P(pn[1])!, P(pn[2])!);
          const d = sub(P(s1[1])!, P(s1[0])!);
          const den = pl ? dot(pl.n, d) : 0;
          if (pl && Math.abs(den) > 1e-9) {
            const t = (pl.d - dot(pl.n, P(s1[0])!)) / den;
            const X = add(P(s1[0])!, mul(d, t));
            define(lp[3], X, `${lp[3]} là giao của ${lp[1]} với (${lp[2]})`);
            setDef(lp[3], {k: 'lpl', a: s1[0], b: s1[1], c: pn[0], d: pn[1], e: pn[2]});
            // giao nằm ngay trên một cạnh có sẵn (I trên SC): không tô đè đoạn IC lên cạnh
            if (t < 0 || t > 1 || !m.edges.some(([u, v]) => key2(u, v) === key2(s1[0], s1[1]))) addAux(t < 0 ? s1[0] : s1[1], lp[3]);
            addAux(s1[0], s1[1]);
            continue;
          }
        }
      }
      // "tìm giao điểm của MN với mặt phẳng (A'B'C'D')" (không cho tên: tự đặt)
      const lp2 = /giao điểm\s*(?:của\s*)?(?:đường thẳng\s*)?([A-Z]'?[A-Z]'?)\s*(?:và|với)\s*(?:mặt phẳng\s*)?\(\s*((?:[A-Z]'?){3,5})\s*\)(?:\s*(?:là|tại|=)\s*([A-Z]'?))?/.exec(c);
      if (lp2) {
        const s1 = segOf(lp2[1]);
        const pn = pointsIn(lp2[2]);
        const nm = lp2[3] ?? ['K', 'I', 'J', 'H', 'L', 'E', 'F', 'G', 'Q', 'R'].find((x) => !has(x) && !(m.merged.get(x) ?? []).length && ![...m.merged.values()].some((al) => al.includes(x)));
        if (s1 && nm && !has(nm) && has(s1[0]) && has(s1[1]) && pn.length >= 3 && pn.every(has)) {
          const pl = planeOf(P(pn[0])!, P(pn[1])!, P(pn[2])!);
          const d = sub(P(s1[1])!, P(s1[0])!);
          const den = pl ? dot(pl.n, d) : 0;
          if (pl && Math.abs(den) > 1e-9) {
            const t = (pl.d - dot(pl.n, P(s1[0])!)) / den;
            const X = add(P(s1[0])!, mul(d, t));
            // đề không đặt tên: giao điểm đã dựng ở vòng trước thì thôi (không đặt thêm tên I, J, H… trùng chỗ)
            if (!lp2[3] && [...m.pts.values()].some((q) => near(q, X))) continue;
            define(nm, X, `${nm} là giao của ${lp2[1]} với (${lp2[2]})`);
            setDef(nm, {k: 'lpl', a: s1[0], b: s1[1], c: pn[0], d: pn[1], e: pn[2]});
            // giao nằm ngay trên một cạnh có sẵn (I trên SC): không tô đè đoạn IC lên cạnh
            if (t < 0 || t > 1 || !m.edges.some(([u, v]) => key2(u, v) === key2(s1[0], s1[1]))) addAux(t < 0 ? s1[0] : s1[1], nm);
            addAux(s1[0], s1[1]);
            continue;
          }
          m.ignored.push(`${lp2[1]} song song với (${lp2[2]}), không có giao điểm`);
          continue;
        }
      }
      // qua M kẻ đường thẳng song song AB cắt XY tại N
      const pa = /qua\s*([A-Z]'?)\s*(?:kẻ|vẽ|dựng)?\s*(?:đường thẳng\s*)?song song\s*(?:với\s*)?([A-Z]'?[A-Z]'?)\s*cắt\s*([A-Z]'?[A-Z]'?)\s*tại\s*([A-Z]'?)/.exec(c);
      if (pa) {
        const sa = segOf(pa[2]);
        const sb = segOf(pa[3]);
        if (sa && sb && has(pa[1]) && [sa[0], sa[1], sb[0], sb[1]].every(has)) {
          const dir = sub(P(sa[1])!, P(sa[0])!);
          const X = lineIntersect(P(pa[1])!, add(P(pa[1])!, dir), P(sb[0])!, P(sb[1])!);
          if (X) {
            define(pa[4], X, `${pa[4]} thuộc ${pa[3]}, ${pa[1]}${pa[4]} song song ${pa[2]}`);
            addAux(pa[1], pa[4]);
            continue;
          }
        }
      }
      // trùng nhau: "M trùng N", "M ≡ N"
      if ((r = /([A-Z]'?)\s*trùng\s*(?:với\s*)?([A-Z]'?)(?![A-Z'])/.exec(c))) {
        if (has(r[2]) && !has(r[1])) {
          m.merged.set(r[2], [...(m.merged.get(r[2]) ?? []), r[1]]);
          m.mergedPart.set(r[1], m.cur);
          m.notes.push(`${r[1]} trùng ${r[2]}`);
          continue;
        }
        if (has(r[1]) && !has(r[2])) {
          m.merged.set(r[1], [...(m.merged.get(r[1]) ?? []), r[2]]);
          m.mergedPart.set(r[2], m.cur);
          m.notes.push(`${r[2]} trùng ${r[1]}`);
          continue;
        }
      }
    }
  }
  };
  const circleLoop = (): void => {
  for (const c of clauses) {
    let r: RegExpExecArray | null;
    if (/nội tiếp/.test(c) && [...inscribedDone].some((x) => x.replace(/[;,]\s*/g, ',').includes(c.replace(/[;,]\s*/g, ',')))) continue;
    if (/^\s*(?:và\s*)?nội tiếp\s*(?:trong\s*)?(?:đường tròn\s*)?(?:tâm\s*)?\(?\s*[A-Z]/.test(c) && !/đường tròn\s*(?:ngoại|nội)/.test(c)) continue;
    // đường trung bình: "đường trung bình MN", "MN là đường trung bình của tam giác ABC", "(song song BC)"; không có MN thì tự đặt tên
    if ((r = /(?:([A-Z]'?)([A-Z]'?)\s*là\s*)?đường trung bình(?:\s*([A-Z]'?)([A-Z]'?)(?![A-Za-z']))?/u.exec(c))) {
      const given = r[1] ? [r[1], r[2]] : r[3] ? [r[3], r[4]] : null;
      const poly = polyFor(c.replace(/đường trung bình\s*(?:[A-Z]'?){2}(?![A-Za-z'])/u, ''));
      if (!poly || !poly.every(has) || (poly.length !== 3 && poly.length !== 4)) {
        m.ignored.push('đường trung bình: chưa xác định được tam giác/hình thang (ghi rõ "tam giác ABC")');
        continue;
      }
      let ends: [string, string][]; // hai cạnh mà MN nối trung điểm
      let base: string;
      if (poly.length === 3) {
        const par = /song song\s*((?:[A-Z]'?){2})(?![A-Za-z'])/u.exec(c);
        const opp = par ? pointsIn(par[1]) : [];
        const apex = opp.length === 2 && opp.every((n) => poly.includes(n)) ? poly.find((n) => !opp.includes(n))! : poly[0];
        const [b, d] = poly.filter((n) => n !== apex);
        ends = [[apex, b], [apex, d]];
        base = `${b}${d}`;
      } else {
        const [A, B, C, D] = poly;
        const parallel = (u: string, v: string, x: string, y: string) => Math.abs(cross(sub(P(v)!, P(u)!), sub(P(y)!, P(x)!))[2]) < 1e-6 * len(sub(P(v)!, P(u)!)) * len(sub(P(y)!, P(x)!));
        const abcd = parallel(A, B, C, D);
        ends = abcd ? [[B, C], [D, A]] : [[A, B], [C, D]];
        base = abcd ? `${A}${B} và ${C}${D}` : `${B}${C} và ${D}${A}`;
      }
      const free = [...'MNPQRTUVWXYZ'].filter((n) => !has(n));
      const nm = given ?? [free[0], free[1]];
      nm.forEach((n, i) => {
        const [u, v] = ends[i];
        define(n, mul(add(P(u)!, P(v)!), 0.5), `${n} là trung điểm ${u}${v}`);
        if (m.pts.has(n) && !m.defs.has(n)) m.defs.set(n, {k: 'seg', a: u, b: v, t: 0.5, fix: true});
      });
      if (has(nm[0]) && has(nm[1])) {
        addAux(nm[0], nm[1]);
        m.notes.push(`${nm[0]}${nm[1]} là đường trung bình: song song ${base}, ${poly.length === 3 ? `bằng một nửa ${base}` : 'bằng nửa tổng hai đáy'}`);
      }
      continue;
    }
    // "O là tâm đường tròn ngoại tiếp tam giác ABC" cũng vẽ đường tròn đó
    const nameCenter = /([A-Z]'?)\s*là\s*tâm\s*đường tròn\s*(?:ngoại|nội)\s*tiếp/u.exec(c);
    // "tứ giác ABCD nội tiếp (O)" là dữ kiện của đề (hình gốc đã vẽ), không phải yêu cầu vẽ đường tròn nội tiếp
    const kind = /(?<!giác\s*[A-Z]{4}\s*)(?:đường tròn\s*(ngoại|nội)\s*tiếp|(?<![\p{L}])(ngoại|nội)\s*tiếp)/u.exec(c);
    if (kind && /chứng minh|cm rằng/i.test(c) && !/đường tròn\s*(?:ngoại|nội)/.test(c)) continue; // "chứng minh tứ giác ABOC nội tiếp" là điều cần chứng minh, không phải yêu cầu vẽ
    if (kind) {
      const inner = /nội/i.test(kind[1] ?? kind[2] ?? '');
      const ns = polyFor(c);
      const label = `đường tròn ${inner ? 'nội' : 'ngoại'} tiếp ${ns ? ns.join('') : ''}`.trim();
      if (!ns || !ns.every(has)) {
        m.ignored.push(`${label}: chưa xác định được đa giác (ghi rõ "tam giác ABC")`);
      } else if (inner) {
        if (ns.length !== 3) m.ignored.push('đường tròn nội tiếp chỉ vẽ được cho tam giác');
        else {
          const [A, B, C] = [P(ns[0])!, P(ns[1])!, P(ns[2])!];
          const a = len(sub(B, C));
          const b = len(sub(A, C));
          const cc = len(sub(A, B));
          const sum = a + b + cc;
          const n0 = cross(sub(B, A), sub(C, A));
          const center = mul(add(add(mul(A, a), mul(B, b)), mul(C, cc)), 1 / sum);
          addCircle(center, n0, len(n0) / sum, label, {f: 'in', n: ns});
          if (nameCenter && !has(nameCenter[1])) define(nameCenter[1], center, `${nameCenter[1]} là tâm đường tròn nội tiếp ${ns.join('')}`);
          if (nameCenter) setDef(nameCenter[1], {k: 'calc', f: 'in', n: ns});
        }
      } else {
        const ci = circumOf(ns);
        if (!ci) m.ignored.push(`${ns.join('')} không có đường tròn ngoại tiếp (không nằm trên một đường tròn)`);
        else {
          // đa giác đã nội tiếp (hình chữ nhật, hình vuông, thang cân…): tâm theo ba đỉnh đầu, kéo đỉnh vẫn đúng
          addCircle(ci.center, ci.normal, ci.r, label, ns.length >= 3 ? {f: 'circum', n: ns.slice(0, 3)} : undefined);
          if (nameCenter && !has(nameCenter[1])) define(nameCenter[1], ci.center, `${nameCenter[1]} là tâm đường tròn ngoại tiếp ${ns.join('')}`);
          if (nameCenter && ns.length >= 3) setDef(nameCenter[1], {k: 'calc', f: 'circum', n: ns.slice(0, 3)});
        }
      }
      continue;
    }
    // "đường tròn tâm M bán kính 3", "đường tròn (M; 3)": tâm có sẵn, bán kính bằng số (cùng đơn vị với độ dài trong đề)
    if ((r = /đường tròn\s*(?:tâm\s*([A-Z]'?)\s*(?:,|có)?\s*bán kính\s*(?:R\s*)?(?:=\s*)?|\(\s*([A-Z]'?)\s*[;,]\s*)([\d.,√a/()*+-]+)/u.exec(c)) && has(r[1] ?? r[2]) && !/đường kính/.test(c)) {
      const cen = r[1] ?? r[2];
      const rad = evalLength(r[3].replace(/[.,)]+$/, ''));
      // tâm theo điểm (kéo tâm thì đường tròn đi theo, bán kính giữ nguyên)
      if (rad) addCircle(P(cen)!, ([0, 0, 1] as V3), rad, `đường tròn tâm ${cen}, bán kính ${+rad.toFixed(3)}`, {f: 'cr', n: [cen]});
      continue;
    }
    // "tiếp tuyến AB, AC" kẻ từ A tới đường tròn vừa có: B, C là các tiếp điểm
    if ((r = /tiếp tuyến\s*([A-Z]'?)([A-Z]'?)\s*(?:,|và)?\s*\1([A-Z]'?)/u.exec(c)) && m.circles.length > 0 && has(r[1]) && !has(r[2]) && !has(r[3])) {
      const circ = m.circles[m.circles.length - 1];
      const A0 = P(r[1])!;
      const dd = len(sub(A0, circ.center));
      if (dd > circ.r + 1e-9) {
        const u = mul(sub(A0, circ.center), 1 / dd);
        const al = Math.acos(circ.r / dd);
        const v: V3 = [-u[1], u[0], 0];
        for (const [name, w] of [[r[2], 1], [r[3], -1]] as [string, number][]) {
          define(name, add(circ.center, mul(add(mul(u, Math.cos(al)), mul(v, w * Math.sin(al))), circ.r)), `${name} là tiếp điểm của tiếp tuyến kẻ từ ${r[1]}`);
          // công thức: tiếp điểm tính lại theo điểm ngoài khi kéo (tâm = điểm đặt tên đúng tâm đường tròn; bán kính cố định nếu không có điểm nào nằm trên đường tròn)
          const cn = m.order.find((n) => m.pts.has(n) && near(P(n)!, circ.center));
          const onC = m.order.find((n) => n !== name && m.pts.has(n) && Math.abs(len(sub(P(n)!, circ.center)) - circ.r) < 1e-6);
          if (cn) setDef(name, {k: 'tan', p: r[1], o: cn, q: onC ?? '', r: circ.r, w: w as 1 | -1});
          addAux(r[1], name);
        }
      }
      continue;
    }
    // đường tròn đường kính AB
    if ((r =/[Đđ]ường tròn\s*(?:tâm\s*\(?\s*([A-Z]'?)\s*\)?\s*|\(\s*([A-Z]'?)\s*\)\s*)?đường kính\s*([A-Z]'?[A-Z]'?)/u.exec(c))) {
      const cn = r[1] ?? r[2];
      const s = segOf(r[3]);
      if (s && has(s[0]) && has(s[1])) {
        const bp = basePoly();
        const mid = mul(add(P(s[0])!, P(s[1])!), 0.5);
        if (cn && !has(cn)) {
          define(cn, mid, `${cn} là tâm đường tròn đường kính ${r[3]}`);
          setDef(cn, {k: 'calc', f: 'mid', n: [s[0], s[1]]});
        }
        // "nửa đường tròn (O) đường kính AB" (đề kèm tọa độ, nửa đường tròn vẽ tay): cung bên trái hướng A→B như bộ dựng nửa đường tròn không tọa độ
        // (trước đây bỏ qua chữ "nửa", ra đường tròn đủ vòng)
        const semi = m.dim === 2 && /nửa\s*$/u.test(c.slice(0, r.index));
        const n0 = m.circles.length;
        addCircle(mid, bp ? normalOf(bp) : ([0, 0, 1] as V3), len(sub(P(s[0])!, P(s[1])!)) / 2, `${semi ? 'nửa ' : ''}đường tròn đường kính ${r[3]}`, semi ? {f: 'semi', n: [s[1], s[0]]} : {f: 'diam', n: [s[0], s[1]]});
        if (semi && m.circles.length > n0) m.circles[n0].arc = {from: sub(P(s[1])!, mid), span: Math.PI};
        cutLines(c);
      }
      continue;
    }
    // "(đường tròn) cắt AB tại D, cắt AC tại E": giao điểm thứ hai của đường thẳng với đường tròn vừa vẽ
    if (/cắt/.test(c) && m.circles.length > 0) {
      cutLines(c);
      if (/^\s*(?:và\s*)?cắt\s/.test(c)) continue;
    }
    // H là trực tâm tam giác ABC
    if ((r = /([A-Z]'?)\s*là\s*trực tâm\s*(?:của\s*)?(?:tam giác\s*)?((?:[A-Z]'?){3})?/u.exec(c))) {
      // hình gốc không phải tam giác (đề bắt đầu bằng đường tròn): lấy tam giác được nhắc trong đề
      const named = /tam giác\s*((?:[A-Z]'?){3})(?![A-Za-z'])/u.exec(sentences.join('; '))?.[1];
      const ns = r[2] ? pointsIn(r[2]) : basePoly()?.length === 3 ? basePoly()! : named && pointsIn(named).every(has) ? pointsIn(named) : [];
      const ci = circumOf(ns);
      if (ci && !has(r[1])) {
        define(r[1], sub(add(add(P(ns[0])!, P(ns[1])!), P(ns[2])!), mul(ci.center, 2)), `${r[1]} là trực tâm tam giác ${ns.join('')}`);
        setDef(r[1], {k: 'calc', f: 'ortho', n: ns});
      }
      continue;
    }
    // trung tuyến AM / phân giác AD (tam giác cơ sở)
    if ((r = /(trung tuyến|phân giác)\s*(?:trong\s*)?(?:xuất phát từ\s*|kẻ từ\s*)?([A-Z]'?)([A-Z]'?)?/u.exec(c)) && has(r[2])) {
      const tri = polyFor(c.replace(r[0], ''));
      const t3 = tri && tri.length === 3 && tri.includes(r[2]) ? tri : basePoly()?.length === 3 && basePoly()!.includes(r[2]) ? basePoly()! : null;
      if (t3) {
        const [b, d] = t3.filter((n) => n !== r![2]);
        const name = r[3] && !has(r[3]) ? r[3] : null;
        if (name) {
          const isMedian = /trung tuyến/i.test(r[1]);
          const ab = len(sub(P(r[2])!, P(b)!));
          const ad = len(sub(P(r[2])!, P(d)!));
          const k = isMedian ? 0.5 : ab / (ab + ad);
          define(name, add(P(b)!, mul(sub(P(d)!, P(b)!), k)), `${isMedian ? 'trung tuyến' : 'phân giác'} ${r[2]}${name}`);
          setDef(name, isMedian ? {k: 'calc', f: 'mid', n: [b, d]} : {k: 'calc', f: 'bis', n: [r[2], b, d]});
          addAux(r[2], name);
        }
      }
    }
  }
  };
  // hai vòng: điểm dựng ở vòng đường tròn (tiếp điểm, giao với đường tròn…) dùng được cho các giao điểm/trung điểm sau nó và ngược lại
  for (let round = 0; round < 2; round++) {
    lastRound = round === 1;
    passLoop();
    circleLoop();
  }

  // giao tuyến hai mặt phẳng (đề có thể nêu nhiều cặp: "(SAC) ∩ (SBD) = SO, (SAB) ∩ (SCD) = d")
  const PLN = "\\(\\s*((?:[A-Z]'?){3,5})\\s*\\)";
  const gts = [
    ...text.matchAll(new RegExp(`${PLN}\\s*giao\\s*${PLN}(?:\\s*(?:=|là)\\s*\\{?\\s*(?:([A-Z]'?[A-Z]'?)(?![A-Za-z'])|([a-zΔ]'?)(?![\\p{L}]))\\s*\\}?)?`, 'gu')),
    ...text.matchAll(new RegExp(`giao tuyến\\s*(?:([a-zΔ]'?)\\s*)?(?:của|giữa)?\\s*(?:hai\\s*mặt phẳng\\s*)?${PLN}\\s*(?:và|với)?\\s*${PLN}`, 'gu')),
  ].map((g) => (g[0].startsWith('giao tuyến') ? {a: pointsIn(g[2]), b: pointsIn(g[3]), seg: undefined as string | undefined, nm: g[1] as string | undefined, src: [g[2], g[3]]} : {a: pointsIn(g[1]), b: pointsIn(g[2]), seg: g[3] as string | undefined, nm: g[4] as string | undefined, src: [g[1], g[2]]}));
  const doneGt = new Set<string>();
  for (const gt of gts) {
    const {a, b} = gt;
    const id = [a.slice().sort().join(''), b.slice().sort().join('')].sort().join('|');
    if (doneGt.has(id)) continue;
    doneGt.add(id);
    if (a.length >= 3 && b.length >= 3 && [...a, ...b].every((n) => m.pts.has(n))) {
      // "= SO": giao tuyến đi qua hai điểm đã có → kẻ đoạn đó
      const sg = gt.seg ? segOf(gt.seg) : null;
      if (sg && has(sg[0]) && has(sg[1])) {
        addAux(sg[0], sg[1]);
        m.notes.push(`giao tuyến (${gt.src[0]}) và (${gt.src[1]}) là ${gt.seg}`);
        continue;
      }
      const p1 = planeOf(m.pts.get(a[0])!, m.pts.get(a[1])!, m.pts.get(a[2])!);
      const p2 = planeOf(m.pts.get(b[0])!, m.pts.get(b[1])!, m.pts.get(b[2])!);
      const dir = p1 && p2 ? cross(p1.n, p2.n) : null;
      if (p1 && p2 && dir && len(dir) > 1e-9) {
        const dd = norm(dir);
        // một điểm trên giao tuyến: giải hệ n1·x = d1, n2·x = d2, dd·x = 0
        const n1 = p1.n;
        const n2 = p2.n;
        const det = dot(n1, cross(n2, dd));
        const nm = gt.nm ?? ['d', "d'", 'k', 'l'].find((x) => !m.pts.has(`#${x}1`)) ?? 'd';
        if (Math.abs(det) > 1e-12 && !m.pts.has(`#${nm}1`)) {
          const x0 = mul(add(add(mul(cross(n2, dd), p1.d), mul(cross(dd, n1), p2.d)), mul(cross(n1, n2), 0)), 1 / det);
          const ref = centroid([...a, ...b].map((n) => m.pts.get(n)!));
          const tRef = dot(sub(ref, x0), dd);
          const ext = Math.max(...[...m.pts.values()].map((p) => len(sub(p, ref))), 1);
          const c = add(x0, mul(dd, tRef));
          const e1 = add(c, mul(dd, -ext * 1.1));
          const e2 = add(c, mul(dd, ext * 1.1));
          m.pts.set(`#${nm}1`, e1);
          m.pts.set(`#${nm}2`, e2);
          const sc0 = len(sub(m.pts.get(a[1])!, m.pts.get(a[0])!)) || 1;
          if (m.dim === 3) [1, 2].forEach((k) => m.defs.set(`#${nm}${k}`, {k: 'pp', a: a.slice(0, 3), b: b.slice(0, 3), w: ((k === 1 ? -1 : 1) * ext * 1.1) / sc0}));
          m.order.push(`#${nm}1`, `#${nm}2`);
          m.ptPart.set(`#${nm}1`, m.cur);
          m.ptPart.set(`#${nm}2`, m.cur);
          m.aux.push([`#${nm}1`, `#${nm}2`]);
          m.auxPart.push(m.cur);
          m.merged.set(`#${nm}2`, [nm]);
          m.mergedPart.set(nm, m.cur);
          m.notes.push(`giao tuyến (${gt.src[0]}) và (${gt.src[1]}) là đường thẳng ${nm}`);
        }
      } else m.ignored.push(`(${gt.src[0]}) và (${gt.src[1]}) song song hoặc trùng nhau, không có giao tuyến`);
    }
  }

  // đoạn thẳng nhắc tên rõ ràng (kể cả "kẻ bán kính OA")
  for (const mm of text.matchAll(/(?:đoạn(?: thẳng)?|đường thẳng|nối|đường|kẻ|bán kính)\s*([A-Z]'?[A-Z]'?)(?![A-Za-z'])/g)) {
    const s = segOf(mm[1]);
    if (s) addAux(s[0], s[1]);
  }
  for (const c of clauses) {
    if (/song song|vuông góc|giao/.test(c) && !/\(/.test(c)) {
      for (const tok of c.match(/(?<![A-Za-z'])[A-Z]'?[A-Z]'?(?![A-Za-z'])/g) ?? []) {
        const s = segOf(tok);
        if (s) addAux(s[0], s[1]);
      }
    }
  }

  // thiết diện: lưu mặt phẳng cắt (tính lại lúc vẽ để theo kịp khi kéo điểm)
  const sec = /(?:thiết diện|mặt phẳng)[^;]*?\(\s*([A-Z]'?[A-Z]'?[A-Z]'?(?:[A-Z]'?)?)\s*\)/.exec(text);
  if (/thiết diện/.test(text) && sec) {
    const ns = pointsIn(sec[1]);
    if (ns.length >= 3 && ns.every(has) && m.faces.length > 0) {
      const hits = sectionHits(m.edges, P, ns);
      if (hits) {
        if (!m.sections.some((x) => x.part === m.cur && x.plane.join('') === ns.slice(0, 3).join(''))) m.sections.push({plane: ns.slice(0, 3), part: m.cur});
        m.notes.push(`thiết diện qua (${sec[1]}) là ${hits.length}-giác`);
      } else m.ignored.push(`mặt phẳng (${sec[1]}) không cắt hình thành thiết diện`);
    }
  }


  for (const k of text.matchAll(/đường phụ\s*([A-Z])\s*qua\s*([A-Z]'?)/gu)) if (has(k[1]) && has(k[2]) && m.dim === 2) chainLine(k[2], k[1]);

  // điểm được định nghĩa ("X là …") nhưng không dựng được: báo rõ để người dùng sửa câu chữ (sau khi mọi bước dựng đã chạy)
  for (const c of clauses) {
    const def = /(?<![\p{L}'])([A-Z]'?)\s+là\s+/u.exec(c);
    if (!def) continue;
    const known = has(def[1]) || [...m.merged.values()].some((al) => al.includes(def[1]));
    if (!known) m.ignored.push(`Chưa hiểu: "${c.slice(0, 70)}"`);
  }
}

/** Các điểm mẫu trên đường tròn (mặt cầu: sáu điểm trên ba trục). */
export function circleSamples(c: GeoCircle, n = 96): V3[] {
  if (c.kind === 'sphere') {
    return ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as V3[]).map((d) => add(c.center, mul(d, c.r)));
  }
  const ref = len(cross(c.normal, [1, 0, 0] as V3)) > 0.1 ? cross(c.normal, [1, 0, 0] as V3) : cross(c.normal, [0, 1, 0] as V3);
  const u = norm(ref);
  const w = cross(c.normal, u);
  const out: V3[] = [];
  if (c.arc) {
    const e1 = norm(c.arc.from);
    const e2 = cross(norm(c.normal), e1);
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * c.arc.span;
      out.push(add(c.center, add(mul(e1, c.r * Math.cos(t)), mul(e2, c.r * Math.sin(t)))));
    }
    return out;
  }
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    out.push(add(c.center, add(mul(u, c.r * Math.cos(t)), mul(w, c.r * Math.sin(t)))));
  }
  return out;
}

// ------------------------------------------------------------------ khung chiếu cố định
const KX = 0.5 * Math.cos(Math.PI / 4);
const KY = 0.5 * Math.sin(Math.PI / 4);
/** chiếu xiên SGK: trục z (hướng về người xem) vẽ xiên 45°, rút ngắn một nửa; phía sau lùi lên phải, hoặc lùi lên trái khi `view.sx = -1` */
const obliqueSx = (m: {dim: 2 | 3; view?: {sx?: -1}}) => (m.dim === 3 && m.view?.sx === -1 ? -1 : 1);
const rawProject = (m: Model, p: V3) => (m.dim === 2 ? {x: p[0], y: -p[1]} : {x: p[0] - obliqueSx(m) * KX * p[2], y: -(p[1] - KY * p[2])});

/** Khung chiếu lấy từ HÌNH GỐC (các đỉnh nằm trên cạnh của hình): các phần vẽ thêm sau không làm hình dịch hay đổi tỉ lệ. */
function fixView(m: Model, target = 300): void {
  const base = new Set(m.edges.length > 0 ? m.edges.flat() : [...m.pts.keys()]);
  const ps = [...base].map((n) => rawProject(m, m.pts.get(n)!));
  for (const c of m.circles) if (c.own) for (const q of circleSamples(c, 24)) ps.push(rawProject(m, q));
  const xs = ps.map((p) => p.x);
  const ys = ps.map((p) => p.y);
  const bx = Math.min(...xs);
  const by = Math.min(...ys);
  m.view = {k: target / Math.max(Math.max(...xs) - bx, Math.max(...ys) - by, 1e-6), bx, by, ...(obliqueSx(m) === -1 ? {sx: -1 as const} : {})};
}

// ------------------------------------------------------------------ cảnh (dạng lưu được) ⇄ mô hình
/** độ dài đề cho trên đoạn ab, chữ như trong đề ("3 cm", "a√2") */
export interface GeoLength {a: string; b: string; label: string}

export interface GeoScene {
  /** đề cho số đo (độ dài, bán kính, góc): hình xác định tới phép đồng dạng, kéo đỉnh = xoay / phóng cả hình (không méo, giữ mọi tính chất suy ra từ số đo) */
  rigid?: boolean;
  dim: 2 | 3;
  title: string;
  pts: Record<string, V3>;
  order: string[];
  edges: [string, string][];
  aux: [string, string, number][];
  faces: string[][];
  marks: string[];
  polys: {names: string[]; part: number}[];
  merged: Record<string, string[]>;
  mergedPart: Record<string, number>;
  ptPart: Record<string, number>;
  /** các phần của đề: 0 = hình gốc, 1.. = phần/yêu cầu thêm */
  parts: {label: string; text: string}[];
  view: {k: number; bx: number; by: number; sx?: -1};
  notes: string[];
  ignored: string[];
  circles?: GeoCircle[];
  sections?: GeoSection[];
  defs?: Record<string, GeoDef>;
  /** điểm ẩn tên (điểm phụ của đường dựng, hoặc do người dùng ẩn bằng công cụ Ẩn/hiện tên) */
  hiddenLabels?: string[];
  /** số đo ghim lên hình (dụng cụ Đo): góc ∠(a v c) hoặc độ dài ab; giá trị tính lại mỗi khi kéo đỉnh */
  measures?: {kind: 'angle' | 'dist'; pts: string[]; /** chỉ vẽ cung đánh dấu góc, không ghi số đo */ bare?: boolean}[];
  /** độ dài đề cho, ghi trên đúng đoạn ấy; đề không cho thì không có */
  lengths?: GeoLength[];
  /** bán kính (`d`: đường kính) đề cho bằng số của đường tròn tâm `o` */
  radii?: {o: string; label: string; d?: true}[];
  /** chữ tên đỉnh người dùng kéo lệch khỏi chỗ mặc định (đơn vị bảng, so với đỉnh; bị chặn trong bán kính nhỏ quanh đỉnh) */
  labelOff?: Record<string, {x: number; y: number}>;
  /** điểm (không thuộc cạnh gốc) và mọi đoạn nối nó bị ẩn bằng công cụ Ẩn/hiện đối tượng */
  hiddenPts?: string[];
  /** điểm đặt tự do bằng công cụ Điểm mới: kéo đi đâu cũng được */
  loose?: string[];
  /** ràng buộc hình phẳng (vuông góc/bằng nhau/song song) suy ra lần kéo đầu và giữ nguyên khi kéo đỉnh */
  cons?: import('./geoConstraints').Cons[];
  /** xoay tự do (phép chiếu trực giao); không có = góc chuẩn SGK (chiếu xiên cố định) */
  rot?: {yaw: number; pitch: number};
  /** nghiêng cả hình trên bảng (rad, ngược chiều kim đồng hồ) quanh tâm hình: hình vẽ tay nghiêng giữ đúng độ nghiêng; áp cho cả góc SGK lẫn xoay tự do */
  roll?: number;
  /** tô màu từng mặt của khối */
  colors?: boolean;
  /** màu riêng của từng đoạn: [đầu, cuối, mã màu] */
  tints?: [string, string, string][];
  /** các phần của đề đang ẨN (bật/tắt từng phần a, b, c…); phần 0 luôn hiện. Nét tự vẽ thêm bằng dụng cụ thuộc phần 0 nên không mất khi bật/tắt */
  hiddenParts?: number[];
  /** khai triển thành lưới phẳng: 0 = khối, 1 = lưới (đang gấp/mở khi ở giữa) */
  net?: number;
  /** mặt phẳng cắt ngang song song đáy ở độ cao 0..1 (thiết diện đổi theo khi kéo) */
  slice?: number;
  /** ẩn hẳn nét khuất (mặc định vẽ nét đứt theo chuẩn SGK) */
  hideHidden?: boolean;
  /** tên có chỉ số (A₁, O₂): chữ thay dùng bên trong → tên hiển thị */
  alias?: Record<string, string>;
}

const toScene = (m: Model, parts: GeoScene['parts']): GeoScene => ({
  dim: m.dim,
  title: m.title,
  pts: Object.fromEntries(m.pts),
  order: [...m.order],
  edges: m.edges.map(([a, b]) => [a, b]),
  aux: m.aux.map(([a, b], i) => [a, b, m.auxPart[i] ?? 0]),
  faces: m.faces.map((f) => [...f]),
  marks: [...m.marks],
  polys: m.polys.map((names, i) => ({names: [...names], part: m.polyPart[i] ?? 0})),
  merged: Object.fromEntries(m.merged),
  mergedPart: Object.fromEntries(m.mergedPart),
  ptPart: Object.fromEntries(m.ptPart),
  parts,
  view: m.view ?? {k: 1, bx: 0, by: 0},
  notes: [...m.notes],
  ignored: [...m.ignored],
  circles: m.circles.map((c) => ({...c, center: [...c.center] as V3, normal: [...c.normal] as V3})),
  sections: m.sections.map((x) => ({plane: [...x.plane], part: x.part})),
  defs: Object.fromEntries(m.defs),
  ...(m.loose?.length ? {loose: [...m.loose]} : {}),
  ...(m.alias && Object.keys(m.alias).length ? {alias: {...m.alias}} : {}),
});

export const modelFromScene = (sc: GeoScene): Model => ({
  pts: new Map(Object.entries(sc.pts)),
  order: [...sc.order],
  edges: sc.edges.map(([a, b]) => [a, b]),
  aux: sc.aux.map(([a, b]) => [a, b]),
  faces: sc.faces.map((f) => [...f]),
  marks: new Set(sc.marks),
  polys: sc.polys.map((p) => [...p.names]),
  merged: new Map(Object.entries(sc.merged)),
  cur: 0,
  ptPart: new Map(Object.entries(sc.ptPart)),
  auxPart: sc.aux.map((a) => a[2]),
  polyPart: sc.polys.map((p) => p.part),
  mergedPart: new Map(Object.entries(sc.mergedPart)),
  circles: (sc.circles ?? []).map((c) => ({...c, center: [...c.center] as V3, normal: [...c.normal] as V3})),
  sections: (sc.sections ?? []).map((x) => ({plane: [...x.plane], part: x.part})),
  defs: new Map(Object.entries(sc.defs ?? {})),
  loose: [...(sc.loose ?? [])],
  ...(sc.alias ? {alias: {...sc.alias}} : {}),
  view: sc.view,
  dim: sc.dim,
  title: sc.title,
  notes: [...sc.notes],
  ignored: [...sc.ignored],
});

export const sceneFromModel = toScene;

// ------------------------------------------------------------------ chiếu xuống bảng
/** Phép chiếu điểm của cảnh xuống khung vẽ (cùng phép với `renderScene`): dùng cho vẽ và để đổi độ dời của chuột thành độ dời trong không gian khi kéo đỉnh. */
export function makeProjector(sc: GeoScene, m: Model = modelFromScene(sc)) {
  const v = m.view ?? {k: 1, bx: 0, by: 0};
  const rot = sc.rot && m.dim === 3 ? sc.rot : null;
  const baseSet = new Set(m.edges.length > 0 ? m.edges.flat() : [...m.pts.keys()]);
  const basePts = [...m.pts.entries()].filter(([n]) => baseSet.has(n)).map(([, p]) => p);
  const cen0 = centroid(basePts);
  const R0 = Math.max(1e-6, ...basePts.map((p) => len(sub(p, cen0))), ...m.circles.filter((c) => c.own).flatMap((c) => circleSamples(c, 24).map((p) => len(sub(p, cen0)))));
  // xoay tự do: quay quanh trục đứng (yaw) rồi trục ngang (pitch); +z hướng về phía người xem
  const rotate = (p: V3): V3 => {
    if (!rot) return p;
    const cy = Math.cos(rot.yaw);
    const sy = Math.sin(rot.yaw);
    const cp = Math.cos(rot.pitch);
    const sp = Math.sin(rot.pitch);
    const x1 = p[0] * cy + p[2] * sy;
    const z1 = -p[0] * sy + p[2] * cy;
    return [x1, p[1] * cp - z1 * sp, p[1] * sp + z1 * cp];
  };
  // khung xoay tự do: cùng tâm, cùng cỡ với hình chiếu xiên (SGK) đang thấy — bật "Xoay tự do" hay bắt đầu kéo xoay,
  // hình không nhảy chỗ / co lại (trước đây luôn nhảy về khung cố định 300 px, hình vẽ tay to bị thu nhỏ đột ngột)
  const frame = (() => {
    const ob = (p: V3) => {
      const r = rawProject(m, p);
      return {x: (r.x - v.bx) * v.k, y: (r.y - v.by) * v.k};
    };
    const c = ob(cen0);
    const rr = Math.max(0, ...basePts.map((p) => {
      const q = ob(p);
      return Math.hypot(q.x - c.x, q.y - c.y);
    }));
    return Number.isFinite(c.x) && Number.isFinite(c.y) && rr > 1e-6 && Number.isFinite(rr) ? {k: rr / R0, cx: c.x, cy: c.y} : {k: 300 / (2.2 * R0), cx: 150, cy: 150};
  })();
  // nghiêng cả hình quanh tâm khung (cùng tâm cho góc SGK và xoay tự do); y màn hình hướng xuống nên quay ngược chiều kim đồng hồ là −roll
  const roll = m.dim === 3 && sc.roll ? sc.roll : 0;
  const [rc, rs] = [Math.cos(roll), Math.sin(roll)];
  const tilt = (x: number, y: number) => (roll ? {x: frame.cx + (x - frame.cx) * rc + (y - frame.cy) * rs, y: frame.cy - (x - frame.cx) * rs + (y - frame.cy) * rc} : {x, y});
  const pv = (p: V3) => {
    let q2: {x: number; y: number};
    if (rot) {
      const q = rotate(sub(p, cen0));
      q2 = tilt(frame.cx + frame.k * q[0], frame.cy - frame.k * q[1]);
    } else {
      const r = rawProject(m, p);
      q2 = tilt((r.x - v.bx) * v.k, (r.y - v.by) * v.k);
    }
    return {x: Math.round(q2.x * 10) / 10, y: Math.round(q2.y * 10) / 10};
  };
  return {pv, cen0, basePts, rot, rotate, R0, frame};
}

/** Vẽ cảnh đến hết phần `upTo` (mặc định tất cả). Tọa độ theo khung cố định của hình gốc (có thể âm với phần vẽ thêm ra ngoài). */
/** Quay quanh trục đứng (yaw) rồi trục ngang (pitch); +z hướng về phía người xem. */
function rotYP(p: V3, yaw: number, pitch: number): V3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;
  return [x1, p[1] * cp - z1 * sp, p[1] * sp + z1 * cp];
}

/** Hình đang khai triển (t > 0): mỗi mặt là một đa giác riêng, nhãn đỉnh lặp ở từng mặt, máy ảnh chuyển dần sang nhìn thẳng vào lưới. */
function renderNet(sc: GeoScene, t: number): DrawnFigure | null {
  const st = unfoldNet(sc, t);
  if (!st) return null;
  const base = sc.rot ?? DEFAULT_ORBIT;
  const fo = faceOnView(st.rootNormal);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const yaw = base.yaw + wrap(fo.yaw - base.yaw) * t;
  const pitch = base.pitch + (fo.pitch - base.pitch) * t;
  const solidPts = [...new Set(sc.faces.flat())].map((n) => sc.pts[n]);
  const R0 = Math.max(1e-6, ...solidPts.map((p) => len(sub(p, st.solidCenter))));
  const lerp = (a: number, b: number) => a + (b - a) * t;
  const R = lerp(R0, st.flatRadius);
  const center = add(mul(st.solidCenter, 1 - t), mul(st.flatCenter, t));
  // cùng khung với lúc xoay tự do (makeProjector): mở lưới không làm hình nhảy chỗ
  const P0 = makeProjector(sc);
  const F = P0.frame;
  const k = (F.k * P0.R0) / R;
  // hình đang nghiêng (roll) dựng thẳng dần khi mở lưới
  const roll = (sc.roll ?? 0) * (1 - t);
  const [rc, rs] = [Math.cos(roll), Math.sin(roll)];
  const proj = (p: V3) => {
    const q = rotYP(sub(p, center), yaw, pitch);
    const [qx, qy] = [k * (q[0] * rc - q[1] * rs), k * (q[0] * rs + q[1] * rc)];
    return {x: Math.round((F.cx + qx) * 10) / 10, y: Math.round((F.cy - qy) * 10) / 10, z: q[2]};
  };
  const order = st.faces
    .map((f, i) => ({f, i, z: f.pts.reduce((s, p) => s + proj(p).z, 0) / f.pts.length}))
    .sort((a, b) => a.z - b.z);
  const verts: {x: number; y: number}[] = [];
  const labels: string[] = [];
  const edges: DrawnFigure['edges'] = [];
  const faces: DrawnFigure['faces'] = [];
  for (const {f, i} of order) {
    const first = verts.length;
    f.pts.forEach((p, j) => {
      const q = proj(p);
      verts.push({x: q.x, y: q.y});
      labels.push(f.names[j].startsWith('#') ? '' : shownName(f.names[j], sc.alias));
    });
    for (let j = 0; j < f.pts.length; j++) edges.push({a: first + j, b: first + ((j + 1) % f.pts.length), hidden: false, aux: false});
    faces.push({poly: f.pts.map((_, j) => first + j), color: FACE_COLORS[i % FACE_COLORS.length], visible: rotYP(f.normal, yaw, pitch)[2] > -0.05});
  }
  return {title: sc.title, dim: 3, verts, labels, edges, marks: [], polys: [], curves: [], faces};
}

/** Phần p của đề có đang hiện không (phần 0 luôn hiện). */
export const partShown = (sc: GeoScene, p: number, upTo = Infinity) => p === 0 || (p <= upTo && !(sc.hiddenParts ?? []).includes(p));

export function renderScene(sc: GeoScene, upTo = Infinity): DrawnFigure {
  if (sc.net && sc.net > 0 && sc.dim === 3) {
    const nf = renderNet(sc, Math.min(1, sc.net));
    if (nf) return nf;
  }
  const m = modelFromScene(sc);
  const included = (n: string) => partShown(sc, m.ptPart.get(n) ?? 0, upTo) && !sc.hiddenPts?.includes(n);
  const names = m.order.filter(included);
  const idx = new Map(names.map((n, i) => [n, i]));
  const {pv, cen0, basePts, rot, rotate, R0, frame} = makeProjector(sc, m);
  const v = m.view ?? {k: 1, bx: 0, by: 0};
  const verts = names.map((n) => pv(m.pts.get(n)!));

  // mặt thấy được: nhìn theo r = (±KX, KY, 1) (phía sau là z âm)
  const cen = centroid(basePts);
  const R: V3 = [obliqueSx(m) * KX, KY, 1];
  const facePts = m.faces.map((f) => f.map((n) => m.pts.get(n)!));
  const normals = facePts.map((fp) => {
    let n: V3 = [0, 0, 0];
    for (let i = 0; i < fp.length; i++) n = add(n, cross(fp[i], fp[(i + 1) % fp.length]));
    n = norm(n);
    return dot(n, sub(centroid(fp), cen)) < 0 ? mul(n, -1) : n;
  });
  const faceVisible = normals.map((n) => (rot ? rotate(n)[2] > 1e-6 : dot(n, R) > 1e-6));
  const onFace = (p: V3): number[] => {
    const out: number[] = [];
    facePts.forEach((fp, i) => {
      if (Math.abs(dot(normals[i], sub(p, fp[0]))) > 1e-6) return;
      let sgn = 0;
      for (let j = 0; j < fp.length; j++) {
        const e = sub(fp[(j + 1) % fp.length], fp[j]);
        const t = dot(cross(e, sub(p, fp[j])), normals[i]);
        if (Math.abs(t) < 1e-9) continue;
        if (sgn === 0) sgn = Math.sign(t);
        else if (Math.sign(t) !== sgn) return;
      }
      out.push(i);
    });
    return out;
  };

  const edges: DrawnFigure['edges'] = [];
  for (const [a, b] of m.edges) {
    let hidden = false;
    if (m.faces.length > 0) {
      const adj = m.faces.map((f, i) => ({f, i})).filter(({f}) => f.includes(a) && f.includes(b));
      hidden = adj.length > 0 && !adj.some(({i}) => faceVisible[i]);
    }
    if (hidden && sc.hideHidden) continue;
    edges.push({a: idx.get(a)!, b: idx.get(b)!, hidden, aux: false});
  }
  m.aux.forEach(([a, b], i) => {
    if (!partShown(sc, m.auxPart[i] ?? 0, upTo) || !idx.has(a) || !idx.has(b)) return;
    let hidden = false;
    if (m.faces.length > 0) hidden = !onFace(mul(add(m.pts.get(a)!, m.pts.get(b)!), 0.5)).some((f) => faceVisible[f]);
    if (hidden && sc.hideHidden) return;
    edges.push({a: idx.get(a)!, b: idx.get(b)!, hidden, aux: true});
  });
  for (const [a, b, tint] of sc.tints ?? []) {
    const [i, j] = [idx.get(a), idx.get(b)];
    const e = edges.find((q) => (q.a === i && q.b === j) || (q.a === j && q.b === i));
    if (e) e.tint = tint;
  }

  const labels = names.map((n) => {
    if (sc.hiddenLabels?.includes(n)) return '';
    if (n.startsWith('#') && !m.merged.has(n)) return '';
    const extra = (m.merged.get(n) ?? []).filter((al) => partShown(sc, m.mergedPart.get(al) ?? 0, upTo));
    return [n.startsWith('#') ? '' : n, ...extra].filter(Boolean).map((x) => shownName(x, sc.alias)).join('≡');
  });
  // mặt phẳng cắt ngang kéo được: thiết diện song song đáy
  const polysOut = m.polys.map((p, i) => ({p, part: m.polyPart[i] ?? 0})).filter(({p, part}) => partShown(sc, part, upTo) && p.every((n) => idx.has(n))).map(({p}) => p.map((n) => idx.get(n)!));
  for (const sx of sc.sections ?? []) {
    if (!partShown(sc, sx.part, upTo) || !sx.plane.every((n) => idx.has(n))) continue;
    const hits = sectionHits(m.edges, (n) => m.pts.get(n), sx.plane);
    if (!hits) continue;
    const ids = hits.map((p) => {
      for (const [n, q] of m.pts) if (idx.has(n) && !n.startsWith('#') && near(p, q)) return idx.get(n)!;
      verts.push(pv(p));
      labels.push('');
      return verts.length - 1;
    });
    ids.forEach((id, k) => edges.push({a: id, b: ids[(k + 1) % ids.length], hidden: false, aux: true}));
    polysOut.push(ids);
  }
  if (sc.slice !== undefined && m.dim === 3) {
    const sec = sliceSection(sc, sc.slice);
    if (sec) {
      const first = verts.length;
      sec.forEach((p) => {
        verts.push(pv(p));
        labels.push('');
      });
      sec.forEach((_, i) => edges.push({a: first + i, b: first + ((i + 1) % sec.length), hidden: false, aux: true}));
      polysOut.push(sec.map((_, i) => first + i));
    }
  }
  // kí hiệu góc vuông / đoạn bằng nhau / góc bằng nhau trên các đoạn đang hiện (tính lại theo vị trí điểm hiện tại)
  const shownSegs: [string, string][] = [...m.edges, ...m.aux.filter(([a, b], i) => partShown(sc, m.auxPart[i] ?? 0, upTo) && idx.has(a) && idx.has(b))];
  const decor = figureMarks({dim: m.dim, pts: m.pts, shown: new Set(names), segs: shownSegs, edges: m.edges, faces: m.faces, defs: m.defs, text: sc.parts[0]?.text ?? '', lengths: sc.net ? [] : sc.lengths, radii: sc.net ? [] : sc.radii?.flatMap((r) => {
    const c = m.circles.find((q) => q.kind !== 'sphere' && m.pts.has(r.o) && near(q.center, m.pts.get(r.o)!) && partShown(sc, q.part, upTo));
    return c ? [{...r, c}] : [];
  }), pv});
  return {
    decor,
    title: m.title,
    dim: m.dim,
    verts,
    labels,
    edges,
    marks: [...m.marks].filter((n) => idx.has(n)).map((n) => idx.get(n)!),
    polys: polysOut,
    curves: m.circles
      .filter((c) => partShown(sc, c.part, upTo))
      .flatMap((c) => {
        const own = !!c.own;
        if (c.kind === 'sphere') {
          // đường viền mặt cầu: hình tròn bán kính R quanh tâm (tỉ lệ theo phép chiếu đang dùng)
          const c2 = pv(c.center);
          const px = rot ? frame.k : v.k;
          const pts: {x: number; y: number}[] = [];
          if (c.upper) {
            // nửa trên: nối đúng hai mép trái/phải của đường tròn đáy đã chiếu (phép chiếu xiên làm đáy rộng hơn R một chút)
            const base = circleSamples({...c, kind: 'circle', upper: undefined}, 96).map(pv);
            const L0 = base.reduce((u, q) => (q.x < u.x ? q : u));
            const R0p = base.reduce((u, q) => (q.x > u.x ? q : u));
            const [mx, my, ax] = [(L0.x + R0p.x) / 2, (L0.y + R0p.y) / 2, (R0p.x - L0.x) / 2];
            for (let i = 0; i <= 48; i++) {
              const t = (i / 48) * Math.PI;
              pts.push({x: Math.round((mx - ax * Math.cos(t)) * 10) / 10, y: Math.round((my - ((R0p.y - L0.y) / 2) * Math.cos(t) - c.r * px * Math.sin(t)) * 10) / 10});
            }
            return [{pts, label: c.label, own}];
          }
          for (let i = 0; i <= 96; i++) {
            const t = (i / 96) * Math.PI * 2;
            pts.push({x: Math.round((c2.x + c.r * px * Math.cos(t)) * 10) / 10, y: Math.round((c2.y + c.r * px * Math.sin(t)) * 10) / 10});
          }
          return [{pts, label: c.label, own}];
        }
        const samples = circleSamples(c, 96);
        if (!c.hideBack) return [{pts: samples.map(pv), label: c.label, own}];
        // nửa xa người xem bị thân khối che: tách thành các đoạn nét liền (gần) và nét đứt (xa)
        const dir: V3 = rot ? [0, 0, 1] : [obliqueSx(m) * KX, KY, 1];
        const depth = (p: V3) => dot(rot ? rotate(sub(p, c.center)) : sub(p, c.center), dir);
        const runs: {pts: {x: number; y: number}[]; dashed: boolean}[] = [];
        samples.forEach((p, i) => {
          const dashed = depth(p) < -1e-9;
          const last = runs[runs.length - 1];
          if (!last || last.dashed !== dashed) {
            const prev = i > 0 ? pv(samples[i - 1]) : null;
            runs.push({pts: prev ? [prev, pv(p)] : [pv(p)], dashed});
          } else last.pts.push(pv(p));
        });
        // đường tròn khép kín: đoạn đầu và đoạn cuối cùng loại nét là một đoạn liền
        if (runs.length > 1 && runs[0].dashed === runs[runs.length - 1].dashed) {
          const first = runs.shift()!;
          runs[runs.length - 1].pts.push(...first.pts.slice(1));
        }
        return runs.map((r) => ({pts: r.pts, label: c.label, dashed: r.dashed, own}));
      }),
    faces: sc.colors
      ? m.faces
          .map((f, i) => ({f, i}))
          .filter(({f}) => f.every((n) => idx.has(n)))
          .map(({f, i}) => ({poly: f.map((n) => idx.get(n)!), color: FACE_COLORS[i % FACE_COLORS.length], visible: faceVisible[i]}))
      : [],
  };
}

// ------------------------------------------------------------------ tách đề thành các phần
export function splitParts(raw: string): {label: string; text: string}[] {
  const text = raw || '';
  type Cut = {idx: number; skip: number; label: string};
  const cuts: Cut[] = [];
  const kl = /(?:^|[\n;])\s*(?:KL|Kết luận|Yêu cầu)\s*[:：]/i.exec(text);
  if (kl) cuts.push({idx: kl.index, skip: kl[0].length, label: 'KL'});
  // "b)" đang ở trong ngoặc mở là phần đuôi của "(M khác A và b)", "(b nằm giữa m và c)" (đề gõ chữ thường), không phải nhãn câu b)
  const depth: number[] = [];
  for (let i = 0, d = 0; i < text.length; i++) {
    depth.push(d);
    if (text[i] === '(') d++;
    else if (text[i] === ')') d = Math.max(0, d - 1);
  }
  const depthAt = (i: number) => depth[i] ?? 0;
  for (const mm of text.matchAll(/(?:^|(?<=[\s;.:]))(?:(?:[Cc]âu|[Ýý]|[Pp]hần)\s*)?([a-e1-9])\s*(?:\)\s*|\/\s+)/gu)) {
    if (mm.index === undefined || depthAt(mm.index) > 0) continue;
    // "S.ABCD" và "(ABCD)" không bị nhầm: chỉ nhận a)…e) hoặc 1)…9) đứng sau khoảng trắng/dấu câu
    cuts.push({idx: mm.index, skip: mm[0].length, label: `${mm[1].toLowerCase()})`});
  }
  // "(1) … (2) …" và "(a) … (b) …": trong ngoặc, theo sau là câu mới viết hoa (không nhầm "đường thẳng (d)", "(O; 1)")
  for (const mm of text.matchAll(/(?:^|(?<=[\s;.:]))\(([1-9a-e])\)\s+(?=[A-ZÀ-ỸĐ])/gu)) {
    if (mm.index !== undefined) cuts.push({idx: mm.index, skip: mm[0].length, label: `${mm[1]})`});
  }
  // "a. …", "b: …", "c - …" ở đầu dòng (không nhầm tên điểm vì chữ thường, và phải đứng đầu dòng)
  for (const mm of text.matchAll(/(?:^|\n)[ \t]*([a-e])[ \t]*[.:\-–][ \t]+(?=[A-ZÀ-ỸĐa-zà-ỹ])/gu)) {
    if (mm.index !== undefined && !cuts.some((c) => Math.abs(c.idx - mm.index!) < 3)) cuts.push({idx: mm.index, skip: mm[0].length, label: `${mm[1]})`});
  }
  // đề đánh số "1. … 2. … 3. …" (đầu dòng hoặc sau dấu chấm câu, kể cả khi dán thành một dòng): chỉ nhận dãy liên tiếp bắt đầu từ 1,
  // nên số thập phân ("3.5"), "S.ABCD", "Bài 2." không bị nhầm thành phần của đề
  let expect = 1;
  for (const mm of text.matchAll(/(?:^|\n)[ \t]*([1-9])[ \t]*\.[ \t]+(?=\S)|(?<=[.;:?!][ \t])([1-9])\.[ \t]+(?=[A-ZÀ-Ỹ])/gu)) {
    const n = Number(mm[1] ?? mm[2]);
    if (mm.index === undefined || n !== expect) continue;
    expect++;
    cuts.push({idx: mm.index, skip: mm[0].length, label: `${n}.`});
  }
  cuts.sort((a, b) => a.idx - b.idx);
  const parts: {label: string; text: string}[] = [];
  let pos = 0;
  let label = 'Đề';
  for (const c of cuts) {
    parts.push({label, text: text.slice(pos, c.idx)});
    pos = c.idx + c.skip;
    label = c.label;
  }
  parts.push({label, text: text.slice(pos)});
  return parts.filter((p, i) => i === 0 || p.text.trim()).map((p) => ({label: p.label, text: p.text.trim()}));
}

// ------------------------------------------------------------------ vào chính
export interface SceneBuild {
  scene: GeoScene | null;
  notes: string[];
  ignored: string[];
}

/**
 * Đề VIẾT TAY: bộ nhận dạng trả LaTeX lẫn chữ (\text{...}, A^{\prime}, \perp, \widehat{ABC}, dòng ngăn bằng \\, chữ cái đỉnh bị tách cách "A B C D").
 * Đưa về văn bản thường mà bộ phân tích đề hiểu; đề gõ chữ đi qua đây không đổi gì đáng kể.
 */
export function cleanHandwritten(raw: string): string {
  // đề dán từ PDF/ảnh hay bị ngắt dòng giữa câu ("điểm ⏎ D thuộc cung ⏎ AB"): nối lại, trừ khi dòng trước đã kết thúc câu hoặc dòng sau mở câu/phần mới
  // chữ dán từ PDF: ký hiệu font Symbol nằm ở vùng riêng (U+F0xx) và chữ nghiêng toán học (𝐴𝐵𝐶 → ABC)
  const SYMBOL_FONT: Record<number, string> = {0xf05e: '⊥', 0xf03d: '=', 0xf028: '(', 0xf029: ')', 0xf044: '△', 0xf0b7: '⋅', 0xf0b0: '°', 0xf0de: '⇒', 0xf0bb: '≈', 0xf03c: '<', 0xf03e: '>', 0xf0a3: '≤', 0xf0b3: '≥', 0xf0d0: '∠', 0xf0d6: '√', 0xf0b4: '×', 0xf0ae: '→', 0xf0ce: '∈', 0xf02b: '+', 0xf02d: '-', 0xf02f: '/'};
  let t = (raw || '').replace(/[-]/g, (c) => SYMBOL_FONT[c.charCodeAt(0)] ?? ' ').normalize('NFKC').replace(/\r/g, '').replace(/−/g, '-').replace(/([^\n.;:?!])[ \t]*\n[ \t]*(?=\S)(?![A-ZĐ][a-zà-ỹ]|(?:câu|ý|phần)\s|[a-e1-9]\s*[).]\s|(?:GT|KL|Bài)\b)/gu, (w: string, prev: string, off: number, all: string) => {
    // đề TÓM TẮT viết mỗi dòng một mệnh đề ("AH ⊥ BC tại H ⏎ M ∈ BC"): dòng trước kết thúc bằng tên điểm/số/ngoặc đóng, dòng sau mở đầu bằng
    // tên điểm, ngoặc, kí hiệu hay gạch đầu dòng → giữ chỗ xuống dòng làm ranh giới mệnh đề (không nối "…tại H M ∈ BC" thành đoạn HM)
    const next = all.slice(off + w.length, off + w.length + 14);
    const before = all.slice(Math.max(0, off - 6), off + 1);
    // gạch đầu dòng, hoặc dòng sau mở đầu bằng "TÊN + kí hiệu quan hệ" ("SA ⊥ (ABCD)", "M: tđ SB", "AB = 2a"): luôn là mệnh đề mới
    if (/^(?:[•●▪◦‣·*+]|[-–—]\s)/u.test(next) || /^(?:[A-Z]'?){1,4}\s*(?:[⊥∥∩∈∉=:<>≡]|\/\/|\\(?:perp|parallel|cap|in)\b)/.test(next)) return `${prev}\n`;
    // gõ chữ thường: dòng sau là danh sách tên + kí hiệu ("ad, be, cf: dcao", "m ∈ bc", "h = ad ∩ be")
    if (/^(?:[a-z]'?){1,4}(?:\s*,\s*(?:[a-z]'?){1,4})*\s*(?:[⊥∥∩∈∉=:<>≡]|\/\/)/.test(all.slice(off + w.length, off + w.length + 30))) return `${prev}\n`;
    const endsName = /[A-Z'\d)}°]$/.test(before) || /\d\s*(?:cm|dm|mm|m|km)$/.test(before);
    return endsName && /^(?:[A-Z(△Δ∆∠⊥]|\\[a-zA-Z])/.test(next) ? `${prev}\n` : `${prev} `;
  });
  t = t.replace(/\$+/g, ' ');
  t = t.replace(/\\\\(?![a-zA-Z])/g, '\n').replace(/\\(?:quad|qquad|,|;|:|!)/g, ' ').replace(/\\(?:left|right|displaystyle|big|Big)(?![a-zA-Z])\s*/g, '');
  t = t.replace(/\\(?:text|textrm|mathrm|mathbf|textbf|operatorname)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$1');
  t = t.replace(/\\([{}])/g, '$1').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  t = t.replace(/\^\s*\{\s*\\prime\s*\}|\^\s*\\prime|\\prime|\^\s*\{\s*'\s*\}/g, "'");
  t = t.replace(/\\(?:bot|perp)(?![a-zA-Z])/g, ' ⊥ ').replace(/\\(?:parallel|Vert|mid\s*\\mid)(?![a-zA-Z])/g, ' ∥ ').replace(/\\cap(?![a-zA-Z])/g, ' ∩ ');
  t = t.replace(/\\in(?![a-zA-Z])/g, ' ∈ ').replace(/\\equiv(?![a-zA-Z])/g, ' ≡ ').replace(/\\(?:triangle|bigtriangleup)(?![a-zA-Z])/g, ' △ ');
  // "\triangle{ABC}", "\Delta{ABC}": bỏ ngoặc nhọn quanh tên tam giác
  t = t.replace(/(?:[△Δ∆]|\\Delta(?![a-zA-Z]))\s*\{\s*((?:[A-Z]'?){3})\s*\}/g, ' △ $1');
  t = t.replace(/\\(?:widehat|hat|angle)\s*\{?\s*([A-Z]'?[A-Z]'?[A-Z]'?)\s*\}?/g, ' góc $1 ');
  t = t.replace(/\\(?:overline|overrightarrow|vec|overleftrightarrow)\s*\{\s*([A-Z]'?[A-Z]'?)\s*\}/g, '$1');
  t = t.replace(/\\(?:Rightarrow|Longrightarrow|Leftrightarrow|rightarrow|to)(?![a-zA-Z])/g, ';').replace(/\\sqrt\s*(\d)/g, '√$1').replace(/\\cdot|\\times/g, '*');
  // chữ PDF: dấu mũ rời đứng trước tên góc ("̂ DCB") và ký hiệu độ "◦"
  t = t.replace(/\u0302\s*([A-Z]{3})/g, ' góc $1 ').replace(/◦|∘/g, '°');
  // tên hình bị tách chữ đầu: "hình bình hành P AQB" → "PAQB"
  t = t.replace(/(hình\s+(?:bình hành|vuông|chữ nhật|thoi|thang(?:\s+(?:vuông|cân))?)|tứ giác|tam giác)\s+([A-Z])\s+([A-Z]{2,3})(?![\p{L}'])/gu, '$1 $2$3');
  // cung: "\overset{\frown}{AB}", "\wideparen{AB}", "⌢AB" (kí hiệu đứng trước) và chữ PDF "A⌢B" (kí hiệu lọt vào giữa)
  t = t.replace(/\\(?:overset|stackrel)\s*\{\s*\\(?:frown|smile)\s*\}\s*\{\s*([A-Z]'?[A-Z]'?)\s*\}|\\(?:wideparen|overarc|arc)\s*\{\s*([A-Z]'?[A-Z]'?)\s*\}/g, (_w: string, a?: string, b?: string) => ` cung ${a ?? b} `);
  t = t.replace(/[⌢⏜]\s*([A-Za-z]'?[A-Za-z]'?)(?![A-Za-z'])/g, 'cung $1');
  t = t.replace(/([A-Z])\s*[≈∼⌢⏜]\s*([A-Z])/g, 'cung $1$2');
  t = t.replace(/[´‘’′]/g, "'").replace(/⟂|⊥/g, '⊥').replace(/\u2225|\|\|/g, '∥');
  // chữ cái đỉnh bị đọc tách: "A B C D", "S . A B C D", "A ' B ' C '" → ABCD, S.ABCD, A'B'C'
  t = t.replace(/(?<![A-Za-z'])([A-Z])\s*['`]\s*(?=[A-Z]\s*'|\s|$|[.,;)])/g, "$1'");
  t = t.replace(/(?<![\p{L}'])((?:[A-Z]'?)(?:\s+[A-Z]'?){2,})(?![\p{L}'])(?!\s+(?:lần lượt|lan luot)(?![\p{L}]))/gu, (m) => m.replace(/\s+/g, ''));
  // đoạn hai chữ cái bị tách ("S A ⊥", "trung điểm S B"): chỉ gộp khi đứng trước ký hiệu/từ quan hệ hoặc sau từ chỉ đoạn
  t = t.replace(/(?<![\p{L}'])([A-Z]'?)\s+([A-Z]'?)(?=\s*(?:⊥|∥|∩|≡|=|vuông|song|trùng|giao|là\s|cắt)(?![\p{L}]))/gu, '$1$2');
  t = t.replace(/(?<=(?:điểm|nối|đoạn|cạnh|thẳng|đường)\s)([A-Z]'?)\s+([A-Z]'?)(?![\p{L}'])/gu, '$1$2');
  // đoạn thẳng đọc tách ở chỗ bất kỳ ("sao cho O H lớn hơn O A", "bán kính O B tại"): hai chữ hoa lẻ liền nhau; trừ danh sách điểm ("Gọi M N", "các điểm")
  // … và danh sách tên cách bằng dấu cách đứng trước "lần lượt" ("M N P lần lượt là trung điểm…")
  t = t.replace(/(?<!(?:[Gg]ọi|[Ll]ấy|các|và|hay|với|điểm|nối)\s)(?<!(?<![\p{L}'])[A-Z]'?[ \t]+)(?<![\p{L}'])([A-Z]'?)[ \t]+([A-Z]'?)(?![\p{L}'])(?!\s*[A-Z](?![\p{L}]))(?![ \t]+(?:lần lượt|lan luot)(?![\p{L}]))/gu, '$1$2');
  t = t.replace(/chín\s*mươi\s*độ/gi, '90°').replace(/ba\s*mươi\s*độ/gi, '30°').replace(/sáu\s*mươi\s*độ/gi, '60°').replace(/bốn\s*mươi\s*lăm\s*độ/gi, '45°');
  t = t.replace(/(?<![\p{L}'])([A-Z]'?)\s*\.\s*((?:[A-Z]'?){3,})/gu, '$1.$2');
  return t.replace(/[ \t]+/g, ' ').trim();
}

/** Tọa độ trong đề: A(1;2;3) (Oxyz) hoặc A(1;2) (Oxy), cũng nhận dấu phẩy. */
export function parseCoords(raw: string): Map<string, V3> {
  const out = new Map<string, V3>();
  const num = (s: string) => parseFloat(s.replace(',', '.'));
  for (const mm of raw.matchAll(/(?<![A-Za-z'])([A-Z]'?)\s*\(\s*(-?\d+(?:[.,]\d+)?)\s*[;,]\s*(-?\d+(?:[.,]\d+)?)(?:\s*[;,]\s*(-?\d+(?:[.,]\d+)?))?\s*\)/g)) {
    out.set(mm[1], [num(mm[2]), num(mm[3]), mm[4] !== undefined ? num(mm[4]) : 0]);
  }
  return out;
}

/** Có ít nhất một điểm cho bằng ba tọa độ → hệ Oxyz. */
const coordsAre3D = (raw: string) => /(?<![A-Za-z'])[A-Z]'?\s*\(\s*-?\d+(?:[.,]\d+)?\s*[;,]\s*-?\d+(?:[.,]\d+)?\s*[;,]\s*-?\d+(?:[.,]\d+)?\s*\)/.test(raw);

/**
 * Đoạn thẳng được nhắc trong lời một phần (tứ giác BCEF, IM ⊥ EF, AB.AC = AD.AK, góc COD…) mà hình chưa có: kẻ thêm vào phần đó,
 * như học sinh vẽ khi làm câu ấy (nên phần chỉ có lời chứng minh vẫn có nút vẽ riêng). Không vẽ đường tròn phụ (lộ lời giải).
 */
function drawNamedSegments(m: Model, text: string): void {
  const on = (n: string, p: string, q: string) => {
    const [X, A, B] = [m.pts.get(n)!, m.pts.get(p)!, m.pts.get(q)!];
    return len(cross(sub(B, A), sub(X, A))) < 1e-6 * Math.max(1e-9, len(sub(B, A)) ** 2);
  };
  const seg = (a: string, b: string) => {
    if (a === b || !m.pts.has(a) || !m.pts.has(b) || a.startsWith('#') || b.startsWith('#')) return;
    // nằm trên một đường đã vẽ (AE với E thuộc cạnh AC, KB với K trên đường BC): không kẻ chồng
    if ([...m.edges, ...m.aux].some(([p, q]) => m.pts.has(p) && m.pts.has(q) && on(a, p, q) && on(b, p, q))) return;
    m.aux.push([a, b]);
    m.auxPart.push(m.cur);
  };
  // hình không gian: mặt phẳng ba điểm "(AHK)", "(AB'D')" là tam giác học sinh kẻ ra; mặt có sẵn (ABCD) thì cạnh đã có
  if (m.dim === 3) for (const r of text.matchAll(/\(\s*((?:[A-Z]'?){3})\s*\)/gu)) pointsIn(r[1]).forEach((n, k, ns) => seg(n, ns[(k + 1) % 3]));
  const t = text.replace(/\([^()]*\)/g, ' ').replace(/(?<![\p{L}])(?:CM|Cm|cm)(?=\s*(?:rằng|:|$))/gu, ' ');
  for (const r of t.matchAll(/(tam giác|tứ giác|hình\s+(?:bình hành|chữ nhật|vuông|thoi|thang(?:\s*cân|\s*vuông)?)|góc)?\s*(?<![\p{L}'])((?:[A-Z]'?){2,4})(?![\p{L}'])/gu)) {
    const ns = pointsIn(r[2]);
    if (ns.length === 2) seg(ns[0], ns[1]);
    else if (r[1] === 'góc' && ns.length === 3) [0, 2].forEach((k) => seg(ns[1], ns[k]));
    else if (r[1] && r[1] !== 'góc') ns.forEach((n, k) => seg(n, ns[(k + 1) % ns.length]));
  }
}

/**
 * GÓC / CUNG CHO TRƯỚC trên đường tròn ("C ∈ (O): ∠CAB = 30°", "∠AOB = 120°", "sđ cung AB = 60°"): điểm đặt tự do trên đường tròn được đặt lại
 * bằng phép quay quanh tâm (góc ở tâm = d, góc nội tiếp = d chắn cung 2d) và giữ công thức đó khi kéo. Trả true nếu có điểm được đặt lại.
 */
function fixGivenAngles(m: Model, text: string): boolean {
  if (m.dim !== 2) return false;
  const gt = text.split(/chứng minh|cmr|c\/m|(?:^|[\s;.])(?:tính|tìm)\s/iu)[0];
  const P = (n: string) => m.pts.get(n);
  const free = (n: string) => !n.startsWith('#') && (!m.defs.has(n) || m.defs.get(n)!.k === 'onc' || (m.loose ?? []).includes(n)) && !m.edges.some((e) => e.includes(n));
  const angAt = (x: string, y: string, z: string) => {
    const [u, v] = [sub(P(x)!, P(y)!), sub(P(z)!, P(y)!)];
    return (Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v))))) * 180) / Math.PI;
  };
  const rotAround = (p: V3, o: V3, deg: number): V3 => {
    const t = (deg * Math.PI) / 180;
    const [x, y] = [p[0] - o[0], p[1] - o[1]];
    return [o[0] + x * Math.cos(t) - y * Math.sin(t), o[1] + x * Math.sin(t) + y * Math.cos(t), p[2]];
  };
  let changed = false;
  const conds = [
    ...[...gt.matchAll(/góc\s*([A-Z]'?)([A-Z]'?)([A-Z]'?)\s*(?:=|bằng)\s*(\d+(?:[.,]\d+)?)\s*°/gu)].map((k) => ({x: k[1], y: k[2], z: k[3], d: parseFloat(k[4].replace(',', '.')), arc: false})),
    ...[...gt.matchAll(/(?:số đo\s*)?cung\s*(?:nhỏ\s*)?([A-Z]'?)([A-Z]'?)\s*(?:=|bằng)\s*(\d+(?:[.,]\d+)?)\s*°/gu)].map((k) => ({x: k[1], y: '', z: k[2], d: parseFloat(k[3].replace(',', '.')), arc: true})),
  ];
  for (const c of conds) {
    if (!(c.d > 0 && c.d < 180) || ![c.x, c.z, ...(c.y ? [c.y] : [])].every((n) => P(n))) continue;
    for (const circ of m.circles) {
      if (circ.kind === 'sphere') continue;
      const O = m.order.find((n) => !n.startsWith('#') && near(P(n)!, circ.center));
      if (!O) continue;
      const on = (n: string) => Math.abs(len(sub(P(n)!, circ.center)) - circ.r) < 1e-6;
      const central = c.arc || c.y === O;
      if (!on(c.x) || !on(c.z) || (!central && !on(c.y))) continue;
      const vertex = central ? O : c.y;
      if (Math.abs(angAt(c.x, vertex, c.z) - c.d) < 1e-6) break;
      // điểm được đặt lại: điểm tự do, ưu tiên điểm có sau
      const cand = [c.z, c.x].filter(free).sort((a, b) => m.order.indexOf(b) - m.order.indexOf(a));
      const mv = cand[0];
      if (!mv) break;
      const other = mv === c.x ? c.z : c.x;
      const turn = central ? c.d : 2 * c.d;
      const opts = [turn, -turn]
        .map((deg) => ({deg, p: rotAround(P(other)!, P(O)!, deg)}))
        .filter(({p}) => {
          const keep = P(mv)!;
          m.pts.set(mv, p);
          const ok = Math.abs(angAt(c.x, vertex, c.z) - c.d) < 1e-6;
          m.pts.set(mv, keep);
          return ok;
        })
        .sort((a, b) => len(sub(a.p, P(mv)!)) - len(sub(b.p, P(mv)!)));
      if (!opts.length) break;
      m.pts.set(mv, opts[0].p);
      // công thức quay đặt ngay sau công thức của các điểm nó dựa vào (để điểm dựng sau tính lại đúng thứ tự)
      const d: GeoDef = {k: 'rot', p: other, o: O, deg: opts[0].deg};
      const rest = [...m.defs].filter(([n]) => n !== mv);
      const after = Math.max(-1, ...[other, O].map((n) => rest.findIndex(([k]) => k === n)));
      rest.splice(after + 1, 0, [mv, d]);
      m.defs = new Map(rest);
      m.loose = (m.loose ?? []).filter((n) => n !== mv);
      m.notes.push(`${mv} đặt theo ${c.arc ? `cung ${c.x}${c.z}` : `góc ${c.x}${c.y}${c.z}`} = ${c.d}°`);
      changed = true;
      break;
    }
  }
  return changed;
}

/** Điểm phụ của đường có tên (d, tia Ax) thành điểm ẩn tên "#W" mang nhãn "d" / "x"; lời nhắn nhắc "AW" đổi về "d". */
function hideLineHelpers(m: Model, ctx: LineCtx): void {
  const ren = new Map(Object.keys(ctx.helpers).filter((w) => m.pts.has(w)).map((w) => [w, `#${w}`] as const));
  if (!ren.size) return;
  const rn = (n: string) => ren.get(n) ?? n;
  m.pts = new Map([...m.pts].map(([k, v]) => [rn(k), v]));
  m.order = m.order.map(rn);
  m.ptPart = new Map([...m.ptPart].map(([k, v]) => [rn(k), v]));
  m.marks = new Set([...m.marks].filter((n) => !ren.has(n)));
  m.aux = m.aux.map(([a, b]) => [rn(a), rn(b)]);
  m.edges = m.edges.map(([a, b]) => [rn(a), rn(b)]);
  m.defs = new Map([...m.defs].map(([k, d]) => [rn(k), JSON.parse(JSON.stringify(d), (key, val) => (typeof val === 'string' && key !== 'k' && key !== 'f' && key !== 'r' && key !== 'mode' ? rn(val) : Array.isArray(val) ? val.map((x) => (typeof x === 'string' ? rn(x) : x)) : val)) as GeoDef]));
  m.loose = m.loose?.map(rn);
  for (const [w, h] of ren) m.merged.set(h, [...(m.merged.get(w) ?? []), ctx.helpers[w]]);
  for (const w of ren.keys()) m.merged.delete(w);
  const say = (x: string) => [...ctx.lines].reduce((s0, [n, L]) => s0.split(`${L.p}${L.w}`).join(n).split(`${L.w}${L.p}`).join(n).replace(new RegExp(`(?<![\\p{L}'])${L.w}(?![\\p{L}'])`, 'gu'), n), x);
  m.notes = m.notes.map(say);
  m.ignored = m.ignored.map(say);
  // tên hình gốc ghép từ điểm phụ ("Góc WOV", "Tia OW, OV") → nhãn thật ("Góc xOy", "Tia Ox, Ox'")
  m.title = m.title.replace(/[A-Z]/g, (c) => (ren.has(c) ? ctx.helpers[c] : c));
}

export function buildScene(raw00: string): SceneBuild {
  const plain = plainLengths(raw00 || '');
  if (plain === (raw00 || '')) return buildLetters(raw00);
  const b = buildLetters(plain);
  const parts = splitParts(cleanHandwritten(raw00)); // lời đề hiện ra vẫn là chữ thầy cô viết
  if (b.scene && parts.length === b.scene.parts.length) b.scene.parts = parts;
  return b;
}

function buildLetters(raw00: string): SceneBuild {
  // mọi độ dài theo một chữ ("AB = 2x, AC = 3x"): dựng như "2a, 3a" để đúng tỉ lệ, lời đề và nhãn giữ chữ của đề
  const one = oneLetter(raw00 || '');
  const b = one ? buildOne(one.text) : null;
  if (!one || !b?.scene) return buildOne(raw00);
  const parts = splitParts(cleanHandwritten(raw00));
  if (parts.length === b.scene.parts.length) b.scene.parts = parts;
  for (const l of [...(b.scene.lengths ?? []), ...(b.scene.radii ?? [])]) l.label = l.label.replace(/a(?!\p{L})/u, one.letter);
  return b;
}

function buildOne(raw00: string): SceneBuild {
  // tên có chỉ số (A₁, A_1, A1) → chữ cái chưa dùng; hiển thị lại đúng tên ở hình và lời nhắn
  const {text: raw0, alias} = aliasSubscripts(raw00 || '');
  let raw = cleanHandwritten(raw0);
  // dán nhiều bài một lúc ("Bài 1 … Bài 2 …"): vẽ bài đầu, báo rõ số bài còn lại (nếu trộn lại sẽ ra hình sai)
  const heads = [...raw.matchAll(/(?:^|\n)\s*(?:Bài|Câu)\s*\d+\s*[.:)(]/giu)];
  const moreProblems = heads.length >= 2 ? heads.length - 1 : 0;
  if (moreProblems > 0) raw = raw.slice(heads[0].index, heads[1].index);
  // đề lẫn đơn vị (3 dm, 40 cm): dựng theo một đơn vị, lời đề và nhãn trên hình giữ như đã viết
  const asGiven = raw;
  raw = oneUnit(raw);
  const mixed = raw !== asGiven;
  const parts = splitParts(raw);
  const notes: string[] = [];
  const lineCtx = newLineCtx();
  const base = normalizeProblem(parts[0]?.text ?? '', lineCtx);
  let m = buildFigure(base, notes);
  let figText = base;
  if (!m) {
    figText = normalizeProblem(raw, lineCtx);
    m = buildFigure(figText, notes);
  }
  const given = m ? givenOn(m, mixed ? normalizeProblem(figText === base ? splitParts(asGiven)[0]?.text ?? '' : asGiven) : figText) : [];
  if (m && m.dim === 2 && (given.length || /[A-Z]'?[A-Z]'?\s*=\s*\d+(?:[.,]\d+)?\s*[A-Z]'?[A-Z]/u.test(figText)) && parseCoords(upperPointNames(raw)).size === 0) {
    const ring = ringOf(m).ring;
    // tam giác nội tiếp đường tròn cho bán kính bằng số: cạnh và bán kính cùng một tỉ lệ
    const round = ring.length === 3 && /(?<!đường tròn\s*)nội tiếp/u.test(figText) ? givenRadii(asGiven === raw ? asGiven : raw)[0] : undefined;
    const fit = (round && circleRing(ring, given, round.v / (round.d ? 2 : 1), m.title)) || altitudeRing(ring, given, figText, m.title) || (ring.length >= 3 ? fitLengths(Object.fromEntries(m.pts), ring, given, figText, m.title) : null);
    if (fit) for (const n of ring) m.pts.set(n, fit[n]);
    // cho độ dài đường chéo thì kẻ nó ra để ghi số đo
    for (const g of given)
      if (g.a !== g.b && ring.includes(g.a) && ring.includes(g.b) && ![...m.edges, ...m.aux].some((e) => e.includes(g.a) && e.includes(g.b))) {
        m.aux.push([g.a, g.b]);
        m.auxPart.push(0);
      }
  }
  // tọa độ cho sẵn: đặt các điểm đúng chỗ (hình không nhận ra nhưng có ≥ 2 điểm có tọa độ → vẽ các điểm đó)
  // đề gõ không dấu ("tam giac abc co a(1;2)"): chữ thô chưa có tên hình để viết hoa tên điểm → đọc trên bản đã chuẩn hóa
  let coordSrc = upperPointNames(raw);
  let coords = parseCoords(coordSrc);
  if (coords.size === 0 && /\(\s*-?\d/.test(raw)) coords = parseCoords((coordSrc = figText));
  if (coords.size > 0) {
    const is3D = coordsAre3D(coordSrc);
    if (m && (m.dim === 3) === is3D) {
      // đường tròn có tâm tại một điểm được cho tọa độ ("đường tròn (C) tâm I(1;2)"): tâm theo điểm đó
      for (const c of m.circles) {
        const n = [...coords.keys()].find((k) => m!.pts.has(k) && near(m!.pts.get(k)!, c.center));
        if (n) c.center = is3D ? coords.get(n)! : [coords.get(n)![0], coords.get(n)![1], 0];
      }
      for (const [n, p] of coords) if (m.pts.has(n)) m.pts.set(n, p);
      // điểm dựng theo một mặt (đỉnh chóp, đỉnh mặt trên lăng trụ / hình hộp): tính lại công thức theo tọa độ cho sẵn, nếu không lần kéo đầu tiên kéo điểm về chỗ của hình mẫu
      for (const [n, d] of m.defs) {
        if (d.k !== 'aff' || ![n, d.o, d.a, d.b].some((x) => coords.has(x))) continue;
        const [O, A, B, P] = [d.o, d.a, d.b, n].map((x) => m!.pts.get(x));
        if (!O || !A || !B || !P) continue;
        const nd = affDef(d.o, d.a, d.b, O, A, B, P) as Extract<GeoDef, {k: 'aff'}>;
        if ([nd.s, nd.t, nd.h].every(Number.isFinite)) m.defs.set(n, d.lock ? {...nd, lock: true} : nd);
      }
      // đường tròn của hình gốc dựng theo đường kính: tính lại theo tọa độ cho sẵn (nếu không, đề vẽ thêm "đường tròn đường kính AB" sẽ ra hai đường tròn lệch nhau)
      for (const c of m.circles) {
        if ((c.of?.f !== 'diam' && c.of?.f !== 'circum') || !c.of.n.every((n) => m!.pts.has(n))) continue;
        const ps = c.of.n.map((n) => m!.pts.get(n)!);
        let cen: V3 = mul(add(ps[0], ps[1]), 0.5);
        if (c.of.f === 'circum') {
          // tâm đường tròn qua ba điểm (cùng công thức với circumOf)
          const [A, B, C] = ps;
          const [ca, cb] = [sub(A, C), sub(B, C)];
          const n0 = cross(ca, cb);
          const nn = dot(n0, n0);
          if (nn < 1e-12) continue;
          cen = add(C, mul(cross(sub(mul(cb, dot(ca, ca)), mul(ca, dot(cb, cb))), n0), 1 / (2 * nn)));
        }
        // điểm đặt tên ở tâm cũ (O) mà đề không cho tọa độ: dời theo tâm mới
        for (const n of m.order) {
          if (coords.has(n) || c.of.n.includes(n)) continue;
          const d = m.defs.get(n);
          if ((d?.k === 'calc' && d.n.join() === c.of.n.join()) || (!d && near(m.pts.get(n)!, c.center))) m.pts.set(n, cen);
        }
        c.center = cen;
        c.r = len(sub(ps[0], cen));
      }
      m.notes.push(`đặt tọa độ ${[...coords.keys()].filter((n) => m!.pts.has(n)).join(', ')}`);
    } else if (!m && coords.size >= 2) {
      const bare: Model = {pts: new Map(), order: [], edges: [], aux: [], faces: [], marks: new Set(), polys: [], merged: new Map(), cur: 0, ptPart: new Map(), auxPart: [], polyPart: [], mergedPart: new Map(), circles: [], sections: [], defs: new Map(), dim: is3D ? 3 : 2, title: is3D ? 'Hình trong không gian Oxyz' : 'Hình trong mặt phẳng Oxy', notes, ignored: []};
      for (const [n, p] of coords) {
        bare.pts.set(n, is3D ? p : [p[0], p[1], 0]);
        bare.order.push(n);
        bare.ptPart.set(n, 0);
        bare.marks.add(n);
      }
      m = bare;
      m.notes.push(`${coords.size} điểm theo tọa độ`);
    }
  }
  if (!m) return {scene: null, notes, ignored: raw.trim() ? ['Chưa nhận ra hình trong đề (cần tên hình và các đỉnh, ví dụ "hình chóp S.ABCD" hoặc "tam giác ABC vuông tại A")'] : []};
  // "vẽ lùi sang trái" / "nhìn từ bên trái": hình biểu diễn có phía sau lùi lên trái (hình hộp vẽ tay lùi sang trái)
  if (m.dim === 3 && /lùi\s*(?:về\s*|sang\s*)?(?:bên\s*|phía\s*)?trái|nhìn\s*từ\s*(?:bên\s*|phía\s*)?trái/.test(raw)) m.view = {k: 1, bx: 0, by: 0, sx: -1};
  fixView(m);
  m.cur = 0;
  m.ignored = [...new Set(m.ignored)];
  m.notes = [...new Set(m.notes)];
  if (moreProblems > 0) m.ignored.push(`Đề có ${moreProblems + 1} bài: đã vẽ bài đầu, hãy dán từng bài còn lại để vẽ tiếp`);
  addExtras(m, figText);
  parts.forEach((pt, i) => {
    if (i === 0) return;
    m!.cur = i;
    addExtras(m!, normalizeProblem(pt.text, lineCtx));
    drawNamedSegments(m!, pt.text);
  });
  // đề chỉ có tọa độ điểm + đường tròn (đường tròn / nửa đường tròn vẽ tay kèm đường kính): tên hình theo đường tròn, không để "Hình trong mặt phẳng Oxy"
  if (m.title === 'Hình trong mặt phẳng Oxy' && m.polys.length === 0 && m.circles.length > 0) {
    const t = m.circles.map((c) => c.label).join(', ');
    m.title = t[0].toUpperCase() + t.slice(1);
  }
  // điểm có tên trong PHẦN ĐỀ (giả thiết) mà không dựng được: nói rõ tên điểm và mệnh đề chứa nó, để giáo viên sửa câu chữ (hình vẫn vẽ phần đã hiểu)
  if (m.dim === 2 || m.faces.length > 0) {
    const have = new Set([...m.order, ...[...m.merged.values()].flat()]);
    const lost = new Map<string, string>();
    for (const cl of figText.split(/[;\n]|\.(?![A-Z]|\d)/)) {
      if (/chứng minh|cm rằng|c\/m|tính|tìm|so sánh|xác định/i.test(cl)) continue;
      // chỉ xét tên đứng ở chỗ ĐỊNH NGHĨA một điểm: "N là…", "N thuộc…", "… = N", "… tại N", "điểm N"
      for (const k of cl.matchAll(/(?<![\p{L}A-Z'])([A-Z]'?)\s*(?:là|thuộc)(?![\p{L}])|(?:=|tại|ở|điểm)\s*([A-Z]'?)(?![\p{L}A-Z'(])/gu)) {
        const n = k[1] ?? k[2];
        if (!have.has(n) && !lost.has(n) && !/^[RSV]$/.test(n)) lost.set(n, cl.trim());
      }
    }
    if (lost.size > 0 && !m.ignored.some((x) => /^Chưa/.test(x))) {
      const byClause = new Map<string, string[]>();
      for (const [n, cl] of lost) byClause.set(cl, [...(byClause.get(cl) ?? []), n]);
      for (const [cl, ns] of byClause) m.ignored.push(`Chưa dựng được điểm ${ns.join(', ')}: "${cl.slice(0, 60)}"`);
    } else if (lost.size > 0) {
      const named = m.ignored.join(' ');
      const rest = [...lost.keys()].filter((n) => !new RegExp(`(?<![\\p{L}'])${n}(?![\\p{L}'])`, 'u').test(named));
      if (rest.length) m.ignored.push(`Chưa dựng được điểm ${rest.join(', ')}`);
    }
  }
  m.ignored = [...new Set([...m.ignored, ...impossibleLengths(figText)])];
  m.notes = [...new Set(m.notes)];
  const angleFixed = fixGivenAngles(m, figText);
  hideLineHelpers(m, lineCtx);
  if (Object.keys(alias).length) {
    m.alias = alias;
    m.ignored = m.ignored.map((x) => shownText(x, alias));
    m.notes = m.notes.map((x) => shownText(x, alias));
  }
  const sc0 = toScene(m, parts.length ? (mixed ? splitParts(asGiven) : parts) : [{label: 'Đề', text: asGiven}]);
  // điểm vừa đặt lại theo góc cho trước: tính lại các điểm dựng sau dựa trên nó
  const scene = angleFixed ? applyDefs(sc0) : sc0;
  // số đo trong đề: "AB = a", "AD = 2a", "SA = a√2", "OA = 2R", "(O; 5)", "dây AB = 8", "góc A = 60°"
  if (/(?<![A-Za-z])[A-Z]'?[A-Z]'?\s*=\s*(?:\d+(?:[.,]\d+)?(?!\s*[A-Z])|√|\(?\s*a(?![\p{L}])|\d*\s*R(?![\p{L}]))|\(\s*[A-Z]'?\s*[;,]\s*\d|=\s*\d+(?:[.,]\d+)?\s*°/u.test(base)) scene.rigid = true;
  const numbers = given.filter((g) => g.v > 0);
  if (numbers.length > 1) scene.rigid = true;
  const later = (mixed ? splitParts(asGiven) : parts).slice(1).flatMap((pt) => givenLengths(normalizeProblem(pt.text)));
  const all = [...given, ...later.filter((g) => !given.some((q) => [q.a, q.b].sort().join() === [g.a, g.b].sort().join()))];
  const marks = lengthMarks(all, (n) => !!scene.pts[n]);
  if (marks.length) scene.lengths = marks;
  // bán kính cho bằng số: ghi trên hình; điểm cho khoảng cách tới tâm ("OM = 5 cm") đặt đúng khoảng cách đó
  const flat = (scene.circles ?? []).filter((c) => c.kind !== 'sphere' && !(scene.dim === 3 && c.own));
  const nameAt = (c: GeoCircle) => scene.order.find((n) => near(scene.pts[n], c.center));
  const radii = givenRadii(asGiven).flatMap((g) => {
    const o = g.o && flat.some((c) => nameAt(c) === g.o) ? g.o : flat.length === 1 ? nameAt(flat[0]) : undefined;
    return o ? [{...g, o}] : [];
  });
  if (radii.length) scene.radii = radii.map(({o, label, d}) => ({o, label, ...(d && {d})}));
  let put = false;
  for (const g of all.filter((x) => x.v > 0))
    for (const [o, x] of [[g.a, g.b], [g.b, g.a]]) {
      const c = flat.find((q) => nameAt(q) === o);
      const rad = radii.find((q) => q.o === o);
      if (!c || !rad || !scene.pts[x] || scene.defs?.[x] || scene.dim !== 2) continue;
      const to = sub(scene.pts[x], scene.pts[o]);
      const want = (g.v * c.r * (rad.d ? 2 : 1)) / rad.v;
      if (len(to) < 1e-9 || Math.abs(len(to) / want - 1) < 1e-6) continue;
      scene.pts = {...scene.pts, [x]: add(scene.pts[o], mul(to, want / len(to)))};
      put = true;
    }
  // "C trên AB sao cho AC = 4 cm": điểm chạy trên đoạn đặt đúng chỗ khi hình đã theo số đo
  let slid = false;
  const real = numbers.find((g) => scene.pts[g.a] && scene.pts[g.b] && Math.abs(len(sub(scene.pts[g.a], scene.pts[g.b])) / g.v - 1) < 1e-6);
  for (const g of real ? all.filter((x) => x.v > 0) : [])
    for (const [x, end] of [[g.a, g.b], [g.b, g.a]]) {
      const d = scene.defs?.[x];
      if (d?.k !== 'seg' || d.fix || (d.a !== end && d.b !== end) || !scene.pts[d.a] || !scene.pts[d.b]) continue;
      const t = g.v / len(sub(scene.pts[d.a], scene.pts[d.b]));
      if (t > 0 && t < 1 && Math.abs((d.a === end ? t : 1 - t) - d.t) > 1e-6) {
        scene.defs = {...scene.defs, [x]: {...d, t: d.a === end ? t : 1 - t}};
        slid = true;
      }
    }
  if (slid || put) return {scene: applyDefs(scene), notes: m.notes, ignored: m.ignored};
  return {scene, notes: m.notes, ignored: m.ignored};
}

/** đáy / đa giác gốc, đỉnh chóp và các đỉnh mặt trên, đọc từ tên hình đã dựng ("Hình chóp S.ABCD", "Lăng trụ ABC.A'B'C'") */
function ringOf(m: Model): {ring: string[]; apex: string | null; tops: string[]} {
  const nm = /((?:[A-Z]'?)+)(?:\.((?:[A-Z]'?)+))?(?=$| (?:vuông|cân|đều))/u.exec(m.title);
  const [l, r] = [pointsIn(nm?.[1] ?? ''), pointsIn(nm?.[2] ?? '')];
  if (m.dim === 2) return {ring: l.length === m.edges.length && l.every((n) => m.pts.has(n)) ? l : m.title.startsWith('Đoạn thẳng') ? l : [], apex: null, tops: []};
  if (m.circles.length && !m.faces.length) return {ring: [], apex: null, tops: []};
  if (r.length) return l.length === 1 ? {ring: r, apex: l[0], tops: []} : {ring: l, apex: null, tops: r};
  return {ring: l.slice(1), apex: l[0] ?? null, tops: []};
}
const givenOn = (m: Model, text: string) => {
  const {ring, apex, tops} = ringOf(m);
  if (/^(?:Hình (?:nón|trụ|cầu)|Nửa hình cầu)/u.test(m.title)) return [...roundLengths(text, m.title, m.order), ...givenLengths(text)];
  return givenLengths(text, m.title, ring, apex, tops);
};

/** Thêm một phần/yêu cầu mới vào cảnh đang có (phần cũ giữ nguyên). Trả cảnh mới. */
export function appendPart(sc: GeoScene, text: string, label?: string): GeoScene {
  const m = modelFromScene(sc);
  const n = sc.parts.length;
  m.cur = n;
  const before = m.order.length + m.aux.length + m.polys.length + m.merged.size + m.circles.length + m.sections.length;
  m.notes = [];
  m.ignored = [];
  // tên có chỉ số đã gặp ở đề: dùng lại đúng chữ thay
  const rev = Object.entries(sc.alias ?? {});
  const uni = text.replace(/([A-Z])(?:_\s*\{?\s*(\d)\s*\}?|(\d)(?!\d))/g, (_w, l: string, d1?: string, d2?: string) => `${l}${'₀₁₂₃₄₅₆₇₈₉'[+(d1 ?? d2 ?? 0)]}`);
  const text2 = rev.length ? rev.reduce((t, [a, shown]) => t.split(shown).join(a), uni) : text;
  addExtras(m, normalizeProblem(text2));
  const changed = m.order.length + m.aux.length + m.polys.length + m.merged.size + m.circles.length + m.sections.length > before;
  const next = toScene(m, [...sc.parts, {label: label ?? `+${n}`, text}]);
  if (!changed && m.ignored.length === 0) next.ignored = [...sc.ignored, `Chưa hiểu yêu cầu: ${text.trim().slice(0, 60)}`];
  else next.ignored = [...sc.ignored, ...m.ignored];
  next.notes = [...sc.notes, ...m.notes];
  const more = lengthMarks(givenLengths(normalizeProblem(text2)), (x) => !!next.pts[x]).filter((g) => !(sc.lengths ?? []).some((q) => [q.a, q.b].sort().join() === [g.a, g.b].sort().join()));
  if (sc.labelOff) next.labelOff = sc.labelOff;
  // thêm yêu cầu (bằng chữ, dụng cụ thiết diện…) không được làm mất cách xem hình: góc xoay / độ nghiêng khớp nét vẽ tay, tô màu mặt,
  // ẩn nét khuất, tên/điểm/phần đang ẩn, số đo đã ghim (trước đây hình nhảy về góc SGK, mất độ nghiêng sau mỗi lần thêm)
  for (const k of ['rot', 'roll', 'colors', 'tints', 'hideHidden', 'hiddenLabels', 'hiddenPts', 'hiddenParts', 'measures', 'rigid', 'slice', 'lengths', 'radii'] as const) {
    if (sc[k] !== undefined) (next as unknown as Record<string, unknown>)[k] = JSON.parse(JSON.stringify(sc[k]));
  }
  if (more.length) next.lengths = [...(next.lengths ?? []), ...more];
  return next;
}

export interface GeometryParse {
  figure: DrawnFigure | null;
  scene: GeoScene | null;
  /** đề có điều kiện/điểm phụ cụ thể hay chỉ là tên hình (để không giành mất câu "hình chóp S.ABCD" trần) */
  isProblem: boolean;
  notes: string[];
  ignored: string[];
}

export function parseGeometryProblem(raw: string): GeometryParse {
  const b = buildScene(raw);
  if (!b.scene) return {figure: null, scene: null, isProblem: false, notes: b.notes, ignored: b.ignored};
  const sc = b.scene;
  const text = normalizeProblem(raw);
  const extra = sc.order.length > Object.values(sc.ptPart).filter((p) => p === 0).length || sc.aux.length > 0 || (sc.sections?.length ?? 0) > 0 || Object.keys(sc.merged).length > 0 || sc.parts.length > 1;
  const detail = extra || text.trim().length > 40 || /đáy|vuông|cân|đều|bằng|=|cạnh/.test(text.replace(/hình vuông|hình chữ nhật/g, ''));
  return {figure: renderScene(sc), scene: sc, isProblem: detail, notes: sc.notes, ignored: sc.ignored};
}

/** Trong các nguồn đề (ô công thức, chữ AI đọc, LaTeX…), lấy nguồn dựng được hình có nhiều phần a), b)… nhất:
 * tên hình đoán từ nét (VD "Hình chóp S.ABCD") không được giành chỗ của đề đầy đủ vừa đọc từ chữ viết tay. Hòa thì giữ nguồn đứng trước. */
export function parseRichestGeometry(sources: string[]): {scene: GeoScene; src: string} | null {
  let best: {scene: GeoScene; src: string} | null = null;
  for (const src of sources) {
    if (!src || !src.trim()) continue;
    const r = parseGeometryProblem(src);
    if (r.scene && (!best || r.scene.parts.length > best.scene.parts.length)) best = {scene: r.scene, src};
  }
  return best;
}
