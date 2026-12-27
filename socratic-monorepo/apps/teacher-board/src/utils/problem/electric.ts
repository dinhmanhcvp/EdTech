/** Đề Lí phần điện, từ, quang → mô hình đúng tình huống, đúng số liệu. */
import type {Circuit} from '../circuit/netlist';
import {makeCircuitBlueprint} from '../circuit/scene';
import {circuitFromText} from './circuitText';
import {drawn, preset, type Reader, type Reading} from './index';
import {take, type Num, type Problem, type Want} from './text';

function named(p: Problem, used: Set<Num>, w: Want): number | undefined {
  const free = p.nums.filter((n) => n.fam === w.fam && !used.has(n) && !w.not?.test(n.before.slice(-40)));
  const last = (n: Num) => Math.max(-1, ...[...n.before.matchAll(new RegExp(w.near!.source, 'g'))].map((m) => m.index + m[0].length - n.before.length + 1000));
  const hit = (w.sym && free.find((n) => w.sym!.test(n.sym))) || (w.near && free.filter((n) => last(n) >= 0).sort((a, b) => last(b) - last(a))[0]);
  if (hit) used.add(hit);
  return hit?.si;
}
/** số duy nhất còn lại của một họ đơn vị */
function sole(p: Problem, used: Set<Num>, fam: string, not?: RegExp): number | undefined {
  const free = p.nums.filter((n) => n.fam === fam && !used.has(n) && !not?.test(n.before.slice(-40)));
  if (free.length !== 1) return undefined;
  used.add(free[0]);
  return free[0].si;
}
/** lấy số và đổi sang đơn vị của mô hình */
function grab(p: Problem, used: Set<Num>, w: Want, k = 1): number | undefined {
  // độ dài và góc có nhiều đại lượng cùng đơn vị: chỉ nhận số được gọi đúng tên, không vơ số còn lại
  const v = w.fam === 'length' || w.fam === 'angle' || w.fam === '' ? named(p, used, w) : take(p, used, w);
  return v === undefined ? undefined : Number((v * k).toPrecision(6));
}
/** đặt lên bài có sẵn (thanh trượt tự nới thang cho vừa số của đề) */
function sliders(id: string, want: Record<string, [number | undefined, Num | undefined]>, sure = 2, extra: Record<string, number> = {}): Reading | null {
  const used = new Set<Num>();
  const set: Record<string, number> = {...extra};
  for (const [k, [v, n]] of Object.entries(want)) {
    if (v === undefined) continue;
    set[k] = v;
    if (n) used.add(n);
  }
  return preset(id, set, used, sure);
}
/** như `grab` nhưng trả kèm số đã lấy, để chỉ tính là "đã dùng" khi thật sự đặt được */
function pick(p: Problem, seen: Set<Num>, w: Want, k = 1): [number | undefined, Num | undefined] {
  const before = new Set(seen);
  const v = grab(p, seen, w, k);
  return [v, [...seen].find((n) => !before.has(n))];
}
const of = (p: Problem, fam: string) => p.nums.filter((n) => n.fam === fam);
const DEG = Math.PI / 180;

// ------------------------------------------------------------------ quang
const MEDIA: [RegExp, number][] = [[/khong khi|chan khong/, 1], [/nuoc(?! da)/, 1.33], [/thuy tinh|thuy tinh the/, 1.5], [/kim cuong/, 2.42]];

/** tia sáng đi từ môi trường nào sang môi trường nào, theo thứ tự được nhắc */
function interfaceOf(p: Problem, used: Set<Num>): [number, number] | null {
  const found = [...p.t.matchAll(/khong khi|chan khong|nuoc(?! da)|thuy tinh|kim cuong|chat long|khoi chat|moi truong|chat ran|(?<![a-z])(?:khoi )?nhua/g)].map((m) => ({at: m.index, word: m[0], n: MEDIA.find(([re]) => re.test(m[0]))?.[1]}));
  const idx = p.nums.filter((n) => n.fam === '' && n.value >= 1 && n.value <= 3 && /chiet suat|n\d? ?(?:=|bang)? ?$/.test(n.before.slice(-45)));
  for (const n of idx) {
    // "thủy tinh chiết suất 1,5 ra không khí": chiết suất là của chất vừa nhắc, không phải chất đứng gần hơn ở phía sau
    const past = found.filter((m) => m.at < n.at && !/[.;]/.test(p.t.slice(m.at, n.at)));
    const near = past[past.length - 1] ?? [...found].sort((a, b) => Math.abs(a.at - n.at) - Math.abs(b.at - n.at))[0];
    used.add(n);
    if (near && (near.n === undefined || near.n !== 1 || n.value === 1)) near.n = n.value;
    else found.push({at: n.at, word: '', n: n.value});
  }
  const list = found.sort((a, b) => a.at - b.at).filter((m) => m.n !== undefined).map((m) => m.n!).filter((v, i, a) => v !== a[i - 1]);
  if (list.length >= 2) {
    // "… vào nước từ không khí": từ đứng sau "từ" là môi trường tới
    return [list[0], list[1]];
  }
  if (list.length === 1 && list[0] !== 1) return /(?:ra|sang|den) (?:ngoai )?khong khi|tu (?:trong )?(?:thuy tinh|nuoc|khoi|chat)/.test(p.t) ? [list[0], 1] : [1, list[0]];
  return null;
}

function optics(p: Problem): Reading | null {
  const {t} = p;
  const used = new Set<Num>();
  const angle = (w: Want) => grab(p, used, {...w, fam: 'angle'}) ?? grab(p, used, {...w, fam: ''});
  const NOT_D = /(?:anh|man) [^,.]{0,20}$/;
  const cm = (w: Omit<Want, 'fam'>) => grab(p, used, {...w, fam: 'length'}, 100);
  const restCm = () => ((v) => (v === undefined ? undefined : Number((v * 100).toPrecision(6))))(sole(p, used, 'length', NOT_D));

  if (/giao thoa/.test(t) && /anh sang|khe|young|i ?-?ang/.test(t)) {
    const seen = new Set<Num>();
    const lam = pick(p, seen, {fam: 'length', sym: /^lamda|^lambda/, near: /buoc song|lamda|lambda/}, 1e9);
    const a = pick(p, seen, {fam: 'length', sym: /^a$/, near: /hai khe(?: [a-z]+){0,3} (?:cach nhau|la|bang)|khoang cach (?:giua )?(?:hai )?khe|a =/, not: /man/}, 1000);
    const D = pick(p, seen, {fam: 'length', sym: /^d$/, near: /man/});
    return sliders('PHYS_YOUNG_INTERFERENCE', {lam, a, D});
  }

  // hai gương hợp nhau một góc
  if (/hai guong/.test(t) && /goc/.test(t)) {
    const al = angle({fam: '', sym: /^alpha/, near: /hop (?:voi )?nhau|goc (?:giua|hop boi) hai guong|mot goc|goc/});
    if (al === undefined || al < 10 || al > 170) return null;
    const i = angle({fam: '', near: /goc toi/}) ?? 30;
    const a = al * DEG;
    return drawn({kind: 'path', num: {i, al}, glass: [], plates: [{a: [0, 0], b: [200, 0], n: [0, -1]}, {a: [0, 0], b: [200 * Math.cos(a), -200 * Math.sin(a)], n: [Math.sin(a), Math.cos(a)]}], shape: [], at: [110, 0], n: [0, -1], side: 1, R: 150, hinge: [0, 0], turn: 1}, used);
  }

  if (/lang kinh/.test(t)) {
    const A = angle({fam: '', sym: /^a$/, near: /chiet quang|goc o dinh|goc dinh/}) ?? (/tam giac deu|deu abc/.test(t) ? 60 : /vuong can/.test(t) ? 90 : undefined);
    const i = angle({fam: '', sym: /^i1?$/, near: /goc toi|i1? =/}) ?? (/vuong goc (?:voi |vao |toi |den )?mat/.test(t) ? 0 : undefined);
    const n = grab(p, used, {fam: '', sym: /^n$/, near: /chiet suat/});
    if (A === undefined && n === undefined) return null;
    const half = ((A ?? 60) / 2) * DEG;
    const [x, y] = [200 * Math.sin(half), 200 * Math.cos(half)];
    return drawn({kind: 'path', num: {i: i ?? 45, n: n ?? 1.5, A: A ?? 60}, glass: [{pts: [[0, 0], [-x, y], [x, y]]}], plates: [], shape: ['tri'], at: [-x / 2, y / 2], n: [-Math.cos(half), -Math.sin(half)], side: -1, R: 150, top: 0, move: 2}, used);
  }

  if (/ban (?:mat )?(?:hai mat )?song song|ban thuy tinh/.test(t)) {
    const e = cm({near: /day|be day|do day/});
    const i = angle({fam: '', near: /goc toi|i =/});
    const n = grab(p, used, {fam: '', sym: /^n$/, near: /chiet suat/});
    if (e === undefined && n === undefined && i === undefined) return null;
    return drawn({kind: 'path', num: {i: i ?? 45, n: n ?? 1.5, e: e ?? 4}, glass: [{pts: [[0, 0], [300, 0], [300, 100], [0, 100]]}], plates: [], shape: ['box'], at: [140, 0], n: [0, -1], side: -1, R: 140, far: 2, px: 100}, used);
  }

  if (/thau kinh|kinh lup|(?:mat )?(?:bi )?can thi|vien thi/.test(t)) {
    const diops = of(p, 'diop');
    const lenses = /hai thau kinh|thau kinh thu (?:hai|2)|he (?:hai )?thau kinh|quang he/.test(t);
    const signs = [...t.matchAll(/hoi tu|phan k[yi]/g)].map((m) => (m[0] === 'hoi tu' ? 1 : -1));
    const lup = /kinh lup/.test(t);
    const eye = /can thi|vien thi/.test(t) && !/thau kinh/.test(t);
    // "ảnh cao 1 cm" là chiều cao ảnh, không phải d′
    const tall = p.nums.find((n) => n.fam === 'length' && !used.has(n) && /(?<![a-z])anh(?! sang)[^,.;0-9]{0,20}cao[^,.;0-9]{0,8}$/.test(n.before));
    if (tall) used.add(tall);
    const h = cm({sym: /^(?:h|ab)$/, near: /cao|chieu cao/});
    const focal = (i: number): number | undefined => {
      const f = cm({sym: new RegExp(`^f${i || ''}$`), near: /tieu cu(?: f\d?)?|f\d? =/});
      if (f !== undefined) return f;
      const D = diops.find((n) => !used.has(n));
      if (!D || !D.value) return undefined;
      used.add(D);
      return Number((100 / D.value).toPrecision(4));
    };
    if (lenses) {
      const f1 = focal(1);
      const f2 = focal(2);
      if (f1 === undefined && f2 === undefined) return null;
      const a1 = cm({sym: /^(?:a|l|o1o2)$/, near: /cach nhau|hai thau kinh cach|o1o2|dong truc[^.]{0,20}cach/});
      const d = cm({sym: /^d1?$/, near: /truoc (?:thau kinh )?(?:thu nhat|l1|o1)|cach (?:thau kinh )?(?:thu nhat|l1|o1)|vat/, not: NOT_D}) ?? restCm();
      const sg = [f1, f2].map((f, i): 1 | -1 => (f !== undefined && f < 0 ? -1 : ((signs[i] ?? signs[0] ?? 1) as 1 | -1)));
      return drawn({kind: 'bench', num: {d: d ?? 30, h: h ?? 2, f1: Math.abs(f1 ?? 20), f2: Math.abs(f2 ?? 10), a1: a1 ?? 60}, pieces: sg.map((sign) => ({t: 'lens', sign})), side: 1, up: 1}, used);
    }
    const sign: 1 | -1 = /phan k[yi]/.test(t) || /can thi/.test(t) || diops.some((n) => n.value < 0) ? -1 : 1;
    // "cho ảnh thật cách thấu kính 60 cm": đó là d′, không phải chỗ đặt vật
    const far = p.nums.find((n) => n.fam === 'length' && !used.has(n) && /(?<![a-z])anh(?! sang)[^.;]{0,70}?(?:cach|sau) (?!vat|nhau)[^.;,]{0,25}$/.test(t.slice(0, n.at)) && !/(?:cach|sau)[^.;]*vat [^.;]*$/.test(t.slice(t.lastIndexOf('cach', n.at), n.at)));
    if (far) used.add(far);
    const away = far && far.si * 100 * (/anh ao/.test(t) ? -1 : 1);
    const zoom = /(?:gap|bang|lon gap|cao gap) (\d+(?:,\d+)?|hai|ba|bon|nam|nua)(?: lan)? (?:lan )?(?:chieu cao )?(?:cua )?vat/.exec(t)?.[1];
    const k = zoom && (({hai: 2, ba: 3, bon: 4, nam: 5, nua: 0.5} as Record<string, number>)[zoom] ?? Number(zoom.replace(',', '.')));
    let f = eye ? cm({near: /cuc vien|nhin ro (?:vat )?xa nhat|tieu cu/}) : focal(0);
    let d = eye ? undefined : cm({sym: /^(?:d|oa)$/, near: /cach (?:[a-z]+ ){0,4}?(?:kinh|quang tam|o )|truoc (?:[a-z]+ ){0,3}?kinh|mot (?:khoang|doan)|d =|dat (?:vat )?cach|vat cach/, not: NOT_D}) ?? restCm();
    const fs = f === undefined ? undefined : sign * Math.abs(f);
    if (d === undefined && !eye) {
      const v = away !== undefined && fs !== undefined ? (away * fs) / (away - fs) : away !== undefined && k ? Math.abs(away) / k : k && fs !== undefined ? fs * (1 + (/anh ao/.test(t) || sign < 0 ? -1 : 1) / k) : undefined;
      if (v !== undefined && v > 0 && Number.isFinite(v)) d = Number(v.toPrecision(4));
    }
    if (f === undefined && d === undefined && !(signs.length && /vat|anh/.test(t))) return null;
    // cho d và d′ mà hỏi tiêu cự
    if (f === undefined && d !== undefined && away !== undefined && d + away) f = Number(((d * away) / (d + away)).toPrecision(4));
    const image = f === undefined && d !== undefined ? p.nums.find((n) => n.fam === 'length' && !used.has(n) && /anh [^,.]{0,25}$/.test(n.before)) : undefined;
    if (image) {
      used.add(image);
      const q = image.si * 100 * (/anh ao/.test(t) ? -1 : 1);
      f = Number(((d! * q) / (d! + q)).toPrecision(4));
    }
    if (f === undefined && d !== undefined && tall && h) {
      const q = (tall.si * 100 * d * (sign < 0 || /anh ao/.test(t) ? -1 : 1)) / h;
      if (d + q) f = Number(((d * q) / (d + q)).toPrecision(4));
    }
    f = Math.abs(f ?? 20);
    const num = {d: d ?? (lup ? Number((0.8 * f).toPrecision(2)) : f < 30 ? 30 : 1.5 * f), f, h: h ?? 2};
    return drawn({kind: 'lens', num, sign: (lup ? 1 : sign), side: 1, up: 1}, used, used.size ? 2 : 1);
  }

  if (/guong (?:cau )?(?:loi|lom)|guong cau/.test(t)) {
    const sign: 1 | -1 = /guong (?:cau )?loi/.test(t) ? -1 : 1;
    const h = cm({sym: /^(?:h|ab)$/, near: /cao/});
    const R = cm({sym: /^r$/, near: /ban kinh/});
    const f = cm({sym: /^f$/, near: /tieu cu/}) ?? (R === undefined ? undefined : R / 2);
    const d = cm({sym: /^d$/, near: /cach (?:[a-z]+ ){0,3}?guong|truoc (?:[a-z]+ ){0,3}?guong|mot (?:khoang|doan)|d =/}) ?? restCm();
    if (f === undefined && d === undefined) return null;
    return drawn({kind: 'bench', num: {d: d ?? 30, h: h ?? 2, f1: Math.abs(f ?? 20)}, pieces: [{t: 'mirror', sign}], side: 1, up: 1}, used);
  }

  if (/guong/.test(t)) {
    if (/tia|goc toi|goc phan xa/.test(t)) {
      const between = angle({fam: '', near: /tia toi (?:va|hop voi) tia phan xa (?:[a-z]+ ){0,4}/});
      const surface = between === undefined ? angle({fam: '', near: /(?:voi|va) (?:mat )?guong (?:mot )?(?:goc )?(?:bang )?|mat guong/}) : undefined;
      const said = between === undefined && surface === undefined ? angle({fam: '', sym: /^i$/, near: /goc toi|goc phan xa|i =|goc/}) ?? sole(p, used, 'angle') : undefined;
      const i = between !== undefined ? between / 2 : surface !== undefined ? 90 - surface : said;
      if (i === undefined || i < 0 || i >= 90) return null;
      return drawn({kind: 'mirror', num: {i}, phi: -90, dir: 1, both: false}, used);
    }
    if (/vat|anh|nguoi/.test(t)) {
      const h = cm({sym: /^(?:h|ab)$/, near: /cao/});
      const d = cm({sym: /^d$/, near: /cach|truoc guong|d =/}) ?? restCm();
      if (d === undefined && h === undefined) return null;
      return drawn({kind: 'bench', num: {d: d ?? 30, h: h ?? 2}, pieces: [{t: 'mirror', sign: 0}], side: 1, up: 1}, used);
    }
    return null;
  }

  if (/khuc xa|phan xa toan phan|goc gioi han|(?:chieu|truyen) (?:mot )?(?:tia sang|anh sang)|tia sang (?:truyen|di) tu/.test(t)) {
    const i = angle({fam: '', sym: /^i$/, near: /goc toi|i =/});
    const r = angle({fam: '', sym: /^r$/, near: /goc khuc xa|r =/});
    let pair = interfaceOf(p, used);
    // cho góc tới và góc khúc xạ, hỏi chiết suất
    if (i !== undefined && r !== undefined && r > 0 && (!pair || pair[1] === 1)) pair = [1, Number((Math.sin(i * DEG) / Math.sin(r * DEG)).toFixed(2))];
    if (!pair) return null;
    const total = /toan phan|goc gioi han/.test(t);
    const [n1, n2] = total && pair[0] < pair[1] ? [pair[1], pair[0]] : pair;
    return drawn({kind: 'refraction', num: {i: i ?? 45, n1, n2}, side: 1}, used, i !== undefined || total ? 2 : 1);
  }
  return null;
}

// ------------------------------------------------------------------ điện tích, điện trường
function charges(p: Problem): Reading | null {
  const {t, s} = p;
  const qs = of(p, 'charge');
  if (!/điện tích|điện trường/.test(s) || !qs.length || /tu dien|(?<![a-z])tu (?:c|co dien dung)/.test(t)) return null;
  const used = new Set<Num>();
  const word = /(?<![a-z])(hai|ba|bon|nam|sau|2|3|4|5|6) (?:[a-z]+ )?(?:dien tich|qua cau)/.exec(t)?.[1];
  const named = new Set([...t.matchAll(/(?<![a-z])q ?([1-6])(?![0-9])/g)].map((m) => m[1])).size;
  const shape = /hinh vuong/.test(t) ? 'square' : /tam giac/.test(t) ? 'tri' : 'line';
  const count = word ? ({hai: 2, ba: 3, bon: 4, nam: 5, sau: 6}[word] ?? Number(word)) : named || (shape === 'square' ? 4 : shape === 'tri' && /dinh/.test(t) ? 3 : qs.length);
  const values: number[] = qs.slice(0, count).map((n) => (used.add(n), Number(n.si.toPrecision(6))));
  if (count > 8) return null;
  const same = values.length === 1 && (count > 2 || /bang nhau|giong nhau|q1 = q2|cung do lon/.test(t));
  const q = Array.from({length: Math.max(count, values.length)}, (_, i) => values[i] ?? (same ? values[0] : undefined));
  const lens = of(p, 'length');
  const cmOf = (n: Num) => (used.add(n), Number((n.si * 100).toPrecision(6)));
  const side = lens.find((n) => /canh|cach nhau|ab =|khoang cach|a =/.test(n.before.slice(-30))) ?? lens[0];
  const d = side ? cmOf(side) : undefined;

  if (count === 1) {
    if (!/dien truong|diem m/.test(t)) return null;
    return drawn({kind: 'charges', num: {q1: q[0]!, q2: 0, d: d === undefined ? 0.5 : d / 100}}, used, 1);
  }
  if (q.some((v) => v === undefined)) return null;
  const num: Record<string, number> = {};
  q.forEach((v, i) => (num[`q${i + 1}`] = v!));
  // điểm M cách hai điện tích những đoạn cho trước
  const MA = lens.find((n) => !used.has(n) && /(?:ma|am) =|cach (?:a|q1)(?![a-z])/.test(n.before.slice(-20) + ' '));
  const MB = lens.find((n) => !used.has(n) && n !== MA && /(?:mb|bm) =|cach (?:b|q2)(?![a-z])/.test(n.before.slice(-20) + ' '));
  if (count === 2 && !(MA && MB)) return drawn({kind: 'charges', num: {...num, d: d === undefined ? 0.5 : d / 100}}, used, d === undefined ? 1 : 2);
  let at: number[][];
  let probe: number[] | undefined;
  if (count === 2) {
    const [a, b, L] = [cmOf(MA!), cmOf(MB!), d ?? 10];
    const x = (a * a - b * b + L * L) / (2 * L);
    at = [[0, 0], [100, 0]];
    probe = [(x * 100) / L, -(Math.sqrt(Math.max(0, a * a - x * x)) * 100) / L];
  } else if (shape === 'square') at = [[0, 0], [100, 0], [100, 100], [0, 100]].slice(0, count);
  else if (shape === 'tri') {
    if (count !== 3) return null;
    // tam giác vuông tại A khi đề cho ba cạnh, còn lại coi là đều
    if (/tam giac vuong/.test(t)) {
      const legs = lens.map((n) => (used.add(n), n.si));
      const k = legs.length >= 2 ? legs[1] / legs[0] : 1;
      at = [[0, 0], [100, 0], [0, -100 * k]];
    } else at = [[0, 0], [100, 0], [50, -86.6025]];
  } else at = Array.from({length: count}, (_, i) => [i * 100, 0]);
  return drawn({kind: 'field', num: {...num, d: d ?? 10}, at, ...(probe ? {probe} : {})}, used);
}

// ------------------------------------------------------------------ từ trường, cảm ứng, tụ, biến áp, sóng điện từ
function transformer(p: Problem): Reading | null {
  const {t} = p;
  if (!/may bien ap|may bien the|may ha the|may tang the|may ha ap|may tang ap|cuon so cap|truyen tai|hao phi/.test(t)) return null;
  if (/truyen tai|hao phi|di xa/.test(t)) {
    const seen = new Set<Num>();
    const P = pick(p, seen, {fam: 'power', near: /cong suat|p =/, not: /hao phi/}, 1e-6);
    const R = pick(p, seen, {fam: 'ohm', near: /dien tro|r =/});
    return sliders('PHYS_TRANSFORMER_GRID', {P, R});
  }
  const used = new Set<Num>();
  const turns = p.nums.filter((n) => n.fam === '' && /^ ?vong/.test(n.after));
  const prim = turns.find((n) => /so cap|n1/.test(n.before) && !/thu cap|n2/.test(n.before.slice(-25))) ?? turns[0];
  const sec = turns.find((n) => n !== prim);
  const volts = of(p, 'volt');
  const U1 = volts.find((n) => /so cap|u1/.test(n.before.slice(-40)) || n.sym === 'u1') ?? volts.find((n) => !/thu cap|u2/.test(n.before.slice(-30)));
  const U2 = volts.find((n) => n !== U1);
  const loadR = of(p, 'ohm')[0];
  if (!prim && !U1) return null;
  const ratio = prim && sec ? sec.value / prim.value : U1 && U2 ? U2.si / U1.si : undefined;
  for (const n of [prim && sec ? prim : undefined, sec, U1, ratio !== undefined && !sec ? U2 : undefined, loadR]) if (n) used.add(n);
  const pt = (x: number, y: number) => ({x, y});
  const c: Circuit = {
    parts: [
      {id: 'src', kind: 'ac', name: 'U₁', a: pt(0, 20), b: pt(0, 80), ...(U1 ? {value: U1.si} : {})},
      {id: 'T', kind: 'transformer', name: 'T', a: pt(100, 20), b: pt(100, 80), c: pt(180, 20), d: pt(180, 80), ...(ratio !== undefined ? {value: Number(ratio.toPrecision(4))} : {})},
      loadR ? {id: 'R', kind: 'resistor', name: 'R', a: pt(280, 20), b: pt(280, 80), value: loadR.si} : {id: 'V', kind: 'voltmeter', name: 'V', a: pt(280, 20), b: pt(280, 80)},
    ],
    wires: [[pt(0, 20), pt(100, 20)], [pt(0, 80), pt(100, 80)], [pt(180, 20), pt(280, 20)], [pt(180, 80), pt(280, 80)]],
  };
  return {bp: makeCircuitBlueprint(c), used, sure: ratio !== undefined ? 2 : 1};
}

function magnetic(p: Problem): Reading | null {
  const {t} = p;
  const seen = new Set<Num>();
  if (/mach dao dong|dao dong dien tu|khung dao dong/.test(t)) {
    const C = of(p, 'cap')[0];
    const L = of(p, 'ind')[0];
    if (!C && !L) return null;
    const E = of(p, 'volt')[0];
    const pt = (x: number, y: number) => ({x, y});
    // tụ nạp từ nguồn, gạt khóa sang cuộn cảm thì dao động
    const c: Circuit = {
      parts: [
        {id: 'E', kind: 'battery', name: 'E', a: pt(0, 40), b: pt(0, 100), ...(E ? {value: E.si} : {})},
        {id: 'K', kind: 'spdt', name: 'K', a: pt(100, 0), b: pt(40, 0), c: pt(160, 0)},
        {id: 'C', kind: 'capacitor', name: 'C', a: pt(100, 40), b: pt(100, 100), ...(C ? {value: C.si} : {})},
        {id: 'L', kind: 'inductor', name: 'L', a: pt(200, 40), b: pt(200, 100), r: 0, ...(L ? {value: L.si} : {})},
      ],
      wires: [[pt(40, 0), pt(0, 0), pt(0, 40)], [pt(100, 0), pt(100, 40)], [pt(160, 0), pt(200, 0), pt(200, 40)], [pt(0, 100), pt(100, 100)], [pt(100, 100), pt(200, 100)]],
    };
    return {bp: makeCircuitBlueprint(c), used: new Set([C, L, E].filter((n): n is Num => !!n)), sure: C && L ? 2 : 1};
  }
  if (/thang song dien tu|tia hong ngoai|tia tu ngoai|tia x(?![a-z])|tia gamma/.test(t)) return preset('PHYS_EM_SPECTRUM', {}, seen, 1);
  if (/song dien tu|song vo tuyen/.test(t)) {
    const hz = of(p, 'freq')[0];
    const m = pick(p, seen, {fam: 'length', near: /buoc song|lamda/});
    const lam: [number | undefined, Num | undefined] = m[0] !== undefined ? m : hz ? [3e8 / hz.si, hz] : m;
    return lam[0] !== undefined || /lan truyen|vuong goc/.test(t) ? sliders('PHYS_EM_WAVE_3D', {lam}, 1) : null;
  }

  const electron = /electron|e ?lec ?tron|proton|hat (?:mang )?dien|hat alpha|ion/.test(t);
  if (/tu truong|cam ung tu/.test(t) && electron && /bay|chuyen dong|van toc|toc do|lorentz|lo ren/.test(t)) {
    const v = pick(p, seen, {fam: 'speed', near: /van toc|toc do|v =/}, 1e-6);
    const B = pick(p, seen, {fam: 'tesla', near: /tu truong|cam ung tu|b =/}, 1000);
    return sliders('PHYS_MAGNETIC_FIELD', {v, B}, 2, /proton|alpha|duong(?! tron| thang| suc| day)/.test(t) ? {pos: 1} : {});
  }
  if (/(?:hai )(?:day dan |dong dien )?(?:thang )?(?:dai )?(?:[a-z]+ )?song song|hai day dan/.test(t) && /dong dien|cuong do/.test(t) && of(p, 'amp').length) {
    const I1 = pick(p, seen, {fam: 'amp', sym: /^i1$/, near: /i1|thu nhat/}) ;
    const amps = of(p, 'amp');
    const a = I1[1] ?? amps[0];
    const b = amps.find((n) => n !== a) ?? a;
    const d = pick(p, seen, {fam: 'length', near: /cach nhau|khoang/}, 100);
    const r = sliders('PHYS_MAGNETIC_FIELD', {I1: [a.si, a], I2: [(/nguoc chieu/.test(t) ? -1 : 1) * b.si, b], d});
    // bài có hai chế độ: chọn chế độ dây thẳng
    return r && {...r, bp: {...r.bp, meta: {...r.bp.meta, set: {...(r.bp.meta as {set: object}).set, mode: 'wire'}}}};
  }

  const coil = /ong day|cuon day|solenoid|nam cham dien/.test(t);
  // từ trường giảm đều, tăng đều qua vòng dây đứng yên: khung quay là hiện tượng khác
  if (/(?:giam|tang|bien thien|thay doi) (?:deu|tu )/.test(t) && !/quay/.test(t) && /khung day|cuon day|vong day|ong day/.test(t)) {
    const r = preset('PHYS_EM_INDUCTION', {}, seen, 2);
    return r && {...r, open: true, tell: 'Hình là khung dây quay làm ví dụ: từ thông qua khung đổi thì sinh ra suất điện động. Trong đề, từ thông đổi vì từ trường đổi; số liệu của đề chưa đặt lên hình.'};
  }
  if (/khung day|cuon day/.test(t) && /quay|tu thong|tu truong/.test(t) && !/xoay chieu (?:u|co)/.test(t)) {
    const B = pick(p, seen, {fam: 'tesla', near: /tu truong|cam ung tu|b =/});
    const N: [number | undefined, Num | undefined] = ((n) => [n?.value, n] as [number | undefined, Num | undefined])(p.nums.find((n) => n.fam === '' && (/^ ?vong(?! (?:tren|\/|moi))/.test(n.after) || n.sym === 'n')));
    const S = pick(p, seen, {fam: 'area'}, 1e4);
    const f = pick(p, seen, {fam: 'freq'});
    const w = of(p, 'angspeed')[0];
    if (B[0] === undefined && N[0] === undefined && !/quay/.test(t)) return null;
    return sliders('PHYS_EM_INDUCTION', {B, N, S, f: f[0] === undefined && w ? [Number((w.si / 2 / Math.PI).toPrecision(3)), w] : f});
  }
  if (coil && (/dong dien|loi (?:sat|thep)|nam cham dien/.test(t))) {
    const N: [number | undefined, Num | undefined] = ((n) => [n?.value, n] as [number | undefined, Num | undefined])(p.nums.find((n) => n.fam === '' && /^ ?vong/.test(n.after)));
    const I = pick(p, seen, {fam: 'amp'});
    return sliders('PHYS_ELECTROMAGNET', {N, I}, N[0] !== undefined || /loi (?:sat|thep)/.test(t) ? 2 : 1);
  }
  if (/nam cham/.test(t) && /ong day|cuon day|vong day|khung day/.test(t)) return preset('PHYS_EM_INDUCTION', {}, seen, 1);
  return null;
}

function capacitor(p: Problem): Reading | null {
  const {t} = p;
  const caps = of(p, 'cap');
  if (!/tu dien|(?<![a-z])tu (?:c\d?|co dien dung)|dien dung/.test(t) || /xoay chieu|dien tro|cuon (?:day|cam)|mach dao dong/.test(t)) return null;
  // ghép tụ có nguồn: vẽ thành mạch
  if (caps.length >= 2 && of(p, 'volt').length) return null;
  if (!caps.length && !/tu dien phang|tich dien/.test(t)) return null;
  const C = (n?: Num): [number | undefined, Num | undefined] => [n?.si, n];
  return sliders('PHYS_CAPACITOR', {C: C(caps[0]), C2: C(caps[1])}, caps.length ? 2 : 1);
}

export const electric: Reader = (p) => {
  // đề Hóa (điện phân, pin điện hóa) cũng có vôn, ampe
  if (/dien phan|pin dien hoa|dien cuc|dung dich|nguyen tu|phan ung|con lac/.test(p.t)) return null;
  return optics(p) ?? transformer(p) ?? charges(p) ?? magnetic(p) ?? capacitor(p) ?? circuitFromText(p);
};
