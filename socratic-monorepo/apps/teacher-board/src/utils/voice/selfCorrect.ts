/**
 * Lời tự sửa trong một đoạn nói: "2 kg à nhầm 3 kg", "không phải 15 mà là 20", "sửa vận tốc thành 20" → đoạn đã sửa.
 * Thuần tính toán. Chỉ sửa khi vế bị thay nằm trong phần đã nói trước; câu sửa đứng riêng để nguyên
 * cho hình học (geoSpeech tự hiểu) và lệnh mô hình.
 */
const WORD_NUM = '(?:không|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|mốt|tư|lăm|trăm|nghìn|phẩy|rưỡi)';
/** đơn vị đọc hoặc viết, gom theo đại lượng; hàng dài đứng trước */
const FAMILIES: [string, string][] = [
  ['acc', 'm/s²|m/s\\^?2|mét trên giây bình phương'],
  ['speed', 'm/s|km/h|mét trên giây|(?:km|ki ?lô ?mét) trên giờ'],
  ['springk', 'N/m|niu ?tơn trên mét'], ['press', 'atm|Pa|bar|mmHg|át mốt phe'], ['vol', 'ml|mi ?li ?lít|lít|l'], ['power', 'W|oát'],
  ['mass', 'kg|ki ?lô ?gam|ki ?lô ?gram|ki ?lô(?! ?mét)|cân|ký|gam|g'],
  ['temp', '°C|độ C|độ xê'],
  ['angle', 'độ|°'],
  ['charge', '(?:(?:micr[oô]|na ?n[oô]) ?|[µn])?(?:cu ?l[ôo]ng|C)'],
  ['length', 'km|cm|mm|ki ?lô ?mét|(?:xăng|xen) ?ti ?mét|mi ?li ?mét|mét|m'],
  ['force', 'N|niu ?tơn|newton'],
  ['res', 'Ω|ôm|ohm'],
  ['volt', 'V|vôn'],
  ['amp', 'A|am ?pe'],
  ['time', 's|giây|phút|giờ'],
  ['hz', 'Hz|héc'],
  ['cap', '(?:micr[oô]|na ?n[oô]|pi ?c[oô]|µ|n|p) ?(?:fara|F)|fara|F'],
];
const UNIT = `(?:${FAMILIES.map(([, u]) => u).join('|')})(?![\\p{L}\\d²³])`;
/** số viết bằng chữ chỉ tính khi đi liền đơn vị ("ba cân"), tránh "năm", "ba" trong tên gọi */
const NUM = `(?:(?<![\\p{L}\\d.,])-?\\d+(?:[.,]\\d+)*|(?<!\\p{L})(?:${WORD_NUM} )*${WORD_NUM}(?= ${UNIT}))`;
const QTY = `${NUM}(?:\\s*${UNIT})?`;
const family = (unit?: string) => (unit ? FAMILIES.find(([, u]) => new RegExp(`^(?:${u})$`, 'iu').test(unit))?.[0] : undefined);
/** tên đại lượng → họ đơn vị, khi phần trước không nhắc đúng tên ("vật 2 kg … sửa khối lượng thành 3") */
const NAMES: [RegExp, string][] = [
  [/khối lượng(?! riêng)/iu, 'mass'], [/gia tốc/iu, 'acc'], [/vận tốc|tốc độ/iu, 'speed'], [/góc/iu, 'angle'], [/nhiệt độ/iu, 'temp'],
  [/(?<!\p{L})lực/iu, 'force'], [/điện trở/iu, 'res'], [/điện tích/iu, 'charge'], [/hiệu điện thế|điện áp|suất điện động/iu, 'volt'], [/cường độ/iu, 'amp'],
  [/chiều dài|độ dài|độ cao|chiều cao|quãng đường|khoảng cách|tiêu cự/iu, 'length'], [/thời gian/iu, 'time'], [/tần số/iu, 'hz'],
];
/** các từ loại trừ nhau: nói từ này sau lời sửa thì thay từ kia */
const KINDS = [
  ['hội tụ', 'phân kì', 'phân kỳ'], ['nối tiếp', 'song song'], ['ném ngang', 'ném xiên', 'rơi tự do', 'ném thẳng đứng'],
  ['nhanh dần đều', 'chậm dần đều', 'thẳng đều'], ['cùng chiều', 'ngược chiều'], ['gương cầu lồi', 'gương cầu lõm', 'gương phẳng'],
  ['lăng trụ', 'hình chóp', 'hình nón', 'hình trụ', 'hình cầu', 'hình hộp', 'lập phương'],
  ['quả cầu', 'quả bóng', 'khối gỗ', 'cái hộp', 'xe', 'viên bi', 'vật'],
  ['tam giác vuông', 'tam giác đều', 'tam giác cân'], ['hình vuông', 'hình chữ nhật', 'hình thoi', 'hình bình hành', 'hình thang'],
];

const g = (p: string) => new RegExp(p, 'giu');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').replace(/([,.])(?:\s*[,.])+/g, '$1').replace(/^[\s,.]+|[\s,]+$/g, '');

interface Qty {at: number; end: number; num: string; fam?: string}
const quantities = (s: string): Qty[] =>
  [...s.matchAll(g(`(${NUM})(\\s*${UNIT})?`))].map((m) => ({at: m.index!, end: m.index! + m[0].length, num: m[1], fam: family(m[2]?.trim())}));
/** thay một đại lượng; lời sửa không nói đơn vị thì giữ đơn vị cũ */
const swap = (s: string, q: Qty, fix: string): string => {
  const unit = new RegExp(`${UNIT}\\s*$`, 'iu').test(fix);
  return s.slice(0, q.at) + fix + s.slice(unit ? q.end : q.at + q.num.length);
};

/** chữ quá chung, đứng một mình không chỉ rõ đại lượng nào */
const VAGUE = new Set('vật là của có một hai ba cho với lực góc độ hệ số tốc lượng khối thời gian chiều điện thế bằng ở từ đến và trên trong cái con thì lấy phải khoảng nhiệt áp suất tích gia vận tần hiệu cường tiêu cự'.split(' '));
/** đại lượng trong `before` có tên trùng nhiều chữ nhất với `key`; tên dài trước: "vận tốc đầu" rồi mới "vận tốc" */
function nearest(before: string, key: string, all: Qty[]): {q: Qty; full: boolean} | undefined {
  const words = key.split(' ');
  for (let n = words.length; n > 0; n--)
    for (let i = 0; i + n <= words.length; i++) {
      const part = words.slice(i, i + n);
      if (n === 1 && words.length > 1 && VAGUE.has(part[0].toLowerCase())) continue;
      const at = [...before.matchAll(g(`(?<![\\p{L}\\d])${part.map(esc).join('\\s+')}(?![\\p{L}\\d])`))].pop();
      const q = at && all.find((x) => x.at >= at.index! + at[0].length);
      if (q) return {q, full: n === words.length};
    }
}

const ORDINAL: Record<string, number> = {nhất: 0, 'một': 0, hai: 1, ba: 2, 'bốn': 3, 'tư': 3};
/** chỗ trong `before` mà lời sửa (`name` + đại lượng `fam`) nói tới */
function target(before: string, name: string, fam?: string): Qty | undefined {
  let all = quantities(before);
  if (fam) {
    const same = all.filter((q) => q.fam === fam);
    all = same.length ? same : all.filter((q) => !q.fam);
  }
  const nth = /(?<!\p{L})thứ (nhất|một|hai|ba|bốn|tư)(?!\p{L})/iu.exec(name);
  const key = name.replace(/(?<!\p{L})(?:thứ (?:nhất|một|hai|ba|bốn|tư)|của|là|bằng|thì|phải|lại|cái)(?!\p{L})/giu, ' ').replace(/\s+/g, ' ').trim();
  if (nth) {
    const want = NAMES.find(([re]) => re.test(key))?.[1];
    return (want && !fam ? all.filter((q) => q.fam === want) : all)[ORDINAL[nth[1].toLowerCase()]];
  }
  if (!key) return all[all.length - 1];
  const hit = nearest(before, key, all);
  if (hit) return hit.q;
  const want = NAMES.find(([re]) => re.test(key))?.[1];
  if (want) return all.filter((q) => q.fam === want).pop();
  return fam && all.some((q) => q.fam === fam) ? all[all.length - 1] : undefined;
}

/** "à nhầm …": `fix` là phần đứng sau lời báo nhầm */
function repair(before: string, fix: string): string | null {
  const body = fix.replace(/^[\s,.]*(?:(?:nhé|nha|đấy|phải là|mà là|là|thành|lại là|lấy|để)[\s,]+)*/iu, '');
  const m = new RegExp(`^((?:(?!${NUM})[\\p{L}₀-₉\\d]+,? ){0,5}?)(${QTY})`, 'iu').exec(body);
  if (m && !/(?<!\p{L})(?:thêm|còn|nữa)(?!\p{L})/iu.test(m[1])) {
    const q = quantities(m[2])[0];
    const t = q && target(before, m[1].replace(/,/g, ''), q.fam);
    if (t) return swap(before, t, m[2]) + body.slice(m[0].length);
  }
  // không có số: đổi loại ("hội tụ à nhầm phân kì")
  for (const kind of KINDS) {
    const k = new RegExp(`^((?:\\p{L}+ ){0,3}?)(${kind.join('|')})(?!\\p{L})`, 'iu').exec(body);
    if (!k) continue;
    const old = [...before.matchAll(g(`(?<!\\p{L})(?:${kind.filter((w) => w !== k[2].toLowerCase()).join('|')})(?!\\p{L})`))].pop();
    if (old) return before.slice(0, old.index) + k[2] + before.slice(old.index! + old[0].length) + body.slice(k[0].length);
  }
  return null;
}

const MARK = g(
  `(?<!\\p{L})(?:(?:à|ấy|ơ|ồ),? (?:mà )?(?:nhầm|quên|không phải|không)(?: rồi)?|(?:nói|đọc) (?:nhầm|lại)(?: rồi)?|nhầm(?: rồi)?|sai rồi|(?:sai|nhầm) số(?: rồi)?|sửa lại(?! \\p{L}+ (?:thành|là|sang))|(?:à,? )?mà thôi(?= (?:lấy|cho|để))|quên(?= ${NUM})|đính chính(?: lại)?|xin lỗi|ý (?:tôi|thầy|cô|mình) là|à(?= ${NUM}))(?!\\p{L})`,
);

/** "… chứ không phải 3 thì giơ tay": lời nói với lớp, không phải lời sửa */
const TALK = /^[\s,]*thì(?!\p{L})/iu;

function once(s: string): string {
  // "không phải 15 (mà là) 20"
  let m = new RegExp(`(?<!\\p{L})không phải(?: là)? (${QTY})[,]? (?:mà(?: là)?|phải là) (${QTY})`, 'iu').exec(s);
  if (m) {
    const before = s.slice(0, m.index);
    const old = quantities(m[1])[0];
    const t = quantities(before).filter((q) => q.num === old.num).pop();
    const rest = s.slice(m.index + m[0].length);
    if (t && !TALK.test(rest)) return tidy(swap(before, t, m[2]) + rest);
  }
  // "… 20 chứ không phải 15"; bỏ chữ "chứ" thì 15 phải là số đã đọc trước đó
  m = new RegExp(`[,]? (?:chứ )?(?:không|chẳng) phải(?: là)? (${QTY})`, 'iu').exec(s);
  if (m) {
    const before = s.slice(0, m.index);
    const rest = s.slice(m.index + m[0].length);
    const now = quantities(before).pop();
    const old = quantities(m[1])[0];
    if (now && !TALK.test(rest)) {
      const head = before.slice(0, now.at);
      const t = quantities(head).filter((q) => q.num === old.num).pop();
      // đã đọc số cũ ở trước: sửa tại đó, bỏ cả mệnh đề nhắc lại
      if (t) {
        // mệnh đề nhắc lại bắt đầu từ tên đại lượng gần số mới nhất
        const name = NAMES.flatMap(([re]) => [...head.matchAll(g(re.source))].map((x) => x.index!)).filter((x) => x > t.end);
        // ưu tiên tên đại lượng được nhắc lại, kẻo cắt mất dữ kiện đứng giữa ("…, hệ số ma sát 0,2, lực kéo bằng 50")
        const clause = head.slice(t.end).search(/[,.]/);
        const cut = name.length ? Math.max(...name) : clause >= 0 ? t.end + clause : quantities(head).pop()!.end;
        return tidy(swap(head.slice(0, cut), t, before.slice(now.at)) + rest);
      }
    }
  }
  // "30 độ, không phải, 45 độ"
  m = new RegExp(`[,]? (?<!chứ )(?<!\\p{L})không(?:,)? phải(?:,| là)? (?=${NUM})`, 'iu').exec(s);
  // "không phải 3 mà là 6" đã xét ở trên
  if (m && quantities(s.slice(0, m.index)).length && !new RegExp(`^(?:${QTY})[,]? (?:mà|phải là)(?!\\p{L})`, 'iu').test(s.slice(m.index + m[0].length))) {
    const out = repair(s.slice(0, m.index), s.slice(m.index + m[0].length));
    if (out !== null) return tidy(out);
  }
  // "chiều cao là 25 mét mới đúng"
  m = new RegExp(`((?:[\\p{L}₀-₉]+ ){1,6}?)(?:phải )?là (${QTY}) mới (?:đúng|phải)(?!\\p{L})`, 'iu').exec(s);
  if (m) {
    const words = m[1].trim().split(' ');
    for (let i = 0; i < words.length; i++) {
      const head = `${s.slice(0, m.index)}${words.slice(0, i).join(' ')}`.trim();
      const t = head ? target(head, words.slice(i).join(' '), quantities(m[2])[0]?.fam) : undefined;
      if (t) return tidy(swap(head, t, m[2]) + s.slice(m.index + m[0].length));
    }
  }
  // "sửa / đổi <tên> thành <số | loại>"
  for (const c of s.matchAll(g(`(?<!\\p{L})(?:sửa|đổi|thay|chỉnh)(?: lại)? ((?:[\\p{L}\\d₀-₉]+ ){0,6}?)(?:lại )?(?:thành|là|sang|bằng|xuống|lên) `))) {
    const before = s.slice(0, c.index);
    const after = s.slice(c.index! + c[0].length);
    if (!before.trim()) continue;
    const q = new RegExp(`^${QTY}`, 'iu').exec(after);
    if (q) {
      const fam = quantities(q[0])[0]?.fam;
      const old = quantities(c[1]).pop();
      let [head, name] = [before, c[1].trim()];
      // "tiêu cự sửa thành 15": tên đứng trước chữ "sửa", là mấy chữ cuối đã nhắc ở trên
      if (!name.replace(/^lại$/iu, '')) {
        const words = before.trim().split(' ');
        for (let n = Math.min(4, words.length - 1); n > 0 && !name; n--) {
          const tail = words.slice(-n).join(' ');
          const rest = words.slice(0, -n).join(' ');
          if (new RegExp(`(?<![\\p{L}\\d])${esc(tail)}(?![\\p{L}\\d])`, 'iu').test(rest)) [head, name] = [rest, tail];
        }
      }
      // "sửa 15 thành 20"
      const t = old && name === old.num ? quantities(head).filter((x) => x.num === old.num).pop() : target(head, name, fam);
      if (t) return tidy(swap(head, t, q[0]) + after.slice(q[0].length));
    } else {
      const out = repair(before, after);
      if (out !== null) return tidy(out);
    }
  }
  // "10 m/s không 15 m/s": chỉ khi hai bên là hai số đo cùng loại
  m = new RegExp(`(${NUM}\\s*${UNIT}),? không (?=(${NUM}\\s*${UNIT}))`, 'iu').exec(s);
  if (m && quantities(m[1])[0].fam === quantities(m[2])[0].fam) return tidy(s.slice(0, m.index) + s.slice(m.index + m[0].length));
  for (const k of s.matchAll(MARK)) {
    const before = s.slice(0, k.index).replace(/[\s,.]+$/, '');
    if (!before) continue;
    const out = repair(before, s.slice(k.index! + k[0].length));
    if (out !== null) return tidy(out);
  }
  return s;
}

export function selfCorrect(text: string): string {
  // "1 mét rưỡi" → "1,5 mét", để thay số không bỏ rơi chữ "rưỡi"
  let s = text.normalize('NFC').replace(/(?<![\p{L}\d.,])(\d+|một|hai|ba|bốn|năm) (mét|m|cm|km|kg|ki ?lô ?gam|giây|giờ|phút|lít) rưỡi(?!\p{L})/giu, (_m, n: string, u: string) => `${({một: 1, hai: 2, ba: 3, bốn: 4, năm: 5} as Record<string, number>)[n.toLowerCase()] ?? n},5 ${u}`);
  for (let i = 0; i < 5; i++) {
    const next = once(s);
    if (next === s) break;
    s = next;
  }
  return s;
}

/** cách nói đời thường → tên đại lượng thường viết trong đề */
const PLAIN: [RegExp, string][] = [[/cứng/iu, 'độ cứng'], [/dây dài|dài/iu, 'chiều dài'], [/nặng/iu, 'khối lượng'], [/^(?:gia tốc (?:trọng trường|rơi tự do))$/iu, 'g']];
/** chữ cho biết đang nói lại cho đúng, không phải đọc tiếp dữ kiện */
const AGAIN = /(?<!\p{L})(?:cơ|chứ)$|(?<!\p{L})(?:lận|mới (?:đúng|phải|chuẩn)|thôi hà|(?:đọc|nói|ghi) (?:lộn|nhầm|sai))(?!\p{L})/iu;
const SAYS = new RegExp(`^((?:(?!${NUM})[\\p{L}\\d₀-₉]+ ){1,9}?)(?:=\\s*)?(${QTY})$`, 'iu');
/**
 * Đề đã đọc xong, thầy cô nói lại MỘT số liệu ("biên độ phải là 4 cm", "R2 là 30 ôm", "nghiêng 40 độ thôi"): thay số cũ, không cộng thêm dữ kiện.
 * `unused(t)`: đọc đoạn `t` thì mấy số mô hình không dùng được (null = không đọc ra mô hình). Trả null khi đó là dữ kiện mới hay lời khác.
 */
export function restated(before: string, clause: string, unused: (t: string) => number | null): string | null {
  // "nếu là 3 lít thì sao": đổi số đã cho
  const again = AGAIN.test(clause) || /^(?:nếu|giả sử|bây giờ|giờ) (?:mà )?(?:là|còn|đổi thành|lên|xuống) /iu.test(clause);
  const said = tidy(clause.normalize('NFC').replace(/^((?:nếu|giả sử|thế|còn) .+?)(?: thì)? (?:sao|thế nào)(?: nhỉ| nào)?$/iu, '$1').replace(/^(?:(?:bây giờ|giờ|nếu|giả sử|thế còn) )+(?!.* thì )/iu, '').replace(/^(?:(?:cô|thầy) )?xin lỗi(?: (?:cả lớp|các em|các bạn|nhé|nha|,))*[ ,]*|(?<!\p{L})(?:cả lớp|các em|các bạn|ở đây|(?<=mới )đúng đề)(?!\p{L})/giu, (x) => (/đề$/iu.test(x) ? 'đúng' : ' ')).replace(/(?<!\p{L})(?:(?:cô|thầy) )?(?:đọc|nói|ghi) (?:lộn|nhầm|sai)(?!\p{L})|(?<!\p{L})(?:cơ(?: mà)?|thôi|nhé|nha|nhá|đi|mới (?:đúng|phải|chuẩn)|chứ|ạ|xem nào|nào|à|lận|hà|nghe|hí|hỉ|đó|đấy)(?!\p{L})/giu, ' '));
  if (!said || said.split(' ').length > 11 || /(?<!\p{L})(?:thì|nếu|(?<!sau )khi|vì(?! thứ)|hỏi|tính|sau(?! khi)|rồi|thêm|còn lại|kia|khác|bao nhiêu)(?!\p{L})/iu.test(said)) return null;
  const old = unused(before);
  if (old === null) return null;
  // "nước lúc đầu 30 độ chứ không phải 20": thay đúng số bị phủ nhận
  const not = new RegExp(`(${QTY}),? (?:chứ )?(?:không|chẳng) phải(?: là)? (${QTY})$`, 'iu').exec(said);
  const denied = not ? quantities(before).filter((x) => x.num === quantities(not[2])[0].num) : [];
  if (not && denied.length === 1) return tidy(swap(before, denied[0], denied[0].fam === 'temp' ? quantities(not[1])[0].num : not[1]));
  const ok = (t: string | null | undefined) => (t && t !== before && (unused(t) ?? 99) <= old ? tidy(t) : null);
  const m = SAYS.exec(said);
  if (!m) return new RegExp(NUM, 'iu').test(said) ? null : ok(repair(before, said.replace(/^(?:là|phải là|đổi (?:sang|thành)|chuyển sang) /iu, '')));
  const q = quantities(m[2])[0];
  let key = m[1].replace(/(?<!\p{L})(?:là|bằng|phải|lại|lấy|cho|đặt|để|ở|chỉ|sửa|đổi|thành|có|cái|nó|này|ấy|mà|hết|chạy|tới)(?!\p{L})/giu, ' ').replace(/\s+/g, ' ').trim();
  const nth = /(?<!\p{L})thứ (?:nhất|hai|ba|tư)(?!\p{L})/iu.test(key);
  // "vật hai khối lượng 3 kg" khi mới có vật một: dữ kiện mới
  const other = key.match(/(?<![\p{L}\d])(?:hai|ba|[A-Z]\d?|[a-z][₀-₉\d])(?![\p{L}\d])/gu) ?? [];
  if (!nth && other.some((w) => !new RegExp(`(?<![\\p{L}\\d])${esc(w)}(?![\\p{L}\\d])`, 'u').test(before))) return null;
  const same = quantities(before).filter((x) => !q.fam || x.fam === q.fam || (!x.fam && q.fam === 'angle') || (x.fam === 'temp' && q.fam === 'angle'));
  if (nth) return ok(((t) => t && swap(before, t, m[2]))(target(before, key, q.fam)));
  let hit = key ? nearest(before, key, same) : undefined;
  if (!hit?.full) for (const [re, name] of PLAIN) if (re.test(key)) hit = nearest(before, name, same) ?? hit;
  const added = unused(`${before}, ${said}`);
  // "nóng tới 120 độ" thay cho "90 độ C": giữ đơn vị cũ
  const now = q.fam === 'angle' && (hit?.q ?? same[0])?.fam === 'temp' ? q.num : m[2];
  // tên chỉ khớp một phần mà mô hình dùng được số mới: là dữ kiện đọc tiếp
  if (hit && (hit.full || again || added === null || added > old)) return ok(swap(before, hit.q, now));
  return ((added !== null && added > old) || again) && q.fam && same.length === 1 ? ok(swap(before, same[0], now)) : null;
}
