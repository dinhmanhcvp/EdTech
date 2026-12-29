/**
 * MỘT lệnh nói → đổi hình đang có (GeoScene). Điểm dựng ra đều có công thức (`defs`) nên đi theo khi kéo đỉnh.
 * Không chắc thì trả `miss`, không đoán.
 */
import {add, cross, dot, len, mul, norm, sub, type V3} from '../solids';
import {lineIntersect, sectionHits, type GeoCircle, type GeoDef, type GeoScene} from '../geometryProblem';
import {addLineThrough, addPerpBisector, addRequirement, addSegment, addTangent, addCircleOf, addRegularPolygon, applyDefs, fmtLen, fmtQuantity, moveFreePoint, nextName, removePoint, setPointT, solidStats} from '../geoTools';

/** việc của khung hình, không phải của cảnh: người gọi làm */
export type GeoAct =
  | {do: 'undo'}
  | {do: 'redo'}
  | {do: 'remove'}
  | {do: 'view'}
  | {do: 'net'; on: boolean}
  /** radian cộng thêm (set: góc tuyệt đối), chỉ hình 3D; yaw dương = mặt trước quay sang phải, pitch dương = nhìn từ trên */
  | {do: 'turn'; yaw: number; pitch: number; set?: boolean}
  /** đơn vị bảng (bảng rộng 1200), y hướng xuống */
  | {do: 'move'; dx: number; dy: number}
  | {do: 'zoom'; k: number};
export type GeoStep =
  | {scene: GeoScene; say: string}
  | {act: GeoAct; say: string}
  | {tell: string}
  | {miss: string};

// ------------------------------------------------------------------ tách lời nói liền thành từng lệnh
const BEFORE = '(?<![\\p{L}\\d])';
const AFTER = '(?![\\p{L}\\d])';
const word = (alts: string, flags = 'gu') => new RegExp(`${BEFORE}(?:${alts})${AFTER}`, flags);
/** chữ hoa đầu câu của từ thường ("Nối") không phải tên điểm */
const lowerWords = (t: string) => t.normalize('NFC').replace(/(^|\s)(\p{Lu})(?=\p{Ll})/gu, (_w, s: string, c: string) => s + c.toLowerCase());
const JOIN = word('rồi|sau đó|tiếp theo|tiếp đó|tiếp tục|xong rồi|xong', 'giu');
const VERB = '(?<!vừa |mới |phần |vẽ )thêm(?!\\s+(?:nữa|chút|tí|ít|một chút|một tí|một ít))|dời|di chuyển|lấy|gọi(?!\\s+(?:nó\\s+)?là)|(?<!phần )vẽ|dựng|kẻ|nối|xóa|xoá|ẩn|hiện|đổi tên|tính|đo|tô|hoàn tác|làm lại|khai triển|gập lại|bỏ bước|quay lại|về góc nhìn|cắt hình|xoay|quay|lật|phóng|thu nhỏ|dịch|chuyển|nâng|hạ|đưa|kéo(?! dài)|đẩy|nhìn';
const NOUN = 'mặt phẳng|mp|thiết diện|tiết diện|góc|khoảng cách|diện tích|thể tích|độ dài|giao tuyến';
const START = new RegExp(
  `${BEFORE}(?:(?:${VERB}|${NOUN})${AFTER}|(?<!(?<![A-Z'])[A-Z]'? |và |lượt )(?:điểm\\s+)?[A-Z]'?\\s+là${AFTER}|(?:qua|từ)\\s+[A-Z]'?\\s+(?=(?:kẻ|vẽ|dựng)${AFTER})|và\\s+(?=(?:đường\\s+)?(?:cao|trung tuyến|phân giác|trung trực)${AFTER}))`,
  'gu',
);
/** lệnh đang dở (chữ cuối còn chờ phần sau) thì không được cắt */
const DANGLING = new RegExp(
  `${BEFORE}(?:của|với|là|có|qua|trên|sao cho|cho|tại|và|cắt|(?<!hình |giác )vuông|góc|(?<!trung )điểm|cạnh|đoạn|thẳng|phẳng|mặt|mp|vẽ|kẻ|dựng|thêm|lấy|gọi|một|bởi|đường|(?<=đường )cao|đến|tới|từ|giữa|tích|giác|các|hai|ba|số|đo|tính|chứa|bằng|nét|tên|mình|thầy|cô|em|muốn|hãy|giúp|giờ)$`,
  'u',
);

export function splitOrders(text: string): string[] {
  const cut = lowerWords(text)
    .replace(/(?<!\d)[,;.!?](?=\s|$)/g, ' ‖ ')
    .replace(JOIN, ' ‖ ');
  const out: string[] = [];
  for (const block of cut.split('‖')) {
    const s = block.replace(/\s+/g, ' ').trim();
    if (!s) continue;
    // "trung điểm của SB, SD": mảnh chỉ có tên điểm là phần sau của lệnh trước
    if (out.length && /^(?:và )?[A-Z' ]+$/.test(s)) {
      out[out.length - 1] += ` ${s}`;
      continue;
    }
    const at = [0, ...[...s.matchAll(START)].map((m) => m.index!).filter((i) => i > 0), s.length];
    const pieces = at.slice(1).map((e, i) => s.slice(at[i], e).trim()).filter(Boolean);
    let cur = '';
    for (const p of pieces) {
      // "qua M" / "từ A" đứng riêng chỉ là phần mở đầu của lệnh sau
      const open =
        DANGLING.test(cur) ||
        (/(?:(?:thiết|tiết) diện|xuống|lên|song song|vuông góc|chéo)$/.test(cur) && /^(?:mặt phẳng|mp)/.test(p)) ||
        (/(?:bằng|=) \d+$/.test(cur) && /^(?:mặt phẳng|mp)/.test(p)) ||
        // "trên cạnh SA (| lấy M …)", "lấy M (| trên tia đối …)" là một việc
        (/^(?:trên|trong) /.test(cur) && !/(?<!\p{L})(?:lấy|gọi|kẻ|vẽ)(?!\p{L})/u.test(cur) && /^(?:lấy|gọi|vẽ|kẻ|điểm)/.test(p)) ||
        (/trung trực/.test(cur) && /^và (?:đường )?trung trực/.test(p)) ||
        // "… trên tia đối của tia MG | lấy điểm D": chưa nói lấy điểm nào
        (/trên tia đối(?: của)?(?: tia)? [A-Z' ]+$/.test(cur) && !/lấy .*trên tia đối/.test(cur) && /^lấy/.test(p)) ||
        (/chân (?:đường )?(?:cao|phân giác)(?: trong)?$/.test(cur) && /^(?:kẻ|hạ)/.test(p)) ||
        (/phân giác (?:trong|ngoài)(?: của)?$/.test(cur) && /^góc/.test(p)) ||
        // "cùng một nửa | mặt phẳng bờ AB"
        (/nửa$/.test(cur) && /^(?:mặt phẳng|mp)/.test(p)) ||
        // "nâng mặt phẳng cắt lên": động từ dời còn thiếu vật bị dời
        (/^(?:nâng|hạ|dịch|đưa|kéo|đẩy)(?: lên| xuống)?$/.test(cur) && /^(?:mặt phẳng|mp)/.test(p)) ||
        // "S dịch sang phải": tên điểm đứng trước động từ dời là cùng một lệnh
        (/^(?:(?:đỉnh|điểm) )?[A-Z]'?$/.test(cur) && /^(?:dịch|chuyển|nâng|hạ|đưa|kéo|đẩy|dời)/.test(p));
      if (cur && !open && !/^(?:qua|từ|trên|tại) (?:(?:trung điểm|trọng tâm|tâm)(?: của)?(?: cạnh| đoạn| tam giác)? )?(?:đáy|[A-Z' ]+)$/.test(cur)) {
        out.push(cur);
        cur = '';
      }
      cur = cur ? `${cur} ${p}` : p.replace(/^và /, '');
    }
    if (cur) out.push(cur);
  }
  return out;
}

// ------------------------------------------------------------------ hiểu một lệnh
class Miss extends Error {}
const miss = (s: string): never => {
  throw new Miss(s);
};
const UNSURE = 'Chưa hiểu';
const PT = /[A-Z](?:'|\d)?/g;
const names = (s: string): string[] => s.match(PT) ?? [];
const NOT_ORDER = /chứng minh|vì sao|tại sao|làm sao|là gì|thế nào|có phải|giải thích|so sánh|nối tiếp(?! tuyến)|xoay chiều|đứng lên|ngồi xuống|(?<!\p{L})(?:không\s*$|tăng|giảm|chạy|dừng|đặt lại|nếu)(?!\p{L})/u;

function clean(text: string): string {
  let s = lowerWords(text)
    .replace(/[’′]/g, "'")
    .replace(/([A-Z])\.(?=[A-Z])/g, '$1')
    .replace(/[()[\]]/g, ' ')
    .replace(/(?<!\d)[,.;!?]|[,.;!?](?!\d)/g, ' ')
    .replace(/=/g, ' = ');
  const rep = (alts: string, to: string) => (s = s.replace(word(alts), to));
  // tên điểm đặt sau: "trung điểm SB gọi là M" → "M là trung điểm SB"
  s = s.replace(/^(.*?) (?:đặt tên|gọi|kí hiệu|ký hiệu)(?: nó| điểm đó)? là ([A-Z]'?)$/, '$2 là $1');
  // "phần ba", "ba lần" hay bị viết thành tên đoạn BA
  s = s.replace(/(?<=phần )BA(?![A-Z'])|(?<![A-Z'])BA(?= (?:lần|phần|độ))/g, 'ba');
  const DIGIT: Record<string, number> = {một: 1, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9, mười: 10};
  const D = Object.keys(DIGIT).join('|');
  s = s.replace(word(`(${D}) mươi`), (_w, a: string) => `${DIGIT[a] * 10}`);
  if (/tỉ số|tỷ số| chia /.test(s)) s = s.replace(word(D), (w) => `${DIGIT[w]}`);
  s = s.replace(word(`(${D}) phần (${D}|tư)`), (_w, a: string, b: string) => `${DIGIT[a]}/${b === 'tư' ? 4 : DIGIT[b]}`);
  s = s.replace(new RegExp(`(?<=(?:bằng|=) )(${D})(?= (?:[A-Z]|độ|$))|(?<=(?:bằng|=) )(${D})$`, 'gu'), (w) => `${DIGIT[w]}`);
  s = s.replace(/(?<=(?:bằng|=) )nửa(?!\p{L})/gu, '1/2');
  rep('tô đậm', 'tô màu');
  s = s.replace(/tô màu (?=(?:tam|tứ) giác)/g, 'tô ');
  rep('mặt chéo', 'mp');
  rep('chung điểm', 'trung điểm');
  rep('tiết diện|thiết diệm', 'thiết diện');
  rep('mặt phẳng|mặt bên', 'mp');
  rep('giao điểm', 'giao');
  rep('một phần hai|một nửa', '1/2');
  rep('một phần ba', '1/3');
  rep('hai phần ba', '2/3');
  rep('một phần tư', '1/4');
  rep('ba phần tư', '3/4');
  rep('gấp đôi|hai lần(?! lượt)', '2');
  rep('gấp ba|ba lần(?! lượt)', '3');
  rep('bốn lần(?! lượt)', '4');
  s = s.replace(/(\d) lần(?! lượt|\p{L})/gu, '$1');
  rep('bằng(?! bao nhiêu)', '=');
  rep('hãy|giúp|cho (?:thầy|cô|mình|em)|(?:thầy|cô|em|mình) muốn|bây giờ|giờ|rồi|sau đó|tiếp theo|nhé|nha|ạ|luôn|vào', ' ');
  rep('vẽ|dựng|kẻ|thêm|lấy|gọi|của|cạnh|đoạn thẳng|đoạn', ' ');
  s = s.replace(/(?<!trung )(?<![\p{L}])điểm(?![\p{L}])/gu, ' ');
  return s.replace(/\s+/g, ' ').trim().replace(/ đi$/, '').replace(/^cho (?!biết|hiện)/, '');
}

/** mọi chữ một lệnh hình có thể dùng: lời có chữ lạ là đang nói chuyện khác (đề vật lí, nói với lớp) */
const VOCAB = new Set(
  ('là và với qua trên dưới thuộc nằm tại ở từ đến tới xuống lên sang cắt sao cho bằng = bao nhiêu dài độ ° lần rưỡi gấp một hai ba bốn các cả hết toàn bộ mỗi lượt lần ' +
    'trung trực tuyến điểm giao đối xứng tâm trọng hình chiếu vuông góc chân đường cao thấp hơn chéo kính dây cung tròn ngoại nội tiếp tam tứ giác diện tích thể mp mặt phẳng thiết cầu ' +
    'bởi song đáy bên phân đoạn thẳng kéo nối đổi tên thành xóa xoá bỏ ẩn hiện nét khuất đứt tô màu tắt tính đo số xem biết khoảng cách chu vi xung quanh phần khối chóp lăng trụ hộp lập phương ' +
    'đều cân chữ nhật thoi bình hành thang giữa khác mới cái này đó vừa rồi xong bước thao tác trước sau hoàn tác làm lại quay khôi phục lùi khai triển trải gập gấp nhìn hướng ban đầu mặc định lúc cũ về vị trí như trở ' +
    'phóng to thu nhỏ lớn bé dịch chuyển dời di đưa đẩy nâng hạ trái phải chính gần sát phía ra đi thêm nữa tiếp nó chiều mở rộng hẹp chút tí ít nhẹ nhiều mạnh hẳn ngược kim đồng hồ xoay lật nghiêng ngửa úp ' +
    'đứng ngay chia tỉ tỷ số theo đặt kí ký hiệu sửa chỉnh phần thêm điểm ' +
    'đỏ xanh lá cây dương lam nước biển da trời vàng cam tím hồng nâu đen lại sang ' +
    'ngang bán tia chứa luôn đỉnh cạnh trung trực đường điểm hình kẻ vẽ dựng gọi lấy kéo đánh dấu trùng không gian có được').split(' '),
);
const known = (t: string) => VOCAB.has(t) || /^\d*(?:[A-Z]'?\d?)+$/.test(t) || /^\d+(?:[.,/:]\d+)?(?:°|độ)?$/.test(t);
/** chữ không thuộc lời hình học */
export const strange = (t: string) => lowerWords(t).split(/\s+/).filter((w) => w && !known(w) && !/^(?:đổi|cân|đều|cơ|đi|mà|không|phải|chứ|vẽ|nối|tại|\d+(?:[.,]\d+)?)$/u.test(w));
const COMMAND = /(?<!\p{L})(?:vẽ|dựng|kẻ|nối|thêm|lấy|gọi|tô|xóa|xoá|bỏ|ẩn|hiện|tính|đo|xoay|quay|lật|phóng|thu|dịch|đưa|kéo|đẩy|nâng|hạ|chuyển|khai triển|gập|nhìn từ|thiết diện|tiết diện)(?!\p{L})/iu;

interface Ctx {
  sc: GeoScene;
  s: string;
}

const clone = (sc: GeoScene): GeoScene => JSON.parse(JSON.stringify(sc));
/** tên đang dùng cho điểm `n` (điểm trùng chỗ được gộp nhãn vào điểm có trước) */
const real = (sc: GeoScene, n: string): string | null => (sc.pts[n] ? n : Object.keys(sc.merged).find((k) => sc.merged[k].includes(n)) ?? null);
const need = (sc: GeoScene, ns: string[]) => ns.map((n) => real(sc, n) ?? miss(`Trên hình chưa có điểm ${n}`));
const unused = (sc: GeoScene, n: string) => (real(sc, n) ? miss(`Trên hình đã có điểm ${n}`) : n);
const P = (sc: GeoScene, n: string) => sc.pts[n] as V3;
const same = (a: V3, b: V3) => len(sub(a, b)) < 1e-6;
const collinear = (a: V3, b: V3, c: V3) => len(cross(sub(b, a), sub(c, a))) <= 1e-6 * len(sub(b, a)) * len(sub(c, a));
const normalOf = (sc: GeoScene, ns: string[]) => norm(cross(sub(P(sc, ns[1]), P(sc, ns[0])), sub(P(sc, ns[2]), P(sc, ns[0]))));
const offPlane = (sc: GeoScene, plane: string[], n: string) => Math.abs(dot(normalOf(sc, plane), sub(P(sc, n), P(sc, plane[0])))) > 1e-6;
const calc = (sc: GeoScene, name: string, def: GeoDef): V3 | null => {
  const p = applyDefs({...sc, circles: [], defs: {[name]: def}}).pts[name] as V3 | undefined;
  return p && p.every(Number.isFinite) ? p : null;
};

/** Điểm mới có công thức. Trùng chỗ điểm đã có thì chỉ gộp nhãn. */
function define(sc: GeoScene, name: string, def: GeoDef | null, at?: V3): {name: string; merged?: string} {
  const p = (def ? calc(sc, name, def) : at) ?? miss('Không dựng được điểm này trên hình (các đường song song hoặc suy biến)');
  const twin = sc.order.find((n) => !n.startsWith('#') && same(P(sc, n), p));
  if (twin) {
    sc.merged = {...sc.merged, [twin]: [...(sc.merged[twin] ?? []), name]};
    sc.mergedPart = {...sc.mergedPart, [name]: 0};
    return {name: twin, merged: `${name} trùng ${twin}`};
  }
  sc.pts[name] = p;
  if (def) sc.defs = {...(sc.defs ?? {}), [name]: def};
  sc.order.push(name);
  sc.marks.push(name);
  sc.ptPart[name] = 0;
  return {name};
}

/** điểm phụ không tên; `shown` = false thì chỉ để tính (không vẽ) */
function helper(sc: GeoScene, def: GeoDef, shown = true): string {
  let i = 1;
  while (sc.pts[`#v${i}`]) i++;
  const nm = `#v${i}`;
  sc.pts[nm] = calc(sc, nm, def) ?? miss('Không dựng được (suy biến)');
  sc.defs = {...(sc.defs ?? {}), [nm]: def};
  sc.ptPart[nm] = 0;
  if (shown) sc.order.push(nm);
  return nm;
}
/** M + f·vectơ AB */
const shift = (sc: GeoScene, m: string, a: string, b: string, f: number, shown = true): string =>
  helper(sc, {k: 'trans', p: m, a, b: f === 1 ? b : helper(sc, {k: 'seg', a, b, t: f, fix: true}, false)}, shown);

const seg = (sc: GeoScene, a: string, b: string): GeoScene => addSegment(sc, a, b, 0);
const connected = (sc: GeoScene, a: string, b: string) => seg(sc, a, b) === sc;

/** đỉnh của đáy (khối) hoặc của đa giác gốc (hình phẳng) */
function base(sc: GeoScene): string[] {
  if (sc.dim === 3) return sc.faces[0] ?? miss('Hình này không có mặt đáy đa giác');
  const on = new Set(sc.edges.flat());
  const ns = sc.order.filter((n) => on.has(n));
  return ns.length >= 3 ? ns : miss('Hình chưa có đa giác gốc');
}

/** tên điểm của một đối tượng trong lời: "đáy" hoặc các chữ cái */
const obj = (sc: GeoScene, s: string): string[] => (/đáy/.test(s) && !names(s).length ? base(sc) : need(sc, names(s)));

/** đa giác là mặt cắt của `plane` với khối */
const polygon = (sc: GeoScene, plane: string[]): V3[] | null => sectionHits(sc.edges, (n) => sc.pts[n] as V3 | undefined, plane);
const areaOf = (q: V3[]) => len(q.slice(1, -1).reduce((acc, p, i) => add(acc, cross(sub(p, q[0]), sub(q[i + 2], q[0]))), [0, 0, 0] as V3)) / 2;

/** đề có cho số đo (hoặc cạnh a) không: không có thì mọi số đo chỉ là của hình vẽ */
const GIVEN = 'số đo';
const hasLengths = (sc: GeoScene) => !!sc.rigid || /\d|(?<!\p{L})a(?!\p{L})/u.test(sc.parts[0]?.text ?? '') || sc.parts.some((p) => p.label === GIVEN);
const exact = (sc: GeoScene) => hasLengths(sc) || /lập phương/i.test(sc.title);

/** tên hình của đa giác; tính chất số đo (đều, vuông, cân…) chỉ nói khi số đo của hình là thật */
function shapeName(sc: GeoScene, q: V3[]): string {
  const n = q.length;
  const e = q.map((p, i) => sub(q[(i + 1) % n], p));
  const L = e.map(len);
  const eq = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b), 1e-6);
  const par = (u: V3, v: V3) => len(cross(u, v)) < 1e-6 * len(u) * len(v);
  const perp = (u: V3, v: V3) => Math.abs(dot(u, v)) < 1e-6 * len(u) * len(v);
  const metric = exact(sc);
  const regular = metric && L.every((x) => eq(x, L[0])) && e.every((v, i) => eq(dot(v, e[(i + 1) % n]), dot(e[0], e[1])));
  if (n === 3) {
    if (regular) return 'tam giác đều';
    if (metric && e.some((v, i) => perp(v, e[(i + 1) % 3]))) return 'tam giác vuông';
    if (metric && L.some((x, i) => eq(x, L[(i + 1) % 3]))) return 'tam giác cân';
    return 'tam giác';
  }
  if (n === 4) {
    const [p0, p1] = [par(e[0], e[2]), par(e[1], e[3])];
    if (p0 && p1) {
      const right = metric && perp(e[0], e[1]);
      const rhom = metric && eq(L[0], L[1]);
      return right && rhom ? 'hình vuông' : right ? 'hình chữ nhật' : rhom ? 'hình thoi' : 'hình bình hành';
    }
    if (p0 || p1) return metric && eq(L[p0 ? 1 : 0], L[p0 ? 3 : 2]) ? 'hình thang cân' : 'hình thang';
    return 'tứ giác';
  }
  const many = n === 5 ? 'ngũ giác' : n === 6 ? 'lục giác' : `đa giác ${n} cạnh`;
  return regular ? `${many} đều` : many;
}

/** điểm dựng thêm (không phải đỉnh, không phải điểm phụ), theo thứ tự thêm */
const addedPoints = (sc: GeoScene) => sc.order.filter((n) => !n.startsWith('#') && !sc.edges.some((e) => e.includes(n)));

/** "vẽ thiết diện" không nêu điểm: ba điểm vừa thêm; chỉ có hai thì thêm một đỉnh (thử từ đỉnh đáy đầu tiên) */
function recentPlane(sc: GeoScene): string[] {
  const got = addedPoints(sc).slice(-3);
  if (got.length === 3 && !collinear(P(sc, got[0]), P(sc, got[1]), P(sc, got[2]))) return got;
  const two = got.slice(-2);
  if (two.length === 2) {
    for (const v of [...base(sc), ...sc.order.filter((n) => !n.startsWith('#'))]) {
      if (collinear(P(sc, two[0]), P(sc, two[1]), P(sc, v))) continue;
      const q = polygon(sc, [...two, v]);
      // mặt trùng một mặt của khối thì không phải thiết diện đáng vẽ
      if (q && areaOf(q) > 1e-6 && !sc.faces.some((f) => [...two, v].every((n) => !offPlane(sc, f, n)))) return [...two, v];
    }
  }
  return miss('Cần ba điểm không thẳng hàng để xác định mặt phẳng');
}

/** thêm mặt phẳng qua 3 điểm vào `sections` và báo hình của thiết diện */
function section(sc: GeoScene, plane: string[], label: string): GeoStep {
  if (sc.dim !== 3) miss('Hình phẳng không có thiết diện');
  if (!sc.faces.length) miss('Chưa cắt được khối tròn xoay bằng lời');
  const q = polygon(sc, plane);
  if (!q || areaOf(q) < 1e-6) miss(`Mặt phẳng ${label} không cắt khối thành đa giác`);
  const dup = (sc.sections ?? []).some((x) => {
    const r = polygon(sc, x.plane);
    return !!r && r.length === q!.length && r.every((p) => q!.some((o) => same(o, p)));
  });
  if (dup) miss('Trên hình đã có mặt cắt này');
  sc.sections = [...(sc.sections ?? []), {plane, part: 0}];
  return {scene: sc, say: `Thiết diện ${label.startsWith('qua ') ? '' : 'qua '}${label} là ${shapeName(sc, q!)}`};
}

function perpPlane(sc: GeoScene, M: string, [a, b]: string[], label: string): GeoStep {
  const q = sc.order.find((n) => !n.startsWith('#') && !collinear(P(sc, a), P(sc, b), P(sc, n))) ?? miss('Hình suy biến');
  const h0 = helper(sc, {k: 'aff', o: a, a: b, b: q, s: 0, t: 0, h: 0.25}, false);
  const h1 = helper(sc, {k: 'trans', p: M, a, b: h0});
  const f = helper(sc, {k: 'foot', p: q, a, b}, false);
  return section(sc, [M, h1, shift(sc, M, f, q, 0.25)], label);
}

function planeOrder({sc: src, s}: Ctx): GeoStep {
  const sc = clone(src);
  if (/trung trực/.test(s)) {
    const [a, b] = need(sc, names(s.slice(s.indexOf('trung trực'))));
    if (!b) miss('Cần nói trung trực của đoạn nào');
    return perpPlane(sc, helper(sc, {k: 'seg', a, b, t: 0.5, fix: true}), [a, b], `trung trực của ${a}${b}`);
  }
  // "mp song song với đáy đi qua M" → đưa phần "qua M" lên trước
  s = s.replace(/^(.*?)(song song(?: với)?|vuông góc(?: với)?) (.+?) ((?:đi )?qua .+)$/, '$1$4 $2 $3');
  const rel = /(song song|vuông góc)(?: với)?/.exec(s);
  if (rel) {
    const head = s.slice(0, rel.index);
    const tail = s.slice(rel.index + rel[0].length);
    let through = need(sc, names(/(?:qua|chứa)(.*)$/.exec(head)?.[1] ?? head));
    const isBase = !names(tail).length;
    const tn = isBase ? base(sc) : need(sc, names(tail));
    let via = '';
    if (!through.length) through = addedPoints(sc).slice(-1);
    if (!through.length && rel[1] === 'song song' && tn.length >= 3) {
      // chưa có điểm nào: trung điểm một cạnh cắt mặt đã nói (ưu tiên cạnh đáy)
      const on = (v: string) => !offPlane(sc, tn, v);
      const q = base(sc);
      const e = [...sc.edges].sort((x, y) => Number(y.every((v) => q.includes(v))) - Number(x.every((v) => q.includes(v)))).find(([a, b]) => on(a) !== on(b));
      if (e) {
        const r = define(sc, nextName(sc), {k: 'seg', a: e[0], b: e[1], t: 0.5, fix: true});
        through = [r.name];
        via = ` (${r.name} là trung điểm ${e[0]}${e[1]})`;
      }
    }
    if (!through.length) miss('Cần nói mặt phẳng đi qua điểm nào');
    const two = / và /.test(tail) ? tail.split(' và ').map((x) => names(x)) : null;
    const target = `${rel[1]} với ${isBase ? 'đáy' : two ? two.map((x) => x.join('')).join(' và ') : tn.join('')}`;
    // một điểm và một đường: chứa thêm điểm vừa dựng gần nhất (nếu có)
    if (rel[1] === 'song song' && !two && tn.length === 2 && through.length === 1) {
      const dir = sub(P(sc, tn[1]), P(sc, tn[0]));
      const extra = addedPoints(sc).reverse().find((x) => x !== through[0] && len(cross(dir, sub(P(sc, x), P(sc, through[0])))) > 1e-6);
      if (extra) through = [through[0], extra];
    }
    const label = `qua ${through.join('')} ${target}`;
    const [M, N] = through;
    if (rel[1] === 'vuông góc') {
      if (tn.length === 2 && through.length === 1) return perpPlane(sc, M, tn, label);
      if (tn.length >= 3 && N) {
        const [a, b, c] = tn;
        const h = helper(sc, {k: 'aff', o: a, a: b, b: c, s: 0, t: 0, h: 0.25}, false);
        const up = helper(sc, {k: 'trans', p: M, a, b: h});
        if (collinear(P(sc, M), P(sc, N), P(sc, up))) miss(`${M}${N} đã vuông góc với mặt đó nên có vô số mặt phẳng`);
        return section(sc, [M, N, up], label);
      }
      return miss('Mặt phẳng vuông góc: cần một đường thẳng, hoặc một đường và một mặt');
    }
    const lines: string[][] = [];
    if (two) {
      if (two.length !== 2 || two.some((x) => x.length !== 2)) miss('Cần nói hai đường thẳng, mỗi đường hai điểm');
      lines.push(...two.map((x) => need(sc, x)));
    } else if (tn.length >= 3) lines.push([tn[0], tn[1]], [tn[0], tn[2]]);
    else if (tn.length === 2) lines.push(tn);
    else miss('Cần nói song song với đường hoặc mặt nào');
    let plane: string[];
    if (lines.length === 2) {
      if (len(cross(sub(P(sc, lines[0][1]), P(sc, lines[0][0])), sub(P(sc, lines[1][1]), P(sc, lines[1][0])))) < 1e-6) miss('Hai đường đã nói song song nhau, chưa xác định được mặt phẳng');
      plane = [M, shift(sc, M, lines[0][0], lines[0][1], 0.25), shift(sc, M, lines[1][0], lines[1][1], 0.25)];
      if (through.some((x) => offPlane(sc, plane, x))) miss(`Mặt phẳng đó không đi qua được cả ${through.join(', ')}`);
    } else {
      if (!N) miss('Qua một điểm và song song một đường thì chưa xác định mặt phẳng: nói thêm đường thứ hai');
      plane = [M, N, shift(sc, M, lines[0][0], lines[0][1], 0.25)];
      if (collinear(P(sc, plane[0]), P(sc, plane[1]), P(sc, plane[2]))) miss(`${M}${N} song song với đường đã nói, chưa xác định được mặt phẳng`);
    }
    const out = section(sc, plane, label);
    return 'say' in out ? {...out, say: out.say + via} : out;
  }
  const at = Math.max(...['mp', 'mặt ', 'qua', 'diện'].map((w) => s.lastIndexOf(w)));
  const part = at >= 0 ? s.slice(at) : s;
  const said = names(part).length || /đáy/.test(part) ? part : s;
  const u = names(said).length || /đáy/.test(said) ? [...new Set(obj(sc, said))] : recentPlane(sc);
  if (u.length < 3) miss('Cần ba điểm không thẳng hàng để xác định mặt phẳng');
  const third = u.slice(2).find((c) => !collinear(P(sc, u[0]), P(sc, u[1]), P(sc, c))) ?? miss(`${u.join(', ')} thẳng hàng`);
  const plane = [u[0], u[1], third];
  if (u.some((x) => offPlane(sc, plane, x))) miss(`${u.join(', ')} không cùng nằm trên một mặt phẳng`);
  return section(sc, plane, `(${u.join('')})`);
}

// ------------------------------------------------------------------ đo
const num = (x: number) => `${+x.toFixed(2)}`.replace('.', ',');
const deg = (cos: number) => `${+((Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI).toFixed(1)}°`.replace('.', ',');
const comma = (t: string) => t.replace(/(\d)\.(\d)/g, '$1,$2');

function measure({sc, s}: Ctx): GeoStep | null {
  // câu cho giả thiết ("góc A bằng 60 độ"), hỏi về khối khác, hay không nêu đối tượng nào: không phải việc đo trên hình này
  if (/= |\d ?(?:độ|°)|(?<!lăng )trụ|nón|cầu/.test(s)) return null;
  if (!names(s).length && !/thiết diện|đáy|chóp|lập phương|hộp|lăng trụ|tứ diện|khối|toàn phần|xung quanh|^(?:tính |đo |cho biết )?thể tích$/.test(s)) return null;
  const lengths = hasLengths(sc);
  const drawn = exact(sc) ? '' : ' (theo hình vẽ)';
  const length = (label: string, d: number): GeoStep => {
    if (lengths) {
      // số đo do lời "cho AB bằng 3" thì không kèm đơn vị a
      if (sc.parts.some((p) => p.label === GIVEN)) return {tell: `${label} = ${num(d)}`};
      const t = fmtLen(d);
      return {tell: `${label} = ${comma(t)}${t.includes('√') ? ` (≈ ${num(d)}a)` : ''}`};
    }
    const [a, b] = sc.edges[0] ?? miss('Đề chưa cho số đo');
    return {tell: `${label} ≈ ${num(d / len(sub(P(sc, a), P(sc, b))))}·${a}${b} (theo hình vẽ, đề chưa cho số đo)`};
  };
  const sides = s.split(/ và | đến | tới | với | xuống /).map((x) => x.replace(/^.*(?:giữa|từ)/, ''));
  const label = (t: string, ns: string[]) => (/đáy/.test(t) && !names(t).length ? 'đáy' : ns.join(''));
  if (/thể tích|xung quanh|toàn phần/.test(s)) {
    if (sc.dim !== 3) miss('Hình phẳng không có thể tích');
    if (!lengths) miss('Đề chưa cho số đo nên chưa tính được');
    return {tell: comma(solidStats(sc))};
  }
  if (/diện tích|chu vi/.test(s)) {
    let q: V3[];
    let name: string;
    if (/thiết diện/.test(s)) {
      const x = sc.sections?.[sc.sections.length - 1] ?? miss('Trên hình chưa có thiết diện');
      q = polygon(sc, x.plane) ?? miss('Thiết diện không còn cắt khối');
      name = 'thiết diện';
    } else {
      const ns = obj(sc, s);
      if (ns.length < 3) miss('Cần nói đa giác nào (ít nhất ba đỉnh)');
      q = ns.map((n) => P(sc, n));
      name = ns.join('');
    }
    if (!lengths) miss('Đề chưa cho số đo nên chưa tính được');
    if (/chu vi/.test(s)) return length(`Chu vi ${name}`, q.reduce((t, p, i) => t + len(sub(p, q[(i + 1) % q.length])), 0));
    return {tell: comma(`S(${name}) = ${fmtQuantity(areaOf(q), 'a²')}`)};
  }
  if (/góc/.test(s)) {
    if (sides.length === 2) {
      const [x, y] = sides.map((t) => obj(sc, t));
      const dir = (ns: string[]) => (ns.length === 2 ? norm(sub(P(sc, ns[1]), P(sc, ns[0]))) : ns.length >= 3 ? normalOf(sc, ns) : miss('Cần nói đường hoặc mặt'));
      const c = Math.min(1, Math.abs(dot(dir(x), dir(y))));
      // đường–mặt: góc phụ của góc với pháp tuyến
      const mixed = (x.length === 2) !== (y.length === 2);
      return {tell: `Góc giữa ${label(sides[0], x)} và ${label(sides[1], y)} = ${deg(mixed ? Math.sqrt(1 - c * c) : c)}${drawn}`};
    }
    let ns = need(sc, names(s));
    let name = ns.join('');
    if (ns.length === 1) {
      const t = sc.dim === 2 ? base(sc) : [];
      const i = t.indexOf(ns[0]);
      if (i < 0) miss('Cần nói rõ góc bằng ba điểm');
      ns = [t[(i + t.length - 1) % t.length], ns[0], t[(i + 1) % t.length]];
    }
    if (ns.length !== 3) miss('Cần nói rõ góc bằng ba điểm');
    const [a, v, c] = ns.map((n) => P(sc, n));
    return {tell: `∠${name} = ${deg(dot(norm(sub(a, v)), norm(sub(c, v))))}${drawn}`};
  }
  if (/khoảng cách/.test(s)) {
    if (sides.length !== 2) miss('Cần nói khoảng cách giữa hai đối tượng nào');
    let [x, y] = sides.map((t) => obj(sc, t));
    const name = `d(${label(sides[0], x)}, ${label(sides[1], y)})`;
    if (x.length > y.length) [x, y] = [y, x];
    const p = P(sc, x[0]);
    if (x.length === 1 && y.length === 1) return length(name, len(sub(p, P(sc, y[0]))));
    if (x.length === 1 && y.length === 2) return length(name, len(cross(sub(p, P(sc, y[0])), norm(sub(P(sc, y[1]), P(sc, y[0]))))));
    if (x.length === 1) return length(name, Math.abs(dot(normalOf(sc, y), sub(p, P(sc, y[0])))));
    if (x.length === 2 && y.length === 2) {
      const [u, w] = [sub(P(sc, x[1]), p), sub(P(sc, y[1]), P(sc, y[0]))];
      const n = cross(u, w);
      const r = sub(P(sc, y[0]), p);
      return length(name, len(n) < 1e-9 ? len(cross(r, norm(u))) : Math.abs(dot(norm(n), r)));
    }
    return miss('Chưa tính được khoảng cách đó');
  }
  const ns = need(sc, names(s));
  if (ns.length !== 2) miss('Cần nói đoạn thẳng bằng hai điểm');
  return length(ns.join(''), len(sub(P(sc, ns[0]), P(sc, ns[1]))));
}

// ------------------------------------------------------------------ xóa, ẩn/hiện, đổi tên
function dropSections(sc: GeoScene, ns: string[]) {
  const all = sc.sections ?? [];
  const hit = all.filter((x) => ns.every((n) => !offPlane(sc, x.plane, n)));
  if (!hit.length && (ns.length || !sc.polys.length)) miss('Trên hình chưa có thiết diện đó');
  sc.sections = all.filter((x) => !hit.includes(x));
  if (!ns.length) sc.polys = [];
  for (const n of hit.flatMap((x) => x.plane).filter((n) => n.startsWith('#'))) {
    if (sc.sections.some((x) => x.plane.includes(n))) continue;
    delete sc.pts[n];
    delete sc.ptPart[n];
    delete sc.defs?.[n];
    sc.order = sc.order.filter((x) => x !== n);
  }
}

function rename(sc: GeoScene, a: string, b: string): GeoScene {
  const walk = (v: unknown): unknown =>
    v === a ? b : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k === a ? b : k, walk(x)])) : v;
  const {parts, title, ...rest} = sc;
  return {...(walk(rest) as GeoScene), parts, title};
}

function edit({sc: src, s}: Ctx): GeoStep {
  const sc = clone(src);
  if (/^đổi/.test(s)) {
    const [a, b] = names(s);
    if (!a || !b) miss('Cần nói đổi tên điểm nào thành gì');
    const [r] = need(sc, [a]);
    if (sc.merged[r]?.includes(b)) sc.merged = {...sc.merged, [r]: sc.merged[r].filter((x) => x !== b)};
    return {scene: rename(sc, r, unused(sc, b)), say: `Đổi tên ${a} thành ${b}`};
  }
  const del = /^(?:xóa|xoá|bỏ)/.test(s);
  const show = /^(?:hiện|cho hiện)/.test(s);
  if (/thiết diện|(?<!\p{L})mp(?!\p{L})|mặt cắt/u.test(s)) {
    if (show) miss('Mặt cắt đã xóa thì nói "hoàn tác"');
    dropSections(sc, need(sc, names(s)));
    return {scene: sc, say: 'Đã bỏ mặt cắt'};
  }
  if (/đường tròn/.test(s)) {
    const left = (sc.circles ?? []).filter((c) => c.own);
    if (!del || left.length === (sc.circles?.length ?? 0)) miss('Không có đường tròn vẽ thêm để xóa');
    sc.circles = left;
    return {scene: sc, say: 'Đã xóa đường tròn'};
  }
  const said = names(s);
  const ns = need(sc, said);
  if (del && /(?:tam|tứ) giác/.test(s)) {
    const left = sc.polys.filter((p) => !samePoly(p.names, ns));
    if (left.length === sc.polys.length) miss('Trên hình chưa tô mặt đó');
    return {scene: {...sc, polys: left}, say: `Đã bỏ mặt ${ns.join('')}`};
  }
  if (!ns.length) miss('Cần nói tên điểm hoặc đoạn');
  if (ns.length === 2 && !/(?<!\p{L})(?:hai|các|và)(?!\p{L})/u.test(s)) {
    const [a, b] = ns;
    const is = ([x, y]: readonly unknown[]) => (x === a && y === b) || (x === b && y === a);
    if (sc.edges.some(is)) miss(`${a}${b} là cạnh của hình, không xóa được`);
    if (!sc.aux.some(is)) miss(`Trên hình chưa có đoạn ${a}${b}`);
    if (!del) miss('Chưa ẩn/hiện được riêng một đoạn: nói "xóa đoạn"');
    sc.aux = sc.aux.filter((x) => !is(x));
    return {scene: sc, say: `Đã xóa đoạn ${a}${b}`};
  }
  let out = sc;
  for (const n of ns) {
    if (del) {
      const next = removePoint(out, n);
      if (next === out) miss(`${n} là đỉnh của hình, không xóa được`);
      out = next;
      continue;
    }
    const key = out.edges.some((e) => e.includes(n)) || /tên/.test(s) ? 'hiddenLabels' : 'hiddenPts';
    const cur = out[key] ?? [];
    if (show) out = {...out, hiddenPts: out.hiddenPts?.filter((x) => x !== n), hiddenLabels: out.hiddenLabels?.filter((x) => x !== n)};
    else if (cur.includes(n)) miss(`${n} đang ẩn rồi`);
    else out = {...out, [key]: [...cur, n]};
  }
  return {scene: out, say: `Đã ${del ? 'xóa' : show ? 'hiện' : 'ẩn'} ${said.join(', ')}`};
}

// ------------------------------------------------------------------ lời chung chung: xoay, phóng, dời, nâng, hạ
/** mức độ: "một chút" ≈ 1/3, "nhiều" gấp đôi */
const amount = (s: string) => (/một chút|chút|nhẹ|một tí|(?<!\p{L})ít(?!\p{L})/u.test(s) ? 1 / 3 : /nhiều|mạnh|hẳn/.test(s) ? 2 : 1);
const has = (s: string, alts: string) => word(alts, 'u').test(s);

/** xoay hình phẳng = quay tọa độ quanh tâm (mọi tính chất giữ nguyên) */
function spin(sc: GeoScene, ang: number, o: V3): GeoScene {
  const [c, s] = [Math.cos(ang), Math.sin(ang)];
  const vec = (x: number, y: number): [number, number] => [x * c - y * s, x * s + y * c];
  const at = (p: V3): V3 => {
    const [x, y] = vec(p[0] - o[0], p[1] - o[1]);
    return [o[0] + x, o[1] + y, p[2]];
  };
  const out = clone(sc);
  for (const n of Object.keys(out.pts)) out.pts[n] = at(out.pts[n] as V3);
  for (const k of out.circles ?? []) {
    k.center = at(k.center);
    if (k.arc) k.arc.from = [...vec(k.arc.from[0], k.arc.from[1]), 0];
  }
  for (const d of Object.values(out.defs ?? {})) {
    if (d.k === 'onc') d.ang += ang;
    if (d.k === 'vec') [d.dx, d.dy] = vec(d.dx, d.dy);
  }
  return out;
}

/** lật gương hình phẳng qua trục đứng / ngang đi qua tâm */
function mirror(sc: GeoScene, flat: boolean): GeoScene {
  if (sc.circles?.some((c) => c.arc)) miss('Chưa lật được hình có cung tròn');
  const on = Object.values(sc.pts) as V3[];
  const o = mul(on.reduce((a, p) => add(a, p), [0, 0, 0] as V3), 1 / on.length);
  const at = (p: V3): V3 => (flat ? [p[0], 2 * o[1] - p[1], p[2]] : [2 * o[0] - p[0], p[1], p[2]]);
  const out = clone(sc);
  for (const n of Object.keys(out.pts)) out.pts[n] = at(out.pts[n] as V3);
  for (const c of out.circles ?? []) c.center = at(c.center);
  // công thức có chiều quay thì đổi chiều theo
  for (const d of Object.values(out.defs ?? {})) {
    if (d.k === 'off' && d.r === 'perp') d.s = -d.s;
    else if (d.k === 'rot' || d.k === 'lcint') d.deg = -d.deg;
    else if (d.k === 'onc') d.ang = flat ? -d.ang : Math.PI - d.ang;
    else if (d.k === 'vec') [d.dx, d.dy] = flat ? [d.dx, -d.dy] : [-d.dx, d.dy];
    else if (d.k === 'chd' || d.k === 'tanpt') d.f = -d.f;
    else if (d.k === 'tan' || d.k === 'ccx' || d.k === 'ctan') d.w = -d.w as 1 | -1;
  }
  return out;
}

function turn({sc, s}: Ctx): GeoStep {
  const given = /(\d+(?:[.,]\d+)?) ?(?:độ|°)/.exec(s);
  const rad = (given ? +given[1].replace(',', '.') : (sc.dim === 3 ? 30 : 15) * amount(s)) * (Math.PI / 180);
  const d = Math.round((rad * 180) / Math.PI);
  const left = has(s, 'trái|ngược chiều');
  if (sc.dim !== 3) {
    if (/lật/.test(s)) {
      const flat = has(s, 'lên|xuống');
      return {scene: mirror(sc, flat), say: `Đã lật hình qua trục ${flat ? 'ngang' : 'đứng'}`};
    }
    const around = /quanh ([A-Z]'?)/.exec(s);
    if (names(s.replace(around?.[0] ?? '', '')).length === 1) miss('Chưa quay được riêng một điểm bằng lời');
    const on = Object.values(sc.pts) as V3[];
    const o = around ? P(sc, need(sc, [around[1]])[0]) : sc.circles?.length && on.length < 2 ? sc.circles[0].center : (mul(on.reduce((a, p) => add(a, p), [0, 0, 0] as V3), 1 / on.length) as V3);
    return {scene: spin(sc, left ? rad : -rad, o), say: `Đã xoay hình ${d}° sang ${left ? 'trái' : 'phải'}`};
  }
  const front = /(?:ra|về)(?: phía)? trước/.test(s);
  const back = /(?:ra|về)(?: phía)? sau/.test(s);
  const up = back || has(s, 'lên|ngửa') || (/lật/.test(s) && !front && !has(s, 'xuống|trái|phải'));
  const down = !up && (front || has(s, 'xuống|úp'));
  const where = front ? 'ra trước' : back ? 'ra sau' : up ? 'lên' : 'xuống';
  if (up || down) return {act: {do: 'turn', yaw: 0, pitch: up ? -rad : rad}, say: `Đã xoay hình ${where} ${d}°`};
  return {act: {do: 'turn', yaw: left ? -rad : rad, pitch: 0}, say: `Đã xoay hình sang ${left ? 'trái' : 'phải'} ${d}°`};
}

const VIEWS: [string, number, number, string][] = [
  ['trên', 0, 1.5, 'trên xuống'],
  ['dưới', 0, -1.5, 'dưới lên'],
  ['trái', Math.PI / 2, 0, 'bên trái'],
  ['phải', -Math.PI / 2, 0, 'bên phải'],
  ['sau', Math.PI, 0, 'phía sau'],
  ['trước|chính diện|thẳng', 0, 0, 'phía trước'],
];

/** đỉnh trên (công thức theo chiều cao) mà đỉnh `n` đi theo */
function apexOf(sc: GeoScene, n: string): string | null {
  const d = sc.defs?.[n];
  return d?.k === 'aff' ? n : d?.k === 'trans' ? apexOf(sc, d.b) : null;
}

/** đổi chiều cao; `whole` = đổi cả khối (lập phương thành hộp) */
function height({sc}: Ctx, n: string, f: number, whole = false): GeoStep {
  const a = apexOf(sc, n) ?? miss(`${n} không đổi được độ cao`);
  const d = sc.defs![a] as Extract<GeoDef, {k: 'aff'}>;
  if (sc.rigid || (d.lock && !whole)) miss('Chiều cao của hình này đã được đề quy định');
  const h = Math.sign(d.h || 1) * Math.min(6, Math.max(0.15, Math.abs(d.h) * f));
  if (h === d.h) miss(f > 1 ? 'Không nâng cao hơn được nữa' : 'Không hạ thấp hơn được nữa');
  const out = applyDefs({...clone(sc), defs: {...sc.defs, [a]: {...d, h}}});
  const say = whole ? `Đã ${f > 1 ? 'kéo cao' : 'hạ thấp'} khối` : `Đã ${f > 1 ? 'nâng' : 'hạ'} đỉnh ${n} ${f > 1 ? 'lên cao hơn' : 'xuống thấp hơn'}`;
  return {scene: d.lock ? {...out, title: out.title.replace(/lập phương/i, 'hộp chữ nhật')} : out, say};
}

/** đặt chân đường cao của đỉnh trên vào điểm `foot` của mặt đáy (giữ chiều cao) */
function placeApex(sc: GeoScene, n: string, foot: V3): GeoScene {
  const d = sc.defs?.[n];
  if (d?.k !== 'aff') return miss(`${n} không dời ngang được`);
  if (d.lock || sc.rigid) miss(`Vị trí ${n} đã được đề quy định`);
  const [O, A, B] = [d.o, d.a, d.b].map((x) => P(sc, x));
  const [u, w, v] = [sub(A, O), sub(B, O), sub(foot, O)];
  const [uu, uw, ww, vu, vw] = [dot(u, u), dot(u, w), dot(w, w), dot(v, u), dot(v, w)];
  const det = uu * ww - uw * uw;
  return applyDefs({...clone(sc), defs: {...sc.defs, [n]: {...d, s: (vu * ww - vw * uw) / det, t: (vw * uu - vu * uw) / det}}});
}

/** "cho S thẳng đứng trên tâm đáy", "cho SA vuông góc với đáy" */
function upright({sc, s}: Ctx, asked: boolean): GeoStep | null {
  const over = /^([A-Z]'?) (?:nằm )?(?:thẳng đứng|thẳng|ngay)(?: ở)? trên (.+)$/.exec(s);
  // "SA vuông góc với đáy" trơn là giả thiết: chỉ đổi hình khi nói "cho …"
  const perp = asked ? /^([A-Z]'?)([A-Z]'?) vuông góc(?: với)? đáy$/.exec(s) : null;
  if (!over && !perp) return null;
  if (sc.dim !== 3) return null;
  const [n] = need(sc, [(over ?? perp)![1]]);
  const q = base(sc);
  const tail = over?.[2] ?? '';
  const to = perp ? need(sc, [perp[2]]) : /tâm/.test(tail) ? (names(tail).length ? need(sc, names(tail)) : q) : need(sc, names(tail));
  const foot = mul(to.reduce((a, x) => add(a, P(sc, x)), [0, 0, 0] as V3), 1 / to.length) as V3;
  return {scene: placeApex(sc, n, foot), say: perp ? `${n}${to[0]} vuông góc với đáy` : `${n} ở ngay trên ${/tâm/.test(tail) ? 'tâm ' : ''}${/đáy/.test(tail) ? 'đáy' : to.join('')}`};
}

/** hướng trên màn hình → vectơ trong mặt nằm ngang của hình (theo góc đang xoay) */
function sideways(sc: GeoScene, s: string): V3 | null {
  const yaw = sc.rot?.yaw ?? 0;
  const right: V3 = [Math.cos(yaw), 0, Math.sin(yaw)];
  if (has(s, 'trái|phải')) return mul(right, has(s, 'trái') ? -1 : 1) as V3;
  if (has(s, 'trước|sau')) return mul([-right[2], 0, right[0]], has(s, 'sau') ? -1 : 1) as V3;
  return null;
}

/** dời hai đầu cạnh ra xa / lại gần (cả những đỉnh đáy theo cùng phương): `dir` = null thì co giãn đều cả đáy */
function stretchBase(sc: GeoScene, edge: string[] | null, f: number, say: string): GeoStep {
  if (sc.rigid) miss('Đề đã cho số đo, không đổi kích thước đáy được');
  const root = base(sc);
  if (edge && !edge.every((n) => root.includes(n))) miss(`${edge.join('')} không phải cạnh đáy`);
  const out = clone(sc);
  const c = mul(root.reduce((a, n) => add(a, P(sc, n)), [0, 0, 0] as V3), 1 / root.length);
  const dir = edge ? norm(sub(P(sc, edge[1]), P(sc, edge[0]))) : null;
  for (const n of root) {
    const v = sub(P(sc, n), c);
    out.pts[n] = add(c, dir ? add(v, mul(dir, (f - 1) * dot(v, dir))) : mul(v, f)) as V3;
  }
  let locked = false;
  for (const d of Object.values(out.defs ?? {})) {
    if (d.k !== 'aff' || !root.includes(d.o) || !root.includes(d.a)) continue;
    locked ||= !!d.lock;
    // chiều cao ghi theo cạnh đáy: giữ nguyên chiều cao thật
    d.h *= len(sub(P(sc, d.a), P(sc, d.o))) / len(sub(out.pts[d.a] as V3, out.pts[d.o] as V3));
  }
  delete out.cons;
  const next = applyDefs(out);
  return {scene: locked ? {...next, title: next.title.replace(/lập phương/i, 'hộp chữ nhật')} : next, say};
}

/** điểm trượt trên cạnh: về phía `to`, vào giữa, hoặc lên / xuống */
function slide({sc, s}: Ctx, n: string, to: string | null): GeoStep {
  const d = sc.defs?.[n];
  if (d?.k !== 'seg') return miss(`${n} không phải điểm trượt trên cạnh`);
  if (d.fix) miss(`${n} được đề quy định vị trí nên không trượt được`);
  let t: number;
  let say: string;
  if (/giữa/.test(s) && !to) [t, say] = [0.5, `Đã đưa ${n} vào giữa ${d.a}${d.b}`];
  else {
    let end = to;
    if (!end && has(s, 'trái|phải')) {
      const dx = P(sc, d.b)[0] - P(sc, d.a)[0];
      if (Math.abs(dx) > 1e-6) end = has(s, 'trái') === dx > 0 ? d.a : d.b;
    }
    if (!end) {
      const dy = P(sc, d.b)[1] - P(sc, d.a)[1];
      if (!has(s, 'lên|xuống|nâng|hạ') || Math.abs(dy) < 1e-6) miss(`Nói rõ đưa ${n} về phía ${d.a} hay ${d.b}`);
      end = has(s, 'xuống|hạ') === dy > 0 ? d.a : d.b;
    }
    if (end !== d.a && end !== d.b) miss(`${n} chỉ trượt trên ${d.a}${d.b}`);
    const goal = end === d.a ? 0 : 1;
    t = /sát/.test(s) ? goal * 0.9 + 0.05 : d.t + (goal - d.t) * Math.min(0.8, 0.35 * amount(s));
    say = `Đã đưa ${n} lại gần ${end}`;
  }
  return {scene: setPointT(sc, n, t), say};
}

function adjust(ctx: Ctx): GeoStep | null {
  const {sc, s} = ctx;
  const k = amount(s);
  if (s.split(' ').length > 10 || /mp nghiêng/.test(s)) return null;
  if (!has(s, 'lên|xuống|nâng|hạ|cao|thấp|kéo|đưa|dịch|chuyển|đẩy|trái|phải|giữa|gần|về phía|to|nhỏ|lớn|bé|phóng|mở rộng|thu hẹp|rộng|hẹp|nhìn|xoay|quay|lật|nghiêng')) return null;
  // "M nằm giữa B và C" với M chưa có là dựng điểm
  if (/^[A-Z]'? (?:là )?(?:nằm )?(?:ở )?giữa/.test(s) && !real(sc, names(s)[0])) return null;
  if (has(s, 'nhìn')) {
    const v = VIEWS.find(([w]) => has(s, w));
    if (!v) return null;
    if (sc.dim !== 3) miss('Hình phẳng chỉ nhìn thẳng');
    return {act: {do: 'turn', yaw: v[1], pitch: v[2], set: true}, say: `Nhìn từ ${v[3]}`};
  }
  if (has(s, 'xoay|quay|lật|nghiêng')) return turn(ctx);
  const up = has(s, 'lên|nâng|cao hơn|cao lên');
  const down = has(s, 'xuống|hạ|thấp');

  const widen = has(s, 'thu hẹp|nhỏ|hẹp|bé|ngắn') ? 1 / (1 + 0.25 * k) : 1 + 0.25 * k;
  if (/cạnh|mở rộng|thu hẹp/.test(s) && names(s).length === 2) {
    const e = need(sc, names(s));
    return stretchBase(sc, e, widen, `Đã ${widen > 1 ? 'kéo dài' : 'thu ngắn'} cạnh ${e.join('')}`);
  }
  if (/đáy/.test(s) && has(s, 'mở rộng|thu hẹp|to|rộng|nhỏ|hẹp|bé|lớn')) {
    if (sc.dim !== 3) miss('Hình phẳng không có đáy');
    return stretchBase(sc, null, widen, widen > 1 ? 'Đã mở rộng đáy' : 'Đã thu nhỏ đáy');
  }
  // "cho hình cao lên", "kéo dài hình hộp ra": đổi chiều cao, không phải dời hình
  if (!names(s).length && /cao lên|cao hơn|cao thêm|thấp|lùn|kéo dài/.test(s) && /hình|khối|chóp|lăng trụ|hộp|lập phương|tứ diện|chiều cao|đỉnh/.test(s)) {
    if (sc.dim !== 3) miss('Hình phẳng không có chiều cao');
    const apex = sc.order.find((n) => sc.defs?.[n]?.k === 'aff') ?? miss('Hình này không có chiều cao để đổi');
    return height(ctx, apex, /thấp|lùn/.test(s) ? 1 / (1 + 0.25 * k) : 1 + 0.25 * k, true);
  }

  const bigger = has(s, 'phóng to|phóng lớn|to|lớn');
  const smaller = has(s, 'nhỏ|bé');
  if (bigger || smaller) {
    const given = /(\d+(?:[.,]\d+)?(?:\/\d+)?|rưỡi)/.exec(s.replace(/\d+ ?(?:độ|%)/g, ''));
    const [a, b = '1'] = (given?.[1] === 'rưỡi' ? '1.5' : given?.[1] ?? '').replace(',', '.').split('/');
    let f = a ? +a / +b : 1 + 0.25 * k;
    if (smaller && f > 1) f = 1 / f;
    return {act: {do: 'zoom', k: f}, say: f > 1 ? 'Đã phóng to hình' : 'Đã thu nhỏ hình'};
  }

  if (/mặt cắt|(?<!\p{L})mp(?!\p{L})|thiết diện/u.test(s)) {
    if (!up && !down) return null;
    if (sc.slice !== undefined) return slice(sc, up, k);
    if (/(?:mp|mặt) cắt/.test(s) && !sc.sections?.length) return cutAcross(sc);
    const m = (sc.sections ?? []).flatMap((x) => x.plane).find((n) => sc.defs?.[n]?.k === 'seg' && !(sc.defs[n] as {fix?: true}).fix && sc.order.includes(n) && !n.startsWith('#'));
    return m ? slide(ctx, m, null) : miss(sc.sections?.length ? 'Mặt phẳng này đi qua các điểm cố định, không nâng hạ được' : 'Trên hình chưa có mặt cắt');
  }

  const said = names(s);
  if (said.length) {
    const [n, to] = need(sc, said);
    const d = sc.defs?.[n];
    if (d?.k === 'seg') return slide(ctx, n, to ?? null);
    if (sc.dim === 2) {
      const step = 0.15 * k * Math.max(...(Object.values(sc.pts) as V3[]).map((p) => len(sub(p, P(sc, n)))), 1);
      const dir = has(s, 'trái') ? [-1, 0] : has(s, 'phải') ? [1, 0] : up ? [0, 1] : down ? [0, -1] : miss(`Nói rõ đưa ${n} đi hướng nào`);
      const scene = moveFreePoint(sc, n, [P(sc, n)[0] + dir[0] * step, P(sc, n)[1] + dir[1] * step, 0]);
      if (scene === sc) miss(`${n} không kéo được (điểm dựng theo hình)`);
      return {scene, say: `Đã dời đỉnh ${n}`};
    }
    if (up || down) return height(ctx, n, up ? 1 + 0.25 * k : 1 / (1 + 0.25 * k));
    const v = sideways(sc, s) ?? miss(`Nói rõ đưa ${n} đi hướng nào`);
    const step = mul(v, 0.25 * k * len(sub(P(sc, base(sc)[1]), P(sc, base(sc)[0])))) as V3;
    if (d?.k === 'aff') {
      const [O, A, B] = [d.o, d.a, d.b].map((x) => P(sc, x));
      const foot = add(O, add(mul(sub(A, O), d.s), mul(sub(B, O), d.t))) as V3;
      return {scene: placeApex(sc, n, add(foot, step) as V3), say: `Đã dời đỉnh ${n}`};
    }
    const scene = moveFreePoint(sc, n, add(P(sc, n), step) as V3);
    if (scene === sc) miss(`${n} không kéo được (điểm dựng theo hình)`);
    return {scene, say: `Đã dời đỉnh ${n}`};
  }
  if (/chóp|lăng trụ|hộp|chiều cao|đỉnh|tứ diện|khối/.test(s) && has(s, 'cao|thấp')) {
    const apex = sc.order.find((n) => sc.defs?.[n]?.k === 'aff') ?? miss('Hình này không có chiều cao để đổi');
    return height(ctx, apex, has(s, 'thấp') ? 1 / (1 + 0.25 * k) : 1 + 0.25 * k);
  }

  const left = has(s, 'trái');
  const right = has(s, 'phải');
  if (!left && !right && !up && !down) return null;
  if (sc.slice !== undefined && !/hình/.test(s) && !left && !right) return slice(sc, up, k);
  const step = Math.round(150 * k);
  const where = [up ? 'lên trên' : down ? 'xuống dưới' : '', left ? 'sang trái' : right ? 'sang phải' : ''].filter(Boolean).join(' ');
  return {act: {do: 'move', dx: left ? -step : right ? step : 0, dy: up ? -step : down ? step : 0}, say: `Đã dời hình ${where}`};
}

function cutAcross(sc: GeoScene): GeoStep {
  if (sc.dim !== 3 || sc.faces.length < 4) miss('Chỉ cắt ngang được khối đa diện');
  if (sc.slice !== undefined) miss('Đã có mặt cắt: nói "nâng" hoặc "hạ mặt cắt"');
  return {scene: {...clone(sc), slice: 0.5}, say: 'Đã cắt bằng mặt phẳng song song với đáy'};
}

function slice(sc: GeoScene, up: boolean, k: number): GeoStep {
  const v = Math.min(0.98, Math.max(0.02, sc.slice! + (up ? 0.15 : -0.15) * k));
  if (v === sc.slice) miss('Mặt cắt đã ở hết cỡ');
  return {scene: {...clone(sc), slice: +v.toFixed(3)}, say: up ? 'Đã nâng mặt cắt lên' : 'Đã hạ mặt cắt xuống'};
}

// ------------------------------------------------------------------ đường trong tam giác, đường tròn
type Kind = 'cao' | 'tuyen' | 'giac';
/** đường cao / trung tuyến / phân giác từ đỉnh v, chân tên `foot` */
function cevian(sc: GeoScene, kind: Kind, v: string, foot: string, tri: string[] | null): {sc: GeoScene; say: string} {
  const label = kind === 'cao' ? 'Đường cao' : kind === 'tuyen' ? 'Trung tuyến' : 'Phân giác';
  let def: GeoDef;
  if (kind === 'cao' && sc.dim === 3 && !tri) {
    const [a, b, c] = base(sc);
    if (base(sc).includes(v)) miss(`${v} nằm trên đáy: nói rõ đường cao của tam giác nào`);
    def = {k: 'fpl', p: v, a, b, c};
  } else {
    const t = tri ?? base(sc);
    if (t.length !== 3 || !t.includes(v)) miss(`Cần nói rõ tam giác có đỉnh ${v}`);
    const [b, c] = t.filter((x) => x !== v);
    def = kind === 'cao' ? {k: 'foot', p: v, a: b, b: c} : kind === 'tuyen' ? {k: 'seg', a: b, b: c, t: 0.5, fix: true} : {k: 'calc', f: 'bis', n: [v, b, c]};
  }
  const r = define(sc, foot, def);
  const next = seg(sc, v, r.name);
  return {sc: next, say: `${label} ${v}${foot}${r.merged ? ` (${r.merged})` : ''}`};
}

function cevians(ctx: Ctx, kind: Kind): GeoStep {
  let sc = clone(ctx.sc);
  const tm = /tam giác ((?:[A-Z]'? ?){3})/.exec(ctx.s);
  const tri = tm ? need(sc, names(tm[1])) : null;
  const rest = tm ? ctx.s.replace(tm[0], ' ') : ctx.s;
  if (/(?<!\p{L})(?:ba|3|các)(?!\p{L})/u.test(rest)) {
    const t = tri ?? base(sc);
    if (t.length !== 3) miss('Cần một tam giác');
    const says: string[] = [];
    for (const v of t) {
      const r = cevian(sc, kind, v, nextName(sc), t);
      sc = r.sc;
      says.push(r.say);
    }
    return {scene: sc, say: says.join(', ')};
  }
  const ang = /góc ((?:[A-Z]'? ?){1,3})/.exec(rest);
  if (kind === 'giac' && ang) {
    const a = need(sc, names(ang[1]));
    const given = names(rest.replace(ang[0], ' '));
    const r = cevian(sc, kind, a.length === 3 ? a[1] : a[0], given.length ? unused(sc, given[given.length - 1]) : nextName(sc), a.length === 3 ? a : tri);
    return {scene: r.sc, say: r.say};
  }
  const ns = names(rest);
  if (!ns.length) miss('Cần nói đường đó kẻ từ đỉnh nào');
  const [v] = need(sc, [ns[0]]);
  // "đường cao kẻ từ A xuống BC": hai điểm đã có là cạnh đối
  if (ns.length === 3) {
    const r = cevian(sc, kind, v, nextName(sc), need(sc, ns));
    return {scene: r.sc, say: r.say};
  }
  if (ns.length > 2) miss('Chưa hiểu đường cần kẻ');
  const r = cevian(sc, kind, v, ns[1] ? unused(sc, ns[1]) : nextName(sc), tri);
  return {scene: r.sc, say: r.say};
}

const onCircle = (sc: GeoScene, c: GeoCircle, n: string) => Math.abs(len(sub(P(sc, n), c.center)) - c.r) < 1e-6 * Math.max(1, c.r);
const fixedCircle = (sc: GeoScene) => {
  const all = (sc.circles ?? []).filter((x) => x.kind !== 'sphere');
  return all.find((x) => !x.of) ?? all[0] ?? miss('Chưa có đường tròn');
};

/** tên tâm của đường tròn (tạo tâm ẩn nếu chưa đặt tên) */
function centerName(sc: GeoScene, c: GeoCircle): string {
  const o = Object.keys(sc.pts).find((n) => same(P(sc, n), c.center));
  if (o) return o;
  if (c.of && (c.of.f === 'circum' || c.of.f === 'in')) return helper(sc, {k: 'calc', f: c.of.f, n: c.of.n}, false);
  if (c.of) return miss('Chưa xác định được tâm đường tròn');
  sc.pts['#o'] = c.center;
  sc.ptPart['#o'] = 0;
  return '#o';
}

/** đặt điểm mới trên đường tròn cố định (không công thức: kéo thì trượt trên đường tròn) */
function circlePoint(sc: GeoScene, name: string, angle: number): string {
  const c = fixedCircle(sc);
  centerName(sc, c);
  return define(sc, name, null, [c.center[0] + c.r * Math.cos(angle), c.center[1] + c.r * Math.sin(angle), 0]).name;
}

/** câu về đường tròn đã có sẵn trong bộ đọc đề: nhờ nó, rồi kiểm lại */
function circleByText(src: GeoScene, s: string): GeoStep {
  if (src.dim !== 2) miss('Chưa vẽ được đường tròn trên hình không gian');
  need(src, names(s.replace(/tâm [A-Z]'?|[A-Z]'? là/g, ' ')));
  const next = addRequirement(src, s);
  const c = next.circles?.[next.circles.length - 1];
  if (!c || (next.circles!.length <= (src.circles?.length ?? 0) && next.order.length <= src.order.length)) miss('Chưa vẽ được đường tròn đó (hoặc đã có)');
  const tri = names(/ngoại tiếp(?: tam giác| tứ giác)?(.*)$/.exec(s)?.[1] ?? '');
  if (!tri.every((n) => onCircle(next, c!, n))) miss('Chưa vẽ được đường tròn ngoại tiếp đó');
  return {scene: next, say: next.notes.slice(src.notes.length).join(', ') || c!.label};
}

// ------------------------------------------------------------------ đoạn, đường
/** K = giao đường thẳng ab với cd (phải đồng phẳng, không song song) */
function crossing(sc: GeoScene, name: string, a: string, b: string, c: string, d: string) {
  const [A, B, C, D] = [a, b, c, d].map((n) => P(sc, n));
  const n = cross(sub(B, A), sub(D, C));
  if (len(n) < 1e-6 * len(sub(B, A)) * len(sub(D, C))) miss('Hai đường song song, không cắt nhau');
  if (Math.abs(dot(norm(n), sub(C, A))) > 1e-6 || !lineIntersect(A, B, C, D)) miss('Hai đường đó chéo nhau, không cắt nhau');
  return define(sc, name, {k: 'inter', a, b, c, d});
}

function through({sc: src, s}: Ctx): GeoStep {
  let sc = clone(src);
  const m = /(?:qua|từ) ([A-Z]'?)/.exec(s);
  const rel = /(song song|vuông góc)(?: với)?/.exec(s);
  if (!m || !rel) return miss('Chưa hiểu đường cần kẻ');
  const [p] = need(sc, [m[1]]);
  const tail = s.slice(rel.index + rel[0].length);
  const cut = /cắt (.*?) (?:tại|ở) ([A-Z]'?)/.exec(tail);
  const [a, b] = need(sc, names(cut ? tail.slice(0, cut.index) : tail));
  if (!b) miss('Cần nói song song / vuông góc với đường nào');
  const par = rel[1] === 'song song';
  const onLine = collinear(P(sc, a), P(sc, b), P(sc, p));
  if (par && onLine) miss(`${p} đã nằm trên đường ${a}${b}`);
  const say = `Đường qua ${p} ${rel[1]} với ${a}${b}`;
  if (cut) {
    const [c, d] = need(sc, names(cut[1]));
    const k = unused(sc, cut[2]);
    let h: string;
    if (par) h = shift(sc, p, a, b, 1, false);
    else if (sc.dim === 2) h = helper(sc, {k: 'off', p, a, b, r: 'perp', s: 1}, false);
    else return miss('Trong không gian chưa kẻ được đường vuông góc cắt đường khác: nói hình chiếu');
    const r = crossing(sc, k, p, h, c, d);
    return {scene: seg(sc, p, r.name), say: `${say}, cắt ${c}${d} tại ${k}`};
  }
  if (!par && !onLine) {
    const r = define(sc, nextName(sc), {k: 'foot', p, a, b});
    return {scene: seg(sc, p, r.name), say: `${say}, cắt ${a}${b} tại ${r.name}`};
  }
  if (sc.dim === 2) {
    const l = addLineThrough(sc, par ? 'par' : 'perp', p, a, b, 0);
    return l ? {scene: l.scene, say} : miss('Không kẻ được đường đó');
  }
  if (!par) miss(`Trong không gian có vô số đường vuông góc với ${a}${b} tại ${p}`);
  const h = shift(sc, p, a, b, 1);
  sc = seg(sc, p, h);
  return {scene: sc, say};
}

const samePoly = (a: string[], b: string[]) => a.length === b.length && a.every((n) => b.includes(n));

/** "vẽ tam giác SAC": nối các cạnh còn thiếu và tô nhạt mặt ấy */
function face({sc: src, s}: Ctx): GeoStep {
  let sc = clone(src);
  const ns = need(sc, names(s));
  const label = ns.join('');
  const kind = ns.length === 3 ? 'tam giác' : 'tứ giác';
  if (new Set(ns).size !== ns.length || ns.length < 3) miss('Cần các đỉnh khác nhau');
  if (ns.every((n, i) => i < 2 || collinear(P(sc, ns[0]), P(sc, ns[1]), P(sc, n)))) miss(`${label} thẳng hàng`);
  if (sc.dim === 3 && ns.some((n) => offPlane(sc, ns, n))) miss(`${label} không cùng nằm trên một mặt phẳng`);
  if (sc.polys.some((p) => samePoly(p.names, ns))) miss(`Đã có ${kind} ${label}`);
  ns.forEach((n, i) => (sc = seg(sc, n, ns[(i + 1) % ns.length])));
  sc = {...sc, polys: [...sc.polys, {names: ns, part: 0}]};
  return {scene: sc, say: `Đã ${s.startsWith('tô') ? 'tô' : 'vẽ'} ${kind} ${label}`};
}

function connect({sc: src, s}: Ctx): GeoStep {
  let sc = clone(src);
  const cut = /(?:kéo dài )?cắt (.*?) (?:tại|ở) ([A-Z]'?)/.exec(s);
  const head = cut ? s.slice(0, cut.index) : s;
  const groups = /đường chéo/.test(head) ? head.split(' và ') : [head];
  const made: string[] = [];
  const link = (a: string, b: string) => {
    if (a === b || connected(sc, a, b)) return;
    made.push(a + b);
    sc = seg(sc, a, b);
  };
  for (const g of groups) {
    const ns = need(sc, names(g));
    if (!ns.length && /đường chéo/.test(g)) {
      const q = base(sc);
      if (q.length !== 4) miss('Đáy không phải tứ giác');
      link(q[0], q[2]);
      link(q[1], q[3]);
      continue;
    }
    if (ns.length < 2) miss('Cần nói hai điểm để nối');
    if (cut && ns.length === 2) {
      const [c, d] = need(sc, names(cut[1]));
      const k = unused(sc, cut[2]);
      const r = crossing(sc, k, ns[0], ns[1], c, d);
      return {scene: seg(seg(sc, ns[0], ns[1]), ns[0], r.name), say: `Nối ${ns[0]}${ns[1]}, cắt ${c}${d} tại ${k}`};
    }
    // "nối M với N và P": nối từ điểm đầu; còn lại nối lần lượt
    const fan = / với .+ và /.test(g);
    for (let i = 1; i < ns.length; i++) link(fan ? ns[0] : ns[i - 1], ns[i]);
  }
  if (!made.length) miss(`Đã có đoạn ${names(head).join('')}`);
  return {scene: sc, say: `Đã nối ${made.join(', ')}`};
}

// ------------------------------------------------------------------ điểm
/** tỉ lệ t = XM/XY từ "SK = 2 KC", "AM = 1/3 AB", "AM = MB" */
function ratio(s: string, m: string, x: string, y: string): number | null {
  const r = /^([A-Z]'?) ?([A-Z]'?) = (\d+(?:[.,]\d+)?(?:\/\d+)?)? ?([A-Z]'?) ?([A-Z]'?)$/.exec(s.trim());
  if (!r) return null;
  const [n, d = '1'] = (r[3] ?? '1').replace(',', '.').split('/');
  const k = +n / +d;
  // độ dài = c0 + c1·t (XY = 1)
  const L = (a: string, b: string): [number, number] | null => {
    const key = [a, b].sort().join('|');
    return key === [x, m].sort().join('|') ? [0, 1] : key === [m, y].sort().join('|') ? [1, -1] : key === [x, y].sort().join('|') ? [1, 0] : null;
  };
  const [l, rr] = [L(r[1], r[2]), L(r[4], r[5])];
  if (!l || !rr) return null;
  const t = (k * rr[0] - l[0]) / (l[1] - k * rr[1]);
  return t > 1e-6 && t < 1 - 1e-6 ? t : null;
}

/** cạnh chưa có trung điểm để đặt khi lời không nêu cạnh: chóp ưu tiên cạnh bên, lăng trụ / hộp ưu tiên cạnh khác mặt */
function freeEdge(sc: GeoScene, words: string): [string, string] {
  const q = base(sc);
  const n = q.length;
  const mids = Object.values(sc.defs ?? {}).flatMap((d) => (d.k === 'seg' && d.t === 0.5 ? [[d.a, d.b]] : []));
  const taken = (a: string, b: string) => mids.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const ring = q.map((v, i) => [v, q[(i + 1) % n]] as [string, string]);
  const tops = [...new Set(sc.edges.flat())].filter((v) => !q.includes(v));
  let list: [string, string][];
  if (sc.dim === 2) list = n === 3 ? [ring[0], [q[0], q[2]], ring[1]] : [ring[0], ring[2], ...ring];
  else if (tops.length === 1) list = [...[1, n - 1, 2, 0, ...q.map((_, i) => i)].map((i) => [tops[0], q[i]] as [string, string]), ...ring];
  else {
    const apart = ([a, b]: [string, string]) => mids.every(([x, y]) => !sc.faces.some((f) => [a, b, x, y].every((v) => f.includes(v))));
    list = [...sc.edges.filter(apart), ...sc.edges];
  }
  if (/bên/.test(words)) list = list.filter(([a, b]) => !(q.includes(a) && q.includes(b)));
  if (/đáy/.test(words)) list = list.filter(([a, b]) => q.includes(a) && q.includes(b));
  return list.find(([a, b]) => !taken(a, b)) ?? miss('Các cạnh đã có trung điểm: nói rõ cạnh nào');
}

/** công thức của điểm theo mô tả `d`; trả null nếu không phải mô tả điểm */
function pointDef(sc: GeoScene, d: string, name: string): {def: GeoDef; say: string} | null {
  let r: RegExpExecArray | null;
  if ((r = /^(?:là )?trung điểm(?: (.*))?$/.exec(d))) {
    const words = r[1] ?? '';
    const said = names(words);
    if (!said.length && !/^(?:(?:một |1 )?(?:khác|bên|đáy|nào đó|nữa| )+)?$/.test(words)) miss(`Chưa hiểu trung điểm của "${words}"`);
    const [a, b, c] = said.length ? need(sc, said) : freeEdge(sc, words);
    if (!b || c) miss('Trung điểm cần đúng hai đầu đoạn');
    return {def: {k: 'seg', a, b, t: 0.5, fix: true}, say: `là trung điểm ${a}${b}`};
  }
  if ((r = /^(?:là )?(trọng tâm|trực tâm|tâm đường tròn ngoại tiếp|tâm đường tròn nội tiếp)(?: tam giác)?(.*)$/.exec(d))) {
    const t = names(r[2]).length ? need(sc, names(r[2])) : base(sc);
    if (t.length !== 3) miss(`${r[1]} cần một tam giác`);
    const f = r[1] === 'trọng tâm' ? 'centroid' : r[1] === 'trực tâm' ? 'ortho' : /ngoại/.test(r[1]) ? 'circum' : 'in';
    return {def: {k: 'calc', f, n: t}, say: `là ${r[1]} ${t.join('')}`};
  }
  if (/^(?:là )?tâm (?:hình |khối )?(?:lập phương|hộp)/.test(d)) {
    const a = base(sc)[0];
    const c = base(sc)[2];
    const up = sc.edges.flatMap(([x, y]) => (x === c ? [y] : y === c ? [x] : [])).find((v) => !base(sc).includes(v)) ?? miss('Hình này không có đỉnh trên');
    return {def: {k: 'seg', a, b: up, t: 0.5, fix: true}, say: `là tâm khối (trung điểm ${a}${up})`};
  }
  if ((r = /^(?:là )?giao (?:(?:2|hai) )?đường chéo(.*)$/.exec(d))) return pointDef(sc, `tâm ${r[1]}`.trim(), name);
  if ((r = /^(?:là )?(?:nằm )?(?:ở )?giữa (.+)$/.exec(d))) {
    const [a, b] = need(sc, names(r[1]));
    if (!b) miss('Nằm giữa cần hai điểm');
    return {def: {k: 'seg', a, b, t: 0.6}, say: `nằm giữa ${a} và ${b} (kéo được)`};
  }
  if ((r = /^(?:là )?tâm(?: hình \p{Ll}+(?: \p{Ll}+)?| mặt| mp)?(.*)$/u.exec(d))) {
    const q = names(r[1]).length ? need(sc, names(r[1])) : base(sc);
    const [a, b, c, e] = q.map((n) => P(sc, n));
    if (q.length === 4) {
      const def: GeoDef = same(add(a, c), add(b, e)) ? {k: 'seg', a: q[0], b: q[2], t: 0.5, fix: true} : {k: 'inter', a: q[0], b: q[2], c: q[1], d: q[3]};
      return {def, say: `là tâm ${q.join('')}`};
    }
    const equi = q.length === 3 && Math.abs(len(sub(a, b)) - len(sub(b, c))) < 1e-6 && Math.abs(len(sub(a, b)) - len(sub(a, c))) < 1e-6;
    if (!equi) miss('"Tâm" chỉ rõ với hình vuông, hình bình hành, tam giác đều: nói trọng tâm hay tâm đường tròn');
    return {def: {k: 'calc', f: 'centroid', n: q}, say: `là tâm ${q.join('')}`};
  }
  if ((r = /^(?:là )?giao (.+?) (?:và|với) (.+)$/.exec(d))) {
    const [x, y] = [obj(sc, r[1]), obj(sc, r[2])];
    if (x.length === 2 && y.length === 2) {
      crossing(clone(sc), name, x[0], x[1], y[0], y[1]);
      return {def: {k: 'inter', a: x[0], b: x[1], c: y[0], d: y[1]}, say: `là giao của ${x.join('')} và ${y.join('')}`};
    }
    const [line, pl] = x.length === 2 ? [x, y] : [y, x];
    if (line.length !== 2 || pl.length < 3) miss('Giao điểm cần hai đường, hoặc một đường và một mặt');
    if (Math.abs(dot(normalOf(sc, pl), norm(sub(P(sc, line[1]), P(sc, line[0]))))) < 1e-9) miss(`${line.join('')} song song (hoặc nằm trong) mặt ${pl.join('')}`);
    return {def: {k: 'lpl', a: line[0], b: line[1], c: pl[0], d: pl[1], e: pl[2]}, say: `là giao của ${line.join('')} với (${pl.join('')})`};
  }
  if ((r = /^(?:là )?(?:hình chiếu(?: vuông góc)?|chân đường (?:cao|vuông góc))(?: hạ| từ| kẻ)* (.+?) (?:lên|trên|xuống|đến) (.+)$/.exec(d))) {
    const [p] = need(sc, names(r[1]));
    const to = obj(sc, r[2]);
    if (to.length === 2) return {def: {k: 'foot', p, a: to[0], b: to[1]}, say: `là hình chiếu của ${p} lên ${to.join('')}`};
    if (to.length < 3) miss('Cần nói chiếu lên đường hay mặt nào');
    return {def: {k: 'fpl', p, a: to[0], b: to[1], c: to[2]}, say: `là hình chiếu của ${p} lên (${to.join('')})`};
  }
  if ((r = /^(?:là )?đối xứng(?: với)? (.+?) qua (.+)$/.exec(d))) {
    const [p] = need(sc, names(r[1]));
    const to = obj(sc, r[2]);
    const say = `đối xứng với ${p} qua ${to.join('')}`;
    if (to.length === 1) return {def: {k: 'refp', p, o: to[0]}, say};
    if (to.length === 2) return {def: {k: 'refl', p, a: to[0], b: to[1]}, say};
    return {def: {k: 'refp', p, o: helper(sc, {k: 'fpl', p, a: to[0], b: to[1], c: to[2]}, false)}, say};
  }
  if ((r = /^(?:là )?(?:nằm )?(?:trên|thuộc) (tia đối (?:tia )?)?(.+?)(?: sao cho (.+))?$/.exec(d))) {
    const [a, b] = need(sc, names(r[2]));
    if (!b || r[1]) miss('Chưa đặt được điểm ở đó: nói "trên đoạn" kèm hai đầu');
    if (!r[3]) return {def: {k: 'seg', a, b, t: 0.6}, say: `thuộc ${a}${b} (kéo được)`};
    const t = ratio(r[3], name, a, b) ?? miss(`Chưa hiểu điều kiện "${r[3]}"`);
    return {def: {k: 'seg', a, b, t, fix: true}, say: `thuộc ${a}${b}, ${r[3]}`};
  }
  return null;
}

function point({sc: src, s}: Ctx): GeoStep | null {
  const sc = clone(src);
  // "M là …" / "M trên AB"; không đặt tên ("trung điểm AB") thì lấy tên còn trống
  const m = /^([A-Z]'?) (?![A-Z])(.+)$/.exec(s);
  const [name, rest] = m ? [m[1], m[2]] : [null, s.replace(/^là /, '')];
  if (!/^(?:là )?(?:trung điểm|trọng tâm|trực tâm|tâm|giao(?! tuyến)|hình chiếu|chân đường|đối xứng|nằm|trên|thuộc|giữa|ở giữa)(?!\p{L})/u.test(rest)) return null;
  const nm = name ? unused(sc, name) : nextName(sc);
  if (/^(?:là )?(?:nằm )?(?:trên|thuộc) (?:mỗi )?đường tròn/.test(rest)) {
    circlePoint(sc, nm, 1 + sc.order.length * 1.3);
    return {scene: sc, say: `${nm} thuộc đường tròn`};
  }
  const p = pointDef(sc, rest, nm);
  if (!p) return miss(`Chưa hiểu cách dựng điểm ${nm}`);
  const r = define(sc, nm, p.def);
  if (r.merged && !name) {
    // "dựng hình chiếu của S xuống đáy" mà chân đã có tên: vẫn vẽ đoạn vuông góc ấy
    const foot = p.def;
    if (foot.k !== 'foot' && foot.k !== 'fpl') miss(`Điểm đó đã có tên là ${r.name}`);
    else return {scene: seg(sc, foot.p, r.name), say: `${r.name} ${p.say}`};
  }
  const chosen = /trung điểm/.test(rest) && !names(rest).length ? ' (cạnh tự chọn)' : '';
  // giao của hai đường thì phải thấy hai đường ấy: đoạn nào chưa có trên hình thì nối
  const d = p.def;
  const lines = d.k === 'inter' ? [[d.a, d.b], [d.c, d.d]] : d.k === 'lpl' ? [[d.a, d.b]] : [];
  const onLine = (n: string, a: string, b: string) => len(cross(sub(P(sc, n), P(sc, a)), norm(sub(P(sc, b), P(sc, a))))) < 1e-6;
  const seen = ([a, b]: string[]) => [...sc.edges, ...sc.aux].some(([x, y]) => !same(P(sc, x), P(sc, y)) && onLine(a, x, y) && onLine(b, x, y));
  let full = lines.filter((l) => !seen(l)).reduce((q, [a, b]) => seg(q, a, b), sc);
  // "dựng hình chiếu của S" (không đặt tên chân): thầy cô muốn thấy đoạn chiếu
  if (!name && !r.merged && (d.k === 'foot' || d.k === 'fpl')) full = seg(full, d.p, r.name);
  return {scene: full, say: r.merged ? `${nm} ${p.say}: ${r.merged}` : `${nm} ${p.say}${chosen}`};
}

// ------------------------------------------------------------------ cho điều kiện, nhiều điểm một lúc, vẽ thêm
/** "cho góc A vuông", "cho góc A bằng 60 độ", "cho AB bằng 3": dời đỉnh cho đúng (chỉ tam giác tự do) */
function condition({sc: src, s}: Ctx): GeoStep | null {
  const ang = /^góc ([A-Z'](?:[A-Z' ]*)?) (?:(vuông)|= (\d+(?:[.,]\d+)?) ?(?:độ|°)?)$/.exec(s);
  const side = /^([A-Z]'?) ?([A-Z]'?) = (\d+(?:[.,]\d+)?)$/.exec(s);
  if (!ang && !side) return null;
  const sc = clone(src);
  const tri = sc.dim === 2 ? base(sc) : [];
  if (tri.length !== 3 || tri.some((n) => sc.defs?.[n])) miss('Chưa đổi được số đo trên hình này (chỉ đổi được tam giác)');
  if (sc.rigid || /vuông|cân|đều/.test(sc.title)) miss('Hình này đã bị đề ràng buộc: hãy nói hình mới kèm điều kiện');
  delete sc.cons;
  if (ang) {
    const said = need(sc, names(ang[1]));
    const v = said.length === 3 ? said[1] : said[0];
    const value = ang[2] ? 90 : +ang[3].replace(',', '.');
    if (!(value > 0 && value < 180)) miss('Góc tam giác phải lớn hơn 0 và nhỏ hơn 180 độ');
    const [a, c] = tri.filter((n) => n !== v);
    const [V, A, C] = [v, a, c].map((n) => P(sc, n));
    const turnBy = (Math.sign(cross(sub(A, V), sub(C, V))[2]) || 1) * ((value * Math.PI) / 180);
    const u = norm(sub(A, V));
    const l = len(sub(C, V));
    sc.pts[c] = [V[0] + l * (u[0] * Math.cos(turnBy) - u[1] * Math.sin(turnBy)), V[1] + l * (u[0] * Math.sin(turnBy) + u[1] * Math.cos(turnBy)), 0];
    return {scene: applyDefs(sc), say: `Góc ${v} = ${value}°`};
  }
  const [a, b] = need(sc, [side![1], side![2]]);
  const value = +side![3].replace(',', '.');
  if (!(value > 0)) miss('Độ dài phải lớn hơn 0');
  const c = tri.find((n) => n !== a && n !== b);
  if (!c || a === b) miss(`${a}${b} không phải cạnh tam giác`);
  const first = !hasLengths(sc);
  if (first) {
    // số đo đầu tiên chỉ định đơn vị: phóng cả hình, không đổi dạng
    const f = value / len(sub(P(sc, b), P(sc, a)));
    const A = P(sc, a);
    for (const n of Object.keys(sc.pts)) sc.pts[n] = add(A, mul(sub(P(sc, n), A), f)) as V3;
    for (const x of sc.circles ?? []) [x.center, x.r] = [add(A, mul(sub(x.center, A), f)) as V3, x.r * f];
    for (const d of Object.values(sc.defs ?? {})) if (d.k === 'vec') [d.dx, d.dy] = [d.dx * f, d.dy * f];
    sc.view = {...sc.view, k: sc.view.k / f, bx: sc.view.bx * f, by: sc.view.by * f};
  } else {
    // đã có đơn vị: kéo b dọc theo ab, các cạnh còn lại giữ đầu kia
    sc.pts[b] = add(P(sc, a), mul(norm(sub(P(sc, b), P(sc, a))), value)) as V3;
  }
  sc.parts = [...sc.parts, {label: GIVEN, text: `${a}${b} = ${value}`}];
  return {scene: applyDefs(sc), say: `${a}${b} = ${num(value)}`};
}

/** "M N P lần lượt là trung điểm AB BC và CC'" (cả "MN", "MNP" viết liền) → từng điểm */
function several({sc: src, s}: Ctx): GeoStep | null {
  const m = /^((?:[A-Z]'?(?: và | )?)+) lần lượt (?:là )?(.+)$/.exec(s);
  if (!m) return null;
  const list = names(m[1]);
  const what = m[2];
  let parts: string[] = [];
  let r: RegExpExecArray | null;
  if ((r = /^trung điểm (.+)$/.exec(what))) {
    const ends = names(r[1]);
    if (ends.length === 2 * list.length) parts = list.map((_, i) => `trung điểm ${ends[2 * i]}${ends[2 * i + 1]}`);
  } else if ((r = /^(hình chiếu(?: vuông góc)? .+? (?:lên|trên|xuống)) (.+)$/.exec(what)) || (r = /^(giao .+? với) (.+)$/.exec(what))) {
    const head = r[1];
    parts = r[2].split(/ và | (?=[A-Z]{2})/).map((x) => `${head} ${x}`);
  }
  if (!parts.length || parts.length !== list.length) {
    // "tâm của ABCD và ABEF", "trọng tâm tam giác ABD và ABE": mỗi điểm một hình
    const each = /^((?:trọng |trực )?tâm(?: tam giác| hình bình hành| hình vuông| hình chữ nhật)?) (.+)$/.exec(what);
    const shapes = each?.[2].split(/ (?:và )?(?=[A-Z]{3})/);
    if (shapes?.length === list.length) parts = shapes.map((x) => `${each![1]} ${x}`);
  }
  if (list.length < 2 || parts.length !== list.length) return miss(`Cần đủ ${list.length} đối tượng cho ${list.join(', ')}`);
  const sc = clone(src);
  const says = list.map((name, i) => {
    const p = pointDef(sc, parts[i], unused(sc, name)) ?? miss(`Chưa hiểu cách dựng điểm ${name}`);
    const made = define(sc, name, p.def);
    return `${name} ${p.say}${made.merged ? `: ${made.merged}` : ''}`;
  });
  return {scene: sc, say: says.join(', ')};
}

/** chia đoạn: "K chia SC theo tỉ số 1 2" = SK : KC = 1 : 2 */
function divide({sc: src, s}: Ctx): GeoStep | null {
  // "SK bằng 1/3 SC" với K chưa có: K trên SC
  const part = /^([A-Z]'?) ?([A-Z]'?) = (\d+)\/(\d+) ?([A-Z]'?) ?([A-Z]'?)$/.exec(s);
  if (part && !real(src, part[2]) && (part[1] === part[5] || part[1] === part[6])) {
    const sc = clone(src);
    const [a, b] = need(sc, [part[1], part[1] === part[5] ? part[6] : part[5]]);
    const t = +part[3] / +part[4];
    if (!(t > 0 && t < 1)) miss('Tỉ số phải giữa 0 và 1');
    define(sc, unused(sc, part[2]), {k: 'seg', a, b, t, fix: true});
    return {scene: sc, say: `${part[2]} thuộc ${a}${b}, ${a}${part[2]} = ${part[3]}/${part[4]} ${a}${b}`};
  }
  const m = /^([A-Z]'?) chia ([A-Z]'?) ?([A-Z]'?)(?: theo)?(?: (?:tỉ|tỷ) số)? (\d+)(?: ?[:/] ?| )(\d+)$/.exec(s);
  if (!m) return null;
  const sc = clone(src);
  const [a, b] = need(sc, [m[2], m[3]]);
  const [p, q] = [+m[4], +m[5]];
  if (!p || !q) miss('Tỉ số phải gồm hai số dương');
  const r = define(sc, unused(sc, m[1]), {k: 'seg', a, b, t: p / (p + q), fix: true});
  return {scene: sc, say: `${m[1]} thuộc ${a}${b}, ${a}${m[1]} : ${m[1]}${b} = ${p} : ${q}${r.merged ? ` (${r.merged})` : ''}`};
}

/** đường thẳng AB: đoạn AB kéo dài hai đầu */
function extend({sc: src, s}: Ctx): GeoStep {
  let sc = clone(src);
  const [a, b] = need(sc, names(s));
  if (!b) miss('Cần nói kéo dài đoạn nào');
  const far = shift(sc, b, a, b, 0.5);
  const near = shift(sc, a, b, a, 0.5);
  sc = seg(sc, near, far);
  return {scene: sc, say: `Đã kéo dài ${a}${b}`};
}

function midline({sc: src, s}: Ctx): GeoStep {
  let sc = clone(src);
  const tm = /tam giác ((?:[A-Z]'? ?){3})/.exec(s);
  const t = tm ? need(sc, names(tm[1])) : base(sc);
  if (t.length === 4 && !tm) {
    const [a, b, c, d] = t;
    const along = (p: string, q: string, r: string, u: string) => len(cross(sub(P(sc, q), P(sc, p)), sub(P(sc, u), P(sc, r)))) < 1e-6;
    // hai cạnh bên là cặp không song song
    const legs = along(a, b, d, c) ? [[a, d], [b, c]] : along(a, d, b, c) ? [[a, b], [d, c]] : null;
    if (legs) {
      const said = /trung bình (?:là )?([A-Z]) ?([A-Z])(?![\p{L}'])/u.exec(s);
      const [m, n] = legs.map(([x, y], i) => {
        const want = said?.[i + 1];
        return define(sc, want && !sc.pts[want] ? want : nextName(sc), {k: 'seg', a: x, b: y, t: 0.5, fix: true}).name;
      });
      return {scene: seg(sc, m, n), say: `${m}${n} là đường trung bình của hình thang`};
    }
  }
  if (t.length !== 3) miss('Cần nói đường trung bình của tam giác nào');
  const says = (/(?<!\p{L})(?:ba|3|các)(?!\p{L})/u.test(s) ? [0, 1, 2] : [0]).map((i) => {
    const [x, y, z] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]];
    const [m, n] = [y, z].map((v) => define(sc, nextName(sc), {k: 'seg', a: x, b: v, t: 0.5, fix: true}).name);
    sc = seg(sc, m, n);
    return `${m}${n} là đường trung bình, song song ${y}${z}`;
  });
  return {scene: sc, say: says.join(', ')};
}

/** bỏ mọi thứ đã vẽ thêm, giữ đỉnh và cạnh của hình */
function reset({sc: src}: Ctx): GeoStep {
  const sc = clone(src);
  const keep = new Set([...sc.edges.flat(), ...sc.order.filter((n) => !n.startsWith('#') && !sc.defs?.[n] && !(sc.ptPart[n] ?? 0))]);
  for (const d of Object.values(sc.defs ?? {})) if (d.k === 'aff') [d.o, d.a, d.b].forEach((n) => keep.add(n));
  for (const n of Object.keys(sc.pts))
    if (!keep.has(n)) {
      delete sc.pts[n];
      delete sc.ptPart[n];
      delete sc.defs?.[n];
    }
  sc.order = sc.order.filter((n) => keep.has(n));
  sc.marks = sc.marks.filter((n) => keep.has(n));
  Object.assign(sc, {aux: [], sections: [], polys: [], merged: {}, mergedPart: {}});
  delete sc.slice;
  return {scene: sc, say: 'Đã xóa phần vẽ thêm, còn hình gốc'};
}

/** "hình vuông / tam giác đều trên cạnh AB": dựng ra phía ngoài hình đang có */
function onSide({sc, s}: Ctx, sides: number): GeoStep {
  if (sc.dim !== 2) miss('Chỉ dựng được trên hình phẳng');
  let [a, b] = need(sc, names(s));
  if (!b) miss('Cần nói dựng trên cạnh nào');
  const others = base(sc).filter((n) => n !== a && n !== b);
  if (others.length) {
    const c = mul(others.reduce((x, n) => add(x, P(sc, n)), [0, 0, 0] as V3), 1 / others.length);
    // đa giác đều dựng về bên trái của a→b: hình đang ở bên trái thì đảo chiều
    if (cross(sub(P(sc, b), P(sc, a)), sub(c, P(sc, a)))[2] > 0) [a, b] = [b, a];
  }
  const next = addRegularPolygon(sc, a, b, sides, 0) ?? miss('Không dựng được');
  const made = next.order.filter((n) => !sc.order.includes(n));
  return {scene: next, say: `${sides === 4 ? 'Hình vuông' : 'Tam giác đều'} ${a}${b}${made.join('')}`};
}

/** đường tròn tâm A bán kính BC / đi qua B */
function compass({sc, s}: Ctx): GeoStep | null {
  const m = /đường tròn(?: có)? tâm ([A-Z]'?) (?:bán kính|đi qua|qua) ([A-Z]'?) ?([A-Z]'?)?$/.exec(s);
  if (!m) return null;
  if (sc.dim !== 2) miss('Chưa vẽ được đường tròn trên hình không gian');
  const [o, p, q] = need(sc, [m[1], m[2], m[3]].filter(Boolean));
  const next = !q ? addCircleOf(sc, 'cp', [o, p], 0) : o === p ? addCircleOf(sc, 'cp', [o, q], 0) : o === q ? addCircleOf(sc, 'cp', [o, p], 0) : addCircleOf(sc, 'comp', [o, p, q], 0);
  return next ? {scene: next, say: `Đường tròn tâm ${o} ${q ? `bán kính ${p}${q}` : `qua ${p}`}`} : miss('Không vẽ được đường tròn đó');
}

const TWO = "[A-Z]'? ?[A-Z]'?";
/** điểm chỉ được tả chứ chưa có tên ("nối A với trung điểm SB") */
const DESCRIBED = new RegExp(
  `trung điểm (${TWO}(?:(?: và | )${TWO})*)(?![A-Z'])|(trọng tâm|trực tâm)(?: tam giác)?(?: ((?:[A-Z]'? ?){3})(?<! )|(?: đáy)?)|tâm (?:đáy|(?:hình vuông |mặt |hình bình hành |hình chữ nhật )?(?:[A-Z]'? ?){4}(?<! ))|giao (?:(?:2|hai) )?đường chéo(?: đáy)?`,
  'gu',
);

/** dựng trước các điểm được tả (chữ M, N, P… còn trống; đã có điểm ở đó thì dùng tên ấy) rồi thay tên vào lệnh */
function name(src: GeoScene, s: string): {sc: GeoScene; s: string; made: string[]} {
  let sc = src;
  const made: string[] = [];
  // chỉ trong lệnh nối / kẻ đường / dựng mặt; "M là trung điểm AB" là tự đặt tên
  if (!/nối|đường|thiết diện|kéo dài|(?<!\p{L})(?:mp|qua|từ|cắt)(?!\p{L})/u.test(s) || /^[A-Z]'? (?:là|thuộc|nằm|trên)(?!\p{L})|lần lượt|đường trung bình|^(?:tính|đo|khoảng cách|góc)/u.test(s)) return {sc, s, made};
  const point = (d: string): string => {
    const out = clone(sc);
    let nm = nextName(out);
    while (real(out, nm)) nm = `${nm}1`;
    const p = pointDef(out, d, nm)!;
    const r = define(out, nm, p.def);
    if (r.merged) return r.name;
    sc = out;
    made.push(`${nm} ${p.say}`);
    return nm;
  };
  const text = s.replace(DESCRIBED, (all, mids?: string) => {
    if (!mids) return point(all.replace(/^giao .*/, 'tâm đáy').replace(/ đáy$/, /^tâm/.test(all) ? ' đáy' : ''));
    const ends = names(mids);
    return ends.flatMap((_, i) => (i % 2 ? [] : [point(`trung điểm ${ends[i]}${ends[i + 1]}`)])).join(' ');
  });
  return {sc, s: text, made};
}

/** gợi ý cách nói gần nhất, dùng tên điểm đang có */
function unsure(sc: GeoScene, s: string): never {
  const v = sc.order.filter((n) => !n.startsWith('#'));
  const [a = 'A', b = 'B', c = 'C'] = sc.dim === 3 ? v.filter((n) => !sc.defs?.[n]) : v;
  const hint = /song song/.test(s)
    ? sc.dim === 3 ? `mặt phẳng qua M song song với ${a}${b}${c}` : `qua ${a} kẻ đường thẳng song song với ${b}${c}`
    : /vuông góc|chiếu/.test(s) ? `H là hình chiếu của ${a} lên ${b}${c}` : /đường/.test(s) ? `đường cao ${a}H` : /trung điểm/.test(s) ? `M là trung điểm ${a}${b}` : `nối ${a} với ${c}`;
  return miss(`${UNSURE}. Thử nói: ${hint}`);
}

// ------------------------------------------------------------------ màu riêng của từng đoạn
const INKS: [RegExp, string, string][] = [
  [/^đỏ$/, 'đỏ', '#DC2626'],
  [/^xanh (?:lá|lá cây)$/, 'xanh lá', '#16A34A'],
  [/^xanh/, 'xanh dương', '#2563EB'],
  [/^vàng$/, 'vàng', '#CA8A04'],
  [/^cam$/, 'cam', '#EA580C'],
  [/^tím$/, 'tím', '#7C3AED'],
  [/^hồng$/, 'hồng', '#DB2777'],
  [/^nâu$/, 'nâu', '#92400E'],
  [/^đen$/, 'đen', ''],
];
const INK = '(?:đỏ|xanh(?: lá cây| lá| dương| lam| nước biển| da trời)?|vàng|cam|tím|hồng|nâu|đen)';
/** "tô đỏ SA", "SB màu xanh", "tô SA SB màu tím", "bỏ màu SA"; tam giác, đáy thì tô mặt và viền theo màu ấy */
function paint({sc, s}: Ctx): GeoStep | null {
  const off = /^(?:bỏ|tắt|xóa|xoá)(?: tô)? màu/.test(s);
  const toks = s.match(new RegExp(`(?<!\\p{L})(?:tô|đáy|${INK}|(?:[A-Z]'?){2,4})(?![\\p{L}'])`, 'gu')) ?? [];
  const isInk = (w: string) => new RegExp(`^${INK}$`, 'u').test(w);
  if (toks.some((w) => /[A-Z]/.test(w))) for (let i = toks.length; i--; ) if (toks[i] === 'đáy') toks.splice(i, 1); // "cạnh đáy BC"
  const things = toks.filter((w) => /[A-Z]|đáy/.test(w));
  // "tô tam giác SAB" không nói màu thì đi đường cũ
  if (!/(?<!\p{L})(?:tô|màu)(?!\p{L})/u.test(s) || !things.length || (!off && !toks.some(isInk) && things.some((w) => names(w).length !== 2))) return null;
  const jobs: [string, string][] = [];
  let ink = '';
  let held: string[] = [];
  const flush = () => (jobs.push(...held.map((w): [string, string] => [w, off ? 'đen' : ink || 'đỏ'])), (held = []), (ink = ''));
  for (const w of toks) {
    if (w === 'tô') flush();
    else if (!isInk(w)) held.push(w);
    else if (!held.length) ink = w;
    else {
      // "tô đỏ SA, SB màu xanh": màu nói sau là của đoạn ngay trước nó
      if (ink) jobs.push([held.pop()!, w]);
      else held.forEach((x) => jobs.push([x, w])), (held = []);
      if (ink) flush();
    }
  }
  flush();
  let out = clone(sc);
  const did: string[] = [];
  for (const [w, c] of jobs) {
    const [, say, hex] = INKS.find(([re]) => re.test(c))!;
    const ns = w === 'đáy' ? base(out) : need(out, names(w));
    if (ns.length > 2 && !off) {
      const face = run(out, `tô ${ns.length === 3 ? 'tam' : 'tứ'} giác ${ns.join('')}`, false);
      if (face && 'scene' in face) out = face.scene;
    }
    const sides = ns.length === 2 ? [ns] : ns.map((n, i) => [n, ns[(i + 1) % ns.length]]);
    for (const [a, b] of sides) {
      out = {...seg(out, a, b)};
      out.tints = (out.tints ?? []).filter(([x, y]) => !((x === a && y === b) || (x === b && y === a)));
      if (hex) out.tints.push([a, b, hex]);
    }
    did.push(hex ? `${w} màu ${say}` : `${w} về màu thường`);
  }
  return {scene: out, say: did.join(', ')};
}

// ------------------------------------------------------------------ điều phối
const DRAW = /đường|tuyến|phân giác|chiếu|vuông góc|song song|(?<!\p{L})nối|kéo dài|tô màu|nét|trung điểm|giao/u;

function run(sc: GeoScene, s: string, asked: boolean): GeoStep | null {
  const ctx = {sc, s};
  // "cho …" là đặt điều kiện cho hình, không phải hỏi số đo
  if (asked) {
    const c = condition(ctx) ?? upright(ctx, asked);
    if (c) return c;
  }
  const act = (a: GeoAct, say: string): GeoStep => ({act: a, say});
  if (/^(?:hoàn tác|(?:bỏ|xóa|xoá) (?:bước|thao tác|nét)(?: vừa(?: rồi| xong| vẽ)?)?|(?:bỏ|xóa|xoá) cái vừa(?: vẽ)?|quay lại(?: bước trước)?$|lùi lại)/.test(s)) return act({do: 'undo'}, 'Hoàn tác');
  if (/^(?:làm lại(?: bước (?:vừa|đó))?|khôi phục lại)$/.test(s)) return act({do: 'redo'}, 'Làm lại');
  if (/^(?:xóa|xoá) (?:hết|hình|cả hình|hình này|hình vẽ|tất cả|toàn bộ(?: hình)?|bảng)$/.test(s)) return act({do: 'remove'}, 'Xóa hình');
  if (/(?:góc|hướng) nhìn.*(?:ban đầu|mặc định|lúc đầu|cũ)|^(?:quay |xoay |trở )?về (?:ban đầu|như cũ|vị trí cũ)$/.test(s)) return act({do: 'view'}, 'Về góc nhìn ban đầu');
  const net = /khai triển|trải phẳng/.test(s) ? true : /^(?:gập|gấp)(?: lại| hình| khối)/.test(s) ? false : null;
  if (net !== null) {
    if (sc.dim !== 3 || !sc.faces.length) miss('Chỉ khai triển được khối đa diện');
    return act({do: 'net', on: net}, net ? 'Khai triển' : 'Gập lại');
  }
  if (/nét (?:khuất|đứt)/.test(s)) {
    const hide = /^(?:ẩn|bỏ|xóa|xoá|tắt)/.test(s);
    return {scene: {...clone(sc), hideHidden: hide}, say: hide ? 'Đã ẩn nét khuất' : 'Đã hiện nét khuất'};
  }
  const inked = paint(ctx);
  if (inked) return inked;
  if (/tô màu|bỏ màu|tắt màu/.test(s) && !/(?:tam|tứ) giác/.test(s)) {
    if (/(?:bỏ|tắt|xóa|xoá).*màu/.test(s)) return {scene: {...clone(sc), colors: false, tints: undefined}, say: 'Đã bỏ tô màu'};
    if (!names(s).length && !/đáy/.test(s)) {
      if (sc.dim !== 3) miss('Chỉ tô màu được các mặt của khối');
      return {scene: {...clone(sc), colors: true}, say: 'Đã tô màu các mặt'};
    }
    const r = planeOrder(ctx);
    return 'scene' in r ? {...r, say: r.say.replace('Thiết diện qua', 'Đã tô mặt')} : r;
  }
  if (/^cắt/.test(s) && !names(s).length && /ngang|song song(?: với)? đáy/.test(s)) return cutAcross(sc);
  if (/^(?:đổi(?: tên)? [A-Z]|xóa|xoá|bỏ|ẩn|hiện|cho hiện)(?!\p{L})/u.test(s)) return edit(ctx);
  if (/^(?:tính|đo|số đo|cho biết|xem)(?!\p{L})|^(?:độ dài|khoảng cách|góc|diện tích|thể tích|chu vi)(?!\p{L})|bằng bao nhiêu|dài bao nhiêu/u.test(s)) return measure(ctx);
  const up = upright(ctx, asked);
  if (up) return up;
  const two = several(ctx) ?? divide(ctx);
  if (two) return two;
  if (/trên (?:cạnh )?[A-Z]'? ?[A-Z]'?$/.test(s) && /^(?:hình vuông|tam giác đều)/.test(s)) return onSide(ctx, /vuông/.test(s) ? 4 : 3);
  if (/đường trung bình/.test(s)) return midline(ctx);
  if (/kéo dài/.test(s) && !/cắt/.test(s)) {
    if (names(s).length) return extend(ctx);
    const a = adjust(ctx);
    if (a) return a;
  }
  if (!DRAW.test(s)) {
    const a = adjust(ctx);
    if (a) return a;
  }

  if (/mặt cầu/.test(s)) miss('Chưa vẽ được mặt cầu bằng lời');
  if (/giao tuyến/.test(s)) {
    if (sc.dim !== 3) miss('Hình phẳng không có giao tuyến');
    const t = s.replace(/đáy/g, `mp ${base(sc).join('')}`);
    const planes = t.slice(t.indexOf('tuyến') + 5).split(/ và | với /).map((x) => need(sc, names(x)));
    if (planes.length !== 2 || planes.some((p) => p.length < 3)) miss('Giao tuyến cần hai mặt phẳng');
    const label = planes.map((p) => `(${p.join('')})`).join(' và ');
    const next = addRequirement(sc, `giao tuyến của (${planes[0].join('')}) và (${planes[1].join('')})`);
    const added = next.order.filter((n) => !sc.order.includes(n));
    const on = added.every((n) => planes.every((p) => !offPlane(next, p, n)));
    if ((!added.length && next.aux.length === sc.aux.length) || !on) miss('Không dựng được giao tuyến (hai mặt song song hoặc đã có sẵn)');
    return {scene: next, say: `Giao tuyến của ${label}`};
  }
  // "M là giao AC và mp …" phải xét trước mặt phẳng
  const p = point(ctx);
  if (p) return p;
  // "đường vuông góc từ A xuống mp SBC (tại H)", "từ A … vuông góc với mp SBC": chân đường vuông góc, không phải mặt phẳng
  const foot =
    /(?:đường )?vuông góc (?:hạ )?từ ([A-Z]'?) (?:xuống|đến|tới|lên) (.+?)(?: tại ([A-Z]'?))?$/.exec(s) ??
    /^(?:hạ )?từ ([A-Z]'?) (?:đường )?(?:thẳng )?vuông góc(?: với| xuống)? (mp .+?|đáy)(?: tại ([A-Z]'?))?$/.exec(s) ??
    /^(?:hạ )?(?:đường )?vuông góc từ ([A-Z]'?) (?:với )?(mp .+?|đáy)(?: tại ([A-Z]'?))?$/.exec(s);
  if (foot) {
    const n = clone(sc);
    const [a] = need(n, [foot[1]]);
    const h = foot[3] ? unused(n, foot[3]) : nextName(n);
    const made = pointDef(n, `hình chiếu ${a} lên ${foot[2]}`, h)!;
    const r = define(n, h, made.def);
    return {scene: seg(n, a, r.name), say: `${h} ${made.say}${r.merged ? `: ${r.merged}` : ''}`};
  }
  const isLine = /đường thẳng|đường (?:song song|vuông góc)/.test(s);
  if (!isLine && /thiết diện|(?<!\p{L})mp(?!\p{L})|mặt cắt|^(?:mặt )?(?:đi )?qua .*(?:song song|vuông góc)|^cắt /u.test(s)) return planeOrder(ctx);
  if (/tiếp tuyến/.test(s)) {
    const at = /tại ([A-Z]'?)/.exec(s);
    if (!at) miss('Cần nói tiếp tuyến tại điểm nào');
    let n = clone(sc);
    const [a] = need(n, [at![1]]);
    const tri = sc.dim === 2 && /ngoại tiếp/.test(s) ? base(sc) : [];
    if (!n.circles?.some((x) => onCircle(n, x, a)) && tri.length === 3 && tri.includes(a)) n = addCircleOf(n, 'circum', tri, 0) ?? n;
    const c = (n.circles ?? []).find((x) => x.kind !== 'sphere' && onCircle(n, x, a)) ?? miss(`${a} không nằm trên đường tròn nào`);
    const out = addTangent(n, centerName(n, c), a, 0) ?? miss('Không kẻ được tiếp tuyến');
    return {scene: out, say: `Tiếp tuyến tại ${a}`};
  }
  if (/đường tròn/.test(s)) return compass(ctx) ?? circleByText(sc, s);
  if (/^(?:đường kính|dây(?: cung)?) /.test(s)) {
    const n = clone(sc);
    const [a, b] = names(s);
    if (!a || !b) miss('Cần hai đầu mút');
    if (/^đường kính/.test(s)) {
      const c = fixedCircle(n);
      const o = centerName(n, c);
      if (!real(n, a)) circlePoint(n, a, Math.PI);
      const [ra] = need(n, [a]);
      if (!onCircle(n, c, ra)) miss(`${a} không nằm trên đường tròn`);
      const q = define(n, unused(n, b), {k: 'refp', p: ra, o});
      return {scene: seg(n, ra, q.name), say: `Đường kính ${a}${b}`};
    }
    if (!real(n, a)) circlePoint(n, a, 3.6);
    if (!real(n, b)) circlePoint(n, b, 5.8);
    const [x, y] = need(n, [a, b]);
    return {scene: seg(n, x, y), say: `Dây ${a}${b}`};
  }
  if (/trung trực/.test(s)) {
    const [a, b] = need(sc, names(s));
    if (!b) miss('Cần nói trung trực của đoạn nào');
    const out = addPerpBisector(sc, a, b, 0) ?? miss('Trong không gian hãy nói "mặt phẳng trung trực"');
    return {scene: out, say: `Trung trực ${a}${b}`};
  }
  // "hạ AH vuông góc với SB (tại H)": H là chân đường vuông góc từ A
  const drop = /^(?:hạ )?([A-Z]'?) ?([A-Z]'?) vuông góc(?: với)? (.+?)(?: tại \2)?$/.exec(s);
  if (drop && real(sc, drop[1]) && !real(sc, drop[2])) {
    const n = clone(sc);
    const p = pointDef(n, `hình chiếu của ${drop[1]} lên ${drop[3]}`, drop[2])!;
    const r = define(n, drop[2], p.def);
    return {scene: seg(n, need(n, [drop[1]])[0], r.name), say: `${drop[2]} ${p.say}${r.merged ? `: ${r.merged}` : ''}`};
  }
  if (/trung tuyến/.test(s)) return cevians(ctx, 'tuyen');
  if (/phân giác/.test(s)) return cevians(ctx, 'giac');
  if (/đường cao|(?<!\p{L})cao(?= từ)/u.test(s)) return cevians(ctx, 'cao');
  if (/(?:qua|từ) [A-Z].*(?:song song|vuông góc)/.test(s)) return through(ctx);
  if (/^(?:tô )?(?:tam|tứ) giác (?:[A-Z]'? ?){3,4}$/.test(s)) return face(ctx);
  if (/^nối|đường chéo|^đường thẳng [A-Z]/.test(s) || /^[A-Z]'? ?[A-Z]'?$/.test(s)) return connect(ctx);
  if (/song song|vuông góc|trung điểm|trọng tâm|trực tâm|đối xứng|hình chiếu|đường|tam giác/.test(s)) unsure(sc, s);
  return null;
}

// ------------------------------------------------------------------ bước dựng của ĐỀ: một câu nhiều việc
const N = "([A-Z]'?)";
const S = `${N} ?${N}`;
const D = '(?![\\p{L}\\d\'])';
const rx = (p: string) => new RegExp(`^(?:${p.replace(/~/g, S).replace(/@/g, N)})${D}`, 'u');

/** đường tròn của hình (đề phổ thông: đường tròn đầu; "đường tròn đó": đường tròn vừa dựng) */
const mainCircle = (sc: GeoScene, last = false) => {
  const all = (sc.circles ?? []).filter((c) => c.kind !== 'sphere');
  return (last ? all[all.length - 1] : all[0]) ?? miss('Chưa có đường tròn');
};
const ring = (sc: GeoScene, last = false) => {
  const c = mainCircle(sc, last);
  return {c, o: centerName(sc, c), q: '', r: c.r};
};
/** hai điểm đường kính của đường tròn, nếu đã đặt tên */
function diameter(sc: GeoScene, c: GeoCircle): [string, string] | null {
  const on = sc.order.filter((n) => !n.startsWith('#') && onCircle(sc, c, n));
  for (const a of on) for (const b of on) if (a < b && same(mul(add(P(sc, a), P(sc, b)), 0.5) as V3, c.center)) return [a, b];
  return null;
}
/** khoảng cách tới điểm gần nhất đã có: để đặt điểm tự do ở chỗ thoáng */
const room = (sc: GeoScene, p: V3) => Math.min(...sc.order.filter((n) => !n.startsWith('#')).map((n) => len(sub(P(sc, n), p))));
const roomiest = <T>(sc: GeoScene, list: T[], at: (x: T) => V3 | null): T => {
  let best: T | null = null;
  let score = -1;
  for (const x of list) {
    const p = at(x);
    const v = p ? room(sc, p) : -1;
    // ưu tiên phương án đứng trước khi độ thoáng xấp xỉ nhau
    if (v > score * 1.25) [best, score] = [x, v];
  }
  return best ?? miss('Không đặt được điểm ở chỗ thoáng');
};
/** điểm đã có thì thôi (bộ đọc đề dựng sẵn), chưa có thì dựng */
const make = (sc: GeoScene, name: string, def: GeoDef): string => real(sc, name) ?? define(sc, name, def).name;
const link = (sc: GeoScene, a: string, b: string) => Object.assign(sc, seg(sc, a, b));
/** điểm trên đoạn ab, tự do */
function onSegment(sc: GeoScene, name: string, a: string, b: string): void {
  if (real(sc, name)) return;
  const t = roomiest(sc, [0.6, 0.4, 0.7, 0.3, 0.5, 0.8], (x) => add(P(sc, a), mul(sub(P(sc, b), P(sc, a)), x)) as V3);
  define(sc, name, {k: 'seg', a, b, t});
}
/** điểm trên đường tròn trong phần góc cho phép */
function onRing(sc: GeoScene, name: string, ok: (p: V3) => boolean, pick?: (p: V3) => number): void {
  if (real(sc, name)) return;
  const {c} = ring(sc);
  const at = (i: number): V3 => [c.center[0] + c.r * Math.cos((i * Math.PI) / 36), c.center[1] + c.r * Math.sin((i * Math.PI) / 36), 0];
  const list = [...Array(72).keys()].map((i) => i + 0.37).filter((i) => ok(at(i)));
  if (!list.length) miss(`Không đặt được ${name} trên đường tròn`);
  const best = pick ? list.sort((a, b) => pick(at(a)) - pick(at(b)))[0] : roomiest(sc, list, at);
  // bám theo đường tròn khi hình đổi: cần một điểm mốc trên đường tròn
  const q = sc.order.find((n) => !n.startsWith('#') && onCircle(sc, c, n));
  const o = centerName(sc, c);
  define(sc, name, q && o !== '#o' ? {k: 'onc', o, q, ang: (best * Math.PI) / 36} : null, at(best));
}
/** phía của p so với đường ab */
const sideOf = (sc: GeoScene, p: V3, a: string, b: string) => Math.sign(cross(sub(P(sc, b), P(sc, a)), sub(p, P(sc, a)))[2]);
const cosAt = (p: V3, v: V3, q: V3) => dot(norm(sub(p, v)), norm(sub(q, v)));
/** giao thứ hai của đường ab với đường tròn (một trong a, b đã nằm trên đường tròn) */
function secondHit(sc: GeoScene, name: string, a: string, b: string, last: boolean): void {
  if (real(sc, name)) return;
  const {c, o, q, r} = ring(sc, last);
  const ex = [b, a].find((n) => onCircle(sc, c, n));
  const across = ex && diameter(sc, c);
  const far = across && across.includes(ex) ? across.find((n) => n !== ex) : undefined;
  if (far && far !== a && far !== b) define(sc, name, {k: 'foot', p: far, a: ex!, b: ex === a ? b : a});
  else if (!ex) {
    define(sc, name, {k: 'lcint', o, q, r, a, b, deg: 0, w: 1});
  } else define(sc, name, {k: 'lcx', o, q, r, a: ex, b: ex === a ? b : a, ex});
  link(sc, name, a);
  link(sc, name, b);
}
/** điểm trên tiếp tuyến tại t */
const tangentPoint = (sc: GeoScene, name: string, t: string, f: number): string => {
  const {o, q, r} = ring(sc);
  return make(sc, name, {k: 'tanpt', o, q, r, t, f});
};

/** đường cao từ đỉnh v: tam giác thì xuống cạnh đối, tứ giác thì xuống đáy đối diện (song song) */
function altitude(sc: GeoScene, v: string, foot: string, tri: string[] | null): void {
  const q = tri ?? base(sc);
  let side: string[] | undefined;
  if (q.includes(v) && q.length === 3) side = q.filter((n) => n !== v);
  else if (q.length === 4) {
    const sides = q.map((n, i) => [n, q[(i + 1) % 4]]);
    const dir = (e: string[]) => norm(sub(P(sc, e[1]), P(sc, e[0])));
    const mine = sides.filter((e) => e.includes(v));
    side = sides.find((e) => !e.includes(v) && mine.some((m) => len(cross(dir(e), dir(m))) < 1e-6));
  }
  if (!side) miss(`Chưa biết đường cao từ ${v} hạ xuống cạnh nào`);
  const f = make(sc, foot, {k: 'foot', p: v, a: side![0], b: side![1]});
  link(sc, v, f);
}

/** đa giác đều dựng ra ngoài trên cạnh đã có: tên theo vòng (ABDE: AB có sẵn, D E mới) */
function outward(sc: GeoScene, list: string[]): void {
  const n = list.length;
  const i = list.findIndex((x, k) => real(sc, x) && real(sc, list[(k + 1) % n]));
  if (i < 0) miss(`Cần một cạnh đã có trong ${list.join('')}`);
  const at = (k: number) => list[(i + k) % n];
  const [a, b] = [at(0), at(1)];
  if (list.every((x) => real(sc, x))) return;
  const third = sc.order.filter((x) => x !== a && x !== b && sc.edges.some((e) => e.includes(x))).find((x) => sideOf(sc, P(sc, x), a, b));
  // không có đỉnh thứ ba (chỉ là đoạn thẳng): mọi hình đều dựng về phía trên
  const sign = third ? sideOf(sc, P(sc, third), a, b) : -sideOf(sc, add(P(sc, a), [0, 1, 0]) as V3, a, b) || 1;
  if (n === 3) make(sc, at(2), {k: 'rot', p: a, o: b, deg: 60 * sign});
  else {
    make(sc, at(2), {k: 'rot', p: a, o: b, deg: 90 * sign});
    make(sc, at(3), {k: 'rot', p: b, o: a, deg: -90 * sign});
  }
  list.forEach((x, k) => link(sc, x, list[(k + 1) % n]));
  sc.polys = [...sc.polys, {names: list, part: 0}];
}

/** "trên tia đối của tia XY lấy F (sao cho XF = UV)" */
function oppositeRay(sc: GeoScene, x: string, y: string, name: string, cond?: string[]): void {
  if (real(sc, name)) return;
  const [a, b] = need(sc, [x, y]);
  if (!cond) {
    const f = roomiest(sc, [0.6, 0.8, 0.45, 1], (k) => add(P(sc, a), mul(sub(P(sc, a), P(sc, b)), k)) as V3);
    define(sc, name, {k: 'dil', p: b, o: a, f: -f});
  } else {
    // "XF = UV" hoặc "UV = XF": vế chứa điểm mới là độ dài cần đặt, vế kia đã biết
    const [l1, l2, k, r1, r2] = cond;
    const mine = [l1, l2].includes(name);
    const [u, w] = need(sc, mine ? [r1, r2] : [l1, l2]);
    const f = mine ? +(k || 1) : 1 / +(k || 1);
    const mirror = helper(sc, {k: 'refp', p: b, o: a}, false);
    const to = helper(sc, {k: 'pdist', a, c: mirror, r: u, s: w}, false);
    define(sc, name, f === 1 ? {k: 'seg', a, b: to, t: 1, fix: true} : {k: 'dil', p: to, o: a, f});
  }
  link(sc, a, name);
}

/** đỉnh chưa có của tam giác nội tiếp: trên đường tròn, phía xa dây hai đỉnh kia */
function apexOnRing(sc: GeoScene, v: string, others: string[]): void {
  const [a, b] = need(sc, others);
  const {c} = ring(sc);
  const want = sideOf(sc, c.center, a, b) || sideOf(sc, [c.center[0], c.center[1] + c.r, 0], a, b);
  const away = mul(add(P(sc, a), P(sc, b)), 0.5) as V3;
  const goal = add(c.center, mul(norm(len(sub(c.center, away)) > 1e-6 ? sub(c.center, away) : [0, 1, 0]), c.r)) as V3;
  onRing(sc, v, (p) => sideOf(sc, p, a, b) === want && room(sc, p) > 0.15 * c.r, (p) => Math.abs(len(sub(p, goal)) - 0.45 * c.r));
}

/** đường cao / trung tuyến / phân giác từ đỉnh v tới chân `foot` */
function cevianTo(sc: GeoScene, kind: string, v: string, foot: string, tri: string[] | null): void {
  if (kind === 'cao') return altitude(sc, v, foot, tri);
  const q = tri ?? base(sc);
  const side = q.filter((n) => n !== v);
  if (side.length !== 2) miss('Cần một tam giác');
  link(sc, v, make(sc, foot, kind === 'trung tuyến' ? {k: 'seg', a: side[0], b: side[1], t: 0.5, fix: true} : {k: 'calc', f: 'bis', n: [v, ...side]}));
}

/** điểm ngoài đường tròn (đã có thì kiểm) */
function outside(sc: GeoScene, p: string): string {
  const {c} = ring(sc);
  if (!real(sc, p)) define(sc, p, null, [c.center[0] - 2 * c.r, c.center[1], 0]);
  const at = real(sc, p)!;
  if (len(sub(P(sc, at), c.center)) <= c.r * (1 + 1e-6)) miss(`${p} phải nằm ngoài đường tròn`);
  return at;
}

/** cát tuyến PAB: A gần P hơn; `lean` chọn phía so với đường nối tâm (0: tránh tiếp điểm đã có) */
function secant(sc: GeoScene, p: string, a: string, b: string, lean: number): void {
  const at = outside(sc, p);
  if (real(sc, a) && real(sc, b)) return;
  const {o, q, r, c} = ring(sc);
  const touch = sc.order.find((n) => !n.startsWith('#') && onCircle(sc, c, n) && Math.abs(dot(sub(P(sc, n), c.center), sub(P(sc, n), P(sc, at)))) < 1e-6 * c.r * c.r);
  const side = lean || (touch ? -0.5 * sideOf(sc, P(sc, touch), at, o) : 0.5);
  const deg = (side * Math.asin(c.r / len(sub(P(sc, at), c.center))) * 180) / Math.PI;
  make(sc, a, {k: 'lcint', o, q, r, a: at, b: o, deg, w: 1});
  make(sc, b, {k: 'lcint', o, q, r, a: at, b: o, deg, w: 2});
  link(sc, at, real(sc, b)!);
}

/** hai đường tròn: cắt nhau tại a, b hoặc tiếp xúc ngoài / trong tại t */
function twoCircles(sc: GeoScene, o: string, i: string, a?: string, b?: string, how?: string, t?: string, k = 0.6): string {
  if (!real(sc, o)) define(sc, o, null, [0, 0, 0]);
  const O = real(sc, o)!;
  let c = (sc.circles ?? []).find((k) => k.kind !== 'sphere' && same(k.center, P(sc, O)));
  const R = c?.r ?? 3;
  const draw = (center: string, through: string) => Object.assign(sc, addCircleOf(sc, 'cp', [center, through], 0) ?? miss('Không vẽ được đường tròn'));
  if (how) {
    if (!real(sc, t!)) {
      if (c) onRing(sc, t!, () => true, (p) => -p[0]);
      else define(sc, t!, null, add(P(sc, O), [R, 0, 0]) as V3);
    }
    const T = real(sc, t!)!;
    if (!c) draw(O, T);
    make(sc, i, {k: 'dil', p: T, o: O, f: how === 'ngoài' ? 1 + k : 1 - k});
    draw(real(sc, i)!, T);
    link(sc, O, real(sc, i)!);
    return `Đường tròn tâm ${i} tiếp xúc ${how} tại ${t}`;
  }
  make(sc, i, {k: 'vec', p: O, dx: 1.15 * R, dy: 0});
  const I = real(sc, i)!;
  const r2 = 0.75 * R;
  for (const [n, w] of [[a!, 1], [b!, -1]] as const) make(sc, n, {k: 'ccx', o1: O, q1: '', r1: R, o2: I, q2: '', r2, w});
  if (!c) draw(O, real(sc, a!)!);
  draw(I, real(sc, a!)!);
  return `Đường tròn tâm ${o} và ${i} cắt nhau tại ${a}, ${b}`;
}

/** đặt nhiều điểm trên đường tròn theo thứ tự tên (ngược chiều kim đồng hồ); có thể khác / cùng phía với dây xy */
function pointsAround(sc: GeoScene, all: string[], side?: string, x?: string, y?: string): void {
  const {c} = ring(sc);
  const todo = all.filter((n) => !real(sc, n));
  const at = (rad: number): V3 => [c.center[0] + c.r * Math.cos(rad), c.center[1] + c.r * Math.sin(rad), 0];
  const near = (rad: number) => (p: V3) => len(sub(p, at(rad)));
  const free = (p: V3) => room(sc, p) > 0.12 * c.r;
  if (side) {
    const [a, b] = need(sc, [x!, y!]);
    const up = sideOf(sc, [c.center[0], c.center[1] + c.r, 0], a, b) || 1;
    const from = Math.atan2(P(sc, a)[1] - c.center[1], P(sc, a)[0] - c.center[0]);
    // chiều quay từ a đi về phía trên
    const turnUp = sideOf(sc, at(from - 0.3), a, b) === up ? -1 : 1;
    todo.forEach((n, i) => {
      const want = side === 'khác' && i % 2 ? -up : up;
      const rad = side === 'khác' ? from + turnUp * (i % 2 ? -1 : 1) * Math.PI * 0.4 : from + (turnUp * Math.PI * (i + 1)) / (todo.length + 1);
      onRing(sc, n, (p) => sideOf(sc, p, a, b) === want && free(p), near(rad));
    });
    return;
  }
  const degs = todo.length === 4 ? [135, 215, 325, 40] : todo.length === 3 ? [100, 215, 325] : [150, 30, 250, 300];
  todo.forEach((n, i) => onRing(sc, n, free, near((degs[i] * Math.PI) / 180)));
}

/** đường cao / trung tuyến / phân giác đã vẽ gần nhất, không xuất phát từ v */
function lastCevian(sc: GeoScene, v: string): [string, string] | null {
  const t = base(sc);
  for (const [x, y] of [...sc.edges, ...sc.aux].reverse()) {
    for (const [from, foot] of [[x, y], [y, x]]) {
      if (from === v || !t.includes(from) || t.includes(foot)) continue;
      const [p, q] = t.filter((n) => n !== from);
      if (q && collinear(P(sc, p), P(sc, q), P(sc, foot))) return [from, foot];
    }
  }
  return null;
}

type Rule = [RegExp, (sc: GeoScene, m: string[]) => string | void];
const SAO = `(?: (?:sao cho|biết) ~ ?= ?(\\d+(?:[.,]\\d+)?)? ?~)?`;
const FREE = '(?: bất (?:kì|kỳ)| tùy ý| khác [A-Z]\'?)?';
const CIRCLE = `(?:(?:nửa )?đường tròn(?: đó| này| tâm [A-Z]'?| \\(?[A-Z]'?\\)?)?)`;

const RULES: Rule[] = [
  // ---- chữ thừa
  [rx('(?:không đi qua tâm|và|rồi|đó|với đường tròn(?: tâm @)?|đường tròn tâm @(?= |$)(?! bán| đi qua| tiếp| cắt| và| đường kính)|(?:@ (?:và )?)+là (?:các |2 |hai )?tiếp điểm|trong đó|một|sau đó)'), () => ''],
  [rx('(?:(?:ở|trên) )?(?:về )?cùng (?:(?:(?:một|1) )?nửa mp|1/2 mp|phía)(?: (?:bờ|B|đối với|so với))?(?: (?:đường thẳng )?~)?'), () => ''],
  [rx('(?:điểm )?@ (?:là )?(?:một điểm )?(?:nằm )?(?:ở )?giữa (?:(?:2|hai) điểm )?@ (?:và )?@'), (sc, [m, a, b]) => {
    const [x, y] = need(sc, [a, b]);
    const had = real(sc, m);
    if (had && !between(P(sc, had), P(sc, x), P(sc, y))) miss(`Trên hình đã có điểm ${m}`);
    if (!had) onSegment(sc, m, x, y);
    return `${m} nằm giữa ${a} và ${b}`;
  }],
  // ---- đường cao, trung tuyến, phân giác: một hay nhiều đường
  [rx('(?:(?:các|ba|3|hai|2) )?(?:đường )?(cao|trung tuyến|phân giác(?: trong)?)((?: (?:và )?[A-Z] ?[A-Z])+) (?:lần lượt )?cắt (?:nửa )?đường tròn(?: tâm @)?(?: (?:ngoại tiếp )?tam giác(?: [A-Z] ?){3})?(?: (?:tại|ở))?(?: (?:điểm )?(?:thứ (?:2|hai)))?(?: lần lượt)?(?: (?:tại|ở|là))?((?: (?:và )?[A-Z]\'?(?: ?[A-Z]\'?)*)+)(?![\\p{L}])'), (sc, [kind, list, , ks]) => {
    const all = names(list);
    const got = names(ks);
    if (all.length !== 2 * got.length) miss('Số đường và số giao điểm không khớp');
    got.forEach((k, i) => {
      const [v, f] = [all[2 * i], all[2 * i + 1]];
      cevianTo(sc, kind, need(sc, [v])[0], f, null);
      secondHit(sc, k, need(sc, [v])[0], real(sc, f)!, false);
    });
    return `Đường ${kind} cắt đường tròn tại ${got.join(', ')}`;
  }],
  [rx('(?:(?:các|ba|3|hai|2) )?(?:đường )?(cao|trung tuyến|phân giác(?: trong)?)((?: (?:và )?[A-Z] ?[A-Z])+)(?: (?:của )?tam giác ((?:[A-Z] ?){3}))?(?: cắt nhau(?: tại @)?)?'), (sc, [kind, list, tri, h]) => {
    const all = names(list);
    const pairs = all.flatMap((_, i) => (i % 2 ? [] : [[all[i], all[i + 1]]]));
    const t = tri ? names(tri) : pairs.length === 3 ? pairs.map((x) => x[0]) : null;
    // đỉnh chưa có trên đường tròn (đỉnh của tam giác nội tiếp) thì đặt ở cung xa dây đã có; nối đủ cạnh
    if (t) {
      for (const v of t) if (!real(sc, v)) apexOnRing(sc, v, t.filter((x) => x !== v));
      need(sc, t).forEach((v, i, q) => link(sc, v, q[(i + 1) % 3]));
    }
    for (const [v, f] of pairs) cevianTo(sc, kind, need(sc, [v])[0], f, t ? need(sc, t) : null);
    if (h) {
      // chỉ nói một đường: đường kia là đường cao / trung tuyến / phân giác vừa vẽ từ đỉnh khác
      const [v, f] = [pairs[0][0], real(sc, pairs[0][1])!];
      const other = pairs.length > 1 ? [pairs[1][0], real(sc, pairs[1][1])!] : lastCevian(sc, v) ?? miss(`Cần đường thứ hai cắt ${v}${pairs[0][1]}`);
      make(sc, h, {k: 'inter', a: v, b: f, c: other[0], d: other[1]});
    }
    return `Đường ${kind} ${pairs.map((x) => x.join('')).join(', ')}${h ? ` cắt nhau tại ${h}` : ''}`;
  }],
  [rx('@ (?:là )?chân (?:đường )?(cao|phân giác(?: trong)?|đường phân giác(?: trong)?)(?: kẻ| hạ)?(?: từ)?(?: (?:đỉnh )?@(?![\\p{L}]))?(?: (?:của |trong )?tam giác ((?:[A-Z] ?){3})?)?'), (sc, [h, kind, v, tri]) => {
    const t = tri ? need(sc, names(tri)) : base(sc);
    cevianTo(sc, kind.replace('đường ', ''), v ? need(sc, [v])[0] : t[0], h, t);
    return `${h} là chân đường ${kind.replace('đường ', '')} từ ${v ?? t[0]}`;
  }],
  [rx('(?:đường |tia )?phân giác (trong |ngoài )?(?:của )?góc @(?: (?:của |trong )?tam giác(?: [A-Z] ?){3})? (?:cắt ~ tại @)'), (sc, [out, v, a, b, k]) => {
    const t = base(sc);
    const at = need(sc, [v])[0];
    const [x, y] = need(sc, [a, b]);
    if (out?.startsWith('ngoài')) {
      const [p, q] = t.filter((n) => n !== at);
      const foot = helper(sc, {k: 'calc', f: 'bis', n: [at, p, q]}, false);
      const across = helper(sc, {k: 'off', p: at, a: at, b: foot, r: 'perp', s: 1}, false);
      make(sc, k, {k: 'inter', a: at, b: across, c: x, d: y});
      link(sc, x, real(sc, k)!);
    } else {
      const [p, q] = t.filter((n) => n !== at);
      make(sc, k, {k: 'bisx', v: at, a: p, c: q, p: x, q: y});
    }
    link(sc, at, real(sc, k)!);
    return `Phân giác ${out ? out : ''}góc ${v} cắt ${a}${b} tại ${k}`;
  }],
  // ---- tiếp tuyến, cát tuyến
  [rx('(?:một )?tiếp tuyến(?: của (?:nửa )?đường tròn)? tại @ cắt(?: các)?(?: (?:2|hai))? tiếp tuyến(?: tại)? @ (?:và )?(?:tiếp tuyến )?(?:tại )?@ (?:lần lượt )?(?:tại|ở) @ (?:và )?@'), (sc, [t, a, b, d, e]) => {
    const [c, x, y] = need(sc, [t, a, b]);
    const {o} = ring(sc);
    for (const [end, k] of [[x, d], [y, e]]) {
      make(sc, k, {k: 'tt', o, t: c, u: end});
      link(sc, end, real(sc, k)!);
    }
    link(sc, real(sc, d)!, real(sc, e)!);
    return `Tiếp tuyến tại ${t} cắt hai tiếp tuyến tại ${d}, ${e}`;
  }],
  [rx('(?:(?:2|hai) )?tiếp tuyến(?: (?:của )?(?:nửa )?đường tròn(?: tâm @)?)? tại @ (?:và )?(?:tiếp tuyến )?(?:tại )?@(?: (?:của )?(?:nửa )?đường tròn(?: tâm @)?)? cắt nhau (?:tại|ở) @'), (sc, [, t, u, , m]) => {
    const [a, b] = need(sc, [t, u]);
    const {o} = ring(sc);
    make(sc, m, {k: 'tt', o, t: a, u: b});
    link(sc, a, real(sc, m)!);
    link(sc, b, real(sc, m)!);
    return `Tiếp tuyến tại ${t} và ${u} cắt nhau tại ${m}`;
  }],
  [rx('(?:(?:từ|qua) )?@ (?:nằm |ở )?(?:ở )?(?:bên )?ngoài (?:của )?đường tròn(?: tâm @)?'), (sc, [p]) => {
    outside(sc, p);
    return `${p} ở ngoài đường tròn`;
  }],
  [rx('(?:(?:2|hai) )?cát tuyến @ ?@ ?@(?: (?:và )?(?:cát tuyến )?@ ?@ ?@)?(?: (?:của|với|đến|tới) đường tròn(?: tâm @)?)?'), (sc, [p, a, b, q, c, d]) => {
    if (q && q !== p) return miss('Hai cát tuyến phải cùng xuất phát từ một điểm');
    secant(sc, p, a, b, c ? 0.55 : 0);
    if (c) secant(sc, p, c, d, -0.55);
    return `Cát tuyến ${p}${a}${b}${c ? `, ${p}${c}${d}` : ''}`;
  }],
  [rx('(?:(?:2|hai) )?(?:đường tròn )?(?:tâm )?@ (?:và )?(?:đường tròn )?(?:tâm )?@ (?:cắt nhau (?:tại|ở) @ (?:và )?@|tiếp xúc (ngoài|trong)(?: với nhau)? (?:tại|ở) @)(?: (?:có )?bán kính (?:lần lượt )?(?:là |= )?(\\d+) (?:và )?(\\d+))?'), (sc, [o, i, a, b, how, t, R, r]) => twoCircles(sc, o, i, a, b, how, t, R ? +r / +R : 0.6)],
  [rx('(?:đường tròn )?(?:tâm )?@ tiếp xúc (ngoài|trong) với (?:đường tròn )?(?:tâm )?@ (?:tại|ở) @'), (sc, [i, how, o, t]) => twoCircles(sc, o, i, undefined, undefined, how, t)],
  [rx('(?:đường tròn )?(?:tâm )?@ tiếp xúc (ngoài|trong) (?:tại|ở) @'), (sc, [i, how, t]) => {
    const {c} = ring(sc);
    return twoCircles(sc, centerName(sc, c), i, undefined, undefined, how, t);
  }],
  [rx('tiếp tuyến chung (ngoài |trong )?~(?: (?:của )?(?:(?:2|hai) )?đường tròn)?'), (sc, [how, b, c]) => {
    const [x, y] = (sc.circles ?? []).filter((k) => k.kind !== 'sphere');
    if (!y) miss('Cần hai đường tròn');
    const end = (k: GeoCircle) => ({o: centerName(sc, k), q: sc.order.find((n) => !n.startsWith('#') && onCircle(sc, k, n)) ?? miss('Đường tròn chưa có điểm nào')});
    const [one, two] = [end(x), end(y)];
    const def = (i: 1 | 2): GeoDef => ({k: 'ctan', o1: one.o, q1: one.q, o2: two.o, q2: two.q, w: 1, s: i, ...(how?.startsWith('trong') ? {inner: true as const} : {})});
    make(sc, b, def(1));
    make(sc, c, def(2));
    link(sc, real(sc, b)!, real(sc, c)!);
    return `Tiếp tuyến chung ${how ?? ''}${b}${c}`;
  }],
  [rx('(?:từ @(?: nằm ngoài đường tròn(?: tâm @)?)? )?(?:2 |hai )?tiếp tuyến ~ (?:và )?~(?: (?:với|đến|tới) đường tròn(?: tâm @)?)?(?: cùng phía(?: với (?:nửa )?đường tròn)?)?'), (sc, [, , a, b, c, d]) => {
    if (a !== c) return /[XY]/.test(b + d) ? tangentRays(sc, a, b, c, d) : miss('Hai tiếp tuyến phải cùng xuất phát từ một điểm');
    const {o, q, r, c: circle} = ring(sc);
    if (!real(sc, a)) define(sc, a, null, [circle.center[0] - 2 * circle.r, circle.center[1], 0]);
    const p = real(sc, a)!;
    if (len(sub(P(sc, p), circle.center)) <= circle.r * (1 + 1e-6)) miss(`${a} phải nằm ngoài đường tròn`);
    for (const [t, w] of [[b, 1], [d, -1]] as const) {
      make(sc, t, {k: 'tan', p, o, q, r, w});
      link(sc, p, t);
      link(sc, o, t);
    }
    return `Hai tiếp tuyến ${a}${b}, ${a}${d}`;
  }],
  [rx('tiếp tuyến ~ (?:và )?cát tuyến @ ?@ ?@'), (sc, [a, t, x, b, c]) => {
    if (a !== x) return miss('Tiếp tuyến và cát tuyến phải cùng xuất phát từ một điểm');
    const {o, q, r, c: circle} = ring(sc);
    const p = need(sc, [a])[0];
    if (len(sub(P(sc, p), circle.center)) <= circle.r * (1 + 1e-6)) miss(`${a} phải nằm ngoài đường tròn`);
    make(sc, t, {k: 'tan', p, o, q, r, w: 1});
    link(sc, p, t);
    // cát tuyến lệch về phía bên kia tiếp điểm
    const side = -sideOf(sc, P(sc, real(sc, t)!), p, o) || 1;
    const deg = (side * Math.asin(circle.r / len(sub(P(sc, p), circle.center))) * 180) / Math.PI / 2;
    make(sc, b, {k: 'lcint', o, q, r, a: p, b: o, deg, w: 1});
    make(sc, c, {k: 'lcint', o, q, r, a: p, b: o, deg, w: 2});
    link(sc, p, c);
    return `Tiếp tuyến ${a}${t}, cát tuyến ${a}${b}${c}`;
  }],
  [rx('(?:một )?(?:tia )?tiếp tuyến ([A-Z]) ?([XYxy])(?! (?:và )?[A-Z] ?[XYxy](?![\\p{L}]))'), (sc, [a, x]) => tangentRays(sc, a, x)],
  [rx('(?:từ @ )?(?:kẻ )?tiếp tuyến (?:thứ (?:2|hai) )?~(?: (?:với|đến|tới) (?:nửa )?đường tròn(?: tâm @)?)?'), (sc, [, a, t]) => {
    const {o, q, r, c} = ring(sc);
    const p = need(sc, [a])[0];
    if (len(sub(P(sc, p), c.center)) <= c.r * (1 + 1e-6)) miss(`${a} phải nằm ngoài đường tròn`);
    if (!real(sc, t)) {
      // tiếp điểm kia đã có thì lấy tiếp điểm còn lại
      const w = ([1, -1] as const).find((w) => {
        const at = calc(sc, t, {k: 'tan', p, o, q, r, w});
        return at && !sc.order.some((n) => !n.startsWith('#') && same(P(sc, n), at));
      }) ?? miss('Đã có cả hai tiếp tuyến');
      define(sc, t, {k: 'tan', p, o, q, r, w});
    }
    link(sc, p, t);
    link(sc, o, t);
    return `Tiếp tuyến ${a}${t}`;
  }],
  [rx('tiếp tuyến ([A-Z]) ?([XYxy]) (?:và )?([A-Z]) ?([XYxy])(?: cùng phía(?: với (?:nửa )?đường tròn)?)?'), (sc, [a, x, b, y]) => tangentRays(sc, a, x, b, y)],
  [rx('(?:2|hai) tiếp tuyến(?: ([A-Z]) ?([XYxy]) (?:và )?([A-Z]) ?([XYxy]))?(?! tại)(?: cùng phía(?: với (?:nửa )?đường tròn)?)?'), (sc, [a, x, b, y]) => tangentRays(sc, a, x, b, y)],
  [rx('([A-Z]) ?([XY]) (?:và )?([A-Z]) ?([XY]) cùng phía(?: với (?:nửa )?đường tròn)?'), (sc, [a, x, b, y]) => tangentRays(sc, a, x, b, y)],
  [rx(`trên tiếp tuyến tại @(?: ${CIRCLE})? @${FREE}(?: từ @)?`), (sc, [t, m]) => {
    tangentPoint(sc, m, need(sc, [t])[0], 1.3);
    link(sc, t, m);
    return `${m} trên tiếp tuyến tại ${t}`;
  }],
  [rx('(?:một )?tiếp tuyến(?: của (?:nửa )?đường tròn)? tại @(?: (?:của )?(?:nửa )?đường tròn)? cắt(?: các)?((?: (?:(?:đường thẳng|tiếp tuyến|tia) )?[A-Z]\'? ?[A-Z]\'?(?: và)?){2,}) (?:lần lượt )?(?:tại|ở)((?: (?:và )?[A-Z]\'?(?: ?[A-Z]\'?)*)+)(?![\\p{L}])'), (sc, [t, segs, ks]) => {
    const at = need(sc, [t])[0];
    const ends = names(segs.replace(/đường thẳng|tiếp tuyến|tia|và/g, ' '));
    const got = names(ks);
    if (ends.length !== 2 * got.length) miss('Số đường và số giao điểm không khớp');
    const {o} = ring(sc);
    got.forEach((k, i) => {
      const [x, y] = need(sc, [ends[2 * i], ends[2 * i + 1]]);
      make(sc, k, {k: 'tanx', o, t: at, c: x, d: y});
      link(sc, at, real(sc, k)!);
      link(sc, x, real(sc, k)!);
    });
    return `Tiếp tuyến tại ${t} cắt tại ${got.join(', ')}`;
  }],
  [rx('(?:một )?tiếp tuyến(?: của (?:nửa )?đường tròn)? tại @((?: cắt ~ tại @(?: và)?)+)'), (sc, [t, cuts]) => {
    const at = need(sc, [t])[0];
    const out: string[] = [];
    for (const [, a, b, k] of cuts.matchAll(/cắt ([A-Z]) ?([A-Z]) tại ([A-Z])/g)) {
      const {o} = ring(sc);
      if (!real(sc, b) && /[XY]/.test(b)) tangentPoint(sc, b, need(sc, [a])[0], upward(sc, a, 1.6));
      const [x, y] = need(sc, [a, b]);
      make(sc, k, {k: 'tanx', o, t: at, c: x, d: y});
      link(sc, at, k);
      link(sc, x, k);
      out.push(`cắt ${a}${b} tại ${k}`);
    }
    return `Tiếp tuyến tại ${t} ${out.join(', ')}`;
  }],
  [rx('(?:đường thẳng )?~ cắt(?: các)?((?: (?:(?:đường thẳng|tia) )?[A-Z]\'? ?[A-Z]\'?(?: và)?){2,}) lần lượt (?:tại|ở)((?: (?:và )?[A-Z]\'?(?: ?[A-Z]\'?)*)+)(?![\\p{L}])'), (sc, [a, b, segs, ks]) => {
    const [x, y] = need(sc, [a, b]);
    const ends = names(segs.replace(/đường thẳng|tia|và/g, ' '));
    const got = names(ks);
    if (ends.length !== 2 * got.length) miss('Số đường và số giao điểm không khớp');
    got.forEach((k, i) => {
      const [u, v] = need(sc, [ends[2 * i], ends[2 * i + 1]]);
      const hit = real(sc, k) ?? crossing(sc, k, x, y, u, v).name;
      for (const n of [x, u]) link(sc, n, hit);
    });
    return `${a}${b} cắt tại ${got.join(', ')}`;
  }],
  // ---- dây cung: điểm trên đường tròn để tự do (bộ chỉnh hình lo số đo)
  [rx('(?=(?:2|hai) dây|dây(?: cung)? [A-Z]\'? ?[A-Z]\'? (?:và |vuông góc (?:với )?)dây )(?:(?:2|hai) )?dây(?: cung)? ~ (?:và |(vuông góc)(?: với)? )?(?:dây(?: cung)? )?~(?: (cắt nhau|song song|vuông góc))?(?: với nhau)?(?: và)?(?: (?:nằm )?(cùng|khác) phía(?: (?:đối với|so với|của|với))?(?: tâm(?: @)?)?)?(?: (?:tại|ở) @)?(?: (?:nằm )?(?:ở )?(?:bên )?trong (?:đường tròn(?: tâm @)?)?)?'), (sc, [a, b, vg, c, d, rel, side, , i]) => {
    const kind = vg ?? rel ?? (i ? 'cắt nhau' : miss('Hai dây quan hệ thế nào: cắt nhau, song song hay vuông góc?'));
    const degs = kind === 'song song' ? (side === 'cùng' ? [160, 20, 125, 55] : [145, 35, 220, 320]) : kind === 'vuông góc' ? [197, -17, 70, -70] : [160, -15, 75, -110];
    const {c: circle} = ring(sc);
    centerName(sc, circle);
    [a, b, c, d].forEach((n, k) => {
      const t = (degs[k] * Math.PI) / 180;
      if (!real(sc, n)) define(sc, n, null, [circle.center[0] + circle.r * Math.cos(t), circle.center[1] + circle.r * Math.sin(t), 0]);
    });
    const [A, B, C, D] = need(sc, [a, b, c, d]);
    link(sc, A, B);
    link(sc, C, D);
    if (i) make(sc, i, {k: 'inter', a: A, b: B, c: C, d: D});
    return `Hai dây ${a}${b} và ${c}${d} ${kind}${i ? ` tại ${i}` : ''}`;
  }],
  // ---- đường kính của một đường tròn gọi theo tâm
  [rx('(?:(?:2|hai) )?(?:đường )?kính ~ (?:đường tròn )?(?:tâm )@(?: (?:và )?(?:đường )?kính ~ (?:đường tròn )?(?:tâm )@)?'), (sc, [a, b, o, c, d, i]) => {
    for (const [x, y, center] of [[a, b, o], [c, d, i]]) {
      if (!x) continue;
      const O = need(sc, [center])[0];
      const [from, to] = real(sc, x) ? [x, y] : [y, x];
      const at = need(sc, [from])[0];
      make(sc, to, {k: 'refp', o: O, p: at});
      link(sc, at, real(sc, to)!);
    }
    return `Đường kính ${a}${b}${c ? `, ${c}${d}` : ''}`;
  }],
  // ---- tâm hai đáy của hình chóp cụt / lăng trụ
  [rx('@ (?:và )?@ (?:lần lượt )?(?:là )?(?:các )?tâm(?: (?:2|hai))? (?:mặt )?đáy(?: (?:[A-Z]\'?){3,4}){0,2}'), (sc, [o, i]) => {
    const low = sc.faces[0] ?? miss('Hình chưa có đáy');
    const top = low.map((n) => real(sc, `${n}'`) ?? miss(`Hình chưa có đỉnh ${n}'`));
    for (const [name, q] of [[o, low], [i, top]] as const) make(sc, name, q.length === 4 ? {k: 'seg', a: q[0], b: q[2], t: 0.5, fix: true} : {k: 'calc', f: 'centroid', n: q});
    link(sc, real(sc, o)!, real(sc, i)!);
    return `${o}, ${i} là tâm hai đáy`;
  }],
  // ---- điểm trên đường tròn
  [rx("(?:(?:2|hai|3|ba|4|bốn|các) )?((?:[A-Z]'? ?(?:và )?){2,4}?) ?(?:cùng )?(?:thuộc|nằm trên|trên) (?:nửa )?đường tròn(?: đó| tâm [A-Z]'?)?(?: (?:nằm )?(khác|cùng) phía(?: (?:đối với|so với|của|với))?(?: đường kính)? ~)?"), (sc, [list, side, x, y]) => {
    const all = names(list);
    pointsAround(sc, all, side, x, y);
    return `${all.join(', ')} thuộc đường tròn`;
  }],
  [rx(`(?:trên )?tia ~ (?:một )?@${SAO}`), (sc, [x, y, m, ...c]) => {
    const [a, b] = need(sc, [x, y]);
    if (real(sc, m)) return `${m} đã có`;
    if (c[0]) {
      const [l1, l2, k, r1, r2] = c;
      const mine = [l1, l2].includes(m);
      const [u, w] = need(sc, mine ? [r1, r2] : [l1, l2]);
      const f = mine ? +(k || 1) : 1 / +(k || 1);
      const to = helper(sc, {k: 'pdist', a, c: b, r: u, s: w}, false);
      define(sc, m, f === 1 ? {k: 'seg', a, b: to, t: 1, fix: true} : {k: 'dil', p: to, o: a, f});
    } else onSegment(sc, m, a, b);
    link(sc, a, real(sc, m)!);
    return `${m} trên tia ${x}${y}`;
  }],
  [rx('sao cho ~ (?:nhỏ|lớn|bé) hơn (?:~|R|\\d+)'), () => ''],
  [rx(`(?:${CIRCLE} )?@${FREE}(?: là)? (?:ở )?chính giữa(?: của)? cung(?: (lớn|nhỏ))? ~`), (sc, [m, size, a, b]) => {
    const [x, y] = need(sc, [a, b]);
    if (real(sc, m)) return `${m} đã có`;
    const {o, q, r, c} = ring(sc);
    const flat = same(mul(add(P(sc, x), P(sc, y)), 0.5) as V3, c.center);
    // đường kính: lấy phía trên; dây thường: cung nhỏ (hay cung lớn nếu nói)
    const def: GeoDef = flat
      ? {k: 'rad', o, q, r, mode: 'perp', a: x, b: y, f: P(sc, y)[0] >= P(sc, x)[0] ? 1 : -1}
      : {k: 'rad', o, q, r, mode: 'mid', a: x, b: y, f: size === 'lớn' ? -1 : 1};
    define(sc, m, def);
    link(sc, x, m);
    link(sc, m, y);
    return `${m} là điểm chính giữa cung ${a}${b}`;
  }],
  [rx(`(?:(?:trên|thuộc) cung(?: (lớn|nhỏ))? ~ @${FREE}|@${FREE}(?: là)? (?:thuộc|trên|nằm trên|di động trên)(?: cung)(?: (lớn|nhỏ))? ~)`), (sc, [s1, a1, b1, m1, m2, s2, a2, b2]) => {
    const [m, a, b, size] = [m1 ?? m2, a1 ?? a2, b1 ?? b2, s1 ?? s2];
    const [x, y] = need(sc, [a, b]);
    const {c} = ring(sc);
    const chord = P(sc, x)[0] * 0 + sideOf(sc, c.center, x, y);
    // cung nhỏ nằm khác phía tâm so với dây; dây qua tâm thì lấy phía trên
    const top: V3 = [c.center[0], c.center[1] + c.r, 0];
    const want = chord ? (size === 'lớn' ? chord : -chord) : sideOf(sc, top, x, y);
    const mid = mul(add(P(sc, x), P(sc, y)), 0.5) as V3;
    let dir = sub(mid, c.center);
    if (len(dir) < 1e-6 * c.r) dir = sub(top, c.center);
    else if (size === 'lớn') dir = mul(dir, -1) as V3;
    const goal = add(c.center, mul(norm(dir), c.r)) as V3;
    onRing(sc, m, (p) => sideOf(sc, p, x, y) === want && room(sc, p) > 0.12 * c.r, (p) => len(sub(p, goal)));
    return `${m} thuộc cung ${a}${b}`;
  }],
  [rx(`(?:${CIRCLE} )?@${FREE}(?: là)? (?:thuộc|trên|nằm trên|di động trên) ${CIRCLE}(?: (?:sao cho|biết) góc @ ?@ ?@ ?= ?(\\d+) ?(?:độ|°)?)?|(?:trên|thuộc) ${CIRCLE} @${FREE}`), (sc, [m1, x, v, y, value, m2]) => {
    const m = m1 ?? m2;
    const {c} = ring(sc);
    if (real(sc, m)) return `${m} đã có`;
    const half = /nửa/i.test(`${sc.title} ${c.label}`) || c.of?.f === 'semi';
    const ok = (p: V3) => !half || p[1] > c.center[1] + 0.15 * c.r;
    if (value) {
      const at = (p: V3) => {
        const g = (n: string) => (n === m ? p : P(sc, need(sc, [n])[0]));
        return Math.abs((Math.acos(Math.max(-1, Math.min(1, cosAt(g(x), g(v), g(y))))) * 180) / Math.PI - +value);
      };
      // quét mịn để đúng góc
      let best: V3 | null = null;
      for (let i = 0; i < 7200; i++) {
        const p: V3 = [c.center[0] + c.r * Math.cos((i * Math.PI) / 3600), c.center[1] + c.r * Math.sin((i * Math.PI) / 3600), 0];
        if ((half ? ok(p) : true) && room(sc, p) > 0.05 * c.r && (!best || at(p) < at(best) - 1e-9 || (Math.abs(at(p) - at(best)) < 1e-9 && p[1] > best[1]))) best = p;
      }
      if (!best || at(best) > 0.1) miss(`Không đặt được ${m} để góc bằng ${value}°`);
      define(sc, m, null, best!);
      return `${m} thuộc đường tròn, góc ${x}${v}${y} = ${value}°`;
    }
    onRing(sc, m, ok);
    return `${m} thuộc đường tròn`;
  }],
  // ---- dây
  [rx('(?:qua @ )?dây(?: cung)? ~ vuông góc(?: với)? ~(?: tại @)?'), (sc, [m, c1, d1, a, b, h]) => {
    const [x, y] = need(sc, [a, b]);
    const {o, q, r, c} = ring(sc);
    if (real(sc, c1) && real(sc, d1)) return `Dây ${c1}${d1} đã có`;
    const foot = m ?? h;
    let d = -0.5;
    if (foot && real(sc, foot)) {
      const u = norm(sub(P(sc, y), P(sc, x)));
      const rel = sub(P(sc, real(sc, foot)!), c.center);
      if (Math.abs(cross(u, rel)[2]) > 1e-6 * c.r) miss(`${foot} không nằm trên ${a}${b}`);
      d = dot(rel, u) / c.r;
      if (Math.abs(d) >= 1) miss(`${foot} nằm ngoài đường tròn`);
    }
    const at = {o, q, r, a: x, b: y, d};
    if (foot) make(sc, foot, {k: 'chd', ...at, f: 0});
    make(sc, c1, {k: 'chd', ...at, f: 1});
    make(sc, d1, {k: 'chd', ...at, f: -1});
    link(sc, c1, d1);
    return `Dây ${c1}${d1} vuông góc với ${a}${b}${foot ? ` tại ${foot}` : ''}`;
  }],
  [rx('(?:một )?dây(?: cung)? ~(?: = [^]*$)?'), (sc, [a, b]) => {
    // dây chắn cung 120° ở phía dưới: còn cung lớn phía trên cho các điểm sau
    for (const [n, deg] of [[a, 210], [b, 330]] as const) {
      if (real(sc, n)) continue;
      const {c} = ring(sc);
      const goal: V3 = [c.center[0] + c.r * Math.cos((deg * Math.PI) / 180), c.center[1] + c.r * Math.sin((deg * Math.PI) / 180), 0];
      onRing(sc, n, (p) => room(sc, p) > 0.2 * c.r, (p) => len(sub(p, goal)));
    }
    link(sc, a, b);
    return `Dây ${a}${b}`;
  }],
  [rx('(?:một )?đường tròn tâm @ (?:có )?bán kính (?=\\1|[A-Z]\'? ?\\1)~'), (sc, [o, a, b]) => {
    const [center, at] = need(sc, a === o ? [o, b] : [o, a]);
    Object.assign(sc, addCircleOf(sc, 'cp', [center, at], 0) ?? miss('Không vẽ được đường tròn đó'));
    return `Đường tròn tâm ${o} bán kính ${a}${b}`;
  }],
  [rx('(?:một )?đường tròn (?:tâm @ )?đường kính ~'), (sc, [named, a, b]) => {
    const [x, y] = need(sc, [a, b]);
    const mid: GeoDef = {k: 'seg', a: x, b: y, t: 0.5, fix: true};
    // tâm chưa có tên thì đặt là O (chữ quen dùng) nếu còn trống
    const o = named ? make(sc, named, mid) : (sc.order.find((n) => !n.startsWith('#') && same(P(sc, n), mul(add(P(sc, x), P(sc, y)), 0.5) as V3)) ?? (real(sc, 'O') ? helper(sc, mid, false) : define(sc, 'O', mid).name));
    if (!(sc.circles ?? []).some((c) => same(c.center, P(sc, o)) && onCircle(sc, c, x))) Object.assign(sc, addCircleOf(sc, 'cp', [o, x], 0) ?? miss('Không vẽ được đường tròn đó'));
    else {
      const i = sc.circles!.findIndex((c) => same(c.center, P(sc, o)) && onCircle(sc, c, x));
      sc.circles = [...sc.circles!.filter((_, k) => k !== i), sc.circles![i]];
    }
    return `Đường tròn đường kính ${a}${b}`;
  }],
  [rx('(?:đường thẳng )?~ cắt (?:nửa )?đường tròn(?: đó| tâm @)? tại @ (?:và )?@'), (sc, [a, b, , m, n]) => {
    const [x, y] = need(sc, [a, b]);
    const {o, q, r} = ring(sc);
    make(sc, m, {k: 'lcint', o, q, r, a: x, b: y, deg: 0, w: 1});
    make(sc, n, {k: 'lcint', o, q, r, a: x, b: y, deg: 0, w: 2});
    link(sc, real(sc, m)!, real(sc, n)!);
    return `${a}${b} cắt đường tròn tại ${m}, ${n}`;
  }],
  // "… cắt BC tại N" ngay sau đường tròn vừa dựng
  [rx('cắt(?: các)?((?: (?:(?:đường thẳng|tia) )?[A-Z]\'? ?[A-Z]\'?(?: và)?)+) (?:lần lượt )?(?:tại|ở)(?: (?:điểm )?thứ (?:2|hai))?(?: (?:lần lượt )?là)?((?: (?:và )?(?:[A-Z]\'?)+(?![\\p{L}]))+)'), (sc, [segs, ks]) => {
    const ends = names(segs.replace(/đường thẳng|tia|và/g, ' '));
    const got = names(ks);
    if (ends.length !== 2 * got.length) miss('Số đường và số giao điểm không khớp');
    got.forEach((n, i) => {
      const [x, y] = need(sc, [ends[2 * i], ends[2 * i + 1]]);
      secondHit(sc, n, x, y, true);
    });
    return `Giao với đường tròn: ${got.join(', ')}`;
  }],
  [rx('(?:và )?khác (?:(?:với|điểm) )?@(?: (?:và )?@(?![\\p{L}]))?'), () => ''],
  [rx(`(?:đường thẳng |đoạn |tia )?~ cắt ${CIRCLE}(?: tại)?(?: (?:điểm )?thứ (?:2|hai))?(?: là| tại)? @`), (sc, [a, b, n]) => {
    const [x, y] = need(sc, [a, b]);
    secondHit(sc, n, x, y, /đó/.test('') || (sc.circles?.length ?? 0) > 1);
    return `${a}${b} cắt đường tròn tại ${n}`;
  }],
  [rx(`(?:đường )?phân giác(?: của)? góc @(?: của tam giác(?: [A-Z] ?){3})? cắt ${CIRCLE}(?: tại)?(?: (?:điểm )?thứ (?:2|hai))?(?: là| tại)? ([A-Za-z])`), (sc, [v, k]) => {
    const t = base(sc);
    const a = need(sc, [v])[0];
    if (t.length !== 3 || !t.includes(a)) miss('Cần một tam giác');
    const [b, c] = t.filter((n) => n !== a);
    const {o, q, r} = ring(sc);
    const d = k.toUpperCase();
    make(sc, d, {k: 'rad', o, q, r, mode: 'away', a: b, b: c, p: a, f: 1});
    link(sc, a, d);
    return `Phân giác góc ${v} cắt đường tròn tại ${d}`;
  }],
  [rx('(?:đường tròn(?: tâm @)? )?(?:đường )?kính ~'), () => ''],
  [rx('(?:đường tròn(?: đó| này)? )?(?:nội tiếp )?(?:tâm @ )?tiếp xúc(?: với)?(?: các)? ~ ~ ~ (?:lần lượt )?tại @ ?@ ?@'), (sc, m) => {
    const [i, a, b, c, d, e, f, x, y, z] = m;
    const sides = [[a, b], [c, d], [e, f]].map((p) => need(sc, p));
    const tri = base(sc);
    if (tri.length !== 3) miss('Cần một tam giác');
    const at = sc.circles?.find((k) => k.of?.f === 'in');
    const center = i ? make(sc, i, {k: 'calc', f: 'in', n: tri}) : at ? centerName(sc, at) : helper(sc, {k: 'calc', f: 'in', n: tri}, false);
    const feet = [x, y, z].map((n, k) => make(sc, n, {k: 'foot', p: center, a: sides[k][0], b: sides[k][1]}));
    if (!at) Object.assign(sc, addCircleOf(sc, 'cp', [center, feet[0]], 0) ?? miss('Không vẽ được đường tròn nội tiếp'));
    return `Đường tròn tiếp xúc ba cạnh tại ${x}, ${y}, ${z}`;
  }],
  // ---- trung trực
  [rx('(?:đường )?trung trực(?: của)? ~(?: (?:và )?(?:đường )?trung trực(?: của)? ~)?((?: (?:và )?cắt (?:nhau|~) tại @)*)'), (sc, [a, b, c, d, cuts]) => {
    const [x, y] = need(sc, [a, b]);
    const half = (p: string, q: string) => sc.order.find((n) => !n.startsWith('#') && same(P(sc, n), mul(add(P(sc, p), P(sc, q)), 0.5) as V3)) ?? helper(sc, {k: 'seg', a: p, b: q, t: 0.5, fix: true}, false);
    const says: string[] = [];
    for (const [, u, v, k] of (cuts ?? '').matchAll(/cắt (?:nhau|([A-Z]) ?([A-Z])) tại ([A-Z])/g)) {
      const mid = half(x, y);
      if (!u) {
        const t = base(sc);
        if (t.length !== 3) miss('Cần một tam giác');
        const o = make(sc, k, {k: 'calc', f: 'circum', n: t});
        link(sc, mid, o);
        if (c) link(sc, half(...(need(sc, [c, d]) as [string, string])), o);
      } else if ([u, v].sort().join() === [a, b].sort().join()) {
        make(sc, k, {k: 'seg', a: x, b: y, t: 0.5, fix: true});
      } else {
        const up = helper(sc, {k: 'off', p: mid, a: x, b: y, r: 'perp', s: 1}, false);
        const [p, q] = need(sc, [u, v]);
        const at = make(sc, k, {k: 'inter', a: mid, b: up, c: p, d: q});
        link(sc, mid, at);
      }
      says.push(k);
    }
    if (!says.length) {
      const mid = half(x, y);
      link(sc, helper(sc, {k: 'off', p: mid, a: x, b: y, r: 'perp', s: 0.4}), helper(sc, {k: 'off', p: mid, a: x, b: y, r: 'perp', s: -0.4}));
    }
    return `Trung trực ${a}${b}${says.length ? `: ${says.join(', ')}` : ''}`;
  }],
  // ---- tia đối, điểm trên cạnh
  [rx(`(?:trên )?tia đối(?: của)?(?: tia)? ~ (?:một )?@${SAO}`), (sc, [x, y, m, ...c]) => {
    oppositeRay(sc, x, y, m, c[0] ? c : undefined);
    return `${m} trên tia đối của tia ${x}${y}`;
  }],
  [rx(`@(?: là)? (?:thuộc|trên|nằm trên) tia đối(?: của)?(?: tia)? ~${SAO}`), (sc, [m, x, y, ...c]) => {
    oppositeRay(sc, x, y, m, c[0] ? c : undefined);
    return `${m} trên tia đối của tia ${x}${y}`;
  }],
  [rx(`(?:trên|thuộc) (?:đoạn |cạnh )?~ (?:một )?@${FREE}${SAO}|(?:một )?@${FREE}(?: là)?(?: một)? (?:thuộc|trên|nằm trên|di động trên) (?:đoạn |cạnh )?~${FREE}${SAO}`), (sc, m) => {
    const front = !!m[2];
    const [a, b] = need(sc, front ? [m[0], m[1]] : [m[9], m[10]]);
    const name = front ? m[2] : m[8];
    const c = front ? m.slice(3, 8) : m.slice(11, 16);
    if (c[0]) {
      const text = `${c[0]}${c[1]} = ${c[2] ?? ''} ${c[3]}${c[4]}`;
      const t = ratio(text, name, a, b) ?? miss(`Chưa hiểu điều kiện "${text}"`);
      if (real(sc, name)) return `${name} đã có`;
      define(sc, name, {k: 'seg', a, b, t, fix: true});
      return `${name} thuộc ${a}${b}, ${text.replace('  ', ' ')}`;
    }
    onSegment(sc, name, a, b);
    return `${name} thuộc ${a}${b}`;
  }],
  [rx('(?:một )?@(?: là)?(?: một)? (?:nằm )?(?:ở )?(?:bên )?trong tam giác ((?:[A-Z] ?){3})?'), (sc, [m, tri]) => {
    const t = tri ? need(sc, names(tri)) : base(sc);
    if (real(sc, m)) return `${m} đã có`;
    const w = roomiest(sc, [[0.45, 0.3, 0.25], [0.25, 0.45, 0.3], [0.3, 0.25, 0.45], [0.2, 0.3, 0.5]], (k) => t.reduce((s0, n, i) => add(s0, mul(P(sc, n), k[i])) as V3, [0, 0, 0] as V3));
    define(sc, m, null, t.reduce((s0, n, i) => add(s0, mul(P(sc, n), w[i])) as V3, [0, 0, 0] as V3));
    return `${m} nằm trong tam giác ${t.join('')}`;
  }],
  // ---- hình vuông, tam giác đều ra phía ngoài
  [rx('(?:ra )?(?:ở )?(?:(?:về )?phía ngoài(?: của)?(?: tam giác(?: [A-Z] ?){0,3})? )?(?:(?:các|2|hai) )?(hình vuông|tam giác đều) ((?:[A-Z] ?){3,4}?)(?: (?:và )?((?:[A-Z] ?){3,4}))?'), (sc, [kind, one, two]) => {
    for (const l of [one, two].filter(Boolean)) {
      const list = names(l!);
      if (list.length !== (kind === 'hình vuông' ? 4 : 3)) miss(`Chưa hiểu ${kind} ${list.join('')}`);
      outward(sc, list);
    }
    return `Đã dựng ${kind} ${[one, two].filter(Boolean).join(', ').replace(/ /g, '')} ra phía ngoài`;
  }],
  // ---- đường thẳng qua một điểm cắt hai đường
  [rx('(?:(?:qua|từ) @ )?(?:một )?đường thẳng(?: (?:bất kì|bất kỳ))? cắt (?:đường thẳng )?~ tại @ (?:và )?(?:cắt )?(?:đường thẳng )?~ tại @'), (sc, [p, a, b, m, c, d, n]) => {
    const [x, y, z, t] = need(sc, [a, b, c, d]);
    const at = p ? need(sc, [p])[0] : addedPoints(sc).reverse().find((k) => ![m, n, x, y, z, t].includes(k)) ?? miss('Cần nói đường thẳng đi qua điểm nào');
    if (real(sc, m) && real(sc, n)) return `${m}, ${n} đã có`;
    const good = (s0: number) => {
      const M = add(P(sc, x), mul(sub(P(sc, y), P(sc, x)), s0)) as V3;
      const K = lineIntersect(M, P(sc, at), P(sc, z), P(sc, t));
      return K && between(K, P(sc, z), P(sc, t)) ? M : null;
    };
    const s0 = [0.3, 0.25, 0.7, 0.2, 0.75, 0.4, 0.15, 0.6].find((v) => good(v)) ?? 0.3;
    define(sc, m, {k: 'seg', a: x, b: y, t: s0});
    crossing(sc, n, at, m, z, t);
    link(sc, m, n);
    link(sc, at, m);
    return `Đường qua ${at} cắt ${a}${b} tại ${m}, ${c}${d} tại ${n}`;
  }],
  [rx('(?:(?:qua|từ) @ )?(?:một )?(?:đường thẳng |đường )?(song song|vuông góc)(?: với)? ~(?: tại @)?((?: (?:và )?(?:cắt )?(?:(?:tia )?[A-Z] ?[A-Z](?: [A-Z] ?[A-Z])? (?:lần lượt )?(?:tại|ở) [A-Z](?: (?:và )?[A-Z](?![\\p{L}]))?|tiếp tuyến(?: tại)? [A-Z](?: (?:của )?(?:nửa )?đường tròn)? (?:tại|ở) [A-Z]|(?:nửa )?đường tròn(?: tâm [A-Z]\'?)? (?:tại|ở) [A-Z](?: (?:và )?[A-Z](?![\\p{L}]))?))+)'), (sc, [p, rel, a, b, foot, cuts]) => {
    const [x, y] = need(sc, [a, b]);
    // không nói điểm đi qua: chân "tại K" đã có trên đoạn, hoặc đầu mút đứng trước
    const at = p ? need(sc, [p])[0] : foot && real(sc, foot) ? real(sc, foot)! : rel === 'vuông góc' ? x : miss('Cần nói đường thẳng đi qua điểm nào');
    const dir = rel === 'song song' ? shift(sc, at, x, y, 1, false) : helper(sc, {k: 'off', p: at, a: x, b: y, r: 'perp', s: 1}, false);
    const out: string[] = [];
    const add = (k: string, ends: string[], def: GeoDef | null) => {
      const hit = real(sc, k) ?? (def ? make(sc, k, def) : crossing(sc, k, at, dir, ends[0], ends[1]).name);
      for (const n of [at, ...ends]) link(sc, n, hit);
      out.push(k);
    };
    if (foot && !real(sc, foot)) add(foot, [x], {k: 'inter', a: at, b: dir, c: x, d: y});
    for (const [, t, k] of cuts.matchAll(/tiếp tuyến(?: tại)? ([A-Z]).*? (?:tại|ở) ([A-Z])/g)) {
      const {o} = ring(sc);
      const on = need(sc, [t])[0];
      add(k, [on], {k: 'tanx', o, t: on, c: at, d: dir});
    }
    for (const [, segs, ks] of cuts.matchAll(/((?:[A-Z] ?[A-Z] )+)(?:lần lượt )?(?:tại|ở) ([A-Z](?: (?:và )?[A-Z](?![\p{L}]))?)/gu)) {
      const e = names(segs);
      const k = names(ks);
      if (e.length !== 2 * k.length) miss('Số đường và số giao điểm không khớp');
      k.forEach((n, i) => add(n, need(sc, [e[2 * i], e[2 * i + 1]]), null));
    }
    for (const [, ks] of cuts.matchAll(/đường tròn(?: tâm [A-Z]'?)? (?:tại|ở) ([A-Z](?: (?:và )?[A-Z](?![\p{L}]))?)/gu)) {
      const {o, q, r, c} = ring(sc);
      const got = names(ks);
      const def = (w: 1 | 2): GeoDef => ({k: 'lcint', o, q, r, a: at, b: dir, deg: 0, w});
      // một giao điểm: bỏ điểm đi qua (nếu nó trên đường tròn), lấy giao phía trên (nửa đường tròn)
      const hits = ([1, 2] as const).map((w) => ({w, p: calc(sc, got[0], def(w)) ?? miss('Đường thẳng không cắt đường tròn')}));
      const off = hits.filter((h) => !same(h.p, P(sc, at))).sort((x, y) => y.p[1] - x.p[1]);
      const use = got.length === 2 ? hits : off.slice(0, 1);
      use.forEach(({w}, i) => add(got[i], onCircle(sc, c, at) ? [] : [at], def(w)));
    }
    return `Đường qua ${at} ${rel} với ${a}${b}: ${out.join(', ')}`;
  }],
  // ---- mặt phẳng song song cắt các cạnh tại những điểm có tên
  [rx('(?:mp(?: (?!qua |chứa |song )[^ ]+)? )?(?:(?:qua )?@|chứa ~) (?:và )?song song(?: với)? (?:mp )?((?:[A-Z]\'? ?){2,4}?)(?: (?:và )?(?:song song(?: với)? )?~)?((?: (?:và )?cắt(?: các)? (?:[A-Z]\'? ?[A-Z]\'? (?:và )?)+(?:lần lượt )?tại(?: (?:và )?[A-Z]\'?(?: ?[A-Z]\'?)*)+)+)(?![\\p{L}])'), (sc, [m, p1, p2, one, c, d, cuts]) => {
    const base2 = m ? need(sc, [m]) : need(sc, [p1, p2]);
    const M = base2[0];
    const first = need(sc, names(one));
    const lines: string[][] = c ? [first, need(sc, [c, d])] : first.length >= 3 ? [[first[0], first[1]], [first[0], first[2]]] : [first];
    if (m && lines.length < 2) miss('Cần hai đường hoặc một mặt để xác định mặt phẳng');
    const plane = [M, ...(m ? [] : [base2[1]]), ...lines.map(([u, v]) => shift(sc, M, u, v, 0.25, false))].slice(0, 3);
    const got: string[] = [];
    for (const [, segs, ks] of cuts.matchAll(/cắt(?: các)? ((?:[A-Z]'? ?[A-Z]'? (?:và )?)+)(?:lần lượt )?tại((?: (?:và )?[A-Z]'?(?: ?[A-Z]'?)*)+)/g)) {
      const ends = names(segs);
      const k = names(ks);
      if (ends.length !== 2 * k.length) miss('Số cạnh và số giao điểm không khớp');
      got.push(...k.map((n, i) => {
        const [u, v] = need(sc, [ends[2 * i], ends[2 * i + 1]]);
        return make(sc, n, {k: 'lpl', a: u, b: v, c: plane[0], d: plane[1], e: plane[2]});
      }));
    }
    // viền thiết diện: các đỉnh xếp theo góc quanh tâm, trong mặt phẳng cắt
    const all = [...new Set([...base2.filter((_, i) => i < 2), ...got])];
    const mid = mul(all.map((n) => P(sc, n)).reduce((x, y) => add(x, y) as V3), 1 / all.length) as V3;
    const ex = norm(sub(P(sc, all[0]), mid));
    const ey = norm(cross(cross(sub(P(sc, plane[1]), P(sc, M)), sub(P(sc, plane[2]), P(sc, M))), ex));
    const angle = (n: string) => Math.atan2(dot(sub(P(sc, n), mid), ey), dot(sub(P(sc, n), mid), ex));
    all.sort((x, y) => angle(x) - angle(y));
    if (all.length >= 3) all.forEach((n, i) => link(sc, n, all[(i + 1) % all.length]));
    else link(sc, all[0], all[1]);
    return `Mặt phẳng ${m ? `qua ${m}` : `chứa ${p1}${p2}`} cắt tại ${got.join(', ')}`;
  }],
  // ---- vuông góc hạ xuống
  [rx('(?:hạ )?~ (?:và )?~ (?:cùng )?vuông góc(?: với)? (?:đường thẳng )?~(?: (?:lần lượt )?tại @ (?:và )?@)?'), (sc, [a, h, b, k, c, d]) => {
    const [x, y] = need(sc, [c, d]);
    for (const [p, f] of [[a, h], [b, k]]) link(sc, need(sc, [p])[0], make(sc, f, {k: 'foot', p: need(sc, [p])[0], a: x, b: y}));
    return `${a}${h}, ${b}${k} vuông góc với ${c}${d}`;
  }],
  [rx('(?:hạ )?~ vuông góc(?: với| xuống)? (?:đường thẳng )?~(?: tại @)?'), (sc, [p, h, c, d]) => {
    const from = need(sc, [p])[0];
    const [x, y] = need(sc, [c, d]);
    if (real(sc, h) && Math.abs(dot(sub(P(sc, real(sc, h)!), P(sc, from)), sub(P(sc, y), P(sc, x)))) > 1e-6) miss(`${p}${h} không vuông góc với ${c}${d}`);
    link(sc, from, make(sc, h, {k: 'foot', p: from, a: x, b: y}));
    return `${p}${h} vuông góc với ${c}${d}`;
  }],
  // ---- giao
  [rx('(?:đường thẳng |đoạn |tia )?~ cắt (?:mp|mặt) ?\\(?([A-Z] ?[A-Z] ?[A-Z](?: ?[A-Z])?)\\)? tại @'), (sc, [a, b, pl, k]) => {
    const [x, y] = need(sc, [a, b]);
    const t = need(sc, names(pl));
    make(sc, k, {k: 'lpl', a: x, b: y, c: t[0], d: t[1], e: t[2]});
    link(sc, x, real(sc, k)!);
    link(sc, y, real(sc, k)!);
    return `${k} là giao của ${a}${b} với (${t.join('')})`;
  }],
  [rx('(?:hai )?(?:đường thẳng |đoạn |tia )?~ (?:cắt|và) (?:đường thẳng |đoạn |tia )?~(?: (?:kéo dài )?cắt nhau)? (?:tại|ở) @'), (sc, [a, b, c, d, k]) => {
    const [x, y, z, t] = need(sc, [a, b, c, d]);
    const at = real(sc, k) ?? crossing(sc, k, x, y, z, t).name;
    for (const n of [x, y, z, t]) link(sc, n, at);
    return `${a}${b} cắt ${c}${d} tại ${k}`;
  }],
  // ---- điểm được định nghĩa: "H là …", "M N lần lượt là …"
  [rx("((?:[A-Z]'?(?: và | )?){2,}) ?lần lượt (?:là )?(.+?)(?= (?:đường|đoạn|tia|qua|trên|tỉ số|chứng minh)\\b|$)"), (sc, [list, what]) => {
    const s0 = `${list.trim()} lần lượt ${what}`;
    if (names(list).every((n) => real(sc, n))) return `${names(list).join(', ')} đã có`;
    const r = several({sc, s: s0});
    if (!r || !('scene' in r)) return miss('Chưa hiểu các điểm lần lượt');
    Object.assign(sc, r.scene);
    return r.say;
  }],
  [rx("(?:điểm )?@ (?=(?:là )?(?:trung|trọng|trực|tâm|giao|hình chiếu|chân|đối xứng|chính giữa|nằm giữa))(?:là )?((?:trung điểm|trọng tâm|trực tâm|tâm|giao|hình chiếu|chân đường|đối xứng|nằm giữa).+?)(?=(?: và)? [A-Z]'? (?:là|thuộc|nằm)(?!\\p{L})| (?:và )?(?:đường|đoạn|tia|trên|tỉ số|độ dài|bằng bao|chứng minh)(?!\\p{L})| (?:và )?qua [A-Z]'? (?:một )?(?:đường|dây)| [A-Z]'? ?[A-Z]'? (?:và [A-Z]'? ?[A-Z]'? )?(?:cắt|vuông góc)|$)"), (sc, [n, what]) => {
    const words = what.replace(/ (?:của )?tam giác$/, '').replace(/ và$/, '').replace(/(trung điểm) (?:các |cạnh )+/, '$1 ');
    const had = real(sc, n);
    const p = pointDef(sc, words, n) ?? miss(`Chưa hiểu cách dựng điểm ${n}`);
    if (had && p.def.k === 'seg' && !p.def.fix) {
      if (!between(P(sc, had), P(sc, p.def.a), P(sc, p.def.b))) miss(`Trên hình đã có điểm ${n}`);
      return `${n} đã có`;
    }
    if (had) {
      const at = calc(sc, n, p.def);
      if (!at || !same(at, P(sc, had))) miss(`Trên hình đã có điểm ${n}`);
      return `${n} đã có`;
    }
    const r = define(sc, n, p.def);
    const chosen = /trung điểm/.test(words) && !names(words).length ? ' (cạnh tự chọn)' : '';
    return `${n} ${p.say}${r.merged ? `: ${r.merged}` : chosen}`;
  }],
];

/** đầu mút f>0 của tiếp tuyến tại a hướng lên trên */
function upward(sc: GeoScene, a: string, f: number): number {
  const {c} = ring(sc);
  return (P(sc, need(sc, [a])[0])[0] - c.center[0] >= 0 ? 1 : -1) * f;
}
/** "tiếp tuyến Ax By" (không nói tên: tại hai đầu đường kính), cùng phía */
function tangentRays(sc: GeoScene, a?: string, x?: string, b?: string, y?: string): string {
  if (!a) {
    const d = diameter(sc, mainCircle(sc)) ?? miss('Cần nói tiếp tuyến tại điểm nào');
    [a, b] = d;
  }
  const ends: string[] = [];
  for (const [p, ray] of b ? [[a, x], [b, y]] : [[a, x]]) {
    const at = need(sc, [p!])[0];
    const nm = ray?.toUpperCase();
    const end = nm ? tangentPoint(sc, nm, at, upward(sc, at, 1.6)) : helper(sc, {k: 'tanpt', ...tail(sc), t: at, f: upward(sc, at, 1.6)});
    link(sc, at, end);
    ends.push(nm ? `${p}${ray!.toLowerCase()}` : `tại ${p}`);
  }
  return `Tiếp tuyến ${ends.join(', ')}`;
}
const tail = (sc: GeoScene) => {
  const {o, q, r} = ring(sc);
  return {o, q, r};
};

/** K nằm trên đoạn ab (đã biết thẳng hàng) */
const between = (k: V3, a: V3, b: V3) => dot(sub(k, a), sub(k, b)) <= 1e-9;

/** chữ máy nghe làm lẫn tên điểm: "CAO" → cao, "mc" → MC */
function fixNames(sc: GeoScene, s: string): string {
  return s
    .replace(/(?<![\p{L}\d'])CAO(?![\p{L}\d'])/gu, 'cao')
    // "ba đường cao" bị viết thành tên đoạn BA
    .replace(/(?<![\p{L}\d'])BA(?= (?:đường|điểm|cát|tiếp|đỉnh|cạnh|hình|tam))/gu, 'ba')
    .replace(/(?<!\p{L})(?:bất kì|bất kỳ|tùy ý|cố định|thay đổi|di động|di chuyển)(?!\p{L}) ?/gu, '')
    // nhãn câu "a" dính sau đoạn cuối
    .replace(/(?<=[A-Z]'? ?[A-Z]'?) [Aa]$/, '')
    .replace(/(?<![\p{L}'])([a-z])([a-z])(?![\p{L}'])/gu, (w, a: string, b: string) =>
      !/^(?:ba|ta|ra|to|co|do|xa|la|no|cm|dm|mm|mp|xy|bo|so|ca)$/.test(w) && (real(sc, a.toUpperCase()) || real(sc, b.toUpperCase())) ? w.toUpperCase() : w,
    );
}
/** câu hỏi dính sau bước dựng: không vẽ hộ */
const QUESTION = /(?<!\p{L})(?:tỉ số|tỷ số|độ dài|chứng minh|tính|bằng bao nhiêu|là (?:tam giác|hình|tứ giác) gì)(?!\p{L}).*$/u;

/** đọc lần lượt mọi việc trong câu; `rest` = chữ không hiểu được, `count` = số việc đã làm */
function steps(src: GeoScene, text: string): {scene: GeoScene; says: string[]; missed: string[]; rest: string[]; count: number} {
  let sc = src;
  let s = fixNames(src, text).replace(QUESTION, '').trim();
  const says: string[] = [];
  const missed: string[] = [];
  const rest: string[] = [];
  let count = 0;
  while (s) {
    let used = '';
    for (const [re, act] of sc.dim === 2 || SOLID_OK.test(s) ? RULES : []) {
      const m = re.exec(s);
      if (!m) continue;
      const next = clone(sc);
      try {
        const say = act(next, m.slice(1));
        sc = next;
        if (say) {
          says.push(say);
          count++;
        }
      } catch (e) {
        if (!(e instanceof Miss)) throw e;
        missed.push(e.message);
      }
      used = m[0];
      break;
    }
    if (!used) {
      used = s.split(' ')[0];
      // chữ cái lẻ của điểm đã có: nhãn câu / chữ lặp ("tại DA")
      if (!(/^[A-Za-z]'?$/.test(used) && (real(sc, used.toUpperCase()) || used === 'a'))) rest.push(used);
    }
    s = s.slice(used.length).trim();
  }
  return {scene: sc, says, missed, rest, count};
}
/** việc áp được cả cho hình khối: điểm trên cạnh, giao, điểm định nghĩa, hạ vuông góc */
const SOLID_OK = /^(?:và |rồi )?(?:trên|thuộc|đường thẳng [A-Z]|đoạn |tia |[A-Z]'? ?[A-Z]'? |[A-Z]'? (?:và|[A-Z])|[A-Z]'? (?:là|thuộc|nằm|trên)|(?:các |hai )?đường cao|điểm |mp |qua )/u;

/** `text` là MỘT lệnh, tên điểm đã viết hoa chuẩn. null = không phải lệnh hình học. */
export function geoOrder(sc: GeoScene, text: string): GeoStep | null {
  const s = clean(text);
  // điều kiện của hình ("AB nhỏ hơn AC") không phải lệnh thu phóng
  if (!s || NOT_ORDER.test(s) || /^[A-Z]{2} (?:nhỏ|lớn|bé) hơn [A-Z]{2}$/i.test(s)) return null;
  // câu đề nhiều việc: chỉ nhận khi đọc hết được; không thì để đường hiểu từng lệnh trước
  const read = steps(sc, s);
  const step = (): GeoStep => ({scene: read.scene, say: [...read.says, ...read.missed, ...(read.rest.some((w) => !/^(?:từ|qua|với|và|ở|tại|đến)$/u.test(w)) ? [`Chưa làm được: ${read.rest.join(' ')}`] : [])].join(', ')});
  if (read.count && !read.rest.length && !read.missed.length) return step();
  const one = !read.count && read.missed.length && /cung (?:lớn|nhỏ)/.test(s) ? null : single(sc, s, text);
  if (one && !('miss' in one)) return one;
  // làm được một phần: chỉ khi phần thừa không phải số đo của đề ("dây AB dài 8 cm")
  if (read.count && read.rest.length <= 4 * read.count && !/\d|(?<!\p{L})dài(?!\p{L})/u.test(read.rest.join(' '))) return step();
  return one ?? (read.missed.length ? {miss: read.missed[0]} : null);
}

function single(sc: GeoScene, s: string, text: string): GeoStep | null {
  if (!s.split(' ').every(known)) return null;
  // "tam giác ABC" trơn là lời nêu hình, phải có động từ mới vẽ
  if (/^(?:tam|tứ) giác(?: (?:[A-Z]'? ?){3,4})?$/.test(s) && !COMMAND.test(text.replace(/^\s*cho\s/i, ''))) return null;
  try {
    // "xóa hết phần vẽ thêm" (chữ "thêm", "điểm" đã bị lược khi chuẩn hóa nên xét lời gốc)
    if (/^\s*(?:xóa|xoá|bỏ) (?:hết |tất cả |toàn bộ )?(?:(?:các|những) )?(?:(?:điểm|đường|nét) (?:vừa |mới |vẽ )thêm|phần (?:vẽ |vừa |mới )?thêm)\s*$/iu.test(text)) return reset({sc, s});
    const given = name(sc, s);
    const r = run(given.sc, given.s, /^\s*(?:cho|sửa|đổi|chỉnh)\s/iu.test(text));
    if (!r || !given.made.length) return r;
    return 'scene' in r ? {...r, say: `${given.made.join(', ')}; ${r.say}`} : r;
  } catch (e) {
    // không tên điểm, không động từ lệnh ("đường cao này"): lời nói với lớp, không báo thiếu
    if (!(e instanceof Miss)) throw e;
    // "chưa hiểu" chỉ khi vừa có động từ lệnh vừa có tên điểm
    const [named, verb] = [names(s).length > 0, COMMAND.test(text)];
    return (e.message.startsWith(UNSURE) ? named && verb : named || verb) ? {miss: e.message} : null;
  }
}

/** "hai hình bình hành ABCD và ABEF không cùng nằm trong một mặt phẳng": chung cạnh đầu, hai mặt dựng lệch nhau */
export function twoParallelograms(first: string, second: string): GeoScene {
  const [a, b, c, d] = names(first);
  const [x, y, e, f] = names(second);
  if (x !== a || y !== b || !d || !f || new Set([a, b, c, d, e, f]).size !== 6) throw new Error('Cần hai hình bình hành chung cạnh, ví dụ ABCD và ABEF');
  const pts: Record<string, V3> = {[a]: [0, 0, 0], [b]: [4, 0, 0], [d]: [1, 0, 2.2], [f]: [0.8, 2.6, 0]};
  const defs: Record<string, GeoDef> = {[c]: {k: 'trans', p: d, a, b}, [e]: {k: 'trans', p: f, a, b}};
  const order = [a, b, c, d, e, f];
  const faces = [[a, b, c, d], [a, b, e, f]];
  return applyDefs({
    dim: 3,
    title: `Hình bình hành ${first} và ${second}`,
    pts: {...pts, [c]: [0, 0, 0], [e]: [0, 0, 0]},
    order,
    edges: [[a, b], [b, c], [c, d], [d, a], [b, e], [e, f], [f, a]],
    aux: [],
    faces,
    marks: [],
    polys: faces.map((q) => ({names: q, part: 0})),
    merged: {},
    mergedPart: {},
    ptPart: Object.fromEntries(order.map((n) => [n, 0])),
    parts: [{label: '', text: ''}],
    view: {k: 60, bx: 0, by: 0},
    notes: [],
    ignored: [],
    defs,
  });
}
