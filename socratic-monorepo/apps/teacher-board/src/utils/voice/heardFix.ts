/**
 * Chữ máy nhận giọng nghe được → chữ đúng như thầy cô đọc. Chỉ dùng cho LỜI NÓI, không đụng tới đề gõ hay viết tay.
 *
 * Quy tắc rút từ chữ thật của Google (Chrome nghe đề đọc thành tiếng, xem `heardGoogle.fixture.ts`): không có dấu câu,
 * dính chỉ số với số đo ("f16n f28n"), nhầm "g" thành "d / dê / dây", và thay thuật ngữ bằng từ thường gần âm ("đá siêng").
 * Chỉ sửa khi lời đứng quanh cho biết chắc; còn lại để nguyên cho thầy cô thấy máy đã nghe gì.
 */
import {fold} from './viNumber';

/** âm gần giống nhau về một dạng: x = s, tr = ch, d = gi = r, bỏ thanh, n = ng = nh, t = c = ch ở cuối */
const soundOf = (word: string): string => {
  const hard = /^đ/i.test(word);
  let w = fold(word).replace(/^tr/, 'ch').replace(/^x/, 's').replace(/^(?:gi(?=[aeiouy])|r)/, 'd').replace(/^(?:k|qu?)/, 'c').replace(/y/g, 'i');
  if (hard) w = `đ${w.slice(1)}`;
  return w.replace(/(?:ng|nh)$/, 'n').replace(/(?:ch|c|t)$/, 't');
};
/** thuật ngữ từ hai âm tiết trở lên: trùng âm cả cụm thì gần như chắc là nó */
const TERMS = [
  'số đo cung', 'số đo góc', 'ném xiên', 'đá xiên', 'ném ngang', 'rơi tự do', 'mặt phẳng nghiêng', 'góc nghiêng', 'ma sát trượt', 'hệ số ma sát', 'ròng rọc', 'đòn bẩy', 'bập bênh', 'con lắc đơn', 'con lắc lò xo', 'lò xo', 'độ cứng', 'biên độ', 'chu kì', 'tần số', 'dao động điều hòa',
  'nhanh dần đều', 'chậm dần đều', 'hãm phanh', 'vận tốc', 'gia tốc', 'trọng trường', 'bước sóng', 'khoảng vân', 'giao thoa', 'thấu kính hội tụ', 'thấu kính phân kì', 'tiêu cự', 'chiết suất', 'khúc xạ', 'phản xạ', 'gương phẳng', 'lăng kính',
  'mắc nối tiếp', 'mắc song song', 'điện trở', 'biến trở', 'hiệu điện thế', 'cường độ dòng điện', 'suất điện động', 'điện tích', 'điện dung', 'tụ điện', 'cuộn cảm', 'cuộn dây', 'từ trường', 'cảm ứng từ', 'máy biến áp',
  'nhiệt dung riêng', 'nhiệt lượng kế', 'khối lượng riêng', 'xi lanh', 'đẳng nhiệt', 'phóng xạ', 'chu kì bán rã', 'nồng độ', 'kết tủa', 'điện phân', 'dung dịch', 'nhiễm sắc thể', 'kiểu hình', 'dị hợp', 'đồng hợp', 'thuần chủng', 'tự thụ phấn', 'trội hoàn toàn', 'hoán vị', 'chuỗi thức ăn', 'lưới thức ăn', 'châu chấu', 'quần thể',
].map((t) => ({t, n: t.split(' ').length, key: t.split(' ').map(soundOf).join(' ')})).sort((a, b) => b.n - a.n);

function nearSound(s: string): string {
  const w = s.split(' ');
  const key = w.map((x) => soundOf(x.replace(/[^\p{L}]+$/u, '')));
  for (let i = 0; i < w.length; i++) {
    const hit = TERMS.find((q) => key.slice(i, i + q.n).join(' ') === q.key);
    if (!hit) continue;
    const said = w.slice(i, i + hit.n).join(' ');
    // chỉ thay khi khác cả lúc bỏ hoa thường; giữ dấu câu dính ở từ cuối
    const tail = /[^\p{L}]*$/u.exec(said)![0];
    if (said.slice(0, said.length - tail.length).toLowerCase() !== hit.t) w.splice(i, hit.n, ...(hit.t + tail).split(' '));
    i += hit.n - 1;
  }
  return w.join(' ');
}

/** [chữ nghe được, chữ đúng]: những chỗ Google nghe nhầm mà quy tắc gần âm không bắt được */
const HEARD: [RegExp, string][] = [
  [/(?<!\p{L})(?:thái|thả|thải|thà|tả) (?:cho|chơi|rời|dơi) tự do/giu, 'thả rơi tự do'],
  [/(?<!\p{L})(?:bật|bờ|bập|bấp|bậc) (?:bên|bềnh|bệnh)(?!\p{L})/giu, 'bập bênh'],
  [/(?<!\p{L})bật (?=(?:một|hai|ba|\d) (?:có )?khối lượng)/giu, 'vật '],
  [/(?<!\p{L})(?:trời|rồi|dời|giời) (?:ca|ga)(?= (?:chuyển động|chạy|nhanh))/giu, 'rời ga'],
  [/(?<!\p{L})(?:bốn|bồ|bó|bộ) (?=nhóm máu [^.]{0,12}mẹ)/giu, 'bố '],
  [/(?<=công thức )(?:louis|lu ít|lơ uýt|liu ít)(?!\p{L})/giu, 'Lewis'],
  [/(?<=(?:của|chất|phân tử) )(?:tôi luôn|tô luôn|tô lu en|to lu en)(?!\p{L})/giu, 'toluene'],
  [/(?<!\p{L})(?:a ?mô ?nít|amonit|am mô ni ắc|a mô ni ác)(?!\p{L})/giu, 'ammonia'],
  [/(?<!\p{L})(?:ngân hàng|en hát|n h) ?(?:3|ba)(?!\p{L})/giu, 'NH3'],
  [/(?<!\p{L})(?:axit|acid) clo(?= (?:dư|loãng|đặc|nồng)| ?(?:$|[.,]))/giu, 'hydrochloric acid'],
  [/số chị (?=(?:của )?(?:ampe|vôn))/giu, 'số chỉ '],
];

const SEC = '(?:giây|dây|s|sờ)(?!\\p{L})';
const UNITS: [RegExp, string][] = [
  [/(?<=\d)\s*(?:newton|n)(?![\p{L}\d])(?! ?(?:=|bằng))/giu, ' N'],
  // "15 m một giây", "9,8m s", "10 m sờ": gạch chéo bị nghe thành "một" hoặc mất hẳn
  [new RegExp(`(?<=\\d)\\s*(?:m|mét)\\s*(?:\\/|trên|một|1)?\\s*${SEC}\\s*(?:²|bình phương|bình(?!\\p{L})|2(?![\\d,]))`, 'giu'), ' m/s²'],
  [new RegExp(`(?<=\\d)\\s*(?:m|mét)\\s*(?:trên|một|1)\\s*${SEC}`, 'giu'), ' m/s'],
  [/(?<=\d)\s*(?:m|mét) (?:s|sờ)(?!\p{L})/giu, ' m/s'],
  [/(?<=\d)\s*(?:km|ki ?lô ?mét)\s*(?:trên|một|1)\s*(?:giờ|h)(?!\p{L})/giu, ' km/h'],
  // gọi tên đại lượng rồi thì biết đơn vị phải là gì, dù phần cuối bị nuốt
  [/(gia tốc (?:trọng trường|rơi tự do)[^\d.]{0,14}\d+(?:[.,]\d+)?)\s*m\/s(?![²\d])/giu, '$1 m/s²'],
  [/(khối lượng riêng[^\d.]{0,24}\d+(?:[.,]\d+)*)\s*kg(?!\s*(?:\/|trên|một))(?: (?:mời|mới|m)(?!\p{L}))?(?: khối(?!\p{L}))?/giu, '$1 kg/m³'],
  [/((?<!\p{L})thể tích[^\d.]{0,16}\d+(?:[.,]\d+)?)\s*(cm|dm|m)(?!\s*(?:khối|vuông|[³²/\d^])|\p{L})/giu, '$1 $2³'],
  [/(độ cứng[^\d.]{0,14}\d+(?:[.,]\d+)?)\s*(?:n|niu ?tơn) (?:trên |một |1 )?(?:mét|m|phút)(?!\p{L})/giu, '$1 N/m'],
  [/(?<=\d)\s*(?:micr[oô]|mi ?cờ ?r[oô]|mi ?cr[oô])\s?(?:fara(?:day|đây)?|pha ?ra)(?!\p{L})/giu, ' µF'],
  [/(?<=\d)\s*(?:micr[oô]|mi ?cờ ?r[oô]|mi ?cr[oô])\s?(?:c[uô] ?l[ôo]ng?|coulomb|c)(?!\p{L})/giu, ' µC'],
  [/(điện trở trong(?: là| bằng| r)?) (?:một|1)(?!\s*(?:ôm|ohm|Ω|[,.]?\d)|\p{L})/giu, '$1 1 ôm'],
  [/(\d)\s*v\s*(\d+(?:,\d+)?)\s*w(?!\p{L})/giu, '$1 V $2 W'],
];
/** "lấy g = 10 m/s²": chữ g đứng một mình bị nghe thành d, dê, dây… */
const GRAVITY = /(?<!\p{L})(lấy|cho|với) (?:g|d|dê|dề|dây|gờ|ghê|gi|gì|rê|giê|di|dy|j|z)\s*(?:=|bằng|là)?\s*(10|9[.,]8\d?)(?![\d,.]\d)(?:\s*(?:m|mét)\s*(?:\/|trên|một|1)?\s*(?:s|sờ|giây|dây)(?!\p{L})\s*(?:²|bình phương|bình(?!\p{L})|2(?![\d,]))?|(?=\s*(?:$|[.,;?]|tính|hỏi|tìm|xác định|bỏ qua)))/giu;

/** "f16n f28n", "r14 r26 r312": chỉ số dính số đo. Chỉ tách khi đủ một dãy cùng chữ, chỉ số chạy 1, 2, (3). */
function splitIndexes(s: string): string {
  const tokens = [...s.matchAll(/(?<![\p{L}\d])([rfmqvdiuclen])([1-4])(\d*(?:,\d+)?)(?![\d,]\d)/giu)];
  const good = new Set<string>();
  for (const c of new Set(tokens.map((m) => m[1].toLowerCase()))) {
    const mine = tokens.filter((m) => m[1].toLowerCase() === c);
    const idx = [...new Set(mine.map((m) => +m[2]))].sort();
    if (idx.length > 1 && idx.every((v, k) => v === k + 1) && mine.some((m) => m[3])) good.add(c);
  }
  return s.replace(/(?<![\p{L}\d])([rfmqvdiuclen])([1-4])([1-9]\d*(?:,\d+)?|0,\d+)\s*(ôm|ohm|Ω|n(?!\p{L}))?/giu, (all, c: string, i: string, v: string, u?: string) => {
    if (!good.has(c.toLowerCase())) return all;
    const unit = u ?? (/r/i.test(c) ? 'ôm' : '');
    return `${/[rfq]/i.test(c) ? c.toUpperCase().replace('Q', 'q') : c}${i} = ${v}${unit ? ` ${/^n$/i.test(unit) ? 'N' : unit}` : ''}${u ? '' : ' '}`;
  });
}

/** Google không ghi dấu câu: câu hỏi và lời "lấy g" tách khỏi phần tả tình huống */
const ASK = /(?<![.,;:?!])(?<!(?:^|\s)(?:hãy|để|và|đặc|giới|từ|quán|thuộc|tuyến|hoạt|lưỡng|cách|câu|hình|vừa|được|đã|em|cô|thầy|ta|mình|cần|phải|muốn|có thể|yêu cầu)) (?=(?:tính(?! (?:chất|từ|cảm|dẫn|theo|trạng|bằng))|hỏi|tìm|xác định|vẽ|viết|nêu|vì sao|tại sao|lấy g)(?!\p{L}))/giu;
function sentences(s: string): string {
  let out = s.replace(ASK, (gap, at: number) => (s.slice(0, at).split(' ').length >= 6 ? '. ' : gap));
  if (/\. (?:vì sao|tại sao|hỏi)(?!\p{L})[^.?]*$/iu.test(out)) out += '?';
  return out;
}

export function fixHeard(text: string): string {
  let s = text.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!s) return s;
  for (const [re, to] of HEARD) s = s.replace(re, to);
  s = nearSound(s).replace(GRAVITY, '$1 g = $2 m/s² ');
  for (const [re, to] of UNITS) s = s.replace(re, to);
  return sentences(splitIndexes(s)).replace(/\s+/g, ' ').trim();
}
