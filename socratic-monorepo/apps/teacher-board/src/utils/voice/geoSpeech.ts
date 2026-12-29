/**
 * LỜI NÓI → HÌNH HỌC trên bảng: cả đoạn đang nói được đọc lại từ đầu mỗi lần chữ đổi, dựng trên hình lúc bắt đầu nói (`base`),
 * nên máy nghe sửa lại một chữ thì hình sửa theo, không chồng thêm nét. Thuần tính toán; bảng lo việc vẽ (SmartboardCanvas) và nhịp nghe (voiceBuild).
 */
import {buildScene, type GeoScene} from '../geometryProblem';
import {coords, examNames, examParts, examText, type ExamParts} from './geoExam';
import {fitScene, projections} from './geoFit';
import {freshAt, freshFigure, geoNames, numbers} from './geoNames';
import {geoOrder, splitOrders, strange, twoParallelograms, type GeoAct} from './geoOrder';

export interface GeoHeard {
  scene: GeoScene;
  /** lời nêu một hình mới (không phải vẽ thêm vào hình đang có) */
  fresh: boolean;
  /** chắc chắn là hình học (có tên các đỉnh): lời lạ đi sau không làm mất hình */
  sure?: boolean;
  done: string[];
  missed: string[];
  tells: string[];
  /** việc của khung hình (hoàn tác bước cũ, khai triển…): phần lời đứng sau nó chờ làm xong mới đọc tiếp */
  act?: GeoAct;
  /** câu báo của việc `act` */
  actSay?: string;
  /** số từ đã đọc hết, tính cả việc `act` */
  words?: number;
  /** câu hỏi đi kèm ("tính BC", "chứng minh…"): giao cho Hỏi đáp */
  ask?: string;
}

/** đã gọi tên hình đủ rõ: ba đỉnh trở lên, hoặc đường tròn có tâm */
const SURE = /[A-Z]'?(?:\.?[A-Z]'?){2}|(?<!\p{L})tâm [A-Z](?!\p{L})/u;
export const ASKS = /^(?:(?:hãy|em hãy|các em hãy|rồi|và)\s+)?(?:tính|hỏi|chứng minh|so sánh|giải thích|vì sao|tại sao|tìm (?:độ dài|diện tích|thể tích|giá trị|số đo))(?!\p{L})|(?:là|hình|mấy|được) gì(?!\p{L})|bao nhiêu|như thế nào|\?/iu;
/** mở đầu của một lệnh vẽ thêm; mảnh khác đứng sau tên hình là điều kiện của hình ("SA vuông góc với đáy", "AB bằng 3") */
const ADDS = /^(?:(?:rồi|sau đó|tiếp theo|bây giờ|và|xong|hãy|giờ)\s+)*(?:gọi|thêm|vẽ|nối|kẻ|lấy|dựng|hạ|qua|từ|xóa|xoá|bỏ|tô|cắt|đo|ẩn|hiện|đánh dấu|đổi tên|khai triển|gập|hoàn tác|làm lại|trải|thiết diện|mặt phẳng|giao tuyến|trung điểm|kéo|xoay|quay|lật|nghiêng|nâng|hạ|đưa|dịch|dời|đẩy|di chuyển|phóng|thu|nhìn|về góc|to|nhỏ|lấy)(?!\p{L})|^(?:điểm\s+)?[A-Z]'?(?:\s*(?:,|và)?\s*[A-Z]'?)*\s+(?:lần lượt\s+)?(?:là|thuộc|nằm|đối xứng)(?!\p{L})/u;
/** "nữa", "tiếp đi": làm lại việc vừa rồi */
export const MORE = /^(?:(?:cho|rồi|và)\s+)*(?:(?:thêm|một)\s+)*(?:(?:chút|tí|ít)\s+)?(?:nữa|tiếp|lần nữa)(?:\s+(?:đi|nào|nhé|nữa|lên))*$/iu;
/** lời có việc của khung hình thì đọc từng lệnh; còn lại là đề */
const HANDS = /(?<!\p{L})(?:xoay|quay(?! quanh)|nâng|phóng|thu nhỏ|tô|xóa|xoá|hoàn tác|khai triển|gập|trải|ẩn|hiện|dịch|dời|lật|nghiêng|đổi tên|kéo (?:điểm|đỉnh)|hạ đỉnh|(?<!số |để )đo (?:góc|độ dài|đoạn|cạnh|khoảng cách)|to lên|to ra|nhỏ lại|nữa)(?!\p{L})/iu;
const EXAM = /(?<!\p{L})(?:biết|lần lượt|chứng minh|tính|xác định|tìm|hỏi|bao nhiêu|khẳng định|mệnh đề|có|bằng|góc|kẻ|tiếp tuyến|nội tiếp)(?!\p{L})/iu;

/** ý của phần cho mà là một bước dựng ("đường cao AH", "dây CD vuông góc với AB tại H") */
const STEP = /(?<!\p{L})(?:đường cao|trung tuyến|phân giác|trung trực|cắt|tiếp|dây|trọng tâm|trực tâm|trung điểm|giao|nằm|thuộc|hình chiếu|vuông góc|đường kính|đối xứng)(?!\p{L})/u;

const LINE = /^cho (?:đoạn thẳng|đường thẳng|đoạn) ([A-Z])([A-Z])(?![\p{L}'])/iu;
/** lời chú, không phải việc dựng: "B C là các tiếp điểm", "ở phía ngoài tam giác" đứng riêng; "từ A" còn dư */
const NOTE = /(?:^| )(?:(?:với |trong đó )?(?:[A-Z]'?(?: và |, | )?)+là (?:các |hai )?tiếp điểm(?: khác [A-Z]'?)?|từ [A-Z]'?)$|^(?:gọi |lấy )?(?:điểm )?(?:O là )?(?:[A-Z]'?\([^()]*\)(?: và |, | )?)+$|^(?:ra |ở |về )?phía ngoài(?: tam giác| tứ giác| hình \p{L}+)?(?: [A-Z]+)?$/u;

/** "mặt phẳng ABM cắt SC, SD lần lượt tại N, P" → mỗi cạnh một giao điểm */
function planeCuts(step: string): string[] {
  const m = /^(?:mặt phẳng |mp )?\(?((?:[A-Z]'?){3,4})\)? cắt (.+)$/u.exec(step);
  if (!m) return [step.replace(/(?<=cắt )\(((?:[A-Z]'?){3,4})\)/u, 'mặt phẳng $1')];
  const [edges, at] = [m[2].split(/ (?:tại|ở) /)[0], m[2].match(/(?: tại| ở)(?: điểm)?((?: (?:và )?[A-Z]'?(?![\p{L}']))+)/gu)?.flatMap((x) => x.match(/[A-Z]'?/g)!) ?? []];
  const lines = (at.length > 1 ? m[2] : edges).match(/(?<![\p{L}'])[A-Z]'?[A-Z]'?(?![\p{L}'])/gu)?.filter((x) => x.replace(/'/g, '').length === 2) ?? [];
  return lines.length && lines.length === at.length ? lines.map((l, i) => `${l} cắt mặt phẳng ${m[1]} tại ${at[i]}`) : [step];
}

/** đưa cách nói của đề về cách nói mà từng bước dựng hiểu */
function plain(step: string): string[] {
  const s = step
    .replace(/(?<=(?:lên|trên|xuống|với|qua|cắt) )(?:các )?(?:đường thẳng|đường chéo|tia) (?=[A-Z]'?[A-Z]'?(?![\p{L}']))/gu, '')
    .replace(/ của (?:nửa )?đường tròn(?: tâm [A-Z]| đó| này)?(?= (?:cắt|ở|tại))/u, '')
    // số đo đi kèm bước dựng: bộ chỉnh hình đọc riêng
    .replace(/(?<=(?:kẻ|vẽ|lấy) (?:(?! sao cho | biết ).)*) và [A-Z]'?[A-Z]'? (?:bằng|=) .*$/u, '')
    .replace(/(?<= (?:tại|cắt|trên) .*) khác (?:điểm )?[A-Z]'?(?: và [A-Z]'?)?(?![\p{L}'])/u, '')
    .replace(/ không đi qua tâm| cố định| thay đổi| di động| di chuyển/gu, '')
    .replace(/đồng quy (?:tại|ở)|vuông góc (?:với )?nhau (?:tại|ở)/u, 'cắt nhau tại')
    .replace(/^(?:gọi |lấy )?(?:điểm )?([A-Z]'?) là (?:một )?điểm (bất k[ìỳ] )?(?:nằm )?(?:trên|thuộc) /u, 'lấy điểm $1 $2trên ')
    .replace(/^điểm ([A-Z]'?) trên /u, 'điểm $1 thuộc ')
    .replace(/^(?:kẻ )?đường (?:thẳng )?vuông góc với ([A-Z]{2}) tại ([A-Z]) (?=cắt)/u, 'qua $2 kẻ đường thẳng vuông góc với $1 ');
  // "trên tia Ox lấy hai điểm A và C sao cho …": đặt từng điểm, điều kiện để bộ chỉnh hình lo
  const ray = /^trên O([XYZ]) (?:lần lượt )?lấy (?:các |hai )?(?:điểm )?([A-Z]'?)(?:(?: và |, | )([A-Z]'?)(?![\p{L}']))?/u.exec(s);
  if (ray) return [ray[2], ray[3]].filter(Boolean).map((n) => `lấy điểm ${n} trên O${ray[1]}`);
  const from = /^(?:qua|từ) (?:điểm )?[A-Z]'? (?:kẻ|vẽ) (?=đường thẳng )/u.exec(s)?.[0];
  return (from ? s.replace(/ và (?:kẻ |vẽ )?(?=đường thẳng (?:song song|vuông góc))/gu, ` và là ${from}`) : s)
    .split(/ và là (?=qua|từ)|(?<=(?:là|thuộc|trên|lấy) .*) và (?=(?:điểm )?[A-Z]'?(?: [A-Z]'?)* (?:lần lượt )?(?:là|thuộc) |[A-Z]'?[A-Z]'? là )/u)
    .flatMap((x) => {
      // "AH là đường cao của tam giác SAB"
      const h = /^(?:gọi |kẻ )?([A-Z]'?)([A-Z]'?) là (?:đường )?(cao|trung tuyến) (?:của |trong )?tam giác ((?:[A-Z]'?){3})$/u.exec(x);
      const rest = h ? h[4].match(/[A-Z]'?/g)!.filter((n) => n !== h[1]) : [];
      if (h && rest.length === 2) return [h[3] === 'cao' ? `${h[2]} là hình chiếu của ${h[1]} lên ${rest.join('')}` : `${h[2]} là trung điểm ${rest.join('')}`];
      // "M N lần lượt là trọng tâm của các tam giác ABC và ABD"
      const l = /^(?:gọi |lấy )?(?:các |hai |ba )?(?:điểm )?((?:[A-Z]'?(?: và |, | )?){2,}) ?lần lượt là (trung điểm|trọng tâm|trực tâm|hình chiếu(?: vuông góc)? của (?:điểm )?[A-Z]'?)(?= (?:của|lên|trên|xuống)) (.+)$/u.exec(x);
      const names = l?.[1].match(/[A-Z]'?/g) ?? [];
      const on = l?.[3].match(/(?<![\p{L}'])(?:[A-Z]'?){2,4}(?![\p{L}'])/gu) ?? [];
      return l && names.length === on.length ? names.map((n, i) => `${n} là ${l[2]} ${/chiếu/.test(l[2]) ? 'lên' : l[2] === 'trung điểm' ? 'của' : 'của tam giác'} ${on[i]}`) : [x];
    });
}

/** Đọc một đề: hình của đề, từng bước dựng thêm; câu hỏi để riêng, không vẽ hộ đáp án. */
/** đề mở đầu bằng thứ không phải tên một hình: góc xOy, đoạn thẳng, hai đoạn cắt nhau, hai hình bình hành chung cạnh, bài toán thực tế */
function opening(p: ExamParts): GeoScene | null {
  const g = p.given[0];
  const all = p.given.join(', ');
  const angle = /góc (?:nhọn |tù |vuông )?(xOy)(?: (?:nhọn|tù|vuông))?(?: (?:bằng|=|có số đo(?: bằng| là)?) (\d+) ?(?:độ|°))?/u.exec(all);
  if (angle) {
    const deg = angle[2] ?? (/góc tù|xOy tù/.test(all) ? '120' : /góc vuông|xOy vuông/.test(all) ? '90' : '');
    return rays(buildScene(`Cho góc xOy${deg && ` bằng ${deg}°`}${/phân giác (?:của góc xOy (?:là )?)?O[zZ]|O[zZ] là (?:tia )?phân giác/u.test(all) ? ', tia phân giác Oz' : ''}`).scene, true);
  }
  const line = LINE.exec(g);
  if (line) {
    const scene = freshFigure(`cho ${line[1]}(0;0), ${line[2]}(6;0)`);
    return scene && {...scene, title: `Đoạn thẳng ${line[1]}${line[2]}`};
  }
  const two = /hai (?:đoạn thẳng|đường thẳng|đoạn) ([A-Z])([A-Z]) và ([A-Z])([A-Z]) cắt nhau(?: tại ([A-Z]))?/u.exec(all);
  if (two) {
    const [, a, b, c, d, o] = two;
    const mid = /trung điểm (?:của )?(?:mỗi|cả hai)/u.test(all);
    const scene = mid ? freshFigure(`cho hình bình hành ${a}${c}${b}${d}`) : freshFigure(`cho ${a}(0;0), ${b}(6;2), ${c}(1;4), ${d}(6;-2)`);
    if (o) p.build.unshift(`gọi ${o} là giao điểm của ${a}${b} và ${c}${d}`);
    return scene && {...scene, title: `Hai đoạn thẳng ${a}${b}, ${c}${d}`, edges: [[a, b], [c, d]]};
  }
  const pair = /hai hình (?:bình hành|vuông|chữ nhật|thoi) ([A-Z]{4}) và ([A-Z]{4})/u.exec(all);
  if (pair && pair[1].slice(0, 2) === pair[2].slice(0, 2) && new Set(pair[1] + pair[2]).size === 6) return twoParallelograms(pair[1], pair[2]);
  // bài toán thực tế chỉ nêu ba điểm: "một người đứng tại A nhìn đỉnh C của tòa tháp…"
  const names = Array.from(new Set((`${all} ${p.build.join(' ')}`.match(/(?<![\p{L}'])[A-Z]{1,3}(?![\p{L}'])/gu) ?? []).join('')));
  return names.length === 3 && /góc [A-Z]{3}|vuông góc/u.test(all) ? freshFigure(`cho tam giác ${names.sort().join('')}`) : null;
}

/** tia Ox, Oy: bộ đọc đề đặt điểm phụ "#W" nhãn "x"; khi làm lệnh thì gọi là X để "tia OX", "MH vuông góc với OX" chạy như mọi đường khác */
function rays<T extends GeoScene | null>(sc: T, open: boolean): T {
  if (!sc) return sc;
  // "vẽ tia phân giác Oz của góc xOy": điểm Z vừa dựng cũng chỉ là tên tia
  if (!open && sc.merged.X?.[0] === 'x' && sc.pts.Z && !sc.merged.Z) sc = {...sc, merged: {...sc.merged, Z: ['z']}};
  let s = '';
  for (const [k, ls] of Object.entries(sc.merged)) {
    const up = ls[0]?.toUpperCase();
    if (!/^[a-z]$/.test(ls[0] ?? '')) continue;
    if (open ? k.startsWith('#') && !sc.pts[up] : k === up) s = (s || JSON.stringify(sc)).replaceAll(`"${k}"`, `"${open ? up : `#${k}`}"`);
  }
  return s ? (JSON.parse(s) as T) : sc;
}

function readExam(text: string): GeoHeard | null {
  const p = examParts(examNames(text));
  if (!p.given.length) return null;
  // khung hình: đọc được nhiều điều kiện nhất có thể; ý đầu dài quá thì bớt đuôi
  let scene: GeoScene | null = null;
  const used: string[] = [];
  for (const [i, g] of p.given.entries()) {
    let next = freshFigure([...used, g].join(', '));
    if (!i) for (let w = g.split(' '); !next && w.length > 3; ) next = freshFigure((w = w.slice(0, -1)).join(' '));
    if (next && (!scene || next.ignored.length <= scene.ignored.length)) {
      scene = next;
      used.push(g);
    }
  }
  scene ??= opening(p);
  if (!scene) return null;
  for (const k of ['given', 'build'] as const) p[k] = p[k].map((x) => x.replace(/xOy/g, 'XOY'));
  // đề tọa độ: điểm nào cũng phải ở đúng chỗ; hình dựng theo tên thì giữ cạnh, đặt lại điểm
  const spots: string[] = [...p.given, ...p.build].join(' ').match(/[A-Z]'?\(-?\d[^()]*\)/g) ?? [];
  // "tứ diện OMNP" trong hệ tọa độ: O là gốc
  if (spots.length && !spots.some((x) => x[0] === 'O') && /(?<![\p{L}'])(?=(?:[A-Z]'?){2,}(?![\p{L}']))[A-Z']*O/u.test([...p.given, ...p.build, ...p.ask].join(' '))) spots.push(`O(${spots[0].split(';').map(() => 0).join(';')})`);
  const placed = spots.length > 1 ? freshFigure(`cho ${spots.join(', ')}`) : null;
  if (placed && placed.order.some((n) => !scene!.pts[n] || Math.hypot(...placed.pts[n].map((v, i) => v - scene!.pts[n][i])) > 1e-6) && scene.order.every((n) => placed.pts[n] || n.startsWith('#')))
    scene = {...placed, title: scene.title, edges: scene.edges, faces: scene.faces};
  const out: GeoHeard = {scene: {...scene, ignored: []}, fresh: true, sure: SURE.test(text), done: [], missed: [], tells: []};
  const has = (n: string) => !!out.scene.pts[n];
  /** bước chưa dựng được vì nhắc tới điểm mà đề nêu ở phía sau */
  const partly: string[] = [];
  let later: {step: string; miss: string}[] = [];
  const run = (steps: string[], quiet = false) => {
    for (const full of steps.flatMap(plain).flatMap(planeCuts)) {
      const step = full.replace(NOTE, '').trim();
      if (!step) continue;
      const r = geoOrder(out.scene, geoNames(step, out.scene.order.filter((n) => !n.startsWith('#'))));
      if (r && 'scene' in r) {
        const prior = out.scene;
        out.scene = r.scene;
        // phần của bước chưa làm được phải nằm ở lời báo, không lẫn trong việc đã vẽ
        const undone = r.say.match(/(?:^|, )Chưa [^,]+/gu) ?? [];
        out.done.push(undone.reduce((t, x) => t.replace(x, ''), r.say).replace(/^, /, ''));
        for (const x of undone) partly.push(x.replace(/^, /, ''));
        // điểm phụ máy tự đặt tên trùng chỗ với điểm của đề: lấy tên của đề
        const twin = /([A-Z]'?) trùng ([A-Z]'?)$/u.exec(r.say);
        const swap = twin && !new RegExp(`(?<![\\p{L}'])[A-Z']*${twin[2]}(?!')[A-Z']*(?![\\p{L}'])`, 'u').test(text) ? geoOrder(prior, `đổi tên ${twin[2]} thành ${twin[1]}`) : null;
        if (swap && 'scene' in swap) out.scene = swap.scene;
      } else if (!quiet && (!r || 'miss' in r)) later.push({step, miss: r ? r.miss : `Chưa dựng được: ${step}`});
    }
  };
  // chỉnh cho đúng mọi số đo và điều kiện
  const told = numbers(p.given.join(', '));
  run(projections(told).filter((x) => !has(x.split(' ')[0])), true);
  const fit = fitScene(out.scene, told);
  out.scene = fit.scene;
  const lead = /^cho (?!đường tròn tâm [A-Z]'? và đường tròn)(?:(?:đoạn thẳng|đường thẳng|đoạn) [A-Z]{2}|(?:nửa )?đường tròn tâm [A-Z](?: bán kính (?:= )?R)?|tam giác [A-Z]{3}(?: (?:nhọn|đều|cân|vuông|vuông cân)(?: tại [A-Z])?)?)(?: và| có)? ?/u;
  const before = out.done.length;
  run([...fit.rest.map((x) => x.replace(lead, '')).filter((x) => STEP.test(x) && (x.match(/(?<!\p{L})[A-Z]'?(?=[A-Z' ]|$)|(?<=[A-Z'])[A-Z]'?/gu) ?? []).some((n) => !has(n))), ...p.build].flatMap(splitOrders));
  // điều kiện nhắc tới điểm vừa dựng thêm
  for (let k = 0; k < 4 && later.length; k++) {
    const again = later.map((x) => x.step);
    later = [];
    run(again);
    // "lấy điểm M trên AB sao cho …" chưa đọc được điều kiện: đặt điểm trước, bộ chỉnh hình lo điều kiện
    if (k) {
      const heads = later.filter((x) => / (?:sao cho|thỏa mãn|biết) /u.test(x.step));
      later = later.filter((x) => !heads.includes(x));
      run(heads.map((x) => x.step.split(/ (?:sao cho|thỏa mãn|biết) /u)[0]));
    }
  }
  out.missed = [...later.map((x) => x.miss), ...partly];
  // "điểm A nằm ngoài đường tròn": bước sau đã đặt đúng chỗ thì thôi báo
  out.missed = out.missed.filter((x) => {
    const n = /điểm ([A-Z]) (?:nằm |ở )?(?:bên )?ngoài đường tròn/u.exec(x)?.[1];
    const c = out.scene.circles?.[0];
    return !(n && c && has(n) && Math.hypot(...out.scene.pts[n].map((v, i) => v - c.center[i])) > c.r);
  });
  const last = p.build.length || out.done.length > before ? fitScene(out.scene, told, numbers(p.build.join(', '))) : fit;
  if (last.broken.length <= fit.broken.length) out.scene = last.scene;
  // "hạ SA vuông góc với đáy và SA bằng a": không phải bước dựng mà là điều kiện, bộ chỉnh hình đã lo
  const solved = later.filter((x) => {
    const ns = [...x.step.matchAll(/(?<![\p{L}'])(?:[A-Z]'?)+(?![\p{L}'])/gu)].flatMap((m) => m[0].match(/[A-Z]'?/g)!);
    return ns.length > 1 && ns.every(has) && !last.rest.some((r) => /[A-Z]'?[A-Z]/.test(r) && numbers(x.step).includes(r));
  });
  out.missed = out.missed.filter((x) => !solved.some((y) => y.miss === x));
  out.missed.push(...last.rest.filter((x) => p.given.length && /(?<!\p{L})[A-Z]'?[A-Z]/u.test(x) && /[=°]|bằng \d/.test(x) && !/= ?\d*[rR]$/.test(x)).map((x) => `Chưa hiểu điều kiện "${x}"`));
  out.missed.push(...last.rest.filter((x) => /^(?:đường cao|(?:đường )?trung tuyến|(?:đường |tia )?phân giác|đường kính|dây)(?: \p{Ll}+){1,2}$/u.test(x)).map((x) => `Chưa nghe rõ tên điểm trong "${x}"`));
  out.missed.push(...last.broken.map((x) => `Chưa dựng đúng điều kiện "${x}"`));
  // điểm đề nêu ở phần cho mà hình không có thì phải nói ra
  const named = [...p.given, ...p.build].join(' ').match(/(?<![\p{L}'])(?:[A-Z]'?)+(?![\p{L}'])/gu) ?? [];
  const absent = [...new Set(named.flatMap((w) => w.match(/[A-Z]'?/g)!))].filter((n) => n !== 'R' && !has(n));
  if (absent.length) out.missed.push(`Hình còn thiếu điểm ${absent.join(', ')}`);
  if (p.ask.length) out.ask = p.ask.join('. ');
  return out;
}
const count = (s: string) => s.split(/\s+/).filter(Boolean).length;

// ------------------------------------------------------------------ sửa hình bằng lời
/** lịch sử lời đã dựng nên hình: sửa một chỗ thì dựng lại từ đây, các bước vẽ thêm sau đó vẫn còn */
// shortcut: chỉ lời nói được dựng lại; nét thêm bằng công cụ, điểm kéo tay mất khi sửa (hoàn tác lấy lại được). Ghi cả thao tác tay vào `cmds` nếu cần.
interface Told {
  head: string | null;
  root: GeoScene;
  cmds: string[];
}
type Voiced = GeoScene & {told?: Told};
const toldOf = (sc: Voiced): Told => sc.told ?? {head: sc.parts[0]?.text || null, root: sc, cmds: []};
const withTold = (sc: GeoScene, head: string | null, root: GeoScene, cmds: string[]): Voiced => ({...sc, told: {head, root: {...root, told: undefined} as Voiced, cmds}});

/** lời đệm, giọng ba miền: bỏ đi không đổi ý lệnh */
function bare(text: string): string {
  return text
    .normalize('NFC')
    .replace(/(?<!\p{L})(?:cho (?:thầy|cô|mình|em|tôi)|(?:giúp|giùm|dùm|hộ)(?: (?:thầy|cô|mình|em|tôi))?|cho tụi nhỏ(?: (?:coi|xem))?|bây giờ|xem nào|ừm|ừ|ờ|nào|thử|coi|ha|hỉ|hí|ni|nhé|nhá|nha|ạ|luôn|cái(?= (?:đường|hình|đoạn|điểm|trung|giao|góc|tam|tứ|cạnh|chân|nhé|nhá|đi)(?!\p{L})|$))(?!\p{L})/giu, ' ')
    .replace(/(?<!\p{L})xíu(?!\p{L})/giu, 'chút')
    .replace(/(?<!\p{L})qua (?:bên )?(?=(?:phải|trái)(?!\p{L}))/giu, 'sang ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:(?:rồi|và|thôi|giờ)\s+)+/iu, '')
    // "ngay tại A kẻ cái tiếp tuyến", "nối đỉnh B với …", "góc ở đỉnh C", "làm cái hình thoi EFGH"
    .replace(/(?<!\p{L})(?:ngay |nay )?tại (?:điểm |đỉnh )?([A-Z])[,]? (?=(?:kẻ|dựng|vẽ)(?!\p{L}))/giu, (_m, p: string) => `qua ${p.toUpperCase()} `)
    .replace(/(?<=(?<!\p{L})(?:kẻ|dựng|vẽ) )(?:cãi|cái|một) (?=(?:tiếp tuyến|đường))/giu, '')
    .replace(/^qua ([A-Z]) (?:kẻ|dựng|vẽ) tiếp tuyến$/iu, 'kẻ tiếp tuyến tại $1')
    .replace(/^trên ((?:tia |cạnh |đoạn )*[A-Z]{2})[,]? lấy điểm (\S+) (?=sao cho)/iu, 'lấy điểm $2 trên $1 ')
    .replace(/(?<=(?<!\p{L})[A-Z]{2} )gấp (?:đôi|2|hai)(?: lần)? (?=[A-Z]{2}(?!\p{L}))/gu, 'bằng 2 ')
    .replace(/^(?:lấy|gọi|cho) (?:điểm )?(\S+) (?:nằm |ở )+(?:chính )?giữa (?:cạnh (?:bên )?|đoạn )?([A-Z]{2})$/iu, 'gọi $1 là trung điểm $2')
    .replace(/^trên (?:cạnh (?:bên )?|đoạn )?([A-Z]{2})[,]? lấy (?:điểm )?(\S+) (?:nằm |ở )*(?:chính )?giữa$/iu, 'gọi $2 là trung điểm $1')
    // "chỗ góc A này phải là 60 độ", "từ B hạ đường vuông góc xuống AC, chân là K", "đường cao hạ từ A là 4"
    .replace(/^(?:chỗ |ở )?góc ([A-Z]{1,3})(?: (?:này|đó|ấy|kia))?(?: (?:phải|là|bằng|cho|để|thành))+ (?=\d)/iu, (_m, p: string) => `góc ${p.toUpperCase()} bằng `)
    .replace(/^từ (?:đỉnh )?([A-Z]) (?:hạ|kẻ|vẽ|dựng) (?:đường )?vuông góc (?:xuống|với|tới|đến|lên) (?:cạnh |đoạn )?([A-Z]{2})[,]? (?:có )?chân (?:là|tại|tên) (?:điểm )?([A-Z])$/iu, 'kẻ $1$3 vuông góc với $2')
    .replace(/đường cao (?:hạ |kẻ )?từ (?:đỉnh )?([A-Z]) (?=(?:(?:là|bằng|dài|=) )*\d)/gu, 'đường cao $1H ')
    // "cho nó thành hình vuông", "ABC đều", "ba cạnh nó bằng nhau hết"
    .replace(/^(?!.*(?:đáy|vẽ|gọi|đổi)(?!\p{L}))(?:.* )?(?:là|thành) (tam giác đều|hình vuông|hình thoi|hình chữ nhật)(?: ấy)?$/iu, 'đổi thành $1')
    .replace(/^(?:cho )?(?:tam giác )?[A-Z]{3} đều$|^(?:thôi )?(?:cho |để )?(?:ba|3) cạnh (?:nó )?bằng nhau(?: hết)?(?: đi)?$/iu, 'đổi thành tam giác đều')
    .replace(/(?<=(?<!\p{L})(?:nối|với) )đỉnh (?=[A-Z](?!\p{L}))/gu, '')
    .replace(/(?<!\p{L})góc (?:ở |tại )?đỉnh (?=[A-Z](?!\p{L}))/giu, 'góc ')
    .replace(/(?: (?:đi|em|cái))+$/iu, '');
}

/** tên điểm máy hay nghe lẫn */
const NEAR: Record<string, string> = {B: 'P', P: 'B', M: 'N', N: 'M', D: 'T', T: 'D', E: 'I', I: 'E'};
/** điểm dựng thêm, không phải đỉnh của hình; điểm mới nhất đứng cuối */
const added = (sc: GeoScene) => sc.order.filter((n) => !n.startsWith('#') && !sc.edges.some((e) => e.includes(n)) && !sc.circles?.some((c) => c.kind !== 'sphere' && sc.defs?.[n] === undefined && Math.hypot(...sc.pts[n].map((v, i) => v - c.center[i])) < 1e-9));
/** lệnh nhắc điểm không có trên hình mà chỉ một điểm gần âm: hiểu là điểm ấy */
function order(sc: GeoScene, part: string): ReturnType<typeof geoOrder> {
  const fresh = added(sc);
  // "đánh dấu góc ABC": vẽ cung ở góc đó, không đọc số đo hộ
  const mark = /^(?:đánh dấu|kí hiệu|ký hiệu|tô|vẽ|kẻ|làm nổi)(?: (?:cung|cung tròn|dấu|kí hiệu|ký hiệu))*(?: của| ở)? góc (?:đỉnh )?((?:[A-Z]'? ?){1,3})$/u.exec(part)?.[1].match(/[A-Z]'?/g);
  if (mark && mark.length !== 2 && mark.every((n) => sc.pts[n])) {
    const at = mark[1] ?? mark[0];
    const arms = mark.length === 3 ? [mark[0], mark[2]] : [...sc.edges, ...sc.aux].filter((e) => e[0] === at || e[1] === at).map((e) => (e[0] === at ? e[1] : e[0]) as string).slice(0, 2);
    if (arms.length === 2) {
      const key = [arms[0], at, arms[1]].join();
      const rest = (sc.measures ?? []).filter((m) => m.pts.join() !== key);
      return {scene: {...sc, measures: [...rest, {kind: 'angle', pts: [arms[0], at, arms[1]], bare: true}]}, say: `Đánh dấu góc ${mark.join('')}`};
    }
  }
  // điểm vừa dựng không cần gọi lại tên: "rồi nối với A", "rồi nối lại"
  const last = fresh[fresh.length - 1];
  const to = /^nối (?:(?:nó|điểm (?:đó|này|ấy)|lại) )?(?:với|đến|tới|vào) (?:điểm )?([A-Z]'?)$/u.exec(part)?.[1];
  if (to && last && to !== last) part = `nối ${last} với ${to}`;
  if (/^nối(?: (?:hai|2) điểm)?(?: (?:đó|này|ấy))?(?: (?:lại|với nhau))*$/u.test(part) && fresh.length > 1) part = `nối ${fresh[fresh.length - 2]} với ${last}`;
  part = part
    .replace(/^((?:kẻ|vẽ|dựng) )đường(?: thẳng)? ((?:song song|vuông góc) với [A-Z]'?[A-Z]'?) (?:và )?(?:đi )?qua (?:điểm )?([A-Z]'?)$/u, 'qua $3 kẻ đường thẳng $2')
    .replace(/^(.*(?:trung điểm|giao điểm|trọng tâm|trực tâm|chân đường cao|hình chiếu).*?) (?:đặt|đặt tên|ghi|kí hiệu|ký hiệu)(?: tên)?(?: nó)? (?:là )?([A-Z]'?)$/u, '$1 gọi là $2');
  // "cho BC dài 8 xen ti mét"
  part = part.replace(/^(?:cho )?(?:cạnh |đoạn |độ dài )?([A-Z]'?[A-Z]'?) dài (?:bằng |là )?(\d+(?:,\d+)?)(?: ?(?:cm|m|mét|xen ti mét|xăng ti mét))?$/u, 'cho $1 = $2');
  // "lấy điểm N sao cho AN bằng 2 NB": N nằm trên đoạn AB
  part = part.replace(/^lấy (?:điểm )?([A-Z]'?) sao cho ([A-Z])\1 (?:=|bằng) (?=(\d+(?:,\d+)?) ?\1([A-Z])$)/u, 'lấy $1 trên $2$4 sao cho $2$1 = ');
  const r = geoOrder(sc, part);
  const n = r && 'miss' in r ? /^Trên hình chưa có điểm ([BPMNDTEI])$/.exec(r.miss)?.[1] : undefined;
  if (!n || !sc.pts[NEAR[n]]) return r;
  const again = geoOrder(sc, part.replace(new RegExp(`${n}(?!['\\d])`, 'g'), NEAR[n]));
  if (!again || ('miss' in again && /chưa có điểm/.test(again.miss))) return r;
  return 'scene' in again ? {...again, say: `${again.say} (nghe “${n}”, hiểu là ${NEAR[n]})`} : again;
}

/** đầu câu tự sửa: "à nhầm", "sai rồi", "không,", "ý cô là" */
const OOPS = /^(?:(?:à|ơ|ấy|ôi|thôi|không) )*(?:(?:(?:thầy|cô|tôi|mình|em) (?:(?:nói|đọc|ghi|viết) )?)?(?:nhầm|lộn|sai)(?: rồi| mất rồi)?|à không|không(?! phải)|ý (?:là|(?:thầy|cô|tôi|mình|em) (?:là|muốn là))|(?:phải|đúng ra) là)(?!\p{L}) ?/iu;
const SHAPE = /^(tam giác|hình vuông|hình chữ nhật|hình thoi|hình bình hành|hình thang)(?: (đều|cân|vuông cân|vuông)(?: (?:tại|ở) ([A-Z]))?)?$/u;
const SEG = /^(?:(?:cạnh|đoạn|độ dài) )?([A-Z]'?[A-Z]'?) (?:(?:phải )?(?:bằng|là|=|dài)|thành) (\d+(?:[.,]\d+)?)(?: ?(?:cm|m|xen ti mét|xăng ti mét|mét))?$/u;
const KIND = /(?<!\p{L})(?:trung điểm|đường cao|trung tuyến|phân giác|trung trực|tiếp tuyến|đường tròn|thiết diện|vuông|cân|nối)(?!\p{L})/u;
const NAMEISH = /^(?:(?:[A-Z]'?)+|\d+(?:[.,]\d+)?)$/;
/** "A", "AB", số: cùng loại thì thế chỗ cho nhau được */
const typeOf = (w: string) => (/^\d/.test(w) ? '1' : /^[A-Z']+$/.test(w) ? `P${w.match(/[A-Z]/g)!.length}` : 'w');
const whole = (w: string, flags = 'u') => new RegExp(`(?<![\\p{L}\\d'])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d'])`, flags);
const flat = (t: string) => t.replace(/(?<!\p{L})(?:của|cạnh(?= [A-Z])|đoạn(?= [A-Z])|điểm(?= [A-Z]'?(?!\p{L})))(?!\p{L}) ?/gu, '').replace(/ = /g, ' bằng ').replace(/\s+/g, ' ').trim();

/** [chữ cũ | null, chữ mới] của một lời tự sửa; null = không phải lời sửa */
function correction(text: string): [string | null, string] | null {
  let s = text.replace(/[,.;!?]+(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
  const oops = OOPS.exec(s)?.[0] ?? '';
  s = s.slice(oops.length);
  const end = / (?:cơ|mới đúng|chứ)$/u.exec(s)?.[0] ?? '';
  s = flat(s.slice(0, s.length - end.length));
  let m = /^(.+?) chứ (?:không phải|đâu phải)(?: là)? (.+)$/u.exec(s);
  if (m) return [m[2], m[1]];
  m = /^không phải(?: là)? (.+?) mà(?: là)? (.+)$/u.exec(s);
  if (m) return [m[1], m[2]];
  // không có "mà": vế mới mở đầu giống vế cũ ("không phải tam giác cân tam giác đều")
  m = /^không phải(?: là)? ((\p{L}+) .+?) (\2 .+)$/u.exec(s);
  if (m) return [m[1], m[3]];
  // "đổi thành tam giác đều"
  m = /^(?:đổi|sửa|chỉnh)(?: lại)? (?:thành|sang) (.+)$/u.exec(s);
  if (m) return [null, m[1]];
  m = /^(?:đổi|sửa|chỉnh|thay)(?: lại)? (.+?) (?:thành|bằng|sang|là) (.+)$/u.exec(s);
  if (m) return /^(?:[A-Z]'?){2}$/.test(m[1]) && /^\d/.test(m[2]) ? [null, `${m[1]} bằng ${m[2]}`] : [m[1], m[2]];
  return oops || /cơ|mới đúng/.test(end) ? [null, s] : null;
}

const SIZE = '(\\d+(?:[.,]\\d+)?(?: (?:cm|dm|mm|m|xen ti mét|xăng ti mét|đề xi mét|mi li mét|mét))?)';
const LINK = '(?:(?:cho|là|bằng|=|dài|thành|để|có độ dài|độ dài|lên|xuống|còn) )+';
/** điều kiện nói thêm khi hình đã vẽ: [câu ghi vào đề, chỗ của nó nếu đề đã có điều kiện ấy] */
function condition(text: string): [string, RegExp][] | null {
  const s = text.replace(/^(?:cho|để|đặt|lấy) /u, '').replace(/ (?:thôi|cơ|mới đúng|luôn|đi|nhé|nha)$/u, '');
  const is = (re: string) => new RegExp(`^${re}$`, 'u').exec(s);
  let m = is(`góc ([A-Z](?:[A-Z]{2})?) (?:${LINK})?(\\d+) ?(?:độ|°)`);
  if (m) return [[`góc ${m[1]} bằng ${m[2]} độ`, new RegExp(`góc ${m[1]} (?:bằng|là|=) \\d+ ?(?:độ|°)`, 'u')]];
  m = is(`(?:cạnh (?:bên |đáy )?|đáy |đoạn )?([A-Z]{2}) ${LINK}${SIZE}`);
  if (m) return [[`${m[1]} bằng ${m[2]}`, new RegExp(`(?<!\\p{L})(?:${m[1]}|${m[1][1]}${m[1][0]}) (?:bằng|là|dài) ${SIZE}`, 'u')]];
  m = is(`(?:cạnh (?:bên |đáy )?|đoạn )?([A-Z]{2}) (?:${LINK})?(?:gấp )?(đôi|\\d+(?:,\\d+)?)(?: lần)? ?(?:cạnh |đoạn )?([A-Z]{2})`);
  if (m) return [[`${m[1]} = ${m[2] === 'đôi' ? 2 : m[2]}${m[3]}`, new RegExp(`(?<!\\p{L})${m[1]} (?:=|bằng|là|dài) [\\d,]+ ?(?:[A-Z]{2}|(?:cm|dm|mm|m)(?!\\p{L}))?`, 'u')]];
  m = is(`(?:độ dài )?cạnh(?: (?:của )?(?:hình vuông|hình thoi|tam giác đều|đáy))? ${LINK}${SIZE}`);
  if (m) return [[`cạnh bằng ${m[1]}`, new RegExp(`cạnh (?:bằng|là|dài) ${SIZE}`, 'u')]];
  m = is(`(?:chiều )?dài (?:${LINK})?${SIZE},? (?:và )?(?:chiều )?rộng (?:${LINK})?${SIZE}`);
  if (m) return [[`AB bằng ${m[1]}`, new RegExp(`AB (?:bằng|là|dài) ${SIZE}`, 'u')], [`BC bằng ${m[2]}`, new RegExp(`BC (?:bằng|là|dài) ${SIZE}`, 'u')]];
  m = is('(?:cái |mặt )?đáy (?:(?:đổi|chuyển|sửa) )?(?:là|thành) (hình (?:vuông|thoi|chữ nhật|bình hành|thang)|tam giác (?:đều|vuông|cân))');
  if (m) return [[`đáy là ${m[1]}`, /đáy(?: [A-Z]{3,4})? là (?:hình (?:vuông|thoi|chữ nhật|bình hành|thang)|tam giác (?:đều|vuông|cân))/u]];
  m = is('([A-Z]{2}) vuông góc (?:với )?(?:mặt )?(?:phẳng )?đáy');
  return m ? [[`${m[1]} vuông góc với đáy`, /[A-Z]{2} vuông góc với đáy/u]] : null;
}

function revise(sc: Voiced, text: string): GeoHeard | null {
  // "AB bằng 3 SA bằng 5": nhiều số đo trong một câu
  const sizes = flat(text).replace(/^(?:cho|để|đặt|lấy) /u, '').split(/,? (?:(?:và|còn|với) )?(?=(?:(?:cạnh(?: bên| đáy)?|đoạn) )?[A-Z]{2} (?:bằng|dài|=) \d)/u);
  const many = sizes.length > 1 && sizes.every((x) => condition(x)?.length === 1);
  const t = toldOf(sc);
  const known = sc.order.filter((n) => !n.startsWith('#'));
  const answer = (scene: GeoScene, say: string): GeoHeard => ({scene, fresh: false, sure: true, done: [say], missed: [], tells: []});
  const clash = (what: string): GeoHeard => ({scene: sc, fresh: false, done: [], missed: [`Chưa đặt được ${what} vì trái với số đo đã cho, hình giữ nguyên`], tells: []});
  const fail = (what: string): GeoHeard => ({scene: sc, fresh: false, done: [], missed: [`Chưa sửa được “${what}”. Thử nói: đổi tên ${known[0]} thành ${'MNPQKE'.split('').find((n) => !sc.pts[n])}`], tells: []});
  const cmds = t.cmds.map(flat);
  // bộ đọc đề nhận "hình chóp … SA vuông góc với đáy", không nhận chữ "vẽ" đứng trước
  const first = t.head && flat(t.head).replace(/^(?:vẽ|dựng) /u, '');
  let head = first;
  // "bán kính không phải 3 mà là 4", "SA đổi lại thành 6": là đặt lại số đo
  text = text
    .replace(/^(.+?) không phải(?: là)? \d+(?:[.,]\d+)? mà(?: là)? (?=\d)/u, '$1 bằng ')
    .replace(/^((?:(?:cạnh|đoạn) )?[A-Z]'?[A-Z]'?|bán kính) (?:đổi|sửa|chỉnh)(?: lại)? (?:thành|bằng|là) (?=\d)/u, '$1 bằng ');
  // "cho OA bằng 5" khi O là tâm, A nằm trên đường tròn hoặc chưa có: là đổi bán kính
  const spoke = /^(?:(?:cho|để) )?([A-Z])([A-Z]) (?:bằng|là|=|dài) (\d+(?:[.,]\d+)?)(?: ?(?:cm|m))?$/u.exec(text);
  const ring = sc.circles?.[0];
  if (spoke && ring) {
    const gap = (n: string) => Math.hypot(...sc.pts[n].map((v, i) => v - ring.center[i]));
    const [, a, b, v] = spoke;
    const [o, x] = sc.pts[a] && gap(a) < 1e-6 ? [a, b] : [b, a];
    if (sc.pts[o] && gap(o) < 1e-6) {
      if (sc.pts[x] && Math.abs(gap(x) - ring.r) > 1e-6) return {scene: sc, fresh: false, done: [], missed: [`Chưa đặt được ${a}${b} = ${v} vì ${x} không nằm trên đường tròn, số đo cũ giữ nguyên`], tells: []};
      text = `bán kính bằng ${v}`;
    }
  }

  /** độ dài đường cao phải nằm trong đề thì tam giác mới đúng tỉ lệ */
  const root = () => (/đường cao [A-Z]{2} = /u.test(head!) ? freshFigure(head!) : (speak(head!, null)?.scene ?? null));
  /** dựng lại từ lịch sử đã sửa */
  const replay = (say: string, edited = -1): GeoHeard | null => {
    let out: GeoScene | null = head === first ? t.root : root();
    if (!out) return fail(say);
    const kept: string[] = [];
    for (const [i, c] of cmds.entries()) {
      const r = order(out, geoNames(c, out.order));
      if (r && 'scene' in r) {
        out = r.scene;
        kept.push(c);
      } else if (i === edited) return fail(c);
    }
    const {rot, roll, net, colors, hideHidden} = sc;
    return answer(withTold({...out, rot, roll, net, colors, hideHidden}, head, head === first ? t.root : root()!, kept), say);
  };

  if (/^(?:vẽ|dựng|làm) lại (?:từ đầu|cho (?:đúng|từ đầu))$|^làm lại từ đầu$/u.test(text)) {
    if (cmds.length) return answer(withTold(t.root, t.head, t.root, []), 'Vẽ lại từ đầu');
    return {scene: sc, fresh: false, done: [], missed: [], tells: [], act: {do: 'remove'}, actSay: 'Xóa hình'};
  }
  if (/^(?:bỏ|xóa|xoá|dọn|lau)(?: đi)? (?:(?:hết|sạch|cả|toàn bộ|tất cả|luôn|cái|hình|bảng|này|đó|vẽ|đi|các) ?)+$/u.test(text) && /hình|hết|sạch|bảng|toàn bộ|tất cả/u.test(text) && !/^(?:bỏ|xóa|xoá) cái (?:này|đó)$/u.test(text)) return {scene: sc, fresh: false, done: [], missed: [], tells: [], act: {do: 'remove'}, actSay: 'Xóa hình'};
  // "bỏ đường cao đi": không nói tên thì bỏ bước gần nhất thuộc loại ấy
  const gone = /^(?:bỏ|xóa|xoá|không cần|khỏi cần|không vẽ|không lấy|bớt) (?:cái |các |những )?(?:đường |tia |điểm )?(cao|trung tuyến|phân giác|trung trực|tròn|tiếp tuyến|trung điểm|song song|vuông góc|đường chéo)(?: (?:vừa|mới)(?: kẻ| vẽ| rồi| dựng| xong)?| này| đó| kia| ấy| nữa)*$/u.exec(text)?.[1];
  if (gone) {
    const i = cmds.map((c) => c.includes(gone)).lastIndexOf(true);
    if (i < 0) return null;
    cmds.splice(i, 1);
    return replay(`Đã bỏ ${gone === 'cao' ? 'đường cao' : gone}`);
  }

  // "gọi là N đi", "đặt tên là E": đổi tên điểm vừa dựng
  const call = /^(?:đặt|gọi|đổi)(?: lại)?(?: tên)?(?: nó| điểm (?:đó|này|ấy|vừa rồi))? (?:là|thành) (?:điểm )?([A-Z]'?)(?: thôi| cơ| mới đúng)?$/u.exec(text)?.[1];
  const newest = added(sc).pop();
  if (call && newest && !sc.pts[call]) {
    cmds.push(`đổi tên ${newest} thành ${call}`);
    return replay(`Đổi tên ${newest} thành ${call}`, cmds.length - 1);
  }
  // "BC là 6 còn đường cao AH bằng 4", "AH dài 4" sau khi đã kẻ đường cao AH
  const says = flat(text).replace(/^(?:còn|con|và) (?=đường cao)/u, '').split(/(?:,? (?:còn|con|và)|,) (?=đường cao)/u);
  const tall = head && t.root && /tam giác [A-Z]{3}/u.test(head) ? new RegExp(`^(?:(?:cho|để|kẻ|vẽ|dựng) )*(đường cao )?([A-Z])([A-Z]) ${LINK}${SIZE}$`, 'u').exec(says[says.length - 1].replace(/ (?:thôi|cơ|mới đúng)$/u, '')) : null;
  const side = says.length === 2 ? condition(says[0]) : null;
  if (tall && t.root!.order.includes(tall[2]) && !t.root!.pts[tall[3]] && (tall[1] || cmds.some((c) => c.includes(`đường cao ${tall[2]}${tall[3]}`))) && says.length === (side ? 2 : 1)) {
    const was = head;
    const line = `đường cao ${tall[2]}${tall[3]} = ${tall[4]}`;
    head = [...(side ?? []), [line, /đường cao [A-Z]{2} = [\d,]+(?: (?:cm|dm|mm|m)(?!\p{L}))?/u] as [string, RegExp]].reduce((h, [say, at]) => (at.test(h) ? h.replace(at, say) : `${h}, ${say}`), head!);
    const rest = cmds.filter((c) => !c.includes(`đường cao ${tall[2]}${tall[3]}`));
    if (root()?.pts[tall[3]]) {
      cmds.splice(0, cmds.length, ...rest);
      return replay([...(side ?? []).map(([x]) => x), line].join(', '));
    }
    head = was;
  }
  // "góc B 45 độ thôi", "cạnh hình vuông bằng 4", "SA vuông góc với đáy": ghi thêm vào đề rồi dựng lại, giữ các việc đã làm
  const more = head && t.root ? (many ? sizes.flatMap((x) => condition(x)!) : condition(flat(text))) : null;
  if (more && (more.map(([x]) => x).join(' ').match(/(?<!\p{L})[A-Z]{1,3}(?!\p{L})/gu) ?? []).every((w) => [...w].every((n) => sc.pts[n]))) {
    const was = head;
    // "góc A bằng 30 độ" trên tam giác vuông tại A: thôi vuông
    const bent = /^góc ([A-Z]) bằng (\d+) độ$/u.exec(more[0][0]);
    if (bent && bent[2] !== '90') head = head!.replace(new RegExp(` vuông(?: cân)? (?:tại|ở) ${bent[1]}(?!\\p{L})`, 'u'), '');
    // ba cạnh đã cho thì góc đã định: giữ hai cạnh kề góc, bỏ số đo cạnh đối
    let freed = '';
    const tri = bent && /tam giác (?:\p{L}+ )?([A-Z]{3})(?![A-Z])/u.exec(head!)?.[1];
    if (bent && tri && tri.includes(bent[1])) {
      const [p, q] = [...tri].filter((n) => n !== bent[1]);
      const sized = (a: string, b: string) => new RegExp(`(?:,? (?:và )?)?(?<![\\p{L}'])(?:${a}${b}|${b}${a}) (?:bằng|là|dài) \\d+(?:[.,]\\d+)?(?: (?:cm|dm|mm|m)(?!\\p{L}))?`, 'u');
      if ([sized(bent[1], p), sized(bent[1], q), sized(p, q)].every((re) => re.test(head!))) {
        head = head!.replace(sized(p, q), '');
        freed = `${p}${q}`;
      }
    }
    head = more.reduce((h, [say, at]) => (at.test(h) ? h.replace(at, say) : `${h}, ${say}`), head!);
    const read = speak(head, null);
    const again = read && !read.missed.length && !read.scene.ignored.length && read.scene.order.join() === t.root!.order.join() ? replay(more.map(([x]) => x).join(', ') + (freed && `, bỏ số đo ${freed}`)) : null;
    if (again?.done.length && toldOf(again.scene).cmds.length === cmds.length) {
      const seg = /^([A-Z]{2}) bằng /u.exec(more[0][0])?.[1];
      const segs = more.flatMap(([x]) => /^([A-Z]{2}) bằng \d/u.exec(x)?.[1] ?? []);
      const key = (a: string, b: string) => [a, b].sort().join('');
      const shown = (s: GeoScene, k: string) => !!s.lengths?.some((l) => key(l.a, l.b) === k);
      if (!seg || segs.every((x) => shown(again.scene, key(x[0], x[1])))) return again;
      if (!many) {
        // số đo cũ nói sau, cùng đầu mút thì nhường trước
        const old = [...head!.matchAll(/(?:,? (?:và )?)?(?<![\p{L}'])([A-Z])([A-Z]) (?:bằng|là|dài|=) \d+(?:[.,]\d+)?(?: (?:cm|dm|mm|m)(?!\p{L}))?/gu)]
          .filter((m) => key(m[1], m[2]) !== key(seg[0], seg[1]) && (seg.includes(m[1]) || seg.includes(m[2])))
          .reverse();
        const full = head!;
        for (const m of old) {
          head = full.replace(m[0], '');
          const next = replay(`${more[0][0]}, bỏ số đo ${m[1]}${m[2]}`);
          if (next?.done.length && shown(next.scene, key(seg[0], seg[1])) && toldOf(next.scene).cmds.length === cmds.length) return next;
        }
        head = was;
        return clash(more[0][0]);
      }
    } else if (!many && read?.scene.ignored.some((x) => x.startsWith('Số đo vô lí'))) return clash(more[0][0]);
    head = was;
  }
  // đặt cùng lúc không được thì từng số một; hỏng một số thì hình cũ giữ nguyên
  if (many) {
    let out: GeoHeard | null = null;
    const done: string[] = [];
    for (const x of sizes) {
      out = revise((out?.scene ?? sc) as Voiced, x);
      if (!out && !x.match(/[A-Z](?=[A-Z]? )/gu)?.every((n) => sc.pts[n])) return null;
      if (!out?.done.length || out.missed.length) return clash(x);
      done.push(...out.done);
    }
    return {...out!, done};
  }
  // "bán kính bằng 5", "cho bán kính lớn lên thành 4"
  const across = /^(?:cho |đổi |sửa |để )?(?:đường tròn (?:này |đó |ấy )?(?:có )?)?đường kính (?:(?:lên|xuống|lại|là|bằng|=|thành|còn|phải|dài) )*(\d+(?:[.,]\d+)?)(?: ?(?:cm|m|xen ti mét|xăng ti mét|mét))?(?: thôi| cơ)?$/u.exec(text)?.[1];
  const r = across ?? /^(?:cho |đổi |sửa |tăng |giảm |để |lấy |chỉnh )?(?:đường tròn (?:này |đó |ấy )?(?:có )?)?bán kính (?:(?:lớn|nhỏ|to|bé|tăng|giảm|dài|lên|xuống|lại|là|bằng|=|thành|còn|tới|đến|phải|chỉ) )*(\d+(?:[.,]\d+)?)(?: ?(?:cm|m|xen ti mét|xăng ti mét|mét))?(?: thôi| cơ)?$/u.exec(text)?.[1];
  if (r && head && /đường tròn|mặt cầu|(?:hình|khối) (?:nón|trụ|cầu)/u.test(head)) {
    const re = /(?:bán|đường) kính(?: là| bằng| =)? (?:\d+(?:[.,]\d+)?|R)/u;
    const size = `${across ? 'đường' : 'bán'} kính ${r}`;
    head = re.test(head) ? head.replace(re, size) : `${head} ${size}`;
    return replay(size[0].toUpperCase() + size.slice(1));
  }
  // nón, trụ, chóp: "chiều cao bằng 6", "đổi đường sinh thành 7" thay số đã cho
  const high = /^(?:cho |đổi |sửa |tăng |giảm |để )?(chiều cao|đường sinh) (?:(?:lên|xuống|lại|là|bằng|=|thành|còn|phải) )*(\d+(?:[.,]\d+)?)(?: ?(?:cm|m))?$/u.exec(flat(text));
  const old = high && new RegExp(`${high[1]}(?: là| bằng| =)? \\d+(?:[.,]\\d+)?`, 'u');
  if (old?.test(head ?? '')) {
    head = head!.replace(old, `${high![1]} bằng ${high![2]}`);
    return replay(`Sửa ${high![1]} thành ${high![2]}`);
  }
  // "AB bằng 5" nói trơn trên hình đã cho AB: là đổi số đo ấy
  const mild = text.replace(/ (?:thôi|cơ|mới đúng)$/u, '');
  const set = SEG.exec(flat(mild));
  const given = !!set && !!head && new RegExp(`(?<![\\p{L}'])(?:${set[1]}|${set[1][1]}${set[1][0]}) (?:bằng|là|dài) \\d`, 'u').test(head);
  // "cho BC dài 8" với hai đỉnh đang có: đặt số đo
  const told_ = /^cho (.+)$/u.exec(flat(text))?.[1];
  const sized = told_ && SEG.exec(told_)?.[1].match(/[A-Z]'?/g)?.every((n) => sc.pts[n]) ? told_ : null;
  // "tam giác này cân tại B"
  const being = /^(?:cho )?(tam giác|tứ giác|hình)(?: [A-Z]{3,4})? (?:này |đó |ấy )?(?:là |phải |thành )*(?:tam giác )?(vuông cân|vuông|cân|đều)((?: (?:tại|ở) [A-Z])?)$/u.exec(mild);
  const turned = being && (/(?:này|đó|ấy|là|phải|thành) /u.test(mild) || !!being[3]) && known.length ? (being[3] ? `${being[2] === 'vuông cân' ? 'vuông cân' : being[2]}${being[3]}` : being[1] === 'tam giác' ? `tam giác ${being[2]}` : null) : null;
  const c = correction(text) ?? (sized ? ([null, sized] as const) : given ? ([null, flat(mild)] as const) : turned ? ([null, turned] as const) : null);
  if (!c) return null;
  let [from, to] = c;
  // cả hai vế phải toàn lời hình học, kẻo sửa theo lời nói với lớp
  if (!to || strange(to).length || (from && strange(from).length)) return null;
  const all = () => [head ?? '', ...cmds];
  const put = (i: number, v: string) => (i ? (cmds[i - 1] = v) : (head = v));
  const done = (i: number, say: string) => replay(say, i - 1);
  const lastWith = (re: RegExp) => all().map((x) => re.test(x)).lastIndexOf(true);

  // đổi tên điểm
  if (from && /^[A-Z]'?$/.test(from) && /^[A-Z]'?$/.test(to) && sc.pts[from] && !sc.pts[to]) {
    cmds.push(`đổi tên ${from} thành ${to}`);
    return replay(`Đổi tên ${from} thành ${to}`, cmds.length - 1);
  }
  // "M là trung điểm BC chứ không phải AB": vế mới chỉ lấy chữ cùng loại với vế cũ
  if (from && NAMEISH.test(from)) {
    const same = to.split(' ').reverse().find((w) => NAMEISH.test(w) && typeOf(w) === typeOf(from!));
    const len = SEG.exec(to);
    if (!len && same) to = same;
  }
  const len = SEG.exec(to);
  if (len) {
    const [, seg, v] = len;
    if (!head || !seg.match(/[A-Z]'?/g)!.every((n) => sc.pts[n])) return null;
    const re = new RegExp(`(?<![\\p{L}'])(${seg}|${seg[1]}${seg[0]}) (?:bằng|là|dài) \\d+(?:[.,]\\d+)?`, 'u');
    if (from && /^[A-Z]{2}$/.test(from) && from !== seg) head = head.replace(new RegExp(`(?:,? (?:và )?)?(?<![\\p{L}'])(?:${from}|${from[1]}${from[0]}) (?:bằng|là|dài) \\d+(?:[.,]\\d+)?`, 'u'), '');
    head = re.test(head) ? head.replace(re, `$1 bằng ${v}`) : `${head} ${seg} bằng ${v}`;
    return done(0, `${seg} = ${v}`);
  }
  const shape = SHAPE.exec(to);
  if (shape && head) {
    const named = /(tam giác|hình vuông|hình chữ nhật|hình thoi|hình bình hành|hình thang) ([A-Z]{3,4})/u.exec(head);
    if (!named) return null;
    const corners = shape[1] === 'tam giác' ? 3 : 4;
    if (named[2].length !== corners) return fail(to);
    head = `cho ${shape[1]} ${named[2]}${shape[2] ? ` ${shape[2]}${shape[3] ? ` tại ${shape[3]}` : ''}` : ''}`;
    return done(0, `Đổi thành ${to}`);
  }
  if (from) {
    // đoạn "AC" còn được nói "A với C"
    const two = /^([A-Z])([A-Z])$/.exec(from);
    const re = two ? new RegExp(`(?<![\\p{L}'])${two[1]}( với | và | )?${two[2]}(?![\\p{L}'])`, 'u') : whole(from);
    let i = lastWith(re);
    const drawn = /^(?:đường )?(?:trung tuyến|đường cao|phân giác) ([A-Z])([A-Z])$/u.exec(from);
    if (i < 0 && drawn) {
      i = lastWith(new RegExp(`(?<![\\p{L}'])${drawn[1]}(?: với | và | )?${drawn[2]}(?![\\p{L}'])`, 'u'));
      if (i > 0) {
        put(i, to);
        return done(i, `Sửa ${from} thành ${to}`);
      }
    }
    // "nối C với D" không vẽ thêm gì (đã là cạnh) rồi sửa "không phải CD mà là BD": nối đoạn mới
    if (i < 0 && two && /^[A-Z]{2}$/.test(to) && sc.pts[to[0]] && sc.pts[to[1]]) {
      cmds.push(`nối ${to[0]} với ${to[1]}`);
      return replay(`Nối ${to}`, cmds.length - 1);
    }
    if (i < 0) return null;
    put(i, all()[i].replace(re, (_m, link: unknown) => (typeof link === 'string' && /^[A-Z]{2}$/.test(to) ? `${to[0]}${link}${to[1]}` : to)));
    return done(i, `Sửa ${from} thành ${to}`);
  }
  const angle = /^(vuông cân|vuông|cân) (?:tại|ở) ([A-Z])$/u.exec(to);
  if (angle) {
    if (!head || !sc.pts[angle[2]]) return null;
    const re = /(?:vuông cân|vuông|cân|đều) (?:tại|ở) [A-Z]|(?<=[A-Z]{3} )(?:vuông cân|vuông|cân|đều)(?!\p{L})/u;
    head = re.test(head) ? head.replace(re, to) : `${head} ${to}`;
    return done(0, `Đổi thành ${to}`);
  }
  // nói lại một phần việc: thay từ chữ chỉ loại việc trở đi, hoặc thay đúng tên cùng loại ở việc gần nhất
  const kind = KIND.exec(to)?.[0];
  if (kind) {
    const i = lastWith(new RegExp(kind, 'u'));
    if (i < 1) return null;
    const x = all()[i];
    put(i, `${x.slice(0, x.indexOf(kind))}${to.slice(to.indexOf(kind))}`);
    // "gọi M là trung điểm BC" → "à nhầm gọi N là trung điểm AC": đổi cả tên điểm, kể cả ở việc làm sau
    const [was, now] = [x, to].map((w) => /^(?:gọi|lấy|cho|dựng|vẽ) (?:điểm )?([A-Z]'?) là /u.exec(w)?.[1]);
    if (was && now && was !== now && !sc.pts[now])
      for (let k = i; k <= cmds.length; k++) put(k, all()[k].replace(/(?<!\p{L})(?:[A-Z]'?)+(?!\p{L})/gu, (w) => w.replace(new RegExp(`${was}(?!')`, 'g'), now)));
    return done(i, to);
  }
  if (NAMEISH.test(to) && cmds.length) {
    const words = cmds[cmds.length - 1].split(' ');
    const k = words.map((w) => NAMEISH.test(w) && typeOf(w) === typeOf(to)).lastIndexOf(true);
    if (k < 0) return null;
    words[k] = to;
    cmds[cmds.length - 1] = words.join(' ');
    return done(cmds.length, words.join(' '));
  }
  return null;
}

/** lệnh vẽ mà không hiểu hết: nói rõ chữ lạ và một câu mẫu dùng tên điểm đang có */
function hint(sc: GeoScene, text: string): GeoHeard | null {
  const v = sc.order.filter((n) => !n.startsWith('#'));
  const said = (text.match(/(?<![\p{L}])(?:[A-Z]'?)+(?![\p{L}])/gu) ?? []).flatMap((w) => w.match(/[A-Z]'?/g)!).filter((n) => v.includes(n));
  const odd = strange(text);
  if (/^tô(?!\p{L})/iu.test(text) && said.length && /(?<!\p{L})(?:đỏ|xanh|vàng|cam|tím|hồng|đen|cạnh|đoạn)(?!\p{L})/iu.test(text))
    return {scene: sc, fresh: false, done: [], missed: [`Chưa rõ tô phần nào. Thử nói: tô đỏ cạnh ${v.slice(0, 2).join('')}, tô tam giác ${v.slice(0, 3).join('')}`], tells: []};
  if (!/^(?:nối|kẻ|vẽ|dựng|xóa|xoá|lấy|tô|kéo)(?!\p{L})/iu.test(text) || !said.length || !odd.length || text.split(' ').length > 12) return null;
  const a = said[0];
  // đừng gợi ý nối hai điểm đã nối
  const other = [...said, ...v].find((n) => n !== a && ![...sc.edges, ...sc.aux].some((e) => e.includes(a) && e.includes(n)));
  const say = /đường|kẻ/u.test(text) || !other ? `kẻ đường cao từ ${a}` : `nối ${a} với ${other}`;
  return {scene: sc, fresh: false, done: [], missed: [`Chưa hiểu “${odd.join(' ')}”. Thử nói: ${say}`], tells: []};
}

/** "quay lại như cũ", "bỏ cái vừa vẽ": lùi một bước */
const BACK = /^(?:(?:bỏ|xóa|xoá) cái (?:vừa(?: rồi| xong| vẽ| làm)?|mới vẽ)|(?:quay|trở) lại như cũ|hoàn lại)$/u;

/** lời sửa, lời có đệm trên hình đang có; null = để đường thường */
function onFigure(heard: string, base: GeoScene): GeoHeard | null {
  // nhờ học sinh lau bảng, không phải bảo bảng
  if (/bảng (?:giúp|hộ|giùm|dùm) (?:cô|thầy)(?!\p{L})/iu.test(heard)) return null;
  const clean = bare(heard);
  const words = heard.trim().split(/\s+/).length;
  const text = geoNames(clean, base.order.filter((n) => !n.startsWith('#')));
  const rest = text.replace(OOPS, '').replace(/ đi$/u, '');
  if (BACK.test(rest)) return {scene: base, fresh: false, done: [], missed: [], tells: [], act: {do: 'undo'}, actSay: 'Hoàn tác', words};
  // "không phải SA mà là SB bằng 6 gọi K là …": sửa trước, rồi mới làm lệnh đứng sau
  for (const m of text.matchAll(/ (?:rồi |và )?(?=(?:gọi(?! là)|kẻ|vẽ|nối|lấy|dựng|thêm) )/gu)) {
    const head = text.slice(0, m.index);
    if (/(?:là|mà|thành|phải|bằng)$/u.test(head) || !correction(head)) continue;
    const first = revise(base, head);
    if (!first?.done.length || first.missed.length) continue;
    const then = onFigure(text.slice(m.index! + m[0].length), first.scene);
    return then ? {...then, done: [...first.done, ...then.done], words} : {...first, words};
  }
  const fixed = revise(base, text);
  if (fixed) return {...fixed, words};
  const r = speak(heard, base);
  const failed = !!r && !r.done.length && !r.act && !r.tells.length && r.missed.length > 0;
  if ((r && !failed) || clean === heard) return r ?? hint(base, text);
  const again = speak(clean, base);
  if (r && (!again || again.missed.length)) return r;
  return again ? {...again, ...(again.act ? {words} : {})} : hint(base, text);
}

/** "… chân đường cao là H", "gọi là BE": tên chân đường cao nói sau → đưa vào ngay tên đường */
function footName(heard: string): string {
  const named = /[ ,]+(?:(?:và )?(?:gọi|đặt) )?chân(?: đường (?:cao|vuông góc))?(?: (?:đó|này|ấy))? (?:đặt tên là|đặt là|gọi là|là|tên là|tên|tại) (?:điểm )?([A-Z])(?![\p{L}'])/u.exec(heard);
  const whole = named ? null : /đường cao (?:hạ |kẻ )?từ (?:đỉnh )?([A-Z])(?: xuống (?:cạnh )?[A-Z]{2})?[ ,]+(?:và )?(?:gọi|đặt tên|đặt) là \1([A-Z])(?![\p{L}'])/u.exec(heard);
  const hit = named ?? whole;
  if (!hit) return heard;
  const lead = named ? heard.slice(0, hit.index) : heard.slice(0, hit.index) + hit[0];
  const from = /(?:từ (?:đỉnh )?|đường cao )([A-Z])(?![\p{L}'])/u.exec(lead)?.[1];
  const at = lead.search(/(?:(?:từ (?:đỉnh )?[A-Z] )?(?:kẻ|hạ|vẽ|dựng) (?:một )?đường (?:cao|vuông góc))|từ (?:đỉnh )?[A-Z] /u);
  if (!from || at < 0 || !/đường (?:cao|vuông góc)/u.test(lead)) return heard;
  const side = /(?:xuống|với|tới|đến|lên) (?:cạnh |đoạn )?([A-Z]{2})(?![\p{L}'])/u.exec(lead)?.[1];
  const foot = hit[named ? 1 : 2];
  const line = /đường cao/u.test(lead) ? `kẻ đường cao ${from}${foot}` : side ? `kẻ ${from}${foot} vuông góc với ${side}` : null;
  return line ? `${heard.slice(0, at)}${line}${heard.slice(hit.index + hit[0].length)}` : heard;
}

export function geoSpeech(heard: string, base: GeoScene | null): GeoHeard | null {
  // "nối S với tâm O của đáy" khi chưa có O: dựng O rồi nối
  heard = heard.replace(/(?<!\p{L})nối ([A-Z]'?) (?:với|và|tới|đến) tâm ([A-Z]) (?:của )?(?:mặt |hình )?đáy(?: (?:dùm|giùm|dù|giúp|cho|cái|cô|thầy|em|mình|tôi|đi|nhé|nha))*(?!\p{L})/gu, (m, a: string, o: string) => (base && !base.pts[o] ? `gọi ${o} là tâm của đáy, nối ${a} với ${o}` : m))
    // "cái cạnh AB nhìn ngắn quá, cho lên 10 đi"
    .replace(/^(?:cái )?(cạnh|đoạn) ([A-Z]'?[A-Z]'?) (?:[^.\d]{1,30} )?(?:cho|đổi|sửa|tăng|giảm|kéo) (?:\p{L}+ ){0,2}?(?:lên|xuống|thành|bằng|còn) (\d+(?:[.,]\d+)?)/iu, '$1 $2 bằng $3');
  // màu của từng mặt do bảng chọn để các mặt phân biệt nhau
  heard = footName(heard.replace(/(?<!\p{L})tô (?:màu )?(?:đỏ|xanh|vàng|cam|tím|hồng|nâu)(?: lá| dương)? (?=(?:hết |tất cả |cả )?(?:các )mặt(?!\p{L}))/giu, 'tô màu ').replace(/(?<!\p{L})(bỏ|tắt|xóa|xoá) tô(?: màu)?(?!\p{L})/giu, '$1 màu').replace(/(?<!\p{L})(bỏ|tắt|xóa|xoá) (?:(?:hết|tất cả|toàn bộ|mọi|các) )+màu(?!\p{L})/giu, '$1 màu'))
    // "vẽ tam giác ABC nội tiếp đường tròn": đa giác và đường tròn đều là phần cho
    .replace(/(?<!\p{L})vẽ (?:cho (?:thầy|cô|em|mình) )?(?=(?:một )?(?:tam giác|tứ giác)(?: \p{Ll}+)? [A-Z]{3,4} (?:\p{Ll}+ )?nội tiếp (?:trong )?(?:nửa )?đường tròn)/giu, 'cho ')
    // hình thoi chỉ nói hai đường chéo, chưa đặt tên đỉnh
    .replace(/(?<=hình thoi )(?=(?:có )?(?:hai |2 )?đường chéo)/iu, 'ABCD ')
    .replace(/(?<=hình thoi [A-Z]{4} (?:có )?(?:hai |2 )?đường chéo )(?=\d)/iu, 'bằng ');
  // "sai rồi, vẽ lại đi": bỏ bước vừa vẽ để nói lại
  heard = heard.replace(/(?<!\p{L})(?:sai|nhầm)(?: rồi)?[ ,.]+(?:vẽ|làm) lại(?: đi)?(?!\p{L})/giu, 'hoàn tác')
    .replace(/(?<!\p{L})(?:vẽ|kẻ|nối|dựng) (?:hai |2 )?đường chéo cắt nhau (?:tại|ở) (?:điểm )?([A-Z])(?!\p{L})/giu, 'nối hai đường chéo, gọi $1 là giao điểm hai đường chéo');
  const seen = rays(base, true);
  const r = seen ? onFigure(heard, seen) : speak(heard, null);
  if (!r) return null;
  const scene = rays(r.scene, false);
  if (scene === r.scene) return r;
  const ox = (t: string) => t.replace(/(?<![\p{L}'])([A-Z])([XYZ])(?![\p{L}'])/gu, (_, o: string, x: string) => o + x.toLowerCase());
  return {...r, scene, done: r.done.map(ox), missed: r.missed.map(ox), tells: r.tells.map(ox)};
}

function speak(heard: string, base: GeoScene | null): GeoHeard | null {
  const hidden = new Set([...(base?.hiddenPts ?? []), ...(base?.hiddenLabels ?? [])]);
  const known = base?.order.filter((n) => !hidden.has(n) && !n.startsWith('#')) ?? [];
  const text = coords(geoNames(examText(heard.replace(/(?<=góc (?:nhọn |tù |vuông )?)x ?o ?y(?!\p{L})/giu, 'xOy').replace(/(?<=(?:tia|trên|với|thuộc|cắt|cạnh) (?:tia |cạnh )?)o ?([xyz])(?![\p{L}'])/giu, (_, x: string) => `O${x.toUpperCase()}`)), known));
  let at = freshAt(text, known);
  // chỉ gọi tên hình đang có rồi vẽ thêm ("hình chóp S.ABCD thêm điểm M…"): vẫn là hình ấy
  if (at !== null && known.length) {
    const head = splitOrders(text.slice(at))[0] ?? '';
    const named = /(?:[A-Z]\.)?(?:[A-Z]'?){3,}(?:\.(?:[A-Z]'?){3,})?/u.exec(head)?.[0].match(/[A-Z]'?/g);
    // "tam giác to ra", "hình hộp cao lên": chỉnh hình đang có
    const resize = !named && /(?<!\p{L})(?:to|nhỏ|lớn|bé|cao|thấp|rộng) (?:ra|lên|lại|hơn|xuống|thêm)(?!\p{L})/iu.test(head);
    if (resize || (!/(?<!\p{L})(?:cho|mới|vẽ|dựng)(?!\p{L})/iu.test(head) && named?.every((n) => known.includes(n)))) at = null;
  }
  // "từ điểm M nằm ngoài đường tròn tâm O kẻ…"
  if (at === null && !base && (LINE.test(text) || /^(?:từ|qua) .*đường tròn tâm [A-Z]|^cho hai đường tròn/iu.test(text) || /[A-Z]'?\(-?\d.*;.*[A-Z]'?\(-?\d/u.test(text))) at = 0;
  // "cho góc xOy", "cho hai đoạn thẳng AB và CD cắt nhau", "một người đứng tại A nhìn đỉnh C của tòa tháp"
  if (at === null && (/^(?:(?:cho|vẽ|dựng) (?:một )?)góc (?:\p{L}+ )?xOy/iu.test(text) || (!base && /^(?:góc (?:\p{L}+ )?xOy|cho góc (?:nhọn |tù )?đỉnh O|cho hai (?:đoạn|đường thẳng|hình)|một (?:người|cái|chiếc|ngọn|cột|cây|tòa|toà|con|bóng|đài))/iu.test(text)))) at = 0;
  let exam: GeoHeard | null = null;
  let parts = splitOrders(at === null ? text : text.slice(at));
  if (at !== null && EXAM.test(text)) {
    // đọc xong đề rồi nói luôn "xoay sang trái", "tô tam giác ABC": từ lệnh đầu tiên trở đi đọc như lệnh
    const t = text.slice(at);
    const cut = HANDS.exec(t)?.index ?? t.length;
    exam = EXAM.test(t.slice(0, cut)) ? readExam(t.slice(0, cut)) : null;
    if (exam && cut === t.length) return exam;
    if (exam) parts = splitOrders(t.slice(cut));
  }
  let scene = exam?.scene ?? base;
  // "đánh dấu góc ABC" bị cắt ở chữ "góc"
  parts = parts.flatMap((x, i) => (/^(?:đánh dấu|kí hiệu|ký hiệu|(?:vẽ|kẻ) cung|làm nổi)$/u.test(x) && /^góc(?!\p{L})/u.test(parts[i + 1] ?? '') ? [] : [/^góc(?!\p{L})/u.test(x) && /^(?:đánh dấu|kí hiệu|ký hiệu|(?:vẽ|kẻ) cung|làm nổi)$/u.test(parts[i - 1] ?? '') ? `đánh dấu ${x}` : x]));
  let told: Told | null = base && at === null ? toldOf(base) : null;
  if (exam) told = {head: text.slice(at!, at! + (HANDS.exec(text.slice(at!))?.index ?? text.length)).trim(), root: exam.scene, cmds: []};
  if (at !== null && !exam) {
    const k = parts.findIndex((x, i) => i > 0 && (ADDS.test(x) || ADDS.test(x[0].toLowerCase() + x.slice(1)) || MORE.test(x) || ASKS.test(x)));
    const head = k < 0 ? parts : parts.slice(0, k);
    scene = freshFigure(head.join(', '));
    if (!scene) return !HANDS.test(text) && (STEP.test(text) || /(?<!\p{L})(?:hơn|tia|tạo|gốc|bán kính|vectơ|véc ?tơ)(?!\p{L})/u.test(text)) ? readExam(text.slice(at)) : null;
    parts = k < 0 ? [] : parts.slice(k);
    told = {head: head.join(', '), root: scene, cmds: []};
  }
  if (!scene) return null;
  if (told && at !== null) scene = withTold(scene, told.head, told.root, []);
  const out: GeoHeard = exam ? {...exam, scene} :  {scene, fresh: at !== null, sure: at === null || SURE.test(text), done: [], missed: at === null ? [] : scene.ignored.slice(0, 2), tells: []};
  const past: GeoScene[] = [];
  let lost = 0;
  let prev = '';
  for (const [i, raw] of parts.entries()) {
    // điểm vừa thêm ở lệnh trước cũng là tên đã biết
    const part = MORE.test(raw) && prev ? prev : geoNames(raw, out.scene.order.filter((n) => !n.startsWith('#')));
    prev = part;
    if (ASKS.test(part)) {
      out.ask = parts.slice(i).join(', ');
      break;
    }
    const r = order(out.scene, part);
    if (!r) lost++;
    else if ('scene' in r) {
      past.push(out.scene);
      // "chân đường cao đặt tên là D" khi điểm ấy đã có tên H: đổi tên, không thêm điểm trùng
      const names = r.scene.merged;
      const dup = /(?:đặt tên|ghi|gọi) là/u.test(raw) && Object.entries(names).flatMap(([n, l]) => l.filter((x) => !out.scene.merged[n]?.includes(x)).map((x) => `đổi tên ${n} thành ${x}`))[0];
      const again = dup ? geoOrder(r.scene, dup) : null;
      if (again && 'scene' in again) r.scene = again.scene;
      const t = toldOf(out.scene);
      out.scene = withTold(r.scene, t.head, t.root, [...t.cmds, part]);
      out.done.push(r.say);
    } else if ('tell' in r) out.tells.push(r.tell);
    else if ('miss' in r) out.missed.push(r.miss);
    else if (r.act.do === 'undo' && past.length) {
      out.scene = past.pop()!;
      out.done.pop();
    } else {
      out.act = r.act;
      out.actSay = r.say;
      // mảnh cuối là việc này thì đã đọc hết lời; còn mảnh sau thì đếm ngược từ cuối (chữ đã chuẩn hóa có thể khác số từ gốc)
      out.words = Math.max(1, count(heard) - count(parts.slice(i + 1).join(' ')));
      break;
    }
  }
  // không mảnh nào là lệnh hình: lời dành cho mô hình khác hay cho Hỏi đáp
  if (!out.fresh && !past.length && !out.done.length && !out.tells.length && !out.missed.length && !out.act) return null;
  // chỉ có câu báo thiếu mà phần lớn lời không hiểu: không phải đang nói về hình
  if (!out.fresh && !past.length && !out.tells.length && !out.act && lost >= out.missed.length) return null;
  return out;
}

/** Câu báo: hai việc mới nhất, số đo vừa hỏi, chỗ chưa làm được. */
export function geoSummary(h: GeoHeard): string {
  const did = [...(h.fresh ? [h.scene.title] : []), ...h.done];
  const drew = did.length ? [`Đã vẽ: ${did.length > 2 ? '… · ' : ''}${did.slice(-2).join(' · ')}`] : [];
  return [...drew, ...h.tells.slice(-2), ...(h.actSay ? [h.actSay] : []), ...h.missed.slice(-1)].join('. ');
}
