/**
 * Đề hình đọc liền một hơi (máy nghe không có dấu câu) → từng ý: điều kiện của hình, bước dựng thêm, câu hỏi.
 * Đáp án A B C D và nhãn câu a, b, c không phải tên điểm nên phải bỏ TRƯỚC khi chuẩn hóa tên (`geoNames`).
 */
const B = "(?<![\\p{L}\\d'])";
const E = '(?![\\p{L}\\d])';
const re = (s: string, f = 'giu') => new RegExp(`${B}(?:${s})${E}`, f);

const ASKED_THING = re('tọa độ|toạ độ|phương trình|thể tích|diện tích|khoảng cách|góc|độ dài|bán kính|chiều cao|số đo|tỉ số|tỷ số|khẳng định|mệnh đề|phát biểu|nào|gì|bao nhiêu|giá trị|chu vi|cô ?sin|sin|tan', 'iu');
const ASK_VERB = 'chứng minh|chứng tỏ|tính|tìm|xác định|hỏi|so sánh|giải thích|khẳng định|mệnh đề|phát biểu|viết phương trình|nêu';
const NOT_OPTION = '(?<!(?:tại|điểm|góc|đỉnh|và|qua|từ|của|tâm|bằng|cạnh|là)\\s+)';
const OPTIONS = new RegExp(`(?<=\\s(?:bằng|là|nào|đúng|sai|đây|nhiêu|mấy|được|gì|là tam giác|là hình|là tứ giác))\\s+a[.,]?\\s+(?:.{1,90}?)\\s+${NOT_OPTION}b[.,]?\\s+(?:.{1,90}?)\\s+${NOT_OPTION}c[.,]?\\s+(?:.{1,90}?)(?:\\s+${NOT_OPTION}d[.,]?\\s+.{1,90})?$`, 'iuy');

/** có việc phải làm trong đoạn này: đó là câu a, b, c chứ không phải đáp án */
const TASK = re('chứng minh|tính|tìm|xác định|gọi|kẻ|dựng', 'iu');

/** Bỏ bốn đáp án (đọc dở cũng bỏ) và nhãn câu hỏi; chạy trên chữ nghe được, trước geoNames. */
export function examText(heard: string): string {
  let t = heard.replace(/\s+/g, ' ').trim();
  // "BD bằng BA" nghe ra "bằng ba": đề không cho số đo nào khác thì là đoạn BA
  if (/(?<!\p{L})[abc]{3}(?!\p{L})/iu.test(t) && !/(?:bằng|dài) (?:\d+(?!\d| ?(?:độ|°))|hai|bốn|năm|sáu|bảy|tám|chín|mười)/iu.test(t.replace(/(?<=[a-z]{2} bằng )(?:ba|3)(?![\p{L}\d])/giu, ''))) t = t.replace(/(?<=(?<!ab|ba)(?<=[a-z]{2}) bằng )(?:ba|3)(?! ?(?:a|căn|lần|phần|độ|cm|m|\d)(?!\p{L}))(?!\p{L})/giu, 'BA');
  // chỗ "bằng a …" cuối cùng còn đủ b, c theo sau; "AB bằng a" ở phần cho đứng trước nó
  const stem = [...t.matchAll(/\s+a[.,]?\s/giu)]
    .map((x) => x.index!)
    .filter((i) => {
      OPTIONS.lastIndex = i;
      return OPTIONS.test(t) && !TASK.test(t.slice(i)) && ASKED_THING.test(t.slice(Math.max(0, i - 140), i));
    })
    .pop();
  if (stem !== undefined) t = `${t.slice(0, stem)} bao nhiêu`;
  else {
    // mới đọc tới đáp án đầu: "góc giữa SC và đáy bằng A 45 độ"
    const half = /(?<=(?:thể tích|diện tích|khoảng cách|góc giữa|độ dài đường chéo)(?:(?!\sbằng\s).){3,90}\sbằng)\s+a\s+(?=\d|căn|pi)/iu.exec(t);
    if (half) t = `${t.slice(0, half.index)} bao nhiêu`;
  }
  // nhãn a, b, c theo đúng thứ tự, đứng ngay trước việc của câu
  let from = 0;
  for (const l of 'abcde') {
    const lab = new RegExp(`(?<!(?:tại|điểm|góc|đỉnh|và|qua|từ|của|tâm|với|cắt|ở|đến|tới))\\s(?:câu\\s+)?(${l})[.,]?\\s+(?=(?:${ASK_VERB}|gọi|cho|kẻ|vẽ|dựng|lấy|giả sử|biết|khi)\\s|(?:tam|tứ) giác [a-z' ]+ là (?:tam|tứ|hình))`, 'giu');
    lab.lastIndex = from;
    let k = lab.exec(t);
    // "cạnh a gọi M…": a là độ dài, còn nhãn thật ở phía sau
    lab.lastIndex = 0;
    const real = l === 'a' && k ? [...t.slice(k.index + 1).matchAll(lab)].find((x) => !/(?:cạnh|bằng|là|kính|cao)$/iu.test(t.slice(0, k!.index + 1 + x.index!))) : undefined;
    if (k && real && /(?:cạnh|bằng|là|kính|cao)$/iu.test(t.slice(0, k.index))) {
      lab.lastIndex = k.index + 1 + real.index!;
      k = lab.exec(t);
    }
    if (!k) break;
    // "cạnh a chứng minh": a là độ dài
    const length = l === 'a' && (/(?:cạnh|bằng|là|kính|cao)$/iu.test(t.slice(0, k.index)) || (/(?:cạnh|bằng|là|kính|cao|gấp) \d+$/iu.test(t.slice(0, k.index)) && /(?:cạnh|bằng|\d) ?a(?!\p{L})/iu.test(t.slice(0, k.index))));
    t = `${t.slice(0, k.index)}${length ? ' a' : ''} . ${t.slice(k.index + k[0].length)}`;
    from = k.index + 3;
  }
  return t.replace(/\s+/g, ' ').trim();
}

export interface ExamParts {
  /** điều kiện của hình đề cho */
  given: string[];
  /** bước dựng thêm, theo thứ tự */
  build: string[];
  /** việc đề hỏi: không vẽ hộ */
  ask: string[];
}

const NAME = "[A-Z]'?";
const SEG = `${NAME}${NAME}`;
const BUILD = `gọi|lấy|kẻ|vẽ|dựng|nối|hạ|(?:trên|trong) (?:các |hai )?(?:cạnh|đoạn(?: thẳng)?|tia(?: đối)?|cung|nửa|đường)|(?:trên )?tiếp tuyến(?: của (?:nửa )?đường tròn)? tại (?:điểm )?${NAME}|đường tròn (?:đó |này |tâm ${NAME} )?tiếp xúc|từ (?:điểm |đỉnh |trung điểm |một điểm )?${NAME}|qua (?:điểm |trung điểm |đỉnh )?${NAME}|(?:một )?mặt phẳng (?:alpha|bê ta|beta|anpha|an pha|α|β|\\(?[P-R]\\)?|(?=(?:đi )?qua |chứa ))|(?:(?:điểm )?${NAME}(?: và)? )*(?:điểm )?${NAME} (?:lần lượt )?(?:là|thuộc|nằm)|(?:các |hai )?(?:đường thẳng|đoạn thẳng|đoạn|tia) ${NAME}${NAME}(?: và ${NAME}${NAME})? cắt|${NAME}${NAME} (?:và ${NAME}${NAME} )?cắt|(?:ở |về )?phía ngoài|đường (?:thẳng )?vuông góc với ${SEG} tại`;
const GIVEN =
  `biết(?: rằng)?|(?:cạnh|mặt) bên|cạnh đáy|chiều cao|(?:các |ba |hai )?(?:đường|tia) (?:cao|trung tuyến|phân giác|trung trực)|trung tuyến|dây(?: cung)?|(?<!vuông |một )góc(?! với)|hình chiếu|` +
  `tam giác ${NAME}${NAME}${NAME}|(?:mặt phẳng|mp|mặt)(?: bên)? ${NAME}${NAME}${NAME}|(?:các cạnh )?${SEG}(?:(?:,| và)? ${SEG})* (?:=|bằng|vuông góc|song song|đôi một|cùng|lớn hơn|nhỏ hơn)|(?<!(?:trung|giao|tiếp|hai|ba|các|chân|và) )điểm ${NAME}(?= )`;
const QUANTITY = 'tang|tan|cô ?tang|cô ?sin|sin|tỉ số|tỷ số|thể tích|diện tích|khoảng cách|độ dài(?! đường sinh)|góc giữa|số đo|giao tuyến|giao điểm|thiết diện|bán kính|chu vi';
const STARTS = new RegExp(`${B}(?:(?<ask>${ASK_VERB})|(?<build>${BUILD})|(?<given>${GIVEN})|(?<quant>${QUANTITY}))(?![\\p{Ll}\\d])`, 'gu');
/** ý đang dở: chữ sau vẫn thuộc ý này */
const OPEN = /(?:^|\s)(?:của|với|là|có|qua|trên|sao cho|cho|tại|và|cắt|góc|cạnh|đoạn|thẳng|phẳng|mặt|kẻ|vẽ|dựng|lấy|gọi|hạ|nối|bởi|đường|đến|tới|từ|giữa|bằng|tia|đối|điểm|tam giác|chứa|theo|các|hai|ba|thỏa mãn|nên|lên|xuống|tạo|trong|ngoài|rồi|=|thuộc|nằm|đi|biết|dây|tâm|chân|lớn|nhỏ|bé|bên|sinh|tiếp|nửa|phân giác|cao|trung tuyến|lượt|hơn|kính|chiếu|một|khi|nếu)$/iu;
const QUANTITY_FIRST = new RegExp(`^(?:${QUANTITY})${E}`, 'u');
const lower = (t: string) => t.replace(/(^|\s)(\p{Lu})(?=\p{Ll})/gu, (_w, s: string, c: string) => s + c.toLowerCase());

/** Tách đề đã chuẩn hóa tên điểm thành từng ý. Chữ lạ giữ nguyên trong ý của nó. */
export function examParts(text: string): ExamParts {
  const out: ExamParts = {given: [], build: [], ask: []};
  for (const block of lower(text).split(/\s*[.;?!](?=\s|$)\s*/)) {
    const s = block.replace(/,(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) continue;
    let kind: keyof ExamParts = 'given';
    let at = 0;
    const put = (end: number) => {
      const x = s.slice(at, end).trim().replace(/^(?:và|rồi|sau đó) /, '').replace(/ (?:có|với)$/, '').replace(/ (?:và|rồi|sau đó)$/, '');
      if (x) out[/(?<!\p{L})gì(?!\p{L})/u.test(x) || /(?:bằng|là|nào|nhiêu|mấy)$/.test(x) && /^(?:thể tích|diện tích|khoảng cách|góc|độ dài|số đo|giao|thiết diện|bán kính|chu vi|tỉ số|tỷ số|tang|cô|sin)/.test(x) ? 'ask' : /^(?:dựng|vẽ|xác định) (?:các )?(?:thiết diện|giao)/.test(x) && out.ask.length && !/^vẽ thiết diện (?:đi )?qua/.test(x) ? 'ask' : kind].push(x);
      at = end;
    };
    for (const m of s.matchAll(STARTS)) {
      const g = m.groups!;
      const before = s.slice(at, m.index).trim();
      const next: keyof ExamParts = g.ask ? 'ask' : g.build ? 'build' : 'given';
      if (m.index === at || !before) {
        kind = next;
        if (g.quant) kind = 'given';
        continue;
      }
      const joins =
        (g.quant && /tam giác$/.test(before)) ||
        /(?:tiếp điểm|qua tâm)$/.test(before) ||
        (g.build && /(?:trọng|trực) tâm$/.test(before) && /^trên/.test(m[0])) ||
        (g.build && /(?<!\p{L})(?:có|với)$/u.test(before) && /^(?:điểm )?[A-Z]/.test(m[0]) && !/cắt/.test(m[0]));
      if (OPEN.test(before) && !joins) continue;
      if (g.given && /chéo$/.test(before)) continue;
      // "các đường cao AD BE CF cắt nhau", "AG và BE cắt nhau": tên trước đó cũng thuộc ý này
      if (/^[A-Z]'?[A-Z]'? .*cắt$/.test(m[0]) && /[A-Z]'?[A-Z]'?$/.test(before) && /^(?:các |hai |ba |kẻ |vẽ )*(?:đường|tia)/.test(s.slice(at))) continue;
      if (/^góc/.test(m[0]) && /(?:tạo|hợp) với [^‖]*$/u.test(before) && !/góc(?!\p{L})/u.test(before.slice(before.search(/(?:tạo|hợp) với [^‖]*$/u)))) continue;
      if (/^bán kính/.test(m[0]) && /tiếp xúc|cắt nhau/.test(before) && /^ lần lượt/.test(s.slice(m.index + m[0].length))) continue;
      if (/^bán kính/.test(m[0]) && /đường tròn tâm [A-Z]'?$/.test(before) && kind === 'build') continue;
      if (/^trên/.test(m[0]) && /điểm [A-Z]'?$/.test(before) && !/(?<!\p{L})(?:trên|thuộc)(?!\p{L})/u.test(before)) continue;
      if (/^tam giác/.test(m[0]) && /(?:diện tích|chu vi)$/.test(before)) continue;
      if (/^trên/.test(m[0]) && /di động$|bất k[ìỳ]$|tùy ý$|chuyển động$|thay đổi$/.test(before)) continue;
      // "lấy điểm M khác A từ M kẻ…": có "kẻ" theo sau là một bước mới
      const anew = /^(?:từ|qua|trên)/.test(m[0]) && /^(?: [A-Z]'?[A-Z]'?| và [A-Z]'?)? (?:kẻ|vẽ|dựng|hạ|lấy)(?!\p{L})/u.test(s.slice(m.index + m[0].length)) && /(?<!\p{L})(?:kẻ|lấy|vẽ|dựng|gọi)(?!\p{L})/u.test(before);
      if (anew) {
        put(m.index);
        kind = 'build';
        continue;
      }
      if (/^qua/.test(m[0]) && /đối xứng(?! của [A-Z]'? qua)[^‖]*$/.test(before) && !/(?<!\p{L})qua(?!\p{L})/u.test(before.slice(before.lastIndexOf('đối xứng')))) continue;
      // "khoảng cách từ O đến…", "độ dài đường chéo AC' bằng": đại lượng đang gọi tên dở
      if (QUANTITY_FIRST.test(s.slice(at)) && !/(?:=|bằng)(?!\p{L})|\d|^bán kính (?:R|a)(?!\p{L})/u.test(before) && !g.ask) continue;
      // trong câu hỏi, chỉ một bước dựng mới hay một câu hỏi khác mới mở ý
      if (kind === 'ask' && next === 'given') continue;
      // "chứng minh N là trung điểm của SC", "tứ giác BCC'B' là hình chữ nhật": điều phải chứng minh, không dựng
      if (kind === 'ask' && g.build) {
        const subject = /^(?:điểm )?([A-Z]'?) (?:là|thuộc|nằm)/.exec(m[0])?.[1];
        if (/(?<!\p{L})(?:chứng minh|chứng tỏ|rằng)$/u.test(before) || (subject && new RegExp(`${subject}(?!')`).test([...out.given, ...out.build].join(' ')))) continue;
      }
      if (kind === 'ask' && g.build && /^(?:qua|từ|trên|trong)/.test(m[0])) continue;
      if (kind === 'build') {
        // "từ A kẻ…", "trên tia … lấy…", "qua M kẻ…" là một bước; "kẻ OK vuông góc với SI" cũng vậy
        if (g.build && /^(?:từ|qua|trên|trong|hạ|ở|về|phía|(?:một )?mặt phẳng)/.test(s.slice(at)) && !/(?<!\p{L})(?:kẻ|lấy|vẽ|dựng|gọi|nối|cắt)(?!\p{L})/u.test(before)) continue;
        if (g.build && /^(?:qua|từ|trên|trong)/.test(m[0]) && /^(?:kẻ|vẽ|dựng|lấy)/.test(before) && !/(?:tại|là) [A-Z]'?$|vuông góc với|song song với/.test(before)) continue;
        if (g.given && /^(?:kẻ|vẽ|dựng|hạ)(?: các| hai| ba)?(?: đường (?:cao|kính|thẳng)| tiếp tuyến| cát tuyến| dây)?$/.test(before)) continue;
        if (/phía/.test(m[0]) && /^(?:kẻ|vẽ|dựng)/.test(before)) continue;
      }
      put(m.index);
      kind = next;
    }
    put(s.length);
  }
  // "từ điểm M nằm ngoài đường tròn tâm O kẻ…": đề mở đầu bằng bước dựng
  const ring = /(?:đường tròn|mặt cầu) tâm [A-Z]/.exec(text)?.[0];
  if (ring && !out.given.some((x) => /(?<!\p{L})cho(?!\p{L})/iu.test(x))) out.given.unshift(`cho ${ring}`);
  return out;
}

/** "trong mặt phẳng Oxy cho A 1 2": đọc tọa độ liền tên điểm → A(1;2); trong Oxyz là ba số */
export function coords(text: string): string {
  if (!/oxy|tọa độ|toạ độ/iu.test(text)) return text;
  const n = /oxyz|hệ (?:trục )?(?:tọa|toạ) độ không gian|trong không gian/iu.test(text) ? 3 : 2;
  const num = '(?:(?:âm|trừ) |-)?\\d+(?:,\\d+)?';
  let first = true;
  text = text.replace(/O là gốc(?: (?:tọa|toạ)(?: độ)?)?/giu, 'gốc tọa độ');
  return text.replace(new RegExp(`(?<![\\p{L}'])([A-Za-z](?:'| phẩy)?)((?: ${num}){${n}})(?! ?[\\d,]*\\d)`, 'gu'), (_, p: string, v: string) => {
    // "gốc tọa độ O" cũng là một điểm của hình
    const zero = first && /gốc (?:tọa|toạ)/iu.test(text) ? `O(${Array(n).fill(0).join(';')}) ` : '';
    first = false;
    return `${zero}${p.replace(' phẩy', "'").toUpperCase()}(${v.match(new RegExp(num, 'g'))!.map((x) => x.replace(/(?:âm|trừ) /, '-')).join(';')})`;
  }).replace(/gốc (?:tọa|toạ)(?: độ)?(?: O)?/giu, 'O')
    // đang đọc dở tọa độ của điểm sau: "A(1;4) B trừ"
    .replace(/(?<=\)) (?:và )?[A-Z]'?(?: (?:âm|trừ|-?\d+(?:,\d+)?))+$/u, '');
}

const PT = "[A-Z]'?(?![\\p{L}'])";
/** nhiều cách nói cùng một ý → cách nói mà các bước sau hiểu; chạy sau khi tên điểm đã viết hoa */
const PHRASES: [RegExp, string][] = (
  [
    [" (?:trong đó|còn lại|còn|ta có|người ta)(?= )", ''],
    ["(?<=(?:trung điểm|cạnh|đoạn|đoạn thẳng|của) )([A-Z]') ([A-Z]')(?![\\p{L}'])", '$1$2'],
    ["(?:điểm )?chính giữa (?:của )?(?=(?:cạnh |đoạn |đoạn thẳng |các |hai )*[A-Z]'?[A-Z])", 'trung điểm của '],
    // "gọi trung điểm của BC là M"
    [`(?:gọi )?(trung điểm|trọng tâm|trực tâm|giao điểm|chân đường cao|(?<=gọi )hình chiếu)((?:(?! là | gọi | trung điểm | trọng tâm ).){3,60}?) là (?:điểm )?(${PT})(?! là)`, 'gọi $3 là $1$2'],
    [`trùng (?:với )?(?:điểm )?(${PT}) là (trung điểm|trọng tâm|tâm)`, 'trùng với $2 $1'],
    ["(?:hai |2 )đường chéo(?: của (?:đáy|hình [\\p{L} ]+))? cắt nhau (?:tại|ở) (?:điểm )?([A-Z])(?![\\p{L}'])", 'gọi $1 là giao điểm hai đường chéo'],
    [`(?:điểm )?(${PT}) cách (?:tâm )?([A-Z]) một khoảng(?: bằng)?`, 'điểm $1 nằm ngoài đường tròn $2$1 bằng'],
    ['(?:mặt phẳng|mp) đáy(?! [A-Z]{3})', 'đáy'],
    [' không (?:cùng )?(?:nằm |thuộc )?(?:trong |trên )?(?:cùng )?(?:một|1) mặt phẳng', ' không đồng phẳng .'],
    ['mặt đất(?= [A-Z]{2}(?![\\p{L}]))', 'đoạn'],
    ['góc (nhọn |tù )?đỉnh O(?= .*cạnh thứ nhất)', 'góc $1xOy'],
    ['(?:cạnh|tia) thứ nhất', 'tia OX'],
    ['(?:cạnh|tia) thứ hai', 'tia OY'],
    ["tại (?:hai |2 )?điểm (?=[A-Z])", 'tại '],
    ["(?<=tâm [A-Z]'?) bán kính [Rr](?![\\p{L}\\d'=])(?! (?:bằng|=))", ''],
    // "… tại F và E H là giao điểm …"
    ["(?<=tại [A-Z]'?) và ([A-Z]'?)([A-Z]'?) là (?=giao|trung|trọng|trực|hình|điểm)", ' và $1 gọi $2 là '],
    [' đường thẳng (?:này|đó) cắt', ' cắt'],
    [" (?:với |trong đó )?(?:[A-Z]'?(?: và |, | )?)+là (?:các |hai )?tiếp điểm(?: khác [A-Z]'?)?(?= )", ''],
    ["(tiếp tuyến [A-Z]{2}(?: và)? [A-Z]{2}) và (?=[A-Z]{2} (?:bằng|dài))", '$1 biết '],
    // độ dài
    ["([A-Z]'?[A-Z]'?) và ([A-Z]'?[A-Z]'?)((?: song song(?: với nhau)?| vuông góc(?: với nhau)?)?) (?:có độ dài |dài |bằng )?lần lượt (?:là |bằng |dài )?(\\d+(?: cm)?|\\d*a(?: căn \\d+)?) và (\\d+(?: cm)?|\\d*a(?: căn \\d+)?)", '$1 và $2$3 $1 bằng $4 $2 bằng $5'],
    ["(?:có )?độ dài cạnh(?: bằng)?(?= (?:\\d|a |căn))", 'cạnh bằng'],
    ["(?:đều )?có độ dài(?: là| bằng)?", 'bằng'],
    ["(?<=[A-Z]'?[A-Z]'?) (?:dài|có độ dài|gấp)(?= \\d)", ' bằng'],
    ["(?:bằng |gấp )(?:1 |một )?rưỡi(?: lần)?", 'bằng 1,5'],
    ["(\\d+) rưỡi", '$1,5'],
    ["(?:bằng |gấp )?(?:2|hai) lần bán kính|gấp đôi bán kính", 'bằng 2R'],
    ["(?:bằng |gấp )?(?:3|ba) lần bán kính", 'bằng 3R'],
    ["(?<=(?:nón|trụ) .*)đường cao (?:[A-Z]'?[A-Z]'? )?(?=bằng|\\d|a )", 'chiều cao '],
    // "SA bằng a SB bằng b SC bằng c đôi một vuông góc"
    ["([A-Z]{2})( bằng \\S+(?: căn \\d+)?) ([A-Z]{2})( bằng \\S+(?: căn \\d+)?)(?: và)? ([A-Z]{2})( bằng \\S+(?: căn \\d+)?)(?: và)? đôi một vuông góc", '$1 $3 $5 đôi một vuông góc $1$2 $3$4 $5$6'],
    // dựng
    ["[Tt]ừ ([A-Z]) và ([A-Z]) (?:kẻ|vẽ) (?:các |hai )?tiếp tuyến \\1([A-Z])(?: và)? \\2([A-Z])(?: (?:với|đến|tới) đường tròn)?", 'kẻ tiếp tuyến $1$3 với đường tròn kẻ tiếp tuyến $2$4 với đường tròn'],
    ["(?:dựng|xác định|vẽ) điểm(?= [A-Z])", 'lấy điểm'],
    [`(?<=(?:cạnh|đoạn|tia|trên|thuộc) [A-Z]'?[A-Z]'?) với (?=[A-Z]'?[A-Z]'? (?:bằng|=))`, ' sao cho '],
    ["hạ (?=[A-Z]'?[A-Z]'?(?! là)(?![\\p{L}']))", 'kẻ '],
    ["[Cc]ho hai đường tròn tâm ([A-Z]'?) và (?:đường tròn )?(?:tâm )?([A-Z]'?)(?![\\p{L}'])", 'cho đường tròn tâm $1 và đường tròn tâm $2'],
  ] as [string, string][]
).map(([a, b]) => [new RegExp(a.startsWith('(?<') || a.startsWith(' ') ? a : `(?<!\\p{L})${a}`, 'gu'), b]);

/** từ thường ghép toàn chữ cái trùng tên điểm */
const WORDS = new Set('ba cao ca an do bao hai khi la co sao cho ma ta em im ha cung oan am'.split(' '));
/** Đã biết tên các đỉnh thì "aa phẩy", "2pc", "ob oc" viết thường cũng là tên. */
export function examNames(text: string): string {
  // Google viết thường tên đi sau tên loại đường: "đường cao ah", "trên đoạn ma", "bằng 2ha", "có tâm là o"
  text = text
    .replace(/(?<=(?:đường cao|trung tuyến|phân giác|đường kính|dây|dây cung|tiếp tuyến|cát tuyến|đoạn|đoạn thẳng|tia|cạnh) )(?!ra|ve|no|la|co|do|so)[a-z]{2}(?![\p{L}'])/gu, (w) => ([...w].some((c) => text.includes(c.toUpperCase())) ? w.toUpperCase() : w))
    .replace(/(?<=(?:bằng|=) (?:\d+ ?)?)[hm]a(?![\p{L}'])/gu, (w) => w.toUpperCase())
    .replace(/(?<=tâm (?:[\p{L} ]{0,20} )?là )o(?![\p{L}'])/gu, 'O');
  const known = new Set(text.match(/(?<![\p{L}'])(?:[A-Z]'?)+(?![\p{L}'])/gu)?.flatMap((w) => w.match(/[A-Z]/g)!) ?? []);
  const up = (w: string) => !WORDS.has(w) && [...w].every((c) => known.has(c.toUpperCase()));
  // "SA bằng a SB bằng b … biết a bằng 2 b bằng 3": thay số vào
  const letters = Object.fromEntries([...text.matchAll(/(?<=biết .*)(?<!\p{L})([a-d]) bằng (\d+)(?!\p{L})/gu)].map((m) => [m[1], m[2]]));
  if (Object.keys(letters).length > 1) text = text.replace(/(?<=[A-Z]'?[A-Z]'? bằng )[a-d](?!\p{L})/gu, (w) => letters[w] ?? w);
  const named = text
    // tên một chữ đọc thường: "gọi trung điểm của AB là m"
    .replace(/(?<=(?:trung điểm|trọng tâm|trực tâm|giao điểm|hình chiếu)[^.]{3,40} là )[b-z](?![\p{L}'])/gu, (w) => w.toUpperCase())
    .replace(/(?<=(?:thứ hai là|tại|khác) )[a-z](?![\p{L}'])/gu, (w) => w.toUpperCase())
    .replace(/(?<![\p{L}'])(\d+)?([a-z]{2,4})((?: phẩy)?)(?![\p{L}'])/gu, (all, d: string | undefined, w: string, prime: string, i: number) => (up(w) && !(/^(?:[cdkm]m)$/.test(w) && (d || /\d $/.test(text.slice(0, i)))) && !(w === 'so' && /^so (?:sánh|với)/.test(text.slice(i))) ? `${d ?? ''}${w.toUpperCase()}${prime ? "'" : ''}` : all))
    .replace(/(?<=[A-Z]) phẩy(?!\p{L})/gu, "'")
    // "ABB' A'": một mặt bên bị tách đôi
    .replace(/(?<![\p{L}'])([A-Z]{2}[A-Z]') ([A-Z]')(?![\p{L}'])/gu, '$1$2')
    // hình nón cho bằng thiết diện qua trục: đổi sang đường sinh / chiều cao
    .replace(/(hình nón(?:(?! bán kính ).)* bán kính (?:đáy )?(?:bằng )?)(a|\d+)(?![\p{L}\d])(.*?) thiết diện qua trục là (?:một )?tam giác (đều|vuông cân|vuông)/u, (_, h: string, r: string, mid: string, k: string) => `${h}${r} ${k === 'đều' ? `đường sinh bằng ${r === 'a' ? '2a' : 2 * +r}` : `chiều cao bằng ${r}`}${mid}`)
    // góc ở đỉnh hình nón → bán kính, chiều cao đúng tỉ lệ
    .replace(/(hình nón(?:(?! bán kính | đường sinh bằng | chiều cao bằng ).)*?) góc ở đỉnh (?:bằng |là )?(\d+) (?:độ|°)(?!.*(?:bán kính|đường sinh)(?: đáy)? (?:bằng )?[\da])/u, (_, h: string, d: string) => `${h} bán kính đáy bằng 3,0 chiều cao bằng ${(3 / Math.tan((+d * Math.PI) / 360)).toFixed(3).replace('.', ',')} . `)
    // tên của mặt phẳng không cần cho việc dựng
    .replace(/mặt phẳng \(?(?:alpha|anpha|an pha|beta|bê ta|α|β|P|Q)\)?(?= (?:đi )?(?:qua|chứa))/gu, 'mặt phẳng')
    .replace(/gọi \(?(?:alpha|anpha|an pha|beta|bê ta|α|β|P|Q)\)? là mặt phẳng(?= (?:đi )?(?:qua|chứa))/gu, 'dựng mặt phẳng');
  return PHRASES.reduce((t, [a, b]) => t.replace(a, b), named);
}
