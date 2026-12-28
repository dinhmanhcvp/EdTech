/** Đề Cơ, Sóng, Hạt nhân → số liệu của các hình cơ học (cùng dạng với hình vẽ tay) hoặc bài có sẵn. */
import {recognizeDrawn} from '../drawn';
import {LEGACY_BLUEPRINTS} from '../legacyBlueprints';
import type {Fig} from '../drawn/mech';
import type {StrokeLike} from '../drawn/ink';
import {drawn, preset, type Reader, type Reading} from './index';
import {take, type Num, type Problem} from './text';

const r3 = (v: number) => Number(v.toPrecision(4));
const NO_RUB = /khong (?:co )?ma sat|bo qua (?:moi )?(?:luc )?(?:ma sat|luc can)|nhan bong|ma sat khong dang ke|khong ke ma sat|(?:san|mat|ban|doc|nghieng)[^.,]{0,25} nhan(?!\w)/;
/** hệ số ma sát của đề; đề không nhắc tới ma sát thì coi như không có */
const rub = (p: Problem, used: Set<Num>) => take(p, used, {fam: '', near: /he so ma sat[^,.;]*|ma sat (?:truot |nghi |lan )?(?:la|bang)|\bmu\b/, sym: /^muy?$/}) ?? (NO_RUB.test(p.t) || !/ma sat/.test(p.t) ? 0 : undefined);
/** g của đề: đọc để khỏi lẫn với gia tốc của vật */
const gravity = (p: Problem, used: Set<Num>) => take(p, used, {fam: 'accel', sym: /^g$/, near: /trong truong|roi tu do(?: la| bang)?|\bg\b/, not: /van toc/});
const own = (p: Problem, f: (used: Set<Num>) => Reading | null): Reading | null => f(new Set());
const mass = (p: Problem, used: Set<Num>, sym?: RegExp, near?: RegExp) => {
  const m = take(p, used, {fam: 'mass', sym, near: near ?? /khoi luong|nang|vat|\bm\b/});
  if (m !== undefined) return r3(m);
  // "vật nặng 400 N", "trọng lượng 50 N", "P = 20 N"
  const P = p.nums.find((n) => n.fam === 'force' && !used.has(n) && (n.sym === 'p' || /(?:trong luong|trong luc|\bnang)[^0-9,.;]{0,24}$/.test(n.before)) && !/luc (?:keo|day|dan hoi)[^,.;]*$/.test(n.before));
  if (P) used.add(P);
  return P && r3(P.si / 10);
};
/** mọi khối lượng theo thứ tự đọc, có m1, m2 thì theo chỉ số */
const masses = (p: Problem, used: Set<Num>): Num[] => {
  const ms = p.nums.filter((n) => n.fam === 'mass');
  ms.forEach((n) => used.add(n));
  return /^m\d$/.test(ms[0]?.sym ?? '') ? [...ms].sort((a, b) => a.sym.localeCompare(b.sym)) : ms;
};
const pick = (base: Record<string, number>, got: Record<string, number | undefined>) => ({...base, ...Object.fromEntries(Object.entries(got).filter(([, v]) => v !== undefined && Number.isFinite(v)))}) as Record<string, number>;

const SLOPE = /mặt phẳng nghiêng|mặt nghiêng|máng nghiêng|(?<!\p{L})dốc|cầu trượt|tấm ván nghiêng|nghiêng (?:một )?góc/u;
const PULLEY = /ròng rọc|rong roc|atwood|atút|pa ?lăng/;

const incline: Reader = (p) => own(p, (used) => {
  if (!SLOPE.test(p.s) || PULLEY.test(p.s) || /lò xo|con lắc|độ dốc|độ thị|đồ thị|hypebol|parabol/.test(p.s)) return null;
  gravity(p, used);
  const mu = rub(p, used);
  const m = mass(p, used);
  const h = take(p, used, {fam: 'length', sym: /^h$/, near: /cao|\bh\b/, not: /dai/});
  const len = take(p, used, {fam: 'length', sym: /^[sl]$/, near: /dai|quang duong|doan duong|doc/});
  const v0 = /(?:ném|đẩy|truyền|bắn|búng|trượt|chạy|lao|đi|phóng)[^.]*(?<!\p{L})lên|lên dốc/u.test(p.s) ? take(p, used, {fam: 'speed', near: /van toc|toc do/, not: /chan doc|cuoi/}) : undefined;
  let al = take(p, used, {fam: 'angle', near: /goc|nghieng|alpha/});
  if (al === undefined && h && len && h < len) al = r3((Math.asin(h / len) * 180) / Math.PI);
  const a = al ?? 30;
  // đẩy lên dốc mà đề không cho dốc dài bao nhiêu: đủ dài để thấy vật dừng rồi trượt xuống
  const up = v0 && !h && !len ? Math.max(2, Math.ceil((v0 * v0) / (20 * Math.sin((a * Math.PI) / 180)) + 1)) : 2;
  return drawn({kind: 'incline', num: pick({al: a, m: 2, mu: 0.2, len: h ? r3(h / Math.sin((a * Math.PI) / 180)) : up}, {m, mu, len, v0}), dir: 1, at: v0 ? 0.85 : 0.15, round: /quả cầu|viên bi|hòn bi|quả bóng/.test(p.s)}, used);
});

const BODY = (s: string): 'box' | 'cart' | 'ball' => (/(?<!\p{L})(?:xe|ô tô|toa|tàu|xe lăn)(?!\p{L})/u.test(s) ? 'cart' : /quả cầu|viên bi|hòn bi|quả bóng/.test(s) ? 'ball' : 'box');
const push: Reader = (p) => own(p, (used) => {
  if (SLOPE.test(p.s) || PULLEY.test(p.s) || /lò xo|va chạm|hai vật|dây nối|đòn|bập bênh|thanh|điện|từ trường|nhúng|chất lỏng|pit|piston/.test(p.s)) return null;
  if (!/kéo|đẩy|tác dụng|lực|trượt/.test(p.s) || !/kéo|đẩy|sàn|mặt bàn|nằm ngang|mặt đường|mặt phẳng ngang|đứng yên|gia tốc|định luật (?:ii|2|hai)/.test(p.s)) return null;
  gravity(p, used);
  const F = take(p, used, {fam: 'force', sym: /^f/, near: /luc(?: keo| day| khong doi| nam ngang| theo phuong ngang)*|keo|day/, not: /trong luong|ma sat|luc can/});
  const m = mass(p, used);
  if (F === undefined || m === undefined) return null;
  const what = BODY(p.s);
  return drawn({kind: 'push', num: pick({F: 10, m: 2, mu: what === 'cart' ? 0.05 : 0.3}, {F, m, mu: rub(p, used), ang: what === 'ball' ? undefined : take(p, used, {fam: 'angle', near: /goc|phuong ngang/})}), dir: 1, body: what}, used, /kéo|đẩy|trượt|sàn|nằm ngang/.test(p.s) ? 2 : 1);
});

const FALL = /rơi tự do|thả rơi|được thả|thả (?:nhẹ |một |không |cho )|rơi (?:từ|không|xuống|trong|ở)|buông|đánh rơi/;
const fall: Reader = (p) => own(p, (used) => {
  if (!FALL.test(p.s) || SLOPE.test(p.s) || PULLEY.test(p.s) || /lò xo|con lắc|thả (?:chìm |nổi )?(?:vào|vô|trong) (?:nước|chất|bình|dầu)|vào nước|chất lỏng|ném|điện|dính|nam châm|ống dây|nhiệt|đá lạnh/.test(p.s)) return null;
  const given = gravity(p, used);
  const g = given ?? 10;
  // "trong (n) giây cuối rơi được s": s = g·n·(t − n/2), độ cao là h = g·t²/2
  const tail = p.nums.find((n) => n.fam === 'length' && /giay cuoi/.test(`${n.before} ${n.after}`));
  if (tail) used.add(tail);
  const span = tail && p.nums.find((n) => n.fam === 'time' && /^\s*cuoi/.test(n.after));
  if (span) used.add(span);
  let h = take(p, used, {fam: 'length', sym: /^[hs]$/, near: /cao|cach mat dat|gieng|sau|tang|\bh\b/});
  if (h === undefined && tail) {
    const n = span?.si ?? 1;
    const end = tail.si / (g * n) + n / 2;
    if (end < n) return null;
    h = r3((g * end * end) / 2);
  }
  const derived = h !== undefined && !p.nums.some((n) => n.fam === 'length' && n.si === h);
  const t = h === undefined ? take(p, used, {fam: 'time', near: /sau|trong|het|mat|thoi gian/, not: /cuoi/}) : undefined;
  if (h === undefined && t) h = r3((g * t * t) / 2);
  if (h === undefined && !/rơi tự do/.test(p.s)) return null;
  mass(p, used);
  const ten = given === 10 || (given === undefined && (derived || !!t));
  return drawn({kind: 'fall', num: {h: h ?? 20}, ...(ten ? {pick: {g: 'earth10'}} : {})}, used, /rơi/.test(p.s) ? 2 : 1);
});

const THROW = /(?<!\p{L})(?:ném|nem ngang|nem xien|bắn|phóng|đá (?:một |quả |bóng|xiên|phạt)|được đá|sút|tung|phát bóng|đẩy tạ|nhảy xa|thả hàng|phun)(?!\p{L})/u;
const thrown: Reader = (p) => own(p, (used) => {
  if (!THROW.test(p.s) || /va chạm|cắm vào|khối gỗ|xuyên|đạn nổ|phóng xạ|hạt nhân|electron|tên lửa|vệ tinh|bắn phá|lò xo|điện trường|giật/.test(p.s)) return null;
  gravity(p, used);
  mass(p, used);
  const v = take(p, used, {fam: 'speed', sym: /^v[0o]?$/, near: /van toc|toc do/, not: /cham dat|gio/});
  let a = take(p, used, {fam: 'angle', near: /goc|xien|alpha|nghieng/});
  const h = take(p, used, {fam: 'length', sym: /^h$/, near: /do cao|cao|cach mat dat|\bh\b/, not: /cuc dai|tam xa|tam bay/});
  if (a !== undefined && /voi phuong thang dung/.test(p.t)) a = 90 - a;
  if (a !== undefined && /xien xuong|chech xuong|huong xuong/.test(p.t)) a = -a;
  if (a === undefined) a = /thẳng đứng|hướng lên trên/.test(p.s) && !/ngang/.test(p.s) ? 89 : /ngang|thả hàng/.test(p.s) ? 0 : /xiên/.test(p.s) ? 45 : undefined;
  if (v === undefined && a === undefined) return null;
  return drawn({kind: 'throw', num: {v: r3(v ?? 10), a: a ?? 45, h: h ?? (a === 0 ? 20 : 0)}, dir: 1}, used);
});

const pendulum: Reader = (p) => own(p, (used) => {
  if (!/con lắc đơn|con lac don/.test(p.s) && !(/(?:quả cầu|quả nặng|viên bi|vật)[^.]*(?:dây|sợi)[^.]*(?:lệch|dao động)/.test(p.s) && !/hai dây|hai sợi|lò xo|điện/.test(p.s))) return null;
  const g = gravity(p, used) ?? 9.8;
  const m = mass(p, used);
  let l = take(p, used, {fam: 'length', sym: /^l/, near: /dai|day|\bl\b/, not: /cao|bien do|cung/});
  let a0 = take(p, used, {fam: 'angle', near: /goc|lech|bien do/});
  const s0 = take(p, used, {fam: 'length', sym: /^s0?$/, near: /bien do(?: dai| cong)?|li do cong/});
  const T = l === undefined ? take(p, used, {fam: 'time', sym: /^t$/, near: /chu k[iy]/}) : undefined;
  if (T) l = r3((g * T * T) / (4 * Math.PI ** 2));
  if (a0 === undefined && s0 && l) a0 = r3((s0 / l) * (180 / Math.PI));
  return drawn({kind: 'pendulum', num: pick({l: 1, a0: 8, m: 0.2, g: 9.8}, {l, a0: a0 && r3(a0), m, g}), side: 1}, used);
});

/** "x = 6cos(4πt + π/3) cm": li độ theo thời gian, biên độ và tần số góc nằm ngay trong phương trình */
const swing: Reader = (p) => own(p, (used) => {
  const m = /(?<!\p{L})x\s*=\s*(\d+(?:,\d+)?)\s*[.*×]?\s*(?:cos|sin)\s*\(?\s*(\d+(?:,\d+)?)?\s*(π|pi)?\s*\.?\s*t/u.exec(p.s);
  if (!m || /con lắc đơn|sóng|điện/.test(p.s)) return null;
  const num = (x?: string) => (x ? Number(x.replace(',', '.')) : 1);
  const w = num(m[2]) * (m[3] ? Math.PI : 1);
  const mm = mass(p, used) ?? 0.4;
  // cả phương trình là một dữ kiện, không báo lại từng số rời
  const [head, ...rest] = p.nums.filter((n) => n.at >= m.index && n.at < m.index + m[0].length);
  if (head) {
    head.text = p.raw.slice(m.index, m.index + m[0].length).trim() + (/^[^()]*\)/.exec(p.raw.slice(m.index + m[0].length))?.[0] ?? '');
    used.add(head);
    rest.forEach((n) => (n.fam = ''));
  }
  const cm = /^[^.;]{0,30}?\)?\s*\(?\s*(cm|mm|m)(?!\p{L})/u.exec(p.s.slice(m.index + m[0].length))?.[1];
  return drawn({kind: 'spring', num: {k: r3(mm * w * w), m: mm, A: r3(num(m[1]) * (cm === 'm' ? 100 : cm === 'mm' ? 0.1 : 1))}, flat: true, dir: 1, n: 8}, used);
});
const spring: Reader = (p) => own(p, (used) => {
  if (!/lò xo|lo xo/.test(p.s) || PULLEY.test(p.s) || SLOPE.test(p.s)) return null;
  const g = gravity(p, used) ?? 10;
  const ks = p.nums.filter((n) => n.fam === 'springk');
  if (/hai lò xo|ghép lò xo/.test(p.s)) {
    ks.slice(0, 2).forEach((n) => used.add(n));
    return preset('PHYS_SPRING_HOOKE', {k1: ks[0]?.si, k2: ks[1]?.si, m: mass(p, used)}, used);
  }
  let k = take(p, used, {fam: 'springk'});
  let m = mass(p, used);
  const F = take(p, used, {fam: 'force', near: /luc|trong luong/});
  if (m === undefined && F !== undefined && /treo|trọng lượng/.test(p.s)) m = r3(F / 10);
  const sway = /dao động|biên độ|chu k[ìỳ]|tần số|con lắc|buông|thả nhẹ|nén[^.]*(?:đẩy|bắn|phóng)|(?:sàn|mặt)[^.,]*(?:nhẵn|trơn)/.test(p.s);
  // "dài tự nhiên 20 cm… thì dài 24 cm": độ dãn là hiệu hai chiều dài
  const long = (re: RegExp) => p.nums.find((n) => n.fam === 'length' && re.test(n.before));
  const L0 = long(/(?:tu nhien|ban dau)(?: cua lo xo)?(?: la| bang)? ?$/);
  const L1 = L0 && long(/(?<!tu nhien[^,.]*)(?:lo xo|luc nay|khi do|thi)(?: co)?(?: chieu)? dai(?: la| bang| toi| den)? ?$/);
  if (L0 && L1) used.add(L0).add(L1);
  const stretch = L0 && L1 ? r3(Math.abs(L1.si - L0.si)) : take(p, used, {fam: 'length', near: /(?:dan|nen|dai) (?:ra |them |mot doan |ra them )*|bien dang|gian/, not: /chieu dai|dai tu nhien|bien do|ban dau/});
  let A = take(p, used, {fam: 'length', sym: /^a$/, near: /bien do|vi tri can bang|keo[^,.]*/, not: /chieu dai|tu nhien/});
  const T = take(p, used, {fam: 'time', sym: /^t$/, near: /chu k[iy]/});
  const f = take(p, used, {fam: 'freq', sym: /^f$/, near: /tan so/});
  const w = take(p, used, {fam: 'angspeed', near: /tan so goc|omega/});
  const w2 = w ? w * w : T ? (2 * Math.PI / T) ** 2 : f ? (2 * Math.PI * f) ** 2 : undefined;
  if (k === undefined && w2) k = r3((m ?? 0.4) * w2);
  else if (m === undefined && w2 && k) m = r3(k / w2);
  if (!sway) {
    if (k === undefined && stretch && (m || F)) k = r3((F ?? m! * g) / stretch);
    if (m === undefined && k && stretch) m = r3((k * stretch) / g);
    return preset('PHYS_SPRING_HOOKE', {k1: k, m}, used);
  }
  if (A === undefined && stretch !== undefined) A = stretch;
  return drawn({kind: 'spring', num: pick({k: 40, m: 0.4, A: 4}, {k, m, A: A && r3(A * 100)}), flat: !/treo|thẳng đứng/.test(p.s), dir: 1, n: 8, round: /quả cầu|viên bi/.test(p.s)}, used);
});

const LEFT = /trai|thu nhat|dau tien|dau a\b|ben a\b|vat a\b|nguoi a\b/;
const lever: Reader = (p) => own(p, (used) => {
  if (!/đòn bẩy|bập bênh|cánh tay đòn|xà beng|đòn gánh|gánh (?:hai|một)|thanh[^.]*(?:trục quay|điểm tựa|quay quanh|giá đỡ)|quy tắc moment/.test(p.s) || PULLEY.test(p.s)) return null;
  gravity(p, used);
  const things = p.nums.filter((n) => n.fam === 'mass' || n.fam === 'force').filter((n) => !/thanh[^,.]*(?:khoi luong|nang|trong luong)[^,.]*$/.test(n.before));
  const arms = p.nums.filter((n) => n.fam === 'length' && !/thanh[^,.]*dai[^,.]*$|don[^,.]*dai[^,.]*$|dai (?:tong cong )?$|chieu dai/.test(n.before.slice(-26)));
  if (!things.length) return null;
  const n = Math.min(4, Math.max(2, things.length));
  const loads: {side: number; force?: boolean; up?: boolean; hang: boolean; round: boolean}[] = [];
  const num: Record<string, number> = {};
  const side = Array.from({length: n}, (_, i) => (things[i] ? (/phai/.test(things[i].before) ? 1 : LEFT.test(things[i].before) ? -1 : 0) : 0));
  const taken = new Set<Num>();
  const armOf = Array.from({length: n}, (_, i) => {
    const q = things[i];
    if (!q) return undefined;
    // số chiều dài đọc sau vật này và trước vật kế tiếp là của nó; không có thì theo thứ tự ("cánh tay đòn 50 cm và 80 cm")
    const a = arms.find((x) => x.at > q.at && !(things[i + 1] && x.at > things[i + 1].at) && !taken.has(x));
    if (a) taken.add(a);
    return a;
  });
  const free = arms.filter((x) => !taken.has(x));
  for (let i = 0; i < n; i++) {
    const q = things[i];
    const a = armOf[i] ?? free.shift();
    if (q) used.add(q);
    if (a) used.add(a);
    const other = armOf.find(Boolean) ?? arms[0];
    num[`m${i}`] = q ? r3(q.fam === 'force' ? q.si / 10 : q.si) : num.m0;
    num[`d${i}`] = r3(a?.si ?? other?.si ?? 1);
    const pull = q?.fam === 'force' && !/trong luong|vat/.test(q.before.slice(-30));
    loads.push({side: side[i] || (i ? -loads[0].side : -1), hang: /treo|móc/.test(p.s) && !pull, round: false, ...(pull ? {force: true} : {})});
  }
  // một vật, hỏi vật kia cho cân bằng: tính theo quy tắc moment (số tính ra bị che)
  if (things.length === 1 && /cân bằng|thăng bằng/.test(p.s) && num.d0 > 0) {
    const bar = p.nums.find((x) => x.fam === 'length' && !arms.includes(x));
    if (arms.length === 1 && bar && bar.si > num.d0) num.d1 = r3(bar.si - num.d0);
    num.m1 = r3((num.m0 * num.d0) / num.d1);
  }
  // cả thanh: đề cho thì lấy, không thì dài hơn cánh tay đòn lớn nhất một chút
  const reach = (s: number) => Math.max(0.2, ...loads.map((q, i) => (q.side === s ? num[`d${i}`] : 0)));
  const far = Math.max(reach(-1), reach(1)) * 1.15;
  return drawn({kind: 'lever', num, bar: [r3(far), r3(far)], loads}, used, things.length > 1 || arms.length ? 2 : 1);
});

/** nét vẽ gọn của một hệ vật để bộ đọc hệ ghép dựng đúng dây, ròng rọc, mặt đỡ */
const ink = (...ls: [number, number][][]): StrokeLike[] => ls.map((q) => ({points: q.flatMap((a, i) => (i ? Array.from({length: 12}, (_, k) => ({x: q[i - 1][0] + ((a[0] - q[i - 1][0]) * (k + 1)) / 12, y: q[i - 1][1] + ((a[1] - q[i - 1][1]) * (k + 1)) / 12})) : [{x: a[0], y: a[1]}]))}) as StrokeLike);
const boxAt = (cx: number, cy: number, w: number, h: number): [number, number][] => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2], [cx - w / 2, cy - h / 2]];
const ringAt = (cx: number, cy: number, r: number): [number, number][] => Array.from({length: 37}, (_, i) => [cx + r * Math.cos((i * Math.PI) / 18), cy + r * Math.sin((i * Math.PI) / 18)]);
const hatch = (x0: number, x1: number, y: number): [number, number][][] => Array.from({length: Math.round((x1 - x0) / 26)}, (_, i) => [[x0 + 8 + i * 26, y], [x0 - 4 + i * 26, y + 11]]);
const SKETCH = {
  table: () => ink([[80, 260], [440, 260]], [[440, 260], [440, 440]], boxAt(260, 234, 64, 50), ringAt(464, 252, 24), [[292, 230], [462, 228]], [[488, 252], [488, 350]], boxAt(488, 378, 60, 54)),
  slope: () => {
    const a = Math.atan2(230, 400);
    const [bx, by] = [260, 420 - (180 * 230) / 400];
    const at = (s: number, n: number): [number, number] => [bx + s * Math.cos(a) - n * Math.sin(a), by - s * Math.sin(a) - n * Math.cos(a)];
    return ink([[80, 420], [480, 190], [480, 420], [80, 420]], [at(-35, 2), at(-35, 46), at(35, 46), at(35, 2), at(-35, 2)], ringAt(500, 166, 24), [at(35, 23), [488, 145]], [[524, 166], [524, 290]], boxAt(524, 318, 56, 54));
  },
  pair: () => ink([[60, 340], [600, 340]], ...hatch(60, 600, 342), boxAt(150, 310, 80, 58), boxAt(330, 308, 86, 62), [[190, 310], [287, 310]], [[373, 308], [500, 308]], [[484, 298], [500, 308], [484, 318]]),
};
const rigs = new Map<string, Fig | null>();
const rigOf = (k: keyof typeof SKETCH): Fig | null => {
  if (!rigs.has(k)) rigs.set(k, recognizeDrawn(SKETCH[k]()).find((h) => h.fig.kind === 'rig')?.fig ?? null);
  return rigs.get(k)!;
};
const rig: Reader = (p) => own(p, (used) => {
  const pair = !PULLEY.test(p.s) && !SLOPE.test(p.s) && /hai (?:vật|xe|khối|thùng)|vật thứ hai|vật b(?!\p{L})|m2/u.test(p.s) && /nối[^.]*(?:dây|sợi)|(?:dây|sợi)[^.]*nối/.test(p.s) && /kéo/.test(p.s) && p.nums.some((n) => n.fam === 'force');
  const k = pair ? 'pair' : !PULLEY.test(p.s) || /ròng rọc động/.test(p.s) ? null : SLOPE.test(p.s) ? 'slope' : /mặt bàn|bàn nằm ngang|mép bàn|cạnh bàn|mặt phẳng (?:nằm )?ngang|mặt sàn|trên bàn/.test(p.s) ? 'table' : null;
  const base = k && rigOf(k);
  if (!base) return null;
  gravity(p, used);
  const mu = rub(p, used);
  const F = pair ? take(p, used, {fam: 'force', near: /luc|keo/}) : undefined;
  const al = take(p, used, {fam: 'angle', near: /goc|nghieng|alpha/});
  const ms = masses(p, used);
  const movers = (base as unknown as {movers?: {t: string; on: number}[]; rig?: {movers: {t: string; on: number}[]}}).movers ?? (base as unknown as {rig: {movers: {t: string; on: number}[]}}).rig?.movers ?? [];
  const hangs = (n: Num) => /treo|thang dung|dau (?:con lai|kia)|ngoai/.test(n.before) && !/tren (?:mat |ban)/.test(n.before);
  const num = {...base.num};
  const bodies = movers.map((q, i) => ({q, i})).filter(({q}) => q.t === 'body');
  const [m0, m1] = ms.length > 1 && hangs(ms[0]) && !hangs(ms[1]) ? [ms[1], ms[0]] : ms;
  const [first, second] = pair ? bodies : [bodies.find(({q}) => q.on >= 0), bodies.find(({q}) => q.on === -1)];
  if (first && m0) num[`m${first.i + 1}`] = m0.si;
  if (second && (m1 ?? m0)) num[`m${second.i + 1}`] = (m1 ?? m0).si;
  if ('mu' in num && mu !== undefined) num.mu = mu;
  const alKey = Object.keys(num).find((q) => /^al\d/.test(q));
  if (alKey && al !== undefined) num[alKey] = al;
  const fKey = Object.keys(num).find((q) => /^F\d?/.test(q));
  if (fKey && F !== undefined) num[fKey] = F;
  return drawn({...base, num}, used);
});

const pulley: Reader = (p) => own(p, (used) => {
  if (!PULLEY.test(p.s)) return null;
  if (!/ròng rọc động|pa ?lăng/.test(p.s) && (SLOPE.test(p.s) || /mặt bàn|bàn nằm ngang|mép bàn|cạnh bàn|mặt phẳng (?:nằm )?ngang|trên bàn/.test(p.s))) return null;
  gravity(p, used);
  if (/ròng rọc động|pa ?lăng/.test(p.s)) return drawn({kind: 'pulley', num: pick({m1: 4}, {m1: mass(p, used)}), type: 'movable', two: false, load: 1}, used);
  const ms = masses(p, used).map((n) => n.si);
  const two = ms.length > 1 || /hai (?:vật|quả|đầu)/.test(p.s);
  const m1 = ms[0] ?? mass(p, used) ?? 4;
  return drawn({kind: 'pulley', num: two ? {m1, m2: ms[1] ?? 2} : {m1}, type: 'fixed', two, load: -1, hang: two ? [4, 4] : [4, 0]}, used);
});

const RHO: [RegExp, number][] = [[/nước biển|nước muối/, 1030], [/thủy ngân/, 13600], [/dầu/, 800], [/cồn|ethanol|rượu/, 790], [/xăng/, 700], [/nước/, 1000]];
const SOLID: [RegExp, number][] = [[/nhôm/, 2700], [/sắt|thép/, 7800], [/đồng(?! hồ| chất| thời)/, 8900], [/chì/, 11300], [/gỗ/, 700], [/nước đá|cục đá/, 900], [/vàng/, 19300], [/đá/, 2600]];
const buoy: Reader = (p) => own(p, (used) => {
  if (!/ác ?-?si ?-?mét|archimedes|đẩy ác|nhúng|thả[^.]*(?:vào|trong) (?:nước|chất lỏng|dầu|bình|thủy ngân|bể|chậu)|nổi (?:trên|trong|lơ)|ngập trong|chìm|lực đẩy (?:của )?(?:nước|chất lỏng)/.test(p.s)) return null;
  if (/điện|dung dịch|nhiệt|kẽm sun|quỳ|°c|áp suất/.test(p.s) && !/ác ?-?si|archimedes|lực đẩy/.test(p.s)) return null;
  if (p.live && !/nước|chất lỏng|dầu|thủy ngân|chìm|nổi/.test(p.s)) return null; // "nhúng thanh sắt…": chưa biết vào nước hay vào dung dịch
  gravity(p, used);
  const fluid = /nuoc|chat long|dau|thuy ngan|con|bien/;
  const ds = p.nums.filter((n) => n.fam === 'density');
  // "thả vào nước, khối lượng riêng của gỗ là 600": tên đứng gần số nhất quyết định
  const last = (s: string, re: RegExp) => Math.max(-1, ...[...s.matchAll(new RegExp(re.source, 'g'))].map((m) => m.index));
  const liquid = ds.find((n) => last(n.before, fluid) > last(n.before, /(?<![a-z])(?:go|sat|thep|nhom|dong|chi|da|vang|vat|khoi(?! luong)|qua cau)(?![a-z])/));
  const solid = ds.find((n) => n !== liquid);
  [liquid, solid].forEach((n) => n && used.add(n));
  const vol = take(p, used, {fam: 'volume', near: /the tich/});
  const side = take(p, used, {fam: 'length', near: /canh/});
  const m = mass(p, used);
  const V = vol ? vol * 1000 : side ? side ** 3 * 1e6 : undefined;
  const rho = solid?.si ?? (m && V ? (m / V) * 1e6 : SOLID.find(([re]) => re.test(p.s))?.[1]);
  const rhoL = liquid?.si ?? RHO.find(([re]) => re.test(p.s))?.[1] ?? 1000;
  return drawn({kind: 'buoy', num: {rho: r3(rho ?? 700), rhoL, V: r3(V ?? (m && rho ? (m / rho) * 1e6 : 200))}, hung: /lực kế|treo/.test(p.s), round: /quả cầu|viên bi/.test(p.s), size: 0.34, level: 0.7}, used);
});

const collide: Reader = (p) => own(p, (used) => {
  if (!/va chạm|dính vào nhau|cắm vào|móc (?:vào|nối)|ghép vào toa|đâm vào|bắn vào (?:khối|thùng|xe|bao)/.test(p.s) || /phân tử|con lắc đơn|tường|sàn/.test(p.s)) return null;
  const ms = masses(p, used).map((n) => n.si);
  // vận tốc kể sau lúc va chạm là kết quả, không phải dữ kiện để chạy mô hình
  const cut = /sau do|sau (?:khi )?(?:va cham|tuong tac)|bat (?:nguoc )?(?:lai|tro lai)|doi nguoc/.exec(p.t)?.index ?? Infinity;
  const vs = p.nums.filter((n) => n.fam === 'speed' && n.at < cut);
  vs.slice(0, 2).forEach((n) => used.add(n));
  if (!ms.length && !vs.length) return null;
  const rest = /đứng yên|đang nằm yên|nằm yên|đang đỗ/.test(p.s);
  const v2 = vs[1]?.si ?? 0;
  // vật một đứng yên, vật hai lao tới: đổi vai để vật chạy luôn từ trái sang
  const against = /ngược chiều|đến gần nhau|lại gần nhau|tiến lại|về phía nhau/.test(p.s);
  const e = /mềm|dính|cắm vào|ghép|móc|cùng chuyển động|cùng vận tốc|vận tốc chung/.test(p.s) ? 0 : /đàn hồi/.test(p.s) ? 1 : undefined;
  return drawn({kind: 'collide', num: pick({m1: 2, m2: 2, v1: 4, v2: 0}, {m1: ms[0], m2: ms[1] ?? (/giống nhau|cùng khối lượng|bằng nhau/.test(p.s) ? ms[0] : undefined), v1: vs[0] && r3(vs[0].si), v2: vs[1] ? r3(against ? -Math.abs(v2) : v2) : rest ? 0 : undefined, e}), ...(/(?<!\p{L})(?:xe|toa|tàu)(?!\p{L})/u.test(p.s) ? {} : {who: /đạn/.test(p.s) && /gỗ/.test(p.s) ? 'bullet' : 'thing'})}, used);
});

const forces: Reader = (p) => own(p, (used) => {
  const three = /ba lực|3 lực/.test(p.s);
  if (!/hợp lực|hai lực|đồng quy|lực thành phần|tổng hợp lực/.test(p.s) && !three) return null;
  if (/dây|đòn|moment|điện tích|dòng điện|song song/.test(p.s) && !/đồng quy/.test(p.s)) return null;
  const fs = p.nums.filter((n) => n.fam === 'force' && !/hop luc[^,.]*$/.test(n.before));
  const as = p.nums.filter((n) => n.fam === 'angle');
  if (three || fs.length > 2) {
    const mags = fs.length >= 3 ? fs.slice(0, 4).map((n) => n.si) : fs.length ? [0, 1, 2].map((i) => (fs[i] ?? fs[0]).si) : [10, 10, 10];
    [...fs.slice(0, 4), ...as.slice(0, 2)].forEach((n) => used.add(n));
    const dirs = /từng đôi một|đôi một/.test(p.s) || !as.length ? mags.map((_, i) => Math.round(((i * 360) / mags.length + 180) % 360) - 180) : mags.map((_, i) => as.slice(0, i).reduce((s, n) => s + n.value, 0)).map((v) => (v > 180 ? v - 360 : v));
    return drawn({kind: 'sum', num: Object.fromEntries(mags.flatMap((F, i) => [[`F${i + 1}`, F], [`a${i + 1}`, dirs[i]]])), n: mags.length, box: false}, used);
  }
  if (!fs.length) return null;
  [...fs.slice(0, 2), ...as.slice(0, 1)].forEach((n) => used.add(n));
  const a = as[0]?.value ?? (/vuông góc/.test(p.s) ? 90 : /ngược chiều/.test(p.s) ? 180 : /cùng chiều/.test(p.s) ? 0 : 60);
  return drawn({kind: 'forces', num: {F1: fs[0].si, F2: (fs[1] ?? fs[0]).si, a}}, used);
});

const strings: Reader = (p) => own(p, (used) => {
  if (!/treo[^.]*(?:hai|2) (?:sợi |đầu )?dây|(?:hai|2) (?:sợi )?dây[^.]*treo|treo (?:vào |ở )?(?:chính )?giữa (?:sợi )?dây|dây ac và|dây oa và/.test(p.s) || /điện|lò xo|ròng rọc/.test(p.s)) return null;
  const m = mass(p, used);
  const as = p.nums.filter((n) => n.fam === 'angle').slice(0, 2);
  as.forEach((n) => used.add(n));
  // mô hình đo góc dây so với phương thẳng đứng
  const lean = (n?: Num) => (n ? (/phuong ngang|nam ngang|voi tran|phuong nam/.test(p.t) ? 90 - n.value : /hop voi nhau|giua hai day/.test(p.t) ? n.value / 2 : n.value) : undefined);
  return drawn({kind: 'strings', num: pick({F1: 10, al: 40, b: 40}, {F1: m && r3(m * 10), al: lean(as[0]), b: lean(as[1] ?? as[0])})}, used);
});

const orbit: Reader = (p) => own(p, (used) => {
  if (!/tròn đều|quay đều|chuyển động tròn|hướng tâm|bánh xe|đĩa tròn|vòng xiếc|đu quay|khúc cua|vòng xuyến/.test(p.s) || /từ trường|khung dây|electron|hạt|vệ tinh|cuộn/.test(p.s)) return null;
  const m = mass(p, used);
  let r = take(p, used, {fam: 'length', sym: /^r$/, near: /ban kinh|\br\b/});
  if (r === undefined) { const d = take(p, used, {fam: 'length', near: /duong kinh/}); r = d && d / 2; }
  let T = take(p, used, {fam: 'time', sym: /^t$/, near: /chu k[iy]|mot vong|moi vong|het|trong/});
  const f = take(p, used, {fam: 'freq', near: /tan so|quay|voi/});
  const w = take(p, used, {fam: 'angspeed'});
  const v = take(p, used, {fam: 'speed', near: /toc do|van toc/});
  const laps = /(\d+) vong/.exec(p.t);
  if (T && laps && Number(laps[1]) > 1) T /= Number(laps[1]);
  T ??= f ? 1 / f : w ? (2 * Math.PI) / w : v && r ? (2 * Math.PI * r) / v : undefined;
  if (r === undefined && T === undefined) return null;
  return drawn({kind: 'orbit', num: pick({r: 1, T: 2, m: 0.5}, {r: r && r3(r), T: T && r3(T), m})}, used);
});

/** các chặng chuyển động đọc lần lượt → đồ thị vận tốc – thời gian */
const motion: Reader = (p) => own(p, (used) => {
  if (!/nhanh dần|chậm dần|hãm phanh|phanh|thẳng đều|chạy đều|đi đều|tăng tốc|tăng ga|rời (?:bến|ga)|khởi hành|gia tốc|chuyển động đều|vận tốc không đổi/.test(p.s)) return null;
  if (SLOPE.test(p.s) || PULLEY.test(p.s) || /lò xo|dao động|tròn|ném|rơi|điện|lực (?:kéo|đẩy|hãm|\d)|đồ thị li độ|(?:hai|2) (?:xe|người|vật|tàu|ô tô|chất điểm)|gặp nhau|đuổi kịp|ngược chiều/.test(p.s)) return null;
  const parts = p.s.split(/(?<!\d)[.,;](?!\d)|(?<!\p{L})(?:rồi|sau đó|tiếp theo|tiếp đó|thì)(?!\p{L})/u);
  const pts: [number, number][] = [];
  let at = 0;
  let clock = 0;
  let v: number | undefined;
  let phase: 'up' | 'down' | 'even' | null = null;
  let need: {v1?: number; dt?: number; a?: number; s?: number} = {};
  const start = (x: number) => { v = x; if (!pts.length) pts.push([0, x]); };
  const settle = () => {
    if (!phase || v === undefined) return;
    let {v1, dt} = need;
    const {a, s} = need;
    if (phase === 'even') {
      v1 = v;
      dt ??= s !== undefined && v ? s / v : undefined;
    } else {
      const k = phase === 'up' ? 1 : -1;
      if (v1 === undefined && a !== undefined && dt !== undefined) v1 = Math.max(0, v + k * Math.abs(a) * dt);
      if (v1 === undefined && a !== undefined && s !== undefined) v1 = Math.sqrt(Math.max(0, v * v + 2 * k * Math.abs(a) * s));
      if (v1 !== undefined && dt === undefined) dt = a ? Math.abs((v1 - v) / a) : s !== undefined && v + v1 > 0 ? (2 * s) / (v + v1) : undefined;
      if (v1 === undefined && s !== undefined && dt) v1 = Math.max(0, (2 * s) / dt - v);
    }
    if (v1 === undefined || !dt) return;
    clock += dt;
    v = v1;
    pts.push([clock, v1]);
    phase = null;
    need = {};
  };
  for (const part of parts) {
    const from = p.s.indexOf(part, at);
    at = from + part.length;
    const c = p.t.slice(from, at);
    const here = p.nums.filter((n) => n.at >= from && n.at < at);
    if (/\?|^\s*(?:hoi|tinh|tim|xac dinh)\b/.test(c)) continue;
    const kind = /nhanh dan|tang toc|tang ga/.test(c) ? 'up' : /cham dan|phanh/.test(c) ? 'down' : /thang deu|chay deu|di deu|chuyen dong deu|khong doi/.test(c) ? 'even' : null;
    if (/trang thai nghi|roi (?:ben|ga)|khoi hanh|bat dau chuyen dong|khong van toc|dung yen/.test(c) && v === undefined) { start(0); phase ??= 'up'; }
    const speeds = here.filter((n) => n.fam === 'speed').map((n) => (used.add(n), n.si));
    if (kind && kind !== phase) { settle(); phase = kind; }
    if (v === undefined && speeds.length) start(speeds.shift()!);
    for (const n of here) {
      if (n.fam === 'time') { need.dt = (need.dt ?? 0) || n.si; used.add(n); }
      if (n.fam === 'accel' && !/trong truong|\bg\b/.test(n.before)) { need.a = n.si; used.add(n); }
      if (n.fam === 'length') { need.s = n.si; used.add(n); }
    }
    if (speeds.length && phase !== 'even') need.v1 = speeds[speeds.length - 1];
    if (phase === 'down' && /dung (?:lai|han)|den khi dung/.test(c)) need.v1 = 0;
    settle();
  }
  if (phase === 'down' && need.v1 === undefined) { need.v1 = 0; settle(); }
  if (pts.length < 2) return null;
  const [X, Y] = [r3(clock), r3(Math.max(...pts.map((q) => q[1]), 1e-6))];
  return drawn({kind: 'motion', num: {X, Y}, pts: pts.map(([t, y]) => [r3(t / clock), r3(y / Y)]), poly: true, q: 'v'}, used);
});

/** đi nhiều chặng, mỗi chặng một tốc độ, có chỗ dừng → đồ thị quãng đường – thời gian */
const trip: Reader = (p) => own(p, (used) => {
  if (!/đi|chạy|bơi|bay|trôi|chuyển động/.test(p.s) || /gia tốc|nhanh dần|chậm dần|phanh|lực|sóng|tròn/.test(p.s)) return null;
  const legs: {t: number; s: number}[] = [];
  let at = 0;
  for (const part of p.s.split(/(?<!\d)[.,;](?!\d)|(?<!\p{L})(?:rồi|sau đó|tiếp theo|tiếp đó|thì|và)(?!\p{L})|(?<=\s)(?=(?:nửa|đoạn|phần|quãng đường|quãng) (?:sau|còn lại))/u)) {
    const from = p.s.indexOf(part, at);
    at = from + part.length;
    const here = p.nums.filter((n) => n.at >= from && n.at < at);
    const [v, s, t] = ['speed', 'length', 'time'].map((f) => here.find((n) => n.fam === f));
    if ([v, s, t].filter(Boolean).length >= 2) {
      const T = t?.si ?? s!.si / v!.si;
      legs.push({t: T, s: s?.si ?? v!.si * T});
    } else if (t && /dừng|nghỉ|sửa|đứng/.test(part)) legs.push({t: t.si, s: 0});
    else continue;
    [v, s, t].forEach((n) => n && used.add(n));
  }
  const asked = /đồ thị (?:quãng đường|độ dịch chuyển|s)/.test(p.s);
  if (legs.length < (asked ? 1 : 2) || legs.some((q) => !(q.t > 0))) return null;
  const [T, D] = [legs.reduce((a, q) => a + q.t, 0), legs.reduce((a, q) => a + q.s, 0)];
  if (!D) return null;
  const pts: [number, number][] = [[0, 0]];
  legs.reduce(([a, b], q) => { const n: [number, number] = [a + q.t, b + q.s]; pts.push([r3(n[0] / T), r3(n[1] / D)]); return n; }, [0, 0] as [number, number]);
  const far = T >= 900 && D >= 1000;
  return drawn({kind: 'motion', num: {X: r3(far ? T / 3600 : T), Y: r3(far ? D / 1000 : D)}, pts, poly: true, q: 'x', ...(far ? {unit: 'km'} : {})}, used);
});

const waves: Reader = (p) => own(p, (used) => {
  if (/(?:hai|2) nguồn|giao thoa (?:sóng|trên mặt)|s1[^.]{0,12}s2/.test(p.s) && !/ánh sáng|khe|điện|pin|ắc quy|mạch|song song|nối tiếp/.test(p.s)) {
    const f = p.nums.find((n) => n.fam === 'freq');
    const v = p.nums.find((n) => n.fam === 'speed');
    const lam = p.nums.find((n) => n.fam === 'length' && /buoc song|lamda/.test(n.before));
    const d = p.nums.find((n) => n.fam === 'length' && n !== lam && /cach nhau|khoang cach|s1s2|\bab\b/.test(n.before));
    const mm = {f: f?.si, lambda: lam ? lam.si * 1000 : f && v ? (v.si / f.si) * 1000 : undefined, d: d && d.si * 1000} as Record<string, number | undefined>;
    (lam ? [lam, f, d] : f && v ? [f, v, d] : [f, d]).forEach((n) => n && used.add(n));
    const bp = LEGACY_BLUEPRINTS.PHYS_RIPPLE_TANK();
    const parameters = bp.parameters.map((q) => { const x = mm[q.key]; return x === undefined ? q : {...q, defaultValue: r3(x), min: Math.min(q.min ?? x, x), max: Math.max(q.max ?? x, x)}; });
    return {bp: {...bp, parameters, meta: {}}, used, sure: 2};
  }
  if (/sóng dừng|bụng sóng/.test(p.s)) {
    const said = /(\d+)\s*(bung|bo song|nut)/.exec(p.t);
    const word = /(hai|ba|bốn|năm|sáu|bảy|tám) (bụng|bó|nút)/.exec(p.s);
    const count = said ? Number(said[1]) : word ? ['hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám'].indexOf(word[1]) + 2 : undefined;
    p.nums.filter((n) => /^\s*(?:bung|bo|nut)/.test(n.after)).forEach((n) => used.add(n));
    let n = count && (/nut|nút/.test((said?.[2] ?? word?.[2])!) ? count - 1 : count);
    const L = p.nums.find((q) => q.fam === 'length' && /dai|\bl\b/.test(q.before) && !/buoc song/.test(q.before));
    const f = p.nums.find((q) => q.fam === 'freq');
    const v = p.nums.find((q) => q.fam === 'speed');
    [L, f, v].forEach((q) => q && used.add(q));
    if (!n && L && f && v) n = Math.max(1, Math.round((2 * L.si * f.si) / v.si));
    return preset('PHYS_WAVE_MECH', {mode: 'standing', n, L: L?.si, v: v?.si ?? (L && f && n ? r3((2 * L.si * f.si) / n) : undefined)}, used);
  }
  // sóng truyền: có đủ hai trong ba đại lượng v, f (hoặc T), λ
  if (/sóng/.test(p.s) && !/ánh sáng|điện từ|vô tuyến|quang|khe|rơn-ghen|tia x/.test(p.s)) {
    const v = p.nums.find((q) => q.fam === 'speed');
    const f = p.nums.find((q) => q.fam === 'freq') ?? p.nums.find((q) => q.fam === 'time' && /chu k|\bt\b/.test(q.before));
    const lam = p.nums.find((q) => q.fam === 'length' && /buoc song|lamda|hai (?:dinh|ngon|gon)[^,.;]*$/.test(q.before));
    const hz = f && (f.fam === 'freq' ? f.si : 1 / f.si);
    if ([v, hz, lam].filter((q) => q !== undefined).length >= 2) {
      const l = lam ? lam.si : v!.si / hz!;
      const V = v ? v.si : l * hz!;
      [v, f, lam].forEach((q) => q && used.add(q));
      const near = 10 ** Math.floor(Math.log10(4 * l));
      return preset('PHYS_WAVE_MECH', {mode: /âm|sóng dọc|lò xo/.test(p.s) && !/trên dây|sợi dây|mặt nước|sóng biển/.test(p.s) ? 'long' : 'travel', v: r3(V), f: r3(hz ?? V / l), L: r3(Math.ceil((4 * l) / near) * near)}, used);
    }
  }
  if (/i ?-? ?âng|young|khoảng vân|vân sáng|vân tối|giao thoa ánh sáng|giao thoa[^.]*khe/.test(p.s)) {
    const lam = p.nums.filter((n) => n.fam === 'length').find((n) => n.si < 1e-5);
    const a = p.nums.filter((n) => n.fam === 'length' && n !== lam && n.si <= 0.006).find((n) => /hai khe|khe|\ba\b/.test(n.before) && !/khoang van|van sang|van toi/.test(n.before));
    const D = p.nums.find((n) => n.fam === 'length' && n.si >= 0.3);
    [lam, a, D].forEach((n) => n && used.add(n));
    // đề hỏi bước sóng: tính từ khoảng vân để hình đúng, số đó che lại; thiếu dữ kiện thì vẫn che mức mặc định
    let nm = lam && r3(lam.si * 1e9);
    if (!nm) {
      const many = /(\d+) van (?:sang|toi) lien tiep/.exec(p.t);
      const w = p.nums.find((n) => n.fam === 'length' && !used.has(n) && n.si < 0.05 && (/khoang van[^,.;]*$/.test(n.before) || (many && /lien tiep[^.;]*$/.test(n.before))));
      const i = w && w.si / (many && /lien tiep/.test(w.before) ? Number(many[1]) - 1 : 1);
      if (w) used.add(w);
      nm = i && a && D ? Math.round((a.si * i * 1e9) / D.si) : 600;
      if (nm < 380 || nm > 760) nm = 600;
    }
    return preset('PHYS_YOUNG_INTERFERENCE', {lam: nm, a: a && r3(a.si * 1000), D: D?.si}, used);
  }
  if (/(?:thuyền|ca ?nô|xuồng|tàu|bơi|người)[^.]*(?:sông|dòng nước|nước chảy|xuôi dòng|ngược dòng)/.test(p.s)) {
    // cảnh chỉ có thuyền qua sông: đi dọc dòng (xuôi, ngược) mà không sang bờ thì không có hình đúng
    if (/xuoi|nguoc dong/.test(p.t) && !/(?:sang|qua|ngang) (?:song|bo)|rong|vuong goc|doi dien/.test(p.t)) return null;
    const vr = take(p, used, {fam: 'speed', near: /nuoc|dong|bo/, not: /(?:thuyen|cano|ca no|xuong|tau|boi)[^,.]*$/});
    const vb = take(p, used, {fam: 'speed', near: /thuyen|ca ?no|xuong|tau|boi|nguoi/});
    if (vb === undefined && vr === undefined) return null;
    const W = take(p, used, {fam: 'length', near: /rong/});
    return preset('PHYS_RELATIVE_VELOCITY', {vb: vb && r3(vb), vr: vr && r3(vr), W}, used);
  }
  return null;
});

const ALL: Reader[] = [rig, incline, swing, spring, pendulum, pulley, lever, buoy, collide, strings, forces, orbit, thrown, fall, waves, trip, motion, push];
/** bộ đọc đứng trước đặc trưng hơn; cùng độ chắc thì giữ nó */
export const mechanics: Reader = (p) => ALL.map((f) => f(p)).filter((r): r is Reading => !!r).reduce<Reading | null>((a, b) => (a && (a.sure ?? 1) >= (b.sure ?? 1) ? a : b), null);
