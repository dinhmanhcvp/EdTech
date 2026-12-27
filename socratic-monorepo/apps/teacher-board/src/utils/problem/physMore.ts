/** Đề hai vật chuyển động thẳng đều, thanh dẫn trên ray, hiện tượng quang điện → ba cảnh trong `presets/lyScene4`. */
import {HC_EV_NM, METALS, moverX} from '../presets/lyScene4';
import {preset, type Reader, type Reading} from './index';
import type {Num, Problem} from './text';

const r6 = (v: number) => Number(v.toPrecision(6));
/** bước đầu tiên khớp và chưa ai lấy; lấy luôn */
function grab(used: Set<Num>, nums: Num[], ok: (n: Num) => boolean = () => true): Num | undefined {
  const n = nums.find((q) => !used.has(q) && ok(q));
  if (n) used.add(n);
  return n;
}

// ------------------------------------------------------------------ hai vật gặp nhau
const MEET = /gap nhau|duoi kip|duoi theo|nguoc chieu|cung chieu|gap (?:nguoi|xe|o to)/;
const MOVER = /(?<![a-z])(?:xe|nguoi|o to|tau|ca ?no|vat|dong tu|chat diem|ban)(?![a-z])/;
const NOT_MOVERS = /(?<!\p{L})(?:sóng|sông|dòng nước|dòng điện|điện trường|từ trường|điện tích|va chạm|khối lượng|gia tốc|nhanh dần|chậm dần|ném|rơi|lò xo|con lắc|đường tròn|vòng)(?!\p{L})/u;

/** đề gọi tên phương tiện nào thì vẽ đúng phương tiện đó; `near` là đoạn lời quanh vận tốc của nó */
function ride(near: string): string | undefined {
  const m = [...near.matchAll(/(xe dap)|(xe may|mo to|xe gan may)|(o to|xe tai|xe khach|xe con|xe buyt)|(di bo|chay bo|ban (?:nam|nu|an|binh|hoc sinh)|nguoi)/g)].pop();
  return m && (m[1] ? 'bike' : m[2] ? 'moto' : m[3] ? 'car' : 'walk');
}

const movers: Reader = (p) => {
  if (/quay (?:lai|ve|dau)|tro (?:lai|ve)/.test(p.t) || !MEET.test(p.t) || !MOVER.test(p.t) || NOT_MOVERS.test(p.s) || /(?<!\p{L})(?:hơn|kém) [^.,;]{0,20}\d[^.,;]{0,8}(?:km\/h|m\/s)|km\/h [^.,;]{0,4}hơn/u.test(p.s)) return null;
  const used = new Set<Num>();
  const speeds = p.nums.filter((n) => n.fam === 'speed');
  if (!speeds.length || speeds.length > 2) return null;
  const inKm = speeds.some((n) => /km/.test(n.text));
  const kv = inKm ? 3.6 : 1;
  const kx = inKm ? 1 / 1000 : 1;
  const kt = inKm ? 1 / 3600 : 1;
  speeds.forEach((n) => used.add(n));
  // mỗi vận tốc: tìm tên xe trong đoạn từ sau vận tốc trước tới nó, không có thì đoạn ngay sau, rồi cả đề
  const rides = speeds.map((n, i) => ride(p.t.slice(speeds[i - 1]?.end ?? 0, n.at)) ?? ride(p.t.slice(n.end, speeds[i + 1]?.at ?? p.t.length)) ?? ride(p.t) ?? 'car');
  const kmh = speeds.map((n) => n.si * 3.6);
  // "người" không nói đi bằng gì: nhìn tốc độ
  const kinds = rides.map((k, i) => (k !== 'walk' || /di bo|chay bo/.test(p.t) || kmh[i] <= 9 ? k : kmh[i] <= 28 ? 'bike' : 'moto'));
  const kindOf = (x: number) => kinds[v0.indexOf(x)] ?? kinds[0];
  const v0 = speeds.map((n) => r6(n.si * kv));
  let v = speeds.map((n) => r6(n.si * kv));
  // lời ngay trước mỗi vận tốc cho biết xe nào: ở A, phía sau = 0; ở B, phía trước = 1
  const tags = speeds.map((n) => {
    const m = [...n.before.replace(/(?:tu|o) a va b/g, '').matchAll(/(phia truoc|di truoc|(?:xe|vat|nguoi) truoc|(?:tu|o|xe) b(?![a-z]))|(phia sau|di sau|(?:xe|vat|nguoi) sau|(?:tu|o|xe) a(?![a-z]))/g)].pop();
    return m ? (m[1] ? 1 : 0) : undefined;
  });
  const tagged = tags.some((q) => q !== undefined);
  // "vận tốc lần lượt là 40 và 60 km/h": số đầu không kèm đơn vị
  if (speeds.length === 1) {
    const bare = grab(used, p.nums, (n) => n.fam === '' && /^\s*va\s*$/.test(p.t.slice(n.end, speeds[0].at)));
    if (bare) v = [bare.value, v[0]];
  }
  const swap = v.length === 2 && ((tags[0] === 1 && tags[1] !== 1) || (tags[1] === 0 && tags[0] !== 0));
  if (swap) v = [v[1], v[0]];
  const same = /cung chieu|duoi theo|duoi kip/.test(p.t) && !/nguoc chieu/.test(p.t);

  // giờ trên đồng hồ: "lúc 7 giờ 30 phút" là một mốc
  const clocks: {si: number; n: Num[]; meet: boolean}[] = [];
  // "lúc 6 giờ … đến 6 giờ 30 phút": mốc sau cũng là giờ đồng hồ
  const hasClock = p.nums.some((q) => q.fam === 'clock');
  const isClock = new Set<Num>();
  p.nums.forEach((n, i) => {
    const prev = p.nums[i - 1];
    if (n.fam === 'clock' || (hasClock && n.fam === 'time' && ((/gio|h/.test(n.text) && /(?<![a-z])(?:den|vao)\s*$/.test(n.before)) || (n.si < 3600 && isClock.has(prev) && !n.before.trim())))) isClock.add(n);
  });
  for (const n of isClock) {
    const last = clocks[clocks.length - 1];
    if (last && /^\s*$/.test(p.t.slice(last.n[0].end, n.at))) { last.si += n.si; last.n.push(n); }
    else clocks.push({si: n.si, n: [n], meet: /(?:gap nhau|duoi kip)[^.,;]*$/.test(n.before)});
  }
  const times = p.nums.filter((n) => n.fam === 'time' && !isClock.has(n));
  const met = grab(used, times, (n) => /^[^.,;]{0,25}(?:gap|duoi kip)/.test(n.after) || /(?:gap nhau|duoi kip)[^.,;]*$/.test(n.before));
  // "sau 30 phút" chỉ là xuất phát muộn khi đi cùng xuất phát, khởi hành, đuổi
  const late = grab(used, times, (n) => {
    const near = `${n.before.split(/[.;]/).pop()} ${n.after.split(/[.;]/)[0]}`;
    return /xuat phat|khoi hanh|bat dau|duoi|muon|cham hon|di (?:truoc|sau)/.test(near) && !/bao lau|sau bao|khoang cach|cach nhau|ke tu (?:khi|luc) gap/.test(`${n.before} ${n.after}`.split(/[.;]/).pop()! + near);
  });
  let delay = late ? late.si : 0;
  let T = met?.si;
  const starts = clocks.filter((c) => !c.meet);
  const end = clocks.find((c) => c.meet);
  if (starts.length >= 2) {
    delay = Math.abs(starts[1].si - starts[0].si);
    starts.slice(0, 2).forEach((c) => c.n.forEach((n) => used.add(n)));
    if (starts[1].si < starts[0].si && !tagged) v = v.reverse();
  }
  if (end && starts.length) {
    T = end.si - Math.min(...starts.map((c) => c.si));
    end.n.forEach((n) => used.add(n));
  }

  const asked = (n: Num) => /\b(?:bao lau|hoi|tinh|khi nao|luc nao)\b/.test(n.before.split(/[.;?]/).pop()!);
  const apart = same ? /cach|truoc|\bab\b|a va b/ : /cach|dai|\bab\b|quang duong/;
  const len = grab(used, p.nums, (n) => n.fam === 'length' && !asked(n) && apart.test(n.before.slice(-45) + n.after.slice(0, 12)));
  let d = len ? r6(len.si * kx) : undefined;
  const t = T === undefined ? undefined : T * kt;
  delay = r6(delay * kt);

  const sg = same ? 1 : -1;
  // đề hỏi một vận tốc hoặc khoảng cách: tính để hình đúng, số đó bị che vì đề không cho
  if (v.length === 1) {
    if (t === undefined || t <= delay || (d === undefined && !(same && delay))) return null;
    // biết xe 2 (ở B) thì tính xe 1, ngược lại tính xe 2
    const other = tags[0] === 1 ? ((d ?? 0) + sg * v[0] * (t - delay)) / t : (v[0] * t - (d ?? 0)) / (sg * (t - delay));
    if (!(other > 0)) return null;
    v = tags[0] === 1 ? [r6(other), v[0]] : [v[0], r6(other)];
  }
  if (d === undefined) {
    if (t !== undefined && t > delay && !(same && delay)) d = r6(v[0] * t - sg * v[1] * (t - delay));
    else if (same && delay) d = 0;
    else return null;
  }
  if (!(d >= 0)) return null;
  // cùng chiều, xuất phát cùng lúc ở hai chỗ: xe đuổi (nhanh hơn) là xe ở A
  if (same && !delay && d > 0 && !tagged && /duoi/.test(p.t) && v[0] < v[1]) v = v.reverse();
  // cùng rời A đi về B mà không ai xuất phát muộn: không có chuyện gặp ngược chiều
  if (!delay && /tu a (?:di )?(?:ve|den|toi) b/.test(p.t) && !/tu b(?![a-z])/.test(p.t)) return null;
  if (moverX({v1: v[0], v2: v[1], d, delay, same}, 0).some((x) => !Number.isFinite(x))) return null;
  const [k1, k2, kd, kl] = inKm ? ['v1', 'v2', 'd', 'tre'] : ['u1', 'u2', 'D', 'T0'];
  return preset('PHYS_TWO_MOVERS', {dir: same ? 'same' : 'opposite', unit: inKm ? 'kmh' : 'ms', [k1]: v[0], [k2]: v[1], [kd]: d, [kl]: delay, xe1: kindOf(v[0]), xe2: v[1] === v[0] ? kinds[1] ?? kinds[0] : kindOf(v[1])}, used);
};

// ------------------------------------------------------------------ thanh dẫn trên ray
const rail: Reader = (p) => {
  if (!/(?<![a-z])ray(?![a-z])/.test(p.t) || !/thanh/.test(p.t) || !(/tu truong|cam ung tu/.test(p.t) || p.nums.some((n) => n.fam === 'tesla')) || /quay/.test(p.t)) return null;
  const used = new Set<Num>();
  const of = (fam: string, ok?: (n: Num) => boolean) => grab(used, p.nums.filter((n) => n.fam === fam), ok);
  const B = of('tesla');
  const len = of('length', (n) => /dai|cach nhau|khoang cach|\bl\b|mn|thanh/.test(n.before.slice(-45))) ?? of('length');
  const speed = of('speed');
  const R = of('ohm', (n) => !/dien tro trong[^,.;]*$/.test(n.before));
  const amp = of('amp');
  const emf = of('volt');
  const inner = emf ? of('ohm') : undefined;
  if (!B && !len && !speed) return null;
  const power = !speed && (!!amp || /nguon|(?:co )?dong dien [^.]{0,30}(?:chay )?qua (?:thanh)?/.test(p.t)) && !/keo|cam ung(?! tu(?![a-z]))/.test(p.t);
  const set: Record<string, number | string | undefined> = {
    mode: power ? 'power' : 'pull',
    b: /tu duoi len|tu trong ra|huong ra|di ra/.test(p.t) ? 'out' : 'in',
    B: B?.si, l: len && r6(len.si * 100),
  };
  if (power) {
    // nguồn và điện trở: dòng điện tính ra, bị che
    const ohms = (R?.si ?? 0) + (inner?.si ?? 0); // mạch kín: R và r nối tiếp
    set.I = amp?.si ?? (emf && ohms ? r6(emf.si / ohms) : undefined);
  } else {
    const e = emf?.si ?? (amp && R ? amp.si * R.si : undefined);
    set.v = speed?.si ?? (e && B && len ? r6(e / (B.si * len.si)) : undefined);
    set.R = R?.si;
  }
  return preset('PHYS_RAIL_ROD', set, used);
};

// ------------------------------------------------------------------ quang điện
const METAL_WORDS: [RegExp, string][] = [[/cesium|xesi|xêdi/, 'cs'], [/potassium|(?<!\p{L})kali(?!\p{L})/u, 'k'], [/sodium|(?<!\p{L})natri/u, 'na'], [/zinc|(?<!\p{L})kẽm(?!\p{L})/u, 'zn'], [/copper|(?<!\p{L})đồng(?= [^.]*công thoát)(?! thời| hồ| chất)|bằng đồng|kim loại đồng/u, 'cu'], [/silver|(?<!\p{L})bạc(?!\p{L})/u, 'ag'], [/alumini?um|(?<!\p{L})nhôm(?!\p{L})/u, 'al']];
/** đề gõ không dấu: chỉ nhận cụm không lẫn được ("kèm theo", "dòng" không phải kim loại) */
const METAL_PLAIN: [RegExp, string][] = [[/cesium|xesi|xedi/, 'cs'], [/potassium|\bkali\b/, 'k'], [/sodium|\bnatri/, 'na'], [/zinc|\bkem\b(?! theo| hon)/, 'zn'], [/copper|(?:bang|tam|kim loai) dong\b/, 'cu'], [/silver|(?:bang|tam|kim loai) bac\b/, 'ag'], [/alumini?um|\bnhom\b(?= [^.]*cong thoat)|(?:bang|tam|kim loai) nhom\b/, 'al']];
/** kim loại chưa chắc công thoát theo sách: đề không cho A, λ₀ thì không dựng */
const UNSURE_METAL = /calcium|canxi|tungsten|wolfram|vonfram|platinum|bạch kim|magnesi|magie|lithium|(?<!\p{L})liti|barium|(?<!\p{L})bari(?!\p{L})|(?:tấm|bằng|kim loại|cathode|catot) (?:làm bằng )?(?:vàng|gold|sắt|iron|niken|nickel)(?!\p{L})/u;
const photoelectric: Reader = (p) => {
  if (!/quang dien|cong thoat/.test(p.t) || /quang dien tro|pin quang dien|cong quang dien|tia x(?![a-z])|ron-?ghen|bohr|phong xa|quang pho vach/.test(p.t)) return null;
  const used = new Set<Num>();
  const lens = p.nums.filter((n) => n.fam === 'length' && n.si < 1e-5);
  const lam0 = grab(used, lens, (n) => /gioi han[^.;0-9]{0,30}$|(?:lamda|lambda) ?[0o]\s*(?:=|la|bang)?\s*$/.test(n.before) || /^(?:lamda|lambda)0$/.test(n.sym));
  const lam = grab(used, lens);
  // năng lượng nào là của photon, của electron bật ra, còn lại mới là công thoát
  const energy = (n: Num) => n.fam === 'ev' || n.fam === 'energy';
  const of = (re: RegExp) => grab(used, p.nums, (n) => energy(n) && re.test(n.before) && !/cong thoat[^.;,0-9]*$/.test(n.before));
  const quantum = of(/(?:photon|phot on|luong tu)[^.;,0-9]{0,25}$/);
  const kin = of(/dong nang[^.;0-9]{0,45}$/);
  const ev = grab(used, p.nums, (n) => (n.fam === 'ev' && /cong thoat|\ba\b/.test(p.t)) || (n.fam === 'energy' && /cong thoat[^.;]{0,30}$/.test(n.before)));
  const freq = lam || quantum ? undefined : grab(used, p.nums, (n) => n.fam === 'freq');
  const eV = (n: Num) => (n.fam === 'ev' ? n.si : n.si / 1.602e-19);
  const stop = grab(used, p.nums, (n) => n.fam === 'volt' && /ham|\bu ?h\b|triet tieu/.test(n.before.slice(-45)));
  const volt = grab(used, p.nums, (n) => n.fam === 'volt');
  const plain = !/[\u0300-\u036f]|đ/i.test(p.raw.normalize('NFD'));
  const metal = (plain ? METAL_PLAIN : METAL_WORDS).find(([re]) => re.test(plain ? p.t : p.s))?.[1];
  if (!lam0 && !lam && !ev && !freq && !stop && !quantum) return null;
  if (!lam0 && !ev && !metal && UNSURE_METAL.test(p.s)) return null;
  const nm = lam ? r6(lam.si * 1e9) : freq ? r6(3e17 / freq.si) : quantum ? r6(HC_EV_NM / eV(quantum)) : undefined;
  const uh = stop && Math.abs(stop.si);
  let A = lam0 ? HC_EV_NM / (lam0.si * 1e9) : ev ? eV(ev) : nm && (kin || uh !== undefined) ? r6(HC_EV_NM / nm - (kin ? eV(kin) : uh!)) : undefined;
  if (A !== undefined && !(A > 0)) A = undefined;
  const named = A === undefined && metal ? metal : undefined;
  if (A === undefined && !named) A = 2.1;
  const W = named ? METALS[named][1] : A!;
  // đề không cho bước sóng: chọn một bước sóng làm electron bật ra, số đó bị che
  const L = nm ?? Math.round(HC_EV_NM / (uh !== undefined ? W + uh : W * 1.25));
  const U = uh !== undefined ? -uh : volt?.si;
  return preset('PHYS_PHOTOELECTRIC', {metal: named ?? 'other', A, lam: L, U}, used);
};

export const physMore: Reader = (p: Problem): Reading | null => photoelectric(p) ?? rail(p) ?? movers(p);
