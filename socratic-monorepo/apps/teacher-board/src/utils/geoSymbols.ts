/**
 * ĐỀ VIẾT BẰNG KÍ HIỆU (giáo viên tóm tắt đề lên bảng, không viết thành câu): đưa các cách ghi tắt về đúng câu chữ mà bộ dựng hình đã hiểu.
 * Chạy trong `normalizeProblem`, SAU khi kí hiệu đã thành chữ (⊥ → "vuông góc", ∥ → "song song", ∩ → "giao", ∈ → "thuộc", ∉ → "không thuộc",
 * △ → "tam giác"), viết tắt đã mở (tđ, pg, đk, tt…) và tên điểm đã thành chữ hoa. Mỗi luật là MỘT LOẠI cách ghi, không phải một đề cụ thể:
 *   - "X: vai trò"            "M: tđ BC", "AM: trung tuyến", "MA, MB: tt", "M, N: tđ AB, AC", "H: hình chiếu của A trên SB", "ABCD: hv"
 *   - "… : điều kiện"         "N ∈ CD: ∠MAN = 45°", "D ∈ MA: MD = MB"  (dấu hai chấm = "sao cho")
 *   - tập hợp                 "= {H}", "{A; B}"
 *   - giao của MỌI loại đường  "AO ∩ (O) = K", "(O) ∩ (O') = {A; B}", "tt tại C ∩ tt tại A = D", "(O; BC/2) ∩ AB = F", "P = SD ∩ (BMN)", "d = (SAB) ∩ (SCD)"
 *   - đường tròn ghi tắt      "(O) đk BC", "(O; BC/2)", "(A; AH)", "(I) nt ΔABC", "nửa (O)", "2 đk AB ⊥ CD", "⌢BC nhỏ"
 *   - "khác"                  "(C ≠ A, B)", "(M, N ≠ H)", "M ∉ (O)"
 *   - dấu phẩy ngăn hai mệnh đề ("AH ⊥ BC, HD ⊥ AB") thành dấu chấm phẩy để mỗi mệnh đề là một câu; dấu phẩy trong danh sách ("M, N", "AB, AC") giữ nguyên.
 */
const PT = "[A-Z]'?";
const SEG = `${PT}${PT}`;
/** đường tròn ghi bằng ngoặc: (O), (O; R), (O'; 3cm) */
const CIRC = `\\(\\s*${PT}\\s*(?:[;,][^()]*)?\\)`;
/** mặt phẳng ghi bằng ngoặc: (ABC), (A'BD), (ABCD) */
const PLANE = `\\(\\s*(?:${PT}){3,5}\\s*\\)`;
const B = "(?<![\\p{L}A-Z'])";
const E = "(?![\\p{L}A-Z'])";
const re = (src: string, flags = 'gu') => new RegExp(src, flags);

/** vai trò của MỘT ĐIỂM đứng sau dấu hai chấm */
const POINT_ROLE = 'trung điểm|trọng tâm|trực tâm|tâm|hình chiếu|chân|giao điểm|điểm|đối xứng|tiếp điểm|đỉnh';
/** vai trò của MỘT ĐOẠN/ĐƯỜNG đứng sau dấu hai chấm */
const LINE_ROLE = 'trung tuyến|đường trung tuyến|đường cao|phân giác|đường phân giác|tia phân giác|đường kính|tiếp tuyến|dây cung|dây|cát tuyến|đường trung bình|đường trung trực|trung trực|bán kính|đường chéo';

/** Quan hệ đứng ngay sau tên → phần sau dấu phẩy là một mệnh đề mới ("…, HD ⊥ AB", "…, BD ∩ CE = H", "…, K đối xứng H qua M"). */
const RELATION = 'vuông góc|song song|giao|cắt|đối xứng|trùng|không thuộc|=|<|>|≤|≥';
/** Vị ngữ dùng được cho cả một danh sách chủ ngữ ("M, N là…", "AD, BE, CF cắt nhau tại H", "OA, OB, OC đôi một vuông góc"). */
const LIST_PRED = `lần lượt\\s*(?:là|thuộc)|là|thuộc|:|nằm|cắt nhau|đồng quy|đôi một|cùng|thẳng hàng|(?:vuông góc|song song)\\s*(?:với\\s*)?nhau`;

/** Mảnh sau dấu phẩy mở đầu một mệnh đề mới ("…, đường chéo BD cắt…", "…, đường thẳng MN cắt…", "…, qua N kẻ…"). */
const CLAUSE_START = /^\s*(?:đường chéo|(?:hai\s+)?đường thẳng\s+(?:[A-Z]'?){2}\s+(?:cắt|giao)|qua|từ|gọi|trên\s+(?:đoạn|cạnh|tia|cung|nửa|đường))(?![\p{L}])/iu;
/** "kẻ / vẽ / lấy" mở mệnh đề mới, trừ khi mảnh trước là "qua X…", "từ X…", "trên …", "tại …", "lấy X…" (ngữ cảnh dùng chung: "qua D kẻ …, kẻ …"). */
const VERB_START = /^\s*(?:kẻ|vẽ|lấy|dựng)(?![\p{L}])/iu;
const SHARED_CTX = /^\s*(?:qua|từ|trên|tại|lấy)(?![\p{L}])/iu;

/** Tách theo dấu phẩy ở ngoài ngoặc. */
function splitTopCommas(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

const NAMES_ONLY = re(`^\\s*(?:và\\s*)?(?:${PT}){1,5}(?:\\s*và\\s*(?:${PT}){1,5})*\\s*$`, 'u');
/** mở đầu một danh sách chủ ngữ: chỉ có tên, có thể sau động từ / tên loại đường ("Gọi M", "đường cao AD", "kẻ hai tiếp tuyến MA", "các điểm A") */
const LIST_HEAD = re(`^[\\s(]*(?!.*(?:tam giác|tứ giác|hình|chóp|lăng trụ|tứ diện|đường tròn|đáy|trực tâm|trọng tâm|trung điểm|tâm|tiếp điểm))(?:(?:\\p{Lu}?[\\p{Ll}]+|\\d+)\\s+)*(?:${PT}){1,5}\\s*$`, 'u');

/** "tam giác ABC có hai trung tuyến BM", "…có các đường cao AD": mảnh kết thúc bằng loại đường SỐ NHIỀU + một đoạn cũng mở đầu danh sách chủ ngữ */
const ROLE_LIST_HEAD = re(`(?<![\\p{L}])(?:hai|ba|các|[23])\\s+(?:đường\\s+)?(?:cao|trung tuyến|phân giác|tia phân giác|đường kính|tiếp tuyến|dây|đường chéo)\\s+${SEG}\\s*$`, 'u');
const isListHead = (chunk: string) => LIST_HEAD.test(chunk) || ROLE_LIST_HEAD.test(chunk);
/** số chữ cái của tên đầu tiên trong mảnh (1 = điểm, 2 = đoạn, 3 = tam giác/góc…) để biết hai mảnh có cùng loại không */
const kindOf = (chunk: string) => (ROLE_LIST_HEAD.test(chunk) ? 2 : (re(`${B}(?:${PT}){1,5}${E}`, 'u').exec(chunk)?.[0].replace(/'/g, '').length ?? 0));
/** mảnh kết thúc bằng một tên (để biết tên đứng sau dấu phẩy có thể là phần đuôi của danh sách "… tại F, E") */
const tailKind = (chunk: string) => (re(`${B}((?:${PT}){1,5})\\s*$`, 'u').exec(chunk)?.[1].replace(/'/g, '').length ?? 0);

/**
 * Dấu phẩy ngăn hai mệnh đề viết bằng kí hiệu → "; " (ngoài ngoặc): vế sau mở đầu bằng TÊN + quan hệ ("HD ⊥ AB", "AC ∩ BD = O", "M ∈ AB", "N là tđ CD")
 * hoặc bằng một đường tròn/mặt phẳng trong ngoặc. Dấu phẩy của danh sách giữ nguyên: "M, N là…", "cắt AB, AC lần lượt tại F, E", "tiếp tuyến MA, MB".
 * Danh sách chủ ngữ đứng sau một mệnh đề khác ("M ngoài (O), MA, MB là tiếp tuyến") thì dấu phẩy TRƯỚC danh sách thành ranh giới.
 * Nhờ đó mỗi mệnh đề là một câu riêng (bộ dựng đường tròn đọc từng câu, mỗi loại quan hệ một lần cho mỗi câu).
 */
export function commasToClauses(t: string): string {
  const sents = t.split(/(?<=[;\n]|\.(?=\s))/);
  const open = (x: string) => (x.match(/\(/g) ?? []).length > (x.match(/\)/g) ?? []).length;
  return sents
    .map((sent, k) => {
      // ";" trong "(O; R)" cũng cắt câu: mảnh đầu của câu này còn thuộc câu trước nếu câu trước còn ngoặc mở
      let lead = '';
      for (let j = k - 1; j >= 0 && open(sents[j]); j--) lead = sents[j] + lead;
      const chunks = splitTopCommas(sent);
      if (chunks.length < 2) return sent;
      const sep: string[] = chunks.map(() => ',');
      let list = isListHead(chunks[0]) ? 0 : -1; // mảnh mở đầu danh sách chủ ngữ đang chờ vị ngữ (−1: không có)
      for (let i = 1; i < chunks.length; i++) {
        const right = chunks[i];
        const head = re(`^\\s*(?:(?:${PT}){1,5})(?:\\s*và\\s*(?:${PT}){1,5})*\\s*(${LIST_PRED}|${RELATION})?`, 'u').exec(right);
        const namesOnly = NAMES_ONLY.test(right);
        let boundary = false;
        // "(O), (O') tiếp xúc / cắt nhau": hai đường tròn là chủ ngữ chung, không tách
        const pairCircles = re(`^\\s*(?:hai\\s*đường tròn\\s*)?${CIRC}\\s*$`, 'u').test(chunks[i - 1]) && re(`^\\s*${CIRC}\\s*(?:tiếp xúc|cắt nhau)`, 'u').test(right);
        if (!pairCircles && re(`^\\s*(?:${CIRC}|${PLANE}\\s*(?:giao|vuông góc|song song|cắt))`, 'u').test(right)) boundary = true;
        // mệnh đề mới mở bằng tên loại đường / động từ dựng hình ("…và CD, đường chéo BD cắt…", "…, đường thẳng MN cắt…", "…, lấy điểm M…")
        else if (CLAUSE_START.test(right) || (VERB_START.test(right) && !SHARED_CTX.test((i === 1 ? lead : '') + chunks[i - 1]))) boundary = true;
        else if (head?.[1] && re(`^(?:${LIST_PRED})$`, 'u').test(head[1])) {
          // vị ngữ của cả danh sách: dãy mảnh chỉ gồm tên CÙNG LOẠI (điểm với điểm, đoạn với đoạn) đứng ngay trước nó, tính từ `list`
          if (list >= 0 && !chunks.slice(list + 1, i).every((c) => NAMES_ONLY.test(c))) list = -1;
          while (list >= 0 && list < i && kindOf(chunks[list]) !== kindOf(right)) list = list + 1 < i ? list + 1 : -1;
          const subjectList = list >= 0;
          // "…tại A, M: tđ BC": vai trò sau dấu hai chấm có MỘT đối tượng thì chủ ngữ chỉ có một tên (A là đuôi mệnh đề trước)
          let objs = 1;
          while (i + objs < chunks.length && NAMES_ONLY.test(chunks[i + objs].replace(/[;.\s]+$/u, ''))) objs++;
          objs += (right.match(/\svà\s/gu) ?? []).length;
          const roleWithObject = re(`[:：]\\s*(?:là\\s*)?(?:${POINT_ROLE})\\s*(?:của\\s*)?(?:cạnh\\s*|đoạn(?: thẳng)?\\s*|tam giác\\s*)?(?:${PT}){2,3}${E}`, 'u').test(right);
          if (subjectList && head[1] === ':' && roleWithObject && objs === 1 && i > list) {
            sep[i] = ';';
            list = -1;
            continue;
          }
          if (subjectList && list > 0 && NAMES_ONLY.test(chunks[list])) {
            // danh sách đứng sau một mệnh đề khác. Mệnh đề ấy kết thúc bằng tên cùng loại ("… tại F, E, M là tđ BC") thì các tên đầu có thể là
            // phần đuôi của nó: chủ ngữ chỉ gồm số tên bằng số đối tượng của vị ngữ ("M, N là tđ AB, AC" có hai)
            let from = list;
            if (tailKind(chunks[list - 1]) === kindOf(right)) {
              let objs = 1;
              while (i + objs < chunks.length && NAMES_ONLY.test(chunks[i + objs].replace(/[;.\s]+$/u, ''))) objs++;
              objs += (right.match(/\svà\s/gu) ?? []).length;
              // "lần lượt" có ít nhất hai chủ ngữ ("…tại H, M, N lần lượt : tđ AH và CD")
              if (/lần lượt/u.test(right)) objs = Math.max(objs, 2);
              from = Math.max(list, i - (objs - 1));
            }
            sep[from] = ';';
          } else if (!subjectList) boundary = true;
          list = -1;
        } else if (head?.[1]) boundary = true;
        if (boundary) {
          sep[i] = ';';
          // "…, gọi M, N lần lượt là…": mảnh mở mệnh đề mới vẫn có thể là đầu danh sách chủ ngữ
          list = isListHead(right) ? i : -1;
        } else if (namesOnly) {
          if (list < 0) list = i; // có thể là đầu một danh sách chủ ngữ mới ("…, MA, MB là tiếp tuyến") hoặc đuôi danh sách cũ ("trên AB, AC")
        } else if (isListHead(right)) list = i; // "…, các đường cao AD, BE, CF cắt nhau tại H"
        else if (!head) list = -1;
      }
      return chunks.map((c, i) => (i ? sep[i] : '') + c).join('');
    })
    .join('');
}

/**
 * Phân giác NGOÀI viết đủ kiểu → hai dạng mà bộ dựng hiểu: "phân giác ngoài AD" (D trên đường thẳng cạnh đối) và
 * "phân giác ngoài tại A cắt PQ tại D" / "phân giác ngoài tại A" (chỉ kẻ đường). Phải chạy trước các luật phân giác TRONG
 * (nếu không "AD là phân giác ngoài" bị đọc thành phân giác trong AD).
 */
export function externalBisectors(t0: string): string {
  const ANG = `(?:(?:của|tại|ở)\\s*)?(?:góc\\s*|đỉnh\\s*)?(?:${PT}(${PT})${PT}|(${PT}))(?![\\p{L}A-Z'])`;
  const TRI = `(?:\\s*(?:của\\s*)?(?:tam giác\\s*)?(?:${PT}){3}(?![\\p{L}A-Z']))?`;
  const PG = `(?:(?:đường|tia)\\s*)?phân giác\\s*ngoài`;
  let t = t0;
  // "D = pg ngoài góc A ∩ BC", "pg ngoài ∠BAC ∩ BC = D"
  t = t.replace(re(`${B}(${PT})\\s*=\\s*${PG}\\s*${ANG}${TRI}\\s*giao\\s*(${SEG})${E}`), (_w, d: string, v1?: string, v2?: string, pq?: string) => `phân giác ngoài tại ${v1 ?? v2} cắt ${pq} tại ${d}`);
  t = t.replace(re(`${PG}\\s*${ANG}${TRI}\\s*giao\\s*(${SEG})\\s*(?:=|tại)\\s*(${PT})${E}`), (_w, v1?: string, v2?: string, pq?: string, d?: string) => `phân giác ngoài tại ${v1 ?? v2} cắt ${pq} tại ${d}`);
  // "phân giác ngoài (của) góc A (của ΔABC) cắt (đường thẳng) BC tại D", "… cắt (O) tại F"
  t = t.replace(re(`${PG}\\s*${ANG}${TRI}\\s*,?\\s*cắt\\s*(?:đường thẳng\\s*|cạnh\\s*|tia\\s*|đoạn(?: thẳng)?\\s*|đường tròn\\s*)?(${SEG}|${CIRC})\\s*(?:tại|ở)\\s*(?:điểm\\s*)?(${PT})${E}`), (_w, v1?: string, v2?: string, pq?: string, d?: string) => `phân giác ngoài tại ${v1 ?? v2} cắt ${pq} tại ${d}`);
  // "AD: phân giác ngoài", "AD là (đường) phân giác ngoài (của góc A / góc BAC)"
  t = t.replace(re(`${B}(${PT})(${PT})\\s*(?:[:：]|là)\\s*(?:một\\s*)?${PG}(?:\\s*${ANG})?${TRI}`), (w, a: string, d: string, v1?: string, v2?: string) => ((v1 ?? v2 ?? a) === a ? `phân giác ngoài ${a}${d}` : w));
  // "D là chân (đường) phân giác ngoài (kẻ từ / của) góc A"
  t = t.replace(re(`${B}(${PT})\\s*(?:[:：]|là)\\s*chân\\s*(?:của\\s*)?${PG}\\s*(?:kẻ từ\\s*|xuất phát từ\\s*|từ\\s*)?${ANG}${TRI}`), (_w, d: string, v1?: string, v2?: string) => `phân giác ngoài ${v1 ?? v2}${d}`);
  // "phân giác AD ngoài" (vai trò viết sau tên), "pg ngoài AD" giữ nguyên; "phân giác ngoài góc A" (chỉ kẻ đường)
  t = t.replace(re(`phân giác\\s*(${SEG})\\s*ngoài${E}`), 'phân giác ngoài $1');
  t = t.replace(re(`${PG}\\s*${ANG}${TRI}`), (_w, v1?: string, v2?: string) => `phân giác ngoài tại ${v1 ?? v2}`);
  return t;
}

export function expandSymbols(t0: string): string {
  let t = externalBisectors(t0);
  // ---- tập hợp: "= {H}", "{A; B}", "\{H\}"
  t = t.replace(/\\([{}])/g, '$1');
  t = t.replace(re(`\\{\\s*(${PT})\\s*\\}`), '$1').replace(re(`\\{\\s*(${PT})\\s*[;,]\\s*(${PT})\\s*\\}`), '$1, $2');
  // gạch đầu dòng, đánh số "(1)", "1)" ở đầu dòng của khối GT
  t = t.replace(/(^|[\n;])\s*(?:[•●▪◦‣·*+]|[-–—](?=\s))\s*/gu, '$1');
  t = t.replace(/(^|[\n;])\s*\(\s*\d\s*\)\s*/gu, '$1');
  t = commasToClauses(t);
  // "M, N lần lượt : tđ AB, CD" (dấu hai chấm thay "là")
  t = t.replace(/lần lượt\s*:\s*/gu, 'lần lượt là ');

  // ---- "khác": "(C ≠ A, B)", "(M, N ≠ H)", "(E khác D)" là lời dặn, không dựng gì; "M không thuộc (O)" khi kẻ tiếp tuyến/cát tuyến từ M = M nằm ngoài
  t = t.replace(re(`\\(\\s*(?:${PT}\\s*(?:,|và)\\s*)*${PT}\\s*(?:≠|khác)\\s*(?:${PT}\\s*(?:,|và)\\s*)*${PT}\\s*\\)`), ' ');
  t = t.replace(re(`,\\s*(?:≠|khác)\\s*${PT}\\s*(?=\\))`), '');
  t = t.replace(/≠/g, ' khác ');
  t = t.replace(re(`${B}(${PT})\\s*không thuộc\\s*(${CIRC})`), 'điểm $1 nằm ngoài $2');
  t = t.replace(re(`(^|[;,.\\n]\\s*)(?:điểm\\s*)?(${PT})\\s*(?:ở\\s*)?ngoài\\s*(${CIRC}|đường tròn)`), '$1điểm $2 nằm ngoài $3');

  // ---- dấu hai chấm
  // nhãn đứng đầu không mang nghĩa hình học
  t = t.replace(/(^|[;\n.]\s*)(?:Oxy|Oxyz|mp Oxy|hệ Oxy|hệ trục Oxy)\s*[:：]\s*/giu, '$1');
  // "đáy: ΔABC", "đáy ABCD: hv" → "đáy là …"
  t = t.replace(re(`(đáy(?:\\s*(?:${PT}){3,4})?)\\s*[:：]\\s*(?=tam giác|hình|tứ giác)`), '$1 là ');
  // "M, N: tđ AB, AC" → "M, N lần lượt là trung điểm AB, AC"; "M: tđ BC" → "M là trung điểm BC"; "H: trực tâm"; "D: đối xứng của H qua M"
  t = t.replace(re(`${B}((?:${PT}\\s*(?:,|và)\\s*)+${PT})\\s*[:：]\\s*(?=(?:${POINT_ROLE})(?![\\p{L}]))`), '$1 lần lượt là ');
  t = t.replace(re(`${B}(${PT})\\s*[:：]\\s*(?=(?:${POINT_ROLE})(?![\\p{L}]))`), '$1 là ');
  // "AM: trung tuyến", "MA, MB: tiếp tuyến", "AD, BE, CF: đường cao"
  t = t.replace(re(`${B}((?:${SEG}\\s*(?:,|và)\\s*)+${SEG})\\s*[:：]\\s*(?:(?:hai|ba|các|[23])\\s*)?(${LINE_ROLE})(?![\\p{L}])`), (_w: string, list: string, role: string) => `${role} ${list}`);
  t = t.replace(re(`${B}(${SEG})\\s*[:：]\\s*(?=(?:${LINE_ROLE})(?![\\p{L}]))`), '$1 là ');
  // "MBC: cát tuyến"
  t = t.replace(re(`${B}((?:${PT}){3})\\s*[:：]\\s*cát tuyến`), 'cát tuyến $1');
  t = t.replace(re(`${B}(${SEG})\\s*là\\s*(?:một\\s*)?(dây cung|dây)(?![\\p{L}])`), '$2 $1');
  // "Ax, By: tt"
  t = t.replace(re(`${B}((?:[A-Z][a-z]\\s*(?:,|và)\\s*)*[A-Z][a-z])\\s*[:：]\\s*(?:(?:hai|các|2)\\s*)?(tiếp tuyến|tia tiếp tuyến)`), '$2 $1');
  // "tam giác ABC: …", "hình vuông ABCD: …" → dấu phẩy
  t = t.replace(re(`((?:tam giác|tứ giác|hình\\s+[\\p{L} ]{2,20}?|tứ diện|lăng trụ[\\p{L} ]*?|chóp[\\p{L} ]*?)\\s*(?:${PT}\\.)?(?:${PT}){3,8}(?:\\.(?:${PT}){3,4})?)\\s*[:：]`), '$1,');
  // "N ∈ CD: ∠MAN = 45°", "D ∈ tia MA: MD = MB", "A: OA = 2R" → "sao cho"
  t = t.replace(re(`(thuộc\\s*(?:cạnh\\s*|đoạn(?: thẳng)?\\s*|tia\\s*(?:đối\\s*(?:của\\s*)?tia\\s*)?|cung\\s*(?:nhỏ\\s*|lớn\\s*)?)?${SEG}(?:\\s*(?:nhỏ|lớn))?)\\s*[:：]\\s*`), '$1 sao cho ');
  t = t.replace(re(`(^|[;,.\\n]\\s*)(${PT})\\s*[:：]\\s*(?=${SEG}\\s*=)`), '$1điểm $2 sao cho ');

  // ---- thiếu chữ chỉ hình: "ABCD nt (O)", "ABC nt (O)" ở đầu mệnh đề
  t = t.replace(re(`(^|[;.\\n]\\s*)((?:${PT}){3,4})\\s+(?=(?:nội|ngoại)\\s*tiếp(?![\\p{L}]))`), (_w: string, pre: string, ns: string) => `${pre}${ns.replace(/'/g, '').length === 3 ? 'tam giác' : 'tứ giác'} ${ns} `);
  // "đường tròn nội tiếp (I)" (không nói của tam giác nào) → của tam giác đầu tiên trong đề
  const tri0 = re(`tam giác\\s*(?:[\\p{Ll}]+\\s+)*((?:${PT}){3})${E}`, 'u').exec(t)?.[1];
  if (tri0) t = t.replace(re(`đường tròn\\s*(nội|ngoại)\\s*tiếp\\s*\\(\\s*(${PT})\\s*\\)(?!\\s*(?:của\\s*)?tam giác)`), `đường tròn ($2) $1 tiếp tam giác ${tri0}`);
  // "dây XY ⊥ AB tại C" viết thiếu chữ "dây": "MN ⊥ AB tại C (M, N ∈ (O))"
  t = t.replace(re(`${B}(${PT})(${PT})(\\s*vuông góc\\s*(?:với\\s*)?${SEG}(?:\\s*tại\\s*${PT})?)\\s*\\(\\s*\\1\\s*(?:,|và)\\s*\\2\\s*thuộc\\s*${CIRC}\\s*\\)`), 'dây $1$2$3');
  // tiếp điểm ghi trong ngoặc sau tiếp tuyến ("(A, B ∈ (O))", "(A, B là tiếp điểm)", "(D: tiếp điểm khác H)"): tiếp tuyến đã xác định chúng
  t = t.replace(re(`(tiếp tuyến(?:\\s*của\\s*${CIRC})?\\s*(?:${SEG}\\s*(?:,|và)\\s*)*${SEG}(?:\\s*(?:của|với|tới)\\s*(?:đường tròn\\s*)?${CIRC})?)\\s*\\(\\s*(?:${PT}\\s*(?:,|và)\\s*)*${PT}\\s*(?:thuộc\\s*${CIRC}|(?:lần lượt\\s*)?là\\s*(?:các\\s*|hai\\s*)?tiếp điểm[^()]*)\\s*\\)`), '$1');
  // "A, B ∈ (O)" → "A thuộc (O); B thuộc (O)"
  t = t.replace(re(`${B}((?:${PT}\\s*(?:,|và)\\s*)+${PT})\\s*thuộc\\s*(${CIRC})`), (_w: string, list: string, c: string) => (list.match(re(PT)) ?? []).map((n) => `${n} thuộc ${c}`).join('; '));
  // "(O; R), AB = 2R" (dây dài 2R là đường kính), "AB = 2R: đk"
  t = t.replace(re(`${B}(${SEG})\\s*=\\s*2\\s*[Rr]\\s*[:：]\\s*(?:là\\s*)?đường kính`), 'đường kính $1 = 2R');
  t = t.replace(re(`(\\(\\s*(${PT})\\s*[;,]\\s*[Rr]\\s*\\))\\s*[,;]\\s*(${PT})(${PT})\\s*=\\s*2\\s*[Rr](?![\\p{L}\\d])`), (w: string, c: string, o: string, a: string, b: string) => (a === o || b === o ? w : `${c} đường kính ${a}${b}`));
  // "Ax, By là (hai) tiếp tuyến" → "tiếp tuyến Ax, By"
  t = t.replace(re(`${B}((?:[A-Z][a-z]\\s*(?:,|và)\\s*)+[A-Z][a-z])\\s*(?:lần lượt\\s*)?là\\s*(?:(?:hai|các|2)\\s*)?(?:tia\\s*)?tiếp tuyến`), 'tiếp tuyến $1');
  // "tiếp tuyến BM, CN" kẻ từ HAI điểm khác nhau → từng tiếp tuyến một
  t = t.replace(re(`tiếp tuyến\\s*(${PT})(${PT})\\s*(?:,|và)\\s*(?!\\1)(${PT})(${PT})${E}`), 'tiếp tuyến $1$2; tiếp tuyến $3$4');
  // góc giữa đường và mặt, giữa hai mặt ghi bằng ngoặc: "(SC, (ABCD)) = 60°", "((SBC), (ABCD)) = 60°"
  t = t.replace(re(`(?:góc\\s*)?\\(\\s*(${SEG}|${PLANE})\\s*[,;]\\s*(${PLANE}|đáy)\\s*\\)\\s*(?:=|bằng)\\s*(\\d+(?:[.,]\\d+)?\\s*°)`), 'góc giữa $1 và $2 bằng $3');

  // ---- cung: "⌢BC nhỏ" (cleanHandwritten đã đổi "⌢BC" → "cung BC")
  t = t.replace(re(`cung\\s*(${SEG})\\s*(nhỏ|lớn)(?![\\p{L}])`), 'cung $2 $1');

  // ---- đường tròn ghi tắt
  t = t.replace(re(`(\\(\\s*${PT}\\s*[;,]\\s*(?:[Rr]\\s*=\\s*)?\\d+(?:[.,]\\d+)?)\\s*(?:cm|dm|mm|m)\\s*\\)`), '$1)');
  t = t.replace(re(`(?<!đường tròn\\s*)(?<![\\p{L}])[Nn]ửa\\s*(?=${CIRC})`), 'nửa đường tròn ');
  // "(O; BC/2)" = đường tròn (O) đường kính BC; "(A; AH)" = đường tròn tâm A bán kính AH
  t = t.replace(re(`(?:đường tròn\\s*)?\\(\\s*(${PT})\\s*[;,]\\s*(?:(${SEG})\\s*/\\s*2|\\(\\(\\s*(${SEG})\\s*\\)/\\(\\s*2\\s*\\)\\))\\s*\\)`), (_w: string, o: string, s1?: string, s2?: string) => `đường tròn (${o}) đường kính ${s1 ?? s2}`);
  t = t.replace(re(`(?:đường tròn\\s*)?\\(\\s*(${PT})\\s*[;,]\\s*(${SEG})\\s*\\)`), (w: string, o: string, s: string) => (s.includes(o) ? `đường tròn tâm ${o} bán kính ${s}` : w));
  // "(O) đường kính BC", "(I) nội tiếp tam giác ABC", "(O) ngoại tiếp tam giác ABC" thiếu chữ "đường tròn"
  t = t.replace(re(`(?<!đường tròn\\s*)(?<!tâm\\s*)(${CIRC})\\s*(?=đường kính\\s*${SEG}|(?:nội|ngoại)\\s*tiếp\\s*(?:tam giác|tứ giác))`), 'đường tròn $1 ');
  // "2 đk AB ⊥ CD", "đk AB ⊥ đk CD" → "hai đường kính AB và CD vuông góc"
  t = t.replace(re(`(?:(?:hai|2)\\s*)?đường kính\\s*(${SEG})\\s*vuông góc\\s*(?:với\\s*)?(?:đường kính\\s*)?(${SEG})${E}`), 'hai đường kính $1 và $2 vuông góc');
  t = t.replace(re(`đường kính\\s*(${SEG})\\s*(?:,|;|và)\\s*đường kính\\s*(${SEG})\\s*(?:,|;|và)\\s*(?:\\1\\s*vuông góc\\s*(?:với\\s*)?\\2|\\2\\s*vuông góc\\s*(?:với\\s*)?\\1)${E}`), 'hai đường kính $1 và $2 vuông góc');

  // ---- giao: đưa "X = A giao B" về "A giao B = X", rồi xét từng loại vế
  const OPER = `(?:${CIRC}|${PLANE}|${SEG}|tiếp tuyến\\s*tại\\s*${PT}(?:\\s*của\\s*${CIRC})?|đường tròn\\s*${CIRC}(?:\\s*đường kính\\s*${SEG})?|đường tròn\\s*tâm\\s*${PT}\\s*bán kính\\s*${SEG})`;
  t = t.replace(re(`${B}(${PT}|[a-z])\\s*=\\s*(${OPER})\\s*giao\\s*(${OPER})${E}`), '$2 giao $3 = $1');
  // một vế dùng chung: "đtr đk AH ∩ AB = E, ∩ AC = F" → "đường tròn đường kính AH cắt AB tại E; đường tròn đường kính AH cắt AC tại F"
  const DIA = `đường tròn\\s*đường kính\\s*${SEG}`;
  t = t.replace(re(`${B}(${OPER}|${DIA})\\s*giao\\s*(${SEG}|${CIRC})\\s*(?:=|tại)\\s*(${PT})((?:\\s*[,;]\\s*giao\\s*(?:${SEG}|${CIRC})\\s*(?:=|tại)\\s*${PT})+)${E}`), (_m, x: string, y: string, p: string, rest: string) =>
    [`${x} giao ${y} = ${p}`, ...[...rest.matchAll(re(`giao\\s*(${SEG}|${CIRC})\\s*(?:=|tại)\\s*(${PT})`))].map((q) => `${x} giao ${q[1]} = ${q[2]}`)].join('; '));
  t = t.replace(re(`${B}(${DIA})\\s*giao\\s*(${SEG})\\s*(?:=|tại)\\s*(${PT})${E}`), '$1 cắt $2 tại $3');
  // ba đường đồng quy: "AD ∩ BE ∩ CF = H"
  t = t.replace(re(`${B}(${SEG})\\s*giao\\s*(${SEG})\\s*giao\\s*${SEG}\\s*(=|tại)\\s*(${PT})${E}`), '$1 giao $2 $3 $4');
  // hai đường tròn: "(O) ∩ (O') = A, B"
  t = t.replace(re(`(?:đường tròn\\s*)?(${CIRC})\\s*giao\\s*(?:đường tròn\\s*)?(${CIRC})\\s*(?:=|tại)\\s*(${PT})\\s*(?:,|;|và)\\s*(${PT})${E}`), 'hai đường tròn $1 và $2 cắt nhau tại $3 và $4');
  // mặt phẳng trước, đường thẳng sau: "(BMN) ∩ SD = P" → "SD giao (BMN) = P"
  t = t.replace(re(`(${PLANE})\\s*giao\\s*(${SEG})\\s*(=|tại)\\s*(${PT})${E}`), '$2 giao $1 $3 $4');
  // đường thẳng với đường tròn (hai chiều): "AO ∩ (O) = K", "(O; BC/2) ∩ AB = F"
  t = t.replace(re(`${B}(${SEG})\\s*giao\\s*((?:đường tròn\\s*)?${CIRC})\\s*(?:=|tại)\\s*(${PT})${E}`), '$1 cắt $2 tại $3');
  t = t.replace(re(`((?:đường tròn\\s*)?${CIRC}(?:\\s*đường kính\\s*${SEG})?|đường tròn\\s*tâm\\s*${PT}\\s*bán kính\\s*${SEG})\\s*giao\\s*(${SEG})\\s*(?:=|tại)\\s*(${PT})${E}`), '$1 cắt $2 tại $3');
  // tiếp tuyến tại một điểm với đường khác: "tt tại C ∩ tt tại A = D", "tt tại A của (O) ∩ BC = D"
  t = t.replace(re(`(tiếp tuyến\\s*tại\\s*${PT}(?:\\s*của\\s*${CIRC})?)\\s*giao\\s*(tiếp tuyến\\s*tại\\s*${PT}|${SEG})\\s*(?:=|tại)\\s*(${PT})${E}`), '$1 cắt $2 tại $3');

  // ---- dấu phẩy ngăn mệnh đề
  t = commasToClauses(t);
  t = attachDanglingCircle(t);
  t = canonicalPolyClauses(t);
  return t;
}

/**
 * Mệnh đề "nội tiếp / ngoại tiếp (O)" KHÔNG có chủ ngữ ("ΔABC cân, AH ⊥ BC, nội tiếp (O)") nói về đa giác gần nhất phía trước;
 * trước đây nó dính vào mệnh đề liền trước ("AH vuông góc BC, nội tiếp (O)") nên đường tròn (O) bị bỏ lặng lẽ.
 * Viết lại thành mệnh đề đầy đủ: "; tam giác ABC nội tiếp đường tròn (O)".
 */
export function attachDanglingCircle(t: string): string {
  const POLY = /(tam giác|tứ giác|hình vuông|hình chữ nhật|hình thang(?: cân| vuông)?|hình thoi|hình bình hành|ngũ giác|lục giác)\s+((?:[A-Z]'?){3,6})(?![A-Za-z'])/gu;
  return t.replace(re(`([,;]\\s*|\\s+và\\s+)(nội tiếp|ngoại tiếp)\\s*(?:đường tròn\\s*)?(?:tâm\\s*(${PT})(?![\\p{L}'])|(${CIRC}))`), (m, sep: string, kind: string, ctr: string | undefined, circ: string | undefined, at: number) => {
    // mệnh đề luôn tách bằng dấu phẩy / chấm phẩy / "và" nên không có chủ ngữ; "ΔABC, nội tiếp (O)" → "ΔABC; tam giác ABC nội tiếp đường tròn (O)"
    const before = t.slice(0, at);
    let last: RegExpExecArray | null = null;
    for (const x of before.matchAll(POLY)) last = x as RegExpExecArray;
    if (!last) return m;
    return `; ${last[1]} ${last[2]} ${kind} đường tròn ${circ ?? `(${ctr})`}`;
  });
}

const SPECIAL_QUAD = 'hình vuông|hình chữ nhật|hình thang cân|hình thang vuông|hình thang|hình thoi|hình bình hành';
/**
 * Đưa các cách nói về đường tròn của một đa giác về dạng bộ dựng hình hiểu đúng:
 *  - "hình vuông ABCD nội tiếp (O)": ĐA GIÁC nội tiếp đường tròn = đường tròn NGOẠI tiếp (trước bị đọc thành đường tròn nội tiếp, báo "chỉ vẽ được cho tam giác")
 *    → "hình vuông ABCD; tứ giác ABCD nội tiếp đường tròn (O)" (giữ tên hình để vẫn vẽ hình vuông);
 *  - "tam giác ABC ngoại tiếp (đường tròn) (I)", "đường tròn (I) nội tiếp tam giác ABC", "(I) là đường tròn nội tiếp" → "tam giác ABC có đường tròn nội tiếp (I)";
 *  - "phân giác (của) góc A" (một chữ) trong đề có tam giác ABC → "phân giác góc BAC".
 */
export function canonicalPolyClauses(t: string): string {
  t = t.replace(re(`(${SPECIAL_QUAD})\\s*((?:${PT}){4})(?![A-Za-z'])((?:\\s*(?:có|với|tâm)?[^;.,]{0,0})?)\\s*nội tiếp\\s*(?:trong\\s*)?(?:đường tròn\\s*)?(?:tâm\\s*(${PT})(?![\\p{L}'])|(${CIRC}))`), (_m, w: string, nm: string, _x: string, ctr?: string, circ?: string) => {
    // "tứ giác ABCD nội tiếp (O)" làm mất dạng hình (vuông, chữ nhật…): nói theo tâm đường tròn ngoại tiếp thì giữ được hình
    const o = ctr ?? /\(\s*([A-Z]'?)/.exec(circ ?? '')?.[1] ?? 'O';
    // không lặp tên hình sau "tâm": "tâm hình thang …" bị hiểu là giao hai đường chéo; "tứ giác … nội tiếp" thì đặt lại đỉnh, mất dạng hình
    return `${w} ${nm}; ${o} là tâm đường tròn ngoại tiếp ${nm}`;
  });
  t = t.replace(re(`tam giác\\s*((?:${PT}){3})(?![A-Za-z'])\\s*ngoại tiếp\\s*(?:đường tròn\\s*)?(?:tâm\\s*(${PT})(?![\\p{L}'])|(${CIRC}))`), (_m, nm: string, ctr?: string, circ?: string) => `tam giác ${nm} có đường tròn ${circ ?? `(${ctr})`} nội tiếp tam giác ${nm}`);
  t = t.replace(re(`(?:^|(?<=[;.\\n]\\s*))đường tròn\\s*(${CIRC})\\s*nội tiếp\\s*tam giác\\s*((?:${PT}){3})(?![A-Za-z'])`), (_m, circ: string, nm: string) => `tam giác ${nm} có đường tròn ${circ} nội tiếp tam giác ${nm}`);
  // "(đường) phân giác AD (của góc BAC) cắt (O) tại E" → "phân giác AD; AD cắt đường tròn tại E" (trước: E bị đặt trùng C)
  t = t.replace(re(`(?:[Tt]ia\\s*|[Đđ]ường\\s*)?phân giác\\s*(?:trong\\s*)?(${PT})(${PT})(?:\\s*(?:của\\s*)?góc\\s*(?:${PT}){1,3})?\\s*cắt\\s*(?:lại\\s*)?(?:đường tròn\\s*)?(?:${CIRC}|đường tròn)\\s*(?:tại|ở)\\s*(?:điểm\\s*)?(?:thứ\\s*hai\\s*)?(${PT})(?![A-Za-z'])`), 'phân giác $1$2; $1$2 cắt đường tròn tại $3');
  // "Đường tròn (O), dây BC; A thuộc cung lớn BC. Các đường cao BE, CF cắt nhau tại H": không ghi "tam giác ABC" nhưng đường cao kẻ từ B, C
  // chỉ có nghĩa với tam giác của ba điểm đã có (A, B, C) → thêm "tam giác ABC" trước mệnh đề đường cao (trước: báo "chưa hiểu H là trực tâm")
  if (!/tam giác|tứ giác|hình\s+(?:vuông|chữ nhật|thang|thoi|bình hành|chóp|lăng trụ|hộp)|S\.[A-Z]/u.test(t)) {
    const alt = re(`(?:[Cc]ác\\s*)?(?:hai\\s*)?(?:đường cao|đcao)\\s+(${PT})(${PT})\\s*(?:,|và)\\s*(${PT})(${PT})`).exec(t);
    if (alt) {
      const before = t.slice(0, alt.index);
      const centers = new Set([...before.matchAll(re(`\\(\\s*(${PT})`))].map((x) => x[1]).concat([...before.matchAll(re(`tâm\\s*(${PT})`))].map((x) => x[1])));
      // mọi tên điểm đã nhắc, kể cả trong tên đoạn ("dây BC"): cụm chữ hoa đứng riêng, tách từng điểm
      const seen = [...new Set([...before.matchAll(/(?<![\p{L}])((?:[A-Z]'?){1,4})(?![\p{Ll}'])/gu)].flatMap((x) => x[1].match(/[A-Z]'?/g) ?? []))].filter((n) => !centers.has(n));
      const [p1, p2] = [alt[1], alt[3]];
      const third = seen.filter((n) => n !== p1 && n !== p2);
      if (seen.includes(p1) && seen.includes(p2) && third.length === 1) {
        const v = [third[0], p1, p2].sort().join('');
        t = t.slice(0, alt.index) + `tam giác ${v}; ` + t.slice(alt.index);
      }
    }
  }
  const tri = /tam giác\s+((?:[A-Z]'?){3})(?![A-Za-z'])/u.exec(t);
  if (tri) {
    const ns = tri[1].match(/[A-Z]'?/g)!;
    t = t.replace(re(`(${CIRC})\\s*là\\s*đường tròn\\s*nội tiếp(?!\\s*(?:tam giác|tứ giác))`), (_m, circ: string) => `tam giác ${tri[1]} có đường tròn ${circ} nội tiếp tam giác ${tri[1]}`);
    // không đụng "chân đường phân giác (trong) góc A" (đã có cách đọc riêng)
    t = t.replace(re(`(?<!chân\\s*(?:của\\s*)?(?:đường\\s*)?)(phân giác(?:\\s*trong)?(?:\\s*của)?\\s*góc\\s*)(${PT})(?![A-Za-z'])`), (m, head: string, v: string) => {
      const i = ns.indexOf(v);
      return i < 0 ? m : `${head}${ns[(i + 1) % 3]}${v}${ns[(i + 2) % 3]}`;
    });
  }
  return t;
}

const SUB_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
/** chữ cái dùng làm tên thay cho tên có chỉ số (ưu tiên chữ ít gặp trong đề); R để dành cho bán kính */
const ALIAS_POOL = 'ZYXWUTQPLKJGFVEDNMIH';

/**
 * Tên điểm có CHỈ SỐ (A₁, A_1, A_{1}, A1 như chữ viết tay đọc ra, (O₁), (O_1; R_1)): bộ dựng chỉ hiểu tên một chữ cái (có thể kèm '),
 * nên mỗi tên có chỉ số được thay bằng một chữ cái hoa CHƯA xuất hiện trong đề; `alias` giữ chữ thay → tên hiển thị ("Z" → "A₁").
 * Chữ R kèm số (R₁, R2) là bán kính, giữ nguyên dạng chữ "R1".
 */
export function aliasSubscripts(raw: string): {text: string; alias: Record<string, string>} {
  // trước tên: không phải chữ thường (một từ) hay dấu \ (lệnh LaTeX); "AA1", "B1C1" là các tên viết liền
  const TOK = /(?<![\p{Ll}\\])([A-Z])(?:_\s*\{\s*(\d{1,2})\s*\}|_(\d)|([₀-₉]{1,2})|(\d)(?!\d|[.,]\d|\s*(?:cm|dm|mm|m|°|độ)(?![\p{L}])))/gu;
  const found = new Map<string, string>(); // khóa "A1" → tên hiển thị "A₁"
  const all = [...raw.matchAll(TOK)];
  const key = (m: RegExpMatchArray) => `${m[1]}${m[2] ?? m[3] ?? m[5] ?? [...(m[4] ?? '')].map((c) => String(SUB_DIGITS.indexOf(c))).join('')}`;
  const keys = new Set(all.map(key));
  // số viết liền không có kí hiệu chỉ số ("B2") có thể là bình phương đọc sai ("AB2 = BH.BC"): chỉ nhận chỉ số 1, hoặc khi đề có cả X1
  const plainOk = (m: RegExpMatchArray) => !m[5] || m[5] === '1' || keys.has(`${m[1]}1`);
  for (const m of all) {
    if (m[1] === 'R' || !plainOk(m)) continue;
    const k = key(m);
    found.set(k, `${m[1]}${[...k.slice(1)].map((c) => SUB_DIGITS[+c]).join('')}`);
  }
  if (!found.size) return {text: raw, alias: {}};
  const used = new Set(raw.replace(TOK, ' ').match(/[A-Z]/g) ?? []);
  const free = [...ALIAS_POOL].filter((c) => !used.has(c));
  const key2alias = new Map<string, string>();
  const alias: Record<string, string> = {};
  for (const [k, shown] of found) {
    const a = free.shift();
    if (!a) break;
    key2alias.set(k, a);
    alias[a] = shown;
  }
  const text = raw.replace(TOK, (w: string, L: string, a?: string, b?: string, u?: string, c?: string) => {
    const d = a ?? b ?? c ?? [...(u ?? '')].map((ch) => String(SUB_DIGITS.indexOf(ch))).join('');
    if (L === 'R') return `R${d}`;
    return key2alias.get(`${L}${d}`) ?? w;
  });
  return {text, alias};
}

/** Tên hiển thị của một tên điểm trong bộ dựng (đổi chữ thay về tên có chỉ số, giữ dấu phẩy trên). */
export const shownName = (n: string, alias?: Record<string, string>): string => (alias && alias[n[0]] ? alias[n[0]] + n.slice(1) : n);

/** Đổi mọi tên điểm (chữ thay) trong một câu nhắn về tên hiển thị. */
export const shownText = (s: string, alias?: Record<string, string>): string =>
  alias && Object.keys(alias).length ? s.replace(/(?<![\p{L}])([A-Z]'?(?:[A-Z]'?)*)(?![\p{L}])/gu, (w) => w.replace(/[A-Z]/g, (c) => alias[c] ?? c)) : s;
