/**
 * ĐỌC TÊN ĐIỂM và DỰNG HÌNH MỚI từ lời nói.
 *
 * Chữ nhận giọng không có dấu câu, tên điểm lúc hoa lúc thường, lúc dính lúc rời, lúc đọc bằng âm ("a bê xê đê").
 * Chỉ đổi thành tên điểm khi chữ đứng ở CHỖ của tên điểm; còn lại giữ nguyên ("cạnh a" là độ dài).
 * Dựng hình thì chỉ nhận lời toàn từ hình học: đề Lí, Hóa, Sinh nhắc tên hình có từ lạ nên trả null.
 */
import {plainLengths, symbols} from '../geoLengths';
import {buildScene, evalLength, type GeoScene} from '../geometryProblem';
import {fold, parseNumberAt} from './viNumber';

const MISHEARD: [RegExp, string][] = [
  [/(?<!\p{L})chung (?=điểm|trực|tuyến)/giu, 'trung '],
  [/(?<!\p{L})chọng (?=tâm)/giu, 'trọng '],
  [/(?<=(?:hình|khối) )(?:tróp|trốp|chốp|chớp|chób)(?!\p{L})/giu, 'chóp'],
  [/(?<!\p{L})(?:lặp|lập) (?:phươn|phơng)(?!\p{L})/giu, 'lập phương'],
  [/(?<!\p{L})lăng chụ(?!\p{L})/giu, 'lăng trụ'],
  [/(?<!\p{L})(?:thiết|tiết) (?:diệm|diễm|diễn)(?!\p{L})/giu, 'thiết diện'],
  [/(?<!\p{L})tứ diệm(?!\p{L})/giu, 'tứ diện'],
  // "tiết diện 2 mm²" (dây dẫn) giữ nguyên
  [/(?<=(?:vẽ|dựng|tìm|xác định) )tiết diện(?!\p{L})|(?<!\p{L})tiết diện(?= (?:của (?:hình|khối)|\(|[A-Za-z]{3}(?!\p{L})))/giu, 'thiết diện'],
];

/** âm đọc tên chữ cái (giữ dấu để không lẫn với từ thường) */
const SPOKEN: Record<string, string> = {bê: 'B', bờ: 'B', xê: 'C', cê: 'C', cờ: 'C', đ: 'D', đê: 'D', đờ: 'D', ép: 'F', gờ: 'G', gê: 'G', giê: 'G', hát: 'H', ka: 'K', lờ: 'L', mờ: 'M', em: 'M', nờ: 'N', en: 'N', pê: 'P', cu: 'Q', rờ: 'R', ét: 'S', sờ: 'S', tê: 'T', vê: 'V', ích: 'X'};
/** "en nờ", "em mờ", "ét sờ" là MỘT chữ */
const DOUBLED: Record<string, string> = {en: 'nờ', em: 'mờ', ét: 'sờ'};
/** từ không dấu nhiều chữ KHÔNG phải tên đoạn */
const NOT_NAME = new Set('ta ba ma la va co cho hai sao tam cao song qua theo sau tia tai trong trung day hinh goc mot bon nam cm mm dm km kg sin cos tan cot log tu em an to so do no ho xa ra se da di giao minh kinh tron phan cung goi noi ke ve le thi lan hay neu khi sang ngoai tren duoi giua tinh biet rang vuong can deu chop lang hop dung ok nhau hoa thoa treo sau bi xi chua men gan sinh xe toa tay bao pin van tim lai quang gian quan trao ghi ion base acid kim phi natri ancol khe con dao xo sai ray vi leo alen quy pha hai nhom bo len lui gap'.split(' '));
/** dạng một âm tiết tiếng Việt viết không dấu ("xoay", "sang", "nghieng", "khai"): từ ba chữ trở lên như vậy là lời nói thường */
const SYLLABLE = /^(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnprstvx])?[aeiouy]{1,3}(?:ng|nh|ch|[cmnpt])?$/;
const isWord = (w: string) => NOT_NAME.has(w) || (w.length > 2 && SYLLABLE.test(w));
/** sau những chữ này, "sac", "sab"… là tên mặt bên chứ không phải từ */
const PLANE = new Set('giác phẳng mp mặt diện'.split(' '));
/** chữ đứng trước chỗ của tên điểm */
const BEFORE = new Set('điểm cạnh đoạn thẳng nối với đỉnh giác chóp trụ diện hộp phương vuông nhật thoi thang hành đáy phẳng mp góc tại qua tâm của cắt giao lên trên thuộc từ tia mặt bên tuyến cao chiếu kính dây gọi lấy thêm xóa bỏ cân đều cung đến tới'.split(' '));
const AFTER = new Set('là thuộc vuông song cắt trùng lần nằm'.split(' '));
/** sau tên đoạn (hai chữ trở lên) còn có thể là số đo: "ab bằng 3" */
const VALUE = new Set('bằng = dài chia đến tới'.split(' '));
const POINTING = new Set('điểm nối đoạn cạnh giác góc qua tại tâm đỉnh'.split(' '));
const VERB = new Set('xóa bỏ ẩn hiện nâng hạ kéo đưa dời dịch đẩy'.split(' '));
/** sau những chữ này, "a" đứng một mình là độ dài */
const LENGTH_BEFORE = new Set('cạnh bằng đáy = dài kính cao bên sinh là'.split(' '));

interface Tok {
  pre: string;
  core: string;
  post: string;
}
const split = (w: string): Tok => {
  const m = /^([("“]*)(.*?)([,.;:?!)"”]*)$/u.exec(w)!;
  return {pre: m[1], core: m[2], post: m[3]};
};
const UPPER = /^(?:[A-Z]'?)+$/;
const DOTTED = /^([a-z]|[A-Z])\.((?:[a-z]'?){3,6}|(?:[A-Z]'?){3,6})$/;
const lettersOf = (s: string) => s.match(/[A-Z]'?/g) ?? [];
const isPrime = (w: string) => /^(?:phẩy|phảy|phết|')$/iu.test(w);

/** tên điểm mà một từ có thể là; sure = chắc chắn (đã viết hoa) */
function candidate(core: string): {name: string; sure: boolean; spoken?: boolean} | null {
  const w = core.replace(/[’′]/g, "'");
  if (UPPER.test(w)) return {name: w, sure: true};
  const low = w.toLowerCase();
  if (SPOKEN[low]) return {name: SPOKEN[low], sure: false, spoken: true};
  // "pH", "mRNA", "NaBr" không phải tên điểm
  if (!/^(?:[a-z]'?){1,6}$/i.test(w) || /.[A-Z]/.test(w)) return null;
  const ls = lettersOf(w.toUpperCase());
  // chữ thường dài hơn 4 chữ chỉ là tên khi là dãy đỉnh ("sabcd", "abcdef")
  if (ls.length > 1 && (new Set(ls).size !== ls.length || /^[A-Z][a-z]{2,}/.test(w) || (ls.length > 4 && !/^s?abc/i.test(w)))) return null;
  return {name: w.toUpperCase(), sure: false};
}

/** "ca", "quy", "ô" cũng là từ thường: chỉ là K, Q, O ngay sau chữ chỉ MỘT điểm */
const ONE_POINT = /(?<!\p{L})((?<!trung )điểm|đỉnh|tâm) (ca|quy|ô)(?!\p{L})(?! (?:tắc|định|ước|tô|vuông|trống))/giu;
const AS_LETTER: Record<string, string> = {ca: 'K', quy: 'Q', ô: 'O'};
/** tỉ số, số đo đọc thành chữ → chữ số, để "ba" trong "một phần ba SC" không thành tên đoạn BA */
const COUNT = '(?:(?:không|một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười|mươi|trăm|linh|lẻ|lăm|mốt)(?!\\p{L})\\s?)+';
const SAID: [RegExp, (n: string[]) => string][] = [
  [new RegExp(`(?<!\\p{L})(${COUNT}|\\d+ ?)phần (${COUNT}|\\d+)`, 'giu'), ([a, b]) => `${a}/${b}`],
  [new RegExp(`(?<!\\p{L})(${COUNT})(?=lần (?:độ dài |cạnh |đoạn )?[A-Za-z]{2}(?!\\p{L}))`, 'giu'), ([a]) => `${a} `],
  [new RegExp(`(?<!\\p{L})(${COUNT})(?=độ(?! (?:dài|cao|lớn|rộng))(?!\\p{L}))`, 'giu'), ([a]) => `${a} `],
  [new RegExp(`(?<=(?:bằng|=|gấp) )(${COUNT})`, 'giu'), ([a]) => `${a} `],
];
function digits(s: string): string {
  const num = (w: string) => {
    const t = w.trim().toLowerCase();
    const n = /^\d+$/.test(t) ? null : parseNumberAt(t.split(/\s+/).map(fold), 0);
    return n ? String(n.value) : t;
  };
  // "BD bằng BA" viết hoa là đoạn BA, không phải số ba
  s = s.replace(/(?<=\p{L}{2} bằng )BA(?![\p{L}'])/gu, 'B\u2060A');
  // "bằng nửa SC" ("nửa đường tròn" giữ nguyên)
  s = s.replace(/(?<=(?:bằng|=) )(?:một )?nửa(?= (?:độ dài |cạnh |đoạn )?[A-Za-z]{2}(?!\p{L}))/giu, '1/2');
  for (const [re, to] of SAID) s = s.replace(re, (_m, a: string, b?: string) => to([num(a), typeof b === 'string' ? num(b) : '']) + (/\s$/.test(typeof b === 'string' ? b : '') ? ' ' : ''));
  return s.replace(/\u2060/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Chữ nghe được → chữ hình học chuẩn: tên điểm viết hoa, phẩy thành ', "S.ABCD", "ABCD.A'B'C'D'".
 * `known` = các điểm đang có trên hình, giúp chắc chữ thường nào là tên điểm. Chạy hai lần như một lần.
 */
export function geoNames(text: string, known: string[] = []): string {
  let s = text.normalize('NFC').replace(/\s+/g, ' ').trim();
  for (const [re, to] of MISHEARD) s = s.replace(re, to);
  s = digits(s)
    .replace(ONE_POINT, (_m, before: string, w: string) => `${before} ${AS_LETTER[w.toLowerCase()]}`)
    .replace(/(?<!\p{L})e lờ(?!\p{L})/giu, 'lờ');
  // Google viết liền tên khối: "abcda'b'c'd'"
  s = s.replace(/(?<![\p{L}'])([a-z]{3,4})[.\s]?((?:[a-z]['’′]\s?){2,3}[a-z]['’′])(?!\p{L})/giu, (all, a: string, b: string) => {
    const B = b.toUpperCase().replace(/\s/g, '').replace(/[’′]/g, "'");
    return B.replace(/'/g, '') === a.toUpperCase() ? `${a.toUpperCase()}.${B}` : all;
  });
  // "trung điểm của A A'" nghe mất chữ đầu: một điểm thì không có trung điểm
  s = s.replace(/(trung điểm (?:của )?(?:cạnh |đoạn )?)([a-z])['’′](?![\p{L}'\s]*(?:và|với)|\s?[A-Za-z]'?(?!\p{L}))/giu, (all, a: string, l: string) => (known.includes(l.toUpperCase()) && known.includes(`${l.toUpperCase()}'`) ? `${a}${l.toUpperCase()}${l.toUpperCase()}'` : all));
  const toks = s.split(' ').map(split);
  const have = new Set(known.map((k) => k.toUpperCase()));
  const out: string[] = [];
  const word = (i: number) => toks[i]?.core.toLowerCase() ?? '';
  let nameEnd = -1; // vị trí ngay sau tên điểm vừa đổi (để "và" nối tiếp)
  for (let i = 0; i < toks.length; ) {
    const t = toks[i];
    const dot = DOTTED.exec(t.core);
    if (dot) {
      out.push(`${t.pre}${dot[1].toUpperCase()}.${dot[2].toUpperCase()}${t.post}`);
      nameEnd = ++i;
      continue;
    }
    if (!candidate(t.core)) {
      out.push(t.pre + t.core + t.post);
      i++;
      continue;
    }
    // gom cả cụm chữ liền nhau (kèm "phẩy", "chấm"); dấu câu ngắt cụm
    const run: {name: string; sure: boolean; spoken?: boolean; from: number}[] = [];
    let j = i;
    let dotAfter = -1;
    let prime = false;
    while (j < toks.length) {
      const k = toks[j];
      const c = candidate(k.core);
      if (isPrime(k.core) && run.length && !k.pre && !toks[j - 1].post) {
        const last = run[run.length - 1];
        // "A phẩy phẩy" nghe lặp: chỉ là A'' khi hình có thật
        if (!last.name.endsWith("'") || have.has(`${last.name}'`)) last.name += "'";
        prime = true;
      } else if (/^chấm$/iu.test(k.core) && run.length === 1 && candidate(toks[j + 1]?.core ?? '')) {
        dotAfter = 0;
      } else if (c) {
        if (run.length && (toks[j - 1].post || k.pre)) break;
        // từ thường không kéo tên sau nó vào cùng cụm ("phần ba SC", "cho AB")
        if (run.length === 1 && !run[0].sure && !run[0].spoken && isWord(word(i)) && !lettersOf(run[0].name).every((l) => have.has(l))) break;
        const many = lettersOf(c.name).length > 1;
        // từ thường nhiều chữ chỉ nhập cụm khi cả cụm đang ở chỗ của tên ("gene B hoa đỏ", "qua m song song")
        if (run.length && !c.sure && !c.spoken && many && (!BEFORE.has(word(i - 1)) || (isWord(c.name.toLowerCase()) && !lettersOf(c.name).every((l) => have.has(l))))) break;
        // "cạnh a SA vuông góc": "a" là độ dài, không dính vào tên sau
        if (run.length === 1 && many && word(i) === 'a' && LENGTH_BEFORE.has(word(i - 1))) break;
        run.push({...c, from: j});
        if (DOUBLED[word(j)] && word(j + 1) === DOUBLED[word(j)] && !k.post) j++;
      } else break;
      j++;
    }
    const prev = i ? toks[i - 1].core.toLowerCase() : '';
    const next = word(j);
    const single = run.length === 1 && lettersOf(run[0].name).length === 1;
    const only = run[0].name;
    // "cạnh a", "bằng a", "2 a", "a căn 2": độ dài
    const length = single && only === 'A' && word(i) === 'a' && (LENGTH_BEFORE.has(prev) || /\d$/.test(prev) || next === 'căn' || ['hai', 'ba', 'bốn', 'năm'].includes(prev));
    const joined = nameEnd > 0 && nameEnd >= i - 1;
    const solo = single && !run[0].sure;
    const pair = lettersOf(only).length > 1;
    const slot =
      // "so với bờ": âm đọc chữ cái sau "với" chỉ là tên khi vừa có tên điểm ("nối em với en")
      // âm đọc chữ cái đứng một mình cũng là từ thường ("trên bờ", "với em"): chỉ nhận sau chữ chỉ thẳng vào điểm
      (BEFORE.has(prev) && !(solo && run[0].spoken && !POINTING.has(prev) && !joined)) ||
      (AFTER.has(next) && !(solo && word(i) === 'a' && prev !== '')) ||
      (pair && VALUE.has(next)) ||
      // "bằng 1/3 sc", "2 lần kc"
      (pair && /^(?:\d+\/\d+|lần)$/.test(prev)) ||
      t.pre.includes('(') ||
      ((prev === 'và' || prev === '' || toks[i - 1]?.post === ',') && joined) ||
      (next === 'và' && !(solo && run[0].spoken) && !!candidate(toks[j + 1]?.core ?? ''));
    const inKnown = run.every((r) => lettersOf(r.name).every((l) => have.has(l)));
    // "g bằng 10", "q = 2" là đại lượng
    const quantity = solo && VALUE.has(next) && !POINTING.has(prev) && !inKnown;
    const common = run.some((r) => !r.sure && r.name.length > 1 && isWord(r.name.toLowerCase()) && !lettersOf(r.name).every((l) => have.has(l)));
    // đứng sau con số là đơn vị ("1,2 m")
    const unit = /\d$/.test(prev) && !run[0].sure && (single || /^(?:cm|mm|dm|km|kg)$/.test(word(i)));
    let isName: boolean;
    if (length || unit || quantity || (run.length > 1 && common && !prime)) isName = false;
    else if (run.some((r) => r.sure) || prime || dotAfter >= 0) isName = true;
    // "a b", "m n": hai chữ lẻ liền nhau thì không phải tiếng Việt
    else if (run.length > 1 && run.every((r) => !r.spoken && r.name.length === 1)) isName = true;
    // trùng một từ thường ("cho", "xoay", "sang"): chỉ là tên khi đã có trên hình và đứng sau chữ chỉ thẳng vào điểm, hoặc là tên mặt
    else if (run.length === 1 && !run[0].spoken && isWord(word(i))) isName = (inKnown && POINTING.has(prev)) || (word(i) === 'ca' && slot) || (PLANE.has(prev) && /^s[a-h]{2}$/.test(word(i)));
    // điểm đã có trên hình thì sau lệnh nào cũng nhận, kể cả đọc bằng âm ("xóa ép", "nâng ét lên")
    else isName = slot || (inKnown && (!run[0].spoken || VERB.has(prev)));
    if (!isName) {
      // chỉ bỏ qua từ đầu cụm: phần sau có thể vẫn là tên ("ta có m n")
      out.push(t.pre + (/^A$/.test(t.core) && single && LENGTH_BEFORE.has(prev) ? 'a' : t.core) + t.post);
      i++;
      continue;
    }
    // Google viết hoa độ dài: "cạnh A"
    if (single && t.core === 'A' && (prev === 'cạnh' || prev === 'bằng') && !prime) {
      out.push(`${t.pre}a${t.post}`);
      i++;
      continue;
    }
    // chữ đơn đứng liền nhau ghép thành một tên; tên nhiều chữ đứng riêng ("AB CD")
    const groups: {text: string; single: boolean}[] = [];
    const apart = next === 'lần';
    for (const r of run) {
      const one = lettersOf(r.name).length === 1;
      const g = groups[groups.length - 1];
      if (g && one && g.single && !apart) g.text += r.name;
      else if (g && g.text === 'S' && /^ABC/.test(r.name)) g.text += r.name;
      else groups.push({text: r.name, single: one});
    }
    let names = groups.map((g) => g.text);
    if (dotAfter >= 0 && names.join('').length >= 4) names = [`${names.join('').slice(0, 1)}.${names.join('').slice(1)}`];
    out.push(t.pre + names.join(' ') + toks[j - 1].post);
    i = nameEnd = j;
  }
  return (
    out
      .join(' ')
      // "SABCD" → S.ABCD (trừ "tứ diện SABC", "mặt phẳng …")
      .replace(/(?<!(?:diện|giác|phẳng) )(?<![\p{L}'.])S(ABC(?:D(?:E(?:F)?)?)?)(?![\p{L}'])/gu, 'S.$1')
      .replace(/(?<=(?:chóp|chóp đều) )([A-Z])((?:[A-Z]){3,6})(?![\p{L}'.])/gu, '$1.$2')
      // "ABCD A'B'C'D'" → ABCD.A'B'C'D'
      .replace(/(?<![\p{L}'.])([A-Z]{3,4})\s?((?:[A-Z]'){3,4})(?![\p{L}'])/gu, (m, a: string, b: string) => (a.length === b.length / 2 ? `${a}.${b}` : m))
  );
}

// ------------------------------------------------------------------ hình mới
const SOLID = 'hình chóp|khối chóp|(?:hình |khối )?lăng trụ|hình hộp|khối hộp|(?:hình |khối )lập phương|(?:hình |khối )?tứ diện|(?:hình |khối )nón|(?:hình |khối )trụ|(?:hình |khối |mặt )cầu|chóp(?= (?:tam giác|tứ giác|đều|S\\.))';
const FLAT = 'tam giác|tứ giác|ngũ giác|lục giác|hình vuông|hình chữ nhật|hình thoi|hình bình hành|hình thang|(?:nửa )?(?:đường tròn|hình tròn)';
const MENTION = new RegExp(`(?<!\\p{L})(?:(${SOLID})|(${FLAT})|(S\\.[A-Z]{3,6}))(?![\\p{L}])`, 'giu');
/** trước tên hình mà có những chữ này là đang nhắc tới hình đã có */
const REFERS = /(?<!\p{L})(?:của|trong|trên|với|đáy|là|tâm|diện|mặt|cạnh|tiếp|tích|giác|góc|nối|chia|cắt|xóa|bỏ|đến)\s*$/iu;
const OPENER = /(?:(?<!\p{L})(?:bây giờ|tiếp theo|bài mới|hình mới|cho|vẽ|dựng|xét|có|một|mới|giúp|tôi|thầy|cô|em|mình|các|hãy|nào|cái|lại|sang|chuyển|nhé)\s+)*$/iu;

/** lời này dựng thêm trên các điểm đang có (`have`) chứ không nêu hình khác */
function addsTo(noun: string, after: string, have: Set<string>): boolean {
  const old = (name: string) => lettersOf(name).every((l) => have.has(l));
  const rest = after.replace(new RegExp(`^${ADJ}`, 'iu'), '');
  // "… trên cạnh AB", "… ở phía ngoài cạnh BC"
  const on = /^\s*(?:(?:[A-Z]'?){3,} )?(?:(?:ở |về )?(?:phía )?(?:ngoài|trong) |dựng )?(?:trên )?(?:cạnh|đoạn) ([A-Z]'?[A-Z]'?)/u.exec(rest);
  if (on && old(on[1])) return true;
  if (/tròn|cầu/u.test(noun)) {
    const by = /^\s*(?:tâm ([A-Z]'?)|(?:có )?(?:đường kính|bán kính) ([A-Z]'?[A-Z]'?)|(?:đi )?qua (?:điểm )?([A-Z]'?))/u.exec(rest);
    return !!by && old(by[1] ?? by[2] ?? by[3]);
  }
  const name = /^\s*((?:[A-Z]'?){3,})(?![\p{L}'.])/u.exec(rest)?.[1];
  if (!name) return false;
  const ls = lettersOf(name);
  // "hình thang ABCD" (tên chuẩn) là nêu hình; "tam giác SAC", "hình vuông ABMN" là nối các điểm đang có
  if (ls.join('') !== 'ABCDEF'.slice(0, ls.length)) return ls.filter((l) => have.has(l)).length * 2 >= ls.length;
  return /giác/u.test(noun) && old(name);
}

/**
 * Vị trí bắt đầu của lời nêu một HÌNH MỚI trong câu (đã qua geoNames), null nếu câu không nêu hình mới.
 * `known` = các điểm đang có trên hình: lời dựng trên các điểm ấy là vẽ thêm, trừ khi mở đầu bằng "cho" / "mới".
 */
export function freshAt(text: string, known: string[] = []): number | null {
  const have = new Set(known);
  for (const m of text.matchAll(MENTION)) {
    const before = text.slice(0, m.index);
    const opener = OPENER.exec(before)![0];
    const rest = before.slice(0, before.length - opener.length);
    if (REFERS.test(rest) || (!opener && REFERS.test(before))) continue;
    // đường tròn dựng trên hình đã có
    if (/tròn|cầu/iu.test(m[0]) && /^\s*(?:tâm [A-Z]'? )?(?:ngoại tiếp|nội tiếp|đi qua|qua|bán kính [A-Z]{2})/u.test(text.slice(m.index + m[0].length))) continue;
    // giữa câu lệnh, "vẽ tam giác AMN" là nối điểm; muốn hình mới phải nói "cho" / "hình mới"
    if (rest.trim() && !/(?<!\p{L})(?:cho|xét|mới)(?!\p{L})/iu.test(opener) && !(m[1] && /vẽ|dựng/iu.test(opener))) continue;
    if (have.size && (!m[1] || /cầu/iu.test(m[0])) && !/(?<!\p{L})(?:cho|mới)(?!\p{L})/iu.test(opener) && addsTo(m[0].toLowerCase(), text.slice(m.index + m[0].length), have)) continue;
    return rest.length;
  }
  return null;
}

/** mọi từ được phép có trong lời nêu hình; gặp từ khác thì không phải đề hình */
const VOCAB = new Set(
  (
    'cho vẽ dựng xét có một mới giúp tôi thầy cô em mình hãy bây giờ nào cái lại sang chuyển nhé đi bài tiếp theo ' +
    'hình khối chóp lăng trụ hộp chữ nhật lập phương tứ diện tam giác ngũ lục vuông cân đều nhọn tù thường thoi bình hành thang đường tròn nửa mặt cầu nón cụt đứng xiên ' +
    'đáy là cạnh bên bằng với của và tại ở tâm bán kính chiều cao sinh dài độ góc giữa phẳng song cắt giao điểm trung trọng trực ngoại nội tiếp thuộc nằm trên trong ngoài qua từ lên xuống chiếu ' +
    'gọi lấy nối kẻ đoạn thẳng tia sao lần lượt hai ba các đỉnh tuyến phân thiết tính thể tích chứng minh rằng biết khoảng cách đến tới chân trùng vào ' +
    'tìm đồng dạng thỏa thoả mãn xác định hỏi điều kiện giá trị nhất tổng tỉ lệ so sánh nhau gấp lần đôi đơn căn phần chia bậc số đo cm mm dm m đơn vị a r h lớn nhỏ bé ' +
    'không bốn năm sáu bảy tám chín mười mươi trăm linh lẻ lăm tư phẩy rưỡi rộng chéo kích thước huyền km'
  ).split(' '),
);
const geometryOnly = (t: string) => !/(?<!\p{L})Ox?y/u.test(t) && (t.match(/\p{L}+'?/gu) ?? []).every((w) => /^(?:[A-Z]'?)+$/.test(w) || VOCAB.has(w.toLowerCase()));

const NUMBER_WORD = /^(?:không|một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười|mươi|trăm|linh|lẻ|lăm|phẩy)$/u;
const NUMBER_BEFORE = /^(?:gấp|bằng|=|kính|đáy|cao|bên|sinh|cạnh|căn|phần|chia|dài|rộng)$/u;
/** số đọc thành chữ, "độ", "căn 2", "một phần ba" → cách viết bộ đọc đề hiểu */
export function numbers(t: string): string {
  const w = t.split(' ');
  for (let i = 0; i < w.length; i++) {
    if (!NUMBER_WORD.test(w[i])) continue;
    let j = i;
    while (j < w.length && NUMBER_WORD.test(w[j])) j++;
    if (!(NUMBER_BEFORE.test(w[i - 1] ?? '') || /^(?:độ|phần|lần|a|căn)$/u.test(w[j] ?? ''))) continue;
    const n = parseNumberAt(w.slice(i, j).map(fold), 0);
    if (n) w.splice(i, n.end, String(n.value).replace('.', ','));
  }
  return w
    .join(' ')
    .replace(/mặt đáy/gu, 'đáy')
    // bộ đọc đề chỉ nhận mặt phẳng ghi trong ngoặc, và không nhận chữ kí hiệu chen giữa tên đại lượng với số
    .replace(/(mặt phẳng|mặt bên|mặt) ([A-Z]{3,4})(?![\p{L}'])/gu, '$1 ($2)')
    .replace(/(bán kính(?: đáy)?|chiều cao|đường sinh) [Rrhl] (?=bằng|=|là)/gu, '$1 ')
    .replace(/(?<![\p{L}'])([A-Z]{2}) (?:bằng|=) ([\d,√a/]+) (?:và )?vuông góc (?:với )?đáy/gu, '$1 vuông góc với đáy $1 = $2')
    .replace(/(\d)\s*độ(?!\p{L})/gu, '$1°')
    .replace(/(?<!\p{L})căn (?:bậc hai (?:của )?)?(\d+)/gu, '√$1')
    .replace(/(\d+) phần (\d+)/g, '$1/$2')
    .replace(/(\d) a(?![\p{L}'])/gu, '$1a')
    .replace(/(?<![\p{L}'])a √/gu, 'a√')
    .replace(/(√\d+|\d*a) (?:trên|chia) (\d+)/g, '$1/$2')
    // "AB gấp đôi AD", "AB bằng hai lần AD" → "AB = 2AD"
    .replace(/(?<![\p{L}'])([A-Z]{2}) (?:(?:bằng |= |dài )?(?:gấp (đôi|\d+(?:,\d+)?)(?: lần)?|(\d+(?:,\d+)?) lần)|(?:bằng|=) (\d+(?:,\d+)?)) ?([A-Z]{2})(?![\p{L}'])(?! (?:bằng|=|dài|vuông|song|là))/gu, (_m, a: string, g?: string, l?: string, k?: string, b?: string) => `${a} = ${g === 'đôi' ? 2 : (g ?? l ?? k)}${b}`)
    .replace(/(bán kính(?: đáy)?|chiều cao|đường sinh)(?: bằng| là)? (?=\d|√|a(?!\p{L}))/gu, '$1 = ')
    .replace(/(?<![\p{L}'])([A-Z]'?[A-Z]'?) (?:bằng|dài) (?=\d|√|a(?!\p{L}))/gu, '$1 = ')
    .replace(/(góc [A-Z]{1,3}) bằng (?=\d)/gu, '$1 = ');
}

const ADJ = '(?:\\s+(?:chữ nhật|đứng|đều|xiên|cụt|có|tam giác|tứ giác|ngũ giác|lục giác|vuông cân|vuông|cân|nhọn|tù|thường))*';
/** đặt tên chuẩn SGK cho hình đầu tiên còn thiếu tên */
function nameFigure(t: string): string {
  const m = new RegExp(MENTION.source, 'iu').exec(t);
  if (!m || m[3]) return t;
  const noun = m[0].toLowerCase();
  if (/tròn/.test(noun)) {
    const s = t.replace(/hình tròn/iu, 'đường tròn');
    return /đường tròn\s*(?:tâm [A-Z]|\()/u.test(s) ? s : s.replace(/đường tròn(?: tâm)?/iu, 'đường tròn tâm O');
  }
  if (/nón|trụ$|cầu/.test(noun) && !/lăng/.test(noun)) return t;
  const head = new RegExp(`^${ADJ}`, 'iu').exec(t.slice(m.index + m[0].length))![0];
  const at = m.index + m[0].length + head.length;
  const [start, rest] = [t.slice(0, at), t.slice(at)];
  const given = /^\s+((?:[A-Z]'?){3,}|[A-Z]\.(?:[A-Z]'?){3,})/u.exec(rest);
  // bộ đọc đề chỉ hiểu "tam giác ABC vuông", không hiểu "tam giác vuông ABC"
  const tri = noun === 'tam giác';
  const front = t.slice(0, m.index + m[0].length);
  if (given) return tri ? `${front} ${given[1]}${head}${rest.slice(given[0].length)}` : t;
  // "tam giác vuông tại A ABC"
  const late = /(?<=(?:tại|ở) [A-Z]) ((?:[A-Z]){3,4})(?![\p{L}'])/u.exec(rest);
  if (late && !/chóp|trụ|hộp|diện/.test(noun)) return tri ? `${front} ${late[1]}${head}${rest.replace(late[0], '')}` : `${start} ${late[1]}${rest.replace(late[0], '')}`;
  const all = `${noun}${head} ${rest}`.toLowerCase();
  const n = /lục giác/.test(all) ? 6 : /ngũ giác/.test(all) ? 5 : /tứ giác|hình vuông|chữ nhật|hình thoi|bình hành|hình thang/.test(all) ? 4 : /tam giác/.test(all) ? 3 : 4;
  const given2 = /đáy (?:là )?(?:(?:tam giác|tứ giác|hình [\p{L} ]+?) )?((?:[A-Z]){3,6})(?![\p{L}'])/u.exec(rest)?.[1];
  const base = given2 ?? 'ABCDEF'.slice(0, n);
  const primed = (b: string) => `${b}.${[...b].map((c) => `${c}'`).join('')}`;
  let name: string;
  if (/chóp/.test(noun)) name = `S.${base}`;
  else if (/lăng trụ/.test(noun)) name = primed(given2 ?? (/tứ giác|hình vuông|chữ nhật|thoi|thang|bình hành/.test(all) ? 'ABCD' : 'ABC'));
  else if (/hộp|lập phương/.test(noun)) name = primed('ABCD');
  else if (/diện/.test(noun)) name = 'ABCD';
  else {
    const v = /(?:tại|ở) ([A-Z])(?![\p{L}'])/u.exec(rest)?.[1];
    name = v && !base.includes(v) ? 'MNP'.slice(0, n) : base;
  }
  if (tri) return `${front} ${name}${head}${rest}`;
  // "đáy là tam giác vuông / cân / đều" trong khối: gắn tên đáy để bộ đọc đề nhận đúng loại tam giác
  const flat = name.replace(/^S\.|\..*$/g, '');
  return `${start} ${name}${rest.replace(/(đáy (?:là )?(?:một )?tam giác) (?=vuông(?! góc)|cân|đều)/u, `$1 ${flat} `)}`;
}

/** khối tròn xoay cho đường kính → bộ đọc đề chỉ nhận bán kính */
const halve = (t: string) =>
  /(?:hình|khối|mặt) (?:nón|trụ|cầu)/u.test(t)
    ? t.replace(/đường kính( đáy)?(?: bằng| =| là)? ([\d,√a/]+)/gu, (m, day: string | undefined, v: string) => {
        const n = evalLength(v);
        return n ? `bán kính${day ?? ''} = ${String(+(n / 2).toFixed(6)).replace('.', ',')}` : m;
      })
    : t;

/** tỉ lệ, song song, góc của "mặt bên" không rõ mặt nào: chưa đúng trên hình thì nói ra, không im lặng */
function unmet(t: string, sc: GeoScene): string[] {
  const given = t.split(/chứng minh/iu)[0];
  const vec = (s: string) => (sc.pts[s[0]] && sc.pts[s[1]] ? sc.pts[s[1]].map((v, i) => v - sc.pts[s[0]][i]) : null);
  const out: string[] = [];
  const say = (x: string) => out.push(`Chưa dựng đúng điều kiện "${x}"`);
  for (const m of given.matchAll(/(?<![\p{L}'])([A-Z]{2}) = (\d+(?:,\d+)?(?:\/\d+)?)([A-Z]{2})(?![\p{L}'])/gu)) {
    const [u, v] = [vec(m[1]), vec(m[3])];
    const k = evalLength(m[2]);
    if (!u || !v || !k || Math.abs(Math.hypot(...u) - k * Math.hypot(...v)) > 1e-3 * Math.hypot(...u)) say(m[0]);
  }
  for (const m of given.matchAll(/(?<![\p{L}'])([A-Z]{2}) song song (?:với )?([A-Z]{2})(?![\p{L}'])/gu)) {
    const [u, v] = [vec(m[1]), vec(m[2])];
    const cos = u && v ? Math.abs(u.reduce((s, x, i) => s + x * v[i], 0)) / (Math.hypot(...u) * Math.hypot(...v)) : 0;
    if (cos < 1 - 1e-6) say(m[0]);
  }
  for (const m of given.matchAll(/góc giữa (?:các )?(?:mặt|cạnh) bên và (?:đáy )?(?:bằng |= )?\d+°/gu)) say(m[0]);
  return out;
}

/** số đo, góc, vuông góc nói ra phải đúng trên hình; sai nghĩa là bộ đọc đề hiểu lệch */
function faithful(t: string, sc: GeoScene): boolean {
  if (sc.ignored.some((x) => /vô lí/.test(x))) return true; // hình đã kèm lời báo
  const P = (n: string) => sc.pts[n];
  const has = (...ns: string[]) => ns.every((n) => !!P(n));
  const vec = (a: string, b: string) => P(b).map((v, i) => v - P(a)[i]);
  const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
  const d = (a: string, b: string) => Math.hypot(...vec(a, b));
  const same = (x: number, y: number) => Math.abs(x - y) <= 1e-3 * Math.max(1, Math.abs(y));
  const deg = (x: number) => (x * 180) / Math.PI;
  const angle = (a: string, o: string, b: string) => deg(Math.acos(dot(vec(o, a), vec(o, b)) / (d(o, a) * d(o, b))));
  const all = (re: RegExp) => [...t.matchAll(re)];
  const val = (v: string) => evalLength(v.replace(/,$/, ''));

  const ratios: number[] = [];
  for (const m of all(/(?<![\p{L}'.])([A-Z]'?)([A-Z]'?) = ([\d,√a/]+)(?![\d,√a/A-Z])/gu)) {
    const v = val(m[3]);
    if (!has(m[1], m[2])) return false;
    if (v) ratios.push(d(m[1], m[2]) / v);
  }
  if (ratios.some((r) => !same(r, ratios[0]))) return false;
  // "cạnh a", "cạnh bên bằng 2a": phải có một cạnh đúng độ dài ấy
  for (const m of all(/cạnh(?: đáy| bên)?(?: bằng| =)? (\d[\d,]*a?(?:√\d+)?(?:\/\d+)?|a(?:√\d+)?(?:\/\d+)?|√\d+)(?![\p{L}\d])/gu))
    if (!sc.edges.some(([a, b]) => same(d(a, b), (val(m[1]) ?? NaN) * (ratios[0] ?? 1)))) return false;
  // khối tròn xoay
  if (/bán kính(?: đáy)? =|chiều cao =|đường kính(?: đáy)? (?:bằng |= )?\d/u.test(t) && /(?:hình|khối|mặt) (?:nón|trụ|cầu)/u.test(t)) {
    if (/đường kính/u.test(t)) return false;
    for (const m of all(/bán kính(?: đáy)? = ([\d,√a/]+)/gu)) if (!sc.circles?.some((c) => same(c.r, val(m[1]) ?? NaN))) return false;
    for (const m of all(/chiều cao = ([\d,√a/]+)/gu)) {
      const ys = Object.values(sc.pts).map((p) => p[1]);
      if (!same(Math.max(...ys) - Math.min(...ys), val(m[1]) ?? NaN)) return false;
    }
  }
  for (const m of all(/(?<![\p{L}'])([A-Z])([A-Z])([A-Z]) vuông(?: cân)? (?:tại|ở) ([A-Z])/gu)) {
    const [a, b] = m.slice(1, 4).filter((x) => x !== m[4]);
    if (!has(m[4], a, b) || !same(angle(a, m[4], b), 90)) return false;
  }
  for (const m of all(/góc ([A-Z])([A-Z])([A-Z]) = (\d+)°/gu)) if (!has(m[1], m[2], m[3]) || !same(angle(m[1], m[2], m[3]), +m[4])) return false;
  // đáy các khối dựng ra nằm ngang (y không đổi): "vuông góc với đáy" = thẳng đứng
  for (const m of all(/vuông góc (?:với )?(?:đáy|(?:mặt phẳng )?\([A-Z]{3,}\))/gu)) {
    const before = t.slice(0, m.index);
    if (/(?:phẳng|\)) $|mặt bên[^.]*nằm trong[^.]*$/u.test(before)) continue; // hai MẶT vuông góc
    const seg = /(?<![\p{L}'])([A-Z]'?)([A-Z]'?) $/u.exec(before);
    if (!seg || !has(seg[1], seg[2])) return false;
    const u = vec(seg[1], seg[2]);
    if (sc.dim === 3 && Math.hypot(u[0], u[2]) > 1e-6) return false;
  }
  for (const m of all(/(?<![\p{L}'])([A-Z]'?)([A-Z]'?) vuông góc (?:với )?([A-Z]'?)([A-Z]'?)(?![\p{L}'])/gu))
    if (!has(m[1], m[2], m[3], m[4]) || Math.abs(dot(vec(m[1], m[2]), vec(m[3], m[4]))) > 1e-6) return false;
  // "hình chiếu của S lên đáy là trung điểm AB / trọng tâm ABC": chân đường thẳng đứng từ S
  for (const m of all(/hình chiếu(?: vuông góc)? của ([A-Z]'?) (?:lên|trên|xuống) .{1,30}? là (trung điểm|trọng tâm)(?: của)?(?: cạnh| đoạn| tam giác)? ((?:[A-Z]'?){2,3})/gu)) {
    const ns = m[3].match(/[A-Z]'?/g)!;
    if (!has(m[1], ...ns) || [0, 2].some((i) => !same(ns.reduce((s, n) => s + P(n)[i], 0) / ns.length, P(m[1])[i]))) return false;
  }
  // góc giữa cạnh bên / mặt bên với đáy; góc giữa hai đối tượng khác thì chưa kiểm được → không vẽ
  for (const m of all(/góc giữa (.{1,40}?) và (.{1,30}?) (?:bằng |= )(\d+)°/gu)) {
    if (/(?:mặt|cạnh) bên$/u.test(m[1])) continue; // unmet() báo
    if (!/^(?:đáy|(?:mặt phẳng )?\([A-Z]{3,}\))$/u.test(m[2])) return false;
    const line = /^(?:cạnh |đường thẳng )?([A-Z])([A-Z])$/u.exec(m[1]);
    const plane = /\(([A-Z])([A-Z])([A-Z])\)$/u.exec(m[1]);
    if (line && has(line[1], line[2])) {
      const u = vec(line[1], line[2]);
      if (!same(deg(Math.atan2(Math.abs(u[1]), Math.hypot(u[0], u[2]))), +m[3])) return false;
    } else if (plane && has(plane[1], plane[2], plane[3])) {
      const [u, v] = [vec(plane[1], plane[2]), vec(plane[1], plane[3])];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (!same(deg(Math.acos(Math.abs(n[1]) / Math.hypot(...n))), +m[3])) return false;
    } else return false;
  }
  return all(/(?:tại|ở|góc) ([A-Z])(?![\p{L}'])/gu).every((m) => has(m[1]));
}

/** Dựng hình mới từ lời nói. null = không phải đề hình. */
export function freshFigure(text: string): GeoScene | null {
  const t = symbols(plainLengths(geoNames(text).replace(/,? (?:còn|con|và) (?=đường cao)/gu, ', '))).replace(/[,.;]+$/, '');
  if (freshAt(t) === null || !geometryOnly(t)) {
    // đề tọa độ: điểm đã có số thì không cần nêu tên hình
    const placed = (t.match(/[A-Z]'?\(-?\d[^()]*;[^()]*\)/g) ?? []).length > 1 ? buildScene(t).scene : null;
    return placed && !placed.ignored.length ? placed : null;
  }
  let said = nameFigure(halve(numbers(t)));
  // bộ đọc đề chỉ nhận "tam giác ABC vuông", không nhận "đáy là tam giác vuông"
  const base = /S\.([A-Z]{3})(?![A-Z])/.exec(said)?.[1] ?? /(?<![A-Z])([A-Z]{3})\.[A-Z]'/.exec(said)?.[1];
  if (base) said = said.replace(/đáy (?:[A-Z]{3} )?(?:là )?(?:một )?tam giác (?:[A-Z]{3} )?(?=vuông(?! góc)|cân|đều)/u, `đáy là tam giác ${base} `);
  // chóp đều: mặt bên nào, cạnh bên nào cũng như nhau
  const top = /S\.([A-Z]{3,6})/.exec(said)?.[1];
  if (top && /đều/u.test(said))
    said = said.replace(/(góc giữa )(?:các )?(mặt|cạnh) bên(?= và (?:đáy|\())/u, (_m, g: string, k: string) => (k === 'mặt' ? `${g}mặt phẳng (S${top.slice(1, 3)})` : `${g}S${top[0]}`));
  const {scene} = buildScene(said);
  if (!scene || !faithful(said, scene)) return null;
  const lost = unmet(said, scene);
  return lost.length ? {...scene, ignored: [...scene.ignored, ...lost]} : scene;
}
