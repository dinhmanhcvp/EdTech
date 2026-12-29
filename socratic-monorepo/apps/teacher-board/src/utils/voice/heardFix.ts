/**
 * Chữ máy nhận giọng nghe được → chữ đúng như thầy cô đọc. Chỉ dùng cho LỜI NÓI, không đụng tới đề gõ hay viết tay.
 *
 * Quy tắc rút từ chữ thật của Google (Chrome nghe đề đọc thành tiếng, xem `heardGoogle.fixture.ts`): không có dấu câu,
 * dính chỉ số với số đo ("f16n f28n"), nhầm "g" thành "d / dê / dây", và thay thuật ngữ bằng từ thường gần âm ("đá siêng").
 * Chỉ sửa khi lời đứng quanh cho biết chắc; còn lại để nguyên cho thầy cô thấy máy đã nghe gì.
 */
import {fold, parseNumberAt} from './viNumber';

/** âm gần giống nhau về một dạng: x = s, tr = ch, d = gi = r, bỏ thanh, n = ng = nh, t = c = ch ở cuối */
const soundOf = (word: string): string => {
  const hard = /^đ/i.test(word);
  let w = fold(word).replace(/^tr/, 'ch').replace(/^x/, 's').replace(/^(?:gi(?=[aeiouy])|r)/, 'd').replace(/^(?:k|qu?)/, 'c').replace(/y/g, 'i');
  if (hard) w = `đ${w.slice(1)}`;
  return w.replace(/(?:ng|nh)$/, 'n').replace(/(?:ch|c|t)$/, 't');
};
/** khóa gần âm của một cụm từ: hai cụm nghe giống nhau thì cùng khóa (so lời nghe được với tên vật, nhãn thanh trượt) */
export const soundKey = (words: string): string =>
  words.normalize('NFC').split(/\s+/).map((w) => soundOf(w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))).filter(Boolean).join(' ');
/** thuật ngữ từ hai âm tiết trở lên: trùng âm cả cụm thì gần như chắc là nó */
const TERMS = [
  'số đo cung', 'số đo góc', 'ném xiên', 'đá xiên', 'ném ngang', 'rơi tự do', 'mặt phẳng nghiêng', 'góc nghiêng', 'ma sát trượt', 'hệ số ma sát', 'ròng rọc', 'đòn bẩy', 'bập bênh', 'con lắc đơn', 'con lắc lò xo', 'lò xo', 'độ cứng', 'biên độ', 'chu kì', 'tần số', 'dao động điều hòa',
  'nhanh dần đều', 'chậm dần đều', 'hãm phanh', 'vận tốc', 'gia tốc', 'trọng trường', 'bước sóng', 'khoảng vân', 'giao thoa', 'thấu kính hội tụ', 'thấu kính phân kì', 'tiêu cự', 'chiết suất', 'khúc xạ', 'phản xạ', 'gương phẳng', 'lăng kính',
  'mắc nối tiếp', 'mắc song song', 'điện trở', 'biến trở', 'hiệu điện thế', 'cường độ dòng điện', 'suất điện động', 'điện tích', 'điện dung', 'tụ điện', 'cuộn cảm', 'cuộn dây', 'từ trường', 'cảm ứng từ', 'máy biến áp',
  'nhiệt dung riêng', 'nhiệt lượng kế', 'khối lượng riêng', 'xi lanh', 'đẳng nhiệt', 'phóng xạ', 'chu kì bán rã', 'nồng độ', 'kết tủa', 'điện phân', 'dung dịch', 'nhiễm sắc thể', 'kiểu hình', 'dị hợp', 'đồng hợp', 'thuần chủng', 'tự thụ phấn', 'trội hoàn toàn', 'hoán vị', 'chuỗi thức ăn', 'lưới thức ăn', 'châu chấu', 'quần thể', 'thấu kính',
].map((t) => ({t, n: t.split(' ').length, key: soundKey(t)})).sort((a, b) => b.n - a.n);

function nearSound(s: string): string {
  const w = s.split(' ');
  const key = w.map(soundKey);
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
  // tên điểm đọc rời bị ghép thành từ: chỉ sửa khi đứng đúng chỗ của một tên điểm
  [/(?<=(?<!\p{L})(?:qua|điểm) )đê(?= (?:kẻ|kể|vẽ|dựng)(?!\p{L}))/giu, 'D'],
  [/(?<=(?<!\p{L})(?:mà|thành) (?:là )?)bê ?đê(?!\p{L})/giu, 'BD'],
  [/(?<=(?<!\p{L})điểm )hát(?= (?:thành|là)(?!\p{L}))/giu, 'H'],
  [/(?<=(?<!\p{L})gọi )đi(?= là (?:giao|trung|trọng|trực|tâm|hình chiếu)(?!\p{L}))/giu, 'I'],
  [/(?<!\p{L})(?:kẻ|kể) ?(?:có h|oh)(?= vuông góc)/giu, 'kẻ OH'],
  [/(?<!\p{L})(?:kể|để|thể|kẽ)(?= (?:tiếp tuyến|dây cung|đường (?:cao|thẳng|kính|chéo|vuông|trung|phân|song)|phần giác)(?!\p{L}))/giu, 'kẻ'],
  [/(?<!\p{L})phần giác(?= (?:góc|của)(?!\p{L}))/giu, 'phân giác'],
  [/(?<=hình )thôi(?= (?:\p{Lu}{4}|a b c d)(?!\p{L}))/giu, 'thoi'],
  [/(?<=cái vừa )(?:vé|vế)(?!\p{L})/giu, 'vẽ'],
  [/(?<=(?:^|(?<!\p{L})(?:rồi|à|ừ) ))say rồi(?= (?:vẽ|làm|giảm|tăng|$)|$)|(?<!\p{L})say rồi(?=[.,]? (?:vẽ|làm) lại(?!\p{L}))/giu, 'sai rồi'],
  [/^hoàn (?:tất|tắc)(?=$| đi$| lại$)/giu, 'hoàn tác'],
  [/(?<=(?<!\p{L})đường )tao(?!\p{L})/giu, 'cao'],
  // "cho góc A 60 độ": chữ "bằng" bị nuốt
  [/(?<=(?<!\p{L})(?:cho|đổi|sửa|để|vẽ) góc \p{L}{1,3}) (?=\d+(?:,\d+)? ?(?:độ(?!\p{L})|°))/giu, ' bằng '],
  [/(?<=(?<!\p{L})(?:bỏ|hệ số) )mà s[áắ]t(?!\p{L})/giu, 'ma sát'],
  [/(?<=\d ?)(?:dặm (?:mic|ml|lít)|dặm ?\/ ?lít|phạm lil|mi li ?lít)(?!\p{L})/giu, ' ml'],
  [/micr[oô] ?phù (?:lông|long)(?!\p{L})/giu, 'micro cu lông'],
  [/^làm (?:cho (?:thầy|cô|mình) )?(?:cái |một )*(?=(?:hình (?:vuông|chữ|thoi|bình|thang|chóp|lập|hộp|lăng|tròn)|tam giác|đường tròn)(?!\p{L}))/giu, 'vẽ '],
  [/(?<!\p{L})(?:lò|lộc) sau(?!\p{L})/giu, 'lò xo'],
  [/(?<!\p{L})vì(?= thứ (?:nhất|hai|ba)(?!\p{L}))/giu, 'bi'],
  [/^(?:dượng|tưởng)(?= (?:giúp|giùm|dùm|hộ|cho) (?:thầy|cô|em|mình)(?!\p{L}))/giu, 'dựng'],
  [/(?<!\p{L})mới phẩy(?=$| (?:nha|nhé|đó|chứ)(?!\p{L}))/giu, 'mới phải'],
  [/(?<=tần số [^.]{0,24}\d ?)hết(?!\p{L})/giu, 'héc'],
  [/(?<!\p{L})dây (?:giày|giầy|dày) (?:ra|gia|da)(?!\p{L})/giu, 'dây dài ra'],
  [/^(?:nồi|núi|nội) (?:(?:ép|ét|s) )?(?=với (?:tâm|điểm|trung điểm|đỉnh|\p{Lu}(?!\p{L})))/giu, 'nối S '],
  [/(?<=cạnh \p{Lu}{2} [^.]{0,24})cho nên (?:mới|mười)(?= đi$| nhé$|$)/giu, 'cho lên 10'],
  [/(?<=(?:xóa|xoá) (?:hết|sạch|hình|bảng|đi)[^.]{0,16}) (?:rồi )?(?:vẽ|làm) lại(?: đi| nhé)?$/giu, ''],
  // "cạnh đáy là 6, còn đường cao là 4"
  [/(?<=\d ?(?:cm|m)? ?)con (?=đường|cạnh|góc|chiều)/giu, 'còn '],
  // "từ trên cao 20 m", "cao 4 cm"
  [/(?<!\p{L})(?:tao|tàu)(?= \d+(?:,\d+)? ?(?:cm|m|mét|phân|xen ti mét)(?!\p{L}))/giu, 'cao'],
  [/(?<=\d )đô(?=$| (?:chứ|thôi|nhé|nha|lận)(?!\p{L}))/giu, 'độ'],
];
/** "bốn chục", "một trăm hai chục", "trăm rưỡi" → chữ số */
const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const ONE = `(?:${DIGITS.slice(1).join('|')}|\\d)`;
const digit = (w?: string) => (w ? (/\d/.test(w) ? Number(w) : DIGITS.indexOf(w.toLowerCase())) : 0);
const tens = (s: string) =>
  s
    .replace(new RegExp(`(?<![\\p{L}\\d])(?:(${ONE}) trăm )?(${ONE}) chục(?!\\p{L})`, 'giu'), (_m, h: string | undefined, t: string) => String(digit(h) * 100 + digit(t) * 10))
    .replace(new RegExp(`(?<![\\p{L}\\d])(?:(${ONE}) )?trăm rưỡi(?!\\p{L})`, 'giu'), (_m, h?: string) => String((digit(h) || 1) * 100 + 50))
    // "hai lăm" = 25, "một trăm ba mốt" = 131; sau "phẩy", "nghìn" thì để bộ đọc số lo
    .replace(new RegExp(`(?<![\\p{L}\\d])(?<!(?:trăm|nghìn|ngàn|triệu|phẩy|chấm|lẻ|linh)\\s)(?:(${ONE}) trăm )?(${ONE}) (lăm|mốt)(?!\\p{L})`, 'giu'), (_m, h: string | undefined, t: string, u: string) => String(digit(h) * 100 + digit(t) * 10 + (/^l/iu.test(u) ? 5 : 1)))
    .replace(/(?<!\p{L})nửa (?=lít(?!\p{L}))/giu, '0,5 ');

/** "sáu mươi độ", "không phẩy một", "mười lăm phân" → chữ số như Chrome thường ghi; số một chữ ("hai vật", "năm nay") để nguyên */
const WORDS = /(?<!\p{L}|(?:phần|nghìn|ngàn|triệu|một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười|mươi|trăm|linh|lẻ) )(?:(?:không|một|mốt|hai|ba|bốn|tư|năm|lăm|sáu|bảy|tám|chín|mười|mươi|trăm|linh|lẻ|phẩy)(?!\p{L}) ?)+/giu;
const digits = (s: string) =>
  s.replace(WORDS, (run) => {
    const w = run.trim().split(' ');
    const n = /mười|mươi|phẩy/iu.test(run) ? parseNumberAt(w.map(fold), 0) : null;
    return n?.end === w.length ? String(n.value).replace('.', ',') + (run.endsWith(' ') ? ' ' : '') : run;
  });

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
  [/(\d)\s*w(?!\p{L})/gu, '$1 W'],
  [/(?<=\d)\s*[áa]t ?m[ốô]t ?phe(?!\p{L})/giu, ' atm'],
  [/(\d ?(?:newton|n|kg|cm|m|phân|độ|giây|phút|lít|atm|v|a)) lần$/giu, '$1 lận'],
  [/(?<=(?<!\p{L})(?:một|hai|ba|bốn|năm|lăm|sáu|bảy|tám|chín|mười|mươi) )phân(?=$|[.,]| (?:lận|thôi|cơ|chứ|đó|nhé|nha)(?!\p{L}))/giu, 'cm'],
  // "50 phân" = 50 cm
  [/(\d) phân(?=$|[.,]|\s+(?:chứ|thôi|nhé|nha|đi|là|và|trước|sau|so|từ|đến|tới|cách|thì|mới|cơ|có|đặt|trong|nữa|lận|đó|vuông góc|khối lượng|vận tốc)(?!\p{L}))/giu, '$1 cm'],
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

/**
 * Lệnh ngắn: động từ hay bị nghe nhầm. Chỉ sửa khi nó mở đầu lời (hoặc sau "rồi, giờ, hãy…") VÀ đứng trước thứ chỉnh được,
 * nên lời giảng ("than đá", "chất này tan trong nước") giữ nguyên.
 */
const LEAD = '(?<=(?:^|[.,;!?] ?|(?<!\\p{L})(?:rồi|bây giờ|giờ|hãy|nào|à|ừ) )(?:(?:cho|em|thầy|cô|ta|mình) )?)';
const NOUN = 'góc|khối lượng|vận tốc|tốc độ|biên độ|chiều dài|chiều cao|độ cao|độ cứng|độ lớn|lực|ma sát|hệ số|điện trở|hiệu điện thế|điện áp|cường độ|tần số|chu kì|tiêu cự|khoảng cách|bước sóng|nhiệt độ|áp suất|thể tích|nồng độ|gia tốc';
const verb = (heard: string, after: string) => new RegExp(`${LEAD}(?:${heard}) (?=(?:${after})(?!\\p{L}))`, 'giu');
const MOVE = 'lên|xuống|thêm|gấp';
const ORDERS: [RegExp, string][] = [
  // đứng đầu: các quy tắc sau nhận ra động từ nhờ chữ "góc" đứng sau nó
  [/(?<!\p{L})gốc(?= (?:nghiêng|ném|lệch|tới|khúc xạ)(?!\p{L})| (?:lên|xuống) \d| [abc] (?:=|bằng) ?\d)/giu, 'góc'],
  [/(?<!\p{L})ma (?:xát|xác|xạc)(?!\p{L})/giu, 'ma sát'],
  [/(?<!\p{L})(?:hoàn (?:tắc|tát|tắt)|hoàng (?:tác|tắc))(?!\p{L})/giu, 'hoàn tác'],
  [verb('tăn|tâng|tăm', `${NOUN}|${MOVE}`), 'tăng '],
  // "tan góc nghiêng", "tang 30 độ" là lượng giác, "than" là chất đốt: phải có đại lượng, riêng "góc" thì phải kèm chiều đổi
  [verb('tan|tang|than', `${NOUN.replace('góc|', '')}|lên|thêm|góc(?=[^.?!]*(?<!\\p{L})(?:${MOVE})(?!\\p{L}))`), 'tăng '],
  [verb('tầng|tận|thằng|cần|sân', `(?:${NOUN})(?=[^.?!]*(?<!\\p{L})(?:${MOVE})(?!\\p{L}))`), 'tăng '],
  [/^(?:tầng|cần)(?= (?:thêm )?nữa(?: đi)?$)/giu, 'tăng'],
  [verb('kiểu|kẻo', '(?:góc|gốc)(?=[^.?!]*(?<!\\p{L})(?:lên|xuống)(?!\\p{L}))'), 'kéo '],
  [verb('giãm|dảm|dãm|rảm|giẳm|giảng|giám|giản', `${NOUN}|${MOVE}|bớt|đi|còn`), 'giảm '],
  [verb('xoai|soay|soai|xoài', 'sang|qua|trái|phải|hình|mô hình|khối|lại|thêm|\\d+ ?độ'), 'xoay '],
];

export function fixHeard(text: string): string {
  let s = text.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!s) return s;
  for (const [re, to] of ORDERS) s = s.replace(re, (m) => (/^\p{Lu}/u.test(m) ? to[0].toUpperCase() + to.slice(1) : to));
  s = digits(tens(s));
  for (const [re, to] of HEARD) s = s.replace(re, to);
  // "ba cạnh năm, sáu, bảy"
  s = s.replace(/(?<=(?:ba|3) cạnh (?:(?:lần lượt|là|bằng) )*)(một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)[ ,]+(một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)[ ,]+(?:và )?(một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)(?!\p{L})/giu, (...m: string[]) => m.slice(1, 4).map((w) => parseNumberAt([fold(w)], 0)!.value).join(', '));
  // "sao cho an = 2nb": máy chép tên đoạn chữ thường
  s = s.replace(/(?<=sao cho )([a-zđ]{2}) ?= ?(\d) ?([a-zđ]{2})(?!\p{L})/giu, (_m, a: string, k: string, b: string) => `${a.toUpperCase()} = ${k} ${b.toUpperCase()}`);
  s = nearSound(s).replace(GRAVITY, '$1 g = $2 m/s² ');
  for (const [re, to] of UNITS) s = s.replace(re, to);
  return sentences(splitIndexes(s)).replace(/\s+/g, ' ').trim();
}
