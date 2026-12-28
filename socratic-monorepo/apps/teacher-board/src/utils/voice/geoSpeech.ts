/**
 * LỜI NÓI → HÌNH HỌC trên bảng: cả đoạn đang nói được đọc lại từ đầu mỗi lần chữ đổi, dựng trên hình lúc bắt đầu nói (`base`),
 * nên máy nghe sửa lại một chữ thì hình sửa theo, không chồng thêm nét. Thuần tính toán; bảng lo việc vẽ (SmartboardCanvas) và nhịp nghe (voiceBuild).
 */
import {buildScene, type GeoScene} from '../geometryProblem';
import {coords, examNames, examParts, examText, type ExamParts} from './geoExam';
import {fitScene, projections} from './geoFit';
import {freshAt, freshFigure, geoNames, numbers} from './geoNames';
import {geoOrder, splitOrders, twoParallelograms, type GeoAct} from './geoOrder';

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
  const out: GeoHeard = {scene: {...scene, ignored: []}, fresh: true, sure: /[A-Z]'?(?:\.?[A-Z]'?){2}/.test(text), done: [], missed: [], tells: []};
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

export function geoSpeech(heard: string, base: GeoScene | null): GeoHeard | null {
  const r = speak(heard, rays(base, true));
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
  if (at !== null && !exam) {
    const k = parts.findIndex((x, i) => i > 0 && (ADDS.test(x) || ADDS.test(x[0].toLowerCase() + x.slice(1)) || MORE.test(x) || ASKS.test(x)));
    const head = k < 0 ? parts : parts.slice(0, k);
    scene = freshFigure(head.join(', '));
    if (!scene) return !HANDS.test(text) && (STEP.test(text) || /(?<!\p{L})(?:hơn|tia|tạo|gốc|bán kính|vectơ|véc ?tơ)(?!\p{L})/u.test(text)) ? readExam(text.slice(at)) : null;
    parts = k < 0 ? [] : parts.slice(k);
  }
  if (!scene) return null;
  const out: GeoHeard = exam ?? {scene, fresh: at !== null, sure: at === null || /[A-Z]'?(?:\.?[A-Z]'?){2}/.test(text), done: [], missed: at === null ? [] : scene.ignored.slice(0, 2), tells: []};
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
    const r = geoOrder(out.scene, part);
    if (!r) lost++;
    else if ('scene' in r) {
      past.push(out.scene);
      out.scene = r.scene;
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
